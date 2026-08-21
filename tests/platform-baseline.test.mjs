import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Cloudflare static assets carry baseline security and immutable hashed-asset caching headers', async () => {
  const headers = await readFile(path.join(root, 'public/_headers'), 'utf8');
  assert.match(headers, /X-Content-Type-Options:\s*nosniff/);
  assert.match(headers, /Referrer-Policy:\s*strict-origin-when-cross-origin/);
  assert.match(headers, /X-Frame-Options:\s*SAMEORIGIN/);
  assert.match(headers, /\/_astro\/\*/);
  assert.match(headers, /max-age=31536000,\s*immutable/);
});

test('site shell includes keyboard skip navigation and current-page semantics', async () => {
  const layout = await readFile(path.join(root, 'src/layouts/SiteLayout.astro'), 'utf8');
  const header = await readFile(path.join(root, 'src/components/site/Header.astro'), 'utf8');
  const global = await readFile(path.join(root, 'src/styles/global.css'), 'utf8');
  const reset = await readFile(path.join(root, 'src/styles/reset.css'), 'utf8');

  assert.match(layout, /href="#main-content"/);
  assert.match(layout, /skip-link/);
  assert.match(header, /aria-current/);
  assert.match(global, /\.skip-link/);
  assert.match(reset, /prefers-reduced-motion:\s*reduce/);
});
