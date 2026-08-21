import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

test('bootstrap creates a clean client repo with client identity applied', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'agency-astro-bootstrap-'));
  const target = path.join(tempRoot, 'acme-plumbing');

  try {
    const result = spawnSync(
      process.execPath,
      [
        path.join(root, 'scripts/bootstrap.mjs'),
        target,
        '--name',
        'Acme Plumbing',
        '--url',
        'https://acme.example',
        '--package',
        'acme-plumbing-site',
        '--email',
        'info@acme.example',
        '--recipient-email',
        'leads@acme.example',
        '--from-email',
        'Website Leads <leads@notify.agency.test>',
        '--worker',
        'acme-plumbing',
      ],
      { cwd: root, encoding: 'utf8' },
    );

    assert.equal(result.status, 0, result.stderr || result.stdout);

    const packageJson = JSON.parse(await readFile(path.join(target, 'package.json'), 'utf8'));
    const wranglerSource = await readFile(path.join(target, 'wrangler.jsonc'), 'utf8');
    const wrangler = JSON.parse(wranglerSource);
    const site = await readFile(path.join(target, 'src/config/site.ts'), 'utf8');

    assert.equal(packageJson.name, 'acme-plumbing-site');
    assert.equal(wrangler.name, 'acme-plumbing');
    assert.equal(wrangler.vars.SITE_NAME, 'Acme Plumbing');
    assert.equal(wrangler.vars.CONTACT_RECIPIENT_EMAIL, 'leads@acme.example');
    assert.equal(wrangler.vars.CONTACT_FROM_EMAIL, 'Website Leads <leads@notify.agency.test>');
    assert.equal(wrangler.vars.TURNSTILE_HOSTNAMES, 'acme.example,www.acme.example');
    assert.match(wrangler.ratelimits[0].namespace_id, /^[1-9]\d*$/);
    assert.notEqual(wrangler.ratelimits[0].namespace_id, '1001');
    assert.match(site, /name:\s*'Acme Plumbing'/);
    assert.match(site, /url:\s*'https:\/\/acme\.example'/);
    assert.equal(await exists(path.join(target, 'AGENTS.md')), true);
    assert.equal(await exists(path.join(target, '.codex/skills/bootstrap-astro-site/SKILL.md')), false);
    assert.equal(await exists(path.join(target, '.agents/skills/bootstrap-astro-site/SKILL.md')), false);
    assert.equal(await exists(path.join(target, 'docs/starter-origin.json')), true);
    assert.equal(await exists(path.join(target, 'public/_headers')), true);
    assert.equal(await exists(path.join(target, 'worker/contact/email-provider.ts')), true);
    assert.equal(await exists(path.join(target, 'worker/contact/provider.ts')), true);
    assert.equal(await exists(path.join(target, 'worker/contact/providers/resend.ts')), true);
    assert.equal(await exists(path.join(target, 'dist')), false);
    assert.equal(await exists(path.join(target, 'node_modules')), false);
    assert.equal(await exists(path.join(target, '.env')), false);
    assert.equal(await exists(path.join(target, '.dev.vars')), false);
    assert.equal(await exists(path.join(target, 'docs/superpowers')), false);
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});


test('bootstrap accepts a JSON config and records starter origin metadata', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'agency-astro-bootstrap-config-'));
  const target = path.join(tempRoot, 'config-site');
  const configPath = path.join(tempRoot, 'bootstrap-input.json');

  try {
    await import('node:fs/promises').then(({ writeFile }) => writeFile(configPath, JSON.stringify({
      schemaVersion: '1.0.0',
      name: 'Config Site',
      shortName: 'Config',
      url: 'https://config.example',
      packageName: 'config-site',
      workerName: 'config-site',
      description: 'Config driven site',
      email: 'hello@config.example',
      phone: '973-555-0100',
      city: 'Boonton',
      region: 'NJ',
      country: 'US',
      recipientEmail: 'leads@config.example',
      fromEmail: 'Website Leads <leads@notify.agency.test>'
    }, null, 2)));

    const result = spawnSync(process.execPath, [
      path.join(root, 'scripts/bootstrap.mjs'),
      target,
      '--config', configPath,
    ], { cwd: root, encoding: 'utf8' });

    assert.equal(result.status, 0, result.stderr || result.stdout);
    const site = await readFile(path.join(target, 'src/config/site.ts'), 'utf8');
    const pkg = JSON.parse(await readFile(path.join(target, 'package.json'), 'utf8'));
    const origin = JSON.parse(await readFile(path.join(target, 'docs/starter-origin.json'), 'utf8'));

    assert.equal(pkg.name, 'config-site');
    assert.match(site, /name:\s*'Config Site'/);
    assert.equal(origin.starter.name, 'agency-astro-base');
    assert.equal(origin.starter.version, '3.0.0');
    assert.equal(origin.bootstrapContractVersion, '1.0.0');
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});
