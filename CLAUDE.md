# CLAUDE.md — بيرجس / Birjis

> عند الضغط (compacting) احتفظ دائماً بقائمة الملفات المعدّلة وأوامر الاختبار.
> الذاكرة الطويلة القديمة (الخطوات 0–3، النسخ 32–37): `docs/HISTORY-CLAUDE.md`. البرومبت الكامل لـv2: `docs/BRIEF.md`.
> ابدأ أي جلسة بـ: `docs/BRIEF.md`، `PLAN.md`، `progress.md`، `docs/requirements.json`، `git log --oneline -20`.

## قواعد ثابتة
- **اسأل المالك قبل أي قرار، حتى أصغر شغلة تافهة (طلبه 2026-12-22):** سؤال قصير وواضح باسمه، «أسوي هيجي؟»، ويا خيار مقترح. لا تقرر عنه شي يشوفه (شكل، نص، ترتيب، رابط، نشر، حذف). اجمع الأسئلة سوا حتى ما توقف شغله كل شوي. اللي جاوب عليه من قبل لا تعيد سؤاله.
- **اشتغل من وحدك ولا توقف (طلبه 2026-12-23):** «كمل وحدك ولا تجي كل ساعة تسألني… مو كل ساعة تجيني وتقول لي ها اكمل وما اكمل». لا تسأله «أكمل؟» ولا توقف على ملف ناقص إذا الشغل ينعمل من اللي موجود بالمشروع: خذ الخيار المقترح القابل للرجوع، سجّله، واجمع أسئلته بآخر تقرير الدفعة. اللي يبقى ينتظر كلمته: النشر على الرابط، الحذف، الدمج بـ`main`، وأي شي ما يرجع.
- **الموقع = رابط Claude الأساسي (`L9GAR…`) وبس (طلب المالك 2026-12-22، كرّره مرتين: «نوتيفاي انساه»، «لا تبصر على نوتيفاي»):** كل نشر وكل فحص وكل كلام وياه عن «الموقع» يعني هذا الرابط. لا تشتغل على Netlify ولا تذكره له ولا تسأله عنه، حتى لو برومت بملفه يذكره، إلا إذا هو طلبه بكلامه. كود Netlify الموجود يبقى بمكانه بلا حذف.
- كلّم المالك بالعربية العراقية البسيطة. لا شعارات شركات (Boeing/Airbus/Cessna/Textron/Garmin/Lycoming) ولا شركات طيران.
- لا تخترع رقماً: الأرقام من `content/facts/` فقط، وغير المؤكد `needs_review` + `TODO-VERIFY.md`.
- لا تحذف ميزة أو درساً أو ترجمة (انقل إلى `legacy/` إن لزم). مفاتيح التخزين القديمة (`atlas-`، `birjis-`، `bw-`، IndexedDB `birjis-notes`) تبقى تُقرأ.
- الإشعار «للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة» يبقى.
- تحسين واحد لكل commit، وادفع بعد كل خطوة. لا تدّعِ أن شيئاً يعمل بدون تشغيله.
- العمل على `upgrade/birjis-v2` فقط. `main` = الإنتاج (birjis.netlify.app ينشر تلقائياً): لا دمج بدون موافقة المالك.
- الريموت: `hassam` = `github.com/HASSAMsdf/birjis-site` (الخاص). `origin` القديم يرفض الدفع.

## الأوامر
| الأمر | ماذا يفعل |
|---|---|
| `npm run build` | `build.sh` (التطبيق) ← `mksite.py` (حزمة `dist/site`) ← `legacy_split.mjs` (نصوص مكتبة الطائرات المدفوعة وتفاصيل قطعها الفرعية تخرج من الصفحة) ← `paid.mjs` (المحتوى المدفوع إلى `build/paid/content.json` داخل دالة المحتوى فقط) ← `c7_site.mjs` (أرقام دروس وقطع سيسنا التي ينشرها هذا النشر: meta في صفحة الموقع) ← `tools/pages/build.mjs` (صفحات v2) ← `scripts/deploy-check.mjs --files` (الحزمة سليمة وإلا يفشل البناء) |
| `./check.sh` | بالترتيب: `c172_gen --check` ← البناء ← c172_gen_test + fly_phys_test ← validate:content ← الأسرار ← html-validate ← الروابط ← smoke ← no3d ← ai_function ← account ← codes ← acct_page ← codes_page ← c172 ← c172_app ← `review_book.mjs` + c172_labs ← ai ← fly_c172_d8 ← fly_c172_d9 ← regression ← security ← zaincash_v2 ← v2_ui ← check:3d ← check:cessna3d. اختبارات الإطارات حساسة للمعالج: لا تشغّل اختبارين بـPlaywright في الوقت نفسه |
| `CHECK_JOBS=3 ./check.sh` | نفس الخطوات، ثلاث فحوص سوا (البناء أولاً وحده، وفحصا السرعة آخراً وحدهما). `CHECK_LIST=1` يطبع القائمة، `CHECK_ONLY='walk\|radio'` يشغّل جزءاً (بلا «ALL CHECKS PASSED»)، `CHECK_LOGS=<مجلد>` لسجل كل خطوة. فحص جديد = سطر `step <first\|pool\|last> <ثواني> '<أمر>'` |
| `node tests/sim/index.mjs` | حساب لعبة الطيران بلا متصفح (الأنظمة، الطيران، الشاشات، المهمات، التقييم)؛ `BIRJIS_SIM_JOBS` عدد الملفات سوا. ملف واحد: `node --test tests/sim/<اسم>.test.mjs` |
| `node tests/flight_*_test.js` | صفحة الطيران بمتصفح: `cockpit` (كل عنصر على الأرض)، `controls_air` (كل عنصر والطائرة تطير؛ `--write` يكتب `docs/controls-air-check.json`، و`AIR_IDS`/`AIR_BLOCKS` لجزء)، `missions_fly` (كل مهمة لتقييمها)، `mission`، `full`، `walk`، `radio`، `free`، `circuit`، `sim_hook`، `perf`. كلها داخل check.sh وبعد البناء |
| `node tools/flight/controls_table.mjs` | يكتب `docs/cockpit-controls-table.md` والأقسام المولَّدة بـ`docs/flight-report.md` (بين `<!-- gen:… -->`) من `data/cockpit-controls.json` ونتائج الفحصين. شغّله بعد أي تعديل على العناصر؛ `--check` بفحص Node. `controls_check.mjs` يكتب `docs/controls-check.json`، و`fdm_calibrate.mjs --check` يعيد معايرة الطيران |
| `npm run test:fly` | فيزياء الطيران بلا متصفح: الطائرات الكبيرة مطابقة بالبت للّقطات، ومعايرة السيسنا. `--update`/`--update-cover` لتغيير مقصود في الطائرات الكبيرة فقط، و`--update-c172` للسيسنا |
| `npm run review:book` | نسخة المراجعة الخاصة `dist/review` (فيها نص سيسنا المدفوع؛ لا تُنشر إلا خاصة) والنسخة العامة `dist/app`، ثم `review_book_test` (لا شيء مدفوع في `dist/app`). `npm run test:labs` = هي + مختبرات الدروس الـ200 |
| `npm run validate:content` | المخطط، 100/100/100، المراجع، لا أرقام حرة، مصدر حكومي لكل درس، وتطابق الإنجليزي (`*_en`) مع العربي. `--partial` أثناء العمل، `--only=E001,P030`، `--warn`، `--en-required` (أو `EN_REQUIRED=1`: الإنجليزي الناقص خطأ؛ مشغّل في check.sh بعد ما اكتملت الترجمات، و`VALIDATE_FLAGS` يضيف أعلامه بعده) |
| `npm run test:security` | 401/402، عزل الأقسام، انتهاء الصلاحية، webhook مزوّر/مكرر، الأكواد، التسرب إلى `dist/site` |
| `node tests/codes_test.mjs` و`node tests/codes_page_test.mjs` | أكواد التفعيل: الأول الخادم وحده (صح، غلط، مستخدم، ملغي، منتهي، الحدود، السباق، اللوحة، السجل)؛ والثاني من أولها لآخرها بمتصفح على 390 و1280 مع دوال الخادم الحقيقية (بعد البناء؛ `--shots <مجلد>` للصور) |
| `npm run test:zaincash` | محوّل زين كاش v2 مقابل بوابة وهمية محلية (OAuth2، init، inquiry، reverse، JWT العودة، webhook). الحقول `FIELDS` غير مؤكدة بعد مقابل وثائقهم |
| `npm run check:3d` | مثلثات/draw calls للعارض + يكتب `content/c172/model-nodes.json` |
| `npm run check:cessna3d` | عارض سيسنا قطعة قطعة (جوال وحاسبة): بطاقات القطع المئة من القائمة وبضغطة حقيقية على الصورة، الألوان السبعة، البيئات الأربع (والأولى الخلفية الفاتحة)، التفكيك، داخل الطائرة، لوحة المحرك، `?parts=wing`، سقف دقة البكسل، نوم حلقة الرسم، dispose، والكونسول؛ وما وجدته مراجعة الفرع: قطعة وحدها ثم «أظهر الكل»، نظام قطعه داخل المحرك، إضاءة القطعة المختارة مع «داخل الطائرة»، «إعادة الضبط» بعد التشغيل، وبحركة مفعّلة (بلا reduced-motion): رسمة واحدة لكل إطار، رابط درس قطعته الداخلية ليست الأولى، رجوع قطع المحرك بعد المختبر، ورجوع الصورة بعد ضياع الـWebGL context. يكتب `docs/cessna-3d-check.json` |
| `node tests/look_test.js [app\|view\|sizes\|parts]` | طريقتا عرض القطعة المختارة (القرار 110): «الشكل الحقيقي» (`site/v2/viewer/look.js`) و«مكانها بالأصفر»، بالتطبيق وعارض الموقع، جوال وحاسبة؛ والصورة الصفراء ترجع نفسها نقطة بنقطة؛ و`parts` كل قطع الكتالوج. بعد البناء و`review_book.mjs` |
| `npm run check:deploy` | الفحص السريع قبل النشر (أقل من دقيقة): الحزمة كاملة، والرئيسية والصفحات الأساسية ودرس وقطعة والمجسّم تفتح بمتصفح على 390 و1280 بلا خطأ. نصفه الأول (`--files`) آخر خطوة بـ`npm run build` فيوقف النشر على Netlify. `npm run check:live` نفسه على العنوان الرسمي بعد النشر |
| `node tests/rescue_test.mjs` | صفحة الخطأ وزراها والـservice worker (`tools/rescue/`، للموقع فقط لا لنسخ Claude): مضيف ميت، بلا نت، زائر قديم، صفحة ناقصة، تحويلات الدخول. `sw.js` لا يحفظ أي صفحة، ولا يلمس `/api/` |
| `node tests/one_aircraft_test.js` | ماكو أي طائرة نفاثة ولا خطاب قديم للجمهور بأي تبويب أو صفحة (عربي وإنجليزي، 390 و1280)، والبحث والعدادات ودرس اليوم وقطعة اليوم والروابط القديمة والتقدّم القديم. بعد `npm run build` و`node tools/pages/review_book.mjs`. فحوص الطائرات النفاثة نفسها تلف المتصفح بـ`tests/lib/all_aircraft.cjs` حتى تشوف الأربع |
| `node tests/first_open_test.js` | أول شاشة برابط Claude (`dist/claude`) مثل موبايل بكارت رسوم حقيقي. باقي الفحوص ترسم بلا كارت، والتطبيق وقتها يتخطى المقدمة، فلا تشوفها. لازم ينجح قبل كل نشر على الرابط |
| نشر رابط Claude | `node tools/pages/review_book.mjs` يكتب `dist/claude` (نحو 65 ملف): أربع صفحات، وأربعة ملفات برمجة لصفحة التطبيق باسم فيه علامة محتواها (`three`، `data`، `app`، `lessons`)، ونصوص الدروس `txt-<وحدة>` (التطبيق يجيب نص الوحدة وقت فتح درسها)، و`les-<وحدة>` و`card-<مجموعة>` لصفحة `lessons.html`. انشر **كل** الملفات بـ`mode: replace` حتى ما تبقى ملفات قديمة. ولا ملف فوق 9 ميغا: صفحة 9.8 ميغا ما انراجعت، والناس من بره ما كدروا يفتحونها (2026-12-24)؛ جواب كل نشر يقول إذا النسخة اللي قبلها ما انراجعت، فاقراه |
| `npm run check:secrets` | قبل كل commit |
| `PUBLISH_DRAFTS=true node tools/pages/build.mjs` | يُظهر المسودات (مثل deploy preview) |
| `npm run legacy:extract` | فقط إذا تغيّرت دروس المكتبة القديمة أو تفاصيل القطع الفرعية للطائرات الكبيرة في `src/js`: يكتب `content/legacy/lessons.json` و`parts.json` (يحتاج Playwright) |
| `node tools/content/catalog_from_brief.py --check` | الكتالوجات = ملاحق البرومبت حرفياً |
| `node tools/legacy/lesson_class.mjs` | تصنيف دروس المكتبة الـ274 (برومت 5): من `content/legacy/lesson-class.json` يكتب علامة الإخفاء `src/js/000-visible~lessons.gen.js` والجدول المقروء `docs/THEORY-LESSONS-CLASS.md`. شغّله بعد أي تعديل بالملف؛ `--check` داخل check.sh. بعد تعديل درس: `npm run build` ثم `npm run legacy:extract` ثم البناء مرة ثانية، و`done:true` بالملف |
| `node tests/hidden_lessons_test.js` | الدروس المخفية (91): بلا حذف ولا تغيير ترتيب، وما تطلع بأي قائمة أو عداد أو بحث أو مراجعة أو خطة أو جواب ميسلون، والتقدّم المحفوظ باقٍ. بعد البناء و`review_book.mjs` |
| `node tests/ui_faults_test.js [site\|app\|learn\|flight]` | عيوب جولة الواجهة (برومت 6، القائمة `docs/UI-FAULTS.md`) ما ترجع: صفحات الموقع، التطبيق، الدروس والبحث والقاموس وتبديل اللغة، والطيران. بعد البناء و`review_book.mjs`؛ `NODE_PATH=$(npm root -g)` |
| `npm run lessons:quick` ثم `node tests/cessna_lessons_test.js [itf:3,…]` | تحويل درس مكتبة للسيسنا (10 ثواني): بناء + النص المدفوع + الإنجليزي + نسخ Claude، ثم فحص القراءات والرسم والإنجليزي وزر العرض. الصور: `node tools/legacy/lesson_shots.cjs <مجلد> itf:3 [--page]`. الدليل الكامل: `docs/THEORY-LESSONS-HOWTO.md`. الإنجليزي بـ`content/legacy/lessons-en.d/<كتاب>.json` (يدخل القاموس بـ`tools/legacy/lessons_en.mjs` من `build.sh`)، وممنوع `ilExtra` لنص درس لأنه يبقى بالصفحة العامة. بعدها `npm run build` و`test:security` |
| `python3 tools/content/author_pack.py` | يحدّث حزمة الكتّاب بعد تعديل facts/glossary |
| `node tools/legacy/c172_gen.mjs` | يكتب ملفات السيسنا المولَّدة بالتطبيق (`186g` المجسّم، `186h` البيانات العامة، `186i` القمرة، `161b` الطيران). شغّله بعد تعديل: الكتالوج، `content/c172/parts` (الوظيفة والكاميرا والتفكيك)، `cockpit.json`، `model-nodes.json`، facts/facts.d، `sources.json`، `docs/factcheck/flight-facts.md`، `site/v2/render.mjs`، `viewer/model.js`، `viewer/tours.js`، `site/v2/cockpit/`، `site/v2/diagrams/` (أسماء ملفات SVG، تدخل `186h`)، `base.css`، `161-p8p.js` أو `123-x_fly_deck~fe.js`؛ `--check` في check.sh وvalidate:content |

## أين الأشياء
- **أي طائرة تظهر (قرار المالك 2026-12-23، برومت 4):** السيسنا 172 وحدها. التطبيق: `src/js/000-visible.js` (`AC_VIS`، `acVis(ac)`، `JETS`، `TAB_HIDE`؛ والقطع `partShown(id)` بـ`002`). الموقع والخادم: `"visible": false` بـ`content/sections.json` (القسمان 2 و3 يبقى رقمهما وأكوادهما، وروابطهما القديمة تروح للسيسنا). محتوى 737 و747 وA380 باقٍ بالمشروع بلا صفحة. أي قائمة أو عداد أو بحث جديد يمر على هالدوال، وأي مقارنة جديدة بطائرة نفاثة لا تنكتب خارجها. التقدّم المحفوظ اللي يذكر طائرة مخفية يُقرأ ولا يُعرض ولا يُمسح. المقارنة الكاملة: `docs/prompt4-changes.md`.
- **دروس المكتبة الـ274 (برومت 5، 2026-12-23):** كل درس صنفه بـ`content/legacy/lesson-class.json`: `cessna` (مثاله السيسنا، ويتحوّل بدفعات من 5)، `general` (نظرية عامة)، `hide` (مخفي بعلامة). الظاهر يمر على `lesOn(b,i)`، `lesN(b)`، `lesNo(b,i)`، `lesStep`، `lesNear` بـ`000-visible.js`؛ أي قائمة أو عداد جديد لدروس المكتبة لازم يستعملها. التقدّم محفوظ بترتيب الدرس بالكتاب، فلا يُحذف درس ولا يتغيّر مكانه. الدرس المتحوّل يقرأ الثابت `LCS` (السيسنا، `056-p6a.js`)، لا `lac()`، ورسم السيسنا `lcessna()`.
- **التطبيق القديم** (A380/747/737 وسيسنا 172، 274 درساً للمكتبة، القمرة، الطيران، AMM، الدفتر، ميسلون): `src/app.html` + `src/js/*` بترتيب `src/manifest.txt` (r128). ملفات v2 فيه: `186e-x_sections.js` (بطاقات الأقسام و`?ac=`)، `186f-x_legacy_paid.js` (جلب نص الدروس المدفوعة)، `186f1` (تفاصيل القطع الفرعية للطائرات الكبيرة من الخادم)، و`acLocked` في `186c`.
- **سيسنا داخل التطبيق** (الطائرة الرابعة، البادئة `c7`): `161b` (ثوابت الطيران، مولَّد)، `186g`/`186h`/`186i` (المجسّم والبيانات العامة والقمرة، مولَّدة: لا تُعدَّل باليد)، `186j` (السيسنا كطائرة: `c7State` حسب النسخة، البطاقات)، `186k` (تبويب القمرة)، `186k1`–`186k5` (مختبرات الدروس؛ `docs/C172-LABS.md`)، `186l` (كتابا الدروس)، `186m`/`186n`/`186o` (الطيران، لوحة GA، منظر المقعد)، `186p` (إضافات 3D)، `191` (روابط صفحات القسم).
- **صفحات v2**: `site/v2/` (`render.mjs` يهرّب كل نص؛ `common.js`؛ `base.css`؛ `viewer/` عارض سيسنا على three r187؛ `cockpit/`)، ومولّدها `tools/pages/build.mjs`.
- **طريقتا عرض القطعة المختارة (طلب المالك 2026-12-27، القرار 110):** دگمتان: «الشكل الحقيقي» (القطعة وحدها بمعدنها، `site/v2/viewer/look.js` للعارض وللتطبيق سوا داخل حزمة `C7M`) و«مكانها بالأصفر» (الخلفية الفاتحة والقطعة الكهرمانية، وما يتغيّر أبداً بسبب الأولى). بالتطبيق `186s-x_c172_look.js` و`GL.look`، وبالعارض `.vlook` بـ`main.js`. الاختيار بمفتاح `birjis-look`. قطعة جديدة تدخل وحدها؛ لون المادة من اسم مادتها (`KINDS`/`BASE`/`SYSTEM`)، والشاشات من `LIT`.
- **مكوّن الحركة (برومت 7، 2026-12-23):** `site/v2/motion/` (`player.js` شريط السحب والتشغيل والإيقاف والإعادة، `kit.js`، `page.js`، `scenes/`)، ستة أنواع: مجسم، تفكيك وتركيب، جريان نظام، قمرة وشاشة، مشهد طيران، مخطط متحرك. شكل كتلة `motion` بملف الدرس ومدققها: `tools/SPEC.md` §5. بالتطبيق: الحزمة المولَّدة `186q` (العام `C7MO`، يكتبها `c172_gen.mjs`) ويركّبها `186r`. المالك وافق على شكل الحركة وأمر ببرومت 8 على كل الدروس (2026-12-23). كتابة حركة درس: `docs/MOTIONS-HOWTO.md`؛ الرسوم المشتركة `site/v2/motion/draw.js` (والطائرة من جنب وفوق `air172.js`، مولَّد)؛ `node tools/motion/look.cjs E067 --out <مجلد>` يفحصها ويصوّرها بثواني بلا بناء؛ `put.mjs` يضع الكتلة بالدرس؛ `index.mjs` يكتب قائمة المشاهد. الفحص: `node --test tests/motion_scenes.test.mjs` و`tests/motion_test.js`.
- **لعبة الطيران وقمرة سيسنا الحيّة** `/c172/flight/` (الفرع `cessna-flight`): `site/v2/flight/` (الواجهة: `main.js` القلب، `cockpit3d.js`، `hits.js`، `ui.js`، `controls.js`، `mission_view.js`، `world*.js`)، `sim/` (الحساب، وحدات بلا DOM: `systems.js`، `avionics.js`، `fdm.js`، `mission.js`، `score.js`، `logbook.js`)، `data/` (العناصر، القيم بمصادرها، القوائم، المهمات، العالم؛ لا رقم بالكود). النصوص المدفوعة مفاتيح `flight_walk`، `flight_radio`، `mfd_checklists`، `flight_game` بـ`content/c172/cockpit-modes.json`، ورا `gate()`. الفحوص تستعمل كلاماً بديلاً ولا تنسخها. التقرير `docs/flight-report.md`، العقد `docs/flight-contract.md`، القرارات `docs/flight-decisions.md`.
- **المحتوى**: `content/catalog/` (عقد ثابت)، `content/c172/lessons/{engineer,pilot}/`، `content/c172/parts/`، `content/c172/cockpit.json`، `content/facts/` + `facts.d/`، `content/glossary.json` + `glossary.d/`، `content/sources.json`، `content/sections.json`، `content/zones.json`، `content/legacy/lessons.json` (نص المكتبة المدفوع؛ لا يُنشر)، `content/legacy/parts.json` (تفاصيل القطع الفرعية المدفوعة؛ لا يُنشر)، `content/c172/cockpit-modes.json` (نصوص أوضاع القمرة المدفوعة).
- **الخادم**: `netlify/functions/` — `account.mjs` (الدخول)، `ask.mjs` (ميسلون)، `commerce.mjs` (الأقسام/الحساب/الحالة/العودة/webhooks/التقدم/mock)، `checkout.mjs`، `redeem.mjs`، `admin2.mjs`، `content.mjs` (الدروس والقطع المدفوعة)، `reminders.mjs` (يومي). `netlify/lib/commerce.mjs` (الصلاحيات بكتابة شرطية)، `netlify/lib/payments/` (mock، zaincash v2، qicard، fib/paytabs مطفأة).
- **الدخول بكود (قرار المالك 2026-12-22):** لا دفع ولا اشتراك ولا درس بلا كود. المفتاح `config/access.json` (`payments:false`، `free_lessons:false`). كود التفعيل `BRJS-XXXX-XXXX-XXXX` لطالب واحد، والخادم يحفظ أثره (HMAC بـ`VOUCHER_PEPPER`، 16 حرفاً على الأقل) لا نصه. اللوحة `/admin/` (`site/v2/admin.js` ← `/api/admin2/codes*`، `/tries`)، وخانة الطالب `/account/#code` و`186c`/`186d-x_acct~signin.js` بالتطبيق ← `/api/redeem`. دروس المكتبة يفتحها كود أي قسم، ومنها السيسنا (قرار المالك 2026-12-23؛ `libSecs` بـ`content.mjs` و`AC_LIB` بـ`186c`). كل قفل على الموقع فيه زر «عندي كود»، ولا سعر ولا «اشترك» بأي واجهة. كود الدفع باقٍ ومعطَّل (`paymentsOn()` بـ`netlify/lib/acct.mjs`)، و`config/pricing.json` له فقط. الأسرار على الخادم فقط؛ القائمة في `.env.example`.
- **الوثائق**: `PLAN.md`، `progress.md`، `docs/OWNER-QUESTIONS.md`، `docs/REGRESSION.md`، `docs/factcheck/`، `docs/DEPLOY.md`، `docs/C172-LABS.md`، `TODO-VERIFY.md`.

## قواعد RTL
- `<html lang="ar" dir="rtl">` في الـmarkup. CSS بخصائص منطقية فقط (`margin-inline-*`، `inset-inline-*`، `text-align:start`).
- الإنجليزي والأرقام والوحدات داخل `<bdi>` (يفعله `render.mjs` تلقائياً). كل حقل إدخال `dir="auto"`.
- الأسهم الاتجاهية تنعكس (`.dir-icon`)؛ لوحة القمرة `dir="ltr"` ولا تنعكس أبداً.
- أرقام غربية بـ`Intl.NumberFormat("en-US")`. الخط IBM Plex Sans Arabic مستضاف ذاتياً (OFL).
- الفحص: skill `checking-rtl-ui`.

## قواعد المحتوى والأرقام
- كل رقم بوحدة في درس أو قطعة = `{{fact:key}}` (يُعرض «القيمة الوحدة»). لا مفتاح بلا مصدر. المقترح الجديد في `content/facts.d/<ID>.json` بحالة `needs_review` فقط. الرقم المحسوب من أرقام مطبوعة يدخل `c172s.json` مع معادلته (`calc`) من حقائق `verified`، والمدقق يعيد الحساب.
- وثائق FAA/eCFR تُترجم وتُكيَّف مع ذكر المصدر؛ وثائق Cessna/Garmin/Lycoming حقائق فقط بكلماتنا. لا P/N ولا عزوم ولا توترات.
- الدروس المولَّدة `draft` حتى مراجعة بشرية؛ الإنتاج لا يعرض المسودات (`PUBLISH_DRAFTS`).
- **الإنجليزي (`*_en`)**: لكل نص عربي X في درس أو قطعة أو `cockpit.json` أو `cockpit-modes.json` أخ إنجليزي في نفس الملف: `_ar` ← `_en` (`summary_en`، `description_en`، `step_en`) أو `X_en` إذا ما بيه `_ar` (`text_en`، `items_en`، `checklist_steps_en`). القوائم بنفس الطول، ونفس رموز `{{fact:key}}`، بلا حرف عربي ولا رقم غير موجود بالعربي؛ `needs_review` و`sources` و`note` لا تُترجم، و`title_en`/`name_en` من الكتالوج. كل `*_en` مدفوع أو عام مثل عربيه بالضبط (`paid.mjs`، `c172_gen`، `leak.cjs`). التطبيق بالإنجليزي يعرضه، والنص بلا إنجليزي يبقى عربياً (`lang="ar" dir="rtl"`) مع سطر «Arabic only for now» فقط عند وجوده. validate:content يحسب `en_missing` (تحذير) ويرفض الإنجليزي المخالف (خطأ)؛ `--en-required` يجعل الناقص خطأ.
- الكتابة: skills `authoring-lessons` و`authoring-parts`؛ التدقيق: `fact-checking-content` بسياق نظيف؛ التقارير في `docs/factcheck/`.

## قواعد الأمان
- لا أسرار في الواجهة أو المستودع. الصلاحيات يكتبها الخادم فقط. السعر من الخادم؛ المتصفح يرسل رقم القسم فقط.
- المحتوى المدفوع لا يدخل `dist/site` أبداً (يُختبر بـ`test:security`). الردود المدفوعة `Cache-Control: private, no-store`.
- webhook: تحقق ← تحميل الدفعة ← مطابقة المبلغ/العملة/المستخدم ← حدث `onlyIfNew` ← منح بالـETag ← 200. لا منح بدون استعلام حالة البوابة.
- المعاينات تكتب في مخزن `birjis-commerce-preview` (bindDeploy): دفعة mock لا تفتح الإنتاج. الـmock مطفأ في الإنتاج.
- الوضع اليوم (`docs/OWNER-QUESTIONS.md` §13): نصوص دروس المكتبة وتفاصيل القطع الفرعية للطائرات الكبيرة وترجماتها الإنجليزية (`legacy_split.mjs`، `/api/legacy/`)، ونصوص دروس سيسنا وبطاقات قطعها ونصوص أوضاع قمرتها (`/api/lesson/1`، `/api/part/1`، `/api/cockpit/1`) تأتي من الخادم فقط؛ ما يبقى في الصفحة هو القفل والكود التفاعلي. نسخ Claude تبقى فيها نصوص الطائرات الكبيرة (معاينات، ليست الموقع)، ونص سيسنا المدفوع كاملاً في نسختين خاصتين: نسخة المراجعة (`6x8pn…`) والتطبيق الكامل (`L9GAR…`)؛ الثانية عامة ومفتوحة باختيار المالك (2026-12-22، من `dist/claude`)، والأولى المفروض خاصة وهي هسه مفتوحة بعد (المالك وحده يغيّرها من Share)، والرابط العام (`S4WK1…`) فيه العناوين فقط.

## قواعد المالك

> نص المالك كما هو (برومت 1، 2026-12-22). تسري على كل جلسة قادمة. البرومتات الـ11 كاملة: `docs/OWNER-PROMPTS.md`، ومكان الشغل: `docs/C172-MASTER-PLAN.md`.

1. الشغل على السيسنا 172 فقط. طائرات 737 و747 و A380 لا يُعدَّل محتواها.
2. الدقة أولاً: كل رقم وكل إجراء من مصدر عام، ويمر على مهارة aviation-fact-check بسياق نظيف. ما لا مصدر له لا يُكتب.
3. ملفات مجلد docs تلميح لا دليل: العناوين والمراجع ووصف الحركات والأمثلة تتأكد منها قبل الكتابة.
4. دفعات صغيرة: 5 دروس أو 10 قطع بالدفعة. بعد كل دفعة: npm run validate:content و ./check.sh ثم aviation-fact-check ثم birjis-ui-verify، وcommit واحد.
5. الكتالوج إلحاق فقط: لا تغيّر معرّف أو عنوان أو ترتيب أي عنصر موجود، ولا تمسح تقدّم المستخدمين.
6. status يبقى draft. ممنوع بأي مكان: «معتمد»، «يُدرَّس في الجامعة»، أو ادعاء دعم جهة رسمية.
7. كل درس له حركة خاصة به، والدرس الجديد بلا حركته غير منجز.
8. كل قطعة لها شكل ثلاثي الأبعاد حقيقي على المجسم، تنفصل عن القطعة الأم بحركة تفكيك، وبطاقتها فيها الوظيفة وملاحظات للطالب والموقع وما يُفحص. لا قطعة schematic. القطعة التي لا تُرسم حالتها blocked.
9. الموقع يخاطب «طلبة الطيران». مسارا «المهندس» و«الطيار» يبقيان اسمين لتصنيف الدروس.
10. لا React ولا Tailwind ولا مكتبة جديدة إلا لسبب مكتوب. الشغل على فرع مستقل.
11. الأداء يُقاس على مقاس الموبايل بعد كل دفعة. إذا نزل بشكل واضح، توقف وأخبر المالك.
12. الصدق بالتقرير: لا تدّعِ إنجازاً لم يمر على الفحص. بنهاية كل دفعة تقرير قصير بالعربي: ما أُنجز، ما توقف ولماذا، وما التالي.
13. توقف واسأل المالك عند: تعارض معرّفات أو تكرار محتمل، عنصر لا ينطبق على طراز 172S، عنصر بلا مصدر عام، أو قرار لا يمكن التراجع عنه.
14. حدّث docs/C172-MASTER-PLAN.md بنهاية كل دفعة: المرحلة، آخر دفعة انتهت، والدفعة التالية.

**للتنفيذ:** الفرع المستقل لهذه الخطة هو `c172-plan` (من `cessna-flight`). برومت واحد بكل مرة، والوقوف بعده للعرض على المالك.
