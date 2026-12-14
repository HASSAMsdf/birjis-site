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
