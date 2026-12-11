# SDD ledger — 2026-12-12 — backlog Future Work #4: `Project.language` independent of `theme.direction`

## The finding

C3's temporary fix derived the exported page's `lang` from the theme
direction (`rtl` → `ar`, `ltr` → `en`) and recorded the real fix as future
work. A partial `language` field exists (optional on the type, sanitized on
import, preferred by the renderer), but three gaps keep the derivation alive:

1. `createProject` never writes a language, so every new project lacks one.
2. The importer keeps an absent language `undefined` instead of upgrading it,
   so old files keep hitting the direction fallback forever.
3. `projectLang` in `render.ts` still derives from direction as its fallback.

The product has no theme editor at all (no UI writes `theme.direction`), so
the honest scope is the schema and the generator: a language is written on
creation, upgraded on import, and the renderer stops deriving. A user sets the
content language through JSON import (or the future theme editor); the editor
UI locale (`chromePrefs.locale`) stays a separate concern, as C3 required.

## Rulings

- The upgrade is documented as a migration in the importer: an absent language
  becomes the direction's language (`rtl` → `ar`, `ltr` → `en`), so every
  parsed project carries an explicit one.
- The schema version stays 1: the upgrade is backward compatible and adds no
  new required input.
- `projectLang` keeps one defensive fallback (`?? 'ar'`) for in-memory objects
  built by tests, but it no longer reads the direction.
- E2E pins the case C3 flagged as wrong: a project with `language: 'en'` and
  `direction: 'rtl'` renders `lang="en" dir="rtl"`.

## Tasks

1. Importer upgrade (projectJson) + test.
2. `createProject`/`demoProject` write the language + test.
3. `render.ts` stops deriving + test (LTR layout with an Arabic project).
4. `.ai/rules/i18n.md` records the final rule instead of C3's temporary one.
5. E2E pin + full gates.

## Gates (controller-run, never claimed)

`npm test && npm run test:e2e && npm run lint && npx tsc -b && npx prettier --check . && npm run csp:check && npm run build` (+ `npm run test:coverage`, the no-decrease gate).