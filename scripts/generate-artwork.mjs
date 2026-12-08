// Generates abstract placeholder artworks as SVG files in public/artwork.
// Run with: node scripts/generate-artwork.mjs
// Replace the output with real artwork scans when they are ready.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "artwork");
mkdirSync(out, { recursive: true });

// Deterministic PRNG so the placeholders stay the same between runs.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const palettes = [
  ["#e9e4d8", "#c8553d", "#2d3047", "#f2b134"],
  ["#1d1d1f", "#d9c5b2", "#7a9e9f", "#e07a5f"],
  ["#f4efe6", "#264653", "#2a9d8f", "#e9c46a"],
  ["#0f1a20", "#f3e9d2", "#c6a15b", "#88a0a8"],
  ["#efe9e1", "#3d405b", "#81b29a", "#f2cc8f"],
  ["#22223b", "#f2e9e4", "#c9ada7", "#9a8c98"],
  ["#f6f1eb", "#bc4b51", "#5b8e7d", "#f4a259"],
  ["#14213d", "#e5e5e5", "#fca311", "#8d99ae"],
];

const sizes = [
  [800, 1000],
  [1000, 760],
  [800, 800],
  [800, 1040],
  [1000, 700],
  [820, 1000],
  [900, 900],
  [800, 1000],
];

palettes.forEach(([bg, a, b, c], i) => {
  const r = rng(i * 977 + 13);
  const [w, h] = sizes[i];
  const shapes = [];

  // Large color field
  const fx = r() * w * 0.4;
  shapes.push(`<rect x="${fx}" y="${h * 0.12}" width="${w * 0.5}" height="${h * 0.62}" fill="${b}"/>`);
  // Sun / circle
  const cr = Math.min(w, h) * (0.16 + r() * 0.12);
  shapes.push(`<circle cx="${w * (0.3 + r() * 0.45)}" cy="${h * (0.25 + r() * 0.4)}" r="${cr}" fill="${a}"/>`);
  // Arc
  const ar = Math.min(w, h) * (0.22 + r() * 0.1);
  const ax = w * (0.2 + r() * 0.6);
  const ay = h * (0.55 + r() * 0.25);
  shapes.push(
    `<path d="M ${ax - ar} ${ay} A ${ar} ${ar} 0 0 1 ${ax + ar} ${ay}" fill="none" stroke="${c}" stroke-width="${18 + r() * 26}"/>`,
  );
  // Fine lines
  for (let l = 0; l < 5; l++) {
    const y = h * (0.78 + l * 0.03);
    shapes.push(`<line x1="${w * 0.08}" y1="${y}" x2="${w * (0.4 + r() * 0.5)}" y2="${y}" stroke="${a}" stroke-width="2" opacity="0.7"/>`);
  }
  // Small dots
  for (let d = 0; d < 9; d++) {
    shapes.push(`<circle cx="${r() * w}" cy="${r() * h}" r="${4 + r() * 10}" fill="${c}" opacity="0.85"/>`);
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.07 0"/></filter>
<rect width="100%" height="100%" fill="${bg}"/>
${shapes.join("\n")}
<rect width="100%" height="100%" filter="url(#g)"/>
</svg>
`;
  writeFileSync(join(out, `art-${String(i + 1).padStart(2, "0")}.svg`), svg);
});

console.log(`Wrote ${palettes.length} artworks to ${out}`);
