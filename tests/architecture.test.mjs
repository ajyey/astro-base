import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function exists(relativePath) {
  try {
    await stat(path.join(root, relativePath));
    return true;
  } catch {
    return false;
  }
}

test('repository declares the baseline project contract', async () => {
  for (const file of ['package.json', 'tsconfig.json', '.gitignore', '.env.example', '.dev.vars.example', 'AGENTS.md']) {
    assert.equal(await exists(file), true, `${file} must exist`);
  }
});

test('package.json keeps the baseline frontend lightweight and framework-free', async () => {
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  const allDependencies = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const prohibited of ['react', 'react-dom', 'vue', 'svelte', '@sveltejs/kit', 'tailwindcss']) {
    assert.equal(prohibited in allDependencies, false, `${prohibited} must not be part of the base starter`);
  }
  assert.equal(pkg.dependencies['astro-icon'], '^1.2.0');
  assert.equal(pkg.devDependencies['@iconify-json/lucide'], '^1.2.126');

  const astroConfig = await readFile(path.join(root, 'astro.config.ts'), 'utf8');
  assert.match(astroConfig, /import icon from 'astro-icon';/);
  assert.match(astroConfig, /\\bicon\\(\\)/);

  assert.equal(pkg.engines.node, '^22.12.0 || ^24.0.0 || ^26.0.0');
  assert.equal((await readFile(path.join(root, '.nvmrc'), 'utf8')).trim(), '22.12.0');
  assert.equal(typeof pkg.scripts.check, 'string');
  assert.equal(typeof pkg.scripts.build, 'string');
  assert.equal(typeof pkg.scripts['deploy:dry'], 'string');
  assert.equal(typeof pkg.scripts.verify, 'string');
});

test('presentation follows the agency component and style boundaries', async () => {
  for (const file of [
    'src/styles/tokens.css',
    'src/styles/reset.css',
    'src/styles/global.css',
    'src/styles/utilities.css',
    'src/components/ui/Container.astro',
    'src/components/site/Header.astro',
    'src/components/site/Footer.astro',
    'src/components/sections/Hero.astro',
    'src/pages/index.astro',
    'src/pages/contact.astro',
    'src/pages/404.astro',
  ]) {
    assert.equal(await exists(file), true, `${file} must exist`);
  }

  for (const route of ['src/pages/index.astro', 'src/pages/contact.astro']) {
    const source = await readFile(path.join(root, route), 'utf8');
    assert.ok(source.split('\n').length <= 80, `${route} should remain composition-oriented`);
    assert.match(source, /SiteLayout/);
  }
});


test('canonical starter exposes Codex project skill and versioned bootstrap contract', async () => {
  assert.equal(await exists('.agents/skills/bootstrap-astro-site/SKILL.md'), true);
  assert.equal(await exists('.codex/skills/bootstrap-astro-site/SKILL.md'), false);
  assert.equal(await exists('starter-metadata.json'), true);
  assert.equal(await exists('schemas/bootstrap-input.schema.json'), true);
  const metadata = JSON.parse(await readFile(path.join(root, 'starter-metadata.json'), 'utf8'));
  assert.equal(metadata.name, 'agency-astro-base');
  assert.equal(metadata.version, '3.0.0');
  assert.equal(metadata.bootstrapContractVersion, '1.0.0');
});
