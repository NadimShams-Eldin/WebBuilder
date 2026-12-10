# Change Plan — تفكيك `useCanvasRects` (بند 3)

## 1. خريطة الأثر

| السؤال                       | الجواب (مؤكّد بالقراءة)                                                                                                                                                                             |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| نقطة الدخول                  | `useCanvasMeasurement` (`src/components/useCanvasMeasurement.ts`) — الunique مُنشئ للـ`CanvasMeasurement`                                                                                           |
| من يستهلك                    | `src/components/Canvas.tsx` (سطر 67) → يمرّر الحقول إلى `CanvasOverlayLayer`                                                                                                                        |
| الواجهة العامة               | نوع `CanvasRects` المُصدَّر من `useCanvasRects.ts` (11 حقلًا) — لا يُغيّر                                                                                                                           |
| الاختبارات الحالية           | وحدة: `src/editor/canvasMetrics.test.ts` (6) للاشتقاقات المُستخرجة؛ E2E: `e2e/canvasMeasurement.spec.ts` (8) للتكامل                                                                                |
| نمط يُحتذى                   | تفكيك الجلسات السابقة: منطق صافٍ في `src/editor/` + ملف hook رقيق                                                                                                                                   |
| ما يمكن أن ينكسر خارج الموضع | مواضع التراكب عند القياس (`overlay`/`boxModel`/`gridLines`/`parentOverlay`/`emptyRects`/`hoverRect`/`dropBox`) وترتيب إعادة القياس عند (التحميل، التكبير، الجهاز، التحديد، المرور، المعاينة، السحب) |

## 2. طلب التغيير

- **السلوك المرصود:** دالة `useCanvasRects` ≈ 200 سطر؛ الاشتقاقات مكرّرة بین وحدة مخbeschrieb her ونسخ محلية تعمل.
- **السلوك المتوقّع:** الدالة < 120 سطرًا، والاشتقاقات مصدرًا واحدًا مخbeschrieb her، بلا أي تغيير سلوكي Observable.
- **النطاق — يجوز تغييره:** داخل `src/components/useCanvasRects.ts` فقط (+ ملفات اختبار/توثيق).
- **النطاق — يجب ألاّ يتغيّر:** نوع `CanvasRects` وتوقيتات إعادة القياس و`MEASURE_STYLE_PROPS` وأي مخرجات بصرية؛ لا تعديل على `useCanvasMeasurement.ts` أو`useCanvasMessages.ts` أو`Canvas.tsx` إلا لتصحيح نوع مستورد إن لزم.
- **معايير القبول:** بوابات كاملة خضراء + اختبارات شخصية جديدة تمرّ قبل التفكيك وبعده + دخان يدوي في المتصفح.
- **المخاطرة:** متوسطة (تدفّق واجهة مشترك) → جناح كامل + دخان يدوي.
- **التراجع:** `git revert` لكل commit من هذه المهمة.

## 3. الترتيب (كما نُفّذ)

1. ~~اختبارات شخصية (E2E) لمسارات إعادة القياس غير المغطّاة~~ ✅ commit `e40dd4a` — 4 اختبارات (التكبير، الجهاز، المعاينة، تغيير التحديد) نجحت على الكود القديم (12/12).
2. ~~نقل الاشتقاقات إلى `canvasMetrics.ts`~~ ✅ — حُذفت النسخ المحلية (`parseGap`/`readSides`/`boxModelFromStyles`/`gridLinesFromStyles`/`ZERO_BOX_SIDES`/`MEASURE_STYLE_PROPS`) والآن الهوك يستورد `parseCssGap`/`readBoxSidesFrom`/`boxModelFrom`/`gridLinesFrom`/`MEASURE_STYLE_PROPS` من وحدة المنطق المخbeschrieb her — أي أنّ الاختبارات تحمي الآن الكود العامل فعلًا.
3. ~~استخراج التمريرات والتأثيرات~~ ✅ — `src/components/canvasRectSyncs.ts` (تمريرات المزامنة الخمس، منقولة حرفيًا) + `src/components/useRectSyncEffects.ts` (التأثيرات الستة بنفس مصفوفات الاعتماديات) + `useCanvasRects.ts` رقيق (115 سطرًا، من 200).
4. قياس + بوابات + دخان يدوي + commit — جارٍ.

**حفظ سلوكي مقصود:** هوية كل تمريرة (`useCallback` deps) باقية كما كانت سطرًا بسطر حتى لا تتغيّر مواضع إعادة القياس؛ `setters` مثبّتة بـ`useMemo([])` (React يضمن ثبات setState)؛ تأثير Alt صار يعتمد على `setAltDown` الثابت بدل `[]` — لا أثر تسجيلي لأن الهوية ثابتة.
