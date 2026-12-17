# Task D2: إصدار مخطط المشروع وتوثيق المكونات المهجورة

| Field            | Value                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------- |
| **ID**           | `D2`                                                                                     |
| **Status**       | `[x]`                                                                                    |
| **Evidence**     | Commits: `334d173`, `b2247e2`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | Low                                                                                      |
| **Size**         | M                                                                                        |
| **Dependencies** | A2, D1                                                                                   |
| **Branch**       | `chore/d2-schema-version-release`                                                        |

**Goal:**
تفعيل `PROJECT_JSON_VERSION` فعليًا: يُكتب مع كل تصدير/حفظ، ويُقرأ عند التحليل، وتُرفض الإصدارات المستقبلية برسالة واضحة. مع رفع إصدار الحزمة من `0.0.0` وتوثيق المكونات غير المستخدمة **دون حذفها** احترامًا لقاعدة عدم الحذف.

**Current State:**
`PROJECT_JSON_VERSION = 1` معرّف لكنه غير مستخدم: `serializeProject` لا يكتبه، و`sanitizeProject` لا يقرأه، و`Project` لا يحتوي حقل إصدار. `package.json` إصداره `0.0.0`. المكونات `AppHeader` و`PageSwitcher` و`ProjectIO` غير مستوردة من أي مكان (AppHeader نفسه غير مستورد، وهو الوحيد الذي يستورد الاثنين الآخرين).

```ts
// src/editor/projectJson.ts — 24
export const PROJECT_JSON_VERSION = 1
```

```ts
// src/editor/projectJson.ts — 217-225
return {
  id,
  name: asString(value.name, 'Qitma'),
  theme: sanitizeTheme(value.theme),
  pages,
  assets,
  components,
}
```

```ts
// src/editor/projectJson.ts — 240-242
export function serializeProject(project: Project): string {
  return `${JSON.stringify(project, null, 2)}\n`
}
```

```json
// package.json — 1-5
{
  "name": "qitma",
  "private": true,
  "version": "0.0.0",
```

**Baselines:**

- Tests: 194/194. Coverage: 94.73/79.82/93.42.
- Largest file: `store.ts` 879 سطرًا (خارج النطاق).
- `AppHeader.tsx` 226 سطرًا، `PageSwitcher.tsx` و`ProjectIO.tsx` غير مستوردين خارج هذه المجموعة.
- لا توجد اختبارات schema version.

**Scope:**

```
MODIFY  src/editor/types.ts
MODIFY  src/editor/projectJson.ts
MODIFY  src/editor/persist.ts
MODIFY  src/editor/projectJson.test.ts
MODIFY  package.json
CREATE  docs/DEPRECATIONS.md
MODIFY  .ai/rules/deployment.md
```

**Implementation:**

1. في `src/editor/types.ts`: أضف `version?: number` إلى `Project` (اختياري للتوافق مع fixtures والمشاريع القديمة).
2. في `src/editor/projectJson.ts`:
   - في `sanitizeProject`: اقرأ `const version = asNumber(value.version)`. إذا كان `version` موجودًا وأكبر من `PROJECT_JSON_VERSION`، أعد `null`. أضف `version: PROJECT_JSON_VERSION` إلى الكائن المُعاد (المشاريع القديمة بلا إصدار تُرقّى ضمنيًا إلى 1).
   - في `parseProjectJson`: بعد التأكد أن القيمة record، إذا كان `value.version` رقمًا أكبر من `PROJECT_JSON_VERSION` أعد `{ ok: false, error: 'unsupported-version' }` قبل `sanitizeProject` (حتى لا تُترجم المشكلة إلى `missing-pages`).
   - أضف `'unsupported-version'` إلى `ProjectParseError`.
   - في `serializeProject`: اكتب `{ ...project, version: PROJECT_JSON_VERSION }` بدل المشروع كما هو.
3. في `src/editor/persist.ts`: استورد `PROJECT_JSON_VERSION` من `projectJson.ts`، واكتبه داخل `serializeSession`:
   ```ts
   project: { ...session.project, version: PROJECT_JSON_VERSION }
   ```
   لا تغيّر `parsePersistedSession`؛ `sanitizeProject` يتكفل بالتحقق.
4. في `src/editor/projectJson.test.ts` أضف:
   - `serializeProject(createProject('x'))` يحتوي `"version": 1`، و`parseProjectJson` يعيد `version: 1`.
   - مشروع JSON بلا `version` يُقبل ويُعاد بـ `version: 1`.
   - `version: 2` يُرفض بـ `unsupported-version`.
   - `savePersistedSession` يكتب `version`، و`parsePersistedSession` يستعيده.
5. في `package.json`: غيّر `"version": "0.0.0"` إلى `"version": "1.0.0"` (v1 مكتمل وفق README).
6. أنشئ `docs/DEPRECATIONS.md` يوثّق:
   - `AppHeader.tsx` / `PageSwitcher.tsx` / `ProjectIO.tsx`: غير مستخدمة، بديلها `MenuBar` + `PageTabs` + `useProjectIO`.
   - الحالة: **مهجورة، لا تُحذف** حتى موافقة المالك الصريحة.
   - قائمة تحقق للحذف المستقبلي: تأكد من عدم وجود استيراد، احذف المجموعة، شغّل الاختبارات/البناء، قارن الحزمة، حدّث الوثائق.
7. في `.ai/rules/deployment.md`: غيّر «`package.json` is currently `0.0.0`; task D2 sets the v1 release version» إلى أن الإصدار الحالي `1.0.0` (أو `0.1.0` إن اخترت ذلك في الخطوة 5).
8. لا تحذف أي ملف أو مكوّن في هذه المهمة.

**Testing Requirements:**

- [ ] `serializeProject` يكتب `version: 1` في كل تصدير.
- [ ] `parseProjectJson` يقبل مشروعًا بلا `version` ويعيد `version: 1`.
- [ ] `parseProjectJson` يرفض `version: 2` بـ `unsupported-version`.
- [ ] `savePersistedSession` يخزن `version`، و`parsePersistedSession` يعيده.
- [ ] `projectJson.test.ts` و`persist`-related tests تمر.
- [ ] البناء والتصدير ZIP ما زالا يعملان (لا تغيير في `export/site.ts`).

**Acceptance Criteria:**

- [ ] `PROJECT_JSON_VERSION` مكتوب ومقروء ولا يوجد مسار تسلسل يتجاهله.
- [ ] الإصدارات المستقبلية تُرفض برسالة محددة، لا تُفسَّر كخطأ صفحات.
- [ ] `package.json` إصداره `1.0.0`.
- [ ] `docs/DEPRECATIONS.md` يوثّق المكونات المهجورة بلا حذف.
- [ ] لا تتجاوز أي دالة جديدة 120 سطرًا.
- [ ] `npm test`, `npm run lint`, `npx tsc -b`, `npm run build` تمر.
- [ ] الملفات المعدلة منسقة بـ Prettier.
- [ ] التغطية لم تنخفض.

**Risk & Rollback:**

- **Risk:** كتابة `version` تغيّر شكل JSON المُصدَّر؛ اختبر استيراد ملف قديم (بلا version) وملف جديد.
- **Risk:** رفض الإصدارات المستقبلية قد يمنع فتح مشروع أنشأه إصدار أحدث؛ هذا مقصود لحماية البيانات، والرسالة يجب أن تشرح الترقية.
- **Risk:** رفع الإصدار إلى 1.0.0 قد يوحي بإصدار عام؛ إن لم يكن مقصودًا استخدم `0.1.0` بدلًا منه ووثّق القرار.
- **Rollback:** `git revert` للـ commit؛ الحقل اختياري فالتوافق الخلفي محفوظ.
- **Side effects:** أي اختبار يقارن JSON كاملًا سيحتاج تضمين `version`.

**Verification Commands:**

```bash
npm test
npm run lint
npx tsc -b
npx prettier --check src/editor/types.ts src/editor/projectJson.ts src/editor/persist.ts src/editor/projectJson.test.ts package.json docs/DEPRECATIONS.md
npm run build
node --experimental-strip-types --experimental-test-coverage --test src/editor/*.test.ts src/export/*.test.ts
```
