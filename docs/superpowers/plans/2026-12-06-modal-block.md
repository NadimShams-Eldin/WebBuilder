# Modal Block Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** إضافة كتلة `modal` (نافذة منبثقة حاوية: أوّل طفل مُشغّل وبقيّة الأبناء محتوى) إلى محرّر قطمة، بتفاعل كامل (Esc + حصر التركيز + استعادته + زرّ إغلاق + نقر الخلفية) عبر سكربت ثابت واحد لكل صفحة، بلا أي مكتبة جديدة.

**Architecture:** الكتلة عقدة أولية عادية (`NODE_TYPE_GROUPS.interaction` + `CONTAINER_TYPES`) فتظهر في اللوحة والمفتش تلقائيًا؛ يولّدها `render.ts` (ترميز) و`renderBlocks.ts` (CSS الجاهز) كما في toggle/tabs؛ التفاعل من جسم سكربت ثابت `MODAL_SCRIPT_BODY` في وحدة جديدة `blockInteractions.ts` على نمط `ANIMATION_SCRIPT_BODY`/`INTERACTION_SCRIPT_BODY`، يُطلق عبر `pageRuntimeScript` ويُستثنى من كانفاس المحرّر وحده، وبصمته تدخل سياسة CSP عبر مصدر مركّبات واحد يستورده مولّد البصمات نفسه.

**Tech Stack:** React 19 + TypeScript 6 + Zustand 5 · اختبارات `node:test` · E2E Playwright (chromium حقيقي) · Vite 8.

**Spec:** `docs/superpowers/specs/2026-12-06-modal-carousel-design.md` (الملفان يغطّيان Modal وCarousel؛ هذه الخطة تنفّذ الأساس المشترك + Modal، وCarousel خطة تالية على نفس الأساس).

## Global Constraints

- كل قيمة نصية تمرّ على `escapeHtml`، وكل CSS عبر `sanitizeCssValue`/قائمة السماح (E1/E3). السكربت لا يقرأ أي نص مستخدم ولا يكتبه — سمات ثابتة فقط.
- أسماء الأصناف مشتقّة بـ`sanitizeId` (نمط `q-{id}`)؛ لا معرّفات عارية.
- الأجسام الجديدة (MODAL/CAROUSEL) لا تُطلق في `renderPageHtml(mode='editor')` وحده؛ الأجسام القائمة تبقى في كل الأنماط. المعاينة والتصدير والصفحات المرتبطة تحصل على الأجسام الجديدة.
- السكربت ثابت byte-for-byte؛ مركّبات CSP من مصدر واحد (`pageRuntimeScriptCombos` في `render.ts`) يستورده `scripts/generate-csp-hashes.mjs`؛ `npm run csp:check` بوابة.
- كل مهمة تنتهي بـcommit ببوابات خضراء كاملة: `npm test` · `npx playwright test` · `npm run lint` · `npx tsc -b` · `npx prettier --check .` · `npm run csp:check` · `npm run build`.
- النصوص العربية في الكود الجديد تُكتب مباشرة بأدوات write/edit — لا تمريرها عبر سكربتات PowerShell.
- الخصائص المنطقية الجديدة (`open`) تُسجّل في `inputToProp` و`sanitizeProps` مع اختبارَي RED→GREEN (درس مراجعة `disabled`).

## Review Focus

| الحالة                                         | السلوك المتوقّع                                                                         | الاختبار المثبّت                                                        |
| ---------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| نافذة بلا أطفال (لا مُشغّل ولا محتوى)          | لا تُولّد ترميزًا معطوبًا — لا trigger ولا backdrop                                     | Task 1 · `renders nothing for a modal without children`                 |
| نافذتان في نفس الصفحة                          | لكل نافذة حالتها المستقلة؛ Esc يُغلق العليا فقط                                         | Task 3 · `two modals stay independent and escape closes the top one`    |
| `open=true` عند تحميل الصفحة                   | النافذة ظاهرة بلا نقر (مفتوحة originally)                                               | Task 1 · `renders an initially open modal without the hidden attribute` |
| مستخدم لوحة مفاتيح فقط                         | Enter على المُشغّل يفتح والتركيز يدخل النافذة ويُحصَر، Esc يُغلق ويعود التركيز للمُشغّل | Task 3 · `keyboard focus moves into the dialog and comes back`          |
| `prefers-reduced-motion: reduce`               | لا حركة انتقالية عند الفتح                                                              | Task 2 · `collapses the dialog animation under reduced motion`          |
| اسم عقدة يحتوي وسومًا/اقتباسًا في `aria-label` | يُعرض مُفلَتًا ولا يكسر السمة                                                           | Task 1 · `escapes the dialog accessible name`                           |

---

### Task 1: النوع والافتراضيات والخصائص والترميز والـCSS

**Files:**

- Modify: `src/editor/types.ts` (`'modal'` في `NODE_TYPE_GROUPS.interaction` + `CONTAINER_TYPES` + `open?: boolean` في `NodeProps`)
- Modify: `src/editor/createNode.ts` (`modal: 'نافذة منبثقة'` في `NODE_TYPE_LABELS`)
- Modify: `src/editor/nodeDefaults.ts` (مدخل `modal`)
- Modify: `src/editor/render.ts` (حالة `case 'modal'` + `cls` guard)
- Modify: `src/editor/renderBlocks.ts` (`modalCss(cls: string): string`)
- Modify: `src/components/propertyFields.ts` (`CONTENT_FIELDS.modal` — الملف الفعلي للخريطة؛ `src/editor/propertyFields.ts` holds only the field types)
- Modify: `src/editor/locales/ar.ts` + `src/editor/locales/en.ts` (`block.modal`, `prop.open`)
- Modify: `src/components/propFields.ts` (`'open'` في قائمة المنطقية)
- Modify: `src/editor/projectJson.ts` (`open` في `sanitizeProps`)
- Test: `src/editor/render.test.ts` · `src/editor/i18n.test.ts` · `src/components/propFields.test.ts` · `src/editor/projectJson.test.ts`

**Interfaces:**

- Consumes: لا شيء (أول مهمّة).
- Produces: `nodeDefaults('modal')` تُرجع `{ props: { open: false }, style: { display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' } }`؛ `isContainerType('modal') === true`؛ `renderHtml(modalNode)` يُخرج الترميز أدناه؛ `modalCss(cls: string): string` يُخرج CSS الجاهز؛ `open` مسجّلة في نقطتَي التحويل.

- [x] **Step 1: اكتب الاختبارات الفاشلة** في `src/editor/render.test.ts` (وصف `modal block` جديد):

```ts
it('renders a modal as a trigger plus a hidden dialog', () => {
  const modal = createNode('modal', 'm_1')
  modal.name = 'تأكيد'
  const trigger = createNode('button', 'm_1t')
  const body = createNode('text', 'm_1b')
  body.props = { text: 'هل تريد المتابعة؟' }
  modal.children = [trigger, body]
  const html = renderHtml(modal)
  assert.match(html, /<div class="q-m_1" data-qmodal="q-m_1">/)
  assert.match(html, /<span class="q-m_1-trigger" data-qmodal-open="q-m_1">/)
  assert.match(html, /data-qid="m_1t"/)
  assert.match(html, /<div class="q-m_1-backdrop" data-qmodal-backdrop="q-m_1" hidden>/)
  assert.match(
    html,
    /<div class="q-m_1-dialog" role="dialog" aria-modal="true" aria-label="تأكيد" data-qmodal-dialog="q-m_1">/,
  )
  assert.match(
    html,
    /<button type="button" class="q-m_1-close" data-qmodal-close="q-m_1" aria-label="إغلاق">×<\/button>/,
  )
  assert.match(html, /هل تريد المتابعة؟/)
})

it('renders an initially open modal without the hidden attribute', () => {
  const modal = createNode('modal', 'm_2')
  modal.children = [createNode('button', 'm_2t'), createNode('text', 'm_2b')]
  const html = renderHtml(modal)
  assert.equal(html.includes('q-m_2-backdrop" data-qmodal-backdrop="q-m_2" hidden'), false)
  assert.match(html, /<div class="q-m_2-backdrop" data-qmodal-backdrop="q-m_2">/)
})

it('escapes the dialog accessible name', () => {
  const modal = createNode('modal', 'm_3')
  modal.name = '<script>x</script>&"'
  modal.children = [createNode('button', 'm_3t'), createNode('text', 'm_3b')]
  const html = renderHtml(modal)
  assert.equal(html.includes('<script>x'), false)
  assert.ok(html.includes('<script>'))
})

it('renders nothing for a modal without children', () => {
  assert.equal(renderHtml(createNode('modal', 'm_4')), '')
})

it('renders nothing for a modal whose id fails sanitizing', () => {
  assert.equal(renderHtml(createNode('modal', 'bad id!')), '')
})
```

وفي `src/editor/render.test.ts` (وصف `createNode` القائم):

```ts
it('builds a modal as a container with the open flag off', () => {
  const node = createNode('modal', 'md1')
  assert.equal(node.type, 'modal')
  assert.equal(node.name, 'نافذة منبثقة')
  assert.deepEqual(node.props, { open: false })
  assert.equal(node.style.display, 'flex')
  assert.equal(isContainerType('modal'), true)
})
```

وفي `src/editor/i18n.test.ts`:

```ts
it('labels the modal block and its open flag in both locales', () => {
  assert.equal(translate('ar', 'block.modal'), 'نافذة منبثقة')
  assert.equal(translate('en', 'block.modal'), 'Modal')
  assert.equal(translate('ar', 'prop.open'), 'مفتوح')
  assert.equal(translate('en', 'prop.open'), 'Open')
})
```

وفي `src/components/propFields.test.ts`:

```ts
it('coerces the modal open flag to a boolean', () => {
  assert.deepEqual(inputToProp('open', 'true'), { open: true })
  assert.deepEqual(inputToProp('open', 'false'), { open: false })
})
```

وفي `src/editor/projectJson.test.ts`:

```ts
it('keeps a modal open flag across serialize and parse', () => {
  const project = createProject('قطمة')
  const modal = createNode('modal', 'md1')
  modal.children = [createNode('button', 'md1t'), createNode('text', 'md1b')]
  modal.props = { open: true }
  project.pages[0].root.children = [modal]
  const parsed = parseProjectJson(serializeProject(project))
  assert.equal(parsed.ok, true)
  if (!parsed.ok) return
  const node = parsed.project.pages[0].root.children[0]
  assert.equal(node.props.open, true)
})
```

وفي `render.test.ts` (وصف `css whitelist` أو وصف CSS قائم) اختبار CSS:

```ts
it('emits the modal css with the backdrop, the dialog and the hidden rule', () => {
  const modal = createNode('modal', 'm_5')
  modal.children = [createNode('button', 'm_5t'), createNode('text', 'm_5b')]
  const css = renderCss(projectWith(modal))
  assert.match(
    css,
    /\.q-m_5-backdrop \{ position: fixed; inset: 0; display: grid; place-items: center;/,
  )
  assert.match(css, /\.q-m_5-backdrop\[hidden\] \{ display: none; \}/)
  assert.match(css, /\.q-m_5-dialog \{ position: relative; display: grid;/)
  assert.match(css, /\.q-m_5-trigger \{ display: contents; \}/)
  assert.match(
    css,
    /\.q-m_5-close \{ position: absolute; inset-block-start: 0\.5rem; inset-inline-end: 0\.5rem;/,
  )
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/)
  assert.ok(!css.includes('left: 0.5rem'))
})
```

- [x] **Step 2: شغّلها وتأكّد من الفشل**

Run: `node --experimental-strip-types --test src/editor/render.test.ts src/editor/i18n.test.ts src/components/propFields.test.ts src/editor/projectJson.test.ts`
Expected: FAIL (النوع `'modal'` غير معروف · tsc يعترض أيضًا · المفاتيح والقوائم غير موجودة)

- [x] **Step 3: نفّذ أدنى تغيير** —

1. `types.ts`: `'modal'` في `NODE_TYPE_GROUPS.interaction` وفي `CONTAINER_TYPES`؛ `open?: boolean` في `NodeProps`.
2. `createNode.ts`: `modal: 'نافذة منبثقة'` في `NODE_TYPE_LABELS`.
3. `nodeDefaults.ts`: مدخل `modal` بـ`props: { open: false }` و`style: { display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }`.
4. `render.ts` — الحالة (نفس أنماط `openTag`/`attr`/`escapeHtml` القائمة):

```ts
case 'modal': {
  const cls = classNameFor(node.id)
  if (!cls || node.children.length < 2) return ''
  const p = node.props as { open?: boolean }
  const trigger = node.children[0]
  const content = node.children.slice(1)
  const hidden = p.open ? '' : ' hidden'
  const closeLabel = projectLang(project) === 'en' ? 'Close' : 'إغلاق'
  const open = `<span class="${cls}-trigger" data-qmodal-open="${cls}">${renderHtml(trigger, project, resolveLinks, assetUrl)}</span>`
  const body = content.map((child) => renderHtml(child, project, resolveLinks, assetUrl)).join('')
  const dialog =
    `<div class="${cls}-dialog" role="dialog" aria-modal="true" aria-label="${escapeHtml(node.name)}" data-qmodal-dialog="${cls}">` +
    body +
    `<button type="button" class="${cls}-close" data-qmodal-close="${cls}" aria-label="${closeLabel}">×</button>` +
    `</div>`
  return `${openTag('div', node, `data-qmodal="${cls}"`)}${open}<div class="${cls}-backdrop" data-qmodal-backdrop="${cls}"${hidden}>${dialog}</div></div>`
}
```

5. `renderBlocks.ts` — `modalCss(cls: string): string` بثوابت: `.q-{id}-trigger { display: contents; }`؛ `.q-{id}-backdrop { position: fixed; inset: 0; display: grid; place-items: center; background-color: rgba(0,0,0,0.5); padding: 1rem; z-index: 50; }`؛ `.q-{id}-backdrop[hidden] { display: none; }`؛ `.q-{id}-dialog { position: relative; display: grid; gap: 0.75rem; inline-size: min(30rem, 100%); background-color: #ffffff; color: #171717; border-radius: 0.75rem; padding: 1.25rem; box-shadow: 0 1rem 2rem rgba(0,0,0,0.25); }`؛ `.q-{id}-close { position: absolute; inset-block-start: 0.5rem; inset-inline-end: 0.5rem; ... }`؛ و`@media (prefers-reduced-motion: reduce) { .q-{id}-backdrop, .q-{id}-dialog { transition: none; } }` (مع transition افتراضي للظهور). اربطه في دالة المشي داخل `renderCss` بعد قواعد العقدة شرط `node.type === 'modal'`.
6. `propertyFields.ts`: `CONTENT_FIELDS.modal = [{ key: 'open', labelKey: 'prop.open', kind: 'checkbox' }]`.
7. `locales/ar.ts`: `'block.modal': 'نافذة منبثقة'`، `'prop.open': 'مفتوح'`؛ `locales/en.ts`: `'block.modal': 'Modal'`، `'prop.open': 'Open'`.
8. `propFields.ts`: `key === 'open'` في قائمة المنطقية.
9. `projectJson.ts`: `const open = asBoolean(value.open); if (open !== undefined) props.open = open` في `sanitizeProps`.

- [x] **Step 4: شغّل الاختبارات والبوابات**

Run: `node --experimental-strip-types --test src/editor/render.test.ts src/editor/i18n.test.ts src/components/propFields.test.ts src/editor/projectJson.test.ts && npx tsc -b`
Expected: PASS · صفر أخطاء أنواع

- [x] **Step 5: التزم**

```bash
git add src/editor/types.ts src/editor/createNode.ts src/editor/nodeDefaults.ts src/editor/render.ts src/editor/renderBlocks.ts src/editor/propertyFields.ts src/editor/locales/ar.ts src/editor/locales/en.ts src/components/propFields.ts src/editor/projectJson.ts src/editor/render.test.ts src/editor/i18n.test.ts src/components/propFields.test.ts src/editor/projectJson.test.ts
git commit -m "feat(blocks): declare the modal container with its render and css"
```

---

### Task 2: سكربت النافذة ومركّبات CSP

**Files:**

- Create: `src/editor/blockInteractions.ts`
- Modify: `src/editor/render.ts` (`pageRuntimeScript` يضمّ الجسمَين + `pageRuntimeScriptCombos` + استثناء `editor`)
- Modify: `scripts/generate-csp-hashes.mjs` (يستورد المركّبات)
- Create: `src/editor/cspCombos.test.ts`

**Interfaces:**

- Consumes: حالة `case 'modal'` وسمات `data-qmodal*` (Task 1).
- Produces: `MODAL_SCRIPT_BODY: string` و`hasModal(node: Node): boolean` من `blockInteractions.ts`؛ `pageRuntimeScriptCombos(): string[]` من `render.ts` (نصوص داخلية لكل مجموعة أجسام غير فارغة، بصيغة `\n${part}\n...` القائمة)؛ `pageRuntimeScript(node)` يُطلق `MODAL_SCRIPT_BODY` في نمطي `preview` و`export` ولا يُطلقه في `editor`.

- [ ] **Step 1: اكتب الاختبارات الفاشلة** — في `src/editor/cspCombos.test.ts`:

```ts
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { pageRuntimeScriptCombos } from './render.ts'

const sha = (value: string) =>
  `sha256-${createHash('sha256').update(value, 'utf8').digest('base64')}`

describe('csp combos', () => {
  it('covers every runtime script the renderer can emit', () => {
    const combos = pageRuntimeScriptCombos()
    assert.ok(combos.length >= 7) // كل مجموعة غير فارغة من ثلاثة أجسام اليوم (ANIM/IX/MODAL)؛ يرتفع إلى 15 عند إضافة CAROUSEL_SCRIPT_BODY في خطة Carousel
    const conf = readFileSync('docker/security-headers.conf', 'utf8')
    const hashes = new Set([...conf.matchAll(/'(sha256-[A-Za-z0-9+/=]+)'/g)].map((m) => m[1]))
    for (const combo of combos) {
      assert.ok(hashes.has(sha(combo)), `missing hash for combo: ${combo.slice(0, 40)}...`)
    }
  })
})
```

وفي `src/editor/render.test.ts` (وصف قائم) اختبار إطلاق الصفحة:

```ts
it('emits the modal script in preview and export but not in the editor', () => {
  const project = createProject('قطمة')
  const modal = createNode('modal', 'm_6')
  modal.children = [createNode('button', 'm_6t'), createNode('text', 'm_6b')]
  project.pages[0].root.children = [modal]
  const preview = renderPageHtml(project, project.pages[0].root, 'preview', project.pages[0])
  const exported = renderPageHtml(project, project.pages[0].root, 'export', project.pages[0])
  const editor = renderPageHtml(project, project.pages[0].root, 'editor', project.pages[0])
  assert.ok(preview.includes('data-qmodal-open'))
  assert.ok(exported.includes('data-qmodal-open'))
  for (const html of [preview, exported]) {
    assert.match(html, /<script>\n[\s\S]*data-qmodal-open[\s\S]*<\/script>/)
  }
  assert.ok(!editor.includes('data-qmodal-open'))
  assert.ok(editor.includes('preventDefault')) // سكربت الإطار ما زال_exists
})
```

- [ ] **Step 2: شغّلها وتأكّد من الفشل**

Run: `node --experimental-strip-types --test src/editor/cspCombos.test.ts src/editor/render.test.ts`
Expected: FAIL (`blockInteractions.ts` غير موجود · المركّبات لا تشمل الجسم الجديد · البصمة ناقصة)

- [ ] **Step 3: نفّذ** —

1. `src/editor/blockInteractions.ts` (جديد): `MODAL_SCRIPT_BODY` — سكربت ثابت واحد لكل صفحة، بـIIFE يعمل حصرًا على سمات: نقر مُفوّض على `document` يفتح `[data-qmodal-open]` (إزالة `hidden` عن الـbackdrop الشقيق داخل نفس `[data-qmodal]`، حفظ `document.activeElement`، تركيز أول عنصر قابل للتركيز داخل الـdialog أو الـdialog نفسه)، ويغلق `[data-qmodal-close]` و`[data-qmodal-backdrop]` (فقط عند `event.target === backdrop`) بإعادة `hidden` واستعادة التركيز؛ `keydown` للمستند: Esc يُغلق أعلى نافذة مفتوحة (مكدّس ترتيب الفتح)، Tab داخل dialog مفتوح يحصر التركيز (أول/آخر عنصر قابل). و`hasModal(node: Node): boolean` تمشي الشجرة تبحث `type === 'modal'` (نفس نمط `hasInteractions`).
2. `render.ts`: `pageRuntimeScript` يضمّ `hasModal(node)` → `MODAL_SCRIPT_BODY` (بنفس صيغة الانضام الحالية)، ولا يضمّ الجسمَين الجديدين في نمط `editor` (الأجسام القائمة تبقى في كل الأنماط); وأضف `export function pageRuntimeScriptCombos(): string[]` تُرجع النص الداخلي (`\n` + الأجزاء منضّمة بـ`\n`) لكل مجموعة غير فارغة من `[ANIMATION_SCRIPT_BODY, INTERACTION_SCRIPT_BODY, MODAL_SCRIPT_BODY]`.
3. `scripts/generate-csp-hashes.mjs`: احذف التكرار واستورد `pageRuntimeScriptCombos`؛ مرّ على المركّبات (مع stripWrapper إن لزم) وكوّن `sha256-...` لكل عنصر؛ اكتب النتيجة في `docker/security-headers.conf`.
4. شغّل `npm run csp:check` — يجب أن يفشل قبل تجديد البصمة، ثم `npm run csp:generate` يجدّدها.

- [ ] **Step 4: شغّل الاختبارات والبوابات**

Run: `node --experimental-strip-types --test src/editor/cspCombos.test.ts src/editor/render.test.ts && npm run csp:check && npm test`
Expected: PASS · البصمة متزامنة · كل الحزم مغطّاة

- [ ] **Step 5: التزم**

```bash
git add src/editor/blockInteractions.ts src/editor/render.ts scripts/generate-csp-hashes.mjs docker/security-headers.conf src/editor/cspCombos.test.ts src/editor/render.test.ts
git commit -m "feat(blocks): wire the modal script through one csp combos source"
```

---

### Task 3: E2E — النافذة في متصفح حقيقي

**Files:**

- Modify: `e2e/blocks.spec.ts`

**Interfaces:**

- Consumes: الكتلة تظهر في لوحة القطع تلقائيًا (`BLOCKS` مشتقّة من `NODE_TYPE_GROUPS`)؛ السكربت يعمل في المعاينة الحيّة.

- [x] **Step 1: اكتب اختبارات E2E الفاشلة**

```ts
test('the modal opens and closes by click, escape, the button and the backdrop', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'نافذة منبثقة', exact: true }).click()
  await selectInTree(page, 'نافذة منبثقة')
  await page.getByRole('button', { name: 'زر', exact: true }).click() // المُشغّل
  await selectInTree(page, 'نافذة منبثقة')
  await page.getByRole('button', { name: 'عنوان', exact: true }).click() // المحتوى
  await enterPreview(page)
  const dialog = canvas(page).locator('[class*="-dialog"]').first()
  await expect(dialog).toBeHidden()
  await canvas(page).locator('[data-qmodal-open]').first().click()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await canvas(page).locator('[data-qmodal-open]').first().click()
  await canvas(page).locator('[data-qmodal-close]').first().click()
  await expect(dialog).toBeHidden()
  await canvas(page).locator('[data-qmodal-open]').first().click()
  await canvas(page)
    .locator('[data-qmodal-backdrop]')
    .first()
    .click({ position: { x: 5, y: 5 } })
  await expect(dialog).toBeHidden()
})

test('keyboard focus moves into the dialog and comes back to the trigger', async ({ page }) => {
  await page.getByRole('button', { name: 'نافذة منبثقة', exact: true }).click()
  await selectInTree(page, 'نافذة منبثقة')
  await page.getByRole('button', { name: 'زر', exact: true }).click()
  await selectInTree(page, 'نافذة منبثقة')
  await page.getByRole('button', { name: 'حقل إدخال', exact: true }).click()
  await enterPreview(page)
  const trigger = canvas(page).locator('[data-qmodal-open] button, [data-qmodal-open]').first()
  await trigger.focus()
  await page.keyboard.press('Enter')
  const inside = canvas(page).locator('[class*="-dialog"] input').first()
  await expect(inside).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(canvas(page).locator('[data-qmodal-open]').first()).toBeFocused()
})

test('two modals stay independent and escape closes the top one', async ({ page }) => {
  await page.getByRole('button', { name: 'نافذة منبثقة', exact: true }).click()
  await selectInTree(page, 'نافذة منبثقة')
  await page.getByRole('button', { name: 'زر', exact: true }).click()
  await selectInTree(page, 'نافذة منبثقة')
  await page.getByRole('button', { name: 'عنوان', exact: true }).click()
  await page.getByRole('button', { name: 'نافذة منبثقة', exact: true }).click() // نافذة ثانية
  await enterPreview(page)
  const first = canvas(page).locator('[class*="-dialog"]').first()
  await canvas(page).locator('[data-qmodal-open]').first().click()
  await expect(first).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(first).toBeHidden()
})
```

(استخدم المساعدات القائمة: `canvas` و`selectInTree` و`enterPreview` من رأس الملف، والنمط نفسه القائم في اختبارات التبويبات.)

- [x] **Step 2: شغّلها وتأكّد من الفشل**

Run: `npx playwright test blocks --reporter=list`
Expected: FAIL (النافذة لا تُفتح — السكربت غير مُطلق بعد)

- [x] **Step 3: شغّلها للتأكّد من النجاح**

Run: `npx playwright test blocks --reporter=list`
Expected: PASS

- [x] **Step 4: التزم**

```bash
git add e2e/blocks.spec.ts
git commit -m "test(blocks): pin the modal interactions end to end"
```

---

### Task 4: التكامل — الدخان اليدوي والبوابات الكاملة

**Files:**

- Modify: `docs/superpowers/plans/2026-12-06-modal-block.md` (مربّعات) + `.superpowers/sdd/<workspace>/progress.md`

**Interfaces:**

- Consumes: كل ما سبق.
- Produces: لا شيء — التكامل يُثبّت السلوك على بناء الإنتاج.

- [x] **Step 1: البوابات الكاملة**

Run: `npm test && npx playwright test && npm run lint && npx tsc -b && npx prettier --check . && npm run csp:check && npm run build`
Expected: الكل أخضر (الوحدة 370+ · E2E 60+ بعد إضافة اختبارات النافذة)

- [x] **Step 2: دخان يدوي على بناء الإنتاج**

Run: `npm run build` ثم `npx vite preview --port 4399` وافتحه في المتصفح:
أضف `نافذة منبثقة` من لوحة القطع ← أضف `زر` ثم `عنوان` كأطفال (حدّد النافذة في الشجرة بين الإضافتين) ← ابدأ المعاينة الحيّة ← تحقّق: النقر على الزرّ يفتح النافذة والتركيز يدخلها، Esc يغلقها ويعود التركيز، × يغلقها، نقر الخلفية يغلقها؛ وافتح إعدادات النظام وفعّل «تقليل الحركة» (أو محاكاها) وتأكّد أنّ الحركة اختفت. التقط لقطتَي شاشة. أي انحراف → Phase 1 من `systematic-debugging`.

- [x] **Step 3: الالتزام**

```bash
git add docs/superpowers/plans/2026-12-06-modal-block.md .superpowers/sdd/<workspace>/progress.md
git commit -m "test(blocks): the modal integration gates and manual smoke"
```

---

## Self-Review Notes

- **تغطية التصميم:** النية والقرارات → Tasks 1–2؛ غير الأهداف (الكتلة Link/Carousel في هذه الخطة) لا تُلمس؛ القيود → Global Constraints؛ الخيار ب (سكربت ثابت) → Task 2؛ قرار حصر الاستثناء في `editor` → Task 2؛ `prop.open` كاملة → Task 1؛ التحقّق الإنتاجي (مصدر المركّبات + الاختبار + csp:check + الدخان على preview) → Tasks 2 و4.
- **مخاطر المراجعة مغطّاة:** بلا أطفال (Task 1)، هوية تفشل التعقيم (Task 1)، نافذتان مستقلّتان + Esc العليا (Task 3)، لوحة المفاتيح والتركيز (Task 3)، reduced-motion (Task 1 CSS + Task 4 دخان)، تفلية الاسم (Task 1).
- **ملاحظة تنفيذ:** `render.ts` يقترب من حدود بعد الإضافات (`modal` + `carousel` لاحقًا)؛ إن تجاوز 600 سطر، انقل حالتَي `modal`/`carousel` بالكامل إلى وحدة ترميز تفاعلية بنفس الأسماء (`modalMarkup`/`carouselMarkup`) — الواجهات مصمّمة لهذا أصلًا.
- **ملاحظة تسلسل:** خطة Carousel (`2026-12-06-carousel-block.md`) تلي هذه وتستهلك `blockInteractions.ts` و`pageRuntimeScriptCombos` وكليهما جاهز بعد هذه الخطة.
