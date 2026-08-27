---
name: bootstrap-astro-site
description: Use when creating a new production client website from the canonical agency Astro starter or when a graduation workflow needs the starter bootstrap contract.
---

# Bootstrap Astro Client Site

Use this skill when creating a new client website from the agency's canonical Astro starter. The template is the implementation source of truth; this skill is the procedure for applying client identity and safely configuring integrations.

## Required architecture

Preserve `AGENTS.md`. In particular:

- Astro static generation is the default.
- Do not add React, Vue, Svelte, Tailwind, or another UI framework unless a client requirement justifies it.
- Prefer native HTML and CSS; use a Web Component only for isolated client behavior.
- Use Astro Icon + Lucide (`lucide:*`) for ordinary interface icons. Do not introduce copied inline SVG paths or another general-purpose icon library without a concrete design requirement.
- Keep route files thin and compose layouts/sections/components.
- Cloudflare Workers + Static Assets is the deployment target.
- Preserve the baseline Cloudflare `_headers`, skip navigation, current-page navigation semantics, focus styling, and reduced-motion handling.
- Cloudflare Turnstile protects public lead forms and must be verified server-side.
- Email delivery goes through the generic `EmailProvider` boundary. Resend is the current managed adapter, not a dependency that should leak through the rest of the site.
- `from`, `to`, and message routing remain server controlled. A visitor email may only become `Reply-To` after validation.
- GA4 is optional. No valid `GA_MEASUREMENT_ID` means no GA script.
- Do not collect sensitive medical, financial, government-ID, authentication, or similarly regulated data through the generic contact form.

## 1. Collect site inputs

Before bootstrapping, determine:

- Legal/display business name.
- Short brand name if different.
- Canonical production URL.
- NPM package slug and Cloudflare Worker slug.
- Concise default site description.
- Public business phone/email/address information approved for publication.
- Primary navigation and required pages.
- Client lead-notification recipient email. This is runtime infrastructure, not browser data.
- Agency-controlled transactional sender address/display name.
- Whether GA4 is enabled and, if so, the client-owned measurement ID.
- Production hostname(s) that Turnstile should accept.

Do not invent missing business facts. Placeholder content must not survive production launch.

## 2. Bootstrap from the canonical repository

From the canonical starter repository, run:

```bash
node scripts/bootstrap.mjs ../client-site \
  --name "Client Business" \
  --short-name "Client" \
  --url "https://www.client.com" \
  --package "client-site" \
  --worker "client-site" \
  --description "Concise description of the business and audience." \
  --email "info@client.com" \
  --phone "(555) 555-0100" \
  --city "Town" \
  --region "NJ" \
  --country "US" \
  --recipient-email "leads@client.com" \
  --from-email "Website Leads <leads@notify.youragency.com>"
```

The target directory must be outside the canonical starter and empty. The bootstrap intentionally excludes `.git`, dependency/build output, local secret files, canonical Superpowers design/implementation documents, and this starter-only bootstrap skill.

For factory-driven graduation, prefer the versioned JSON contract:

```bash
npm run bootstrap -- ../client-site \
  --config /absolute/path/to/bootstrap-input.json \
  --starter-ref v3.0.0 \
  --starter-commit <commit-if-known>
```

The config schema is `schemas/bootstrap-input.schema.json`. The generated client repo writes `docs/starter-origin.json`; preserve it so the production site's starter lineage is auditable.

## 3. Configure the client-facing site

Review and update at minimum:

- `src/config/site.ts`
- `src/config/navigation.ts`
- `src/pages/`
- `src/components/sections/`
- `src/styles/tokens.css`
- Lucide icon choices used by components, keeping `astro-icon` as the renderer
- favicon/social image assets as appropriate

Centralize reusable business facts in `src/config/site.ts`; do not scatter phone numbers, addresses, or business identity through page markup.

Make page metadata specific. Verify canonicals, descriptions, social metadata, structured data when justified, `robots.txt`, and sitemap output.

If the site develops a repeated content system (blog, case studies, project portfolio, large staff/service catalog), use a typed Astro content collection rather than proliferating ad hoc file imports. Do not add content collections to simple brochure sites without a real need.

## 4. Configure managed integrations

### Build-time public variables

Use `.env` locally and Cloudflare build variables in production:

```text
GA_MEASUREMENT_ID=G-XXXXXXXXXX   # optional
TURNSTILE_SITE_KEY=...           # required when the contact form is enabled
```

Never put secrets in variables exposed to Astro's client environment.

### Worker secrets / server configuration

`wrangler.jsonc` is the source of truth for non-secret Worker configuration. The bootstrap writes the site name, client recipient, agency sender, Turnstile hostname/action, and a deterministic per-site rate-limit namespace there.

Keep `.dev.vars` limited to the required local secrets:

```text
EMAIL_PROVIDER_API_KEY=...
TURNSTILE_SECRET_KEY=...
```

Production uses the same two Cloudflare Worker secret names. `wrangler.jsonc` declares them under `secrets.required`, so missing production secrets block deployment. Never put either value in `vars` or Astro's public environment.

For Managed Website Care, Resend is the current provider selected in `worker/contact/provider.ts`. Use the agency-controlled sending domain and prefer a separate sending-only provider API key per client Worker for revocation/isolation.

The generic secret/config names are deliberate. If the agency later changes transactional providers, the form and Worker workflow must remain stable; add/replace the provider adapter instead of renaming provider concepts throughout the codebase.

The baseline also includes a Cloudflare Rate Limiting binding (10 submissions per 60 seconds) as defense in depth in addition to Turnstile. The bootstrap derives a namespace from the Worker name; override it with `--rate-limit-namespace` when the agency maintains an explicit namespace registry.

## 5. Customize the contact workflow safely

The baseline form is intended for ordinary lead generation: name, email, optional phone, and a message.

If a client needs extra fields:

1. Update the HTML form constraints.
2. Update `worker/contact/types.ts`.
3. Write failing validation/email tests first.
4. Update `worker/contact/validation.ts` and email rendering.
5. Keep the email recipient and sender server-side.
6. Re-run all quality gates.

Do not turn `/api/contact` into a generic mail relay. Do not allow the request payload to set `to`, `from`, or arbitrary email headers.

## 6. Changing email providers

Do not add a multi-provider runtime switch unless the business actually needs simultaneous provider support.

To replace Resend as the agency standard:

1. Implement `EmailProvider` in `worker/contact/providers/<provider>.ts`.
2. Update only `worker/contact/provider.ts` to select the new adapter.
3. Keep `EMAIL_PROVIDER_API_KEY`, `CONTACT_FROM_EMAIL`, and `CONTACT_RECIPIENT_EMAIL` as the generic runtime contract unless the new provider genuinely requires additional configuration.
4. Add provider-specific adapter tests.
5. Update README/AGENTS/operational documentation and provider setup instructions.
6. Run the full quality gates.

Do not rewrite the Astro form, validation, Turnstile, rate limiting, or email rendering simply because the delivery vendor changed.

## 7. Cloudflare/security baseline

Preserve `public/_headers`. It adds conservative static-response security headers and immutable browser caching for fingerprinted Astro assets.

Do not paste a one-size-fits-all CSP into the starter. If a client requires CSP, construct it after inventorying all first- and third-party scripts/frames/connections (for example GA4, Turnstile, maps, scheduling, chat).

Use a custom domain for production. Decide intentionally whether `workers.dev` and public Preview URLs remain enabled after launch; disable them or protect previews with Cloudflare Access when public preview access is unnecessary.

## 8. Quality gates

Before calling a bootstrap complete, run:

```bash
npm run verify
```

This covers Astro/Worker checks, tests, production build, and Wrangler deployment validation.

Also inspect generated `dist/` and confirm:

- `robots.txt` exists and points at the production sitemap.
- `sitemap-index.xml` exists.
- Important pages have one title, a meta description, and the correct canonical.
- No example-domain/business placeholder survives.
- GA scripts are absent when GA4 is not configured.
- Static pages do not gain unnecessary client JavaScript.
- The contact form only becomes enabled with a configured Turnstile site key.
- `_headers` is present in build output.

Do not deploy when any quality gate fails.

## 9. Production setup

Deploy through the agency's standard Cloudflare workflow. Configure the custom domain/DNS deliberately, preserving unrelated records such as existing business email.

The client retains ownership of business assets such as the domain registration, GA4/Search Console properties, branding, and business email. Agency-managed Cloudflare runtime, Turnstile configuration, and transactional-email delivery are service infrastructure while Managed Website Care is active.

## 10. Handoff/offboarding

A website purchase or managed-service offboarding must not leave the client permanently dependent on agency-only secrets without an active service relationship. Migrate the deployment/form/email infrastructure to the agreed client-owned destination and follow the agency offboarding SOP.
