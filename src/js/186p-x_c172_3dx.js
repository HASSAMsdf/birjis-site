/* ---------- Cessna 172: the 3D extras of the app's viewer (prefix c7x; PLAN phase E) ----------
   The /c172/ viewer's extras (site/v2/viewer/main.js) ported to the app's own viewer (052, three r128), for the Cessna only:
     E1 the engine lab: the IO-360 alone, enlarged, its casing see-through, the crankshaft turning, the camshaft at half its speed,
        the pistons and rods driven from the model's cylinders (C7M.CYL);
     E2 the cutaway: one upright clipping plane along the fuselage cuts the shell (paint, stripes, glass) away on the camera's side, the
        cut faces tinted, the inside shown and pickable through the cut (052 hitId), with a slider for where it cuts;
   Its controls are a row of «المزيد» (#uiMore, the dock's own menu), drawn only while the Cessna is on screen with 3D: the dock of the
   A380, 747 and 737 is the same markup as before. A box over the view (#c7xBox) says what is on and closes it. Every mode ends when
   the aircraft changes, when the flight borrows the model (GL.lend) and on «إعادة الضبط». */
const C7X={lab:false,a:0,B:null,cut:false,cutV:50,side:1,plane:null,cutM:null};
const C7X_TXT={
  row:["أدوات سيسنا ثلاثية الأبعاد","Cessna 3D tools"],
  lab:["مختبر المحرك","Engine lab"],
  labN:["مختبر المحرك: المحرك وحده مكبَّراً وغطاؤه شفاف. عمود المرفق يدور، وعمود الكامات بنصف سرعته، والمكابس وأذرع التوصيل تتبعه.","Engine lab: the engine alone, enlarged, its casing see-through. The crankshaft turns, the camshaft at half its speed, and the pistons and connecting rods follow it."],
  labX:["أغلق المختبر","Close the lab"],
  cut:["مقطع","Cutaway"],
  cutN:["مقطع: نصف قشرة الطائرة القريب منك مقطوع لترى ما بداخلها، ووجه القطع ملوَّن. اضغط على أي قطعة داخلها لتفتح بطاقتها.","Cutaway: the half of the aircraft's skin nearest you is cut away to show what is inside, and the cut face is coloured. Tap any part inside to open its card."],
  cutR:["موضع المقطع","Cut position"],
  cutX:["أغلق المقطع","Close the cutaway"]};
c7Extra(Object.keys(C7X_TXT).map(k=>C7X_TXT[k]));
/* the lab as the /c172/ viewer shows it: the engine scaled 3.2 times, its origin (the crank's axis) raised from y 1.05 to 1.2, the
   crank at 3 rad/s (0.6 with reduced motion), the casing parts see-through. The moving parts follow the drawn crank itself: each
   cylinder's crank throw is read from the crankshaft mesh (C7M.CYL gives the cylinder's place and side), its piston slides with the
   throw's sideways travel and its rod swings in the plane of the throw, so the two pistons of a pair move out and in together (they
   balance each other, as the tour says); the camshaft turns about its own line at half the crank's speed */
const C7X_LAB={k:3.2,lift:1.2-1.05,w:3,wr:0.6,glass:0.22,
  case:["crankcase","cylinder_assembly","rocker_box_cover","intercylinder_baffle","oil_sump_screen","accessory_housing"]};
const c7xOn=()=>typeof GLOK!=="undefined"&&GLOK&&typeof S!=="undefined"&&S.ac==="c172"&&!!GL&&!!GL.dbg()&&GL.dbg().key==="c172";
/* the engine's meshes and the lab's pivots, worked out once per build from the meshes themselves (app axes: the model's +X forward is
   −z, its +Z right is +x): the crank and the camshaft turn about their centre lines (along −z); each piston and rod is matched to its
   cylinder by where it sits from the crank; each throw is the middle of the crank's vertices at that cylinder, off the axis */
function c7xLabPrep(B){
  if(B.c7Lab!==undefined) return B.c7Lab;
  const T=THREE, P=PARTS.c7_engine_io360, ids=["c7_engine_io360"].concat((P&&P.kids)||[]);
  const box=m=>{ if(!m.geometry.boundingBox) m.geometry.computeBoundingBox(); return m.geometry.boundingBox; };
  const ctr=m=>box(m).getCenter(new T.Vector3());
  const own=id=>(B.byId[id]||[]).filter(m=>m.parent===B.root);
  const crank=own("c7_crankshaft")[0], cam=own("c7_camshaft")[0], CYL=typeof C7M!=="undefined"&&C7M.CYL;
  if(!crank||!cam||!CYL||!CYL.length) return (B.c7Lab=null);
  const c=ctr(crank), mv=new Map(), cyl=m=>{ const p=ctr(m), side=p.x>=c.x?1:-1, fx=c.z-p.z; let best=-1, bd=1/0;
    CYL.forEach((q,i)=>{ if(q[1]!==side) return; const d=Math.abs(q[0]-fx); if(d<bd){ bd=d; best=i; } }); return best; };
  /* the throws: the crank's vertices within half a cylinder gap of each cylinder's place along the axis */
  const pos=crank.geometry.attributes.position, gap=CYL.length>1?Math.abs(CYL[1][0]-CYL[0][0])/2:0.05, thr=CYL.map(q=>{ const z=c.z-q[0], t=new T.Vector3(); let n=0;
    for(let i=0;i<pos.count;i++){ if(Math.abs(pos.getZ(i)-z)<gap){ t.x+=pos.getX(i); t.y+=pos.getY(i); n++; } }
    if(!n) return null; t.divideScalar(n); t.x-=c.x; t.y-=c.y; t.z=0; return t.lengthSq()>1e-8?t:null; });
  if(thr.some(t=>!t)) return (B.c7Lab=null);
  mv.set(crank,{k:"crank",c}); mv.set(cam,{k:"cam",c:ctr(cam)});
  own("c7_piston_rings").forEach(m=>{ const i=cyl(m); if(i>=0) mv.set(m,{k:"pis",i}); });
  own("c7_connecting_rod").forEach(m=>{ const i=cyl(m); if(i<0) return; const b=box(m), L=b.max.x-b.min.x, s=CYL[i][1];
    mv.set(m,{k:"rod",i,s,L,o:new T.Vector3(s>0?b.max.x:b.min.x,(b.min.y+b.max.y)/2,(b.min.z+b.max.z)/2)}); });   /* o: the rod's outer end, at the piston */
  const glass=new Set(C7X_LAB.case.map(id=>"c7_"+id)), iso=new Set(ids.filter(id=>!glass.has(id))), ghost={};
  glass.forEach(id=>{ ghost[id]=C7X_LAB.glass; });
  return (B.c7Lab={set:new Set(ids),iso,ghost,mv,c,thr,to:new T.Vector3(0,c.y+C7X_LAB.lift,0),ax:new T.Vector3(0,0,-1),ax2:new T.Vector3(0,0,1),
    q:new T.Quaternion(),qc:new T.Quaternion(),p:new T.Vector3(),v:new T.Vector3(),ids});
}
/* once a frame, after 052's moveParts has placed every part (B.c7Post): the lab hides what is not the engine and moves the engine */
function c7xLabStep(B,dt){
  const L=B.c7Lab; if(!C7X.lab||C7X.B!==B||!L) return false;
  C7X.a+=dt*(reduced()?C7X_LAB.wr:C7X_LAB.w);
  const a=C7X.a, K=C7X_LAB.k, q=L.q, p=L.p, v=L.v;
  L.qc.setFromAxisAngle(L.ax,a);
  B.root.children.forEach(m=>{ const u=m.userData; if(!u||!u.id) return;
    if(!L.set.has(u.id)){ if(m.visible){ m.visible=false; u.c7hid=true; } return; }
    const r=L.mv.get(m); q.set(0,0,0,1); p.set(0,0,0);
    if(r){
      if(r.k==="crank"||r.k==="cam"){ q.setFromAxisAngle(L.ax,r.k==="crank"?a:a/2); p.copy(r.c).sub(v.copy(r.c).applyQuaternion(q)); }   /* the camshaft at half the crank's speed */
      else { const t=v.copy(L.thr[r.i]).applyQuaternion(L.qc), dx=t.x;   /* the throw now: the piston and the rod's outer end slide with its sideways part */
        if(r.k==="rod"){ const sn=Math.max(-1,Math.min(1,-t.y/(r.s*r.L))); q.setFromAxisAngle(L.ax2,Math.asin(sn)); p.copy(r.o).sub(v.copy(r.o).applyQuaternion(q)); }   /* its inner end follows the throw up and down */
        p.x+=dx; }
    }
    m.quaternion.copy(q); m.scale.set(K,K,K); m.position.copy(p).sub(L.c).multiplyScalar(K).add(L.to);
  });
  return true;
}
function c7xLab(on){
  on=!!on&&c7xOn();
  if(on===C7X.lab) return;
  if(on){ const B=GL.dbg(), L=c7xLabPrep(B); if(!L) return; if(C7X.cut) c7xCut(false);
    C7X.lab=true; C7X.B=B; B.c7Post=function(sec,dt){ return c7xLabStep(this,dt); };
    GL.sync(); GL.pose(); GL.focus(L.ids,null,true); GL.kick(); }   /* tight: the phone's wider minimum would leave the engine small */
  else { const B=C7X.B; C7X.lab=false;
    if(B){ B.root.children.forEach(m=>{ const u=m.userData; if(u&&u.c7hid){ m.visible=true; u.c7hid=false; } }); }   /* moveParts puts every part back on the next frame */
    if(GLOK&&GL.dbg()===B){ GL.sync(); GL.reset(); GL.kick(); } }
  c7xUI();
}
/* the page state the viewer draws (179 glState): in the lab the engine's internal parts show without X-ray, the rest of the aircraft
   fades out (the frame step then hides it), the casing is see-through; in the cutaway every internal part shows */
(function(){
  const o=glState;
  glState=function(){ const s=o(); if(S.ac!=="c172") return s;
    if(C7X.cut) s.intOn=true;   /* the cutaway: the inside shows through the cut */
    if(!C7X.lab) return s;
    const L=C7X.B&&C7X.B.c7Lab; if(L){ s.intOn=true; s.isolate=L.iso; s.ghost=L.ghost; } return s; };
})();
/* E2 the cutaway, as the /c172/ viewer cuts: the shell materials (the paint, both stripes and the glass) clipped by one upright plane
   along the fuselage, their back faces (the inside of the cut) drawn in one flat colour, the internal parts shown and pickable. The
   plane cuts away the half on the camera's side when it is turned on (from the default view the right half, as on /c172/), and the
   slider moves it as the viewer's does: −0.7 + v/100 × 1.6 from the centre line towards the camera, 50 by default. Only these
   materials carry the plane and only the app's viewer honours it (GL.setClip): the flight's renderer and the airliners never do */
const C7X_CUT={k0:-0.7,dk:1.6,shell:/^(skin|wing|stripe|acc|glass)$/};
const c7xCutK=()=>C7X_CUT.k0+C7X.cutV/100*C7X_CUT.dk;
function c7xCutTint(sh){ sh.fragmentShader=sh.fragmentShader.replace("#include <dithering_fragment>","#include <dithering_fragment>\n if(!gl_FrontFacing) gl_FragColor.rgb=vec3(1.0,0.62,0.2)*0.55;"); }
function c7xCut(on){
  on=!!on&&c7xOn();
  if(on===C7X.cut) return;
  if(on){ if(C7X.lab) c7xLab(false);
    const B=GL.dbg(), cs=GL.camState(), s=Math.sin(cs.theta)>=0?1:-1;   /* the camera's side: x = r sin φ sin θ from the target */
    const pl=C7X.plane||(C7X.plane=new THREE.Plane(new THREE.Vector3(-1,0,0),0));
    C7X.side=s; pl.normal.set(-s,0,0); pl.constant=c7xCutK();   /* kept: s·x ≤ k */
    const M=B.mats.filter(m=>m.userData&&m.userData.layer==="ext"&&C7X_CUT.shell.test(m.userData.mk));
    M.forEach(m=>{ m.clippingPlanes=[pl]; m.clipShadows=true; m.onBeforeCompile=c7xCutTint; m.needsUpdate=true; });
    C7X.cut=true; C7X.cutM=M; GL.setClip(true); GL.sync(); GL.kick(); }
  else { C7X.cut=false;
    (C7X.cutM||[]).forEach(m=>{ m.clippingPlanes=null; m.clipShadows=false; delete m.onBeforeCompile; m.needsUpdate=true; });   /* the prototype's empty hook again */
    C7X.cutM=null; if(GL){ GL.setClip(false); if(GLOK){ GL.sync(); GL.kick(); } } }
  c7xUI();
}
/* every mode off (the aircraft changed, the flight borrows the model, «إعادة الضبط») */
function c7xOff(){ if(C7X.lab) c7xLab(false); if(C7X.cut) c7xCut(false); }
/* the row in «المزيد» and the box over the view, drawn for the Cessna with 3D only */
const C7X_IC={lab:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',
  cut:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16"/><path d="M14.5 8h3M14.5 12h3M14.5 16h3" stroke-width="1.5"/></svg>'};
function c7xUI(){
  const more=document.getElementById("uiMore"), view=document.getElementById("view"); if(!more||!view) return;
  let row=document.getElementById("c7xRow"), box=document.getElementById("c7xBox");
  if(!c7xOn()){ if(row) row.remove(); if(box) box.remove(); more.classList.remove("c7x"); return; }
  if(!row){ more.insertAdjacentHTML("afterbegin",`<div class="uiMrow c7xRow" id="c7xRow" role="group" aria-label="${C7X_TXT.row[0]}">`
      +`<button type="button" id="bLab" aria-pressed="false" title="${C7X_TXT.lab[0]}">${C7X_IC.lab}<span class="bl">${C7X_TXT.lab[0]}</span></button>`
      +`<button type="button" id="bCut" aria-pressed="false" title="${C7X_TXT.cut[0]}">${C7X_IC.cut}<span class="bl">${C7X_TXT.cut[0]}</span></button></div>`);
    row=document.getElementById("c7xRow"); more.classList.add("c7x"); }
  if(!box){ view.insertAdjacentHTML("beforeend",`<div class="c7xBox" id="c7xBox" role="status" aria-live="polite" hidden></div>`); box=document.getElementById("c7xBox"); }
  [["bLab",C7X.lab],["bCut",C7X.cut]].forEach(([id,v])=>{ const b=document.getElementById(id); if(b) b.setAttribute("aria-pressed",String(v)); });
  let h="";
  if(C7X.lab) h+=`<div class="c7xLab"><p>${C7X_TXT.labN[0]}</p><div class="c7xAct"><button type="button" class="btn" data-c7x="labx">${C7X_TXT.labX[0]}</button></div></div>`;
  if(C7X.cut) h+=`<div class="c7xCut"><p>${C7X_TXT.cutN[0]}</p><div class="c7xAct"><label class="c7xRng"><span>${C7X_TXT.cutR[0]}</span><input type="range" id="c7xCutR" min="0" max="100" step="1" value="${C7X.cutV}" dir="auto"></label>`
    +`<button type="button" class="btn" data-c7x="cutx">${C7X_TXT.cutX[0]}</button></div></div>`;
  if(box.getAttribute("data-h")!==h){ box.setAttribute("data-h",h); box.innerHTML=h; }
  box.hidden=!h;
}
const c7xMoreClose=()=>{ const m=document.getElementById("uiMore"), b=document.getElementById("uiMoreBtn"); if(m) m.hidden=true; if(b) b.setAttribute("aria-expanded","false"); };   /* a mode turned on is seen at once */
document.addEventListener("click",e=>{
  const t=e.target&&e.target.closest&&e.target.closest("#bLab,#bCut,[data-c7x]"); if(!t) return;
  if(t.id==="bLab"){ const on=!C7X.lab; c7xLab(on); if(on&&C7X.lab) c7xMoreClose(); return; }
  if(t.id==="bCut"){ const on=!C7X.cut; c7xCut(on); if(on&&C7X.cut) c7xMoreClose(); return; }
  if(t.dataset.c7x==="labx") c7xLab(false);
  else if(t.dataset.c7x==="cutx") c7xCut(false);
});
/* the slider moves the plane (the box is not drawn again while it is dragged) */
document.addEventListener("input",e=>{
  const t=e.target; if(!t||t.id!=="c7xCutR"||!C7X.cut) return;
  C7X.cutV=Math.max(0,Math.min(100,+t.value||0)); if(C7X.plane) C7X.plane.constant=c7xCutK(); if(GLOK) GL.kick();
});
/* the dock follows the aircraft (setAc and every dock change call syncDock): the row is drawn or taken away, a mode ends off the Cessna */
(function(){
  const oD=syncDock;
  syncDock=function(){ oD(); try{ if(!c7xOn()) c7xOff(); c7xUI(); }catch(e){ console.error(e); } };
  if(typeof GL!=="undefined"&&GL&&GL.lend){ const oL=GL.lend; GL.lend=function(){ try{ c7xOff(); }catch(e){ console.error(e); } return oL.apply(GL,arguments); }; }
  const r=document.getElementById("bReset"); if(r) r.addEventListener("click",()=>{ try{ c7xOff(); }catch(e){ console.error(e); } });
})();
