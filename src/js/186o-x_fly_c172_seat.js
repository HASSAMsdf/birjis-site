/* ---------- Cessna 172: the view from the pilot's seat (D10, prefix c7s) ----------
   In the cockpit view every drawable of the own aircraft goes to render layer 1 (164 flyCockpitHide): the airliners' cabin, nose and
   engines would otherwise stand inside the camera. From a light aircraft's seat the pilot sees parts of it outside the glass: the cowling
   ahead, the wings overhead and their struts through the door windows, the wheels when looking down. For the Cessna a second pass draws
   those parts right after the world (169 flyHud runs right after 168's ren.render; this file wraps it):
   - the parts go to their own layers after flyCockpitHide (layer 2: wing, skin, wingtip, aileron, flap, strut, cowling, spinner; layer 3:
     the gear and the wing's small fittings; layer 4: the propeller blades, only while the propeller stands still: a turning propeller is a
     blur the eye does not see). The fuselage shell, the windshield, the doors and the interior never draw: the camera is inside them;
   - the pass: the depth buffer cleared (the parts are nearer than anything of the world), a camera with the main camera's pose, lens and
     view offset and a near plane of C7S_NEAR (the main camera's 0.6 m would cut the strut root and the wing root), no clear of the colour,
     no shadow-map update, no background; the scene's lights get the layers too (three r128 picks the lights by the camera's layers);
   - the quality governor (125 fgQualityTick) measures the whole frame, this pass included; on its lowest tier (and with the low
     setting) only layer 2 draws. FLY.ren.info counts both passes (autoReset off for this pass); C7S.n keeps this pass's share.
   The 2D window frame of the cockpit view (125 fgCockpitFrame / fgCockpitSide, cached in FLY.cockpitFx) is the Cessna's for the Cessna:
   one-piece windshield (no centre post, no wipers), slim door posts, the headliner under the wing with the magnetic compass hanging at
   the top of the windshield (its card has ticks only), and large door windows when the pilot looks to the side. No number of the
   aircraft is used here: the sizes are fractions of the screen as in the airliners' frame, the camera's near plane is a rendering value. */
const C7S={cam:null,lit:null,n:null,off:false};
const C7S_NEAR=0.05;
const C7S_PARTS={wing:2,wing_skin:2,wingtip:2,aileron:2,wing_flaps:2,wing_strut:2,cowling_baffling:2,spinner:2,
  main_gear_strut:3,main_wheel_tire:3,wheel_fairing:3,nose_gear_strut:3,nose_gear_fork:3,nose_wheel_tire:3,pitot_static:3,fuel_filler_cap:3,propeller:4};
/* after 164 flyCockpitHide: the seat-view parts leave layer 1 for their own (the class is cached on the mesh; flyCockpitShow puts every
   hidden drawable back on layer 0 as before) */
function c7SeatLayers(){
  const B=FLY.B; if(!B||!B.c7||FLY.view!=="cockpit") return;
  FLY.hidden.forEach(o=>{ const u=o.userData; if(u.c7s===undefined){ let id=""; for(let q=o;q&&!id;q=q.parent) id=(q.userData&&q.userData.id)||""; u.c7s=(id.slice(0,3)==="c7_"&&C7S_PARTS[id.slice(3)])||0; }
    if(u.c7s) o.layers.set(u.c7s); });
  const cap=c7SeatCap(B); if(cap&&cap.m.parent!==cap.fw) cap.fw.add(cap.m);
}
/* the cowling is a shell open at the back (it meets the firewall; the fuselage, never drawn from the seat, closes it): from the eye,
   between the windshield's base and the glare shield, the pilot would look into it (its inside, the spinner's back plate). A cap over
   that opening for the seat pass only: the firewall face's own triangles (the fuselage's front cap, the same outline as the cowling's
   back), in the cowling's paint, lit as the top of the nose (normals up). It hangs on the firewall face while the cockpit view is on
   (layer 2 only: the main camera, the shadow map and the chase view never draw it; fhid: 164 leaves it alone) and leaves with
   flyCockpitShow. Built once per aircraft build; none when the model has no firewall face. */
function c7SeatCap(B){
  if(B.c7cap!==undefined) return B.c7cap; B.c7cap=null;
  const fw=(B.byId.c7_fuselage||[]).find(m=>m.userData.nm==="firewall_face"), sk=(B.byId.c7_cowling_baffling||[]).find(m=>m.material&&m.material.userData.mk==="skin");
  if(!fw||!sk) return null;
  const g=fw.geometry.clone(), nr=g.attributes.normal; for(let i=0;i<nr.count;i++) nr.setXYZ(i,0,1,0); nr.needsUpdate=true;
  const m=new THREE.Mesh(g,sk.material); m.name="c7_seat_cap"; m.userData={fhid:1,c7cap:1}; m.layers.set(2);
  return (B.c7cap={fw,m});
}
/* the second pass (cockpit view of a Cessna flight only) */
function c7SeatPass(){
  const ren=FLY.ren, sc=FLY.scene, cam=FLY.cam, B=FLY.B, s=FLY.s;
  if(C7S.off||!c7Fly()||FLY.view!=="cockpit"||!ren||!sc||!cam||!B||!B.c7||!s){ C7S.n=null; return; }
  const c=C7S.cam||(C7S.cam=new THREE.PerspectiveCamera(70,1,C7S_NEAR,100)), G=GEO.c172||{};
  c.copy(cam,false); c.near=C7S_NEAR; c.far=Math.max(cam.near*40,(G.span||0)+(G.L||0));   /* pose, lens and view offset of the main camera */
  const tier=FLY.q?FLY.q.tier:2; c.layers.set(2); if(tier>0) c.layers.enable(3); if(!(s.rpm&&s.rpm[0]>0)) c.layers.enable(4); c.updateProjectionMatrix();
  if(C7S.lit!==sc){ C7S.lit=sc; sc.traverse(o=>{ if(o.isLight){ o.layers.enable(2); o.layers.enable(3); o.layers.enable(4); } }); }
  const I=ren.info.render, c0=I.calls, t0=I.triangles, bg=sc.background, ac=ren.autoClear, au=ren.shadowMap.autoUpdate, ar=ren.info.autoReset;
  try{ sc.background=null; ren.autoClear=false; ren.shadowMap.autoUpdate=false; ren.info.autoReset=false; ren.clearDepth(); ren.render(sc,c); }
  finally{ sc.background=bg; ren.autoClear=ac; ren.shadowMap.autoUpdate=au; ren.info.autoReset=ar; }
  C7S.n={calls:I.calls-c0,tris:I.triangles-t0,total:I.calls,tier};
}

/* ---------- the window frame from the Cessna's seat (2D, drawn once per size like 125's) ---------- */
function c7SeatFrame(W,H,port,hid){
  const cv=document.createElement("canvas"); cv.width=W; cv.height=H; const g=cv.getContext("2d");
  /* the shield line and the deck's height are the airliners' (125): every layout that avoids the frame keeps working */
  const top=H*(port?0.055:0.085), ya=hid?0.925:(port?0.84:0.76), yb=hid?0.945:(port?0.88:0.82), y0=hid?H*0.93:H*(port?0.78:0.7), gc=hid?H*0.895:y0-H*0.075;
  const L=W*(port?0.05:0.075)*(hid?0.7:1), Lb=L*0.55, a=L*0.42, hdY=x=>{ const t=x/W; return top+2*t*(1-t)*top*0.45; };
  const glass=()=>{ g.beginPath(); g.moveTo(L,hdY(L)); g.lineTo(Lb,H*ya); g.quadraticCurveTo(W*0.5,gc,W-Lb,H*ya); g.lineTo(W-L,hdY(W-L)); g.quadraticCurveTo(W*0.5,top*1.45,L,hdY(L)); g.closePath(); };
  let gr;
  if(!hid){ g.save(); glass(); g.clip();
    gr=g.createLinearGradient(0,0,0,H*0.55); gr.addColorStop(0,"rgba(40,74,60,0.26)"); gr.addColorStop(0.3,"rgba(40,74,60,0.07)"); gr.addColorStop(1,"rgba(40,74,60,0)"); g.fillStyle=gr; g.fillRect(0,0,W,H);   /* the tinted band of the windshield's top */
    g.fillStyle="rgba(255,255,255,0.04)"; g.beginPath(); g.moveTo(W*0.3,0); g.lineTo(W*0.38,0); g.lineTo(W*0.24,H); g.lineTo(W*0.16,H); g.closePath(); g.fill();
    gr=g.createRadialGradient(W*0.5,H*0.42,Math.min(W,H)*0.3,W*0.5,H*0.42,Math.max(W,H)*0.75); gr.addColorStop(0,"rgba(0,0,0,0)"); gr.addColorStop(1,"rgba(2,6,10,0.22)"); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.restore(); }
  /* each side: the door window outside the post (the wing root and the strut show through it), the door frame's top, the post with its
     bevel and seal */
  const side=sg=>{ const X=x=>sg>0?x:W-x;
    g.fillStyle="rgba(58,92,120,0.12)"; g.beginPath(); g.moveTo(X(0),top*1.3); g.lineTo(X(a),top*1.12); g.lineTo(X(a*0.5),H*ya*0.975); g.lineTo(X(0),H*yb*0.99); g.closePath(); g.fill();
    g.fillStyle="#0a0d11"; g.beginPath(); g.moveTo(X(0),0); g.lineTo(X(a),0); g.lineTo(X(a),top*1.12); g.lineTo(X(0),top*1.3); g.closePath(); g.fill();
    gr=g.createLinearGradient(X(a),0,X(L),0); gr.addColorStop(0,"#07090c"); gr.addColorStop(0.65,"#1a1e24"); gr.addColorStop(1,"#2c333c"); g.fillStyle=gr;
    g.beginPath(); g.moveTo(X(a),0); g.lineTo(X(L),0); g.lineTo(X(Lb),H*ya); g.lineTo(X(a*0.5),H*yb); g.closePath(); g.fill();
    g.strokeStyle="rgba(0,0,0,0.8)"; g.lineWidth=Math.max(3,W*0.004); g.beginPath(); g.moveTo(X(L),hdY(L)); g.lineTo(X(Lb),H*ya); g.stroke();
    g.strokeStyle="rgba(196,212,228,0.26)"; g.lineWidth=Math.max(1.4,W*0.0018); g.beginPath(); g.moveTo(X(L-W*0.004),0); g.lineTo(X(Lb-W*0.003),H*ya); g.stroke();
    g.strokeStyle="rgba(0,0,0,0.75)"; g.lineWidth=Math.max(2.5,W*0.003); g.beginPath(); g.moveTo(X(a),top*1.12); g.lineTo(X(a*0.5),H*ya*0.975); g.stroke(); };
  side(1); side(-1);
  /* the headliner (the cabin roof under the wing) with the windshield's upper seal */
  gr=g.createLinearGradient(0,0,0,top*1.5); gr.addColorStop(0,"#0b0d10"); gr.addColorStop(1,"#22272d"); g.fillStyle=gr;
  g.beginPath(); g.moveTo(0,0); g.lineTo(W,0); g.lineTo(W,top*1.12); g.lineTo(W-L,hdY(W-L)); g.quadraticCurveTo(W*0.5,top*1.45,L,hdY(L)); g.lineTo(0,top*1.12); g.closePath(); g.fill();
  g.strokeStyle="rgba(0,0,0,0.78)"; g.lineWidth=Math.max(3,H*0.006); g.beginPath(); g.moveTo(L,hdY(L)); g.quadraticCurveTo(W*0.5,top*1.45,W-L,hdY(W-L)); g.stroke();
  g.strokeStyle="rgba(196,212,228,0.16)"; g.lineWidth=Math.max(1.2,H*0.0028); g.beginPath(); g.moveTo(L,hdY(L)-g.lineWidth*2.4); g.quadraticCurveTo(W*0.5,top*1.45-g.lineWidth*2.4,W-L,hdY(W-L)-g.lineWidth*2.4); g.stroke();
  /* the magnetic compass on its bracket at the windshield's top centre: a dark case, a card of ticks only, the lubber line */
  { const cw=Math.max(22,Math.min(W*0.045,H*0.075)), ch=cw*0.62, cx=W/2, cy=(top*1.45+hdY(W/2))/2+ch*0.25;
    g.fillStyle="#15181c"; g.fillRect(cx-cw*0.08,top*0.3,cw*0.16,cy-top*0.3);
    g.fillStyle="#101215"; fdRR(g,cx-cw/2,cy-ch/2,cw,ch,ch*0.22); g.fill(); g.strokeStyle="rgba(196,212,228,0.3)"; g.lineWidth=1; g.stroke();
    g.fillStyle="#1d2329"; fdRR(g,cx-cw*0.38,cy-ch*0.3,cw*0.76,ch*0.6,ch*0.12); g.fill();
    g.strokeStyle="rgba(235,240,245,0.75)"; g.lineWidth=1; g.beginPath(); for(let i=-4;i<=4;i++){ const x=cx+i*cw*0.08, l=i%2?ch*0.1:ch*0.2; g.moveTo(x,cy+ch*0.25); g.lineTo(x,cy+ch*0.25-l); } g.stroke();
    g.strokeStyle="#ff9a3c"; g.lineWidth=Math.max(1.2,cw*0.04); g.beginPath(); g.moveTo(cx,cy-ch*0.28); g.lineTo(cx,cy+ch*0.28); g.stroke(); }
  /* glare shield (as the airliners': the deck's panel sits under it) */
  gr=g.createLinearGradient(0,y0-H*0.03,0,H); gr.addColorStop(0,"#1a1f24"); gr.addColorStop(0.08,"#0c0f12"); gr.addColorStop(1,"#05070a");
  g.fillStyle=gr; g.beginPath(); g.moveTo(0,H*yb); g.lineTo(Lb,H*ya); g.quadraticCurveTo(W*0.5,gc,W-Lb,H*ya); g.lineTo(W,H*yb); g.lineTo(W,H); g.lineTo(0,H); g.closePath(); g.fill();
  g.strokeStyle="rgba(190,205,220,0.22)"; g.lineWidth=2; g.beginPath(); g.moveTo(Lb,H*ya); g.quadraticCurveTo(W*0.5,gc,W-Lb,H*ya); g.stroke();
  return cv;
}
/* the left side of the cabin when the pilot looks round (the right is this one mirrored, 125): the door with its large window (the
   wing's underside and the strut show through), the sill, the side panel under it */
function c7SeatSide(W,H,port,hid){
  const cv=document.createElement("canvas"); cv.width=W; cv.height=H; const g=cv.getContext("2d");
  const top=H*(port?0.055:0.085), ya=hid?0.925:(port?0.84:0.76), sill=H*Math.min(ya,0.8), x1=W*0.975, x0=W*(port?0.06:0.1), yt0=top*1.5, yt1=top*1.25, ys=sill-H*0.02;
  let gr=g.createLinearGradient(0,0,W,0); gr.addColorStop(0,"#080a0d"); gr.addColorStop(0.75,"#12161b"); gr.addColorStop(1,"#1b2027"); g.fillStyle=gr; g.fillRect(0,0,W,H);
  gr=g.createLinearGradient(0,sill-H*0.02,0,H); gr.addColorStop(0,"#1c2126"); gr.addColorStop(0.1,"#0d1013"); gr.addColorStop(1,"#05070a"); g.fillStyle=gr; g.fillRect(0,sill,W,H-sill);   /* the door panel under the sill */
  const win=()=>{ const r=Math.min(W,H)*0.06; g.beginPath(); g.moveTo(x0+r,yt0); g.lineTo(x1-r,yt1); g.quadraticCurveTo(x1,yt1,x1,yt1+r); g.lineTo(x1,ys-r); g.quadraticCurveTo(x1,ys,x1-r,ys); g.lineTo(x0+r,ys); g.quadraticCurveTo(x0,ys,x0,ys-r); g.lineTo(x0,yt0+r); g.quadraticCurveTo(x0,yt0,x0+r,yt0); g.closePath(); };
  g.save(); g.globalCompositeOperation="destination-out"; win(); g.fill(); g.restore();   /* the opening: the outside view and the wing show through */
  g.save(); win(); g.clip(); gr=g.createLinearGradient(0,0,0,H*0.6); gr.addColorStop(0,"rgba(34,66,88,0.2)"); gr.addColorStop(0.4,"rgba(34,66,88,0.05)"); gr.addColorStop(1,"rgba(34,66,88,0)"); g.fillStyle=gr; g.fillRect(0,0,W,H); g.restore();
  g.strokeStyle="rgba(0,0,0,0.85)"; g.lineWidth=Math.max(4,W*0.006); win(); g.stroke();
  g.strokeStyle="rgba(196,212,228,0.22)"; g.lineWidth=Math.max(1.5,W*0.002); g.save(); g.translate(0,-Math.max(2,H*0.004)); win(); g.stroke(); g.restore();
  g.fillStyle="#2a3038"; fdRR(g,W*0.55,sill+H*0.05,W*0.16,Math.max(6,H*0.018),Math.max(3,H*0.009)); g.fill();   /* the door's armrest */
  return cv;
}
(function(){
  const oH=flyHud, oCH=flyCockpitHide, oCS=flyCockpitShow, oF=fgCockpitFrame, oS=fgCockpitSide, oD=fgCockpitDraw, oSt=flyStart;
  flyCockpitShow=function(){ const B=FLY.B, cap=B&&B.c7cap; if(cap&&cap.m.parent) cap.m.parent.remove(cap.m); return oCS.apply(this,arguments); };
  /* 168: ren.render(world) → flyHud: the seat pass goes between them */
  flyHud=function(info,ts){ if(c7Fly()) try{ c7SeatPass(); }catch(e){ console.error(e); C7S.off=true; C7S.n=null; } return oH.apply(this,arguments); };
  flyCockpitHide=function(){ const r=oCH.apply(this,arguments); if(c7Fly()) try{ c7SeatLayers(); }catch(e){ console.error(e); } return r; };
  flyStart=function(){ C7S.off=false; C7S.n=null; return oSt.apply(this,arguments); };
  fgCockpitFrame=function(W,H,port,a380,hid){ return c7Fly()?c7SeatFrame(W,H,port,hid):oF.apply(this,arguments); };
  fgCockpitSide=function(W,H,port,a380,hid){ return c7Fly()?c7SeatSide(W,H,port,hid):oS.apply(this,arguments); };
  /* the frame cache (FLY.cockpitFx, keyed by size, A380 and deck) is redrawn when the aircraft changes between a Cessna and an airliner */
  fgCockpitDraw=function(){ const c7=c7Fly(), cc=FLY.cockpitFx; if(cc&&cc.c7!==c7){ cc.fr=null; cc.sd=null; cc.frk=""; } const r=oD.apply(this,arguments); if(FLY.cockpitFx) FLY.cockpitFx.c7=c7; return r; };
})();
