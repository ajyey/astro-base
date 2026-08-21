import assert from 'node:assert/strict';
import test from 'node:test';

import { buildResendRequest, createResendProvider } from '../worker/contact/providers/resend.ts';

test('builds a fixed Resend API request with reply-to set to the lead', async () => {
  const request = buildResendRequest('re_secret', {
    from: 'Website Leads <leads@notify.agency.com>',
    to: 'owner@client.com',
    replyTo: 'lead@gmail.com',
    subject: '[Client] New website inquiry — Jane',
    text: 'Plain text',
    html: '<p>HTML</p>',
  });

  assert.equal(request.url, 'https://api.resend.com/emails');
  assert.equal(request.method, 'POST');
  assert.equal(request.headers.get('Authorization'), 'Bearer re_secret');
  assert.equal(request.headers.get('User-Agent'), 'agency-contact-form/1.0');
  const body = await request.json() as Record<string, unknown>;
  assert.equal(body.from, 'Website Leads <leads@notify.agency.com>');
  assert.equal(body.to, 'owner@client.com');
  assert.equal(body.reply_to, 'lead@gmail.com');
  assert.equal(body.subject, '[Client] New website inquiry — Jane');
  assert.equal(JSON.stringify(body).includes('re_secret'), false);
});

test('Resend adapter conforms to the generic email-provider contract', async () => {
  const provider = createResendProvider({
    apiKey: 're_secret',
    fetcher: async () => Response.json({ id: 'email-id' }),
  });
  const result = await provider.send({
    from: 'Website Leads <leads@notify.agency.com>',
    to: 'owner@client.com',
    replyTo: 'lead@gmail.com',
    subject: 'New lead',
    text: 'Plain text',
    html: '<p>HTML</p>',
  });
  assert.deepEqual(result, { ok: true, id: 'email-id' });
});
