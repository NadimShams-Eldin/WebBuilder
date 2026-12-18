# Task B1: تفعيل strict وفحص أنواع الاختبارات

| Field            | Value                                                                        |
| ---------------- | ---------------------------------------------------------------------------- |
| **ID**           | `B1`                                                                         |
| **Status**       | `[x]`                                                                        |
| **Evidence**     | Commit: `d826256`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | High                                                                         |
| **Size**         | M                                                                            |
| **Dependencies** | A1                                                                           |
| **Branch**       | `fix/b1-strict-test-types`                                                   |

**Goal:**
تفعيل `strict` في مشروعي التطبيق وVite، وإدخال ملفات الاختبار في فحص الأنواع عبر مشروع `tsconfig` مستقل، بحيث يصبح `tsc -b` هو البوابة الوحيدة التي تفحص الكود والاختبارات معًا دون أخطاء.

**Current State:**
`tsconfig.app.json` و`tsconfig.node.json` لا يحتويان `"strict": true`، ويستبعد الأول كل ملفات `*.test.ts`. عند تضمين الاختبارات تظهر **13 خطأ نوع**، معظمها fixtures ناقصة `interactions`، وواحد يستخدم نوع عقدة غير موجود (`'box'`).

```jsonc
// tsconfig.app.json — 19-26
"noUnusedLocals": true,
"noUnusedParameters": true,
"erasableSyntaxOnly": true,
"noFallthroughCasesInSwitch": true
// لا يوجد "strict": true
"include": ["src"],
"exclude": ["src/**/*.test.ts"]
```

```ts
// src/editor/outlineSelection.test.ts — 10-12
function node(id: string, type: NodeType, children: Node[] = []): Node {
  return { id, type, name: id, props: {}, style: {}, animation: null, children }
}
```

```ts
// src/editor/styleInspector.test.ts — 14
return { id: 'n1', type: 'box', name: 'Box', props: {}, style, animation: null, children: [] }
```

```text
src/editor/outlineSelection.test.ts(11,3): error TS2741: Property 'interactions' is missing...
src/editor/render.test.ts(24,7): error TS2741: Property 'interactions' is missing...
... (13 errors in 3 files)
src/editor/styleInspector.test.ts(14,22): error TS2322: Type '"box"' is not assignable to type 'NodeType'.
```

**Baselines:**

- Type errors: 0 على `tsconfig.app.json` عند تمرير `--strict` يدويًا؛ 13 خطأ عند تضمين الاختبارات.
- Tests: 194/194 ناجح. Linter: 0. Build: ناجح.
- Complexity: الملفات المعدلة صغيرة؛ لا دالة جديدة تتجاوز 120 سطرًا.
- Coverage: 94.73% سطور / 79.82% فروع / 93.42% دوال (للمنطق).

**Scope:**

```
MODIFY  tsconfig.app.json
MODIFY  tsconfig.node.json
CREATE  tsconfig.test.json
MODIFY  tsconfig.json
MODIFY  src/editor/outlineSelection.test.ts
MODIFY  src/editor/render.test.ts
MODIFY  src/editor/styleInspector.test.ts
MODIFY  .ai/rules/code-style.md
```

**Implementation:**

1. أضف `"strict": true` إلى `compilerOptions` في `tsconfig.app.json` و`tsconfig.node.json`.
2. أنشئ `tsconfig.test.json` يمتد `./tsconfig.app.json` مع:
   - `"types": ["vite/client", "node"]`
   - `"tsBuildInfoFile": "./node_modules/.tmp/tsconfig.test.tsbuildinfo"`
   - `"include": ["src/**/*.ts", "src/**/*.tsx"]`
   - `"exclude": []`
3. أضف `{ "path": "./tsconfig.test.json" }` إلى `references` في `tsconfig.json`، ليدخل فحص الاختبارات في `tsc -b`.
4. في `src/editor/outlineSelection.test.ts` و`src/editor/render.test.ts`: أضف `interactions: []` إلى كل Node literal ناقص. لا تستخدم `as Node` ولا `@ts-expect-error`.
5. في `src/editor/styleInspector.test.ts`: استبدل `'box'` بنوع عقدة حقيقي مثل `'container'` أو `'flex'` بحسب ما تختبره الدالة.
6. شغّل `npx tsc -b` وأصلح أي خطأ متبقٍ في الاختبارات؛ لا تغيّر كود التطبيق إلا إذا كشف strict خطأً حقيقيًا (الباسلاين يقول لا يوجد).
7. حدّث `.ai/rules/code-style.md` ليقول إن `strict` مفعّل الآن، واستبدل سطر «Test files are currently excluded…» بأن `tsconfig.test.json` أصبح ضمن مراجع `tsc -b`، ففحص CI الحالي يغطي الاختبارات. لا تنسب إلى B2 إضافة فحص الأنواع؛ B2 يضيف بوابة التغطية فقط.
8. لا تضف سكربتات جديدة إلى `package.json`؛ `tsc -b` وحده يجب أن يفحص المشاريع الثلاثة.

**Testing Requirements:**

- [ ] `npx tsc -b` ينجح بعد إضافة مشروع الاختبارات (0 أخطاء).
- [ ] `npm test` يظل 194/194 ناجحًا.
- [ ] لا يوجد `any` جديد ولا `@ts-expect-error` في الملفات المعدلة.
- [ ] `npm run lint` يظل 0 تحذيرات.
- [ ] `npm run build` ينجح (لأن `build` يشغّل `tsc -b`).
- [ ] `projectJson.test.ts` و`share.test.ts` وغيرها لا تتأثر بتغيير الإعدادات.

**Acceptance Criteria:**

- [ ] `strict: true` موجود في `tsconfig.app.json` و`tsconfig.node.json`.
- [ ] `tsconfig.test.json` مُشار إليه من `tsconfig.json`، و`tsc -b` يفحص الاختبارات.
- [ ] 13 خطأ النوع السابقة اختفت دون كبت.
- [ ] لا تتجاوز أي دالة جديدة 120 سطرًا.
- [ ] `npm run lint` و`npx prettier --check` على الملفات المعدلة يمران.
- [ ] `npm run build` و`npm test` يمران.
- [ ] التغطية لم تنخفض.

**Risk & Rollback:**

- **Risk:** قد يكشف strict أخطاء إضافية في ملفات لم يغطها الفحص اليدوي السابق؛ عالجها بأنواع حقيقية لا بكبت.
- **Risk:** إضافة مشروع ثالث إلى `tsc -b` قد تبطئ الفحص قليلًا؛ هذا مقبول مقابل فحص الاختبارات.
- **Rollback:** `git revert` للـ commit؛ الإعدادات معزولة.
- **Side effects:** `tsconfig.test.json` يفحص كل `src` مرة أخرى، فقد تظهر تحذيرات ازدواجية غير ضارة؛ لا تغيّر إعدادات التطبيق لإسكاتها.

**Verification Commands:**

```bash
npx tsc -b
npm test
npm run lint
npx prettier --check tsconfig.app.json tsconfig.node.json tsconfig.test.json tsconfig.json src/editor/outlineSelection.test.ts src/editor/render.test.ts src/editor/styleInspector.test.ts
npm run build
node --experimental-strip-types --experimental-test-coverage --test src/editor/*.test.ts src/export/*.test.ts
```
