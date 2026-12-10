/**
 * Converts the client's photos into WebP for the site.
 *   node scripts/prepare-photos.mjs
 * Gallery photos → public/gallery/photo-NN.webp (2000 px long side, grid + lightbox)
 *                + public/gallery/photo-NN-sm.webp (1024 px, textures for the 3D corridor)
 * Profile photo  → public/about/portrait.webp
 * Wedding photos → every JPEG / PNG / WebP in public/models/wedding/, in name order, becomes
 *                  public/gallery/wedding-NN.webp (+ -sm), and lib/wedding-photos.ts is rewritten
 *                  (titles already set there are kept for the same position).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const SOURCE = "public/models";
const WEDDING = `${SOURCE}/wedding`;
const PROFILE = 4;
const GALLERY = [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13];

mkdirSync("public/gallery", { recursive: true });
mkdirSync("public/about", { recursive: true });

const webp = (path, size, out, quality = 82) =>
  sharp(path)
    .rotate()
    .resize(size, size, { fit: "inside", withoutEnlargement: true })
    .webp({ quality, effort: 5 })
    .toFile(out);

for (const [i, n] of GALLERY.entries()) {
  const id = String(i + 1).padStart(2, "0");
  const big = await webp(`${SOURCE}/image ${n}.jpg`, 2000, `public/gallery/photo-${id}.webp`);
  await webp(`${SOURCE}/image ${n}.jpg`, 1024, `public/gallery/photo-${id}-sm.webp`, 78);
  console.log(`image ${n}.jpg → photo-${id}.webp ${big.width}×${big.height}`);
}
const p = await webp(`${SOURCE}/image ${PROFILE}.jpg`, 1600, "public/about/portrait.webp", 85);
console.log(`image ${PROFILE}.jpg → about/portrait.webp ${p.width}×${p.height}`);

if (existsSync(WEDDING)) {
  const files = readdirSync(WEDDING)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const manifest = "lib/wedding-photos.ts";
  const oldTitles = [...readFileSync(manifest, "utf8").matchAll(/title: "([^"]*)"/g)].map((m) => m[1]);
  const entries = [];
  for (const [i, file] of files.entries()) {
    const id = String(i + 1).padStart(2, "0");
    const big = await webp(`${WEDDING}/${file}`, 2000, `public/gallery/wedding-${id}.webp`);
    await webp(`${WEDDING}/${file}`, 1024, `public/gallery/wedding-${id}-sm.webp`, 78);
    const title = oldTitles[i] ?? `Wedding ${id}`;
    entries.push(`  { title: ${JSON.stringify(title)}, width: ${big.width}, height: ${big.height} },`);
    console.log(`wedding/${file} → wedding-${id}.webp ${big.width}×${big.height}`);
  }
  writeFileSync(
    manifest,
    `// Written by scripts/prepare-photos.mjs from public/models/wedding/. Titles can be edited by hand.\n` +
      `export const weddingPhotos: { title: string; width: number; height: number }[] = [\n${entries.join("\n")}\n];\n`,
  );
}
