import 'server-only';
import nodemailer, { type Transporter } from 'nodemailer';

// The app sends its own emails over SMTP (Gmail by default) instead of
// Supabase's mailer, so Supabase's email rate limit never applies.
// Settings come from .env.local (see .env.example).

let transporter: Transporter | undefined;

function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) throw new Error('SMTP settings are missing (see .env.example).');
  const port = Number(SMTP_PORT || 465);
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465, // 465 = TLS from the start; 587 = STARTTLS
    auth: { user: SMTP_USER, pass: SMTP_PASS.replace(/\s+/g, '') }, // Google shows app passwords with spaces
    pool: true, // reuse one connection for several emails
  });
  return transporter;
}

export interface Mail { to: string; subject: string; html: string; text: string }

export async function sendMail(mail: Mail) {
  const from = process.env.MAIL_FROM || `ResearchConnect <${process.env.SMTP_USER}>`;
  await getTransporter().sendMail({ from, ...mail });
}

// ---- simple per-address cooldown -------------------------------------------
// Stops one address being sent repeated emails (resend / reset buttons).
// Kept in memory, so it resets when the server restarts: enough for this app.
const lastSent = ((globalThis as { __mailCooldown?: Map<string, number> }).__mailCooldown ??= new Map());

/** True if an email of this kind went to this address in the last `seconds`. */
export function coolingDown(kind: string, email: string, seconds = 60) {
  const key = `${kind}:${email.toLowerCase()}`;
  const now = Date.now();
  if (now - (lastSent.get(key) ?? 0) < seconds * 1000) return true;
  lastSent.set(key, now);
  return false;
}
