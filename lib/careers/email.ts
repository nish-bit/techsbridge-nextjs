// Confirmation email sent to an applicant after they apply.
// Uses Resend's HTTP API (https://resend.com/docs/api-reference/emails/send-email),
// so no extra package is needed. Set RESEND_API_KEY and CAREERS_FROM_EMAIL;
// without them, no email is sent and the application is still saved.

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const EMAIL_TIMEOUT_MS = 10_000;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type ConfirmationEmail = {
  to: string;
  fullName: string;
  positionTitle: string;
};

export function buildConfirmationEmail({ fullName, positionTitle }: ConfirmationEmail) {
  const firstName = fullName.split(" ")[0] || fullName;
  const subject = `We received your application for ${positionTitle}`;
  const text = [
    `Hi ${firstName},`,
    "",
    `Thanks for applying for the ${positionTitle} internship at TechsBridge. We've received your application and resume.`,
    "",
    "Our team reviews every application. If your profile is a good fit, we'll email you about the next step, usually a short call or a small task.",
    "",
    "You don't need to reply to this email.",
    "",
    "TechsBridge",
    "https://techsbridge.in/careers",
  ].join("\n");
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f5f7fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px">
<tr><td>
<p style="margin:0 0 8px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#2563eb;font-weight:bold">TechsBridge Careers</p>
<h1 style="margin:0 0 20px;font-size:22px">Application received</h1>
<p style="margin:0 0 14px;font-size:15px;line-height:1.6">Hi ${escapeHtml(firstName)},</p>
<p style="margin:0 0 14px;font-size:15px;line-height:1.6">Thanks for applying for the <strong>${escapeHtml(positionTitle)}</strong> internship at TechsBridge. We've received your application and resume.</p>
<p style="margin:0 0 14px;font-size:15px;line-height:1.6">Our team reviews every application. If your profile is a good fit, we'll email you about the next step, usually a short call or a small task.</p>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6">You don't need to reply to this email.</p>
<p style="margin:0;font-size:14px;color:#475569">TechsBridge &middot; <a href="https://techsbridge.in/careers" style="color:#2563eb">techsbridge.in/careers</a></p>
</td></tr></table></body></html>`;
  return { subject, text, html };
}

export async function sendConfirmationEmail(email: ConfirmationEmail): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CAREERS_FROM_EMAIL;
  if (!apiKey || !from) {
    console.warn("[careers] RESEND_API_KEY or CAREERS_FROM_EMAIL is not set; skipping confirmation email");
    return false;
  }
  const { subject, text, html } = buildConfirmationEmail(email);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);
  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [email.to],
        subject,
        text,
        html,
        reply_to: process.env.CAREERS_REPLY_TO || undefined,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.error("[careers] confirmation email failed with status", res.status);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[careers] confirmation email error", err instanceof Error ? err.name : "unknown");
    return false;
  } finally {
    clearTimeout(timer);
  }
}
