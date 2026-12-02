# قطمة (Qitma) — WebBuilder

> محرّر مواقع ويب يبني HTML/CSS/JS من عناصر أولية، مع كانفا ومعاينة وتصدير ونشر محلي.

## Quick Reference

| Action     | Command                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------- |
| Build      | `npm run build`                                                                                                 |
| Test       | `npm test`                                                                                                      |
| Lint       | `npm run lint`                                                                                                  |
| Format     | `npx prettier --check "src/**/*.{ts,tsx,css}"`                                                                  |
| Type check | `npx tsc -b`                                                                                                    |
| Coverage   | `node --experimental-strip-types --experimental-test-coverage --test src/editor/*.test.ts src/export/*.test.ts` |

Requires Node 22.12+.

## Rules

Read all shared conventions in `.ai/rules/`:

| File                                        | Covers                                                |
| ------------------------------------------- | ----------------------------------------------------- |
| [project.md](../.ai/rules/project.md)       | Structure, modules, dependencies                      |
| [code-style.md](../.ai/rules/code-style.md) | Formatting, naming, imports                           |
| [testing.md](../.ai/rules/testing.md)       | Test framework, coverage                              |
| [security.md](../.ai/rules/security.md)     | Untrusted project data, CSS/URL sanitization, iframes |
| [quality.md](../.ai/rules/quality.md)       | Complexity limits, hotspots                           |
| [deployment.md](../.ai/rules/deployment.md) | Docker, nginx, CI                                     |
| [i18n.md](../.ai/rules/i18n.md)             | Arabic/English, RTL, exported `lang`                  |

## Tasks

See [tasks/BACKLOG.md](../tasks/BACKLOG.md) and [tasks/README.md](../tasks/README.md).

## Critical Rules

- Keep `src/editor/render.ts` the single rendering source of truth.
- Treat imported projects and `#q=` links as untrusted; sanitize CSS values and URL schemes.
- Never combine `allow-scripts` with `allow-same-origin` for untrusted share content.
- Do not fail silently on `localStorage` quota errors.
- Keep functions under 120 lines and files under 700 lines where practical.
