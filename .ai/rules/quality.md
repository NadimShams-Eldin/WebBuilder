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

- **Baseline:** 97.59% lines / 85.15% branches / 95.23% functions (571/571 unit tests, 2026-12-14).
- **No-decrease rule:** every PR.
- **New code target:** ≥ 90% lines.
- React components lack a DOM runner; the store has targeted unit tests; browser flows use Playwright.

## Documentation Requirements

- Always document: exported public functions with side effects, security decisions, non-obvious data migrations.
- Never document: obvious assignments, generated code, or code that should be renamed instead.
- Comment format: a short sentence above the declaration; explain "why" for security/persistence code.

## Hotspot Tracking

| File                           | Issue                                                                | Lines | Target Task            |
| ------------------------------ | -------------------------------------------------------------------- | ----- | ---------------------- |
| `src/editor/store.ts`          | Composes eight action slices; creator callback 117 non-comment lines | 314   | Done (E9)              |
| `src/editor/i18n.ts`           | Dictionaries moved to `locales/ar.ts`, `locales/en.ts`               | 12    | Done (E9)              |
| `src/editor/demoProject.ts`    | Builders moved to `demoSections.ts`                                  | 47    | Done (E9)              |
| `src/components/LeftPanel.tsx` | Split into Tabs / Body / Fields                                      | 45    | Done (E9)              |
| `src/components/Canvas.tsx`    | Measurement moved to `useCanvasMeasurement`                          | 133   | Done (E9)              |
| `src/editor/storeNodes.ts`     | `createNodeActions` split by block responsibility                    | 260   | Done (E9)              |
| `src/editor/projectJson.ts`    | Untrusted JSON boundary                                              | 456   | A1, B1                 |
| `src/editor/persist.ts`        | Persistence and quota handling                                       | 96    | A2                     |
| `src/editor/render.ts`         | Generated HTML/CSS/JS generator; under the limit                     | 572   | Under the limit; watch |

No function in `src/` exceeds the 120-line limit. The largest source/test file is
`src/editor/projectJson.test.ts` at 699 lines; every file remains under 700.

## Do / Don't

| Do                                        | Don't                                                         |
| ----------------------------------------- | ------------------------------------------------------------- |
| Keep new functions under 120 lines        | Add another branch to the 117-non-comment-line store callback |
| Extract pure helpers from components      | Put business rules inside JSX                                 |
| Measure coverage before and after         | Claim UI coverage from logic tests                            |
| Update the hotspot table when you fix one | Leave stale targets                                           |
