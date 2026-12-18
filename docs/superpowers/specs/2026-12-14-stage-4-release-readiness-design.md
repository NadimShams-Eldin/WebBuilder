# تصميم Stage 4 — جاهزية الإصدار وإكمال نموذج الثقة

> **الحالة:** اعتمد المالك التصميم في **2026-12-14** بعد اكتمال builder check وحسم سؤالاه. التنفيذ يتبع الخطة التنفيذية المرتبطة.
> **الفرع:** `feat/a11y-editor-chrome-2026-12-12`
> **HEAD وقت الكتابة:** `e52ad79`
> **سجل الأدلة النهائي المقترح:** `docs/PROJECT_REVIEW-2026-12-14.md`

## 1. State header

- **المشروع:** `D:\ForWork\Ai-Work\Qatma\WebBuilder`
- **الفرع:** `feat/a11y-editor-chrome-2026-12-12`
- **HEAD:** `e52ad79` (`fix(a11y): the editor chrome keeps its text readable in both themes`)
- **حالة Git وقت الكتابة:** شجرة dirty مشتركة؛ `git status --short --untracked-files=all` أعاد `total=76`، منها `M=58`, `AM=1`, `??=17`.
- **الحالة الموروثة الحساسة:** `AM src/editor/projectIds.ts`; الـindex فيه نسخة أولية والملف نفسه عليه تعديل لاحق. لا يجوز استخدام `git add -A` أو إسقاط التعديل.
- **الالتزام:** commits وPR مسموحان بقرار المالك. لا merge بلا موافقة منفصلة، ولا force-push أو rebase أو `reset --hard` أو `clean`.
- **قرار المالك الأول:** Stage 4 هي **«جاهزية الإصدار وإكمال نموذج الثقة»**، لا feature جديدة ولا توسيع إلى النشر السحابي.
- **قرار المالك الثاني:** التسليم عبر **Commit + PR** حتى يمكن إثبات remote CI وصورة الإنتاج وclean checkout.
- **من يسأل عن القرارات:** المالك. لا يحتاج التنفيذ إلى قرار منتج إضافي؛ إن تعذر تسجيل الدخول إلى GitHub فهذه مسألة تشغيلية لا تغيّر التصميم.
- **خط الأساس:** سجل Stage 3 المقبول في `docs/PROJECT_REVIEW-2026-12-12.md`: unit `550/550`, coverage `97.24% lines / 85.13% branches / 94.73% functions`, E2E `121/121`, lint exit 0 مع six inherited warnings، وبوابات typecheck/build/CSP/audit خضراء.
- **المصدر المحلي:** `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage3-sdd\final-acceptance\`; لا يُعدّ دليلًا جديدًا إلا بأمر طازج في Stage 4.
- **مراجعة الخطة الحالية (2026-12-16):** عقد `guard.tests.ps1` خضراء بـ`STAGE4_GUARD_TESTS_PASS assertions=42`، وتثبّت أن helper يعزل npm/npx داخل portable Node `22.12.0`؛ قياس Playwright `--list` على Node `22.12.0` أعاد C1–C7 counts `113,117,121,121,121,121,121`، وقياس snapshots بعد `npm ci` أعاد C1–C7 unit counts `535,542,545,549,550,550,550`. هذه helper/plan measurements ليست remote release evidence.
- **حالة `origin/main`:** `git rev-list --count origin/main..HEAD` أعاد `47`، و`git rev-list --count HEAD..origin/main` أعاد `0`. سيضمّ PR commits local الموجودة مسبقًا؛ لا يُعاد كتابة تاريخها.

## 2. لماذا هذه المرحلة الآن

خطة v1 (المراحل 0–14) ومسار UI (U0–U16) مكتملان حسب `README.md` و`docs/ROADMAP.md`. Stage 3 أغلق عقد W1/W2/M12 وافتُتحت لها حدود صريحة. المشروع لا يعرّف Stage 4 مسبقًا، لكن `tasks/BACKLOG.md` يترك أربع فئات قابلة للتنفيذ:

1. ديون جودة معلنة: six lint warnings، three Prettier exceptions، وbaseline branches قديم `85.11%` مقابل `85.13%` المثبت.
2. أجزاء ثقة معلنة `NOT VERIFIED`: الجلسات القديمة، `setProject()`/`loadDemo()`، ورفع SVG المحلي.
3. أدلة release غير مثبتة: remote CI، production image، وclean checkout.
4. PR/CI فعلي غير موجود محليًا؛ `gh auth status` أعاد HTTP 401 لأن keyring token غير صالح.

الهدف من Stage 4 ليس إضافة capability جديدة؛ الهدف أن يصبح ما اعتُبر مقبولًا **قابلًا لإعادة البناء والتسليم من شجرة متتبَّعة**، وأن تُغلق حدود الثقة المجاورة التي بقيت ظاهرة بدل تحويلها إلى ادعاء ضمني.

## 3. الأهداف وغير الأهداف

### 3.1 الأهداف

1. حفظ التغييرات الحالية المقبولة في commits منطقية قابلة للمراجعة، ثم فتح PR واحد للتكامل.
2. محو الديون المعلن: صفر lint warnings، global Prettier أخضر، وبوابة format في CI و`npm run check`.
3. جعل provenance الثقة صريحًا في session المحفوظة: local-created trusted، imported/untrusted false، وlegacy sessions تفشل مغلقةً.
4. جعل أول write بعد `setProject()` و`loadDemo()` موثوقًا ذريًا، تمامًا كما استُصلح import في W2.
5. تطبيق `isSafeAsset()` على رفع SVG المحلي، ومنع إدخاله أو استبداله عبر مدير الأصول.
6. إزالة تكرار `evil-ns.svg` المحلّى في `src/export/site.test.ts` دون تغيير حدود W1.
7. مزامنة `AGENTS.md` و`.ai/rules/*` و`tasks/*` مع القياس النهائي، لا مع أرقام متوقعة.
8. فتح PR وتشغيل remote CI وصورة الإنتاج، ثم التحقق من commit نظيف في clean checkout.
9. إنشاء سجل Stage 4 مستقل لا يغيّر التاريخ المقبول لـStage 3.

### 3.2 غير الأهداف وAnti-goals

- ليس Stage 4 sanitizer شاملًا لـSVG/XML؛ لا CSS/URL/`foreignObject`/XXE ولا browser matrix.
- لا migration تحذف محتوى legacy session؛ تغيّر تفسير الثقة فقط.
- لا dependency جديدة ولا DOM test runner ولا browser matrix ولا حسابات أو backend.
- لا تغيير sandbox أو CSP أو `allow-same-origin` أو scripts المولّدة.
- لا rebase أو squash أو force-push أو merge تلقائي.
- لا تعديل `src/editor/render.ts` أو `src/editor/canvasScripts.ts` خلال behavioral waves في Stage 4؛ يُلتقط hash بعد commits الخط الأساس ويقارن قبل القبول.
- لا redesign أو feature جديدة في UI.
- لا trust تلقائي لمحتوى legacy أو محتوى import؛ لا «زر طمأنة» يرقّي الجلسة دون مراجعة صريحة.
- لا مساس بـ`.superpowers/sdd/**`.

## 4. البدائل التي قيّبت واختير منها

| البديل                                         | ما يغطّيه                                                                     | التكلفة/العيب                                             | القرار              |
| ---------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------- |
| A: Stage 4 = release readiness + trust closure | ديون الجودة، trust envelope، local upload guard، commits/PR/CI/clean checkout | لا headline feature، ويحوّل legacy sessions إلى untrusted | **مختار من المالك** |
| B: DOM/component depth + أوسع a11y matrix      | runner جديد، رحلات keyboard أوسع، browser matrix                              | تبعية وharness جديدان، وأقل مباشرة في release gap         | مرفوض لهذه المرحلة  |
| C: cloud publishing + accounts                 | backend، auth، multi-user publish                                             | تحول معماري كبير قبل تثبيت baseline                       | مرفوض لهذه المرحلة  |

قرار التسليم: **PR تكامل واحد** على الفرع الحالي بدل إعادة كتابة التاريخ. السبب أن `origin/main` متأخر 47 commit عن HEAD؛ تقسيم history إلى stack جديد يحتاج merge/rebase أو push متكرر لا يضيف تحققًا الآن. commits تظل granular داخل PR.

## 5. خريطة التنفيذ والتسلسل

### Wave A — Provenance والـbaseline المقبول

#### A0 — حفظ dirty tree في commits منطقية

**الهدف:** تحويل الشجرة المقبولة من working state غير قابل للمراجعة إلى commits granular، من غير ضياع تاريخ التغييرات.

**قواعد ملزمة:**

1. قبل أول stage، تُحفظ snapshots خارج المستودع في:
   - `git diff --binary` للunstaged diff؛
   - `git diff --cached --binary` للindex؛
   - `git status --short --untracked-files=all`؛
   - `git ls-files --others --exclude-standard`؛
   - hashes القيم السبع المحمية الحالية.
2. لا `git add -A`. كل commit يختار paths/hunks محددة بعد مراجعة diff.
3. يرحَّل `src/editor/projectIds.ts` إلى الـindex بوضوح: لا تُحفظ نسخة الـindex القديمة وحدها ولا يُفقد working-tree diff.
4. artifacts المؤقتة `probe-timeline.mjs` و`timeline-shot.png` لا تدخل commits. تبقى محفوظة محليًا ولا تحذف.
5. كل مسار موروث من الـ74 يربط في `attribution.json` بصف واحد وبـSHA-256 للـbytes وبـGit blob المتوقّع. الموافقة تحفظ hashes في sidecar منفصل `attribution-approval.json`؛ لا يضع أي ملف hash نفسه داخله.
6. لا يغيّر A0 أي سلوك.
7. بعد موافقة المالك، يوضع هذا التصميم وخطة التنفيذ في commit توثيقي مستقل قبل A0، حتى لا ينسب controller تاريخه إلى تغييرات المالك الموروثة.

**تقسيم commits المقترح:**

| Commit                                                                      | Owner                                                                            | Exact path count |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------: |
| `fix(editor): reserve loaded project identifiers`                           | Inherited ID reservation                                                         |                5 |
| `perf(canvas): share one render plan across editor and preview`             | Inherited owner dual-frame work + Wave A recovery + Phase 2 shared render plan   |               30 |
| `fix(a11y): make timeline tracks keyboard operable and prove Tab traversal` | Inherited M12, including the inseparable Stage 3 timeline formatting/title delta |                6 |
| `fix(security): reject scripted SVG in import and export`                   | Inherited W1, including the UTF-16 BOM follow-up                                 |                3 |
| `fix(security): persist imported projects as untrusted`                     | Inherited W2                                                                     |                2 |
| `docs: record Stage 3 security and accessibility evidence`                  | Inherited Stage 3 report, research, plan, and design                             |                4 |
| `docs: reconcile Stage 3 task metadata and governance`                      | Inherited Stage 3 governance and task metadata                                   |               24 |

المجموع `5+30+6+3+2+4+24=74`. كل commit يختار whole paths صريحة، والـCanvas commit يجمع paths المشتركة ذريًا كي يبقى كل intermediate snapshot قابلًا للبناء. لا تُقسّم shared path بالhunk بعد الموافقة؛ يبقى الـowner وprovenance داخل `attribution.md`.

كل intermediate snapshot يمر من profile صريح غير نهائي مشتق من أدنى قيمة مقاسة في C1: unit floor `535`، coverage floor `98.29% lines / 87.36% branches / 95.27% functions`، وE2E inventory المقاس C1 `113`، C2 `117`، C3–C7 `121`. قياسات snapshots بعد `npm ci` هي C1 `535 / 98.29 / 87.36–87.38 / 95.27`، C2 `542 / 98.30 / 87.49–87.52 / 95.31`، C3 `545 / 98.31 / 87.68 / 95.33`، C4 `549 / 98.32 / 87.79–87.81 / 95.35`، وC5–C7 `550 / 98.32 / 87.81–87.83 / 95.36`. range في branches يعكس تذبذب Node 22.12: في C1 ظل covered count عند `3525` بينما تبدّل total بين `4035` و`4034` لأن `persist.ts:39` ظهر أحيانًا كمدخل branch غير مغطّى إضافي؛ ويستخدم الـfloor الحد الأدنى المقاس. C1–C6 تحمل استثناء MDC واحدًا معروفًا؛ commit الحوكمة C7 ينسّق الملف، ولذلك C7 وكل final gate تطلب صفر استثناءات MDC. الـprofile لا يدّعي floor النهائي؛ هو gate للsnapshots C1–C7 فقط، بينما تستخدم waves Stage 4 floor النهائي المنفصل. ملف profiles المعاد بناؤه محفوظ خارج المستودع في `C:\Users\Administrator\AppData\Local\Temp\qatma-stage4-profiles-50463c189de84303bf8460c4fb34d843\profiles.json` وبـSHA-256 `B33A72F274E271408920CE09695B019F3FD5E7EA8D561F4DAD1F7A9F1E1C4971`.

#### A1 — صفر lint warnings

1. في `src/editor/blockInteractions.ts:257` تُزال escapes غير اللازمة داخل character class، مع RED characterization اختياري إن كان السلوك قابلًا للملاحظة.
2. ينتقل `stepOptions()` من `src/components/DesignPanelSections.tsx` إلى pure module جديد، مثل `src/editor/designSteps.ts`، مع tests في `src/editor/designSteps.test.ts`. لا يبقى file يصدّر component وnon-component من file واحد.
3. لا suppression جديدة. شرط القبول: `npm run lint` يخرج بـ0 **و0 warnings**.

#### A2 — global Prettier وبوابة format

1. تُنسَّق آليًا فقط:
   - `e2e/canvasMeasurement.spec.ts` — 295→297 lines وفق قياس Prettier المحلي؛
   - `e2e/typing.spec.ts` — 129→135 lines؛
   - `src/editor/projectJson.test.ts` — 694→699 lines، ويبقى دون 700.
2. لا تضاف أي حالة اختبار إلى `projectJson.test.ts` لأنه عند 699 lines؛ أي اختبار جديد يذهب إلى ملف sibling.
3. `package.json` يضيف:
   - `format`: `prettier --write . && prettier --write --parser markdown ".cursor/rules/*.mdc"`;
   - `format:check`: `prettier --check . && prettier --check --parser markdown ".cursor/rules/*.mdc"`.
4. `npm run check` يشمل `format:check` قبل بقية البوابات.
5. `.github/workflows/ci.yml` يشغّل `npm run format:check` قبل coverage.
6. لا يتغير `package-lock.json` لأن الحزم لا تتغير.

#### A3 — governance sync

تُحدَّث القيم stale فقط بعد القياس النهائي لـStage 4:

- `AGENTS.md`: test count، branches `85.13%` أو أعلى، lint warnings صفر، quick reference للـformat gate.
- `.ai/rules/quality.md` و`.ai/rules/testing.md`: baseline حقيقي، date، command.
- `.ai/rules/project.md` و`.ai/rules/security.md`: نطاق audit متسق مع CI؛ acceptance هو `npm audit --omit=dev`، وfull audit supplemental فقط، مع تمييز النتائج التاريخية عن نتيجة Stage 4.
- `.ai/rules/i18n.md`: dictionaries موثقة في `src/editor/locales/ar.ts` و`src/editor/locales/en.ts`، لا في `src/editor/i18n.ts`.
- `tasks/BACKLOG.md` و`tasks/README.md`: quality baseline، Phase 4 rows، commands.
- `.cursor/rules/project-conventions.mdc` و`.github/instructions/tests.instructions.md` والمؤشرات الأخرى: updates فقط، بلا تكرار قواعد.

لا يُحذف تاريخ Waves A–F أو إغلاق Stage 3.

### Wave B — إكمال نموذج الثقة

#### B1 — trust envelope للجلسات المحفوظة

**السلوك الحالي المرصود:** `parsePersistedSession()` في `src/editor/persist.ts:25-40` يقرأ `trusted` المنقوش ويقبل `true` من session قديمة بلا proof. Stage 3 report سجّل أن legacy session contaminated قد تحتفظ بـ`trusted:true`.

**العقد الجديد:**

1. يضاف `TRUST_SESSION_VERSION = 1` و`trustVersion` إلى envelope المحفوظ.
2. `serializeSession()` يكتب `trustVersion: TRUST_SESSION_VERSION` مع `trusted` الحالية.
3. `parsePersistedSession()` لا يثق بـ`trusted:true` إلا إذا كان `trustVersion === TRUST_SESSION_VERSION`. أي session قديمة بلا metadata تُقرأ `trusted:false`.
4. محتوى legacy session يبقى كاملًا؛ لا يُحذف ولا يُهاجر project schema.
5. `projectTrusted` runtime يبقى boolean؛ لا API عام جديد في هذه المهمة.
6. exported project JSON لا يحمل trust؛ الاستيراد يظل untrusted دائمًا.

**TDD:**

- RED: legacy JSON فيه `trusted:true` بلا `trustVersion` ⇒ load يعيد `trusted:false` مع project محفوظ. يُبنى JSON مباشرة ولا يُستورد constant غير موجود.
- RED: envelope بإصدار غير معروف (`999`) ⇒ `trusted:false`.
- GREEN: local trusted session round-trip يحفظ version literal `1` ويعيد `trusted:true`.
- GREEN: untrusted session round-trip version موجود ويعيد `trusted:false`.

#### B2 — local project أول write موثوق ذريًا

**السلوك الحالي المرصود:** `setProject()` و`loadDemo()` في `src/editor/storeProject.ts:71-93` يستدعيان `commit()` ثم `set({ projectTrusted: true })`. لأن persistence داخل `commit()` يقرأ `get().projectTrusted` بعد patch، قد يحمل أول write قيمة trust القديمة.

**العقد الجديد:**

1. يبقى الاسم العام `setProject()` حفاظًا على API، لكن JSDoc يحدده بوضوح: project أُنشئ محليًا داخل التطبيق، وليس generic untrusted setter.
2. `setProject()` و`loadDemo()` يضعان `projectTrusted: true` **داخل patch الـ`commit()` نفسها** ثم يحذف `set()` اللاحقة.
3. type الـcommit patch يصرّح بـ`projectTrusted?: boolean` بدل الاعتماد على `Record<string, unknown>` وحده.
4. `importProjectJson()` يبقى `projectTrusted:false` داخل patch الاستيراد، ولا تتغير الدالة.
5. `undo`/`redo` لا يرقّيان الثقة تلقائيًا؛ يبدّل project content فقط.

**TDD:**

- local project: يبدأ بـ`reset({ projectTrusted:false })` ثم runtime true + أول JSON محفوظ `trusted:true`.
- demo: يبدأ بـ`reset({ projectTrusted:false })` ثم runtime true + أول JSON محفوظ `trusted:true`.
- import: runtime false + أول JSON محفوظ `trusted:false`.
- failed import: لا project change ولا trust change.
- undo/redo: يبدأ untrusted، ويبقى runtime/stored trust false بعد history updates.

#### B3 — guard لرفع SVG المحلي

**السلوك الحالي المرصود:** `readFileAsAsset()` في `src/editor/assets.ts:252-276` يفحص MIME والحجم ثم يعيد data URL؛ لا يستدعي `isSafeAsset()`.

**العقد الجديد:**

1. بعد نجاح `FileReader.readAsDataURL()`، تُستدعى `isSafeAsset(file.type, src)`.
2. إذا كانت النتيجة false، تُعاد `{ ok:false, error:'unsafe-content' }` ولا يدخل الأصل إلى project.
3. يضيف `AssetError` القيمة `unsafe-content`، وتضيف رسائل `ar` و`en` نصًا واضحًا.
4. `addAsset()` و`replaceAsset()` يستخدمان `readFileAsAsset()`، فيغطي المساران تلقائيًا.
5. SVG benign يبقى مقبولًا؛ PNG/JPEG/GIF/WebP/fonts لا يتغير سلوكها؛ MIME/caps لا تتغير.
6. detector يبقى محددًا بـlocal name=`script` وعائل event handlers الموجودة؛ Stage 4 لا يحوّله إلى SVG/XML sanitizer كامل.

**TDD:**

- hostile SVG UTF-8 عبر حدّ الرفع ⇒ `unsafe-content`، ولا asset في project.
- hostile SVG UTF-16LE BOM ⇒ `unsafe-content`.
- benign SVG ⇒ success.
- benign PNG ⇒ success.
- store-level add/replace test يثبت غياب asset أو بقاء asset القديم عند replacement مرفوض.

### Wave C — PR وrelease evidence

#### C1 — integration PR وrelease candidate

1. بعد A0–A3 وB1–B3، يعمل controller **implementation release candidate (RC)**: commit يحتوي كود Stage 4 والحوكمة، من دون تقرير Stage 4 النهائي.
2. push RC للفرع الحالي، بلا force، ثم فتح PR واحد إلى `main`. title يصف Stage 4 + closure history، وbody يضم:
   - baseline ومصدر كل commit؛
   - نتائج unit/coverage/lint/format/types/build/CSP/audit/E2E؛
   - trust contracts B1–B3؛
   - residual limitations؛
   - مسار `docs/PROJECT_REVIEW-2026-12-14.md` الذي سيُضاف في docs-only final commit. يُحدَّث PR body ليربط التقرير بعد ذلك commit.
3. لا merge تلقائي.
4. `gh auth status` الحالي غير صالح (HTTP 401). إن فشل git/GitHub auth، يتوقف controller عند blocker حقيقي ويطلب من المالك `gh auth login` أو يفتح PR عبر واجهة GitHub؛ لا يُزور CI أو يُكتب success غير حقيقي.

#### C2 — remote CI + clean checkout للـRC

**CI المطلوب بعد push:**

- `check`: format, coverage, lint, types, build, audit, E2E؛
- `image`: build Docker image، serve، shell/assets/CSP header؛
- `policy`: app تحت production CSP في Chromium بلا violation.

الـpolling يربط remote run بالـPR من Actions API، لا من اسم branch فقط: candidate يجب أن يحمل `event=pull_request`، exact head SHA، و`pull_requests[].number` للمعتمد. عند عدة candidates يختار أحدث attempt المطابق ولا يفشل لمجرد وجود غيره.

**Clean checkout محلي للـRC:**

1. clone/fetch من RC إلى مسار جديد:
   `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-clean-rc`، ولا يُستخدم إن كان موجودًا.
2. checkout exact RC SHA، `CI=1`، والتحقق أن port `4321` حر قبل E2E.
3. `npm ci` ثم تشغيل كل quality gates من الـclean checkout.
4. `git status --porcelain` يجب أن يخرج بلا output.
5. فحص Docker المحلي اختياري وتحصيلي: إن توفّر، build + serve + `node scripts/check-csp.mjs http://localhost:8080`. عدم توفر Docker محليًا لا يحجب قبول Stage 4 ما دام remote `image` و`policy` jobs خضراء.

**عدم الاكتفاء بـCI:** تقرير Stage 4 يسجل RC run URL وrun ID وjob names وحالة كل job. يسجل سجل Stage 4 الخارجي الدليل المقابل للـfinal PR head. «PR موجود» لا يعني «CI green».

#### C3 — تقرير Stage 4، المراجعة، وPR-head النهائي

1. بعد نجاح RC jobs، يُنشأ `docs/PROJECT_REVIEW-2026-12-14.md` ويضم:
   - state header؛
   - ledger per task؛
   - RED/GREEN evidence؛
   - fresh matrix بالأرقام الحرفية؛
   - RC SHA وPR URL وCI run IDs وclean-checkout evidence؛
   - residuals؛
   - rollback؛
   - verdict منفصل عن `VERIFIED`.
2. يثبت التقرير implementation evidence للـRC SHA. لا يدّعي نتيجة CI لSHA يحتوي التقرير نفسه، لأن تضمين run ID داخل commit يغيّر SHA ويبدأ مرجعية ذاتية مستحيلة.
3. Stage 3 report يبقى تاريخًا ولا يُعاد كتابته عدديًا.
4. تُراجع Standards + Spec مستقلة قبل ضبط verdict التقرير.
5. يُcommit التقرير وحده على RC كـ**docs-only final commit**، ثم push.
6. ينتقل الـPR head إلى docs-only SHA. يجب أن تكون jobs `check` و`image` و`policy` خضراء لهذا SHA، ويُعاد clean checkout في مسار جديد `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-clean-final` مع `CI=1`، والتحقق أن port `4321` حر. يبقى دليل final-head CI/clean checkout في GitHub PR metadata وفي `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\progress.md`، لأن التقرير نفسه لا يستطيع احتواء نتيجته دون تحديث دائري.
7. القبول النهائي يشترط: RC evidence داخل التقرير + final PR-head CI أخضر + final PR-head clean checkout أخضر. الفارق بين RC وfinal head يقتصر على تقرير Stage 4.
8. rollback لكل commit: `git revert <sha>`؛ rollback للـworking tree: `git restore --source=<sha> -- <paths>`. لا reset hard ولا clean.

## 6. Impact map

| Entry point                                          | Consumers                            | Invariant affected                          | Tests                         | Files likely touched                                     |
| ---------------------------------------------------- | ------------------------------------ | ------------------------------------------- | ----------------------------- | -------------------------------------------------------- |
| `parsePersistedSession()` / `loadPersistedSession()` | `src/editor/store.ts:220`            | legacy session لا يُمنح trust بلا metadata  | `persist.test.ts`             | `persist.ts`, `persist.test.ts`                          |
| `serializeSession()`                                 | `savePersistedSession()`             | كل session جديدة تحمل envelope version      | `persist.test.ts`             | `persist.ts`                                             |
| `commit()` / `persistProject()`                      | project/import/store slices          | first write يقرأ trust بعد patch            | `store.test.ts`               | `store.ts`, `storeProject.ts`, `storeIo.ts`              |
| `setProject()`                                       | `menuBarDeps.ts` new-project command | local-only,true ذريًا                       | `store.test.ts`               | `store.ts`, `storeProject.ts`, `menuBarDeps.ts`          |
| `loadDemo()`                                         | menu/demo flows                      | true ذريًا                                  | `store.test.ts`               | `storeProject.ts`                                        |
| `readFileAsAsset()`                                  | `addAsset()`, `replaceAsset()`       | hostile SVG لا يدخل                         | `assets.test.ts`, store tests | `assets.ts`, `assets.test.ts`, `storeAssets.ts`, locales |
| `isSafeAsset()`                                      | import/export/upload                 | يبقى detector محدودًا بـlocal name=`script` | asset/export tests            | `assets.ts`                                              |
| `stepOptions()`                                      | DesignPanelSections                  | numeric ordering/cap لا يتغير               | new pure-module test          | `designSteps.ts`, `DesignPanelSections.tsx`              |
| package scripts / CI                                 | local/CI                             | format gate موجود                           | CI run                        | `package.json`, `.github/workflows/ci.yml`               |

**ملفات محمية بعد commits الخط الأساس:** `src/editor/render.ts`, `src/editor/canvasScripts.ts`, `src/components/useCanvasMessages.ts`, `src/components/canvasFrameRole.ts`، ومحتوى `EDITOR_SCRIPT`/`PREVIEW_SCRIPT`/`CAROUSEL_SCRIPT_BODY`. أي تغيير في behavioral waves يوقف التنفيذ حتى مراجعة صريحة.

## 7. Verification trail

### 7.1 Baseline

```powershell
git status --short --untracked-files=all
git branch --show-current
git rev-parse --short HEAD
git diff --binary > <temp>\stage4-unstaged-before.patch
git diff --cached --binary > <temp>\stage4-index-before.patch
npm test
npm run test:coverage
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit --omit=dev
npm run test:e2e
npx prettier --check .
git diff --check
```

### 7.2 Focused RED/GREEN

```powershell
node --experimental-strip-types --test src/editor/persist.test.ts src/editor/store.test.ts src/editor/assets.test.ts
node --experimental-strip-types --test src/editor/designSteps.test.ts
npx playwright test e2e/timeline.spec.ts
```

### 7.3 Full acceptance

```powershell
npm run format:check
npm test
npm run test:coverage
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit --omit=dev
npm run test:e2e
git diff --check
```

`npm audit --omit=dev` هو acceptance gate المتفق عليه ويطابق CI. يمكن تسجيل `npm audit` الكامل كدليل محلي supplemental، لكنه لا يحل محل gate المعتمد.

### 7.4 Release evidence

#### RC

```powershell
git push -u origin feat/a11y-editor-chrome-2026-12-12
gh pr create --base main --head feat/a11y-editor-chrome-2026-12-12 --fill
gh pr view --repo NadimShams-Eldin/WebBuilder --json state,number,baseRefName,headRefName,headRefOid,url,isDraft,mergedAt
# capture and assert number > 0, then use it as the only PR-number input
# guarded helper: select exact-SHA PR run, then assert run ID/attempt/PR binding/jobs
Wait-GitHubPullRequestRun -Sha <rc-sha> -PrNumber <pr-number> -Repository NadimShams-Eldin/WebBuilder -TimeoutMinutes 30
Assert-GitHubPullRequestRun -RunId <run-id> -Sha <rc-sha> -PrNumber <pr-number> -Repository NadimShams-Eldin/WebBuilder

git clone --branch feat/a11y-editor-chrome-2026-12-12 <remote-url> C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-clean-rc
git -C C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-clean-rc checkout <rc-sha>

# inside the fresh clean checkout, with CI=1 and port 4321 asserted free
npm ci
npm run format:check
npm test
npm run test:coverage
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit --omit=dev
npm run test:e2e
git status --porcelain

# optional local supplement
docker build -t qitma:stage4 .
docker run -d --name qitma-stage4 -p 8080:80 qitma:stage4
node scripts/check-csp.mjs http://localhost:8080
```

#### Final PR head بعد docs-only report commit

```powershell
git push
# guarded helper: select exact final-SHA PR run, then assert run ID/attempt/PR binding/jobs
Wait-GitHubPullRequestRun -Sha <final-head-sha> -PrNumber <pr-number> -Repository NadimShams-Eldin/WebBuilder -TimeoutMinutes 30
Assert-GitHubPullRequestRun -RunId <run-id> -Sha <final-head-sha> -PrNumber <pr-number> -Repository NadimShams-Eldin/WebBuilder

git -C C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-clean-final fetch origin
git -C C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-clean-final checkout <final-head-sha>

# inside the fresh clean checkout, with CI=1 and port 4321 asserted free
npm ci
npm run format:check
npm test
npm run test:coverage
npm run lint
npx tsc -b
npm run build
npm run csp:check
npm audit --omit=dev
npm run test:e2e
git status --porcelain
```

يسجل `C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\progress.md` معرف RC، ومعرف final head، وروابط CI، ونتيجة clean checkout لكل منهما. لا يُعتمد success قبل رؤية output الحاسم لكل command.

## 8. Reuse pointers

- **Session boundary:** استخدم `parsePersistedSession()`, `serializeSession()`, `savePersistedSession()`, `loadPersistedSession()` في `src/editor/persist.ts`؛ لا تكتب parser موازيًا.
- **Atomic write:** `commit()` ثم `persistProject()` في `src/editor/store.ts`; ضع trust في patch، لا بعد commit.
- **Import boundary:** `importProjectJson()` في `src/editor/storeIo.ts`; لا تغيّر دلالات W1/W2 إلا بتقوية واضحة.
- **Asset boundary:** `isSafeAsset()` في `src/editor/assets.ts`; `readFileAsAsset()` حد الرفع الجديد، ويستخدمها `addAsset()` و`replaceAsset()`.
- **Canvas invariants:** لا تغيّر ملفات renderer أو canvas scripts المحمية بعد A0؛ استخدم مقارنة hashes و`npm run csp:check`.
- **Evidence helper:** استخدم `Export-Stage4IndexSnapshot` للـfresh snapshots و`Invoke-Stage4SnapshotGate -Profile intermediate|final` للوحدة/coverage/lint/format/types/build/CSP/audit/E2E؛ مرّر ordinary وMDC Prettier exceptions كقائمتين exact منفصلتين، وC7/final يتطلبان صفرًا في القائمتين؛ استخدم `Select-Stage4PullRequestRun` و`Assert-Stage4PullRequestBinding` لربط remote run بالـPR.
- **Formatting:** استخدم Prettier الخاص بالمشروع؛ يبدأ format gate بالأمر `npm run format:check`.
- **الخطة التنفيذية المعتمدة:** نفّذ `docs/superpowers/plans/2026-12-14-stage-4-release-readiness.md` task-by-task مع RED/GREEN ومراجعة الحدود وrollback لكل commit.
- **أول task بعد الخطة:** Task 1 يجمّد inherited state ويلتقط snapshots، ثم Task 2 يبني attribution matrix؛ لا تعديل كود الإنتاج قبل اعتماد نسبة التغييرات إلى commits.

## 9. الانحرافات والمخاطر المتبقية

| القرار/المخاطرة                      | السبب                                                 | الحالة                    | السؤال/الإجراء الدقيق                                                            |
| ------------------------------------ | ----------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------- |
| PR كبير يتضمن 47 commit سابقة        | `origin/main` متأخر والbranch غير متفرّع              | قراري                     | اترك history granular؛ لا rebase/squash/force                                    |
| `gh` token غير صالح                  | keychain account يرجع HTTP 401                        | بانتظار المالك عند الوصول | `gh auth login` أو إنشاء PR من GitHub UI                                         |
| legacy sessions تصبح untrusted       | لا proof يميّز local من contaminated old session      | fail-closed قراري         | إبقاء المحتوى وإظهار untrusted؛ لا silent trust                                  |
| `projectJson.test.ts` يصبح 699 lines | formatting يزيد 5 lines                               | قراري                     | لا تضاف cases إليه؛ حد 700 لا يُخالف                                             |
| dirty tree مختلط                     | Phase 2 + M12 + W1/W2 + owner changes                 | قرار نطاق                 | A0 path attribution + per-path hashes + snapshots؛ لا تضاف كل الملفات دفعة واحدة |
| approval self-hash                   | hash لملف لا يمكن أن يحتوي hash نفسه                  | قرار توثيقي               | sidecar مستقل يحمل hashes بعد الموافقة                                           |
| `AM projectIds.ts`                   | index وworking tree يختلفان                           | inherited                 | stage النسخة النهائية في commitها فقط، بعد diff review                           |
| audit scope                          | الـspec القديم ذكر full audit وCI المعتمد omit=dev    | حسم                       | acceptance/CI gate هو `npm audit --omit=dev`; full audit supplemental فقط        |
| branch coverage يتذبذب 0.02%         | Node 22.12 بدّل branch denominator بين 4035/4034 لـC1 | قياس موثق                 | intermediate floor = أدنى قيمة مقاسة 87.36، مع تسجيل actual لكل run              |
| local artifacts غير متتبعة           | probe/screenshot لا تثبت سلوك المنتج                  | قراري                     | إبقاءها untracked محليًا؛ لا commit ولا delete                                   |
| W1 يبقى detector محدودًا             | Stage 4 ليس مشروع sanitizer                           | حد صريح                   | إبقاء صياغة حدود W1 في التقرير                                                   |
| no merge                             | PR acceptance لا يساوي merge authorization            | قرار المالك               | owner merge بعد review/CI إن أراد                                                |
| remote/CI evidence غير موجود بعد     | push لم يحدث                                          | not verified              | C1/C2 بعد baseline commit                                                        |
| تقرير RC لا يغطي final head          | تضمين نتيجة final داخل التقرير يغيّر SHA              | قرار توثيقي               | يوثّق التقرير RC؛ يسجل final-head ledger خارج التقرير                            |
| source worktree قد يبقى غير نظيف     | artifacts المستبعدة untracked                         | not a release failure     | clean checkout status هو معيار tracked tree                                      |

## 10. Not verified

- **Remote CI وصورة الإنتاج:** لم يعملا في هذه الجلسة. ما ثبت الآن هو `origin/main..HEAD=47` وأن `gh auth status` أعاد HTTP 401.
- **Final Standards/Spec review للنسخة المصححة:** لم يُعَد بعد بعد revisions dated `2026-12-16`؛ يجب أن ينتهي كل reviewer بـPASS قبل Task 1.
- **Clean checkout:** لم يُستنسخ commit Stage 4 بعد؛ المسار المقترح فقط.
- **Docker محلي:** فحصه اختياري وتحصيلي. يعتمد قبول Stage 4 على remote `image` و`policy` jobs، لا على توفّر Docker على جهاز controller.
- **أعداد Stage 4:** لا أرقام نهائية؛ تُشتق من commands الطازجة.
- **سلوك الثقة بعد B1–B3:** لم يُنفّذ بعد؛ العقد هنا، لا implementation.
- **رفع الملف في المتصفح:** لم يُختبر file picker في Chromium؛ unit boundary وCI E2E سيحددان النطاق، ولا يُدّعى manual UX بدون probe.
- **سلامة SVG الشاملة:** غير مثبتة ولا هدف.
- **مصفوفة المتصفحات:** خارج النطاق.
- **النشر السحابي والحسابات:** خارج النطاق.
- **DOM component runner:** خارج النطاق.
- **تغييرات CSP/sandbox:** خارج النطاق.
- **أداء UX بعد Phase 2:** generator benchmark لا يثبت LCP/TBT أو ذاكرة DOM.

## 11. معايير القبول

1. A0 يحفظ كل change مقبول في سبعة commits granular؛ لا change behavior، ولا lost diff، ولكل مسار من الـ74 raw SHA-256 وGit blob معتمد.
2. `npm run lint` exit 0 و0 warnings.
3. `npm run format:check` exit 0؛ الفحص العام يغطي ordinary files، وفحص Markdown-parser يغطي `.cursor/rules/*.mdc` صراحةً.
4. `npm run check` وCI يشملان format gate.
5. legacy session with `trusted:true` but no version loads untrusted، مع بقاء content.
6. local project وdemo:first persisted write `trusted:true`; import first write `trusted:false`.
7. local upload of hostile SVG UTF-8 وUTF-16LE BOM مرفوض؛ benign SVG/PNG مقبول.
8. يبقى W1 detector محدودًا بعقده الحالي؛ لا يدّعي سلامة SVG شاملة.
9. unit/coverage/typecheck/build/CSP/`npm audit --omit=dev`/E2E خضراء، والتغطية لا تقل عن `97.24/85.13/94.73`.
10. protected hashes unchanged during Stage 4 behavioral waves.
11. PR open إلى main؛ run محدد بالـexact SHA و`pull_requests[].number`، وكل jobs (`check`, `image`, `policy`) خضراء على RC، ثم على final PR head، مع run evidence في metadata وسجل Stage 4 الخارجي.
12. clean checkout يمر بكل gates لكل من RC وfinal PR head، وتخرج `git status --porcelain` بلا output في الحالتين.
13. `docs/PROJECT_REVIEW-2026-12-14.md` يميّز VERIFIED/NOT VERIFIED، ويوثّق RC evidence، ويحمل rollback؛ final-head evidence موثّق خارج التقرير لتفادي المرجعية الذاتية.
14. مراجعة Standards + Spec مستقلة بلا Critical/Important open.
15. لا force-push أو rebase أو merge أو clean أو `reset --hard` أو تغيير dependencies؛ artifacts المستبعدة لا تضيع.

## 12. Builder check resolution

أعاد builder check سؤالين تقنيين. حسم controller كالتالي، ولا يحتاجان قرار منتج من المالك:

1. **تسلسل الدليل:** التقرير يوثّق RC SHA ونتائجه. بعد commit التقرير وحده، يجب أن يمر PR head النهائي عبر CI وclean checkout ويُسجَّل خارجهما في GitHub PR metadata و`C:\Users\Administrator\AppData\Local\Temp\opencode\qatma-stage4-sdd\progress.md`. لا يدّعي التقرير نتيجة لا يستطيع تضمينها دون تغيير SHA الذي تصفه.
2. **Docker:** remote `image` و`policy` jobs شرطان للقبول. Docker المحلي supplement اختياري؛ تعذّره لا يحجب الحكم.

يبقى قراران تشغيليان لا يغيران التصميم:

- إن بقي `gh` token غير صالح، يعيد المالك المصادقة أو ينشئ controller الـPR من GitHub UI.
- merge قرار منفصل بعد نجاح CI ومراجعة الـPR؛ Stage 4 لا ينفّذه.

## 13. Reuse and cleanup rules

- لا تُحذف `probe-timeline.mjs` ولا `timeline-shot.png` ضمن Stage 4.
- لا تُحذف components أو files أو docs من دون موافقة المالك.
- لا تُكتب أدلة خارج تقرير Stage 4 والسجل الخارجي المعتمد؛ تبقى artifacts المؤقتة تحت Temp المعتمد.
- يبقى تقرير Stage 3 وسجله الخارجي تاريخًا سابقًا. ويصبح تقرير Stage 4 والسجل الخارجي الجديد المرجعين الأساسيين لأدلة Stage 4.
