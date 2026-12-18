# Task C4: تحديث التوثيق بعد التدقيق

| Field            | Value                                                                        |
| ---------------- | ---------------------------------------------------------------------------- |
| **ID**           | `C4`                                                                         |
| **Status**       | `[x]`                                                                        |
| **Evidence**     | Commit: `51420b0`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | Medium                                                                       |
| **Size**         | S                                                                            |
| **Dependencies** | A1, A2, A3, B1, B2, C1, C3                                                   |
| **Branch**       | `chore/c4-refresh-project-docs`                                              |

**Goal:**
إزالة الادعاءات القديمة أو المضللة من التوثيق: «iframe معزول» للكانفا، «بدون سلوكيات»، «Node 20»، و«Prettier كأداة جودة» بلا بوابة. يجب أن يعكس README والخطة وسجل القرارات ودليل الوكلاء الحالة الفعلية بعد A1–A3/B2/C1/C3، وأن يوثّق نتائج التدقيق وروابط الـ backlog.

**Current State:**
`README.md` يقول إن v1 «بدون سلوكيات» رغم وجود التفاعلات، ويصف الكانفا بأنها «iframe معزول» رغم `allow-same-origin`، ويذكر Prettier كأداة جودة بلا بوابة تنسيق. `docs/UI_REDESIGN.md` ما زال «خطة مُقترحة بانتظار موافقة المستخدم» رغم اكتمال U0–U16. `docs/ROADMAP.md` يكرر «iframe معزول».

```md
<!-- README.md — 14 -->

- القطع الأساسية: تخطيط + محتوى + تفاعل (بدون سلوكيات في v1)
```

```md
<!-- README.md — 113 -->

كانفا داخل `iframe` معزول تُحقن فيه مخرجات المولّد عبر `srcdoc`...
```

```md
<!-- docs/UI_REDESIGN.md — 6 -->

- الحالة: خطة مُقترحة بانتظار موافقة المستخدم قبل التنفيذ
```

```md
<!-- docs/ROADMAP.md — 17 -->

| 2 | الكانفا الأساسية | عرض الشجرة داخل iframe معزول |
```

**Baselines:**

- 15 نوع عنصر فعليًا: 5 تخطيط + 7 محتوى + 3 تفاعل (وليس 16).
- بعد A1: عارض المشاركة بلا `allow-same-origin`؛ كانفا المحرّر تحتفظ به للقياس (دين تقني).
- Node 22.12+ بعد B2؛ تغطية وبوابة E2E بعد B2/C1.
- 194 اختبار وحدة، 0 مكوّنات، E2E بعد C1.

**Scope:**

```
MODIFY  README.md
MODIFY  docs/UI_REDESIGN.md
MODIFY  docs/ROADMAP.md
MODIFY  docs/DISCUSSIONS.md
MODIFY  .ai/rules/quality.md
MODIFY  .ai/rules/security.md
MODIFY  .ai/rules/deployment.md
MODIFY  AGENTS.md
```

**Implementation:**

1. في `README.md`:
   - غيّر سطر «بدون سلوكيات في v1» إلى وصف يشمل **15 نوعًا** (5 تخطيط + 7 محتوى + 3 تفاعل) والحركات/التفاعلات.
   - استبدل «itext `iframe` معزول» بـ «iframe sandbox» ووضّح: عارض المشاركة معزول (بلا `allow-same-origin`)، وكانفا المحرّر تحتفظ به لأن قياس الأدلة يقرأ `contentDocument`؛ إزالته Future Work.
   - حدّث قسم التشغيل: Node.js **22.12+**، وأضف `npm run test:coverage` و`npm run test:e2e` (بعد B2/C1).
   - غيّر وصف Prettier إلى «مُهيّأ؛ بوابة التنسيق تُضاف في D1» بدل ادعاء أنها بوابة قائمة.
   - أضف رابطًا إلى `tasks/BACKLOG.md` كمرجع لخط الأساس والأولويات.
2. في `docs/UI_REDESIGN.md`: غيّر سطر الحالة إلى «مكتمل (U0–U16)» مع تاريخ التحديث 2026-12-02، وأضف سطرًا أن U15/U16 منفذان.
3. في `docs/ROADMAP.md`: صحّح وصف المرحلة 2 إلى «iframe sandbox» مع نفس التوضيح، وأضف قسمًا قصيرًا «ما بعد v1» يذكر تدقيق 2026-12 ونتائجه (2 Critical، 7 High) ورابط الـ backlog.
4. في `docs/DISCUSSIONS.md`: أضف جلسة جديدة بتاريخ 2026-12-02 تسجل:
   - اكتشاف XSS من `#q=` بسبب قيم CSS/الثيم الخام وsandbox المتساهل.
   - فشل الحفظ الصامت عند امتلاء `localStorage`.
   - ثغرة Vite وعدم تفعيل strict وعدم فحص أنواع الاختبارات.
   - قرار: موجات A–D في `tasks/BACKLOG.md`، وعدم حذف المكونات غير المستخدمة قبل موافقة المالك.
5. في `.ai/rules/quality.md`: حدّث سطر TypeScript إلى «strict مفعّل (B1)»، وسطر الاختبارات إلى «tsconfig.test.json (B1) + بوابة تغطية (B2)».
6. في `AGENTS.md`: أزل عبارة «strict TypeScript is the target (task B1)» واستبدلها بأن strict مفعّل ويشمل الاختبارات، وأضف `npm run test:coverage` و`npm run test:e2e` إلى Quick Reference بعد B2/C1. لا تذكر `format:check` قبل D1.
7. في `.ai/rules/security.md`: استبدل قسم «Current Gaps (fix in Wave A)» بقسم «Verified Controls (2026-12)» يوضح أن تعقيم CSS/الثيم وURL، وعزل عارض المشاركة، وفحص `event.source`، ومعالجة حصة التخزين، وثغرة Vite أُغلقت مع اختباراتها. لا تحذف القسم دون بديل.
8. في `.ai/rules/deployment.md`: حدّث مراحل CI إلى `npm ci` → `npm run test:coverage` → `npm run test:e2e` → `npm run lint` → `npm run format:check` (بعد D1) → `npx tsc -b` → `npm run build`، وأزل عبارة «Add coverage… in tasks B2 and C1».
9. لا تغيّر كود المصدر أو الأوامر نفسها؛ هذه مهمة توثيق فقط.

**Testing Requirements:**

- [ ] README لا يحتوي «بدون سلوكيات» ولا «16 نوعًا» ولا «Node 20».
- [ ] README يذكر 15 نوعًا وNode 22.12+ والعارض المعزول وقيود الكانفا.
- [ ] `UI_REDESIGN.md` حالته «مكتمل (U0–U16)».
- [ ] `ROADMAP.md` لم يعد يصف الكانفا بـ«iframe معزول» بلا توضيح.
- [ ] `DISCUSSIONS.md` يحتوي جلسة 2026-12-02 مع القرارات.
- [ ] `.ai/rules/quality.md` يطابق B1/B2.
- [ ] `.ai/rules/security.md` لم يعد يصف الثغرات المُغلقة كأخطاء حالية.
- [ ] `.ai/rules/deployment.md` يطابق مراحل CI بعد B2/C1 (مع الإشارة إلى بوابة D1 مستقبلًا).
- [ ] `AGENTS.md` يذكر strict المفعّل وأوامر التغطية وE2E الفعلية.
- [ ] لا روابط مكسورة إلى `tasks/BACKLOG.md`.

**Acceptance Criteria:**

- [ ] كل ادعاء في التوثيق يطابق الكود بعد A1–A3/B2/C1/C3.
- [ ] لا تغيير في كود المصدر أو الاعتماديات.
- [ ] الملفات المعدلة منسقة: `npx prettier --check` يمر عليها.
- [ ] `npm test` و`npm run lint` و`npx tsc -b` تمر (للتأكد من عدم كسر شيء).
- [ ] لا حذف لأي مكوّن أو خطة قديمة؛ التصحيح إضافة/تحديث فقط.

**Risk & Rollback:**

- **Risk:** التوثيق قد يسبق D1/D2/D3 فيذكر أشياء لم تُنفذ؛ اقتصر على ما أكملته A1/B2/C1/C3، وأشر إلى المهام المتبقية صراحةً.
- **Risk:** `DISCUSSIONS.md` سجل تاريخي؛ لا تعدّل الجلسات القديمة، أضف جلسة جديدة فقط.
- **Rollback:** `git revert` للـ commit؛ لا تأثير على الكود.
- **Side effects:** قد يتعارض مع D1 الذي يعيد تنسيق Markdown؛ نفّذ D1 بعده أو أعد التنسيق.

**Verification Commands:**

```bash
npx prettier --check README.md docs/UI_REDESIGN.md docs/ROADMAP.md docs/DISCUSSIONS.md AGENTS.md .ai/rules/quality.md .ai/rules/security.md .ai/rules/deployment.md
npm test
npm run lint
npx tsc -b
```
