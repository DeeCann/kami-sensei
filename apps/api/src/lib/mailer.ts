import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../env.js";

export interface ContactEmailInput {
  name: string;
  email: string;
  message: string;
  requestId?: string | null;
  ip?: string;
}

export interface ContactEmailResult {
  sent: boolean;
  messageId?: string;
  reason?: "smtp_not_configured";
}

function sanitizeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (cachedTransporter) return cachedTransporter;

  const secure =
    env.SMTP_SECURE !== undefined
      ? env.SMTP_SECURE.toLowerCase() === "true"
      : env.SMTP_PORT === 465;

  cachedTransporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  return cachedTransporter;
}

export async function sendContactEmail(
  input: ContactEmailInput,
): Promise<ContactEmailResult> {
  const safeName = sanitizeHeader(input.name);
  const safeEmail = sanitizeHeader(input.email);
  const cleanMessage = input.message.trim();

  if (!isSmtpConfigured()) {
    console.warn(
      `[contact-mailer] SMTP not configured (SMTP_HOST/SMTP_USER/SMTP_PASS missing). ` +
        `Message from ${safeName} <${safeEmail}> intended for ${env.CONTACT_TO_EMAIL} was not emailed.`,
    );
    return { sent: false, reason: "smtp_not_configured" };
  }

  const fromAddress = env.SMTP_FROM || `Kami Sensei <${env.SMTP_USER || env.CONTACT_TO_EMAIL}>`;
  const subject = `Kami Sensei Contact: ${safeName}`;
  const timestamp = new Date().toISOString();

  const textBody = [
    "New message from the Kami Sensei contact form",
    "----------------------------------------------",
    `Name: ${safeName}`,
    `Email: ${safeEmail}`,
    input.requestId ? `Reference ID: ${input.requestId}` : null,
    `Sent at: ${timestamp}`,
    "",
    "Message:",
    cleanMessage,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const htmlMessage = escapeHtml(cleanMessage).replace(/\r?\n/g, "<br />");
  const htmlBody = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f6f1e9;color:#3a2e26;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #d9ccb8;padding:28px 32px;">
      <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#7b8265;">
        Kami Sensei · Contact Form
      </p>
      <h1 style="margin:0 0 20px;font-size:22px;font-weight:500;color:#3a2e26;">
        New inquiry from ${escapeHtml(safeName)}
      </h1>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;">
        <tr>
          <td style="padding:6px 0;color:#7b8265;width:110px;">Name</td>
          <td style="padding:6px 0;color:#3a2e26;"><strong>${escapeHtml(safeName)}</strong></td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#7b8265;">Email</td>
          <td style="padding:6px 0;"><a href="mailto:${escapeHtml(safeEmail)}" style="color:#a67c52;">${escapeHtml(safeEmail)}</a></td>
        </tr>
        ${
          input.requestId
            ? `<tr>
          <td style="padding:6px 0;color:#7b8265;">Reference</td>
          <td style="padding:6px 0;color:#3a2e26;">${escapeHtml(input.requestId)}</td>
        </tr>`
            : ""
        }
      </table>
      <div style="padding:18px 20px;background:#f6f1e9;border-left:3px solid #7b8265;font-size:15px;line-height:1.65;color:#3a2e26;">
        ${htmlMessage}
      </div>
      <p style="margin:20px 0 0;font-size:12px;color:#7b8265;">
        Reply directly to this email to answer ${escapeHtml(safeName)} (${escapeHtml(safeEmail)}).
      </p>
    </div>
  </body>
</html>`;

  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from: fromAddress,
    to: env.CONTACT_TO_EMAIL,
    replyTo: { name: safeName, address: safeEmail },
    subject,
    text: textBody,
    html: htmlBody,
  });

  return { sent: true, messageId: info.messageId };
}
