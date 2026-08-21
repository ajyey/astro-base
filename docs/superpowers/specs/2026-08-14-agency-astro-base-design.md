# Agency Astro Base Design

## Goal
Create one reusable, industry-neutral Astro starter for managed local-business websites, standardized on Cloudflare and designed to be bootstrapped by Codex without re-inventing architecture per client.

## Platform Contract
- Astro 7 static-site generation by default.
- Cloudflare Workers + Static Assets for deployment.
- Vanilla CSS with tokens/reset/global/utilities; no UI framework by default.
- Native HTML first; Web Components only for isolated client-side behavior.
- Thin route files that compose layouts and sections.
- Centralized typed site/navigation configuration.
- Official `@astrojs/sitemap` integration and generated `robots.txt` route.
- Canonical URLs, Open Graph metadata, Twitter/social metadata, sitemap discovery, and optional JSON-LD provided by the base layout.
- Optional GA4 controlled by a typed public Astro environment variable; no measurement ID means no GA scripts.
- Managed contact forms use a Cloudflare Worker endpoint, Turnstile verification, server-side validation, fixed server-side routing, and centralized agency Resend delivery through the Resend HTTP API.
- No visitor-controlled `from`, `to`, or arbitrary email subject values.
- Email-provider and Turnstile secrets remain Worker secrets and never enter the Astro client bundle.
- Client business assets remain client-owned; shared managed infrastructure is agency-operated while care is active.

## Architecture
The repository has three boundaries: website presentation (`src/`), managed runtime/API behavior (`worker/`), and agent/bootstrap rules (`.agents/`). Static pages compile to `dist/`; Cloudflare serves assets directly and invokes the Worker first only for `/api/*`. The contact endpoint validates and normalizes a lead, validates Turnstile through Siteverify, renders safe text/HTML notification content, then calls the selected `EmailProvider` with a fixed agency sender and client recipient from Worker environment configuration. Resend is the initial adapter behind that boundary.

## SEO
`astro.config.ts` sets `site` from the typed `siteConfig.url` and enables `@astrojs/sitemap`. `src/pages/robots.txt.ts` derives the sitemap URL from `Astro.site`. `BaseLayout.astro` delegates metadata to a focused SEO component and includes the optional GA4 integration. Pages may provide page-specific title, description, image, noindex, canonical override, and JSON-LD.

## Contact Forms
The base includes a reusable contact form and `/api/contact`. Fields are intentionally generic: name, email, phone (optional), message, company honeypot, and Turnstile token. Normal site projects may extend the schema deliberately, but the bootstrap skill must not invent sensitive fields. Health/medical, financial, legal, or similarly sensitive data collection requires a separate compliance design rather than extending the generic lead email.

## Styling
`tokens.css` contains design primitives, `reset.css` normalizes browser defaults, `global.css` defines base typography/layout, and `utilities.css` holds a small set of semantic layout helpers. Client branding should change tokens and components instead of adding a utility framework.

## Testing
Use Node's native test runner for pure worker/domain logic and architecture smoke tests. Build verification commands are `npm run check`, `npm test`, `npm run build`, and `npm run deploy:dry`. Tests cover validation, HTML escaping/email rendering, fixed provider-adapter payload composition, robots/SEO conventions, required files, and architectural guardrails.

## Codex Bootstrap Skill
The repository includes `.agents/skills/bootstrap-astro-site/SKILL.md` plus `scripts/bootstrap.mjs`. The script copies the canonical repository while excluding generated/internal files, updates site identity/configuration, and leaves integrations configured-but-opt-in. The skill requires Codex to collect only client-specific facts, run the bootstrap script, customize presentation/content, configure Cloudflare build variables/secrets, run verification, and never weaken the platform invariants without an explicit reason.

## Out of Scope for the Base
- React/Vue/Svelte/Tailwind.
- CMS or database.
- E-commerce.
- User accounts/authentication.
- Client portal.
- Arbitrary autoresponders or marketing email.
- Generic file uploads.
- Advanced CRM/field-service integrations.
- Consent-management/legal-compliance guarantees.
- Ongoing SEO campaign logic.
