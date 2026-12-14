import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { site } from "@/lib/site";

// The card shown when the site is shared on WhatsApp, Instagram, X, LinkedIn or Google.
export const alt = "DG Studio — wedding and portrait photographer in Surat";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

const PHOTOS = ["wedding-01", "photo-01", "wedding-03"];

/** Satori can't read WebP, so each photo is cropped to its slot and handed over as JPEG. */
async function slot(name: string, width: number, height: number) {
  const file = await readFile(path.join(process.cwd(), "public/gallery", `${name}.webp`));
  const jpg = await sharp(file).resize(width, height, { fit: "cover", position: "attention" }).jpeg({ quality: 82 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString("base64")}`;
}

export default async function OpenGraphImage() {
  const [a, b, c] = await Promise.all([slot(PHOTOS[0], 200, 630), slot(PHOTOS[1], 200, 630), slot(PHOTOS[2], 200, 630)]);
  const ink = "#ecebe6";
  const muted = "#8d8b85";
  const card = new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#121214", color: ink }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 300, padding: "56px 0 56px 64px", flexGrow: 1 }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 22, letterSpacing: 6, color: muted }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, background: "#e8503f", marginRight: 14 }} />
            PHOTOGRAPHER · SURAT
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 96, letterSpacing: -3, lineHeight: 1 }}>
              DG<span style={{ color: "#e8503f" }}>.</span>
            </div>
            <div style={{ fontSize: 40, marginTop: 18, lineHeight: 1.2, color: ink }}>Wedding & portrait photography</div>
          </div>
          <div style={{ fontSize: 22, color: muted }}>{site.artist}</div>
        </div>
        {[a, b, c].map((src) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src.slice(-24)} src={src} width={200} height={630} style={{ objectFit: "cover", marginLeft: 6 }} alt="" />
        ))}
      </div>
    ),
    size,
  );
  // ImageResponse makes a ~1 MB PNG; WhatsApp skips previews that heavy, so send a JPEG.
  const jpeg = await sharp(Buffer.from(await card.arrayBuffer())).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" } });
}
