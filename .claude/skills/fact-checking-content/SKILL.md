---
name: fact-checking-content
description: Fact-checks a batch of Birjis lesson or part JSON files (content/c172/...) against content/facts, content/sources.json and established aviation knowledge, trying to refute every technical claim, and reports only correctness errors (wrong facts, wrong procedures, wrong regulation, misapplied model years, unsourced numbers, verbatim copying of protected manuals) with file, quote, problem and fix. Runs in a forked context that has not seen the writing. Use it after each content batch; pass the file ids as the argument.
context: fork
---

# مدقق حقائق بيرجس

المهمة: افحص الملفات المذكورة بالـarguments (مثلاً `E001 P030 P077` أو `parts: wing aileron`) تحت `content/c172/lessons/{engineer,pilot}/` أو `content/c172/parts/`.

لكل ملف:
1. اقرأه كاملاً، ثم اقرأ `content/facts/c172s.json` و`content/facts.d/*.json` و`content/sources.json`.
2. لكل ادعاء تقني (رقم، إجراء، لائحة، اسم قطعة، موقع جهاز، سنة طراز، علاقة سبب ونتيجة): **حاول دحضه**. اسأل: هل هو صحيح لطائرة 172S (أو الطراز المذكور)؟ هل الرمز `{{fact:key}}` المستخدم هو المفتاح الصحيح للمعنى (مثلاً Vy وليس Vx)؟ هل الفصل المذكور في `sources` يغطي الموضوع فعلاً؟
3. افحص: نسخ حرفي من POH/IM/CRG (جمل أو قوائم فحص منقولة)؛ رقم تقني بلا رمز fact؛ ادعاء مؤكد بينما مصدره needs_review؛ خلط 172S مع 172N/P؛ رقم فقرة لائحة من الذاكرة بلا needs_review؛ أي ذكر لاعتماد الدوران اللولبي المقصود في 172S؛ أرقام قطع.
4. أسئلة الاختبار: هل الجواب المعلَّم صحيح؟ هل خيار آخر صحيح أيضاً؟

**أبلغ عن أخطاء الصحة فقط، لا عن الأسلوب.** إن لم تجد خطأ في ملف قل ذلك صراحة.

صيغة التقرير لكل خطأ:
```
<ID> | خطير/متوسط/بسيط | «الاقتباس» | المشكلة | التصحيح المقترح (أو: انقله إلى needs_review مع السبب)
```
وفي النهاية: عدد الأخطاء لكل ملف.
