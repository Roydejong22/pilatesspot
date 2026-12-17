import Link from "next/link";
import map from "@/data/provinces-map.json";
import { provinces, provinceUrl } from "@/lib/data";
import { studiosLabel } from "@/lib/format";

type MapData = { viewBox: string; provinces: Record<string, { d: string; label: [number, number] }> };
const data = map as unknown as MapData;

/**
 * Clickable map of the 12 provinces (boundaries: CBS/PDOK). Every province
 * links to its page; `active` highlights the current one.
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
              className={`stroke-paper transition-colors duration-150 ${
                isActive
                  ? "fill-accent"
                  : "fill-line group-hover:fill-accent/35 group-focus-visible:fill-accent/35"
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
            className={`pointer-events-none text-[20px] font-semibold tabular-nums ${p.slug === active ? "fill-white" : "fill-muted"}`}
          >
            {p.studioCount}
          </text>
        );
      })}
    </svg>
  );
}
