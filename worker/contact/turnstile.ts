const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

interface TurnstileResponse {
  success?: boolean;
  hostname?: string;
  action?: string;
  'error-codes'?: string[];
}

export interface VerifyTurnstileOptions {
  token: string;
  secret: string;
  remoteIp?: string;
  expectedHostnames?: string[];
  expectedAction?: string;
  timeoutMs?: number;
  fetcher?: typeof fetch;
}

export type TurnstileResult =
  | { ok: true }
  | { ok: false; errorCodes: string[] };

export async function verifyTurnstile({
  token,
  secret,
  remoteIp,
  expectedHostnames = [],
  expectedAction,
  timeoutMs = 5000,
  fetcher = fetch,
}: VerifyTurnstileOptions): Promise<TurnstileResult> {
  const payload: Record<string, string> = { secret, response: token };
  if (remoteIp) payload.remoteip = remoteIp;

  try {
    const response = await fetcher(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      return { ok: false, errorCodes: ['siteverify-http-error'] };
    }

    const result = await response.json() as TurnstileResponse;
    if (!result.success) {
      return { ok: false, errorCodes: result['error-codes'] ?? ['siteverify-failed'] };
    }

    if (expectedAction && result.action !== expectedAction) {
      return { ok: false, errorCodes: ['action-mismatch'] };
    }

    if (expectedHostnames.length > 0) {
      const allowed = new Set(expectedHostnames.map((hostname) => hostname.trim().toLowerCase()).filter(Boolean));
      if (!result.hostname || !allowed.has(result.hostname.toLowerCase())) {
        return { ok: false, errorCodes: ['hostname-mismatch'] };
      }
    }

    return { ok: true };
  } catch {
    return { ok: false, errorCodes: ['siteverify-unavailable'] };
  }
}
