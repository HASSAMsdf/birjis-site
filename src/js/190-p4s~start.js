/* ---------- start ---------- */
function no3d(){
  GLOK=false; { const p=document.getElementById("glPoster"); if(p) p.hidden=true; }
  $gl.hidden=true; $flat.hidden=false;
  $("#hint").textContent="اضغط على أي جزء";
  ["#bFlow","#bLivery","#bReset","#bExplode","#bPlayAll","#bView","#bEnv"].forEach(s=>$(s).disabled=true);
  $("#cPull").hidden=true; $("#cAnim").hidden=true; $("#cEng").hidden=true;
}
if(GLOK){
  try{
    $gl.hidden=false;
    GL.init($gl,{
      pick:id=>select(id),
      hover:()=>{ if(GLOK) GL.sync(); },
      fail:()=>{ no3d(); applyFlat(); },
      getState:glState,
      frame:()=>{ glFirstFrame(); updateTag(); },
      lost:glLostUI
    });
    GL.lazyHangar(true); GL.setAircraft(S.ac); GL.lazyHangar(false);   /* (v36) boot builds only what the Home stage shows; the hangar follows while the page is idle (perfWarm) */
    new IntersectionObserver(es=>{ if(es[0].isIntersecting) GL.show(); else GL.hide(); }).observe($view);
    new MutationObserver(()=>{ if(GLOK) GL.recolor(); }).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{ if(GLOK) GL.recolor(); });
    perfWarm("hangar",()=>{ if(GLOK) GL.prepHangar(); },2500);
    perfWarm("ed",()=>{ if(GLOK) GL.prepEd(); },1500);
  }catch(e){ console.error(e); no3d(); }
} else no3d();
if(!GLOK) $flat.hidden=false;
function hudUpdate(){ const h=$("#hud"); if(!h) return; const g=GEO[S.ac], l=(typeof LAC!=="undefined")?LAC[S.ac]:null;
  h.innerHTML=`<span><b>${S.ac==="a380"?"AIRBUS A380-800":S.ac==="b747"?"BOEING 747-400":"BOEING 737-800"}</b></span><span>SPAN ${g.span} m</span><span>LENGTH ${g.L} m</span>${l?`<span>MTOW ${nf(l.mtow/1000,0)} t</span>`:""}`; }
try{ if(matchMedia("(max-width:640px)").matches) $("#q").placeholder="ابحث"; }catch(e){}
hudUpdate(); applyFlat(); setTab("home"); syncDock();
