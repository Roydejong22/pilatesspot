// Renders src/app/icon.svg to favicon.ico (16/32/48) and apple-icon.png (180).
// Run: node scripts/build-icons.mjs
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";

const svg = readFileSync("src/app/icon.svg");
const png = (size, pad = 0) =>
  sharp(svg, { density: 72 * (size / 32) * 2 })
    .resize(size - pad * 2, size - pad * 2)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: "#be3d6c" })
    .png()
    .toBuffer();

// favicon.ico with embedded PNGs
const sizes = [16, 32, 48];
const imgs = await Promise.all(sizes.map((s) => png(s)));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(imgs[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += imgs[i].length;
});
writeFileSync("src/app/favicon.ico", Buffer.concat([header, ...imgs]));

// Apple touch icon: full-bleed square (iOS rounds the corners itself)
const apple = await sharp(svg, { density: 72 * (180 / 32) * 2 })
  .resize(180, 180)
  .flatten({ background: "#be3d6c" })
  .png()
  .toBuffer();
// cover the transparent rounded corners of the svg
const bg = await sharp({ create: { width: 180, height: 180, channels: 4, background: "#be3d6c" } })
  .composite([{ input: apple }])
  .png()
  .toBuffer();
writeFileSync("src/app/apple-icon.png", bg);
console.log("favicon.ico + apple-icon.png written");
