import type { EmailProvider } from './email-provider.ts';
import { createResendProvider } from './providers/resend.ts';

export interface EmailProviderOptions {
  apiKey: string;
  fetcher?: typeof fetch;
  timeoutMs?: number;
}

/**
 * Provider-selection boundary for managed contact email.
 *
 * The rest of the Worker depends only on EmailProvider. To migrate away from
 * Resend, replace this factory's provider implementation and keep the generic
 * Worker configuration contract unchanged.
 */
export function createEmailProvider(options: EmailProviderOptions): EmailProvider {
  return createResendProvider(options);
}
