import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { allCities, cityUrl, provinceName } from "@/lib/data";

export const metadata = {
  title: "Pilates per stad: alle plaatsen van A tot Z",
  description: `Alfabetisch overzicht van alle ${allCities.length} plaatsen in Nederland met een pilatesstudio. Kies je stad en vergelijk de studio's.`,
  alternates: { canonical: "/steden" },
};

export default function CitiesPage() {
  const groups = new Map<string, typeof allCities>();
  for (const c of allCities) {
    const letter = c.name.replace(/^'s-/, "").charAt(0).toUpperCase();
    groups.set(letter, [...(groups.get(letter) ?? []), c]);
  }
  const letters = [...groups.keys()].sort();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Breadcrumbs items={[{ name: "Alle steden", href: "/steden" }]} />
      <h1 className="mt-6 font-serif text-4xl">Pilates per stad</h1>
      <p className="mt-3 text-muted">Alle {allCities.length} plaatsen met een pilatesstudio, van A tot Z.</p>
      <nav aria-label="Letters" className="mt-6 flex flex-wrap gap-1.5">
        {letters.map((l) => (
          <a key={l} href={`#${l}`} className="flex h-10 w-10 items-center justify-center rounded-md border sm:h-8 sm:w-8 border-line bg-white text-sm hover:border-accent">{l}</a>
        ))}
      </nav>
      <div className="mt-10 space-y-10">
        {letters.map((l) => (
          <section key={l} id={l} aria-labelledby={`h-${l}`}>
            <h2 id={`h-${l}`} className="border-b border-line pb-2 font-serif text-2xl">{l}</h2>
            <ul className="mt-2 grid grid-cols-1 gap-x-6 sm:mt-4 sm:grid-cols-2 sm:gap-y-2 lg:grid-cols-3">
              {groups.get(l)!.map((c) => (
                <li key={cityUrl(c)}>
                  <Link href={cityUrl(c)} className="inline-block py-2 hover:text-accent hover:underline sm:py-0">Pilates {c.name}</Link>
                  <span className="text-sm text-muted"> · {provinceName(c.province)} · {c.studios.length}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
