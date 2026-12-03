# مكونات مهجورة (Deprecated Components)

هذه المكوّنات **لم تُحذف**. حظر الحذف يبقى ساريًا حتى موافقة المالك الصريحة.
هذا الملف يوثّق الحالة والبدائل حتى لا يُعاد اكتشافها أو يُظن أنها مطلوبة.

## القائمة

| المكوّن                           | الحالة       | البديل الحالي                           |
| --------------------------------- | ------------ | --------------------------------------- |
| `src/components/AppHeader.tsx`    | غير مستورد   | `MenuBar` + `PageTabs` + `useProjectIO` |
| `src/components/PageSwitcher.tsx` | غير مستورد   | `PageTabs`                              |
| `src/components/ProjectIO.tsx`    | غير مستورد   | `useProjectIO` (يستخدمه `MenuBar`)      |
| `src/editor/index.ts` ( barrel )  | không import | الاستيراد المباشر من كل وحدة            |

### ملاحظات

- `AppHeader` هو المستورد الوحيد لـ `PageSwitcher` و`ProjectIO`، ولا أحد يستورد `AppHeader` — لذلك المجموعة الثلاثية ميتة بالكامل.
- معالج المفاتيح داخل `AppHeader` يكرّر منطق `useEditorShortcuts`؛ لو صُيِّر يومًا فسيُطلق الأوامر مرتين.
- لا شيء من هذه الملفات يشترك في التصدير (`src/export`) أو العارض (`src/view`).

## قائمة تحقّق قبل أي حذف مستقبلي

1. `grep -rn "<ComponentName>" src` يعيد صفر نتائج (بعد استثناء ملف المكوّن نفسه).
2. حذف المجموعة كاملة (`AppHeader` + `PageSwitcher` + `ProjectIO`).
3. `npm test` و `npm run lint` و `npx tsc -b` و `npm run build` تمر.
4. مقارنة حجم الحزمة قبل/بعد وتوثيقها في الـPR.
5. تحديث هذا الملف (إزالة الصفوف) و`.ai/rules/project.md` إن ذكرت المسارات.
