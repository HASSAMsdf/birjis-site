/* ---------- v2: the three sections (Cessna 172 · Boeing 737 · A380 + 747), each a separate yearly subscription ----------
   A strip of three cards at the top of Home: price, "active until …" from the server's entitlements (/api/auth/me → user.ent).
   Each card's first button «افتح في التطبيق» picks its aircraft in the app's own viewer and opens Parts (card 3 picks the A380; the 747
   stays on the selector); the section's own pages are secondary links: on the website its pages (/c172/, /b737/, /a380-b747/) and
   «اشترك» while it is not live; in the Claude copies with Cessna pages (window.BIRJIS_C172, see c7Where in 191-x_c172.js) card 1
   links the full v2 model and the lessons pages. Deep links: ?ac=c172|b737|b747|a380 picks the aircraft and opens Parts, or the
   section ?tab=<id> when both are given; ?tab=<id> alone opens a section. ?ac=c172&tab=ckpt also takes &hl=<hotspot>[,<hotspot>] and
   &panel=classic|nxi: the Cessna's cockpit (186k c7Cockpit) with those hotspots lit, the first one's card open, on that panel. */
const SEC_V2=[
  {id:1,ac:"c172",ar:"سيسنا 172",en:"Cessna 172",usd:10,path:"/c172/",sumAr:"200 درس للمهندس والطيار، و100 قطعة على المجسّم، وقمرة G1000 NXi-style وكلاسيكية.",sumEn:"200 engineer and pilot lessons, 100 parts on the model, a G1000 NXi-style and a classic cockpit."},
  {id:2,ac:"b737",ar:"بوينغ 737",en:"Boeing 737",usd:15,path:"/b737/",sumAr:"مجسّم 737-800 بقطعه، ودروس المكتبة الهندسية، وقمرة على مستوى المناطق.",sumEn:"The 737-800 model and its parts, the engineering library, a zone-level cockpit."},
  {id:3,ac:"a380",ar:"إيرباص A380 وبوينغ 747",en:"Airbus A380 + Boeing 747",usd:20,path:"/a380-b747/",sumAr:"مجسّما A380 و747-400 بقطعهما، ودروس المكتبة الهندسية، وقمرتان على مستوى المناطق.",sumEn:"The A380 and 747-400 models and their parts, the engineering library, two zone-level cockpits."}];
/* a designation such as 737-800 inside Arabic: isolated, or its two halves swap; the summaries are registered in that form so a live switch to English finds them */
const secV2Bd=t=>String(t).replace(/\d+-\d+/g,"<bdi>$&</bdi>");
ilExtra(SEC_V2.map(s=>[secV2Bd(s.sumAr),secV2Bd(s.sumEn)]));
/* the lock box's wording for one section (acLockHTML, 186c), in both languages, from the same list */
ilExtra(SEC_V2.map(s=>[`ضمن اشتراك قسم ${s.ar} (${s.usd}$ سنوياً).`,`Included in the ${s.en} section ($${s.usd} a year).`]));
ilExtra([["الأقسام","Sections"],["اشتراك سنوي مستقل لكل قسم","A separate yearly subscription for each section"],["سنوياً","per year"],["مفعّل حتى ","Active until "],["افتح القسم","Open the section"],["اشترك","Subscribe"],["على الموقع","on the website"],["المجسّم ثلاثي الأبعاد","The 3D model"],["الدروس","Lessons"],
  ["افتح في التطبيق","Open in the app"],["صفحات القسم","Section pages"],["المجسّم الكامل","The full model"],...SEC_V2.map(s=>[`افتح في التطبيق: ${s.ar}`,`Open in the app: ${s.en}`])]);
function secV2Live(id){ try{ const u=ACCT&&ACCT.user; if(!u) return null; if(u.admin||u.owner) return "∞"; const e=u.ent&&u.ent[id]; return e&&e.live?e.expires_at:null; }catch(e){ return null; } }
function secV2HTML(){
  const site=!!document.querySelector('meta[name="birjis-acct"]'), L=(a,b)=>ilTA(a,b);
  return `<section class="secv2" aria-label="${L("الأقسام","Sections")}"><div class="secv2h"><h2>${L("الأقسام","Sections")}</h2><small>${L("اشتراك سنوي مستقل لكل قسم","A separate yearly subscription for each section")}</small></div><div class="secv2g">${SEC_V2.map(s=>{ const live=secV2Live(s.id), c7=!site&&s.ac==="c172"&&typeof c7Where==="function"?c7Where():null;
    return `<article class="secv2c"><h3>${L(s.ar,s.en)}</h3><p>${secV2Bd(L(s.sumAr,s.sumEn))}</p><p class="secv2p"><b>$${s.usd}</b> ${L("سنوياً","per year")}</p>
    ${live?`<p class="secv2ok">✓ ${L("مفعّل حتى ","Active until ")}${live==="∞"?"∞":new Date(live).toLocaleDateString("en-GB")}</p>`:""}
    <div class="secv2b"><button type="button" class="btn" data-secac="${s.ac}" aria-label="${L("افتح في التطبيق","Open in the app")}: ${L(s.ar,s.en)}">${L("افتح في التطبيق","Open in the app")}</button>${site?`<a class="btn ghost" href="${s.path}">${L("صفحات القسم","Section pages")}</a>${live?"":`<a class="btn ghost" href="/account/?buy=${s.id}">${L("اشترك","Subscribe")}</a>`}`:c7?`<a class="btn ghost" href="${esc(c7.hub)}">${L("المجسّم الكامل","The full model")}</a><a class="btn ghost" href="${esc(c7.lessons||c7.hub)}">${L("الدروس","Lessons")}</a>`:""}</div></article>`; }).join("")}</div></section>`;
}
/* the website's footer at the end of Home (the v2 pages carry the same one): about, contact, sources, policies, the non-affiliation
   notice and the educational-use notice. Website only: in the Claude copy these pages do not exist. */
ilExtra([["من نحن","About"],["تواصل معنا","Contact"],["المصادر والاعتمادات","Sources and credits"],["الخصوصية","Privacy"],["الشروط","Terms"],["سياسة الاسترجاع","Refund policy"],["تابعنا","Follow us"],
  ["بيرجس موقع تعليمي مستقل، غير تابع لـBoeing أو Airbus أو Textron Aviation أو Garmin أو Lycoming ولا معتمد منها؛ الأسماء تُستخدم للتعريف بالطائرات فقط. Garmin وG1000 علامتان تجاريتان لـGarmin Ltd.\u200E أو شركاتها التابعة.","Birjis is an independent educational website, not affiliated with or endorsed by Boeing, Airbus, Textron Aviation, Garmin or Lycoming; the names only identify the aircraft. Garmin and G1000 are trademarks of Garmin Ltd. or its subsidiaries."],
  ["للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.","For educational use only, not for operation or maintenance."]]);
function secV2Foot(){ const L=(a,b)=>ilTA(a,b), a=(h,ar,en)=>`<a href="${h}">${L(ar,en)}</a>`;
  return `<footer class="secv2f"><nav aria-label="${L("روابط الموقع","Site links")}">${a("/about/","من نحن","About")}${a("/contact/","تواصل معنا","Contact")}${a("/credits/","المصادر والاعتمادات","Sources and credits")}${a("/privacy/","الخصوصية","Privacy")}${a("/terms/","الشروط","Terms")}${a("/refund/","سياسة الاسترجاع","Refund policy")}${a("/contact/#social","تابعنا","Follow us")}</nav>
<p>${L("بيرجس موقع تعليمي مستقل، غير تابع لـBoeing أو Airbus أو Textron Aviation أو Garmin أو Lycoming ولا معتمد منها؛ الأسماء تُستخدم للتعريف بالطائرات فقط. Garmin وG1000 علامتان تجاريتان لـGarmin Ltd.\u200E أو شركاتها التابعة.","Birjis is an independent educational website, not affiliated with or endorsed by Boeing, Airbus, Textron Aviation, Garmin or Lycoming; the names only identify the aircraft. Garmin and G1000 are trademarks of Garmin Ltd. or its subsidiaries.")}<br>${L("للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.","For educational use only, not for operation or maintenance.")}</p></footer>`; }
/* «افتح في التطبيق»: each card picks its aircraft in the app's viewer (the Cessna 172 too: it is the fourth aircraft of the app) */
function secV2Bind(el){ if(el) el.querySelectorAll("[data-secac]").forEach(b=>b.addEventListener("click",()=>{ setAc(b.dataset.secac); setTab("parts"); })); }
(function(){
  const orig=uiHomeMount;
  uiHomeMount=function(root){ orig(root); try{ if(document.querySelector('meta[name="birjis-acct"]')&&!root.querySelector(".secv2f")) root.insertAdjacentHTML("beforeend",secV2Foot());
    if(!root.querySelector(".secv2")){ const at=root.querySelector(".uiHome>.uiStats"); if(at) at.insertAdjacentHTML("afterend",secV2HTML()); else root.insertAdjacentHTML("afterbegin",secV2HTML()); secV2Bind(root.querySelector(".secv2")); } }catch(e){ console.error(e); } };
  /* Home is drawn before /api/auth/me answers, so the cards are redrawn whenever the account changes (acRefresh sends "acct": the
     answer itself, sign-in, sign-out, the owner check): «مفعّل حتى» / ∞ / «اشترك» follow the account without re-rendering Home */
  document.addEventListener("acct",()=>{ try{ const o=document.querySelector(".secv2"); if(!o) return; o.insertAdjacentHTML("afterend",secV2HTML()); const n=o.nextElementSibling; o.remove(); secV2Bind(n); }catch(e){ console.error(e); } });
  /* deep links from the section pages (/c172/ «افتح في التطبيق» is /?ac=c172): the aircraft, then Parts or the ?tab given with it */
  addEventListener("load",()=>setTimeout(()=>{ try{ const q=new URLSearchParams(location.search), ac=q.get("ac"), tab=q.get("tab"), t=tab&&document.querySelector(`[data-tab="${CSS.escape(tab)}"]`)?tab:null;
    if(ac==="c172"&&t==="ckpt"&&typeof c7Cockpit==="function") c7Cockpit(q.get("hl"),q.get("panel"));
    else if(ac&&["a380","b737","b747","c172"].includes(ac)&&typeof setAc==="function"){ setAc(ac); setTab(t||"parts"); }
    else if(t) setTab(t); }catch(e){ console.error(e); } },400));
})();
