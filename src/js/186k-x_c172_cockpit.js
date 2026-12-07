/* ---------- Cessna 172: its cockpit in the app's Cockpit tab (prefix ck7) ----------
   With the Cessna on screen, the Cockpit tab shows the /c172/cockpit/ page's own cockpit (BIRJIS_CK172, 186i: the G1000 NXi-style and
   classic panels, the 2017–2022 / 2023+ variant, five modes) inside a shadow root, in place of the airliners' panel (155), which would
   fall back to the A380. ckHTML, ckMount and ckStop (function declarations in 155) are wrapped here; the airliners keep theirs as they are.
   - Locks (acLocked "cockpit", 186c): explore is free; the quiz, checklist, simulation and failures are section 1 (AC_SEC.c172). The
     lock box is acLockHTML("cockpit") drawn in the LIGHT DOM (#ck7Lock, shown inside the cockpit through <slot name="lock">), so the
     app's .acLock style, its English and the document's [data-acopen] / [data-acplans] clicks (186c) work on it. The "acct" event
     (the account answered, sign-in, payment, the owner check) calls setPaid().
   - The texts of check, sim and fail (paid, content/c172/cockpit-modes.json) come per copy (ck7Copy):
       "fetch"  the website: GET /api/cockpit/1 (section 1 or an admin), asked only once the account has answered and opens them, once a
                session; they are not a draft document, so every deploy serves them (tools/pages/paid.mjs) and no visibility meta applies;
       "inline" the owner's private review copy (BIRJIS_C172.full): C7_INLINE.ckmodes (186j), when tools/pages/review_book.mjs puts it there;
       "absent" the Claude copies: never asked; those modes say «نصوص هذا الوضع على موقع بيرجس للمشتركين».
   - It follows the app's theme (data-theme on <html>) and the app's language: in English it is mounted with lang "en" (embed.js: its
     words in English, each hotspot's and mode's text from its *_en sibling) and mounted again on a language change with what it showed
     (the panel and variant, the mode with its checklist step or quiz, the open card, the lit hotspots, the sliders and failures, the
     zoom: getState/setState); while it shows a text that has no English yet (marked lang="ar" dir="rtl" there) one «Arabic only for now»
     line stands above it (onArabic → ck7ArSync). Its panel is dir="ltr" (embed.js).
   - Leaving the tab (renderTab calls ckStop first), another aircraft or a re-render unmounts it: the animation loop stops and the shadow
     root is emptied (a host that leaves the page without that stops its loop by itself). Without BIRJIS_CK172, or if it cannot start in
     this browser, the tab says so in one line: never the A380 for the Cessna.
   - c7Cockpit(hl, panel) opens it from anywhere with hotspots lit (the first one's card open) and a panel: the deep link
     ?ac=c172&tab=ckpt&hl=<hotspot>[,<hotspot>]&panel=classic|nxi (186e) and, later, the lessons' cockpit links. */
const CK7={m:null,hl:"",panel:"",modes:null,obs:null,ar:false};
const CK7_TXT={
  /* foot: the one line under the cockpit (the cockpit's own «لوحة أصلية… دليل POH» line is off here: note:false): for learning only, use
     the POH, and the trademarks. HTML: each Latin run in its own <bdi> («Ltd.» with its period, which the bidi algorithm would otherwise
     carry to the far side of «Garmin»); the English side stays plain text. The pair is keyed by that exact HTML (ilMixed, 138). */
  foot:["لوحة أصلية مرسومة لبيرجس بأسلوب <bdi>G1000 NXi-style</bdi> للتعليم فقط، وليست صورة لجهاز <bdi>Garmin</bdi> حقيقي. استخدم دائماً دليل <bdi>POH</bdi> لطائرتك وقائمة فحصها. <bdi>Garmin</bdi> و<bdi>G1000</bdi> علامتان تجاريتان لـ<bdi>Garmin Ltd.</bdi> أو شركاتها التابعة.","An original panel drawn for Birjis in the G1000 NXi style, for learning only, not a picture of a real Garmin unit. Always use your aircraft's POH and its checklist. Garmin and G1000 are trademarks of Garmin Ltd. or its subsidiaries."],
  miss:["قمرة السيسنا 172 التفاعلية لا تعمل في هذه النسخة من الصفحة.","The interactive Cessna 172 cockpit does not run in this copy of the page."]};
c7Extra(Object.keys(CK7_TXT).map(k=>CK7_TXT[k]));
/* where the paid mode texts live in this copy (see above) */
function ck7Copy(){ if(acC7Full()) return "inline"; if(ACCT.v2) return "fetch"; return "absent"; }
/* the review copy's modes: an object with checklist, its JSON, or a {z,n} raw-deflate payload (dlrUnz, 107) */
function ck7Inline(){
  try{ let d=typeof C7_INLINE!=="undefined"&&C7_INLINE.ckmodes; if(!d) return null;
    if(typeof d==="string") d=JSON.parse(d); else if(d.z&&d.n&&!d.checklist) d=JSON.parse(dlrUnz(d.z,d.n));
    d=d&&d.modes||d; return d&&Array.isArray(d.checklist)?d:null; }catch(e){ return null; }
}
/* opts.loadModes per copy (mountCockpit asks it once, only while paid); undefined in the Claude copies */
function ck7Loader(){
  const c=ck7Copy();
  if(c==="inline") return ()=>Promise.resolve(ck7Inline());
  if(c!=="fetch") return undefined;
  return ()=>{ if(CK7.modes) return CK7.modes;
    const p=CK7.modes=(ACCT.ready||Promise.resolve()).then(()=>acLocked("cockpit","check")?null
      :fetch("/api/cockpit/1",{credentials:"same-origin",cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>j&&j.modes||null)).catch(()=>null);
    p.then(d=>{ if(!d&&CK7.modes===p) CK7.modes=null; });   /* nothing came: asked again by «أعد المحاولة» or the next visit */
    return p; };
}
/* the mode box when its texts are not in this copy (the Claude copies; the review copy before its payload has them) */
/* (inside the cockpit's shadow root, which the English layer does not reach: written in the language on screen) */
const ck7NoTexts=()=>IL.lang==="en"?(c7OwnerAbsent()
  ?`<div class="callout warn" style="margin-top:0"><strong class="ct">This mode's texts are in your private copy</strong>You own this link: the checklist steps and the simulation and failure explanations are in your private full copy of Birjis, not in this public link.</div>`
  :`<div class="callout warn" style="margin-top:0"><strong class="ct">This mode's texts are on the Birjis website, for subscribers</strong>The checklist steps and the simulation and failure explanations come from the Birjis website's server to Cessna 172 section subscribers, and are not in this copy.</div>`)
  :c7OwnerAbsent()
  ?`<div class="callout warn" style="margin-top:0"><strong class="ct">نصوص هذا الوضع في نسختك الخاصة</strong>أنت صاحب هذا الرابط: خطوات قائمة الفحص وشرح المحاكاة والأعطال في نسختك الخاصة الكاملة من بيرجس، وليست في هذا الرابط العام.</div>`
  :`<div class="callout warn" style="margin-top:0"><strong class="ct">نصوص هذا الوضع على موقع بيرجس للمشتركين</strong>خطوات قائمة الفحص وشرح المحاكاة والأعطال تصل من خادم موقع بيرجس لمشتركي قسم سيسنا 172، وليست في هذه النسخة.</div>`;
/* the light-DOM lock box, slotted into the cockpit's mode box */
function ck7Lock(){ const l=document.getElementById("ck7Lock"); if(l) l.innerHTML=acLockHTML("cockpit",AC_SEC.c172); return '<slot name="lock"></slot>'; }
/* English: while the cockpit shows a text without its English (embed.js onArabic), it says so once, above it */
function ck7ArSync(){ const w=document.querySelector("#tp .ck7"), n=document.getElementById("ck7Ar"), on=IL.lang==="en"&&CK7.ar&&!!w&&!!document.getElementById("ck7Host");
  if(on&&!n) w.insertAdjacentHTML("afterbegin",`<p class="status" id="ck7Ar" data-il-skip>This cockpit is available in Arabic only for now.</p>`); else if(!on&&n) n.remove(); }
function ck7Miss(){ return `<div class="uiEmpty c7note" role="note"><b>${C7A_TXT.ckT[0]}</b><p>${CK7_TXT.miss[0]}</p><button type="button" class="btn" data-c7part="c7_g1000_displays_gi275">${C7A_TXT.ckB[0]}</button></div>`; }
(function(){
  const oH=ckHTML, oM=ckMount, oS=ckStop;
  ckHTML=function(){ if(S.ac!=="c172") return oH();
    if(typeof BIRJIS_CK172==="undefined"||!BIRJIS_CK172||typeof BIRJIS_CK172.mount!=="function") return `<div class="ck7">${ck7Miss()}</div>`;
    return `<div class="ck7"><div class="ck7host" id="ck7Host"><div slot="lock" id="ck7Lock"></div></div>
      <div class="ck7foot"><p class="status ckfoot">${CK7_TXT.foot[0]}</p><button type="button" class="btn sm" data-c7part="c7_g1000_displays_gi275">${C7A_TXT.ckB[0]}</button></div></div>`; };
  ckMount=function(root){ if(S.ac!=="c172") return oM(root);
    const hl=CK7.hl, panel=CK7.panel; CK7.hl=""; CK7.panel="";   /* a deep link's highlight and panel (c7Cockpit) serve one mount */
    const w=root.querySelector(".ck7"); if(!w) return;
    w.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-c7part]"); if(b){ setTab("parts"); select(b.dataset.c7part); } });
    const host=w.querySelector("#ck7Host"); if(!host) return;
    if(!ck7Open(host,panel,hl)){ w.innerHTML=ck7Miss(); return; }
    if(!CK7.obs&&typeof MutationObserver!=="undefined"){ CK7.obs=new MutationObserver(()=>{ try{ if(CK7.m) CK7.m.setTheme(uiThemeNow()); }catch(e){} });
      CK7.obs.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]}); }
    ck7ArSync();
  };
  /* the Cessna's cockpit is unmounted first (its loop stops, its shadow root is emptied), then the airliners' loop as before */
  ckStop=function(){ const m=CK7.m; CK7.m=null; CK7.ar=false; if(m) try{ m.unmount(); }catch(e){} oS(); };
  document.addEventListener("acct",()=>{ try{ if(acLocked("cockpit","check")) CK7.modes=null; if(CK7.m) CK7.m.setPaid(!acLocked("cockpit","quiz")); }catch(e){} });
  /* a language change: the open cockpit is mounted again in the new language with what it showed (embed.js getState/setState): the panel
     and variant, the mode, the checklist step or the quiz, the open card, the lit hotspots, the sliders and failures, the zoom */
  document.addEventListener("il-lang",()=>{ try{ const m=CK7.m, host=document.getElementById("ck7Host");
      if(m&&host){ let st=null; try{ st=m.getState(); }catch(e){} const pn=m.panel, md=m.mode; CK7.m=null; CK7.ar=false; try{ m.unmount(); }catch(e){}
        if(!ck7Open(host,pn,"",st)){ const w=document.querySelector("#tp .ck7"); if(w) w.innerHTML=ck7Miss(); } else if(!st&&md&&md!=="explore") CK7.m.setMode(md); }
      ck7ArSync(); const l=document.getElementById("ck7Lock"); if(l&&l.firstChild) l.innerHTML=acLockHTML("cockpit",AC_SEC.c172); }catch(e){} });
})();
/* the mount itself, in the language on screen (opts.lang; onArabic: whether a text without English is on screen, for ck7ArSync).
   st: the getState() of the cockpit this one replaces (a language change): its variant goes to the mount, the rest to setState */
function ck7Open(host,panel,hl,st){
  try{
    CK7.m=BIRJIS_CK172.mount(host,{paid:!acLocked("cockpit","quiz"),note:false,panel:panel==="classic"?"classic":"nxi",highlight:hl,facts:typeof C7D!=="undefined"&&C7D.facts||{},
      theme:uiThemeNow(),lockHTML:ck7Lock,loadModes:ck7Loader(),noTextsHTML:ck7Copy()==="fetch"?undefined:ck7NoTexts,variant:st?st.variant:undefined,
      lang:IL.lang==="en"?"en":"ar",onArabic:on=>{ CK7.ar=!!on; try{ ck7ArSync(); }catch(e){} }});
    if(st&&typeof CK7.m.setState==="function") try{ CK7.m.setState(st); }catch(e){ console.error(e); }
    return true;
  }catch(e){ CK7.m=null; console.error(e); return false; }
}
/* the Cessna's Cockpit tab with hotspots lit and a panel (see above). hl: hotspot ids ("a,b" or an array; anything else is dropped),
   panel: "classic" or "nxi" (else the cockpit's default). setAc redraws the open tab, so the cockpit is mounted once, with them. */
function c7Cockpit(hl,panel){
  CK7.hl=(Array.isArray(hl)?hl:String(hl||"").split(",")).map(s=>String(s).trim()).filter(s=>/^[a-z0-9_]{1,60}$/.test(s)).slice(0,12).join(",");
  CK7.panel=panel==="classic"||panel==="nxi"?panel:"";
  if(S.tab==="ckpt"){ if(S.ac!=="c172") setAc("c172"); else renderTab(); return; }
  if(S.ac!=="c172") setAc("c172");
  setTab("ckpt");
}
