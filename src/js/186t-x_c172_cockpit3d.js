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
   - One way in (docs/cockpit-restore-contract.md): the navigation has «القمرة» and nothing else of the Cessna's cockpit. The app's own two tabs
     stay in the page and setTab("ckpt"|"fly") works, but they leave the row (ck3Row, 188) and the row itself is not shown over the cockpit,
     whose five tabs are inside (html.ckOne, app.html). With the airliners back, the flag, or no cockpit page, they are in the row as before.
   - Play: while a flight is flown the cockpit has the whole screen (ck3Play). The app's bars go by a class, always; the browser's own full
     screen, the sideways lock and the lit screen are asked on top of it, each may be refused and nothing depends on them.
   - The browser's back: opening adds one entry (#c172-…), leaving takes it back, back leaves to the tab before. Opened by a link of the
     section's own pages (a lesson), the page's entry is the cockpit's: back goes to the lesson (ck3Came). Play has one entry of its own over
     it: back ends the flight and shows the tab it was started from, the next back leaves the cockpit.
   - The place asked for stays in CK3.route (its start, mission or list): the address, and a page inside that starts again, go by it.
   - Put away, the host keeps its size and is only not visible: the page inside is not resized to nothing and back.
   - While it shows, the app's own 3D view is paused and gives its drawing buffer back (GL.rest, 052); on leaving the frame is told to stop
     drawing and the app's view goes on. It is told so too behind the sign-in screen and under a part opened from the search (ck3Front). */
const CK3={el:null,fr:null,api:null,on:false,want:null,next:null,view:"explore",prev:"home",y:0,train:"",n:0,pushed:false,deep:1,popping:0,glWant:false,away:false,key:"",t:0,booted:false,route:null,tap:false,gate:false,ext:false,out:0,
  tab:"cockpit",tm:"",            /* the tab inside, as the page inside last said it, and the mission whose briefing is open there */
  play:false,pent:false,back:0,then:null,   /* a flight is flown; its own history entry is the one we stand on; that entry is being taken back (since when), and what waits for it */
  fsP:false,fsT:0,lock:false,wl:null,edge:"",probe:null};
const CK3_TXT={
  t:["قمرة سيسنا 172","Cessna 172 cockpit"],
  wait:["جارٍ تجهيز القمرة…","Getting the cockpit ready…"],
  first:["أول فتح يأخذ وقتاً أطول. بعده تبقى القمرة جاهزة وأنت تنتقل بين الأقسام.","The first opening takes longer. After it the cockpit stays ready while you move between the sections."],
  edu:["للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.","For educational use only, not for operation or maintenance."],
  slow:["ما زالت القمرة تُحمّل. انتظر قليلاً أو أعد المحاولة.","The cockpit is still loading. Wait a little or try again."],
  fail:["تعذّر فتح القمرة. تأكد من الاتصال ثم أعد المحاولة.","The cockpit could not be opened. Check your connection, then try again."],
  again:["أعد المحاولة","Try again"], back:["رجوع","Back"], old:["ارجع للقمرة ثلاثية الأبعاد","Back to the 3D cockpit"], solo:["افتحها بصفحة مستقلة","Open it as a page of its own"],
  nav:["القمرة","Cockpit"],
  hT:["قمرة سيسنا 172","Cessna 172 cockpit"],
  hP:["كل زر ومفتاح ومقبض فيها يعمل. تعرّف عليها وهي واقفة، ثم طِر بها من المقعد نفسه: مهمات بدرجات، ورحلة كاملة، وطيران حر.","Every button, switch and knob in it works. Get to know it on the ground, then fly it from the same seat: graded missions, a full flight and free flight."],
  hA:["ادخل القمرة","Enter the cockpit"],
  tile:["استكشاف ومهمات وطيران","Explore, missions and flying"]};
ilExtra(Object.keys(CK3_TXT).map(k=>CK3_TXT[k]));
const ck3Meta=k=>{ const m=document.querySelector('meta[name="birjis-cockpit'+k+'"]'); return m&&m.content||""; };
const ck3Src=()=>{ const o=window.BIRJIS_C172; return o?o.flight||"":ck3Meta(""); };
/* the drawn cockpit (186k) or the simple flight (186m) of before in the 3D cockpit's place, opened from inside it: "device" for the whole visit, a
   device that cannot draw the 3D (the button on the page inside's own error screen); "asked" until the student leaves it (the round dials, the
   simple flight's airports and weather) */
let ck3Flat="";
const ck3Avail=()=>!ck3Flat&&!!ck3Src();
const ck3On=()=>!C7_FLAT&&S.ac==="c172"&&ck3Avail();
/* the 3D cockpit is the site's one cockpit: then «القمرة» is its one door, and the two tabs are not in the row (188 asks ck3Row) */
const CK3_ONE=!C7_FLAT&&!JETS&&ck3Avail();
const ck3Row=t=>!CK3_ONE||(t!=="ckpt"&&t!=="fly");
if(CK3_ONE) document.documentElement.classList.add("ckOne");

/* ---- routes and addresses (restore contract, section 2) ---- */
const CK3_ID=/^[a-z0-9_]{1,60}$/, CK3_V=["explore","fly","check"], CK3_T=["cockpit","missions","full","free","logbook"];
function ck3Route(r){   /* only what the contract names, only ids */
  r=r||{}; const o={}, id=v=>{ v=String(v==null?"":v).trim(); return CK3_ID.test(v)?v:""; };
  if(CK3_V.indexOf(r.view)>=0) o.view=r.view;
  ["start","mission"].forEach(k=>{ const v=id(r[k]); if(v) o[k]=v; });
  const hl=(Array.isArray(r.hl)?r.hl:String(r.hl||"").split(",")).map(id).filter(Boolean).slice(0,12); if(hl.length) o.hl=hl;
  if(r.panel==="classic") o.panel="classic";
  const s=r.screen==="scenarios"?"free":r.screen==="brief"&&!o.mission?"missions":r.screen;   /* «السيناريوهات» is the free flight's tab now */
  if(s==="brief"||CK3_T.indexOf(s)>0) o.screen=s;
  return o;
}
function ck3Hash(h){   /* "#c172-fly-final" → its route, or null; "#c172-cockpit?hl=a,b&panel=classic" as the lessons page of a Claude copy links it */
  const m=/^#c172-(cockpit|fly|play|mission|missions|full|free|scenarios|logbook)(?:-([a-z0-9_]{1,60}))?(\?.*)?$/.exec(String(h||"")); if(!m) return null; const k=m[1], id=m[2];
  if(m[3]){ if(k!=="cockpit"||id) return null; const q=new URLSearchParams(m[3]); return ck3Route({view:"explore",hl:q.get("hl"),panel:q.get("panel")}); }
  if(k==="fly") return id?{view:"fly",start:id}:{view:"fly"};
  if(k==="play") return id?{view:"fly",mission:id}:null;            /* the mission starts */
  if(k==="mission") return id?{screen:"brief",mission:id}:null;    /* its briefing */
  return id?null:k==="cockpit"?{view:"explore"}:ck3Route({screen:k});
}
const ck3Addr=r=>"#c172-"+(r.screen==="brief"?"mission-"+r.mission:r.screen||(r.mission?"play-"+r.mission:r.view==="fly"?"fly"+(r.start?"-"+r.start:""):"cockpit"));
function ck3Query(){   /* the website's /?ac=c172&tab=ckpt|fly with hl, panel, start, mission */
  try{ const q=new URLSearchParams(location.search), t=q.get("tab"); if(q.get("ac")!=="c172"||(t!=="ckpt"&&t!=="fly")) return null;
    return ck3Route({view:t==="fly"?"fly":"explore",hl:q.get("hl"),panel:q.get("panel"),start:q.get("start"),mission:q.get("mission")}); }catch(e){ return null; }
}
/* the flight page's own old addresses (flight.html#…), for a link that still has one */
const ck3Old=h=>/^#(?:cockpit|missions|full|free|logbook|(?:fly|play|mission)-[a-z0-9_]{1,60})$/.test(String(h||""))&&ck3Hash("#c172-"+h.slice(1))||{view:"explore"};
/* the route of the tab the page inside is on; and of where the student is: that tab, or the flight */
const ck3TabR=()=>CK3.tab==="cockpit"?{view:CK3.view==="check"?"check":"explore"}:CK3.tab==="missions"&&CK3.tm?{screen:"brief",mission:CK3.tm}:{screen:CK3.tab};
const ck3Here=()=>CK3.view==="fly"?{view:"fly"}:ck3TabR();

/* ---- the way in ---- */
function ck3Open(route){
  const r=ck3Route(route); if(ck3Flat==="asked") ck3Flat="";
  if(C7_FLAT||!ck3Avail()){ if(r.view==="fly"||r.screen){ if(S.ac!=="c172") setAc("c172"); setTab("fly"); } else c7Cockpit(r.hl,r.panel); return; }
  CK3.next=r; if(S.ac!=="c172") setAc("c172");
  if(!r.view&&!r.screen){ if(r.mission||r.start) r.view="fly"; else Object.assign(r,ck3Here()); }   /* the «القمرة» button: as it was left */
  setTab(r.view==="fly"?"fly":"ckpt");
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
    const old=S.tab==="ckpt"||S.tab==="fly"; if(!old&&ck3Flat==="asked") ck3Flat="";
    CK3.next=null; if(!old||!ck3Flat){ CK3.prev=S.tab; if(TAB_GROUP[S.tab]==="train") CK3.train=S.tab; }
    if(CK3.on) ck3Hide();
    const res=rt.apply(this,arguments); if(old&&ck3Flat) ck3OldBar(); return res;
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
const ck3State=()=>{ try{ return CK3.api&&CK3.api.state?CK3.api.state()||null:null; }catch(e){ return null; } };   /* null: not there yet, or out of reach (CK3_FAR) */
const ck3Gate=()=>{ try{ return !!document.getElementById("acGate")||acGateNeeded(); }catch(e){ return false; } };   /* the sign-in screen is over the app */
function ck3Sign(k,btns){   /* what stands in the host while the page inside is not there; k "": nothing */
  let s=CK3.el.querySelector(".ck3Sign"); if(!k){ if(s) s.remove(); return; }
  if(!s){ s=document.createElement("div"); s.className="ck3Sign"; CK3.el.appendChild(s); }
  s.innerHTML=`<p role="${k==="fail"?"alert":"status"}"><b>${CK3_TXT[k][0]}</b>${k==="wait"?`<span>${CK3_TXT.first[0]}</span><span>${CK3_TXT.edu[0]}</span>`:""}</p>${k==="wait"?'<i class="glPosterBar" aria-hidden="true"></i>':""}${btns?`<div class="ck3Btns"><button type="button" class="btn pri" data-ck3do="again">${CK3_TXT.again[0]}</button>${
    window.BJ_FLIGHT?"":`<a class="btn ghost" href="${esc(ck3Src())}?solo=1">${CK3_TXT.solo[0]}</a>`}<button type="button" class="btn ghost" data-ck3do="back">${CK3_TXT.back[0]}</button></div>`:""}`;
}
/* opened from the disk, or in a viewer whose page has no origin, the app cannot reach into the frame: the same calls then go as messages, and
   these lines, first in the blob, hand them to the page's own __ck */
const CK3_FAR='addEventListener("message",function(e){var d=e.data,k=window.__ck;if(e.source===parent&&d&&d.bj==="ck"&&k&&typeof k[d.call]==="function")k[d.call](d.arg)});';
const ck3Far=f=>["show","hide","theme","lang","safe","full"].reduce((o,k)=>{ o[k]=a=>f.contentWindow.postMessage({bj:"ck",call:k,arg:a},"*"); return o; },{});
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
  ["fullscreenchange","webkitfullscreenchange"].forEach(k=>document.addEventListener(k,ck3FsTold)); document.addEventListener("visibilitychange",ck3Awake);
  if(typeof ResizeObserver==="function"){ const o=new ResizeObserver(ck3Place); document.querySelectorAll(".top,#tabs,#uiNav").forEach(x=>o.observe(x)); }
}
/* between the app's bars: under the header, over the bottom bar or beside the side rail. A short window (a phone on its side) gives it the
   whole screen: the bars are hidden (app.html, max-height:480px) and the way out is in the cockpit's own bar. So does play, in a window of
   any size, from edge to edge (html.ckPlay, #ckLive.play) */
function ck3Place(){
  if(!CK3.on) return; const el=CK3.el, full=!CK3.play&&innerHeight<=480, box=q=>{ const x=document.querySelector(q), r=x&&!x.hidden&&x.getBoundingClientRect(); return r&&r.height?r:null; };
  el.classList.toggle("play",CK3.play); el.classList.toggle("full",full); if(full||CK3.play){ el.style.inset=""; ck3Safe(); return; }
  const top=box("#tabs")||box(".top"), nav=box("#uiNav"), wide=matchMedia("(min-width:1000px)").matches, W=document.documentElement.clientWidth, g=wide?12:0;
  const badge=wide&&parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nl-badge-h"))||0, right=nav&&nav.left>W/2;
  el.style.inset=`${Math.round((top?top.bottom:0)+(wide?12:8))}px ${wide&&nav&&right?Math.round(W-nav.left+g):g}px ${wide?g+badge:nav?Math.round(nav.height):0}px ${wide&&nav&&!right?Math.round(nav.right+g):g}px`;
  ck3Safe();
}
/* What of the cockpit's own box lies under a notch, the phone's home bar or the host's badge: measured here, once for both pages, and told to
   the page inside, which then adds nothing of its own (WebKit gives a frame the page's insets too, Chromium gives it none, and a notch counted
   twice was the fault). Between the app's bars it is 0 on every side; in play it is the screen's own */
function ck3Safe(){
  if(!CK3.api||!CK3.on) return; let p=CK3.probe;
  if(!p){ p=CK3.probe=document.createElement("div"); p.className="ckEdge"; p.setAttribute("aria-hidden","true"); document.body.appendChild(p); }
  const c=getComputedStyle(p), px=k=>parseFloat(c[k])||0, r=CK3.el.getBoundingClientRect(), W=document.documentElement.clientWidth, n=x=>Math.max(0,Math.round(x));
  const badge=ck3FsOn()?0:parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nl-badge-h"))||0;   /* the browser's full screen shows the cockpit alone */
  const o={t:n(px("paddingTop")-r.top),r:n(px("paddingRight")-(W-r.right)),b:n(Math.max(px("paddingBottom"),badge)-(innerHeight-r.bottom)),l:n(px("paddingLeft")-r.left)}, key=JSON.stringify(o);
  if(key!==CK3.edge){ CK3.edge=key; ck3Call("safe",o); }
}

/* ---- play: the whole screen for the flight (restore contract, section 4) ---- */
const ck3FsOn=()=>!!CK3.el&&(document.fullscreenElement||document.webkitFullscreenElement)===CK3.el;
/* null: an iPhone has it for no element, and a host may keep it from the page it frames: the page's own whole screen is all of it there. Asked
   for all the same, the browser would write an error in the console */
const ck3FsAsk=()=>{ const d=document, e=d.fullscreenEnabled===undefined?d.webkitFullscreenEnabled:d.fullscreenEnabled; return CK3.el&&e!==false&&(CK3.el.requestFullscreen||CK3.el.webkitRequestFullscreen)||null; };
const ck3May=k=>{ try{ return !document.featurePolicy||document.featurePolicy.allowsFeature(k); }catch(e){ return true; } };
/* a touch screen whose browser can hold it sideways (Android): only there is the full screen asked for by itself. A computer has the button; on
   an iPad a swipe down leaves the full screen, and pulling the wheel is a swipe down: the button is there, for who wants it */
const ck3Turns=()=>{ try{ return matchMedia("(pointer:coarse)").matches&&!!screen.orientation&&typeof screen.orientation.lock==="function"; }catch(e){ return false; } };
/* the browser grants it within a few seconds of a tap, one request for each tap; a tap inside the frame counts for this page too */
function ck3Full(on){
  if(!on){ CK3.fsP=false; if(CK3.lock){ CK3.lock=false; try{ screen.orientation.unlock(); }catch(e){} }
    if(ck3FsOn()) try{ const p=(document.exitFullscreen||document.webkitExitFullscreen).call(document); if(p&&p.catch) p.catch(()=>{}); }catch(e){} return; }
  const side=()=>{ if(!CK3.play||CK3.lock||!ck3Turns()) return; try{ const p=screen.orientation.lock("landscape"); CK3.lock=true; if(p&&p.catch) p.catch(()=>{}); }catch(e){} };   /* refused or without effect: the page inside asks for the turn */
  const no=()=>{ side(); ck3Call("full",ck3FsOn()); }, f=ck3FsAsk(); CK3.fsP=CK3.play;   /* no: an app put on the home screen can be held sideways without it */
  if(ck3FsOn()||!f) return no();
  try{ const p=f.call(CK3.el,{navigationUI:"hide"}); if(p&&p.then) p.then(side,no); }catch(e){ no(); }
}
/* the full screen came or went, by us, a key, the phone's back or a swipe: play goes on, only the button inside is told. One that comes after
   the flight has ended is given back */
function ck3FsTold(){ if(!CK3.el) return; const on=ck3FsOn(); if(!on) CK3.lock=false; ck3Call("full",on); ck3Place(); setTimeout(ck3Place,250); if(on&&CK3.fsP&&!CK3.play&&!CK3.fsT) ck3Full(false); }
/* the screen stays lit while a flight is flown: the browser lets the lock go when the page is out of sight, so it is asked again on return */
function ck3Awake(){
  if(!CK3.play||CK3.wl||document.visibilityState!=="visible"||!navigator.wakeLock||!ck3May("screen-wake-lock")) return; const w=CK3.wl={};
  try{ navigator.wakeLock.request("screen").then(s=>{ if(CK3.wl!==w){ s.release().catch(()=>{}); return; } CK3.wl=s; s.addEventListener("release",()=>{ if(CK3.wl===s) CK3.wl=null; }); },()=>{ if(CK3.wl===w) CK3.wl=null; }); }
  catch(e){ CK3.wl=null; }
}
/* what the browser gave for play is given back: at once when the cockpit is left */
function ck3Rest(){ clearTimeout(CK3.fsT); CK3.fsT=0; ck3Full(false); const w=CK3.wl; CK3.wl=null; if(w&&w.release) try{ w.release().catch(()=>{}); }catch(e){} }
function ck3PlayOn(on){
  if(CK3.play===on){ if(on) ck3Awake(); return; } CK3.play=on; document.documentElement.classList.toggle("ckPlay",on); ck3Place();
  /* «أعد» and «المهمة التالية» end one flight and begin the next in one breath: the full screen is only given back when none follows */
  if(!on){ clearTimeout(CK3.fsT); CK3.fsT=setTimeout(ck3Rest,150); return; }
  clearTimeout(CK3.fsT); CK3.fsT=0; ck3Awake(); const u=navigator.userActivation; if(ck3Turns()&&!(u&&!u.isActive)) ck3Full(true);
}
/* the page inside draws only while it is in front: not behind the sign-in screen, nor under a part the header's search opened. What was
   asked of it meanwhile waits in CK3.want */
const ck3Front=()=>CK3.on&&!CK3.away&&!ck3Gate();
function ck3Ask(r){ ck3Call("show",r); const s=ck3State(); if(s&&s.play) ck3Play(true,s); }   /* a flight that is already flown in there (it was left by the app): play goes on */
function ck3Wake(){ if(!CK3.api||!ck3Front()) return; const w=CK3.want||{}; CK3.want=null; ck3Ask(w); }
function ck3Show(){
  /* the same tab drawn again (renderTab after a language change), nobody asked for a place: the one inside and its address stay */
  if(CK3.on&&!CK3.next&&!CK3.tap&&(S.tab==="fly")===(CK3.view==="fly")){ ck3NavMark(); ck3Place(); ck3Load(); return; }
  const r=CK3.next||{view:S.tab==="fly"?"fly":"explore"}, first=!CK3.on; CK3.next=null; CK3.route=r;
  if(r.view) CK3.view=r.view; else if(CK3.view==="fly") CK3.view="explore";
  if(r.view!=="fly"){ CK3.tab=r.screen==="brief"?"missions":r.screen||"cockpit"; CK3.tm=r.screen==="brief"?r.mission:""; ck3PlayOn(false); }   /* asked for: the page inside says it again when it is there */
  ck3Host();
  if(first){ CK3.on=true; CK3.n++; CK3.from=document.activeElement; document.documentElement.classList.add("ckOn"); try{ window.scrollTo(0,0); }catch(e){} CK3.el.classList.add("on"); ck3Gl(); }
  ck3NavMark(); ck3Place(); ck3Hist();
  if(CK3.api&&ck3Front()) ck3Ask(r); else CK3.want=r.view||r.screen?r:Object.assign(CK3.want||{},r);
  ck3Load(); if(CK3.api) ck3Focus();
}
function ck3Hide(){
  const had=document.activeElement===CK3.fr||CK3.el.contains(document.activeElement);
  /* where the page inside really is: a place that needs a code was only asked for, and «القمرة» must not put the lock up again */
  if(!CK3.want) ck3Told();
  ck3PlayOn(false); ck3Rest();
  CK3.on=CK3.away=false; CK3.want=null; ck3Call("hide"); document.documentElement.classList.remove("ckOn"); CK3.el.classList.remove("on"); ck3Gl();
  const n=document.getElementById("g-ck"); if(n){ n.setAttribute("aria-pressed","false"); n.removeAttribute("aria-current"); }
  if(had){ const f=CK3.from&&CK3.from.isConnected&&CK3.from.getClientRects().length?CK3.from:document.querySelector('.tsub [aria-selected="true"]:not([hidden]),.tgs [aria-current]'); try{ f&&f.focus({preventScroll:true}); }catch(e){} }
  ck3Pop();
}
/* what the page inside says of itself: its view and its tab (a cockpit page without tabs is on its one) */
function ck3Told(){ const s=ck3State(); if(!s) return; if(CK3_V.indexOf(s.view)>=0) CK3.view=s.view; const t=CK3_T.indexOf(s.tab)>=0?s.tab:"cockpit"; if(t!==CK3.tab){ CK3.tab=t; CK3.tm=""; } }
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
const ck3Entry=(add,r)=>{ const st={ck3:CK3.deep}, url=location.pathname+location.search+ck3Addr(r); if(CK3.ext) st.ext=1; if(CK3.pent) st.play=1;
  try{ history[add?"pushState":"replaceState"](st,"",url); }catch(e){ if(add) try{ history.pushState(st,""); }catch(x){} } };
/* the history made to say what is on the screen: the cockpit's entry at the place of CK3.route; in play, that entry at the tab the flight
   goes back to, and play's own over it. Asked after every change; while an entry is being taken back it waits: popstate comes here again */
function ck3Hist(){
  if(CK3.popping||CK3.back||!CK3.on) return; const st=history.state, mine=CK3.pushed||!!(st&&(st.ck3||st.bj)), r=CK3.route||ck3Here(), up=CK3.play&&!CK3.pent;
  if(!mine){ CK3.deep=1; CK3.ext=CK3.pent=false; }
  ck3Entry(!mine,up?ck3TabR():r); CK3.pushed=true;
  if(up){ CK3.deep++; CK3.pent=true; ck3Entry(true,r); }
  else if(CK3.pent&&!CK3.play&&r.view!=="fly"){   /* r "fly": the page inside has not begun it yet (a reload, forward) */
    const t=CK3.back=Date.now(), end=()=>{ if(CK3.back===t) ck3Backed(null); }; try{ history.back(); setTimeout(end,700); }catch(e){ end(); } }
}
/* play's entry is gone (st: the state of the one under it; null: the browser never answered, and it stays as one more of the cockpit's) */
function ck3Backed(st){ CK3.back=0; CK3.pent=!!(st&&st.play); if(st&&st.ck3) CK3.deep=st.ck3; const f=CK3.then; CK3.then=null; if(f) f(); ck3Hist(); }
function ck3Pop(){ if(!CK3.pushed) return; if(CK3.back){ CK3.then=()=>{ if(!CK3.on) ck3Pop(); }; return; }
  CK3.pushed=CK3.pent=false; const k=CK3.deep-(CK3.ext?1:0); if(!k){ CK3.ext=false; ck3Bare(); return; }
  const t=CK3.popping=Date.now(); try{ history.go(-k); }catch(e){ CK3.popping=0; }
  setTimeout(()=>{ if(CK3.popping===t){ CK3.popping=0; ck3Hist(); } },700); }
function ck3Leave(){ const y=CK3.y; if(CK3.ext){ CK3.ext=false; ck3Bare(); } CK3.pushed=CK3.pent=false; setTab(CK3.prev||"home"); if(y) requestAnimationFrame(()=>{ try{ window.scrollTo(0,y); }catch(e){} }); }
/* the way out in the cockpit's own bar. The lesson's page takes its time to come: Home only if it never does */
function ck3Exit(){ if(CK3.back){ CK3.then=()=>{ if(CK3.on) ck3Exit(); }; return; } if(CK3.pushed&&!CK3.popping) try{ const k=CK3.n; history.go(-CK3.deep); clearTimeout(CK3.out); CK3.out=setTimeout(()=>{ if(CK3.on&&CK3.n===k) ck3Leave(); },CK3.ext?3000:400); return; }catch(e){} ck3Leave(); }
addEventListener("pagehide",()=>clearTimeout(CK3.out));
addEventListener("popstate",()=>{
  if(document.getElementById("bjOver")) return;   /* a page of the one-file copy is over the app: the entry is its own */
  const r=ck3Hash(location.hash), st=history.state, d=st&&st.ck3;
  if(CK3.popping){ CK3.popping=0; if(CK3.ext){ CK3.deep=1; if(!CK3.on){ CK3.ext=false; ck3Bare(); } } ck3Hist(); return; }
  if(CK3.back){ ck3Backed(st); return; }   /* the flight ended inside: only its entry was taken back, nothing is asked of the page there */
  /* forward, one address back (from a flight: to its tab, and the page inside ends it), or an address typed by hand */
  if(r&&!C7_FLAT&&ck3Avail()){ CK3.ext=d?!!st.ext:CK3.on&&CK3.ext; CK3.deep=d||(CK3.on?CK3.deep+1:1); CK3.pent=!!(st&&st.play); CK3.pushed=true; ck3Open(r); }
  else if(!r&&CK3.on) ck3Leave();
});
/* without the 3D cockpit (the flag, a copy that has no page for it) the same addresses, typed in the open app, open the old ones */
addEventListener("hashchange",()=>{ const r=(C7_FLAT||!ck3Avail())&&ck3Hash(location.hash); if(r) ck3Open(r); });

/* a landing in the cockpit fills the same four tasks of the levels as one in the old flight did (168 flyScore, 140 LV_MS), with its points */
function ck3Landed(sink){ if(!(sink>=0)) return; try{ const t=Date.now(); lvMark("c7land:c172"); if(sink<300) lvMark("smooth:"+t); lvAward("f","land:"+t,10+(sink<300?10:sink<700?5:0)); }catch(e){ console.error(e); } }

/* the drawn cockpit or the simple flight in the 3D one's place (to: "classic", "fly", or nothing: a device without the 3D). Asked for, the 3D one
   waits as it was left; the way back stands over them, and «القمرة» goes back too */
function ck3ToFlat(to){
  ck3Flat=to==="classic"||to==="fly"?"asked":"device"; ck3PlayOn(false); if(ck3Flat==="device") ck3Drop();
  if(to==="classic"){ CK7.hl=""; CK7.panel="classic"; } S.tab=to==="fly"?"fly":"ckpt"; renderTab(); try{ window.scrollTo(0,0); }catch(e){}
}
function ck3OldBar(){ ck3NavMark(); if(ck3Flat!=="asked"||$tp.querySelector(".ck3Old")) return;
  $tp.insertAdjacentHTML("afterbegin",`<div class="ck3Old"><button type="button" class="btn">${CK3_TXT.old[0]}</button></div>`); $tp.firstElementChild.firstElementChild.addEventListener("click",()=>ck3Open({})); }

/* ---- what the frame says ---- */
function ck3Go(to){   /* a link inside the cockpit to another page of the site */
  if(ck3FsOn()) ck3Full(false);   /* the browser shows nothing but the cockpit in its full screen */
  to=String(to==null?"":to); const h=to.indexOf("#"), hash=h<0?"":to.slice(h), [path,qs]=(h<0?to:to.slice(0,h)).split("?"), r=ck3Hash(hash);
  if(/^(\/|\/?index\.html)?$/.test(path)){ if(r) ck3Open(r); else setTab("home"); return; }
  if(/^(flight\.html|\/c172\/flight\/)$/.test(path)){ ck3Open(ck3Old(hash)); return; }
  if(path==="/account/"&&hash==="#code"&&typeof acCodeOpen==="function"&&ACCT.on){ acCodeOpen(); return; }   /* the code box is in the app already */
  { const W=window.BIRJIS_C172, m=/^\/c172\/(?:(lessons)\/(?:[a-z]+\/([ep]\d+)\/)?)?$/.exec(path);   /* a website address in a Claude copy: its own page, or Home */
    if(W&&path[0]==="/"){ if(!m){ setTab("home"); return; } to=m[1]?W.lessons+(m[2]?"#"+m[2].toUpperCase():""):W.hub+(qs?"#"+qs:hash); } }
  const a=document.createElement("a"); a.href=to; if(!/^(https?|file|blob):$/.test(a.protocol)) return;
  document.body.appendChild(a); a.click(); a.remove();   /* a click, not location: the one-file copy opens its own pages on it */
}
/* The app marks where the page inside is: its own tab, and the address (r: the route it is the address of). Nothing is drawn again and nothing is
   asked of the page inside. An address that is right already stays, with what its route says more (a lesson's lit controls) */
function ck3Mark(r){
  const t=CK3.view==="fly"?"fly":"ckpt", was=CK3.route||{};
  if(S.tab!==t){ S.tab=t; (S.gtab=S.gtab||{}).train=t; $tp.setAttribute("aria-labelledby",TAB_ID[t]);
    document.querySelectorAll(".tsub [data-tab]").forEach(b=>{ const on=b.dataset.tab===t; b.setAttribute("aria-selected",on); b.tabIndex=on?0:-1; }); }
  if(ck3Addr(r)!==ck3Addr(was)||(r.view||"")!==(was.view||"")) CK3.route=r;
  ck3Hist();
}
/* a flight began inside (d: its start or its mission) or ended (d.tab: the tab the student is on again) */
function ck3Play(on,d){
  if(on){ const r=ck3Route({view:"fly",start:d.mission?"":d.start,mission:d.mission}), was=CK3.route; CK3.view="fly"; ck3PlayOn(true); ck3Mark(r.start||r.mission||!was||was.view!=="fly"?r:was); return; }
  if(CK3_T.indexOf(d.tab)>=0&&d.tab!==CK3.tab){ CK3.tab=d.tab; CK3.tm=""; }
  if(CK3.view==="fly"){ const s=ck3State(); CK3.view=s&&s.view==="check"?"check":"explore"; }
  ck3PlayOn(false); ck3Mark(ck3TabR());
}
addEventListener("message",e=>{
  const f=CK3.fr, d=e.data; if(!f||e.source!==f.contentWindow||!d||d.bj!=="ck") return;
  if(d.ev==="ready"){ try{ CK3.api=f.contentWindow.__ck||null; }catch(x){ CK3.api=ck3Far(f); } if(!CK3.api){ ck3Sign("fail",true); return; }
    ck3Sign(""); ck3Call("theme",uiThemeNow()); ck3Call("lang",IL.lang==="en"?"en":"ar"); CK3.edge=""; ck3Safe(); ck3Call("full",ck3FsOn());
    if(ck3Front()){ const w=CK3.want; CK3.want=null; ck3Ask(w||ck3Here()); ck3Focus(); } else ck3Call("hide"); }
  else if(d.ev==="view"&&CK3.on&&CK3_V.indexOf(d.view)>=0){   /* the view changed inside, or the lock card closed: then the place asked for was not reached, and the tab is the one the page says */
    ck3Told(); CK3.view=d.view; ck3Mark(d.view==="fly"?(CK3.route&&CK3.route.view==="fly"?CK3.route:{view:"fly"}):ck3TabR()); }
  else if(d.ev==="tab"&&CK3_T.indexOf(d.tab)>=0){   /* another tab inside, or a briefing. A flight's address is play's */
    const s=ck3State(); CK3.tab=d.tab; CK3.tm=d.tab==="missions"&&CK3_ID.test(d.mission||"")?d.mission:""; if(CK3.on&&!CK3.play&&!(s&&s.play)){ if(CK3.view==="fly") CK3.view="explore"; ck3Mark(ck3TabR()); } }
  else if(d.ev==="play"&&CK3.on) ck3Play(!!d.on,d);
  else if(d.ev==="full"&&CK3.on) ck3Full(!!d.on);
  else if(d.ev==="exit"&&CK3.on) ck3Exit();
  else if(d.ev==="go"&&CK3.on) ck3Go(d.to);
  else if(d.ev==="landed"&&CK3.on) ck3Landed(+d.sink);
  else if(d.ev==="flat"&&CK3.on) ck3ToFlat(d.to);
  else if(d.ev==="part"&&CK3.on&&CK3_ID.test(d.id||"")){ setTab("parts"); select(d.id); }
  else if(d.ev==="lost"&&CK3.play) ck3Play(false,{tab:CK3.tab});   /* the 3D was lost in a flight: the page inside says it on its own screen (with the button that posts "flat"), and the app has its bars back */
});
new MutationObserver(()=>ck3Call("theme",uiThemeNow())).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
document.addEventListener("il-lang",()=>{ ck3Call("lang",IL.lang==="en"?"en":"ar"); ck3Place(); });
/* a code entered, signed in or out: the page inside stops behind the sign-in screen, and starts again where it was asked to be when what is
   open to the student changed */
document.addEventListener("acct",()=>setTimeout(()=>{ const k=ck3Lock(), was=CK3.key, g=ck3Gate(); if(g!==CK3.gate){ CK3.gate=g; if(g&&CK3.on){ ck3Call("hide"); ck3Rest(); } else ck3Wake(); }
  if(CK3.on) ck3Load(); if(!CK3.fr||!k||k===was) return; CK3.key=k; if(!was) return; ck3Drop(); if(CK3.on){ ck3PlayOn(false); CK3.want=CK3.route||ck3Here(); ck3Load(); } },0));

/* ---- the card on Home: a picture and the way in (one door: free flight is a tab inside) ---- */
function ck3CardHTML(){ const pic=window.BIRJIS_C172?BIRJIS_C172.pic:ck3Meta("-pic");
  return `<section class="uiSec ck3Home" aria-label="${CK3_TXT.hT[0]}"><article class="uiDay ck3Card">${pic?`<div class="uiDi"><img src="${esc(pic)}" alt="" width="640" height="320" decoding="async"></div>`:""}<div class="ck3T"><h3>${CK3_TXT.hT[0]}</h3><p>${CK3_TXT.hP[0]}</p><div class="ck3Btns"><button type="button" class="btn pri" data-ck3="explore">${CK3_TXT.hA[0]}</button></div></div></article></section>`; }
(function(){ const o=uiHomeMount;
  uiHomeMount=function(root){ o(root); if(C7_FLAT||!ck3Avail()) return; try{ const h=root.querySelectorAll(".uiHome>.uiSec")[0]; if(!h||root.querySelector(".ck3Home")) return; h.insertAdjacentHTML("afterend",ck3CardHTML());
    root.querySelector(".ck3Home").addEventListener("click",e=>{ const b=e.target.closest("[data-ck3]"); if(b) ck3Open({view:"explore"}); }); }catch(e){ console.error(e); } };
})();

/* ---- an address that asks for the cockpit: opened as soon as the page's scripts have run (the other deep links wait, 186e) ---- */
function ck3Boot(early){
  if(CK3.booted) return true; const h=ck3Hash(location.hash);
  if(C7_FLAT||!ck3Avail()){ if(!h||early) return false; CK3.booted=true; ck3Open(h); return true; }   /* the old cockpit and flight, once the app's first screen is there (186e, which has the query's links too) */
  const r=h||ck3Query(); if(!r) return false; CK3.booted=true;
  /* a reload keeps its own entry, and so does a page that a lesson's link opened; any other visit first becomes the app itself, so back leaves to Home and not out of the site */
  try{ const st=history.state; if(h&&st&&st.ck3){ CK3.pushed=true; CK3.deep=st.ck3; CK3.ext=!!st.ext; CK3.pent=!!st.play; } else if(ck3Came()){ CK3.pushed=CK3.ext=true; CK3.deep=1; } else if(h) ck3Bare(); }catch(e){}
  ck3Open(r); return true;
}
document.addEventListener("DOMContentLoaded",()=>{ try{ ck3Boot(true); }catch(e){ console.error(e); } });
