/* ---------- dock ---------- */
function syncDock(){
  $("#bXray").setAttribute("aria-pressed", S.xray);
  $("#bExplode").setAttribute("aria-pressed", S.exT>0.5);
  $("#bFlow").setAttribute("aria-pressed", S.flow); $("#bFlow").disabled=!GLOK;   /* (c7, E4) the Cessna has its own airflow lanes (186p c7xFlow) */
  $("#bPlayAll").setAttribute("aria-pressed", S.playAll);
  $("#bPlayAll .bl").textContent = S.playAll ? "إيقاف كل الحركات" : "تشغيل كل الحركات"; $("#bPlayAll").title=$("#bPlayAll .bl").textContent;
  $("#bLivery").value = S.livery;
  if(GLOK&&GL&&GL.quality) $("#bQual").value = GL.quality().mode;   /* (R031) */
}
let exRunning=false;
function exLoop(){
  S.ex += (S.exT - S.ex) * 0.12;
  if(Math.abs(S.exT - S.ex) < 0.002) S.ex = S.exT;
  if(GLOK) GL.kick();
  if(S.ex !== S.exT){ requestAnimationFrame(exLoop); } else exRunning=false;
}
/* (c7) fn with the parts where the explode is taking them: the camera is aimed at once at the place a part is going to, not at the one it is leaving.
   Laid out every time: with reduced motion the explode is at its end before a frame has moved anything, and the engine lab leaves its pieces large until one does */
function exAt(fn){
  const B=GLOK&&GL.dbg(), e=S.ex, lay=v=>{ S.ex=v; GL.pose(); B.root.updateMatrixWorld(true); };
  if(!B||!B.c7Near){ fn(); return; }
  try{ lay(S.exT); fn(); } finally{ if(S.ex!==e) lay(e); }
}
/* the chosen part, or all the parts of the lesson link it came from, in the picture */
function exFrame(){
  if(!GLOK||!S.sel) return; const w=S.c7With&&S.sel===S.c7With[0]?S.c7With:null;
  exAt(()=>{ if(w){ let all=[]; w.forEach(k=>{ all=all.concat(partGrp(k)||[k]); }); GL.focus(all,null); } else focusSel(S.sel,true); }); GL.kick();
}
$("#bExplode").addEventListener("click",()=>{
  S.exT = S.exT>0.5 ? 0 : 1; syncDock(); if(S.ac==="c172"&&!(typeof C7X!=="undefined"&&(C7X.tour||C7X.lab))) exFrame();
  if(!exRunning){ exRunning=true; if(reduced()) S.ex=S.exT; requestAnimationFrame(exLoop); }
});
$("#bXray").addEventListener("click",()=>{ S.xray=!S.xray; S.xrayAuto=false; syncDock(); if(GLOK){ GL.sync(); GL.kick(); } applyFlat(); });
$("#bFlow").addEventListener("click",()=>{ S.flow=!S.flow; syncDock(); if(GLOK) GL.setFlow(S.flow); });
$("#bEnv").addEventListener("change",e=>{ if(GLOK){ GL.setEnv(e.target.value); GL.kick(); } });
$("#bLivery").addEventListener("change",e=>{ S.livery=e.target.value; if(GLOK){ GL.sync(); GL.kick(); } });
/* (R031) the viewer's quality: «تلقائي» (auto: by the device, stepping down when it cannot keep up) or a level kept as picked (052 GL.quality) */
$("#bQual").addEventListener("change",e=>{ if(GLOK){ GL.quality(e.target.value); GL.kick(); } });
ilExtra([["خلفية فاتحة","Light backdrop"],["جودة العرض","Display quality"],["تلقائي","Auto"],["عالية","High"],["متوسطة","Medium"],["منخفضة","Low"]]);
$("#bReset").addEventListener("click",()=>{ if(GLOK) GL.reset(); $("#bView").value="three"; });
$("#bPlayAll").addEventListener("click",()=>{
  if(!GLOK) return;
  S.playAll=!S.playAll; Object.keys(ANIM).forEach(id=>GL.setPlay(id,S.playAll));
  syncDock(); if(S.sel) animUI(); engUI(); GL.kick();
});
$("#bView").addEventListener("change",e=>{
  if(!GLOK) return;
  if(e.target.value==="engine") GL.focus(engIds(), engXR()); else GL.setView(e.target.value);
  GL.kick();
});
function fsOn(){ return $view.classList.contains("fsx"); }
function fsSet(on){
  if(on){ $view.classList.add("fsx"); document.body.style.overflow="hidden"; try{ const p=$view.requestFullscreen&&$view.requestFullscreen(); if(p&&p.catch) p.catch(()=>{}); }catch(e){} }
  else { $view.classList.remove("fsx"); document.body.style.overflow=""; try{ if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); }catch(e){} }
  $("#bFull .bl").textContent = on ? "خروج من ملء الشاشة" : "ملء الشاشة"; $("#bFull").title=$("#bFull .bl").textContent;
  if(GLOK) GL.kick();
}
$("#bFull").addEventListener("click",()=>fsSet(!fsOn()));
document.addEventListener("fullscreenchange",()=>{ if(!document.fullscreenElement && fsOn()) fsSet(false); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape" && fsOn()) fsSet(false); });
/* the dock is one row that must fit the 3D view: where its labels make it wider than the view (English at 1280 px beside the parts
   list: «Reset view» stuck out at one end and «To notebook» was cut at the other), the labels of «ملء الشاشة» and «إلى الدفتر» go
   first (.tight), then every label (.tight2). The buttons keep their icons, titles and screen-reader names; where the row fits
   (Arabic at 1280, every phone), nothing changes. Measured again when the view, the language or a label changes */
(function(){
  const d=document.querySelector(".view .dock"); if(!d) return;
  let raf=0;
  const over=()=>d.scrollWidth>d.clientWidth+1;
  const fit=()=>{ raf=0; d.classList.remove("tight","tight2"); if(!over()) return; d.classList.add("tight"); if(over()) d.classList.add("tight2"); };
  const q=()=>{ if(!raf) raf=requestAnimationFrame(fit); };
  window.addEventListener("resize",q); document.addEventListener("il-lang",q);
  try{ new ResizeObserver(q).observe(d.parentElement); }catch(e){}
  try{ new MutationObserver(q).observe(d,{subtree:true,childList:true,characterData:true}); }catch(e){}   /* the English layer rewrites the labels after "il-lang" */
  q();
})();
