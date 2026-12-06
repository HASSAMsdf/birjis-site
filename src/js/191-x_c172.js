/* ---------- Cessna 172: where its own pages are (prefix c7) ----------
   The Cessna 172 is the fourth aircraft of the app (the owner: «اريده مرتبه على تريب الطائره الباقيه»): S.ac "c172", the «172» button
   last in the selector (src/app.html), the v2 model with its 100 named parts in the app's viewer and their cards (186g-186j). Its
   section-1 pages stay as well: on the website /c172/ (the full v2 viewer, the 200 lessons, the parts, the cockpit), in the owner's
   review copy and the public Claude link the pages that tools/pages/review_book.mjs writes next to the app (window.BIRJIS_C172). The
   Home card of section 1 links them (186e). The old 3D-only dialog and its separate «Cessna 172» button are retired to
   legacy/src/js/191-x_c172_dialog.js (not built). */
/* where the section's own pages are: the website's /c172/ (it has the birjis-acct meta from mksite.py), the pages a Claude copy names in
   window.BIRJIS_C172 (review copy: c172.html and index.html; public link: c172.html and lessons.html), or null in the plain Claude copy,
   which has none */
function c7Where(){ const o=window.BIRJIS_C172; if(o&&o.hub) return o; return document.querySelector('meta[name="birjis-acct"]')?{hub:"/c172/",lessons:"/c172/lessons/"}:null; }
