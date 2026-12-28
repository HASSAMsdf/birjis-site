/* ---------- v2: the three sections (Cessna 172 · Boeing 737 · A380 + 747), each opened by an activation code ----------
   Only the sections of the shown aircraft get a card (000-visible.js: the Cessna's alone since 2026-12-23); a deep link to a hidden
   aircraft (?ac=b737) opens the Cessna (setAc, 187). SEC_V2 keeps the three: the account's codes and names use the ids (186c).
   The strip at the top of Home: "open", or "open until …", from the server's entitlements (/api/auth/me → user.ent).
   Each card's first button «افتح في التطبيق» picks its aircraft in the app's own viewer and opens Parts (card 3 picks the A380; the 747
   stays on the selector); the section's own pages are secondary links: on the website its pages (/c172/, /b737/, /a380-b747/) and
   «عندي كود» while it is not open (186c acCodeOpen); in the Claude copies with Cessna pages (window.BIRJIS_C172, see c7Where in 191-x_c172.js) card 1
   links the full v2 model and the lessons pages. Deep links: ?ac=c172|b737|b747|a380 picks the aircraft and opens Parts, or the
   section ?tab=<id> when both are given; ?tab=<id> alone opens a section. ?ac=c172&tab=ckpt also takes &hl=<hotspot>[,<hotspot>] and
   &panel=classic|nxi: the Cessna's cockpit (186k c7Cockpit) with those hotspots lit, the first one's card open, on that panel. */
const SEC_V2=[
  {id:1,ac:"c172",ar:"سيسنا 172",en:"Cessna 172",path:"/c172/",/* counted when drawn: the lessons this copy shows (c7lAll, 186l; without a number where it shows none) and the Cessna's parts */
   get sumAr(){ const n=c7lAll().length; return `${n?arCount(n,"درس واحد","درسان","دروس","درساً"):"دروس"} بمسارَي المهندس والطيار، و${arCount(Object.keys(PARTS).filter(id=>PARTS[id].only==="c172").length,"قطعة واحدة","قطعتان","قطع","قطعة")} على المجسّم، وقمرة ${ck3On()?"G1000 NXi-style تستكشفها وتطير بها":"G1000 NXi-style وكلاسيكية"}.`; },
   get sumEn(){ const n=c7lAll().length; return `${n?n+" lessons":"Lessons"} on an engineer track and a pilot track, ${Object.keys(PARTS).filter(id=>PARTS[id].only==="c172").length} parts on the model, ${ck3On()?"a G1000 NXi-style cockpit to explore and fly":"a G1000 NXi-style and a classic cockpit"}.`; }},
  {id:2,ac:"b737",ar:"بوينغ 737",en:"Boeing 737",path:"/b737/",sumAr:"مجسّم 737-800 بقطعه، ودروس المكتبة الهندسية، وقمرة على مستوى المناطق.",sumEn:"The 737-800 model and its parts, the engineering library, a zone-level cockpit."},
  {id:3,ac:"a380",ar:"إيرباص A380 وبوينغ 747",en:"Airbus A380 + Boeing 747",path:"/a380-b747/",sumAr:"مجسّما A380 و747-400 بقطعهما، ودروس المكتبة الهندسية، وقمرتان على مستوى المناطق.",sumEn:"The A380 and 747-400 models and their parts, the engineering library, two zone-level cockpits."}];
/* the lock box's wording for one section (acLockHTML, 186c), in both languages, from the same list */
ilExtra(SEC_V2.map(acLockSec));
ilExtra([["الأقسام","Sections"],["مفتوح على حسابك","Open on your account"],["مفتوح حتى ","Open until "],["افتح القسم","Open the section"],["على الموقع","on the website"],["المجسّم ثلاثي الأبعاد","The 3D model"],["الدروس","Lessons"],
  ["افتح في التطبيق","Open in the app"],["صفحات القسم","Section pages"],["المجسّم الكامل","The full model"],...SEC_V2.map(s=>[`افتح في التطبيق: ${s.ar}`,`Open in the app: ${s.en}`])]);
function secV2Live(id){ try{ const u=ACCT&&ACCT.user; if(!u) return null; if(u.admin||u.owner) return "∞"; const e=u.ent&&u.ent[id]; return e&&e.live?(e.forever?"∞":e.expires_at):null; }catch(e){ return null; } }
function secV2HTML(){
  const site=!!document.querySelector('meta[name="birjis-acct"]'), L=(a,b)=>ilTA(a,b);
  const V=SEC_V2.filter(s=>acVis(s.ac)), one=V.length<2, H=one?"h2":"h3";   /* one card needs no «الأقسام» over it: its own title is the heading */
  return `<section class="secv2" aria-label="${one&&V[0]?L(V[0].ar,V[0].en):L("الأقسام","Sections")}">${one?"":`<div class="secv2h"><h2>${L("الأقسام","Sections")}</h2></div>`}<div class="secv2g">${V.map(s=>{ const live=secV2Live(s.id), c7=!site&&s.ac==="c172"&&typeof c7Where==="function"?c7Where():null;
    return `<article class="secv2c"><${H}>${L(s.ar,s.en)}</${H}><p>${L(s.sumAr,s.sumEn)}</p>
    ${live?`<p class="secv2ok">✓ ${live==="∞"?L("مفتوح على حسابك","Open on your account"):L("مفتوح حتى ","Open until ")+new Date(live).toLocaleDateString("en-GB")}</p>`:""}
    <div class="secv2b"><button type="button" class="btn" data-secac="${s.ac}" aria-label="${L("افتح في التطبيق","Open in the app")}: ${L(s.ar,s.en)}">${L("افتح في التطبيق","Open in the app")}</button>${site?`<a class="btn ghost" href="${s.path}">${L("صفحات القسم","Section pages")}</a>${live?"":`<button type="button" class="btn ghost" data-accode="1">${L("عندي كود","I have a code")}</button>`}`:c7?`<a class="btn ghost" href="${esc(c7.hub)}">${L("المجسّم الكامل","The full model")}</a><a class="btn ghost" href="${esc(c7.lessons||c7.hub)}">${L("الدروس","Lessons")}</a>`:""}</div></article>`; }).join("")}</div></section>`;
}
/* the website's footer at the end of Home (the v2 pages carry the same one): about, contact, sources, policies, the non-affiliation
   notice and the educational-use notice. Website only: in the Claude copy these pages do not exist. */
ilExtra([["من نحن","About"],["تواصل معنا","Contact"],["المصادر والاعتمادات","Sources and credits"],["الخصوصية","Privacy"],["الشروط","Terms"],["تابعنا","Follow us"],
  ["بيرجس موقع تعليمي مستقل، غير تابع لـTextron Aviation أو Garmin أو Lycoming ولا معتمد منها؛ الأسماء تُستخدم للتعريف بالطائرة فقط. Garmin وG1000 علامتان تجاريتان لـGarmin Ltd. أو شركاتها التابعة.","Birjis is an independent educational website, not affiliated with or endorsed by Textron Aviation, Garmin or Lycoming; the names only identify the aircraft. Garmin and G1000 are trademarks of Garmin Ltd. or its subsidiaries."],
  ["للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.","For educational use only, not for operation or maintenance."]]);
function secV2Foot(){ const L=(a,b)=>ilTA(a,b), a=(h,ar,en)=>`<a href="${h}">${L(ar,en)}</a>`;
  return `<footer class="secv2f"><nav aria-label="${L("روابط الموقع","Site links")}">${a("/about/","من نحن","About")}${a("/contact/","تواصل معنا","Contact")}${a("/credits/","المصادر والاعتمادات","Sources and credits")}${a("/privacy/","الخصوصية","Privacy")}${a("/terms/","الشروط","Terms")}${a("/contact/#social","تابعنا","Follow us")}</nav>
<p>${L("بيرجس موقع تعليمي مستقل، غير تابع لـTextron Aviation أو Garmin أو Lycoming ولا معتمد منها؛ الأسماء تُستخدم للتعريف بالطائرة فقط. Garmin وG1000 علامتان تجاريتان لـGarmin Ltd. أو شركاتها التابعة.","Birjis is an independent educational website, not affiliated with or endorsed by Textron Aviation, Garmin or Lycoming; the names only identify the aircraft. Garmin and G1000 are trademarks of Garmin Ltd. or its subsidiaries.")}<br>${L("للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.","For educational use only, not for operation or maintenance.")}</p></footer>`; }
/* «افتح في التطبيق»: each card picks its aircraft in the app's viewer (the Cessna 172 too: it is the fourth aircraft of the app) */
function secV2Bind(el){ if(el) el.querySelectorAll("[data-secac]").forEach(b=>b.addEventListener("click",()=>{ setAc(b.dataset.secac); setTab("parts"); })); }
(function(){
  const orig=uiHomeMount;
  uiHomeMount=function(root){ orig(root); try{ if(document.querySelector('meta[name="birjis-acct"]')&&!root.querySelector(".secv2f")) root.insertAdjacentHTML("beforeend",secV2Foot());
    if(!root.querySelector(".secv2")){ root.insertAdjacentHTML("afterbegin",secV2HTML()); secV2Bind(root.querySelector(".secv2")); } }catch(e){ console.error(e); } };
  /* Home is drawn before /api/auth/me answers, so the cards are redrawn whenever the account changes (acRefresh sends "acct": the
     answer itself, sign-in, sign-out, the owner check): «مفتوح» / «عندي كود» follow the account without re-rendering Home */
  ["acct","il-lang"].forEach(ev=>document.addEventListener(ev,()=>{ try{ const o=document.querySelector(".secv2"); if(!o) return; o.insertAdjacentHTML("afterend",secV2HTML()); const n=o.nextElementSibling; o.remove(); secV2Bind(n); }catch(e){ console.error(e); } }));
  /* deep links from the section pages (/c172/ «افتح في التطبيق» is /?ac=c172): the aircraft, then Parts or the ?tab given with it */
  addEventListener("load",()=>setTimeout(()=>{ try{ const q=new URLSearchParams(location.search), ac=q.get("ac"), tab=q.get("tab"), t=tab&&document.querySelector(`[data-tab="${CSS.escape(tab)}"]`)?tab:null;
    if(typeof ck3Boot==="function"&&ck3Boot()) return;   /* the Cessna's 3D cockpit has its own addresses (186t) */
    if(ac==="c172"&&t==="ckpt"&&typeof c7Cockpit==="function") c7Cockpit(q.get("hl"),q.get("panel"));
    else if(ac&&["a380","b737","b747","c172"].includes(ac)&&typeof setAc==="function"){ setAc(ac); setTab(t||"parts"); }
    else if(t) setTab(t); }catch(e){ console.error(e); } },400));
})();
