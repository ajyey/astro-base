# Agency Astro Base

Canonical starter for fast, accessible local-business websites managed on Cloudflare. Astro renders the public site statically, Cloudflare Workers + Static Assets serves it globally, and a small Worker handles only the API surface that genuinely requires server execution.

The starter is intentionally opinionated about architecture and deliberately unopinionated about industry, brand, and page design.

## Platform contract

- **Framework:** Astro with static output by default.
- **UI:** Semantic HTML + vanilla/scoped CSS, with Astro Icon + Lucide for interface icons; no React/Vue/Svelte/Tailwind by default.
- **Hosting:** Cloudflare Workers + Static Assets through Wrangler.
- **SEO:** Canonicals, Open Graph/Twitter metadata, optional JSON-LD, official Astro sitemap integration, generated `robots.txt`, custom no-index 404.
- **Forms:** Cloudflare Worker `/api/contact`, same-origin defense in depth, rate limiting, server validation, honeypot, and Turnstile server verification.
- **Transactional email:** Generic `EmailProvider` boundary. Resend is the current adapter, not an application-wide dependency.
- **Analytics:** Optional GA4 through one centralized component and a typed public environment variable.
- **Security/performance headers:** Cloudflare `_headers` baseline plus immutable caching for fingerprinted `/_astro/*` assets.
- **Accessibility baseline:** Skip navigation, visible focus treatment, current-page navigation semantics, semantic landmarks, reduced-motion handling.
- **Testing:** Node's native test runner plus `astro check`, Worker TypeScript checking, production build, and Wrangler dry-run quality gates.

## Repository layout

```text
/
├── .agents/skills/                # Repo-local Agent Skills for Codex
├── public/
│   ├── _headers                   # Cloudflare security/cache headers
│   └── ...                        # Pass-through public files
├── scripts/                       # Test runner and client-site bootstrapper
├── src/
│   ├── assets/                    # Build-pipeline images/icons/fonts when added
│   ├── components/
│   │   ├── forms/                 # Form presentation
│   │   ├── integrations/          # GA4, SEO, Turnstile
│   │   ├── sections/              # Page sections
│   │   ├── site/                  # Header/footer/site chrome
│   │   └── ui/                    # Small reusable primitives
│   ├── config/                    # Site identity + navigation
│   ├── data/                      # Typed client/site data when needed
│   ├── layouts/                   # Base document + site shell
│   ├── lib/                       # Pure shared helpers
│   ├── pages/                     # Thin routes + robots.txt endpoint
│   ├── scripts/                   # Browser-side Web Components
│   └── styles/                    # Tokens/reset/global/utilities
├── tests/                         # Architecture + behavior tests
├── worker/
│   ├── contact/
│   │   ├── email-provider.ts      # Provider-neutral interface
│   │   ├── provider.ts            # Single provider-selection boundary
│   │   ├── providers/
│   │   │   └── resend.ts          # Current email adapter
│   │   ├── email.ts               # Contact email rendering
│   │   ├── turnstile.ts
│   │   ├── types.ts
│   │   └── validation.ts
│   └── index.ts                   # Cloudflare Worker entrypoint
├── AGENTS.md                      # Repository-wide coding/architecture rules
├── astro.config.ts
├── package.json
├── tsconfig.json
└── wrangler.jsonc
```

## Start a new client repo

From this canonical template:

```bash
node scripts/bootstrap.mjs ../client-site \
  --name "Client Business" \
  --url "https://www.client.com" \
  --package "client-site" \
  --worker "client-site" \
  --recipient-email "leads@client.com" \
  --from-email "Website Leads <leads@notify.youragency.com>"
```

Run `node scripts/bootstrap.mjs` without arguments for the full option list. The bootstrap rejects non-empty destinations and excludes local secrets, dependencies/build artifacts, `.git`, canonical design/plan documents, and the starter-only bootstrap skill.

### Machine-readable bootstrap contract

The canonical production starter exposes:

```text
starter-metadata.json
schemas/bootstrap-input.schema.json
```

This lets the Prospect Demo Factory bootstrap production repos without constructing a fragile long shell command. Example:

```bash
npm run bootstrap -- ../client-site \
  --config /absolute/path/to/bootstrap-input.json \
  --starter-ref v3.0.0 \
  --starter-commit <commit-if-known>
```

The generated client repo records its origin in:

```text
docs/starter-origin.json
```

`agency-astro-base` is the technical production source of truth. Prospect demos provide approved design/content direction; they do not replace the starter's Cloudflare, forms, SEO, analytics, or verification architecture.

Codex should follow `.agents/skills/bootstrap-astro-site/SKILL.md` and `AGENTS.md` when operating the canonical starter. The bootstrap skill is intentionally not copied into client repos.

## Local development

```bash
npm install
cp .env.example .env
cp .dev.vars.example .dev.vars
npm run dev
```

`npm run dev` is the fast Astro-only development loop. To exercise the real Worker-backed `/api/contact` path locally after configuring variables/secrets:

```bash
npm run dev:cloudflare
```

Public build-time variables:

```text
GA_MEASUREMENT_ID=
TURNSTILE_SITE_KEY=
```

Worker secrets in `.dev.vars`:

```text
EMAIL_PROVIDER_API_KEY=
TURNSTILE_SECRET_KEY=
```

Non-secret Worker configuration lives in `wrangler.jsonc` as the deployment source of truth: sender, client lead recipient, site name, Turnstile hostname/action, static-assets binding, and per-site rate-limit binding.

Do not commit `.env` or `.dev.vars`.

## Contact form request path

```text
Browser
  → POST /api/contact
  → Cloudflare Worker
  → same-origin + request checks
  → Cloudflare Rate Limiting binding
  → schema/length/honeypot validation
  → Cloudflare Turnstile Siteverify
  → render safe text + HTML email
  → EmailProvider
  → current adapter: Resend
  → client inbox
```

The browser never supplies the notification recipient, sender, provider API key, or Turnstile secret. The visitor's validated email is used only as the email `Reply-To`.

The baseline contact form is for ordinary lead data only. Do not add medical history, financial account details, government IDs, authentication secrets, or other regulated/sensitive data without designing an appropriate data/compliance architecture first.

## Email provider boundary

The application depends on `EmailProvider`, not on Resend directly:

```text
worker/index.ts
  → worker/contact/provider.ts
  → EmailProvider
      → providers/resend.ts   # current implementation
```

Provider-neutral runtime names are intentional:

```text
EMAIL_PROVIDER_API_KEY
CONTACT_FROM_EMAIL
CONTACT_RECIPIENT_EMAIL
```

To switch from Resend to another transactional provider later:

1. Add an adapter under `worker/contact/providers/` implementing `EmailProvider`.
2. Change the selected adapter in `worker/contact/provider.ts`.
3. Update provider-specific tests and operational documentation.
4. Replace the Cloudflare `EMAIL_PROVIDER_API_KEY` secret value.
5. Keep the form, validation, Turnstile, rate limiting, recipient routing, email rendering, and client UI unchanged.

Do **not** add runtime provider-switching configuration merely to support hypothetical providers. The canonical starter should have one selected provider at a time.

### Current Resend standard

Resend is the initial managed provider. Use the agency-controlled sending domain and preferably a sending-only API key scoped/revocable per client Worker. Resend-specific request details belong only in `worker/contact/providers/resend.ts`.

## GA4

GA4 is strictly opt-in. Configure a valid ID such as:

```text
GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

If the variable is missing, blank, or malformed, `GoogleAnalytics.astro` renders no GA scripts.

## Cloudflare static-asset headers

`public/_headers` is copied into the Astro build and interpreted by Workers Static Assets. The starter applies conservative baseline response headers and gives fingerprinted Astro assets long-lived immutable browser caching.

Do not add a generic Content Security Policy to the base without reviewing the site's actual integrations. GA4, Turnstile, embedded scheduling/maps, and other client-specific integrations change the correct CSP allowlist.

For production, use the client's custom domain. Decide deliberately whether the `workers.dev` route and public preview URLs should remain enabled after launch; disable them or protect previews with Cloudflare Access when they are not needed publicly.

## SEO baseline

`astro.config.ts` owns the canonical `site` URL and official sitemap integration. `src/pages/robots.txt.ts` derives its sitemap URL from Astro's configured site, eliminating a second hard-coded domain.

`BaseLayout`/SEO integration owns:

- title and description;
- canonical URL;
- robots directives;
- Open Graph and Twitter metadata;
- sitemap discovery;
- optional structured data.

Industry-specific schema belongs in client/site content and is passed into the layout; the base does not pretend every client is the same `LocalBusiness` subtype.

## Content and media conventions

Keep simple, small site datasets as typed modules under `src/data/`. When a site gains a real repeated content system—such as a blog, project portfolio, case studies, or a large staff/service catalog—prefer Astro content collections with schemas rather than hand-maintained ad hoc imports.

Put images that should be transformed/optimized by Astro under `src/assets/` and render them with Astro's image tooling. Use `public/` only when a file must be copied unchanged.

The starter uses a system-font stack by default. If a client design requires a custom font, prefer Astro's font API or locally hosted fonts rather than pasting blocking third-party font snippets into page markup.

## Icon standard

Astro Icon is the canonical icon renderer and Lucide is the default interface icon set. Astro Icon inlines SVG at build/render time, so ordinary icons do not require client-side JavaScript.

Use Lucide icons through the shared `Icon` component:

```astro
---
import { Icon } from 'astro-icon/components';
---

<Icon name="lucide:arrow-right" size="1em" aria-hidden="true" />
```

Prefer `lucide:*` icons for common interface and semantic needs. Do not paste copied SVG paths into components or add another general-purpose icon library unless the design has a concrete requirement Lucide cannot satisfy. Client logos and bespoke brand artwork remain normal local assets rather than Lucide substitutions.

Decorative icons should be hidden from assistive technology. An icon-only button or link must get its accessible name from the interactive element, for example with `aria-label` or visible/visually-hidden text.

## Accessibility baseline

The starter provides a floor, not a compliance guarantee:

- semantic header/nav/main/footer landmarks;
- keyboard skip link to `#main-content`;
- `aria-current="page"` on the active primary navigation item;
- visible `:focus-visible` treatment;
- reduced-motion handling for smooth scrolling;
- native form controls and labels.

Every client design still needs keyboard, contrast, responsive, zoom, form-error, and screen-reader QA.

## Quality gates

Run the complete verification command before a release:

```bash
npm run verify
```

Equivalent individual gates:

```bash
npm run check
npm test
npm run build
npm run deploy:dry
```

`npm run check` includes Astro diagnostics and the Worker TypeScript check. Never weaken or delete tests simply to make a change pass.

## Cloudflare deployment

Deploy after verification:

```bash
npm run deploy
```

`wrangler.jsonc` sends `/api/*` through the Worker first and serves generated `./dist` files as static assets for everything else.

`wrangler.jsonc` declares `EMAIL_PROVIDER_API_KEY` and `TURNSTILE_SECRET_KEY` as required secrets. Configure their values with the Cloudflare dashboard or Wrangler secret commands. Keep secrets out of `wrangler.jsonc` and Astro's client environment.

## Quality rules

See `AGENTS.md` for the complete contract. At minimum:

1. Keep pages thin.
2. Keep business facts centralized.
3. Use native HTML before JavaScript.
4. Do not add a UI framework without a concrete requirement.
5. Use Astro Icon + Lucide for standard interface icons instead of ad hoc inline SVGs or extra icon libraries.
6. Keep optional integrations centralized.
7. Never expose server secrets.
8. Never make the contact endpoint an arbitrary email relay.
9. Keep vendor-specific email logic behind the provider boundary.
10. Preserve the accessibility and Cloudflare header baselines unless a documented client requirement requires a deliberate change.
11. Run `npm run verify` before deployment.
