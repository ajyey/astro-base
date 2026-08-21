import type { ContactLead, ParseContactResult } from './types.ts';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function parseContactSubmission(input: unknown): ParseContactResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['Invalid submission.'] };
  }

  const record = input as Record<string, unknown>;
  const name = asString(record.name);
  const email = asString(record.email).toLowerCase();
  const phone = asString(record.phone);
  const message = asString(record.message);
  const honeypot = asString(record.company);
  const turnstileToken = asString(record['cf-turnstile-response']);
  const errors: string[] = [];

  if (honeypot) errors.push('Submission rejected.');
  if (name.length < 2 || name.length > 100 || CONTROL_CHAR_PATTERN.test(name)) {
    errors.push('Please enter a valid name.');
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    errors.push('Please enter a valid email address.');
  }
  if (phone.length > 50 || CONTROL_CHAR_PATTERN.test(phone)) {
    errors.push('Please enter a valid phone number.');
  }
  if (message.length < 10 || message.length > 5000) {
    errors.push('Please enter a message between 10 and 5000 characters.');
  }
  if (!turnstileToken || turnstileToken.length > 2048) {
    errors.push('Please complete the anti-spam check.');
  }

  if (errors.length > 0) return { ok: false, errors };

  const lead: ContactLead = { name, email, message };
  if (phone) lead.phone = phone;

  return { ok: true, value: { lead, turnstileToken } };
}
