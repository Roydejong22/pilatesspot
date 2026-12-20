import type { MetadataRoute } from "next";
import { allCities, cityUrl, DATA_DATE, provinces, provinceUrl, studios, studioUrl } from "@/lib/data";
import { GUIDES, guideUrl } from "@/lib/guides";
import { absoluteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(DATA_DATE);
  const entry = (path: string, priority: number) => ({ url: absoluteUrl(path), lastModified, priority });
  return [
    entry("/", 1),
    entry("/pilates", 0.9),
    entry("/steden", 0.7),
    entry("/gids", 0.7),
    ...GUIDES.map((g) => entry(guideUrl(g.slug), 0.8)),
    ...provinces.map((p) => entry(provinceUrl(p.slug), 0.8)),
    ...allCities.map((c) => entry(cityUrl(c), 0.8)),
    ...studios.map((s) => ({
      ...entry(studioUrl(s), 0.6),
      images: s.images.slice(0, 3).map((i) => absoluteUrl(i.src)),
    })),
    entry("/over-ons", 0.3),
    entry("/studio-aanmelden", 0.3),
  ];
}
