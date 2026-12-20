import Image from "next/image";
import Link from "next/link";
import { LinkCloud } from "@/components/LinkCloud";
import { SearchBox } from "@/components/SearchBox";
import { StudioCard, StudioGrid } from "@/components/StudioCard";
import { ProvinceMap } from "@/components/ProvinceMap";
import { allCities, citiesByStudioCount, cityUrl, DATA_YEAR, provinces, provinceUrl, studios, studioUrl, topStudios } from "@/lib/data";
import { studiosLabel } from "@/lib/format";
import { SITE } from "@/lib/site";

export const metadata = {
  title: { absolute: `Pilates bij jou in de buurt: ${studios.length} studio's in Nederland (${DATA_YEAR}) | ${SITE.name}` },
  description: `Vergelijk ${studios.length} pilates- en reformerstudio's in ${allCities.length} plaatsen. Bekijk openingstijden, contactgegevens, foto's en beoordelingen en vind een studio bij jou in de buurt.`,
  alternates: { canonical: "/" },
};

// Real photos from the best rated studios: the hero shows what the site lists.
const heroStudios = topStudios.filter((s) => s.images.length > 0).slice(0, 5);

export default function Home() {
  return (
    <>
      <section className="bg-blush">
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-12 text-center sm:pt-24">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-accent-dark">
            <span aria-hidden className="size-2 rounded-full bg-accent" />
            {studiosLabel(studios.length)} in {allCities.length} plaatsen
          </p>
          <h1 className="mt-4 max-w-3xl text-balance font-serif text-[2.5rem] leading-[1.1] sm:text-6xl">
            Vind een pilatesstudio bij jou in de buurt
          </h1>
          <p className="mt-5 max-w-2xl text-balance text-lg text-ink/75">
            Alle pilates- en reformerstudio&apos;s van Nederland op één plek, met openingstijden, prijzen, lessen en beoordelingen.
          </p>
          <div className="mt-8 w-full max-w-xl text-left">
            <SearchBox large />
          </div>
          <div className="mt-6">
            <LinkCloud center links={citiesByStudioCount.slice(0, 8).map((c) => ({ href: cityUrl(c), label: c.name }))} />
          </div>
        </div>

        {/* The photo row rises out of the band into the page. */}
        <div className="relative mt-12 sm:mt-16">
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-paper" />
          <ul data-scroll-x className="relative mx-auto flex max-w-6xl snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:grid sm:grid-cols-5 sm:gap-4 sm:overflow-visible sm:pb-0">
            {heroStudios.map((st, i) => (
              <li key={st.id} className={`w-[44%] shrink-0 snap-start sm:w-auto ${i % 2 ? "sm:mt-8" : ""}`}>
                <Link href={studioUrl(st)} className="group block">
                  <span className="relative block aspect-[4/5] overflow-hidden rounded-lg bg-sand">
                    <Image
                      src={st.images[0].src}
                      alt={`${st.name} in ${st.city}`}
                      fill
                      sizes="(min-width: 640px) 20vw, 44vw"
                      priority={i < 3}
                      className="object-cover"
                    />
                  </span>
                  <span className="mt-2 block truncate text-left text-sm font-semibold group-hover:text-accent">{st.name}</span>
                  <span className="block text-left text-xs text-muted">{st.city}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:space-y-20 sm:py-16">
        <section aria-labelledby="provincies" className="grid items-center gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-12">
          <ProvinceMap className="mx-auto w-full max-w-[16rem] md:max-w-sm" />
          <div>
            <h2 id="provincies" className="font-serif text-3xl">Pilates per provincie</h2>
            <p className="mt-2 text-muted">Hoe dieper het roze, hoe meer studio&apos;s. Kies een provincie op de kaart of in de lijst.</p>
            <ul className="mt-6 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              {provinces.map((p) => (
                <li key={p.slug} className="border-b border-line">
                  <Link href={provinceUrl(p.slug)} className="flex min-h-12 items-center justify-between gap-3 py-2 transition-colors hover:text-accent">
                    <span className="font-semibold">{p.name}</span>
                    <span className="text-sm tabular-nums text-muted">{p.studioCount}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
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
          <p>
            Nog aan het oriënteren? Lees <Link href="/gids/wat-kost-pilates" className="text-accent underline">wat pilates kost</Link>, welke <Link href="/gids/soorten-pilates" className="text-accent underline">soorten pilates</Link> er zijn, of <Link href="/gids/pilates-voor-beginners" className="text-accent underline">hoe je als beginner start</Link>. Alle gidsen staan op <Link href="/gids" className="text-accent underline">één pagina</Link>.
          </p>
        </section>
      </div>
    </>
  );
}
