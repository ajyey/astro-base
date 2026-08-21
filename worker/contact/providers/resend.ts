import type { EmailMessage, EmailProvider } from '../email-provider.ts';

const RESEND_EMAILS_URL = 'https://api.resend.com/emails';

export interface ResendProviderOptions {
  apiKey: string;
  fetcher?: typeof fetch;
  timeoutMs?: number;
}

export function buildResendRequest(apiKey: string, message: EmailMessage): Request {
  return new Request(RESEND_EMAILS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': 'agency-contact-form/1.0',
    },
    body: JSON.stringify({
      from: message.from,
      to: message.to,
      reply_to: message.replyTo,
      subject: message.subject,
      text: message.text,
      html: message.html,
    }),
  });
}

export function createResendProvider({
  apiKey,
  fetcher = fetch,
  timeoutMs = 5000,
}: ResendProviderOptions): EmailProvider {
  return {
    async send(message) {
      try {
        const request = buildResendRequest(apiKey, message);
        const response = await fetcher(new Request(request, { signal: AbortSignal.timeout(timeoutMs) }));
        const payload = await response.json().catch(() => ({})) as { id?: string; message?: string };
        if (!response.ok) {
          return { ok: false, message: payload.message ?? `Email provider returned HTTP ${response.status}.` };
        }
        return { ok: true, id: payload.id };
      } catch {
        return { ok: false, message: 'Email provider request failed.' };
      }
    },
  };
}
