/* ---------- Cessna 172: the one 3D cockpit inside the app (prefix ck3) ----------
   The contract with the page inside the frame is docs/cockpit-unify-contract.md. That page (site/v2/flight: explore, fly, checklist in one
   scene) runs in ONE <iframe>, made at the first visit to the cockpit and kept until the page is left: never moved in the DOM (a moved
   frame loads again), never reloaded, so the switches, the engine and the flight are where they were. Its host #ckLive stands on <body>,
   outside #tp that every tab redraws, and lies over the space between the app's bars.
   - Where the page comes from (ck3Src): a full Claude copy names it in BIRJIS_C172.flight; the viewer refuses a frame with a page address
     (its frame-src allows blob: and data:), so its text is fetched and shown as a blob, with BJ_EMBED set first. The one-file copy has the
     text inside it (BJ_FLIGHT, tools/pages/review_book.mjs) and takes a srcdoc frame. The website: meta birjis-cockpit (tools/mksite.py), a frame with ?embed=1.
     A copy without the page (dist/app, dist/review) has no 3D cockpit: ck3On() is false and the old one (186k, 186m) stays, as it does
     with C7_FLAT (000-visible.js).
   - Everything that opened the Cessna's cockpit or flight comes here: the Cockpit and Flight tabs (renderTab below), c7Cockpit (lessons,
     part cards, links), flyStart / flyStartSoft, the «القمرة» button of the navigation, the card on Home, the addresses (ck3Hash, ck3Query).
     ck3Open(route) takes a route of the contract: { view, start, mission, hl, panel, screen }.
   - The browser's back: opening adds one entry (#c172-…), leaving takes it back, back leaves to the tab before. Opened by a link of the
     section's own pages (a lesson), the page's entry is the cockpit's: back goes to the lesson (ck3Came).
   - The place asked for stays in CK3.route (its start, mission or list): the address, and a page inside that starts again, go by it.
   - Put away, the host keeps its size and is only not visible: the page inside is not resized to nothing and back.
   - While it shows, the app's own 3D view is paused and gives its drawing buffer back (GL.rest, 052); on leaving the frame is told to stop
     drawing and the app's view goes on. It is told so too behind the sign-in screen and under a part opened from the search (ck3Front). */
const CK3={el:null,fr:null,api:null,on:false,want:null,next:null,view:"explore",prev:"home",y:0,train:"",n:0,pushed:false,deep:1,popping:0,glWant:false,away:false,key:"",t:0,booted:false,route:null,tap:false,gate:false,ext:false,out:0};
const CK3_TXT={
  t:["قمرة سيسنا 172","Cessna 172 cockpit"],
  wait:["جارٍ تجهيز القمرة…","Getting the cockpit ready…"],
  first:["أول فتح يأخذ وقتاً أطول. بعده تبقى القمرة جاهزة وأنت تنتقل بين الأقسام.","The first opening takes longer. After it the cockpit stays ready while you move between the sections."],
  edu:["للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.","For educational use only, not for operation or maintenance."],
  slow:["ما زالت القمرة تُحمّل. انتظر قليلاً أو أعد المحاولة.","The cockpit is still loading. Wait a little or try again."],
  fail:["تعذّر فتح القمرة. تأكد من الاتصال ثم أعد المحاولة.","The cockpit could not be opened. Check your connection, then try again."],
  again:["أعد المحاولة","Try again"], back:["رجوع","Back"], solo:["افتحها بصفحة مستقلة","Open it as a page of its own"],
  nav:["القمرة","Cockpit"],
  hT:["قمرة سيسنا 172","Cessna 172 cockpit"],
  hP:["كل زر ومفتاح ومقبض فيها يعمل. تعرّف عليها وهي واقفة، ثم طِر بها من المقعد نفسه.","Every button, switch and knob in it works. Get to know it on the ground, then fly it from the same seat."],
  hA:["استكشف القمرة","Explore the cockpit"], hB:["طيّر","Fly"]};
ilExtra(Object.keys(CK3_TXT).map(k=>CK3_TXT[k]));
const ck3Meta=k=>{ const m=document.querySelector('meta[name="birjis-cockpit'+k+'"]'); return m&&m.content||""; };
const ck3Src=()=>{ const o=window.BIRJIS_C172; return o?o.flight||"":ck3Meta(""); };
const ck3Avail=()=>!!ck3Src();
const ck3On=()=>!C7_FLAT&&S.ac==="c172"&&ck3Avail();

/* ---- routes and addresses (contract, sections 2 and 3) ---- */
const CK3_ID=/^[a-z0-9_]{1,60}$/, CK3_V=["explore","fly","check"];
function ck3Route(r){   /* only what the contract names, only ids */
  r=r||{}; const o={}, id=v=>{ v=String(v==null?"":v).trim(); return CK3_ID.test(v)?v:""; };
  if(CK3_V.indexOf(r.view)>=0) o.view=r.view;
  ["start","mission"].forEach(k=>{ const v=id(r[k]); if(v) o[k]=v; });
  const hl=(Array.isArray(r.hl)?r.hl:String(r.hl||"").split(",")).map(id).filter(Boolean).slice(0,12); if(hl.length) o.hl=hl;
  if(r.panel==="classic") o.panel="classic";
  if(["scenarios","missions","logbook"].indexOf(r.screen)>=0) o.screen=r.screen;
  return o;
}
function ck3Hash(h){   /* "#c172-fly-final" → its route, or null; "#c172-cockpit?hl=a,b&panel=classic" as the lessons page of a Claude copy links it */
  const m=/^#c172-(cockpit|fly|mission|missions|scenarios|logbook)(?:-([a-z0-9_]{1,60}))?(\?.*)?$/.exec(String(h||"")); if(!m) return null; const k=m[1], id=m[2];
  if(m[3]){ if(k!=="cockpit"||id) return null; const q=new URLSearchParams(m[3]); return ck3Route({view:"explore",hl:q.get("hl"),panel:q.get("panel")}); }
  if(k==="fly") return id?{view:"fly",start:id}:{view:"fly"};
  if(k==="mission") return id?{view:"fly",mission:id}:null;
  return id?null:k==="cockpit"?{view:"explore"}:{screen:k};
}
const ck3Addr=r=>"#c172-"+(r.screen||(r.mission?"mission-"+r.mission:r.view==="fly"?"fly"+(r.start?"-"+r.start:""):"cockpit"));
function ck3Query(){   /* the website's /?ac=c172&tab=ckpt|fly with hl, panel, start, mission */
  try{ const q=new URLSearchParams(location.search), t=q.get("tab"); if(q.get("ac")!=="c172"||(t!=="ckpt"&&t!=="fly")) return null;
    return ck3Route({view:t==="fly"?"fly":"explore",hl:q.get("hl"),panel:q.get("panel"),start:q.get("start"),mission:q.get("mission")}); }catch(e){ return null; }
}
/* the flight page's own old addresses (flight.html#…), for a link that still has one */
function ck3Old(h){ const m=/^#(cockpit|missions|logbook|(?:fly|play|mission)-([a-z0-9_]{1,60}))$/.exec(String(h||"")); if(!m) return {view:"explore"};
  return m[1]==="cockpit"?{view:"explore"}:!m[2]?{screen:m[1]}:m[1].indexOf("fly-")===0?{view:"fly",start:m[2]}:{view:"fly",mission:m[2]}; }

/* ---- the way in ---- */
function ck3Open(route){
  const r=ck3Route(route);
  if(C7_FLAT||!ck3Avail()){ if(r.view==="fly"||r.screen){ if(S.ac!=="c172") setAc("c172"); setTab("fly"); } else c7Cockpit(r.hl,r.panel); return; }
  CK3.next=r; if(S.ac!=="c172") setAc("c172");
  if(!r.view&&!r.screen&&!r.mission&&!r.start) r.view=CK3.view;   /* the «القمرة» button: as it was left */
  setTab((r.view||(r.mission||r.start?"fly":CK3.view))==="fly"?"fly":"ckpt");
}
/* renderTab is the one gate every way to a tab goes through (setTab, setAc, a language change): the Cessna's two tabs show the frame, any
   other tab puts it away. Declared in 188, wrapped here before anything calls it */
(function(){
  const st=setTab, rt=renderTab, ck=c7Cockpit, fs=flyStart, fss=flyStartSoft, pOn=uiPeekOn, pOff=uiPeekOff;
  setTab=function(){ if(!CK3.on) CK3.y=window.scrollY||0; CK3.tap=true; try{ return st.apply(this,arguments); }finally{ CK3.tap=false; } };   /* y: where the reader was, back returns there */
  renderTab=function(){
    if((S.tab==="ckpt"||S.tab==="fly")&&ck3On()){
      labStop(); lrnStop(); ckStop(); camStop(); uiHomeStop(); if(typeof nbLeave==="function") nbLeave();
      $tp.innerHTML=""; ck3Show(); return; }
    CK3.next=null; CK3.prev=S.tab; if(TAB_GROUP[S.tab]==="train") CK3.train=S.tab;
    if(CK3.on) ck3Hide();
    return rt.apply(this,arguments);
  };
  c7Cockpit=function(hl,panel){ if(C7_FLAT||!ck3Avail()) return ck.apply(this,arguments); ck3Open({view:"explore",hl,panel}); };
  /* a Cessna flight asked for anywhere (the setup's start button, a repeat, Meyslon): its four scenarios (C7F_SCN) in the 3D cockpit */
  const to=()=>({takeoff:{view:"fly",start:"lineup"},approach:{view:"fly",start:"final"},cruise:{view:"fly",start:"cruise"},engineout:{view:"fly",mission:"m6_efato"}})[FLY.opts.scn]||{view:"fly"};
  const mine=()=>!C7_FLAT&&ck3Avail()&&c7Key(FLY.opts.ac);
  flyStart=function(){ if(mine()) return ck3Open(to()); return fs.apply(this,arguments); };
  flyStartSoft=function(){ if(mine()) return ck3Open(to()); return fss.apply(this,arguments); };
  /* the header's search can open a part over any section (148 uiPeekOn): the app's 3D view is on top meanwhile, and the cockpit waits */
  uiPeekOn=function(){ ck3Away(true); return pOn.apply(this,arguments); };
  uiPeekOff=function(){ const r=pOff.apply(this,arguments); ck3Away(false); return r; };
})();

/* ---- the frame ---- */
const ck3Call=(k,a)=>{ const f=CK3.api&&CK3.api[k]; if(typeof f==="function") try{ f(a); }catch(e){ console.error(e); } };
const ck3Gate=()=>{ try{ return !!document.getElementById("acGate")||acGateNeeded(); }catch(e){ return false; } };   /* the sign-in screen is over the app */
function ck3Sign(k,btns){   /* what stands in the host while the page inside is not there; k "": nothing */
  let s=CK3.el.querySelector(".ck3Sign"); if(!k){ if(s) s.remove(); return; }
  if(!s){ s=document.createElement("div"); s.className="ck3Sign"; CK3.el.appendChild(s); }
  s.innerHTML=`<p role="${k==="fail"?"alert":"status"}"><b>${CK3_TXT[k][0]}</b>${k==="wait"?`<span>${CK3_TXT.first[0]}</span><span>${CK3_TXT.edu[0]}</span>`:""}</p>${k==="wait"?'<i class="glPosterBar" aria-hidden="true"></i>':""}${btns?`<div class="ck3Btns"><button type="button" class="btn pri" data-ck3do="again">${CK3_TXT.again[0]}</button>${
    window.BJ_FLIGHT?"":`<a class="btn ghost" href="${esc(ck3Src())}?solo=1">${CK3_TXT.solo[0]}</a>`}<button type="button" class="btn ghost" data-ck3do="back">${CK3_TXT.back[0]}</button></div>`:""}`;
}
/* opened from the disk, or in a viewer whose page has no origin, the app cannot reach into the frame: the same calls then go as messages, and
   these lines, first in the blob, hand them to the page's own __ck */
const CK3_FAR='addEventListener("message",function(e){var d=e.data;if(e.source===parent&&d&&d.bj==="ck"&&d.call&&window.__ck)window.__ck[d.call](d.arg)});';
const ck3Far=f=>["show","hide","theme","lang"].reduce((o,k)=>{ o[k]=a=>f.contentWindow.postMessage({bj:"ck",call:k,arg:a},"*"); return o; },{});
function ck3Load(){
  if(CK3.fr||CK3.t||ck3Gate()) return;   /* behind the sign-in screen nothing heavy loads: the "acct" event comes back here */
  ck3Sign("wait"); const run=CK3.t=Date.now(), src=ck3Src(), live=()=>CK3.t===run;
  CK3.key=ck3Lock();
  setTimeout(()=>{ if(live()&&!CK3.api) ck3Sign("slow",true); },45000);
  const put=(url,html)=>{ const f=CK3.fr=document.createElement("iframe"); f.title=CK3_TXT.t[0]; f.allow="autoplay; gamepad; fullscreen; screen-wake-lock"; if(html) f.srcdoc=html; else f.src=url;
    /* another page came in its place (the site's «no connection» page): say it now, not after the wait */
    f.addEventListener("load",()=>{ if(CK3.fr!==f) return; let d=null; try{ d=f.contentDocument; }catch(e){} if(d&&!d.getElementById("flight")){ ck3Drop(); ck3Sign("fail",true); } });
    CK3.el.insertBefore(f,CK3.el.firstChild); };
  if(!window.BIRJIS_C172){ put(src+"?embed=1"); return; }
  (window.BJ_FLIGHT?Promise.resolve().then(window.BJ_FLIGHT):fetch(src).then(r=>{ if(!r.ok) throw new Error("HTTP "+r.status); return r.text(); })).then(t=>{
    if(!live()) return; const at=t.indexOf("<head>")+6; if(at<6||t.indexOf('id="flight"')<0) throw new Error("not the cockpit page");
    /* the tag's name in two halves: the build finds this script by the page's last script tag (tools/pages/legacy_split.mjs) */
    const html=t.slice(0,at)+"<scr"+"ipt>window.BJ_EMBED=1;"+CK3_FAR+"</scr"+"ipt>"+t.slice(at);
    /* one file opened from the disk: a blob there has no storage (the logbook would be lost), a srcdoc frame has the file's own */
    if(window.BJ_FLIGHT) put("",html); else put(URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"})));
  }).catch(e=>{ if(!live()) return; console.warn("cockpit:",e&&e.message); CK3.t=0; ck3Sign("fail",true); });
}
/* what the account opens in the cockpit, once the server has said it ("" before: the page inside asks by itself) */
const ck3Lock=()=>{ try{ return ACCT.on&&!ACCT.off&&!ACCT.loaded?"":String(acLocked("cockpit","check")); }catch(e){ return ""; } };
/* the frame goes and the next opening loads it again: a retry, or an account whose lock changed (the page inside asked with the old one) */
function ck3Drop(){ if(CK3.fr){ try{ if(/^blob:/.test(CK3.fr.src)) URL.revokeObjectURL(CK3.fr.src); }catch(e){} CK3.fr.remove(); } CK3.fr=CK3.api=null; CK3.t=0; }
function ck3Host(){
  if(CK3.el) return; const el=CK3.el=document.createElement("div"); el.id="ckLive"; el.setAttribute("role","region"); el.setAttribute("aria-label",CK3_TXT.t[0]);
  if(!document.querySelector("#acGate")) document.body.appendChild(el); else document.body.insertBefore(el,document.getElementById("acGate"));
  el.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-ck3do]"); if(!b) return; if(b.dataset.ck3do==="back") ck3Exit(); else { ck3Drop(); ck3Load(); } });
  addEventListener("resize",ck3Place); addEventListener("orientationchange",()=>setTimeout(ck3Place,120));
  if(typeof ResizeObserver==="function"){ const o=new ResizeObserver(ck3Place); document.querySelectorAll(".top,#tabs,#uiNav").forEach(x=>o.observe(x)); }
}
/* between the app's bars: under the header and the tabs row, over the bottom bar or beside the side rail. A short window (a phone on its
   side) gives it the whole screen: the bars are hidden (app.html, max-height:480px) and the way out is in the cockpit's own bar */
function ck3Place(){
  if(!CK3.on) return; const el=CK3.el, full=innerHeight<=480, box=q=>{ const x=document.querySelector(q), r=x&&!x.hidden&&x.getBoundingClientRect(); return r&&r.height?r:null; };
  el.classList.toggle("full",full); if(full){ el.style.inset=""; return; }
  const top=box("#tabs")||box(".top"), nav=box("#uiNav"), wide=matchMedia("(min-width:1000px)").matches, W=document.documentElement.clientWidth, g=wide?12:0;
  const badge=wide&&parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nl-badge-h"))||0, right=nav&&nav.left>W/2;
  el.style.inset=`${Math.round((top?top.bottom:0)+(wide?12:8))}px ${wide&&nav&&right?Math.round(W-nav.left+g):g}px ${wide?g+badge:nav?Math.round(nav.height):0}px ${wide&&nav&&!right?Math.round(nav.right+g):g}px`;
}
/* the page inside draws only while it is in front: not behind the sign-in screen, nor under a part the header's search opened. What was
   asked of it meanwhile waits in CK3.want */
const ck3Front=()=>CK3.on&&!CK3.away&&!ck3Gate();
function ck3Wake(){ if(!CK3.api||!ck3Front()) return; const w=CK3.want||{}; CK3.want=null; ck3Call("show",w); }
function ck3Show(){
  /* the same tab drawn again (renderTab after a language change), nobody asked for a place: the one inside and its address stay */
  if(CK3.on&&!CK3.next&&!CK3.tap&&(S.tab==="fly")===(CK3.view==="fly")){ ck3NavMark(); ck3Place(); ck3Load(); return; }
  const r=CK3.next||{view:S.tab==="fly"?"fly":"explore"}, first=!CK3.on; CK3.next=null; CK3.route=r; if(r.view) CK3.view=r.view; else if(r.mission||r.start) CK3.view="fly";
  ck3Host();
  if(first){ CK3.on=true; CK3.n++; CK3.from=document.activeElement; document.documentElement.classList.add("ckOn"); try{ window.scrollTo(0,0); }catch(e){} CK3.el.classList.add("on"); ck3Gl(); }
  ck3NavMark(); ck3Place(); ck3Push(r);
  if(CK3.api&&ck3Front()) ck3Call("show",r); else CK3.want=Object.assign(CK3.want||{},r);
  ck3Load(); if(CK3.api) ck3Focus();
}
function ck3Hide(){
  const had=document.activeElement===CK3.fr||CK3.el.contains(document.activeElement);
  /* where the page inside really is: a place that needs a code was only asked for, and «القمرة» must not put the lock up again */
  if(!CK3.want) try{ const v=CK3.api.state().view; if(CK3_V.indexOf(v)>=0) CK3.view=v; }catch(e){}
  CK3.on=CK3.away=false; CK3.want=null; ck3Call("hide"); document.documentElement.classList.remove("ckOn"); CK3.el.classList.remove("on"); ck3Gl();
  const n=document.getElementById("g-ck"); if(n){ n.setAttribute("aria-pressed","false"); n.removeAttribute("aria-current"); }
  if(had){ const f=CK3.from&&CK3.from.isConnected&&CK3.from.getClientRects().length?CK3.from:document.querySelector('.tsub [aria-selected="true"]:not([hidden]),.tgs [aria-current]'); try{ f&&f.focus({preventScroll:true}); }catch(e){} }
  ck3Pop();
}
/* something of the app's own is over the whole screen (the 3D view over a section): the cockpit stops drawing until it goes */
function ck3Away(on){ if(CK3.away===on||(on&&!CK3.on)) return; CK3.away=on; if(on) ck3Call("hide"); else ck3Wake(); ck3Gl(); }
/* the app's own renderer: paused while the cockpit is on screen, whoever else pauses it or lets it go (the welcome layer, the sign-in
   screen and the one-file copy call GL.setPaused too: their last word is kept for later) */
function ck3Gl(){ try{ const p=CK3.on&&!CK3.away; CK3.glSet(p||CK3.glWant); if(p) GL.rest(); else if(!$view.clientWidth) GL.hide(); }catch(e){} }   /* hide: the section the reader goes to has no 3D view */
(function(){ if(typeof GL==="undefined"||!GL||!GL.setPaused) return; const o=GL.setPaused; CK3.glSet=o; GL.setPaused=v=>{ CK3.glWant=!!v; o(CK3.glWant||(CK3.on&&!CK3.away)); }; })();
/* the keyboard goes into the cockpit when it opens, unless a dialog is open or the reader is walking the tabs with the arrow keys; before the
   first touch of the page (opened by a link) the browser refuses it inside a frame, with an error in the console: left alone then */
function ck3Focus(){ const a=document.activeElement, u=navigator.userActivation; if((u&&!u.hasBeenActive)||!CK3.on||!CK3.fr||document.querySelector("#acGate,.bwW,dialog[open]")) return;
  try{ if(a&&a.closest&&a.closest(".tsub")&&a.matches(":focus-visible")) return; CK3.fr.focus({preventScroll:true}); }catch(e){} }

/* ---- the navigation: its own «القمرة» button; «تدريب» opens the group's other sections ---- */
function ck3NavMark(){ document.querySelectorAll(".tgs .tg").forEach(b=>{ const on=b.id==="g-ck"; b.setAttribute("aria-pressed",on); if(on) b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current"); }); }
(function(){
  if(C7_FLAT||!ck3Avail()) return; const g=document.querySelector("#uiNav .tgs"), tr=document.getElementById("g-train"); if(!g) return;
  g.classList.add("ck6"); g.insertAdjacentHTML("beforeend",`<button type="button" class="tg" id="g-ck" aria-pressed="false"><span class="uiNi"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h5M15.5 12h5M12 15.5v5"/><circle cx="12" cy="12" r="3.5"/></svg></span><span class="uiNl">${CK3_TXT.nav[0]}</span></button>`);
  /* before the listener 188 gives every .tg: these two answer by themselves */
  g.lastElementChild.addEventListener("click",e=>{ e.stopImmediatePropagation(); if(CK3.on) ck3Focus(); else ck3Open({}); });
  if(tr) tr.addEventListener("click",e=>{ const t=CK3.train||"amm"; if(!ck3On()||S.tab===t||(TAB_GROUP[S.tab]==="train"&&!CK3.on)) return; e.stopImmediatePropagation(); setTab(t); });
})();

/* ---- the browser's history: one entry while the cockpit shows. Addresses typed or followed while it is open add entries of their own (the
   browser does): each entry's state says how deep it is (deep), so leaving goes under all of them. ext: the first of them is the page's own, the entry
   before it is the lesson the student came from; then back and «رجوع» go there, and another tab keeps this page, its address bare again ---- */
const ck3Bare=()=>{ try{ history.replaceState(null,"",location.pathname+location.search); }catch(e){} };
/* a link of the section's own pages opened this page: only then is the page before really that one. Not: a shared address, a link opened in a
   browser tab of its own, the two old cockpit pages (they put this page in their own entry's place, cockpit_head.mjs) */
const ck3Came=()=>{ try{ const r=new URL(document.referrer); return history.length>1&&r.origin===location.origin&&(window.BIRJIS_C172?/\/(?:lessons|c172)\.html$/:/^\/c172\/(?!(?:flight|cockpit)\/)/).test(r.pathname); }catch(e){ return false; } };
function ck3Push(r){
  const url=location.pathname+location.search+ck3Addr(r.view||r.screen||r.mission||r.start?r:{view:CK3.view});
  if(CK3.popping) return;   /* the entry of the last visit is still being taken back: popstate comes here again */
  try{ const st=history.state, mine=CK3.pushed||(st&&(st.ck3||st.bj)); if(!mine){ CK3.deep=1; CK3.ext=false; } const s=CK3.ext?{ck3:CK3.deep,ext:1}:{ck3:CK3.deep};
    try{ history[mine?"replaceState":"pushState"](s,"",url); }catch(e){ if(!mine) history.pushState(s,""); } CK3.pushed=true; }catch(e){}
}
function ck3Pop(){ if(!CK3.pushed) return; CK3.pushed=false; const k=CK3.deep-(CK3.ext?1:0); if(!k){ CK3.ext=false; ck3Bare(); return; }
  const t=CK3.popping=Date.now(); try{ history.go(-k); }catch(e){ CK3.popping=0; }
  setTimeout(()=>{ if(CK3.popping===t){ CK3.popping=0; if(CK3.on) ck3Push(CK3.route); } },700); }
function ck3Leave(){ const y=CK3.y; if(CK3.ext){ CK3.ext=false; ck3Bare(); } CK3.pushed=false; setTab(CK3.prev||"home"); if(y) requestAnimationFrame(()=>{ try{ window.scrollTo(0,y); }catch(e){} }); }
/* the way out in the cockpit's own bar. The lesson's page takes its time to come: Home only if it never does */
function ck3Exit(){ if(CK3.pushed&&!CK3.popping) try{ const k=CK3.n; history.go(-CK3.deep); clearTimeout(CK3.out); CK3.out=setTimeout(()=>{ if(CK3.on&&CK3.n===k) ck3Leave(); },CK3.ext?3000:400); return; }catch(e){} ck3Leave(); }
addEventListener("pagehide",()=>clearTimeout(CK3.out));
addEventListener("popstate",()=>{
  if(document.getElementById("bjOver")) return;   /* a page of the one-file copy is over the app: the entry is its own */
  const r=ck3Hash(location.hash), st=history.state, d=st&&st.ck3;
  if(CK3.popping){ CK3.popping=0; if(CK3.ext){ CK3.deep=1; if(!CK3.on){ CK3.ext=false; ck3Bare(); } } if(CK3.on) ck3Push(CK3.route); return; }
  if(r&&!C7_FLAT&&ck3Avail()){ CK3.ext=d?!!st.ext:CK3.on&&CK3.ext; CK3.deep=d||(CK3.on?CK3.deep+1:1); CK3.pushed=true; ck3Open(r); }   /* forward, one address back, or an address typed by hand */
  else if(!r&&CK3.on) ck3Leave();
});
/* without the 3D cockpit (the flag, a copy that has no page for it) the same addresses, typed in the open app, open the old ones */
addEventListener("hashchange",()=>{ const r=(C7_FLAT||!ck3Avail())&&ck3Hash(location.hash); if(r) ck3Open(r); });

/* ---- what the frame says ---- */
function ck3Go(to){   /* a link inside the cockpit to another page of the site */
  to=String(to==null?"":to); const h=to.indexOf("#"), hash=h<0?"":to.slice(h), [path,qs]=(h<0?to:to.slice(0,h)).split("?"), r=ck3Hash(hash);
  if(/^(\/|\/?index\.html)?$/.test(path)){ if(r) ck3Open(r); else setTab("home"); return; }
  if(/^(flight\.html|\/c172\/flight\/)$/.test(path)){ ck3Open(ck3Old(hash)); return; }
  if(path==="/account/"&&hash==="#code"&&typeof acCodeOpen==="function"&&ACCT.on){ acCodeOpen(); return; }   /* the code box is in the app already */
  { const W=window.BIRJIS_C172, m=/^\/c172\/(?:(lessons)\/(?:[a-z]+\/([ep]\d+)\/)?)?$/.exec(path);   /* a website address in a Claude copy: its own page, or Home */
    if(W&&path[0]==="/"){ if(!m){ setTab("home"); return; } to=m[1]?W.lessons+(m[2]?"#"+m[2].toUpperCase():""):W.hub+(qs?"#"+qs:hash); } }
  const a=document.createElement("a"); a.href=to; if(!/^(https?|file|blob):$/.test(a.protocol)) return;
  document.body.appendChild(a); a.click(); a.remove();   /* a click, not location: the one-file copy opens its own pages on it */
}
addEventListener("message",e=>{
  const f=CK3.fr, d=e.data; if(!f||e.source!==f.contentWindow||!d||d.bj!=="ck") return;
  if(d.ev==="ready"){ try{ CK3.api=f.contentWindow.__ck||null; }catch(x){ CK3.api=ck3Far(f); } if(!CK3.api){ ck3Sign("fail",true); return; }
    ck3Sign(""); ck3Call("theme",uiThemeNow()); ck3Call("lang",IL.lang==="en"?"en":"ar");
    if(ck3Front()){ const w=CK3.want; CK3.want=null; ck3Call("show",w||{view:CK3.view}); ck3Focus(); } else ck3Call("hide"); }
  else if(d.ev==="view"&&CK3.on&&CK3_V.indexOf(d.view)>=0){   /* the switch inside, or the lock card closed: the app marks its tab, nothing is drawn again */
    const same=CK3.view===d.view&&!(CK3.route&&CK3.route.screen); CK3.view=d.view; const t=d.view==="fly"?"fly":"ckpt"; if(S.tab!==t){ S.tab=t; (S.gtab=S.gtab||{}).train=t; $tp.setAttribute("aria-labelledby",TAB_ID[t]);
      document.querySelectorAll(".tsub [data-tab]").forEach(b=>{ const on=b.dataset.tab===t; b.setAttribute("aria-selected",on); b.tabIndex=on?0:-1; }); }
    if(!same) ck3Push(CK3.route={view:d.view}); }   /* same: the page inside answers a route of ours, whose address says more (#c172-fly-final); a list's address goes with its lock */
  else if(d.ev==="exit"&&CK3.on) ck3Exit();
  else if(d.ev==="go"&&CK3.on) ck3Go(d.to);
  /* "lost" (no WebGL): the page inside says it on its own screen */
});
new MutationObserver(()=>ck3Call("theme",uiThemeNow())).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
document.addEventListener("il-lang",()=>{ ck3Call("lang",IL.lang==="en"?"en":"ar"); ck3Place(); });
/* a code entered, signed in or out: the page inside stops behind the sign-in screen, and starts again where it was asked to be when what is
   open to the student changed */
document.addEventListener("acct",()=>setTimeout(()=>{ const k=ck3Lock(), was=CK3.key, g=ck3Gate(); if(g!==CK3.gate){ CK3.gate=g; if(g&&CK3.on) ck3Call("hide"); else ck3Wake(); }
  if(CK3.on) ck3Load(); if(!CK3.fr||!k||k===was) return; CK3.key=k; if(!was) return; ck3Drop(); if(CK3.on){ CK3.want=Object.assign({view:CK3.view},CK3.route); ck3Load(); } },0));

/* ---- the card on Home: a picture and the two ways in ---- */
function ck3CardHTML(){ const pic=window.BIRJIS_C172?BIRJIS_C172.pic:ck3Meta("-pic");
  return `<section class="uiSec ck3Home" aria-label="${CK3_TXT.hT[0]}"><article class="uiDay ck3Card">${pic?`<div class="uiDi"><img src="${esc(pic)}" alt="" width="640" height="320" decoding="async"></div>`:""}<div class="ck3T"><h3>${CK3_TXT.hT[0]}</h3><p>${CK3_TXT.hP[0]}</p><div class="ck3Btns"><button type="button" class="btn pri" data-ck3="explore">${CK3_TXT.hA[0]}</button><button type="button" class="btn" data-ck3="fly">${CK3_TXT.hB[0]}</button></div></div></article></section>`; }
(function(){ const o=uiHomeMount;
  uiHomeMount=function(root){ o(root); if(C7_FLAT||!ck3Avail()) return; try{ const h=root.querySelectorAll(".uiHome>.uiSec")[0]; if(!h||root.querySelector(".ck3Home")) return; h.insertAdjacentHTML("afterend",ck3CardHTML());
    root.querySelector(".ck3Home").addEventListener("click",e=>{ const b=e.target.closest("[data-ck3]"); if(b) ck3Open({view:b.dataset.ck3}); }); }catch(e){ console.error(e); } };
})();

/* ---- an address that asks for the cockpit: opened as soon as the page's scripts have run (the other deep links wait, 186e) ---- */
function ck3Boot(early){
  if(CK3.booted) return true; const h=ck3Hash(location.hash);
  if(C7_FLAT||!ck3Avail()){ if(!h||early) return false; CK3.booted=true; ck3Open(h); return true; }   /* the old cockpit and flight, once the app's first screen is there (186e, which has the query's links too) */
  const r=h||ck3Query(); if(!r) return false; CK3.booted=true;
  /* a reload keeps its own entry, and so does a page that a lesson's link opened; any other visit first becomes the app itself, so back leaves to Home and not out of the site */
  try{ const st=history.state; if(h&&st&&st.ck3){ CK3.pushed=true; CK3.deep=st.ck3; CK3.ext=!!st.ext; } else if(ck3Came()){ CK3.pushed=CK3.ext=true; CK3.deep=1; } else if(h) ck3Bare(); }catch(e){}
  ck3Open(r); return true;
}
document.addEventListener("DOMContentLoaded",()=>{ try{ ck3Boot(true); }catch(e){ console.error(e); } });
