# Task A3: ترقية Vite وإغلاق ثغرة audit

| Field            | Value                                                                        |
| ---------------- | ---------------------------------------------------------------------------- |
| **ID**           | `A3`                                                                         |
| **Status**       | `[x]`                                                                        |
| **Evidence**     | Commit: `70c4792`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | Critical                                                                     |
| **Size**         | S                                                                            |
| **Dependencies** | None                                                                         |
| **Branch**       | `hotfix/a3-vite-audit`                                                       |

**Goal:**
إغلاق الثغرة الأمنية العالية الوحيدة في `npm audit` عبر ترقية Vite إلى إصدار مُصلَّح، مع إثبات أن الاختبارات والبناء لم تتأثر.

**Current State:**
`npm audit` يعرض ثغرة high في Vite 8.3.2 (المثبّت فعليًا)، والإصلاح متاح عبر `npm audit fix` إلى 8.4.1. `package.json` يسمح بـ `^8.3.0` لكن `package-lock.json` يثبّت 8.3.2.

```json
// package.json — 29-38
"devDependencies": {
  "@types/node": "^24.13.3",
  "@types/react": "^19.2.18",
  "@types/react-dom": "^19.2.7",
  "@vitejs/plugin-react": "^6.1.1",
  "oxlint": "^1.81.0",
  "prettier": "^3.9.9",
  "typescript": "~6.0.2",
  "vite": "^8.3.0"
}
```

```text
vite  8.3.0 - 8.3.2
Severity: high
fix available via `npm audit fix`
1 high severity vulnerability
```

**Baselines:**

- Security: 1 high advisory (Vite/launch-editor).
- Build: 481.31 kB JS / 140.89 kB gzip + 97.99 kB ZIP chunk; 93 modules; 676ms.
- Tests: 194/194. Lint: 0. Type errors: 0 (non-strict).

**Scope:**

```
MODIFY  package.json
MODIFY  package-lock.json
```

**Implementation:**

1. شغّل `npm install -D vite@^8.4.1` (أو `npm audit fix`) وحدّث `package-lock.json` فقط بالحد الأدنى.
2. تحقق من `npm audit` → يجب أن يصبح 0 vulnerabilities.
3. شغّل `npm test` و`npm run lint` و`npx tsc -b` و`npm run build`.
4. قارن أحجام الحزمة قبل/بعد وسجّل الفرق في وصف PR.
5. لا تغيّر إعدادات Vite أو سلوك التطبيق في هذه المهمة.

**Testing Requirements:**

- [ ] `npm audit` يعرض 0 vulnerabilities.
- [ ] `npm test` 194/194 (أو أكثر) ناجح.
- [ ] `npm run build` ينتج نفس البنية (index + zip chunk + CSS).
- [ ] `npm run dev` يفتح التطبيق بلا أخطاء console.

**Acceptance Criteria:**

- [ ] Vite ≥ 8.4.1 في `package-lock.json`.
- [ ] لا ثغرات high/critical في `npm audit`.
- [ ] البناء والاختبارات واللينت والأنواع تمر.
- [ ] لا تغيير في كود التطبيق.
- [ ] `package.json`/`package-lock.json` منسقان (lockfile ليس هدف Prettier).

**Risk & Rollback:**

- **Risk:** إصدار Vite الجديد قد يغيّر سلوك HMR أو تحسين البناء؛ اختبر `npm run dev` و`npm run build`.
- **Rollback:** `git revert` للـ commit، أو `npm install -D vite@8.3.2` واستعادة lockfile السابق.
- **Side effects:** لا شيء على كود المصدر.

**Verification Commands:**

```bash
npm audit
npm test
npm run lint
npx tsc -b
npm run build
npm run dev
```
