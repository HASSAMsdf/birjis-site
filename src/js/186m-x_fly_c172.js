/* ---------- Cessna 172 in the flight simulator (prefix c7f) ----------
   The physics and its numbers are 161-p8p.js and the generated 161b-x_fly_c172.gen.js (FPH_AC.c172, FPH_PROV). This file is the scene:
   - the light, exhaust and wheel points of the effects (fgFxAnchors, 125) from the Cessna's own parts: B.fxAnchors, set on the B that
     c7BuildAircraft (186j) builds;
   - the moving parts in flight (168 flyAircraft calls c7FlyAnim on the Cessna's B): the ailerons (one up, one down), the elevator,
     the rudder, the flaps at the angle of the selected detent and the propeller turning with the engine's RPM;
   - the interior and the schematic parts (the X-ray layer: engine internals, spars, ribs, cables, cabin) stay hidden in flight.
   Every value here is the model's own geometry or the airliners' animation scale (ANIM, the same as the viewer's); no number of the
   aircraft is shown. */
const C7F={hid:[]};
/* the effect points in the flight pivot's space (centre of gravity at the origin, nose at -z, +x right), read from the parts' rest pose
   (the geometry and its hinge point u.P; the viewer may have been left exploded or with a part pulled) and the root's offset set by
   flyStart. Lights: red on the left wingtip, green on the right, white at the tail cone, the red beacon on top of the fin, the landing
   and taxi lights in the left wing's leading edge; the exhaust under the cowling; the main wheels */
function c7FlyAnchors(B,A){
  const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z); B.root.updateMatrix(); const M=B.root.matrix, p=new T.Vector3();
  /* the points of a part (in the pivot's space), optionally only those that pass a test */
  const pts=(id,keep)=>{ const out=[]; B.root.children.forEach(m=>{ const u=m.userData; if(!m.isMesh||!u||u.id!==id||u.child) return; const a=m.geometry.attributes.position, P=u.P||[0,0,0];
    for(let i=0;i<a.count;i++){ p.set(a.getX(i)+P[0],a.getY(i)+P[1],a.getZ(i)+P[2]).applyMatrix4(M); if(!keep||keep(p)) out.push(p.clone()); } }); return out; };
  const box=list=>{ const b=new T.Box3().makeEmpty(); list.forEach(q=>b.expandByPoint(q)); return b; };
  const ctr=b=>b.getCenter(new T.Vector3());
  const an={}, gy=-A.hm+FLY_SINK;   /* gy: the ground under the wheels (the drawn model stands on y = 0 and is lowered by hm) */
  const tl=box(pts("c7_wingtip",q=>q.x<0)), tr=box(pts("c7_wingtip",q=>q.x>0));
  an.tipL=V(tl.min.x,(tl.min.y+tl.max.y)/2,tl.min.z+(tl.max.z-tl.min.z)*0.35); an.tipR=V(tr.max.x,(tr.min.y+tr.max.y)/2,tr.min.z+(tr.max.z-tr.min.z)*0.35);
  const fu=box(pts("c7_fuselage")), tail=box(pts("c7_fuselage",q=>q.z>fu.max.z-0.05)); an.tail=V(0,(tail.min.y+tail.max.y)/2,fu.max.z);
  const fin=box(pts("c7_vertical_stabilizer")), top=box(pts("c7_vertical_stabilizer",q=>q.y>fin.max.y-0.03)); an.beaconT=V(0,fin.max.y+0.03,(top.min.z+top.max.z)/2); an.beaconB=an.beaconT.clone();   /* one beacon, on the fin */
  const wing=pts("c7_wing_skin",q=>q.x<0), wl=box(wing);
  /* the leading edge at a span station: the skin's points nearest that station (a low-poly skin has few stations), the most forward of them */
  const ll=x=>{ let d=Infinity; wing.forEach(q=>{ d=Math.min(d,Math.abs(q.x-x)); }); const near=wing.filter(q=>Math.abs(q.x-x)<d+0.15);
    const z0=near.reduce((m,q)=>Math.min(m,q.z),Infinity), y0=near.filter(q=>q.z<z0+0.04).reduce((m,q)=>Math.min(m,q.y),Infinity); return V(x,y0,z0); };
  an.landL=ll(wl.min.x*0.42); an.landR=ll(wl.min.x*0.36); an.nose=an.landR.clone();   /* both lights in the left wing; no light on the nose */
  const ex=box(pts("c7_tailpipe")), ec=ctr(ex); an.eng=A.ey.map(()=>V(ec.x,ex.min.y,ex.max.z)); an.nz=ex.max.z;
  const wL=box(pts("c7_main_wheel_tire",q=>q.x<0)), wR=box(pts("c7_main_wheel_tire",q=>q.x>0));
  an.gearL=V(ctr(wL).x,gy,ctr(wL).z); an.gearR=V(ctr(wR).x,gy,ctr(wR).z);
  return an;
}
(function(){
  if(typeof c7BuildAircraft!=="function") return;
  const o=c7BuildAircraft;
  c7BuildAircraft=function(opt){ const B=o.apply(this,arguments); if(B) B.fxAnchors=A=>c7FlyAnchors(B,A); return B; };
})();
/* the moving parts in flight, with the same deflection laws as the airliners' surfaces in 168 flyAircraft (stick plus autopilot command);
   the flaps stand at the angle of the detent the flap lever is moving through (the labels are degrees), the propeller turns with the
   engine's RPM against its rated RPM (a stopped engine windmills slower) */
function c7FlyAnim(s,set){
  const A=s.A, stk=s.inp, cl=fphClamp, ea=ANIM.c7_elevator.a, fa=ANIM.c7_wing_flaps.a;
  set("c7_aileron",0.5-0.5*cl(stk.r+(s.ap.on&&s.cmd.hasRoll?s.cmd.apRoll/A.pmax:0),-1,1));
  set("c7_elevator",(-cl(stk.p+(s.ap.on?s.cmd.apNz:0),-1,1)*20-ea[0])/(ea[1]-ea[0]));
  set("c7_rudder",0.5+0.5*cl(stk.y,-1,1));
  set("c7_wing_flaps",(fphLerpArr(A.flaps.map(Number),s.flaps)-fa[0])/(fa[1]-fa[0]));
  set("c7_propeller",A.prop&&s.rpm?s.rpm[0]/A.prop.rpm:0);
}
/* the X-ray layer (interior and schematic parts) stays out of the flight: hidden after the aircraft is lent to the flight scene; the
   viewer's sync shows the layer the viewer wants again when the aircraft comes back (GL.restore) */
function c7FlyHideInt(){
  const B=FLY.B; C7F.hid=[]; if(!B||!B.c7||!B.root) return;
  B.root.traverse(m=>{ const u=m.userData; if(m.isMesh&&u&&u.layer==="int"&&m.visible){ m.visible=false; C7F.hid.push(m); } });
}
(function(){
  const oS=flyStart;
  flyStart=function(){ const r=oS.apply(this,arguments); try{ if(FLY.on&&FLY.B&&FLY.B.c7) c7FlyHideInt(); }catch(e){ console.error(e); } return r; };
})();
