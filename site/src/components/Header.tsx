import Link from "next/link";
import { SITE } from "@/lib/site";
import { MobileMenu } from "./MobileMenu";
import { SearchBox } from "./SearchBox";

export function Header() {
  return (
    <header className="relative border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-8 px-4 md:h-18">
        <Link href="/" className="font-serif text-2xl tracking-tight text-ink">
          {SITE.name}<span className="text-accent">.</span>
        </Link>
        <nav aria-label="Hoofdmenu" className="hidden md:block">
          <ul className="flex gap-6 text-sm">
            <li><Link href="/pilates" className="py-2 hover:text-accent">Provincies</Link></li>
            <li><Link href="/steden" className="py-2 hover:text-accent">Alle steden</Link></li>
            <li><Link href="/gids" className="py-2 hover:text-accent">Gidsen</Link></li>
            <li><Link href="/studio-aanmelden" className="py-2 hover:text-accent">Studio aanmelden</Link></li>
          </ul>
        </nav>
        <div className="ml-auto hidden w-72 md:block">
          <SearchBox />
        </div>
        <div className="ml-auto md:hidden">
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
