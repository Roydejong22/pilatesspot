/**
 * Data-driven Dutch copy. Every page gets text built from its own facts
 * (counts, ratings, hours, neighbours) so pages are genuinely unique instead of
 * thin templated duplicates.
 */
import { byScore, nearbyCities, type ProvinceWithData } from "./data";
import {
  fmtEuro, DAY_NL, dayRanges, fmtDayHours, fmtRating, hostname, hoursSummary, isReformer, listNames, pick,
  plural, studiosLabel,
} from "./format";
import { classTypeNames } from "./classes";
import { DAYS, type City, type Studio } from "./types";

export interface Faq {
  q: string;
  a: string;
}

// ---------------------------------------------------------------- studio

export function studioIntro(s: Studio, city: City, provinceName: string): string[] {
  const p: string[] = [];
  const kind = isReformer(s) ? "reformer pilatesstudio" : (s.category?.toLowerCase().includes("yoga") ? "studio voor yoga en pilates" : "pilatesstudio");
  const where = s.street ? `aan de ${s.street.replace(/\s\d.*$/, "")} in ${s.city}` : `in ${s.city}`;
  p.push(pick(s.id, [
    `${s.name} is een ${kind} ${where}, in de provincie ${provinceName}.`,
    `Op zoek naar pilates in ${s.city}? ${s.name} is een ${kind} ${where} (${provinceName}).`,
    `${s.name} vind je ${where}. Het is een ${kind} in ${provinceName}.`,
  ]));

  if (s.rating && s.reviewCount) {
    const verdict = s.rating >= 4.7 ? "uitstekend" : s.rating >= 4.3 ? "goed" : s.rating >= 3.8 ? "redelijk" : "wisselend";
    p.push(`Op Google geven bezoekers de studio een ${fmtRating(s.rating)} uit 5 op basis van ${plural(s.reviewCount, "review", "reviews")}. Dat is ${verdict}${
      city.studios.length > 2 && city.studios.filter((x) => x.rating).sort(byScore)[0]?.id === s.id
        ? `, en daarmee is het de best beoordeelde pilatesstudio van ${s.city}` : ""}.`);
  }

  const h = hoursSummary(s.hours);
  if (h && h.openDays.length) {
    let t = `De studio is geopend op ${dayRanges(h.openDays)}`;
    if (h.earliest && h.latest) t += `, met de vroegste les om ${h.earliest} en sluiting uiterlijk om ${h.latest}`;
    t += ".";
    if (h.early) t += " Fijn als je voor je werk wilt trainen.";
    else if (h.evening) t += " Ook 's avonds kun je hier dus terecht.";
    if (!h.weekend) t += " In het weekend is de studio gesloten.";
    p.push(t);
  }

  const contact: string[] = [];
  if (s.phone) contact.push(`telefonisch via ${s.phone}`);
  if (s.email) contact.push(`per e-mail via ${s.email}`);
  if (s.website) contact.push(`via de website ${hostname(s.website)}`);
  if (contact.length) p.push(`Je kunt ${s.name} bereiken ${listNames(contact)}.${s.bookingUrl ? " Een les of proefles boek je direct online." : ""}`);

  const others = city.studios.length - 1;
  if (others > 0) {
    p.push(`In ${s.city} zijn nog ${studiosLabel(others)} waar je pilates kunt volgen. Vergelijk ze hieronder of bekijk het complete overzicht van pilates in ${s.city}.`);
  }
  return p;
}

export function studioFaq(s: Studio): Faq[] {
  const f: Faq[] = [];
  const address = [s.street, [s.postcode, s.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  f.push({ q: `Waar zit ${s.name}?`, a: `${s.name} is gevestigd op ${address || s.city}.` });
  if (s.hours) {
    const lines = DAYS.filter((d) => s.hours![d]).map((d) => `${DAY_NL[d]}: ${fmtDayHours(s.hours![d]).toLowerCase()}`);
    f.push({ q: `Wat zijn de openingstijden van ${s.name}?`, a: `De openingstijden zijn: ${lines.join("; ")}. Openingstijden kunnen per les verschillen; kijk voor het actuele rooster op de website van de studio.` });
    const sun = s.hours.sunday;
    if (sun !== undefined) {
      f.push({ q: `Is ${s.name} op zondag open?`, a: sun.length ? `Ja, op zondag is ${s.name} open (${fmtDayHours(sun)}).` : `Nee, op zondag is ${s.name} gesloten.` });
    }
  }
  if (s.classes?.types.length) {
    const c = s.classes;
    const extra = [
      c.levels.includes("beginners") && "Er zijn ook lessen voor beginners.",
      c.audience.includes("prenatal") && "Er zijn lessen voor zwangeren en jonge moeders.",
      c.formats.includes("private") && "Je kunt ook privéles nemen.",
    ].filter(Boolean).join(" ");
    f.push({ q: `Welke pilateslessen geeft ${s.name}?`, a: `${s.name} geeft ${listNames(classTypeNames(c.types).map((n) => n.toLowerCase()))}.${extra ? ` ${extra}` : ""} Kijk voor het actuele lesrooster op de website van de studio.` });
  }
  if (s.prices) {
    const p = s.prices.summary;
    const parts = [
      p.trial != null && `een proefles vanaf ${fmtEuro(p.trial)}`,
      p.single != null && `een losse les vanaf ${fmtEuro(p.single)}`,
      p.card != null && `een strippenkaart vanaf ${fmtEuro(p.card)}`,
      p.monthly != null && `een abonnement vanaf ${fmtEuro(p.monthly)} per maand`,
      p.private != null && `een privéles vanaf ${fmtEuro(p.private)}`,
    ].filter(Boolean) as string[];
    if (parts.length) {
      f.push({ q: `Wat kost pilates bij ${s.name}?`, a: `Volgens de website van de studio betaal je bij ${s.name} ${listNames(parts)}. Prijzen kunnen veranderen; kijk voor de actuele tarieven op de website van ${s.name}.` });
    }
  }
  if (s.phone || s.email) {
    f.push({ q: `Hoe neem ik contact op met ${s.name}?`, a: [s.phone && `Bel naar ${s.phone}`, s.email && `mail naar ${s.email}`].filter(Boolean).join(" of ") + "." });
  }
  if (s.rating && s.reviewCount) {
    f.push({ q: `Hoe wordt ${s.name} beoordeeld?`, a: `${s.name} heeft op Google een gemiddelde score van ${fmtRating(s.rating)} uit 5, op basis van ${plural(s.reviewCount, "review", "reviews")}.` });
  }
  return f;
}

// ---------------------------------------------------------------- city

export function cityIntro(c: City, provinceName: string): string[] {
  const n = c.studios.length;
  const rated = c.studios.filter((s) => s.rating && s.reviewCount);
  const p: string[] = [];
  if (n === 1) {
    p.push(`In ${c.name} (${provinceName}) vind je één pilatesstudio: ${c.studios[0].name}. Hieronder staan het adres, de openingstijden en de contactgegevens. Verderop zie je ook pilatesstudio's in de buurt van ${c.name}.`);
  } else {
    p.push(pick(c.slug, [
      `Wil je pilates doen in ${c.name}? Wij hebben ${studiosLabel(n)} in ${c.name} op een rij gezet, met adressen, openingstijden, contactgegevens en beoordelingen.`,
      `In ${c.name} kun je bij ${studiosLabel(n)} terecht voor pilates. Vergelijk hieronder alle studio's in ${c.name} (${provinceName}) op beoordeling, openingstijden en locatie.`,
      `Dit is het complete overzicht van pilates in ${c.name}: ${studiosLabel(n)} met hun openingstijden, contactgegevens en Google-beoordelingen.`,
    ]));
  }
  if (rated.length >= 2) {
    const avg = rated.reduce((t, s) => t + s.rating!, 0) / rated.length;
    const best = [...rated].sort(byScore).slice(0, 3).map((s) => s.name);
    p.push(`Gemiddeld scoren de pilatesstudio's in ${c.name} een ${fmtRating(avg)} op Google. De best beoordeelde studio's zijn ${listNames(best)}.`);
  }
  const reformer = c.studios.filter(isReformer).length;
  const sunday = c.studios.filter((s) => hoursSummary(s.hours)?.sunday).length;
  const early = c.studios.filter((s) => hoursSummary(s.hours)?.early).length;
  const facts: string[] = [];
  if (reformer) facts.push(`${plural(reformer, "studio heeft", "studio's hebben")} reformer pilates in de naam`);
  if (sunday) facts.push(`${plural(sunday, "studio is", "studio's zijn")} ook op zondag open`);
  if (early) facts.push(`bij ${studiosLabel(early)} kun je al voor 8:00 uur trainen`);
  if (facts.length && n > 1) p.push(`Goed om te weten: ${listNames(facts)}.`);
  return p;
}

export function cityFaq(c: City, provinceName: string): Faq[] {
  const n = c.studios.length;
  const f: Faq[] = [
    { q: `Hoeveel pilatesstudio's zijn er in ${c.name}?`, a: `Er ${n === 1 ? "is" : "zijn"} ${studiosLabel(n)} in ${c.name} waar je pilates kunt volgen.` },
  ];
  const best = c.studios.filter((s) => s.rating && (s.reviewCount ?? 0) >= 5)[0];
  if (best) f.push({ q: `Wat is de beste pilatesstudio in ${c.name}?`, a: `Op basis van Google-beoordelingen scoort ${best.name} het hoogst in ${c.name}, met een ${fmtRating(best.rating!)} uit ${plural(best.reviewCount!, "review", "reviews")}.` });
  const sunday = c.studios.filter((s) => hoursSummary(s.hours)?.sunday).map((s) => s.name);
  if (c.studios.some((s) => s.hours)) {
    f.push({ q: `Kan ik op zondag pilates doen in ${c.name}?`, a: sunday.length ? `Ja, op zondag ${sunday.length === 1 ? "is" : "zijn"} ${listNames(sunday.slice(0, 5))}${sunday.length > 5 ? " en meer studio's" : ""} open.` : `Volgens de bekende openingstijden is er in ${c.name} geen studio op zondag open. Bekijk pilatesstudio's in de buurt voor meer opties.` });
  }
  const near = nearbyCities(c, 4).map((x) => x.city.name);
  f.push({ q: `Waar kan ik nog meer pilates doen in de buurt van ${c.name}?`, a: `In de buurt van ${c.name} vind je ook pilatesstudio's in ${listNames(near)}. Bekijk alle steden in ${provinceName} voor het volledige overzicht.` });
  return f;
}

// ---------------------------------------------------------------- province

export function provinceStats(p: ProvinceWithData) {
  const all = p.cities.flatMap((c) => c.studios);
  const rated = all.filter((s) => s.rating);
  return {
    avg: rated.length ? rated.reduce((t, s) => t + s.rating!, 0) / rated.length : null,
    top: [...all].filter((s) => (s.reviewCount ?? 0) >= 10).sort(byScore).slice(0, 6),
    bigCities: p.cities.slice(0, 4).map((c) => c.name),
  };
}

export function provinceFaq(p: ProvinceWithData): Faq[] {
  const { avg, top, bigCities } = provinceStats(p);
  const f: Faq[] = [
    { q: `Hoeveel pilatesstudio's zijn er in ${p.name}?`, a: `In ${p.name} staan ${studiosLabel(p.studioCount)} in ${plural(p.cities.length, "plaats", "plaatsen")} in onze gids.` },
    { q: `In welke steden in ${p.name} is het meeste pilatesaanbod?`, a: `De meeste studio's vind je in ${listNames(bigCities)}.` },
  ];
  if (top[0]) f.push({ q: `Wat is de best beoordeelde pilatesstudio in ${p.name}?`, a: `${top[0].name} in ${top[0].city} heeft met een ${fmtRating(top[0].rating!)} uit ${plural(top[0].reviewCount!, "review", "reviews")} de beste beoordeling van ${p.name}${avg ? `. Het provinciale gemiddelde is ${fmtRating(avg)}` : ""}.` });
  return f;
}
