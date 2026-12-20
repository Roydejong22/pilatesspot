/**
 * Data for the /gids pages. Every figure is computed from studios.json at build
 * time, so the guides stay correct after each new scrape.
 */
import { allCities, byScore, cityUrl, provinces, studios, topStudios } from "./data";
import { hostname } from "./format";
import type { City, ClassAudience, ClassLevel, ClassType, Studio } from "./types";

/** The year shown in guide titles. Change it here once a year. */
export const GUIDE_YEAR = "2027";

export interface Guide {
  slug: string;
  /** Short name for menus and cards. */
  name: string;
  title: string;
  description: string;
}

export const GUIDES: Guide[] = [
  {
    slug: "wat-kost-pilates",
    name: "Wat kost pilates?",
    title: `Wat kost pilates in ${GUIDE_YEAR}? Prijzen van ${countWithPrices()} studio's`,
    description: "Wat betaal je voor een proefles, losse les, leskaart, abonnement of privéles? Echte prijzen van pilatesstudio's in heel Nederland, per stad en provincie.",
  },
  {
    slug: "soorten-pilates",
    name: "Soorten pilates",
    title: `Soorten pilates: alle vormen uitgelegd (${GUIDE_YEAR})`,
    description: "Reformer, mat, wall, chair, barre, hot pilates en meer. Wat elke vorm inhoudt en hoeveel studio's in Nederland hem aanbieden.",
  },
  {
    slug: "reformer-of-matpilates",
    name: "Reformer of matpilates?",
    title: `Reformer of matpilates: wat is het verschil? (${GUIDE_YEAR})`,
    description: "Het verschil tussen reformer pilates en matpilates: hoe de lessen werken, voor wie ze geschikt zijn en wat ze kosten.",
  },
  {
    slug: "pilates-voor-beginners",
    name: "Pilates voor beginners",
    title: `Pilates voor beginners: zo begin je (${GUIDE_YEAR})`,
    description: "Nog nooit pilates gedaan? Wat je kunt verwachten, hoe lang een les duurt, hoe groot de groepen zijn en wat een proefles kost.",
  },
  {
    slug: "zwangerschapspilates",
    name: "Zwangerschapspilates",
    title: `Zwangerschapspilates en pilates na de bevalling (${GUIDE_YEAR})`,
    description: "Pilates tijdens je zwangerschap en daarna: waar je op let, wat bekkenbodemtraining is en welke studio's lessen voor zwangeren geven.",
  },
  {
    slug: "pilates-voor-50-plussers",
    name: "Pilates voor 50-plussers",
    title: `Pilates voor 50-plussers en senioren (${GUIDE_YEAR})`,
    description: "Waarom pilates goed past bij 50-plussers, waar je op let bij het kiezen van een les en welke studio's lessen voor senioren geven.",
  },
  {
    slug: "beste-pilatesstudios",
    name: "Beste pilatesstudio's",
    title: `De best beoordeelde pilatesstudio's van Nederland (${GUIDE_YEAR})`,
    description: "De pilatesstudio's met de hoogste beoordeling op Google, landelijk en per provincie. Alleen studio's met genoeg reviews tellen mee.",
  },
];

export const guideUrl = (slug: string) => `/gids/${slug}`;
export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug)!;

// ---------------------------------------------------------------- stats

export interface Spread {
  n: number;
  min: number;
  p25: number;
  median: number;
  p75: number;
  max: number;
}

/** Rounded to 50 cents, so medians read like real prices. */
const half = (x: number) => Math.round(x * 2) / 2;

function quantile(sorted: number[], q: number) {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function spread(values: (number | null | undefined)[]): Spread | null {
  const v = values.filter((x): x is number => typeof x === "number").sort((a, b) => a - b);
  if (!v.length) return null;
  return {
    n: v.length,
    min: v[0],
    p25: half(quantile(v, 0.25)),
    median: half(quantile(v, 0.5)),
    p75: half(quantile(v, 0.75)),
    max: v[v.length - 1],
  };
}

export type PriceKey = "trial" | "single" | "perClass" | "card" | "monthly" | "private";

export const PRICE_KEYS: { key: PriceKey; label: string; hint: string }[] = [
  { key: "trial", label: "Proefles", hint: "eerste les of kennismaking" },
  { key: "single", label: "Losse les", hint: "één groepsles, zonder kaart of abonnement" },
  { key: "perClass", label: "Per les met kaart of abonnement", hint: "wat één les kost als je vooruit betaalt" },
  { key: "card", label: "Leskaart", hint: "een kaart met meerdere lessen" },
  { key: "monthly", label: "Maandabonnement", hint: "het goedkoopste abonnement per maand" },
  { key: "private", label: "Privéles", hint: "één-op-één les met een docent" },
];

/** One location per chain: studios sharing a website count once (the first, best ranked, wins). */
function onePerChain(list: Studio[]) {
  const seen = new Set<string>();
  return list.filter((s) => {
    const key = s.website ? hostname(s.website) : s.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const price = (s: Studio, k: PriceKey) => s.prices?.summary[k] ?? null;

export function countWithPrices() {
  return studios.filter((s) => s.prices && Object.values(s.prices.summary).some((v) => v != null)).length;
}

export function priceSpread(k: PriceKey, filter: (s: Studio) => boolean = () => true) {
  return spread(studios.filter(filter).map((s) => price(s, k)));
}

const hasType = (t: ClassType) => (s: Studio) => !!s.classes?.types.includes(t);

/** Median single-class price per city, only for cities with enough data. */
export function cityPrices(k: PriceKey = "single", minN = 5) {
  return allCities
    .map((c) => ({ city: c, spread: spread(c.studios.map((s) => price(s, k))) }))
    .filter((x): x is { city: City; spread: Spread } => !!x.spread && x.spread.n >= minN)
    .sort((a, b) => b.spread.median - a.spread.median || a.city.name.localeCompare(b.city.name, "nl"));
}

export function provincePrices(k: PriceKey = "single", minN = 4) {
  return provinces
    .map((p) => ({ province: p, spread: spread(p.cities.flatMap((c) => c.studios.map((s) => price(s, k)))) }))
    .filter((x): x is { province: (typeof provinces)[number]; spread: Spread } => !!x.spread && x.spread.n >= minN)
    .sort((a, b) => b.spread.median - a.spread.median);
}

/** Reformer studios against studios without a reformer. */
export function reformerVsOther(k: PriceKey = "single") {
  return {
    reformer: priceSpread(k, hasType("reformer")),
    other: priceSpread(k, (s) => !!s.classes && !s.classes.types.includes("reformer")),
  };
}

/** Per studio: how many single classes the cheapest monthly plan is worth. */
export function monthlyInSingles() {
  return spread(studios.map((s) => {
    const m = price(s, "monthly"), one = price(s, "single");
    return m && one && m >= one ? m / one : null;
  }));
}

/** Cheapest trial classes in the biggest cities. */
export function cheapTrials(cityCount = 6, perCity = 3) {
  return [...allCities]
    .sort((a, b) => b.studios.length - a.studios.length)
    .map((c) => ({
      city: c,
      studios: onePerChain(c.studios.filter((s) => price(s, "trial") != null && (s.rating ?? 5) >= 4)
        .sort((a, b) => price(a, "trial")! - price(b, "trial")! || byScore(a, b)))
        .slice(0, perCity),
    }))
    .filter((x) => x.studios.length >= 2)
    .slice(0, cityCount);
}

// ---------------------------------------------------------------- classes

export const studiosWithClasses = studios.filter((s) => s.classes);

export const countType = (t: ClassType) => studios.filter(hasType(t)).length;
export const countLevel = (l: ClassLevel) => studios.filter((s) => s.classes?.levels.includes(l)).length;
export const countAudience = (a: ClassAudience) => studios.filter((s) => s.classes?.audience.includes(a)).length;

/** The most common value of a number per studio, and how many studios share it. */
function mode(values: (number | null | undefined)[]) {
  const counts = new Map<number, number>();
  for (const v of values) if (typeof v === "number") counts.set(v, (counts.get(v) ?? 0) + 1);
  const [value, n] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  return { value, n, total: [...counts.values()].reduce((t, x) => t + x, 0) };
}

export const classMinutes = () => {
  const m = mode(studios.map((s) => s.classes?.minutes));
  return { ...m, spread: spread(studios.map((s) => s.classes?.minutes)) };
};
export const groupSizes = () => spread(studios.map((s) => s.classes?.maxGroupSize));

/** Studios matching a filter, best rated first. */
export function topMatching(filter: (s: Studio) => boolean, limit = 6) {
  return onePerChain(studios.filter(filter).filter((s) => !s.temporarilyClosed).sort(byScore)).slice(0, limit);
}

/** Cities with the most studios matching a filter. */
export function citiesMatching(filter: (s: Studio) => boolean, limit = 12) {
  return allCities
    .map((c) => ({ city: c, n: c.studios.filter(filter).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.city.name.localeCompare(b.city.name, "nl"))
    .slice(0, limit)
    .map(({ city, n }) => ({ href: cityUrl(city), label: city.name, meta: String(n) }));
}

export const matchType = hasType;
export const matchAudience = (a: ClassAudience) => (s: Studio) => !!s.classes?.audience.includes(a);
export const matchLevel = (l: ClassLevel) => (s: Studio) => !!s.classes?.levels.includes(l);

// ---------------------------------------------------------------- ratings

export const MIN_REVIEWS = 25;

export function bestRated(limit = 20) {
  return topStudios.filter((s) => (s.reviewCount ?? 0) >= MIN_REVIEWS && !s.temporarilyClosed).slice(0, limit);
}

export function bestPerProvince(perProvince = 3) {
  return provinces.map((p) => ({
    province: p,
    studios: p.cities.flatMap((c) => c.studios)
      .filter((s) => (s.reviewCount ?? 0) >= MIN_REVIEWS && !s.temporarilyClosed)
      .sort(byScore)
      .slice(0, perProvince),
  })).filter((x) => x.studios.length);
}

export function ratingStats() {
  const rated = studios.filter((s) => s.rating && s.reviewCount);
  return {
    rated: rated.length,
    reviews: rated.reduce((t, s) => t + (s.reviewCount ?? 0), 0),
    spread: spread(rated.map((s) => s.rating)),
    above45: rated.filter((s) => s.rating! >= 4.5).length,
  };
}
