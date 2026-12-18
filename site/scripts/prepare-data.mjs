/**
 * Turns the scraper output (../data/studios.json + ../data/images) into the
 * site's data files:
 *   - src/data/studios.json      all studios with province/city/slug, cleaned
 *   - public/search-index.json   small index for the client-side search box
 *   - public/img/<id>/<n>.webp   resized, de-duplicated photos (+ -sm thumbnails)
 *
 * Province + municipality come from PDOK (the Dutch government's free address
 * service) via reverse geocoding of each studio's coordinates. Results are
 * cached in scripts/.cache so re-runs are fast.
 *
 * Run: npm run data
 */
import fs from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC_DATA = path.resolve(ROOT, "..", "data");
const CACHE_DIR = path.join(ROOT, "scripts", ".cache");
const GEO_CACHE = path.join(CACHE_DIR, "pdok.json");
const OUT_JSON = path.join(ROOT, "src", "data", "studios.json");
const OUT_SEARCH = path.join(ROOT, "public", "search-index.json");
const OUT_IMG = path.join(ROOT, "public", "img");
const MAX_IMAGES = 6;

const PROVINCES = {
  "Groningen": "groningen", "Fryslân": "friesland", "Friesland": "friesland",
  "Drenthe": "drenthe", "Overijssel": "overijssel", "Flevoland": "flevoland",
  "Gelderland": "gelderland", "Utrecht": "utrecht", "Noord-Holland": "noord-holland",
  "Zuid-Holland": "zuid-holland", "Zeeland": "zeeland", "Noord-Brabant": "noord-brabant",
  "Limburg": "limburg",
};
// Official place names -> the names people actually search for.
const CITY_ALIASES = { "'s-Gravenhage": "Den Haag" };

const slugify = (s) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " en ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));


// Prices read from the studio's own website by scraper.py (--steps prices). Keep only the
// amounts the scraper could classify; "other"/"yearly" lines are too ambiguous to publish.
const PRICE_KINDS = ["trial", "single", "per_class", "card", "monthly", "private"];
function cleanPrices(p) {
  if (!p?.summary) return null;
  const m = p.summary;
  const summary = {
    trial: m.trial_from ?? null,
    single: m.single_class_from ?? null,
    perClass: m.per_class_from ?? null,
    card: m.class_card_from ?? null,
    monthly: m.monthly_from ?? null,
    private: m.private_from ?? null,
  };
  // A class card always costs more than one class; a lower "card" amount is a per-class price.
  const minCard = Math.max(30, (summary.single ?? 0) * 1.5);
  const items0 = (p.prices ?? []).filter((x) => PRICE_KINDS.includes(x.kind) && !(x.kind === "card" && x.amount < minCard));
  const cards = items0.filter((x) => x.kind === "card").map((x) => x.amount);
  summary.card = cards.length ? Math.min(...cards) : null;
  if (!Object.values(summary).some((v) => v != null)) return null;
  const seen = new Set();
  const items = items0
    .map((x) => ({ label: x.label.replace(/\s+/g, " ").replace(/[.\s]+$/, "").trim(), amount: x.amount, kind: x.kind }))
    .filter((x) => x.label.length >= 3 && !seen.has(`${x.label.toLowerCase()}|${x.amount}`) && seen.add(`${x.label.toLowerCase()}|${x.amount}`))
    .sort((x, y) => PRICE_KINDS.indexOf(x.kind) - PRICE_KINDS.indexOf(y.kind) || x.amount - y.amount)
    .slice(0, 16);
  return { summary, items, source: cleanUrl(p.price_pages?.[0]) };
}


// Class types detected on the studio's website by scraper.py (--steps classes).
// Social media and directory pages are not the studio's own site; their text says little.
const NOT_OWN_SITE = /(?:^|\.)(?:instagram|facebook|linktr|tiktok|nlmaphub|google)\.[a-z]+$/i;

function cleanClasses(c, s) {
  let host = "";
  try { host = new URL(s.website ?? "").hostname; } catch {}
  const tags = (!NOT_OWN_SITE.test(host) && c?.tags) || { type: [], level: [], audience: [], format: [] };
  const types = [...(tags.type ?? [])];
  // A studio with "reformer" in its Google name or category offers reformer classes.
  if (/reformer/i.test(`${s.name} ${s.category ?? ""}`) && !types.includes("reformer")) types.unshift("reformer");
  const out = {
    types,
    levels: tags.level ?? [],
    audience: tags.audience ?? [],
    formats: tags.format ?? [],
    minutes: c?.class_minutes ?? null,
    maxGroupSize: c?.max_group_size ?? null,
  };
  return types.length || out.levels.length || out.audience.length || out.formats.length ? out : null;
}

async function reverseGeocode(lat, lng) {
  const url = `https://api.pdok.nl/bzk/locatieserver/search/v3_1/reverse?lat=${lat}&lon=${lng}` +
    `&rows=1&type=adres&fl=provincienaam,gemeentenaam,woonplaatsnaam,postcode`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url);
      if (res.ok) return (await res.json()).response.docs[0] ?? null;
    } catch {}
    await sleep(1000 * (attempt + 1));
  }
  return null;
}

async function geocodeAll(studios) {
  const cache = existsSync(GEO_CACHE) ? JSON.parse(readFileSync(GEO_CACHE, "utf8")) : {};
  const todo = studios.filter((s) => !(s.id in cache));
  console.log(`PDOK: ${todo.length} to look up (${studios.length - todo.length} cached)`);
  let i = 0;
  async function worker() {
    while (i < todo.length) {
      const s = todo[i++];
      cache[s.id] = await reverseGeocode(s.lat, s.lng);
      if (i % 50 === 0) {
        console.log(`  ${i}/${todo.length}`);
        await fs.writeFile(GEO_CACHE, JSON.stringify(cache));
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  await fs.writeFile(GEO_CACHE, JSON.stringify(cache));
  return cache;
}

function cleanUrl(u) {
  if (!u) return null;
  try {
    const url = new URL(u);
    [...url.searchParams.keys()].filter((k) => /^utm_|^gclid|^fbclid/.test(k))
      .forEach((k) => url.searchParams.delete(k));
    return url.toString();
  } catch {
    return null;
  }
}

async function processImages(studio, srcDir) {
  const outDir = path.join(OUT_IMG, studio.id);
  if (!existsSync(srcDir)) return [];
  const files = (await fs.readdir(srcDir)).filter((f) => /\.jpe?g$/i.test(f))
    .sort((a, b) => parseInt(a) - parseInt(b));
  const seen = new Set();
  const out = [];
  for (const f of files) {
    if (out.length >= MAX_IMAGES) break;
    const buf = await fs.readFile(path.join(srcDir, f));
    const hash = crypto.createHash("md5").update(buf).digest("hex");
    if (seen.has(hash)) continue;
    seen.add(hash);
    let meta;
    try {
      meta = await sharp(buf).metadata();
    } catch {
      continue;
    }
    if (!meta.width || meta.width < 300 || meta.height < 200) continue;
    const n = out.length + 1;
    const big = path.join(outDir, `${n}.webp`);
    const small = path.join(outDir, `${n}-sm.webp`);
    await fs.mkdir(outDir, { recursive: true });
    let w = meta.width, h = meta.height;
    try {
      if (!existsSync(big)) {
        const info = await sharp(buf).rotate().resize({ width: 1200, withoutEnlargement: true })
          .webp({ quality: 72 }).toFile(big);
        w = info.width; h = info.height;
      } else {
        const m = await sharp(big).metadata();
        w = m.width; h = m.height;
      }
      if (!existsSync(small)) {
        await sharp(buf).rotate().resize({ width: 480, height: 320, fit: "cover" })
          .webp({ quality: 68 }).toFile(small);
      }
    } catch (e) {
      console.warn(`  skipped broken image ${srcDir}/${f}: ${e.message}`);
      await fs.rm(big, { force: true });
      await fs.rm(small, { force: true });
      continue;
    }
    out.push({ src: `/img/${studio.id}/${n}.webp`, thumb: `/img/${studio.id}/${n}-sm.webp`, w, h });
  }
  return out;
}

async function main() {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  await fs.mkdir(path.dirname(OUT_JSON), { recursive: true });
  const raw = JSON.parse(await fs.readFile(path.join(SRC_DATA, "studios.json"), "utf8"));
  // Drop duplicates: the same Google place can show up under two ids.
  const norm = (x) => (x ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const seen = new Set();
  const input = raw
    .filter((s) => s.status !== "permanently_closed" && s.lat != null)
    .sort((a, b) => (b.review_count ?? 0) - (a.review_count ?? 0))
    .filter((s) => {
      const fid = s.google_maps_url?.match(/!1s(0x[0-9a-f]+:0x[0-9a-f]+)/)?.[1];
      const keys = [`a:${norm(s.name)}|${norm(s.address)}`, ...(fid ? [`f:${fid}`] : [])];
      if (keys.some((k) => seen.has(k))) return false;
      keys.forEach((k) => seen.add(k));
      return true;
    });
  console.log(`${raw.length - input.length} duplicates/closed removed`);
  const geo = await geocodeAll(input);

  // Short stable id per studio (used for image folders); derived from Google place id.
  const shortId = (id) => crypto.createHash("sha1").update(id).digest("hex").slice(0, 10);

  // 1) city + province per studio
  const rows = [];
  for (const s of input) {
    const g = geo[s.id];
    const provinceName = g?.provincienaam;
    const provinceSlug = PROVINCES[provinceName];
    if (!provinceSlug) {
      console.warn(`  skip (no NL province): ${s.name} ${s.address ?? ""}`);
      continue;
    }
    let city = g?.woonplaatsnaam || s.city;
    city = CITY_ALIASES[city] ?? city;
    rows.push({ s, g, provinceSlug, city });
  }

  // 2) a city always belongs to one province (majority vote) -> stable URLs
  const cityProv = {};
  for (const r of rows) {
    const k = r.city;
    cityProv[k] ??= {};
    cityProv[k][r.provinceSlug] = (cityProv[k][r.provinceSlug] ?? 0) + 1;
  }

  // 3) build studio records with unique slugs per city
  const usedSlugs = new Set();
  const studios = [];
  let n = 0;
  for (const { s, g, city } of rows) {
    const provinceSlug = Object.entries(cityProv[city]).sort((a, b) => b[1] - a[1])[0][0];
    const citySlug = slugify(city);
    let base = slugify(s.name) || "studio";
    let slug = base;
    if (usedSlugs.has(`${provinceSlug}/${citySlug}/${slug}`)) slug = `${base}-${slugify(s.street ?? "") || 2}`;
    let k = 2;
    while (usedSlugs.has(`${provinceSlug}/${citySlug}/${slug}`)) slug = `${base}-${k++}`;
    usedSlugs.add(`${provinceSlug}/${citySlug}/${slug}`);

    const id = shortId(s.id);
    const srcImgDir = path.join(SRC_DATA, "images", s.slug);
    const images = await processImages({ id }, srcImgDir);
    if (++n % 100 === 0) console.log(`  images ${n}/${rows.length}`);

    const hours = s.opening_hours && Object.keys(s.opening_hours).length ? s.opening_hours : null;
    studios.push({
      id,
      slug,
      name: s.name.trim(),
      category: s.category,
      province: provinceSlug,
      city,
      citySlug,
      municipality: g?.gemeentenaam ?? null,
      street: s.street && !/^\d{4}\s?[A-Z]{2}/.test(s.street) ? s.street : null,
      postcode: s.postcode ?? (g?.postcode ? g.postcode.replace(/^(\d{4})([A-Z]{2})$/, "$1 $2") : null),
      lat: s.lat,
      lng: s.lng,
      phone: s.phone ?? null,
      email: s.email ?? null,
      website: cleanUrl(s.website),
      bookingUrl: cleanUrl(s.booking_url),
      socials: s.socials ?? {},
      rating: s.rating ?? null,
      reviewCount: s.review_count ?? null,
      hours,
      prices: cleanPrices(s.prices),
      classes: cleanClasses(s.classes, s),
      images,
      temporarilyClosed: s.status === "temporarily_closed",
      googleMapsUrl: s.google_maps_url,
      updatedAt: s.scraped_at,
    });
  }

  studios.sort((a, b) => a.province.localeCompare(b.province) || a.city.localeCompare(b.city) || a.name.localeCompare(b.name));
  await fs.writeFile(OUT_JSON, JSON.stringify(studios));

  const search = [];
  const citiesSeen = new Set();
  for (const s of studios) {
    search.push({ t: "s", n: s.name, c: s.city, u: `/pilates/${s.province}/${s.citySlug}/${s.slug}` });
    if (!citiesSeen.has(s.citySlug + s.province)) {
      citiesSeen.add(s.citySlug + s.province);
      search.push({ t: "c", n: s.city, u: `/pilates/${s.province}/${s.citySlug}` });
    }
  }
  await fs.writeFile(OUT_SEARCH, JSON.stringify(search));

  // Remove photo folders of studios that are no longer in the data.
  const ids = new Set(studios.map((s) => s.id));
  for (const dir of existsSync(OUT_IMG) ? await fs.readdir(OUT_IMG) : []) {
    if (!ids.has(dir)) await fs.rm(path.join(OUT_IMG, dir), { recursive: true, force: true });
  }

  const byProv = {};
  for (const s of studios) byProv[s.province] = (byProv[s.province] ?? 0) + 1;
  console.log(`Done: ${studios.length} studios, ${citiesSeen.size} cities, ` +
    `${studios.filter((s) => s.images.length).length} with photos`);
  console.log(byProv);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
