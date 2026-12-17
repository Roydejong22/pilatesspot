import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FaqList } from "@/components/FaqList";
import { LinkCloud } from "@/components/LinkCloud";
import { ProvinceMap } from "@/components/ProvinceMap";
import { StudioCard, StudioGrid } from "@/components/StudioCard";
import { provinceFaq, provinceStats } from "@/lib/content";
import { cityUrl, DATA_YEAR, getProvince, provinces, provinceUrl } from "@/lib/data";
import { fmtRating, listNames, studiosLabel } from "@/lib/format";

// All params are prerendered, so this route does not need an instant streaming shell.
export const instant = false;

export function generateStaticParams() {
  return provinces.map((p) => ({ provincie: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/pilates/[provincie]">): Promise<Metadata> {
  const p = getProvince((await params).provincie);
  if (!p) return {};
  const top = p.cities.slice(0, 3).map((c) => c.name);
  return {
    title: `Pilates in ${p.name}: ${studiosLabel(p.studioCount)} in ${p.cities.length} plaatsen (${DATA_YEAR})`,
    description: `Alle pilatesstudio's in ${p.name}, onder andere in ${listNames(top)}. Vergelijk ${studiosLabel(p.studioCount)} op beoordeling, openingstijden en locatie.`,
    alternates: { canonical: provinceUrl(p.slug) },
  };
}

export default async function ProvincePage({ params }: PageProps<"/pilates/[provincie]">) {
  const p = getProvince((await params).provincie);
  if (!p) notFound();
  const { avg, top } = provinceStats(p);
  const others = provinces.filter((x) => x.slug !== p.slug);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Breadcrumbs items={[{ name: "Pilates in Nederland", href: "/pilates" }, { name: p.name, href: provinceUrl(p.slug) }]} />

      <header className="mt-2 grid sm:mt-6 items-center gap-8 md:grid-cols-[1fr_minmax(0,20rem)]">
        <div className="max-w-3xl">
          <h1 className="font-serif text-4xl sm:text-5xl">Pilates in {p.name}</h1>
          <p className="mt-4 text-lg text-muted">{p.intro}</p>
          <p className="mt-3 text-muted">
            Je vindt hier {studiosLabel(p.studioCount)} in {p.cities.length} plaatsen
            {avg ? <>, met een gemiddelde Google-score van {fmtRating(avg)}</> : null}. Kies hieronder je stad.
          </p>
        </div>
        <ProvinceMap active={p.slug} showCounts={false} className="mx-auto hidden w-full max-w-xs md:block" />
      </header>

      <section aria-labelledby="steden" className="mt-12">
        <h2 id="steden" className="font-serif text-2xl">Alle plaatsen met pilates in {p.name}</h2>
        <ul className="mt-4 grid grid-cols-1 gap-x-6 sm:mt-5 sm:grid-cols-3 sm:gap-y-1 lg:grid-cols-4">
          {[...p.cities].sort((a, b) => a.name.localeCompare(b.name, "nl")).map((c) => (
            <li key={c.slug}>
              <Link href={cityUrl(c)} className="flex min-h-11 items-center justify-between gap-2 border-b border-line px-1 hover:text-accent sm:min-h-0 sm:rounded-md sm:border-0 sm:px-2 sm:py-1.5 sm:hover:bg-white">
                <span>Pilates {c.name}</span>
                <span className="text-sm text-muted">{c.studios.length}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {top.length > 0 && (
        <section aria-labelledby="top" className="mt-16">
          <h2 id="top" className="font-serif text-2xl">Best beoordeelde pilatesstudio&apos;s in {p.name}</h2>
          <div className="mt-5">
            <StudioGrid>{top.map((s) => <StudioCard key={s.id} studio={s} showCity />)}</StudioGrid>
          </div>
        </section>
      )}

      <div className="mt-16 max-w-3xl">
        <FaqList title={`Veelgestelde vragen over pilates in ${p.name}`} items={provinceFaq(p)} />
      </div>

      <section aria-labelledby="andere" className="mt-16">
        <h2 id="andere" className="font-serif text-2xl">Pilates in andere provincies</h2>
        <div className="mt-5">
          <LinkCloud links={others.map((o) => ({ href: provinceUrl(o.slug), label: o.name, meta: String(o.studioCount) }))} />
        </div>
      </section>
    </div>
  );
}
