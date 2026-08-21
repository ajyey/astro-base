import assert from 'node:assert/strict';
import test from 'node:test';

import { renderLeadEmail } from '../worker/contact/email.ts';

const lead = {
  name: 'Jane <Doe>',
  email: 'jane@example.com',
  phone: '973-555-0100',
  message: '<script>alert("x")</script> Need an estimate.',
};

test('renders a recognizable site-scoped lead subject', () => {
  const email = renderLeadEmail(lead, 'Forge PT');
  assert.equal(email.subject, '[Forge PT] New website inquiry — Jane <Doe>');
  assert.match(email.text, /jane@example\.com/);
});

test('escapes lead-controlled content in HTML email output', () => {
  const email = renderLeadEmail(lead, 'Forge PT');
  assert.equal(email.html.includes('<script>'), false);
  assert.match(email.html, /&lt;script&gt;/);
  assert.match(email.html, /Jane &lt;Doe&gt;/);
});
