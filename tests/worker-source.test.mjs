import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Cloudflare runs the Worker first only for API routes', async () => {
  const wrangler = await readFile(path.join(root, 'wrangler.jsonc'), 'utf8');
  assert.match(wrangler, /"main"\s*:\s*"\.\/worker\/index\.ts"/);
  assert.match(wrangler, /"directory"\s*:\s*"\.\/dist"/);
  assert.match(wrangler, /"binding"\s*:\s*"ASSETS"/);
  assert.match(wrangler, /"run_worker_first"\s*:\s*\[\s*"\/api\/\*"\s*\]/);
  assert.match(wrangler, /"CONTACT_RATE_LIMITER"/);
  assert.match(wrangler, /"ratelimits"/);
  assert.match(wrangler, /"required"\s*:\s*\[\s*"EMAIL_PROVIDER_API_KEY"\s*,\s*"TURNSTILE_SECRET_KEY"/);
});

test('contact Worker keeps sender and recipient under server control', async () => {
  const worker = await readFile(path.join(root, 'worker/index.ts'), 'utf8');
  assert.match(worker, /env\.CONTACT_RECIPIENT_EMAIL/);
  assert.match(worker, /env\.CONTACT_FROM_EMAIL/);
  assert.match(worker, /env\.EMAIL_PROVIDER_API_KEY/);
  assert.match(worker, /env\.TURNSTILE_SECRET_KEY/);
  assert.doesNotMatch(worker, /record\.(to|from|subject)/);
});

test('contact form uses the shared Turnstile integration and Web Component script', async () => {
  const form = await readFile(path.join(root, 'src/components/forms/ContactForm.astro'), 'utf8');
  assert.match(form, /Turnstile/);
  assert.match(form, /contact-form/);
  assert.match(form, /scripts\/contact-form\.ts/);
});
