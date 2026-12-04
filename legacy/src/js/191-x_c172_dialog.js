/* ---------- RETIRED (A8, 2026-12): the Cessna 172 3D-only dialog and its «Cessna 172» button (#c7Btn) ----------
   Not in src/manifest.txt, so it is not built into any copy. The Cessna 172 is now the fourth aircraft of the app (S.ac "c172", the «172»
   button of the selector, src/js/186g-186j): the v2 model with its 100 named parts in the app's own viewer, so this small procedural
   model, its own renderer and its button are no longer needed. Kept here, unchanged, because the project never deletes a feature.
   It also shows the span and length «11.00 م / 8.28 م» typed by hand (no content/facts key): do not bring those figures back.
   To restore it: add js/191-x_c172_dialog.js after js/191-x_c172.js in src/manifest.txt (copy this file to src/js/), put
   legacy/src/c172_dialog.css back at the end of the <style> block of src/app.html, and run legacy/tests/c172_dialog_test.js.
   c7Where() is still in src/js/191-x_c172.js. The original file follows. */
/* ---------- Cessna 172: a 3D model to look at, nothing else (prefix c7) ----------
   Since v2 the Cessna is section 1 with its own pages (/c172/: lessons, 100 parts, cockpit), and the button below goes there on the
   website; this 3D-only viewer is kept for the plain Claude copy, which has no such pages (see c7Where).
   The owner asked for the 172 "on 3D only": no cockpit, no lessons, no parts list. So it does not become a fourth S.ac (that would
   touch every section built for the three airliners). It opens in its own viewer over the page: its own canvas and renderer,
   drag to turn, wheel or two fingers to zoom, the propeller can turn. Closing it frees the GPU memory. The shapes are procedural
   and illustrative (no outside model or texture); the only figures shown are the span and length from the manufacturer's
   product card (TODO-VERIFY: the height differs between sources). Mounted after the app shell, so the aircraft buttons'
   own handlers (setAcSoft) never see this button. */
const C7={el:null, r:null, raf:0, spin:false, ro:null, back:null};
const C7_TXT={title:["سيسنا 172","Cessna 172"],
  cap:["باع الجناحين 11.00 م · الطول 8.28 م (بطاقة الطائرة من الشركة المصنّعة). للعرض ثلاثي الأبعاد فقط: بلا قمرة ولا دروس.","Wingspan 11.00 m · length 8.28 m (the manufacturer's product card). A 3D view only: no cockpit and no lessons."],
  hint:["اسحب للتدوير · كبّر بالعجلة أو بإصبعين","Drag to turn · zoom with the wheel or two fingers"],
  prop:["شغّل المروحة","Turn the propeller"], stop:["أوقف المروحة","Stop the propeller"], close:["إغلاق","Close"]};
const c7t=k=>ilTA(C7_TXT[k][0],C7_TXT[k][1]);

/* a body lofted through cross-sections: s = [[x, half width, y top, y bottom, roundness]] (metres; x forward = nose, y up) */
function c7Loft(S,seg){
  seg=seg||28; const pos=[], idx=[];
  S.forEach(([x,w,yt,yb,e])=>{ const cy=(yt+yb)/2, hh=(yt-yb)/2;
    for(let j=0;j<=seg;j++){ const t=j/seg*Math.PI*2, c=Math.cos(t), s=Math.sin(t), p=2/(e||2.6);
      pos.push(x, cy+hh*Math.sign(s)*Math.pow(Math.abs(s),p), w*Math.sign(c)*Math.pow(Math.abs(c),p)); } });
  for(let i=0;i<S.length-1;i++) for(let j=0;j<seg;j++){ const a=i*(seg+1)+j, b=a+seg+1; idx.push(a,b,a+1, b,b+1,a+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* a lifting surface from root to tip: NACA 4-digit section (camber m, thickness t), chord c, leading edge (x, y, z); flat = horizontal, else vertical (fin) */
function c7Wing(root,tip,o){
  o=o||{}; const n=22, m=o.m==null?0.02:o.m, p=0.4, t=o.t||0.12, pos=[], idx=[];
  const yc=x=>m?(x<p?m/(p*p)*(2*p*x-x*x):m/((1-p)*(1-p))*(1-2*p+2*p*x-x*x)):0, yt=x=>5*t*(0.2969*Math.sqrt(x)-0.126*x-0.3516*x*x+0.2843*x**3-0.1015*x**4);
  const ring=[]; for(let i=0;i<=n;i++){ const x=0.5-0.5*Math.cos(Math.PI*i/n); ring.push([x,yc(x)+yt(x)]); } for(let i=n-1;i>0;i--){ const x=0.5-0.5*Math.cos(Math.PI*i/n); ring.push([x,yc(x)-yt(x)]); }
  [root,tip].forEach(s=>ring.forEach(([u,v])=>{ if(o.fin) pos.push(s.x-u*s.c, s.y, s.z+v*s.c); else pos.push(s.x-u*s.c, s.y+v*s.c, s.z); }));
  const N=ring.length; for(let j=0;j<N;j++){ const a=j, b=(j+1)%N; idx.push(a,b,N+a, b,N+b,N+a); }
  const cap=(off,flip)=>{ for(let j=1;j<N-1;j++) flip?idx.push(off,off+j+1,off+j):idx.push(off,off+j,off+j+1); };
  cap(0,false); cap(N,true);
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function c7Rod(a,b,r,mat,sx){ const d=new THREE.Vector3().subVectors(b,a), L=d.length(), g=new THREE.CylinderGeometry(r,r,L,10); g.translate(0,L/2,0);
  const m=new THREE.Mesh(g,mat); m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()); if(sx) m.scale.set(sx,1,1); return m; }
function c7Build(){
  const G=new THREE.Group(), M=(c,r,mt,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:mt||0,side:THREE.DoubleSide},o||{}));
  const skin=M(0xf3f4f6,0.42), stripe=M(0x1f4e8c,0.45), glass=M(0x1b2836,0.08,0.3,{transparent:true,opacity:0.82}), tyre=M(0x1c1c1e,0.85), metal=M(0x9aa3ad,0.35,0.7), dark=M(0x2b2f36,0.6), tipc=M(0xf2c230,0.5);
  const add=(g,m,cast)=>{ const o=g.isObject3D?g:new THREE.Mesh(g,m); o.castShadow=cast!==false; o.receiveShadow=true; G.add(o); return o; };
  /* fuselage: spinner tip at x = 4.14 (8.28 m overall), tail at x = -4.14 */
  const F=[[4.02,0.06,1.19,1.11,2],[3.92,0.22,1.30,1.00,2.2],[3.72,0.40,1.42,0.92,2.6],[3.30,0.50,1.52,0.84,3],[2.75,0.55,1.58,0.80,3.2],[2.62,0.56,1.62,0.79,3.4],
    [2.10,0.57,1.96,0.78,3.6],[1.20,0.57,1.99,0.80,3.6],[0.55,0.55,1.97,0.86,3.4],[-0.20,0.47,1.84,1.00,3],[-1.10,0.36,1.70,1.17,2.8],[-2.20,0.25,1.60,1.30,2.6],
    [-3.20,0.15,1.55,1.38,2.4],[-3.95,0.07,1.53,1.43,2.2],[-4.14,0.02,1.51,1.46,2]];
  add(c7Loft(F),skin);
  /* stripes along the sides */
  [-1,1].forEach(sd=>{ const st=new THREE.Mesh(new THREE.PlaneGeometry(6.2,0.09),stripe); st.position.set(-0.6,1.14,sd*0.47); st.rotation.y=sd>0?0:Math.PI; st.rotation.z=-0.025; add(st,null,false); });
  /* windscreen, side windows, rear window */
  { const ws=new THREE.BufferGeometry(); ws.setAttribute("position",new THREE.Float32BufferAttribute([2.62,1.62,-0.5, 2.62,1.62,0.5, 2.05,1.95,0.54, 2.05,1.95,-0.54],3)); ws.setIndex([0,1,2,0,2,3]); ws.computeVertexNormals(); add(ws,glass,false); }
  [-1,1].forEach(sd=>{ [[1.55,0.78],[0.72,0.62]].forEach(([x,w])=>{ const p=new THREE.Mesh(new THREE.PlaneGeometry(w,0.42),glass); p.position.set(x,1.62,sd*0.582); if(sd<0) p.rotation.y=Math.PI; add(p,null,false); }); });
  { const rw=new THREE.Mesh(new THREE.PlaneGeometry(0.9,0.26),glass); rw.position.set(0.2,1.93,0); rw.rotation.set(-Math.PI/2+0.42,0,Math.PI/2); add(rw,null,false); }
  /* high wing: constant chord inboard, tapered outboard, 1.73 deg dihedral; span 11.00 m */
  const dh=Math.tan(1.73*Math.PI/180);
  add(c7Wing({x:2.02,y:1.99,z:-0.56,c:1.63},{x:2.02,y:1.99,z:0.56,c:1.63}),skin);   /* the centre section over the cabin roof */
  [-1,1].forEach(sd=>{ const s0={x:2.02,y:1.99,z:sd*0.56,c:1.63}, s1={x:2.02,y:1.99+2.4*dh,z:sd*2.96,c:1.63}, s2={x:1.80,y:1.99+5.5*dh,z:sd*5.5,c:1.13};
    add(c7Wing(s0,s1),skin); add(c7Wing(s1,s2),skin);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(0.5,12,8),skin); tip.scale.set(1.13,0.12,0.06); tip.position.set(1.80-0.56,1.99+5.5*dh+0.02,sd*5.5); add(tip,null);
    /* flap and aileron hinge lines, nav light */
    const hl=(z0,z1,c)=>{ const g=new THREE.BoxGeometry(0.012,0.012,Math.abs(z1-z0)); const m=new THREE.Mesh(g,dark); m.position.set(c,1.99+Math.abs((z0+z1)/2)*dh+0.075,(z0+z1)/2); return m; };
    add(hl(sd*0.6,sd*2.9,2.02-1.63*0.72),null,false); add(hl(sd*3.0,sd*5.2,1.95-1.45*0.74),null,false);
    const nl=new THREE.Mesh(new THREE.SphereGeometry(0.035,8,6),M(sd>0?0x22c55e:0xef4444,0.3,0,{emissive:sd>0?0x16a34a:0xdc2626,emissiveIntensity:0.6})); nl.position.set(1.62,1.99+5.5*dh,sd*5.56); add(nl,null,false);
    /* strut: fuselage side low to the wing at about half span */
    add(c7Rod(new THREE.Vector3(1.35,0.92,sd*0.55),new THREE.Vector3(1.62,1.99+2.55*dh-0.04,sd*2.62),0.045,skin,2.2));
  });
  /* tail: stabiliser + elevator, fin + rudder, dorsal fin */
  [-1,1].forEach(sd=>add(c7Wing({x:-3.02,y:1.50,z:sd*0.06,c:1.12},{x:-3.38,y:1.50,z:sd*1.72,c:0.74},{m:0,t:0.10}),skin));
  add(c7Wing({x:-3.0,y:1.52,z:0,c:1.15},{x:-3.78,y:2.70,z:0,c:0.62},{m:0,t:0.10,fin:true}),skin);
  { const d=new THREE.BufferGeometry(); d.setAttribute("position",new THREE.Float32BufferAttribute([-1.9,1.62,0, -3.0,1.58,0, -3.06,1.84,0],3)); d.setIndex([0,1,2]); d.computeVertexNormals();
    const dm=new THREE.Mesh(d,skin); add(dm,null); }
  { const r=new THREE.Mesh(new THREE.PlaneGeometry(0.06,1.05),stripe); r.position.set(-3.85,2.12,0.002); r.rotation.z=-0.32; add(r,null,false); }
  /* cowling details: air inlets, exhaust */
  [-1,1].forEach(sd=>{ const inl=new THREE.Mesh(new THREE.CircleGeometry(0.11,14),dark); inl.position.set(3.97,1.08,sd*0.22); inl.rotation.y=Math.PI/2; add(inl,null,false); });
  add(c7Rod(new THREE.Vector3(3.0,0.84,0.25),new THREE.Vector3(2.8,0.74,0.32),0.035,metal),null);
  /* spinner and two-blade propeller (turns), tips painted */
  const P=new THREE.Group(); P.position.set(4.06,1.15,0);
  { const sp=new THREE.Mesh(new THREE.ConeGeometry(0.17,0.42,20),skin); sp.rotation.z=-Math.PI/2; sp.position.x=0.12; sp.castShadow=true; P.add(sp); }
  [1,-1].forEach(sd=>{ const b=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.9,0.12),metal); b.position.y=sd*0.5; b.rotation.y=sd*0.32; b.castShadow=true; P.add(b);
    const t=new THREE.Mesh(new THREE.BoxGeometry(0.031,0.1,0.1),tipc); t.position.y=sd*0.92; t.rotation.y=sd*0.32; P.add(t); });
  G.add(P); C7.prop=P;
  /* fixed tricycle gear: spring-steel mains splayed out, nose leg; wheel fairings */
  const wheel=(x,z,r)=>{ const w=new THREE.Mesh(new THREE.CylinderGeometry(r,r,0.15,20),tyre); w.rotation.x=Math.PI/2; w.position.set(x,r,z); add(w,null);
    const f=new THREE.Mesh(new THREE.SphereGeometry(0.5,16,10),skin); f.scale.set(0.62,0.34,0.17); f.position.set(x-0.05,r+0.05,z); add(f,null); };
  [-1,1].forEach(sd=>{ add(c7Rod(new THREE.Vector3(1.0,0.84,sd*0.45),new THREE.Vector3(0.95,0.22,sd*1.22),0.035,metal,1.8)); wheel(0.95,sd*1.25,0.19); });
  add(c7Rod(new THREE.Vector3(3.45,0.9,0),new THREE.Vector3(3.48,0.2,0),0.04,metal)); wheel(3.5,0,0.17);
  return G;
}
function c7Html(){
  return `<div class="c7Box" role="dialog" aria-modal="true" aria-labelledby="c7T"><header><div><h2 id="c7T">${esc(c7t("title"))}</h2><p class="status">${esc(c7t("cap"))}</p></div><button type="button" class="x" id="c7X" aria-label="${esc(c7t("close"))}">×</button></header>
    <div class="c7View" id="c7View"><p class="c7Hint">${esc(c7t("hint"))}</p></div>
    <div class="c7Bar"><button type="button" class="btn" id="c7Prop" aria-pressed="false">${esc(c7t("prop"))}</button></div></div>`;
}
function c7Open(){
  if(C7.el) return; C7.back=document.activeElement;
  const el=document.createElement("div"); el.className="c7"; if(typeof acDir==="function") acDir(el); el.innerHTML=c7Html(); document.body.appendChild(el); C7.el=el;
  el.querySelector("#c7X").addEventListener("click",c7Close);
  el.addEventListener("keydown",e=>{ if(e.key==="Escape"){ e.preventDefault(); c7Close(); } });
  el.addEventListener("click",e=>{ if(e.target===el) c7Close(); });
  const pb=el.querySelector("#c7Prop"); pb.addEventListener("click",()=>{ C7.spin=!C7.spin; pb.setAttribute("aria-pressed",C7.spin); pb.textContent=c7t(C7.spin?"stop":"prop"); });
  el.querySelector("#c7X").focus();
  const view=el.querySelector("#c7View");
  if(!window.THREE||typeof HAS3D!=="undefined"&&!HAS3D){ const p=document.createElement("p"); p.className="c7Fail"; p.textContent=ilTA(...(window.THREE?GL_FAIL.webgl:GL_FAIL.script)); view.appendChild(p); pb.disabled=true; return; }
  let r;
  try{ r=new THREE.WebGLRenderer({antialias:true,powerPreference:"low-power"}); }catch(e){ const p=document.createElement("p"); p.className="c7Fail"; p.textContent=ilTA(...GL_FAIL.webgl); view.appendChild(p); pb.disabled=true; return; }
  r.setPixelRatio(Math.min(devicePixelRatio||1,2)); r.shadowMap.enabled=true; r.outputEncoding=THREE.sRGBEncoding; view.appendChild(r.domElement); r.domElement.setAttribute("aria-label",c7t("title")); r.domElement.setAttribute("role","img");
  const sc=new THREE.Scene(), bg=getComputedStyle(document.documentElement).getPropertyValue("--bg").trim()||"#09090b"; sc.background=new THREE.Color(bg);
  sc.add(new THREE.HemisphereLight(0xffffff,0x40444c,0.85));
  const sun=new THREE.DirectionalLight(0xffffff,0.95); sun.position.set(6,10,5); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:30}); sc.add(sun);
  const gnd=new THREE.Mesh(new THREE.CircleGeometry(9,48),new THREE.MeshStandardMaterial({color:new THREE.Color(bg).lerp(new THREE.Color(0x808890),0.18),roughness:1})); gnd.rotation.x=-Math.PI/2; gnd.receiveShadow=true; sc.add(gnd);
  sc.add(c7Build());
  const cam=new THREE.PerspectiveCamera(38,1,0.1,100), orb={th:-2.25,ph:1.16,r:13.5,tx:0,ty:1.25}, place=()=>{ const s=Math.sin(orb.ph); cam.position.set(orb.tx+orb.r*s*Math.cos(orb.th),orb.ty+orb.r*Math.cos(orb.ph),orb.r*s*Math.sin(orb.th)); cam.lookAt(orb.tx,orb.ty,0); };
  let zoomed=false;   /* until the student zooms, the whole 11 m span fits the width (a tall phone screen needs the camera further away) */
  const size=()=>{ const w=view.clientWidth||300, h=view.clientHeight||300; r.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); r.domElement.style.width="100%"; r.domElement.style.height="100%";
    if(!zoomed) orb.r=Math.min(34,Math.max(11,6.6/(Math.tan(cam.fov*Math.PI/360)*Math.min(cam.aspect,1.5)))); };
  C7.ro=new ResizeObserver(size); C7.ro.observe(view); size();
  /* drag to turn, wheel / two fingers to zoom; it turns by itself until touched (not with reduced motion) */
  const P=new Map(); let auto=!matchMedia("(prefers-reduced-motion: reduce)").matches, d0=0;
  const cv=r.domElement; cv.style.touchAction="none";
  cv.addEventListener("pointerdown",e=>{ cv.setPointerCapture(e.pointerId); P.set(e.pointerId,[e.clientX,e.clientY]); auto=false; });
  cv.addEventListener("pointermove",e=>{ if(!P.has(e.pointerId)) return; const [x0,y0]=P.get(e.pointerId); P.set(e.pointerId,[e.clientX,e.clientY]);
    if(P.size===1){ orb.th+=(e.clientX-x0)*0.008; orb.ph=Math.min(1.52,Math.max(0.35,orb.ph-(e.clientY-y0)*0.006)); }
    else if(P.size===2){ const [a,b]=[...P.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]); if(d0){ orb.r=Math.min(34,Math.max(5.5,orb.r*d0/d)); zoomed=true; } d0=d; } });
  const up=e=>{ P.delete(e.pointerId); if(P.size<2) d0=0; }; cv.addEventListener("pointerup",up); cv.addEventListener("pointercancel",up);
  cv.addEventListener("wheel",e=>{ e.preventDefault(); orb.r=Math.min(34,Math.max(5.5,orb.r*(1+Math.sign(e.deltaY)*0.08))); zoomed=true; auto=false; },{passive:false});
  C7.r={r,sc,cam};
  let last=0; const loop=ts=>{ C7.raf=requestAnimationFrame(loop); const dt=last?Math.min(0.05,(ts-last)/1000):0.016; last=ts;
    if(document.hidden) return; if(auto) orb.th+=dt*0.18; if(C7.spin&&C7.prop) C7.prop.rotation.x+=dt*18; place(); r.render(sc,cam); };
  C7.raf=requestAnimationFrame(loop);
}
function c7Close(){
  if(!C7.el) return; cancelAnimationFrame(C7.raf); C7.raf=0; try{ if(C7.ro) C7.ro.disconnect(); }catch(e){}
  if(C7.r){ C7.r.sc.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material) [].concat(o.material).forEach(m=>m.dispose()); }); try{ C7.r.r.dispose(); C7.r.r.forceContextLoss(); }catch(e){} C7.r=null; }
  C7.el.remove(); C7.el=null; C7.prop=null; C7.spin=false; try{ if(C7.back&&C7.back.focus) C7.back.focus(); }catch(e){}
}
/* the button next to the three airliners (it goes to the Cessna section, or opens the viewer; the selected airliner stays as it is) */
(function(){
  const seg=document.querySelector(".top .seg"); if(!seg||document.getElementById("c7Btn")) return;
  const b=document.createElement("button"); b.type="button"; b.id="c7Btn"; b.className="c7Btn"; if(!c7Where()) b.setAttribute("aria-haspopup","dialog");
  b.innerHTML=`<span class="uiLg">Cessna </span>172`; b.addEventListener("click",()=>{ const w=c7Where(); if(w) location.href=w.hub; else c7Open(); }); seg.appendChild(b);
})();
document.addEventListener("il-lang",()=>{ if(C7.el){ if(typeof acDir==="function") acDir(C7.el); const h=C7.el.querySelector("header .status"); if(h) h.textContent=c7t("cap"); const t=C7.el.querySelector("#c7T"); if(t) t.textContent=c7t("title"); const hi=C7.el.querySelector(".c7Hint"); if(hi) hi.textContent=c7t("hint"); const pb=C7.el.querySelector("#c7Prop"); if(pb) pb.textContent=c7t(C7.spin?"stop":"prop"); } });
