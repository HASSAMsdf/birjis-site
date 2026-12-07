---
name: authoring-lessons
description: Writes or revises one Birjis Cessna 172 lesson (engineer E001–E100 or pilot P001–P100) as a JSON file under content/c172/lessons/, in clear Arabic, with every technical number taken from content/facts as {{fact:key}} tokens, sources from content/sources.json, glossary terms, 3D and cockpit links and a quiz, then runs the content validator until it passes. Use it whenever a lesson file is created, rewritten or fixed after a fact-check.
---

# كتابة درس بيرجس (سيسنا 172)

اقرأ أولاً `reference/style-guide.md` (القواعد الكاملة) و`reference/example-lesson.json` (الدرس الذهبي).

## الخطوات

1. خذ سطر الدرس من `content/catalog/engineer.json` أو `pilot.json`: `id` و`module` و`order` و`title_ar` و`title_en` تُنسخ كما هي حرفياً. `sources_hint` يقول أي مصادر وفصول تستخدم.
2. اقرأ `content/facts/c172s.json` (والملفات في `content/facts.d/`)، و`content/sources.json`، و`content/glossary.json` (و`content/glossary.d/`)، و`content/catalog/parts.json`، و`content/diagrams.json`.
3. اكتب الملف `content/c172/lessons/<track>/<ID>.json` حسب `content/schemas/lesson.schema.json`.
4. شغّل بالضبط: `node scripts/validate-content.mjs --partial --only=<ID> --warn --en-required` وصحّح حتى `errors=0` (`--en-required`: الإنجليزي الناقص خطأ لا تحذير). راجع كل تحذير «bare numbers».
5. مصطلح جديد غير موجود ← `content/glossary.d/<ID>.json`. رقم ضروري غير موجود ← `content/facts.d/<ID>.json` بحالة `needs_review` ومصدر من sources.json، ولا تخمّن القيمة: إن لم تكن متأكداً فلا تكتب الرقم أصلاً واكتب الفكرة بلا رقم.
6. **الإنجليزي مع العربي في نفس الملف** (وضع التطبيق الإنجليزي يعرضه، وبدونه يبقى الدرس عربياً مع سطر «Arabic only for now»): لكل نص عربي X أخ إنجليزي باسم X مع `_ar` ← `_en`، أو `X_en` إذا ما بيه `_ar`: `summary_en`، `objectives_en[]`، وفي كتل `body`: `heading_en` و`text_en` (text/callout)، `title_en` و`items_en[]` (steps)، `caption_en` (diagram)، `label_en` (show3d/cockpit)، `q_en`/`a_en` (check)؛ وفي `quiz`: `q_en` و`choices_en[]` و`explain_en`. القوائم بنفس الطول وبنفس الترتيب (رقم الجواب `answer` واحد للغتين)، ونفس رموز `{{fact:key}}` بالضبط، بلا حرف عربي وبلا رقم غير موجود بالعربي. `needs_review` و`sources` و`note` لا تُترجم، و`title_en` من الكتالوج. الإنجليزي ترجمة لنصّنا العربي بكلماتنا، مو نص من دليل.
7. لا تغيّر `status` عن `draft` أبداً، ولا تلمس ملفات دروس أخرى.
8. إذا غيّرت facts أو sources أو glossary أو الكتالوج: شغّل `node tools/legacy/c172_gen.mjs` حتى تتحدّث ملفات السيسنا داخل التطبيق (`src/js/*.gen.js`)، وإلا `./check.sh` يفشل.

## أهم ثلاث قواعد
- **لا رقم تقني بوحدة إلا `{{fact:key}}`**. الرمز يُعرض «القيمة + الوحدة» (مثلاً `{{fact:speed.vne}}` ← «163 KIAS»)، فلا تكتب الوحدة بعده.
- **لا نسخ حرفي** من وثائق Cessna/Textron أو Garmin أو Lycoming: حقائق فقط بكلماتك. نصوص FAA تُترجم وتُكيَّف مع ذكر المصدر.
- **الشك ← `needs_review`** مع السبب، لا ثقة زائفة.
