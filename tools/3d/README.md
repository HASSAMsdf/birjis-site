# خط إنتاج المجسّمات (tools/3d)

المجسّم الحالي لسيسنا 172 إجرائي (مرسوم بالكود: `site/v2/viewer/model.js`) لأن ملفات Sketchfab لم تصل.
عندما تضع ملفات GLB (بترخيص CC BY أو CC0 فقط، من جدول البرومبت) في `assets/source-models/`:

1. **سجل الترخيص**: احفظ صفحة المجسّم وJSON من `https://api.sketchfab.com/v3/models/<uid>` في `docs/licenses/` (المؤلف، الرابط، CC BY، التعديلات).
2. **التقسيم والأسماء** (Blender غير مثبت هنا؛ يدوياً في Blender): قطعة لكل part_id من `content/catalog/parts.json` (لاحقة `_l`/`_r` للمزدوج)، الأصل على خط المفصل للأسطح المتحركة، Custom Properties `part_id` و`system` و`explode_x/y/z`، تصدير GLB (+Y up، Apply Modifiers، Custom Properties، بلا Draco).
3. **الفحص**: `node tools/3d/inspect.mjs assets/source-models/c172.glb` يطبع الحجم والمثلثات والمواد والعقد المسماة، ويقارنها بالقطع المئة.
4. **التحسين بأسماء محفوظة**: `bash .claude/skills/optimizing-3d-models/scripts/optimize.sh in.glb out.glb 0.6` (gltfpack مع ‎-kn -km -ke، meshopt).
5. **نسختان**: `*-hero.glb` (‎-si 0.3) للتحميل الأول و`*-detail.glb` (‎-si 0.6) للاستكشاف؛ ضعهما في `site/v2/models/` واربطهما بالعارض.
6. **التحقق**: `npm run check:3d` (المثلثات وdraw calls والعقد).

بعد أي تعديل على `site/v2/viewer/model.js`: شغّل `node tools/legacy/c172_gen.mjs` (يبني نفس المجسّم للتطبيق القديم على three r128 في `src/js/186g-x_c172_model.gen.js`)، ثم `npm run check:3d` (يحدّث `content/c172/model-nodes.json`). `./check.sh` يفشل إذا الملف المولَّد قديم، و`tests/c172_gen_test.mjs` يقارن صناديق القطع المئة على r128 مع `model-nodes.json`.

الشعارات وعلامات التسجيل وشعارات شركات الطيران تُزال من الخامات قبل أي شيء.
