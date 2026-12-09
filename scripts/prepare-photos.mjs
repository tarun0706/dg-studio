/**
 * Converts the client's JPEGs into WebP for the site.
 *   node scripts/prepare-photos.mjs
 * Gallery photos → public/gallery/photo-NN.webp (2000 px long side, grid + lightbox)
 *                + public/gallery/photo-NN-sm.webp (1024 px, textures for the 3D corridor)
 * Profile photo  → public/about/portrait.webp
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const SOURCE = "public/models";
const PROFILE = 4;
const GALLERY = [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13];

mkdirSync("public/gallery", { recursive: true });
mkdirSync("public/about", { recursive: true });

const webp = (file, size, out, quality = 82) =>
  sharp(`${SOURCE}/${file}`)
    .rotate()
    .resize(size, size, { fit: "inside", withoutEnlargement: true })
    .webp({ quality, effort: 5 })
    .toFile(out);

for (const [i, n] of GALLERY.entries()) {
  const id = String(i + 1).padStart(2, "0");
  const big = await webp(`image ${n}.jpg`, 2000, `public/gallery/photo-${id}.webp`);
  await webp(`image ${n}.jpg`, 1024, `public/gallery/photo-${id}-sm.webp`, 78);
  console.log(`image ${n}.jpg → photo-${id}.webp ${big.width}×${big.height}`);
}
const p = await webp(`image ${PROFILE}.jpg`, 1600, "public/about/portrait.webp", 85);
console.log(`image ${PROFILE}.jpg → about/portrait.webp ${p.width}×${p.height}`);
