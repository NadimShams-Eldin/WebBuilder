# Task B3: سقف حجم حمولة المشاركة

| Field            | Value                                                                        |
| ---------------- | ---------------------------------------------------------------------------- |
| **ID**           | `B3`                                                                         |
| **Status**       | `[x]`                                                                        |
| **Evidence**     | Commit: `12ae03e`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | High                                                                         |
| **Size**         | S                                                                            |
| **Dependencies** | None                                                                         |
| **Branch**       | `fix/b3-share-payload-limit`                                                 |

**Goal:**
منع فك ضغط حمولة `#q=` غير محدودة في الذاكرة. يجب أن يرفض العارض أي hash يتجاوز سقف التوليد (`MAX_SHARE_HASH_LENGTH`)، وأن يتوقف فك الضغط عند سقف بايتات واضح بدل قراءة الناتج كاملًا.

**Current State:**
`MAX_SHARE_HASH_LENGTH` يُستخدم عند توليد الرابط فقط. `parseShareLocation` يقبل أي طول، و`decompressFromBase64Url` يقرأ كل الناتج في `arrayBuffer()`، ما يسمح بحمولة gzip صغيرة جدًا تتضخم إلى ملايين الأحرف وتجمّد التبويب.

```ts
// src/editor/share.ts — 71-99
export async function decompressFromBase64Url(payload: string): Promise<string> {
  const bytes = base64UrlToBytes(payload)
  const stream = blobFromBytes(bytes).stream().pipeThrough(new DecompressionStream('gzip'))
  return new TextDecoder().decode(await new Response(stream).arrayBuffer())
}

export async function decodeSharePayload(payload: string): Promise<Project | null> {
  try {
    const json = await decompressFromBase64Url(payload)
    const parsed = parseProjectJson(json)
    return parsed.ok ? parsed.project : null
  } catch {
    return null
  }
}

export function parseShareLocation(search: string, hash = ''): ShareRequest | null {
  // ...
  if (raw.startsWith(SHARE_HASH_PREFIX)) {
    const payload = raw.slice(SHARE_HASH_PREFIX.length)
    if (payload) return { kind: 'payload', payload }
  }
  return null
}
```

**Baselines:**

- Coverage: `share.ts` 93.10% سطور / 67.19% فروع / 95.83% دوال.
- Tests: `share.test.ts` يغطي round-trip، catalog، والحد عند التوليد؛ لا يغطي حد الفك.
- Complexity: `share.ts` 232 سطرًا؛ `decompressFromBase64Url` 5 أسطر حاليًا.

**Scope:**

```
MODIFY  src/editor/share.ts
MODIFY  src/editor/share.test.ts
```

**Implementation:**

1. في `src/editor/share.ts` أضف ثابتًا مصدّرًا:
   ```ts
   export const MAX_SHARE_DECODED_BYTES = 4_000_000
   ```
2. أضف دالة مساعدة `readTextWithLimit(stream, maxBytes)` تقرأ عبر `getReader()`، وتجمع البايتات، وتلغي القارئ وترمي خطأً عند تجاوز الحد. استخدم `TextDecoder` بوضع `{ stream: true }` ثم `decoder.decode()` في النهاية.
3. أعد كتابة `decompressFromBase64Url(payload, maxBytes = MAX_SHARE_DECODED_BYTES)` لتستخدم `readTextWithLimit` بدل `new Response(stream).arrayBuffer()`.
4. في `decodeSharePayload`: أعد `null` مبكرًا إذا كان `payload.length > MAX_SHARE_HASH_LENGTH`، قبل أي فك.
5. في `parseShareLocation`: اقبل الحمولة فقط إذا كان طولها `<= MAX_SHARE_HASH_LENGTH`، وإلا أرجع `null` (لا تعتبر الرابط طلب مشاركة أصلًا).
6. لا تغيّر `buildPublishHrefs` أو سلوك `?p=` catalog.
7. أضف اختبارات في `src/editor/share.test.ts`:
   - hash أطول من الحد → `parseShareLocation` يعيد `null` و`isShareRequest` يعيد `false`.
   - حمولة مضغوطة صغيرة جدًا لنص أكبر من `MAX_SHARE_DECODED_BYTES` → `decodeSharePayload` يعيد `null` (وليست استثناءً خارجيًا).
   - `decompressFromBase64Url` يرمي عند تجاوز `maxBytes` المخصص (اختبر بـ `maxBytes` صغير لتجنب بيانات ضخمة).
   - round-trip العادي ما زال يعمل، والحد عند التوليد ما زال يفضّل `?p=`.

**Testing Requirements:**

- [ ] `parseShareLocation('', '#q=' + 'a'.repeat(MAX_SHARE_HASH_LENGTH + 1))` يعيد `null`.
- [ ] `parseShareLocation` يقبل طولًا مساويًا للحد تمامًا.
- [ ] `decodeSharePayload` يعيد `null` لحمولة تتجاوز سقف البايتات بعد الفك.
- [ ] `decompressFromBase64Url(encoded, 10)` يرمي عندما يتجاوز الناتج 10 بايت.
- [ ] `encodeSharePayload` → `decodeSharePayload` ما زال يعيد نفس المشروع.
- [ ] `npm test` 194+ ناجح، وتغطية `share.ts` لا تنخفض.

**Acceptance Criteria:**

- [ ] لا يوجد مسار يفك ضغط حمولة `#q=` بلا سقف.
- [ ] السقفان (طول الـ hash، وبايتات الناتج) موثّقان كثوابت مصدّرة.
- [ ] الحمولة الخبيثة تُرفض بهدوء (`null`) ولا تُعطّل العارض.
- [ ] لا تتجاوز أي دالة جديدة 120 سطرًا.
- [ ] `npm run lint` و`npx tsc -b` و`npm run build` تمر.
- [ ] الملفات المعدلة منسقة بـ Prettier.
- [ ] التغطية لم تنخفض.

**Risk & Rollback:**

- **Risk:** مشروع شرعي كبير كان يعمل عبر `#q=` قد يُرفض الآن؛ هذا متسق مع `buildPublishHrefs` الذي يفضّل `?p=` عند تجاوز 100k. وثّق الرسالة للمستخدم في المستقبل.
- **Risk:** `DecompressionStream` قد لا يدعم `cancel()` بنفس السلوك في كل المتصفحات؛ استخدم `try/finally` مع `releaseLock()`.
- **Rollback:** `git revert` للـ commit؛ لا تغيير في صيغة التخزين.
- **Side effects:** `decompressFromBase64Url` أصبحت ترمي عند تجاوز السقف بدل إرجاع نص كامل؛ استدعاءاتها الحالية داخل `try/catch`.

**Verification Commands:**

```bash
npm test
npm run lint
npx tsc -b
npx prettier --check src/editor/share.ts src/editor/share.test.ts
npm run build
node --experimental-strip-types --experimental-test-coverage --test src/editor/*.test.ts src/export/*.test.ts
```
