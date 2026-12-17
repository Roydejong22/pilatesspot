export const SITE = {
  name: "Pilatesspot",
  tagline: "Alle pilatesstudio's van Nederland",
  // Canonical URLs, the sitemap and structured data are built from this.
  // NEXT_PUBLIC_SITE_URL can override it (e.g. for a staging domain).
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://pilatesspot.nl").replace(/\/$/, ""),
  contactEmail: "info@pilatesspot.nl",
};

export const absoluteUrl = (path: string) => `${SITE.url}${path === "/" ? "" : path}`;
