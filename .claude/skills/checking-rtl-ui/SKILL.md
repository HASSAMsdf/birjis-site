---
name: checking-rtl-ui
description: Takes Playwright screenshots of the Birjis v2 pages at 390×844 and 1440×900 and checks the Arabic right-to-left rules automatically (lang/dir in the markup, no horizontal scroll, no physical left/right CSS in site/v2, Latin terms isolated in bdi, inputs dir=auto, the cockpit panel not mirrored), then lists what to look at by eye. Use it after any change to site/v2 or tools/pages.
---

# فحص واجهة RTL

1. ابنِ: `npm run build` (أو `PUBLISH_DRAFTS=true node tools/pages/build.mjs` لرؤية المسودات).
2. شغّل بالضبط: `node ${CLAUDE_SKILL_DIR}/scripts/rtl-check.mjs docs/screenshots/after`
3. افتح اللقطات الناتجة وانظر بعينك إلى قائمة الفحص:
   - النص يبدأ من اليمين، والعناوين والأزرار بمحاذاة البداية.
   - المصطلحات الإنجليزية والأرقام والوحدات لا تتبعثر داخل الجمل العربية (bdi).
   - الأسهم (السابق/التالي) معكوسة، أما الشعار وأيقونة التشغيل فلا.
   - لوحة القمرة غير معكوسة (المقود الأيسر يسار، والخانق في الوسط)، والبطاقات عربية.
   - لا قص للنص ولا تمرير أفقي على 390px، وأهداف اللمس 44px تقريباً.
4. اكتب الفروق في progress.md وأصلحها.
