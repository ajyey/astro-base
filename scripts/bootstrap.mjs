#!/usr/bin/env node
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const templateRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXCLUDED_ROOTS = new Set(['.git', '.astro', '.wrangler', 'dist', 'node_modules']);
const metadata = JSON.parse(await readFile(path.join(templateRoot, 'starter-metadata.json'), 'utf8'));

function usage() {
  console.error(`Usage: node scripts/bootstrap.mjs <target> [--config bootstrap-input.json] [options]\n\nRequired via config or CLI:\n  --name <business>\n  --url <https://example.com>\n  --recipient-email <email>\n  --from-email <sender>\n\nOptions:\n  --config <json>             Versioned bootstrap input JSON\n  --package <npm-name>        Package name (defaults to business slug)\n  --worker <worker-name>      Cloudflare Worker name (defaults to package name)\n  --short-name <name>         Short brand name\n  --description <text>\n  --email <email>\n  --phone <phone>\n  --city <city>\n  --region <region>\n  --country <country>         Defaults to US\n  --turnstile-hostnames <csv>\n  --rate-limit-namespace <id>\n  --starter-ref <ref>         Recorded origin ref/tag\n  --starter-commit <sha>      Recorded origin commit\n`);
}

function parseCli(argv) {
  const [target, ...rest] = argv;
  if (!target) throw new Error('A target directory is required.');
  const options = { target };
  for (let index = 0; index < rest.length; index += 2) {
    const key = rest[index];
    const value = rest[index + 1];
    if (!key?.startsWith('--') || value === undefined) throw new Error(`Invalid argument: ${key ?? ''}`);
    options[key.slice(2)] = value;
  }
  return options;
}

function slugify(value) {
  const slug = value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 63);
  if (!slug) throw new Error('Could not derive a valid package/Worker slug from the business name.');
  return slug;
}

function tsString(value) { return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`; }

function normalizeSiteUrl(value) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Site URL must use http or https.');
  url.pathname = '/'; url.search = ''; url.hash = '';
  return url.toString().replace(/\/$/, '');
}

function defaultHostnames(siteUrl) {
  const hostname = new URL(siteUrl).hostname.toLowerCase();
  if (hostname === 'localhost' || hostname.includes(':')) return hostname;
  const base = hostname.startsWith('www.') ? hostname.slice(4) : hostname;
  return hostname.startsWith('www.') ? `${hostname},${base}` : `${hostname},www.${hostname}`;
}

function namespaceId(value) {
  let hash = 2166136261;
  for (const character of value) { hash ^= character.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return String((hash >>> 0) % 2_000_000_000 + 1);
}

function validateNamespace(value) {
  if (!/^[1-9]\d*$/.test(value)) throw new Error('--rate-limit-namespace must be a positive integer.');
  return value;
}

function shouldCopy(source) {
  const relative = path.relative(templateRoot, source);
  if (!relative) return true;
  const segments = relative.split(path.sep);
  if (EXCLUDED_ROOTS.has(segments[0])) return false;
  if (segments[0] === 'docs' && segments[1] === 'superpowers') return false;
  if (segments[0] === '.agents' && segments[1] === 'skills' && segments[2] === 'bootstrap-astro-site') return false;
  if (relative === '.env' || relative === '.dev.vars') return false;
  return true;
}

async function assertTargetIsEmpty(target) {
  await mkdir(target, { recursive: true });
  const entries = await readdir(target);
  if (entries.length > 0) throw new Error(`Target directory must be empty: ${target}`);
}

function replaceSiteValue(source, key, value) {
  const expression = new RegExp(`(${key}:\\s*)'[^']*'`);
  if (!expression.test(source)) throw new Error(`Could not find site config field: ${key}`);
  return source.replace(expression, `$1${tsString(value)}`);
}

function configToCli(config) {
  const mapping = {
    packageName:'package', workerName:'worker', shortName:'short-name', recipientEmail:'recipient-email',
    fromEmail:'from-email', turnstileHostnames:'turnstile-hostnames', rateLimitNamespace:'rate-limit-namespace',
    starterRef:'starter-ref', starterCommit:'starter-commit'
  };
  const out = {};
  for (const [key, value] of Object.entries(config)) {
    if (key === 'schemaVersion') continue;
    out[mapping[key] || key] = value;
  }
  return out;
}

async function resolveOptions(argv) {
  const cli = parseCli(argv);
  let fromConfig = {};
  if (cli.config) {
    const config = JSON.parse(await readFile(path.resolve(process.cwd(), cli.config), 'utf8'));
    if (config.schemaVersion !== '1.0.0') throw new Error('Unsupported bootstrap config schemaVersion.');
    fromConfig = configToCli(config);
  }
  const { config: _ignored, ...overrides } = cli;
  return { ...fromConfig, ...overrides };
}

async function main() {
  let options;
  try { options = await resolveOptions(process.argv.slice(2)); }
  catch (error) { usage(); throw error; }

  if (!options.name || !options.url || !options['recipient-email'] || !options['from-email']) {
    usage();
    throw new Error('--name, --url, --recipient-email, and --from-email are required via CLI or --config.');
  }

  const target = path.resolve(process.cwd(), options.target);
  const relativeTarget = path.relative(templateRoot, target);
  if (!relativeTarget.startsWith('..') && relativeTarget !== '') throw new Error('Bootstrap target must be outside the canonical template directory.');
  if (target === templateRoot) throw new Error('Cannot bootstrap over the canonical template.');

  const siteUrl = normalizeSiteUrl(options.url);
  const packageName = options.package || slugify(options.name);
  const workerName = options.worker || packageName;
  const rateLimitNamespace = options['rate-limit-namespace'] ? validateNamespace(options['rate-limit-namespace']) : namespaceId(workerName);

  await assertTargetIsEmpty(target);
  await cp(templateRoot, target, { recursive: true, filter: shouldCopy });

  const packagePath = path.join(target, 'package.json');
  const packageJson = JSON.parse(await readFile(packagePath, 'utf8'));
  packageJson.name = packageName;
  packageJson.version = '0.1.0';
  await writeFile(packagePath, `${JSON.stringify(packageJson, null, 2)}\n`);

  const wranglerPath = path.join(target, 'wrangler.jsonc');
  const wrangler = JSON.parse(await readFile(wranglerPath, 'utf8'));
  wrangler.name = workerName;
  wrangler.vars = { ...wrangler.vars, CONTACT_FROM_EMAIL: options['from-email'], CONTACT_RECIPIENT_EMAIL: options['recipient-email'], SITE_NAME: options.name,
    TURNSTILE_HOSTNAMES: options['turnstile-hostnames'] || defaultHostnames(siteUrl), TURNSTILE_ACTION: 'contact' };
  if (!Array.isArray(wrangler.ratelimits) || !wrangler.ratelimits[0]) throw new Error('Canonical wrangler.jsonc is missing the contact rate-limit binding.');
  wrangler.ratelimits[0].namespace_id = rateLimitNamespace;
  await writeFile(wranglerPath, `${JSON.stringify(wrangler, null, 2)}\n`);

  const sitePath = path.join(target, 'src/config/site.ts');
  let site = await readFile(sitePath, 'utf8');
  site = replaceSiteValue(site, 'name', options.name);
  site = replaceSiteValue(site, 'shortName', options['short-name'] || options.name);
  site = replaceSiteValue(site, 'url', siteUrl);
  if (options.description) site = replaceSiteValue(site, 'description', options.description);
  if (options.email) site = replaceSiteValue(site, 'email', options.email);
  if (options.phone) site = replaceSiteValue(site, 'phone', options.phone);
  if (options.city) site = replaceSiteValue(site, 'city', options.city);
  if (options.region) site = replaceSiteValue(site, 'region', options.region);
  if (options.country) site = replaceSiteValue(site, 'country', options.country);
  await writeFile(sitePath, site);

  for (const file of [path.join(target, 'src/pages/contact.astro'), path.join(target, 'src/pages/index.astro')]) {
    const source = await readFile(file, 'utf8');
    await writeFile(file, source.replaceAll('Example Business', options.name));
  }

  const origin = {
    schemaVersion:'1.0.0', bootstrapContractVersion:metadata.bootstrapContractVersion,
    starter:{ name:metadata.name, version:metadata.version, repository:metadata.repository,
      ref:options['starter-ref'] || metadata.defaultRef, commit:options['starter-commit'] || null },
    generatedAt:new Date().toISOString()
  };
  await mkdir(path.join(target, 'docs'), { recursive:true });
  await writeFile(path.join(target, 'docs/starter-origin.json'), `${JSON.stringify(origin, null, 2)}\n`);

  console.log(`Created ${options.name} site at ${target}`);
  console.log(`Starter: ${metadata.name}@${metadata.version}`);
  console.log('Next: apply approved client design/content, install production Agent Skills, configure public Astro variables, then set required Worker secrets.');
}

main().catch((error) => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; });
