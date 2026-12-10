import { NextResponse } from "next/server";
import { services } from "@/lib/site";
import { inquiryEmail, type Inquiry } from "@/lib/email/inquiryEmail";
import { confirmationEmail } from "@/lib/email/confirmationEmail";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * POST /api/inquiry — validates the contact form, emails it to the studio and
 * sends the visitor a confirmation copy, through Gmail (SMTP + App Password).
 *
 * Environment (Vercel → Settings → Environment Variables, and .env.local):
 *   GMAIL_USER           the Gmail address that sends the mail
 *   GMAIL_APP_PASSWORD   16-character App Password (myaccount.google.com/apppasswords)
 *   CONTACT_TO_EMAIL     where inquiries land; defaults to GMAIL_USER
 * None of these live in the repo.
 */

let transporter: Transporter | null = null;
function mailer(user: string, pass: string) {
  transporter ??= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass: pass.replace(/\s+/g, "") }, // Google shows the password in groups of four
  });
  return transporter;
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

  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.trim();
  const to = process.env.CONTACT_TO_EMAIL?.trim() || user;
  if (!user || !pass || !to) {
    console.error("Inquiry not sent: GMAIL_USER or GMAIL_APP_PASSWORD is not set.");
    return NextResponse.json({ error: "The inquiry form isn't connected yet." }, { status: 503 });
  }

  const smtp = mailer(user, pass);
  const from = { name: "DG Studio", address: user };

  // 1) To the studio. Replying goes straight to the visitor.
  try {
    await smtp.sendMail({ from, to, replyTo: { name: q.name, address: q.email }, ...inquiryEmail(q) });
  } catch (e) {
    console.error("Gmail refused the studio email:", e);
    return NextResponse.json({ error: "Couldn't send right now." }, { status: 502 });
  }

  // 2) A confirmation copy to the visitor. Replies reach the studio. A failure here
  //    doesn't fail the inquiry — the studio already has it.
  let copySent = false;
  try {
    await smtp.sendMail({ from, to: q.email, replyTo: to, ...confirmationEmail(q) });
    copySent = true;
  } catch (e) {
    console.error("Gmail refused the confirmation email:", e);
  }
  return NextResponse.json({ ok: true, copySent });
}
