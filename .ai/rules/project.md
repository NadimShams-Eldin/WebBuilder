# Project Guidelines

## Directory Structure

```
src/
  main.tsx                 # Entry point; chooses editor vs share viewer
  App.tsx                  # Editor shell (default export)
  index.css                # Tailwind entry and global tokens
  blocks/registry.ts       # Block definitions exposed in the left panel
  components/              # React UI (PascalCase.tsx, hooks useX.ts)
  editor/                  # Pure logic, data model, Zustand store, tests
  export/                  # ZIP/site export (site.ts, zip.ts)
  view/SiteViewer.tsx      # Read-only published/share viewer
docs/                      # Arabic product docs, roadmap, decisions
public/demo/               # Demo project JSON and static assets
scripts/                   # Cross-platform dev/build/check helpers
docker/                    # nginx config used by the production image
```

## Module Organization

- Put framework-free logic in `src/editor/`. It must not import from `src/components/`.
- Put React UI in `src/components/`. Components may import from `src/editor/`, never the reverse.
- `src/editor/render.ts` is the single source of truth for generated HTML/CSS/JS. Do not duplicate rendering rules in components, preview, export, or viewer code.
- Keep persistence in `src/editor/persist.ts` and sharing in `src/editor/share.ts`; do not write `localStorage` directly from components.
- Keep project JSON validation in `src/editor/projectJson.ts`. Every external project (import, share link, persisted session) must pass through it.
- Co-locate tests with the module they cover: `foo.ts` + `foo.test.ts`.
- Prefer direct imports (`./tree.ts`) over the `src/editor/index.ts` barrel to avoid cycles.

## Naming Conventions

### Files

- Logic modules: `camelCase.ts` — `projectJson.ts`, `createNode.ts`.
- React components: `PascalCase.tsx` — `LeftPanel.tsx`, `SiteViewer.tsx`.
- Hooks: `useX.ts` — `useI18n.ts`, `useTimelineScrub.ts`.
- Tests: `*.test.ts`, colocated.

### Symbols

- Functions and variables: `camelCase`.
- Types and interfaces: `PascalCase`.
- Constants: `UPPER_SNAKE_CASE` — `NODE_TYPES`, `MAX_ASSET_BYTES`.
- i18n keys: dot-separated — `header.preview`, `error.publish.quota`.
- Generated CSS classes: `q-{nodeId}`; generated data attributes: `data-qid`, `data-qtype`, `data-qanim`.
- Storage keys: `qitma-*` — `qitma-project`, `qitma-layout`, `qitma-chrome`.

## Configuration

- There are no environment variables. Runtime preferences live in `localStorage` under the `qitma-*` keys.
- Keep UI preferences (`qitma-layout`, `qitma-workspaces`, `qitma-chrome`) separate from the project (`qitma-project`).
- Never store secrets in the project or in `localStorage`.
- The toolchain requires Node 22.12+ (Node 20 cannot run the `--experimental-strip-types` test command).

## Dependencies

- Keep the dependency set small; `package-lock.json` is committed and CI uses `npm ci`.
- Before adding a dependency, check:
  - Does an existing dependency already cover the need?
  - Is it actively maintained?
  - What is the bundle-size impact?
  - Is the license compatible?
  - How many transitive dependencies does it add?
- Run `npm audit --omit=dev` before releases; this is the release acceptance gate. A full `npm audit` may be recorded as supplemental evidence only.

## Do / Don't

| Do                                                        | Don't                                              |
| --------------------------------------------------------- | -------------------------------------------------- |
| Keep rendering in `render.ts`                             | Reimplement HTML/CSS generation in a component     |
| Validate every imported project through `sanitizeProject` | Trust JSON, share links, or `localStorage` blindly |
| Use `qitma-*` keys for preferences                        | Mix layout preferences into the project object     |
| Prefer named exports                                      | Add default exports outside the root `App`         |
| Add a test beside the module                              | Create a parallel `tests/` tree for unit tests     |
