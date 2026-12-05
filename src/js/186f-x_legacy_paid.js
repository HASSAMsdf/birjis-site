/* ---------- v2: the airliner library's paid text lives on the server (prefix lp) ----------
   tools/pages/legacy_split.mjs blanks intro / note / quiz / eq / ref of every lesson but the first of each book in the WEBSITE page
   (the Claude copy keeps everything). When an entitled user opens such a lesson, the text is fetched from /api/legacy/lesson/<book>/<i>
   (netlify/functions/content.mjs checks section 2 or 3, or a monthly subscriber before v2) and put back into LESSONS before drawing. */
const LP={busy:new Set()};
const lpNeeds=(b,i)=>{ const l=LESSONS[b]&&LESSONS[b][i]; return !!(ACCT.v2&&l&&l.intro===null&&!acC7Book(b)); };   /* the Cessna books (186l) are never the library's */
/* the English of a paid lesson left the page's dictionary too: it comes with the lesson ({hash: english}) and is merged into IL.d
   now, or when the dictionary loads later (English chosen after the lesson was opened) */
/* only well-formed entries (security review I1): a key is an 8-character dictionary hash (this also keeps out __proto__), a value
   is plain text, because dictionary values can reach innerHTML. A "<" that cannot open a tag stays: four library lines are maths
   ("0 < K < 20"), and the HTML parser keeps "< " as text */
function lpClean(map){ const o={}; if(!map||typeof map!=="object") return o; for(const k of Object.keys(map)){ const v=map[k]; if(/^[A-Za-z0-9_-]{8}$/.test(k)&&typeof v==="string"&&!/<[A-Za-z\/!?]/.test(v)) o[k]=v; } return o; }
function lpEn(map){ map=lpClean(map); if(!Object.keys(map).length) return; IL.lpd=Object.assign(IL.lpd||{},map); if(IL.d){ Object.assign(IL.d,map); IL.cache.clear(); } }
(function(){ const o=ilExtraMerge; ilExtraMerge=function(){ o(); if(IL.lpd&&IL.d){ Object.assign(IL.d,IL.lpd); IL.cache.clear(); } }; })();
function lpFetch(b,i){
  return fetch(`/api/legacy/lesson/${encodeURIComponent(b)}/${i|0}`,{credentials:"same-origin"}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(j=>{
    lpEn(j.en);
    const l=LESSONS[b][i], f=j.lesson||{}; ["intro","note","quiz","eq","ref"].forEach(k=>{ l[k]=f[k]!=null?f[k]:(k==="ref"?"":[]); }); try{ LIDXC=null; }catch(e){} return true; });
}
ilExtra([["جارٍ تحميل الدرس…","Loading the lesson…"],["تعذّر تحميل الدرس من الخادم. تأكد من الاتصال ثم أعد المحاولة.","The lesson could not be loaded from the server. Check the connection and try again."],["أعد المحاولة","Try again"]]);
(function(){
  const orig=lrnOpen;
  lrnOpen=function(b,i,scroll){
    if(!lpNeeds(b,i)||(typeof acLocked==="function"&&acLocked("lesson",b,i))) return orig(b,i,scroll);   /* free, already here, or locked: as before */
    const art=LRN.el&&LRN.el.querySelector("#lArt"); const key=b+":"+i; LRN.book=b; LRN.i=i;
    if(art) art.innerHTML=`<header class="lhd"><h3>${esc(LESSONS[b][i].ar)}</h3><p class="en">${esc(LESSONS[b][i].en||"")}</p></header><p class="lpWait">${esc(ilTA("جارٍ تحميل الدرس…","Loading the lesson…"))}</p>`;
    if(LP.busy.has(key)) return; LP.busy.add(key);
    lpFetch(b,i).then(()=>{ LP.busy.delete(key); if(LRN.book===b&&LRN.i===i) orig(b,i,scroll); },e=>{ LP.busy.delete(key);
      if(art&&LRN.book===b&&LRN.i===i) art.innerHTML=`<header class="lhd"><h3>${esc(LESSONS[b][i].ar)}</h3></header><p role="alert">${esc(ilTA("تعذّر تحميل الدرس من الخادم. تأكد من الاتصال ثم أعد المحاولة.","The lesson could not be loaded from the server. Check the connection and try again."))}</p><button type="button" class="btn" data-lpretry="1">${esc(ilTA("أعد المحاولة","Try again"))}</button>`;
      const rb=art&&art.querySelector("[data-lpretry]"); if(rb) rb.onclick=()=>lrnOpen(b,i,scroll); });
  };
})();
