import assert from 'node:assert/strict';
import test from 'node:test';

import worker from '../worker/index.ts';

interface FakeRateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

function env(rateLimitSuccess = true) {
  return {
    ASSETS: { fetch: async () => new Response('asset') },
    CONTACT_RATE_LIMITER: {
      limit: async () => ({ success: rateLimitSuccess }),
    } satisfies FakeRateLimiter,
    EMAIL_PROVIDER_API_KEY: 'provider-test-key',
    CONTACT_FROM_EMAIL: 'Website Leads <leads@notify.agency.test>',
    CONTACT_RECIPIENT_EMAIL: 'owner@client.test',
    SITE_NAME: 'Client Site',
    TURNSTILE_SECRET_KEY: 'turnstile-secret',
    TURNSTILE_HOSTNAMES: 'client.test',
    TURNSTILE_ACTION: 'contact',
  };
}

function contactRequest(fields: Record<string, string>, origin = 'https://client.test') {
  const body = new FormData();
  for (const [key, value] of Object.entries({
    name: 'Jane Doe',
    email: 'jane@example.net',
    phone: '',
    message: 'I would like to learn more about your services.',
    company: '',
    'cf-turnstile-response': 'token',
    ...fields,
  })) {
    body.set(key, value);
  }

  return new Request('https://client.test/api/contact', {
    method: 'POST',
    headers: {
      Origin: origin,
      'CF-Connecting-IP': '203.0.113.10',
    },
    body,
  });
}

test('rejects a failed Turnstile verification before calling the email provider', async () => {
  const originalFetch = globalThis.fetch;
  let resendCalls = 0;
  globalThis.fetch = async (input) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.includes('/siteverify')) return Response.json({ success: false, 'error-codes': ['invalid-input-response'] });
    resendCalls += 1;
    return Response.json({ id: 'email-id' });
  };

  try {
    const response = await worker.fetch(contactRequest({}), env());
    assert.equal(response.status, 403);
    assert.equal(resendCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sends a validated lead to the configured email recipient', async () => {
  const originalFetch = globalThis.fetch;
  let resendRequest: Request | undefined;
  globalThis.fetch = async (input) => {
    const request = input instanceof Request ? input : new Request(input);
    if (request.url.includes('/siteverify')) {
      return Response.json({ success: true, hostname: 'client.test', action: 'contact' });
    }
    resendRequest = request;
    return Response.json({ id: 'email-id' });
  };

  try {
    const response = await worker.fetch(contactRequest({}), env());
    assert.equal(response.status, 200);
    assert.ok(resendRequest);
    const payload = await resendRequest.json() as Record<string, unknown>;
    assert.equal(payload.to, 'owner@client.test');
    assert.equal(payload.from, 'Website Leads <leads@notify.agency.test>');
    assert.equal(payload.reply_to, 'jane@example.net');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('silently accepts honeypot submissions without provider calls', async () => {
  const originalFetch = globalThis.fetch;
  let providerCalls = 0;
  globalThis.fetch = async () => {
    providerCalls += 1;
    return Response.json({ success: true });
  };

  try {
    const response = await worker.fetch(contactRequest({ company: 'spam company' }), env());
    assert.equal(response.status, 200);
    assert.equal(providerCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('rejects mismatched origins and exceeded rate limits', async () => {
  const originResponse = await worker.fetch(contactRequest({}, 'https://evil.example'), env());
  assert.equal(originResponse.status, 403);

  const rateResponse = await worker.fetch(contactRequest({}), env(false));
  assert.equal(rateResponse.status, 429);
});
