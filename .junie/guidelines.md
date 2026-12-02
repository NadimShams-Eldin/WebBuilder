# Project Guidelines

Coding conventions are in `.ai/rules/`. Read all files in that directory before changing code.

- `.ai/rules/project.md` — structure, modules, dependencies
- `.ai/rules/code-style.md` — formatting, naming, imports
- `.ai/rules/testing.md` — test runner, coverage policy
- `.ai/rules/security.md` — untrusted project data, CSS/URL sanitization, iframes
- `.ai/rules/quality.md` — complexity limits, hotspots
- `.ai/rules/deployment.md` — Docker, nginx, CI
- `.ai/rules/i18n.md` — Arabic/English, RTL, exported language

## Quick Reference

| Action       | Command                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Build        | `npm run build`                                                                                                 |
| Test         | `npm test`                                                                                                      |
| Lint         | `npm run lint`                                                                                                  |
| Format check | `npx prettier --check "src/**/*.{ts,tsx,css}"`                                                                  |
| Type check   | `npx tsc -b`                                                                                                    |
| Coverage     | `node --experimental-strip-types --experimental-test-coverage --test src/editor/*.test.ts src/export/*.test.ts` |

Tasks: `tasks/BACKLOG.md`.
