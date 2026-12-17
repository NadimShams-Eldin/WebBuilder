# Task A2: حفظ آمن عند نفاد مساحة التخزين

| Field            | Value                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------- |
| **ID**           | `A2`                                                                                     |
| **Status**       | `[x]`                                                                                    |
| **Evidence**     | Commits: `2fbbd30`, `7af7e52`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | Critical                                                                                 |
| **Size**         | M                                                                                        |
| **Dependencies** | None                                                                                     |
| **Branch**       | `hotfix/a2-autosave-quota`                                                               |

**Goal:**
منع فقدان العمل الصامت عندما يتجاوز المشروع حصة `localStorage`؛ يجب أن يعرف المستخدم أن الحفظ فشل، وأن يرى تحذيرًا مبكرًا قبل الوصول إلى الحد، مع إمكانية تصدير نسخة آمنة.

**Current State:**
`savePersistedSession` تُرجع `false` عند فشل `setItem`، لكن `persistProject` تتجاهل النتيجة. الأصول تُخزَّن كـ data URLs بحد 1.5MB للصورة، لذا قد تتجاوز أربع صور حصة المتصفح (~5MB).

```ts
// src/editor/persist.ts — 46-57
export function savePersistedSession(
  session: PersistedSession,
  storage: Pick<Storage, 'setItem'> | null = typeof localStorage === 'undefined'
    ? null
    : localStorage,
): boolean {
  if (!storage) return false
  try {
    storage.setItem(PROJECT_STORAGE_KEY, serializeSession(session))
    return true
  } catch {
    return false
  }
}
```

```ts
// src/editor/store.ts — 254-257
const persistProject = (session: { project: Project; activePageId: string | null }) => {
  if (demoMode) return
  savePersistedSession(session)
}
```

**Baselines:**

- Coverage: 94.73% lines overall; `persist.ts` 80.88% lines / 42.86% branches; `store.ts` غير مغطى (0%) لأن اختبارات الوحدة لا تستورده.
- Complexity: `persist.ts` 68 lines؛ `persistProject` 4 lines؛ أكبر دالة في المشروع هي callback المتجر (663 lines) وليست في نطاق هذه المهمة.
- Linter: 0 warnings. Type checker: 0 errors. Tests: 194/194.

**Scope:**

```
MODIFY  src/editor/persist.ts
MODIFY  src/editor/store.ts
MODIFY  src/components/StatusBar.tsx
MODIFY  src/editor/i18n.ts
MODIFY  src/editor/projectJson.test.ts
```

**Implementation:**

1. في `src/editor/persist.ts`: أضف نوع نتيجة واضحًا:
   ```ts
   export type SaveResult = { ok: true } | { ok: false; error: 'quota' | 'unavailable' | 'unknown' }
   ```
   وحوّل `savePersistedSession` لإرجاع `SaveResult` مع تمييز `QuotaExceededError` عن غيره. أبقِ `loadPersistedSession` كما هي.
2. في `src/editor/store.ts`: أضف `lastSaveError: SaveResult['error'] | null` إلى الحالة، وحدّث `persistProject`:
   - عند النجاح: `set({ lastSaveError: null })`.
   - عند الفشل: `set({ lastSaveError: result.error })` ولا ترمِ استثناءً.
3. أضف دالة `estimateProjectBytes(project): number` في `persist.ts` باستخدام `new Blob([serializeSession(...)]).size` أو طول النص، واستخدمها للتحذير عند تجاوز 4MB قبل محاولة الحفظ.
4. في `src/components/StatusBar.tsx`: اعرض شريط تحذير عندما `lastSaveError !== null`، مع زر «تصدير المشروع الآن» يستدعي `exportProjectJson` الموجود في المتجر. لا تخفِ التحذير تلقائيًا بعد الفشل.
5. أضف مفاتيح i18n في `src/editor/i18n.ts` بالعربية والإنجليزية:
   - `error.save.quota`
   - `error.save.unavailable`
   - `action.exportNow`
6. في `src/editor/projectJson.test.ts` (الذي يغطي `persist.ts` حاليًا): اختبر نجاح الحفظ، فشل `QuotaExceededError`، فشل التخزين غير المتاح، و`estimateProjectBytes`، وحدّث التأكيد القديم `assert.equal(..., true)` ليطابق `SaveResult`.

**Testing Requirements:**

- [ ] `savePersistedSession` تُرجع `{ ok: true }` عند تخزين ناجح.
- [ ] عند رمي `QuotaExceededError` تُرجع `{ ok: false, error: 'quota' }` ولا ترمي.
- [ ] عند `storage === null` تُرجع `unavailable`.
- [ ] `estimateProjectBytes` يزيد مع إضافة أصل/نص.
- [ ] اختبار تكامل خفيف (أو دالة مساعدة قابلة للاختبار) يثبت أن فشل الحفظ يضبط `lastSaveError`.
- [ ] التغطية: `persist.ts` ≥ 90% lines.

**Acceptance Criteria:**

- [ ] لا يوجد مسار حفظ يفشل بصمت.
- [ ] يظهر تحذير واضح في `StatusBar` عند الفشل، مع إجراء تصدير.
- [ ] الحفظ الناجح يمسح التحذير.
- [ ] لا تتجاوز أي دالة جديدة 120 سطرًا.
- [ ] `npm test` و`npm run lint` و`npx tsc -b` و`npm run build` تمر.
- [ ] الملفات المعدلة منسقة بـ Prettier.
- [ ] التغطية لم تنخفض.

**Risk & Rollback:**

- **Risk:** قد يظهر التحذير في وضع التصفح الخاص حيث `localStorage` معطّل؛ النص يجب أن يوضح ذلك لا أن يوحي بفقدان مؤكد.
- **Rollback:** أعد PR؛ لا تغيير في صيغة التخزين نفسها.
- **Side effects:** إضافة حالة `lastSaveError` قد تتطلب تحديث أي اختبار/مكوّن يبني حالة المتجر.

**Verification Commands:**

```bash
npm test
npm run lint
npx tsc -b
npx prettier --check src/editor/persist.ts src/editor/store.ts src/components/StatusBar.tsx src/editor/i18n.ts src/editor/projectJson.test.ts
npm run build
node --experimental-strip-types --experimental-test-coverage --test src/editor/*.test.ts src/export/*.test.ts
```
