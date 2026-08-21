import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const testsDir = new URL('../tests/', import.meta.url);
const files = readdirSync(testsDir)
  .filter((name) => name.endsWith('.test.mjs') || name.endsWith('.test.ts'))
  .sort()
  .map((name) => path.join(testsDir.pathname, name));

const result = spawnSync(process.execPath, ['--experimental-strip-types', '--test', ...files], {
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
