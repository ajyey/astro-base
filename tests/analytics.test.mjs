import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('GA4 is declared as an optional public client environment variable', async () => {
  const source = await readFile(path.join(root, 'astro.config.ts'), 'utf8');
  assert.match(source, /GA_MEASUREMENT_ID/);
  assert.match(source, /context:\s*['"]client['"]/);
  assert.match(source, /access:\s*['"]public['"]/);
  assert.match(source, /optional:\s*true/);
});

test('Google Analytics is centralized and conditional', async () => {
  const component = await readFile(path.join(root, 'src/components/integrations/analytics/GoogleAnalytics.astro'), 'utf8');
  const layout = await readFile(path.join(root, 'src/layouts/BaseLayout.astro'), 'utf8');
  assert.match(component, /astro:env\/client/);
  assert.match(component, /\^G-/);
  assert.match(component, /googletagmanager\.com\/gtag\/js/);
  assert.match(layout, /GoogleAnalytics/);
});
