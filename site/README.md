# Pilatesspot: pilates directory site (Next.js)

A static directory site built from the scraper output in `../data`.

## Getting started

```
cd site
npm install
npm run data      # turns ../data into site data + WebP photos (run again after each new scrape)
npm run dev       # http://localhost:3000
```

Production:

```
npm run build
npm start
```

Site name, domain (`https://pilatesspot.nl`) and contact e-mail are set in `src/lib/site.ts`.
Canonical URLs, the sitemap and structured data use that domain. To use another domain temporarily
(e.g. a staging URL), set `NEXT_PUBLIC_SITE_URL` in `.env.local` or at your host.

## Site structure

| URL | Page |
|---|---|
| `/` | home: search, provinces, top studios, popular cities |
| `/pilates` | all provinces |
| `/pilates/noord-holland` | province: all cities + top studios + FAQ |
| `/pilates/noord-holland/amsterdam` | city: all studios + nearby + FAQ |
| `/pilates/noord-holland/amsterdam/<studio>` | studio: photos, hours, contact, map, FAQ |
| `/steden` | all cities A–Z |
| `/studio-aanmelden`, `/over-ons` | info pages |
| `/sitemap.xml`, `/robots.txt` | generated |

## SEO

- Every page is statically generated (fast, fully crawlable)
- Unique title, meta description and canonical URL per page
- Structured data: `BreadcrumbList` (all pages), `SportsActivityLocation` with address, geo,
  opening hours and contact (studio), `ItemList` (city), `FAQPage`, `WebSite` and `Organization`
- Unique, data-driven text per city and studio page (ratings, hours, neighbours), so no thin duplicate pages
- Internal linking: breadcrumbs, province → cities → studios, "nearby studios" and
  "nearby cities" by distance, other cities in the province, and a footer linking to all
  provinces and the top cities
- Photos are pre-sized WebP files with descriptive alt text, and images are included in the sitemap
- The Google ratings are shown on the pages but deliberately **not** included as `aggregateRating`
  in the structured data: Google does not allow review markup for ratings collected elsewhere.

## Files

- `scripts/prepare-data.mjs`: data preparation (provinces via PDOK, slugs, photos, search index)
- `src/lib/data.ts`: data access (cities, provinces, nearby, ranking)
- `src/lib/content.ts`: generated Dutch texts and FAQs
- `src/lib/provinces.ts`: province names and intro texts (edit freely)
