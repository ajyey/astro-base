export {};

interface ContactResponse {
  ok?: boolean;
  message?: string;
}

declare global {
  interface Window {
    turnstile?: {
      reset: (widget?: string | HTMLElement) => void;
    };
  }
}

class ContactFormElement extends HTMLElement {
  connectedCallback(): void {
    const form = this.querySelector('form');
    if (!(form instanceof HTMLFormElement) || form.dataset.enhanced === 'true') return;

    form.dataset.enhanced = 'true';
    form.addEventListener('submit', (event) => void this.submit(event, form));
  }

  private async submit(event: SubmitEvent, form: HTMLFormElement): Promise<void> {
    event.preventDefault();

    const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    const status = this.querySelector<HTMLElement>('[data-form-status]');
    const originalLabel = button?.textContent ?? 'Send message';

    if (button) {
      button.disabled = true;
      button.textContent = 'Sending…';
    }
    if (status) status.textContent = 'Sending your message…';

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });

      const result = (await response.json().catch(() => ({}))) as ContactResponse;
      if (!response.ok || !result.ok) {
        throw new Error(result.message || 'Your message could not be sent. Please try again.');
      }

      form.reset();
      if (status) status.textContent = result.message || 'Thanks — your message has been sent.';
    } catch (error) {
      if (status) {
        status.textContent =
          error instanceof Error
            ? error.message
            : 'Your message could not be sent. Please try again.';
      }
    } finally {
      window.turnstile?.reset();
      if (button) {
        button.disabled = false;
        button.textContent = originalLabel;
      }
    }
  }
}

if (!customElements.get('contact-form')) {
  customElements.define('contact-form', ContactFormElement);
}
