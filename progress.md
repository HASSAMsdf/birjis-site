# progress.md — سجل تقدّم بيرجس v2

ابدأ أي جلسة جديدة بقراءة: `docs/BRIEF.md`، `PLAN.md`، هذا الملف، `docs/requirements.json`، و`git log --oneline -20`.

## 2026-11-30 — الجلسة 1

### الجزء 1: الاكتشاف والأمان
- الفرع `upgrade/birjis-v2` من `7a24eb7` (main = الإنتاج على birjis.netlify.app، لا يُلمس).
- `docs/BRIEF.md` = البرومبت حرفياً (776 سطراً)، `docs/BRIEF-owner-wrapper.md` = ملف المالك الثاني (811 سطراً).
- جرد: 274 درساً/14 كتاباً، 234 قطعة، 167 مصطلحاً، 6 بطاقات AMM، 19 قسماً، 33 مفتاح تخزين؛ three r128 (أحدث npm: 0.187.0)؛ الدخول حقيقي (Blobs + scrypt + كوكي HMAC)؛ لا مفتاح مكشوف.
- `PLAN.md`، `docs/OWNER-QUESTIONS.md` (12 بنداً)، `docs/requirements.json` (116 متطلباً، كلها passes:false).
- `tests/regression.js` (جديد، داخل `./check.sh`): `node tests/regression.js --shots docs/screenshots/before` ← **REGRESSION OK: 65 checks**، 25 لقطة «قبل».
- `docs/REGRESSION.md`: 18 بنداً مربوطة بالاختبارات.

### التالي
أساس المحتوى: الكتالوجات من الملاحق، facts، sources، glossary، schemas، `npm run validate:content`.

### الجزء 2: أساس المحتوى (commit 7c… ثم 8fdb456)
- `content/catalog/*` من الملاحق حرفياً (`tools/content/catalog_from_brief.py --check` ← «catalogs match BRIEF.md»)، 137 حقيقة، 55 مصدراً، 39 مصطلحاً، `content/sections.json`، `config/pricing.json`، المخططات، `npm run validate:content`.
- skills: `authoring-lessons` (+ style-guide، pack.md المولَّدة، example-lesson.json = E001 بعد التدقيق)، `fact-checking-content` (context: fork).
- الدفعة التجريبية E001/P030/P077: كتابة ← validator ← مدقق مستقل (9 أخطاء: `docs/factcheck/batch-00-pilot.md`) ← تصحيح ← `engineer=1 pilot=2 parts=0 errors=0`.

### الجزء 3: الأقسام والدفع (0a168de)
- `netlify/lib/commerce.mjs` (Blobs `birjis-commerce`، كتابة شرطية بالـETag)، محوّلات mock/ZainCash v2/Qi/FIB(مطفأ)/PayTabs(مطفأ)، الدوال commerce/checkout/redeem/admin2/content/reminders.
- المعاينات تستخدم مخزن `birjis-commerce-preview` (دفع تجريبي لا يفتح الإنتاج).
- `npm run test:security` ← **SECURITY OK: 61 checks**؛ `check:secrets OK`؛ account_test 42 وai_function 27 ما زالت تنجح.

### الجزء 4: الصفحات (4871864)
- `tools/pages/build.mjs` + `site/v2/{render.mjs,common.js,base.css}`: 112 صفحة عامة بالإنتاج (115 مع المسودات)، حسابي، المشرف، 404، manifest وأيقونات، sitemap مدمج.

### الجزء 5: عارض سيسنا (8fdb456)
- `site/v2/viewer/{model,main,tours}.js` على three r187: 100 عقدة مسماة، X-ray، مقطع، تفكيك، أنظمة، 5 جولات، مختبر المحرك.
- `npm run check:3d` ← phone: calls 45/120 (xray)، triangles max 28266؛ «catalog parts missing: none»؛ check:3d OK.

### الجلسة 2 (بعد إعادة تشغيل العامل)
- أُطلقت دفعات الدروس 1، 2، 11، 12 (E002–E021، P001–P020) بالخلفية. خطة الدفعات العشرين في هذا السجل: E002–E100 بتسع دفعات + دفعة E092–E100، وP001–P100 بعشر دفعات (بدون P030/P077).
- التالي: القمرة (`site/v2/cockpit/`)، ثم القطع المئة، ثم القسمان 2 و3.

### الجلسة 3 (2026-12-01، بعد تجديد رصيد الاستخدام)
- حد الـ5 ساعات أوقف 6 مساعدين بالليل؛ شغلهم محفوظ واستُكمل بـSendMessage. **الدرس:** لا أكثر من 3 مساعدين بنفس الوقت.
- الدروس المكتوبة: E001–E021، P001–P020 (P019/P020 قيد الإكمال)، P030، P077 → `engineer=21 pilot=20 errors=0` (partial).
- تدقيق: `docs/factcheck/batch-01-E002-E011.md` (10 أخطاء: 2 متوسط، 8 بسيط) و`batch-11-P001-P010.md` (12: 3 متوسط، 9 بسيط)؛ المصححون يعملون.
- **مكتبة الطائرات (القسمان 2 و3):** `tools/pages/legacy_extract.mjs` (محلي، Playwright) ← `content/legacy/lessons.json`؛ `tools/pages/legacy_split.mjs` (بالبناء، acorn بلا متصفح) يمسح intro/note/quiz/eq/ref لـ260 درساً من صفحة الموقع (3439→3173 KB)؛ `/api/legacy/lesson/:book/:i` في `content.mjs`؛ `186f-x_legacy_paid.js` يجلبها؛ `acLocked` v2. الاختبارات: SECURITY OK 62 (منها probes المكتبة)، REGRESSION OK 67 (مشترك يرى الدرس / مجاني مقفول)، ACCOUNT PAGE OK 40 (على الصفحة قبل الفصل).
- القمرة: 83 نقطة، لوحتان، 4 أوضاع + أعطال؛ قمرات المناطق `/b737/cockpit/` و`/a380-b747/cockpit/` من `content/zones.json`.
- `tools/3d/` (inspect + gltfpack يحفظ الأسماء)، skills: optimizing-3d-models، checking-rtl-ui (RTL CHECK OK: 26 لقطة في `docs/screenshots/after/`)، deploying-preview.
- `CLAUDE.md` صار 56 سطراً؛ القديم في `docs/HISTORY-CLAUDE.md`. أيقونات PWA في `tools/pwa-icons/` (البناء بلا PIL ولا متصفح).
- التالي: باقي الدروس (E022–E100، P021–P100)، القطع المئة، REVIEW-QUEUE، Lighthouse، المراجعة العدائية، PR.

### 2026-12-01 ظهراً — حالة المتطلبات (docs/requirements.json)
**95 من 116 = 81.9%** (passes:true فقط مع دليل مطبوع). الأدلة: `npm run build` exit=0؛ cmp BRIEF = نفس الملف؛ ملفات محذوفة من main = 0؛ REGRESSION OK 67؛ SMOKE OK 76؛ ACCOUNTS OK 42؛ ACCOUNT PAGE OK 40؛ AI FUNCTION 27؛ AI TIERS 53؛ NO-3D 11؛ C172 24؛ SECURITY OK 63 (منها XSS)؛ V2 UI OK 27 (العارض والقمرة؛ كشف وأصلح خللاً في عرض نظام الوقود)؛ RTL CHECK OK 26 لقطة؛ check:3d OK؛ check:secrets OK؛ LINKS OK؛ validate `engineer=21 pilot=22 errors=0` (partial).
الباقي (21): R014 (ترجمات المكتبة والقطع الفرعية ما زالت بالصفحة)، R033 (Lighthouse)، R044–R050 وR052–R053 (الدروس 157 الباقية، القطع المئة، REVIEW-QUEUE، تدقيق كل الدفعات)، R081 (اختبار صفحة «حسابي» بالبيانات)، R086–R087 (محوّلا زين كاش v2 وكي كارد غير مُتحقق منهما مقابل وثائقهما — محجوبة من هنا)، R097 (الافتتاحية: المالك طلب سابقاً إلغاء المقدمة)، R108 (skill القطع لم تُجرَّب بنجاح بعد)، R110، R113 (مقارنة قبل/بعد مكتوبة)، R114–R116 (المراجعة العدائية، PR، التقرير).

### 2026-12-01 — توقف بطلب المالك («وقف الشغل حالياً»)
- أُوقف الكاتبان. المحفوظ: دروس المهندس E001–E030 (30)، والطيار P001–P026 + P030 + P077 (28) → `engineer=30 pilot=28 parts=0 errors=0`.
- مدقَّق ومصحَّح: E001–E021، P001–P010، P030، P077. غير مدقَّق بعد: E022–E030، P011–P026.
- **للاستئناف:** E031 وP027–P029 وP031 أولاً، ثم تدقيق E022–E031 وP011–P020 وP021–P031، ثم باقي الدفعات (حد أقصى 3 مساعدين معاً)، ثم القطع المئة (skill authoring-parts)، ثم REVIEW-QUEUE وLighthouse والمراجعة العدائية وPR.
- حالة المتطلبات: 95/116 (81.9%).

### 2026-12-01 مساءً — توقف ثانٍ بطلب المالك («وكف الشغل بشكل مبدئي»)
- أُوقف كل المساعدين (كاتبان + مدقق). المحفوظ: `engineer=36 pilot=32 parts=0 errors=0` (E001–E036، P001–P029 + P030 + P031 + P077).
- مدقَّق ومصحَّح: E001–E021، P001–P020، P030، P077 (43 درساً). تقارير: `docs/factcheck/batch-00/01/02/11/12`.
- تدقيق E022–E031 أُوقف قبل أن يكتب تقريره: يُعاد من البداية.
- **للاستئناف:** (1) تدقيق E022–E031 ثم تصحيحه؛ (2) كتابة E037–E040 وP032–P037 ثم باقي الدفعات؛ (3) تدقيق P021–P031 وE032–E036؛ (4) القطع المئة؛ (5) `npm run review:queue`؛ (6) Lighthouse، المراجعة العدائية والأمنية، PR. حد أقصى 3 مساعدين معاً.
- حالة المتطلبات: 95/116 (81.9%).

### 2026-12-03 — استئناف («كمل و طيني شكد كملت»)
- المكتوب: `engineer=58 pilot=52 parts=0 errors=0` (partial) → 110 من 200 درس.
- مدقَّق ومصحَّح: E001–E041، P001–P031، P077. تقرير `batch-05-E042-E051.md` (6 ملاحظات) والمصحح يشتغل.
- يشتغلون الآن (3): كاتب E057–E066، مصحح E042–E050، كاتب P052–P061.
- التالي: تدقيق P032–P041 وE052–E061، ثم القطع المئة (authoring-parts) بدفعات 20.
- المتطلبات: 98/116 (84.5%).

### 2026-12-03 مساءً — القطع المئة كاملة
- القطع: 100/100 بخمس دفعات (authoring-parts)؛ `parts=100 errors=0`؛ check:3d: 100 عقدة، لا قطعة ناقصة من المجسم.
- `test:security` صار يفحص تسرب نص القطع المدفوع (الوصف ونقاط الفحص وملاحظات الطيار) إلى `dist/site`: 300 probe، صفر تسرب على بناء المسودات (64 فحص OK).
- الدروس: `engineer=86 pilot=72` (158/200). مدقَّق ومصحَّح: E001–E061، P001–P051، P077 (113).
- تقارير جديدة: batch-06 (E052–E061، 4 بسيطة)، batch-14 (P032–P041، 5 بسيطة)، batch-15 (P042–P051، 1 متوسطة + 5 بسيطة)؛ كلها مصححة.
- E085 كُتب على تعليمة خاطئة مني (الإشعال الإلكتروني STC فقط)؛ البرومبت والحقيقة eis.standard_year يقولان إنه قياسي في الطائرات الجديدة من 2026 (prior_research) → مصحح يعمل.
- المتطلبات: 102/116 (87.9%) — R046 وR052 وR053 وR108 نجحت.

### 2026-12-03 عصراً — كل المحتوى مكتوب
- `validate-content` الصارم: `engineer=100 pilot=100 parts=100 errors=0`؛ `check.sh` صار صارماً. REVIEW-QUEUE: 1694 بنداً.
- مدقَّق ومصحَّح: E001–E071، P001–P061، P077 (133 درساً)؛ القطع 1–80.
- حد الـ5 ساعات أوقف 3 مدققين (E072–E081، P062–P071، القطع 81–100) واستؤنفوا بـSendMessage بعد إعادة الضبط.
- المتطلبات: 108/116 (93.1%). الباقي: R049 (التدقيق)، R114–R116 (المراجعة العدائية، PR، التقرير)، R014/R086/R087/R097 (معروفة، انظر OWNER-QUESTIONS).

### 2026-12-03 ليلاً — القطع المئة مدقَّقة
- تقارير جديدة: parts-05 (القطع 81–100: 1 متوسطة + 4 بسيطة)، batch-17 (P062–P071: 2 متوسطة + 1 بسيطة)، batch-09 (E082–E091: 1 بسيطة)؛ كلها مصححة.
- أهم التصحيحات: قاطع ALT FIELD في إجراء LOW VOLTS (وحدة تحكم المولد والمفتاح الرئيسي)، واتجاه حجب الرؤية بالجناح العالي والمنخفض (P063، P068)، و91.185(b) للرحلات الآلية فقط (P065).
- الإشعال الإلكتروني المزدوج: حقيقة مقترحة جديدة `eis.skyhawk_standard_year` = 2025 (TXTEIS، needs_review) للسكاي هوك، و2026 لبقية الطائرات المكبسية؛ طُبقت على بطاقة المغانيط والقمرة وE001/E013/E063/E085/P022/P072. ملاحظة الكتالوج للقطعة 85 ورقم ATA لسير المولد → OWNER-QUESTIONS §15.
- مدقَّق ومصحَّح: E001–E091، P001–P071، P077 (163/200 = 81.5%)؛ القطع 100/100.
- يشتغلون الآن (3): تدقيق E092–E100، P072–P082، P083–P091. الباقي بعدها: P092–P100.
