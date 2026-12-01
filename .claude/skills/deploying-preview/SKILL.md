---
name: deploying-preview
description: Publishes the upgrade/birjis-v2 branch as a Netlify Deploy Preview (never production) by pushing the branch and opening or updating its pull request on HASSAMsdf/birjis-site, then reports the preview link and what to test. Manual only.
disable-model-invocation: true
---

# نشر معاينة (Deploy Preview) — يدوي فقط

الإنتاج (`main` ← birjis.netlify.app) لا يُلمس أبداً هنا.

1. `./check.sh` يجب أن ينجح، و`npm run check:secrets` نظيف.
2. `git push -u hassam upgrade/birjis-v2`.
3. افتح (أو حدّث) Pull Request من `upgrade/birjis-v2` إلى `main` على `HASSAMsdf/birjis-site` (اتبع قالب PR إن وُجد). لا تدمجه.
4. Netlify يبني تلقائياً رابطاً بالشكل `deploy-preview-<رقم PR>--<اسم الموقع>.netlify.app` (المسودات ظاهرة، والدفع التجريبي mock يعمل، ومخزن الاشتراكات منفصل عن الإنتاج).
5. إن لم يكن الموقع مربوطاً بـGit: `npx netlify-cli deploy --build` (بدون `--prod`؛ تحقق من الخيارات بـ`--help`).
6. أعطِ المالك الرابط وقائمة التجربة: الدخول، شراء تجريبي، كود تفعيل، درس مدفوع، القمرة، العارض، صفحة المشرف.
