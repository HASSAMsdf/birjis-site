/* ---------- lessons: an interactive course on the core topics of two aerospace textbooks.
   Text, figures and animations are original; nothing is copied from the books. Each lesson: intro, live canvas driven by the equations, sliders, readouts, equations, notes, a short quiz, a reference to the matching chapter, and (where it helps) a link to the 3D aircraft. ---------- */
const LRN={book:"itf", i:0, st:null, run:false, raf:0, last:0, cv:null, C:null, cT:0, play:true, el:null, ac:null};
const LBOOK={
  itf:{ar:"مدخل إلى الطيران", en:"Introduction to Flight", au:"John D. Anderson Jr."},
  foa:{ar:"أساسيات الديناميكا الهوائية", en:"Fundamentals of Aerodynamics", au:"John D. Anderson Jr."},
  rds:{ar:"تصميم الطائرات: منهج مفاهيمي", en:"Aircraft Design: A Conceptual Approach", au:"Daniel P. Raymer"},
  mof:{ar:"ميكانيكا الطيران", en:"Mechanics of Flight", au:""},
  str:{ar:"هياكل الطائرات", en:"Aircraft Structures for Engineering Students", au:"T. H. G. Megson"},
  fsc:{ar:"الاستقرار والتحكم الآلي", en:"Flight Stability and Automatic Control", au:"Robert C. Nelson"},
  aaf:{ar:"الديناميكا الهوائية وميكانيكا الطيران", en:"Aerodynamics, Aeronautics, and Flight Mechanics", au:"Barnes W. McCormick"},
  ast:{ar:"أساسيات الديناميكا الفلكية", en:"Fundamentals of Astrodynamics", au:"Bate, Mueller & White"},
  sse:{ar:"هندسة أنظمة المركبات الفضائية", en:"Spacecraft Systems Engineering", au:"Fortescue, Swinerd & Stark"},
  tof:{ar:"نظرية الطيران", en:"Theory of Flight", au:"Richard von Mises"},
  /* four practical tracks written for this site (no source book): systems, operations, navigation and weather, maintenance */
  asy:{ar:JETS?"أنظمة الطائرة النفاثة":"أنظمة الطائرة", en:JETS?"Jet Aircraft Systems":"Aircraft Systems", au:"", grp:"app"},
  prf:{ar:"الأداء والعمليات الجوية", en:"Flight Operations and Performance", au:"", grp:"app"},
  nav:{ar:"الملاحة والأرصاد الجوية", en:"Navigation and Meteorology", au:"", grp:"app"},
  mnt:{ar:"الصيانة والموثوقية", en:"Maintenance Engineering and Reliability", au:"", grp:"app"}
};
const LESSONS={}; Object.keys(LBOOK).forEach(k=>LESSONS[k]=[]);
const G0=9.80665, RAIR=287.05, GAM=1.4, KT=1.943844, D2R=Math.PI/180;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;

/* International Standard Atmosphere, 0–20 km */
function isa(h){
  let T,p;
  if(h<=11000){ T=288.15-0.0065*h; p=101325*Math.pow(T/288.15,5.25588); }
  else { T=216.65; p=22632.06*Math.exp(-G0*(h-11000)/(RAIR*T)); }
  return {T,p,rho:p/(RAIR*T),a:Math.sqrt(GAM*RAIR*T),mu:1.458e-6*Math.pow(T,1.5)/(T+110.4)};
}
/* aircraft data used by the performance lessons (public figures, rounded) */
const LAC={
  a380:{n:"A380",S:845,b:79.8,mtow:575000,e:0.85,T0:4*310e3},
  b737:{n:"737-800",S:124.6,b:35.8,mtow:79016,e:0.82,T0:2*121.4e3},
  b747:{n:"747-400",S:525,b:64.4,mtow:396900,e:0.84,T0:4*250e3}
};
function lac(){ let k="a380"; try{ k=S.ac; }catch(e){} return LAC[k]||LAC.a380; }
/* the Cessna 172S in the lessons whose example is the Cessna (the owner's prompt 5). From content/facts/c172s.json and data/c172s-training-values.json:
   wing area 174 ft2, span 11.0 m, maximum take-off weight 2550 lb, engine 180 BHP, best glide 68 KIAS. Derived, not printed anywhere:
   e and cd0g from the glide (about 1.5 NM per 1000 ft at 68 KIAS and 2550 lb, propeller windmilling: L/D about 9.1), and cd0 (propeller
   pulling) from the cruise table (2000 ft, 77 %, 118 KTAS) with an assumed propeller efficiency of 0.80; cl0 and cl30, the highest C_L with
   the flaps up and at 30 degrees, from the stall speeds at that weight (53 and 48 KCAS). ceil: the service ceiling, 14,000 ft */
const LCS={n:"Cessna 172S",S:16.17,b:11,mtow:1156.7,e:0.72,cd0:0.033,cd0g:0.051,P0:180*745.7,eta:0.8,cl0:1.54,cl30:1.88,ceil:4267};

function nf(v,d){ if(!isFinite(v)) return "—"; return v.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}); }
function sci(v,d){ d=d==null?2:d; if(!isFinite(v)) return "—"; if(v===0) return "0"; const e=Math.floor(Math.log10(Math.abs(v))), m=v/Math.pow(10,e);
  const sup={"-":"⁻","0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹"};
  return m.toFixed(d)+"×10"+String(e).split("").map(c=>sup[c]).join(""); }
function hx(c){ c=(c||"#888888").replace("#","").trim(); if(c.length===3) c=c.split("").map(x=>x+x).join(""); const n=parseInt(c,16)||0; return [(n>>16)&255,(n>>8)&255,n&255]; }
function mixC(a,b,t){ const A=hx(a),B=hx(b); t=clamp(t,0,1); return "rgb("+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(",")+")"; }
function lrnColors(){
  const cs=getComputedStyle(document.documentElement), v=k=>(cs.getPropertyValue("--"+k)||"").trim()||"#888888";
  const o={}; ["bg","panel","ink","muted","line","accent","power","fuel","hyd","ctrl","gear","sys","struct"].forEach(k=>o[k]=v(k)); return o;
}

/* canvas helpers */
const LF='"IBM Plex Sans Arabic","Segoe UI",Tahoma,sans-serif', LM='"IBM Plex Mono",ui-monospace,Consolas,monospace';
const LTR_RUN=/(?:[-−+±](?=[\d.]))?[A-Za-z0-9][A-Za-z0-9 .,:\/%°+\-−×·²³⁰¹⁴⁵⁶⁷⁸⁹_()=≈~₀₁₂*']*[A-Za-z0-9%°)²³₀₁₂]|[-−+±]\d/g;
function ltx(g,s,x,y,o){ o=o||{}; if(o.rtl&&/[A-Za-z0-9]/.test(s)) s=String(s).replace(/\([^()]*[A-Za-z0-9][^()]*\)/g,m=>"\u2066"+m+"\u2069").replace(LTR_RUN,m=>"\u2066"+m+"\u2069");   /* a parenthesised Latin group "(kt)" stays one left-to-right unit */ g.save(); g.fillStyle=o.c||LRN.C.ink; g.font=(o.w||400)+" "+(o.s||12)+"px "+(o.m?LM:LF);
  g.textAlign=o.a||"center"; g.textBaseline=o.b||"middle"; g.direction=o.rtl?"rtl":"ltr"; if(o.al!=null) g.globalAlpha=o.al;
  if(LRN.fit){ const t=g.getTransform(); if(!t.b&&!t.e&&!t.f){ const F=LRN.fit-3; let w=g.measureText(s).width; if(w>F-3){ g.font=(o.w||400)+" "+Math.max(8.5,(o.s||12)*(F-3)/w)+"px "+(o.m?LM:LF); w=g.measureText(s).width; }
    const a=g.textAlign, L=a==="center"?x-w/2:a==="right"?x-w:x; if(L+w>F) x-=L+w-F; if(L<3&&L+w<F) x+=Math.min(3-L,F-L-w); } }   /* LRN.fit: the width of the scene's part of a narrow drawing (LK); a longer label gets smaller and comes inside it */
  if(o.bg){ const w=g.measureText(s).width+8, h=(o.s||12)+6, a=o.a||"center", f=g.fillStyle; g.fillStyle=o.bg; g.fillRect(a==="center"?x-w/2:a==="right"?x-w+4:x-4,y-h/2,w,h); g.fillStyle=f; }   /* bg: a plain ground behind the label */
  g.fillText(s,x,y); g.restore(); }
/* a result line of parts joined by « · »: on one line when it fits in W, else each part on its own line around y (a phone). The English comes
   from the whole line, as the dictionary has it */
function ltxW(g,s,x,y,W,o){ const e=typeof IL!=="undefined"&&IL.lang==="en"&&typeof ilCvT==="function"?ilCvT(s):null, t=e==null?s:e, k=e==null?o:Object.assign({},o,{rtl:false}), P=t.split(/\s+·\s+/);
  g.save(); g.font=(o.w||500)+" "+(o.s||12)+"px "+LF; const fit=P.length<2||g.measureText(t).width<=W; g.restore(); if(fit) return ltx(g,t,x,y,k);
  const n=P.length>2&&P.length%2===1?[P.slice(0,2).join("  ·  "),...P.slice(2)]:P, lh=(o.s||12)+4; n.forEach((q,i)=>ltx(g,q,x,y+(i-(n.length-1)/2)*lh,k)); }
function larrow(g,x1,y1,x2,y2,c,w,hd){ w=w||2; hd=hd||8; const a=Math.atan2(y2-y1,x2-x1), L=Math.hypot(x2-x1,y2-y1); if(L<2) return;
  g.save(); g.strokeStyle=c; g.fillStyle=c; g.lineWidth=w; g.lineCap="round";
  g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2-Math.cos(a)*hd*0.6,y2-Math.sin(a)*hd*0.6); g.stroke();
  g.beginPath(); g.moveTo(x2,y2); g.lineTo(x2-hd*Math.cos(a-0.45),y2-hd*Math.sin(a-0.45)); g.lineTo(x2-hd*Math.cos(a+0.45),y2-hd*Math.sin(a+0.45)); g.closePath(); g.fill(); g.restore(); }
function lline(g,pts,c,w,dash,al){ if(pts.length<2) return; g.save(); g.strokeStyle=c; g.lineWidth=w||2; g.lineJoin="round"; g.lineCap="round"; if(dash) g.setLineDash(dash); if(al!=null) g.globalAlpha=al;
  g.beginPath(); pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.stroke(); g.restore(); }
function ldot(g,x,y,r,c,al){ g.save(); g.fillStyle=c; if(al!=null) g.globalAlpha=al; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill(); g.restore(); }
function lplot(g,r,xr,yr,o){
  o=o||{}; const C=LRN.C, ly=!!o.log;
  const fy=v=>ly?Math.log10(Math.max(v,1e-9)):v, y0=fy(yr[0]), y1=fy(yr[1]);
  const X=v=>r.x+(v-xr[0])/(xr[1]-xr[0])*r.w, Y=v=>r.y+r.h-(fy(v)-y0)/(y1-y0)*r.h;
  g.save(); g.strokeStyle=C.line; g.lineWidth=1; g.strokeRect(Math.round(r.x)+0.5,Math.round(r.y)+0.5,Math.round(r.w),Math.round(r.h));
  /* a number under the last mark of the level axis moves in when the drawing ends right after the plot (a phone) */
  const tm=g.getTransform?g.getTransform():null, cw=tm&&g.canvas&&!tm.b&&!tm.c?(g.canvas.width-tm.e)/tm.a:Infinity;
  (o.xt||[]).forEach(t=>{ const x=X(t), s=o.xf?o.xf(t):String(t); g.beginPath(); g.moveTo(x,r.y+r.h); g.lineTo(x,r.y+r.h+4); g.stroke(); g.save(); g.font="10px "+LM; const hw=g.measureText(s).width/2; g.restore(); ltx(g,s,Math.min(x,cw-hw-1),r.y+r.h+12,{c:C.muted,s:10,m:true}); });
  /* the numbers of the upright axis stay whole when the room on their left is narrow (a phone) */
  g.save(); g.font="10px "+LM; const yw=Math.max(1,...(o.yt||[]).map(t=>g.measureText(o.yf?o.yf(t):String(t)).width)), ys=yw>r.x-7?Math.max(7.5,10*(r.x-7)/yw):10; g.restore();
  (o.yt||[]).forEach(t=>{ const y=Y(t); g.beginPath(); g.moveTo(r.x-4,y); g.lineTo(r.x,y); g.stroke(); ltx(g,o.yf?o.yf(t):String(t),r.x-6,y,{c:C.muted,s:ys,m:true,a:"right"}); });
  if(o.xl) ltx(g,o.xl,r.x+r.w/2,r.y+r.h+25,{c:C.muted,s:11,rtl:!!o.xlr});
  if(o.yl) ltx(g,o.yl,r.x+2,r.y-9,{c:C.muted,s:11,a:"left",rtl:!!o.ylr});
  g.restore(); return {X,Y};
}
function lclip(g,r){ g.save(); g.beginPath(); g.rect(r.x,r.y,r.w,r.h); g.clip(); }
/* side view of the Cessna 172 in the same frame as lplane: nose to the left, the middle of the wing chord at 0 and the elevator hinge near
   x=0.46 (where the lessons draw their marks). The outline is the measured side view of data/c172s-training-values.json (fuselage.side_profile,
   windshield, fin, rudder, htail, gear, prop: metres behind the spinner's tip and metres above the ground); the wing profile is a sketch */
const LC_SIDE=[[0.5,1.505,0.96],[0.81,1.555,0.8],[1.09,1.557,0.64],[1.53,1.557,0.53],[2.0,1.91,0.49],[2.5,1.95,0.49],[3.1,1.93,0.49],[3.63,1.88,0.49],[3.9,1.62,0.505],[4.15,1.3,0.52],[4.6,1.25,0.554],[5.5,1.14,0.6],[6.3,1.05,0.63],[7.13,0.954,0.65],[7.7,0.92,0.8]];
function lcessna(g,s,C){
  const k=0.88/8.28, X=x=>(x-2.9)*k, Y=h=>-(h-1.2)*k, poly=(P,f)=>{ g.fillStyle=f; g.beginPath(); P.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1]))); g.closePath(); g.fill(); g.stroke(); };
  const body=mixC(C.panel,C.struct,0.25), w=(a,b)=>{ g.beginPath(); g.moveTo(X(a[0]),Y(a[1])); g.lineTo(X(b[0]),Y(b[1])); g.stroke(); };
  g.strokeStyle=C.muted; g.lineJoin="round";
  g.save(); g.lineWidth=0.012; w([1.14,0.6],[1.02,0.2]); w([2.65,0.52],[2.67,0.2]); g.restore();
  g.fillStyle=mixC(C.panel,C.ink,0.7); [1.02,2.671].forEach((x,i)=>{ g.beginPath(); g.arc(X(x),Y(0.2),(i?0.22:0.18)*k,0,Math.PI*2); g.fill(); });
  poly([[6.71,1.03],[7.52,2.3],[8.28,2.18],[7.72,0.95],[7.13,0.85]],mixC(C.panel,C.ctrl,0.55)); w([7.86,2.2],[7.15,0.97]);
  poly([[0.1,1.37],[0.3,1.5],[0.5,1.5],[0.5,1.24],[0.3,1.24]],mixC(C.panel,C.struct,0.6));
  poly(LC_SIDE.map(p=>[p[0],p[1]]).concat(LC_SIDE.slice().reverse().map(p=>[p[0],p[2]])),body);
  g.save(); g.fillStyle=C.ink; g.globalAlpha=0.55; [[[1.6,1.55],[2.02,1.86],[2.14,1.82],[2.14,1.36]],[[2.22,1.82],[3.0,1.82],[3.0,1.3],[2.22,1.34]],[[3.09,1.76],[3.62,1.72],[3.77,1.4],[3.09,1.3]]].forEach(P=>{ g.beginPath(); P.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1]))); g.closePath(); g.fill(); }); g.restore();
  g.save(); g.lineWidth=0.009; w([2.0,0.68],[2.3,1.86]); g.restore();
  g.fillStyle=mixC(C.panel,C.struct,0.6); g.beginPath(); g.moveTo(X(2.0),Y(1.97)); g.bezierCurveTo(X(2.02),Y(2.2),X(2.7),Y(2.14),X(3.63),Y(1.92)); g.bezierCurveTo(X(2.9),Y(1.88),X(2.1),Y(1.86),X(2.0),Y(1.97)); g.closePath(); g.fill(); g.stroke();
  g.fillStyle=mixC(C.panel,C.struct,0.45); g.beginPath(); g.ellipse(X(7.02),Y(0.98),0.63*k,0.045*k,0,0,Math.PI*2); g.fill(); g.stroke();
  g.save(); g.globalAlpha=0.45; g.fillStyle=C.muted; g.beginPath(); g.ellipse(X(0.36),Y(1.37),0.05*k,0.965*k,0,0,Math.PI*2); g.fill(); g.restore();
}
/* the Cessna from above, nose along +x turned by ang (radians), overall length s px (metres from the same measured rows: fuselage.plan_half_width, wing, tail) */
function ltopc(g,x,y,s,ang,C){
  const k=s/8.28, X=v=>(3.0-v)*k, Y=v=>v*k, poly=(P,f)=>{ g.fillStyle=f; g.beginPath(); P.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1]))); P.slice().reverse().forEach(p=>g.lineTo(X(p[0]),Y(-p[1]))); g.closePath(); g.fill(); g.stroke(); };
  g.save(); g.translate(x,y); g.rotate(ang); g.strokeStyle=C.ink; g.lineWidth=1.1; g.lineJoin="round";
  poly([[6.55,0],[6.75,0.3],[6.95,1.7],[7.7,1.7],[7.75,0]],mixC(C.panel,C.struct,0.5));
  poly([[0.1,0],[0.5,0.41],[1.33,0.525],[2.0,0.555],[3.4,0.555],[4.63,0.405],[5.88,0.26],[7.13,0.1],[8.1,0.05],[8.1,0]],mixC(C.panel,C.struct,0.3));
  poly([[2.0,0],[2.0,2.6],[2.11,5.45],[3.24,5.45],[3.63,2.6],[3.63,0]],mixC(C.panel,C.struct,0.6));
  g.beginPath(); g.moveTo(X(0.36),Y(-0.96)); g.lineTo(X(0.36),Y(0.96)); g.stroke(); g.restore();
}
/* side view of an airliner (the Cessna above while the Cessna is the aircraft), nose to the left, length 1 in local units; pitch in degrees (nose up positive) */
function lplane(g,cx,cy,s,pitch,C,o){
  o=o||{}; g.save(); g.translate(cx,cy); if(o.flip) g.scale(-1,1); g.rotate(pitch*D2R); g.scale(s,s); g.lineWidth=1.4/s;
  if(o.c7||S.ac==="c172"){ lcessna(g,s,C); if(o.marks) o.marks(g,s); g.restore(); return; }
  g.fillStyle=mixC(C.panel,C.struct,0.25); g.strokeStyle=C.muted;
  g.beginPath(); g.moveTo(-0.5,0.01); g.bezierCurveTo(-0.5,-0.05,-0.45,-0.06,-0.38,-0.06); g.lineTo(0.3,-0.055); g.lineTo(0.5,-0.035); g.lineTo(0.5,-0.015); g.lineTo(0.3,0.05); g.lineTo(-0.38,0.055); g.bezierCurveTo(-0.46,0.055,-0.5,0.04,-0.5,0.01); g.closePath(); g.fill(); g.stroke();
  g.fillStyle=mixC(C.panel,C.ctrl,0.55); g.beginPath(); g.moveTo(0.33,-0.05); g.lineTo(0.45,-0.22); g.lineTo(0.5,-0.22); g.lineTo(0.5,-0.03); g.closePath(); g.fill(); g.stroke();
  g.fillStyle=mixC(C.panel,C.struct,0.45); g.beginPath(); g.ellipse(0.44,-0.02,0.07,0.012,0,0,Math.PI*2); g.fill();
  g.fillStyle=mixC(C.panel,C.struct,0.6); g.beginPath(); g.ellipse(0.0,0.025,0.13,0.016,0.02,0,Math.PI*2); g.fill(); g.stroke();
  g.fillStyle=mixC(C.panel,C.struct,0.35); g.beginPath(); g.ellipse(-0.04,0.07,0.06,0.022,0,0,Math.PI*2); g.fill(); g.stroke();
  g.fillStyle=C.ink; for(let x=-0.36;x<0.26;x+=0.035){ g.globalAlpha=0.35; g.fillRect(x,-0.025,0.012,0.012); } g.globalAlpha=1;
  g.fillStyle=C.ink; g.beginPath(); g.moveTo(-0.47,-0.02); g.lineTo(-0.43,-0.04); g.lineTo(-0.41,-0.04); g.lineTo(-0.42,-0.018); g.closePath(); g.fill();
  if(o.marks) o.marks(g,s);
  g.restore();
}
