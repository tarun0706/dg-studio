import { ImageResponse } from "next/og";

// Home-screen icon for iPhone and iPad.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", background: "#121214", color: "#ecebe6", fontSize: 84, letterSpacing: -4 }}>
        DG
        <div style={{ width: 16, height: 16, borderRadius: 8, background: "#e8503f", marginLeft: 6, marginTop: 44 }} />
      </div>
    ),
    size,
  );
}
