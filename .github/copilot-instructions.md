# Project Instructions

Coding conventions are in `.ai/rules/`. Read these files before changing code:

- `.ai/rules/project.md` — structure, modules, dependencies
- `.ai/rules/code-style.md` — formatting, naming, imports
- `.ai/rules/testing.md` — test runner, coverage policy
- `.ai/rules/security.md` — untrusted project data, CSS/URL sanitization, iframe messaging
- `.ai/rules/quality.md` — complexity limits, hotspots
- `.ai/rules/deployment.md` — Docker, nginx, CI
- `.ai/rules/i18n.md` — Arabic/English, RTL, exported language

## Critical Rules

- Run `npx prettier --write` on changed files before committing.
- Zero linter warnings (`npm run lint`).
- All new pure logic needs tests; coverage must not decrease.
- Max function length 120 lines; max file length 700 lines.
- Keep `src/editor/render.ts` the single generator for HTML/CSS/JS.
- Never trust imported JSON or `#q=` share payloads; sanitize CSS values and URL schemes.
- Never use `allow-same-origin` for a sandbox that runs untrusted project content.
- Surface `localStorage` quota failures; never lose user work silently.

## Commands

| Action     | Command                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------- |
| Dev        | `npm run dev`                                                                                                   |
| Build      | `npm run build`                                                                                                 |
| Test       | `npm test`                                                                                                      |
| Lint       | `npm run lint`                                                                                                  |
| Type check | `npx tsc -b`                                                                                                    |
| Coverage   | `node --experimental-strip-types --experimental-test-coverage --test src/editor/*.test.ts src/export/*.test.ts` |

Tasks: `tasks/BACKLOG.md`.
