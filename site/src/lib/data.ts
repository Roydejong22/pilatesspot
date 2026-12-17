import rawStudios from "@/data/studios.json";
import { PROVINCES, provinceBySlug } from "./provinces";
import type { City, Province, Studio } from "./types";

export const studios = rawStudios as unknown as Studio[];

// ---------------------------------------------------------------- urls

export const provinceUrl = (p: string) => `/pilates/${p}`;
export const cityUrl = (c: { province: string; slug: string }) => `/pilates/${c.province}/${c.slug}`;
export const studioUrl = (s: Studio) => `/pilates/${s.province}/${s.citySlug}/${s.slug}`;

// ---------------------------------------------------------------- ranking

/** Bayesian rating: 4.9 with 3 reviews should not beat 4.8 with 300. */
export function score(s: Studio) {
  const r = s.rating ?? 0;
  const n = s.reviewCount ?? 0;
  const prior = 4.4, weight = 8;
  return (r * n + prior * weight) / (n + weight) + (s.images.length ? 0.01 : 0);
}
export const byScore = (a: Studio, b: Studio) => score(b) - score(a);

// ---------------------------------------------------------------- geo

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// ---------------------------------------------------------------- cities

const cityMap = new Map<string, City>();
for (const s of studios) {
  const key = `${s.province}/${s.citySlug}`;
  let c = cityMap.get(key);
  if (!c) {
    c = { name: s.city, slug: s.citySlug, province: s.province, studios: [], lat: 0, lng: 0 };
    cityMap.set(key, c);
  }
  c.studios.push(s);
}
for (const c of cityMap.values()) {
  c.studios.sort(byScore);
  c.lat = c.studios.reduce((t, s) => t + s.lat, 0) / c.studios.length;
  c.lng = c.studios.reduce((t, s) => t + s.lng, 0) / c.studios.length;
}

export const allCities = [...cityMap.values()].sort((a, b) => a.name.localeCompare(b.name, "nl"));
export const getCity = (province: string, slug: string) => cityMap.get(`${province}/${slug}`);
export const citiesByStudioCount = [...allCities].sort((a, b) => b.studios.length - a.studios.length);

export function getStudio(province: string, city: string, slug: string) {
  return getCity(province, city)?.studios.find((s) => s.slug === slug);
}

// ---------------------------------------------------------------- provinces

export interface ProvinceWithData extends Province {
  cities: City[];
  studioCount: number;
}

export const provinces: ProvinceWithData[] = PROVINCES.map((p) => {
  const cities = allCities.filter((c) => c.province === p.slug)
    .sort((a, b) => b.studios.length - a.studios.length || a.name.localeCompare(b.name, "nl"));
  return { ...p, cities, studioCount: cities.reduce((t, c) => t + c.studios.length, 0) };
}).filter((p) => p.studioCount > 0);

export const getProvince = (slug: string) => provinces.find((p) => p.slug === slug);
export const provinceName = (slug: string) => provinceBySlug(slug)?.name ?? slug;

// ---------------------------------------------------------------- nearby

export function nearbyStudios(origin: { lat: number; lng: number }, opts: {
  exclude?: (s: Studio) => boolean; limit?: number; maxKm?: number;
} = {}) {
  const { exclude, limit = 6, maxKm = 25 } = opts;
  return studios
    .filter((s) => !exclude?.(s))
    .map((s) => ({ studio: s, km: distanceKm(origin, s) }))
    .filter((x) => x.km <= maxKm)
    .sort((a, b) => a.km - b.km)
    .slice(0, limit);
}

export function nearbyCities(city: { lat: number; lng: number; slug: string; province: string }, limit = 8) {
  return allCities
    .filter((c) => !(c.slug === city.slug && c.province === city.province))
    .map((c) => ({ city: c, km: distanceKm(city, c) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, limit);
}

// ---------------------------------------------------------------- misc

/** Data year (derived from the scrape date, so builds stay deterministic). */
export const DATA_DATE = studios.reduce((d, s) => (s.updatedAt > d ? s.updatedAt : d), "");
export const DATA_YEAR = DATA_DATE.slice(0, 4);

export const topStudios = [...studios].filter((s) => (s.reviewCount ?? 0) >= 10).sort(byScore);
