# Adobe Bridge (Design Import) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the editor import the `theme.css` `@theme` block that the Web-Ready Sizer v3 Illustrator extension writes, turning its Tailwind-v4 vocabulary into the project's design scales.

**Architecture:** One pure editor module parses the `@theme` block into a partial Design and merges it into the live design (replacing the kinds the file carries); the file menu gains an "import design" entry whose hidden `.css` input routes through a store action into that merge. No renderer change: the design head and the inspector already consume the scales.

**Tech Stack:** React 19 + TypeScript 6 + Zustand 5, node:test for unit tests, Playwright for E2E. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-11-adobe-bridge-design.md` (approved 2026-12-11).

## Global Constraints

- The tool's real output format is the contract: `@theme { --color-<name>: #hex; --font-<name>: stack; --text-<name>: Nrem; --radius-<n>: Npx; --spacing-space-<n>: Nrem; }`.
- Merge semantics: the kinds the file carries REPLACE those scales in the design; kinds it omits stay untouched. No import ever clears a whole design.
- Every value passes the existing sanitizers (colors through the color allowlist, numbers within the ceilings, names through `sanitizeId`), and the array-length caps hold.
- No new dependencies; the tool itself is not modified (it lives outside the repo).
- Every task ends with the full gate set green: `npm test && npm run test:e2e && npm run lint && npx tsc -b && npx prettier --check . && npm run csp:check && npm run build`.

## Review Focus

- **A file with no `@theme` block** (a random stylesheet): the import is refused with a clear message and the project's design is untouched.
- **A hostile file**: values past the numeric ceilings, hostile names (`--color-a{b}`, `--color-x: url(javascript:…)`), thousands of entries — none reach the design and nothing crashes.
- **A partial file** (only colors): only the color scale is replaced; text/space/radius/font keep their current values.
- **A font stack**: `--font-sans: "Noto Sans", sans-serif` becomes the families entry `['"Noto Sans"', 'sans-serif']` and a font-face in the head still emits.
- **Re-importing the same file**: idempotent — the design is byte-identical after a second import.

---

### Task 1: The parser and the merge (pure)

**Files:**

- Create: `src/editor/designImport.ts`
- Test: `src/editor/designImport.test.ts`

**Interfaces:**

- Consumes: `Design`, `DesignKind` from `./designTokens.ts`; the sanitizers from `./sanitize.ts`; the existing caps from `./projectJson.ts`.
- Produces:
  - `export function parseThemeBlock(css: string): Partial<Design> | null` — the `@theme { … }` body mapped to scales; `null` when there is no block or no usable variable.
  - `export function mergeDesign(current: Design, incoming: Partial<Design>): Design` — the carried kinds replace, the rest stay.

- [ ] **Step 1: Write the failing test** — `src/editor/designImport.test.ts`:
  - a real block (the spec's example) parses to `{ color: { brand: '#1a2b3c' }, font: { families: { sans: ['"Noto Sans"', 'sans-serif'] } }, text: { lg: '1.125rem' }, radius: { '8': '8px' }, space: { '4': '1rem' } }`;
  - a file with no `@theme` block returns `null`; a block with no known prefix returns `null`;
  - the merge replaces only the carried kinds (`current.text` survives an incoming colors-only patch);
  - hostile payloads: `--color-a{b}: #fff`, `--color-x: url(javascript:alert(1))`, `--text-a: 999999rem`, `--radius-9: url(…)`, 3000 `--color-c<i>` entries — dropped, and the merge survives;
  - `--font-sans: Noto Sans, sans-serif` (unquoted) splits to `['Noto Sans', 'sans-serif']` after the family sanitizer;
  - `--spacing-DUP: 1rem` twice keeps one entry.
- [ ] **Step 2: Run and verify it fails** — `npm test` (module not found).
- [ ] **Step 3: Implement** — `parseThemeBlock` scans `@theme { … }` (first block, brace-matched), reads `--<prefix>-<name>: value;` pairs, routes by prefix (`color`/`font`/`text`/`radius`/`spacing-space`), and sanitizes each value through the existing helpers; `mergeDesign` overlays the carried kinds onto a copy of the current design.
- [ ] **Step 4: Run and verify it passes** — `npm test`; `npx tsc -b` clean.
- [ ] **Step 5: Commit** — `git commit -m "feat(adobe): parse and merge the sizer theme block"`

### Task 2: The menu entry and the store action

**Files:**

- Modify: `src/components/MenuBar.tsx` (+ its menu model) — the "import design" item and a hidden `.css` file input
- Modify: `src/editor/storeProject.ts` — `importDesignCss(raw: string): boolean`
- Modify: `src/editor/store.ts` (the action type) + `src/editor/locales/ar.ts` + `src/editor/locales/en.ts`
- Test: `src/editor/storeProject.test.ts` (or the nearest existing store test file) + `e2e/adobe.spec.ts` (new)

**Interfaces:**

- Consumes: Task 1's `parseThemeBlock`/`mergeDesign`; the existing `useDesignStore.setDesign` + `persistDesignProject` path.
- Produces: `importDesignCss(raw)` on the editor store (true on success, false with `lastInsertError` set), and the menu entry.

- [ ] **Step 1: Write the failing tests** — store test: importing the spec's block replaces the color scale and leaves `text` intact; a file with no block returns false and leaves the design untouched. E2E (`e2e/adobe.spec.ts`): through the UI (file menu → import design → the file chooser with a real `theme.css` fixture), the project's design carries the new color and the manager shows it.
- [ ] **Step 2: Run and verify they fail.**
- [ ] **Step 3: Implement** — the hidden input + the menu item (both locales), and `importDesignCss` (parse → merge → sanitize → set + persist, with the error messages in both locales).
- [ ] **Step 4: Run and verify they pass** + the full E2E suite stays green; `npx tsc -b` clean.
- [ ] **Step 5: Commit** — `git commit -m "feat(adobe): the import-design menu entry and store action"`

---

## Self-Review

**Spec coverage:** the parser and merge (Task 1), the menu entry and the store action (Task 2). The sanitization, the merge semantics, the error paths, and the "no tool modification" constraint are all in those two tasks' tests.

**Step scan:** every step names one action; the parse rules are pinned by Task 1's test assertions (the exact prefixes and the exact hostile list), so Task 2 is wiring plus its own pins.

**Type consistency:** `parseThemeBlock`/`mergeDesign` are defined once (Task 1) and referenced identically in Task 2; `importDesignCss` is named once in Task 2's Interfaces.

**Review Focus:** no-`@theme` file (Task 1's null case + Task 2's false), hostile payloads (Task 1), partial files (Task 1's merge test), font stack splitting (Task 1), re-import idempotence (Task 2's E2E: import twice, assert the second import leaves the design unchanged).

**Proportion:** the plan is shorter than the module it describes; the parse rules live in the tests, not in the prose.
