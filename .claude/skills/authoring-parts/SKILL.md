---
name: authoring-parts
description: Writes or revises Birjis Cessna 172 part cards (content/c172/parts/<part_id>.json, the 100 parts of content/catalog/parts.json) in clear Arabic — function, 80–200-word description, location, engineer inspection points, pilot notes, related parts and lessons — with numbers only as {{fact:key}} tokens and sources from content/sources.json, then fills camera/explode from the 3D model and runs the validator. Use it when a part card is created or fixed after a fact-check.
---

# كتابة بطاقة قطعة (سيسنا 172)

اقرأ مرة واحدة: `.claude/skills/authoring-lessons/reference/pack.md` و`style-guide.md` (نفس قواعد الأرقام والمصادر وحقوق النشر)، و`content/schemas/part.schema.json`، وسطر القطعة في `content/catalog/parts.json`.

## الحقول
- من الكتالوج حرفياً: `id`، `no`، `group`، `ata`، `name_ar`، `name_en`. `section` = 1.
- `function_ar`: سطر واحد (5–160 حرفاً) يقول وظيفتها. هذا السطر **عام** (يظهر للزوار).
- `description_ar`: 80–200 كلمة (مدفوع): ما هي، كيف تعمل، علاقتها بالأنظمة، مثال من الورشة أو المطار.
- `location_ar`: أين هي على الطائرة.
- `mesh_nodes`: `["<id>"]` (اسم العقدة في المجسّم = معرف القطعة). القطع المعلَّمة «تخطيطي داخلي» بالكتالوج: `"schematic": true` أيضاً.
- `camera` و`explode`: ضع `{"pos":[0,0,0],"target":[0,0,0]}` و`[0,0,0]`؛ يملؤها `node tools/content/fill_part_geometry.mjs` من المجسّم.
- `inspection_ar[]` (للمهندس: ماذا تفحص ولماذا، بلا عزوم أو توترات أو حدود بأرقام من أدلة مدفوعة)، `pilot_notes_ar[]` (للطيار: ما يراه في الفحص الخارجي أو القمرة).
- `materials_ar[]` و`fasteners_ar[]`: **فقط** إن كان لديك مصدر عام (AC 43.13 أو AMT) — وإلا احذف الحقلين.
- `related[]`: معرفات قطع موجودة. `lessons[]`: معرفات دروس من الكتالوجين (E/P) ذات صلة فعلية.
- `facts_used[]`، `sources[]` (≥1 مع الفصل/القسم)، `status`: `"draft"`، أو `"needs_review"` للقطع المعلَّمة verify بالكتالوج. `needs_review[]`: كل ادعاء غير مؤكد.
- **لا أرقام قطع P/N أبداً.**
- **الإنجليزي مع العربي** (وضع التطبيق الإنجليزي يعرضه): `function_en` (عام مثل `function_ar`)، `description_en`، `location_en`، `inspection_en[]`، `pilot_notes_en[]`، و`materials_en[]`/`fasteners_en[]` إن وُجد العربي. القوائم بنفس طول العربي وترتيبه، ونفس رموز `{{fact:key}}` بالضبط، بلا حرف عربي وبلا رقم غير موجود بالعربي. `needs_review` و`sources` لا تُترجم، و`name_en` من الكتالوج.

## بعد الكتابة
`node tools/content/fill_part_geometry.mjs <id...>` ثم `node scripts/validate-content.mjs --partial --only=<id> --warn --en-required` حتى `errors=0`.
بعدها `node tools/legacy/c172_gen.mjs` حتى تتحدّث ملفات السيسنا داخل التطبيق (`src/js/*.gen.js`)، وإلا `./check.sh` يفشل.
