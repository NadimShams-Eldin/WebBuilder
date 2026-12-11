# Code Quality

## Complexity Limits

| Metric                | Limit           | How to Fix                                               |
| --------------------- | --------------- | -------------------------------------------------------- |
| Function length       | 120 lines       | Extract helpers or split the store into slices           |
| File length           | 700 lines       | Split by responsibility (model, operations, persistence) |
| Nesting depth         | 4 levels        | Use early returns and extracted predicates               |
| Function parameters   | 4               | Use an options object                                    |
| Cyclomatic complexity | 10 per function | Extract branches into named helpers                      |

These are targets. Current hotspots are listed below; do not make them worse.

## Reducing Cognitive Complexity

### Early returns instead of nesting

```ts
// BAD — src/editor/projectJson.ts pattern
if (isRecord(value)) {
  if (Array.isArray(value.pages)) {
    if (value.pages.length > 0) {
      // deep work
    }
  }
}

// GOOD
if (!isRecord(value)) return null
if (!Array.isArray(value.pages)) return null
// continue with a flat flow
```

### Extract complex conditions

```ts
// BAD
if (typeof value === 'string' && value.length > 0 && !value.startsWith('javascript:'))
  // GOOD
  const isSafeHref =
    typeof value === 'string' && value.length > 0 && !value.startsWith('javascript:')
if (isSafeHref) {
  /* ... */
}
```

## Automated Tooling

### Formatter

- Prettier 3.9; config `.prettierrc.json`.
- Run on changed files only; task D1 normalizes the repository and adds the CI gate.

### Linter

- oxlint 1.81; config `.oxlintrc.json`; command `npm run lint`.
- Zero-warning policy. Suppression needs a reason comment.

### Type Checker

- TypeScript 6; `npx tsc -b`.
- `strict` is enabled (B1) and type-checks tests through `tsconfig.test.json`; CI runs `npm run test:coverage` and `npm run test:e2e` (B2/C1).

## Coverage Policy

- **Baseline:** 94.73% lines / 79.82% branches / 93.42% functions (logic modules only).
- **No-decrease rule:** every PR.
- **New code target:** ≥ 90% lines.
- UI components and `src/editor/store.ts` are currently untested; E2E is task C1.

## Documentation Requirements

- Always document: exported public functions with side effects, security decisions, non-obvious data migrations.
- Never document: obvious assignments, generated code, or code that should be renamed instead.
- Comment format: a short sentence above the declaration; explain "why" for security/persistence code.

## Hotspot Tracking

| File                           | Issue                                                  | Lines | Target Task            |
| ------------------------------ | ------------------------------------------------------ | ----- | ---------------------- |
| `src/editor/store.ts`          | Composes eight action slices; creator callback 289 ln  | 289   | Done (E9)              |
| `src/editor/i18n.ts`           | Dictionaries moved to `locales/ar.ts`, `locales/en.ts` | 14    | Done (E9)              |
| `src/editor/demoProject.ts`    | Builders moved to `demoSections.ts`                    | 46    | Done (E9)              |
| `src/components/LeftPanel.tsx` | Split into Tabs / Body / Fields                        | 45    | Done (E9)              |
| `src/components/Canvas.tsx`    | Measurement moved to `useCanvasMeasurement`            | 95    | Done (E9)              |
| `src/editor/storeNodes.ts`     | `createNodeActions` split by block responsibility      | 213   | Done (E9)              |
| `src/editor/projectJson.ts`    | Untrusted JSON boundary; branch coverage 57.78%        | 253   | A1, B1                 |
| `src/editor/persist.ts`        | Quota handling is silent; branch coverage 42.86%       | 68    | A2                     |
| `src/editor/render.ts`         | Largest file (blocks split into renderBlocks.ts)       | 607   | Under the limit; watch |

No function in `src/` exceeds the 120-line limit, and no file exceeds 700
lines (E9 closed it 2026-12-12, measured). Test files count toward the 700
limit: the render and projectJson suites split into four and three files.

## Do / Don't

| Do                                        | Don't                                             |
| ----------------------------------------- | ------------------------------------------------- |
| Keep new functions under 120 lines        | Add another branch to the 663-line store callback |
| Extract pure helpers from components      | Put business rules inside JSX                     |
| Measure coverage before and after         | Claim UI coverage from logic tests                |
| Update the hotspot table when you fix one | Leave stale targets                               |
