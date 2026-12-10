import { NextResponse } from "next/server";
import { services } from "@/lib/site";
import { inquiryEmail, type Inquiry } from "@/lib/email/inquiryEmail";
import { confirmationEmail } from "@/lib/email/confirmationEmail";

/**
 * POST /api/inquiry — validates the contact form and emails it to the studio
 * through Resend's HTTP API (no SDK needed).
 *
 * Environment (Vercel → Settings → Environment Variables, and .env.local):
 *   RESEND_API_KEY   key from resend.com
 *   INQUIRY_TO       where inquiries land (kept out of the repo on purpose)
 *   INQUIRY_FROM     optional; a sender on a domain verified in Resend, e.g.
 *                    "DG Studio <hello@yourdomain.com>". Until it is set, mail goes
 *                    out from Resend's test sender, which can only deliver to the
 *                    Resend account's own address — so the visitor's confirmation
 *                    copy is only sent once INQUIRY_FROM is set.
 */

async function send(key: string, payload: Record<string, unknown>) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) console.error("Resend rejected an email:", res.status, await res.text().catch(() => ""));
  return res.ok;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LIMITS = { name: 120, email: 200, vision: 4000, work: 200 };

// Light abuse guard: a few inquiries per address per 10 minutes, per server instance.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 4;
const hits = new Map<string, number[]>();

function tooMany(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: real visitors never see or fill this field.
  if (typeof body.company === "string" && body.company.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (tooMany(ip)) {
    return NextResponse.json({ error: "Too many inquiries from here. Try again in a few minutes." }, { status: 429 });
  }

  const q: Inquiry = {
    service: str(body.service, 40),
    name: str(body.name, LIMITS.name),
    email: str(body.email, LIMITS.email),
    date: str(body.date, 10),
    when: str(body.when, 20),
    vision: str(body.vision, LIMITS.vision),
    work: str(body.work, LIMITS.work),
  };
  if (
    !(services as readonly string[]).includes(q.service) ||
    q.name.length < 2 ||
    !EMAIL.test(q.email) ||
    q.vision.length < 20 ||
    (q.date && !/^\d{4}-\d{2}-\d{2}$/.test(q.date))
  ) {
    return NextResponse.json({ error: "Some details are missing or invalid." }, { status: 422 });
  }

  const key = process.env.RESEND_API_KEY;
  const to = process.env.INQUIRY_TO;
  if (!key || !to) {
    console.error("Inquiry not sent: RESEND_API_KEY or INQUIRY_TO is not set.");
    return NextResponse.json({ error: "The inquiry form isn't connected yet." }, { status: 503 });
  }

  const verifiedFrom = process.env.INQUIRY_FROM;
  const from = verifiedFrom || "DG Studio <onboarding@resend.dev>";
  const studio = to.split(",").map((a) => a.trim());

  // 1) To the studio. Replying goes straight to the visitor.
  const studioMail = inquiryEmail(q);
  const delivered = await send(key, { from, to: studio, reply_to: q.email, ...studioMail });
  if (!delivered) return NextResponse.json({ error: "Couldn't send right now." }, { status: 502 });

  // 2) A confirmation copy to the visitor (needs a verified sender domain). Replies reach the studio.
  let copySent = false;
  if (verifiedFrom) {
    copySent = await send(key, { from, to: [q.email], reply_to: studio, ...confirmationEmail(q) });
  }
  return NextResponse.json({ ok: true, copySent });
}
