# Agency Astro Rules

This repository is the canonical baseline for managed client websites. Preserve these rules unless a client requirement explicitly justifies an exception.

## Architecture
- Astro static-site generation is the default. Do not add SSR/on-demand rendering merely to handle a contact form; `/api/*` belongs in the Cloudflare Worker.
- Keep `src/pages/` thin. Route files compose layouts and sections; substantial markup belongs in components.
- Use `BaseLayout` for document/head concerns and `SiteLayout` for site chrome.
- Centralize client identity/contact details in `src/config/site.ts` and navigation in `src/config/navigation.ts`.
- Put small reusable primitives in `src/components/ui/`, site chrome in `src/components/site/`, substantial page blocks in `src/components/sections/`, forms in `src/components/forms/`, and vendor integrations in `src/components/integrations/`.
- Put reusable TypeScript helpers in `src/lib/`; do not turn config/data/component folders into utility dumping grounds.
- Do not generalize an abstraction until there is a real repeated need. The email-provider boundary is intentionally small: one interface, one selected provider, one provider adapter.

## Front End
- Prefer semantic HTML, native browser behavior, and CSS before JavaScript.
- Do not add React, Vue, Svelte, Tailwind, or another UI/runtime framework without a concrete requirement.
- Use Web Components for isolated client-side behavior that genuinely needs JavaScript.
- Keep CSS split into tokens, reset, global rules, and a small utilities file. Brand a client by changing tokens/components rather than importing a generic design system.
- Use Astro Icon with the Lucide Iconify set as the default interface-icon system. Reference Lucide icons with `lucide:*` names through `Icon` from `astro-icon/components`.
- Prefer Lucide for interface and semantic icons instead of hand-maintained inline SVG markup or additional icon libraries. Use a custom local SVG only when the client brand or design genuinely requires artwork Lucide does not provide.
- Treat purely decorative icons as hidden from assistive technology; icon-only interactive controls still require an accessible name on the control itself.
- Optimize site-content images through Astro assets; use `public/` only for files that must be copied unchanged.
- Use system fonts by default. If the design requires custom fonts, prefer Astro's font API or self-hosted/local assets over raw third-party font snippets.

## Accessibility
- Preserve the keyboard skip link and the `main#main-content` target.
- Primary navigation must expose the active route with `aria-current="page"`.
- Preserve visible keyboard focus treatment.
- Respect `prefers-reduced-motion`; do not introduce nonessential motion that ignores user preferences.
- Use native buttons, links, labels, form controls, headings, and landmarks before ARIA or custom widgets.
- Accessibility is an implementation requirement, not a claim of legal compliance. Test each client design at keyboard, zoom, mobile, contrast, and screen-reader-relevant interaction points.

## SEO
- Every deployable site must have a production `siteConfig.url`.
- Keep the official sitemap integration enabled.
- Generate `robots.txt` from `Astro.site`; do not duplicate the production domain in a static robots file.
- All public pages require a deliberate title and description. Canonical/OG/social metadata is owned by the shared SEO integration.
- JSON-LD must reflect real client facts. Never invent ratings, reviews, prices, addresses, professional credentials, or service areas.
- Use content collections when a site develops a repeated structured content system (for example blog posts, case studies, projects, or a large catalog). Do not add a collection merely for a handful of simple pages/data objects.

## Analytics
- GA4 is optional. Raw analytics snippets never belong in page markup.
- `GA_MEASUREMENT_ID` is the only GA build variable. Invalid/missing values must render no GA scripts.
- Do not put secrets in client/public Astro environment variables.

## Forms & Email
- Public lead forms post to the Cloudflare Worker and require same-origin defense-in-depth checks, a Cloudflare Rate Limiting binding, and server-side field validation.
- Turnstile is incomplete unless the Worker calls Siteverify. Never trust the widget/token client-side alone.
- The browser may provide lead fields only. It must never control notification recipient, sender, arbitrary subject values, or provider credentials.
- The Worker depends on `EmailProvider`, not directly on a vendor API. Provider selection belongs only in `worker/contact/provider.ts`; vendor code belongs under `worker/contact/providers/`.
- Resend is the current provider implementation. Do not spread Resend-specific request shapes, endpoint URLs, or naming outside its adapter and provider-selection documentation/tests.
- `EMAIL_PROVIDER_API_KEY` is intentionally provider-neutral. `CONTACT_FROM_EMAIL` and `CONTACT_RECIPIENT_EMAIL` are server-controlled routing configuration.
- The visitor email may be used only as `Reply-To` after validation.
- `EMAIL_PROVIDER_API_KEY` and `TURNSTILE_SECRET_KEY` are required Worker secrets. Non-secret form routing belongs in `wrangler.jsonc`, never in browser-controlled fields.
- Keep the generic lead form limited to ordinary contact information. Do not collect medical, financial, legal, authentication, government-ID, or similarly sensitive data without a separate reviewed architecture.

## Cloudflare
- New sites deploy with Workers + Static Assets, not Pages.
- Static assets should bypass Worker execution; Worker-first routing is limited to `/api/*` unless there is an explicit reason to expand it.
- Preserve `public/_headers` baseline protections unless a client requirement requires a documented exception.
- Keep long-lived immutable caching on fingerprinted `/_astro/*` assets.
- Do not add a generic CSP blindly. Build a CSP around the actual site's integrations when one is required.
- Production should use a client custom domain. Treat `workers.dev` and public Preview URLs as deliberate preview/development surfaces, not the preferred production address; disable or protect them when appropriate.
- Client domain registration remains client-owned even when the agency manages Cloudflare DNS during care.

## Canonical Starter / Prospect Factory Boundary
- This repository is the canonical **technical production baseline**. Keep it independent from the Prospect Demo Factory repository.
- The starter contract is versioned in `starter-metadata.json`; machine input is defined by `schemas/bootstrap-input.schema.json`.
- The Prospect Demo Factory may invoke `scripts/bootstrap.mjs` during concept graduation. It must pin/validate this starter version rather than use an arbitrary working tree.
- Bootstrapped client repos must keep `docs/starter-origin.json` so the starter version/ref/commit is traceable.
- Prospect concepts provide approved design, content hierarchy, components, tokens, and assets. They do not replace the starter's production Cloudflare Worker, forms/email boundary, SEO/sitemap/robots baseline, analytics integration pattern, headers, or release gates without an explicit scoped reason.
- `.agents/skills/bootstrap-astro-site/` belongs to the canonical starter and is intentionally excluded from generated client repos. Client production skills are supplied by the Prospect Demo Factory graduation overlay.

## Quality Gates
Before declaring a change complete, run:
1. `npm run check`
2. `npm test`
3. `npm run build`
4. `npm run deploy:dry`

`npm run verify` runs the complete release gate in sequence. Do not weaken or delete tests simply to make a change pass.
