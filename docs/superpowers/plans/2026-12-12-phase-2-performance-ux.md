# Phase 2 — Performance and Preview UX Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `executing-plans` or `subagent-driven-development` to implement this plan task-by-task. Every behavior change follows RED → GREEN → regression.

**Goal:** Prevent deep project ids from being minted again, halve the duplicated canvas-document generation cost, and keep the untrusted-content notice visible without covering the preview.

**Architecture:** B1 replaces the generic id walk with a schema-aware walk that uses the sanitizer's node-depth contract. B2 computes one shared page render plan and composes separate editor/preview documents from it, then uses one debounced canvas snapshot for both frames. B3 reserves a fixed notice row outside the preview iframe.

**Tech Stack:** React 19 · TypeScript 6 strict · Node test runner 22.12+ · Playwright 1.65 · Tailwind CSS 4

**Approved spec:** `docs/superpowers/specs/2026-12-12-phase-2-performance-ux-design.md`

## Global constraints

- Work in the current dirty tree on `feat/a11y-editor-chrome-2026-12-12` at `e52ad79`. Do not create a worktree because the approved scope depends on uncommitted Wave A changes.
- Do not create a commit or push. End each task with a reviewable checkpoint recorded in `.superpowers/sdd/2026-12-12-phase-2-performance-ux/progress.md`.
- Preserve all unrelated dirty changes, including M12, timeline, and a11y work.
- Do not change the bytes of `EDITOR_SCRIPT` or `PREVIEW_SCRIPT`. `npm run csp:check` must stay green.
- Do not let the editor and preview frames share one final `srcDoc`. The editor needs the measurement bridge; preview needs the navigation/runtime script.
- Do not change `src/components/useCanvasMessages.ts` or `src/components/canvasFrameRole.ts`.
- Keep functions under 120 lines and files under 700 lines. `src/editor/render.ts` is already 732 lines and must shrink, not grow.
- Format only files changed by this plan.
- No dependency or configuration change unless a task explicitly names it.

## Baseline

Run before the first production edit and record the decisive output in the Phase 2 ledger:

```powershell
git status --short
git branch --show-current
git rev-parse --short HEAD
npm test
npm run test:coverage
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit
```

Expected baseline from the approved Wave A checkpoint: 538/538 unit tests; coverage 97.21% lines / 84.78% branches / 94.68% functions; lint exits 0 with the same six pre-existing warnings; TypeScript, build, CSP, and audit are green. Treat any new failure as a blocker and record it verbatim before editing.

## Dependency graph

```text
B1 projectIds ownership ───────────────┐
B2a extract unchanged scripts ──> B2b variants ──> B2c hook wiring ──> B4 gates
B3 reserved preview notice ───────────────────────────────┘
```

B1 and B3 can proceed independently. B2a must precede B2b so `render.ts` remains within the file-size limit. B2c depends on B2b. B4 runs after all implementation tasks.

---

## Task 1: Reserve project ids at the sanitizer's real tree depth

**Files:**

- Create: `src/editor/projectIds.test.ts`
- Modify: `src/editor/projectIds.ts`

**Acceptance criteria:**

- A node at tree depth 64 has its id reserved.
- A later `createId()` cannot mint that reserved id.
- A node at depth 65 is not reserved, matching `sanitizeNode` behavior.
- Project, page, asset, component, node, and interaction ids are covered.

**Verification:**

```powershell
node --experimental-strip-types --test src/editor/projectIds.test.ts
npm test
```

**Dependencies:** None.

**Estimated scope:** S, 2 files.

### Step B1.1: Write the failing collision regression

Create `src/editor/projectIds.test.ts` with a raw-project builder whose root is depth 0 and whose leaf is depth 64. The leaf id is `n_1`. Reset the id sequence before the test so the assertion cannot depend on earlier tests.

The decisive assertion is:

```ts
const minted = createId()
assert.notEqual(minted, 'n_1')
```

The test must also call `sanitizeProject(raw)` and assert that the project remains valid. Before the fix, `sanitizeProject` succeeds and `createId()` returns `n_1`.

### Step B1.2: Run the test and verify RED

```powershell
node --experimental-strip-types --test src/editor/projectIds.test.ts
```

Expected failure: the minted id equals `n_1`. Fix a malformed fixture or import error before continuing; the failure must demonstrate the ownership collision.

### Step B1.3: Add the schema-aware collector

In `src/editor/projectIds.ts`:

- Import `MAX_TREE_DEPTH` from `./sanitize.ts`.
- Add a local `isRecord` predicate.
- Collect `project.id` directly.
- Walk `pages[]`: collect `page.id`, then walk `page.root` as a node tree.
- Walk `assets[]`: collect `asset.id`.
- Walk `components[]`: collect `component.id`, then walk `component.root` as a node tree.
- In each node, collect `node.id`, collect valid string ids from `node.interactions[]`, and recurse only through `node.children[]`.
- Start node depth at 0 for each root and stop when `depth > MAX_TREE_DEPTH`.

Do not use `Object.values` for traversal. Do not change `reserveProjectIds(value: unknown): void`.

### Step B1.4: Add the boundary and ownership characterization tests

Add tests that assert:

- the depth-65 id is absent;
- page, asset, component, node, and interaction ids are present;
- a non-record input returns an empty list.

Use names of the form `should {expected behavior} when {condition}`.

### Step B1.5: Run GREEN and the unit suite

```powershell
node --experimental-strip-types --test src/editor/projectIds.test.ts
npm test
```

Expected: the focused suite passes, and the full unit suite has no new failure.

### Step B1.6: Record the checkpoint

Record the RED output, GREEN output, files changed, and the exact collision result in the Phase 2 ledger. Do not commit.

---

## Task 2: Extract the unchanged canvas scripts from render.ts

**Files:**

- Create: `src/editor/canvasScripts.ts`
- Modify: `src/editor/render.ts`

**Acceptance criteria:**

- `CANVAS_EDITOR_SCRIPT` and `CANVAS_PREVIEW_SCRIPT` keep byte-identical content.
- Public imports from `render.ts` continue to work.
- `render.ts` drops below 700 lines.
- Existing renderer, interaction, modal, carousel, and CSP checks stay green.

**Verification:**

```powershell
node --experimental-strip-types --test src/editor/render.test.ts src/editor/renderBlocks.test.ts src/editor/interactions.test.ts src/editor/animation.test.ts
npm run csp:check
npx tsc -b
```

**Dependencies:** None.

**Estimated scope:** M, 2 files.

### Step B2a.1: Capture script hashes and line counts

Before moving code, record:

```powershell
Get-FileHash src/editor/render.ts
(Get-Content src/editor/render.ts).Count
```

Also record the current `CANVAS_EDITOR_SCRIPT` and `CANVAS_PREVIEW_SCRIPT` hashes with an inline Node command that imports the two exports and hashes their UTF-8 bytes.

### Step B2a.2: Move the script constants without editing their contents

Move these contiguous text constants from `render.ts` to `canvasScripts.ts`:

- `POST_TO_PARENT`;
- `MEASURE_HANDLER`;
- `HIT_TEST_HANDLER`;
- `EDITOR_SCRIPT`;
- `PREVIEW_SCRIPT`;
- the two `CANVAS_*` exports.

Keep template interpolation and whitespace exactly as they are. In `render.ts`, import the two public constants and re-export them so `scripts/generate-csp-hashes.mjs` needs no change.

### Step B2a.3: Verify byte identity and file size

Re-run the script hash command and compare it with the recorded values.

```powershell
(Get-Content src/editor/render.ts).Count
npm run csp:check
npx tsc -b
```

Expected: script hashes match, `render.ts` is below 700 lines, CSP and TypeScript are green.

### Step B2a.4: Run renderer regression

```powershell
node --experimental-strip-types --test src/editor/render.test.ts src/editor/renderBlocks.test.ts src/editor/interactions.test.ts src/editor/animation.test.ts
```

Expected: all selected tests pass with no snapshot/output change.

### Step B2a.5: Record the checkpoint

Record the before/after script hashes and line count in the ledger. Do not commit.

---

## Task 3: Add the shared page render plan

**Files:**

- Create: `src/editor/renderPageVariants.test.ts`
- Modify: `src/editor/render.ts`

**Acceptance criteria:**

- `renderPageHtmlVariants(project, node, page?)` returns distinct `editor` and `preview` documents.
- Each output is byte-identical to the corresponding current `renderPageHtml` output.
- The shared plan computes the page body, base CSS, design head, and runtime feature flags once.
- Export rendering and the existing `renderPageHtml` API remain unchanged.

**Verification:**

```powershell
node --experimental-strip-types --test src/editor/renderPageVariants.test.ts
node --experimental-strip-types --test src/editor/render.test.ts src/editor/renderBlocks.test.ts
npm run csp:check
```

**Dependencies:** B2a.

**Estimated scope:** M, 2 files.

### Step B2b.1: Write the failing public-API test

Create `src/editor/renderPageVariants.test.ts`. Import `createDemoProject`, `renderPageHtml`, and the not-yet-existing `renderPageHtmlVariants`.

Assert:

```ts
assert.equal(variants.editor, renderPageHtml(project, page.root, 'editor', page))
assert.equal(variants.preview, renderPageHtml(project, page.root, 'preview', page))
assert.notEqual(variants.editor, variants.preview)
```

Also assert that the editor output contains the measurement reply contract and the preview output contains the `navigate` contract, while preview does not contain the editor measurement handler.

### Step B2b.2: Run and verify RED

```powershell
node --experimental-strip-types --test src/editor/renderPageVariants.test.ts
```

Expected failure: `renderPageHtmlVariants` is not exported or does not exist. Do not weaken the identity assertions.

### Step B2b.3: Introduce shared parts and runtime features in render.ts

Add private types equivalent to:

```ts
type PageRuntimeFeatures = {
  scroll: boolean
  interactions: boolean
  modal: boolean
  carousel: boolean
}

type PageHtmlParts = {
  title: string
  body: string
  css: string
  designHead: string
  lang: 'ar' | 'en'
  runtime: PageRuntimeFeatures
}
```

Refactor `pageRuntimeScript` to consume `PageRuntimeFeatures` instead of traversing the node four times. Add a collector for the four flags.

Extract a private `composePageHtml(parts, mode)` that owns the existing document template. Keep the current mode rules exactly:

- editor script only in editor mode;
- preview script only in preview mode;
- editor CSS chrome only in editor mode;
- design head for preview/export, not editor;
- animation and interaction runtime in both editor and preview;
- modal and carousel runtime for preview/export, not editor.

### Step B2b.4: Implement the variants API

Keep `renderPageHtml` compatible. It still resolves export links, accepts `precomputedCss`, and returns the same bytes.

Implement:

```ts
export function renderPageHtmlVariants(project: Project, node: Node, page?: Page): PageHtmlVariants
```

Compute the shared body with `resolveLinks=false`, compute base CSS once, compute the design head once, and collect runtime features once. Compose the editor and preview wrappers separately.

### Step B2b.5: Run GREEN and renderer regression

```powershell
node --experimental-strip-types --test src/editor/renderPageVariants.test.ts
node --experimental-strip-types --test src/editor/render.test.ts src/editor/renderBlocks.test.ts src/editor/interactions.test.ts src/editor/animation.test.ts
npm run csp:check
npx tsc -b
```

Expected: identity assertions pass; all existing renderer tests remain green.

### Step B2b.6: Record the checkpoint

Record the new interface, the identity proof, and the line count of `render.ts` in the ledger. Do not commit.

---

## Task 4: Use one debounced snapshot and persist the benchmark

**Files:**

- Create: `scripts/benchmark-canvas-documents.mjs`
- Modify: `src/components/useCanvasDocument.ts`
- Modify: `src/components/useCanvasModel.ts`

**Acceptance criteria:**

- The canvas creates one deferred project, one debounce timer, and one shared render plan per snapshot.
- The editor iframe receives the editor document; the preview iframe receives the preview document.
- Wave A navigation, measurement, device width, and fresh-preview behavior remain unchanged.
- The permanent benchmark prints p50/p95 for dual calls and shared variants on the real demo fixture.

**Verification:**

```powershell
node --experimental-strip-types scripts/benchmark-canvas-documents.mjs
npx playwright test e2e/canvasFrame.spec.ts e2e/canvasMeasurement.spec.ts e2e/workflows.spec.ts e2e/blocks.spec.ts
```

**Dependencies:** B2b.

**Estimated scope:** M, 3 files.

### Step B2c.1: Add the benchmark script

Create `scripts/benchmark-canvas-documents.mjs`. It must:

1. read `public/demo/qitma-demo.json`;
2. parse it through `sanitizeProject`;
3. select the first page;
4. warm each scenario for at least 1000 iterations;
5. measure at least 3000 iterations;
6. print p50 and p95 for:
   - two `renderPageHtml` calls (editor + preview);
   - one `renderPageHtmlVariants` call;
7. print the percentage improvement.

Use `performance.now()` and a local percentile helper. No timing threshold belongs in the normal test command.

### Step B2c.2: Run the benchmark before changing the hooks

```powershell
node --experimental-strip-types scripts/benchmark-canvas-documents.mjs
```

Expected: the shared-variants scenario is already faster because it computes the heavy parts once. Preserve the exact command output in the ledger as the renderer-level result.

### Step B2c.3: Replace the two document hooks with one shared hook

In `useCanvasDocument.ts`:

- Keep `useCanvasDocument(project)` as the single debounced snapshot.
- Replace `useCanvasSrcDoc` with `useCanvasSrcDocs(project, activePageId): PageHtmlVariants`.
- Resolve the active page from the deferred project.
- Return empty editor/preview strings when no page resolves.
- Memoize the shared variants from the deferred project and deferred page.

In `useCanvasModel.ts`:

- Call `useCanvasSrcDocs` once.
- Assign `.editor` to `srcDoc` and `.preview` to `previewSrcDoc`.
- Remove the two independent hook calls and the stale comment claiming that nothing rebuilds.

Do not change `Canvas.tsx` in this task.

### Step B2c.4: Run focused browser regression

```powershell
npx playwright test e2e/canvasFrame.spec.ts e2e/canvasMeasurement.spec.ts e2e/workflows.spec.ts e2e/blocks.spec.ts
```

Expected: the selected tests pass. This proves page navigation, editor selection, measurement, overlay, modal, toggle, tabs, device width, and preview reachability did not regress.

### Step B2c.5: Re-run the benchmark and record both scenarios

```powershell
node --experimental-strip-types scripts/benchmark-canvas-documents.mjs
```

Expected on the recorded machine: shared variants p50 ≤ 2.30ms and p95 ≤ 2.70ms. A slower machine may report a different absolute value; preserve both values and the ratio, and do not claim the target passed unless the measured output proves it.

### Step B2c.6: Record the checkpoint

Record the before/after benchmark, focused E2E result, and the one-hook call site in the ledger. Do not commit.

---

## Task 5: Reserve a visible notice row outside the preview iframe

**Files:**

- Modify: `e2e/smoke.spec.ts`
- Modify: `src/components/Canvas.tsx`

**Acceptance criteria:**

- The untrusted notice is inside the browser viewport during preview.
- The notice does not overlap the preview iframe.
- The notice reserves layout space outside the iframe.
- `window.innerWidth` remains the selected device width.
- The trusted project has no notice row.
- Compose-mode behavior remains unchanged.

**Verification:**

```powershell
npx playwright test e2e/smoke.spec.ts -g "untrusted"
npx playwright test e2e/canvasFrame.spec.ts e2e/workflows.spec.ts
```

**Dependencies:** None; may run after B1 and before/after B2c. It must not run concurrently with B2c because both tasks can affect E2E timing.

**Estimated scope:** S, 2 files.

### Step B3.1: Write the failing preview-notice test

Extend `e2e/smoke.spec.ts` using its existing `sharePayload` and `maliciousProject` helpers.

The test opens the untrusted project in the editor, enters live preview, locates the Arabic notice text, and asserts:

```ts
await expect(notice).toBeInViewport()
```

Then read the preview iframe and notice bounding boxes and assert:

```ts
expect(frameBox.y + frameBox.height).toBeLessThanOrEqual(noticeBox.y + 1)
```

Also assert the notice has `role="status"` and that the preview's internal `window.innerWidth` still equals the selected device width.

### Step B3.2: Run and verify RED

```powershell
npx playwright test e2e/smoke.spec.ts -g "untrusted"
```

Expected failure: the current notice is at y=762.5 in a 720px viewport and is outside the viewport. A missing role is also acceptable as RED only if the geometric assertion remains in the same test.

### Step B3.3: Reserve the row in Canvas.tsx

In preview mode:

- Make the Canvas root `relative flex h-full flex-col overflow-hidden`.
- Wrap the preview iframe in `relative min-h-0 flex-1`.
- Render the untrusted notice after that area in a `shrink-0` row.
- Give the notice `role="status"`.
- Keep the compose-mode notice in its current editor-wrapper position.
- Keep the iframe width at the selected device width.

Do not move the preview iframe outside its current `data-kind="preview"` and `data-device` attributes.

### Step B3.4: Run GREEN and neighboring regression

```powershell
npx playwright test e2e/smoke.spec.ts -g "untrusted"
npx playwright test e2e/canvasFrame.spec.ts e2e/workflows.spec.ts
```

Expected: the notice is visible, reserved below the iframe, and all neighboring tests pass.

### Step B3.5: Record the checkpoint

Record the RED geometry, GREEN geometry, and the viewport-width assertion in the ledger. Do not commit.

---

## Task 6: Full verification, independent review, and handoff

**Files:**

- Update: `.superpowers/sdd/2026-12-12-phase-2-performance-ux/progress.md`
- Update: `docs/superpowers/specs/2026-12-12-phase-2-performance-ux-design.md` status/evidence only if the implementation differs from the approved design.

**Acceptance criteria:**

- Every applicable quality gate is green.
- Coverage does not decrease.
- No new lint warning appears.
- The independent review has no unresolved Critical or Important finding.
- The branch and index remain exactly as the owner requested: no commit, no push.

**Verification:**

```powershell
npx prettier --check <all changed files>
git diff --check
npm test
npm run test:coverage
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit
npm run test:e2e
node --experimental-strip-types scripts/benchmark-canvas-documents.mjs
```

**Dependencies:** B1, B2a, B2b, B2c, B3.

**Estimated scope:** S, 1–2 documentation files.

### Step B4.1: Format only changed files

Run Prettier on the exact Phase 2 file list. Do not format unrelated dirty files.

### Step B4.2: Run all gates

Run every command above and capture the decisive output in the ledger. If a gate fails, invoke systematic debugging before changing code.

### Step B4.3: Run the mechanical UI detector

After the Canvas change, run:

```powershell
C:\Users\Administrator\.config\opencode\skills\impeccable\scripts\impeccable.cmd detect --json src/components/Canvas.tsx
```

Run it once, after the UI edit is complete. Record any finding; do not broaden Phase 2 to unrelated visual redesign.

### Step B4.4: Request an independent read-only review

Give the reviewer:

- the approved spec;
- this plan;
- the Phase 2 ledger;
- the complete Phase 2 diff, including untracked files;
- the benchmark output.

Review focus:

- deep-id collision and sanitizer parity;
- output byte identity and CSP drift;
- source-role routing and preview freshness;
- notice overlap, RTL, and trusted/untrusted states;
- accidental changes to unrelated dirty files.

### Step B4.5: Resolve findings in a RED→GREEN loop

For every accepted finding, add or tighten the failing test first, verify RED, apply the smallest fix, and rerun the focused and full gates.

### Step B4.6: Close the ledger without integrating

Record:

- final test counts and coverage;
- lint/type/build/CSP/audit results;
- full E2E count;
- final benchmark values;
- review verdict and any deferred minor;
- exact `git status --short` and `git diff --cached --name-status`;
- explicit statement that no commit or push occurred.

Do not merge, rebase, stage unrelated files, commit, or push.

---

## Final review focus

1. `collectProjectIds` uses the same node-depth meaning as `sanitizeNode` and reserves every retained id owner.
2. One canvas snapshot produces one body serialization and one base-CSS generation.
3. Editor and preview documents remain different and preserve their respective scripts.
4. The preview iframe is remounted for fresh runtime state.
5. The untrusted notice is visible, outside the iframe, and does not alter device width.
6. The dirty pre-existing tree remains distinguishable from Phase 2 changes.
7. No commit or push occurs.
