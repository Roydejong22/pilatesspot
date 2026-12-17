export const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
export type Day = (typeof DAYS)[number];
export type Hours = Partial<Record<Day, string[]>>;

export interface StudioImage {
  src: string;
  thumb: string;
  w: number;
  h: number;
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
