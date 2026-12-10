import { inquiryEmail } from "@/lib/email/inquiryEmail";

/** Development only: GET /api/inquiry/preview renders the inquiry email with sample data. */
export function GET() {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  const { html } = inquiryEmail({
    service: "Wedding",
    name: "Priya Sharma",
    email: "priya@example.com",
    date: "2027-02-14",
    vision:
      "A three-day wedding in Udaipur in February. We'd love candid, unposed frames — the haldi chaos, the quiet moments before the pheras, family laughing.\nNothing too staged.",
    work: "",
  });
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
