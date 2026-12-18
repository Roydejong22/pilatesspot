export const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
export type Day = (typeof DAYS)[number];
export type Hours = Partial<Record<Day, string[]>>;

export interface StudioImage {
  src: string;
  thumb: string;
  w: number;
  h: number;
}

export type PriceKind = "trial" | "single" | "per_class" | "card" | "monthly" | "private";

export interface StudioPrices {
  /** Lowest amount found per kind, in euros. */
  summary: Record<"trial" | "single" | "perClass" | "card" | "monthly" | "private", number | null>;
  items: { label: string; amount: number; kind: PriceKind }[];
  /** Page on the studio's website the prices were read from. */
  source: string | null;
}

export type ClassType =
  | "reformer" | "mat" | "wall" | "chair" | "cadillac" | "barre" | "hot" | "jumpboard" | "power"
  | "classical" | "clinical" | "stretch" | "yoga";
export type ClassLevel = "beginners" | "advanced";
export type ClassAudience = "prenatal" | "pelvic" | "seniors" | "men";
export type ClassFormat = "private" | "duo" | "small_group" | "online";

/** Detected from the text of the studio's website by scraper.py (--steps classes). */
export interface StudioClasses {
  types: ClassType[];
  levels: ClassLevel[];
  audience: ClassAudience[];
  formats: ClassFormat[];
  minutes: number | null;
  maxGroupSize: number | null;
}

export interface Studio {
  id: string;
  slug: string;
  name: string;
  category: string | null;
  province: string;
  city: string;
  citySlug: string;
  municipality: string | null;
  street: string | null;
  postcode: string | null;
  lat: number;
  lng: number;
  phone: string | null;
  email: string | null;
  website: string | null;
  bookingUrl: string | null;
  socials: Partial<Record<"instagram" | "facebook" | "linkedin" | "tiktok" | "youtube", string>>;
  rating: number | null;
  reviewCount: number | null;
  hours: Hours | null;
  prices: StudioPrices | null;
  classes: StudioClasses | null;
  images: StudioImage[];
  temporarilyClosed: boolean;
  googleMapsUrl: string;
  updatedAt: string;
}

export interface Province {
  slug: string;
  name: string;
  capital: string;
  intro: string;
}

export interface City {
  name: string;
  slug: string;
  province: string;
  studios: Studio[];
  lat: number;
  lng: number;
}
