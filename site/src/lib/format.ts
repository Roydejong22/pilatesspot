import { DAYS, type Day, type Hours, type Studio } from "./types";

export const DAY_NL: Record<Day, string> = {
  monday: "maandag", tuesday: "dinsdag", wednesday: "woensdag", thursday: "donderdag",
  friday: "vrijdag", saturday: "zaterdag", sunday: "zondag",
};

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const studiosLabel = (n: number) => plural(n, "studio", "studio's");

export const fmtRating = (r: number) => r.toFixed(1).replace(".", ",");

export const fmtSlot = (slot: string) => slot.replace("-", " – ").replace("24:00", "24:00");

export function fmtDayHours(slots: string[] | undefined) {
  if (!slots) return "Onbekend";
  if (!slots.length) return "Gesloten";
  if (slots[0] === "00:00-24:00") return "24 uur geopend";
  return slots.map(fmtSlot).join(", ");
}

export const fmtKm = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1).replace(".", ",")} km`);

export function telHref(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  return `tel:${digits.startsWith("0") ? "+31" + digits.slice(1) : digits}`;
}
export const intlPhone = (phone: string) => telHref(phone).slice(4);

export function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Facts about opening hours, used for generated texts and badges. */
export function hoursSummary(hours: Hours | null) {
  if (!hours) return null;
  const openDays = DAYS.filter((d) => hours[d]?.length);
  const slots = openDays.flatMap((d) => hours[d]!);
  const starts = slots.map((s) => s.split("-")[0]).sort();
  const ends = slots.map((s) => s.split("-")[1]).sort();
  return {
    openDays,
    earliest: starts[0] ?? null,
    latest: ends[ends.length - 1] ?? null,
    weekend: openDays.includes("saturday") || openDays.includes("sunday"),
    sunday: openDays.includes("sunday"),
    early: (starts[0] ?? "99") < "08:00",
    evening: (ends[ends.length - 1] ?? "00") >= "20:00",
  };
}

/** "maandag t/m vrijdag" style ranges. */
export function dayRanges(days: Day[]) {
  const idx = days.map((d) => DAYS.indexOf(d)).sort((a, b) => a - b);
  const ranges: string[] = [];
  for (let i = 0; i < idx.length; i++) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j++;
    const a = DAY_NL[DAYS[idx[i]]], b = DAY_NL[DAYS[idx[j]]];
    ranges.push(j - i >= 2 ? `${a} t/m ${b}` : j > i ? `${a} en ${b}` : a);
    i = j;
  }
  return ranges.length > 1 ? `${ranges.slice(0, -1).join(", ")} en ${ranges.at(-1)}` : ranges[0] ?? "";
}

export function isReformer(s: Studio) {
  return /reformer/i.test(s.name);
}

export function listNames(names: string[]) {
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} en ${names.at(-1)}` : names[0] ?? "";
}

/** Deterministic pick so texts vary between pages but stay stable between builds. */
export function pick<T>(seed: string, options: T[]): T {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return options[h % options.length];
}

/** "€ 25" or "€ 22,50" */
export function fmtEuro(n: number): string {
  return new Intl.NumberFormat("nl-NL", {
    style: "currency", currency: "EUR", minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2,
  }).format(n);
}

export const PRICE_SUMMARY = [
  { key: "trial", label: "Proefles", unit: "" },
  { key: "single", label: "Losse les", unit: "" },
  { key: "perClass", label: "Per les met kaart of abonnement", unit: "" },
  { key: "card", label: "Strippenkaart", unit: "" },
  { key: "monthly", label: "Abonnement", unit: " p/m" },
  { key: "private", label: "Privéles", unit: "" },
] as const;

export const PRICE_KIND_NL = {
  trial: "Proefles en kennismaking",
  single: "Losse lessen",
  per_class: "Prijs per les",
  card: "Strippenkaarten",
  monthly: "Abonnementen",
  private: "Privélessen",
} as const;
