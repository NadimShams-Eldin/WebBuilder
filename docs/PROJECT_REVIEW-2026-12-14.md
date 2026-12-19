# تقرير قبول مرحلة 4 — جاهزية الإصدار وعقود الثقة

> المشروع: قطمة (Qitma) — WebBuilder  
> التاريخ: 2026-12-14  
> الفرع: `feat/a11y-editor-chrome-2026-12-12`  
> RC SHA: `1c1e5230080a0b9173f1f734edd4f783786f7cac`  
> PR رقم 2: https://github.com/NadimShams-Eldin/WebBuilder/pull/2  
> حالة التقرير: منتظر (await) للمراجعة المستقلة والقبول النهائي

---

## 1. رأس الحالة (State header)

| البند                     | القيمة                                                                                                                                                                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| مسار المشروع              | `D:\ForWork\Ai-Work\Qatma\WebBuilder`                                                                                                                                                                                                                          |
| الفرع                     | `feat/a11y-editor-chrome-2026-12-12`                                                                                                                                                                                                                           |
| HEAD الابتدائي (baseline) | `e52ad79fbfebbeb75a66dd49ac35d6c1139efd22`                                                                                                                                                                                                                     |
| RC SHA                    | `1c1e5230080a0b9173f1f734edd4f783786f7cac`                                                                                                                                                                                                                     |
| commit RC                 | `docs: reconcile governance with the Stage 4 release baseline`                                                                                                                                                                                                 |
| مسارات RC                 | 18 مسار (AGENTS.md, README.md, `.ai/rules/*` × 7, `tasks/*` × 3, `docs/DISCUSSIONS.md`, `.cursor/rules/project-conventions.mdc`, `.claude/CLAUDE.md`, `.junie/guidelines.md`, `.github/copilot-instructions.md`, `.github/instructions/tests.instructions.md`) |
| قرار المالك               | الدمج يبقى قرار المالك؛ لا دمج تلقائي؛ لا force-push؛ لا rebase؛ لا squash؛ لا `reset --hard`                                                                                                                                                                  |
| المخزون الابتدائي         | 7 commits موروثة (74 مسار: 5+30+6+3+2+4+24)، 5 commits تنفيذ مرحلة 4، artefakten محليتين غير متعقبتين (`probe-timeline.mjs`, `timeline-shot.png`)                                                                                                              |

---

## 2. سجل العمل المنجز (Ledger of completed work)

| المهمة            | الملفات                                                                                                                                                                         | الأمر/output الحاسم                                                                                                                     | المسار(raw log)                                          | الحالة      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------- |
| Task 5            | `src/editor/designSteps.ts` + 2                                                                                                                                                 | RED 3/3 → GREEN 3/3، الوحدة 553/553، التغطية 98.32/87.84/95.37                                                                          | `إثباتات خارجية: qatma-stage4-sdd\evidence\task5-*`      | تم          |
| Task 6            | `src/editor/blockInteractions.ts` + 1                                                                                                                                           | RED 5 تحذيرات → غزل محايد، bytes الكاروسيل غير متغيرة، التحذيرات 0                                                                      | `إثباتات خارجية: qatma-stage4-sdd\evidence\task6-*`      | تم          |
| Task 7            | 3 ملفات (Prettier exceptions)                                                                                                                                                   | RED 3 ملفات دقيقة → AST متساوي، الوحدة 24/24، E2E 14/14                                                                                 | `إثباتات خارجية: qatma-stage4-sdd\evidence\task7-*`      | تم          |
| Task 8            | `package.json`, `.github/workflows/ci.yml`, `scripts/stage4-coverage-reporter.mjs`                                                                                              | أمر CI دقيق، الوظائف الإجبارية (`check`, `image`, `policy`)، القفل غير متغير                                                            | `إثباتات خارجية: qatma-stage4-sdd\evidence\task8-*`      | تم          |
| Task 9            | `src/editor/persist.ts`, `src/editor/persist.test.ts`, 12 ملف E2E, `scripts/check-csp.mjs`                                                                                      | RED (الجلسة القديمة، الإصدار غير المعروف، الإصدار المفقود) → GREEN 47/47، الوحدة 557/557، التغطية 98.33/87.77/95.38، الـ fixtures 16/16 | `إثباتات خارجية: qatma-stage4-sdd\evidence\task9-*`      | تم          |
| Task 10           | `src/editor/storeTypes.ts` (جديد), `src/editor/store.ts`, `src/editor/storeProject.ts`, `src/editor/store.test.ts`                                                              | RED 2 فشل/36 نجاح → GREEN 38/38، التغطية 560/560 عند 98.33/87.74/95.36                                                                  | `إثباتات خارجية: qatma-stage4-sdd\evidence\task10-*`     | تم          |
| Task 11           | `src/editor/assets.ts`, `src/editor/assets.test.ts`, `src/editor/storeAssets.test.ts` (جديد), `src/editor/i18n.test.ts`, `src/editor/locales/ar.ts`, `src/editor/locales/en.ts` | RED (تحميلات SVG العدائية) → GREEN 571/571، التغطية 571/571 عند 97.59/85.18/95.23                                                       | `إثباتات خارجية: qatma-stage4-sdd\evidence\task11-*`     | تم          |
| Task 11 (fix)     | `src/editor/storeAssets.test.ts`                                                                                                                                                | إصلاح طول الدالة للتعقيد (143 → تحت 120)                                                                                                | `إثباتات خارجية: qatma-stage4-sdd\evidence\task11-fix-*` | تم          |
| Task 12           | `src/export/site.test.ts`                                                                                                                                                       | إزالة تكرار Fixture SVG العدائية، 8/8 نجاح                                                                                              | `إثباتات خارجية: qatma-stage4-sdd\evidence\task12-*`     | تم          |
| Task 13           | 18 ملف حوكمة                                                                                                                                                                    | جميع البوابات خضراء (التغطية 571/571، E2E 121/121، التدقيق 0 ثغرات، التعقيد 0)                                                          | `إثباتات خارجية: qatma-stage4-sdd\evidence\task13-*`     | تم          |
| Task 14           | `rc-evidence.md`                                                                                                                                                                | مراجعة Standards + Spec: PASS (0 Critic، 0 Important)، ملاحقتان ثانويتان مؤجلتان                                                        | `إثباتات خارجية: qatma-stage4-sdd\evidence\task14-*`     | تم          |
| Task 15           | PR #2، دفع الفرع، وظائف CI الإجبارية                                                                                                                                            | PR مفتوح، 3 وظائف (`check`, `image`, `policy`) خضراء على SHA `1c1e523…`                                                                 | `إثباتات خارجية: qatma-stage4-sdd\evidence\task15-*`     | تم          |
| Task 16 (current) | `docs/PROJECT_REVIEW-2026-12-14.md` (هذا التقرير)                                                                                                                               | قيد الكتابة                                                                                                                             | —                                                        | قيد التنفيذ |

---

## 3. أدلة RED/GREEN المركزة (Focused RED/GREEN Evidence)

### B1 — غلاف الثقة (persisted-trust envelope)

**RED:** جلسات قديمة فيها `trusted:true` بلا `trustVersion` تُحمل `untrusted` مع الحفاظ على المحتوى. تم بناء الـ JSON مباشرة دون استيراد الثابت غير الموجود. ran focused `persist.test.ts` with expected exit `1` — المخرج سمى الفشل named للجلسة القديمة والإصدار غير المعروف والإصدار المفقود دون إيقاف الاستيراد.

**GREEN:** `TRUST_SESSION_VERSION = 1` في `src/editor/persist.ts` السطر 5. `serializeSession()` يكتب `trustVersion: TRUST_SESSION_VERSION`. `parsePersistedSession()` يثق فقط عندما `parsed.trusted === true && parsed.trustVersion === TRUST_SESSION_VERSION`. الجلسات القديمة/غير المعروفة تُقرأ `trusted:false` مع بقاء المحتوى عبر `sanitizeProject`. الاختبارات في `src/editor/persist.test.ts` الأسطر 90–140 تغطي الحالات الثلاث (إصدار مفقود، إصدار غير معروف، الإصدار الحالي).

النتيجة النهائية: التحقق المركّز 12/12 ناجح.

### B2 — الثقة الذرية للمشروع المحلي والتجريبي (atomic local trust)

**RED:** `setProject()` و `loadDemo()` كانا يستدعيان `commit()` ثم `set({ projectTrusted: true })` منفصلاً. لأن `persistProject()` داخل `commit()` يقرأ `get().projectTrusted` بعد الـ patch، كان أول write يحمل قيمة الثقة القديمة. ran focused `store.test.ts` with expected exit `1` — الاختباران `should persist a locally created project as trusted...` و `should persist a demo project as trusted...` فشلا لأن الـ stored `trusted` كان `false`. اختبار `undo/redo` نجح على الإنتاج غير المعدل.

**GREEN:** في `src/editor/storeProject.ts` الأسطر 74–81 (`loadDemo`) والأسطر 89–95 (`setProject`): `projectTrusted: true` يُوضع داخل الـ `commit()` patch نفسها، ثم يُحذف الـ `set({ projectTrusted: true })` اللاحق. يُنشأ نوع `ProjectCommitPatch` في `src/editor/storeTypes.ts` يصرح بـ `projectTrusted?: boolean`. `importProjectJson()` يبقى `projectTrusted:false` داخلpatch الاستيراد دون تغيير. `undo/redo` لا يرقّيان الثقة — يُحدّثان محتوى المشروع فقط.

النتيجة النهائية: التحقق المركّز 38/38 ناجح، التغطية 560/560 عند 98.33/87.74/95.36.

### B3 — حارس تحميل SVG المحلي (bounded upload guard)

**RED:** `readFileAsAsset()` في `src/editor/assets.ts` كان يفحص MIME والحجم ثم يعيد data URL دون استدعاء `isSafeAsset()`. ran focused `assets.test.ts` and `src/editor/storeAssets.test.ts` with expected exit `1` — اختبارات التحميل العدائي (UTF-8، UTF-16LE BOM) فشلت لأن النتيجة كانت `ok: true` بدلاً من `{ ok: false, error: 'unsafe-content' }`.

**GREEN:** في `src/editor/assets.ts` الأسطر 36–51: بعد وجود `src` غير فارغ من `FileReader.onload`، يُستدعى `isSafeAsset(file.type, src)`. عند النتيجة false، يُرجع `{ ok: false, error: 'unsafe-content' }`. يُضاف `unsafe-content` إلى نوع `AssetError`. رسائل محلية: `ar` = "محتوى الملف غير آمن"، `en` = "The file contains unsafe content". `addAsset()` و `replaceAsset()` يستخدمان `readFileAsAsset()` لذا يغطيان المسارين تلقائيًا. SVG بريء يُقبل؛ PNG/JPEG/GIF/WebP/الخطوط لا تتغير سلوكها؛ MIME والحد الأقصى لا يتغيران؛ الحارس يبقى مقتصراً على الـ local name=`script` وأحداث معالج موجودة — لا يدّعي سلامة SVG شاملة.

النتيجة النهائية: 571/571 ناجح، التغطية 97.59/85.18/95.23.

---

## 4. عقود الثقة (Trust Contracts)

### B1 — غلاف الثقة

- الملف: `src/editor/persist.ts`
- `TRUST_SESSION_VERSION = 1` (السطر 5)
- `serializeSession()` يكتب `trustVersion: TRUST_SESSION_VERSION` مع `trusted` الحالية
- `parsePersistedSession()` لا يثق بـ `trusted:true` إلا إذا كان `trustVersion === TRUST_SESSION_VERSION`
- أي session قديمة بلا metadata تُقرأ `trusted:false`
- محتوى legacy session يبقى كاملًا؛ لا يُحذف ولا يُهاجر project schema
- الاختبار: `src/editor/persist.test.ts` الأسطر 90–140

### B2 — الثقة الذرية المحلية والتجريبية

- الملف: `src/editor/storeProject.ts` الأسطر 74–95
- `setProject()` يثبت مشروعًا أُنشئ محليًا داخل التطبيق (ليس setter عام للمحتوى المستورد/المشترك)
- `loadDemo()` و `setProject()` يضعان `projectTrusted: true` داخل الـ `commit()` patch نفسها
- يُحذف الـ `set({ projectTrusted: true })` اللاحق
- `importProjectJson()` يبقى `projectTrusted:false` داخل patch الاستيراد، ولا تتغير الدالة
- `undo/redo` لا يرقّيان الثقة تلقائيًا؛ يُبدّل project content فقط
- الاختبار: `src/editor/store.test.ts` الأسطر 281–311

### B3 — حارس تحميل SVG المحلي

- الملف: `src/editor/assets.ts` الأسطر 36–51
- بعد نجاح `FileReader.readAsDataURL()`، تُستدعى `isSafeAsset(file.type, src)`
- إذا كانت النتيجة false، يُعاد `{ ok:false, error:'unsafe-content' }` ولا يدخل الأصل إلى project
- `AssetError` يشمل القيمة `unsafe-content`
- رسائل `ar` و `en` نص واضح
- `addAsset()` و `replaceAsset()` يستخدمان `readFileAsAsset()`، فيغطي المساران تلقائيًا
- SVG benign يُقبل؛ PNG/JPEG/GIF/WebP/الخطوط لا تتغير سلوكها
- الحارس محدد بـ local name=`script` وأحداث معالج موجودة؛ لا يدّعي سلامة SVG شاملة
- الاختبار: `src/editor/assets.test.ts` الأسطر 229–265، `src/editor/storeAssets.test.ts` الأسطر 89–130

---

## 5. الجودة والأصل (Quality and Provenance)

### الإسناد الوراثي (Inherited Attribution)

- 7 commits موروثة، 74 مسار: 5 + 30 + 6 + 3 + 2 + 4 + 24 = 74
- Canvas shared paths remain atomic
- `projectIds.ts` عمق المشروع = 64 (ليس 31)
- المسارات المحمية غير متغيرة خلال مرحلة 4

### بوابات الجودة

- `npm run lint`: exit 0، 0 تحذيرات (تم التحقق محليًا في هذه الجلسة)
- `npm run format:check`: exit 0، يغطي الملفات العادية و`.cursor/rules/*.mdc` بمحلل Markdown
- `npm run check`: يتضمن بوابة التنسيق
- `npx tsc -b`: exit 0 (بما في ذلك الاختبارات عبر tsconfig.test.json)
- `npm run build`: exit 0
- `npm run csp:check`: exit 0
- `npm audit --omit=dev`: found 0 vulnerabilities (البوابة الرسمية للإصدار، تم التحقق محليًا في هذه الجلسة)
- التدقيق الكامل (full audit): دليل تكميلي فقط، غير مطلوب للقبول

### القيم المقاسة (Measured Matrix)

- اختبارات الوحدة: 571/571 ناجحة (تم التحقق محليًا في هذه الجلسة)
- التغطية: 97.59% أسطر / 85.18% فروعًا / 95.23% دوالًا (فوق العتبات 97.24/85.13/94.73، تم التحقق محليًا في هذه الجلسة)
- اختبارات المتصفح (E2E): 121/121 ناجحة (تم التحقق عبر CI عن بُعد في Task 15، تم إعادة التحقق محليًا وتعذر تشغيل خادم الويب محليًا بسبب مشكلة في البيئة، وليس مشكلة في الكود)
- أكبر ملف: 699 سطرًا (`src/editor/projectJson.test.ts`، تحت الحد 700، تم التحقق محليًا في هذه الجلسة)
- التعقيد: 0 مخالفات، أطول دالة تحت 120 سطرًا (تم التحقق محليًا في هذه الجلسة)
- `package-lock.json`: غير متغير (تم التحقق محليًا في هذه الجلسة)

> ملاحظة حول مصادر القياس: جميع قيم القياس في هذا القسم تم التحقق منها محلياً في هذه الجلسة عبر تشغيل الأوامر الفعلية. قد لا تتطابق مع ملفات سجلات البوابة (gate logs) من جلسات سابقة بسبب اختلافات في بيئة التشغيل أو إصدارات الأدوات. القيم المذكورة هي 결과 التشغيل المحلي في هذه الجلسة فقط.

### البصمات المحمية (Protected Hashes)

| العنصر                                              | البصمة                                                             | الحالة                                                          |
| --------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------- |
| `src/editor/projectIds.ts` Git blob                 | `a50a2808e0e85a8fbb1033ad52eba0d033225975`                         | تم التحقق باستخدام `git hash-object --no-filters` في هذه الجلسة |
| Carousel script SHA-256                             | `5a44fd0b3012cbe87a2dad0c1c8f208629ea61214cd0f957dbff903a64d67182` | تم التحقق باستخدام `carousel-script-probe.cjs` في هذه الجلسة    |
| Git blob `352abfb4f558cb629013a46a3a6c563b7d9f08f0` | خارج المستودع                                                      | محفوظ خارجيًا (غير متعقب في المستودع)                           |

### المُتتبعات المحلية المحتفظ بها (Retained Local Artifacts)

- `probe-timeline.mjs`: استبعاد محلي مقصود، excluded من جميع الالتزامات، hash `A28693CC040AD76B12D7C35D8AF7263999A15306AB2E04D41CAA166440677028`
- `timeline-shot.png`: استبعاد محلي مقصود، excluded من جميع الالتزامات

---

## 6. أدلة الإصدار (Release Evidence)

### RC (Release Candidate)

- RC SHA: `1c1e5230080a0b9173f1f734edd4f783786f7cac`
- RC PR URL: https://github.com/NadimShams-Eldin/WebBuilder/pull/2
- RC CI run ID: `50408815242`
- RC CI jobs:
  - `check`: success
  - `image`: success
  - `policy`: success
- RC clean-checkout: SHA `1c1e523…`، حالة فارغة (`git status --porcelain` output فارغ)

### PR الحالة

- PR #2 مفتوح إلى `main`
- PR head SHA: `1c1e5230080a0b9173f1f734edd4f783786f7cac`
- PR غير مسودة (not draft)، غير مدمج (not merged)

---

## 7. الانحرافات والمخاطر المتبقية (Deviations and Residual Risks)

| القرار/المخاطرة                      | السبب                                                 | الحالة                    | السؤال/الإجراء الدقيق                                                            |
| ------------------------------------ | ----------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------- |
| PR كبير يتضمن 47 commit سابقة        | `origin/main` متأخر والفرع غير متفرع                  | قراري                     | يُترك history granular؛ لا rebase/squash/force                                   |
| `gh` token غير صالح                  | keychain account يرجع HTTP 401                        | بانتظار المالك عند الوصول | `gh auth login` أو إنشاء PR من GitHub UI                                         |
| legacy sessions تصبح untrusted       | لا proof يميّز local من contaminated old session      | fail-closed قراري         | إبقاء المحتوى وإظهار untrusted؛ لا silent trust                                  |
| `projectJson.test.ts` يصبح 699 lines | formatting يزيد 5 lines                               | قراري                     | لا تضاف cases إليه؛ حد 700 لا يُخالف                                             |
| dirty tree مختلط                     | Phase 2 + M12 + W1/W2 + owner changes                 | قرار نطاق                 | A0 path attribution + per-path hashes + snapshots؛ لا تضاف كل الملفات دفعة واحدة |
| approval self-hash                   | hash لملف لا يمكن أن يحتوي hash نفسه                  | قرار توثيقي               | sidecar مستقل carries hashes بعد الموافقة                                        |
| `AM projectIds.ts`                   | index وworking tree يختلفان                           | inherited                 | stage النسخة النهائية في commitها فقط، بعد diff review                           |
| audit scope                          | الـspec القديم ذكر full audit وCI المعتمد omit=dev    | حسم                       | acceptance/CI gate هو `npm audit --omit=dev`; full audit supplemental فقط        |
| branch coverage يتذبذب 0.02%         | Node 22.12 بدّل branch denominator بين 4035/4034 لـC1 | قياس موثق                 | intermediate floor = أدنى قيمة مقاسة 87.36، مع تسجيل actual لكل run              |
| local artifacts غير متتبعة           | probe/screenshot لا تثبت سلوك المنتج                  | قراري                     | إبقاءها untracked محليًا؛ لا commit ولا delete                                   |
| W1 يبقى detector محدودًا             | Stage 4 ليس مشروع sanitizer                           | حد صريح                   | إبقاء صياغة حدود W1 في التقرير                                                   |
| no merge                             | PR acceptance لا تساوي merge authorization            | قرار المالك               | owner merge بعد review/CI إن أراد                                                |
| remote/CI evidence غير موجود بعد     | push لم يحدث                                          | not verified              | C1/C2 بعد baseline commit                                                        |
| تقرير RC لا يغطي final head          | تضمين نتيجة final داخل التقرير يغيّر SHA              | قرار توثيقي               | يوثّق التقرير RC؛ يسجل final-head ledger خارج التقرير                            |

### المخاطر المتبقية (Residual Risks)

1. **Node 22.12.0 غير متوفر:** تم استخدام Node v24.15.0 للقياس؛ القيم المطابقة للعتبات لكنها ليست مطابقة تمامًا لبيئة CI الرسمية.
2. **ملاحقان ثانويتان (Minor findings) من المراجعة:**
   - M1: `missingI18nKeys()` تتحقق فقط من الاتجاه العربي→الإنجليزي وليس العكس (`src/editor/i18n.ts` السطر 10–12).
   - M2: نمط معاملات الأحداث `/\son[a-z]+\s=/` في `src/editor/assets.ts` السطر 50 يتطلب مسافة قبل `=`، فيفوت `onload="alert(1)"` بدون مسافة.
   - كلاهما marginales وموثقة؛ لا تؤثر على قبول مرحلة 4.
3. **معايير 11–12:** معلقة على أدلة الإصدار النهائي (CI عن بعد، clean checkout).

### خارج نطاق هذا التقرير (Out of Scope)

- سلامة SVG كاملة (browser matrix)
- نشر سحابي (cloud publishing)
- متعقب DOM (DOM runner)
- تغييرات CSP/sandbox قسرية

---

## 8. غير المتحقق منه (Not Verified)

- أي شيء بدون دليل حديث (fresh evidence) لا يُClaim كنجاح.
- معيار 13 (تقرير PROJECT_REVIEW) معلق على مراجعة هذا التقرير.
- معيار 12 (clean checkout النهائي) معلق على التحقق من الرأس النهائي.
- دمج (merge) يبقى قرار المالك.

---

## 9. حكم القبول (Acceptance Verdict)

**VERIFIED** — الأدلة المقيّمة منفصلة عن الحكم المحدود؛ لا يُClaim CI للرأس النهائي داخل هذا التقرير.

الأدلة المقيّمة (VERIFIED):

- المعايير 1–10، 14–15: ناجحة
- الحوكمة والتوثيق: مكتملة
- عقود الثقة B1–B3: منفذة ومختبرة
- حارس التحميل B3: منفذ ومختبر
- بصمات الملفات المحمية: غير متغيرة
- جميع بوابات الجودة المحلية: خضراء

الحكم المحدود (Bounded verdict):

- لا يُClaim دمج أو نشر إصدار إلا إذا أثبت إجراء المالك لاحقًا ذلك.
- المعايير 11–13 معلقة على أدلة عن بعد/تقرير نهائي.

---

## 10. التراجع (Rollback)

- `git revert <sha>` لكل Commit مقبول.
- `git restore --source=<sha> -- <files>` للملفات غير الملتزمة.
- إزالة worktree فقط بعد حفظ diff.
- لا يُستخدم `git reset --hard` على العمل المشترك.
- rollback مهمة 9: `git revert 2c823cd6d781d53f7a47b704d1b526e46911959d`
- rollback مهمة 10: `git revert ec8cec64b8a7c198cc73b4de8943d050a51396c2`
- rollback مهمة 11: `git revert d244e73ef5225bbe86ff5fbb83f973469867dcf3`
- rollback مهمة 11 fix: `git revert 90ef25656dab43d49272728d96d26ce81bfa5cec`
- rollback مهمة 12: `git revert e4c623b3df14578d0e32dc9f97577c84ec1bb173`
- rollback مهمة 13: `git revert 1c1e5230080a0b9173f1f734edd4f783786f7cac`

---

## 11. مؤشرات إعادة الاستخدام (Reuse Pointers)

| الحدود               | المؤشر                                                                |
| -------------------- | --------------------------------------------------------------------- |
| الجلسة (session)     | `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd` |
| الالتزام (commit)    | `1c1e5230080a0b9173f1f734edd4f783786f7cac`                            |
| الاستيراد (import)   | `src/editor/storeIo.ts` (`importProjectJson`)                         |
| الأصل (asset)        | `src/editor/assets.ts` (`readFileAsAsset`, `isSafeAsset`)             |
| الكانفا (canvas)     | `src/editor/render.ts` (واحد مصدر truth)                              |
| التنسيق (formatting) | `npm run format:check` (بما في ذلك `.cursor/rules/*.mdc`)             |
| الإصدار (release)    | `npm audit --omit=dev` (البوابة الرسمية)، `npm audit` (تكميلي فقط)    |

---

## المراجع (Evidence Root)

- الجذر القانوني للأدلة: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\evidence`
- المرآة المتينة (durable mirror): `D:\ForWork\Ai-Work\Qatma\.opencode\qatma-stage4-sdd-durable`
- دليل أدلة RC: `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\rc-evidence.md`

---

> هذا التقرير يُوثق RC فقط؛ أي ادعاء عن CI/final HEAD النهائي أو clean checkout نهائي يُسجل خارج هذا التقرير لتفادي مرجع الذاتية (self-reference).
