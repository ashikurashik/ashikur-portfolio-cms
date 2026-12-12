// Server-only contact-message email notification (v6).
//
// Fail-safe by design: sendContactNotification() never throws to the
// caller. If no provider is configured it is a no-op; if sending fails
// it logs server-side (without any secret) and returns false, so the
// contact submission itself still succeeds.
//
// Providers — whichever env vars are set, Resend first, then SMTP:
//   Resend: RESEND_API_KEY, RESEND_FROM (default onboarding@resend.dev)
//   SMTP:   SMTP_HOST (default smtp.gmail.com), SMTP_PORT (default 465),
//           SMTP_USER, SMTP_PASS (a Gmail APP PASSWORD, never the real
//           Gmail password)
// Recipient: CONTACT_NOTIFY_EMAIL (default ashik.rpir1@gmail.com)
// No key/password is hardcoded or logged.
import nodemailer from "nodemailer";

export interface ContactNotification {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  createdAt: string;
}

function env(name: string): string {
  return (process.env[name] || "").trim();
}

export async function sendContactNotification(
  msg: ContactNotification,
): Promise<boolean> {
  const to = env("CONTACT_NOTIFY_EMAIL") || "ashik.rpir1@gmail.com";
  const subject = `New portfolio message: ${msg.subject || msg.name}`;
  const text = [
    `Name: ${msg.name}`,
    `Email: ${msg.email}`,
    `Phone: ${msg.phone || "-"}`,
    `Subject: ${msg.subject || "-"}`,
    `Date: ${msg.createdAt}`,
    "",
    msg.message,
  ].join("\n");

  // --- Resend (REST API via fetch) ---
  const resendKey = env("RESEND_API_KEY");
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env("RESEND_FROM") || "onboarding@resend.dev",
          to: [to],
          reply_to: msg.email,
          subject,
          text,
        }),
      });
      if (!res.ok) {
        // Status only — never log the key or the full provider payload.
        console.error(`[contact] Resend notification failed: HTTP ${res.status}`);
        return false;
      }
      return true;
    } catch (err) {
      console.error(
        `[contact] Resend notification failed: ${err instanceof Error ? err.message : "unknown error"}`,
      );
      return false;
    }
  }

  // --- SMTP (Gmail or other) via nodemailer ---
  const smtpUser = env("SMTP_USER");
  const smtpPass = env("SMTP_PASS");
  if (smtpUser && smtpPass) {
    try {
      const host = env("SMTP_HOST") || "smtp.gmail.com";
      const port = Number(env("SMTP_PORT") || "465") || 465;
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: smtpUser,
        to,
        replyTo: msg.email,
        subject,
        text,
      });
      return true;
    } catch (err) {
      console.error(
        `[contact] SMTP notification failed: ${err instanceof Error ? err.message : "unknown error"}`,
      );
      return false;
    }
  }

  // No provider configured: message is still saved, just no email.
  return false;
}
