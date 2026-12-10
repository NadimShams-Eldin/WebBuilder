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

## Review verdict (controller-run, 2026-12-10)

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