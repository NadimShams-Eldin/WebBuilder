# Project Tasks

> قطمة (Qitma) — محرّر مواقع ويب عربي/إنجليزي يبني HTML/CSS/JS من عناصر أولية، مع كانفا ومعاينة وتصدير ZIP ونشر محلي.
> Each task = 1 PR with clear acceptance criteria.

---

## Task Status Legend

| Status | Meaning                    |
| ------ | -------------------------- |
| `[ ]`  | not-started                |
| `[~]`  | in-progress                |
| `[x]`  | completed                  |
| `[!]`  | blocked (needs discussion) |

---

## Quality Baseline

قياسات مأخوذة من التدقيق الفعلي في 2026-12-02، وليست من `PROJECT_REPORT.md` وحده.

| Metric           | Current (2026-12-02, after A1 + E1–E8 fixes)       | Target                                                   |
| ---------------- | -------------------------------------------------- | -------------------------------------------------------- |
|                  | Tests                                              | 496/496 وحدة + 99/99 e2e (2026-12-12)                    | لا ينزل |
| E2E tests        | 0                                                  | ≥ 3 مسارات دخانية (C1)                                   |
|                  | Test coverage                                      | 96.95% أسطر / 83.64% فروعًا / 94.55% دوالًا (2026-12-12) | لا ينزل |
| Linter errors    | 0                                                  | 0                                                        |
| Linter warnings  | 0                                                  | 0                                                        |
| Type errors      | 0 نظيفة                                            | 0 (B1)                                                   |
| Longest function | لا دالة تتجاوز 120 سطرًا (E9 أُغلقت 2026-12-12)    | ≤ 120 سطرًا (E9)                                         |
| Largest file     | 607 سطرًا (render.ts؛ لا ملف يتجاوز 700)           | ≤ 700 سطر (E9)                                           |
| Dependency vulns | 0 (A3 أُغلقت)                                      | 0                                                        |
| Bundle size      | 484.99 kB JS / 142.56 kB gzip + 97.71 kB ZIP chunk | تقسيم الحزمة (C2)                                        |
| Node             | `>=20` بينما الاختبارات تطلوب 22.6+                | `>=22.12.0` (B2)                                         |
| Prettier         | 0 ملفًا (D1)                                       | 0                                                        |
| Largest UI gap   | لم يُقَس                                           | E2E + تقرير حدث                                          |

### Audit Summary

| Priority | Count | Highlights                                                                                |
| -------- | ----: | ----------------------------------------------------------------------------------------- |
| Critical |     2 | XSS عبر `#q=`؛ فشل حفظ صامت عند امتلاء `localStorage`                                     |
| High     |     7 | عزل iframe/postMessage؛ ثغرة Vite؛ strict؛ أنواع الاختبارات؛ Node؛ لا E2E؛ فك ضغط بلا سقف |
| Medium   |     6 | تغطية/تنسيق بلا بوابة؛ الحزمة؛ `lang`؛ مخطط بلا إصدار؛ حجم store؛ توثيق قديم              |
| Low      |     5 | Prettier؛ مكونات ميتة؛ `.editorconfig`؛ إصدار 0.0.0؛ صور Docker                           |

> التقرير الأصلي دقيق وظيفيًا وإحصائيًا، لكنه ليس تدقيق أمان/جودة: لا يذكر XSS ولا فشل الحفظ ولا `npm audit` ولا غياب E2E.
> A3 مصنفة `High` في `npm audit` لكنها مجدولة في الموجة A لأنها الثغرة الاعتمادية الوحيدة؛ جدول المهام يرفع أولويتها إلى Critical لأغراض الترتيب.

---

## Current Tasks

### Wave A — Critical: تأمين البيانات والعرض

_إغلاق مسارات تنفيذ السكربت وفقدان العمل والثغرة الاعتمادية قبل أي تحسين._

| Status | ID   | Task                                                                | Priority | Size                                                          | Dependencies |
| ------ | ---- | ------------------------------------------------------------------- | -------- | ------------------------------------------------------------- | ------------ |
| `[ ]`  | `A1` | [تأمين عرض المشاريع غير الموثوقة](A1-secure-untrusted-rendering.md) | Critical | L                                                             | None         |
| `[ ]`  |      | `[x]`                                                               | `A2`     | [حفظ آمن عند نفاد مساحة التخزين](A2-autosave-quota-safety.md) | Critical     | M   | None |
| `[ ]`  | `A3` | [ترقية Vite وإغلاق ثغرة audit](A3-upgrade-vite-audit.md)            | Critical | S                                                             | None         |

### Wave B — High: بوابات الجودة والحدود

_فرض الأنواع والتغطية وإصدار Node وسقف المشاركة ورؤوس الأمان._

| Status | ID   | Task                                                          | Priority | Size                                                       | Dependencies |
| ------ | ---- | ------------------------------------------------------------- | -------- | ---------------------------------------------------------- | ------------ |
| `[ ]`  | `B1` | [تفعيل strict وفحص أنواع الاختبارات](B1-strict-test-types.md) | High     | M                                                          | A1           |
| `[ ]`  | `B2` | [مواءمة Node وبوابة التغطية](B2-node-coverage-gate.md)        | High     | M                                                          | None         |
| `[ ]`  |      | `[x]`                                                         | `B3`     | [سقف حجم حمولة المشاركة](B3-share-payload-limit.md)        | High         | S   | None |
| `[ ]`  |      | `[x]`                                                         | `B4`     | [رؤوس أمان وCSP لصورة الإنتاج](B4-security-headers-csp.md) | High         | M   | A1   |

### Wave C — Medium: أساس قابل للتوسع

_اختبار واجهة حقيقي، فصل حزم، لغة الصفحة المصدَّرة، وتوثيق مطابق للواقع._

| Status | ID   | Task                                                      | Priority | Size                                                      | Dependencies |
| ------ | ---- | --------------------------------------------------------- | -------- | --------------------------------------------------------- | ------------ |
| `[ ]`  | `C1` | [اختبار E2E دخاني للمحرّر والعارض](C1-e2e-smoke-tests.md) | Medium   | L                                                         | A1, B2       |
| `[ ]`  |      | `[x]`                                                     | `C2`     | [فصل حزمة المحرّر عن حزمة العارض](C2-lazy-site-viewer.md) | Medium       | S   | A1, C1                |
| `[ ]`  |      | `[x]`                                                     | `C3`     | [لغة الصفحة المصدَّرة](C3-exported-page-lang.md)          | Medium       | S   | A1                    |
| `[ ]`  |      | `[x]`                                                     | `C4`     | [تحديث التوثيق بعد التدقيق](C4-refresh-project-docs.md)   | Medium       | S   | A1–A3, B1, B2, C1, C3 |

### Wave D — Low: تنظيف وتقوية (تسلسلي)

_تُنفَّذ بعد A–C. D1 يجب أن تُدمج أولًا لأنها تعيد تنسيق كل الملفات._

| Status | ID   | Task                                                     | Priority | Size                                                                        | Dependencies        |
| ------ | ---- | -------------------------------------------------------- | -------- | --------------------------------------------------------------------------- | ------------------- |
| `[ ]`  | `D1` | [توحيد تنسيق Prettier وLF](D1-prettier-normalization.md) | Low      | M                                                                           | A1–A3, B1–B4, C1–C4 |
| `[ ]`  |      | `[x]`                                                    | `D2`     | [إصدار مخطط المشروع وتوثيق المكونات المهجورة](D2-schema-version-release.md) | Low                 | M   | A2, D1     |
| `[ ]`  |      | `[x]`                                                    | `D3`     | [حاجز أخطاء للواجهة](D3-error-boundary.md)                                  | Low                 | M   | C1, C2, D1 |

---

## Dependency Graph

```mermaid
graph LR
  subgraph "Wave A — Critical"
    A1
    A2
    A3
  end
  subgraph "Wave B — High"
    B1
    B2
    B3
    B4
  end
  subgraph "Wave C — Medium"
    C1
    C2
    C3
    C4
  end
  subgraph "Wave D — Low"
    D1
    D2
    D3
  end

  A1 --> B1
  A1 --> B4
  A1 --> C1
  A1 --> C2
  A1 --> C3
  A1 --> C4
  A2 --> C4
  A3 --> C4
  B1 --> C4
  B2 --> C1
  B2 --> C4
  C1 --> C2
  C1 --> C4
  C1 --> D3
  C2 --> D3
  C3 --> C4
  A1 --> D1
  A2 --> D1
  A3 --> D1
  B1 --> D1
  B2 --> D1
  B3 --> D1
  B4 --> D1
  C1 --> D1
  C2 --> D1
  C3 --> D1
  C4 --> D1
  A2 --> D2
  D1 --> D2
  D1 --> D3
```

> `D1` تعتمد على كل مهام A–C لأنها تعيد تنسيق ملفاتها. `D2` و`D3` مستقلتان عن بعضهما بعد `D1`.
> **تداخل مرتّب:** `D1` و`D2` كلتاهما تعدّل `package.json`، لكن `D2` تعتمد على `D1` صراحةً، لذا تُدمج `D1` أولًا ولا تُنفَّذ الموجة D بالتوازي.

---

## Verification Commands Reference

```bash
npm test
npm run test:coverage      # بعد B2
npm run test:e2e           # بعد C1
npm run lint
npx tsc -b
npm run format:check       # بعد D1
npm run build
npm audit
```

---

## Guardrails

### PR Size Limits

| Rule                           | Limit     | Action                                                |
| ------------------------------ | --------- | ----------------------------------------------------- |
| Max files changed per PR       | 8         | Split into subtasks                                   |
| Max diff lines (added+removed) | 500       | Split into subtasks                                   |
| XL task detected               | > 8 files | **STOP and split before coding**                      |
| Mechanical formatting          | D1 فقط    | استثناء موثق: التغيير كله `prettier --write` بلا منطق |

### Quality Gates (must pass before PR)

| Check        | Command                          | Enforcement                              |
| ------------ | -------------------------------- | ---------------------------------------- |
| Linter       | `npm run lint`                   | Zero new warnings                        |
| Formatter    | `npm run format:check` (بعد D1)  | No unformatted files                     |
| Type checker | `npx tsc -b`                     | Zero new errors (بعد B1 يشمل الاختبارات) |
| Build        | `npm run build`                  | Must pass                                |
| Tests        | `npm test`                       | Must pass                                |
| Coverage     | `npm run test:coverage` (بعد B2) | No decrease                              |
| E2E          | `npm run test:e2e` (بعد C1)      | Must pass                                |
| Security     | `npm audit`                      | 0 high/critical                          |

### Code Complexity Limits

| Metric                 | Limit     | Action                             |
| ---------------------- | --------- | ---------------------------------- |
| Function/method length | 120 lines | Extract helper functions           |
| File length            | 700 lines | Split into modules                 |
| Nesting depth          | 4 levels  | Use early returns, extract methods |
| Function parameters    | 4 params  | Use options/config object          |
| Cyclomatic complexity  | 10 per fn | Simplify branching logic           |

> القيم الحالية في `store.ts` (663/879) و`i18n.ts` (725) تتجاوز الحدود. لا تزدها؛ التفكيك في Future Work.

### Process

| Rule                    | Value                         | Action                                     |
| ----------------------- | ----------------------------- | ------------------------------------------ |
| Code review required    | All PRs                       | Required before merge                      |
| Ambiguity detected      | Missing info                  | **STOP and ask user**                      |
| Delete components/files | Needs explicit owner approval | Document in `docs/DEPRECATIONS.md` instead |
| New dependency          | Needs justification           | Check bundle/license/maintenance           |
| Untrusted project data  | Always sanitize               | CSS values + URL schemes + iframe sandbox  |

---

## Future Work

مرتبة بالأثر، وليست جزءًا من الموجات الحالية:

1. **تفكيك `store.ts`** إلى slices (project/UI/history/persist). المتطلب السابق: اختبارات characterization للأفعال، لأن الملف 879 سطرًا والـ callback 663 سطرًا.
2. **إزالة allow-same-origin من كانفاس المحرّر**: ✅ نُفّذ بالكامل 2026-12-12 (b3eee6a) — الرمل مُحصّن أصلًا، والميزتان اللتان كانتا تضعفان بصمت خلفه أُعيدتا عبر جسر postMessage: الإسقاط الدقيق على الكانفاس (كان ي falling back إلى «داخل الجذر») وتموضع الخط الزمني. تثبيت E2E يميّز الدقّة عن الـfallback (يسقط بلا الجسر ويمرّ به).
3. **CSP بدون unsafe-inline**: مُغلق كخيار محدود — أثبتت تجربة متصفّح حقيقية (2026-12-13) أن سمة csp على iframe تُشدّد السياق المتداخل ولا تُرخّي سياسة الأب، فلا يمكن للكانفاس والمشاركة الاحتفاظ بعناصر <style> المولّدة تحت أب يمنعها؛ أيّ سياسة تمنع <style> تكسر الصفحتين. المتبقّي خياران فقط: (أ) إعادة كتابة ~40 سمة inline في shell (refactor كبير) أو (ب) قبول 'unsafe-inline' للأنماط (الوضع الحالي). الحدّ الأمني الجديد ما كان: script-src مغلقة بالهاشات، ووظيفة CI (policy) تُقلع التطبيق المبني تحت السياسة الحقيقية في متصفّح حقيقي وتتحقّق من صفر مخالفة (75d21b4) — أيّ تعديل مستقبلي على السياسة يُثبت قبل الدمج.
4. **حقل Project.language مستقل عن theme.direction**: ✅ نُفّذ 2026-12-12 (f7628fc) — createProject يكتب اللغة، المستورد يُرقّي الملفات القديمة من اتجاهها مرّة واحدة، والمولّد لا يشتقّ lang من الاتجاه بعد الآن. E2E يثبّت lang=en مع dir=rtl.
5. **تفكيك ما تبقّى من المكوّنات الكبيرة**: ✅ مستوفى 2026-12-12 — `i18n.ts` صار 14 سطرًا والقواميس في `locales/`، و`demoProject.ts` 43 سطرًا وبنّاؤه في `demoSections.ts`، و`LeftPanel.tsx` 42 سطرًا (Tabs/Body/Fields). كل ملف اليوم تحت 700 سطر وكل دالة تحت 120؛ أيّ تفكيك إضافي تلميعٌ اختياري لا بند بوابة.
6. **اختبارات مكوّنات** بـ DOM test runner بعد E2E، خاصة `Canvas` و`LeftPanel` و`MenuBar`.
7. **حذف المكونات المهجورة** (`AppHeader`, `PageSwitcher`, `ProjectIO`) بعد موافقة المالك؛ D2 يوثّقها فقط.
8. **نشر سحابي حقيقي** بدل `localStorage`/الرابط المحلي، مع حسابات ومشاركة متعددة.
9. **قطع إضافية:** ✅ Toggle وTabs نُفّذتا 2026-12-06 (تصميم: `docs/superpowers/specs/2026-12-06-toggle-tabs-design.md` · خطة: `docs/superpowers/plans/2026-12-06-toggle-tabs-blocks.md` · تفاعل HTML أصلي + CSS خالص بلا سكربت · 362/362 وحدة و56/56 E2E) · ✅ Modal نُفّذ 2026-12-08 (حاوية + خاصية `open` + المفاتيح والـCSS؛ مدفوع في PR #1) · ✅ رموز التصميم — الطور الأول نُفّذ 2026-12-10 (نوع `Design` + المخطّط والمُعقّم + رأس الورافة + المخزن المانتشر + المدير البصري + 4 اختبارات E2E؛ 416/416 وحدة و73/73 E2E بتحقّق المراقب) — يتبقّى Carousel لجلسات لاحقة.
10. **تثبيت صور Docker بـ digest**: ✅ منفّذ ومُتحقّق 2026-12-12 (703a723، b03b15f) — الـDockerfile يثبّت الصورتين، ووظيفة image في CI تبني الصورة وتخدمها وتفحص رأس CSP الحقيقي على كل دفع. عند التثبيت الأوّل كان digest لـnode قديمًا (الوسم تحرّك: 1314fb30… → 2dcba0c1…)؛ حُدّث وأثبتته وظيفة CI ببناء ناجح (nginx كان مطابقًا وسلّم).
11. **تحديث `PROJECT_REPORT.md`** ليعكس النتائج الأمنية والبوابات الجديدة (الملف خارج المستودع).
12. **تحسين الأداء** بعد فصل الحزم: قياس LCP/TBT وربما تقسيم إضافي للمكوّنات الثقيلة.

---

## Wave E — الإصلاحات الحرجة المستجدة (2026-12-02)

_مراجعة كاملة بأربعة مراجعين متوازيين + تحقّق مستقل بالمتصفح والبوابات. الأسطر `[~]` مُنفّذة في العمل على فرع `hotfix/a1-secure-untrusted-rendering` وغير ملتزمة._

| Status | ID    | Task                                                                                | Priority | Size | Dependencies |
| ------ | ----- | ----------------------------------------------------------------------------------- | -------- | ---- | ------------ |
| `[x]`  | `E1`  | تعقيم معرّفات العُرَّة عند الاستيراد + دفاع في العرض (class/CSS/animation)          | Critical | M    | —            |
| `[x]`  | `E2`  | عزل معتمِد: إزالة allow-same-origin للمحتوى غير الموثوق (علم ثقة محفوظ + إشعار)     | Critical | M    | —            |
| `[x]`  | `E3`  | قائمة سماح لأنواع الأصول عند الاستيراد والتصدير + رؤوس أمان في nginx                | Critical | M    | —            |
| `[x]`  | `E4`  | تعقيم action النموذج (javascript:)                                                  | High     | S    | —            |
| `[x]`  | `E5`  | سقوف التعشيق وأحجام النصوص/المصفوفات                                                | High     | S    | —            |
| `[x]`  | `E6`  | إلغاء المشروع القديم بعد await في addAsset/replaceAsset                             | High     | S    | —            |
| `[x]`  | `E7`  | رفض الإدراج لتحديد عتق من صفحة أخرى بدلاً من العودة الصامتة للجذر                   | High     | S    | —            |
| `[x]`  | `E8`  | تفريغ حالة النوافذ عند دخول المعاينة + ترتيب حرس الاختصارات                         | Medium   | S    | —            |
| `[x]`  | `E9`  | بوابات الجودة: تقسيم المتجر والمكوّنات + عدم إعادة الرسم لكل كلمة                   | High     | L    | —            |
| `[x]`  | `E10` | تصادم معرّفات النشر + عدم حذف مواقع منشورة عند امتلاء الحصة                         | High     | S    | —            |
| `[x]`  | `E11` | التربيع في renderExportedPages (حساب renderCss مرة واحدة)                           | Medium   | S    | —            |
| `[x]`  | `E12` | إتاحة: مقابض قابلة للوحة المفاتيح + دوالّ الرمح + رؤوس ARIA                         | Medium   | M    | —            |
| `[x]`  | `E13` | فحص المراجعة على النموذج المحلّي ollama/qwen2.5-coder:14b قبل اعتماد مهارات التحقّق | Medium   | S    | —            |

---

## Wave F — ملاحظات المالك المتبقية (2026-12-03)

_البنود 1–11 التي طلب المالك معالجتها. كل بند commit واحد مع اختبارات وبوابات خضراء._

| Status | ID    | Task                                                                                              | Priority | Size | Dependencies |
| ------ | ----- | ------------------------------------------------------------------------------------------------- | -------- | ---- | ------------ |
| `[x]`  | `F1`  | أخطاء معالجات الأحداث والوعود المرفوضة تُعرض في شريط تحذير بدل ضاعت بلا أثر                       | High     | S    | —            |
| `[x]`  | `F2`  | حقل `Project.language` بدل استنتاج `lang` من الاتجاه فقط                                          | Medium   | S    | —            |
| `[x]`  | `F3`  | تحذير وقائي قبل امتلاء حصة التخزين + فتح مدير الأصول تلقائيًا عند فشل الحفظ                       | Medium   | S    | —            |
| `[x]`  | `F4`  | تفكيك CommandPalette وMenuBar وCanvasGuides وCanvas إلى وحدات نموذج/Mكوّنات مع اختبارات           | High     | L    | —            |
| `[x]`  | `F5`  | تقسيم أدق لـ`storeProject.ts` (441 سطرًا) و`store.ts`                                             | Medium   | M    | F4           |
| `[x]`  | `F6`  | `manualChunks` لتقليص الحزمة الأولية (318.83 kB)                                                  | Medium   | S    | —            |
| `[x]`  | `F7`  | توسيع E2E: سحب وإفلات، معاينة، تصدير ZIP، مسار خطأ                                                | Medium   | M    | —            |
| `[!]`  | `F8`  | اختبارات مكوّنات (RTL) للواجهات الحيوية                                                           | Medium   | M    | —            |
| `[x]`  | `F9`  | مراجعة E13 على النموذج المحلّي                                                                    | Medium   | S    | E13          |
| `[x]`  | `F10` | دفع الفروع وفتح PR ✅ [PR #1](https://github.com/NadimShams-Eldin/WebBuilder/pull/1) (2026-12-06) | Low      | S    | —            |

> F4 أنجز ثلاثة من أربعة مكوّنات بالكامل (CommandPalette/MenuBar/CanvasGuides) وCanvas جزئيًا: الملف من 601 إلى 442 سطرًا وطبقة العرض في `CanvasOverlay.tsx`، لكن دالة المكوّن لا تزال ~330 سطرًا لأن ربط القياس والمؤشرات مضمّن داخلها.
> F8 محجوب بالبيئة لا بالاختيار: لا يسمح الصندوق بجلب حزم جديدة (`EALLOWREMOTE`)، فلا يمكن تثبيت `jsdom`/`@testing-library/react`. وNode لا يحوّل JSX، فلا يمكن تشغيل `.tsx` في مُشغّل الاختبار. البديل المتاح اليوم: 16 اختبار E2E في متصفح حقيقي + 303 اختبار وحدة للمنطق الصافي (نماذج القوائم والأوامر والدلائل، وربط الحالة)، وأي إعادة محاولة تحتاج تثبيت الحزم أولًا.
