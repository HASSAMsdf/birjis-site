/* ---------- Cessna 172: its 200 lessons as two books of the Lessons tab (prefix c7l) ----------
   The catalog (C7D.lessons, 186h: id, track, module, titles, the build's free flag) becomes two books after the 14 library books:
   LBOOK.c7e (engineer, E001–E100) and LBOOK.c7p (pilot, P001–P100), group «سيسنا 172». They are appended, never inserted, so every
   walk of Object.keys(LESSONS) (lesson of the day, tests) meets the library first, as before.
   Progress keys are the app's own: c7e:<i> / c7p:<i> in catalog order (the catalog is a fixed contract, catalog_from_brief.py --check).
   A lesson's TEXT is never in this file or in the page: it lives in one place per copy (c7State, 186j):
     "inline"  the owner's private review copy (BIRJIS_C172.full): C7_INLINE.lessons, written by tools/pages/review_book.mjs only;
     "fetch"   the website, for a lesson listed in this deploy's visibility meta (birjis-c7l, tools/pages/c7_site.mjs): /api/lesson/1/<id>
               (c7lGet / c7lFetch below: 200 the text, 404 «قيد المراجعة», 401 sign in, 402 the lock, no answer «أعد المحاولة»);
     "review"  the website, for a lesson this deploy does not publish yet (every draft in production): «الدرس قيد المراجعة», no request;
     "absent"  the Claude copies: the title and the lock box («على موقع بيرجس»), for everyone, the owner too (the text is not in this copy).
   The state comes first and the lock second (acLocked "lesson", 186c: every lesson is section 1, opened by a code; the build's free flag is false for all: config/access.json).
   Counts: dlStats() and the Home totals leave out the Cessna lessons this copy does not show, so a production build counts the
   library alone (AMENDMENTS B5, PLAN D17), and of the library the lessons not marked hidden (lesOn, 000-visible.js).
   Labs: each lesson has one of the 40 Cessna labs (186k1-186k5: a canvas, sliders, buttons and readouts, as in the library), drawn
   only where the lesson's text is (c7lLab, c7lArt).
   Links: a lesson's «اعرض على الطائرة» and «اعرض في القمرة» act inside the app (c7lLinks, c7ShowParts 186j, c7Cockpit 186k), and
   c7OpenLesson(id) opens a lesson from a part card or anywhere else. Meyslon, the lesson of the day, the daily plan and the journey know
   the Cessna lessons (they skip the ones this copy does not show), and on the website a finished lesson joins the /c172/ pages' progress. */
const C7L={at:{}, pick:null};   /* at: lesson id → [book, index] */
const C7L_BOOK={engineer:"c7e",pilot:"c7p"};
const C7L_TXT={
  grp:["سيسنا 172","Cessna 172"],
  c7e:["سيسنا 172: مسار المهندس","Cessna 172: engineer track"],
  c7p:["سيسنا 172: مسار الطيار","Cessna 172: pilot track"],
  rev:["الدرس قيد المراجعة: يُنشر نصّه بعد أن يراجعه مهندس أو طيار مؤهل.","This lesson is under review: its text is published once a qualified engineer or pilot has checked it."],
  rvT:["قيد المراجعة","Under review"],   /* the title (tooltip) of an index pill whose lesson this deploy does not publish yet */
  allrev:["دروس هذا الكتاب قيد المراجعة: عناوينها هنا، ونصوصها تُنشر بعد أن يراجعها مهندس أو طيار مؤهل.","This book's lessons are under review: their titles are here, and their texts are published once a qualified engineer or pilot has checked them."],
  site:["نصوص دروس سيسنا 172 على موقع بيرجس وتنفتح بكود قسمها، وهذه النسخة فيها العناوين فقط.","The Cessna 172 lessons' texts are on the Birjis website and open with its section's code; this copy has their titles only."],
  pick:["الوحدة","Module"],
  lv:["المستوى","Level"], beginner:["مبتدئ","Beginner"], intermediate:["متوسط","Intermediate"], advanced:["متقدم","Advanced"],
  min:["دقيقة","min"],
  load:["جارٍ تحميل الدرس…","Loading the lesson…"],
  err:["تعذّر تحميل الدرس من الخادم. تأكد من الاتصال ثم أعد المحاولة.","The lesson could not be loaded from the server. Check the connection and try again."],
  retry:["أعد المحاولة","Try again"],
  in:["سجّل دخولك لقراءة هذا الدرس.","Sign in to read this lesson."], inB:["تسجيل الدخول","Sign in"],
  disc:["للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة","For education only, not for operation or maintenance"]};
/* a module's title without its lesson count («…، 8 دروس»); in English «Module E3: <title> (ATA …)»: the catalog has no English module
   titles, so they are translated here from its Arabic ones (the ATA chapters are read from the Arabic title, never typed again) */
const C7L_MOD_EN={E1:"Systems, documents and records",E2:"Inspections and time limits",E3:"Aircraft general, handling and servicing",E4:"Standard practices",
  E5:"Structures",E6:"Flight controls",E7:"Landing gear",E8:"The engine",E9:"Fuel, induction, exhaust and heating",E10:"Ignition, lubrication, starting and the propeller",
  E11:"Electrical, lighting, instruments, avionics and weight",P1:"Pilot systems and documents",P2:"Aerodynamics",P3:"172S systems for the pilot",
  P4:"Instruments and the G1000 NXi",P5:"Performance, weight and balance",P6:"Weather",P7:"Navigation and cross-country flights",P8:"Airport operations and communications",
  P9:"Preflight and ground operations",P10:"Takeoffs, landings and go-arounds",P11:"Maneuvers",P12:"Emergencies and human factors",
  E12:"Basic physics for maintenance",E13:"Mathematics and measurement",E14:"Hand tools and shop work",E15:"Basic electricity",E16:"Piston engine theory",
  E17:"Basics of structure and loads",E18:"Daily ground servicing",E19:"How to inspect and record",E20:"Inside the engine",E21:"Inside the fuel and mixture system",
  E22:"Inside induction, exhaust and ignition",E23:"Inside lubrication and the propeller",E24:"Engine life and health",E25:"Electricity inside the aircraft",
  E26:"Sheet metal and rivets",E27:"Hydraulics and wheels",P13:"The first flying lesson",P14:"Principles of flight made simple",P15:"The instruments step by step",
  P16:"Weather step by step",P17:"Operations at the airport",P18:"Navigation step by step",P19:"The human in the cockpit",P20:"Takeoffs and landings in detail",
  P21:"Maneuvers in detail",P22:"Performance in detail",P23:"Reading weather reports",P24:"Radio and satellite navigation",P25:"Airspace layer by layer",
  P26:"Emergencies in detail"};
function c7lModT(m){ const t=String((typeof C7D!=="undefined"&&C7D.modules&&C7D.modules[m])||""); return t.replace(/،\s*\d+\s*(دروس|درساً|درسا|درس)\s*$/,"").trim(); }
function c7lModEn(m){ const a=/\((ATA [^)]*)\)/.exec(c7lModT(m)), t=C7L_MOD_EN[m]; return "Module "+m+(t?": "+t:"")+(a?" ("+a[1]+")":""); }
const c7lBook=b=>!!(LBOOK[b]&&LBOOK[b].ac==="c172");
/* ---- a lesson's lab (186k1-186k5, docs/C172-LABS.md): C7LAB_MAP[id] names one of the 40 labs, its params and its canvas alt texts.
   The lab's own keys (sliders, toggles, presets, action, formulas, init/calc/step/draw/ro) join the stub; the params are copied per
   lesson (a lab may keep them). It is drawn only where the lesson's text is (c7lArt: "inline", or "fetch" after a 200): the labs are
   generated and not yet reviewed, so the «قيد المراجعة», title-only and lock frames (c7lFrame) keep no canvas, like a locked library
   lesson. alt is the canvas's aria-label in the language on screen (c7lAlt, again on every language change); _q («id module title»)
   is what alt used to hold, for the search (057) and Meyslon's offline index (186b) ---- */
const C7L_LABK=["ctl","tog","pre","act","onSet","init","calc","step","draw","ro","eq"];
function c7lLab(s){
  const m=typeof C7LAB_MAP!=="undefined"&&C7LAB_MAP?C7LAB_MAP[s.id]:null, f=m&&typeof C7LAB!=="undefined"&&C7LAB?C7LAB[m.lab]:null; if(typeof f!=="function") return;
  try{ const o=f(JSON.parse(JSON.stringify(m.params||{}))); if(!o||typeof o!=="object") return; const k={};
    C7L_LABK.forEach(x=>{ if(o[x]!==undefined) k[x]=o[x]; });
    const calc=k.calc, step=k.step; if(typeof step==="function") k.calc=function(st){ if(calc) calc(st); try{ c7lSettle(st,step); }catch(e){ console.error(e); } };
    Object.assign(s,k); s._lab=m; }catch(e){ console.error(e); }
}
/* paused (the play button off), an input still shows on the canvas. The framework runs step only while playing, and many labs ease
   their drawn values toward the input in step, so after each calc (every slider, toggle, preset and act runs one) a paused lab gets
   1.5 s of steps at once and its clock is put back. step never changes a readout (the labs contract), so only the picture moves */
function c7lSettle(st,step){
  if(typeof LRN==="undefined"||LRN.play||!st) return; const cv=LRN.cv, W=cv&&cv.clientWidth||640, H=cv&&cv.clientHeight||360, t=st.t;
  for(let i=0;i<30;i++){ st.t=(+st.t||0)+0.05; step(st,0.05,W,H); } st.t=t;
}
/* a formula line that starts in Arabic (a rule in words: «الوقود = ff × t») reads right to left, and each Latin run in it with a space
   («56 gal − 3 gal = 53 gal», «ff × t») goes in a <bdi>, so it stays left to right (the RTL rule: Latin, numbers and units in bdi).
   The English layer translates such a line as one unit, by its HTML form: the books register that form with the line's English */
const C7L_EQAR=/^[^A-Za-z\u0600-\u06FF]*[\u0600-\u06FF]/;
function c7lEqBdi(e){
  const n=(t,c)=>t.split(c).length-1;
  return String(e).replace(/[^\u0600-\u06FF]+/g,m=>{ let a=m.search(/[A-Za-z0-9\u0370-\u03FF√½∞]/), b=m.length; if(a<0) return m;
    while(b>a&&!/[A-Za-z0-9\u0370-\u03FF²³ⁿ%°∞)]/.test(m[b-1])) b--;
    while(n(m.slice(a,b),")")>n(m.slice(a,b),"(")&&b>a&&m[b-1]===")") b--;   /* a closing bracket of an Arabic group stays outside */
    while(n(m.slice(a,b),"(")>n(m.slice(a,b),")")&&m.indexOf(")",b)>=0) b=m.indexOf(")",b)+1;
    while(n(m.slice(a,b),")")>n(m.slice(a,b),"(")&&m.lastIndexOf("(",a-1)>=0&&a>0) a=m.lastIndexOf("(",a-1);
    const r=m.slice(a,b); return /\s/.test(r)&&n(r,"(")===n(r,")")?m.slice(0,a)+"<bdi>"+r+"</bdi>"+m.slice(b):m; });
}
function c7lAlt(){ const en=typeof IL!=="undefined"&&IL.lang==="en";
  ["c7e","c7p"].forEach(b=>(LESSONS[b]||[]).forEach(l=>{ const m=l._lab; if(m) l.alt=esc(String((en?m.alt_en:m.alt_ar)||"")); })); }
(function(){
  const rows=(typeof C7D!=="undefined"&&C7D.lessons)||[];
  ["c7e","c7p"].forEach(b=>{ LBOOK[b]={ar:C7L_TXT[b][0],en:C7L_TXT[b][1],au:"",grp:"c172",c7:b==="c7e"?"engineer":"pilot",ac:"c172"}; LESSONS[b]=[]; });
  rows.forEach(r=>{ const b=C7L_BOOK[r[1]]; if(!b) return; const L=LESSONS[b], mt=c7lModT(r[2]);
    C7L.at[r[0]]=[b,L.length];
    /* a stub: every field another module reads (search, tutor, journey, spaced review, placement) has a safe empty value; ar/en go into
       innerHTML raw in the library code, so they are escaped once here. Then its lab */
    const s={id:r[0],ar:esc(r[3]),en:esc(r[4]),mod:r[2],modT:esc(mt),free:!!r[5],alt:"",_q:r[0]+" "+r[2]+" "+mt,
      intro:[],note:[],eq:[],quiz:[],ref:"",ctl:[],tog:[],pre:[],ro:()=>[],draw(){},_c7:1};
    c7lLab(s); L.push(s); });
  c7lAlt();
  dlSetGroups({c172:C7L_TXT.grp[0]});
  c7Extra(Object.keys(C7L_TXT).map(k=>C7L_TXT[k]));
  c7Extra(rows.map(r=>[r[3],r[4]]),true);   /* the titles: in English whatever the aircraft on screen (C7_ALW, 186j) */
  /* the labs' English (C7LAB_EN, filled by the kit and by each lab as its factory runs, so after the stubs): the soft merge, never
     ilExtra (whose last writer wins on every aircraft). A text an earlier Cessna pair (a part, a title, the cockpit) already gives
     keeps that English */
  { const had=new Set(C7_EN.map(p=>ilC(p[0]))), E=window.C7LAB_EN||{};
    c7Extra(Object.keys(E).filter(k=>!had.has(ilC(k))).map(k=>[k,E[k]]));
    /* and the HTML form of each Arabic formula line whose Latin runs c7lEqHTML puts in <bdi> */
    const seen=new Set(), q=[]; rows.forEach(r=>{ const at=C7L.at[r[0]], l=at&&LESSONS[at[0]][at[1]];
      (l&&l._lab&&l.eq||[]).forEach(e=>{ if(seen.has(e)||!C7L_EQAR.test(e)) return; seen.add(e); const w=c7lEqBdi(e); if(w!==e&&E[e]!=null) q.push([w,E[e]]); }); });
    c7Extra(q); }
})();
/* a book of 100 lessons reads «100 درس» (lrnN, 057: Arabic counts 100–102 take the singular noun); in English that is plural, while the
   dictionary's number + word rule would give «100 lesson». Every such count gets its own pair (ilExtra: the same on every aircraft) */
(function(){ const p=[]; for(let h=100;h<1000;h+=100) for(let r=0;r<3;r++) p.push([(h+r)+" درس",(h+r)+" lessons"]); ilExtra(p); })();
/* does this copy show the lesson at all (its text inline, or published in this deploy)? Locked or not: a published lesson counts */
function c7lShown(b,i){ const l=LESSONS[b]&&LESSONS[b][i]; if(!l||!l._c7) return lesOn(b,i); const s=c7State("lesson",l.id); return s==="inline"||s==="fetch"; }
/* the Cessna lessons this copy does not show: [book, index] */
function c7lHidden(){ const o=[]; ["c7e","c7p"].forEach(b=>(LESSONS[b]||[]).forEach((l,i)=>{ if(!c7lShown(b,i)) o.push([b,i]); })); return o; }
(function(){
  const oS=dlStats, oT=totalLessons, oD=totalDone;
  dlStats=function(){ const s=oS(); ["c7e","c7p"].forEach(b=>{ const L=LESSONS[b]||[]; if(!L.length) return; const n=L.filter((l,i)=>c7lShown(b,i)).length;
    s.lessons-=L.length-n; if(!n) s.books--; }); return s; };
  totalLessons=function(){ return oT()-c7lHidden().length; };
  totalDone=function(){ return oD()-c7lHidden().filter(([b,i])=>LDONE.has(b+":"+i)).length; };
})();
dlrHeader();   /* the header's line again (107): it now counts the Cessna's shown lessons too */
/* ---- the companions: Meyslon in a Cessna lesson, and the lists that pick lessons by themselves ----
   Meyslon (074): the tutor shows with the lesson's text, so with its lab: «اقترح تجربة» suggests an experiment with the lab's own
   sliders and buttons (tutSnap reads them); «اشرح القراءات الآن» stays off for now. His box and every prompt keep the lines below,
   which speak of no values set with sliders; «مثال من الواقع» asks for an example from the Cessna 172 (not the A380, 747 or 737), and
   every question to him says the lesson is about the Cessna. */
const C7L_TUT={skip:{reading:1},
  example:"أعطني مثالاً حقيقياً من تشغيل طائرة سيسنا 172 أو صيانتها يوضّح فكرة هذا الدرس.",
  ctx:"(هذا الدرس من دروس طائرة سيسنا 172: اجعل أمثلتك منها، لا من طائرات الركاب.)",
  /* the tutor's own lines that speak of the values the student sets, and what a Cessna lesson's box and prompt say instead */
  intro:["يرى القيم التي تضبطها الآن ويشرح لك على قدّ مستواك، وتسمعه بصوته إن أحببت","يعرف هذا الدرس ويشرح لك على قدّ مستواك، وتسمعه بصوته إن أحببت","He knows this lesson and explains it at your level, and you can hear him speak if you like"],
  empty:["اضغط على أحد الأزرار، أو اكتب سؤالك. المدرّس يعرف أي درس أنت فيه، وما القيم التي ضبطتها الآن.","اضغط على أحد الأزرار، أو اكتب سؤالك. المدرّس يعرف أي درس أنت فيه.","Press one of the buttons, or type your question. The tutor knows which lesson you are in."],
  end:["وتُختم بسؤال قصير أو بتجربة بسيطة يجرّبها الطالب بالمنزلقات.","وتُختم بسؤال قصير."]};
c7Extra([C7L_TUT.intro.slice(1),C7L_TUT.empty.slice(1)]);
function c7lTutOn(){ try{ const l=lrnCur(); return !!(l&&l._c7); }catch(e){ return false; } }
(function(){
  const oH=tutHTML, oA=tutAsk, oP=tutPrompt, oR=tutRender;
  tutHTML=function(){ if(!c7lTutOn()) return oH(); const all=TUT_CHIPS.slice();
    TUT_CHIPS.splice(0,all.length,...all.filter(c=>!C7L_TUT.skip[c[0]])); try{ return oH().replace(C7L_TUT.intro[0],C7L_TUT.intro[1]); }finally{ TUT_CHIPS.splice(0,TUT_CHIPS.length,...all); } };
  tutRender=function(){ oR(); if(!c7lTutOn()) return; const p=document.querySelector("#tMsgs > p.status"); if(p&&p.textContent.trim()===C7L_TUT.empty[0]) p.textContent=C7L_TUT.empty[1]; };
  tutAsk=function(k){ if(!c7lTutOn()) return oA(k); if(C7L_TUT.skip[k]) return;
    if(k==="example"){ const c=TUT_CHIPS.find(x=>x[0]===k); return tutSend(c?c[1]:k,C7L_TUT.example,()=>aiTutorLocal(k)); } return oA(k); };
  tutPrompt=function(task){ if(!c7lTutOn()) return oP(task); return oP(task+"\n"+C7L_TUT.ctx).replace(C7L_TUT.end[0],C7L_TUT.end[1]); };
})();
/* the daily plan (my journey, and Home's «continue» once the last lesson is done) and the lesson of the day never land on a Cessna
   lesson this copy does not show (c7lShown: its text is here or this deploy publishes it). A copy that shows none of them (production
   while they are drafts, the Claude copies) picks exactly what it picked before the Cessna books were added: the same walk over the 14
   library books, the same day hash. The journey's per-book list counts the shown lessons only (c7lBookN, 175). Home's «continue»
   card (uiLastLesson, 146) does not offer the last lesson opened when it is a Cessna lesson this copy does not show (only its title
   and «on the Birjis website» or «under review»): it offers the daily plan's next lesson, as it does once the last one is done. */
/* The owner's decision (2026-12-23): while the Cessna is the one aircraft of the site (JETS false, 000-visible.js), the daily plan and the
   lesson of the day come from its own lessons: the plan goes on from the last Cessna lesson opened, else from the first one. The 14
   library books stay in the lessons tab, the search and the counts. A copy that shows no Cessna lesson, or a student who finished them
   all, gets the walk over the library as before. */
const c7lAll=()=>{ const o=[]; ["c7e","c7p"].forEach(b=>(LESSONS[b]||[]).forEach((l,i)=>{ if(c7lShown(b,i)) o.push([b,i]); })); return o; };
(function(){
  const oN=nextLessons, oL=uiLastLesson;
  const plan=n=>{ const A=c7lAll(); if(JETS||!A.length) return []; let l=null; try{ l=JSON.parse(localStorage.getItem("atlas-lrn")||"null"); }catch(e){}
    const at=l?Math.max(0,A.findIndex(([b,i])=>b===l.b&&i===l.i)):0; return A.slice(at).concat(A.slice(0,at)).filter(([b,i])=>!LDONE.has(b+":"+i)).slice(0,n); };
  nextLessons=function(n){ const P=plan(n); if(P.length) return P; const h=c7lHidden().length; return h?oN(n+h).filter(([b,i])=>c7lShown(b,i)).slice(0,n):oN(n); };
  uiLastLesson=function(){ let l=null; try{ l=JSON.parse(localStorage.getItem("atlas-lrn")||"null"); }catch(e){}
    if(l&&LESSONS[l.b]&&LESSONS[l.b][l.i]&&!c7lShown(l.b,l.i)){ const n=nextLessons(1)[0]; return n?{b:n[0],i:n[1],cont:true}:null; }
    return oL(); };
  uiLessonOfDay=function(){ const P=JETS?[]:c7lAll(); if(!P.length) Object.keys(LESSONS).forEach(b=>LESSONS[b].forEach((l,i)=>{ if(c7lShown(b,i)) P.push([b,i]); }));
    if(!P.length) return null; const p=P[uiHash(P.length,7)]; return {b:p[0],i:p[1]}; };
})();
/* [lessons, done] of a book as this copy shows it (a library book: the lessons not marked hidden, lesOn 000) */
function c7lBookN(b){ const L=LESSONS[b]||[]; if(!c7lBook(b)) return [lesN(b),lrnDoneN(b)];
  let n=0, d=0; L.forEach((l,i)=>{ if(c7lShown(b,i)){ n++; if(LDONE.has(b+":"+i)) d++; } }); return [n,d]; }
/* ---- one journey on the website: the app and the /c172/ pages (site/v2/common.js, birjis-v2-progress on the same origin) ----
   A Cessna lesson finished here (every quiz answer right: LDONE) is also written there as lessons[id] = {done, score:100, at}, with
   today in days, as the v2 lesson page does; the v2 pages push that key to /api/progress for a signed-in student (their next load or
   mark) and work out its badges themselves. A lesson finished on the v2 pages with every answer right (score 100) is read back into
   LDONE when the app loads (a lower score is "done" there but not here: the app's done means all right). Website only (ACCT.v2): no
   other copy has the v2 pages. */
const C7L_V2="birjis-v2-progress";
function c7lV2Get(){ try{ const p=JSON.parse(localStorage.getItem(C7L_V2)||"null"); return p&&typeof p==="object"&&!Array.isArray(p)?p:null; }catch(e){ return null; } }
function c7lV2Done(b,i){
  const l=LESSONS[b]&&LESSONS[b][i]; if(!ACCT.v2||!l||!l._c7||!/^[EP]\d{3}$/.test(l.id)) return;
  try{ const p=c7lV2Get()||{}, L=p.lessons&&typeof p.lessons==="object"?p.lessons:{}, o=L[l.id]; if(o&&o.done&&Number(o.score)>=100) return;
    L[l.id]={done:true,score:100,at:Date.now()}; p.lessons=L; ["parts","badges","days"].forEach(k=>{ if(!Array.isArray(p[k])) p[k]=[]; });
    const today=new Date().toISOString().slice(0,10); if(p.days.indexOf(today)<0) p.days.push(today);
    localStorage.setItem(C7L_V2,JSON.stringify(p)); }catch(e){}
}
(function(){ if(!ACCT.v2) return; const p=c7lV2Get(), L=p&&p.lessons; if(!L||typeof L!=="object") return;
  Object.keys(L).forEach(id=>{ const v=L[id], at=Object.prototype.hasOwnProperty.call(C7L.at,id)&&C7L.at[id]; if(at&&v&&v.done===true&&Number(v.score)>=100) LDONE.add(at[0]+":"+at[1]); }); })();
/* after the library's quiz click (lrnClick, on the Lessons tab's own element) has marked the lesson done */
document.addEventListener("click",e=>{ const x=e.target&&e.target.closest&&e.target.closest("#lArt .lquiz [data-q]"); if(!x||!c7lBook(LRN.book)) return;
  if(LDONE.has(LRN.book+":"+LRN.i)) c7lV2Done(LRN.book,LRN.i); });
/* the answer line in English: the library's quiz (lrnClick, 057) and spaced review (revMount, 176) write «صحيح. » / «ليس تماماً. »
   before the explanation; a Cessna question shown in English (not one left in Arabic, _ar) reads "Correct. " / "Not quite. " */
function c7lAnsEn(a){ if(a) a.textContent=a.textContent.replace(/^صحيح\. /,"Correct. ").replace(/^ليس تماماً\. /,"Not quite. "); }
document.addEventListener("click",e=>{ if(!c7En()||!e.target||!e.target.closest) return;
  const x=e.target.closest("#lArt .lquiz [data-q]"), w=x&&x.closest(".lq");
  if(x&&c7lBook(LRN.book)){ const q=(LESSONS[LRN.book][LRN.i].quiz||[])[+x.dataset.q]; if(q&&!q._ar&&w) c7lAnsEn(w.querySelector(".lqa")); return; }
  const r=e.target.closest(".rev [data-ro]"); if(r&&typeof REV!=="undefined"&&REV.cur&&c7lBook(REV.cur.b)&&!REV.cur.q._ar) c7lAnsEn(r.closest(".rev").querySelector("#rqa")); });
/* ---- opening a Cessna lesson: the state first, then the lock, then its text ---- */
function c7lNote(k){ return `<p class="status c7lst" role="note">${C7L_TXT[k][0]}</p>`; }
function c7lLock(){ return `<div class="acLockBox">${acLockHTML("lesson",AC_SEC.c172)}</div>`; }
/* a Cessna lesson in a copy without its text (the Claude copies): the lock box says it is on the Birjis website; a lesson the website
   gives free (none now: config/access.json) says it is free there */
const C7L_FREE=[["هذا الدرس مجاني.","This lesson is free."],["نصّه كاملاً على موقع بيرجس، وهذه النسخة فيها عناوين دروس سيسنا 172 فقط.","Its full text is on the Birjis website; this copy has the Cessna 172 lessons' titles only."],
  ["أنت صاحب هذا الرابط.","You own this link."],["نص دروس سيسنا 172 ومختبراتها في نسختك الخاصة الكاملة من بيرجس. هذا الرابط العام فيه العناوين فقط، والنص كاملاً على موقع بيرجس.","The Cessna 172 lessons' text and labs are in your private full copy of Birjis. This public link has the titles only; the full text is on the Birjis website."]];
/* the link's owner (c7LinkOwner, 186j) is told where his texts are, never that the lesson needs a code */
function c7lAbsent(l){ const T=k=>esc(ilTA(C7L_FREE[k][0],C7L_FREE[k][1]));
  if(c7LinkOwner()) return `<div class="acLockBox"><span class="acLock c7lfree c7lown" role="note" dir="auto"><b>${T(2)}</b> <span>${T(3)}</span></span></div>`;
  if(!l||!l.free) return c7lLock();
  return `<div class="acLockBox"><span class="acLock c7lfree" role="note" dir="auto"><b>${T(0)}</b> <span>${T(1)}</span></span></div>`; }
function c7lHead(b,i,full){ const L=LESSONS[b], l=L[i];
  return `<header class="lhd"><span class="status">الدرس ${lesNo(b,i)} من ${L.length} · ${LBOOK[b].ar}</span><div class="lhrow"><h3>${l.ar}</h3>${full?starBtn(lessonKey(b,i)):""}</div><span class="len">${l.en}</span>${c7lMeta(l)}</header>`; }
/* the module line under the title (and, once the lesson's text is here, its level and minutes): written per language, so it skips the
   translation layer and is drawn again on a language change */
function c7lMeta(l){ const en=IL.lang==="en", T=k=>esc(ilTA(C7L_TXT[k][0],C7L_TXT[k][1])), D=l._doc, a=[en?esc(c7lModEn(l.mod)):`الوحدة <bdi>${esc(l.mod)}</bdi> · ${l.modT}`];
  if(D&&C7L_TXT[D.level]) a.push(`${T("lv")}: ${T(D.level)}`);
  if(D&&D.duration_min>0) a.push(`<bdi>${new Intl.NumberFormat("en-US").format(D.duration_min)}</bdi> ${T("min")}`);
  return `<p class="status c7lmeta" data-il-skip>${a.join(" · ")}</p>`; }
/* the lesson's frame without its text (a lock, «قيد المراجعة», the title only, an error): what lrnOpen does for a locked lesson, with
   the Cessna's own box. No lab either (LRN.cv=null: lrnLoop draws nothing): a lab shows only with its lesson's text (c7lArt) */
function c7lFrame(b,i,html,scroll){
  LRN.book=b; LRN.i=i; LRN.qok={}; lrnInit();
  const el=LRN.el; if(!el) return;
  el.querySelectorAll("[data-book]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.book===b));
  el.querySelector("#lIdx").innerHTML=lrnIdx(); lrnIdxScroll(); c7lPick();
  const art=el.querySelector("#lArt"); art.innerHTML=c7lHead(b,i,false)+html; LRN.cv=null;
  try{ localStorage.setItem("atlas-lrn",JSON.stringify({b,i})); }catch(e){}
  if(scroll) lrnReveal();
}
/* ---- the lesson's text in this copy ----
   The review copy: C7_INLINE.lessons (186j), written by tools/pages/review_book.mjs alone, opened once. Accepted forms: an object
   {lessons:{E001:<lesson json>,…}, facts, glossary, sources} (shared maps), the same as JSON text, or {z,n} raw-deflate (dlrUnz, 107);
   or one entry per id {E001:{lesson, facts, glossary, sources, draft}} like the /api/lesson/1/<id> answer.
   The open Claude copy: {at:{E1:"txt-e1.<mark>.js",…}}. Its texts stand beside the page, one file a module (window.BJ_TXT.E1={z,n} of the first
   form), and come when a lesson of that module is opened, by the website's own way (c7lGet): loading line, then the text or «أعد المحاولة». */
let C7L_IN=null;
function c7lFar(l){ const d=typeof C7_INLINE!=="undefined"&&C7_INLINE.lessons; return d&&d.at&&d.at[l.mod]||""; }
function c7lPack(mod,src){
  const put=()=>{ const p=(window.BJ_TXT||{})[mod]; if(!p) return false; const d=JSON.parse(dlrUnz(p.z,p.n)); delete BJ_TXT[mod]; C7L_IN=C7L_IN||{lessons:{}};
    for(const k of ["lessons","facts","glossary","sources"]) C7L_IN[k]=Object.assign(C7L_IN[k]||{},d[k]); return true; };
  return new Promise((ok,no)=>{ const s=document.createElement("script"); s.src=src;
    s.onload=()=>{ s.remove(); try{ put()?ok():no(new Error("empty")); }catch(e){ no(e); } }; s.onerror=()=>{ s.remove(); no(new Error("missing")); }; document.head.appendChild(s); });
}
function c7lInline(id){
  try{
    if(!C7L_IN){ let d=typeof C7_INLINE!=="undefined"&&C7_INLINE.lessons; if(!d||d.at) return null;
      if(typeof d==="string") d=JSON.parse(d); else if(typeof d.z==="string"&&d.n&&!d.lessons) d=JSON.parse(dlrUnz(d.z,d.n));
      C7L_IN=d; }
    const d=C7L_IN;
    if(d.lessons){ const L=d.lessons[id]; return L?{lesson:L,facts:d.facts,glossary:d.glossary,sources:d.sources}:null; }
    const e=d[id]; return e&&(e.lesson||e.body)?{lesson:e.lesson||e,facts:e.facts,glossary:e.glossary,sources:e.sources,draft:e.draft}:null;
  }catch(e){ return null; }
}
/* a lesson's text joins its stub: the article reads _doc and _ctx; intro/note/quiz feed the library's search, tutor, spaced review and
   done-marking. Facts: the copy's own (C7D, public) under the payload's; a fact that is not VERIFIED is never written out, its spot
   reads «قيد التحقق» (AMENDMENTS B1, c7Shown 186j). A quiz question whose stem or choices cite such a fact is left out: every choice
   would read «قيد التحقق», so it could not be answered (it comes back once the fact is verified; the spaced review keys a question by
   its place in the list shown). Quiz text is HTML from render.mjs's inline (escaped); "why" is plain text (057 writes it with
   textContent). */
function c7lHeld(t,R){ let h=false; String(t==null?"":t).replace(/\{\{fact:([a-z0-9_.]+)\}\}/g,(m,k)=>{ if(!R[k]||R[k].status!=="verified") h=true; return m; }); return h; }
function c7lFill(l,d){
  const D=d.lesson||{}, C=typeof C7D!=="undefined"?C7D:{}, R=Object.assign({},C.facts||{},d.facts||{});
  l._doc=D; l._R=R; l._draft=d.draft!=null?!!d.draft:!(D.status==="published"||D.status==="reviewed");
  l._ctx={facts:{},glossary:d.glossary||{},sources:Object.assign({},C.sources||{},d.sources||{}),diagrams:new Set(),asset:d.asset||"",
    partName:p=>PARTS["c7_"+p]?PARTS["c7_"+p].ar:p, hotspotName:h=>(C.hotspots||{})[h]};   /* a cockpit link names its instruments (C7D.hotspots) */
  c7lText(l);
}
/* ---- a lesson in English (IL.lang "en"): each unit that has its whole English (the summary, the objectives, a body block, a quiz
   question: c7EnObj, 186j) is shown in English; a unit without it yet stays Arabic, marked lang="ar" dir="rtl", and the article says
   «This is available in Arabic only for now.» (only then). c7lView(D) → {D: the lesson with each English unit's text under its Arabic keys
   (render.mjs draws it unchanged), ar: the units left in Arabic}. Arabic mode: D as it is, nothing left. */
function c7lView(D){
  const ar={sum:false,obj:false,body:new Set(),quiz:new Set(),n:0}, V=Object.assign({},D||{});
  if(!c7En()||!D) return {D:V,ar};
  const one=(k,mark)=>{ if(D[k]==null) return; const e=c7EnObj({[k]:D[k],[c7EnKey(k)]:D[c7EnKey(k)]}); if(e) V[k]=e[k]; else { ar[mark]=true; ar.n++; } };
  one("summary_ar","sum"); one("objectives_ar","obj");
  V.body=(D.body||[]).map((b,i)=>{ const e=c7EnObj(b); if(e) return e; ar.body.add(i); ar.n++; return b; });
  V.quiz=(D.quiz||[]).map((q,i)=>{ const e=c7EnObj(q); if(e) return e; ar.quiz.add(i); ar.n++; return q; });
  return {D:V,ar};
}
/* the lesson's texts the library reads (search, Meyslon, spaced review, done-marking) in the language on screen: again on every language
   change. The quiz keeps the questions the Arabic keeps (a fact under review, c7lHeld) in the same order in both languages, so the spaced
   review's keys (question index) do not move. The facts: the copy's own (C7D, public) under the payload's, a value that is not VERIFIED
   never written out (c7Shown: «قيد التحقق», "being checked" in English) */
function c7lText(l){
  const D=l._doc; if(!D) return; const R=l._R||{}, F=c7Shown(R), Fa=c7Shown(R,true), en=c7En(), v=c7lView(D), V=v.D;
  l._ctx.facts=F; l._view=v;
  const I=(t,ar)=>ar?c7Inline(t,Fa,false):c7Inline(t,F,en), plain=t=>String(t==null?"":t).replace(/\{\{fact:([a-z0-9_.]+)\}\}/g,(m,k)=>C7R.factText(F[k]));
  l.intro=V.summary_ar?[I(V.summary_ar,v.ar.sum)]:[]; l.note=(V.objectives_ar||[]).map(t=>I(t,v.ar.obj));
  l.quiz=(D.quiz||[]).map((q,qi)=>[q,qi]).filter(([q])=>![q.q_ar].concat(q.choices_ar||[]).some(t=>c7lHeld(t,R))).map(([q,qi])=>{ const e=V.quiz[qi]||q, a=v.ar.quiz.has(qi);
    const o={q:I(e.q_ar,a),o:(e.choices_ar||[]).map(t=>I(t,a)),a:q.answer|0,why:plain(e.explain_ar)}; if(a) o._ar=1; return o; });
  try{ LIDXC=null; }catch(e){}
}
/* the render.mjs context in English: its own words in English (ctx.lang), the parts and instruments by their English names */
function c7lCtxEn(cx){ const C=typeof C7D!=="undefined"?C7D:{};
  return Object.assign({},cx,{lang:"en",partName:p=>PARTS["c7_"+p]?PARTS["c7_"+p].en:p,hotspotName:h=>(C.hotspots_en||{})[h]||(C.hotspots||{})[h]}); }
/* render.mjs's pieces (C7R.lessonParts); a browser without String.prototype.matchAll (before 2020) gets the same pieces as plain,
   escaped paragraphs (c7Inline's own fallback) */
function c7lParts(D,cx){
  try{ return C7R.lessonParts(D,cx); }catch(e){
    const I=t=>c7Inline(t,cx.facts), p=t=>String(t||"").split(/\n\s*\n/).map(x=>`<p>${I(x.trim())}</p>`).join("");
    const blk=b=>b.type==="text"?(b.heading?`<h2>${I(b.heading)}</h2>`:"")+p(b.text):b.type==="callout"?`<aside class="callout ${esc(b.tone||"")}">${p(b.text)}</aside>`
      :b.type==="steps"?`<ol class="steps">${(b.items||[]).map(x=>`<li>${I(x)}</li>`).join("")}</ol>`:b.type==="check"?`<details class="check"><summary>${I(b.q_ar)}</summary><div>${p(b.a_ar)}</div></details>`:"";
    return {objectives:`<section class="objectives"><ul>${(D.objectives_ar||[]).map(o=>`<li>${I(o)}</li>`).join("")}</ul></section>`,body:`<div class="lbody">${(D.body||[]).map(blk).join("")}</div>`,
      terms:"",quiz:"",review:"",sources:`<section class="sources"><ul>${(D.sources||[]).map(s=>`<li><bdi>${esc(((cx.sources||{})[s.id]||{}).title||s.id)}</bdi></li>`).join("")}</ul></section>`,
      disclaimer:`<p class="disclaimer" role="note">${esc(C7R.DISCLAIMER)}</p>`}; }
}
/* the pieces in the language on screen: in English, render.mjs's English context for the English units, a body block left in Arabic drawn
   with the Arabic context inside <div lang="ar" dir="rtl">, objectives left in Arabic marked the same way */
function c7lPartsView(l){
  const D=l._doc, cx=l._ctx, v=l._view||c7lView(D); if(!c7En()) return {P:c7lParts(D,cx),ar:v.ar};
  const ce=c7lCtxEn(cx), ca=Object.assign({},cx,{facts:c7Shown(l._R||{},true)}), P=c7lParts(v.D,ce);
  if(v.ar.body.size) try{ P.body=`<div class="lbody">${v.D.body.map((b,i)=>v.ar.body.has(i)?`<div lang="ar" dir="rtl">${C7R.block(b,ca)}</div>`:C7R.block(b,ce)).join("\n")}</div>`; }catch(e){}
  if(v.ar.obj) P.objectives=P.objectives.replace(/<ul>[\s\S]*<\/ul>/,`<ul lang="ar" dir="rtl">${(D.objectives_ar||[]).map(o=>`<li>${c7Inline(o,ca.facts,false)}</li>`).join("")}</ul>`);
  /* the reviewers' claims (the review copy's «Being checked» list) stay Arabic: a fact not verified in them reads «قيد التحقق», never the
     English "being checked" inside an Arabic sentence. The section's own heading and note stay English (ce). (The English lesson drawn
     again for its review piece: no lesson object is written here, the page code names no paid field as a key, tests/lib/leak.cjs) */
  if((D.needs_review||[]).length) try{ P.review=C7R.lessonParts(Object.assign({},v.D,{needs_review:D.needs_review}),Object.assign({},ce,{facts:ca.facts})).review; }catch(e){}
  return {P,ar:v.ar};
}
/* ---- links inside a lesson: render.mjs writes the /c172/ site addresses (show3d: /c172/?parts=a,b&mode=m#viewer; cockpit:
   /?ac=c172&tab=ckpt&hl=a,b&panel=p). In the app they act here: data-c7parts (+ data-c7mode) → c7ShowParts (186j: the Cessna, the Parts tab,
   the part selected), data-c7hl (+ data-c7panel) → c7Cockpit (186k, 186t: the Cessna's cockpit, those hotspots lit). The address that
   stays on the link is this copy's own page for a new tab: the website keeps /c172/…; a Claude copy with Cessna pages (window.BIRJIS_C172,
   c7Where 191) gets its viewer, <hub>#parts=…, and no cockpit page (it has none); the plain copy has no page, so href="#". */
function c7lLinks(h){
  const w=typeof c7Where==="function"?c7Where():null, site=!!(w&&w.hub==="/c172/"), hub=w&&w.hub&&!site?String(w.hub):"";
  return String(h||"").replace(/<a class="cta (show3d|cockpit)" href="([^"]*)"/g,(m,k,href)=>{
    let q; try{ q=new URLSearchParams((href.replace(/&amp;/g,"&").split("?")[1]||"").split("#")[0]); }catch(e){ return m; }
    const ids=String(q.get(k==="show3d"?"parts":"hl")||"").split(",").map(x=>x.trim()).filter(x=>/^[a-z0-9_]{1,60}$/.test(x));
    if(!ids.length) return m;
    if(k==="show3d"){ const md=/^[a-z]{1,12}$/.test(q.get("mode")||"")?q.get("mode"):"";
      const to=site?href:hub?esc(hub)+"#parts="+ids.join(",")+(md?"&amp;mode="+md:""):"#";
      return `<a class="cta show3d" data-c7parts="${ids.join(",")}"${md?` data-c7mode="${md}"`:""} href="${to}"`; }
    const pn=q.get("panel")==="classic"?"classic":"nxi";
    return `<a class="cta cockpit" data-c7hl="${ids.join(",")}" data-c7panel="${pn}" href="${site?href:"#"}"`; });
}
/* a Cessna lesson by its id (E001…P100) in the Lessons tab: a part card's lesson link (186j), a lesson link anywhere. It opens in its
   own state in this copy (its text, the lock, «قيد المراجعة», the title only), as a click in the index would. false: no such lesson */
function c7OpenLesson(id){
  const at=C7L.at[String(id||"").trim().toUpperCase()]; if(!at) return false; const b=at[0], i=at[1];
  if(S.tab==="learn"&&LRN.el){ lrnOpen(b,i,true); return true; }
  try{ localStorage.setItem("atlas-lrn",JSON.stringify({b,i})); }catch(e){}
  LRN.book=b; LRN.i=i; setTab("learn");   /* lrnMount opens the last lesson: this one */
  if(LRN.el&&(LRN.book!==b||LRN.i!==i)) lrnOpen(b,i,false);
  lrnReveal();
  return true;
}
/* one listener for the three kinds of Cessna link, wherever they are drawn (the lesson article, the part card). A link with a real
   address opened in a new tab or window (Ctrl, ⌘, Shift, Alt) goes to that page; a hook that cannot act lets the address work */
document.addEventListener("click",e=>{
  const a=e.target&&e.target.closest&&e.target.closest("[data-c7parts],[data-c7hl],[data-c7lesson]"); if(!a) return;
  const h=a.tagName==="A"?a.getAttribute("href")||"":"", real=!!h&&h!=="#";
  if(real&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button)) return;
  const d=a.dataset; let done=false;
  try{ if(d.c7parts!=null) done=c7ShowParts(d.c7parts,d.c7mode); else if(d.c7hl!=null){ c7Cockpit(d.c7hl,d.c7panel); done=true; } else done=c7OpenLesson(d.c7lesson); }
  catch(err){ console.error(err); done=false; }
  if(done||!real) e.preventDefault();
});
/* the article: the library lesson's header, star and navigation, the module, level and minutes, a draft badge, then the lesson's
   lab exactly as a library lesson draws it (lrnLabHTML / lrnEqHTML, 057: the canvas lrnLoop draws, the sliders, buttons and readouts
   that lrnClick / lrnInput / lrnSync drive; outside data-il-skip, so its labels are English in English), render.mjs's pieces but its
   quiz (in the language on screen: c7lPartsView, the English from the lesson's *_en fields, never from the page dictionary: data-il-skip;
   a unit without English yet stays Arabic, marked, with one «Arabic only for now» line; its «قيد التحقق» list of reviewer notes only in the owner's private review copy, never for a
   student: AMENDMENTS B1), then the LIBRARY quiz (data-q / data-o buttons: lrnClick marks the lesson done, records a wrong answer
   for spaced review, awards points and offers «اشرح لي أين أخطأت»), the tutor, the student's note, the sources and the
   learning-only notice. The library's lrnOpen (wrapped below) then points LRN.cv at the canvas and fills the readouts. */
/* the lab's formulas (lrnEqHTML, 057, c7lEqBdi above): a line that starts in Arabic reads right to left (dir="rtl", app.html .c7leq;
   the English layer turns it to ltr with its English pair), a formula line stays left to right */
function c7lEqHTML(l){ return lrnEqHTML(l).replace('<section class="leq">','<section class="leq c7leq">').replace(/<div class="eq">([^<]*)<\/div>/g,(m,e)=>C7L_EQAR.test(e)?`<div class="eq" dir="rtl">${c7lEqBdi(e)}</div>`:m); }
function c7lArt(){
  const b=LRN.book, i=LRN.i, L=LESSONS[b], l=L[i], D=l._doc, en=c7En(), pv=c7lPartsView(l), P=pv.P, T=k=>C7L_TXT[k][0], rev=c7State("lesson",l.id)==="inline";
  const arQ=l.quiz.some(q=>q._ar), arN=pv.ar.n>0||arQ, AR=' lang="ar" dir="rtl"';
  /* a question left in Arabic: its stem, choices and answer line marked (inside data-il-skip: the English layer turns a walked dir="rtl" to ltr) */
  const q=l.quiz.map((q,qi)=>{ const m=q._ar?AR:""; return `<div class="lq"><p data-il-skip${m}>${q.q}</p><div class="lqo" data-il-skip${m}>${q.o.map((o,oi)=>`<button class="btn" type="button" data-q="${qi}" data-o="${oi}">${o}</button>`).join("")}</div><p class="lqa" id="lqa${qi}" aria-live="polite" data-il-skip${m}></p></div>`; }).join("");
  return `${c7lHead(b,i,true)}
    ${l._draft?`<p class="c7lbadge"><span class="uiBadge c7draft">${C7C_TXT.draft[0]}</span></p>`:""}
    ${l._lab?lrnLabHTML(l):""}
    ${l._lab&&(l.eq||[]).length?c7lEqHTML(l):""}
    ${en&&arN?`<p class="status c7lar" data-il-skip>This is available in Arabic only for now.</p>`:""}
    <div class="c7l" data-il-skip${en?' lang="en" dir="ltr"':""}>${D.summary_ar?`<p class="lintro"${pv.ar.sum?AR:""}>${l.intro[0]}</p>`:""}${P.objectives}
${c7lLinks(P.body)}
${P.terms}
${rev?P.review:""}</div>
    ${q?`<section class="lquiz c7lq"><h4>اختبر نفسك</h4>${q}</section>`:""}
    ${tutHTML()}
    ${noteBox(lessonKey(b,i))}
    <div class="c7l c7lsrc" data-il-skip>${P.sources}${P.disclaimer}</div>
    <p class="lref c7ldisc" role="note">${T("disc")}</p>
    <div class="lnav">
      <button class="btn" type="button" data-nav="-1" ${i===0?"disabled":""}>الدرس السابق</button>
      <button class="btn" type="button" data-nav="1" ${i===L.length-1?"disabled":""}>الدرس التالي</button>
    </div>`;
}
/* ---- the website: a lesson this deploy publishes (c7State "fetch": its id is in the birjis-c7l meta, and no other id is ever asked
   for, AMENDMENTS B6) comes from /api/lesson/1/<id> (netlify/functions/content.mjs: {lesson, facts, glossary, sources, draft}).
   This session keeps each answer: 200 the text (c7lFill: it stays in the stub), 404 «الدرس قيد المراجعة» (a {} or not_found body;
   never «أعد المحاولة», no code button), 401 sign in, 402 the section-1 lock. The first 402 reloads the account once
   (acLoad, then acRefresh opens the lesson again): the server knew better, e.g. a section that ended or a code that was
   revoked; the next 402 is kept. A 401/402 is kept only for the account it answered (a sign-in or an
   activated code asks again). No answer, a 5xx or a 200 without the lesson: «أعد المحاولة», as 186f does for the library. */
const C7L_NET={res:{}, busy:{}, re:0};
function c7lWho(){ const u=ACCT.user; return u?[u.email||"",u.active?1:0,u.admin?1:0,JSON.stringify(u.ent||{})].join("|"):""; }
function c7lAns(st){ const T=k=>C7L_TXT[k][0];
  if(st===404) return c7lNote("rev");
  if(st===402) return c7lLock();
  if(st===401) return `<p class="status c7lst" role="note">${T("in")} <button type="button" class="btn pri" data-c7signin="1">${T("inB")}</button></p>`;   /* c7SignIn, 186j */
  return `<p class="status c7lst" role="alert">${T("err")}</p><p class="c7lst"><button type="button" class="btn" data-c7lretry="1">${T("retry")}</button></p>`; }
function c7lGet(b,i,scroll){
  const l=LESSONS[b][i], id=l.id; let c=C7L_NET.res[id];
  if(c&&c.who!=null&&c.who!==c7lWho()){ delete C7L_NET.res[id]; c=null; }   /* the account changed since that 401/402 */
  if(c) return c7lFrame(b,i,c7lAns(c.st),scroll);
  c7lFrame(b,i,`<p class="status c7lst" role="status">${C7L_TXT.load[0]}</p><div class="c7skel"></div><div class="c7skel" style="width:85%"></div><div class="c7skel" style="width:60%"></div>`,scroll);
  if(!C7L_NET.busy[id]) c7lFetch(b,i);
}
async function c7lFetch(b,i){
  const l=LESSONS[b][i], id=l.id; let st=0, j=null; C7L_NET.busy[id]=1;
  const far=c7lFar(l);
  if(far) try{ if(!c7lInline(id)) await c7lPack(l.mod,far); j=c7lInline(id); st=j?200:404; }catch(e){ st=0; }
  else try{ const r=await fetch("/api/lesson/1/"+encodeURIComponent(id),{credentials:"same-origin",cache:"no-store"}); st=r.status; j=await r.json().catch(()=>null); }catch(e){ st=0; }
  delete C7L_NET.busy[id];
  const L=j&&j.lesson;
  if(st===200&&!(L&&typeof L==="object"&&(L.id==null||L.id===id)&&Array.isArray(L.body)&&Array.isArray(L.quiz))) st=0;   /* an answer without this lesson is a failure */
  if(st===200) c7lFill(l,j);
  else if(st===404) C7L_NET.res[id]={st};
  else if(st===401) C7L_NET.res[id]={st,who:c7lWho()};
  else if(st===402){ if(C7L_NET.re) C7L_NET.res[id]={st,who:c7lWho()}; else { C7L_NET.re=1; try{ acLoad(); }catch(e){} } }
  else st=0;
  if(LRN.el&&LRN.book===b&&LRN.i===i){ if(st===200) lrnOpen(b,i,false); else c7lFrame(b,i,c7lAns(st),false); }
}
document.addEventListener("click",e=>{ const x=e.target.closest&&e.target.closest("[data-c7lretry]"); if(!x||!LRN.el||!LRN.el.contains(x)||!c7lBook(LRN.book)) return; lrnOpen(LRN.book,LRN.i,false); });
(function(){ const o=lrnArt; lrnArt=function(){ const l=lrnCur(); return l&&l._c7&&l._doc?c7lArt():o(); }; })();
(function(){
  const orig=lrnOpen;
  lrnOpen=function(b,i,scroll){
    if(LESSONS[b]&&LESSONS[b][i]&&!lesOn(b,i)) [b,i]=lesNear(b,i);   /* a hidden library lesson (000-visible): the nearest shown one of its book */
    const l=LESSONS[b]&&LESSONS[b][i];
    if(!l||!l._c7){ const r=orig(b,i,scroll); c7lPick(); return r; }
    const st=c7State("lesson",l.id);
    if(st==="review") return c7lFrame(b,i,c7lNote("rev"),scroll);
    if(st==="absent") return c7lFrame(b,i,c7lAbsent(l),scroll);
    if(acLocked("lesson",b,i)) return c7lFrame(b,i,c7lLock(),scroll);
    if(!l._doc&&st==="inline"){ const d=c7lInline(l.id); if(d) c7lFill(l,d); else if(c7lFar(l)) return c7lGet(b,i,scroll); }
    if(!l._doc&&st==="fetch") return c7lGet(b,i,scroll);
    if(!l._doc) return c7lFrame(b,i,c7lNote("rev"),scroll);   /* the review copy without this lesson's text */
    const r=orig(b,i,scroll); c7lPick(); return r;
  };
})();
/* ---- the index: module separators, «قيد المراجعة» marks, and a module picker for phones (the index is one sideways strip there) ---- */
function c7lModLabel(l){ return IL.lang==="en"?esc(c7lModEn(l.mod)):`<bdi>${esc(l.mod)}</bdi> · ${l.modT}`; }
(function(){
  const o=lrnIdx;
  lrnIdx=function(){ const b=LRN.book; if(!c7lBook(b)) return o();
    let m=""; return lesOrd(b).map((i,k)=>{ const l=LESSONS[b][i], dn=LDONE.has(b+":"+i), rv=c7State("lesson",l.id)==="review", lk=!rv&&acLocked("lesson",b,i);
      let h=""; if(l.mod!==m){ m=l.mod; h=`<p class="c7mh" data-il-skip>${c7lModLabel(l)}</p>`; }
      return h+`<button type="button" data-li="${i}" aria-current="${i===LRN.i}"${dn?' class="dn" title="مكتمل"':rv?` data-rv="1" title="${C7L_TXT.rvT[0]}"`:""}${lk?' data-lock="1"':""}><span>${dn?"✓":k+1}</span>${l.ar}${lk?AC_LOCK_ICO:""}</button>`; }).join(""); };
  const oH=lrnHTML;
  lrnHTML=function(){ return oH().replace('<nav class="lidx" id="lIdx"','<div class="c7pickw" id="c7Pick" hidden></div>\n    <nav class="lidx" id="lIdx"'); };
})();
/* above the index of a Cessna book: one line on where its texts are (all under review here; titles only in this copy), and the module
   picker (phones; CSS hides it on wide screens, where the index is a grid with the separators) */
function c7lPick(){
  const w=LRN.el&&LRN.el.querySelector("#c7Pick"); if(!w) return; const b=LRN.book;
  if(!c7lBook(b)){ w.hidden=true; w.innerHTML=""; return; }
  const L=LESSONS[b], mods=[], cur=L[LRN.i]&&L[LRN.i].mod, sts=L.map(l=>c7State("lesson",l.id));
  lesOrd(b).forEach(i=>{ const l=L[i]; if(!mods.length||mods[mods.length-1][0]!==l.mod) mods.push([l.mod,i,l]); });
  const note=sts.every(s=>s==="review")?c7lNote("allrev"):sts.every(s=>s==="absent")?c7lNote("site"):"";
  w.hidden=false;
  w.innerHTML=`${note}<label class="c7pk"><span>${C7L_TXT.pick[0]}</span><select dir="${IL.lang==="en"?"ltr":"rtl"}" data-c7mod="1" data-il-skip>${mods.map(([m,i,l])=>`<option value="${i}"${m===cur?" selected":""}>${IL.lang==="en"?esc(c7lModEn(m)):esc(m)+" · "+l.modT}</option>`).join("")}</select></label>`;
}
document.addEventListener("change",e=>{ const s=e.target; if(!s||!s.matches||!s.matches("select[data-c7mod]")||!LRN.el||!LRN.el.contains(s)) return; const i=+s.value; if(LESSONS[LRN.book]&&LESSONS[LRN.book][i]){ lrnOpen(LRN.book,i,false); c7lReveal(); } });
/* a Cessna book's index is long (100 lessons and their module separators: on a wide screen a grid taller than the screen), so the lesson
   a pill opens can sit far below it. After a pill or the picker opens a lesson, its article is brought into view when its top is not in
   the upper part of the screen (on a phone the index is one strip just above it, so nothing moves) */
function c7lReveal(){ const a=LRN.el&&LRN.el.querySelector("#lArt"); if(!a||!a.getBoundingClientRect) return; const t=a.getBoundingClientRect().top;
  if(t>=0&&t<=innerHeight*0.6) return; lrnReveal(); }   /* (057: under the sticky tab bar) */
/* (capture: the library's own click handler draws the index again, so the pill is gone from the page once it has run) */
document.addEventListener("click",e=>{ const x=e.target.closest&&e.target.closest("#lIdx [data-li]"); if(!x||!LRN.el||!LRN.el.contains(x)||!c7lBook(LRN.book)) return; setTimeout(c7lReveal,0); },true);
/* the module line, picker and separators are written per language, and so is the canvas's alt text: draw the open Cessna lesson
   again when the language changes */
document.addEventListener("il-lang",()=>{ try{ c7lAlt(); ["c7e","c7p"].forEach(b=>(LESSONS[b]||[]).forEach(l=>{ if(l._doc) c7lText(l); })); LIDXC=null; }catch(e){} try{ if(LRN.el&&c7lBook(LRN.book)) lrnOpen(LRN.book,LRN.i,false); }catch(e){} });
