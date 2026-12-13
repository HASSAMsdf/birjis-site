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
