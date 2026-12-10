import { inquiryEmail } from "@/lib/email/inquiryEmail";
import { confirmationEmail } from "@/lib/email/confirmationEmail";

/**
 * Development only: GET /api/inquiry/preview renders the studio email with sample data;
 * add ?for=visitor for the confirmation the visitor receives.
 */
export function GET(req: Request) {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  const sample = {
    service: "Wedding",
    name: "Priya Sharma",
    email: "priya@example.com",
    date: "2027-02-14",
    vision:
      "A three-day wedding in Udaipur in February. We'd love candid, unposed frames — the haldi chaos, the quiet moments before the pheras, family laughing.\nNothing too staged.",
    when: "date",
    work: "",
  };
  const forVisitor = new URL(req.url).searchParams.get("for") === "visitor";
  const { html } = forVisitor ? confirmationEmail(sample) : inquiryEmail(sample);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
