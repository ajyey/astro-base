# Public files

Files in this directory are copied verbatim to the built site.

Use `public/` for files that must not be transformed by Astro, such as favicons, site manifests, verification files, and Cloudflare static-asset control files.

`_headers` is part of the canonical platform contract. It supplies conservative security headers and immutable browser caching for fingerprinted `/_astro/*` assets. Do not remove it accidentally when replacing public assets.
