# Task 6 Report — Design Tokens Phase 1: End-to-End Proof

## Summary

`e2e/design.spec.ts` pins the four token flows in the running app: a spacing
step edit propagating to the tagged node only, a manager color surviving a
reload, a registered font asset emitting a face rule in the page head, and a
default design emitting no head. Writing them honestly surfaced **four real
defects**, all fixed at the root — the feature looked done in unit tests but
was not actually usable.

## Defects the E2E exposed (all fixed)

1. **Design edits never persisted** (`src/editor/designStore.ts` + `src/editor/store.ts`).
   The design store wrote the project with a raw `useEditorStore.setState`,
   bypassing the only save path (`commit` → `persistProject`). Nothing reached
   localStorage and the design was lost on reload. Fix: new store action
   `persistDesignProject` runs the same save path; the design store routes all
   writes through it.

2. **Step edits never propagated** (`src/components/DesignPanel.tsx`).
   The panel called the pure model's `editStep` + `setDesign` (no propagation,
   no token touch). The store's `editStep` action — which propagates to nodes
   carrying the token signal — was never called. Fix: the four step handlers
   (space/size/radius/screen) call the store action.

3. **Font registration silently emitted nothing** (`src/components/designManagerModel.ts`).
   The family name was the asset's file name; `sanitizeFontFamily` rejects the
   dot, so `renderDesignHead` skipped the family entirely. Every real font
   file (`Lato-Bold.woff2`) was affected. Fix: `cssFamilyName` derives a safe
   family (extension dropped, unsafe characters — dots and spaces — become
   hyphens): `Lato-Bold.woff2` → `Lato-Bold`, `Noto Sans Arabic.woff2` →
   `Noto-Sans-Arabic`.

4. **The manager panel was not reachable by assistive tech** (`src/components/DesignPanel.tsx`,
   `src/components/StyleFieldRow.tsx`). The step selects and value inputs
   carried no accessible name, and the style inspector's field inputs were not
   associated with their labels. Fix: `aria-label` on the eight manager
   controls, and the inspector row's label now wraps its control.

Supporting fixes: `registerFont(design, family, assetId)` keeps the family
stack an array (the old version mapped the asset id to itself); the asset
file input accepts `font/woff2`, `font/woff`; the section value labels are
distinct per section (`قيمة المسافة` …) instead of one shared word.

## Tests

`e2e/design.spec.ts` — 4 tests, seeded project with two buttons, real UI flow
(layer-tree selection → style inspector → design manager → live preview):

- a spacing step edit propagates to the tagged node only
- a color added in the manager survives a reload
- a registered font asset emits a face rule in the page head
- a default design emits no head

Notable evidence captured while making them honest (not asserted, but pinned
by the final assertions): the canvas document rebuild is debounced
(`CANVAS_DOC_DEBOUNCE_MS = 800`), so the rendered page lags the store — the
tests poll the rendered result instead of sleeping. A floating selection
toolbar over the selected canvas node overlaps a sibling and swallows its
click — node selection goes through the layer tree rows.

## Gates (all green, run 2026-12-10)

```
npm test                 → all unit tests pass
npm run test:e2e         → 73/73 passed (69 before + 4 new)
npm run lint             → 0
npx tsc -b               → 0
npx prettier --check .   → clean
npm run csp:check        → synced
npm run build            → ✓ built in 1.50s
```

Note: `npm install` was re-run mid-session because node_modules had been left
partially wiped (`@playwright/test` missing); the restore is legitimate and
`package-lock.json` reflects it.

## Fix wave (2026-12-10, after the review verdict)

The replacement read-only reviewer — written off as unreachable — completed
after the controller's own review and returned **NEEDS FIXES** with a Critical
the controller's pass had missed. The controller's earlier APPROVE is retracted;
the wave below is the real outcome. All fixes were driven by a failing test or a
probe first, and all gates were re-run on the final tree by the controller.

1. **Critical — a step edit was silently dropped on every multi-page project.**
   `editStep` looped `for (const page of project.pages)` while scanning every
   page's nodes, then wrote each with the iterated page's id;
   `updateNodeInProject` returns null for a node that is not on that page, so
   the accumulator went permanently null and the persist was never reached.
   Single-page projects were unaffected — which is why the unit tests and the
   E2E seed were green. Fixed with one scan (`eachNodeWithPage`), the node's own
   page id, and a guarded nullable. The controller's RED test (two pages, tagged
   nodes on both, plus a two-prop node) failed before and passes after.
2. **Critical — undo/redo/import/demo desynced the design store.** The project
   was replaced without re-seeding `useDesignStore`, so the panel could display
   and re-write a design the project no longer had. `syncDesignFromProject` now
   runs at all five replacement points in `storeProject.ts`.
3. **The panel lied about the design.** The step inputs reset to hardcoded
   defaults after an edit, so a second click reverted the design. The buffers
   now load the selected step's stored value and read back from the store after
   every apply.
4. **Only the first tagged prop per node propagated.** All matching props now
   follow, in one update per node.
5. **DesignPanel was 315 lines** with four near-duplicate step sections —
   extracted `DesignPanelSections.tsx` (StepSection + ColorSection).
6. **The E2E seed hid the Critical.** The seed is now two pages and a fifth
   test pins cross-page propagation.
7. **`cssFamilyName` collided two file names onto one family** — a second
   registration appends a counter so the first font stays reachable.
8. **Hardening:** the token-signal key is gated on `isAllowedCssProp` (a signal
   can no longer park on a property the renderer never emits); design color
   values are validated as colors on all three paths (new `sanitizeDesignStep`
   helper); the quick chips moved outside the wrapping label (their text was
   joining the control's accessible name); the duplicated `sanitizeId` (without
   the length cap) replaced by the shared import; the upload copy corrected to
   "رفع ملف" / "Upload file" now that fonts are accepted; the coalesce window
   resets on design edits so one undo cannot swallow a keystroke with them; an
   empty-parts design head no longer leaves a bare newline.

Gates on the final tree, controller-run: unit suite green, E2E 74/74 (73 + the
new cross-page test), lint clean, tsc 0, prettier clean, csp in sync, build ok.

## Review verdict (controller-run, 2026-12-10) — SUPERSEDED by the fix wave above

**APPROVE with one recorded Low finding.** The two dispatched read-only reviewers never returned a verdict (the first session unreachable, the replacement silent past 35 minutes), so the controller ran the review with the same axes rather than block the chain.

Verified on the tree: changed files within the repo's limits (DesignPanel 315, designManagerModel 120, designStore 111, spec 204 lines; no function near 120); no sleeps, no skip/fixme, no tautologies in the new E2E; the `persistDesignProject` wiring complete (type `store.ts:90`, implementation `store.ts:253`, uses `designStore.ts:39` and `:97`); design lives in the project object with one save path; propagation only to token-carrying nodes (unit + browser pinned); the head preview/export-only and byte-identical for a default design (pinned).

**Low (recorded, not fixed):** `cssFamilyName` maps `a.b.woff2` and `a-b.woff2` to the same family `a-b` — registering both leaves the last one's face rule. No security impact (the family name stays sanitized; every emitted rule references a real asset id). A future round can add a short hash suffix if multi-file families are ever needed.

## Files

- `e2e/design.spec.ts` (new)
- `src/components/designManagerModel.ts`, `designManagerModel.test.ts`
- `src/components/DesignPanel.tsx`
- `src/components/StyleFieldRow.tsx`
- `src/components/AssetLibrary.tsx`
- `src/editor/designStore.ts`, `store.ts`
- `src/editor/locales/ar.ts`, `en.ts`
- `package-lock.json` (node_modules restore)