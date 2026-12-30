// Contact form -> Resend (REST API, no SDK). The rules of the fields are in lib/contact.ts, the same ones the form uses.
// Env (Vercel > Settings > Environment Variables):
//   RESEND_API_KEY  re_... key from resend.com/api-keys (Sending access is enough)
//   CONTACT_TO      recipient(s), comma separated
//   CONTACT_FROM    sender on a domain verified in Resend, e.g. "Connected Conversions <website@connected.group>"
//                   (until the domain is verified, "onboarding@resend.dev" only delivers to the Resend account owner)
//   NEXT_PUBLIC_CONTACT_EMAIL  address shown in the error toast (fallback: connect@connected.group)
import { createHash } from "node:crypto";
import { FIELDS, MAX, problem } from "@/lib/contact";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
// Any value from the client -> trimmed string, capped. Non-strings (objects/arrays) become "".
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const oneLine = (s: string) => s.replace(/[\r\n\t]+/g, " ");

// Best-effort per-instance rate limit: 5 sends / 10 min per IP (serverless instances don't share it; the honeypot does most of the work).
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 5;
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  if (str(body.website, 200)) return Response.json({ ok: true }); // honeypot: pretend success

  const f = {
    name: oneLine(str(body.name, MAX.name)),
    email: oneLine(str(body.email, MAX.email)),
    phone: oneLine(str(body.phone, MAX.phone)),
    company: oneLine(str(body.company, MAX.company)),
    interest: oneLine(str(body.interest, MAX.interest)),
    message: str(body.message, MAX.message),
    lang: body.lang === "ar" ? "ar" : "en",
  };
  const wrong = Object.fromEntries(FIELDS.map((name) => [name, problem(name, f[name])]).filter(([, p]) => p));
  if (Object.keys(wrong).length) return Response.json({ ok: false, error: "invalid", fields: wrong }, { status: 422 });

  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });

  const key = process.env.RESEND_API_KEY;
  const to = (process.env.CONTACT_TO || "").split(",").map((s) => s.trim()).filter(Boolean);
  const from = process.env.CONTACT_FROM || "Connected Conversions <onboarding@resend.dev>";
  if (!key || !to.length) {
    console.error("[contact] not configured: set RESEND_API_KEY and CONTACT_TO");
    return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  const rows: Array<[string, string]> = [
    ["Name", f.name],
    ["Email", f.email],
    ["Phone", f.phone],
    ["Company", f.company],
    ["Interested in", f.interest],
    ["Message", f.message],
    ["Site language", f.lang === "ar" ? "Arabic" : "English"],
  ];
  const filled = rows.filter(([, v]) => v);
  const html = `<!doctype html><html><body style="margin:0;background:#f4eeee;font-family:Arial,Helvetica,sans-serif;color:#2a1114">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border-top:4px solid #491017">
<tr><td style="padding:24px 28px 8px;font-size:18px;font-weight:bold">New message from the Connected Conversions website</td></tr>
${filled
  .map(
    ([k, v]) =>
      `<tr><td style="padding:10px 28px;border-bottom:1px solid #eee"><div style="font-size:12px;color:#8a4a52;text-transform:uppercase;letter-spacing:.04em">${k}</div><div style="font-size:15px;line-height:1.5;margin-top:4px" dir="auto">${esc(v).replace(/\n/g, "<br>")}</div></td></tr>`
  )
  .join("")}
<tr><td style="padding:16px 28px 24px;font-size:12px;color:#888">Reply to this email to answer ${esc(f.name)} directly.</td></tr>
</table></td></tr></table></body></html>`;
  const text = filled.map(([k, v]) => `${k}: ${v}`).join("\n") + "\n";

  const mail = JSON.stringify({
    from,
    to,
    reply_to: f.email,
    subject: `Website inquiry: ${f.name}${f.company ? ` (${f.company})` : ""}`,
    html,
    text,
    tags: [{ name: "source", value: "contact_form" }],
  });

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      // the same message again within 24 hours (a second try after a lost answer) is not sent twice
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": createHash("sha256").update(mail).digest("hex") },
      body: mail,
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) {
      console.error("[contact] resend error", r.status, (await r.text()).slice(0, 500));
      return Response.json({ ok: false, error: "send_failed" }, { status: 502 });
    }
  } catch (e) {
    console.error("[contact] resend unreachable", e);
    return Response.json({ ok: false, error: "send_failed" }, { status: 502 });
  }
  return Response.json({ ok: true });
}

export function GET() {
  return Response.json({ ok: false, error: "method_not_allowed" }, { status: 405, headers: { Allow: "POST" } });
}
