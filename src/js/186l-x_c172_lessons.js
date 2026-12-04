/* ---------- Cessna 172: its 200 lessons as two books of the Lessons tab (prefix c7l) ----------
   The catalog (C7D.lessons, 186h: id, track, module, titles, the build's free flag) becomes two books after the 14 library books:
   LBOOK.c7e (engineer, E001–E100) and LBOOK.c7p (pilot, P001–P100), group «سيسنا 172». They are appended, never inserted, so every
   walk of Object.keys(LESSONS) (the Claude copies' first 25 free lessons, lesson of the day, tests) meets the library first, as before.
   Progress keys are the app's own: c7e:<i> / c7p:<i> in catalog order (the catalog is a fixed contract, catalog_from_brief.py --check).
   A lesson's TEXT is never in this file or in the page: it lives in one place per copy (c7State, 186j):
     "inline"  the owner's private review copy (BIRJIS_C172.full): C7_INLINE.lessons, written by tools/pages/review_book.mjs only;
     "fetch"   the website, for a lesson listed in this deploy's visibility meta (birjis-c7l, tools/pages/c7_site.mjs): /api/lesson/1/<id>;
     "review"  the website, for a lesson this deploy does not publish yet (every draft in production): «الدرس قيد المراجعة», no request;
     "absent"  the Claude copies: the title and the lock box («على موقع بيرجس»), for everyone, the owner too (the text is not in this copy).
   The state comes first and the lock second (acLocked "lesson", 186c: the first lesson of each module is free, the rest section 1).
   Counts: dlStats() and the Home totals leave out the Cessna lessons this copy does not show, so a production build keeps «274 درساً
   من 14 كتاباً» (AMENDMENTS B5, PLAN D17). */
const C7L={at:{}, pick:null};   /* at: lesson id → [book, index] */
const C7L_BOOK={engineer:"c7e",pilot:"c7p"};
const C7L_TXT={
  grp:["سيسنا 172","Cessna 172"],
  c7e:["سيسنا 172: مسار المهندس","Cessna 172: engineer track"],
  c7p:["سيسنا 172: مسار الطيار","Cessna 172: pilot track"],
  rev:["الدرس قيد المراجعة: يُنشر نصّه بعد أن يراجعه مهندس أو طيار مؤهل.","This lesson is under review: its text is published once a qualified engineer or pilot has checked it."]};
/* a module's title without its lesson count («…، 8 دروس»); in English the module's number and its ATA chapters (the catalog has no
   English module titles) */
function c7lModT(m){ const t=String((typeof C7D!=="undefined"&&C7D.modules&&C7D.modules[m])||""); return t.replace(/،\s*\d+\s*(دروس|درساً|درسا|درس)\s*$/,"").trim(); }
function c7lModEn(m){ const a=/\((ATA [^)]*)\)/.exec(c7lModT(m)); return "Module "+m+(a?" ("+a[1]+")":""); }
const c7lBook=b=>!!(LBOOK[b]&&LBOOK[b].ac==="c172");
(function(){
  const rows=(typeof C7D!=="undefined"&&C7D.lessons)||[];
  ["c7e","c7p"].forEach(b=>{ LBOOK[b]={ar:C7L_TXT[b][0],en:C7L_TXT[b][1],au:"",grp:"c172",c7:b==="c7e"?"engineer":"pilot",ac:"c172"}; LESSONS[b]=[]; });
  rows.forEach(r=>{ const b=C7L_BOOK[r[1]]; if(!b) return; const L=LESSONS[b], mt=c7lModT(r[2]);
    C7L.at[r[0]]=[b,L.length];
    /* a stub: every field another module reads (search, tutor, journey, spaced review, placement) has a safe empty value; ar/en go into
       innerHTML raw in the library code, so they are escaped once here */
    L.push({id:r[0],ar:esc(r[3]),en:esc(r[4]),mod:r[2],modT:esc(mt),free:!!r[5],alt:r[0]+" "+r[2]+" "+mt,
      intro:[],note:[],eq:[],quiz:[],ref:"",ctl:[],tog:[],pre:[],ro:()=>[],draw(){},_c7:1}); });
  dlSetGroups({c172:C7L_TXT.grp[0]});
  c7Extra(Object.keys(C7L_TXT).map(k=>C7L_TXT[k]).concat(rows.map(r=>[r[3],r[4]])));
})();
/* does this copy show the lesson at all (its text inline, or published in this deploy)? Locked or not: a published lesson counts */
function c7lShown(b,i){ const l=LESSONS[b]&&LESSONS[b][i]; if(!l||!l._c7) return true; const s=c7State("lesson",l.id); return s==="inline"||s==="fetch"; }
/* the Cessna lessons this copy does not show: [book, index] */
function c7lHidden(){ const o=[]; ["c7e","c7p"].forEach(b=>(LESSONS[b]||[]).forEach((l,i)=>{ if(!c7lShown(b,i)) o.push([b,i]); })); return o; }
(function(){
  const oS=dlStats, oT=totalLessons, oD=totalDone;
  dlStats=function(){ const s=oS(); ["c7e","c7p"].forEach(b=>{ const L=LESSONS[b]||[]; if(!L.length) return; const n=L.filter((l,i)=>c7lShown(b,i)).length;
    s.lessons-=L.length-n; if(!n) s.books--; }); return s; };
  totalLessons=function(){ return oT()-c7lHidden().length; };
  totalDone=function(){ return oD()-c7lHidden().filter(([b,i])=>LDONE.has(b+":"+i)).length; };
})();
/* ---- opening a Cessna lesson: the state first, then the lock, then its text ---- */
function c7lNote(k){ return `<p class="status c7lst" role="note">${C7L_TXT[k][0]}</p>`; }
function c7lLock(){ return `<div class="acLockBox">${acLockHTML("lesson",AC_SEC.c172)}</div>`; }
function c7lHead(b,i,full){ const L=LESSONS[b], l=L[i];
  return `<header class="lhd"><span class="status">الدرس ${i+1} من ${L.length} · ${LBOOK[b].ar}</span><div class="lhrow"><h3>${l.ar}</h3>${full?starBtn(lessonKey(b,i)):""}</div><span class="len">${l.en}</span>${c7lMeta(l)}</header>`; }
function c7lMeta(l){ const en=IL.lang==="en", m=en?esc(c7lModEn(l.mod)):`الوحدة <bdi>${esc(l.mod)}</bdi> · ${l.modT}`;
  return `<p class="status c7lmeta" data-il-skip>${m}</p>`; }
/* the lesson's frame without its text (a lock, «قيد المراجعة»): what lrnOpen does for a locked lesson, with the Cessna's own box */
function c7lFrame(b,i,html,scroll){
  LRN.book=b; LRN.i=i; LRN.qok={}; lrnInit();
  const el=LRN.el; if(!el) return;
  el.querySelectorAll("[data-book]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.book===b));
  el.querySelector("#lIdx").innerHTML=lrnIdx(); lrnIdxScroll();
  const art=el.querySelector("#lArt"); art.innerHTML=c7lHead(b,i,false)+html; LRN.cv=null;
  try{ localStorage.setItem("atlas-lrn",JSON.stringify({b,i})); }catch(e){}
  if(scroll&&art.scrollIntoView) art.scrollIntoView({behavior:"smooth",block:"start"});
}
(function(){
  const orig=lrnOpen;
  lrnOpen=function(b,i,scroll){
    const l=LESSONS[b]&&LESSONS[b][i];
    if(!l||!l._c7) return orig(b,i,scroll);
    const st=c7State("lesson",l.id);
    if(st==="absent") return c7lFrame(b,i,c7lLock(),scroll);
    if(st==="review") return c7lFrame(b,i,c7lNote("rev"),scroll);
    if(acLocked("lesson",b,i)) return c7lFrame(b,i,c7lLock(),scroll);
    return c7lFrame(b,i,c7lNote("rev"),scroll);   /* its text (inline / fetch): C3, C4 */
  };
})();
