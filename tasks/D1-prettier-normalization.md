# Task D1: توحيد تنسيق Prettier وLF

| Field            | Value                                                                                                                                                                                                            |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ID**           | `D1`                                                                                                                                                                                                             |
| **Status**       | `[x]`                                                                                                                                                                                                            |
| **Evidence**     | Commit: `94c85f2` normalized HEAD; final inherited exceptions normalized in Stage 4 formatting commit `e9a97a5`; current verification: `npm run format:check` green on all files including `.cursor/rules/*.mdc` |
| **Priority**     | Low                                                                                                                                                                                                              |
| **Size**         | M (mechanical)                                                                                                                                                                                                   |
| **Dependencies** | A1–A3, B1–B4, C1–C4                                                                                                                                                                                              |
| **Branch**       | `chore/d1-prettier-normalization`                                                                                                                                                                                |

**Goal:**
إنهاء فوضى CRLF/التنسيق: إضافة `endOfLine: "lf"` و`.gitattributes` و`.prettierignore`، ثم تنسيق المستودع كاملًا مرة واحدة، وإضافة بوابة `format:check` في CI حتى لا يعود الاختلاف.

**Current State:**
`.prettierrc.json` لا يحدد `endOfLine`، والملفات مخزنة بـ CRLF على Windows. النتيجة: **60 ملفًا** يفشل `prettier --check --end-of-line auto`، و**103 ملفات** تفشل بالإعداد الافتراضي. لا توجد بوابة تنسيق في CI، ولا `.gitattributes`، ولا `.prettierignore`.

```json
// .prettierrc.json — 1-6
{
  "semi": false,
  "singleQuote": true,
  "printWidth": 100,
  "trailingComma": "all"
}
```

```yaml
# .github/workflows/ci.yml — CI order (Task 8 corrected)
- run: npm ci
- run: npm run csp:check
- run: npm run format:check
- run: npm run test:coverage
- run: npm run lint
- run: npx tsc -b
- run: npm run build
- run: npm audit --omit=dev
- run: npx playwright install --with-deps chromium
- run: npm run test:e2e
```

**Baselines:**

- Prettier: 60 ملفًا يفشل مع `--end-of-line auto`، و103 مع الافتراضي (CRLF).
- Tests: 194/194. Lint: 0. Type errors: 0. Build: ناجح.
- أكبر ملف: `store.ts` 879 سطرًا (لا تغيير منطقي في هذه المهمة).

**Scope:**

```
MODIFY  .prettierrc.json
CREATE  .prettierignore
CREATE  .gitattributes
MODIFY  package.json
MODIFY  .github/workflows/ci.yml
MODIFY  .ai/rules/code-style.md
MODIFY  .ai/rules/quality.md
MODIFY  .ai/rules/deployment.md
VERIFY  كل ملفات المصدر والوثائق (تغيير تنسيقي ميكانيكي فقط)
```

> **استثناء موثق:** هذه المهمة تلمس عشرات الملفات ميكانيكيًا، وهو الاستثناء الوحيد المسموح لقاعدة «8 ملفات». الملفات الثمانية التي تُحرَّر يدويًا هي المذكورة في Scope؛ الباقي ناتج `prettier --write` بلا تغيير منطقي. راجعها بـ `git diff -w`.

**Implementation:**

1. أضف إلى `.prettierrc.json`:
   ```json
   "endOfLine": "lf"
   ```
2. أنشئ `.prettierignore`:
   ```
   node_modules/
   dist/
   coverage/
   package-lock.json
   playwright-report/
   test-results/
   blob-report/
   ```
3. أنشئ `.gitattributes`:
   ```
   * text=auto eol=lf
   *.bat text eol=crlf
   *.cmd text eol=crlf
   *.ps1 text eol=crlf
   *.png binary
   *.jpg binary
   *.jpeg binary
   *.gif binary
   *.webp binary
   *.ico binary
   *.woff binary
   *.woff2 binary
   ```
4. في `package.json` أضف:
   ```json
   "format": "prettier --write .",
   "format:check": "prettier --check ."
   ```
   وأضف `npm run format:check` إلى بداية سكربت `check`.
5. في `.github/workflows/ci.yml` أضف بعد `npm run lint`:
   ```yaml
   - run: npm run format:check
   ```
6. نفّذ التسلسل:
   ```bash
   git add .gitattributes
   git add --renormalize .
   npm run format:check
   git add <explicit-formatted-paths>
   ```
7. راجع الفرق:
   ```bash
   git diff --cached -w
   git diff --cached --stat
   ```
   يجب أن يظهر في `-w` فقط الملفات الخمسة اليدوية (الإعدادات/السكربتات)، لا تغييرات منطقية.
8. حدّث القواعد: في `.ai/rules/code-style.md` أزل عبارات «global gate after task D1» و«after task D1»، واجعل أوامر التنسيق `npm run format:check`؛ وفي `.ai/rules/quality.md` غيّر سطر «task D1 normalizes…» إلى أن البوابة موجودة في CI؛ وفي `.ai/rules/deployment.md` أضف `npm run format:check` إلى مراحل CI.
9. إذا أمكن، اجعلها commitين: واحد للإعدادات، وواحد للتنسيق الميكانيكي، لتسهيل المراجعة.

**Testing Requirements:**

- [ ] `npm run format:check` يعيد 0 ملف غير منسق.
- [ ] `git ls-files --eol` يظهر `i/lf w/lf` لملفات المصدر، و`i/crlf w/crlf` لـ `*.bat`/`*.ps1`.
- [ ] `git diff -w` لا يحتوي تغييرات منطقية.
- [ ] `npm test` 194/194.
- [ ] `npm run lint` 0.
- [ ] `npx tsc -b` 0.
- [ ] `npm run build` ينتج نفس البنية والأحجام (± هامش ضئيل).
- [ ] CI يمر مع خطوة `format:check`.

**Acceptance Criteria:**

- [ ] كل الملفات المدعومة من Prettier منسقة، وCI يفرض ذلك.
- [ ] `.gitattributes` يحافظ على CRLF لملفات Windows التنفيذية.
- [ ] لا تغيير في السلوك أو الأحجام الجوهرية.
- [ ] `package-lock.json` غير منسق بواسطة Prettier.
- [ ] لا تتجاوز أي دالة 120 سطرًا (لا تغيير منطقي).
- [ ] التغطية لم تنخفض.

**Risk & Rollback:**

- **Risk:** diff ضخم يسبب تعارضات مع أي فرع مفتوح؛ نفّذها أخيرًا ونسّق مع الفريق.
- **Risk:** تحويل `start.bat` إلى LF قد يكسر التشغيل على Windows؛ `.gitattributes` يمنع ذلك.
- **Risk:** Prettier قد يعيد تنسيق جداول Markdown والملفات العربية بشكل غير متوقع؛ راجع `git diff` للوثائق.
- **Rollback:** `git revert` للـ commitين معًا؛ لا تغيير في صيغة البيانات.
- **Side effects:** أي PR قديم سيحتاج rebase؛ هذه تكلفة لمرة واحدة.

**Verification Commands:**

```bash
npm run format:check
npm test
npm run lint
npx tsc -b
npm run build
git diff --stat
git ls-files --eol | Select-String "i/crlf"
```
