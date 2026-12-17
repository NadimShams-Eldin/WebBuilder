# مراجعة مشروع WebBuilder — سجل التحقق النهائي للمرحلة الثالثة

## الحكم التنفيذي

**الحكم التنفيذي:** `مقبول`

عالجت Task 8 ملاحظة محور Standards حول تجاوز W1 عبر SVG بترميز UTF-16 ذي BOM. قبل الإنتاج، ثبت الاختباران المركّزان أن `isSafeAsset()` كان يقبل SVG عدائيًا بترميز UTF-16LE وUTF-16BE، وأن الأصل المعادي كان ينجو من الاستيراد. بعد الإصلاح، تُرفض الصيغتان عبر عقدة الاستيراد والتصدير، ونجحت المصفوفة الكاملة بتاريخ **2026-12-14**: **550/550** اختبار وحدة، وتغطية **97.24% lines / 85.13% branches / 94.73% functions**، وlint بلا تحذير جديد مع **6 تحذيرات موروثة**، وبوابات typecheck/build/CSP/audit خضراء، و**4/4** اختبارات E2E مركزة للخط الزمني، و**121/121** اختبار E2E، وPrettier الخاص بملفات Stage 3 أخضر، والفحص العام متوقّع الفشل على الاستثناءات الثلاثة خارج النطاق فقط، و**6/6** hashes مطابقة، والمسافات سليمة.

أعادت المراجعة النطاقية لـFix round 1 على Standards حكم **ACCEPT WITH MINOR FINDINGS** بلا أي finding يحجب القبول، وعلى Spec حكم **ACCEPT** بلا findings. هذا قبول للنطاق المحدد في Stage 3: لم تُوسَّع حدود W1 إلى منقّي SVG شامل، ولم يتغيّر نطاق W2 أو M12، وبقيت القيود المذكورة أدناه ظاهرة.

## حالة المستودع

- **مسار المشروع:** `D:\ForWork\Ai-Work\Qatma\WebBuilder`.
- **الفرع:** `feat/a11y-editor-chrome-2026-12-12`.
- **HEAD:** `e52ad79`.
- **قيد التسليم:** التسليم محلي فقط. لم تُنفّذ أي عملية stage أو commit أو push أو merge أو rebase أو clean أو install أو تغيير تبعيات ضمن Task 8.
- **اللقطة الطازجة بتاريخ 2026-12-14:** `total=76`؛ `M=58`؛ `AM=1`؛ `??=17`، وفق `git status --short --untracked-files=all`.
- **حالة `AM` الموروثة:** بقي `AM src/editor/projectIds.ts` كما هو؛ لم تغيّر Task 8 فهرسها أو worktree الخاص بها. لذلك لا يوصف التسليم بأنه «بلا ملفات staged».

**المسارات غير المتتبعة الصريحة (17):**

```text
docs/PROJECT_REVIEW-2026-12-12.md
docs/research/2026-12-12-svg-execution-context.md
docs/superpowers/plans/2026-12-12-phase-2-performance-ux.md
docs/superpowers/plans/2026-12-12-stage-3-trust-safety-a11y-closure.md
docs/superpowers/plans/2026-12-12-wave-a-preview-recovery.md
docs/superpowers/specs/2026-12-12-phase-2-performance-ux-design.md
docs/superpowers/specs/2026-12-12-stage-3-trust-safety-a11y-closure-design.md
docs/superpowers/specs/2026-12-12-wave-a-preview-recovery-design.md
e2e/timeline.spec.ts
probe-timeline.mjs
scripts/benchmark-canvas-documents.mjs
src/components/canvasFrameRole.ts
src/components/useCanvasMessages.test.ts
src/editor/canvasScripts.ts
src/editor/projectIds.test.ts
src/editor/renderPageVariants.test.ts
timeline-shot.png
```

## ملاحظة Standards وجذر W1

**العقد المقصود:** يرفض الاستيراد والتصدير SVG element محلي اسمه `script`، مع أو بلا namespace prefix، عبر ترميز UTF-8 أو ترميز UTF-16 ذي BOM.

**السلوك المرصود قبل الإصلاح:** `isSafeAsset()` في `src/editor/assets.ts` كان يفكّ بايتات SVG دائمًا بوصفها UTF-8. لذلك أضافت بايتات UTF-16LE ذات BOM أصفار NUL بين محارف XML، فلم يطابق detector نص `<svg:script>`، بينما وجد Chromium في سياق SVG مستقل عنصر `script` ونفّذه.

**إعادة إنتاج المتحكّم قبل الإصلاح:**

- `repro-w1-utf16.mjs` أعاد: `{"safe":true,"regexMatch":false,...,"bom":"fffe","bytes":168}`.
- `repro-w1-utf16-browser.mjs` أعاد: `{"scriptElement":true,"executed":"yes"}`.

**الجذر:** كان اختيار ترميز فكّ البايتات مثبّتًا على UTF-8، بينما عقد W1 يفحص النص بعد فكّ الترميز. لذلك رأى الفحص جافاسكربت XML سليمًا لكنه لم يرَ جافاسكربت UTF-16 BOM.

**إعادة إنتاج المتحكّم بعد الإصلاح:**

- `repro-w1-utf16.mjs` أعاد: `{"safe":false,"regexMatch":false,...,"bom":"fffe","bytes":168}`.
- `repro-w1-utf16-browser.mjs` بقي: `{"scriptElement":true,"executed":"yes"}`، لأن المتصفح ينفّذ SVG مستقلًا؛ إصلاح W1 يمنع الأصل من عبور بوابة الاستيراد/التصدير ولا يدّعي sanitize للمتصفح.

## خريطة الأثر

- **مدخل الاستيراد:** `sanitizeProject()` → `sanitizeAsset()` → `isSafeAsset()` في `src/editor/projectJson.ts:327-340` و`src/editor/assets.ts:36-51`. الأصل UTF-16 المعادي كان يبقى في `project.assets`.
- **مدخل التصدير:** `buildSite()` → `collectSiteAssets()` → `isSafeAsset()` في `src/export/site.ts:61-76,100-121`. الأصل المعادي كان ينتج ملف `assets/...` ومرجعًا إليه في HTML.
- **السطح العام:** بقيت `isSafeAsset()` و`decodeDataUrl()` وواجهات الاستيراد/التصدير كما هي. لم تُضف API جديدة.
- **الضوابط التي بقيت:** regex للـlocal name، وحارس `on...=` event handler، وقائمة MIME المسموحة، وحدود الحجم.
- **خارج النطاق:** `readFileAsAsset()` لا يستدعي `isSafeAsset()` ولم يتغيّر.

## TDD — RED ثم GREEN

### الاختبارات المضافة قبل الإنتاج

- `src/editor/assets.test.ts:151-160`: اختباران يبنيان base64 SVG مع BOM، أحدهما UTF-16LE والآخر UTF-16BE، ويحتويان `<svg:script>` ثم يطلبان رفضًا من `isSafeAsset()`.
- `src/export/site.test.ts:134-242`: الاختبار الحالي للاستيراد/التصدير اتّسع لينضم إليه أصل UTF-16LE hostile. يثبت أن `a6` لا يبقى في `sanitizeProject()`، ولا ينتج `assets/evil-utf16-le.svg`، ولا يظهر `assets/...` في HTML الناتج.

### RED — على الإنتاج غير المتغير

**الأمر:**

```text
node --experimental-strip-types --test src/editor/assets.test.ts src/export/site.test.ts
```

**النتيجة الحاسمة:** exit code `1`؛ `tests 19`؛ `suites 7`؛ `pass 16`؛ `fail 3`.

- UTF-16LE: `AssertionError [ERR_ASSERTION]`؛ `true !== false`؛ actual `true`، expected `false`.
- UTF-16BE: `AssertionError [ERR_ASSERTION]`؛ `true !== false`؛ actual `true`، expected `false`.
- حدّ الاستيراد/التصدير: actual `[ 'a3', 'a4', 'a6' ]`، expected `[ 'a3', 'a4' ]`.

هذا RED هو الدليل المباشر على أن الكود غير المتغير كان يقبل hostile SVG بدل أن يرفضه.

### قرار الإنتاج الأدنى

في `src/editor/assets.ts:41-48` وحده، صار فكّ البايتات يختار:

- `FF FE` → `utf-16le`.
- `FE FF` → `utf-16be`.
- غير ذلك → `utf-8`، وهو السلوك السابق.

بقي regex local-name كما هو في `src/editor/assets.ts:33-34,49`، وبقي حارس event handler كما هو في `src/editor/assets.ts:50`. لم تُضف dependency أو DOM/XML parser أو sanitizer كامل أو تغيير MIME أو حجم أو public API. اختبار fixture السليم بقي يقبل SVG benign و`scripture` و`script-widget`.

### GREEN — بعد الإصلاح

**الأمر نفسه:**

```text
node --experimental-strip-types --test src/editor/assets.test.ts src/export/site.test.ts
```

**النتيجة الحاسمة:** exit code `0`؛ `tests 19`؛ `suites 7`؛ `pass 19`؛ `fail 0`؛ `cancelled 0`؛ `skipped 0`؛ `todo 0`.

## حكم M12

لم يُقسّم اختبار M12. التصميم المعتمد وTask 4 يشترطان رحلة E2E واحدة تصل إلى lane عبر `Tab` الحقيقي ثم تختاره بـ`Enter`، ويشترطان **4/4** اختبارات مركزة.

تغيّر عنوان الاختبار فقط في `e2e/timeline.spec.ts:80` إلى:

```text
the track lane is reached with Tab and selects its track with Enter
```

لم تتغيّر assertions، ولم تُعدّل `src/components/TimelineTracks.tsx`، ولم يتغيّر عدد اختبارات E2E المركزة؛ الجاهز هو **4/4**.

## رائحة fixture المؤجّلة

fixture المسمّى `evil-ns.svg` ما زال مكررًا داخل `src/export/site.test.ts`. هذه رائحة في بنية الاختبار، لا عيب في الصحة: الاختبار يثبت حدود W1 في الاستيراد والتصدير. لم يُعَد refactor في Task 8، ولم تُعمَّم التغييرات خارج نطاق UTF-16 fixture المطلوب. قرار المراجع النهائي: **DEFERRED — غير حاجب للقبول**.

## نطاق Stage 3

الاختيار المعتمد هو **«إغلاق + W1/W2»**: إغلاق W1 وW2 وM12، ثم مطابقة التقرير والحوكمة، من دون توسيع W1 إلى منقّي SVG شامل أو توسيع W2 إلى جميع مسارات الثقة.

| المحور  | النطاق المثبت في هذه الجولة                                                                                   | الدليل المرجعي                                                                                       | الحالة                                |
| ------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------- |
| W1      | رفض عنصر SVG الذي محلي اسمه `script` في استيراد المشروع والتصدير، عبر UTF-8 وUTF-16LE/BE ذات BOM              | `src/editor/assets.ts:33-50`، `src/editor/assets.test.ts:122-162`، `src/export/site.test.ts:134-243` | **VERIFIED** — للعقد المحدد           |
| W2      | جعل `importProjectJson()` يضع `projectTrusted:false` في patch الاستيراد نفسها، ثم يحفظ أول session غير موثوقة | `src/editor/storeIo.ts:20-36`، `src/editor/store.ts:168-186`، `src/editor/store.test.ts:215-248`     | **VERIFIED** — لمسار الاستيراد فقط    |
| M12     | إثبات مسار محدد: زر المسار ← `Tab` ← lane ← `Enter`                                                           | `e2e/timeline.spec.ts:80-95`، `src/components/TimelineTracks.tsx:23-48`                              | **VERIFIED** — للـflow المحدد         |
| التقرير | سجل الأدلة النهائي لنتائج Stage 3، مع حكم المراجع المستقل ومعالجة شروطه وFix round 1 ونتيجة Task 8            | `docs/PROJECT_REVIEW-2026-12-12.md`                                                                  | **VERIFIED** — الحكم التنفيذي `مقبول` |
| الحوكمة | مطابقة بيانات المهام والقواعد مع القياس، مع تصحيح صياغتي lint وCarousel ومعالجة نتائج مراجعة Task 8           | `tasks/README.md:77`، `tasks/BACKLOG.md:250`، وسجل Task 8 خارج المستودع                              | **VERIFIED** — لا finding حاجب        |

**العمل المؤجّل أو خارج النطاق:** منقّي SVG/XML شامل؛ تغطية هجومية لـCSS وURLs و`foreignObject` والحِمل الخارجية؛ مصفوفة تنفيذ SVG من متصفح إلى متصفح؛ مسار الرفع المحلي؛ تنظيف الجلسات القديمة المتسخة؛ توحيد ترتيب الثقة في `setProject()` و`loadDemo()`؛ DOM test runner جديد؛ إعادة فتح CSP أو sandbox؛ ترقية التبعيات؛ remote CI وproduction image وclean checkout؛ وتنظيف استثناءات Prettier العامة خارج Stage 3. لم تُجرى أي من هذه التوسعات.

## نتائج M9–M12 وW1/W2

كل حالة أدناه مشتقة من دليل موجود في الملف أو commit أو المخرج الحاسم في `سجل التحقق النهائي الطازج`. لا يرقّي هذا الجدول حكم التنفيذ العام إلى قبول مستقل.

| Finding | النطاق الدقيق                                                                                         | الدليل                                                                                                                                                                  | المخرج الحاسم                                                                                                 | الحالة                             |
| ------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| M9      | الخيار النشط في palette قابل للوصول بواسطة `aria-activedescendant` ومعرّف الخيار موجود                | commit `7c36900`؛ `src/components/paletteIds.ts:1-6`؛ `src/components/CommandPalette.tsx:59-73`؛ `src/components/PaletteResults.tsx:31-39`؛ `e2e/palette.spec.ts:36-58` | اختبارات الوحدة ضمن `npm test`: `tests 550` / `pass 550` / `fail 0`؛ E2E ضمن `npm run test:e2e`: `121 passed` | **VERIFIED**                       |
| M10     | تركيز النافذة يدخل ويبقى ويعاد إلى العنصر الفاتح                                                      | commit `81980d4`؛ `src/components/dialogFocus.ts:4-14`؛ `src/components/useDialogFocus.ts:17-53`؛ `e2e/dialogFocus.spec.ts:36-63`                                       | `npm test`: `tests 550` / `pass 550` / `fail 0`؛ `npm run test:e2e`: `121 passed`                             | **VERIFIED**                       |
| M11     | اختبارات تباين حالات الواجهة الحالية تمرّ ضمن Chromium؛ لا يشمل ذلك خارج المتصفحات                    | commit `e52ad79`؛ `src/editor/contrast.ts:6-52`؛ `src/components/chromeContrast.test.ts:63-72`؛ `e2e/contrast.spec.ts:137-168`                                          | `npm test`: `tests 550` / `pass 550` / `fail 0`؛ `npm run test:e2e`: `121 passed`                             | **VERIFIED**                       |
| M12     | المسار المحدد من زر المسار إلى lane بالضغط على `Tab` ثم التحديد بـ`Enter`                             | diff محلي بلا commit؛ `src/components/TimelineTracks.tsx:23-48`؛ `e2e/timeline.spec.ts:80-95`                                                                           | `npm test`: `tests 550` / `pass 550` / `fail 0`؛ `npm run test:e2e`: `121 passed`                             | **VERIFIED** — للـflow المذكور فقط |
| W1      | استيراد وتصدير الأصول يرفضان SVG ذا local name=`script`، ويفصلانه عن أسماء غير معادية تبدأ بالنص نفسه | diff محلي بلا commit؛ `src/editor/assets.ts:33-50`؛ `src/editor/assets.test.ts:122-162`؛ `src/export/site.test.ts:134-243`                                              | `npm test`: `tests 550` / `pass 550` / `fail 0`؛ الاختبارات المركزة: `19 passed`                              | **VERIFIED** — للعقد المحدود فقط   |
| W2      | الاستيراد عبر `importProjectJson()` يضع قيمة الثقة false في runtime وأول كتابة persistence معًا       | diff محلي بلا commit؛ `src/editor/storeIo.ts:27-35`؛ `src/editor/store.ts:168-186,223-226`؛ `src/editor/store.test.ts:215-248`                                          | `npm test`: `tests 550` / `pass 550` / `fail 0`                                                               | **VERIFIED** — لمسار الاستيراد فقط |

خوارزمية `npm test` في `package.json:10` تشمل `src/components/*.test.ts`، وخوارزمية Playwright في `package.json:15` و`playwright.config.ts:4-15` تشغّل ملفات `e2e/` على Chromium. لذلك المخرجان الكاملان الطازجان يفسّران نجاح ملفات M9–M11 وM12 ضمن المصفوفة، ولا يضيفان ادعاءً خارج الاختبارات المكتوبة.

## مطابقة الحوكمة

### خريطة المهام

| ID  | الحالة الوصفية | دليل التنفيذ                                                                                                                                       | سجل التحقق النهائي                  | حالة المراجعة                      |
| --- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------- |
| A1  | `[x]`          | commits `0edcc32`, `6f7f55a`                                                                                                                       | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| A2  | `[x]`          | commits `2fbbd30`, `7af7e52`                                                                                                                       | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| A3  | `[x]`          | commit `70c4792`                                                                                                                                   | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| B1  | `[x]`          | commit `d826256`                                                                                                                                   | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| B2  | `[x]`          | commit `c8e1c81`                                                                                                                                   | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| B3  | `[x]`          | commit `12ae03e`                                                                                                                                   | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| B4  | `[x]`          | commits `9c53f9a`, `45506b3`, `cff04f8`                                                                                                            | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| C1  | `[x]`          | commits `46ffbc1`, `34fcd68`, `7d633c6`                                                                                                            | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| C2  | `[x]`          | commits `18717ca`, `281acff`, `bb253be`                                                                                                            | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| C3  | `[x]`          | commits `842c696`, `9ff2061`                                                                                                                       | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| C4  | `[x]`          | commit `51420b0`                                                                                                                                   | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| D1  | `[x]`          | commit `94c85f2`                                                                                                                                   | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| D2  | `[x]`          | commits `334d173`, `b2247e2`                                                                                                                       | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| D3  | `[x]`          | commits `4002ca5`, `96c9b76`                                                                                                                       | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| M9  | `[x]`          | commit `7c36900`                                                                                                                                   | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| M10 | `[x]`          | commit `81980d4`                                                                                                                                   | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| M11 | `[x]`          | commit `e52ad79`                                                                                                                                   | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED**                       |
| M12 | `[x]`          | diff محلي بلا Stage 3 commit: `e2e/timeline.spec.ts`, `src/components/TimelineTracks.tsx`, `src/editor/timeline.test.ts`, `src/editor/timeline.ts` | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED** — للـflow المحدد      |
| W1  | `[x]`          | diff محلي بلا Stage 3 commit: `src/editor/assets.ts`, `src/editor/assets.test.ts`, `src/export/site.test.ts`                                       | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED** — للعقد المحدد        |
| W2  | `[x]`          | diff محلي بلا Stage 3 commit: `src/editor/storeIo.ts`, `src/editor/store.test.ts`                                                                  | `docs/PROJECT_REVIEW-2026-12-12.md` | **VERIFIED** — لمسار الاستيراد فقط |

كل صف من A1 إلى D3 يعرض metadata الحالة `[x]` ودليل commits في ملف المهمة نفسه (`tasks/A1-secure-untrusted-rendering.md:6-7` وما يماثله)، وقد تحقق Task 6 من وجود هذه commits بالسجل الداخلي. صفوف M9–M12 وW1/W2 تطابق `tasks/BACKLOG.md:98-107`.

### حكم المراجع المستقل ومعالجة الشروط

**الحكم الشرطي كما ورد من المراجع المستقل:**

> «قبول مشروط بإصلاحات الحوكمة: لا توجد عيوب حرجة في W1/W2/M12 أو في القيم المحمية الست ضمن النطاق المحدد؛ ولا يُثبت القبول النهائي قبل تصحيح صياغتي lint وCarousel، وتحديث سجل `git diff --stat` وحالة مهام ledger، ثم اجتياز أوامر القبول النهائية.»

**معالجة الشروط الأربعة:**

| الشرط                                                                      | الدليل بعد التصحيح                                                                                                     | الحالة                   |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| تمييز `tasks/README.md:77` بين صفر تحذيرات جديدة والتحذيرات الستة الموروثة | النص يذكر **صفر تحذير جديد** مع **ستة تحذيرات موروثة**، ويطابق `npm run lint` exit 0                                   | **VERIFIED** — ADDRESSED |
| تسجيل اكتمال Carousel في `tasks/BACKLOG.md:250`                            | السجل يذكر commit `03a8e58`، والتطبيق الحالي `src/editor/nodeDefaults.ts:177`، واختبارات `e2e/carousel.spec.ts:86-283` | **VERIFIED** — ADDRESSED |
| تحديث `git diff --stat` في هذا التقرير                                     | القياس الطازج الحالي هو `59 files changed, 1176 insertions(+), 670 deletions(-)` بعد Task 8                            | **VERIFIED** — ADDRESSED |
| إزالة أسطر `Task 3–7 pending` المتعارضة من سجل ledger الخارجي              | سجل المتحكّم الخارجية لم يَعُد يصف Tasks 3–7 بأنها pending                                                             | **VERIFIED** — ADDRESSED |

المراجعة النطاقية للمصحّحات نفسها جاءت نظيفةً: جميع الملاحظات عولجت، ولم يظهر عطب **Critical** أو **Important** جديد.

### مراجعة Task 8 ومعالجتها

- **Standards-axis — المراجعة الأولية:** رأت مخالفتين Minor في نطاق Task 8: غياب تعليق يشرح لماذا يختار detector ترميز UTF‑16 BOM، واستخدام اسمين noun-style لمساعدَي الاختبار. أُضيف التعليل الأمني، وأُعيدت الأسماء إلى `createUtf16SvgDataUrl` و`createUtf16LeSvgDataUrl`. رأت رائحة duplicated fixture غير حاجبة للقبول.
- **Spec-axis — المراجعة الأولية:** رأت Finding Important لأن إعادة كتابة التقرير حذفت أدلة M9–M11 والحوكمة وتمييز سياق SVG. استُعيدت هذه الأقسام مع تحديث الأرقام والأرقام السطرية إلى قياس Task 8.
- **Standards-axis — إعادة المراجعة:** حكمت **ACCEPT WITH MINOR FINDINGS**؛ كلا المخالفتين **ADDRESSED**، ولم يظهر Critical أو Important أو Minor جديد. بقيت duplicated fixture ورقمان توثيقيان خارج النطاق مؤجلين وغير حاجبين.
- **Spec-axis — إعادة المراجعة:** حكمت **ACCEPT**؛ Finding استعادة الأدلة **RESOLVED**، ولم يظهر أي finding جديد أو كسر في النطاق.
- **قيود مؤجّلة لا تحجب القبول:** duplicated fixture؛ ورقم «current» branches في `AGENTS.md:46` ما زال `85.11%` بينما القياس النهائي `85.13%` (زيادة لا regression) ويجدر بمزامنة الحوكمة في جولة governance لاحقة خارج نطاق Task 8؛ وتقرير التنفيذ الخارجي `task-8-report.md` لقطة وسيطة قبل Fix round 1، بينما المرجع الحاسم هو سجل القبول الطازج في هذا التقرير.
- **الحالة:** المعالجة محلية ومحدودة في المسارات الخمسة المسموحة، وأعادت المراجعتان النطاقيتان التأكيد بلا finding حاجب؛ الحكم التنفيذي مقبول للنطاق المحدد.

## سجل التحقق النهائي الطازج

هذه النتائج بتاريخ **2026-12-14** من Task 8. لا تُستعمل علامة `VERIFIED` إلا عندما توافق النتيجة المرصودة النتيجة المتوقعة. قيمة Prettier العامة exit 1 متوقّعة ومحدّدة مسبقًا على ثلاثة استثناءات فقط.

| الأمر                                                                                      | رمز الخروج | المخرج الحاسم                                                                                                                                       | الحالة                                             |
| ------------------------------------------------------------------------------------------ | ---------: | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `node --experimental-strip-types --test src/editor/assets.test.ts src/export/site.test.ts` |          0 | `tests 19`؛ `pass 19`؛ `fail 0`                                                                                                                     | **VERIFIED** — نجاح مركّز                          |
| `npx playwright test e2e/timeline.spec.ts`                                                 |          0 | `Running 4 tests using 1 worker`؛ `4 passed (9.7s)`                                                                                                 | **VERIFIED**                                       |
| `node --experimental-strip-types --test src/editor/timeline.test.ts`                       |          0 | `tests 11`؛ `suites 5`؛ `pass 11`؛ `fail 0`                                                                                                         | **VERIFIED**                                       |
| `npm test`                                                                                 |          0 | `tests 550`؛ `suites 158`؛ `pass 550`؛ `fail 0`؛ `cancelled 0`؛ `skipped 0`؛ `todo 0`                                                               | **VERIFIED**                                       |
| `npm run test:coverage`                                                                    |          0 | `tests 550`؛ `pass 550`؛ `fail 0`؛ `all files &#124; 97.24 &#124; 85.13 &#124; 94.73`                                                               | **VERIFIED**                                       |
| `npm run lint`                                                                             |          0 | ستة تحذيرات فقط، مفصّلة أدناه                                                                                                                       | **VERIFIED** — لا تحذير جديد                       |
| `npx tsc -b`                                                                               |          0 | `npm notice run tsc -b`؛ لم تُطلق diagnostics                                                                                                       | **VERIFIED**                                       |
| `npm run build`                                                                            |          0 | `vite v8.4.1`؛ `✓ 176 modules transformed.`؛ `✓ built in 748ms`                                                                                     | **VERIFIED**                                       |
| `npm run csp:check`                                                                        |          0 | `csp hashes are up to date`                                                                                                                         | **VERIFIED**                                       |
| `npm audit`                                                                                |          0 | `found 0 vulnerabilities`                                                                                                                           | **VERIFIED**                                       |
| `npm run test:e2e`                                                                         |          0 | `Running 121 tests using 1 worker`؛ `121 passed (3.9m)`                                                                                             | **VERIFIED**                                       |
| Stage 3 Prettier check (الأمر الكامل أدناه)                                                |          0 | `Checking formatting...`؛ `All matched files use Prettier code style!`                                                                              | **VERIFIED**                                       |
| `npx prettier --check --parser markdown .cursor/rules/project-conventions.mdc`             |          0 | `Checking formatting...`؛ `All matched files use Prettier code style!`                                                                              | **VERIFIED**                                       |
| `npx prettier --check .`                                                                   |          1 | `[warn] e2e/canvasMeasurement.spec.ts`؛ `[warn] e2e/typing.spec.ts`؛ `[warn] src/editor/projectJson.test.ts`؛ `Code style issues found in 3 files.` | **VERIFIED** — الاستثناءات الثلاثة المتوقعة فقط    |
| `git diff --check`                                                                         |          0 | لا مخرجات                                                                                                                                           | **VERIFIED**                                       |
| `git diff --stat`                                                                          |          0 | `59 files changed, 1176 insertions(+), 670 deletions(-)`                                                                                            | **VERIFIED** — tracked diff الكامل، لا Task 8 وحده |
| `git status --short --untracked-files=all`                                                 |          0 | `total=76`؛ `M=58`؛ `AM=1`؛ `??=17`                                                                                                                 | **VERIFIED** — حافظت `AM src/editor/projectIds.ts` |
| `git branch --show-current`                                                                |          0 | `feat/a11y-editor-chrome-2026-12-12`                                                                                                                | **VERIFIED**                                       |
| `git rev-parse --short HEAD`                                                               |          0 | `e52ad79`                                                                                                                                           | **VERIFIED**                                       |

**أمر Stage 3 Prettier الكامل:**

```text
npx prettier --check --ignore-unknown src/editor/assets.ts src/editor/assets.test.ts src/export/site.test.ts src/editor/storeIo.ts src/editor/store.test.ts src/components/TimelineTracks.tsx e2e/timeline.spec.ts docs/superpowers/specs/2026-12-12-stage-3-trust-safety-a11y-closure-design.md docs/research/2026-12-12-svg-execution-context.md docs/superpowers/plans/2026-12-12-stage-3-trust-safety-a11y-closure.md docs/PROJECT_REVIEW-2026-12-12.md tasks/BACKLOG.md tasks/README.md tasks/A1-secure-untrusted-rendering.md tasks/A2-autosave-quota-safety.md tasks/A3-upgrade-vite-audit.md tasks/B1-strict-test-types.md tasks/B2-node-coverage-gate.md tasks/B3-share-payload-limit.md tasks/B4-security-headers-csp.md tasks/C1-e2e-smoke-tests.md tasks/C2-lazy-site-viewer.md tasks/C3-exported-page-lang.md tasks/C4-refresh-project-docs.md tasks/D1-prettier-normalization.md tasks/D2-schema-version-release.md tasks/D3-error-boundary.md docs/SETUP.md .ai/rules/code-style.md .ai/rules/testing.md .ai/rules/quality.md .ai/rules/security.md AGENTS.md .github/instructions/tests.instructions.md
```

## القيم الست المحمية

| القيمة                                | SHA256 الطازج                                                      | النتيجة              |
| ------------------------------------- | ------------------------------------------------------------------ | -------------------- |
| `src/editor/render.ts`                | `3C458075304650933FE3D8542869411F3967DDFBD3411A73805EAB2BC8877C54` | **VERIFIED** — مطابق |
| `src/components/useCanvasMessages.ts` | `90AE5B85EA40308C6D09E4C420820BB84C036BD380CA160D0AC01E1DEB3C41EA` | **VERIFIED** — مطابق |
| `src/components/canvasFrameRole.ts`   | `20C45FA552D05528D283585A58823605B81AE0DF425E2B8A19198DE752C0EAE2` | **VERIFIED** — مطابق |
| `src/editor/canvasScripts.ts`         | `837C8024352D941323DD51C8A1ABBDB0510F538C2BD0FFBC2A995910A1E148E6` | **VERIFIED** — مطابق |
| `EDITOR_SCRIPT`                       | `36023bb6ff36cf2b0f1059c2940e831894f65a659cab723ac7e0e3138171c940` | **VERIFIED** — مطابق |
| `PREVIEW_SCRIPT`                      | `23567c874fe0d91ac5f11e6a7562ec3209058662dcdcf43f35b262b4bb9c04e4` | **VERIFIED** — مطابق |

نتيجة القيم الست: **6/6 مطابقة**؛ لم تُحظر حالة hash جديدة.

## التحذيرات والاستثناءات

**التحذيرات الستة في lint، وهي الظاهرة في `npm run lint` بتاريخ 2026-12-14:**

```text
src/editor/blockInteractions.ts:257:10: warning eslint(no-useless-escape): Unnecessary escape character 'd' help: Replace `\d` with `d`.
src/editor/blockInteractions.ts:257:14: warning eslint(no-useless-escape): Unnecessary escape character 's' help: Replace `\s` with `s`.
src/editor/blockInteractions.ts:257:17: warning eslint(no-useless-escape): Unnecessary escape character 'S' help: Replace `\S` with `S`.
src/editor/blockInteractions.ts:257:20: warning eslint(no-useless-escape): Unnecessary escape character 's' help: Replace `\s` with `s`.
src/editor/blockInteractions.ts:257:24: warning eslint(no-useless-escape): Unnecessary escape character 'd' help: Replace `\d` with `d`.
src/components/DesignPanelSections.tsx:206:17: warning react(only-export-components): Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
```

`npm run lint` خرج بالرمز 0 ولم يظهر تحذير جديد. التحذيرات الستة موروثة ولم تُصلح في Task 8.

**استثناءات Prettier العامة الثلاثة، وليست إخفاقات Task 8:**

```text
e2e/canvasMeasurement.spec.ts
e2e/typing.spec.ts
src/editor/projectJson.test.ts
```

الفحص العام خرج بالرمز 1 وحده على هذه الملفات. لم تُنسّق ولم تُعدّل لأنها خارج نطاق Task 8.

## حدود W1 الأمنية

- **VERIFIED — نطاق W1 المضاف:** detector في `src/editor/assets.ts:33-50` يرفض start tag محلي اسمه `script` مع prefix اختياري، ويفحص UTF-8 وUTF-16LE BOM وUTF-16BE BOM؛ ويقبل `scripture` و`script-widget` لأن الحد يطابق بداية وسم XML لا أي string يبدأ بـ`script`. الاختبارات في `src/editor/assets.test.ts:122-162` و`src/export/site.test.ts:134-243` تثبت هذه الحدود عبر detector والاستيراد والتصدير.
- **VERIFIED — تمييز السياق:** بحث المرحلة في `docs/research/2026-12-12-svg-execution-context.md:13-21,68-95` يبيّن أن SVG المستخدم كصورة في `<img>` يختلف عن SVG مستقل أو مضمّن كـdocument؛ ملف SVG المصدَّر له عنوان مستقل قد يُفتح في سياق document. هذا تمييز سياق موثّق بالمصادر، وليس إثباتًا للسلوك في كل متصفح.
- **NOT VERIFIED — سلامة SVG شاملة:** لم يثبت أن detector يرصد كل HTMLAttributes وCSS وURLs و`foreignObject` وpayload tricks؛ comment الإنتاج نفسه في `src/editor/assets.ts:33` يصفه بأنه ليس منقّي SVG كاملًا.
- **NOT VERIFIED — رفع SVG المحلي:** `readFileAsAsset()` في `src/editor/assets.ts:252-276` يفحص النوع والحجم ثم يعيد data URL، ولا يستدعي `isSafeAsset()`. هذا المسار خارج guard ولا يدّعي التقرير أنه محمي به.
- **NOT VERIFIED — مصفوفة المتصفحات:** لا توجد نتائج browser-by-browser تثبت سياق التنفيذ أو سلوك الحِمل في كل متصفح؛ نتيجة Chromium في إعادة الإنتاج لا تعمّم على بقية المتصفحات.
- **DEFERRED — fixture مكرر:** `evil-ns.svg` المكرر في `src/export/site.test.ts` قرار مراجعة مؤجّل، لا عيب W1 ولا حاجب للقبول.

## عقد W2 الذرّي

ترتيب التنفيذ في `src/editor/store.ts:168-186` هو: يطبّق `commit()` patch كاملًا عبر `set(...)` أولًا، ثم يستدعي `persistProject(...)`. ودالة persistence في `src/editor/store.ts:223-226` تقرأ `get().projectTrusted` بعد تطبيق patch. لذلك وضع `projectTrusted:false` داخل patch الاستيراد في `src/editor/storeIo.ts:27-34` يجعل runtime وأول write متسقين.

- **VERIFIED — الدليل الحاسم:** الاختبار في `src/editor/store.test.ts:215-238` يثبت مباشرة أن `store().projectTrusted === false` وأن أول JSON محفوظ تحت `PROJECT_STORAGE_KEY` يحمل `trusted:false`. اختبار الفشل في `src/editor/store.test.ts:244-249` يثبت أن import غير الصالح لا يغيّر المشروع ولا علم الثقة.
- **VERIFIED — المخرج:** `npm test` في السجل الطازج أعاد `tests 550` / `pass 550` / `fail 0`.
- **NOT VERIFIED — توسّع W2:** لا يغطي `setProject()` ولا `loadDemo()`؛ فالكود في `src/editor/storeProject.ts:71-93` لهما مسار منفصل لم يغيّره Stage 3.
- **NOT VERIFIED — تدفّق W2 داخل متصفح:** الاختبار الذي يثبت أول كتابة سبقي هو اختبار Node باستخدام تخزين وهمي؛ لم يُثبت مسار import/persist كامل داخل متصفح.
- **NOT VERIFIED — الجلسات القديمة:** لا توجد migration أو cleanup لجلسة `localStorage` قديمة تحمل `trusted:true`.

## دليل M12

- **VERIFIED — عقد DOM:** `TrackLane` في `src/components/TimelineTracks.tsx:23-48` يعلن `role="button"` و`tabIndex={0}` ويسمع `Enter` وSpace.
- **VERIFIED — عبور Tab الحقيقي:** `e2e/timeline.spec.ts:80-95` يركّز زر القائمة المسمى `عنوان`، ثم يضغط `Tab`، ثم يؤكد `lane`-focused، ثم يضغط `Enter` ويؤكد `aria-pressed="true"`. لا يستدعي المسار `lane.focus()` مباشرة.
- **VERIFIED — حدود نموذج لوحة المفاتيح:** `src/editor/timeline.test.ts:111-148` يثبت دوال حركة keyframe ويطرح `Tab` من خريطة المفاتيح؛ وهو دليل على منطق المفاتيح، وليس بديلًا عن إثبات traversal في المتصفح.
- **VERIFIED — المصفوفة الحاسمة:** `npm test` أعاد `tests 550` / `pass 550` / `fail 0`، و`npm run test:e2e` أعاد `121 passed`.
- **NOT VERIFIED — شمول إتاحة الخط الزمني:** الدليل يثبت flow المحدد فقط. لا يثبت كامل ترتيب Tab داخل التطبيق، ولا reachability لكل lane، ولا مراجعة يدوية لسلوك Focus-visible في متصفحات متعددة.

## القيود والمخاطر المتبقية

| القيد أو المخاطرة                           | الدليل والحالة                                                                                                              | الأثر                                                     |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| جلسات `localStorage` قديمة متسخة            | **NOT VERIFIED** — لا migration ولا cleanup؛ `src/editor/persist.ts:25-40` يقرأ قيمة `trusted` الموجودة ولا يصلح قيمة قديمة | لا يجوز افتراض أن session قديمة أصبحت غير موثوقة          |
| ترتيب `setProject()` و`loadDemo()`          | **NOT VERIFIED** — `src/editor/storeProject.ts:71-93` خارج عقد W2                                                           | لا تُعمّم ذرّية W2 على هذين المسارين                      |
| رفع SVG المحلي                              | **NOT VERIFIED** — `src/editor/assets.ts:252-276` لا يستدعي `isSafeAsset()`                                                 | المسار المحلي خارج guard                                  |
| مصفوفة SVG بين المتصفحات                    | **NOT VERIFIED** — بحث موثّق في `docs/research/2026-12-12-svg-execution-context.md:99-106`، بلا browser matrix              | نتيجة Chromium وحدها لا تعمّم على كل متصفح                |
| منقّي SVG شامل                              | **NOT VERIFIED** — العقد يغطي local name=`script` فقط عبر الترميزات المدعومة                                                | لا يشمل CSS أو URLs أو `foreignObject` أو payload tricks  |
| تحذيرات lint                                | **VERIFIED** — **6 تحذيرات موروثة** فقط في السجل الطازج                                                                     | صفر تحذير جديد، لا صفر تحذير مطلق                         |
| استثناءات Prettier العامة                   | **VERIFIED** — **3 مسارات** فقط: `e2e/canvasMeasurement.spec.ts`، `e2e/typing.spec.ts`، `src/editor/projectJson.test.ts`    | الفحص العام يظل exit 1 خارج نطاق Stage 3                  |
| fixture `evil-ns.svg` المكرر                | **DEFERRED** — smell في بنية الاختبار، لا defect في الصحة                                                                   | لا يحجب القبول؛ ينظر إليه في refactor لاحق                |
| رقم branches في `AGENTS.md:46`              | **DEFERRED** — «current» ما زال `85.11%` بينما القياس النهائي `85.13%`؛ الزيادة ليست regression وخارجه نطاق Task 8          | جولة governance لاحقة تحدّث الرقم؛ لا يؤثر في صحة Stage 3 |
| نسبة hunk داخل الملفات المشتركة             | **NOT VERIFIED** — الفصل متاح على مستوى المسار                                                                              | rollback لا يجوز أن يمس hunk لا يملكه Stage 3             |
| remote CI وproduction image وclean checkout | **NOT VERIFIED** — لم تشتغل في Stage 3                                                                                      | الدليل المتاح محلي فقط                                    |

## حدود التقرير والتسليم

- **تقرير Task 8:** حُدّث هذا الملف ليعكس ملاحظة Standards، وإعادة إنتاج المتحكّم، وRED/GREEN، وقرار BOM، وحكم M12، ورائحة fixture المؤجّلة، ونتائج المراجعتين النطاقيتين، والأرقام الطازجة أعلاه. الحكم التنفيذي مضبوط على `مقبول` للنطاق المحدد.
- **فصل الشجرة المتسخّة:** Task 8 عدّلت المسارات المسموحة فقط: `src/editor/assets.ts`، `src/editor/assets.test.ts`، `src/export/site.test.ts`، `e2e/timeline.spec.ts` (العنوان فقط)، و`docs/PROJECT_REVIEW-2026-12-12.md`. وبقية dirty paths موروثة من Tasks السابقة أو المالك أو Phase 2.
- **حدود نسب hunks:** الفصل أعلاه على مستوى المسار. الملفات `src/editor/assets.ts` و`src/editor/assets.test.ts` و`src/export/site.test.ts` و`e2e/timeline.spec.ts` و`docs/PROJECT_REVIEW-2026-12-12.md` مشتركة مع مراحل سابقة؛ rollback يجب أن يكون انتقائيًا بعد حفظ diff.
- **حالة index:** `AM src/editor/projectIds.ts` بقيت كما هي. لا يدّعي التقرير zero staged files.

## ما لم يُتحقق منه

- **Remote CI وproduction image وclean checkout:** لم تُشغّل في Task 8؛ التسليم المحلي المتسخّ هو الدليل المتاح.
- **مصفوفة SVG من متصفح إلى متصفح:** لم تُشغّل automated browser-by-browser matrix.
- **منقّي SVG/XML شامل:** لم يُنفّذ، ويبقى خارج W1.
- **رفع SVG المحلي:** لم يُختبر `readFileAsAsset()` ولم يُصلح.
- **تنظيف الجلسات القديمة المتسخة:** لم يُنفّذ migration أو cleanup لـ`localStorage` قديم يحمل `trusted:true`.
- **توحيد مسار الثقة:** لم يغطي `setProject()` ولا `loadDemo()`.
- **انعدام تحذيرات lint:** لم يثبت؛ بل بقت التحذيرات الستة الموروثة.
- **انعدام استثناءات Prettier العامة:** لم يثبت؛ بل بقيت الاستثناءات الثلاثة نفسها.
- **نسبة كل hunk داخل الملفات المشتركة:** لم تُثبت على مستوى hunk.

## rollback

1. حفظ diff Task 8 الكامل خارج الشجرة أولًا، بما فيه هذا التقرير وuntracked `e2e/timeline.spec.ts`، قبل أي تعديل لاحق.
2. عكس hunks Task 8 انتقائيًا في `src/editor/assets.ts` و`src/editor/assets.test.ts` و`src/export/site.test.ts` و`e2e/timeline.spec.ts` و`docs/PROJECT_REVIEW-2026-12-12.md`. لا تستخدم `git reset --hard` ولا `git clean` على شجرة dirty مشتركة.
3. إبقاء `src/editor/projectIds.ts` وحالة `AM` الموروثة بلا لمس، وإبقاء تغييرات المالك وPhase 2 وWave A وM12 غير المتتبعة كما هي.
4. بعد rollback، إعادة تشغيل الاختبارات المركزة ومقارنة القيم الست المحمية، ثم مصفوفة القبول الكاملة قبل تسليم النتيجة المعدّلة.

## تأكيد القبول النهائي المستقل

| ما تم                                                      | الدليل                                                                                                      | الحالة |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------ |
| فحص التقرير النهائي والأدلة الطازجة دون إعادة مصفوفة كاملة | `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage3-sdd\final-acceptance-confirmation-card.md` | تم     |
| فحص النتائج المستقل                                        | Critical: None؛ Important: None؛ Minor: None                                                                | تم     |
| قرار الجاهزية                                              | Ready for final acceptance: **Yes**                                                                         | تم     |
| الحكم النهائي المناسب للسجل                                | `مقبول`                                                                                                     | تم     |

أراجع التأكيد أن الحكم التنفيذي وكل الأرقام الطازجة تطابق الأدلة، وأن الحكم الشرطي الأصلي وشروطه الأربعة محفوظة، وأن نتائج Task 8 وFix round 1 ممثلة بدقة، وأن حدود W1/W2/M12 والقيود المتبقية ظاهرة، وأن `AM src/editor/projectIds.ts` محفوظة دون ادعاء zero staged files.

**نهاية التسليم:** الحكم التنفيذي المسجّل هو `مقبول` للنطاق المحدد. تبقى الشجرة والتغييرات المحلية كما هي للمالك؛ لم يُنشأ commit أو push أو merge أو rebase أو cleanup أو تغيير تبعيات أو staging جديد، مع حفظ حالة `AM src/editor/projectIds.ts` الموروثة.
