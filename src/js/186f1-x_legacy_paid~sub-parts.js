/* ---------- v2: the detail of the airliners' sub-parts lives on the server (prefix lq) ----------
   tools/pages/legacy_split.mjs empties the detail of the airliners' 193 sub-parts (PARTS with a parent) in the WEBSITE page: sum becomes
   null and comps / fast / insp become []. Their name, ATA, system, parent and marker on the model stay. The Claude copies keep everything,
   so nothing here runs there (their sum is never null).
   When a reader who may see a sub-part (acLocked "part", 186c: the section of the aircraft on screen, 737 → 2, A380 / 747 → 3, an admin
   or an old monthly subscriber) opens one, its card says «جارٍ تحميل تفاصيل القطعة…», the detail is fetched from
   /api/legacy/part/<aircraft>/<id> (netlify/functions/content.mjs decides again, private, no-store), put back into PARTS with its English
   (lpEn, 186f: those translations left the page's dictionary too) and the card is drawn again. A failure says so with «أعد المحاولة»; a
   401 asks for a sign-in (186j's [data-c7signin] button); a 402 (the section ended on the server) reloads the account once, then shows
   the lock. Everyone else keeps the lock (acCardLock, 186c) and nothing is asked.
   Meyslon's offline index (186b) is built from what stays public (name, ATA, English name); its answer about a sub-part whose detail
   is not in the page says where the detail is. */
const LQ={c:{},p:{},re:0};   /* c: this session's kept answers ({st}: a 404, a second 402); p: requests on the way */
const lqNeeds=id=>{ const p=PARTS[id]; return !!(ACCT.v2&&p&&p.parent&&p.only!=="c172"&&p.sum===null); };
const LQ_TXT={
  load:["جارٍ تحميل تفاصيل القطعة…","Loading the part's details…"],
  err:["تعذّر تحميل تفاصيل القطعة من الخادم. تأكد من الاتصال ثم أعد المحاولة.","The part's details could not be loaded from the server. Check the connection and try again."],
  retry:["أعد المحاولة","Try again"],
  none:["تفاصيل هذه القطعة غير متاحة في هذه النسخة من الموقع.","This part's details are not available in this version of the site."],
  in:["سجّل دخولك لرؤية تفاصيل القطعة.","Sign in to see the part's details."],
  inB:["تسجيل الدخول","Sign in"],
  sub:["قطعة فرعية تتبع:","A sub-part of:"],
  card:["تفاصيلها (الوصف والمكوّنات والمثبتات ونقاط الفحص) في بطاقتها: افتح القطعة لقراءتها.","Its details (description, components, fasteners and inspection points) are on its card: open the part to read them."]};
ilExtra(Object.keys(LQ_TXT).map(k=>LQ_TXT[k]));
const lqT=k=>esc(ilTA(LQ_TXT[k][0],LQ_TXT[k][1]));
/* the detail of the answer, only in the shapes the page draws (text, [en, ar] and [fastener, note] pairs, a list of lines): anything else
   is a failure. showCard writes them as text (textContent / esc), never as HTML */
function lqPut(id,j){
  const d=j&&j.part, pair=x=>Array.isArray(x)&&x.length===2&&typeof x[0]==="string"&&typeof x[1]==="string", pairs=a=>Array.isArray(a)&&a.every(pair);
  if(!d||typeof d.sum!=="string"||!pairs(d.comps)||!pairs(d.fast)||!Array.isArray(d.insp)||!d.insp.every(x=>typeof x==="string")) return false;
  lpEn(j.en);
  const p=PARTS[id]; p.sum=d.sum; p.comps=d.comps; p.fast=d.fast; p.insp=d.insp;
  try{ AIL.docs=null; }catch(e){}   /* Meyslon's index is built again with it */
  return true;
}
/* the card's state while the detail is not here, in its summary line (#cSum): st -1 loading, else the answer's status (0 = no answer) */
function lqShow(id,st){
  const s=document.getElementById("cSum"); if(!s||S.sel!==id) return;
  if(st===-1){ s.innerHTML=`<span class="status" role="status">${lqT("load")}</span>`; return; }
  if(st===404){ s.innerHTML=`<span class="status" role="note">${lqT("none")}</span>`; return; }
  if(st===402){ const card=document.getElementById("card"); if(card) card.classList.add("acLocked"); s.innerHTML=acLockHTML("part",acSecOf("part",id)); return; }
  if(st===401){ s.innerHTML=`<span class="status" role="note">${lqT("in")}</span> <button type="button" class="btn pri sm" data-c7signin="1">${lqT("inB")}</button>`; return; }
  s.innerHTML=`<span role="alert">${lqT("err")}</span> <button type="button" class="btn sm" data-lqretry="${esc(id)}">${lqT("retry")}</button>`;
}
async function lqFetch(id){
  if(LQ.p[id]) return lqShow(id,-1); const ac=S.ac; LQ.p[id]=1; lqShow(id,-1);
  let st=0, j={};
  try{ const r=await fetch(`/api/legacy/part/${encodeURIComponent(ac)}/${encodeURIComponent(id)}`,{credentials:"same-origin",cache:"no-store"}); st=r.status; j=await r.json().catch(()=>({})); }catch(e){ st=0; }
  delete LQ.p[id];
  if(st===200&&lqPut(id,j)){ delete LQ.c[id]; if(S.sel===id&&!document.getElementById("card").hidden) showCard(id); return; }
  if(st===200) st=0;   /* an answer without the detail is a failure: «أعد المحاولة» */
  if(st===404) LQ.c[id]={st};   /* kept: asking again would not change it (an error or a 401 is asked again on the next draw) */
  else if(st===402){ if(LQ.re) LQ.c[id]={st}; else { LQ.re=1; try{ acLoad(); }catch(e){} } }   /* the account changed on the server: reload it once, then the lock */
  lqShow(id,st);
}
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-lqretry]"); if(!b) return; const id=b.dataset.lqretry; if(PARTS[id]&&S.sel===id){ delete LQ.c[id]; showCard(id); } });
/* a sign-in, a payment or a sign-out: a kept 402 no longer holds; the open card asks again if it may */
document.addEventListener("acct",()=>{ LQ.c={}; try{ if(S.sel&&lqNeeds(S.sel)&&!document.getElementById("card").hidden) showCard(S.sel); }catch(e){} });
(function(){
  const o=acCardLock;
  acCardLock=function(id){
    o(id);   /* the lock (186c) for a reader without the section: drawn as before, nothing asked */
    if(!lqNeeds(id)||acLocked("part",id)) return;
    ["cComp","cFx","cIns"].forEach(k=>{ const e=document.getElementById(k), d=e&&e.closest("details"); if(d) d.hidden=true; });   /* empty until the detail is here (186j shows them again on the next draw) */
    if(LQ.c[id]) return lqShow(id,LQ.c[id].st);
    lqFetch(id);
  };
  const a=ailPartText;
  ailPartText=function(id,it){
    if(!lqNeeds(id)) return a(id,it);
    const p=PARTS[id], q=PARTS[p.parent];
    return [`${ailName(p.ar,p.en)} · ${p.ata}`, q?ilTA(LQ_TXT.sub[0],LQ_TXT.sub[1])+" "+ailName(q.ar,q.en):"", ilTA(LQ_TXT.card[0],LQ_TXT.card[1])].filter(Boolean).join("\n");
  };
})();
