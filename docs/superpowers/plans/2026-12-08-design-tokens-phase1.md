# Design Tokens — Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** إعطاء كل مشروع **نظام رموز تصميم خاصًا** (ألوان ودرجات · خطوط · مسافات · أحجام · انحناء · ظلال · نقاط توقف) افتراضه مقياس Tailwind، مع **مدير بصري** لتعريفها وتعديلها — بلا أي تغيير في مخرَج CSS للمشاريع الافتراضية.

**Architecture:** كائن `design` جديد على المشروع (يُعقّم كبقية المخطّط)، وإشارة رمز اختيارية `Node.tokens` على العقدة تُلحق تلقائيًا عند التطابق البحث لدرجة مقياس؛ المحرّك يقرأ `style` كما today بايتًا بايت، وكتلة رأس الوراقة (`@font-face` للخطوط المرفوعة) تُطلق فقط عند الانحراف عن الافتراضي. المدير البصري نموذجٌ خالص (°designManagerModel) + لوحة في تبويب left-panel جديد.

**Tech Stack:** React 19 + TypeScript 6 + Zustand 5 · اختبارات `node:test` · E2E Playwright · Vite 8 · Tailwind v4 (مثبّتة لواجهة البرنامج — ومصدر المقياس الافتراضي).

**Spec:** `docs/superpowers/specs/2026-12-08-design-tokens-design.md` (السلطة المُلزِمة؛ الخطة تُحاجّ عنه).

## Global Constraints

- مخرَج CSS للمشروع الافتراضي (بلا تخصيص) **بايتيًا كما today** — اختبارات الانحدار القائمة يجب أن تمرّ بلا تعديل.
- كل قيمة واردة من المستخدم تمرّ التعقيم: الألوان بصيغ مسموحة، الأرقام ضمن سقوف، أسماء الرموز مشتقّة بـ`sanitizeId` (نمط `q-{id}` للأصناف).
- المقياس الافتراضي **مقتطع برمجيًا** من `node_modules/tailwindcss/theme.css` (مُثبّتة) — لا كتابة يدوية للمقادير.
- لا `@import` خارجي ولا تغيير في سياسة CSP: الخطوط تُرفع كأصول (`font/woff2`, `font/woff` تُضافان لقائمة الأنواع المسموحة).
- كل مهمة تنتهي بـcommit ببوابات خضراء كاملة: `npm test` · `npx playwright test` · `npm run lint` · `npx tsc -b` · `npx prettier --check .` · `npm run csp:check` · `npm run build`.
- النصوص العربية في الكود الجديد تُكتب مباشرة بأدوات write/edit — لا تمريرها عبر سكربتات PowerShell. كل أمر shell يمرّر workdir أو يبدأ بـ`Set-Location D:\ForWork\Ai-Work\Qatma\WebBuilder`.
- `npm run lint` يخرج بصفر رغم التحذيرات — اقرأ مخرجاته دائمًا.

## Review Focus

| الحالة                                                                                    | السلوك المتوقّع                                                                | الاختبار المثبّت                                                   |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| مشروع مستورد غير موثوق يحمل `design` خبيثًا (سلالم ضخمة، مراجع باطلة، ألوار بصيغة هجومية) | يُقاوَم: المراجع الباطلة والألوان غير المسموحة تُسقَط؛ المشروع يُحمَّل سليمًا  | Task 2 · `drops a hostile design payload on import`                |
| مرجع رمز على عقدة يشير إلى درجة حُذفت من المقياس                                          | العقدة تُRENDER بقيمتها المخزّنة؛ المفتش يعرض الرمز «مفقودًا» بلا انكسار       | Task 4 · `keeps the stored value when the referenced step is gone` |
| مشروع بلا تخصيص                                                                           | مخرَجه بايتيًا كما today (كل اختبارات render القائمة تمرّ بلا تعديل)           | Task 3 · تطابق بايتي + البوّابة القائمة                            |
| رابط مشاركة (`#q=`) لمشروع يحمل نظام رموز                                                 | الرموز تبقى بعد المشاركة (مسار sanitize + التحميل)                             | Task 2 · round-trip + Task 6 E2E                                   |
| تعديل درجة مقياس                                                                          | ينتشر فقط إلى العُقد التي تحمل إشارة الرمز — لا يُعيد كتابة قيم متطابقة صدَفةً | Task 4 · `propagates only to nodes carrying the token signal`      |

---

### Task 1: نوع `Design` والمقياس الافتراضي المقتطع برمجيًا

**Files:**

- Create: `src/editor/designTokens.ts`
- Create: `scripts/extract-tailwind-defaults.mjs` (غلاف رقيق يستدعي الدالة النقية ويكتب `src/editor/defaultDesign.gen.ts`)
- Create: `src/editor/defaultDesign.gen.ts` (مولّد من السكربت — يُمتحَن ولا يُكتب يدويًا)
- Modify: `src/editor/assets.ts` (`'font/woff2'` و`'font/woff'` في `ALLOWED_ASSET_TYPES`)
- Test: `src/editor/designTokens.test.ts` · `src/editor/assets.test.ts`

**Interfaces:**

- Consumes: لا شيء (أول مهمّة).
- Produces:
  - `type Design` و`type DesignKind = 'color' | 'space' | 'size' | 'font' | 'radius' | 'shadow' | 'screen'` (كما مستند التصميم).
  - `parseTailwindTheme(css: string): Design` — تقرأ متغيّرات `theme.css` (`--spacing`, `--color-blue-500`, `--font-sans`…) وتُعيد `Design` بأسماء `<kind>-<name>`.
  - `defaultDesign(): Design` = `parseTailwindTheme(readFileSync('node_modules/tailwindcss/theme.css'))` عند الحاجة — لكن **البيان الملتزَم** هو `defaultDesign.gen.ts` (استقرار بلا اعتماد على node_modules في وقت التشغيل).
  - `resolveTokenValue(design: Design, ref: string): string | undefined`
  - `tokenForValue(design: Design, prop: string, value: string | number): string | undefined` — يبحث في أصناف الرمز ذات الصلة بالخاصية (padding/margin/gap → space؛ width/maxWidth → size؛ color/backgroundColor → color…) ويُعيد أقرب تطابق **بحت**.
  - `snapToScale(design: Design, prop: string, value: string | number): { value: string; token?: string }`
  - `attachTokens(design: Design, node: Node): Node` — تُرجع عقدةً جديدة تُضاف إليها `tokens` لكل خاصية نمط قيمتها تطابق بحثًا درجةً.
  - `designIsDefault(design: Design): boolean`

- [ ] **Step 1: اكتب الاختبارات الفاشلة** في `src/editor/designTokens.test.ts`:

```ts
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  attachTokens,
  defaultDesign,
  designIsDefault,
  parseTailwindTheme,
  resolveTokenValue,
  snapToScale,
  tokenForValue,
} from './designTokens.ts'
import { createNode } from './createNode.ts'
import { ALLOWED_ASSET_TYPES } from './assets.ts'

const theme = readFileSync('node_modules/tailwindcss/theme.css', 'utf8')

describe('design tokens', () => {
  it('parses the installed tailwind theme into the design shape', () => {
    const design = parseTailwindTheme(theme)
    assert.equal(resolveTokenValue(design, 'space-4'), '1rem')
    assert.equal(resolveTokenValue(design, 'space-16'), '4rem')
    assert.equal(resolveTokenValue(design, 'size-96'), '24rem')
    assert.equal(
      resolveTokenValue(design, 'font-sans'),
      'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"',
    )
    assert.equal(resolveTokenValue(design, 'radius-lg'), '0.5rem')
    assert.equal(resolveTokenValue(design, 'screen-sm'), '40rem')
    assert.ok(resolveTokenValue(design, 'color-blue-500'))
    assert.equal(resolveTokenValue(design, 'space-999'), undefined)
  })

  it('commits a default design identical to the parsed theme', () => {
    assert.deepEqual(defaultDesign(), parseTailwindTheme(theme))
    assert.equal(designIsDefault(defaultDesign()), true)
    assert.equal(designIsDefault({ ...defaultDesign(), space: { '4': '9rem' } }), false)
  })

  it('finds the token for an exact scale value and snaps nearby values', () => {
    const design = defaultDesign()
    assert.equal(tokenForValue(design, 'padding', '16px'), undefined) // 16px ≠ 1rem نصًا
    assert.equal(tokenForValue(design, 'padding', '1rem'), 'space-4')
    assert.equal(tokenForValue(design, 'width', '24rem'), 'size-96')
    assert.equal(
      tokenForValue(design, 'color', resolveTokenValue(design, 'color-blue-500')!),
      'color-blue-500',
    )
    assert.deepEqual(snapToScale(design, 'padding', '17px'), { value: '16px', token: 'space-4' })
    assert.deepEqual(snapToScale(design, 'padding', '3px'), { value: '3px' })
  })

  it('attaches a token signal only on exact scale matches', () => {
    const design = defaultDesign()
    const node = createNode('button', 'b_1')
    node.style = { padding: '1rem', color: '#ff0000', borderRadius: '0.5rem' }
    const tagged = attachTokens(design, node)
    assert.deepEqual(tagged.tokens, { padding: 'space-4', borderRadius: 'radius-lg' })
    assert.equal(tagged.style.color, '#ff0000') // غير مطابق: بلا إشارة
    const off = createNode('button', 'b_2')
    off.style = { padding: '3px' }
    assert.equal(attachTokens(design, off).tokens, undefined)
  })
})

describe('asset types', () => {
  it('accepts web fonts as project assets', () => {
    assert.ok(ALLOWED_ASSET_TYPES.includes('font/woff2'))
    assert.ok(ALLOWED_ASSET_TYPES.includes('font/woff'))
  })
})
```

- [ ] **Step 2: شغّلها وتأكّد من الفشل**

Run: `node --experimental-strip-types --test src/editor/designTokens.test.ts src/editor/assets.test.ts`
Expected: FAIL (الوحدة غير موجودة · نوعي الخطط غير مسموحين)

- [ ] **Step 3: نفّذ** — `designTokens.ts` (الأنواع + `parseTailwindTheme` + الدوال النقية)؛ شغّل `node scripts/extract-tailwind-defaults.mjs` ليكتب `defaultDesign.gen.ts` (محتواه مُشتق من `parseTailwindTheme(readFileSync(...))` — السكربت غلاف رقيق والمنطق كله في الوحدة)؛ أضف نوعي الخطط إلى `ALLOWED_ASSET_TYPES` مع اختبار `isAllowedAssetType`. ملاحظة: `font-sans` في Tailwind v4 قيمة نصية طويلة بش看了眼 — طبّعها (اقتل اللمسات والمسافات الزائدة) بحيث يطابق الاختبار أعلاه تمامًا.

- [ ] **Step 4: شغّل الاختبارات والبوابات**

Run: `node --experimental-strip-types --test src/editor/designTokens.test.ts src/editor/assets.test.ts && npm test && npx tsc -b`
Expected: PASS · كل البوّابة القائمة خضراء بلا تعديل

- [ ] **Step 5: التزم**

```bash
git add src/editor/designTokens.ts src/editor/defaultDesign.gen.ts scripts/extract-tailwind-defaults.mjs src/editor/assets.ts src/editor/designTokens.test.ts src/editor/assets.test.ts
git commit -m "feat(design): the token type, the parsed tailwind defaults, and web font assets"
```

---

### Task 2: `Project.design` و`Node.tokens` في المخطّط والتعقيم

**Files:**

- Modify: `src/editor/types.ts` (`Design` في Project · `tokens?: Record<string, string>` في Node)
- Modify: `src/editor/createProject.ts` (`design: defaultDesign()`)
- Modify: `src/editor/projectJson.ts` (`sanitizeDesign` + فحص المراجع في `sanitizeNode`)
- Test: `src/editor/projectJson.test.ts`

**Interfaces:**

- Consumes: `Design`, `defaultDesign`, `resolveTokenValue` (Task 1).
- Produces: `Project.design: Design` (مُعقَّم) · `Node.tokens` لا يُحفظ إلا بمراجع صالحة `<kind>-<name>` موجودة فعلًا في تصميم المشروع · `sanitizeDesign(value: unknown): Design`.

- [ ] **Step 1: اكتب الاختبارات الفاشلة**:

```ts
it('keeps a design and its node token signals across serialize and parse', () => {
  const project = createProject('قطمة')
  project.design = { ...defaultDesign(), space: { '4': '1.25rem' } }
  const button = createNode('button', 'b_9')
  button.style = { padding: '1rem' }
  button.tokens = { padding: 'space-4' }
  project.pages[0].root.children = [button]
  const parsed = parseProjectJson(serializeProject(project))
  assert.equal(parsed.ok, true)
  if (!parsed.ok) return
  assert.equal(resolveTokenValue(parsed.project.design, 'space-4'), '1.25rem')
  assert.deepEqual(parsed.project.pages[0].root.children[0].tokens, { padding: 'space-4' })
})

it('drops a hostile design payload on import', () => {
  const raw = JSON.stringify({
    id: 'prj',
    name: 'x',
    theme: { direction: 'rtl' },
    design: {
      space: { '4': '1rem', evil: 'url(javascript:alert(1))' },
      color: { shades: { bad: 'javascript:alert(1)' }, ok: '#fff' },
      size: { '9999': '999999rem' },
    },
    pages: [
      {
        id: 'p',
        name: 'Home',
        slug: 'index',
        root: {
          id: 'r',
          type: 'container',
          name: 'root',
          props: {},
          style: {},
          animation: null,
          children: [
            {
              id: 'bad1',
              type: 'button',
              name: 'زر',
              props: {},
              style: {},
              animation: null,
              tokens: { padding: 'space-evil', color: 'nope-1' },
              children: [],
            },
          ],
        },
      },
    ],
  })
  const parsed = parseProjectJson(raw)
  assert.equal(parsed.ok, true)
  if (!parsed.ok) return
  const design = parsed.project.design
  assert.equal(resolveTokenValue(design, 'space-4'), '1rem')
  assert.equal(resolveTokenValue(design, 'space-evil'), undefined)
  assert.equal(parsed.project.pages[0].root.children[0].tokens, undefined) // كل المراجع باطلة
})
```

- [ ] **Step 2: شغّلها وتأكّد من الفشل**

Run: `node --experimental-strip-types --test src/editor/projectJson.test.ts`
Expected: FAIL (`design` غير معروف · `tokens` يُمسح)

- [ ] **Step 3: نفّذ** — `sanitizeDesign`: يعيد `defaultDesign()` إذا لم يكن سجلًا؛ يقبل المفاتيح المعروفة فقط؛ يمرّر كل قيمة نصية على نفس بوّابة التعقيم (`sanitizeCssValue`/فحص صيغة اللون)؛ يسقّط غير الصالح. `sanitizeNode`: اقرأ `value.tokens` إن كان سجلًا من سلاسل؛ أبقِ المدخلات التي صياغتها `<kind>-<name>` **و** اسمها+نوعها موجودان في `design` المشروع؛ ارمِ الباقي. أضف `tokens` إلى المسموح في بناء العقدة.

- [ ] **Step 4: شغّل الاختبارات والبوابات**

Run: `node --experimental-strip-types --test src/editor/projectJson.test.ts && npm test && npx tsc -b`
Expected: PASS

- [ ] **Step 5: التزم**

```bash
git add src/editor/types.ts src/editor/createProject.ts src/editor/projectJson.ts src/editor/projectJson.test.ts
git commit -m "feat(design): carry the design and the node token signals through the schema and sanitizer"
```

---

### Task 3: رأس الوراقة — `@font-face` بلا مساس بايتي بالمخرج الافتراضي

**Files:**

- Create: `src/editor/designHead.ts`
- Modify: `src/editor/render.ts` (خطوة واحدة في `renderPageHtml`/`renderLinkedPageHtml`)
- Test: `src/editor/render.test.ts`

**Interfaces:**

- Consumes: `Design`, `designIsDefault`, `resolveTokenValue` (Task 1) · أصول المشروع (`Asset`).
- Produces: `renderDesignHead(project: Project): string` — `''` عند الافتراضي؛ وإلا قواعد `@font-face` لكل family مسجّل يشير إلى أصل `asset:{id}` (src يُحلّ عبر `resolveMediaSrc` القائم) + `:root { --color-…: … }` لكل لون مخصّص (درجات لا تساوي الافتراضي).

- [ ] **Step 1: اكتب الاختبارات الفاشلة**:

```ts
it('keeps the css byte-identical for a default design', () => {
  const plain = createProject('بلا')
  const withDefault = createProject('افتراضي')
  withDefault.design = defaultDesign()
  assert.equal(renderCss(withDefault), renderCss(plain))
})

it('emits font face rules for fonts carried by project assets', () => {
  const project = createProject('خطوط')
  const fontId = 'f_1'
  project.assets = [
    {
      id: fontId,
      name: 'Lato',
      mimeType: 'font/woff2',
      src: `data:font/woff2;base64,${'A'.repeat(64)}`,
    },
  ]
  project.design = {
    ...defaultDesign(),
    font: { families: { sans: ['Lato', 'sans-serif'] } },
    _fonts: { sans: fontId }, // مرجع الأصل لكل family — الشكل النهائي لك يُثبّت في التنفيذ
  }
  const head = renderDesignHead(project)
  assert.match(head, /@font-face/)
  assert.match(head, /font-family:\s*['"]?Lato/)
  assert.ok(head.includes('data:font/woff2;base64,'))
})
```

(اختبار «byte-identical» الأول هو الحارس: يجب أن يمرّ قبل أي شيء آخر.)

- [ ] **Step 2: شغّلها وتأكّد من الفشل**

Run: `node --experimental-strip-types --test src/editor/render.test.ts`
Expected: FAIL (الدالة غير موجودة)

- [ ] **Step 3: نفّذ** — `renderDesignHead(project)`: `''` إذا `designIsDefault`؛ وإلا: (أ) `@font-face` لكل family مرتبط بأصل (src via `resolveMediaSrc`)؛ (ب) `:root` متغيّرات للألوان المخصّصة فقط غير الافتراضي (تخطَّ الافتراضيات). اربطه في `renderPageHtml` (نمطا `preview`/`export` فقط — لا canvas editor) وفي `renderLinkedPageHtml`.

- [ ] **Step 4: شغّل الاختبارات والبوابات**

Run: `node --experimental-strip-types --test src/editor/render.test.ts && npm test && npx playwright test`
Expected: PASS · كل اختبارات render/E2E القائمة تمرّ بلا تعديل (بايتيًا)

- [ ] **Step 5: التزم**

```bash
git add src/editor/designHead.ts src/editor/render.ts src/editor/render.test.ts
git commit -m "feat(design): emit the font-face head only for customized designs"
```

---

### Task 4: المتجر — الإشارة التلقائية وانتشار تعديل المقياس

**Files:**

- Create: `src/editor/designStore.ts` (شريحة Zustand: حالة `design` + الأفعال)
- Modify: `src/editor/storeNodes.ts` (نداء `attachTokens` في مسار تحديث النمط)
- Modify: `src/editor/store.ts` (ربط الشريحة)
- Test: `src/editor/designStore.test.ts`

**Interfaces:**

- Consumes: `attachTokens`, `resolveTokenValue`, `defaultDesign` (Task 1) · `Project.design` (Task 2).
- Produces: `useDesignStore` — `setDesign(design)`، `editStep(kind, name, value)` (يحلّ + ينتشر)، `addColor(name, shades)`، `registerFontAsset(family, assetId)`؛ و`attachTokens` يُنادى تلقائيًا بعد كل كتابة نمط على عقدة.

- [ ] **Step 1: اكتب الاختبارات الفاشلة**:

```ts
it('attaches a signal automatically when a written value matches a step', () => {
  // اكتب على عقدة نمطًا قيمته تطابق درجةً في المقياس؛ تحقّق من ظهور tokens
})

it('propagates a step edit only to nodes carrying the token signal', () => {
  // عقدتان بنفس القيمة: واحدة حاملة الإشارة وأخرى لا؛ تعدّل الدرجة؛
  // الحاملة تتغيّر والأخرى تبقى
})

it('keeps the stored value when the referenced step is gone', () => {
  // احذف الدرجة؛ العقدة الحاملة تُRENDER بقيمتها المخزّنة بلا انكسار
})
```

(استخدم نمط اختبارات المتجر القائمة — متجر حقيقي بـ`localStorage` وهمي.)

- [ ] **Step 2-4: RED → نفّذ → GREEN** — `editStep` يحلّ الرمز الجديد ويكتبه في `style` لكل عقدة تحمل `tokens[kind-dependant prop]`؛ `attachTokens` بعد `updateSelected`/تحديث النمط في `storeNodes.ts`.

- [ ] **Step 5: التزم**

```bash
git add src/editor/designStore.ts src/editor/storeNodes.ts src/editor/store.ts src/editor/designStore.test.ts
git commit -m "feat(design): attach token signals on exact matches and propagate step edits"
```

---

### Task 5: مدير الرموز البصري

**Files:**

- Create: `src/components/designManagerModel.ts` (نقي: إضافة لون بدرجات، تحرير درجة، حذف، تسجيل خط)
- Create: `src/components/DesignPanel.tsx` (الواجهة — Tailwind كما واجهة البرنامج)
- Modify: لوحة اليسار (تبويب «التصميم» بين التبويبات القائمة) + `src/editor/i18n.ts` المفاتيين (ar/en)
- Test: `src/components/designManagerModel.test.ts`

**Interfaces:**

- Consumes: `useDesignStore` (Task 4) · `project.assets` + رفع الأصول القائم (نافذة الأصول).
- Produces: `designManagerModel.ts` — دوال خالصة: `addColor(design, name, shades)`، `updateShade(design, name, shade, value)`، `editStep(design, kind, name, value)`، `removeStep(design, kind, name)`، `registerFont(design, assetId)` — كلها تُعيد design جديدًا (المتجر يلتزم).

- [ ] **Step 1: اكتب الاختبارات الفاشلة** — الدوال الخالصة (إضافة/تحرير/حذف + رفض القيم غير المسموحة).

- [ ] **Step 2-4: RED → نفّذ → GREEN** — اللوحة تعرض: مقطع ألوان (منتقي لون + درجات)، مقطع مسافات (شبكة قابلة للتحرير)، مقطع أحجام/انحناء، مقطع خطوط (اختيار أصل مرفوع + تسجيل)، مقطع نقاط توقف (قائمة تعريفية). كلها بأدوات البرنامج القائمة (أزرار/حوار/لوحة الأصول) — لا مكتبات جديدة.

- [ ] **Step 5: التزم**

```bash
git add src/components/designManagerModel.ts src/components/DesignPanel.tsx src/editor/i18n.ts src/editor/locales/ar.ts src/editor/locales/en.ts <left-panel files> src/components/designManagerModel.test.ts
git commit -m "feat(design): the visual design tokens manager"
```

---

### Task 6: E2E — التدفّق الكامل

**Files:**

- Create: `e2e/design.spec.ts`

**Interfaces:**

- Consumes: كل ما سبق.
- Produces: لا شيء — تثبيت التدفّق في متصفح حقيقي.

- [ ] **Step 1: اكتب اختبارات E2E الفاشلة** — (1) تعريف لون بدرجات ثم تطبيقه على عقدة من المفتش (مرحلة ما قبل الطور الثاني: يبقى عبر إدخال القيمة يدويًا والتحقّق من مطابقة الرمز الظاهر) — الأصح: تحرير درجة مسافة (`space-8` مثلًا) عبر المدير، ثم التحقّق أنّ عقدة حاملة الإشارة تغيّرت في الكانفاس؛ (2) إعادة تحميل ← الرموز باقية؛ (3) تصدير ZIP ← الStylesheet يحمل `@font-face` عند تسجيل خط. (استخدم مساعِدات `selectInTree`/`enterPreview` من blocks.spec.ts؛ أزرار اللوحة بالعربية.)

- [ ] **Step 2-4: RED → GREEN → البوابات الكاملة** — ثم:

```bash
git add e2e/design.spec.ts
git commit -m "test(design): pin the token flows end to end"
```

---

## Self-Review Notes

- **تغطية المواصفة:** النية/الثوابت → كل المهام؛ نموذج البيانات المُحسوم (فحص البانئ) → Tasks 1-2؛ الرأس بلا مساس → Task 3؛ الانتشار → Task 4؛ المدير البصري → Task 5؛ الخطوط كأصول → Tasks 1+3؛ نقاط التوقف تعريفية → Task 5 (قائمة فقط).
- **مخاطر المراجعة مغطّاة:** الاستيراد الخبيث (Task 2) · المر Jacksonville الي المفقود (Task 4) · تطابق بايتي (Task 3 + البوّابة القائمة) · المشاركة (Task 2) · الانتشار الانتقائي (Task 4).
- **ملاحظة تنفيذ:** الخطوط الحقيقية تحتاج ملفًّا حقيقيًا للدخان اليدوي؛ coverage الـ`@font-face` بـdata URL اصطناعية في الوحدة، والتحميل الحقيقي يُدخّن يدويًا في مهمّة التكامل المدفوعة.
- **الطور الثاني** (متحكّمات ذكية في المفتش: رقائق، عرض `16px · p-4`، محدّد وحدة) خطةٌ منفصلة تستهلك `Node.tokens` المُنتَجَ هنا.
