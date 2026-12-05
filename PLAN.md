# PLAN.md — بيرجس v2 (الفرع `upgrade/birjis-v2`)

> المرجع الكامل: `docs/BRIEF.md` (حرفياً). التقدّم: `progress.md`. المتطلبات: `docs/requirements.json`.
> أسئلة وافتراضات للمالك: `docs/OWNER-QUESTIONS.md`.

## 1. الوضع الحالي (من الملفات، 2026-11-30)

| الشيء | الواقع |
|---|---|
| البنية | تطبيق صفحة واحدة: `src/app.html` + 195 ملف JS بـ`src/manifest.txt`، يجمعها `build.sh` إلى `dist/aircraft-atlas.html` (3.9 MB)، و`tools/mksite.py` يغلّفها إلى `dist/site/` |
| three.js | r128 (`node_modules/three` 0.128.0)، مستضاف ذاتياً بـ`dist/site/vendor/` منذ الخطوة 3؛ نسخة Claude من cdnjs |
| المجسمات | A380 و747-400 و737-800 إجرائية بالكامل (primitives بالكود، لا GLB)، وCessna 172 عارض إجرائي منفصل (`191-x_c172.js`، 3D فقط) |
| المحتوى | 274 درساً بـ14 كتاباً (عامة: هياكل، أنظمة، محركات، صيانة، FAA AFH...) و234 قطعة (41 رئيسية) و167 مصطلحاً و6 بطاقات AMM و19 تبويباً |
| الدخول | حقيقي على الخادم: `netlify/functions/account.mjs` + `netlify/lib/acct.mjs`، Netlify Blobs (`birjis-accounts`، consistency strong)، scrypt، كوكي HMAC HttpOnly سنة، Google ID token، admin عبر `ADMIN_EMAILS` |
| الدفع | اشتراك شهري 50$، زين كاش (الواجهة القديمة legacy، غير مُتحقَّق)، منح يدوي من المشرف. **القفل بالواجهة فقط**: الدروس المدفوعة داخل الصفحة |
| ميسلون | 3 طبقات: `window.claude` داخل Claude، ثم `netlify/functions/ask.mjs` (المفتاح بمتغير بيئة فقط)، ثم بحث محلي. لا مفتاح مكشوف بالواجهة (فُحص) |
| «يتوقف عند نفاد الرصيد» | السبب: الطبقة (أ) `window.claude` تستهلك رصيد Claude لصاحب الحساب داخل رابط Claude؛ عند نفاده تفشل. منذ الخطوة 2b يرتاح الطرف الفاشل وتجاوب الطبقة التالية (الخادم ثم المحلي)، فلا يتوقف ميسلون كلياً |
| النشر | GitHub `HASSAMsdf/birjis-site` ← Netlify موقع **birjis** (birjis.netlify.app) مربوط بـ`main` ينشر الإنتاج تلقائياً. birjis3 ما زال بالنسخة القديمة |
| الاختبارات | `./check.sh`: build، html-validate، روابط، smoke (76 فتحة)، no3d، ai_function، account (42)، acct_page (40)، c172 (24)، ai (53) |

**تعارض مع البرومبت:** البرومبت يفترض أن الملفات «سيسنا فقط» وأن الدخول ربما وهمي. الواقع: الملفات تحوي الطائرات الثلاث الكبيرة + عارض سيسنا، والدخول حقيقي. اعتمدت الملفات (انظر OWNER-QUESTIONS §1).

## 2. القرارات التقنية

1. **لا كسر للتطبيق القديم.** يبقى على `/` بكل تبويباته وميزاته. يصبح بيت القسمين 2 و3 (737، A380+747) والأدوات المشتركة. تُضاف له بطاقات الأقسام الثلاثة بالرئيسية وروابط `?ac=` للطائرة.
2. **صفحات جديدة مولَّدة مسبقاً** (`tools/pages/build.mjs`، Node بدون إطار عمل): `/c172` و`/c172/lessons/{engineer,pilot}/<ID>` و`/c172/parts/<id>` و`/c172/cockpit` و`/b737` و`/a380-b747` و`/account` و`/admin` و`/credits` و`/about` و`/contact` و`/privacy` و`/terms` و`/refund` و`404.html`. كل صفحة عامة فيها العنوان والملخص وOG وJSON-LD فقط؛ المتن المدفوع يُجلب بعد التحقق.
3. **three.js الأحدث (0.187.0) للعارض الجديد فقط**، ES modules مستضافة ذاتياً مع import map. العارض القديم يبقى r128: ترقيته تمسّ 195 ملفاً إجرائياً (إضاءة فيزيائية منذ r155، colorSpace بدل encoding...) والخطر على كل الميزات الحالية كبير؛ مسجّلة كخطوة لاحقة بعد اختبارات بصرية. الصفحتان منفصلتان فلا تُحمَّل نسختان معاً.
4. **التخزين: Netlify Blobs الموجود بدل Supabase/Postgres** لأن الدخول الحالي سليم وعلى الخادم (البرومبت: «أعد استخدام الموجود»). «الجداول» مفاتيح بمخزن جديد `birjis-commerce` (strong): `ent/<uid>/<sec>`، `pay/<ref>`، `wh/<provider>/<eventId>`، `vch/<hash>`، `audit/<ts>-<id>`، `prog/<uid>`، `idx/...`. بدل الـtransaction: كتابة شرطية (`onlyIfNew` للحدث المكرر، `onlyIfMatch` بالـETag لانتقال الدفعة pending→paid ولاسترداد الكود)، فالمنح يحدث مرة واحدة فقط مهما تكرر الطلب.
5. **المحتوى المدفوع خارج مجلد النشر:** `content/` بالمستودع، ويُجمَّع وقت البناء إلى `build/paid/*.json` تستورده الدالة `netlify/functions/content.mjs` (يدخل حزمة الدالة، لا `dist/site`). الدروس القديمة (274) تُستخرج من الصفحة إلى نفس الآلية بالمرحلة 8.
6. **بدون GSAP/camera-controls:** دالة tween صغيرة (≈20 سطراً) تكفي لحركات الكاميرا والتفكيك؛ مكتبة إضافية بلا حاجة تخالف القاعدة 9.
7. **المجسمات:** Sketchfab محجوب من هذه البيئة و`assets/source-models/` غير موجود ← الافتراض 10: مجسم سيسنا إجرائي محسّن بالكامل بقطع مسماة بـpart_id، والقطع الداخلية «تخطيطي». خط `tools/3d/` جاهز ليستقبل GLB من المالك (gltf-transform/gltfpack من npm، لا Blender هنا).
8. **HDRI:** Poly Haven محجوب، فالإضاءة من `RoomEnvironment` (جزء من three، MIT) + ظل تلامسي؛ تبديل HDR جاهز عند إضافة ملف.
9. **الأرقام:** `{{fact:key}}` من `content/facts/c172s.json` فقط؛ الـvalidator يرفض أي رقم بوحدة خارج الرموز.
10. **الدروس المولَّدة `status:"draft"`**؛ `PUBLISH_DRAFTS=false` بالإنتاج: صفحة الدرس العامة تظهر (عنوان/ملخص) وتُعلَّم «مسودة قيد المراجعة»، والمتن لا يُخدم للمستخدمين العاديين إلا إذا `PUBLISH_DRAFTS=true` (deploy preview) أو كان المستخدم مشرفاً.

## 3. بنية المجلدات الجديدة

```
content/catalog/{engineer,pilot,parts}.json   العقد الثابت (من الملاحق A/B/C)
content/c172/lessons/{engineer,pilot}/*.json   الدروس
content/c172/parts/*.json                      القطع المئة
content/c172/cockpit.json                      نقاط القمرة
content/facts/c172s.json · content/sources.json · content/glossary.json · content/sections.json
content/schemas/*.schema.json · scripts/validate-content.mjs
config/pricing.json                            الأسعار (الدولار 10/15/20، الدينار يحدده المالك)
netlify/functions/{content,commerce,webhooks,admin2,progress,reminders}.mjs
netlify/lib/{entitle,store}.mjs · netlify/lib/payments/{mock,zaincash,qicard,fib,index}.mjs
site/ (مصادر الصفحات الجديدة: css، js، templates) · tools/pages/build.mjs
tools/3d/ · tests/v2/*.spec / *.mjs · docs/{REGRESSION,OWNER-QUESTIONS,REVIEW-QUEUE}.md
```

## 4. مخطط الأمان

- الصلاحيات تكتبها الدوال فقط: لا مسار يقبل section/expiry من المتصفح. `/api/checkout` يقبل `section` فقط والسعر من `config/pricing.json` على الخادم.
- كل مسار محتوى: `currentUser` ← `hasEntitlement(uid, sec)` (`status=active AND expires_at>now`) ← `Cache-Control: private, no-store`.
- webhook: تحقق توقيع/JWT أو إعادة استعلام ← تحميل الدفعة ← مطابقة المبلغ/العملة/المستخدم ← `wh/...` onlyIfNew ← منح بالـCAS ← 200.
- الأكواد: 16 حرفاً من أبجدية بلا التباس، يُخزَّن `sha256(pepper+code)` فقط، `VOUCHER_PEPPER` من env، rate limit.
- `npm run check:secrets` قبل كل commit (gitleaks غير مثبت ← سكربت أنماط).
- تنظيف HTML: المتن يُبنى من كتل JSON بـ`textContent` (لا innerHTML لنص المحتوى)؛ الكتلة الوحيدة الغنية (`text`) تمر بمُنظِّف صغير بقائمة سماح (b,i,strong,em,bdi,br,ul,ol,li,p) — بدل DOMPurify لأنه لا markup حر بالمحتوى.

## 5. الترتيب (معدَّل، والسبب)

البرومبت يسمح بتغيير الترتيب. **التغيير:** بعد أساس المحتوى (المخططات + الحقائق + الـvalidator + الدفعة التجريبية) يُطلَق توليد الدروس بالخلفية (subagents بدفعات 10 مع مدقق حقائق)، وأنا أبني البنية والدفع والـ3D والقمرة بنفس الوقت. السبب: التوليد أطول جزء زمنياً ولا يعتمد على الواجهة.

1. الأمان والأساس: هذا الملف، المتطلبات، REGRESSION + اختبارات + لقطات «قبل»، CLAUDE.md، الكتالوجات والحقائق والمصادر والمصطلحات والمخططات والـvalidator.
2. الدفعة التجريبية E001 وP030 وP077 + تدقيق ← تحسين القالب/الـskill ← إطلاق الدفعات بالخلفية.
3. الصفحات والروابط والأقسام وفصل المحتوى المدفوع.
4. الصلاحيات والدفع (mock، ZainCash v2، QiCard) والأكواد والمشرف والتذكير والترحيل.
5. عارض سيسنا الجديد + القطع المئة + مختبر المحرك + check:3d.
6. القمرة (NXi بنسختيها + الكلاسيكية) بأوضاعها الأربعة والأعطال.
7. إكمال المحتوى + بيانات القطع + REVIEW-QUEUE.
8. القسمان 2 و3: صفحات الأقسام، تصنيف الدروس القديمة واستخراجها للخادم، قمرات المناطق.
9. اللمسات، SEO، PWA، التذييل والصفحات القانونية.
10. التحقق الشامل، المراجعة العدائية والأمنية، PR مع Deploy Preview، التقرير.

## 6. المخاطر

| الخطر | التخفيف |
|---|---|
| دمج الفرع بـmain ينشر الإنتاج فوراً | لا دمج؛ PR فقط، والنشر قرار المالك |
| مجسم إجرائي ليس «واقعياً» كمجسم Sketchfab | خط GLB جاهز؛ المالك ينزّل الملفات (OWNER-QUESTIONS §4) |
| محتوى مولَّد بالذكاء الاصطناعي قد يخطئ | أرقام من facts فقط، مدقق حقائق مستقل لكل دفعة، draft حتى مراجعة بشرية، REVIEW-QUEUE |
| مصادر FAA محجوبة من هنا | الفصول من الملاحق؛ الروابط تُفحص حيث يسمح الشبكة، والباقي يُعلَّم في check:links كـ«لم يُفحص» |
| بوابات الدفع بلا حساب تاجر | mock كامل + محوّلات sandbox حسب الوثائق المذكورة؛ كل ما لم يُتحقق منه بوثائقهم الحية مسجل TODO-VERIFY |
| Blobs بلا transactions | كتابة شرطية (ETag) + اختبارات تكرار/سباق |
| حزمة مختبرات سيسنا (`186k1`–`186k5`: نحو 1.2 MB مصدر، نحو 400 KB مضغوطة) تنزل مع كل صفحة عامة للتطبيق، حتى في الإنتاج الذي لا يعرض أي درس سيسنا بعد (`c7State` = review) | **كلفة مقبولة** بالقرار الملزم 3 لدمج المختبرات: نسخة المستودع هي المرجع، وملفاتها في `src/manifest.txt` بعد `186h` و`186k` وقبل `186l`. القياس (2026-12-05): `dist/aircraft-atlas.html` من 4,457,486 إلى 5,679,149 بايت، وبـgzip -9 من 1,657,510 إلى 2,060,963 (نحو +403 KB). المختبر لا يرسم إلا حيث يظهر نص الدرس (inline، أو fetch بعد 200). البديل إن لزم: تحميل الحزمة عند فتح أول درس سيسنا معروض، كما يجلب `186f` النص المدفوع |
