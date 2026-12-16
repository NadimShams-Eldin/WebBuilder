# Wave A — Preview Recovery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** استعادة التنقّل بين الصفحات من داخل المعاينة الحيّة، وجعل viewport للمعاينة يطابق عرض الجهاز المختار، مع تضمين `src/editor/projectIds.ts` في Git.

**Architecture:** يبقى التصميم القائم على إطارين: إطار المحرّر مخفي في وضع المعاينة، وإطار معاينة حي مستقل. يُضاف `previewRef` إلى نموذج الـcanvas، وتُصنّف رسالة `postMessage` إلى «محرّر» أو «معاينة» بعد التحقق من `event.source`؛ ثم يعرض إطار المعاينة نفسه بعرض الجهاز المختار.

**Tech Stack:** React 19 · TypeScript 6 strict · Zustand 5 · Playwright 1.65 · Node test runner 22.12+ · Tailwind CSS 4

**Spec:** `docs/superpowers/specs/2026-12-12-wave-a-preview-recovery-design.md`

## Global Constraints

- أبقِ `sandbox="allow-scripts"` فقط؛ لا تمنح `allow-same-origin` لأي إطار.
- لا تثق في `event.data.source` وحده؛ قارن `event.source` بمرجع `contentWindow` للإطار المعروف فقط.
- لا تغيّر `src/editor/render.ts` أو `PREVIEW_SCRIPT`؛ السكربت الحالي يرسل `navigate` بصورة صحيحة.
- لا تضف اعتماديات ولا تغيّر إعدادات المشروع أو TypeScript أو Tailwind.
- حافظ على تغييرات M12 والـa11y الموجودة في الشجرة؛ لا تعِد تنسيق ملفات خارج قائمة اللمس أدناه.
- استخدم تنسيق Prettier على الملفات التي يغيّرها هذا الـplan فقط.
- لا تنشئ commit أو push من دون موافقة صريحة للمالك؛ 이유는 وجود عمل غير ملتزم ومتداخل في الفرع. كل مهمة تنتهي بcheckpoint قابل للمراجعة بدل commit.
- التزم بقاعدة `strict`، وTypeScript يشمل الاختبارات، ولا يجوز نقصان التغطية عن خط الأساس المقيس في Task 1.

## Review Focus

1. رسالة `postMessage` من نافذة-parent أو نافذة غريبة يجب ألا تغيّر الصفحة النشطة.
2. رسالة المعاينة يجب ألا تُقبل خارج وضع المعاينة، ورسالة المحرّر يجب ألا تغيّر حالة المعاينة.
3. تنقّل إلى `pageId` غير موجود يجب أن يُتجاهل عبر `setActivePage` الحالي، من دون iframe فارغ أو crash.
4. جهاز أعرض من المساحة المتاحة يجب أن يظل قابلًا للتمرير، لا أن يُقصّ أو يتجاوز حافة الوصول.
5. تبديل الجهاز أثناء المعاينة يجب أن يغيّر viewport الفعلية فورًا، من دون فقد التنقّل أو حالة المكوّنات التفاعلية.

## File Structure

| الملف                                      | المسؤولية بعد التغيير                                        |
| ------------------------------------------ | ------------------------------------------------------------ |
| `src/components/useCanvasMessages.ts`      | تصنيف مصدر الرسالة إلى دور الإطار، وتوجيه `navigate`         |
| `src/components/useCanvasMessages.test.ts` | اختبارات وحدة خالصة لمصدر الرسالة ودوره                      |
| `src/components/useCanvasMeasurement.ts`   | تمرير `previewRef` إلى مستمع الرسائل من غير تغيير جسر القياس |
| `src/components/useCanvasModel.ts`         | إنشاء `previewRef` وربطه بطبقة القياس وإعادته إلى JSX        |
| `src/components/Canvas.tsx`                | ربط `previewRef` وتثبيت عرض جذر المعاينة على عرض الجهاز      |
| `src/components/CanvasArea.tsx`            | توسيط wrapper بعرض الجهاز وإتاحة التمرير عند التجاوز         |
| `e2e/workflows.spec.ts`                    | إثبات تنقّل صفحتين من المعاينة                               |
| `e2e/canvasFrame.spec.ts`                  | إثبات viewportDevice في المعاينة                             |
| `src/editor/projectIds.ts`                 | وحدة حجز المعرّفات؛ لا يتغير محتواها، بل تُضاف إلى Git       |

---

### Task 1: Restore Page Navigation from the Live Preview

**Files:**

- Create: `src/components/useCanvasMessages.test.ts`
- Modify: `src/components/useCanvasMessages.ts`
- Modify: `src/components/useCanvasMeasurement.ts`
- Modify: `src/components/useCanvasModel.ts`
- Modify: `src/components/Canvas.tsx`
- Modify: `e2e/workflows.spec.ts`

**Interfaces:**

- Consumes: `useEditorStore.setActivePage(pageId: string): void` و`iframeRef.current?.contentWindow` الموجودان في `useCanvasMeasurement`.
- Produces: `resolveCanvasFrameRole(source, editorWindow, previewWindow, preview): 'editor' | 'preview' | null` و`previewRef: React.RefObject<HTMLIFrameElement | null>`.

- [ ] **Step 1: Capture the current branch baseline before editing**

Run:

```powershell
git status --short
npm test
npm run test:coverage
npm run lint
npx tsc -b
npm run build
```

Expected: commands exit successfully except that `npm run lint` may print the branch's pre-existing warnings; record the warning count and coverage percentages. Do not change unrelated files while establishing this baseline.

- [ ] **Step 2: Write the failing source-routing unit tests**

Create `src/components/useCanvasMessages.test.ts` with this public behavior:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { resolveCanvasFrameRole } from './useCanvasMessages.ts'

describe('resolveCanvasFrameRole', () => {
  it('returns editor for the editor frame window', () => {
    const editor = {} as Window
    assert.equal(resolveCanvasFrameRole(editor, editor, null, false), 'editor')
  })

  it('returns preview for the preview frame window in preview mode', () => {
    const preview = {} as Window
    assert.equal(resolveCanvasFrameRole(preview, null, preview, true), 'preview')
  })

  it('rejects the preview frame window outside preview mode', () => {
    const preview = {} as Window
    assert.equal(resolveCanvasFrameRole(preview, null, preview, false), null)
  })

  it('rejects an unknown or missing message source', () => {
    const stranger = {} as Window
    assert.equal(resolveCanvasFrameRole(stranger, null, null, true), null)
    assert.equal(resolveCanvasFrameRole(null, null, null, true), null)
  })
})
```

- [ ] **Step 3: Write the failing preview-navigation E2E regression**

In `e2e/workflows.spec.ts`, add a test after the existing preview-mode test. Use the built-in two-page demo project; do not add another large project fixture.

```ts
test('a page link navigates the live preview to the other page', async ({ page }) => {
  await page.reload()
  await page.getByRole('button', { name: 'عرض', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'معاينة حية' }).click()

  const preview = page.frameLocator('iframe[data-kind="preview"]')
  await preview.getByRole('link', { name: 'الأصول', exact: true }).first().click()

  await expect(preview.getByRole('heading', { name: 'الأصول الأولية' })).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = localStorage.getItem('qitma-project')
        if (!raw) return null
        const session = JSON.parse(raw) as {
          activePageId: string
          project: { pages: Array<{ id: string; name: string }> }
        }
        const about = session.project.pages.find((item) => item.name === 'الأصول')
        return about && session.activePageId === about.id ? 'active' : session.activePageId
      }),
    )
    .toBe('active')
})
```

- [ ] **Step 4: Run both tests and verify the expected failures**

Run:

```powershell
node --experimental-strip-types --test src/components/useCanvasMessages.test.ts
npx playwright test e2e/workflows.spec.ts -g "a page link navigates"
```

Expected:

- Unit test fails because `resolveCanvasFrameRole` is not exported yet.
- E2E fails because the preview's `navigate` message is ignored; the second-page heading does not appear.

Do not change the test expectations to make these failures pass.

- [ ] **Step 5: Add the pure frame-role resolver**

In `src/components/useCanvasMessages.ts`, export this type and function before `useCanvasMessages`:

```ts
export type CanvasFrameRole = 'editor' | 'preview'

export function resolveCanvasFrameRole(
  source: MessageEventSource | null,
  editorWindow: Window | null,
  previewWindow: Window | null,
  preview: boolean,
): CanvasFrameRole | null {
  if (source !== null && source === editorWindow) return 'editor'
  if (preview && source !== null && source === previewWindow) return 'preview'
  return null
}
```

- [ ] **Step 6: Route preview navigation through an explicit preview frame reference**

Apply these exact interface changes:

1. In `src/components/useCanvasModel.ts`, import `useRef` from React, create `const previewRef = useRef<HTMLIFrameElement>(null)`, pass `previewRef` to `useCanvasMeasurement`, and return `previewRef` from the hook.
2. In `src/components/useCanvasMeasurement.ts`, add the parameter:

```ts
previewRef: React.RefObject<HTMLIFrameElement | null>
```

Pass it to `useCanvasMessages` without changing `iframeRef`, `useMeasureClient`, or the measurement reply listener.

3. In `src/components/useCanvasMessages.ts`, add the parameter:

```ts
previewRef: React.RefObject<HTMLIFrameElement | null>
```

At the start of `onMessage`, replace the single-frame check with:

```ts
const role = resolveCanvasFrameRole(
  event.source,
  iframeRef.current?.contentWindow ?? null,
  previewRef.current?.contentWindow ?? null,
  preview,
)
if (!role) return
if (event.data?.source !== 'qitma-canvas') return
```

For `navigate`, accept only the role required by the current mode:

```ts
if (event.data.type === 'navigate' && event.data.pageId) {
  const expectedRole: CanvasFrameRole = preview ? 'preview' : 'editor'
  if (role !== expectedRole) return
  onNavigate(event.data.pageId)
  return
}
```

Keep the existing `if (preview) return` before editor-only messages. Add `previewRef` to the hook's dependency list.

4. In `src/components/Canvas.tsx`, destructure `previewRef` from `useCanvasModel` and attach it to the preview frame:

```tsx
<iframe
  ref={previewRef}
  title={t('header.preview')}
  srcDoc={previewSrcDoc}
  sandbox="allow-scripts"
  className="absolute inset-0 block h-full w-full border-0 bg-white dark:bg-neutral-900"
  data-device={device}
  data-width={width}
  data-kind="preview"
/>
```

- [ ] **Step 7: Run the focused tests and verify they pass**

Run:

```powershell
node --experimental-strip-types --test src/components/useCanvasMessages.test.ts
npx playwright test e2e/workflows.spec.ts -g "a page link navigates"
```

Expected: the unit test reports 4 passing tests, and the E2E test passes.

- [ ] **Step 8: Run the neighboring regression set**

Run:

```powershell
npx playwright test e2e/workflows.spec.ts e2e/canvasFrame.spec.ts e2e/canvasMeasurement.spec.ts e2e/blocks.spec.ts
```

Expected: all selected tests pass. This proves editor selection, measurement, overlay, Modal, Toggle, and Tabs behavior did not regress.

- [ ] **Step 9: Format only the files touched by this task**

Run:

```powershell
npx prettier --write src/components/useCanvasMessages.ts src/components/useCanvasMessages.test.ts src/components/useCanvasMeasurement.ts src/components/useCanvasModel.ts src/components/Canvas.tsx e2e/workflows.spec.ts
npx prettier --check src/components/useCanvasMessages.ts src/components/useCanvasMessages.test.ts src/components/useCanvasMeasurement.ts src/components/useCanvasModel.ts src/components/Canvas.tsx e2e/workflows.spec.ts
```

Expected: the check exits 0. Do not format `TimelineTracks.tsx`, timeline specs, or other pre-existing unformatted files.

- [ ] **Step 10: Review the task checkpoint without committing**

Run:

```powershell
git diff --check
git diff -- src/components/useCanvasMessages.ts src/components/useCanvasMessages.test.ts src/components/useCanvasMeasurement.ts src/components/useCanvasModel.ts src/components/Canvas.tsx e2e/workflows.spec.ts
```

Expected: no whitespace errors; the diff contains only the source routing, `previewRef`, and the new regression test in addition to the pre-existing dual-frame work in the touched files. Report the checkpoint to the owner; do not commit.

---

### Task 2: Make the Live Preview Use the Selected Device Width

**Files:**

- Modify: `e2e/canvasFrame.spec.ts`
- Modify: `src/components/Canvas.tsx`
- Modify: `src/components/CanvasArea.tsx`

**Interfaces:**

- Consumes: `width` returned by `useCanvasModel`, currently `deviceWidths(design)[device]`.
- Produces: a preview iframe whose element width and inner viewport equal the selected device width.

- [ ] **Step 1: Write the failing device-width E2E test**

Add this test to `e2e/canvasFrame.spec.ts`:

```ts
test('the live preview uses the selected device viewport', async ({ page }) => {
  await seedCanvas(page)
  await page.getByRole('button', { name: 'لوحي' }).click()
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()

  const preview = page.frameLocator('iframe[data-kind="preview"]')
  await expect(preview.locator('html')).toBeVisible()
  await expect
    .poll(() =>
      preview.locator('html').evaluate((html) => html.ownerDocument.defaultView?.innerWidth ?? 0),
    )
    .toBe(768)

  await page.getByRole('button', { name: 'هاتف' }).click()
  await expect
    .poll(() =>
      preview.locator('html').evaluate((html) => html.ownerDocument.defaultView?.innerWidth ?? 0),
    )
    .toBe(640)
})
```

- [ ] **Step 2: Run the test and verify the expected failure**

Run:

```powershell
npx playwright test e2e/canvasFrame.spec.ts -g "live preview uses the selected device viewport"
```

Expected: FAIL. Before the fix, the preview fills the available canvas area, so its inner width is the container width rather than 768.

- [ ] **Step 3: Give the preview root the selected device width**

In `src/components/Canvas.tsx`, change the root layout to:

```tsx
<div
  className={preview ? 'relative h-full overflow-hidden' : 'relative shadow-sm'}
  style={preview ? { width } : { width: width * zoom, height: frameHeight * zoom }}
  onContextMenu={onCanvasContextMenu}
>
```

Keep the preview iframe's existing `absolute inset-0 ... w-full` classes. Because its containing root is now exactly `width` wide, the iframe's viewport is the device viewport.

- [ ] **Step 4: Center and scroll the device-width preview wrapper**

In `src/components/CanvasArea.tsx`, change the wrapper class to:

```tsx
<div ref={setNodeRef} className={preview ? 'mx-auto h-full w-max' : 'mx-auto w-max'}>
```

Keep the main area's `overflow-auto`. When `width` exceeds the available space, `w-max` preserves the full device width and the existing main scroll container keeps it reachable.

- [ ] **Step 5: Run the focused test and verify it passes**

Run:

```powershell
npx playwright test e2e/canvasFrame.spec.ts -g "live preview uses the selected device viewport"
```

Expected: PASS; the preview reports 768 after selecting tablet and 640 after switching to phone while preview remains active.

- [ ] **Step 6: Run the neighboring frame and preview regression set**

Run:

```powershell
npx playwright test e2e/canvasFrame.spec.ts e2e/canvasMeasurement.spec.ts e2e/workflows.spec.ts e2e/blocks.spec.ts
```

Expected: all selected tests pass.

- [ ] **Step 7: Format and review only the files touched by this task**

Run:

```powershell
npx prettier --write src/components/Canvas.tsx src/components/CanvasArea.tsx e2e/canvasFrame.spec.ts
npx prettier --check src/components/Canvas.tsx src/components/CanvasArea.tsx e2e/canvasFrame.spec.ts
git diff --check
git diff -- src/components/Canvas.tsx src/components/CanvasArea.tsx e2e/canvasFrame.spec.ts
```

Expected: formatting check exits 0, `git diff --check` is clean, and no unrelated layout file changed. Report the checkpoint; do not commit.

---

### Task 3: Track the ID Reservation Module and Run the Full Verification Matrix

**Files:**

- Stage unchanged: `src/editor/projectIds.ts`
- Verify related existing changes: `src/editor/projectJson.ts`, `src/editor/projectJson.test.ts`, `src/editor/createNode.ts`

**Interfaces:**

- Consumes: the existing `reserveProjectIds(value: unknown): void` API.
- Produces: a tracked `src/editor/projectIds.ts` that remains available to `src/editor/projectJson.ts` in any commit or clean checkout.

- [ ] **Step 1: Confirm the dependency before staging**

Run:

```powershell
git status --short src/editor/projectIds.ts src/editor/projectJson.ts src/editor/projectJson.test.ts src/editor/createNode.ts
Select-String -Path src/editor/projectJson.ts -Pattern "projectIds"
```

Expected: `projectIds.ts` is untracked and `projectJson.ts` imports `reserveProjectIds` from it. Do not modify the module's contents in this task.

- [ ] **Step 2: Stage the untracked module explicitly**

Run:

```powershell
git add -- src/editor/projectIds.ts
git status --short src/editor/projectIds.ts
```

Expected: status shows `A  src/editor/projectIds.ts`. Do not use `git add -A`, because the working tree contains unrelated M12 and SDD artifacts.

- [ ] **Step 3: Run the complete unit and coverage gates**

Run:

```powershell
npm test
npm run test:coverage
```

Expected: all unit tests pass, including the 4 new frame-role tests; coverage remains at or above Task 1's measured percentages and passes the 90/75/90 thresholds.

- [ ] **Step 4: Run static, build, security, and CSP gates**

Run:

```powershell
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit
```

Expected:

- `npm run lint` exits 0 and introduces no warning beyond the Task 1 baseline.
- TypeScript reports no errors.
- The production build succeeds.
- CSP hashes are up to date.
- `npm audit` reports 0 vulnerabilities.

- [ ] **Step 5: Run the full E2E suite**

Run:

```powershell
npm run test:e2e
```

Expected: the entire Playwright suite exits 0, including the new preview-navigation and device-viewport tests and the existing timeline/a11y tests in the working tree.

- [ ] **Step 6: Verify the final scope and index**

Run:

```powershell
git diff --check
git diff --cached --check
git status --short
git diff --stat
```

Expected:

- no whitespace errors;
- `src/editor/projectIds.ts` is staged as added;
- Wave A changes are limited to the files in the File Structure map;
- pre-existing Timeline/a11y/SDD changes remain present but untouched.

- [ ] **Step 7: Report the verified checkpoint without committing**

Report the exact command results, coverage percentages, lint warning delta, E2E count, staged paths, and remaining unrelated working-tree changes to the owner. Do not commit or push until the owner chooses the commit boundary.

---

## Plan Self-Review

- **Spec coverage:** H1 is covered by Task 1's source-routing unit tests and navigation E2E; H2 by Task 2's viewport E2E and layout changes; M1 by Task 3's explicit staging; safety, scope preservation, and verification are covered globally and in Tasks 1–3.
- **Step scan:** Every step names an exact file, interface, command, or expected observable result. No step depends on an undefined helper or placeholder.
- **Type consistency:** `resolveCanvasFrameRole` has one signature in the test and implementation; `previewRef` is consistently `React.RefObject<HTMLIFrameElement | null>`.
- **Review Focus:** Unknown source is pinned by unit tests; wrong-mode source by unit tests; invalid page id remains guarded by the existing store; overflow behavior remains covered by the scrollable layout and existing canvas tests; live device switching is pinned by Task 2.
- **Proportion:** The plan is longer than the short design because the repository has an existing dirty, dual-frame implementation, but it contains no full implementation bodies beyond the exact public resolver, test fixtures, and layout values required to remove ambiguity.
