import assert from 'node:assert/strict';
import test from 'node:test';

import { verifyTurnstile } from '../worker/contact/turnstile.ts';

test('posts the token and secret to Cloudflare Siteverify', async () => {
  let captured: Request | undefined;
  const fetcher: typeof fetch = async (input, init) => {
    captured = new Request(input, init);
    return Response.json({ success: true, hostname: 'example.com', action: 'contact' });
  };

  const result = await verifyTurnstile({
    token: 'token-123',
    secret: 'secret-123',
    remoteIp: '203.0.113.5',
    expectedHostnames: ['example.com'],
    expectedAction: 'contact',
    fetcher,
  });

  assert.equal(result.ok, true);
  assert.equal(captured?.url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  const payload = await captured?.json() as Record<string, string>;
  assert.equal(payload.secret, 'secret-123');
  assert.equal(payload.response, 'token-123');
  assert.equal(payload.remoteip, '203.0.113.5');
});

test('rejects a successful token for the wrong hostname or action', async () => {
  const fetcher: typeof fetch = async () => Response.json({ success: true, hostname: 'evil.example', action: 'newsletter' });
  const result = await verifyTurnstile({
    token: 'token-123',
    secret: 'secret-123',
    expectedHostnames: ['example.com'],
    expectedAction: 'contact',
    fetcher,
  });
  assert.equal(result.ok, false);
});
