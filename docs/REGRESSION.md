# REGRESSION.md — ميزات بيرجس الحالية وطريقة فحصها

كتبته قبل أي تعديل بـv2 (2026-11-30، commit `7a24eb7`). كل بند لازم يبقى يشتغل.
الأمر الواحد: `./check.sh` (يشمل كل الاختبارات أدناه). اللقطات «قبل»: `docs/screenshots/before/` (25 لقطة، 390×844 و1440×900).

| # | الميزة | كيف تُفحص |
|---|---|---|
| 1 | فتح كل الأقسام الـ19 (home, parts, spec, mat, fx, ctl, learn, dash, review, gloss, books, notes, ckpt, fly, amm, lab, sim, ask, cam) بالعربي والإنجليزي على 360 و1280px بلا أخطاء console | `tests/smoke.js` (76 فتحة) |
| 2 | الخط العربي المستضاف ذاتياً وthree.js r128 من `vendor/`، ولا طلب لموقع خارجي | `tests/smoke.js` |
| 3 | تبديل الطائرة A380 / 747 / 737 / سيسنا 172 | `tests/regression.js` |
| 4 | أزرار العارض: إعادة الضبط، تفكيك، داخل الطائرة (X-ray)، تدفق الهواء، تشغيل كل الحركات، ملء الشاشة، للدفتر | `tests/regression.js` (تبديل aria-pressed) |
| 5 | زوايا العرض، البيئات (هنجر/في الجو/استوديو)، استوديو الطلاء | `tests/regression.js` (القوائم موجودة) |
| 6 | بطاقة القطعة: فكّ القطعة، تشغيل الحركة، اسأل المهندس، قطع ذات صلة، عرض كل التفاصيل | `tests/regression.js`، `tests/smoke.js` |
| 7 | الدروس (274 بـ14 كتاباً)، والقفل للمقفول، والتقدم `atlas-lrn` | `tests/regression.js`، `tests/acct_page_test.js` |
| 8 | القاموس (167 مصطلحاً) والبحث | `tests/regression.js` |
| 9 | القمرة، الطيران (إقلاع، منظور، إيقاف)، AMM، مختبر الجناح، محاكي الكهرباء، الدفتر، لوحة التقدم، المراجعة، الكتب | `tests/smoke.js` (رحلتان)، `tests/regression.js` |
| 10 | قاعدة الدفتر IndexedDB `birjis-notes` | `tests/regression.js` |
| 11 | مفاتيح التخزين القديمة (33 مفتاحاً `atlas-`/`birjis-`/`bw-`) تبقى تُقرأ ولا تُمسح | `tests/regression.js` (يزرع `atlas-theme`، `atlas-fav`، `atlas-lastpart`، `atlas-days`، `atlas-lrn` تالف) |
| 12 | الصفحة بدون 3D (three.js محجوب أو بلا WebGL): رسالة وإعادة محاولة، والأقسام تشتغل | `tests/no3d_test.js` |
| 13 | ميسلون بثلاث طبقات (Claude داخل الصفحة ← خادم ← محلي)، والكاميرا | `tests/ai_test.js` (53)، `tests/ai_function_test.mjs` (27) |
| 14 | الحسابات على الخادم: تسجيل، دخول، Google، خروج، كلمة السر، السجل، زين كاش، المشرف | `tests/account_test.mjs` (42) |
| 15 | شاشة الدخول أولاً، صفحة الاشتراك، تذكير التجديد، وضع المعاينة بنسخة Claude، صلاحية المالك | `tests/acct_page_test.js` (40)، `tests/regression.js` |
| 16 | سيسنا 172 الطائرة الرابعة بالمحدِّد (A380، 747، 737، 172 أخيراً): زرها يختار السيسنا داخل التطبيق نفسه (المجسّم و100 قطعة وبطاقة القطعة)، وما في زر منفصل؛ كل بطاقة قسم بالرئيسية أول زر بيها «افتح في التطبيق» (يختار طائرتها ويفتح القطع؛ البطاقة 3 تختار A380)، وصفحات القسم (`/c172/`) رابط ثانوي، وبصفحة `/c172/` رابط «افتح في التطبيق» لـ`/?ac=c172`؛ والرابط `?ac=` يقبل `c172` ويقبل `&tab=` وياه. حوار الـ3D فقط القديم تقاعد إلى `legacy/` (انظر `legacy/README.md`) | `tests/regression.js`، `tests/c172_test.js` (نسخة Claude: 1280/360/320، إنجليزي، بلا 3D)، `tests/c172_app_test.js`، `tests/review_book_test.js` (`npm run review:book`) |
| 17 | HTML صالح، الروابط، حزمة التحويل للموقع القديم | `html-validate`، `tools/check_links.py` |
| 18 | الإشعار «للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة» | `tools/check_links.py` / grep |

اختبارات بلغة Python القديمة (`tests/hub_test.py`, `tests/cockpit_view_test.py`) لم تُشغَّل منذ الاسترجاع ولا تدخل بـcheck.sh.
