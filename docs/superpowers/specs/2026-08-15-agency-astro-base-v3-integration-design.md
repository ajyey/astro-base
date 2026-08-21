# Agency Astro Base V3 — Factory Integration Design

**Status:** Approved

## Role

`agency-astro-base` is a standalone canonical production platform. It is not vendored into the Prospect Demo Factory.

## Contract

V3 exposes:

```text
starter-metadata.json
schemas/bootstrap-input.schema.json
scripts/bootstrap.mjs
```

The bootstrap accepts either explicit CLI fields or `--config <json>`. The generated client repo records `docs/starter-origin.json` with starter name/version/ref/commit.

## Skill layout

Canonical project skill:

```text
.agents/skills/bootstrap-astro-site/SKILL.md
```

The skill is not copied into client repos because it exists to operate the canonical starter, not the generated site.

## Graduation relationship

Prospect Factory V7:
1. validates the starter metadata/version,
2. builds a graduation/bootstrap manifest,
3. invokes this bootstrap,
4. applies its production-workflow overlay,
5. ports the approved concept intentionally,
6. runs the production verification gates.

The starter owns technical production infrastructure. The prospect concept owns approved visual/content direction.
