/* ---------- per-frame: the 3D label follows the part and the slider follows playback ---------- */
let tagT="", tagS="", tagW=0, tagH=[0,0];
document.addEventListener("il-lang",()=>{ tagT=tagS=""; });
function updateTag(){
  if(!GLOK) return;
  try{ if(typeof edLabels==="function") edLabels(); }catch(e){}   /* (ed) layout labels of a detailed part */
  if(S.sel && ANIM[meshOf(S.sel)]){ const g=GL.getAnim(meshOf(S.sel)); if(g.play){ $("#aV").value=Math.round(g.v*100); $("#aPlay").textContent="إيقاف الحركة"; } }
  if(!$("#cEng").hidden){ ENG.forEach(id=>{ const g=GL.getAnim(id); if(g.play){ const i=document.querySelector(`#eList [data-v="${id}"]`); if(i) i.value=Math.round(g.v*100); } }); }
  if(typeof c7lkTick==="function") c7lkTick();
  if(!S.sel||(typeof c7lkOn==="function"&&c7lkOn())){ $tag.hidden=true; return; }
  const pm=meshOf(S.sel), lv=pm!==S.sel?partLoc(S.sel):null;
  let ev=null;   /* (v32) a part with several instances (engines, gear legs): the name sits on the instance whose name chips are shown, not between them */
  if(!lv&&pm===S.sel&&typeof edHas==="function"&&edHas(S.sel)&&ED[S.sel].lab&&typeof edInstances==="function"){ const B=GL.dbg(), its=B.key==="b737"?null:edInstances(B,S.sel);
    if(its&&its.length>1&&typeof edLabelInst==="function"){ try{ const it=edLabelInst(B,S.sel,its), L=ED[S.sel].lab(it.K); if(L&&L.length){ const q=it.tp(L[0][2]); ev=edV(q[0],q[1]+0.25,q[2]); } }catch(e){} } }
  if(!lv&&!ev){ const f=GL.dbg().c7At; if(f) ev=f(S.sel); }   /* (c7) a small part with two pieces or more: the name stands on the piece the camera went to, not half way between them, and goes with it when it is taken out, spread apart or in the engine lab */
  const p=lv?GL.projectPoint(lv):ev?GL.projectPoint(ev):GL.project(pm==="engine"?ENG:(partGrp(pm)||pm));
  const W=$gl.clientWidth;
  if(!p||!p.ok||p.x<0||p.x>W||p.y<0||p.y>$gl.clientHeight){ $tag.hidden=true; return; }
  const nm=PARTS[S.sel].ar; $tag.hidden=false;
  if(tagT!==nm){ $tag.textContent=nm; tagT=nm; }
  const tx=$tag.textContent; if(tagS!==tx||tagW!==W){ $tag.style.left="0"; tagS=tx; tagW=W; tagH=[$tag.offsetWidth/2,$tag.offsetHeight]; }   /* measured once for a name (and once more when it is translated), not in every frame */
  const x=tagH[0]*2+12>W?W/2:Math.min(W-tagH[0]-6,Math.max(tagH[0]+6,p.x)), a=Math.max(0,tagH[0]-14);   /* the whole name stays inside the picture; its point still shows the part */
  $tag.style.left=x+"px"; $tag.style.top=Math.max(tagH[1]+18,p.y)+"px"; $tag.style.setProperty("--ax",Math.max(-a,Math.min(a,p.x-x))+"px");
}
