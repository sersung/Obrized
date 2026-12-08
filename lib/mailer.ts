export const smtpConfigured = () => !!(process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS);

export function appUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Envia e-mail transacional. Sem SMTP: em dev imprime o link no console; em produção apenas falha silenciosamente. */
export async function sendMail(to: string, subject: string, html: string, devLink?: string): Promise<boolean> {
  if (!smtpConfigured()) {
    if (process.env.NODE_ENV !== "production" && devLink) console.log(`[mail:dev] ${subject} -> ${to}\n  ${devLink}`);
    return false;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const nodemailer = require("nodemailer");
    const t = nodemailer.createTransport({
      host: process.env.EMAIL_HOST, port: Number(process.env.EMAIL_PORT ?? 587),
      secure: process.env.EMAIL_PORT === "465", auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });
    await t.sendMail({ from: `"BuildrAI" <${process.env.EMAIL_FROM ?? process.env.EMAIL_USER}>`, to, subject, html });
    return true;
  } catch (e) { console.error("sendMail failed", e); return false; }
}

export function actionEmail(title: string, body: string, cta: string, url: string) {
  return `<div style="font-family:-apple-system,Segoe UI,sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e2e8f0;border-radius:16px">
<h2 style="margin:0 0 12px;color:#0f172a">${title}</h2><p style="color:#475569;line-height:1.6">${body}</p>
<p><a href="${url}" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 24px;border-radius:10px;font-weight:700;text-decoration:none">${cta}</a></p>
<p style="color:#94a3b8;font-size:12px">Se você não solicitou isso, ignore este e-mail. / If you didn't request this, ignore this email.</p></div>`;
}
