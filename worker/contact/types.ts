export interface ContactLead {
  name: string;
  email: string;
  phone?: string;
  message: string;
}

export interface ContactRequestData {
  lead: ContactLead;
  turnstileToken: string;
}

export type ParseContactResult =
  | { ok: true; value: ContactRequestData }
  | { ok: false; errors: string[] };
