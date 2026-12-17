# خطة تنفيذ Stage 3: إغلاق الثقة والأمان وإتاحة الخط الزمني

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** إغلاق W1/W2 وإثبات M12 بعبور Tab، ثم مطابقة تقرير المشروع والحوكمة مع أدلة التنفيذ النهائية.

**Architecture:** يبقى `isSafeAsset()` البوابة المركزية للأصول، وتصبح انتقال ثقة الاستيراد ذرّيًا داخل patch الـ`commit()` نفسها. لا يتغير نموذج البيانات أو سكربتات الـcanvas؛ M12 يستعمل اختبار Playwright موجودًا لإثبات مسار Tab الحقيقي. تقرير `docs/PROJECT_REVIEW-2026-12-12.md` هو سجل الأدلة النهائي الوحيد.

**Tech Stack:** React 19، Vite 8، TypeScript 6 strict، Zustand 5، Node `node:test`، Playwright 1.65، Prettier 3.9.

**Spec:** `docs/superpowers/specs/2026-12-12-stage-3-trust-safety-a11y-closure-design.md`

**Research:** `docs/research/2026-12-12-svg-execution-context.md`

## Global Constraints

- الفرع `feat/a11y-editor-chrome-2026-12-12` عند baseline `e52ad79`؛ الشجرة متسخّة وتضم تغييرات المالك وPhase 2 وM12.
- العمل في الشجرة الحالية؛ لا worktree جديد لأن M12 غير مودع.
- Node `22.12+`؛ لا ترقية أو إضافة dependency.
- TDD إلزامي: اختبار RED ملاحظ قبل تعديل الإنتاج، ثم GREEN، ثم اختبارات الجيران.
- دالة ≤ 120 سطرًا، ملف إنتاج ≤ 700 سطرًا، nesting ≤ 4، parameters ≤ 4.
- لا تنقص التغطية عن baseline؛ بوابة coverage تبقى 90% lines / 75% branches / 90% functions.
- لا lint warning جديد؛ تُسجَّل التحذيرات الستة السابقة إن بقيت.
- `EDITOR_SCRIPT` و`PREVIEW_SCRIPT` يبقيان متطابقين byte-for-byte مع baseline Stage 3.
- لا تعديل `src/components/useCanvasMessages.ts` أو `src/components/canvasFrameRole.ts` أو `src/editor/render.ts` أو `src/editor/canvasScripts.ts`.
- Prettier على ملفات Stage 3 المتغيّرة فقط. ملفات `e2e/canvasMeasurement.spec.ts` و`e2e/typing.spec.ts` و`src/editor/projectJson.test.ts` خارج النطاق ولا تُنسّق.
- `docs/PROJECT_REVIEW-2026-12-12.md` هو سجل الأدلة النهائي. لا تعديل `.superpowers/sdd/**`.
- لا commit ولا push ولا merge ولا rebase ولا staging ولا cleanup ولا إعادة تنسيق شاملة.

## Review Focus

1. **SVG باسم محلي `script` وبادئة namespace مختلفة:** يجب أن يُرفض من الاستيراد ومن ZIP، مع بقاء SVG benign مقبولًا.
2. **سياق SVG المستقل:** الرفض يثبت defense in depth لملف `.svg` مستقل، ولا يُوصف كـSVG sanitizer شامل؛ مسار الرفع المحلي لا يمرّ بالبوابة.
3. **أول كتابة persistence بعد الاستيراد:** runtime و`localStorage` يجب أن يحملا `trusted:false` في العملية نفسها، لا في `set()` لاحق.
4. **مسار Tab الحقيقي:**.focus() على lane لا يثبت traversal؛ يجب أن ينتقل التركيز من زر المسار إلى lane بالضغط على Tab.
5. **انزياح الشجرة المختلطة:** hashes وdiff يجب أن يثبتا بقاء الملفات المحظورة وسكربتات الـcanvas كما هي، وأن Stage 3 لم ينظف تغييرات المالك.

## Not Verified / Deferred

- لا يغطي W1 بقية هجمات SVG مثل event attributes أو CSS أو payload tricks؛ خارج النطاق.
- لا توجد مصفوفة browser-by-browser تثبت سياق تنفيذ SVG في كل متصفح.
- `readFileAsAsset()` لا يمرّ عبر `isSafeAsset()`؛ مسار الرفع المحلي خارج النطاق.
- W2 لا ينقّي جلسات قديمة contaminated بـ`trusted:true` ولا يغيّر ترتيب الثقة في `setProject()` و`loadDemo()`.
- لم يُشغّل remote CI أو production image أو clean checkout؛ Stage 3 يبقى diff محليًا.

---

## File Map

### Production and tests

- `src/editor/assets.ts`: يضيف detector داخليًا لوسم SVG ذي local name=`script` إلى `isSafeAsset()`.
- `src/editor/assets.test.ts`: يثبت رفض `<script>` و`<svg:script>` والـcasing، ويقبل SVG benign.
- `src/export/site.test.ts`: يثبت أن الأصل ذي namespace prefix يُسقط من `sanitizeProject()` ومن ZIP.
- `src/editor/storeIo.ts`: يضع `projectTrusted:false` داخل patch الاستيراد نفسها ويحذف `set()` اللاحق.
- `src/editor/store.test.ts`: يثبت قيمة `trusted:false` في أول session محفوظة بعد الاستيراد.
- `e2e/timeline.spec.ts`: يثبت انتقال Tab من زر المسار إلى `TrackLane` ثم Enter.
- `src/components/TimelineTracks.tsx`: Prettier فقط؛ لا تغيير سلوكي أو refactor.

### Evidence and governance

- `docs/PROJECT_REVIEW-2026-12-12.md`: سجل الأدلة والحكم التنفيذي والتقرير النهائي.
- `tasks/BACKLOG.md`: statuses صحيحة، baseline نهائي، وجدول Stage 3.
- `tasks/README.md`: عدد اختبارات الوحدة المقاس بعد الجولة النهائية.
- `tasks/A1-secure-untrusted-rendering.md` حتى `tasks/D3-error-boundary.md`: status metadata وevidence pointer؛ نصوص التاريخ دون إعادة كتابة.
- `docs/SETUP.md`: تصحيح سطر Linux الوحيد الذي ما زال يقول Node 20+.
- `.ai/rules/code-style.md`: LF Reality وB1 كحالة منفَّذة.
- `.ai/rules/testing.md`: baseline النهائي، E2E قائم، وحدود component coverage.
- `.ai/rules/quality.md`: baseline وhotspots المقياسة.
- `.ai/rules/security.md`: ضوابط W1/W2 وحدود SVG الصريحة.
- `AGENTS.md`: baseline، أكبر ملف، وسياسة sandbox Reality.
- `.github/instructions/tests.instructions.md` و`.cursor/rules/project-conventions.mdc`: baseline coverage.
- `.ai/rules/project.md` و`.ai/rules/deployment.md` و`.ai/rules/i18n.md` و`.claude/CLAUDE.md` و`.github/copilot-instructions.md` و`.junie/guidelines.md` و`.aider.conf.yml`: verification فقط؛ لا تعديل إن كانت مطابقة.

### Explicitly untouched

- `src/components/useCanvasMessages.ts`
- `src/components/canvasFrameRole.ts`
- `src/editor/render.ts`
- `src/editor/canvasScripts.ts`
- `src/editor/projectJson.ts`
- `src/export/site.ts`
- `.superpowers/sdd/**`

---

### Task 1: Baseline and evidence lock

**Files:**

- Read only: repository state and referenced production files
- Create: none

**Interfaces:**

- Consumes: approved spec and current dirty working tree
- Produces: exact baseline outputs plus forbidden-file hashes used by Tasks 2–7

- [ ] **Step 1: Record repository and tool state**

Run:

```powershell
git status --short
git branch --show-current
git rev-parse --short HEAD
node --version
npm --version
```

Expected: branch `feat/a11y-editor-chrome-2026-12-12`, HEAD `e52ad79`, Node `v24.15.0` or a newer 22.12+ runtime, and the already-known mixed dirty paths. Record any difference before editing.

- [ ] **Step 2: Run the unit baseline**

Run: `npm test`

Expected: exit 0. The inherited Phase 2 baseline is 545/545; record the exact current count.

- [ ] **Step 3: Run the coverage baseline**

Run: `npm run test:coverage`

Expected: exit 0 at or above 97.23% lines / 84.96% branches / 94.73% functions. Record exact output.

- [ ] **Step 4: Run static and build baselines**

Run, in order:

```powershell
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit
```

Expected: lint exit 0 with the same six pre-existing warnings and no new warning; TypeScript, build, CSP, and audit green.

- [ ] **Step 5: Run the browser baseline**

Run: `npm run test:e2e`

Expected: exit 0. The inherited baseline is 121/121; record exact count.

- [ ] **Step 6: Capture the global formatting baseline**

Run: `npx prettier --check .`

Expected: exit 1 for exactly four known files: `src/components/TimelineTracks.tsx` (the in-scope M12 formatting debt) plus `e2e/canvasMeasurement.spec.ts`, `e2e/typing.spec.ts`, and `src/editor/projectJson.test.ts` (the three out-of-scope dirty files). The design, research note, and this plan must already pass; do not format the three out-of-scope files.

- [ ] **Step 7: Capture forbidden-file and script hashes**

Run:

```powershell
Get-FileHash src/editor/render.ts -Algorithm SHA256
Get-FileHash src/components/useCanvasMessages.ts -Algorithm SHA256
Get-FileHash src/components/canvasFrameRole.ts -Algorithm SHA256
Get-FileHash src/editor/canvasScripts.ts -Algorithm SHA256
node --experimental-strip-types --input-type=module -e "import { createHash } from 'node:crypto'; import { EDITOR_SCRIPT, PREVIEW_SCRIPT } from './src/editor/canvasScripts.ts'; const h=(s)=>createHash('sha256').update(s).digest('hex'); console.log(JSON.stringify({editor:h(EDITOR_SCRIPT),preview:h(PREVIEW_SCRIPT)}))"
```

Expected: six values recorded verbatim. These values are the comparison baseline for the final task.

- [ ] **Step 8: Capture the reviewed diff without staging it**

Run: `git diff --stat`

Expected: no Stage 3 production edit yet. Do not run `git add`.

---

### Task 2: W1: reject an SVG script element regardless of namespace prefix

**Files:**

- Modify: `src/editor/assets.test.ts`
- Modify: `src/export/site.test.ts`
- Modify: `src/editor/assets.ts:33-41`

**Interfaces:**

- Consumes: `isSafeAsset(mimeType: string, src: string): boolean`
- Produces: the same public interface; it returns `false` for an SVG start tag whose local name is `script`, with or without a namespace prefix

- [ ] **Step 1: Add the focused failing unit test**

Import `isSafeAsset` in `src/editor/assets.test.ts` and add:

```ts
describe('SVG script elements', () => {
  it('should reject an SVG script element when its local name is script', () => {
    const cases = [
      '<script>alert(1)</script>',
      '<svg:script xmlns:svg="http://www.w3.org/2000/svg">alert(1)</svg:script>',
      '<x:script>alert(1)</x:script>',
      '<SCRIPT>alert(1)</SCRIPT>',
    ]

    for (const markup of cases) {
      const src = `data:image/svg+xml,${encodeURIComponent(markup)}`
      assert.equal(isSafeAsset('image/svg+xml', src), false)
    }
  })

  it('should accept SVG content when its local name is not script', () => {
    const cases = [
      '<svg><rect width="10" height="10" /></svg>',
      '<svg><text>hello</text></svg>',
      '<x:scripture>hello</x:scripture>',
      '<x:script-widget xmlns:x="urn:test">hello</x:script-widget>',
    ]

    for (const markup of cases) {
      const src = `data:image/svg+xml,${encodeURIComponent(markup)}`
      assert.equal(isSafeAsset('image/svg+xml', src), true)
    }
  })
})
```

- [ ] **Step 2: Run the unit test and observe RED**

Run: `node --experimental-strip-types --test src/editor/assets.test.ts`

Expected: the prefixed `script` cases fail because `isSafeAsset()` returns `true`; the `script-widget` boundary case also fails because the old `\b` boundary is broader than the exact local name; ordinary benign SVG passes.

- [ ] **Step 3: Extend the existing import/export boundary test**

In the existing `drops assets that are not allowed types or carry script handlers` test in `src/export/site.test.ts`, add this asset to both the imported array and the manually hostile export project:

```ts
{
  id: 'a5',
  name: 'evil-ns.svg',
  mimeType: 'image/svg+xml',
  src:
    'data:image/svg+xml,' +
    encodeURIComponent('<svg:script xmlns:svg="http://www.w3.org/2000/svg">alert(5)</svg:script>'),
}
```

In the hostile project, add an image node that references `asset:a5`:

```ts
const hostileImage = createNode('image', 'hostile-svg')
hostileImage.props = { src: 'asset:a5', alt: 'أصل معادٍ' }
hostile.pages[0].root.children = [hostileImage]
```

Keep the expected imported ids as `['a3', 'a4']`, the expected exported asset paths as `[]`, and assert that the generated HTML does not include `assets/evil-ns.svg`.

- [ ] **Step 4: Run the boundary test and observe RED**

Run: `node --experimental-strip-types --test src/export/site.test.ts`

Expected: the namespace-prefixed asset survives sanitization or export, so the assertions fail before production changes.

- [ ] **Step 5: Implement the minimal detector**

In `src/editor/assets.ts`, keep the existing MIME, data-URL, and event-handler checks. Add a module-private constant and use it in `isSafeAsset()`:

```ts
const SVG_SCRIPT_ELEMENT_PATTERN = /<(?:[^\s<>/:]+:)?script(?=[\s/>])/i
```

The check must reject when `SVG_SCRIPT_ELEMENT_PATTERN.test(text)` is true. Add a short security comment explaining that namespace prefixes cannot hide an SVG `script` element and that this detector is intentionally not a complete SVG sanitizer. Do not add a dependency, XML parser, MIME allowlist change, size change, or new public helper.

- [ ] **Step 6: Run the focused tests and observe GREEN**

Run:

```powershell
node --experimental-strip-types --test src/editor/assets.test.ts src/export/site.test.ts
```

Expected: exit 0; prefixed and plain script elements are rejected, the benign SVG is accepted, and the hostile asset is absent from import and ZIP output.

- [ ] **Step 7: Run W1 neighbor tests**

Run:

```powershell
node --experimental-strip-types --test src/editor/projectJson.test.ts src/editor/assets.test.ts src/export/site.test.ts
```

Expected: exit 0 with no project JSON, asset, or export regression.

- [ ] **Step 8: Format only W1 changed files**

Run:

```powershell
npx prettier --write src/editor/assets.ts src/editor/assets.test.ts src/export/site.test.ts
npx prettier --check src/editor/assets.ts src/editor/assets.test.ts src/export/site.test.ts
```

Expected: exit 0.

- [ ] **Step 9: Review the W1 checkpoint without committing**

Run:

```powershell
git diff -- src/editor/assets.ts src/editor/assets.test.ts src/export/site.test.ts
git status --short
```

Expected: only the three W1 files differ from the Task 1 baseline. Do not stage or commit.

---

### Task 3: W2: persist an imported project as untrusted atomically

**Files:**

- Modify: `src/editor/store.test.ts:173-220`
- Modify: `src/editor/storeIo.ts:20-37`

**Interfaces:**

- Consumes: `commit(patch: { project: Project } & Record<string, unknown>)`, `PROJECT_STORAGE_KEY`, and `serializeSession()`
- Produces: unchanged public APIs; the import commit patch contains `projectTrusted: false`, and the first persisted session contains `trusted: false`

- [ ] **Step 1: Add the deterministic fake-storage regression test**

In `src/editor/store.test.ts`, import `PROJECT_STORAGE_KEY` from `./persist.ts` and add this test inside `editor store: trust boundary`:

```ts
it('should persist an imported project as untrusted when the import is committed', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const values = new Map<string, string>()
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
  }

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: storage,
  })

  try {
    reset()
    assert.equal(store().importProjectJson(JSON.stringify(createProject('مشروع مستورد'))), true)
    assert.equal(store().projectTrusted, false)

    const persisted = storage.getItem(PROJECT_STORAGE_KEY)
    assert.ok(persisted)
    assert.equal((JSON.parse(persisted) as { trusted?: boolean }).trusted, false)
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})
```

In the existing `reports an import error without touching the project` test, add `assert.equal(store().projectTrusted, true)` after the failed import. This pins that a failed import leaves the trust flag unchanged.

- [ ] **Step 2: Run the store test and observe RED**

Run: `node --experimental-strip-types --test src/editor/store.test.ts`

Expected: runtime trust is `false`, but the persisted JSON is `trusted:true`; the new assertion fails before production changes.

- [ ] **Step 3: Make the import transition atomic**

In `src/editor/storeIo.ts`, add `projectTrusted: false` to the existing `commit({...})` object in `importProjectJson()`. Delete the later `set({ projectTrusted: false })` statement. Keep `syncDesignFromProject(parsed.project)` after `commit()` and keep every other import field unchanged.

- [ ] **Step 4: Run the store test and observe GREEN**

Run: `node --experimental-strip-types --test src/editor/store.test.ts`

Expected: exit 0; runtime and first persisted session both carry `false`.

- [ ] **Step 5: Run W2 neighbor tests**

Run:

```powershell
node --experimental-strip-types --test src/editor/store.test.ts src/editor/persist.test.ts
```

Expected: exit 0; failed imports remain non-mutating, successful imports persist untrusted, and persistence round trips still pass.

- [ ] **Step 6: Format only W2 changed files**

Run:

```powershell
npx prettier --write src/editor/storeIo.ts src/editor/store.test.ts
npx prettier --check src/editor/storeIo.ts src/editor/store.test.ts
```

Expected: exit 0.

- [ ] **Step 7: Review the W2 checkpoint without committing**

Run:

```powershell
git diff -- src/editor/storeIo.ts src/editor/store.test.ts
```

Expected: the production diff is one added patch field plus deletion of the later `set()`; no `src/editor/store.ts` or `src/editor/persist.ts` change.

---

### Task 4: M12: prove real Tab traversal and close the timeline task

**Files:**

- Modify: `e2e/timeline.spec.ts:80-89`
- Format only: `src/components/TimelineTracks.tsx`
- Verify unchanged: `src/editor/timeline.ts`, `src/editor/timeline.test.ts`

**Interfaces:**

- Consumes: the existing `TrackLane` DOM contract (`role="button"`, `tabIndex={0}`, accessible name `المسار: <track name>`)
- Produces: Playwright evidence that a keyboard user reaches the lane by Tab and selects it with Enter; no production API change

- [ ] **Step 1: Strengthen the existing lane E2E test**

In the first test in `e2e/timeline.spec.ts`, replace direct lane focus with a Tab traversal from the preceding track-list button:

```ts
const trackButton = page.getByRole('button', { name: 'عنوان', exact: true })
await expect(trackButton).toBeVisible()
await trackButton.focus()
await expect(trackButton).toBeFocused()

await page.keyboard.press('Tab')
await expect(lane).toBeFocused()

await page.keyboard.press('Enter')
await expect(lane).toHaveAttribute('aria-pressed', 'true')
```

Keep the existing role and initial `aria-pressed="false"` assertions.

- [ ] **Step 2: Run the focused E2E test**

Run: `npx playwright test e2e/timeline.spec.ts`

Expected: 4/4 pass on the current M12 implementation. If Tab does not reach the lane, stop, record the focus-order failure, and diagnose the DOM order. Do not change production behavior; `TimelineTracks.tsx` remains formatting-only in Stage 3.

- [ ] **Step 3: Run the timeline unit tests**

Run: `node --experimental-strip-types --test src/editor/timeline.test.ts`

Expected: 11/11 pass.

- [ ] **Step 4: Format the one in-scope component file**

Run:

```powershell
npx prettier --write src/components/TimelineTracks.tsx
npx prettier --check src/components/TimelineTracks.tsx
```

Expected: exit 0. Do not format `src/editor/timeline.ts` or `src/editor/timeline.test.ts` if Prettier reports no change.

- [ ] **Step 5: Review the M12 checkpoint without committing**

Run:

```powershell
git diff -- src/components/TimelineTracks.tsx e2e/timeline.spec.ts
git diff -- src/editor/timeline.ts src/editor/timeline.test.ts
```

Expected: the component diff is formatting only; the E2E diff replaces direct focus with Tab; no new model or keyframe behavior appears.

---

### Task 5: Run the final matrix and write the verification ledger

**Files:**

- Create: `docs/PROJECT_REVIEW-2026-12-12.md`

**Interfaces:**

- Consumes: the exact outputs from Tasks 1–4
- Produces: the final verification values consumed by Tasks 6–7 and the report skeleton with no stale placeholder

- [ ] **Step 1: Run all unit and coverage gates**

Run:

```powershell
npm test
npm run test:coverage
```

Expected: exit 0. Record exact unit count and exact lines/branches/functions percentages. The inherited baseline is 545 unit tests and 97.23/84.96/94.73; no coverage decrease is allowed.

- [ ] **Step 2: Run static, build, security, and dependency gates**

Run:

```powershell
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit
```

Expected: exit 0; no new lint warning; TypeScript, build, CSP, and audit green.

- [ ] **Step 3: Run the complete E2E suite**

Run: `npm run test:e2e`

Expected: exit 0; record exact count. The inherited baseline is 121/121.

- [ ] **Step 4: Check changed-file formatting and the known global exceptions**

Run:

```powershell
npx prettier --check src/editor/assets.ts src/editor/assets.test.ts src/export/site.test.ts src/editor/storeIo.ts src/editor/store.test.ts src/components/TimelineTracks.tsx e2e/timeline.spec.ts docs/superpowers/specs/2026-12-12-stage-3-trust-safety-a11y-closure-design.md docs/research/2026-12-12-svg-execution-context.md docs/superpowers/plans/2026-12-12-stage-3-trust-safety-a11y-closure.md
npx prettier --check .
```

Expected: the changed-file command exits 0. The global command exits 1 only for `e2e/canvasMeasurement.spec.ts`, `e2e/typing.spec.ts`, and `src/editor/projectJson.test.ts`; record those as pre-existing dirty-tree exceptions, not Stage 3 failures.

- [ ] **Step 5: Compare forbidden-file and script hashes**

Repeat the exact Task 1 Step 7 commands.

Expected: every file hash and both script hashes match Task 1 byte-for-byte. Any difference blocks completion.

- [ ] **Step 6: Check whitespace and local diff health**

Run:

```powershell
git diff --check
git diff --stat
git status --short
```

Expected: `git diff --check` exits 0; no unexpected file appears in the Stage 3 status list. Record all remaining mixed owner/Phase 2 paths separately from Stage 3 paths.

- [ ] **Step 7: Create the report skeleton and freeze the verification ledger**

Create `docs/PROJECT_REVIEW-2026-12-12.md` in Arabic with these exact sections:

1. `الحكم التنفيذي`: state `مسودة حتى اكتمال المراجعة المستقلة`; do not claim final acceptance yet.
2. `حالة المستودع`: project path, branch, HEAD, dirty-tree inventory, and the explicit no-commit/no-push constraint.
3. `سجل التحقق النهائي`: one row per command from Steps 1–6 with command, exit code, exact decisive output, and `VERIFIED` when the observed result matches the expected result, including the known global Prettier exit 1.
4. `الانحرافات والتحذيرات السابقة`: six lint warnings if still present, the three global Prettier exceptions, and a separation between Stage 3, owner, and Phase 2 changes in the dirty tree.
5. `ما لم يُتحقق منه`: include browser-by-browser SVG matrix, complete SVG sanitizer coverage, local upload path, old poisoned sessions, and `setProject()`/`loadDemo()` ordering.

No value may be estimated. Use command output only. Format the file and confirm `npx prettier --check docs/PROJECT_REVIEW-2026-12-12.md` passes.

---

### Task 6: Reconcile task metadata and governance with measured reality

**Files:**

- Modify: `tasks/BACKLOG.md`
- Modify: `tasks/README.md`
- Modify: `tasks/A1-secure-untrusted-rendering.md`
- Modify: `tasks/A2-autosave-quota-safety.md`
- Modify: `tasks/A3-upgrade-vite-audit.md`
- Modify: `tasks/B1-strict-test-types.md`
- Modify: `tasks/B2-node-coverage-gate.md`
- Modify: `tasks/B3-share-payload-limit.md`
- Modify: `tasks/B4-security-headers-csp.md`
- Modify: `tasks/C1-e2e-smoke-tests.md`
- Modify: `tasks/C2-lazy-site-viewer.md`
- Modify: `tasks/C3-exported-page-lang.md`
- Modify: `tasks/C4-refresh-project-docs.md`
- Modify: `tasks/D1-prettier-normalization.md`
- Modify: `tasks/D2-schema-version-release.md`
- Modify: `tasks/D3-error-boundary.md`
- Modify: `docs/SETUP.md`
- Modify: `.ai/rules/code-style.md`
- Modify: `.ai/rules/testing.md`
- Modify: `.ai/rules/quality.md`
- Modify: `.ai/rules/security.md`
- Modify: `AGENTS.md`
- Modify: `.github/instructions/tests.instructions.md`
- Modify: `.cursor/rules/project-conventions.mdc`
- Verify only: `.ai/rules/project.md`, `.ai/rules/deployment.md`, `.ai/rules/i18n.md`, `.claude/CLAUDE.md`, `.github/copilot-instructions.md`, `.junie/guidelines.md`, `.aider.conf.yml`

**Interfaces:**

- Consumes: the frozen verification ledger in `docs/PROJECT_REVIEW-2026-12-12.md`
- Produces: task statuses and shared rules that match the measured repository; no new dependency or product behavior

- [ ] **Step 1: Repair the malformed task tables in `tasks/BACKLOG.md`**

Rewrite the Wave A–D task rows so each row has exactly: `Status | ID | Task | Priority | Size | Dependencies`. Set all fourteen historical tasks to `[x]`: A1–A3, B1–B4, C1–C4, D1–D3. Preserve their current descriptions, priorities, sizes, and dependency lists.

- [ ] **Step 2: Add a Stage 3 closure table to `tasks/BACKLOG.md`**

Add a section dated `2026-12-13` with rows for M9, M10, M11, M12, W1, and W2. Each row uses `[x]`, names the relevant commit or local diff, and points to `docs/PROJECT_REVIEW-2026-12-12.md` for final evidence. Do not create six new task files.

- [ ] **Step 3: Replace the backlog quality baseline with measured values**

In `tasks/BACKLOG.md`, use the Task 5 ledger for unit/E2E counts, coverage, lint warnings, bundle sizes, and build result. Set the current file-size row to the measured largest file, expected `src/editor/projectJson.test.ts` at 694 lines. Set Node to `>=22.12.0`. State that global Prettier has three known dirty-tree exceptions outside Stage 3; do not claim zero unformatted files while those paths remain dirty.

- [ ] **Step 4: Remove stale backlog claims**

In `tasks/BACKLOG.md`, replace the `store.ts` 663/879 and `i18n.ts` 725 statement with the measured current sizes. Keep the Future Work item for `allow-same-origin` marked complete with commit `b3eee6a`, because both editor and share canvases now use the opaque-origin/postMessage design. Do not delete historical Waves.

- [ ] **Step 5: Update the task-file status metadata**

In each of the fourteen `tasks/*.md` files, change only the `**Status**` value from `[ ]` to `[x]` and add an `**Evidence**` row with the commit(s) below. Preserve `Current State`, historical baselines, implementation steps, and checklist text as history.

```text
A1: 0edcc32, 6f7f55a
A2: 2fbbd30, 7af7e52
A3: 70c4792
B1: d826256
B2: c8e1c81
B3: 12ae03e
B4: 9c53f9a, 45506b3, cff04f8
C1: 46ffbc1, 34fcd68, 7d633c6
C2: 18717ca, 281acff, bb253be
C3: 842c696, 9ff2061
C4: 51420b0
D1: 94c85f2
D2: 334d173, b2247e2
D3: 4002ca5, 96c9b76
```

Every Evidence row must also name `docs/PROJECT_REVIEW-2026-12-12.md` as the current verification record. D1's row must state that its commit normalized HEAD while the current mixed working tree has three out-of-scope formatting exceptions.

- [ ] **Step 6: Update `tasks/README.md` and `docs/SETUP.md`**

Replace `194+ unit tests` with the exact Task 5 unit count. In `docs/SETUP.md`, change the Linux instruction `Node 20+` to `Node 22.12+`; keep the Node 20 rejection already stated at the top of that file.

- [ ] **Step 7: Update shared testing and quality rules**

In `.ai/rules/testing.md`:

- Keep Component = `Not established`; no DOM runner is added.
- Change E2E from `Not established` to the established `npm run test:e2e` path.
- Replace the coverage baseline with Task 5's exact values.
- State that React components lack a DOM runner, the store has targeted unit tests, and browser flows use Playwright.

In `.ai/rules/quality.md`:

- Replace the coverage baseline with Task 5's values.
- Remove the claim that all React components and the store are untested.
- Update measured hotspots: `store.ts` is 314 lines and its creator callback has 117 non-comment lines; `projectJson.ts` is 456; `persist.ts` is 96; `render.ts` is 572. State that the largest source/test file is 694 lines and every file remains under 700.

- [ ] **Step 8: Update code-style and security rules**

In `.ai/rules/code-style.md`, state that `.gitattributes` and Prettier enforce LF, and change the B1 line from future tense to `tsc -b` already type-checking tests.

In `.ai/rules/security.md`, add two verified controls:

- Import/export reject an SVG element whose local name is `script`, with or without namespace prefix. State that this is not a complete SVG sanitizer and that `readFileAsAsset()` does not call the guard.
- Import sets and persists `projectTrusted:false` atomically on the first write.

Remove the stale claim that async/event-handler errors are not caught; D3 commits `4002ca5` and `96c9b76` cover render and async/event-handler failures.

- [ ] **Step 9: Update `AGENTS.md` and pointer baselines**

In `AGENTS.md`, use the Task 5 coverage values, set the largest file to 694, and replace the stale security sentence with: both editor and share canvases use `sandbox="allow-scripts"` without `allow-same-origin`; the editor uses the measured postMessage bridge. Add the W1/W2 controls in one sentence.

In `.github/instructions/tests.instructions.md` and `.cursor/rules/project-conventions.mdc`, replace `94.73% lines` with the exact Task 5 line coverage.

- [ ] **Step 10: Verify pointer files without unnecessary churn**

Read `.ai/rules/project.md`, `.ai/rules/deployment.md`, `.ai/rules/i18n.md`, `.claude/CLAUDE.md`, `.github/copilot-instructions.md`, `.junie/guidelines.md`, and `.aider.conf.yml`. Leave each unchanged unless it contains a statement disproved by Task 5. Record the verification in the report; do not duplicate the `.ai/rules` content into pointer files.

- [ ] **Step 11: Format and review governance files**

Run Prettier only on the governance files changed in Steps 1–10:

```powershell
npx prettier --write tasks/BACKLOG.md tasks/README.md tasks/A1-secure-untrusted-rendering.md tasks/A2-autosave-quota-safety.md tasks/A3-upgrade-vite-audit.md tasks/B1-strict-test-types.md tasks/B2-node-coverage-gate.md tasks/B3-share-payload-limit.md tasks/B4-security-headers-csp.md tasks/C1-e2e-smoke-tests.md tasks/C2-lazy-site-viewer.md tasks/C3-exported-page-lang.md tasks/C4-refresh-project-docs.md tasks/D1-prettier-normalization.md tasks/D2-schema-version-release.md tasks/D3-error-boundary.md docs/SETUP.md .ai/rules/code-style.md .ai/rules/testing.md .ai/rules/quality.md .ai/rules/security.md AGENTS.md .github/instructions/tests.instructions.md .cursor/rules/project-conventions.mdc
npx prettier --check tasks/BACKLOG.md tasks/README.md tasks/A1-secure-untrusted-rendering.md tasks/A2-autosave-quota-safety.md tasks/A3-upgrade-vite-audit.md tasks/B1-strict-test-types.md tasks/B2-node-coverage-gate.md tasks/B3-share-payload-limit.md tasks/B4-security-headers-csp.md tasks/C1-e2e-smoke-tests.md tasks/C2-lazy-site-viewer.md tasks/C3-exported-page-lang.md tasks/C4-refresh-project-docs.md tasks/D1-prettier-normalization.md tasks/D2-schema-version-release.md tasks/D3-error-boundary.md docs/SETUP.md .ai/rules/code-style.md .ai/rules/testing.md .ai/rules/quality.md .ai/rules/security.md AGENTS.md .github/instructions/tests.instructions.md .cursor/rules/project-conventions.mdc
```

Then run:

```powershell
git diff --check
git diff -- tasks .ai/rules AGENTS.md docs/SETUP.md .github/instructions .cursor/rules
```

Expected: no whitespace errors; only status, measured baseline, stale-policy, and setup corrections appear.

---

### Task 7: Complete the project review and obtain independent acceptance

**Files:**

- Modify: `docs/PROJECT_REVIEW-2026-12-12.md`
- Modify only if the reviewer finds an in-scope defect: the owning file from the File Map
- Review only: all Stage 3 files and hashes

**Interfaces:**

- Consumes: the complete diff, Task 5 verification ledger, and Task 6 governance reconciliation
- Produces: a final Arabic review report with an explicit acceptance verdict and no unsupported claims

- [ ] **Step 1: Complete the report findings matrix**

Add these sections to `docs/PROJECT_REVIEW-2026-12-12.md`:

1. `نطاق Stage 3`: selected approach, W1/W2/M12/report/governance, and all deferred work.
2. `نتائج M9–M12 وW1/W2`: one row per finding with file:line or commit, decisive test output, and the evidence-derived status `VERIFIED`, `INFERRED`, or `NOT VERIFIED`.
3. `حدود W1 الأمنية`: reject local name=`script` only; image/document context distinction; not a complete SVG sanitizer; local upload remains outside the guard.
4. `عقد W2 الذرّي`: commit-before-persist ordering and the persisted `trusted:false` proof.
5. `دليل M12`: unit and E2E evidence for real Tab traversal.
6. `مطابقة الحوكمة`: table of task IDs, statuses, evidence commits, and the final report pointer.
7. `القيود والمخاطر المتبقية`: old sessions, `setProject()`/`loadDemo()`, local upload, browser matrix, lint warnings, and three global Prettier exceptions.
8. `الrollback والتسليم`: local diff only; no commit/push; restore only Stage 3-owned paths after preserving the diff.

Set `الحكم التنفيذي` to `مكتمل بانتظار حكم المراجع المستقل` until Step 3 passes.

- [ ] **Step 2: Run a final self-check for unsupported claims**

Search the report for `TBD`, `TODO`, `guaranteed`, `safe`, and unverified numeric claims. Every number must have a command in `سجل التحقق النهائي`; every limitation must appear in `ما لم يُتحقق منه`.

- [ ] **Step 3: Dispatch a fresh read-only reviewer**

Give the reviewer:

- the approved spec and this plan;
- `git status --short` and `git diff`;
- explicit paths for untracked files, including the report and research note;
- the Task 1 and final forbidden-file/script hashes.

Ask it to report only correctness, security, scope, test, hash, or governance defects. It must not edit files.

- [ ] **Step 4: Resolve reviewer findings within scope**

For each valid finding, change only the owning in-scope file. If a new production defect appears, add a regression test, temporarily reverse only the proposed production hunk to observe RED, restore the hunk to observe GREEN, and preserve every unrelated hunk. Then rerun the full Task 5 matrix, hash comparison, and report ledger. If a governance/report finding changes, rerun Prettier and `git diff --check`. Do not modify `.superpowers/sdd/**` or expand W1/W2 scope.

- [ ] **Step 5: Run the final acceptance commands**

Run:

```powershell
npm test
npm run test:coverage
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit
npm run test:e2e
$stage3Files = @(
  'src/editor/assets.ts',
  'src/editor/assets.test.ts',
  'src/export/site.test.ts',
  'src/editor/storeIo.ts',
  'src/editor/store.test.ts',
  'src/components/TimelineTracks.tsx',
  'e2e/timeline.spec.ts',
  'docs/superpowers/specs/2026-12-12-stage-3-trust-safety-a11y-closure-design.md',
  'docs/research/2026-12-12-svg-execution-context.md',
  'docs/superpowers/plans/2026-12-12-stage-3-trust-safety-a11y-closure.md',
  'docs/PROJECT_REVIEW-2026-12-12.md',
  'tasks/BACKLOG.md',
  'tasks/README.md',
  'tasks/A1-secure-untrusted-rendering.md',
  'tasks/A2-autosave-quota-safety.md',
  'tasks/A3-upgrade-vite-audit.md',
  'tasks/B1-strict-test-types.md',
  'tasks/B2-node-coverage-gate.md',
  'tasks/B3-share-payload-limit.md',
  'tasks/B4-security-headers-csp.md',
  'tasks/C1-e2e-smoke-tests.md',
  'tasks/C2-lazy-site-viewer.md',
  'tasks/C3-exported-page-lang.md',
  'tasks/C4-refresh-project-docs.md',
  'tasks/D1-prettier-normalization.md',
  'tasks/D2-schema-version-release.md',
  'tasks/D3-error-boundary.md',
  'docs/SETUP.md',
  '.ai/rules/code-style.md',
  '.ai/rules/testing.md',
  '.ai/rules/quality.md',
  '.ai/rules/security.md',
  'AGENTS.md',
  '.github/instructions/tests.instructions.md',
  '.cursor/rules/project-conventions.mdc'
)
npx prettier --check $stage3Files
npx prettier --check .
git diff --check
```

Expected: all applicable gates pass. The Stage 3 file list passes Prettier; the global check fails only on `e2e/canvasMeasurement.spec.ts`, `e2e/typing.spec.ts`, and `src/editor/projectJson.test.ts`; forbidden hashes match.

- [ ] **Step 6: Record the independent verdict and finish the report**

Add the reviewer's exact verdict, findings disposition, final command results, and final dirty-tree inventory. Set `الحكم التنفيذي` to `مقبول` only if the reviewer reports no unresolved in-scope defect and every gate matches its expected result.

- [ ] **Step 7: Deliver the local branch as-is**

Run:

```powershell
git status --short
git diff --stat
git diff --check
```

Expected: the complete local Stage 3 diff is visible for the owner, with no staged files, no commit, no push, and no cleanup of unrelated changes.
