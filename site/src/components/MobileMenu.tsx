"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SearchBox } from "./SearchBox";

const LINKS = [
  { href: "/pilates", label: "Provincies" },
  { href: "/steden", label: "Alle steden" },
  { href: "/gids", label: "Gidsen" },
  { href: "/studio-aanmelden", label: "Studio aanmelden" },
];

/** Mobile navigation: one menu button that opens search + links. */
export function MobileMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((o) => !o)}
        className="-mr-2 flex h-11 items-center gap-2 rounded-md px-2 text-sm font-bold"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <><path d="M3 7h18M3 12h18M3 17h18" /></>}
        </svg>
        {open ? "Sluiten" : "Menu"}
      </button>
      {open && (
        <div id="mobile-menu" className="absolute inset-x-0 top-full z-40 border-b border-line bg-paper px-4 pb-4 pt-2 shadow-sm">
          <SearchBox onNavigate={() => setOpen(false)} />
          <nav aria-label="Hoofdmenu mobiel" className="mt-2">
            <ul className="divide-y divide-line">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setOpen(false)} className="flex h-12 items-center justify-between font-bold">
                    {l.label}
                    <span aria-hidden="true" className="text-muted">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}
