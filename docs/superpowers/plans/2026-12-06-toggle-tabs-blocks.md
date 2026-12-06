# Toggle and Tabs Blocks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** أضافة كتلتي `toggle` (مفتاح تشغيل/إيقاف) و`tabs` (شريط تبويبات أطفاله الألواح) إلى محرّر قطمة، بتفاعل HTML أصلي بلا أي سكربت مولّد.

**Architecture:** كل كتلة عقدة أولية عادية: تُسجّل في `NODE_TYPE_GROUPS`/`nodeDefaults` فتظهر في اللوحة والمفتش تلقائيًا، ويولّدها `render.ts` عبر وحدة جديدة `renderBlocks.ts` تحمل ترميزها وقواعد CSS الجاهزة. التفاعل من عناصر `<input type="checkbox">` / `<input type="radio">>` وقواعد `:checked` — يعمل في المحرّر والمعاينة والتصدير والمشاركة بالسيف.

**Tech Stack:** React 19 + TypeScript 6 + Zustand 5 · اختبارات `node:test` · E2E Playwright (chromium حقيقي) · Vite 8.

**Spec:** `docs/superpowers/specs/2026-12-06-toggle-tabs-design.md`

## Global Constraints

- كل قيمة نصية تُمرّ على `escapeHtml`، وكل CSS عبر `sanitizeCssValue`/قائمة السماح (E1/E3).
- أسماء الأصناف مشتقّة بـ`sanitizeId` (نمط `q-{id}` القائم)؛ لا معرّفات عارية.
- لا سكربت جديد في الصفحات المولّدة (الحل CSS خالص)؛ لا تغيير في سياسة CSP.
- كل مهمة تنتهي بـcommit بوابات خضراء كاملة: `npm test` · `npx playwright test` · `npm run lint` · `npx tsc -b` · `npx prettier --check .` · `npm run csp:check` · `npm run build`.
- النصوص العربية في الكود الجديد تُكتب مباشرة (أسماء افتراضية/تسميات) — لا تمريرها عبر سكربتات PowerShell.

## Review Focus

| الحالة                                                  | السلوك المتوقّع                                                             | الاختبار المثبّت                                                                              |
| ------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| نص يحتوي وسومًا (`<script>`, `"`، `&`) في تسمية المفتاح | يُعرض كنص مُفلَت ولا ينفّذ                                                  | Task 2 · `renders an escaped label`                                                           |
| تبويبات بلوح واحد / بلا ألواح                           | لوح واحد يُعرض نشطًا؛ بلا ألواح = شريط فارغ بلا أزرار اختيار                | Task 5 · `renders a single tab` و`renders no radios for zero panels`                          |
| تبويبات داخل صفحة فيها كتلة تبويبات أخرى                | اسم مجموعة كل كتلة فريد per-node فلا تتداخل حالات الاختيار                  | Task 5 · `groups each tabs block under its own radio name`                                    |
| RTL                                                     | مؤشّر المفتاح يتحرك من اليمين والتبويبات تنقلب بترتيب الصفحة لا بترميز مخصص | Task 2 · يُستخدم `inset-inline-start` المنطقي (يُتحقّق بقراءة القاعدة) + الدخان اليدوي Task 6 |
| `disabled` و`checked` معًا                              | المفتاح يرقى مفعّلًا لكن لا يستجيب للنقر                                    | Task 2 · `marks a disabled checked switch`                                                    |

---

### Task 1: Toggle — النوع والافتراضيات

**Files:**

- Modify: `src/editor/types.ts` (إضافة `'toggle'` إلى `NODE_TYPE_GROUPS.interaction`)
- Modify: `src/editor/createNode.ts` (تسمية `toggle: 'مفتاح'` في `NODE_TYPE_LABELS`)
- Modify: `src/editor/nodeDefaults.ts` (مدخل `toggle`)
- Test: `src/editor/createNode.test.ts`

**Interfaces:**

- Consumes: لا شيء (أول مهمة).
- Produces: `NodeType` يشمل `'toggle'`؛ `nodeDefaults('toggle')` تُرجع `{ props: { text, checked, disabled }, style: { display, alignItems, gap, cursor } }`؛ `NODE_TYPE_LABELS.toggle === 'مفتاح'`.

- [x] **Step 1: اكتب الاختبار الفاشل** في `src/editor/createNode.test.ts` داخل الوصف القائم:

```ts
it('builds a toggle with its label and state defaults', () => {
  const node = createNode('toggle')
  assert.equal(node.type, 'toggle')
  assert.equal(node.name, 'مفتاح')
  assert.deepEqual(node.props, { text: 'تشغيل', checked: false, disabled: false })
  assert.equal(node.style.display, 'inline-flex')
  assert.equal(node.style.alignItems, 'center')
})
```

- [x] **Step 2: شغّله وتأكّد من الفشل**

Run: `node --experimental-strip-types --test src/editor/createNode.test.ts`
Expected: FAIL (النوع `'toggle'` غير معروف · tsc يعترض أيضًا)

- [x] **Step 3: نفّذ أدنى تغيير** — أضف `'toggle'` إلى `NODE_TYPE_GROUPS.interaction` في `types.ts`؛ أضف `toggle: 'مفتاح'` إلى `NODE_TYPE_LABELS` في `createNode.ts`؛ وأضف مدخل `toggle` في `DEFAULTS` بـ`props: { text: 'تشغيل', checked: false, disabled: false }` و`style: { display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }`.

- [x] **Step 4: شغّل الاختبارات وتحقّق من النجاح**

Run: `node --experimental-strip-types --test src/editor/createNode.test.ts && npx tsc -b`
Expected: PASS · صفر أخطاء أنواع

- [x] **Step 5: التزم**

```bash
git add src/editor/types.ts src/editor/createNode.ts src/editor/nodeDefaults.ts src/editor/createNode.test.ts
git commit -m "feat(blocks): declare the toggle type with its defaults"
```

---

### Task 2: Toggle — التوليد (HTML + CSS)

**Files:**

- Create: `src/editor/renderBlocks.ts`
- Modify: `src/editor/render.ts` (حالة `case 'toggle'` + إطلاق قواعد CSS الجاهزة في دالة المشي داخل `renderCss`)
- Test: `src/editor/render.test.ts`

**Interfaces:**

- Consumes: `NodeType` يشمل `'toggle'` (Task 1)؛ مساعدات `openTag`/`attr`/`escapeHtml`/`classNameFor` القائمة في `render.ts` (تُمرّر إليها أو تُستورد من `cssWhitelist` حيث يلزم).
- Produces:
  - `toggleMarkup(node: Node): string` — يُرجع `<label>` بأصناف مشتقّة: صنف العقدة على `<label>` (تعديلات المستخدم)، و`{cls}-switch` على الـ`<input type="checkbox">` و`{cls}-text` على `<span>` النص.
  - `interactiveBlockCss(node: Node): string` — قواعد CSS الجاهزة للمفتاح (مسار/مؤشّر/حالات) أو `''` لأي نوع آخر.

- [x] **Step 1: اكتب الاختبارات الفاشلة** في `src/editor/render.test.ts`:

```ts
it('renders a toggle as a labelled switch input', () => {
  const node = createNode('toggle', 'n_1')
  node.props = { text: 'تشغيل', checked: false, disabled: false }
  const html = renderHtml(node)
  assert.match(html, /<label class="q-n_1"[^>]*data-qtype="toggle">/)
  assert.match(html, /<input type="checkbox" class="q-n_1-switch" \/>/)
  assert.match(html, /<span class="q-n_1-text">تشغيل<\/span>/)
})

it('marks a checked disabled switch', () => {
  const node = createNode('toggle', 'n_2')
  node.props = { text: 'تخطّي', checked: true, disabled: true }
  const html = renderHtml(node)
  assert.match(html, /<input type="checkbox" class="q-n_2-switch" checked disabled \/>/)
})

it('renders an escaped label', () => {
  const node = createNode('toggle', 'n_3')
  node.props = { text: '<script>x</script>&"', checked: false, disabled: false }
  const html = renderHtml(node)
  assert.ok(!html.includes('<script>x'))
  assert.ok(html.includes('<script>'))
})

it('emits the switch css with logical inset properties', () => {
  const node = createNode('toggle', 'n_4')
  const css = renderCss(projectWith(node))
  assert.match(css, /\.q-n_4-switch \{[^}]*appearance: none/)
  assert.match(css, /\.q-n_4-switch::after \{[^}]*inset-inline-start: 2px/)
  assert.match(
    css,
    /\.q-n_4-switch:checked::after \{[^}]*inset-inline-start: calc\(100% - 1rem - 4px\)/,
  )
  assert.ok(!css.includes('left: 2px'))
})
```

(استخدم مساعد بناء مشروع موجود في ملف الاختبار؛ الاسم `projectWith` بديل مساعدك القائم.)

- [x] **Step 2: شغّلها وتأكّد من الفشل**

Run: `node --experimental-strip-types --test src/editor/render.test.ts`
Expected: FAIL (لا حالة `toggle` ولا `renderBlocks`)

- [x] **Step 3: نفّذ** — أنشئ `src/editor/renderBlocks.ts` يحمل `toggleMarkup` و`interactiveBlockCss`؛ اربطهما في `render.ts`:
  - `case 'toggle': return toggleMarkup(node)`
  - داخل دالة المشي في `renderCss`: أضف سطور `interactiveBlockCss(node)` بعد قواعد العقدة.
  - القواعد الثابتة للمفتاح (كما في التصميم): `appearance: none`، مقاس `2.5rem × 1.4rem`، `border-radius: 999px`، مؤشّر `::after` بحجم `1rem` و`inset-inline-start: 2px`، الحالة المفعّلة `#2563eb` والحالة المعطّلة `opacity: 0.5`.

- [x] **Step 4: شغّل الاختبارات وتحقّق من النجاح**

Run: `node --experimental-strip-types --test src/editor/render.test.ts`
Expected: PASS

- [x] **Step 5: التزم**

```bash
git add src/editor/renderBlocks.ts src/editor/render.ts src/editor/render.test.ts
git commit -m "feat(blocks): render the toggle as a css-only switch"
```

---

### Task 3: Toggle — المفتش ومفتاح الترجمة

**Files:**

- Modify: `src/editor/propertyFields.ts` (مدخل `toggle` في `CONTENT_FIELDS`)
- Modify: `src/editor/locales/ar.ts` و`src/editor/locales/en.ts` (مفتاح `prop.disabled` الجديد)

**Interfaces:**

- Consumes: `FieldKind`/`PropField` من `propertyFields.ts`؛ `prop.checked` موجود مسبقًا ('محدد').
- Produces: حقول مفتش Toggle: `text` (نص سطر)، `checked` (مربع اختيار)، `disabled` (مربع اختيار)؛ مفتاح `prop.disabled` في القاموسين.

- [x] **Step 1: اكتب الاختبار الفاشل** في `src/editor/i18n.test.ts` (الاختبار القائم يفرض تساوي المفاتيح — إضافة مفتاح عربي بلا إنجليزي تُفشله):

```ts
it('has a disabled label for the toggle inspector', () => {
  assert.equal(tr('en', 'prop.disabled'), 'Disabled')
})
```

(استخدم دالة الترجمة القائمة في الملف؛ الاسم توضيحي.)

- [x] **Step 2: شغّله وتأكّد من الفشل**

Run: `node --experimental-strip-types --test src/editor/i18n.test.ts`
Expected: FAIL

- [x] **Step 3: نفّذ** — أضف `prop.disabled` إلى `ar.ts` ('معطّل') و`en.ts` ('Disabled')؛ وأضف مدخل `toggle` في `CONTENT_FIELDS`: `text` (kind 'text', labelKey 'prop.text')، `checked` (kind 'checkbox', labelKey 'prop.checked')، `disabled` (kind 'checkbox', labelKey 'prop.disabled').

- [x] **Step 4: شغّل الاختبارات وتحقّق من النجاح**

Run: `node --experimental-strip-types --test src/editor/i18n.test.ts src/components/propertyFields.test.ts`
Expected: PASS · اختبار تكافؤ المفاتيح يمرّ

- [x] **Step 5: التزم**

```bash
git add src/editor/propertyFields.ts src/editor/locales/ar.ts src/editor/locales/en.ts src/editor/i18n.test.ts
git commit -m "feat(blocks): expose the toggle props in the inspector"
```

---

### Task 4: Tabs — النوع والافتراضيات كنوع حاوية

**Files:**

- Modify: `src/editor/types.ts` (`'tabs'` في `interaction` + `CONTAINER_TYPES`)
- Modify: `src/editor/createNode.ts` (تسمية `tabs: 'تبويبات'`)
- Modify: `src/editor/nodeDefaults.ts` (مدخل `tabs`)
- Test: `src/editor/createNode.test.ts`

**Interfaces:**

- Consumes: لا جديد.
- Produces: `isContainerType('tabs') === true`؛ `nodeDefaults('tabs')` تُرجع `{ style: { display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%' } }` بلا props؛ ألواح التبويبات تُضاف كأطفال عاديّين (كل لوح `createNode('container')` مثلًا).

- [x] **Step 1: اكتب الاختبار الفاشل**

```ts
it('builds tabs as a container with no own props', () => {
  const node = createNode('tabs')
  assert.equal(node.type, 'tabs')
  assert.equal(node.name, 'تبويبات')
  assert.deepEqual(node.props, {})
  assert.equal(node.style.display, 'flex')
  assert.equal(isContainerType('tabs'), true)
})
```

- [x] **Step 2: شغّله وتأكّد من الفشل**

Run: `node --experimental-strip-types --test src/editor/createNode.test.ts`
Expected: FAIL

- [x] **Step 3: نفّذ** — أضف `'tabs'` إلى `NODE_TYPE_GROUPS.interaction` وإلى `CONTAINER_TYPES`؛ التسمية `tabs: 'تبويبات'`؛ مدخل الافتراضيات أعلاه.

- [x] **Step 4: شغّل الاختبارات وتحقّق من النجاح**

Run: `node --experimental-strip-types --test src/editor/createNode.test.ts src/editor/tree.test.ts && npx tsc -b`
Expected: PASS (اختبارات الشجرة والإفلات تشمل نوع الحاوية الجديد ضمنيًا؛ tsc صفر)

- [x] **Step 5: التزم**

```bash
git add src/editor/types.ts src/editor/createNode.ts src/editor/nodeDefaults.ts src/editor/createNode.test.ts
git commit -m "feat(blocks): declare the tabs container type"
```

---

### Task 5: Tabs — التوليد (HTML + CSS)

**Files:**

- Modify: `src/editor/renderBlocks.ts` (إضافة `tabsMarkup` + قواعدها في `interactiveBlockCss`)
- Modify: `src/editor/render.ts` (`case 'tabs'`)
- Test: `src/editor/render.test.ts`

**Interfaces:**

- Consumes: `'tabs'` نوع حاوية (Task 4)؛ `renderChildren` من `render.ts` (يُستورد أو يُمرّر داخل العقدة).
- Produces: `tabsMarkup(node: Node): string` — لكل طفل `i`: `<input type="radio" name="q-{id}" id="q-{id}-r-{i}" class="q-{id}-radio q-{id}-radio-{i}"` (الأول `checked`)، ثم `<div class="q-{id}-bar">` يحمل `<label class="q-{id}-tab q-{id}-tab-{i}" for="q-{id}-r-{i}">{اسم الطفل مُفلَتًا}</label>`، ثم `<div class="q-{id}-panel q-{id}-panel-{i}">{HTML الطفل}</div>`.

- [x] **Step 1: اكتب الاختبارات الفاشلة**

```ts
it('renders tabs as a radio group with the first panel active', () => {
  const tabs = createNode('tabs', 't_1')
  const panelA = createNode('container', 't_1a')
  panelA.name = 'الأول'
  const panelB = createNode('container', 't_1b')
  panelB.name = 'الثاني'
  tabs.children = [panelA, panelB]
  const html = renderHtml(tabs)
  assert.match(
    html,
    /<input type="radio" name="q-t_1" id="q-t_1-r-0" class="q-t_1-radio q-t_1-radio-0" checked \/>/,
  )
  assert.match(
    html,
    /<input type="radio" name="q-t_1" id="q-t_1-r-1" class="q-t_1-radio q-t_1-radio-1" \/>/,
  )
  assert.match(html, /<label class="q-t_1-tab q-t_1-tab-0" for="q-t_1-r-0">الأول<\/label>/)
  assert.match(html, /<label class="q-t_1-tab q-t_1-tab-1" for="q-t_1-r-1">الثاني<\/label>/)
  assert.match(html, /<div class="q-t_1-panel q-t_1-panel-0">/)
  assert.match(html, /<div class="q-t_1-panel q-t_1-panel-1">/)
})

it('renders a single tab checked', () => {
  const tabs = createNode('tabs', 't_2')
  tabs.children = [{ ...createNode('container', 't_2a'), name: 'لوح' }]
  const html = renderHtml(tabs)
  assert.equal([...html.matchAll(/type="radio"/g)].length, 1)
  assert.match(html, /q-t_2-radio-0" checked/)
})

it('renders no radios for zero panels', () => {
  const html = renderHtml(createNode('tabs', 't_3'))
  assert.ok(!html.includes('type="radio"'))
  assert.ok(!html.includes('q-t_3-bar'))
})

it('groups each tabs block under its own radio name', () => {
  const a = createNode('tabs', 't_4')
  a.children = [createNode('container', 't_4a')]
  const b = createNode('tabs', 't_5')
  b.children = [createNode('container', 't_5a')]
  assert.match(renderHtml(a), /name="q-t_4"/)
  assert.match(renderHtml(b), /name="q-t_5"/)
})

it('emits the tabs css with :checked sibling rules', () => {
  const tabs = createNode('tabs', 't_6')
  tabs.children = [createNode('container', 't_6a'), createNode('container', 't_6b')]
  const css = renderCss(projectWith(tabs))
  assert.match(css, /\.q-t_6-radio-0:checked ~ \.q-t_6-panel-0 \{ display: block; \}/)
  assert.match(css, /\.q-t_6-radio-1:checked ~ \.q-t_6-panel-1 \{ display: block; \}/)
  assert.match(css, /\.q-t_6-panel \{ display: none; \}/)
  assert.match(css, /\.q-t_6-radio-0:checked ~ \.q-t_6-bar \.q-t_6-tab-0/)
})
```

- [x] **Step 2: شغّلها وتأكّد من الفشل**

Run: `node --experimental-strip-types --test src/editor/render.test.ts`
Expected: FAIL

- [x] **Step 3: نفّذ** — أضف `tabsMarkup` إلى `renderBlocks.ts` وقواعدها إلى `interactiveBlockCss` (القواعد لكل فهارس الأطفال؛ شريط `.bar` بحدّ سفلي، تبويب نشط بلون `#2563eb` على خلفية `#eff6ff`)، واربط `case 'tabs': return tabsMarkup(node)` في `render.ts`. اجعل `<div class="q-{id}">` الخارجي يحمل `data-qid` عبر `openTag` ليظل التحديد في الكانفاس عاملًا.

- [x] **Step 4: شغّل الاختبارات وتحقّق من النجاح**

Run: `node --experimental-strip-types --test src/editor/render.test.ts`
Expected: PASS

- [x] **Step 5: التزم**

```bash
git add src/editor/renderBlocks.ts src/editor/render.ts src/editor/render.test.ts
git commit -m "feat(blocks): render the tabs block as a css-only radio group"
```

---

### Task 6: التكامل — E2E والدخان اليدوي والبوابات

**Files:**

- Create: `e2e/blocks.spec.ts`

**Interfaces:**

- Consumes: الكتلتان تظهران في لوحة القطع تلقائيًا (`BLOCKS` مشتقّة من `NODE_TYPE_GROUPS`).
- Produces: لا شيء — التكامل يُثبّت السلوك في المتصفح الحقيقي.

- [x] **Step 1: اكتب اختبارات E2E الفاشلة** في `e2e/blocks.spec.ts`:

```ts
test('the palette adds a toggle that flips its native state in the canvas', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'مفتاح', exact: true }).click()
  const box = page.frameLocator('iframe').locator('input[type="checkbox"]').first()
  await expect(box).toBeVisible()
  await box.check()
  await expect(box).toBeChecked()
})

test('the tabs block switches panels on click', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'تبويبات', exact: true }).click()
  // first panel visible, second hidden
  const frame = page.frameLocator('iframe')
  await expect(frame.locator('[class*="-panel-0"]').first()).toBeVisible()
  await expect(frame.locator('[class*="-panel-1"]').first()).toBeHidden()
  await frame.locator('label[class*="-tab-1"]').first().click()
  await expect(frame.locator('[class*="-panel-1"]').first()).toBeVisible()
  await expect(frame.locator('[class*="-panel-0"]').first()).toBeHidden()
})

test('editing the toggle label reaches the canvas', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'مفتاح', exact: true }).click()
  await page.frameLocator('iframe').locator('input[type="checkbox"]').first().click()
  await page.getByRole('textbox', { name: 'النص' }).fill('الإشعارات')
  await expect(page.frameLocator('iframe').locator('text=الإشعارات').first()).toBeVisible()
})
```

- [x] **Step 2: شغّلها وتأكّد من الفشل**

Run: `npx playwright test blocks --reporter=list`
Expected: FAIL (لا كتلة بهذا الاسم في اللوحة)

- [x] **Step 3: شغّل الاختبارات لتتحقّق من النجاح** (الكود منزّل سابقًا)

Run: `npx playwright test blocks --reporter=list`
Expected: PASS (3/3)

- [x] **Step 4: دخان يدوي في البرنامج المبني**

Run: `npm run build` ثم شغّل خادم المعاينة على منفذ، وافتحه في المتصفح:
أضف `مفتاح` و`تبويبات` من لوحة القطع؛ انقر المفتاح في الكانفاس (يتغيّر لونه وموضع المؤشّر)؛ بدّل between التبويتين؛ غيّر تسمية لوح من الشجرة وتأكّد من تغيّر عنوان التبويب. التقط لقطتَي شاشة. تؤول إن وجدت انحرافًا إلىPhase 1 من `systematic-debugging`.

- [x] **Step 5: البوابات الكاملة ثم الالتزام**

Run: `npm test && npx playwright test && npm run lint && npx tsc -b && npx prettier --check . && npm run csp:check && npm run build`
Expected: الكل أخضر

```bash
git add e2e/blocks.spec.ts docs/superpowers/plans/2026-12-06-toggle-tabs-blocks.md
git commit -m "test(blocks): pin the toggle and tabs interactions end to end"
```

---

## Self-Review Notes

- **تغطية التصميم:** النية/الأهداف → Tasks 1–5؛ غير الأهداف (Modal/Carousel/سكربت) لا تُلمس صراحةً؛ القيود → Global Constraints؛ الاختيار أ → بنية Task 2/5 (native + CSS)؛ قرارات المطوّر الثلاثة → Task 1 (خصائص المفتاح)، Task 4/5 (عناوين التبويبات = أسماء الأطفال، أول لوح نشط)، Tasks 2/5 (طبقتا CSS).
- **مخاطر المراجعة مغطّاة:** التفلية (Task 2)، لوح واحد/بلا ألواح (Task 5)، تداخل أسماء المجموعات (Task 5)، RTL بالخصائص المنطقية (Task 2 + الدخان اليدوي)، disabled+checked (Task 2).
- **ملاحظة تنفيذ:** `render.ts` قد يقترب من حد 700 سطر بعد هذين الإضافتين؛ إن تجاوزه، انقل حالة `toggle`/`tabs` بالكامل إلى `renderBlocks.ts` (الواجهتان `toggleMarkup`/`tabsMarkup` مصمّمتان لهذا أصلًا).
