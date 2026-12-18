"""
Google Maps scraper for Pilates studios in the Netherlands (no Google API).

Pipeline (each step is resumable, progress is stored in ./data):
  1. search   - search Google Maps per city, collect place URLs
  2. details  - open each place page, extract name/address/phone/website/hours/images/...
  3. emails   - crawl each studio's own website for e-mail addresses + social links
  3b. prices  - (opt-in) find the price list on each studio's website: trial class, single class,
                class cards, memberships, private lessons. Falls back to a real browser for sites
                that load their prices with JavaScript.
  3c. classes - (opt-in) detect which classes each studio offers (reformer, mat, wall, barre, hot,
                prenatal, private, ...), plus class length and max group size, from its website.
  4. export   - write data/studios.json + data/studios.csv (and optionally download images)

Usage:
  python scraper.py                      # full run, all cities
  python scraper.py --cities Utrecht Delft --limit 5   # quick test
  python scraper.py --download-images    # also save photos to data/images/
  python scraper.py --headful            # watch the browser work
  python scraper.py --steps prices export   # (re)scrape prices from the studio websites
  python scraper.py --steps classes export  # detect class types (reformer, mat, barre, ...)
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
PRICES_FILE = DATA / "prices.json"           # website -> {price_pages, prices, summary}
CLASSES_FILE = DATA / "classes.json"         # website -> {tags, class_minutes, max_group_size, ...}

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


# --------------------------------------------------------------------------- 3b. prices

# Words that mark a page (link text or URL) as likely to hold the price list.
PRICE_LINK_HINTS = ("prijs", "prijzen", "tarief", "tarieven", "pricing", "prices", "price",
                    "abonnement", "lidmaatschap", "membership", "strippenkaart", "rittenkaart",
                    "lessenkaart", "pakket", "packages", "kosten", "rates", "aanbod", "proefles",
                    "intro", "kennismak", "tickets", "passes", "credits")
SKIP_PRICE_URL = re.compile(r"/(?:shop|winkel|product|producten|cart|winkelmand|webshop|cadeau|gift)", re.I)
PRICE_RE = re.compile(
    r"(?:€|&euro;|\bEUR\b)\s*(\d{1,4}(?:[.,]\d{1,2})?)(?:\s*,[-–])?"
    r"|(\d{1,4}(?:,\d{2})?)\s*(?:€|euro\b|EUR\b)", re.I)
PRICE_KINDS = [  # (kind, pattern) - first match wins, checked against the label
    ("trial", re.compile(r"proef|trial|kennismak|intro|eerste les|first class|try ?out|welkom", re.I)),
    ("private", re.compile(r"priv[ée]|private|personal|1[- ]?op[- ]?1|one[- ]?on[- ]?one|duo", re.I)),
    ("monthly", re.compile(r"per maand|p\.?/?m\.?\b|/ ?(?:maand|mnd|month)|maandelijks|monthly|"
                           r"abonnement|membership|lidmaatschap|onbeperkt|unlimited|per 4 weken", re.I)),
    ("card", re.compile(r"\b(?:[2-9]|\d\d)\s*(?:x|keer)?\s*(?:[\w-]+\s+)?(?:lessen|classes|credits|ritten|"
                        r"rides|beurten|strippen|sessies|sessions|trainingen)\b|strippenkaart|rittenkaart|"
                        r"lessenkaart|knipkaart|class ?card|class ?pack|\d+[- ]?(?:rit|les)kaart", re.I)),
    ("single", re.compile(r"losse (?:\w+ ?)?(?:les|training|class)|single|drop[- ]?in|^1\s*x?\s*(?:\w+ )?"
                          r"(?:les|class|credit)\b|one class|enkele les", re.I)),
    ("per_class", re.compile(r"per (?:les|class|training|sessie)|/ ?(?:les|class|each)\b|p\.?/?les|"
                             r"per stuk|^each", re.I)),
]
# The unit right after a price ("/each", "per les", "per jaar") says more than the package name.
UNIT_KINDS = [("per_class", PRICE_KINDS[-1][1]),
              ("monthly", re.compile(r"maand|mnd|month|4 weken|28 days|p\.?/?m\b", re.I)),
              ("yearly", re.compile(r"jaar|year", re.I))]
UNIT_LABEL = re.compile(r"^(?:per |/|p\.?/|each|in total|totaal|incl|excl)|^[\W\d]*$", re.I)
KIND_RANGE = {"trial": (5, 120), "single": (8, 60), "per_class": (5, 60), "card": (20, 1500),
              "monthly": (20, 600), "private": (25, 400)}
BLOCK_TAGS = re.compile(r"<\s*(?:br|/p|/div|/li|/h[1-6]|/tr|/td|/th|/section|/article|/button|/a)\b[^>]*>", re.I)
NOT_PRICE_CONTEXT = re.compile(r"cadeaubon|gift ?card|verzend|shipping|btw-nummer|kvk|boete|"
                               r"annuler|no[- ]?show|inschrijfgeld|registration fee|borg|deposit", re.I)


def html_to_lines(body: str) -> list[str]:
    body = re.sub(r"<(script|style|noscript|svg|head)\b.*?</\1\s*>", " ", body, flags=re.I | re.S)
    body = re.sub(r"<!--.*?-->", " ", body, flags=re.S)
    body = BLOCK_TAGS.sub("\n", body)
    body = html.unescape(re.sub(r"<[^>]+>", " ", body))
    lines = []
    for line in body.split("\n"):
        line = re.sub(r"\s+", " ", line).strip()
        if line:
            lines.append(line)
    return lines


def unspace(text: str) -> str:
    """'T r i a l C l a s s' (letter-spaced headings) -> 'TrialClass'."""
    return text.replace(" ", "") if re.fullmatch(r"(?:\S ){3,}\S", text) else text


def parse_amount(raw: str) -> float | None:
    try:
        val = float(raw.replace(".", "").replace(",", ".") if "," in raw else raw)
    except ValueError:
        return None
    return val if 5 <= val <= 600 else None


def extract_prices(body: str) -> list[dict]:
    """Find euro amounts and give each one a short label from its own line or the lines above."""
    lines = html_to_lines(body)
    out, seen = [], set()
    for i, line in enumerate(lines):
        for m in PRICE_RE.finditer(line):
            amount = parse_amount(m.group(1) or m.group(2))
            if amount is None:
                continue
            own = PRICE_RE.sub(" ", line)
            own = re.sub(r"\s+", " ", re.sub(r"(?i)\b(?:vanaf|nu|slechts|voor|only|from)\b|[|:·•\-–]+$", " ", own)).strip(" :-–|·•")
            own = unspace(own)
            label = own if len(own) >= 3 and not UNIT_LABEL.search(own) else ""
            unit = own if own and UNIT_LABEL.search(own) and len(own) <= 40 else ""
            j = i - 1
            while not label and j >= max(0, i - 3):  # pricing cards: the title sits above
                cand = unspace(lines[j])
                if not PRICE_RE.search(cand) and 2 < len(cand) <= 80 and not UNIT_LABEL.search(cand):
                    label = cand
                j -= 1
            if not label or len(label) > 140 or NOT_PRICE_CONTEXT.search(label):
                continue
            full = f"{label} {unit}".strip()
            context = " ".join(lines[max(0, i - 2): i + 2])
            kind = next((k for k, rx in UNIT_KINDS if unit and rx.search(unit)), "other")
            for text in ((label, full, context) if kind == "other" else ()):  # most specific text first
                kind = next((k for k, rx in PRICE_KINDS if rx.search(text)), "other")
                if kind != "other":
                    break
            lo, hi = KIND_RANGE.get(kind, (5, 600))
            if not lo <= amount <= hi:
                kind = "other"
            label = full
            key = (label.lower(), amount)
            if key not in seen:
                seen.add(key)
                out.append({"label": label[:120], "amount": amount, "kind": kind})
    return out


def summarize_prices(prices: list[dict]) -> dict:
    def lowest(kind):
        vals = [p["amount"] for p in prices if p["kind"] == kind]
        return min(vals) if vals else None
    return {
        "trial_from": lowest("trial"),
        "single_class_from": lowest("single"),
        "per_class_from": lowest("per_class"),
        "class_card_from": lowest("card"),
        "monthly_from": lowest("monthly"),
        "private_from": lowest("private"),
    }


def crawl_prices(website: str) -> dict:
    sess = requests.Session()
    sess.headers.update({"User-Agent": UA, "Accept-Language": "nl,en;q=0.8"})
    base_host = urlparse(website).netloc.replace("www.", "")

    def fetch(url):
        try:
            r = sess.get(url, timeout=12, allow_redirects=True)
            if r.ok and "text/html" in r.headers.get("content-type", ""):
                return r.text, r.url
        except Exception:
            pass
        return None, url

    home, final = fetch(website)
    result = {"price_pages": [], "prices": [], "summary": summarize_prices([])}
    if not home:
        return result
    scored = {}
    for href, text in re.findall(r'<a\b[^>]*href=["\']([^"\'#]+)["\'][^>]*>(.*?)</a>', home, re.I | re.S):
        full = urljoin(final, href).split("?")[0].rstrip("/")
        host = urlparse(full).netloc.replace("www.", "")
        if host != base_host or not full.startswith("http") or SKIP_PRICE_URL.search(full):
            continue
        blob = f"{urlparse(full).path} {re.sub(r'<[^>]+>', ' ', text)}".lower()
        score = sum(h in blob for h in PRICE_LINK_HINTS)
        score += 3 * any(h in blob for h in ("prijs", "prijzen", "tarie", "pricing", "prices"))
        if score:
            scored[full] = max(score, scored.get(full, 0))
    pages = [(final, home)]
    for link in sorted(scored, key=lambda l: (-scored[l], len(l)))[:4]:
        b, u = fetch(link)
        if b:
            pages.append((u, b))
    for url, body in pages:
        merge_prices(result, url, extract_prices(body))
    return result


def merge_prices(result: dict, url: str, found: list[dict]):
    if not found:
        return
    if url not in result["price_pages"]:
        result["price_pages"].append(url)
    have = {(q["label"].lower(), q["amount"]) for q in result["prices"]}
    for p in found:
        if (p["label"].lower(), p["amount"]) not in have and len(result["prices"]) < 40:
            have.add((p["label"].lower(), p["amount"]))
            result["prices"].append(p)
    result["summary"] = summarize_prices(result["prices"])


async def page_html(page: Page) -> str:
    """The page plus any embedded booking widgets (iframes)."""
    parts = [await page.content()]
    for frame in page.frames[1:6]:
        try:
            parts.append(await asyncio.wait_for(frame.content(), 5))
        except Exception:
            pass
    return "\n".join(parts)


async def crawl_prices_browser(ctx: BrowserContext, website: str) -> dict:
    """Fallback for sites that build their pages (or price widgets) with JavaScript."""
    result = {"price_pages": [], "prices": [], "summary": summarize_prices([]), "method": "browser"}
    page = await ctx.new_page()
    try:
        async def visit(url):
            await page.goto(url, timeout=25000, wait_until="domcontentloaded")
            try:
                await page.wait_for_load_state("networkidle", timeout=8000)
            except Exception:
                pass
            await page.wait_for_timeout(800)
            merge_prices(result, page.url, extract_prices(await page_html(page)))

        await visit(website)
        base_host = urlparse(page.url).netloc.replace("www.", "")
        links = await page.eval_on_selector_all(
            "a[href]", "as => as.map(a => [a.href, (a.innerText || '').slice(0, 80)])")
        scored = {}
        for href, text in links:
            full = href.split("#")[0].split("?")[0].rstrip("/")
            if urlparse(full).netloc.replace("www.", "") != base_host or SKIP_PRICE_URL.search(full):
                continue
            blob = f"{urlparse(full).path} {text}".lower()
            score = sum(h in blob for h in PRICE_LINK_HINTS)
            score += 3 * any(h in blob for h in ("prijs", "prijzen", "tarie", "pricing", "prices"))
            if score and full != page.url.rstrip("/"):
                scored[full] = max(score, scored.get(full, 0))
        for link in sorted(scored, key=lambda l: (-scored[l], len(l)))[:3]:
            try:
                await visit(link)
            except Exception:
                pass
    except Exception:
        pass
    finally:
        try:
            await asyncio.wait_for(page.close(), 10)
        except Exception:
            pass
    return result


async def run_prices_browser(sites: list[str], cache: dict, workers: int):
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--disable-blink-features=AutomationControlled"])
        ctx = await browser.new_context(locale="nl-NL", user_agent=UA)
        await ctx.route("**/*.{png,jpg,jpeg,gif,webp,avif,mp4,webm,woff,woff2}", lambda r: r.abort())
        queue: asyncio.Queue = asyncio.Queue()
        for s in sites:
            queue.put_nowait(s)
        done = 0

        async def worker():
            nonlocal done
            while not queue.empty():
                site = queue.get_nowait()
                try:  # hard limit: some sites or widgets never finish loading
                    res = await asyncio.wait_for(crawl_prices_browser(ctx, site), 120)
                except Exception:
                    res = {"price_pages": [], "prices": [], "summary": summarize_prices([]),
                           "method": "browser-timeout"}
                cache[site] = res
                done += 1
                short = ", ".join(f"{k.rsplit('_', 1)[0]} €{v:g}" for k, v in res["summary"].items() if v) or "-"
                log(f"  [browser {done}/{len(sites)}] {site} -> {short}")
                if done % 10 == 0:
                    save_json(PRICES_FILE, cache)

        await asyncio.gather(*(worker() for _ in range(workers)))
        await browser.close()


def run_prices(threads: int, workers: int = 4, limit: int | None = None):
    details = load_details()
    cache = load_json(PRICES_FILE, {})
    all_sites = sorted({d["website"] for d in details.values() if d.get("website") and is_pilates(d)})
    sites = [s for s in all_sites if s not in cache]
    if limit:
        sites = sites[:limit]
    log(f"PRICES: crawling {len(sites)} websites ({len(cache)} cached)")
    with ThreadPoolExecutor(threads) as pool:
        for i, (site, res) in enumerate(zip(sites, pool.map(crawl_prices, sites)), 1):
            cache[site] = res
            short = ", ".join(f"{k.rsplit('_', 1)[0]} €{v:g}" for k, v in res["summary"].items() if v) or "-"
            log(f"  [{i}/{len(sites)}] {site} -> {short}")
            if i % 10 == 0:
                save_json(PRICES_FILE, cache)
    save_json(PRICES_FILE, cache)

    retry = [s for s in all_sites if s in cache and not cache[s]["prices"] and not cache[s].get("method")]
    if limit:
        retry = [s for s in retry if s in sites]
    if retry:
        log(f"PRICES: {len(retry)} websites without prices, retrying them in a real browser")
        asyncio.run(run_prices_browser(retry, cache, workers))
        save_json(PRICES_FILE, cache)
    found = sum(1 for r in cache.values() if r["prices"])
    log(f"PRICES: prices found on {found}/{len(cache)} websites")


# --------------------------------------------------------------------------- 3c. classes

# Class types and other facts, detected by keywords in the text of the studio's website.
# (key, group, regex). Groups: type = kind of class, level, audience, format.
CLASS_TAGS = [
    ("reformer", "type", r"reformer"),
    ("mat", "type", r"mat ?pilates|matwork|mat[- ]?(?:les|lessen|class|classes|training)\b|pilates op de mat|matlessen"),
    ("wall", "type", r"wall ?(?:pilates|tower|unit)|tower ?(?:pilates|les|class)|pilates ?tower"),
    ("chair", "type", r"wunda ?chair|(?:pilates|combo|stability) ?chair|chair ?(?:pilates|les|lessen|class)"),
    ("cadillac", "type", r"cadillac|trapeze ?table"),
    ("barre", "type", r"\bbarre\b"),
    ("hot", "type", r"hot ?(?:pilates|reformer|mat|barre)|infrarood|infrared|heated (?:studio|room|class)"),
    ("jumpboard", "type", r"jump ?board|cardio ?reformer|reformer ?cardio|jump ?(?:les|class)"),
    ("power", "type", r"power ?pilates|pilates ?(?:sculpt|burn|hiit|fusion|power)|sculpt (?:les|class|reformer)|"
                      r"reformer ?(?:sculpt|burn|hiit|strength)"),
    ("classical", "type", r"klassieke pilates|classical pilates"),
    ("clinical", "type", r"medische pilates|medical pilates|clinical pilates|klinische pilates|fysio ?pilates|"
                         r"pilates (?:bij|voor) (?:rug|nek|klachten|blessures)|therapeutische pilates|pilates (?:en|&) fysio"),
    ("stretch", "type", r"stretch ?(?:les|class|en mobility)|mobility ?(?:les|class)|mobiliteit ?(?:les|training)"),
    ("yoga", "type", r"\byoga\b"),
    ("online", "format", r"online (?:les|lessen|class|classes|pilates|training)|livestream|on[- ]demand"),
    ("private", "format", r"priv[ée] ?(?:les|lessen|training|sessie|sessies)|private (?:session|class|lesson|training)|"
                          r"personal training|1[- ]op[- ]1|one[- ]on[- ]one"),
    ("duo", "format", r"duo ?(?:les|lessen|training|priv[ée]|session|private)"),
    ("small_group", "format", r"kleine groep|small group|max(?:imaal|imum|\.)? ?\d{1,2} (?:personen|deelnemers|mensen|"
                              r"people|participants|cursisten)"),
    ("beginners", "level", r"beginner|starters?(?:cursus|les|programma)|introductie ?(?:les|cursus|programma)|"
                           r"intro ?(?:les|class|cursus|course)|basis ?(?:les|cursus|pilates)|fundamentals"),
    ("advanced", "level", r"gevorderd|advanced (?:les|class|level|reformer|pilates)|intermediate"),
    ("prenatal", "audience", r"zwanger|prenata|pre[- ]natal|postnata|post[- ]natal|na de bevalling|mama ?(?:&|en) ?baby|"
                             r"mom ?(?:&|and) ?baby"),
    ("pelvic", "audience", r"bekkenbodem|pelvic floor"),
    ("seniors", "audience", r"senioren|ouderen|(?:50|55|60|65) ?\+|plus ?pilates|senior (?:pilates|les|class)"),
    ("men", "audience", r"pilates voor mannen|men'?s pilates|mannenles"),
]
CLASS_TAG_RE = [(k, g, re.compile(rx, re.I)) for k, g, rx in CLASS_TAGS]
# Words that are often mentioned in passing need more hits before they count.
CLASS_MIN_HITS = {"yoga": 3, "classical": 2, "barre": 2, "stretch": 2}
NEGATION_RE = re.compile(r"\b(?:niet|geen|not|no|zonder|without)\b[^.!?]{0,40}$", re.I)
CLASS_LINK_HINTS = ("les", "class", "aanbod", "rooster", "schedule", "pilates", "reformer", "barre", "mat",
                    "wall", "tower", "zwanger", "prive", "privé", "private", "workshop", "over", "about",
                    "programma", "diensten", "services", "methode", "training", "cursus")
DURATION_RE = re.compile(r"\b(30|40|45|50|55|60|75|90)\s?(?:min\b|min\.|minuten|minutes|mins)", re.I)
GROUP_RE = re.compile(r"max(?:imaal|imum|\.)?\s?(\d{1,2})\s?(?:personen|deelnemers|mensen|people|participants|"
                      r"cursisten|plekken|spots)", re.I)


def analyze_classes(texts: list[str]) -> dict:
    counts: dict[str, int] = {}
    durations: dict[int, int] = {}
    groups: list[int] = []
    for text in texts:
        for key, _, rx in CLASS_TAG_RE:
            # "niet aanbevolen tijdens de zwangerschap" is not a prenatal class
            n = sum(1 for m in rx.finditer(text) if not NEGATION_RE.search(text[max(0, m.start() - 50):m.start()]))
            if n:
                counts[key] = counts.get(key, 0) + n
        for m in DURATION_RE.findall(text):
            durations[int(m)] = durations.get(int(m), 0) + 1
        groups += [int(g) for g in GROUP_RE.findall(text) if 2 <= int(g) <= 20]
    group_of = {k: g for k, g, _ in CLASS_TAGS}
    tags = {g: [k for k, _, _ in CLASS_TAGS if group_of[k] == g and counts.get(k, 0) >= CLASS_MIN_HITS.get(k, 1)]
            for g in ("type", "level", "audience", "format")}
    return {
        "tags": tags,
        "counts": counts,
        "class_minutes": max(durations, key=lambda d: (durations[d], d)) if durations else None,
        "max_group_size": max(groups) if groups else None,
    }


def class_links(pairs, base_url: str) -> list[str]:
    base_host = urlparse(base_url).netloc.replace("www.", "")
    scored = {}
    for href, text in pairs:
        full = urljoin(base_url, href).split("#")[0].split("?")[0].rstrip("/")
        if urlparse(full).netloc.replace("www.", "") != base_host or SKIP_PRICE_URL.search(full) \
                or re.search(r"privacy|cookie|voorwaarden|terms|login|account|blog/|nieuws|news|vacature", full, re.I):
            continue
        blob = f"{urlparse(full).path} {re.sub(r'<[^>]+>', ' ', text)}".lower()
        score = sum(h in blob for h in CLASS_LINK_HINTS)
        score += 2 * any(h in blob for h in ("lessen", "lesvorm", "aanbod", "classes", "lesrooster"))
        if score and full != base_url.rstrip("/"):
            scored[full] = max(score, scored.get(full, 0))
    return sorted(scored, key=lambda l: (-scored[l], len(l)))[:5]


def crawl_classes(website: str) -> dict:
    sess = requests.Session()
    sess.headers.update({"User-Agent": UA, "Accept-Language": "nl,en;q=0.8"})

    def fetch(url):
        try:
            r = sess.get(url, timeout=12, allow_redirects=True)
            if r.ok and "text/html" in r.headers.get("content-type", ""):
                return r.text, r.url
        except Exception:
            pass
        return None, url

    home, final = fetch(website)
    if not home:
        return {"pages": [], "text_chars": 0, **analyze_classes([])}
    pages = [(final, home)]
    pairs = re.findall(r'<a\b[^>]*href=["\']([^"\'#]+)["\'][^>]*>(.*?)</a>', home, re.I | re.S)
    for link in class_links(pairs, final):
        b, u = fetch(link)
        if b:
            pages.append((u, b))
    texts = [" ".join(html_to_lines(b)) for _, b in pages]
    return {"pages": [u for u, _ in pages], "text_chars": sum(map(len, texts)), **analyze_classes(texts)}


async def crawl_classes_browser(ctx: BrowserContext, website: str) -> dict:
    page = await ctx.new_page()
    pages, texts = [], []
    try:
        async def visit(url):
            await page.goto(url, timeout=25000, wait_until="domcontentloaded")
            try:
                await page.wait_for_load_state("networkidle", timeout=8000)
            except Exception:
                pass
            pages.append(page.url)
            texts.append(" ".join(html_to_lines(await page_html(page))))

        await visit(website)
        pairs = await page.eval_on_selector_all(
            "a[href]", "as => as.map(a => [a.href, (a.innerText || '').slice(0, 80)])")
        for link in class_links(pairs, page.url)[:4]:
            try:
                await visit(link)
            except Exception:
                pass
    except Exception:
        pass
    finally:
        try:
            await asyncio.wait_for(page.close(), 10)
        except Exception:
            pass
    return {"pages": pages, "text_chars": sum(map(len, texts)), "method": "browser", **analyze_classes(texts)}


async def run_classes_browser(sites: list[str], cache: dict, workers: int):
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--disable-blink-features=AutomationControlled"])
        ctx = await browser.new_context(locale="nl-NL", user_agent=UA)
        await ctx.route("**/*.{png,jpg,jpeg,gif,webp,avif,mp4,webm,woff,woff2}", lambda r: r.abort())
        queue: asyncio.Queue = asyncio.Queue()
        for s in sites:
            queue.put_nowait(s)
        done = 0

        async def worker():
            nonlocal done
            while not queue.empty():
                site = queue.get_nowait()
                try:  # hard limit: some sites or widgets never finish loading
                    res = await asyncio.wait_for(crawl_classes_browser(ctx, site), 120)
                except Exception:
                    res = {"pages": [], "text_chars": 0, "method": "browser-timeout", **analyze_classes([])}
                if res["text_chars"] >= cache[site].get("text_chars", 0):
                    cache[site] = res
                else:
                    cache[site]["method"] = "browser"
                done += 1
                log(f"  [browser {done}/{len(sites)}] {site} -> {', '.join(cache[site]['tags']['type']) or '-'}")
                if done % 10 == 0:
                    save_json(CLASSES_FILE, cache)

        await asyncio.gather(*(worker() for _ in range(workers)))
        await browser.close()


def run_classes(threads: int, workers: int = 4, limit: int | None = None):
    details = load_details()
    cache = load_json(CLASSES_FILE, {})
    all_sites = sorted({d["website"] for d in details.values() if d.get("website") and is_pilates(d)})
    sites = [s for s in all_sites if s not in cache]
    if limit:
        sites = sites[:limit]
    log(f"CLASSES: crawling {len(sites)} websites ({len(cache)} cached)")
    with ThreadPoolExecutor(threads) as pool:
        for i, (site, res) in enumerate(zip(sites, pool.map(crawl_classes, sites)), 1):
            cache[site] = res
            log(f"  [{i}/{len(sites)}] {site} -> {', '.join(res['tags']['type']) or '-'}")
            if i % 10 == 0:
                save_json(CLASSES_FILE, cache)
    save_json(CLASSES_FILE, cache)

    # Little text usually means the site is built with JavaScript: read it again in a real browser.
    retry = [s for s in all_sites if s in cache and not cache[s].get("method")
             and (cache[s]["text_chars"] < 1500 or not cache[s]["tags"]["type"])]
    if limit:
        retry = [s for s in retry if s in sites]
    if retry:
        log(f"CLASSES: {len(retry)} websites with little text, retrying them in a real browser")
        asyncio.run(run_classes_browser(retry, cache, workers))
        save_json(CLASSES_FILE, cache)
    found = sum(1 for r in cache.values() if r["tags"]["type"])
    log(f"CLASSES: class types found on {found}/{len(cache)} websites")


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


PRICE_COLS = ["trial_from", "single_class_from", "per_class_from", "class_card_from",
              "monthly_from", "private_from"]


def run_export(include_all: bool, dl_images: bool):
    details = load_details()
    emails = load_json(EMAILS_FILE, {})
    prices = load_json(PRICES_FILE, {})
    classes = load_json(CLASSES_FILE, {})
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
            "prices": {k: (prices.get(d.get("website") or "") or {}).get(k)
                       for k in ("summary", "prices", "price_pages")} if d.get("website") in prices else None,
            "classes": {k: classes[d["website"]].get(k) for k in ("tags", "class_minutes", "max_group_size")}
                       if d.get("website") in classes else None,
        })
    studios.sort(key=lambda s: ((s["city"] or "~").lower(), s["name"].lower()))
    if dl_images:
        download_images(studios)

    save_json(DATA / "studios.json", studios)

    cols = ["slug", "name", "category", "street", "postcode", "city", "address", "lat", "lng",
            "phone", "email", "all_emails", "website", "booking_url", "instagram", "facebook",
            "rating", "review_count", *[f"hours_{d}" for d in DAYS], *PRICE_COLS, "price_page",
            "class_types", "class_levels", "class_audience", "class_format", "class_minutes",
            "max_group_size", "image_1", "images",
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
            pr = s.get("prices") or {}
            for k in PRICE_COLS:
                row[k] = (pr.get("summary") or {}).get(k)
            row["price_page"] = (pr.get("price_pages") or [None])[0]
            cl = s.get("classes") or {}
            for col, grp in (("class_types", "type"), ("class_levels", "level"),
                             ("class_audience", "audience"), ("class_format", "format")):
                row[col] = ", ".join((cl.get("tags") or {}).get(grp, []))
            row["class_minutes"] = cl.get("class_minutes")
            row["max_group_size"] = cl.get("max_group_size")
            row["image_1"] = (s["images"] or [None])[0]
            row["images"] = " | ".join(s["images"])
            w.writerow(row)

    with_email = sum(1 for s in studios if s["email"])
    with_hours = sum(1 for s in studios if s["opening_hours"])
    log(f"EXPORT: {len(studios)} studios (of {len(details)} scraped) -> data/studios.json, data/studios.csv")
    log(f"        {with_email} with e-mail, {with_hours} with opening hours, "
        f"{sum(1 for s in studios if s['images'])} with images, "
        f"{sum(1 for s in studios if (s.get('prices') or {}).get('prices'))} with prices, "
        f"{sum(1 for s in studios if ((s.get('classes') or {}).get('tags') or {}).get('type'))} with class types")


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
                    choices=["search", "details", "emails", "prices", "classes", "export"],
                    help="prices and classes are opt-in: add them explicitly, "
                         "e.g. --steps prices classes export")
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
        for f in (INDEX_FILE, SEARCH_STATE, DETAILS_FILE, EMAILS_FILE, PRICES_FILE, CLASSES_FILE):
            f.unlink(missing_ok=True)

    if {"search", "details"} & set(args.steps):
        asyncio.run(main_async(args))
    if "emails" in args.steps:
        run_emails(args.threads)
    if "prices" in args.steps:
        run_prices(args.threads, args.workers, args.limit)
    if "classes" in args.steps:
        run_classes(args.threads, args.workers, args.limit)
    if "export" in args.steps:
        run_export(args.include_all, args.download_images)


if __name__ == "__main__":
    if sys.platform == "win32":
        sys.stdout.reconfigure(encoding="utf-8")
    main()
