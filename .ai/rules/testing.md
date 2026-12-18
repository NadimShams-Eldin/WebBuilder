# Testing Conventions

## Framework

- **Test runner:** Node.js built-in test runner (`node:test`)
- **Assertions:** `node:assert/strict`
- **Type stripping:** `--experimental-strip-types` (requires Node 22.6+; the project targets Node 22.12+)
- **Command:** `npm test`
- **Coverage:** `npm run test:coverage` (Stage 4 floors: 97.24% lines / 85.13% branches / 94.73% functions)

## Test Categories

| Category  | Location                                       | Naming          | Speed                         | Dependencies                         |
| --------- | ---------------------------------------------- | --------------- | ----------------------------- | ------------------------------------ |
| Unit      | `src/editor/*.test.ts`, `src/export/*.test.ts` | `*.test.ts`     | < 100ms                       | Pure functions, fake storage objects |
| Component | Not established                                | —               | —                             | No DOM test runner configured        |
| E2E       | Established: `npm run test:e2e`                | `e2e/*.spec.ts` | 4.0 min (121 tests, 1 worker) | Full app + browser                   |

## Required Tests by Task Type

| Task Type        | Required Tests                                              |
| ---------------- | ----------------------------------------------------------- |
| Bug fix          | Regression test that fails before the fix and passes after  |
| New feature      | Happy path, error path, boundary conditions                 |
| Refactor         | No net decrease in test count or coverage                   |
| Security fix     | Test proving the malicious input is rejected or neutralized |
| Rendering change | Test the generated HTML/CSS string, not a screenshot        |

## Coverage

- **Baseline:** 97.59% lines / 85.15% branches / 95.23% functions (571/571 unit tests, 2026-12-14).
- **No-decrease rule:** every PR must maintain or increase coverage.
- **New code target:** ≥ 90% line coverage for new pure modules.
- **Coverage boundary:** React components lack a DOM runner; the store has targeted unit tests; browser flows use Playwright.
- Coverage gate: `npm run test:coverage` enforces 97.24% lines / 85.13% branches / 94.73% functions and is the command CI runs (B2).

## Test Quality Rules

- One behavior per test.
- Test names: `should {expected behavior} when {condition}`.
- No execution-order dependencies and no shared mutable state.
- Deterministic: no `Date.now()`, no randomness, no network; inject time/storage.
- Prefer real pure functions over mocks. Mock only I/O (`localStorage`, timers, browser APIs).
- For security tests, assert that the dangerous output is absent (e.g. no `</style><script>` and no `href="javascript:"`).

## Do / Don't

| Do                                      | Don't                                      |
| --------------------------------------- | ------------------------------------------ |
| Test generated HTML/CSS for escaping    | Snapshot the whole page without assertions |
| Use fake `Storage` objects              | Touch real `localStorage` in unit tests    |
| Add a regression test for every bug     | Fix a bug without a failing test first     |
| Keep tests deterministic                | Depend on current time or random IDs       |
| Add E2E for add → edit → export → share | Replace unit tests with slow E2E tests     |
