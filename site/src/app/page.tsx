import Link from "next/link";
import { LinkCloud } from "@/components/LinkCloud";
import { SearchBox } from "@/components/SearchBox";
import { StudioCard, StudioGrid } from "@/components/StudioCard";
import { allCities, citiesByStudioCount, cityUrl, DATA_YEAR, provinces, provinceUrl, studios, topStudios } from "@/lib/data";
import { studiosLabel } from "@/lib/format";
import { SITE } from "@/lib/site";

export const metadata = {
  title: { absolute: `Pilates bij jou in de buurt: ${studios.length} studio's in Nederland (${DATA_YEAR}) | ${SITE.name}` },
  description: `Vergelijk ${studios.length} pilates- en reformerstudio's in ${allCities.length} plaatsen. Bekijk openingstijden, contactgegevens, foto's en beoordelingen en vind een studio bij jou in de buurt.`,
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <section className="border-b border-line bg-sand/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-12 text-center sm:py-24">
          <p className="text-sm font-semibold text-accent">{studiosLabel(studios.length)} in {allCities.length} plaatsen</p>
          <h1 className="mt-3 max-w-3xl text-balance font-serif text-[2.5rem] leading-[1.1] sm:text-6xl">
            Vind een pilatesstudio bij jou in de buurt
          </h1>
          <p className="mt-5 max-w-2xl text-balance text-lg text-muted">
            Alle pilates- en reformerstudio&apos;s van Nederland op één plek, met openingstijden, contactgegevens, foto&apos;s en beoordelingen.
          </p>
          <div className="mt-8 w-full max-w-xl text-left">
            <SearchBox large />
          </div>
          <div className="mt-6">
            <LinkCloud center links={citiesByStudioCount.slice(0, 8).map((c) => ({ href: cityUrl(c), label: c.name }))} />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:space-y-20 sm:py-16">
        <section aria-labelledby="provincies">
          <h2 id="provincies" className="font-serif text-3xl">Pilates per provincie</h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {provinces.map((p) => (
              <li key={p.slug}>
                <Link href={provinceUrl(p.slug)} className="block h-full rounded-lg border border-line bg-white p-4 transition-colors hover:border-accent sm:p-5">
                  <span className="font-bold"><span className="hidden sm:inline">Pilates in </span>{p.name}</span>
                  <span className="mt-1 block text-sm text-muted">{studiosLabel(p.studioCount)} · {p.cities.length} plaatsen</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="top">
          <h2 id="top" className="font-serif text-3xl">Best beoordeelde pilatesstudio&apos;s</h2>
          <p className="mt-2 text-muted">Op basis van de Google-score, gewogen naar het aantal reviews.</p>
          <div className="mt-6">
            <StudioGrid>
              {topStudios.slice(0, 9).map((s, i) => <StudioCard key={s.id} studio={s} showCity priority={i < 3} />)}
            </StudioGrid>
          </div>
        </section>

        <section aria-labelledby="steden">
          <h2 id="steden" className="font-serif text-3xl">Populaire steden voor pilates</h2>
          <div className="mt-6">
            <LinkCloud links={citiesByStudioCount.slice(0, 40).map((c) => ({ href: cityUrl(c), label: `Pilates ${c.name}`, meta: String(c.studios.length) }))} />
          </div>
          <p className="mt-4 sm:mt-6"><Link href="/steden" className="inline-block py-2 font-semibold text-accent hover:underline">Bekijk alle {allCities.length} plaatsen →</Link></p>
        </section>

        <section aria-labelledby="over" className="prose-nl max-w-3xl text-muted">
          <h2 id="over" className="font-serif text-3xl text-ink">Pilates in Nederland</h2>
          <p className="mt-4">
            Pilates is een trainingsmethode die zich richt op core-stability, houding, flexibiliteit en bewuste ademhaling. Je kunt pilates op de mat doen of op een reformer: een toestel met veren die weerstand geven. Vooral reformer pilates is de afgelopen jaren in populariteit gegroeid.
          </p>
          <p>
            In deze gids vind je {studiosLabel(studios.length)} in heel Nederland. Per studio zie je het adres, de openingstijden, contactgegevens en foto&apos;s, en de beoordeling die bezoekers op Google gaven. Kies je provincie of stad om studio&apos;s in de buurt te vergelijken.
          </p>
        </section>
      </div>
    </>
  );
}
