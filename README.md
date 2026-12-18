# Pilatesspot

Directory of every pilates studio in the Netherlands, for [pilatesspot.nl](https://pilatesspot.nl).

The project has two parts:

- **`scraper.py`**: a Google Maps scraper (Playwright, no Google API) that collects the studios, their opening hours, photos, ratings and contact details, plus e-mail addresses from each studio's own website. Output goes to `data/`, which is not in git.
- **`site/`**: the Next.js website built from that data. See [`site/README.md`](site/README.md).

To update the site with fresh data: run the scraper, then `npm run data` and `npm run build` in `site/`.

---

## Scraper

Scrapes Google Maps (with a real headless browser, not the Google API) for every Pilates studio in
the Netherlands, then visits each studio's own website to find its e-mail address and social links.

## Setup (once)

```
pip install -r requirements.txt
python -m playwright install chromium
```

## Run

```
python scraper.py                       # full run (≈250 cities × 2 searches, takes a few hours)
python scraper.py --download-images     # same, and also save the photos to data/images/<slug>/
python scraper.py --cities Utrecht Delft --limit 10   # quick test
python scraper.py --headful             # watch the browser
```

It is **resumable**: if it stops (crash, Ctrl+C, blocked), just run the same command again and it
continues where it left off. Use `--reset` to start over.

Run single steps with `--steps`, e.g. re-export only: `python scraper.py --steps export`.

### Prices

Prices are an extra step that is not part of the default run. To scrape them and update the export:

```
python scraper.py --steps prices export
```

For every studio website it opens the home page and the pages that look like a price list
(prijzen, tarieven, abonnementen, strippenkaart, …) and reads the euro amounts with their labels.
Sites that build their pages or booking widgets with JavaScript are retried in a real browser.
Results are cached in `data/prices.json`; delete that file to scrape all prices again.

### Classes

```
python scraper.py --steps classes export
```

Reads the studio website (home page plus pages about classes, the schedule and the offer) and
detects which classes the studio gives: reformer, mat, wall/tower, chair, cadillac, barre, hot,
jumpboard/cardio, power/sculpt, classical, medical, stretch and yoga. It also detects the levels
(beginners, advanced), the audiences (pregnancy, pelvic floor, 55+, men), the formats (private, duo,
small groups, online), the usual class length and the maximum group size. Results are cached in
`data/classes.json`.

| Option | Default | Meaning |
|---|---|---|
| `--query` | `"pilates studio" "reformer pilates"` | search terms, each run per city |
| `--cities` | all in `cities.py` | limit to some cities |
| `--max-images` | 8 | photos per studio |
| `--workers` | 3 | parallel browser tabs (higher = faster, more chance of being blocked) |
| `--include-all` | off | also export non-Pilates and non-NL results (yoga studios, gyms, …) |

## Output

- `data/studios.json`: the main file for your directory site, one object per studio:
  `slug, name, category, street, postcode, city, lat, lng, phone, email, all_emails, website,
  booking_url, socials{instagram,facebook,...}, rating, review_count, description,
  opening_hours{monday:["09:00-12:00","18:30-21:30"], ..., sunday:[]}, images[], status, google_maps_url,
  prices`
  (an empty list in `opening_hours` means closed that day)
- `prices` (after the prices step) holds `summary` with the lowest price per kind
  (`trial_from`, `single_class_from`, `per_class_from`, `class_card_from`, `monthly_from`,
  `private_from`), the full list `prices[]` of `{label, amount, kind}` and the `price_pages`
  it was read from. The CSV has the summary columns plus `price_page`.
- `classes` (after the classes step) holds `tags{type, level, audience, format}`, `class_minutes`
  and `max_group_size`. The CSV has them as `class_*` columns.
- `data/studios.csv`: the same data, flat, for Excel or Google Sheets (UTF-8)
- `data/images/<slug>/1.jpg …`: downloaded photos (with `--download-images`)

The export keeps only places whose name or category contains "pilates" or "reformer", that are
located in NL and that are not permanently closed.

## Notes

- Google Maps doesn't publish e-mail addresses. E-mails come from each studio's own website
  (home page plus its contact and about pages), so some studios won't have one.
- The images are Google-hosted photo URLs. Check the image rights before you republish them
  on your site, or use `--download-images` and replace them with the studios' own photos later.
- Prices are read automatically from text on the studios' websites, so check them before you
  publish them. Labels can be off for unusual layouts, and prices may be out of date or exclude
  offers that only appear after logging in to a booking system.
- If Google starts showing captchas, lower `--workers` to 1 and run again later.
- Add towns to `cities.py` for more coverage.
