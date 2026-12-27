/* ---------- the lessons' motion blocks in the app (tools/SPEC.md) ----------
   render.mjs writes a `motion` block as a figure with its steps; C7MO (186q, made from site/v2/motion) turns it into a stage with a scrub
   slider. Here: mounting it in the open lesson, the facts and colours it draws with, and the 3D scenes, drawn by the page's one renderer
   (GL.paintTo, 052) from copies of the Cessna's meshes that share its geometry, so the 3D view's own state is never touched. */
const MO3={air:null,prop:{}};
/* model axes (+x nose, +y up, +z right wing; metres) -> the app's (nose to -z) */
function mo3V(a){ return new THREE.Vector3(a[2],a[1],-a[0]); }
function mo3Lights(sc){ const h=new THREE.HemisphereLight(0xffffff,0x5a6068,0.72), k=new THREE.DirectionalLight(0xffffff,0.95), f=new THREE.DirectionalLight(0xdfe8ff,0.35); k.position.set(-6,10,8); f.position.set(8,3,-6); sc.add(h,k,f); }
/* the Cessna for the scenes: one mesh per mesh of the 3D view, the same geometry, its own materials (solid, ghost, lit) */
function mo3Air(B){
  if(MO3.air&&MO3.air.B===B) return MO3.air;
  const sc=new THREE.Scene(), cam=new THREE.PerspectiveCamera(30,1.6,0.05,200), A={B,sc,cam,ms:[],mats:{}}; mo3Lights(sc); B.root.updateMatrixWorld(true);
  B.root.children.forEach(m=>{ const u=m.userData; if(!m.isMesh||!u||!u.id||!m.geometry) return;
    const q=new THREE.Mesh(m.geometry,m.material); q.matrixAutoUpdate=true; sc.add(q); A.ms.push({q,u,m0:m.material,id:u.id.replace(/^c7_/,""),P:u.P||[0,0,0]}); });
  return MO3.air=A;
}
function mo3Mat(A,m0,how){ const k=m0.uuid+"|"+how; let m=A.mats[k]; if(m) return m; m=m0.clone(); m.envMap=null; m.userData={}; m.clippingPlanes=null; m.clipShadows=false; if(m.emissive) m.emissive.setRGB(0,0,0);   /* neither the cutaway nor the highlight of the 3D view */
  if(m0.userData.base) try{ m.color.set(m0.userData.base); }catch(e){}
  if(how==="ghost"){ m.transparent=true; m.opacity=0.13; m.depthWrite=false; } else { m.transparent=false; m.opacity=1; m.depthWrite=true; }
  if(how[0]==="#"){ m.color.set(how); m.emissive&&m.emissive.set(how); m.emissiveIntensity=0.1; }
  return A.mats[k]=m; }
/* one picture of the aircraft. v (the scene's view(p)): anim {part: 0..1} on the app's own hinge ranges, move {part: [x,y,z] metres}, explode 0..1,
   only [parts] or null, ghost [parts] or "rest" (all that is not in solid), solid [parts], glow {part: colour}, cam {fit:[parts], side "R"|"L", dir:[x,y,z], k} */
function mo3Pose(A,v){
  const DEG=Math.PI/180, L=A.B.c.L, ex=v.explode||0, an=v.anim||{}, mv=v.move||{}, only=v.only?new Set(v.only):null, solid=new Set(v.solid||[]), gh=v.ghost==="rest"?null:new Set(v.ghost||[]), glow=v.glow||{}, ax=new THREE.Vector3();
  A.ms.forEach(e=>{ const u=e.u, q=e.q, id=e.id, tid=u.turn?u.turn.slice(3):id, D=ANIM[u.turn||u.id], dep=u.layer==="int";
    q.visible=only?only.has(id)||solid.has(id)||(!!gh&&gh.has(id)):!dep||solid.has(id)||!!glow[id]; if(!q.visible){ q.position.set(e.P[0],e.P[1],e.P[2]); q.quaternion.identity(); return; }   /* at rest, for the box of a part that is framed and not drawn */
    const ghost=gh?gh.has(id):!solid.has(id)&&!glow[id]; q.material=mo3Mat(A,e.m0,glow[id]||(ghost?"ghost":"solid")); q.renderOrder=ghost?2:0;
    const s=u.mirror?-1:1, d=u.dir||[0,0,0]; q.position.set(e.P[0]+s*d[0]*ex*L,e.P[1]+d[1]*ex*L,e.P[2]+d[2]*ex*L); q.quaternion.identity();
    if(mv[id]){ const w=mo3V(mv[id]); q.position.add(w); }
    if(D&&D.t==="rot"&&an[id]!=null){ let a=(D.a[0]+(D.a[1]-D.a[0])*an[id])*DEG; if(u.axis){ ax.set(u.axis[0],u.axis[1],u.axis[2]); q.quaternion.setFromAxisAngle(ax,a*(u.mirror?(D.diff?1:-1):1)); } else { ax.set(D.ax==="x"?1:0,D.ax==="y"?1:0,D.ax==="z"?1:0); q.quaternion.setFromAxisAngle(ax,a); } }
    else if(D&&D.t==="spin"&&an[tid]!=null){ ax.set(0,0,1); q.quaternion.setFromAxisAngle(ax,an[tid]*Math.PI*2); }   /* the blade tips and the spinner with the propeller */
    });
  A.sc.updateMatrixWorld(true);
}
function mo3Box(A,ids,side){ const b=new THREE.Box3(), t=new THREE.Box3(), set=new Set(ids); A.ms.forEach(e=>{ if(!set.has(e.id)) return; const g=e.q.geometry; if(!g.boundingBox) g.computeBoundingBox(); t.copy(g.boundingBox).applyMatrix4(e.q.matrixWorld);
    const x=(t.min.x+t.max.x)/2; if(side==="R"&&x<-0.05||side==="L"&&x>0.05) return; b.union(t); }); return b; }
/* the camera: looks at a box's centre from a direction, so far that the box fills the stage whatever its shape */
function mo3Cam(cam,ctr,size,dir,k,W,H){ cam.aspect=W/H; const half=Math.tan(cam.fov*Math.PI/360), r=Math.max(size.y/2/half,Math.max(size.x,size.z)/2/half/cam.aspect,size.length()*0.42/half/Math.max(1,cam.aspect))*(k||1.1);
  cam.position.copy(ctr).addScaledVector(dir.normalize(),r+Math.min(size.x,size.z)/2); cam.near=Math.max(0.02,r/60); cam.far=r*12+40; cam.up.set(0,1,0); cam.lookAt(ctr); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
const MO_GL={
  /* true drawn, "wait" the 3D view is still starting, "lost" its context is gone for a moment, false no 3D on this device */
  paint(g,W,H,s,p,C,env){
    if(typeof THREE==="undefined"||typeof GL==="undefined"||!GLOK) return false; const B=GL.dbg&&GL.dbg(); if(GL.lost&&GL.lost()) return "lost"; if(!B||!B.c7) return "wait";
    let sc, cam, at; const W0=W, H0=H, bx=s.rect?s.rect(W,H):[0,0,W,H]; W=bx[2]; H=bx[3];   /* the part of the stage the 3D picture takes (the rest is the scene's own drawing) */
    if(s.three==="aircraft"){ const A=mo3Air(B), v=s.view(p,C); mo3Pose(A,v); sc=A.sc; cam=A.cam; cam.fov=v.cam.fov||30;
      if(!A.fit) A.fit={}; const key=s.id+"|"+(v.cam.key||""); let F=A.fit[key]; if(!F){ const b=mo3Box(A,v.cam.fit,v.cam.side); F=A.fit[key]={c:b.getCenter(new THREE.Vector3()),s:b.getSize(new THREE.Vector3())}; }   /* framed once, at the first pose seen from p = 0: the picture does not swim while the part moves */
      mo3Cam(cam,F.c,F.s,mo3V(v.cam.dir),v.cam.k,W,H);
      at=(id,side)=>{ const b=mo3Box(A,[id],side); return b.isEmpty()?null:b.getCenter(new THREE.Vector3()); }; }
    else { let R=MO3.prop[s.id]; if(!R){ sc=new THREE.Scene(); mo3Lights(sc); const o=s.build(THREE); sc.add(o.root); R=MO3.prop[s.id]={sc,cam:new THREE.PerspectiveCamera(30,1.6,0.01,100),o}; }
      sc=R.sc; cam=R.cam; const v=s.pose(R.o,p); sc.updateMatrixWorld(true); cam.fov=v.fov||30; cam.aspect=W/H; const t=new THREE.Vector3().fromArray(v.target), k=Math.max(1,1.6/cam.aspect); cam.position.fromArray(v.pos).sub(t).multiplyScalar(k).add(t); cam.near=0.01; cam.far=60; cam.up.set(0,1,0); cam.lookAt(t); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      at=id=>{ const o=R.o.at&&R.o.at[id]; return o?o.getWorldPosition(new THREE.Vector3()):null; }; }
    g.save(); g.translate(bx[0],bx[1]); const okp=GL.paintTo(g,W,H,env.dpr||1,sc,cam); g.restore(); if(!okp) return "wait";
    if(s.over){ const e=Object.assign({},env,{at:(id,side)=>{ const q=at(id,side); if(!q) return null; q.project(cam); return [bx[0]+(q.x+1)/2*W,bx[1]+(1-q.y)/2*H]; }}); s.over(g,W0,H0,p,C,e); }
    return true;
  }
};
/* the player (C7MO_SRC) and each scene (C7MO_SC) are texts in the page (186q) until a lesson that shows them is opened; in the open Claude copy
   a scene comes with its module's words (BJ_MO, tools/pages/review_book.mjs) */
function moStart(figs){
  const run=t=>{ const e=document.createElement("script"); e.textContent=t; document.head.appendChild(e); e.remove(); };
  if(typeof C7MO==="undefined"){ if(typeof C7MO_SRC!=="string") return false; run(C7MO_SRC); if(typeof C7MO==="undefined") return false; }
  figs.forEach(f=>{ const id=f.getAttribute("data-motion"), t=C7MO.SCENES[id]?"":(window.BJ_MO||{})[id]||(typeof C7MO_SC!=="undefined"&&C7MO_SC[id])||""; if(t) run(t); });
  return true;
}
function moMount(){
  if(!LRN.el) return; if(typeof C7MO!=="undefined") C7MO.sweep(); const figs=LRN.el.querySelectorAll("figure[data-motion]"); if(!figs.length||!moStart(figs)) return;
  const F=(typeof C7D!=="undefined"&&C7D.facts)||{}, en=c7En();
  C7MO.mountAll(LRN.el,{scenes:C7MO.SCENES,lang:en?"en":"ar",gl:MO_GL,colours:()=>{ const c=lrnColors(); c.caution=(getComputedStyle(document.documentElement).getPropertyValue("--warn")||"").trim()||c.accent; return c; },
    fact:k=>{ const f=F[k]; return f&&f.status==="verified"?C7R.factText(f,en):""; }});
}
(function(){ const o=lrnOpen; lrnOpen=function(b,i,s){ const r=o(b,i,s); try{ moMount(); }catch(e){ console.error(e); } return r; };
  const q=lrnStop; lrnStop=function(){ q(); try{ if(typeof C7MO!=="undefined") setTimeout(C7MO.sweep,0); }catch(e){} }; })();
