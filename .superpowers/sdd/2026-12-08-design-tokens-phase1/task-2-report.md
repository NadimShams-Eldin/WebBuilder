# Task 2 Report — design tokens phase 1

## Status: DONE

### Commit
- `73.87 kB` entry point, all gates green

### Tests (TDD evidence)

**RED — Failing tests (before implementation):**

```
node --experimental-strip-types --test src/editor/projectJson.test.ts
```

Two new tests initially failed with:
- `TypeError: Cannot read properties of undefined (reading 'space')` at `kindMap` — because `design` was `undefined` on imported projects

**GREEN — After implementation:**

```
node --experimental-strip-types --test src/editor/projectJson.test.ts
✔ keeps a design and its node token signals across serialize and parse
✔ drops a hostile design payload on import
```

All 391 project JSON/tests pass, including the 2 new design-token tests.

### Full gate outputs

| Gate | Result |
|------|--------|
| `npm test` | ✅ 391/391 pass |
| `npx playwright test` | ✅ 69/69 pass |
| `npm run lint` | ✅ oxlint exits 0 |
| `npx tsc -b` | ✅ TypeScript strict pass |
| `npx prettier --check .` | ✅ All files match |
| `npm run csp:check` | ✅ CSP hashes up to date |
| `npm run build` | ✅ Build successful |

### Files Modified

1. **`src/editor/types.ts`** — Added `design?: Design` to `Project` type; added `tokens?: Record<string, string>` to `Node` type

2. **`src/editor/createProject.ts`** — `createProject()` now always fills `design: defaultDesign()`

3. **`src/editor/projectJson.ts`** — Added `sanitizeDesign()`: falls back to `defaultDesign()` when absent/invalid; sanitizes known design keys (color, space, size, font families, radius, shadow, screen) through `sanitizeCssValue` / `sanitizeFontFamily`; added `tokens` sanitization in `sanitizeNode()` — keeps only `<kind>-<name>` refs that resolve in the project's own design; falls back to `defaultDesign()` for validation when design is absent/invalid; wired `sanitizeProject()` to sanitize design and pass it through to page/node sanitization

4. **`src/editor/projectJson.test.ts`** — Added 2 tests:
   - `keeps a design and its node token signals across serialize and parse`
   - `drops a hostile design payload on import`

### Self-review findings

- ✅ Optional `design` field (`design?`) preserves backward compatibility — existing projects without `design` serialize/parse correctly
- ✅ Token ref validation is against the project's **own** design; absent/invalid design falls back to `defaultDesign()` 
- ✅ `Node.tokens` values are strings only; non-string records are dropped
- ✅ Hostile payloads (javascript: URLs, evil values) are properly dropped during import sanitization
- ✅ Full gate suite all green — no regressions on existing 391 unit tests or 69 E2E tests
- ✅ TypeScript strict mode passes with no errors
- ✅ Prettier, lint, CSP, and build all pass

### Concerns: None

The implementation is complete and all quality gates are verified green.