/* ---------- aircraft and search ---------- */
function setAc(ac){
  acSoftCancel(ac);   /* (c7) a direct choice of another aircraft drops a Cessna still waiting for its outside's file (setAcSoft, below) */
  if(typeof acOvrApply==="function") acOvrApply(ac);   /* (v30) aircraft-specific card wording */
  S.ac=ac; S.pull=new Set(); S.exT=0; S.ex=0; S.playAll=false; $("#bView").value="three";
  if(GLOK && S.sel) GL.setPlay(meshOf(S.sel),false);
  $$(".top .seg button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.ac===ac)); hudUpdate();
  if(GLOK){ GL.setAircraft(ac); GL.kick(); }
  if(S.sel && !partVisible(S.sel)) clearSel();
  else if(S.sel){ showCard(S.sel); if(GLOK) focusSel(S.sel,false); }
  applyFlat(); renderTab(); syncDock();
}
/* (v36) a click on another aircraft: if its model is not built yet (about a second on a phone, all on the main thread) the loading poster is painted first, then the build runs */
let glShown=false, glLostT=0;
function glFirstFrame(){ if(glShown||glFirstFrame.hold) return; glShown=true;   /* hold: the poster stays over the frames still drawn (the Cessna's outside on its way, setAcSoft) */
  const p=document.getElementById("glPoster"); if(p) p.hidden=true; $view.removeAttribute("aria-busy"); }
function glPoster(on,txt){ const p=document.getElementById("glPoster"); if(!p) return; if(txt){ const t=document.getElementById("glPosterT"); if(t) t.textContent=txt; } p.hidden=!on; if(on){ glShown=false; $view.setAttribute("aria-busy","true"); } }
function glLostUI(lost){
  clearTimeout(glLostT); const b=document.getElementById("glPosterBtn");
  if(lost){ glPoster(true,"توقّف عرض المجسّم مؤقتاً (ضغط على ذاكرة الجهاز). جارٍ الاستعادة…"); glLostT=setTimeout(()=>{ try{ if(GL.lost()&&b) b.hidden=false; }catch(e){} },4000); }
  else { if(b) b.hidden=true; glPoster(true,"جارٍ تجهيز المجسّم…"); try{ GL.kick(); }catch(e){} }
}
function setAcSoft(ac,then){   /* then: what to do once the aircraft is set (open one of its parts) */
  setAcSoft.want=ac; glFirstFrame.hold=false;
  /* (c7) the Cessna's trial outside is its own file on the site (186j c7ShellLoad): the poster shows while it comes (held over the frames
     of the aircraft still drawn behind it), then the build runs as below, unless another aircraft was asked for meanwhile (here, by a
     direct setAc or by a flight: acSoftCancel) or a flight took the viewer */
  if(ac==="c172"&&GLOK&&typeof c7ShellPending==="function"&&c7ShellPending()){
    $$(".top .seg button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.ac===ac)); glPoster(true,"جارٍ تجهيز المجسّم…"); glFirstFrame.hold=true;
    c7ShellLoad().then(()=>{ if(setAcSoft.want!==ac) return;
      if(typeof FLY!=="undefined"&&FLY&&(FLY.on||FLY.starting)){ acSoftCancel(S.ac,true); return; }
      glFirstFrame.hold=false; setAcSoft(ac,then); }); return;
  }
  if(ac===S.ac||!GLOK||(typeof GL.hasBuild==="function"&&GL.hasBuild(ac))){ setAc(ac); if(then) then(); return; }
  $$(".top .seg button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.ac===ac));
  glPoster(true,"جارٍ تجهيز المجسّم…");
  requestAnimationFrame(()=>setTimeout(()=>{ try{ setAc(ac); if(then) then(); }catch(e){ console.error(e); glFirstFrame(); } },20));
}
/* (c7) the Cessna asked for by setAcSoft and still waiting for its outside's file, and another aircraft chosen meanwhile by a direct setAc
   (the section cards, an AI link, the MCDU) or by a flight (flyStart, 167): that one wins. The Cessna's late answer no longer takes the app
   back, the poster held over the old aircraft is let go (the next frame hides it) and the header buttons show the aircraft on screen */
function acSoftCancel(ac,force){
  if(setAcSoft.want===undefined||(setAcSoft.want===ac&&!force)) return;
  setAcSoft.want=ac; if(!glFirstFrame.hold) return; glFirstFrame.hold=false;
  $$(".top .seg button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.ac===ac)); try{ if(GLOK) GL.kick(); }catch(e){}
}
$$(".seg button").forEach(b=>b.addEventListener("click",()=>setAcSoft(b.dataset.ac)));
/* the header search box and the library's own search box share one query (x_ui_parts.js) */
$("#q").addEventListener("input",e=>{ uiSetQ(e.target.value); });
$("#q").addEventListener("keydown",e=>{
  if(e.key!=="Enter") return;
  const first = uiFirst();
  if(first) select(first);
});
function matchQ(id){
  if(!partVisible(id)) return false;
  if(!UIP.q) return true;
  const r=uiIndex().by[id]; return !!(r && uiScore(r,uiToks(UIP.q)));
}
