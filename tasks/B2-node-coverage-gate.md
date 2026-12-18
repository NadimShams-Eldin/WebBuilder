# Task B2: مواءمة Node وبوابة التغطية

| Field            | Value                                                                        |
| ---------------- | ---------------------------------------------------------------------------- |
| **ID**           | `B2`                                                                         |
| **Status**       | `[x]`                                                                        |
| **Evidence**     | Commit: `c8e1c81`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | High                                                                         |
| **Size**         | M                                                                            |
| **Dependencies** | None                                                                         |
| **Branch**       | `feat/b2-node-coverage-gate`                                                 |

**Goal:**
إزالة التعارض بين `engines.node >=20` وبين ما تتطلبه الاختبارات وVite فعليًا، وتحويل التغطية من رقم يُقاس يدويًا إلى بوابة CI تفشل عند الانخفاض، مع توثيق الحد الأدنى الصحيح في كل مكان.

**Current State:**
`package.json` يعلن Node 20، لكن سكربت الاختبار يستخدم `--experimental-strip-types` (يحتاج Node 22.6+)، وVite 8 يتطلب `^20.19.0 || >=22.12.0`. CI يستخدم Node 22 لكنه لا يقيس التغطية ولا يفرض حدًا أدنى، و`docs/SETUP.md` يذكر Node 20.

```json
// package.json — 6-17
"scripts": {
  "dev": "vite",
  "build": "tsc -b && vite build",
  "lint": "oxlint",
  "test": "node --experimental-strip-types --test src/editor/*.test.ts src/export/*.test.ts",
  "preview": "vite preview",
  "check": "npm test && npm run lint && tsc -b",
  "setup": "npm install"
},
"engines": {
  "node": ">=20"
}
```

```yaml
# .github/workflows/ci.yml — 13-21
- uses: actions/setup-node@v4
  with:
    node-version: 22
    cache: npm
- run: npm ci
- run: npm test
- run: npm run lint
- run: npx tsc -b
- run: npm run build
```

**Baselines:**

- Coverage: 94.73% سطور / 79.82% فروع / 93.42% دوال (المنطق فقط).
- Tests: 194/194. Lint: 0. Type errors: 0. Node الحالي: 24.15.0 في بيئة التطوير، وCI: 22.
- لا يوجد سكربت `test:coverage` ولا `.nvmrc`.

**Scope:**

```
MODIFY  package.json
CREATE  .nvmrc
MODIFY  .github/workflows/ci.yml
MODIFY  docs/SETUP.md
MODIFY  .ai/rules/testing.md
```

**Implementation:**

1. في `package.json`:
   - غيّر `"engines": { "node": ">=20" }` إلى `">=22.12.0"`.
   - أضف:
     ```json
     "test:coverage": "node --experimental-strip-types --experimental-test-coverage --test-coverage-lines=90 --test-coverage-branches=75 --test-coverage-functions=90 --test src/editor/*.test.ts src/export/*.test.ts"
     ```
   - اجعل `"check": "npm run test:coverage && npm run lint && tsc -b"` ليشمل البوابة محليًا.
2. أنشئ `.nvmrc` يحتوي `22.12.0`.
3. في `.github/workflows/ci.yml`:
   - ثبّت `node-version: 22.12.0` (أو `22` مع `.nvmrc`؛ الأفضل تثبيت الحد الأدنى).
   - استبدل `npm test` بـ `npm run test:coverage`.
   - أبقِ `npm run lint` و`npx tsc -b` و`npm run build`.
4. في `docs/SETUP.md`: غيّر «Node.js 20 أو أحدث» و«Node 20+» إلى **Node.js 22.12 أو أحدث**، وأضف سطرًا يوضح أن Node 20 لا يستطيع تشغيل `--experimental-strip-types`.
5. في `.ai/rules/testing.md`: غيّر أمر التغطية إلى `npm run test:coverage`، وأزل عبارة «task B2 adds `npm run test:coverage`» لأن البوابة أصبحت موجودة.
6. لا تغيّر أي اعتمادية ولا سكربتات التطوير/البناء.
7. تحقق أن البوابة تفشل فعلًا: شغّل مؤقتًا `--test-coverage-lines=99` وتأكد من exit code غير صفري، ثم أعد 90.

**Testing Requirements:**

- [ ] `npm run test:coverage` ينجح و194 اختبارًا تمر.
- [ ] عند رفع حد السطور مؤقتًا إلى 99 يفشل الأمر (إثبات أن البوابة ليست شكلية).
- [ ] `npm test` يظل يعمل كما هو للمطورين الذين يريدون الاختبارات فقط.
- [ ] `npm run check` ينجح بعد التعديل.
- [ ] `node -v` في CI يساوي 22.12.0 أو أحدث.

**Acceptance Criteria:**

- [ ] `engines.node` و`.nvmrc` وCI و`docs/SETUP.md` تتفق جميعًا على 22.12+.
- [ ] `test:coverage` يطبع 94%+ ويطبق حدود 90/75/90.
- [ ] CI يشغّل التغطية بدل `npm test` المجرد.
- [ ] لا تغيير في الاعتماديات أو كود المصدر.
- [ ] `npm run lint` و`npx tsc -b` و`npm run build` تمر.
- [ ] التغطية لم تنخفض عن الباسلاين.

**Risk & Rollback:**

- **Risk:** مستخدمو Node 20 سيرون تحذير `engines`؛ هذا مقصود لأن الاختبارات لا تعمل عندهم. وثّق الترقية في SETUP.
- **Risk:** حدود التغطية قد تصبح هشة عند حذف اختبارات؛ اخفض الحد فقط بقرار موثق، لا لتجاوز فشل.
- **Rollback:** `git revert` للـ commit؛ لا تغيير في صيغة البيانات.
- **Side effects:** `npm run check` أصبح أبطأ قليلًا لأنه يقيس التغطية.

**Verification Commands:**

```bash
node -v
npm run test:coverage
npm test
npm run check
npm run lint
npx tsc -b
npm run build
```
