import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FaqList } from "@/components/FaqList";
import { JsonLd } from "@/components/JsonLd";
import { LinkCloud } from "@/components/LinkCloud";
import { StudioCard, StudioGrid } from "@/components/StudioCard";
import { cityFaq, cityIntro } from "@/lib/content";
import {
  allCities, cityUrl, DATA_YEAR, getCity, getProvince, nearbyCities, nearbyStudios, provinceUrl, studioUrl,
} from "@/lib/data";
import { fmtKm, listNames, studiosLabel } from "@/lib/format";
import { absoluteUrl } from "@/lib/site";

// All params are prerendered, so this route does not need an instant streaming shell.
export const instant = false;

export function generateStaticParams() {
  return allCities.map((c) => ({ provincie: c.province, stad: c.slug }));
}

async function load(params: PageProps<"/pilates/[provincie]/[stad]">["params"]) {
  const { provincie, stad } = await params;
  const city = getCity(provincie, stad);
  const province = getProvince(provincie);
  return city && province ? { city, province } : null;
}

export async function generateMetadata({ params }: PageProps<"/pilates/[provincie]/[stad]">): Promise<Metadata> {
  const d = await load(params);
  if (!d) return {};
  const { city: c } = d;
  const n = c.studios.length;
  const names = c.studios.slice(0, 3).map((s) => s.name);
  return {
    title: n > 1
      ? `Pilates in ${c.name}: de ${n} beste studio's (${DATA_YEAR})`
      : `Pilates in ${c.name}: ${c.studios[0].name}`,
    description: n > 1
      ? `Vergelijk ${studiosLabel(n)} in ${c.name}, zoals ${listNames(names)}. Met openingstijden, adressen, contactgegevens en beoordelingen.`
      : `Pilates in ${c.name} bij ${c.studios[0].name}: adres, openingstijden, contactgegevens en studio's in de buurt.`,
    alternates: { canonical: cityUrl(c) },
    openGraph: c.studios[0].images[0] ? { images: [{ url: c.studios[0].images[0].src }] } : undefined,
  };
}

export default async function CityPage({ params }: PageProps<"/pilates/[provincie]/[stad]">) {
  const d = await load(params);
  if (!d) notFound();
  const { city: c, province: p } = d;
  const ids = new Set(c.studios.map((s) => s.id));
  const nearby = nearbyStudios(c, { exclude: (s) => ids.has(s.id), limit: 6, maxKm: 20 });
  const nearCities = nearbyCities(c, 10);
  const otherInProvince = p.cities.filter((x) => x.slug !== c.slug).slice(0, 20);
  const [lead, ...more] = cityIntro(c, p.name);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Breadcrumbs items={[
        { name: "Pilates in Nederland", href: "/pilates" },
        { name: p.name === c.name ? `Provincie ${p.name}` : p.name, href: provinceUrl(p.slug) },
        { name: c.name, href: cityUrl(c) },
      ]} />

      <header className="mt-2 max-w-3xl sm:mt-6">
        <h1 className="text-balance font-serif text-4xl sm:text-5xl">Pilates in {c.name}</h1>
        <p className="mt-3 text-muted sm:mt-4">{lead}</p>
      </header>

      <section aria-labelledby="studios" className="mt-6 sm:mt-10">
        <h2 id="studios" className="sr-only">Alle pilatesstudio&apos;s in {c.name}</h2>
        <StudioGrid>
          {c.studios.map((s, i) => <StudioCard key={s.id} studio={s} priority={i < 3} />)}
        </StudioGrid>
      </section>

      {more.length > 0 && (
        <section aria-labelledby="over" className="prose-nl mt-12 max-w-3xl text-muted sm:mt-16">
          <h2 id="over" className="font-serif text-2xl text-ink">Over pilates in {c.name}</h2>
          <div className="mt-4">{more.map((t) => <p key={t}>{t}</p>)}</div>
        </section>
      )}

      {nearby.length > 0 && (
        <section aria-labelledby="buurt" className="mt-12 sm:mt-16">
          <h2 id="buurt" className="font-serif text-2xl">Pilatesstudio&apos;s in de buurt van {c.name}</h2>
          <div className="mt-5">
            <StudioGrid>{nearby.map(({ studio, km }) => <StudioCard key={studio.id} studio={studio} km={km} />)}</StudioGrid>
          </div>
        </section>
      )}

      <div className="mt-16 max-w-3xl">
        <FaqList title={`Veelgestelde vragen over pilates in ${c.name}`} items={cityFaq(c, p.name)} />
      </div>

      <section aria-labelledby="omgeving" className="mt-16">
        <h2 id="omgeving" className="font-serif text-2xl">Pilates in de omgeving van {c.name}</h2>
        <div className="mt-5">
          <LinkCloud links={nearCities.map(({ city, km }) => ({ href: cityUrl(city), label: city.name, meta: fmtKm(km) }))} />
        </div>
      </section>

      {otherInProvince.length > 0 && (
        <section aria-labelledby="provincie" className="mt-12">
          <h2 id="provincie" className="font-serif text-2xl">Meer plaatsen in {p.name}</h2>
          <div className="mt-5">
            <LinkCloud links={[
              ...otherInProvince.map((x) => ({ href: cityUrl(x), label: x.name, meta: String(x.studios.length) })),
              { href: provinceUrl(p.slug), label: `Alle plaatsen in ${p.name} →` },
            ]} />
          </div>
        </section>
      )}

      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `Pilatesstudio's in ${c.name}`,
        numberOfItems: c.studios.length,
        itemListElement: c.studios.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(studioUrl(s)), name: s.name })),
      }} />
    </div>
  );
}
