"use client";

import { useSyncExternalStore } from "react";
import { DAYS, type Hours } from "@/lib/types";

function isOpenNow(hours: Hours): boolean | null {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Amsterdam" }));
  const slots = hours[DAYS[(now.getDay() + 6) % 7]];
  if (!slots) return null;
  const t = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return slots.some((s) => {
    const [a, b] = s.split("-");
    return t >= a && t < b;
  });
}

const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 60_000);
  return () => clearInterval(id);
};

/** Client-only "open now" badge (static pages can't know the current time). */
export function OpenNow({ hours }: { hours: Hours }) {
  const open = useSyncExternalStore(subscribe, () => isOpenNow(hours), () => null);
  if (open === null) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-xs font-semibold ${open ? "bg-emerald-50 text-emerald-800" : "bg-sand text-muted"}`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${open ? "bg-emerald-600" : "bg-muted"}`} />
      {open ? "Nu geopend" : "Nu gesloten"}
    </span>
  );
}
