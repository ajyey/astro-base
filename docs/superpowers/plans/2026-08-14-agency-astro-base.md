# Agency Astro Base Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a verified, Cloudflare-first Astro starter and Codex bootstrap skill for reusable managed local-business websites.

**Architecture:** Astro statically generates the website while a small Cloudflare Worker handles `/api/contact` and delegates all other requests to static assets. Cross-client invariants live in shared layouts, SEO/integration components, Worker modules, tests, AGENTS.md, and the Codex skill; client identity and content remain typed configuration/data.

**Tech Stack:** Astro 7, TypeScript, vanilla CSS, Node test runner, Cloudflare Workers + Static Assets/Turnstile, Resend HTTP API, `@astrojs/sitemap`, Wrangler.

## Global Constraints
- Static-first SSG; no UI framework by default.
- Cloudflare Workers + Static Assets is the deployment standard.
- Vanilla CSS and native HTML are preferred over framework/client JavaScript.
- GA4 is opt-in and emits no scripts without a valid configured ID.
- Turnstile requires server-side Siteverify validation.
- Resend sender/recipient routing is server controlled.
- Secrets never appear in public Astro environment variables or committed files.
- Client domain/analytics/business assets remain client-owned; agency managed infrastructure is replaceable during offboarding.

---

### Task 1: Repository contract and architecture smoke tests
**Files:** Create `package.json`, `tsconfig.json`, `.gitignore`, `.env.example`, `.dev.vars.example`, `AGENTS.md`, `tests/architecture.test.mjs`.
**Interfaces:** Produces the repository paths and scripts all later tasks must satisfy.
- [ ] Write architecture tests for required directories/files and prohibited framework dependencies.
- [ ] Run tests and verify they fail because the starter files are absent.
- [ ] Add the minimum repository/configuration files.
- [ ] Re-run the architecture tests.

### Task 2: Typed site configuration, sitemap, robots and SEO shell
**Files:** Create `astro.config.ts`, `src/config/types.ts`, `src/config/site.ts`, `src/config/navigation.ts`, `src/lib/seo.ts`, `src/components/integrations/seo/Seo.astro`, `src/components/integrations/seo/StructuredData.astro`, `src/pages/robots.txt.ts`, `src/layouts/BaseLayout.astro`, `src/layouts/SiteLayout.astro`, `tests/seo.test.mjs`.
**Interfaces:** Produces `siteConfig`, `navigation`, `buildPageTitle()`, `serializeJsonLd()` and layout props consumed by routes.
- [ ] Write failing pure tests for page-title and JSON-LD serialization plus source-level SEO conventions.
- [ ] Run tests and confirm expected failures.
- [ ] Implement typed config and SEO modules/layouts.
- [ ] Re-run tests.

### Task 3: Optional GA4 integration
**Files:** Create `src/components/integrations/analytics/GoogleAnalytics.astro`; modify `astro.config.ts`, `src/layouts/BaseLayout.astro`; create `tests/analytics.test.mjs`.
**Interfaces:** Public build variable `GA_MEASUREMENT_ID`; invalid/missing IDs render no GA snippet.
- [ ] Write failing source-level tests for typed env schema and centralized GA placement.
- [ ] Run and confirm failure.
- [ ] Implement the opt-in component based on the audited Forge component.
- [ ] Re-run tests.

### Task 4: Generic website shell and styles
**Files:** Create `src/styles/{tokens,reset,global,utilities}.css`, `src/components/ui/Container.astro`, `src/components/site/{Header,Footer}.astro`, `src/components/sections/Hero.astro`, `src/pages/index.astro`, `src/pages/contact.astro`.
**Interfaces:** Produces accessible generic pages and reusable site chrome without client framework JS.
- [ ] Add architecture assertions that route files stay composition-oriented and styles are split by responsibility.
- [ ] Run failing tests.
- [ ] Implement the minimal shell/components/styles.
- [ ] Re-run tests.

### Task 5: Contact validation and safe email rendering
**Files:** Create `worker/contact/types.ts`, `worker/contact/validation.ts`, `worker/contact/email.ts`, `tests/contact-validation.test.ts`, `tests/contact-email.test.ts`.
**Interfaces:** `parseContactSubmission(input) -> ParseContactResult`; `renderLeadEmail(lead, siteName) -> {subject,text,html}`.
- [ ] Write failing behavior tests for valid/invalid submissions, honeypot rejection, field limits, HTML escaping and subject generation.
- [ ] Run with Node type stripping and verify red state.
- [ ] Implement minimal pure TypeScript modules.
- [ ] Re-run tests and refactor only while green.

### Task 6: Turnstile verification and Resend provider adapter
**Files:** Create `worker/contact/turnstile.ts`, `worker/contact/providers/resend.ts`, `tests/turnstile.test.ts`, `tests/resend.test.ts`.
**Interfaces:** `verifyTurnstile(options) -> Promise<TurnstileResult>` with injected fetch; `buildResendRequest(...)` produces fixed API request data.
- [ ] Write failing tests for Siteverify request composition, hostname/action enforcement and fixed Resend sender/recipient/reply-to payload.
- [ ] Verify expected failures.
- [ ] Implement with Web Platform `fetch`; do not add an email SDK dependency.
- [ ] Re-run tests.

### Task 7: Cloudflare contact Worker and form Web Component
**Files:** Create `worker/index.ts`, `src/components/integrations/turnstile/Turnstile.astro`, `src/components/forms/ContactForm.astro`, `src/scripts/contact-form.ts`, `wrangler.jsonc`, `tests/worker-source.test.mjs`.
**Interfaces:** `POST /api/contact`; Worker env contains `EMAIL_PROVIDER_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_RECIPIENT_EMAIL`, `SITE_NAME`, `TURNSTILE_SECRET_KEY`, optional `TURNSTILE_HOSTNAMES`, optional `TURNSTILE_ACTION`, and static asset binding `ASSETS`.
- [ ] Write source/contract tests ensuring server-controlled email routing and `/api/*` Worker-first routing.
- [ ] Run and verify failures.
- [ ] Implement Worker route and progressive form enhancement.
- [ ] Re-run tests.

### Task 8: Bootstrap automation and Codex skill
**Files:** Create `scripts/bootstrap.mjs`, `.agents/README.md`, `.agents/skills/bootstrap-astro-site/SKILL.md`, `tests/bootstrap.test.mjs`, `README.md`.
**Interfaces:** `node scripts/bootstrap.mjs --target <dir> --name <business> --url <https-url> [--package <slug>] [--worker <slug>]`.
- [ ] Write failing bootstrap test using a temp destination.
- [ ] Verify failure.
- [ ] Implement copy/exclusion/config replacement behavior and skill instructions.
- [ ] Re-run tests and verify the generated repo does not copy build artifacts or the canonical design/plan docs.

### Task 9: Verification
**Files:** No production changes unless verification finds a defect.
- [ ] Run all Node tests.
- [ ] Run TypeScript checks available without package installation for Worker/pure modules.
- [ ] Run `npm install`, `npm run check`, `npm run build`, and `npm run deploy:dry` if package registry access is available.
- [ ] If registry access is unavailable, record that limitation explicitly and verify package versions/documented commands against current official Astro/Cloudflare/Resend sources.
- [ ] Create a ZIP artifact containing the complete starter and skill.
