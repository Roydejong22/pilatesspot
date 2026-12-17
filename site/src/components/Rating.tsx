import { fmtRating, plural } from "@/lib/format";

export function Rating({ rating, count, size = "sm" }: { rating: number | null; count: number | null; size?: "sm" | "lg" }) {
  if (!rating) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 ${size === "lg" ? "text-base" : "text-sm"}`}>
      <svg aria-hidden="true" viewBox="0 0 20 20" className={size === "lg" ? "h-5 w-5" : "h-4 w-4"} fill="var(--color-star)">
        <path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L10 14.8l-5.2 2.8 1-5.8L1.5 7.7l5.9-.8z" />
      </svg>
      <span className="font-bold">{fmtRating(rating)}</span>
      {count ? <span className="text-muted">({plural(count, "review", "reviews")})</span> : null}
    </span>
  );
}
