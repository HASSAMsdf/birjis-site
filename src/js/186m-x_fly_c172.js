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

/* ---------- D7: the fly tab for the Cessna (the airliners never reach these branches) ----------
   The one aircraft-name test of this file is c7Key (tests/fly_phys_test.js NAME_SITES "186:k"); a Cessna flight is c7Fly(). */
const c7Key=k=>k==="c172";
const c7Fly=()=>!!FLY.s&&c7Key(FLY.key);
/* the setup form: the Cessna's scenarios are the runway ones; the gate (jet bridge, tug, pushback), the destinations (trips at airliner
   cruise speed), the cargo load (tonnes) and the airliners' fuel plan (kg, hours) are hidden while the Cessna is the chosen aircraft, and
   its own fuel choice shows instead: the reduced load or full tanks, in gallons from the verified facts */
const C7F_SCN=["takeoff","approach","cruise","engineout"];
const C7F_TXT={
  fuel:["الوقود","Fuel"], fRd:["التعبئة المخفّضة","Reduced load"], fFull:["خزانات ممتلئة","Full tanks"],
  fNote:["كل غالون إضافي يزيد الوزن، فتقل الحمولة حتى لا يتجاوز الوزن الحد الأقصى للإقلاع.","Every extra gallon adds weight, so the payload is cut to keep the weight within the maximum takeoff weight."]};
c7Extra(Object.keys(C7F_TXT).map(k=>C7F_TXT[k]));
const c7T=p=>ilTA(p[0],p[1]);
/* a saved choice the Cessna has no use for (atlas-fly-opts {ac:"c172",scn:"gate"}) starts the takeoff instead; true when it changed */
function c7FlySanitize(o){ if(!o||!c7Key(o.ac)||C7F_SCN.indexOf(o.scn)>=0) return false; o.scn="takeoff"; return true; }
c7FlySanitize(FLY.opts);
function c7FlyFuelHTML(){
  const full=FLY.opts.fuel==="full", ch=(v,p,f,on)=>`<button type="button" class="chip" data-fo="fuel" data-fv="${v}" aria-pressed="${on}">${esc(c7T(p))}${f?` <bdi dir="ltr">${esc(f)}</bdi>`:""}</button>`;
  return `<div class="fsec" data-c7o hidden><h4>${esc(c7T(C7F_TXT.fuel))}</h4><div class="chips">${ch("std",C7F_TXT.fRd,c7Fact("fuel.totalizer_preset_reduced"),!full)}${ch("full",C7F_TXT.fFull,c7Fact("fuel.usable"),full)}</div><p class="status">${esc(c7T(C7F_TXT.fNote))}</p></div>`;
}
/* tags the airliner-only parts of the form once, then shows the parts of the chosen aircraft */
function c7FlySetup(el){
  if(!el.dataset.c7f){ el.dataset.c7f="1";
    const q=s=>el.querySelector(s), sec=s=>{ const e=q(s); return e&&e.closest(".fsec"); }, tag=e=>{ if(e) e.setAttribute("data-c7x",""); };
    tag(q('[data-fo="scn"][data-fv="gate"]'));
    const ds=sec('[data-fo="dest"]'); if(ds) Array.prototype.forEach.call(ds.children,c=>{ if(!c.querySelector('[data-ft="atc"]')) tag(c); });   /* the controller switch stays */
    tag(sec('[data-fo="load"]'));
    const fs=sec('[data-fo="fuel"]'); if(fs){ tag(fs); fs.insertAdjacentHTML("afterend",c7FlyFuelHTML()); }
  }
  const c=c7Key(FLY.opts.ac); el.querySelectorAll("[data-c7x]").forEach(e=>{ e.hidden=c; }); el.querySelectorAll("[data-c7o]").forEach(e=>{ e.hidden=!c; });
}
(function(){
  const oM=flyMount;
  flyMount=function(root){ oM.apply(this,arguments); const el=root&&root.querySelector&&root.querySelector(".flysetup"); if(!el) return;
    try{ c7FlySetup(el);
      el.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest('[data-fo="ac"]'); if(!b) return;
        setTimeout(()=>{ try{ if(c7FlySanitize(FLY.opts)){ flySaveOpts(); el.querySelectorAll('[data-fo="scn"]').forEach(x=>x.setAttribute("aria-pressed",x.dataset.fv===FLY.opts.scn)); } c7FlySetup(el); flySumUpdate(el); }catch(x){ console.error(x); } },0); });
    }catch(e){ console.error(e); } };
})();
/* the Cessna's scenarios load its own fuel choice (anything but full tanks is the reduced load: the airliners' "auto" would give the
   approach three quarters of an hour of fuel) and no freight; the airliner calls go through untouched */
(function(){
  const o=fphScenario;
  fphScenario=function(key,name,op){ if(c7Key(key)){ op=Object.assign({},op||{}); op.fuel=op.fuel==="full"?"full":"std"; op.payload=0; } return o.call(this,key,name,op); };
})();
/* no trip for the Cessna (the destinations assume an airliner's cruise): a local flight from the chosen airport */
(function(){
  const o=faTripFor;
  faTripFor=function(){ return c7Key(FLY.opts.ac)?null:o.apply(this,arguments); };
})();
/* the saved cargo choice belongs to the airliners: a Cessna flight runs as a passenger flight (title, payload, freighter windows and the
   cargo award of the landing) without changing the saved choice */
function c7Pax(fn,self,args){ const o=FLY.opts, l=o.load; if(l!=="cargo"||!c7Key(FLY.key)) return fn.apply(self,args); o.load="pax"; try{ return fn.apply(self,args); } finally{ o.load=l; } }
(function(){
  const oR=flyReset, oSc=flyScore;
  flyReset=function(){ return c7Pax(oR,this,arguments); };
  flyScore=function(){ return c7Pax(oSc,this,arguments); };
})();
/* a start with a choice set after the page loaded (a test, another tab) is checked again */
(function(){
  const oS=flyStart;
  flyStart=function(){ try{ c7FlySanitize(FLY.opts); }catch(e){} return oS.apply(this,arguments); };
})();

/* the in-flight panels: the takeoff / landing hub has no gear lever (fixed gear), speedbrake or reverse tile for the Cessna, and the
   autopilot panel no A/THR button or SPD window (no auto-thrust); a key or button for them says why instead. The autopilot's ALT and
   HDG windows follow the aircraft while the autopilot is off, so the first press starts from where it flies; ALT steps 100 ft (Shift:
   500 ft, the V/S step). The airliners' panels are rebuilt as they were on their next start. */
const C7F_ACT={
  gear:["عجلات السيسنا ثابتة: لا ترتفع ولا تنزل.","The Cessna's landing gear is fixed: it does not retract."],
  spoil:["السيسنا ليس فيها سبويلر.","The Cessna has no spoilers."],
  rev:["السيسنا ليس فيها عكس دفع. خفّف الدفع واضغط الفرامل.","The Cessna has no reverse thrust. Close the throttle and brake."],
  athr:["السيسنا بلا دفع آلي: اضبط الدفع بيدك.","The Cessna has no autothrottle: set the throttle by hand."]};
c7Extra(Object.keys(C7F_ACT).map(k=>C7F_ACT[k]));
function c7FlyPanels(){
  const c=c7Fly(), g=id=>document.getElementById(id);
  ["fGear","fSpoil","fRev","fAthr"].forEach(id=>{ const e=g(id); if(e) e.hidden=c; });
  const sp=g("fa_spd"), w=sp&&sp.closest(".fapi"); if(w) w.hidden=c;
}
(function(){
  const oS=flyStart, oA=flyAction, oD=flyDom;
  flyStart=function(){ const r=oS.apply(this,arguments); try{ c7FlyPanels(); }catch(e){ console.error(e); } return r; };
  flyAction=function(a){ const s=FLY.s; if(!s||!c7Fly()) return oA.apply(this,arguments);
    const t=C7F_ACT[a==="spd+"||a==="spd-"?"athr":a]; if(t){ flyMsg(c7T(t),2.5); return; }
    const m=/^alt([+-])$/.exec(a); if(m){ const ap=s.ap; ap.on=true; ap.alt=fphApAlt(s,ap.alt+(m[1]==="+"?1:-1)*(FLY.keys.Shift?500:100)).v; ap.vert="ALT"; ap.appr=false; flyApRefresh(); return; }
    return oA.apply(this,arguments); };
  flyDom=function(info){ const s=FLY.s; if(s&&info&&!s.ap.on&&c7Fly()){ s.ap.alt=fphApAlt(s,Math.round(info.alt/100)*100).v; s.ap.hdg=(Math.round(info.hdg)+360)%360; } return oD.apply(this,arguments); };
})();
