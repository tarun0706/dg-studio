// Prepares a Sketchfab-exported camera .glb for three.js.
//
// The Canon EOS 5D Mark IV model uses the legacy KHR_materials_pbrSpecularGlossiness
// extension, which three.js no longer loads ("required" extension → load error).
// This script rewrites only the glTF JSON chunk:
//   - drops the extension from extensionsUsed / extensionsRequired
//   - maps the diffuse texture to a standard metal-rough baseColorTexture
//   - keeps the specular-glossiness texture index in material.extras, so the
//     app can rebuild roughness / metalness from it in a shader (see DslrScene).
// The binary chunk (geometry + textures) is copied byte for byte.
//
// Usage: node scripts/prepare-camera-model.mjs <input.glb> [public/models/dslr.glb]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const [input, output = "public/models/dslr.glb"] = process.argv.slice(2);
if (!input) {
  console.error("Usage: node scripts/prepare-camera-model.mjs <input.glb> [output.glb]");
  process.exit(1);
}

const EXT = "KHR_materials_pbrSpecularGlossiness";
const buf = readFileSync(input);
if (buf.toString("utf8", 0, 4) !== "glTF") throw new Error("Not a binary glTF (.glb) file");

const jsonLen = buf.readUInt32LE(12);
const json = JSON.parse(buf.toString("utf8", 20, 20 + jsonLen));
const rest = buf.subarray(20 + jsonLen); // BIN chunk header + data, untouched

let converted = 0;
for (const material of json.materials ?? []) {
  const sg = material.extensions?.[EXT];
  if (!sg) continue;
  material.pbrMetallicRoughness = {
    baseColorFactor: sg.diffuseFactor ?? [1, 1, 1, 1],
    ...(sg.diffuseTexture ? { baseColorTexture: sg.diffuseTexture } : {}),
    metallicFactor: 1,
    roughnessFactor: 1,
  };
  material.extras = {
    ...material.extras,
    specularGlossinessTexture: sg.specularGlossinessTexture?.index ?? null,
    glossinessFactor: sg.glossinessFactor ?? 1,
  };
  delete material.extensions[EXT];
  if (Object.keys(material.extensions).length === 0) delete material.extensions;
  converted++;
}

for (const key of ["extensionsUsed", "extensionsRequired"]) {
  if (!json[key]) continue;
  json[key] = json[key].filter((e) => e !== EXT);
  if (json[key].length === 0) delete json[key];
}

// Re-pack: JSON chunk padded with spaces to a 4-byte boundary.
let jsonBuf = Buffer.from(JSON.stringify(json), "utf8");
const pad = (4 - (jsonBuf.length % 4)) % 4;
jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(pad, 0x20)]);

const header = Buffer.alloc(20);
header.write("glTF", 0, "ascii");
header.writeUInt32LE(2, 4);
header.writeUInt32LE(20 + jsonBuf.length + rest.length, 8);
header.writeUInt32LE(jsonBuf.length, 12);
header.writeUInt32LE(0x4e4f534a, 16); // "JSON"

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, Buffer.concat([header, jsonBuf, rest]));
console.log(`Converted ${converted} material(s) → ${output}`);
