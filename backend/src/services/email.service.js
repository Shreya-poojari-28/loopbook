import { getEnv } from '../config/env.js';

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';
const TIMEOUT_MS = 10_000;

/** False when BREVO_API_KEY and EMAIL_FROM aren't set, so no email can be sent. */
export const canSendEmail = () => Boolean(getEnv().BREVO_API_KEY);

/**
 * Sends one email through Brevo's HTTP API (Render's free plan blocks SMTP).
 * Throws if Brevo refuses it or doesn't answer in time.
 */
export async function sendEmail({ to, subject, text, html }) {
  const { BREVO_API_KEY, EMAIL_FROM } = getEnv();
  const res = await fetch(BREVO_URL, {
    method: 'POST',
    headers: {
      'api-key': BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'Loopbook', email: EMAIL_FROM },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const { code, message } = await res.json().catch(() => ({}));
    throw new Error(`Brevo answered ${res.status} ${code ?? ''} ${message ?? ''}`.trim());
  }
}
