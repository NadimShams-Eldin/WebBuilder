# Baseline — تفكيك `useCanvasRects` (بند 3 من خطة 2026-12-05)

> تاريخ: 2026-12-05 · الفرع: `hotfix/a1-secure-untrusted-rendering` · الcommit: `d8e6b5f`
> الشجرة عند الالتزام: نظيفة (`git status --porcelain` فارغ).

## الأوامر ونتائجها (قبل أي تعديل)

| الأمر                    | النتيجة                                                                   |
| ------------------------ | ------------------------------------------------------------------------- |
| `npm test`               | `ℹ tests 326 · ℹ pass 326 · ℹ fail 0` (1465.1275ms)                       |
| `npx playwright test`    | `32 passed (56.9s)` — متصفح chromium حقيقي                                |
| `npm run lint`           | oxlint بلا مخرجات تحذير                                                   |
| `npx tsc -b`             | بلا أخطاء                                                                 |
| `npx prettier --check .` | `All matched files use Prettier code style!`                              |
| `npm run csp:check`      | `csp hashes are up to date`                                               |
| `npm run build`          | `✓ built in 695ms` · نقطة الدخول `dist/assets/index-CPbMjs_V.js 73.87 kB` |

## حالة الهدف

- `useCanvasRects` (الدالة) في `src/components/useCanvasRects.ts` سطور 115–314 ≈ **200 سطر** (الحدّ 120).
- الاشتقاقات موجودة مرّتين: `src/editor/canvasMetrics.ts` (مخbeschrieb her بـ`canvasMetrics.test.ts`، 6 اختبارات) ونسخ محلية داخل `useCanvasRects.ts` (`parseGap`/`readSides`/`boxModelFromStyles`/`gridLinesFromStyles`/`ZERO_BOX_SIDES`) — **التطبيق يشغّل النسخ المحلية**، فالوحدة تحمي كودًا لا يعمل والكود العامل بلا حماية وحدة.
- شبكة انحدار E2E الجاهزة: `e2e/canvasMeasurement.spec.ts` (8 اختبارات).

## التراجع

```bash
git revert <sha>            # لكل commit مقبول من هذه المهمة
git restore --source=d8e6b5f -- src/components/useCanvasRects.ts   # قبل الالتزام
```
