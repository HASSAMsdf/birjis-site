/* ---------- v26 cinematic Home (prefix uiS / id): the live 3D aircraft fills the screen behind the page and the camera moves with the scroll.
   Chapters (each one screen tall): hero, outside, inside (X-ray), engines, cockpit, fly. After the last one the page turns into the practical dashboard
   (continue, shortcuts, daily picks) and the stage fades out and stops rendering.
   Only when WebGL works and the user has not asked for reduced motion; otherwise the plain dashboard Home is shown (x_ui_home.js).
   The same #view element is used for the stage and for the "plane" destination, so the scene is borrowed (environment "stage") and handed back. ---------- */
/* four aircraft since the Cessna 172 joined the selector (A380, 747, 737, 172); the old three-aircraft line keeps its pair in ILDATA */
ilExtra([["نموذج ثلاثي الأبعاد لأربع طائرات حقيقية. فكّكها، شوف داخلها، وتعلّم كل جزء بدروس بسيطة، وبعدها حلّق بها بنفسك.","A 3D model of four real aircraft. Take them apart, look inside, learn each part with simple lessons, then fly them yourself."]]);
/* the app's own tab title (the copies that keep it) and the header line, whose commas split it into these pieces */
ilExtra([["بيرجس: الطائرات التفاعلية ثلاثية الأبعاد","Birjis: Interactive 3D Aircraft"],["طائرات تفاعلية","Interactive aircraft"],["نموذج ثلاثي الأبعاد","3D model"]]);
try{ document.documentElement.classList.add("js"); }catch(e){}   /* the tour hides its cards until the scroll reaches them only where this script runs (html.js in the v3 layer) */
const UIS={on:false,ch:"",cur:"hero",env0:null,xr0:false,io:null,sc:null,dim:false,raf:0,p:0,open:true,seen:false,ty:0,hand:null,ra:0,again:false};
const UIS_CH={
  hero:{xray:false,spin:true,view:"three"},
  out:{xray:false,view:"side"},
  in:{xray:true,view:"three"},
  eng:{xray:false,focus:"eng"},
  cock:{xray:false,focus:"cock"},
  fly:{xray:false,env:"sky",view:"front"}
};
const UIS_LIST=[["hero","البداية"],["out","من الخارج"],["in","من الداخل"],["eng","المحركات"],["cock","قمرة القيادة"],["fly","الطيران"]];
const uiSPhone=()=>matchMedia("(max-width:700px)").matches;
/* software rendering (SwiftShader, llvmpipe, ...) would make a full-screen scene crawl, so the plain dashboard Home is used there.
   ?stage=1 forces the stage on (screenshots, tests of the stage itself), ?stage=0 or localStorage birjis-stage=0 forces it off. */
function uiSoftGL(){
  if(UIS.soft!==undefined) return UIS.soft; let r=false;
  try{ const c=document.createElement("canvas"), g=c.getContext("webgl")||c.getContext("experimental-webgl"), e=g&&g.getExtension("WEBGL_debug_renderer_info");
    r=/swiftshader|llvmpipe|softpipe|software/i.test(e?String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)):"");
    try{ const l=g&&g.getExtension("WEBGL_lose_context"); if(l) l.loseContext(); }catch(er){} }catch(e){}
  UIS.soft=r; return r;
}
/* v3: the tour welcomes a first visit. Once the learner has started (a lesson opened, a part opened, a study day) the Home is the work board at once;
   ?stage=1 still shows the tour to anyone. */
function uiStageFirst(){
  try{ return !(localStorage.getItem("atlas-lrn")||localStorage.getItem("atlas-lastpart")||(typeof STUDY!=="undefined"&&STUDY&&STUDY.days&&Object.keys(STUDY.days).length)); }catch(e){ return true; }
}
function uiStageOK(){
  try{
    if(/[?&]stage=0\b/.test(location.search)||localStorage.getItem("birjis-stage")==="0") return false;
    if(!(typeof GLOK!=="undefined"&&GLOK&&typeof HAS3D!=="undefined"&&HAS3D&&!reduced())) return false;
    return /[?&]stage=1\b/.test(location.search)||(!uiSoftGL()&&(UIS.again||uiStageFirst()));
  }catch(e){ return false; }
}

/* the way back: once the learner has started, Home is the work board, and this button beside the welcome replay shows the tour once more (leaving Home ends it) */
function uiTourAgainOK(){ try{ return !uiStageOK()&&!(/[?&]stage=0\b/.test(location.search)||localStorage.getItem("birjis-stage")==="0")&&typeof GLOK!=="undefined"&&GLOK&&typeof HAS3D!=="undefined"&&HAS3D&&!reduced()&&!uiSoftGL(); }catch(e){ return false; } }
(function(){
  const orig=uiHomeMount;
  uiHomeMount=function(root){ orig(root); try{ const rp=root.querySelector(".bwRp"); if(rp&&uiTourAgainOK()&&!rp.querySelector("[data-uitour]")) rp.insertAdjacentHTML("beforeend",`<button type="button" class="bwRpB" data-uitour>${uiIcon.part}<span class="a" lang="ar">شاهد المقدمة</span><span class="e" lang="en">Watch the intro</span></button>`); }catch(e){ console.error(e); } };
  document.addEventListener("click",e=>{ const b=e.target&&e.target.closest&&e.target.closest("[data-uitour]"); if(!b) return; e.preventDefault(); UIS.again=true; UIS.seen=false; setTab("home"); });
})();
function uiStageHTML(){
  if(!uiStageOK()) return "";
  const parts=uiPartsCount(), ds=(typeof dlStats==="function")?dlStats():{lessons:totalLessons()};
  const last=uiLastLesson(), L=last&&LESSONS[last.b]&&LESSONS[last.b][last.i];
  const cont=L?`<button type="button" class="idCont" data-uih="lesson:${last.b}:${last.i}"><span><small>${last.cont?"تابع الدرس":"ابدأ درسك الأول"}</small><b>${esc(L.ar)}</b></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg></button>`:"";
  const card=(k,no,t,p,tags,btns)=>`<section class="idCh" data-ch="${k}" aria-label="${t}"><div class="idCard"><h3>${t}</h3><p>${p}</p><div class="idTags">${tags.map(x=>`<span>${x}</span>`).join("")}</div><div class="idCta">${btns}</div></div></section>`;
  const go=(a,t,pri)=>`<button type="button" class="idBtn${pri?" pri":""}" data-uih="${a}">${t}</button>`;
  const intro=`<div class="idIntro" id="idIntro" aria-hidden="true"><div class="idIFrame" id="idIFrame"></div>
    <h2 class="idIT"><span id="idIT1">افتح الطائرة</span><span id="idIT2">قطعة قطعة</span></h2>
    <p class="idIHint" id="idIHint">اسحب للأسفل لتكبير الطائرة</p></div>
  <button type="button" class="idSkip" id="idSkip">تخطّي المقدمة</button>`;
  return `${intro}<div class="idStage" id="idStage">
  <section class="idHero" data-ch="hero" aria-label="البداية"><div class="idIn">
    <h2 class="idH">افتح الطائرة <span>قطعة قطعة</span></h2>
    <p class="idSub">نموذج ثلاثي الأبعاد لأربع طائرات حقيقية. فكّكها، شوف داخلها، وتعلّم كل جزء بدروس بسيطة، وبعدها حلّق بها بنفسك.</p>
    <div class="idCta">${go("go:parts","ابدأ الاستكشاف",true)}${go("go:fly","حلّق الآن")}</div>
    ${cont}
    <div class="idSt"><div><b data-uicnt="${parts}">0</b><span>قطعة</span></div><div><b data-uicnt="${ds.lessons}">0</b><span>درس</span></div><div><b data-uicnt="4">0</b><span>طائرات</span></div></div>
    <div class="idScroll" aria-hidden="true"><i></i><span>اسحب للأسفل</span></div>
  </div></section>
  ${card("out","01","من الخارج","دوّر الطائرة بإصبعك وقرّب من أي جزء: الأجنحة والذيل والمحركات وجهاز الهبوط. اضغط على القطعة وتطلع لك بطاقتها بالتفاصيل.",["الأجنحة","الذيل","المحركات","جهاز الهبوط"],go("go:parts","افتح المجسّم",true))}
  ${card("in","02","من الداخل","بضغطة وحدة تختفي الجلدة وتبين الهياكل والأنظمة تحتها: الأضلاع والخزانات والأنابيب والأسلاك. فكّك القطع وشوف مكان كل شي.",["الهيكل","الوقود","الهيدروليك","الكهرباء"],go("xray","داخل الطائرة",true))}
  ${card("eng","03","المحركات","قلب الطائرة: المروحة والضاغط وغرفة الاحتراق والتوربين. شغّل الحركات وتابع كيف يتحرك كل جزء ويشتغل مع غيره.",["المروحة","الضاغط","الاحتراق","التوربين"],go("eng","قطع المحرك",true))}
  ${card("cock","04","قمرة القيادة","كل زر ومفتاح بمكانه الحقيقي. شغّل المحركات بمفاتيح الكابتن وتعلّم شنو يسوي كل جهاز قدامك.",["الشاشات","الطيار الآلي","المحركات","الإنذارات"],go("go:ckpt","ادخل القمرة",true))}
  ${card("fly","05","حلّق بها","اقلع من البوابة، تكلّم مع المراقب الجوي، واهبط بالطيار الآلي أو بيدك بمنظور الطيار، بمطارات وطقس وليل ونهار.",["المطارات","المراقب الجوي","الطقس","الليل"],go("go:fly","ابدأ الطيران",true))}
  </div>
  <nav class="idRail" aria-label="فصول الصفحة">${UIS_LIST.map(([k,t])=>`<button type="button" data-idgo="${k}" aria-label="${t}"><i></i></button>`).join("")}</nav>
  <div class="idDashTop" id="idDashTop"><span class="sr">لوحتك</span></div>`;
}

/* ---- stage lifecycle ---- */
function uiStageSync(g){
  const want=g==="home"&&uiStageOK()&&!(typeof UIN!=="undefined"&&UIN.peek);
  if(want&&!UIS.on) uiStageEnter(); else if(!want&&UIS.on) uiStageLeave();
}
function uiStageEnter(){
  UIS.on=true; UIS.ch=""; UIS.dim=false; const v=document.getElementById("view");
  v.classList.remove("uiOff","uiMin","uiStick"); v.classList.add("uiStage"); document.body.classList.add("uiStageOn"); document.body.classList.remove("uiStickView","uiStageDim");
  try{ UIS.env0=GL.getEnv(); UIS.xr0=S.xray; GL.show(); }catch(e){}
  UIS.p=UIS.seen?1:0; UIS.open=UIS.p>=1; document.documentElement.classList.toggle("uiIntro",!UIS.open); if(!UIS.open){ try{ window.scrollTo(0,0); }catch(e){} }
  uiIntroBindEvents();
}
function uiStageLeave(){
  UIS.on=false; UIS.again=false; uiStageUnbind(); uiIntroUnbindEvents(); const v=document.getElementById("view"); v.style.clipPath=""; document.documentElement.classList.remove("uiIntro");
  v.classList.remove("uiStage"); document.body.classList.remove("uiStageOn","uiStageDim");
  try{
    GL.setEnv(UIS.env0||document.getElementById("bEnv").value);
    if(S.xray!==UIS.xr0){ S.xray=UIS.xr0; if(typeof syncDock==="function") syncDock(); }
    GL.setShift(0,0); GL.setZoom(1); GL.setSpin(true); GL.reset(); GL.sync(); if(typeof layoutShift==="function") layoutShift(); GL.kick();
  }catch(e){ console.error(e); }
}
function uiStageShiftVals(){
  const ph=uiSPhone(), rtl=getComputedStyle(document.getElementById("tp")||document.body).direction==="rtl";
  return [ph?0:(rtl?-1:1)*0.22, ph?0.27:0];   /* negative = the aircraft goes left, positive = right */
}
function uiStageShift(){ const v=uiStageShiftVals(); try{ GL.setShift(v[0],v[1]); }catch(e){} }
function uiStageGo(k,force){
  if(!UIS.on||!UIS_CH[k]||(UIS.ch===k&&!force)) return; UIS.ch=k; UIS.cur=k; const c=UIS_CH[k];
  document.querySelectorAll(".idRail button").forEach(b=>b.classList.toggle("on",b.dataset.idgo===k));
  try{
    const env=c.env||"stage"; if(GL.getEnv()!==env) GL.setEnv(env);
    if(S.xray!==c.xray){ S.xray=c.xray; S.xrayAuto=false; if(typeof syncDock==="function") syncDock(); GL.sync(); }
    if(!c.spin) GL.setSpin(false);
    if(c.focus==="eng") GL.focus(engIds(),engXR(),false,[Math.PI-0.55,1.0]);
    else if(c.focus==="cock") GL.focus([S.ac==="c172"?"c7_g1000_displays_gi275":"flightdeck"],null,false,[Math.PI+0.62,1.22]);
    else { if(!(k==="hero"&&!UIS.open)) GL.setZoom(uiSPhone()?1.75:(c.env==="sky"?1.25:1.18)); GL.setView(c.view); }
    if(c.spin) GL.setSpin(true);
    if(k==="hero"&&!UIS.open) uiIntroApply(); else uiStageShift();
    GL.setEase(0.05); GL.kick();
  }catch(e){ console.error(e); }
}
function uiStageUnbind(){
  try{ if(UIS.io) UIS.io.disconnect(); }catch(e){} UIS.io=null;
  if(UIS.sc){ window.removeEventListener("scroll",UIS.sc); window.removeEventListener("resize",UIS.sc); UIS.sc=null; }
  cancelAnimationFrame(UIS.raf);
}
/* called by uiHomeMount after every render of the Home */
function uiStageBind(root){
  uiStageUnbind(); if(!UIS.on) return;
  const secs=[...root.querySelectorAll(".idStage [data-ch]")]; if(!secs.length) return;
  UIS.io=new IntersectionObserver(es=>{ es.forEach(e=>{ if(e.isIntersecting){ secs.forEach(s=>s.classList.toggle("on",s===e.target)); uiStageGo(e.target.dataset.ch); } }); },{rootMargin:"-42% 0px -42% 0px",threshold:0});
  secs.forEach(s=>UIS.io.observe(s)); secs[0].classList.add("on");
  const top=root.querySelector("#idDashTop"), tp=document.getElementById("tp");
  const tick=()=>{ UIS.raf=0;
    const h=innerHeight||800, y=window.scrollY||0; tp.style.setProperty("--idp",Math.min(1,y/(h*0.55)).toFixed(3));
    const dim=!!top&&top.getBoundingClientRect().top<h*0.72;
    if(dim!==UIS.dim){ UIS.dim=dim; document.body.classList.toggle("uiStageDim",dim); try{ if(dim) GL.hide(); else { GL.show(); GL.kick(); } }catch(e){} } };
  UIS.sc=()=>{ if(!UIS.raf) UIS.raf=requestAnimationFrame(tick); };
  window.addEventListener("scroll",UIS.sc,{passive:true}); window.addEventListener("resize",UIS.sc); tick();
  root.addEventListener("click",e=>{ const b=e.target.closest("[data-idgo]"); if(!b) return; const s=root.querySelector(`.idStage [data-ch="${b.dataset.idgo}"]`); if(s) s.scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"}); });
  UIS.ch=""; uiStageGo(UIS.cur||"hero",true); uiIntroApply();
}

/* ---- v27 intro: "scroll expansion hero". The aircraft starts inside a small framed window in the middle of the screen, the title splits to the two sides,
   and the wheel / swipe / arrow keys grow the window to the whole screen. Only then the page scrolls normally (chapters, dashboard). Scrolling up at the top
   shrinks it again. The idea comes from the open "scroll expansion hero" React component, rewritten here in plain JS around the real #view (clip-path, so the
   canvas is never resized). Skip button + keyboard keep it usable; no stage at all when reduced motion is asked for. ---- */
const uiClamp=(x,a,b)=>Math.max(a,Math.min(b,x)), uiLerp=(a,b,t)=>a+(b-a)*t;
function uiIntroApply(){
  if(!UIS.on) return;
  const p=UIS.p, e=p*p*(3-2*p), v=document.getElementById("view"), tp=document.getElementById("tp"), vw=innerWidth, vh=innerHeight, ph=uiSPhone();
  const w0=ph?Math.min(280,vw*0.74):300, h0=ph?Math.min(380,vh*0.46):400, w=uiLerp(w0,vw,e), h=uiLerp(h0,vh,e), r=uiLerp(12,0,e), ix=(vw-w)/2, iy=(vh-h)/2;
  if(v) v.style.clipPath=p>=1?"":`inset(${iy.toFixed(1)}px ${ix.toFixed(1)}px ${iy.toFixed(1)}px ${ix.toFixed(1)}px round ${r.toFixed(1)}px)`;
  const fr=document.getElementById("idIFrame"); if(fr){ fr.style.width=w.toFixed(1)+"px"; fr.style.height=h.toFixed(1)+"px"; fr.style.borderRadius=r.toFixed(1)+"px"; fr.style.opacity=String(uiClamp(1-(p-0.9)*10,0,1)); }
  const it=document.getElementById("idIntro"); if(it){ const tx=p*(ph?180:150); it.style.setProperty("--idtx",tx.toFixed(1)+"vw"); it.style.setProperty("--idh",(h/2).toFixed(1)+"px"); it.style.opacity=String(uiClamp(1-(p-0.78)*4.5,0,1)); }
  if(tp) tp.style.setProperty("--idq",uiClamp((p-0.72)/0.28,0,1).toFixed(3));
  try{ const sh=uiStageShiftVals(); GL.setZoomLive(uiLerp(ph?2.9:2.7,ph?1.75:1.18,e)); GL.setShift(sh[0]*e,sh[1]*e); GL.kick(); }catch(er){}
}
function uiIntroSched(){ if(UIS.ra) return; UIS.ra=requestAnimationFrame(()=>{ UIS.ra=0; uiIntroApply(); }); }
function uiIntroSetOpen(on){
  if(UIS.open===on) return; UIS.open=on; document.documentElement.classList.toggle("uiIntro",!on);
  if(on){ UIS.seen=true; UIS.p=1; try{ GL.setSpin(true); }catch(e){} } else { UIS.ch=""; try{ window.scrollTo(0,0); }catch(e){} uiStageGo("hero",true); }
  uiIntroSched();
}
function uiIntroAdd(d){ if(!UIS.on||!d) return; UIS.p=uiClamp(UIS.p+d,0,1); if(UIS.p>=1&&!UIS.open) uiIntroSetOpen(true); uiIntroSched(); }
function uiIntroSetP(p){ UIS.p=uiClamp(p,0,1); if(UIS.p>=1) uiIntroSetOpen(true); else if(UIS.open) uiIntroSetOpen(false); uiIntroApply(); }   /* tests and the skip button */
function uiIntroSkip(){
  if(UIS.open||!UIS.on) return; const t0=performance.now(), p0=UIS.p, d=reduced()?1:420;
  const st=t=>{ if(!UIS.on||UIS.open) return; const k=Math.min(1,(t-t0)/d); UIS.p=p0+(1-p0)*k; if(k>=1) uiIntroSetOpen(true); uiIntroApply(); if(k<1) requestAnimationFrame(st); };
  requestAnimationFrame(st);
}
function uiIntroBindEvents(){
  if(UIS.hand) return; const bw=()=>typeof BW!=="undefined"&&BW.open, atTop=()=>(window.scrollY||0)<=5;
  const H={
    wheel:e=>{ if(!UIS.on||bw()) return; if(UIS.open){ if(e.deltaY<0&&atTop()) uiIntroSetOpen(false); else return; } e.preventDefault(); uiIntroAdd(e.deltaY*0.0011); },
    touchstart:e=>{ UIS.ty=e.touches&&e.touches[0]?e.touches[0].clientY:0; },
    touchmove:e=>{ if(!UIS.on||bw()||!UIS.ty) return; const y=e.touches[0].clientY, d=UIS.ty-y;
      if(UIS.open){ if(d<-20&&atTop()) uiIntroSetOpen(false); else return; } e.preventDefault(); uiIntroAdd(d*(d<0?0.008:0.005)); UIS.ty=y; },
    touchend:()=>{ UIS.ty=0; },
    keydown:e=>{ if(!UIS.on||UIS.open||bw()||e.ctrlKey||e.metaKey||e.altKey) return; const t=e.target, k=e.key;
      if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if(k==="ArrowDown"||k==="PageDown"||k==="End"||(k===" "&&!(t&&t.tagName==="BUTTON"))){ e.preventDefault(); uiIntroAdd(k==="End"?1:0.18); }
      else if(k==="ArrowUp"||k==="PageUp"||k==="Home"){ e.preventDefault(); uiIntroAdd(k==="Home"?-1:-0.18); } },
    resize:()=>uiIntroSched()
  };
  window.addEventListener("wheel",H.wheel,{passive:false}); window.addEventListener("touchstart",H.touchstart,{passive:true}); window.addEventListener("touchmove",H.touchmove,{passive:false});
  window.addEventListener("touchend",H.touchend); window.addEventListener("keydown",H.keydown); window.addEventListener("resize",H.resize);
  UIS.hand=H;
}
function uiIntroUnbindEvents(){
  const H=UIS.hand; if(!H) return; UIS.hand=null;
  window.removeEventListener("wheel",H.wheel); window.removeEventListener("touchstart",H.touchstart); window.removeEventListener("touchmove",H.touchmove);
  window.removeEventListener("touchend",H.touchend); window.removeEventListener("keydown",H.keydown); window.removeEventListener("resize",H.resize);
}
document.addEventListener("click",e=>{ if(e.target&&e.target.closest&&e.target.closest("#idSkip")) uiIntroSkip(); });

/* the stage's styles are in src/app.html (the v3 layer at the end of its <style>) */
