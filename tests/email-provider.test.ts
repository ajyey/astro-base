import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { createEmailProvider } from '../worker/contact/provider.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('provider selection is isolated behind one generic email-provider boundary', async () => {
  const workerSource = await readFile(path.join(root, 'worker/index.ts'), 'utf8');
  const providerSource = await readFile(path.join(root, 'worker/contact/provider.ts'), 'utf8');

  assert.match(workerSource, /createEmailProvider/);
  assert.doesNotMatch(workerSource, /resend/i);
  assert.match(providerSource, /providers\/resend\.ts/);
});

test('generic provider interface can send through the currently selected provider', async () => {
  let captured: Request | undefined;
  const provider = createEmailProvider({
    apiKey: 'provider-secret',
    fetcher: async (input, init) => {
      captured = new Request(input, init);
      return Response.json({ id: 'message-123' });
    },
  });

  const result = await provider.send({
    from: 'Website Leads <leads@notify.agency.test>',
    to: 'owner@client.test',
    replyTo: 'lead@example.net',
    subject: 'New lead',
    text: 'Plain text',
    html: '<p>HTML</p>',
  });

  assert.equal(result.ok, true);
  assert.equal(captured?.url, 'https://api.resend.com/emails');
});
