# Changelog

## Unreleased — 2026-08-27
- Added Astro Icon as the canonical icon renderer and Lucide as the default interface icon set.
- Kept the existing vanilla/scoped CSS architecture and explicitly retained Tailwind as a non-default dependency.
- Documented icon selection and accessibility rules for the starter and bootstrap workflow.
- Added architecture assertions for the Astro Icon + Lucide baseline.

## V3 — 2026-08-15
- Standardized the canonical bootstrap skill under `.agents/skills/` and removed `.codex/skills/`.
- Added `starter-metadata.json` and a versioned `schemas/bootstrap-input.schema.json` contract.
- Added `--config`, `--starter-ref`, and `--starter-commit` bootstrap support.
- Every generated client repo now records `docs/starter-origin.json`.
- Starter-only bootstrap skills are excluded from generated client repos.
- Documented the explicit boundary with Prospect Demo Factory V7.
- Preserved the existing Cloudflare Workers, contact form, Turnstile, rate limiting, provider-neutral email, SEO, GA4, headers, and verification baseline.

## V2
- Cloudflare-first production starter with provider-neutral contact email and Resend adapter.
