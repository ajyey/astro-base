import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { buildPageTitle, serializeJsonLd } from '../src/lib/seo.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('buildPageTitle appends the business name once', () => {
  assert.equal(buildPageTitle('Services', 'Example Business'), 'Services | Example Business');
  assert.equal(buildPageTitle('Example Business', 'Example Business'), 'Example Business');
  assert.equal(buildPageTitle('Services | Example Business', 'Example Business'), 'Services | Example Business');
});

test('serializeJsonLd prevents a closing script injection sequence', () => {
  const serialized = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
  assert.equal(serialized.includes('</script>'), false);
  assert.match(serialized, /\\u003c\/script/);
});

test('Astro configuration owns site and sitemap generation', async () => {
  const config = await readFile(path.join(root, 'astro.config.ts'), 'utf8');
  assert.match(config, /site:\s*siteConfig\.url/);
  assert.match(config, /sitemap\(\{/);
});

test('robots route derives sitemap location from Astro site', async () => {
  const source = await readFile(path.join(root, 'src/pages/robots.txt.ts'), 'utf8');
  assert.match(source, /new URL\(['"]sitemap-index\.xml['"],\s*site\)/);
  assert.match(source, /User-agent:\s*\*/);
  assert.match(source, /Sitemap:/);
});


test('sitemap excludes infrastructure and not-found routes', async () => {
  const config = await readFile(path.join(root, 'astro.config.ts'), 'utf8');
  assert.match(config, /filter:/);
  assert.match(config, /404/);
  assert.match(config, /robots\.txt/);
});
