import assert from 'node:assert/strict';
import test from 'node:test';

import { parseContactSubmission } from '../worker/contact/validation.ts';

test('parses and trims a valid contact submission', () => {
  const result = parseContactSubmission({
    name: '  Jane Doe  ',
    email: ' jane@example.com ',
    phone: ' 973-555-0100 ',
    message: '  I would like an estimate for my project.  ',
    company: '',
    'cf-turnstile-response': 'token-123',
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.value, {
    lead: {
      name: 'Jane Doe',
      email: 'jane@example.com',
      phone: '973-555-0100',
      message: 'I would like an estimate for my project.',
    },
    turnstileToken: 'token-123',
  });
});

test('rejects honeypot submissions', () => {
  const result = parseContactSubmission({
    name: 'Jane Doe',
    email: 'jane@example.com',
    message: 'I would like an estimate.',
    company: 'Spam Corp',
    'cf-turnstile-response': 'token-123',
  });
  assert.equal(result.ok, false);
});

test('rejects malformed or overlong lead fields', () => {
  const result = parseContactSubmission({
    name: 'J',
    email: 'not-an-email',
    phone: '1'.repeat(51),
    message: 'short',
    company: '',
    'cf-turnstile-response': '',
  });

  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.length >= 4);
});

test('rejects control characters in a name', () => {
  const result = parseContactSubmission({
    name: 'Jane\r\nBcc: victim@example.com',
    email: 'jane@example.com',
    message: 'I would like an estimate for this project.',
    company: '',
    'cf-turnstile-response': 'token-123',
  });
  assert.equal(result.ok, false);
});
