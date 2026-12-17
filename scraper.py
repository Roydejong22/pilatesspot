"""
Google Maps scraper for Pilates studios in the Netherlands (no Google API).

Pipeline (each step is resumable, progress is stored in ./data):
  1. search   - search Google Maps per city, collect place URLs
  2. details  - open each place page, extract name/address/phone/website/hours/images/...
  3. emails   - crawl each studio's own website for e-mail addresses + social links
  4. export   - write data/studios.json + data/studios.csv (and optionally download images)

Usage:
  python scraper.py                      # full run, all cities
  python scraper.py --cities Utrecht Delft --limit 5   # quick test
  python scraper.py --download-images    # also save photos to data/images/
  python scraper.py --headful            # watch the browser work
"""

from __future__ import annotations

import argparse
import asyncio
import csv
import html
import json
import random
import re
import sys
import time
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote_plus, urljoin, urlparse, unquote

import requests
from playwright.async_api import async_playwright, Page, BrowserContext

from cities import CITIES

DATA = Path(__file__).parent / "data"
INDEX_FILE = DATA / "places_index.json"      # place_key -> {url, name, found_in}
SEARCH_STATE = DATA / "search_done.json"     # cities already searched
DETAILS_FILE = DATA / "details.jsonl"        # one JSON per place
EMAILS_FILE = DATA / "emails.json"           # website -> {emails, socials}

DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/140.0 Safari/537.36")


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def load_json(path: Path, default):
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return default


def save_json(path: Path, obj):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(path)


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def place_key(url: str) -> str | None:
    """Stable id from a Maps URL: the ChIJ place id, else the 0x..:0x.. feature id."""
    m = re.search(r"!19s(ChIJ[\w-]+)", url)
    if m:
        return m.group(1)
    m = re.search(r"!1s(0x[0-9a-f]+:0x[0-9a-f]+)", url)
    return m.group(1) if m else None


def coords_from_url(url: str):
    m = re.search(r"!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)", url)
    return (float(m.group(1)), float(m.group(2))) if m else (None, None)


# --------------------------------------------------------------------------- browser

async def new_context(browser) -> BrowserContext:
    ctx = await browser.new_context(
        locale="en-US",
        viewport={"width": 1400, "height": 950},
        user_agent=UA,
    )
    # Pre-set consent cookie so the EU consent wall is skipped most of the time.
    await ctx.add_cookies([{
        "name": "SOCS", "value": "CAESEwgDEgk0ODE3Nzk3MjQaAmVuIAEaBgiA_LyaBg",
        "domain": ".google.com", "path": "/",
    }])
    return ctx


async def handle_consent(page: Page):
    if "consent." not in page.url:
        return
    for label in ("Reject all", "Alles afwijzen", "Accept all", "Alles accepteren"):
        btn = page.locator(f"button:has-text('{label}')").first
        if await btn.count():
            await btn.click()
            await page.wait_for_load_state("domcontentloaded")
            await page.wait_for_timeout(2000)
            return


async def goto(page: Page, url: str):
    await page.goto(url, wait_until="domcontentloaded", timeout=60000)
    await handle_consent(page)


# --------------------------------------------------------------------------- 1. search

async def search_city(page: Page, query: str, city: str, max_results: int,
                      _near: bool = False) -> list[dict]:
    term = f"{query} near {city}" if _near else f"{query} {city}"
    await goto(page, f"https://www.google.com/maps/search/{quote_plus(term)}?hl=en")
    try:
        await page.wait_for_selector('div[role="feed"], h1.DUwDvf', timeout=20000)
    except Exception:
        log(f"  [{city}] no results page")
        return []

    # Exact name match (e.g. a studio called "Pilates Studio Zwolle"): Maps jumps
    # straight to that place. Keep it, then retry with "near" to get the full list.
    if not await page.locator('div[role="feed"]').count():
        try:
            await page.wait_for_url(re.compile(r"/maps/place/"), timeout=10000)
        except Exception:
            pass
        single = [{"url": page.url, "name": (await page.locator("h1.DUwDvf").first.inner_text()).strip()}]
        if _near:
            return single
        return single + await search_city(page, query, city, max_results, _near=True)

    feed = page.locator('div[role="feed"]')
    last_count, stale = 0, 0
    while True:
        await feed.evaluate("el => el.scrollBy(0, el.scrollHeight)")
        await page.wait_for_timeout(random.randint(1200, 2000))
        count = await page.locator('a.hfpxzc').count()
        end = await page.locator("text=You've reached the end of the list").count()
        if end or count >= max_results:
            break
        stale = stale + 1 if count == last_count else 0
        if stale >= 4:
            break
        last_count = count

    links = await page.eval_on_selector_all(
        "a.hfpxzc", "els => els.map(e => ({url: e.href, name: e.getAttribute('aria-label')}))")
    return links[:max_results]


async def run_search(browser, queries: list[str], cities: list[str], max_results: int):
    index = load_json(INDEX_FILE, {})
    done = set(load_json(SEARCH_STATE, []))
    todo = [(q, c) for c in cities for q in queries if f"{q}|{c}" not in done]
    log(f"SEARCH: {len(todo)} searches to run ({len(done)} already done)")
    ctx = await new_context(browser)
    page = await ctx.new_page()
    for i, (query, city) in enumerate(todo, 1):
        try:
            results = await search_city(page, query, city, max_results)
        except Exception as e:
            log(f"  [{query} | {city}] error: {e}")
            continue
        new = 0
        for r in results:
            key = place_key(r["url"])
            if not key:
                continue
            if key not in index:
                index[key] = {"url": r["url"].split("?")[0] + "?hl=en", "name": r["name"], "found_in": [city]}
                new += 1
            elif city not in index[key]["found_in"]:
                index[key]["found_in"].append(city)
        done.add(f"{query}|{city}")
        save_json(INDEX_FILE, index)
        save_json(SEARCH_STATE, sorted(done))
        log(f"  [{i}/{len(todo)}] {query} | {city}: {len(results)} results, {new} new (total {len(index)})")
        await page.wait_for_timeout(random.randint(1000, 2500))
    await ctx.close()


# --------------------------------------------------------------------------- 2. details

TIME_RE = re.compile(r"(\d{1,2})(?::(\d{2}))?\s*(am|pm)?", re.I)


def to_24h(t: str, fallback_ampm: str | None) -> str:
    m = TIME_RE.fullmatch(t.strip())
    if not m:
        return t.strip()
    h, mnt, ap = int(m.group(1)), int(m.group(2) or 0), (m.group(3) or fallback_ampm or "").lower()
    if ap == "pm" and h != 12:
        h += 12
    if ap == "am" and h == 12:
        h = 0
    return f"{h:02d}:{mnt:02d}"


def parse_hours_text(text: str) -> list[str]:
    """'9 am–12 pm, 6:30–9:30 pm' -> ['09:00-12:00', '18:30-21:30']"""
    text = text.replace(" ", " ").replace(" ", " ").strip()
    low = text.lower()
    if "closed" in low:
        return []
    if "24 hours" in low:
        return ["00:00-24:00"]
    out = []
    for part in re.split(r",|\n", text):
        part = part.strip()
        if not part:
            continue
        bits = re.split(r"\s*[–\-]\s*|\s+to\s+", part)
        if len(bits) != 2:
            continue
        start, end = bits
        end_ap = (TIME_RE.fullmatch(end.strip()) or [None, None, None, None])[3]
        out.append(f"{to_24h(start, end_ap)}-{to_24h(end, None)}")
    return out


EXTRACT_JS = r"""
() => {
  const q = s => document.querySelector(s);
  const qa = s => [...document.querySelectorAll(s)];
  const txt = el => el ? el.innerText.trim() : null;
  const item = id => q(`[data-item-id="${id}"]`);
  const lbl = (el, prefix) => {
    if (!el) return null;
    let a = (el.getAttribute('aria-label') || '').trim();
    return a.startsWith(prefix) ? a.slice(prefix.length).trim() : (txt(el) || a || null);
  };
  const phoneEl = q('[data-item-id^="phone:tel:"]');
  const ratingEl = q('div.F7nice span[aria-hidden="true"]');
  const reviewsEl = q('div.F7nice span[aria-label*="review"]');
  let hours = {};
  qa('table.eK4R0e tr, table tr.y0skZc').forEach(tr => {
    const tds = tr.querySelectorAll('td');
    if (tds.length >= 2) {
      const day = tds[0].innerText.trim().split('\n')[0];
      const li = tr.querySelector('li') ? [...tr.querySelectorAll('li')].map(l => l.innerText.trim()).join(', ')
               : tds[1].innerText.trim();
      hours[day] = li || tds[1].getAttribute('aria-label') || '';
    }
  });
  const hoursAria = qa('[aria-label]').map(e => e.getAttribute('aria-label'))
      .find(a => /monday/i.test(a) && /tuesday/i.test(a) && /sunday/i.test(a)) || null;
  const imgs = qa('img').map(i => i.src)
      .concat(qa('[style*="background-image"]').map(e => (e.style.backgroundImage.match(/url\("?(.*?)"?\)/)||[])[1]))
      .filter(s => s && /googleusercontent\.com\/(p|gps-cs|gps-proxy|grass-cs|geougc)/.test(s));
  const closedPerm = /permanently closed/i.test(document.body.innerText.slice(0, 5000));
  const closedTemp = /temporarily closed/i.test(document.body.innerText.slice(0, 5000));
  return {
    name: txt(q('h1.DUwDvf')) || txt(q('h1')),
    category: txt(q('button.DkEaL')) || txt(q('span.DkEaL')),
    rating: ratingEl ? parseFloat(ratingEl.innerText.replace(',', '.')) : null,
    review_count: reviewsEl ? parseInt((reviewsEl.getAttribute('aria-label')||'').replace(/[^0-9]/g,'')) || null : null,
    address: lbl(item('address'), 'Address:'),
    phone: lbl(phoneEl, 'Phone:'),
    website: item('authority') ? item('authority').href : null,
    plus_code: lbl(item('oloc'), 'Plus code:'),
    description: txt(q('div.PYvSYb')),
    booking_url: q('a[data-item-id="action:3"]') ? q('a[data-item-id="action:3"]').href : null,
    hours_table: hours,
    hours_aria: hoursAria,
    images: imgs,
    permanently_closed: closedPerm,
    temporarily_closed: closedTemp,
  };
}
"""


def clean_image(url: str, size="w1600-h1200-k-no") -> str | None:
    if not url or "googleusercontent" not in url:
        return None
    if re.search(r"/a-?/", url):        # user avatars
        return None
    base = re.sub(r"=[wshkpno0-9\-]+$", "", url)
    return f"{base}={size}"


async def expand_hours(page: Page):
    for sel in ('[aria-label="Show open hours for the week"]',
                'div.OMl5r[role="button"]', 'span.puWIL', '[jsaction*="openhours"]'):
        el = page.locator(sel).first
        if await el.count():
            try:
                await el.click(timeout=3000)
                await page.wait_for_timeout(800)
                if await page.locator("table tr").count() >= 7:
                    return
            except Exception:
                pass


async def collect_gallery(page: Page, max_images: int) -> list[str]:
    """Open the photo gallery and grab extra photo URLs."""
    urls: list[str] = []
    btn = page.locator('button[aria-label^="Photo of"], button.aoRNLd').first
    if not await btn.count():
        return urls
    try:
        await btn.click(timeout=4000)
        await page.wait_for_timeout(2500)
        for _ in range(3):
            found = await page.eval_on_selector_all(
                '[style*="background-image"], img',
                """els => els.map(e => e.tagName === 'IMG' ? e.src :
                     (e.style.backgroundImage.match(/url\\("?(.*?)"?\\)/)||[])[1]).filter(Boolean)""")
            for u in found:
                c = clean_image(u)
                if c and c not in urls:
                    urls.append(c)
            if len(urls) >= max_images:
                break
            await page.mouse.wheel(0, 2500)
            await page.wait_for_timeout(1200)
    except Exception:
        pass
    return urls[:max_images]


async def scrape_place(page: Page, key: str, meta: dict, max_images: int) -> dict:
    await goto(page, meta["url"])
    await page.wait_for_selector("h1.DUwDvf", timeout=25000)
    await page.wait_for_timeout(1500)
    await expand_hours(page)
    raw = await page.evaluate(EXTRACT_JS)

    # Opening hours -> {"monday": ["09:00-17:00"], ...}
    hours_raw = {}
    for day, val in raw["hours_table"].items():
        d = day.strip().lower()
        if d in DAYS:
            hours_raw[d] = val.replace("\n", ", ")
    if len(hours_raw) < 7 and raw["hours_aria"]:
        for chunk in raw["hours_aria"].split(";"):
            m = re.match(r"\s*(\w+),\s*(.+)", chunk)
            if m and m.group(1).lower() in DAYS:
                hours_raw[m.group(1).lower()] = re.sub(r"\.\s*Hide.*$", "", m.group(2)).strip(" .")
    hours_raw = {d: hours_raw[d] for d in DAYS if d in hours_raw}
    opening_hours = {d: parse_hours_text(hours_raw[d]) for d in DAYS if d in hours_raw} or None

    images = []
    for u in raw["images"]:
        c = clean_image(u)
        if c and c not in images:
            images.append(c)
    if max_images and len(images) < max_images:
        for u in await collect_gallery(page, max_images):
            if u not in images:
                images.append(u)

    final_url = page.url
    lat, lng = coords_from_url(final_url)
    if lat is None:
        lat, lng = coords_from_url(meta["url"])

    addr = (raw["address"] or "").strip()
    m = re.search(r"(\d{4}\s?[A-Z]{2})\s+([^,]+)$", addr)
    postcode, city = (m.group(1), m.group(2).strip()) if m else (None, None)
    street = addr.split(",")[0].strip() if addr else None

    return {
        "id": key,
        "name": raw["name"],
        "category": raw["category"],
        "address": addr or None,
        "street": street,
        "postcode": postcode,
        "city": city,
        "lat": lat,
        "lng": lng,
        "phone": raw["phone"],
        "website": raw["website"],
        "booking_url": raw["booking_url"],
        "rating": raw["rating"],
        "review_count": raw["review_count"],
        "description": raw["description"],
        "opening_hours": opening_hours,
        "opening_hours_raw": hours_raw or None,
        "images": images[:max_images] if max_images else images,
        "status": ("permanently_closed" if raw["permanently_closed"]
                   else "temporarily_closed" if raw["temporarily_closed"] else "open"),
        "google_maps_url": meta["url"],
        "found_in_searches": meta.get("found_in", []),
        "scraped_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }


def load_details() -> dict:
    out = {}
    if DETAILS_FILE.exists():
        for line in DETAILS_FILE.read_text(encoding="utf-8").splitlines():
            if line.strip():
                d = json.loads(line)
                out[d["id"]] = d
    return out


async def run_details(browser, workers: int, max_images: int, limit: int | None):
    index = load_json(INDEX_FILE, {})
    done = load_details()
    todo = [(k, v) for k, v in index.items() if k not in done]
    if limit:
        todo = todo[:limit]
    log(f"DETAILS: {len(todo)} places to scrape ({len(done)} already done)")
    queue: asyncio.Queue = asyncio.Queue()
    for t in todo:
        queue.put_nowait(t)
    lock = asyncio.Lock()
    counter = {"n": 0}

    async def worker(wid: int):
        ctx = await new_context(browser)
        page = await ctx.new_page()
        # Block heavy stuff we don't need (fonts, map tiles) to speed things up.
        await page.route(re.compile(r".*(\.woff2?|/maps/vt\?|/kh/v=|/maps/vt/).*"),
                         lambda r: r.abort())
        while not queue.empty():
            key, meta = await queue.get()
            for attempt in range(2):
                try:
                    rec = await scrape_place(page, key, meta, max_images)
                    async with lock:
                        with DETAILS_FILE.open("a", encoding="utf-8") as f:
                            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
                        counter["n"] += 1
                        log(f"  [{counter['n']}/{len(todo)}] {rec['name']} | {rec['city']} | "
                            f"{rec['category']} | site={'y' if rec['website'] else 'n'} "
                            f"hours={'y' if rec['opening_hours'] else 'n'} imgs={len(rec['images'])}")
                    break
                except Exception as e:
                    if attempt:
                        log(f"  FAILED {meta.get('name')}: {str(e).splitlines()[0]}")
                    else:
                        await page.wait_for_timeout(3000)
            await page.wait_for_timeout(random.randint(800, 2000))
        await ctx.close()

    await asyncio.gather(*(worker(i) for i in range(workers)))


# --------------------------------------------------------------------------- 3. emails

EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,24}")
BAD_EMAIL = re.compile(
    r"(\.(png|jpe?g|gif|webp|svg|css|js)$|example\.|sentry|wixpress|domain\.|"
    r"yourname|youremail|email@|name@|test@|@sentry|godaddy|cloudflare|placeholder|"
    r"@2x|\.wix|u00|noreply|no-reply|^(jouw|uw|je|your|naam|voorbeeld|user)@|"
    r"@(website|email|e-mail|mail|domein|domain|voorbeeld|example|company|bedrijf)\.[a-z]+$)", re.I)
SOCIAL_RE = {
    "instagram": re.compile(r"https?://(?:www\.)?instagram\.com/[A-Za-z0-9_.\-]+/?", re.I),
    "facebook": re.compile(r"https?://(?:www\.|m\.)?facebook\.com/[A-Za-z0-9_.\-/]+", re.I),
    "linkedin": re.compile(r"https?://(?:[a-z]{2,3}\.)?linkedin\.com/(?:company|in)/[A-Za-z0-9_\-]+/?", re.I),
    "tiktok": re.compile(r"https?://(?:www\.)?tiktok\.com/@[A-Za-z0-9_.\-]+", re.I),
    "youtube": re.compile(r"https?://(?:www\.)?youtube\.com/(?:@|channel/|c/|user/)[A-Za-z0-9_.\-]+", re.I),
}
CONTACT_HINTS = ("contact", "over-ons", "overons", "about", "info", "impressum",
                 "studio", "locatie", "algemene-voorwaarden", "privacy")


def decode_cfemail(enc: str) -> str:
    key = int(enc[:2], 16)
    return "".join(chr(int(enc[i:i + 2], 16) ^ key) for i in range(2, len(enc), 2))


def extract_emails(text: str) -> set[str]:
    text = html.unescape(text)
    found = set()
    for enc in re.findall(r'data-cfemail="([0-9a-f]+)"', text):
        try:
            found.add(decode_cfemail(enc))
        except Exception:
            pass
    text = unquote(text).replace("[at]", "@").replace("(at)", "@").replace(" [dot] ", ".")
    for e in EMAIL_RE.findall(text):
        e = e.strip(".").lower()
        local, _, dom = e.partition("@")
        if "+" in local and ("_+" in local or "+_" in local or "%" in local):
            local = re.split(r"[+%]", local)[-1].lstrip("_.")  # obfuscation leftovers
        e = f"{local}@{dom}"
        if not BAD_EMAIL.search(e) and len(e) < 80:
            found.add(e)
    return found


def crawl_site(website: str) -> dict:
    sess = requests.Session()
    sess.headers.update({"User-Agent": UA, "Accept-Language": "nl,en;q=0.8"})
    emails, socials = set(), {}
    base_host = urlparse(website).netloc.replace("www.", "")

    def fetch(url):
        try:
            r = sess.get(url, timeout=12, allow_redirects=True)
            if r.ok and "text/html" in r.headers.get("content-type", ""):
                return r.text, r.url
        except Exception:
            pass
        return None, url

    body, final = fetch(website)
    if not body:
        return {"emails": [], "socials": {}}
    pages = [body]
    links = set()
    for href in re.findall(r'href=["\']([^"\'#]+)["\']', body):
        full = urljoin(final, href)
        if urlparse(full).netloc.replace("www.", "") == base_host and \
                any(h in full.lower() for h in CONTACT_HINTS):
            links.add(full.split("?")[0])
    for link in sorted(links, key=lambda l: ("contact" not in l.lower(), len(l)))[:4]:
        b, _ = fetch(link)
        if b:
            pages.append(b)
    for p in pages:
        emails |= extract_emails(p)
        for name, rx in SOCIAL_RE.items():
            if name not in socials:
                for m in rx.findall(p):
                    if not re.search(r"/(sharer|share|plugins|tr|dialog|intent)", m):
                        socials[name] = m.rstrip("/")
                        break
    # Prefer addresses on the studio's own domain.
    ranked = sorted(emails, key=lambda e: (base_host.split(".")[0] not in e, not e.startswith("info"), e))
    return {"emails": ranked, "socials": socials}


def run_emails(threads: int):
    details = load_details()
    cache = load_json(EMAILS_FILE, {})
    sites = sorted({d["website"] for d in details.values() if d.get("website")} - set(cache))
    log(f"EMAILS: crawling {len(sites)} websites ({len(cache)} cached)")
    with ThreadPoolExecutor(threads) as pool:
        for i, (site, res) in enumerate(zip(sites, pool.map(crawl_site, sites)), 1):
            cache[site] = res
            log(f"  [{i}/{len(sites)}] {site} -> {', '.join(res['emails'][:2]) or '-'}")
            if i % 10 == 0:
                save_json(EMAILS_FILE, cache)
    save_json(EMAILS_FILE, cache)


# --------------------------------------------------------------------------- 4. export

NL_BBOX = (50.70, 53.60, 3.30, 7.25)   # lat_min, lat_max, lng_min, lng_max


def is_pilates(d: dict) -> bool:
    blob = f"{d.get('name') or ''} {d.get('category') or ''}".lower()
    return "pilates" in blob or "reformer" in blob


def in_nl(d: dict) -> bool:
    addr = (d.get("address") or "").lower()
    if any(c in addr for c in ("belgium", "belgië", "germany", "deutschland", "duitsland")):
        return False
    if d.get("postcode"):
        return True
    lat, lng = d.get("lat"), d.get("lng")
    return lat is not None and NL_BBOX[0] <= lat <= NL_BBOX[1] and NL_BBOX[2] <= lng <= NL_BBOX[3]


def download_images(studios: list[dict]):
    sess = requests.Session()
    sess.headers["User-Agent"] = UA
    for s in studios:
        folder = DATA / "images" / s["slug"]
        local = []
        for i, url in enumerate(s["images"]):
            path = folder / f"{i + 1}.jpg"
            if not path.exists():
                try:
                    r = sess.get(url, timeout=20)
                    if r.ok:
                        folder.mkdir(parents=True, exist_ok=True)
                        path.write_bytes(r.content)
                except Exception:
                    continue
            if path.exists():
                local.append(str(path.relative_to(DATA)).replace("\\", "/"))
        s["images_local"] = local
        log(f"  images {s['slug']}: {len(local)}")


def run_export(include_all: bool, dl_images: bool):
    details = load_details()
    emails = load_json(EMAILS_FILE, {})
    studios, slugs, seen = [], set(), set()
    # Best record first, so duplicates (same place found via two URL forms) are dropped.
    order = {k: i for i, k in enumerate(details)}
    kept = []
    for d in sorted(details.values(), key=lambda d: -(d.get("review_count") or 0)):
        if not include_all and (not is_pilates(d) or not in_nl(d) or d["status"] == "permanently_closed"):
            continue
        fid = re.search(r"!1s(0x[0-9a-f]+:0x[0-9a-f]+)", d.get("google_maps_url") or "")
        norm = lambda x: re.sub(r"[^a-z0-9]", "", (x or "").lower())
        keys = {f"addr:{norm(d['name'])}|{norm(d.get('address'))}"} | ({f"fid:{fid.group(1)}"} if fid else set())
        if keys & seen:
            continue
        seen |= keys
        kept.append(d)
    # Assign slugs in original scrape order so they match folders in data/images.
    for d in sorted(kept, key=lambda d: order[d["id"]]):
        e = emails.get(d.get("website") or "", {})
        slug = slugify(f"{d['name']} {d.get('city') or ''}") or d["id"]
        base, n = slug, 2
        while slug in slugs:
            slug, n = f"{base}-{n}", n + 1
        slugs.add(slug)
        studios.append({
            "slug": slug,
            **{k: d.get(k) for k in ("id", "name", "category", "address", "street", "postcode",
                                     "city", "lat", "lng", "phone")},
            "email": (e.get("emails") or [None])[0],
            "all_emails": e.get("emails", []),
            **{k: d.get(k) for k in ("website", "booking_url")},
            "socials": e.get("socials", {}),
            **{k: d.get(k) for k in ("rating", "review_count", "description", "opening_hours",
                                     "opening_hours_raw", "images", "status", "google_maps_url",
                                     "scraped_at")},
        })
    studios.sort(key=lambda s: ((s["city"] or "~").lower(), s["name"].lower()))
    if dl_images:
        download_images(studios)

    save_json(DATA / "studios.json", studios)

    cols = ["slug", "name", "category", "street", "postcode", "city", "address", "lat", "lng",
            "phone", "email", "all_emails", "website", "booking_url", "instagram", "facebook",
            "rating", "review_count", *[f"hours_{d}" for d in DAYS], "image_1", "images",
            "status", "google_maps_url", "id"]
    with (DATA / "studios.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        for s in studios:
            row = dict(s)
            row["all_emails"] = "; ".join(s["all_emails"])
            row["instagram"] = s["socials"].get("instagram")
            row["facebook"] = s["socials"].get("facebook")
            oh = s["opening_hours"] or {}
            for d in DAYS:
                row[f"hours_{d}"] = ("closed" if d in oh and not oh[d] else ", ".join(oh.get(d, [])))
            row["image_1"] = (s["images"] or [None])[0]
            row["images"] = " | ".join(s["images"])
            w.writerow(row)

    with_email = sum(1 for s in studios if s["email"])
    with_hours = sum(1 for s in studios if s["opening_hours"])
    log(f"EXPORT: {len(studios)} studios (of {len(details)} scraped) -> data/studios.json, data/studios.csv")
    log(f"        {with_email} with e-mail, {with_hours} with opening hours, "
        f"{sum(1 for s in studios if s['images'])} with images")


# --------------------------------------------------------------------------- main

async def main_async(args):
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=not args.headful,
                                          args=["--disable-blink-features=AutomationControlled"])
        if "search" in args.steps:
            await run_search(browser, args.query, args.cities or CITIES, args.max_per_city)
        if "details" in args.steps:
            await run_details(browser, args.workers, args.max_images, args.limit)
        await browser.close()


def main():
    ap = argparse.ArgumentParser(description="Scrape Pilates studios in NL from Google Maps")
    ap.add_argument("--query", nargs="+", default=["pilates studio", "reformer pilates"],
                    help="search terms, each is run per city")
    ap.add_argument("--cities", nargs="*", help="only these cities (default: all in cities.py)")
    ap.add_argument("--steps", nargs="*", default=["search", "details", "emails", "export"],
                    choices=["search", "details", "emails", "export"])
    ap.add_argument("--max-per-city", type=int, default=120)
    ap.add_argument("--max-images", type=int, default=8, help="photos per studio (0 = only visible ones)")
    ap.add_argument("--workers", type=int, default=3, help="parallel browser tabs for details")
    ap.add_argument("--threads", type=int, default=12, help="parallel website crawls for e-mails")
    ap.add_argument("--limit", type=int, help="max places to scrape details for (testing)")
    ap.add_argument("--headful", action="store_true", help="show the browser")
    ap.add_argument("--download-images", action="store_true", help="save photos to data/images/")
    ap.add_argument("--include-all", action="store_true",
                    help="export everything found, not only NL pilates studios")
    ap.add_argument("--reset", action="store_true", help="delete previous progress first")
    args = ap.parse_args()

    DATA.mkdir(exist_ok=True)
    if args.reset:
        for f in (INDEX_FILE, SEARCH_STATE, DETAILS_FILE, EMAILS_FILE):
            f.unlink(missing_ok=True)

    if {"search", "details"} & set(args.steps):
        asyncio.run(main_async(args))
    if "emails" in args.steps:
        run_emails(args.threads)
    if "export" in args.steps:
        run_export(args.include_all, args.download_images)


if __name__ == "__main__":
    if sys.platform == "win32":
        sys.stdout.reconfigure(encoding="utf-8")
    main()
