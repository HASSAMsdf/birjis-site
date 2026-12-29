/* ---------- Cessna 172: the 3D extras of the app's viewer (prefix c7x; PLAN phase E) ----------
   The /c172/ viewer's extras (site/v2/viewer/main.js) ported to the app's own viewer (052, three r128), for the Cessna only:
     E1 the engine lab: the IO-360 alone, enlarged, its casing see-through, the crankshaft turning, the camshaft at half its speed,
        the pistons and rods driven from the model's cylinders (C7M.CYL);
     E2 the cutaway: one upright clipping plane along the fuselage cuts the shell (paint, stripes, glass) away on the camera's side, the
        cut faces tinted, the inside shown and pickable through the cut (052 hitId), with a slider for where it cuts;
     E3 the guided tours of site/v2/viewer/tours.js (C7D.tours, written by tools/legacy/c172_gen.mjs with their English): step by step,
        the step's parts lit and framed, a system step with the tour's parts of that system solid and the rest faded, an engine step in
        the lab, and a link to the tour's lesson in the Cessna books (186l c7OpenLesson);
     E4 the airflow of the dock's own button (#bFlow): lanes laid out from the Cessna's meshes (c7xFlow, below).
   Its controls are a row of «المزيد» (#uiMore, the dock's own menu), drawn only while the Cessna is on screen with 3D: the dock of the
   A380, 747 and 737 is the same markup as before. A box over the view (#c7xBox) says what is on and closes it: at the top on a wide
   screen, low above the dock on a phone with the model drawn above it (c7xShift). Every mode ends when
   the aircraft changes, when the flight borrows the model (GL.lend) and on «إعادة الضبط». */
const C7X={lab:false,a:0,B:null,cut:false,cutV:50,side:1,plane:null,cutM:null,tour:null,ts:null};
const C7X_TXT={
  row:["أدوات سيسنا ثلاثية الأبعاد","Cessna 3D tools"],
  lab:["مختبر المحرك","Engine lab"],
  labN:["مختبر المحرك: المحرك وحده مكبَّراً وغطاؤه شفاف. عمود المرفق يدور، وعمود الكامات بنصف سرعته، والمكابس وأذرع التوصيل تتبعه.","Engine lab: the engine alone, enlarged, its casing see-through. The crankshaft turns, the camshaft at half its speed, and the pistons and connecting rods follow it."],
  labX:["أغلق المختبر","Close the lab"],
  cut:["مقطع","Cutaway"],
  cutN:["مقطع: نصف قشرة الطائرة القريب منك مقطوع لترى ما بداخلها، ووجه القطع ملوَّن. اضغط على أي قطعة داخلها لتفتح بطاقتها.","Cutaway: the half of the aircraft's skin nearest you is cut away to show what is inside, and the cut face is coloured. Tap any part inside to open its card."],
  cutR:["موضع المقطع","Cut position"],
  cutX:["أغلق المقطع","Close the cutaway"],
  tour:["جولة موجّهة","Guided tour"],
  tourPick:["اختر جولة","Choose a tour"],
  prev:["السابق","Previous"],
  next:["التالي","Next"],
  fin:["إنهاء","Finish"],
  exit:["خروج","Exit"],
  lesson:["الدرس","Lesson"]};
c7Extra(Object.keys(C7X_TXT).map(k=>C7X_TXT[k]).concat(((typeof C7D!=="undefined"&&C7D.tours)||[]).map(t=>[t[2],t[3]])));   /* the tour titles, for the menu's options */
const c7xEsc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
/* the lab as the /c172/ viewer shows it: the engine scaled 3.2 times, its origin (the crank's axis) raised from y 1.05 to 1.2, the
   crank at 3 rad/s (0.6 with reduced motion), the casing parts see-through. The moving parts follow the drawn crank itself: each
   cylinder's crank throw is read from the crankshaft mesh (C7M.CYL gives the cylinder's place and side), its piston slides with the
   throw's sideways travel and its rod swings in the plane of the throw, so the two pistons of a pair move out and in together (they
   balance each other, as the tour says); the camshaft turns about its own line at half the crank's speed, the other way round (its gear is on the crank's
   gear). The valve gear of the cylinder that is taken apart, the idler gears and what turns with the magneto's gear stand where the model's own engine says (C7M.pose, C7M.GEARS) */
const C7X_LAB={eye:0.0193,pin:0.013,rod:["rod_cap","rod_bolt","rod_bearing","piston_pin_bushing"],pis:["piston_pin","piston_pin_plug","compression_ring","oil_control_ring"],
  gear:["intake_valve","exhaust_valve","valve_spring","valve_spring_retainer","valve_keeper","valve_rotator_cap","rocker_arm","pushrod","hydraulic_lifter"],cam:["cam_lobe","camshaft_gear"],k:3.2,lift:1.2-1.05,w:3,wr:0.6,glass:0.22,
  case:["crankcase","cylinder_assembly","rocker_box_cover","intercylinder_baffle","oil_sump_screen","accessory_housing","cylinder_barrel","cylinder_head"]};
const c7xOn=()=>typeof GLOK!=="undefined"&&GLOK&&typeof S!=="undefined"&&S.ac==="c172"&&!!GL&&!!GL.dbg()&&GL.dbg().key==="c172";
/* the engine's meshes and the lab's pivots, worked out once per build from the meshes themselves (app axes: the model's +X forward is
   −z, its +Z right is +x): the crank and the camshaft turn about their centre lines (along −z); each piston and rod is matched to its
   cylinder by where it sits from the crank; each throw is the middle of the crank's vertices at that cylinder, off the axis */
/* where a moving shape of the valve gear stands (C7M.pose), from the middle of the crank in the app's axes: the model's z is the app's x, its x the app's -z */
function c7xGear(m4,id,v,a){ const s=C7M.pose(id,v,a), T=THREE; return m4.makeRotationAxis(new T.Vector3(0,0,-1),s.q).scale(new T.Vector3(s.s,1,1)).setPosition(s.z,s.y,0); }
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
  /* the throws: the middle of each crankpin, from the crank's vertices on the pin itself (C7X_LAB.pin to each side of the cylinder's place along the axis; the cheeks begin farther out) */
  const pos=crank.geometry.attributes.position, gap=C7X_LAB.pin, thr=CYL.map(q=>{ const z=c.z-q[0], t=new T.Vector3(); let n=0;
    for(let i=0;i<pos.count;i++){ if(Math.abs(pos.getZ(i)-z)<gap){ t.x+=pos.getX(i); t.y+=pos.getY(i); n++; } }
    if(!n) return null; t.divideScalar(n); t.x-=c.x; t.y-=c.y; t.z=0; return t.lengthSq()>1e-8?t:null; });
  if(thr.some(t=>!t)) return (B.c7Lab=null);
  mv.set(crank,{k:"crank",c}); const cc=new T.Vector3(c.x,c.y+C7M.CORE.CAMY,c.z); mv.set(cam,{k:"cam",c:cc});
  own("c7_piston_rings").forEach(m=>{ const i=cyl(m); if(i>=0) mv.set(m,{k:"pis",i}); });
  /* each rod is drawn already joined to its crankpin. arm: o its small end (the box's outer end less the eye's radius, at the crankshaft's height), len from there to the crankpin, a0 its angle as drawn */
  const arm=CYL.map(()=>null);
  own("c7_connecting_rod").forEach(m=>{ const i=cyl(m); if(i<0) return; const b=box(m), s=CYL[i][1], x0=(s>0?b.max.x-C7X_LAB.eye:b.min.x+C7X_LAB.eye)-c.x, dx=thr[i].x-x0;
    arm[i]={s,x0,len:Math.hypot(dx,thr[i].y),a0:Math.atan2(thr[i].y,dx),o:new T.Vector3(c.x+x0,c.y,c.z-CYL[i][0])}; mv.set(m,{k:"rod",i}); });
  if(arm.some(x=>!x)) return (B.c7Lab=null);
  /* the small parts of the rods and pistons go along with them (the cap closes the big end) */
  const rd=new Map(); ["rod","pis"].forEach(k=>C7X_LAB[k].forEach(id=>own("c7_"+id).forEach(m=>{ const fx=c.z-ctr(m).z, i=CYL.reduce((n,q,j)=>Math.abs(q[0]-fx)<Math.abs(CYL[n][0]-fx)?j:n,0); rd.set(m,{k,i}); ids.push("c7_"+id); })));   /* by their place along the shaft: a cap lies across the shaft's line from its cylinder */
  C7X_LAB.cam.forEach(id=>own("c7_"+id).forEach(m=>rd.set(m,{k:"cam",c:cc})));
  const zv=c.z-CYL[C7M.CORE.ONE][0]; C7X_LAB.gear.forEach(id=>own("c7_"+id).forEach(m=>{ const v=ctr(m).z>zv?"i":"e"; rd.set(m,{k:"gear",id,v,in0:c7xGear(new T.Matrix4(),id,v,0).invert()}); }));   /* the intake valve and what moves it stand behind the cylinder's middle, the exhaust's before it; they are drawn as far open as they stand with the crank as drawn (in0 takes that back) */
  Object.keys(C7M.GEARS).forEach(id=>own("c7_"+id).forEach(m=>{ const g=C7M.GEARS[id]; rd.set(m,{k:"turn",r:g.r,c:new T.Vector3(c.x+(id==="idler_gear"&&ctr(m).x<c.x?-g.z:g.z),c.y+g.y,c.z)}); }));
  const glass=new Set(C7X_LAB.case.map(id=>"c7_"+id)), iso=new Set(ids.filter(id=>!glass.has(id))), ghost={};
  glass.forEach(id=>{ ghost[id]=C7X_LAB.glass; });
  return (B.c7Lab={set:new Set(ids),iso,ghost,mv,rd,arm,c,thr,to:new T.Vector3(0,c.y+C7X_LAB.lift,0),ax:new T.Vector3(0,0,-1),ax2:new T.Vector3(0,0,1),
    m4:new T.Matrix4(),q:new T.Quaternion(),qc:new T.Quaternion(),p:new T.Vector3(),v:new T.Vector3(),ids});
}
/* once a frame, after 052's moveParts has placed every part (B.c7Post): the lab hides what is not the engine and moves the engine */
function c7xLabStep(B,dt){
  const L=B.c7Lab; if(!C7X.lab||C7X.B!==B||!L) return false;
  C7X.a+=dt*(reduced()?C7X_LAB.wr:C7X_LAB.w);
  const a=C7X.a, K=C7X_LAB.k, q=L.q, p=L.p, v=L.v;
  L.qc.setFromAxisAngle(L.ax,a);
  B.root.children.forEach(m=>{ const u=m.userData; if(!u||!u.id) return;
    if(!L.set.has(u.id)){ if(m.visible){ m.visible=false; u.c7hid=true; } return; }
    const r=L.mv.get(m)||L.rd.get(m); q.set(0,0,0,1); p.set(0,0,0); let sx=1;
    if(r){
      if(r.c){ q.setFromAxisAngle(L.ax,r.k==="crank"?a:r.k==="cam"?C7M.CORE.SPIN*a/2:a*r.r); p.copy(r.c).sub(v.copy(r.c).applyQuaternion(q)); }   /* the camshaft at half the crank's speed */
      else if(r.k==="gear"){ c7xGear(L.m4,r.id,r.v,C7M.CORE.SPIN*a/2).multiply(r.in0).decompose(p,q,v); sx=v.x; v.copy(L.c); v.x*=sx; p.add(L.c).sub(v.applyQuaternion(q)); }
      else { const t=v.copy(L.thr[r.i]).applyQuaternion(L.qc), A=L.arm[r.i], x=t.x+A.s*Math.sqrt(A.len*A.len-t.y*t.y), g=Math.atan2(t.y,t.x-x)-A.a0, dx=x-A.x0;   /* the crankpin now; the small end stays on the cylinder's line, a rod's length away */
        if(r.k==="rod"){ q.setFromAxisAngle(L.ax2,g); p.copy(A.o).sub(v.copy(A.o).applyQuaternion(q)); }   /* its big end stays on the crankpin */
        p.x+=dx; }
    }
    m.quaternion.copy(q); m.scale.set(K*sx,K,K); m.position.copy(p).sub(L.c).multiplyScalar(K).add(L.to);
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
/* a part outside the engine closes the lab, as on /c172/: the lab does not draw it. So does a lesson link that names one (186j) */
function c7xLabFor(ids){ const L=C7X.lab&&C7X.B&&C7X.B.c7Lab;
  if(L&&ids.some(id=>PARTS[id]&&!(partGrp(id)||[id]).some(k=>L.set.has(k)))){ if(C7X.tour) c7xTourEnd(); c7xLab(false); } }
(function(){ const o=select; select=function(id){ c7xLabFor([id]); o.apply(this,arguments); }; })();
/* an inside part stands behind other parts from nearly every side (the oil pump behind the crankcase, the units behind the baggage wall):
   while one is chosen in the X-ray view, or a tour's step lights one, everything else fades round it. The chosen part, the parts inside it and
   the other parts of the same lesson link (S.c7With, 186j) stay solid; the faded inside parts still take a tap. Not in the cutaway or the lab */
const C7X_VEIL=0.1;
function c7xAround(s,step){
  if(C7X.cut||C7X.lab||s.isolate||s.layer!=="int") return;
  const w=S.c7With&&S.sel===S.c7With[0]?S.c7With:null, ids=step||(S.sel?(w||[S.sel]):[]);
  if(!ids.some(id=>PARTS[id]&&PARTS[id].int)) return;
  if(!C7X.veil){ C7X.veil={}; Object.keys(PARTS).forEach(id=>{ if(PARTS[id].only==="c172"&&PARTS[id].int) C7X.veil[id]=C7X_VEIL; }); }
  const B=GLOK&&GL.dbg(), on=ids.reduce((a,id)=>a.concat(partGrp(id)||[id]),[]), k=on.join();
  s.isolate=new Set(on); s.ghost=C7X.veil; s.around=true;
  if(B&&B.c7Far){ if(!B.c7FarK||B.c7FarK[0]!==k) B.c7FarK=[k,B.c7Far(on)]; s.far=B.c7FarK[1]; }   /* the inside parts well away from it are not drawn at all: less to draw, less in the way */
}
/* the page state the viewer draws (179 glState): in the lab the engine's internal parts show without X-ray, the rest of the aircraft
   fades out (the frame step then hides it), the casing is see-through; in the cutaway every internal part shows; in a tour the step's
   parts are lit (c7xTourGo works out the rest) */
(function(){
  const o=glState;
  glState=function(){ const s=o(); if(S.ac!=="c172") return s;
    if(C7X.cut) s.intOn=true;   /* the cutaway: the inside shows through the cut */
    const L=C7X.lab&&C7X.B&&C7X.B.c7Lab; if(L){ s.intOn=true; s.isolate=L.iso; s.ghost=L.ghost; }
    const T=C7X.tour&&C7X.ts; if(T){ s.grp=T.ids;   /* the step's parts lit as a picked group is */
      if(T.ghost&&L) s.ghost=T.ghost;
      else if(T.iso){ s.intOn=true; s.isolate=T.iso; s.ghost={}; }
      else if(T.int) s.layer="int"; }
    c7xAround(s,T&&!T.ghost&&!T.iso&&T.int?T.ids:null);
    return s; };
})();
/* E2 the cutaway, as the /c172/ viewer cuts: the shell materials (the paint, both stripes and the glass) clipped by one upright plane
   along the fuselage, their back faces (the inside of the cut) drawn in one flat colour, the internal parts shown and pickable. The
   plane cuts away the half on the camera's side when it is turned on (from the default view the right half, as on /c172/), and the
   slider moves it as the viewer's does: −0.7 + v/100 × 1.6 from the centre line towards the camera, 50 by default. Only these
   materials carry the plane and only the app's viewer honours it (GL.setClip): the flight's renderer and the airliners never do */
const C7X_CUT={k0:-0.7,dk:1.6,shell:/^(skin|wing|stripe|acc|glass|c7liner)$/};   /* c7liner: the cabin's inner lining, cut with the skin it lines */
const c7xCutK=()=>C7X_CUT.k0+C7X.cutV/100*C7X_CUT.dk;
function c7xCutTint(sh){ sh.fragmentShader=sh.fragmentShader.replace("#include <dithering_fragment>","#include <dithering_fragment>\n if(!gl_FrontFacing) gl_FragColor.rgb=vec3(1.0,0.62,0.2)*0.55;"); }
function c7xCut(on){
  on=!!on&&c7xOn();
  if(on===C7X.cut) return;
  if(on){ if(C7X.tour) c7xTourEnd(); if(C7X.lab) c7xLab(false);
    const B=GL.dbg(), cs=GL.camState(), s=Math.sin(cs.theta)>=0?1:-1;   /* the camera's side: x = r sin φ sin θ from the target */
    const pl=C7X.plane||(C7X.plane=new THREE.Plane(new THREE.Vector3(-1,0,0),0));
    C7X.side=s; pl.normal.set(-s,0,0); pl.constant=c7xCutK();   /* kept: s·x ≤ k */
    const M=B.mats.filter(m=>m.userData&&m.userData.layer==="ext"&&C7X_CUT.shell.test(m.userData.mk));
    M.forEach(m=>{ m.clippingPlanes=[pl]; m.clipShadows=true; m.onBeforeCompile=c7xCutTint; m.needsUpdate=true; });
    C7X.cut=true; C7X.cutM=M; c7xXray(false); GL.setClip(true); GL.sync(); GL.kick(); }
  else { C7X.cut=false;
    (C7X.cutM||[]).forEach(m=>{ m.clippingPlanes=null; m.clipShadows=false; delete m.onBeforeCompile; m.needsUpdate=true; });   /* the prototype's empty hook again */
    if(S.sel&&PARTS[S.sel]&&PARTS[S.sel].int) c7xXray(true);   /* an internal part picked through the cut stays in sight */
    C7X.cutM=null; if(GL){ GL.setClip(false); if(GLOK){ GL.sync(); GL.kick(); } } }
  c7xUI();
}
/* the X-ray that a pick of an internal part turns on by itself (180: S.xrayAuto) belongs to that pick, not to the student. The cutaway
   already shows the inside, so a pick through the cut leaves it off (the select wrapper below), and the cutaway and a tour start
   without it; closing the cut with an internal part picked turns it on as that pick would have. X-ray the student turned on stays */
function c7xXray(on){ if(on?S.xray:!(S.xray&&S.xrayAuto)) return; S.xray=!!on; S.xrayAuto=!!on; syncDock(); applyFlat(); }
/* E3 the guided tours (C7D.tours rows: [id, lesson, title_ar, title_en, flag, [[mode, [part ids], text_ar, text_en], …]]), as the
   /c172/ viewer runs them: each step lights its parts and frames them; a «lab» step runs in the engine lab (the step's casing parts
   less see-through), a «system:…» step keeps every part of that system in the tour solid (the rest of the aircraft faded, the
   internal parts shown), a «normal» step only lights its parts, in X-ray when one of them is internal. The fuel tour's flowing fuel
   line of /c172/ is not drawn here */
function c7xTour(id){
  const t=(C7D.tours||[]).findIndex(r=>r[0]===id);
  if(t<0||!c7xOn()){ c7xTourEnd(); return; }
  if(C7X.cut) c7xCut(false);
  if(S.sel) clearSel();
  c7xXray(false);
  C7X.tour={t,i:0}; c7xTourGo(0);
}
function c7xTourGo(i){
  if(!C7X.tour||!c7xOn()) return;
  const T=C7D.tours[C7X.tour.t], N=T[5].length; i=Math.max(0,Math.min(N-1,i)); C7X.tour.i=i;
  const st=T[5][i], md=st[0], ids=st[1].map(p=>"c7_"+p).filter(id=>PARTS[id]);
  const ts={ids,mode:md};
  if(md==="lab"){ if(!C7X.lab) c7xLab(true); const L=C7X.B&&C7X.B.c7Lab;
    if(L){ ts.ghost=Object.assign({},L.ghost); ids.forEach(id=>{ if(ts.ghost[id]!=null) ts.ghost[id]=0.45; }); } }   /* a lit casing part: still under one half, so it is not picked and hides nothing */
  else { if(C7X.lab) c7xLab(false);
    if(md.indexOf("system:")===0){ ts.iso=new Set(); T[5].forEach(x=>{ if(x[0]===md) x[1].forEach(p=>ts.iso.add("c7_"+p)); }); }
    else ts.int=ids.some(id=>PARTS[id].int); }
  C7X.ts=ts;
  GL.sync(); GL.focus(ids,null,true,null,true); GL.kick();   /* both: a mirrored part (the left wing's aileron) is framed with its pair */
  c7xUI();
}
function c7xTourEnd(){
  if(!C7X.tour) return;
  C7X.tour=null; C7X.ts=null;
  if(C7X.lab) c7xLab(false); else if(GLOK&&c7xOn()){ GL.sync(); GL.reset(); GL.kick(); }
  const sel=document.getElementById("c7xTour"); if(sel) sel.value="";
  c7xUI();
}
/* E4 the airflow (#bFlow, 052 setFlow asks B.mkFlow): the airliners' idea (052 makeFlow) with lanes laid out from the Cessna's own
   meshes at rest, in the app's axes (the nose toward -z): a ring around the fuselage that hugs the spinner, cowling, cabin and tail
   cone; lanes over and under the high wing and the tailplane at their own chord and thickness; lanes on both sides of the fin; the
   propeller's slipstream turning as it goes back; a vortex from each wingtip. A head and a short fading trail per lane, in the
   airliners' colours. Schematic, not a CFD solution: it shows where the air goes around each part. Hidden in the engine lab (the
   airframe is faded there). */
const C7X_FLOW={n:{fuse:220,wing:260,tail:90,fin:60,prop:140,vort:50},bins:{fuse:40,wing:12,tail:8,fin:8}};
/* the outline of some parts along one axis, in bins: per bin the widest |x|, the lowest and highest y and z (an empty bin takes its
   nearest neighbour's); .at(t) reads it at t in 0..1 between bin centres */
function c7xProf(each,ids,ax,n){
  let a0=Infinity, a1=-Infinity; each(ids,(x,y,z)=>{ const v=ax(x,y,z); if(v<a0) a0=v; if(v>a1) a1=v; });
  const b=[]; for(let i=0;i<n;i++) b.push({w:0,y0:Infinity,y1:-Infinity,z0:Infinity,z1:-Infinity,n:0});
  each(ids,(x,y,z)=>{ const q=b[Math.min(n-1,Math.max(0,Math.floor((ax(x,y,z)-a0)/((a1-a0)||1)*n)))]; q.n++;
    q.w=Math.max(q.w,Math.abs(x)); q.y0=Math.min(q.y0,y); q.y1=Math.max(q.y1,y); q.z0=Math.min(q.z0,z); q.z1=Math.max(q.z1,z); });
  const full=b.map((q,i)=>q.n?i:-1).filter(i=>i>=0); if(!full.length) return null;
  const src=b.map(q=>Object.assign({},q)); b.forEach((q,i)=>{ if(!q.n) Object.assign(q,src[full.reduce((p,k)=>Math.abs(k-i)<Math.abs(p-i)?k:p,full[0])]); });
  const K=["w","y0","y1","z0","z1"];
  return {a0,a1,at:t=>{ const f=Math.min(n-1,Math.max(0,t*n-0.5)), i=Math.floor(f), j=Math.min(n-1,i+1), r=f-i, o={}; K.forEach(k=>o[k]=b[i][k]+(b[j][k]-b[i][k])*r); return o; }};
}
function c7xFlow(B,o){
  const T=THREE, N=C7X_FLOW.n, NB=C7X_FLOW.bins, L=B.c.L, TRK=o.trk, TDS=o.tds, col=o.col;
  /* every vertex of some parts at rest (a hinged part's mesh keeps its pivot in u.P; a rider is left out) */
  const each=(ids,fn)=>ids.forEach(id=>(B.byId[id]||[]).forEach(m=>{ const u=m.userData; if(!u||u.child||!m.geometry) return; const P=u.P||[0,0,0], a=m.geometry.attributes.position.array;
    for(let i=0;i<a.length;i+=3) fn(a[i]+P[0],a[i+1]+P[1],a[i+2]+P[2]); }));
  const F=c7xProf(each,["c7_spinner","c7_cowling_baffling","c7_fuselage"],(x,y,z)=>z,NB.fuse),
        W=c7xProf(each,["c7_wing_skin"],(x)=>Math.abs(x),NB.wing),
        H=c7xProf(each,["c7_horizontal_stabilizer","c7_elevator"],(x)=>Math.abs(x),NB.tail),
        V=c7xProf(each,["c7_vertical_stabilizer","c7_rudder"],(x,y)=>y,NB.fin);
  if(!F||!W||!H||!V) return null;
  let pc=null, pr=0; { const pm=(B.byId.c7_propeller||[]).find(m=>!m.userData.child); if(pm){ const u=pm.userData; pc=u.P||u.piv||[0,0,0];
    each(["c7_propeller"],(x,y)=>{ pr=Math.max(pr,Math.hypot(x-pc[0],y-pc[1])); }); } }
  let fw=0; for(let i=0;i<=20;i++) fw=Math.max(fw,F.at(i/20).w);
  const wr=W.at(0), wt=W.at(1), hr=H.at(0), Dw=(wr.z1-wr.z0)*0.2, Dt=(hr.z1-hr.z0)*0.2, vr=V.at(0.5), Df=(vr.z1-vr.z0)*0.25, rmin=fw*0.12;
  const cl=v=>Math.min(1,Math.max(0,v)), near=f=>{ const e=Math.max(0,-f,f-1), g=1-Math.min(1,e/0.5); return g*g*(3-2*g); };
  /* one lane's place at progress s (0..1 from ahead of the nose to behind the tail) */
  const lane=(d,s,out,k)=>{ let z=-L*0.9+s*L*1.8, x=0, y=0;
    if(d.f===0){ const P=F.at(cl((z-F.a0)/(F.a1-F.a0))), hw=Math.max(P.w,rmin), hh=Math.max((P.y1-P.y0)/2,rmin), yc=(P.y0+P.y1)/2;
      const th=d.th+0.25*Math.sin(s*7+d.th), off=d.k*fw*0.45; x=(hw+off)*Math.cos(th); y=yc+(hh+off*0.7)*Math.sin(th); }
    else if(d.f===1||d.f===2){ const Q=d.f===1?W:H, P=Q.at(d.u), ch=P.z1-P.z0, f=(z-P.z0)/ch, w=near(f);
      const skin=0.5*(P.y1-P.y0)*sh(cl(f))+0.012, clr=(d.f===1?Dw:Dt)*d.d*(0.25+0.75*(1-w));
      x=d.side*(Q.a0+d.u*(Q.a1-Q.a0)); y=(P.y0+P.y1)/2+d.up*(skin*w+clr); }
    else if(d.f===3){ const P=V.at(d.u), f=(z-P.z0)/(P.z1-P.z0), w=near(f);
      x=d.up*((P.w*sh(cl(f))+0.012)*w+Df*d.d*(0.25+0.75*(1-w))); y=V.a0+d.u*(V.a1-V.a0); }
    else if(d.f===4){ const z0=pc[2]-pr*0.6, dz=s*(L*0.9-z0); z=z0+dz;
      const r=d.rr*pr*(dz<pr*0.6?1:0.88), ph=d.th+dz*2*Math.PI/(0.45*L); x=pc[0]+r*Math.cos(ph); y=pc[1]+r*Math.sin(ph); }
    else { const z0=wt.z1, dz=s*(L*0.9-z0); z=z0+dz;
      const R0=(wt.z1-wt.z0)*0.45, r=d.rr*R0*(0.25+0.75*Math.min(1,dz/(0.15*L))), ph=d.th+dz*2*Math.PI/(0.22*L);
      x=d.side*(W.a1+r*Math.cos(ph)); y=(wt.y0+wt.y1)/2-0.03*dz+r*Math.sin(ph); }
    out[k]=x; out[k+1]=y; out[k+2]=z; };
  const seeds=[], add=q=>{ q.s=Math.random(); q.sp=0.7+Math.random()*0.6; seeds.push(q); }, sd=()=>Math.random()<0.5?-1:1, rnd=()=>0.05+0.95*Math.random();
  for(let i=0;i<N.fuse;i++) add({f:0,th:Math.random()*Math.PI*2,k:0.35+Math.random()*0.9,c:col.fuse});
  for(let i=0;i<N.wing;i++) add({f:1,side:sd(),up:sd(),u:Math.random(),d:rnd(),c:col.wing});
  for(let i=0;i<N.tail;i++) add({f:2,side:sd(),up:sd(),u:Math.random(),d:rnd(),c:col.tail});
  for(let i=0;i<N.fin;i++) add({f:3,up:sd(),u:Math.random(),d:rnd(),c:col.tail});
  if(pc&&pr>0) for(let i=0;i<N.prop;i++) add({f:4,th:Math.random()*Math.PI*2,rr:0.6+0.45*Math.random(),c:col.eng});
  [-1,1].forEach(v=>{ for(let i=0;i<N.vort;i++) add({f:5,side:v,th:Math.random()*Math.PI*2,rr:0.3+0.7*Math.random(),c:col.vort}); });
  const n=seeds.length, pos=new Float32Array(n*3), hcol=new Float32Array(n*3), lpos=new Float32Array(n*TRK*6), lcol=new Float32Array(n*TRK*6), tmp=new Float32Array((TRK+1)*3);
  const pg=new T.BufferGeometry(); pg.setAttribute("position",new T.BufferAttribute(pos,3)); pg.setAttribute("color",new T.BufferAttribute(hcol,3));
  const lg=new T.BufferGeometry(); lg.setAttribute("position",new T.BufferAttribute(lpos,3)); lg.setAttribute("color",new T.BufferAttribute(lcol,3));
  const a=new T.Color(), b=new T.Color(), base=new T.Color();
  seeds.forEach((d,i)=>{ hcol.set(d.c,i*3); base.setRGB(d.c[0],d.c[1],d.c[2]);
    for(let j=0;j<TRK;j++){ a.copy(base).lerp(o.bg,0.85*j/TRK); b.copy(base).lerp(o.bg,0.85*(j+1)/TRK); lcol.set([a.r,a.g,a.b,b.r,b.g,b.b],(i*TRK+j)*6); } });
  const pts=new T.Points(pg,new T.PointsMaterial({size:fw*0.2,vertexColors:true,sizeAttenuation:true,transparent:true,opacity:0.9,depthWrite:false}));
  const lines=new T.LineSegments(lg,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.7,depthWrite:false}));
  pts.frustumCulled=false; lines.frustumCulled=false;
  const grp=new T.Group(); grp.add(lines); grp.add(pts); grp.name="c7xFlow";
  const step=dt=>{ const lab=C7X.lab&&C7X.B===B; lines.visible=pts.visible=!lab; if(lab) return;
    for(let i=0;i<n;i++){ const d=seeds[i]; d.s+=dt*0.09*d.sp; if(d.s>1) d.s-=1;
      for(let k=0;k<=TRK;k++) lane(d,Math.max(0,d.s-k*TDS),tmp,k*3);
      pos[i*3]=tmp[0]; pos[i*3+1]=tmp[1]; pos[i*3+2]=tmp[2];
      for(let k=0;k<TRK;k++){ const q=(i*TRK+k)*6; for(let j=0;j<6;j++) lpos[q+j]=tmp[k*3+j]; } }
    pg.attributes.position.needsUpdate=true; lg.attributes.position.needsUpdate=true; };
  grp.userData={step,n,prof:{F,W,H,V,pc,pr,fw}};
  step(0);
  return grp;
}
/* every mode off (the aircraft changed, the flight borrows the model, «إعادة الضبط») */
function c7xOff(){ if(C7X.tour) c7xTourEnd(); if(C7X.lab) c7xLab(false); if(C7X.cut) c7xCut(false); }
/* the row in «المزيد» and the box over the view, drawn for the Cessna with 3D only */
const C7X_IC={lab:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',
  cut:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16"/><path d="M14.5 8h3M14.5 12h3M14.5 16h3" stroke-width="1.5"/></svg>'};
function c7xUI(){
  const more=document.getElementById("uiMore"), view=document.getElementById("view"); if(!more||!view) return;
  let row=document.getElementById("c7xRow"), box=document.getElementById("c7xBox");
  if(!c7xOn()){ if(row) row.remove(); if(box) box.remove(); const lv=document.getElementById("c7xLive"); if(lv) lv.remove(); more.classList.remove("c7x"); c7xShiftSoon(); return; }
  if(!row){ more.insertAdjacentHTML("afterbegin",`<div class="c7xRow" id="c7xRow" role="group" aria-label="${C7X_TXT.row[0]}"><div class="uiMrow">`
      +`<button type="button" id="bLab" aria-pressed="false" title="${C7X_TXT.lab[0]}">${C7X_IC.lab}<span class="bl">${C7X_TXT.lab[0]}</span></button>`
      +`<button type="button" id="bCut" aria-pressed="false" title="${C7X_TXT.cut[0]}">${C7X_IC.cut}<span class="bl">${C7X_TXT.cut[0]}</span></button></div>`
      +`<label class="uiMsel"><span>${C7X_TXT.tour[0]}</span><select id="c7xTour" aria-label="${C7X_TXT.tour[0]}"><option value="">${C7X_TXT.tourPick[0]}</option>`
      +(C7D.tours||[]).map(t=>`<option value="${c7xEsc(t[0])}">${c7xEsc(t[2])}</option>`).join("")+`</select></label></div>`);
    row=document.getElementById("c7xRow"); more.classList.add("c7x"); }
  /* the box holds buttons and the slider, so it is no live region: a hidden line beside it (#c7xLive) says each step or mode once, in
     the page's language */
  if(!box){ view.insertAdjacentHTML("beforeend",`<div class="c7xBox" id="c7xBox" hidden></div>`); box=document.getElementById("c7xBox"); c7xObs(box); }
  let live=document.getElementById("c7xLive"); if(!live){ view.insertAdjacentHTML("beforeend",`<p class="sr" id="c7xLive" role="status" aria-live="polite" data-il-skip></p>`); live=document.getElementById("c7xLive"); }
  const ts=document.getElementById("c7xTour"); if(ts){ const v=C7X.tour?C7D.tours[C7X.tour.t][0]:""; if(ts.value!==v) ts.value=v; }
  [["bLab",C7X.lab],["bCut",C7X.cut]].forEach(([id,v])=>{ const b=document.getElementById(id); if(b) b.setAttribute("aria-pressed",String(v)); });
  let h="";
  if(C7X.lab&&!C7X.tour) h+=`<div class="c7xLab"><p>${C7X_TXT.labN[0]}</p><div class="c7xAct"><button type="button" class="btn" data-c7x="labx">${C7X_TXT.labX[0]}</button></div></div>`;
  if(C7X.tour){ const T=C7D.tours[C7X.tour.t], i=C7X.tour.i, N=T[5].length, st=T[5][i], L=C7D.lessons.find(r=>r[0]===T[1]);
    const nm=p=>{ const r=C7D.parts.find(x=>x[0]===p); return r?ilTA(r[1],r[2]):p; }, tx=k=>c7xEsc(ilTA(C7X_TXT[k][0],C7X_TXT[k][1]));
    h+=`<div class="c7xTour" data-il-skip><div class="c7xTh"><b>${c7xEsc(ilTA(T[2],T[3]))}</b><span class="c7xStep"><bdi>${i+1}/${N}</bdi></span></div>`   /* data-il-skip: written in the page's language here, again on "il-lang" */
      +`<p>${c7xEsc(ilTA(st[2],st[3]))}</p><p class="c7xParts">${st[1].map(p=>c7xEsc(nm(p))).join(ilTA("، ",", "))}</p>`
      +`<div class="c7xAct"><button type="button" class="btn" data-c7x="tprev"${i?"":" disabled"}>${tx("prev")}</button>`
      +`<button type="button" class="btn pri" data-c7x="tnext">${tx(i<N-1?"next":"fin")}</button>`
      +(L?`<button type="button" class="btn" data-c7lesson="${c7xEsc(T[1])}">${tx("lesson")}<span class="c7xLt">: ${c7xEsc(ilTA(L[3],L[4]))}</span></button>`:"")
      +`<button type="button" class="btn" data-c7x="tx">${tx("exit")}</button></div></div>`; }
  if(C7X.cut) h+=`<div class="c7xCut"><p>${C7X_TXT.cutN[0]}</p><div class="c7xAct"><label class="c7xRng"><span>${C7X_TXT.cutR[0]}</span><input type="range" id="c7xCutR" min="0" max="100" step="1" value="${C7X.cutV}" dir="auto"></label>`
    +`<button type="button" class="btn" data-c7x="cutx">${C7X_TXT.cutX[0]}</button></div></div>`;
  if(box.getAttribute("data-h")!==h){ box.setAttribute("data-h",h); box.innerHTML=h; }
  box.hidden=!h;
  const say=C7X.tour?(()=>{ const T=C7D.tours[C7X.tour.t], st=T[5][C7X.tour.i]; return ilTA(T[2],T[3])+" · "+(C7X.tour.i+1)+"/"+T[5].length+" · "+ilTA(st[2],st[3]); })()
    :[C7X.lab?ilTA(C7X_TXT.labN[0],C7X_TXT.labN[1]):"",C7X.cut?ilTA(C7X_TXT.cutN[0],C7X_TXT.cutN[1]):""].filter(Boolean).join(" ");
  if(live.textContent!==say) live.textContent=say;
  c7xShiftSoon();
}
/* a phone's short view: the box sits low, just above the dock (app.html), and the model is drawn higher, centred in the part of the view
   above the box. GL.setShift keeps what layoutShift or the home stage asked for and adds this only while nothing else moves the model up
   or down (a card over the full-screen view does, and the box waits under it). */
const C7X_SH={x:0,y:0,dy:0};
function c7xDy(){
  const box=document.getElementById("c7xBox"), view=document.getElementById("view");
  if(!box||box.hidden||!view||view.classList.contains("uiStage")||!matchMedia("(max-width:640px)").matches) return 0;
  const vb=view.getBoundingClientRect(), bb=box.getBoundingClientRect(), H=vb.height; if(!bb.height||!H) return 0;
  return Math.round(Math.max(0,Math.min(0.5,(vb.bottom-bb.top)/(2*H)))*1000)/1000;   /* the share of the view the model goes up */
}
function c7xShift(){ const dy=c7xDy(); if(dy===C7X_SH.dy) return; C7X_SH.dy=dy; if(GLOK){ GL.setShift(C7X_SH.x,C7X_SH.y); GL.kick(); } }
/* measured in the next frame, once the page's English (written after the box) is in it */
let c7xShQ=0;
function c7xShiftSoon(){ if(!c7xShQ) c7xShQ=requestAnimationFrame(()=>{ c7xShQ=0; try{ c7xShift(); }catch(e){ console.error(e); } }); }
/* the box's height changes with the step's text and the language, the view's with the screen and the full-screen view */
const C7X_RO=typeof ResizeObserver==="function"?new ResizeObserver(()=>c7xShiftSoon()):null;
function c7xObs(el){ if(C7X_RO&&el) C7X_RO.observe(el); }
const c7xMoreClose=()=>{ const m=document.getElementById("uiMore"), b=document.getElementById("uiMoreBtn"); if(m) m.hidden=true; if(b) b.setAttribute("aria-expanded","false"); };   /* a mode turned on is seen at once */
document.addEventListener("click",e=>{
  const t=e.target&&e.target.closest&&e.target.closest("#bLab,#bCut,[data-c7x]"); if(!t) return;
  if(t.id==="bLab"){ const on=!C7X.lab; if(C7X.tour) c7xTourEnd(); c7xLab(on); if(on&&C7X.lab) c7xMoreClose(); return; }   /* read before the tour ends: ending the engine tour already closes its lab, and a pressed button turns the lab off */
  if(t.id==="bCut"){ const on=!C7X.cut; c7xCut(on);   /* (the cut is never on during a tour: c7xTour turns it off, and turning it on ends the tour) */ if(on&&C7X.cut) c7xMoreClose(); return; }
  const k=t.dataset.c7x;
  if(k==="labx") c7xLab(false);
  else if(k==="cutx") c7xCut(false);
  else if(k==="tprev"&&C7X.tour) c7xTourGo(C7X.tour.i-1);
  else if(k==="tnext"&&C7X.tour){ if(C7X.tour.i<C7D.tours[C7X.tour.t][5].length-1) c7xTourGo(C7X.tour.i+1); else c7xTourEnd(); }
  else if(k==="tx") c7xTourEnd();
});
/* the tour's lesson link opens the book (186l's own listener, registered first, has done it): the tour ends */
document.addEventListener("click",e=>{ const a=e.target&&e.target.closest&&e.target.closest("#c7xBox [data-c7lesson]"); if(a&&C7X.tour) c7xTourEnd(); });
/* the menu starts a tour (and closes, so the tour is seen at once); the box speaks the page's language */
document.addEventListener("change",e=>{ const t=e.target; if(!t||t.id!=="c7xTour") return; if(t.value){ c7xTour(t.value); if(C7X.tour) c7xMoreClose(); } else c7xTourEnd(); });
document.addEventListener("il-lang",()=>{ try{ if(C7X.tour||C7X.lab||C7X.cut) c7xUI(); }catch(e){ console.error(e); } });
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
  if(typeof GL!=="undefined"&&GL&&GL.setShift){ const oSh=GL.setShift; GL.setShift=function(x,y){ C7X_SH.x=x||0; C7X_SH.y=y||0;
    const v=document.getElementById("view"), dy=(C7X_SH.y||(v&&v.classList.contains("uiStage")))?0:C7X_SH.dy; return oSh.call(GL,C7X_SH.x,C7X_SH.y+dy); }; }
  c7xObs(document.getElementById("view"));
  const r=document.getElementById("bReset"); if(r) r.addEventListener("click",()=>{ try{ c7xOff(); }catch(e){ console.error(e); } });
  /* a pick through the cut: no automatic X-ray (c7xXray) */
  const oS=select; select=function(id){ const cut=C7X.cut&&c7xOn(), x0=S.xray; if(S.c7With&&S.c7With[0]!==id) S.c7With=null; oS.apply(this,arguments);
    if(cut&&C7X.cut&&!x0&&S.xray&&S.xrayAuto){ S.xray=false; S.xrayAuto=false; syncDock(); if(GLOK){ GL.sync(); GL.kick(); } applyFlat(); } };
})();
