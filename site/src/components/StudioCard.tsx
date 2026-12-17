import Image from "next/image";
import Link from "next/link";
import { studioUrl } from "@/lib/data";
import { dayRanges, fmtKm, hoursSummary, isReformer } from "@/lib/format";
import type { Studio } from "@/lib/types";
import { Rating } from "./Rating";
import { ReformerIllustration } from "./ReformerIllustration";

export function StudioCard({ studio: s, km, showCity = false, priority = false }: {
  studio: Studio; km?: number; showCity?: boolean; priority?: boolean;
}) {
  const h = hoursSummary(s.hours);
  const img = s.images[0];
  return (
    <article className="group relative flex overflow-hidden rounded-lg border border-line bg-white transition-colors hover:border-accent/40 sm:flex-col">
      <div className="relative w-28 shrink-0 bg-sand sm:aspect-[3/2] sm:w-auto">
        {img ? (
          <Image
            src={img.thumb}
            alt={`${s.name} in ${s.city}`}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 112px"
            className="object-cover"
            priority={priority}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted/50">
            <ReformerIllustration className="w-4/5 sm:w-3/5" />
          </div>
        )}
        {isReformer(s) && (
          <span className="absolute left-3 top-3 hidden rounded-md bg-white/90 px-2.5 py-0.5 text-xs font-semibold sm:inline">Reformer</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-3 sm:gap-1.5 sm:p-4">
        <h3 className="line-clamp-2 font-bold leading-snug">
          <Link href={studioUrl(s)} className="after:absolute after:inset-0 group-hover:text-accent">
            {s.name}
          </Link>
        </h3>
        <p className="text-sm text-muted">
          {[s.street, showCity || km !== undefined ? s.city : null].filter(Boolean).join(", ") || s.city}
          {km !== undefined && <> · {fmtKm(km)}</>}
        </p>
        <Rating rating={s.rating} count={s.reviewCount} />
        {h && h.openDays.length > 0 && (
          <p className="mt-auto hidden pt-1 text-xs text-muted sm:block">Open op {dayRanges(h.openDays)}</p>
        )}
        {s.temporarilyClosed && <p className="text-xs font-semibold text-red-700">Tijdelijk gesloten</p>}
      </div>
    </article>
  );
}

export function StudioGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">{children}</div>;
}
