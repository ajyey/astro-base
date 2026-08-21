import type { ContactLead } from './types.ts';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function escapeSubject(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function renderLeadEmail(lead: ContactLead, siteName: string) {
  const safeSiteName = escapeSubject(siteName);
  const safeNameForSubject = escapeSubject(lead.name);
  const phone = lead.phone || 'Not provided';

  const subject = `[${safeSiteName}] New website inquiry — ${safeNameForSubject}`;
  const text = [
    `New website inquiry from ${siteName}`,
    '',
    `Name: ${lead.name}`,
    `Email: ${lead.email}`,
    `Phone: ${phone}`,
    '',
    'Message:',
    lead.message,
  ].join('\n');

  const html = `
    <h1>New website inquiry</h1>
    <p><strong>Website:</strong> ${escapeHtml(siteName)}</p>
    <p><strong>Name:</strong> ${escapeHtml(lead.name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(lead.email)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
    <h2>Message</h2>
    <p>${escapeHtml(lead.message).replaceAll('\n', '<br>')}</p>
  `.trim();

  return { subject, text, html };
}
