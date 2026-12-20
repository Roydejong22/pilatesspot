import Link from "next/link";
import { fmtEuro, hostname, PRICE_KIND_NL, PRICE_SUMMARY } from "@/lib/format";
import type { PriceKind, StudioPrices } from "@/lib/types";

export function PriceList({ prices, name, website }: { prices: StudioPrices; name: string; website: string | null }) {
  const tiles = PRICE_SUMMARY.filter((t) => prices.summary[t.key] != null);
  const groups = Object.entries(PRICE_KIND_NL)
    .map(([kind, title]) => ({ title, items: prices.items.filter((i) => i.kind === (kind as PriceKind)) }))
    .filter((g) => g.items.length);
  const source = prices.source ?? website;

  return (
    <div>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.key} className="rounded-lg border border-line bg-white p-4">
            <dt className="text-sm text-muted">{t.label}</dt>
            <dd className="mt-1">
              <span className="text-xs text-muted">vanaf </span>
              <span className="font-serif text-2xl tabular-nums">{fmtEuro(prices.summary[t.key]!)}</span>
              {t.unit && <span className="text-xs text-muted">{t.unit}</span>}
            </dd>
          </div>
        ))}
      </dl>

      {groups.length > 0 && (
        <details className="group mt-4 rounded-lg border border-line bg-white">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold [&::-webkit-details-marker]:hidden">
            Alle gevonden prijzen
            <span aria-hidden className="text-accent transition-transform group-open:rotate-45">+</span>
          </summary>
          <div className="space-y-5 border-t border-line px-4 py-4">
            {groups.map((g) => (
              <div key={g.title}>
                <h3 className="text-sm font-bold">{g.title}</h3>
                <ul className="mt-1 divide-y divide-line text-sm">
                  {g.items.map((i) => (
                    <li key={`${i.label}-${i.amount}`} className="flex items-baseline justify-between gap-4 py-2">
                      <span className="text-muted">{i.label}</span>
                      <span className="shrink-0 tabular-nums">{fmtEuro(i.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      )}

      <p className="mt-2 text-xs text-muted">
        Automatisch overgenomen van{" "}
        {source ? (
          <a href={source} target="_blank" rel="noopener nofollow" className="underline hover:text-accent">
            {hostname(source)}
          </a>
        ) : "de website van de studio"}
        . Prijzen kunnen gewijzigd zijn; controleer ze bij {name} voordat je boekt.{" "}
        <Link href="/gids/wat-kost-pilates" className="underline hover:text-accent">Vergelijk met andere studio&apos;s</Link>.
      </p>
    </div>
  );
}
