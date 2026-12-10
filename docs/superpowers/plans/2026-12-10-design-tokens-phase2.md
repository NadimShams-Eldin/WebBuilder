# Design Tokens Phase 2 — Smart Inspector Controls Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the style inspector speak the project's design tokens: scale-derived chips, a token badge beside each value, auto-snap on write, a font-family chip row, and canvas device widths read from the screen scale.

**Architecture:** All the decision logic is a pure editor module (`designChips.ts`) consumed by the existing inspector components; the only other change reads device widths from a new pure `deviceWidths(design)` in `viewport.ts`. `designTokens.ts` (the phase-1 engine) and the renderer are untouched.

**Tech Stack:** React 19 + TypeScript 6 + Zustand 5, node:test for unit tests, Playwright for E2E. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-10-design-tokens-phase2-design.md` (approved 2026-12-10; the owner's device decision is section «قرار المالك»).

## Global Constraints

- No new dependencies (the environment cannot install packages).
- The generated page must not change by a single byte: `renderCss`/`styleToDeclarations`/allowlists are untouched; the token signal never enters CSS.
- `src/editor/designTokens.ts` is NOT edited — phase-1 tagging behavior must not move. (Rationale in the spec, decision 1.)
- `.ai/rules/project.md`: `src/editor/` modules must not import from `src/components/` — hence the small length parse inside `designChips.ts` is a deliberate local copy, documented in the file.
- Every value written passes the existing sanitization AFTER the snap (never before).
- Locale keys are added to both `ar` and `en`.
- Every task ends with the full gate set green: `npm test && npm run test:e2e && npm run lint && npx tsc -b && npx prettier --check . && npm run csp:check && npm run build`.

## Review Focus

- **Off-scale value on a default project** (imported/old project): no badge, chips still render, output bytes unchanged — pinned in Task 1 (`resolveFieldToken` undefined) and Task 3 (E2E reads the stored project).
- **The unit select set to `%`/`rem` while chips come from a `px`/`rem` scale**: chips render in the FIELD's current unit and a chip click writes that unit — pinned in Task 1 (`chipsForField` unit conversion) and Task 3 (E2E writes via a chip and reads the persisted unit).
- **A step edited after the signal attached**: the badge click writes the step's CURRENT value, never a stale one — pinned in Task 3 (E2E edits the step, then clicks the badge).
- **A tokenized prop the renderer never emits** (hostile import): `sanitizeNode` drops the signal key (already gated on `isAllowedCssProp`), so the badge must never resolve it — pinned in Task 1 (`resolveFieldToken` ignores refs whose kind/name does not resolve).
- **A screen step holding a non-length value** (`50vw`, `abc`, `0px`, `-20px`): `deviceWidths` falls back per-device to today's fixed width, never NaN — pinned in Task 4.

---

### Task 1: The pure chip/badge/snap engine

**Files:**

- Create: `src/editor/designChips.ts`
- Test: `src/editor/designChips.test.ts`

**Interfaces:**

- Consumes: `Design`, `DesignKind` from `./designTokens.ts`; `StyleField` (has `prop`, `labelKey`, `kind`, `quick?`, and the new `tokenKind?` added in Task 2) from `../components/propertyFields.ts` — **type-only import** (the editor rule forbids value imports from components; the type re-export pattern already exists via `src/editor/propertyFields.ts`).
- Produces (used by Tasks 2–4):
  - `export type StyleChip = { label: string; value: string }`
  - `export function chipsForField(field: StyleField, design: Design, current?: string): StyleChip[]`
  - `export function resolveFieldToken(design: Design, node: Node | null, field: StyleField, value: string): string | undefined`
  - `export function applyFieldWrite(design: Design, field: StyleField, raw: string): string`

- [ ] **Step 1: Write the failing test** `src/editor/designChips.test.ts` with these cases:
  - `chipsForField` for a padding field (`tokenKind: 'space'`, static `quick: ['0','4px','8px','16px','24px','32px']`) on the default design with `current: '16px'`: an array whose labels are px values including `12px`, `16px`, `20px`, `24px` (the space steps converted to the field's unit), that contains `0` (the static extra), and that does NOT contain `100%`.
  - The same call with `current` undefined: labels in the scale's own unit (`rem`), anchored on the first four steps.
  - `chipsForField` for a maxWidth field (`tokenKind: 'size'`, static `quick: ['480px','768px','1200px']`): the returned chips still contain `480px`, `768px`, `1200px` (the merge rule keeps semantic extras).
  - `chipsForField` for a field with no `tokenKind` (e.g. `fontWeight`): the static list unchanged, in order.
  - `chipsForField` for a fontFamily field (`tokenKind: 'font'`): chips are `{ label: <family name>, value: <stack joined with ', '> }` for the default families, label first.
  - Total chip count never exceeds 10.
  - `resolveFieldToken` prefers the node's signal (`node.tokens.padding === 'space-4'` wins over a mismatching value match), falls back to a value match (`'1rem'` on a default design → `'space-4'`), and returns `undefined` for `'3px'` and for a node signal whose ref does not resolve.
  - `applyFieldWrite` snaps `'16.5px'` → `'16px'` (padding), leaves `'99rem'` untouched (outside the 25% tolerance), and returns a non-length input (`'auto'`) unchanged.
- [ ] **Step 2: Run and verify it fails** — `npm test` → the new file fails with "function not defined".
- [ ] **Step 3: Implement `src/editor/designChips.ts`** — signatures exactly as the Interfaces block. Rules from the spec: scale chips first (≤ 8, context-biased on `current`'s step ± 2 neighbours), then the field's static `quick` values that the scale did not already produce (total ≤ 10); labels carry the FIELD's unit when `current` has one, else the scale's own unit (px default when `current` is a bare number); font chips label the family name and write `stack.join(', ')`. Local (documented) `parseLength`/`formatLength` helpers — the editor may not import from components and `designTokens.ts` is frozen.
- [ ] **Step 4: Run and verify it passes** — `npm test` green; `npx tsc -b` clean.
- [ ] **Step 5: Commit** — `git add src/editor/designChips.ts src/editor/designChips.test.ts && git commit -m "feat(design): the pure chip, badge and snap engine"`

### Task 2: Chips and the font field in the inspector

**Files:**

- Modify: `src/components/propertyFields.ts` (add `tokenKind?: DesignKind` to `StyleField`; set it on padding/margin/gap → `space`, width/height/maxWidth/minHeight → `size`, borderRadius → `radius`, boxShadow → `shadow`; add the `fontFamily` field to the typography group with `tokenKind: 'font'` and a `quick: []`)
- Modify: `src/components/StyleInspector.tsx` (read the design from `useDesignStore`; compute `chipsForField(field, design, text)` per field; pass `chips` to `StyleFieldRow`)
- Modify: `src/components/StyleFieldRow.tsx` (render the passed `chips` instead of `field.quick`)
- Modify: `src/editor/locales/ar.ts`, `src/editor/locales/en.ts` (add `style.fontFamily`: «عائلة الخط» / "Font family")
- Test: E2E `e2e/design.spec.ts` — one new test (Step 1)

**Interfaces:**

- Consumes: Task 1's `chipsForField`/`StyleChip`.
- Produces: `StyleFieldRow`'s new prop `chips: StyleChip[]` (Task 3 adds `token`/`onSnapToToken` to the same component).

- [ ] **Step 1: Write the failing E2E test** in `e2e/design.spec.ts`: «the inspector chips follow the design scale» — seed the two-button project (existing helper), select `b1`, open the style tab, read the padding chips (expect `16px` among them), then open the design manager, edit step `4` to `2rem`, come back to the style tab, and expect the chips to contain `32px` (the scale's new value, converted to px).
- [ ] **Step 2: Run and verify it fails** — `npx playwright test design --reporter=line` → the new test fails (chips are the static list; `32px` is absent).
- [ ] **Step 3: Implement the wiring** — `StyleField.tokenKind` on the listed fields; the new `fontFamily` field; `StyleInspector` computes chips per field from the design store; `StyleFieldRow` renders the passed chips. No badge/snap yet.
- [ ] **Step 4: Run and verify** — the new E2E test passes; the existing `e2e/styleInspector.spec.ts` still passes (its `12px` gap chip still exists — the space scale carries it); `npx tsc -b` clean.
- [ ] **Step 5: Commit** — `git commit -m "feat(design): scale-derived chips and the font family field in the inspector"`

### Task 3: The token badge and the smart snap on write

**Files:**

- Modify: `src/components/StyleInspector.tsx` (compute `token` per field via `resolveFieldToken`; in `setStyle`, call `applyFieldWrite` before the existing unit default, and pass `onSnapToToken` down)
- Modify: `src/components/StyleFieldRow.tsx` (render the badge button when `token` is set; clicking calls `onSnapToToken`)
- Modify: `src/editor/locales/ar.ts`, `src/editor/locales/en.ts` (add `insp.badge.token`: «رمز» / "token" for the badge's accessible name)
- Test: `e2e/design.spec.ts` — two new tests (Step 1)

**Interfaces:**

- Consumes: Task 1's `resolveFieldToken`/`applyFieldWrite`; Task 2's `StyleFieldRow` chip prop.
- Produces: `StyleFieldRow`'s props `token?: string` and `onSnapToToken: () => void`; the badge's accessible name is `${t('insp.badge.token')}: ${token}`.

- [ ] **Step 1: Write the failing E2E tests** in `e2e/design.spec.ts`:
  - «a value written on its step shows the token badge»: select `b1`, set padding `1rem`, expect a badge with the accessible name containing `space-4` beside the padding field.
  - «typing an off-step value snaps to the step»: select `b4`, type `16.5px` into padding, expect the persisted style to be `16px` and the badge `space-4` to appear.
  - «the badge re-applies the edited step»: after the two above, edit step `4` to `2rem` in the manager, then click the badge, and expect `b1`'s persisted padding to be `2rem`.
- [ ] **Step 2: Run and verify it fails** — the tests fail (no badge element exists yet).
- [ ] **Step 3: Implement the wiring** — the badge is a small button (border/background from the existing neutral classes) rendering the ref; `onSnapToToken` writes `resolveTokenValue(design, token)` through the same `onChange` the chips use. `setStyle` applies `applyFieldWrite` after the unit default and before the existing sanitize path.
- [ ] **Step 4: Run and verify** — the three new tests pass; the full E2E suite stays green; `npx tsc -b` clean.
- [ ] **Step 5: Commit** — `git commit -m "feat(design): the token badge and the smart snap on write"`

### Task 4: Canvas device widths from the screen scale

**Files:**

- Modify: `src/editor/viewport.ts` (add `deviceWidths(design: Design): Record<Device, number>`: desktop ← `xl`, tablet ← `md`, phone ← `sm`; a step that is missing, non-length, or non-positive falls back to today's `DEVICE_WIDTHS` for THAT device)
- Modify: `src/components/useCanvasModel.ts:30`, `src/components/Toolbar.tsx:76`, `src/components/StatusBar.tsx:96` (read the design from `useDesignStore` and use `deviceWidths(design)[device]` instead of the constant)
- Test: `src/editor/viewport.test.ts` (unit) and `e2e/canvasFrame.spec.ts:75` (pin update) + one new E2E test in `e2e/design.spec.ts`

**Interfaces:**

- Consumes: `Design` from `designTokens.ts` (viewport is an editor module — the import is legal).
- Produces: `deviceWidths(design)`.

- [ ] **Step 1: Write the failing unit tests** in `src/editor/viewport.test.ts`: the default design yields `1280/768/640`; a design with `screen.sm = '20rem'` yields phone `320`; a design with `screen.sm = '50vw'` (or `'-20px'`, or `'abc'`, or a deleted step) falls back to `390` for the phone only; a design with `screen.md = '60rem'` yields tablet `960`.
- [ ] **Step 2: Write the failing E2E test** in `e2e/design.spec.ts`: «the canvas device widths follow the design screens» — seed, open the manager, edit the `sm` step to `20rem`, click the phone device button, and expect the canvas frame's `data-width` to be `320`.
- [ ] **Step 3: Run and verify both fail** (`npm test` + the new E2E test).
- [ ] **Step 4: Implement** — `deviceWidths` in `viewport.ts`; the three consumers read it from the design store. Update `e2e/canvasFrame.spec.ts:75` from `390` to `640` (the owner's decision A — a deliberate, expected change, comment it in the spec file).
- [ ] **Step 5: Run and verify** — unit + the new E2E + the updated `canvasFrame.spec.ts` pass; `npx tsc -b` clean.
- [ ] **Step 6: Commit** — `git commit -m "feat(design): canvas device widths read the screen scale"`

### Task 5: The end-to-end wave and the byte-identity regression

**Files:**

- Modify: `e2e/design.spec.ts` (one regression test, Step 1)
- No production code.

**Interfaces:**

- Consumes: Tasks 1–4 complete.

- [ ] **Step 1: Write the failing E2E test** in `e2e/design.spec.ts`: «a token-less project keeps its output and shows no badge» — seed the two-button project, write an off-scale padding (`3px`) on `b4`, enter preview, read the canvas document's `data-width` and the computed padding (unchanged `3px`), and assert no badge exists in the inspector for that value.
- [ ] **Step 2: Run and verify it fails** (the off-scale write shows no badge — this test guards the byte-identity/no-noise promise; it fails today only if the badge appears for off-scale values).
- [ ] **Step 3: Run the full gate set** on the tree: `npm test && npm run test:e2e && npm run lint && npx tsc -b && npx prettier --check . && npm run csp:check && npm run build` — every gate must be green (read the outputs, do not trust exit codes alone).
- [ ] **Step 4: Commit** — `git commit -m "test(design): pin the token-less regression and close phase two"`

---

## Self-Review

**Spec coverage:** chips from the scale (Task 1+2), the badge with re-apply (Task 3), the smart snap (Task 1 pure + Task 3 wiring), the font consumer (Task 1 font chips + Task 2 the field), the screens consumer with the owner's decision A (Task 4), byte-identity/no-noise (Task 5), no `designTokens.ts` edit (all tasks), no new dependencies (all tasks), both locales (Tasks 2–3). The deferred items («learning», the text-size scale, `shadow` consumption) are explicitly out of scope in the spec — no task needed.

**Step scan:** every step names one action with a checkable result; the pure engine's rules live in Task 1's tests so Tasks 2–3 are wiring only; no step carries a function body the signatures and tests determine.

**Type consistency:** `StyleChip`/`chipsForField`/`resolveFieldToken`/`applyFieldWrite` are defined once in Task 1's Interfaces and referenced identically in Tasks 2–3; `deviceWidths` is defined in Task 4 and used nowhere else; `StyleFieldRow`'s props grow in one place per task (`chips` in Task 2, `token`/`onSnapToToken` in Task 3).

**Review Focus:** each of the five listed conditions has its test in the owning task (off-scale → Tasks 1+3+5; unit conversion → Tasks 1+3; stale step value → Task 3; hostile signal key → Task 1; non-length screen step → Task 4).

**Proportion:** the plan is shorter than the code it describes; bodies appear only where the spec fixes the rule (the merge order and the unit default).
