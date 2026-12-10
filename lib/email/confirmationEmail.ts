/**
 * The "we've got it" email sent back to whoever submits the inquiry form.
 * Same paper as the studio email, framed like the form: a viewfinder HUD line,
 * a serif thank-you, their own words quoted back, and what happens next.
 */

import { C, MONO, SANS, SERIF, esc, prettyDate, row, type Inquiry } from "./inquiryEmail";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://dg-studio-peach.vercel.app";
const INSTAGRAM = "https://www.instagram.com/d_captures12";

const steps = [
  ["01", "A personal reply", "Within 48 hours, from Dharmesh himself — not a template."],
  ["02", "A short call", "Ten minutes to hear about the day, the people and the light you love."],
  ["03", "Dates and a plan", "A clear quote, the timeline, and the frames we'll go after."],
];

export function confirmationEmail(q: Inquiry) {
  const first = q.name.trim().split(/\s+/)[0] || q.name;
  const subject = `Your ${q.service.toLowerCase()} inquiry is in — DG Studio`;
  const vision = esc(q.vision.trim()).replace(/\n/g, "<br />");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark light" />
<meta name="supported-color-schemes" content="dark light" />
<title>${esc(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Thank you, ${esc(first)} — your inquiry reached DG Studio. A personal reply is on its way within 48 hours.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page};">
  <tr>
    <td align="center" style="padding:40px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">

        <!-- Masthead -->
        <tr>
          <td style="padding:0 4px 28px;font-family:${SERIF};font-size:26px;color:${C.fg};letter-spacing:-0.5px;">DG<span style="color:${C.accent};">.</span> <span style="font-family:${SANS};font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${C.muted};vertical-align:middle;">Studio</span></td>
        </tr>

        <!-- Card -->
        <tr>
          <td style="background:${C.card};border:1px solid ${C.line};border-radius:24px;padding:40px 36px;">

            <!-- Viewfinder HUD -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td style="font-family:${MONO};font-size:10px;letter-spacing:2.4px;text-transform:uppercase;color:${C.muted};">
                  <span style="display:inline-block;width:7px;height:7px;border-radius:7px;background:${C.accent};vertical-align:middle;margin-right:6px;"></span><span style="color:${C.accent};">Rec</span>&nbsp; Inquiry received
                </td>
                <td align="right" style="font-family:${MONO};font-size:10px;letter-spacing:2.4px;text-transform:uppercase;color:${C.muted};">Frame <span style="color:${C.fg};">4</span> / 4</td>
              </tr>
            </table>

            <h1 style="margin:26px 0 0;font-family:${SERIF};font-weight:400;font-size:46px;line-height:1;color:${C.fg};letter-spacing:-0.5px;">
              Thank you, ${esc(first)}.<br /><em style="color:${C.muted};">Your inquiry is in.</em>
            </h1>
            <p style="margin:20px 0 0;font-family:${SANS};font-size:15px;line-height:1.65;color:${C.muted};">
              It landed safely with DG Studio. Here&rsquo;s a copy of what you sent, so you have it to hand.
            </p>

            <!-- Their words -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;">
              <tr>
                <td style="border-left:2px solid ${C.accent};padding:4px 0 4px 18px;font-family:${SERIF};font-size:19px;line-height:1.45;color:${C.fg};">&ldquo;${vision}&rdquo;</td>
              </tr>
            </table>

            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;">
              ${row("Mode", esc(q.service))}
              ${row("Date", esc(prettyDate(q.date, q.when)))}
              ${q.work ? row("Photograph", `<span style="font-family:${SERIF};font-size:18px;">${esc(q.work)}</span>`) : ""}
              <tr><td colspan="2" style="border-top:1px solid ${C.line};font-size:0;line-height:0;">&nbsp;</td></tr>
            </table>

            <!-- What happens next -->
            <p style="margin:34px 0 4px;font-family:${MONO};font-size:10px;letter-spacing:2.4px;text-transform:uppercase;color:${C.muted};">What happens next</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              ${steps
                .map(
                  ([n, title, body]) => `
              <tr>
                <td style="padding:14px 16px 14px 0;width:34px;vertical-align:top;font-family:${MONO};font-size:11px;color:${C.accent};">${n}</td>
                <td style="padding:14px 0;vertical-align:top;">
                  <div style="font-family:${SERIF};font-size:20px;line-height:1.2;color:${C.fg};">${title}</div>
                  <div style="margin-top:4px;font-family:${SANS};font-size:13px;line-height:1.55;color:${C.muted};">${body}</div>
                </td>
              </tr>`,
                )
                .join("")}
            </table>

            <!-- CTA -->
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:30px;">
              <tr>
                <td style="border-radius:999px;background:${C.fg};">
                  <a href="${SITE_URL}" style="display:inline-block;padding:15px 28px;font-family:${SANS};font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:${C.page};text-decoration:none;">See the work &nbsp;&#8599;</a>
                </td>
                <td style="padding-left:18px;font-family:${SANS};font-size:12px;">
                  <a href="${INSTAGRAM}" style="color:${C.fg};text-decoration:underline;text-underline-offset:3px;">@d_captures12</a>
                </td>
              </tr>
            </table>

            <!-- Signature -->
            <p style="margin:36px 0 0;font-family:${SERIF};font-size:22px;color:${C.fg};"><em>Dharmesh Gudala</em></p>
            <p style="margin:4px 0 0;font-family:${MONO};font-size:10px;letter-spacing:2.4px;text-transform:uppercase;color:${C.muted};">DG Studio &middot; Surat, Gujarat</p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="padding:24px 4px 0;font-family:${SANS};font-size:11px;line-height:1.6;color:${C.muted};">
            You&rsquo;re getting this because you sent an inquiry on the DG Studio website. Need to add something? Just reply to this email.
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  const text = [
    `Thank you, ${first}. Your inquiry is in.`,
    "",
    "Here's a copy of what you sent:",
    `Mode: ${q.service}`,
    `Date: ${prettyDate(q.date, q.when)}`,
    q.work ? `Photograph: ${q.work}` : "",
    "",
    `"${q.vision.trim()}"`,
    "",
    "What happens next",
    ...steps.map(([n, t, b]) => `${n}  ${t} — ${b}`),
    "",
    `See the work: ${SITE_URL}`,
    `Instagram: ${INSTAGRAM}`,
    "",
    "Dharmesh Gudala",
    "DG Studio · Surat, Gujarat",
  ]
    .filter((l, i, a) => l !== "" || a[i - 1] !== "")
    .join("\n");

  return { subject, html, text };
}
