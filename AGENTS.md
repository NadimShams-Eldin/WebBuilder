# قطمة (Qitma) — WebBuilder

> محرّر مواقع ويب عربي/إنجليزي يبني صفحات HTML/CSS/JS حقيقية من عناصر أولية، مع كانفا iframe ومعاينة وتصدير ZIP ونشر محلي.

## Quick Reference

| Action     | Command                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------- |
| Dev        | `npm run dev`                                                                                                   |
| Build      | `npm run build`                                                                                                 |
| Test       | `npm test`                                                                                                      |
| Lint       | `npm run lint`                                                                                                  |
| Format     | `npx prettier --check "src/**/*.{ts,tsx,css}"`                                                                  |
| Type check | `npx tsc -b`                                                                                                    |
| Coverage   | `node --experimental-strip-types --experimental-test-coverage --test src/editor/*.test.ts src/export/*.test.ts` |

Requires Node 22.12+.

## Architecture

React 19 + Vite 8 + TypeScript 6 + Tailwind 4 + Zustand 5. Pure editor logic and the data model live in `src/editor/`; React UI lives in `src/components/`. `src/editor/render.ts` is the single HTML/CSS/JS generator used by the canvas, preview, ZIP export, and share viewer. Project JSON is validated by `src/editor/projectJson.ts` before use; persistence and sharing are isolated in `persist.ts` and `share.ts`.

## Rules

All conventions are in `.ai/rules/`:

- [Project Structure](.ai/rules/project.md)
- [Code Style](.ai/rules/code-style.md)
- [Testing](.ai/rules/testing.md)
- [Security](.ai/rules/security.md)
- [Quality](.ai/rules/quality.md)
- [Deployment](.ai/rules/deployment.md)
- [Internationalization](.ai/rules/i18n.md)

Read the relevant rule files before changing code.

## Quality Standards

Before every commit, run all quality checks. Key limits:

- Max function length: 120 lines
- Max file length: 700 lines
- Max nesting: 4 levels
- Max parameters: 4
- Coverage must not decrease (baseline: 94.73% lines for tested logic)
- Zero linter warnings; `strict` TypeScript is the target (task B1)

**Security:** treat imported projects and `#q=` share links as untrusted. Sanitize CSS values and URL schemes, and never grant `allow-same-origin` to a sandbox running untrusted project content.

## Tasks

See [tasks/BACKLOG.md](tasks/BACKLOG.md) for the prioritized backlog and [tasks/README.md](tasks/README.md) for the execution workflow.

## Docs

- [README](README.md)
- [Design spec](docs/specs/2026-10-01-qitma-webbuilder-design.md)
- [Roadmap](docs/ROADMAP.md)
- [UI redesign](docs/UI_REDESIGN.md)
- [Decisions log](docs/DISCUSSIONS.md)
- [Setup](docs/SETUP.md)
