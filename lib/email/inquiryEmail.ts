/**
 * The email the studio receives for each inquiry, styled like the site:
 * near-black paper, warm off-white type, a serif headline, mono labels and the
 * red AF dot. Table layout + inline styles so it holds up in Gmail, Apple Mail
 * and Outlook; Georgia stands in where the site's serif can't load.
 */

export type Inquiry = {
  service: string;
  name: string;
  email: string;
  date: string; // yyyy-mm-dd or ""
  when?: string; // "Flexible", "This month", "In 1–3 months", or "date"
  vision: string;
  work: string; // a specific photograph, for print inquiries
};

export const C = {
  page: "#0b0b0c",
  card: "#141416",
  line: "#2a2a2e",
  fg: "#ecebe6",
  muted: "#8d8c87",
  accent: "#e8503f",
};
export const SERIF = "'Instrument Serif', Georgia, 'Times New Roman', serif";
export const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
export const MONO = "'SFMono-Regular', Menlo, Consolas, 'Courier New', monospace";

export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function prettyDate(iso: string, when?: string) {
  if (!iso) return when && when !== "date" ? when : "Flexible";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
}

export function row(label: string, value: string) {
  return `
  <tr>
    <td style="padding:16px 0;border-top:1px solid ${C.line};font-family:${MONO};font-size:10px;letter-spacing:2.4px;text-transform:uppercase;color:${C.muted};width:38%;vertical-align:top;">${label}</td>
    <td style="padding:16px 0;border-top:1px solid ${C.line};font-family:${SANS};font-size:15px;line-height:1.5;color:${C.fg};vertical-align:top;">${value}</td>
  </tr>`;
}

export function inquiryEmail(q: Inquiry, received = new Date()) {
  const first = q.name.trim().split(/\s+/)[0] || q.name;
  const subject = `New ${q.service} inquiry — ${q.name}`;
  const stamp = received.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  const replyHref = `mailto:${encodeURIComponent(q.email)}?subject=${encodeURIComponent(`Re: your ${q.service} inquiry — DG Studio`)}`;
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
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(first)} wants to talk about a ${esc(q.service.toLowerCase())}. ${esc(q.vision.trim().slice(0, 90))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page};">
  <tr>
    <td align="center" style="padding:40px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">

        <!-- Masthead -->
        <tr>
          <td style="padding:0 4px 28px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td style="font-family:${SERIF};font-size:26px;color:${C.fg};letter-spacing:-0.5px;">DG<span style="color:${C.accent};">.</span> <span style="font-family:${SANS};font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${C.muted};vertical-align:middle;">Studio</span></td>
                <td align="right" style="font-family:${MONO};font-size:10px;letter-spacing:2px;color:${C.muted};text-transform:uppercase;">${esc(stamp)} IST</td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Card -->
        <tr>
          <td style="background:${C.card};border:1px solid ${C.line};border-radius:24px;padding:40px 36px;">

            <p style="margin:0;font-family:${SANS};font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${C.muted};">
              <span style="display:inline-block;width:6px;height:6px;border-radius:6px;background:${C.accent};vertical-align:middle;margin-right:8px;"></span>New inquiry &middot; ${esc(q.service)}
            </p>

            <h1 style="margin:18px 0 0;font-family:${SERIF};font-weight:400;font-size:44px;line-height:1;color:${C.fg};letter-spacing:-0.5px;">
              ${esc(first)} wants to<br /><em style="color:${C.muted};">make something.</em>
            </h1>

            <!-- Viewfinder-framed vision -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:32px;">
              <tr>
                <td style="border-left:2px solid ${C.accent};padding:4px 0 4px 18px;font-family:${SERIF};font-size:20px;line-height:1.45;color:${C.fg};">
                  &ldquo;${vision}&rdquo;
                </td>
              </tr>
            </table>

            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:32px;">
              ${row("Name", esc(q.name))}
              ${row("Email", `<a href="mailto:${esc(q.email)}" style="color:${C.fg};text-decoration:underline;text-underline-offset:3px;">${esc(q.email)}</a>`)}
              ${row("Shoot", esc(q.service))}
              ${row("Preferred date", esc(prettyDate(q.date, q.when)))}
              ${q.work ? row("Photograph", `<span style="font-family:${SERIF};font-size:18px;">${esc(q.work)}</span>`) : ""}
              <tr><td colspan="2" style="border-top:1px solid ${C.line};font-size:0;line-height:0;">&nbsp;</td></tr>
            </table>

            <!-- CTA -->
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;">
              <tr>
                <td style="border-radius:999px;background:${C.fg};">
                  <a href="${replyHref}" style="display:inline-block;padding:15px 28px;font-family:${SANS};font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:${C.page};text-decoration:none;">Reply to ${esc(first)} &nbsp;&#8599;</a>
                </td>
              </tr>
            </table>
            <p style="margin:14px 0 0;font-family:${SANS};font-size:12px;color:${C.muted};">Or just hit reply &mdash; it goes straight to ${esc(q.email)}.</p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="padding:24px 4px 0;font-family:${MONO};font-size:10px;letter-spacing:2px;text-transform:uppercase;color:${C.muted};">
            Sent from the inquiry form &middot; DG Studio &middot; Surat
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  const text = [
    `New ${q.service} inquiry`,
    "",
    `Name: ${q.name}`,
    `Email: ${q.email}`,
    `Preferred date: ${prettyDate(q.date, q.when)}`,
    q.work ? `Photograph: ${q.work}` : "",
    "",
    q.vision.trim(),
    "",
    `Received ${stamp} IST — reply to this email to answer ${first}.`,
  ]
    .filter((l, i, a) => l !== "" || a[i - 1] !== "")
    .join("\n");

  return { subject, html, text };
}
