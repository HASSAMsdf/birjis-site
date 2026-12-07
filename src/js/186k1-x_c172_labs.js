/* ---------- 172 lesson labs: the shared kit (window.C7LK) and the reference lab "airframe_map" ----------
   Contract: docs/C172-LABS.md. Loads after 056/057 (ltx, nf, LF, LM, LRN), 108 (DL scenes) and 186h (C7D), before the labs
   (186k2-186k4), the lesson map (186k5) and the 172 books (186l), which give every stub its lab.
   A lab is window.C7LAB[id] = function(P){ return {ctl,tog,pre,act,onSet,init,calc,step,draw,ro,eq}; } and its English pairs go into
   window.C7LAB_EN. Nothing here touches the DOM, fetches, or runs a timer: the lessons framework (lrnLoop) drives every frame.
   Numbers about the aircraft come only from C7D.facts entries whose status is "verified" (C7LK.fact/num/rng/ft); anything else is
   drawn without a number. ES2018, no optional chaining. ---------- */
(function(){
"use strict";
var WIN=window, K=WIN.C7LK=WIN.C7LK||{}, LAB=WIN.C7LAB=WIN.C7LAB||{}, EN=WIN.C7LAB_EN=WIN.C7LAB_EN||{};
var AR=/[؀-ۿ]/, PI2=Math.PI*2, DEG=Math.PI/180;
function own(o,k){ return Object.prototype.hasOwnProperty.call(o,k); }
K.v=1;
K.en=function(o){ for(var k in o) if(own(o,k)) EN[k]=o[k]; };
K.cl=function(v,a,b){ return v<a?a:v>b?b:v; };
K.nf=function(v,d){ return typeof nf==="function"?nf(v,d||0):Number(v).toFixed(d||0); };
K.ar=function(s){ return AR.test(String(s)); };
/* the page reads left to right (the app in English: IL.lang, read only). A drawing is never mirrored (C172-LABS.md §6), but a list whose
   lines start with a mark (a check circle, a pointer beside the current line) mirrors its x positions with the language: in English its
   lines start from the left, as in risk_layers' checklist (P071) */
K.ltr=function(){ try{ return typeof IL!=="undefined"&&!!IL&&IL.lang==="en"; }catch(e){ return false; } };

/* ---- facts: verified only. fact(key) -> the C7D entry or null; num -> finite number or null; rng("40–85") -> [40,85] or null;
   ft -> display text "<value> <unit>" or null. Never read C7D.facts directly. ---- */
function fx(key){ var D=WIN.C7D, F=D&&D.facts, f=F&&own(F,key)?F[key]:null; return f&&f.status==="verified"?f:null; }
K.fact=fx;
K.num=function(key){ var f=fx(key); if(!f) return null; var v=f.value; return typeof v==="number"&&isFinite(v)?v:null; };
K.rng=function(key){ var f=fx(key); if(!f) return null; var v=f.value; if(typeof v==="number") return [v,v];
  var m=String(v).match(/^\s*(-?[\d.]+)\s*[–—-]\s*(-?[\d.]+)\s*$/); return m?[+m[1],+m[2]]:null; };
K.ft=function(key,d){ var f=fx(key); if(!f) return null; var v=f.value, yr=typeof v==="number"&&!f.unit&&v%1===0&&v>=1900&&v<=2100,   /* a year has no thousands comma */
  s=typeof v==="number"?(yr?String(v):K.nf(v,d==null?(v%1?1:0):d)):String(v); return f.unit?s+" "+f.unit:s; };
K.unit=function(key){ var f=fx(key); return f?String(f.unit||""):null; };

/* ---- colours: only the theme keys of C (lrnColors): bg panel ink muted line accent power fuel hyd ctrl gear sys struct ---- */
var CC={}, CCn=0;
function rgb(c){ var a=CC[c]; if(a) return a; var s=String(c||"#888888").trim(), m;
  if(s.charAt(0)==="#"){ var h=s.slice(1); if(h.length===3) h=h.charAt(0)+h.charAt(0)+h.charAt(1)+h.charAt(1)+h.charAt(2)+h.charAt(2); var n=parseInt(h.slice(0,6),16)||0; a=[(n>>16)&255,(n>>8)&255,n&255]; }
  else { m=s.match(/[\d.]+/g)||[136,136,136]; a=[+m[0]||0,+m[1]||0,+m[2]||0]; }
  if(CCn<400){ CC[c]=a; CCn++; } return a; }
K.mix=function(a,b,t){ var A=rgb(a),B=rgb(b); t=t<0?0:t>1?1:t; return "rgb("+Math.round(A[0]+(B[0]-A[0])*t)+","+Math.round(A[1]+(B[1]-A[1])*t)+","+Math.round(A[2]+(B[2]-A[2])*t)+")"; };
K.alpha=function(c,al){ var A=rgb(c); al=al<0?0:al>1?1:al; return "rgba("+A[0]+","+A[1]+","+A[2]+","+al.toFixed(3)+")"; };
K.surf=function(C,t){ return K.mix(C.panel,C.ink,t==null?0.05:t); };

/* ---- layout metrics for a W x H canvas: ph = phone-size, fs = label size, pad = margin ---- */
K.m=function(W,H){ var mn=Math.min(W,H); return {ph:W<460||H<250, fs:K.cl(Math.min(W/40,H/21),10,12.5), sm:K.cl(Math.min(W/46,H/24),9,11), pad:K.cl(mn/22,6,14), lw:K.cl(mn/220,1,1.8)}; };

/* ---- text: always through ltx (rtl isolation of Latin runs). tx shrinks the size down to 8.5 px to fit o.mw; it never cuts text
   (a cut Arabic string has no English pair). Returns the drawn width. ---- */
function fam(m){ return m?(typeof LM!=="undefined"?LM:"monospace"):(typeof LF!=="undefined"?LF:"sans-serif"); }
K.tw=function(g,s,sz,w,mono){ g.save(); g.font=(w||400)+" "+sz+"px "+fam(mono); var v=g.measureText(String(s)).width; g.restore(); return v; };
K.tx=function(g,s,x,y,o){ o=o||{}; s=String(s); var ar=AR.test(s), sz=Math.max(8.5,o.s||11),   /* 8.5 px is the floor of every label */
  w=o.w||400, mono=!!o.m&&!ar, tw=-1;
  if(o.mw>0){ tw=K.tw(g,s,sz,w,mono); while(tw>o.mw&&sz>8.5){ sz-=0.5; tw=K.tw(g,s,sz,w,mono); } }
  ltx(g,s,x,y,{c:o.c,s:sz,w:w,a:o.a,b:o.b,al:o.al,m:mono,rtl:ar||!!o.rtl});
  return tw>=0?tw:K.tw(g,s,sz,w,mono); };
K.rr=function(g,x,y,w,h,r){ r=Math.max(0,Math.min(r,w/2,h/2)); g.beginPath(); g.moveTo(x+r,y); g.lineTo(x+w-r,y); g.arcTo(x+w,y,x+w,y+r,r); g.lineTo(x+w,y+h-r);
  g.arcTo(x+w,y+h,x+w-r,y+h,r); g.lineTo(x+r,y+h); g.arcTo(x,y+h,x,y+h-r,r); g.lineTo(x,y+r); g.arcTo(x,y,x+r,y,r); g.closePath(); };
/* a label on a rounded plate. o: s size, w weight, c text colour, line border colour, bg, a "left"|"right"|"center" anchor, box [x0,x1] to stay inside */
K.plate=function(g,s,x,y,C,o){ o=o||{}; s=String(s); var sz=Math.max(8.5,o.s||10.5), w=o.w||500, mono=!!o.m&&!AR.test(s), tw=K.tw(g,s,sz,w,mono);
  if(o.mw>0) while(tw+12>o.mw&&sz>8.5){ sz-=0.5; tw=K.tw(g,s,sz,w,mono); }
  var pw=tw+12, ph=sz+8, a=o.a||"center", x0=a==="left"?x:a==="right"?x-pw:x-pw/2;
  if(o.box) x0=K.cl(x0,o.box[0],o.box[1]-pw);
  g.save(); g.fillStyle=o.bg||K.alpha(C.panel,0.92); K.rr(g,x0,y-ph/2,pw,ph,Math.min(ph/2,7)); g.fill();
  g.lineWidth=1; g.strokeStyle=o.line||C.line; g.stroke(); g.restore();
  K.tx(g,s,x0+pw/2,y+0.5,{c:o.c||C.ink,s:sz,w:w,m:o.m}); return {x:x0,y:y-ph/2,w:pw,h:ph}; };
K.arrow=function(g,x1,y1,x2,y2,c,w,hd){ var L=Math.hypot(x2-x1,y2-y1); if(!(L>1.5)) return; hd=Math.min(hd||8,L*0.7); var a=Math.atan2(y2-y1,x2-x1);
  g.save(); g.strokeStyle=c; g.fillStyle=c; g.lineWidth=w||2; g.lineCap="round"; g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2-Math.cos(a)*hd*0.7,y2-Math.sin(a)*hd*0.7); g.stroke();
  g.beginPath(); g.moveTo(x2,y2); g.lineTo(x2-hd*Math.cos(a-0.42),y2-hd*Math.sin(a-0.42)); g.lineTo(x2-hd*Math.cos(a+0.42),y2-hd*Math.sin(a+0.42)); g.closePath(); g.fill(); g.restore(); };
/* animated flow along a polyline (pipes, wires, air): moving dashes, phase in seconds */
K.flow=function(g,pts,t,c,w,o){ o=o||{}; if(!pts||pts.length<2) return; g.save(); g.strokeStyle=c; g.lineWidth=w||2; g.lineCap="round"; g.lineJoin="round";
  if(o.al!=null) g.globalAlpha=o.al; g.setLineDash([o.dash||5,o.gap||7]); g.lineDashOffset=-(t*(o.v==null?24:o.v));
  g.beginPath(); g.moveTo(pts[0][0],pts[0][1]); for(var i=1;i<pts.length;i++) g.lineTo(pts[i][0],pts[i][1]); g.stroke(); g.restore(); };
/* a pipe: casing + fluid core (+ flow dashes when t is a number) */
K.pipe=function(g,pts,C,col,w,t,o){ o=o||{}; if(!pts||pts.length<2) return; w=w||6; g.save(); g.lineCap="round"; g.lineJoin="round";
  g.beginPath(); g.moveTo(pts[0][0],pts[0][1]); for(var i=1;i<pts.length;i++) g.lineTo(pts[i][0],pts[i][1]);
  g.strokeStyle=K.mix(C.panel,C.ink,0.28); g.lineWidth=w+2.5; g.stroke(); g.strokeStyle=o.empty?K.surf(C,0.08):K.mix(C.panel,col,0.55); g.lineWidth=w; g.stroke(); g.restore();
  if(typeof t==="number"&&!o.empty) K.flow(g,pts,t,K.mix(col,C.ink,0.25),Math.max(1.4,w*0.38),{dash:4,gap:6,v:o.v}); };
/* progress dots: n stops, i current, seen[] visited */
K.dots=function(g,n,i,x,y,C,o){ o=o||{}; var r=o.r||3.2, gap=o.gap||11, w=(n-1)*gap, x0=o.a==="left"?x:o.a==="right"?x-w:x-w/2;
  for(var k=0;k<n;k++){ var cx=x0+k*gap; g.beginPath(); g.arc(cx,y,k===i?r+1.3:r,0,PI2); g.fillStyle=k===i?C.accent:(o.seen&&o.seen[k])?C.hyd:K.surf(C,0.14); g.fill(); } };
/* a round gauge. o: min max v (needle) a0 a1 (canvas degrees, default 135..405), arcs [[lo,hi,colour]], red (value), major, minor, lab(fn), title, unit */
K.dial=function(g,cx,cy,r,C,o){ o=o||{}; var a0=(o.a0==null?135:o.a0)*DEG, a1=(o.a1==null?405:o.a1)*DEG, mn=o.min||0, mx=o.max==null?100:o.max;
  function A(v){ return a0+(K.cl(v,mn,mx)-mn)/(mx-mn)*(a1-a0); }
  g.save(); g.beginPath(); g.arc(cx,cy,r,0,PI2); g.fillStyle=o.face||K.mix(C.panel,C.bg,0.6); g.fill(); g.lineWidth=Math.max(1.2,r*0.04); g.strokeStyle=K.mix(C.panel,C.ink,0.35); g.stroke();
  (o.arcs||[]).forEach(function(q){ g.beginPath(); g.arc(cx,cy,r*0.84,A(q[0]),A(q[1])); g.strokeStyle=q[2]; g.lineWidth=Math.max(2.5,r*0.1); g.stroke(); });
  if(o.red!=null){ var ar=A(o.red); g.beginPath(); g.moveTo(cx+Math.cos(ar)*r*0.72,cy+Math.sin(ar)*r*0.72); g.lineTo(cx+Math.cos(ar)*r*0.97,cy+Math.sin(ar)*r*0.97); g.strokeStyle=C.power; g.lineWidth=Math.max(2,r*0.06); g.stroke(); }
  g.strokeStyle=C.ink; var v, st=o.minor||0, mj=o.major||0;
  if(st>0) for(v=mn;v<=mx+1e-9;v+=st){ var aa=A(v); g.lineWidth=1; g.beginPath(); g.moveTo(cx+Math.cos(aa)*r*0.88,cy+Math.sin(aa)*r*0.88); g.lineTo(cx+Math.cos(aa)*r*0.96,cy+Math.sin(aa)*r*0.96); g.stroke(); }
  if(mj>0) for(v=mn;v<=mx+1e-9;v+=mj){ var ab=A(v); g.lineWidth=1.6; g.beginPath(); g.moveTo(cx+Math.cos(ab)*r*0.8,cy+Math.sin(ab)*r*0.8); g.lineTo(cx+Math.cos(ab)*r*0.96,cy+Math.sin(ab)*r*0.96); g.stroke();
    if(o.lab&&r>34) K.tx(g,o.lab(v),cx+Math.cos(ab)*r*0.62,cy+Math.sin(ab)*r*0.62,{c:C.ink,s:K.cl(r*0.15,8.5,12),m:true}); }
  if(o.title) K.tx(g,o.title,cx,cy+r*0.42,{c:C.muted,s:K.cl(r*0.15,8.5,11),mw:r*1.3});
  if(o.unit) K.tx(g,o.unit,cx,cy-r*0.36,{c:C.muted,s:K.cl(r*0.14,8.5,10.5),m:true});
  if(o.v!=null&&isFinite(o.v)){ var an=A(o.v); g.strokeStyle=o.nc||C.accent; g.lineWidth=Math.max(2,r*0.06); g.lineCap="round"; g.beginPath(); g.moveTo(cx-Math.cos(an)*r*0.12,cy-Math.sin(an)*r*0.12); g.lineTo(cx+Math.cos(an)*r*0.8,cy+Math.sin(an)*r*0.8); g.stroke();
    g.beginPath(); g.arc(cx,cy,Math.max(2.5,r*0.07),0,PI2); g.fillStyle=C.ink; g.fill(); }
  g.restore(); };

/* ---- the aircraft: real outlines of the 3D model, projected (C7D.views.side: nose to the left, ground line gy; C7D.views.plan:
   nose up, the aircraft's left wing on the viewer's left). Built once into Path2D per part and polygon. ---- */
var VG={};
function vgeo(view){ var c=VG[view]; if(c) return c; var D=WIN.C7D, V=D&&D.views&&D.views[view]; if(!V||typeof Path2D==="undefined") return null;
  c={view:view,w:V.w,h:V.h,gy:V.gy==null?null:V.gy,P:{},ext:[],int:[],bb:[1e9,1e9,-1e9,-1e9]};
  V.r.forEach(function(r){ var e={id:r[0],ext:r[1]==="ext",polys:[],bb:[1e9,1e9,-1e9,-1e9]};
    for(var i=2;i<r.length;i++){ var pts=String(r[i]).trim().split(/\s+/), b=[1e9,1e9,-1e9,-1e9], d="";
      for(var j=0;j<pts.length;j++){ var q=pts[j].split(","), x=+q[0], y=+q[1]; if(!isFinite(x)||!isFinite(y)) continue; d+=(d?"L":"M")+x+" "+y;
        if(x<b[0]) b[0]=x; if(y<b[1]) b[1]=y; if(x>b[2]) b[2]=x; if(y>b[3]) b[3]=y; }
      if(!d) continue; var cx=(b[0]+b[2])/2;
      e.polys.push({p:new Path2D(d+"Z"),bb:b,cx:cx,cy:(b[1]+b[3])/2,side:view==="plan"?(cx<V.w/2-2?"L":cx>V.w/2+2?"R":"C"):"C"});
      e.bb=[Math.min(e.bb[0],b[0]),Math.min(e.bb[1],b[1]),Math.max(e.bb[2],b[2]),Math.max(e.bb[3],b[3])]; }
    if(!e.polys.length) return;
    e.area=(e.bb[2]-e.bb[0])*(e.bb[3]-e.bb[1]); c.P[e.id]=e; (e.ext?c.ext:c.int).push(e);
    if(e.ext) c.bb=[Math.min(c.bb[0],e.bb[0]),Math.min(c.bb[1],e.bb[1]),Math.max(c.bb[2],e.bb[2]),Math.max(c.bb[3],e.bb[3])]; });
  c.ext.sort(function(a,b){ return b.area-a.area; }); c.int.sort(function(a,b){ return b.area-a.area; });
  VG[view]=c; return c; }
K.geo=vgeo;
/* bounding box (view units) of some parts, optionally only the polygons on one side ("L"/"R"), grown by pad (fraction of its size) */
K.frameOf=function(view,ids,side,pad){ var c=vgeo(view); if(!c) return null; var b=[1e9,1e9,-1e9,-1e9];
  (ids||[]).forEach(function(id){ var e=c.P[id]; if(!e) return; e.polys.forEach(function(p){ if(side&&p.side!=="C"&&p.side!==side) return;
    b=[Math.min(b[0],p.bb[0]),Math.min(b[1],p.bb[1]),Math.max(b[2],p.bb[2]),Math.max(b[3],p.bb[3])]; }); });
  if(b[0]>b[2]) b=c.bb.slice(); pad=pad==null?0.1:pad; var px=(b[2]-b[0])*pad, py=(b[3]-b[1])*pad; return [b[0]-px,b[1]-py,b[2]+px,b[3]+py]; };
/* fit a view frame into a canvas box: T.X(vx), T.Y(vy) map view units to canvas px; T.s is px per view unit */
K.acFit=function(view,box,o){ o=o||{}; var c=vgeo(view); if(!c) return null; var f=o.frame||c.bb, fw=f[2]-f[0], fh=f[3]-f[1], s=Math.min(box.w/fw,box.h/fh);
  var T={view:view,g:c,s:s,f:f,flip:!!o.flip,ox:box.x+(box.w-fw*s)*(o.ax==null?0.5:o.ax),oy:box.y+(box.h-fh*s)*(o.ay==null?0.5:o.ay)};
  T.X=function(vx){ return T.flip?T.ox+(T.f[2]-vx)*T.s:T.ox+(vx-T.f[0])*T.s; }; T.Y=function(vy){ return T.oy+(vy-T.f[1])*T.s; };
  return T; };
function polyOf(e,side){ if(!side||side==="C") return null; for(var i=0;i<e.polys.length;i++) if(e.polys[i].side===side) return e.polys[i]; return null; }
/* centre [x,y] and box [x,y,w,h] of a part in canvas px (side picks the left or right polygon of a pair in the plan view) */
K.pc=function(T,id,side){ var e=T&&T.g.P[id]; if(!e) return null; var p=polyOf(e,side), b=p?p.bb:e.bb; return [T.X((b[0]+b[2])/2),T.Y((b[1]+b[3])/2)]; };
K.pb=function(T,id,side){ var e=T&&T.g.P[id]; if(!e) return null; var p=polyOf(e,side), b=p?p.bb:e.bb, x0=T.X(b[0]), x1=T.X(b[2]); return [Math.min(x0,x1),T.Y(b[1]),Math.abs(x1-x0),(b[3]-b[1])*T.s]; };
/* draw the aircraft. o: hi {id:colour} highlighted parts, hs {id:"L"|"R"} one polygon only, ha highlight alpha, int true = x-ray (interior parts shown),
   keep [..] in x-ray: only these interior parts at full strength (the rest very faint), ids [..] only these exterior parts, fill, line, al overall alpha */
K.ac=function(g,T,C,o){ if(!T) return; o=o||{}; var c=T.g, s=T.s, hi=o.hi||{}, hs=o.hs||{}, xr=!!o.int, al=o.al==null?1:o.al, i, j, e, p;
  var fill=o.fill||K.mix(C.panel,C.struct,0.24), line=o.line||K.mix(C.panel,C.ink,0.45);
  g.save(); g.translate(T.flip?T.ox+(T.f[2]-T.f[0])*s:T.ox,T.oy); g.scale(T.flip?-s:s,s); g.translate(-T.f[0],-T.f[1]); g.lineJoin="round";
  g.globalAlpha=al*(xr?0.4:1); g.lineWidth=1.1/s; g.fillStyle=fill; g.strokeStyle=line;
  for(i=0;i<c.ext.length;i++){ e=c.ext[i]; if(o.ids&&o.ids.indexOf(e.id)<0) continue; for(j=0;j<e.polys.length;j++){ g.fill(e.polys[j].p); g.stroke(e.polys[j].p); } }
  if(xr){ g.lineWidth=0.9/s; g.fillStyle=K.alpha(C.ctrl,0.1); g.strokeStyle=K.alpha(C.ctrl,0.5);
    for(i=0;i<c.int.length;i++){ e=c.int[i]; g.globalAlpha=al*(o.keep&&o.keep.indexOf(e.id)<0?0.2:1); for(j=0;j<e.polys.length;j++){ g.fill(e.polys[j].p); g.stroke(e.polys[j].p); } } }
  g.globalAlpha=al;
  for(var id in hi){ if(!own(hi,id)) continue; e=c.P[id]; if(!e) continue; var col=hi[id];
    for(j=0;j<e.polys.length;j++){ p=e.polys[j]; if(hs[id]&&p.side!=="C"&&p.side!==hs[id]) continue;
      g.fillStyle=K.alpha(col,o.ha==null?0.5:o.ha); g.fill(p.p); g.strokeStyle=K.alpha(col,0.28); g.lineWidth=5/s; g.stroke(p.p); g.strokeStyle=col; g.lineWidth=1.7/s; g.stroke(p.p); } }
  g.restore(); };
/* small side icon of the 172 for flight-path labs: centre (x,y) near the wing, length len px, pitch deg (nose up +), nose LEFT unless o.flip.
   o.gear false hides the wheels; o.prop true draws a spinning disc; o.al alpha. iconGround(len) = px from the centre down to the wheels. */
var SIL=["fuselage","wing","wing_strut","horizontal_stabilizer","elevator","vertical_stabilizer","rudder","cowling_baffling","windshield","cabin_door","wing_flaps","aileron","spinner"];
var SILG=["main_gear_strut","wheel_fairing","main_wheel_tire","nose_gear_strut","nose_wheel_tire"];
K.icon=function(g,x,y,len,pitch,C,o){ o=o||{}; var c=vgeo("side"); if(!c) return; var f=c.bb, s=len/(f[2]-f[0]), cx=f[0]+(f[2]-f[0])*0.42, cy=f[1]+(f[3]-f[1])*0.5, i, j, e;
  g.save(); g.translate(x,y); g.rotate((o.flip?-1:1)*(pitch||0)*DEG); if(o.flip) g.scale(-1,1); g.scale(s,s); g.translate(-cx,-cy); g.lineJoin="round";
  if(o.al!=null) g.globalAlpha=o.al; g.lineWidth=1.2/s; g.fillStyle=o.fill||K.mix(C.panel,C.struct,0.4); g.strokeStyle=o.line||K.mix(C.panel,C.ink,0.6);
  var L=o.gear===false?SIL:SIL.concat(SILG);
  for(i=0;i<L.length;i++){ e=c.P[L[i]]; if(!e) continue; for(j=0;j<e.polys.length;j++){ g.fill(e.polys[j].p); g.stroke(e.polys[j].p); } }
  var pr=c.P.propeller; if(pr){ var b=pr.bb; if(o.prop){ g.fillStyle=K.alpha(C.ink,0.13); g.beginPath(); g.ellipse((b[0]+b[2])/2,(b[1]+b[3])/2,2.2,(b[3]-b[1])/2,0,0,PI2); g.fill(); }
    else for(j=0;j<pr.polys.length;j++){ g.fill(pr.polys[j].p); g.stroke(pr.polys[j].p); } }
  g.restore(); };
K.iconGround=function(len){ var c=vgeo("side"); if(!c||c.gy==null) return len*0.2; var f=c.bb; return (c.gy-(f[1]+(f[3]-f[1])*0.5))*len/(f[2]-f[0]); };
/* small top icon: centre (x,y), length len px, heading deg clockwise from up */
var TOPI=["wing","wingtip","aileron","wing_flaps","fuselage","horizontal_stabilizer","elevator","vertical_stabilizer","rudder","cowling_baffling","windshield","spinner","propeller"];
K.top=function(g,x,y,len,hdg,C,o){ o=o||{}; var c=vgeo("plan"); if(!c) return; var f=c.bb, s=len/(f[3]-f[1]), i, j, e;
  g.save(); g.translate(x,y); g.rotate((hdg||0)*DEG); g.scale(s,s); g.translate(-(f[0]+f[2])/2,-(f[1]+(f[3]-f[1])*0.4)); g.lineJoin="round";
  if(o.al!=null) g.globalAlpha=o.al; g.lineWidth=1.2/s; g.fillStyle=o.fill||K.mix(C.panel,C.struct,0.4); g.strokeStyle=o.line||K.mix(C.panel,C.ink,0.6);
  for(i=0;i<TOPI.length;i++){ e=c.P[TOPI[i]]; if(!e) continue; for(j=0;j<e.polys.length;j++){ g.fill(e.polys[j].p); g.stroke(e.polys[j].p); } }
  g.restore(); };
/* a standing person, side view: feet at (x,y), height h px, o.ph walk phase (rad), o.dir 1 faces right / -1 left, o.torch [x,y] aims a torch */
K.person=function(g,x,y,h,C,o){ o=o||{}; var ph=o.ph||0, d=o.dir||1, lw=Math.max(1.3,h*0.042), hip=y-h*0.48, neck=y-h*0.82, sw=Math.sin(ph)*h*0.1, ink=o.ink||K.mix(C.ink,C.panel,0.3);
  g.save(); g.globalAlpha=o.al==null?0.92:o.al; g.lineCap="round"; g.lineJoin="round"; g.strokeStyle=ink; g.lineWidth=lw;
  g.beginPath(); g.moveTo(x,hip); g.lineTo(x+sw,y); g.moveTo(x,hip); g.lineTo(x-sw,y); g.stroke();
  g.strokeStyle=o.vest||C.accent; g.lineWidth=lw*1.8; g.beginPath(); g.moveTo(x,neck+lw); g.lineTo(x,hip); g.stroke();
  g.strokeStyle=ink; g.lineWidth=lw; var sh=neck+h*0.05, hx, hy;
  if(o.torch){ var a=Math.atan2(o.torch[1]-sh,o.torch[0]-x); hx=x+Math.cos(a)*h*0.28; hy=sh+Math.sin(a)*h*0.28; } else { hx=x+d*h*0.05-sw*0.6; hy=sh+h*0.27; }
  g.beginPath(); g.moveTo(x,sh); g.lineTo(hx,hy); g.moveTo(x,sh); g.lineTo(x-d*h*0.04+sw*0.6,sh+h*0.27); g.stroke();
  g.fillStyle=ink; g.beginPath(); g.arc(x+d*h*0.01,y-h+h*0.07,h*0.07,0,PI2); g.fill(); g.restore();
  return [hx,hy]; };
/* torch light from a hand to a target spot (r = spot radius) */
K.torch=function(g,hx,hy,tx,ty,r,C,al){ var a=Math.atan2(ty-hy,tx-hx), nx=-Math.sin(a), ny=Math.cos(a); al=al==null?1:al;
  g.save(); g.fillStyle=K.alpha(C.accent,0.13*al); g.beginPath(); g.moveTo(hx,hy); g.lineTo(tx+nx*r,ty+ny*r); g.lineTo(tx-nx*r,ty-ny*r); g.closePath(); g.fill();
  g.fillStyle=K.alpha(C.accent,0.3*al); g.beginPath(); g.arc(tx,ty,r,0,PI2); g.fill(); g.restore(); };
/* a pulsing target ring (zoomed views, "look here"): centre, radius, time, colour */
K.ping=function(g,x,y,r,t,col){ g.save(); g.strokeStyle=col; g.lineWidth=1.6; for(var k=0;k<2;k++){ var f=(t/1.6+k*0.5)%1; g.globalAlpha=(1-f)*0.85; g.beginPath(); g.arc(x,y,r*(0.55+f*1.3),0,PI2); g.stroke(); }
  g.globalAlpha=1; g.fillStyle=col; g.beginPath(); g.arc(x,y,Math.max(2.5,r*0.16),0,PI2); g.fill(); g.restore(); };
/* a row of value chips on one line y, each with a dashed leader to its anchor (x, ay). Sorted by x and pushed apart so they never
   overlap; the size shrinks to 8.5 px before anything is dropped. items [{t, x, ay, on}], o: s size, box [x0,x1]. */
K.chips=function(g,items,y,C,o){ o=o||{}; if(!items||!items.length) return; var sz=o.s||10, gap=5, x0=o.box?o.box[0]:0, x1=o.box?o.box[1]:1e4, i, tot, e, L=items.slice();
  L.sort(function(a,b){ return a.x-b.x; });
  for(;;){ tot=-gap; for(i=0;i<L.length;i++){ L[i].w=K.tw(g,L[i].t,sz,500,!K.ar(L[i].t))+12; tot+=L[i].w+gap; } if(tot<=x1-x0||sz<=8.5) break; sz-=0.5; }
  var pos=[]; e=x0-gap; for(i=0;i<L.length;i++){ pos[i]=Math.max(L[i].x-L[i].w/2,e+gap); e=pos[i]+L[i].w; }
  e=x1+gap; for(i=L.length-1;i>=0;i--){ if(pos[i]+L[i].w>e-gap) pos[i]=e-gap-L[i].w; e=pos[i]; }
  var ph=sz+8; g.save(); g.setLineDash([2,3]); g.lineWidth=1;
  for(i=0;i<L.length;i++){ var q=L[i], lx=K.cl(q.x,pos[i]+5,pos[i]+q.w-5); g.strokeStyle=q.on?C.accent:K.alpha(C.ink,0.3); g.beginPath(); g.moveTo(lx,q.ay<y?y-ph/2:y+ph/2); g.lineTo(q.x,q.ay); g.stroke(); }
  g.restore();
  for(i=0;i<L.length;i++) K.plate(g,L[i].t,pos[i]+L[i].w/2,y,C,{s:sz,m:true,a:"center",line:L[i].on?C.accent:C.line,c:L[i].on?C.accent:C.ink}); };
/* a small tick in a circle (done / visited) */
K.tick=function(g,x,y,r,C){ g.save(); g.fillStyle=C.hyd; g.beginPath(); g.arc(x,y,r,0,PI2); g.fill(); g.strokeStyle=C.panel; g.lineWidth=Math.max(1.3,r*0.32); g.lineCap="round"; g.lineJoin="round";
  g.beginPath(); g.moveTo(x-r*0.45,y); g.lineTo(x-r*0.1,y+r*0.38); g.lineTo(x+r*0.5,y-r*0.38); g.stroke(); g.restore(); };
/* a person seen from above: centre (x,y), radius r, facing angle a (rad, canvas) */
K.personTop=function(g,x,y,r,a,C,o){ o=o||{}; g.save(); g.translate(x,y); g.rotate(a); g.fillStyle=o.vest||C.accent; g.beginPath(); g.ellipse(0,0,r*0.62,r,0,0,PI2); g.fill();
  g.fillStyle=K.mix(C.ink,C.panel,0.12); g.beginPath(); g.arc(0,0,r*0.5,0,PI2); g.fill(); g.restore(); };

/* ---- the 100 parts: short generic names (no brands), the 13 groups. C7LK.pn(id) Arabic, pe(id) English; grp(id) group letter ---- */
var PN={wing:["الجناح","Wing"],front_spar:["العارضة الأمامية","Front spar"],rear_spar:["العارضة الخلفية","Rear spar"],wing_rib:["ضلع الجناح","Wing rib"],
 wing_skin:["قشرة الجناح","Wing skin"],wing_strut:["دعامة الجناح","Wing strut"],wingtip:["طرف الجناح","Wingtip"],fuselage:["جسم الطائرة","Fuselage"],
 tailcone_bulkhead:["حواجز مخروط الذيل","Tailcone bulkheads"],stringer:["المقوّيات الطولية","Stringers"],firewall:["الجدار الناري","Firewall"],engine_mount:["قاعدة المحرك","Engine mount"],
 windshield:["الزجاج الأمامي","Windshield"],cabin_door:["باب المقصورة","Cabin door"],baggage_compartment:["حجرة الأمتعة","Baggage compartment"],seats_rails:["المقاعد وسككها","Seats and rails"],
 safety_belts:["أحزمة الأمان","Safety belts"],control_lock:["قفل أدوات التحكم","Control lock"],cabin_heat_air_controls:["أزرار التدفئة والتهوية","Cabin heat and air controls"],
 defroster_outlets:["فتحات إزالة الضباب","Defroster outlets"],horizontal_stabilizer:["المثبت الأفقي","Horizontal stabilizer"],elevator:["دفة الارتفاع","Elevator"],
 elevator_trim_tab:["لسان الموازنة","Trim tab"],vertical_stabilizer:["المثبت العمودي","Vertical stabilizer"],rudder:["دفة الاتجاه","Rudder"],control_wheel:["عجلة التحكم","Control wheel"],
 rudder_pedals:["دواسات الاتجاه","Rudder pedals"],aileron:["الجنيح","Aileron"],wing_flaps:["القلابات","Flaps"],flap_switch_indicator:["مفتاح القلابات","Flap switch"],
 trim_wheel_indicator:["عجلة الموازنة","Trim wheel"],control_cable:["كابلات التحكم","Control cables"],pulley:["البكرات","Pulleys"],bellcrank:["الذراع الزاوي","Bellcrank"],
 turnbuckle:["وصلة الشد","Turnbuckle"],main_gear_strut:["ساق العجلة الرئيسية","Main gear leg"],nose_gear_strut:["دعامة العجلة الأمامية","Nose gear strut"],
 steering_bungee:["نابض التوجيه","Steering bungee"],shimmy_damper:["مخمد الاهتزاز","Shimmy damper"],nose_gear_fork:["شوكة العجلة الأمامية","Nose gear fork"],
 main_wheel_tire:["العجلة الرئيسية","Main wheel and tire"],nose_wheel_tire:["العجلة الأمامية","Nose wheel and tire"],wheel_fairing:["غطاء العجلة","Wheel fairing"],
 disc_brake:["المكبح القرصي","Disc brake"],brake_master_cylinder:["أسطوانة المكابح الرئيسية","Brake master cylinder"],engine_io360:["المحرك","Engine"],crankcase:["علبة المرفق","Crankcase"],
 crankshaft:["عمود المرفق","Crankshaft"],camshaft:["عمود الكامات","Camshaft"],connecting_rod:["ذراع التوصيل","Connecting rod"],piston_rings:["المكبس والحلقات","Piston and rings"],
 cylinder_assembly:["الأسطوانة","Cylinder"],valves:["الصمامات","Valves"],rocker_box_cover:["غطاء الأذرع المتأرجحة","Rocker cover"],intercylinder_baffle:["حاجز التبريد","Cooling baffle"],
 intake_pipe:["أنبوب السحب","Intake pipe"],accessory_housing:["علبة الملحقات","Accessory housing"],tach_drive:["محرك عداد الدورات","Tach drive"],oil_pump:["مضخة الزيت","Oil pump"],
 oil_sump_screen:["حوض الزيت ومصفاته","Oil sump and screen"],oil_filler_dipstick:["مقياس الزيت","Oil dipstick"],oil_filter:["مرشح الزيت","Oil filter"],oil_cooler:["مبرد الزيت","Oil cooler"],
 oil_cooler_bypass_valve:["صمام تجاوز المبرد","Cooler bypass valve"],fuel_tank:["خزان الوقود","Fuel tank"],fuel_filler_cap:["غطاء الوقود","Fuel cap"],fuel_vent_line:["تهوية الوقود","Fuel vent"],
 fuel_sampler_drain:["نقاط تصريف الوقود","Fuel drains"],fuel_selector_valve:["منتقي الوقود","Fuel selector"],fuel_shutoff_valve:["صمام قطع الوقود","Fuel shutoff valve"],
 fuel_reservoir_tank:["الخزان الاحتياطي","Reservoir tank"],fuel_strainer:["مصفاة الوقود","Fuel strainer"],aux_fuel_pump:["المضخة الإضافية","Auxiliary fuel pump"],
 engine_fuel_pump:["مضخة المحرك","Engine-driven pump"],fuel_air_control_unit:["وحدة الوقود والهواء","Fuel/air control unit"],fuel_distribution_valve:["صمام التوزيع","Distribution valve"],
 fuel_injection_nozzle:["فوهات الحقن","Injection nozzles"],induction_air_filter:["مرشح الهواء","Air filter"],air_box:["صندوق الهواء","Air box"],alternate_air_door:["باب الهواء البديل","Alternate air door"],
 exhaust_riser:["أنابيب العادم","Exhaust risers"],muffler_heat_shroud:["كاتم الصوت وغلافه","Muffler and shroud"],tailpipe:["أنبوب العادم الخلفي","Tailpipe"],cowling_baffling:["غطاء المحرك","Cowling"],
 magnetos:["المغناطيسان","Magnetos"],ignition_harness:["أسلاك الإشعال","Ignition leads"],spark_plug:["شمعات الإشعال","Spark plugs"],ignition_switch:["مفتاح الإشعال","Ignition switch"],
 starter_motor:["بادئ التشغيل","Starter"],propeller:["المروحة","Propeller"],spinner:["مخروط المروحة","Spinner"],battery:["البطارية","Battery"],alternator_belt:["المولد وسيره","Alternator and belt"],
 alternator_control_unit:["وحدة تحكم المولد","Alternator control unit"],power_distribution_jbox:["وحدة توزيع الطاقة","Power distribution box"],master_avionics_switches:["المفتاح الرئيسي","Master switches"],
 external_power_receptacle:["مقبس الطاقة الخارجية","External power socket"],pitot_static:["بيتو والضغط الساكن","Pitot and static"],g1000_displays_gi275:["الشاشات","Displays"],elt:["جهاز تحديد الموقع ELT","ELT"]};
var GRP={A:["هيكل الطائرة","Airframe"],B:["الأبواب والنوافذ والمقصورة","Doors, windows and cabin"],C:["مجموعة الذيل","Empennage"],D:["أدوات التحكم بالطيران","Flight controls"],
 E:["جهاز الهبوط والمكابح","Landing gear and brakes"],F:["المحرك","Engine"],G:["نظام التزييت","Oil system"],H:["نظام الوقود والحقن","Fuel and injection"],I:["السحب والعادم والتبريد","Induction, exhaust and cooling"],
 J:["الإشعال والتشغيل","Ignition and starting"],K:["المروحة","Propeller"],L:["النظام الكهربائي","Electrical system"],M:["الأجهزة والإلكترونيات والسلامة","Instruments, avionics and safety"]};
var PROW={}; (function(){ var D=WIN.C7D; if(D&&D.parts) D.parts.forEach(function(p){ PROW[p[0]]=p; }); })();
K.pn=function(id){ return PN[id]?PN[id][0]:id; }; K.pe=function(id){ return PN[id]?PN[id][1]:id; };
K.ata=function(id){ var p=PROW[id]; return p?String(p[3]):""; }; K.grp=function(id){ var p=PROW[id]; return p?p[4]:""; };
K.gn=function(L){ return GRP[L]?GRP[L][0]:""; };
K.interior=function(id){ var p=PROW[id]; return !!(p&&p[5]); };
(function(){ var o={}, k; for(k in PN) if(own(PN,k)) o[PN[k][0]]=PN[k][1]; for(k in GRP) if(own(GRP,k)) o[GRP[k][0]]=GRP[k][1]; K.en(o); })();

/* =====================================================================================================================
   Reference lab: airframe_map — the real 172 outline with a mechanic (or the pilot) walking from point to point.
   P = {mode:"seq"|"walk"|"ata"|"hot"|"lights", view:"side"|"plan", zoom:"engine"|"nose"|"gear"|"tail"|"cabin"|[ids], cap:<caption key>,
        stops:[ "partId" | {p:"partId"|[ids], s:"L"|"R", k:<label key>, fk:<fact key>, why:<reason key>} ], start:<index>, int:<bool> }
   ===================================================================================================================== */
var CAP={g_fus:["مجموعة جسم الطائرة","Fuselage group"],g_cabin:["مجموعة المقصورة والقمرة","Cabin and cockpit group"],g_eng:["مجموعة المحرك والكنّة","Engine and nacelle group"],
 g_gear:["مجموعة جهاز الهبوط","Landing gear group"],g_wing:["الجناح ومجموعة الذيل","Wing and empennage group"],g_prop:["المروحة والراديو والمتفرقات","Propeller, radio and miscellaneous"],
 sid:["مناطق الفحص الإضافي ومنع التآكل","Supplemental inspection and corrosion areas"],ata:["فصول ATA على الطائرة","ATA chapters on the aircraft"],svc:["نقاط الخدمة اليومية","Daily servicing points"],
 prev:["أعمال صيانة وقائية على 172","Preventive maintenance on the 172"],fus:["أقسام جسم الطائرة","Fuselage sections"],removal:["ترتيب الوصول إلى المحرك (مبسّط)","Getting to the engine (simplified)"],
 lights:["أضواء الطائرة وزوايا رؤيتها","Aircraft lights and where they are seen"],walk:["دورة الفحص قبل الطيران","Preflight walk-around"],cabin:["المقصورة والأبواب والأمتعة","Cabin, doors and baggage"],
 tail:["مجموعة الذيل ونقاط التآكل","Empennage corrosion points"],elt:["موضع جهاز ELT","Where the ELT sits"],windows:["الأبواب والنوافذ والزجاج","Doors, windows and windshield"],
 composite:["الأجزاء المركبة والبلاستيكية","Composite and plastic parts"],firewall:["منطقة الحريق والجدار الناري","Fire zone and firewall"]};
var LBL={cabin:["المقصورة","Cabin"],tail:["الذيل","Tail"],rte:["الجناح الأيمن من الخلف","Right wing, trailing edge"],rwing:["الجناح الأيمن","Right wing"],rgear:["العجلة الرئيسية اليمنى","Right main wheel"],
 nose:["المقدمة والمحرك","Nose and engine"],lwing:["الجناح الأيسر","Left wing"],lte:["الجناح الأيسر من الخلف","Left wing, trailing edge"],
 oil:["زيت المحرك","Engine oil"],oilmin:["أقل كمية للتشغيل","Minimum to operate"],fuel:["سعة الخزان","Tank capacity"],tire_n:["ضغط الإطار الأمامي","Nose tire pressure"],tire_m:["ضغط الإطار الرئيسي","Main tire pressure"],
 strut:["ضغط الدعامة الأمامية","Nose strut pressure"],hyd:["سائل المكابح والدعامة","Brake and strut fluid"],bag1:["المنطقة 1: أقصى حمل","Area 1: maximum load"],bag2:["المنطقة 2: أقصى حمل","Area 2: maximum load"],
 bagt:["الحجرة كلها: أقصى حمل","Whole compartment: maximum load"],win:["أقصى سرعة والنافذة مفتوحة","Maximum speed with a window open"],batt:["جهد البطارية","Battery voltage"],
 plugs:["شمعتان لكل أسطوانة","Two plugs per cylinder"],belts:["الأحزمة وأحزمة الكتف","Belts and shoulder harnesses"]};
/* a value chip's short name (the chip row under the aircraft names each value, so two equal readings are not a riddle) */
var CHIPL={tire_n:["إطار أمامي","Nose tire"],tire_m:["إطار رئيسي","Main tire"],strut:["دعامة","Strut"],oil:["زيت","Oil"],fuel:["خزان","Tank"],hyd:["سائل","Fluid"],
 bag1:["منطقة 1","Area 1"],bagt:["الحجرة","Compartment"],win:["نافذة مفتوحة","Window open"]};
var WHY={wet:["رطوبة محبوسة","Trapped moisture"],galv:["معدنان مختلفان يتلامسان","Dissimilar metals in contact"],exh:["حرارة العادم ورواسبه","Exhaust heat and deposits"],
 cyc:["حمل متكرر: شقوق التعب","Repeated load: fatigue cracks"],batt:["أبخرة البطارية","Battery fumes"],floor:["تحت الأرضية: ماء وأوساخ","Under the floor: water and dirt"],
 hinge:["المفصلات ونقاط التثبيت","Hinges and attach points"],strut:["وصلة الدعامة بالجناح والجسم","Strut attach fittings"],skin:["القشرة فوق الأضلاع","Skin over the ribs"]};
var ZOOM={engine:["propeller","spinner","engine_io360","firewall","cowling_baffling","nose_wheel_tire"],nose:["propeller","nose_gear_strut","nose_wheel_tire","engine_io360","firewall","oil_filler_dipstick"],
 gear:["main_wheel_tire","nose_wheel_tire","main_gear_strut","nose_gear_strut","wheel_fairing","firewall"],tail:["horizontal_stabilizer","vertical_stabilizer","rudder","elevator","tailcone_bulkhead"],
 cabin:["seats_rails","baggage_compartment","cabin_door","windshield","firewall"]};
/* the walk-around: standing points (plan units) and the parts lit at each stop; a generic order, not a copy of a manufacturer list */
var WALK=[{k:"cabin",p:["cabin_door","seats_rails","control_lock"],s:"L",at:[164,150]},{k:"tail",p:["horizontal_stabilizer","elevator","elevator_trim_tab","rudder","vertical_stabilizer"],at:[200,362],via:[[172,250]]},
 {k:"rte",p:["aileron","wing_flaps"],s:"R",at:[300,206],via:[[232,262]]},{k:"rwing",p:["wingtip","wing_strut","fuel_filler_cap","fuel_sampler_drain"],s:"R",at:[342,116],via:[[396,160]]},
 {k:"rgear",p:["main_wheel_tire","wheel_fairing"],s:"R",at:[266,186]},{k:"nose",p:["propeller","spinner","cowling_baffling","oil_filler_dipstick","nose_wheel_tire","induction_air_filter"],at:[150,40],via:[[248,82]]},
 {k:"lwing",p:["pitot_static","fuel_vent_line","wingtip","wing_strut","fuel_filler_cap"],s:"L",at:[66,116]},{k:"lte",p:["aileron","wing_flaps","main_wheel_tire"],s:"L",at:[104,206],via:[[4,160]]}];
var ATAC=[["57","الأجنحة","Wings"],["53","جسم الطائرة","Fuselage"],["55","مثبّتات الذيل","Stabilizers"],["52","الأبواب","Doors"],["27","أدوات التحكم بالطيران","Flight controls"],["32","جهاز الهبوط","Landing gear"],
 ["28","الوقود","Fuel"],["61","المراوح","Propellers"],["72","المحرك","Engine"],["74","الإشعال","Ignition"],["79","الزيت","Oil"],["24","الطاقة الكهربائية","Electrical power"],["34","الملاحة","Navigation"]];
var ATACOL={"5":"struct","2":"ctrl","3":"gear","7":"power","6":"power","8":"power"};
(function(){ var o={}, k, i; for(k in CAP) if(own(CAP,k)) o[CAP[k][0]]=CAP[k][1]; for(k in LBL) if(own(LBL,k)) o[LBL[k][0]]=LBL[k][1]; for(k in WHY) if(own(WHY,k)) o[WHY[k][0]]=WHY[k][1]; for(k in CHIPL) if(own(CHIPL,k)) o[CHIPL[k][0]]=CHIPL[k][1];
  for(i=0;i<ATAC.length;i++) o[ATAC[i][1]]=ATAC[i][2];
  K.en(o); K.en({"المحطة":"Stop","المحطة التالية":"Next stop","أظهر الداخل":"Show inside","المنظر العلوي":"Top view","القطعة":"Part","فصل ATA":"ATA chapter","المجموعة":"Group",
    "موضعها":"Where it is","خارجية: تُرى في الدورة":"Outside: seen on the walk-around","داخلية: خلف غطاء أو لوح":"Inside: behind a cowl or panel","تمّ":"Done","الفصل":"Chapter",
    "عدد القطع الملوّنة":"Parts coloured","لماذا هنا؟":"Why here?","القيمة المعتمدة":"Approved value","زاوية الراصد":"Observer angle","الأضواء المرئية":"Lights seen","المعنى":"What it means",
    "أضواء الموقع":"Position lights","الوميض والمنارة":"Strobes and beacon","ضوء الهبوط والتدرج":"Landing and taxi light","دُر 45°":"Walk 45°","أحمر":"Red","أخضر":"Green","أبيض":"White",
    "قادمة نحوك":"Coming towards you","تتحرك نحو يسارك":"Moving to your left","تتحرك نحو يمينك":"Moving to your right","تبتعد عنك":"Moving away from you","لا ضوء موقع":"No position light",
    "الراصد":"Observer","ما يراه الراصد":"What the observer sees","الأمام":"Ahead","منارة":"Beacon","وميض":"Strobe","هبوط وتدرج":"Landing/taxi","المنطقة 1":"Area 1","المنطقة 2":"Area 2",
    "مكان العين":"Where to look","جولة":"Tour","الجهة":"Side","اليسرى":"Left","اليمنى":"Right","الوسط":"Centre","الاسم":"Name","القطع":"Parts"}); })();

LAB.airframe_map=function(P){
  P=P||{};
  var mode=P.mode||"seq", lights=mode==="lights", view0=P.view||((mode==="walk"||lights)?"plan":"side");
  /* stops: {ids:[..], s:"L"|"R"|"", lab:[ar,en], fk, why, at:[x,y] (plan stand point), via} */
  var S=[];
  function mk(o){ if(typeof o==="string") o={p:o}; var ids=Array.isArray(o.p)?o.p.slice():[o.p], lab=o.k&&LBL[o.k]?LBL[o.k]:PN[ids[0]]||[ids[0],ids[0]];
    return {ids:ids,s:o.s||"",lab:lab,fk:o.fk||"",sh:o.k&&CHIPL[o.k]?CHIPL[o.k][0]:"",why:o.why&&WHY[o.why]?WHY[o.why]:null,at:o.at||null,via:o.via||null,ch:o.ch||""}; }
  if(mode==="walk") WALK.forEach(function(w){ S.push(mk(w)); });
  else if(mode==="ata") (P.chapters||ATAC.map(function(a){ return a[0]; })).forEach(function(ch){ var a=null; ATAC.forEach(function(x){ if(x[0]===ch) a=x; }); if(!a) return;
    var ids=Object.keys(PN).filter(function(id){ var t=K.ata(id); return t.slice(0,2)===ch||t.split("/").some(function(z){ return z.slice(0,2)===ch; }); });
    S.push({ids:ids,s:"",lab:[a[1],a[2]],fk:"",why:null,at:null,via:null,ch:ch}); });
  else if(!lights) (P.stops||["fuselage"]).forEach(function(o){ S.push(mk(o)); });
  var n=Math.max(1,S.length), useInt=!!P.int||S.some(function(s){ return s.ids.some(function(id){ return K.interior(id); }); });
  var zoomIds=typeof P.zoom==="string"?ZOOM[P.zoom]:Array.isArray(P.zoom)?P.zoom:null;
  var cap=CAP[P.cap]||null;
  var obsIn=null;   /* lights: last observer layout, for the inset */

  function frameFor(view){ if(lights){ var c=vgeo("plan"); if(!c) return null; var R=250; return [200-R*1.02,c.bb[1]+146-R,200+R*1.02,c.bb[1]+146+R]; }
    if(zoomIds) return K.frameOf(view,zoomIds,null,0.14); var c2=vgeo(view); if(!c2) return null; var b=c2.bb, px=(b[2]-b[0])*0.05, py=(b[3]-b[1])*(view==="plan"?0.08:0.06);
    return [b[0]-px,b[1]-py,b[2]+px,(view==="side"&&c2.gy!=null?Math.max(b[3],c2.gy):b[3])+py]; }
  function stopBox(view,s){ var c=vgeo(view); if(!c) return [180,80,220,120]; var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9, hit=false;
    s.ids.forEach(function(id){ var e=c.P[id]; if(!e) return; e.polys.forEach(function(p){ if(s.s&&p.side!=="C"&&p.side!==s.s) return; hit=true;
      x0=Math.min(x0,p.bb[0]); y0=Math.min(y0,p.bb[1]); x1=Math.max(x1,p.bb[2]); y1=Math.max(y1,p.bb[3]); }); });
    return hit?[x0,y0,x1,y1]:null; }
  function stopCentre(view,s){ var b=stopBox(view,s)||(vgeo(view)||{bb:[180,80,220,120]}).bb; return [(b[0]+b[2])/2,(b[1]+b[3])/2]; }
  /* where the walker stands for stop i, in view units of `view`: side view = just aft of the part (or ahead of it at the tail), on the ground */
  function standAt(view,i){ var s=S[i]||S[0], c=vgeo(view); if(!c) return [200,100]; var q=stopCentre(view,s);
    if(view==="side"){ var b=c.bb, sb=stopBox(view,s)||b, x=Math.min(sb[2]+20,q[0]+46); if(x>b[2]-6) x=Math.max(sb[0]-12,b[0]+8); return [x,c.gy==null?b[3]:c.gy]; }
    if(s.at) return s.at.slice();
    var cx=(c.bb[0]+c.bb[2])/2, dx=q[0]-cx;
    if(Math.abs(dx)>34) return [q[0],q[1]+32];          /* under the wing, behind the part */
    if(q[1]<c.bb[1]+50) return [cx-44,q[1]+4];           /* the nose: stand to the side, never in front of the propeller */
    if(q[1]>c.bb[3]-50) return [q[0],c.bb[3]+14];        /* the tail */
    return [dx>3?cx+36:cx-36,q[1]]; }

  var ctl=[], tog=[], act=null;
  if(lights){
    ctl.push({k:"b",ar:"زاوية الراصد",min:0,max:355,step:5,v:P.start==null?40:P.start,f:function(v){ return K.nf(v,0)+"°"; }});
    tog.push({k:"nav",ar:"أضواء الموقع",v:true},{k:"acl",ar:"الوميض والمنارة",v:true},{k:"land",ar:"ضوء الهبوط والتدرج",v:false});
    act={ar:"دُر 45°",fn:function(st){ st.b=(st.b+45)%360; }};
  } else {
    ctl.push({k:"i",ar:"المحطة",min:0,max:n-1,step:1,v:K.cl(P.start||0,0,n-1),f:function(v){ var s=S[v|0]; return (v+1)+" / "+n+(s?" · "+s.lab[0]:""); }});
    if(view0==="side"&&!zoomIds) tog.push({k:"pv",ar:"المنظر العلوي",v:false});
    if(!useInt&&mode!=="ata") tog.push({k:"xi",ar:"أظهر الداخل",v:false});
    act={ar:"المحطة التالية",fn:function(st){ st.i=(st.i+1)%n; }};
  }
  function viewOf(st){ return lights?"plan":(st.pv?(view0==="side"?"plan":"side"):view0); }
  var hasWhy=S.some(function(s){ return !!s.why||(mode!=="ata"&&s.ids.length>1); }), keepIds=[];
  S.forEach(function(s){ s.ids.forEach(function(id){ if(keepIds.indexOf(id)<0) keepIds.push(id); }); });
  function ataCol(ch,C){ return ch==="28"?C.fuel:ch==="79"?C.hyd:(ch==="24"||ch==="34"||ch==="74")?C.sys:C[ATACOL[ch.charAt(0)]]||C.sys; }
  function grid(g,T,box,C,both){ g.save(); g.strokeStyle=K.alpha(C.line,0.6); g.lineWidth=1; var gs=Math.max(14,T.s*20), u;
    for(u=box.x+((T.ox-box.x)%gs+gs)%gs;u<box.x+box.w;u+=gs){ g.beginPath(); g.moveTo(u,box.y); g.lineTo(u,box.y+box.h); g.stroke(); }
    if(both) for(u=box.y+((T.oy-box.y)%gs+gs)%gs;u<box.y+box.h;u+=gs){ g.beginPath(); g.moveTo(box.x,u); g.lineTo(box.x+box.w,u); g.stroke(); }
    g.restore(); }

  return {
    ctl:ctl, tog:tog, act:act, eq:[],
    init:function(st){ st.wv=""; st.wx=0; st.wy=0; st.ph=0; st.dw=0; st.walk=0; st.path=[]; st.pk=0; st.seen=[]; for(var k=0;k<n;k++) st.seen.push(false);
      st.bd=st.b||0; st.fl=0; st.tgt=-1; },
    calc:function(st){ if(!lights) st.i=K.cl(Math.round(st.i),0,n-1); },
    step:function(st,dt){
      st.fl+=dt;
      if(lights){ var d=((st.b-st.bd+540)%360)-180; st.bd=(st.bd+K.cl(d,-80*dt,80*dt)+360)%360; st.walk=Math.abs(d)>0.5?st.walk+dt*7:st.walk; return; }
      var v=viewOf(st);
      if(st.wv!==v){ var a=standAt(v,st.i); st.wv=v; st.wx=a[0]; st.wy=a[1]; st.tgt=st.i; st.path=[]; st.dw=0; }
      if(st.tgt!==st.i){                                   /* a new stop: walk there, through the waypoints of the plan walk */
        st.path=[]; if(v==="plan"&&mode==="walk"){ var stp=st.tgt, guard=0; while(stp!==st.i&&guard++<n){ stp=(stp+1)%n; (S[stp].via||[]).forEach(function(q){ st.path.push(q); }); if(stp!==st.i) st.path.push(standAt(v,stp)); } }
        st.path.push(standAt(v,st.i)); st.tgt=st.i; st.dw=0; }
      if(st.path.length){ var q=st.path[0], dx=q[0]-st.wx, dy=q[1]-st.wy, L=Math.hypot(dx,dy), sp=(v==="plan"?95:70)*dt;
        if(L<=sp){ st.wx=q[0]; st.wy=q[1]; st.path.shift(); } else { st.wx+=dx/L*sp; st.wy+=dy/L*sp; } st.walk+=dt*9; }
      else { st.dw+=dt; if(st.dw>2.4) st.seen[st.i]=true; } },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), v=viewOf(st), top=M.pad+(cap?M.fs+8:2), bot=M.pad+16, pulse=0.5+0.5*Math.sin(st.fl*PI2/1.3), T, c, box;
      if(cap) K.tx(g,cap[0],W-M.pad,M.pad+M.fs*0.6,{c:C.muted,s:M.fs,w:600,a:"right",mw:W-2*M.pad});
      if(lights){
        box={x:M.pad,y:top,w:M.ph?W-2*M.pad:W*0.62-M.pad,h:H-top-bot};
        T=K.acFit(v,box,{frame:frameFor(v)}); if(!T){ K.tx(g,"—",W/2,H/2,{c:C.muted}); return; }
        grid(g,T,box,C,true); drawLights(g,W,H,st,C,M,T,box); return; }
      /* bands, top to bottom: caption | label (+ reason) | aircraft | value chips | progress dots */
      var cur=S[st.i]||S[0], labH=M.fs+12+(hasWhy?M.sm+10:0), chips=[], k;
      for(k=0;k<n;k++) if(S[k].fk&&K.ft(S[k].fk)!=null) chips.push(k);
      var chipH=chips.length?M.sm+12:0;
      box={x:M.pad,y:top+labH,w:W-2*M.pad,h:H-top-labH-bot-(chipH?chipH+6:0)};
      T=K.acFit(v,box,{frame:frameFor(v),ay:v==="side"&&!zoomIds?(chipH?1:0.75):0.5});
      if(!T){ K.tx(g,"—",W/2,H/2,{c:C.muted}); return; }
      c=T.g; grid(g,T,box,C,v==="plan");
      g.save(); g.beginPath(); g.rect(box.x,box.y,box.w,H-bot+4-box.y); g.clip();          /* close-ups never spill into the label band */
      if(v==="side"&&c.gy!=null){ var gy=T.Y(c.gy); if(gy<H-bot){ g.fillStyle=K.surf(C,0.05); g.fillRect(box.x,gy,box.w,H-bot+4-gy); g.strokeStyle=K.mix(C.panel,C.ink,0.35); g.lineWidth=1.2; g.beginPath(); g.moveTo(box.x,gy); g.lineTo(box.x+box.w,gy); g.stroke(); } }
      /* the aircraft: the current stop pulses in the accent colour; ATA mode colours every chapter, the current one strongest */
      var hi={}, hs={}, xr=useInt&&cur.ids.some(function(id){ return K.interior(id); })||!!st.xi||(useInt&&!!zoomIds);
      /* a stop with several parts: the torch and the leader move from part to part every 1.6 s (ambient motion; st.i never changes here) */
      var subN=mode!=="ata"&&cur.ids.length>1?cur.ids.length:0, sub=subN?Math.floor(st.fl/1.6)%subN:-1, sb=sub>=0?stopBox(v,{ids:[cur.ids[sub]],s:cur.s}):null;
      if(mode==="ata") S.forEach(function(s,j){ var col=ataCol(s.ch,C); s.ids.forEach(function(id){ if(!hi[id]) hi[id]=K.mix(C.panel,col,0.45); }); });
      cur.ids.forEach(function(id,j){ hi[id]=subN&&sb&&j!==sub?K.mix(C.panel,C.accent,0.5):C.accent; if(cur.s) hs[id]=cur.s; });
      K.ac(g,T,C,{hi:hi,hs:hs,int:xr,keep:st.xi?null:(mode==="ata"?cur.ids:keepIds),ha:mode==="ata"?0.4+0.3*pulse:0.3+0.35*pulse});
      var q=sb?[(sb[0]+sb[2])/2,(sb[1]+sb[3])/2]:stopCentre(v,cur), px=T.X(q[0]), py=T.Y(q[1]);
      /* who is looking: a mechanic walking (side or top), a pulsing ring in close-ups, a lens on corrosion spots */
      if(mode==="hot"){ var lr=Math.max(14,Math.min(W,H)*0.09); g.save(); g.beginPath(); g.arc(px,py,lr,0,PI2); g.fillStyle=K.alpha(C.panel,0.55); g.fill(); g.clip();
        for(k=0;k<26;k++){ var a2=k*2.399, rr=lr*Math.sqrt((k+0.5)/26); g.fillStyle=K.alpha(k%3?C.power:C.fuel,0.35+0.3*pulse); g.beginPath(); g.arc(px+Math.cos(a2)*rr,py+Math.sin(a2)*rr,1.4+(k%4)*0.6,0,PI2); g.fill(); }
        g.restore(); g.strokeStyle=C.power; g.lineWidth=2; g.beginPath(); g.arc(px,py,lr+2*pulse,0,PI2); g.stroke(); }
      else if(mode==="ata"){ for(k=0;k<cur.ids.length&&k<10;k++){ var ab=stopBox(v,{ids:[cur.ids[k]],s:""}); if(ab) K.ping(g,T.X((ab[0]+ab[2])/2),T.Y((ab[1]+ab[3])/2),Math.max(5,T.s*6),st.fl+k*0.37,C.accent); } }
      else if(zoomIds) K.ping(g,px,py,Math.min(Math.max(8,T.s*10),Math.min(W,H)*0.07),st.fl,C.accent);
      else if(mode!=="ata"&&st.wv===v){ var wx=T.X(st.wx), wy=T.Y(st.wy), walking=st.path.length>0, lit=Math.min(1,st.dw*2);
        if(v==="side"){ var hh=Math.min(T.s*72,(wy-box.y)*0.85), hand=K.person(g,wx,wy,hh,C,{ph:walking?st.walk:0,dir:px<wx?-1:1,torch:walking?null:[px,py]});
          if(!walking) K.torch(g,hand[0],hand[1],px+Math.cos(st.fl*1.7)*5,py+Math.sin(st.fl*2.3)*3,Math.max(5,T.s*8),C,lit); }
        else { if(!walking) K.torch(g,wx,wy,px+Math.cos(st.fl*1.7)*5,py+Math.sin(st.fl*2.3)*4,Math.max(5,T.s*9),C,lit);
          K.personTop(g,wx,wy,Math.max(5,T.s*9),Math.atan2(py-wy,px-wx)+Math.PI/2,C,{}); } }
      g.restore();
      /* verified values: a chip row under the ground line, each with a leader to its part */
      if(chipH){ var items=chips.map(function(j){ var qq=stopCentre(v,S[j]); return {t:K.ft(S[j].fk),sh:S[j].sh,x:T.X(qq[0]),ay:T.Y(qq[1]),on:j===st.i}; }), wl=0;
        /* each chip carries its short name when the named row fits at the smallest size (else values only, as a phone needs for six) */
        items.forEach(function(it){ wl+=K.tw(g,it.sh?it.sh+" · "+it.t:it.t,8.5,500,false)+17; });
        if(wl<=W-2*M.pad) items.forEach(function(it){ if(it.sh) it.t=it.sh+" · "+it.t; });
        K.chips(g,items,box.y+box.h+6+chipH/2,C,{s:M.sm,box:[M.pad,W-M.pad]}); }
      /* the label of the current stop (with its value), and the reason, in their own band; a dashed leader down to the part */
      var val=cur.fk?K.ft(cur.fk):null, lab=mode==="ata"?"ATA "+cur.ch+" · "+cur.lab[0]:cur.lab[0]+(val!=null&&cur.lab[0]!==K.pn(cur.ids[0])?" · "+val:"");
      var ly=top+(M.fs+12)/2, done=st.seen[st.i]&&!st.path.length;
      var pl=K.plate(g,lab,K.cl(px,M.pad+40,W-M.pad-40),ly,C,{s:M.fs,w:600,line:done?C.hyd:C.accent,box:[M.pad+(done?14:0),W-M.pad],mw:W-2*M.pad-16}), lb=pl;
      if(done) K.tick(g,pl.x-9,ly,6,C);
      var y2=ly+(M.fs+12)/2+(M.sm+10)/2;
      if(cur.why) lb=K.plate(g,cur.why[0],pl.x+pl.w/2,y2,C,{s:M.sm,c:C.power,line:C.power,box:[M.pad,W-M.pad]});
      else if(sb&&!st.path.length) lb=K.plate(g,K.pn(cur.ids[sub]),K.cl(px,M.pad+30,W-M.pad-30),y2,C,{s:M.sm,c:C.ink,line:K.alpha(C.accent,0.6),box:[M.pad,W-M.pad]});
      if(mode==="ata"){ g.save(); g.strokeStyle=K.alpha(C.accent,0.45); g.lineWidth=1; g.setLineDash([2,4]); g.beginPath();
        for(k=0;k<cur.ids.length&&k<10;k++){ var ac=stopBox(v,{ids:[cur.ids[k]],s:""}); if(ac){ g.moveTo(K.cl(T.X((ac[0]+ac[2])/2),lb.x+6,lb.x+lb.w-6),lb.y+lb.h); g.lineTo(T.X((ac[0]+ac[2])/2),T.Y((ac[1]+ac[3])/2)); } }
        g.stroke(); g.restore(); }
      else { g.save(); g.strokeStyle=K.alpha(C.accent,0.8); g.lineWidth=1.2; g.setLineDash([3,3]); g.beginPath(); g.moveTo(K.cl(px,lb.x+6,lb.x+lb.w-6),lb.y+lb.h); g.lineTo(px,py); g.stroke(); g.restore(); }
      K.dots(g,n,st.i,W/2,H-M.pad-5,C,{seen:st.seen,gap:Math.min(13,(W*0.6)/Math.max(1,n))});
    },
    ro:function(st){
      if(lights){ var vis=litSet(st.b); var nm=[]; if(vis.r) nm.push("أحمر"); if(vis.g) nm.push("أخضر"); if(vis.w) nm.push("أبيض");
        return [["زاوية الراصد",K.nf(st.b,0)+"°"],["الأضواء المرئية",st.nav?(nm.join(" + ")||"—"):"لا ضوء موقع"],["المعنى",st.nav?meaning(vis):"—"]]; }
      var s=S[st.i]||S[0], id=s.ids[0], r=[["المحطة",(st.i+1)+" / "+n]];
      if(mode==="ata"){ r.push(["الفصل","ATA "+s.ch],["الاسم",s.lab[0]],["عدد القطع الملوّنة",String(s.ids.filter(function(x){ return !!(vgeo("side")||{P:{}}).P[x]; }).length)]); return r; }
      r.push(["القطعة",s.lab[0]]);
      if(s.ids.length>1) r.push(["القطع",s.ids.map(function(x){ return K.pn(x); }).join("، ")]);
      if(s.ids.length===1){ r.push(["فصل ATA","ATA "+K.ata(id)],["المجموعة",K.gn(K.grp(id))],["موضعها",K.interior(id)?"داخلية: خلف غطاء أو لوح":"خارجية: تُرى في الدورة"]); }
      if(s.s) r.push(["الجهة",s.s==="L"?"اليسرى":"اليمنى"]);
      if(s.why) r.push(["لماذا هنا؟",s.why[0]]);
      if(s.fk){ var t=K.ft(s.fk); if(t!=null) r.push([LBLof(s),t]); }
      return r; }
  };

  function LBLof(s){ return s.lab[0]===K.pn(s.ids[0])?"القيمة المعتمدة":s.lab[0]; }
  /* ---- lights: position-light sectors (red left, green right, white aft), strobes, beacon, landing/taxi light in the left wing's leading edge ---- */
  function litSet(b){ b=((b%360)+360)%360; return {r:b>=250||b<=5,g:b<=110||b>=355,w:b>=110&&b<=250}; }
  function meaning(v){ return v.r&&v.g?"قادمة نحوك":v.w&&!v.r&&!v.g?"تبتعد عنك":v.r?"تتحرك نحو يسارك":v.g?"تتحرك نحو يمينك":"—"; }
  function drawLights(g,W,H,st,C,M,T,box){
    var c=T.g, wt=c.P.wingtip, lp=polyOf(wt,"L"), rp=polyOf(wt,"R"), rd=c.P.rudder, vs=c.P.vertical_stabilizer;
    var LW=[T.X(lp.bb[0]),T.Y((lp.bb[1]+lp.bb[3])/2)], RW=[T.X(rp.bb[2]),T.Y((rp.bb[1]+rp.bb[3])/2)], TL=[T.X((rd.bb[0]+rd.bb[2])/2),T.Y(rd.bb[3])];
    var BC=[T.X((vs.bb[0]+vs.bb[2])/2),T.Y((vs.bb[1]+vs.bb[3])/2)], CEN=[T.X(200),T.Y(c.bb[1]+146)], R=T.s*235, red="#E5484D", grn="#30A46C", wht="#F4F4F5";
    var blink=(st.fl%1.4), strobe=st.acl&&(blink<0.07||(blink>0.16&&blink<0.22)), beacon=st.acl?0.5+0.5*Math.cos(st.fl*PI2/1.1):0;
    function wedge(p,a0,a1,col,al){ g.save(); g.fillStyle=K.alpha(col,al); g.beginPath(); g.moveTo(p[0],p[1]); g.arc(p[0],p[1],R*0.7,(a0-90)*DEG,(a1-90)*DEG); g.closePath(); g.fill(); g.restore(); }
    if(st.nav){ wedge(LW,-110,0,red,0.13); wedge(RW,0,110,grn,0.13); wedge(TL,110,250,K.mix(C.ink,C.panel,0.2),0.1); }
    if(st.land){ var LL=[T.X(150),T.Y(132)]; g.save(); g.fillStyle=K.alpha("#FFE7A3",0.22); g.beginPath(); g.moveTo(LL[0],LL[1]); g.lineTo(LL[0]-R*0.16,LL[1]-R*0.9); g.lineTo(LL[0]+R*0.16,LL[1]-R*0.9); g.closePath(); g.fill(); g.restore(); }
    g.strokeStyle=K.alpha(C.muted,0.55); g.setLineDash([2,5]); g.lineWidth=1; g.beginPath(); g.arc(CEN[0],CEN[1],R,0,PI2); g.stroke(); g.setLineDash([]);
    K.ac(g,T,C,{});
    K.arrow(g,CEN[0],T.Y(c.bb[1])-4,CEN[0],T.Y(c.bb[1])-Math.max(14,T.s*34),K.mix(C.panel,C.ink,0.5),1.4,6);
    function lamp(p,col,on,r){ if(on){ g.save(); g.fillStyle=K.alpha(col,0.3); g.beginPath(); g.arc(p[0],p[1],r*2.4,0,PI2); g.fill(); g.restore(); }
      g.beginPath(); g.arc(p[0],p[1],r,0,PI2); g.fillStyle=on?col:K.surf(C,0.2); g.fill(); g.lineWidth=1; g.strokeStyle=K.mix(C.panel,C.ink,0.6); g.stroke(); }
    var lr=Math.max(2.6,T.s*5);
    lamp(LW,red,st.nav,lr); lamp(RW,grn,st.nav,lr); lamp(TL,wht,st.nav,lr);
    if(strobe){ lamp([LW[0]-lr*0.4,LW[1]+lr*1.6],wht,true,lr*0.9); lamp([RW[0]+lr*0.4,RW[1]+lr*1.6],wht,true,lr*0.9); }
    lamp(BC,red,beacon>0.6,lr*0.9);
    /* observer on the circle */
    var b=st.bd*DEG, ox=CEN[0]+Math.sin(b)*R, oy=CEN[1]-Math.cos(b)*R, vis=litSet(st.bd);
    [[LW,red,vis.r],[RW,grn,vis.g],[TL,wht,vis.w]].forEach(function(q){ if(!st.nav||!q[2]) return; g.strokeStyle=K.alpha(q[1],0.75); g.lineWidth=1.3; g.beginPath(); g.moveTo(q[0][0],q[0][1]); g.lineTo(ox,oy); g.stroke(); });
    K.personTop(g,ox,oy,Math.max(4.5,T.s*9),Math.atan2(CEN[1]-oy,CEN[0]-ox)+Math.PI/2,C,{vest:C.ctrl});
    K.tx(g,"الراصد",ox,oy+(oy<CEN[1]?-1:1)*Math.max(11,T.s*18),{c:C.ctrl,s:M.sm,w:600});
    /* inset: the lights as the observer sees them (left-right from the observer's eye) */
    var iw=M.ph?Math.min(130,W*0.36):Math.min(220,W*0.3), ih=M.ph?40:64, ix=M.ph?M.pad:W-M.pad-iw, iy=M.ph?H-M.pad-ih:box.y+box.h*0.5-ih/2;
    g.save(); g.fillStyle=K.surf(C,0.06); K.rr(g,ix,iy,iw,ih,8); g.fill(); g.strokeStyle=C.line; g.lineWidth=1; g.stroke(); g.restore();
    K.tx(g,"ما يراه الراصد",ix+iw/2,iy+M.sm*0.9,{c:C.muted,s:M.sm,mw:iw-8});
    var dx=CEN[0]-ox, dy=CEN[1]-oy, dl=Math.hypot(dx,dy)||1, rx=-dy/dl, ry=dx/dl, k3=iw*0.42/(T.s*190);
    [[LW,red,vis.r&&st.nav],[RW,grn,vis.g&&st.nav],[TL,wht,vis.w&&st.nav]].forEach(function(q){ var u=(q[0][0]-CEN[0])*rx+(q[0][1]-CEN[1])*ry;
      if(q[2]) lamp([ix+iw/2+u*k3,iy+ih*0.64],q[1],true,M.ph?3.5:5); });
    if(strobe){ [LW,RW].forEach(function(p){ var u=(p[0]-CEN[0])*rx+(p[1]-CEN[1])*ry; lamp([ix+iw/2+u*k3,iy+ih*0.64+(M.ph?7:10)],wht,true,M.ph?2.5:3.5); }); }
    var mtxt=st.nav?meaning(vis):"لا ضوء موقع";
    if(!M.ph) K.plate(g,mtxt,ix+iw/2,iy+ih+16,C,{s:M.fs,w:600,line:C.accent,box:[ix-20,W-M.pad]});
  }
};
})();
