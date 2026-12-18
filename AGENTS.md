# قطمة (Qitma) — WebBuilder

> محرّر مواقع ويب عربي/إنجليزي يبني صفحات HTML/CSS/JS حقيقية من عناصر أولية، مع كانفا iframe ومعاينة وتصدير ZIP ونشر محلي.

## Quick Reference

| Action     | Command                                                                           |
| ---------- | --------------------------------------------------------------------------------- |
| Dev        | `npm run dev`                                                                     |
| Build      | `npm run build`                                                                   |
| Test       | `npm test`                                                                        |
| Coverage   | `npm run test:coverage` (gates 97.24% lines / 85.13% branches / 94.73% functions) |
| E2E        | `npm run test:e2e` (Playwright, 121 tests)                                        |
| Lint       | `npm run lint` (zero warnings)                                                    |
| Format     | `npm run format:check` (global Prettier, includes `.cursor/rules/*.mdc`)          |
| Type check | `npx tsc -b` (strict, tests included)                                             |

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

- Max function length: 120 lines (zero functions are over — `storeAssets.test.ts` split in Task 11 fix)
- Max file length: 700 lines (largest: `src/editor/projectJson.test.ts`, 699)
- Max nesting: 4 levels
- Max parameters: 4
- Coverage must not decrease (current: 97.59% lines / 85.15% branches / 95.23% functions, 571 unit tests)
- Zero total lint warnings; `strict` TypeScript is on and type-checks tests too

**Security:** treat imported projects and `#q=` share links as untrusted. Sanitize CSS values and URL schemes, cap payload sizes, and never grant `allow-same-origin` to a sandbox running untrusted project content. Both editor and share canvases use `sandbox="allow-scripts"` without `allow-same-origin`; both communicate through the measured `postMessage` bridge. Import, export, and local upload use the same bounded `isSafeAsset()` gate, which rejects scripted-element and event-handler shapes including UTF-8/UTF-16 BOM forms; this is not a complete SVG/XML sanitizer. A rejected local upload preserves previous asset bytes and name. Persisted trust requires `trustVersion === 1`; legacy/unknown sessions retain content but fail closed. Local project/demo trust is persisted atomically with the first write, while imports remain untrusted.

## Tasks

See [tasks/BACKLOG.md](tasks/BACKLOG.md) for the prioritized backlog and [tasks/README.md](tasks/README.md) for the execution workflow.

## Docs

- [README](README.md)
- [Design spec](docs/specs/2026-10-01-qitma-webbuilder-design.md)
- [Roadmap](docs/ROADMAP.md)
- [UI redesign](docs/UI_REDESIGN.md)
- [Decisions log](docs/DISCUSSIONS.md)
- [Setup](docs/SETUP.md)
