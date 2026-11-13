# النشر على Netlify

العنوان الرسمي مكتوب بمكان واحد فقط: `site_url` في `site.config.json` (الآن `https://birjis3.netlify.app/`).
كل الروابط (canonical، صورة المشاركة، JSON-LD، `sitemap.xml`، `robots.txt`) تُبنى منه.

## 1. بناء حزمة النشر

```bash
./check.sh          # يبني ويفحص كل شي (أو: ./build.sh && python3 tools/mksite.py)
```

النتيجة:

| المجلد | لأي موقع | شنو بيه |
|---|---|---|
| `dist/site/` | الموقع الجديد birjis3 | `index.html`، `logo.png`، `og.png`، `sitemap.xml`، `robots.txt`، `_headers`، `_redirects`، `netlify.toml` |
| `dist/old-site/` | الموقع القديم birjis | تحويل دائم (301) لكل رابط إلى نفس المسار على العنوان الجديد |

## 2. رفع الموقع الجديد (birjis3)

1. Netlify ← موقع **birjis3** ← تبويب **Deploys**.
2. اسحب **مجلد `dist/site` كله** وأفلته بمربع الرفع. لا ترفع `index.html` وحده:
   بدون `_headers` ما تشتغل رؤوس الأمان، وبدون `og.png` تطلع المشاركة بلا صورة، وبدون `robots.txt` و`sitemap.xml` محركات البحث ما تلگى الخريطة.
3. بعد النشر افتح هذني وتأكد كلهن يفتحن (مو 404):
   `https://birjis3.netlify.app/robots.txt` · `https://birjis3.netlify.app/sitemap.xml` · `https://birjis3.netlify.app/og.png`

## 3. تحويل العنوان القديم (birjis)

1. Netlify ← موقع **birjis** (القديم) ← **Deploys**.
2. اسحب **مجلد `dist/old-site`** وأفلته.
3. جرّب `https://birjis.netlify.app/` لازم يحوّلك تلقائياً لـ `https://birjis3.netlify.app/`.

بهالطريقة محركات البحث تنقل ترتيب الموقع القديم للجديد، وأي رابط قديم منشور يبقى يشتغل.

## 4. إذا تغيّر العنوان بالمستقبل

غيّر `site_url` بـ`site.config.json`، وحط العنوان القديم داخل `old_urls`، وأعد الخطوات 1 إلى 3. الفحص (`tools/check_links.py`) يفشل إذا بقى أي رابط على العنوان القديم.
