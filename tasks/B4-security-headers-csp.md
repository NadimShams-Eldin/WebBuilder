# Task B4: رؤوس أمان وCSP لصورة الإنتاج

| Field            | Value                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| **ID**           | `B4`                                                                                                |
| **Status**       | `[x]`                                                                                               |
| **Evidence**     | Commits: `9c53f9a`, `45506b3`, `cff04f8`; current verification: `docs/PROJECT_REVIEW-2026-12-12.md` |
| **Priority**     | High                                                                                                |
| **Size**         | M                                                                                                   |
| **Dependencies** | A1                                                                                                  |
| **Branch**       | `feat/b4-security-headers-csp`                                                                      |

**Goal:**
إضافة رؤوس أمان وCSP لصورة Docker الإنتاجية، بحيث لا تُقدَّم النسخة المنشورة بلا `nosniff` أو `frame-ancestors` أو تقييد لمصادر السكربت/الإطار، مع توثيق القيود التي تفرضها بنية `srcdoc`.

**Current State:**
`docker/nginx.conf` يقدّم الملفات وSPA fallback فقط، مع `Cache-Control` للأصول. لا توجد أي رؤوس أمان. `dist/index.html` لا يحتوي سكربتات inline، لكن الكانفا والعارض يبنيان `srcdoc` يحتوي سكربتات inline، لذا لا يمكن استخدام `script-src 'self'` وحدها دون كسر الحركات والتفاعلات.

```nginx
# docker/nginx.conf — 1-15
server {
  listen 80;
  server_name _;
  root /usr/share/nginx/html;
  charset utf-8;

  location / {
    try_files $uri $uri/ /index.html;
  }

  location /assets/ {
    expires 7d;
    add_header Cache-Control "public, immutable";
  }
}
```

**Baselines:**

- Build: 481.31 kB JS / 140.89 kB gzip + 97.99 kB ZIP chunk.
- لا توجد رؤوس أمان في nginx، ولا CSP في `index.html`.
- `docker compose up --build` هو مسار الإنتاج الموثق في `docs/SETUP.md`.

**Scope:**

```
MODIFY  docker/nginx.conf
CREATE  docker/security-headers.conf
MODIFY  Dockerfile
MODIFY  .ai/rules/deployment.md
```

**Implementation:**

1. أنشئ `docker/security-headers.conf` يحتوي:
   ```nginx
   add_header X-Content-Type-Options "nosniff" always;
   add_header Referrer-Policy "strict-origin-when-cross-origin" always;
   add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
   add_header X-Frame-Options "SAMEORIGIN" always;
   add_header Content-Security-Policy "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; frame-src 'self' data: blob:; form-action 'self' https:" always;
   ```
2. في `docker/nginx.conf`: أضف `include /etc/nginx/security-headers.conf;` داخل `server`، وأضفه أيضًا داخل `location /assets/` لأن `add_header` في nginx لا يُورَّث إذا كان المستوى الفرعي يعرّف `add_header` خاصًا به.
3. استبدل في `location /assets/` السطرين `expires 7d;` و`add_header Cache-Control ...` بسطر واحد:
   ```nginx
   add_header Cache-Control "public, max-age=604800, immutable" always;
   ```
   مع إبقاء `include` الخاص برؤوس الأمان في نفس الـ location.
4. في `Dockerfile`: أضف `COPY docker/security-headers.conf /etc/nginx/security-headers.conf` قبل نسخ `nginx.conf` أو بعده.
5. لا تضف CSP إلى `index.html` في هذه المهمة: dev server في Vite يحتاج `ws:` وinline scripts، وCSP عبر meta لا يدعم `frame-ancestors`. الإنتاج عبر nginx هو النطاق.
6. وثّق في وصف PR أن `'unsafe-inline'` مؤقتة لأن `srcdoc` يرث CSP الأب ويحتوي سكربتات مولّدة؛ استبدالها بـ nonce/hash هو Future Work.
7. في `.ai/rules/deployment.md`: غيّر سطر «Security headers belong in `docker/nginx.conf` (task B4)» إلى أن الرؤوس تُعرَّف في `docker/security-headers.conf` وتُضمَّن من `nginx.conf`، مع ذكر قيد `'unsafe-inline'` المؤقت.

**Testing Requirements:**

- [ ] `docker compose up --build` ينجح.
- [ ] `curl -I http://localhost:8080/` يعرض `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`, و`Content-Security-Policy`.
- [ ] `curl -I http://localhost:8080/assets/<أي ملف>.js` يعرض نفس الرؤوس (لا تُفقد بسبب `add_header` المحلي).
- [ ] التطبيق يعمل بعد الإقلاع: الكانفا تعرض المشروع، حركة/تفاعل يعملان (السكربتات inline مسموحة).
- [ ] فتح رابط `#q=` في العارض يعمل بلا أخطاء CSP في console.
- [ ] لا توجد أخطاء CSP تمنع صور data: أو الصور الخارجية https.

**Acceptance Criteria:**

- [ ] كل استجابة من nginx (بما فيها `/assets/`) تحمل رؤوس الأمان.
- [ ] CSP تسمح بتشغيل التطبيق الحالي ولا تسمح بـ `object` أو تأطير الموقع خارجيًا.
- [ ] لا تغيير في كود التطبيق أو الحزمة.
- [ ] `npm test`, `npm run lint`, `npx tsc -b`, `npm run build` تمر (للتأكد أن الصورة تُبنى من نفس المصدر).
- [ ] الملفات المعدلة منسقة (nginx ليس هدف Prettier؛ حافظ على نمط الملف).

**Risk & Rollback:**

- **Risk:** CSP قد تكسر `srcdoc` إذا لم يسمح `frame-src`/`script-src` بما يحتاجه؛ اختبر الكانفا والعارض قبل الدمج. إذا حدث ذلك، أعد `frame-src` إلى `*` مؤقتًا مع توثيق السبب.
- **Risk:** `'unsafe-inline'` في `script-src` يقلل الحماية من XSS؛ هي مقايضة مؤقتة بسبب السكربتات المولّدة داخل `srcdoc`. لا تعتبرها حلًا نهائيًا لـ A1.
- **Risk:** `X-Frame-Options: SAMEORIGIN` يمنع تضمين المحرّر في iframe خارجي؛ هذا مقصود.
- **Rollback:** `git revert` للـ commit وإعادة بناء الصورة.
- **Side effects:** أي وكيل/CDN أمام nginx قد يضيف رؤوسًا متعارضة؛ راجعها عند النشر.

**Verification Commands:**

```bash
npm test
npm run lint
npx tsc -b
npm run build
docker compose up --build
curl -I http://localhost:8080/
curl -I http://localhost:8080/assets/
# أو استبدل /assets/ بمسار ملف JS فعلي من dist/assets
```
