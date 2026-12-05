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
/* (D8) the scenario cards' descriptions for the Cessna (FPH_SCN's tell an airliner's story: V2, the gear, the other engines, ten
   kilometres out), shown in place of the airliners' while the Cessna is the chosen aircraft; the approach starts at the pattern altitude,
   a fact that waits for review, so it is named without its number (AMENDMENTS B1). The controls help: the Cessna has no gear lever,
   spoilers, reverse or autothrottle (the setup page's list and the in-flight «?» panel, whose other lines stay the airliners' own). */
const C7F_SD={
  takeoff:["أنت على بداية المدرج 36. ادفع الدفع إلى الأقصى وحرّر الفرامل، وعند سرعة الرفع اسحب العصا بلطف، ثم اصعد بسرعة أفضل معدل صعود. العجلات ثابتة، فلا شيء يُرفع.","You are at the start of runway 36. Push the throttle to full and release the brakes; at rotation speed pull the stick gently, then climb at the best rate-of-climb speed. The gear is fixed, so there is nothing to raise."],
  approach:["على الاقتراب النهائي من ارتفاع الدورة المعتاد، والقلابات كاملة، ووضع الاقتراب (APPR) يتبع مسار الهبوط. ثبّت سرعة الاقتراب بالدفع بيدك (لا دفع آلي)، ثم افصل الطيار الآلي وهبّط يدوياً.","On final from the usual pattern altitude, with full flaps and the approach mode (APPR) following the glide path. Hold the approach speed with the throttle by hand (no autothrottle), then disconnect the autopilot and land by hand."],
  cruise:["طيران حر على ارتفاع الرحلة، والطيار الآلي يثبّت الارتفاع والاتجاه. اضبط الدفع بيدك، فالسيسنا بلا دفع آلي.","A free flight at cruising altitude, with the autopilot holding the altitude and heading. Set the throttle by hand: the Cessna has no autothrottle."],
  engineout:["سيتوقف المحرك الوحيد بعد الإقلاع بقليل. أنزل الأنف فوراً للحفاظ على السرعة، واهبط أمامك مباشرة.","The only engine will stop shortly after liftoff. Lower the nose at once to keep your airspeed, and land straight ahead."]};
/* the scenario names: «اقتراب وهبوط ILS» and «فشل محرك أثناء الإقلاع» (one engine of several) are an airliner's; the Cessna's approach is
   a final from the traffic pattern (above), and its only engine stops after liftoff. Shown on the setup cards, in the start bar and the
   flight's title (c7FlyScn below), and given to the AI. The takeoff and cruise names are the airliners' own. */
const C7F_SN={
  approach:["الاقتراب النهائي والهبوط","Final approach and landing"],
  engineout:["توقف المحرك بعد الإقلاع","Engine failure after takeoff"]};
const c7ScnAr=k=>C7F_SN[k]?C7F_SN[k][0]:(FPH_SCN[k]&&FPH_SCN[k].ar);
const C7F_HELP={
  none:["السيسنا: العجلات ثابتة، ولا سبويلر ولا عكس دفع ولا دفع آلي، فاضبط الدفع بيدك.","The Cessna: fixed landing gear, no spoilers, no reverse thrust and no autothrottle, so set the throttle by hand."],
  keys:["F وV قلابات · B فرامل · A طيار آلي · 1 إلى 5 كاميرات · P إيقاف · Esc خروج.","F and V flaps · B brakes · A autopilot · 1 to 5 cameras · P pause · Esc exit."]};
/* the setup page's «أزرار التحكم» list: its rudder line (an engine failure to balance), its throttle line (R, reverse after landing) and
   its keys line (G gear, X spoilers) are an airliner's; while the Cessna is chosen they give way to these, whose keys all act on the
   Cessna (166 flyKey; G, X and R only answer with C7F_ACT's message) */
const C7F_HK={
  rud:[["الدفّة:","Rudder:"],["المنزلق السفلي، أو Q و E. تُستخدم لتوجيه الطائرة على المدرج ولإبقاء الأنف مستقيماً في الإقلاع.","the bottom slider, or Q and E. It steers the aircraft on the runway and keeps the nose straight on the takeoff."]],
  thr:[["الدفع:","Throttle:"],["المنزلق الأيمن. بالكيبورد: Shift للزيادة وCtrl للنقصان.","the right-hand slider. On the keyboard: Shift to add and Ctrl to reduce."]],
  keys:[["القلابات F وV، الفرامل B (اضغط مطوّلاً)، الطيار الآلي A، الكاميرا 1 إلى 5، إيقاف مؤقت P.","Flaps F and V, brakes B (press and hold), autopilot A, camera 1 to 5, pause P."]]};
c7Extra(Object.keys(C7F_SD).map(k=>C7F_SD[k]).concat(Object.keys(C7F_SN).map(k=>C7F_SN[k]),Object.keys(C7F_HELP).map(k=>C7F_HELP[k]),[].concat.apply([],Object.keys(C7F_HK).map(k=>C7F_HK[k]))));
const c7FlyHelpLi=p=>`<li data-c7o hidden>${p.length>1?`<b>${esc(p[0][0])}</b> ${esc(p[1][0])}`:`<b>${esc(p[0][0])}</b>`}</li>`;
/* the in-flight «?» panel of a Cessna flight: the airliners' lines (166 flyAction "help") without the gear, spoiler, reverse and gate-start keys */
const c7FlyHelpHTML=()=>`<b>الطيران</b><ul><li>العصا: اسحب للأسفل لرفع الأنف.</li><li>الدفع: المنزلق الأيمن.</li><li>الدفّة: المنزلق السفلي أو Q وE.</li><li>${esc(C7F_HELP.keys[0])}</li><li>${esc(C7F_HELP.none[0])}</li><li>اسحب على المشهد للتلفّت أو للدوران حول الطائرة.</li></ul>`;
/* tags the airliner-only parts of the form once, then shows the parts of the chosen aircraft */
function c7FlySetup(el){
  if(!el.dataset.c7f){ el.dataset.c7f="1";
    const q=s=>el.querySelector(s), sec=s=>{ const e=q(s); return e&&e.closest(".fsec"); }, tag=e=>{ if(e) e.setAttribute("data-c7x",""); };
    tag(q('[data-fo="scn"][data-fv="gate"]'));
    el.querySelectorAll('[data-fo="scn"]').forEach(b=>{ const t=C7F_SD[b.dataset.fv], sm=b.querySelector("small"), n=C7F_SN[b.dataset.fv], nb=b.querySelector("b");
      if(n&&nb){ tag(nb); nb.insertAdjacentHTML("afterend",`<b data-c7o hidden>${esc(n[0])}</b>`); }
      if(!t||!sm) return; tag(sm); sm.insertAdjacentHTML("afterend",`<small data-c7o hidden>${esc(t[0])}</small>`); });
    const hl=q(".fhelpd ul"); if(hl){ Array.prototype.slice.call(hl.children).forEach(li=>{ const t=li.textContent, k=/BCN/.test(t)?"":/\bR\b/.test(t)?"thr":/\bG\b/.test(t)&&/\bX\b/.test(t)?"keys":/Q\s*و\s*E/.test(t)?"rud":null;
        if(k===null) return; tag(li); if(k) li.insertAdjacentHTML("afterend",c7FlyHelpLi(C7F_HK[k])); });
      hl.insertAdjacentHTML("beforeend",`<li data-c7o hidden>${esc(C7F_HELP.none[0])}</li>`); }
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
/* the start bar's scenario (165 flySumHTML) and the flight's title (167 flyStart: «name · aircraft · airport») carry the Cessna's name */
(function(){
  const oH=flySumHTML, oS=flyStart;
  flySumHTML=function(){ const r=oH.apply(this,arguments); try{ const o=FLY.opts, a=FPH_SCN[o.scn], n=C7F_SN[o.scn]; if(c7Key(o.ac)&&a&&n) return r.split(">"+esc(a.ar)+"<").join(">"+esc(n[0])+"<"); }catch(e){} return r; };
  flyStart=function(){ const r=oS.apply(this,arguments); try{ const o=FLY.opts, a=FPH_SCN[o.scn], n=C7F_SN[o.scn], t=document.getElementById("fTtl");
    if(FLY.on&&c7Key(FLY.key)&&a&&n&&t&&t.textContent.indexOf(a.ar)===0) t.textContent=n[0]+t.textContent.slice(a.ar.length); }catch(e){ console.error(e); } return r; };
})();
/* the Cessna's scenarios load its own fuel choice (anything but full tanks is the reduced load: the airliners' "auto" would give the
   approach three quarters of an hour of fuel) and no freight; the airliner calls go through untouched.
   The autopilot's selected altitude at the start of the approach (the pattern altitude) and of the cruise (the cruise table's row) is a
   fact that waits for review: s.c7altHide keeps it off every readout (the autopilot panel's ALT window, the selected-altitude box and
   bug of the panel and of the compact HUD) until FPH_PROV marks the scenario's altitude show-safe (AMENDMENTS B1). The autopilot still
   holds it; the flag goes once the selected altitude is the student's (an ALT press) or follows the aircraft (autopilot off, flyDom).
   The approach starts with the approach mode armed: the start is on the localizer and the glide path at the throttle FPH_PROV solves
   for a steady descent on it (scn.approach.n1), so the autopilot couples at once and follows the glide path at the approach speed; in
   ALT hold at that throttle, without auto-thrust, the speed would bleed off and 161's speed limit on the climb would let it sink with
   ALT still showing. The student holds the speed with the throttle and lands by hand (FPT's c172 approach pilot arms APPR at its
   first tick, the same flight). */
const c7AltSourced=n=>{ const A=FPH_AC.c172, R=A&&A.scn&&A.scn[n]; if(!R||R.alt===undefined) return false; let p=null; try{ p=FPH_PROV.c172["FPH_AC.c172.scn."+n+".alt"]; }catch(e){} return !(p&&p.show===true); };
const c7AltHid=s=>!!(s&&s.c7altHide);
(function(){
  const o=fphScenario;
  fphScenario=function(key,name,op){ if(!c7Key(key)) return o.apply(this,arguments);
    op=Object.assign({},op||{}); op.fuel=op.fuel==="full"?"full":"std"; op.payload=0; const s=o.call(this,key,name,op);
    if(s&&s.ap&&c7AltSourced(s.scn)) s.c7altHide=true; if(s&&s.ap&&s.scn==="approach") s.ap.appr=true; return s; };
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
   HDG windows follow the aircraft while the autopilot is off, so the first press starts from where it flies; ALT steps 100 ft (the
   buttons only: Shift is the throttle key, 166 flyKey). The airliners' panels are rebuilt as they were on their next start. */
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
    if(a==="help"){ FLY.help=!FLY.help; const h=document.getElementById("fHelp"); if(h){ h.hidden=!FLY.help; h.innerHTML=FLY.help?c7FlyHelpHTML():""; } return; }
    const t=C7F_ACT[a==="spd+"||a==="spd-"?"athr":a]; if(t){ flyMsg(c7T(t),2.5); return; }
    const m=/^alt([+-])$/.exec(a); if(m){ const ap=s.ap, b=c7AltHid(s)?Math.round(fphInfo(s).alt/100)*100:ap.alt;   /* a hidden scenario altitude: the first press starts from where it flies */
      s.c7altHide=false; ap.on=true; ap.alt=fphApAlt(s,b+(m[1]==="+"?1:-1)*100).v; ap.vert="ALT"; ap.appr=false; flyApRefresh(); return; }
    return oA.apply(this,arguments); };
  flyDom=function(info){ const s=FLY.s; if(s&&info&&!s.ap.on&&c7Fly()){ s.c7altHide=false; s.ap.alt=fphApAlt(s,Math.round(info.alt/100)*100).v; s.ap.hdg=(Math.round(info.hdg)+360)%360; } return oD.apply(this,arguments); };
})();
/* the autopilot panel's ALT window: a dash while the selected altitude is the scenario's fact that waits for review (above) */
(function(){
  const o=flyApRefresh;
  flyApRefresh=function(){ const r=o.apply(this,arguments); const s=FLY.s, e=document.getElementById("fa_alt"); if(e&&c7Fly()&&c7AltHid(s)) e.textContent="—"; return r; };
})();

/* ---------- the Cessna's compact HUD (the outside and chase views; the cockpit view draws the Cessna's own panel, 186n, and falls back to this HUD if that panel is hidden by an error) ----------
   As 169 flyHud and 163 fhPFD / fhStrip / fhWarn, with what the Cessna has: the airspeed in KIAS (fphKias; the simulator's IAS is
   KCAS) with the airspeed indicator's arcs and red line from the verified speed facts, no Mach and no radio altitude, an FMA without a
   thrust mode, RPM with its red line in place of N1, no gear or spoiler row, the fuel in US gallons (no flow or endurance figure:
   those facts are not verified), a stall horn cue, OVER G (and a red G row) beyond the limit load (161 s.ev.overG, the verified load
   factors), a crosswind caution above the demonstrated crosswind (wind.max_demo_xwind), and no
   ALPHA FLOOR, TAIL STRIKE, GEAR or FIFTY / TEN call-outs. Every number drawn is the simulation's state or a verified fact. */
const c7FlyAStall=s=>{ const A=s.A; return (fphLerpArr(A.CLmax,s.flaps)-fphLerpArr(A.CL0,s.flaps))/A.CLa/FPH_D; };   /* the stall angle of attack at these flaps, degrees */
/* the autopilot cannot hold what it is asked: without auto-thrust 161 limits its climb by the airspeed (vsCap: nothing at sp.vr, a
   descent below it), so below vr, in ALT under the selected altitude or in V/S with a climb or level selected, it sinks. The FMA's
   vertical mode turns amber (here and on the panel, 186n) and the coach asks for power (C7F_B.apslow); the test is in the simulator's
   own speeds and shows no number */
const c7FlyApSlow=(s,info)=>{ const ap=s.ap; if(!ap.on||s.ground||s.A.athr!==false||!info||info.ias>=fphSpeeds(s).vr) return false; return ap.vert==="ALT"?info.alt<ap.alt:ap.vert==="VS"&&ap.vs>=0; };
const c7FlyHorn=(s,info)=>!s.ground&&(s.ev.stall||info.aoa>c7FlyAStall(s)-3);   /* the horn: within 3° of the stall angle (the strip's red AOA margin) */
const c7FlyXwKt=s=>Math.abs(s.wind.x)/FPH_KT;   /* the runway is 36 (heading 000): the crosswind is the east-west wind */
const c7FlyXwind=s=>{ const L=s.A.lim; return !!(L&&L.xwind)&&c7FlyXwKt(s)>L.xwind; };
function c7FlyPFD(g,W,H,k,info,s,ils,bm){
  const R=Math.max(52,Math.min(118,k)), cx=W/2, cy=H-R-(bm===undefined?Math.max(14,R*0.18):bm), tw=R*0.46, th=R*1.9, A=s.A, ap=s.ap, sp=A.spd||{};
  fhAttitude(g,cx,cy,R,info,ils,true);
  const kias=fphKias(s,info.ias), vne=sp.vne||A.Vmo, tx=cx-R-tw-R*0.1, fmt=v=>v>=20?String(Math.round(v)):"";
  fhTape(g,tx,cy,tw,th,kias,10,80,fmt,null,"L",kias>vne?FH.red:FH.ink);
  fhTape(g,cx+R+R*0.1,cy,tw,th,info.alt,100,800,v=>String(Math.round(v)),ap.on&&!c7AltHid(s)?ap.alt:null,"R",FH.ink);
  /* the airspeed indicator's markings on the tape's inner edge, outside the value box: white = flap operating range, green = normal
     operating range, yellow = caution range, red line = never exceed (speed.arc_white / arc_green / arc_yellow / vne, KIAS) */
  { const pp=th/80, x1=tx+tw, bh=Math.max(20,tw*0.34), y=v=>cy-(v-kias)*pp, bar=(a,c,w,o)=>{ if(!a) return; const y0=y(a[0]), y1=y(a[1]); g.fillStyle=c; g.fillRect(x1-(o||0)-w,y1,w,y0-y1); };
    g.save(); g.beginPath(); g.rect(tx,cy-th/2,tw,th/2-bh/2); g.rect(tx,cy+bh/2,tw,th/2-bh/2); g.clip();
    bar(sp.arcGreen,"#2fbf5a",tw*0.11); bar(sp.arcYellow,"#f2c230",tw*0.11); bar(sp.arcWhite,"#e8eef3",tw*0.06,tw*0.11);
    if(vne){ g.fillStyle=FH.red; g.fillRect(x1-tw*0.32,y(vne)-2,tw*0.32,4); }
    g.restore(); }
  fhText(g,"KIAS",tx+tw*0.5,cy+th/2+12,Math.max(10,R*0.12),"#aeb9c4");
  fhText(g,"GS "+Math.round(info.gs),tx+tw*0.5,cy+th/2+12+Math.max(13,R*0.16),Math.max(10,R*0.12),"#aeb9c4");
  const vsC=Math.abs(info.vs)>2000?FH.amb:FH.grn; fhText(g,(info.vs>=0?"+":"")+Math.round(info.vs/50)*50,cx+R+tw+R*0.2,cy,Math.max(11,R*0.14),vsC,"left");
  fhHeading(g,cx,cy-R-Math.max(34,R*0.46),R*1.6,info,ap.on||ap.lat?ap.hdg:null);
  /* flight mode annunciator: lateral, vertical, autopilot (no thrust mode: the throttle is the pilot's) */
  const fma=[ap.on?(ap.lat==="LOC"?"LOC":"HDG"):"—",ap.on?(ap.vert==="GS"?"G/S":ap.vert==="VS"?"V/S":"ALT"):"—",ap.on?"AP":"AP OFF"];
  const fw=R*0.6, fy=cy-R-Math.max(34,R*0.46)-Math.max(20,R*0.2);
  const slow=c7FlyApSlow(s,info); fma.forEach((t,i)=>fhText(g,t,cx+(i-1)*fw,fy,Math.max(10,R*0.13),(i===2&&!ap.on)||(i===1&&slow)?FH.amb:FH.grn));
}
/* RPM (the engine's tachometer: green to the red line, red above it; X when the engine is stopped), then flaps, brakes, angle of attack, g */
function c7FlyStrip(g,x,y,sz,s,info,rows){
  const A=s.A, red=(A.eng&&A.eng.redline)||(A.prop&&A.prop.rpm)||1, rpm=s.rpm?s.rpm[0]:0, on=!!s.eng[0], bw=sz*0.42, bh=sz*2.2, wB=sz*2.6, bx=(wB-sz*0.8-bw)/2;
  g.save(); g.translate(x,y); fhRound(g,-sz*0.4,-sz*0.8,wB,bh+sz*2.6,6); g.fillStyle=FH.panel; g.fill();
  fhText(g,"RPM",bx+bw/2,-sz*0.35,sz*0.62,"#9fb0c0");
  const f=Math.max(0.02,Math.min(1.04,rpm/red)), c=!on?FH.red:Math.round(rpm/10)*10>red?FH.red:FH.grn;   /* red from the reading (to 10 RPM): at the red line it is green */
  g.strokeStyle="#586673"; g.lineWidth=1.5; g.strokeRect(bx,0,bw,bh); g.fillStyle=c; g.fillRect(bx,bh*(1-Math.min(1,f)),bw,bh*Math.min(1,f));
  g.fillStyle=FH.red; g.fillRect(bx-3,-1,bw+6,2.5);   /* the red line */
  fhText(g,on?String(Math.round(rpm/10)*10):"X",bx+bw/2,bh+sz*0.6,sz*0.6,c);
  g.restore();
  const rx=x+wB+sz*0.3; g.save(); g.translate(rx,y);
  fhRound(g,-sz*0.3,-sz*0.8,sz*5.6,Math.min(bh+sz*2.6,sz*(rows*0.95+0.9)),6); g.fillStyle=FH.panel; g.fill();
  const row=(lab,val,col,i)=>{ fhText(g,lab,0,i*sz*0.95,sz*0.62,"#9fb0c0","left"); fhText(g,val,sz*5.2,i*sz*0.95,sz*0.72,col,"right"); };
  row("FLAPS",A.flaps[Math.round(s.flaps)]+"°"+(Math.abs(s.flaps-Math.round(s.flaps))>0.05?"~":""),FH.grn,0);
  row("BRAKE",s.brake>0.05?"ON":"OFF",s.brake>0.05?FH.amb:FH.ink,1);
  if(rows>2) row("AOA",info.aoa.toFixed(1)+"°",info.aoa>c7FlyAStall(s)-3?FH.red:FH.ink,2); if(rows>3) row("G",info.nz.toFixed(2),s.ev.overG?FH.red:FH.ink,3);
  g.restore();
}
/* the fuel on board in US gallons (the tanks' kg over the fuel's weight per gallon, galKg), coloured by the shared low / critical rule */
function c7FlyFuel(g,x,y,sz,s){
  const st=feFuelState(), gal=s.fuel/s.A.galKg, c=st&&(st.empty||st.crit)?FH.red:st&&st.low?FH.amb:FH.grn, w=sz*7.6, h=sz*1.9;
  g.save(); fhRound(g,x-sz*0.4,y-sz*0.2,w,h,6); g.fillStyle=FH.panel; g.fill(); fhText(g,"FUEL",x,y+sz*0.7,sz*0.62,"#9fb0c0","left"); fhText(g,Math.round(gal)+" GAL",x+sz*6.8,y+sz*0.7,sz*0.7,c,"right"); g.restore();
}
function c7FlyWarn(g,W,H,s,info,t){
  const w=[], ev=s.ev, gnd=s.ground;
  if(c7FlyHorn(s,info)) w.push(["STALL",FH.red]); if(ev.overG) w.push(["OVER G",FH.red]); if(ev.overspeed) w.push(["OVERSPEED",FH.red]); if(ev.flapWarn) w.push(["FLAPS OVERSPEED",FH.amb]);
  if(info.agl<1000&&info.vs<-1800&&!gnd) w.push(["SINK RATE",FH.amb]); if(info.agl<300&&info.vs<-2500&&!gnd) w.push(["PULL UP",FH.red]);
  try{ feFuelWarns(w,FH); }catch(e){}
  if(c7FlyXwind(s)&&(gnd||info.agl<1000)) w.push(["CROSSWIND",FH.amb]);
  w.slice(0,3).forEach(([txt,c],i)=>{ if(c===FH.red&&Math.floor(t*3)%2===0) return; fhText(g,txt,W/2,H*0.3+i*34,Math.max(18,Math.min(30,W*0.04)),c,"center",800); });
}
function c7FlyHud(info,ts){
  const ov=document.getElementById("fly"), cv=ov.querySelector("#flyHud"), g=cv.getContext("2d"), d=FLY.dpr||1, W=cv.width/d, H=cv.height/d, s=FLY.s;
  g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,W,H);
  const ils=fphIls(s), k=Math.min(W,H)*0.17, port=H>W*1.05;
  if(FLY.view==="cockpit") fgCockpitDraw(g,W,H,FLY.dtF||0.016,s,info);
  if(FLY.view==="cockpit"&&typeof fdDraw==="function"&&fdDraw(g,W,H,info,ts)){ c7FlyWarn(g,W,H,s,info,ts/1000); return; }   /* the Cessna's panel (186n, the "ga" family) replaces the compact HUD */
  c7FlyPFD(g,W,H,k,info,s,(s.ap.appr||(!s.ground&&ils.valid&&s.scn==="approach"))?ils:null,port?Math.min(215,H*0.26):undefined);
  const sz=Math.max(10,Math.min(14,W*0.016)), y=Math.max(70,H*0.13); c7FlyStrip(g,12,y,sz,s,info,H<460?3:4); c7FlyFuel(g,12,y+sz*4.3,sz,s);
  const ms=Math.max(96,Math.min(150,W*0.15)); fhMap(g,W-ms-10,Math.max(62,H*0.11),ms,s,info,FLY.range);
  c7FlyWarn(g,W,H,s,info,ts/1000);
}
/* the crosswind caution at the start (AMENDMENTS 18): above the demonstrated crosswind, with the fact's own text */
const C7F_XW=f=>[`الرياح الجانبية أكثر من الحد المُثبت للسيسنا (${f}).`,`The crosswind is above the Cessna's demonstrated limit (${f}).`];
{ const f=c7Fact("wind.max_demo_xwind"); if(f) c7Extra([C7F_XW(f)]); }
(function(){
  const oH=flyHud, oS=flyStart, oT=flyStop, oR=flyReset, oF=feFuelState, oST=flyScoreTouch;
  flyHud=function(info,ts){ if(!c7Fly()) return oH.apply(this,arguments); c7FlyHud(info,ts); };
  /* the flight deck during a Cessna flight is the Cessna's own panel (186n: FD_FAMILY.c172 = "ga"; the airliner PFD, ND, ECAM and fuel
     page in kg never draw for it); it starts on, and its state is put back after the flight, so a Cessna panel that switched itself off
     on an error (fdDraw's catch sets FD.ok = false) does not leave the airliners' deck off */
  flyStart=function(){ if(c7Key(FLY.opts&&FLY.opts.ac)&&C7F.fd===undefined){ C7F.fd=FD.ok; FD.ok=true; }
    let r; try{ r=oS.apply(this,arguments); } finally{ if(!FLY.on&&C7F.fd!==undefined){ FD.ok=C7F.fd; C7F.fd=undefined; } } return r; };
  flyStop=function(){ const r=oT.apply(this,arguments); if(C7F.fd!==undefined){ FD.ok=C7F.fd; C7F.fd=undefined; } return r; };
  flyReset=function(){ const r=oR.apply(this,arguments);
    try{ const s=FLY.s, f=c7Fact("wind.max_demo_xwind"); if(s&&c7Fly()&&f&&c7FlyXwind(s)) flyMsg(c7T(C7F_XW(f)),6); }catch(e){ console.error(e); } return r; };
  /* the fuel warnings: the airliners' endurance has a 500 kg/h floor (the Cessna burns a few dozen): its own flow, the same 45 / 20 minute rule */
  feFuelState=function(){ const st=oF.apply(this,arguments), s=FLY.s; if(!st||!s||!c7Key(s.key)) return st;
    const F=fphFuelCfg(s.key), fs=FEF.s===s&&FEF.ffS>=0?FEF.ffS:st.flow, base=s.ground?F.flow:Math.max(fs,0.6*F.flow), endur=s.fuel/Math.max(1e-6,base)*60;
    st.endurMin=endur; st.low=endur<45&&s.fuel<F.max*0.6; st.crit=endur<20&&s.fuel<F.max*0.6; return st; };
  /* the landing card's touchdown speed: KIAS, as the Cessna's airspeed indicator reads; its touchdown-zone stars (below): 168's own
     rule run with the touchdown at the aim point gives the sink-rate and centre-line stars, then the Cessna's band. A bounce: 168
     grades every touch on its own, so a hard first touch followed by a soft one scored the soft one (the light Cessna bounces
     easily). Touches less than C7F_BOUNCE s apart, before the card shows, are one landing: the first touch's point, centre line
     and speed, the worst sink rate and the fewest stars */
  const C7F_BOUNCE=10;
  flyScoreTouch=function(t){ if(!c7Fly()||!t) return oST.apply(this,arguments);
    const p=FLY.score, r=oST.call(this,Object.assign({},t,{z:FPH_RWY.tdz}));
    try{ const sc=FLY.score; if(sc){ sc.td=-t.z; sc.st=Math.max(0,sc.st-c7FlyTdzMiss(sc.td)); sc.ias=fphKias(FLY.s,t.ias); sc.c7t=t.t;
      if(p&&p!==sc&&!FLY.scoreShown&&typeof p.c7t==="number"&&t.t>=p.c7t&&t.t-p.c7t<C7F_BOUNCE)
        FLY.score=Object.assign({},p,{sink:Math.max(p.sink,sc.sink),st:Math.min(p.st,sc.st),c7t:t.t,c7b:(p.c7b||0)+1}); } }catch(e){} return r; };
})();
/* the landing card's touchdown zone for the Cessna: 168's band (a star off before 150 m or past 1000 m, «المثالي بين 150 و900» on the
   card) is an airliner's long flare, with numbers from no fact, and took a star off a normal light-aircraft touchdown. The Cessna's
   comes from the glide path's aim point (FPH_RWY.tdz, the runway the airliners share): a star off before the threshold or more than the
   aim point's distance past it, a second one before the threshold or past half the runway; the card says where the ideal is in words,
   with no number (AMENDMENTS B1), and the coach's comment on the touchdown point (103 bobFlightScore, below) follows the same band */
const c7FlyTdzOk=td=>td>=0&&td<=-2*FPH_RWY.tdz;
const c7FlyTdzMiss=td=>(c7FlyTdzOk(td)?0:1)+(td<0||td>FPH_RWY.len/2?1:0);
/* the card's line «مكان اللمس بعد بداية المدرج: <b>…</b> (المثالي بين …)» is translated as one sentence; with the words in their own
   span, the label, the distance and the words are three pieces with their own English */
const C7F_TDZ=["(المثالي: قرب نقطة التصويب على مسار الهبوط)","(ideal: near the glide path's aiming point)"], C7F_TDL=["مكان اللمس بعد بداية المدرج:","Touchdown point past the runway start:"];
c7Extra([C7F_TDZ,C7F_TDL]);
(function(){
  const o=flyScore;
  flyScore=function(t,crash){ const r=o.apply(this,arguments);
    try{ const el=document.getElementById("fScore"); if(!crash&&c7Fly()&&el) el.querySelectorAll("li").forEach(li=>{ const n=li.lastChild; if(!n||n.nodeType!==3||!/المثالي بين/.test(n.nodeValue)) return;
      const sp=document.createElement("span"); sp.textContent=C7F_TDZ[0]; li.replaceChild(document.createTextNode(" "),n); li.appendChild(sp); }); }catch(e){ console.error(e); }
    return r; };
})();

/* ---------- the coach (103 Bobby) in a Cessna flight ----------
   Dropped: the lines that do not apply to it (raise the gear after takeoff: fixed gear; the failed engine's rudder side: one engine on
   the centre line; tail strike; lower the gear). Its own: the engine failure just after takeoff (lower the nose, land straight ahead;
   the verified engine-failure speeds in the caption), the landing roll (no spoilers or reverse), the advice line in KIAS (the Vy and
   approach-speed facts, never the simulator's sp.v2 in KCAS), the briefings and the overrun comment (no reverse thrust). Spoken lines
   carry no number (the numbers are in the captions and the advice text); every pair has its English (c7Extra: bobSay translates). */
const C7F_DROP=["gup","fdl","fdr","tail","gearw","gdn"];
const C7F_B={
  engfail:["توقف المحرك! أنزل الأنف للحفاظ على السرعة، واهبط أمامك مباشرة.","Engine failure! Lower the nose to keep your airspeed and land straight ahead."],
  efMsg:["توقف المحرك! أنزل الأنف واهبط أمامك.","Engine failure! Lower the nose and land straight ahead."],
  roll:["خفّف الدفع إلى الأدنى، وحافظ على خط المنتصف بالدفّة، واضغط الفرامل.","Throttle to idle, keep the centre line with the rudder, and brake."],
  rollC:["خفّف الدفع إلى الأدنى، وحافظ على خط المنتصف بالدفّة، واضغط الفرامل (B).","Throttle to idle, keep the centre line with the rudder, and brake (B)."],
  vy0:["حافظ على سرعة أفضل معدل صعود وراقب الأفق.","Hold the best rate-of-climb speed and watch the horizon."],
  app0:["حافظ على سرعة الاقتراب وراقب المدرج.","Hold the approach speed and watch the runway."],
  overrun:["خرجت الطائرة من نهاية المدرج. خفّف الدفع إلى الأدنى واضغط الفرامل مبكراً.","The aircraft ran off the end of the runway. Close the throttle and brake earlier."]};
const C7F_BR={
  takeoff:["أهلاً، أنا ميسلون مساعدك في الإقلاع. ادفع الدفع إلى الأقصى وحرّر الفرامل، وعند سرعة الرفع اسحب العصا بلطف، ثم اصعد بسرعة أفضل معدل صعود.","Hi, I'm Maysaloon, your takeoff assistant. Push the throttle to full and release the brakes; at rotation speed pull the stick gently, then climb at the best rate-of-climb speed."],
  approach:["أنت على مسار الهبوط والقلابات كاملة، والطيار الآلي يتبعه. ثبّت سرعة الاقتراب بالدفع، ثم افصل الطيار الآلي قرب الأرض وهبّط يدوياً.","You are on the glide path with full flaps, and the autopilot is following it. Hold the approach speed with the throttle, then disconnect the autopilot near the ground and land by hand."],
  cruise:["رحلة حرة. جرّب الطيار الآلي والكاميرات، والسيسنا بلا دفع آلي، فاضبط الدفع بيدك.","A free flight. Try the autopilot and the cameras; the Cessna has no autothrottle, so set the throttle by hand."],
  engineout:["في هذا الإقلاع سيتوقف المحرك بعد الإقلاع بقليل. أنزل الأنف فوراً للحفاظ على السرعة، واهبط أمامك مباشرة.","In this takeoff the engine will stop shortly after liftoff. Lower the nose at once to keep your airspeed, and land straight ahead."]};
/* the lines with a verified fact in them (built once: the fact's text is fixed) */
{ const F=k=>c7Fact(k), nf=F("speed.engine_fail_after_to_noflap"), wf=F("speed.engine_fail_after_to_flaps"), vy=F("speed.vy_sl"), ap=F("speed.approach_flaps30");
  if(nf&&wf) C7F_B.engfailC=[`توقف المحرك! أنزل الأنف: ${nf} بلا قلابات، ${wf} مع القلابات. اهبط أمامك مباشرة.`,`Engine failure! Lower the nose: ${nf} flaps up, ${wf} with flaps. Land straight ahead.`];
  if(vy) C7F_B.vy=[`حافظ على سرعة أفضل معدل صعود، ${vy}، وراقب الأفق.`,`Hold the best rate-of-climb speed, ${vy}, and watch the horizon.`];
  if(ap) C7F_B.app=[`حافظ على سرعة الاقتراب، ${ap}، وراقب المدرج.`,`Hold the approach speed, ${ap}, and watch the runway.`];
  if(ap){ C7F_B.slowC=[`سرعتك أقل من سرعة الاقتراب (${ap}). زد الدفع قليلاً.`,`You are below the approach speed (${ap}). Add a little throttle.`]; C7F_B.fastC=[`سرعتك أعلى من سرعة الاقتراب (${ap}). خفّف الدفع قليلاً.`,`You are above the approach speed (${ap}). Ease the throttle back a little.`]; } }
/* the approach speed against the verified range (speed.approach_flaps30, KIAS) as the airspeed indicator reads it: the airliners'
   «slow» and «fast» (103) compare the simulator's KCAS with vref − 2 and vref + 22, which called the lower part of the range slow.
   Below the range «slow», above it «fast», under 103's own conditions for them (above 350 ft on the glide path's last 9 km, 103's
   values); without the verified range, neither */
C7F_B.slow=["سرعتك أقل من سرعة الاقتراب. زد الدفع قليلاً.","You are below the approach speed. Add a little throttle."];
C7F_B.fast=["سرعتك أعلى من سرعة الاقتراب. خفّف الدفع قليلاً.","You are above the approach speed. Ease the throttle back a little."];
const c7FlyNum=k=>{ try{ const f=C7D.facts[k]; if(!f||f.status!=="verified") return null; const v=String(f.value).split(/[–-]/).map(Number); return v.length&&v.every(x=>Number.isFinite(x))?v:null; }catch(e){ return null; } };   /* a verified fact as numbers ([v] or [lo, hi]), as 186n c7GaNum */
const C7F_APP=c7FlyNum("speed.approach_flaps30");
function c7FlyAppSpd(s,info){
  const R=C7F_APP; if(!R||R.length<2||s.scn!=="approach"||s.ground||!info||!(info.agl>350)||!(s.p.z<9000)||!fphIls(s).valid) return null;
  const k=Math.round(fphKias(s,info.ias)), o=(id,p,cd)=>({k:id,t:C7F_B[id][0],p,cd,c:C7F_B[id+"C"]?C7F_B[id+"C"][0]:undefined});
  return k>R[1]?o("fast",2,15000):k<R[0]?o("slow",3,10000):null;
}
c7Extra(Object.keys(C7F_B).map(k=>C7F_B[k]).concat(Object.keys(C7F_BR).map(k=>C7F_BR[k])));
(function(){
  const oC=bobFlightCands, oAd=bobFlightAdvice, oB=bobFlightBrief, oSc=bobFlightScore, oE=flyEngFailMsg;
  bobFlightCands=function(s,info){ const c=oC.apply(this,arguments); if(!s||!c7Key(s.key)) return c;
    const out=c.filter(x=>C7F_DROP.indexOf(x.k)<0&&x.k!=="slow"&&x.k!=="fast").map(x=>{
      if(x.k==="engfail") return Object.assign({},x,{t:C7F_B.engfail[0],c:C7F_B.engfailC?C7F_B.engfailC[0]:undefined});
      if(x.k==="roll") return Object.assign({},x,{t:C7F_B.roll[0],c:C7F_B.rollC[0]});
      return x; });
    const v=c7FlyAppSpd(s,info); if(v) out.push(v); return out; };
  bobFlightAdvice=function(s,info){ if(!s||!c7Key(s.key)||s.ground||s.scn==="cruise") return oAd.apply(this,arguments);
    const c=bobFlightCands(s,info).sort((a,b)=>b.p-a.p)[0]; if(c) return c.t;
    return s.scn==="approach"?(C7F_B.app||C7F_B.app0)[0]:(C7F_B.vy||C7F_B.vy0)[0]; };
  bobFlightBrief=function(){ const s=FLY.s; if(!s||!c7Key(s.key)||typeof bobSay!=="function") return oB.apply(this,arguments);
    BOBF.seen={}; BOBF.once={}; BOBF.lastHint=performance.now(); BOBF.hold=performance.now()+3500; BOBF.key="";
    const T=C7F_BR[s.scn]; try{ bobStop(); }catch(e){} if(T&&FLY.opts.hints) bobSay(T[0],{priority:"high",group:"brief",mood:"idle"}); bobFlightSync(); };
  /* the comment on a Cessna landing: inside its touchdown zone (186m c7FlyTdzOk) none on the touchdown point (103 is given the aim point);
     past it, 103's «far from the start of the runway» (103 is given the runway's length, past its own band); before the threshold, 103's own */
  bobFlightScore=function(sc,crash){ if(!crash&&sc&&c7Fly()&&sc.td>=0) return oSc.call(this,Object.assign({},sc,{td:c7FlyTdzOk(sc.td)?-FPH_RWY.tdz:Math.max(sc.td,FPH_RWY.len)}),crash);
    if(!(crash&&FLY.crashSeen==="overrun"&&c7Fly())||typeof bobSay!=="function") return oSc.apply(this,arguments);
    try{ bobStop(); }catch(e){} bobSay(C7F_B.overrun[0],{priority:"high",mood:"idle",key:"fscore",keyMs:2500}); };
  /* the simulator's message at the scenario's failure (168 flyInputs → flyEngFailMsg: hold the heading with the rudder, an airliner's
     asymmetric thrust): the Cessna's single engine has its own, from the first frame */
  flyEngFailMsg=function(s){ return s&&c7Key(s.key)?c7T(C7F_B.efMsg):oE.apply(this,arguments); };
})();

/* ---------- D8: the coach when the Cessna's one engine stops, and the AI's picture of a Cessna flight ----------
   The takeoff scenario's failure (s.failAt, one wingspan up) keeps the D7 line above: lower the nose and land straight ahead, with the
   engine-failure-after-takeoff speeds in the caption. Any other stop in the air (the tanks run dry: 161 sets s.eng[0] false) is a glide:
   hold the best glide speed (speed.best_glide in the caption) and pick a field ahead to land in, then a reminder every half minute. With
   the engine stopped the stall alert asks only for the nose (there is no power to add). The question to the AI (bobFlightPrompt, 170
   flyCoach) describes the Cessna as it is: one piston engine and a propeller, fixed gear, no autothrottle, spoilers or reverse; its
   airspeed in KIAS (fphKias), and as reference speeds only the verified facts (never the simulator's KCAS rotation and approach
   references), so an answer has no number but the aircraft's own. */
C7F_B.glide=["توقف المحرك! ثبّت سرعة أفضل انزلاق، واختر حقلاً مناسباً للهبوط أمامك.","Engine failure! Hold the best glide speed and pick a suitable field ahead to land in."];
C7F_B.glide2=["حافظ على سرعة أفضل انزلاق، وتوجّه إلى الحقل الذي اخترته.","Keep the best glide speed and head for the field you picked."];
C7F_B.stall0=["الطائرة ستفقد الرفع! أنزل الأنف للحفاظ على السرعة.","The aircraft is about to stall! Lower the nose to keep your airspeed."];
{ const bg=c7Fact("speed.best_glide"); if(bg) C7F_B.glideC=[`توقف المحرك! ثبّت سرعة أفضل انزلاق، ${bg}، واختر حقلاً مناسباً للهبوط أمامك.`,`Engine failure! Hold the best glide speed, ${bg}, and pick a suitable field ahead to land in.`]; }
c7Extra(["glide","glide2","stall0","glideC"].filter(k=>C7F_B[k]).map(k=>C7F_B[k]));
const c7FlyGlide=s=>!s.ground&&s.eng[0]===false&&!(s.failDone&&s.failAt);   /* the engine stopped in the air, not by the takeoff scenario's failure */
/* the autopilot below its speed (c7FlyApSlow above): add power, or take it off and fly by hand */
C7F_B.apslow=["السرعة منخفضة فلا يستطيع الطيار الآلي تثبيت الارتفاع. زد الدفع.","The airspeed is too low for the autopilot to hold the altitude. Add throttle."];
c7Extra([C7F_B.apslow]);
(function(){
  const oC=bobFlightCands, oP=bobFlightPrompt;
  bobFlightCands=function(s,info){ const c=oC.apply(this,arguments); if(!s||!c7Key(s.key)) return c;
    const out=c.map(x=>x.k==="stall"&&s.eng[0]===false?Object.assign({},x,{t:C7F_B.stall0[0]}):x);
    if(c7FlyGlide(s)) out.push({k:"glide",t:C7F_B.glide[0],p:3,cd:1e9,c:C7F_B.glideC?C7F_B.glideC[0]:undefined},{k:"glide2",t:C7F_B.glide2[0],p:2,cd:30000});
    else if(c7FlyApSlow(s,info)) out.push({k:"apslow",t:C7F_B.apslow[0],p:3,cd:12000});
    return out; };
  bobFlightPrompt=function(s,info,q){ if(!s||!c7Key(s.key)) return oP.apply(this,arguments);
    const ils=fphIls(s), w=FLY_WIND[FLY.opts.wind]||FLY_WIND.calm, F=c7Fact, on=s.eng[0]!==false, rpm=s.rpm?Math.round(s.rpm[0]/10)*10:0;
    const ref=[["أفضل معدل صعود","speed.vy_sl"],["الاقتراب بالقلابات الكاملة","speed.approach_flaps30"],["أفضل انزلاق بلا محرك","speed.best_glide"],["بعد توقف المحرك في الإقلاع بلا قلابات","speed.engine_fail_after_to_noflap"],["ومع القلابات","speed.engine_fail_after_to_flaps"],["لا تتجاوزها أبداً","speed.vne"]]
      .map(([t,k])=>F(k)?t+" "+F(k):"").filter(Boolean).join("، ");
    return `${typeof myUserCtx==="function"?myUserCtx()+"\n":""}أنت «ميسلون»، مهندس طيران ودود ومدرّب طيران على محاكٍ تعليمي مبسّط (وليس أداة تدريب حقيقية). الطائرة: ${FPH_AC[FLY.key].name}، طائرة تدريب خفيفة بمحرك مكبسي واحد ومروحة، عجلاتها ثابتة، وليس فيها دفع آلي ولا سبويلر ولا عكس دفع. مرحلة الطيران: ${c7ScnAr(s.scn)}.
الحالة الآن: الارتفاع ${Math.round(info.alt)} قدم (عن الأرض ${Math.round(info.agl)})، السرعة المؤشرة ${Math.round(fphKias(s,info.ias))} عقدة، معدل الصعود ${Math.round(info.vs)} قدم في الدقيقة، ميلان الأنف ${info.pitch.toFixed(0)} درجة، الميلان الجانبي ${info.bank.toFixed(0)} درجة، الاتجاه ${Math.round(info.hdg)} درجة، القلابات ${s.A.flaps[Math.round(s.flaps)]} درجة، الدفع ${Math.round(Math.max(0,s.lever)*100)}%، المحرك ${on?`يعمل (${rpm} دورة في الدقيقة)`:"متوقف"}، الطيار الآلي ${s.ap.on?"مفعّل":"مفصول"}، على الأرض: ${s.ground?"نعم":"لا"}، الرياح: ${w.ar}${ils.valid&&!s.ground?`، انحراف الموجّه ${ils.loc.toFixed(1)} درجة وانحراف مسار الهبوط ${ils.gs.toFixed(1)} درجة`:""}.
سرعات هذه الطائرة من دليلها (سرعة مؤشرة): ${ref||"لا شيء"}.
أحداث حديثة: ${FLY.evLog.slice(-4).join("، ")||"لا شيء"}.
${FLY.score?`نتيجة الهبوط: معدل النزول ${Math.round(FLY.score.sink)} قدم في الدقيقة، انحراف ${FLY.score.off.toFixed(1)} متر، اللمس بعد ${Math.round(FLY.score.td)} متر.\n`:""}قواعد: لا تخترع أرقاماً، ولا تذكر سرعة غير سرعات هذه الطائرة المذكورة. لا تتكلم عن رفع العجلات أو السبويلر أو عكس الدفع، فليست في هذه الطائرة. أجب بجملتين قصيرتين على الأكثر، بصيغة أمر مباشر وواضحة، بالعربية الفصحى المبسّطة، بلا رموز ولا اختصارات إنجليزية ولا أرقام طويلة، لأن الجواب سيُقال بصوتك. ${q?"سؤال الطالب: "+q:"ماذا يجب أن أفعل الآن؟"}`; };
})();

/* ---------- D8: beyond the limit load (161 s.ev.overG: the load factor past load.normal_pos_flaps_up, load.normal_pos_flaps_down with
   any flaps, or load.normal_neg_flaps_up) ----------
   The HUD shows OVER G and a red G row (c7FlyWarn, c7FlyStrip above); the coach says to ease the stick, with the limit that applies in
   the caption (none for a negative load with flaps down: the negative limit fact is the flaps-up one); the AI's recent events get it
   (FLY.evLog, once per excursion). */
C7F_B.overg=["تجاوزت حد الحمل على هيكل الطائرة! خفّف حركة العصا بلطف.","Over the airframe's load limit! Ease off the stick gently."];
{ const L={up:c7Fact("load.normal_pos_flaps_up"),dn:c7Fact("load.normal_pos_flaps_down"),neg:c7Fact("load.normal_neg_flaps_up")};
  Object.keys(L).forEach(k=>{ if(L[k]) C7F_B["overg_"+k]=[`تجاوزت حد الحمل (${L[k]})! خفّف حركة العصا بلطف.`,`Over the load limit (${L[k]})! Ease off the stick gently.`]; }); }
c7Extra(["overg","overg_up","overg_dn","overg_neg"].filter(k=>C7F_B[k]).map(k=>C7F_B[k]));
(function(){
  const oC=bobFlightCands, oE=flyEvents;
  bobFlightCands=function(s,info){ const c=oC.apply(this,arguments); if(!s||!c7Key(s.key)||!s.ev.overG) return c;
    const nz=s.last&&s.last.nz, cap=C7F_B[nz<0?(s.flaps>0?"":"overg_neg"):(s.flaps>0?"overg_dn":"overg_up")];
    c.push({k:"overg",t:C7F_B.overg[0],p:3,cd:8000,c:cap?cap[0]:undefined}); return c; };
  /* per frame, beside the touchdown and the crash (168 flyEvents): once per excursion past the limit */
  flyEvents=function(){ const s=FLY.s; if(s&&c7Key(s.key)){ const o=!!s.ev.overG; if(o&&!s.c7og) FLY.evLog.push("over-g"); s.c7og=o; } return oE.apply(this,arguments); };
})();

/* ---------- D8: the controller for the Cessna (111 faAtcStep) ----------
   The airliners' intro and departure lines are not the Cessna's: «maintain flight level three five zero», «climb and maintain five
   thousand feet» and «expect ILS ... descend and maintain two thousand» are an airliner's (and the controller's altitude prompts then
   print those feet). A Cessna flight gets local, VFR-style lines instead: the takeoff clearance, the traffic pattern after liftoff at
   «the usual pattern altitude» (no number: the pattern altitude is not a verified fact), the landing clearance on final, «maintain VFR»
   in the cruise, the controller's answer when the engine stops, and the welcome after a landing. No cleared altitude (FAC.altCl stays
   null), so no altitude prompt; the trip lines (route, top of descent, «the autopilot flares») never come, as a Cessna has no trip
   (FLY.opts.dest, above). The radio line is English phraseology, the explanation and the next action come in ar and en (111 picks one
   by the language). */
const C7F_ATC={
  tof:{en:"Birjis one, runway three six, cleared for takeoff.",
    ex:{ar:"مصرّح بالإقلاع من المدرج 36. ادفع الدفع إلى الأقصى وحرّر الفرامل.",en:"Cleared for takeoff runway 36. Push the throttle to full and release the brakes."},
    expect:{ar:"ادفع الدفع إلى الأقصى.",en:"Throttle to full."}},
  air:{en:"Birjis one, climb to pattern altitude, make left traffic runway three six.",
    ex:{ar:"اصعد إلى ارتفاع الدورة المعتاد، ثم دُر يساراً في دورة المطار حول المدرج 36.",en:"Climb to the usual pattern altitude, then fly a left-hand traffic pattern around runway 36."},
    expect:{ar:"اصعد بسرعة أفضل معدل صعود.",en:"Climb at the best rate-of-climb speed."}},
  app:{en:"Birjis one, runway three six, cleared to land.",
    ex:{ar:"مصرّح بالهبوط على المدرج 36. أنت على الاقتراب النهائي من ارتفاع الدورة المعتاد: ثبّت سرعة الاقتراب بالدفع، ثم هبّط يدوياً.",en:"Cleared to land runway 36. You are on final from the usual pattern altitude: hold the approach speed with the throttle, then land by hand."},
    expect:{ar:"ثبّت سرعة الاقتراب بالدفع.",en:"Hold the approach speed with the throttle."}},
  cru:{en:"Birjis one, radar contact. Maintain VFR.",
    ex:{ar:"مراقبة الرادار مفعّلة. واصل الطيران بالرؤية (VFR) على ارتفاعك الحالي.",en:"Radar contact. Keep flying by sight (VFR) at your present altitude."},
    expect:{ar:"حافظ على ارتفاعك واتجاهك.",en:"Hold your altitude and heading."}},
  ef:{en:"Birjis one, roger engine failure. Land at your discretion.",
    ex:{ar:"علِم المراقب بتوقف المحرك. أنزل الأنف فوراً للحفاظ على السرعة، واهبط في أنسب مكان أمامك.",en:"The controller knows the engine has stopped. Lower the nose at once to keep your airspeed, and land at the best spot ahead."},
    expect:{ar:"أنزل الأنف واهبط أمامك.",en:"Lower the nose and land ahead."}}};
(function(){
  const oA=faAtcStep;
  faAtcStep=function(dt){ const s=FLY.s; if(!FAC.on||!s||!c7Key(s.key)) return oA.apply(this,arguments);
    const d=FAC.done; d.introB=true; d.airB=true;   /* 111 skips its intro and departure lines; the rest (the clock, the throttled checks) runs as before */
    oA.apply(this,arguments); if(!FAC.on) return; const scn=FAC.scn;
    /* each line once (faAtcSay marks its key in FAC.done) */
    if(!d.intro&&FAC.t>0.2) faAtcSay(scn==="approach"?C7F_ATC.app:scn==="cruise"?C7F_ATC.cru:C7F_ATC.tof,"intro");   /* takeoff, engine-out (the failure comes after liftoff): the takeoff clearance */
    if(!d.air&&scn==="takeoff"&&!s.ground&&s.last&&s.last.agl>400) faAtcSay(C7F_ATC.air,"air");
    if(!d.c7ef&&!s.ground&&s.eng[0]===false) faAtcSay(C7F_ATC.ef,"c7ef");   /* the scenario's failure, or an engine that ran dry */
    if(!d.td&&s.ev.touch&&s.eng[0]!==false) faAtcSay(faLn("td"),"td");   /* a powered landing: «vacate the runway when able» (not after a forced landing) */
  };
})();

/* ---------- D8: the Cessna's sound (134 ffSndBuild / ffSndUpdate / ffSndStopGraph; 134 itself is untouched) ----------
   A piston engine on a direct-drive propeller instead of turbofans: one harmonic voice at the engine-cycle frequency (RPM / 120: every
   cylinder fires once in two turns), strongest at the firing order (engine.cylinders, verified: cylinders / 2 per turn) and at the blade
   pass (A.prop.blades per turn), with a little of every half order for the uneven cylinders; an exhaust bark (noise pulsed at the firing
   rate); the propeller's swish. They follow s.rpm[0] (also windmilling after a failure, without the firing) and the shaft power
   (s.pw[0] / A.prop.P). The stall warning is a horn on the alert bus, driven by the HUD's own stall-warning margin (c7FlyHorn: within
   3° of the stall angle), with a voice of its own (C7_HORN, c7SndBuild below), not the airliners' configuration horn.
   The turbofan whine and roar, the core roar, the stick shaker and the overspeed clacker (an airliner's) are disconnected for the
   Cessna. Procedural WebAudio only, no files; about 20 more nodes. Timbre levels are design values. The airliners' graph is unchanged
   (ffS.p7 stays null). */
/* the stall horn's sound-design values: the reed's pitch (Hz), the flutter's rate (Hz) and depth (a fraction of the pitch), the breath's level */
const C7_HORN={f:440,lfo:5.5,fl:0.012,br:0.6};
function c7SndBuild(){
  const ctx=ffS.ctx, A=FPH_AC.c172, G=ffS.g, bl=(A.prop&&A.prop.blades)||0, fc=C7D.facts&&C7D.facts["engine.cylinders"], cyl=fc&&fc.status==="verified"?+fc.value:0;
  ffS.eng.forEach(e=>{ try{ e.ng.disconnect(); e.wg.disconnect(); }catch(x){} }); ["core","stall","clack"].forEach(k=>{ try{ G[k].g.disconnect(); }catch(x){} });
  const N=()=>{ const s=ctx.createBufferSource(); s.buffer=ffS.buf; s.loop=true; ffS.src.push(s); s.start(0,Math.random()*1.5); ffS.nodes++; return s; },
    O=()=>{ const o=ctx.createOscillator(); ffS.src.push(o); ffS.nodes++; return o; }, Gn=v=>{ const g=ctx.createGain(); g.gain.value=v; ffS.nodes++; return g; },
    F=(t,f,q)=>{ const b=ctx.createBiquadFilter(); b.type=t; b.frequency.value=f; b.Q.value=q; ffS.nodes++; return b; };
  /* the harmonic voice: index m = order × 2 */
  const K=40, re=new Float32Array(K+1), im=new Float32Array(K+1);
  for(let m=1;m<=K;m++){ let a=0.05/m; if(cyl&&m%cyl===0) a+=1/Math.sqrt(m/cyl); if(bl&&m%(2*bl)===0) a+=0.45/(m/(2*bl)); im[m]=a; }
  const o=O(); try{ o.setPeriodicWave(ctx.createPeriodicWave(re,im)); }catch(x){ o.type="sawtooth"; } o.frequency.value=1;
  const lp=F("lowpass",1400,0.6), hg=Gn(0); o.connect(lp); lp.connect(hg); hg.connect(ffS.bus); o.start();
  /* exhaust: noise pulsed at the firing rate (the pulse adds to the gain's own level) */
  const ns=N(), bp=F("bandpass",320,0.9), ng=Gn(0), mo=O(), mg=Gn(0); mo.type="square"; mo.frequency.value=1; ns.connect(bp); bp.connect(ng); ng.connect(ffS.bus); mo.connect(mg); mg.connect(ng.gain); mo.start();
  /* the propeller's swish */
  const ps=N(), pb=F("bandpass",500,0.7), pg=Gn(0); ps.playbackRate.value=0.9; ps.connect(pb); pb.connect(pg); pg.connect(ffS.bus);
  /* the stall horn (alert bus): a light aircraft's warning is a reed blown by the air the wing draws in near the stall, a reedy wail
     rather than an electric tone. A reed's tone (every harmonic, the even ones softer, rolling off with the order) through a soft
     resonance, a slow flutter of its pitch, and the breath of the air through it (noise through a narrow band). Pitch, flutter, mix and
     resonance are sound-design values, not a measurement of any horn; the pitch rises a little as the wing goes deeper into the
     warning (c7SndUpdate). */
  const HK=24, hr=new Float32Array(HK+1), hi=new Float32Array(HK+1); for(let m=1;m<=HK;m++) hi[m]=(m%2?1:0.5)/Math.pow(m,1.1);
  const ho=O(), hres=F("peaking",C7_HORN.f*3,2), hn=Gn(0); try{ ho.setPeriodicWave(ctx.createPeriodicWave(hr,hi)); }catch(x){ ho.type="sawtooth"; } ho.frequency.value=C7_HORN.f;
  hres.gain.value=6; ho.connect(hres); hres.connect(hn);
  const hl=O(), hd=Gn(C7_HORN.f*C7_HORN.fl); hl.frequency.value=C7_HORN.lfo; hl.connect(hd); hd.connect(ho.frequency);
  const hb=N(), hbf=F("bandpass",C7_HORN.f*2,4), hbg=Gn(C7_HORN.br); hb.connect(hbf); hbf.connect(hbg); hbg.connect(hn);
  hn.connect(ffS.abus); ho.start(); hl.start();
  ffS.p7={o,hg,lp,bp,ng,mo,mg,pb,pg,ho,hn,hl,cyl,bl};
}
function c7SndUpdate(info,s){
  const P=ffS.p7, ctx=ffS.ctx, A=s.A, t=ctx.currentTime, T=(p,v,k)=>p.setTargetAtTime(v,t,k||0.1);
  const rpm=Math.max(0,s.rpm?s.rpm[0]:0), on=s.eng[0]!==false, x=Math.min(1.1,rpm/A.prop.rpm), ld=on?Math.max(0,Math.min(1,s.pw[0]/A.prop.P)):0,
    cyc=Math.max(1,rpm/120), fire=Math.max(1,rpm/60*(P.cyl?P.cyl/2:(P.bl||1)));   /* no cylinder fact: the blade pass */
  T(P.o.frequency,cyc,0.06); T(P.hg.gain,on&&rpm>200?0.06+0.22*ld:0,0.1); T(P.lp.frequency,700+1500*ld,0.15);
  T(P.mo.frequency,fire,0.06); T(P.bp.frequency,180+3*fire,0.12); const ex=on&&rpm>200?0.05+0.2*ld:0; T(P.ng.gain,ex,0.1); T(P.mg.gain,ex*0.8,0.1);
  T(P.pg.gain,0.16*x*x,0.15); T(P.pb.frequency,300+900*Math.min(1,x),0.2);
  const hz=c7FlyHorn(s,info), dp=hz&&isFinite(info.aoa)?Math.max(0,Math.min(1,(info.aoa-(c7FlyAStall(s)-3))/3)):0;   /* 0 at the warning's onset, 1 at the stall angle */
  T(P.hn.gain,hz?0.22:0,0.02); T(P.ho.frequency,C7_HORN.f*(1+0.05*dp),0.08);   /* paused, muted or crashed: 134 already silences the alert bus */
}
(function(){
  const oB=ffSndBuild, oU=ffSndUpdate, oG=ffSndStopGraph;
  ffSndBuild=function(n){ ffS.p7=null; const ok=oB.apply(this,arguments); if(ok&&c7Key(ffS.key)) try{ c7SndBuild(); }catch(e){ ffS.p7=null; } return ok; };
  /* 134 updates at about 25 Hz and zeroes ffS.acc when it does: the Cessna's voices follow on the same ticks */
  ffSndUpdate=function(info,s,dt){ const r=oU.apply(this,arguments); if(ffS.p7&&ffS.ctx&&ffS.acc===0&&s&&c7Key(s.key)) try{ c7SndUpdate(info,s); }catch(e){} return r; };
  ffSndStopGraph=function(){ ffS.p7=null; return oG.apply(this,arguments); };
})();
