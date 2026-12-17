# قطمة (Qitma) — WebBuilder

> محرّر مواقع ويب عربي/إنجليزي يبني صفحات HTML/CSS/JS حقيقية من عناصر أولية، مع كانفا iframe ومعاينة وتصدير ZIP ونشر محلي.

## Quick Reference

| Action     | Command                                                                  |
| ---------- | ------------------------------------------------------------------------ |
| Dev        | `npm run dev`                                                            |
| Build      | `npm run build`                                                          |
| Test       | `npm test`                                                               |
| Coverage   | `npm run test:coverage` (gates 90% lines / 75% branches / 90% functions) |
| E2E        | `npm run test:e2e` (Playwright)                                          |
| Lint       | `npm run lint`                                                           |
| Format     | `npx prettier --check .`                                                 |
| Type check | `npx tsc -b` (strict, tests included)                                    |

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

- Max function length: 120 lines (zero functions are over — the last four, `DesignPanel`, `renderHtml`'s switch, `LayerRow` and `createProjectActions`, split in E9)
- Max file length: 700 lines (largest: `src/editor/projectJson.test.ts`, 694)
- Max nesting: 4 levels
- Max parameters: 4
- Coverage must not decrease (current: 97.24% lines / 85.11% branches / 94.73% functions)
- No new linter warnings (6 inherited warnings remain); `strict` TypeScript is on and type-checks tests too (B1)

**Security:** treat imported projects and `#q=` share links as untrusted. Sanitize CSS values and URL schemes, cap payload sizes, and never grant `allow-same-origin` to a sandbox running untrusted project content. Both editor and share canvases use `sandbox="allow-scripts"` without `allow-same-origin`; the editor uses the measured postMessage bridge. Import/export reject SVG elements whose local name is `script` (with or without namespace prefix), and imports set and persist `projectTrusted:false` atomically on the first write.

## Tasks

See [tasks/BACKLOG.md](tasks/BACKLOG.md) for the prioritized backlog and [tasks/README.md](tasks/README.md) for the execution workflow.

## Docs

- [README](README.md)
- [Design spec](docs/specs/2026-10-01-qitma-webbuilder-design.md)
- [Roadmap](docs/ROADMAP.md)
- [UI redesign](docs/UI_REDESIGN.md)
- [Decisions log](docs/DISCUSSIONS.md)
- [Setup](docs/SETUP.md)
