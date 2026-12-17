# Task C1: اختبار E2E دخاني للمحرّر والعارض

| Field            | Value                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| **ID**           | `C1`                                                                                                |
| **Status**       | `[x]`                                                                                               |
| **Evidence**     | Commits: `46ffbc1`, `34fcd68`, `7d633c6`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | Medium                                                                                              |
| **Size**         | L                                                                                                   |
| **Dependencies** | A1, B2                                                                                              |
| **Branch**       | `feat/c1-e2e-smoke-tests`                                                                           |

**Goal:**
إضافة أول مسار E2E حقيقي: تحميل المحرّر، تحميل مشروع تجريبي، فتح رابط مشاركة صالح، ورفض رابط غير صالح — مع فشل CI عند أي خطأ console أو انهيار في هذه المسارات. هذا يسد فجوة أن 33 مكوّن واجهة (5,844 سطرًا) بلا أي اختبار.

**Current State:**
لا توجد Playwright ولا مجلد `e2e/`. `npm test` يشغّل اختبارات Node للمنطق فقط. التوجيه بين المحرّر والعارض يتم في `main.tsx` عبر `isShareRequest`، والكانفا iframe بـ `srcdoc`.

```ts
// src/main.tsx — 5-15
import { isShareRequest } from './editor/share.ts'
import { SiteViewer } from './view/SiteViewer.tsx'

const share = isShareRequest(
  typeof window === 'undefined' ? '' : window.location.search,
  typeof window === 'undefined' ? '' : window.location.hash,
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>{share ? <SiteViewer /> : <App />}</StrictMode>,
)
```

```json
// package.json — 10-12
"test": "node --experimental-strip-types --test src/editor/*.test.ts src/export/*.test.ts",
"preview": "vite preview",
"check": "npm test && npm run lint && tsc -b"
```

**Baselines:**

- Tests: 194 وحدة، 0 مكوّنات، 0 E2E.
- Bundle: 481.31 kB JS / 140.89 kB gzip.
- CI: test + lint + tsc + build فقط.
- Node: 22.12+ بعد B2.

**Scope:**

```
MODIFY  package.json
MODIFY  package-lock.json
CREATE  playwright.config.ts
CREATE  e2e/smoke.spec.ts
MODIFY  .github/workflows/ci.yml
MODIFY  .gitignore
MODIFY  docs/SETUP.md
MODIFY  .ai/rules/testing.md
```

**Implementation:**

1. ثبّت `@playwright/test` كاعتمادية تطوير: `npm install -D @playwright/test`، وحدّث `package-lock.json` فقط.
2. أضف إلى `package.json`:
   ```json
   "test:e2e": "playwright test",
   "test:e2e:ui": "playwright test --ui"
   ```
3. أنشئ `playwright.config.ts`:
   - `testDir: './e2e'`
   - `baseURL: 'http://127.0.0.1:4173'`
   - `use.reducedMotion: 'reduce'` و`trace: 'on-first-retry'`
   - مشروع Chromium واحد فقط
   - `webServer`: `npm run dev -- --port 4173 --strictPort`، و`url` نفس العنوان، و`reuseExistingServer: !process.env.CI`.
4. أنشئ `e2e/smoke.spec.ts` بثلاثة اختبارات:
   - **المحرّر:** افتح `/`، اجمع أخطاء `console` و`pageerror`، انتظر `iframe`، وتأكد أن `frameLocator('iframe').locator('body')` غير فارغ، ثم تأكد أن مصفوفة الأخطاء فارغة.
   - **عارض المشاركة:** ابنِ hash صالحًا داخل الاختبار باستخدام `gzipSync` من `node:zlib` على مشروع JSON بسيط يمر من `sanitizeProject`، افتح `/#q=...`، وتأكد من ظهور iframe ونص العنوان، بلا أخطاء console.
   - **حمولة غير صالحة:** افتح `/#q=not-valid`، وتأكد من غياب iframe وظهور عنوان حالة `publish.missingTitle` بدل الانهيار.
5. أضف إلى `.gitignore`:
   ```
   test-results/
   playwright-report/
   blob-report/
   ```
6. في `.github/workflows/ci.yml`: بعد `npm run build` أضف:
   ```yaml
   - run: npx playwright install --with-deps chromium
   - run: npm run test:e2e
   ```
7. في `docs/SETUP.md`: أضف خطوة `npx playwright install chromium` وأمر `npm run test:e2e` ضمن متطلبات التطوير.
8. في `.ai/rules/testing.md`: غيّر صف E2E من «Not established (task C1 adds Playwright)» إلى «مثبت: `e2e/*.spec.ts`، يُشغَّل بـ`npm run test:e2e`»، وحدّث سطر «Task C1 adds an E2E smoke path» ليقول إن المسار الدخاني موجود بدل الوعد به.
9. لا تجعل `test:e2e` جزءًا من `npm test`؛ E2E يحتاج متصفحًا وخدمة تشغيل.

**Testing Requirements:**

- [ ] `npx playwright install chromium` ثم `npm run test:e2e` يمر بثلاثة اختبارات.
- [ ] اختبار المحرّر يفشل إذا أضفت `console.error('boom')` مؤقتًا في `App` (إثبات أن مراقبة الأخطاء تعمل)، ثم أزل الإضافة.
- [ ] اختبار العارض يفشل إذا أفسدت `renderPageHtml` مؤقتًا، ثم أعد.
- [ ] اختبار الحمولة غير الصالحة يثبت أن `/#q=not-valid` لا يرمي استثناءً غير معالج.
- [ ] `npm test` يظل 194/194.
- [ ] CI job كامل يمر على PR.

**Acceptance Criteria:**

- [ ] Playwright مثبت ومُقفل في `package-lock.json`.
- [ ] ثلاثة اختبارات E2E مستقرة في Chromium headless.
- [ ] CI يشغّل E2E بعد البناء.
- [ ] لا توجد اعتمادية إنتاج جديدة.
- [ ] لا تتجاوز أي دالة جديدة 120 سطرًا.
- [ ] `npm run lint` و`npx tsc -b` و`npm run build` تمر.
- [ ] الملفات الجديدة منسقة بـ Prettier.

**Risk & Rollback:**

- **Risk:** تنزيل Chromium يزيد زمن CI دقيقة أو دقيقتين؛ اقبله مقابل تغطية الواجهة. ثبّت إصدار Playwright في lockfile.
- **Risk:** الحركات والانتظارات قد تجعل الاختبارات هشة؛ استخدم `reducedMotion` وانتظارات Playwright التلقائية، لا `waitForTimeout`.
- **Risk:** `webServer` قد يتعارض مع خادم محلي على 4173؛ استخدم `--strictPort` و`reuseExistingServer` خارج CI.
- **Rollback:** `git revert` للـ commit وحذف مجلد `e2e/` إن لزم.
- **Side effects:** CI يصبح أبطأ؛ لا تأثير على حزمة الإنتاج.

**Verification Commands:**

```bash
npm install -D @playwright/test
npx playwright install chromium
npm run test:e2e
npm test
npm run lint
npx tsc -b
npm run build
```
