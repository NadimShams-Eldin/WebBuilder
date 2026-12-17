# تصميم المرحلة الثالثة: إغلاق الثقة والأمان وإتاحة الخط الزمني

> **الحالة:** معتمدة من المالك للتنفيذ؛ لم يُكتب كود إنتاج لهذه المرحلة بعد اعتماد التصميم.
> **قرار النطاق:** «إغلاق + W1/W2» كما اختار المالك.
> **مبدأ التنفيذ:** TDD، وأصغر تغيير يحقق العقد، بلا توسيع إلى sanitizer شامل أو performance/DOM harness.

## 1. State header

- **المشروع:** `D:\ForWork\Ai-Work\Qatma\WebBuilder`
- **الفرع:** `feat/a11y-editor-chrome-2026-12-12`
- **HEAD:** `e52ad79fbfebbeb75a66dd49ac35d6c1139efd22` (`fix(a11y): the editor chrome keeps its text readable in both themes`)
- **حالة Git وقت الكتابة:** شجرة متسخّة تضم تغييرات Wave A والمهام السابقة وتغييرات المالك. الـindex يحتوي `A src/editor/projectIds.ts` فقط؛ كما تحمل `src/components/TimelineTracks.tsx` و`src/editor/timeline.ts` و`src/editor/timeline.test.ts` تغييرات غير مودعة، و`e2e/timeline.spec.ts` ملف غير متتبَّع.
- **الأدوات وقت الكتابة:** Node `v24.15.0`، npm `12.2.1`. الحد الأدنى للمشروع Node `22.12+`.
- **التزام التسليم:** لا commit ولا push ولا merge ولا rebase ولا staging ولا cleanup ولا تغيير تبعيات.
- **مكان التنفيذ:** الجلسة الحالية على الشجرة المتسخّة نفسها؛ لا worktree جديد لأن Stage 3 يبني على تغييرات M12 غير المودعة.
- **من يسأل عن القرارات:** المالك. قرّر المالك أن `docs/PROJECT_REVIEW-2026-12-12.md` هو سجل الأدلة النهائي لـM11/M12 وW1/W2 والجولة النهائية، وأن يبقى `.superpowers/sdd/**` دون مساس.
- **الأدلة الموروثة:** Phase 2 محليًا على `e52ad79`: 545/545 وحدة، تغطية 97.23% lines / 84.96% branches / 94.73% functions، lint exit 0 مع 6 تحذيرات سابقة، typecheck/build/CSP/audit خضراء، و121/121 Playwright. تُلتقط بوابات خط الأساس مرة أخرى قبل أول تعديل سلوكي في Stage 3.

## 2. سجل الأدلة وعقد التصميم

### 2.1 الأدلة المكتملة قبل Stage 3

| البند                                 | الملفات/المصدر                                                                                    | الدليل الحاسم                                                                                                           | الحالة                              |
| ------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| M9: `aria-activedescendant` قابل للحل | `src/components/paletteIds.ts`، `CommandPalette.tsx`، `PaletteResults.tsx`، `e2e/palette.spec.ts` | commit `7c36900`؛ 3/3 وحدة و2/2 E2E في سجل Wave C                                                                       | تم                                  |
| M10: إدارة تركيز النوافذ              | `src/components/dialogFocus.ts`، `useDialogFocus.ts`، dialogs، `e2e/dialogFocus.spec.ts`          | commit `81980d4`؛ 5/5 وحدة و6/6 E2E في سجل Wave C                                                                       | تم                                  |
| M11: تباين نص الواجهة                 | `src/editor/contrast.ts`، `src/components/chromeContrast.test.ts`، `e2e/contrast.spec.ts`         | commit `e52ad79`؛ مسح Chromium في 6 states × 2 themes بلا نص ثانوي دون 4.5:1                                            | تم                                  |
| M12: سلوك لوحة المفاتيح موجود         | `src/components/TimelineTracks.tsx`، `src/editor/timeline.ts`، `src/editor/timeline.test.ts`      | `node --experimental-strip-types --test src/editor/timeline.test.ts` → 11/11                                            | السلوك موجود، والإغلاق غير مكتمل    |
| M12: E2E موجود                        | `e2e/timeline.spec.ts`                                                                            | `npx playwright test e2e/timeline.spec.ts` → 4/4                                                                        | تركيز مباشر فقط؛ لا يثبت عبور Tab   |
| W1: جذر التجاوز                       | `src/editor/assets.ts:33-41`                                                                      | probe على `<svg:script xmlns:svg="http://www.w3.org/2000/svg">` أعاد `{"safe":true}`؛ الاستيراد والتصدير يحتفظان بالأصل | لم يُصلَح                           |
| W2: جذر عدم الذرّية                   | `src/editor/storeIo.ts:27-35`، `src/editor/store.ts:168-186,223-226`                              | probe أعاد `{"imported":true,"runtimeTrusted":false,"persistedTrusted":true}`                                           | لم يُصلَح                           |
| خط M12 داخل النطاق                    | `src/components/TimelineTracks.tsx`                                                               | `npx prettier --check src/components/TimelineTracks.tsx` → FAIL؛ الملف الوحيد Failing داخل ملفات M12                    | يُنسّق في Stage 3                   |
| حد `render.ts`                        | `src/editor/render.ts`                                                                            | 572 سطرًا وقت الكتابة؛ أقل من 700                                                                                       | يجب ألا يتغير                       |
| سياق SVG                              | `docs/research/2026-12-12-svg-execution-context.md`                                               | W3C SVG 2 وWHATWG HTML وMDN تميّز بين SVG المستخدم كصورة وSVG مستقل، وتقرّ بأن الفحص الحالي ليس sanitizer شاملًا        | ملاحظة بحث مكتملة؛ تحدّد حدود الحكم |
| مراجعة تصميم Stage 3                  | `docs/superpowers/specs/2026-12-12-stage-3-trust-safety-a11y-closure-design.md`                   | builder check مستقل أعاد سؤالًا واحدًا عن مكان سجل الأدلة؛ قرار المالك: `docs/PROJECT_REVIEW-2026-12-12.md` فقط         | تم                                  |

### 2.2 النية ولماذا الآن

الهدف من Stage 3 هو إغلاق ثلاث فجوات محددة بدل ترك المرحلة على حالها:

1. **W1:** منع بقاء عنصر SVG اسمه المحلي `script` داخل مشروع مستورد أو داخل ZIP الناتج، حتى عندما يُسبق الاسم ببادئة namespace.
2. **W2:** جعل انتقال المشروع المستورد إلى حالة «غير موثوق» ذرّيًا في state و`localStorage` معًا.
3. **M12:** إثبات أن مسار الخط الزمني يمكن بلوغه بـTab، لا أن معالج المفتاح يعمل بعد `element.focus()` فقط.

المبرّر الأمني لا يعتمد على أن SVG «آمن» بصورة عامة. الاستيراد والتصدير يعملان على أصل SVG كملف مستقل؛ لذلك لا يكفي الاعتماد على سلوك SVG داخل `<img>`. الحكم الذي يثبت Stage 3 هو محدود: **رفض وسم SVGذي local name=`script` بصرف النظر عن namespace prefix**. لا يثبت Stage 3 أن كل أشكال SVG الضارة محظورة.

### 2.3 الأهداف

1. أن ترفض `isSafeAsset()` أي SVG يحتوي `<script>` أو `<prefix:script>` مع الاحتفاظ بقواعد MIME والحدود الحالية.
2. أن يُحفظ `trusted:false` في أول كتابة بعد `importProjectJson()`، مع بقاء `projectTrusted=false` في runtime.
3. أن يثبت E2E أن مستخدم لوحة المفاتيح يبلغ مسار الخط الزمني عبر Tab فعليًا ثم يحدّده بـEnter.
4. أن ينتهي M12 دون تغيير منطق السحب أو حساب `at` أو بنية `AnimationKeyframe`.
5. أن تُنتج `docs/PROJECT_REVIEW-2026-12-12.md` حكمًا تنفيذيًا عربيًا قابلًا للتتبّع، يفصل `VERIFIED` عن `INFERRED` و`NOT VERIFIED`.
6. أن تصير قياسات `tasks/BACKLOG.md` و`AGENTS.md` و`.ai/rules/*` ومؤشرات الأدوات مطابقة للواقع المثبت، من دون إعادة تنسيق شامل.
7. أن تبقى بوابات الجودة خضراء، أو يُسجَّل اختلاف سابق بدقّة إن ظهر.

### 2.4 غير الأهداف وAnti-goals

- **ليس** sanitizer شاملًا لـSVG/XML؛ لا نضيف parser جديدًا ولا نعالج event handlers أو CSS أو URLs أو XXE في هذه المرحلة.
- **لا** نغيّر sandbox أو `allow-same-origin` أو جسر `postMessage`.
- **لا** نعدّل `src/components/useCanvasMessages.ts` أو `src/components/canvasFrameRole.ts`؛ لم يطلب المالك نطاقًا جديدًا فيهما.
- **لا** نغيّر `src/editor/render.ts` أو محتوى `EDITOR_SCRIPT` أو `PREVIEW_SCRIPT`؛ يُشترط تطابق byte-for-byte قبل/بعد Stage 3.
- **لا** نوحّد ترتيب الثقة في `setProject()` و`loadDemo()`؛ توحيده في نطاق منفصل يحتاج قرارًا خاصًا.
- **لا** نصلح مسار رفع SVG المحلي (`readFileAsAsset()`)؛ هو خطر مجاور لم يُعتمد.
- **لا** نضيف DOM test runner، ولا نقيس UX في المتصفح، ولا ننشئ cloud deployment.
- **لا** نعيد فتح CSP، ولا نرقّي Vite أو أي dependency.
- **لا** نصلح تنسيق `e2e/canvasMeasurement.spec.ts` أو `e2e/typing.spec.ts` أو `src/editor/projectJson.test.ts` لأنها خارج ملفات Stage 3.
- **لا** نحذف ملفًا أو نعمل cleanup للشجرة المتسخّة.

### 2.5 القيود الثابتة

- TDD إلزامي: يُشاهَد RED قبل تعديل الإنتاج، ثم GREEN، ثم بوابة الجيران.
- كل دالة ≤ 120 سطرًا وكل ملف ≤ 700 سطرًا.
- `npm run test:coverage` يبقي على بوابات 90% lines / 75% branches / 90% functions ولا ينقص.
- لا lint warning جديد؛ تحذيرات lint الستة السابقة تُسجَّل إن بقيت.
- `npx tsc -b` نظيف، والبناء وCSP و`npm audit` خضراء.
- Prettier يعمل على ملفات Stage 3 المتغيّرة فقط.
- لا commit/push: يبقى diff محليًا قابلًا للمراجعة.
- الاستيراد و`#q=` يظلّان مدخلات غير موثوقة؛ إصلاح W2 لا يوسّع الثقة إلى أي مسار آخر.

### 2.6 البدائل التي قيّبت واختير منها

| البديل                           | ما يغطّيه                                | التكلفة/العيب                                    | القرار              |
| -------------------------------- | ---------------------------------------- | ------------------------------------------------ | ------------------- |
| A: W1/W2 فقط                     | ملاحظات W1/W2 الأمنية                    | يترك M12 مفتوحًا بالحرفية ويؤخر التقرير والحوكمة | مرفوض               |
| B: إغلاق + W1/W2                 | W1 + W2 + M12 + التقرير + مطابقة الحوكمة | نطاق محصور وقابل للتحقق بمهام مستقلة             | **مختار من المالك** |
| C: إغلاق + benchmark/DOM harness | B + قياس أداء/مكوّنات DOM                | يوسّع النطاق ويحتاج harness جديدًا بلا خلل مثبت  | مؤجّل               |

### 2.7 عقد W1: رفض SVG `script` بصرف النظر عن namespace prefix

**بوابة الإنتاج:**

- الملف: `src/editor/assets.ts`، الدالة العامة `isSafeAsset(mimeType, src)`.
- القاعدة الحالية تبقى: SVG المقروء من data URL يُرفض إذا احتوى handler يمكّنه `on...=`.
- القاعدة الجديدة: يُرفض SVG إذا ظهر وسم start tag محلي اسمه `script`، سواء بلا prefix أو مع prefix صالح مثل `svg:` أو `x:`.
- التنفيذ المقترح الأدنى: كاشف نصّي داخل `assets.ts` يميّز حدّ اسم العنصر؛ لا dependency ولا DOM parser. Candidate regex هو `/<(?:[^\s<>/:]+:)?script(?=[\s/>])/i`: يطابق `<script>` و`<svg:script>` و`<x:script>`، ولا يطابق `<scripture>` أو `<script-widget>`. lookahead يضمن أن الاسم المحلي هو `script` بالضبط، مع قبول أسماء XML الأخرى التي تبدأ بالرمز نفسه. الرفض الإضافي لمحتوى XML غير الصالح مقبول لأن Stage 3 لا يحتاج دعمه.
- `isSafeAsset()` تبقى البوابة الوحيدة المشتركة بين `sanitizeAsset()` في `src/editor/projectJson.ts` و`collectSiteAssets()` في `src/export/site.ts`.

**RED ثم GREEN:**

1. في `src/editor/assets.test.ts` يُضاف اختباران أو اختبار مركّز يثبت رفض `<script>` و`<svg:script>` مع قبول SVG benign. يجب أن يفشل قبل تعديل `assets.ts` على حالة `<svg:script>`.
2. في اختبار الحدود الموجود بـ`src/export/site.test.ts` يُضاف أصل معادٍ ببادئة namespace إلى مصفوفة الاستيراد، ثم إلى مشروع مُصنَّع يدويًا لتصدير ZIP. النتيجة المتوقعة:
   - لا يدخل الأصل إلى `sanitizeProject()`؛
   - لا ينتج له file داخل `assets/`؛
   - لا يظهر مرجع `assets/...` في HTML.
3. لا يتغير نوع MIME المسموح ولا حجم المصدر ولا فحص handlers ولا أسماء ملفات الأصول السليمة.

**قبول W1:**

- `<script>` و`<svg:script>` و`<x:script>` و`SCRIPT` casing تُرفض.
- SVG benign يبقى مقبولًا، وكذلك الأسماء المحلية التي تبدأ بـ`script` ولا تساويه، مثل `scripture` و`script-widget`.
- الأصل معادٍ يختفي من boundary الاستيراد ومن ZIP.
- الحكم يوصفه التقرير بأنه «رفض local name=`script`»، لا «sanitize شامل لـSVG».

### 2.8 عقد W2: انتقال غير موثوق ذرّي

**ترتيب المعنى:**

`commit()` ينفّذ:

1. `set({ ...patch, selectedId, activePageId, history })`;
2. `persistProject({ project, activePageId })`، وهي تقرأ `get().projectTrusted` بعد الخطوة 1.

لذلك يجب أن يدخل `projectTrusted:false` في patch الـ`commit()` نفسها. عندها تكون قيمة runtime وقيمة `localStorage` متسقتين في أول write. تُحذف `set({ projectTrusted: false })` اللاحقة من `importProjectJson()`.

**الملف المسموح:** `src/editor/storeIo.ts` فقط لهذه العقدة. لا يلزم تغيير public API في `src/editor/store.ts`.

**RED ثم GREEN:**

- في `src/editor/store.test.ts` يُركّب fake `Storage` قبل استدعاء `importProjectJson()`، وتُقرأ قيمة `qitma-project` من fake storage بعد return مباشرة.
- قبل الإصلاح: runtime=`false` لكن JSON المحفوظ=`trusted:true`؛ هذا هو RED.
- بعد الإصلاح: runtime=`false` والـJSON المحفوظ=`trusted:false`.
- الاختبار يعيد `globalThis.localStorage` إلى حالته الأصلية في `finally/afterEach` حتى لا يتسرب state بين tests.

**قبول W2:**

- أول write بعد import لا يحمل `trusted:true`.
- الاستيراد الفاشل لا يغيّر المشروع ولا علم الثقة.
- `syncDesignFromProject()` والاختيار والـhistory يبقون بترتيبهم الحالي.
- لا يتغير `setProject()` أو `loadDemo()`.

### 2.9 عقد M12: إثبات Tab traversal

**الحالة الحالية:** `TrackLane` له `role="button"` و`tabIndex={0}` وEnter/Space، و`KeyframeSlider` له slider values ومفاتيح حركة. الاختبارات الحالية تثبت السلوك بعد `focus()` المباشر، ولا تثبت أن Tab يبلوغ المسار.

**التغيير الأدنى:**

- تعديل `e2e/timeline.spec.ts` لإثبات عبور Tab حقيقي: يُركَّز عنصر سابق معروف في DOM (زرّ اسم المسار في قائمة المسارات)، ثم يُضغط `Tab`، ثم يُتحقق أن `TrackLane` أصبح focused، ثم Enter يحدّد المسار.
- لا يُضاف `element.focus()` إلى مسار الاختبار نفسه بعدئذٍ؛ التركيز المباشر لا يصلح لإثبات traversal.
- يبقى الاختباران الموجودان لـSpace وأسهم المفاتيح.
- `src/editor/timeline.ts` لا يحتاج تغييرًا سلوكيًا جديدًا؛ الدوال الحالية `keyframeMove()` و`nudgeKeyframe()` تكفي.
- `src/components/TimelineTracks.tsx` ينسّق بـPrettier فقط. لا إعادة refactor ولا تغيير aria labels أو translations.

**قبول M12:**

1. E2E ينتقل من زرّ المسار إلى lane بالضغط على `Tab`، و`toBeFocused()` يمرّ.
2. Enter بعد ذلك يغيّر `aria-pressed` إلى `true`.
3. lane ما زال معرّفًا كـ`button` باسم عربي واضح.
4. slider ما زال يستجيب لـArrowRight/ArrowLeft وShift/Home/End.
5. `src/components/TimelineTracks.tsx` يجتاز `npx prettier --check src/components/TimelineTracks.tsx`.

### 2.10 عقد التقرير ومطابقة الحوكمة

#### التقرير

يُنشأ `docs/PROJECT_REVIEW-2026-12-12.md` بالعربية، ويحتوي:

- الحكم التنفيذي: ما هو مغلق وما هو open/deferred.
- جدول findings بحالة `VERIFIED` / `INFERRED` / `NOT VERIFIED`، مع file:line أو command output.
- M9–M12 وW1/W2، مع بيانات commit والأدلة الحرفية.
- سجل التحقق الكامل بالأوامر والمخرجات الحاسمة.
- ما لم يُتحقق منه صراحة، بما فيه مسارات الهجوم غير المعالجة وVite/browser harness والمخاطر المجاورة.
- خريطة الخطة/المهام بعد التنفيذ، بلا وعود غير مثبتة.
- يكون التقرير السجل النهائي الوحيد لأدلة M11/M12 وW1/W2 والجولة النهائية؛ لا يُحدَّث `.superpowers/sdd/**`.

#### الحوكمة

تتم مطابقة ما يلي **بعد** الجولة النهائية، وبأرقام مخرجاتها الفعلية لا بتقديرات:

- `tasks/BACKLOG.md`: تصحيح الجداول المشوّهة، mark للمهام التي لها دليل، baselines/tests/coverage/file-size/Node، وإضافة W1/W2/M12 كإغلاق موثّق من دون إعادة كتابة Waves التاريخية.
- ملفات المهام في `tasks/`: قلب الحالة فقط عند وجود دليل، مع إبقاء acceptance criteria التاريخية كما هي.
- `.ai/rules/{quality,testing,code-style,security,project,deployment}.md`: تصحيح القياسات والادعاءات التي عادت قديمة فقط.
- `AGENTS.md`: تصحيح baseline ومقياس `render.ts` وH3 المتعلق بـ`allow-same-origin`، بما يطابق الواقع الحالي.
- `.claude/CLAUDE.md`، `.github/copilot-instructions.md`، `.github/instructions/`، `.junie/guidelines.md`، `.cursor/rules/`، `.aider.conf.yml`: تحديث المؤشرات أو baselines المتقادمة فقط.

قاعدة المطابقة: **لا يُغلق checkbox بلا command+decisive output، ولا تُحذف معلومة تاريخية لمجرد تغيّر القياس**.

### 2.11 معايير القبول العامة

1. اختبارات W1 تفشل قبل إصلاح `<svg:script>` وتخضر بعده، وتثبت الاستيراد والتصدير.
2. اختبار W2 يفشل قبل fix لأن أول write persists `trusted:true`، ويخضر لأن runtime وstorage=`false`.
3. E2E M12 يثبت lane reached by Tab ثم selected by Enter.
4. `npm test` و`npm run test:coverage` خضراء، والتغطية لا تنقص عن baseline المرحلة.
5. `npm run lint` بلا warning جديد، `npx tsc -b` و`npm run build` و`npm run csp:check` و`npm audit` خضراء.
6. `npm run test:e2e` كاملة خضراء.
7. Prettier يمرّ على كل ملفات Stage 3 المتغيّرة، و`git diff --check` نظيف.
8. hashes الخاصة بـ`render.ts` و`useCanvasMessages.ts` و`canvasFrameRole.ts` و`EDITOR_SCRIPT`/`PREVIEW_SCRIPT` لا تتغير عبر Stage 3.
9. التقرير والحوكمة يذكران فقط ما تثبته سجلات الأوامر.
10. لا commit ولا push ولا تغيير تبعيات ولا cleanup.

## 3. Deviations & residual risks

| القرار أو المخاطرة                                      | السبب                                                                  | الحالة         | السؤال/الإجراء الدقيق                                                                                               |
| ------------------------------------------------------- | ---------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------- |
| W1 detector نصّي لا XML parser                          | الحد الأدنى المعتمد هو رفض local name=`script`؛ parser شامل scope جديد | قراري          | يبقى الحكم محدودًا بالعنصر المحدد                                                                                   |
| `readFileAsAsset()` لا يستدعي `isSafeAsset()`           | مسار الرفع المحلي خارج النطاق المعتمد                                  | غير مثبت/مؤجّل | لا يدّعي Stage 3 أن الرفع المحلي آمن؛ يلزم قرار نطاق مستقل                                                          |
| SVG داخل `<img>` context لا ينفّذ script                | فرق السياق الرسمي هو أساس تضييق الخطر إلى ZIP/standalone               | مُثبت بمصدر    | لا يُعمَّم إلى «كل SVG آمن»                                                                                         |
| W2 لا تصلح `setProject()`/`loadDemo()`                  | ترتيبهما معاكس لكن توحيدهما يوسّع العقد                                | قرار نطاق      | اتركهما كما هما وافتح task منفصلاً إن رغب المالك                                                                    |
| W2 لا تصلح جلسة قديمة contaminated بـ`trusted:true`     | إصلاح الاستيراد المستقبلي يبدأ من state قديم                           | غير مثبت       | قد يلزم قرار migration/تنظيف session مستقل                                                                          |
| M12 الـE2E الحالي direct-focus                          | يثبت handler لا traversal                                              | قرار           | استبدل/setup anchor ثم press Tab؛ لا harness DOM جديد                                                               |
| `TimelineTracks.tsx` لا يجتاز Prettier                  | تغيير M12 غير مودع موجود في النطاق                                     | قراري          | نسّق هذا الملف فقط؛ لا نمس ملفات formatting القديمة خارج النطاق                                                     |
| `render.ts` وscripts حسّاسة                             | تغيير render قد يكسر hash/CSP                                          | قيد            | لا مساس + hash before/after + `csp:check`                                                                           |
| `progress.md` غير متتبَّع ومقيد بـ`.superpowers/sdd/**` | خطة Wave C تمنع لمس المسار                                             | قرار المالك    | يبقى `.superpowers/sdd/**` دون مساس، ويجمع `docs/PROJECT_REVIEW-2026-12-12.md` أدلة M11/M12 وW1/W2 والجولة النهائية |
| شجرة Git مختلطة                                         | تغييرات المالك وPhase 2 وM12 موجودة معًا                               | قراري          | لا staging/commit؛ المراجعة تستند إلى baseline hashes و`git diff`                                                   |
| lint قد يطبع 6 تحذيرات سابقة                            | مسجّلة قبل Stage 3                                                     | قراري          | Acceptance = صفر تحذيرات جديدة؛ لا توسيع لإصلاح التحذيرات                                                           |
| الأرقام النهائية غير معروفة قبل التنفيذ                 | ستتغير بإضافة regression tests                                         | غير مثبت       | تُشتق من المخرجات النهائية فقط                                                                                      |

## 4. Verification trail

### 4.1 أوامر خط الأساس قبل أول تعديل

```powershell
git status --short
git branch --show-current
git rev-parse --short HEAD
npm test
npm run test:coverage
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit
npm run test:e2e
npx prettier --check src/components/TimelineTracks.tsx
```

تُحفظ المخرجات الحرفية في سجل التنفيذ. أي فشل جديد يجب أن يُفسَّر قبل تعديل الإنتاج.

### 4.2 أوامر RED/GREEN المستهدفة

```powershell
node --experimental-strip-types --test src/editor/assets.test.ts src/export/site.test.ts
node --experimental-strip-types --test src/editor/store.test.ts
node --experimental-strip-types --test src/editor/timeline.test.ts
npx playwright test e2e/timeline.spec.ts
```

يُشاهَد RED قبل fix، ثم يُشغَّل الأمر نفسه بعده. لا يُعتمد اختبار يعتمد `focus()` مباشرةً كبديل عن Tab traversal.

### 4.3 hashes قبل/بعد

تُلتقط قبل أول تعديل وبعد آخر تعديل، وتُقارن حرفيًا:

```powershell
Get-FileHash src/editor/render.ts -Algorithm SHA256
Get-FileHash src/components/useCanvasMessages.ts -Algorithm SHA256
Get-FileHash src/components/canvasFrameRole.ts -Algorithm SHA256
node --experimental-strip-types --input-type=module -e "import { createHash } from 'node:crypto'; import { EDITOR_SCRIPT, PREVIEW_SCRIPT } from './src/editor/canvasScripts.ts'; const h=(s)=>createHash('sha256').update(s).digest('hex'); console.log(JSON.stringify({editor:h(EDITOR_SCRIPT),preview:h(PREVIEW_SCRIPT)}))"
```

القاعدة: لا يقدّم Stage 3 hash مختلفًا لهذه القيم.

### 4.4 الجولة النهائية الكاملة

```powershell
npm test
npm run test:coverage
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit
npm run test:e2e
npx prettier --check src/editor/assets.ts src/editor/assets.test.ts src/export/site.test.ts src/editor/storeIo.ts src/editor/store.test.ts src/components/TimelineTracks.tsx e2e/timeline.spec.ts docs/superpowers/specs/2026-12-12-stage-3-trust-safety-a11y-closure-design.md docs/research/2026-12-12-svg-execution-context.md docs/superpowers/plans/2026-12-12-stage-3-trust-safety-a11y-closure.md docs/PROJECT_REVIEW-2026-12-12.md "tasks/*.md" docs/SETUP.md .ai/rules/code-style.md .ai/rules/testing.md .ai/rules/quality.md .ai/rules/security.md AGENTS.md .github/instructions/tests.instructions.md .cursor/rules/project-conventions.mdc
git diff --check
```

يُشغَّل `git diff --check` على الشجرة كلها، بينما Prettier يستهدف ملفات Stage 3 فقط حتى لا يفرض تغييرًا خارج النطاق.

### 4.5 مراجعة مستقلة

بعد GREEN، يراجع agent مستقل:

- هل يرفض W1 وسم `script` local-name مهما كان prefix، وهل الاختبار يفشل فعلًا على الكود القديم؟
- هل يصبح `trusted:false` ذرّيًا في runtime وfirst persistence write؟
- هل E2E M12 يستخدم Tab فعليًا؟
- هل تغيّر `render.ts` أو scripts أو الملفات المحظورة؟
- هل التقرير والحوكمة يفصلان الأدلة عن الاستنتاجات؟
- هل وسّع التنفيذ W1 إلى sanitizer شامل أو W2 إلى trust paths أخرى؟

## 5. Reuse pointers

- **W1 central gate:** يعاد استخدام `isSafeAsset()` في `src/editor/assets.ts`؛ لا تُنشأ بوابة ثانية ولا wrapper.
- **Import/export callers:** `sanitizeAsset()` في `src/editor/projectJson.ts:327-340` و`collectSiteAssets()` في `src/export/site.ts:61-75` يبقيان كما هما.
- **W2 commit contract:** يعاد استخدام `commit()` في `src/editor/store.ts:168-186`؛ لا يتغير signature ولا `persistProject()`.
- **Persistence reader:** يعاد استخدام `serializeSession()`/`parsePersistedSession()` في `src/editor/persist.ts`؛ الاختبار يقرأ `PROJECT_STORAGE_KEY` ولا يغيّر schema.
- **M12 model:** يعاد استخدام `keyframeMove()` و`nudgeKeyframe()` في `src/editor/timeline.ts`; لا يلزم refactor.
- **M12 DOM:** `TrackLane` في `src/components/TimelineTracks.tsx` و`e2e/timeline.spec.ts` هما surface الاختبار.
- **الملفات التي لا تُمس:** `src/components/useCanvasMessages.ts`، `src/components/canvasFrameRole.ts`، `src/editor/render.ts`، `src/editor/canvasScripts.ts`، `src/editor/projectJson.ts`، `src/export/site.ts`.
- **الملفات الملتوثة مسبقًا ولا يجوز opportunistic cleanup:** `e2e/canvasMeasurement.spec.ts`، `e2e/typing.spec.ts`، `src/editor/projectJson.test.ts`، إضافة إلى بقية تغييرات الشجرة غير الخاصة بـStage 3.
- **الخطBaseline المطلوب أولًا:** تنفيذ 4.1 قبل أول RED، مع hashes 4.3.
- **المهمة التالية:** مراجعة `docs/superpowers/plans/2026-12-12-stage-3-trust-safety-a11y-closure.md`، ثم تنفيذ W1 وW2 وM12 كلٌّ في مهمة مستقلة بـRED→GREEN.
- **Rollback:** لا commit موجود، لذلك rollback هو `git restore --source=<baseline>` للملفات المملوكة لهذا task فقط بعد حفظ diff، أو حذف الملفات الجديدة التي أنشأها Stage 3. لا يُستخدم `git reset --hard` ولا يُمس worktree المالك.

## 6. Not verified

- **سلوك كل واجهات SVG الضارة:** لم يُثبت أن detector يرصد غير `<script>` مثل event attributes أو CSS أو payload tricks؛ خارج النطاق.
- **سلوك SVG داخل كل تركيبات browser/context:** لم يُثبت بعد عبر automated browser matrix؛ research note يحدّد المصدر لا نتيجة تنفيذ لكل browser.
- **SVG المرفوع محليًا:** `readFileAsAsset()` لا يمرّ عبر `isSafeAsset()`؛ لم يُختبر ولم يُصلَح.
- **تنقية جلسات `localStorage` القديمة:** لم تُختبر ولا توجد migration في Stage 3.
- **`setProject()` و`loadDemo()`:** ترتيب حفظ الثقة الحالي لم يُغيّر ولم يُختبر كجزء من W2.
- **W2 end-to-end في متصفح:** اختبار storage spike موحّد في Node، ثم يثبت E2E الكامل أن الاستيراد لا يكسر المسار؛ لم يُنفّذ بعد.
- **M12 Tab traversal:** الكود الحالي والاختبار المبني على direct-focus موجودان، لكن assertion الخاص بضغط Tab لم يُنفّذ بعد.
- **أرقام Stage 3 النهائية:** التغطية وعدد الاختبارات وE2E ستُشتق بعد التنفيذ؛ لا تُقدَّر هنا.
- **Remote CI والproduction image:** لم يُشغَّلا؛ التغييرات غير committed.
- **Clean checkout:** لا يمكن اعتباره نتيجة نهائية قبل commit/push؛ المرحلة تعمل على الشجرة المتسخّة.
