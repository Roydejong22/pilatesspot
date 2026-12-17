/**
 * Builds src/data/provinces-map.json: one simplified SVG path per province,
 * from the CBS/PDOK generalised province boundaries (RD New, metres, so no
 * map projection needed). Run once: npm run map
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT = path.join(ROOT, "src", "data", "provinces-map.json");
const API = "https://api.pdok.nl/cbs/gebiedsindelingen/ogc/v1/collections/provincie_gegeneraliseerd/items";
const SLUG = {
  Groningen: "groningen", "Fryslân": "friesland", Friesland: "friesland", Drenthe: "drenthe",
  Overijssel: "overijssel", Flevoland: "flevoland", Gelderland: "gelderland", Utrecht: "utrecht",
  "Noord-Holland": "noord-holland", "Zuid-Holland": "zuid-holland", Zeeland: "zeeland",
  "Noord-Brabant": "noord-brabant", Limburg: "limburg",
};
const WIDTH = 600;          // viewBox width
const TOLERANCE = 0.9;      // simplification tolerance in viewBox units
const MIN_RING_AREA = 6;    // drop tiny islets (viewBox units²)

async function fetchYear(year) {
  const url = `${API}?f=json&limit=50&jaarcode=${year}&crs=http://www.opengis.net/def/crs/EPSG/0/28992`;
  const res = await fetch(url);
  if (!res.ok) return [];
  return (await res.json()).features ?? [];
}

// Douglas–Peucker
function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const sq = tol * tol;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1;
    let max = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const t = Math.max(0, Math.min(1, ((pts[i][0] - ax) * dx + (pts[i][1] - ay) * dy) / len));
      const ex = ax + t * dx - pts[i][0], ey = ay + t * dy - pts[i][1];
      const d = ex * ex + ey * ey;
      if (d > max) { max = d; idx = i; }
    }
    if (max > sq) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

const area = (r) => Math.abs(r.reduce((s, [x, y], i) => {
  const [x2, y2] = r[(i + 1) % r.length];
  return s + x * y2 - x2 * y;
}, 0) / 2);

async function main() {
  let features = [];
  for (let y = new Date().getFullYear(); y >= 2020 && features.length < 12; y--) {
    features = await fetchYear(y);
    if (features.length >= 12) console.log(`Using boundaries of ${y}`);
  }
  if (features.length < 12) throw new Error("Could not fetch province boundaries");

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of features) for (const poly of f.geometry.coordinates) for (const [x, y] of poly[0]) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const scale = WIDTH / (maxX - minX);
  const height = Math.round((maxY - minY) * scale);
  const project = ([x, y]) => [(x - minX) * scale, (maxY - y) * scale];  // RD y grows north

  const provinces = {};
  for (const f of features) {
    const slug = SLUG[f.properties.statnaam];
    let d = "";
    let cx = 0, cy = 0, total = 0;
    for (const poly of f.geometry.coordinates) {
      for (const ring of poly) {
        const pts = simplify(ring.map(project), TOLERANCE);
        const a = area(pts);
        if (pts.length < 4 || a < MIN_RING_AREA) continue;
        d += "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
        if (ring === poly[0]) {
          cx += pts.reduce((s, p) => s + p[0], 0) / pts.length * a;
          cy += pts.reduce((s, p) => s + p[1], 0) / pts.length * a;
          total += a;
        }
      }
    }
    provinces[slug] = { d, label: [Math.round(cx / total), Math.round(cy / total)] };
  }
  await fs.writeFile(OUT, JSON.stringify({ viewBox: `0 0 ${WIDTH} ${height}`, provinces }));
  const size = (await fs.stat(OUT)).size;
  console.log(`Wrote ${Object.keys(provinces).length} provinces, ${(size / 1024).toFixed(0)} KB`);
}

main().catch((e) => { console.error(e); process.exit(1); });
