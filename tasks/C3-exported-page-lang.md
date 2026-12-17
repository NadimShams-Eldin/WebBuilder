# Task C3: لغة الصفحة المصدَّرة

| Field            | Value                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------- |
| **ID**           | `C3`                                                                                     |
| **Status**       | `[x]`                                                                                    |
| **Evidence**     | Commits: `842c696`, `9ff2061`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | Medium                                                                                   |
| **Size**         | S                                                                                        |
| **Dependencies** | A1                                                                                       |
| **Branch**       | `fix/c3-exported-page-lang`                                                              |

**Goal:**
إزالة `lang="ar"` الثابت من كل صفحة مصدَّرة أو معروضة. يجب أن تحمل الصفحة `lang` المطابق لاتجاه المشروع (`rtl` → `ar`، `ltr` → `en`) بدل لغة واجهة المحرّر أو قيمة ثابتة.

**Current State:**
`renderPageHtml` و`renderLinkedPageHtml` يكتبان `<html lang="ar" ...>` دائمًا، حتى لمشروع `direction: 'ltr'`. هذا يضر بقارئات الشاشة، والتدقيق الإملائي، وتحميل الخطوط، وتصنيف محركات البحث.

```ts
// src/editor/render.ts — 278-280
return `<!DOCTYPE html>
<html lang="ar" dir="${project.theme.direction}">
<head>
```

```ts
// src/editor/render.ts — 309-311
return `<!DOCTYPE html>
<html lang="ar" dir="${project.theme.direction}">
<head>
```

**Baselines:**

- Coverage: `render.ts` 98.80% سطور / 93.24% فروع / 95.45% دوال.
- Tests: `render.test.ts` 30+ حالة، لكن لا حالة تتحقق من `lang` لمشروع LTR.
- لا يوجد حقل `language` في `Project`؛ `Theme.direction` هو الإشارة المتاحة.

**Scope:**

```
MODIFY  src/editor/render.ts
MODIFY  src/editor/render.test.ts
MODIFY  .ai/rules/i18n.md
```

**Implementation:**

1. في `src/editor/render.ts` أضف دالة صغيرة قرب `escapeHtml`:
   ```ts
   function projectLang(project: Project): 'ar' | 'en' {
     return project.theme.direction === 'ltr' ? 'en' : 'ar'
   }
   ```
2. استبدل `lang="ar"` في `renderPageHtml` و`renderLinkedPageHtml` بـ `lang="${projectLang(project)}"`.
3. لا تربط `lang` بـ `chromePrefs.locale`؛ لغة المحرّر ليست لغة المحتوى.
4. في `src/editor/render.test.ts` أضف:
   - مشروع RTL → `<html lang="ar" dir="rtl">`.
   - مشروع LTR → `<html lang="en" dir="ltr">`.
   - نفس التحقق لـ `renderLinkedPageHtml`.
   - مشروع LTR مع نص عربي (حالة انتقالية) يظل `lang="en"` وفق الاتجاه؛ وثّق أن الحل النهائي هو حقل `language` مستقبلي.
5. حدّث `.ai/rules/i18n.md`: استبدل عبارة «task C3 fixes this by adding a project language» بالحل المؤقت الحالي (direction → lang) واذكر أن حقل `Project.language` هو Future Work.

**Testing Requirements:**

- [ ] `renderPageHtml` لمشروع RTL يخرج `lang="ar" dir="rtl"`.
- [ ] `renderPageHtml` لمشروع LTR يخرج `lang="en" dir="ltr"`.
- [ ] `renderLinkedPageHtml` يطبق نفس القاعدة.
- [ ] `renderExportedPages` لا يخرج أي `lang="ar"` ثابت لمشروع LTR.
- [ ] لا يتأثر `dir` أو أي CSS آخر.
- [ ] التغطية لا تنخفض، و`render.test.ts` يمر.

**Acceptance Criteria:**

- [ ] لا يوجد `lang="ar"` ثابت في `render.ts`.
- [ ] الصفحات المصدَّرة والمعروضة تحمل `lang` المطابق للاتجاه.
- [ ] لا تتجاوز أي دالة جديدة 120 سطرًا.
- [ ] `npm run lint` و`npx tsc -b` و`npm run build` تمر.
- [ ] الملفات المعدلة منسقة بـ Prettier.
- [ ] التغطية لم تنخفض.

**Risk & Rollback:**

- **Risk:** الاتجاه ليس لغة بالضرورة؛ مشروع إنجليزي بتخطيط RTL سيحصل على `lang="ar"`. هذا مقبول مؤقتًا لأن المنتج يعرض ar/en فقط، لكن الحل الصحيح حقل `language` مستقل (Future Work).
- **Risk:** قد تعتمد اختبارات لقطات مستقبلية على `lang="ar"`؛ حدّثها مع المهمة.
- **Rollback:** `git revert` للـ commit؛ التغيير محصور في مولّد HTML.
- **Side effects:** الصفحات المصدَّرة لمشاريع LTR ستُعرض بخط/تدقيق مختلف قليلًا، وهو المطلوب.

**Verification Commands:**

```bash
npm test
npm run lint
npx tsc -b
npx prettier --check src/editor/render.ts src/editor/render.test.ts .ai/rules/i18n.md
npm run build
node --experimental-strip-types --experimental-test-coverage --test src/editor/*.test.ts src/export/*.test.ts
```
