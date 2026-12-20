import Link from "next/link";
import map from "@/data/provinces-map.json";
import { provinces, provinceUrl } from "@/lib/data";
import { studiosLabel } from "@/lib/format";

type MapData = { viewBox: string; provinces: Record<string, { d: string; label: [number, number] }> };
const data = map as unknown as MapData;
const maxCount = Math.max(...provinces.map((p) => p.studioCount));
/** 0..1, square root so small provinces still get some colour. */
const weight = (count: number) => Math.sqrt(count / maxCount);

/**
 * Clickable map of the 12 provinces (boundaries: CBS/PDOK). Every province
 * links to its page. Without `active` it shades each province by its number of
 * studios; with `active` it highlights the current one.
 */
export function ProvinceMap({ active, showCounts = true, className = "" }: {
  active?: string; showCounts?: boolean; className?: string;
}) {
  return (
    <svg viewBox={data.viewBox} role="group" aria-label="Kaart van Nederland per provincie" className={className}>
      {provinces.map((p) => {
        const shape = data.provinces[p.slug];
        if (!shape) return null;
        const isActive = p.slug === active;
        const shade = active ? undefined : { fill: `color-mix(in oklab, var(--color-accent) ${Math.round(12 + 80 * weight(p.studioCount))}%, var(--color-sand))` };
        return (
          <Link
            key={p.slug}
            href={provinceUrl(p.slug)}
            aria-label={`Pilates in ${p.name} (${studiosLabel(p.studioCount)})`}
            aria-current={isActive ? "page" : undefined}
            className="group outline-none"
          >
            <title>{`${p.name}: ${studiosLabel(p.studioCount)}`}</title>
            <path
              d={shape.d}
              fillRule="evenodd"
              strokeWidth={1}
              strokeLinejoin="round"
              style={shade}
              className={`stroke-paper transition-[fill,opacity] duration-150 ${
                active
                  ? isActive ? "fill-accent" : "fill-line group-hover:fill-accent/35 group-focus-visible:fill-accent/35"
                  : "group-hover:opacity-80 group-focus-visible:opacity-80"
              }`}
            />
          </Link>
        );
      })}
      {showCounts && provinces.map((p) => {
        const shape = data.provinces[p.slug];
        if (!shape) return null;
        const [x, y] = shape.label;
        return (
          <text
            key={p.slug}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            aria-hidden="true"
            className={`pointer-events-none text-[20px] font-semibold tabular-nums ${
              p.slug === active || (!active && weight(p.studioCount) > 0.45) ? "fill-white" : "fill-ink"
            }`}
          >
            {p.studioCount}
          </text>
        );
      })}
    </svg>
  );
}
