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
