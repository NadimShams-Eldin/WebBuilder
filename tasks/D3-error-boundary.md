# Task D3: حاجز أخطاء للواجهة

| Field            | Value                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------- |
| **ID**           | `D3`                                                                                     |
| **Status**       | `[x]`                                                                                    |
| **Evidence**     | Commits: `4002ca5`, `96c9b76`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | Low                                                                                      |
| **Size**         | M                                                                                        |
| **Dependencies** | C1, C2, D1                                                                               |
| **Branch**       | `chore/d3-error-boundary`                                                                |

**Goal:**
منع انهيار الواجهة إلى شاشة بيضاء عند خطأ React غير متوقع. عند حدوثه يرى المستخدم رسالة واضحة، وزر إعادة تحميل، وزر تنزيل نسخة احتياطية من المشروع، بدل فقدان السياق كليًا.

**Current State:**
`main.tsx` يرسم `App` أو `SiteViewer` مباشرة بلا `ErrorBoundary`. أي خطأ في render (مثلاً مشروع مستورد بحقل غير متوقع، أو فشل chunk بعد C2) يعطي شاشة فارغة. `store.ts` يحتوي 879 سطرًا وcallback بحجم 663 سطرًا، لكن تفكيكه خارج نطاق هذه المهمة لأنه يحتاج اختبارات characterization أولًا.

```tsx
// src/main.tsx — 13-15
createRoot(document.getElementById('root')!).render(
  <StrictMode>{share ? <SiteViewer /> : <App />}</StrictMode>,
)
```

**Baselines:**

- Tests: 194/194، لا اختبار مكوّنات. E2E من C1 يغطي المسارين.
- `i18n.test.ts` يتحقق من اكتمال المفاتيح عبر `missingI18nKeys`.
- لا يوجد `ErrorBoundary` في `src/components`.

**Scope:**

```
CREATE  src/components/ErrorBoundary.tsx
MODIFY  src/main.tsx
MODIFY  src/editor/i18n.ts
MODIFY  src/editor/i18n.test.ts
```

**Implementation:**

1. أنشئ `src/components/ErrorBoundary.tsx` يحتوي:
   - `class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }>`.
   - `static getDerivedStateFromError(error)` يعيد `{ error }`.
   - `componentDidCatch(error, info)` يسجل `error.message` و`info.componentStack` فقط، بلا محتوى المشروع أو بيانات المستخدم.
   - `render()` يعرض `<ErrorFallback ... />` عند وجود خطأ، وإلا `children`.
2. أنشئ داخل نفس الملف `ErrorFallback` (function component) يستخدم `useI18n` و`localeDir`:
   - عنوان `error.boundary.title` ونص `error.boundary.body`.
   - يعرض `error.message` في `<pre>` صغير مع `dir="ltr"` (رسالة تقنية).
   - زر «إعادة تحميل» → `window.location.reload()`.
   - زر «تنزيل نسخة احتياطية» → `useEditorStore.getState().exportProjectJson()` ثم Blob download باسم `qitma-backup.json`، داخل `try/catch` حتى لا ينهار الحاجز نفسه.
   - زر «المحاولة مرة أخرى» → `onReset` الذي يستدعي `setState({ error: null })`.
3. في `src/main.tsx`: غلّف المحتوى بـ `<ErrorBoundary>` داخل `StrictMode` وخارج `Suspense`، ليلتقط أخطاء `App` و`SiteViewer` وفشل تحميل chunk.
4. أضف المفاتيح إلى `src/editor/i18n.ts` في القاموسين العربي والإنجليزي:
   - `error.boundary.title`
   - `error.boundary.body`
   - `action.reload`
   - `action.downloadBackup`
   - `action.retry`
5. في `src/editor/i18n.test.ts` أضف تأكيدًا أن المفاتيح الخمسة موجودة في `missingI18nKeys()` (أو أن القاموسين متطابقان، وهو موجود بالفعل).
6. **خارج النطاق:** تفكيك `store.ts` إلى slices. أضفه إلى Future Work في BACKLOG؛ يحتاج اختبارات store قبل التنفيذ.

**Testing Requirements:**

- [ ] `missingI18nKeys()` يعيد `[]` بعد إضافة المفاتيح.
- [ ] اختبار يدوي: أضف `throw new Error('boom')` مؤقتًا في `App`، افتح `/`، وتأكد من ظهور الرسالة والأزرار بدل الشاشة البيضاء، ثم أزل الإضافة.
- [ ] زر «تنزيل نسخة احتياطية» ينزّل JSON صالحًا يمكن استيراده.
- [ ] زر «إعادة التحميل» يعيد تحميل الصفحة.
- [ ] `npm run test:e2e` يمر (لا يكسر المسارين).
- [ ] خطأ في `SiteViewer` (مثلاً payload يمر من sanitize لكن يفشل render) يلتقطه الحاجز.

**Acceptance Criteria:**

- [ ] `main.tsx` يغلف المحرّر والعارض بـ `ErrorBoundary`.
- [ ] لا شاشة بيضاء عند خطأ render.
- [ ] الرسالة والأزرار مترجمة ar/en، والاتجاه صحيح.
- [ ] لا تسجيل لمحتوى المشروع في console.
- [ ] لا تفكيك لـ `store.ts` في هذه المهمة.
- [ ] لا تتجاوز أي دالة جديدة 120 سطرًا.
- [ ] `npm test`, `npm run lint`, `npx tsc -b`, `npm run build` تمر.
- [ ] الملفات المعدلة منسقة بـ Prettier.

**Risk & Rollback:**

- **Risk:** `ErrorBoundary` لا يلتقط أخطاء event handlers أو async؛ وثّق ذلك. الأخطاء غير المتزامنة تحتاج معالجة منفصلة (Future Work).
- **Risk:** زر النسخة الاحتياطية يعتمد على store سليم؛ إن كان الخطأ في store نفسه فقد يفشل التنزيل، لذلك `try/catch` ضروري.
- **Risk:** `componentDidCatch` قد يسجل stack يحتوي مسارات محلية؛ لا تسجل `error.stack` كاملًا في الإنتاج، اكتفِ بالرسالة و`componentStack`.
- **Rollback:** `git revert` للـ commit؛ `main.tsx` يعود بلا حاجز.
- **Side effects:** قد يظهر الحاجز أثناء التطوير عند أخطاء HMR العابرة؛ أعد التحميل.

**Verification Commands:**

```bash
npm test
npm run lint
npx tsc -b
npx prettier --check src/components/ErrorBoundary.tsx src/main.tsx src/editor/i18n.ts src/editor/i18n.test.ts
npm run build
npm run test:e2e
```
