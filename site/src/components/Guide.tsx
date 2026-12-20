import Link from "next/link";
import { DATA_DATE, studioUrl } from "@/lib/data";
import { fmtEuro, fmtRating } from "@/lib/format";
import { GUIDES, guideUrl, type Guide, type Spread } from "@/lib/guides";
import { absoluteUrl, SITE } from "@/lib/site";
import type { Studio } from "@/lib/types";
import { Breadcrumbs } from "./Breadcrumbs";
import { JsonLd } from "./JsonLd";

const updatedLabel = () => new Date(DATA_DATE).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });

/** Page frame for a guide: breadcrumbs, title, lead, article markup and links to the other guides. */
export function GuideShell({ guide, h1, lead, children }: {
  guide: Guide; h1: string; lead: React.ReactNode; children: React.ReactNode;
}) {
  const others = GUIDES.filter((g) => g.slug !== guide.slug);
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "Gidsen", href: "/gids" }, { name: guide.name, href: guideUrl(guide.slug) }]} />
      <header className="mt-2 sm:mt-6">
        <h1 className="text-balance font-serif text-4xl hyphens-auto sm:text-5xl sm:hyphens-none">{h1}</h1>
        <div className="mt-4 text-lg text-muted">{lead}</div>
        <p className="mt-4 flex items-start gap-2 text-sm text-muted">
          <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" />
          Gebaseerd op gegevens van {SITE.name}, bijgewerkt op {updatedLabel()}
        </p>
      </header>
      <div className="mt-10 space-y-12 sm:mt-12 sm:space-y-16">{children}</div>

      <nav aria-labelledby="meer-gidsen" className="mt-16 border-t border-line pt-10">
        <h2 id="meer-gidsen" className="font-serif text-2xl">Meer gidsen</h2>
        <ul className="mt-4 divide-y divide-line">
          {others.map((g) => (
            <li key={g.slug}>
              <Link href={guideUrl(g.slug)} className="flex min-h-12 items-center justify-between gap-4 py-2 hover:text-accent">
                {g.name}
                <span aria-hidden="true" className="text-muted">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "Article",
        headline: guide.title,
        description: guide.description,
        inLanguage: "nl-NL",
        dateModified: DATA_DATE,
        mainEntityOfPage: absoluteUrl(guideUrl(guide.slug)),
        author: { "@type": "Organization", name: SITE.name, url: SITE.url },
        publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
      }} />
    </div>
  );
}

export function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-balance font-serif text-2xl sm:text-3xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return <div className="prose-nl text-muted [&_a]:text-accent [&_a]:underline [&_strong]:text-ink">{children}</div>;
}

/** The short answer at the top of a guide. */
export function Answer({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border border-line bg-white p-5 sm:p-6">{children}</div>;
}

export function Stats({ items }: { items: { label: string; value: string; note?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((x) => (
        <div key={x.label} className="rounded-lg border border-line bg-white p-4">
          <dt className="text-sm text-muted">{x.label}</dt>
          <dd className="mt-1 font-serif text-2xl tabular-nums">{x.value}</dd>
          {x.note && <dd className="mt-1 text-xs text-muted">{x.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

/**
 * Price range per kind on one shared scale: the bar runs from the 25th to the
 * 75th percentile, the dot marks the median. Values are also printed, so the
 * chart never relies on the bar alone.
 */
export function PriceRanges({ rows, max }: {
  rows: { label: string; hint?: string; spread: Spread; unit?: string }[]; max?: number;
}) {
  const scale = max ?? Math.max(...rows.map((r) => r.spread.p75)) * 1.1;
  const pct = (v: number) => `${Math.min(100, (v / scale) * 100)}%`;
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-white">
      {rows.map(({ label, hint, spread: s, unit = "" }) => (
        <li key={label} className="grid gap-x-6 gap-y-3 p-4 sm:grid-cols-[1fr_14rem] sm:items-center">
          <div>
            <p className="flex items-baseline justify-between gap-4">
              <span className="font-bold">{label}</span>
              <span className="font-serif text-xl tabular-nums">{fmtEuro(s.median)}{unit}</span>
            </p>
            <p className="mt-0.5 text-sm text-muted">
              Meestal {fmtEuro(s.p25)} tot {fmtEuro(s.p75)}{unit}{hint ? `, ${hint}` : ""}
              <span className="text-muted/80"> · {s.n} studio&apos;s</span>
            </p>
          </div>
          <div
            className="relative h-6"
            role="img"
            aria-label={`${label}: meestal ${fmtEuro(s.p25)} tot ${fmtEuro(s.p75)}, middelste prijs ${fmtEuro(s.median)}`}
            title={`${label}: ${fmtEuro(s.p25)} – ${fmtEuro(s.p75)}, mediaan ${fmtEuro(s.median)}`}
          >
            <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
            <span
              className="absolute top-1/2 h-2 -translate-y-1/2 rounded bg-accent/30"
              style={{ left: pct(s.p25), width: `calc(${pct(s.p75)} - ${pct(s.p25)})` }}
            />
            <span
              className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-accent"
              style={{ left: pct(s.median) }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Ranked list with one thin bar per row, value printed at the end. */
export function BarList({ rows, format = fmtEuro }: {
  rows: { label: string; href?: string; value: number; meta?: string }[]; format?: (v: number) => string;
}) {
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <ul className="space-y-1">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3 py-1.5 sm:grid-cols-[10rem_1fr_auto] sm:gap-4">
          {r.href ? (
            <Link href={r.href} className="truncate hover:text-accent hover:underline">{r.label}</Link>
          ) : <span className="truncate">{r.label}</span>}
          <span className="h-2 rounded bg-sand" title={`${r.label}: ${format(r.value)}`}>
            <span className="block h-full rounded bg-accent" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="text-right tabular-nums">
            {format(r.value)}
            {r.meta && <span className="ml-2 hidden text-xs text-muted sm:inline">{r.meta}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Compact studio rows: name, city and one extra fact. */
export function StudioRows({ items }: { items: { studio: Studio; extra?: string }[] }) {
  return (
    <ol className="divide-y divide-line rounded-lg border border-line bg-white">
      {items.map(({ studio: s, extra }) => (
        <li key={s.id}>
          <Link href={studioUrl(s)} className="flex min-h-14 items-center justify-between gap-4 px-4 py-2.5 hover:text-accent">
            <span className="min-w-0">
              <span className="block truncate font-bold">{s.name}</span>
              <span className="block text-sm text-muted">
                {s.city}
                {s.rating ? ` · ${fmtRating(s.rating)} (${s.reviewCount} reviews)` : ""}
              </span>
            </span>
            {extra && <span className="shrink-0 tabular-nums">{extra}</span>}
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function Note({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}
