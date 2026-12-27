/* ---------- 172 lesson labs, engine and systems — 14 labs for 61 lessons ----------
   engine4, cyl_inspect, mag_runup, induction, oil_system, heat_fire, prop_vib, fuel_system, injection, electrical, instruments, pfd,
   avionics_net, radio. Contract: docs/C172-LABS.md; kit: window.C7LK (186k1-x_c172_labs.js, loads first).
   Aircraft numbers come only from verified facts (K.fact/num/rng/ft); when a fact is missing the item is drawn without a number.
   Everything else is relative, generic or computed from the student's own sliders with the formula shown in eq.
   No lesson body text here: short labels only. ES2018, no DOM, no timers: the lessons framework drives step/draw. ---------- */
(function(){
"use strict";
var WIN=window, K=WIN.C7LK, LAB=WIN.C7LAB, PI=Math.PI, PI2=Math.PI*2, DEG=Math.PI/180;
if(!K||!LAB) return;
var Z={};                                   /* every Arabic string of this file with its English pair (registered at load) */
function a(ar,en){ Z[ar]=en; var o={}; o[ar]=en; K.en(o); return ar; }   /* also when a factory runs (its formulas): the books merge C7LAB_EN after the stubs */
function cl(v,x,y){ return v<x?x:v>y?y:v; }
function ez(c,t,dt,k){ return c+(t-c)*Math.min(1,dt*(k||6)); }
function nf(v,d){ return K.nf(v,d||0); }
function sm(e0,e1,x){ var u=cl((x-e0)/(e1-e0),0,1); return u*u*(3-2*u); }
function md(v,m){ return ((v%m)+m)%m; }
function ft(k,d){ return K.ft(k,d); }

var G={rel:a("نسبي","Relative"),ex:a("مثال","Example"),on:a("تشغيل","On"),off:a("إطفاء","Off"),open:a("مفتوح","Open"),shut:a("مغلق","Closed"),
 next:a("الخطوة التالية","Next step"),step:a("الخطوة","Step"),poh:a("القيم من POH طائرتك","Values from your aircraft's POH"),none:a("لا شيء","None"),
 low:a("منخفض","Low"),high:a("مرتفع","High"),ok:a("طبيعي","Normal"),fwd:a("نحو المقدمة","Towards the nose"),gen:a("مخطط عام","Generic diagram"),
 warn:a("تحذير","Warning"),done:a("تمّ","Done"),state:a("الحالة","State"),meaning:a("المعنى","Meaning"),act:a("ماذا تفعل","What to do")};

/* ---- bands: caption (muted, top right) then the focus plate; returns {y0: where the drawing starts, fy: focus line} ---- */
function head(g,W,C,M,cap,foc,o){ o=o||{}; var y=M.pad;
  if(cap){ K.tx(g,cap,W-M.pad,y+M.fs*0.6,{c:C.muted,s:M.fs,w:600,a:"right",mw:W-2*M.pad}); y+=M.fs+8; }
  var fy=y+(M.fs+12)/2;
  if(foc){ K.plate(g,foc,o.fx==null?W/2:o.fx,fy,C,{s:M.fs,w:600,line:o.line||C.accent,c:o.c||C.ink,box:[M.pad,W-M.pad],mw:W-2*M.pad-8}); y+=M.fs+16; }
  return {y0:y,fy:fy}; }
/* a component box (tinted with col; on = the focus), optional centred label t */
function box(g,x,y,w,h,C,col,o){ o=o||{}; g.save(); K.rr(g,x,y,w,h,o.r==null?Math.min(7,h*0.3):o.r);
  g.fillStyle=o.fill||K.mix(C.panel,col,o.on?0.3:0.15); g.fill(); g.lineWidth=o.lw||(o.on?2:1.2);
  g.strokeStyle=o.line||(o.on?C.accent:K.mix(C.panel,col,0.75)); if(o.dash) g.setLineDash(o.dash); g.stroke(); g.restore();
  if(o.t) K.tx(g,o.t,x+w/2,y+h/2+0.5,{s:o.s||10,c:o.tc||C.ink,w:o.w||500,mw:w-6}); }
function lead(g,x1,y1,x2,y2,col){ g.save(); g.strokeStyle=col; g.lineWidth=1; g.setLineDash([2,3]); g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); g.restore(); }
function line(g,pts,col,w,dash){ if(!pts||pts.length<2) return; g.save(); g.strokeStyle=col; g.lineWidth=w||1.5; g.lineCap="round"; g.lineJoin="round"; if(dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(pts[0][0],pts[0][1]); for(var i=1;i<pts.length;i++) g.lineTo(pts[i][0],pts[i][1]); g.stroke(); g.restore(); }
function dot(g,x,y,r,col,al){ g.save(); if(al!=null) g.globalAlpha=al; g.fillStyle=col; g.beginPath(); g.arc(x,y,r,0,PI2); g.fill(); g.restore(); }
function ring(g,x,y,r,col,w){ g.save(); g.strokeStyle=col; g.lineWidth=w||1.4; g.beginPath(); g.arc(x,y,r,0,PI2); g.stroke(); g.restore(); }
/* a bar meter: f 0..1, o.v vertical (fills upwards) */
function bar(g,x,y,w,h,f,col,C,o){ o=o||{}; f=cl(f,0,1); var r=Math.min(4,h/2,w/2); g.save(); g.fillStyle=K.surf(C,0.08); K.rr(g,x,y,w,h,r); g.fill();
  if(f>0.003){ g.fillStyle=col; if(o.v) K.rr(g,x,y+h*(1-f),w,h*f,r); else K.rr(g,x,y,w*f,h,r); g.fill(); }
  g.strokeStyle=K.mix(C.panel,C.ink,0.3); g.lineWidth=1; K.rr(g,x,y,w,h,r); g.stroke(); g.restore(); }
/* polyline lengths and a point at fraction u along it */
function plen(p){ var L=[0]; for(var i=1;i<p.length;i++) L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])); return L; }
var PT=[0,0];
function pat(p,L,u){ var d=cl(u,0,1)*L[L.length-1], i=1; while(i<L.length-1&&L[i]<d) i++; var s=(L[i]-L[i-1])||1, f=(d-L[i-1])/s;
  PT[0]=p[i-1][0]+(p[i][0]-p[i-1][0])*f; PT[1]=p[i-1][1]+(p[i][1]-p[i-1][1])*f; return PT; }
/* n tokens travelling along a polyline (current, fuel pulses, data packets) */
function tokens(g,p,t,n,r,col,v){ if(!p||p.length<2) return; var L=plen(p), tot=L[L.length-1]; if(!(tot>1)) return; g.save(); g.fillStyle=col;
  for(var k=0;k<n;k++){ var u=md(t*(v||40)/tot+k/n,1), q=pat(p,L,u); g.beginPath(); g.arc(q[0],q[1],r,0,PI2); g.fill(); } g.restore(); }
/* a spark: short rays around (x,y) */
function spark(g,x,y,r,C,al){ if(al<=0.02) return; g.save(); g.globalAlpha=cl(al,0,1); g.strokeStyle=C.accent; g.lineWidth=1.6; g.lineCap="round";
  for(var k=0;k<8;k++){ var an=k*PI/4+0.3, r0=r*(k%2?0.35:0.25), r1=r*(k%2?0.8:1.15); g.beginPath(); g.moveTo(x+Math.cos(an)*r0,y+Math.sin(an)*r0); g.lineTo(x+Math.cos(an)*r1,y+Math.sin(an)*r1); g.stroke(); }
  g.fillStyle=K.alpha(C.accent,0.35); g.beginPath(); g.arc(x,y,r*0.55,0,PI2); g.fill(); g.restore(); }
/* a flickering flame, base (x,y), height h */
function flame(g,x,y,h,t,C,al){ if(h<1) return; g.save(); g.globalAlpha=al==null?1:al;
  var cols=[C.power,C.fuel,C.accent], k, f;
  for(k=0;k<3;k++){ f=1-k*0.28; var hh=h*f*(0.9+0.1*Math.sin(t*11+k*2)), ww=h*0.36*f, sw=Math.sin(t*7+k)*ww*0.25;
    g.fillStyle=K.alpha(cols[k],0.85); g.beginPath(); g.moveTo(x-ww,y); g.quadraticCurveTo(x-ww*0.9,y-hh*0.55,x+sw,y-hh); g.quadraticCurveTo(x+ww*0.9,y-hh*0.55,x+ww,y); g.closePath(); g.fill(); }
  g.restore(); }
/* a checklist: items [ar], i current; rows right-aligned (RTL), done rows ticked; shows a window of o.max rows around the current one */
function steps(g,items,i,x0,x1,y0,rh,C,M,o){ o=o||{}; var n=items.length, mx=Math.min(n,o.max||n), s=n>mx?cl(i-Math.floor(mx/2),0,n-mx):0, sz=o.s||M.sm;
  for(var k=s;k<s+mx;k++){ var y=y0+(k-s)*rh+rh/2, cur=k===i, done=k<i;
    if(cur){ g.save(); g.fillStyle=K.alpha(C.accent,0.13); K.rr(g,x0,y-rh/2+1,x1-x0,rh-2,5); g.fill(); g.strokeStyle=C.accent; g.lineWidth=1.3; g.stroke(); g.restore(); }
    if(done) K.tick(g,x1-9,y,Math.min(6,rh*0.3),C);
    else { ring(g,x1-9,y,Math.min(6,rh*0.3),cur?C.accent:K.mix(C.panel,C.ink,0.35),1.2); K.tx(g,String(k+1),x1-9,y+0.5,{s:8.5,c:cur?C.accent:C.muted,m:true}); }
    K.tx(g,items[k],x1-20,y,{a:"right",s:sz,c:cur?C.ink:done?C.muted:K.mix(C.muted,C.panel,0.15),w:cur?600:400,mw:x1-x0-26}); }
  if(s>0) K.tx(g,"⋮",x1-9,y0-2,{s:9,c:C.muted}); }
/* a plain rounded panel */
function panel(g,x,y,w,h,C,t){ g.save(); g.fillStyle=K.surf(C,t==null?0.04:t); K.rr(g,x,y,w,h,8); g.fill(); g.strokeStyle=C.line; g.lineWidth=1; g.stroke(); g.restore(); }
/* a little ear (where the air is heard) with sound arcs */
function ear(g,x,y,r,t,C,col){ g.save(); g.strokeStyle=col; g.lineWidth=1.5; g.beginPath(); g.arc(x,y,r*0.55,PI*0.6,PI*2.1); g.stroke();
  for(var k=0;k<3;k++){ var f=md(t*1.4+k/3,1); g.globalAlpha=1-f; g.beginPath(); g.arc(x,y,r*(0.9+f*1.2),-0.6,0.6); g.stroke(); } g.restore(); }
/* an on/off toggle switch, as drawn on a panel (on = lever up) */
function sw(g,x,y,s,on,C,lab,o){ o=o||{}; g.save(); g.fillStyle=K.surf(C,0.14); K.rr(g,x-s*0.4,y-s*0.7,s*0.8,s*1.4,s*0.2); g.fill(); g.strokeStyle=o.hi?C.accent:K.mix(C.panel,C.ink,0.4); g.lineWidth=o.hi?2:1.1; g.stroke();
  g.fillStyle=on?(o.col||C.hyd):K.mix(C.panel,C.ink,0.45); K.rr(g,x-s*0.3,on?y-s*0.62:y+s*0.02,s*0.6,s*0.6,s*0.14); g.fill(); g.restore();
  if(lab) K.tx(g,lab,x,y+s*0.7+(o.ls||7),{s:o.s||9,c:o.hi?C.accent:C.muted,w:o.hi?600:400,mw:o.mw||s*3}); }
/* a red X over a box (lost data) */
function redX(g,x,y,w,h,C){ g.save(); g.strokeStyle=C.power; g.lineWidth=2; g.beginPath(); g.moveTo(x+3,y+3); g.lineTo(x+w-3,y+h-3); g.moveTo(x+w-3,y+3); g.lineTo(x+3,y+h-3); g.stroke(); g.restore(); }

/* =====================================================================================================================
   1. engine4 — the flat-four. P={view:"cycle"|"crank"|"valves"}. One crank angle drives everything (0 = top dead centre at the start
   of intake for the shaded cylinder). Valve timing is a generic textbook shape (no degrees printed). No firing order, compression
   ratio or timing values are shown (not verified).
   ===================================================================================================================== */
var E4={c1:a("الأشواط الأربعة في المحرك المتقابل","The four strokes in the opposed engine"),c2:a("المرفق يدير الكامات بنصف سرعته","The crank turns the cam at half its speed"),
 c3:a("أسطوانة واحدة مكبّرة","One cylinder enlarged"),S:[a("سحب","Intake"),a("ضغط","Compression"),a("قدرة","Power"),a("عادم","Exhaust")],
 foc:a("الأسطوانة المظلّلة","Shaded cylinder"),run:a("المحرك يدور","Engine turning"),stop:a("متوقف","Stopped"),spd:a("سرعة العرض (مُبطّأة)","Display speed (slowed down)"),
 names:a("أسماء الأجزاء","Part names"),wear:a("حلقات بالية","Worn rings"),one:a("شوط واحد","One stroke"),crank:a("المرفق","Crank"),cam:a("الكامة","Cam"),
 lifter:a("الرافعة","Lifter"),rod:a("قضيب الدفع","Pushrod"),rock:a("الذراع المتأرجح","Rocker arm"),iv:a("صمام السحب","Intake valve"),xv:a("صمام العادم","Exhaust valve"),
 ovl:a("تراكب الصمامين","Valve overlap"),cw:a("الثقل الموازن","Counterweight"),head:a("رأس الأسطوانة","Cylinder head"),plug2:a("شمعتا الإشعال","Two spark plugs"),
 plugs:a("شمعات الإشعال","Spark plugs"),cr:a("حلقتا الانضغاط","Compression rings"),oil:a("حلقة التحكم بالزيت","Oil control ring"),pis:a("المكبس","Piston"),
 blow:a("تسرب الغاز من الحلقات","Gas leaking past the rings"),every:a("شوط قدرة كل نصف دورة","A power stroke every half turn"),ratio:a("نسبة 2 : 1","2 : 1 ratio"),
 lift:a("رفع الصمام","Valve lift"),r1:a("شوط الأسطوانة المظلّلة","Stroke of the shaded cylinder"),r2:a("زاوية المرفق","Crank angle"),
 r3:a("زاوية الكامة = المرفق ÷ 2","Cam angle = crank ÷ 2"),r4:a("الأسطوانات · السعة","Cylinders · displacement"),r5:a("القدرة المقنّنة","Rated power"),
 r6:a("أشواط القدرة لكل دورة مرفق","Power strokes per crank turn"),cyl:a("الأسطوانة","Cylinder"),crk:a("عمود المرفق","Crankshaft")};
var GEARP={};
function gearPath(R,n){ var k=Math.round(R*2)+"_"+n; if(GEARP[k]) return GEARP[k]; var p=new Path2D(), ro=R, ri=R*0.84, i, a0;
  for(i=0;i<n;i++){ a0=i*PI2/n; var d=PI2/n;
    var pts=[[ri,a0-d*0.5],[ri,a0-d*0.28],[ro,a0-d*0.16],[ro,a0+d*0.16],[ri,a0+d*0.28]];
    pts.forEach(function(q,j){ var x=Math.cos(q[1])*q[0], y=Math.sin(q[1])*q[0]; if(i===0&&j===0) p.moveTo(x,y); else p.lineTo(x,y); }); }
  p.closePath(); GEARP[k]=p; return p; }

LAB.engine4=function(P){
  P=P||{}; var view=P.view==="crank"||P.view==="valves"?P.view:"cycle";
  var OFF=[0,360,180,540];   /* front pair (opposite each other) together, the rear pair half a turn later */
  var ncyl=K.num("engine.cylinders"), plugs=2;   /* dual ignition drawn schematically, no number shown */
  function sOf(ph){ return Math.floor(md(ph,720)/180); }
  function lift(ph,o,len){ var d=md(ph-o,720); return d>len?0:Math.sin(d/len*PI); }
  function liI(ph){ return lift(ph,705,230); }          /* intake: opens just before TDC, closes after BDC */
  function liE(ph){ return lift(ph,500,235); }          /* exhaust: opens before BDC, closes just after TDC */
  function pist(th){ var s=Math.sin(th*DEG), c=Math.cos(th*DEG), L=3.4; return ((1-c)+L-Math.sqrt(L*L-s*s))/2; }  /* 0 at TDC, 1 at BDC */
  function sCol(C,k){ return k===0?K.mix(C.panel,C.fuel,0.38):k===1?K.mix(C.panel,C.fuel,0.78):k===2?C.power:K.mix(C.panel,C.struct,0.62); }
  function chamberCol(C,ph){ var k=sOf(ph); if(k===2){ var f=md(ph,180)/180; return K.mix(C.power,K.mix(C.panel,C.struct,0.62),f*0.85); } return sCol(C,k); }

  /* ---- cycle: top view, crank across the middle, one bank above, the other below ---- */
  function dCycle(g,W,H,st,C,M){
    var hd=head(g,W,C,M,E4.c1,E4.foc+": "+E4.S[sOf(st.ang)]);
    var tlH=M.ph?24:32, y0=hd.y0+2, y1=H-M.pad-tlH-(M.ph?8:24), cy=(y0+y1)/2, hh=(y1-y0)/2, x0=M.pad, x1=W-M.pad, wd=x1-x0;
    var ch=hh*0.24, cL=hh-ch, cw=cl(wd*0.1,20,54), stg=cw*0.85, xa=x0+wd*0.1, xb=x0+wd*(M.ph?0.88:0.78), xs=[xa+wd*0.16,xa+wd*0.44];
    var ink=K.mix(C.panel,C.ink,0.55);
    /* crankshaft, case, propeller flange */
    line(g,[[x0+6,cy],[xb+6,cy]],ink,3); box(g,xa,cy-ch,xb-xa,2*ch,C,C.struct,{r:ch*0.7});
    g.save(); g.fillStyle=ink; K.rr(g,x0+2,cy-ch*0.95,5,ch*1.9,2); g.fill(); g.restore();
    if(!M.ph){ K.arrow(g,x0+44,cy+ch+cL*0.55,x0+10,cy+ch+cL*0.55,K.mix(C.panel,C.ink,0.5),1.3,6); K.tx(g,G.fwd,x0+48,cy+ch+cL*0.55,{s:M.sm,c:C.muted,a:"left"}); }
    for(var k=0;k<4;k++){
      var x=(k<2?xs[0]:xs[1])+(k%2?stg:0), dir=k%2?1:-1, th=st.ang+OFF[k], ph=md(th,720), sk=sOf(ph), foc=k===0;
      var sHead=ch+cL*0.8, trav=cL*0.42, sCr=sHead-2-pist(th)*trav, pH=cL*0.17;
      function Y(s){ return cy+dir*s; }
      /* barrel with fins, head */
      g.save(); g.strokeStyle=K.mix(C.panel,C.struct,0.7); g.lineWidth=1;
      for(var s=ch+4;s<ch+cL*0.78;s+=Math.max(3.5,cL/14)){ g.beginPath(); g.moveTo(x-cw*0.62,Y(s)); g.lineTo(x+cw*0.62,Y(s)); g.stroke(); }
      g.restore();
      box(g,x-cw/2,Math.min(Y(ch),Y(ch+cL*0.8)),cw,cL*0.8,C,C.struct,{r:2,fill:K.mix(C.panel,C.struct,0.12),line:foc?C.accent:K.mix(C.panel,C.struct,0.8),lw:foc?2:1.2});
      box(g,x-cw*0.58,Math.min(Y(sHead),Y(ch+cL)),cw*1.16,cL*0.2,C,C.struct,{r:3,fill:K.mix(C.panel,C.struct,0.4),line:foc?C.accent:K.mix(C.panel,C.struct,0.85),lw:foc?2:1.2});
      /* chamber gas, piston, rod, crank throw */
      g.save(); g.fillStyle=chamberCol(C,ph); g.globalAlpha=0.9; g.fillRect(x-cw/2+1.5,Math.min(Y(sCr),Y(sHead)),cw-3,Math.abs(sHead-sCr)); g.restore();
      box(g,x-cw*0.43,Math.min(Y(sCr),Y(sCr-pH)),cw*0.86,pH,C,C.struct,{r:2,fill:K.mix(C.panel,C.ink,0.35),line:K.mix(C.panel,C.ink,0.6),lw:1});
      var rp=trav/2, pin=rp*Math.cos(th*DEG);
      line(g,[[x,Y(pin)],[x,Y(sCr-pH*0.55)]],K.mix(C.panel,C.ink,0.6),2.2); line(g,[[x,cy],[x,Y(pin)]],ink,3.2); dot(g,x,Y(pin),2.6,C.ink);
      /* valves (two in the head): intake left, exhaust right */
      var li=liI(ph), le=liE(ph);
      [[x-cw*0.22,li,K.mix(C.fuel,C.ink,0.15)],[x+cw*0.22,le,C.power]].forEach(function(v){ var vs=sHead-v[1]*cL*0.07;
        line(g,[[v[0],Y(vs)],[v[0],Y(ch+cL*0.98)]],K.mix(C.panel,C.ink,0.55),1.4); line(g,[[v[0]-cw*0.13,Y(vs)],[v[0]+cw*0.13,Y(vs)]],v[1]>0.05?v[2]:K.mix(C.panel,C.ink,0.6),2.6); });
      if(li>0.08) K.flow(g,[[x-cw*0.22,Y(ch+cL*1.06)],[x-cw*0.22,Y(sHead-cL*0.05)]],st.fl,K.mix(C.fuel,C.ink,0.1),1.6,{dash:3,gap:4,v:30});
      if(le>0.08) K.flow(g,[[x+cw*0.22,Y(sHead-cL*0.05)],[x+cw*0.22,Y(ch+cL*1.06)]],st.fl,C.power,1.6,{dash:3,gap:4,v:30});
      if(ph>348&&ph<382) spark(g,x,Y(sHead-3),Math.max(6,cw*0.3),C,1-Math.abs(ph-362)/22);
      K.tx(g,E4.S[sk],x+cw*0.62+4,Y(ch+cL*0.45),{s:M.sm,c:sk===2?C.power:C.ink,w:600,a:"left",mw:k<2?xs[1]-xs[0]-cw*1.3-6:x1-x-cw}); 
      if(foc) K.ping(g,x,Y(ch+cL+6),5,st.fl,C.accent);
    }
    /* the 720° strip: one row per cylinder; a power stroke (red) starts every half turn */
    var ty=H-M.pad-tlH, tx0=x0, tx1=x1, rh=(tlH-4)/4, al=md(st.ang,720);
    for(k=0;k<4;k++){ for(var j=0;j<4;j++){ var sj=(j+OFF[k]/180)%4; g.fillStyle=sCol(C,sj); g.fillRect(tx0+(tx1-tx0)*j/4,ty+k*rh,(tx1-tx0)/4-1,rh-1); }
      if(k===0){ g.save(); g.strokeStyle=C.accent; g.lineWidth=1.4; g.strokeRect(tx0-1,ty-1,tx1-tx0+1,rh+1); g.restore(); } }
    var cx=tx0+(tx1-tx0)*al/720; line(g,[[cx,ty-3],[cx,ty+tlH-1]],C.ink,2);
    if(!M.ph){ var lx=tx1; for(j=3;j>=0;j--){ var tw=K.tw(g,E4.S[j],M.sm,400); K.tx(g,E4.S[j],lx,ty-10,{s:M.sm,c:C.ink,a:"right"}); g.fillStyle=sCol(C,j); g.fillRect(lx-tw-14,ty-14,9,8); lx-=tw+26; }
      K.tx(g,E4.every,tx0,ty-10,{s:M.sm,c:C.muted,a:"left",mw:lx-tx0-10}); }
  }

  /* ---- crank: crank gear and cam gear (2:1), and the valve train of one cylinder ---- */
  function dCrank(g,W,H,st,C,M){
    var ph=md(st.ang,720), th=ph%360, hd=head(g,W,C,M,E4.c2,E4.crank+": "+nf(th)+"° · "+E4.cam+": "+nf(ph/2)+"°");
    var chH=M.ph?48:72, x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, y1=H-M.pad-chH-12, uh=y1-y0;
    var R1=Math.min(uh*0.2,wd*0.075), R2=2*R1, gy=y0+uh*0.52, gx1=x0+R1+6, gx2=gx1+R1+R2-R1*0.12;
    var ink=K.mix(C.panel,C.ink,0.55);
    function gear(cx,cy,R,n,rot,col){ g.save(); g.translate(cx,cy); g.rotate(rot); g.fillStyle=K.mix(C.panel,col,0.28); g.strokeStyle=K.mix(C.panel,col,0.85); g.lineWidth=1.2;
      var p=gearPath(R,n); g.fill(p); g.stroke(p); g.beginPath(); g.arc(0,0,R*0.18,0,PI2); g.fillStyle=ink; g.fill(); g.restore(); }
    var rc=th*DEG, rm=-ph/2*DEG+PI/24;
    gear(gx1,gy,R1,12,rc,C.struct); gear(gx2,gy,R2,24,rm,C.struct);
    /* crank throw with its counterweight; cam mark */
    g.save(); g.translate(gx1,gy); g.rotate(rc); g.fillStyle=K.alpha(C.struct,0.7); g.beginPath(); g.moveTo(0,0); g.arc(0,0,R1*0.7,PI*0.7,PI*1.3); g.closePath(); g.fill();
    g.strokeStyle=C.accent; g.lineWidth=3; g.lineCap="round"; g.beginPath(); g.moveTo(0,0); g.lineTo(R1*0.62,0); g.stroke(); g.fillStyle=C.accent; g.beginPath(); g.arc(R1*0.62,0,3,0,PI2); g.fill(); g.restore();
    g.save(); g.translate(gx2,gy); g.rotate(rm); g.fillStyle=C.accent; g.beginPath(); g.arc(R2*0.66,0,3.2,0,PI2); g.fill(); g.restore();
    K.tx(g,E4.crk,gx1,gy+R2+M.sm*0.9,{s:M.sm,c:C.muted,mw:R1*2.6}); K.tx(g,K.pn("camshaft"),gx2,gy+R2+M.sm*0.9,{s:M.sm,c:C.muted,mw:R2*2});
    K.tx(g,E4.ratio,(gx1+gx2)/2,gy-R2-M.sm*0.4,{s:M.sm,c:C.accent,w:600});
    if(st.names&&!M.ph) K.tx(g,E4.cw,gx1,gy-R1-M.sm*0.9-2,{s:M.sm,c:C.muted});
    /* valve train columns: cam lobe -> lifter -> pushrod -> rocker -> valve */
    var vx0=gx2+R2+wd*0.06, cols=[[E4.iv,liI(ph),K.mix(C.fuel,C.ink,0.1),100],[E4.xv,liE(ph),C.power,617]], cwid=(x1-vx0)/2;
    var yCam=y1-uh*0.12, rcam=Math.min(cwid*0.15,uh*0.1), yR=y0+uh*0.14, yHd=y0+uh*0.3, chB=uh*0.13, VX=[];
    cols.forEach(function(v,i){ var cx=vx0+cwid*(i+0.5)-cwid*0.12, ra=Math.min(cwid*0.28,26), Lf=v[1], hl=uh*0.06;
      /* cam lobe: points up when the valve is fully open */
      var an=(ph-v[3])/2*DEG-PI/2;
      g.save(); g.translate(cx-ra,yCam); g.rotate(an); g.fillStyle=K.mix(C.panel,C.struct,0.4); g.strokeStyle=K.mix(C.panel,C.struct,0.9); g.lineWidth=1.2;
      g.beginPath(); g.moveTo(rcam,0); g.arc(0,0,rcam,0.05*PI,1.95*PI); g.lineTo(rcam*0.55,-rcam*0.85); g.quadraticCurveTo(rcam*2.3,0,rcam*0.55,rcam*0.85); g.closePath(); g.fill(); g.stroke(); g.restore();
      var yl=yCam-rcam-hl*0.2-Lf*hl;
      box(g,cx-ra-5,yl-9,10,9,C,C.struct,{r:2}); line(g,[[cx-ra,yl-9],[cx-ra,yR+3+Lf*hl*0.3]],ink,2);
      var rot=-Lf*0.28; g.save(); g.translate(cx,yR); g.rotate(rot); line(g,[[-ra,0],[ra,0]],Lf>0.05?v[2]:ink,3); dot(g,0,0,3,C.ink); g.restore();
      var ex=cx+Math.cos(rot)*ra, ey=yR+Math.sin(rot)*ra;
      line(g,[[ex,ey],[ex,yHd+Lf*hl]],ink,1.6); line(g,[[ex-8,yHd+Lf*hl],[ex+8,yHd+Lf*hl]],Lf>0.05?v[2]:ink,3);
      g.save(); g.strokeStyle=K.mix(C.panel,C.struct,0.8); g.lineWidth=1.2; g.beginPath(); g.moveTo(ex-14,yHd-2); g.lineTo(ex-9,yHd-2); g.moveTo(ex+9,yHd-2); g.lineTo(ex+14,yHd-2); g.stroke(); g.restore();
      VX.push(ex); K.tx(g,v[0],ex,yHd+chB+M.sm*0.9,{s:M.sm,c:Lf>0.05?v[2]:C.muted,w:600,mw:cwid-4});
      if(st.names&&!M.ph){ K.tx(g,E4.rock,cx,yR-10,{s:M.sm,c:C.muted,mw:cwid}); K.tx(g,E4.rod,cx-ra-6,(yl+yR)/2,{s:M.sm,c:C.muted,a:"right"}); K.tx(g,E4.lifter,cx-ra+9,yl-4,{s:M.sm,c:C.muted,a:"left"}); }
    });
    /* the combustion chamber under both valves, coloured by the stroke */
    if(VX.length===2){ g.save(); g.globalAlpha=0.85; g.fillStyle=chamberCol(C,ph); K.rr(g,VX[0]-14,yHd+1,VX[1]-VX[0]+28,chB-4,5); g.fill(); g.restore();
      box(g,VX[0]-14,yHd+1,VX[1]-VX[0]+28,chB-4,C,C.struct,{r:5,fill:"rgba(0,0,0,0)"}); K.tx(g,E4.S[sOf(ph)],(VX[0]+VX[1])/2,yHd+chB*0.5,{s:M.sm,w:600,c:C.ink}); }
    /* lift chart over the 720° cycle */
    var cy0=H-M.pad-chH, cx0=x0+4, cx1=x1-4, X=function(d){ return cx0+(cx1-cx0)*d/720; };
    g.save(); g.strokeStyle=C.line; g.lineWidth=1; g.strokeRect(cx0,cy0,cx1-cx0,chH-14); g.restore();
    for(var j=1;j<4;j++) line(g,[[X(j*180),cy0],[X(j*180),cy0+chH-14]],K.alpha(C.line,0.9),1,[2,3]);
    for(j=0;j<4;j++) K.tx(g,E4.S[j],X(j*180+90),cy0+M.sm*0.8,{s:M.sm,c:C.muted});
    [[liI,K.mix(C.fuel,C.ink,0.1)],[liE,C.power]].forEach(function(f){ var pts=[]; for(var d=0;d<=720;d+=8) pts.push([X(d),cy0+chH-15-f[0](d)*(chH-30)]); line(g,pts,f[1],2); });
    if(!M.ph) K.tx(g,E4.ovl,X(0)+4,cy0+chH-22,{s:M.sm,c:C.accent,a:"left"});
    line(g,[[X(ph),cy0-2],[X(ph),cy0+chH-12]],C.accent,2);
    ["0","180","360","540","720"].forEach(function(s,i){ K.tx(g,s,X(i*180),cy0+chH-6,{s:8.5,c:C.muted,m:true,a:i===0?"left":i===4?"right":"center"}); });
  }

  /* ---- valves: one cylinder in section, side view ---- */
  function dValves(g,W,H,st,C,M){
    var ph=md(st.ang,720), sk=sOf(ph), li=liI(ph), le=liE(ph), both=li>0.04&&le>0.04;
    var hd=head(g,W,C,M,E4.c3,E4.S[sk]+(both?" · "+E4.ovl:""));
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, y1=H-M.pad, ht=y1-y0;
    var cx=x0+wd*(M.ph?0.34:0.3), bw=Math.min(wd*0.22,ht*0.42), hT=y0, bT=y0+ht*0.17, bB=y0+ht*0.62, yk=y0+ht*0.83, rk=ht*0.085, pH=ht*0.13;
    var Lr=yk-rk-(bT+2+pH*0.55), th=ph, s=Math.sin(th*DEG), c=Math.cos(th*DEG), pinY=yk-(rk*c+Math.sqrt(Lr*Lr-rk*rk*s*s)), crown=pinY-pH*0.55;
    var ink=K.mix(C.panel,C.ink,0.55), wall=K.mix(C.panel,C.struct,0.75);
    /* crankcase and crank */
    g.save(); g.fillStyle=K.surf(C,0.05); K.rr(g,cx-bw*0.95,bB+2,bw*1.9,y1-bB-2,10); g.fill(); g.strokeStyle=C.line; g.stroke(); g.restore();
    /* barrel walls + fins, head */
    g.save(); g.strokeStyle=wall; g.lineWidth=1;
    for(var yy=bT+5;yy<bB-2;yy+=Math.max(4,ht/26)){ g.beginPath(); g.moveTo(cx-bw*0.72,yy); g.lineTo(cx-bw*0.5,yy); g.moveTo(cx+bw*0.5,yy); g.lineTo(cx+bw*0.72,yy); g.stroke(); }
    g.restore();
    line(g,[[cx-bw/2,bT],[cx-bw/2,bB]],wall,2.2); line(g,[[cx+bw/2,bT],[cx+bw/2,bB]],wall,2.2);
    box(g,cx-bw*0.75,hT,bw*1.5,bT-hT,C,C.struct,{r:5,fill:K.mix(C.panel,C.struct,0.3)});
    /* gas in the chamber */
    g.save(); g.globalAlpha=0.9; g.fillStyle=chamberCol(C,ph); g.fillRect(cx-bw/2+1.5,bT,bw-3,Math.max(0,crown-bT)); g.restore();
    /* valves with springs, ports */
    var vl=ht*0.05;
    [[cx-bw*0.24,li,K.mix(C.fuel,C.ink,0.1),-1],[cx+bw*0.24,le,C.power,1]].forEach(function(v){ var vy=bT+v[1]*vl;
      g.save(); g.fillStyle=K.surf(C,0.0); g.restore();
      line(g,[[v[0],vy],[v[0],hT-1]],ink,1.6); line(g,[[v[0]-bw*0.13,vy],[v[0]+bw*0.13,vy]],v[1]>0.04?v[2]:ink,3.2);
      var sp=[], n=6; for(var i=0;i<=n;i++) sp.push([v[0]+(i%2?4:-4),hT+3+i*(bT-hT-8)/n]); line(g,sp,K.mix(C.panel,C.ink,0.4),1);
      var port=[[v[0]+v[3]*bw*0.62,hT+(bT-hT)*0.3],[v[0]+v[3]*bw*0.2,hT+(bT-hT)*0.55],[v[0],bT+2]];
      K.pipe(g,port,C,v[3]<0?C.fuel:C.struct,5,v[1]>0.06?st.fl:null,{empty:v[1]<=0.06,v:26}); });
    /* spark plugs (two per cylinder, both fire) */
    var np=plugs===2?2:1, pls=[[cx-bw*0.5,bT+5,-1],[cx+bw*0.5,bT+5,1]].slice(0,np===2?2:1);
    pls.forEach(function(q){ line(g,[[q[0]+q[2]*13,q[1]+7],[q[0],q[1]]],K.mix(C.panel,C.ink,0.85),4.5); line(g,[[q[0]+q[2]*13,q[1]+7],[q[0]+q[2]*18,q[1]+10]],C.muted,2); if(ph>348&&ph<382) spark(g,q[0]-q[2]*4,q[1]-1,7,C,1-Math.abs(ph-362)/22); });
    /* piston with rings, rod, crank */
    box(g,cx-bw*0.47,crown,bw*0.94,pH,C,C.struct,{r:3,fill:K.mix(C.panel,C.ink,0.3),line:K.mix(C.panel,C.ink,0.6),lw:1});
    line(g,[[cx-bw*0.47,crown+pH*0.16],[cx+bw*0.47,crown+pH*0.16]],C.ink,1.6); line(g,[[cx-bw*0.47,crown+pH*0.32],[cx+bw*0.47,crown+pH*0.32]],C.ink,1.6);
    line(g,[[cx-bw*0.47,crown+pH*0.52],[cx+bw*0.47,crown+pH*0.52]],C.ink,1.4,[2,2]);
    var kx=cx+rk*s, ky=yk-rk*c;
    line(g,[[cx,pinY],[kx,ky]],K.mix(C.panel,C.ink,0.65),4); dot(g,cx,pinY,3,C.ink);
    g.save(); g.fillStyle=K.alpha(C.struct,0.55); g.beginPath(); g.moveTo(cx,yk); g.arc(cx,yk,rk*1.3,(th+90)*DEG+PI*0.7,(th+90)*DEG+PI*1.3); g.closePath(); g.fill(); g.restore();
    line(g,[[cx,yk],[kx,ky]],ink,4); dot(g,cx,yk,3.5,C.ink); dot(g,kx,ky,2.6,C.accent);
    /* worn rings: gas slipping past the piston during compression and power */
    if(st.wear&&ph>200&&ph<520){ g.save(); g.fillStyle=K.alpha(C.struct,0.9); for(var k=0;k<8;k++){ var f=md(st.fl*1.3+k/8,1), sx=k%2?cx-bw*0.49:cx+bw*0.49, sy=crown+f*(bB+ht*0.08-crown); g.globalAlpha=1-f; g.beginPath(); g.arc(sx,sy,1.8,0,PI2); g.fill(); } g.restore();
      K.tx(g,E4.blow,cx,bB+ht*0.1,{s:M.sm,c:C.power,w:600,mw:bw*2}); }
    /* names on the right, with leaders */
    if(st.names){ var L=[[E4.iv,cx-bw*0.24,bT],[E4.xv,cx+bw*0.24,bT],[plugs===2?E4.plug2:E4.plugs,cx+bw*0.5+13,bT+12],[E4.cr,cx+bw*0.47,crown+pH*0.24],[E4.oil,cx+bw*0.47,crown+pH*0.52],[E4.pis,cx+bw*0.3,crown+pH*0.8]];
      if(!M.ph) L.unshift([E4.head,cx+bw*0.6,hT+4]),L.push([K.pn("connecting_rod"),(cx+kx)/2+3,(pinY+ky)/2],[E4.crk,cx+rk*1.3,yk]);
      L.sort(function(p,q){ return p[2]-q[2]; }); var gap=M.sm+5, ys=[], lx=x1;
      L.forEach(function(q,i){ ys[i]=Math.max(q[2],i?ys[i-1]+gap:y0+M.sm); }); for(var i=L.length-1;i>=0;i--){ if(ys[i]>y1-M.sm*0.6) ys[i]=y1-M.sm*0.6; if(i<L.length-1&&ys[i]>ys[i+1]-gap) ys[i]=ys[i+1]-gap; }
      L.forEach(function(q,i){ var w=K.tx(g,q[0],lx,ys[i],{s:M.sm,c:C.ink,a:"right",mw:x1-cx-bw-20}); lead(g,lx-w-4,ys[i],q[1]+3,q[2],K.alpha(C.accent,0.6)); dot(g,q[1],q[2],2,C.accent); }); }
  }

  return {
    ctl:[{k:"rpm",ar:E4.spd,min:0,max:100,step:5,v:30,f:function(v){ return v>0?nf(v)+" %":E4.stop; }}],
    tog:view==="valves"?[{k:"names",ar:E4.names,v:true},{k:"wear",ar:E4.wear,v:false}]:[{k:"names",ar:E4.names,v:true}],
    act:{ar:E4.one,fn:function(st){ var cur=st.rpm>0?st.ang:st.pos; st.pos=md((Math.floor(cur/180+1e-6)+1)*180,720); st.rpm=0; }},
    eq:["θcam = θcrank ÷ 2",a("أشواط القدرة في الدورة = عدد الأسطوانات ÷ 2","N power / turn = N cyl ÷ 2")],
    init:function(st){ st.pos=0; st.ang=view==="valves"?300:20; st.fl=0; },
    calc:function(st){ st.pos=md(Math.round(st.pos/180)*180,720); },
    step:function(st,dt){ st.fl+=dt;
      if(st.rpm>0) st.ang=md(st.ang+dt*st.rpm*5.4,720);
      else { var d=md(st.pos-st.ang,720); if(d>0.4&&d<716) st.ang=md(st.ang+Math.min(d,dt*Math.max(140,d*3)),720); else st.ang=st.pos; } },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(view==="crank") dCrank(g,W,H,st,C,M); else if(view==="valves") dValves(g,W,H,st,C,M); else dCycle(g,W,H,st,C,M); },
    ro:function(st){ var run=st.rpm>0, r=[[E4.r1,run?E4.run:E4.S[sOf(st.pos)]],[E4.r2,run?"—":nf(st.pos)+"°"],[E4.r3,run?"—":nf(st.pos/2)+"°"]];
      var d=ft("engine.displacement"), pw=ft("engine.power"), pr=ft("engine.power_rpm");
      if(ncyl!=null||d) r.push([E4.r4,(ncyl!=null?nf(ncyl):"—")+" · "+(d||"—")]);
      if(pw) r.push([E4.r5,pw+(pr?" @ "+pr:"")]);
      if(ncyl!=null) r.push([E4.r6,nf(ncyl/2)]);
      return r; }
  };
};

/* =====================================================================================================================
   2. cyl_inspect — P={test:"leakdown"|"borescope"|"plugs"}. The test pressure and pass/fail limits are not verified: the input is a
   generic slider marked as an example, and no limit line carries a number.
   ===================================================================================================================== */
var CI={c1:a("اختبار الانضغاط التفاضلي","Differential compression test"),c2:a("المنظار الداخلي من فتحة الشمعة","Borescope through the plug hole"),
 c3:a("قراءة الشمعة وتدويرها","Reading and rotating the plugs"),pin:a("الضغط الداخل (مثال)","Input pressure (example)"),leak:a("حجم التسرب","Leak size"),
 fx:a("صمام العادم","Exhaust valve"),fi:a("صمام السحب","Intake valve"),fr:a("الحلقات","Rings"),gin:a("الداخل","Input"),gcy:a("الأسطوانة","Cylinder"),
 orif:a("فتحة معايرة","Calibrated orifice"),air:a("هواء مضغوط","Shop air"),held:a("المروحة ممسوكة","Propeller held"),tdc:a("النقطة الميتة العليا","Top dead centre"),
 hx:a("أنبوب العادم","Exhaust pipe"),hi:a("مدخل الهواء وصندوقه","Air inlet and air box"),hb:a("تهوية علبة المرفق","Crankcase breather"),
 cx:a("صمام العادم أو مقعده","Exhaust valve or its seat"),ci:a("صمام السحب أو مقعده","Intake valve or its seat"),cr:a("الحلقات أو جدار الأسطوانة","Rings or cylinder wall"),
 tight:a("لا تسرب يُذكر","No real leak"),rIn:a("قراءة الأسطوانة","Cylinder reading"),rSh:a("نسبة التسرب","Leak share"),rWh:a("أين يُسمع الهواء","Where the air is heard"),
 rCa:a("السبب المحتمل","Likely cause"),lim:a("حد القبول من صانع المحرك","Acceptance limit: engine maker"),
 ang:a("زاوية المنظار","Probe angle"),marks:a("أظهر العيوب","Show defects"),A:[a("وجه صمام العادم","Exhaust valve face"),a("الرأس بين المقعدين","Head between the seats"),a("جدار الأسطوانة","Cylinder wall"),a("رأس المكبس","Piston crown")],
 okF:[a("لون وترسبات متجانسة","Even colour and deposits"),a("لا شقوق","No cracks"),a("نمط التخشين المتقاطع","Crosshatch pattern"),a("ترسبات خفيفة","Light deposits")],
 badF:[a("حافة هلالية: تسرب ساخن","Crescent on the edge: hot leak"),a("شق بين المقعدين","Crack between the seats"),a("خدوش طولية","Vertical scoring"),a("حافة متآكلة: احتراق انفجاري","Eroded edge: detonation")],
 rAr:a("المنطقة","Area"),rFi:a("ما تراه","What you see"),rNx:a("الخطوة التالية","Next step"),nx0:a("وثّق الصورة","Record the image"),nx1:a("اربطه باختبار الانضغاط والسجلات","Tie it to the compression test and records"),
 probe:a("المنظار","Probe"),view:a("ما يراه المنظار","What the probe sees"),
 kind:a("نوع الترسب","Deposit type"),K:[a("طبيعي","Normal"),a("اتساخ بالكربون","Carbon fouling"),a("اتساخ بالزيت","Oil fouling"),a("اتساخ بالرصاص","Lead fouling"),a("أقطاب متآكلة","Worn electrodes")],
 Kd:[a("بني أو رمادي خفيف","Light tan or grey"),a("سخام أسود جاف","Dry black soot"),a("أسود مبتل لزج","Wet sticky black"),a("رمادي أو مصفرّ صلب","Hard grey or yellowish"),a("فجوة متسعة","Gap grown wide")],
 Kc:[a("احتراق سليم","Healthy combustion"),a("خمول طويل أو خليط غني","Rich mixture or long idling"),a("زيت يتجاوز الحلقات أو الأدلة","Oil past rings or guides"),a("رصاص الوقود مع تشغيل بارد غني","Fuel lead with cold rich running"),a("شمعة قديمة","Old plug")],
 Kw:[a("—","—"),a("كل الشمعات","All plugs"),a("الشمعات السفلية أكثر","Mostly the bottom plugs"),a("الشمعات السفلية أكثر","Mostly the bottom plugs"),a("كل الشمعات","All plugs")],
 rot:a("دوّر الشمعات","Rotate the plugs"),top:a("علوي","Top"),bot:a("سفلي","Bottom"),rule:a("الأعلى ينزل إلى الأسفل، والقطبية تتبدّل","Top to bottom and to the other polarity"),
 rK:a("الترسب","Deposit"),rLo:a("السبب","Cause"),rWhere:a("أين يكثر","Where it is common"),rRu:a("قاعدة التدوير","Rotation rule"),rN:a("مرات التدوير","Rotations"),
 gap:a("الفجوة","Gap"),ins:a("العازل","Insulator"),ce:a("القطب الأوسط","Centre electrode"),ge:a("قطب الأرضي","Ground electrode"),shunt:a("الشرارة تهرب عبر الترسب","Spark escapes through the deposit"),
 rk:a("حامل مرقّم","Numbered tray")};

LAB.cyl_inspect=function(P){
  P=P||{}; var test=P.test==="borescope"||P.test==="plugs"?P.test:"leakdown";
  var ncyl=K.num("engine.cylinders"), ppc=K.num("ignition.plugs_per_cylinder");
  function pc(st){ var r=0.12+2.1*st.leak/100; return st.pin/(1+r*r); }
  var ctl=[], tog=[], pre=[], act=null, eq=[];
  if(test==="leakdown"){
    ctl=[{k:"pin",ar:CI.pin,min:20,max:100,step:5,v:60,f:function(v){ return nf(v)+" psi"; }},{k:"leak",ar:CI.leak,min:0,max:100,step:5,v:15,f:function(v){ return nf(v)+" %"; }}];
    pre=[{ar:CI.fx,set:{src:0,leak:45}},{ar:CI.fi,set:{src:1,leak:45}},{ar:CI.fr,set:{src:2,leak:45}}];
    eq=["Pcyl = Pin ÷ (1 + (A_leak ÷ A_orifice)²)","leak % = (Pin − Pcyl) ÷ Pin × 100"];
  } else if(test==="borescope"){
    ctl=[{k:"ang",ar:CI.ang,min:0,max:99,step:1,v:10,f:function(v){ return CI.A[Math.min(3,Math.floor(v/25))]; }}]; tog=[{k:"marks",ar:CI.marks,v:true}];
  } else {
    ctl=[{k:"kind",ar:CI.kind,min:0,max:4,step:1,v:2,f:function(v){ return CI.K[v|0]; }}];
    act={ar:CI.rot,fn:function(st){ st.rot=(st.rot||0)+1; }};
  }

  /* ---- leakdown ---- */
  function dLeak(g,W,H,st,C,M){
    var share=(st.pin-st.pcyl)/st.pin*100, small=share<6, src=st.src|0;
    var hd=head(g,W,C,M,CI.c1,CI.rSh+": "+nf(share)+" %");
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0, ink=K.mix(C.panel,C.ink,0.55);
    var Xc=x0+wd*0.22, bw=Math.min(wd*0.15,ht*0.36), hT=y0+ht*0.2, bT=hT+ht*0.13, bB=bT+ht*0.32, cB=bB+ht*0.2;
    /* air paths out of the engine */
    var pX=[[Xc+bw*0.3,hT+ht*0.06],[Xc+bw*1.1,hT+ht*0.12],[Xc+bw*1.5,cB+2]], pI=[[Xc-bw*0.3,hT+ht*0.06],[Xc-bw*1.0,hT-ht*0.04],[x0+6,hT-ht*0.12]],
        pB=[[Xc-bw*0.7,bB+ht*0.08],[Xc-bw*1.35,bB],[Xc-bw*1.35,bT+ht*0.05]];
    K.pipe(g,pX,C,C.struct,6,null,{empty:true}); K.pipe(g,pI,C,C.ctrl,6,null,{empty:true}); K.pipe(g,pB,C,C.hyd,5,null,{empty:true});
    /* crankcase, barrel, head, piston at TDC */
    box(g,Xc-bw*1.0,bB,bw*2.0,cB-bB,C,C.struct,{r:8,fill:K.surf(C,0.06)});
    box(g,Xc-bw/2,bT,bw,bB-bT,C,C.struct,{r:2,fill:K.mix(C.panel,C.ctrl,0.08)});
    box(g,Xc-bw*0.75,hT,bw*1.5,bT-hT,C,C.struct,{r:5,fill:K.mix(C.panel,C.struct,0.3)});
    box(g,Xc-bw*0.46,bT+3,bw*0.92,ht*0.1,C,C.struct,{r:2,fill:K.mix(C.panel,C.ink,0.3),line:K.mix(C.panel,C.ink,0.6),lw:1});
    line(g,[[Xc-bw*0.3,hT+ht*0.06],[Xc-bw*0.3,bT]],ink,1.5); line(g,[[Xc+bw*0.3,hT+ht*0.06],[Xc+bw*0.3,bT]],ink,1.5);
    if(!M.ph) K.tx(g,CI.tdc,Xc,bT+3+ht*0.05,{s:8.5,c:C.ink,mw:bw*0.9});
    /* the rig: shop air -> input gauge -> orifice -> cylinder gauge -> hose to the plug hole */
    var R=Math.max(16,Math.min(ht*0.17,wd*0.075)), gy=y0+R+(M.ph?4:10), g1=x1-R-(M.ph?30:56), g2=g1-R*2.8, ox=(g1+g2)/2;
    var hose=[[g2-R,gy],[g2-R*1.6,gy],[Xc+bw*0.1,hT-ht*0.16],[Xc,hT-2]];
    line(g,[[x1-4,gy],[g1+R,gy]],K.mix(C.panel,C.ctrl,0.7),5); line(g,[[g1-R,gy],[g2+R,gy]],K.mix(C.panel,C.ctrl,0.7),5);
    K.pipe(g,hose,C,C.ctrl,5,null,{empty:true});
    var fl=small?0.15:share/100;
    tokens(g,[[x1-4,gy],[g1+R,gy]],st.fl,3,2,C.ctrl,20+60*fl); tokens(g,[[g1-R,gy],[g2+R,gy]],st.fl,2,2,C.ctrl,20+60*fl); tokens(g,hose,st.fl,5,2.2,C.ctrl,15+70*fl);
    g.save(); g.fillStyle=C.panel; g.fillRect(ox-3,gy-7,6,14); g.strokeStyle=C.ink; g.lineWidth=1.5; g.beginPath(); g.moveTo(ox-3,gy-7); g.lineTo(ox,gy-2); g.lineTo(ox+3,gy-7); g.moveTo(ox-3,gy+7); g.lineTo(ox,gy+2); g.lineTo(ox+3,gy+7); g.stroke(); g.restore();
    K.dial(g,g1,gy,R,C,{min:0,max:100,v:st.ng1,major:20,minor:10}); K.dial(g,g2,gy,R,C,{min:0,max:100,v:st.ng2,major:20,minor:10,nc:share>30?C.power:C.accent});
    K.plate(g,nf(st.pin)+" psi",g1,gy+R+12,C,{s:M.sm,m:true}); K.plate(g,nf(st.pcyl)+" psi",g2,gy+R+12,C,{s:M.sm,m:true,line:C.accent,c:C.accent});
    K.tx(g,CI.gin,g1,gy-R-7,{s:M.sm,c:C.muted}); K.tx(g,CI.gcy,g2,gy-R-7,{s:M.sm,c:C.muted});
    if(!M.ph){ K.tx(g,CI.orif,ox,gy+R+30,{s:M.sm,c:C.muted}); K.tx(g,CI.air,x1,gy-R-7,{s:M.sm,c:C.muted,a:"right"}); }
    /* the leak: air streams out through one path, an ear where it is heard */
    var paths=[pX,pI,pB], P0=paths[src], Le=[pX[2],pI[2],pB[2]][src], lab=[CI.hx,CI.hi,CI.hb][src];
    if(!small){ var leakIn=[[Xc,hT+2],src===2?[Xc,bB+ht*0.08]:P0[0]].concat(src===2?[[Xc-bw*0.7,bB+ht*0.08]]:[]);
      tokens(g,leakIn.concat(P0.slice(src===2?1:1)),st.fl,Math.round(3+share/12),2.2,C.power,24+share);
      var ex=src===1?Le[0]+12:Le[0], ey=src===0?Le[1]-12:Le[1]; ear(g,ex+(src===1?0:4),ey,9,st.fl,C,C.power);
      K.plate(g,lab,cl(Le[0]+(src===1?50:src===0?10:-20),M.pad+40,W-M.pad-40),src===0?Math.min(y1-10,Le[1]+12):Math.max(hd.y0+10,Le[1]-18),C,{s:M.sm,c:C.power,line:C.power,box:[M.pad,W-M.pad]}); }
    var by=y1-M.sm-4; K.plate(g,CI.held,x1,by,C,{s:M.sm,a:"right",c:C.power,line:C.power});
    if(!M.ph) K.plate(g,CI.lim,x1-K.tw(g,CI.held,M.sm,500)-28,by,C,{s:M.sm,a:"right",c:C.muted});
  }

  /* ---- borescope ---- */
  var TGT=[[0.3,-0.06],[0.0,-0.04],[0.42,0.45],[0.05,0.92]];   /* targets in cylinder units (x across the bore, y from the head down) */
  function dScope(g,W,H,st,C,M){
    var ar=Math.min(3,Math.floor(st.ang/25)), bad=!!st.marks;
    var hd=head(g,W,C,M,CI.c2,CI.A[ar]+(bad?" · "+CI.badF[ar]:""),{line:bad?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0, ink=K.mix(C.panel,C.ink,0.55);
    var Xc=x0+wd*(M.ph?0.25:0.24), bw=Math.min(wd*0.2,ht*0.5), hT=y0+2, bT=hT+ht*0.16, bB=y1-ht*0.06, cyl=bB-bT;
    function U(u,v){ return [Xc+u*bw/2*1.0,bT+v*cyl]; }
    box(g,Xc-bw*0.68,hT,bw*1.36,bT-hT,C,C.struct,{r:5,fill:K.mix(C.panel,C.struct,0.3)});
    line(g,[[Xc-bw/2,bT],[Xc-bw/2,bB]],K.mix(C.panel,C.struct,0.8),2); line(g,[[Xc+bw/2,bT],[Xc+bw/2,bB]],K.mix(C.panel,C.struct,0.8),2);
    var crown=bB-ht*0.12; box(g,Xc-bw*0.46,crown,bw*0.92,ht*0.1,C,C.struct,{r:2,fill:K.mix(C.panel,C.ink,0.3),line:K.mix(C.panel,C.ink,0.6),lw:1});
    line(g,[[Xc-bw*0.36,bT],[Xc-bw*0.08,bT]],ink,3); line(g,[[Xc+bw*0.08,bT],[Xc+bw*0.36,bT]],ink,3);
    /* the probe: in through the plug hole on the left wall, the tip bends towards the target */
    var tp=st.tp, T0=U(-0.62,0.06), tip=U(-0.5,0.12), tgt=U(TGT[0][0]+(TGT[3][0]-TGT[0][0])*0,0);
    var u=st.av/99*3, i=Math.min(2,Math.floor(u)), f=u-i, A0=TGT[i], A1=TGT[i+1], tu=A0[0]+(A1[0]-A0[0])*f, tv=A0[1]+(A1[1]-A0[1])*f; tgt=U(tu,Math.max(0.01,tv));
    if(tv<0.02) tgt[1]=bT+2; if(tu>0.9) tgt[0]=Xc+bw*0.49;
    line(g,[[x0+2,T0[1]-14],[T0[0]-6,T0[1]-4],T0,tip],K.mix(C.panel,C.ink,0.75),3);
    var da=Math.atan2(tgt[1]-tip[1],tgt[0]-tip[0]), dl=Math.hypot(tgt[0]-tip[0],tgt[1]-tip[1]), sp=0.32;
    g.save(); g.fillStyle=K.alpha(C.accent,0.16); g.beginPath(); g.moveTo(tip[0],tip[1]); g.lineTo(tip[0]+Math.cos(da-sp)*dl,tip[1]+Math.sin(da-sp)*dl); g.lineTo(tip[0]+Math.cos(da+sp)*dl,tip[1]+Math.sin(da+sp)*dl); g.closePath(); g.fill(); g.restore();
    line(g,[tip,[tip[0]+Math.cos(da)*9,tip[1]+Math.sin(da)*9]],C.accent,3); K.ping(g,tgt[0],tgt[1],7,st.fl,C.accent);
    if(!M.ph) K.tx(g,CI.probe,x0+2,T0[1]-22,{s:M.sm,c:C.muted,a:"left"});
    /* the viewfinder */
    var R=Math.min(ht*0.44,wd*0.24), vx=x0+wd*(M.ph?0.72:0.66), vy=y0+ht*0.5, pan=Math.sin(st.fl*0.7)*R*0.12;
    g.save(); g.beginPath(); g.arc(vx,vy,R,0,PI2); g.fillStyle="#1A1A1E"; g.fill(); g.clip();
    var light=K.mix(C.panel,C.fuel,0.25), k;
    if(ar===0){ g.fillStyle=K.mix(C.panel,C.struct,0.55); g.beginPath(); g.arc(vx+pan,vy,R*0.78,0,PI2); g.fill(); g.fillStyle=K.mix(C.panel,C.fuel,0.35); g.beginPath(); g.arc(vx+pan,vy,R*0.6,0,PI2); g.fill();
      for(k=0;k<18;k++){ var aa=k*0.35; dot(g,vx+pan+Math.cos(aa)*R*0.45,vy+Math.sin(aa)*R*0.45,1.6,K.mix(C.panel,C.struct,0.8),0.6); }
      if(bad){ g.fillStyle=K.alpha(C.power,0.75); g.beginPath(); g.arc(vx+pan,vy,R*0.78,-0.9,0.1); g.arc(vx+pan+R*0.1,vy-R*0.05,R*0.58,0.1,-0.9,true); g.closePath(); g.fill(); } }
    else if(ar===1){ g.fillStyle=K.mix(C.panel,C.struct,0.4); g.fillRect(vx-R,vy-R,2*R,2*R);
      ring(g,vx-R*0.42+pan,vy,R*0.36,K.mix(C.panel,C.ink,0.5),3); ring(g,vx+R*0.42+pan,vy,R*0.36,K.mix(C.panel,C.ink,0.5),3); dot(g,vx+pan,vy+R*0.55,R*0.12,K.mix(C.panel,C.ink,0.4));
      if(bad) line(g,[[vx-R*0.06+pan,vy-R*0.32],[vx+R*0.03+pan,vy-R*0.05],[vx-R*0.04+pan,vy+R*0.18],[vx+pan,vy+R*0.42]],C.power,2.2); }
    else if(ar===2){ g.fillStyle=light; g.fillRect(vx-R,vy-R,2*R,2*R); g.save(); g.strokeStyle=K.mix(C.panel,C.struct,0.55); g.lineWidth=1;
      for(k=-8;k<=8;k++){ var o=k*R*0.22+pan; g.beginPath(); g.moveTo(vx+o-R,vy+R); g.lineTo(vx+o+R,vy-R); g.moveTo(vx+o-R,vy-R); g.lineTo(vx+o+R,vy+R); g.stroke(); } g.restore();
      if(bad){ for(k=0;k<4;k++) line(g,[[vx+pan+(k-1.5)*R*0.18,vy-R],[vx+pan+(k-1.5)*R*0.18+2,vy+R]],C.power,1.6+(k%2)); } }
    else { g.fillStyle=K.mix(C.panel,C.ink,0.3); g.beginPath(); g.arc(vx+pan,vy+R*0.1,R*0.85,0,PI2); g.fill();
      for(k=0;k<26;k++){ var a2=k*2.399, rr=R*0.7*Math.sqrt((k+0.5)/26); dot(g,vx+pan+Math.cos(a2)*rr,vy+R*0.1+Math.sin(a2)*rr,1.8,K.mix(C.panel,C.struct,0.9),0.7); }
      if(bad){ g.fillStyle="#1A1A1E"; g.beginPath(); g.moveTo(vx+pan+R*0.5,vy-R*0.6); g.lineTo(vx+pan+R*0.3,vy-R*0.3); g.lineTo(vx+pan+R*0.6,vy-R*0.2); g.lineTo(vx+pan+R*0.85,vy-R*0.35); g.closePath(); g.fill();
        ring(g,vx+pan+R*0.58,vy-R*0.38,R*0.25,C.power,1.6); } }
    g.restore();
    ring(g,vx,vy,R,K.mix(C.panel,C.ink,0.5),3); ring(g,vx,vy,R+4,K.alpha(C.accent,0.5),1);
    K.tx(g,bad?CI.badF[ar]:CI.okF[ar],vx,Math.min(y1-M.sm*0.6,vy+R+M.sm+3),{s:M.sm,c:bad?C.power:C.hyd,w:600,mw:wd*0.45});
    if(!M.ph) K.tx(g,CI.view,vx,vy-R-M.sm,{s:M.sm,c:C.muted});
  }

  /* ---- plugs: firing end close-up and the rotation tray ---- */
  var POL=["+","+","−","−"], PART=[3,2,1,0];
  function dPlugs(g,W,H,st,C,M){
    var kd=st.kind|0, hd=head(g,W,C,M,CI.c3,CI.K[kd]+" · "+CI.Kd[kd],{line:kd?C.power:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0;
    /* firing end (left) */
    var px=x0+wd*0.2, s=Math.min(ht*0.85,wd*0.36), top=y0+s*0.04, ink=K.mix(C.panel,C.ink,0.55);
    var shW=s*0.62, shT=top+s*0.42, shB=top+s*0.96;
    box(g,px-shW/2,shT,shW,shB-shT,C,C.struct,{r:3,fill:K.mix(C.panel,C.struct,0.45)});
    g.save(); g.strokeStyle=K.mix(C.panel,C.struct,0.85); g.lineWidth=1; for(var yy=shT+s*0.12;yy<shB-2;yy+=s*0.06){ g.beginPath(); g.moveTo(px-shW/2,yy); g.lineTo(px+shW/2,yy+s*0.03); g.stroke(); } g.restore();
    var dep=["#C8A878","#1F1F23","#2B2622","#C2B488","#C8A878"][kd];   /* physical colours: tan, dry soot, wet oil, lead glaze */
    var insC="#ECE8DF";
    g.save(); g.fillStyle=insC; g.beginPath(); g.moveTo(px-shW*0.3,shT); g.lineTo(px-shW*0.12,top+s*0.2); g.lineTo(px+shW*0.12,top+s*0.2); g.lineTo(px+shW*0.3,shT); g.closePath(); g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.4); g.stroke();
    g.globalAlpha=kd===0||kd===4?0.55:0.9; g.fillStyle=dep; g.beginPath(); g.moveTo(px-shW*0.3,shT); g.lineTo(px-shW*0.18,top+s*0.3); g.lineTo(px+shW*0.18,top+s*0.3); g.lineTo(px+shW*0.3,shT); g.closePath(); g.fill(); g.restore();
    if(kd===2){ for(var k=0;k<5;k++) dot(g,px-shW*0.2+k*shW*0.1,shT-2+Math.sin(st.fl*2+k)*1.2,2.2,"#2B2622",0.9); }
    if(kd===3){ for(k=0;k<4;k++) dot(g,px-shW*0.08+k*shW*0.06,top+s*0.16,2,"#B5A46E"); }
    var wg=kd===4?s*0.12:s*0.06, ceT=top+s*0.12, ceY=ceT+(kd===4?s*0.04:0);
    /* the gap and insulator labels: a column right of the ground electrode's bar, up to the tray (drawn at the bar they lost letters under
       it, «I…ulator»), each on the row of what it names with a dashed leader drawn before the electrodes, so the bar crosses over it */
    var lx=px+shW*0.45+s*0.04+6, lmw=Math.max(24,x0+wd*0.46-lx-6), gy=ceY-wg*0.5, iy=top+s*0.33;
    if(!M.ph){ var lc=K.alpha(C.muted,0.55); line(g,[[px+s*0.02,gy],[lx-4,gy]],lc,1,[2,3]); line(g,[[px+shW*0.2,iy],[lx-4,iy]],lc,1,[2,3]); }
    line(g,[[px,top+s*0.2],[px,ceY]],K.mix(C.panel,C.ink,0.75),s*0.05);
    [-1,1].forEach(function(d){ line(g,[[px+d*shW*0.45,shT],[px+d*shW*0.42,ceY-wg-s*0.02],[px+d*s*0.07,ceY-wg-s*0.02]],K.mix(C.panel,C.ink,0.7),s*(kd===4?0.035:0.05)); });
    var sp=0.5+0.5*Math.sin(st.fl*9), fireOK=kd===0||kd===4;
    if(fireOK) line(g,[[px-1,ceY-1],[px+2,ceY-wg*0.5],[px-2,ceY-wg*0.6],[px+1,ceY-wg-s*0.015]],K.mix(C.accent,C.ctrl,0.3),1.8*sp+0.8);
    else { g.save(); g.globalAlpha=0.35+0.4*sp; line(g,[[px+shW*0.12,top+s*0.26],[px+shW*0.28,shT-2]],C.ctrl,1.6); g.restore(); }
    if(!M.ph){ K.tx(g,CI.gap,lx,gy,{s:M.sm,c:C.muted,a:"left",mw:lmw}); K.tx(g,CI.ins,lx,iy,{s:M.sm,c:C.muted,a:"left",mw:lmw}); }
    K.ping(g,px,top+s*0.27,Math.max(6,s*0.07),st.fl,fireOK?C.hyd:C.power);
    if(!fireOK) K.tx(g,CI.shunt,px,Math.min(y1-M.sm*0.6,shB+M.sm),{s:M.sm,c:C.power,w:600,mw:wd*0.42});
    /* rotation tray (right): 4 cylinders x top/bottom, polarity marks; plugs travel top <-> bottom of the partner cylinder */
    var tx0=x0+wd*(M.ph?0.44:0.46), tw=x1-tx0, cw=tw/4, ty=y0+ht*0.08, th=ht*(M.ph?0.62:0.66), rowT=ty+th*0.22, rowB=ty+th*0.78;
    var n=ncyl===4?4:4;
    for(var c=0;c<n;c++){ var cx=tx0+cw*(c+0.5); box(g,cx-cw*0.36,ty,cw*0.72,th,C,C.struct,{r:6,fill:K.surf(C,0.05)});
      K.tx(g,String(c+1),cx,ty+th/2,{s:M.fs,w:700,c:C.muted,m:true});
      K.tx(g,POL[c],cx+cw*0.24,rowT,{s:9,c:C.muted,m:true}); K.tx(g,POL[c],cx+cw*0.24,rowB,{s:9,c:C.muted,m:true}); }
    K.tx(g,CI.top,tx0-3,rowT,{s:M.sm,c:C.muted,a:"right"}); K.tx(g,CI.bot,tx0-3,rowB,{s:M.sm,c:C.muted,a:"right"});
    var an=sm(0,1,st.an), rN=st.rot||0;
    function slot(c,tb,r){ return r%2?[PART[c],1-tb]:[c,tb]; }
    for(c=0;c<n;c++){ for(var tb=0;tb<2;tb++){ /* plug that started at cylinder c, position tb (0 top, 1 bottom) */
      var en=slot(c,tb,rN), st0=rN>0?slot(c,tb,rN-1):en;
      /* every crossing of two plugs falls half-way (x at column 2), so each kind of move (pair, left/right, up/down) bows by its own
         amount there: the eight badges pass 0.12 of the tray height apart instead of on one spot */
      var ax=tx0+cw*(st0[0]+0.5)-cw*0.08, ay=st0[1]?rowB:rowT, bx2=tx0+cw*(en[0]+0.5)-cw*0.08, by=en[1]?rowB:rowT,
        bw=[[-0.42,-0.30],[-0.18,-0.06],[0.42,0.30],[0.18,0.06]][(bx2<ax?2:0)+(st0[0]===0||st0[0]===3?0:1)][by>ay?0:1],
        qx=ax+(bx2-ax)*an, qy=ay+(by-ay)*an+Math.sin(an*PI)*th*bw;
      g.save(); g.fillStyle=tb?K.mix(C.panel,C.accent,0.55):K.mix(C.panel,C.ctrl,0.5); K.rr(g,qx-cw*0.13,qy-6,cw*0.26,12,5); g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.5); g.lineWidth=1; g.stroke(); g.restore();
      K.tx(g,String(c*2+tb+1),qx,qy+0.5,{s:8.5,c:C.ink,m:true}); } }
    K.tx(g,CI.rule,tx0+tw/2,Math.min(y1-M.sm*0.6,ty+th+M.sm+4),{s:M.sm,c:C.accent,w:600,mw:tw});
    if(!M.ph) K.tx(g,G.gen,x1,ty-8,{s:M.sm,c:C.muted,a:"right"});
  }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.fl=0; st.src=2; st.ng1=0; st.ng2=0; st.av=st.ang||0; st.an=1; st.lr=0; st.tp=0; },
    onSet:function(st,k){ if(k==="pre"&&test==="leakdown"){ /* presets choose the fault path */ } },
    calc:function(st){ if(test==="leakdown") st.pcyl=pc(st); if(test==="plugs"&&st.lr!==st.rot){ st.lr=st.rot||0; st.an=st.rot?0:1; } },
    step:function(st,dt){ st.fl+=dt; if(test==="leakdown"){ st.ng1=ez(st.ng1,st.pin,dt,3); st.ng2=ez(st.ng2,st.pcyl,dt,2.2); }
      if(test==="borescope") st.av=ez(st.av,st.ang,dt,4); if(test==="plugs") st.an=Math.min(1,st.an+dt*0.7); },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(test==="borescope") dScope(g,W,H,st,C,M); else if(test==="plugs") dPlugs(g,W,H,st,C,M); else dLeak(g,W,H,st,C,M); },
    ro:function(st){
      if(test==="leakdown"){ var sh=(st.pin-st.pcyl)/st.pin*100, small=sh<6, s=st.src|0;
        return [[CI.pin,nf(st.pin)+" psi"],[CI.rIn,nf(st.pcyl)+" psi"],[CI.rSh,nf(sh)+" %"],[CI.rWh,small?CI.tight:[CI.hx,CI.hi,CI.hb][s]],[CI.rCa,small?"—":[CI.cx,CI.ci,CI.cr][s]]]; }
      if(test==="borescope"){ var ar=Math.min(3,Math.floor(st.ang/25)); return [[CI.rAr,CI.A[ar]],[CI.rFi,st.marks?CI.badF[ar]:CI.okF[ar]],[CI.rNx,st.marks?CI.nx1:CI.nx0]]; }
      var kd=st.kind|0, r=[[CI.rK,CI.K[kd]+" · "+CI.Kd[kd]],[CI.rLo,CI.Kc[kd]],[CI.rWhere,CI.Kw[kd]],[CI.rRu,CI.rule],[CI.rN,nf(st.rot||0)]];
      return r; }
  };
};

/* =====================================================================================================================
   3. mag_runup — P={mode:"mag"|"mag_check"|"eis"|"troubleshoot"|"runup"}. Run-up RPM and magneto-drop limits are not verified: the
   RPM needle has no numbers and every drop is qualitative. Checklist lines are short generic labels, not the handbook list.
   ===================================================================================================================== */
var MG={c1:a("مغناطيسان وشمعتان لكل أسطوانة","Two magnetos, two plugs per cylinder"),c2:a("فحص المغانيط قبل الإقلاع","The magneto check before takeoff"),
 c3:a("الإشعال الإلكتروني","Electronic ignition"),c4:a("شجرة تشخيص التشغيل","Run-up troubleshooting tree"),c5:a("فحص ما قبل الإقلاع","Before-takeoff check"),
 key:a("موضع المفتاح","Switch position"),plead:a("سلك أرضي مقطوع (الأيمن)","Broken ground lead (right)"),ml:a("المغناطيس الأيسر","Left magneto"),mr:a("المغناطيس الأيمن","Right magneto"),
 gnd:a("مؤرَّض","Grounded"),hot:a("غير مؤرَّض: المروحة حيّة","Not grounded: the propeller is live"),pl:a("السلك الأرضي","Ground lead"),sw:a("مفتاح الإشعال","Ignition switch"),
 both:a("الاثنان","Both"),left:a("الأيسر","Left"),right:a("الأيمن","Right"),fire2:a("شمعتان في كل أسطوانة","Two plugs in every cylinder"),fire1:a("كل أسطوانة بشمعة واحدة","One plug in every cylinder"),
 fire0:a("لا شرارة","No spark"),rMag:a("المغناطيس العامل","Magneto firing"),rPl:a("الشمعات التي تشتعل","Plugs firing"),rCnt:a("المغناطيسان · الشمعات لكل أسطوانة","Magnetos · plugs per cylinder"),
 spring:a("نابض يعيده إلى BOTH","Spring returns it to BOTH"),start:a("بادئ التشغيل","Starter"),
 f0:a("طبيعي","Normal"),f1:a("لا هبوط على R","No drop on R"),f2:a("هبوط كبير وخشونة على L","Big drop and roughness on L"),
 d0:a("لا تغيير","No change"),d1:a("انخفاض صغير","Small drop"),d2:a("لا انخفاض","No drop"),d3:a("انخفاض كبير مع خشونة","Big drop with roughness"),
 m0:a("كل مغناطيس يعمل وحده","Each magneto works on its own"),m1:a("سلك أرضي للأيسر مقطوع: لا تقلع","Left ground lead broken: do not take off"),m2:a("شمعة متسخة في جهة L: لا تقلع","Fouled plug on the L side: do not take off"),
 rDrop:a("تغيّر الدورات","RPM change"),rpm:a("الدورات","RPM"),seqT:a("BOTH ← R ← BOTH ← L ← BOTH","BOTH → R → BOTH → L → BOTH"),
 sens:a("حساس موضع المرفق","Crank position sensor"),mod:a("وحدة الإشعال","Ignition module"),coil:a("الملف","Coil"),plug:a("الشمعة","Plug"),bus:a("ناقل الطائرة","Aircraft bus"),
 bak:a("الاحتياط: حسب التصميم","Backup: per design"),busLost:a("انقطاع كهرباء الطائرة","Aircraft power lost"),erpm:a("دورات المحرك","Engine RPM"),
 adv:a("تقديم التوقيت (نسبي)","Timing advance (relative)"),magT:a("توقيت المغناطيس ثابت","Magneto timing is fixed"),tdc:a("النقطة الميتة العليا","Top dead centre"),
 rSrc:a("مصدر الطاقة","Power source"),rAdv:a("تقديم التوقيت","Timing advance"),rCmp:a("مقارنة بالمغناطيس","Compared with a magneto"),rChk:a("فحص الإشعال قبل الإقلاع","Ignition check before takeoff"),
 aLo:a("قليل","Small"),aMd:a("متوسط","Medium"),aHi:a("كبير","Large"),cmpT:a("الإلكتروني يقدّم التوقيت مع الدورات","Electronic advances timing with RPM"),chkT:a("طريقته في POH الطائرة","Its method is in the aircraft POH"),
 sym:a("عَرَض العطل","Symptom"),M:[a("صف العرض","Describe the symptom"),a("اجمع البيانات","Gather the data"),a("قسّم الأنظمة","Split the systems"),a("غيّر شيئاً واحداً","Change one thing")],
 MS:[a("الوصف","Describe"),a("البيانات","Data"),a("الأنظمة","Systems"),a("التغيير","Change")],
 SY:[a("الإشعال","Ignition"),a("الوقود","Fuel"),a("السحب","Induction"),a("الحالة الميكانيكية","Mechanical condition")],
 rSy:a("النظام","System"),rCa:a("الأسباب المحتملة","Likely causes"),rStep:a("خطوة الطريقة","Method step"),easy:a("ابدأ بالأرجح والأسهل","Start with the likeliest and easiest"),
 S:[a("المكان: المقدمة نحو الريح","Place: nose into the wind"),a("الفرامل مضغوطة","Brakes held"),a("أدوات التحكم حرة وصحيحة","Controls free and correct"),
    a("الوقود والخليط والموازنة","Fuel, mixture and trim"),a("رفع الدورات وفحص المغانيط","Run-up and magneto check"),a("الزيت والمولد والتنبيهات","Oil, alternator and alerts"),
    a("الخمول سلس","Smooth idle"),a("الراديو والقلابات والطيار الآلي","Radios, flaps and autopilot"),a("إحاطة الإقلاع","Takeoff briefing")],
 wind:a("الريح","Wind"),wash:a("تيار المروحة خلفك","Propeller blast behind you"),abort:a("متى تلغي الإقلاع؟","When will you abort?"),smallEven:a("هبوط صغير متقارب = طبيعي","Small, even drop = normal"),
 rS:a("البند","Item"),self:a("المغناطيس يولّد طاقته بنفسه","A magneto makes its own power"),live:a("عامل المروحة على أنها حية","Treat the propeller as live"),rN:a("الخطوة","Step"),gauges:a("في الأخضر","In the green"),gaugesOk:a("✓ في الأخضر","✓ In the green")};
var MGSY=[{s:a("خشونة على مغناطيس واحد","Rough on one magneto"),d:a("أي مغناطيس؟ أي أسطوانة؟","Which magneto? Which cylinder?"),sys:[0],c:[a("شمعة متسخة","Fouled plug"),a("سلك إشعال تالف","Damaged ignition lead"),a("المغناطيس نفسه","The magneto itself")]},
 {s:a("لا هبوط عند اختيار مغناطيس","No drop on one magneto"),d:a("على R أم L أم كليهما؟","On R, on L, or both?"),sys:[0],c:[a("سلك أرضي مقطوع","Broken ground lead"),a("عطل في المفتاح","Switch fault"),a("التوقيت","Timing")]},
 {s:a("دورات ثابتة منخفضة","Low static RPM"),d:a("قارنها بالقيمة المعتمدة","Compare with the approved value"),sys:[2,0,3],c:[a("مرشح الهواء أو الباب البديل","Air filter or alternate door"),a("المغناطيسان","The magnetos"),a("انضغاط الأسطوانات","Cylinder compression")]},
 {s:a("خمول خشن يتحسن بالدورات","Rough idle, better with RPM"),d:a("حرارة العادم لكل أسطوانة","Exhaust temperature per cylinder"),sys:[2,1],c:[a("تسرب هواء في السحب","Induction air leak"),a("فوهة حقن مسدودة جزئياً","Partly clogged nozzle")]}];

/* the key switch, as seen on the panel: positions around the top, the key points at the selected one (angle eased in st) */
function keyDial(g,cx,cy,r,labels,ang,C,M,sel){ var n=labels.length, i;
  g.save(); g.beginPath(); g.arc(cx,cy,r,0,PI2); g.fillStyle=K.surf(C,0.12); g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.45); g.lineWidth=1.4; g.stroke(); g.restore();
  for(i=0;i<n;i++){ var an=(-80+160*i/(n-1))*DEG-PI/2, on=i===sel;
    line(g,[[cx+Math.cos(an)*r*0.82,cy+Math.sin(an)*r*0.82],[cx+Math.cos(an)*r,cy+Math.sin(an)*r]],on?C.accent:C.muted,on?2:1);
    K.tx(g,labels[i],cx+Math.cos(an)*(r+11),cy+Math.sin(an)*(r+9),{s:8.5,c:on?C.accent:C.muted,w:on?700:500,m:true}); }
  var ka=ang*DEG-PI/2; g.save(); g.translate(cx,cy); g.rotate(ka+PI/2); g.fillStyle=K.mix(C.panel,C.ink,0.65); K.rr(g,-r*0.16,-r*0.78,r*0.32,r*1.2,r*0.12); g.fill();
  g.fillStyle=C.accent; g.beginPath(); g.arc(0,-r*0.6,r*0.08,0,PI2); g.fill(); g.restore(); }

LAB.mag_runup=function(P){
  P=P||{}; var mode=["mag","mag_check","eis","troubleshoot","runup"].indexOf(P.mode)>=0?P.mode:"mag";
  var pf=K.fact("ignition.positions"), POS=pf?String(pf.value).split(/\s*\/\s*/):["OFF","R","L","BOTH","START"];
  function pi(n){ var i=POS.indexOf(n); return i<0?0:i; }
  var nmag=K.num("ignition.magnetos"), ppc=K.num("ignition.plugs_per_cylinder");
  var FOUR=["OFF","R","L","BOTH"], SEQ=["BOTH","R","BOTH","L","BOTH"];
  function posAng(name){ var i=pi(name); return -80+160*i/Math.max(1,POS.length-1); }
  var ctl=[], tog=[], pre=[], act=null;
  if(mode==="mag"){ ctl=[{k:"key",ar:MG.key,min:0,max:3,step:1,v:3,f:function(v){ return FOUR[v|0]; }}]; tog=[{k:"plead",ar:MG.plead,v:false}]; }
  else if(mode==="mag_check"){ pre=[{ar:MG.f0,set:{flt:0,i:0}},{ar:MG.f1,set:{flt:1,i:0}},{ar:MG.f2,set:{flt:2,i:0}}]; act={ar:G.next,fn:function(st){ st.i=(st.i+1)%5; }}; }
  else if(mode==="eis"){ ctl=[{k:"rpm",ar:MG.erpm,min:10,max:100,step:5,v:40,f:function(v){ return nf(v)+" %"; }}]; tog=[{k:"lost",ar:MG.busLost,v:false}]; }
  else if(mode==="troubleshoot"){ ctl=[{k:"sym",ar:MG.sym,min:0,max:3,step:1,v:0,f:function(v){ return MGSY[v|0].s; }}]; act={ar:G.next,fn:function(st){ st.i=(st.i+1)%4; }}; }
  else act={ar:G.next,fn:function(st){ st.i=(st.i+1)%MG.S.length; }};
  function firing(st){ var p=FOUR[st.key|0], L=p==="L"||p==="BOTH", R=p==="R"||p==="BOTH"||!!st.plead; return [L,R]; }
  function chkFire(st,i){ var p=SEQ[i], L=p!=="R", R=p!=="L"; if(st.flt===1&&p==="R") L=true; return [L,R]; }
  function drop(st,i){ var p=SEQ[i]; if(p==="BOTH") return 0; if(p==="R") return st.flt===1?0:0.22; return st.flt===2?0.78:0.27; }

  /* ---- mag: the two magnetos, harness and plugs; the switch grounds a magneto through its ground lead ---- */
  function dMag(g,W,H,st,C,M){
    var f=firing(st), p=FOUR[st.key|0], hot=st.plead&&!(p==="R"||p==="BOTH");
    var hd=head(g,W,C,M,MG.c1,MG.key+": "+p+(hot?" · "+MG.hot:""),{line:hot?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0, cL=C.ctrl, cR=C.gear;
    var sr=Math.min(ht*0.16,wd*0.07,30), sx=x1-sr-24, sy=y0+ht*0.5;
    var mxx=x0+wd*(M.ph?0.54:0.56), mR=Math.min(ht*0.13,wd*0.055,26), my=[y0+ht*0.24,y0+ht*0.74];
    var ex=x0+wd*0.24, cw=Math.min(wd*0.1,ht*0.22), chh=Math.min(ht*0.17,26), gapY=Math.max(chh*1.3,ht*0.28);
    var ecy=y0+ht*0.5;
    box(g,ex-cw*0.42,ecy-gapY*0.95,cw*0.84,gapY*1.9,C,C.struct,{r:8,fill:K.surf(C,0.08)});
    var PL=[];  /* plug positions [x,y,mag,cyl] */
    for(var k=0;k<4;k++){ var side=k%2?1:-1, row=k<2?-1:1, cx=ex+side*(cw*0.42+cw*0.6), cy=ecy+row*gapY*0.5;
      box(g,cx-cw*0.6,cy-chh/2,cw*1.2,chh,C,C.struct,{r:3,fill:K.mix(C.panel,C.struct,0.22)});
      var px=cx+side*cw*0.5; PL.push([px,cy-chh*0.28,0,k]); PL.push([px,cy+chh*0.28,1,k]); }
    function ctrl(q,m){ return [(mxx-mR+q[0])/2+(q[0]<ex?-cw*0.5:0),Math.min(my[m],q[1])-ht*0.12]; }
    PL.forEach(function(q){ var m=q[2], col=m?cR:cL, on=f[m], c=ctrl(q,m); g.save(); g.strokeStyle=K.alpha(col,on?0.7:0.22); g.lineWidth=1.3; g.beginPath(); g.moveTo(mxx-mR,my[m]);
      g.quadraticCurveTo(c[0],c[1],q[0],q[1]); g.stroke(); g.restore(); });
    /* sparks travel to each plug of a magneto in turn (firing order drawn generically) */
    [0,1].forEach(function(m){ var col=m?cR:cL; if(!f[m]) return; var ph=st.fl*2.2+m*0.5, j=Math.floor(ph)%4, u=ph-Math.floor(ph), q=PL[[0,6,2,4][j]+m], c=ctrl(q,m);
      var t=u, bx=(1-t)*(1-t)*(mxx-mR)+2*(1-t)*t*c[0]+t*t*q[0], by=(1-t)*(1-t)*my[m]+2*(1-t)*t*c[1]+t*t*q[1];
      dot(g,bx,by,2.6,col); if(u>0.8) spark(g,q[0]+(q[0]<ex?-4:4),q[1],8,C,(u-0.8)*5); });
    PL.forEach(function(q){ dot(g,q[0],q[1],3.2,q[2]?cR:cL); });
    if(!M.ph) K.tx(g,MG.fire2,ex,ecy+gapY*0.95+M.sm,{s:M.sm,c:C.muted,mw:cw*3.6});
    /* magnetos with a spinning magnet */
    [0,1].forEach(function(m){ var col=m?cR:cL, cy=my[m]; g.save(); g.beginPath(); g.arc(mxx,cy,mR,0,PI2); g.fillStyle=K.mix(C.panel,col,0.2); g.fill(); g.strokeStyle=f[m]?col:K.mix(C.panel,col,0.5); g.lineWidth=f[m]?2:1.2; g.stroke();
      g.translate(mxx,cy); g.rotate(st.fl*6*(m?-1:1)); g.fillStyle=C.power; g.fillRect(-mR*0.6,-mR*0.16,mR*0.6,mR*0.32); g.fillStyle=C.ctrl; g.fillRect(0,-mR*0.16,mR*0.6,mR*0.32); g.restore();
      K.tx(g,m?MG.mr:MG.ml,mxx-mR*0.4,cy+mR+M.sm*0.85,{s:M.sm,c:f[m]?col:C.muted,w:600,a:"left",mw:sx-sr-mxx-4}); });
    /* the switch and the two ground leads: a grounded magneto does not spark */
    keyDial(g,sx,sy,sr,POS,st.ka,C,M,pi(p)); K.tx(g,MG.sw,sx,sy+sr+M.sm*0.9,{s:M.sm,c:C.muted,mw:sr*2+40});
    if(!M.ph) K.tx(g,"START: "+MG.spring,sx,sy+sr+M.sm*2.2,{s:8.5,c:C.muted,mw:(x1-sx)*2});
    [0,1].forEach(function(m){ var grounded=!f[m], broken=m===1&&st.plead, col=broken?C.power:grounded?C.hyd:K.mix(C.panel,C.ink,0.3), cy=my[m];
      var ax=mxx+mR, bx2=sx-sr-12, pts=[[ax,cy],[bx2,cy],[sx-sr*0.7,sy+(m?0.5:-0.5)*sr]];
      line(g,pts,col,grounded||broken?2:1.2,grounded?null:[4,3]);
      var midx=(ax+bx2)/2;
      if(broken){ g.save(); g.fillStyle=C.panel; g.fillRect(midx-6,cy-5,12,10); g.restore(); K.tx(g,"✕",midx,cy,{s:11,c:C.power,w:700}); }
      if(grounded&&!broken) K.tx(g,MG.gnd,midx,cy-8,{s:8.5,c:C.hyd,w:600,mw:bx2-ax}); else if(broken) K.tx(g,MG.pl,midx,cy-10,{s:8.5,c:C.power,mw:bx2-ax}); });
    if(hot) K.ping(g,ex,ecy,Math.min(14,cw*0.4),st.fl,C.power);
  }

  /* ---- mag check: BOTH -> R -> BOTH -> L -> BOTH with a needle and a trace (no numbers) ---- */
  function dCheck(g,W,H,st,C,M){
    var i=st.i|0, p=SEQ[i], dr=drop(st,i), bad=st.flt>0&&(dr===0&&p==="R"||dr>0.5);
    var hd=head(g,W,C,M,MG.c2,MG.key+": "+p+" · "+(p==="BOTH"?MG.d0:dr===0?MG.d2:dr>0.5?MG.d3:MG.d1),{line:bad?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0;
    var sr=Math.min(ht*0.18,wd*0.08,28), sx=x1-sr-24, sy=y0+sr+12;
    keyDial(g,sx,sy,sr,POS,st.ka,C,M,pi(p));
    var dR=Math.max(18,Math.min(ht*0.28,wd*0.11,(y1-sy-sr-16)/2)), dx=Math.min(sx,x1-dR-2), dy=y1-dR-2;
    var jit=(st.flt===2&&p==="L")?Math.sin(st.fl*23)*2.2+Math.sin(st.fl*37)*1.4:0;
    K.dial(g,dx,dy,dR,C,{min:0,max:100,v:st.nd+jit,major:25,minor:12.5,a0:150,a1:390,title:MG.rpm});
    /* trace: one segment per switch position */
    var cx0=x0+4, cx1=Math.min(sx-sr-30,dx-dR-12), cy0=y0+8, cy1=y1-M.sm*2-6, X=function(s){ return cx0+(cx1-cx0)*s/5; }, Y=function(v){ return cy0+(cy1-cy0)*(1-(v-10)/90); };
    panel(g,cx0,cy0,cx1-cx0,cy1-cy0,C,0.03);
    for(var s=0;s<5;s++){ K.tx(g,SEQ[s],X(s+0.5),cy1+M.sm*0.9,{s:8.5,c:s===i?C.accent:C.muted,w:s===i?700:500,m:true});
      if(s<5) line(g,[[X(s),cy0],[X(s),cy1]],K.alpha(C.line,0.8),1,[2,3]); }
    var pts=[], lv=90; for(s=0;s<=i;s++){ var tv=90-drop(st,s)*55, xa=X(s)+3, xb=X(s+1)-3;
      if(s<i){ pts.push([xa,Y(lv)]); pts.push([xa+4,Y(tv)]); pts.push([xb,Y(tv)]); lv=tv; }
      else { pts.push([xa,Y(lv)]); pts.push([xa+(xb-xa)*Math.min(1,st.tw),Y(st.nd)]); } }
    for(s=i+1;s<5;s++){ var gv=Y(90-drop(st,s)*55); line(g,[[X(s)+3,gv],[X(s+1)-3,gv]],K.alpha(C.ink,0.22),1.4,[3,4]); }
    line(g,pts,C.accent,2.2); var lp=pts[pts.length-1]; dot(g,lp[0],lp[1],3.5,C.accent);
    K.tx(g,G.rel,cx0+6,cy0+M.sm*0.9,{s:8.5,c:C.muted,a:"left"});
    /* plugs firing: four cylinders, two plugs each (left-magneto plug, right-magneto plug) */
    var f=chkFire(st,i), py=cy1-12; for(var k=0;k<4;k++){ var qx=cx1-16-k*24; box(g,qx-9,py-7,18,14,C,C.struct,{r:3}); dot(g,qx-4,py,2.6,f[0]?C.ctrl:K.surf(C,0.2)); dot(g,qx+4,py,2.6,f[1]?C.gear:K.surf(C,0.2)); }
    if(!M.ph) K.tx(g,MG.rPl,cx1-16-3*24-14,py,{s:8.5,c:C.muted,a:"right",mw:cx1-cx0-120});
  }

  /* ---- electronic ignition: sensor -> module -> coil -> plug, timing advance grows with RPM; where its power comes from ---- */
  function dEis(g,W,H,st,C,M){
    var lvl=st.rpm<40?MG.aLo:st.rpm<75?MG.aMd:MG.aHi, lost=!!st.lost;
    var hd=head(g,W,C,M,MG.c3,lost?MG.busLost+" · "+MG.bak:MG.rAdv+": "+lvl+" · "+G.rel,{line:lost?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, y1=H-M.pad, ht=y1-y0;
    var bw=Math.min(wd*0.36,170), bh=Math.min(ht*0.17,30), cy=y0+ht*0.44, R=Math.min(ht*0.17,wd*0.075), wx=x0+R+4;
    var mx=x0+wd*0.42, kx=x0+wd*0.66, px=x1-14, mw2=Math.min(wd*0.25,124), kw=Math.min(wd*0.13,70);
    /* power: aircraft bus or the backup */
    var ty=y0+bh*0.5;
    box(g,mx-bw-4,ty-bh/2,bw,bh,C,C.sys,{t:MG.bus,s:8.5,dash:lost?[3,3]:null,fill:lost?K.surf(C,0.04):null,tc:lost?C.muted:C.ink});
    box(g,mx+4,ty-bh/2,bw,bh,C,C.fuel,{t:MG.bak,s:8.5,on:lost});
    var feed=lost?[[mx+4+bw*0.3,ty+bh/2],[mx+mw2*0.25,cy-bh/2]]:[[mx-4-bw*0.3,ty+bh/2],[mx-mw2*0.25,cy-bh/2]];
    line(g,feed,lost?C.fuel:C.sys,2); tokens(g,feed,st.fl,2,2.2,lost?C.fuel:C.sys,26);
    if(lost) K.tx(g,"✕",mx-4-bw*0.3,ty+bh/2+8,{s:11,c:C.power,w:700});
    /* trigger wheel with teeth and the sensor */
    g.save(); g.translate(wx,cy); g.rotate(st.fl*st.rpm*0.06); g.fillStyle=K.mix(C.panel,C.struct,0.3); g.strokeStyle=K.mix(C.panel,C.struct,0.9); var gp=gearPath(R,18); g.fill(gp); g.stroke(gp); g.restore();
    dot(g,wx,cy,3,C.ink); box(g,wx+R+3,cy-6,14,12,C,C.sys,{r:3});
    box(g,mx-mw2/2,cy-bh/2,mw2,bh,C,C.sys,{on:true,t:MG.mod,s:M.sm});
    box(g,kx-kw/2,cy-bh/2,kw,bh,C,C.sys,{t:MG.coil,s:M.sm});
    var c1=[[wx+R+17,cy],[mx-mw2/2,cy]], c2=[[mx+mw2/2,cy],[kx-kw/2,cy]], c3=[[kx+kw/2,cy],[px-6,cy]];
    [c1,c2,c3].forEach(function(q,i){ line(g,q,K.mix(C.panel,C.sys,0.6),2); tokens(g,q,st.fl+i*0.13,2,2.4,i===2?C.accent:C.sys,30+st.rpm*1.2); });
    line(g,[[px-6,cy],[px+4,cy]],K.mix(C.panel,C.ink,0.75),5); spark(g,px+7,cy,7,C,0.5+0.5*Math.sin(st.fl*(4+st.rpm*0.2)));
    K.tx(g,MG.plug,px-2,cy+bh/2+M.sm*0.6,{s:M.sm,c:C.muted}); if(!M.ph) K.tx(g,MG.sens,wx+6,cy+R+M.sm*0.9,{s:M.sm,c:C.muted,mw:(mx-mw2/2-x0)*1.6});
    /* timing advance: spark point before top dead centre; magneto reference fixed */
    var gr=Math.max(16,Math.min(ht*0.36-14,wd*0.12)), gx=kx, gy=y1-2, adv=12+st.rpm*0.5;
    g.save(); g.strokeStyle=C.line; g.lineWidth=1.2; g.beginPath(); g.arc(gx,gy,gr,PI,PI*2); g.stroke(); g.restore();
    line(g,[[gx,gy],[gx,gy-gr-3]],C.ink,1.4); K.tx(g,"TDC",gx,gy-gr-9,{s:8.5,c:C.muted,m:true});
    var am=(-90-32)*DEG, ae=(-90-adv)*DEG;
    var mc=K.mix(C.panel,C.ink,0.6);
    line(g,[[gx,gy],[gx+Math.cos(am)*gr,gy+Math.sin(am)*gr]],mc,1.8,[4,3]);
    line(g,[[gx,gy],[gx+Math.cos(ae)*gr,gy+Math.sin(ae)*gr]],C.accent,2.4); dot(g,gx+Math.cos(ae)*gr,gy+Math.sin(ae)*gr,3,C.accent);
    var lx=gx-gr-12, lw2=lx-x0-24;
    line(g,[[lx-14,gy-gr*0.62],[lx,gy-gr*0.62]],C.accent,2.4); K.tx(g,MG.adv,lx-18,gy-gr*0.62,{s:M.sm,c:C.accent,a:"right",mw:lw2});
    line(g,[[lx-14,gy-gr*0.2],[lx,gy-gr*0.2]],mc,1.8,[4,3]); K.tx(g,MG.magT,lx-18,gy-gr*0.2,{s:M.sm,c:C.muted,a:"right",mw:lw2});
  }

  /* ---- troubleshoot: method steps, symptom -> data -> systems -> causes ---- */
  function dTree(g,W,H,st,C,M){
    var S=MGSY[st.sym|0], i=st.i|0, hd=head(g,W,C,M,MG.c4,(i+1)+" / 4 · "+MG.M[i]);
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, y1=H-M.pad, ht=y1-y0;
    /* method strip, right to left (short names) */
    var mw=wd/4, sh=Math.min(20,ht*0.13); for(var k=0;k<4;k++){ var bx=x1-mw*(k+1)+2; box(g,bx,y0,mw-4,sh,C,k<=i?C.accent:C.struct,{on:k===i,t:(k+1)+" "+MG.MS[k],s:8.5,tc:k<=i?C.ink:C.muted}); }
    var top=y0+sh+6, rh=(y1-top)/4, nh=Math.min(rh*0.62,26), nodeW=Math.min(wd*0.66,280), cxm=x0+wd/2;
    var yS=top+rh*0.5, yD=top+rh*1.5, ySy=top+rh*2.5, yC=top+rh*3.5, ink=K.mix(C.panel,C.ink,0.4), gh=K.alpha(C.ink,0.14);
    function ghost(x,y,w){ box(g,x,y-nh/2,w,nh,C,C.struct,{dash:[3,3],fill:K.surf(C,0.03),t:"?",s:M.sm,tc:C.muted}); }
    box(g,cxm-nodeW/2,yS-nh/2,nodeW,nh,C,C.power,{on:i===0,t:S.s,s:M.sm});
    line(g,[[cxm,yS+nh/2],[cxm,yD-nh/2]],i>=1?ink:gh,1.4);
    var dtx=S.d+((st.sym|0)===2&&ft("engine.static_rpm")?" · "+ft("engine.static_rpm"):"");
    if(i>=1) box(g,cxm-nodeW/2,yD-nh/2,nodeW,nh,C,C.ctrl,{on:i===1,t:dtx,s:M.sm}); else ghost(cxm-nodeW/2,yD,nodeW);
    var sw2=wd/4, sxs=[]; for(k=0;k<4;k++){ var on=i>=2&&S.sys.indexOf(k)>=0, sx=x1-sw2*(k+0.5); sxs.push(sx); line(g,[[cxm,yD+nh/2],[sx,ySy-nh/2]],on?K.alpha(C.ink,0.45):gh,1);
      box(g,sx-sw2/2+3,ySy-nh/2,sw2-6,nh,C,on?C.accent:C.struct,{on:on&&i===2,t:MG.SY[k],s:8.5,tc:on?C.ink:C.muted,fill:on?null:K.surf(C,0.03),dash:i>=2?null:[3,3]}); }
    var cn=S.c.length, cw=wd/cn, s0=sxs[S.sys[0]];
    for(k=0;k<cn;k++){ var cx=x1-cw*(k+0.5); line(g,[[s0,ySy+nh/2],[cx,yC-nh/2]],i>=3?K.alpha(C.ink,0.3):gh,1);
      if(i>=3) box(g,cx-cw/2+3,yC-nh/2,cw-6,nh,C,k===0?C.hyd:C.struct,{on:k===0,t:S.c[k],s:8.5}); else ghost(cx-cw/2+3,yC,cw-6); }
    if(i>=3&&!M.ph&&yC+nh/2+M.sm<y1+4) K.tx(g,MG.easy,x1-cw*0.5,Math.min(y1-4,yC+nh/2+M.sm*0.8),{s:8.5,c:C.hyd,mw:cw});
    var path=[[cxm,yS]]; if(i>=1) path.push([cxm,yD]); if(i>=2) path.push([s0,ySy]); if(i>=3) path.push([x1-cw*0.5,yC]);
    if(path.length>1) tokens(g,path,st.fl,2,3,C.accent,50);
    var cur=path[path.length-1]; K.ping(g,cur[0]+(i===0||i===1?nodeW/2:0)-(i===0||i===1?10:0),cur[1]-(i>=2?nh/2:0),8,st.fl,C.accent);
  }

  /* ---- runup: the 172 outline responds to each checklist line ---- */
  var RUNHI=[[],["main_wheel_tire","wheel_fairing"],["elevator","rudder","aileron"],["fuel_tank","elevator_trim_tab"],["engine_io360","magnetos"],["engine_io360","alternator_belt"],["engine_io360"],["wing_flaps"],[]];
  function dRun(g,W,H,st,C,M){
    var i=st.i|0, hd=head(g,W,C,M,MG.c5,MG.S[i]);
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, y1=H-M.pad, ht=y1-y0, lw=M.ph?wd*0.46:wd*0.4, ax1=x1-lw-10;
    var box2={x:x0,y:y0+8,w:ax1-x0,h:ht-26}, T=K.acFit("side",box2,{});
    if(T){ var hi={}, pulse=0.5+0.5*Math.sin(st.fl*4), c=T.g, gy=T.Y(c.gy), k; RUNHI[i].forEach(function(id){ hi[id]=C.accent; });
      var pr=K.pc(T,"propeller"), pb=K.pb(T,"propeller"), tl=T.X(c.bb[2]);
      /* propeller blast streams aft, past the tail (drawn under the aircraft) */
      if(pr){ var bl=i===4?1:0.55; for(k=0;k<3;k++){ var yy=pr[1]+(k-1)*pb[3]*0.28; K.flow(g,[[pr[0]+6,yy],[tl,yy+(k-1)*pb[3]*0.12],[ax1,yy+(k-1)*pb[3]*0.25]],st.fl,K.alpha(C.power,0.3+0.3*bl),1.6,{dash:7,gap:9,v:40+60*bl}); } }
      var xr=i===3||i===4||i===5; K.ac(g,T,C,{hi:hi,int:xr,keep:RUNHI[i],ha:0.25+0.4*pulse});
      line(g,[[x0,gy],[ax1,gy]],K.mix(C.panel,C.ink,0.35),1.2);
      if(pr){ g.save(); g.fillStyle=K.alpha(C.ink,0.12); g.beginPath(); g.ellipse(pr[0],pr[1],3,pb[3]/2,0,0,PI2); g.fill(); g.restore();
        var sp=i===4?11:i===6?3:5; for(k=0;k<2;k++){ var yb=pr[1]+Math.sin(st.fl*sp+k*PI)*pb[3]/2; line(g,[[pr[0]-1,pr[1]],[pr[0]+1,yb]],K.mix(C.panel,C.ink,0.6),2); } }
      if(i===0&&pr){ var aw=Math.min(50,(ax1-x0)*0.13); for(k=0;k<3;k++){ var wy=y0+18+k*13, off=md(st.fl*34+k*29,Math.max(20,(ax1-x0)*0.42)); K.arrow(g,x0+off,wy,x0+off+aw,wy,C.ctrl,1.6,6); }
        K.tx(g,MG.wind,x0+2,y0+5,{s:M.sm,c:C.ctrl,a:"left"});
        K.tx(g,MG.wash,ax1,Math.min(y1-4,gy+M.sm),{s:M.sm,c:C.power,a:"right",mw:ax1-x0}); }
      if(i===1){ var mw=K.pc(T,"main_wheel_tire"); if(mw) K.ping(g,mw[0],mw[1],9,st.fl,C.accent); }
      if(i===2){ var el=K.pc(T,"elevator"); if(el) K.ping(g,el[0],el[1],8,st.fl,C.accent); }
      if(i===4&&pr){ var seq=SEQ[Math.floor(st.fl/1.2)%5]; K.plate(g,seq,pr[0]+30,y0+14,C,{s:M.sm,m:true,line:C.accent,c:C.accent}); K.tx(g,MG.smallEven,(x0+ax1)/2,Math.min(y1-4,gy+M.sm),{s:M.sm,c:C.hyd,mw:ax1-x0}); }
      if(i===5) K.tx(g,MG.gaugesOk,(x0+ax1)/2,Math.min(y1-4,gy+M.sm),{s:M.sm,c:C.hyd});
      if(i===8){ K.arrow(g,T.X(c.bb[0])-4,gy+6,x0+2,gy+6,C.accent,2,8); K.tx(g,MG.abort,(x0+ax1)/2,y0+10,{s:M.sm,c:C.power,w:600,mw:ax1-x0}); } }
    var n=MG.S.length, rows=M.ph?5:n, rh=Math.min(22,(ht-4)/rows); steps(g,MG.S,i,x1-lw,x1,y0+2,rh,C,M,{max:rows});
    K.dots(g,n,i,x1-lw/2,y1-3,C,{gap:Math.min(11,lw/n)});
  }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:[],
    init:function(st){ st.fl=0; st.i=0; st.flt=st.flt||0; st.ka=posAng(mode==="mag"?FOUR[st.key|0]:"BOTH"); st.nd=90; st.tw=0; st.li=-1; },
    calc:function(st){ st.i=st.i|0; if(mode==="mag_check"&&st.li!==st.i){ st.li=st.i; st.tw=0; } },
    step:function(st,dt){ st.fl+=dt; var tgt=mode==="mag"?posAng(FOUR[st.key|0]):posAng(SEQ[st.i|0]); st.ka=ez(st.ka,tgt,dt,7);
      if(mode==="mag_check"){ st.nd=ez(st.nd,90-drop(st,st.i|0)*55,dt,2.5); st.tw=Math.min(1,st.tw+dt*0.6); } },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(mode==="mag_check") dCheck(g,W,H,st,C,M); else if(mode==="eis") dEis(g,W,H,st,C,M); else if(mode==="troubleshoot") dTree(g,W,H,st,C,M); else if(mode==="runup") dRun(g,W,H,st,C,M); else dMag(g,W,H,st,C,M); },
    ro:function(st){ var r;
      if(mode==="mag"){ var f=firing(st), p=FOUR[st.key|0], hot=st.plead&&!(p==="R"||p==="BOTH");
        r=[[MG.key,p],[MG.rMag,f[0]&&f[1]?MG.both:f[0]?MG.left:f[1]?MG.right:G.none],[MG.rPl,f[0]&&f[1]?MG.fire2:f[0]||f[1]?MG.fire1:MG.fire0]];
        if(nmag!=null&&ppc!=null) r.push([MG.rCnt,nf(nmag)+" · "+nf(ppc)]); if(hot) r.push([G.warn,MG.hot]); return r; }
      if(mode==="mag_check"){ var i=st.i|0, q=SEQ[i], d=drop(st,i), ff=chkFire(st,i);
        return [[MG.key,q],[MG.rMag,ff[0]&&ff[1]?MG.both:ff[0]?MG.left:MG.right],[MG.rDrop,q==="BOTH"?MG.d0:d===0?MG.d2:d>0.5?MG.d3:MG.d1],[G.meaning,[MG.m0,MG.m1,MG.m2][st.flt|0]],[G.state,G.poh]]; }
      if(mode==="eis") return [[MG.rSrc,st.lost?MG.bak:MG.bus],[MG.rAdv,(st.rpm<40?MG.aLo:st.rpm<75?MG.aMd:MG.aHi)+" · "+G.rel],[MG.rCmp,st.lost?MG.self:MG.cmpT],[MG.rChk,MG.chkT],[G.warn,MG.live]];
      if(mode==="troubleshoot"){ var S=MGSY[st.sym|0], j=st.i|0; r=[[MG.sym,S.s],[MG.rStep,(j+1)+" / 4 · "+MG.M[j]]];
        r.push([MG.rSy,j>=2?S.sys.map(function(k){ return MG.SY[k]; }).join("، "):"—"]); r.push([MG.rCa,j>=3?S.c.join("، "):"—"]); return r; }
      var k=st.i|0; return [[MG.rN,(k+1)+" / "+MG.S.length],[MG.rS,MG.S[k]],[G.state,G.poh]]; }
  };
};

/* =====================================================================================================================
   4. induction — P={type:"carb"|"alt_air"|"mixture"|"ice"}. The carburettor belongs to the older 172N/P (O-320); the 172S is
   injected and has an alternate air door instead. Curves are generic (no temperatures); the only aircraft numbers are the verified
   alternate-air power loss, the filter interval and the rated power.
   ===================================================================================================================== */
var IN={c1:a("المكربن في 172N/P الأقدم","The carburettor on the older 172N/P"),c2:a("هواء السحب في 172S","Induction air on the 172S"),
 c3:a("الخانق والخليط","Throttle and mixture"),c4:a("جليد المكربن","Carburettor ice"),
 thr:a("الخانق","Throttle"),mix:a("الخليط","Mixture"),heat:a("تسخين المكربن","Carburettor heat"),
 ven:a("الاختناق","Venturi"),noz:a("فوهة الوقود","Fuel nozzle"),bowl:a("حجرة العوامة","Float chamber"),flt:a("العوامة","Float"),
 tv:a("صمام الخانق","Throttle valve"),toCyl:a("إلى الأسطوانات","To the cylinders"),grav:a("من الخزانين بالجاذبية","From the tanks by gravity"),
 cold:a("هواء مُرشَّح","Filtered air"),hot:a("هواء يسخن حول العادم","Hot air from around the exhaust"),
 rSuc:a("انخفاض الضغط في الاختناق","Pressure drop in the venturi"),rFuel:a("تدفق الوقود","Fuel flow"),rAir:a("مصدر الهواء","Air source"),rMix:a("الخليط","Mixture"),
 rich:a("غني","Rich"),lean:a("فقير","Lean"),cut:a("قطع الوقود","Fuel cut-off"),best:a("قريب من أفضل قدرة","Near best power"),
 hotLoss:a("هواء أقل كثافة: قدرة أقل قليلاً","Less dense air: a little less power"),
 /* alt air */
 inl:a("مدخل الغطاء","Cowling inlet"),filt:a("مرشح الهواء","Air filter"),abox:a("صندوق الهواء","Air box"),door:a("الباب البديل","Alternate door"),
 fcu:a("وحدة الوقود والهواء","Fuel/air control unit"),cowl:a("هواء من داخل الغطاء","Air from inside the cowling"),
 clog:a("انسداد المرشح","Filter blockage"),dust:a("بيئة مغبرة","Dusty conditions"),pClean:a("مرشح نظيف","Clean filter"),pDust:a("مرشح متسخ","Dirty filter"),pIce:a("مرشح متجمد","Iced-over filter"),
 rFilt:a("المرشح","Filter"),rDoor:a("الباب البديل","Alternate door"),rLoss:a("نقص القدرة بكامل الخانق (تقريباً)","Power loss at full throttle (about)"),rInt:a("استبدال المرشح","Filter replacement"),
 fOk:a("يمر الهواء بسهولة","Air passes easily"),fPart:a("مسدود جزئياً","Partly blocked"),fBlk:a("مسدود","Blocked"),
 dOpen:a("مفتوح بالشفط","Open by suction"),dShut:a("مغلق بنابض","Closed by a spring"),intT:a("حسب الحالة وبحد أقصى","On condition, at most"),
 wear:a("الغبار يُبلي الأسطوانات","Dust wears the cylinders"),caught:a("الغبار يعلق في المرشح","Dust is caught in the filter"),
 /* mixture */
 alt:a("الارتفاع","Altitude"),pSea:a("إقلاع عند سطح البحر","Takeoff at sea level"),pHigh:a("مطار مرتفع بخليط غني","High airport, rich mixture"),pCru:a("طيران مستوٍ بعد الإفقار","Cruise, leaned"),
 egt:a("حرارة العادم","Exhaust temperature"),pw:a("القدرة","Power"),peak:a("القمة","Peak"),richSide:a("الجانب الغني","Rich side"),leanSide:a("الجانب الفقير","Lean side"),
 rSig:a("كثافة الهواء النسبية σ","Relative air density σ"),rLam:a("نسبة الهواء إلى الوقود (نسبي)","Air to fuel ratio (relative)"),rEgt:a("حرارة العادم (نسبي)","Exhaust temperature (relative)"),
 rPw:a("القدرة من المقننة","Power of rated"),rated:a("المقننة","Rated"),det:a("خطر احتراق انفجاري: قدرة عالية وخليط فقير","Detonation risk: high power, lean mixture"),
 tooRich:a("غني جداً: دورات أقل وخشونة","Too rich: lower RPM and roughness"),tooLean:a("فقير جداً: قدرة تنقص وخشونة","Too lean: power falls and roughness"),ok:a("مناسب","Suitable"),
 leanW:a("فقير ← غني","Lean → rich"),pohLean:a("الإفقار بطريقة POH","Lean by the POH method"),
 /* ice */
 hum:a("الرطوبة","Humidity"),oat:a("حرارة الهواء الخارجي","Outside air temperature"),s172:a("محرك 172S بالحقن","172S injected engine"),
 rRisk:a("احتمال الجليد","Icing likelihood"),rSign:a("أول علامة","First sign"),rFix:a("العلاج","Remedy"),
 sign:a("نقص الدورات ثم خشونة","RPM drop, then roughness"),fix:a("تسخين المكربن كاملاً","Full carburettor heat"),
 noCarb:a("لا مكربن: الباب البديل يفتح وحده","No carburettor: the alternate door opens by itself"),filtIce:a("ثلج أو جليد على المرشح","Snow or ice on the filter"),
 cooling:a("تبخر الوقود وانخفاض الضغط يبردان الهواء","Fuel evaporation and the pressure drop cool the air"),melt:a("الجليد يذوب: خشونة مؤقتة","Ice melting: brief roughness"),
 iceW:a("جليد","Ice"),rpmT:a("الدورات","RPM"),hiR:a("كبير","High"),mdR:a("متوسط","Moderate"),loR:a("قليل","Low"),
 lowPw:a("القدرة المنخفضة تزيد الاحتمال","Low power raises the likelihood")};

/* the venturi profile, normalised: width along the throat (0 bottom .. 1 top) and an inverse-time table so particles speed up in the
   narrow part (continuity: speed ~ 1 / width) */
function venW(f){ return f<0.3?1:f<0.47?1-0.45*(f-0.3)/0.17:f<0.62?0.55+0.45*(f-0.47)/0.15:1; }
var VINV=(function(){ var n=48, cum=[0], i; for(i=1;i<=n;i++) cum.push(cum[i-1]+venW((i-0.5)/n)); var tot=cum[n], inv=[], j=0;
  for(i=0;i<=n;i++){ var u=i/n*tot; while(j<n&&cum[j+1]<u) j++; var f=(j+(u-cum[j])/((cum[j+1]-cum[j])||1))/n; inv.push(Math.min(1,f)); } return inv; })();
function venF(u){ var n=VINV.length-1, x=cl(u,0,1)*n, i=Math.floor(x); if(i>=n) return 1; return VINV[i]+(VINV[i+1]-VINV[i])*(x-i); }

/* labels in a column at x (left-aligned; o.a "right" for right-aligned), each with a dotted leader to its anchor; pushed apart so they
   never overlap and kept between ya and yb. items [[text, ax, ay, colour?]] */
function labCol(g,items,x,ya,yb,C,M,o){ o=o||{}; var s=o.s||M.sm, gap=s+(o.gap||5), n=items.length, ys=[], idx=[], i, y;
  for(i=0;i<n;i++) idx.push(i); idx.sort(function(p,q){ return items[p][2]-items[q][2]; });
  y=ya; for(i=0;i<n;i++){ y=Math.max(y,items[idx[i]][2]); ys[idx[i]]=y; y+=gap; }
  y=yb; for(i=n-1;i>=0;i--){ if(ys[idx[i]]>y) ys[idx[i]]=y; y=ys[idx[i]]-gap; }
  for(i=0;i<n;i++){ var it=items[i], r=o.a==="right"; lead(g,it[1],it[2],r?x+3:x-3,ys[i],K.alpha(C.ink,0.32));
    K.tx(g,it[0],x,ys[i],{s:s,c:it[3]||C.muted,a:r?"right":"left",mw:o.mw||80}); } }

LAB.induction=function(P){
  P=P||{}; var type=["carb","alt_air","mixture","ice"].indexOf(P.type)>=0?P.type:"carb";
  var ctl=[], tog=[], pre=[], onSet=null;
  if(type==="carb"){ ctl=[{k:"thr",ar:IN.thr,min:0,max:100,step:5,v:60,f:function(v){ return nf(v)+" %"; }},{k:"mix",ar:IN.mix,min:0,max:100,step:5,v:100,f:function(v){ return v<=0?IN.cut:nf(v)+" %"; }}];
    tog=[{k:"heat",ar:IN.heat,v:false}]; }
  else if(type==="alt_air"){ ctl=[{k:"clog",ar:IN.clog,min:0,max:100,step:5,v:10,f:function(v){ return nf(v)+" %"; }}]; tog=[{k:"dust",ar:IN.dust,v:true}];
    pre=[{ar:IN.pClean,set:{clog:5}},{ar:IN.pDust,set:{clog:55}},{ar:IN.pIce,set:{clog:100}}]; }
  else if(type==="mixture"){ ctl=[{k:"thr",ar:IN.thr,min:20,max:100,step:5,v:100,f:function(v){ return nf(v)+" %"; }},{k:"mix",ar:IN.mix,min:30,max:100,step:1,v:100,f:function(v){ return nf(v)+" %"; }},
      {k:"alt",ar:IN.alt,min:0,max:12000,step:500,v:0,f:function(v){ return nf(v)+" ft"; }}];
    pre=[{ar:IN.pSea,set:{thr:100,mix:100,alt:0}},{ar:IN.pHigh,set:{thr:100,mix:100,alt:6000}},{ar:IN.pCru,set:{thr:75,mix:"lean",alt:8000}}];
    onSet=function(st){ if(st.mix==="lean"){ var s=sig(st.alt); st.mix=Math.round(cl(0.75*s/0.9*100,30,100)); } }; }
  else { ctl=[{k:"hum",ar:IN.hum,min:0,max:100,step:5,v:80,f:function(v){ return nf(v)+" %"; }},{k:"oat",ar:IN.oat,min:-15,max:35,step:1,v:12,f:function(v){ return nf(v)+" °C"; }},
      {k:"thr",ar:IN.thr,min:20,max:100,step:5,v:40,f:function(v){ return nf(v)+" %"; }}];
    tog=[{k:"heat",ar:IN.heat,v:false},{k:"s172",ar:IN.s172,v:false}]; }

  /* ISA density ratio from pressure altitude in ft (troposphere) */
  function sig(h){ return Math.pow(1-6.8756e-6*h,4.2559); }
  function lam(st){ return 0.75*sig(st.alt)/cl(st.mix/100,0.05,1); }
  function pf(L){ var d=L-0.87; return Math.exp(-d*d/(d<0?0.11:0.06)); }           /* generic power factor, best power rich of peak */
  function ef(L){ var d=L-1; return cl(1-d*d/(d<0?0.2:0.3),0.12,1); }                 /* generic EGT shape, peak at stoichiometric */
  function mixPow(st){ return sig(st.alt)*(0.15+0.85*st.thr/100)*pf(lam(st)); }
  function risk(st){ if(st.s172) return 0; var t=(st.oat-8)/17, r=sm(35,90,st.hum)*Math.exp(-t*t)*(1.15-0.6*st.thr/100); return cl(r,0,1); }
  function rTxt(r){ return r>0.55?IN.hiR:r>0.25?IN.mdR:IN.loR; }

  /* ---- the float carburettor (updraft), shared by carb and ice ---- */
  function carbDraw(g,x,y,w,h,st,C,M,thr,mix,heat,ice){
    var cx=x+w*0.36, wt=Math.min(w*0.22,h*0.3), yb=y+h, yt=y, yV=y+h*(1-0.545), sw=Math.max(7,wt*0.18), wallC=K.mix(C.panel,C.struct,0.45);
    function half(f){ return wt*venW(f)/2; }
    /* walls */
    [-1,1].forEach(function(sd){ g.save(); g.beginPath(); g.moveTo(cx+sd*(wt/2+sw),yb); for(var i=0;i<=24;i++){ var f=i/24; g.lineTo(cx+sd*half(f),yb-f*h); } g.lineTo(cx+sd*(wt/2+sw),yt); g.closePath();
      g.fillStyle=wallC; g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.5); g.lineWidth=1; g.stroke(); g.restore(); });
    /* cold air in the venturi (blue tint grows with suction) */
    var suc=Math.pow(thr,1.3);
    g.save(); g.fillStyle=K.alpha(C.ctrl,0.08+0.18*suc); g.beginPath(); g.moveTo(cx-half(0.3),yb-h*0.3); for(var i=6;i<=16;i++){ var f=0.3+0.4*(i-6)/10; g.lineTo(cx-half(f),yb-f*h); }
    for(i=16;i>=6;i--){ f=0.3+0.4*(i-6)/10; g.lineTo(cx+half(f),yb-f*h); } g.closePath(); g.fill(); g.restore();
    /* ice on the walls near the venturi and the throttle valve */
    if(ice>0.02){ g.save(); g.fillStyle=K.alpha("#DCEFFF",0.92); g.strokeStyle=K.alpha("#7FB2D9",0.9); g.lineWidth=1;
      [-1,1].forEach(function(sd){ g.beginPath(); var f0=0.42, f1=0.78, d=wt*0.3*ice; g.moveTo(cx+sd*half(f0),yb-f0*h);
        for(var j=0;j<=8;j++){ var ff=f0+(f1-f0)*j/8, bump=d*(0.6+0.4*Math.sin(j*1.7)); g.lineTo(cx+sd*(half(ff)-bump),yb-ff*h); } g.lineTo(cx+sd*half(f1),yb-f1*h); g.closePath(); g.fill(); g.stroke(); }); g.restore(); }
    /* air particles */
    var n=22, v=0.18+0.9*thr; for(var k=0;k<n;k++){ var u=md(st.fl*v*0.55+k/n,1), f2=venF(u), hw=half(f2)*0.8, lx=((k*0.618)%1-0.5)*2*hw*(1-ice*0.5);
      dot(g,cx+lx,yb-f2*h,1.7,heat?K.mix(C.power,C.ink,0.2):C.ctrl,0.8); }
    /* fuel nozzle from the float chamber into the venturi; droplets with the mixture */
    var bx=cx+wt/2+sw+6, bw=Math.min(w*0.3,h*0.42), bt=y+h*0.42, bb=y+h*0.86, lvl=bt+(bb-bt)*0.42+Math.sin(st.fl*2.3)*1.2;
    box(g,bx,bt,bw,bb-bt,C,C.struct,{r:5,fill:K.surf(C,0.07)});
    g.save(); g.fillStyle=K.alpha(C.fuel,0.45); g.fillRect(bx+1.5,lvl,bw-3,bb-lvl-1.5); g.restore();
    box(g,bx+bw*0.22,lvl-6,bw*0.56,10,C,C.struct,{r:4,fill:K.mix(C.panel,C.struct,0.5)});
    var nzY=yV+2; K.pipe(g,[[bx+bw*0.5,bb-4],[bx+bw*0.5,bb+6],[cx+wt/2+sw*0.5,bb+6],[cx+wt/2+sw*0.5,nzY],[cx+2,nzY],[cx+2,nzY-6]],C,C.fuel,3.2,mix>0?st.fl:null,{v:10+30*thr*mix,empty:mix<=0});
    var mvx=cx+wt/2+sw+(bx+bw*0.5-cx-wt/2-sw)*0.5, mvy=bb+6; g.save(); g.fillStyle=C.panel; g.strokeStyle=C.power; g.lineWidth=1.6; g.beginPath(); g.arc(mvx,mvy,5,0,PI2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(mvx-4*Math.cos(mix*PI/2),mvy-4*Math.sin(mix*PI/2)); g.lineTo(mvx+4*Math.cos(mix*PI/2),mvy+4*Math.sin(mix*PI/2)); g.stroke(); g.restore();
    if(mix>0&&thr>0.02){ var nd=Math.round(4+10*thr*mix); for(k=0;k<nd;k++){ var uu=md(st.fl*(0.4+thr)*0.8+k/nd,1), yy=nzY-6-uu*(nzY-6-y-h*0.08), sp=(((k*0.37)%1)-0.5)*wt*0.5*uu;
      dot(g,cx+2+sp,yy,1.5,C.fuel,0.85*(1-uu*0.6)); } }
    K.pipe(g,[[bx+bw*0.7,bt-14],[bx+bw*0.7,bt]],C,C.fuel,3,st.fl,{v:8});
    /* throttle valve */
    var ty=y+h*0.24, an=thr*80*DEG, tl=wt*0.5, px=Math.cos(an)*tl*0.96, py=Math.sin(an)*tl*0.96;   /* closed = across the throat, open = edge-on */
    line(g,[[cx-px,ty+py],[cx+px,ty-py]],C.ink,2.6); dot(g,cx,ty,2.6,C.ink);
    /* air box below with the carb-heat flap */
    var abY=yb, abH=Math.min(h*0.2,26), abW=wt*2.6; box(g,cx-abW/2,abY,abW,abH,C,C.struct,{r:4,fill:K.surf(C,0.06)});
    var fa=heat?-35:35; line(g,[[cx,abY+abH*0.9],[cx+Math.sin(fa*DEG)*abH*0.8,abY+abH*0.9-Math.cos(fa*DEG)*abH*0.8]],C.ink,2);
    K.flow(g,[[cx-abW/2-14,abY+abH*0.55],[cx-wt*0.2,abY+abH*0.55],[cx-wt*0.2,abY-2]],st.fl,heat?K.alpha(C.ctrl,0.25):C.ctrl,1.6,{v:20+40*thr});
    K.flow(g,[[cx+abW/2+14,abY+abH*0.55],[cx+wt*0.2,abY+abH*0.55],[cx+wt*0.2,abY-2]],st.fl,heat?C.power:K.alpha(C.power,0.2),1.6,{v:20+40*thr});
    return {cx:cx,wt:wt,yV:yV,ty:ty,bx:bx,bw:bw,bt:bt,bb:bb,abY:abY,abH:abH,abW:abW,sw:sw,nzY:nzY,mvx:mvx,mvy:mvy};
  }

  function dCarb(g,W,H,st,C,M){
    var thr=st.thr/100, mix=st.mix/100;
    var hd=head(g,W,C,M,IN.c1+" · "+G.gen,IN.rSuc+": "+(thr<0.3?G.low:thr<0.7?IN.mdR:G.high)+" · "+G.rel);
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0, abH=Math.min(ht*0.2,26);
    var bxw=Math.min(wd*(M.ph?0.6:0.42),ht*1.2), bx0=x0+(M.ph?wd*0.04:wd*0.05);
    var R=carbDraw(g,bx0,y0+12,bxw,ht-abH-28,st,C,M,thr,mix,st.heat,0);
    K.tx(g,IN.toCyl,R.cx,y0+5,{s:8.5,c:C.muted,mw:R.wt*3});
    var lx=R.bx+R.bw+12, lw=M.ph?x1-lx:Math.min(150,x1-lx);
    var items=[[IN.grav,R.bx+R.bw*0.7,R.bt-12,C.fuel],[IN.bowl,R.bx+R.bw,R.bt+8],[IN.flt,R.bx+R.bw*0.78,(R.bt+R.bb)/2]];
    if(M.ph){ items.push([IN.tv,R.cx+R.wt*0.45,R.ty]); items.push([IN.ven,R.cx+R.wt*0.3,R.yV]); }
    else { items.push([IN.noz,R.cx+4,R.nzY-6]); items.push([IN.mix,R.mvx,R.mvy+4]);
      var lx2=R.cx-R.wt/2-R.sw-10; labCol(g,[[IN.tv,R.cx-R.wt*0.4,R.ty],[IN.ven,R.cx-R.wt*0.27,R.yV]],lx2,y0+8,R.abY,C,M,{a:"right",mw:lx2-x0}); }
    labCol(g,items,lx,y0+8,R.abY+R.abH,C,M,{mw:lw,s:M.ph?8.5:M.sm});
    var aby=R.abY+R.abH+M.sm*0.9; K.tx(g,IN.cold,R.cx-5,aby,{s:8.5,c:st.heat?C.muted:C.ctrl,a:"right",mw:R.cx-x0-6});
    K.tx(g,IN.hot,R.cx+5,aby,{s:8.5,c:st.heat?C.power:C.muted,a:"left",mw:x1-R.cx-8});
    /* desktop: the three quantities as bars (relative, from the sliders) */
    var px=lx+lw+16; if(!M.ph&&x1-px>120){ var bw=x1-px, by=y0+ht*0.18, rows=[[IN.rSuc,thr*thr,C.ctrl],[IN.rFuel,thr*mix,C.fuel],[IN.rMix,mix<=0?0:cl(mix,0,1),mix<0.75?C.power:C.hyd]];
      rows.forEach(function(q,i){ var yy=by+i*44; K.tx(g,q[0],x1,yy,{s:M.sm,c:C.muted,a:"right",mw:bw}); bar(g,px,yy+9,bw,9,q[1],q[2],C); });
      K.tx(g,mix<=0?IN.cut:mix<0.75?IN.lean:IN.rich,x1,by+3*44,{s:M.sm,c:C.ink,a:"right",w:600,mw:bw});
      if(st.heat) K.tx(g,IN.hotLoss,x1,by+3*44+18,{s:8.5,c:C.power,a:"right",mw:bw}); K.tx(g,G.rel,px,by+3*44,{s:8.5,c:C.muted,a:"left"}); }
  }

  /* ---- 172S induction: inlet -> filter -> air box (alternate door) -> fuel/air unit -> cylinders ---- */
  function dAlt(g,W,H,st,C,M){
    var clog=st.clog/100, dO=sm(0.55,0.88,clog), hd=head(g,W,C,M,IN.c2,IN.rDoor+": "+(dO>0.05?IN.dOpen:IN.dShut),{line:dO>0.05?C.fuel:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0;
    var dy=y0+ht*0.56, dh=Math.min(ht*0.3,54), fx=x0+wd*0.24, fw=Math.max(14,wd*0.05), abx=fx+fw+wd*0.04, abw=wd*0.24, ux=abx+abw+wd*0.05, uw=wd*0.12;
    var flowA=1-0.85*clog*(1-dO), q=0.35+0.65*Math.max(flowA,0.2);
    /* duct: inlet (front of the lower cowling, left = forward) */
    K.pipe(g,[[x0+2,dy],[fx,dy]],C,C.ctrl,dh*0.5,st.fl,{v:30*q*(1-clog*0.8)});
    K.tx(g,IN.inl,x0+2,dy+dh*0.5+M.sm*0.4,{s:8.5,c:C.muted,a:"left",mw:fx-x0});
    /* filter with pleats; dust caught */
    box(g,fx,dy-dh*0.75,fw,dh*1.5,C,C.struct,{r:3,fill:K.mix(C.panel,"#C9B48A",0.25+0.5*clog)});
    for(var k=1;k<6;k++){ var yy=dy-dh*0.75+dh*1.5*k/6; line(g,[[fx+2,yy],[fx+fw-2,yy+dh*0.12]],K.alpha(C.ink,0.25),1); }
    if(clog>0.85){ g.save(); g.fillStyle=K.alpha("#DCEFFF",0.85); K.rr(g,fx-3,dy-dh*0.75,5,dh*1.5,2); g.fill(); g.restore(); }
    if(st.dust){ for(k=0;k<9;k++){ var u=md(st.fl*0.5+k/9,1), xx=x0+4+(fx-x0-4)*u, yk=dy+((k*0.53)%1-0.5)*dh*0.4; dot(g,Math.min(xx,fx-2),yk,2.3,"#7A5A30",0.95); } }
    K.tx(g,IN.filt,fx+fw/2,dy-dh*0.75-M.sm*0.7,{s:M.sm,c:C.ink,mw:wd*0.22});
    /* air box with the door on its top */
    box(g,abx,dy-dh*0.6,abw,dh*1.2,C,C.struct,{r:6,fill:K.surf(C,0.06)});
    K.pipe(g,[[fx+fw,dy],[abx,dy]],C,C.ctrl,dh*0.4,st.fl,{v:30*q*flowA});
    var hx=abx+abw*0.3, hy=dy-dh*0.6, dl=abw*0.32, da=dO*55*DEG;
    g.save(); g.fillStyle=C.panel; g.fillRect(hx-1,hy-2,dl+2,4); g.restore();
    line(g,[[hx,hy],[hx+Math.cos(da)*dl,hy+Math.sin(da)*dl]],dO>0.05?C.fuel:C.ink,2.6); dot(g,hx,hy,2.4,C.ink);
    K.tx(g,IN.door,hx+dl/2,hy-M.sm*0.9,{s:M.sm,c:dO>0.05?C.fuel:C.muted,mw:abw*1.2});
    if(dO>0.05){ K.flow(g,[[hx+dl*0.5,y0+10],[hx+dl*0.5,hy-4],[hx+dl*0.7,dy]],st.fl,K.mix(C.power,C.fuel,0.4),2,{v:30*dO});
      K.tx(g,IN.cowl,hx+dl*0.5+8,y0+8,{s:8.5,c:C.power,a:"left",mw:x1-hx-dl*0.5-12}); }
    K.tx(g,IN.abox,abx+abw/2,dy+dh*0.6+M.sm*0.8,{s:M.sm,c:C.muted,mw:abw});
    /* fuel/air unit and the intake to the cylinders */
    K.pipe(g,[[abx+abw,dy],[ux,dy]],C,C.ctrl,dh*0.4,st.fl,{v:30*q});
    box(g,ux,dy-dh*0.5,uw,dh,C,C.fuel,{r:5});
    K.tx(g,IN.fcu,ux+uw/2,dy+dh*0.5+M.sm*0.8,{s:8.5,c:C.muted,mw:uw*1.8});
    var cx=ux+uw+wd*0.06, cyl=[]; for(k=0;k<4;k++) cyl.push(dy-dh*0.9+k*(dh*0.6));
    K.tx(g,IN.toCyl,x1,cyl[0]-14,{s:8.5,c:C.muted,a:"right",mw:x1-cx});
    for(k=0;k<4;k++){ var px=Math.min(x1-16,cx+wd*0.05); K.pipe(g,[[ux+uw,dy],[cx,dy],[cx,cyl[k]],[px,cyl[k]]],C,C.ctrl,3,st.fl,{v:24*q});
      box(g,px,cyl[k]-6,Math.max(12,x1-px-2),12,C,C.struct,{r:3}); }
    /* power bar: full throttle power with the door closed / open (relative, the verified loss) */
    var loss=K.num("induction.alt_air_power_loss"), pw=1-(loss!=null?loss/100:0.1)*dO-0.25*clog*(1-dO);
    var by=y0+4, bw=Math.min(wd*0.3,170), bxx=x1-bw; K.tx(g,IN.pw+(K.ft("engine.power")?" · "+IN.rated+": "+K.ft("engine.power"):""),x1,by+4,{s:8.5,c:C.muted,a:"right",mw:bw+60});
    bar(g,bxx,by+12,bw,8,pw,dO>0.05?C.fuel:C.hyd,C);
    if(st.dust&&!M.ph) K.tx(g,dO>0.05?IN.wear:IN.caught,x0+2,y0+6,{s:8.5,c:dO>0.05?C.power:C.muted,a:"left",mw:hx-x0-10});
  }

  /* ---- mixture: generic EGT and power curves, the operating point moves with the sliders ---- */
  function dMix(g,W,H,st,C,M){
    var L=lam(st), Lp=st.lp, pwr=mixPow(st), det=st.thr>=75&&L>0.97&&L<1.25, rough=L<0.62||L>1.3;
    var hd=head(g,W,C,M,IN.c3+" · "+G.gen,det?IN.det:rough?(L<0.62?IN.tooRich:IN.tooLean):IN.rPw+": "+nf(pwr*100)+" %",{line:det||rough?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0;
    var lvW=M.ph?0:Math.min(wd*0.18,110), cx0=x0+lvW+(lvW?14:20), cx1=x1-8, cy0=y0+12, cy1=y1-M.sm*2.2;
    panel(g,cx0,cy0,cx1-cx0,cy1-cy0,C,0.03);
    /* x = mixture lever position (lean at left .. rich at right); curves for this altitude and throttle */
    function X(m){ return cx0+8+(cx1-cx0-16)*(m-0.3)/0.7; } var s=sig(st.alt), th=0.15+0.85*st.thr/100, e=[], p=[], mm;
    for(var k=0;k<=56;k++){ mm=0.3+0.7*k/56; var l2=0.75*s/mm; e.push([X(mm),cy1-6-(cy1-cy0-18)*ef(l2)*0.92]); p.push([X(mm),cy1-6-(cy1-cy0-18)*s*th*pf(l2)]); }
    line(g,e,K.mix(C.power,C.fuel,0.35),2); line(g,p,C.hyd,2.2);
    var mPk=0.75*s; if(mPk>=0.3&&mPk<=1){ line(g,[[X(mPk),cy0+4],[X(mPk),cy1-4]],K.alpha(C.ink,0.3),1,[3,3]); K.tx(g,IN.peak,X(mPk),cy0+10,{s:8.5,c:C.muted}); }
    var cm=cl(st.mxv,0.3,1), l3=0.75*s/cm, ex=X(cm), ey=cy1-6-(cy1-cy0-18)*ef(l3)*0.92, py2=cy1-6-(cy1-cy0-18)*s*th*pf(l3);
    K.flow(g,[[ex,cy1-4],[ex,cy0+4]],st.fl,K.alpha(C.accent,0.6),1.4,{dash:4,gap:5,v:22}); dot(g,ex,ey,4,K.mix(C.power,C.fuel,0.35)); dot(g,ex,py2,4.5,C.hyd); ring(g,ex,py2,7+2*Math.sin(st.fl*4),C.hyd,1.2);
    K.tx(g,IN.egt,cx0+10,cy0+10,{s:8.5,c:K.mix(C.power,C.fuel,0.35),a:"left",mw:(cx1-cx0)*0.4}); K.tx(g,IN.pw,cx0+10,cy0+22,{s:8.5,c:C.hyd,a:"left",mw:(cx1-cx0)*0.4});
    K.tx(g,IN.rich,cx1-4,cy1+M.sm*0.9,{s:8.5,c:C.muted,a:"right"}); K.tx(g,IN.lean,cx0+4,cy1+M.sm*0.9,{s:8.5,c:C.muted,a:"left"});
    K.tx(g,G.rel,cx1-6,cy0+10,{s:8.5,c:C.muted,a:"right"});
    /* a cylinder firing at this mixture (upper left of the chart, where the curves are low) */
    if(cy1-cy0>110){ var gx=cx0+18, gw=Math.min(34,(cx1-cx0)*0.08), gh2=gw*1.3, gy=cy0+34, rpm=4+st.thr*0.1, ph=st.fl*rpm, pp=0.5+0.5*Math.cos(ph);
      box(g,gx,gy,gw,gh2,C,C.struct,{r:3,fill:K.surf(C,0.06)});
      var fl2=md(ph,PI2)<0.9?1-md(ph,PI2)/0.9:0, fc=l3<0.8?C.fuel:l3>1.1?C.ctrl:C.power;
      if(fl2>0){ g.save(); g.globalAlpha=fl2*Math.min(1,st.thr/60); g.fillStyle=fc; g.fillRect(gx+2,gy+2,gw-4,gh2*0.28*(0.4+pp*0.6)); g.restore(); }
      g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.45); g.fillRect(gx+2,gy+gh2*(0.3+0.4*(1-pp)),gw-4,gh2*0.2); g.restore(); }
    /* lever quadrant: throttle (black knob) and mixture (red knob); forward = up */
    if(lvW){ var qx=x0+lvW*0.3, qx2=x0+lvW*0.72, qt=cy0+28, qb=cy1-16;
      [[qx,st.thr/100,K.mix(C.ink,C.panel,0.15),IN.thr],[qx2,(st.mxv-0.3)/0.7,C.power,IN.mix]].forEach(function(q){ g.save(); g.fillStyle=K.surf(C,0.12); K.rr(g,q[0]-3,qt,6,qb-qt,3); g.fill(); g.restore();
        var ky=qb-(qb-qt)*cl(q[1],0,1); dot(g,q[0],ky,7,q[2]); ring(g,q[0],ky,7,K.mix(C.panel,C.ink,0.5),1); K.tx(g,q[3],q[0],qb+12,{s:8.5,c:C.muted,mw:lvW*0.48}); });
      K.tx(g,G.fwd,(qx+qx2)/2,cy0+8,{s:8.5,c:C.muted,mw:lvW}); }
  }

  /* ---- carburettor ice: ice grows in the venturi when the conditions allow; heat melts it (RPM dips, roughness, then recovers) ---- */
  function dIce(g,W,H,st,C,M){
    var r=risk(st), x0=M.pad, x1=W-M.pad, wd=x1-x0;
    if(st.s172){ var hd2=head(g,W,C,M,IN.c4+" · "+IN.s172,IN.noCarb,{line:C.hyd}); var y02=hd2.y0+6, y12=H-M.pad, ht2=y12-y02;
      var dy=y02+ht2*0.5, dh=Math.min(ht2*0.3,40), fx=x0+wd*0.3, abx=fx+wd*0.12, abw=wd*0.3;
      K.pipe(g,[[x0+4,dy],[fx,dy]],C,C.ctrl,dh*0.45,null,{empty:true});
      box(g,fx,dy-dh*0.75,Math.max(14,wd*0.05),dh*1.5,C,C.struct,{r:3,fill:K.alpha("#DCEFFF",0.9)}); K.tx(g,IN.filtIce,fx,dy-dh*0.75-M.sm*0.8,{s:8.5,c:C.ctrl,mw:wd*0.3});
      for(var k=0;k<10;k++){ var u=md(st.fl*0.35+k/10,1); dot(g,x0+4+(fx-x0-6)*u,dy-dh*0.3+((k*0.61)%1)*dh*0.6,2,"#FFFFFF",0.9*(1-u*0.3)); }
      box(g,abx,dy-dh*0.6,abw,dh*1.2,C,C.struct,{r:6,fill:K.surf(C,0.06)}); var hx=abx+abw*0.3, hy=dy-dh*0.6, dl=abw*0.32;
      line(g,[[hx,hy],[hx+Math.cos(50*DEG)*dl,hy+Math.sin(50*DEG)*dl]],C.fuel,2.6); dot(g,hx,hy,2.4,C.ink);
      K.flow(g,[[hx+dl*0.5,y02+6],[hx+dl*0.5,hy-4],[hx+dl*0.7,dy]],st.fl,C.fuel,2,{v:26}); K.tx(g,IN.door,hx+dl*0.5+6,y02+8,{s:M.sm,c:C.fuel,a:"left",mw:x1-hx-dl});
      K.pipe(g,[[abx+abw,dy],[x1-wd*0.12,dy]],C,C.ctrl,dh*0.4,st.fl,{v:22}); box(g,x1-wd*0.12,dy-dh*0.5,wd*0.12,dh,C,C.fuel,{t:"",r:5});
      K.tx(g,IN.abox,abx+abw/2,dy+dh*0.6+M.sm,{s:M.sm,c:C.muted,mw:abw}); K.tx(g,IN.fcu,x1,dy+dh*0.5+M.sm,{s:8.5,c:C.muted,a:"right",mw:wd*0.3});
      var lt=K.ft("induction.alt_air_power_loss"); if(lt) K.tx(g,IN.rLoss+": "+lt,x1,y12-4,{s:8.5,c:C.fuel,a:"right",mw:wd});
      return; }
    var ice=st.ice, melting=st.heat&&ice>0.03, foc=melting?IN.melt:ice>0.25?IN.sign:IN.rRisk+": "+rTxt(r);
    var hd=head(g,W,C,M,IN.c4+" · 172N/P",foc,{line:ice>0.25||melting?C.power:C.accent});
    var y0=hd.y0+4, y1=H-M.pad, ht=y1-y0, abH=Math.min(ht*0.2,26);
    var bxw=Math.min(wd*(M.ph?0.6:0.46),ht*1.25);
    var R=carbDraw(g,x0+wd*0.04,y0+12,bxw,ht-abH-28,st,C,M,st.thr/100,1,st.heat,ice);
    K.tx(g,IN.toCyl,R.cx,y0+5,{s:8.5,c:C.muted,mw:R.wt*3});
    if(ice>0.05) { var lx=R.cx-R.wt/2-R.sw-6; K.tx(g,IN.iceW,lx,R.yV-6,{s:M.sm,c:C.ctrl,a:"right",w:600,mw:lx-x0}); }
    /* tach without numbers: needle falls with ice, dips with heat (less dense air), shakes while melting */
    var tR=Math.max(18,Math.min(ht*0.24,wd*0.11)), tx=x1-tR-6, ty=y0+tR+10, rough=melting?Math.sin(st.fl*31)*2.5+Math.sin(st.fl*19)*2:ice>0.6?Math.sin(st.fl*23)*1.6:0;
    var need=20+60*(st.thr/100)*(1-0.7*ice)-(st.heat?5:0)+rough;
    K.dial(g,tx,ty,tR,C,{min:0,max:100,v:need,major:25,minor:12.5,title:IN.rpmT});
    /* likelihood meter and the remedy */
    var mx0=R.bx+R.bw+18, mw=x1-mx0, my=ty+tR+M.sm*2;
    if(mw>70){ K.tx(g,IN.rRisk,x1,my,{s:M.sm,c:C.muted,a:"right",mw:mw}); bar(g,x1-Math.min(mw,150),my+9,Math.min(mw,150),8,r,r>0.55?C.power:r>0.25?C.fuel:C.hyd,C);
      if(!M.ph){ K.tx(g,IN.cooling,x1,my+30,{s:8.5,c:C.muted,a:"right",mw:mw}); K.tx(g,IN.lowPw,x1,my+44,{s:8.5,c:C.muted,a:"right",mw:mw});
        K.tx(g,IN.rFix+": "+IN.fix,x1,my+58,{s:8.5,c:st.heat?C.hyd:C.ink,a:"right",w:600,mw:mw}); } }
    K.tx(g,IN.hot,R.cx+R.abW/2+4,R.abY+R.abH+M.sm*0.9,{s:8.5,c:st.heat?C.power:C.muted,a:"left",mw:x1-R.cx-R.abW/2-6});
  }

  return {
    ctl:ctl, tog:tog, pre:pre, onSet:onSet,
    eq:type==="mixture"?["σ = (1 − 6.876e-6 · h)^4.256","λ = 0.75 · σ ÷ mix"]:type==="carb"?["Δp = ½ · ρ · v²","A₁ · v₁ = A₂ · v₂"]:[],
    init:function(st){ st.fl=0; st.ice=0; st.mxv=st.mix!=null?st.mix/100:1; st.lp=1; },
    calc:function(st){ if(type==="mixture"&&typeof st.mix!=="number") st.mix=100; },
    step:function(st,dt){ st.fl+=dt;
      if(type==="mixture") st.mxv=ez(st.mxv,st.mix/100,dt,5);
      if(type==="ice"){ if(st.heat) st.ice=Math.max(0,st.ice-dt*0.18); else st.ice=Math.min(1,st.ice+dt*0.07*risk(st)); } },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(type==="alt_air") dAlt(g,W,H,st,C,M); else if(type==="mixture") dMix(g,W,H,st,C,M); else if(type==="ice") dIce(g,W,H,st,C,M); else dCarb(g,W,H,st,C,M); },
    ro:function(st){
      if(type==="carb"){ var thr=st.thr/100, mix=st.mix/100;
        return [[IN.rSuc,nf(100*thr*thr)+" % · "+G.rel],[IN.rFuel,mix<=0?IN.cut:nf(100*thr*mix)+" % · "+G.rel],[IN.rMix,mix<=0?IN.cut:mix<0.75?IN.lean:IN.rich],[IN.rAir,st.heat?IN.hot:IN.cold],[G.meaning,st.heat?IN.hotLoss:G.ok]]; }
      if(type==="alt_air"){ var c=st.clog/100, dO=sm(0.55,0.88,c), r=[[IN.rFilt,c<0.3?IN.fOk:c<0.85?IN.fPart:IN.fBlk],[IN.rDoor,dO>0.05?IN.dOpen:IN.dShut]];
        var lt=K.ft("induction.alt_air_power_loss"); if(lt&&dO>0.05) r.push([IN.rLoss,lt]);
        var fi=K.ft("filter.induction_max"); if(fi) r.push([IN.rInt,IN.intT+": "+fi]); r.push([IN.rAir,dO>0.05?IN.cowl:IN.cold]); return r; }
      if(type==="mixture"){ var L=lam(st), det=st.thr>=75&&L>0.97&&L<1.25;
        return [[IN.alt,nf(st.alt)+" ft"],[IN.rSig,nf(sig(st.alt),2)],[IN.rLam,nf(L,2)],[IN.rEgt,nf(100*ef(L))+" %"],[IN.rPw,nf(100*mixPow(st))+" %"],[G.state,det?IN.det:L<0.62?IN.tooRich:L>1.3?IN.tooLean:IN.pohLean]]; }
      if(st.s172) return [[IN.rRisk,"—"],[G.meaning,IN.noCarb],[IN.rLoss,K.ft("induction.alt_air_power_loss")||"—"]];
      var rk=risk(st); return [[IN.rRisk,rTxt(rk)],[IN.rSign,IN.sign],[IN.rFix,IN.fix],[IN.rAir,st.heat?IN.hot:IN.cold]];
    }
  };
};

/* =====================================================================================================================
   5. oil_system — P={view:"circuit"|"analysis"|"limits"|"cooling"}. Gauge marks come only from the verified oil facts; needles move
   with a generic model and never show a number. Element trends are relative (no ppm).
   ===================================================================================================================== */
var OL={c1:a("دائرة الزيت: حوض رطب","The oil circuit: wet sump"),c2:a("المرشح وتحليل الزيت","The filter and oil analysis"),c3:a("حدود ضغط الزيت وحرارته","Oil pressure and temperature limits"),
 c4:a("التبريد بفرق الضغط","Pressure cooling"),
 sump:a("الحوض","Sump"),scr:a("مصفاة الشفط","Suction screen"),pump:a("المضخة","Pump"),rel:a("صمام تنظيم الضغط","Pressure relief valve"),filt:a("المرشح","Filter"),
 fby:a("تجاوز المرشح","Filter bypass"),cool:a("مبرّد الزيت","Oil cooler"),tby:a("صمام التجاوز الحراري","Thermostatic bypass valve"),gal:a("المحامل والممرات","Bearings and galleries"),
 ret:a("العودة بالجاذبية","Return by gravity"),rpm:a("دورات المحرك","Engine RPM"),qty:a("كمية الزيت","Oil quantity"),coldT:a("زيت بارد","Cold oil"),clogT:a("مرشح مسدود","Clogged filter"),
 press:a("الضغط","Pressure"),temp:a("الحرارة","Temperature"),dip:a("مقياس المستوى","Dipstick"),full:a("الحوض ممتلئ","Sump full"),minOp:a("أقل كمية للتشغيل","Minimum to operate"),
 rP:a("ضغط الزيت","Oil pressure"),rQ:a("الكمية","Quantity"),rCool:a("المبرّد","Cooler"),rFilt:a("المرشح","Filter"),rTot:a("مع المرشح","With the filter"),
 inG:a("في الأخضر","In the green"),lowP:a("منخفض","Low"),highP:a("مرتفع","High"),belowMin:a("تحت الحد الأدنى","Below the minimum"),aboveMax:a("فوق الحد الأعلى","Above the maximum"),
 byp:a("الزيت يتجاوز المبرّد","Oil bypasses the cooler"),thru:a("الزيت يمر في المبرّد","Oil goes through the cooler"),fOk:a("كامل التدفق","Full flow"),fBy:a("مفتوح: زيت غير مُرشَّح","Open: unfiltered oil"),
 noRun:a("لا تشغّل المحرك","Do not run the engine"),air:a("المضخة تسحب هواءً","The pump draws air"),relOpen:a("يعيد الزائد إلى الحوض","Returns the excess to the sump"),
 /* analysis */
 mag:a("المغناطيس","Magnet"),samp:a("عدد العينات","Number of samples"),pN:a("بلى طبيعي","Normal wear"),pR:a("حديد يرتفع ببطء","Iron rising slowly"),pJ:a("قفزة مفاجئة","Sudden jump"),
 fe:a("حديدي (فولاذ)","Ferrous (steel)"),al:a("ألمنيوم","Aluminium"),cu:a("برونز أو نحاس","Bronze or copper"),cb:a("كربون","Carbon"),
 spec:a("التحليل الطيفي: جسيمات دقيقة","Spectrometric analysis: fine particles"),fil2:a("المرشح: جسيمات أكبر","Filter: larger particles"),
 trend:a("الاتجاه عبر العينات","Trend across samples"),iron:a("الحديد (نسبي)","Iron (relative)"),alT:a("الألمنيوم (نسبي)","Aluminium (relative)"),
 sticks:a("الحديدي يلتصق بالمغناطيس","Ferrous particles stick to the magnet"),stable:a("مستقر","Stable"),rising:a("يرتفع","Rising"),jump:a("قفزة","Jump"),
 rTr:a("الاتجاه","Trend"),rFe:a("على المغناطيس","On the magnet"),rDec:a("القرار","Decision"),dN:a("استمر وقارن بالعينة القادمة","Carry on and compare with the next sample"),
 dR:a("فحص أقرب حسب صانع المحرك","An earlier check per the engine maker"),dJ:a("أوقف الطائرة: إرشادات صانع المحرك","Ground the aircraft: engine maker guidance"),hrs:a("ساعات المحرك","Engine hours"),
 none:a("لا شيء","None"),few:a("قليل","A few"),many:a("كثير","Many"),
 /* limits */
 rdP:a("قراءة الضغط","Pressure reading"),rdT:a("قراءة الحرارة","Temperature reading"),qN:a("طيران عادي","Normal flight"),qClimb:a("صعود طويل في يوم حار","Long climb on a hot day"),
 qLow:a("ضغط ينخفض وحرارة ترتفع","Pressure falling, temperature rising"),qCold:a("تشغيل بارد","Cold start"),
 zG:a("ضمن المدى","Within range"),zL:a("تحت الحد الأدنى","Below the minimum"),zH:a("فوق الحد الأعلى","Above the maximum"),zN:a("تحت المدى الطبيعي","Below the normal range"),zA:a("فوق المدى الطبيعي","Above the normal range"),
 mOk:a("المحرك سليم على الأرجح","The engine is probably fine"),mHot:a("سرعة أعلى، خليط أغنى، قدرة أقل","More speed, richer mixture, less power"),
 mLoss:a("فقدان زيت محتمل: انزل بأقرب مكان مناسب","Possible oil loss: land at the nearest suitable place"),mInd:a("قد يكون المؤشر، لكن عامله كحقيقي","May be the indication, but treat it as real"),
 mCold:a("انتظر حتى يدفأ الزيت","Wait for the oil to warm up"),rZp:a("الضغط","Pressure"),rZt:a("الحرارة","Temperature"),
 /* cooling */
 inlet:a("فتحتا الغطاء","Cowling inlets"),hiP:a("ضغط مرتفع فوق الأسطوانات","High pressure above the cylinders"),loP:a("ضغط منخفض تحتها","Low pressure below"),
 baf:a("الحواجز وموانع التسرب","Baffles and seals"),exit:a("الخروج أسفل الغطاء","Exit under the cowling"),fins:a("الزعانف","Fins"),
 spd:a("سرعة الطيران","Airspeed"),dmg:a("مانع تسرب منثنٍ","Bent seal"),cht:a("حرارة رؤوس الأسطوانات (نسبي)","Cylinder head temperature (relative)"),
 leak:a("الهواء يهرب من الفجوة دون أن يبرّد","Air escapes through the gap without cooling"),noFlap:a("لا بوابات غطاء: الخروج ثابت","No cowl flaps: the exit is fixed"),
 rDp:a("فرق الضغط (نسبي)","Pressure difference (relative)"),rHot:a("الأسطوانة الأسخن","Hottest cylinder"),rOilT:a("حرارة الزيت","Oil temperature"),all:a("متقاربة","Even"),cyl:a("الأسطوانة","Cylinder"),cyl3:a("الأسطوانة 3","Cylinder 3"),
 slow:a("سرعة منخفضة: تبريد أقل","Low speed: less cooling"),stopped:a("متوقف","Stopped")};

LAB.oil_system=function(P){
  P=P||{}; var view=["circuit","analysis","limits","cooling"].indexOf(P.view)>=0?P.view:"circuit";
  var pMin=K.num("oil.press_min"), pMax=K.num("oil.press_max"), pN=K.rng("oil.press_normal"), tMax=K.num("oil.temp_max_f"), qS=K.num("oil.sump"), qMin=K.num("oil.min_operate");
  /* without the verified limits the gauges read a relative 0-100 % scale (no psi, no °F, no limit arcs) */
  var PF=pMax!=null, TF=tMax!=null, PMX=PF?pMax*1.12:100, TLO=TF?40:0, TMX=TF?tMax*1.1:100, TM=TF?tMax:90, PU=PF?"psi":"%", TU=TF?"°F":"%";
  var ctl=[], tog=[], pre=[], onSet=null;
  if(view==="circuit"){ ctl=[{k:"rpm",ar:OL.rpm,min:0,max:100,step:5,v:65,f:function(v){ return v<=0?OL.stopped:nf(v)+" %"; }},{k:"qty",ar:OL.qty,min:20,max:100,step:5,v:90,f:function(v){ return qS?nf(qS*v/100,1)+" "+(K.unit("oil.sump")||""):nf(v)+" %"; }}];
    tog=[{k:"cold",ar:OL.coldT,v:false},{k:"clog",ar:OL.clogT,v:false}]; }
  else if(view==="analysis"){ ctl=[{k:"n",ar:OL.samp,min:2,max:8,step:1,v:6}]; tog=[{k:"mag",ar:OL.mag,v:false}]; pre=[{ar:OL.pN,set:{tr:0}},{ar:OL.pR,set:{tr:1}},{ar:OL.pJ,set:{tr:2}}]; }
  else if(view==="limits"){ ctl=[{k:"pf",ar:OL.rdP,min:0,max:Math.round(PMX),step:1,v:pN?Math.round((pN[0]+pN[1])/2):Math.round(PMX*0.5),f:function(v){ return nf(v)+" "+PU; }},
      {k:"tf",ar:OL.rdT,min:TLO,max:Math.round(TMX),step:1,v:Math.round(TM*0.74),f:function(v){ return nf(v)+" "+TU; }}];
    pre=[{ar:OL.qN,set:{q:0}},{ar:OL.qClimb,set:{q:1}},{ar:OL.qLow,set:{q:2}},{ar:OL.qCold,set:{q:3}}];
    onSet=function(st,k){ if(k!=="pre") return; var mid=pN?(pN[0]+pN[1])/2:PMX*0.5, lo=pMin!=null?pMin:PMX*0.15, hi=PF?pMax:PMX*0.9, tm=TM;
      if(st.q===0){ st.pf=Math.round(mid); st.tf=Math.round(tm*0.74); } else if(st.q===1){ st.pf=Math.round(mid-6); st.tf=Math.round(tm*0.97); }
      else if(st.q===2){ st.pf=Math.round(lo*0.8); st.tf=Math.round(tm*1.03); } else { st.pf=Math.round(hi*1.04); st.tf=Math.round(TLO+10); }
      st.pf=cl(st.pf,0,Math.round(PMX)); st.tf=cl(st.tf,TLO,Math.round(TMX)); }; }
  else { ctl=[{k:"spd",ar:OL.spd,min:10,max:100,step:5,v:70,f:function(v){ return nf(v)+" %"; }}]; tog=[{k:"dmg",ar:OL.dmg,v:false}]; }

  /* ---- generic oil model for the circuit: pump output ~ rpm x viscosity, the relief valve caps it; low quantity -> air ---- */
  function model(st){ var r=st.rpm/100, visc=st.cold?1.6:1, q=st.qty/100, out=r*visc*1.25, relSet=pN?pN[1]/PMX:0.72;
    var starved=qS&&qMin?q*qS<qMin*0.85:q<0.55, pw=Math.min(out,relSet+(st.cold?0.12:0))*(r>0?1:0), relief=out>relSet&&r>0;
    if(starved) pw*=0.5; return {p:pw*PMX,relief:relief,starved:starved,flow:r*(starved?0.5:1)}; }
  function pZone(p){ if(pMin!=null&&p<pMin) return OL.zL; if(pMax!=null&&p>pMax) return OL.zH; if(pN&&p<pN[0]) return OL.zN; if(pN&&p>pN[1]) return OL.zA; return OL.zG; }
  function tZone(t){ return tMax!=null&&t>tMax?OL.zH:OL.zG; }
  function pArcs(C){ var A=[]; if(pMin!=null) A.push([0,pMin,C.power]); if(pN) A.push([pN[0],pN[1],C.hyd]); if(pMax!=null) A.push([pMax,PMX,C.power]); return A; }

  /* ---- dipstick with the verified marks (full sump, minimum to operate) ---- */
  function dipstick(g,x,y,h,q,C,M){ g.save(); g.fillStyle=K.surf(C,0.12); K.rr(g,x-3,y,6,h,3); g.fill(); g.restore();
    var lv=y+h*(1-q); g.save(); g.fillStyle=K.alpha(C.fuel,0.75); K.rr(g,x-3,lv,6,y+h-lv,3); g.fill(); g.restore();
    var f=K.ft("oil.sump"), m=K.ft("oil.min_operate");
    if(qS){ line(g,[[x-7,y],[x+7,y]],C.hyd,1.6); if(f) K.tx(g,f,x+10,y,{s:8.5,c:C.hyd,a:"left",m:true}); }
    if(qS&&qMin){ var ym=y+h*(1-qMin/qS); line(g,[[x-7,ym],[x+7,ym]],C.power,1.6); if(m) K.tx(g,m,x+10,ym,{s:8.5,c:C.power,a:"left",m:true}); }
    K.tx(g,OL.dip,x,y+h+M.sm*0.9,{s:8.5,c:C.muted}); }

  function dCircuit(g,W,H,st,C,M){
    var md2=model(st), q=st.qty/100, low=qS&&qMin&&q*qS<qMin;
    var hd=head(g,W,C,M,OL.c1,low?OL.minOp+" · "+OL.noRun:OL.rP+": "+pZone(md2.p),{line:low||md2.starved?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0;
    var gR=Math.max(18,Math.min(ht*0.22,wd*0.1)), gx=x1-gR-4, gy=y0+gR+4, dX=M.ph?0:x1-12, rx1=M.ph?gx-gR-14:gx-gR-30;
    /* nodes, in the order of the information manual (p. 7-21): sump (bottom left) -> screen -> pump -> cooler, or round it when cold -> filter -> relief valve (the excess back to the sump) -> galleries (top) -> back to the sump */
    var sx=x0+4, sw2=(rx1-x0)*0.42, sy=y1-Math.min(ht*0.26,62), sh=y1-sy-2, bw=Math.min((rx1-x0)*0.17,92), bh=Math.min(ht*0.13,24);
    var pX=sx+sw2*0.75, pY=sy-bh*1.5, rX=sx+sw2*0.2, fX=x0+(rx1-x0)*0.62, fY=pY, cX=fX, cY=y0+ht*0.32, gW=Math.max(bw*1.6,Math.min(112,(rx1-x0)*0.5)), gX=sx+12+gW/2, gY=y0+bh*0.8;
    var ok=st.rpm>0, fv=10+40*md2.flow, oc=C.fuel;
    /* sump */
    box(g,sx,sy,sw2,sh,C,C.struct,{r:6,fill:K.surf(C,0.06)});
    var lvl=sy+sh*(1-q*0.85); g.save(); g.fillStyle=K.alpha(oc,0.5); g.fillRect(sx+2,lvl,sw2-4,sy+sh-lvl-2); g.restore();
    K.tx(g,OL.sump,sx+sw2*0.38,sy+sh-Math.min(10,sh*0.3),{s:M.sm,c:C.ink,w:600,mw:sw2*0.6});
    var scX=pX, scY=sy+sh*0.72; g.save(); g.strokeStyle=K.mix(C.panel,C.ink,0.55); g.setLineDash([2,2]); g.strokeRect(scX-7,scY-6,14,12); g.restore();
    /* pipes */
    var P1=[[scX,scY-6],[scX,pY+bh/2]], mX=fX-bw/2-Math.max(6,(fX-pX-bw)*0.4), mY=(fY+cY)/2, uY=cY-bh/2-(cY-gY-bh)*0.5, P2=[[pX+bw/2,pY],[mX,fY]], P2b=[[mX,fY],[fX-bw/2,fY]], Pr=[[cX,uY],[rX,uY],[rX,lvl+2]];
    var P3=[[fX,fY-bh/2],[fX,mY]], P3b=[[cX,mY],[cX,cY+bh/2]], jY=cY+bh/2+(mY-cY-bh/2)*0.45, kY=cY-bh/2-(cY-bh/2-uY)*0.45, Pby=[[cX,jY],[cX+bw/2+6,jY],[cX+bw/2+6,kY],[cX,kY]], Pcb=[[mX,fY],[mX,mY],[fX,mY]], P4=[[cX,cY-bh/2],[cX,gY],[gX+gW/2,gY]];
    var Pret=[[gX-gW/2,gY+4],[sx+6,gY+4],[sx+6,sy+4]];
    var air=md2.starved;
    K.pipe(g,P1,C,oc,4,ok?st.fl:null,{v:fv,empty:!ok});
    K.pipe(g,P2,C,oc,4,ok?st.fl:null,{v:fv,empty:!ok});
    K.pipe(g,Pr,C,oc,3,md2.relief?st.fl:null,{v:fv*0.8,empty:!md2.relief});
    var useBy=!!st.cold, useFb=!!st.clog;
    [P2b,P3].forEach(function(p){ K.pipe(g,p,C,oc,4,ok&&!useBy?st.fl:null,{v:fv,empty:!ok||useBy}); });
    K.pipe(g,Pcb,C,oc,useBy?4:3,ok&&useBy?st.fl:null,{v:fv,empty:!ok||!useBy});
    K.pipe(g,P3b,C,oc,4,ok?st.fl:null,{v:fv,empty:!ok});
    if(useFb) K.pipe(g,Pby,C,oc,3,ok?st.fl:null,{v:fv});
    K.pipe(g,P4,C,oc,4,ok?st.fl:null,{v:fv,empty:!ok});
    K.pipe(g,Pret,C,oc,3,ok?st.fl:null,{v:fv*0.6,empty:!ok});
    if(air&&ok){ for(var k=0;k<5;k++){ var u=md(st.fl*0.6+k/5,1); dot(g,scX,scY-6-(scY-pY-bh/2-6)*u,2.4,C.panel,0.95); ring(g,scX,scY-6-(scY-pY-bh/2-6)*u,2.6,C.ink,1); } }
    /* components */
    box(g,pX-bw/2,pY-bh/2,bw,bh,C,C.fuel,{on:air,t:OL.pump,s:M.sm});
    var rv=md2.relief; box(g,rX-bw*0.42,pY-bh*1.2-bh*0.35,bw*0.84,bh*0.7,C,C.struct,{t:M.ph?"":OL.rel,s:8.5,on:rv});
    box(g,cX-bw/2,cY-bh/2,bw,bh,C,useFb?C.power:C.struct,{on:useFb,t:OL.filt,s:M.sm,fill:useFb?K.mix(C.panel,"#6A5530",0.5):null});
    box(g,fX-bw/2,fY-bh/2,bw,bh,C,C.ctrl,{t:OL.cool,s:M.sm,on:!useBy,fill:useBy?K.surf(C,0.04):null});
    if(!useBy) for(k=0;k<4;k++) line(g,[[fX-bw/2+6+k*(bw-12)/3,fY-bh/2+2],[fX-bw/2+6+k*(bw-12)/3,fY+bh/2-2]],K.alpha(C.ctrl,0.4),1);
    box(g,gX-gW/2,gY-bh/2,gW,bh,C,C.struct,{t:OL.gal,s:M.sm,on:true});
    /* small labels */
    if(!M.ph){ K.tx(g,OL.scr,scX+10,scY,{s:8.5,c:C.muted,a:"left",mw:Math.max(40,rx1-scX-14)}); K.tx(g,OL.tby,mX-6,mY,{s:8.5,c:useBy?C.accent:C.muted,a:"right",mw:mX-rX-14});
      if(useFb) K.tx(g,OL.fby,cX+bw/2+12,cY,{s:8.5,c:C.power,a:"left",mw:rx1-fX-bw/2-14}); K.tx(g,OL.ret,sx+14,(gY+sy)/2,{s:8.5,c:C.muted,a:"left",mw:pX-sx-bw}); }
    /* gauge with the verified marks only, and the dipstick */
    K.dial(g,gx,gy,gR,C,{min:0,max:PMX,v:st.pn,arcs:pArcs(C),title:OL.press});
    if(!M.ph&&gy+gR+M.sm*2+60<y1) dipstick(g,gx,gy+gR+M.sm*2+8,y1-(gy+gR+M.sm*2+8)-M.sm*1.6,q,C,M);
  }

  /* ---- analysis: the filter cut open, the magnet, the trend across samples ---- */
  var PT2=[[0.12,0.3,0],[0.25,0.62,1],[0.38,0.4,0],[0.5,0.75,2],[0.62,0.3,3],[0.74,0.58,0],[0.86,0.42,1],[0.3,0.82,3],[0.68,0.85,0],[0.18,0.5,2],[0.8,0.2,0],[0.45,0.18,3],
  [0.56,0.52,0],[0.2,0.15,1],[0.9,0.7,0],[0.35,0.6,0],[0.1,0.8,2],[0.66,0.12,0],[0.82,0.9,3],[0.42,0.9,0],[0.58,0.66,1],[0.28,0.36,0],[0.76,0.36,0],[0.5,0.45,2]];
  function trendV(st,i,el){ var n=st.n|0, base=el?0.25:0.3, x=i/Math.max(1,n-1);
    if(st.tr===1&&!el) return base+0.45*x*x; if(st.tr===2&&i===n-1) return el?0.6:0.85; return base+0.04*Math.sin(i*2.3+el); }
  function dAnalysis(g,W,H,st,C,M){
    var tr=st.tr|0, hd=head(g,W,C,M,OL.c2,OL.rTr+": "+[OL.stable,OL.rising,OL.jump][tr],{line:tr?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0, fw=M.ph?wd*0.46:wd*0.42, fh=ht-M.sm*3.2;
    /* filter element spread out: pleats with particles; more particles when the trend says so */
    var fx=x0, fy=y0+M.sm*1.4; panel(g,fx,fy,fw,fh,C,0.05); K.tx(g,OL.fil2,fx+fw/2,y0+3,{s:8.5,c:C.muted,mw:fw});
    g.save(); g.fillStyle=K.alpha("#C9B48A",0.12); g.fillRect(fx+2,fy+2,fw-4,fh-4); g.restore();
    for(var k=1;k<9;k++){ var xx=fx+fw*k/9; line(g,[[xx,fy+4],[xx+fw*0.03,fy+fh*0.5],[xx,fy+fh-4]],K.alpha(C.ink,0.2),1.2); }
    var cols=["#8C9096","#D9DDE2","#C08A3A","#2A2A2C"], nP=tr===0?10:tr===1?16:24, mx=fx+fw*0.5, my=fy+fh*0.5, pull=st.mg;
    for(k=0;k<nP;k++){ var q=PT2[k], px=fx+fw*q[0], py=fy+fh*q[1], ty=q[2]; if(ty===0&&pull>0){ px=px+(mx-px)*pull*0.85; py=py+(fy+fh*0.12-py)*pull*0.85; }
      var r=(tr===2&&k>15?6:3.6)*Math.min(1.4,fw/180+0.6); g.save(); g.fillStyle=cols[ty]; g.strokeStyle=K.alpha(C.ink,0.5); g.lineWidth=0.8; g.beginPath(); g.moveTo(px-r,py); g.lineTo(px,py-r*0.7); g.lineTo(px+r,py+r*0.2); g.lineTo(px+r*0.2,py+r*0.8); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    if(st.mag){ var mgy=fy+fh*0.12; g.save(); g.fillStyle=C.power; g.fillRect(mx-12,mgy-14,10,10); g.fillStyle=C.ctrl; g.fillRect(mx+2,mgy-14,10,10); g.restore(); line(g,[[mx-12,mgy-14],[mx-12,mgy-22],[mx+12,mgy-22],[mx+12,mgy-14]],C.ink,2);
      K.ping(g,mx,mgy,10,st.fl,C.accent); }
    /* legend of particle types */
    var names=[OL.fe,OL.al,OL.cu,OL.cb], ly=fy+fh+M.sm*1.1; if(!M.ph){ for(k=0;k<4;k++){ var lx=fx+fw*(0.98-k*0.25); dot(g,lx,ly,3.5,cols[k]); K.tx(g,names[k],lx-6,ly,{s:8.5,c:C.muted,a:"right",mw:fw*0.2}); } }
    else K.tx(g,st.mag?OL.sticks:OL.spec,fx+fw/2,ly,{s:8.5,c:C.muted,mw:fw});
    /* trend chart (relative): iron and aluminium across samples, x = engine hours */
    var cx0=fx+fw+(M.ph?10:20), cx1=x1, cy0=y0+M.sm*1.4, cy1=y1-M.sm*1.6, n=st.n|0;
    panel(g,cx0,cy0,cx1-cx0,cy1-cy0,C,0.03); K.tx(g,OL.trend,(cx0+cx1)/2,y0+3,{s:8.5,c:C.muted,mw:cx1-cx0});
    function X(i){ return cx0+12+(cx1-cx0-24)*i/Math.max(1,n-1); } function Y(v){ return cy1-6-(cy1-cy0-16)*v; }
    var pa=[], pb=[]; for(k=0;k<n;k++){ pa.push([X(k),Y(trendV(st,k,0))]); pb.push([X(k),Y(trendV(st,k,1))]); }
    var rev=Math.min(n,st.rv); line(g,pb.slice(0,Math.max(1,Math.ceil(rev))),K.mix(C.ink,C.panel,0.4),1.6); line(g,pa.slice(0,Math.max(1,Math.ceil(rev))),C.power,2.2);
    for(k=0;k<Math.ceil(rev)&&k<n;k++){ dot(g,pa[k][0],pa[k][1],3,C.power); dot(g,pb[k][0],pb[k][1],2.5,K.mix(C.ink,C.panel,0.4)); }
    K.tx(g,OL.iron,cx0+8,cy0+10,{s:8.5,c:C.power,a:"left",mw:(cx1-cx0)*0.45}); K.tx(g,OL.alT,cx0+8,cy0+22,{s:8.5,c:C.muted,a:"left",mw:(cx1-cx0)*0.45});
    K.tx(g,OL.hrs,(cx0+cx1)/2,cy1+M.sm*0.9,{s:8.5,c:C.muted}); K.arrow(g,cx0+14,cy1+M.sm*0.9,cx0+40,cy1+M.sm*0.9,C.muted,1.2,5);
  }

  /* ---- limits: two gauges marked only with the verified limits, the dipstick, and what the pair of readings means ---- */
  function meaning(st){ var lowP=pMin!=null&&st.pf<pMin, hiT=tMax!=null&&st.tf>tMax, hiP=pMax!=null&&st.pf>pMax, nearT=tMax!=null&&st.tf>tMax*0.93;
    if(hiP&&st.tf<TM*0.5) return [OL.mCold,C0(1)]; if(lowP&&(hiT||nearT)) return [OL.mLoss,C0(2)]; if(lowP) return [OL.mInd,C0(2)]; if(hiT||nearT) return [OL.mHot,C0(1)]; return [OL.mOk,C0(0)]; }
  function C0(i){ return i; }
  function dLimits(g,W,H,st,C,M){
    var mn=meaning(st), lv=mn[1], hd=head(g,W,C,M,OL.c3,mn[0],{line:lv===2?C.power:lv===1?C.fuel:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0, dipW=M.ph?0:Math.min(70,wd*0.12);
    var R=Math.max(20,Math.min((wd-dipW)*(M.ph?0.21:0.15),ht*(M.ph?0.4:0.34))), g1=x1-dipW-R-(M.ph?8:20), g2=g1-2*R-(M.ph?22:40), gy=y0+R+6;
    K.dial(g,g1,gy,R,C,{min:0,max:PMX,v:st.pn,arcs:pArcs(C),title:OL.press,unit:PU});
    var tA=[]; if(tMax!=null) tA.push([tMax,TMX,C.power]); K.dial(g,g2,gy,R,C,{min:TLO,max:TMX,v:st.tn,arcs:tA,red:tMax,title:OL.temp,unit:TU});
    /* the verified limits written once under each gauge */
    var lp=[]; if(K.ft("oil.press_min")) lp.push(K.ft("oil.press_min")); if(K.ft("oil.press_normal")) lp.push(K.ft("oil.press_normal")); if(K.ft("oil.press_max")) lp.push(K.ft("oil.press_max"));
    var ly=gy+R+M.sm*1.1; K.tx(g,lp.join(" · "),g1,ly,{s:8.5,c:C.muted,m:true,mw:2*R+20});
    var lt=[K.ft("oil.temp_max_f"),K.ft("oil.temp_max_c")].filter(function(v){ return !!v; }).join(" · "); if(lt) K.tx(g,"max "+lt,g2,ly,{s:8.5,c:C.power,m:true,mw:2*R+20});
    K.tx(g,OL.rZp+": "+pZone(st.pf),g1,ly+M.sm*1.3,{s:8.5,c:pZone(st.pf)===OL.zG?C.hyd:C.power,w:600,mw:2*R+30});
    K.tx(g,OL.rZt+": "+tZone(st.tf),g2,ly+M.sm*1.3,{s:8.5,c:tZone(st.tf)===OL.zG?C.hyd:C.power,w:600,mw:2*R+30});
    if(dipW){ dipstick(g,x1-dipW*0.55,y0+12,ht-M.sm*3,0.85,C,M); }
    /* left side (desktop): the four situations, the current one lit (its meaning is in the focus plate) */
    if(!M.ph&&g2-R-x0>150){ var tx=g2-R-24, rows=[[OL.qN,OL.mOk,C.hyd],[OL.qClimb,OL.mHot,C.fuel],[OL.qLow,OL.mLoss,C.power],[OL.qCold,OL.mCold,C.fuel]];
      rows.forEach(function(q,i){ var yy=y0+18+i*M.sm*2.6, on=mn[0]===q[1]; dot(g,tx,yy,4,on?q[2]:K.surf(C,0.18));
        K.tx(g,q[0],tx-10,yy,{s:M.sm,c:on?C.ink:C.muted,a:"right",w:on?600:400,mw:tx-x0-12}); if(on) K.ping(g,tx,yy,7,st.fl,q[2]); }); }
  }

  /* ---- cooling: cowling side section, plenum above (high pressure) and below (low), the fins between; a bent seal leaks ---- */
  function dCooling(g,W,H,st,C,M){
    var sp=st.spd/100, dp=sp*sp, dmg=!!st.dmg, hd=head(g,W,C,M,OL.c4,dmg?OL.leak:sp<0.35?OL.slow:OL.rDp+": "+nf(dp*100)+" % · "+G.rel,{line:dmg||sp<0.35?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0, bw=M.ph?0:Math.min(wd*0.26,170);
    var cx0=x0+4, cx1=x1-bw-(bw?18:4), cy0=y0+10, cy1=y1-M.sm*1.6, mid=(cy0+cy1)/2, cl2=cx0+(cx1-cx0)*0.16;
    /* cowling outline (nose to the left) */
    g.save(); g.strokeStyle=K.mix(C.panel,C.ink,0.55); g.lineWidth=2; g.beginPath(); g.moveTo(cx1,cy0); g.lineTo(cl2+20,cy0); g.quadraticCurveTo(cx0,cy0,cx0,mid-ht*0.12);
    g.moveTo(cx0,mid+ht*0.05); g.quadraticCurveTo(cx0,cy1,cl2+30,cy1); g.lineTo(cx1-(cx1-cx0)*0.18,cy1); g.stroke(); g.restore();
    /* plenum regions */
    var bTop=mid-ht*0.1, bBot=mid+ht*0.14, cyX0=cl2+16, cyX1=cx1-(cx1-cx0)*0.06;
    g.save(); g.fillStyle=K.alpha(C.power,0.06+0.14*dp); g.fillRect(cyX0,cy0+3,cyX1-cyX0,bTop-cy0-3); g.fillStyle=K.alpha(C.ctrl,0.06+0.12*dp); g.fillRect(cyX0,bBot,cyX1-cyX0,cy1-bBot-3); g.restore();
    /* two cylinders (one bank) with fins */
    var nC=2, cw=(cyX1-cyX0)/nC, chts=[];
    for(var k=0;k<nC;k++){ var x=cyX0+k*cw+cw*0.12, w=cw*0.76, hot=dmg&&k===1, heat=cl(0.35+0.5*(1-sp)+(hot?0.35:0),0,1); chts.push(heat);
      box(g,x,bTop,w,bBot-bTop,C,C.struct,{r:3,fill:K.mix(K.mix(C.panel,C.struct,0.3),C.power,heat*0.45)});
      for(var f=1;f<9;f++){ var fx=x+w*f/9; line(g,[[fx,bTop+2],[fx,bBot-2]],K.alpha(C.ink,0.22),1); } }
    /* baffles and seals: up from the cylinders to the cowling; a bent seal leaves a gap */
    var sX=[cyX0,cyX1]; sX.forEach(function(xx,i){ var gap=dmg&&i===1; line(g,[[xx,bTop],[xx,cy0+(gap?14:3)]],K.mix(C.panel,C.ink,0.7),3); if(gap){ line(g,[[xx,cy0+14],[xx+10,cy0+20]],C.power,2); K.ping(g,xx+4,cy0+10,8,st.fl,C.power); } });
    line(g,[[cyX0,bTop],[cyX1,bTop]],K.alpha(C.ink,0.0),1);
    /* air: in through the inlet, down through the fins, out at the bottom rear; leak path over the gap */
    var nA=Math.round(10+22*sp), v=0.25+0.9*sp;
    for(k=0;k<nC;k++){ var axx=cyX0+k*cw+cw*0.5; K.arrow(g,axx,bTop-12,axx,bTop-2,K.alpha(C.ctrl,0.7),1.4,5); K.arrow(g,axx,bBot+2,axx,bBot+12,K.alpha(C.ctrl,0.7),1.4,5); }
    for(k=0;k<nA;k++){ var u=md(st.fl*v*0.5+k/nA,1), lane=(k*0.618)%1, ax, ay, xc=cyX0+(cyX1-cyX0)*(0.08+0.84*lane);
      if(u<0.35){ var t=u/0.35; ax=cx0+(xc-cx0)*t; ay=mid-ht*0.06-(mid-ht*0.06-(cy0+(bTop-cy0)*0.5))*Math.min(1,t*1.6); }
      else if(u<0.65){ t=(u-0.35)/0.3; ax=xc; ay=cy0+(bTop-cy0)*0.5+(bBot+(cy1-bBot)*0.4-(cy0+(bTop-cy0)*0.5))*t; }
      else { t=(u-0.65)/0.35; ax=xc+(cx1-(cx1-cx0)*0.12-xc)*t; ay=bBot+(cy1-bBot)*0.4+(cy1+6-(bBot+(cy1-bBot)*0.4))*t; }
      var leakP=dmg&&lane>0.7&&u>0.3&&u<0.65; if(leakP){ ax=cyX1+(u-0.3)/0.35*16; ay=cy0+12+(u-0.3)/0.35*(bBot-cy0); }
      dot(g,ax,Math.min(ay,cy1+4),2.6,leakP?C.power:C.ctrl,0.9); }
    K.tx(g,OL.inlet,cx0+2,mid-ht*0.12-M.sm*0.9,{s:8.5,c:C.muted,a:"left",mw:cl2-cx0+40});
    K.tx(g,OL.hiP,(cyX0+cyX1)/2,cy0+(bTop-cy0)*0.42,{s:M.sm,c:C.power,mw:cyX1-cyX0-10});
    K.tx(g,OL.loP,(cyX0+cyX1)/2,bBot+(cy1-bBot)*0.62,{s:M.sm,c:C.ctrl,mw:cyX1-cyX0-10});
    K.tx(g,OL.exit,cx1-(cx1-cx0)*0.12,cy1+M.sm*0.9,{s:8.5,c:C.muted,mw:(cx1-cx0)*0.4});
    if(!M.ph) K.tx(g,OL.baf,cyX0+4,cy0+M.sm*0.5+2,{s:8.5,c:C.muted,a:"left",mw:(cyX1-cyX0)*0.5});
    /* CHT bars: 4 cylinders (two per bank), relative */
    if(bw){ var bx=x1-bw; K.tx(g,OL.cht,x1,y0+8,{s:8.5,c:C.muted,a:"right",mw:bw}); var hts=[chts[0],chts[1]+0.0,chts[0]*0.98,dmg?chts[1]*0.82+0.05:chts[1]*1.0];
      if(dmg) hts=[chts[0],chts[0]*0.99,chts[1],chts[0]*0.97];
      for(k=0;k<4;k++){ var yy=y0+24+k*Math.min(26,(ht-60)/4); K.tx(g,String(k+1),x1,yy+4,{s:8.5,c:C.muted,a:"right",m:true}); bar(g,bx,yy,bw-14,9,hts[k]*(0.97+0.03*Math.sin(st.fl*2+k)),hts[k]>0.85?C.power:C.fuel,C); }
      K.tx(g,OL.noFlap,x1,y1-4,{s:8.5,c:C.muted,a:"right",mw:bw+20}); }
  }

  return {
    ctl:ctl, tog:tog, pre:pre, onSet:onSet,
    eq:view==="cooling"?["Δp ∝ v²"]:[],
    init:function(st){ st.fl=0; st.pn=0; st.tn=TLO; st.mg=0; st.rv=0; st.tr=st.tr||0; st.q=st.q||0; },
    calc:function(st){ if(view==="analysis") st.rv=0; },
    step:function(st,dt){ st.fl+=dt;
      if(view==="circuit"){ var m=model(st), j=m.starved&&st.rpm>0?Math.sin(st.fl*13)*PMX*0.04:0; st.pn=ez(st.pn,m.p+j,dt,3); }
      else if(view==="limits"){ st.pn=ez(st.pn,st.pf,dt,4); st.tn=ez(st.tn,st.tf,dt,3); }
      else if(view==="analysis"){ st.mg=ez(st.mg,st.mag?1:0,dt,3); st.rv=Math.min(st.n|0,st.rv+dt*2.5); } },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(view==="analysis") dAnalysis(g,W,H,st,C,M); else if(view==="limits") dLimits(g,W,H,st,C,M); else if(view==="cooling") dCooling(g,W,H,st,C,M); else dCircuit(g,W,H,st,C,M); },
    ro:function(st){
      if(view==="circuit"){ var m=model(st), q=st.qty/100, r=[[OL.rP,st.rpm<=0?"—":pZone(m.p)],[OL.rQ,qS?nf(qS*q,1)+" "+(K.unit("oil.sump")||"")+(qMin&&q*qS<qMin?" · "+OL.belowMin:""):nf(st.qty)+" %"]];
        r.push([OL.rCool,st.cold?OL.byp:OL.thru]); r.push([OL.rFilt,st.clog?OL.fBy:OL.fOk]); if(m.relief) r.push([OL.rel,OL.relOpen]); else if(m.starved&&st.rpm>0) r.push([G.warn,OL.air]);
        var tt=K.ft("oil.total"); if(tt) r.push([OL.rTot,tt]); return r.slice(0,6); }
      if(view==="analysis"){ var tr=st.tr|0, nF=tr===0?3:tr===1?4:7; return [[OL.rTr,[OL.stable,OL.rising,OL.jump][tr]],[OL.rFe,st.mag?(nF>4?OL.many:OL.few):"—"],[OL.samp,nf(st.n)],[OL.rDec,[OL.dN,OL.dR,OL.dJ][tr]],[G.meaning,OL.spec]]; }
      if(view==="limits"){ var mn=meaning(st); return [[OL.rZp,nf(st.pf)+" "+PU+" · "+pZone(st.pf)],[OL.rZt,nf(st.tf)+" "+TU+" · "+tZone(st.tf)],[G.meaning,mn[0]],[G.state,G.poh]]; }
      var sp=st.spd/100; return [[OL.rDp,nf(sp*sp*100)+" % · "+G.rel],[OL.rHot,st.dmg?OL.cyl3:OL.all],[OL.rOilT,sp<0.35||st.dmg?G.high:G.ok],[G.meaning,st.dmg?OL.leak:OL.noFlap]];
    }
  };
};

/* =====================================================================================================================
   6. heat_fire — P={topic:"fueling"|"exhaust"|"cabinheat"|"firewall"|"co"|"fire"}. No aircraft numbers at all (none are listed for
   this lab). Checklist lines are short paraphrases of the logic; the reference is always the aircraft's own POH.
   ===================================================================================================================== */
var HF={c1:a("التزود بالوقود بأمان","Fueling safely"),c2:a("العادم وغلاف التسخين","The exhaust and the heater shroud"),c3:a("التدفئة والتهوية وإزالة الضباب","Heating, ventilation and defrost"),
 c4:a("الجدار الناري ومثلث الحريق","The firewall and the fire triangle"),c5:a("أول أكسيد الكربون داخل المقصورة","Carbon monoxide in the cabin"),c6:a("الحرائق: المنطق خطوة خطوة","Fires: the logic step by step"),
 F:[a("المحرك والمفاتيح مطفأة، لا ركاب","Engine and switches off, no passengers"),a("المطفأة جاهزة، لا لهب","Extinguisher ready, no flame"),a("المركبة تستطيع الابتعاد فوراً","The truck can drive away at once"),
    a("سلك يربط المركبة بالطائرة","Bonding wire from the truck to the aircraft"),a("اربط الفوهة ثم افتح الغطاء","Bond the nozzle before the cap opens"),a("تأكد من نوع الوقود، لا تملأ حتى الفيض","Check the fuel grade, do not overfill"),
    a("أغلق الغطاء ثم افصل الربط بالعكس","Close the cap, then unbond in reverse order")],
 nob:a("بلا سلك ربط","No bonding wire"),spark:a("شرارة ساكنة فوق أبخرة الوقود","Static spark over fuel vapour"),arc:a("قوس المروحة","Propeller arc"),ext:a("مطفأة","Extinguisher"),
 truck:a("مركبة الوقود","Fuel truck"),bond:a("سلك الربط","Bonding wire"),vap:a("أبخرة","Vapour"),rHz:a("الخطر","Hazard"),hzNone:a("مضبوط","Controlled"),rN:a("الخطوة","Step"),rIt:a("البند","Item"),
 /* exhaust */
 riser:a("الأنابيب الصاعدة","Risers"),muf:a("الكاتم","Muffler"),shr:a("غلاف التسخين","Heater shroud"),tail:a("أنبوب العادم","Tailpipe"),crack:a("شق في الكاتم","Muffler crack"),
 heat:a("التدفئة","Cabin heat"),toCab:a("إلى المقصورة","To the cabin"),ovb:a("إلى الخارج","Overboard"),fresh:a("هواء خارجي","Outside air"),gas:a("غاز العادم","Exhaust gas"),
 rCr:a("الشق","Crack"),rCO:a("أول أكسيد الكربون يصل المقصورة","Carbon monoxide to the cabin"),rPath:a("مسار هواء الغلاف","Shroud air path"),rIns:a("الفحص","Inspection"),
 insT:a("انزع الغلاف: الشق لا يُرى من الخارج","Remove the shroud: the crack is hidden"),soot:a("ترسبات رمادية أو سخام = تسرب","Grey deposits or soot = leak"),noneC:a("لا شق","No crack"),
 /* cabin heat */
 kH:a("مقبض التدفئة","Cabin heat knob"),kA:a("مقبض الهواء","Cabin air knob"),inl:a("مدخل الغطاء","Cowling inlet"),fwv:a("صمام الجدار الناري","Firewall valve"),
 floor:a("الأرضية","Floor"),defr:a("فتحات الضباب","Defroster outlets"),vent:a("فتحات السقف من الجناح","Roof vents from the wing"),
 rTemp:a("هواء المقصورة","Cabin air"),rDef:a("إزالة الضباب","Defrost"),rValve:a("صمام التدفئة","Heat valve"),warm:a("دافئ","Warm"),coolT:a("بارد","Cool"),mixed:a("معتدل","Mild"),
 sealed:a("مغلق بإحكام: حاجز عن المحرك","Closed tight: a barrier from the engine"),
 /* firewall */
 fuelOff:a("قطع الوقود","Fuel shut off"),heatOff:a("التدفئة والهواء مغلقة","Heat and air closed"),hole:a("ثقب غير مختوم","Unsealed hole"),cls:a("نوع الحريق","Fire class"),
 zone:a("حجرة المحرك: منطقة حريق","Engine compartment: fire zone"),fw:a("الجدار الناري","Firewall"),cabin:a("المقصورة","Cabin"),
 tF:a("وقود","Fuel"),tA:a("هواء","Air"),tI:a("اشتعال","Ignition"),smoke:a("دخان إلى المقصورة","Smoke into the cabin"),noSmoke:a("لا دخان في المقصورة","No smoke in the cabin"),
 K:[a("مواد صلبة","Ordinary solids"),a("وقود أو زيت","Fuel or oil"),a("كهربائي","Electrical")],kT:a("اقرأ لوحة المطفأة","Read the extinguisher label"),
 rFire:a("النار","Fire"),grow:a("تشتد","Growing"),dying:a("تخبو","Dying down"),rSm:a("الدخان","Smoke"),rFw:a("الجدار","Firewall"),okS:a("مختوم","Sealed"),rK:a("المطفأة المناسبة","Suitable extinguisher"),
 /* co */
 leak:a("تسرب في الكاتم","Muffler leak"),freshT:a("الهواء النقي","Fresh air"),det:a("كاشف أول أكسيد الكربون","Carbon monoxide detector"),
 S:[a("صداع","Headache"),a("نعاس","Drowsiness"),a("دوار","Dizziness"),a("غثيان","Nausea"),a("تفكير مشوش","Confused thinking")],
 smell:a("غياب الرائحة لا يعني الأمان","No smell does not mean safe"),rLvl:a("المستوى (نسبي)","Level (relative)"),rDet:a("الكاشف","Detector"),dOk:a("لا تغيير","No change"),dDark:a("يتغير لونه: خطر","Changes colour: danger"),
 A:[a("أغلق التدفئة","Heat off"),a("افتح الهواء النقي","Fresh air open"),a("اهبط في أقرب مطار","Land at the nearest airport"),a("فحص طبي","Medical check")],
 /* fire */
 kind:a("الحريق","The fire"),FK:[a("حريق عند التشغيل","Fire during start"),a("حريق المحرك في الجو","Engine fire in flight"),a("حريق كهربائي","Electrical fire")],
 FS:[[a("استمر بالتدوير ببادئ التشغيل","Keep cranking with the starter"),a("إن اشتغل: لحظات ثم أطفئه وافحص","If it starts: briefly, then shut down and inspect"),a("إن لم يشتغل: اقطع الوقود والكهرباء","If not: cut off fuel and electricity"),a("أخلِ الطائرة واستعمل المطفأة","Evacuate and use the extinguisher")],
     [a("الخليط إلى القطع","Mixture to cut-off"),a("صمام الوقود مغلق والمضخة مطفأة","Fuel valve off, pump off"),a("المفتاح الرئيسي حسب القائمة","Master switch as the checklist says"),a("التدفئة والهواء مغلقة","Heat and air closed"),a("انزلق ونفّذ هبوطاً اضطرارياً","Glide and make a forced landing")],
     [a("الرئيسي والبطارية الاحتياطية: إطفاء","Master and standby battery off"),a("فتحات الهواء والتدفئة مغلقة","Vents and heat closed"),a("المطفأة إن بقيت النار","Extinguisher if the fire remains"),a("بعد الإطفاء: هوِّ المقصورة","After it is out: ventilate"),a("اهبط في أقرب وقت","Land as soon as possible")]],
 logic:a("اقطع ما يغذيها، امنع الدخان، اهبط","Cut what feeds it, keep smoke out, land"),rK2:a("نوع الحريق","Fire type"),rLog:a("المنطق","The logic"),poh:a("المرجع: قائمة POH","Reference: the POH checklist")};

/* a hand-held extinguisher, base at (x,y), height h */
function extinguisher(g,x,y,h,C){ var w=h*0.34; g.save(); g.fillStyle="#C8352B"; K.rr(g,x-w/2,y-h,w,h,w*0.4); g.fill(); g.fillStyle="#2A2A2E"; g.fillRect(x-w*0.3,y-h-h*0.12,w*0.6,h*0.12);
  g.strokeStyle="#2A2A2E"; g.lineWidth=Math.max(1.2,h*0.06); g.beginPath(); g.moveTo(x+w*0.3,y-h-h*0.06); g.quadraticCurveTo(x+w*1.2,y-h*0.9,x+w*0.9,y-h*0.45); g.stroke();
  g.fillStyle="#F1F1EE"; g.fillRect(x-w*0.36,y-h*0.66,w*0.72,h*0.26); g.restore(); }
/* soft smoke puffs rising from (x,y) */
function smoke(g,x,y,h,t,C,al,n,ymin){ g.save(); for(var k=0;k<(n||5);k++){ var u=md(t*0.35+k/(n||5),1), r=3+u*h*0.22, yy=y-u*h; if(ymin!=null&&yy-r<ymin) continue; g.globalAlpha=(al==null?0.5:al)*(1-u);
  g.fillStyle=K.mix(C.muted,C.ink,0.2); g.beginPath(); g.arc(x+Math.sin(u*5+k)*h*0.12,yy,r,0,PI2); g.fill(); } g.restore(); }

LAB.heat_fire=function(P){
  P=P||{}; var topic=["fueling","exhaust","cabinheat","firewall","co","fire"].indexOf(P.topic)>=0?P.topic:"fueling";
  var ctl=[], tog=[], pre=[], act=null;
  if(topic==="fueling"){ tog=[{k:"nob",ar:HF.nob,v:false}]; act={ar:G.next,fn:function(st){ st.i=(st.i+1)%HF.F.length; }}; }
  else if(topic==="exhaust"){ ctl=[{k:"cr",ar:HF.crack,min:0,max:100,step:5,v:40,f:function(v){ return v<=0?HF.noneC:nf(v)+" %"; }}]; tog=[{k:"heat",ar:HF.heat,v:true}]; }
  else if(topic==="cabinheat"){ ctl=[{k:"kh",ar:HF.kH,min:0,max:100,step:5,v:70,f:function(v){ return nf(v)+" %"; }},{k:"ka",ar:HF.kA,min:0,max:100,step:5,v:30,f:function(v){ return nf(v)+" %"; }}]; }
  else if(topic==="firewall"){ ctl=[{k:"cls",ar:HF.cls,min:0,max:2,step:1,v:1,f:function(v){ return ["A","B","C"][v|0]+" · "+HF.K[v|0]; }}];
    tog=[{k:"fo",ar:HF.fuelOff,v:false},{k:"ho",ar:HF.heatOff,v:false},{k:"hole",ar:HF.hole,v:false}]; }
  else if(topic==="co"){ ctl=[{k:"lk",ar:HF.leak,min:0,max:100,step:5,v:50,f:function(v){ return v<=0?HF.noneC:nf(v)+" %"; }}]; tog=[{k:"heat",ar:HF.heat,v:true},{k:"fresh",ar:HF.freshT,v:false}]; }
  else { ctl=[{k:"kd",ar:HF.kind,min:0,max:2,step:1,v:1,f:function(v){ return HF.FK[v|0]; }}]; act={ar:G.next,fn:function(st){ var n=HF.FS[st.kd|0].length; st.i=Math.min(n,(st.i|0)+1); if(st.i>=n) st.i=0; }}; }
  function coLvl(st){ return cl((st.lk/100)*(st.heat?1:0.12)*(st.fresh?0.35:1),0,1); }
  function exLvl(st){ return cl((st.cr/100)*(st.heat?1:0),0,1); }

  /* ---- fueling ---- */
  function dFuel(g,W,H,st,C,M){
    var i=st.i|0, n=HF.F.length, bad=st.nob&&i>=3&&i<=5, hd=head(g,W,C,M,HF.c1,bad?HF.spark:HF.F[i],{line:bad?C.power:C.accent});
    /* a phone: three rows of the list across the top, the aircraft and the truck under them (side by side, the lines ran over both) */
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, y1=H-M.pad, ht=y1-y0, rhP=Math.min(19,(ht-12)*0.3), aT=M.ph?y0+2+rhP*3+6:y0+6,
      lw=M.ph?wd:wd*0.36, ax1=M.ph?x1:x1-lw-10;
    var T=K.acFit("side",{x:x0,y:aT,w:(ax1-x0)*(M.ph?0.68:0.78),h:M.ph?y1-aT-12:ht-20},{ax:0.2,ay:0.7}); if(!T) return;
    var c=T.g, gy=T.Y(c.gy), pr=K.pc(T,"propeller"), pb=K.pb(T,"propeller"), cap=K.pc(T,"fuel_filler_cap"), mg=K.pc(T,"main_wheel_tire");
    /* propeller arc: keep out */
    if(pr){ g.save(); g.fillStyle=K.alpha(C.power,0.1); g.beginPath(); g.ellipse(pr[0]-2,pr[1],Math.max(10,pb[3]*0.32),pb[3]*0.6,0,PI*0.5,PI*1.5); g.fill(); g.strokeStyle=K.alpha(C.power,0.5); g.setLineDash([3,3]); g.stroke(); g.restore();
      if(!M.ph) K.tx(g,HF.arc,pr[0]+4,Math.max(y0+8,pr[1]-pb[3]*0.62-8),{s:8.5,c:C.power,a:"left",mw:60}); }
    var hi={}; if(i>=4) hi.fuel_filler_cap=C.accent; K.ac(g,T,C,{hi:hi,ha:0.6});
    line(g,[[x0,gy],[ax1,gy]],K.mix(C.panel,C.ink,0.35),1.2);
    /* truck at the right, extinguisher, hose and bonding wire */
    var tw=Math.min(ax1-T.X(c.bb[2])-8,wd*0.15,90), tx0=ax1-tw, th=Math.min(ht*0.24,40);
    if(tw>24){ box(g,tx0,gy-th-6,tw,th,C,C.fuel,{r:5,t:M.ph?"":HF.truck,s:8.5}); dot(g,tx0+tw*0.22,gy-5,5,C.ink); dot(g,tx0+tw*0.78,gy-5,5,C.ink);
      var exX=tx0-12; if(i>=1) extinguisher(g,exX,gy,Math.min(22,th*0.6),C); else ring(g,exX,gy-8,7,K.alpha(C.ink,0.3),1);
      if(i>=3&&!st.nob&&mg){ var bw2=[[tx0+4,gy-8],[(tx0+mg[0])/2,gy-1],[mg[0]+6,mg[1]]]; line(g,bw2,C.hyd,1.8); dot(g,mg[0]+6,mg[1],3,C.hyd);
        if(!M.ph) K.tx(g,HF.bond,(tx0+mg[0])/2,gy+M.sm*0.8,{s:8.5,c:C.hyd,mw:tx0-mg[0]}); }
      if(cap&&i>=4&&i<=5){ var hose=[[tx0+tw*0.5,gy-th-6],[tx0+tw*0.3,cap[1]-30],[cap[0]+12,cap[1]-14],[cap[0]+2,cap[1]-4]]; line(g,hose,K.mix(C.ink,C.panel,0.3),3);
        if(i===5) K.flow(g,hose,st.fl,C.fuel,1.8,{v:30}); } }
    /* vapour over the open cap; a spark when not bonded */
    if(cap&&i>=4&&i<=5){ smoke(g,cap[0],cap[1]-4,24,st.fl,C,0.35,4); if(!M.ph) K.tx(g,HF.vap,cap[0]-10,cap[1]-30,{s:8.5,c:C.muted,a:"right"}); }
    if(bad&&cap){ var fl=0.5+0.5*Math.sin(st.fl*9); spark(g,cap[0]+3,cap[1]-6,12,C,fl); K.ping(g,cap[0]+3,cap[1]-6,12,st.fl,C.power); }
    if(i===0&&pr){ K.ping(g,pr[0],pr[1],10,st.fl,C.hyd); }
    var rows=M.ph?3:n, rh=M.ph?rhP:Math.min(22,(ht-12)/rows); steps(g,HF.F,i,x1-lw,x1,y0+2,rh,C,M,{max:rows}); K.dots(g,n,i,x1-lw/2,y1-3,C,{gap:Math.min(11,lw/n)});
  }

  /* ---- exhaust: muffler inside the shroud; a crack leaks gas into the heating air ---- */
  function dExh(g,W,H,st,C,M){
    var cr=st.cr/100, lv=exLvl(st), hd=head(g,W,C,M,HF.c2,cr<=0?HF.noneC:st.heat?HF.rCO+": "+(lv>0.5?G.high:lv>0.15?MG.aMd:G.low):HF.ovb,{line:lv>0.15?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0;
    var cyY=y0+ht*0.12, mx0=x0+wd*0.14, mx1=x0+wd*(M.ph?0.62:0.56), my=y0+ht*0.58, mr=Math.min(ht*0.15,26), sr=mr+Math.min(12,ht*0.06);
    /* cylinders and risers */
    for(var k=0;k<4;k++){ var cx=mx0+(mx1-mx0)*(0.1+0.27*k); box(g,cx-14,cyY,28,Math.min(20,ht*0.1),C,C.struct,{r:3});
      K.pipe(g,[[cx,cyY+Math.min(20,ht*0.1)],[cx,my-sr-2],[cx,my-mr+2]],C,C.power,4,st.fl,{v:30}); }
    if(!M.ph) K.tx(g,HF.riser,mx0-6,(cyY+my-sr)/2+6,{s:8.5,c:C.muted,a:"right",mw:mx0-x0-4});
    /* shroud (outer) and muffler (inner) */
    g.save(); g.fillStyle=K.alpha(C.ctrl,0.1); K.rr(g,mx0,my-sr,mx1-mx0,sr*2,sr); g.fill(); g.strokeStyle=K.mix(C.panel,C.ctrl,0.7); g.lineWidth=1.4; g.setLineDash([5,3]); g.stroke(); g.restore();
    g.save(); g.fillStyle=K.mix(C.panel,"#6B5B4A",0.5); K.rr(g,mx0+8,my-mr,mx1-mx0-16,mr*2,mr); g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.5); g.lineWidth=1.2; g.stroke(); g.restore();
    for(k=0;k<9;k++){ var u=md(st.fl*0.5+k/9,1); dot(g,mx0+12+(mx1-mx0-24)*u,my+Math.sin(k*1.9+st.fl*2)*mr*0.5,2.4,K.mix(C.muted,C.ink,0.1),0.7); }
    K.tx(g,HF.muf,(mx0+mx1)/2,my,{s:M.sm,c:C.ink,w:600}); K.tx(g,HF.shr,(mx0+mx1)/2,my+sr+M.sm*0.9,{s:8.5,c:C.ctrl,mw:mx1-mx0});
    /* tailpipe out to the right/bottom */
    K.pipe(g,[[mx1-8,my+mr*0.4],[mx1+wd*0.06,my+mr*0.4],[mx1+wd*0.1,y1-6]],C,C.power,5,st.fl,{v:30}); if(!M.ph) K.tx(g,HF.tail,mx1+wd*0.1+6,y1-8,{s:8.5,c:C.muted,a:"left"});
    /* outside air into the shroud from the left; out of the shroud to the cabin (heat on) or overboard */
    K.flow(g,[[x0+2,my],[mx0,my]],st.fl,C.ctrl,2,{v:30}); K.tx(g,HF.fresh,x0+2,my-10,{s:8.5,c:C.ctrl,a:"left",mw:mx0-x0});
    var outTop=[[mx1-sr,my-sr],[mx1-sr,y0+ht*0.32],[x1-(M.ph?8:wd*0.22),y0+ht*0.32]];
    var col=lv>0.15?K.mix(C.power,C.muted,0.3):C.power; K.flow(g,outTop,st.fl,st.heat?col:K.alpha(C.power,0.25),2.2,{v:30});
    K.tx(g,st.heat?HF.toCab:HF.ovb,x1-(M.ph?8:wd*0.22),y0+ht*0.32-11,{s:M.sm,c:st.heat?C.power:C.muted,a:"right",mw:wd*0.3});
    /* the crack: gas leaks into the shroud air */
    if(cr>0){ var ckx=mx0+(mx1-mx0)*0.7, cky=my-mr; line(g,[[ckx-6*cr-2,cky+2],[ckx,cky-1],[ckx+3,cky+3],[ckx+8*cr+2,cky]],C.power,1.8);
      var nG=Math.round(2+8*cr); for(k=0;k<nG;k++){ var u2=md(st.fl*0.6+k/nG,1), gx=ckx+(outTop[1][0]-ckx)*Math.min(1,u2*2), gyy=cky-(cky-outTop[1][1])*u2;
        if(st.heat&&u2>0.5){ gx=outTop[1][0]+(outTop[2][0]-outTop[1][0])*(u2-0.5)*2; gyy=outTop[1][1]; } dot(g,gx,gyy,2.6,K.mix(C.muted,C.ink,0.15),0.8); }
      K.ping(g,ckx,cky,8,st.fl,C.power); }
    /* cabin CO meter (desktop) */
    if(!M.ph){ var bx=x1-wd*0.2; K.tx(g,HF.rCO,x1,y0+ht*0.46,{s:8.5,c:C.muted,a:"right",mw:wd*0.22}); bar(g,bx,y0+ht*0.46+9,wd*0.2,9,st.lv,st.lv>0.5?C.power:st.lv>0.15?C.fuel:C.hyd,C);
      K.tx(g,HF.soot,x1,y1-4,{s:8.5,c:C.muted,a:"right",mw:wd*0.36}); }
  }

  /* ---- cabin heat and ventilation on the side outline ---- */
  function dCab(g,W,H,st,C,M){
    var kh=st.kh/100, ka=st.ka/100, tmp=kh/(kh+ka+0.15), hd=head(g,W,C,M,HF.c3,HF.rTemp+": "+(tmp>0.6?HF.warm:tmp>0.3?HF.mixed:HF.coolT));
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, y1=H-M.pad, ht=y1-y0, kw=M.ph?0:Math.min(wd*0.2,130);
    var bx2={x:x0,y:y0+4,w:wd-kw-(kw?14:0),h:ht-M.sm*1.6}, T=K.acFit("side",bx2,{frame:K.frameOf("side",["cowling_baffling","cabin_door","windshield","seats_rails","propeller","nose_wheel_tire"],null,0.06)}); if(!T) return;
    g.save(); g.beginPath(); g.rect(bx2.x,bx2.y-4,bx2.w,bx2.h+8); g.clip();
    K.ac(g,T,C,{int:true,keep:["muffler_heat_shroud","firewall","defroster_outlets","cabin_heat_air_controls"],ids:["fuselage","cowling_baffling","windshield","cabin_door","wing","wing_strut","propeller","spinner","nose_wheel_tire","nose_gear_strut","main_wheel_tire","main_gear_strut","wheel_fairing"]});
    var mu=K.pc(T,"muffler_heat_shroud"), fw=K.pb(T,"firewall"), df=K.pc(T,"defroster_outlets"), cw=K.pc(T,"cowling_baffling"), cb=K.pb(T,"cowling_baffling"), seat=K.pc(T,"seats_rails"), wg=K.pb(T,"wing");
    g.restore(); if(!mu||!fw||!cb) return;
    var fx=fw[0]+fw[2]/2, inl=[cb[0]+cb[2]*0.12,cb[1]+cb[3]*0.78], vY=mu[1]-Math.min(18,ht*0.06), floorY=seat?seat[1]+10:mu[1]+8, flX=seat?seat[0]:fx+40;
    var pHot=[inl,[mu[0]-12,mu[1]],[mu[0]+12,mu[1]],[fx,vY]], pFloor=[[fx,vY],[fx+16,floorY],[flX,floorY]], pDef=[[fx,vY],[fx+10,vY-8],[df?df[0]:fx+20,df?df[1]+6:vY-30]];
    var pAir=[[cb[0]+cb[2]*0.2,cb[1]+cb[3]*0.3],[fx-10,cb[1]+cb[3]*0.3],[fx,vY-6]];
    K.flow(g,pHot,st.fl,K.alpha(C.power,0.35+0.65*kh),3.2,{v:10+40*kh});
    if(kh>0.02){ K.flow(g,pFloor,st.fl,K.alpha(C.power,0.3+0.7*kh),3.2,{v:10+40*kh}); K.flow(g,pDef,st.fl,K.alpha(C.power,0.3+0.7*kh),3,{v:10+40*kh}); }
    else K.tx(g,"✕",fx+8,vY,{s:11,c:C.hyd,w:700});
    if(ka>0.02) K.flow(g,pAir,st.fl,K.alpha(C.ctrl,0.3+0.7*ka),3,{v:10+40*ka});
    if(wg){ var vx=wg[0]+wg[2]*0.62; K.flow(g,[[vx,wg[1]+wg[3]*0.4],[vx,wg[1]+wg[3]+8]],st.fl,C.ctrl,1.8,{v:16}); }
    K.ping(g,fx,vY,7,st.fl,kh>0.02?C.power:C.hyd);
    if(!M.ph){ K.tx(g,HF.inl,inl[0],inl[1]+M.sm*1.2,{s:8.5,c:C.muted}); K.tx(g,HF.shr,mu[0],mu[1]+M.sm*1.3,{s:8.5,c:C.ctrl});
      K.tx(g,HF.fwv,fx,Math.max(y0+8,cb[1]-6),{s:8.5,c:C.muted}); if(df) K.tx(g,HF.defr,df[0]+8,df[1]-12,{s:8.5,c:C.power,a:"left"});
      if(wg) K.tx(g,HF.vent,wg[0]+wg[2]*0.62+8,wg[1]+wg[3]+12,{s:8.5,c:C.ctrl,a:"left",mw:x1-kw-wg[0]-wg[2]*0.62-20}); K.tx(g,HF.floor,flX,floorY+M.sm,{s:8.5,c:C.power}); }
    /* the two knobs, as pulled out of the panel */
    if(kw){ var kx=x1-kw*0.5; [[HF.kH,kh,C.power],[HF.kA,ka,C.ctrl]].forEach(function(q,i){ var yy=y0+20+i*Math.min(70,ht*0.36); K.tx(g,q[0],x1,yy,{s:M.sm,c:C.ink,a:"right",mw:kw});
      g.save(); g.fillStyle=K.surf(C,0.12); g.fillRect(x1-kw,yy+12,kw,8); g.restore(); var px2=x1-kw+kw*0.1+kw*0.8*q[1]; line(g,[[x1-kw,yy+16],[px2,yy+16]],K.mix(C.panel,C.ink,0.6),2.4); dot(g,px2,yy+16,6,q[2]); });
      K.tx(g,kh>0.02?HF.rValve+": "+G.open:HF.sealed,x1,y1-6,{s:8.5,c:kh>0.02?C.power:C.hyd,a:"right",mw:kw+30}); }
  }

  /* ---- firewall: fire zone, firewall, cabin; the fire triangle; the extinguisher class ---- */
  function dFire(g,W,H,st,C,M){
    var hole=!!st.hole, intoCab=(!st.ho)||hole, fl=st.fz, hd=head(g,W,C,M,HF.c4,intoCab?HF.smoke:HF.noSmoke,{line:intoCab?C.power:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0, tw=Math.min(wd*0.32,ht*1.1,200), lx1=x1-tw-12;
    var fwx=x0+(lx1-x0)*0.48, top=y0+8, bot=y1-M.sm*1.8;
    g.save(); g.fillStyle=K.alpha(C.power,0.07); g.fillRect(x0,top,fwx-x0,bot-top); g.restore();
    box(g,fwx-4,top,8,bot-top,C,C.struct,{r:2,fill:K.mix(C.panel,"#9AA0A6",0.6)});
    K.tx(g,HF.zone,(x0+fwx)/2,bot+M.sm*0.9,{s:8.5,c:C.power,mw:fwx-x0}); K.tx(g,HF.cabin,(fwx+lx1)/2,bot+M.sm*0.9,{s:8.5,c:C.muted,mw:lx1-fwx});
    K.tx(g,HF.fw,fwx,top-2,{s:8.5,c:C.muted});
    /* engine block and the flames */
    var ex=(x0+fwx)/2, ey=(top+bot)/2+10; box(g,ex-(fwx-x0)*0.28,ey-ht*0.12,(fwx-x0)*0.56,ht*0.28,C,C.struct,{r:5});
    if(fl>0.03){ flame(g,ex-10,ey-ht*0.12,ht*0.22*fl,st.fl,C,0.9); flame(g,ex+14,ey-ht*0.12,ht*0.16*fl,st.fl+1.3,C,0.8); smoke(g,ex,ey-ht*0.12-ht*0.2*fl,ht*0.25,st.fl,C,0.45*fl,5,top+6); }
    /* paths into the cabin: the heat/air valve and an unsealed hole */
    var vy=top+(bot-top)*0.3, hy=top+(bot-top)*0.7;
    dot(g,fwx,vy,5,st.ho?C.hyd:C.power); if(!M.ph) K.tx(g,HF.heatOff,fwx+10,vy-11,{s:8.5,c:st.ho?C.hyd:C.muted,a:"left",mw:lx1-fwx-14});
    if(hole){ ring(g,fwx,hy,5,C.power,2); K.tx(g,HF.hole,fwx+10,hy-11,{s:8.5,c:C.power,a:"left",mw:lx1-fwx-14}); }
    if(fl>0.03){ if(!st.ho) smoke(g,fwx+14,vy+6,ht*0.22,st.fl+0.5,C,0.5*fl,4,top+6); if(hole) smoke(g,fwx+14,hy+6,ht*0.22,st.fl,C,0.5*fl,4,top+6); }
    /* fuel line through the shutoff valve */
    var fy2=bot-10; K.pipe(g,[[lx1-6,fy2],[fwx+4,fy2],[ex+10,fy2],[ex+10,ey+ht*0.16]],C,C.fuel,3,st.fo?null:st.fl,{empty:!!st.fo,v:20});
    var vx=(fwx+lx1)/2; g.save(); g.fillStyle=st.fo?C.power:C.panel; g.strokeStyle=C.power; g.lineWidth=1.6; g.beginPath(); g.arc(vx,fy2,6,0,PI2); g.fill(); g.stroke(); g.restore();
    if(!M.ph) K.tx(g,HF.fuelOff,vx,fy2-13,{s:8.5,c:st.fo?C.power:C.muted,mw:lx1-fwx});
    /* fire triangle on the right */
    var tcx=x1-tw/2, tR=Math.max(16,Math.min(tw*0.42,ht*0.32,(ht-40-M.sm*2.6)/1.7)), tcy=y0+tR+16, P3=[[tcx,tcy-tR],[tcx+tR*0.87,tcy+tR*0.5],[tcx-tR*0.87,tcy+tR*0.5]];
    var sides=[[P3[2],P3[0],HF.tF,!st.fo],[P3[0],P3[1],HF.tA,true],[P3[1],P3[2],HF.tI,true]];
    sides.forEach(function(q,i){ line(g,[q[0],q[1]],q[3]?C.power:K.alpha(C.ink,0.15),q[3]?4:2,q[3]?null:[4,4]); var mx=(q[0][0]+q[1][0])/2, my=(q[0][1]+q[1][1])/2, ox=(mx-tcx)*0.35, oy=(my-tcy)*0.35;
      K.tx(g,q[2],mx+ox,my+oy+(i===2?6:0),{s:M.sm,c:q[3]?C.ink:C.muted,w:q[3]?600:400}); });
    if(fl>0.03) flame(g,tcx,tcy+tR*0.35,tR*0.7*fl,st.fl,C,0.85);
    /* extinguisher class */
    var ky=Math.min(y1-10,tcy+tR*0.68+8+M.sm*1.4); extinguisher(g,x1-tw+10,ky+8,Math.min(24,ht*0.12),C);
    K.tx(g,["A","B","C"][st.cls|0]+" · "+HF.K[st.cls|0],x1,ky-6,{s:M.sm,c:C.ink,a:"right",w:600,mw:tw-24}); K.tx(g,HF.kT,x1,ky+8,{s:8.5,c:C.muted,a:"right",mw:tw-24});
  }

  /* ---- carbon monoxide: the shroud leak reaches the cabin with the heat on; the detector darkens; symptoms appear ---- */
  function dCO(g,W,H,st,C,M){
    var lv=coLvl(st), sh=st.cv, hd=head(g,W,C,M,HF.c5,lv>0.3?HF.A[0]+" · "+HF.A[1]:HF.rLvl+": "+(lv>0.55?G.high:lv>0.2?MG.aMd:G.low),{line:lv>0.3?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, y1=H-M.pad, ht=y1-y0, sw2=M.ph?wd*0.4:Math.min(wd*0.3,200), ax1=x1-sw2-12;
    var bx3={x:x0,y:y0+4,w:ax1-x0,h:ht-8}, T=K.acFit("side",bx3,{frame:K.frameOf("side",["cowling_baffling","cabin_door","windshield","propeller","seats_rails","nose_wheel_tire"],null,0.06)}); if(!T) return;
    g.save(); g.beginPath(); g.rect(bx3.x,bx3.y-4,bx3.w,bx3.h+8); g.clip();
    K.ac(g,T,C,{int:true,keep:["muffler_heat_shroud","firewall","seats_rails"],ids:["fuselage","cowling_baffling","windshield","cabin_door","wing","wing_strut","propeller","spinner","nose_wheel_tire","nose_gear_strut","main_wheel_tire","main_gear_strut","wheel_fairing"]});
    g.restore(); var mu=K.pc(T,"muffler_heat_shroud"), fw=K.pb(T,"firewall"), seat=K.pc(T,"seats_rails"), cd=K.pb(T,"cabin_door"); if(!mu||!fw) return;
    var fx=fw[0]+fw[2]/2, cab=cd?[cd[0]+cd[2]*0.45,cd[1]+cd[3]*0.45]:[fx+40,mu[1]-20];
    var path=[[mu[0],mu[1]],[fx,mu[1]-6],[cab[0],cab[1]]];
    if(st.heat) K.flow(g,path,st.fl,K.alpha(C.power,0.7),3,{v:26});
    var nG=Math.round(12*lv); for(var k=0;k<nG;k++){ var u=md(st.fl*0.4+k/Math.max(1,nG),1), p=pat(path,plen(path),u); dot(g,p[0]+Math.sin(k*2.1+st.fl)*6,p[1]+Math.cos(k*1.7)*5,3,K.mix(C.muted,C.ink,0.2),0.75*(1-u*0.3)); }
    if(st.lk>0) K.ping(g,mu[0],mu[1],9,st.fl,C.power);
    if(st.fresh&&cd){ K.flow(g,[[cd[0]+cd[2]*0.7,cd[1]-6],[cd[0]+cd[2]*0.6,cd[1]+cd[3]*0.3]],st.fl,C.ctrl,2.2,{v:22}); }
    if(seat&&cd) K.person(g,seat[0]+8,seat[1]+2,Math.min(cd[3]*0.8,ht*0.42),C,{dir:-1,al:0.85});
    /* detector card (spot darkens) and the symptoms */
    var px=x1-sw2, cy=y0+8; K.tx(g,HF.det,x1,cy+4,{s:M.sm,c:C.muted,a:"right",mw:sw2});
    box(g,px,cy+14,Math.min(sw2*0.5,90),26,C,C.struct,{r:4,fill:"#F2EFE6"}); dot(g,px+Math.min(sw2*0.5,90)/2,cy+27,9,K.mix("#E9C46A","#2B2B2B",cl(sh,0,1)));
    K.tx(g,sh>0.45?HF.dDark:HF.dOk,px+Math.min(sw2*0.5,90)+6,cy+27,{s:8.5,c:sh>0.45?C.power:C.hyd,a:"left",mw:sw2-Math.min(sw2*0.5,90)-6});
    var sy0=cy+52, rh=Math.min(18,(y1-sy0-20)/5); for(k=0;k<5;k++){ var on=sh>0.18+k*0.14, yy=sy0+k*rh; dot(g,x1-5,yy,3.5,on?C.power:K.surf(C,0.16)); K.tx(g,HF.S[k],x1-14,yy,{s:M.sm,c:on?C.ink:C.muted,a:"right",w:on?600:400,mw:sw2-16}); }
    if(!M.ph) K.tx(g,HF.smell,x1,y1-4,{s:8.5,c:C.muted,a:"right",mw:sw2});
  }

  /* ---- fires: three kinds, the steps light in order, the flame shrinks ---- */
  function dFires(g,W,H,st,C,M){
    var kd=st.kd|0, S=HF.FS[kd], i=st.i|0, n=S.length, hd=head(g,W,C,M,HF.c6,HF.FK[kd]+" · "+(i+1)+" / "+n);
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, y1=H-M.pad, ht=y1-y0, lw=M.ph?wd*0.52:wd*0.44, ax1=x1-lw-12;
    var air=kd===1, cxI=(x0+ax1)/2, len=Math.min((ax1-x0)*0.9,ht*1.6), cyI=y0+ht*(air?0.42:0.5);
    if(air) K.icon(g,cxI,cyI,len,-4,C,{gear:true,prop:i<1});
    var fz=st.fz, loc=null;
    if(!air){ var T=K.acFit("side",{x:x0,y:y0+6,w:ax1-x0,h:ht-M.sm*2.4},{}); if(T){ K.ac(g,T,C,{}); line(g,[[x0,T.Y(T.g.gy)],[ax1,T.Y(T.g.gy)]],K.mix(C.panel,C.ink,0.35),1.2);
      loc=kd===0?K.pc(T,"cowling_baffling"):K.pc(T,"master_avionics_switches")||K.pc(T,"windshield"); } }
    else loc=[cxI-len*0.33,cyI];
    if(loc&&fz>0.03){ if(kd===2) smoke(g,loc[0]+8,loc[1]+10,ht*0.3,st.fl,C,0.6*fz,6,y0+4); else { flame(g,loc[0],loc[1]+8,ht*0.2*fz,st.fl,C,0.9); smoke(g,loc[0],loc[1]-ht*0.1*fz,ht*0.25,st.fl,C,0.4*fz,5,y0+4); } }
    if(loc&&fz<=0.03) K.tick(g,loc[0],loc[1],7,C);
    if(air&&i>=4) K.arrow(g,cxI+len*0.2,cyI+12,cxI+len*0.2+30,cyI+40,C.accent,1.8,7);
    steps(g,S,i,x1-lw,x1,y0+2,Math.min(24,(ht-M.sm*2)/n),C,M,{});
    K.tx(g,HF.logic,(x0+ax1)/2,y1-4,{s:8.5,c:C.muted,mw:ax1-x0}); if(!M.ph) K.tx(g,HF.poh,x1,y1-4,{s:8.5,c:C.muted,a:"right",mw:lw});
  }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:[],
    init:function(st){ st.fl=0; st.i=0; st.fz=1; st.lv=0; st.cv=0; },
    calc:function(st){ if(topic==="fire") st.i=Math.min(st.i|0,HF.FS[st.kd|0].length-1); },
    step:function(st,dt){ st.fl+=dt;
      if(topic==="firewall") st.fz=ez(st.fz,st.fo?0.15:1,dt,0.8);
      else if(topic==="fire"){ var n=HF.FS[st.kd|0].length; st.fz=ez(st.fz,cl(1-((st.i|0)+0.5)/n,0,1)*(st.i>=n-1?0:1),dt,1.5); }
      else if(topic==="exhaust") st.lv=ez(st.lv,exLvl(st),dt,1.2);
      else if(topic==="co") st.cv=ez(st.cv,coLvl(st),dt,0.9); },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(topic==="exhaust") dExh(g,W,H,st,C,M); else if(topic==="cabinheat") dCab(g,W,H,st,C,M); else if(topic==="firewall") dFire(g,W,H,st,C,M); else if(topic==="co") dCO(g,W,H,st,C,M); else if(topic==="fire") dFires(g,W,H,st,C,M); else dFuel(g,W,H,st,C,M); },
    ro:function(st){
      if(topic==="fueling"){ var i=st.i|0, bad=st.nob&&i>=3&&i<=5; return [[HF.rN,(i+1)+" / "+HF.F.length],[HF.rHz,bad?HF.spark:HF.hzNone]]; }   /* the item itself is the plate and the lit row */
      if(topic==="exhaust"){ var lv=exLvl(st); return [[HF.rCr,st.cr<=0?HF.noneC:nf(st.cr)+" % · "+G.rel],[HF.rPath,st.heat?HF.toCab:HF.ovb],[HF.rCO,lv>0.5?G.high:lv>0.15?MG.aMd:lv>0?G.low:G.none],[HF.rIns,HF.insT]]; }
      if(topic==="cabinheat"){ var kh=st.kh/100, ka=st.ka/100, t=kh/(kh+ka+0.15); return [[HF.rTemp,t>0.6?HF.warm:t>0.3?HF.mixed:HF.coolT],[HF.rDef,kh>0.02?G.on:G.off],[HF.rValve,kh>0.02?G.open:HF.sealed]]; }
      if(topic==="firewall") return [[HF.rFire,st.fo?HF.dying:HF.grow],[HF.rSm,(!st.ho||st.hole)?HF.smoke:HF.noSmoke],[HF.rFw,st.hole?HF.hole:HF.okS],[HF.rK,["A","B","C"][st.cls|0]+" · "+HF.K[st.cls|0]],[G.meaning,HF.kT]];
      if(topic==="co"){ var c=coLvl(st); return [[HF.rLvl,c>0.55?G.high:c>0.2?MG.aMd:c>0?G.low:G.none],[HF.rDet,c>0.45?HF.dDark:HF.dOk],[G.act,HF.A.join("، ")],[G.meaning,HF.smell]]; }
      var kd=st.kd|0, S=HF.FS[kd], j=Math.min(st.i|0,S.length-1); return [[HF.rK2,HF.FK[kd]],[HF.rN,(j+1)+" / "+S.length],[HF.rIt,S[j]],[HF.rLog,HF.logic],[G.state,HF.poh]];
    }
  };
};

/* =====================================================================================================================
   7. prop_vib — P={topic:"mount"|"inspect"|"balance"}. Verified facts: blade count, diameter, rated RPM, static RPM. Everything else
   is physics from the student's sliders (transmissibility, tip speed, vector sum); no limits, no torques.
   ===================================================================================================================== */
var PV={c1:a("قاعدة المحرك وعوازل الاهتزاز","The engine mount and vibration isolators"),c2:a("فحص المروحة ثابتة الخطوة","Inspecting the fixed-pitch propeller"),c3:a("موازنة المروحة وتتبعها","Propeller balancing and tracking"),
 rpm:a("دورات المحرك","Engine RPM"),iso:a("عوازل مطاطية","Rubber isolators"),sag:a("عوازل هابطة","Sagged isolators"),strap:a("شريط التأريض مقطوع","Ground strap broken"),
 eng:a("المحرك","Engine"),fw:a("الجدار الناري","Firewall"),tubes:a("أنابيب القاعدة الملحومة","Welded mount tubes"),cg:a("مركز ثقل المحرك","Engine centre of gravity"),
 dyn:a("محاور العوازل تلتقي قرب مركز الثقل","Isolator axes meet near the centre of gravity"),gap:a("فراغ المخروط والغطاء غير متساوٍ","Spinner to cowling gap uneven"),
 cur:a("تيار البادئ يبحث عن طريق آخر","Starter current looks for another path"),gstrap:a("شريط التأريض","Ground strap"),
 rF:a("تردد الدوران","Rotation frequency"),rT:a("نسبة النقل","Transmissibility"),rAir:a("الاهتزاز في الهيكل","Vibration in the airframe"),rFn:a("التردد الطبيعي","Natural frequency"),
 soft:a("منخفض: عوازل لينة","Low: soft isolators"),stiff:a("مرتفع: تثبيت صلب","High: stiff mounting"),reso:a("قرب الرنين","Near resonance"),
 rGap:a("فراغ المخروط","Spinner gap"),even:a("متساوٍ","Even"),uneven:a("أضيق من الأسفل","Narrower at the bottom"),rGnd:a("مسار التأريض","Ground path"),okG:a("عبر الشريط","Through the strap"),badG:a("عبر الكابلات والأسلاك","Through cables and wires"),
 curve:a("T مقابل تردد الدوران","T against rotation frequency"),
 /* inspect */
 def:a("ما تجده","Finding"),D:[a("سليمة","Sound"),a("حزّ في الحافة الأمامية","Nick in the leading edge"),a("تآكل قرب الطرف","Erosion near the tip"),a("شق قرب الجذر","Crack near the root"),a("خط زيت على الوجه الخلفي","Oil streak on the back face")],
 DM:[a("سجّل وقارن في الفحص القادم","Record and compare next time"),a("تنعيم حسب بيانات صانع المروحة","Blend per the propeller maker's data"),a("قِس وقارن بحدود صانع المروحة","Measure and compare with the maker's limits"),a("أوقفها عن الخدمة","Remove it from service"),a("افحص مانع عمود المرفق الأمامي","Check the front crankshaft seal")],
 strike:a("ارتطام المروحة","Propeller strike"),strikeM:a("ليس خدشاً: تعليمات صانعي المحرك والمروحة","Not a scratch: engine and propeller maker instructions"),
 twist:a("الزاوية تقل نحو الطرف","The angle falls towards the tip"),root:a("الجذر","Root"),tip:a("الطرف","Tip"),le:a("الحافة الأمامية","Leading edge"),stopped:a("متوقفة للفحص","Stopped for inspection"),
 rBl:a("الشفرات","Blades"),rDia:a("القطر","Diameter"),rTip:a("سرعة الطرف","Tip speed"),rMach:a("رقم ماخ للطرف","Tip Mach number"),rDo:a("الإجراء","Action"),safe:a("الإشعال OFF والمفتاح خارج القفل","Ignition OFF, key out"),
 /* balance */
 ang:a("زاوية الوزن التجريبي","Trial weight angle"),mass:a("حجم الوزن التجريبي","Trial weight size"),track:a("فحص التتبع","Tracking check"),
 v0:a("الاهتزاز الأصلي","Original vibration"),vn:a("بعد الوزن","With the weight"),acc:a("حساس الاهتزاز","Vibration sensor"),opt:a("حساس ضوئي وشريط عاكس","Optical sensor and reflective tape"),
 wt:a("الوزن على حاجز المخروط","Weight on the spinner bulkhead"),rV0:a("قبل","Before"),rVn:a("الآن","Now"),rDir:a("الاتجاه","Direction"),good:a("في المكان الصحيح","In the right place"),
 worse:a("زاد الاهتزاز: المكان خاطئ","Vibration rose: wrong place"),better:a("قلّ الاهتزاز","Vibration fell"),lim:a("الحد المقبول من صانع المروحة","Acceptable level from the propeller maker"),
 ptr:a("مؤشر ثابت","Fixed pointer"),bA:a("الشفرة أ","Blade A"),bB:a("الشفرة ب","Blade B"),trk:a("الطرفان في مسار واحد؟","Do both tips run in one path?"),bent:a("فرق: شفرة منحنية أو تثبيت","Difference: bent blade or mounting"),
 rTr:a("التتبع","Tracking"),spinner:a("المخروط يُعاد إلى موضعه بالعلامات","The spinner goes back on its marks")};

LAB.prop_vib=function(P){
  P=P||{}; var topic=["mount","inspect","balance"].indexOf(P.topic)>=0?P.topic:"mount";
  /* without the verified rated RPM: a plain 2,900 RPM range marked «مثال» (never the aircraft's own number) */
  var rF=K.num("engine.power_rpm"), rMax=rF!=null?rF:2900, rEx=rF!=null?"":" · "+G.ex, blades=K.num("prop.blades"), dia=K.num("prop.diameter"), dUnit=K.unit("prop.diameter");
  var Dm=dia!=null?(dUnit==="in"?dia*0.0254:dUnit==="m"?dia:null):null, nb=blades||2;
  var ctl=[], tog=[], pre=[];
  if(topic==="mount"){ ctl=[{k:"rpm",ar:PV.rpm,min:600,max:rMax,step:100,v:rF!=null?Math.round(rMax*0.9/100)*100:2600,f:function(v){ return nf(v)+" RPM"+rEx; }}];
    tog=[{k:"iso",ar:PV.iso,v:true},{k:"sag",ar:PV.sag,v:false},{k:"strap",ar:PV.strap,v:false}]; }
  else if(topic==="inspect"){ ctl=[{k:"rpm",ar:PV.rpm,min:0,max:rMax,step:100,v:0,f:function(v){ return v<=0?PV.stopped:nf(v)+" RPM"+rEx; }},{k:"def",ar:PV.def,min:0,max:4,step:1,v:1,f:function(v){ return PV.D[v|0]; }}];
    tog=[{k:"strike",ar:PV.strike,v:false}]; }
  else { ctl=[{k:"ang",ar:PV.ang,min:0,max:350,step:10,v:90,f:function(v){ return nf(v)+"°"; }},{k:"mass",ar:PV.mass,min:0,max:100,step:5,v:40,f:function(v){ return nf(v)+" %"; }}];
    tog=[{k:"track",ar:PV.track,v:false}]; }

  /* mount physics: single degree of freedom, base excitation; fn soft vs stiff (illustrative), damping ratio z */
  function Tm(r,z){ var a2=1-r*r, b=2*z*r; return Math.sqrt((1+b*b)/(a2*a2+b*b)); }
  function mnt(st){ var f=st.rpm/60, fn=st.iso?(st.sag?11:8):38, z=st.iso?0.12:0.06, r=f/fn; return {f:f,fn:fn,z:z,r:r,T:Tm(r,z)}; }
  /* balance: vibration vector V = V0 + k * W(angle + lag) */
  var V0A=70*DEG, LAG=30*DEG, KW=1/60;
  function bal(st){ var a1=st.ang*DEG+LAG, wx=Math.cos(a1)*st.mass*KW, wy=Math.sin(a1)*st.mass*KW, vx=Math.cos(V0A)+wx, vy=Math.sin(V0A)+wy; return {vx:vx,vy:vy,m:Math.hypot(vx,vy),wx:wx,wy:wy}; }

  /* ---- mount: side schematic, nose to the left; the engine shakes, the airframe shakes T times as much ---- */
  function dMount(g,W,H,st,C,M){
    var m=mnt(st), air=Math.min(2.5,m.T), hd=head(g,W,C,M,PV.c1,PV.rT+" · T = "+nf(m.T,2)+(m.T>1.5?" · "+PV.reso:""),{line:m.T>1.5||st.strap?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, y1=H-M.pad, ht=y1-y0, cw=M.ph?0:Math.min(wd*0.32,220), dx1=x1-cw-(cw?16:0);
    var fwX=dx1-Math.max(10,(dx1-x0)*0.08), ecx=x0+(dx1-x0)*0.36, ecy=y0+ht*0.48+(st.sag?6:0), ew=(dx1-x0)*0.34, eh=Math.min(ht*0.42,ew*0.7);
    var sh=Math.sin(st.fl*(4+st.rpm/250)*PI2*0.25), eA=Math.min(4,1.5+st.rpm/900), fA=eA*air*0.6;
    /* firewall shakes with the transmitted amplitude */
    var fwo=sh*fA; box(g,fwX-5+fwo,y0+4,10,ht-M.sm*2,C,C.struct,{r:2,fill:K.mix(C.panel,"#9AA0A6",0.6)}); K.tx(g,PV.fw,fwX,y1-2,{s:8.5,c:C.muted});
    /* engine with prop and spinner */
    var eo=sh*eA, ex=ecx+eo; box(g,ex-ew/2,ecy-eh/2,ew,eh,C,C.struct,{r:8,fill:K.mix(C.panel,C.struct,0.35)}); K.tx(g,PV.eng,ex,ecy+eh*0.3,{s:M.sm,c:C.ink,w:600});
    var spx=ex-ew/2-8; g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.5); g.beginPath(); g.moveTo(spx,ecy-eh*0.2); g.quadraticCurveTo(spx-eh*0.4,ecy,spx,ecy+eh*0.2); g.closePath(); g.fill(); g.restore();
    g.save(); g.fillStyle=K.alpha(C.ink,0.12); g.beginPath(); g.ellipse(spx-3,ecy,3,Math.min(eh*1.1,ht*0.46),0,0,PI2); g.fill(); g.restore();
    /* cowling line (fixed to the airframe): the spinner gap shows sagging */
    var cwlT=y0+ht*0.48-eh*0.5-8, cwlB=y0+ht*0.48+eh*0.5+8; line(g,[[spx+4,cwlT],[fwX-6,cwlT]],K.alpha(C.ink,0.35),1.2,[6,4]); line(g,[[spx+4,cwlB],[fwX-6,cwlB]],K.alpha(C.ink,0.35),1.2,[6,4]);
    if(st.sag){ K.ping(g,spx+6,ecy+eh*0.2+4,7,st.fl,C.power); if(!M.ph) K.tx(g,PV.gap,spx-6,cwlB+M.sm*1.1,{s:8.5,c:C.power,a:"left",mw:fwX-spx}); }
    /* four isolators angled towards the CG (dynafocal), tubes back to the firewall */
    var cg=[ex,ecy], pts=[[ex+ew*0.32,ecy-eh*0.42],[ex+ew*0.32,ecy+eh*0.42],[ex+ew*0.46,ecy-eh*0.2],[ex+ew*0.46,ecy+eh*0.2]];
    pts.forEach(function(p,i){ var an=Math.atan2(cg[1]-p[1],cg[0]-p[0]); line(g,[[p[0],p[1]],[fwX-4+fwo,y0+ht*(i%2?0.78:0.18)+(i>1?(i%2?-ht*0.12:ht*0.12):0)]],K.mix(C.panel,C.ink,0.6),2.4);
      if(st.iso){ line(g,[p,cg],K.alpha(C.accent,0.35),1,[3,3]); g.save(); g.translate(p[0],p[1]); g.rotate(an); g.fillStyle=st.sag?K.mix("#2B2B2B",C.power,0.3):"#2B2B2B"; K.rr(g,-6,-4,12,8,3); g.fill(); g.restore(); }
      else { dot(g,p[0],p[1],3,C.ink); } });
    if(st.iso){ dot(g,cg[0],cg[1],4,C.accent); ring(g,cg[0],cg[1],7,C.accent,1.2); if(!M.ph) K.tx(g,PV.dyn,ex,ecy-eh/2-M.sm*0.9,{s:8.5,c:C.accent,mw:ew*1.6}); }
    /* ground strap, or the current through a control cable when it is broken */
    var gsx=ex+ew*0.5, gsy=ecy+eh*0.5; if(!st.strap){ line(g,[[gsx,gsy],[gsx+8,gsy+10],[fwX-4+fwo,gsy+10]],C.hyd,2,[2,2]); if(!M.ph) K.tx(g,PV.gstrap,(gsx+fwX)/2,gsy+20,{s:8.5,c:C.hyd}); }
    else { var cab=[[gsx-ew*0.3,ecy+eh*0.3],[gsx-ew*0.3,cwlB+4],[fwX-4,cwlB+4]]; line(g,cab,C.power,1.6); tokens(g,cab,st.fl,3,2.4,C.power,40); K.tx(g,PV.cur,(ex+fwX)/2,cwlB+M.sm*1.6,{s:8.5,c:C.power,mw:fwX-ex+ew*0.4}); }
    /* transmissibility curve with the operating point */
    if(cw){ var px0=x1-cw, py0=y0+M.sm*1.6, py1=y1-M.sm*1.8; panel(g,px0,py0,cw,py1-py0,C,0.03); K.tx(g,PV.curve,x1-cw/2,y0+3,{s:8.5,c:C.muted,mw:cw});
      var fMax=rMax/60*1.05, X=function(f){ return px0+8+(cw-16)*f/fMax; }, Y=function(t){ return py1-6-(py1-py0-16)*Math.min(1,Math.log(1+t)/Math.log(1+4)); }, cv=[];
      for(var k=0;k<=60;k++){ var f=fMax*k/60; cv.push([X(f),Y(Tm(f/m.fn,m.z))]); } line(g,cv,C.accent,2);
      line(g,[[px0+6,Y(1)],[x1-6,Y(1)]],K.alpha(C.ink,0.3),1,[3,3]); K.tx(g,"T = 1",x1-8,Y(1)-7,{s:8.5,c:C.muted,a:"right",m:true});
      var sr=K.rng("engine.static_rpm"); if(sr){ g.save(); g.fillStyle=K.alpha(C.hyd,0.1); g.fillRect(X(sr[0]/60),py0+2,Math.max(2,X(sr[1]/60)-X(sr[0]/60)),py1-py0-4); g.restore(); }
      var op=[X(m.f),Y(m.T)]; dot(g,op[0],op[1],4.5,m.T>1.5?C.power:C.hyd); ring(g,op[0],op[1],8+2*Math.sin(st.fl*5),m.T>1.5?C.power:C.hyd,1.2);
      K.tx(g,"Hz",x1-8,py1+M.sm*0.9,{s:8.5,c:C.muted,a:"right",m:true}); }
  }

  /* ---- inspect: front view of the two blades, the defect, the twist along the blade ---- */
  function dInsp(g,W,H,st,C,M){
    var df=st.def|0, bad=st.strike||df===3, hd=head(g,W,C,M,PV.c2,st.strike?PV.strikeM:PV.D[df]+" · "+PV.DM[df],{line:bad?C.power:df?C.fuel:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, y1=H-M.pad, ht=y1-y0, tw=M.ph?0:Math.min(wd*0.3,200), cx=x0+(wd-tw-(tw?16:0))/2, cy=y0+ht*0.5, R=Math.min((wd-tw)*0.44,ht*0.48);
    var spin=st.rpm>0, an=st.ang, k, qx=0, qy=0;
    if(spin){ g.save(); g.fillStyle=K.alpha(C.ink,0.08); g.beginPath(); g.arc(cx,cy,R,0,PI2); g.fill(); g.restore(); }
    for(var b=0;b<nb;b++){ var a1=an+b*PI2/nb; g.save(); g.translate(cx,cy); g.rotate(a1); g.globalAlpha=spin?0.55:1;
      g.fillStyle=K.mix(C.panel,"#9AA3AD",0.75); g.strokeStyle=K.mix(C.panel,C.ink,0.55); g.lineWidth=1.2; g.beginPath(); g.moveTo(R*0.12,-R*0.08); g.quadraticCurveTo(R*0.55,-R*0.15,R*0.97,-R*0.06); g.quadraticCurveTo(R*1.0,0,R*0.97,R*0.05);
      g.quadraticCurveTo(R*0.55,R*0.09,R*0.12,R*0.07); g.closePath(); g.fill(); g.stroke();
      g.fillStyle=K.alpha("#F5F5F0",0.9); g.fillRect(R*0.9,-R*0.045,R*0.07,R*0.085);
      if(!spin&&b===0){ if(df===1){ g.fillStyle=C.panel; g.beginPath(); g.arc(R*0.62,-R*0.1,R*0.025,0,PI2); g.fill(); }
        if(df===2){ g.fillStyle=K.alpha("#7A6A55",0.8); g.fillRect(R*0.8,-R*0.1,R*0.14,R*0.035); }
        if(df===3){ g.strokeStyle=C.power; g.lineWidth=1.6; g.beginPath(); g.moveTo(R*0.2,-R*0.06); g.lineTo(R*0.24,-R*0.01); g.lineTo(R*0.22,R*0.03); g.stroke(); }
        if(df===4){ g.strokeStyle=K.alpha("#5A4A2A",0.8); g.lineWidth=3; g.beginPath(); g.moveTo(R*0.14,R*0.0); g.lineTo(R*0.45,R*0.03); g.stroke(); } }
      if(st.strike&&b===1){ g.strokeStyle=C.power; g.lineWidth=2; g.beginPath(); g.moveTo(R*0.85,-R*0.04); g.lineTo(R*0.97,R*0.06); g.stroke(); }
      g.restore(); }
    g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.6); g.beginPath(); g.arc(cx,cy,R*0.13,0,PI2); g.fill(); g.restore();
    /* inspector's torch sweeping blade 0 (stopped) and the defect ping */
    if(!spin){ var u=0.15+0.8*(0.5+0.5*Math.sin(st.fl*0.9)), tx=cx+Math.cos(an)*R*u, ty=cy+Math.sin(an)*R*u; K.torch(g,x0+10,y1-6,tx,ty-R*0.08,8,C,0.8);
      var dr=[0,0.62,0.86,0.22,0.3][df]; if(df){ qx=cx+Math.cos(an)*R*dr+Math.sin(an)*R*0.08, qy=cy+Math.sin(an)*R*dr-Math.cos(an)*R*0.08; K.ping(g,qx,qy,9,st.fl,bad?C.power:C.fuel); }
      K.tx(g,PV.le,cx+R*0.55,cy-R*0.2,{s:8.5,c:C.muted});
      /* magnifier on the defect (desktop) */
      if(!M.ph&&df){ var mr=Math.min(ht*0.2,R*0.42), mx=x0+mr+6, my=y1-mr-6; line(g,[[qx,qy],[mx+mr*0.7,my-mr*0.7]],K.alpha(C.ink,0.3),1,[3,3]);
        g.save(); g.beginPath(); g.arc(mx,my,mr,0,PI2); g.fillStyle=K.mix(C.panel,C.bg,0.5); g.fill(); g.clip();
        g.fillStyle=K.mix(C.panel,"#9AA3AD",0.75); g.beginPath(); g.moveTo(mx-mr,my-mr*0.25); g.quadraticCurveTo(mx,my-mr*0.42,mx+mr,my-mr*0.3); g.lineTo(mx+mr,my+mr); g.lineTo(mx-mr,my+mr); g.closePath(); g.fill();
        if(df===1){ g.fillStyle=K.mix(C.panel,C.bg,0.5); g.beginPath(); g.arc(mx,my-mr*0.36,mr*0.14,0,PI); g.fill(); g.strokeStyle=C.power; g.lineWidth=1.2; g.beginPath(); g.arc(mx,my-mr*0.36,mr*0.14,0,PI); g.stroke(); }
        if(df===2){ for(k=0;k<14;k++){ dot(g,mx-mr*0.6+((k*0.61)%1)*mr*1.3,my-mr*0.25+((k*0.37)%1)*mr*0.4,1.6,"#6E5E4A",0.85); } }
        if(df===3){ g.strokeStyle=C.power; g.lineWidth=1.8; g.beginPath(); g.moveTo(mx-mr*0.1,my-mr*0.32); g.lineTo(mx+mr*0.05,my); g.lineTo(mx-mr*0.05,my+mr*0.3); g.lineTo(mx+mr*0.08,my+mr*0.6); g.stroke(); }
        if(df===4){ g.fillStyle=K.alpha("#5A4A2A",0.7); g.beginPath(); g.ellipse(mx,my+mr*0.3,mr*0.7,mr*0.12,-0.1,0,PI2); g.fill(); }
        g.restore(); ring(g,mx,my,mr,K.mix(C.panel,C.ink,0.5),2); } }
    K.tx(g,PV.root,cx+R*0.22,cy+R*0.14,{s:8.5,c:C.muted}); K.tx(g,PV.tip,cx+R*0.94,cy+R*0.12,{s:8.5,c:C.muted});
    var dt=K.ft("prop.diameter"); if(dt){ line(g,[[cx-R,cy+R*0.3],[cx+R,cy+R*0.3]],K.alpha(C.ink,0.35),1,[3,3]); K.plate(g,dt,cx-R*0.55,cy+R*0.3,C,{s:8.5,m:true}); }
    /* twist: airfoil sections from root to tip, the angle falls towards the tip */
    if(tw){ var px0=x1-tw, rows=4, rh=(ht-M.sm*3)/rows; K.tx(g,PV.twist,x1,y0+5,{s:8.5,c:C.muted,a:"right",mw:tw});
      for(k=0;k<rows;k++){ var rr=0.3+0.2*k, beta=Math.atan(1.1/(PI*rr*2))*1.25, yy=y0+M.sm*1.6+rh*(k+0.5), xx=px0+tw*0.45, L2=Math.min(tw*0.5,rh*1.6);
        g.save(); g.translate(xx,yy); g.rotate(-beta); g.fillStyle=K.mix(C.panel,"#9AA3AD",0.6); g.strokeStyle=K.mix(C.panel,C.ink,0.55); g.beginPath(); g.moveTo(-L2/2,0); g.quadraticCurveTo(-L2*0.3,-L2*0.16,L2/2,0); g.quadraticCurveTo(-L2*0.3,L2*0.05,-L2/2,0); g.fill(); g.stroke(); g.restore();
        line(g,[[xx-L2/2-4,yy],[xx+L2/2+4,yy]],K.alpha(C.ink,0.25),1,[2,3]); K.tx(g,k===0?PV.root:k===rows-1?PV.tip:"",x1,yy,{s:8.5,c:C.muted,a:"right"}); } }
  }

  /* ---- balance: polar plot of the vibration vector; the trial weight moves it; tracking inset ---- */
  function dBal(g,W,H,st,C,M){
    var b=bal(st), pct=b.m*100, hd=head(g,W,C,M,PV.c3,st.track?PV.trk:PV.rVn+": "+nf(pct)+" % "+(pct<100?"↓":"↑"),{line:pct<25?C.hyd:pct<100?C.fuel:C.power});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, y1=H-M.pad, ht=y1-y0;
    if(st.track){ /* tracking: turn by hand; each tip passes the fixed pointer; a difference means a bent blade or mounting */
      var cx=x0+wd*0.38, cy=y0+ht*0.5, R=Math.min(wd*0.32,ht*0.44), an=st.fl*0.5;
      for(var k=0;k<nb;k++){ var a1=an+k*PI2/nb, off=k===1?R*0.05:0; g.save(); g.translate(cx,cy); g.rotate(a1); g.fillStyle=K.mix(C.panel,"#9AA3AD",0.7); g.strokeStyle=K.mix(C.panel,C.ink,0.5);
        g.beginPath(); g.moveTo(R*0.1,-R*0.05); g.lineTo(R*0.95,-R*0.03+off); g.lineTo(R*0.95,R*0.03+off); g.lineTo(R*0.1,R*0.05); g.closePath(); g.fill(); g.stroke(); g.restore(); }
      var pX=cx, pY=cy+R+6; line(g,[[pX,pY+12],[pX,pY]],C.accent,2.4); K.tx(g,PV.ptr,pX+8,pY+8,{s:8.5,c:C.accent,a:"left"});
      var lx=x0+wd*0.74; K.tx(g,PV.bA,lx,y0+ht*0.3,{s:M.sm,c:C.ink}); K.tx(g,PV.bB,lx,y0+ht*0.5,{s:M.sm,c:C.ink});
      line(g,[[lx-20,y0+ht*0.3+10],[lx+20,y0+ht*0.3+10]],C.hyd,2); line(g,[[lx-20,y0+ht*0.5+14],[lx+20,y0+ht*0.5+14]],C.power,2);
      K.tx(g,PV.bent,x1,y0+ht*0.68,{s:8.5,c:C.power,a:"right",mw:wd*0.4}); K.tx(g,PV.lim,x1,y0+ht*0.68+14,{s:8.5,c:C.muted,a:"right",mw:wd*0.4}); return; }
    /* polar plot (left), front view with the weight and the sensors (right) */
    var pr=Math.min(ht*0.44,wd*(M.ph?0.26:0.22)), pcx=x0+pr+8, pcy=y0+ht*0.5, sc=pr/1.6;
    ring(g,pcx,pcy,pr,K.alpha(C.ink,0.25),1); ring(g,pcx,pcy,sc,K.alpha(C.ink,0.18),1); line(g,[[pcx-pr,pcy],[pcx+pr,pcy]],K.alpha(C.ink,0.15),1); line(g,[[pcx,pcy-pr],[pcx,pcy+pr]],K.alpha(C.ink,0.15),1);
    var v0=[pcx+Math.cos(V0A)*sc,pcy-Math.sin(V0A)*sc], wv=[v0[0]+b.wx*sc,v0[1]-b.wy*sc], vn=[pcx+b.vx*sc,pcy-b.vy*sc];
    K.arrow(g,pcx,pcy,v0[0],v0[1],K.mix(C.ink,C.panel,0.35),2,7); K.arrow(g,v0[0],v0[1],wv[0],wv[1],C.fuel,2,7); K.arrow(g,pcx,pcy,vn[0],vn[1],pct<25?C.hyd:C.power,2.6,8);
    if(!M.ph){ K.tx(g,PV.v0,v0[0]+6,v0[1]-6,{s:8.5,c:C.muted,a:"left"}); K.tx(g,PV.vn,vn[0]+6,vn[1]+10,{s:8.5,c:pct<25?C.hyd:C.power,a:"left"}); }
    /* front view */
    var fx=x0+wd*(M.ph?0.74:0.6), fy=pcy, fR=Math.min(ht*0.3,wd*0.13), sp=st.fl*6, amp=Math.min(5,b.m*3.5), shk=Math.sin(st.fl*31)*amp;
    g.save(); g.fillStyle=K.alpha(C.ink,0.08); g.beginPath(); g.arc(fx+shk*0.3,fy,fR,0,PI2); g.fill(); g.restore();
    g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.55); g.beginPath(); g.arc(fx+shk*0.3,fy,fR*0.22,0,PI2); g.fill(); g.restore();
    var wa=sp+st.ang*DEG; dot(g,fx+shk*0.3+Math.cos(wa)*fR*0.17,fy+Math.sin(wa)*fR*0.17,3.5,C.fuel);
    var ta=sp; line(g,[[fx+Math.cos(ta)*fR*0.25,fy+Math.sin(ta)*fR*0.25],[fx+Math.cos(ta)*fR*0.9,fy+Math.sin(ta)*fR*0.9]],K.alpha(C.ink,0.4),2);
    dot(g,fx+Math.cos(ta)*fR*0.6,fy+Math.sin(ta)*fR*0.6,2.5,"#F5F5F0");
    box(g,fx+fR+6,fy-6,12,12,C,C.sys,{r:3}); box(g,fx-6,fy-fR-16,12,10,C,C.sys,{r:3});
    if(!M.ph){ K.tx(g,PV.acc,fx+fR+22,fy,{s:8.5,c:C.muted,a:"left",mw:x1-fx-fR-24}); K.tx(g,PV.opt,fx,fy-fR-24,{s:8.5,c:C.muted,mw:x1-x0-pr*2}); K.tx(g,PV.wt,fx,fy+fR+M.sm,{s:8.5,c:C.fuel,mw:wd*0.4}); }
    /* vibration trace */
    if(!M.ph){ var tx0=fx+fR+24, tx1=x1, ty=fy+fR*0.6; if(tx1-tx0>50){ var tr=[]; for(k=0;k<=30;k++) tr.push([tx0+(tx1-tx0)*k/30,ty-Math.sin(k*0.9-st.fl*8)*Math.min(10,b.m*8)]); line(g,tr,pct<25?C.hyd:C.power,1.6); } }
  }

  return {
    ctl:ctl, tog:tog, pre:pre,
    eq:topic==="mount"?["f = RPM ÷ 60","T = √((1 + (2ζr)²) ÷ ((1 − r²)² + (2ζr)²)), r = f ÷ fn"]:topic==="inspect"?["v = π · D · RPM ÷ 60","M = v ÷ 340.3"]:["V = V₀ + k · W"],
    init:function(st){ st.fl=0; st.ang=0; },
    calc:function(){},
    step:function(st,dt){ st.fl+=dt; if(topic==="inspect"){ var w=st.rpm>0?(4+st.rpm/150):0; st.ang=md(st.ang+w*dt*0.6,PI2); } },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(topic==="inspect") dInsp(g,W,H,st,C,M); else if(topic==="balance") dBal(g,W,H,st,C,M); else dMount(g,W,H,st,C,M); },
    ro:function(st){
      if(topic==="mount"){ var m=mnt(st); return [[PV.rF,nf(m.f,1)+" Hz"],[PV.rT,nf(m.T,2)],[PV.rFn,st.iso?PV.soft:PV.stiff],[PV.rAir,m.T>1.5?PV.reso:m.T<1?G.low:G.high],[PV.rGap,st.sag?PV.uneven:PV.even],[PV.rGnd,st.strap?PV.badG:PV.okG]]; }
      if(topic==="inspect"){ var r=[]; if(blades!=null) r.push([PV.rBl,nf(blades)]); var dt=K.ft("prop.diameter"); if(dt) r.push([PV.rDia,dt]);
        if(Dm&&st.rpm>0){ var v=PI*Dm*st.rpm/60; r.push([PV.rTip,nf(v)+" m/s"]); r.push([PV.rMach,nf(v/340.3,2)]); } else r.push([G.state,PV.safe]);
        r.push([PV.rDo,st.strike?PV.strikeM:PV.DM[st.def|0]]); return r; }
      if(st.track) return [[PV.rTr,PV.bent],[G.state,PV.lim],[G.meaning,PV.spinner]];
      var b=bal(st), pct=b.m*100; return [[PV.rV0,"100 %"],[PV.rVn,nf(pct)+" %"],[PV.rDir,pct<25?PV.good:pct<100?PV.better:PV.worse],[G.state,PV.lim]];
    }
  };
};

/* =====================================================================================================================
   8. fuel_system — P={view:"layout"|"sample"|"gauge"|"pilot"|"checks"}. Capacities, usable/unusable and the totalizer presets come
   from verified facts only; drain counts, fuel grades and burn rates are not numbers here. Order of the path follows the lessons:
   tanks → selector → reservoir → aux pump → shutoff → strainer (firewall) → engine pump → fuel/air unit → distribution valve → nozzles.
   ===================================================================================================================== */
var FB="#4A8FE0", FJ="#D8C98C", FW="#CFE3EE", FSED="#7A5C3A";   /* avgas blue, jet fuel straw, water, sediment (physical colours) */
var FS={capL:a("طريق الوقود من الخزانين حتى الفوهات","Fuel path from the tanks to the nozzles"),capS:a("عينة الوقود في الكأس","Fuel sample in the cup"),
 capG:a("الكمية المقيسة والمحسوبة","Measured and computed quantity"),capP:a("الوقود للطيار","Fuel for the pilot"),capC:a("فحص الوقود قبل الطيران","Preflight fuel check"),
 tL:a("الخزان الأيسر","Left tank"),tR:a("الخزان الأيمن","Right tank"),vent:a("التهوية","Vent"),sel:a("المنتقي","Selector"),res:a("الخزان الاحتياطي","Reservoir"),
 aux:a("المضخة الإضافية","Aux pump"),shut:a("صمام القطع","Shutoff valve"),str:a("المصفاة","Strainer"),edp:a("مضخة المحرك","Engine pump"),fcu:a("وحدة الوقود والهواء","Fuel/air unit"),
 dist:a("صمام التوزيع","Distribution valve"),noz:a("الفوهات","Nozzles"),fw:a("الجدار الناري","Firewall"),cabin:a("جهة المقصورة","Cabin side"),eng:a("جهة المحرك","Engine side"),
 ok:a("الوقود يصل إلى المحرك","Fuel reaches the engine"),starv:a("انقطاع الوقود: الخزان المختار فارغ","Fuel starvation: the selected tank is empty"),
 exh:a("نفاد الوقود: الخزانان فارغان","Fuel exhaustion: both tanks empty"),shutM:a("صمام القطع مسحوب: لا وقود للمحرك","Shutoff pulled: no fuel to the engine"),
 ventM:a("التهوية مسدودة: التدفق يضعف","Vent blocked: the flow weakens"),feed:a("التغذية","Feeding from"),inT:a("في الخزانين، قابل للاستعمال","In the tanks, usable"),
 usable:a("قابل للاستعمال","Usable"),unus:a("غير قابل للاستعمال","Unusable"),total:a("السعة الكلية","Total capacity"),toEng:a("إلى المحرك","To the engine"),
 yes:a("يصل","Reaches"),no:a("لا يصل","Does not reach"),weak:a("يصل ضعيفاً","Reaches, weak"),
 cSel:a("منتقي الوقود","Fuel selector"),cL:a("الخزان الأيسر %","Left tank %"),cR:a("الخزان الأيمن %","Right tank %"),tSh:a("اسحب صمام القطع","Pull the shutoff"),
 tVb:a("سد التهوية","Block the vent"),tAux:a("المضخة الإضافية تعمل","Aux pump on"),
 /* sample */
 cup:a("كأس العينة","Sampler cup"),water:a("ماء","Water"),sed:a("رواسب","Sediment"),take:a("خذ عينة","Take a sample"),cPt:a("نقطة التصريف","Drain point"),
 tW:a("تلوث: ماء ورواسب","Contamination: water and sediment"),tJ:a("وقود خطأ","Wrong fuel"),nS:a("العينات من هذه النقطة","Samples from this point"),
 wL:a("طبقة ماء في القاع","Water layer at the bottom"),wD:a("قطرات في القاع","Droplets at the bottom"),wN:a("لا ماء","No water"),col:a("اللون","Colour"),
 blue:a("أزرق","Blue"),clear:a("شفاف أو مائل للصفرة","Clear or straw"),dec:a("القرار","Decision"),rep:a("كرر من النقطة نفسها","Repeat from the same point"),
 clean:a("نظيفة: النقطة التالية","Clean: next point"),nogo:a("لا تطير حتى يُحسم","No flight until resolved"),smell:a("شمّ الرائحة أيضاً","Smell it too"),
 when:a("قبل الرحلات كلها وبعد أي تزوّد","Before every flight and after every refuelling"),pts:a("نقاط التصريف حسب طائرتك","Drain points per your aircraft"),
 /* gauge */
 sender:a("مرسل العوامة","Float sender"),float:a("العوامة","Float"),wiper:a("مقاومة متغيرة","Variable resistor"),disp:a("شاشة العرض","Display"),meas:a("مقيس","Measured"),
 comp:a("محسوب","Computed"),act:a("الفعلي","Actual"),totz:a("مجمّع الوقود","Fuel totalizer"),start:a("رقم البداية","Start figure"),actN:a("الفعلي الآن","Actual now"),
 totS:a("المجمّع يعرض","Totalizer shows"),diff:a("الفرق","Difference"),zero:a("الصفر: يبقى غير القابل للاستعمال","Zero: the unusable fuel remains"),
 cUsed:a("المستهلك %","Used %"),cTilt:a("ميل الأرض","Ground slope"),tRed:a("تعبئة حتى العلامة","Filled to the tab"),tErr:a("رقم بداية خاطئ","Wrong start figure"),
 eyes:a("قارن بالنظر في الخزان","Compare with a look in the tank"),slope:a("الأرض مائلة: القراءة تتغير","Sloping ground: the reading shifts"),
 errM:a("رقم البداية خاطئ: كل حساب بعده خاطئ","Wrong start figure: every result after it is wrong"),gOk:a("المجمّع يطابق الفعلي","The totalizer matches the actual fuel"),
 wire:a("سلك الإشارة","Signal wire"),
 /* pilot */
 knob:a("صمام القطع: مدفوع = مفتوح","Shutoff: pushed in = open"),knobC:a("صمام القطع: مسحوب = مغلق","Shutoff: pulled out = closed"),run:a("المحرك يعمل","Engine running"),
 stop:a("المحرك يتوقف","Engine stops"),mark:a("علامة التعبئة المخفضة","Reduced-fill mark"),preset:a("ضبط المجمّع","Totalizer preset"),eng2:a("المحرك","Engine"),
 cap28:a("السعة","Capacity"),now:a("القابل للاستعمال الآن","Usable now"),
 /* checks */
 C:[a("الكمية بالعين والمسطرة","Quantity by eye and dipstick"),a("الغطاء ومانعه محكمان","Cap and seal secure"),a("عيّنة من كل نقطة تصريف","Samples from every drain"),
    a("فتحة التهوية مفتوحة","Vent opening clear"),a("اضبط المجمّع على الكمية الموجودة","Set the totalizer to the actual fuel")],
 tCap:a("الغطاء مرتخٍ","Cap loose"),capW:a("الغطاء المرتخي يُدخل ماء المطر","A loose cap lets rain in"),dip:a("مسطرة القياس","Dipstick"),
 rCap:a("الغطاء","Cap"),secure:a("محكم","Secure"),loose:a("مرتخٍ","Loose"),rVent:a("التهوية","Vent"),clr:a("مفتوحة","Clear"),blk:a("مسدودة","Blocked"),
 airIn:a("الهواء يدخل مكان الوقود","Air replaces the fuel"),full:a("تعبئة كاملة","Full tanks"),rStep:a("الخطوة","Step"),rChk:a("الفحص","Check")};
var SELN=["LEFT","BOTH","RIGHT"];

/* who feeds: selector, levels, shutoff, vent → {fL,fR,why} */
function fsFeed(st){ var uL=st.lvlL>0, uR=st.lvlR>0, s=st.sel|0, fL=(s<=1)&&uL, fR=(s>=1)&&uR, why="ok";
  if(st.sh) why="shut"; else if(!fL&&!fR) why=(!uL&&!uR)?"exh":"starv"; else if(st.vb) why="vent";
  return {fL:fL, fR:fR, why:why, ok:why==="ok"||why==="vent"}; }
function fsMsg(why){ return why==="shut"?FS.shutM:why==="starv"?FS.starv:why==="exh"?FS.exh:why==="vent"?FS.ventM:FS.ok; }

/* ---- small component icons (shared with the injection lab) ---- */
function bolt(g,x,y,s,col){ g.save(); g.fillStyle=col; g.beginPath(); g.moveTo(x+s*0.15,y-s*0.6); g.lineTo(x-s*0.3,y+s*0.08); g.lineTo(x,y+s*0.08); g.lineTo(x-s*0.15,y+s*0.6);
  g.lineTo(x+s*0.3,y-s*0.08); g.lineTo(x,y-s*0.08); g.closePath(); g.fill(); g.restore(); }
function fTank(g,x,y,w,h,f,t,C,lab,hi,M,col){ g.save(); K.rr(g,x,y,w,h,4); g.fillStyle=K.surf(C,0.05); g.fill(); g.clip();
  if(f>0.002){ var ly=y+h*(1-cl(f,0,1)), amp=Math.min(1.6,h*0.05), i; g.fillStyle=K.alpha(col||FB,0.5); g.beginPath(); g.moveTo(x,y+h); g.lineTo(x,ly);
    for(i=0;i<=10;i++) g.lineTo(x+w*i/10,ly+Math.sin(t*2.2+i*0.9)*amp); g.lineTo(x+w,y+h); g.closePath(); g.fill(); }
  g.restore(); g.save(); K.rr(g,x,y,w,h,4); g.strokeStyle=hi?C.accent:K.mix(C.panel,C.ink,0.4); g.lineWidth=hi?2:1.1; g.stroke(); g.restore();
  if(lab) K.tx(g,lab,x+w/2,y+h/2,{s:M.sm,c:C.ink,w:600,mw:w-6}); }
function fPump(g,x,y,r,on,t,C,hi,elec){ var k, an, a0=on?t*9:0.4; g.save(); g.fillStyle=K.mix(C.panel,FB,0.12); g.beginPath(); g.arc(x,y,r,0,PI2); g.fill();
  g.strokeStyle=hi?C.accent:K.mix(C.panel,C.ink,0.45); g.lineWidth=hi?2:1.3; g.stroke(); g.strokeStyle=on?K.mix(FB,C.ink,0.15):K.mix(C.panel,C.ink,0.35); g.lineWidth=1.6; g.lineCap="round";
  for(k=0;k<4;k++){ an=a0+k*PI/2; g.beginPath(); g.moveTo(x+Math.cos(an)*r*0.15,y+Math.sin(an)*r*0.15);
    g.quadraticCurveTo(x+Math.cos(an+0.6)*r*0.5,y+Math.sin(an+0.6)*r*0.5,x+Math.cos(an+0.3)*r*0.8,y+Math.sin(an+0.3)*r*0.8); g.stroke(); }
  g.restore(); if(elec) bolt(g,x+r*0.85,y-r*0.85,r*0.62,on?C.accent:C.muted); }
function fValve(g,x,y,s,open,C,hi){ g.save(); g.fillStyle=K.mix(C.panel,FB,open?0.3:0.06); g.strokeStyle=hi?C.accent:K.mix(C.panel,C.ink,0.45); g.lineWidth=hi?2:1.2;
  g.beginPath(); g.moveTo(x-s,y-s*0.6); g.lineTo(x,y); g.lineTo(x-s,y+s*0.6); g.closePath(); g.moveTo(x+s,y-s*0.6); g.lineTo(x,y); g.lineTo(x+s,y+s*0.6); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle="#C8352B"; g.lineWidth=2; g.beginPath(); g.moveTo(x,y-s*0.15); g.lineTo(x,y-s*(open?0.85:1.25)); g.stroke(); g.restore(); dot(g,x,y-s*(open?0.85:1.25),s*0.3,"#C8352B");
  if(!open) line(g,[[x,y-s*0.7],[x,y+s*0.7]],C.power,2.6); }
function fStrainer(g,x,y,s,C,hi){ var w=s*1.3, k; g.save(); g.fillStyle=K.surf(C,0.16); K.rr(g,x-w*0.62,y-s*0.8,w*1.24,s*0.42,2); g.fill();
  g.beginPath(); g.moveTo(x-w*0.5,y-s*0.38); g.lineTo(x+w*0.5,y-s*0.38); g.lineTo(x+w*0.3,y+s*0.75); g.lineTo(x-w*0.3,y+s*0.75); g.closePath(); g.fillStyle=K.mix(C.panel,FB,0.22); g.fill();
  g.strokeStyle=hi?C.accent:K.mix(C.panel,C.ink,0.45); g.lineWidth=hi?2:1.2; g.stroke(); g.strokeStyle=K.alpha(C.ink,0.35); g.lineWidth=0.8;
  for(k=-2;k<=2;k++){ g.beginPath(); g.moveTo(x+k*w*0.15,y-s*0.32); g.lineTo(x+k*w*0.09,y+s*0.6); g.stroke(); }
  g.strokeStyle=K.mix(C.panel,C.ink,0.55); g.lineWidth=1.8; g.beginPath(); g.moveTo(x,y+s*0.75); g.lineTo(x,y+s*1.02); g.stroke(); g.restore(); }
function fFcu(g,x,y,s,C,hi,thr){ box(g,x-s*1.15,y-s*0.72,s*2.3,s*1.44,C,FB,{on:hi}); var an=(1-cl(thr==null?0.5:thr,0,1))*PI*0.42;
  g.save(); g.strokeStyle=K.mix(C.panel,C.ink,0.6); g.lineWidth=2; g.beginPath(); g.moveTo(x-Math.sin(an)*s*0.5,y-Math.cos(an)*s*0.5); g.lineTo(x+Math.sin(an)*s*0.5,y+Math.cos(an)*s*0.5); g.stroke(); g.restore();
  dot(g,x,y,1.8,K.mix(C.panel,C.ink,0.6)); }
function fDist(g,x,y,s,C,hi){ g.save(); g.fillStyle=K.mix(C.panel,FB,0.2); g.beginPath(); g.arc(x,y,s*0.62,0,PI2); g.fill(); g.strokeStyle=hi?C.accent:K.mix(C.panel,C.ink,0.45); g.lineWidth=hi?2:1.2; g.stroke();
  g.fillStyle=K.mix(C.panel,C.ink,0.5); g.beginPath(); g.arc(x,y,s*0.2,0,PI2); g.fill(); g.restore(); }

/* the selector knob: sel 0 LEFT, 1 BOTH, 2 RIGHT; big = with position words */
function selKnob(g,cx,cy,r,sel,C,M,big,hi){ var an=[-150,-90,-30][sel|0]*DEG, k; g.save(); g.fillStyle=K.surf(C,0.1); g.beginPath(); g.arc(cx,cy,r,0,PI2); g.fill();
  g.strokeStyle=hi?C.accent:K.mix(C.panel,C.ink,0.45); g.lineWidth=hi?2:1.3; g.stroke(); g.restore();
  if(big){ for(k=0;k<3;k++){ var a2=[-150,-90,-30][k]*DEG; line(g,[[cx+Math.cos(a2)*r*1.02,cy+Math.sin(a2)*r*1.02],[cx+Math.cos(a2)*r*1.14,cy+Math.sin(a2)*r*1.14]],K.mix(C.panel,C.ink,0.5),1.4);
      K.tx(g,SELN[k],cx+Math.cos(a2)*(r*1.14+14),cy+Math.sin(a2)*(r*1.14+8),{s:Math.max(8.5,M.sm-0.5),c:k===(sel|0)?C.accent:C.muted,w:k===(sel|0)?700:500,m:true}); } }
  /* the handle: a pointer bar */
  g.save(); g.translate(cx,cy); g.rotate(an); g.fillStyle=K.mix(C.panel,C.ink,0.7); K.rr(g,-r*0.2,-r*0.24,r*1.1,r*0.48,r*0.2); g.fill();
  g.fillStyle=C.accent; g.beginPath(); g.moveTo(r*0.98,0); g.lineTo(r*0.72,-r*0.14); g.lineTo(r*0.72,r*0.14); g.closePath(); g.fill(); g.restore(); }

/* sampler cup: liquid col, level f (0..1 of height), water fraction wf, sediment sf, settle time ts */
function fCup(g,x,y,w,h,C,M,col,f,wf,sf,ts,t){ var top=y, bot=y+h, wt=w, wb=w*0.78, i;
  function xl(yy){ var u=(yy-top)/h; return x-(wt+(wb-wt)*u)/2; }
  function xr(yy){ var u=(yy-top)/h; return x+(wt+(wb-wt)*u)/2; }
  g.save(); g.beginPath(); g.moveTo(xl(top),top); g.lineTo(xr(top),top); g.lineTo(xr(bot),bot); g.lineTo(xl(bot),bot); g.closePath(); g.fillStyle=K.alpha(C.ink,0.04); g.fill(); g.clip();
  var ly=bot-h*f*0.86, k;
  if(f>0.01){ g.fillStyle=K.alpha(col,0.62); g.fillRect(x-w,ly,w*2,bot-ly);
    g.strokeStyle=K.alpha(K.mix(col,C.ink,0.3),0.9); g.lineWidth=1.2; g.beginPath(); for(i=0;i<=12;i++){ var xx=xl(ly)+(xr(ly)-xl(ly))*i/12; g[i?"lineTo":"moveTo"](xx,ly+Math.sin(t*3+i)*0.8); } g.stroke(); }
  /* water: drops sink and pool at the bottom with a sharp line */
  var landed=0, n=0;
  if(wf>0.005&&f>0.3){ n=Math.round(4+wf*16); for(k=0;k<n;k++){ var hx=((k*0.618)%1), hy=((k*0.381+0.2)%1), dl=0.25+((k*0.727)%1)*0.7, u=sm(dl,dl+1.1,ts),
      y0=ly+(bot-ly)*(0.1+hy*0.55), yy=y0+(bot-4-y0)*u, xx=xl(yy)+6+(xr(yy)-xl(yy)-12)*hx, r=1.6+wf*2.4*(0.6+hx*0.5);
      if(u>=1){ landed++; continue; } g.fillStyle=K.alpha(FW,0.95); g.beginPath(); g.arc(xx,yy,r,0,PI2); g.fill(); g.strokeStyle=K.alpha(C.ink,0.35); g.lineWidth=0.7; g.stroke(); }
    var wl=h*0.3*wf*(n?landed/n:0); if(wl>0.6){ g.fillStyle=K.alpha(FW,0.95); g.fillRect(x-w,bot-wl,w*2,wl); line(g,[[xl(bot-wl),bot-wl],[xr(bot-wl),bot-wl]],K.alpha(C.ink,0.55),1.2); } }
  /* sediment: specks fall faster */
  if(sf>0.01&&f>0.3){ var m=Math.round(3+sf*14); for(k=0;k<m;k++){ var hx2=((k*0.437+0.1)%1), dl2=0.15+((k*0.53)%1)*0.4, u2=sm(dl2,dl2+0.7,ts), y02=ly+(bot-ly)*0.15, yy2=y02+(bot-2.5-y02)*u2;
      dot(g,xl(yy2)+5+(xr(yy2)-xl(yy2)-10)*hx2,yy2,1.3+((k*0.29)%1),FSED,0.9); } }
  /* a glint that drifts slowly */
  var gy=top+h*(0.25+0.2*Math.sin(t*0.9)); g.fillStyle=K.alpha("#FFFFFF",0.18); g.fillRect(xl(gy)+3,gy,3,h*0.28);
  g.restore();
  g.save(); g.strokeStyle=K.mix(C.panel,C.ink,0.5); g.lineWidth=1.6; g.beginPath(); g.moveTo(xl(top),top); g.lineTo(xl(bot),bot); g.lineTo(xr(bot),bot); g.lineTo(xr(top),top); g.stroke();
  /* the centre probe that opens the drain */
  g.strokeStyle=K.mix(C.panel,C.ink,0.6); g.lineWidth=2.4; g.beginPath(); g.moveTo(x,bot); g.lineTo(x,bot-h*0.35); g.stroke(); g.restore();
  return {ly:ly, bot:bot, xl:xl, xr:xr}; }

LAB.fuel_system=function(P){
  P=P||{}; var view=["layout","sample","gauge","pilot","checks"].indexOf(P.view)>=0?P.view:"layout";
  var UPT=K.num("fuel.usable_per_tank"), RUP=K.num("fuel.reduced_usable_per_tank"), PT=K.num("fuel.per_tank"), UNU=K.num("fuel.unusable"), USA=K.num("fuel.usable"),
      PF=K.num("fuel.totalizer_preset_full"), PR=K.num("fuel.totalizer_preset_reduced"), U=K.unit("fuel.usable")||K.unit("fuel.usable_per_tank")||"";
  var markF=(UPT&&RUP)?RUP/UPT:null;                       /* where the reduced-fill mark sits, as a fraction of the usable per tank */
  function gal(v){ return nf(v,1)+(U?" "+U:""); }
  function selF(v){ return SELN[v|0]; }
  var ctl=[], tog=[], pre=[], act=null, onSet=null;
  var PN=[FS.tL,FS.tR,FS.res,FS.str];
  if(view==="layout"){ ctl=[{k:"sel",ar:FS.cSel,min:0,max:2,step:1,v:1,f:selF},{k:"lvlL",ar:FS.cL,min:0,max:100,step:5,v:70,f:function(v){ return nf(v)+" %"; }},
      {k:"lvlR",ar:FS.cR,min:0,max:100,step:5,v:45,f:function(v){ return nf(v)+" %"; }}];
    tog=[{k:"sh",ar:FS.tSh,v:false},{k:"vb",ar:FS.tVb,v:false},{k:"aux",ar:FS.tAux,v:false}]; }
  else if(view==="sample"){ ctl=[{k:"pt",ar:FS.cPt,min:0,max:3,step:1,v:1,f:function(v){ return PN[v|0]; }}];
    tog=[{k:"wat",ar:FS.tW,v:true},{k:"jet",ar:FS.tJ,v:false}];
    act={ar:FS.take,fn:function(st){ st.n=(st.n|0)+1; st.ts=0; }};
    onSet=function(st,k){ st.n=1; st.ts=0; }; }
  else if(view==="gauge"){ ctl=[{k:"used",ar:FS.cUsed,min:0,max:90,step:5,v:30,f:function(v){ return nf(v)+" %"; }},{k:"tilt",ar:FS.cTilt,min:-8,max:8,step:1,v:0,f:function(v){ return nf(v)+"°"; }}];
    tog=[{k:"red",ar:FS.tRed,v:false},{k:"err",ar:FS.tErr,v:false}]; }
  else if(view==="pilot"){ ctl=[{k:"sel",ar:FS.cSel,min:0,max:2,step:1,v:1,f:selF},{k:"lvlL",ar:FS.cL,min:0,max:100,step:5,v:100,f:function(v){ return nf(v)+" %"; }},
      {k:"lvlR",ar:FS.cR,min:0,max:100,step:5,v:100,f:function(v){ return nf(v)+" %"; }}];
    tog=[{k:"red",ar:FS.tRed,v:false},{k:"sh",ar:FS.tSh,v:false}];
    onSet=function(st,k){ if(k==="red"){ var m=markF?Math.round(markF*100/5)*5:65; if(st.red){ st.lvlL=m; st.lvlR=m; } else { st.lvlL=100; st.lvlR=100; } } }; }
  else { tog=[{k:"cap",ar:FS.tCap,v:false},{k:"vb",ar:FS.tVb,v:false},{k:"red",ar:FS.tRed,v:false}];
    act={ar:G.next,fn:function(st){ st.pi=st.i|0; st.i=((st.i|0)+1)%FS.C.length; st.wk=0; }}; }

  /* ---------------- layout: the path, cabin side then engine side ---------------- */
  function dLayout(g,W,H,st,C,M){ var fd=fsFeed(st), t=st.t, hd=head(g,W,C,M,FS.capL,fsMsg(fd.why),{line:fd.why==="ok"?C.hyd:fd.why==="vent"?C.accent:C.power});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, hA=H-M.pad-y0, cx=(x0+x1)/2, s=Math.max(8,Math.min(15,hA*0.07,wd*0.03)), lw=M.ph?3:4;
    var wh=Math.max(20,Math.min(54,hA*0.2)), fwd=Math.max(14,wd*0.06), wy=y0, selY=y0+wh+Math.max(12,hA*0.1), sr=Math.max(7,s*0.75),
        r1=y0+hA*0.48, fwY=y0+hA*0.67, r2=y0+hA*0.82, xs=[0.88,0.63,0.38,0.13], i, X1=[], X2=[];
    for(i=0;i<4;i++){ X1.push(x0+wd*xs[i]); X2.push(x0+wd*xs[3-i]); }
    var flowing=fd.ok, v=fd.why==="vent"?7:26, tt=flowing?t:null;
    /* wing and fuselage */
    g.save(); g.fillStyle=K.surf(C,0.05); K.rr(g,x0,wy,wd,wh,wh*0.35); g.fill(); g.strokeStyle=C.line; g.lineWidth=1; g.stroke(); g.restore();
    g.save(); g.fillStyle=K.surf(C,0.1); K.rr(g,cx-fwd/2,wy-3,fwd,wh+6,5); g.fill(); g.restore();
    var tw=wd*0.3, th=wh-8, ty=wy+4, tLx=cx-fwd/2-8-tw, tRx=cx+fwd/2+8;
    /* vent under the left wing */
    var vx=tLx+tw*0.18, vy=wy+wh, vyb=vy+Math.max(8,hA*0.06);
    line(g,[[vx,ty+3],[vx,vyb],[vx-6,vyb+3]],K.mix(C.panel,C.ink,0.5),2);
    if(st.vb){ redX(g,vx-12,vyb-4,12,12,C); K.ping(g,vx-6,vyb+2,9,t,C.power); }
    else { for(i=0;i<2;i++){ var u=md(t*0.8+i*0.5,1); dot(g,vx-6-u*2,vyb+3-u*(vyb-ty-6),1.3,K.mix(C.panel,C.ink,0.5),1-u); } }
    K.tx(g,FS.vent,vx+5,vyb+2,{s:M.sm,c:st.vb?C.power:C.muted,a:"left",mw:tw*0.5});
    /* pipes: tanks → selector */
    var pL=[[tLx+tw-10,ty+th],[tLx+tw-10,selY],[cx-sr,selY]], pR=[[tRx+10,ty+th],[tRx+10,selY],[cx+sr,selY]];
    K.pipe(g,pL,C,FB,lw,(fd.fL&&flowing)?t:null,{v:v,empty:!(st.lvlL>0)});
    K.pipe(g,pR,C,FB,lw,(fd.fR&&flowing)?t:null,{v:v,empty:!(st.lvlR>0)});
    /* selector → reservoir → aux → shutoff → strainer | firewall | engine pump → fuel/air unit → distribution → nozzles */
    /* the strainer is on the firewall (engine side): the line crosses the firewall on the left and meets it there */
    var xL=x0+Math.max(s*0.9,wd*0.045), sY=fwY+s*0.55;
    var mid=(selY+r1)/2, p1=[[cx,selY+sr],[cx,mid],[X1[0],mid],[X1[0],r1]], p2=[[X1[0],r1],[X1[2],r1]], p3=[[X1[2],r1],[xL,r1],[xL,fwY]],
        p4=[[xL,fwY],[xL,r2],[X2[0],r2]], p5=[[X2[0],r2],[X2[2],r2]], p6=[[X2[2],r2],[X2[3]-s*1.6,r2]];
    var dry=!flowing&&fd.why!=="shut";
    K.pipe(g,p1,C,FB,lw,tt,{v:v,empty:dry}); K.pipe(g,p2,C,FB,lw,tt,{v:v,empty:dry}); K.pipe(g,p3,C,FB,lw,tt,{v:v,empty:!flowing});
    K.pipe(g,p4,C,FB,lw,tt,{v:v,empty:!flowing}); K.pipe(g,p5,C,FB,lw,tt,{v:v,empty:!flowing}); K.pipe(g,p6,C,FB,lw,tt,{v:v,empty:!flowing});
    /* firewall line */
    g.save(); g.strokeStyle=K.mix(C.panel,C.power,0.55); g.lineWidth=1.4; g.setLineDash([6,4]); g.beginPath(); g.moveTo(x0,fwY); g.lineTo(x1,fwY); g.stroke(); g.restore();
    var fwx=(X1[1]+X1[2])/2, fww=K.tw(g,FS.fw,M.sm)+10; g.fillStyle=C.panel; g.fillRect(fwx-fww/2,fwY-7,fww,14);
    K.tx(g,FS.fw,fwx,fwY,{s:M.sm,c:K.mix(C.muted,C.power,0.4),mw:wd*0.2});
    if(!M.ph){ K.tx(g,FS.cabin,x1,fwY-9,{s:8.5,c:C.muted,a:"right"}); K.tx(g,FS.eng,x1,fwY+10,{s:8.5,c:C.muted,a:"right"}); }
    /* tanks on top of the pipes */
    var hiL=fd.why==="starv"&&(st.sel|0)===0, hiR=fd.why==="starv"&&(st.sel|0)===2;
    fTank(g,tLx,ty,tw,th,st.lvlL/100,t,C,FS.tL,hiL||(fd.fL&&flowing),M); fTank(g,tRx,ty,tw,th,st.lvlR/100,t,C,FS.tR,hiR||(fd.fR&&flowing),M);
    if(hiL) K.ping(g,tLx+tw/2,ty+th/2,tw*0.25,t,C.power); if(hiR) K.ping(g,tRx+tw/2,ty+th/2,tw*0.25,t,C.power);
    if(fd.why==="exh"){ K.ping(g,tLx+tw/2,ty+th/2,tw*0.2,t,C.power); K.ping(g,tRx+tw/2,ty+th/2,tw*0.2,t,C.power); }
    selKnob(g,cx,selY,sr,st.sel,C,M,false,true);
    K.tx(g,FS.sel+" · "+SELN[st.sel|0],cx+sr+6,selY,{s:M.sm,c:C.ink,a:"left",w:600,mw:tRx+tw-cx-sr-10});
    /* components */
    var lab1=r1+s+8, lab2=r2+s+8, mw=wd*0.23;
    fTank(g,X1[0]-s*1.1,r1-s*0.7,s*2.2,s*1.4,dry?0.15:0.92,t,C,null,false,M);
    fPump(g,X1[1],r1,s*0.8,st.aux,t,C,st.aux,true);
    fValve(g,X1[2],r1,s*0.85,!st.sh,C,st.sh); if(st.sh) K.ping(g,X1[2],r1,s*1.4,t,C.power);
    fStrainer(g,xL,sY,s*0.75,C,false);
    fPump(g,X2[0],r2,s*0.8,flowing,t,C,false,false);
    fFcu(g,X2[1],r2,s*0.9,C,false,0.5);
    fDist(g,X2[2],r2,s,C,false);
    /* four nozzles, one per cylinder, with a puff when fuel arrives */
    var nc=K.num("engine.cylinders")||4, nx=X2[3], ns=s*0.55;
    for(i=0;i<nc;i++){ var qx=nx-s*0.9+(i%2)*s*1.8, qy=r2-s*0.55+Math.floor(i/2)*s*1.1;
      line(g,[[X2[2]+s*0.6,r2],[qx-ns,qy]],K.mix(C.panel,FB,flowing?0.6:0.25),1.2);
      g.save(); g.fillStyle=K.surf(C,0.14); K.rr(g,qx-ns,qy-ns*0.7,ns*2,ns*1.4,2); g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.4); g.lineWidth=1; g.stroke(); g.restore();
      if(flowing){ var pu=md(t*(fd.why==="vent"?0.8:2)+i*0.25,1); dot(g,qx+ns*0.4+pu*ns*1.2,qy,ns*0.35*(1-pu)+0.6,FB,0.8*(1-pu)); } }
    K.tx(g,FS.res,X1[0],lab1,{s:M.sm,c:C.muted,mw:mw}); K.tx(g,FS.aux,X1[1],lab1,{s:M.sm,c:st.aux?C.accent:C.muted,mw:mw});
    K.tx(g,FS.shut,X1[2],lab1,{s:M.sm,c:st.sh?C.power:C.muted,mw:mw}); K.tx(g,FS.str,xL+s*0.9,sY+s*0.1,{s:M.sm,c:C.muted,a:"left",mw:mw});
    K.tx(g,FS.edp,X2[0],lab2,{s:M.sm,c:C.muted,mw:mw}); K.tx(g,FS.fcu,X2[1],lab2,{s:M.sm,c:C.muted,mw:mw});
    K.tx(g,FS.dist,X2[2],lab2,{s:M.sm,c:C.muted,mw:mw}); K.tx(g,FS.noz,X2[3],lab2,{s:M.sm,c:C.muted,mw:mw}); }

  /* ---------------- sample: the cup, and where the drain is ---------------- */
  function dSample(g,W,H,st,C,M){ var t=st.t, wf=st.wf, sf=st.sf, msg=st.jet?FS.nogo:wf>0.03||sf>0.04?FS.rep:FS.clean;
    var hd=head(g,W,C,M,FS.capS,msg,{line:st.jet?C.power:msg===FS.clean?C.hyd:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0;
    var ch=hA*0.86, cw=Math.min(ch*0.62,wd*0.22), cx=x0+wd*(M.ph?0.18:0.27), cy=y0+hA*0.04;
    var f=sm(0,0.7,st.ts), col=st.jet?FJ:FB, cup=fCup(g,cx,cy,cw,ch,C,M,col,f,wf,sf,st.ts,t);
    /* labels to the right of the cup */
    var lx=cx+cw/2+12, items=[[FS.col+" · "+(st.jet?FS.clear:FS.blue+" · 100LL"),cup.xr(cup.ly+8)-4,cup.ly+(cup.bot-cup.ly)*0.3,st.jet?C.power:C.ink]];
    var settled=sm(1.2,2,st.ts);
    if(wf>0.005&&settled>0.5) items.push([wf>0.25?FS.wL:FS.wD,cup.xr(cup.bot-3)-4,cup.bot-3,C.accent]);
    if(sf>0.01&&st.ts>0.9) items.push([FS.sed,cup.xr(cup.bot-2)-10,cup.bot-1,K.mix(C.ink,FSED,0.5)]);
    labCol(g,items,lx,cy+ch*0.2,cup.bot+2,C,M,{mw:Math.min(wd*0.3,M.ph?wd*0.36:200)});
    K.tx(g,FS.cup,cx,cy+ch+Math.min(10,hA*0.07),{s:M.sm,c:C.muted,mw:cw*1.6});
    /* the aircraft from above with the drain points (desktop and the light/English columns) */
    var bx=x0+wd*(M.ph?0.68:0.62), bw=x1-bx, T=K.acFit("plan",{x:bx,y:y0,w:bw,h:hA*0.78},{}), ids=["fuel_sampler_drain","fuel_sampler_drain","fuel_reservoir_tank","fuel_strainer"], sd=["L","R",null,null];
    var hi={}; hi[ids[st.pt|0]]=C.accent; var hs={}; if(sd[st.pt|0]) hs[ids[st.pt|0]]=sd[st.pt|0];
    K.ac(g,T,C,{hi:hi,hs:hs,int:true,keep:["fuel_tank"],al:0.9});
    for(var k=0;k<4;k++){ var q=K.pc(T,ids[k],sd[k]||undefined); if(!q) continue; var on=k===(st.pt|0);
      dot(g,q[0],q[1],on?4:2.6,on?C.accent:K.mix(C.panel,FB,0.7)); if(on) K.ping(g,q[0],q[1],9,t,C.accent); }
    K.tx(g,PN[st.pt|0],bx+bw/2,y0+hA*0.85,{s:M.sm,c:C.accent,w:600,mw:bw}); K.tx(g,FS.pts,bx+bw/2,y0+hA*0.96,{s:8.5,c:C.muted,mw:bw}); }

  /* ---------------- gauge: float sender in a tank, display, totalizer ---------------- */
  function gModel(st){ var start=st.red?(RUP!=null?RUP*2:null):USA, used=st.used/100;
    var pz=(st.red!==!!st.err)?PR:PF, act=start!=null?start*(1-used):null, tz=(pz!=null&&start!=null)?pz-start*used:null;
    var f=1-used, k=0.0075*st.tilt, mL=cl(f*(st.red&&markF?markF:1)+k*4,0,1), mR=cl(f*(st.red&&markF?markF:1)-k*4,0,1);
    return {start:start,act:act,tz:tz,pz:pz,f:f*(st.red&&markF?markF:1),mL:mL,mR:mR}; }
  function dGauge(g,W,H,st,C,M){ var t=st.t, md2=gModel(st), bad=st.err, sl=Math.abs(st.tilt)>=3;
    var hd=head(g,W,C,M,FS.capG,bad?FS.errM:sl?FS.slope:FS.gOk,{line:bad?C.power:sl?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0;
    /* tank section, tilted with the ground; fuel surface stays level */
    var tw=wd*(M.ph?0.5:0.46), th=Math.min(hA*0.42,tw*0.32), tcx=x0+tw/2+4, tcy=y0+hA*0.36, an=st.tilt*DEG*2.2;
    g.save(); g.translate(tcx,tcy); g.rotate(an); K.rr(g,-tw/2,-th/2,tw,th,6); g.fillStyle=K.surf(C,0.05); g.fill(); g.save(); g.clip(); g.rotate(-an);
    var lvl=th/2-th*md2.f, amp=1.2+0.6*Math.sin(t*0.7); g.fillStyle=K.alpha(FB,0.5); g.beginPath(); g.moveTo(-tw,th);
    for(var i=0;i<=16;i++){ var xx=-tw*0.6+tw*1.2*i/16; g.lineTo(xx,lvl+Math.sin(t*2.4+i*0.8)*amp); } g.lineTo(tw,th); g.closePath(); g.fill(); g.restore();
    g.strokeStyle=K.mix(C.panel,C.ink,0.45); g.lineWidth=1.4; K.rr(g,-tw/2,-th/2,tw,th,6); g.stroke();
    /* sender at the inboard end: pivot, arm to the float on the surface */
    var px=-tw*0.38, py=-th*0.36, fxL=tw*0.12, fyW=tcy+lvl;            /* float sits on the level surface (world y) */
    var pW=[tcx+Math.cos(an)*px-Math.sin(an)*py, tcy+Math.sin(an)*px+Math.cos(an)*py], L=tw*0.5, dy=cl(fyW-pW[1],-L*0.95,L*0.95), ax=Math.sqrt(L*L-dy*dy);
    g.restore();
    var fl=[pW[0]+ax,pW[1]+dy+Math.sin(t*2.4)*1.1];
    g.save(); g.strokeStyle=K.mix(C.panel,C.ink,0.6); g.lineWidth=1.6; g.beginPath(); g.moveTo(pW[0],pW[1]); g.lineTo(fl[0],fl[1]); g.stroke();
    g.fillStyle=C.accent; g.beginPath(); g.ellipse(fl[0],fl[1]-2,Math.max(5,tw*0.04),Math.max(3,tw*0.022),0,0,PI2); g.fill(); g.restore();
    /* variable resistor arc with the wiper */
    var rr=Math.max(8,th*0.22), wa=Math.atan2(dy,ax); g.save(); g.strokeStyle=K.mix(C.panel,C.fuel||C.accent,0.7); g.lineWidth=3; g.beginPath(); g.arc(pW[0],pW[1],rr,-0.9,0.9); g.stroke();
    g.strokeStyle=C.ink; g.lineWidth=1.4; g.beginPath(); g.moveTo(pW[0],pW[1]); g.lineTo(pW[0]+Math.cos(wa)*rr*1.15,pW[1]+Math.sin(wa)*rr*1.15); g.stroke(); g.restore(); dot(g,pW[0],pW[1],2.4,C.ink);
    /* labels for the tank (left column, under the tank) */
    var ly=tcy+th/2+tw*Math.abs(Math.sin(an))*0.5+12;
    K.tx(g,FS.sender,x0+2,ly,{s:M.sm,c:C.muted,a:"left",mw:tw*0.5}); K.tx(g,FS.float,x0+tw-2,ly,{s:M.sm,c:C.accent,a:"right",mw:tw*0.45});
    if(!M.ph) K.tx(g,FS.wiper,x0+2,ly+M.sm+5,{s:M.sm,c:C.muted,a:"left",mw:tw*0.5});
    /* the wire to the display */
    var dX=x0+tw+wd*0.08, dW=x1-dX, dY=y0+hA*0.02, dH=hA*(M.ph?0.5:0.46);
    var wp=[[pW[0],pW[1]],[pW[0],y0+2],[dX-6,y0+2],[dX-6,dY+dH*0.3],[dX,dY+dH*0.3]];
    K.flow(g,wp,t,K.mix(C.panel,C.accent,0.6),1.4,{dash:3,gap:5,v:20});
    /* display: two tank bars, zero means unusable remains */
    panel(g,dX,dY,dW,dH,C,0.06); K.tx(g,FS.disp+" · "+FS.meas,dX+dW-8,dY+M.sm,{s:M.sm,c:C.muted,a:"right",mw:dW-16});
    var bw2=dW-24, by=[dY+dH*0.42,dY+dH*0.72], bh=Math.max(7,dH*0.11), vals=[st.gL,st.gR], labs=["L","R"];
    for(i=0;i<2;i++){ bar(g,dX+12,by[i],bw2,bh,vals[i],K.mix(C.panel,FB,0.85),C);
      for(var j=1;j<4;j++) line(g,[[dX+12+bw2*j/4,by[i]+bh],[dX+12+bw2*j/4,by[i]+bh+3]],C.muted,1);
      K.tx(g,labs[i],dX+12+bw2+6,by[i]+bh/2,{s:8.5,c:C.muted,m:true}); K.tx(g,"0",dX+12,by[i]+bh+9,{s:8.5,c:C.muted,m:true}); }
    /* totalizer and actual: three small columns */
    var zY=dY+dH+10, zH=H-M.pad-zY, cw=Math.min(dW/3-10,46), mx=Math.max(md2.start||1,md2.pz||1,1), cols=[[FS.meas,(st.gL+st.gR)*(UPT||1)],
      [FS.comp,md2.tz==null?0:md2.tz],[FS.act,md2.act==null?0:md2.act]];
    if(zH>30){ var bH=zH-M.sm-14, basey=zY+bH;
      for(i=0;i<3;i++){ var ccx=dX+dW*(0.83-i*0.33), val=cl(cols[i][1]/mx,0,1), colr=i===0?K.mix(C.panel,FB,0.8):i===1?(bad?C.power:C.accent):K.mix(C.panel,C.hyd,0.8);
        if(i===2){ bar(g,ccx-cw/2,zY,cw,bH,0,colr,C,{v:true}); g.save(); g.setLineDash([3,3]); g.strokeStyle=C.hyd; g.lineWidth=1.4; g.strokeRect(ccx-cw/2,basey-bH*val,cw,bH*val); g.restore(); }
        else bar(g,ccx-cw/2,zY,cw,bH,val,colr,C,{v:true});
        K.tx(g,cols[i][0],ccx,basey+M.sm/2+6,{s:M.ph?8.5:M.sm,c:i===1&&bad?C.power:C.muted,mw:dW/3-6}); } }
    /* zero note */
    var zn=K.ft("fuel.unusable"); K.tx(g,FS.zero+(zn?" · "+zn:""),x0+tw/2+4,Math.min(H-M.pad-4,ly+(M.ph?M.sm+6:2*M.sm+12)),{s:M.sm,c:C.muted,mw:tw}); }

  /* ---------------- pilot: two tank columns, selector, shutoff, totalizer ---------------- */
  function dPilot(g,W,H,st,C,M){ var fd=fsFeed(st), t=st.t, hd=head(g,W,C,M,FS.capP,fd.ok?FS.run+" · "+FS.feed+": "+SELN[st.sel|0]:fsMsg(fd.why),{line:fd.ok?C.hyd:C.power});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, cx=(x0+x1)/2;
    var cw=Math.max(26,Math.min(60,wd*0.11)), ch=hA*0.72, cy=y0+M.sm+8, xl=x0+wd*0.08, xr=x1-wd*0.08-cw, uf=(PT&&UPT)?(PT-UPT)/PT:0.06;
    function col(x,lv,lab,feeding,side){ var bot=cy+ch, i; g.save(); K.rr(g,x,cy,cw,ch,5); g.fillStyle=K.surf(C,0.05); g.fill(); g.clip();
      var uh=ch*uf; g.fillStyle=K.alpha(C.muted,0.35); g.fillRect(x,bot-uh,cw,uh);
      for(i=-6;i<12;i++){ g.strokeStyle=K.alpha(C.ink,0.18); g.lineWidth=1; g.beginPath(); g.moveTo(x+i*6,bot); g.lineTo(x+i*6+uh,bot-uh); g.stroke(); }
      var fy=bot-uh-(ch-uh)*lv/100; if(lv>0){ g.fillStyle=K.alpha(FB,0.55); g.beginPath(); g.moveTo(x,bot-uh); g.lineTo(x,fy);
        for(i=0;i<=6;i++) g.lineTo(x+cw*i/6,fy+Math.sin(t*2+i)*1.2); g.lineTo(x+cw,bot-uh); g.closePath(); g.fill(); }
      g.restore(); g.save(); K.rr(g,x,cy,cw,ch,5); g.strokeStyle=feeding?C.accent:K.mix(C.panel,C.ink,0.4); g.lineWidth=feeding?2:1.2; g.stroke(); g.restore();
      if(markF!=null){ var my=bot-uh-(ch-uh)*markF; line(g,[[x-4,my],[x+cw+4,my]],st.red?C.accent:K.mix(C.panel,C.ink,0.5),1.4,[4,3]); }
      K.tx(g,lab,x+cw/2,cy-M.sm/2-3,{s:M.sm,c:feeding?C.ink:C.muted,w:feeding?600:400,mw:cw*2.4});
      /* side labels: capacity at the top, mark, unusable */
      var ax=side<0?x+cw+6:x-6, al=side<0?"left":"right", mw2=Math.max(30,side<0?cx-kr*1.7-(x+cw)-8:x-(cx+kr*1.7)-8);
      var cap=K.ft("fuel.per_tank"); if(cap) K.tx(g,cap,ax,cy+5,{s:8.5,c:C.muted,a:al,mw:mw2});
      if(markF!=null){ var rf=K.ft("fuel.reduced_usable_per_tank"); if(rf) K.tx(g,rf,ax,bot-uh-(ch-uh)*markF,{s:8.5,c:st.red?C.accent:C.muted,a:al,mw:mw2}); }
      if(!M.ph) K.tx(g,FS.unus,ax,bot-uh/2,{s:8.5,c:C.muted,a:al,mw:mw2});
      return [x+cw/2,bot]; }
    var kr=Math.max(14,Math.min(hA*0.17,wd*0.08)), ky=y0+hA*0.42, lw=M.ph?3:4;
    var bL=col(xl,st.lvlL,FS.tL,fd.fL&&fd.ok,-1), bR=col(xr,st.lvlR,FS.tR,fd.fR&&fd.ok,1);
    /* knob in the middle, pipes from each column */
    K.pipe(g,[bL,[bL[0],ky+kr+10],[cx-kr*0.6,ky+kr+10]],C,FB,lw,(fd.fL&&fd.ok)?t:null,{empty:!(st.lvlL>0)});
    K.pipe(g,[bR,[bR[0],ky+kr+10],[cx+kr*0.6,ky+kr+10]],C,FB,lw,(fd.fR&&fd.ok)?t:null,{empty:!(st.lvlR>0)});
    var ey=H-M.pad-6; K.pipe(g,[[cx,ky+kr+10],[cx,ey]],C,FB,lw,fd.ok?t:null,{empty:!fd.ok});
    selKnob(g,cx,ky,kr,st.sel,C,M,true,true);
    /* shutoff knob and totalizer under/near the knob */
    var sy=ky+kr+Math.max(22,hA*0.16), open=!st.sh; g.save(); g.fillStyle="#C8352B"; K.rr(g,cx-7,sy-(open?4:10),14,8,3); g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.5); g.lineWidth=1.2;
    g.beginPath(); g.moveTo(cx,sy+4); g.lineTo(cx,sy-(open?4:10)); g.stroke(); g.restore(); if(st.sh) K.ping(g,cx,sy-6,12,t,C.power);
    K.tx(g,FS.shut+" · "+(open?G.open:G.shut),cx+12,sy,{s:M.sm,c:open?C.muted:C.power,a:"left",mw:xr-cx-20});
    var pz=st.red?PR:PF, pzt=pz!=null?gal(pz):null, ty=Math.min(ey-M.sm-10,sy+M.sm+16);
    if(pzt) K.plate(g,FS.preset+" · "+pzt,cx,ty,C,{s:M.sm,line:st.red?C.accent:C.line,box:[xl+cw+4,xr-4]});
    /* engine at the bottom: a spinner that turns while fuel reaches it */
    var ex=cx, er=Math.max(6,Math.min(11,hA*0.05)); g.save(); g.translate(ex,ey); g.rotate(fd.ok?t*14:0.3); g.fillStyle=K.mix(C.panel,C.ink,0.6);
    g.fillRect(-er*2.2,-1.5,er*4.4,3); g.restore(); dot(g,ex,ey,er*0.5,K.mix(C.panel,C.ink,0.7));
    K.tx(g,fd.ok?FS.run:FS.stop,ex-er*2.6,ey,{s:M.sm,c:fd.ok?C.muted:C.power,a:"right",mw:ex-xl-cw}); }

  /* ---------------- checks: the walk with a picture of each check ---------------- */
  var CK=[{ids:["fuel_filler_cap"],s:"L"},{ids:["fuel_filler_cap"],s:"R"},{ids:["fuel_sampler_drain","fuel_reservoir_tank","fuel_strainer"],s:null},{ids:["fuel_vent_line"],s:"L"},{ids:["g1000_displays_gi275"],s:null}];
  function ckPt(T,i){ var c=CK[i], q=K.pc(T,c.ids[0],c.s||undefined); return q?[q[0],q[1]]:[T.X(200),T.Y(200)]; }
  function dChecks(g,W,H,st,C,M){ var t=st.t, i=st.i|0, warn=(i===1&&st.cap)||(i===3&&st.vb);
    var hd=head(g,W,C,M,FS.capC,(i+1)+" / "+FS.C.length+" · "+FS.C[i],{line:warn?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, hA=H-M.pad-y0;
    var pw=wd*(M.ph?0.5:0.52), T=K.acFit("plan",{x:x0,y:y0,w:pw,h:hA-10},{}), c=CK[i], hi={}, hs={}, k;
    for(k=0;k<c.ids.length;k++){ hi[c.ids[k]]=warn?C.power:C.accent; if(c.s) hs[c.ids[k]]=c.s; }
    if(st.cap){ hi.fuel_filler_cap=C.power; } if(st.vb){ hi.fuel_vent_line=C.power; hs.fuel_vent_line="L"; }
    K.ac(g,T,C,{hi:hi,hs:hs,int:true,keep:["fuel_tank"]});
    for(k=0;k<c.ids.length;k++){ var q=K.pc(T,c.ids[k],c.s||undefined); if(q) K.ping(g,q[0],q[1],10,t+k*0.3,warn?C.power:C.accent); }
    /* the walker moves from the last stop to this one */
    var a0=ckPt(T,st.pi|0), a1=ckPt(T,i), u=sm(0,1,st.wk), out=(i===4)?0:(c.s==="R"?1:-1);
    var px=a0[0]+(a1[0]-a0[0])*u+out*T.s*18, py=a0[1]+(a1[1]-a0[1])*u+(i===4?0:T.s*10);
    if(i!==4) K.personTop(g,px,py,Math.max(5,T.s*9),out>0?PI:0,C,{});
    K.dots(g,FS.C.length,i,x0+pw/2,H-M.pad-3,C,{});
    /* the picture of the current check */
    var bx=x0+pw+wd*0.04, bw=x1-bx, by=y0+4, bh=hA-12, mx=bx+bw/2, my=by+bh/2;
    panel(g,bx,by,bw,bh,C,0.04);
    if(i===0){ /* dipstick in the tank */ var tw=bw*0.8, th=bh*0.42, tx=mx-tw/2, ty=by+bh*0.3, lv=st.red&&markF?markF:0.95;
      fTank(g,tx,ty,tw,th,lv,t,C,null,false,M);
      var dx=mx+tw*0.15, dl=th+bh*0.18, dp=sm(0,1.2,st.wk), dy=ty-bh*0.16+(1-dp)*-bh*0.08;
      g.save(); g.fillStyle=K.mix(C.panel,"#C9B48A",0.85); K.rr(g,dx-3,dy,6,dl,2); g.fill(); g.restore();
      for(k=1;k<6;k++) line(g,[[dx-3,dy+dl*k/6],[dx+3,dy+dl*k/6]],K.alpha(C.ink,0.5),1);
      var wet=ty+th*(1-lv); g.save(); g.fillStyle=K.alpha(FB,0.6); g.fillRect(dx-3,Math.max(wet,dy),6,Math.max(0,dy+dl-Math.max(wet,dy))); g.restore();
      K.tx(g,FS.dip,dx-8,dy+6,{s:M.sm,c:C.muted,a:"right",mw:bw*0.5});
      if(markF!=null) line(g,[[tx,ty+th*(1-markF)],[tx+tw*0.3,ty+th*(1-markF)]],st.red?C.accent:K.mix(C.panel,C.ink,0.5),1.4,[4,3]);
      if(markF!=null&&!M.ph) K.tx(g,FS.mark,tx,ty+th*(1-markF)-8,{s:8.5,c:C.muted,a:"left",mw:tw*0.6}); }
    else if(i===1){ /* the cap and its seal */ var r=Math.min(bw,bh)*0.2, tilt=st.cap?0.35:0;
      g.save(); g.fillStyle=K.surf(C,0.12); g.fillRect(bx+8,my+r*0.4,bw-16,r*0.5); g.restore();
      g.save(); g.translate(mx,my+r*0.3); g.rotate(tilt); g.fillStyle=K.mix(C.panel,C.ink,0.35); K.rr(g,-r,-r*0.45,r*2,r*0.5,r*0.15); g.fill();
      g.fillStyle=K.mix(C.panel,C.ink,0.6); g.fillRect(-r*0.15,-r*0.85,r*0.3,r*0.42); g.strokeStyle=st.cap?C.power:C.hyd; g.lineWidth=2.2; g.beginPath(); g.moveTo(-r,0.05*r); g.lineTo(r,0.05*r); g.stroke(); g.restore();
      if(st.cap){ for(k=0;k<6;k++){ var du=md(t*0.9+k/6,1), ddx=mx-r*1.2+((k*0.37)%1)*r*2.4; line(g,[[ddx,by+12+du*(my-by-10)],[ddx-1,by+18+du*(my-by-10)]],FW,1.6); }
        K.tx(g,FS.capW,mx,by+bh-10,{s:M.sm,c:C.power,mw:bw-10}); }
      else K.tick(g,mx,by+bh-14,6,C); }
    else if(i===2){ var ch=bh*0.62, cw2=Math.min(ch*0.55,bw*0.36); fCup(g,mx,by+bh*0.12,cw2,ch,C,M,FB,sm(0,0.7,st.wk),0,0,st.wk,t);
      K.tx(g,FS.when,mx,by+bh-10,{s:M.sm,c:C.muted,mw:bw-10}); }
    else if(i===3){ /* the vent tube under the wing */ var wy=by+bh*0.3; g.save(); g.fillStyle=K.surf(C,0.12); K.rr(g,bx+8,wy-8,bw-16,16,8); g.fill(); g.restore();
      var vx=mx, vb=wy+bh*0.3; line(g,[[vx,wy+8],[vx,vb],[vx-10,vb+6]],K.mix(C.panel,C.ink,0.55),3);
      if(st.vb){ redX(g,vx-20,vb-4,16,16,C); K.tx(g,FS.blk,mx,by+bh-10,{s:M.sm,c:C.power,mw:bw-10}); }
      else { for(k=0;k<3;k++){ var vu=md(t*0.7+k/3,1); dot(g,vx-10,vb+6-vu*(vb-wy),1.6,C.hyd,1-vu); } K.tx(g,FS.airIn,mx,by+bh-10,{s:M.sm,c:C.muted,mw:bw-10}); } }
    else { /* totalizer screen */ var sw2=bw*0.8, sh=bh*0.42, sx=mx-sw2/2, sy=by+bh*0.22; g.save(); g.fillStyle="#101418"; K.rr(g,sx,sy,sw2,sh,6); g.fill(); g.restore();
      var pz=st.red?PR:PF; K.tx(g,FS.totz,mx,sy+sh*0.3,{s:M.sm,c:"#C9D3DC",mw:sw2-10});
      if(pz!=null) K.tx(g,gal(pz),mx,sy+sh*0.68,{s:M.fs+2,c:"#7FE0A0",w:700,m:true,mw:sw2-10});
      var bl=md(t,1)<0.5; if(bl) line(g,[[mx+sw2*0.3,sy+sh*0.82],[mx+sw2*0.38,sy+sh*0.82]],"#7FE0A0",2);
      K.tx(g,st.red?FS.tRed:FS.full,mx,by+bh-10,{s:M.sm,c:C.muted,mw:bw-10}); } }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, onSet:onSet,
    eq:view==="layout"||view==="pilot"?[(function(){ var x=USA!=null&&K.ft("fuel.total")&&K.ft("fuel.unusable")?" = "+K.ft("fuel.total")+" − "+K.ft("fuel.unusable")+" = "+K.ft("fuel.usable"):""; return a("القابل للاستعمال = الكلي − غير القابل للاستعمال"+x,"Usable = total − unusable"+x); })(),a("الوقود المتبقي = نسبة المستوى × القابل للاستعمال في الخزان","Fuel left = level % × usable per tank")]
      :view==="gauge"?[a("العدّاد = رقم البداية − الوقود المستهلك (حسّاس التدفق)","Totalizer = start figure − fuel used (flow sensor)"),a("الفعلي = البداية × (1 − نسبة المستهلك)","Actual = start × (1 − used %)")]:view==="sample"?[a("الماء المتبقي ≈ الماء × 0.35ⁿ (كل عينة تسحب جزءاً)","Water left ≈ water × 0.35ⁿ (each sample drains some)")]:[],
    init:function(st){ st.n=1; st.ts=0; st.wf=0; st.sf=0; st.gL=0.5; st.gR=0.5; st.i=0; st.pi=0; st.wk=0; },
    calc:function(st){ if(view==="sample"){ var w0=[0.6,0.9,0.5,0.45][st.pt|0], n=Math.max(1,st.n|0); st.wf=st.wat?w0*Math.pow(0.35,n-1):0; st.sf=st.wat?0.7*Math.pow(0.3,n-1):0; } },
    step:function(st,dt){ st.ts+=dt; st.wk=Math.min(2,st.wk+dt*0.8);
      if(view==="gauge"){ var m=gModel(st), j=0.012*Math.sin(st.t*2.4); st.gL=ez(st.gL,m.mL+j,dt,3); st.gR=ez(st.gR,m.mR-j,dt,3); } },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(view==="sample") dSample(g,W,H,st,C,M); else if(view==="gauge") dGauge(g,W,H,st,C,M); else if(view==="pilot") dPilot(g,W,H,st,C,M);
      else if(view==="checks") dChecks(g,W,H,st,C,M); else dLayout(g,W,H,st,C,M); },
    ro:function(st){
      if(view==="sample"){ var wf=st.wf; return [[FS.cPt,PN[st.pt|0]],[FS.nS,String(Math.max(1,st.n|0))],[FS.water,wf>0.25?FS.wL:wf>0.03?FS.wD:FS.wN],
        [FS.col,st.jet?FS.clear:FS.blue+" · 100LL"],[FS.dec,st.jet?FS.nogo:(wf>0.03||st.sf>0.04)?FS.rep:FS.clean]]; }
      if(view==="gauge"){ var m=gModel(st); return [[FS.start,m.start!=null?gal(m.start):"—"],[FS.actN,m.act!=null?gal(m.act):"—"],[FS.totS,m.tz!=null?gal(m.tz):"—"],
        [FS.diff,(m.tz!=null&&m.act!=null)?gal(m.tz-m.act):"—"],[G.meaning,FS.eyes]]; }
      if(view==="checks"){ var i=st.i|0, pz=st.red?PR:PF; return [[FS.rStep,(i+1)+" / "+FS.C.length],[FS.rChk,FS.C[i]],[FS.rCap,st.cap?FS.loose:FS.secure],[FS.rVent,st.vb?FS.blk:FS.clr],
        [FS.preset,pz!=null?gal(pz):"—"]]; }
      var fd=fsFeed(st), now=UPT!=null?gal((st.lvlL+st.lvlR)/100*UPT):nf((st.lvlL+st.lvlR)/2)+" %", r=[[FS.feed,SELN[st.sel|0]],[FS.now,now]];
      var un=K.ft("fuel.unusable"); if(un) r.push([FS.unus,un]);
      if(view==="pilot"){ var pz2=st.red?PR:PF; if(pz2!=null) r.push([FS.preset,gal(pz2)]); r.push([FS.eng2,fd.ok?FS.run:FS.stop]); }
      else { var tot=K.ft("fuel.total"); if(tot) r.push([FS.total,tot]); r.push([FS.toEng,fd.why==="ok"?FS.yes:fd.why==="vent"?FS.weak:FS.no]); }
      return r; }
  };
};

/* =====================================================================================================================
   9. injection — P={view:"pumps"|"servo"|"nozzle"|"start"}. No pressures, flows or prime times (none verified): bars are relative.
   Pumps: aux electric (prime, backup) then the engine-driven pump with its relief and bypass; servo: the fuel/air unit meters
   fuel against the air, the distribution valve shares it and cuts it cleanly; nozzle: one clogged nozzle and the EGT spread;
   start: cold / hot / flooded logic as short paraphrased steps (the reference is the aircraft's POH).
   ===================================================================================================================== */
var FI={capP:a("المضختان: من يعمل متى","The two pumps: which runs when"),capS:a("وحدة الوقود والهواء وصمام التوزيع","The fuel/air unit and the distribution valve"),
 capN:a("فوهة مسدودة وحرارة العادم","A clogged nozzle and the exhaust temperature"),capT:a("تشغيل محرك الحقن","Starting the injected engine"),
 cMix:a("الخليط %","Mixture %"),tRun:a("المحرك يدور","Engine turning"),tAux:a("المضخة الإضافية","Aux pump"),tFail:a("مضخة المحرك معطلة","Engine pump failed"),
 relief:a("صمام التنفيس","Relief valve"),bypass:a("صمام التجاوز","Bypass valve"),press:a("الضغط","Pressure"),flow:a("التدفق إلى الفوهات","Flow to the nozzles"),
 src:a("يغذّي الوحدة","Supplying the unit"),both:a("المضختان","Both pumps"),
 mP1:a("تحضير: لحظات فقط، وإلا يُغمر المحرك","Priming: moments only, or the engine floods"),mP0:a("المضخة تعمل والخليط مقطوع: لا تدفق","Pump on, mixture cut off: no flow"),
 mStop:a("المحرك متوقف: لا ضغط","Engine stopped: no pressure"),mNorm:a("التشغيل العادي: مضخة المحرك وحدها","Normal running: the engine pump alone"),
 mBoth:a("المضختان تعملان","Both pumps running"),mBack:a("مضخة المحرك معطلة: الإضافية بديل","Engine pump failed: the aux pump as backup"),
 mLost:a("مضخة المحرك معطلة: المحرك يفقد الوقود","Engine pump failed: the engine loses fuel"),mCut:a("الخليط مقطوع: المحرك يتوقف","Mixture cut off: the engine stops"),
 wet:a("وقود في المداخل","Fuel in the intakes"),toUnit:a("إلى الوحدة","To the unit"),
 /* servo */
 cThr:a("الخانق %","Throttle %"),tVap:a("محرك حار: بخار في الخطوط","Hot engine: vapour in the lines"),air:a("الهواء الداخل","Air in"),venturi:a("الفنتوري","Venturi"),
 airF:a("قوة الهواء","Air force"),fuelF:a("قوة الوقود","Fuel force"),ball:a("الصمام الكروي","Ball valve"),jet:a("فتحة القياس","Metering jet"),mixV:a("صمام الخليط","Mixture valve"),
 thrV:a("صمام الخانق","Throttle valve"),fromP:a("من مضخة المحرك","From the engine pump"),metered:a("الوقود المقيس","Metered fuel"),distSt:a("صمام التوزيع","Distribution valve"),
 cutC:a("مغلق: قطع نظيف","Closed: clean cut-off"),follows:a("الوقود يتبع الهواء","Fuel follows the air"),vapM:a("البخار يعيق التدفق: التشغيل الحار مختلف","Vapour blocks the flow: the hot start differs"),
 cutM:a("الخليط على القطع: صمام التوزيع يغلق","Mixture at cut-off: the distribution valve closes"),idle:a("خمول","Idle"),full:a("كامل","Full"),
 /* nozzle */
 cClog:a("انسداد الفوهة %","Nozzle blockage %"),cCyl:a("الأسطوانة","Cylinder"),cLean:a("الخليط: فقير ← غني","Mixture: lean ← rich"),tSwap:a("بدّل الفوهتين","Swap the two nozzles"),
 egt:a("حرارة العادم","Exhaust temperature"),odd:a("الأسطوانة المختلفة","The odd cylinder"),spread:a("فرق حرارة العادم","EGT spread"),nflow:a("تدفق الفوهة","Nozzle flow"),
 concl:a("الاستنتاج","Conclusion"),even:a("متقاربة","Even"),moved:a("الفرق انتقل مع الفوهة: الفوهة هي السبب","The difference moved with the nozzle: the nozzle is the cause"),
 trySw:a("بدّل الفوهة للتأكد، وافحص تسرب السحب","Swap the nozzle to confirm; check for intake leaks"),rich:a("الجهة الغنية: الأقل وقوداً أسخن","Rich side: the cylinder with less fuel runs hotter"),
 lean:a("الجهة الفقيرة: الأقل وقوداً أبرد","Lean side: the cylinder with less fuel runs cooler"),spray:a("رذاذ","Spray"),
 /* start */
 kinds:[a("محرك بارد","Cold engine"),a("محرك حار","Hot engine"),a("محرك مغمور","Flooded engine")],
 master:a("الرئيسي","Master"),pump:a("المضخة","Pump"),thr:a("الخانق","Throttle"),mix:a("الخليط","Mixture"),starter:a("بادئ التشغيل","Starter"),oilP:a("ضغط الزيت","Oil pressure"),
 kind:a("الحالة","Condition"),item:a("البند","Item"),
 S:{area:a("المكان خالٍ والفرامل مثبتة","Area clear, brakes set"),fuel:a("منتقي الوقود على BOTH وصمام القطع مدفوع","Fuel selector BOTH, shutoff pushed in"),
    set:a("الخانق فتحة صغيرة والخليط مقطوع","Throttle open a little, mixture cut off"),mst:a("المفتاح الرئيسي: تشغيل","Master switch on"),aux:a("المضخة الإضافية: تشغيل","Aux pump on"),
    prime:a("الخليط غني لحظات حتى يظهر التدفق","Mixture rich for moments until flow shows"),off:a("الخليط قطع والمضخة إطفاء","Mixture cut off, pump off"),
    clear:a("انظر حولك ونادِ","Look around and call clear"),crank:a("بادئ التشغيل","Starter"),fire:a("اشتغل: الخليط إلى الغني بسلاسة","It fires: mixture smoothly rich"),
    oil:a("ضغط الزيت يرتفع، وإلا أوقف المحرك","Oil pressure rises, or shut down"),hot:a("لا تحضير عادة: اتبع POH للمحرك الحار","Usually no prime: follow the POH hot start"),
    fl1:a("المضخة مطفأة والخليط مقطوع","Pump off, mixture cut off"),fl2:a("الخانق مفتوح كثيراً","Throttle well open"),fl3:a("بادئ التشغيل: الهواء يطرد الوقود الزائد","Starter: the air clears the extra fuel"),
    fl4:a("اشتغل: الخانق يُخفض والخليط إلى الغني","It fires: throttle back, mixture rich")}};

/* the start sequences: hl = controls to light; m master, a aux, x mixture 0..1, th throttle 0..1, c 0 off · 1 cranking · 2 running, w fuel wetness 0..1 */
function fiSeq(kd){ var S=FI.S, base=[{t:S.area,hl:[],m:0,a:0,x:0,th:0.1,c:0,w:0},{t:S.fuel,hl:["fuel"],m:0,a:0,x:0,th:0.1,c:0,w:0},{t:S.set,hl:["thr","mix"],m:0,a:0,x:0,th:0.12,c:0,w:0},
    {t:S.mst,hl:["mst"],m:1,a:0,x:0,th:0.12,c:0,w:0}];
  var tail=[{t:S.clear,hl:[],m:1,a:0,x:0,th:0.12,c:0},{t:S.crank,hl:["key"],m:1,a:0,x:0,th:0.12,c:1},{t:S.fire,hl:["mix"],m:1,a:0,x:1,th:0.12,c:2},{t:S.oil,hl:["oil"],m:1,a:0,x:1,th:0.12,c:2}];
  var r, i;
  if(kd===1){ r=base.concat([{t:S.hot,hl:[],m:1,a:0,x:0,th:0.12,c:0,w:0.1}]).concat(tail); for(i=5;i<r.length;i++) r[i].w=0.1; }
  else if(kd===2){ r=[base[0],base[1],{t:S.fl1,hl:["aux","mix"],m:0,a:0,x:0,th:0.1,c:0,w:0.95},{t:S.fl2,hl:["thr"],m:0,a:0,x:0,th:0.9,c:0,w:0.95},{t:S.mst,hl:["mst"],m:1,a:0,x:0,th:0.9,c:0,w:0.95},
      {t:S.clear,hl:[],m:1,a:0,x:0,th:0.9,c:0,w:0.95},{t:S.fl3,hl:["key","thr"],m:1,a:0,x:0,th:0.9,c:1,w:0.35},{t:S.fl4,hl:["thr","mix"],m:1,a:0,x:1,th:0.15,c:2,w:0.2},
      {t:S.oil,hl:["oil"],m:1,a:0,x:1,th:0.15,c:2,w:0.2}]; for(i=0;i<2;i++) r[i]={t:r[i].t,hl:r[i].hl,m:0,a:0,x:0,th:0.1,c:0,w:0.95}; }
  else { r=base.concat([{t:S.aux,hl:["aux"],m:1,a:1,x:0,th:0.12,c:0,w:0},{t:S.prime,hl:["mix"],m:1,a:1,x:1,th:0.12,c:0,w:0.55},{t:S.off,hl:["mix","aux"],m:1,a:0,x:0,th:0.12,c:0,w:0.55}]).concat(tail);
    for(i=7;i<r.length;i++) r[i].w=i>=9?0.25:0.55; }
  for(i=0;i<r.length;i++) if(r[i].w==null) r[i].w=0;
  return r; }
var FISEQ=[fiSeq(0),fiSeq(1),fiSeq(2)], FRN=null, NOSE=["fuselage","cowling_baffling","spinner","windshield","nose_gear_strut","nose_wheel_tire","wing","wing_strut","cabin_door","firewall"];

LAB.injection=function(P){
  P=P||{}; var view=["pumps","servo","nozzle","start"].indexOf(P.view)>=0?P.view:"pumps";
  var NC=K.num("engine.cylinders")||4;
  var ctl=[], tog=[], pre=[], act=null, onSet=null;
  function pc(v){ return nf(v)+" %"; }
  if(view==="pumps"){ ctl=[{k:"mix",ar:FI.cMix,min:0,max:100,step:5,v:0,f:pc}]; tog=[{k:"run",ar:FI.tRun,v:false},{k:"aux",ar:FI.tAux,v:true},{k:"fail",ar:FI.tFail,v:false}]; }
  else if(view==="servo"){ ctl=[{k:"thr",ar:FI.cThr,min:0,max:100,step:5,v:55,f:pc},{k:"mix",ar:FI.cMix,min:0,max:100,step:5,v:100,f:pc}]; tog=[{k:"vap",ar:FI.tVap,v:false}]; }
  else if(view==="nozzle"){ ctl=[{k:"clog",ar:FI.cClog,min:0,max:80,step:5,v:15,f:pc},{k:"cyl",ar:FI.cCyl,min:1,max:NC,step:1,v:Math.min(3,NC),f:function(v){ return String(v|0); }},
      {k:"mix",ar:FI.cLean,min:0,max:100,step:5,v:70,f:pc}]; tog=[{k:"swap",ar:FI.tSwap,v:false}]; }
  else { pre=[{ar:FI.kinds[0],set:{kd:0,i:0}},{ar:FI.kinds[1],set:{kd:1,i:0}},{ar:FI.kinds[2],set:{kd:2,i:0}}];
    act={ar:G.next,fn:function(st){ var n=FISEQ[st.kd|0].length; st.i=Math.min(n-1,(st.i|0)+1); st.ph=0; }};
    onSet=function(st,k){ st.ph=0; }; }

  /* ---------------- pumps ---------------- */
  function pModel(st){ var edp=st.run&&!st.fail, aux=!!st.aux, p=edp?1:aux?0.75:0, src=edp&&aux?FI.both:edp?FS.edp:aux?FS.aux:G.none;
    var f=p>0&&st.mix>0?p*st.mix/100*(st.run?1:0.45):0, msg;
    if(!st.run){ msg=aux?(st.mix>0?FI.mP1:FI.mP0):FI.mStop; } else if(st.mix<=0) msg=FI.mCut; else if(st.fail) msg=aux?FI.mBack:FI.mLost; else msg=aux?FI.mBoth:FI.mNorm;
    return {edp:edp,aux:aux,p:p,f:f,src:src,msg:msg,bad:(st.run&&st.fail&&!aux)||(st.run&&st.mix<=0),warn:!st.run&&aux&&st.mix>0}; }
  function dPumps(g,W,H,st,C,M){ var t=st.t, m=pModel(st), hd=head(g,W,C,M,FI.capP,m.msg,{line:m.bad?C.power:m.warn?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, s=Math.max(9,Math.min(16,hA*0.08,wd*0.032)), lw=M.ph?3:4;
    var ry=y0+hA*0.36, X=[0.93,0.76,0.6,0.45,0.27,0.08].map(function(f){ return x0+wd*f; });   /* reservoir, aux, shutoff, strainer, engine pump, unit */
    var on=m.p>0, fv=12+m.p*18, tt=on?t:null, fwx=(X[2]+X[3])/2;   /* the strainer is on the engine side of the firewall */
    /* main line */
    K.pipe(g,[[X[0],ry],[X[3],ry]],C,FB,lw,(m.aux||m.edp)?t:null,{v:fv});
    var thru=m.edp, byp=!m.edp&&m.aux;
    K.pipe(g,[[X[3],ry],[X[4]+s*1.2,ry]],C,FB,lw,on?t:null,{v:fv,empty:!on&&!st.run&&!m.aux&&false});
    K.pipe(g,[[X[4]-s*1.2,ry],[X[5]+s*1.2,ry]],C,FB,lw,on?t:null,{v:fv,empty:!on});
    /* bypass around the engine pump (below) and relief loop (above) */
    var by=ry+s*2.1, rly=ry-s*2.1;
    K.pipe(g,[[X[4]+s*1.6,ry],[X[4]+s*1.6,by],[X[4]-s*1.6,by],[X[4]-s*1.6,ry]],C,FB,M.ph?2:2.5,byp?t:null,{v:fv,empty:!byp});
    K.pipe(g,[[X[4]-s*1.4,ry],[X[4]-s*1.4,rly],[X[4]+s*1.4,rly],[X[4]+s*1.4,ry]],C,FB,M.ph?2:2.5,m.edp?t:null,{v:10,empty:!m.edp});
    /* firewall */
    g.save(); g.strokeStyle=K.mix(C.panel,C.power,0.55); g.lineWidth=1.4; g.setLineDash([6,4]); g.beginPath(); g.moveTo(fwx,y0); g.lineTo(fwx,y0+hA*0.66); g.stroke(); g.restore();
    /* components */
    fTank(g,X[0]-s*1.1,ry-s*0.75,s*2.2,s*1.5,0.85,t,C,null,false,M);
    fPump(g,X[1],ry,s*0.85,m.aux,t,C,m.aux,true); fValve(g,X[2],ry,s*0.8,true,C,false); fStrainer(g,X[3],ry,s*0.85,C,false);
    fPump(g,X[4],ry,s,m.edp,t,C,st.fail,false); if(st.fail) redX(g,X[4]-s,ry-s,s*2,s*2,C);
    fFcu(g,X[5]+s*0.1,ry,s*0.9,C,false,0.4);
    dot(g,X[4]-s*1.4,rly,3,K.mix(C.panel,C.ink,0.6)); dot(g,X[4]+s*1.6,by,3,K.mix(C.panel,C.ink,0.6));
    var ly=ry+s+9, lyU=M.ph?ry-s-9:ly, mw=M.ph?wd*0.3:wd*0.15;
    K.tx(g,FS.res,X[0],ly,{s:M.sm,c:C.muted,mw:mw}); K.tx(g,FS.aux,X[1],lyU,{s:M.sm,c:m.aux?C.accent:C.muted,w:m.aux?600:400,mw:mw}); K.tx(g,FS.shut,X[2],ly,{s:M.sm,c:C.muted,mw:mw});
    K.tx(g,FS.str,X[3],lyU,{s:M.sm,c:C.muted,mw:mw}); K.tx(g,FS.edp,X[4],by+s*0.9+4,{s:M.sm,c:st.fail?C.power:m.edp?C.ink:C.muted,w:600,mw:mw*1.2});
    K.tx(g,FS.fcu,Math.max(X[5]+s*0.1,x0+K.tw(g,FS.fcu,M.sm)/2+1),M.ph?lyU:ly,{s:M.sm,c:C.muted,mw:mw});
    if(!M.ph){ K.tx(g,FI.relief,X[4],rly-9,{s:8.5,c:m.edp?C.ink:C.muted,mw:mw}); K.tx(g,FI.bypass,X[4]+s*1.6+4,by+1,{s:8.5,c:byp?C.accent:C.muted,a:"left",mw:mw}); }
    /* bars: pressure and flow (relative) */
    var bx=x0+wd*0.04, bw=wd*(M.ph?0.5:0.4), bh=Math.max(6,Math.min(10,hA*0.045)), b2=H-M.pad-bh, b1=b2-bh-M.sm-10, l1=b1-M.sm/2-4;
    K.tx(g,FI.press+" · "+G.rel,bx+bw,l1,{s:M.sm,c:C.muted,a:"right",mw:bw}); bar(g,bx,b1,bw,bh,st.pp,K.mix(C.panel,FB,0.85),C);
    K.tx(g,FI.flow+" · "+G.rel,bx+bw,b2-M.sm/2-4,{s:M.sm,c:C.muted,a:"right",mw:bw}); bar(g,bx,b2,bw,bh,st.pf,K.mix(C.panel,C.hyd,0.85),C);
    /* intake port with fuel pooling while priming; engine icon */
    var ex=x0+wd*(M.ph?0.8:0.76), er=Math.min(hA*0.09,wd*0.06), ey=H-M.pad-M.sm-10-er*0.8;
    box(g,ex+er*0.4,ey-er*0.9,er*1.6,er*1.8,C,C.struct,{});                                  /* cylinder head */
    g.save(); g.fillStyle=K.surf(C,0.1); K.rr(g,ex-er*1.8,ey-er*0.35,er*2.3,er*0.7,er*0.3); g.fill(); g.strokeStyle=C.line; g.stroke(); g.restore();   /* intake runner */
    var wl=st.wt; if(wl>0.02){ g.save(); g.fillStyle=K.alpha(FB,0.6); K.rr(g,ex-er*1.6,ey+er*0.3-er*0.55*wl,er*2.0,er*0.55*wl,2); g.fill(); g.restore(); }
    dot(g,ex+er*0.1,ey-er*0.45,2.6,K.mix(C.panel,C.ink,0.6));
    if(m.f>0){ for(var k=0;k<5;k++){ var u=md(t*2.2+k/5,1); dot(g,ex+er*0.1-u*er*0.9,ey-er*0.4+u*er*0.55+((k%3)-1)*u*3,1.5,FB,1-u); } }
    K.tx(g,FI.wet,ex,ey+er+9,{s:M.sm,c:m.warn?C.accent:C.muted,mw:er*5}); }

  /* ---------------- servo ---------------- */
  function sModel(st){ var air=0.08+0.92*st.thr/100, m=st.mix/100, fuel=air*m; return {air:air,fuel:fuel,cut:st.mix<=0}; }
  function dServo(g,W,H,st,C,M){ var t=st.t, md2=sModel(st), msg=md2.cut?FI.cutM:st.vap?FI.vapM:FI.follows;
    var hd=head(g,W,C,M,FI.capS,msg,{line:md2.cut?C.power:st.vap?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, lw=M.ph?3:4;
    /* air duct across the top: air enters on the right, venturi in the middle, throttle valve on the left */
    var dy=y0+hA*0.16, dh=Math.max(16,hA*0.2), dx0=x0+wd*0.3, dx1=x1, vx=dx0+(dx1-dx0)*0.55, vw=(dx1-dx0)*0.18, nk=dh*0.28;
    g.save(); g.fillStyle=K.surf(C,0.06); g.beginPath(); g.moveTo(dx1,dy-dh/2); g.lineTo(vx+vw,dy-dh/2); g.quadraticCurveTo(vx,dy-dh/2+nk*1.6,vx-vw,dy-dh/2); g.lineTo(dx0,dy-dh/2);
    g.lineTo(dx0,dy+dh/2); g.lineTo(vx-vw,dy+dh/2); g.quadraticCurveTo(vx,dy+dh/2-nk*1.6,vx+vw,dy+dh/2); g.lineTo(dx1,dy+dh/2); g.closePath(); g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.45); g.lineWidth=1.3; g.stroke(); g.restore();
    /* air particles: faster in the venturi */
    var n=M.ph?9:16, sp=md2.air, k;
    for(k=0;k<n;k++){ var u=md(t*0.25*(0.4+sp*1.6)+k/n,1), px=dx1-(dx1-dx0)*u, near=Math.max(0,1-Math.abs(px-vx)/(vw*1.3)), py=dy+(((k*0.37)%1)-0.5)*dh*0.7*(1-near*0.5);
      line(g,[[px,py],[px+6+near*8*sp,py]],K.alpha(C.ctrl,0.5+0.4*sp),1.3); }
    K.tx(g,FI.air,dx1-4,dy-dh/2-8,{s:M.sm,c:C.muted,a:"right",mw:(dx1-dx0)*0.4}); if(!M.ph) K.tx(g,FI.venturi,vx,dy+dh/2+9,{s:8.5,c:C.muted});
    /* throttle valve */
    var tx2=dx0+(dx1-dx0)*0.14, ta=(1-st.thr/100)*PI*0.42; line(g,[[tx2-Math.sin(ta)*dh*0.42,dy-Math.cos(ta)*dh*0.42],[tx2+Math.sin(ta)*dh*0.42,dy+Math.cos(ta)*dh*0.42]],K.mix(C.panel,C.ink,0.7),2.6);
    if(!M.ph) K.tx(g,FI.thrV,tx2,dy-dh/2-8,{s:8.5,c:C.muted,mw:wd*0.14});
    /* regulator: air force against fuel force on a stem with the ball valve */
    var rx=vx, ry=dy+dh/2+hA*0.2, rw=Math.min(wd*0.2,110), rh=hA*0.22, fA=md2.air, fF=st.vap?md2.fuel*0.6:md2.fuel;
    box(g,rx-rw/2,ry-rh/2,rw,rh,C,C.ctrl,{});
    line(g,[[rx-rw/2+4,ry-rh*0.12],[rx+rw/2-4,ry-rh*0.12]],K.mix(C.panel,C.ctrl,0.8),2); line(g,[[rx-rw/2+4,ry+rh*0.18],[rx+rw/2-4,ry+rh*0.18]],K.mix(C.panel,FB,0.85),2);
    line(g,[[vx,dy+dh/2-nk],[vx,ry-rh/2]],K.alpha(C.ctrl,0.6),1.2,[3,3]);
    var stem=(fA-0.5)*rh*0.1; K.arrow(g,rx-rw*0.28,ry-rh*0.42,rx-rw*0.28,ry-rh*0.42+6+fA*rh*0.22,C.ctrl,1.6,6); K.arrow(g,rx+rw*0.28,ry+rh*0.45,rx+rw*0.28,ry+rh*0.45-6-fF*rh*0.22,FB,1.6,6);
    dot(g,rx,ry+rh*0.32+stem,Math.max(3,rh*0.08),K.mix(C.panel,C.ink,0.7));
    if(!M.ph){ K.tx(g,FI.airF,rx-rw/2-6,ry-rh*0.25,{s:8.5,c:C.ctrl,a:"right",mw:wd*0.14}); K.tx(g,FI.fuelF,rx-rw/2-6,ry+rh*0.28,{s:8.5,c:K.mix(FB,C.ink,0.2),a:"right",mw:wd*0.14}); }
    /* fuel in from the pump on the right, through the ball valve and the mixture valve, out to the distribution valve on the left */
    var fy=ry+rh/2+Math.max(12,hA*0.1), flowing=!md2.cut, fv=8+md2.fuel*30, mxx=rx-rw*0.9, dvx=x0+wd*0.14, dvy=fy;
    K.pipe(g,[[x1,fy],[rx+rw*0.15,fy],[rx+rw*0.15,ry+rh/2]],C,FB,lw,t,{v:fv*0.6});
    K.pipe(g,[[rx-rw*0.15,ry+rh/2],[rx-rw*0.15,fy],[dvx,fy]],C,FB,lw,flowing?t:null,{v:fv,empty:!flowing});
    /* mixture valve: a disc with an opening */
    var mr=Math.max(7,hA*0.05); g.save(); g.fillStyle=K.surf(C,0.12); g.beginPath(); g.arc(mxx,fy,mr,0,PI2); g.fill(); g.strokeStyle=C.power; g.lineWidth=1.4; g.stroke();
    g.fillStyle=K.mix(C.panel,FB,0.8); g.beginPath(); g.moveTo(mxx,fy); g.arc(mxx,fy,mr*0.8,-PI/2,-PI/2+PI2*0.45*st.mix/100); g.closePath(); g.fill(); g.restore();
    K.tx(g,FI.mixV,mxx,fy+mr+9,{s:M.sm,c:C.muted,mw:wd*0.2}); K.tx(g,FI.fromP,x1,fy+(M.ph?-9:-10),{s:M.sm,c:C.muted,a:"right",mw:wd*0.24});
    /* distribution valve and four nozzle lines */
    var dr=Math.max(8,hA*0.06), lift=flowing?dr*0.35:0; g.save(); g.fillStyle=K.mix(C.panel,FB,0.2); g.beginPath(); g.arc(dvx,dvy,dr,0,PI2); g.fill(); g.strokeStyle=flowing?K.mix(C.panel,C.ink,0.5):C.power; g.lineWidth=1.6; g.stroke(); g.restore();
    line(g,[[dvx-dr*0.6,dvy-lift],[dvx+dr*0.6,dvy-lift]],K.mix(C.panel,C.ink,0.7),2.2);
    K.tx(g,FI.distSt+(md2.cut?" · "+FI.cutC:""),dvx,dvy+dr+9,{s:M.sm,c:md2.cut?C.power:C.muted,mw:wd*0.3});
    var ny0=y0+2, nyh=dvy-dr-14-ny0;
    for(k=0;k<NC;k++){ var nx=x0+4+k*Math.min(16,wd*0.05), nyy=ny0+nyh*(0.15+0.2*(k%2)), pts=[[dvx,dvy-dr],[dvx,dvy-dr-6-k*2],[nx,nyy+8],[nx,nyy]];
      line(g,pts,K.mix(C.panel,FB,flowing?0.7:0.25),1.2);
      if(flowing&&!(st.vap&&md(t*1.3+k*0.37,1)<0.45)){ var pu=md(t*(1+md2.fuel*2)+k*0.25,1); dot(g,nx,nyy-2-pu*6,1.8*(1-pu)+0.6,FB,0.9*(1-pu)); }
      if(st.vap){ var bu=md(t*0.6+k*0.31,1); ring(g,pts[2][0]+(pts[1][0]-pts[2][0])*bu,pts[2][1]+(pts[1][1]-pts[2][1])*bu,2.2,K.alpha(C.ink,0.6),1); }
      dot(g,nx,nyy,2.6,K.mix(C.panel,C.ink,0.6)); }
    if(!M.ph) K.tx(g,FS.noz,x0+4,ny0+nyh*0.15-10,{s:8.5,c:C.muted,a:"left"}); }

  /* ---------------- nozzle ---------------- */
  function nModel(st){ var c=(st.cyl|0)-1, part=c^1; if(part>=NC) part=c; var bad=st.swap?part:c, phi0=0.85+0.6*st.mix/100, E=[], i, mx=-1, mn=9, mean=0, odd=0, dev=-1;
    for(i=0;i<NC;i++){ var q=i===bad?1-st.clog/100:1, ph=phi0*q, e=ph>=1?1-0.55*(ph-1):1-1.4*(1-ph); E.push(e); mx=Math.max(mx,e); mn=Math.min(mn,e); mean+=e/NC; }
    for(i=0;i<NC;i++){ var d=Math.abs(E[i]-mean); if(d>dev){ dev=d; odd=i; } }
    var oth=0, no=0; for(i=0;i<NC;i++) if(i!==bad){ oth+=E[i]; no++; } oth=no?oth/no:E[bad];
    /* the message follows what the bars show: a slightly starved cylinder on the rich side runs hotter; one pushed past peak runs cooler */
    return {E:E,bad:bad,c:c,part:part,sp:mx>0?(mx-mn)/mx*100:0,odd:odd,rich:E[bad]>oth}; }
  function dNozzle(g,W,H,st,C,M){ var t=st.t, m=nModel(st), msg=m.sp<2?FI.even:st.swap&&st.clog>0?FI.moved:(m.rich?FI.rich:FI.lean);
    var hd=head(g,W,C,M,FI.capN,msg,{line:m.sp<2?C.hyd:st.swap?C.hyd:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0;
    /* engine from above, nose up: 1 right front, 2 left front, 3 right rear, 4 left rear */
    var ew=wd*(M.ph?0.56:0.5), ecx=x0+ew/2, ecy=y0+hA*0.47, cs=Math.min(hA*0.2,ew*0.17), gap=cs*1.25, i;
    g.save(); g.fillStyle=K.surf(C,0.12); K.rr(g,ecx-cs*0.55,ecy-cs*2.1,cs*1.1,cs*4.2,6); g.fill(); g.restore();
    for(i=0;i<NC;i++){ var right=i%2===0, row=Math.floor(i/2), cxp=ecx+(right?1:-1)*(cs*0.55+cs*0.9), cyp=ecy+(row===0?-gap:gap)*0.85, hot=i===m.odd&&m.sp>=2;
      box(g,cxp-cs*0.9,cyp-cs*0.55,cs*1.8,cs*1.1,C,hot?C.power:C.struct,{on:hot});
      for(var f=1;f<5;f++) line(g,[[cxp-cs*0.9+cs*0.36*f,cyp-cs*0.55],[cxp-cs*0.9+cs*0.36*f,cyp+cs*0.55]],K.alpha(C.ink,0.12),1);
      K.tx(g,String(i+1),cxp,cyp,{s:Math.max(9,M.fs),c:C.ink,w:700,m:true});
      /* nozzle on the head and its spray towards the intake (inboard) */
      var nx=cxp+(right?1:-1)*cs*0.35, ny=cyp-cs*0.55-1, q=i===m.bad?1-st.clog/100:1;
      var cone=cs*0.75*q+2, cw2=cone*0.45; g.save(); g.fillStyle=K.alpha(FB,0.16+0.32*q); g.beginPath(); g.moveTo(nx,ny); g.lineTo(nx-cw2,ny-cone); g.lineTo(nx+cw2,ny-cone); g.closePath(); g.fill(); g.restore();
      var nd=Math.round(2+q*5); for(var k=0;k<nd;k++){ var u=md(t*2.4+k/nd+i*0.13,1); if(q<0.7&&md(t*3+k*0.4,1)<(1-q)*0.8) continue; dot(g,nx+((k%3)-1)*cw2*0.6*u,ny-cone*u,1.3,FB,0.9*(1-u*0.6)); }
      dot(g,nx,ny,3,i===m.bad&&st.clog>0?C.accent:K.mix(C.panel,C.ink,0.6)); }
    if(st.swap){ var a1=st.cyl-1, p1=m.part; K.tx(g,"⇄",ecx,ecy+(Math.floor(a1/2)===0?-gap:gap)*0.85,{s:M.fs+2,c:C.accent,w:700}); }
    if(!M.ph) K.tx(g,G.fwd,ecx,y0+4,{s:8.5,c:C.muted});
    /* EGT bars, relative */
    var bx=x0+ew+wd*0.06, bw=x1-bx, bt=y0+M.sm+8, bb=y0+hA-M.sm-10, bh=bb-bt, cw=Math.min(36,bw/NC-10);
    K.tx(g,FI.egt+" · "+G.rel,bx+bw,bt-M.sm/2-2,{s:M.sm,c:C.muted,a:"right",mw:bw});
    for(i=0;i<NC;i++){ var ccx=bx+bw*(i+0.5)/NC, v=cl((st.eg[i]-0.3)/0.75,0,1), hot2=i===m.odd&&m.sp>=2;
      bar(g,ccx-cw/2,bt,cw,bh,v,hot2?C.power:K.mix(C.panel,C.accent,0.75),C,{v:true}); K.tx(g,String(i+1),ccx,bb+M.sm/2+5,{s:M.sm,c:hot2?C.power:C.muted,w:hot2?700:400,m:true}); }
    var meanY=bt+bh*(1-cl((m.E.reduce(function(s2,e){ return s2+e; },0)/NC-0.3)/0.75,0,1)); line(g,[[bx,meanY],[x1,meanY]],K.alpha(C.ink,0.35),1,[4,4]); }

  /* ---------------- start ---------------- */
  function dStart(g,W,H,st,C,M){ var t=st.t, kd=st.kd|0, S=FISEQ[kd], i=Math.min(st.i|0,S.length-1), s=S[i], ph=st.ph;
    var hd=head(g,W,C,M,FI.capT+" · "+FI.kinds[kd],(i+1)+" / "+S.length+" · "+s.t,{line:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, lw2=M.ph?0:wd*0.36, ax1=x1-lw2-(M.ph?0:10);
    /* the nose from the side (real outline, x-ray engine), the prop drawn by us so that it can turn */
    var ex0=x0, ew=ax1-x0, eh=hA*0.52, run=s.c, nb={x:ex0,y:y0,w:ew*0.6,h:eh};
    if(!FRN) FRN=K.frameOf("side",["propeller","spinner","cowling_baffling","windshield","nose_wheel_tire","nose_gear_strut"],null,0.06);
    var T=K.acFit("side",nb,{frame:FRN});
    g.save(); g.beginPath(); g.rect(nb.x,nb.y-2,nb.w,nb.h+4); g.clip();
    K.ac(g,T,C,{ids:NOSE,int:true,keep:["engine_io360","fuel_injection_nozzle"],hi:run===2?{}:{engine_io360:K.mix(C.panel,FB,0.6)},ha:0.25}); g.restore();
    var pb=K.pb(T,"propeller"), pcx=pb?pb[0]+pb[2]/2:nb.x+8, pcy=pb?pb[1]+pb[3]/2:nb.y+eh/2, pR=pb?pb[3]/2:eh*0.4;
    if(run===2){ g.save(); g.fillStyle=K.alpha(C.ink,0.08); g.beginPath(); g.ellipse(pcx,pcy,Math.max(3,pR*0.08),pR,0,0,PI2); g.fill(); g.restore(); }
    var cb=Math.cos(st.pa); line(g,[[pcx,pcy-pR*cb],[pcx,pcy+pR*cb]],K.mix(C.panel,C.ink,run===2?0.35:0.7),run===2?2:3.5);
    if(i===0||s.t===FI.S.clear){ K.ping(g,pcx-Math.min(pR*0.5,14),pcy,Math.min(pR*0.45,16),t,C.accent); }
    /* inset: the intake port with the nozzle and the fuel left in it */
    var ix=ex0+ew*0.66, iw=ax1-ix, iy=y0+eh*0.18, ih=eh*0.56, cy2=iy+ih*0.5;
    panel(g,ix,iy,iw,ih,C,0.04);
    box(g,ix+iw*0.62,iy+ih*0.18,iw*0.3,ih*0.64,C,C.struct,{});
    g.save(); g.fillStyle=K.surf(C,0.12); K.rr(g,ix+iw*0.08,cy2-ih*0.13,iw*0.56,ih*0.26,ih*0.1); g.fill(); g.restore();
    if(st.wv>0.02){ g.save(); g.fillStyle=K.alpha(FB,0.6); K.rr(g,ix+iw*0.1,cy2+ih*0.12-ih*0.22*st.wv,iw*0.52,ih*0.22*st.wv,3); g.fill(); g.restore(); }
    var nzx=ix+iw*0.56, nzy=cy2-ih*0.13; dot(g,nzx,nzy,2.6,K.mix(C.panel,C.ink,0.6));
    if(s.a&&s.x>0){ for(var k=0;k<4;k++){ var u=md(t*2+k/4,1); dot(g,nzx-u*iw*0.25,nzy+u*ih*0.2,1.5,FB,1-u); } }
    K.tx(g,FI.wet,ix+iw/2,iy+ih+M.sm/2+4,{s:M.sm,c:st.wv>0.8?C.power:C.muted,mw:iw});
    /* control strip */
    var sy=y0+eh+Math.max(16,hA*0.1), sh=H-M.pad-sy, n=6, cw=ew/n, hl=s.hl, j, lab=[FI.master,FI.pump,FI.thr,FI.mix,FI.starter,FI.oilP], ids=["mst","aux","thr","mix","key","oil"];
    for(j=0;j<n;j++){ var cxj=x0+cw*(j+0.5), on=hl.indexOf(ids[j])>=0, cyj=sy+sh*0.38, sz=Math.min(sh*0.3,cw*0.28);
      if(on){ g.save(); g.fillStyle=K.alpha(C.accent,0.12); K.rr(g,cxj-cw/2+2,sy,cw-4,sh,6); g.fill(); g.strokeStyle=C.accent; g.lineWidth=1.3; g.stroke(); g.restore(); }
      if(j===0) sw(g,cxj,cyj,sz*1.1,!!s.m,C,null,{hi:on});
      else if(j===1){ sw(g,cxj,cyj,sz*1.1,!!s.a,C,null,{hi:on}); bolt(g,cxj+sz*0.75,cyj-sz*0.8,sz*0.5,s.a?C.accent:C.muted); }
      else if(j===2||j===3){ var pos=j===2?st.thv:st.mxv, kx=cxj, ky0=cyj+sz*0.9, ky=ky0-pos*sz*1.6; line(g,[[kx,ky0+sz*0.2],[kx,ky]],K.mix(C.panel,C.ink,0.5),2.2);
        g.save(); g.fillStyle=j===3?"#C8352B":"#2B2B30"; g.beginPath(); g.arc(kx,ky,sz*0.42,0,PI2); g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.4); g.lineWidth=1; g.stroke(); g.restore(); }
      else if(j===4){ ring(g,cxj,cyj,sz*0.7,K.mix(C.panel,C.ink,0.5),1.5); var ka=run===1?0.9:-0.2; line(g,[[cxj-Math.cos(ka)*sz*0.5,cyj-Math.sin(ka)*sz*0.5],[cxj+Math.cos(ka)*sz*0.5,cyj+Math.sin(ka)*sz*0.5]],C.ink,2.4); }
      else { K.dial(g,cxj,cyj+sz*0.2,sz*0.95,C,{min:0,max:1,v:st.oil,a0:200,a1:340,arcs:[[0.45,0.85,C.hyd]],major:0,minor:0,lab:function(){ return ""; }}); }
      if(on) K.ping(g,cxj,cyj,sz*1.1,t,C.accent);
      K.tx(g,lab[j],cxj,sy+sh-M.sm/2-2,{s:M.ph?8.5:M.sm,c:on?C.accent:C.muted,w:on?600:400,mw:cw-4}); }
    /* the step list (desktop) */
    if(!M.ph){ var items=[]; for(j=0;j<S.length;j++) items.push(S[j].t); steps(g,items,i,x1-lw2,x1,y0,Math.min(24,hA/Math.min(S.length,11)),C,M,{max:11}); } }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, onSet:onSet,
    eq:view==="servo"?[a("تدفق الوقود ∝ تدفق الهواء × فتحة الخليط","Fuel flow ∝ air flow × mixture opening")]:view==="nozzle"?[a("حرارة العادم EGT في ذروتها قرب الخليط الصحيح كيميائياً","EGT peaks near the chemically correct mixture"),a("وقود أقل في أسطوانة ← خليط أفقر ← تبتعد EGT عن بقية الأسطوانات","Less fuel in one cylinder → leaner → EGT moves away from the others")]:[],
    init:function(st){ st.pp=0; st.pf=0; st.wt=0; st.eg=[0.7,0.7,0.7,0.7,0.7,0.7]; st.kd=st.kd|0; st.i=st.i|0; st.ph=0; st.pa=0; st.wv=0; st.thv=0.1; st.mxv=0; st.oil=0; },
    calc:function(st){},
    step:function(st,dt){
      if(view==="pumps"){ var m=pModel(st); st.pp=ez(st.pp,m.p,dt,3); st.pf=ez(st.pf,m.f,dt,3); st.wt=m.warn?Math.min(1,st.wt+dt*0.25*st.mix/100):m.f>0&&st.run?Math.max(0,st.wt-dt*0.3):st.wt; }
      else if(view==="nozzle"){ var nm=nModel(st); for(var i=0;i<NC;i++) st.eg[i]=ez(st.eg[i],nm.E[i]+0.006*Math.sin(st.t*3+i*1.7),dt,2.5); }
      else if(view==="start"){ var S=FISEQ[st.kd|0], s=S[Math.min(st.i|0,S.length-1)]; st.ph+=dt; st.wv=ez(st.wv,s.w,dt,1.2); st.thv=ez(st.thv,s.th,dt,4); st.mxv=ez(st.mxv,s.x,dt,4);
        st.oil=ez(st.oil,s.c===2?0.65+0.03*Math.sin(st.t*5):0,dt,s.c===2?1.2:3); st.pa+=dt*(s.c===2?16:s.c===1?3.2:0); }
    },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(view==="servo") dServo(g,W,H,st,C,M); else if(view==="nozzle") dNozzle(g,W,H,st,C,M); else if(view==="start") dStart(g,W,H,st,C,M); else dPumps(g,W,H,st,C,M); },
    ro:function(st){
      if(view==="pumps"){ var m=pModel(st); return [[FI.src,m.src],[FI.press,nf(m.p*100)+" % · "+G.rel],[FI.flow,nf(m.f*100)+" % · "+G.rel],[G.state,m.msg]]; }
      if(view==="servo"){ var sm2=sModel(st); return [[FI.air,nf(sm2.air*100)+" % · "+G.rel],[FI.metered,nf(sm2.fuel*100)+" % · "+G.rel],[FI.distSt,sm2.cut?FI.cutC:G.open],[G.meaning,FI.follows]]; }
      if(view==="nozzle"){ var nm=nModel(st); return [[FI.odd,nm.sp<2?FI.even:String(nm.odd+1)],[FI.spread,nf(nm.sp)+" % · "+G.rel],[FI.nflow,nf(100-st.clog)+" %"],
        [FI.concl,nm.sp<2?FI.even:st.swap&&st.clog>0?FI.moved:FI.trySw]]; }
      var S=FISEQ[st.kd|0], i=Math.min(st.i|0,S.length-1); return [[FI.kind,FI.kinds[st.kd|0]],[G.step,(i+1)+" / "+S.length],[FI.item,S[i].t],[G.state,HF.poh]]; }
  };
};

/* =====================================================================================================================
   10. electrical — P={view:"bus"|"cb"|"diagram"|"starter"|"pilot"|"fail"}. System/battery voltage, alternator rating, the two
   breaker ratings and the standby endurance figures come from verified facts. Loads and battery capacity are generic sliders
   marked «مثال». The split master: ALT cannot be on without BAT. No product names: «الجهاز الاحتياطي الإلكتروني».
   ===================================================================================================================== */
var EL={capB:a("المولد والبطارية والنواقل","Alternator, battery and buses"),capC:a("قاطع الدائرة والأسلاك","Circuit breaker and wiring"),capD:a("تتبع دائرة في المخطط","Tracing a circuit on the diagram"),
 capS:a("دائرة بادئ التشغيل","The starter circuit"),capP:a("الكهرباء للطيار","Electrics for the pilot"),capF:a("تعطل المولد","Alternator failure"),
 batt:a("البطارية","Battery"),alt:a("المولد","Alternator"),acu:a("وحدة التحكم","Control unit"),main:a("الناقل الرئيسي","Main bus"),ess:a("الناقل الأساسي","Essential bus"),
 avb:a("ناقل الإلكترونيات","Avionics bus"),avs:a("مفتاح الإلكترونيات","Avionics switch"),master:a("المفتاح الرئيسي","Master switch"),lights:a("الأضواء","Lights"),
 pitot:a("تسخين البيتو","Pitot heat"),flaps:a("القلابات","Flaps"),pfd:a("شاشة الطيران","Flight display"),radio:a("الراديو","Radios"),
 cLoad:a("الحمل · مثال","Load · example"),tAlt:a("نصف ALT","ALT half"),tBat:a("نصف BAT","BAT half"),tAvn:a("الإلكترونيات","Avionics"),
 busV:a("جهد الناقل","Bus voltage"),altA:a("قدرة المولد","Alternator rating"),altI:a("تيار المولد","Alternator current"),batI:a("تيار البطارية","Battery current"),
 load:a("الحمل","Load"),dis:a("تفريغ","Discharging"),cover:a("المولد يغطي الحمل","The alternator covers the load"),over:a("الحمل أكبر من المولد: البطارية تساعد","Load above the alternator: the battery helps"),
 onBat:a("على البطارية وحدها","On the battery alone"),dead:a("لا كهرباء","No power"),interl:a("ALT لا يعمل بلا BAT","ALT cannot be on without BAT"),
 /* cb */
 cCir:a("الدائرة","Circuit"),cCur:a("التيار","Current"),tCh:a("سلك محتك بالهيكل","Wire chafed against structure"),reset:a("أعد القاطع","Reset the breaker"),
 cb:a("القاطع","Breaker"),wire:a("السلك","Wire"),hot:a("السلك يسخن","The wire heats up"),trip:a("يفصل: التيار أكبر من قيمته","Trips: current above its rating"),
 hold:a("لا يفصل","Holds"),short:a("قصر إلى الهيكل","Short to structure"),rule:a("اعرف السبب قبل الإعادة","Find the cause before a reset"),
 again:a("أعيد والعطل باقٍ: فصل مرة أخرى","Reset with the fault still there: tripped again"),bimet:a("شريط ثنائي المعدن","Bimetal strip"),verd:a("الحكم","Verdict"),
 never:a("لا تكبّر قيمة القاطع","Never fit a bigger breaker"),
 /* diagram */
 P:[a("الناقل","Bus"),a("بعد القاطع","After the breaker"),a("بعد المفتاح","After the switch"),a("موصل عنصر التسخين","Heater connector"),a("جهة الأرضي","Ground side")],
 F:[a("لا عطل","No fault"),a("القاطع مفصول","Breaker open"),a("المفتاح تالف","Switch faulty"),a("عنصر التسخين مقطوع","Heater element open"),a("الأرضي مفصول","Ground open")],
 cF:a("العطل","Fault"),tSw:a("مفتاح تسخين البيتو","Pitot heat switch"),probe:a("انقل المقياس","Move the meter"),at:a("القياس عند","Measured at"),read:a("القراءة","Reading"),
 cur:a("التيار","Current"),flows:a("يمر","Flowing"),none:a("لا يمر","None"),vOk:a("جهد موجود: ما قبلها سليم","Voltage present: everything before it is sound"),
 v0:a("لا جهد: العطل قبل هذه النقطة","No voltage: the fault is before this point"),gnd:a("الأرضي","Ground"),elem:a("عنصر التسخين","Heater element"),sw:a("المفتاح","Switch"),
 sym:a("الرموز","Symbols"),conn:a("موصل","Connector"),
 /* starter */
 key:a("المفتاح على START","Key at START"),tFire:a("المحرك اشتغل","Engine started"),tStuck:a("المرحّل عالق","Contactor stuck"),cBat:a("شحن البطارية %","Battery charge %"),
 cont:a("مرحّل البادئ","Starter contactor"),motor:a("البادئ","Starter motor"),ring:a("حلقة التروس","Ring gear"),pin:a("الترس الصغير","Pinion"),heavy:a("كابل غليظ","Heavy cable"),
 ctrl:a("تيار تحكم صغير","Small control current"),closed:a("مغلق","Closed"),opened:a("مفتوح","Open"),turn:a("يدور","Turning"),still:a("متوقف","Stopped"),
 eng:a("معشّق","Engaged"),rel:a("منفصل","Released"),stuckM:a("البادئ معشّق بعد التشغيل: أطفئ المحرك","Starter engaged after start: shut the engine down"),
 slow:a("دوران بطيء: افحص البطارية والأطراف أولاً","Slow cranking: check the battery and terminals first"),crank:a("البادئ يدير المحرك","The starter turns the engine"),
 relM:a("اشتغل المحرك: الترس ينفصل","The engine runs: the pinion releases"),idleM:a("المفتاح متروك: لا تيار في البادئ","Key released: no starter current"),gear:a("الترس","Pinion"),
 /* pilot */
 stby:a("البطارية الاحتياطية","Standby battery"),lowV:a("حد تنبيه الجهد","Low-voltage threshold"),ann:a("التنبيه","Alert"),lit:a("مضاء","On"),dark:a("مطفأ","Off"),
 /* fail */
 cCap:a("سعة البطارية · مثال","Battery capacity · example"),shed:a("اقطع حملاً","Shed a load"),tArm:a("البطارية الاحتياطية على ARM","Standby battery at ARM"),
 S:[a("الأضواء غير الضرورية","Unneeded lights"),a("تسخين البيتو إن لم يلزم","Pitot heat if not needed"),a("الأجهزة غير الضرورية","Non-essential equipment")],
 after:a("بعد التخفيف","After shedding"),lasts:a("البطارية الرئيسية تكفي","Main battery lasts"),stbyE:a("البطارية الاحتياطية للناقل الأساسي","Standby battery for the essential bus"),
 elec:a("الجهاز الاحتياطي الإلكتروني","Electronic standby instrument"),deliv:a("للمسلَّمة بعد","Delivered after"),dec:a("القرار","Decision"),land:a("اهبط حين يكون عملياً","Land when practical"),
 notArm:a("ليست على ARM: لا تعمل","Not at ARM: will not take over"),atLeast:a("على الأقل","At least"),minW:a("دقيقة","min"),
 fM:a("المولد معطل: البطارية تحمل الحمل وحدها","Alternator failed: the battery carries the load alone"),tl:a("الزمن","Time")};

/* shared bits */
function tbg(g,str,x,y,o,C){ var w=K.tw(g,str,o.s||10,o.w)+8, al=o.a||"center", lx=al==="left"?x-4:al==="right"?x-w+4:x-w/2; g.save(); g.fillStyle=C.panel; g.fillRect(lx,y-(o.s||10)*0.7,w,(o.s||10)*1.4); g.restore(); K.tx(g,str,x,y,o); }
function eWire(g,pts,on,cur,t,C,w,col){ line(g,pts,on?(col||K.mix(C.panel,C.accent,0.7)):K.mix(C.panel,C.ink,0.25),w||2); if(on&&cur>0.01) tokens(g,pts,t,Math.max(2,Math.round(plen(pts)[pts.length-1]/26)),Math.min(3.2,(w||2)*0.8+0.6),C.accent,10+cur*60); }
function eBatt(g,x,y,w,h,C,f,hi){ box(g,x,y,w,h,C,C.sys,{on:hi}); line(g,[[x+w*0.3,y-3],[x+w*0.3,y]],K.mix(C.panel,C.ink,0.6),3); line(g,[[x+w*0.7,y-3],[x+w*0.7,y]],K.mix(C.panel,C.ink,0.6),3);
  if(f!=null) bar(g,x+5,y+h-8,w-10,4,f,f<0.25?C.power:C.hyd,C); }
function eAlt(g,x,y,r,on,t,C,hi){ g.save(); g.fillStyle=K.mix(C.panel,C.sys,0.15); g.beginPath(); g.arc(x,y,r,0,PI2); g.fill(); g.strokeStyle=hi?C.accent:K.mix(C.panel,C.ink,0.45); g.lineWidth=hi?2:1.3; g.stroke();
  g.strokeStyle=on?C.accent:C.muted; g.lineWidth=1.6; g.beginPath(); for(var i=0;i<=16;i++){ var u=i/16, xx=x-r*0.55+u*r*1.1, yy=y+Math.sin(u*PI2+(on?t*6:0))*r*0.28; g[i?"lineTo":"moveTo"](xx,yy); } g.stroke(); g.restore(); }
function eGnd(g,x,y,s,C,col){ col=col||K.mix(C.panel,C.ink,0.6); line(g,[[x,y-s*0.5],[x,y]],col,1.6); for(var k=0;k<3;k++) line(g,[[x-s*(0.6-k*0.2),y+k*s*0.22],[x+s*(0.6-k*0.2),y+k*s*0.22]],col,1.6); }
function eCbSym(g,x,y,s,open,C,hi){ dot(g,x-s*0.6,y,2.2,K.mix(C.panel,C.ink,0.6)); dot(g,x+s*0.6,y,2.2,K.mix(C.panel,C.ink,0.6));
  g.save(); g.strokeStyle=hi?C.accent:open?C.power:K.mix(C.panel,C.ink,0.7); g.lineWidth=1.8; g.beginPath(); if(open){ g.moveTo(x-s*0.6,y); g.lineTo(x+s*0.4,y-s*0.7); } else g.arc(x,y+s*0.15,s*0.62,PI*1.12,PI*1.88); g.stroke(); g.restore(); }
function eSwSym(g,x,y,s,on,C,hi){ dot(g,x-s*0.6,y,2.2,K.mix(C.panel,C.ink,0.6)); dot(g,x+s*0.6,y,2.2,K.mix(C.panel,C.ink,0.6));
  line(g,[[x-s*0.6,y],on?[x+s*0.6,y-1]:[x+s*0.45,y-s*0.6]],hi?C.accent:K.mix(C.panel,C.ink,0.7),2); }
function eRes(g,x,y,s,C,glow,hi){ g.save(); g.strokeStyle=hi?C.accent:glow>0.05?K.mix(C.ink,C.power,cl(glow,0,1)):K.mix(C.panel,C.ink,0.7); g.lineWidth=1.8; g.beginPath(); g.moveTo(x-s,y);
  for(var k=0;k<6;k++) g.lineTo(x-s+s*(k+0.5)/3,y+(k%2?s*0.35:-s*0.35)); g.lineTo(x+s,y); g.stroke(); g.restore(); if(glow>0.05) dot(g,x,y,s*0.7,K.alpha(C.power,0.15*glow)); }

LAB.electrical=function(P){
  P=P||{}; var view=["bus","cb","diagram","starter","pilot","fail"].indexOf(P.view)>=0?P.view:"bus";
  var SYS=K.ft("elec.system"), BV=K.ft("elec.battery"), AR=K.num("elec.alternator"), ARt=K.ft("elec.alternator"), LV=K.ft("elec.low_volts"),
      CBF=K.num("cb.flaps"), CBP=K.num("cb.pitot_heat_nav3"), SB=K.num("elec.stby_batt_min"), GB=K.num("elec.gi275_batt_min"), GA=K.num("cockpit.gi275_after")!=null?String(K.num("cockpit.gi275_after")):null;
  var CBS=[{n:EL.flaps,r:CBF},{n:EL.pitot,r:CBP}];
  function amp(v){ return nf(v)+" A"; }
  var ctl=[], tog=[], pre=[], act=null, onSet=null;
  var inter=function(st,k){ if(k==="alt"&&st.alt) st.bat=true; if(k==="bat"&&!st.bat) st.alt=false; };
  if(view==="bus"||view==="pilot"){ ctl=[{k:"load",ar:EL.cLoad,min:0,max:80,step:5,v:30,f:amp}]; tog=[{k:"bat",ar:EL.tBat,v:true},{k:"alt",ar:EL.tAlt,v:true},{k:"avn",ar:EL.tAvn,v:true}]; onSet=inter; }
  else if(view==="cb"){ ctl=[{k:"cir",ar:EL.cCir,min:0,max:1,step:1,v:1,f:function(v){ return CBS[v|0].n; }},{k:"cur",ar:EL.cCur,min:0,max:200,step:5,v:60,f:function(v,st){ var r=CBS[(st&&st.cir)|0].r; return r?nf(r*v/100,1)+" A":nf(v)+" %"; }}];
    tog=[{k:"ch",ar:EL.tCh,v:false}]; act={ar:EL.reset,fn:function(st){ st.rs=(st.rs|0)+1; st.ht=0; st.pop=0; }}; onSet=function(st){ st.ht=0; st.pop=0; st.rs=0; }; }
  else if(view==="diagram"){ ctl=[{k:"fault",ar:EL.cF,min:0,max:4,step:1,v:3,f:function(v){ return EL.F[v|0]; }}]; tog=[{k:"sw",ar:EL.tSw,v:true}];
    act={ar:EL.probe,fn:function(st){ st.i=((st.i|0)+1)%5; }}; }
  else if(view==="starter"){ ctl=[{k:"chg",ar:EL.cBat,min:10,max:100,step:5,v:90,f:function(v){ return nf(v)+" %"; }}]; tog=[{k:"key",ar:EL.key,v:true},{k:"fire",ar:EL.tFire,v:false},{k:"stuck",ar:EL.tStuck,v:false}]; }
  else { ctl=[{k:"cap",ar:EL.cCap,min:10,max:40,step:1,v:24,f:function(v){ return nf(v)+" Ah"; }},{k:"load",ar:EL.cLoad,min:5,max:50,step:1,v:30,f:amp}]; tog=[{k:"arm",ar:EL.tArm,v:true}];
    act={ar:EL.shed,fn:function(st){ st.sh=Math.min(3,(st.sh|0)+1); }}; onSet=function(st,k){ if(k==="load"||k==="cap") st.sh=st.sh|0; }; }

  function eModel(st){ var bat=!!st.bat, alt=!!st.alt&&bat, ld=bat?st.load:0, ia=alt?(AR!=null?Math.min(AR,ld):ld):0, ib=bat?ia-ld:0;
    return {bat:bat,alt:alt,ld:ld,ia:ia,ib:ib,v:alt?SYS:bat?BV:null,low:bat&&!alt,over:alt&&AR!=null&&ld>AR}; }
  function eMsg(m){ return !m.bat?EL.dead:!m.alt?EL.onBat:m.over?EL.over:EL.cover; }

  /* ---------------- bus ---------------- */
  function dBus(g,W,H,st,C,M){ var t=st.t, m=eModel(st), hd=head(g,W,C,M,EL.capB,eMsg(m),{line:!m.bat?C.power:(!m.alt||m.over)?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, s=Math.max(9,Math.min(15,hA*0.07));
    var bw=Math.min(wd*0.2,90), bh=Math.max(22,hA*0.17), bx=x0, by=y0+hA*0.08, ax=x0+bw*0.35, ay=y0+hA*0.72, ar=Math.max(10,Math.min(hA*0.12,bw*0.3));
    var mx=x0+wd*0.34, mBy=y0+hA*0.2, eBy=y0+hA*0.52, aBy=y0+hA*0.84, bus0=x0+wd*0.44, cur=m.ld/80;
    /* buses */
    function busBar(y,on,lab){ g.save(); g.fillStyle=on?K.mix(C.panel,C.accent,0.55):K.surf(C,0.12); K.rr(g,bus0,y-3,x1-bus0,6,3); g.fill(); g.restore();
      K.tx(g,lab,x1,y-11,{s:M.sm,c:on?C.ink:C.muted,a:"right",w:600,mw:(x1-bus0)*0.5}); }
    var pw=m.bat;
    busBar(mBy,pw,EL.main); busBar(eBy,pw,EL.ess); busBar(aBy,pw&&st.avn,EL.avb);
    /* feeds */
    eWire(g,[[bus0+8,mBy],[bus0+8,eBy]],pw,cur*0.4,t,C,2);
    var asx=bus0+(x1-bus0)*0.12; eWire(g,[[asx,eBy],[asx,aBy-16]],pw,cur*0.3,t,C,2); eWire(g,[[asx,aBy-4],[asx,aBy]],pw&&st.avn,cur*0.3,t,C,2);
    sw(g,asx,aBy-10,8,st.avn,C,null,{}); if(!M.ph) K.tx(g,EL.avs,asx+10,aBy-10,{s:8.5,c:C.muted,a:"left",mw:wd*0.2});
    /* loads hanging on the buses */
    function ld(x,y,lab,on,solo){ line(g,[[x,y],[x,y+s*0.9]],on?K.mix(C.panel,C.accent,0.7):K.mix(C.panel,C.ink,0.25),1.6); if(on) tokens(g,[[x,y],[x,y+s*0.9]],t,2,1.8,C.accent,10+cur*40);
      var ls=Math.max(8.5,M.sm-1), lw2=solo?Math.min(Math.max(s*4.4,K.tw(g,lab,ls,400,false)+10),(x1-bus0)*0.6):Math.min(s*4.4,(x1-bus0)*0.3,lx[1]-lx[0]-6); box(g,x-lw2/2,y+s*0.9,lw2,s*1.1,C,C.sys,{on:on}); K.tx(g,lab,x,y+s*1.45,{s:ls,c:on?C.ink:C.muted,mw:lw2-4}); }
    /* three loads on the main bus, a box narrower than their spacing (a phone spreads them over more of the bus) */
    var lx=(M.ph?[0.28,0.57,0.86]:[0.35,0.6,0.85]).map(function(f){ return bus0+(x1-bus0)*f; });
    ld(lx[0],mBy,EL.lights,pw); ld(lx[1],mBy,EL.pitot,pw); ld(lx[2],mBy,EL.flaps,pw); ld(lx[1],eBy,EL.pfd,pw,true); ld(lx[1],aBy,EL.radio,pw&&st.avn,true);   /* alone on their bus: as wide as the label */
    /* battery → BAT half → main bus */
    eBatt(g,bx,by,bw,bh,C,null,m.ib<-0.01); K.tx(g,EL.batt,bx+bw/2,by+bh*0.4,{s:M.sm,c:C.ink,w:600,mw:bw-6}); if(BV) K.tx(g,BV,bx+bw/2,by+bh*0.75,{s:8.5,c:C.muted,m:true});
    var dis=m.ib<-0.01, bpath=[[bx+bw,by+bh/2],[mx-10,by+bh/2],[mx-10,mBy],[bus0,mBy]];
    line(g,bpath,m.bat?K.mix(C.panel,C.accent,0.7):K.mix(C.panel,C.ink,0.25),2.4); if(dis) tokens(g,bpath,t,5,2.6,C.power,10+(-m.ib)*1.2);
    /* alternator → control unit → main bus */
    eAlt(g,ax,ay,ar,m.alt,t,C,m.alt); K.tx(g,EL.alt,ax,ay+ar+9,{s:M.sm,c:m.alt?C.ink:C.muted,w:600}); if(ARt&&!M.ph) K.tx(g,ARt,ax,ay-ar-8,{s:8.5,c:C.muted,m:true});
    /* the control unit box is as wide as its label (up to the wire that climbs to the bus) */
    var ux=M.ph?ax+ar+8:x0+bw*0.95, uw=Math.min(Math.max(34,bw*0.62,K.tw(g,EL.acu,8.5,500,false)+10),mx+6-ux), uh=Math.max(16,hA*0.1); box(g,ux,ay-uh/2,uw,uh,C,C.sys,{on:m.alt,t:EL.acu,s:8.5});
    line(g,[[ax+ar,ay],[ux,ay]],m.alt?K.mix(C.panel,C.accent,0.7):K.mix(C.panel,C.ink,0.25),2.4);
    var apath=[[ux+uw,ay],[mx+10,ay],[mx+10,mBy],[bus0,mBy]]; line(g,apath,m.alt?K.mix(C.panel,C.accent,0.7):K.mix(C.panel,C.ink,0.25),2.4); if(m.alt&&m.ia>0) tokens(g,apath,t,6,2.6,C.accent,10+m.ia*1.2);
    /* master switch: split rocker */
    var rw=Math.max(36,Math.min(46,wd*0.07)), rh2=rw*0.95, rx=mx-rw/2, ry=y0+hA*0.36;
    g.save(); g.fillStyle=K.surf(C,0.14); K.rr(g,rx-3,ry-3,rw+6,rh2+6,5); g.fill(); g.restore();
    function half(x,on,lab){ g.save(); g.fillStyle=on?C.ink:K.mix(C.panel,C.ink,0.35); K.rr(g,x,on?ry:ry+rh2*0.35,rw/2-1,rh2*0.65,3); g.fill(); g.restore();
      K.tx(g,lab,x+rw/4,(on?ry:ry+rh2*0.35)+rh2*0.32,{s:8.5,c:on?C.panel:C.muted,w:700,m:true}); }
    half(rx,m.alt,"ALT"); half(rx+rw/2+1,m.bat,"BAT");
    tbg(g,EL.master,mx,ry+rh2+10,{s:M.sm,c:C.muted,mw:wd*0.2},C); if(!M.ph) tbg(g,EL.interl,mx,ry+rh2+10+M.sm+4,{s:8.5,c:C.muted,mw:wd*0.22},C); }

  /* ---------------- pilot ---------------- */
  function dPilot(g,W,H,st,C,M){ var t=st.t, m=eModel(st), hd=head(g,W,C,M,EL.capP,eMsg(m),{line:!m.bat?C.power:m.low?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0;
    /* switch panel on the left */
    var pw=wd*0.42, ph=hA, sx=x0+pw*0.18, sy=y0+ph*0.4, ss=Math.max(12,Math.min(22,ph*0.16));
    panel(g,x0,y0,pw,ph,C,0.05);
    var rw=ss*2.2, rh=ss*2.4, rx=sx-rw/2+ss*0.6, ry=sy-rh/2;
    g.save(); g.fillStyle="#C8352B"; K.rr(g,rx-2,ry-2,rw+4,rh+4,5); g.fill(); g.restore();
    function half(x,on,lab){ g.save(); g.fillStyle=on?"#EDEDED":"#9A9A9A"; K.rr(g,x,on?ry:ry+rh*0.3,rw/2-1,rh*0.7,3); g.fill(); g.restore(); K.tx(g,lab,x+rw/4,(on?ry:ry+rh*0.3)+rh*0.35,{s:8.5,c:"#222",w:700,m:true}); }
    /* the master and avionics names share one row under the switches, the standby battery's (it spans both) a full row below */
    var lr1=ry+rh+10, lr2=lr1+M.sm+5;
    half(rx,m.alt,"ALT"); half(rx+rw/2+1,m.bat,"BAT"); K.tx(g,EL.master,rx+rw/2,lr1,{s:M.sm,c:C.muted,mw:pw*0.45});
    var s2x=x0+pw*0.62, s3x=x0+pw*0.85;
    sw(g,s2x,sy,ss,true,C,null,{}); K.tx(g,"ARM",s2x,sy-ss*0.95-6,{s:8.5,c:C.muted,m:true}); K.tx(g,EL.stby,s2x,lr2,{s:Math.max(8.5,M.sm-1),c:C.muted,mw:pw*0.5});
    sw(g,s3x,sy,ss,st.avn,C,null,{hi:false}); K.tx(g,EL.tAvn,s3x,lr1,{s:Math.max(8.5,M.sm-1),c:C.muted,mw:pw*0.3});
    var gx2=x0+pw*0.5, gy2=y0+ph*0.86, gr2=Math.max(8,Math.min(14,ph*0.08)); eWire(g,[[gx2-gr2,gy2],[rx+rw*0.25,gy2],[rx+rw*0.25,ry+rh+M.sm+16]],m.alt,m.ia/60,t,C,2); eAlt(g,gx2,gy2,gr2,m.alt,t,C,m.alt); K.tx(g,EL.alt,gx2+gr2+6,gy2,{s:Math.max(8.5,M.sm-1),c:m.alt?C.ink:C.muted,a:"left",mw:pw*0.4});
    /* electrical readout screen on the right */
    var dx=x0+pw+wd*0.04, dw=x1-dx, dh=Math.min(hA,dw*0.75), dy=y0+(hA-dh)/2;
    g.save(); g.fillStyle="#0E1216"; K.rr(g,dx,dy,dw,dh,8); g.fill(); g.restore();
    var rows=[["M BUS",m.v||"—",m.low?"#F2C14E":"#7FE0A0"],["E BUS",m.v||"—",m.low?"#F2C14E":"#7FE0A0"],["M BATT",m.bat?(m.ib>0.01?"+":"")+nf(m.ib)+" A":"—",m.ib<-0.01?"#F2C14E":"#7FE0A0"],["ALT",m.alt?nf(m.ia)+" A":"—","#C9D3DC"]];
    var rhh=dh/(rows.length+2), fs=Math.max(9,Math.min(14,rhh*0.5));
    for(var i=0;i<rows.length;i++){ var yy=dy+rhh*(i+1); K.tx(g,rows[i][0],dx+10,yy,{s:fs,c:"#9FB0BF",a:"left",m:true}); K.tx(g,rows[i][1],dx+dw-10,yy,{s:fs,c:rows[i][2],a:"right",m:true,w:700}); }
    var ay=dy+rhh*(rows.length+1), flash=md(t,1)<0.6;
    if(m.low){ g.save(); g.fillStyle=flash?"#F2C14E":"#5A4A1E"; K.rr(g,dx+10,ay-rhh*0.35,dw-20,rhh*0.7,4); g.fill(); g.restore(); K.tx(g,"LOW VOLTS",dx+dw/2,ay,{s:fs,c:"#111",w:700,m:true}); }
    else K.tx(g,LV?"LOW VOLTS < "+LV:"LOW VOLTS",dx+dw/2,ay,{s:Math.max(8.5,fs-2),c:"#556270",m:true});
    if(!m.bat) redX(g,dx,dy,dw,dh,C); }

  /* ---------------- fail ---------------- */
  var SHF=[1,0.75,0.55,0.42];
  function fModel(st){ var ld=st.load*SHF[st.sh|0], min=st.cap/ld*60; return {ld:ld,min:min}; }
  function dFail(g,W,H,st,C,M){ var t=st.t, f=fModel(st), hd=head(g,W,C,M,EL.capF,EL.fM,{line:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, i;
    /* the shed list (right, RTL) */
    var lw=wd*(M.ph?0.46:0.36), lx1=x1, rh=Math.min(26,hA*0.14);
    K.tx(g,EL.shed+" · "+G.ex,lx1,y0+M.sm/2,{s:M.sm,c:C.muted,a:"right",mw:lw});
    for(i=0;i<EL.S.length;i++){ var yy=y0+M.sm+8+rh*(i+0.5), off=i<(st.sh|0); g.save(); g.fillStyle=off?K.surf(C,0.04):K.alpha(C.accent,0.1); K.rr(g,lx1-lw,yy-rh/2+2,lw,rh-4,5); g.fill(); g.restore();
      sw(g,lx1-10,yy,Math.min(9,rh*0.32),!off,C,null,{}); K.tx(g,EL.S[i],lx1-22,yy,{s:M.sm,c:off?C.muted:C.ink,a:"right",mw:lw-30});
      if(off) line(g,[[lx1-22-Math.min(lw-30,K.tw(g,EL.S[i],M.sm)),yy],[lx1-22,yy]],K.alpha(C.muted,0.7),1); }
    /* battery gauge draining on the left */
    var gx=x0, gw=wd-lw-wd*0.06, gy=y0+2, gh=hA*0.42, bx=gx+gw*0.02, bww=Math.min(gw*0.32,90), bhh=gh*0.8;
    eBatt(g,bx,gy+gh*0.12,bww,bhh,C,null,true); var lvl=1-md(t*0.08,1)*0.6; g.save(); g.fillStyle=K.alpha(lvl<0.5?C.power:C.hyd,0.55); K.rr(g,bx+4,gy+gh*0.12+bhh*(1-lvl)+4,bww-8,bhh*lvl-8,3); g.fill(); g.restore();
    K.tx(g,EL.batt,bx+bww/2,gy+gh*0.12+bhh+9,{s:M.sm,c:C.muted,mw:bww*1.3});
    eAlt(g,bx+bww+gw*0.2,gy+gh*0.55,Math.min(gh*0.3,22),false,t,C,false); redX(g,bx+bww+gw*0.2-14,gy+gh*0.55-14,28,28,C);
    K.tx(g,EL.alt,bx+bww+gw*0.2,gy+gh*0.55+Math.min(gh*0.3,22)+9,{s:M.sm,c:C.power,mw:gw*0.3});
    /* timeline: main battery (example) then standby battery (verified at least), electronic standby (verified at least) */
    var ty=y0+hA*0.6, tx0=x0, tx1=x1, tw=tx1-tx0, maxM=Math.max(f.min+(SB||0),(GB||0))*1.08+10, sc=tw/maxM, bh=Math.max(8,hA*0.07);
    function seg(x,w,y,col,lab,dash,up){ g.save(); g.fillStyle=col; K.rr(g,x,y,Math.max(2,w),bh,3); g.fill(); if(dash){ g.setLineDash([3,3]); g.strokeStyle=K.mix(C.panel,C.ink,0.5); g.lineWidth=1; g.stroke(); } g.restore();
      /* the label ends where its bar ends; one too long for the room left of that point starts at the left edge instead */
      var ls=Math.max(8.5,M.sm-1), ra=Math.min(x1,x+w), fit=K.tw(g,lab,ls,400,false)<=ra-x0;
      K.tx(g,lab,fit?ra:x0,up?y-M.sm/2-3:y+bh+M.sm/2+3,{s:ls,c:C.muted,a:fit?"right":"left",mw:fit?Math.max(30,ra-x0):x1-x0}); }
    /* RTL timeline: time runs from the right edge to the left */
    var wM=f.min*sc, wS=(SB||0)*sc; seg(tx1-wM,wM,ty,K.mix(C.panel,C.sys,0.6),nf(f.min)+" "+EL.minW+" · "+G.ex,false);
    if(SB!=null) seg(tx1-wM-wS,wS,ty,st.arm?K.mix(C.panel,C.hyd,0.6):K.surf(C,0.1),st.arm?"≥ "+K.ft("elec.stby_batt_min"):EL.notArm,!st.arm,true);
    if(GB!=null){ var wG=GB*sc; seg(tx1-wG,wG,ty+bh+M.sm+12,K.mix(C.panel,C.ctrl,0.5),EL.elec+" · ≥ "+K.ft("elec.gi275_batt_min"),false); }
    var cu=md(t*0.12,1), cx2=tx1-cu*Math.min(tw,(f.min+(st.arm?(SB||0):0))*sc); line(g,[[cx2,ty-6],[cx2,ty+bh+4]],C.accent,2); dot(g,cx2,ty-6,3,C.accent);
    K.arrow(g,x0+22,ty+bh/2,x0+2,ty+bh/2,C.muted,1.2,5);
    if(GA&&!M.ph){ var dy2=ty+bh*2+M.sm*2+18; K.tx(g,GA,x0,dy2,{s:8.5,c:C.muted,a:"left",m:true}); K.tx(g,EL.deliv,x0+K.tw(g,GA,8.5,400,true)+6,dy2,{s:8.5,c:C.muted,a:"left"}); } }

  /* ---------------- cb ---------------- */
  function cbModel(st){ var c=CBS[st.cir|0], r=c.r, rel=st.ch?3:st.cur/100, I=r!=null?r*rel:null; return {c:c,r:r,rel:rel,I:I,trip:rel>1}; }
  function dCb(g,W,H,st,C,M){ var t=st.t, m=cbModel(st), popped=st.pop>0.5, msg=m.trip?(st.rs>0?EL.again:EL.trip):EL.hold;
    var hd=head(g,W,C,M,EL.capC,msg,{line:m.trip?C.power:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0;
    var wy=y0+hA*0.36, bx=x0+wd*0.62, flow=!popped, heat=cl(st.ht,0,1);
    /* bus on the right (RTL start), breaker, wire to the load on the left */
    g.save(); g.fillStyle=K.mix(C.panel,C.accent,0.55); K.rr(g,x1-8,wy-hA*0.2,8,hA*0.4,3); g.fill(); g.restore(); K.tx(g,EL.main,x1-12,wy-hA*0.2-8,{s:M.sm,c:C.muted,a:"right",mw:wd*0.3});
    var wcol=K.mix(K.mix(C.panel,C.ink,0.55),C.power,heat*0.9);
    line(g,[[x1-8,wy],[bx+22,wy]],K.mix(C.panel,C.accent,0.7),3);
    line(g,[[bx-22,wy],[x0+wd*0.12,wy]],wcol,3+heat*2); if(heat>0.3){ for(var k=0;k<3;k++){ var u=md(t*0.6+k/3,1); line(g,[[x0+wd*(0.2+k*0.12),wy-6-u*12],[x0+wd*(0.21+k*0.12),wy-10-u*12]],K.alpha(C.power,0.5*(1-u)*heat),1.4); } }
    if(flow&&m.rel>0.01){ tokens(g,[[x1-8,wy],[x0+wd*0.12,wy]],t,8,2.4,C.accent,10+m.rel*40); }
    /* load */
    var lx=x0+wd*0.08; eRes(g,lx,wy+16,12,C,flow?Math.min(1,m.rel):0,false); line(g,[[x0+wd*0.12,wy],[lx+12,wy],[lx+12,wy+16]],wcol,2); eGnd(g,lx-12,wy+30,8,C); line(g,[[lx-12,wy+16],[lx-12,wy+22]],K.mix(C.panel,C.ink,0.5),1.6);
    K.tx(g,m.c.n,lx,wy+50,{s:M.sm,c:C.muted,mw:wd*0.2});
    /* breaker body with the bimetal and the button */
    var bw=44, bh=Math.max(36,hA*0.3); box(g,bx-bw/2,wy-bh/2,bw,bh,C,C.sys,{on:m.trip});
    var bend=heat*10; g.save(); g.strokeStyle=K.mix("#B87333","#C0C0C0",0.4); g.lineWidth=3; g.beginPath(); g.moveTo(bx-bw*0.3,wy+bh*0.3); g.quadraticCurveTo(bx-bw*0.3+bend,wy,bx-bw*0.3+bend*0.6,wy-bh*0.3); g.stroke(); g.restore();
    var bt=popped?bh*0.3:0; g.save(); g.fillStyle=popped?"#EDEDED":K.mix(C.panel,C.ink,0.6); K.rr(g,bx-7,wy-bh/2-8-bt,14,10+bt,3); g.fill(); g.restore();
    if(popped&&!M.ph) K.tx(g,"⇧",bx+14,wy-bh/2-6-bt,{s:10,c:C.power});
    K.tx(g,EL.cb+(m.r!=null?" · "+K.ft(st.cir|0?"cb.pitot_heat_nav3":"cb.flaps"):""),bx,wy+bh/2+10,{s:M.sm,c:C.ink,w:600,mw:wd*0.3});
    if(!M.ph) K.tx(g,EL.bimet,bx-bw/2-6,wy+bh*0.2,{s:8.5,c:C.muted,a:"right",mw:wd*0.18});
    /* chafe point */
    var chx=x0+wd*0.35; if(st.ch){ g.save(); g.fillStyle=K.surf(C,0.2); g.fillRect(chx-14,wy+3,28,10); g.restore(); if(!popped) spark(g,chx,wy+2,9,C,0.6+0.4*Math.sin(t*20)); K.tx(g,EL.short,chx,wy+24,{s:M.sm,c:C.power,mw:wd*0.25}); }
    /* inspection reminders */
    var iy=y0+hA*0.8; K.plate(g,EL.rule,x0+wd*0.3,iy,C,{s:M.sm,line:C.accent,box:[x0,x1]}); if(!M.ph) K.plate(g,EL.never,x0+wd*0.74,iy,C,{s:M.sm,line:C.line,box:[x0,x1]}); }

  /* ---------------- diagram ---------------- */
  function dVolt(st,i){ var f=st.fault|0; if(!st.sw&&f!==1&&f!==2) return i<=1; if(f===1) return i===0; if(f===2||!st.sw) return i<=1; if(f===3) return i<=3; if(f===4) return true; return i<=3; }
  function dFlow(st){ return st.sw&&(st.fault|0)===0; }
  function dDiag(g,W,H,st,C,M){ var t=st.t, i=st.i|0, v=dVolt(st,i), fl=dFlow(st), hd=head(g,W,C,M,EL.capD,EL.at+" · "+EL.P[i]+" · "+(v?(SYS||"V"):"0 V"),{line:v?C.hyd:C.power});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, lg=M.ph?0:Math.min(40,hA*0.2), hB=hA-lg;
    var top=y0+hB*0.22, bot=y0+hB*0.78, xr=x1-wd*0.08, xl=x0+wd*0.1, s=Math.max(10,Math.min(16,hB*0.08));
    var P5=[[xr,top],[xr-(xr-xl)*0.3,top],[xr-(xr-xl)*0.62,top],[xl,top+(bot-top)*0.35],[xl,bot]];
    /* wire loop: bus → breaker → switch → heater → ground */
    var cbx=(P5[0][0]+P5[1][0])/2, swx=(P5[1][0]+P5[2][0])/2, f=st.fault|0;
    var segs=[[P5[0],[cbx+s*0.6,top]],[[cbx-s*0.6,top],P5[1],[swx+s*0.6,top]],[[swx-s*0.6,top],P5[2],[xl,top],P5[3]],[P5[3],[xl,top+(bot-top)*0.45]],[[xl,top+(bot-top)*0.75],P5[4]]];
    for(var k=0;k<segs.length;k++){ var on=dVolt(st,Math.min(k,4)); line(g,segs[k],on?K.mix(C.panel,C.accent,0.75):K.mix(C.panel,C.ink,0.3),2.2); if(fl) tokens(g,segs[k],t,3,2,C.accent,30); }
    g.save(); g.fillStyle=K.mix(C.panel,C.accent,0.55); K.rr(g,xr,top-hB*0.12,7,hB*0.24,3); g.fill(); g.restore();
    eCbSym(g,cbx,top,s,f===1,C,i<=1); eSwSym(g,swx,top,s,st.sw&&f!==2,C,i===1||i===2); if(f===2) redX(g,swx-s*0.7,top-s*0.7,s*1.4,s*1.2,C);
    eRes(g,xl,top+(bot-top)*0.6,s*0.9,C,fl?0.9:0,false); if(f===3) redX(g,xl-s*0.8,top+(bot-top)*0.6-s*0.6,s*1.6,s*1.2,C);
    eGnd(g,xl,bot+s*0.5,s*0.7,C,f===4?C.power:null); if(f===4) redX(g,xl-s*0.7,bot-s*0.2,s*1.4,s*1.3,C);
    dot(g,P5[3][0],P5[3][1],3,K.mix(C.panel,C.ink,0.7));
    /* labels */
    K.tx(g,SYS?EL.P[0]+" · "+SYS:EL.P[0],xr-2,top-hB*0.12-8,{s:M.sm,c:C.muted,a:"right",mw:wd*0.4});
    K.tx(g,EL.cb+(CBP!=null?" · "+K.ft("cb.pitot_heat_nav3"):""),cbx,top+s+8,{s:M.sm,c:C.muted,mw:wd*0.22}); K.tx(g,EL.sw,swx,top+s+8,{s:M.sm,c:C.muted,mw:wd*0.2});
    K.tx(g,EL.elem,xl+s*1.4,top+(bot-top)*0.6,{s:M.sm,c:C.muted,a:"left",mw:wd*0.3}); K.tx(g,EL.gnd,xl+s*1.4,bot+s*0.6,{s:M.sm,c:C.muted,a:"left",mw:wd*0.25});
    /* the meter probe at point i */
    var px=P5[i][0], py=P5[i][1], mxm=Math.min(x1-50,Math.max(x0+60,px+(i>=3?wd*0.28:-wd*0.05))), mym=y0+hB*(i>=3?0.55:0.5);
    line(g,[[px,py],[mxm,mym]],C.power,1.4,[4,3]); K.ping(g,px,py,8,t,v?C.hyd:C.power); dot(g,px,py,3.5,C.power);
    var mw=Math.min(96,wd*0.26), mh=34; g.save(); g.fillStyle="#2A2E33"; K.rr(g,mxm-mw/2,mym-mh/2,mw,mh,6); g.fill(); g.fillStyle="#C9E6C9"; K.rr(g,mxm-mw/2+5,mym-mh/2+5,mw-10,mh-10,3); g.fill(); g.restore();
    K.tx(g,v?(SYS||"V"):"0 V",mxm,mym,{s:Math.max(9,M.fs),c:"#1E2A1E",w:700,m:true,mw:mw-12});
    /* legend of symbols (desktop) */
    if(lg>0){ var ly=y0+hA-lg/2, items=[[EL.batt,0],[EL.gnd,1],[EL.cb,2],[EL.sw,3],[EL.elem,4],[EL.conn,5]], cw=wd/items.length;
      K.tx(g,EL.sym,x1,ly-lg/2-2,{s:8.5,c:C.muted,a:"right"});
      for(k=0;k<items.length;k++){ var cxk=x1-cw*(k+0.5), sy2=ly-4, ks=8;
        if(k===0){ line(g,[[cxk-3,sy2-7],[cxk-3,sy2+7]],C.ink,1.6); line(g,[[cxk+3,sy2-4],[cxk+3,sy2+4]],C.ink,2.6); }
        else if(k===1) eGnd(g,cxk,sy2,ks,C); else if(k===2) eCbSym(g,cxk,sy2+3,ks,false,C,false); else if(k===3) eSwSym(g,cxk,sy2+3,ks,false,C,false); else if(k===4) eRes(g,cxk,sy2,ks,C,0,false);
        else { ring(g,cxk-4,sy2,3,C.ink,1.2); ring(g,cxk+4,sy2,3,C.ink,1.2); }
        K.tx(g,items[k][0],cxk,ly+12,{s:8.5,c:C.muted,mw:cw-4}); } } }

  /* ---------------- starter ---------------- */
  function sModel(st){ var cls=st.key||st.stuck, spin=cls&&st.chg>15, slow=spin&&st.chg<45&&!st.fire, eng=spin&&(!st.fire||st.stuck), msg;
    if(st.fire&&st.stuck) msg=EL.stuckM; else if(st.fire) msg=EL.relM; else if(!cls) msg=EL.idleM; else if(slow) msg=EL.slow; else msg=EL.crank;
    return {cls:cls,spin:spin,slow:slow,eng:eng,msg:msg,bad:st.fire&&st.stuck}; }
  function dStarter(g,W,H,st,C,M){ var t=st.t, m=sModel(st), hd=head(g,W,C,M,EL.capS,m.msg,{line:m.bad?C.power:m.slow?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0;
    /* battery (right, RTL start), contactor in the middle, starter and ring gear on the left */
    var bw=Math.min(wd*0.16,80), bh=Math.max(22,hA*0.2), bx=x1-bw, by=y0+hA*0.45, cx=x0+wd*0.55, cy=by+bh/2, cw=Math.max(40,wd*0.12), ch=Math.max(24,hA*0.18);
    eBatt(g,bx,by,bw,bh,C,st.chg/100,false); K.tx(g,EL.batt,bx+bw/2,by+bh*0.4,{s:M.sm,c:C.ink,w:600,mw:bw-6}); if(BV) K.tx(g,BV,bx+bw/2,by+bh+9,{s:8.5,c:C.muted,m:true});
    /* heavy cable battery → contactor → starter */
    var mxs=x0+wd*0.26, mys=cy, hp1=[[bx,cy],[cx+cw/2,cy]], hp2=[[cx-cw/2,cy],[mxs+20,mys]], I=m.spin?(m.slow?0.4:1):0;
    line(g,hp1,K.mix(C.panel,C.ink,0.6),6); line(g,hp2,m.cls?K.mix(C.panel,C.ink,0.6):K.mix(C.panel,C.ink,0.3),6);
    if(I>0){ tokens(g,hp1,t,6,3.2,C.accent,15+I*40); tokens(g,hp2,t,5,3.2,C.accent,15+I*40); }
    K.tx(g,EL.heavy,(bx+cx+cw/2)/2,cy+12,{s:M.sm,c:C.muted,mw:(bx-cx)*0.8});
    /* contactor */
    box(g,cx-cw/2,cy-ch/2,cw,ch,C,C.sys,{on:m.cls}); var ca=m.cls?0:-0.5; line(g,[[cx-cw*0.3,cy+ch*0.1],[cx+cw*0.3*Math.cos(ca),cy+ch*0.1+cw*0.3*Math.sin(ca)]],m.bad?C.power:C.ink,2.4);
    for(var k=0;k<4;k++) line(g,[[cx-cw*0.25+k*cw*0.16,cy-ch*0.35],[cx-cw*0.25+k*cw*0.16,cy-ch*0.1]],K.mix(C.panel,C.accent,m.cls?0.8:0.3),1.6);
    K.tx(g,EL.cont,cx,cy+ch/2+10,{s:M.sm,c:m.bad?C.power:C.muted,w:600,mw:wd*0.28});
    /* key and the small control wire */
    var kx=cx, ky=y0+hA*0.08, kr=Math.max(9,Math.min(14,hA*0.07)); ring(g,kx,ky+kr,kr,K.mix(C.panel,C.ink,0.5),1.5); var kan=st.key?0.8:-0.3;
    line(g,[[kx-Math.cos(kan)*kr*0.7,ky+kr-Math.sin(kan)*kr*0.7],[kx+Math.cos(kan)*kr*0.7,ky+kr+Math.sin(kan)*kr*0.7]],C.ink,2.6); K.tx(g,"START",kx+kr+6,ky+kr,{s:8.5,c:st.key?C.accent:C.muted,a:"left",m:true,w:700});
    eWire(g,[[kx,ky+kr*2],[kx,cy-ch/2]],st.key,0.2,t,C,1.2); if(!M.ph) K.tx(g,EL.ctrl,kx-6,(ky+kr*2+cy-ch/2)/2,{s:8.5,c:C.muted,a:"right",mw:wd*0.25});
    /* starter motor with the pinion and the ring gear */
    var mr=Math.max(12,Math.min(hA*0.14,wd*0.06)); box(g,mxs-mr*0.2,mys-mr,mr*2.2,mr*2,C,C.sys,{on:m.spin}); K.tx(g,EL.motor,mxs+mr*0.9,mys+mr+10,{s:M.sm,c:C.muted,mw:wd*0.2});
    var gR=Math.max(24,Math.min(hA*0.36,wd*0.16)), pinE=mxs-mr*0.2-14, pinX=pinE+(1-st.pin)*9, gyc=mys-gR*0.45, gx=pinE-Math.sqrt(Math.pow(gR+5,2)-Math.pow(gR*0.45,2));
    g.save(); g.translate(gx,gyc); g.rotate(st.ga); g.fillStyle=K.mix(C.panel,C.ink,0.25); g.fill(gearPath(gR,40)); g.restore(); K.tx(g,EL.ring,Math.max(x0+2,gx+gR*0.25),Math.max(y0+M.sm,gyc-gR-8),{s:M.sm,c:C.muted,a:"left",mw:wd*0.25});
    line(g,[[mxs-mr*0.2,mys],[pinX,mys]],K.mix(C.panel,C.ink,0.6),3);
    g.save(); g.translate(pinX,mys); g.rotate(st.pa); g.fillStyle=st.pin>0.5?C.accent:K.mix(C.panel,C.ink,0.55); g.fill(gearPath(7,9)); g.restore();
    if(m.bad) K.ping(g,pinX,mys,12,t,C.power); }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, onSet:onSet,
    eq:view==="bus"||view==="pilot"?["I_batt = I_alt − I_load","P = V · I"]:view==="fail"?[a("زمن التشغيل (h) = السعة (Ah، مثال) ÷ الحمل (A)","Endurance (h) = capacity (Ah, example) ÷ load (A)")]:view==="cb"?[a("الحرارة في السلك ∝ I² · R · t","Heat in the wire ∝ I² · R · t")]:view==="diagram"?["V = I · R"]:[],
    init:function(st){ st.ht=0; st.pop=0; st.rs=0; st.i=st.i|0; st.sh=0; st.pin=0; st.pa=0; st.ga=0; },
    calc:function(st){},
    step:function(st,dt){
      if(view==="cb"){ var m=cbModel(st); if(st.pop<0.5){ st.ht=Math.max(0,st.ht+dt*(m.rel*m.rel-0.6)*(st.ch?2.2:0.7)); if(st.ht>=1&&m.trip) st.pop=1; if(!m.trip) st.ht=Math.min(st.ht,0.75); } else st.ht=Math.max(0,st.ht-dt*0.3); }
      else if(view==="starter"){ var sm2=sModel(st); st.pin=ez(st.pin,sm2.eng?1:0,dt,5); var sp=sm2.spin?(sm2.slow?2:6):0; st.pa+=dt*(st.fire?(st.stuck?12:0):sp*4);
        st.ga+=dt*(st.fire?2.2:(st.pin>0.5?sp*0.5:0)); }
    },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(view==="cb") dCb(g,W,H,st,C,M); else if(view==="diagram") dDiag(g,W,H,st,C,M); else if(view==="starter") dStarter(g,W,H,st,C,M);
      else if(view==="pilot") dPilot(g,W,H,st,C,M); else if(view==="fail") dFail(g,W,H,st,C,M); else dBus(g,W,H,st,C,M); },
    ro:function(st){
      if(view==="bus"||view==="pilot"){ var m=eModel(st), r=[[EL.busV,m.v||EL.dead],[EL.batI,m.bat?(m.ib<-0.01?amp(m.ib)+" · "+EL.dis:amp(0)):"—"]];
        if(view==="bus"){ r.push([EL.altI,m.alt?amp(m.ia):"—"]); if(ARt) r.push([EL.altA,ARt]); r.push([EL.load,amp(m.ld)+" · "+G.ex]); }
        else { if(LV) r.push([EL.lowV,LV]); r.push([EL.ann,m.low?EL.lit:EL.dark]); r.push([EL.avb,m.bat&&st.avn?G.on:G.off]); }
        return r; }
      if(view==="cb"){ var c=cbModel(st); return [[EL.cb,c.r!=null?K.ft(st.cir|0?"cb.pitot_heat_nav3":"cb.flaps"):"—"],[EL.cCur,c.I!=null?nf(c.I,1)+" A":nf(c.rel*100)+" %"],[EL.verd,c.trip?EL.trip:EL.hold],[G.meaning,EL.rule]]; }
      if(view==="diagram"){ var i=st.i|0, v=dVolt(st,i); return [[EL.at,EL.P[i]],[EL.read,v?(SYS||"V"):"0 V"],[EL.cur,dFlow(st)?EL.flows:EL.none],[G.meaning,v?EL.vOk:EL.v0]]; }
      if(view==="starter"){ var s=sModel(st); return [[EL.cont,s.cls?EL.closed:EL.opened],[EL.motor,s.spin?EL.turn:EL.still],[EL.gear,s.eng?EL.eng:EL.rel],[G.state,s.msg]]; }
      var f=fModel(st), rr=[[EL.after,nf(f.ld,1)+" A · "+G.ex],[EL.lasts,nf(f.min)+" "+EL.minW+" · "+G.ex]];
      if(SB!=null) rr.push([EL.stbyE,st.arm?EL.atLeast+" · "+K.ft("elec.stby_batt_min"):EL.notArm]);
      if(GB!=null) rr.push([EL.elec,EL.atLeast+" · "+K.ft("elec.gi275_batt_min")]); if(GB!=null&&GA) rr.push([EL.deliv,GA]);
      if(rr.length<6) rr.push([EL.dec,EL.land]); return rr; }
  };
};

/* =====================================================================================================================
   11. instruments — P={inst:"asi"|"leak"|"vacuum"|"pitot"|"press"|"ahrs"|"alt"}. Arcs, red line, VNO, VFE, the normal suction band,
   the low-vacuum alert, the VSI lag and the heading realignment interval come from verified facts. Leak-test limits are not
   verified: no limit numbers. Vacuum belongs to older 172s; the integrated deck uses solid-state AHRS. ISA formulas are written out.
   ===================================================================================================================== */
var INS={capA:a("مؤشر السرعة وعلاماته واللوحات","The airspeed indicator, its markings and placards"),capL:a("اختبار تسرب نظام الضغط الساكن","Static system leak test"),
 capV:a("الفاكيوم في الطائرات القديمة وAHRS","Vacuum in older aircraft and AHRS"),capP:a("أنبوب بيتو والفتحة الساكنة والمصدر البديل","Pitot tube, static port and alternate static"),
 capR:a("أجهزة الضغط الثلاثة والانسداد","The three pressure instruments and blockages"),capH:a("الموقف والاتجاه","Attitude and heading"),capT:a("الجو القياسي وضبط مقياس الارتفاع","The standard atmosphere and the altimeter setting"),
 cSpd:a("السرعة المبينة","Indicated airspeed"),tPaint:a("طلاء جديد: علامات غابت","Fresh paint: markings gone"),white:a("القوس الأبيض: القلابات","White arc: flaps"),
 green:a("القوس الأخضر: التشغيل العادي","Green arc: normal operation"),yellow:a("القوس الأصفر: هواء هادئ فقط","Yellow arc: smooth air only"),red:a("الخط الأحمر: لا تتجاوز","Red line: never exceed"),
 below:a("تحت الأقواس","Below the arcs"),band:a("القوس","Arc"),vfe1:a("القلابات: أول درجة","Flaps: first step"),vfe2:a("القلابات: حتى الكاملة","Flaps: up to full"),
 plac:a("لوحة إرشادية","Placard"),miss:a("علامة مفقودة: تُعاد قبل الطيران","Marking missing: restore it before flight"),allOk:a("العلامات واللوحات في مكانها","Markings and placards in place"),
 fuelM:a("علامة نوع الوقود","Fuel grade marking"),bagM:a("لوحة الأمتعة","Baggage placard"),
 /* leak */
 L:[a("وصّل جهاز الاختبار بالفتحة الساكنة","Connect the test set to the static port"),a("اسحب ببطء: المقياس يرتفع","Draw suction slowly: the altimeter rises"),
    a("أغلق وراقب المدة","Close off and watch for the period"),a("حرّر ببطء إلى ارتفاع المكان","Release slowly back to field elevation")],
 tLeak:a("تسرب في النظام","Leak in the system"),cRate:a("سرعة السحب","Rate of suction"),phase:a("المرحلة","Phase"),hold:a("ثابت: لا تسرب","Steady: no leak"),drop:a("ينزل: تسرب","Dropping: leak"),
 slowR:a("ببطء في الاتجاهين: لا تتلف الأجهزة","Slowly both ways: do not damage the instruments"),fast:a("سريع جداً: خطر على الأجهزة","Too fast: risk to the instruments"),
 limits:a("الحدود من دليل الصيانة","Limits from the maintenance manual"),testSet:a("جهاز الاختبار","Test set"),staticP:a("الفتحة الساكنة","Static port"),alt:a("مقياس الارتفاع","Altimeter"),
 /* vacuum */
 cRpm:a("دورات المحرك %","Engine RPM %"),tFL:a("المضخة اليسرى معطلة","Left pump failed"),tFR:a("المضخة اليمنى معطلة","Right pump failed"),pump:a("مضخة","Pump"),
 suct:a("مقياس الشفط","Suction gauge"),ai:a("مؤشر الموقف","Attitude indicator"),hi:a("مؤشر الاتجاه","Heading indicator"),gyro:a("جيروسكوب دوّار","Spinning gyro"),
 ahrs:a("AHRS: بلا أجزاء دوّارة","AHRS: no spinning parts"),older:a("172 القديمة","Older 172"),nxi:a("اللوحة المتكاملة","Integrated deck"),
 sOk:a("الشفط ضمن النطاق","Suction in the band"),sBel:a("الشفط تحت النطاق: زد الدورات","Suction below the band: more RPM"),sLow:a("الشفط منخفض: تنبيه","Suction low: alert"),oneP:a("مضخة واحدة تكفي عادة","One pump is usually enough"),
 rSu:a("الشفط","Suction"),rBand:a("النطاق الطبيعي","Normal band"),rLow:a("تنبيه الشفط المنخفض","Low-vacuum alert"),rGy:a("الجيروسكوبات","Gyros"),spin:a("تدور","Spinning"),down:a("تتباطأ","Spinning down"),
 filt:a("مرشح","Filter"),
 /* pitot */
 tHeat:a("تسخين البيتو","Pitot heat"),tIce:a("رطوبة مرئية وبرد","Visible moisture and cold"),tAlt:a("المصدر الساكن البديل","Alternate static source"),
 pit:a("أنبوب بيتو","Pitot tube"),asi:a("مؤشر السرعة","Airspeed indicator"),vsi:a("مؤشر السرعة العمودية","Vertical speed indicator"),cabin:a("ضغط المقصورة","Cabin pressure"),
 iced:a("البيتو متجمد: السرعة لا يوثق بها","Pitot iced: airspeed not reliable"),altOpen:a("المصدر البديل مفتوح: القراءات أعلى قليلاً","Alternate static open: readings slightly high"),
 pOk:a("البيتو للسرعة فقط، والساكن للثلاثة","Pitot for airspeed only, static for all three"),heatOn:a("التسخين يعمل","Heat on"),ice:a("جليد","Ice"),
 rAsi:a("مؤشر السرعة","Airspeed"),rAlt:a("مقياس الارتفاع","Altimeter"),rVsi:a("السرعة العمودية","Vertical speed"),srcP:a("بيتو + ساكن","Pitot + static"),srcS:a("ساكن فقط","Static only"),altS:a("المصدر البديل","Alternate source"),ok2:a("صحيح","Correct"),hiS:a("أعلى قليلاً","Slightly high"),
 unrel:a("لا يوثق به","Unreliable"),jump:a("قفزة لحظية ثم يستقر","Brief jump, then settles"),cbP:a("قاطع التسخين","Heat breaker"),
 /* press */
 cVs:a("معدل الصعود · مثال","Climb rate · example"),tBP:a("بيتو وفتحته مسدودان","Pitot and its drain blocked"),tBS:a("الفتحة الساكنة مسدودة","Static port blocked"),
 asAlt:a("يتصرف كمقياس ارتفاع","Behaves like an altimeter"),frozen:a("متجمد عند آخر قيمة","Frozen at the last value"),zero:a("صفر","Zero"),follows:a("يتبع","Follows"),
 lag:a("تأخر المعدل الثابت","Steady-rate lag"),trend:a("الاتجاه فوراً، والمعدل بعد تأخر","Trend at once, rate after a lag"),wrong:a("خاطئ","Wrong"),
 bpM:a("بيتو مسدود: السرعة تزيد مع الصعود","Pitot blocked: airspeed rises in a climb"),bsM:a("الساكن مسدود: المقياس ثابت والمعدل صفر","Static blocked: altimeter stuck, VSI zero"),
 /* ahrs */
 cDt:a("زمن الرحلة","Flight time"),cRoll:a("الميل","Bank"),tAF:a("تعطل AHRS","AHRS failure"),realign:a("اضبطه على البوصلة","Align it to the compass"),
 hiG:a("مؤشر الاتجاه الجيروسكوبي","Gyro heading indicator"),comp:a("البوصلة","Compass"),stby:a("الجهاز الاحتياطي","Standby instrument"),mag:a("الاتجاه من المقياس المغناطيسي","Heading from the magnetometer"),
 drift:a("انحراف مؤشر الاتجاه","Heading indicator drift"),every:a("أعد الضبط كل","Realign every"),since:a("منذ الضبط","Since alignment"),src:a("مصدر الموقف","Attitude source"),
 useS:a("AHRS معطل: طِر بالجهاز الاحتياطي","AHRS failed: fly the standby instrument"),dueM:a("حان وقت إعادة الضبط","Time to realign"),okH:a("مؤشر الاتجاه مطابق للبوصلة","Heading indicator matches the compass"),
 /* alt */
 cH:a("الارتفاع الحقيقي","True altitude"),cSet:a("الضبط في النافذة","Setting in the window"),cQ:a("الضغط الفعلي للمنطقة","Actual area pressure"),
 pRight:a("ضبط صحيح","Correct setting"),pHL:a("من العالي إلى المنخفض","From high to low"),pStd:a("الضبط القياسي","Standard setting"),
 ind:a("المبين","Indicated"),err:a("الخطأ","Error"),pAt:a("الضغط عند الطائرة","Pressure at the aircraft"),tIsa:a("حرارة الجو القياسي","ISA temperature"),tAct:a("الحرارة الفعلية","Actual temperature"),
 lower:a("أنت أخفض مما يقرأ الجهاز","You are lower than it reads"),higher:a("أنت أعلى مما يقرأ الجهاز","You are higher than it reads"),match:a("المبين قريب من الحقيقي","Indicated close to true"),
 tCold:a("هواء أبرد من القياسي · مثال","Colder than standard · example"),hiP:a("ضغط مرتفع","High pressure"),loP:a("ضغط منخفض","Low pressure"),ground:a("الأرض","Ground")};

function lr(v){ return v==null?v:String(v).replace(/–/g,"-"); }
/* instrument faces (generic scales, no aircraft numbers unless passed in) */
function insFace(g,cx,cy,r,C){ g.save(); g.fillStyle="#15181C"; g.beginPath(); g.arc(cx,cy,r,0,PI2); g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.4); g.lineWidth=Math.max(1.5,r*0.05); g.stroke(); g.restore(); }
function altDial(g,cx,cy,r,C,alt,set,M){ insFace(g,cx,cy,r,C); var k, an;
  for(k=0;k<50;k++){ an=-PI/2+k/50*PI2; var big=k%5===0; line(g,[[cx+Math.cos(an)*r*(big?0.78:0.86),cy+Math.sin(an)*r*(big?0.78:0.86)],[cx+Math.cos(an)*r*0.94,cy+Math.sin(an)*r*0.94]],"#DDE3E8",big?1.6:0.8);
    if(big&&r>=30) K.tx(g,String(k/5),cx+Math.cos(an)*r*0.62,cy+Math.sin(an)*r*0.62,{s:Math.max(8.5,r*0.16),c:"#DDE3E8",m:true}); }
  if(set!=null&&r>=34){ g.save(); g.fillStyle="#000"; g.fillRect(cx+r*0.18,cy-r*0.11,r*0.52,r*0.22); g.restore(); K.tx(g,nf(set,2),cx+r*0.44,cy,{s:Math.max(8.5,r*0.14),c:"#DDE3E8",m:true,mw:r*0.5}); }
  var a1=-PI/2+md(alt,1000)/1000*PI2, a2=-PI/2+md(alt,10000)/10000*PI2;
  g.save(); g.lineCap="round"; g.strokeStyle="#EDEDED"; g.lineWidth=Math.max(2,r*0.07); g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx+Math.cos(a2)*r*0.45,cy+Math.sin(a2)*r*0.45); g.stroke();
  g.lineWidth=Math.max(1.5,r*0.04); g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx+Math.cos(a1)*r*0.82,cy+Math.sin(a1)*r*0.82); g.stroke(); g.restore(); dot(g,cx,cy,Math.max(2,r*0.06),"#EDEDED"); }
function vsiDial(g,cx,cy,r,C,fpm){ insFace(g,cx,cy,r,C); var k; for(k=-4;k<=4;k++){ var an=PI+k/4*PI*0.85; line(g,[[cx+Math.cos(an)*r*0.78,cy+Math.sin(an)*r*0.78],[cx+Math.cos(an)*r*0.94,cy+Math.sin(an)*r*0.94]],"#DDE3E8",k%2?0.8:1.6);
    if(k%2===0&&r>=30) K.tx(g,String(Math.abs(k/2)),cx+Math.cos(an)*r*0.6,cy+Math.sin(an)*r*0.6,{s:Math.max(8.5,r*0.16),c:"#DDE3E8",m:true}); }
  var v=cl(fpm/2000,-1.05,1.05), an2=PI+v*PI*0.85; g.save(); g.strokeStyle="#EDEDED"; g.lineCap="round"; g.lineWidth=Math.max(1.6,r*0.05); g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx+Math.cos(an2)*r*0.82,cy+Math.sin(an2)*r*0.82); g.stroke(); g.restore(); dot(g,cx,cy,Math.max(2,r*0.06),"#EDEDED"); }
function asiArcs(){ var w=K.rng("speed.arc_white"), gr=K.rng("speed.arc_green"), y=K.rng("speed.arc_yellow"), r=K.num("speed.redline"), a=[];
  if(gr) a.push([gr[0],gr[1],"#2FA84F"]); if(y) a.push([y[0],y[1],"#E8B923"]); return {w:w,g:gr,y:y,r:r,arcs:a}; }
function asiDial(g,cx,cy,r,C,v,AR,lab){ var mx=200, a0=150, a1=150+330;
  K.dial(g,cx,cy,r,C,{min:0,max:mx,v:v,a0:a0,a1:a1,arcs:AR.arcs,red:AR.r,major:lab===false?0:40,minor:lab===false?0:10,lab:function(x){ return x>0&&x<mx?String(x):""; },face:"#15181C",nc:"#EDEDED"});
  if(AR.w){ var A=function(x){ return (a0+(x/mx)*(a1-a0))*DEG; }; g.save(); g.strokeStyle="#F2F2F2"; g.lineWidth=Math.max(2,r*0.06); g.beginPath(); g.arc(cx,cy,r*0.72,A(AR.w[0]),A(AR.w[1])); g.stroke(); g.restore(); } }
function arcOf(AR,v){ if(AR.r!=null&&v>=AR.r) return INS.red; if(AR.y&&v>=AR.y[0]) return INS.yellow; if(AR.g&&v>=AR.g[0]) return INS.green; if(AR.w&&v>=AR.w[0]) return INS.white; return INS.below; }

LAB.instruments=function(P){
  P=P||{}; var inst=["asi","leak","vacuum","pitot","press","ahrs","alt"].indexOf(P.inst)>=0?P.inst:"asi";
  var AR=asiArcs(), VN=K.rng("vac.normal"), VL=K.num("vac.low_annunciation"), LAG=K.rng("phak.vsi_lag"), RE=K.num("phak.hi_realign");
  var ctl=[], tog=[], pre=[], act=null, onSet=null;
  function kt(v){ return nf(v)+" KIAS"; }
  if(inst==="asi"){ ctl=[{k:"spd",ar:INS.cSpd,min:0,max:190,step:1,v:100,f:kt}]; tog=[{k:"paint",ar:INS.tPaint,v:false}]; }
  else if(inst==="leak"){ ctl=[{k:"rate",ar:INS.cRate,min:10,max:100,step:10,v:30,f:function(v){ return nf(v)+" %"; }}]; tog=[{k:"leak",ar:INS.tLeak,v:true}];
    act={ar:G.next,fn:function(st){ st.i=((st.i|0)+1)%4; st.ph=0; }}; }
  else if(inst==="vacuum"){ ctl=[{k:"rpm",ar:INS.cRpm,min:0,max:100,step:5,v:75,f:function(v){ return nf(v)+" %"; }}]; tog=[{k:"fL",ar:INS.tFL,v:false},{k:"fR",ar:INS.tFR,v:false}]; }
  else if(inst==="pitot"){ ctl=[{k:"spd",ar:INS.cSpd,min:40,max:160,step:5,v:100,f:kt}]; tog=[{k:"heat",ar:INS.tHeat,v:false},{k:"ice",ar:INS.tIce,v:false},{k:"alts",ar:INS.tAlt,v:false}]; onSet=function(st,k){ if(k==="alts") st.jv=st.alts?600:-600; }; }
  else if(inst==="press"){ ctl=[{k:"vs",ar:INS.cVs,min:-1000,max:1000,step:100,v:500,f:function(v){ return nf(v)+" fpm"; }}]; tog=[{k:"bp",ar:INS.tBP,v:false},{k:"bs",ar:INS.tBS,v:false}]; onSet=function(st,k){ if(k==="bp"||k==="bs"||k==="pre"){ st.altB=st.alt0; } }; }
  else if(inst==="ahrs"){ ctl=[{k:"dt",ar:INS.cDt,min:0,max:30,step:1,v:12,f:function(v){ return nf(v)+" min"; }},{k:"roll",ar:INS.cRoll,min:-30,max:30,step:5,v:10,f:function(v){ return nf(v)+"°"; }}];
    tog=[{k:"af",ar:INS.tAF,v:false}]; act={ar:INS.realign,fn:function(st){ st.al=st.dt; }}; onSet=function(st,k){ if(k==="dt"&&st.al>st.dt) st.al=st.dt; }; }
  else { ctl=[{k:"h",ar:INS.cH,min:0,max:12000,step:100,v:4500,f:function(v){ return nf(v)+" ft"; }},{k:"set",ar:INS.cSet,min:28.5,max:31,step:0.01,v:30.12,f:function(v){ return nf(v,2)+" inHg"; }},
      {k:"q",ar:INS.cQ,min:28.5,max:31,step:0.01,v:30.12,f:function(v){ return nf(v,2)+" inHg"; }}];
    tog=[{k:"cold",ar:INS.tCold,v:false}]; pre=[{ar:INS.pRight,set:{set:30.12,q:30.12,cold:false}},{ar:INS.pHL,set:{set:30.12,q:29.52}},{ar:INS.pStd,set:{set:29.92}}]; }

  /* ---------------- asi + placards ---------------- */
  function dAsi(g,W,H,st,C,M){ var t=st.t, band=arcOf(AR,st.spd), hd=head(g,W,C,M,INS.capA,st.paint?INS.miss:(nf(st.spd)+" KIAS · "+band),{line:st.paint?C.power:band===INS.red||band===INS.yellow?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+2, hA=H-M.pad-y0, r=Math.min(hA*0.46,wd*0.22), cx=x0+wd*(M.ph?0.3:0.27), cy=y0+hA/2;
    asiDial(g,cx,cy,r,C,st.sv,AR,r>=34);
    if(st.paint){ g.save(); g.globalAlpha=0.85; g.fillStyle="#15181C"; g.beginPath(); g.arc(cx,cy,r*0.95,0,PI2); g.arc(cx,cy,r*0.62,0,PI2,true); g.fill(); g.restore(); K.ping(g,cx,cy-r*0.8,10,t,C.power); }
    K.tx(g,"KIAS",cx,cy+r*0.35,{s:Math.max(8.5,r*0.12),c:"#9FB0BF",m:true});
    /* placards on the right */
    var px=x0+wd*(M.ph?0.6:0.55), pw=x1-px, rows=[], NS=function(k){ var n=K.num(k); return n==null?null:String(n); }, v10=NS("speed.vfe_10"), v30=NS("speed.vfe_10_30"), vno=NS("speed.vno"), vne=NS("speed.vne");
    if(v10) rows.push([INS.vfe1,v10]); if(v30) rows.push([INS.vfe2,v30]); if(vno) rows.push(["VNO",vno]); if(vne) rows.push(["VNE",vne]);
    var rh=Math.min(30,hA/(rows.length+3.6)), py=y0+4, nr=rows.length+1;
    g.save(); g.fillStyle="#1B1E22"; K.rr(g,px,py,pw,rh*(nr+0.4),6); g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.4); g.stroke(); g.restore();
    K.tx(g,INS.plac,px+pw-8,py+rh*0.7,{s:8.5,c:"#9FB0BF",a:"right",mw:pw-50}); K.tx(g,"KIAS",px+8,py+rh*0.7,{s:8.5,c:"#9FB0BF",a:"left",m:true});
    for(var i=0;i<rows.length;i++){ var yy=py+rh*(i+1.7); K.tx(g,rows[i][0],px+pw-8,yy,{s:M.sm,c:"#DDE3E8",a:"right",mw:pw-50}); K.tx(g,rows[i][1],px+8,yy,{s:M.sm,c:"#F2F2F2",a:"left",m:true,w:700}); }
    /* other markings checked after paint */
    var my=py+rh*(nr+0.4)+8, mh=Math.max(18,rh*0.9), items=[INS.fuelM,INS.bagM];
    for(i=0;i<items.length;i++){ var yy2=my+i*(mh+6); box(g,px,yy2,pw,mh,C,st.paint?C.power:C.struct,{on:st.paint}); K.tx(g,items[i],px+pw-8,yy2+mh/2,{s:M.sm,c:st.paint?C.power:C.ink,a:"right",mw:pw-30});
      if(st.paint) redX(g,px+4,yy2+2,mh-4,mh-4,C); else K.tick(g,px+12,yy2+mh/2,5,C); }
    if(!M.ph){ var ly=Math.min(H-M.pad-6,my+2*(mh+6)+8); K.tx(g,band,px+pw,ly,{s:M.sm,c:C.muted,a:"right",mw:pw}); } }

  /* ---------------- leak test ---------------- */
  function dLeak(g,W,H,st,C,M){ var t=st.t, i=st.i|0, hd=head(g,W,C,M,INS.capL,(i+1)+" / 4 · "+INS.L[i],{line:st.rate>70&&(i===1||i===3)?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0;
    /* aircraft side outline with the static port lit, hose to the test set */
    var T=K.acFit("side",{x:x0,y:y0,w:wd*0.5,h:hA*0.55},{}); K.ac(g,T,C,{hi:{pitot_static:C.accent},al:0.9});
    var sp=K.pc(T,"pitot_static")||[x0+wd*0.3,y0+hA*0.3], tsx=x0+wd*0.16, tsy=y0+hA*0.78, tw=Math.min(wd*0.2,90), th=Math.max(22,hA*0.16);
    line(g,[[sp[0],sp[1]],[sp[0],tsy-th/2-8],[tsx+tw/2,tsy-th/2-8],[tsx+tw/2,tsy-th/2]],K.mix(C.panel,C.ink,0.55),2.4);
    if(i===1||i===3) tokens(g,[[tsx+tw/2,tsy-th/2],[tsx+tw/2,tsy-th/2-8],[sp[0],tsy-th/2-8],[sp[0],sp[1]]],t,5,2,i===1?C.ctrl:C.accent,i===1?-(8+st.rate*0.4):(8+st.rate*0.4));
    box(g,tsx,tsy-th/2,tw,th,C,C.sys,{t:INS.testSet,s:M.sm}); K.ping(g,sp[0],sp[1],8,t,C.accent);
    /* altimeter (relative, no limits) and the trace */
    var r=Math.min(hA*0.28,wd*0.11), ax=x1-r-4, ay=y0+r+4; altDial(g,ax,ay,r,C,st.av,null,M); K.tx(g,INS.alt,ax,ay+r+10,{s:M.sm,c:C.muted,mw:wd*0.3});
    var gx=x0+wd*0.56, gw=x1-gx, gy=ay+r+M.sm+16, gh=H-M.pad-gy-M.sm-6;
    if(gh>20){ g.save(); g.strokeStyle=K.alpha(C.ink,0.25); g.lineWidth=1; g.strokeRect(gx,gy,gw,gh); g.restore();
      var tr=st.tr, n=tr.length; g.save(); g.strokeStyle=C.accent; g.lineWidth=1.8; g.beginPath(); for(var k=0;k<n;k++){ var xx=gx+gw*k/(n-1), yy=gy+gh*(1-cl(tr[k],0,1)); g[k?"lineTo":"moveTo"](xx,yy); } g.stroke(); g.restore();
      K.tx(g,INS.limits,gx+gw,gy+gh+M.sm/2+4,{s:8.5,c:C.muted,a:"right",mw:gw}); } }

  /* ---------------- vacuum vs AHRS ---------------- */
  function vModel(st){ var np=(st.fL?0:1)+(st.fR?0:1), mid=VN?(VN[0]+VN[1])/2:null, f=np===0?0:(np===1?0.96:1)*Math.min(1,0.55+st.rpm/100*0.6);
    var s=mid!=null?mid*f:null, low=np===0||(VL!=null&&s!=null&&s<VL)||st.rpm<=0, inB=VN&&s!=null&&s>=VN[0]&&s<=VN[1]; return {np:np,f:f,s:s,low:low,inB:inB}; }
  function dVac(g,W,H,st,C,M){ var t=st.t, m=vModel(st), hd=head(g,W,C,M,INS.capV,m.low?INS.sLow:!m.inB?INS.sBel:(m.np===1?INS.oneP:INS.sOk),{line:m.low?C.power:(m.np===1||!m.inB)?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, half=wd*0.62;
    K.tx(g,INS.older,x0+half,y0+M.sm/2,{s:M.sm,c:C.muted,a:"right",w:600}); K.tx(g,INS.nxi,x1,y0+M.sm/2,{s:M.sm,c:C.muted,a:"right",w:600});
    line(g,[[x0+half+wd*0.03,y0],[x0+half+wd*0.03,H-M.pad]],C.line,1,[4,4]);
    /* two pumps on the engine pull air through the gyros (air in through a filter) */
    var gy=y0+hA*0.36, r=Math.min(hA*0.2,half*0.13), aix=x0+half*0.8, hix=x0+half*0.43, py=y0+hA*0.8, p1=x0+half*0.12, p2=x0+half*0.3, ps=Math.max(8,r*0.5);
    var on=m.f>0&&st.rpm>0, sp=m.f*(st.rpm>0?1:0);
    var path=[[aix+r+10,gy],[aix+r+10,gy-r-8],[hix-r-8,gy-r-8]];
    var fx=x0+half*0.97, fs=Math.max(6,r*0.28); K.flow(g,[[fx-fs,gy],[aix+r,gy]],t,K.alpha(C.ctrl,0.7),1.6,{v:on?30*sp:0}); box(g,fx-fs,gy-fs,fs*2,fs*2,C,C.struct,{}); for(var q=1;q<4;q++) line(g,[[fx-fs+fs*q/2,gy-fs+2],[fx-fs+fs*q/2,gy+fs-2]],K.alpha(C.ink,0.35),1);
    line(g,[[aix-r,gy],[hix+r,gy]],K.mix(C.panel,C.ink,0.4),2); if(on) tokens(g,[[aix-r,gy],[hix+r,gy]],t,3,2,C.ctrl,25*sp);
    var down=[[hix-r,gy],[hix-r-10,gy],[hix-r-10,py-ps-6],[p1,py-ps-6],[p1,py-ps]], down2=[[hix-r-10,py-ps-6],[p2,py-ps-6],[p2,py-ps]];
    line(g,down,K.mix(C.panel,C.ink,0.4),2); line(g,down2,K.mix(C.panel,C.ink,0.4),2); if(on){ if(!st.fL) tokens(g,down,t,5,2,C.ctrl,25*sp); if(!st.fR) tokens(g,down2,t,3,2,C.ctrl,25*sp); }
    fPump(g,p1,py,ps,!st.fL&&st.rpm>0,t,C,st.fL,false); fPump(g,p2,py,ps,!st.fR&&st.rpm>0,t,C,st.fR,false); if(st.fL) redX(g,p1-ps,py-ps,ps*2,ps*2,C); if(st.fR) redX(g,p2-ps,py-ps,ps*2,ps*2,C);
    K.tx(g,"L",p1,py+ps+9,{s:8.5,c:C.muted,m:true}); K.tx(g,"R",p2,py+ps+9,{s:8.5,c:C.muted,m:true});
    /* gyro instruments with the rotor speed shown as a spinning wheel */
    function gy2(x,lab,isHi){ insFace(g,x,gy,r,C); if(isHi){ for(var k=0;k<12;k++){ var an=k/12*PI2+st.hd; line(g,[[x+Math.cos(an)*r*0.7,gy+Math.sin(an)*r*0.7],[x+Math.cos(an)*r*0.88,gy+Math.sin(an)*r*0.88]],"#DDE3E8",1.2); } }
      else { g.save(); g.beginPath(); g.arc(x,gy,r*0.9,0,PI2); g.clip(); g.translate(x,gy); g.rotate(st.tilt); g.fillStyle="#3D7CC4"; g.fillRect(-r,-r,r*2,r); g.fillStyle="#8A5A32"; g.fillRect(-r,0,r*2,r); g.restore(); line(g,[[x-r*0.5,gy],[x+r*0.5,gy]],C.accent,2.4); }
      var wr=r*0.28, wx=x+r*0.62, wy=gy+r*0.62; ring(g,wx,wy,wr,K.mix(C.panel,C.ink,0.5),1.2); var ra=st.rot; line(g,[[wx-Math.cos(ra)*wr,wy-Math.sin(ra)*wr],[wx+Math.cos(ra)*wr,wy+Math.sin(ra)*wr]],m.low?C.power:C.ctrl,1.6);
      K.tx(g,lab,x,gy+r+10+(isHi&&M.ph?11:0),{s:M.sm,c:C.muted,mw:(aix-hix)*0.95}); }
    gy2(aix,INS.ai,false); gy2(hix,INS.hi,true);
    /* suction gauge with the verified band and low mark */
    var sx=x0+half*0.78, sy=py, sr=Math.min(hA*0.17,half*0.11);
    K.dial(g,sx,sy,sr,C,{min:0,max:VN?Math.ceil(VN[1]+1.5):7.5,v:st.sv,a0:150,a1:390,arcs:VN?[[VN[0],VN[1],C.hyd]]:[],red:VL,major:0,minor:0,face:"#15181C",nc:"#EDEDED"});
    K.tx(g,INS.suct,sx+sr+6,sy,{s:M.sm,c:m.low?C.power:C.muted,a:"left",mw:half*0.25}); if(m.low) K.ping(g,sx,sy,sr*1.2,t,C.power);
    /* AHRS side */
    var bx=x0+half+wd*0.06, bw=x1-bx, cxA=bx+bw/2, cyA=y0+hA*0.42, rA=Math.min(hA*0.24,bw*0.32);
    g.save(); g.beginPath(); g.arc(cxA,cyA,rA,0,PI2); g.clip(); g.translate(cxA,cyA); g.rotate(st.tilt); g.fillStyle="#3D7CC4"; g.fillRect(-rA*1.5,-rA*1.5,rA*3,rA*1.5); g.fillStyle="#8A5A32"; g.fillRect(-rA*1.5,0,rA*3,rA*1.5); g.restore();
    ring(g,cxA,cyA,rA,K.mix(C.panel,C.ink,0.4),1.5); line(g,[[cxA-rA*0.5,cyA],[cxA+rA*0.5,cyA]],C.accent,2.4);
    var chip=Math.max(14,rA*0.4); box(g,cxA-chip/2,cyA+rA+10,chip,chip*0.7,C,C.sys,{}); for(var k=0;k<4;k++) line(g,[[cxA-chip/2+chip*(k+1)/5,cyA+rA+10+chip*0.7],[cxA-chip/2+chip*(k+1)/5,cyA+rA+14+chip*0.7]],K.mix(C.panel,C.ink,0.5),1);
    K.tx(g,INS.ahrs,cxA,H-M.pad-M.sm/2-2,{s:M.sm,c:C.muted,mw:bw}); }

  /* ---------------- pitot / static / alternate ---------------- */
  function pModel(st){ var iced=st.ice&&!st.heat; return {iced:iced,alt:!!st.alts}; }
  function dPitot(g,W,H,st,C,M){ var t=st.t, m=pModel(st), msg=m.iced?INS.iced:m.alt?INS.altOpen:INS.pOk, hd=head(g,W,C,M,INS.capP,msg,{line:m.iced?C.power:m.alt?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0;
    /* three instruments in a row on the right, sources on the left */
    var r=Math.min(hA*0.2,wd*0.085), iy=y0+r+6, X=[x1-r-4,x1-r*3.4,x1-r*5.8];
    var ptx=x0+wd*0.12, pty=y0+hA*0.5, spx=x0+wd*0.22, spy=y0+hA*0.82, abx=x0+wd*0.48, aby=y0+hA*0.82;
    /* pitot tube: L-shape pointing forward (left) */
    g.save(); g.strokeStyle=K.mix(C.panel,C.ink,0.6); g.lineWidth=5; g.lineCap="round"; g.beginPath(); g.moveTo(ptx-wd*0.06,pty); g.lineTo(ptx,pty); g.lineTo(ptx,pty-hA*0.1); g.stroke(); g.restore();
    if(st.heat){ for(var k=0;k<3;k++){ var u=md(t*0.8+k/3,1); line(g,[[ptx-wd*0.05+k*wd*0.018,pty-6-u*8],[ptx-wd*0.045+k*wd*0.018,pty-10-u*8]],K.alpha(C.power,0.6*(1-u)),1.4); } }
    if(st.ice){ var ib=m.iced?1:0.25; g.save(); g.fillStyle=K.alpha("#DDF1FF",0.9); g.beginPath(); g.arc(ptx-wd*0.06,pty,4+ib*4,0,PI2); g.fill(); g.restore(); for(k=0;k<4;k++){ var u2=md(t*1.2+k/4,1); dot(g,ptx-wd*0.06-30+u2*28,pty-6+((k*0.37)%1)*12,1.4,"#BFE3FF",1-u2); } }
    K.tx(g,INS.pit,ptx-wd*0.03,pty+12,{s:M.sm,c:m.iced?C.power:C.muted,mw:wd*0.2});
    /* static port and alternate static valve */
    ring(g,spx,spy,6,K.mix(C.panel,C.ink,0.6),2); K.tx(g,INS.staticP,spx,spy+16,{s:M.sm,c:m.alt?C.muted:C.ink,mw:wd*0.18});
    fValve(g,abx,aby,8,m.alt,C,m.alt); K.tx(g,INS.altS,abx,aby+16,{s:M.sm,c:m.alt?C.accent:C.muted,mw:wd*0.22});
    /* lines: pitot → ASI only (accent), static → all three (ctrl) */
    var pPath=[[ptx,pty-hA*0.1],[ptx,y0+2],[X[0],y0+2],[X[0],iy-r]];
    var sbus=iy+r+14, sPath=[[spx,spy-6],[spx,sbus],[X[0],sbus]], aPath=[[abx,aby-6],[abx,sbus]];
    line(g,pPath,m.iced?C.power:K.mix(C.panel,C.accent,0.7),2.2); if(!m.iced) tokens(g,pPath,t,6,2,C.accent,20+st.spd*0.2);
    line(g,sPath,m.alt?K.mix(C.panel,C.ink,0.25):K.mix(C.panel,C.ctrl,0.8),2.2); line(g,aPath,m.alt?K.mix(C.panel,C.ctrl,0.8):K.mix(C.panel,C.ink,0.25),2.2);
    for(k=0;k<3;k++) line(g,[[X[k],sbus],[X[k],iy+r]],K.mix(C.panel,C.ctrl,0.8),2);
    tokens(g,m.alt?[[abx,aby-6],[abx,sbus],[X[0],sbus]]:sPath,t,5,1.8,C.ctrl,14);
    asiDial(g,X[0],iy,r,C,st.sv,AR,false); altDial(g,X[1],iy,r,C,st.av,null,M); vsiDial(g,X[2],iy,r,C,st.vv);
    var lo=M.ph?11:0; K.tx(g,INS.rAsi,X[0],iy+r+26,{s:8.5,c:m.iced?C.power:C.muted,mw:r*2.3}); K.tx(g,INS.rAlt,X[1],iy+r+26+lo,{s:8.5,c:C.muted,mw:r*2.3}); K.tx(g,INS.rVsi,X[2],iy+r+26,{s:8.5,c:C.muted,mw:r*2.3});
    if(!M.ph&&CBPH()) K.tx(g,INS.cbP+" · "+CBPH(),ptx-wd*0.06,pty-hA*0.2,{s:8.5,c:st.heat?C.power:C.muted,a:"left"}); }
  function CBPH(){ return K.ft("cb.pitot_heat_nav3"); }

  /* ---------------- press: the three instruments, blockages, VSI lag ---------------- */
  function dPress(g,W,H,st,C,M){ var t=st.t, msg=st.bs?INS.bsM:st.bp?INS.bpM:INS.trend, hd=head(g,W,C,M,INS.capR,msg,{line:(st.bs||st.bp)?C.power:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0;
    var r=Math.min(hA*0.27,wd*0.11), iy=y0+r+4, X=[x1-r-2,x1-r*3.35,x1-r*5.7];
    asiDial(g,X[0],iy,r,C,st.sv,AR,false); altDial(g,X[1],iy,r,C,st.av,null,M); vsiDial(g,X[2],iy,r,C,st.vv);
    var lab=[[INS.rAsi,st.bp||st.bs,INS.srcP,st.bp],[INS.rAlt,st.bs,INS.srcS,st.bs],[INS.rVsi,st.bs,INS.srcS,st.bs]], ly=iy+r+10;
    for(var k=0;k<3;k++){ K.tx(g,lab[k][0],X[k],ly,{s:8.5,c:lab[k][1]?C.power:C.muted,mw:r*2.3}); if(lab[k][1]) K.ping(g,X[k]+r*0.7,iy-r*0.7,Math.max(6,r*0.25),t+k*0.2,C.power);
      if(ly+M.sm+8<H-M.pad) K.tx(g,lab[k][2],X[k],ly+M.sm+3,{s:8.5,c:lab[k][3]?C.power:C.ctrl,w:600,mw:r*2.3}); }
    /* side inset: the aircraft climbing or descending over a scrolling ground */
    var bx=x0, bw=X[2]-r-x0-12, by=y0, bh=hA;
    if(bw>60){ panel(g,bx,by,bw,bh,C,0.03); g.save(); g.beginPath(); g.rect(bx,by,bw,bh); g.clip();
      var sc=md(t*30,40), sv=md(-st.alt0*0.05,40); g.strokeStyle=K.alpha(C.ink,0.1); g.lineWidth=1;
      for(var x=bx+sc-40;x<bx+bw+40;x+=40){ g.beginPath(); g.moveTo(x,by); g.lineTo(x,by+bh); g.stroke(); }
      for(var y=by+sv-40;y<by+bh+40;y+=40){ g.beginPath(); g.moveTo(bx,y); g.lineTo(bx+bw,y); g.stroke(); }
      var pitch=cl(st.vs/1000*8,-10,10); K.icon(g,bx+bw*0.5,by+bh*0.5,Math.min(bw*0.6,90),pitch,C,{prop:true}); g.restore();
      K.arrow(g,bx+bw*0.85,by+bh*0.5,bx+bw*0.85,by+bh*0.5-cl(st.vs/1000,-1,1)*bh*0.3,st.vs>=0?C.hyd:C.accent,2); }
    var ly2=ly+M.sm*2+12; if(LAG&&ly2+M.sm<H-M.pad){ K.tx(g,INS.lag,X[2],ly2,{s:8.5,c:C.muted,mw:r*2.6}); K.tx(g,lr(K.ft("phak.vsi_lag")),X[2],ly2+M.sm+2,{s:8.5,c:C.muted,m:true}); } }

  /* ---------------- ahrs: attitude, standby, heading drift ---------------- */
  function hor(cx,cy,r,roll,g){ g.save(); g.beginPath(); g.arc(cx,cy,r,0,PI2); g.clip(); g.translate(cx,cy); g.rotate(-roll); g.fillStyle="#3D7CC4"; g.fillRect(-r*1.5,-r*1.5,r*3,r*1.5); g.fillStyle="#8A5A32"; g.fillRect(-r*1.5,0,r*3,r*1.5);
    g.strokeStyle="#FFF"; g.lineWidth=1.4; g.beginPath(); g.moveTo(-r*1.5,0); g.lineTo(r*1.5,0); g.stroke(); g.restore(); }
  function dAhrs(g,W,H,st,C,M){ var t=st.t, since=st.dt-(st.al||0), due=RE!=null&&since>=RE, hd=head(g,W,C,M,INS.capH,st.af?INS.useS:due?INS.dueM:INS.okH,{line:st.af?C.power:due?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, roll=st.rv*DEG;
    /* right: the AHRS attitude display */
    var rA=Math.min((hA-M.sm-12)*0.5,wd*0.16), ax=x1-rA-4, ay=y0+rA+2;
    hor(ax,ay,rA,roll,g); ring(g,ax,ay,rA,K.mix(C.panel,C.ink,0.4),1.5); line(g,[[ax-rA*0.55,ay],[ax-rA*0.15,ay],[ax,ay+rA*0.1],[ax+rA*0.15,ay],[ax+rA*0.55,ay]],C.accent,2.6);
    if(st.af){ g.save(); g.globalAlpha=0.55; g.fillStyle="#000"; g.beginPath(); g.arc(ax,ay,rA,0,PI2); g.fill(); g.restore(); redX(g,ax-rA*0.6,ay-rA*0.6,rA*1.2,rA*1.2,C); }
    K.tx(g,"AHRS",ax,ay+rA+10,{s:M.sm,c:st.af?C.power:C.muted,m:true,w:700});
    /* middle top: the standby instrument (own battery) */
    var rs=Math.max(16,rA*0.45), sx=ax-rA-rs-(M.ph?14:24), sy=y0+rs+6;
    hor(sx,sy,rs,roll,g); ring(g,sx,sy,rs,st.af?C.accent:K.mix(C.panel,C.ink,0.4),st.af?2.4:1.4); line(g,[[sx-rs*0.5,sy],[sx+rs*0.5,sy]],C.accent,2);
    K.tx(g,INS.stby,sx+rs,sy+rs+10,{s:8.5,c:st.af?C.accent:C.muted,a:"right",mw:sx+rs-x0}); if(st.af) K.ping(g,sx,sy,rs*1.2,t,C.accent);
    /* left bottom: gyro heading indicator drifting against the compass */
    var rh=Math.min(hA*0.28,wd*0.14,(sx-x0)*0.3), hy=y0+hA-rh-M.sm-10, hx=x0+rh+4, cxp=hx+rh*2.4, drift=st.drv, hdg=st.hd;
    function card(cx,cy,r,h,lab,col){ insFace(g,cx,cy,r,C); for(var k=0;k<36;k++){ var an=-PI/2+(k*10-h)*DEG, big=k%3===0; line(g,[[cx+Math.cos(an)*r*(big?0.74:0.82),cy+Math.sin(an)*r*(big?0.74:0.82)],[cx+Math.cos(an)*r*0.92,cy+Math.sin(an)*r*0.92]],"#DDE3E8",big?1.4:0.8);
        if(k%9===0&&r>=26) K.tx(g,["N","E","S","W"][k/9],cx+Math.cos(an)*r*0.55,cy+Math.sin(an)*r*0.55,{s:Math.max(8.5,r*0.18),c:"#DDE3E8",m:true,w:700}); }
      line(g,[[cx,cy-r*0.95],[cx,cy-r*0.6]],col,2.4); K.tx(g,lab,cx,cy+r+10,{s:8.5,c:C.muted,mw:r*2.4}); }
    card(hx,hy,rh,hdg+drift,INS.hiG,due?C.accent:C.hyd); card(cxp,hy,rh*0.8,hdg,INS.comp,C.hyd);
    /* the drift sits where the two dials curve apart (0.72 rh above their centres the gap is about 1.5 rh wide), clear of both bezels */
    if(Math.abs(drift)>=1){ K.tx(g,"+"+nf(drift)+"°",hx+rh*1.38,hy-rh*0.72,{s:M.sm,c:due?C.accent:C.muted,m:true,w:700,mw:rh*1.3}); }
    /* top left: time bar to the realignment interval */
    var tx0=x0, tw=Math.min(wd*0.42,sx-rs-x0-16), ty=y0+M.sm*0.5;
    if(tw>60&&RE!=null){ var mx=30, f1=cl(st.dt/mx,0,1), fa=cl((st.al||0)/mx,0,1), fr=cl(((st.al||0)+RE)/mx,0,1);
      bar(g,tx0,ty,tw,7,0,C.accent,C); g.save(); g.fillStyle=due?C.accent:K.mix(C.panel,C.hyd,0.8); g.fillRect(tx0+tw*fa,ty,tw*(f1-fa),7); g.restore();
      line(g,[[tx0+tw*fr,ty-4],[tx0+tw*fr,ty+11]],C.power,2); K.tx(g,INS.every+" · "+K.ft("phak.hi_realign"),tx0,ty+20,{s:8.5,c:C.muted,a:"left",mw:tw}); } }

  /* ---------------- alt: ISA and the setting ---------------- */
  function aModel(st){ var T=15-1.98*st.h/1000, Ta=st.cold?T-20:T, ind=st.h*(T+273.15)/(Ta+273.15)+(st.set-st.q)*1000, p=st.q*Math.pow(1-6.8756e-6*st.h,5.2559); return {ind:ind,err:ind-st.h,T:T,Ta:Ta,p:p}; }
  function dAlt(g,W,H,st,C,M){ var t=st.t, m=aModel(st), msg=m.err>50?INS.lower:m.err<-50?INS.higher:INS.match, hd=head(g,W,C,M,INS.capT,msg,{line:m.err>50?C.power:m.err<-50?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0;
    var r=Math.min(hA*0.42,wd*0.17), ax=x1-r-4, ay=y0+hA/2;
    altDial(g,ax,ay,r,C,st.av,st.set,M); K.tx(g,INS.alt,ax,ay+r+10,{s:M.sm,c:C.muted,mw:r*2.4});
    /* side view: terrain, isobars sloping from high to low pressure, aircraft at true and indicated heights */
    var bx=x0, bw=ax-r-x0-14, by=y0, bh=hA, gy=by+bh*0.88, sc=(bh*0.75)/12000;
    if(bw>60){ panel(g,bx,by,bw,bh,C,0.03); g.save(); g.beginPath(); g.rect(bx,by,bw,bh); g.clip();
      var slope=(st.set-st.q)*1000*sc; for(var k=1;k<=4;k++){ var yy=gy-k*bh*0.17; line(g,[[bx,yy-slope*0.5],[bx+bw,yy+slope*0.5]],K.alpha(C.ctrl,0.35),1,[5,4]); }
      var stp=bw/12, sd=t*18, n0=Math.floor(sd/stp), u=sd-n0*stp; g.fillStyle=K.mix(C.panel,"#6B5B45",0.5); g.beginPath(); g.moveTo(bx,by+bh);
      for(k=0;k<=13;k++){ var xx=bx+stp*k-u, id=k+n0, hh=Math.sin(id*1.3)*6+((id*7)%5)*3; g.lineTo(xx,gy-hh); } g.lineTo(bx+bw,by+bh); g.closePath(); g.fill();
      var px=bx+bw*0.55, pyT=gy-st.h*sc, pyI=gy-m.ind*sc;
      if(Math.abs(pyI-pyT)>3){ g.save(); g.globalAlpha=0.45; K.icon(g,px,pyI,Math.min(bw*0.22,60),0,C,{flip:true}); g.restore(); line(g,[[px+30,pyT],[px+30,pyI]],m.err>0?C.power:C.accent,1.4,[3,3]); }
      K.icon(g,px,pyT+Math.sin(t*1.5)*1.5,Math.min(bw*0.22,60),0,C,{prop:true,flip:true});
      K.tx(g,INS.hiP,bx+6,by+M.sm,{s:8.5,c:C.muted,a:"left"}); K.tx(g,INS.loP,bx+bw-6,by+M.sm,{s:8.5,c:C.muted,a:"right"}); g.restore();
      K.tx(g,INS.ground,bx+6,by+bh-8,{s:8.5,c:C.muted,a:"left"}); } }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, onSet:onSet,
    eq:inst==="alt"?["T = 15 − 1.98 · h ÷ 1000 °C","p = p₀ · (1 − 6.8756e-6 · h)^5.2559 inHg",a("المؤشَّر ≈ الحقيقي · T_ISA ÷ T_actual + (الضبط − الفعلي) · 1000 ft","Indicated ≈ true · T_ISA ÷ T_actual + (setting − actual) · 1000 ft")]:inst==="press"?[a("مؤشر السرعة العمودية: تأخر من الرتبة الأولى، وτ ضمن مدى PHAK","VSI: first-order lag, τ chosen inside the PHAK range")]:inst==="asi"?[a("الأقواس: الأبيض = القلابات، الأخضر = التشغيل العادي، الأصفر = الحذر، الأحمر = لا تتجاوز","Arcs: white = flaps, green = normal, yellow = caution, red = never exceed")]:[],
    init:function(st){ st.sv=0; st.av=st.h||1500; st.vv=0; st.i=st.i|0; st.ph=0; st.tr=[]; for(var k=0;k<40;k++) st.tr.push(0.15); st.hd=40; st.lv=0.15; st.acc=0; st.jv=0; st.tilt=0; st.rot=0; st.drv=0; st.rv=0; st.al=0; st.ph2=0; st.alt0=4500; },
    calc:function(st){},
    step:function(st,dt){ var t=st.t;
      if(inst==="asi"){ st.sv=ez(st.sv,st.spd+Math.sin(t*2.2)*1.2,dt,3); }
      else if(inst==="leak"){ st.ph+=dt; var i=st.i|0, kr=0.15+st.rate/100*1.4;
        if(i===0) st.lv=ez(st.lv,0.15,dt,2); else if(i===1) st.lv=ez(st.lv,0.85,dt,kr); else if(i===2) st.lv=Math.max(0.15,st.lv-(st.leak?dt*0.025:0)); else st.lv=ez(st.lv,0.15,dt,kr);
        st.acc+=dt; if(st.acc>0.12){ st.acc=0; st.tr.shift(); st.tr.push(st.lv); } st.av=1500+st.lv*3000; }
      else if(inst==="vacuum"){ var m=vModel(st); st.sv=ez(st.sv,m.s!=null?m.s*(st.rpm>0?1:0):0,dt,2); st.rot+=dt*(m.low?2:18)*(st.rpm>0?1:0.2); st.tilt=Math.sin(t*0.6)*0.12; st.hd+=dt*0.08; }
      else if(inst==="pitot"){ var pm=pModel(st), vs=Math.cos(t*0.5)*40; st.jv=(st.jv||0)*Math.exp(-dt*1.2); st.sv=ez(st.sv,pm.iced?0:st.spd*(pm.alt?1.03:1)+Math.sin(t*2)*1,dt,pm.iced?0.8:2.5);
        st.vv=ez(st.vv,vs+st.jv,dt,2); st.av=ez(st.av,4500+(pm.alt?60:0)+Math.sin(t*0.5)*80,dt,1.5); }
      else if(inst==="press"){ st.ph2+=dt*0.5; var tau=LAG?((LAG[0]+LAG[1])/2)/3:2.5; st.alt0+=st.vs/60*dt*10;
        if(!st.bs) st.av=st.alt0; st.vv=st.bs?ez(st.vv,0,dt,2):st.vv+(st.vs-st.vv)*Math.min(1,dt/tau);
        var base=100+Math.sin(t*0.7)*2, dh=st.alt0-(st.altB==null?st.alt0:st.altB); st.sv=ez(st.sv,cl(st.bp&&!st.bs?base+dh*0.02:st.bs?base-dh*0.02:base,20,195),dt,2); }
      else if(inst==="ahrs"){ st.rv=ez(st.rv,st.roll,dt,3); st.hd+=dt*(st.roll*0.15); var since=st.dt-(st.al||0); st.drv=ez(st.drv,since*0.25,dt,3); }
      else { st.av=ez(st.av,aModel(st).ind,dt,3); }
    },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(inst==="leak") dLeak(g,W,H,st,C,M); else if(inst==="vacuum") dVac(g,W,H,st,C,M); else if(inst==="pitot") dPitot(g,W,H,st,C,M);
      else if(inst==="press") dPress(g,W,H,st,C,M); else if(inst==="ahrs") dAhrs(g,W,H,st,C,M); else if(inst==="alt") dAlt(g,W,H,st,C,M); else dAsi(g,W,H,st,C,M); },
    ro:function(st){
      if(inst==="asi"){ var r=[[INS.cSpd,kt(st.spd)],[INS.band,arcOf(AR,st.spd)]]; var vne=K.ft("speed.vne"), vno=K.ft("speed.vno"); if(vne) r.push(["VNE",vne]); if(vno) r.push(["VNO",vno]); r.push([INS.plac,st.paint?INS.miss:INS.allOk]); return r; }
      if(inst==="leak"){ var i=st.i|0; return [[INS.phase,(i+1)+" / 4"],[G.step,INS.L[i]],[INS.alt,i===2?(st.leak?INS.drop:INS.hold):"—"],[G.meaning,st.rate>70?INS.fast:INS.slowR],[G.state,INS.limits]]; }
      if(inst==="vacuum"){ var m=vModel(st), rr=[[INS.rSu,m.low?INS.sLow:!m.inB?INS.sBel:INS.sOk]]; if(VN) rr.push([INS.rBand,K.ft("vac.normal")]); if(VL!=null) rr.push([INS.rLow,K.ft("vac.low_annunciation")]); rr.push([INS.rGy,m.low?INS.down:INS.spin]); rr.push([INS.nxi,INS.ahrs]); return rr; }
      if(inst==="pitot"){ var pm=pModel(st), rp=[[INS.rAsi,pm.iced?INS.unrel:pm.alt?INS.hiS:INS.ok2],[INS.rAlt,pm.alt?INS.hiS:INS.ok2],[INS.rVsi,pm.alt?INS.jump:INS.ok2],[INS.tHeat,st.heat?G.on:G.off]]; if(CBPH()) rp.push([INS.cbP,CBPH()]); return rp; }
      if(inst==="press"){ var rq=[[INS.rAsi,st.bp&&!st.bs?INS.asAlt:st.bs?INS.wrong:INS.follows],[INS.rAlt,st.bs?INS.frozen:INS.follows],[INS.rVsi,st.bs?INS.zero:INS.trend]]; if(LAG) rq.push([INS.lag,K.ft("phak.vsi_lag")]); return rq; }
      if(inst==="ahrs"){ var since=st.dt-(st.al||0), ra=[[INS.since,nf(since)+" min"],[INS.drift,nf(since*0.25)+"° · "+G.ex]]; if(RE!=null) ra.push([INS.every,K.ft("phak.hi_realign")]); ra.push([INS.src,st.af?INS.stby:"AHRS"]); ra.push([G.meaning,INS.mag]); return ra; }
      var am=aModel(st); return [[INS.cH,nf(st.h)+" ft"],[INS.ind,nf(am.ind)+" ft"],[INS.err,(am.err>0?"+":"")+nf(am.err)+" ft"],[INS.pAt,nf(am.p,2)+" inHg"],[INS.tIsa,nf(am.T,1)+" °C"]].concat(st.cold?[[INS.tAct,nf(am.Ta,1)+" °C"]]:[]); }
  };
};

/* =====================================================================================================================
   12. pfd — P={page:"pfd"|"eis"|"esp"|"unusual"}. A generic flight display (no maker's screen copy, no logo). Speed bands, the red line,
   the tachometer red line and flash value, the oil limits and the low-speed protection value come from verified facts.
   Turn rate = g·tan(bank)/V and VS = V·sin(pitch) are computed from the student's own sliders.
   ===================================================================================================================== */
var PF={capP:a("شاشة الطيران الرئيسية","Primary flight display"),capE:a("شريط المحرك","Engine strip"),capS:a("الطيار الآلي ونظام الحماية","Autopilot and stability protection"),
 capU:a("استعادة الأوضاع غير الطبيعية","Unusual attitude recovery"),cSpd:a("السرعة","Airspeed"),cPit:a("وضع المقدمة","Pitch"),cBank:a("الميل","Bank"),
 vs:a("السرعة العمودية","Vertical speed"),turn:a("معدل الانعطاف","Rate of turn"),disp:a("حجم الشاشة","Display size"),band:a("القوس","Arc"),
 tapes:a("السرعة يساراً والارتفاع يميناً، والأفق في الوسط","Speed left, altitude right, horizon in the middle"),turning:a("انعطاف: الاتجاه يدور","Turning: the heading turns"),
 /* eis */
 cRpm:a("الدورات","RPM"),cOp:a("ضغط الزيت","Oil pressure"),cOt:a("حرارة الزيت","Oil temperature"),tX:a("عطل حساس الضغط","Pressure sensor fault"),
 rl:a("الخط الأحمر","Red line"),fl:a("الوميض فوق","Flashes above"),below:a("تحت الخط الأحمر","Below the red line"),over:a("فوق الخط الأحمر","Above the red line"),flash:a("يومض: خفّض الدورات","Flashing: reduce RPM"),
 zG:a("ضمن الأخضر","In the green"),zLo:a("تحت الحد الأدنى","Below the minimum"),zHi:a("فوق الحد الأقصى","Above the maximum"),zC:a("خارج الأخضر","Outside the green"),
 tOk:a("تحت الحد الأقصى","Below the maximum"),xLost:a("X حمراء: المعلومة مفقودة","Red X: data lost"),map:a("الخريطة","Map"),eOk:a("المحرك ضمن حدوده","Engine within its limits"),
 /* esp */
 tAp:a("الطيار الآلي","Autopilot"),tEsp:a("نظام الحماية","Stability protection"),pSlow:a("يدوي وبطيء","Hand flying, slow"),pAp:a("الطيار الآلي يعمل","Autopilot on"),
 act:a("الحماية تدفع المقدمة للأسفل بلطف","Protection nudges the nose down gently"),idle:a("الحماية تراقب","Protection is watching"),apOn:a("الطيار الآلي يطير: الحماية لا تتدخل","Autopilot flying: protection stays out"),
 off:a("الحماية مطفأة","Protection off"),light:a("قوة خفيفة تتغلب عليها بيدك","A light force you can overpower"),prot:a("الحماية تعمل؟","Protection active?"),lim:a("حد السرعة المنخفضة","Low-speed value"),
 modes:a("شريط الأنماط","Mode strip"),push:a("دفع خفيف","Light push"),
 /* unusual */
 cB0:a("الميل في البداية","Bank at the start"),pNH:a("أنف مرتفع","Nose high"),pNL:a("أنف منخفض","Nose low"),rec:a("استعِد","Recover"),
 NH:[a("افصل الطيار الآلي","Disconnect the autopilot"),a("خفّض المقدمة وزد القدرة","Lower the nose and add power"),a("سوِّ الجناحين","Level the wings"),a("عد إلى الطيران المستوي","Return to level flight")],
 NL:[a("افصل الطيار الآلي","Disconnect the autopilot"),a("خفّض القدرة","Reduce power"),a("سوِّ الجناحين","Level the wings"),a("ارفع المقدمة بلطف","Raise the nose gently"),a("عد إلى الطيران المستوي","Return to level flight")],
 sDec:a("السرعة تتناقص","Speed decreasing"),sInc:a("السرعة تتزايد","Speed increasing"),sSt:a("السرعة مستقرة","Speed steady"),cs:a("الحالة","Case"),trend:a("اتجاه السرعة","Speed trend"),
 lvl:a("مستوية","Level"),pw:a("القدرة","Power"),sig:a("السرعة والارتفاع يكشفان الوضع","Speed and altitude reveal the attitude")};
var SC={bg:"#0A0E13",ink:"#E8EDF2",mut:"#93A1AE",sky:"#2F6FB8",gnd:"#7A4E2A",tape:"rgba(16,20,26,0.82)",grn:"#2FA84F",yel:"#E8B923",wht:"#F2F2F2",red:"#E5484D",cyan:"#35C3E0",mag:"#D45AD0",amb:"#F2A33A"};

/* attitude: horizon, pitch ladder, bank scale, aircraft symbol, inside box (x,y,w,h) */
function pfAtt(g,x,y,w,h,pitch,bank,o){ o=o||{}; var cx=x+w/2, cy=y+h*(o.cy==null?0.5:o.cy), ppd=h/(o.span||40), R=Math.max(w,h)*2, k;
  g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.translate(cx,cy); g.rotate(-bank*DEG); g.translate(0,pitch*ppd);
  g.fillStyle=SC.sky; g.fillRect(-R,-R,2*R,R); g.fillStyle=SC.gnd; g.fillRect(-R,0,2*R,R); g.strokeStyle="#FFF"; g.lineWidth=1.5; g.beginPath(); g.moveTo(-R,0); g.lineTo(R,0); g.stroke();
  g.lineWidth=1; for(k=-30;k<=30;k+=5){ if(!k) continue; var yy=-k*ppd, L=(k%10?0.07:0.14)*w; if(Math.abs(k-pitch)>(o.span||40)*0.6) continue; g.beginPath(); g.moveTo(-L,yy); g.lineTo(L,yy); g.stroke();
  }
  g.restore();
  /* ladder numbers placed in canvas space so none falls outside the box or on the tapes */
  if(w>150){ var cb=Math.cos(-bank*DEG), sb=Math.sin(-bank*DEG), nx0=o.nx?o.nx[0]:x+8, nx1=o.nx?o.nx[1]:x+w-8;
    for(k=-30;k<=30;k+=10){ if(!k||Math.abs(k-pitch)>(o.span||40)*0.6) continue; var py=-k*ppd+pitch*ppd, L2=0.14*w+9;
      for(var sd=-1;sd<=1;sd+=2){ var X=cx+sd*L2*cb-py*sb, Y=cy+sd*L2*sb+py*cb; if(X>nx0+6&&X<nx1-6&&Y>y+8&&Y<y+h-8) K.tx(g,String(Math.abs(k)),X,Y,{s:8.5,c:"#FFF",m:true}); } } }
  /* bank scale and sky pointer */
  var ar=Math.min(w*0.42,h*0.42), A=[-60,-45,-30,-20,-10,0,10,20,30,45,60];
  g.save(); g.strokeStyle="#FFF"; g.lineWidth=1.2; g.beginPath(); g.arc(cx,cy,ar,-PI/2-PI/3,-PI/2+PI/3); g.stroke();
  for(k=0;k<A.length;k++){ var an=-PI/2+A[k]*DEG, l=(A[k]%30===0)?8:5; g.beginPath(); g.moveTo(cx+Math.cos(an)*ar,cy+Math.sin(an)*ar); g.lineTo(cx+Math.cos(an)*(ar+l),cy+Math.sin(an)*(ar+l)); g.stroke(); }
  var pa=-PI/2-bank*DEG; g.fillStyle="#FFF"; g.beginPath(); g.moveTo(cx+Math.cos(pa)*(ar-1),cy+Math.sin(pa)*(ar-1)); g.lineTo(cx+Math.cos(pa-0.07)*(ar-9),cy+Math.sin(pa-0.07)*(ar-9)); g.lineTo(cx+Math.cos(pa+0.07)*(ar-9),cy+Math.sin(pa+0.07)*(ar-9)); g.closePath(); g.fill();
  g.restore();
  /* aircraft symbol (fixed) */
  var sw2=Math.min(w*0.2,70); g.save(); g.strokeStyle="#111"; g.fillStyle="#F5C518"; g.lineWidth=1;
  g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx-sw2*0.5,cy+sw2*0.22); g.lineTo(cx-sw2*0.3,cy+sw2*0.22); g.lineTo(cx,cy+sw2*0.08); g.lineTo(cx+sw2*0.3,cy+sw2*0.22); g.lineTo(cx+sw2*0.5,cy+sw2*0.22); g.closePath(); g.fill(); g.stroke();
  g.fillRect(cx-sw2*1.05,cy-1.5,sw2*0.35,3); g.fillRect(cx+sw2*0.7,cy-1.5,sw2*0.35,3); g.restore(); }
/* speed tape: bands from the facts, optional marker (value, colour) */
function pfSpd(g,x,y,w,h,v,AR,o){ o=o||{}; var ppk=h/(o.span||60), cy=y+h/2, k, Y=function(s){ return cy-(s-v)*ppk; };
  g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.fillStyle=SC.tape; g.fillRect(x,y,w,h);
  var bx=x+w-6; function band(lo,hi,col,bw,xo){ var y1=Y(hi), y2=Y(lo); g.fillStyle=col; g.fillRect(bx-(xo||0),Math.min(y1,y2),bw,Math.abs(y2-y1)); }
  if(AR.w) band(AR.w[0],AR.w[1],SC.wht,3,4); if(AR.g) band(AR.g[0],AR.g[1],SC.grn,4,0); if(AR.y) band(AR.y[0],AR.y[1],SC.yel,4,0);
  if(AR.r!=null){ var yr=Y(AR.r); for(var q=0;q<12;q++){ g.fillStyle=q%2?SC.red:"#FFF"; g.fillRect(bx,yr-(q+1)*6,4,6); } }
  g.strokeStyle=SC.ink; g.lineWidth=1; var s0=Math.floor((v-(o.span||60)/2)/5)*5;
  for(k=s0;k<=v+(o.span||60)/2+5;k+=5){ if(k<0) continue; var yy=Y(k); g.beginPath(); g.moveTo(bx-(k%10?5:9),yy); g.lineTo(bx,yy); g.stroke(); if(k%10===0&&k>0&&Math.abs(yy-cy)>Math.max(15,h*0.12)/2+6&&yy>y+7&&yy<y+h-7) K.tx(g,String(k),bx-12,yy,{s:9,c:SC.ink,m:true,a:"right"}); }
  if(o.mark!=null){ var ym=Y(o.mark); g.strokeStyle=o.mc||SC.cyan; g.lineWidth=2.2; g.beginPath(); g.moveTo(x+1,ym); g.lineTo(bx,ym); g.stroke(); }
  g.restore();
  var bh=Math.max(15,h*0.12); g.save(); g.fillStyle="#000"; g.strokeStyle=o.vc||SC.ink; g.lineWidth=1.2; g.beginPath(); g.moveTo(x,cy-bh/2); g.lineTo(x+w-8,cy-bh/2); g.lineTo(x+w,cy); g.lineTo(x+w-8,cy+bh/2); g.lineTo(x,cy+bh/2); g.closePath(); g.fill(); g.stroke(); g.restore();
  K.tx(g,String(Math.round(v)),x+w/2-3,cy+0.5,{s:Math.min(13,bh*0.75),c:o.vc||SC.ink,m:true,w:700}); }
/* altitude tape */
function pfAlt(g,x,y,w,h,alt){ var ppf=h/600, cy=y+h/2, k, Y=function(a){ return cy-(a-alt)*ppf; };
  g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.fillStyle=SC.tape; g.fillRect(x,y,w,h); g.strokeStyle=SC.ink; g.lineWidth=1;
  var a0=Math.floor((alt-320)/20)*20; for(k=a0;k<=alt+320;k+=20){ var yy=Y(k); g.beginPath(); g.moveTo(x,yy); g.lineTo(x+(k%100?5:9),yy); g.stroke(); if(k%100===0&&Math.abs(yy-cy)>Math.max(15,h*0.12)/2+6&&yy>y+7&&yy<y+h-7) K.tx(g,String(k),x+12,yy,{s:9,c:SC.ink,m:true,a:"left"}); }
  g.restore(); var bh=Math.max(15,h*0.12); g.save(); g.fillStyle="#000"; g.strokeStyle=SC.ink; g.lineWidth=1.2; g.beginPath(); g.moveTo(x+w,cy-bh/2); g.lineTo(x+8,cy-bh/2); g.lineTo(x,cy); g.lineTo(x+8,cy+bh/2); g.lineTo(x+w,cy+bh/2); g.closePath(); g.fill(); g.stroke(); g.restore();
  K.tx(g,String(Math.round(alt/10)*10),x+w/2+3,cy+0.5,{s:Math.min(12,bh*0.72),c:SC.ink,m:true,w:700,mw:w-10}); }
/* heading arc at the bottom of a box */
function pfHdg(g,x,y,w,h,hdg){ var cx=x+w/2, r=Math.max(h*1.6,w*0.32), cy=y+r+h*0.32, k, L=["N","3","6","E","12","15","S","21","24","W","30","33"];
  g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.fillStyle="rgba(16,20,26,0.9)"; g.beginPath(); g.arc(cx,cy,r,0,PI2); g.fill(); g.strokeStyle=SC.ink; g.lineWidth=1;
  for(k=0;k<72;k++){ var dg=k*5, an=-PI/2+(dg-hdg)*DEG, l=k%2?4:8; if(Math.sin(an)>-0.2) continue; g.beginPath(); g.moveTo(cx+Math.cos(an)*r,cy+Math.sin(an)*r); g.lineTo(cx+Math.cos(an)*(r-l),cy+Math.sin(an)*(r-l)); g.stroke();
    var lx=cx+Math.cos(an)*(r-15), ly=cy+Math.sin(an)*(r-15); if(dg%30===0&&lx>x+8&&lx<x+w-8&&ly>y+18&&ly<y+h-6) K.tx(g,L[dg/30],lx,ly,{s:9,c:SC.ink,m:true,w:dg%90?400:700}); }
  g.restore(); g.save(); g.fillStyle="#000"; g.strokeStyle=SC.ink; g.fillRect(cx-19,y+1,38,14); g.strokeRect(cx-19,y+1,38,14); g.restore(); K.tx(g,String(Math.round(md(hdg,360))).padStart(3,"0")+"°",cx,y+8.5,{s:9.5,c:SC.ink,m:true,w:700}); }
function pfScreen(g,x,y,w,h,C){ g.save(); g.fillStyle="#05080B"; K.rr(g,x-3,y-3,w+6,h+6,8); g.fill(); g.fillStyle=SC.bg; g.fillRect(x,y,w,h); g.restore(); }

LAB.pfd=function(P){
  P=P||{}; var page=["pfd","eis","esp","unusual"].indexOf(P.page)>=0?P.page:"pfd";
  var AR=asiArcs(), RL=K.num("engine.tach_redline"), FLA=K.num("engine.tach_flash_above"), PMIN=K.num("oil.press_min"), PMAX=K.num("oil.press_max"), PN=K.rng("oil.press_normal"), TMAX=K.num("oil.temp_max_f"), LSP=K.num("esp.low_speed_protection");
  var ctl=[], tog=[], pre=[], act=null, onSet=null;
  function kt(v){ return nf(v)+" KIAS"; } function dg(v){ return nf(v)+"°"; }
  if(page==="pfd"){ ctl=[{k:"spd",ar:PF.cSpd,min:40,max:170,step:1,v:100,f:kt},{k:"pitch",ar:PF.cPit,min:-10,max:15,step:1,v:3,f:dg},{k:"bank",ar:PF.cBank,min:-45,max:45,step:5,v:15,f:dg}]; }
  else if(page==="eis"){ ctl=[{k:"rpm",ar:PF.cRpm,min:500,max:2900,step:10,v:2300,f:function(v){ return nf(v)+" RPM"; }},{k:"op",ar:PF.cOp,min:0,max:130,step:1,v:65,f:function(v){ return nf(v)+" psi"; }},
      {k:"ot",ar:PF.cOt,min:60,max:270,step:1,v:180,f:function(v){ return nf(v)+" °F"; }}]; tog=[{k:"fx",ar:PF.tX,v:false}]; }
  else if(page==="esp"){ ctl=[{k:"spd",ar:PF.cSpd,min:40,max:120,step:1,v:70,f:kt}]; tog=[{k:"ap",ar:PF.tAp,v:false},{k:"esp",ar:PF.tEsp,v:true}];
    pre=[{ar:PF.pSlow,set:{spd:LSP!=null?LSP-6:54,ap:false,esp:true}},{ar:PF.pAp,set:{spd:95,ap:true}}]; }
  else { ctl=[{k:"b0",ar:PF.cB0,min:0,max:60,step:5,v:30,f:dg}]; pre=[{ar:PF.pNH,set:{cs:0,i:0}},{ar:PF.pNL,set:{cs:1,i:0}}];
    act={ar:PF.rec,fn:function(st){ var n=(st.cs?PF.NL:PF.NH).length; st.i=(st.i|0)>=n?0:(st.i|0)+1; if(st.i===0) uInit(st); }};
    onSet=function(st,k){ if(k==="pre"||k==="b0"){ st.i=0; uInit(st); } }; }
  function vsOf(spd,pitch){ return spd*101.27*Math.sin(pitch*DEG); }
  function trOf(spd,bank){ return 9.80665*Math.tan(bank*DEG)/(spd*0.514444)/DEG; }
  /* unusual attitude targets: [pitch, bank factor, power 0..1, speed target] after i steps */
  function uTgt(st){ var i=st.i|0, B=st.b0;
    if(!st.cs){ if(i<2) return [18,B,0.6,52]; if(i<3) return [-1,B,1,100]; if(i<4) return [-1,0,1,105]; return [0,0,0.6,100]; }
    if(i<2) return [-15,B,0.6,160]; if(i<3) return [-15,B,0.1,140]; if(i<4) return [-12,0,0.1,125]; if(i<5) return [0,0,0.1,100]; return [0,0,0.6,100]; }
  function uInit(st){ var T=uTgt(st); st.up=T[0]; st.ub=T[1]; st.upw=T[2]; st.us=st.cs?120:85; }

  /* ---------------- pfd page ---------------- */
  function dPfd(g,W,H,st,C,M){ var t=st.t, hd=head(g,W,C,M,PF.capP,Math.abs(st.bank)>=5?PF.turning:PF.tapes,{line:C.hyd});
    var x0=M.pad, x1=W-M.pad, sx=x0+3, sy=hd.y0+5, sw=x1-x0-6, sh=H-M.pad-sy-3; pfScreen(g,sx,sy,sw,sh,C);
    var ah=sh*0.74, tw=Math.max(40,sw*0.11), aw=Math.max(46,sw*0.13), ty=sy+ah*0.08, th=ah*0.84, pv=st.pv+Math.sin(t*1.7)*0.4, bv=st.bv+Math.sin(t*1.1)*0.8;
    pfAtt(g,sx,sy,sw,ah,pv,bv,{nx:[sx+tw+6,sx+sw-aw-6]});
    pfSpd(g,sx+4,ty,tw,th,st.sv,AR,{}); pfAlt(g,sx+sw-aw-4,ty,aw,th,st.alt);
    /* trend: VS number above the altitude tape */
    K.tx(g,(st.vsv>=0?"+":"")+nf(Math.round(st.vsv/10)*10),sx+sw-aw/2-4,ty-7,{s:8.5,c:SC.mut,m:true});
    pfHdg(g,sx,sy+ah,sw,sh-ah,st.hd); }

  /* ---------------- engine strip ---------------- */
  function opZone(v){ if(PMIN!=null&&v<PMIN) return PF.zLo; if(PMAX!=null&&v>PMAX) return PF.zHi; if(PN&&v>=PN[0]&&v<=PN[1]) return PF.zG; return PF.zC; }
  function dEis(g,W,H,st,C,M){ var t=st.t, over=RL!=null&&st.rpm>RL, fl=FLA!=null&&st.rpm>FLA, oz=opZone(st.op), oh=TMAX!=null&&st.ot>TMAX, bad=over||oh||(oz!==PF.zG&&!st.fx);
    var msg=fl?PF.flash:over?PF.over:st.fx?PF.xLost:oz!==PF.zG?oz:oh?PF.zHi:PF.eOk, hd=head(g,W,C,M,PF.capE,msg,{line:fl||over||oh||oz===PF.zLo||oz===PF.zHi?C.power:(st.fx||oz!==PF.zG)?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, sx=x0+3, sy=hd.y0+5, sw=x1-x0-6, sh=H-M.pad-sy-3; pfScreen(g,sx,sy,sw,sh,C);
    var stw=Math.max(118,sw*0.34), mx0=sx+stw+2, mw=sw-stw-2;
    /* moving map (generic): drifting terrain blobs, range ring, own aircraft */
    g.save(); g.beginPath(); g.rect(mx0,sy,mw,sh); g.clip(); g.fillStyle="#0E1A12"; g.fillRect(mx0,sy,mw,sh); var off=md(t*12,120);
    for(var k=-1;k<5;k++){ for(var j=0;j<3;j++){ var bx=mx0+(j+0.3)*mw/3+((k*53)%47), by=sy+k*60+off-60; g.fillStyle=(k*2+j)%4?"#14301C":"#2E2F17"; g.beginPath(); g.ellipse(bx,by,mw*0.2,22,0.5+0.3*((k+j)%2),0,PI2); g.fill(); } }
    g.strokeStyle="rgba(255,255,255,0.25)"; g.setLineDash([3,4]); g.beginPath(); g.arc(mx0+mw/2,sy+sh*0.62,Math.min(mw,sh)*0.35,0,PI2); g.stroke(); g.setLineDash([]);
    g.strokeStyle=SC.mag; g.lineWidth=2; g.beginPath(); g.moveTo(mx0+mw/2,sy+sh*0.62); g.lineTo(mx0+mw/2,sy); g.stroke(); g.restore();
    K.top(g,mx0+mw/2,sy+sh*0.62,Math.min(30,mw*0.15),0,C,{fill:"#FFF",line:"#FFF"});
    /* strip */
    g.save(); g.fillStyle="#0D1117"; g.fillRect(sx,sy,stw,sh); g.restore();
    var px=sx+8, pw=stw-16, rR=Math.min(pw*0.4,sh*0.2), rcx=sx+stw/2, rcy=sy+rR+10, mxR=Math.max(3000,Math.ceil(((FLA||RL||2700)+100)/500)*500), RA=function(v){ return PI+cl(v/mxR,0,1)*PI; };
    /* tachometer: a half-circle scale, the red line from the facts, needle and digital value */
    g.save(); g.lineCap="butt"; g.strokeStyle="#3A424C"; g.lineWidth=Math.max(3,rR*0.12); g.beginPath(); g.arc(rcx,rcy,rR,PI,PI2); g.stroke();
    if(RL!=null){ g.strokeStyle=SC.red; g.lineWidth=3; var ra=RA(RL); g.beginPath(); g.moveTo(rcx+Math.cos(ra)*(rR-7),rcy+Math.sin(ra)*(rR-7)); g.lineTo(rcx+Math.cos(ra)*(rR+7),rcy+Math.sin(ra)*(rR+7)); g.stroke(); }
    for(var q=0;q<=mxR;q+=500){ var qa=RA(q); g.strokeStyle=SC.ink; g.lineWidth=1; g.beginPath(); g.moveTo(rcx+Math.cos(qa)*(rR-4),rcy+Math.sin(qa)*(rR-4)); g.lineTo(rcx+Math.cos(qa)*(rR+4),rcy+Math.sin(qa)*(rR+4)); g.stroke(); }
    var na=RA(st.rv); g.strokeStyle=over?SC.red:"#FFF"; g.lineWidth=2.2; g.lineCap="round"; g.beginPath(); g.moveTo(rcx,rcy); g.lineTo(rcx+Math.cos(na)*(rR-2),rcy+Math.sin(na)*(rR-2)); g.stroke(); g.restore();
    var rTxt=String(Math.round(st.rpm)), blink=fl&&md(t*3,1)<0.5; g.save(); g.fillStyle=blink?SC.red:"#000"; g.fillRect(rcx-22,rcy+3,44,15); g.restore();
    K.tx(g,rTxt,rcx,rcy+11,{s:10.5,c:blink?"#FFF":over?SC.red:SC.ink,m:true,w:700}); K.tx(g,"RPM",rcx,rcy-rR*0.42,{s:8.5,c:SC.mut,m:true});
    function hbar(y,lab,v,mn,mxv,zones,reds,x){ var bw=pw, h=6; K.tx(g,lab,px,y,{s:8.5,c:SC.mut,m:true,a:"left"}); g.save(); g.fillStyle="#2A3038"; g.fillRect(px,y+7,bw,h);
      zones.forEach(function(z){ g.fillStyle=z[2]; g.fillRect(px+bw*(z[0]-mn)/(mxv-mn),y+7,bw*(z[1]-z[0])/(mxv-mn),h); });
      reds.forEach(function(r){ var rx=px+bw*(r-mn)/(mxv-mn); g.fillStyle=SC.red; g.fillRect(rx-1,y+4,2.5,h+6); }); g.restore();
      if(x){ redX(g,px,y+1,bw,h+12,{power:SC.red}); return; }
      var vx=px+bw*cl((v-mn)/(mxv-mn),0,1); g.save(); g.fillStyle="#FFF"; g.beginPath(); g.moveTo(vx,y+7); g.lineTo(vx-4,y+1); g.lineTo(vx+4,y+1); g.closePath(); g.fill(); g.restore(); }
    var y1=rcy+28, gap=Math.max(24,Math.min(44,(sy+sh-y1-10)/3));
    var PMX=Math.max(PMAX!=null?PMAX+15:130,130), pz=[]; if(PN) pz.push([PN[0],PN[1],SC.grn]); var pr=[]; if(PMIN!=null) pr.push(PMIN); if(PMAX!=null) pr.push(PMAX);
    hbar(y1,"OIL PRES",st.ov,0,PMX,pz,pr,st.fx); if(!st.fx) K.tx(g,String(Math.round(st.op)),px+pw,y1,{s:8.5,c:oz===PF.zG?SC.ink:(oz===PF.zC?SC.yel:SC.red),m:true,a:"right",w:700});
    var TMN=50, TMX=Math.max(TMAX!=null?TMAX+25:270,270), tz=TMAX!=null?[[TMAX,TMX,"rgba(229,72,77,0.55)"]]:[], trd=TMAX!=null?[TMAX]:[];
    hbar(y1+gap,"OIL TEMP",st.tv,TMN,TMX,tz,trd,false); K.tx(g,String(Math.round(st.ot)),px+pw,y1+gap,{s:8.5,c:oh?SC.red:SC.ink,m:true,a:"right",w:700});
    var fy=y1+gap*2; if(fy+18<sy+sh){ K.tx(g,"FUEL",px,fy,{s:8.5,c:SC.mut,m:true,a:"left"}); var fw=(pw-30)/2, fq=0.7-md(t*0.002,0.1);
      g.save(); g.fillStyle="#2A3038"; g.fillRect(px+18,fy+7,fw,6); g.fillRect(px+30+fw,fy+7,fw,6); g.fillStyle=SC.cyan; g.fillRect(px+18,fy+7,fw*fq,6); g.fillRect(px+30+fw,fy+7,fw*(fq-0.01),6); g.restore();
      K.tx(g,"L",px+10,fy+10,{s:8.5,c:SC.mut,m:true}); K.tx(g,"R",px+24+fw,fy+10,{s:8.5,c:SC.mut,m:true}); }
    if(fl&&RL!=null){ var pa2=RA(RL); K.ping(g,rcx+Math.cos(pa2)*rR,rcy+Math.sin(pa2)*rR,10,t,C.power); } }

  /* ---------------- esp + autopilot ---------------- */
  function espOn(st){ return st.esp&&!st.ap&&LSP!=null&&st.spd<LSP; }
  function dEsp(g,W,H,st,C,M){ var t=st.t, on=espOn(st), msg=st.ap?PF.apOn:!st.esp?PF.off:on?PF.act:PF.idle, hd=head(g,W,C,M,PF.capS,msg,{line:on?C.accent:st.ap?C.hyd:C.line});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, sx=x0+3, sy=hd.y0+5, sw=Math.min(wd*0.6,wd-130), sh=H-M.pad-sy-3; pfScreen(g,sx,sy,sw,sh,C);
    /* mode strip */
    var mh=Math.max(15,sh*0.12), cells=st.ap?[["AP",SC.grn],["HDG",SC.grn],["ALT",SC.grn]]:[["—",SC.mut],["—",SC.mut],["—",SC.mut]];
    g.save(); g.fillStyle="#000"; g.fillRect(sx,sy,sw,mh); g.restore(); for(var k=0;k<3;k++){ var cx=sx+sw*(k+0.5)/3; if(k) line(g,[[sx+sw*k/3,sy+2],[sx+sw*k/3,sy+mh-2]],"#333",1); if(cells[k][0]) K.tx(g,cells[k][0],cx,sy+mh/2,{s:Math.min(11,mh*0.65),c:cells[k][1],m:true,w:700}); }
    var ay=sy+mh, ah=sh-mh, tw=Math.max(40,sw*0.16);
    pfAtt(g,sx,ay,sw,ah,st.pv+Math.sin(t*1.5)*0.3,Math.sin(t*0.9)*1.2,{nx:[sx+tw+6,sx+sw-4]});
    pfSpd(g,sx+4,ay+ah*0.08,tw,ah*0.84,st.sv,AR,{mark:LSP,mc:SC.cyan,span:50,vc:on?SC.amb:SC.ink});
    /* right: the control wheel with a light push, and the side icon */
    var rx=sx+sw+12, rw=x1-rx, icx=rx+rw*0.5, icy=sy+sh*0.35, il=Math.min(rw*0.85,110);
    K.icon(g,icx,icy,il,st.pv*1.5,C,{prop:true,gear:false});
    if(on){ var pu=0.5+0.5*Math.sin(t*5); K.arrow(g,icx-il*0.42,icy-il*0.2-6,icx-il*0.42,icy-il*0.2+10+pu*4,C.accent,2.2); }
    /* control column seen from the side: panel on the left (towards the nose), the wheel moves forward when pushed */
    var wy=sy+sh*0.72, wh=Math.min(sh*0.22,34), pnx=rx+rw*0.18, push=on?(6+3*Math.sin(t*5)):0, wx=rx+rw*0.62-push;
    g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.25); g.fillRect(pnx-5,wy-wh*0.9,5,wh*1.8); g.strokeStyle=K.mix(C.panel,C.ink,0.6); g.lineWidth=3; g.lineCap="round";
    g.beginPath(); g.moveTo(pnx,wy); g.lineTo(wx,wy); g.stroke(); g.lineWidth=4; g.beginPath(); g.moveTo(wx,wy-wh*0.5); g.lineTo(wx,wy+wh*0.5); g.stroke(); g.restore();
    if(on){ K.arrow(g,wx+26,wy-wh*0.7,wx+6,wy-wh*0.7,C.accent,2); K.tx(g,PF.push,(pnx+wx)/2+8,wy+wh*0.5+12,{s:M.sm,c:C.accent,mw:rw}); }
    else K.tx(g,st.ap?PF.tAp:PF.tEsp,(pnx+wx)/2+8,wy+wh*0.5+12,{s:M.sm,c:C.muted,mw:rw}); }

  /* ---------------- unusual attitudes ---------------- */
  function dUn(g,W,H,st,C,M){ var t=st.t, L=st.cs?PF.NL:PF.NH, n=L.length, i=st.i|0, done=i>=n, T=uTgt(st), dS=T[3]-st.us;
    var msg=done?PF.lvl+" · "+G.done:(i===0?(st.cs?PF.sInc:PF.sDec):L[i-1]+" · "+G.done), hd=head(g,W,C,M,st.cs?PF.pNL:PF.pNH,msg,{line:done?C.hyd:i===0?C.power:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, sx=x0+3, sy=hd.y0+5, sw=Math.min(wd*0.52,wd-150), sh=H-M.pad-sy-3; pfScreen(g,sx,sy,sw,sh,C);
    var tw=Math.max(36,sw*0.17), aw=Math.max(42,sw*0.2);
    pfAtt(g,sx,sy,sw,sh,st.up+Math.sin(t*1.9)*0.3,st.ub+Math.sin(t*1.3)*0.6,{span:50,nx:[sx+tw+6,sx+sw-aw-6]});
    pfSpd(g,sx+3,sy+sh*0.08,tw,sh*0.84,st.us,AR,{span:50}); pfAlt(g,sx+sw-aw-3,sy+sh*0.08,aw,sh*0.84,st.alt);
    /* speed trend arrow on the tape */
    if(Math.abs(dS)>3){ var ax=sx+3+tw+5, ay=sy+sh/2; K.arrow(g,ax,ay,ax,ay-cl(dS,-40,40)*sh*0.008,dS>0?SC.mag:SC.mag,2); }
    /* power bar */
    var pbx=sx+sw+8; bar(g,pbx,sy+sh*0.12,7,sh*0.6,st.upw,C.accent,C,{v:true}); K.tx(g,PF.pw,pbx,sy+sh*0.12+sh*0.6+11,{s:8.5,c:C.muted,a:"left",mw:60});
    /* steps */
    var lx=pbx+24, rh=Math.min(28,(sh-4)/n); steps(g,L,done?n:i,lx,x1,sy+2,rh,C,M,{});
    if(!M.ph&&sy+2+rh*n+M.sm+6<H-M.pad){ K.tx(g,PF.sig,x1,sy+4+rh*n+M.sm,{s:8.5,c:C.muted,a:"right",mw:x1-lx}); } }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, onSet:onSet,
    eq:page==="pfd"?[a("معدل الانعطاف = g × ظل زاوية الميلان ÷ V","Rate of turn = g · tan(bank) ÷ V"),"VS ≈ V · sin(pitch)"]:[],
    init:function(st){ st.sv=st.spd||100; st.pv=0; st.bv=0; st.hd=60; st.alt=4500; st.vsv=0; st.rv=st.rpm||2300; st.ov=st.op||65; st.tv=st.ot||180; st.cs=st.cs|0; st.i=st.i|0;
      if(page==="unusual") uInit(st); },
    calc:function(st){},
    step:function(st,dt){ var t=st.t;
      if(page==="pfd"){ st.sv=ez(st.sv,st.spd+Math.sin(t*2.1)*0.6,dt,2); st.pv=ez(st.pv,st.pitch,dt,2); st.bv=ez(st.bv,st.bank,dt,2);
        var vs=vsOf(st.sv,st.pv); st.vsv=ez(st.vsv,vs,dt,1.5); st.alt=cl(st.alt+st.vsv/60*dt,0,14000); st.hd=md(st.hd+trOf(Math.max(40,st.sv),st.bv)*dt,360); }
      else if(page==="eis"){ st.rv=ez(st.rv,st.rpm+Math.sin(t*7)*6,dt,3); st.ov=ez(st.ov,st.op+Math.sin(t*3)*0.6,dt,2); st.tv=ez(st.tv,st.ot,dt,1); }
      else if(page==="esp"){ var on=espOn(st); st.sv=ez(st.sv,st.spd+Math.sin(t*1.8)*0.7,dt,2); st.pv=ez(st.pv,on?1+Math.sin(t*5)*0.6-3:4+Math.sin(t*0.7)*0.4,dt,on?1.2:1.5); }
      else { var T=uTgt(st); st.up=ez(st.up,T[0],dt,0.9); st.ub=ez(st.ub,T[1],dt,1.1); st.upw=ez(st.upw,T[2],dt,2); st.us=ez(st.us,T[3],dt,0.25);
        st.alt=cl(st.alt+vsOf(st.us,st.up)/60*dt,500,12000); }
    },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(page==="eis") dEis(g,W,H,st,C,M); else if(page==="esp") dEsp(g,W,H,st,C,M); else if(page==="unusual") dUn(g,W,H,st,C,M); else dPfd(g,W,H,st,C,M); },
    ro:function(st){
      if(page==="pfd"){ var r=[[PF.band,arcOf(AR,st.spd)],[PF.cPit,dg(st.pitch)],[PF.cBank,dg(st.bank)],[PF.vs,(st.pitch>0?"+":"")+nf(Math.round(vsOf(st.spd,st.pitch)/10)*10)+" fpm"],[PF.turn,nf(Math.abs(trOf(st.spd,st.bank)),1)+" °/s"]];
        if(K.ft("cockpit.display_size")) r.push([PF.disp,K.ft("cockpit.display_size")]); return r; }
      if(page==="eis"){ var over=RL!=null&&st.rpm>RL, fl=FLA!=null&&st.rpm>FLA, re=[[PF.cRpm,fl?PF.flash:over?PF.over:PF.below]]; if(RL!=null) re.push([PF.rl,K.ft("engine.tach_redline")]); if(FLA!=null) re.push([PF.fl,K.ft("engine.tach_flash_above")]);
        re.push([PF.cOp,st.fx?PF.xLost:opZone(st.op)]); re.push([PF.cOt,TMAX!=null&&st.ot>TMAX?PF.zHi:PF.tOk]); return re; }
      if(page==="esp"){ var on=espOn(st), rs=[[PF.tAp,st.ap?G.on:G.off],[PF.tEsp,st.esp?G.on:G.off],[PF.prot,on?PF.act:st.ap?PF.apOn:PF.idle]]; if(LSP!=null) rs.push([PF.lim,K.ft("esp.low_speed_protection")]); rs.push([G.meaning,PF.light]); return rs; }
      var L=st.cs?PF.NL:PF.NH, i=st.i|0, n=L.length; return [[PF.cs,st.cs?PF.pNL:PF.pNH],[G.step,(Math.min(i,n))+" / "+n],[G.act,i<n?L[i]:G.done],[PF.trend,i>=n?PF.sSt:st.cs?(i<2?PF.sInc:PF.sDec):(i<2?PF.sDec:PF.sInc)],[G.meaning,PF.sig]]; }
  };
};

/* =====================================================================================================================
   13. avionics_net — P={view:"lru"|"hazard"|"abnormal"}. Generic unit names only (no maker's model codes or brand names).
   Display size, the standby battery minimum, the standby-instrument battery minimum and its delivery year come from verified facts.
   Terrain colour thresholds and traffic ranges are not verified: colours are explained in words, no numbers.
   ===================================================================================================================== */
var AV={capL:a("الشاشتان والوحدات البعيدة","The two displays and the remote units"),capH:a("عروض تجنب المخاطر","Hazard avoidance displays"),capA:a("التنبيهات والوضع الاحتياطي","Alerts and reversionary mode"),
 cFail:a("الوحدة المعطلة","Failed unit"),none:a("لا عطل","No failure"),pfd:a("الشاشة الرئيسية","Primary display"),mfd:a("الشاشة متعددة الوظائف","Multi-function display"),aud:a("الصوت","Audio"),
 U:[a("بيانات الهواء ADC","Air data ADC"),"AHRS",a("المقياس المغناطيسي","Magnetometer"),a("وحدة المحرك","Engine unit"),
    a("الاتصال والملاحة","Radios and navigation"),a("المرسل المجيب","Transponder"),a("لوحة الصوت","Audio panel")],
 LOST:[a("السرعة والارتفاع والسرعة العمودية","Airspeed, altitude and vertical speed"),a("الموقف والاتجاه","Attitude and heading"),a("الاتجاه","Heading"),a("شريط المحرك","Engine strip"),
    a("الاتصال والملاحة","Radios and navigation"),a("رد المرسل للرادار","Transponder reply to radar"),a("توزيع الصوت","Audio routing")],
 lost:a("المفقود","Lost"),still:a("ما زال يعمل","Still working"),rest:a("بقية العرض","The rest of the display"),allOk:a("كل البيانات تصل","All data arriving"),
 xMsg:a("X حمراء: المعلومة لا الطائرة","Red X: the data, not the aircraft"),src:a("ابدأ بالمصدر قبل الشاشة","Start from the source, not the display"),disp:a("حجم الشاشة","Display size"),
 /* hazard */
 cAlt:a("ارتفاعك","Your altitude"),tTrf:a("الحركة الجوية","Traffic"),tTer:a("التضاريس","Terrain"),tWx:a("الطقس عبر وصلة البيانات","Datalink weather"),
 lFar:a("حركة بعيدة","Distant traffic"),lNear:a("حركة قريبة","Nearby traffic"),lTA:a("تنبيه حركة","Traffic advisory"),lRed:a("أحمر: عند ارتفاعك أو أعلى","Red: at or above you"),
 lYel:a("أصفر: أدنى منك بقليل","Yellow: a little below you"),lOld:a("ممتلئ: صورة متأخرة","Filled: a delayed picture"),lNow:a("متقطع: العاصفة الآن","Dashed: the storm now"),
 look:a("انظر إلى الخارج","Look outside"),rel:a("الألوان نسبية لارتفاعك","Colours are relative to your altitude"),only:a("تظهر الطائرات التي تبث فقط","Only aircraft that broadcast appear"),
 late:a("الطقس متأخر دائماً: للتخطيط لا للمرور","Weather is always late: for planning, not for threading"),hTag:a("الرقم: فرق الارتفاع بالمئات","The number: height difference in hundreds"),noL:a("لا طبقات","No layers"),
 /* abnormal */
 cLvl:a("مستوى التنبيه","Alert level"),LV:[a("إشعار: معلومة","Advisory: information"),a("تنبيه احترازي: انتبه قريباً","Caution: attend soon"),a("تحذير: تصرف فوراً","Warning: act now")],
 LVS:[a("إشعار","Advisory"),a("تنبيه احترازي","Caution"),a("تحذير","Warning")],cX:a("علامة X على","Red X on"),
 XS:[a("لا شيء","Nothing"),a("بيانات الهواء","Air data"),a("الموقف والاتجاه","Attitude and heading"),a("حساس في المحرك","An engine sensor")],
 tRev:a("الشاشة الرئيسية تعطلت","Primary display failed"),ack:a("اعترف بالتنبيه","Acknowledge the alert"),acked:a("تم الاعتراف","Acknowledged"),tone:a("صوت يتكرر","Repeating tone"),
 revM:a("الشاشة الأخرى تعرض الطيران والمحرك","The other display shows flight and engine"),fly:a("طِر أولاً، ثم افهم وأكّد","Fly first, then understand and confirm"),
 stbyB:a("البطارية الاحتياطية: على الأقل","Standby battery: at least"),gB:a("الجهاز الاحتياطي الإلكتروني: على الأقل","Electronic standby instrument: at least"),after:a("في الطائرات المسلّمة بعد","In aircraft delivered after"),
 mode:a("الوضع","Mode"),norm:a("عادي","Normal"),revN:a("احتياطي","Reversionary"),off:a("مطفأة","Off")};

/* a small generic flight display: tapes, horizon, heading; o.xs speed/alt X, o.xa attitude X, o.xh heading X, o.xp transponder X, o.eng engine strip on the left */
function avPfd(g,x,y,w,h,t,C,o){ o=o||{}; pfScreen(g,x,y,w,h,C); var ex=o.eng?Math.max(26,w*0.2):0, ax=x+ex, aw=w-ex, hh=Math.max(10,h*0.18), ah=h-hh, tw=Math.max(12,aw*0.13);
  pfAtt(g,ax,y,aw,ah,2+Math.sin(t*1.3)*0.8,8*Math.sin(t*0.4),{});
  if(o.xa){ g.save(); g.fillStyle="#0A0E13"; g.fillRect(ax+tw,y,aw-2*tw,ah); g.restore(); redX(g,ax+aw*0.3,y+ah*0.15,aw*0.4,ah*0.7,{power:SC.red}); }
  g.save(); g.fillStyle=SC.tape; g.fillRect(ax+1,y+ah*0.1,tw,ah*0.8); g.fillRect(ax+aw-tw-1,y+ah*0.1,tw,ah*0.8); g.restore();
  if(o.xs){ redX(g,ax+1,y+ah*0.1,tw,ah*0.8,{power:SC.red}); redX(g,ax+aw-tw-1,y+ah*0.1,tw,ah*0.8,{power:SC.red}); }
  else { var sc=md(t*8,10); g.save(); g.strokeStyle=SC.ink; g.lineWidth=1; for(var k=0;k<8;k++){ var yy=y+ah*0.1+md(k*ah*0.1+sc,ah*0.8); g.beginPath(); g.moveTo(ax+tw-4,yy); g.lineTo(ax+tw,yy); g.moveTo(ax+aw-tw-1,yy); g.lineTo(ax+aw-tw+3,yy); g.stroke(); } g.restore(); }
  g.save(); g.fillStyle="#10151B"; g.fillRect(ax,y+ah,aw,hh); g.restore();
  if(o.xh) redX(g,ax+aw*0.35,y+ah,aw*0.3,hh,{power:SC.red}); else { var hd=md(t*6,30); g.save(); g.strokeStyle=SC.ink; g.lineWidth=1; for(var q=0;q<10;q++){ var xx=ax+aw*0.3+md(q*aw*0.04-hd*aw*0.004,aw*0.4); g.beginPath(); g.moveTo(xx,y+ah+2); g.lineTo(xx,y+ah+5); g.stroke(); } g.restore(); }
  if(o.xp) redX(g,ax+aw-tw*1.6,y+ah+1,tw*1.5,hh-2,{power:SC.red}); else { g.save(); g.fillStyle=SC.grn; g.fillRect(ax+aw-tw*1.4,y+ah+hh*0.35,tw*1.1,hh*0.3); g.restore(); }
  if(o.eng) avEng(g,x,y,ex,h,t,o.xe); }
function avEng(g,x,y,w,h,t,xe){ g.save(); g.fillStyle="#0D1117"; g.fillRect(x,y,w,h); g.restore(); var bw=w-8, k;
  for(k=0;k<4;k++){ var yy=y+h*(0.12+k*0.2), f=[0.66,0.55,0.62,0.7][k]+Math.sin(t*(1.3+k*0.4))*0.02; g.save(); g.fillStyle="#2A3038"; g.fillRect(x+4,yy,bw,4); g.fillStyle=k===2?SC.cyan:SC.grn; g.fillRect(x+4,yy,bw*f,4); g.restore();
    if(xe&&k===1) redX(g,x+2,yy-4,bw+4,12,{power:SC.red}); } }
function avMfd(g,x,y,w,h,t,C,o){ o=o||{}; pfScreen(g,x,y,w,h,C); var ex=Math.max(26,w*0.22), cb=Math.max(9,h*0.13);
  g.save(); g.beginPath(); g.rect(x+ex,y+cb,w-ex,h-cb); g.clip(); g.fillStyle="#0E1A12"; g.fillRect(x+ex,y+cb,w-ex,h-cb); var off=md(t*8,40);
  for(var k=-1;k<4;k++){ g.fillStyle=k%2?"#14301C":"#2E2F17"; g.beginPath(); g.ellipse(x+ex+(w-ex)*(0.3+0.25*(k%3)),y+cb+k*40+off,(w-ex)*0.25,14,0.5,0,PI2); g.fill(); }
  g.strokeStyle=SC.mag; g.lineWidth=1.6; g.beginPath(); g.moveTo(x+ex+(w-ex)/2,y+cb+(h-cb)*0.7); g.lineTo(x+ex+(w-ex)/2,y+cb); g.stroke(); g.restore();
  K.top(g,x+ex+(w-ex)/2,y+cb+(h-cb)*0.7,Math.min(18,w*0.08),0,C,{fill:"#FFF",line:"#FFF"});
  g.save(); g.fillStyle="#000"; g.fillRect(x,y,w,cb); g.fillStyle=SC.grn; g.fillRect(x+w*0.08,y+cb*0.35,w*0.18,cb*0.3); g.fillStyle=SC.cyan; g.fillRect(x+w*0.6,y+cb*0.35,w*0.18,cb*0.3); g.restore();
  if(o.xc) redX(g,x+2,y,w-4,cb,{power:SC.red}); if(o.xm){ g.save(); g.fillStyle="rgba(0,0,0,0.6)"; g.fillRect(x+ex,y+cb,w-ex,h-cb); g.restore(); }
  avEng(g,x,y+cb,ex,h-cb,t,false); if(o.xe) redX(g,x+2,y+cb+2,ex-4,h-cb-4,{power:SC.red}); }

LAB.avionics_net=function(P){
  P=P||{}; var view=["lru","hazard","abnormal"].indexOf(P.view)>=0?P.view:"lru";
  var DS=K.ft("cockpit.display_size"), SB=K.ft("elec.stby_batt_min"), GB=K.ft("elec.gi275_batt_min"), GY=K.num("cockpit.gi275_after");
  var ctl=[], tog=[], pre=[], act=null, onSet=null;
  if(view==="lru"){ ctl=[{k:"fail",ar:AV.cFail,min:0,max:7,step:1,v:0,f:function(v){ return v?AV.U[v-1]:AV.none; }}]; act={ar:G.next,fn:function(st){ st.fail=((st.fail|0)+1)%8; }}; }
  else if(view==="hazard"){ ctl=[{k:"alt",ar:AV.cAlt,min:0,max:100,step:5,v:50,f:function(v){ return nf(v)+" %"; }}]; tog=[{k:"trf",ar:AV.tTrf,v:true},{k:"ter",ar:AV.tTer,v:true},{k:"wx",ar:AV.tWx,v:false}]; }
  else { ctl=[{k:"lvl",ar:AV.cLvl,min:0,max:2,step:1,v:2,f:function(v){ return AV.LVS[v]; }},{k:"x",ar:AV.cX,min:0,max:3,step:1,v:0,f:function(v){ return AV.XS[v]; }}]; tog=[{k:"rev",ar:AV.tRev,v:false}];
    act={ar:AV.ack,fn:function(st){ st.ack=true; }}; onSet=function(st,k){ if(k==="lvl") st.ack=false; }; }

  /* ---------------- lru ---------------- */
  function dLru(g,W,H,st,C,M){ var t=st.t, f=st.fail|0, hd=head(g,W,C,M,AV.capL,f?AV.LOST[f-1]+" · "+AV.lost:AV.allOk,{line:f?C.power:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, dh=hA*(M.ph?0.44:0.5), aw2=Math.max(10,wd*0.05), dw=(wd-aw2-12)/2;
    var px=x0, mx=x0+dw+aw2+12, ax=x0+dw+6;
    avPfd(g,px,y0,dw,dh,t,C,{xs:f===1,xa:f===2,xh:f===2||f===3,xp:f===6}); avMfd(g,mx,y0,dw,dh,t,C,{xe:f===4,xc:f===5});
    g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.15); g.fillRect(ax,y0,aw2,dh); g.restore(); for(var q=0;q<5;q++) dot(g,ax+aw2/2,y0+dh*(0.15+q*0.17),Math.max(1.5,aw2*0.18),f===7?K.mix(C.panel,C.ink,0.3):C.ctrl);
    if(f===7) redX(g,ax-2,y0,aw2+4,dh,C);
    var by=y0+dh+10; line(g,[[x0+dw*0.5,y0+dh],[x0+dw*0.5,by]],K.mix(C.panel,C.ctrl,0.7),2); line(g,[[mx+dw*0.5,y0+dh],[mx+dw*0.5,by]],K.mix(C.panel,C.ctrl,0.7),2); line(g,[[ax+aw2/2,y0+dh],[ax+aw2/2,by]],K.mix(C.panel,C.ctrl,0.7),2);
    line(g,[[x0+6,by],[x1-6,by]],K.mix(C.panel,C.ctrl,0.7),2.4);
    /* units in two rows */
    /* units in two rows. Each box is as wide as its label (the canvas English layer measures the English) plus an equal share of the
       spare width; a lower-row unit climbs to the bus through the nearest gap of the upper row. Links first, boxes over them */
    var rows=[[0,1,2],[3,4,5,6]], bh=Math.max(20,Math.min(36,(H-M.pad-by-18)/2-6)), gap=6, lay=rows.map(function(us,r){
      var n=us.length, tw=us.map(function(u){ return K.tw(g,AV.U[u],8.5,500,false)+12; }), tot=tw.reduce(function(a,b){ return a+b; },0)+gap*(n-1),
        ws=tot<=wd?tw.map(function(w){ return w+(wd-tot)/n; }):us.map(function(){ return (wd-gap*(n-1))/n; }), xs=[], x=x0;
      ws.forEach(function(w){ xs.push(x); x+=w+gap; }); return {us:us,xs:xs,ws:ws,yy:by+12+r*(bh+gap+(r?0:2))}; });
    var gaps=lay[0].xs.slice(1).map(function(x){ return x-gap/2; });
    lay.forEach(function(L,r){ L.us.forEach(function(u,i){ var xx=L.xs[i], bw=L.ws[i], yy=L.yy, dead=f===u+1, cxu=xx+bw/2, lk=[[cxu,yy],[cxu,by]];
      if(r===1){ var gx=gaps.reduce(function(a,b){ return Math.abs(b-cxu)<Math.abs(a-cxu)?b:a; }), ch=yy-gap/2-1; lk=[[cxu,yy],[cxu,ch],[gx,ch],[gx,by]]; }
      if(u===2) lk=[[xx,yy+bh/2],[xx-gap/2,yy+bh/2]];
      line(g,lk,dead?K.mix(C.panel,C.ink,0.2):K.mix(C.panel,C.ctrl,0.6),1.6); if(!dead) tokens(g,lk,t+i*0.3,2,2,C.ctrl,u===2?10:-28); }); });
    lay.forEach(function(L){ L.us.forEach(function(u,i){ var xx=L.xs[i], bw=L.ws[i], yy=L.yy, dead=f===u+1;
      box(g,xx,yy,bw,bh,C,dead?C.power:C.sys,{on:dead,t:AV.U[u],s:8.5}); if(dead){ redX(g,xx,yy,bw,bh,C); K.ping(g,xx+bw/2,yy+bh/2,bh*0.6,t,C.power); } }); });
    if(!f) tokens(g,[[x0+6,by],[x1-6,by]],t,8,2,C.ctrl,40); else tokens(g,[[x0+6,by],[x1-6,by]],t,5,2,C.ctrl,40); }

  /* ---------------- hazard ---------------- */
  function hgt(u,v){ return 0.36+0.24*Math.sin(u*1.3+0.3)*Math.cos(v*1.1)+0.16*Math.sin(u*0.7-v*1.9)+0.08*Math.cos(u*2.3+v*0.9); }
  function dHaz(g,W,H,st,C,M){ var t=st.t, any=st.trf||st.ter||st.wx, hd=head(g,W,C,M,AV.capH,!any?AV.noL:st.wx?AV.late:st.ter?AV.rel:AV.look,{line:st.wx?C.accent:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, sw=Math.min(wd*0.58,hA*1.5), sx=x0+2, sy=y0+2, sh=hA-4, cx=sx+sw/2, cy=sy+sh*0.62, R=Math.min(sw,sh)*0.42;
    pfScreen(g,sx,sy,sw,sh,C); g.save(); g.beginPath(); g.rect(sx,sy,sw,sh); g.clip(); g.fillStyle="#0B1410"; g.fillRect(sx,sy,sw,sh);
    var own=0.25+st.alt/100*0.7;
    if(st.ter){ var nx=22, ny=16, cw=sw/nx, ch=sh/ny, sc=t*0.03; for(var i=0;i<nx;i++){ for(var j=0;j<ny;j++){ var h=hgt(i*0.26,j*0.26-sc), rel=h-own; if(rel<-0.16) continue; g.fillStyle=rel>=-0.05?"rgba(229,72,77,0.72)":"rgba(232,185,35,0.6)"; g.fillRect(sx+i*cw,sy+j*ch,cw+0.5,ch+0.5); } } }
    if(st.wx){ var dx=sw*0.12, wxp=[[0.25,0.25],[0.72,0.3]]; for(var k=0;k<2;k++){ var bx=sx+sw*wxp[k][0], by=sy+sh*wxp[k][1]; g.fillStyle="rgba(47,168,79,0.55)"; g.beginPath(); g.ellipse(bx,by,sw*0.12,sh*0.09,0.4,0,PI2); g.fill();
        g.fillStyle="rgba(232,185,35,0.7)"; g.beginPath(); g.ellipse(bx,by,sw*0.07,sh*0.05,0.4,0,PI2); g.fill(); g.fillStyle="rgba(229,72,77,0.8)"; g.beginPath(); g.ellipse(bx,by,sw*0.03,sh*0.025,0.4,0,PI2); g.fill();
        var mv=dx*(0.6+0.4*md(t*0.12,1)); g.strokeStyle="#FFF"; g.setLineDash([3,3]); g.lineWidth=1.2; g.beginPath(); g.ellipse(bx+mv,by+mv*0.3,sw*0.12,sh*0.09,0.4,0,PI2); g.stroke(); g.setLineDash([]); } }
    g.strokeStyle="rgba(255,255,255,0.3)"; g.setLineDash([3,4]); g.lineWidth=1; g.beginPath(); g.arc(cx,cy,R,0,PI2); g.stroke(); g.beginPath(); g.arc(cx,cy,R*0.5,0,PI2); g.stroke(); g.setLineDash([]); g.restore();
    K.top(g,cx,cy,Math.min(22,sw*0.08),0,C,{fill:"#FFF",line:"#FFF"});
    if(st.trf){ var T=[[0.9,-0.6,0.15,"+08",0],[0.55,0.9,0.4,"−05",1],[0.28,-0.35,0.9,"+02",2]];
      for(var q=0;q<3;q++){ var a0=T[q][0]+t*0.05*(q===2?0:1), rr=R*(q===2?(0.75-0.35*md(t*0.06,1)):T[q][2]+0.6), tx=cx+Math.cos(a0*PI2/2+T[q][1])*rr, ty=cy+Math.sin(a0*PI2/2+T[q][1])*rr*0.8;
        if(tx<sx+10||tx>sx+sw-10||ty<sy+10||ty>sy+sh-10) continue; var s=6;
        g.save(); g.lineWidth=1.5; if(T[q][4]===2){ g.fillStyle=SC.yel; g.beginPath(); g.arc(tx,ty,s,0,PI2); g.fill(); } else { g.beginPath(); g.moveTo(tx,ty-s); g.lineTo(tx+s,ty); g.lineTo(tx,ty+s); g.lineTo(tx-s,ty); g.closePath(); if(T[q][4]===1){ g.fillStyle="#FFF"; g.fill(); } else { g.strokeStyle="#FFF"; g.stroke(); } } g.restore();
        K.tx(g,T[q][3],tx,ty-s-7,{s:8.5,c:T[q][4]===2?SC.yel:"#FFF",m:true}); if(T[q][4]===2) K.ping(g,tx,ty,s*2,t,C.accent); } }
    /* legend */
    var lx=sx+sw+12, lw=x1-lx, items=[]; if(st.trf){ items.push(["d",AV.lFar]); items.push(["D",AV.lNear]); items.push(["o",AV.lTA]); } if(st.ter){ items.push(["r",AV.lRed]); items.push(["y",AV.lYel]); } if(st.wx){ items.push(["f",AV.lOld]); items.push(["s",AV.lNow]); }
    var rh=Math.min(26,(hA-4)/Math.max(1,items.length));
    for(var m=0;m<items.length;m++){ var iy=y0+rh*(m+0.5), ix=x1-8, it=items[m][0], c2=K.mix(C.panel,C.ink,0.85);
      g.save(); g.lineWidth=1.5; if(it==="d"||it==="D"){ g.beginPath(); g.moveTo(ix,iy-5); g.lineTo(ix+5,iy); g.lineTo(ix,iy+5); g.lineTo(ix-5,iy); g.closePath(); if(it==="D"){ g.fillStyle=c2; g.fill(); } else { g.strokeStyle=c2; g.stroke(); } }
      else if(it==="o"){ g.fillStyle=SC.yel; g.beginPath(); g.arc(ix,iy,5,0,PI2); g.fill(); } else if(it==="r"||it==="y"){ g.fillStyle=it==="r"?SC.red:SC.yel; g.fillRect(ix-5,iy-5,10,10); }
      else if(it==="f"){ g.fillStyle=SC.grn; g.beginPath(); g.ellipse(ix,iy,6,4,0,0,PI2); g.fill(); } else { g.strokeStyle=c2; g.setLineDash([2,2]); g.beginPath(); g.ellipse(ix,iy,6,4,0,0,PI2); g.stroke(); } g.restore();
      K.tx(g,items[m][1],ix-12,iy,{s:M.sm,c:C.ink,a:"right",mw:lw-20}); }
    if(st.trf&&items.length*rh+rh<hA&&!M.ph) K.tx(g,AV.hTag,x1,y0+rh*items.length+rh*0.5,{s:8.5,c:C.muted,a:"right",mw:lw}); }

  /* ---------------- abnormal ---------------- */
  function dAbn(g,W,H,st,C,M){ var t=st.t, lv=st.lvl|0, col=[C.ink,SC.yel,SC.red][lv], hd=head(g,W,C,M,AV.capA,st.rev?AV.revM:st.x?AV.xMsg:AV.LV[lv],{line:st.rev?C.accent:lv===2?C.power:lv===1?C.accent:C.line});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, dw=(wd-10)/2, dh=Math.min(hA*0.6,dw*0.72), lx=x0+dw+10, sp=st.rvp;
    var xo={xs:st.x===1,xa:st.x===2,xh:st.x===2,xe:st.x===3};
    /* left screen: the primary display (dark when failed); right: the MFD, or the flight display plus engine strip in reversion */
    if(sp<0.98) avPfd(g,x0,y0,dw,dh,t,C,{xs:xo.xs,xa:xo.xa,xh:xo.xh});
    if(sp>0.02){ g.save(); g.globalAlpha=sp; pfScreen(g,x0,y0,dw,dh,C); g.restore(); if(sp>0.5) K.tx(g,AV.off,x0+dw/2,y0+dh/2,{s:M.sm,c:C.muted}); }
    if(sp>0.5) avPfd(g,lx,y0,dw,dh,t,C,{xs:xo.xs,xa:xo.xa,xh:xo.xh,eng:true,xe:xo.xe}); else avMfd(g,lx,y0,dw,dh,t,C,{xe:xo.xe});
    if(sp>0.02&&sp<0.98){ var mvx=x0+(lx-x0)*sp; g.save(); g.strokeStyle=C.accent; g.lineWidth=2; g.strokeRect(mvx,y0,dw,dh); g.restore(); }
    /* alert box on the active flight display */
    var fx=(sp>0.5?lx:x0), abw=Math.min(dw*0.42,90), abh=Math.max(12,dh*0.14), abx=fx+dw-abw-4, aby=y0+dh-abh-4, fl=!st.ack&&md(t*2,1)<0.5;
    g.save(); g.fillStyle=fl?col:"#000"; g.strokeStyle=col; g.lineWidth=1.2; g.fillRect(abx,aby,abw,abh); g.strokeRect(abx,aby,abw,abh); g.restore();
    K.tx(g,["ADVISORY","CAUTION","WARNING"][lv],abx+abw/2,aby+abh/2+0.5,{s:Math.min(9.5,abh*0.7),c:fl?"#000":col,m:true,w:700,mw:abw-4});
    if(lv===2&&!st.ack) ear(g,fx+dw-abw-18,aby+abh/2,8,t,C,C.power);
    /* the alert ladder */
    var ly=y0+dh+10, rh=Math.min(22,(H-M.pad-ly)/3);
    for(var k=2;k>=0;k--){ var yy=ly+(2-k)*rh, c=[K.mix(C.panel,C.ink,0.7),SC.yel,SC.red][k], on=k===lv;
      if(on){ g.save(); g.fillStyle=K.alpha(c,0.15); K.rr(g,x0,yy+1,wd,rh-2,5); g.fill(); g.strokeStyle=c; g.lineWidth=1.3; g.stroke(); g.restore(); }
      g.save(); g.fillStyle=c; g.fillRect(x1-14,yy+rh/2-4,8,8); g.restore(); K.tx(g,AV.LV[k],x1-22,yy+rh/2,{s:M.sm,c:on?C.ink:C.muted,a:"right",w:on?600:400,mw:wd*0.62});
      if(on&&!M.ph&&(st.ack||k===2)) K.tx(g,st.ack?AV.acked:AV.tone,x0+8,yy+rh/2,{s:8.5,c:C.muted,a:"left",mw:wd*0.3}); } }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, onSet:onSet, eq:[],
    init:function(st){ st.ack=false; st.rvp=st.rev?1:0; },
    calc:function(st){},
    step:function(st,dt){ if(view==="abnormal") st.rvp=ez(st.rvp,st.rev?1:0,dt,2.5); },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(view==="hazard") dHaz(g,W,H,st,C,M); else if(view==="abnormal") dAbn(g,W,H,st,C,M); else dLru(g,W,H,st,C,M); },
    ro:function(st){
      if(view==="lru"){ var f=st.fail|0, r=[[AV.cFail,f?AV.U[f-1]:AV.none],[AV.lost,f?AV.LOST[f-1]:G.none],[AV.still,f?AV.rest:AV.allOk],[G.act,AV.src]]; if(DS) r.push([AV.disp,DS]); return r; }
      if(view==="hazard"){ return [[AV.tTrf,st.trf?AV.only:G.off],[AV.tTer,st.ter?AV.rel:G.off],[AV.tWx,st.wx?AV.late:G.off],[G.act,AV.look]]; }
      var a2=[[AV.cLvl,AV.LV[st.lvl|0]],[AV.cX,AV.XS[st.x|0]],[AV.mode,st.rev?AV.revN:AV.norm]]; if(SB) a2.push([AV.stbyB,SB]); if(GB) a2.push([AV.gB,GB]); if(GY!=null) a2.push([AV.after,String(GY)]); return a2; }
  };
};

/* =====================================================================================================================
   14. radio — P={mode:"elt"|"audio"|"radar"|"phrase"}. The ELT frequencies come from the verified fact (elt.freqs_im); no 406 MHz,
   no emergency VHF value, no transponder codes. Radio frequencies in the audio view are marked as examples; call signs are invented.
   ===================================================================================================================== */
var RD={capE:a("جهاز إرسال الطوارئ","Emergency locator transmitter"),capA:a("لوحة الصوت والراديو والمرسل المجيب","Audio panel, radios and transponder"),capR:a("الرادار ومتابعة الرحلة","Radar and flight following"),
 capP:a("بناء النداء اللاسلكي","Building a radio call"),
 /* elt */
 cG:a("شدة التباطؤ","Deceleration"),tArm:a("المفتاح على ARM","Switch on ARM"),tRev:a("الجهاز مركب بالعكس","Unit installed backwards"),impact:a("اصطدام / إعادة ضبط","Impact / reset"),
 elt:a("جهاز الطوارئ","ELT"),sens:a("حساس الصدمة","Crash sensor"),ant:a("الهوائي","Antenna"),rem:a("المفتاح البعيد","Remote switch"),
 sOff:a("مطفأ: لن يعمل","Off: it will not work"),sArm:a("جاهز: ينتظر صدمة","Armed: waiting for an impact"),sTx:a("يبث على الترددين","Transmitting on both frequencies"),
 weak:a("الصدمة أضعف من حد الحساس","Impact below the sensor threshold"),wrongD:a("الاتجاه معكوس: الحساس لم يشعر","Direction reversed: the sensor did not feel it"),
 fr:a("الترددات","Frequencies"),st:a("الحالة","State"),arrow:a("السهم نحو المقدمة","Arrow towards the nose"),test:a("الاختبار حسب تعليمات الصانع فقط","Test only as the maker instructs"),thr:a("حد الحساس","Sensor threshold"),
 /* audio */
 cMic:a("الميكروفون على","Microphone on"),cX:a("وضع المرسل المجيب","Transponder mode"),tL1:a("استمع إلى COM1","Listen to COM1"),tL2:a("استمع إلى COM2","Listen to COM2"),flip:a("بدّل تردد COM1","Flip COM1 frequency"),
 act:a("نشط","Active"),stb:a("احتياطي","Standby"),ex:a("الترددات مثال","Frequencies are examples"),hear:a("ما تسمعه","What you hear"),mic:a("صوتك يذهب إلى","Your voice goes to"),
 XM:[a("STBY: لا يرد على الرادار","STBY: no reply to radar"),a("ON: يرد بالرمز","ON: replies with the code"),a("ALT: يرد بالرمز والارتفاع","ALT: replies with code and altitude")],
 code:a("الرمز من المراقب","The code comes from ATC"),reply:a("رد","Reply"),miss:a("تسمع جهازاً وترسل على آخر","You listen to one radio and talk on another"),okA:a("تسمع وترسل على الجهاز نفسه","You listen and talk on the same radio"),
 none:a("لا تسمع شيئاً","You hear nothing"),head:a("السماعة","Headset"),
 /* radar */
 cClk:a("موقع الحركة على الساعة","Traffic clock position"),cCrab:a("زاوية التصحيح للريح","Wind correction angle"),tFF:a("متابعة الرحلة","Flight following"),
 call:a("حركة في موقع الساعة","Traffic at clock position"),track:a("المسار الأرضي","Ground track"),nose:a("المقدمة","Nose"),fromT:a("الساعة تُحسب من المسار لا من المقدمة","The clock is counted from the track, not the nose"),
 noFF:a("بلا متابعة: لا تنبيهات من المراقب","No flight following: no calls from ATC"),eyes:a("الرادار عين إضافية لا بديل","Radar is an extra eye, not a replacement"),look:a("انظر هناك","Look there"),you:a("أنت","You"),
 /* phrase */
 cStn:a("جهة الاتصال","Station"),STN:[a("المراقبة الأرضية","Ground control"),a("برج المطار","Tower")],tErr:a("خطأ في إعادة القراءة","Mistake in the readback"),
 B:[a("استمع أولاً","Listen first"),a("من تنادي","Who you call"),a("من أنت","Who you are"),a("أين أنت","Where you are"),a("ماذا تريد","What you want"),a("تعليمات المراقب","ATC instruction"),a("إعادة القراءة","Readback"),a("المراقب يصحح","ATC corrects")],
 pilot:a("الطيار","Pilot"),atc:a("المراقب","ATC"),sample:a("نداء افتراضي","Invented call sign"),block:a("الكتلة","Block"),words:a("العبارة","Words"),
 listen:a("لا تقاطع غيرك","Do not cut anyone off"),other:a("طائرة أخرى تتكلم","Another aircraft talking")};
var PH=[["Example Ground","Birjis One Two","at the school ramp","request taxi","Birjis One Two, taxi runway three four via Alpha","Taxi runway three four via Alpha, Birjis One Two","Taxi runway three four via Bravo, Birjis One Two","Birjis One Two, negative, via Alpha"],
        ["Example Tower","Birjis One Two","holding short runway three four","ready for departure","Birjis One Two, runway three four, cleared for takeoff","Runway three four, cleared for takeoff, Birjis One Two","Runway one four, cleared for takeoff, Birjis One Two","Birjis One Two, negative, runway three four"]];

function waves(g,x,y,r,t,col,n,dir){ g.save(); g.strokeStyle=col; g.lineWidth=1.5; for(var k=0;k<(n||3);k++){ var f=md(t*0.9+k/(n||3),1); g.globalAlpha=(1-f)*0.9; g.beginPath(); if(dir==null) g.arc(x,y,r*(0.3+f),0,PI2); else g.arc(x,y,r*(0.3+f),dir-0.8,dir+0.8); g.stroke(); } g.restore(); }

LAB.radio=function(P){
  P=P||{}; var mode=["elt","audio","radar","phrase"].indexOf(P.mode)>=0?P.mode:"elt";
  var FR=K.ft("elt.freqs_im"), THR=60;
  var ctl=[], tog=[], pre=[], act=null, onSet=null;
  if(mode==="elt"){ ctl=[{k:"g",ar:RD.cG,min:0,max:100,step:5,v:80,f:function(v){ return nf(v)+" %"; }}]; tog=[{k:"arm",ar:RD.tArm,v:true},{k:"rev",ar:RD.tRev,v:false}];
    act={ar:RD.impact,fn:function(st){ if(st.tx){ st.tx=false; st.why=0; return; } st.shk=1; if(!st.arm) st.why=1; else if(st.rev) st.why=3; else if(st.g<THR) st.why=2; else { st.tx=true; st.why=0; } }};
    onSet=function(st,k){ if(k==="arm"&&!st.arm) st.tx=false; }; }
  else if(mode==="audio"){ ctl=[{k:"mic",ar:RD.cMic,min:1,max:2,step:1,v:1,f:function(v){ return "COM"+v; }},{k:"xm",ar:RD.cX,min:0,max:2,step:1,v:2,f:function(v){ return ["STBY","ON","ALT"][v]; }}];
    tog=[{k:"l1",ar:RD.tL1,v:true},{k:"l2",ar:RD.tL2,v:false}]; act={ar:RD.flip,fn:function(st){ st.sw=!st.sw; st.fp=0; }}; }
  else if(mode==="radar"){ ctl=[{k:"clk",ar:RD.cClk,min:1,max:12,step:1,v:2,f:function(v){ return String(v); }},{k:"crab",ar:RD.cCrab,min:-20,max:20,step:5,v:15,f:function(v){ return nf(v)+"°"; }}]; tog=[{k:"ff",ar:RD.tFF,v:true}]; }
  else { ctl=[{k:"stn",ar:RD.cStn,min:0,max:1,step:1,v:0,f:function(v){ return RD.STN[v]; }}]; tog=[{k:"err",ar:RD.tErr,v:false}]; act={ar:G.next,fn:function(st){ var n=st.err?8:7; st.i=((st.i|0)+1)%n; st.bt=0; }};
    onSet=function(st,k){ if(k==="stn"||k==="err"){ st.i=0; st.bt=0; } }; }

  function eltState(st){ return st.tx?RD.sTx:!st.arm?RD.sOff:RD.sArm; }
  /* ---------------- elt ---------------- */
  function dElt(g,W,H,st,C,M){ var t=st.t, why=st.why|0, msg=st.tx?RD.sTx:why===1?RD.sOff:why===2?RD.weak:why===3?RD.wrongD:eltState(st), hd=head(g,W,C,M,RD.capE,msg,{line:st.tx?C.power:why?C.accent:st.arm?C.hyd:C.line});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, sh=st.shk*Math.sin(t*60)*3, ah=hA*0.56;
    g.save(); g.translate(sh,0); var T=K.acFit("side",{x:x0+wd*0.04,y:y0+M.fs+4,w:wd*0.92,h:ah-M.fs-4},{}); K.ac(g,T,C,{int:true,keep:["elt"],hi:{elt:st.tx?C.power:C.accent},al:0.95});
    var ep=K.pc(T,"elt")||[x0+wd*0.6,y0+ah*0.5], vb=K.pb(T,"vertical_stabilizer"), axp=vb?vb[0]+vb[2]*0.3:ep[0]+20, ayp=vb?vb[1]+vb[3]*0.62:ep[1]-30;
    line(g,[[ep[0],ep[1]],[axp,ep[1]-4],[axp,ayp]],K.mix(C.panel,C.ctrl,0.7),1.6); line(g,[[axp,ayp],[axp,ayp-12]],C.ink,2);
    if(st.tx) waves(g,axp,ayp-12,Math.min(60,ah*0.5),t,C.power,3); g.restore();
    if(st.arm&&!st.tx) K.ping(g,ep[0],ep[1],18,t*0.6,C.hyd); K.tx(g,RD.elt,ep[0],ep[1]+15,{s:M.sm,c:st.tx?C.power:C.accent,w:600,mw:wd*0.3});
    if(FR) K.tx(g,FR,axp,y0+M.fs*0.6,{s:M.fs,c:st.tx?C.power:C.muted,m:true,w:700});
    if(st.shk>0.05) spark(g,x0+wd*0.06,y0+ah*0.6,st.shk*14,C,st.shk);
    /* bottom row: the unit with its arrow and lamp, the ARM switch, the deceleration bar with the threshold mark (no number) */
    var by=y0+ah+6, bh=H-M.pad-by-M.sm-6, c3=(wd-16)/3;
    var ux=x1-c3, dirA=st.rev?1:-1; box(g,ux,by,c3,bh,C,C.sys,{on:st.tx}); var ax=ux+c3/2, ay=by+bh*0.5, al=c3*0.3;
    K.arrow(g,ax-dirA*al,ay,ax+dirA*al,ay,st.rev?C.power:C.hyd,2.2); if(st.arm&&!st.tx) K.flow(g,[[ax-dirA*al,ay+bh*0.18],[ax+dirA*al,ay+bh*0.18]],t,K.alpha(C.hyd,0.7),2,{v:18}); var led=st.tx&&md(t*2,1)<0.5; dot(g,ux+c3-10,by+10,4.5,led?C.power:st.arm?C.hyd:K.mix(C.panel,C.ink,0.3));
    K.tx(g,RD.arrow,ax,by+bh+M.sm*0.7+2,{s:8.5,c:st.rev?C.power:C.muted,mw:c3});
    var sx=x1-c3*1.5-8, ss=Math.min(16,bh*0.32); sw(g,sx-12,by+bh*0.5,ss,st.arm,C,null,{hi:!st.arm});
    K.tx(g,"ARM",sx-12+ss*0.6,by+bh*0.5-ss*0.35,{s:8.5,c:st.arm?C.hyd:C.muted,m:true,a:"left",w:st.arm?700:400}); K.tx(g,"OFF",sx-12+ss*0.6,by+bh*0.5+ss*0.35,{s:8.5,c:st.arm?C.muted:C.power,m:true,a:"left",w:st.arm?400:700});
    K.tx(g,RD.rem,sx,by+bh+M.sm*0.7+2,{s:8.5,c:C.muted,mw:c3});
    var gx=x0, gw=c3, gy=by+bh*0.5-4; bar(g,gx,gy,gw,8,st.g/100,st.g>=THR?C.power:C.accent,C); line(g,[[gx+gw*THR/100,gy-5],[gx+gw*THR/100,gy+13]],C.ink,2);
    K.tx(g,RD.cG,gx+gw/2,by+bh+M.sm*0.7+2,{s:8.5,c:C.muted,mw:c3}); K.tx(g,RD.thr,gx+gw*THR/100,gy-12,{s:8.5,c:C.muted,mw:c3}); }

  /* ---------------- audio ---------------- */
  function radioIcon(g,x,y,w,h,lab,on,C){ box(g,x,y,w,h,C,on?C.ctrl:C.struct,{on:on,t:lab,s:8.5}); line(g,[[x+w*0.8,y],[x+w*0.8,y-10]],C.ink,1.6); }
  function dAud(g,W,H,st,C,M){ var t=st.t, rx=[st.l1,st.l2], mic=st.mic|0, mis=!rx[mic-1]&&(rx[0]||rx[1]), msg=!rx[0]&&!rx[1]?RD.none:mis?RD.miss:RD.okA, hd=head(g,W,C,M,RD.capA,msg,{line:mis||(!rx[0]&&!rx[1])?C.power:C.hyd});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0;
    /* radio display bar (example frequencies), always left-to-right */
    var ry=y0, rh=Math.min(hA*0.36,70), rw=wd*0.62, rx0=x0, rowH=rh/2, k;
    pfScreen(g,rx0,ry,rw,rh,C); var F1=st.sw?["121.900","118.300"]:["118.300","121.900"], F2=["126.700","119.100"], fp=st.fp, ptt=md(t*0.25,1)<0.35;
    for(k=0;k<2;k++){ var yy=ry+rowH*(k+0.5), F=k?F2:F1, act2=k===mic-1, al1=k===0?0.35+0.65*fp:1;
      K.tx(g,"COM"+(k+1),rx0+8,yy,{s:9,c:act2?SC.grn:SC.mut,m:true,w:700,a:"left"});
      K.tx(g,F[0],rx0+rw*0.42,yy,{s:Math.min(13,rowH*0.42),c:act2?SC.grn:SC.ink,m:true,w:700,mw:rw*0.3,al:al1}); K.tx(g,F[1],rx0+rw*0.76,yy,{s:Math.min(11,rowH*0.34),c:SC.cyan,m:true,mw:rw*0.26,al:al1});
      if(k===0&&fp<1){ g.save(); g.globalAlpha=1-fp; K.arrow(g,rx0+rw*0.63,yy,rx0+rw*0.55,yy,SC.cyan,1.6); g.restore(); }
      if(act2&&ptt) K.tx(g,"TX",rx0+rw-12,yy,{s:8.5,c:SC.amb,m:true,w:700}); }
    K.tx(g,RD.act,rx0+rw*0.42,ry+rh+9,{s:8.5,c:C.muted,mw:rw*0.3}); K.tx(g,RD.stb,rx0+rw*0.76,ry+rh+9,{s:8.5,c:C.muted,mw:rw*0.26}); if(!M.ph) K.tx(g,RD.ex,rx0+2,ry+rh+9,{s:8.5,c:C.muted,a:"left",mw:rw*0.2});
    /* audio panel buttons on the right */
    var px=x0+rw+12, pw=x1-px, bh=Math.min(24,(rh-6)/2), bw=(pw-6)/2;
    for(k=0;k<2;k++){ var on=mic===k+1; box(g,px+k*(bw+6),ry,bw,bh,C,on?C.hyd:C.struct,{on:on,t:"MIC "+(k+1),s:8.5}); var on2=rx[k]; box(g,px+k*(bw+6),ry+bh+6,bw,bh,C,on2?C.ctrl:C.struct,{on:on2,t:"COM"+(k+1),s:8.5}); }
    /* routing: radios, headset, microphone */
    var ly=ry+rh+M.sm+18, lh=H-M.pad-ly; if(lh<34) return;
    var rbw=Math.min(70,wd*0.17), rbh=Math.min(22,lh*0.36), r1x=x0, r2x=x0+wd*0.5-rbw, rby=ly+8, hx=x0+wd*0.3-rbw*0.3, hy=rby+rbh+Math.max(10,lh*0.3), hr=Math.min(13,lh*0.22);
    for(k=0;k<2;k++){ var rxx=k?r2x:r1x; radioIcon(g,rxx,rby,rbw,rbh,"COM"+(k+1),rx[k]||mic===k+1,C);
      var lis=[[rxx+rbw*0.4,rby+rbh],[rxx+rbw*0.4,hy],[hx+(k?hr+3:-hr-3),hy]]; if(rx[k]){ line(g,lis,K.mix(C.panel,C.ctrl,0.7),1.6); tokens(g,lis,t+k*0.4,3,2,C.ctrl,24); }
      if(mic===k+1){ var mp=[[hx,hy+hr*0.9],[hx,hy+hr*0.9+6],[rxx+rbw*0.62,hy+hr*0.9+6],[rxx+rbw*0.62,rby+rbh]]; line(g,mp,K.mix(C.panel,C.accent,0.7),1.6); if(ptt){ tokens(g,mp,t,3,2,C.accent,30); waves(g,rxx+rbw*0.8,rby-10,18,t,C.accent,2,-PI/2); } } }
    g.save(); g.strokeStyle=C.ink; g.lineWidth=2.2; g.beginPath(); g.arc(hx,hy,hr,PI,PI2); g.stroke(); g.fillStyle=C.ink; g.fillRect(hx-hr-3,hy-2,6,hr*0.8); g.fillRect(hx+hr-3,hy-2,6,hr*0.8); g.restore();
    if(rx[0]||rx[1]) ear(g,hx+hr+10,hy-hr*0.2,hr*0.7,t,C,C.ctrl); if(!M.ph) K.tx(g,RD.head,hx,hy+hr+16,{s:8.5,c:C.muted});
    /* transponder box */
    var tx0=x0+wd*0.6, tw=x1-tx0, th=Math.min(36,lh-6), ty=ly+(lh-th)/2+4, xm=st.xm|0; pfScreen(g,tx0,ty,tw,th,C);
    K.tx(g,"XPDR",tx0+8,ty+th*0.3,{s:8.5,c:SC.mut,m:true,a:"left"}); K.tx(g,"– – – –",tx0+tw*0.5,ty+th*0.64,{s:11,c:xm?SC.grn:SC.mut,m:true,w:700});
    K.tx(g,["STBY","ON","ALT"][xm],tx0+tw-8,ty+th*0.3,{s:9,c:xm?SC.grn:SC.amb,m:true,w:700,a:"right"}); var rp=xm&&md(t*1.3,1)<0.15; dot(g,tx0+tw-10,ty+th*0.72,3.5,rp?SC.grn:"#333");
    if(xm) waves(g,tx0+tw/2,ty-2,20,t,K.alpha(C.ctrl,0.8),2,-PI/2); }

  /* ---------------- radar ---------------- */
  function dRad(g,W,H,st,C,M){ var t=st.t, hd=head(g,W,C,M,RD.capR,st.ff?RD.fromT:RD.noFF,{line:st.ff?C.hyd:C.line});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, R=Math.min(hA*0.48,wd*0.22), cx=x0+R+4, cy=y0+hA/2, k;
    /* scope */
    g.save(); g.fillStyle="#04140A"; g.beginPath(); g.arc(cx,cy,R,0,PI2); g.fill(); g.strokeStyle="rgba(60,220,120,0.3)"; g.lineWidth=1; for(k=1;k<=3;k++){ g.beginPath(); g.arc(cx,cy,R*k/3,0,PI2); g.stroke(); }
    var sa=md(t*1.2,PI2); g.beginPath(); g.moveTo(cx,cy); g.arc(cx,cy,R,sa-0.5,sa); g.closePath(); g.fillStyle="rgba(60,220,120,0.18)"; g.fill();
    g.strokeStyle="rgba(60,220,120,0.9)"; g.lineWidth=1.5; g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx+Math.cos(sa)*R,cy+Math.sin(sa)*R); g.stroke(); g.restore();
    var own=[cx-R*0.1,cy+R*0.25], ca=st.clk/12*PI2-PI/2, oth=[own[0]+Math.cos(ca)*R*0.38,own[1]+Math.sin(ca)*R*0.38], B=[[own,1],[oth,0],[[cx+R*0.5,cy-R*0.55],0],[[cx-R*0.55,cy-R*0.3],0]];
    for(k=0;k<B.length;k++){ var p=B[k][0], ang=md(Math.atan2(p[1]-cy,p[0]-cx),PI2), age=md(sa-ang,PI2)/PI2, al=Math.max(0.15,1-age*1.3); dot(g,p[0],p[1],B[k][1]?3.5:3,B[k][1]?"#9CF5B8":"#3CDC78",al); }
    /* right: your aircraft from above with the track line, clock positions counted from the track */
    var bx=cx+R+14, bw=x1-bx, top=y0+(st.ff?M.fs+8:0), ox=bx+bw*0.5, oy=top+(H-M.pad-top)*0.5, rc=Math.min(bw*0.4,(H-M.pad-top)*0.42);
    g.save(); g.strokeStyle=K.alpha(C.ink,0.18); g.lineWidth=1; g.beginPath(); g.arc(ox,oy,rc,0,PI2); g.stroke(); g.restore();
    for(k=1;k<=12;k++){ var an=k/12*PI2-PI/2, on=k===st.clk; K.tx(g,String(k),ox+Math.cos(an)*rc,oy+Math.sin(an)*rc,{s:on?M.fs:8.5,c:on?C.accent:C.muted,m:true,w:on?700:400}); }
    line(g,[[ox,oy+rc*0.7],[ox,oy-rc*0.8]],C.hyd,1.6,[5,4]); var lgy=H-M.pad-5, lgw=K.tx(g,RD.track,x1,lgy,{s:8.5,c:C.hyd,a:"right"}); line(g,[[x1-lgw-26,lgy],[x1-lgw-6,lgy]],C.hyd,1.6,[5,4]);
    K.top(g,ox,oy,Math.min(36,rc*0.7),st.cv,C,{}); var na=(st.cv-90)*DEG; line(g,[[ox,oy],[ox+Math.cos(na)*rc*0.55,oy+Math.sin(na)*rc*0.55]],C.ink,1,[2,3]);
    var ta=st.clk/12*PI2-PI/2, tx=ox+Math.cos(ta)*rc*0.7, ty=oy+Math.sin(ta)*rc*0.7; K.top(g,tx,ty,Math.min(20,rc*0.36),st.clk*30+170,C,{fill:C.accent,line:C.accent});
    if(st.ff){ K.ping(g,tx,ty,10,t,C.accent); var bub=y0+M.fs*0.5, tw2=K.tx(g,RD.call,x1,bub,{s:M.sm,c:C.accent,a:"right",w:600,mw:bw-24}); K.tx(g,String(st.clk),x1-tw2-8,bub,{s:M.fs,c:C.accent,a:"right",m:true,w:700}); }
    K.tx(g,RD.you,ox+rc*0.28,oy+rc*0.12,{s:8.5,c:C.muted,a:"left"}); }

  /* ---------------- phrase ---------------- */
  function dPhr(g,W,H,st,C,M){ var t=st.t, L=PH[st.stn|0], n=st.err?8:7, i=(st.i|0)%n, hd=head(g,W,C,M,RD.capP,RD.B[i],{line:i===7?C.power:i>=5?C.ctrl:C.accent});
    var x0=M.pad, x1=W-M.pad, wd=x1-x0, y0=hd.y0+4, hA=H-M.pad-y0, k;
    /* the four parts of the first call as numbered slots (2 x 2), filled in order */
    var gw=(wd-8)/2, gh=Math.min(56,hA*0.24), sz=M.ph?9:10.5;
    for(k=0;k<4;k++){ var col=k%2, row=k>>1, sx=col?x0:x0+gw+8, sy=y0+row*(gh+6), done=i>k, cur=i===k+1, sl=cur?sm(0,1,st.bt*2.5):1;
      g.save(); K.rr(g,sx,sy,gw,gh,7); g.fillStyle=done?K.alpha(C.accent,cur?0.2:0.1):K.surf(C,0.07); g.fill(); g.lineWidth=cur?1.8:1; g.strokeStyle=done?C.accent:C.line; if(!done) g.setLineDash([4,3]); g.stroke(); g.restore();
      g.save(); g.fillStyle=done?C.accent:K.mix(C.panel,C.ink,0.35); g.beginPath(); g.arc(sx+gw-12,sy+gh*0.3,7,0,PI2); g.fill(); g.restore(); K.tx(g,String(k+1),sx+gw-12,sy+gh*0.3+0.5,{s:8.5,c:C.panel,w:700});
      K.tx(g,RD.B[k+1],sx+gw-24,sy+gh*0.3,{s:8.5,c:done?C.accent:C.muted,a:"right",w:600,mw:gw-34});
      if(done) K.tx(g,L[k],sx+gw/2,sy+gh*0.68,{s:sz,c:C.ink,mw:gw-12,al:sl});
      else line(g,[[sx+14,sy+gh*0.72],[sx+gw-14,sy+gh*0.72]],K.mix(C.panel,C.ink,0.25),1,[2,4]); }   /* a blank to fill, not an empty box */
    /* ATC instruction and the readback as bubbles: ATC on the left, the pilot on the right */
    var by=y0+2*(gh+6)+4, bh=Math.min(30,(H-M.pad-by-4)/3), items=[];
    if(i>=5) items.push([5,L[4],0]); if(i>=6) items.push([6,st.err?L[6]:L[5],1]); if(i>=7) items.push([7,L[7],0]);
    if(i===0&&by+bh<H-M.pad){ var ow=Math.min(wd*0.4,150); g.save(); g.fillStyle=K.alpha(C.ctrl,0.14); K.rr(g,x0,by,ow,bh-2,8); g.fill(); g.strokeStyle=C.ctrl; g.stroke(); g.restore();
      for(k=0;k<3;k++){ var ph=md(t*2-k*0.25,1); dot(g,x0+ow/2-14+k*14,by+bh*0.5-2*Math.sin(ph*PI),3,C.ctrl,0.4+0.6*Math.sin(ph*PI)); }
      if(!M.ph) K.tx(g,RD.other,x0+ow+8,by+bh*0.5,{s:8.5,c:C.muted,a:"left"}); else K.tx(g,RD.other,x0+ow/2,by+bh+M.sm*0.5+2,{s:8.5,c:C.muted,mw:ow}); ear(g,x1-24,by+bh*0.5,Math.min(14,bh*0.45),t,C,C.accent);
      K.tx(g,RD.listen,x1-48,by+bh*0.5,{s:M.sm,c:C.muted,a:"right",mw:wd*0.4}); }
    else if(!items.length&&by+bh<H-M.pad) K.tx(g,RD.sample,x0+wd/2,by+bh*0.6,{s:M.sm,c:C.muted,mw:wd});
    for(k=0;k<items.length;k++){ var it=items[k], yy=by+k*(bh+3), mine=it[2]===1, newest=k===items.length-1, s2=newest?sm(0,1,st.bt*2.5):1, txt=it[1], bad=it[0]===6&&st.err;
      var tw=Math.min(wd*0.86-16,K.tw(g,txt,sz,500,false)), bw=tw+16, bx=mine?x1-bw:x0, dx=(1-s2)*(mine?40:-40);
      g.save(); g.globalAlpha=s2; g.fillStyle=mine?K.alpha(C.accent,0.14):K.alpha(C.ctrl,0.14); K.rr(g,bx+dx,yy,bw,bh-2,8); g.fill(); g.strokeStyle=bad?C.power:mine?C.accent:C.ctrl; g.lineWidth=newest?1.8:1; g.stroke(); g.restore();
      K.tx(g,txt,bx+dx+bw/2,yy+bh*0.5,{s:sz,c:bad?C.power:C.ink,mw:bw-10}); var tag=mine?RD.pilot:RD.atc, tgw=K.tw(g,tag,8.5,400,false);
      if(!M.ph) K.tx(g,tag,mine?bx+dx-6:bx+dx+bw+6,yy+bh*0.5,{s:8.5,c:C.muted,a:mine?"right":"left"});
      if(newest) waves(g,mine?bx+dx+4:bx+dx+bw-4,yy+bh*0.5,12,t,mine?C.accent:C.ctrl,2,mine?PI:0); } }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, onSet:onSet, eq:[],
    init:function(st){ st.tx=false; st.shk=0; st.why=0; st.sw=false; st.fp=1; st.cv=st.crab||0; st.i=st.i|0; st.bt=1; },
    calc:function(st){},
    step:function(st,dt){ st.shk=Math.max(0,st.shk-dt*1.5); st.fp=Math.min(1,st.fp+dt*2.5); st.cv=ez(st.cv,st.crab||0,dt,3); st.bt=Math.min(1,st.bt+dt); },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(mode==="audio") dAud(g,W,H,st,C,M); else if(mode==="radar") dRad(g,W,H,st,C,M); else if(mode==="phrase") dPhr(g,W,H,st,C,M); else dElt(g,W,H,st,C,M); },
    ro:function(st){
      if(mode==="elt"){ var r=[[RD.st,eltState(st)]]; if(FR) r.push([RD.fr,FR]); r.push([RD.sens,st.rev?RD.wrongD:RD.arrow]); r.push([RD.thr,st.g>=THR?G.high:G.low]); r.push([G.meaning,RD.test]); return r; }
      if(mode==="audio"){ var hs=[]; if(st.l1) hs.push("COM1"); if(st.l2) hs.push("COM2"); return [[RD.mic,"COM"+(st.mic|0)],[RD.hear,hs.length?hs.join(" + "):RD.none],[RD.cX,RD.XM[st.xm|0]],[G.meaning,RD.code],[G.state,RD.ex]]; }
      if(mode==="radar"){ return [[RD.cClk,String(st.clk)],[RD.cCrab,nf(st.crab)+"°"],[RD.tFF,st.ff?G.on:G.off],[G.meaning,RD.fromT],[G.act,st.ff?RD.look:RD.eyes]]; }
      var n=st.err?8:7, i=(st.i|0)%n, L=PH[st.stn|0]; return [[RD.cStn,RD.STN[st.stn|0]],[G.step,(i+1)+" / "+n],[RD.block,RD.B[i]],[RD.words,i===0?"—":i<=4?L[i-1]:i===5?L[4]:i===6?(st.err?L[6]:L[5]):L[7]],[G.meaning,RD.sample]]; }
  };
};

K.en(Z);
})();
