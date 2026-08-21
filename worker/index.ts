import { renderLeadEmail } from './contact/email.ts';
import { createEmailProvider } from './contact/provider.ts';
import { verifyTurnstile } from './contact/turnstile.ts';
import { parseContactSubmission } from './contact/validation.ts';

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface Env {
  ASSETS: AssetsBinding;
  CONTACT_RATE_LIMITER: RateLimitBinding;
  EMAIL_PROVIDER_API_KEY: string;
  CONTACT_FROM_EMAIL: string;
  CONTACT_RECIPIENT_EMAIL: string;
  SITE_NAME: string;
  TURNSTILE_SECRET_KEY: string;
  TURNSTILE_HOSTNAMES: string;
  TURNSTILE_ACTION?: string;
}

const MAX_REQUEST_BYTES = 65_536;

function jsonResponse(body: unknown, status = 200, headers: HeadersInit = {}): Response {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

async function requestFields(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';

  if (
    contentType.includes('application/x-www-form-urlencoded') ||
    contentType.includes('multipart/form-data')
  ) {
    const form = await request.formData();
    return Object.fromEntries(
      [...form.entries()].map(([key, value]) => [key, typeof value === 'string' ? value : '']),
    );
  }

  throw new TypeError('Unsupported content type');
}

function configuredHostnames(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((hostname) => hostname.trim().toLowerCase())
    .filter(Boolean);
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return true;

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function hasServerConfiguration(env: Env): boolean {
  return Boolean(
    env.EMAIL_PROVIDER_API_KEY?.trim() &&
    env.CONTACT_FROM_EMAIL?.trim() &&
    env.CONTACT_RECIPIENT_EMAIL?.trim() &&
    env.SITE_NAME?.trim() &&
    env.TURNSTILE_SECRET_KEY?.trim() &&
    configuredHostnames(env.TURNSTILE_HOSTNAMES).length > 0
  );
}

async function handleContact(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse(
      { ok: false, message: 'Method not allowed.' },
      405,
      { Allow: 'POST' },
    );
  }

  if (!isSameOrigin(request)) {
    return jsonResponse({ ok: false, message: 'Submission rejected.' }, 403);
  }

  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return jsonResponse({ ok: false, message: 'Request is too large.' }, 413);
  }

  const ip = request.headers.get('CF-Connecting-IP')?.trim() || 'unknown';
  const hostname = new URL(request.url).hostname.toLowerCase();
  try {
    const { success } = await env.CONTACT_RATE_LIMITER.limit({ key: `${hostname}:${ip}` });
    if (!success) {
      return jsonResponse(
        { ok: false, message: 'Too many submissions. Please wait a moment and try again.' },
        429,
      );
    }
  } catch {
    console.error('Contact rate limiter unavailable.');
    return jsonResponse({ ok: false, message: 'The contact form is temporarily unavailable.' }, 503);
  }

  let record: Record<string, unknown>;
  try {
    record = await requestFields(request);
  } catch {
    return jsonResponse({ ok: false, message: 'Unsupported or invalid form submission.' }, 415);
  }

  if (typeof record.company === 'string' && record.company.trim()) {
    return jsonResponse({ ok: true, message: 'Thanks — your message has been sent.' });
  }

  if (!hasServerConfiguration(env)) {
    console.error('Contact form server configuration is incomplete.');
    return jsonResponse({ ok: false, message: 'The contact form is temporarily unavailable.' }, 503);
  }

  const parsed = parseContactSubmission(record);
  if (!parsed.ok) {
    return jsonResponse(
      { ok: false, message: 'Please check the form and try again.', errors: parsed.errors },
      400,
    );
  }

  const turnstileResult = await verifyTurnstile({
    token: parsed.value.turnstileToken,
    secret: env.TURNSTILE_SECRET_KEY,
    remoteIp: request.headers.get('CF-Connecting-IP') ?? undefined,
    expectedHostnames: configuredHostnames(env.TURNSTILE_HOSTNAMES),
    expectedAction: env.TURNSTILE_ACTION?.trim() || 'contact',
  });

  if (!turnstileResult.ok) {
    return jsonResponse(
      { ok: false, message: 'We could not verify this submission. Please try again.' },
      403,
    );
  }

  const message = renderLeadEmail(parsed.value.lead, env.SITE_NAME);
  const emailProvider = createEmailProvider({ apiKey: env.EMAIL_PROVIDER_API_KEY });
  const sent = await emailProvider.send({
    from: env.CONTACT_FROM_EMAIL,
    to: env.CONTACT_RECIPIENT_EMAIL,
    replyTo: parsed.value.lead.email,
    ...message,
  });

  if (!sent.ok) {
    console.error('Contact notification delivery failed.');
    return jsonResponse(
      { ok: false, message: 'We could not send your message right now. Please try again shortly.' },
      502,
    );
  }

  console.info('Contact notification delivered.', { providerMessageId: sent.id ?? 'unknown' });
  return jsonResponse({ ok: true, message: 'Thanks — your message has been sent.' });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/contact') {
      return handleContact(request, env);
    }

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ ok: false, message: 'Not found.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
