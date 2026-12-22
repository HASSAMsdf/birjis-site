# مصادر المهارات المنسوخة (فرع `cessna-3d`)

نُسخت يوم 2026-12-13 بالأوامر التي كتبها المالك حرفياً. لم تُعدَّل أي مهارة بعد النسخ، ولم تُكتب مهارة جديدة.
المجلدات التي كانت موجودة من قبل في `.claude/skills` (`authoring-lessons`، `authoring-parts`، `checking-rtl-ui`، `deploying-preview`، `fact-checking-content`، `optimizing-3d-models`) لم تُلمس.

| المهارة | المستودع | رقم الـcommit | تاريخ الـcommit | الرخصة |
|---|---|---|---|---|
| `threejs-fundamentals` | github.com/CloudAI-X/threejs-skills | `0e181866f095b5f06d005133876e926515390d95` | 2026-10-19 | MIT (`LICENSE` داخل المجلد) |
| `threejs-materials` | github.com/CloudAI-X/threejs-skills | `0e181866f095b5f06d005133876e926515390d95` | 2026-10-19 | MIT |
| `threejs-lighting` | github.com/CloudAI-X/threejs-skills | `0e181866f095b5f06d005133876e926515390d95` | 2026-10-19 | MIT |
| `threejs-textures` | github.com/CloudAI-X/threejs-skills | `0e181866f095b5f06d005133876e926515390d95` | 2026-10-19 | MIT |
| `threejs-performance` | github.com/CloudAI-X/threejs-skills | `0e181866f095b5f06d005133876e926515390d95` | 2026-10-19 | MIT |
| `threejs-geometry` (لأن المجسّم مبني بالكود) | github.com/CloudAI-X/threejs-skills | `0e181866f095b5f06d005133876e926515390d95` | 2026-10-19 | MIT |
| `webapp-testing` | github.com/anthropics/skills | `c82f95bc9d46711013adb11f692bcd915f559ce0` | 2026-12-04 | Apache 2.0 (`LICENSE.txt` داخل المجلد) |

لم تُنسخ: `threejs-loaders` و`threejs-asset-pipeline` (المجسّم ليس ملف GLB)، ولا `threejs-react-three-fiber`، ولا أي مهارة أخرى.

## الملفات المقروءة كاملة

`SKILL.md` في المجلدات السبعة، و`webapp-testing/scripts/with_server.py`، و`webapp-testing/examples/` (ثلاثة ملفات)، وملفات الرخصة.

## تعليمات تطلب تنزيل أو تشغيل شيء من الإنترنت (لم يُنفَّذ أي منها)

| أين | ماذا تطلب | ماذا فعلنا |
|---|---|---|
| `threejs-fundamentals` (السطور 53 إلى 79) | import map يحمّل three.js من `cdn.jsdelivr.net` (نسخة 0.186.0) | لا يُستعمل. three.js عندنا محفوظ داخل المشروع ويُحزم مع العارض. |
| `threejs-materials` و`threejs-lighting` و`threejs-textures` | تحميل ملف بيئة HDR (`HDRLoader` مع `environment.hdr` أو `sunset.hdr`) وصور خامات (`color.jpg`، `normal.jpg`...) | لا يُستعمل. خريطة البيئة والخامات تُرسم بالكود على canvas بلا أي ملف. |
| `threejs-textures` و`threejs-performance` | `KTX2Loader` (يحمّل مفكّك ضغط وقت التشغيل) | لا يُستعمل. |
| `threejs-geometry` | `FontLoader` مع ملف خط من مستودع three.js، و`mikktspace.module.js` | لا يُستعمل. |
| `threejs-performance` | يذكر حزمتَي `stats-gl` و`three-mesh-bvh` | لم تُثبَّت أي حزمة. |
| `webapp-testing/SKILL.md` | أمثلة بايثون تستعمل `playwright` لبايثون (غير مثبّت هنا)، وأمثلة تشغّل `npm run dev` | لم نثبّت شيئاً. الفحوص تُكتب بـNode مع Playwright والمتصفح المثبّتين مسبقاً. |
| `webapp-testing/scripts/with_server.py` | يشغّل أي أمر shell يُعطى له (`shell=True`) ثم ينتظر المنفذ | هو السكربت الوحيد المسموح بتشغيله. يُستعمل فقط لتشغيل خادم محلي على `dist/site`. |

ملاحظة: `webapp-testing/SKILL.md` يقول «لا تقرأ مصدر السكربت قبل تجربته». قاعدة المالك «اقرأ كل ملف نسخته كاملاً» تغلب، فقُرئ السكربت كله (105 سطور، لا يتصل بالإنترنت).

## أسماء في المهارات غير موجودة في إحدى نسختَي three.js عندنا

المهارات مكتوبة للإصدار r186. عندنا نسختان: العارض الجديد على 0.187، والتطبيق القديم على r128.

- **موجودة في 0.187 (العارض الجديد) وتُستعمل هناك فقط:** `Timer`، `AgXToneMapping`، `NeutralToneMapping`، `texture.colorSpace`، `scene.environmentIntensity`، `PCFShadowMap`.
- **غير موجودة في r128 (التطبيق القديم):** `Timer`، `AgXToneMapping`، `NeutralToneMapping`، `colorSpace` (هناك `encoding`)، `scene.environmentIntensity`، `CapsuleGeometry`، `BatchedMesh`، `RoomEnvironment`. ملف المجسّم المشترك `model.js` لا يستعمل أياً منها.
- **لا تُستعمل أصلاً:** `HDRLoader`، `WebGPURenderer` و`TSL`، `mesh.pivot`.
- لم تُرقَّ أي نسخة من three.js.

---

# الدفعة الثانية (فرع `cessna-flight`، 2026-12-14): القمرة الكاملة ولعبة الطيران

بأوامر المالك حرفياً (`git clone --depth 1` ثم `cp -R`). المستودعان `threejs-skills` و`skills` كانا مستنسخَين في `/tmp` من الدفعة الأولى، فتحققتُ بـ`git ls-remote origin HEAD` أن رأس كل منهما على GitHub هو نفس الـcommit المحلي، ولا تعديل محلي فيهما. `threejs-game-skills` استُنسخ جديداً.

| المستودع | `git rev-parse HEAD` | تاريخ الـcommit | تاريخ النسخ | الرخصة في الجذر |
|---|---|---|---|---|
| github.com/CloudAI-X/threejs-skills | `0e181866f095b5f06d005133876e926515390d95` | 2026-10-19 | 2026-12-14 | MIT (`LICENSE`) |
| github.com/majidmanzarpour/threejs-game-skills | `def2d5b2525bde4cfc1a4f4be33049f7a09c60c9` | 2026-12-10 | 2026-12-14 | MIT (`LICENSE`) |
| github.com/anthropics/skills | `c82f95bc9d46711013adb11f692bcd915f559ce0` | 2026-12-04 | 2026-12-14 | لا يوجد `LICENSE` في الجذر؛ `webapp-testing/LICENSE.txt` (Apache 2.0) داخل المجلد |

## ما نُسخ وما تُرك

| المهارة | المصدر | الحالة |
|---|---|---|
| `threejs-fundamentals` | threejs-skills | **موجودة من قبل: تُركت كما هي** |
| `threejs-interaction` | threejs-skills | نُسخت + `LICENSE` من جذر المستودع |
| `threejs-animation` | threejs-skills | نُسخت + `LICENSE` |
| `threejs-textures` | threejs-skills | **موجودة من قبل: تُركت** |
| `threejs-performance` | threejs-skills | **موجودة من قبل: تُركت** |
| `threejs-gameplay-systems` | threejs-game-skills | نُسخت كاملة (بأمر `cp -R`) + `LICENSE` |
| `threejs-game-ui-designer` | threejs-game-skills | نُسخت + `LICENSE` |
| `threejs-debug-profiler` | threejs-game-skills | نُسخت + `LICENSE` |
| `webapp-testing` | anthropics/skills | **موجودة من قبل: تُركت** |

لم تُنسخ: `threejs-game-director`، `threejs-3d-generator`، `threejs-image-generator`، `threejs-audio-generator`، `threejs-aaa-vfx-builder`، `threejs-aaa-graphics-builder`، `threejs-qa-release`، `threejs-react-three-fiber`، ولا أي مهارة أخرى. لم تُكتب مهارة جديدة ولم تُعدَّل مهارة منسوخة.

## ما يُؤخذ من `threejs-gameplay-systems` فقط (أمر المالك)

- منهج «صمّم أولاً» من `SKILL.md` (موجز التصميم، عقد حلقة اللعب، خطة المرحلة)، والملفان `references/game-feel.md` و`references/physics-engine-selection.md`.
- **لا يُشغَّل** `scripts/create_threejs_game.py`، و**لا يُستعمل** `assets/threejs-vite-game/` (TypeScript + Vite). نُسخ المجلد لأن أمر `cp -R` ينسخه، لكنه لا يدخل البناء ولا الموقع: `npm run build` لا يقرأ `.claude/`، والقالب لا يُثبَّت.
- `references/genre-design.md` قُرئ أيضاً لأنه ضمن المنسوخ، ولا يُعتمد عليه.

## الملفات المقروءة كاملة

كل ملف نُسخ في هذه الدفعة: `SKILL.md` الخمسة، و`agents/openai.yaml` الثلاثة، و`references/` الخمسة (`game-feel`، `genre-design`، `physics-engine-selection`، `ui-patterns`، `debug-playbook`)، و`scripts/create_threejs_game.py`، وكل ملفات القالب (`index.html`، `package.json`، `playwright.config.ts`، `tsconfig.json`، `vite.config.ts`، `.gitignore`، `src/**` الأحد عشر، `tests/**` الثلاثة، `scripts/inspect-threejs-canvas.mjs`). `package-lock.json` قائمة حزم بعناوين `registry.npmjs.org` فقط ولا تُنزَّل إلا بـ`npm install`.

## تعليمات تطلب تنزيل أو تشغيل شيء من الإنترنت (لم يُنفَّذ أي منها)

| أين | ماذا تطلب | ماذا فعلنا |
|---|---|---|
| `threejs-gameplay-systems/SKILL.md:22-26` | تشغيل `python3 scripts/create_threejs_game.py ./my-game` لنسخ قالب Vite | ممنوع بأمر المالك؛ لم يُشغَّل |
| `create_threejs_game.py:73` | يطبع «`npm install && npm run dev`» بعد النسخ | لم يُشغَّل |
| `threejs-gameplay-systems/SKILL.md:56` | «TypeScript، Vite، `lil-gui`، Rapier افتراضياً» | ممنوع (لا TypeScript ولا Vite ولا محرك فيزياء خارجي). JS عادي وفيزياء مكتوبة بأيدينا |
| `references/physics-engine-selection.md:20-22` | `npm install @dimforge/rapier3d-compat` | لم يُثبَّت. نأخذ منه فقط فكرة الخطوة الثابتة بخزّان زمن مع سقف، وتحديث الرسم من حالة الفيزياء في مكان واحد |
| القالب `package.json` / `package-lock.json` | حزم `three@0.184`، `vite@8`، `typescript@6`، `@playwright/test`، `lil-gui`، `pngjs`، Rapier | لم يُشغَّل `npm install` |
| القالب `playwright.config.ts:19` | تشغيل `npm run dev` (خادم Vite) | لم يُشغَّل |
| القالب `scripts/inspect-threejs-canvas.mjs:333` | عند الفشل يقترح `npx playwright install --no-shell chromium` | لم يُشغَّل؛ نستعمل Chromium المثبّت في الجلسة |
| القالب `tests/visual-regression.template.ts:5-7` | `npx playwright test ... --update-snapshots` | لم يُشغَّل |
| `threejs-game-ui-designer/SKILL.md:16` | تحميل مهارة `threejs-image-generator` لتوليد صور وأيقونات | المهارة غير منسوخة؛ لا صور مولَّدة. الأيقونات والرسوم بالكود |
| `threejs-interaction/SKILL.md` و`threejs-animation/SKILL.md` | أمثلة `GLTFLoader().loadAsync("model.glb")` و`three/addons/...` بلا import map محلي | لا ملفات GLB؛ المجسّم بالكود. `three/addons` يُحزم من `node_modules` بالبناء الموجود |
| `threejs-debug-profiler/references/debug-playbook.md` | إطلاق Chromium بـ`channel: 'chromium'` لقياس GPU حقيقي | لا GPU في الجلسة السحابية؛ القياس برمجي (SwiftShader) ويُذكر ذلك صراحة في كل رقم إطارات |

## أسماء في المهارات تخص إصداراً أحدث من نسختنا

المهارات مكتوبة لـr184–r186. وضع سيسنا الجديد يُبنى على **0.187** (`three-v2`) الموجود أصلاً في المشروع، فكل ما تذكره المهارات موجود فيه (`Timer`، `renderer.setAnimationLoop`، `three/addons/...`). التطبيق القديم (r128) لا يُمس في هذا الوضع. لم تُرقَّ أي نسخة من three.js. `WebGPURenderer` وTSL ممنوعان بأمر المالك ولا يُستعملان.

---

# الدفعة الثالثة (فرع `c172-plan`، 2026-12-22): مهارات الجودة العامة

بأوامر المالك حرفياً (برومت 2، `docs/OWNER-PROMPTS.md`): `git clone --depth 1` للمستودعات الأربعة (نجحت كلها)، عُرض محتوى مجلد `skills` بكل مستودع وكانت كل الأسماء المطلوبة موجودة، ثم نُسخت. لم تُعدَّل مهارة ولم تُكتب مهارة بديلة. ملف `LICENSE` من جذر المستودع وُضع داخل مجلد كل مهارة ما عندها رخصة.

| المهارة | المستودع | رقم الـcommit | تاريخ الـcommit | تاريخ النسخ | الرخصة | الحالة |
|---|---|---|---|---|---|---|
| `webapp-testing` | github.com/anthropics/skills | `719bc4d770751e89b8937629f83a2f87bcdef070` | 2026-12-22 | 2026-12-22 | Apache 2.0 | موجودة، ونفس الملفات بالضبط |
| `frontend-design` (ما كانت ظاهرة بالجلسة) | github.com/anthropics/skills | `719bc4d770751e89b8937629f83a2f87bcdef070` | 2026-12-22 | 2026-12-22 | Apache 2.0 | جديدة |
| `emil-design-eng` | github.com/emilkowalski/skills | `82d613b20ae1ef6e8c1951232d8f8edabf784f95` | 2026-12-17 | 2026-12-22 | MIT | جديدة |
| `mobile-native` | github.com/emilkowalski/skills | `82d613b20ae1ef6e8c1951232d8f8edabf784f95` | 2026-12-17 | 2026-12-22 | MIT | جديدة |
| `threejs-fundamentals` | github.com/CloudAI-X/threejs-skills | `208aaaf983468db1eb9d110ad3cb53afbd0039eb` | 2026-12-22 | 2026-12-22 | MIT | تحدّثت (كانت من `0e18186`) |
| `threejs-interaction` | github.com/CloudAI-X/threejs-skills | `208aaaf983468db1eb9d110ad3cb53afbd0039eb` | 2026-12-22 | 2026-12-22 | MIT | تحدّثت |
| `threejs-performance` | github.com/CloudAI-X/threejs-skills | `208aaaf983468db1eb9d110ad3cb53afbd0039eb` | 2026-12-22 | 2026-12-22 | MIT | تحدّثت |
| `threejs-geometry` | github.com/CloudAI-X/threejs-skills | `208aaaf983468db1eb9d110ad3cb53afbd0039eb` | 2026-12-22 | 2026-12-22 | MIT | تحدّثت |
| `performance` | github.com/addyosmani/web-quality-skills | `afa8da942115f2961fdbfa80807ea0b232ff6c00` | 2026-08-24 | 2026-12-22 | MIT | جديدة |
| `core-web-vitals` | github.com/addyosmani/web-quality-skills | `afa8da942115f2961fdbfa80807ea0b232ff6c00` | 2026-08-24 | 2026-12-22 | MIT | جديدة |
| `accessibility` | github.com/addyosmani/web-quality-skills | `afa8da942115f2961fdbfa80807ea0b232ff6c00` | 2026-08-24 | 2026-12-22 | MIT | جديدة |

النسخة القديمة من مهارات three.js الأربع محفوظة بتاريخ git (قبل commit هذه الدفعة). بقية مهارات three.js (`animation`، `materials`، `lighting`، `textures`) بقت على نسختها السابقة لأن البرومت ما طلبها.

مهارات بيرجس السبع (`birjis-ui-verify`، `birjis-design-system`، `birjis-app-experience`، `birjis-lesson-author`، `birjis-part-author`، `birjis-catalog-expand`، `aviation-fact-check`) ظاهرة بالجلسة كإضافات من حساب المالك، فما احتاج `docs/birjis-skills.zip` (وهو ما وصل). إذا فُتحت جلسة وما ظهرت بيها، يحتاج الملف.

## الملفات المقروءة

كل ملف جديد كاملاً: `SKILL.md` في المجلدات الستة الجديدة، و`performance/references/` (`MEASUREMENT`، `RUM`)، و`core-web-vitals/references/` (`INP`، `CLS`، `LCP`)، و`accessibility/references/` (`A11Y-PATTERNS`، `WCAG`). ومن مهارات three.js الأربع قُرئ كل سطر تغيّر عن نسختنا السابقة (المقروءة كاملة بالدفعتين الأولى والثانية). `webapp-testing` ما تغيّر بيها شي.

## تعليمات تطلب تنزيل أو تشغيل شيء (لم يُنفَّذ أي منها)

| أين | ماذا تطلب | ماذا نفعل |
|---|---|---|
| `accessibility/SKILL.md:413` | `npx lighthouse https://example.com` (ينزّل Lighthouse) | لا يُشغَّل |
| `accessibility/SKILL.md:416` | `npm install @axe-core/cli -g` | لا يُثبَّت |
| `accessibility/references/WCAG.md:178-185` | برامج وإضافات متصفح (axe DevTools، WAVE، NVDA، Colour Contrast Analyser) | لا شيء منها يُنزَّل |
| `performance` و`core-web-vitals` | أداة Chrome DevTools MCP، وLighthouse CLI، ومكتبة `web-vitals` | غير مثبّتة ولا تُثبَّت؛ نقيس بـPlaywright الموجود |
| `performance/references/MEASUREMENT.md` | PageSpeed Insights وCrUX (ترسل رابط الموقع لخدمة خارجية، وCrUX API يحتاج مفتاحاً) | لا يُستعمل بلا موافقة المالك |
| `performance/references/RUM.md` | كود يرسل قياسات الزوار إلى `/rum` | لا يُضاف (المهارة نفسها تطلب إذناً) |
| `performance/SKILL.md` | أمثلة تربط `fonts.googleapis.com` وسكربتات طرف ثالث | لا تُستعمل؛ خطوطنا ومكتبتنا داخل الصفحة |
| `emil-design-eng/SKILL.md` | أمثلة بمكتبة Motion (`motion/react`) وBase UI | لا مكتبة جديدة (قاعدة المالك 10)؛ نأخذ القيم بـCSS |
| `emil-design-eng/SKILL.md:113` | منحنيات حركة من `easing.dev` و`easings.co` | لا تُفتح؛ منحنياتنا بالـtokens |
| `mobile-native/SKILL.md` | تشغيل خادم على `0.0.0.0` وفتحه من موبايل بالشبكة | لا يُشغَّل هنا؛ التجربة على موبايل حقيقي يسويها المالك |
| `threejs-fundamentals/SKILL.md:60-76` | import map يحمّل three.js من `cdn.jsdelivr.net` (0.188.0) | لا يُستعمل |
| `webapp-testing/scripts/with_server.py` | يشغّل أي أمر shell يُعطى له | السكربت الوحيد المسموح |

الباقي روابط قراءة فقط: `aiforui.dev`، `web.dev`، `developer.chrome.com`، `developer.mozilla.org`، `developers.google.com`، `blog.cloudflare.com`، `github.com/GoogleChrome/web-vitals`، `github.com/ChromeDevTools/chrome-devtools-mcp`، `w3.org`، `dequeuniversity.com`.

## ملاحظات عند الاستعمال

- **three.js r188:** المهارات الأربع صارت مكتوبة لـr188، والمشروع على 0.187 (العارض الجديد ولعبة الطيران) وr128 (التطبيق). أسماء تذكرها المهارة على أنها جديدة: `GPUTimer`، `lod.transition`، `arrayCamera.perCameraFrustumCulled`. تأكد من وجود الاسم بنسختنا قبل استعماله. لا ترقية.
- **روابط داخلية لمهارات ما نُسخت:** `emil-design-eng` يشير إلى `choreograph`، و`mobile-native` إلى `animate` و`review-animations`، و`accessibility` إلى `web-quality-audit`.
- **عند التعارض** تغلب قواعد المالك ومهارات بيرجس (`birjis-design-system`): العربية وRTL، لا خط جديد، لا مكتبة جديدة. أمثلة هذه المهارات تستعمل `left`/`top` أحياناً؛ عندنا خصائص منطقية.
