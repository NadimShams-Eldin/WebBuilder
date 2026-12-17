# Task C2: فصل حزمة المحرّر عن حزمة العارض

| Field            | Value                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| **ID**           | `C2`                                                                                                |
| **Status**       | `[x]`                                                                                               |
| **Evidence**     | Commits: `18717ca`, `281acff`, `bb253be`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | Medium                                                                                              |
| **Size**         | S                                                                                                   |
| **Dependencies** | A1, C1                                                                                              |
| **Branch**       | `refactor/c2-lazy-site-viewer`                                                                      |

**Goal:**
منع زائر رابط المشاركة من تحميل المحرّر كاملًا، ومنع المحرّر من تحميل كود العارض. يُحقَّق ذلك بتحويل `App` و`SiteViewer` إلى تحميل كسول في `main.tsx`، مع إبقاء نقطة الدخول صغيرة.

**Current State:**
`main.tsx` يستورد `App` و`SiteViewer` استيرادًا ثابتًا. لذلك أي زائر لـ `/#q=` يحمّل حزمة المحرّر (481.31 kB) قبل أن يرى العارض، وأي محرّر يحمّل كود العارض.

```tsx
// src/main.tsx — 1-15
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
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

**Baselines:**

- Build: `index-*.js` = 481.31 kB (140.89 kB gzip)، `zip-*.js` = 97.99 kB (29.46 kB gzip)، CSS = 38.57 kB.
- `App.tsx` default export موجود؛ `SiteViewer` named export.
- E2E من C1 يغطي المسارين.

**Scope:**

```
MODIFY  src/main.tsx
```

**Implementation:**

1. في `src/main.tsx` استبدل الاستيرادين الثابتين بـ:
   ```tsx
   import { lazy, StrictMode, Suspense } from 'react'
   const App = lazy(() => import('./App.tsx'))
   const SiteViewer = lazy(() =>
     import('./view/SiteViewer.tsx').then((module) => ({ default: module.SiteViewer })),
   )
   ```
2. أبقِ `isShareRequest` كما هو (منطق صغير) أو انقله إلى وحدة خفيفة إن ظل يسحب `projectJson` إلى الحزمة الأولية. لا تكرر منطق `p=`/`q=` يدويًا.
3. غلّف المحتوى داخل `<Suspense fallback={<div className="h-screen bg-neutral-100" />}>`، مع `StrictMode` في الخارج.
4. لا تغيّر `App.tsx` أو `SiteViewer.tsx`؛ كلاهما يعمل كما هو (App default، SiteViewer named عبر `.then`).
5. شغّل `npm run build` وتحقق من:
   - وجود chunk مستقل لـ `App`/المحرّر.
   - وجود chunk مستقل لـ `SiteViewer`.
   - انخفاض `index-*.js` الأولي بوضوح عن 481.31 kB.
6. شغّل E2E من C1 للتأكد من أن المسارين يعملان بعد التقسيم.

**Testing Requirements:**

- [ ] `npm run build` ينتج 3 ملفات JS على الأقل: entry صغير + App + SiteViewer.
- [ ] `dist/index.html` يشير إلى entry صغير، وليس إلى حزمة المحرّر الكاملة.
- [ ] `npm run test:e2e` يمر (المحرّر + العارض + الحمولة غير الصالحة).
- [ ] لا تظهر شاشة بيضاء أثناء التحميل؛ الـ fallback يملأ الشاشة.
- [ ] لا أخطاء console عند فتح `/` أو `/#q=`.
- [ ] `npm test` 194/194.

**Acceptance Criteria:**

- [ ] `App` و`SiteViewer` محمّلان كسولًا في `main.tsx`.
- [ ] حزمة الدخول لا تحتوي كود المحرّر أو العارض.
- [ ] زائر المشاركة لا يحمّل حزمة المحرّر، والمحرّر لا يحمّل كود العارض.
- [ ] لا تتجاوز أي دالة جديدة 120 سطرًا.
- [ ] `npm run lint` و`npx tsc -b` و`npm run build` تمر.
- [ ] الملف المعدل منسق بـ Prettier.

**Risk & Rollback:**

- **Risk:** التحميل الكسول يضيف طلبًا واحدًا قبل ظهور المحرّر؛ قد يزيد زمن أول رسم قليلًا. راقب `index-*.js` والـ chunk الجديد.
- **Risk:** فشل تحميل chunk (شبكة/نشر قديم) يعرض شاشة فارغة حتى يضيف D3 ErrorBoundary. وثّق ذلك.
- **Rollback:** `git revert` للـ commit؛ `main.tsx` يعود للاستيراد الثابت.
- **Side effects:** قد يغيّر Vite تسمية/تقسيم الـ chunks؛ لا تعتمد على أسماء ثابتة في الاختبارات، اعتمد على وجودها.

**Verification Commands:**

```bash
npm run build
npm test
npm run lint
npx tsc -b
npx prettier --check src/main.tsx
npm run test:e2e
```
