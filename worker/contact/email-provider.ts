export interface EmailMessage {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  text: string;
  html: string;
}

export type EmailDeliveryResult =
  | { ok: true; id?: string }
  | { ok: false; message: string };

export interface EmailProvider {
  send(message: EmailMessage): Promise<EmailDeliveryResult>;
}
