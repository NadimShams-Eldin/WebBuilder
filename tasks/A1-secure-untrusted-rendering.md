# Task A1: تأمين عرض المشاريع غير الموثوقة

| Field            | Value                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------- |
| **ID**           | `A1`                                                                                     |
| **Status**       | `[x]`                                                                                    |
| **Evidence**     | Commits: `0edcc32`, `6f7f55a`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | Critical                                                                                 |
| **Size**         | L                                                                                        |
| **Dependencies** | None                                                                                     |
| **Branch**       | `hotfix/a1-secure-untrusted-rendering`                                                   |

**Goal:**
منع تنفيذ سكربت من مشروع مستورد أو رابط مشاركة `#q=` عبر قيم CSS/الثيم الخام أو مخططات URL الخطرة، وتقوية عزل iframe وpostMessage، مع اختبارات انحدار تُثبت أن الحمولة الخبيثة تُحيَّد.

**Current State:**
`sanitizeStyle` و`sanitizeTheme` تقبلان أي نص، و`renderCss` يحقنه داخل `<style>` بلا تعقيم. أثبت الفحص أن قيمة `theme.fontFamily` تحتوي `</style><script>` تنجو وتُخرج سكربتًا فعليًا. العارض يستخدم `allow-same-origin` مع `allow-scripts`، وروابط `javascript:` تمر.

```ts
// src/editor/projectJson.ts — 74-93
function sanitizeTheme(value: unknown): Theme {
  if (!isRecord(value)) return { ...DEFAULT_THEME }
  const direction = value.direction === 'ltr' ? 'ltr' : 'rtl'
  return {
    fontFamily: asString(value.fontFamily, DEFAULT_THEME.fontFamily),
    backgroundColor: asString(value.backgroundColor, DEFAULT_THEME.backgroundColor),
    textColor: asString(value.textColor, DEFAULT_THEME.textColor),
    direction,
  }
}

function sanitizeStyle(value: unknown): NodeStyle {
  if (!isRecord(value)) return {}
  const style: NodeStyle = {}
  for (const [key, raw] of Object.entries(value)) {
    if (!isAllowedCssProp(key)) continue
    if (typeof raw === 'string' || typeof raw === 'number') style[key] = raw
  }
  return style
}
```

```ts
// src/editor/render.ts — 25-29
function styleToDeclarations(style: NodeStyle): string {
  return filterStyle(style)
    .map(([prop, value]) => `${toKebabCase(prop)}: ${value}`)
    .join('; ')
}
```

```tsx
// src/view/SiteViewer.tsx — 128-133
<iframe
  title={page?.name ?? project?.name ?? t('app.name')}
  className="min-h-0 w-full flex-1 border-0 bg-white"
  sandbox="allow-scripts allow-same-origin allow-forms"
  srcDoc={srcdoc}
/>
```

**Baselines:**

- Coverage: 94.73% lines overall; `projectJson.ts` 85.77% lines / 57.78% branches; `render.ts` 98.80% lines / 93.24% branches.
- Complexity: `projectJson.ts` 253 lines; `render.ts` 333 lines; no function in this scope exceeds 120 lines today.
- Linter: 0 warnings. Type checker: 0 errors (non-strict). Tests: 194/194.

**Scope:**

```
MODIFY  src/editor/projectJson.ts
CREATE  src/editor/sanitize.ts
MODIFY  src/editor/render.ts
MODIFY  src/components/Canvas.tsx
MODIFY  src/view/SiteViewer.tsx
MODIFY  src/editor/render.test.ts
CREATE  src/editor/sanitize.test.ts
```

**Implementation:**

1. أنشئ `src/editor/sanitize.ts` وصدّر:
   - `sanitizeCssValue(prop: string, value: string | number): string | null` — يرفض `; { } < > \` ومحارف التحكم، ويحد الطول بـ 200 محرف، ويتحقق من الألوان (`#hex`, `rgb()`, `hsl()`, أسماء آمنة)، ويتعامل مع `url()` فقط لمخططات `http/https/data:image`.
   - `sanitizeFontFamily(value: string): string` — يسمح بالحروف والأرقام والمسافات والفواصل والشرطات والاقتباسات فقط.
   - `sanitizeHref(value: string): string` — يسمح بـ `http:`, `https:`, `mailto:`, `tel:`, `#`, المسارات النسبية، `page:`, `asset:`؛ وأي قيمة أخرى تُستبدل بـ `#`.
   - `sanitizeMediaSrc(value: string): string` — يسمح بـ `http:`, `https:`, `data:image/*`, `asset:`, والمسارات النسبية؛ ويرفض `data:text/html` و`javascript:`.
2. اربط الدوال في `sanitizeStyle` و`sanitizeTheme` داخل `src/editor/projectJson.ts`، مع إبقاء القيم الافتراضية عند الرفض.
3. أضف دفاعًا ثانيًا في `src/editor/render.ts`: استخدم `sanitizeCssValue` داخل `styleToDeclarations`، و`sanitizeFontFamily` لقيم الثيم، و`sanitizeHref`/`sanitizeMediaSrc` قبل كتابة `href`/`src`.
4. في `src/view/SiteViewer.tsx`: احذف `allow-same-origin` (أبقِ `allow-scripts` فقط)، وأضف `ref` للـ iframe، وتحقق من `event.source === iframeRef.current?.contentWindow` قبل معالجة `navigate`.
5. في `src/components/Canvas.tsx`: أضف نفس التحقق من `event.source` في مستمع `message` (السطور 260-293). لا تحذف `allow-same-origin` من كانفا المحرّر في هذه المهمة لأن قياس الأدلة يقرأ `contentDocument` مباشرة.
6. في `src/editor/render.ts`: استبدل `postMessage(..., '*')` بدالة صغيرة `postToParent(payload)` تستخدم `window.location.origin` عندما لا تكون `'null'`، وإلا `'*'` (حالة العارض المعزول).
7. أضف اختبارات في `sanitize.test.ts` و`render.test.ts` تغطي الحمولات الخبيثة والمسارات المسموحة. لا تعدّل `projectJson.test.ts` في هذه المهمة لأنه مملوك لـA2 في الموجة نفسها؛ اختبر `parseProjectJson` مع الحمولات الخبيثة من داخل `sanitize.test.ts`.

**Testing Requirements:**

- [ ] `sanitizeProject` يرفض/يحيّد `theme.fontFamily` التي تحتوي `</style><script>`.
- [ ] `renderPageHtml` لا يحتوي `</style><script>` ولا `javascript:` بعد تمرير مشروع خبيث.
- [ ] `href="https://example.com"` و`href="page:p1"` و`href="asset:img1"` تبقى كما هي.
- [ ] `href="javascript:alert(1)"` تصبح `#` ولا تُنفَّذ.
- [ ] `src="data:text/html,..."` يُرفض، و`src="data:image/png;base64,..."` يُقبل.
- [ ] قيمة نمط مثل `red; } body { display:none }` لا تنتج قاعدة CSS إضافية.
- [ ] اختبار يدوي/آلي: فتح رابط `#q=` خبيث في `SiteViewer` لا يظهر أي `alert` ولا يقرأ `localStorage`.
- [ ] Coverage: `sanitize.ts` ≥ 90% lines؛ لا انخفاض في `projectJson.ts`.

**Acceptance Criteria:**

- [ ] لا توجد قيمة CSS أو ثيم خام تصل إلى `<style>` دون تعقيم.
- [ ] `SiteViewer` لا يمنح `allow-same-origin` لمحتوى مشروع غير موثوق.
- [ ] مستمعات `message` في `Canvas` و`SiteViewer` تتحقق من `event.source`.
- [ ] الاختبارات الجديدة والـ194 الحالية تمر: `npm test`.
- [ ] لا تتجاوز أي دالة جديدة 120 سطرًا.
- [ ] لا تحذيرات linter: `npm run lint`.
- [ ] الملفات المعدلة منسقة: `npx prettier --check <الملفات المعدلة>`.
- [ ] البناء ينجح: `npm run build`.
- [ ] التغطية لم تنخفض: `node --experimental-strip-types --experimental-test-coverage --test src/editor/*.test.ts src/export/*.test.ts`.

**Risk & Rollback:**

- **Risk:** قيم CSS مشروعة لكن متقدمة (مثل `linear-gradient` أو `url()` خارجي) قد تُرفض؛ وثّق القائمة المسموحة وأضف حالات اختبار قبل الدمج.
- **Rollback:** أعد فتح PR بالكامل (`git revert`)، فالتغيير معزول في طبقة التنقية والعرض.
- **Side effects:** المشاريع القديمة تُعاد تنقيتها عند التحميل؛ قد تُفقد قيم أنماط غير آمنة عن قصد.
- **Residual risk:** تبقى كانفا المحرّر على `allow-same-origin` لأن قياس الأدلة يقرأ `contentDocument`؛ إزالتها تتطلب نقل القياس إلى `postMessage` (Future Work). لا تعتبر عزل الكانفا مكتملًا بعد.

**Verification Commands:**

```bash
npm test
npm run lint
npx tsc -b
npx prettier --check src/editor/sanitize.ts src/editor/sanitize.test.ts src/editor/projectJson.ts src/editor/render.ts src/editor/render.test.ts src/components/Canvas.tsx src/view/SiteViewer.tsx
npm run build
node --experimental-strip-types --experimental-test-coverage --test src/editor/*.test.ts src/export/*.test.ts
```
