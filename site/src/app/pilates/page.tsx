import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ProvinceMap } from "@/components/ProvinceMap";
import { cityUrl, provinces, provinceUrl, studios } from "@/lib/data";
import { studiosLabel } from "@/lib/format";

export const metadata = {
  title: "Pilates per provincie: alle studio's in Nederland",
  description: `Overzicht van ${studios.length} pilatesstudio's in alle provincies van Nederland. Kies je provincie en vind een pilates- of reformerstudio in de buurt.`,
  alternates: { canonical: "/pilates" },
};

export default function ProvincesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Breadcrumbs items={[{ name: "Pilates in Nederland", href: "/pilates" }]} />
      <div className="mt-2 grid items-center gap-8 sm:mt-6 md:grid-cols-[1fr_minmax(0,24rem)]">
        <div>
          <h1 className="font-serif text-4xl">Pilates in Nederland per provincie</h1>
          <p className="mt-3 max-w-xl text-muted">
            In alle twaalf provincies kun je pilates volgen. Kies een provincie op de kaart of in de lijst om alle steden en studio&apos;s te bekijken. De cijfers op de kaart zijn het aantal studio&apos;s.
          </p>
        </div>
        <ProvinceMap className="mx-auto w-full max-w-sm" />
      </div>
      <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-8 md:grid-cols-2">
        {provinces.map((p) => (
          <section key={p.slug} className="rounded-lg border border-line bg-white p-5 sm:p-6">
            <h2 className="font-serif text-2xl">
              <Link href={provinceUrl(p.slug)} className="hover:text-accent">Pilates in {p.name}</Link>
            </h2>
            <p className="mt-1 text-sm text-muted">{studiosLabel(p.studioCount)} in {p.cities.length} plaatsen</p>
            <ul className="mt-3 flex flex-wrap gap-x-4 text-sm sm:mt-4 sm:gap-y-1.5">
              {p.cities.slice(0, 12).map((c) => (
                <li key={c.slug}><Link href={cityUrl(c)} className="inline-block py-2 hover:text-accent hover:underline sm:py-0">{c.name} ({c.studios.length})</Link></li>
              ))}
            </ul>
            {p.cities.length > 12 && (
              <Link href={provinceUrl(p.slug)} className="mt-2 inline-block py-2 text-sm font-semibold text-accent hover:underline sm:mt-4 sm:py-0">
                Alle {p.cities.length} plaatsen in {p.name} →
              </Link>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
