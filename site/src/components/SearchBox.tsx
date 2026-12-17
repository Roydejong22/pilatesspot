"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";

type Entry = { t: "s" | "c"; n: string; c?: string; u: string };

let indexPromise: Promise<Entry[]> | null = null;
const loadIndex = () => (indexPromise ??= fetch("/search-index.json").then((r) => r.json() as Promise<Entry[]>));
const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function SearchBox({ large = false, onNavigate }: { large?: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const id = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Entry[]>([]);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function update(q: string) {
    setQuery(q);
    setActive(0);
    const n = norm(q.trim());
    if (n.length < 2) return setResults([]);
    const index = await loadIndex();
    const cities = index.filter((e) => e.t === "c" && norm(e.n).startsWith(n));
    const rest = index.filter((e) => !cities.includes(e) && norm(`${e.n} ${e.c ?? ""}`).includes(n));
    setResults([...cities, ...rest].slice(0, 8));
    setOpen(true);
  }

  function go(e: Entry) {
    setOpen(false);
    setQuery("");
    onNavigate?.();
    router.push(e.u);
  }

  return (
    <div className="relative w-full">
      <label htmlFor={id} className="sr-only">Zoek een stad of studio</label>
      <input
        id={id}
        type="search"
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls={`${id}-list`}
        autoComplete="off"
        placeholder="Zoek op stad of studio, bijv. Utrecht"
        value={query}
        onFocus={() => { loadIndex(); if (results.length) setOpen(true); }}
        onBlur={() => { blurTimer.current = setTimeout(() => setOpen(false), 150); }}
        onChange={(e) => update(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          if (e.key === "Enter" && results[active]) { e.preventDefault(); go(results[active]); }
          if (e.key === "Escape") setOpen(false);
        }}
        className={`w-full rounded-md border border-line bg-white px-5 text-ink placeholder:text-muted/70 ${large ? "py-4 text-lg shadow-sm" : "h-11 text-base md:h-10 md:text-sm"}`}
      />
      {open && results.length > 0 && (
        <ul id={`${id}-list`} role="listbox" className="absolute z-30 mt-2 w-full overflow-hidden rounded-lg border border-line bg-white py-1 shadow-lg">
          {results.map((r, i) => (
            <li
              key={r.u}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); go(r); }}
              onMouseEnter={() => setActive(i)}
              className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left ${i === active ? "bg-sand" : ""}`}
            >
              <span className="truncate">{r.t === "c" ? `Pilates in ${r.n}` : r.n}</span>
              <span className="shrink-0 text-xs text-muted">{r.t === "c" ? "Stad" : r.c}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
