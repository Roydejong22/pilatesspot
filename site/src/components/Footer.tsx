import Link from "next/link";
import { citiesByStudioCount, cityUrl, DATA_DATE, provinces, provinceUrl } from "@/lib/data";
import { GUIDES, guideUrl } from "@/lib/guides";
import { SITE } from "@/lib/site";

export function Footer() {
  const topCities = citiesByStudioCount.slice(0, 24);
  const updated = new Date(DATA_DATE).toLocaleDateString("nl-NL", { month: "long", year: "numeric" });
  return (
    <footer className="mt-24 border-t border-line bg-blush/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1fr_1fr_2fr]">
        <div>
          <p className="font-serif text-xl">{SITE.name}<span className="text-accent">.</span></p>
          <p className="mt-2 text-sm text-muted">{SITE.tagline}. Gegevens bijgewerkt in {updated}.</p>
          <ul className="mt-4 md:space-y-1.5 text-sm">
            <li><Link href="/over-ons" className="block py-2 hover:text-accent md:py-0.5">Over ons</Link></li>
            <li><Link href="/studio-aanmelden" className="block py-2 hover:text-accent md:py-0.5">Studio aanmelden of wijzigen</Link></li>
            <li><Link href="/steden" className="block py-2 hover:text-accent md:py-0.5">Alle steden A–Z</Link></li>
          </ul>
          <p className="mt-8 font-bold">Gidsen</p>
          <ul className="mt-3 md:space-y-1.5 text-sm">
            {GUIDES.map((g) => (
              <li key={g.slug}><Link href={guideUrl(g.slug)} className="block py-2 hover:text-accent md:py-0.5">{g.name}</Link></li>
            ))}
          </ul>
        </div>
        <nav aria-label="Provincies">
          <p className="font-bold">Pilates per provincie</p>
          <ul className="mt-3 md:space-y-1.5 text-sm">
            {provinces.map((p) => (
              <li key={p.slug}><Link href={provinceUrl(p.slug)} className="block py-2 hover:text-accent md:py-0.5">Pilates in {p.name}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Populaire steden">
          <p className="font-bold">Populaire steden</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 text-sm sm:grid-cols-3 md:gap-y-1.5">
            {topCities.map((c) => (
              <li key={cityUrl(c)}><Link href={cityUrl(c)} className="block py-2 hover:text-accent md:py-0.5">Pilates {c.name}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
