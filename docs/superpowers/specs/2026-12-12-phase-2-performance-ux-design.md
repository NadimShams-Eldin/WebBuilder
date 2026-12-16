# تصميم المرحلة الثانية: الأداء وتجربة المعاينة

## 1. State header

- **المشروع:** `D:\ForWork\Ai-Work\Qatma\WebBuilder`
- **الفرع:** `feat/a11y-editor-chrome-2026-12-12`
- **HEAD:** `e52ad79fbfebbeb75a66dd49ac35d6c1139efd22`
- **حالة Git:** الشجرة متسخّة بتغييرات Wave A والمهام السابقة غير الملتزمة. الـindex يحتوي `A  src/editor/projectIds.ts` فقط.
- **التزام هذه المرحلة:** لا commit ولا push. يسأل المالك قبل أي تغيير في النطاق أو الواجهة العامة.
- **قرار المالك:** استخدم **Shared render plan**، و **حجز مساحة خارج iframe** للإشعار غير الموثوق.
- **مكان التنفيذ:** الجلسة الحالية. لا worktree جديد لأن المرحلة تعتمد على تغييرات Wave A غير الملتزمة الموجودة في الشجرة الحالية.

## 2. سجل الأدلة وعقد التصميم

### 2.1 الأدلة المكتملة

| البند                             | الملفات/المصدر                                                                                                         | الدليل                                                                                                                                                             | الحالة |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Wave A: تنقّل الصفحات وعرض الجهاز | `src/components/useCanvasMessages.ts`، `src/components/Canvas.tsx`، `e2e/workflows.spec.ts`، `e2e/canvasFrame.spec.ts` | `npm test` → 538/538؛ `npm run test:e2e` → 120/120؛ coverage 97.21% lines / 84.78% branches / 94.68% functions                                                     | تم     |
| سبب تعطّل `projectIds.ts`         | `src/editor/projectIds.ts`، `src/editor/projectJson.ts`، `src/editor/sanitize.ts`                                      | الـwalker العام يعدّ كل خاصية كعمق، بينما الـsanitizer يعدّ عمق `children`. عند عمق sanitizer=`64` تُفقد العقدة `n_1` من الحجز؛ ثم أعاد `createId()` المعرّف `n_1` | تم     |
| موضع إشعار غير الموثوق            | `src/components/Canvas.tsx`                                                                                            | characterization في Chromium: `noticeRect.y=762.5` و`height=24.5` داخل viewport ارتفاعه `720`؛ الإشعار خارج الشاشة في المعاينة                                     | تم     |
| تكلفة التوليد المزدوج             | `src/components/useCanvasModel.ts`، `src/components/useCanvasDocument.ts`، `src/editor/render.ts`                      | demo fixture من 60 عقدة: dual p50/p95 = 3.7195/4.2193ms؛ shared body+CSS prototype = 2.2050/2.6029ms                                                               | تم     |
| تكرار hooks                       | `src/components/useCanvasModel.ts:37-38`                                                                               | استدعاء `useCanvasSrcDoc` مرتين ينشئ project مؤجلين و/debounce ومؤقتين مستقلين؛ production ينفذ `renderPageHtml` مرتين لكل snapshot                                | تم     |

### 2.2 عقد التنفيذ

#### B1 — تصحيح حجز معرّفات المشروع

1. يستبدل `collectProjectIds` الـwalker العام بـtraversal صريح لحدود مخطط المشروع:
   - `project.id`;
   - `pages[].id` وشجرة `pages[].root`;
   - `assets[].id`;
   - `components[].id` وشجرة `components[].root`;
   - `id` لكل عقدة وكل `interactions[].id` داخل العقد.
2. يستورد الحد من `src/editor/sanitize.ts` بدل تكرار `64` في ملف آخر.
3. يبدأ عدّاد عمق العقدة من `0` لعقدة الجذر، أي نفس دلالة `sanitizeNode`. يتوقف عند `depth > MAX_TREE_DEPTH` لأن الـsanitizer يسقط ما بعد ذلك.
4. لا يستخدم `Object.values` ولا يعدّ خصائص `props` أو `style` أو `tokens` كشجرة. المعرّفات التي لا تنتمي إلى مخطط الـsanitizer لا تبقى في المشروع بعد التنقية.
5. تبقى الدالة `reserveProjectIds(value): void` متوافقة مع `src/editor/projectJson.ts`.
6. الاختبارات:
   - **RED:** مشروع raw فيه عقدة عند العمق 64 ومعرّفها `n_1`؛ ينجح `sanitizeProject`، ثم يعيد `createId()` المعرّف `n_1` في الكود الحالي.
   - **GREEN:** يحوي `collectProjectIds` المعرّف `n_1`، ويتخطاه `createId()`.
   - **الحد الأعلى:** معرّف عند العمق 65 لا يدخل الحجز، مطابقًا لما يسقطه الـsanitizer.
   - **نطاق الحجز:** اختبار يثبت حجز معرّفات page وasset وcomponent وinteraction.

#### B2 — Shared render plan للأداء

**الواجهة الجديدة:**

```ts
export type PageHtmlVariants = {
  editor: string
  preview: string
}

export function renderPageHtmlVariants(project: Project, node: Node, page?: Page): PageHtmlVariants
```

**عقد الناتج:**

- `editor` و`preview` مستندان مختلفان. لا يستخدم الإطاران نفس `srcDoc`.
- يبقى جسر قياس المحرّر في `editor`، ويبقى `PREVIEW_SCRIPT` وتنقّل `page:` في `preview`.
- يبقى preview iframe مركّبًا عند الدخول ومفكوكًا عند الخروج، فتبقى حالة runtime جديدة في كل دخول.
- تحسب الـplan مرة واحدة لكل snapshot: page body، base CSS، design head، وruntime feature flags.
- يركّب الـplan مستندين رخيصين: editor wrapper وpreview wrapper.

**تغييرات hook:**

- يوفّر `useCanvasDocument.ts` الدالة `useCanvasSrcDocs(project, activePageId)` بدل استدعاء `useCanvasSrcDoc` مرتين.
- يحتفظ hook واحد بـproject مؤجل واحد و/debounce واحد و`useMemo` واحد.
- يربط `useCanvasModel.ts` ناتج `{ editor, preview }` بالإطارين المميزين.

**حماية حد حجم الملفات:**

- يبلغ `src/editor/render.ts` 732 سطرًا الآن، فوق الحد المسجل في `AGENTS.md`. لا ينمو.
- تنقل ثوابت `EDITOR_SCRIPT` و`PREVIEW_SCRIPT` ومكوّناتها النصية كما هي إلى `src/editor/canvasScripts.ts`.
- يعيد `render.ts` تصدير `CANVAS_EDITOR_SCRIPT` و`CANVAS_PREVIEW_SCRIPT` كي لا يتغير مستهلك CSP.
- لا يتغير أي byte داخل السكربتات المنقولة. يثبت `npm run csp:check` ذلك.

**الهدف القابل للقياس:**

| المقياس                          | خط الأساس |    الهدف |
| -------------------------------- | --------: | -------: |
| dual generation p50              |  3.7195ms | ≤ 2.30ms |
| dual generation p95              |  4.2193ms | ≤ 2.70ms |
| body serialization لكل snapshot  |         2 |        1 |
| base CSS generation لكل snapshot |         2 |        1 |

- القياس دافئ على `public/demo/qitma-demo.json` بعد `sanitizeProject`.
- لا يصبح timing الضيق بوابة CI. benchmark دائم يطبع p50/p95 ونسبة التحسن. regression الدائم هو output identity وعقد shared plan.
- يجب أن يساوي `renderPageHtmlVariants().editor` ناتج `renderPageHtml(..., 'editor')` byte-for-byte، وأن يساوي `renderPageHtmlVariants().preview` ناتج `renderPageHtml(..., 'preview')` byte-for-byte للـfixture نفسه.

#### B3 — حجز مساحة للإشعار غير الموثوق

- يبقى وضع التحرير كما هو: الإشعار مربوط بإطار المحرّر.
- في وضع المعاينة يصبح جذر `Canvas` عموديًا:
  1. منطقة `flex-1 min-h-0` تحتوي iframe المعاينة؛
  2. صف ثابت `shrink-0` تحت المنطقة يحتوي الإشعار.
- لا يغطي الإشعار iframe، ولا يغيّر `window.innerWidth`. ينخفض الطول المتاح للمعاينة بارتفاع الإشعار للمشروع غير الموثوق فقط.
- يحمل الإشعار `role="status"` ليصل إلى التقنيات المساعدة عند دخول المعاينة.
- لا يحصل المشروع الموثوق على صف إضافي.
- الاختبار E2E يفرض:
  - الإشعار داخل viewport في المعاينة؛
  - الحد السفلي للإطار أعلى من الحد العلوي للإشعار؛
  - عرض viewport الداخلي ما زال 768/640؛
  - التنقّل بين الصفحات ما زال يعمل.

#### B4 — التحقق والتسليم

- RED ثم GREEN لكل تغيير سلوكي.
- البوابات: unit، coverage، lint، `npx tsc -b`، build، CSP، audit، Playwright الكامل.
- تجري مراجعة مستقلة بعد التنفيذ وتبحث في: output drift، source routing، stale preview، notice overlap، deep-id collision.
- لا commit ولا push. يبقى سجل المرحلة في `.superpowers/sdd/2026-12-12-phase-2-performance-ux/progress.md`.

### 2.3 معايير القبول

1. تحجز العقدة عند عمق sanitizer=`64` معرّفها، ولا يستطيع `createId()` إعادة استخدامه.
2. ينتج كل project snapshot body واحدًا وbase CSS واحدة، ثم مستند editor وpreview متمايزين.
3. يثبت benchmark حدَّي p50 ≤ 2.30ms وp95 ≤ 2.70ms على جهاز القياس نفسه.
4. تطابق مخرجات `renderPageHtmlVariants` مخرجات `renderPageHtml` byte-for-byte في الوضعين.
5. لا يتغير جسر القياس أو توجيه `event.source` أو تنقّل الصفحات.
6. يحصل preview iframe على runtime جديدة عند كل دخول.
7. يكون إشعار المشروع غير الموثوق محجوزًا خارج iframe وداخل viewport.
8. لا تنقص التغطية، ولا يظهر lint warning جديد.
9. لا commit ولا push.

## 3. Deviations & residual risks

| القرار/المخاطرة                                    | السبب                                                                   | الحالة     | السؤال الدقيق/الإجراء                                       |
| -------------------------------------------------- | ----------------------------------------------------------------------- | ---------- | ----------------------------------------------------------- |
| العمل في الشجرة الحالية بدل worktree               | تعتمد Phase 2 على تغييرات Wave A غير الملتزمة؛ worktree جديد لا يحتويها | قراري      | اترك الفرع كما هو وطبّق checkpoints بلا commit              |
| لا commit/push                                     | طلب المالك: «Keep the branch as-is»                                     | قراري      | يتولى المالك حدود commit لاحقًا                             |
| `render.ts` يبلغ 732 سطرًا                         | خط الأساس في `AGENTS.md` يقول 607؛ HEAD يحمل 732                        | قراري      | استخراج السكربتات ينقل الملف دون تغيير السلوك               |
| benchmark Node لا يقيس iframe parsing/paint        | browser trace يحتاج harness إضافية                                      | غير مثبت   | لا يُدّعى أن زمن UX انخفض؛ Phase 2 تثبت تكلفة generator فقط |
| صف الإشعار يخفض ارتفاع preview للمشروع غير الموثوق | طلب المالك «مع حجز مساحة»                                               | موافق عليه | يقيس E2E أن iframe لا يتداخل مع الإشعار                     |
| traversal الصريح لا يحجز `id` من حقول مجهولة       | الـsanitizer لا يحتفظ بهذه الحقول، فلا تملكها النسخة المعقمة            | قراري      | يثبت الاختبار حدود الملكية                                  |
| lint الحالي يطبع 6 تحذيرات سابقة                   | التحذيرات موجودة خارج Phase 2                                           | قراري      | القبول هو صفر تحذيرات جديدة؛ لا يتوسع النطاق لإصلاحها       |
| الذاكرة والـDOM في المتصفح غير مقاسة               | التحسين يقتصر على تكلفة التوليد                                         | غير مثبت   | لا يُدّعى انخفاض الذاكرة؛ يحتاج قياس browser منفصل          |

## 4. Verification trail

### أوامر منفَّذة في هذه الجلسة

```powershell
git status --short
git branch --show-current
git rev-parse --short HEAD
git log -1 --oneline
```

```powershell
node --experimental-strip-types --input-type=module -e "import { collectProjectIds } from './src/editor/projectIds.ts'; const root={id:'root',children:[]}; let node=root; for(let depth=1;depth<=40;depth++){const child={id:'d'+depth,children:[]}; node.children=[child]; node=child} const ids=new Set(collectProjectIds({pages:[{root}]})); console.log(JSON.stringify({depth30:ids.has('d30'),depth31:ids.has('d31'),depth40:ids.has('d40')}))"
```

الناتج الحاسم:

```text
{"depth30":true,"depth31":false,"depth40":false}
```

أعاد reproduction الـcollision في هذه الجلسة:

```text
{"collectedLeaf":false,"collectedCount":33,"parsedPages":1,"minted":"n_1","collision":true}
```

أعد characterization Chromium المؤقت:

```text
{"noticeRect":{"x":-32,"y":762.5,"width":1280,"height":24.5},"hitTag":null,"hitKind":null,"hitIsNotice":false}
```

حُذف الملف المؤقت `e2e/phase2-characterization.spec.ts` بعد القياس. أعاد `git status --short -- e2e/phase2-characterization.spec.ts` بلا output.

### أوامر التنفيذ الإلزامية

```powershell
node --experimental-strip-types --test src/editor/projectIds.test.ts
npx playwright test e2e/smoke.spec.ts -g "untrusted"
node --experimental-strip-types --test src/editor/renderPageVariants.test.ts
npx playwright test e2e/canvasFrame.spec.ts e2e/workflows.spec.ts e2e/smoke.spec.ts
node --experimental-strip-types scripts/benchmark-canvas-documents.mjs
npm test
npm run test:coverage
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit
npm run test:e2e
npx prettier --check <changed-files>
git diff --check
```

## 5. Reuse pointers

- **الواجهة التي يعاد استخدامها:** تبقى `renderPageHtml(project, node, mode, page, precomputedCss)` متوافقة. لا يتغير محتوى `PREVIEW_SCRIPT` ولا `EDITOR_SCRIPT`.
- **الملفات التي لا تُمس:** `src/components/useCanvasMessages.ts`، `src/components/canvasFrameRole.ts`، `src/editor/renderBlocks.ts`. لا يحتاج `src/editor/projectJson.ts` إلى تعديل؛ يبقى caller لـ`reserveProjectIds`.
- **الحدود:** يبقى `src/editor/sanitize.ts` المصدر الوحيد لـ`MAX_TREE_DEPTH`.
- **خط الأساس المطلوب قبل أول تعديل:** `npm test`، `npm run test:coverage`، `npm run lint`، `npx tsc -b`، `npm run build`. خط Phase 1 المسجل: 538/538، 97.21/84.78/94.68، lint exit 0 مع 6 تحذيرات، TypeScript/build خضراء.
- **المهمة التالية:** إنشاء `docs/superpowers/plans/2026-12-12-phase-2-performance-ux.md` من هذه المواصفة، ثم B1 بــTDD.
- **أول RED:** اختبار collision في `src/editor/projectIds.test.ts` يثبت أن `createId()` يعيد `n_1` المملوك للعقدة عند العمق 64.
- **rollback:** تقيس كل B task قبل وبعد. تشغل البوابات الكاملة قبل إعلان اكتمال المرحلة.

## 6. Not verified

- **زمن UX في المتصفح بعد التحسين:** لم يُقَس بعد. browser trace/paint يحتاج phase منفصلة.
- **انخفاض iframe parsing أو DOM memory:** لم يُقَس؛ Phase 2 لا تزيل iframe ولا توعد بذلك.
- **Remote CI والـproduction image:** لم يُشغَّلا؛ التغييرات غير committed.
- **Clean checkout:** لم يُختبر؛ المالك منع commit حتى الآن.
- **سلوك الإشعار بالعربية RTL مع `projectTrusted=false` بعد التغيير:** يثبت عبر E2E في B3، ولم يُنفّذ بعد.
- **Byte identity بعد refactor:** تحتاج renderer test جديدًا وbenchmark؛ لم يُنفّذ بعد.
- **أثر extraction السكربتات على CSP:** `csp:check` بعد B2 هو الدليل المطلوب؛ لم يُنفّذ بعد.
