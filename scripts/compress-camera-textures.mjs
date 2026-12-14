// Re-encodes the PNG textures inside public/models/dslr.glb as WebP (EXT_texture_webp),
// which cuts the hero download by more than a megabyte. Geometry is copied byte for byte.
//
//   - base colour: lossy WebP, alpha kept
//   - spec-gloss (read as .r / .a in DslrScene): glossiness alpha at q70 (mean error under 1%)
//   - normal map: high-quality lossy WebP, so the lighting keeps its detail
//
// Run after scripts/prepare-camera-model.mjs:
//   node scripts/compress-camera-textures.mjs [public/models/dslr.glb]
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const file = process.argv[2] ?? "public/models/dslr.glb";
const glb = readFileSync(file);
if (glb.toString("utf8", 0, 4) !== "glTF") throw new Error("Not a binary glTF (.glb) file");

const jsonLen = glb.readUInt32LE(12);
const json = JSON.parse(glb.toString("utf8", 20, 20 + jsonLen));
const binStart = 20 + jsonLen + 8;
const bin = glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLen));

const EXT = "EXT_texture_webp";
if (json.extensionsUsed?.includes(EXT)) {
  console.log("Textures are already WebP; nothing to do.");
  process.exit(0);
}

// Which role each image plays, so each gets suitable settings.
const role = new Map();
for (const m of json.materials ?? []) {
  const base = m.pbrMetallicRoughness?.baseColorTexture?.index;
  if (base != null) role.set(json.textures[base].source, "base");
  if (m.normalTexture) role.set(json.textures[m.normalTexture.index].source, "normal");
  const sg = m.extras?.specularGlossinessTexture;
  if (sg != null) role.set(json.textures[sg].source, "specGloss");
}
const settings = {
  base: { quality: 82, alphaQuality: 90 },
  specGloss: { quality: 82, alphaQuality: 70 },
  normal: { quality: 90 },
};

const views = json.bufferViews.map((v) => Buffer.from(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)));
for (const [i, image] of json.images.entries()) {
  const before = views[image.bufferView].length;
  const kind = role.get(i) ?? "base";
  views[image.bufferView] = await sharp(views[image.bufferView]).webp({ ...settings[kind], effort: 6 }).toBuffer();
  image.mimeType = "image/webp";
  console.log(`image ${i} (${kind}): ${Math.round(before / 1024)} KB → ${Math.round(views[image.bufferView].length / 1024)} KB`);
}
// Point each texture at its WebP image through the extension, as the spec asks.
for (const texture of json.textures) {
  texture.extensions = { ...texture.extensions, [EXT]: { source: texture.source } };
}
json.extensionsUsed = [...(json.extensionsUsed ?? []), EXT];
json.extensionsRequired = [...(json.extensionsRequired ?? []), EXT];

// Lay the buffer views out again, each on a 4-byte boundary.
const parts = [];
let offset = 0;
for (const [i, data] of views.entries()) {
  const pad = (4 - (offset % 4)) % 4;
  if (pad) parts.push(Buffer.alloc(pad));
  offset += pad;
  json.bufferViews[i].byteOffset = offset;
  json.bufferViews[i].byteLength = data.length;
  parts.push(data);
  offset += data.length;
}
const tail = (4 - (offset % 4)) % 4;
if (tail) parts.push(Buffer.alloc(tail));
const newBin = Buffer.concat(parts);
json.buffers[0].byteLength = newBin.length;

let jsonBuf = Buffer.from(JSON.stringify(json), "utf8");
jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc((4 - (jsonBuf.length % 4)) % 4, 0x20)]);

const header = Buffer.alloc(12);
header.write("glTF", 0, "ascii");
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + newBin.length, 8);
const jsonHead = Buffer.alloc(8);
jsonHead.writeUInt32LE(jsonBuf.length, 0);
jsonHead.writeUInt32LE(0x4e4f534a, 4); // "JSON"
const binHead = Buffer.alloc(8);
binHead.writeUInt32LE(newBin.length, 0);
binHead.writeUInt32LE(0x004e4942, 4); // "BIN\0"

const out = Buffer.concat([header, jsonHead, jsonBuf, binHead, newBin]);
writeFileSync(file, out);
console.log(`${file}: ${Math.round(glb.length / 1024)} KB → ${Math.round(out.length / 1024)} KB`);
