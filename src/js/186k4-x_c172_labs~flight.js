/* ---------- 172 lesson labs, flight: 13 labs for 61 pilot/engineer lessons ----------
   forces, aoa_stall, aero_effects, nav, wind_triangle, crosswind, airspace, weather, takeoff, approach, abnormal_flight, airport, vision.
   Contract: docs/C172-LABS.md; kit: window.C7LK (186k1-x_c172_labs.js, loads first). Aircraft numbers come only from verified facts (K.num/rng/ft);
   a missing fact means the item is drawn without a number. Everything else is relative, generic ("مثال") or computed from the
   student's own sliders with the formula shown in eq. Short labels only, no lesson text. ES2018, no DOM, no timers. ---------- */
(function(){
"use strict";
var WIN=window, K=WIN.C7LK, LAB=WIN.C7LAB, PI=Math.PI, PI2=Math.PI*2, DEG=Math.PI/180;
if(!K||!LAB) return;
var Z={};                                     /* every Arabic string of this file with its English pair (registered at load) */
function a(ar,en){ Z[ar]=en; var o={}; o[ar]=en; K.en(o); return ar; }   /* also when a factory runs (its formulas): the books merge C7LAB_EN after the stubs */
function cl(v,x,y){ return v<x?x:v>y?y:v; }
function ez(c,t,dt,k){ return c+(t-c)*Math.min(1,dt*(k||6)); }
function md(v,m){ return ((v%m)+m)%m; }
function sm(e0,e1,x){ var u=cl((x-e0)/(e1-e0),0,1); return u*u*(3-2*u); }
function nf(v,d){ return K.nf(v,d||0); }
function sg(v,d){ var s=nf(Math.abs(v),d); return (v>0.0001?"+":v<-0.0001?"−":"")+s; }
function h3(d){ var v=Math.round(md(d,360)); if(v===0) v=360; return (v<10?"00":v<100?"0":"")+v+"°"; }
function adiff(x,y){ return md(x-y+180,360)-180; }
function lerp(x,y,t){ return x+(y-x)*t; }

/* shared words */
var G={rel:a("نسبي","Relative"),ex:a("مثال","Example"),next:a("التالي","Next"),step:a("الخطوة","Step"),state:a("الحالة","State"),
 act:a("ماذا تفعل","What to do"),mean:a("المعنى","Meaning"),yes:a("نعم","Yes"),no:a("لا","No"),on:a("يعمل","On"),off:a("متوقف","Off"),
 poh:a("القيم من دليل طائرتك","Values from your aircraft's handbook"),tw:a("الدفع والمقاومة بمقياس مكبّر","Thrust and drag drawn larger"),
 up:a("فوق","Above"),dn:a("تحت","Below"),left:a("يسار","Left"),right:a("يمين","Right"),ok:a("مناسب","Good"),fast:a("سريع","Fast"),slow:a("بطيء","Slow"),
 high:a("عالٍ","High"),low:a("منخفض","Low"),wind:a("الريح","Wind"),gs:a("السرعة الأرضية","Groundspeed"),tas:a("السرعة الحقيقية","True airspeed"),
 run:a("أعد التشغيل","Run again"),phase:a("المرحلة","Phase")};

/* ---- bands: caption (muted, top right) and the focus plate; returns the y where the drawing starts ---- */
function head(g,W,C,M,cap,foc,o){ o=o||{}; var y=M.pad, tw=0;
  if(o.tag){ tw=K.tx(g,o.tag,M.pad,y+M.fs*0.6,{c:o.tagc||C.muted,s:M.sm,w:600,a:"left"})+10; }
  if(cap){ K.tx(g,cap,W-M.pad,y+M.fs*0.6,{c:C.muted,s:M.fs,w:600,a:"right",mw:W-2*M.pad-tw}); y+=M.fs+8; } else if(o.tag) y+=M.fs+8;
  if(foc){ var fy=y+(M.fs+12)/2; K.plate(g,foc,o.fx==null?W/2:o.fx,fy,C,{s:M.fs,w:600,line:o.line||C.accent,c:o.c||C.ink,box:[M.pad,W-M.pad],mw:W-2*M.pad-8}); y+=M.fs+16; }
  return y; }
/* a component box tinted with col; o.on = focus; optional centred label o.t */
function bx(g,x,y,w,h,C,col,o){ o=o||{}; g.save(); K.rr(g,x,y,w,h,o.r==null?Math.min(7,h*0.3):o.r);
  g.fillStyle=o.fill||K.mix(C.panel,col,o.on?0.3:0.14); g.fill(); g.lineWidth=o.lw||(o.on?2:1.2);
  g.strokeStyle=o.line||(o.on?C.accent:K.mix(C.panel,col,0.7)); if(o.dash) g.setLineDash(o.dash); g.stroke(); g.restore();
  if(o.t) K.tx(g,o.t,x+w/2,y+h/2+0.5,{s:o.s||10,c:o.tc||C.ink,w:o.w||500,mw:w-6}); }
function ln(g,pts,col,w,dash,al){ if(!pts||pts.length<2) return; g.save(); g.strokeStyle=col; g.lineWidth=w||1.5; g.lineCap="round"; g.lineJoin="round";
  if(dash) g.setLineDash(dash); if(al!=null) g.globalAlpha=al; g.beginPath(); g.moveTo(pts[0][0],pts[0][1]); for(var i=1;i<pts.length;i++) g.lineTo(pts[i][0],pts[i][1]); g.stroke(); g.restore(); }
function dot(g,x,y,r,col,al){ g.save(); if(al!=null) g.globalAlpha=al; g.fillStyle=col; g.beginPath(); g.arc(x,y,r,0,PI2); g.fill(); g.restore(); }
function ring(g,x,y,r,col,w,dash,al){ g.save(); if(al!=null) g.globalAlpha=al; g.strokeStyle=col; g.lineWidth=w||1.2; if(dash) g.setLineDash(dash); g.beginPath(); g.arc(x,y,Math.max(0.5,r),0,PI2); g.stroke(); g.restore(); }
/* a force/vector arrow with a plate at its tip */
function vec(g,x,y,dx,dy,col,C,M,lab,o){ o=o||{}; var L=Math.hypot(dx,dy); if(L<2) return; K.arrow(g,x,y,x+dx,y+dy,col,o.w||Math.max(2,M.lw*1.8),o.hd||Math.max(7,M.fs*0.75));
  if(lab){ var ux=dx/L, uy=dy/L, off=o.off||(M.fs*0.9+6), px=x+dx+ux*off, py=y+dy+uy*off*0.8; K.plate(g,lab,px,py,C,{s:o.s||M.sm,c:col,line:K.alpha(col,0.6),box:[M.pad,o.W-M.pad],mw:o.mw||120}); } }
/* a soft cloud */
function cloud(g,x,y,r,col,al){ g.save(); g.globalAlpha=al==null?1:al; g.fillStyle=col; g.beginPath(); g.arc(x-r*0.9,y+r*0.2,r*0.6,0,PI2); g.arc(x,y-r*0.15,r*0.85,0,PI2); g.arc(x+r*0.95,y+r*0.15,r*0.65,0,PI2); g.rect(x-r*0.9,y+r*0.05,r*1.85,r*0.75); g.fill(); g.restore(); }
/* a horizontal meter: label at right (RTL), bar to its left */
function meter(g,x,y,w,v,C,M,col,lab,o){ o=o||{}; var h=o.h||Math.max(6,M.sm*0.7); g.save(); g.fillStyle=K.surf(C,0.1); K.rr(g,x,y-h/2,w,h,h/2); g.fill();
  g.fillStyle=col; K.rr(g,x,y-h/2,Math.max(h,w*cl(v,0,1)),h,h/2); g.fill(); g.restore();
  if(o.mark!=null){ var mx=x+w*cl(o.mark,0,1); ln(g,[[mx,y-h],[mx,y+h]],o.mc||C.power,1.6); }
  if(lab) K.tx(g,lab,x+w+6,y,{c:o.lc||C.muted,s:o.s||M.sm,a:"left",mw:o.mw||120}); }
/* a short list of steps (labels only); cur highlighted, done ticked; returns height used. o.max rows; on phone only the current row */
function steps(g,x,y,w,items,cur,C,M,o){ o=o||{}; var rh=(o.s||M.sm)+9, n=items.length, i0=0, nr=Math.min(n,o.max||n);
  if(cur>=nr) i0=Math.min(n-nr,cur-nr+2); if(i0<0) i0=0;
  for(var k=0;k<nr;k++){ var i=i0+k, yy=y+k*rh+rh/2, on=i===cur, done=i<cur;
    if(on){ g.save(); g.fillStyle=K.alpha(C.accent,0.14); K.rr(g,x,yy-rh/2+1,w,rh-2,5); g.fill(); g.restore(); }
    if(done) K.tick(g,x+w-8,yy,5,C); else dot(g,x+w-8,yy,on?4:3,on?C.accent:K.surf(C,0.25));
    K.tx(g,(i+1)+". "+items[i],x+w-18,yy,{c:on?C.ink:done?C.muted:K.mix(C.muted,C.panel,0.2),s:o.s||M.sm,w:on?600:400,a:"right",mw:w-24}); }
  return nr*rh; }
/* side icon body point: (x,y) icon centre, len px, pitch deg (nose left, nose up +), u aft fraction of len, v up fraction */
function bp(x,y,len,th,u,v){ var c=Math.cos(th*DEG), s=Math.sin(th*DEG); return [x+u*len*c+v*len*s, y+u*len*s-v*len*c]; }
/* the wing of the side icon in body fractions (from the real outline); fallbacks are only shape proportions */
var WGU=null;
function wingU(){ if(WGU) return WGU; var c=K.geo("side"); WGU={le:-0.2,te:0.02,top:0.2}; if(!c||!c.P.wing) return WGU; var f=c.bb, fw=f[2]-f[0], cx=f[0]+fw*0.42, cy=f[1]+(f[3]-f[1])*0.5, b=c.P.wing.bb;
  WGU={le:(b[0]-cx)/fw,te:(b[2]-cx)/fw,top:(cy-b[1])/fw,bot:(cy-b[3])/fw,nose:(f[0]-cx)/fw,tail:(f[2]-cx)/fw}; return WGU; }
/* rear view of a high-wing, strut-braced, fixed-gear trainer (schematic). x,y fuselage centre, sp span px, bank deg (+ right wing down), o.prop spin phase */
function rear(g,x,y,sp,bank,C,o){ o=o||{}; var s=sp, fill=o.fill||K.mix(C.panel,C.struct,0.42), line=o.line||K.mix(C.panel,C.ink,0.62);
  g.save(); g.translate(x,y); g.rotate(bank*DEG); g.lineJoin="round"; g.lineCap="round"; if(o.al!=null) g.globalAlpha=o.al;
  if(o.prop!=null){ g.fillStyle=K.alpha(C.ink,0.07); g.beginPath(); g.arc(0,s*0.01,s*0.13,0,PI2); g.fill();
    g.strokeStyle=K.alpha(C.ink,0.35); g.lineWidth=Math.max(1.5,s*0.012); g.beginPath(); var pa=o.prop; g.moveTo(Math.cos(pa)*s*0.13,s*0.01+Math.sin(pa)*s*0.13); g.lineTo(-Math.cos(pa)*s*0.13,s*0.01-Math.sin(pa)*s*0.13); g.stroke(); }
  g.fillStyle=fill; g.strokeStyle=line; g.lineWidth=Math.max(1,s*0.006);
  /* gear legs and wheels */
  g.lineWidth=Math.max(1.5,s*0.014); g.beginPath(); g.moveTo(-s*0.05,s*0.07); g.lineTo(-s*0.15,s*0.19); g.moveTo(s*0.05,s*0.07); g.lineTo(s*0.15,s*0.19); g.stroke();
  g.lineWidth=Math.max(1,s*0.006); [-1,1].forEach(function(k){ g.beginPath(); g.ellipse(k*s*0.155,s*0.205,s*0.022,s*0.035,0,0,PI2); g.fill(); g.stroke(); });
  /* stabilizer and fin */
  g.beginPath(); g.rect(-s*0.17,-s*0.035,s*0.34,s*0.016); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-s*0.012,-s*0.04); g.lineTo(-s*0.006,-s*0.3); g.lineTo(s*0.006,-s*0.3); g.lineTo(s*0.012,-s*0.04); g.closePath(); g.fill(); g.stroke();
  /* fuselage */
  g.beginPath(); g.ellipse(0,0,s*0.07,s*0.085,0,0,PI2); g.fill(); g.stroke();
  /* struts */
  g.lineWidth=Math.max(1.2,s*0.009); g.beginPath(); g.moveTo(-s*0.06,s*0.035); g.lineTo(-s*0.22,-s*0.094); g.moveTo(s*0.06,s*0.035); g.lineTo(s*0.22,-s*0.094); g.stroke();
  /* wing with a little dihedral */
  g.lineWidth=Math.max(1,s*0.006); g.beginPath(); g.moveTo(-s*0.5,-s*0.112); g.lineTo(0,-s*0.098); g.lineTo(s*0.5,-s*0.112); g.lineTo(s*0.5,-s*0.088); g.lineTo(0,-s*0.074); g.lineTo(-s*0.5,-s*0.088); g.closePath(); g.fill(); g.stroke();
  if(o.hl) o.hl(g,s);
  g.restore(); }
/* a mini attitude indicator (physical sky/ground colours), pitch deg, bank deg */
var SKY="#3B7DD8", GND="#8A5A2B";
function adi(g,x,y,r,pitch,bank,C){ g.save(); g.beginPath(); g.arc(x,y,r,0,PI2); g.clip(); g.translate(x,y); g.rotate(-bank*DEG); var py=pitch*r/22;
  g.fillStyle=SKY; g.fillRect(-r*2,-r*2+py,r*4,r*2); g.fillStyle=GND; g.fillRect(-r*2,py,r*4,r*2);
  g.strokeStyle="#FFFFFF"; g.lineWidth=1.5; g.beginPath(); g.moveTo(-r*2,py); g.lineTo(r*2,py); g.stroke();
  g.lineWidth=1; for(var k=-2;k<=2;k++){ if(!k) continue; var yy=py-k*5*r/22; g.beginPath(); g.moveTo(-r*0.22,yy); g.lineTo(r*0.22,yy); g.stroke(); }
  g.restore(); g.save(); g.strokeStyle=K.mix(C.panel,C.ink,0.5); g.lineWidth=2; g.beginPath(); g.arc(x,y,r,0,PI2); g.stroke();
  g.strokeStyle="#FFB23E"; g.lineWidth=3; g.lineCap="round"; g.beginPath(); g.moveTo(x-r*0.55,y); g.lineTo(x-r*0.18,y); g.lineTo(x,y+r*0.12); g.lineTo(x+r*0.18,y); g.lineTo(x+r*0.55,y); g.stroke();
  /* bank pointer */ g.translate(x,y); g.rotate(-bank*DEG); g.fillStyle="#FFFFFF"; g.beginPath(); g.moveTo(0,-r*0.98); g.lineTo(-r*0.07,-r*0.84); g.lineTo(r*0.07,-r*0.84); g.closePath(); g.fill(); g.restore(); }
/* an airspeed-tape strip (vertical). o: v current, lo, hi, arcs [[a,b,col]], marks [{v,t,col}] (t only from verified facts) */
function tape(g,x,y,w,h,C,M,o){ var lo=o.lo, hi=o.hi; function Y(v){ return y+h-(cl(v,lo,hi)-lo)/(hi-lo)*h; }
  g.save(); g.fillStyle=K.surf(C,0.06); K.rr(g,x,y,w,h,5); g.fill(); g.strokeStyle=C.line; g.lineWidth=1; g.stroke(); g.restore();
  (o.arcs||[]).forEach(function(q){ g.save(); g.fillStyle=q[2]; g.fillRect(x+w-(q[3]||5),Y(q[1]),q[3]||5,Math.max(1,Y(q[0])-Y(q[1]))); g.restore(); });
  (o.marks||[]).forEach(function(q){ var yy=Y(q.v); ln(g,[[x,yy],[x+w,yy]],q.col||C.accent,1.4,q.dash); if(q.t) K.tx(g,q.t,x-4,yy,{c:q.col||C.accent,s:M.sm,a:"right",m:true}); });
  if(o.v!=null){ var vy=Y(o.v); g.save(); g.fillStyle=o.vc||C.ink; g.beginPath(); g.moveTo(x+w+1,vy); g.lineTo(x+w+8,vy-5); g.lineTo(x+w+8,vy+5); g.closePath(); g.fill(); g.restore(); ln(g,[[x,vy],[x+w,vy]],o.vc||C.ink,2); }
  return Y; }
/* chart frame; returns {X,Y} mappers; o.xl/o.yl axis labels (short) */
function chart(g,b,C,M,xr,yr,o){ o=o||{}; g.save(); g.strokeStyle=K.alpha(C.ink,0.35); g.lineWidth=1; g.beginPath(); g.moveTo(b.x,b.y); g.lineTo(b.x,b.y+b.h); g.lineTo(b.x+b.w,b.y+b.h); g.stroke(); g.restore();
  var X=function(v){ return b.x+(v-xr[0])/(xr[1]-xr[0])*b.w; }, Y=function(v){ return b.y+b.h-(v-yr[0])/(yr[1]-yr[0])*b.h; };
  if(o.xl) K.tx(g,o.xl,b.x+b.w,b.y+b.h+M.sm*0.9+2,{c:C.muted,s:M.sm,a:"right",mw:b.w});
  if(o.yl) K.tx(g,o.yl,b.x+4,b.y-M.sm*0.7,{c:C.muted,s:M.sm,a:"left",mw:b.w});
  return {X:X,Y:Y}; }
function curve(g,F,x0,x1,n,col,w,dash){ g.save(); g.strokeStyle=col; g.lineWidth=w||2; g.lineJoin="round"; if(dash) g.setLineDash(dash); g.beginPath();
  for(var i=0;i<=n;i++){ var p=F(x0+(x1-x0)*i/n); if(i) g.lineTo(p[0],p[1]); else g.moveTo(p[0],p[1]); } g.stroke(); g.restore(); }
/* sky band with drifting clouds and a ground strip; st.bx/st.by background offsets (px) */
function skyBg(g,x,y,w,h,C,st,o){ o=o||{}; g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip();
  g.fillStyle=K.mix(C.panel,C.ctrl,o.ti==null?0.06:o.ti); g.fillRect(x,y,w,h);
  var cw=w*0.45, cs=K.alpha(C.ink,0.07);
  for(var k=0;k<4;k++){ var cx=x+md(k*cw*0.9+(st.bx||0)*(0.5+k*0.15),w+cw)-cw*0.5, cy=y+h*(0.15+0.18*((k*37)%3))+md((st.by||0)*0.5,h*0.8)*0; cloud(g,cx,cy,Math.min(w,h)*0.07*(1+(k%2)*0.4),cs); }
  if(o.gnd){ var gy=y+h-o.gnd; g.fillStyle=K.surf(C,0.09); g.fillRect(x,gy,w,o.gnd); g.strokeStyle=K.alpha(C.ink,0.18); g.lineWidth=1;
    for(var q=0;q<12;q++){ var tx=x+md(q*w/10+(st.bx||0),w+w/10)-w/20; g.beginPath(); g.moveTo(tx,gy+o.gnd*0.35); g.lineTo(tx+w*0.03,gy+o.gnd*0.35); g.stroke(); } }
  g.restore(); }
function fv(k){ return K.num(k); }
/* a row of value plates without leaders, laid out right-to-left and centred on cx; items [{t,on,c}] */
function chipRow(g,items,cx,y,C,M,o){ o=o||{}; var L=items.filter(function(q){ return q&&q.t; }); if(!L.length) return; var sz=o.s||M.sm, gap=6, x0=o.box?o.box[0]:M.pad, x1=o.box?o.box[1]:1e4, tot, i;
  for(;;){ tot=-gap; for(i=0;i<L.length;i++){ L[i].w=K.tw(g,L[i].t,sz,500,!K.ar(L[i].t))+12; tot+=L[i].w+gap; } if(tot<=x1-x0||sz<=8.5) break; sz-=0.5; }
  var x=cl(cx+tot/2,x0+tot,x1);
  for(i=0;i<L.length;i++){ var q=L[i]; x-=q.w; K.plate(g,q.t,x+q.w/2,y,C,{s:sz,m:!K.ar(q.t),line:q.on?C.accent:(q.c||C.line),c:q.on?C.accent:(q.c||C.ink)}); x-=gap; } }

/* =====================================================================================================================
   forces — P = {topic: four|stability|loadfactor|cg|turns|steep}
   A relative trainer model (not handbook data): CL = 0.1·(α+2), CD = 0.03 + 0.06·CL², lift = W·cosγ/cosφ, thrust ∝ power.
   ===================================================================================================================== */
var FO={cap4:a("القوى الأربع","The four forces"),capS:a("الاستقرار الطولي","Longitudinal stability"),capD:a("الاستقرار الاتجاهي","Directional stability"),
 capL:a("معامل الحمل وسرعة المناورة","Load factor and manoeuvring speed"),capC:a("موقع مركز الثقل","Where the CG sits"),capT:a("الوضع + القدرة = الأداء","Attitude + power = performance"),
 capP:a("الانعطاف الحاد","The steep turn"),
 lift:a("الرفع","Lift"),wt:a("الوزن","Weight"),thr:a("الدفع","Thrust"),drag:a("المقاومة","Drag"),path:a("المسار","Flight path"),
 climb:a("صعود","Climbing"),level:a("طيران مستوٍ","Level flight"),desc:a("نزول","Descending"),stall:a("انهيار: زاوية الهجوم فوق الحرجة","Stall: angle of attack past critical"),
 fClimb:a("صعود: الدفع أكبر من المقاومة","Climb: thrust exceeds drag"),fLevel:a("توازن: الرفع = الوزن، الدفع = المقاومة","Balance: lift = weight, thrust = drag"),
 fDesc:a("نزول: المقاومة أكبر من الدفع","Descent: drag exceeds thrust"),fStall:a("الجناح انهار: خفّض الأنف","The wing has stalled: lower the nose"),
 pwr:a("القدرة","Power"),pitch:a("وضع الأنف","Pitch attitude"),bank:a("الميلان","Bank"),
 pCl:a("صعود","Climb"),pLv:a("مستوٍ","Level"),pDs:a("نزول","Descent"),pTurn:a("انعطاف","Turn"),
 tmd:a("الدفع − المقاومة (من الوزن)","Thrust − drag (of weight)"),lw:a("الرفع ÷ الوزن","Lift ÷ weight"),vrel:a("السرعة (نسبية)","Speed (relative)"),
 aoa:a("زاوية الهجوم (مثال)","Angle of attack (example)"),gam:a("زاوية المسار (نسبية)","Path angle (relative)"),
 par:a("طفيلية","Parasite"),ind:a("مستحثة","Induced"),tot:a("الكلية","Total"),dvs:a("المقاومة والسرعة","Drag and speed"),spd:a("السرعة","Speed"),
 cg:a("مركز الثقل","Centre of gravity"),cl:a("مركز الرفع","Centre of lift"),tail:a("قوة الذيل","Tail force"),tdn:a("الذيل يدفع إلى الأسفل","Tail pushes down"),tup:a("الذيل يرفع","Tail lifts"),
 fwd:a("أمامي","Forward"),aft:a("خلفي","Aft"),flim:a("الحد الأمامي","Forward limit"),alim:a("الحد الخلفي","Aft limit"),cgPos:a("موقع مركز الثقل","CG position"),
 gust:a("هبّة","Gust"),stPos:a("موجب: يعود بنفسه","Positive: returns by itself"),stNeu:a("محايد: يبقى منحرفاً","Neutral: stays displaced"),stNeg:a("سالب: يبتعد أكثر","Negative: diverges"),
 sstat:a("الاستقرار الساكن","Static stability"),sdyn:a("الاستقرار الديناميكي","Dynamic stability"),dDamp:a("الاهتزاز يخمد","Oscillation dies out"),dNone:a("لا اهتزاز يخمد","Nothing damps it"),
 inLim:a("داخل الحدود","Within limits"),outLim:a("خارج الحدود: خطر","Outside limits: danger"),env:a("مدى مركز الثقل","CG range"),
 fS1:a("مركز الرفع خلف مركز الثقل: الطائرة تعود","CG ahead of the centre of lift: it returns"),fS2:a("مركز الثقل خلف الحد: لا عودة","CG behind the limit: no return"),
 vs:a("سرعة الانهيار","Stall speed"),stab:a("الاستقرار","Stability"),ctlf:a("قوة المقود","Control force"),flare:a("سهولة التسوية","Ease of the flare"),cruise:a("سرعة الطيران المستوي","Cruise speed"),
 more:a("أكثر","More"),less:a("أقل","Less"),fCf:a("أمامي: ذيل أثقل، انهيار أعلى، استقرار أكبر","Forward: heavier tail load, higher stall, more stable"),
 fCa:a("خلفي: ذيل أخف، استقرار أقل","Aft: lighter tail load, less stable"),fCx:a("خلف الحد الخلفي: قد لا تُستعاد السيطرة","Behind the aft limit: control may be lost"),
 dir:a("المثبت العمودي يعيد الأنف","The fin brings the nose back"),yaw:a("انعراج","Yaw"),fin:a("قوة الذيل الجانبية","Fin side force"),showDir:a("الاستقرار الاتجاهي","Directional stability"),
 n:a("معامل الحمل","Load factor"),vsx:a("سرعة الانهيار ×","Stall speed ×"),vaw:a("Va عند هذا الوزن (معادلة)","Va at this weight (formula)"),wgt:a("الوزن","Weight"),
 lim:a("حد الحمل (الفئة العادية)","Load limit (normal category)"),limU:a("الفئة النفعية","Utility category"),limN:a("الفئة العادية","Normal category"),
 vert:a("المركّبة العمودية = الوزن","Vertical part = weight"),cent:a("تدير الطائرة","Turns the aircraft"),vaTab:a("Va من الدليل ينخفض مع الوزن","Handbook Va falls with weight"),
 vaMax:a("Va عند الوزن الأقصى","Va at maximum weight"),fL:a("ميلان أكبر: حمل أكبر وانهيار أبكر","More bank: more load, earlier stall"),
 nb:a("n حسب الميلان","n against bank"),vawt:a("Va حسب الوزن","Va against weight"),
 att:a("وضع الطائرة","Attitude"),perf:a("الأداء","Performance"),turnL:a("ينعطف يساراً","Turning left"),turnR:a("ينعطف يميناً","Turning right"),straight:a("مستقيم","Straight"),
 fT1:a("في الانعطاف تحتاج سحباً خفيفاً وقدرة أكثر","A level turn needs a little back pressure and power"),stdr:a("معدل قياسي","Standard rate"),
 vtas:a("السرعة الحقيقية (مثال)","True airspeed (example)"),rad:a("نصف قطر الانعطاف","Turn radius"),rate:a("معدل الانعطاف","Rate of turn"),t360:a("زمن دورة كاملة","Time for 360°"),
 xstd:a("مقارنة بالمعدل القياسي","Against standard rate"),fP:a("الرفع مائل: جزء منه فقط يحمل الوزن","Lift is tilted: only part holds the weight"),
 over:a("فوق حد الحمل","Above the load limit"),entry:a("ادخل بسرعة لا تتجاوز Va","Enter at no more than Va"),lowBank:a("ميلان خفيف","Shallow bank")};

/* steady-state solve for the path angle γ (deg) by bisection; returns the derived quantities. Relative, generic. */
function fEval(pwr,pitch,cb,gm){ var al=pitch-gm, CL=cl(0.1*(al+2),0.15,1.5), V=Math.sqrt(Math.cos(gm*DEG)*0.5/(CL*cb)), D=Math.cos(gm*DEG)*(0.03+0.06*CL*CL)/(CL*cb), T=pwr/100*0.2*(1.2-0.3*V);
  return {a:al,CL:CL,V:V,D:D,T:T,f:Math.asin(cl(T-D,-0.6,0.6))/DEG-gm}; }
function fPerf(pwr,pitch,bank){ var cb=Math.cos(cl(bank||0,-80,80)*DEG), lo=-30, hi=30, i, m, r;
  for(i=0;i<36;i++){ m=(lo+hi)/2; r=fEval(pwr,pitch,cb,m); if(r.f>0) lo=m; else hi=m; }
  m=(lo+hi)/2; r=fEval(pwr,pitch,cb,m); r.g=m; r.L=Math.cos(m*DEG)/cb; r.st=r.a>15?3:m>0.7?0:m<-0.7?2:1; return r; }

LAB.forces=function(P){
  P=P||{}; var tp=P.topic||"four";
  var Wmax=fv("weight.max_takeoff_landing"), va=fv("speed.va_2550"), nN=fv("load.normal_pos_flaps_up"), nU=fv("load.utility_pos_flaps_up"), sr=fv("phak.standard_rate");
  var ctl=[], tog=[], pre=[], act=null, eq=[];
  if(tp==="four"||tp==="turns"){
    ctl.push({k:"pwr",ar:FO.pwr,min:0,max:100,step:5,v:60,f:function(v){ return nf(v)+" %"; }},{k:"pitch",ar:FO.pitch,min:-3,max:14,step:1,v:3,f:function(v){ return sg(v)+"°"; }});
    if(tp==="turns") ctl.push({k:"bank",ar:FO.bank,min:-45,max:45,step:5,v:0,f:function(v){ return v?(v<0?G.left:G.right)+" · "+nf(Math.abs(v))+"°":"0°"; }});
    pre.push({ar:FO.pCl,set:{pwr:100,pitch:8,bank:0}},{ar:FO.pLv,set:{pwr:60,pitch:3,bank:0}},tp==="turns"?{ar:FO.pTurn,set:{pwr:70,pitch:4,bank:20}}:{ar:FO.pDs,set:{pwr:20,pitch:0,bank:0}});
    eq=["L = W·cos γ (÷ cos φ)","T − D = W·sin γ","CL ≈ 0.1·(α + 2) · "+G.rel];
  } else if(tp==="stability"||tp==="cg"){
    ctl.push({k:"cg",ar:FO.cgPos,min:0,max:100,step:5,v:tp==="cg"?25:30,f:function(v){ return v<=15?FO.fwd+" · "+FO.flim:v>=50?(v>50?FO.outLim:FO.alim):nf(v)+" %"; }});
    if(tp==="stability") tog.push({k:"dir",ar:FO.showDir,v:false});
    pre.push({ar:FO.flim,set:{cg:15}},{ar:FO.alim,set:{cg:50}},{ar:FO.outLim,set:{cg:80}});
    act={ar:FO.gust,fn:function(st){ st.kick=1; }};
    eq=["Tail · arm = L · (x_CL − x_CG)","L = W + Tail","Vs ∝ √(L ÷ W)"];
  } else if(tp==="loadfactor"){
    ctl.push({k:"bank",ar:FO.bank,min:0,max:75,step:5,v:45,f:function(v){ return nf(v)+"°"; }});
    if(Wmax) ctl.push({k:"W",ar:FO.wgt,min:Math.round(Wmax*0.7/50)*50,max:Wmax,step:50,v:Wmax,f:function(v){ return nf(v)+" lb"; }});
    act={ar:FO.gust,fn:function(st){ st.kick=1; }};
    eq=["n = 1 ÷ cos φ","Vs(φ) = Vs · √n","Va(W) = Va(max) · √(W ÷ W max)"];
  } else {  /* steep */
    ctl.push({k:"bank",ar:FO.bank,min:20,max:60,step:5,v:45,f:function(v){ return nf(v)+"°"; }},{k:"v",ar:FO.vtas,min:70,max:110,step:5,v:95,f:function(v){ return nf(v)+" kt"; }});
    pre.push({ar:FO.lowBank,set:{bank:20}},{ar:"45°",set:{bank:45}},{ar:"60°",set:{bank:60}});
    eq=["n = 1 ÷ cos φ","r = V² ÷ (g · tan φ)","ω = g · tan φ ÷ V"];
  }

  function draw4(g,W,H,st,C,M){   /* four forces / turns: side view with the vectors */
    var r=st.r, y0=head(g,W,C,M,tp==="turns"?FO.capT:FO.cap4,[FO.fClimb,FO.fLevel,FO.fDesc,FO.fStall][r.st],{line:r.st===3?C.power:C.accent,c:r.st===3?C.power:C.ink,tag:G.rel});
    var chartW=(!M.ph&&tp==="four")?W*0.3:0, ib=tp==="turns"?(M.ph?W*0.36:W*0.3):0, box={x:M.pad,y:y0,w:W-2*M.pad-chartW-ib-(chartW||ib?M.pad:0),h:H-y0-M.pad-(M.ph?16:22)};
    skyBg(g,box.x,box.y,box.w,box.h,C,st,{gnd:Math.min(16,box.h*0.1)});
    var cx=box.x+box.w*0.5, cy=box.y+box.h*0.52, len=Math.min(box.w*0.42,box.h*0.95), th=st.thd, gm=st.gmd, Lp=Math.min(box.h*0.36,box.w*0.3), sc=4.5*Lp;
    /* flight path line */
    var pd=[-Math.cos(gm*DEG),-Math.sin(gm*DEG)]; ln(g,[[cx-pd[0]*box.w,cy-pd[1]*box.w],[cx+pd[0]*box.w,cy+pd[1]*box.w]],K.alpha(C.ctrl,0.55),1.4,[6,6]);
    K.tx(g,FO.path,cx+pd[0]*len*0.98,cy+pd[1]*len*0.98+M.sm+6,{c:C.ctrl,s:M.sm,mw:80});
    K.icon(g,cx,cy,len,th,C,{prop:st.pwr>0,gear:true});
    var o={W:W,mw:110};
    vec(g,cx,cy,Math.sin(gm*DEG)*Lp*r.L,-Math.cos(gm*DEG)*Lp*r.L,C.hyd,C,M,FO.lift,o);
    vec(g,cx,cy,0,Lp,C.power,C,M,FO.wt,o);
    if(r.T>0.002) vec(g,cx+bp(0,0,len,th,-0.42,0)[0],cy+bp(0,0,len,th,-0.42,0)[1],-Math.cos(th*DEG)*r.T*sc,-Math.sin(th*DEG)*r.T*sc,C.accent,C,M,FO.thr,o);
    var tl=bp(cx,cy,len,th,0.5,0.05); vec(g,tl[0],tl[1],Math.cos(gm*DEG)*r.D*sc,Math.sin(gm*DEG)*r.D*sc,C.ctrl,C,M,FO.drag,o);
    if(!M.ph) K.tx(g,G.tw,box.x+6,box.y+box.h-Math.min(16,box.h*0.1)-M.sm,{c:C.muted,s:M.sm,a:"left",mw:box.w*0.6});
    if(chartW){ var cb={x:W-M.pad-chartW+M.pad*0.5,y:y0+M.sm+8,w:chartW-M.pad*1.5,h:box.h*0.62}, ch=chart(g,cb,C,M,[0.55,1.9],[0,0.32],{xl:FO.spd,yl:FO.dvs});
      curve(g,function(v){ return [ch.X(v),ch.Y(0.06*v*v)]; },0.55,1.9,24,K.alpha(C.ctrl,0.8),1.4,[4,3]);
      curve(g,function(v){ return [ch.X(v),ch.Y(0.045/(v*v))]; },0.55,1.9,24,K.alpha(C.gear,0.85),1.4,[2,3]);
      curve(g,function(v){ return [ch.X(v),ch.Y(0.06*v*v+0.045/(v*v))]; },0.55,1.9,30,C.ink,2);
      var vm=cl(st.vd,0.55,1.9), my=ch.Y(0.06*vm*vm+0.045/(vm*vm)); ln(g,[[ch.X(vm),cb.y+cb.h],[ch.X(vm),my]],K.alpha(C.accent,0.6),1,[2,3]); K.ping(g,ch.X(vm),my,7,st.t,C.accent);
      var ly=cb.y+cb.h+M.sm*2+10; K.tx(g,FO.par,cb.x+cb.w,ly,{c:C.ctrl,s:M.sm,a:"right"}); K.tx(g,FO.ind,cb.x+cb.w,ly+M.sm+5,{c:C.gear,s:M.sm,a:"right"}); K.tx(g,FO.tot,cb.x+cb.w,ly+2*(M.sm+5),{c:C.ink,s:M.sm,a:"right"}); }
    if(ib){ var ix=W-M.pad-ib, iy=y0, ir=Math.min(ib*0.42,(H-y0-M.pad-22)*0.28), acx=ix+ib/2, acy=iy+ir+4;
      adi(g,acx,acy,ir,st.thd,st.bkd,C); K.tx(g,FO.att,acx,acy+ir+M.sm,{c:C.muted,s:M.sm});
      /* turn trace: the top icon on its track */
      var ty=acy+ir+M.sm*2+8, th2=H-M.pad-22-ty, tr=Math.min(ib*0.42,th2*0.45);
      if(th2>30){ var tcx=acx, tcy=ty+th2/2; g.save(); g.fillStyle=K.surf(C,0.05); K.rr(g,ix,ty,ib,th2,6); g.fill(); g.restore();
        var w1=st.turnW; if(Math.abs(w1)<0.01) { var yy=md(st.t*30,th2+20)-10; K.top(g,tcx,ty+th2-yy,Math.min(tr,22),0,C); ln(g,[[tcx,ty+4],[tcx,ty+th2-4]],K.alpha(C.ctrl,0.5),1,[3,4]); }
        else { var rr=tr*cl(0.35/Math.abs(w1),0.45,1); ring(g,tcx,tcy,rr,K.alpha(C.ctrl,0.5),1,[3,4]); var an=st.ta, px=tcx+Math.cos(an)*rr, py=tcy+Math.sin(an)*rr; K.top(g,px,py,Math.min(tr*0.8,22),an/DEG+(w1>0?180:0),C); }
        K.tx(g,FO.perf,tcx,ty+th2-M.sm*0.8,{c:C.muted,s:M.sm}); } }
    var items=[null,{t:sg((r.T-r.D)*100,0)+"%",x:cx+Lp*0.6,ay:cy,on:r.st!==1},{t:"V "+nf(r.V*100)+"%",x:cx+Lp*1.2,ay:cy+4,on:false}];
    chipRow(g,[items[1],items[2],{t:FO.lw.split(" ")[0]===""?"":"L/W "+nf(r.L,2)}],box.x+box.w/2,H-M.pad-(M.ph?7:10),C,M,{box:[M.pad,box.x+box.w]});
  }
  function drawS(g,W,H,st,C,M){   /* stability / cg: CG and CL on the body, tail force, gust response */
    var o=st.cg, out=o>50, y0=head(g,W,C,M,st.dir?FO.capD:tp==="cg"?FO.capC:FO.capS,
      st.dir?FO.dir:tp==="cg"?(out?FO.fCx:o<=30?FO.fCf:FO.fCa):(out?FO.fS2:FO.fS1),{line:out?C.power:C.accent,c:out?C.power:C.ink});
    var panW=(tp==="cg"&&!M.ph)?W*0.34:0, box={x:M.pad,y:y0,w:W-2*M.pad-panW-(panW?M.pad:0),h:H-y0-M.pad-(tp==="stability"&&!M.ph?Math.min(64,H*0.17):M.ph?6:10)};
    skyBg(g,box.x,box.y,box.w,box.h,C,st,{});
    if(st.dir){ var tcx=box.x+box.w/2, tcy=box.y+box.h*0.5, tl=Math.min(box.h*0.82,box.w*0.5), ps=st.th;
      ln(g,[[tcx,box.y+4],[tcx,box.y+box.h-4]],K.alpha(C.ctrl,0.4),1,[4,5]);
      for(var q=0;q<5;q++){ var fy=box.y+md(q*box.h/5-st.t*60,box.h); K.flow(g,[[tcx-tl*0.9+q*tl*0.4-tl*0.2,fy-14],[tcx-tl*0.9+q*tl*0.4-tl*0.2,fy+14]],st.t,K.alpha(C.ctrl,0.35),1.2,{v:40}); }
      K.top(g,tcx,tcy,tl,ps,C); var ft=[tcx-Math.sin(ps*DEG)*tl*0.55,tcy+Math.cos(ps*DEG)*tl*0.55];
      if(Math.abs(ps)>0.8) vec(g,ft[0],ft[1],sgn(ps)*Math.min(44,Math.abs(ps)*4),0,C.accent,C,M,FO.fin,{W:W});
      K.tx(g,FO.yaw+" · "+nf(Math.abs(ps),0)+"°",box.x+box.w-6,box.y+box.h-M.sm,{c:C.muted,s:M.sm,a:"right",m:true}); return; }
    var len=Math.min(box.w*0.78,box.h*2.4), cx=box.x+box.w*0.5, cy=box.y+box.h*0.46, th=st.th, w=wingU(), ch=w.te-w.le;
    var xd=function(x){ return 0.5+(x-0.27)*2.5; }, xcg=xd(0.06+0.36*o/100), xcl=xd(0.27), tailU=w.tail!=null?w.tail-0.04:0.5;
    K.icon(g,cx,cy,len,th,C,{gear:true,prop:true});
    /* CG range band along the wing chord */
    var b0=bp(cx,cy,len,th,w.le+ch*xd(0.114),w.top*0.55), b1=bp(cx,cy,len,th,w.le+ch*xd(0.24),w.top*0.55);
    ln(g,[b0,b1],K.alpha(C.hyd,0.55),Math.max(4,M.lw*4));
    var pCL=bp(cx,cy,len,th,w.le+ch*xcl,w.top*0.55), pCG=bp(cx,cy,len,th,w.le+ch*xcg,w.top*0.55), pT=bp(cx,cy,len,th,tailU,0.02);
    var Lp=Math.min(box.h*0.32,46), tf=st.tf;
    vec(g,pCL[0],pCL[1]-6,0,-Math.max(10,Math.min(Lp*(1+tf*4),pCL[1]-6-(box.y+M.fs*1.6+8))),C.hyd,C,M,FO.lift,{W:W,mw:90});
    if(Math.abs(tf)>0.002) vec(g,pT[0],pT[1],0,(tf>0?1:-1)*Lp*cl(0.3+Math.abs(tf)*14,0.3,1),tf>0?C.accent:C.ctrl,C,M,tf>0?FO.tdn:FO.tup,{W:W,mw:110});
    /* CG symbol */
    var rr=Math.max(5,M.fs*0.55); g.save(); g.fillStyle=out?C.power:C.ink; g.beginPath(); g.arc(pCG[0],pCG[1],rr,0,PI2); g.fill(); g.fillStyle=C.panel;
    g.beginPath(); g.moveTo(pCG[0],pCG[1]); g.arc(pCG[0],pCG[1],rr*0.8,0,PI/2); g.closePath(); g.fill(); g.beginPath(); g.moveTo(pCG[0],pCG[1]); g.arc(pCG[0],pCG[1],rr*0.8,PI,PI*1.5); g.closePath(); g.fill(); g.restore();
    vec(g,pCG[0],pCG[1]+rr,0,Lp*0.9,C.power,C,M,FO.wt,{W:W,mw:90});
    K.plate(g,FO.cg,pCG[0]-M.fs*3,pCG[1]+Lp*0.5,C,{s:M.sm,c:out?C.power:C.ink,line:out?C.power:C.line,box:[box.x,box.x+box.w],mw:100});
    if(!M.ph) K.plate(g,FO.cl,pCL[0]+M.fs*3.2,pCL[1]-Lp*0.45,C,{s:M.sm,c:C.hyd,line:K.alpha(C.hyd,0.6),box:[box.x,box.x+box.w],mw:100});
    if(st.gw>0.02) { var ga=st.gw; K.arrow(g,box.x+box.w*0.2,box.y+box.h*0.95,box.x+box.w*0.2,box.y+box.h*(0.95-0.4*ga),K.alpha(C.ctrl,ga),2.5,9); K.tx(g,FO.gust,box.x+box.w*0.2+8,box.y+box.h*0.9,{c:K.alpha(C.ctrl,ga),s:M.sm,a:"left"}); }
    if(panW){ var px=W-M.pad-panW, py=y0+4, rh=Math.min(30,(H-py-M.pad)/5.5), bw=panW-10, f=(o-15)/(50-15);
      var rows=[[FO.tail,cl(0.85-0.75*f,0.05,1),C.accent],[FO.vs,cl(0.75-0.5*f,0.05,1),C.power],[FO.stab,cl(0.95-0.6*f-(out?0.4:0),0.02,1),C.hyd],[FO.ctlf,cl(0.9-0.6*f,0.05,1),C.ctrl],[FO.cruise,cl(0.35+0.45*f,0.05,1),C.sys]];
      rows.forEach(function(rw,i){ var yy=py+i*rh*1.05; K.tx(g,rw[0],px+bw,yy+M.sm*0.6,{c:C.ink,s:M.sm,a:"right",mw:bw});
        g.save(); g.fillStyle=K.surf(C,0.1); K.rr(g,px,yy+M.sm+5,bw,6,3); g.fill(); g.fillStyle=rw[2]; K.rr(g,px+bw*(1-rw[1]),yy+M.sm+5,bw*rw[1],6,3); g.fill(); g.restore(); });
      K.tx(g,G.rel,px+bw,py+5*rh*1.05+M.sm*0.4,{c:C.muted,s:M.sm,a:"right"}); }
    if(tp==="stability"&&!M.ph){ var cb={x:box.x+box.w*0.55,y:box.y+box.h+6,w:box.w*0.43,h:H-M.pad-box.y-box.h-10}, ff=st.resp;
      g.save(); g.fillStyle=K.surf(C,0.05); K.rr(g,cb.x-4,cb.y-2,cb.w+8,cb.h+4,5); g.fill(); g.restore();
      ln(g,[[cb.x,cb.y+cb.h/2],[cb.x+cb.w,cb.y+cb.h/2]],K.alpha(C.ink,0.25),1);
      g.save(); g.strokeStyle=out?C.power:C.accent; g.lineWidth=1.6; g.beginPath(); for(var i=0;i<=60;i++){ var tt=i/60*8, yv=cl(ff(tt),-1.3,1.3); if(i) g.lineTo(cb.x+i/60*cb.w,cb.y+cb.h/2-yv*cb.h*0.38); else g.moveTo(cb.x,cb.y+cb.h/2-yv*cb.h*0.38); } g.stroke(); g.restore();
      K.tx(g,FO.sdyn,cb.x-8,cb.y+cb.h/2,{c:C.muted,s:M.sm,a:"right",mw:box.w*0.5}); }
  }
  function drawL(g,W,H,st,C,M){   /* load factor in a level turn */
    var n=1/Math.cos(st.bank*DEG), ng=st.ng, hiN=nN&&n>nN, y0=head(g,W,C,M,FO.capL,hiN?FO.over:FO.fL,{line:hiN?C.power:C.accent,c:hiN?C.power:C.ink});
    var right=M.ph?0:W*0.4, box={x:M.pad,y:y0,w:W-2*M.pad-right,h:H-y0-M.pad-(M.ph?20:26)};
    skyBg(g,box.x,box.y,box.w,box.h,C,st,{ti:0.05});
    var sp=Math.min(box.w*0.62,box.h*1.25), cx=box.x+box.w/2, cy=box.y+box.h*0.6, bk=st.bkd, Lp=Math.min(box.h*0.22,sp*0.3);
    rear(g,cx,cy,sp,bk,C,{});
    var la=(bk-90)*DEG, Lx=Math.cos(la)*Lp*ng, Ly=Math.sin(la)*Lp*ng;
    ln(g,[[cx+Lx,cy+Ly],[cx,cy+Ly]],K.alpha(C.hyd,0.5),1.2,[3,3]); ln(g,[[cx+Lx,cy+Ly],[cx+Lx,cy]],K.alpha(C.hyd,0.5),1.2,[3,3]);
    vec(g,cx,cy,Lx,Ly,C.hyd,C,M,FO.lift,{W:W});
    K.arrow(g,cx,cy,cx,cy+Ly,K.alpha(C.hyd,0.75),2,7); if(Math.abs(Lx)>8) K.arrow(g,cx,cy,cx+Lx,cy,K.alpha(C.accent,0.9),2,7);
    vec(g,cx,cy,0,Lp,C.power,C,M,FO.wt,{W:W});
    if(!M.ph&&Math.abs(Lx)>30) K.tx(g,FO.cent,cx+Lx*0.5,cy+M.sm+4,{c:C.accent,s:M.sm,mw:box.w*0.4});
    /* g meter */
    var gx=box.x+M.fs*2.4, gy=box.y+M.fs*2.4, gr=Math.min(M.fs*2.2,box.h*0.2);
    K.dial(g,gx,gy,gr,C,{min:0,max:5,v:ng,a0:150,a1:390,arcs:nN?[[0,nN,K.alpha(C.hyd,0.6)],[nN,5,K.alpha(C.power,0.6)]]:[],major:1,lab:function(v){ return nf(v); },unit:"g"});
    var items=[{t:"n = "+nf(n,2)+" g",x:cx,ay:cy,on:true},{t:"Vs ×"+nf(Math.sqrt(n),2),x:cx+40,ay:cy,on:false}];
    if(st.vaW) items.push({t:"Va "+nf(st.vaW)+" KIAS",x:cx+80,ay:cy,on:false});
    chipRow(g,items,box.x+box.w/2,H-M.pad-(M.ph?9:12),C,M,{box:[M.pad,box.x+box.w]});
    if(right){ var cx0=W-M.pad-right+M.pad*1.5, cw=right-M.pad*2.5, c1={x:cx0,y:y0+M.sm+6,w:cw,h:(H-y0-M.pad)*0.36}, X1=chart(g,c1,C,M,[0,80],[1,5],{xl:FO.bank,yl:FO.nb});
      curve(g,function(b){ return [X1.X(b),X1.Y(Math.min(5,1/Math.cos(b*DEG)))]; },0,78.4,40,C.hyd,2);
      [[nN,FO.limN,C.power],[nU,FO.limU,K.mix(C.power,C.muted,0.5)]].forEach(function(q){ if(!q[0]) return; var yy=X1.Y(q[0]); ln(g,[[c1.x,yy],[c1.x+c1.w,yy]],q[2],1.2,[4,3]); K.tx(g,q[1]+" · "+nf(q[0],1)+" g",c1.x+6,yy-M.sm*0.7,{c:q[2],s:M.sm,a:"left",mw:c1.w-8}); });
      var bm=st.bank; K.ping(g,X1.X(bm),X1.Y(Math.min(5,n)),6,st.t,C.accent);
      if(Wmax&&va){ var c2={x:cx0,y:c1.y+c1.h+M.sm*3+12,w:cw,h:(H-y0-M.pad)*0.3}, w0=Math.round(Wmax*0.7/50)*50, vlo=va*Math.sqrt(w0/Wmax), X2=chart(g,c2,C,M,[w0,Wmax],[vlo-4,va+4],{xl:FO.wgt+" · lb",yl:FO.vawt});
        curve(g,function(w){ return [X2.X(w),X2.Y(va*Math.sqrt(w/Wmax))]; },w0,Wmax,20,C.accent,2);
        dot(g,X2.X(Wmax),X2.Y(va),4,C.ink); K.tx(g,K.ft("speed.va_2550"),X2.X(Wmax)-6,X2.Y(va)+M.sm,{c:C.ink,s:M.sm,a:"right",m:true});
        K.ping(g,X2.X(st.W),X2.Y(st.vaW),6,st.t,C.accent); } }
  }
  function drawP(g,W,H,st,C,M){   /* steep turn: top-view circle + rear view */
    var n=1/Math.cos(st.bank*DEG), y0=head(g,W,C,M,FO.capP,FO.fP,{tag:G.ex}), split=M.ph?0.52:0.5;
    var bl={x:M.pad,y:y0,w:(W-2*M.pad)*split-M.pad*0.5,h:H-y0-M.pad-(M.ph?20:26)}, br={x:M.pad+(W-2*M.pad)*split+M.pad*0.5,y:y0,w:(W-2*M.pad)*(1-split)-M.pad*0.5,h:bl.h};
    /* left: top view, the circle drawn to scale against the 20° circle */
    g.save(); g.fillStyle=K.mix(C.panel,C.hyd,0.05); K.rr(g,bl.x,bl.y,bl.w,bl.h,8); g.fill(); g.restore();
    var cx=bl.x+bl.w/2, cy=bl.y+bl.h/2, rmax=Math.min(bl.w,bl.h)*0.44, r20=st.R20, k=rmax/r20, rr=Math.max(6,st.R*k);
    ring(g,cx,cy,rmax,K.alpha(C.muted,0.4),1,[2,4]); ring(g,cx,cy,rr,C.accent,2);
    var an=st.ta; K.top(g,cx+Math.cos(an)*rr,cy+Math.sin(an)*rr,Math.min(30,bl.w*0.14),an/DEG+180,C);
    K.tx(g,"r "+nf(st.Rft)+" ft",cx,cy,{c:C.accent,s:M.fs,w:600,m:true});
    if(!M.ph) K.tx(g,FO.lowBank+" · 20°",cx,cy-rmax+M.sm,{c:C.muted,s:M.sm});
    /* right: rear view with tilted lift */
    var sp=Math.min(br.w*0.7,br.h*1.1), rx=br.x+br.w/2, ry=br.y+br.h*0.62, Lp=Math.min(br.h*0.3,42);
    rear(g,rx,ry,sp,st.bkd,C,{}); var la=(st.bkd-90)*DEG; vec(g,rx,ry,Math.cos(la)*Lp*Math.min(n,2.4),Math.sin(la)*Lp*Math.min(n,2.4),C.hyd,C,M,FO.lift,{W:W});
    vec(g,rx,ry,0,Lp,C.power,C,M,FO.wt,{W:W});
    var items=[{t:"n "+nf(n,2)+" g",x:rx-30,ay:ry,on:true},{t:"Vs ×"+nf(Math.sqrt(n),2),x:rx,ay:ry,on:false},{t:nf(st.wdeg,1)+" °/s",x:cx,ay:cy,on:false}];
    chipRow(g,items,W/2,H-M.pad-(M.ph?9:12),C,M,{box:[M.pad,W-M.pad]});
  }
  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.bx=0; st.by=0; st.thd=st.pitch||0; st.gmd=0; st.vd=1; st.bkd=0; st.ta=0; st.th=0; st.om=0; st.ph=0; st.kick=0; st.gw=0; st.ng=1; st.tf=0;
      st.W=st.W||Wmax||0; st.bank=st.bank||0; st.kick=tp==="stability"||tp==="cg"?0.6:0; },
    calc:function(st){
      if(tp==="four"||tp==="turns"){ st.r=fPerf(st.pwr,st.pitch,tp==="turns"?st.bank:0); st.turnW=tp==="turns"?Math.tan((st.bank||0)*DEG)/Math.max(0.5,st.r.V):0; }
      if(tp==="stability"||tp==="cg"){ var x=0.06+0.36*st.cg/100, mg=0.36-x; st.mg=mg; st.tf=(0.27-x)/4.4; var k=mg>0.01?40*mg:mg<-0.01?40*mg:0, z=0.22;
        st.kk=k; var w0=Math.sqrt(Math.abs(k)); st.resp=k>0?function(t){ return Math.exp(-z*w0*t)*Math.cos(w0*Math.sqrt(1-z*z)*t); }:k<0?function(t){ return Math.min(1.3,Math.cosh(w0*t)*0.5+0.5); }:function(){ return 1; }; }
      if(tp==="loadfactor"){ st.vaW=va&&Wmax?va*Math.sqrt((st.W||Wmax)/Wmax):0; }
      if(tp==="steep"){ var v=st.v*1.68781, tb=Math.tan(st.bank*DEG); st.Rft=v*v/(32.174*tb); st.R=st.Rft; st.R20=v*v/(32.174*Math.tan(20*DEG)); st.w=32.174*tb/v; st.wdeg=st.w/DEG; }
    },
    step:function(st,dt){
      if(tp==="four"||tp==="turns"){ var r=st.r; st.thd=ez(st.thd,st.pitch,dt,3); st.gmd=ez(st.gmd,r.g,dt,2); st.vd=ez(st.vd,r.V,dt,2); st.bkd=ez(st.bkd,st.bank||0,dt,3);
        var sp=60*st.vd; st.bx+=dt*sp*Math.cos(st.gmd*DEG); st.by+=dt*sp*Math.sin(st.gmd*DEG); st.ta+=dt*(st.turnW||0)*1.6; }
      else if(tp==="stability"||tp==="cg"){ if(st.kick){ st.om+=st.kick*(st.dir?38:26); st.kick=0; st.gw=1; } st.gw=Math.max(0,st.gw-dt*0.9);
        var k=st.kk, w0=Math.sqrt(Math.abs(k)), acc=-k*st.th-2*0.22*w0*st.om; if(k===0) acc=-0.6*st.om; st.om+=acc*dt; st.th+=st.om*dt;
        if(Math.abs(st.th)>(st.dir?28:22)){ st.th=cl(st.th,st.dir?-28:-22,st.dir?28:22); st.om=0; } st.bx+=dt*50; st.ph+=dt;
        if(st.t%9<dt&&st.t>1&&Math.abs(st.th)<0.5&&k>0) st.kick=0.5; }
      else if(tp==="loadfactor"){ st.bkd=ez(st.bkd,st.bank,dt,3); var n=1/Math.cos(st.bkd*DEG); if(st.kick){ st.gw=1; st.kick=0; } st.gw=Math.max(0,st.gw-dt*1.2);
        st.ng=ez(st.ng,n*(1+0.45*Math.sin(st.gw*PI)),dt,6); st.bx+=dt*45; }
      else { st.bkd=ez(st.bkd,st.bank,dt,3); st.ta+=dt*st.w*3; }
    },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(tp==="four"||tp==="turns") draw4(g,W,H,st,C,M); else if(tp==="stability"||tp==="cg") drawS(g,W,H,st,C,M); else if(tp==="loadfactor") drawL(g,W,H,st,C,M); else drawP(g,W,H,st,C,M); },
    ro:function(st){
      if(tp==="four"||tp==="turns"){ var r=st.r, s=[FO.climb,FO.level,FO.desc,FO.stall][r.st], o=[[G.state,s],[FO.tmd,sg((r.T-r.D)*100,0)+"%"],[FO.lw,nf(r.L,2)],[FO.vrel,nf(r.V*100)+"%"],[FO.aoa,nf(r.a,0)+"°"]];
        if(tp==="turns") o.splice(2,1,[FO.perf,(st.bank<0?FO.turnL:st.bank>0?FO.turnR:FO.straight)+" · "+s]); return o; }
      if(tp==="stability"||tp==="cg"){ var mg=st.mg, sS=mg>0.01?FO.stPos:mg<-0.01?FO.stNeg:FO.stNeu;
        return [[FO.cgPos,st.cg<=15?FO.flim:st.cg>50?FO.outLim:st.cg===50?FO.alim:FO.inLim],[FO.sstat,sS],[FO.sdyn,mg>0.01?FO.dDamp:FO.dNone],[FO.tail,st.tf>0?FO.tdn:FO.tup],[FO.vs,"×"+nf(Math.sqrt(1+Math.max(-0.5,st.tf)),3)]]; }
      if(tp==="loadfactor"){ var n=1/Math.cos(st.bank*DEG), o2=[[FO.bank,nf(st.bank)+"°"],[FO.n,nf(n,2)+" g"],[FO.vsx,"×"+nf(Math.sqrt(n),2)]];
        if(st.vaW) o2.push([FO.vaw,"<bdi>"+nf(st.vaW)+" KIAS</bdi>"]); var lt=K.ft("load.normal_pos_flaps_up"); if(lt) o2.push([FO.lim,"<bdi>"+lt+"</bdi>"]); return o2; }
      var o3=[[FO.n,nf(1/Math.cos(st.bank*DEG),2)+" g"],[FO.vsx,"×"+nf(Math.sqrt(1/Math.cos(st.bank*DEG)),2)],[FO.rad,"<bdi>"+nf(st.Rft)+" ft</bdi>"],[FO.rate,"<bdi>"+nf(st.wdeg,1)+" °/s</bdi>"],[FO.t360,"<bdi>"+nf(360/st.wdeg)+" s</bdi>"]];
      if(sr) o3.push([FO.xstd,"×"+nf(st.wdeg/sr,1)]); var vt=K.ft("speed.va_2550"); if(vt) o3.push([FO.vaMax,"<bdi>"+vt+"</bdi>"]); return o3;
    }
  };
};
function sgn(v){ return v<0?-1:1; }

/* =====================================================================================================================
   aoa_stall — P = {topic: aoa|warning|system|flaps|slow|poweroff|poweron}
   Generic airfoil (NACA 2412 shape) and a generic lift curve: CL ≈ 0.1·(α+2) per degree (≈ 2π·α), peak at a critical angle
   labelled «مثال». Stall speeds appear only as the starts of the verified white and green arcs.
   ===================================================================================================================== */
var AO={capA:a("زاوية الهجوم والرفع","Angle of attack and lift"),capW:a("منبّه الانهيار والقلابات","Stall warning and flaps"),capS:a("منبّه الانهيار الهوائي","The pneumatic stall warning"),
 capF:a("القلابات الكهربائية","The electric flaps"),capSl:a("الطيران البطيء","Slow flight"),capOff:a("الانهيار بدون قدرة","Power-off stall"),capOn:a("الانهيار مع القدرة","Power-on stall"),
 aoa:a("زاوية الهجوم","Angle of attack"),rw:a("الريح النسبية","Relative wind"),chord:a("وتر الجناح","Chord line"),crit:a("الزاوية الحرجة (مثال)","Critical angle (example)"),
 att:a("الهواء ملتصق","Airflow attached"),buf:a("بداية الانفصال: اهتزاز","Separation begins: buffet"),stl:a("انهيار: الهواء منفصل","Stalled: airflow separated"),
 recover:a("استعِد: خفّض زاوية الهجوم","Recover: lower the angle of attack"),recA:a("استعِد","Recover"),cl:a("معامل الرفع (نسبي)","Lift coefficient (relative)"),
 curve:a("منحنى الرفع","Lift curve"),horn:a("المنبّه","Warning horn"),hornOn:a("يصفر","Sounding"),hornOff:a("صامت","Silent"),
 spd:a("السرعة","Airspeed"),flap:a("القلابات","Flaps"),up:a("مرفوعة","Up"),full:a("كاملة","Full"),vfe:a("حد سرعة هذا الموضع","Speed limit for this setting"),
 vs0:a("انهيار بقلابات كاملة: بداية القوس الأبيض","Stall, full flaps: white arc start"),vs1:a("انهيار بلا قلابات: بداية القوس الأخضر","Stall, flaps up: green arc start"),
 vsMid:a("بين القيمتين","Between the two"),vsRef:a("سرعة الانهيار المرجعية","Reference stall speed"),fW1:a("القلابات تخفض سرعة الانهيار","Flaps lower the stall speed"),
 fW2:a("قرب الانهيار: المنبّه يصفر","Near the stall: the horn sounds"),fW3:a("تحت سرعة الانهيار: انهيار","Below the stall speed: stalled"),overV:a("فوق حد سرعة القلابات","Above the flap speed limit"),
 white:a("القوس الأبيض","White arc"),green:a("القوس الأخضر","Green arc"),
 inlet:a("فتحة المنبّه","Warning inlet"),lwing:a("الحافة الأمامية للجناح الأيسر","Left wing leading edge"),reed:a("صفّارة القصبة","Reed horn"),tube:a("الأنبوب","Tube"),cabin:a("المقصورة","Cabin"),
 stag:a("نقطة الركود","Stagnation point"),pIn:a("الضغط عند الفتحة","Pressure at the inlet"),pPos:a("موجب: لا جريان","Positive: no flow"),pNeg:a("شفط: الهواء يخرج عبر القصبة","Suction: air drawn out through the reed"),
 noElec:a("الكهرباء مقطوعة","Electrical power off"),stillW:a("يعمل بلا كهرباء","Works without electricity"),fS1:a("زاوية صغيرة: نقطة الركود عند الفتحة","Small angle: stagnation point at the inlet"),
 fS2:a("زاوية كبيرة: الهواء يلتف فوق الفتحة فيشفط","High angle: air curls over the inlet and sucks"),aoaInd:a("مؤشر زاوية الهجوم الاستشاري","Advisory angle-of-attack indicator"),aoaStd:a("مؤشر زاوية الهجوم الاستشاري قياسي منذ","Advisory angle-of-attack indicator standard since"),
 lever:a("ذراع القلابات","Flap lever"),cb:a("قاطع الدائرة","Circuit breaker"),motor:a("المحرك الكهربائي","Electric motor"),actr:a("المشغّل اللولبي","Screw actuator"),
 bell:a("الذراع الزاوي","Bellcrank"),rod:a("قضيب دفع وسحب","Push-pull rod"),cables:a("كابلات إلى الجناح الآخر","Cables to the other wing"),slot:a("فتحة القلاب","Flap slot"),track:a("السكة والبكرات","Track and rollers"),
 cbOut:a("القاطع مسحوب","Breaker pulled"),stops:a("المحرك يتوقف عند الموضع","The motor stops at the setting"),noPow:a("لا كهرباء: القلابات لا تتحرك","No power: the flaps do not move"),
 liftR:a("الرفع","Lift"),dragR:a("المقاومة","Drag"),fF:a("الشق يمرر هواءً يبقي الجريان ملتصقاً","The slot feeds air that keeps the flow attached"),selPos:a("الموضع المختار","Selected setting"),
 rating:a("قيمة القاطع","Breaker rating"),
 preq:a("القدرة اللازمة (نسبية)","Power required (relative)"),back:a("الجهة الخلفية: أبطأ يحتاج قدرة أكثر","Back side: slower needs more power"),front:a("الجهة الأمامية","Front side"),
 region:a("منطقة المنحنى","Part of the curve"),backS:a("الجهة الخلفية","Back side"),ctlEff:a("فعالية أدوات التحكم","Control effectiveness"),less:a("أقل","Lower"),norm:a("عادية","Normal"),
 flapsTog:a("قلابات كاملة","Full flaps"),fSl1:a("أبطأ: زاوية هجوم أكبر وقدرة أكثر","Slower: higher angle of attack, more power"),minP:a("أقل قدرة","Minimum power"),
 fwd:a("أسرع","Faster"),critS:a("الزاوية الحرجة","Critical angle"),
 o0:a("تهيئة الاقتراب والقدرة إلى الخمول","Approach configuration, power to idle"),o1:a("ارفع الأنف بنعومة: السرعة تقل","Raise the nose smoothly: speed decays"),
 o2:a("المنبّه والاهتزاز","Horn and buffet"),o3:a("الانهيار: الأنف ينخفض","The stall: the nose drops"),o4:a("خفّض زاوية الهجوم وسوِّ الجناحين","Lower the angle of attack, level the wings"),
 o5:a("قدرة كاملة والقلابات على مراحل ثم صعود","Full power, flaps in stages, then climb"),
 n0:a("تهيئة الإقلاع أو المغادرة","Takeoff or departure configuration"),n1:a("القدرة والأنف إلى وضع الصعود","Power and nose up to a climb attitude"),n2:a("دواسة يمنى: الكرة في الوسط","Right rudder: ball centred"),
 n3:a("المنبّه ثم الانهيار","Horn, then the stall"),n4:a("خفّض زاوية الهجوم وسوِّ الجناحين","Lower the angle of attack, level the wings"),n5:a("قدرة كاملة وعد إلى الصعود","Full power and back to the climb"),
 noRud:a("دواسة غير كافية","Not enough rudder"),wdrop:a("جناح ينخفض: بداية دوران لولبي","A wing drops: a spin can start"),ball:a("الكرة","Ball"),pwr:a("القدرة","Power"),
 nextS:a("الخطوة التالية","Next step"),idle:a("خمول","Idle"),fullP:a("كاملة","Full"),aoaG:a("زاوية الهجوم (نسبية)","Angle of attack (relative)")};

/* NACA 2412 section, chord units, x 0..1 (built once) */
var FOIL=(function(){ var U=[], L=[], n=28, t=0.12, m=0.02, p=0.4; for(var i=0;i<=n;i++){ var x=(1-Math.cos(i/n*PI))/2, yt=5*t*(0.2969*Math.sqrt(x)-0.126*x-0.3516*x*x+0.2843*x*x*x-0.1015*x*x*x*x),
  yc=x<p?m/(p*p)*(2*p*x-x*x):m/((1-p)*(1-p))*((1-2*p)+2*p*x-x*x); U.push([x,yc+yt]); L.push([x,yc-yt]); } return {U:U,L:L}; })();
/* chord-unit point -> canvas (pivot at quarter chord, α deg nose up) */
function fP(x,y,cx,cy,c,al){ var ca=Math.cos(al*DEG), sa=Math.sin(al*DEG), u=x-0.25; return [cx+(u*ca+y*sa)*c, cy+(-y*ca+u*sa)*c]; }
function foil(g,cx,cy,c,al,C,o){ o=o||{}; var i, x1=o.cut||1, P=[];
  for(i=0;i<FOIL.U.length;i++) if(FOIL.U[i][0]<=x1+1e-6) P.push(fP(FOIL.U[i][0],FOIL.U[i][1],cx,cy,c,al));
  for(i=FOIL.L.length-1;i>=0;i--) if(FOIL.L[i][0]<=x1+1e-6) P.push(fP(FOIL.L[i][0],FOIL.L[i][1],cx,cy,c,al));
  g.save(); g.beginPath(); g.moveTo(P[0][0],P[0][1]); for(i=1;i<P.length;i++) g.lineTo(P[i][0],P[i][1]); g.closePath();
  g.fillStyle=o.fill||K.mix(C.panel,C.struct,0.45); g.fill(); g.lineWidth=1.4; g.strokeStyle=o.line||K.mix(C.panel,C.ink,0.6); g.stroke(); g.restore(); }
/* surface height at chord x (upper or lower), chord units */
function fY(x,up){ var A=up?FOIL.U:FOIL.L; if(x<=0) return A[0][1]; if(x>=1) return A[A.length-1][1]; for(var i=1;i<A.length;i++) if(A[i][0]>=x){ var t=(x-A[i-1][0])/(A[i][0]-A[i-1][0]); return A[i-1][1]+t*(A[i][1]-A[i-1][1]); } return 0; }
/* generic lift curve (relative): linear 0.1/deg, rounds to a peak at 16° (example), then falls */
function CLf(al){ var c=0.1*(al+2); if(al<=12) return c; if(al<=16) return c-0.0125*(al-12)*(al-12); return 1.6-0.06*Math.pow(al-16,1.5); }
var ACRIT=16;
/* streamlines around the foil in the free-stream frame; separation from xs (chord) when the angle nears critical. Built per input. */
function streams(al,cx,cy,c,x0,x1,rows){ var out=[], sep=al>10?cl(1-(al-10)/(ACRIT-10)*0.85,0.12,1):1.2, ca=Math.cos(al*DEG), sa=Math.sin(al*DEG);
  function surf(X,up){ /* free-stream frame: X along the wind from the quarter chord (chord units); returns surface y or null */
    var lo=-0.25*ca-0.02, hi=0.75*ca; if(X<lo||X>hi) return null; var x=X/ca+0.25; x=cl(x,0,1); var y=fY(x,up); return y*ca-(x-0.25)*sa; }
  for(var r=0;r<rows.length;r++){ var h=rows[r], up=h>=0, pts=[], k, X, y, pY=null, sOn=false, sy=0;
    for(k=0;k<=46;k++){ X=x0+(x1-x0)*k/46; var s=surf(X,up), d=Math.exp(-Math.abs(h)/0.45), le=-0.25*ca, te=0.75*ca, base;
      if(s!=null) base=s; else if(X<le){ var e0=surf(le+0.001,up)||0; base=e0*Math.exp(-(le-X)*2.2)+(0.12*al/16)*Math.exp(-(le-X)*1.2); }
      else { var e1=-0.75*sa; base=e1-(X-te)*0.22*Math.sin(al*DEG)*(al>ACRIT?0.4:1); }
      y=h+base*d+(up?0.02:-0.02)*d;
      if(up&&Math.abs(h)<0.45&&sep<=1){ var xc=X/ca+0.25; if(!sOn&&xc>sep&&pY!=null){ sOn=true; sy=pY; } if(sOn) y=Math.max(y,sy+(0.45-Math.abs(h))*0.04); }
      pY=y; pts.push([cx+X*c,cy-y*c]); }
    out.push({h:h,p:pts}); }
  return {L:out,sep:sep}; }

LAB.aoa_stall=function(P){
  P=P||{}; var tp=P.topic||"aoa";
  var wr=K.rng("speed.arc_white"), gr=K.rng("speed.arc_green"), v10=fv("speed.vfe_10"), v30=fv("speed.vfe_10_30");
  var FL=[0]; ["flaps.setting_10","flaps.setting_20","flaps.setting_30"].forEach(function(k){ var v=fv(k); if(v!=null) FL.push(v); });
  var fmax=fv("flaps.max")||FL[FL.length-1];
  function flapLab(i){ var v=FL[i|0]||0; return v?nf(v)+"°":AO.up; }
  var ctl=[], tog=[], pre=[], act=null, eq=[], SEQ=null;
  if(tp==="aoa"){ ctl.push({k:"aoa",ar:AO.aoa,min:0,max:22,step:1,v:6,f:function(v){ return nf(v)+"°"; }}); act={ar:AO.recA,fn:function(st){ st.aoa=4; }};
    pre.push({ar:AO.att,set:{aoa:6}},{ar:AO.buf,set:{aoa:14}},{ar:AO.stl,set:{aoa:19}}); eq=["L = ½·ρ·V²·S·CL","CL ≈ 2π·α (α ≤ α crit)"]; }
  else if(tp==="warning"){ var vlo=wr?Math.floor(wr[0]*0.8):0, vhi=v10||(gr?gr[0]*2:0);
    if(wr&&gr&&vhi) ctl.push({k:"spd",ar:AO.spd,min:vlo,max:vhi,step:1,v:Math.round((gr[0]+vhi)/2*0.85),f:function(v){ return nf(v)+" KIAS"; }});
    ctl.push({k:"fi",ar:AO.flap,min:0,max:FL.length-1,step:1,v:0,f:function(v){ return flapLab(v); }});
    if(gr) pre.push({ar:AO.vs1,set:{spd:Math.round(gr[0]*1.05),fi:0}}); if(wr) pre.push({ar:AO.vs0,set:{spd:Math.round(wr[0]*1.05),fi:FL.length-1}});
    eq=["Vs ∝ √(W ÷ CL max)","CL max ↑ ⇒ Vs ↓"]; }
  else if(tp==="system"){ ctl.push({k:"aoa",ar:AO.aoa,min:0,max:20,step:1,v:4,f:function(v){ return nf(v)+"°"; }}); tog.push({k:"pw",ar:AO.noElec,v:false});
    pre.push({ar:AO.att,set:{aoa:4}},{ar:AO.hornOn,set:{aoa:14}}); eq=["p = p∞ + ½ρV²·Cp","Cp ≤ 0 · "+AO.pNeg]; }
  else if(tp==="flaps"){ ctl.push({k:"fi",ar:AO.selPos,min:0,max:FL.length-1,step:1,v:0,f:function(v){ return flapLab(v); }}); tog.push({k:"cbo",ar:AO.cbOut,v:false});
    pre.push({ar:AO.up,set:{fi:0}},{ar:AO.full,set:{fi:FL.length-1}}); eq=["ΔCL ↑ · ΔCD ↑ · "+G.rel]; }
  else if(tp==="slow"){ var s0=wr?wr[0]:0, s1=gr?gr[0]:0, vh=v10||(s1?s1*2.2:0);
    if(s0&&s1&&vh) ctl.push({k:"spd",ar:AO.spd,min:Math.round(s0),max:Math.round(vh),step:1,v:Math.round(s1*1.3),f:function(v){ return nf(v)+" KIAS"; }});
    tog.push({k:"fl",ar:AO.flapsTog,v:false}); eq=["P req = a·V³ + b ÷ V · "+G.rel,"dP ÷ dV = 0: "+AO.minP]; }
  else { SEQ=tp==="poweron"?[AO.n0,AO.n1,AO.n2,AO.n3,AO.n4,AO.n5]:[AO.o0,AO.o1,AO.o2,AO.o3,AO.o4,AO.o5];
    ctl.push({k:"i",ar:G.step,min:0,max:SEQ.length-1,step:1,v:0,f:function(v){ return (v+1)+" / "+SEQ.length+" · "+SEQ[v|0]; }});
    if(tp==="poweron") tog.push({k:"nr",ar:AO.noRud,v:false}); act={ar:AO.nextS,fn:function(st){ st.i=(st.i+1)%SEQ.length; }};
    eq=[AO.recover]; }

  /* ---------- drawing pieces ---------- */
  function hornIcon(g,x,y,s,on,t,C){ g.save(); g.fillStyle=on?C.accent:K.mix(C.panel,C.struct,0.5); g.strokeStyle=K.mix(C.panel,C.ink,0.6); g.lineWidth=1.2;
    g.beginPath(); g.moveTo(x-s*0.5,y-s*0.22); g.lineTo(x,y-s*0.22); g.lineTo(x+s*0.5,y-s*0.55); g.lineTo(x+s*0.5,y+s*0.55); g.lineTo(x,y+s*0.22); g.lineTo(x-s*0.5,y+s*0.22); g.closePath(); g.fill(); g.stroke(); g.restore();
    if(on) for(var k=0;k<3;k++){ var f=(t*1.8+k/3)%1; g.save(); g.globalAlpha=1-f; g.strokeStyle=C.accent; g.lineWidth=1.6; g.beginPath(); g.arc(x+s*0.5,y,s*(0.4+f*1.1),-0.7,0.7); g.stroke(); g.restore(); } }
  function flowRows(g,S,t,C,cx,cy,c,o){ o=o||{}; g.save(); g.translate(cx,cy); g.scale(c,c);
    for(var r=0;r<S.L.length;r++){ var q=S.L[r], up=q.h>=0, v=up?34+20*Math.exp(-q.h/0.35):26; ln(g,q.p,K.alpha(C.ctrl,0.2),1/c);
      K.flow(g,q.p,t,K.alpha(C.ctrl,0.8),1.7/c,{dash:6/c,gap:10/c,v:v*(o.vs||1)/c}); } g.restore(); }
  /* main wing (cut at 74 % chord) and a single-slot flap running aft and down on its track; f = 0..1 of full travel */
  function flapWing(g,cx,cy,c,al,f,C,o){ o=o||{};
    var tr0=fP(0.72,0.0136,cx,cy,c,al), tr1=fP(0.86,-0.07,cx,cy,c,al);
    var hx=lerp(tr0[0],tr1[0],f), hy=lerp(tr0[1],tr1[1],f), fd=f*(fmax!=null?fmax:32);
    g.save(); g.translate(hx,hy); g.rotate((al+fd)*DEG); g.beginPath(); g.moveTo(0,-c*0.031); g.quadraticCurveTo(c*0.1,-c*0.036,c*0.28,c*0.0136); g.quadraticCurveTo(c*0.1,c*0.034,0,c*0.031);
    g.quadraticCurveTo(-c*0.03,0,0,-c*0.031); g.closePath();
    g.fillStyle=K.mix(C.panel,f>0.02?C.accent:C.struct,f>0.02?0.45:0.45); g.fill(); g.strokeStyle=f>0.02?C.accent:K.mix(C.panel,C.ink,0.6); g.lineWidth=1.4; g.stroke(); g.restore();
    foil(g,cx,cy,c,al,C,{cut:0.74});
    if(o.track) ln(g,[fP(0.74,0.0136,cx,cy,c,al),tr1],K.alpha(C.gear,0.7),2,[3,2]);
    if(f>0.15&&o.t!=null) K.flow(g,[[hx-c*0.06,hy+c*0.05],[hx-c*0.01,hy+c*0.01],[hx+c*0.06,hy-c*0.01]],o.t,C.accent,2,{v:30});
    return {tr0:tr0,tr1:tr1,hx:hx,hy:hy}; }
  function wake(g,cx,cy,c,al,sep,t,C){ if(sep>1) return; var n=14, x0=sep, te=1; for(var k=0;k<n;k++){ var f=(k/n+t*0.35)%1, x=x0+(te-x0+0.6)*f, yy=fY(Math.min(x,1),true)+0.04+0.12*f*(1.2-sep)+0.03*Math.sin(t*5+k);
      var p=fP(Math.min(x,1.4),yy,cx,cy,c,al); g.save(); g.globalAlpha=0.65*(1-f*0.6); g.strokeStyle=C.power; g.lineWidth=1.3; g.beginPath(); g.arc(p[0],p[1],2+c*0.025*(0.4+f),t*4+k,t*4+k+4.2); g.stroke(); g.restore(); } }
  function aoaTxt(st){ var al=st.aoa; return al>ACRIT?AO.stl:al>=12?AO.buf:AO.att; }

  function drawAoA(g,W,H,st,C,M){
    var al=st.ad, stl=st.aoa>ACRIT, bf=st.aoa>=12&&!stl, y0=head(g,W,C,M,AO.capA,aoaTxt(st),{line:stl?C.power:bf?C.fuel:C.accent,c:stl?C.power:C.ink,tag:G.ex});
    var cw=M.ph?0:W*0.34, box={x:M.pad,y:y0,w:W-2*M.pad-cw-(cw?M.pad:0),h:H-y0-M.pad-(M.ph?18:8)};
    var c=Math.min(box.w*0.58,box.h*1.5), cx=box.x+Math.max(box.w*0.42,c*0.55), cy=box.y+box.h*0.55;
    g.save(); g.beginPath(); g.rect(box.x,box.y,box.w,box.h); g.clip(); flowRows(g,st.S,st.t,C,cx,cy,c); wake(g,cx,cy,c,al,st.S.sep,st.t,C);
    foil(g,cx+(bf||stl?Math.sin(st.t*40)*1.2:0),cy,c,al,C,{});
    var le=fP(0,0,cx,cy,c,al), te=fP(1,0,cx,cy,c,al); ln(g,[[le[0]-(te[0]-le[0])*0.25,le[1]-(te[1]-le[1])*0.25],[te[0]+(te[0]-le[0])*0.15,te[1]+(te[1]-le[1])*0.15]],K.alpha(C.ink,0.5),1,[5,4]);
    ln(g,[[le[0]-c*0.55,le[1]],[le[0]+c*0.02,le[1]]],K.alpha(C.ctrl,0.9),1.4); K.arrow(g,le[0]-c*0.55,le[1],le[0]-c*0.18,le[1],C.ctrl,1.8,8);
    g.save(); g.strokeStyle=C.accent; g.lineWidth=2; g.beginPath(); g.arc(le[0],le[1],c*0.32,PI,PI+al*DEG,false); g.stroke(); g.restore();
    g.restore();
    K.tx(g,AO.rw,Math.max(box.x+2,le[0]-c*0.6),le[1]+M.sm+4,{c:C.ctrl,s:M.sm,a:"left",mw:c*0.45});
    K.plate(g,"α "+nf(st.aoa)+"°",le[0]-c*0.42,le[1]-c*0.16-M.sm,C,{s:M.fs,m:true,c:C.accent,line:C.accent,box:[box.x,box.x+box.w]});
    if(!M.ph) K.tx(g,AO.chord,te[0],te[1]+M.sm+6,{c:C.muted,s:M.sm,a:"right",mw:c*0.6});
    if(st.aoa>=13) hornIcon(g,box.x+box.w-M.fs*1.6,box.y+M.fs*1.6,M.fs*1.4,true,st.t,C);
    if(cw){ var cb={x:W-M.pad-cw+M.pad,y:y0+M.sm+8,w:cw-M.pad*1.5,h:box.h*0.72}, X=chart(g,cb,C,M,[0,22],[0,1.8],{xl:AO.aoa+" · °",yl:AO.curve});
      curve(g,function(a2){ return [X.X(a2),X.Y(CLf(a2))]; },0,22,44,C.hyd,2);
      var cx2=X.X(ACRIT); ln(g,[[cx2,cb.y],[cx2,cb.y+cb.h]],K.alpha(C.power,0.6),1.2,[3,3]); K.tx(g,AO.crit,cx2-4,cb.y+M.sm,{c:C.power,s:M.sm,a:"right",mw:cb.w*0.7});
      K.ping(g,X.X(st.aoa),X.Y(CLf(st.aoa)),7,st.t,stl?C.power:C.accent); }
    else chipRow(g,[{t:"CL "+nf(CLf(st.aoa),2),on:true},{t:AO.critS+" · 16° · "+G.ex}],W/2,H-M.pad-8,C,M);
  }
  function asi(g,cx,cy,r,C,M,v,o){ o=o||{}; var lo=o.lo, hi=o.hi, A=function(x){ return (150+(cl(x,lo,hi)-lo)/(hi-lo)*240)*DEG; };
    K.dial(g,cx,cy,r,C,{min:lo,max:hi,v:null,a0:150,a1:390});
    g.save(); g.lineCap="butt"; if(gr){ g.strokeStyle=K.alpha(C.hyd,0.9); g.lineWidth=Math.max(2.5,r*0.08); g.beginPath(); g.arc(cx,cy,r*0.88,A(gr[0]),A(Math.min(gr[1],hi))); g.stroke(); }
    if(wr){ g.strokeStyle=K.mix(C.ink,C.panel,0.08); g.lineWidth=Math.max(2.2,r*0.065); g.beginPath(); g.arc(cx,cy,r*0.77,A(wr[0]),A(Math.min(wr[1],hi))); g.stroke(); } g.restore();
    K.dial(g,cx,cy,r,C,{min:lo,max:hi,v:v,a0:150,a1:390,major:20,minor:10,lab:function(x){ return nf(x); },unit:"KIAS",face:"rgba(0,0,0,0)"}); }
  function drawWarn(g,W,H,st,C,M){
    var fl=FL[st.fi|0]||0, vs=st.vs, sp=st.spd, stl=sp<vs, hn=sp<vs*1.09, ov=fl>0&&st.vfe&&sp>st.vfe;
    var y0=head(g,W,C,M,AO.capW,stl?AO.fW3:hn?AO.fW2:ov?AO.overV:AO.fW1,{line:stl||ov?C.power:C.accent,c:stl||ov?C.power:C.ink});
    var bh=H-y0-M.pad-(M.ph?20:10), r=Math.min(bh*0.46,W*(M.ph?0.21:0.17)), ax=M.pad+r+4, ay=y0+bh*0.5;
    if(wr&&gr) asi(g,ax,ay,r,C,M,st.sd,{lo:0,hi:Math.ceil((v10||gr[0]*2.3)/20)*20+20});
    /* wing section with the flap */
    var c=Math.min((W-ax-r-M.pad*3)*0.62,bh*1.3), cx=ax+r+M.pad*2+c*0.3, cy=y0+bh*0.5, al=cl(6+(1-sp/(vs*1.6))*14,2,ACRIT+3);
    g.save(); g.beginPath(); g.rect(ax+r+M.pad,y0,W-ax-r-M.pad*2,bh); g.clip();
    for(var k=0;k<5;k++){ var yy=cy-c*0.3+k*c*0.15; K.flow(g,[[cx-c*0.6,yy],[cx+c*1.1,yy+(k<2?0:c*0.03*(k-1))+c*fl/fmax*0.08]],st.t,K.alpha(C.ctrl,0.55),1.4,{v:30+sp*0.3}); }
    flapWing(g,cx,cy,c,4,fmax?st.fa/fmax:0,C,{t:st.t});
    g.restore();
    if(fl>0) K.plate(g,AO.flap+" · "+nf(fl)+"°",cx+c*0.55,cy+c*0.2,C,{s:M.sm,c:C.accent,line:C.accent,box:[ax+r,W-M.pad]});
    hornIcon(g,W-M.pad-M.fs*1.5,y0+M.fs*1.4,M.fs*1.3,hn,st.t,C); K.tx(g,AO.horn,W-M.pad-M.fs*3.4,y0+M.fs*1.4,{c:hn?C.accent:C.muted,s:M.sm,a:"right"});
    var items=[]; if(gr) items.push({t:"Vs1 "+nf(gr[0])+" KIAS",on:fl===0,c:C.hyd}); if(wr) items.push({t:"Vs0 "+nf(wr[0])+" KIAS",on:fl===fmax}); if(fl>0&&st.vfe) items.push({t:"VFE "+nf(st.vfe)+" KIAS",c:ov?C.power:null});
    chipRow(g,items,(ax+r+W)/2,H-M.pad-(M.ph?9:12),C,M,{box:[M.ph?M.pad:ax+r*0.3,W-M.pad]});
  }
  function drawSys(g,W,H,st,C,M){
    var al=st.ad, suck=st.cp<-0.05, y0=head(g,W,C,M,AO.capS,suck?AO.fS2:AO.fS1,{});
    var box={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?18:8)}, c=Math.min(box.w*1.05,box.h*2.2), cx=box.x+box.w*0.06+c*0.25, cy=box.y+box.h*0.42;
    g.save(); g.beginPath(); g.rect(box.x,box.y,box.w,box.h); g.clip();
    var S=st.S2; flowRows(g,S,st.t,C,cx,cy,c,{vs:1.2});
    foil(g,cx,cy,c,al,C,{});
    /* stagnation point and inlet on the leading-edge contour (chord-units angle around the nose) */
    var ia=-0.15, sa=Math.max(-0.95,0.1-al/16*0.95), rN=0.016;
    function nose(t){ var x=rN*(1-Math.cos(t)), y=rN*Math.sin(t)*1.6+0.003; return fP(x+0.002,y,cx,cy,c,al); }
    var pin=nose(ia*PI), pst=nose(sa*PI); ln(g,[pin,fP(0.12,-0.005,cx,cy,c,al),fP(0.3,0.0,cx,cy,c,al)],K.alpha(C.sys,0.8),Math.max(2,c*0.006));
    if(suck) K.flow(g,[fP(0.3,0.0,cx,cy,c,al),fP(0.12,-0.005,cx,cy,c,al),pin],st.t,C.accent,2,{v:40});
    dot(g,pin[0],pin[1],Math.max(3,c*0.008),C.sys); K.ping(g,pst[0],pst[1],Math.max(6,c*0.02),st.t,C.power);
    g.restore();
    var hp=fP(0.3,0.0,cx,cy,c,al), hx=Math.min(hp[0]+M.fs*2,box.x+box.w-M.fs*2), hy=hp[1]; ln(g,[hp,[hx-M.fs,hy]],K.alpha(C.sys,0.8),2);
    var on=suck; hornIcon(g,hx,hy,M.fs*1.6,on,st.t,C);
    K.plate(g,AO.reed,hx,hy+M.fs*1.9,C,{s:M.sm,c:on?C.accent:C.ink,line:on?C.accent:C.line,box:[box.x,box.x+box.w]});
    K.plate(g,AO.inlet,pin[0]+M.fs*3,pin[1]+M.fs*2.2,C,{s:M.sm,c:C.sys,line:K.alpha(C.sys,0.6),box:[box.x,box.x+box.w]});
    K.plate(g,AO.stag,pst[0]+M.fs*3.2,Math.min(box.y+box.h-M.fs,pst[1]+M.fs*4),C,{s:M.sm,c:C.power,line:K.alpha(C.power,0.6),box:[box.x,box.x+box.w]});
    if(!M.ph){ var T=K.acFit("plan",{x:box.x+box.w*0.78,y:box.y+box.h*0.5,w:box.w*0.2,h:box.h*0.36},{}); if(T){ K.ac(g,T,C,{al:0.9}); K.ping(g,T.X(128),T.Y(132),6,st.t,C.sys);
      K.tx(g,AO.lwing,box.x+box.w*0.88,box.y+box.h*0.89+M.sm*0.5,{c:C.muted,s:M.sm,mw:box.w*0.3}); } }
    chipRow(g,[{t:"α "+nf(st.aoa)+"°",on:true},{t:st.pw?AO.stillW:AO.horn+": "+(on?AO.hornOn:AO.hornOff),c:st.pw?C.hyd:null}],W/2,H-M.pad-(M.ph?9:10),C,M);
  }
  function drawFlaps(g,W,H,st,C,M){
    var fl=FL[st.fi|0]||0, y0=head(g,W,C,M,AO.capF,st.cbo?AO.noPow:fl>0?AO.fF:AO.stops,{line:st.cbo?C.power:C.accent,c:st.cbo?C.power:C.ink});
    var top={x:M.pad,y:y0,w:W-2*M.pad,h:(H-y0-M.pad)*(M.ph?0.62:0.56)}, c=Math.min(top.w*0.66,top.h*2.3), cx=top.x+top.w*0.12+c*0.25, cy=top.y+top.h*0.45, fa=st.fa, f=fa/fmax;
    g.save(); g.beginPath(); g.rect(top.x,top.y,top.w,top.h); g.clip();
    for(var k=0;k<6;k++){ var yy=cy+c*[-0.3,-0.2,-0.11,0.08,0.17,0.27][k], dy=k>=3?c*0.06*f*(k-2):c*0.03*f; K.flow(g,[[top.x,yy],[cx+c*0.55,yy],[cx+c*0.95,yy+dy],[top.x+top.w,yy+dy*1.6]],st.t,K.alpha(C.ctrl,0.5),1.3,{v:34}); }
    var fw=flapWing(g,cx,cy,c,2,f,C,{t:st.t,track:true}), tr0=fw.tr0, tr1=fw.tr1, hx=fw.hx, hy=fw.hy;
    g.restore();
    if(!M.ph){ K.tx(g,AO.track,(tr0[0]+tr1[0])/2,tr1[1]+M.sm+6,{c:C.gear,s:M.sm,mw:120}); if(f>0.15) K.tx(g,AO.slot,hx-c*0.1,hy-c*0.08,{c:C.accent,s:M.sm}); }
    var bx0=top.x+top.w*0.72, bw=top.w*0.26; meter(g,bx0,top.y+M.sm+4,bw*0.62,0.45+0.45*f,C,M,C.hyd,AO.liftR,{mw:bw*0.36}); meter(g,bx0,top.y+M.sm*2+16,bw*0.62,0.15+0.75*f*f,C,M,C.power,AO.dragR,{mw:bw*0.36});
    /* the electric chain */
    var y1=top.y+top.h+4, h1=H-y1-M.pad, n=M.ph?4:6, gw=(W-2*M.pad)/n, run=!st.cbo&&Math.abs(st.fa-fl)>0.3, cyb=y1+h1*0.45, bh=Math.min(h1*0.6,M.fs*2.6);
    var lab=M.ph?[AO.lever,AO.cb,AO.motor,AO.actr]:[AO.lever,AO.cb,AO.motor,AO.actr,AO.bell,AO.rod], cols=[C.ctrl,C.sys,C.sys,C.gear,C.gear,C.struct];
    for(var i=0;i<n;i++){ var x=W-M.pad-gw*(i+1)+4, w=gw-8, on=(i===1&&st.cbo)||(i===2&&run);
      bx(g,x,cyb-bh/2,w,bh,C,i===1&&st.cbo?C.power:cols[i],{on:on});
      K.tx(g,lab[i],x+w/2,cyb+bh/2+M.sm*0.8,{c:C.muted,s:M.sm,mw:w+4});
      if(i===0){ var ly=cyb+bh*0.3-f*bh*0.6; ln(g,[[x+w*0.5,cyb+bh*0.32],[x+w*0.5,ly]],C.ink,2); dot(g,x+w*0.5,ly,3.5,C.accent); K.tx(g,flapLab(st.fi),x+w*0.22,cyb,{c:C.accent,s:M.sm,m:true}); }
      if(i===1) K.tx(g,K.ft("cb.flaps")||"—",x+w/2,cyb,{c:st.cbo?C.power:C.ink,s:M.sm,m:true,mw:w-4});
      if(i===2){ var ga=st.mp; for(var q=0;q<6;q++){ var aa=ga+q*PI/3; ln(g,[[x+w/2,cyb],[x+w/2+Math.cos(aa)*bh*0.32,cyb+Math.sin(aa)*bh*0.32]],run?C.accent:C.muted,1.5); } }
      if(i===3){ var ex=w*(0.2+0.6*f); ln(g,[[x+4,cyb],[x+ex,cyb]],C.ink,3); for(var q2=0;q2<6;q2++){ var sx=x+6+q2*(w-12)/6+md(st.mp*2,(w-12)/6); ln(g,[[sx,cyb-bh*0.25],[sx+3,cyb+bh*0.25]],K.alpha(C.ink,0.4),1); } }
      if(i===5){ var rx0=x+6+f*w*0.2; ln(g,[[rx0,cyb],[rx0+w*0.6,cyb]],C.ink,2.4); dot(g,rx0,cyb,2.6,C.ink); dot(g,rx0+w*0.6,cyb,2.6,C.ink); }
      if(i===4){ g.save(); g.translate(x+w/2,cyb); g.rotate(-0.5+f*0.9); var q=Math.min(w*0.3,bh*0.36); g.beginPath(); g.moveTo(0,0); g.lineTo(q,q*0.15); g.lineTo(q*0.15,-q); g.closePath();
        g.fillStyle=K.alpha(C.ctrl,0.35); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.6; g.stroke(); dot(g,0,0,2.4,C.ink); dot(g,q,q*0.15,1.8,C.ink); dot(g,q*0.15,-q,1.8,C.ink); g.restore(); }
      if(i<n-1){ var ax2=x-2, ay2=cyb; if(st.cbo&&i>=1) ln(g,[[ax2,ay2],[ax2-8,ay2]],K.alpha(C.muted,0.4),2,[2,2]); else K.flow(g,[[ax2,ay2],[ax2-8,ay2]],st.t,i<2?C.sys:C.gear,2,{v:run||i===0?20:0}); } }
    if(!M.ph) K.tx(g,AO.cables,M.pad+4,y1+h1-M.sm*0.4,{c:C.muted,s:M.sm,a:"left",mw:W*0.4});
  }
  function preqF(v,fl){ var vs=fl?(wr?wr[0]:36):(gr?gr[0]:52), vm=vs*1.3, a3=(fl?0.16:0.1)/(vm*vm*vm); return a3*v*v*v+3*a3*Math.pow(vm,4)/v; }
  function drawSlow(g,W,H,st,C,M){
    var vs=st.fl?(wr?wr[0]:0):(gr?gr[0]:0), vm=vs*1.3, sp=st.sd, back=st.spd<vm, hn=st.spd<vs*1.09;
    var y0=head(g,W,C,M,AO.capSl,back?AO.back:AO.fSl1,{line:back?C.fuel:C.accent,tag:G.rel});
    var cw=M.ph?W-2*M.pad:W*0.56, cb={x:M.pad+M.fs*1.2,y:y0+M.sm+6,w:cw-M.fs*1.6,h:H-y0-M.pad-M.sm*2-22};
    var lo=Math.round(wr?wr[0]*0.95:25), hi=Math.round(v10!=null?v10:125), X=chart(g,cb,C,M,[lo,hi],[0.3,1.25],{xl:AO.spd+" · KIAS",yl:AO.preq});
    g.save(); g.beginPath(); g.rect(cb.x,cb.y,cb.w,cb.h); g.clip();
    g.save(); g.fillStyle=K.alpha(C.fuel,0.1); g.fillRect(X.X(Math.max(lo,vs)),cb.y,X.X(vm)-X.X(Math.max(lo,vs)),cb.h); g.restore();
    curve(g,function(v){ return [X.X(v),X.Y(Math.min(1.25,preqF(v,st.fl)))]; },Math.max(lo,vs),hi,40,C.ink,2);
    curve(g,function(v){ return [X.X(v),X.Y(Math.min(1.25,preqF(v,!st.fl)))]; },Math.max(lo,st.fl?(gr?gr[0]:lo):(wr?wr[0]:lo)),hi,30,K.alpha(C.muted,0.5),1,[3,3]);
    g.restore(); ln(g,[[X.X(vs),cb.y],[X.X(vs),cb.y+cb.h]],C.power,1.4,[3,3]); K.tx(g,"Vs "+nf(vs),X.X(vs)+4,cb.y+M.sm,{c:C.power,s:M.sm,a:"left",m:true});
    if(!M.ph) K.tx(g,AO.backS,X.X((vs+vm)/2),cb.y+cb.h-M.sm,{c:C.fuel,s:M.sm,mw:X.X(vm)-X.X(vs)+30});
    K.ping(g,X.X(sp),X.Y(Math.min(1.25,preqF(sp,st.fl))),7,st.t,hn?C.power:C.accent);
    if(!M.ph){ var bx0=M.pad+cw+M.pad, bw=W-bx0-M.pad, by=y0, bh=H-y0-M.pad; skyBg(g,bx0,by,bw,bh*0.62,C,st,{});
      var al=cl(4+(1-(st.spd-vs)/(vm*1.4-vs))*10,2,ACRIT), th=al-1.5;
      K.icon(g,bx0+bw*0.5,by+bh*0.3,Math.min(bw*0.7,bh*0.6),th,C,{prop:true});
      if(hn) hornIcon(g,bx0+bw-M.fs*1.4,by+M.fs*1.4,M.fs*1.2,true,st.t,C);
      meter(g,bx0+6,by+bh*0.7,bw*0.55,cl(preqF(st.spd,st.fl)/1.4,0,1),C,M,C.accent,AO.pwr,{mw:bw*0.4});
      meter(g,bx0+6,by+bh*0.7+M.sm+12,bw*0.55,cl((al)/ACRIT,0,1),C,M,al>13?C.power:C.ctrl,AO.aoaG.split(" (")[0],{mw:bw*0.4}); }
  }
  /* phase table for the stall sequences: [pitch, aoa(0..1 of critical), speed (0..1), power (0..1), flapFrac, bank] */
  var PH_OFF=[[0,0.45,0.75,0,1,0],[8,0.75,0.45,0,1,0],[11,0.92,0.32,0,1,0],[2,1.15,0.28,0,1,0],[-2,0.5,0.4,0.1,1,0],[7,0.6,0.55,1,0.35,0]];
  var PH_ON=[[3,0.4,0.7,0.6,0.33,0],[14,0.7,0.5,1,0.33,0],[16,0.85,0.38,1,0.33,0],[10,1.12,0.3,1,0.33,0],[2,0.5,0.4,1,0.33,0],[9,0.6,0.55,1,0.1,0]];
  function drawSeq(g,W,H,st,C,M){
    var on=tp==="poweron", i=st.i|0, wd=on&&st.nr&&i===3, y0=head(g,W,C,M,on?AO.capOn:AO.capOff,wd?AO.wdrop:SEQ[i],{line:wd||i===3?C.power:C.accent,c:wd?C.power:C.ink});
    var lw=M.ph?0:W*0.36, box={x:M.pad,y:y0,w:W-2*M.pad-lw-(lw?M.pad:0),h:H-y0-M.pad-(M.ph?18:6)};
    skyBg(g,box.x,box.y,box.w,box.h,C,st,{gnd:Math.min(14,box.h*0.08)});
    var len=Math.min(box.w*0.5,box.h*1.1), cx=box.x+box.w*0.55, cy=box.y+box.h*0.45+st.yo;
    if(wr&&gr){ var tw=Math.max(10,M.fs*1.1), th=box.h*0.62, lo2=wr[0]*0.6, hi2=gr[0]*2.1;
      tape(g,box.x+M.fs*2.6,box.y+8,tw,th,C,M,{lo:lo2,hi:hi2,v:lo2+st.sp*(hi2-lo2),arcs:[[gr[0],gr[1],C.hyd,tw*0.45],[wr[0],wr[1],K.mix(C.ink,C.panel,0.1),tw*0.25]],vc:C.accent});
      K.tx(g,AO.spd,box.x+M.fs*2.6+tw/2,box.y+th+8+M.sm*0.8,{c:C.muted,s:M.sm,mw:M.fs*5}); }
    K.icon(g,cx,cy,len,st.pd,C,{prop:st.pw>0.05});
    if(st.bk>1){ /* a wing drop seen from behind, small inset */ rear(g,cx+len*0.55,cy-len*0.18,len*0.45,st.bk,C,{al:0.95}); }
    if(st.ad>0.88&&i>=2&&i<=3) hornIcon(g,box.x+box.w-M.fs*1.4,box.y+M.fs*1.4,M.fs*1.2,true,st.t,C);
    var gy=box.y+box.h-M.sm*0.9-4; meter(g,box.x+6,gy,box.w*0.4,cl(st.ad/1.2,0,1),C,M,st.ad>1?C.power:st.ad>0.85?C.fuel:C.ctrl,AO.aoaG,{mark:1/1.2,mw:box.w*0.5});
    meter(g,box.x+6,gy-M.sm-10,box.w*0.4,st.pw,C,M,C.accent,AO.pwr,{mw:box.w*0.5});
    if(on){ var bxx=box.x+box.w-M.fs*2.6, byy=box.y+box.h*0.5, bw2=M.fs*2.2, bo=st.ball; var br=Math.max(3,M.fs*0.4); g.save(); g.lineCap="round"; g.strokeStyle=K.alpha(C.ink,0.18); g.lineWidth=br*2+4; g.beginPath(); g.arc(bxx,byy-bw2*1.6,bw2*1.7,PI*0.32,PI*0.68); g.stroke();
      g.lineCap="butt"; g.strokeStyle=K.alpha(C.ink,0.6); g.lineWidth=1; for(var sd=-1;sd<=1;sd+=2){ var aq=PI*0.5+sd*br*1.15/(bw2*1.7); g.beginPath(); g.moveTo(bxx+Math.cos(aq)*(bw2*1.7-br-3),byy-bw2*1.6+Math.sin(aq)*(bw2*1.7-br-3)); g.lineTo(bxx+Math.cos(aq)*(bw2*1.7+br+3),byy-bw2*1.6+Math.sin(aq)*(bw2*1.7+br+3)); g.stroke(); } g.restore();
      dot(g,bxx+bo*bw2*0.8,byy-bw2*1.6+Math.sqrt(Math.max(0,bw2*1.7*bw2*1.7-bo*bo*bw2*bw2*0.64)),br,Math.abs(bo)>0.3?C.power:C.ink); K.tx(g,AO.ball,bxx,byy+bw2*0.1+br+M.sm*0.8+4,{c:C.muted,s:M.sm}); }
    if(lw) steps(g,W-M.pad-lw,y0+4,lw,SEQ,i,C,M,{});
    else K.dots(g,SEQ.length,i,W/2,H-M.pad-6,C,{});
  }
  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.ad=st.aoa||0; st.fa=0; st.mp=0; st.sd=st.spd||0; st.pd=0; st.pw=0; st.yo=0; st.sp=0.7; st.bk=0; st.ball=0; st.bx=0; st.by=0;
      if(tp==="flaps"){ st.fa=FL[st.fi|0]||0; } if(tp==="warning") st.fa=FL[st.fi|0]||0; },
    calc:function(st){
      if(tp==="aoa"){ st.S=streams(st.aoa,0,0,1,-0.9,1.9,[-0.5,-0.32,-0.16,0.08,0.2,0.34,0.5,0.7]); }
      if(tp==="system"){ st.S2=streams(st.aoa,0,0,1,-0.5,0.7,[-0.22,-0.12,-0.05,0.04,0.1,0.2]); st.cp=1-Math.pow(st.aoa/12.5,2)*1.12; }
      if(tp==="warning"){ var fl=FL[st.fi|0]||0, f=fmax?fl/fmax:0; st.vs=gr&&wr?gr[0]+(wr[0]-gr[0])*f:0; st.vfe=fl===0?0:fl<=(FL[1]||10)?v10:v30; }
      if(tp==="poweroff"||tp==="poweron") st.i=cl(Math.round(st.i),0,SEQ.length-1);
    },
    step:function(st,dt,W,H){
      st.bx+=dt*40;
      if(tp==="aoa"||tp==="system"){ st.ad=ez(st.ad,st.aoa,dt,5); }
      if(tp==="warning"){ st.sd=ez(st.sd,st.spd,dt,4); st.fa=ez(st.fa,FL[st.fi|0]||0,dt,2.5); }
      if(tp==="flaps"){ var tg=FL[st.fi|0]||0; if(!st.cbo){ var d=tg-st.fa, sp=8*dt; st.fa+=Math.abs(d)<sp?d:sp*sgn(d); if(Math.abs(d)>0.3) st.mp+=dt*9; } }
      if(tp==="slow"){ st.sd=ez(st.sd,st.spd,dt,3); }
      if(SEQ){ var T=(tp==="poweron"?PH_ON:PH_OFF)[st.i|0], wob=(st.i===2?Math.sin(st.t*28)*0.8:0), lp=(st.t%3.2)/3.2;
        var tpch=T[0]+(st.i===1?(lp-0.5)*3:0)+wob, tad=T[1]+(st.i===1?(lp-0.5)*0.1:0);
        st.pd=ez(st.pd,tpch,dt,st.i===3?5:2); st.ad=ez(st.ad,tad,dt,3); st.sp=ez(st.sp,T[2]+(st.i===1?(0.5-lp)*0.12:0),dt,1.5); st.pw=ez(st.pw,T[3],dt,2.5);
        var bkT=(tp==="poweron"&&st.nr&&st.i>=2&&st.i<=3)?(st.i===3?35:8):0; st.bk=ez(st.bk,bkT,dt,2);
        st.ball=ez(st.ball,tp==="poweron"?((st.nr&&st.i>=1&&st.i<=3)?0.7:0):0,dt,3); st.yo=ez(st.yo,st.i===3?6:0,dt,2); }
    },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(tp==="aoa") drawAoA(g,W,H,st,C,M); else if(tp==="warning") drawWarn(g,W,H,st,C,M); else if(tp==="system") drawSys(g,W,H,st,C,M);
      else if(tp==="flaps") drawFlaps(g,W,H,st,C,M); else if(tp==="slow") drawSlow(g,W,H,st,C,M); else drawSeq(g,W,H,st,C,M); },
    ro:function(st){
      if(tp==="aoa") return [[AO.aoa,nf(st.aoa)+"° · "+G.ex],[AO.cl,nf(CLf(st.aoa),2)],[G.state,aoaTxt(st)],[AO.horn,st.aoa>=13?AO.hornOn:AO.hornOff],[AO.crit,"16° · "+G.ex]];
      if(tp==="system") return [[AO.aoa,nf(st.aoa)+"° · "+G.ex],[AO.pIn,st.cp<-0.05?AO.pNeg:AO.pPos],[AO.horn,st.cp<-0.05?AO.hornOn:AO.hornOff],[AO.noElec,st.pw?AO.stillW:"—"],[AO.aoaStd,K.ft("cockpit.aoa_since")||"—"]];
      if(tp==="warning"){ var fl=FL[st.fi|0]||0, r=[[AO.flap,fl?nf(fl)+"°":AO.up]]; if(wr&&gr) r.push([AO.vsRef,fl===0?"<bdi>"+nf(gr[0])+" KIAS</bdi>":fl===fmax?"<bdi>"+nf(wr[0])+" KIAS</bdi>":AO.vsMid]);
        if(st.spd!=null) r.push([AO.spd,"<bdi>"+nf(st.spd)+" KIAS</bdi>"]); r.push([AO.horn,st.spd<st.vs*1.09?AO.hornOn:AO.hornOff]); if(fl&&st.vfe) r.push([AO.vfe,"<bdi>"+nf(st.vfe)+" KIAS</bdi>"]); return r; }
      if(tp==="flaps"){ var f2=FL[st.fi|0]||0, r2=[[AO.selPos,f2?nf(f2)+"°":AO.up],[AO.rating,K.ft("cb.flaps")||"—"],[G.state,st.cbo?AO.noPow:AO.stops]];
        var vfe=f2===0?null:f2<=(FL[1]||10)?K.ft("speed.vfe_10"):K.ft("speed.vfe_10_30"); if(vfe) r2.push([AO.vfe,"<bdi>"+vfe+"</bdi>"]); return r2; }
      if(tp==="slow"){ var vs=st.fl?(wr?wr[0]:0):(gr?gr[0]:0), vm=vs*1.3; if(!vs) return [[AO.flap,st.fl?AO.full:AO.up]];
        return [[AO.spd,"<bdi>"+nf(st.spd)+" KIAS</bdi>"],[AO.vsRef,"<bdi>"+nf(vs)+" KIAS</bdi>"],[AO.preq,nf(preqF(st.spd,st.fl)*100/1.4)+"%"],[AO.region,st.spd<vm?AO.backS:AO.front],[AO.horn,st.spd<vs*1.09?AO.hornOn:AO.hornOff],[AO.ctlEff,st.spd<vm?AO.less:AO.norm]]; }
      var i=st.i|0, o=[[G.step,(i+1)+" / "+SEQ.length],[G.state,SEQ[i]],[AO.horn,(i===2||i===3)?AO.hornOn:AO.hornOff]];
      if(tp==="poweron") o.push([AO.ball,st.nr&&i>=1&&i<=3?AO.noRud:AO.n2]); return o;
    }
  };
};

/* =====================================================================================================================
   aero_effects — P = {topic: leftturn|ground|spin|wake}
   All strengths are relative (no numbers about the aircraft). Ground effect uses the classic approximation
   φ(h/b) = (16·h/b)² / (1 + (16·h/b)²) on a generic wing seen from behind. The spin and the wake are schematic.
   ===================================================================================================================== */
var AE={capL:a("ميول الانعطاف لليسار","Left-turning tendencies"),capG:a("تأثير الأرض","Ground effect"),capS:a("الدوران اللولبي","The spin"),capW:a("الاضطراب الناتج عن الأجنحة","Wake turbulence"),
 tq:a("رد فعل العزم","Torque reaction"),ss:a("التيار الحلزوني","Spiralling slipstream"),pf:a("الحمل غير المتماثل للمروحة","P-factor"),gy:a("المبادرة الجيروسكوبية","Gyroscopic precession"),
 cause:a("السبب","Cause"),pwr:a("القدرة","Power"),aoa:a("زاوية الهجوم","Angle of attack"),rc:a("تصحيح بالدواسة اليمنى","Right-rudder correction"),
 corr:a("التصحيح","Correction"),applied:a("مطبّق","Applied"),rud:a("دواسة يمنى","Right rudder"),rollL:a("تدحرج إلى اليسار","Rolls left"),yawL:a("انعراج إلى اليسار","Yaws left"),
 effect:a("الأثر","Effect"),strength:a("الشدة","Strength"),ball:a("الكرة","Ball"),ballR:a("إلى اليمين","To the right"),ballC:a("في الوسط","Centred"),
 leftTire:a("ضغط أكبر على العجلة اليسرى","More load on the left tyre"),finL:a("يضرب الذيل من اليسار","Strikes the fin from the left"),
 descB:a("الشفرة النازلة: دفع أكبر","Descending blade: more thrust"),ascB:a("الشفرة الصاعدة: دفع أقل","Ascending blade: less thrust"),
 applF:a("القوة المطبّقة","Applied force"),felt:a("تظهر بعد ربع دورة","Felt a quarter turn later"),noseDn:a("اخفض الأنف بسرعة","Lower the nose quickly"),
 onPitch:a("عند حركة سريعة للمقود","With quick pitch changes"),rot:a("دوران المروحة","Propeller rotation"),behind:a("منظر من الخلف","View from behind"),above:a("منظر من الأعلى","View from above"),
 worst:a("أشدها: قدرة عالية وسرعة منخفضة","Strongest: high power, low speed"),ground:a("على الأرض في الإقلاع","On the ground at take-off"),relW:a("الريح النسبية","Relative wind"),
 trimmed:a("متوازنة في الإبحار","Balanced in cruise"),
 /* ground effect */
 hb:a("الارتفاع ÷ طول الجناحين","Height ÷ wingspan"),fast:a("سرعة زائدة في الاقتراب","Excess approach speed"),phi:a("معامل المقاومة المستحثة","Induced-drag factor"),
 red:a("انخفاض المقاومة المستحثة","Induced-drag reduction"),gOut:a("خارج التأثير تقريباً","Almost out of ground effect"),gWeak:a("تأثير ضعيف","Weak effect"),gMid:a("تأثير واضح","Noticeable effect"),gStrong:a("تأثير قوي","Strong effect"),
 vort:a("دوامات الطرف","Tip vortices"),dw:a("التيار الهابط","Downwash"),wingG:a("جناح عام","Generic wing"),zone:a("منطقة التأثير الأرضي","Ground-effect zone"),
 float:a("الطفو","Float"),longF:a("طفو طويل فوق المدرج","Long float over the runway"),normF:a("ملامسة قرب نقطة التصويب","Touchdown near the aim point"),aim:a("نقطة التصويب","Aim point"),
 curveG:a("المقاومة المستحثة · نسبي","Induced drag · relative"),approx:a("تقريب","Approximation"),
 /* spin */
 s0:a("الدخول: انهيار مع انعراج","Entry: stall plus yaw"),s1:a("البداية: الدوران لم يستقر","Incipient: rotation not yet steady"),s2:a("المتطور: دوران ونزول ثابتان","Developed: steady rotation and descent"),
 s3:a("الخانق إلى الحد الأدنى","Throttle to idle"),s4:a("الجنيحان في الوسط","Ailerons neutral"),s5:a("دواسة كاملة عكس الدوران","Full opposite rudder"),s6:a("دفع المقود بحزم","Elevator briskly forward"),
 s7:a("توقف الدوران: الدواسات في الوسط","Rotation stops: rudder neutral"),s8:a("اخرج من النزول بسحب لطيف","Pull out of the dive gently"),
 spiral:a("قارن: النزول الحلزوني","Compare: spiral dive"),sp1:a("خفّف القدرة","Reduce power"),sp2:a("سوِّ الجناحين","Level the wings"),sp3:a("اسحب بلطف","Pull gently"),
 rotS:a("الدوران","Rotation"),rotL:a("إلى اليسار","To the left"),stopped:a("توقف","Stopped"),spd:a("السرعة","Airspeed"),spdLow:a("منخفضة قرب الانهيار","Low, near the stall"),spdUp:a("ترتفع بسرعة","Rising fast"),
 wingL:a("الجناح الأيسر","Left wing"),wingR:a("الجناح الأيمن","Right wing"),moreSt:a("أكثر انهياراً","More stalled"),notSt:a("غير منهار","Not stalled"),
 thr:a("الخانق","Throttle"),ail:a("الجنيحان","Ailerons"),rudS:a("الدواسات","Rudder"),elev:a("المقود","Control wheel"),
 full:a("كامل","Full"),idle:a("أدنى","Idle"),neut:a("محايد","Neutral"),fwd:a("إلى الأمام","Forward"),aft:a("إلى الخلف","Aft"),rudR:a("يمنى كاملة","Full right"),rudL:a("يسرى","Left"),gentle:a("سحب لطيف","Gentle pull"),
 ctrls:a("أدوات التحكم","Controls"),pohS:a("اتبع إجراء دليل طائرتك ومدربك","Follow your aircraft's POH and instructor"),stallW:a("زاوية هجوم الجناح","Wing angle of attack"),
 /* wake */
 xw:a("ريح جانبية · مثال","Crosswind · example"),fromR:a("من اليمين","From the right"),fromL:a("من اليسار","From the left"),calm:a("ساكنة","Calm"),
 tko:a("الإقلاع خلف طائرة كبيرة","Departing behind a large aircraft"),pass:a("طائرة كبيرة تعبر","A large aircraft passes"),big:a("طائرة كبيرة","Large aircraft"),you:a("طائرتك","Your aircraft"),
 rwy:a("المدرج","Runway"),td:a("نقطة ملامستها","Its touchdown point"),rot2:a("نقطة رفع أنفها","Its rotation point"),stayAbove:a("ابقَ فوق مسارها","Stay above its path"),
 landBeyond:a("المس الأرض بعدها","Touch down beyond it"),rotBefore:a("ارفع الأنف قبلها","Rotate before it"),upwind:a("الدوامة في جهة الريح","Upwind vortex"),
 stays:a("تبقى فوق المدرج","Stays over the runway"),leaves:a("تبتعد عن المدرج","Moves away from the runway"),drift:a("الانجراف","Drift"),drL:a("الدوامتان إلى اليسار","Both drift left"),
 drR:a("الدوامتان إلى اليمين","Both drift right"),drO:a("تتباعدان إلى الجانبين","They spread apart"),rule:a("القاعدة","Rule"),ruleL:a("فوق مسارها وبعد نقطة ملامستها","Above its path, beyond its touchdown"),
 ruleT:a("قبل نقطة رفع أنفها وفوق مسار صعودها","Before its rotation point, above its climb"),sink:a("تنزل الدوامات تحت المسار","Vortices sink below the path"),sideV:a("منظر جانبي","Side view"),
 x0:a("الإقلاع والصعود","Take-off and climb"),x1:a("الإبحار","Cruise"),x2:a("طول جناح كامل","One full span"),x3:a("ربع طول الجناح","A quarter span"),x4:a("عُشر طول الجناح","A tenth of the span"),x5:a("الخطوة التالية","Next step"),x6:a("الانهيار + الانعراج = دوران لولبي","Stall + yaw = spin"),x7:a("ريح ساكنة","Calm wind"),x8:a("ريح جانبية خفيفة","Light crosswind"),x9:a("الجنيحان يصحّحان الميلان","Ailerons hold the wings level"),x10:a("اضغط: اخفض الأنف بسرعة","Press: lower the nose quickly")};

LAB.aero_effects=function(P){
  P=P||{}; var tp=P.topic||"leftturn";
  var ctl=[], tog=[], pre=[], act=null, eq=[], LT=[AE.tq,AE.ss,AE.pf,AE.gy], SP=[AE.s0,AE.s1,AE.s2,AE.s3,AE.s4,AE.s5,AE.s6,AE.s7,AE.s8], SPD=[AE.sp1,AE.sp2,AE.sp3];
  if(tp==="leftturn"){ ctl.push({k:"i",ar:AE.cause,min:0,max:3,step:1,v:0,f:function(v){ return LT[v|0]; }},{k:"pwr",ar:AE.pwr,min:0,max:100,step:5,v:90,f:function(v){ return nf(v)+"%"; }},
      {k:"aoa",ar:AE.aoa+" · "+G.rel,min:0,max:100,step:5,v:70,f:function(v){ return nf(v)+"%"; }});
    tog.push({k:"rc",ar:AE.rc,v:false}); act={ar:AE.noseDn,fn:function(st){ st.i=3; st.gyE=1; }};
    pre.push({ar:AE.x0,set:{pwr:100,aoa:80}},{ar:AE.x1,set:{pwr:65,aoa:20}});
    eq=["N tq ∝ P ÷ ω","Δ T ∝ P · α · "+G.rel]; }
  else if(tp==="ground"){ ctl.push({k:"h",ar:AE.hb,min:0.05,max:1.2,step:0.05,v:0.3,f:function(v){ return nf(v,2); }}); tog.push({k:"fast",ar:AE.fast,v:false});
    pre.push({ar:AE.x2,set:{h:1}},{ar:AE.x3,set:{h:0.25}},{ar:AE.x4,set:{h:0.1}});
    eq=["φ = (16·h ÷ b)² ÷ (1 + (16·h ÷ b)²) · "+AE.approx,"D i (h) = φ · D i (∞)"]; }
  else if(tp==="spin"){ ctl.push({k:"i",ar:G.step,min:0,max:SP.length-1,step:1,v:0,f:function(v){ return (v+1)+" / "+SP.length+" · "+SP[v|0]; }}); tog.push({k:"sp",ar:AE.spiral,v:false});
    act={ar:AE.x5,fn:function(st){ st.i=(st.i+1)%SP.length; }}; eq=[AE.x6,AE.pohS]; }
  else { ctl.push({k:"xw",ar:AE.xw,min:-10,max:10,step:1,v:3,f:function(v){ return v===0?AE.calm:(v>0?AE.fromR:AE.fromL)+" · "+nf(Math.abs(v))+" kt"; }});
    tog.push({k:"tk",ar:AE.tko,v:false}); act={ar:AE.pass,fn:function(st){ st.tt=0; }};
    pre.push({ar:AE.x7,set:{xw:0}},{ar:AE.x8,set:{xw:4}});
    eq=["x(t) = x0 ± u·t + w x·t · "+G.ex,AE.sink]; }

  /* ---------------- shared pieces ---------------- */
  function incl(g,x,y,w,bo,C,M){ var R=w*1.7, br=Math.max(3.5,w*0.12), cy=y-R; g.save(); g.lineCap="round"; g.strokeStyle=K.alpha(C.ink,0.16); g.lineWidth=br*2+4;
    g.beginPath(); g.arc(x,cy,R,PI*0.5-w*0.5/R,PI*0.5+w*0.5/R); g.stroke(); g.lineCap="butt"; g.strokeStyle=K.alpha(C.ink,0.6); g.lineWidth=1;
    for(var sd=-1;sd<=1;sd+=2){ var aq=PI*0.5+sd*br*1.2/R; g.beginPath(); g.moveTo(x+Math.cos(aq)*(R-br-3),cy+Math.sin(aq)*(R-br-3)); g.lineTo(x+Math.cos(aq)*(R+br+3),cy+Math.sin(aq)*(R+br+3)); g.stroke(); } g.restore();
    var aa=PI*0.5-cl(bo,-1,1)*w*0.45/R; dot(g,x+Math.cos(aa)*R,cy+Math.sin(aa)*R,br,Math.abs(bo)>0.2?C.power:C.ink); }
  function curvA(g,x,y,r,a0,a1,col,w){ g.save(); g.strokeStyle=col; g.lineWidth=w||2; g.beginPath(); g.arc(x,y,r,a0,a1,a1<a0); g.stroke(); g.restore();
    var e=a1, d=a1>a0?1:-1, hx=x+Math.cos(e)*r, hy=y+Math.sin(e)*r, tx=-Math.sin(e)*d, ty=Math.cos(e)*d; K.arrow(g,hx-tx*6,hy-ty*6,hx+tx*2,hy+ty*2,col,w||2,8); }
  function into(g,x,y,r,col){ ring(g,x,y,r,col,1.6); ln(g,[[x-r*0.6,y-r*0.6],[x+r*0.6,y+r*0.6]],col,1.6); ln(g,[[x-r*0.6,y+r*0.6],[x+r*0.6,y-r*0.6]],col,1.6); }

  /* ---------------- left-turning tendencies ---------------- */
  function ltS(st,i){ var p=st.pwr/100, q=st.aoa/100; return i===0?p:i===1?p*(0.35+0.65*q):i===2?p*q:p*0.6; }
  function ltTot(st){ return cl(0.3*ltS(st,0)+0.35*ltS(st,1)+0.35*ltS(st,2),0,1); }
  function drawLT(g,W,H,st,C,M){ var i=st.i|0, y0=head(g,W,C,M,AE.capL,LT[i],{tag:i===1||i===2?AE.above:AE.behind}), s=ltS(st,i), rc=!!st.rc;
    var rw=M.ph?0:W*0.33, box={x:M.pad,y:y0,w:W-2*M.pad-rw-(rw?M.pad:0),h:H-y0-M.pad-(M.ph?20:6)}, cx=box.x+box.w/2;
    if(i===0){ var sp=Math.min(box.w*0.8,box.h*1.45), gy=box.y+box.h-M.sm-10, yy=gy-sp*0.245, bk=rc?0:-3*s;
      ln(g,[[box.x,gy],[box.x+box.w,gy]],K.alpha(C.ink,0.4),1.5); rear(g,cx,yy,sp,bk,C,{prop:st.pa,hl:function(g2,s2){ g2.fillStyle=K.alpha(C.power,0.25+0.5*s*(rc?0.3:1)); g2.beginPath(); g2.ellipse(-s2*0.155,s2*0.205,s2*0.026,s2*0.04,0,0,PI2); g2.fill(); }});
      curvA(g,cx,yy,sp*0.16,-PI*0.75,-PI*0.15,C.accent,2); K.tx(g,AE.rot,cx+sp*0.2,yy-sp*0.2,{c:C.accent,s:M.sm,a:"left",mw:sp*0.4});
      if(s>0.05) curvA(g,cx,yy,sp*0.28,-PI*0.3,-PI*0.3-PI*0.5*Math.max(0.3,s),C.power,2.4);
      K.tx(g,AE.tq,cx-sp*0.3,yy-sp*0.3,{c:C.power,s:M.sm,a:"right",mw:sp*0.4});
      K.plate(g,AE.leftTire,cx-sp*0.16,gy+M.sm*0.5+4,C,{s:M.sm,c:C.power,line:K.alpha(C.power,0.6),box:[box.x,box.x+box.w]});
      if(rc) K.tx(g,AE.x9,cx+sp*0.32,yy+sp*0.02,{c:C.hyd,s:M.sm,a:"left",mw:box.x+box.w-(cx+sp*0.32)}); }
    else if(i===1||i===2){ var gp=K.geo("plan"), fr=null; if(i===2&&gp){ var bb=gp.bb, cxx=(bb[0]+bb[2])/2, sw=(bb[2]-bb[0])*0.36, lh=(bb[3]-bb[1]); fr=[cxx-sw,bb[1]-lh*0.32,cxx+sw,bb[1]+lh*0.5]; }
      var T=K.acFit("plan",{x:box.x+4,y:box.y+M.fs*1.4,w:box.w-8,h:box.h-M.sm-12-M.fs*1.4},fr?{frame:fr}:{}), sp2=K.pc(T,"spinner")||K.pc(T,"propeller"), fn=K.pc(T,"vertical_stabilizer"), fb=K.pb(T,"fuselage");
      if(!T||!sp2||!fn||!fb) return; var yaw=rc?0:-6*s, pcx=(sp2[0]+fn[0])/2, pcy=sp2[1]+(fn[1]-sp2[1])*0.42;
      g.save(); g.beginPath(); g.rect(box.x,box.y,box.w,box.h); g.clip(); g.translate(pcx,pcy); g.rotate(yaw*DEG); g.translate(-pcx,-pcy);
      K.ac(g,T,C,{hi:rc?{rudder:C.hyd}:i===1?{vertical_stabilizer:C.power}:{propeller:C.accent}});
      var hw=fb[2]*0.5;
      if(i===1){ var kq=1.3+1.4*st.aoa/100, n=46; for(var r=0;r<2;r++){ var pts=[]; for(var k=0;k<=n;k++){ var u=k/n, th=r*PI+kq*PI2*u-st.t*6*(0.3+0.7*st.pwr/100), R=hw*(1.6-0.75*u)*(0.7+0.3*st.pwr/100);
            pts.push([sp2[0]+R*Math.sin(th),sp2[1]+(fn[1]-sp2[1])*u,Math.cos(th)]); }
          for(var k2=0;k2<n;k2++){ var vis=pts[k2][2]>0; ln(g,[pts[k2],pts[k2+1]],vis?C.accent:K.alpha(C.accent,0.35),vis?2.2:1.2,vis?null:[2,3]); } }
        if(st.pwr>5){ var fy=fn[1]; K.arrow(g,fn[0]-hw*1.9,fy,fn[0]-3,fy,C.power,2.4,8); } }
      else { var pb2=K.pb(T,"propeller"), pr=pb2?pb2[2]/2:hw*2, L0=box.h*0.26*(0.3+0.7*st.pwr/100), dq=0.45*st.aoa/100;
        K.arrow(g,sp2[0]-pr*0.6,sp2[1],sp2[0]-pr*0.6,sp2[1]-L0*(1-dq),C.ctrl,2.4,8); K.arrow(g,sp2[0]+pr*0.6,sp2[1],sp2[0]+pr*0.6,sp2[1]-L0*(1+dq),C.power,2.8,9); }
      g.restore();
      if(i===1){ if(st.pwr>5) K.plate(g,AE.finL,fn[0]-hw*2.2,fn[1]+M.sm+8,C,{s:M.sm,c:C.power,line:K.alpha(C.power,0.6),box:[box.x,box.x+box.w],mw:box.w*0.6}); }
      else { var pb3=K.pb(T,"propeller"), pr3=pb3?pb3[2]/2:hw*2, ly=Math.max(box.y+M.sm,sp2[1]-box.h*0.13); K.plate(g,AE.descB,Math.min(box.x+box.w-60,sp2[0]+pr3*0.6+M.fs*5),ly,C,{s:M.sm,c:C.power,line:K.alpha(C.power,0.6),box:[sp2[0]+pr3*0.6+6,box.x+box.w],mw:box.x+box.w-sp2[0]-pr3*0.6-10});
        K.plate(g,AE.ascB,Math.max(box.x+60,sp2[0]-pr3*0.6-M.fs*5),ly+M.sm*2+8,C,{s:M.sm,c:C.ctrl,line:K.alpha(C.ctrl,0.6),box:[box.x,sp2[0]-pr3*0.6-6],mw:sp2[0]-pr3*0.6-box.x-10});
        if(!M.ph){ var il=Math.min(box.w*0.22,62), ix=box.x+il*1.0, iy=box.y+M.fs*1.4+il*0.45; K.icon(g,ix,iy,il,st.aoa/100*14,C,{prop:true}); K.arrow(g,ix-il*0.95,iy+il*0.02,ix-il*0.55,iy+il*0.02,C.ctrl,1.6,6);
          K.tx(g,AE.relW,ix,iy+il*0.32+M.sm,{c:C.ctrl,s:M.sm,mw:il*1.6}); } }
      if(s>0.05&&!rc&&i===1){ var nx=sp2[0], ny=sp2[1]-M.fs*0.6; curvA(g,nx+hw*3,ny+hw*2,hw*3.4,-PI*0.4,-PI*0.4-PI*0.35,C.power,2.2); K.tx(g,AE.yawL,nx-hw*2.4,ny-M.sm*0.4,{c:C.power,s:M.sm,a:"right",mw:nx-hw*2-box.x}); }
      if(rc){ K.tx(g,AE.rud,fn[0]+hw*2,fn[1]+M.sm,{c:C.hyd,s:M.sm,a:"left"}); } }
    else { var R2=Math.min(box.w*0.24,box.h*0.36), gx=box.x+box.w*0.36, gyy=box.y+box.h*0.5, e=st.gyE;
      g.save(); g.fillStyle=K.alpha(C.ink,0.06); g.beginPath(); g.arc(gx,gyy,R2,0,PI2); g.fill(); g.restore(); ring(g,gx,gyy,R2,K.alpha(C.ink,0.35),1.2,[4,3]);
      for(var b=0;b<2;b++){ var pa=st.pa+b*PI; ln(g,[[gx,gyy],[gx+Math.cos(pa)*R2*0.95,gyy+Math.sin(pa)*R2*0.95]],K.mix(C.panel,C.ink,0.55),Math.max(3,R2*0.08)); } dot(g,gx,gyy,R2*0.1,K.mix(C.panel,C.ink,0.7));
      curvA(g,gx,gyy,R2*1.12,-PI*0.85,-PI*0.62,C.accent,1.8);
      var al=0.35+0.65*e; g.save(); g.globalAlpha=al; into(g,gx,gyy-R2,M.fs*0.55,C.ctrl); curvA(g,gx,gyy,R2*0.75,-PI*0.5,-PI*0.06,C.power,2.4); into(g,gx+R2,gyy,M.fs*0.55,C.power); g.restore();
      K.plate(g,AE.applF,gx,gyy-R2-M.fs*1.4,C,{s:M.sm,c:C.ctrl,line:K.alpha(C.ctrl,0.6),box:[box.x,box.x+box.w]});
      K.plate(g,AE.felt,gx+R2+M.fs*0.4,gyy+M.fs*1.6,C,{s:M.sm,c:C.power,line:K.alpha(C.power,0.6),box:[box.x,box.x+box.w]});
      K.tx(g,AE.rot,gx-R2*0.9,gyy-R2*1.05,{c:C.accent,s:M.sm,a:"right",mw:gx-R2*0.9-box.x});
      var tx2=box.x+box.w*0.82, ty2=box.y+box.h*0.42, tl=Math.min(box.w*0.22,box.h*0.5); K.top(g,tx2,ty2,tl,rc?0:-10*e,C,{});
      if(e>0.1&&!rc) curvA(g,tx2,ty2,tl*0.62,-PI*0.4,-PI*0.4-PI*0.3*e,C.power,2);
      K.tx(g,AE.above,tx2,ty2+tl*0.75+M.sm,{c:C.muted,s:M.sm,mw:tl*1.6});
      if(e<0.05) K.tx(g,AE.x10,cx,box.y+box.h-M.sm*0.4,{c:C.muted,s:M.sm,mw:box.w}); }
    /* right column: the four tendencies, the ball and the correction */
    var bo=rc?0:ltTot(st)*0.9;
    if(rw){ var x0=W-M.pad-rw, mw=rw*0.5, yy2=y0+M.sm+6; K.tx(g,AE.strength+" · "+G.rel,W-M.pad,yy2,{c:C.muted,s:M.sm,a:"right",mw:rw}); yy2+=M.sm+10;
      for(var j=0;j<4;j++){ var on=j===i, v=j===3?st.gyE:ltS(st,j); K.tx(g,LT[j],W-M.pad,yy2,{c:on?C.ink:C.muted,s:M.sm,w:on?600:400,a:"right",mw:rw});
        meter(g,x0,yy2+M.sm+4,rw*0.92,v,C,M,on?C.accent:K.mix(C.panel,C.ink,0.4),null,{}); yy2+=M.sm*2+14; }
      var by=Math.min(H-M.pad-M.sm*4,yy2+M.fs*1.6); incl(g,x0+rw*0.3,by,Math.max(28,rw*0.24),bo,C,M); K.tx(g,AE.ball,x0+rw*0.3,by+M.sm+8,{c:C.muted,s:M.sm});
      K.tx(g,rc?AE.applied:AE.rud,W-M.pad,by-M.sm,{c:rc?C.hyd:C.power,s:M.sm,w:600,a:"right",mw:rw*0.45}); K.tx(g,AE.worst,W-M.pad,H-M.pad-M.sm*0.5,{c:C.muted,s:M.sm,a:"right",mw:rw}); }
    else chipRow(g,[i===3?{t:AE.onPitch,on:true}:{t:AE.strength+" · "+G.rel},i===3?null:{t:nf(s*100)+"%",on:true},{t:AE.ball+" · "+(bo>0.2?AE.ballR:AE.ballC),c:bo>0.2?C.power:null}],W/2,H-M.pad-8,C,M);
  }

  /* ---------------- ground effect ---------------- */
  function phiF(h){ var r=16*h; return r*r/(1+r*r); }
  function gState(h){ var p=phiF(h); return p>0.985?AE.gOut:p>0.92?AE.gWeak:p>0.75?AE.gMid:AE.gStrong; }
  function drawGE(g,W,H,st,C,M){ var h=st.h, ph=phiF(h), y0=head(g,W,C,M,AE.capG,gState(h),{tag:AE.approx,line:ph<0.75?C.accent:C.line});
    var cw=M.ph?0:W*0.36, fh=M.ph?(H-y0)*0.36:(H-y0)*0.3, box={x:M.pad,y:y0,w:W-2*M.pad-cw-(cw?M.pad:0),h:H-y0-fh-M.pad};
    var sp=Math.min(box.w*0.62,box.h*1.2), cx=box.x+box.w*0.5, gy=box.y+box.h-4, wy=gy-cl(h*sp,4,box.h-M.fs*1.6);
    g.save(); g.fillStyle=K.surf(C,0.08); g.fillRect(box.x,gy,box.w,4); g.restore(); ln(g,[[box.x,gy],[box.x+box.w,gy]],K.alpha(C.ink,0.45),1.4);
    /* the wing from behind */
    g.save(); g.fillStyle=K.mix(C.panel,C.struct,0.42); g.strokeStyle=K.mix(C.panel,C.ink,0.6); g.lineWidth=1.2; g.beginPath(); g.rect(cx-sp/2,wy-3,sp,6); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(cx,wy+sp*0.03,sp*0.045,sp*0.05,0,0,PI2); g.fill(); g.stroke(); g.restore();
    var vr=sp*0.07*(0.35+0.65*ph), dl=Math.min(gy-wy-6,sp*0.18)*ph;
    for(var sd=-1;sd<=1;sd+=2){ var vx=cx+sd*(sp/2), vy=wy+vr*0.5; for(var k=0;k<3;k++){ var rr2=vr*(0.45+k*0.3); g.save(); g.strokeStyle=K.alpha(C.ctrl,0.85-k*0.2); g.lineWidth=1.6; g.beginPath();
          var a0=st.t*4*(-sd)+k; g.arc(vx,vy,rr2,a0,a0+4.4*(sd<0?1:1)); g.stroke(); g.restore(); }
      if(dl>3) for(var q=1;q<=3;q++){ var ax=cx+sd*sp*0.12*q, ay=wy+6, L=dl*(1-0.15*q)*(0.6+0.4*Math.abs(Math.sin(st.t*2+q))); K.arrow(g,ax,ay,ax,ay+L,K.alpha(C.ctrl,0.8),1.6,6); } }
    K.tx(g,AE.vort,cx+sp/2+vr,wy+vr*1.6+M.sm*0.6,{c:C.ctrl,s:M.sm,a:"right",mw:sp*0.45}); if(!M.ph) K.tx(g,AE.wingG,cx,wy-M.sm*0.9-4,{c:C.muted,s:M.sm,mw:sp*0.4});
    /* height and span dimensions */
    var dx=cx-sp/2-10; if(dx>box.x+4){ ln(g,[[dx,wy],[dx,gy]],C.accent,1.2,[3,3]); K.tx(g,"h",dx-6,(wy+gy)/2,{c:C.accent,s:M.fs,m:true,a:"right"}); }
    var by2=wy-M.sm*2-10; ln(g,[[cx-sp/2,by2],[cx+sp/2,by2]],K.alpha(C.accent,0.7),1,[3,3]); ln(g,[[cx-sp/2,by2-3],[cx-sp/2,by2+3]],C.accent,1); ln(g,[[cx+sp/2,by2-3],[cx+sp/2,by2+3]],C.accent,1); K.tx(g,"b",cx-sp*0.3,by2-M.sm*0.7,{c:C.accent,s:M.fs,m:true});
    if(cw){ var cb={x:W-M.pad-cw+M.pad*0.5,y:y0+M.sm+10,w:cw-M.pad*1.2,h:box.h-M.sm*2-14}, X=chart(g,cb,C,M,[0,1.2],[0,1.05],{xl:"h ÷ b",yl:AE.curveG});
      curve(g,function(x){ return [X.X(x),X.Y(phiF(x))]; },0,1.2,60,C.ctrl,2); ln(g,[[X.X(1),cb.y+cb.h],[X.X(1),cb.y+cb.h-4]],C.muted,1);
      K.tx(g,"1",X.X(1),cb.y+cb.h+M.sm*0.9+2,{c:C.muted,s:M.sm,m:true}); K.ping(g,X.X(h),X.Y(ph),7,st.t,C.accent); }
    /* float strip */
    var fy0=box.y+box.h+M.pad*0.5, fb={x:M.pad,y:fy0,w:W-2*M.pad,h:H-fy0-M.pad}, rg=fb.y+fb.h-M.sm-6, zh=Math.min(fb.h*0.45,26), il=Math.min(fb.w*0.11,fb.h*0.9);
    g.save(); g.fillStyle=K.alpha(C.ctrl,0.08); g.fillRect(fb.x,rg-zh,fb.w,zh); g.restore(); ln(g,[[fb.x,rg],[fb.x+fb.w,rg]],K.alpha(C.ink,0.5),2);
    K.tx(g,AE.zone,fb.x+fb.w-4,rg-zh+M.sm*0.5+2,{c:C.ctrl,s:M.sm,a:"right",mw:fb.w*0.4});
    var xa=fb.x+fb.w*0.62; ln(g,[[xa,rg-3],[xa,rg+3]],C.accent,2); K.tx(g,AE.aim,xa,rg+M.sm*0.9+2,{c:C.accent,s:M.sm,mw:fb.w*0.3});
    var fl=st.fast?0.42:0.06, xe=xa-fb.w*fl, xs=fb.x+fb.w*0.96, ye=rg-K.iconGround(il)-1, u=(st.ft%5)/5, x, y, pitch;
    var xb=xa+fb.w*0.12; if(u<0.45){ var f=u/0.45; x=lerp(xs,xb,f); y=lerp(fb.y+il*0.2,rg-zh*0.6,f); pitch=-3; }
    else if(u<0.85){ var f2=(u-0.45)/0.4; x=lerp(xb,xe,f2); y=lerp(rg-zh*0.6,ye,Math.pow(f2,2.2)); pitch=4; } else { x=xe; y=ye; pitch=5; }
    K.icon(g,x,Math.min(y,ye),il,pitch,C,{prop:true}); ln(g,[[xe,rg-3],[xe,rg+3]],st.fast?C.power:C.hyd,2);
    if(st.fast){ ln(g,[[xa,rg-zh*0.25],[xe,rg-zh*0.25]],K.alpha(C.power,0.6),1.2,[3,3]); K.tx(g,AE.longF,(xa+xe)/2,rg-zh-M.sm*0.6,{c:C.power,s:M.sm,mw:Math.max(60,xa-xe+40)}); }
  }

  /* ---------------- spin ---------------- */
  var RATE=[0.25,0.7,1,1,0.95,0.7,0.35,0,0], CTL=[[0.5,0,-0.8,-1],[0.5,0,-1,-1],[0.4,0,-1,-1],[0,0,-1,-1],[0,0,-1,-1],[0,0,1,-1],[0,0,1,0.6],[0,0,0,0.1],[0,0,0,-0.35]];
  function drawSpin(g,W,H,st,C,M){ var i=st.i|0, sp=!!st.sp, y0=head(g,W,C,M,AE.capS,sp?AE.spiral:SP[i],{line:sp?C.fuel:i>=3?C.hyd:C.power,tag:G.rel});
    var lw=M.ph?0:W*0.36, cw=M.ph?(W-2*M.pad)*0.52:W*0.28, hb={x:M.pad,y:y0,w:W-2*M.pad-lw-cw-(lw?M.pad*2:M.pad),h:H-y0-M.pad-(M.ph?16:4)};
    /* helix column */
    var hx=hb.x+hb.w/2, R=Math.min(hb.w*(sp?0.38:0.2),hb.h*0.3), top=hb.y+M.sm, bot=hb.y+hb.h-M.sm*2, turns=3.2, ps=st.ph, rec=!sp&&i>=7;
    g.save(); g.beginPath(); g.rect(hb.x,hb.y,hb.w,hb.h); g.clip();
    for(var k=0;k<=80;k++){ var u=k/80, th=u*turns*PI2+ps, yy=top+(bot-top)*u, xx=hx+R*Math.sin(th); if(k) { ln(g,[[px,py],[xx,yy]],K.alpha(sp?C.fuel:C.ctrl,Math.cos(th)>0?0.55:0.18),1.2,[3,3]); } var px=xx, py=yy; }
    g.restore();
    var ua=0.42, tha=ua*turns*PI2+ps, ax=rec?hx:hx+R*Math.sin(tha), ay=top+(bot-top)*ua+(rec?(i===8?-hb.h*0.08:0):0), dep=Math.cos(tha), len=Math.min(hb.w*0.5,hb.h*0.32)*(rec?1:0.88+0.12*dep);
    K.top(g,ax,ay,len,rec?(i===8?0:180):-(tha/DEG)%360,C,{al:rec?1:0.75+0.25*dep});
    if(!rec&&RATE[i]>0.05||sp){ var ex=Math.min(R+len*0.45,hb.w*0.47), ey=ex*0.28, ecy=ay+len*0.5, ep=[]; for(var e2=0;e2<=16;e2++){ var aa=PI*(0.85-0.7*e2/16); ep.push([hx+Math.cos(aa)*ex,ecy+Math.sin(aa)*ey]); }
      ln(g,ep,C.power,2); K.arrow(g,ep[14][0],ep[14][1],ep[16][0],ep[16][1],C.power,2,8); }
    K.plate(g,AE.spd+" · "+(sp?AE.spdUp:AE.spdLow),hx,hb.y+hb.h-M.sm*0.6,C,{s:M.sm,c:sp?C.fuel:C.ink,line:sp?C.fuel:C.line,box:[hb.x,hb.x+hb.w],mw:hb.w});
    /* controls 2x2 */
    var cx0=hb.x+hb.w+M.pad, cwid=cw, ch=hb.h-(M.ph?0:M.sm*2+30), cs=CTL[i], gw=cwid/2, gh=ch/2;
    if(sp) cs=[0.2,0,0,-0.4];
    var labs=[AE.thr,AE.ail,AE.rudS,AE.elev];
    for(var q=0;q<4;q++){ var gx=cx0+(1-(q%2))*gw, gy2=hb.y+Math.floor(q/2)*gh, cxq=gx+gw/2, cyq=gy2+gh*0.45, on=!sp&&((i===3&&q===0)||(i===4&&q===1)||(i===5&&q===2)||(i===6&&q===3)||(i===7&&q===2)||(i===8&&q===3));
      bx(g,gx+3,gy2+3,gw-6,gh-6,C,on?C.accent:C.line,{on:on}); K.tx(g,labs[q],cxq,gy2+gh-M.sm*0.5-6,{c:on?C.ink:C.muted,s:M.sm,w:on?600:400,mw:gw-10});
      var s2=Math.min(gw,gh)*0.28, v=cs[q];
      if(q===0){ ln(g,[[cxq,cyq-s2],[cxq,cyq+s2]],K.alpha(C.ink,0.3),4); var ky=cyq+s2-v*2*s2; ln(g,[[cxq-s2*0.4,ky],[cxq+s2*0.4,ky]],C.accent,4); }
      else if(q===1){ g.save(); g.translate(cxq,cyq); g.rotate(v*0.6); ln(g,[[-s2,0],[s2,0]],C.ink,3); ln(g,[[-s2,-s2*0.4],[-s2,s2*0.4]],C.ink,3); ln(g,[[s2,-s2*0.4],[s2,s2*0.4]],C.ink,3); g.restore(); }
      else if(q===2){ for(var sd=-1;sd<=1;sd+=2){ var pushed=(sd<0&&v<0)||(sd>0&&v>0), py2=cyq+(pushed?s2*0.5*Math.abs(v):-s2*0.2); bx(g,cxq+sd*s2*0.55-s2*0.3,py2-s2*0.45,s2*0.6,s2*0.9,C,pushed?C.power:C.line,{on:pushed}); } }
      else { g.save(); g.fillStyle=K.mix(C.panel,C.struct,0.45); g.strokeStyle=K.mix(C.panel,C.ink,0.6); g.lineWidth=1.2; g.beginPath(); g.moveTo(cxq-s2*1.2,cyq); g.quadraticCurveTo(cxq-s2*0.9,cyq-s2*0.16,cxq+s2*0.2,cyq-s2*0.1); g.lineTo(cxq+s2*0.2,cyq+s2*0.1); g.quadraticCurveTo(cxq-s2*0.9,cyq+s2*0.12,cxq-s2*1.2,cyq); g.fill(); g.stroke();
          g.translate(cxq+s2*0.22,cyq); g.rotate(v*0.45); g.beginPath(); g.moveTo(0,-s2*0.1); g.lineTo(s2*0.95,0); g.lineTo(0,s2*0.1); g.closePath(); g.fillStyle=K.mix(C.panel,C.accent,0.5); g.fill(); g.strokeStyle=C.accent; g.stroke(); g.restore(); } }
    if(!M.ph){ var wy3=hb.y+ch+M.sm+8, ww=cwid*0.4; K.tx(g,AE.stallW,cx0+cwid,wy3-2,{c:C.muted,s:M.sm,a:"right",mw:cwid});
      var al=sp?0.25:(i>=6?0.3:i>=3?0.85:0.95), ar2=sp?0.25:(i>=6?0.28:i>=3?0.7:0.75);
      meter(g,cx0+cwid*0.02,wy3+M.sm+6,ww,al,C,M,al>0.8?C.power:C.hyd,AE.wingL,{mw:cwid*0.55-ww}); meter(g,cx0+cwid*0.02,wy3+M.sm*2+16,ww,ar2,C,M,ar2>0.8?C.power:C.hyd,AE.wingR,{mw:cwid*0.55-ww}); }
    if(lw){ var L=sp?SPD:SP, cur=sp?-1:i; steps(g,W-M.pad-lw,y0+4,lw,L,cur,C,M,{}); if(!sp) K.tx(g,AE.pohS,W-M.pad,H-M.pad-M.sm*0.4,{c:C.muted,s:M.sm,a:"right",mw:lw}); }
    else K.dots(g,SP.length,i,W/2,H-M.pad-5,C,{gap:9});
  }

  /* ---------------- wake turbulence ---------------- */
  var S0=0.78, H0=1.5, WS=0.13, YG=0.32, UO=0.1, WC=0.025;
  function vpos(t,sd,xw){ var tg=(H0-YG)/WS, y=t<tg?H0-WS*t:YG, out=t<tg?0:UO*(t-tg); return [sd*(S0/2+out)-WC*xw*t,y]; }
  function upNet(xw){ return xw===0?UO:UO-WC*Math.abs(xw); }
  function drawWake(g,W,H,st,C,M){ var xw=st.xw|0, tk=!!st.tk, y0=head(g,W,C,M,AE.capW,tk?AE.ruleT:AE.ruleL,{tag:G.ex});
    var sh=M.ph?0:(H-y0)*0.36, fb={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-sh-M.pad-(M.ph?14:0)}, U=Math.min(fb.w/3.4,(fb.h-M.fs*1.5)/(H0+0.75)), cx=fb.x+fb.w/2, gy=fb.y+fb.h-M.sm-6;
    function P(x,y){ return [cx+x*U,gy-y*U]; }
    /* runway and ground */
    g.save(); g.fillStyle=K.surf(C,0.1); var r0=P(-0.35,0), r1=P(0.35,0); g.fillRect(r0[0],gy,r1[0]-r0[0],5); g.restore(); ln(g,[[fb.x,gy],[fb.x+fb.w,gy]],K.alpha(C.ink,0.4),1.4);
    K.tx(g,AE.rwy,cx,gy+M.sm*0.9+4,{c:C.muted,s:M.sm});
    var t=st.tt, fade=cl(1-(t-9)/5,0,1);
    /* the large aircraft (generic) going away, then gone */
    var ga=cl(1-t/3,0,1); if(ga>0.02){ var pa=P(0,H0-0.06), s=U*(0.55+0.45*ga); g.save(); g.globalAlpha=ga; g.fillStyle=K.mix(C.panel,C.struct,0.45); g.strokeStyle=K.mix(C.panel,C.ink,0.6); g.lineWidth=1.2;
      g.beginPath(); g.moveTo(pa[0]-s*0.5,pa[1]+s*0.02); g.lineTo(pa[0],pa[1]+s*0.06); g.lineTo(pa[0]+s*0.5,pa[1]+s*0.02); g.lineTo(pa[0]+s*0.5,pa[1]+s*0.04); g.lineTo(pa[0],pa[1]+s*0.09); g.lineTo(pa[0]-s*0.5,pa[1]+s*0.04); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(pa[0],pa[1]+s*0.05,s*0.07,s*0.07,0,0,PI2); g.fill(); g.stroke(); g.beginPath(); g.rect(pa[0]-s*0.008,pa[1]-s*0.17,s*0.016,s*0.16); g.fill(); g.stroke();
      [-0.2,0.2].forEach(function(e){ g.beginPath(); g.ellipse(pa[0]+e*s,pa[1]+s*0.1,s*0.03,s*0.03,0,0,PI2); g.fill(); g.stroke(); }); g.restore();
      K.tx(g,AE.big,pa[0]-s*0.55,pa[1]+s*0.04,{c:C.muted,s:M.sm,a:"right",mw:fb.w*0.3}); }
    /* vortices */
    for(var sd=-1;sd<=1;sd+=2){ var v=vpos(t,sd,xw), p=P(v[0],v[1]); if(p[0]<fb.x-10||p[0]>fb.x+fb.w+10) continue;
      for(var k=0;k<3;k++){ var rr2=U*0.08*(0.5+k*0.35); g.save(); g.globalAlpha=fade*(0.9-k*0.22); g.strokeStyle=C.power; g.lineWidth=1.8; g.beginPath(); var a0=st.t*5*(sd<0?1:-1)+k*1.3; g.arc(p[0],p[1],rr2,a0,a0+4.5); g.stroke(); g.restore(); }
      var up=(xw>0&&sd>0)||(xw<0&&sd<0); if(up&&fade>0.3&&xw!==0&&t>3) K.tx(g,AE.upwind,p[0],p[1]+U*0.16+M.sm*0.6,{c:C.power,s:M.sm,mw:fb.w*0.3}); }
    /* trail of positions (sink then spread) */
    for(var sd2=-1;sd2<=1;sd2+=2){ var pts=[]; for(var q=0;q<=28;q++){ var vv=vpos(q*0.5,sd2,xw); pts.push(P(vv[0],vv[1])); } ln(g,pts,K.alpha(C.power,0.25),1,[2,4]); }
    /* wind arrow */
    if(xw){ var wx=xw>0?fb.x+fb.w-M.fs*3:fb.x+M.fs*3, wyy=fb.y+M.sm+4, dl=Math.min(60,Math.abs(xw)*6)*(xw>0?-1:1); K.flow(g,[[wx,wyy],[wx+dl,wyy]],st.t,C.ctrl,2,{v:20}); K.arrow(g,wx+dl*0.6,wyy,wx+dl,wyy,C.ctrl,2,7);
      K.tx(g,G.wind,wx+dl/2,wyy+M.sm+4,{c:C.ctrl,s:M.sm}); }
    /* your aircraft above the path */
    var ya=P(0,H0+0.5); rear(g,ya[0],ya[1],U*0.42,0,C,{prop:st.pa}); K.tx(g,AE.stayAbove,ya[0]-U*0.26,ya[1]+U*0.02,{c:C.hyd,s:M.sm,a:"right",mw:fb.w*0.3}); ln(g,[[ya[0],ya[1]+U*0.12],[ya[0],P(0,H0)[1]-U*0.12]],K.alpha(C.hyd,0.5),1,[2,3]);
    /* side view: path, its touchdown or rotation point, your path */
    if(sh){ var sb={x:M.pad,y:fb.y+fb.h+M.pad*0.4,w:W-2*M.pad,h:sh-M.pad*0.4}, rg=sb.y+sb.h-M.sm-6, xT=sb.x+sb.w*0.5;
      ln(g,[[sb.x,rg],[sb.x+sb.w,rg]],K.alpha(C.ink,0.5),2); K.tx(g,AE.sideV,sb.x+2,sb.y+M.sm*0.4,{c:C.muted,s:M.sm,a:"left",mw:sb.w*0.3});
      var mk=tk?AE.rot2:AE.td; ln(g,[[xT,rg-6],[xT,rg+4]],C.power,2); K.tx(g,mk,xT,rg+M.sm*0.9+2,{c:C.power,s:M.sm,mw:sb.w*0.3});
      var x1=tk?xT:sb.x+sb.w*0.98, y1=tk?rg:sb.y+sb.h*0.18, x2=tk?sb.x+sb.w*0.02:xT, y2=tk?sb.y+sb.h*0.18:rg;
      ln(g,[[x1,y1],[x2,y2]],K.alpha(C.power,0.7),2); for(var d=0;d<7;d++){ var f=(d/7+st.t*0.05)%1, fx2=lerp(x1,x2,f), fy2=lerp(y1,y2,f)+f*0+(tk?(1-f):f)*0+sb.h*0.12*((st.t*0.3+d*0.37)%1); if(fy2<rg-2) { g.save(); g.globalAlpha=0.5; ring(g,fx2,fy2,3,C.power,1.2); g.restore(); } }
      var yx1=tk?xT+sb.w*0.12:sb.x+sb.w*0.98, yy1=tk?rg:sb.y+sb.h*0.02, yx2=tk?sb.x+sb.w*0.02:xT-sb.w*0.12, yy2=tk?sb.y+sb.h*0.0:rg;
      if(tk){ ln(g,[[yx1,rg],[xT+sb.w*0.04,rg-1],[yx2,yy2]],C.hyd,2.2); } else ln(g,[[yx1,yy1],[xT-sb.w*0.06,rg-sb.h*0.08],[yx2,yy2]],C.hyd,2.2);
      var tagx=tk?xT+sb.w*0.12:xT-sb.w*0.12; ln(g,[[tagx,rg-6],[tagx,rg+4]],C.hyd,2); K.tx(g,tk?AE.rotBefore:AE.landBeyond,tagx+(tk?sb.w*0.02:-sb.w*0.02),rg-M.sm-6,{c:C.hyd,s:M.sm,a:tk?"left":"right",mw:sb.w*0.3});
      K.tx(g,AE.big,(x1+x2)/2+sb.w*0.05,(y1+y2)/2+M.sm+4,{c:C.power,s:M.sm,mw:sb.w*0.2}); K.tx(g,AE.you,(yx1+yx2)/2-sb.w*0.06,(yy1+yy2)/2-M.sm-2,{c:C.hyd,s:M.sm,mw:sb.w*0.2}); }
  }

  function ltRo(st){ var i=st.i|0, s=ltS(st,i), bo=st.rc?0:ltTot(st)*0.9;
    return [[AE.cause,LT[i]],[AE.effect,i===0?AE.rollL:AE.yawL],[AE.strength+" · "+G.rel,i===3?AE.onPitch:nf(s*100)+"%"],[AE.ball,bo>0.2?AE.ballR:AE.ballC],[AE.corr,st.rc?AE.applied:AE.rud]]; }
  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.pa=0; st.gyE=0; st.ft=0; st.ph=0; st.tt=0; st.bx=0; },
    calc:function(st){ if(tp==="leftturn"||tp==="spin") st.i=cl(Math.round(st.i),0,tp==="spin"?SP.length-1:3); },
    step:function(st,dt){ st.pa+=dt*(tp==="leftturn"?(4+14*(st.pwr||0)/100):12); st.gyE=Math.max(0,st.gyE-dt*0.45); st.ft+=dt; st.tt=(st.tt+dt)%14;
      if(tp==="spin"){ st.ph+=dt*(st.sp?2.2:3*RATE[st.i|0]); } },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(tp==="leftturn") drawLT(g,W,H,st,C,M); else if(tp==="ground") drawGE(g,W,H,st,C,M); else if(tp==="spin") drawSpin(g,W,H,st,C,M); else drawWake(g,W,H,st,C,M); },
    ro:function(st){
      if(tp==="leftturn") return ltRo(st);
      if(tp==="ground"){ var p=phiF(st.h); return [[AE.hb,nf(st.h,2)],[AE.phi+" · "+AE.approx,nf(p,2)],[AE.red,nf((1-p)*100)+"%"],[G.state,gState(st.h)],[AE.float,st.fast?AE.longF:AE.normF]]; }
      if(tp==="spin"){ var i=st.i|0; if(st.sp) return [[G.state,AE.spiral],[AE.spd,AE.spdUp],[AE.wingL,AE.notSt],[G.act,SPD.join(" ← ")]];
        var c=CTL[i]; return [[G.step,(i+1)+" / "+SP.length],[G.phase,SP[i]],[AE.rotS,i>=7?AE.stopped:AE.rotL],[AE.spd,AE.spdLow],[AE.rudS,c[2]>0.5?AE.rudR:c[2]<-0.5?AE.rudL:AE.neut],[AE.elev,c[3]>0.4?AE.fwd:c[3]<-0.5?AE.aft:i===8?AE.gentle:AE.neut]]; }
      var xw=st.xw|0, net=upNet(xw); return [[AE.xw,xw===0?AE.calm:(xw>0?AE.fromR:AE.fromL)+" · "+nf(Math.abs(xw))+" kt"],[AE.upwind,xw!==0&&Math.abs(net)<0.04?AE.stays:AE.leaves],
        [AE.drift,xw===0?AE.drO:xw>0?AE.drL:AE.drR],[AE.rule,st.tk?AE.ruleT:AE.ruleL]];
    }
  };
};

/* =====================================================================================================================
   nav — P = {mode: plan|vor|gps|lost}
   A generic map (no real place). Bearings and distances are flat-map geometry («مثال»). The CDI needle is relative: no
   full-scale values (not verified), only "centred / part / full deflection".
   ===================================================================================================================== */
var NV={capP:a("تخطيط الرحلة والتوجه المباشر","Flight planning and Direct-To"),capV:a("الملاحة بجهاز VOR","VOR navigation"),capG:a("الملاحة بالأقمار الصناعية","GPS navigation"),capL:a("إجراءات الضياع","Lost procedures"),
 dto:a("التوجه المباشر","Direct-To"),tgt:a("النقطة الهدف","Target waypoint"),pos:a("موقعك على الخط","Your position on the route"),adv:a("تقدّم","Advance"),
 route:a("الخطة","Flight plan"),active:a("المقطع النشط","Active leg"),dist:a("المسافة","Distance"),brg:a("الاتجاه إليها","Bearing to it"),newLine:a("خط جديد من موقعك","New line from your position"),
 legOld:a("المقاطع المتجاوزة","Skipped legs"),here:a("موقعك","Your position"),mode:a("النمط","Mode"),fpl:a("اتبع الخطة","Follow the plan"),
 obs:a("المسار المختار","Selected course"),radial:a("الشعاع","Radial"),hdg:a("اتجاه الأنف","Heading"),station:a("محطة VOR","VOR station"),flag:a("المؤشر","Flag"),
 needle:a("الإبرة","Needle"),centred:a("في الوسط","Centred"),nRight:a("إلى اليمين","To the right"),nLeft:a("إلى اليسار","To the left"),full:a("انحراف كامل","Full deflection"),
 offAng:a("الفرق عن المسار","Angle off the course"),sense:a("الإحساس","Sensing"),normal:a("عادي","Normal"),reverse:a("معكوس","Reverse"),noHdg:a("الإبرة لا تتأثر باتجاه الأنف","The needle ignores heading"),
 toS:a("نحو المحطة","Towards the station"),fromS:a("من المحطة","From the station"),abeam:a("عند الحد: المؤشر يتبدّل","Abeam: the flag changes"),
 onR:a("على الشعاع","On the radial"),revP:a("إحساس معكوس","Reverse sensing"),
 xtk:a("البعد عن المسار · نسبي","Cross-track · relative"),term:a("قرب المطار: حساسية أعلى","Near the airport: more sensitive"),wind:a("ريح جانبية بلا تصحيح","Crosswind, no correction"),
 nextW:a("النقطة التالية","Next waypoint"),dtk:a("المسار المطلوب","Desired track"),trk:a("المسار الفعلي","Actual track"),enr:a("بين المطارات","En route"),trm:a("قرب المطار","Terminal"),
 sens:a("الحساسية","Sensitivity"),match:a("طابق المسارين","Match the two tracks"),onTrack:a("على المسار","On track"),drift:a("انجراف مع الريح","Drifting with the wind"),
 seq:a("الانتقال إلى المقطع التالي","Sequencing to the next leg"),
 c1:a("اصعد","Climb"),c2:a("اتصل","Communicate"),c3:a("اعترف","Confess"),c4:a("اتبع التعليمات","Comply"),c5:a("وفّر","Conserve"),
 m1:a("رؤية ومدى راديو أوسع","Wider view and radio range"),m2:a("بالمراقبة الجوية","With air traffic control"),m3:a("قل إنك لا تعرف موقعك","Say you do not know where you are"),
 m4:a("نفّذ التعليمات ورمز المرسل المجيب","Follow instructions and the transponder code"),m5:a("قدرة أقل وخليط أفقر، كما يقول الدليل","Reduce power and lean per the handbook"),
 tmin:a("الزمن منذ آخر موقع مؤكد","Time since the last known position"),fix:a("تحديد الموقع بشعاعين","A fix from two radials"),circle:a("دائرة الشك","Circle of uncertainty"),
 last:a("آخر موقع مؤكد","Last known position"),est:a("الموقع المقدّر","Estimated position"),line:a("معلم خطي","Line feature"),river:a("نهر كبير","Large river"),
 radius:a("نصف القطر","Radius"),fixed:a("الموقع من التقاطع","Position from the crossing"),gsx:a("بسرعة أرضية مثال","At an example groundspeed"),
 lake:a("بحيرة","Lake"),town:a("مدينة","Town"),road:a("طريق سريع","Highway"),headLine:a("اتجه إليه عمودياً","Head for it at right angles"),fiveC:a("القواعد الخمس","The five Cs")};

LAB.nav=function(P){
  P=P||{}; var md2=P.mode||"plan", MAG="#C026D3", VG="#16A34A";
  var ctl=[], tog=[], pre=[], act=null, eq=[], CS=[NV.c1,NV.c2,NV.c3,NV.c4,NV.c5], CM=[NV.m1,NV.m2,NV.m3,NV.m4,NV.m5];
  /* plan map (nm, x east, y north) */
  var WP=[{n:"A",x:-28,y:-14},{n:"B",x:-8,y:10},{n:"C",x:14,y:4},{n:"D",x:30,y:20}];
  var GW=[{n:"A",x:-30,y:-12},{n:"B",x:2,y:10},{n:"C",x:30,y:-6}];
  if(md2==="plan"){ ctl.push({k:"pos",ar:NV.pos,min:0,max:100,step:5,v:20,f:function(v){ return nf(v)+"%"; }},{k:"tgt",ar:NV.tgt,min:1,max:3,step:1,v:3,f:function(v){ return WP[v|0].n; }});
    tog.push({k:"dto",ar:NV.dto,v:false}); act={ar:NV.adv,fn:function(st){ st.pos=Math.min(100,st.pos+10); }};
    pre.push({ar:NV.fpl,set:{dto:false}},{ar:NV.dto,set:{dto:true}}); eq=["θ = atan2(Δx, Δy) · "+G.ex,"d = √(Δx² + Δy²)"]; }
  else if(md2==="vor"){ ctl.push({k:"obs",ar:NV.obs,min:0,max:355,step:5,v:90,f:function(v){ return h3(v); }},{k:"brg",ar:NV.radial,min:0,max:355,step:5,v:80,f:function(v){ return h3(v); }},
      {k:"hdg",ar:NV.hdg,min:0,max:355,step:5,v:90,f:function(v){ return h3(v); }});
    act={ar:NV.adv,fn:function(st){ var r=st.d||1, x=r*Math.sin(st.brg*DEG)+0.12*Math.sin(st.hdg*DEG), y=r*Math.cos(st.brg*DEG)+0.12*Math.cos(st.hdg*DEG); st.d=cl(Math.hypot(x,y),0.15,1); st.brg=Math.round(md(Math.atan2(x,y)/DEG,360)/5)*5%360; }};
    pre.push({ar:NV.onR,set:{brg:90,obs:90,hdg:90}},{ar:NV.toS,set:{brg:260,obs:90,hdg:90}},{ar:NV.revP,set:{brg:80,obs:90,hdg:270}});
    eq=["FROM: e = OBS − R","TO: e = R − (OBS + 180°)"]; }
  else if(md2==="gps"){ ctl.push({k:"xtk",ar:NV.xtk,min:-100,max:100,step:5,v:30,f:function(v){ return (v>0?"R ":v<0?"L ":"")+nf(Math.abs(v))+"%"; }});
    tog.push({k:"term",ar:NV.term,v:false},{k:"wind",ar:NV.wind,v:false}); act={ar:NV.nextW,fn:function(st){ st.leg=(st.leg+1)%2; }};
    pre.push({ar:NV.onTrack,set:{xtk:0,wind:false}},{ar:NV.trm,set:{term:true,xtk:30}}); eq=["DTK = TRK · "+NV.onTrack,"XTK ÷ full scale · "+G.rel]; }
  else { ctl.push({k:"c",ar:NV.fiveC,min:0,max:4,step:1,v:0,f:function(v){ return (v+1)+". "+CS[v|0]; }},{k:"tm",ar:NV.tmin,min:5,max:60,step:5,v:20,f:function(v){ return nf(v)+" min"; }});
    tog.push({k:"fx",ar:NV.fix,v:false}); act={ar:G.next,fn:function(st){ st.c=(st.c+1)%5; }}; eq=["r ≈ 0.1 · GS · t · "+G.ex,"R1 ∩ R2 = fix"]; }

  /* ---------------- shared map pieces ---------------- */
  function mapFrame(g,b,C,sc,o){ o=o||{}; g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.clip(); g.fillStyle=K.mix(C.panel,C.hyd,0.05); g.fillRect(b.x,b.y,b.w,b.h);
    g.strokeStyle=K.alpha(C.ink,0.06); g.lineWidth=1; var gs=10*sc, cx=b.x+b.w/2, cy=b.y+b.h/2;
    for(var x=cx%gs;x<b.x+b.w;x+=gs){ if(x<b.x) continue; g.beginPath(); g.moveTo(x,b.y); g.lineTo(x,b.y+b.h); g.stroke(); }
    for(var y=cy%gs;y<b.y+b.h;y+=gs){ if(y<b.y) continue; g.beginPath(); g.moveTo(b.x,y); g.lineTo(b.x+b.w,y); g.stroke(); }
    if(o.lake){ var lp=o.lake; g.fillStyle=K.alpha(C.ctrl,0.22); g.beginPath(); g.ellipse(lp[0],lp[1],sc*5,sc*3,0.4,0,PI2); g.fill(); }
    if(o.river){ ln(g,o.river,K.alpha(C.ctrl,0.55),Math.max(2,sc*0.6)); }
    if(o.road){ ln(g,o.road,K.alpha(C.fuel,0.5),Math.max(1.5,sc*0.35),[6,3]); }
    g.restore(); g.save(); g.strokeStyle=C.line; g.lineWidth=1; K.rr(g,b.x,b.y,b.w,b.h,8); g.stroke(); g.restore();
    /* north arrow */ var nx=b.x+12, ny=b.y+14; K.arrow(g,nx,ny+12,nx,ny-2,C.muted,1.4,5); K.tx(g,"N",nx+8,ny+5,{c:C.muted,s:M0(b),m:true,a:"left"}); }
  function M0(b){ return 9; }
  function wpt(g,x,y,n,C,M,col,big){ g.save(); g.translate(x,y); g.rotate(PI/4); g.fillStyle=K.mix(C.panel,col,0.25); g.strokeStyle=col; g.lineWidth=1.6; var r=big?5.5:4.5; g.fillRect(-r,-r,r*2,r*2); g.strokeRect(-r,-r,r*2,r*2); g.restore();
    K.tx(g,n,x+8,y-8,{c:col,s:M.sm,m:true,w:600,a:"left"}); }
  function bearing(dx,dy){ return md(Math.atan2(dx,dy)/DEG,360); }
  function cdi(g,x,y,r,C,M,o){ g.save(); g.fillStyle=K.mix(C.panel,C.bg,0.6); g.beginPath(); g.arc(x,y,r,0,PI2); g.fill(); g.strokeStyle=K.mix(C.panel,C.ink,0.4); g.lineWidth=2; g.stroke(); g.restore();
    for(var k=-4;k<=4;k++){ if(!k) continue; ring(g,x+k*r*0.17,y,Math.max(1.6,r*0.035),K.alpha(C.ink,0.7),1.2); }
    ln(g,[[x,y-r*0.86],[x,y-r*0.7]],C.ink,2); K.plate(g,o.course,x,y-r*0.6,C,{s:M.sm,m:true,c:o.col,line:o.col});
    var nx=x+cl(o.dev,-1,1)*r*0.68; ln(g,[[nx,y-r*0.42],[nx,y+r*0.62]],o.col,Math.max(2.5,r*0.05));
    if(o.flag){ K.plate(g,o.flag,x+r*0.42,y+r*0.32,C,{s:M.sm,m:true,c:o.flag==="OFF"?C.power:C.ink,line:o.flag==="OFF"?C.power:C.line,box:[x-r,x+r]}); }
    if(o.title) K.tx(g,o.title,x,y+r+M.sm+4,{c:C.muted,s:M.sm,mw:r*2.4}); }

  /* ---------------- plan + Direct-To ---------------- */
  function planGeom(st){ var segs=[], tot=0; for(var i=0;i<3;i++){ var dx=WP[i+1].x-WP[i].x, dy=WP[i+1].y-WP[i].y, L=Math.hypot(dx,dy); segs.push(L); tot+=L; }
    var d=st.pos/100*tot, i2=0; while(i2<2&&d>segs[i2]){ d-=segs[i2]; i2++; } var f=Math.min(1,d/segs[i2]);
    return {leg:i2,x:lerp(WP[i2].x,WP[i2+1].x,f),y:lerp(WP[i2].y,WP[i2+1].y,f)}; }
  function planRo(st){ var p=planGeom(st), tg=st.dto?Math.max(st.tgt|0,p.leg+1):p.leg+1, w=WP[tg], dx=w.x-p.x, dy=w.y-p.y;
    return {p:p,tg:tg,b:bearing(dx,dy),d:Math.hypot(dx,dy)}; }
  function drawPlan(g,W,H,st,C,M){ var r=planRo(st), y0=head(g,W,C,M,NV.capP,st.dto?NV.dto+" · "+WP[r.tg].n:NV.fpl,{tag:G.ex,line:MAG});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?20:4)}, sc=Math.min(b.w/72,b.h/42), cx=b.x+b.w/2, cy=b.y+b.h/2+sc*2;
    function X(x){ return cx+x*sc; } function Y(y){ return cy-y*sc; }
    mapFrame(g,b,C,sc,{lake:[X(10),Y(-10)],river:[[X(-36),Y(18)],[X(-20),Y(14)],[X(-4),Y(-4)],[X(8),Y(-18)],[X(20),Y(-26)]],road:[[X(-36),Y(-4)],[X(36),Y(8)]]});
    var p=r.p, dto=!!st.dto;
    for(var i=0;i<3;i++){ var a0=[X(WP[i].x),Y(WP[i].y)], a1=[X(WP[i+1].x),Y(WP[i+1].y)], skip=dto&&i>=p.leg&&i<r.tg, past=i<p.leg, act2=!dto&&i===p.leg;
      ln(g,[a0,a1],skip||past?K.alpha(C.ink,0.3):MAG,act2?3:2,skip||past?[4,4]:null);
      if(act2) K.flow(g,[[X(p.x),Y(p.y)],a1],st.t,K.alpha("#FFFFFF",0.8),1.5,{dash:4,gap:8,v:16}); }
    if(dto){ var t1=[X(WP[r.tg].x),Y(WP[r.tg].y)]; ln(g,[[X(p.x),Y(p.y)],t1],MAG,3.2); K.flow(g,[[X(p.x),Y(p.y)],t1],st.t,K.alpha("#FFFFFF",0.85),1.5,{dash:4,gap:8,v:16});
      if(!M.ph) K.plate(g,NV.newLine,(X(p.x)+t1[0])/2,(Y(p.y)+t1[1])/2-M.fs,C,{s:M.sm,c:MAG,line:MAG,box:[b.x,b.x+b.w]}); }
    WP.forEach(function(w,k){ wpt(g,X(w.x),Y(w.y),w.n,C,M,k===r.tg?MAG:K.mix(C.ink,C.panel,0.2),k===r.tg); });
    K.top(g,X(p.x),Y(p.y),Math.max(18,sc*4.2),r.b,C,{fill:C.accent}); K.ping(g,X(p.x),Y(p.y),8,st.t,C.accent);
    if(!M.ph){ K.tx(g,NV.lake,X(10),Y(-10)+sc*4.5,{c:C.ctrl,s:M.sm}); K.tx(g,NV.river,X(-30),Y(15)-M.sm,{c:C.ctrl,s:M.sm}); }
    chipRow(g,[{t:WP[r.tg].n,on:true},{t:h3(Math.round(r.b)),on:true},{t:nf(r.d)+" nm"},{t:G.ex}],W/2,H-M.pad-8,C,M,{box:[M.pad,W-M.pad]});
  }

  /* ---------------- VOR ---------------- */
  function vorS(st){ var e0=adiff(st.brg,st.obs), from=Math.abs(e0)<90, ab=Math.abs(Math.abs(e0)-90)<3, e=from?adiff(st.obs,st.brg):adiff(st.brg,st.obs+180), dev=cl(e/10,-1,1);
    var rev=Math.abs(adiff(st.hdg,st.obs))>90; return {from:from,ab:ab,e:e,dev:dev,rev:rev}; }
  function drawVOR(g,W,H,st,C,M){ var v=vorS(st), y0=head(g,W,C,M,NV.capV,v.ab?NV.abeam:(v.from?NV.fromS:NV.toS)+" · "+(Math.abs(v.dev)<0.05?NV.centred:v.dev>0?NV.nRight:NV.nLeft),{line:VG});
    var cw=M.ph?(W-2*M.pad)*0.4:W*0.3, b={x:M.pad,y:y0,w:W-2*M.pad-cw-M.pad,h:H-y0-M.pad}, R=Math.min(b.w,b.h)*0.42, sx=b.x+b.w/2, sy=b.y+b.h/2;
    /* TO / FROM half planes */
    var oa=(st.obs-90)*DEG; g.save(); g.beginPath(); g.rect(b.x,b.y,b.w,b.h); g.clip(); g.translate(sx,sy); g.rotate(st.obs*DEG); g.fillStyle=K.alpha(VG,0.08); g.fillRect(-R*2,-R*2,R*4,R*2); g.restore();
    /* rose */ ring(g,sx,sy,R,K.alpha(C.ink,0.35),1.2); for(var k=0;k<36;k++){ var aa=(k*10-90)*DEG, l=k%9===0?R*0.12:k%3===0?R*0.07:R*0.04; ln(g,[[sx+Math.cos(aa)*R,sy+Math.sin(aa)*R],[sx+Math.cos(aa)*(R-l),sy+Math.sin(aa)*(R-l)]],K.alpha(C.ink,0.5),1); }
    [["N",0],["E",90],["S",180],["W",270]].forEach(function(q){ var aa=(q[1]-90)*DEG; K.tx(g,q[0],sx+Math.cos(aa)*(R-R*0.2),sy+Math.sin(aa)*(R-R*0.2),{c:C.muted,s:M.sm,m:true}); });
    /* beam sweep */ var sw=(st.t*1.2)%PI2; g.save(); g.globalAlpha=0.25; g.strokeStyle=VG; g.lineWidth=2; g.beginPath(); g.moveTo(sx,sy); g.lineTo(sx+Math.sin(sw)*R,sy-Math.cos(sw)*R); g.stroke(); g.restore();
    /* course line through the station */ var ca=st.obs*DEG; ln(g,[[sx-Math.sin(ca)*R*1.05,sy+Math.cos(ca)*R*1.05],[sx+Math.sin(ca)*R*1.05,sy-Math.cos(ca)*R*1.05]],VG,1.6,[6,4]);
    K.arrow(g,sx+Math.sin(ca)*R*0.55,sy-Math.cos(ca)*R*0.55,sx+Math.sin(ca)*R*0.8,sy-Math.cos(ca)*R*0.8,VG,2,8);
    /* station */ g.save(); g.strokeStyle=C.ctrl; g.lineWidth=1.6; g.beginPath(); for(var h=0;h<6;h++){ var ha=h*PI/3; g.lineTo(sx+Math.cos(ha)*7,sy+Math.sin(ha)*7); } g.closePath(); g.stroke(); g.restore(); dot(g,sx,sy,2,C.ctrl);
    /* aircraft on its radial */ var d=st.d||0.7, ra=st.brg*DEG, ax=sx+Math.sin(ra)*R*d, ay=sy-Math.cos(ra)*R*d; ln(g,[[sx,sy],[ax,ay]],K.alpha(C.accent,0.6),1.2,[2,3]);
    K.top(g,ax,ay,Math.max(18,R*0.2),st.hdg,C,{fill:K.mix(C.panel,C.accent,0.6)}); K.plate(g,"R-"+h3(st.brg).replace("°",""),ax+Math.cos(ra)*R*0.26,ay+Math.sin(ra)*R*0.26,C,{s:M.sm,m:true,c:C.accent,line:C.accent,box:[b.x,b.x+b.w]});
    if(!M.ph){ var fx=sx+Math.sin(ca)*R*0.5+Math.cos(ca)*R*0.5, fy=sy-Math.cos(ca)*R*0.5+Math.sin(ca)*R*0.5; K.tx(g,"FROM",cl(fx,b.x+20,b.x+b.w-20),cl(fy,b.y+10,b.y+b.h-10),{c:VG,s:M.sm,m:true,w:600});
      var tx2=sx-Math.sin(ca)*R*0.5-Math.cos(ca)*R*0.5, ty2=sy+Math.cos(ca)*R*0.5-Math.sin(ca)*R*0.5; K.tx(g,"TO",cl(tx2,b.x+20,b.x+b.w-20),cl(ty2,b.y+10,b.y+b.h-10),{c:C.muted,s:M.sm,m:true,w:600}); }
    /* CDI */ var cr=Math.min(cw*0.42,(H-y0)*0.32), cxx=W-M.pad-cw/2, cyy=y0+cr+M.sm+6;
    cdi(g,cxx,cyy,cr,C,M,{course:h3(st.obs),dev:v.dev,flag:v.ab?"OFF":v.from?"FROM":"TO",col:VG,title:M.ph?null:NV.needle});
    if(!M.ph){ var ty=cyy+cr+M.sm*2+14; K.tx(g,NV.noHdg,cxx,ty,{c:C.muted,s:M.sm,mw:cw}); if(v.rev) K.plate(g,NV.revP,cxx,ty+M.sm+12,C,{s:M.sm,c:C.power,line:C.power,box:[W-M.pad-cw,W-M.pad]}); }
    else if(v.rev) K.plate(g,NV.revP,cxx,H-M.pad-M.sm,C,{s:M.sm,c:C.power,line:C.power,box:[W-M.pad-cw,W-M.pad]});
  }

  /* ---------------- GPS ---------------- */
  function gpsS(st){ var l=st.leg|0, A=GW[l], B=GW[l+1], dtk=bearing(B.x-A.x,B.y-A.y), trk=st.wind?md(dtk+8,360):dtk, sens=st.term?2.5:1, dev=cl(st.xtk/100*sens,-1,1);
    return {l:l,A:A,B:B,dtk:dtk,trk:trk,dev:dev}; }
  function drawGPS(g,W,H,st,C,M){ var s=gpsS(st), y0=head(g,W,C,M,NV.capG,st.wind?NV.drift:Math.abs(s.dev)<0.05?NV.onTrack:NV.match,{line:MAG,tag:st.term?NV.trm:NV.enr,tagc:MAG});
    var cw=M.ph?(W-2*M.pad)*0.38:W*0.3, b={x:M.pad,y:y0,w:W-2*M.pad-cw-M.pad,h:H-y0-M.pad}, sc=Math.min(b.w/68,b.h/30), cx=b.x+b.w/2, cy=b.y+b.h/2;
    function X(x){ return cx+x*sc; } function Y(y){ return cy-y*sc; }
    mapFrame(g,b,C,sc,{lake:[X(16),Y(-10)]});
    for(var i=0;i<2;i++){ var on=i===s.l; ln(g,[[X(GW[i].x),Y(GW[i].y)],[X(GW[i+1].x),Y(GW[i+1].y)]],on?MAG:K.alpha(C.ink,0.35),on?3:1.6,on?null:[5,4]); }
    GW.forEach(function(w,k){ wpt(g,X(w.x),Y(w.y),w.n,C,M,k===s.l+1?MAG:K.mix(C.ink,C.panel,0.2),k===s.l+1); });
    /* aircraft runs along the leg with the cross-track offset (and drifting with an uncorrected wind) */
    var u=(st.t*0.08)%1, A=s.A, B=s.B, L=Math.hypot(B.x-A.x,B.y-A.y), ux=(B.x-A.x)/L, uy=(B.y-A.y)/L, nx=uy, ny=-ux, off=st.xtk/100*4+(st.wind?u*L*Math.tan(8*DEG):0);
    var px=lerp(A.x,B.x,u)+nx*off, py=lerp(A.y,B.y,u)+ny*off;
    if(st.wind){ ln(g,[[X(A.x+nx*st.xtk/100*4),Y(A.y+ny*st.xtk/100*4)],[X(B.x+nx*(st.xtk/100*4+L*Math.tan(8*DEG))),Y(B.y+ny*(st.xtk/100*4+L*Math.tan(8*DEG)))]],K.alpha(C.hyd,0.9),1.6,[4,3]);
      if(!M.ph) K.tx(g,"TRK",X(B.x+nx*(L*Math.tan(8*DEG)+st.xtk/100*4))-14,Y(B.y+ny*(L*Math.tan(8*DEG)+st.xtk/100*4))+12,{c:C.hyd,s:M.sm,m:true}); }
    K.top(g,X(px),Y(py),Math.max(16,sc*4),s.dtk,C,{fill:C.accent}); if(Math.abs(off)>0.3){ ln(g,[[X(px),Y(py)],[X(px-nx*off),Y(py-ny*off)]],C.power,1.4,[2,2]); }
    if(u>0.86) K.ping(g,X(B.x),Y(B.y),10,st.t,MAG); if(u>0.86&&!M.ph) K.plate(g,NV.seq,X(B.x),Y(B.y)-M.fs*1.6,C,{s:M.sm,c:MAG,line:MAG,box:[b.x,b.x+b.w]});
    var cr=Math.min(cw*0.42,(H-y0)*0.3), cxx=W-M.pad-cw/2, cyy=y0+cr+M.sm+4; cdi(g,cxx,cyy,cr,C,M,{course:"DTK "+h3(Math.round(s.dtk)),dev:-s.dev,flag:"TO",col:MAG,title:M.ph?null:NV.needle});
    if(!M.ph){ var yy=cyy+cr+M.sm*2+16; K.tx(g,"DTK "+h3(Math.round(s.dtk))+"   TRK "+h3(Math.round(s.trk)),cxx,yy,{c:st.wind?C.power:C.ink,s:M.sm,m:true}); K.tx(g,NV.sens+" · "+(st.term?NV.trm:NV.enr),cxx,yy+M.sm+10,{c:MAG,s:M.sm,mw:cw}); }
  }

  /* ---------------- lost ---------------- */
  var TRUE={x:6,y:-3}, V1={x:-26,y:12}, V2={x:24,y:14}, LK={x:-22,y:-10}, ES={x:4,y:-1};
  function lostR(st){ return 0.1*100*st.tm/60; }
  function drawLost(g,W,H,st,C,M){ var c=st.c|0, y0=head(g,W,C,M,NV.capL,(c+1)+". "+CS[c]+" · "+CM[c],{line:C.accent,tag:G.ex});
    var lw=M.ph?0:W*0.3, b={x:M.pad,y:y0,w:W-2*M.pad-lw-(lw?M.pad:0),h:H-y0-M.pad-(M.ph?16:4)}, sc=Math.min(b.w/64,b.h/40), cx=b.x+b.w/2, cy=b.y+b.h/2;
    function X(x){ return cx+x*sc; } function Y(y){ return cy-y*sc; }
    var riv=[[X(-34),Y(-17)],[X(-10),Y(-15)],[X(10),Y(-18)],[X(34),Y(-14)]];
    mapFrame(g,b,C,sc,{lake:[X(-12),Y(4)],river:riv,road:[[X(-34),Y(20)],[X(-6),Y(8)],[X(34),Y(2)]]});
    if(!M.ph){ K.tx(g,NV.river,X(26),Y(-14)-M.sm,{c:C.ctrl,s:M.sm}); K.tx(g,NV.line,X(-26),Y(-17)+M.sm+4,{c:C.ctrl,s:M.sm}); }
    /* circle of uncertainty */ var r=lostR(st); g.save(); g.fillStyle=K.alpha(C.accent,0.1); g.beginPath(); g.arc(X(ES.x),Y(ES.y),r*sc,0,PI2); g.fill(); g.restore(); ring(g,X(ES.x),Y(ES.y),r*sc,C.accent,1.6,[5,4]);
    ln(g,[[X(LK.x),Y(LK.y)],[X(ES.x),Y(ES.y)]],K.alpha(C.ink,0.5),1.4,[3,3]); dot(g,X(LK.x),Y(LK.y),3.5,C.ink); if(!M.ph) K.tx(g,NV.last,X(LK.x),Y(LK.y)+M.sm+4,{c:C.muted,s:M.sm});
    K.tx(g,NV.circle,X(ES.x),Y(ES.y)-r*sc-M.sm*0.6,{c:C.accent,s:M.sm});
    /* head for the line feature */ K.arrow(g,X(TRUE.x),Y(TRUE.y)-2,X(TRUE.x),Y(-15.5),K.alpha(C.ctrl,0.7),1.6,7); if(!M.ph) K.tx(g,NV.headLine,X(TRUE.x)+6,Y(-9),{c:C.ctrl,s:M.sm,a:"left"});
    /* VOR stations and the fix */ [V1,V2].forEach(function(v,k){ g.save(); g.strokeStyle=C.ctrl; g.lineWidth=1.5; g.beginPath(); for(var h=0;h<6;h++){ var ha=h*PI/3; g.lineTo(X(v.x)+Math.cos(ha)*6,Y(v.y)+Math.sin(ha)*6); } g.closePath(); g.stroke(); g.restore(); K.tx(g,"VOR "+(k+1),X(v.x),Y(v.y)-M.sm-4,{c:C.ctrl,s:M.sm,m:true}); });
    if(st.fx){ [V1,V2].forEach(function(v){ var dx=TRUE.x-v.x, dy=TRUE.y-v.y, L=Math.hypot(dx,dy); ln(g,[[X(v.x),Y(v.y)],[X(v.x+dx/L*(L+8)),Y(v.y+dy/L*(L+8))]],VG,1.8);
        K.plate(g,"R-"+h3(Math.round(bearing(dx,dy)/5)*5).replace("°",""),X(v.x+dx*0.45),Y(v.y+dy*0.45)-M.sm,C,{s:M.sm,m:true,c:VG,line:VG,box:[b.x,b.x+b.w]}); });
      K.ping(g,X(TRUE.x),Y(TRUE.y),9,st.t,VG); }
    /* the aircraft and the current C */ var ay=Y(TRUE.y)-(c===0?6+3*Math.sin(st.t*2):0), al=Math.max(16,sc*4); K.top(g,X(TRUE.x),ay,al,350,C,{fill:C.accent});
    if(c===0){ ring(g,X(TRUE.x),ay,al*(1.6+0.3*Math.sin(st.t*2)),K.alpha(C.hyd,0.7),1.2,[3,3]); }
    if(c===1||c===3){ for(var q=0;q<3;q++){ var f=(st.t*0.8+q/3)%1; g.save(); g.globalAlpha=1-f; g.strokeStyle=C.hyd; g.lineWidth=1.5; g.beginPath(); g.arc(X(TRUE.x),ay,al*(0.6+f*1.6),-PI*0.75,-PI*0.25); g.stroke(); g.restore(); } }
    if(c===2) K.plate(g,NV.m3,X(TRUE.x),ay+al*0.9+M.fs*0.6,C,{s:M.sm,c:C.ink,line:C.accent,box:[b.x,b.x+b.w]});
    if(c===4) meter(g,b.x+10,b.y+b.h-M.sm-6,b.w*0.25,0.55+0.1*Math.sin(st.t),C,M,C.fuel,G.on,{mw:60});
    if(lw) steps(g,W-M.pad-lw,y0+4,lw,CS,c,C,M,{}); else K.dots(g,5,c,W/2,H-M.pad-5,C,{});
  }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.d=0.7; st.leg=0; },
    calc:function(st){ if(md2==="lost") st.c=cl(Math.round(st.c),0,4); },
    step:function(st,dt){ },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(md2==="plan") drawPlan(g,W,H,st,C,M); else if(md2==="vor") drawVOR(g,W,H,st,C,M); else if(md2==="gps") drawGPS(g,W,H,st,C,M); else drawLost(g,W,H,st,C,M); },
    ro:function(st){
      if(md2==="plan"){ var r=planRo(st); return [[NV.active,(st.dto?NV.dto:WP[r.p.leg].n+" → ")+(st.dto?" · ":"")+WP[r.tg].n],[NV.brg,"<bdi>"+h3(Math.round(r.b))+"</bdi> · "+G.ex],[NV.dist,"<bdi>"+nf(r.d)+" nm</bdi> · "+G.ex],[NV.mode,st.dto?NV.dto:NV.fpl]]; }
      if(md2==="vor"){ var v=vorS(st); return [[NV.radial,"<bdi>"+h3(st.brg)+"</bdi>"],[NV.flag,v.ab?"OFF":v.from?"FROM":"TO"],[NV.offAng,"<bdi>"+nf(Math.abs(v.e))+"°</bdi>"],
          [NV.needle,Math.abs(v.dev)>=1?NV.full:Math.abs(v.dev)<0.05?NV.centred:v.dev>0?NV.nRight:NV.nLeft],[NV.sense,v.rev?NV.reverse:NV.normal]]; }
      if(md2==="gps"){ var s=gpsS(st); return [[NV.active,s.A.n+" → "+s.B.n],[NV.dtk,"<bdi>"+h3(Math.round(s.dtk))+"</bdi>"],[NV.trk,"<bdi>"+h3(Math.round(s.trk))+"</bdi>"],[NV.xtk,nf(Math.abs(st.xtk))+"%"],
          [NV.needle,Math.abs(s.dev)>=1?NV.full:Math.abs(s.dev)<0.05?NV.centred:s.dev<0?NV.nRight:NV.nLeft],[NV.sens,st.term?NV.trm:NV.enr]]; }
      var c=st.c|0, ro2=[[G.step,(c+1)+" / 5"],[NV.fiveC,CS[c]],[G.mean,CM[c]],[NV.radius,"<bdi>"+nf(lostR(st))+" nm</bdi> · "+G.ex]];
      if(st.fx) ro2.push([NV.fixed,"<bdi>R-"+h3(Math.round(bearing(TRUE.x-V1.x,TRUE.y-V1.y)/5)*5).replace("°","")+" · R-"+h3(Math.round(bearing(TRUE.x-V2.x,TRUE.y-V2.y)/5)*5).replace("°","")+"</bdi>"]); return ro2;
    }
  };
};

/* =====================================================================================================================
   wind_triangle — P = {mode: triangle|pilotage|plan|divert|fuel}
   WCA = asin(Vw·sin(θw − crs) ÷ TAS); GS = TAS·cos WCA − Vw·cos(θw − crs); ETE = d ÷ GS; fuel = ff × t.
   Speeds, winds, distances and fuel flows are student sliders («مثال»). Only fuel.usable / total / unusable come from facts.
   ===================================================================================================================== */
var WT={capT:a("مثلث الرياح","The wind triangle"),capP:a("الملاحة بالمعالم والحساب الميت","Pilotage and dead reckoning"),capN:a("سجل الملاحة","The navigation log"),capD:a("التحويل إلى مطار بديل","Diversion"),capF:a("تخطيط الوقود","Fuel planning"),
 wd:a("اتجاه الريح","Wind direction"),ws:a("سرعة الريح · مثال","Wind speed · example"),tas:a("السرعة الحقيقية · مثال","True airspeed · example"),crs:a("المسار","Course"),
 wca:a("زاوية تصحيح الريح","Wind correction angle"),th:a("الاتجاه الحقيقي","True heading"),gs:a("السرعة الأرضية","Groundspeed"),nose:a("وجّه المقدمة نحو الريح","Point the nose into the wind"),
 check:a("التحقق","Check"),inRange:a("ضمن المدى","Within range"),hw:a("مكوّن أمامي","Headwind component"),tw:a("مكوّن خلفي","Tailwind component"),fromR:a("الريح من اليمين","Wind from the right"),fromL:a("الريح من اليسار","Wind from the left"),
 track:a("المسار الأرضي","Ground track"),wv:a("الريح","Wind"),hdgV:a("الاتجاه والسرعة الحقيقية","Heading and true airspeed"),
 gsx:a("السرعة الأرضية · مثال","Groundspeed · example"),vr:a("الاختلاف المغناطيسي","Magnetic variation"),wcaS:a("زاوية التصحيح","Correction angle"),tc:a("المسار الحقيقي","True course"),
 mh:a("الاتجاه المغناطيسي","Magnetic heading"),ch:a("اتجاه البوصلة","Compass heading"),cp:a("نقطة مراجعة","Checkpoint"),ete:a("الزمن المقدّر","Time en route"),dist:a("المسافة","Distance"),
 eSub:a("الشرقي يُطرح والغربي يُضاف","East is subtracted, west is added"),dev0:a("انحراف البوصلة من بطاقتها","Compass deviation from its card"),late:a("متأخر: السرعة الأرضية أقل","Late: groundspeed is lower"),
 elapsed:a("الزمن المنقضي","Elapsed time"),
 ff:a("تدفق الوقود · مثال","Fuel flow · example"),leg:a("المقطع","Leg"),fuel:a("الوقود","Fuel"),total:a("المجموع","Total"),wW:a("ريح من الغرب","Wind from the west"),wN:a("ريح من الشمال","Wind from the north"),wSE:a("ريح من الجنوب الشرقي","Wind from the south-east"),
 usable:a("الوقود القابل للاستعمال","Usable fuel"),req:a("الوقود اللازم","Fuel required"),fill:a("يملأ السجل","Filling the log"),
 alt:a("البديل","Alternate"),dv:a("حوّل","Divert"),back:a("عُد إلى الخطة","Back to the plan"),dest:a("الوجهة","Destination"),wx:a("طقس سيئ على المسار","Bad weather on the route"),
 hdgA:a("الاتجاه التقريبي","Rough heading"),thumb:a("قِس بالقلم أو الإبهام","Measure with a pencil or thumb"),turnNow:a("استدر فوراً ثم صحّح","Turn now, then refine"),diverted:a("محوَّل","Diverted"),
 onPlan:a("على الخطة","On the plan"),
 time:a("زمن الرحلة","Flight time"),res:a("الاحتياطي · مثال","Reserve · example"),end:a("التحمّل","Endurance"),margin:a("المتبقي بعد الاحتياطي","Left after the reserve"),
 unus:a("غير قابل للاستعمال","Unusable"),enough:a("يكفي","Enough"),short:a("لا يكفي: خطط للتزود","Not enough: plan a fuel stop"),flight:a("الرحلة","Flight"),reserve:a("الاحتياطي","Reserve"),
 rangeW:a("الريح تؤثر في المدى دون التحمّل","Wind changes range, not endurance"),tank:a("الخزانان","The tanks"),noTable:a("الأرقام من جداول دليل طائرتك","Numbers from your handbook tables")};

LAB.wind_triangle=function(P){
  P=P||{}; var md2=P.mode||"triangle", USE=fv("fuel.usable"), TOT=fv("fuel.total"), UNU=fv("fuel.unusable");
  var ctl=[], tog=[], pre=[], act=null, eq=[];
  var LEGS=[{a:"A",b:"B",tc:40,d:42},{a:"B",b:"C",tc:115,d:36},{a:"C",b:"D",tc:70,d:48}];
  var CPS=[{n:"CP1",d:12},{n:"CP2",d:9},{n:"CP3",d:15},{n:"CP4",d:11}];
  function kt(v){ return nf(v)+" kt"; }
  if(md2==="triangle"){ ctl.push({k:"wd",ar:WT.wd,min:0,max:355,step:5,v:300,f:function(v){ return h3(v); }},{k:"ws",ar:WT.ws,min:0,max:40,step:1,v:20,f:kt},{k:"tas",ar:WT.tas,min:60,max:140,step:5,v:110,f:kt});
    pre.push({ar:WT.crs+" · 030°",set:{crs:30}},{ar:WT.crs+" · 120°",set:{crs:120}},{ar:WT.crs+" · 270°",set:{crs:270}});
    eq=["WCA = asin(Vw·sin(θw − TC) ÷ TAS)","GS = TAS·cos(WCA) − Vw·cos(θw − TC)","TAS − Vw ≤ GS ≤ TAS + Vw"]; }
  else if(md2==="pilotage"){ ctl.push({k:"gs",ar:WT.gsx,min:60,max:140,step:5,v:100,f:kt},{k:"wca",ar:WT.wcaS,min:-15,max:15,step:1,v:6,f:function(v){ return (v>0?"+":v<0?"−":"")+nf(Math.abs(v))+"°"; }},
      {k:"vr",ar:WT.vr,min:-15,max:15,step:1,v:4,f:function(v){ return v===0?"0°":nf(Math.abs(v))+"° "+(v>0?"E":"W"); }}); eq=["d = GS · t","TH = TC ± WCA","MH = TH − E (+ W)"]; }
  else if(md2==="plan"){ ctl.push({k:"ws",ar:WT.ws,min:0,max:40,step:1,v:15,f:kt},{k:"tas",ar:WT.tas,min:80,max:130,step:5,v:110,f:kt},{k:"ff",ar:WT.ff,min:5,max:14,step:0.5,v:9,f:function(v){ return nf(v,1)+" gal/hr"; }});
    pre.push({ar:WT.wW,set:{wd:270}},{ar:WT.wN,set:{wd:360}},{ar:WT.wSE,set:{wd:135}}); eq=["ETE = d ÷ GS",a("الوقود = ff × ETE","Fuel = ff × ETE"),WT.noTable]; }
  else if(md2==="divert"){ ctl.push({k:"alt",ar:WT.alt,min:1,max:2,step:1,v:1,f:function(v){ return "ALT"+(v|0); }},{k:"gs",ar:WT.gsx,min:60,max:140,step:5,v:100,f:kt},{k:"ff",ar:WT.ff,min:5,max:14,step:0.5,v:9,f:function(v){ return nf(v,1)+" gal/hr"; }});
    act={ar:WT.dv,fn:function(st){ st.dv=!st.dv; }}; eq=["t = d ÷ GS",a("الوقود = ff × t","Fuel = ff × t"),WT.turnNow]; }
  else { ctl.push({k:"ff",ar:WT.ff,min:5,max:14,step:0.5,v:9,f:function(v){ return nf(v,1)+" gal/hr"; }},{k:"tm",ar:WT.time,min:0.5,max:6,step:0.25,v:3,f:function(v){ return nf(v,2)+" hr"; }},
      {k:"res",ar:WT.res,min:0,max:60,step:5,v:30,f:function(v){ return nf(v)+" min"; }}); eq=[a("الوقود = ff × (t + الاحتياطي)","Fuel = ff × (t + reserve)"),a("التحمّل = القابل للاستعمال ÷ ff","Endurance = usable ÷ ff"),WT.rangeW]; }

  function tri(crs,wd,ws,tas){ var rel=(wd-crs)*DEG, x=ws*Math.sin(rel)/tas; if(Math.abs(x)>1) return null; var wca=Math.asin(x)/DEG, gs=tas*Math.cos(wca*DEG)-ws*Math.cos(rel); return {wca:wca,gs:gs,th:md(crs+wca,360)}; }
  function sgn2(v){ return (v>0.05?"+":v<-0.05?"−":"")+nf(Math.abs(v))+"°"; }

  /* ---------------- triangle ---------------- */
  function drawTri(g,W,H,st,C,M){ var r=tri(st.crs,st.wd,st.ws,st.tas), y0=head(g,W,C,M,WT.capT,r?(adiff(st.wd,st.crs)>0?WT.fromR:adiff(st.wd,st.crs)<0?WT.fromL:WT.hw)+" · "+WT.nose:WT.check,{tag:G.ex});
    if(!r) return; var rw=M.ph?0:W*0.3, b={x:M.pad,y:y0,w:W-2*M.pad-rw-(rw?M.pad:0),h:H-y0-M.pad-(M.ph?20:4)};
    /* fit the triangle: points O, H (air vector tip), G (ground vector tip) in kt units, y up */
    var th=r.th*DEG, cr=st.crs*DEG, wt=(st.wd+180)*DEG, Hx=Math.sin(th)*st.tas, Hy=Math.cos(th)*st.tas, Gx=Math.sin(cr)*r.gs, Gy=Math.cos(cr)*r.gs;
    var xs=[0,Hx,Gx], ys=[0,Hy,Gy], x0=Math.min.apply(null,xs), x1=Math.max.apply(null,xs), y0b=Math.min.apply(null,ys), y1=Math.max.apply(null,ys), pad=24;
    var k=Math.min((b.w-pad*2)/Math.max(30,x1-x0),(b.h-pad*2)/Math.max(30,y1-y0b)), ox=b.x+b.w/2-(x0+x1)/2*k, oy=b.y+b.h/2+(y0b+y1)/2*k;
    function X(x){ return ox+x*k; } function Y(y){ return oy-y*k; }
    /* course line */ ln(g,[[X(-Gx*0.15),Y(-Gy*0.15)],[X(Gx*1.15),Y(Gy*1.15)]],K.alpha(C.ink,0.3),1,[5,4]);
    vec(g,X(0),Y(0),X(Hx)-X(0),Y(Hy)-Y(0),C.ctrl,C,M,null,{}); vec(g,X(Hx),Y(Hy),X(Gx)-X(Hx),Y(Gy)-Y(Hy),C.power,C,M,null,{}); vec(g,X(0),Y(0),X(Gx)-X(0),Y(Gy)-Y(0),C.hyd,C,M,null,{w:3});
    var lab=function(t,x,y,col){ K.plate(g,t,x,y,C,{s:M.sm,c:col,line:K.alpha(col,0.6),box:[b.x,b.x+b.w],mw:b.w*0.4}); };
    var nrm=function(x1,y1,x2,y2){ var dx=x2-x1, dy=y2-y1, L=Math.hypot(dx,dy)||1; return [-dy/L,dx/L]; }, nT=nrm(X(0),Y(0),X(Hx),Y(Hy)), nG=nrm(X(0),Y(0),X(Gx),Y(Gy)), sd=adiff(r.th,st.crs)>=0?1:-1, off=M.fs*1.5;
    lab("TH "+h3(Math.round(r.th))+" · "+nf(st.tas)+" kt",(X(0)+X(Hx))/2+nT[0]*off*sd,(Y(0)+Y(Hy))/2+nT[1]*off*sd,C.ctrl);
    lab("W "+h3(st.wd)+" · "+nf(st.ws)+" kt",(X(Hx)+X(Gx))/2+12,(Y(Hy)+Y(Gy))/2,C.power);
    lab("GS "+nf(r.gs)+" kt",(X(0)+X(Gx))/2-nG[0]*off*sd,(Y(0)+Y(Gy))/2-nG[1]*off*sd,C.hyd);
    /* the aircraft crabbing along the track */ var u=(st.t*0.12)%1, ax=lerp(X(0),X(Gx),u), ay=lerp(Y(0),Y(Gy),u); K.top(g,ax,ay,Math.max(16,M.fs*2),r.th,C,{fill:C.accent});
    /* angle arc */ var a0=-PI/2+cr, a1=-PI/2+th; g.save(); g.strokeStyle=C.accent; g.lineWidth=1.6; g.beginPath(); g.arc(X(0),Y(0),Math.min(40,k*st.tas*0.3),Math.min(a0,a1),Math.max(a0,a1)); g.stroke(); g.restore();
    /* north */ K.arrow(g,b.x+10,b.y+24,b.x+10,b.y+6,C.muted,1.4,5); K.tx(g,"N",b.x+18,b.y+12,{c:C.muted,s:M.sm,m:true,a:"left"});
    if(rw){ var x2=W-M.pad, yy=y0+M.sm+4, rows=[[WT.tc,h3(st.crs)],[WT.wca,sgn2(r.wca)],[WT.th,h3(Math.round(r.th))],[WT.gs,nf(r.gs)+" kt"]];
      rows.forEach(function(q,i){ var y=yy+i*(M.fs*2.6); K.tx(g,q[0],x2,y,{c:C.muted,s:M.sm,a:"right",mw:rw}); K.tx(g,q[1],x2,y+M.fs*1.1,{c:i===3?C.hyd:i===1?C.accent:C.ink,s:M.fs*1.2,w:700,a:"right",m:true}); });
      var hwc=st.ws*Math.cos((st.wd-st.crs)*DEG), yc=yy+4*M.fs*2.6; K.tx(g,(hwc>=0?WT.hw:WT.tw)+" · "+nf(Math.abs(hwc))+" kt",x2,yc,{c:C.muted,s:M.sm,a:"right",mw:rw});
      var lo=st.tas-st.ws, hi=st.tas+st.ws; meter(g,W-M.pad-rw,yc+M.sm+14,rw*0.9,(r.gs-lo)/Math.max(1,hi-lo),C,M,C.hyd,null,{});
      K.tx(g,nf(lo),W-M.pad-rw,yc+M.sm*2+20,{c:C.muted,s:M.sm,m:true,a:"left"}); K.tx(g,nf(hi),W-M.pad-rw*0.1,yc+M.sm*2+20,{c:C.muted,s:M.sm,m:true,a:"right"}); }
    else chipRow(g,[{t:"WCA "+sgn2(r.wca),on:true},{t:"TH "+h3(Math.round(r.th))},{t:"GS "+nf(r.gs)+" kt",c:C.hyd}],W/2,H-M.pad-8,C,M);
  }

  /* ---------------- pilotage / dead reckoning ---------------- */
  var TC0=75;
  function pilR(st){ var th=md(TC0+st.wca,360), mh=md(th-st.vr,360), tot=0; CPS.forEach(function(c){ tot+=c.d; }); return {th:th,mh:mh,tot:tot,ete:tot/st.gs*60}; }
  function drawPil(g,W,H,st,C,M){ var r=pilR(st), y0=head(g,W,C,M,WT.capP,"TC "+h3(TC0)+" → TH "+h3(r.th)+" → MH "+h3(r.mh),{tag:G.ex});
    var tb=M.ph?0:(H-y0)*0.36, b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-tb-M.pad-(M.ph?4:0)}, n=CPS.length, tot=r.tot;
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.fillStyle=K.mix(C.panel,C.hyd,0.05); g.fill(); g.strokeStyle=C.line; g.stroke(); g.restore();
    var x0=b.x+b.w*0.92, x1=b.x+b.w*0.08, yl=b.y+b.h*0.55, run=0, P=[[x0,yl]];
    CPS.forEach(function(c,i){ run+=c.d; P.push([lerp(x0,x1,run/tot),yl+Math.sin(i*1.7)*b.h*0.12]); });
    /* landmarks */ g.save(); g.fillStyle=K.alpha(C.ctrl,0.22); g.beginPath(); g.ellipse(P[2][0],P[2][1]-b.h*0.22,b.w*0.05,b.h*0.1,0,0,PI2); g.fill(); g.restore();
    ln(g,[[P[1][0]-b.w*0.08,b.y+4],[P[1][0]+b.w*0.06,b.y+b.h-4]],K.alpha(C.fuel,0.55),2,[6,3]); ln(g,[[b.x+4,P[3][1]+b.h*0.25],[b.x+b.w-4,P[3][1]+b.h*0.18]],K.alpha(C.ctrl,0.5),2.5);
    ln(g,P,MAG2,2.6); P.forEach(function(p,i){ if(!i){ ring(g,p[0],p[1],6,C.ink,2); K.tx(g,"A",p[0],p[1]-M.sm-6,{c:C.ink,s:M.sm,m:true}); return; } ring(g,p[0],p[1],5.5,MAG2,2); K.tx(g,CPS[i-1].n,p[0],p[1]-M.sm-6,{c:MAG2,s:M.sm,m:true});
      if(!M.ph) K.tx(g,nf(CPS[i-1].d/st.gs*60,1)+" min",(p[0]+P[i-1][0])/2,(p[1]+P[i-1][1])/2+M.sm+6,{c:C.muted,s:M.sm,m:true}); });
    /* the aircraft moving at the groundspeed: one loop = the whole route in a few seconds */ var u=(st.t*st.gs/100*0.08)%1, d=u*tot, i2=0, acc=0; while(i2<n-1&&acc+CPS[i2].d<d){ acc+=CPS[i2].d; i2++; }
    var f=(d-acc)/CPS[i2].d, ax=lerp(P[i2][0],P[i2+1][0],f), ay=lerp(P[i2][1],P[i2+1][1],f); K.top(g,ax,ay,Math.max(16,M.fs*2),270+st.wca*0.6,C,{fill:C.accent});
    K.plate(g,WT.elapsed+" · "+nf(u*r.ete,1)+" min",b.x+b.w/2,b.y+M.sm+6,C,{s:M.sm,m:false,c:C.ink,line:C.line});
    if(tb){ var ty=b.y+b.h+M.pad*0.6, items=[["TC",h3(TC0)],["WCA",sgn2(st.wca)],["TH",h3(r.th)],["VAR",st.vr===0?"0°":nf(Math.abs(st.vr))+"° "+(st.vr>0?"E":"W")],["MH",h3(r.mh)]], bw=(W-2*M.pad)/items.length;
      items.forEach(function(q,i){ var x=W-M.pad-bw*(i+1)+3; bx(g,x,ty,bw-6,tb-M.pad-M.sm*1.6,C,i===4?C.accent:i%2?C.line:C.ctrl,{on:i===4}); K.tx(g,q[0],x+(bw-6)/2,ty+M.sm+4,{c:C.muted,s:M.sm,m:true}); K.tx(g,q[1],x+(bw-6)/2,ty+M.sm*2+14,{c:C.ink,s:M.fs,w:700,m:true});
        if(i<items.length-1) K.tx(g,"←",x-3,ty+(tb-M.pad-M.sm*1.6)/2,{c:C.muted,s:M.sm}); });
      K.tx(g,WT.eSub+" · "+WT.dev0,W/2,H-M.pad-M.sm*0.4,{c:C.muted,s:M.sm,mw:W-2*M.pad}); }
    else chipRow(g,[{t:"MH "+h3(r.mh),on:true},{t:nf(r.ete)+" min"},{t:G.ex}],W/2,H-M.pad-8,C,M);
  }
  var MAG2="#C026D3";

  /* ---------------- navigation log ---------------- */
  function logR(st){ var rows=[], t=0, f=0; LEGS.forEach(function(L){ var r=tri(L.tc,st.wd,st.ws,st.tas)||{wca:0,gs:st.tas,th:L.tc}, ete=L.d/r.gs*60; t+=ete; f+=st.ff*ete/60; rows.push({L:L,r:r,ete:ete,fuel:st.ff*ete/60}); }); return {rows:rows,t:t,f:f}; }
  function drawLog(g,W,H,st,C,M){ var R=logR(st), y0=head(g,W,C,M,WT.capN,WT.wv+" · "+h3(st.wd)+" · "+nf(st.ws)+" kt",{tag:G.ex});
    var cols=M.ph?["leg","TH","GS","ETE"]:["leg","TC","WCA","TH","d","GS","ETE","gal"], tw2=W-2*M.pad, cw=tw2/cols.length, rh=Math.min(M.fs*3,(H-y0-M.pad-M.sm*4-20)/5.6), ty=y0+4;
    function cell(i,txt,y,col,bold){ K.tx(g,txt,M.pad+cw*(i+0.5),y,{c:col||C.ink,s:M.ph?M.sm:M.fs*0.95,w:bold?700:400,m:true,mw:cw-4}); }
    cols.forEach(function(c2,i){ cell(i,c2,ty+rh*0.5,C.muted); }); ln(g,[[M.pad,ty+rh],[W-M.pad,ty+rh]],C.line,1);
    var shown=Math.min(3,Math.floor(st.fl));
    R.rows.forEach(function(q,j){ var y=ty+rh*(j+1.5); if(j>shown) return; var full=j<shown, al=full?1:(st.fl%1);
      if(!full){ g.save(); g.globalAlpha=0.12; g.fillStyle=C.accent; g.fillRect(M.pad,y-rh/2,tw2,rh); g.restore(); }
      var v={leg:q.L.a+"→"+q.L.b,TC:h3(q.L.tc),WCA:sgn2(q.r.wca),TH:h3(Math.round(q.r.th)),d:nf(q.L.d),GS:nf(q.r.gs),ETE:nf(q.ete)+"′",gal:nf(q.fuel,1)};
      cols.forEach(function(c2,i){ if(full||i<=Math.floor(al*cols.length)) cell(i,v[c2],y,c2==="TH"?C.accent:c2==="GS"?C.hyd:C.ink,c2==="TH"); }); });
    var yt=ty+rh*4.5; ln(g,[[M.pad,yt-rh/2],[W-M.pad,yt-rh/2]],C.line,1);
    if(shown>=3){ K.tx(g,WT.total+" · "+nf(R.t)+" min · "+nf(R.f,1)+" gal",W-M.pad,yt,{c:C.ink,s:M.fs,w:700,a:"right",mw:tw2*0.6}); }
    else K.tx(g,WT.fill,W-M.pad,yt,{c:C.muted,s:M.sm,a:"right"});
    if(USE){ var by=Math.min(H-M.pad-M.sm*2,yt+rh*1.2), bw=tw2*(M.ph?0.5:0.4); meter(g,M.pad,by,bw,R.f/USE,C,M,R.f>USE?C.power:C.fuel,WT.req+" / "+WT.usable,{mw:tw2-bw-10});
      K.tx(g,WT.usable+" · "+K.ft("fuel.usable"),M.pad,by+M.sm+8,{c:C.muted,s:M.sm,a:"left",mw:tw2}); }
  }

  /* ---------------- divert ---------------- */
  var POS={x:-10,y:-4}, DST={x:30,y:8}, ALT=[{x:4,y:-17},{x:-26,y:15}], WXC={x:14,y:3};
  function bearing(dx,dy){ return md(Math.atan2(dx,dy)/DEG,360); }
  function dvR(st){ var A=ALT[(st.alt|0)-1]||ALT[0], dx=A.x-POS.x, dy=A.y-POS.y, d=Math.hypot(dx,dy)*1.5, b=bearing(dx,dy), t=d/st.gs*60; return {A:A,b:b,b5:Math.round(b/5)*5%360,d:d,t:t,f:st.ff*t/60}; }
  function drawDiv(g,W,H,st,C,M){ var r=dvR(st), dv=!!st.dv, y0=head(g,W,C,M,WT.capD,dv?WT.diverted+" · ALT"+(st.alt|0):WT.wx,{tag:G.ex,line:dv?C.hyd:C.power});
    var rw=M.ph?0:W*0.3, b={x:M.pad,y:y0,w:W-2*M.pad-rw-(rw?M.pad:0),h:H-y0-M.pad-(M.ph?20:4)}, sc=Math.min(b.w/66,b.h/44), cx=b.x+b.w/2, cy=b.y+b.h/2;
    function X(x){ return cx+x*sc; } function Y(y){ return cy-y*sc; }
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.clip(); g.fillStyle=K.mix(C.panel,C.hyd,0.05); g.fillRect(b.x,b.y,b.w,b.h);
    for(var q=0;q<5;q++){ var wx=X(WXC.x)+Math.cos(q*1.3)*sc*4, wy=Y(WXC.y)+Math.sin(q*1.9)*sc*3; cloud(g,wx+Math.sin(st.t*0.5+q)*2,wy,sc*3.2,K.alpha(C.power,0.16)); } g.restore();
    g.save(); g.strokeStyle=C.line; g.lineWidth=1; K.rr(g,b.x,b.y,b.w,b.h,8); g.stroke(); g.restore();
    K.tx(g,WT.wx,X(WXC.x),Y(WXC.y)+sc*7,{c:C.power,s:M.sm,mw:b.w*0.4});
    ln(g,[[X(-32),Y(-10)],[X(POS.x),Y(POS.y)]],K.alpha(MAG2,0.5),2); ln(g,[[X(POS.x),Y(POS.y)],[X(DST.x),Y(DST.y)]],dv?K.alpha(C.ink,0.3):MAG2,2.4,dv?[5,4]:null);
    function apt(p,t,col){ ring(g,X(p.x),Y(p.y),7,col,2); ln(g,[[X(p.x)-5,Y(p.y)+5],[X(p.x)+5,Y(p.y)-5]],col,2); K.tx(g,t,X(p.x),Y(p.y)-M.sm-8,{c:col,s:M.sm,m:true,w:600}); }
    apt(DST,"DEST",C.muted); ALT.forEach(function(p,i){ apt(p,"ALT"+(i+1),i===(st.alt|0)-1?C.hyd:C.muted); });
    var A=r.A; if(dv){ ln(g,[[X(POS.x),Y(POS.y)],[X(A.x),Y(A.y)]],C.hyd,3); K.flow(g,[[X(POS.x),Y(POS.y)],[X(A.x),Y(A.y)]],st.t,K.alpha("#FFFFFF",0.8),1.5,{dash:4,gap:8,v:16});
      var n=6; for(var k2=1;k2<n;k2++){ var tx=lerp(X(POS.x),X(A.x),k2/n), ty=lerp(Y(POS.y),Y(A.y),k2/n), dx=Y(A.y)-Y(POS.y), dy=X(POS.x)-X(A.x), L=Math.hypot(dx,dy)||1; ln(g,[[tx-dx/L*4,ty-dy/L*4],[tx+dx/L*4,ty+dy/L*4]],C.hyd,1.4); }
      if(!M.ph) K.tx(g,WT.thumb,(X(POS.x)+X(A.x))/2+12,(Y(POS.y)+Y(A.y))/2,{c:C.hyd,s:M.sm,a:"left",mw:b.w*0.35}); }
    else ln(g,[[X(POS.x),Y(POS.y)],[X(A.x),Y(A.y)]],K.alpha(C.hyd,0.45),1.4,[3,4]);
    var hd=dv?r.b:bearing(DST.x-POS.x,DST.y-POS.y); st.hd=st.hd==null?hd:st.hd; K.top(g,X(POS.x),Y(POS.y),Math.max(18,sc*4.4),st.hd,C,{fill:C.accent}); K.ping(g,X(POS.x),Y(POS.y),8,st.t,C.accent);
    if(rw){ var x2=W-M.pad, yy=y0+M.sm+4, rows=[[WT.hdgA,h3(r.b5)],[WT.dist,nf(r.d)+" nm"],[WT.ete,nf(r.t)+" min"],[WT.fuel,nf(r.f,1)+" gal"]];
      rows.forEach(function(q,i){ var y=yy+i*(M.fs*2.6); K.tx(g,q[0],x2,y,{c:C.muted,s:M.sm,a:"right",mw:rw}); K.tx(g,q[1],x2,y+M.fs*1.1,{c:dv?(i===0?C.hyd:C.ink):C.muted,s:M.fs*1.15,w:700,a:"right",m:true}); });
      K.tx(g,dv?WT.turnNow:WT.dv,x2,yy+4*M.fs*2.6,{c:dv?C.hyd:C.accent,s:M.sm,a:"right",mw:rw}); }
    else chipRow(g,[{t:"ALT"+(st.alt|0),on:dv},{t:h3(r.b5)},{t:nf(r.t)+" min"},{t:nf(r.f,1)+" gal"}],W/2,H-M.pad-8,C,M);
  }

  /* ---------------- fuel ---------------- */
  function fuR(st){ var req=st.ff*(st.tm+st.res/60), end=USE?USE/st.ff:0; return {req:req,end:end,left:USE?USE-req:0}; }
  function drawFuel(g,W,H,st,C,M){ var r=fuR(st), ok=r.left>=0, y0=head(g,W,C,M,WT.capF,USE?(ok?WT.enough:WT.short):WT.noTable,{tag:G.ex,line:ok?C.hyd:C.power,c:ok?C.ink:C.power});
    if(!USE) return; var tank={x:W-M.pad-(M.ph?W*0.24:W*0.18),y:y0+M.sm+8,w:M.ph?W*0.2:W*0.13,h:H-y0-M.pad-M.sm*3-14}, tot=TOT||USE, k=tank.h/tot;
    g.save(); K.rr(g,tank.x,tank.y,tank.w,tank.h,8); g.fillStyle=K.surf(C,0.06); g.fill(); g.strokeStyle=C.line; g.lineWidth=1.5; g.stroke(); g.restore();
    var ub=UNU||0, yb=tank.y+tank.h; g.save(); g.fillStyle=K.alpha(C.ink,0.18); g.fillRect(tank.x+2,yb-ub*k,tank.w-4,ub*k-2); g.restore();
    /* fuel level drains during the animated flight (one loop ≈ the flight time plus the reserve) */ var u=(st.t*0.12)%1.15, used=Math.min(r.req,st.ff*(st.tm+st.res/60)*Math.min(1,u)), lev=Math.max(0,USE-used);
    g.save(); g.fillStyle=K.alpha(C.fuel,0.7); g.fillRect(tank.x+2,yb-ub*k-lev*k,tank.w-4,lev*k); g.restore();
    var yr=yb-ub*k-Math.max(0,USE-r.req)*k; ln(g,[[tank.x-6,yr],[tank.x+tank.w+6,yr]],ok?C.hyd:C.power,2,[4,3]);
    K.tx(g,WT.tank,tank.x+tank.w/2,tank.y+tank.h+M.sm+6,{c:C.muted,s:M.sm,mw:tank.w+30}); K.tx(g,nf(USE)+" gal",tank.x+tank.w/2,yb-ub*k-USE*k+M.sm*0.9+2,{c:C.ink,s:M.sm,m:true,w:600});
    if(!M.ph) K.tx(g,WT.unus,tank.x-8,yb-ub*k/2,{c:C.muted,s:M.sm,a:"right",mw:tank.x-M.pad-10});
    /* timeline */ var tl={x:M.pad,y:y0+(M.ph?M.sm*2:M.fs*3.2),w:tank.x-M.pad*3,h:M.fs*1.6}, span=Math.max(r.end,st.tm+st.res/60)*1.05, X=function(h){ return tl.x+tl.w-h/span*tl.w; };
    g.save(); g.fillStyle=K.alpha(C.ctrl,0.35); g.fillRect(X(st.tm),tl.y,X(0)-X(st.tm),tl.h); g.fillStyle=K.alpha(C.accent,0.45); g.fillRect(X(st.tm+st.res/60),tl.y,X(st.tm)-X(st.tm+st.res/60),tl.h); g.restore();
    ln(g,[[X(r.end),tl.y-6],[X(r.end),tl.y+tl.h+6]],C.fuel,2.4); K.tx(g,WT.end+" · "+nf(r.end,1)+" hr",Math.max(tl.x,X(r.end)-20),tl.y+tl.h+M.sm+8,{c:C.fuel,s:M.sm,a:"left",mw:tl.w*0.6});
    K.tx(g,WT.flight,(X(0)+X(st.tm))/2,tl.y+tl.h/2,{c:C.ink,s:M.sm,mw:Math.max(10,X(0)-X(st.tm)-4)}); if(st.res>=15) K.tx(g,WT.reserve,(X(st.tm)+X(st.tm+st.res/60))/2,tl.y-M.sm*0.8,{c:C.accent,s:M.sm,mw:80});
    var ax=X(Math.min(u,1)*(st.tm+st.res/60)); K.top(g,ax,tl.y+tl.h/2,Math.max(14,M.fs*1.6),270,C,{fill:C.accent});
    if(!M.ph){ var ry=tl.y+tl.h+M.sm*3+18; [[WT.req,nf(r.req,1)+" gal"],[WT.usable,K.ft("fuel.usable")],[WT.margin,(r.left>=0?"":"−")+nf(Math.abs(r.left),1)+" gal"]].forEach(function(q,i){ var y=ry+i*(M.fs*2.4);
        K.tx(g,q[0],tank.x-M.pad*2,y,{c:C.muted,s:M.sm,a:"right",mw:tl.w}); K.tx(g,q[1],tank.x-M.pad*2,y+M.fs*1.05,{c:i===2?(ok?C.hyd:C.power):C.ink,s:M.fs*1.1,w:700,a:"right",m:true}); });
      K.tx(g,WT.rangeW,M.pad,H-M.pad-M.sm*0.4,{c:C.muted,s:M.sm,a:"left",mw:tl.w}); }
    else chipRow(g,[{t:nf(r.req,1)+" gal",on:true},{t:ok?WT.enough:WT.short,c:ok?C.hyd:C.power}],tl.x+tl.w/2,H-M.pad-8,C,M,{box:[M.pad,tank.x-6]});
  }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.crs=30; st.wd=st.wd==null?270:st.wd; st.fl=0; st.dv=false; st.hd=null; },
    calc:function(st){ if(md2==="plan") st.fl=0; st.hd=null; },
    step:function(st,dt){ if(md2==="plan") st.fl=Math.min(3.99,st.fl+dt*0.9);
      if(md2==="divert"){ var r=dvR(st), tg=st.dv?r.b:bearing(DST.x-POS.x,DST.y-POS.y); if(st.hd==null) st.hd=tg; st.hd=md(st.hd+cl(adiff(tg,st.hd),-60*dt,60*dt),360); } },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(md2==="triangle") drawTri(g,W,H,st,C,M); else if(md2==="pilotage") drawPil(g,W,H,st,C,M); else if(md2==="plan") drawLog(g,W,H,st,C,M); else if(md2==="divert") drawDiv(g,W,H,st,C,M); else drawFuel(g,W,H,st,C,M); },
    ro:function(st){
      if(md2==="triangle"){ var r=tri(st.crs,st.wd,st.ws,st.tas); if(!r) return [[WT.check,"—"]]; return [[WT.tc,"<bdi>"+h3(st.crs)+"</bdi>"],[WT.wca,"<bdi>"+sgn2(r.wca)+"</bdi>"],[WT.th,"<bdi>"+h3(Math.round(r.th))+"</bdi>"],[WT.gs,"<bdi>"+nf(r.gs)+" kt</bdi>"],[WT.check,r.gs>=st.tas-st.ws-0.5&&r.gs<=st.tas+st.ws+0.5?WT.inRange:"—"]]; }
      if(md2==="pilotage"){ var p=pilR(st); return [[WT.tc,"<bdi>"+h3(TC0)+"</bdi>"],[WT.th,"<bdi>"+h3(p.th)+"</bdi>"],[WT.mh,"<bdi>"+h3(p.mh)+"</bdi>"],[WT.dist,"<bdi>"+nf(p.tot)+" nm</bdi> · "+G.ex],[WT.ete,"<bdi>"+nf(p.ete)+" min</bdi>"]]; }
      if(md2==="plan"){ var R=logR(st), o=R.rows.map(function(q){ return [WT.leg+" · "+q.L.a+"→"+q.L.b,"<bdi>TH "+h3(Math.round(q.r.th))+" · GS "+nf(q.r.gs)+" kt · "+nf(q.ete)+" min</bdi>"]; });
        o.push([WT.total,"<bdi>"+nf(R.t)+" min · "+nf(R.f,1)+" gal</bdi>"]); if(USE) o.push([WT.usable,"<bdi>"+K.ft("fuel.usable")+"</bdi>"]); return o; }
      if(md2==="divert"){ var d=dvR(st); return [[WT.alt,"ALT"+(st.alt|0)],[WT.hdgA,"<bdi>"+h3(d.b5)+"</bdi>"],[WT.dist,"<bdi>"+nf(d.d)+" nm</bdi> · "+G.ex],[WT.ete,"<bdi>"+nf(d.t)+" min</bdi>"],[WT.fuel,"<bdi>"+nf(d.f,1)+" gal</bdi>"],[G.state,st.dv?WT.diverted:WT.onPlan]]; }
      var f=fuR(st); if(!USE) return [[WT.usable,"—"]]; return [[WT.usable,"<bdi>"+K.ft("fuel.usable")+"</bdi>"],[WT.req,"<bdi>"+nf(f.req,1)+" gal</bdi>"],[WT.end,"<bdi>"+nf(f.end,1)+" hr</bdi>"],[WT.margin,"<bdi>"+(f.left>=0?"":"−")+nf(Math.abs(f.left),1)+" gal</bdi>"],[G.state,f.left>=0?WT.enough:WT.short]];
    }
  };
};

/* =====================================================================================================================
   crosswind — P = {mode: component|landing|groundref}
   XW = V·sin θ, HW = V·cos θ. The demonstrated crosswind (verified) is shown as "مختبرة", never as a limit.
   Ground reference: radius chosen so the bank would be 30° with no wind («مثال»), then tan φ = GS² ÷ (g·r) = (GS ÷ TAS)²·tan 30°.
   ===================================================================================================================== */
var XW={capC:a("مكوّنات الريح","Wind components"),capL:a("الهبوط مع ريح مستعرضة","Crosswind landing"),capG:a("مناورات المرجع الأرضي","Ground reference manoeuvres"),
 wd:a("اتجاه الريح","Wind direction"),ws:a("سرعة الريح","Wind speed"),xw:a("المكوّن المستعرض","Crosswind component"),hw:a("المكوّن الأمامي","Headwind component"),tw:a("المكوّن الخلفي","Tailwind component"),
 demo:a("المستعرضة المختبرة","Demonstrated crosswind"),notLim:a("مختبرة وليست حداً","Demonstrated, not a limit"),below:a("أقل من القيمة المختبرة","Below the demonstrated value"),above:a("أعلى من القيمة المختبرة","Above the demonstrated value"),
 fromL:a("من اليسار","From the left"),fromR:a("من اليمين","From the right"),ang:a("الزاوية مع المدرج","Angle to the runway"),rwy:a("المدرج","Runway"),sock:a("كيس الريح","Windsock"),
 xwS:a("الريح المستعرضة · مثال","Crosswind · example"),wl:a("الجناح المنخفض","Wing-low"),crab:a("زاوية التصحيح","Crab"),noCor:a("بلا تصحيح","No correction"),method:a("الطريقة","Method"),
 drift:a("انجراف عن خط المنتصف","Drifting off the centreline"),onCL:a("على خط المنتصف","On the centreline"),ail:a("الجنيح","Aileron"),intoW:a("نحو الريح","Into the wind"),
 decrab:a("أزل الزاوية قبل الملامسة","Remove the crab before touchdown"),upFirst:a("العجلة المواجهة للريح أولاً","Upwind main wheel first"),rudOpp:a("دواسة معاكسة تبقي المحور موازياً","Opposite rudder keeps the nose aligned"),
 app:a("الاقتراب","Approach"),flare:a("التسوية","Flare"),td:a("الملامسة","Touchdown"),roll:a("الدرج","Roll-out"),crabA:a("زاوية التصحيح · محسوبة","Crab angle · computed"),bankR:a("الميلان نحو الريح · نسبي","Bank into wind · relative"),
 moreAil:a("زد الجنيح نحو الريح مع التباطؤ","More aileron into the wind as you slow"),goAround:a("إن لم تكفِ الأدوات: أعد المحاولة","If the controls are not enough: go around"),
 sturn:a("منعطفات S","S-turns"),point:a("الدوران حول نقطة","Turn around a point"),tas:a("السرعة الحقيقية · مثال","True airspeed · example"),wsx:a("سرعة الريح · مثال","Wind speed · example"),
 bank:a("الميلان","Bank"),maxB:a("أشد ميلان: الريح خلفك","Steepest: wind behind you"),minB:a("أخف ميلان: الريح أمامك","Shallowest: wind ahead"),gsH:a("سرعة أرضية عالية","High groundspeed"),gsL:a("سرعة أرضية منخفضة","Low groundspeed"),
 bankMax:a("أشد ميلان","Steepest bank"),bankMin:a("أخف ميلان","Shallowest bank"),road:a("طريق عمودي على الريح","Road across the wind"),tree:a("النقطة","The point"),track:a("المسار الأرضي","Ground track"),
 now:a("الآن","Now"),wingHide:a("الجناح العالي قد يحجب النقطة","The high wing may hide the point"),r30:a("نصف قطر يعطي 30° بلا ريح","Radius giving 30° with no wind"),
 x0:a("ريح على المحور","Wind down the runway"),x1:a("ريح عمودية","Wind at right angles"),x2:a("ريح خلفية","Tailwind"),x3:a("بلا ريح","No wind"),x4:a("ريح قوية","Strong wind")};

LAB.crosswind=function(P){
  P=P||{}; var md2=P.mode||"component", DX=fv("wind.max_demo_xwind"), AP=K.rng("speed.approach_flaps30"), VAPP=AP?(AP[0]+AP[1])/2:null;
  var ctl=[], tog=[], pre=[], act=null, eq=[], RWY=270;
  function kt(v){ return nf(v)+" kt"; }
  if(md2==="component"){ ctl.push({k:"wd",ar:XW.wd,min:0,max:355,step:5,v:310,f:function(v){ return h3(v); }},{k:"ws",ar:XW.ws,min:0,max:35,step:1,v:18,f:kt});
    pre.push({ar:XW.x0,set:{wd:270,ws:15}},{ar:XW.x1,set:{wd:0,ws:15}},{ar:XW.x2,set:{wd:90,ws:8}});
    eq=["XW = V·sin θ","HW = V·cos θ"]; }
  else if(md2==="landing"){ ctl.push({k:"xw",ar:XW.xwS,min:-20,max:20,step:1,v:10,f:function(v){ return v===0?"0 kt":(v>0?"R ":"L ")+nf(Math.abs(v))+" kt"; }});
    tog.push({k:"wl",ar:XW.wl,v:true},{k:"nc",ar:XW.noCor,v:false}); pre.push({ar:XW.crab,set:{wl:false,nc:false}},{ar:XW.wl,set:{wl:true,nc:false}},{ar:XW.noCor,set:{nc:true}});
    eq=[a("زاوية التصحيح = asin(XW ÷ V app)","Crab = asin(XW ÷ V app)"),XW.upFirst]; }
  else { ctl.push({k:"ws",ar:XW.wsx,min:0,max:25,step:1,v:12,f:kt},{k:"tas",ar:XW.tas,min:70,max:110,step:5,v:90,f:kt}); tog.push({k:"st",ar:XW.sturn,v:false});
    pre.push({ar:XW.x3,set:{ws:0}},{ar:XW.x4,set:{ws:22}}); eq=["tan φ = GS² ÷ (g·r)","r = TAS² ÷ (g·tan 30°) · "+G.ex]; }

  function comp(st){ var th=adiff(st.wd,RWY), x=st.ws*Math.sin(th*DEG), h=st.ws*Math.cos(th*DEG); return {th:th,x:x,h:h}; }
  function rwyTop(g,cx,y0,y1,w,C,M,num){ g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.16); g.fillRect(cx-w/2,y0,w,y1-y0); g.strokeStyle=K.alpha(C.ink,0.4); g.lineWidth=1; g.strokeRect(cx-w/2,y0,w,y1-y0); g.restore();
    g.save(); g.strokeStyle=K.alpha("#FFFFFF",0.85); g.lineWidth=Math.max(1.5,w*0.04); g.setLineDash([w*0.5,w*0.4]); g.beginPath(); g.moveTo(cx,y0+w*0.3); g.lineTo(cx,y1-w*1.2); g.stroke(); g.restore();
    for(var k=0;k<4;k++){ var xx=cx-w*0.38+k*w*0.12+(k>1?w*0.3:0); ln(g,[[xx,y1-w*0.25],[xx,y1-w*0.65]],K.alpha("#FFFFFF",0.85),Math.max(1.5,w*0.05)); }
    if(num) K.tx(g,num,cx,y1-w*0.95,{c:"#FFFFFF",s:Math.max(9,w*0.28),w:700,m:true}); }
  function streaks(g,b,dir,spd,t,C){ var ux=Math.sin(dir), uy=-Math.cos(dir), n=10; g.save(); g.beginPath(); g.rect(b.x,b.y,b.w,b.h); g.clip();
    for(var k=0;k<n;k++){ var px=b.x+((k*0.37*b.w+t*spd*ux*8)%b.w+b.w)%b.w, py=b.y+((k*0.61*b.h+t*spd*uy*8)%b.h+b.h)%b.h; ln(g,[[px,py],[px+ux*16,py+uy*16]],K.alpha(C.ctrl,0.35),1.4); } g.restore(); }

  /* ---------------- components ---------------- */
  function drawComp(g,W,H,st,C,M){ var c=comp(st), y0=head(g,W,C,M,XW.capC,(c.h>=0?XW.hw:XW.tw)+" · "+nf(Math.abs(c.h))+" kt",{tag:DX?XW.notLim:null,tagc:C.accent});
    var cw=M.ph?0:W*0.42, b={x:M.pad,y:y0,w:W-2*M.pad-cw-(cw?M.pad:0),h:H-y0-M.pad-(M.ph?20:4)}, rw=Math.min(b.w*0.16,34), cx=b.x+b.w*0.4, ry0=b.y+6, ry1=b.y+b.h-6;
    /* wind blows towards wd+180 in a frame where the runway (270) points up */ var wdir=(st.wd+180-RWY)*DEG;
    streaks(g,b,wdir,st.ws,st.t,C); rwyTop(g,cx,ry0,ry1,rw,C,M,"27");
    /* windsock */ var sx=cx+rw*1.8, sy=b.y+b.h*0.25; ln(g,[[sx,sy],[sx,sy+b.h*0.18]],C.muted,2); var sl=Math.min(30,8+st.ws*1.2), wob=Math.sin(st.t*6)*0.06;
    g.save(); g.translate(sx,sy); g.rotate(wdir-PI/2+wob); g.fillStyle=C.fuel; g.beginPath(); g.moveTo(0,-5); g.lineTo(sl,-3); g.lineTo(sl,3); g.lineTo(0,5); g.closePath(); g.fill(); g.restore();
    /* the aircraft first, so the wind vectors and their value plates stay on top of it */ K.top(g,cx,ry1-rw*2.2,rw*1.3,0,C,{fill:C.accent});
    /* the wind vector at the touchdown zone and its components */ var ox=cx, oy=b.y+b.h*0.62, Lk=Math.min(b.w*0.5,b.h*0.42)/35, vx=-Math.sin(wdir)*st.ws*Lk, vy=Math.cos(wdir)*st.ws*Lk;
    if(st.ws>0){ vec(g,ox+vx,oy+vy,-vx,-vy,C.ctrl,C,M,null,{}); ln(g,[[ox+vx,oy+vy],[ox+vx,oy]],K.alpha(C.power,0.4),1,[3,3]);
      if(Math.abs(c.x)>0.5) vec(g,ox+vx,oy,-vx,0,C.power,C,M,null,{}); if(Math.abs(c.h)>0.5) vec(g,ox,oy+vy,0,-vy,c.h>=0?C.hyd:C.fuel,C,M,null,{});
      /* on a phone the two values are in the chip row under the runway; the plates would sit on the aircraft */
      if(!M.ph){ K.plate(g,"XW "+nf(Math.abs(c.x))+" kt",ox+vx/2,oy-M.fs*1.1*(vy<0?1:-1),C,{s:M.sm,m:true,c:C.power,line:C.power,box:[b.x,b.x+b.w]});
        K.plate(g,(c.h>=0?"HW ":"TW ")+nf(Math.abs(c.h))+" kt",ox+(vx>0?-1:1)*M.fs*3.4,oy+vy/2,C,{s:M.sm,m:true,c:c.h>=0?C.hyd:C.fuel,line:c.h>=0?C.hyd:C.fuel,box:[b.x,b.x+b.w]}); } }
    if(cw){ var cb={x:W-M.pad-cw,y:y0+M.sm+6,w:cw,h:H-y0-M.pad-M.sm*3-12}, R=Math.min(cb.w*0.92,cb.h*0.95), px=cb.x+cb.w*0.04, py=cb.y+cb.h*0.97, k=R/35;
      /* quarter chart: crosswind along x, headwind up */ for(var s=10;s<=30;s+=10){ g.save(); g.strokeStyle=K.alpha(C.ink,0.2); g.lineWidth=1; g.beginPath(); g.arc(px,py,s*k,-PI/2,0); g.stroke(); g.restore(); K.tx(g,nf(s),px+s*k+2,py+M.sm*0.7,{c:C.muted,s:M.sm,m:true,a:"left"}); }
      for(var an=0;an<=90;an+=30){ var aa=-PI/2+an*DEG; ln(g,[[px,py],[px+Math.cos(aa)*R,py+Math.sin(aa)*R]],K.alpha(C.ink,0.15),1); }
      ln(g,[[px,py],[px+R,py]],K.alpha(C.ink,0.45),1.2); ln(g,[[px,py],[px,py-R]],K.alpha(C.ink,0.45),1.2);
      K.tx(g,XW.xw+" · kt",px+R,py+M.sm*2+6,{c:C.muted,s:M.sm,a:"right",mw:cw}); K.tx(g,XW.hw,px+4,cb.y+M.sm*0.4,{c:C.muted,s:M.sm,a:"left",mw:cw*0.6});
      if(DX){ var dx=px+DX*k; ln(g,[[dx,py],[dx,py-R]],C.accent,1.6,[5,4]); K.tx(g,XW.demo+" · "+K.ft("wind.max_demo_xwind"),dx+4,cb.y+M.sm*2+8,{c:C.accent,s:M.sm,a:"left",mw:px+R-dx}); }
      var qx=px+Math.abs(c.x)*k, qy=py-Math.max(0,c.h)*k; K.ping(g,qx,qy,7,st.t,C.power); dot(g,qx,qy,3.5,C.power); }
    else chipRow(g,[{t:"XW "+nf(Math.abs(c.x))+" kt",on:true},{t:(c.h>=0?"HW ":"TW ")+nf(Math.abs(c.h))+" kt"},DX?{t:XW.demo+" · "+K.ft("wind.max_demo_xwind"),c:C.accent}:null],W/2,H-M.pad-8,C,M);
  }

  /* ---------------- crosswind landing ---------------- */
  function crabA(st){ return VAPP?Math.asin(cl(st.xw/VAPP,-1,1))/DEG:0; }
  var PH=[XW.app,XW.flare,XW.td,XW.roll];
  function drawLand(g,W,H,st,C,M){ var u=(st.t*0.11)%1, ph=u<0.55?0:u<0.68?1:u<0.74?2:3, wl=!!st.wl, nc=!!st.nc, ca=crabA(st), xwN=st.xw/20;
    var y0=head(g,W,C,M,XW.capL,nc?XW.drift:(wl?XW.wl:XW.crab)+" · "+PH[ph],{line:nc?C.power:C.hyd,tag:G.ex});
    var iw=M.ph?0:W*0.3, b={x:M.pad,y:y0,w:W-2*M.pad-iw-(iw?M.pad:0),h:H-y0-M.pad-(M.ph?20:4)}, rw=Math.min(b.w*0.14,40), cx=b.x+b.w/2, thr=b.y+b.h*0.62;
    streaks(g,b,st.xw>=0?-PI/2:PI/2,Math.abs(st.xw),st.t,C); rwyTop(g,cx,b.y-10,thr+rw*0.2,rw,C,M,null);
    g.save(); g.fillStyle=K.surf(C,0.06); g.fillRect(cx-rw/2,thr+rw*0.2,rw,b.y+b.h-thr); g.restore();
    /* position along: approach from below the threshold, touchdown, roll-out */ var yA=b.y+b.h+20, yT=thr-rw*1.2, y=u<0.74?lerp(yA,yT,Math.min(1,u/0.74)):lerp(yT,b.y+rw,Math.min(1,(u-0.74)/0.26)*0.85);
    var lat=nc?-xwN*rw*1.6*Math.min(1,u/0.74)*(u<0.74?1:1):0, hdg=0, bk=0;
    if(!nc){ if(wl){ bk=xwN*14*(ph<3?1:0.4); } else { hdg=ph===0?ca:ph===1?ca*(1-(u-0.55)/0.13):0; } }
    var len=Math.min(rw*1.6,b.h*0.24), sc2=1+(u<0.6?0.25*(1-u/0.6):0);
    K.top(g,cx+lat,y,len*sc2,hdg,C,{fill:K.mix(C.panel,C.accent,0.65)});
    if(Math.abs(st.xw)>0) { var ax=st.xw>0?b.x+b.w-M.fs*2.6:b.x+M.fs*2.6; K.arrow(g,ax,b.y+M.fs,ax+(st.xw>0?-1:1)*M.fs*1.8,b.y+M.fs,C.ctrl,2,7); K.tx(g,G.wind,ax,b.y+M.fs*2+4,{c:C.ctrl,s:M.sm}); }
    if(nc&&u>0.4){ ln(g,[[cx,yA],[cx+lat,y]],K.alpha(C.power,0.6),1.4,[3,3]); }
    if(!M.ph){ var note=nc?XW.drift:wl?(ph>=2?XW.upFirst:XW.rudOpp):(ph<=1?XW.decrab:XW.moreAil); K.plate(g,note,cx,b.y+b.h-M.sm,C,{s:M.sm,c:nc?C.power:C.ink,line:nc?C.power:C.line,box:[b.x,b.x+b.w],mw:b.w-8}); }
    if(iw){ var ix=W-M.pad-iw/2, iy=y0+iw*0.32, sp=iw*0.82; rear(g,ix,iy,sp,bk,C,{prop:st.t*20,hl:function(g2,s2){ if(nc||Math.abs(st.xw)<1) return; var sd=st.xw>0?1:-1; g2.fillStyle=C.accent; g2.fillRect(sd*s2*0.3,-s2*0.112+(1)*s2*0.03,sd*s2*0.17,s2*0.02); }});
      K.tx(g,XW.ail+" · "+(nc?"—":XW.intoW),ix,iy+sp*0.3+M.sm,{c:C.accent,s:M.sm,mw:iw});
      var yy=iy+sp*0.3+M.sm*3+8; [[XW.crabA,VAPP&&!wl&&!nc?nf(Math.abs(ca))+"°":"—"],[XW.bankR,wl&&!nc?nf(Math.abs(xwN)*100)+"%":"—"]].forEach(function(q,i){ K.tx(g,q[0],W-M.pad,yy+i*M.fs*2.4,{c:C.muted,s:M.sm,a:"right",mw:iw}); K.tx(g,q[1],W-M.pad,yy+i*M.fs*2.4+M.fs*1.05,{c:C.ink,s:M.fs*1.1,w:700,a:"right",m:true}); });
      if(DX) K.tx(g,XW.demo+" · "+K.ft("wind.max_demo_xwind"),W-M.pad,H-M.pad-M.sm*0.4,{c:C.accent,s:M.sm,a:"right",mw:iw}); }
    else chipRow(g,[{t:PH[ph],on:true},{t:nc?XW.drift:wl?XW.wl:XW.crab,c:nc?C.power:null}],W/2,H-M.pad-8,C,M);
  }

  /* ---------------- ground reference ---------------- */
  var T30=Math.tan(30*DEG);
  function gsAt(st,hd){ /* hd = ground-track direction relative to the downwind direction (0 = wind behind) */ return st.tas+st.ws*Math.cos(hd); }
  function bankAt(st,hd){ var gs=gsAt(st,hd); return Math.atan(Math.pow(gs/st.tas,2)*T30)/DEG; }
  function drawGR(g,W,H,st,C,M){ var sT=!!st.st, y0=head(g,W,C,M,XW.capG,sT?XW.sturn:XW.point,{tag:G.ex});
    var iw=M.ph?0:W*0.3, b={x:M.pad,y:y0,w:W-2*M.pad-iw-(iw?M.pad:0),h:H-y0-M.pad-(M.ph?20:4)}, cx=b.x+b.w/2, cy=b.y+b.h/2, R=Math.min(b.w,b.h)*0.36;
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.fillStyle=K.mix(C.panel,C.hyd,0.06); g.fill(); g.restore(); streaks(g,b,PI/2,st.ws,st.t,C);
    /* wind blows to the right (+x): downwind = +x */ var u=(st.t*0.09)%1, psi, ax, ay, hdTrack;
    if(!sT){ dot(g,cx,cy,5,C.hyd); K.tx(g,XW.tree,cx,cy+M.sm+6,{c:C.hyd,s:M.sm});
      for(var k=0;k<48;k++){ var a1=k/48*PI2, a2=(k+1)/48*PI2, hd1=a1+PI/2, bk1=bankAt(st,hd1); ln(g,[[cx+Math.cos(a1)*R,cy+Math.sin(a1)*R],[cx+Math.cos(a2)*R,cy+Math.sin(a2)*R]],K.mix(C.hyd,C.power,cl((bk1-15)/25,0,1)),1.5+bk1*0.08); }
      psi=u*PI2; ax=cx+Math.cos(psi)*R; ay=cy+Math.sin(psi)*R; hdTrack=psi+PI/2; }
    else { ln(g,[[cx,b.y+4],[cx,b.y+b.h-4]],K.alpha(C.fuel,0.6),3,[8,4]); K.tx(g,XW.road,cx-8,b.y+b.h-M.sm-4,{c:C.fuel,s:M.sm,a:"right",mw:b.w*0.45});
      /* two half circles: the first on the downwind side, the second upwind */ var r2=Math.min(R*0.62,b.h*0.23);
      for(var k2=0;k2<48;k2++){ var f1=k2/48, f2=(k2+1)/48, p1=sPt(cx,cy,r2,f1), p2=sPt(cx,cy,r2,f2); ln(g,[p1,p2],K.mix(C.hyd,C.power,cl((bankAt(st,p1[2])-15)/25,0,1)),1.5+bankAt(st,p1[2])*0.08); }
      var q=sPt(cx,cy,r2,u); ax=q[0]; ay=q[1]; hdTrack=q[2]; st.ts=q[3]; }
    var bk=bankAt(st,hdTrack), gs=gsAt(st,hdTrack), cr=Math.asin(cl(st.ws*Math.sin(hdTrack)/st.tas,-1,1));
    /* heading: track direction in canvas (x right = downwind) + crab into the wind */ var trackAng=Math.atan2(Math.sin(hdTrack),Math.cos(hdTrack)), canvasHdg=trackAng/DEG+90+cr/DEG;
    K.top(g,ax,ay,Math.max(16,R*0.22),canvasHdg,C,{fill:C.accent});
    K.arrow(g,b.x+12,b.y+b.h-14,b.x+12+Math.min(60,10+st.ws*2),b.y+b.h-14,C.ctrl,2,7); K.tx(g,G.wind,b.x+12,b.y+b.h-14-M.sm,{c:C.ctrl,s:M.sm,a:"left"});
    if(iw){ var ix=W-M.pad-iw/2, iy=y0+iw*0.34, sp=iw*0.8; rear(g,ix,iy,sp,bk*(sT?(u<0.5?1:-1):1),C,{prop:st.t*20});
      K.tx(g,XW.bank+" · "+XW.now+" · "+nf(bk)+"°",ix,iy+sp*0.3+M.sm,{c:C.accent,s:M.sm,mw:iw});
      var yy=iy+sp*0.3+M.sm*3+8; [[XW.bankMax,nf(bankAt(st,0))+"°"],[XW.bankMin,nf(bankAt(st,PI))+"°"],[G.gs,nf(gs)+" kt"]].forEach(function(q2,i){ K.tx(g,q2[0],W-M.pad,yy+i*M.fs*2.3,{c:C.muted,s:M.sm,a:"right",mw:iw}); K.tx(g,q2[1],W-M.pad,yy+i*M.fs*2.3+M.fs*1.05,{c:i===0?C.power:i===1?C.hyd:C.ink,s:M.fs*1.1,w:700,a:"right",m:true}); });
      K.tx(g,XW.wingHide,W-M.pad,H-M.pad-M.sm*0.4,{c:C.muted,s:M.sm,a:"right",mw:iw}); }
    else chipRow(g,[{t:XW.bank+" · "+nf(bk)+"°",on:true},{t:G.gs+" · "+nf(gs)+" kt"}],W/2,H-M.pad-8,C,M);
  }
  /* S-turn point at fraction f (0..1) of two half circles across a road at x=cx (wind towards +x); returns [x,y,track angle from downwind, turn sign] */
  function sPt(cx,cy,r,f){ var y1=cy-2*r; if(f<0.5){ var al=f*2*PI; return [cx+r*Math.sin(al),y1+r-r*Math.cos(al),al,1]; }
    var be=(f-0.5)*2*PI; return [cx-r*Math.sin(be),y1+3*r-r*Math.cos(be),PI-be,-1]; }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){},
    calc:function(st){},
    step:function(st,dt){},
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(md2==="component") drawComp(g,W,H,st,C,M); else if(md2==="landing") drawLand(g,W,H,st,C,M); else drawGR(g,W,H,st,C,M); },
    ro:function(st){
      if(md2==="component"){ var c=comp(st), o=[[XW.ang,"<bdi>"+nf(Math.abs(c.th))+"°</bdi>"],[XW.xw,"<bdi>"+nf(Math.abs(c.x))+" kt</bdi> · "+(c.x>0.5?XW.fromR:c.x<-0.5?XW.fromL:"—")],[c.h>=0?XW.hw:XW.tw,"<bdi>"+nf(Math.abs(c.h))+" kt</bdi>"]];
        if(DX){ o.push([XW.demo,"<bdi>"+K.ft("wind.max_demo_xwind")+"</bdi>"]); o.push([G.state,Math.abs(c.x)<=DX?XW.below:XW.above]); } return o; }
      if(md2==="landing"){ var ca=crabA(st), o2=[[XW.method,st.nc?XW.noCor:st.wl?XW.wl:XW.crab],[XW.xwS,st.xw===0?"0 kt":"<bdi>"+(st.xw>0?"R ":"L ")+nf(Math.abs(st.xw))+" kt</bdi>"],[G.state,st.nc&&st.xw!==0?XW.drift:XW.onCL],[XW.ail,st.nc?"—":XW.intoW]];
        if(VAPP&&!st.wl&&!st.nc) o2.push([XW.crabA,"<bdi>"+nf(Math.abs(ca))+"°</bdi>"]); if(DX) o2.push([XW.demo,"<bdi>"+K.ft("wind.max_demo_xwind")+"</bdi> · "+XW.notLim]); return o2; }
      return [[st.st?XW.sturn:XW.point,G.ex],[XW.bankMax,"<bdi>"+nf(bankAt(st,0))+"°</bdi>"],[XW.bankMin,"<bdi>"+nf(bankAt(st,PI))+"°</bdi>"],[G.gs,"<bdi>"+nf(st.tas-st.ws)+"–"+nf(st.tas+st.ws)+" kt</bdi>"],[G.mean,XW.maxB]];
    }
  };
};

/* =====================================================================================================================
   airspace — P = {mode: classes|sua|vfrmin|rightofway|sectional}
   No altitudes, distances or visibilities (not verified): positions and limits are relative words only.
   ===================================================================================================================== */
var AS={capC:a("فئات المجال الجوي","Airspace classes"),capS:a("المجال الجوي للاستخدام الخاص","Special-use airspace"),capV:a("الحدود الدنيا للطيران بالرؤية","VFR minimums"),capR:a("حق الأسبقية","Right of way"),capM:a("قراءة الخريطة الجوية","Reading the sectional chart"),
 x:a("موقع الطائرة","Aircraft position"),alt:a("الارتفاع · نسبي","Altitude · relative"),cls:a("الفئة","Class"),clr:a("تصريح الدخول","Clearance"),radio:a("اتصال لاسلكي باتجاهين","Two-way radio contact"),
 xpdr:a("مرسل مجيب يبلغ الارتفاع","Transponder with altitude"),adsb:a("ADS-B Out","ADS-B Out"),need:a("يلزم","Required"),notN:a("لا يلزم","Not required"),ifr:a("بالأجهزة فقط","IFR only"),
 big:a("مطار كبير","Large airport"),med:a("مطار متوسط","Medium airport"),small:a("مطار ببرج","Towered airport"),unc:a("مطار بلا برج","Non-towered airport"),
 mA:a("فوق الجميع: طيران بالأجهزة فقط","Above everything: IFR only"),mB:a("تصريح صريح قبل الدخول","An explicit clearance before entering"),mC:a("اتصال لاسلكي قبل الدخول","Radio contact before entering"),
 mD:a("اتصال لاسلكي مع البرج قبل الدخول","Radio contact with the tower before entering"),mE:a("مراقب، ولا يلزم الطيار بالرؤية شيء خاص","Controlled; nothing special for VFR"),mG:a("غير مراقب","Uncontrolled"),
 shelf:a("رف: يبدأ فوق الأرض","Shelf: starts above the ground"),under:a("تحت الرف: خارج الفئة","Under the shelf: outside the class"),
 sel:a("نوع المنطقة","Area type"),notam:a("أظهر قيداً مؤقتاً","Show a temporary restriction"),
 pA:a("محظورة","Prohibited"),rA:a("مقيّدة","Restricted"),wA:a("تحذير","Warning"),moa:a("عمليات عسكرية","Military operations"),alA:a("تنبيه","Alert"),tfr:a("قيد مؤقت","Temporary restriction"),
 pM:a("الطيران فيها ممنوع","Flight is prohibited"),rM:a("أخطار غير مرئية: إذن عند نشاطها","Invisible hazards: permission when active"),wM:a("فوق البحر: تحذير بالخطر لا منع","Over the sea: a warning, not a ban"),
 moaM:a("يجوز بالرؤية، بحذر واسأل عن نشاطها","VFR allowed, with care; ask if active"),alM:a("تدريب كثيف: انتبه أكثر","Busy training: extra vigilance"),tfrM:a("يُعلن في النوتام: راجعه قبل كل رحلة","Published by NOTAM: check before every flight"),
 sea:a("البحر","Sea"),coast:a("الساحل","Coast"),hatchB:a("حدود زرقاء مخططة","Blue hatched border"),hatchM:a("حدود أرجوانية مخططة","Magenta hatched border"),
 vis:a("الرؤية · نسبي","Visibility · relative"),cd:a("بُعد الغيوم · نسبي","Distance from cloud · relative"),ceil:a("سقف منخفض","Low ceiling"),box:a("صندوق البعد عن الغيوم","The cloud-clearance box"),
 aboveC:a("فوق","Above"),belowC:a("تحت","Below"),horiz:a("أفقياً","Horizontally"),minVis:a("الحد الأدنى للرؤية","Minimum visibility"),okV:a("ضمن الحدود","Within the minimums"),badV:a("خارج الحدود","Outside the minimums"),
 visS:a("الرؤية","Visibility"),cloudS:a("البعد عن الغيوم","Cloud clearance"),enough:a("كافٍ","Enough"),tooClose:a("قريب جداً","Too close"),low:a("أقل من الحد","Below the minimum"),fromReg:a("الأرقام من اللوائح حسب الفئة والارتفاع","The numbers come from the rules by class and height"),
 scn:a("حالة الالتقاء","Encounter"),conv:a("متقاربتان","Converging"),head2:a("وجهاً لوجه","Head-on"),over:a("التجاوز","Overtaking"),land:a("الهبوط","Landing"),cat:a("الأولوية حسب النوع","Priority by category"),
 rConv:a("التي على اليمين لها الأسبقية","The aircraft on the right has right of way"),dConv:a("أنت تفسح: انحرف خلفها","You give way: pass behind it"),rHead:a("كلتاهما تنحرف إلى اليمين","Both alter course to the right"),
 rOver:a("المتجاوَزة لها الأسبقية","The aircraft being overtaken has right of way"),dOver:a("المتجاوِزة تمرّ من يمينها بهامش","The overtaker passes on the right, well clear"),
 rLand:a("الأخفض في الاقتراب النهائي لها الأسبقية","The lower aircraft on final has right of way"),dLand:a("لا تقطع أمامها","Do not cut in front"),
 rCat:a("المنكوبة أولاً، ثم الأقل قدرة على المناورة","Distress first, then the least manoeuvrable"),dCat:a("بالون ← شراعية ← منطاد ← طائرة","Balloon ← glider ← airship ← aeroplane"),
 you:a("أنت","You"),other:a("الأخرى","Other"),play:a("شغّل","Play"),hasR:a("لها الأسبقية","Has right of way"),give:a("تفسح","Gives way"),distress:a("المنكوبة","In distress"),
 balloon:a("بالون","Balloon"),glider:a("شراعية","Glider"),airship:a("منطاد","Airship"),plane:a("طائرة","Aeroplane"),
 sym:a("الرمز","Symbol"),s0:a("مطار ببرج","Towered airport"),s1:a("مطار بلا برج","Non-towered airport"),s2:a("محطة VOR ووردتها","VOR and its compass rose"),s3:a("عائق مرتفع","Tall obstacle"),
 s4:a("حدود الفئة B","Class B boundary"),s5:a("حدود الفئة C","Class C boundary"),s6:a("حدود الفئة D","Class D boundary"),s7:a("الفئة E من السطح","Class E from the surface"),s8:a("الفئة E فوق السطح","Class E above the surface"),
 d0:a("أزرق: برج مراقبة","Blue: control tower"),d1:a("أرجواني: لا برج","Magenta: no tower"),d2:a("الوردة موجهة إلى الشمال المغناطيسي","The rose points to magnetic north"),d3:a("الرقمان: فوق البحر وفوق الأرض","Two numbers: above sea level and above ground"),
 d4:a("خط أزرق متصل عريض","Wide solid blue line"),d5:a("خط أرجواني متصل","Solid magenta line"),d6:a("خط أزرق متقطع","Dashed blue line"),d7:a("خط أرجواني متقطع","Dashed magenta line"),d8:a("ظل أرجواني متدرج","Faded magenta shading"),
 legend:a("اقرأ مفتاح الرموز","Read the chart legend"),climb:a("أنت تؤجل: حافظ على ارتفاعك أو اصعد","You wait: hold height or climb")};
var CLS={}; ["A","B","C","D","E","G"].forEach(function(c){ CLS[c]=a("الفئة "+c,"Class "+c); });

LAB.airspace=function(P){
  P=P||{}; var md2=P.mode||"classes", BL="#2563EB", MG="#C026D3";
  var ctl=[], tog=[], pre=[], act=null, eq=[];
  var SUA=[AS.pA,AS.rA,AS.wA,AS.moa,AS.alA,AS.tfr], SUM=[AS.pM,AS.rM,AS.wM,AS.moaM,AS.alM,AS.tfrM], SC=[AS.conv,AS.head2,AS.over,AS.land,AS.cat], SY=[AS.s0,AS.s1,AS.s2,AS.s3,AS.s4,AS.s5,AS.s6,AS.s7,AS.s8], SD=[AS.d0,AS.d1,AS.d2,AS.d3,AS.d4,AS.d5,AS.d6,AS.d7,AS.d8];
  if(md2==="classes"){ ctl.push({k:"x",ar:AS.x,min:0,max:100,step:1,v:22,f:function(v){ return nf(v)+"%"; }},{k:"alt",ar:AS.alt,min:2,max:95,step:1,v:35,f:function(v){ return nf(v)+"%"; }});
    pre.push({ar:"B",set:{x:20,alt:20}},{ar:"D",set:{x:74,alt:10}},{ar:"G",set:{x:92,alt:5}}); eq=[AS.fromReg]; }
  else if(md2==="sua"){ ctl.push({k:"s",ar:AS.sel,min:0,max:5,step:1,v:0,f:function(v){ return SUA[v|0]; }}); tog.push({k:"tf",ar:AS.notam,v:false}); act={ar:G.next,fn:function(st){ st.s=(st.s+1)%6; if(st.s===5) st.tf=true; }}; eq=[AS.tfrM]; }
  else if(md2==="vfrmin"){ ctl.push({k:"vis",ar:AS.vis,min:0,max:100,step:5,v:80,f:function(v){ return nf(v)+"%"; }},{k:"cd",ar:AS.cd,min:0,max:100,step:5,v:70,f:function(v){ return nf(v)+"%"; }});
    tog.push({k:"ce",ar:AS.ceil,v:false}); eq=[AS.fromReg]; }
  else if(md2==="rightofway"){ ctl.push({k:"sc",ar:AS.scn,min:0,max:4,step:1,v:0,f:function(v){ return SC[v|0]; }}); act={ar:AS.play,fn:function(st){ st.ra=0; }}; eq=[AS.rCat]; }
  else { ctl.push({k:"i",ar:AS.sym,min:0,max:8,step:1,v:0,f:function(v){ return (v+1)+". "+SY[v|0]; }}); act={ar:G.next,fn:function(st){ st.i=(st.i+1)%9; }}; eq=[AS.legend]; }

  /* ---------------- classes ---------------- */
  function clsAt(x,y){ if(y>=85) return "A"; var dB=Math.abs(x-18); if(y<50&&(dB<6||(dB<12&&y>=15)||(dB<18&&y>=28))) return "B";
    var dC=Math.abs(x-52); if(y<28&&(dC<5||(dC<10&&y>=12))) return "C"; if(y<18&&Math.abs(x-74)<5) return "D"; if(y>=10) return "E"; return "G"; }
  var REQ={A:[1,1,1,1],B:[1,1,1,1],C:[0,1,1,1],D:[0,1,0,0],E:[0,0,0,0],G:[0,0,0,0]}, MEAN={A:AS.mA,B:AS.mB,C:AS.mC,D:AS.mD,E:AS.mE,G:AS.mG};
  function drawCls(g,W,H,st,C,M){ var c=clsAt(st.x,st.alt), y0=head(g,W,C,M,AS.capC,CLS[c]+" · "+MEAN[c],{line:c==="B"||c==="D"?BL:c==="C"||c==="E"?MG:C.line});
    var rw=M.ph?0:W*0.3, b={x:M.pad,y:y0,w:W-2*M.pad-rw-(rw?M.pad:0),h:H-y0-M.pad-(M.ph?20:M.sm+8)};
    function X(x){ return b.x+x/100*b.w; } function Y(y){ return b.y+b.h-y/100*b.h; }
    g.save(); g.fillStyle=K.mix(C.panel,C.ctrl,0.05); g.fillRect(b.x,b.y,b.w,b.h); g.restore();
    /* A */ g.save(); g.fillStyle=K.alpha(C.ink,0.08); g.fillRect(X(0),Y(100),b.w,Y(85)-Y(100)); g.restore(); K.tx(g,"A",X(50),(Y(100)+Y(85))/2,{c:C.muted,s:M.fs,w:700,m:true});
    /* E (faint magenta) from its floor */ g.save(); g.fillStyle=K.alpha(MG,0.05); g.fillRect(X(0),Y(85),b.w,Y(10)-Y(85)); g.restore(); ln(g,[[X(0),Y(10)],[X(100),Y(10)]],K.alpha(MG,0.35),1,[2,4]); K.tx(g,"E",X(36),Y(60),{c:MG,s:M.fs,w:700,m:true});
    K.tx(g,"G",X(90),Y(5),{c:C.muted,s:M.fs,w:700,m:true});
    function blk(x0,x1,y0b,y1,col,dash){ g.save(); g.fillStyle=K.alpha(col,0.16); g.fillRect(X(x0),Y(y1),X(x1)-X(x0),Y(y0b)-Y(y1)); g.strokeStyle=col; g.lineWidth=1.6; if(dash) g.setLineDash([5,4]); g.strokeRect(X(x0),Y(y1),X(x1)-X(x0),Y(y0b)-Y(y1)); g.restore(); }
    blk(0,36,28,50,BL); blk(6,30,15,28,BL); blk(12,24,0,15,BL); K.tx(g,"B",X(18),Y(40),{c:BL,s:M.fs*1.2,w:700,m:true});
    blk(42,62,12,28,MG); blk(47,57,0,12,MG); K.tx(g,"C",X(52),Y(21),{c:MG,s:M.fs*1.1,w:700,m:true});
    blk(69,79,0,18,BL,true); K.tx(g,"D",X(74),Y(11),{c:BL,s:M.fs,w:700,m:true});
    /* highlight the class the aircraft is in */ var pul=0.5+0.5*Math.sin(st.t*4);
    if(c==="B"){ g.save(); g.globalAlpha=0.15+0.15*pul; g.fillStyle=BL; g.fillRect(X(12),Y(15),X(24)-X(12),Y(0)-Y(15)); g.fillRect(X(6),Y(28),X(30)-X(6),Y(15)-Y(28)); g.fillRect(X(0),Y(50),X(36)-X(0),Y(28)-Y(50)); g.restore(); }
    if(c==="C"){ g.save(); g.globalAlpha=0.15+0.15*pul; g.fillStyle=MG; g.fillRect(X(47),Y(12),X(57)-X(47),Y(0)-Y(12)); g.fillRect(X(42),Y(28),X(62)-X(42),Y(12)-Y(28)); g.restore(); }
    if(c==="D"){ g.save(); g.globalAlpha=0.15+0.15*pul; g.fillStyle=BL; g.fillRect(X(69),Y(18),X(79)-X(69),Y(0)-Y(18)); g.restore(); }
    /* ground and airports */ ln(g,[[b.x,b.y+b.h],[b.x+b.w,b.y+b.h]],K.alpha(C.ink,0.5),2);
    [[18,AS.big,BL],[52,AS.med,MG],[74,AS.small,BL],[92,AS.unc,MG]].forEach(function(q,i){ var ax=X(q[0]); ln(g,[[ax-10,b.y+b.h-1],[ax+10,b.y+b.h-1]],q[2],3); if(i===2){ ln(g,[[ax+12,b.y+b.h],[ax+12,b.y+b.h-10]],C.ink,2); dot(g,ax+12,b.y+b.h-11,2.5,C.ink); }
      if(!M.ph) K.tx(g,q[1],ax,b.y+b.h+M.sm*0.8+3,{c:C.muted,s:M.sm,mw:b.w*0.2}); });
    var ax2=X(st.x), ay2=Y(st.alt); K.icon(g,ax2,ay2+Math.sin(st.t*2)*1.5,Math.max(26,b.w*0.08),0,C,{fill:C.accent,prop:true}); K.ping(g,ax2,ay2,9,st.t,C.accent);
    if(c==="E"&&st.alt<50&&Math.abs(st.x-18)<18&&Math.abs(st.x-18)>=6){ if(!M.ph) K.plate(g,AS.under,ax2,ay2+M.fs*1.6,C,{s:M.sm,c:BL,line:BL,box:[b.x,b.x+b.w]}); }
    if(rw){ var x2=W-M.pad, yy=y0+M.sm+4, rq=REQ[c], labs=[AS.clr,AS.radio,AS.xpdr,AS.adsb];
      K.tx(g,CLS[c],x2,yy,{c:C.ink,s:M.fs*1.3,w:700,a:"right"}); if(c==="A") K.tx(g,AS.ifr,x2,yy+M.fs*1.6,{c:C.power,s:M.sm,a:"right",mw:rw});
      for(var i=0;i<4;i++){ var y=yy+M.fs*3+i*M.fs*2.3, on=rq[i]&&c!=="A"; if(on) K.tick(g,W-M.pad-rw+8,y,5,C); else dot(g,W-M.pad-rw+8,y,3,K.surf(C,0.25)); K.tx(g,labs[i],x2,y,{c:on?C.ink:C.muted,s:M.sm,w:on?600:400,a:"right",mw:rw-24}); } }
    else chipRow(g,[{t:CLS[c],on:true},REQ[c][1]&&c!=="A"?{t:AS.radio}:null,REQ[c][0]&&c!=="A"?{t:AS.clr}:null],W/2,H-M.pad-8,C,M);
  }

  /* ---------------- special use ---------------- */
  var SA=[{x:-14,y:10,r:4,k:0},{x:6,y:-8,w:16,h:10,k:1},{x:28,y:4,w:10,h:24,k:2},{x:-24,y:-12,w:18,h:12,k:3},{x:-2,y:16,w:14,h:8,k:4},{x:12,y:10,r:5,k:5}];
  function hatch(g,x,y,w,h,col,C,circ){ var bw=Math.max(5,Math.min(w,h)*0.18); g.save(); g.beginPath();
    if(circ){ g.arc(x+w/2,y+h/2,w/2,0,PI2); g.arc(x+w/2,y+h/2,Math.max(1,w/2-bw),0,PI2,true); } else { g.rect(x,y,w,h); g.rect(x+bw,y+bw,Math.max(1,w-2*bw),Math.max(1,h-2*bw)); }
    g.clip("evenodd"); g.strokeStyle=col; g.lineWidth=1.2; for(var k=-h;k<w+h;k+=5){ g.beginPath(); g.moveTo(x+k,y+h); g.lineTo(x+k+h,y); g.stroke(); } g.restore();
    g.save(); g.strokeStyle=col; g.lineWidth=2; g.beginPath(); if(circ) g.arc(x+w/2,y+h/2,w/2,0,PI2); else g.rect(x,y,w,h); g.stroke(); g.restore(); }
  function drawSUA(g,W,H,st,C,M){ var s=st.s|0, y0=head(g,W,C,M,AS.capS,SUA[s]+" · "+SUM[s],{line:s===5?C.power:s>=3?MG:BL});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?4:4)}, sc=Math.min(b.w/76,b.h/40), cx=b.x+b.w/2, cy=b.y+b.h/2;
    function X(x){ return cx+x*sc; } function Y(y){ return cy-y*sc; }
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.clip(); g.fillStyle=K.mix(C.panel,C.hyd,0.05); g.fillRect(b.x,b.y,b.w,b.h); g.fillStyle=K.alpha(C.ctrl,0.14); g.fillRect(X(24),b.y,b.x+b.w-X(24),b.h); g.restore();
    ln(g,[[X(24),b.y],[X(24),b.y+b.h]],K.alpha(C.ctrl,0.5),1.5); if(!M.ph) K.tx(g,AS.sea,X(33),b.y+b.h-M.sm,{c:C.ctrl,s:M.sm});
    SA.forEach(function(q){ var on=q.k===s, col=q.k<=2?BL:q.k<=4?MG:C.power, al=on?1:0.45; if(q.k===5&&!st.tf) return;
      g.save(); g.globalAlpha=al*(q.k===5?cl(st.tfA,0,1):1);
      if(q.r){ if(q.k===5){ ring(g,X(q.x),Y(q.y),q.r*sc,col,2.2,[6,4]); g.fillStyle=K.alpha(col,0.1); g.beginPath(); g.arc(X(q.x),Y(q.y),q.r*sc,0,PI2); g.fill(); }
        else hatch(g,X(q.x)-q.r*sc,Y(q.y)-q.r*sc,q.r*sc*2,q.r*sc*2,K.alpha(col,on?0.8:0.5),C,true); }
      else hatch(g,X(q.x-q.w/2),Y(q.y+q.h/2),q.w*sc,q.h*sc,K.alpha(col,on?0.7:0.45),C);
      g.restore();
      var nm=["P-1","R-2","W-3","MOA","A-5","TFR"][q.k];
      if(on){ K.ping(g,X(q.x),Y(q.y),Math.max(10,(q.r||Math.min(q.w,q.h)/2)*sc*0.6),st.t,col); K.plate(g,nm,X(q.x),Y(q.y),C,{s:M.fs,w:700,m:true,c:col,line:col}); }
      else K.tx(g,nm,X(q.x),Y(q.y),{c:col,s:M.sm,w:700,m:true}); });
    /* a VFR aircraft crossing, routing around P and R */ var u=(st.t*0.06)%1, path=[[-36,-2],[-20,2],[-6,2],[0,4],[16,-2],[22,-18]], seg=path.length-1, f=u*seg, i=Math.floor(f), fr=f-i, p0=path[i], p1=path[Math.min(seg,i+1)];
    ln(g,path.map(function(p){ return [X(p[0]),Y(p[1])]; }),K.alpha(C.accent,0.4),1.4,[4,4]); K.top(g,X(lerp(p0[0],p1[0],fr)),Y(lerp(p0[1],p1[1],fr)),Math.max(14,sc*3.4),md(Math.atan2(p1[0]-p0[0],p1[1]-p0[1])/DEG,360),C,{fill:C.accent});
    if(!M.ph) K.plate(g,s<=2?AS.hatchB:s<=4?AS.hatchM:AS.tfr,b.x+b.w-6-60,b.y+M.sm+6,C,{s:M.sm,c:s<=2?BL:s<=4?MG:C.power,line:s<=2?BL:s<=4?MG:C.power,box:[b.x,b.x+b.w]});
  }

  /* ---------------- VFR minimums ---------------- */
  function vfrS(st){ var vOk=st.vis>=50, cOk=st.cd>=50&&!st.ce; return {vOk:vOk,cOk:cOk,ok:vOk&&cOk}; }
  function drawVFR(g,W,H,st,C,M){ var s=vfrS(st), y0=head(g,W,C,M,AS.capV,s.ok?AS.okV:AS.badV,{line:s.ok?C.hyd:C.power,c:s.ok?C.ink:C.power,tag:G.rel});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-M.sm-14}, cx=b.x+b.w*0.42, cy=b.y+b.h*(st.ce?0.62:0.55);
    skyBg(g,b.x,b.y,b.w,b.h,C,st,{gnd:M.fs*1.4});
    /* the box */ var bw=b.w*0.3, bhU=b.h*0.2, bhD=b.h*0.24; g.save(); g.strokeStyle=C.accent; g.lineWidth=1.6; g.setLineDash([6,4]); g.strokeRect(cx-bw,cy-bhU,bw*2,bhU+bhD); g.restore();
    K.icon(g,cx,cy,Math.min(b.w*0.16,70),0,C,{fill:C.accent,prop:true});
    K.arrow(g,cx,cy-M.fs,cx,cy-bhU+2,C.accent,1.4,6); K.tx(g,AS.aboveC,cx+6,cy-bhU*0.6,{c:C.accent,s:M.sm,a:"left"}); K.arrow(g,cx,cy+M.fs*0.9,cx,cy+bhD-2,C.accent,1.4,6); K.tx(g,AS.belowC,cx+6,cy+bhD*0.6,{c:C.accent,s:M.sm,a:"left"});
    K.arrow(g,cx+M.fs*3,cy,cx+bw-2,cy,C.accent,1.4,6); K.tx(g,AS.horiz,cx+bw*0.62,cy-M.sm,{c:C.accent,s:M.sm});
    /* cloud approaching from the right (cd small = close); with a low ceiling a layer sits on the box */ var cxC=cx+bw*(0.75+1.2*st.cd/100)+Math.sin(st.t*0.7)*3;
    cloud(g,cxC,cy-b.h*0.04,Math.min(b.h*0.12,40),K.alpha(C.ink,0.28)); if(st.ce){ g.save(); g.fillStyle=K.alpha(C.ink,0.22); g.fillRect(b.x,b.y,b.w,cy-bhU-b.y+bhU*0.4); g.restore(); K.tx(g,AS.ceil,b.x+b.w-6,b.y+M.sm+4,{c:C.ink,s:M.sm,a:"right"}); }
    /* haze closing in */ var hz=1-st.vis/100; if(hz>0.02){ g.save(); var gr=g.createRadialGradient(cx,cy,Math.max(4,b.w*0.5*(1-hz)),cx,cy,b.w*0.8); gr.addColorStop(0,K.alpha(C.panel,0)); gr.addColorStop(1,K.alpha(C.muted,0.85*hz+0.1)); g.fillStyle=gr; g.fillRect(b.x,b.y,b.w,b.h); g.restore(); }
    var mx=b.x+8, my=b.y+M.sm+8, mw2=b.w*(M.ph?0.34:0.26); meter(g,mx,my,mw2,st.vis/100,C,M,s.vOk?C.hyd:C.power,AS.visS,{mark:0.5,mc:C.ink,mw:90,lc:C.ink});
    if(!M.ph) K.tx(g,AS.minVis,mx+mw2*0.5,my+M.sm+6,{c:C.ink,s:M.sm});
    chipRow(g,[{t:AS.visS+" · "+(s.vOk?AS.enough:AS.low),c:s.vOk?C.hyd:C.power},{t:AS.cloudS+" · "+(s.cOk?AS.enough:AS.tooClose),c:s.cOk?C.hyd:C.power}],W/2,H-M.pad-8,C,M);
  }

  /* ---------------- right of way ---------------- */
  var RW=[{you:[[-34,4],[34,4]],oth:[[0,-22],[0,38]],give:"you",dd:11},{you:[[-34,0],[34,0]],oth:[[34,0],[-34,0]],give:"both",dd:7},{you:[[-36,2],[36,2]],oth:[[-12,2],[30,2]],give:"you",slow:true,dd:12}];
  function drawROW(g,W,H,st,C,M){ var sc2=st.sc|0, txt=[AS.rConv,AS.rHead,AS.rOver,AS.rLand,AS.rCat][sc2], y0=head(g,W,C,M,AS.capR,SC[sc2]+" · "+txt,{line:C.hyd});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?20:M.sm+12)}, sc=Math.min(b.w/80,b.h/46), cx=b.x+b.w/2, cy=b.y+b.h/2;
    function X(x){ return cx+x*sc; } function Y(y){ return cy-y*sc; }
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.fillStyle=K.mix(C.panel,C.ctrl,0.05); g.fill(); g.restore();
    if(sc2===4){ var items=[AS.distress,AS.balloon,AS.glider,AS.airship,AS.plane], n=items.length, gw=b.w/n;
      items.forEach(function(t,i){ var x=b.x+b.w-gw*(i+0.5), y=cy+Math.sin(st.t*1.5+i)*3, on=Math.floor(st.t*0.6)%n===i;
        if(i===0){ K.top(g,x,y,Math.min(gw*0.5,40),0,C,{fill:C.power}); for(var q=0;q<2;q++){ var f=(st.t*0.8+q/2)%1; ring(g,x,y,10+f*24,K.alpha(C.power,1-f),1.4); } }
        else if(i===1){ g.save(); g.fillStyle=K.mix(C.panel,C.fuel,0.6); g.beginPath(); g.arc(x,y-10,Math.min(gw*0.2,18),0,PI2); g.fill(); g.restore(); ln(g,[[x-6,y+6],[x+6,y+6]],C.ink,3); ln(g,[[x-8,y-2],[x-4,y+6]],C.ink,1); ln(g,[[x+8,y-2],[x+4,y+6]],C.ink,1); }
        else if(i===2){ ln(g,[[x-gw*0.35,y],[x+gw*0.35,y]],C.ink,2); ln(g,[[x,y-8],[x,y+14]],C.ink,2.5); ln(g,[[x-7,y+14],[x+7,y+14]],C.ink,2); }
        else if(i===3){ g.save(); g.fillStyle=K.mix(C.panel,C.struct,0.6); g.beginPath(); g.ellipse(x,y,Math.min(gw*0.35,34),11,0,0,PI2); g.fill(); g.restore(); }
        else K.top(g,x,y,Math.min(gw*0.5,40),0,C,{});
        K.tx(g,(i+1)+". "+t,x,Math.min(b.y+b.h-M.sm-6,cy+Math.max(34,gw*0.42)),{c:on?C.ink:C.muted,s:M.sm,w:on?700:400,mw:gw-4}); if(i<n-1) K.tx(g,"←",x-gw/2,cy,{c:C.muted,s:M.fs}); });
      return; }
    var u=(st.ra%8)/8, ev=cl((u-0.12)/0.25,0,1), L2=Math.max(22,sc*7);
    function clY(y){ return cl(y,b.y+M.sm+3,b.y+b.h-M.sm-3); }
    function plt(t,x,y,col){ K.plate(g,t,x,clY(y),C,{s:M.sm,c:col,line:col,box:[b.x+2,b.x+b.w-2]}); }
    if(sc2===3){ /* side view: runway at the left, both on final; the lower one ahead has right of way */
      var gy=Y(-14); ln(g,[[b.x+4,gy],[b.x+b.w-4,gy]],K.alpha(C.ink,0.4),1.5); ln(g,[[X(-34),gy],[X(-16),gy]],K.alpha(C.ink,0.75),5); K.tx(g,AS.land,X(-25),gy+M.sm+5,{c:C.muted,s:M.sm});
      var ox3=34-50*u, oy3=lerp(-2,-14,cl(u/0.85,0,1)), ev3=cl((u-0.3)/0.2,0,1), yx3=36-46*u, yy3=lerp(12,-14,u)*(1-ev3)+ev3*(12-26*0.3+14*cl(u-0.3,0,1));
      ln(g,[[X(36),Y(12)],[X(-16),Y(-14)]],K.alpha(C.accent,0.3),1.2,[4,4]); ln(g,[[X(34),Y(-2)],[X(-16),Y(-14)]],K.alpha(C.hyd,0.3),1.2,[4,4]);
      var Li=Math.max(28,sc*7); K.icon(g,X(ox3),Y(oy3),Li,-4,C,{fill:C.hyd,prop:true}); K.icon(g,X(yx3),Y(yy3),Li,ev3>0.5?5:-4,C,{fill:C.accent,prop:true});
      plt(AS.other+" · "+AS.hasR,X(ox3),Y(oy3)+Li*0.45+M.sm,C.hyd); plt(AS.you+" · "+AS.give,X(yx3),Y(yy3)-Li*0.4-M.sm,C.accent);
      if(!M.ph) K.tx(g,AS.dLand,W/2,H-M.pad-M.sm*0.5,{c:C.ink,s:M.sm,w:600,mw:W-2*M.pad}); return; }
    g.save(); g.beginPath(); g.rect(b.x,b.y,b.w,b.h); g.clip();
    var S=RW[sc2];
    function pos(p,uu){ uu=cl(uu,0,1); return [lerp(p[0][0],p[1][0],uu),lerp(p[0][1],p[1][1],uu)]; }
    var pyou=pos(S.you,S.slow?u*1.1:u), poth=pos(S.oth,S.slow?u*0.55:u), bump=ev*(1-cl((u-0.75)/0.2,0,1)), dvy=bump*S.dd, dvo=S.give==="both"?bump*S.dd:0;
    /* deviation to the right of each own track */ var dyy=S.you[1][0]-S.you[0][0], dyx=S.you[1][1]-S.you[0][1], Ly=Math.hypot(dyy,dyx), ry=[dyx/Ly,-dyy/Ly];
    var dox=S.oth[1][0]-S.oth[0][0], doy=S.oth[1][1]-S.oth[0][1], Lo=Math.hypot(dox,doy), ro2=[doy/Lo,-dox/Lo];
    var yx=pyou[0]+ry[0]*dvy, yy=pyou[1]+ry[1]*dvy, ox=poth[0]+ro2[0]*dvo, oy=poth[1]+ro2[1]*dvo;
    ln(g,S.you.map(function(p){ return [X(p[0]),Y(p[1])]; }),K.alpha(C.accent,0.35),1.2,[4,4]); ln(g,S.oth.map(function(p){ return [X(p[0]),Y(p[1])]; }),K.alpha(C.hyd,0.35),1.2,[4,4]);
    var turn=ev>0&&ev<1?35:(u>0.75&&u<0.95?-35:0), hy=md(Math.atan2(dyy,dyx)/DEG+turn,360), ho=md(Math.atan2(dox,doy)/DEG+(S.give==="both"?turn:0),360);
    K.top(g,X(yx),Y(yy),L2,hy,C,{fill:C.accent}); K.top(g,X(ox),Y(oy),L2,ho,C,{fill:C.hyd}); g.restore();
    plt(AS.you+" · "+AS.give,X(yx),Y(yy)+(Y(yy)>Y(oy)||sc2===2?1:-1)*(L2*0.7+M.sm),C.accent);
    plt(AS.other+" · "+(S.give==="both"?AS.give:AS.hasR),X(ox),Y(oy)+(Y(yy)>Y(oy)||sc2===2?-1:1)*(L2*0.7+M.sm),C.hyd);
    if(!M.ph) K.tx(g,[AS.dConv,AS.rHead,AS.dOver,AS.dLand][sc2],W/2,H-M.pad-M.sm*0.5,{c:C.ink,s:M.sm,w:600,mw:W-2*M.pad});
  }

  /* ---------------- sectional symbols ---------------- */
  var SP=[[-26,8],[-8,12],[10,6],[26,12],[-22,-8],[-4,-8],[14,-10],[28,-6],[0,0]];
  function symbol(g,i,x,y,s,C,M,t){ var w=Math.max(1.5,s*0.08);
    if(i===0||i===1){ var col=i===0?BL:MG; g.save(); g.fillStyle=col; g.beginPath(); g.arc(x,y,s*0.42,0,PI2); g.fill(); g.restore(); ln(g,[[x-s*0.28,y+s*0.18],[x+s*0.28,y-s*0.18]],"#FFFFFF",w*1.4); for(var k=0;k<4;k++){ var a2=k*PI/2; ln(g,[[x+Math.cos(a2)*s*0.42,y+Math.sin(a2)*s*0.42],[x+Math.cos(a2)*s*0.56,y+Math.sin(a2)*s*0.56]],col,w); } }
    else if(i===2){ ring(g,x,y,s*0.7,BL,1.2); for(var k2=0;k2<36;k2++){ var a3=k2*10*DEG, l=k2%9===0?s*0.18:s*0.08; ln(g,[[x+Math.sin(a3)*s*0.7,y-Math.cos(a3)*s*0.7],[x+Math.sin(a3)*(s*0.7-l),y-Math.cos(a3)*(s*0.7-l)]],BL,1); }
      g.save(); g.strokeStyle=BL; g.lineWidth=1.6; g.beginPath(); for(var h=0;h<6;h++){ var ha=h*PI/3; g.lineTo(x+Math.cos(ha)*s*0.16,y+Math.sin(ha)*s*0.16); } g.closePath(); g.stroke(); g.restore(); K.arrow(g,x,y-s*0.2,x,y-s*0.62,BL,1.4,5); }
    else if(i===3){ g.save(); g.strokeStyle=C.ink; g.lineWidth=w; g.beginPath(); g.moveTo(x-s*0.2,y+s*0.3); g.lineTo(x,y-s*0.35); g.lineTo(x+s*0.2,y+s*0.3); g.stroke(); g.restore(); dot(g,x,y+s*0.3,w,C.ink); }
    else if(i===4) ring(g,x,y,s*0.6,BL,w*2); else if(i===5) ring(g,x,y,s*0.6,MG,w*1.4); else if(i===6) ring(g,x,y,s*0.6,BL,w*1.3,[5,4]); else if(i===7) ring(g,x,y,s*0.6,MG,w*1.3,[5,4]);
    else { g.save(); var gr=g.createRadialGradient(x,y,s*0.3,x,y,s*0.7); gr.addColorStop(0,K.alpha(MG,0)); gr.addColorStop(0.8,K.alpha(MG,0.35)); gr.addColorStop(1,K.alpha(MG,0)); g.fillStyle=gr; g.beginPath(); g.arc(x,y,s*0.75,0,PI2); g.fill(); g.restore(); } }
  function drawSec(g,W,H,st,C,M){ var i=st.i|0, y0=head(g,W,C,M,AS.capM,SY[i],{line:i===1||i===5||i===7||i===8?MG:BL});
    var rw=M.ph?0:W*0.34, b={x:M.pad,y:y0,w:W-2*M.pad-rw-(rw?M.pad:0),h:H-y0-M.pad-(M.ph?20:4)}, sc=Math.min(b.w/68,b.h/30), cx=b.x+b.w/2, cy=b.y+b.h/2;
    function X(x){ return cx+x*sc; } function Y(y){ return cy-y*sc; }
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.fillStyle=K.mix(C.panel,C.fuel,0.06); g.fill(); g.restore();
    ln(g,[[b.x,Y(-14)],[X(-10),Y(-2)],[X(12),Y(-4)],[b.x+b.w,Y(10)]],K.alpha(C.ctrl,0.35),2);
    SP.forEach(function(p,k){ var on=k===i; g.save(); g.globalAlpha=on?1:0.35; symbol(g,k,X(p[0]),Y(p[1]),sc*(k>=4&&k<=8?7:5),C,M,st.t); g.restore(); if(on) K.ping(g,X(p[0]),Y(p[1]),sc*4,st.t,C.accent); });
    if(rw){ var mx=W-M.pad-rw/2, my=y0+rw*0.36, ms=rw*0.5; g.save(); g.fillStyle=K.mix(C.panel,C.fuel,0.06); g.beginPath(); g.arc(mx,my,rw*0.42,0,PI2); g.fill(); g.restore(); ring(g,mx,my,rw*0.42,C.accent,2);
      symbol(g,i,mx,my,ms,C,M,st.t); K.tx(g,SD[i],W-M.pad,my+rw*0.42+M.sm+8,{c:C.ink,s:M.sm,w:600,a:"right",mw:rw});
      K.dots(g,9,i,mx,H-M.pad-6,C,{gap:10}); }
    else chipRow(g,[{t:SD[i],on:true}],W/2,H-M.pad-8,C,M);
  }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.tfA=st.tf?1:0; st.ra=0; },
    calc:function(st){ if(md2==="sua") st.s=cl(Math.round(st.s),0,5); },
    step:function(st,dt){ st.tfA=ez(st.tfA,st.tf?1:0,dt,2); st.ra+=dt; st.bx=(st.bx||0)+dt*12; },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(md2==="classes") drawCls(g,W,H,st,C,M); else if(md2==="sua") drawSUA(g,W,H,st,C,M); else if(md2==="vfrmin") drawVFR(g,W,H,st,C,M); else if(md2==="rightofway") drawROW(g,W,H,st,C,M); else drawSec(g,W,H,st,C,M); },
    ro:function(st){
      if(md2==="classes"){ var c=clsAt(st.x,st.alt), r=REQ[c]; if(c==="A") return [[AS.cls,"A"],[G.mean,AS.mA]];
        return [[AS.cls,c],[G.mean,MEAN[c]],[AS.clr,r[0]?AS.need:AS.notN],[AS.radio,r[1]?AS.need:AS.notN],[AS.xpdr,r[2]?AS.need:AS.notN],[AS.adsb,r[3]?AS.need:AS.notN]]; }
      if(md2==="sua"){ var s=st.s|0; return [[AS.sel,SUA[s]],[G.mean,SUM[s]],[AS.tfr,st.tf?AS.tfrM:"—"]]; }
      if(md2==="vfrmin"){ var v=vfrS(st); return [[AS.visS,v.vOk?AS.enough:AS.low],[AS.cloudS,v.cOk?AS.enough:AS.tooClose],[G.state,v.ok?AS.okV:AS.badV],[G.mean,AS.fromReg]]; }
      if(md2==="rightofway"){ var k=st.sc|0; return [[AS.scn,SC[k]],[AS.hasR,[AS.rConv,AS.rHead,AS.rOver,AS.rLand,AS.rCat][k]],[G.act,[AS.dConv,AS.rHead,AS.dOver,AS.dLand,AS.dCat][k]]]; }
      var i=st.i|0; return [[AS.sym,SY[i]],[G.mean,SD[i]],[G.step,(i+1)+" / 9"]];
    }
  };
};

/* =====================================================================================================================
   weather — P = {topic: fronts|clouds|storm|metar|products}
   Cloud base ≈ (T − Td) / 2.5 × 1000 ft (rule of thumb, labelled). METAR and PIREP are the lessons' invented examples.
   ===================================================================================================================== */
var WX={capF:a("الكتل الهوائية والجبهات","Air masses and fronts"),capC:a("الغيوم والضباب ونقطة الندى","Clouds, fog and dew point"),capS:a("العاصفة الرعدية","The thunderstorm"),capM:a("فك رموز METAR","Decoding a METAR"),capP:a("منتجات الطقس على الخريطة","Weather products on the map"),
 kind:a("النوع","Type"),cold:a("جبهة باردة","Cold front"),warm:a("جبهة دافئة","Warm front"),stat:a("جبهة ثابتة","Stationary front"),occ:a("جبهة مسدودة","Occluded front"),sea:a("نسيم البحر نهاراً","Sea breeze by day"),land:a("نسيم البر ليلاً","Land breeze by night"),
 slope:a("انحدار الجبهة","Front slope"),steep:a("حاد وسريع","Steep and fast"),shallow:a("خفيف وبطيء","Shallow and slow"),none:a("لا يتحرك تقريباً","Hardly moving"),lifted:a("الدافئ مرفوع عن الأرض","Warm air lifted off the ground"),
 clouds:a("الغيوم","Clouds"),cu:a("ركامية وعواصف في شريط ضيق","Cumuliform and storms in a narrow band"),st2:a("طبقية تنخفض تدريجياً","Stratiform, lowering gradually"),both:a("طقس النوعين معاً","Weather of both types"),stay:a("طقس سيئ يبقى أياماً","Bad weather that stays for days"),
 rain:a("الهطول","Precipitation"),shw:a("زخات قصيرة","Short showers"),cont:a("مطر مستمر على مساحة واسعة","Steady rain over a wide area"),
 after:a("بعد العبور","After passage"),aC:a("تبرد وتتغير الريح بهبّات ويصفو الجو","Colder, gusty wind shift, clearing"),aW:a("تدفأ وتتغير الريح","Warmer, the wind shifts"),aS:a("لا عبور واضح","No clear passage"),aO:a("تتغير الريح والحرارة","Wind and temperature change"),
 why:a("السبب","Cause"),whyS:a("اليابسة تسخن أسرع من الماء","Land heats faster than water"),whyL:a("اليابسة تبرد أسرع من الماء","Land cools faster than water"),dir:a("الاتجاه","Direction"),dS:a("من البحر إلى اليابسة","From the sea to the land"),dL:a("من اليابسة إلى البحر","From the land to the sea"),
 coldA:a("هواء بارد","Cold air"),warmA:a("هواء دافئ","Warm air"),coolA:a("هواء أبرد","Cooler air"),mapS:a("رمز الخريطة","Map symbol"),station:a("محطة","Station"),seaW:a("بحر","Sea"),landW:a("يابسة","Land"),
 T:a("الحرارة","Temperature"),Td:a("نقطة الندى","Dew point"),spread:a("الفرق","Spread"),base:a("قاعدة الغيوم تقريباً","Approximate cloud base"),baseS:a("القاعدة تقريباً","Approx. base"),
 dry:a("جاف نسبياً","Relatively dry"),closing:a("الفرق يضيق: انتبه","The spread is closing: watch out"),sat:a("مشبع: ضباب أو غيم منخفض","Saturated: fog or low cloud"),fog:a("ضباب","Fog"),parcel:a("الهواء الصاعد يبرد","Rising air cools"),
 pNoon:a("ظهيرة صيف","Summer afternoon"),pEve:a("مساء رطب","Humid evening"),pFog:a("فجر صافٍ هادئ","Calm clear dawn"),eqC:a("القاعدة ≈ (T − Td) ÷ 2.5 × 1000 ft","Base ≈ (T − Td) ÷ 2.5 × 1000 ft"),approx:a("قاعدة تقريبية","A rule of thumb"),
 stage:a("المرحلة","Stage"),s0:a("الركام","Cumulus"),s1:a("الناضجة","Mature"),s2:a("التبدد","Dissipating"),drafts:a("التيارات","Drafts"),d0:a("صاعدة قوية","Strong updrafts"),d1:a("صاعدة وهابطة عنيفة","Violent up and down drafts"),d2:a("هابطة تسود","Downdrafts dominate"),
 haz:a("الخطر","Hazard"),h0:a("نمو سريع واضطراب","Rapid growth and turbulence"),h1:a("أخطر مرحلة: بَرَد وبرق وقص رياح","The most dangerous: hail, lightning, wind shear"),h2:a("تضعف لكنها لا تصبح آمنة","Weaker but still not safe"),
 mb:a("تيار هابط انفجاري","Microburst"),mbOn:a("أظهر تياراً هابطاً انفجارياً","Show a microburst"),mb1:a("ريح أمامية: تزيد السرعة وترتفع","Headwind: speed rises, you balloon"),mb2:a("هابط وريح خلفية: تفقد السرعة والارتفاع","Downdraft and tailwind: speed and height lost"),
 mbR:a("زيادة سرعة ثم فقدان سرعة وارتفاع","A speed gain, then speed and height lost"),avoid:a("ابتعد عنها كثيراً ولا تطر تحتها","Keep well away and never fly under it"),up2:a("صاعد","Updraft"),dn2:a("هابط","Downdraft"),anvil:a("السندان","Anvil"),gust:a("جبهة الهبّات","Gust front"),hail:a("بَرَد","Hail"),
 tok:a("المجموعة","Group"),mean:a("المعنى","Meaning"),val:a("القيمة","Value"),sample:a("مثال للشرح، ليس تقريراً حقيقياً","An example for teaching, not a real report"),
 m0:a("رصد جوي روتيني للمطار","Routine aerodrome weather report"),m1:a("رمز المطار من أربعة أحرف","Four-letter airport code"),m2:a("اليوم والساعة بالتوقيت العالمي","Day and time in UTC"),m3:a("الريح: الاتجاه والسرعة والهبّات","Wind: direction, speed and gusts"),
 m4:a("الرؤية السائدة","Prevailing visibility"),m5:a("مطر خفيف","Light rain"),m6:a("غبش","Mist"),m7:a("غيوم مكسورة: هذا هو السقف","Broken cloud: this is the ceiling"),m8:a("غيوم مطبقة","Overcast"),m9:a("الحرارة ونقطة الندى","Temperature and dew point"),
 m10:a("ضبط مقياس الارتفاع","Altimeter setting"),m11:a("ملاحظات: محطة آلية","Remarks: automated station"),fromT:a("من الشمال الحقيقي","From true north"),ceilW:a("السقف","Ceiling"),utc:a("بالتوقيت العالمي","UTC"),
 prod:a("المنتج","Product"),warns:a("يحذّر من","Warns of"),forW:a("لمن","For whom"),issued:a("يصدر","Issued"),light:a("الطائرات الخفيفة خاصة","Light aircraft especially"),all:a("كل الطائرات","All aircraft"),reg:a("بانتظام","Regularly"),need:a("عند الحاجة","When needed"),
 pS:a("AIRMET سييرا","AIRMET Sierra"),pT:a("AIRMET تانغو","AIRMET Tango"),pZ:a("AIRMET زولو","AIRMET Zulu"),pSG:a("SIGMET","SIGMET"),pC:a("SIGMET حملي","Convective SIGMET"),pP:a("تقرير طيار PIREP","Pilot report, PIREP"),
 wS:a("سقف منخفض ورؤية متدنية وحجب الجبال","Low ceilings, poor visibility, obscured mountains"),wT:a("اضطراب متوسط وريح سطحية قوية وقص رياح","Moderate turbulence, strong surface wind, wind shear"),wZ:a("جليد متوسط ومستوى التجمد","Moderate icing and the freezing level"),
 wSG:a("جليد أو اضطراب شديد، غبار، رماد بركاني","Severe icing or turbulence, dust, volcanic ash"),wC:a("عواصف رعدية وكل أخطارها","Thunderstorms and all their hazards"),wP:a("ما وجده طيار فعلاً في الجو","What a pilot actually found aloft"),
 uaR:a("UA عادي، UUA عاجل","UA routine, UUA urgent"),pilots:a("كل الطيارين","All pilots"),route:a("مسارك","Your route"),
 pk0:a("نوع التقرير","Report type"),pk1:a("الموقع من جهاز ملاحي","Position from a navaid"),pk2:a("الوقت","Time"),pk3:a("الارتفاع بمئات الأقدام","Altitude in hundreds of feet"),pk4:a("نوع الطائرة","Aircraft type"),pk5:a("الغيوم: القاعدة والقمة","Clouds: base and tops"),
 signs:a("علامات العبور: تتغير الريح والحرارة والضغط والغيوم","Signs of passage: wind, temperature, pressure and clouds change"),pk6:a("الحرارة: M تحت الصفر","Temperature: M below zero"),pk7:a("الاضطراب: خفيف","Turbulence: light"),pk8:a("الجليد: خفيف شفاف","Icing: light rime"),pk9:a("ملاحظات","Remarks")};

LAB.weather=function(P){
  P=P||{}; var tp=P.topic||"fronts";
  var ctl=[], tog=[], pre=[], act=null, eq=[];
  var FK=[WX.cold,WX.warm,WX.stat,WX.occ,WX.sea,WX.land], STG=[WX.s0,WX.s1,WX.s2], PR=[WX.pS,WX.pT,WX.pZ,WX.pSG,WX.pC,WX.pP];
  var MT=["METAR","ZZZZ","121150Z","27012G20KT","6SM","-RA","BR","BKN015","OVC030","18/15","A2990","RMK AO2"], MM=[WX.m0,WX.m1,WX.m2,WX.m3,WX.m4,WX.m5,WX.m6,WX.m7,WX.m8,WX.m9,WX.m10,WX.m11];
  function dec(i){ var t=MT[i], p; if(i===2) return t.slice(0,2)+" · "+t.slice(2,4)+":"+t.slice(4,6)+" UTC"; if(i===3) return t.slice(0,3)+"° · "+(+t.slice(3,5))+" kt"+" · G"+(+t.slice(6,8))+" kt";
    if(i===4) return parseInt(t,10)+" SM"; if(i===7||i===8) return t.slice(0,3)+" · "+nf(+t.slice(3)*100)+" ft AGL"; if(i===9){ p=t.split("/"); return p[0]+" °C / "+p[1]+" °C"; } if(i===10) return (+t.slice(1)/100).toFixed(2)+" inHg";
    return i===1?"ZZZZ":i===5?"-RA":i===6?"BR":i===11?"AO2":""; }
  var MV=MT.map(function(t,i){ return dec(i); }), TT=MT[9].split("/").map(Number), VIS=parseInt(MT[4],10), CEIL=+MT[7].slice(3)*100, ALT=(+MT[10].slice(1)/100).toFixed(2);
  var PT=["UA","/OV ZZZ270015","/TM 1430","/FL065","/TP","/SK BKN045-TOP060","/TA M02","/TB LGT","/IC LGT RIME","/RM NEAR RIDGE"], PK=[WX.pk0,WX.pk1,WX.pk2,WX.pk3,WX.pk4,WX.pk5,WX.pk6,WX.pk7,WX.pk8,WX.pk9];
  if(tp==="fronts"){ ctl.push({k:"k",ar:WX.kind,min:0,max:5,step:1,v:0,f:function(v){ return FK[v|0]; }}); act={ar:G.next,fn:function(st){ st.k=(st.k+1)%6; }}; eq=[WX.signs]; }
  else if(tp==="clouds"){ ctl.push({k:"T",ar:WX.T,min:-10,max:40,step:1,v:22,f:function(v){ return nf(v)+" °C"; }},{k:"Td",ar:WX.Td,min:-15,max:35,step:1,v:10,f:function(v){ return nf(v)+" °C"; }});
    pre.push({ar:WX.pNoon,set:{T:34,Td:8}},{ar:WX.pEve,set:{T:14,Td:11}},{ar:WX.pFog,set:{T:8,Td:8}}); eq=[WX.eqC,WX.approx]; }
  else if(tp==="storm"){ ctl.push({k:"s",ar:WX.stage,min:0,max:2,step:1,v:1,f:function(v){ return STG[v|0]; }}); tog.push({k:"mb",ar:WX.mbOn,v:false}); act={ar:G.next,fn:function(st){ st.s=(st.s+1)%3; }}; eq=[WX.avoid]; }
  else if(tp==="metar"){ ctl.push({k:"i",ar:WX.tok,min:0,max:11,step:1,v:3,f:function(v){ return MT[v|0]; }}); act={ar:G.next,fn:function(st){ st.i=(st.i+1)%12; }}; eq=[WX.sample]; }
  else { ctl.push({k:"k",ar:WX.prod,min:0,max:5,step:1,v:0,f:function(v){ return PR[v|0]; }}); act={ar:G.next,fn:function(st){ st.k=(st.k+1)%6; }}; eq=[WX.uaR]; }

  /* ================= fronts ================= */
  function frontSym(g,x0,y,x1,k,C){ var col=k===0?C.ctrl:k===1?C.power:k===3?C.gear:C.ctrl, n=Math.max(3,Math.floor((x1-x0)/20)), i;
    if(k===2){ ln(g,[[x0,y],[(x0+x1)/2,y]],C.ctrl,2.2); ln(g,[[(x0+x1)/2,y],[x1,y]],C.power,2.2); for(i=0;i<n;i++){ var sx=x0+(i+0.5)*(x1-x0)/n; ln(g,[[sx-3,y],[sx+3,y]],i%2?C.power:C.ctrl,2.2); } } else ln(g,[[x0,y],[x1,y]],col,2.2);
    for(i=0;i<n;i++){ var cx=x0+(i+0.5)*(x1-x0)/n, tri=k===0||(k>=2&&i%2===0), dn=k===2&&tri, c2=k===2?(tri?C.ctrl:C.power):col;
      g.save(); g.fillStyle=c2; g.beginPath(); if(tri){ g.moveTo(cx-5,y); g.lineTo(cx,y+(dn?7:-7)); g.lineTo(cx+5,y); } else g.arc(cx,y,4.5,PI,0); g.closePath(); g.fill(); g.restore(); } }
  function rainS(g,x0,x1,y0,y1,t,col,dens){ g.save(); g.strokeStyle=col; g.lineWidth=1; var n=Math.max(4,Math.floor((x1-x0)/(dens||9)));
    for(var i=0;i<n;i++){ var x=x0+(i+0.5)*(x1-x0)/n, ph=md(t*1.6+i*0.37,1), yy=y0+(y1-y0)*ph; g.beginPath(); g.moveTo(x,yy); g.lineTo(x-2,Math.min(y1,yy+8)); g.stroke(); } g.restore(); }
  function cbCloud(g,x,base,top,w,C,al,anv){ var col=K.mix(C.panel,C.ink,0.24), h=base-top, hw=w/2, bt=anv?top+h*0.16:top+hw*0.4, i, n=Math.max(4,Math.round((base-bt)/(hw*0.55)));
    g.save(); g.globalAlpha=al==null?1:al; g.beginPath(); g.rect(x-w*3,top-4,w*6+(anv||0),base-top+4); g.clip(); g.fillStyle=col;
    g.fillRect(x-hw*0.62,bt,hw*1.24,base-bt);
    for(i=0;i<n;i++){ var f=i/(n-1), yy=base-hw*0.3-(base-hw*0.3-bt)*f, r=hw*(0.52-0.14*f), j=Math.sin(i*2.3)*hw*0.08;
      dot(g,x-hw*0.42+j,yy,r,col); dot(g,x+hw*0.42-j,yy-r*0.25,r*0.95,col); }
    if(!anv) for(i=0;i<3;i++) dot(g,x+(i-1)*hw*0.4,bt+(i===1?-hw*0.12:0),hw*0.36,col);
    else { g.beginPath(); g.moveTo(x-hw*0.95,top+h*0.1); g.lineTo(x-hw*0.75,top); g.lineTo(x+hw+anv,top+h*0.012); g.lineTo(x+hw+anv*0.92,top+h*0.05); g.lineTo(x+hw*0.55,top+h*0.2); g.lineTo(x-hw*0.55,top+h*0.2); g.closePath(); g.fill(); }
    g.restore(); g.save(); g.globalAlpha=al==null?1:al; g.fillStyle=K.mix(C.panel,C.ink,0.34); g.fillRect(x-hw*0.92,base-Math.max(2,h*0.03),hw*1.84,Math.max(2,h*0.03)); g.restore(); }
  function along(g,pts,t,col,n,v){ var Ls=[0], i, tot; for(i=1;i<pts.length;i++) Ls.push(Ls[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])); tot=Ls[Ls.length-1];
    function at(d){ for(var j=1;j<pts.length;j++){ if(d<=Ls[j]){ var u=(d-Ls[j-1])/Math.max(1e-6,Ls[j]-Ls[j-1]); return [lerp(pts[j-1][0],pts[j][0],u),lerp(pts[j-1][1],pts[j][1],u)]; } } return pts[pts.length-1]; }
    for(i=0;i<n;i++){ var d=md(t*(v||40)+i*tot/n,tot), al=Math.min(1,Math.min(d,tot-d)/(tot*0.12)), a1=at(d), a2=at(Math.min(tot,d+16)); g.save(); g.globalAlpha=al; K.arrow(g,a1[0],a1[1],a2[0],a2[1],col,2.2,8); g.restore(); } }
  function stLayer(g,x0,x1,y,th,C,al){ var col=K.mix(C.panel,C.ink,0.2), n=Math.max(3,Math.round((x1-x0)/(th*1.1))); g.save(); g.globalAlpha=al==null?1:al; g.fillStyle=col; K.rr(g,x0,y-th*0.3,x1-x0,th*0.8,th*0.4); g.fill();
    for(var i=0;i<n;i++){ var xx=x0+th*0.5+(x1-x0-th)*i/Math.max(1,n-1); dot(g,xx,y-th*0.25,th*(0.42+0.12*Math.sin(i*1.9)),col); } g.restore(); }
  function drawFr(g,W,H,st,C,M){ var k=st.k|0, info=[WX.cu,WX.st2,WX.stay,WX.both,WX.whyS,WX.whyL][k], y0=head(g,W,C,M,WX.capF,FK[k]+" · "+info,{line:k===0?C.ctrl:k===1?C.power:k===3?C.gear:C.hyd});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad}, gy=b.y+b.h-M.fs*1.4, hh=gy-b.y;
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.clip(); g.fillStyle=K.mix(C.panel,C.ctrl,0.04); g.fillRect(b.x,b.y,b.w,b.h);
    if(k>=4){ /* sea / land breeze circulation */ var day=k===4, sx=b.x+b.w*0.45, wcol=day?C.ctrl:C.gear;
      g.fillStyle=K.mix(C.panel,C.ctrl,0.25); g.fillRect(b.x,gy,sx-b.x,b.y+b.h-gy); g.fillStyle=K.mix(C.panel,C.fuel,0.25); g.fillRect(sx,gy,b.x+b.w-sx,b.y+b.h-gy);
      K.tx(g,WX.seaW,b.x+(sx-b.x)/2,gy+M.fs*0.7,{c:C.ctrl,s:M.sm,w:600}); K.tx(g,WX.landW,sx+(b.x+b.w-sx)/2,gy+M.fs*0.7,{c:C.fuel,s:M.sm,w:600});
      if(day){ var sr=Math.min(18,hh*0.12); dot(g,b.x+b.w-sr*2.2,b.y+sr*1.8,sr,"#F5B83D"); for(var r=0;r<8;r++){ var aa=r*PI/4+st.t*0.3; ln(g,[[b.x+b.w-sr*2.2+Math.cos(aa)*sr*1.3,b.y+sr*1.8+Math.sin(aa)*sr*1.3],[b.x+b.w-sr*2.2+Math.cos(aa)*sr*1.7,b.y+sr*1.8+Math.sin(aa)*sr*1.7]],"#F5B83D",1.6); } }
      else { var mr=Math.min(14,hh*0.1), mx=b.x+b.w-mr*2.6, my=b.y+mr*2; dot(g,mx,my,mr,K.mix(C.panel,C.ink,0.55)); dot(g,mx+mr*0.45,my-mr*0.2,mr*0.85,K.mix(C.panel,C.ctrl,0.04)); }
      var ecx=b.x+b.w*0.47, ecy=gy-hh*0.37, erx=b.w*0.3, ery=hh*0.27, sg2=day?-1:1, N=48, loop=[];
      function ep(th){ return [ecx+erx*Math.cos(th),ecy+ery*Math.sin(th)]; }
      for(var e=0;e<=N;e++) loop.push(ep(PI/2+sg2*e*PI2/N));
      K.flow(g,loop,st.t,K.alpha(wcol,0.7),Math.max(2,M.lw*1.8),{dash:10,gap:8,v:30});
      for(var e2=0;e2<5;e2++){ var th=PI/2+sg2*md(st.t*0.08+e2/5,1)*PI2, p1=ep(th), p2=ep(th+sg2*0.16); K.arrow(g,p1[0],p1[1],p2[0],p2[1],wcol,2.4,9); }
      var risX=day?ecx+erx:ecx-erx; for(var q=0;q<4;q++){ var f=md(st.t*0.35+q/4,1); dot(g,risX+(q-1.5)*7,gy-4-(gy-ecy)*f,2.6,K.alpha(day?C.power:C.ctrl,1-f)); }
      if(day) cloud(g,ecx+erx,ecy-ery-hh*0.02,Math.min(22,hh*0.12),K.alpha(C.ink,0.25));
      K.plate(g,day?WX.dS:WX.dL,ecx,gy-M.fs*0.9,C,{s:M.sm,c:wcol,line:wcol,box:[b.x,b.x+b.w]});
      g.restore(); return; }
    var mv=k===2?0:1, fx=k===2?b.x+b.w*0.5:b.x+b.w*(0.22+md(st.t*0.025+0.12,0.56)), fade=k===2?1:cl(Math.min((fx-b.x-b.w*0.22)/(b.w*0.05),(b.x+b.w*0.78-fx)/(b.w*0.05)),0,1);
    var S=b.w, ww=k===1?0.62:k===2?0.45:0.1, bnd=[];
    g.globalAlpha=0.35+0.65*fade;
    if(k===0){ /* cold air wedge behind (left), steep nose */ bnd=[[fx,gy],[fx-S*0.03,gy-hh*0.18],[fx-S*0.09,gy-hh*0.45],[fx-S*0.2,gy-hh*0.8],[fx-S*0.3,b.y]];
      g.fillStyle=K.alpha(C.power,0.12); g.fillRect(b.x,b.y,b.w,gy-b.y); g.fillStyle=K.alpha(C.ctrl,0.24); g.beginPath(); g.moveTo(b.x-S,gy); bnd.forEach(function(p){ g.lineTo(p[0],p[1]); }); g.lineTo(b.x-S,b.y); g.closePath(); g.fill();
      ln(g,bnd,C.ctrl,2.2); rainS(g,fx-S*0.02,fx+S*0.07,gy-hh*0.22,gy,st.t,K.alpha(C.ctrl,0.8),6); cbCloud(g,fx+S*0.03,gy-hh*0.22,b.y+hh*0.06,Math.min(S*0.2,hh*0.6),C,0.95,S*0.12);
      K.arrow(g,fx-S*0.22,gy-hh*0.08,fx-S*0.06,gy-hh*0.08,C.ctrl,2.5,9); along(g,[[fx+S*0.16,gy-hh*0.1],[fx+S*0.03,gy-hh*0.2],[fx-S*0.02,gy-hh*0.6],[fx-S*0.06,gy-hh*0.85]],st.t,C.power,3,36);
      K.tx(g,WX.coldA,Math.max(b.x+M.pad+20,fx-S*0.25),gy-hh*0.25,{c:C.ctrl,s:M.sm,w:600}); K.tx(g,WX.warmA,Math.min(b.x+b.w-40,fx+S*0.22),gy-hh*0.45,{c:C.power,s:M.sm,w:600}); }
    else if(k===1||k===2){ /* warm air sliding up over cold air ahead (right), shallow */ bnd=[[fx,gy],[fx+S*0.15,gy-hh*0.12],[fx+S*0.35,gy-hh*0.3],[fx+S*0.62,gy-hh*0.55],[fx+S*0.9,gy-hh*0.82]];
      if(k===2) bnd=[[fx-S*0.08,gy],[fx+S*0.06,gy-hh*0.22],[fx+S*0.22,gy-hh*0.48],[fx+S*0.38,gy-hh*0.8]];
      var cA=k===2?C.ctrl:C.ctrl; g.fillStyle=K.alpha(C.power,0.12); g.fillRect(b.x,b.y,b.w,gy-b.y); g.fillStyle=K.alpha(cA,0.24); g.beginPath(); g.moveTo(b.x+b.w+S,gy); g.lineTo(bnd[0][0],bnd[0][1]); bnd.forEach(function(p){ g.lineTo(p[0],p[1]); }); g.lineTo(b.x+b.w+S,b.y); g.closePath(); g.fill();
      ln(g,bnd,k===2?C.hyd:C.power,2.2);
      var x0=bnd[0][0]; stLayer(g,x0-S*0.04,x0+S*0.26,gy-hh*0.22,hh*0.12,C,0.95); stLayer(g,x0+S*0.18,x0+S*0.46,gy-hh*0.42,hh*0.08,C,0.75); if(k===1){ ln(g,[[x0+S*0.42,gy-hh*0.72],[x0+S*0.7,gy-hh*0.78]],K.alpha(C.ink,0.35),1.5); ln(g,[[x0+S*0.5,gy-hh*0.8],[x0+S*0.78,gy-hh*0.86]],K.alpha(C.ink,0.3),1.2); }
      rainS(g,x0-S*0.02,x0+(k===1?S*0.26:S*0.2),gy-hh*0.16,gy,st.t,K.alpha(C.ctrl,0.75),8);
      along(g,[[x0-S*0.25,gy-hh*0.1],[x0-S*0.05,gy-hh*0.12]].concat(bnd.slice(1).map(function(p){ return [p[0]-S*0.02,p[1]-hh*0.07]; })),st.t,C.power,4,40);
      if(k===2){ K.arrow(g,x0-S*0.24,gy-hh*0.06,x0-S*0.14,gy-hh*0.06,C.power,2,8); K.arrow(g,x0+S*0.3,gy-hh*0.06,x0+S*0.2,gy-hh*0.06,C.ctrl,2,8); }
      else K.arrow(g,x0+S*0.2,gy-hh*0.06,x0+S*0.32,gy-hh*0.06,C.ctrl,2.2,8);
      K.tx(g,WX.warmA,Math.max(b.x+40,x0-S*0.2),gy-hh*0.4,{c:C.power,s:M.sm,w:600}); K.tx(g,WX.coldA,Math.min(b.x+b.w-40,x0+S*0.42),gy-hh*0.12,{c:C.ctrl,s:M.sm,w:600}); }
    else { /* occluded: cold behind, cooler ahead, warm air aloft */ var tipY=gy-hh*0.35;
      g.fillStyle=K.alpha(C.ctrl,0.14); g.fillRect(b.x,b.y,b.w,gy-b.y);
      g.fillStyle=K.alpha(C.power,0.2); g.beginPath(); g.moveTo(fx,tipY); g.lineTo(fx-S*0.16,b.y); g.lineTo(fx+S*0.5,b.y); g.closePath(); g.fill();
      g.fillStyle=K.alpha(C.ctrl,0.26); g.beginPath(); g.moveTo(b.x-S,gy); g.lineTo(fx,gy); g.lineTo(fx,tipY); g.lineTo(fx-S*0.16,b.y); g.lineTo(b.x-S,b.y); g.closePath(); g.fill();
      ln(g,[[fx,gy],[fx,tipY],[fx-S*0.16,b.y]],C.gear,2.2); ln(g,[[fx,tipY],[fx+S*0.5,b.y]],C.gear,1.6,[5,4]);
      stLayer(g,fx-S*0.05,fx+S*0.3,tipY+hh*0.02,hh*0.1,C,0.9); cbCloud(g,fx+S*0.04,tipY,b.y+hh*0.08,Math.min(S*0.2,hh*0.55),C,0.85,S*0.07); rainS(g,fx-S*0.04,fx+S*0.22,tipY+hh*0.06,gy,st.t,K.alpha(C.ctrl,0.75),8);
      K.arrow(g,fx-S*0.24,gy-hh*0.08,fx-S*0.08,gy-hh*0.08,C.ctrl,2.4,9);
      K.tx(g,WX.coldA,Math.max(b.x+40,fx-S*0.26),gy-hh*0.3,{c:C.ctrl,s:M.sm,w:600}); K.tx(g,WX.coolA,Math.min(b.x+b.w-40,fx+S*0.3),gy-hh*0.26,{c:C.ctrl,s:M.sm,w:600}); K.tx(g,WX.warmA,Math.min(b.x+b.w-40,fx+S*0.2),b.y+hh*0.14,{c:C.power,s:M.sm,w:600}); }
    g.globalAlpha=1;
    /* station with a windsock and a wind-shift compass */ var sx=b.x+b.w*0.62, passed=k===2?false:(fx>sx), wdBefore=k===1?135:225, wdAfter=k===1?225:315, wd=k===2?135:passed?wdAfter:wdBefore;
    ln(g,[[sx,gy],[sx,gy-hh*0.16]],C.ink,1.6); var sockA=(wd>180?1:-1), sw=8+4*Math.sin(st.t*3+(passed?1:0)*2); g.save(); g.fillStyle=C.power; g.beginPath(); g.moveTo(sx,gy-hh*0.16); g.lineTo(sx+sockA*sw*2,gy-hh*0.16+2); g.lineTo(sx+sockA*sw*2,gy-hh*0.16+6); g.lineTo(sx,gy-hh*0.16+8); g.closePath(); g.fill(); g.restore();
    if(!M.ph){ var cr=Math.min(16,hh*0.11), ccx=b.x+b.w-M.pad-cr-4, ccy=b.y+M.fs*1.9+cr+8; ln(g,[[ccx,ccy+cr+4],[sx+3,gy-hh*0.16]],K.alpha(C.ink,0.15),1,[2,3]); ring(g,ccx,ccy,cr,K.alpha(C.ink,0.5),1); K.tx(g,"N",ccx,ccy-cr-6,{c:C.muted,s:9,m:true});
      var wr=(wd+180)*DEG; K.arrow(g,ccx-Math.sin(wr)*cr*0.8,ccy+Math.cos(wr)*cr*0.8,ccx+Math.sin(wr)*cr*0.8,ccy-Math.cos(wr)*cr*0.8,passed?C.hyd:C.ink,1.8,6); }
    K.tx(g,WX.station,sx,gy+M.fs*0.75,{c:C.muted,s:M.sm});
    ln(g,[[b.x,gy],[b.x+b.w,gy]],K.alpha(C.ink,0.45),1.5);
    if(mv) K.arrow(g,b.x+b.w-M.pad-34,b.y+M.fs*0.9,b.x+b.w-M.pad-6,b.y+M.fs*0.9,C.ink,1.6,6);
    g.restore();
    /* map symbol inset */ if(!M.ph){ var ix=b.x+8, iy=b.y+M.sm+6; K.tx(g,WX.mapS,ix+100,iy,{c:C.muted,s:M.sm,a:"left"}); frontSym(g,ix,iy+1,ix+92,k,C); }
  }

  /* ================= clouds ================= */
  function cBase(st){ return Math.max(0,(st.T-st.Td))/2.5*1000; }
  function cState(st){ var s=st.T-st.Td; return s<1?WX.sat:s<5?WX.closing:WX.dry; }
  function drawCl(g,W,H,st,C,M){ var sp=st.T-st.Td, base=cBase(st), y0=head(g,W,C,M,WX.capC,cState(st),{line:sp<1?C.power:sp<5?C.fuel:C.hyd,c:sp<1?C.power:C.ink});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad}, tw2=M.ph?b.w*0.26:b.w*0.2, sc={x:b.x,y:b.y,w:b.w-tw2-M.pad,h:b.h};
    /* thermometers (right, RTL first) */ var tx0=b.x+b.w-tw2, tY=function(v){ return b.y+M.fs+ (b.h-M.fs*2.6)*(1-(v+15)/55); }, bh=b.h-M.fs*2.6;
    [[st.T,C.power,WX.T,tx0+tw2*0.72,"T"],[st.Td,C.ctrl,WX.Td,tx0+tw2*0.28,"Td"]].forEach(function(q){ var x=q[3]; g.save(); g.fillStyle=K.surf(C,0.1); K.rr(g,x-5,b.y+M.fs,10,bh,5); g.fill(); g.fillStyle=q[1]; K.rr(g,x-5,tY(q[0]),10,b.y+M.fs+bh-tY(q[0]),5); g.fill(); g.restore(); dot(g,x,b.y+M.fs+bh+5,8,q[1]);
      K.tx(g,nf(q[0])+"°",x,tY(q[0])-M.sm*0.9,{c:q[1],s:M.sm,w:700,m:true}); K.tx(g,q[4],x,b.y+b.h-2,{c:C.muted,s:M.sm,m:true}); });
    var bx2=tx0+tw2*0.5; if(sp>0.4){ ln(g,[[bx2-4,tY(st.T)],[bx2+4,tY(st.T)]],C.ink,1); ln(g,[[bx2,tY(st.T)],[bx2,tY(st.Td)]],C.ink,1); ln(g,[[bx2-4,tY(st.Td)],[bx2+4,tY(st.Td)]],C.ink,1); }
    /* scene */ var gy=sc.y+sc.h-M.fs*1.1, topV=Math.max(6000,Math.ceil(base*1.35/2000)*2000), Yh=function(h){ return gy-(gy-sc.y-M.fs*0.6)*Math.min(1,h/topV); };
    g.save(); g.fillStyle=K.mix(C.panel,C.ctrl,0.07); g.fillRect(sc.x,sc.y,sc.w,sc.h); g.fillStyle=K.surf(C,0.09); g.fillRect(sc.x,gy,sc.w,sc.y+sc.h-gy); g.restore(); var by=Yh(base), cxs=sc.x+sc.w*0.55;
    /* axis */ ln(g,[[sc.x+6,gy],[sc.x+6,Yh(topV)]],K.alpha(C.ink,0.4),1); for(var hft=0;hft<=topV;hft+=topV/4){ ln(g,[[sc.x+6,Yh(hft)],[sc.x+10,Yh(hft)]],K.alpha(C.ink,0.4),1); }
    K.tx(g,"ft AGL",sc.x+14,Yh(topV)+2,{c:C.muted,s:9,a:"left",m:true});
    /* rising parcels cool on the way up */ if(base>150){ for(var q=0;q<4;q++){ var f=md(st.t*0.25+q/4,1), py=gy-(gy-by)*f, px=cxs+(q-1.5)*sc.w*0.08+Math.sin(f*6+q)*4; dot(g,px,py,3.2,K.mix(C.power,C.ctrl,f),0.9); } }
    /* the cloud with a flat base */ if(base>150){ var cw=Math.min(sc.w*0.42,160), chh=Math.min(gy-sc.y,140)*0.45, top=Math.max(sc.y+4,by-chh); g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.18); g.beginPath(); g.rect(sc.x,sc.y,sc.w,by-sc.y+1); g.clip();
        cloud(g,cxs,by-chh*0.35,chh*0.55,K.mix(C.panel,C.ink,0.2)); cloud(g,cxs-cw*0.3,by-chh*0.2,chh*0.38,K.mix(C.panel,C.ink,0.16)); cloud(g,cxs+cw*0.32,by-chh*0.22,chh*0.4,K.mix(C.panel,C.ink,0.17)); g.restore(); }
    ln(g,[[sc.x+6,by],[sc.x+sc.w-4,by]],C.accent,1.4,[6,4]); K.plate(g,"≈ "+nf(Math.round(base/100)*100)+" ft",sc.x+sc.w-8-34,cl(by-M.sm-6,sc.y+M.sm,gy-M.sm),C,{s:M.sm,c:C.accent,line:C.accent,m:true,box:[sc.x,sc.x+sc.w]});
    /* fog when the spread closes */ var fo=cl(1-sp/3,0,1); if(fo>0){ g.save(); var gr=g.createLinearGradient(0,gy-sc.h*0.5,0,gy); gr.addColorStop(0,K.alpha(C.muted,0)); gr.addColorStop(1,K.alpha(C.muted,0.75*fo)); g.fillStyle=gr; g.fillRect(sc.x,gy-sc.h*0.5,sc.w,sc.h*0.5); g.restore();
      for(var k2=0;k2<3;k2++){ var fx2=sc.x+md(st.t*8*(k2+1)+k2*90,sc.w+80)-40; ln(g,[[fx2,gy-8-k2*7],[fx2+60,gy-8-k2*7]],K.alpha(C.ink,0.18*fo),3); } if(fo>0.6) K.plate(g,WX.fog,sc.x+sc.w*0.3,gy-M.fs,C,{s:M.sm,c:C.ink}); }
    if(!M.ph&&base>800) K.tx(g,WX.parcel,cxs+sc.w*0.14,(gy+by)/2,{c:C.muted,s:M.sm,a:"left",mw:sc.w*0.3});
  }

  /* ================= storm ================= */
  function drawSt(g,W,H,st,C,M){ var s=st.s|0, y0=head(g,W,C,M,WX.capS,STG[s]+" · "+[WX.h0,WX.h1,WX.h2][s],{line:s===1?C.power:s===0?C.fuel:C.ctrl});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?0:M.sm+8)}, gy=b.y+b.h-M.fs*0.9, hh=gy-b.y, cx=b.x+b.w*(st.mb?0.5:0.42), cw=Math.min(b.w*0.26,hh*0.9);
    skyBg(g,b.x,b.y,b.w,b.h,C,st,{gnd:M.fs*0.9,ti:0.05}); g.save(); g.beginPath(); g.rect(b.x,b.y,b.w,b.h); g.clip();
    var grow=s===0?0.55+0.12*Math.sin(st.t*0.8):s===1?1:0.8, top=gy-hh*0.96*grow, base=gy-hh*(st.mb?0.42:0.22);
    cbCloud(g,cx,base,top,cw*(s===2?0.85:1),C,s===2?0.7:0.95,s===0?0:cw*(s===1?0.9:1.1));
    /* drafts */ var uL=s<=1, dL=s>=1, ux=s===1?cx-cw*0.15:cx, dx=s===1?cx+cw*0.18:cx;
    if(uL) for(var i=0;i<2;i++){ var xx=ux+(i-0.5)*cw*0.14; K.flow(g,[[xx,st.mb?base:gy-2],[xx,base],[xx+3,top+hh*0.12]],st.t,K.alpha(C.power,0.9),2.2,{dash:9,gap:7,v:s===0?36:44}); }
    if(dL) for(var j=0;j<(s===2?3:2);j++){ var x2=dx+(j-0.5)*cw*0.14; K.flow(g,[[x2,top+hh*0.2],[x2,base],[x2,gy-2]],st.t,K.alpha(C.ctrl,0.9),2.2,{dash:9,gap:7,v:40}); }
    if(s>=1){ rainS(g,dx-cw*0.25,dx+cw*0.25,base,gy,st.t,K.alpha(C.ctrl,0.7),7); }
    if(s===1){ for(var hq=0;hq<4;hq++){ var f=md(st.t*0.7+hq*0.27,1); dot(g,cx+cw*0.55+hq*cw*0.12,top+hh*0.1+(gy-top-hh*0.1)*f,2.4,K.mix(C.panel,C.ink,0.6)); }
      if(md(st.t,2.4)<0.12){ ln(g,[[cx+cw*0.05,base],[cx-cw*0.05,base+hh*0.08],[cx+cw*0.06,base+hh*0.12],[cx-cw*0.08,gy]],"#FDE047",2.2); }
      /* gust front */ var gf=md(st.t*0.3,1); if(!st.mb){ K.arrow(g,dx+cw*0.3,gy-6,dx+cw*0.3+b.w*0.12*(0.4+gf),gy-6,C.ctrl,2,7); K.arrow(g,dx-cw*0.3,gy-6,dx-cw*0.3-b.w*0.08*(0.4+gf),gy-6,C.ctrl,2,7); } }
    /* labels */ if(!M.ph&&!st.mb){ if(uL) K.tx(g,WX.up2,ux-cw*0.2,gy-hh*0.12,{c:C.power,s:M.sm,w:600,a:"right"}); if(dL) K.tx(g,WX.dn2,dx+cw*0.2,gy-hh*0.12,{c:C.ctrl,s:M.sm,w:600,a:"left"});
    } if(!M.ph){ if(s>=1) K.tx(g,WX.anvil,cx+cw*0.9,top-M.sm*0.3+M.sm*1.6,{c:C.muted,s:M.sm,a:"left"}); if(s===1){ K.tx(g,WX.hail,cx+cw*0.95,base-hh*0.08,{c:C.muted,s:M.sm,a:"left"}); if(!st.mb) K.tx(g,WX.gust,dx+cw*0.35+b.w*0.06,gy-M.sm-6,{c:C.ctrl,s:M.sm,a:"left"}); } }
    /* microburst with an approaching aircraft (nose left, runway at the left) */ if(st.mb){ var mx=dx, mw=b.w*0.07, mtop=base;
      g.save(); g.fillStyle=K.alpha(C.ctrl,0.12); g.fillRect(mx-mw*0.6,mtop,mw*1.2,gy-mtop); g.restore(); [-1,1].forEach(function(sd){ for(var o=0;o<2;o++){ var w0=mw*(0.15+o*0.3); K.flow(g,[[mx+sd*w0,mtop+4],[mx+sd*w0,gy-hh*0.1-o*hh*0.04],[mx+sd*(w0+mw*0.4),gy-6-o*6],[mx+sd*(mw*3.2-o*mw*0.6),gy-6-o*6]],st.t,K.alpha(C.ctrl,0.9-o*0.25),2.2,{dash:9,gap:6,v:50}); } });
      [-1,1].forEach(function(sd){ var rx=mx+sd*mw*1.7, ry=gy-hh*0.1, rr=hh*0.06, a0=st.t*2.5*sd; g.save(); g.strokeStyle=K.alpha(C.ctrl,0.6); g.lineWidth=1.6; g.beginPath(); g.arc(rx,ry,rr,a0,a0+PI*1.4); g.stroke(); g.restore(); });
      var rx0=b.x+b.w*0.1, rx1=b.x+b.w*0.98; ln(g,[[rx0-b.w*0.06,gy],[rx0+b.w*0.03,gy]],K.alpha(C.ink,0.75),4);
      var u=md(st.t*0.09,1), ax=rx1-(rx1-rx0)*u, ny=gy-hh*0.34*(ax-rx0)/(rx1-rx0), dev=0, d=(ax-mx)/mw;
      if(d>0.4&&d<3.6) dev=-hh*0.07*Math.sin((d-0.4)/3.2*PI); if(d<0.6) dev+=hh*0.2*sm(0.6,-1.6,d);
      ln(g,[[rx1,gy-hh*0.34],[rx0,gy]],K.alpha(C.accent,0.35),1.2,[4,4]); var ay=Math.min(gy-6,ny+dev); K.icon(g,ax,ay,Math.max(26,b.w*0.06),dev>hh*0.02?-6:dev<-hh*0.02?4:-3,C,{fill:C.accent,prop:true});
      var ph=d>3.6?0:d>0.4?1:2; if(ph) K.plate(g,ph===1?WX.mb1:WX.mb2,cl(ax,b.x+70,b.x+b.w-70),Math.max(b.y+M.sm+4,ay-M.fs*1.8),C,{s:M.sm,c:ph===1?C.hyd:C.power,line:ph===1?C.hyd:C.power,box:[b.x,b.x+b.w]}); }
    g.restore();
    if(!M.ph){ var dw=b.w/3; STG.forEach(function(t,i){ var on=i===s, x=b.x+b.w-dw*(i+0.5); K.tx(g,(i+1)+". "+t,x,H-M.pad-M.sm*0.4,{c:on?C.ink:C.muted,s:M.sm,w:on?700:400}); if(on) ln(g,[[x-dw*0.3,H-M.pad-M.sm*1.3],[x+dw*0.3,H-M.pad-M.sm*1.3]],C.accent,2); }); }
  }

  /* ================= METAR ================= */
  function tokLayout(g,W,M,fs){ var x=W-M.pad, y=0, L=[], gap=fs*0.7, i, w; for(i=0;i<MT.length;i++){ w=K.tw(g,MT[i],fs,600,true)+8; L.push({w:w}); }
    /* left-to-right reading order for the Latin string */ var rows=[[]], rw=0, maxw=W-2*M.pad; for(i=0;i<MT.length;i++){ if(rw+L[i].w>maxw&&rows[rows.length-1].length){ rows.push([]); rw=0; } rows[rows.length-1].push(i); rw+=L[i].w+gap; }
    return {rows:rows,L:L,gap:gap}; }
  function pie(g,x,y,r,f,C){ ring(g,x,y,r,C.ink,1.4); if(f>0){ g.save(); g.fillStyle=C.ink; g.beginPath(); g.moveTo(x,y); g.arc(x,y,r,-PI/2,-PI/2+PI2*f); g.closePath(); g.fill(); g.restore(); } }
  function drawMt(g,W,H,st,C,M){ var i=st.i|0, y0=head(g,W,C,M,WX.capM,MT[i]+" · "+MM[i],{line:C.ctrl,tag:G.ex});
    var fs=M.ph?10:12, Lo=tokLayout(g,W,M,fs), rh=fs+10, y=y0+2;
    Lo.rows.forEach(function(r){ var tot=-Lo.gap; r.forEach(function(j){ tot+=Lo.L[j].w+Lo.gap; }); var x=W/2-tot/2;
      r.forEach(function(j){ var w=Lo.L[j].w, on=j===i, done=j<i; g.save(); g.fillStyle=on?K.alpha(C.accent,0.22):K.surf(C,done?0.08:0.04); K.rr(g,x,y,w,rh-4,5); g.fill(); if(on){ g.strokeStyle=C.accent; g.lineWidth=1.6; g.stroke(); } g.restore();
        K.tx(g,MT[j],x+w/2,y+(rh-4)/2,{c:on?C.ink:done?C.ink:C.muted,s:fs,w:on?700:500,m:true}); x+=w+Lo.gap; }); y+=rh; });
    var b={x:M.pad,y:y+4,w:W-2*M.pad,h:H-y-4-M.pad}, rw=M.ph?0:b.w*0.4, sc={x:b.x,y:b.y,w:b.w-rw-(rw?M.pad:0),h:b.h}, gy=sc.y+sc.h-M.fs*1.1;
    /* the sky picture builds as the groups are read */ skyBg(g,sc.x,sc.y,sc.w,sc.h,C,st,{gnd:M.fs*1.1,ti:0.06}); g.save(); g.beginPath(); g.rect(sc.x,sc.y,sc.w,sc.h); g.clip();
    var Yh=function(h){ return gy-(gy-sc.y-6)*h/3600; };
    if(i>=7){ var y15=Yh(CEIL); for(var c=0;c<6;c++){ if(c===2||c===5) continue; cloud(g,sc.x+sc.w*(0.1+c*0.17)+Math.sin(st.t*0.3+c)*3,y15-6,Math.min(16,sc.h*0.06),K.mix(C.panel,C.ink,0.22)); } if(i===7) ln(g,[[sc.x,y15],[sc.x+sc.w,y15]],C.accent,1.2,[5,4]); }
    if(i>=8){ var y30=Yh(+MT[8].slice(3)*100); g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.16); g.fillRect(sc.x,sc.y,sc.w,y30-sc.y); g.restore(); if(i===8) ln(g,[[sc.x,y30],[sc.x+sc.w,y30]],C.accent,1.2,[5,4]); }
    if(i>=5) rainS(g,sc.x+4,sc.x+sc.w-4,i>=7?Yh(CEIL):sc.y,gy,st.t*0.7,K.alpha(C.ctrl,0.5),16);
    if(i>=6){ g.save(); g.fillStyle=K.alpha(C.muted,0.22); g.fillRect(sc.x,gy-sc.h*0.18,sc.w,sc.h*0.18); g.restore(); }
    /* the airport and windsock */ var ax=sc.x+sc.w*0.5; ln(g,[[ax-sc.w*0.22,gy+M.fs*0.4],[ax+sc.w*0.22,gy+M.fs*0.4]],K.alpha(C.ink,0.6),4);
    if(i>=3){ var sx=ax+sc.w*0.3, gs=0.75+0.25*Math.max(0,Math.sin(st.t*1.3)); ln(g,[[sx,gy+2],[sx,gy-sc.h*0.18]],C.ink,1.6); g.save(); g.fillStyle=C.power; g.beginPath(); g.moveTo(sx,gy-sc.h*0.18); g.lineTo(sx+20*gs,gy-sc.h*0.18+2+(1-gs)*6); g.lineTo(sx+20*gs,gy-sc.h*0.18+6+(1-gs)*6); g.lineTo(sx,gy-sc.h*0.18+8); g.closePath(); g.fill(); g.restore();
      for(var q=0;q<3;q++){ var f=md(st.t*0.8+q/3,1); ln(g,[[sc.x+sc.w*f,gy-sc.h*(0.3+q*0.08)],[sc.x+sc.w*f+16,gy-sc.h*(0.3+q*0.08)]],K.alpha(C.ink,0.3),1.2); } }
    if(i===4){ for(var m=1;m<=VIS;m++){ var mx2=ax-sc.w*0.45+sc.w*0.15*m*0.9; ln(g,[[mx2,gy-3],[mx2,gy+3]],C.accent,1.4); } K.tx(g,MV[4],ax-sc.w*0.45+sc.w*0.15*VIS*0.9,gy-M.sm,{c:C.accent,s:M.sm,m:true}); }
    if(i===9){ [[TT[0],C.power,0.62],[TT[1],C.ctrl,0.72]].forEach(function(q){ var x=sc.x+sc.w*q[2], h=sc.h*0.4*(q[0]/20); g.save(); g.fillStyle=q[1]; K.rr(g,x-4,gy-6-h,8,h,4); g.fill(); g.restore(); dot(g,x,gy-4,6,q[1]); K.tx(g,q[0]+"°",x,gy-12-h,{c:q[1],s:M.sm,w:700,m:true}); }); }
    if(i===2){ var ccx=sc.x+sc.w*0.5, ccy=sc.y+sc.h*0.4, cr=Math.min(sc.h*0.25,40); g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.04); g.beginPath(); g.arc(ccx,ccy,cr,0,PI2); g.fill(); g.restore(); ring(g,ccx,ccy,cr,C.ink,1.6);
      for(var hh2=0;hh2<12;hh2++){ var aa=hh2*PI/6; ln(g,[[ccx+Math.sin(aa)*cr*0.85,ccy-Math.cos(aa)*cr*0.85],[ccx+Math.sin(aa)*cr,ccy-Math.cos(aa)*cr]],C.ink,1.2); }
      var ha=(11+50/60)/12*PI2, ma=50/60*PI2; ln(g,[[ccx,ccy],[ccx+Math.sin(ha)*cr*0.5,ccy-Math.cos(ha)*cr*0.5]],C.ink,2.4); ln(g,[[ccx,ccy],[ccx+Math.sin(ma)*cr*0.8,ccy-Math.cos(ma)*cr*0.8]],C.accent,1.8); K.tx(g,"UTC",ccx,ccy+cr*0.45,{c:C.muted,s:9,m:true}); }
    if(i===10){ var kx=sc.x+sc.w*0.5, ky=sc.y+sc.h*0.4; g.save(); g.fillStyle=K.surf(C,0.12); K.rr(g,kx-44,ky-14,88,28,6); g.fill(); g.restore(); K.tx(g,ALT,kx,ky,{c:C.ink,s:M.fs*1.2,w:700,m:true}); K.tx(g,"inHg",kx,ky+22,{c:C.muted,s:9,m:true}); }
    if(i<=1||i===11){ var px=sc.x+sc.w*0.5, py=sc.y+sc.h*0.38; g.save(); g.fillStyle=C.ctrl; g.beginPath(); g.arc(px,py,14,0,PI2); g.fill(); g.restore(); ln(g,[[px-9,py+6],[px+9,py-6]],"#FFFFFF",3); K.tx(g,i===11?"AO2":"ZZZZ",px,py+26,{c:C.ink,s:M.sm,w:700,m:true}); if(i===11){ ln(g,[[px+30,py+14],[px+30,py-10]],C.ink,1.4); dot(g,px+30,py-12,4,C.hyd); } }
    if(i===7||i===8){ pie(g,sc.x+20,i===7?Yh(CEIL)-22:Yh(+MT[8].slice(3)*100)+22,10,i===7?0.75:1,C); }
    g.restore();
    if(rw){ var x2=W-M.pad, yy=b.y+M.fs*0.8; K.tx(g,MT[i],x2,yy,{c:C.accent,s:M.fs*1.4,w:700,a:"right",m:true}); K.tx(g,MM[i],x2,yy+M.fs*1.9,{c:C.ink,s:M.fs,w:600,a:"right",mw:rw});
      if(MV[i]) K.tx(g,MV[i],x2,yy+M.fs*3.6,{c:C.muted,s:M.sm,a:"right",m:true,mw:rw}); if(i===7) K.tx(g,WX.ceilW+" · "+nf(CEIL)+" ft",x2,yy+M.fs*5.2,{c:C.accent,s:M.sm,a:"right",mw:rw});
      if(i===9) K.tx(g,WX.baseS+" · "+nf((TT[0]-TT[1])/2.5*1000)+" ft",x2,yy+M.fs*5.2,{c:C.accent,s:M.sm,a:"right",mw:rw});
      K.dots(g,12,i,x2-rw/2,b.y+b.h-6,C,{gap:Math.min(14,rw/13)}); }
    else chipRow(g,[{t:MM[i],on:true}],W/2,b.y+b.h-10,C,M);
  }

  /* ================= products ================= */
  var AR2=[{k:0,pts:[[-36,6],[-18,14],[-12,2],[-28,-6]],c:"ctrl",t:"IFR"},{k:1,pts:[[-14,-4],[4,-2],[8,-14],[-10,-16]],c:"fuel",t:"TURB"},{k:2,pts:[[2,16],[22,18],[26,6],[6,4]],c:"sys",t:"ICE"},
    {k:3,pts:[[28,-2],[38,0],[38,-14],[26,-12]],c:"power",t:"SEV"}];
  function drawPr(g,W,H,st,C,M){ var k=st.k|0, WR=[WX.wS,WX.wT,WX.wZ,WX.wSG,WX.wC,WX.wP], y0=head(g,W,C,M,WX.capP,PR[k]+" · "+WR[k],{line:k>=3&&k<5?C.power:k===5?C.hyd:[C.ctrl,C.fuel,C.sys][k]});
    var pb=k===5?(M.ph?40:48):0, b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-pb}, sc=Math.min(b.w/84,b.h/40), cx=b.x+b.w/2, cy=b.y+b.h/2;
    function X(x){ return cx+x*sc; } function Y(y){ return cy-y*sc; }
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.clip(); g.fillStyle=K.mix(C.panel,C.fuel,0.06); g.fillRect(b.x,b.y,b.w,b.h);
    /* ridge */ ln(g,[[X(-40),Y(-2)],[X(-34),Y(4)],[X(-30),Y(0)],[X(-24),Y(8)],[X(-20),Y(2)],[X(-14),Y(6)]],K.alpha(C.struct,0.8),2);
    AR2.forEach(function(q){ var on=q.k===k, col=C[q.c]; g.save(); g.globalAlpha=on?1:0.35; g.beginPath(); q.pts.forEach(function(p,i){ if(i) g.lineTo(X(p[0]),Y(p[1])); else g.moveTo(X(p[0]),Y(p[1])); }); g.closePath();
      g.fillStyle=K.alpha(col,on?0.22:0.12); g.fill(); g.strokeStyle=col; g.lineWidth=on?2.4:1.4; g.setLineDash(q.k===3?[]:[6,4]); g.stroke(); g.restore();
      var c0=q.pts.reduce(function(s,p){ return [s[0]+p[0]/4,s[1]+p[1]/4]; },[0,0]); if(on){ K.ping(g,X(c0[0]),Y(c0[1]),sc*4,st.t,col); K.plate(g,q.t,X(c0[0]),Y(c0[1]),C,{s:M.fs,w:700,m:true,c:col,line:col}); } else K.tx(g,q.t,X(c0[0]),Y(c0[1]),{c:col,s:M.sm,w:700,m:true}); });
    /* convective line */ var on4=k===4; g.save(); g.globalAlpha=on4?1:0.35; ln(g,[[X(10),Y(-18)],[X(16),Y(-6)],[X(20),Y(4)]],C.power,on4?2.4:1.4); for(var c=0;c<3;c++){ var p=[[10,-18],[16,-6],[20,4]][c], fl=on4&&md(st.t*1.3+c*0.4,1.6)<0.15;
      cloud(g,X(p[0]),Y(p[1]),sc*1.6,K.mix(C.panel,C.ink,0.3)); K.tx(g,"TS",X(p[0])+sc*3.2+2,Y(p[1]),{c:C.power,s:M.sm,w:700,m:true,a:"left"}); if(fl) ln(g,[[X(p[0]),Y(p[1])+3],[X(p[0])-3,Y(p[1])+9],[X(p[0])+2,Y(p[1])+11],[X(p[0])-2,Y(p[1])+17]],"#FDE047",2); } g.restore();
    /* PIREPs */ [[-22,-12,0],[33,12,1],[-4,8,0]].forEach(function(q){ var on=k===5, col=q[2]?C.power:C.hyd; g.save(); g.globalAlpha=on?1:0.4; g.fillStyle=col; g.beginPath(); g.moveTo(X(q[0]),Y(q[1])-7); g.lineTo(X(q[0])-6,Y(q[1])+5); g.lineTo(X(q[0])+6,Y(q[1])+5); g.closePath(); g.fill(); g.restore();
      K.tx(g,q[2]?"UUA":"UA",X(q[0]),Y(q[1])+13,{c:col,s:9,w:700,m:true}); if(on) K.ping(g,X(q[0]),Y(q[1]),10,st.t+40+q[0]*0.05,col); });
    /* the route and an aircraft flying it */ var A=[-40,-2], B=[40,8], u=md(st.t*0.05,1); ln(g,[[X(A[0]),Y(A[1])],[X(B[0]),Y(B[1])]],K.alpha(C.accent,0.5),1.6,[6,5]); dot(g,X(A[0]),Y(A[1]),4,C.accent); dot(g,X(B[0]),Y(B[1]),4,C.accent);
    K.top(g,X(lerp(A[0],B[0],u)),Y(lerp(A[1],B[1],u)),Math.max(16,sc*3.6),md(Math.atan2(B[0]-A[0],B[1]-A[1])/DEG,360),C,{fill:C.accent}); if(!M.ph) K.tx(g,WX.route,X(-34),Y(-5),{c:C.accent,s:M.sm});
    g.restore();
    if(k===5){ var fs=M.ph?9.5:11, x=W-M.pad, y=b.y+b.h+6, cur=Math.floor(st.t*0.7)%PT.length, xs=[], tot=0; PT.forEach(function(t){ var w=K.tw(g,t,fs,600,true)+6; xs.push(w); tot+=w; });
      var rows=tot>W-2*M.pad?2:1, per=Math.ceil(PT.length/rows), lx, ly; for(var r=0;r<rows;r++){ var seg=PT.slice(r*per,(r+1)*per), sw=0; seg.forEach(function(t,j){ sw+=xs[r*per+j]; }); lx=W/2-sw/2; ly=y+r*(fs+6)+fs*0.6;
        seg.forEach(function(t,j){ var id=r*per+j, on=id===cur; if(on){ g.save(); g.fillStyle=K.alpha(C.hyd,0.22); K.rr(g,lx,ly-fs*0.7,xs[id]-2,fs*1.4,4); g.fill(); g.restore(); } K.tx(g,t,lx+xs[id]/2,ly,{c:on?C.ink:C.muted,s:fs,w:on?700:500,m:true}); lx+=xs[id]; }); }
      K.tx(g,PK[cur],W/2,y+rows*(fs+6)+fs*0.5+2,{c:C.hyd,s:M.sm,w:600}); }
  }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.bx=0; },
    calc:function(st){ if(tp==="clouds"&&st.Td>st.T) st.Td=st.T; },
    step:function(st,dt){ st.bx=(st.bx||0)+dt*(tp==="clouds"?6:10); },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(tp==="fronts") drawFr(g,W,H,st,C,M); else if(tp==="clouds") drawCl(g,W,H,st,C,M); else if(tp==="storm") drawSt(g,W,H,st,C,M); else if(tp==="metar") drawMt(g,W,H,st,C,M); else drawPr(g,W,H,st,C,M); },
    ro:function(st){
      if(tp==="fronts"){ var k=st.k|0; if(k>=4) return [[WX.kind,FK[k]],[WX.why,k===4?WX.whyS:WX.whyL],[WX.dir,k===4?WX.dS:WX.dL]];
        return [[WX.kind,FK[k]],[WX.slope,[WX.steep,WX.shallow,WX.none,WX.lifted][k]],[WX.clouds,[WX.cu,WX.st2,WX.stay,WX.both][k]],[WX.rain,[WX.shw,WX.cont,WX.cont,WX.cont][k]],[WX.after,[WX.aC,WX.aW,WX.aS,WX.aO][k]]]; }
      if(tp==="clouds"){ var sp=st.T-st.Td; return [[WX.T,nf(st.T)+" °C"],[WX.Td,nf(st.Td)+" °C"],[WX.spread,nf(sp)+" °C"],[WX.base,"≈ "+nf(Math.round(cBase(st)/100)*100)+" ft AGL"],[G.state,cState(st)]]; }
      if(tp==="storm"){ var s=st.s|0, r=[[WX.stage,STG[s]],[WX.drafts,[WX.d0,WX.d1,WX.d2][s]],[WX.haz,[WX.h0,WX.h1,WX.h2][s]],[G.act,WX.avoid]]; if(st.mb) r.push([WX.mb,WX.mbR]); return r; }
      if(tp==="metar"){ var i=st.i|0; return [[WX.tok,MT[i]],[WX.mean,MM[i]],[WX.val,MV[i]||"—"],[G.step,(i+1)+" / 12"]]; }
      var k2=st.k|0; return [[WX.prod,PR[k2]],[WX.warns,[WX.wS,WX.wT,WX.wZ,WX.wSG,WX.wC,WX.wP][k2]],[WX.forW,k2<3?WX.light:k2<5?WX.all:WX.pilots],[WX.issued,k2<3?WX.reg:WX.need]];
    }
  };
};

/* =====================================================================================================================
   takeoff — P = {mode: da|roll|normal|soft|short}
   PA = elev + (29.92 − QNH)·1000; ISA = 15 − 2·PA/1000; DA ≈ PA + 120·(OAT − ISA); σ = (1 − 6.8756e−6·DA)^4.2559.
   Relative distance D/D0 ≈ (W/W0)² / σ × (1 − h)², h = headwind as a fraction of lift-off speed. Handbook tables are not shown.
   ===================================================================================================================== */
var TK={capD:a("الارتفاع الكثافي","Density altitude"),capR:a("مسافة الإقلاع النسبية","Relative takeoff distance"),capN:a("الإقلاع والصعود العادي","Normal takeoff and climb"),capS:a("الإقلاع من أرض لينة","Soft-field takeoff"),capH:a("الإقلاع من مدرج قصير","Short-field takeoff"),
 elev:a("ارتفاع المطار","Field elevation"),oat:a("الحرارة","Temperature"),qnh:a("ضغط الضبط","Altimeter setting"),pa:a("الارتفاع الضغطي","Pressure altitude"),isa:a("حرارة الجو القياسي","ISA temperature"),da:a("الارتفاع الكثافي","Density altitude"),
 sig:a("كثافة الهواء","Air density"),thin:a("هواء رقيق: أداء أضعف","Thin air: weaker performance"),thick:a("هواء كثيف: أداء أفضل","Dense air: better performance"),dist:a("مسافة الإقلاع · نسبي","Takeoff distance · relative"),
 pow:a("قدرة المحرك","Engine power"),thr:a("دفع المروحة","Propeller thrust"),lift:a("رفع الجناح","Wing lift"),allLess:a("كلها تقل مع الكثافة","All fall with density"),ground:a("المطار","The field"),hot:a("يوم حار","Hot day"),cold:a("يوم بارد","Cold day"),high:a("مطار مرتفع","High field"),
 vxvy:a("سرعتا الصعود","Climb speeds"),noPow:a("الصيغة لا تحسب نقص قدرة المحرك، فالأثر الحقيقي أكبر","The formula leaves out the engine's power loss, so the real effect is larger"),
 W:a("الوزن","Weight"),hw:a("الريح الأمامية · % من سرعة الإقلاع","Headwind · % of lift-off speed"),grass:a("مدرج عشبي","Grass runway"),ref:a("المرجع: أقصى وزن، سطح البحر، بلا ريح","Reference: max weight, sea level, no wind"),
 fW:a("أثر الوزن","Weight factor"),fD:a("أثر الكثافة","Density factor"),fH:a("أثر الريح","Wind factor"),surf:a("السطح","Surface"),paved:a("مرصوف","Paved"),grassL:a("أطول: النسبة من POH","Longer: the ratio is in the POH"),
 rel:a("المسافة النسبية","Relative distance"),pohX:a("زيادة العشب من POH","Grass increase from the POH"),runway:a("المدرج · مثال","Runway · example"),over:a("المسافة تتجاوز المدرج: لا تقلع","The distance exceeds the runway: do not take off"),abort:a("نقطة الإلغاء","Abort point"),
 ph:a("المرحلة","Phase"),flaps:a("القلابات","Flaps"),spd:a("السرعة","Speed"),todo:a("ماذا تفعل","What to do"),poh:a("حسب POH","Per the POH"),rpm:a("الدورات بكامل الخانق","Full-throttle RPM"),
 obst:a("عائق","Obstacle"),ge:a("التأثير الأرضي","Ground effect"),rr:a("دواسة يمين","Right rudder"),yoke:a("المقود مسحوب","Yoke held back"),brakes:a("الفرامل مضغوطة","Brakes held"),
 n0:a("الاصطفاف","Line-up"),n1:a("القدرة الكاملة","Full power"),n2:a("درج الإقلاع","Takeoff roll"),n3:a("رفع الأنف","Rotation"),n4:a("الصعود","Climb"),n5:a("الصعود في الطريق","Cruise climb"),
 nd0:a("على خط المنتصف، القلابات حسب POH","On the centreline, flaps per the POH"),nd1:a("ادفع الخانق بسلاسة وافحص الدورات والمؤشرات","Smooth full throttle, check RPM and gauges"),nd2:a("دواسة يمين ضد الميل إلى اليسار","Right rudder against the left-turning tendency"),
 nd3:a("اسحب بسلاسة عند السرعة حسب POH","Smooth back pressure at the POH speed"),nd4:a("ثبّت سرعة أفضل معدل صعود","Hold the best rate-of-climb speed"),nd5:a("أنف أخفض: رؤية وتبريد أفضل","Nose lower: better view and cooling"),
 s0:a("ادخل دون توقف","Roll on without stopping"),s1:a("القدرة الكاملة أثناء الحركة","Full power while moving"),s2:a("ارفع العجلة الأمامية مبكراً","Nosewheel off early"),s3:a("غادر الأرض بأقل سرعة","Lift off at the lowest speed"),s4:a("تسارع داخل التأثير الأرضي","Accelerate in ground effect"),s5:a("اصعد","Climb away"),
 sd0:a("القلابات قبل الأرض اللينة، ولا تتوقف","Flaps set before the soft ground, never stop"),sd1:a("المقود مسحوب لتخفيف العجلة الأمامية","Yoke back to unload the nosewheel"),sd2:a("وضع مرتفع معتدل، لا أكثر","A moderate nose-high attitude, no more"),
 sd3:a("أبطأ من الإقلاع العادي","Slower than a normal lift-off"),sd4:a("أخفض الأنف قليلاً وابقَ قريباً من الأرض","Lower the nose a little and stay low"),sd5:a("أفضل زاوية مع عائق، وإلا أفضل معدل","Best angle with an obstacle, else best rate"),
 h0:a("من أول المدرج","From the very start"),h1:a("الفرامل والقدرة الكاملة","Brakes and full power"),h2:a("حرّر الفرامل","Release the brakes"),h3:a("رفع الأنف","Rotation"),h4:a("تجاوز العائق","Clear the obstacle"),h5:a("بعد العائق","After the obstacle"),
 hd0:a("كل متر خلفك ضائع","Every metre behind you is wasted"),hd1:a("افحص الدورات قبل تحرير الفرامل","Check RPM before releasing the brakes"),hd2:a("وضع قليل المقاومة على الأرض","A low-drag attitude on the ground"),
 hd3:a("عند السرعة حسب POH","At the POH speed"),hd4:a("اصعد بسرعة تجاوز العائق","Climb at the obstacle-clearance speed"),hd5:a("تسارع إلى أفضل معدل واسحب القلابات ببطء","Accelerate to best rate, retract flaps slowly"),
 lt:a("قلابات · سرعة · تسلسل من دليل الطائرة","Flaps, speeds and sequence from the aircraft handbook")};

LAB.takeoff=function(P){
  P=P||{}; var md2=P.mode||"da", Wmax=fv("weight.max_takeoff_landing"), VX=fv("speed.vx_sl"), VY=fv("speed.vy_sl"), V50=fv("speed.short_takeoff_50ft"), CN=K.rng("speed.climb_normal"), F10=fv("flaps.setting_10");
  var ctl=[], tog=[], pre=[], act=null, eq=[];
  function sig(da){ return Math.pow(Math.max(0.05,1-6.8756e-6*da),4.2559); }
  function daC(st){ var pa=st.elev+(29.92-st.qnh)*1000, isa=15-2*pa/1000, da=pa+120*(st.oat-isa); return {pa:pa,isa:isa,da:da,s:sig(da)}; }
  function rollC(st){ var w=Wmax?st.W/Wmax:st.W/100, s=sig(st.da), h=st.hw/100, fw=w*w, fd=1/s, fh=(1-h)*(1-h); return {fw:fw,fd:fd,fh:fh,r:fw*fd*fh}; }
  var PH={normal:[[TK.n0,TK.nd0],[TK.n1,TK.nd1],[TK.n2,TK.nd2],[TK.n3,TK.nd3],[TK.n4,TK.nd4],[TK.n5,TK.nd5]],soft:[[TK.s0,TK.sd0],[TK.s1,TK.sd1],[TK.s2,TK.sd2],[TK.s3,TK.sd3],[TK.s4,TK.sd4],[TK.s5,TK.sd5]],
    short:[[TK.h0,TK.hd0],[TK.h1,TK.hd1],[TK.h2,TK.hd2],[TK.h3,TK.hd3],[TK.h4,TK.hd4],[TK.h5,TK.hd5]]};
  /* key frames per phase: [x along the strip 0..1, height 0..1, pitch°, speed 0..1 of the tape, flaps] */
  var KF={normal:[[0.02,0,0,0],[0.02,0,0,0],[0.06,0,0,0.08],[0.42,0,0,0.62],[0.56,0.04,7,0.7],[0.8,0.34,8,-1],[1,0.55,5,-2]],
    soft:[[0,0,0,0.03],[0.06,0,0,0.08],[0.18,0,4,0.25],[0.32,0,7,0.45],[0.42,0.025,6,0.5],[0.68,0.035,2,0.68],[1,0.5,8,-1]],
    short:[[0,0,0,0],[0,0,0,0],[0,0,0,0.02],[0.32,0,0,0.58],[0.42,0.03,9,0.62],[0.66,0.45,11,-3],[0.9,0.62,6,-1]]};
  if(md2==="da"){ ctl.push({k:"elev",ar:TK.elev,min:0,max:8000,step:100,v:2000,f:function(v){ return nf(v)+" ft"; }},{k:"oat",ar:TK.oat,min:-10,max:45,step:1,v:35,f:function(v){ return nf(v)+" °C"; }},{k:"qnh",ar:TK.qnh,min:28.8,max:30.5,step:0.01,v:29.92,f:function(v){ return v.toFixed(2)+" inHg"; }});
    pre.push({ar:TK.hot,set:{elev:2000,oat:38,qnh:29.92}},{ar:TK.cold,set:{elev:2000,oat:0,qnh:30.2}},{ar:TK.high,set:{elev:6000,oat:30,qnh:29.8}}); eq=["PA = elev + (29.92 − QNH) × 1000","ISA = 15 − 2 × PA / 1000","DA ≈ PA + 120 × (OAT − ISA)"]; }
  else if(md2==="roll"){ ctl.push(Wmax?{k:"W",ar:TK.W,min:Math.round(Wmax*0.64/50)*50,max:Wmax,step:50,v:Wmax,f:function(v){ return nf(v)+" lb"; }}:{k:"W",ar:TK.W,min:60,max:100,step:1,v:100,f:function(v){ return nf(v)+"%"; }},
      {k:"da",ar:TK.da,min:0,max:8000,step:250,v:3000,f:function(v){ return nf(v)+" ft"; }},{k:"hw",ar:TK.hw,min:0,max:30,step:1,v:0,f:function(v){ return nf(v)+"%"; }}); tog.push({k:"gr",ar:TK.grass,v:false});
    eq=["D / D0 ≈ (W / W0)² ÷ σ × (1 − HW / V)²",TK.noPow]; }
  else { ctl.push({k:"p",ar:TK.ph,min:0,max:5,step:1,v:2,f:function(v){ return (v+1)+". "+PH[md2][v|0][0]; }}); act={ar:G.next,fn:function(st){ st.p=(st.p+1)%6; st.t0=st.t; }}; eq=[TK.lt]; }

  /* ================= density altitude ================= */
  /* DA and PA are written to the nearest 10 ft everywhere: headline, column labels and readouts */
  function drawDA(g,W,H,st,C,M){ var r=daC(st), y0=head(g,W,C,M,TK.capD,(r.s<0.9?TK.thin:TK.thick)+" · DA "+nf(Math.round(r.da/10)*10)+" ft",{line:r.s<0.85?C.power:r.s<0.95?C.fuel:C.hyd});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad}, cw=M.ph?b.w*0.36:b.w*0.3, col={x:b.x+b.w-cw,y:b.y,w:cw,h:b.h};
    /* altitude column (RTL: right) */ var lo=Math.min(0,st.elev,r.pa,r.da)-500, hi=Math.max(st.elev,r.pa,r.da)+1200, Y=function(h){ return col.y+col.h-M.sm-(col.h-M.sm*2)*(h-lo)/(hi-lo); }, ax=col.x+col.w*0.62;
    ln(g,[[ax,Y(lo)],[ax,Y(hi)]],K.alpha(C.ink,0.35),1.2); g.save(); g.fillStyle=K.surf(C,0.12); g.fillRect(col.x,Y(st.elev),col.w,col.y+col.h-Y(st.elev)); g.restore(); ln(g,[[col.x,Y(st.elev)],[col.x+col.w,Y(st.elev)]],K.alpha(C.ink,0.55),1.5);
    var LB=[[st.elev,TK.ground,C.muted],[r.pa,"PA",C.ctrl],[r.da,"DA",r.s<0.9?C.power:C.hyd]].map(function(q){ var y=Y(q[0]); return {y:y,ly:q[1]===TK.ground?y+M.sm*0.9:y,q:q}; }), gap=M.sm+4, k;
    LB.sort(function(a2,b2){ return b2.y-a2.y; }); for(k=1;k<3;k++) if(LB[k-1].ly-LB[k].ly<gap) LB[k].ly=LB[k-1].ly-gap;
    LB.forEach(function(o){ var q=o.q, isG=q[1]===TK.ground; ln(g,[[ax-8,o.y],[ax+8,o.y]],q[2],2.2); if(Math.abs(o.ly-o.y)>1) ln(g,[[ax-9,o.y],[ax-12,o.ly]],K.alpha(q[2],0.6),1);
      K.tx(g,q[1],ax-14,o.ly,{c:q[2],s:M.sm,w:700,a:"right",m:!K.ar(q[1])}); if(!isG) K.tx(g,nf(Math.round(q[0]/10)*10),ax+12,o.ly,{c:q[2],s:M.sm,a:"left",m:true}); });
    if(Math.abs(r.pa-st.elev)>40) K.arrow(g,ax+4,Y(st.elev),ax+4,Y(r.pa),K.alpha(C.ctrl,0.8),1.6,6); if(Math.abs(r.da-r.pa)>40) K.arrow(g,ax-4,Y(r.pa),ax-4,Y(r.da),K.alpha(r.s<0.9?C.power:C.hyd,0.9),1.8,6);
    K.tx(g,"ft",ax+12,Y(hi)+M.sm*0.4,{c:C.muted,s:9,a:"left",m:true});
    /* air sample: dots get sparser as density falls */ var bw=b.w-cw-M.pad, ab={x:b.x,y:b.y,w:bw*(M.ph?1:0.5),h:b.h*(M.ph?0.55:0.62)}; g.save(); g.beginPath(); K.rr(g,ab.x,ab.y,ab.w,ab.h,8); g.fillStyle=K.mix(C.panel,C.ctrl,0.06); g.fill(); g.clip();
    var n=Math.round(90*r.s*r.s); for(var i=0;i<90;i++){ if(i>=n) break; var hx=md(i*0.618034,1), hy=md(i*0.41421,1), jx=Math.sin(st.t*2+i)*3, jy=Math.cos(st.t*1.7+i*1.3)*3; dot(g,ab.x+8+(ab.w-16)*hx+jx,ab.y+8+(ab.h-16)*hy+jy,2.2,K.alpha(C.ctrl,0.75)); } g.restore();
    K.plate(g,"σ = "+nf(r.s*100)+"%",ab.x+ab.w/2,ab.y+ab.h-M.sm-2,C,{s:M.sm,c:C.ink,box:[ab.x,ab.x+ab.w]});
    /* effects */ var ex=M.ph?b.x:b.x+ab.w+M.pad, ey=M.ph?ab.y+ab.h+M.sm+6:b.y+M.sm, ew=M.ph?bw*0.55:bw-ab.w-M.pad;
    [[TK.pow,C.power],[TK.thr,C.fuel],[TK.lift,C.ctrl]].forEach(function(q,i){ meter(g,ex,ey+i*(M.sm+12),ew*0.55,r.s,C,M,q[1],q[0],{mw:ew*0.45-8}); });
    if(!M.ph){ K.tx(g,TK.allLess,ex+ew,ey+3*(M.sm+12),{c:C.muted,s:M.sm,a:"right",mw:ew}); var dy=b.y+b.h*0.66, dr=1/r.s; K.tx(g,TK.dist,b.x+bw,dy,{c:C.ink,s:M.sm,w:600,a:"right"});
      var bl=bw*0.62; g.save(); g.fillStyle=K.surf(C,0.1); K.rr(g,b.x,dy+M.sm,bl/1.0*0.72,10,5); g.fill(); g.fillStyle=r.s<0.9?C.power:C.hyd; K.rr(g,b.x,dy+M.sm,Math.min(bw,bl*0.72*dr),10,5); g.fill(); g.restore();
      ln(g,[[b.x+bl*0.72,dy+M.sm-4],[b.x+bl*0.72,dy+M.sm+14]],C.ink,1.4); K.tx(g,"×"+nf(dr,2),Math.min(b.x+bw-30,b.x+bl*0.72*dr)+6,dy+M.sm+5,{c:C.ink,s:M.sm,a:"left",m:true});
      var vt=VX&&VY?nf(VX)+" / "+nf(VY):null, vt2=fv("speed.vx_10000")&&fv("speed.vy_10000")?nf(fv("speed.vx_10000"))+" / "+nf(fv("speed.vy_10000")):null;
      if(vt&&vt2){ K.tx(g,TK.vxvy,b.x+bw,b.y+b.h-M.sm*1.7,{c:C.muted,s:M.sm,a:"right",mw:bw}); K.tx(g,"Vx / Vy  SL: "+vt+"   "+nf(10000)+" ft: "+vt2+" KIAS",b.x+bw,b.y+b.h-M.sm*0.4,{c:C.ink,s:M.sm,a:"right",m:true,mw:bw}); } }
  }

  /* ================= relative roll ================= */
  function drawRoll(g,W,H,st,C,M){ var r=rollC(st), RW=1.7, y0=head(g,W,C,M,TK.capR,TK.rel+" · D/D0 "+nf(r.r,2),{line:r.r>RW?C.power:r.r>1.2?C.fuel:C.hyd,tag:G.rel});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?24:M.sm*2+20)}, gy=b.y+b.h*0.78, L0=Math.max(28,Math.min(b.w*0.1,60)), x0=b.x+b.w-L0*0.65, unit=(b.w-24)/(RW*1.25), L=Math.max(28,Math.min(b.w*0.1,60));
    skyBg(g,b.x,b.y,b.w,b.h,C,st,{gnd:b.y+b.h-gy}); var rwEnd=x0-unit*RW;
    g.save(); g.fillStyle=st.gr?K.mix(C.panel,C.hyd,0.4):K.mix(C.panel,C.ink,0.35); g.fillRect(rwEnd,gy,x0-rwEnd,5); g.restore(); K.tx(g,TK.runway,(x0+rwEnd)/2,gy+M.sm+8,{c:C.muted,s:M.sm});
    /* reference and current lift-off points */ var xr=x0-unit, xc=x0-unit*r.r; ln(g,[[xr,gy-26],[xr,gy+4]],K.alpha(C.ink,0.6),1.4,[4,3]); K.tx(g,"×1",xr,gy-32,{c:C.muted,s:M.sm,m:true});
    ln(g,[[xc,gy-26],[xc,gy+4]],r.r>RW?C.power:C.accent,2); if(st.gr){ g.save(); g.fillStyle=K.alpha(C.fuel,0.25); g.fillRect(xc-unit*0.25,gy-6,unit*0.25,6); g.restore(); ln(g,[[xc-unit*0.25,gy-10],[xc-unit*0.25,gy+2]],C.fuel,1.2,[2,2]); K.tx(g,"?",xc-unit*0.27,gy-16,{c:C.fuel,s:M.sm,w:700}); }
    /* aircraft: rolls to lift-off, then climbs; loops */ var u=md(st.t*0.12,1), ug=0.7, xa, ya, pit=0;
    if(u<ug){ var f=u/ug; xa=x0-unit*r.r*f*f; ya=gy-K.iconGround(L); pit=f>0.92?(f-0.92)/0.08*7:0; } else { var f2=(u-ug)/(1-ug); xa=xc-f2*unit*0.8; ya=gy-K.iconGround(L)-f2*b.h*0.45; pit=7; }
    g.save(); g.beginPath(); g.rect(b.x,b.y,b.w,b.h); g.clip(); K.icon(g,xa,ya,L,pit,C,{fill:C.accent,prop:true}); g.restore();
    if(st.hw>0){ for(var q=0;q<3;q++){ var fq=md(st.t*0.9+q/3,1); K.arrow(g,b.x+b.w*fq*0.6+10,b.y+b.h*(0.2+q*0.12),b.x+b.w*fq*0.6+34,b.y+b.h*(0.2+q*0.12),K.alpha(C.ctrl,0.7),1.6,6); } }
    if(r.r>RW) K.plate(g,TK.over,b.x+b.w/2,b.y+M.sm+6,C,{s:M.sm,c:C.power,line:C.power,box:[b.x,b.x+b.w]});
    var cy=H-M.pad-(M.ph?10:M.sm+10); chipRow(g,[{t:"W² "+nf(r.fw,2)},{t:"1/σ "+nf(r.fd,2)},{t:"(1−h)² "+nf(r.fh,2)},st.gr&&!M.ph?{t:TK.surf+" · "+TK.grassL,c:C.fuel}:null],W/2,cy,C,M,{box:[M.pad,W-M.pad]});
    if(!M.ph) K.tx(g,TK.ref,W/2,H-M.pad-M.sm*0.3,{c:C.muted,s:M.sm,mw:W-2*M.pad});
  }

  /* ================= takeoff profiles ================= */
  function sv(c){ return c>=0?c*90:c===-1?(VY!=null?VY:66):c===-2?(CN?(CN[0]+CN[1])/2:80):(V50!=null?V50:58); }
  function kfAt(p){ var A=KF[md2], k=Math.min(5,Math.floor(p)), f=Math.min(1,p-k), a=A[k], c=A[k+1];
    return [lerp(a[0],c[0],f),lerp(a[1],c[1],f),lerp(a[2],c[2],f),lerp(sv(a[3]),sv(c[3]),f)]; }
  function drawProf(g,W,H,st,C,M){ var ph=st.p|0, A=PH[md2], cap=md2==="normal"?TK.capN:md2==="soft"?TK.capS:TK.capH, y0=head(g,W,C,M,cap,(ph+1)+". "+A[ph][0]+" · "+A[ph][1],{line:C.accent});
    var tw2=M.ph?0:Math.min(64,b0w(W,M)*0.1), b={x:M.pad,y:y0,w:W-2*M.pad-tw2-(tw2?8:0),h:H-y0-M.pad-(M.ph?22:0)}, gy=b.y+b.h-M.fs*1.2, L=Math.max(30,Math.min(b.w*0.11,64));
    var xs=b.x+b.w-L*0.7, xe=b.x+L*0.4, span=xs-xe, hgt=gy-b.y-M.fs;
    skyBg(g,b.x,b.y,b.w,b.h,C,st,{gnd:b.y+b.h-gy}); var soft=md2==="soft";
    g.save(); g.fillStyle=soft?K.mix(C.panel,C.hyd,0.45):K.mix(C.panel,C.ink,0.4); g.fillRect(b.x+4,gy,b.w-8,soft?6:5); g.restore();
    if(soft){ for(var gq=0;gq<40;gq++){ var gxq=b.x+6+gq*(b.w-12)/40; ln(g,[[gxq,gy],[gxq+2,gy-4]],K.alpha(C.hyd,0.6),1); } }
    else { for(var cq=0;cq<14;cq++){ var cxq=b.x+10+cq*(b.w-20)/14; ln(g,[[cxq,gy+2.5],[cxq+(b.w-20)/30,gy+2.5]],K.alpha("#FFFFFF",0.7),1); } }
    /* obstacle at the far end for the short field */ var ox=xs-span*0.58;
    if(md2==="short"){ var oh=hgt*0.24; g.save(); g.fillStyle=K.mix(C.panel,C.hyd,0.55); g.beginPath(); g.moveTo(ox-10,gy); g.lineTo(ox,gy-oh); g.lineTo(ox+10,gy); g.closePath(); g.fill(); g.restore(); ln(g,[[ox,gy],[ox,gy-oh*0.2]],K.mix(C.panel,C.fuel,0.7),3);
      K.tx(g,TK.obst,ox,gy+M.sm+7,{c:C.muted,s:M.sm}); }
    /* the aircraft: loops through the chosen phase */ var u=md((st.t-(st.t0||0))*0.3,1), p=ph+(ph===0?0.0:u), q=kfAt(p), xa=xs-span*q[0], ya=gy-K.iconGround(L)-hgt*q[1], pit=q[2];
    if(md2==="short"&&ph===1) xa+=Math.sin(st.t*30)*0.6;
    var trail=[]; for(var tq=0;tq<=12;tq++){ var pp=kfAt(Math.max(0,p-tq*0.06)); trail.push([xs-span*pp[0],gy-K.iconGround(L)-hgt*pp[1]+L*0.05]); } ln(g,trail,K.alpha(C.accent,0.35),2,[3,4]);
    if(q[1]>0.005&&q[1]<0.08){ g.save(); g.fillStyle=K.alpha(C.ctrl,0.12); g.beginPath(); g.ellipse(xa,gy,L*0.9,L*0.18,0,PI,PI2); g.fill(); g.restore(); if(!M.ph&&(md2==="soft"&&ph===4)) K.tx(g,TK.ge,xa,gy-L*0.5-M.sm,{c:C.ctrl,s:M.sm}); }
    K.icon(g,xa,ya,L,pit,C,{fill:C.accent,prop:ph>=1||md2==="soft"});
    /* flaps hint on the wing trailing edge */ var fl=(md2==="normal"&&ph<5)||(md2!=="normal"&&ph<5);
    if(fl&&F10&&md2!=="normal"){ var wu=wingU(), tp=bp(xa,ya,L,-pit,wu.te,wu.bot!=null?wu.bot:0.05), tp2=bp(xa,ya,L,-pit,wu.te+0.07,(wu.bot!=null?wu.bot:0.05)-0.05); ln(g,[tp,tp2],C.ctrl,2.4); }
    /* cues */ var cue=[]; if((md2!=="short"&&ph>=1&&ph<=3)||(md2==="short"&&ph>=2&&ph<=3)) cue.push({t:TK.rr,c:C.ctrl}); if(soft&&ph>=1&&ph<=2) cue.push({t:TK.yoke,c:C.fuel}); if(md2==="short"&&ph===1) cue.push({t:TK.brakes,c:C.power});
    if(ph===1&&K.ft("engine.static_rpm")) cue.push({t:TK.rpm+" · "+K.ft("engine.static_rpm").replace(/–/g,"-")});
    if(cue.length) chipRow(g,cue,b.x+b.w/2,b.y+M.sm+6,C,M,{box:[b.x+4,b.x+b.w-4]});
    if(md2==="short"&&ph>=2&&ph<=3){ var abx=xs-span*0.3; ln(g,[[abx,gy-12],[abx,gy+6]],C.power,1.6,[3,2]); if(!M.ph) K.tx(g,TK.abort,abx,gy+M.sm+8,{c:C.power,s:M.sm}); }
    /* speed tape with the verified marks */ if(tw2){ var tx=W-M.pad-tw2+14, ty=b.y+6, th=b.h-20, marks=[], arcs=[];
      if(VX&&md2!=="normal") marks.push({v:VX,t:"Vx",col:ph===5&&md2==="soft"?C.accent:C.muted}); if(VY) marks.push({v:VY,t:"Vy",col:(md2==="normal"&&ph===4)||(md2!=="normal"&&ph===5)?C.accent:C.muted});
      if(V50&&md2==="short") marks.push({v:V50,t:nf(V50),col:ph===4?C.accent:C.muted}); if(CN&&md2==="normal") arcs.push([CN[0],CN[1],K.alpha(C.hyd,0.8),6]);
      var v=q[3];
      tape(g,tx,ty,tw2-30,th,C,M,{lo:0,hi:95,v:v,marks:marks,arcs:arcs,vc:C.accent}); K.tx(g,"KIAS",tx+(tw2-30)/2,b.y+b.h-4,{c:C.muted,s:9,m:true}); }
    if(M.ph) chipRow(g,[{t:A[ph][1],on:true}],W/2,H-M.pad-8,C,M);
  }
  function b0w(W,M){ return W-2*M.pad; }

  function spdTxt(ph){ var s=null;
    if(md2==="normal"){ if(ph===4&&VY) s=K.ft("speed.vy_sl"); else if(ph===5&&CN) s=K.ft("speed.climb_normal"); else if(ph===3) s=TK.poh; }
    else if(md2==="soft"){ if(ph===5&&VX&&VY) s=nf(VX)+" / "+nf(VY)+" KIAS"; else if(ph===3) s=TK.poh; }
    else { if(ph===4&&V50) s=K.ft("speed.short_takeoff_50ft"); else if(ph===5&&VY) s=K.ft("speed.vy_sl"); else if(ph===3) s=TK.poh; }
    return s; }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.bx=0; st.t0=0; },
    step:function(st,dt){ st.bx=(st.bx||0)+dt*8; },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(md2==="da") drawDA(g,W,H,st,C,M); else if(md2==="roll") drawRoll(g,W,H,st,C,M); else drawProf(g,W,H,st,C,M); },
    ro:function(st){
      if(md2==="da"){ var r=daC(st); return [[TK.pa,"<bdi>"+nf(Math.round(r.pa/10)*10)+" ft</bdi>"],[TK.isa,"<bdi>"+nf(r.isa,1)+" °C</bdi>"],[TK.da,"<bdi>"+nf(Math.round(r.da/10)*10)+" ft</bdi>"],[TK.sig,"<bdi>"+nf(r.s*100)+"%</bdi>"],[TK.dist,"<bdi>×"+nf(1/r.s,2)+"</bdi>"]]; }
      if(md2==="roll"){ var q=rollC(st); return [[TK.rel,"<bdi>×"+nf(q.r,2)+"</bdi>"],[TK.fW,"<bdi>×"+nf(q.fw,2)+"</bdi>"],[TK.fD,"<bdi>×"+nf(q.fd,2)+"</bdi>"],[TK.fH,"<bdi>×"+nf(q.fh,2)+"</bdi>"],[TK.surf,st.gr?TK.grassL:TK.paved]]; }
      var ph=st.p|0, A=PH[md2], fl=F10?"0–"+nf(F10)+"°":TK.poh, o=[[TK.ph,(ph+1)+". "+A[ph][0]],[TK.todo,A[ph][1]],[TK.flaps,md2==="normal"?fl:(F10?nf(F10)+"°":TK.poh)]], s=spdTxt(ph);
      o.push([TK.spd,s?(s===TK.poh?s:"<bdi>"+s+"</bdi>"):"—"]); if((md2!=="soft")&&K.ft("engine.static_rpm")) o.push([TK.rpm,"<bdi>"+K.ft("engine.static_rpm")+"</bdi>"]); return o;
    }
  };
};

/* =====================================================================================================================
   approach — P = {mode: landing|normal|softland|shortland|slip|stable}
   Relative landing distance D/D0 ≈ (W/W0)² / σ × (1 − h)² × (1 + e)², h = headwind and e = excess speed as fractions of the approach speed.
   Descent rate ≈ GS × 101.3 × tan(path) ft/min. Approach speeds only from verified facts; slips with flaps are not stated.
   ===================================================================================================================== */
var AP={capL:a("مسافة الهبوط النسبية","Relative landing distance"),capN:a("الاقتراب والهبوط العادي","Normal approach and landing"),capS:a("الهبوط على أرض لينة","Soft-field landing"),capH:a("الهبوط على مدرج قصير","Short-field landing"),
 capSl:a("الانزلاق الأمامي","The forward slip"),capSt:a("الاقتراب المستقر وإدارة الطاقة","Stabilized approach and energy"),
 W:a("الوزن","Weight"),da:a("الارتفاع الكثافي","Density altitude"),hw:a("الريح الأمامية · % من سرعة الاقتراب","Headwind · % of approach speed"),fast:a("سرعة زائدة فوق العتبة · مثال","Extra speed over the threshold · example"),grass:a("مدرج عشبي أو مبتل","Grass or wet runway"),
 rel:a("المسافة النسبية","Relative distance"),fE:a("أثر السرعة الزائدة","Extra-speed factor"),fW:a("أثر الوزن","Weight factor"),fD:a("أثر الكثافة","Density factor"),fH:a("أثر الريح","Wind factor"),surf:a("السطح","Surface"),paved:a("مرصوف وجاف","Paved and dry"),
 longer:a("أطول: النسبة من POH","Longer: the ratio is in the POH"),fastW:a("السرعة الزائدة تطيل المسافة بمربعها","Extra speed lengthens the distance by its square"),float:a("طفو","Float"),ref:a("المرجع: أقصى وزن، سطح البحر، بلا ريح","Reference: max weight, sea level, no wind"),
 runway:a("المدرج · مثال","Runway · example"),tdz:a("نقطة الملامسة","Touchdown point"),aim:a("نقطة التصويب","Aiming point"),ph:a("المرحلة","Phase"),todo:a("ماذا تفعل","What to do"),spd:a("السرعة","Speed"),flaps:a("القلابات","Flaps"),poh:a("حسب POH","Per the POH"),
 n0:a("الاقتراب النهائي","Final approach"),n1:a("مستقر نحو نقطة التصويب","Stable towards the aiming point"),n2:a("التسوية","Round-out"),n3:a("الملامسة","Touchdown"),n4:a("الدرج بعد الهبوط","Landing roll"),
 nd0:a("التهيئة النهائية وسرعة الاقتراب","Final configuration and approach speed"),nd1:a("نقطة التصويب لا تتحرك في الزجاج","The aiming point stays still in the windshield"),nd2:a("الخانق إلى الخمول وارفع الأنف تدريجياً","Throttle to idle, raise the nose gradually"),
 nd3:a("على العجلتين الرئيسيتين أولاً","On the main wheels first"),nd4:a("على خط المنتصف بالدواسات","On the centreline with the pedals"),
 s0:a("اقتراب مستقر","Stable approach"),s1:a("تسوية داخل التأثير الأرضي","Flare in ground effect"),s2:a("ملامسة بأقل سرعة والأنف مرتفع","Touchdown at the slowest speed, nose high"),s3:a("العجلة الأمامية مرفوعة","Nosewheel held off"),s4:a("استمر حتى أرض صلبة","Keep going to firm ground"),
 sd0:a("السرعة والقلابات حسب POH","Speed and flaps per the POH"),sd1:a("قليل من القدرة يجعل النزول الأخير أنعم","A little power softens the last of the descent"),sd2:a("العجلتان الرئيسيتان بهدوء","The main wheels gently"),
 sd3:a("المقود مسحوب ولا فرامل","Yoke back, no brakes"),sd4:a("الأرض اللينة: لا توقّف","Do not stop on soft ground"),
 h0:a("اقتراب حاد مستقر","Steep stable approach"),h1:a("ملامسة على النقطة المختارة","Touchdown on the chosen point"),h2:a("فرملة قوية","Firm braking"),h3:a("القلابات بعد الملامسة","Flaps after touchdown"),h4:a("التوقف","Stop"),
 hd0:a("قلابات كاملة وسرعة الاقتراب القصير فوق العائق","Full flaps and the short-field speed over the obstacle"),hd1:a("بلا قدرة وأقل طفو","No power and minimal float"),hd2:a("دون قفل العجلات والمقود مسحوب","Without locking the wheels, yoke back"),
 hd3:a("سحبها يحسّن الفرملة حسب POH","Retracting improves braking per the POH"),hd4:a("على خط المنتصف","On the centreline"),obst:a("عائق","Obstacle"),dec:a("نقطة القرار","Decision point"),ge:a("التأثير الأرضي","Ground effect"),
 slip:a("مقدار الانزلاق · نسبي","Amount of slip · relative"),side:a("ريح مستعرضة قرب الملامسة","Crosswind near touchdown"),fwd:a("انزلاق أمامي","Forward slip"),sideS:a("انزلاق جانبي","Sideslip"),
 bank:a("ميلان الجناح","Wing bank"),noseD:a("اتجاه الأنف","Nose direction"),noseAway:a("بعيداً عن المدرج، جهة الدواسة","Away from the runway, toward the pressed pedal"),nosePar:a("موازٍ للمدرج","Parallel to the runway"),
 track:a("المسار","Track"),onCL:a("فوق امتداد خط المنتصف","Over the extended centreline"),desc:a("النزول","Descent"),steeper:a("أشد والسرعة ثابتة تقريباً","Steeper, speed about the same"),normal:a("عادي","Normal"),ball:a("الكرة خارج الوسط: متوقع هنا","The ball off-centre: expected here"),
 ail:a("جنيحات نحو الريح","Aileron into the wind"),rud:a("دواسة معاكسة","Opposite rudder"),exitS:a("اخرج قبل التسوية بوقت كافٍ","Recover well before the flare"),fuelN:a("راجع POH عن الانزلاق مع القلابات وبوقود قليل","See the POH on slips with flaps and low fuel"),
 sp:a("السرعة","Speed"),path:a("المسار · نقاط","Path · dots"),gate:a("عند البوابة","At the gate"),win:a("نافذة الاستقرار","Stable window"),
 eHF:a("عالٍ وسريع","High and fast"),eLS:a("منخفض وبطيء","Low and slow"),eHS:a("عالٍ وبطيء","High and slow"),eLF:a("منخفض وسريع","Low and fast"),eOK:a("مستقر","Stable"),eH:a("عالٍ","High"),eL:a("منخفض","Low"),eF:a("سريع","Fast"),eS:a("بطيء","Slow"),
 cHF:a("قلّل القدرة، قلابات، وربما انزلاق","Less power, flaps, maybe a slip"),cLS:a("قدرة فوراً ثم ارفع الأنف قليلاً","Power at once, then a little nose-up"),cHS:a("أخفض الأنف: ارتفاع إلى سرعة","Lower the nose: height into speed"),cLF:a("ارفع الأنف قليلاً واضبط القدرة","A little nose-up and set the power"),
 cOK:a("تصحيحات صغيرة فقط","Small corrections only"),cH:a("قدرة أقل وأنف أخفض قليلاً","Less power and a little nose-down"),cL:a("قدرة أكثر وأنف أعلى قليلاً","More power and a little nose-up"),cF:a("قلّل القدرة وارفع الأنف قليلاً","Less power and a little nose-up"),cS:a("زد القدرة وأخفض الأنف قليلاً","More power and a little nose-down"),
 energy:a("الطاقة","Energy"),corr:a("التصحيح","Correction"),decide:a("القرار","Decision"),cont:a("تابع الهبوط","Continue to land"),ga:a("أعد المحاولة","Go around"),fix:a("صحّح مبكراً","Correct early"),
 range:a("مدى الاقتراب","Approach range"),vs:a("معدل النزول","Descent rate"),glide3:a("المسار · مثال","Path · example"),worst:a("الأخطر: منخفض وبطيء","The most dangerous: low and slow")};

LAB.approach=function(P){
  P=P||{}; var md2=P.mode||"landing", Wmax=fv("weight.max_takeoff_landing"), AN=K.rng("speed.approach_noflap"), A30=K.rng("speed.approach_flaps30"), SA=fv("speed.short_approach"), F30=fv("flaps.setting_30");
  var ctl=[], tog=[], pre=[], act=null, eq=[];
  function sig(da){ return Math.pow(Math.max(0.05,1-6.8756e-6*da),4.2559); }
  function landC(st){ var w=Wmax?st.W/Wmax:st.W/100, s=sig(st.da), h=st.hw/100, e=st.fs?0.1:0, fw=w*w, fd=1/s, fh=(1-h)*(1-h), fe=(1+e)*(1+e); return {fw:fw,fd:fd,fh:fh,fe:fe,r:fw*fd*fh*fe}; }
  var VT=A30?(A30[0]+A30[1])/2:(AN?(AN[0]+AN[1])/2:64);
  var PH={normal:[[AP.n0,AP.nd0],[AP.n1,AP.nd1],[AP.n2,AP.nd2],[AP.n3,AP.nd3],[AP.n4,AP.nd4]],softland:[[AP.s0,AP.sd0],[AP.s1,AP.sd1],[AP.s2,AP.sd2],[AP.s3,AP.sd3],[AP.s4,AP.sd4]],
    shortland:[[AP.h0,AP.hd0],[AP.h1,AP.hd1],[AP.h2,AP.hd2],[AP.h3,AP.hd3],[AP.h4,AP.hd4]]};
  /* key frames [x 0..1 from the right, height 0..1, pitch°, speed (≥0: ×90 kt on the tape; −1 approach; −3 short approach)] */
  var KF={normal:[[0,0.55,-3,-1],[0.25,0.37,-3,-1],[0.48,0.08,-3,-1],[0.58,0.012,5,0.6],[0.64,0,5,0.56],[0.92,0,0,0.12]],
    softland:[[0,0.55,-3,-1],[0.42,0.08,-3,-1],[0.56,0.02,6,0.58],[0.64,0,8,0.5],[0.78,0,6,0.32],[0.96,0,3,0.22]],
    shortland:[[0,0.62,-5,-3],[0.34,0.1,-5,-3],[0.42,0,4,0.6],[0.56,0,2,0.25],[0.62,0,0,0.08],[0.64,0,0,0]]};
  if(md2==="landing"){ ctl.push(Wmax?{k:"W",ar:AP.W,min:Math.round(Wmax*0.64/50)*50,max:Wmax,step:50,v:Wmax,f:function(v){ return nf(v)+" lb"; }}:{k:"W",ar:AP.W,min:60,max:100,step:1,v:100,f:function(v){ return nf(v)+"%"; }},
      {k:"da",ar:AP.da,min:0,max:8000,step:250,v:2000,f:function(v){ return nf(v)+" ft"; }},{k:"hw",ar:AP.hw,min:0,max:30,step:1,v:0,f:function(v){ return nf(v)+"%"; }});
    tog.push({k:"fs",ar:AP.fast,v:false},{k:"gr",ar:AP.grass,v:false}); eq=["D / D0 ≈ (W / W0)² ÷ σ × (1 − h)² × (1 + e)²",AP.fastW]; }
  else if(md2==="slip"){ ctl.push({k:"s",ar:AP.slip,min:0,max:100,step:5,v:60,f:function(v){ return nf(v)+"%"; }}); tog.push({k:"xw",ar:AP.side,v:false}); eq=[AP.exitS,AP.fuelN]; }
  else if(md2==="stable"){ ctl.push({k:"dv",ar:AP.sp,min:-15,max:15,step:1,v:0,f:function(v){ return (v>=0?"+":"−")+nf(Math.abs(v))+" kt"; }},{k:"dp",ar:AP.path,min:-2,max:2,step:0.25,v:0,f:function(v){ return (v>=0?"+":"−")+nf(Math.abs(v),2); }});
    tog.push({k:"gt",ar:AP.gate,v:false}); pre.push({ar:AP.eHF,set:{dv:10,dp:1.5}},{ar:AP.eLS,set:{dv:-10,dp:-1.5}},{ar:AP.eOK,set:{dv:0,dp:0}}); eq=["VS ≈ GS × 101.3 × tan(path)",AP.worst]; }
  else { ctl.push({k:"p",ar:AP.ph,min:0,max:4,step:1,v:1,f:function(v){ return (v+1)+". "+PH[md2][v|0][0]; }}); act={ar:G.next,fn:function(st){ st.p=(st.p+1)%5; st.t0=st.t; }}; eq=[TK.lt]; }

  /* ================= relative landing distance ================= */
  function drawLand(g,W,H,st,C,M){ var r=landC(st), RW=1.7, y0=head(g,W,C,M,AP.capL,AP.rel+" · D/D0 "+nf(r.r,2),{line:r.r>RW?C.power:r.r>1.2?C.fuel:C.hyd,tag:G.rel});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?24:M.sm*2+20)}, gy=b.y+b.h*0.78, L=Math.max(28,Math.min(b.w*0.1,60)), x0=b.x+b.w-L*0.7, unit=(b.w-L)/(RW*1.25);
    skyBg(g,b.x,b.y,b.w,b.h,C,st,{gnd:b.y+b.h-gy}); var thr=x0-unit*0.15, rwEnd=thr-unit*RW;
    g.save(); g.fillStyle=st.gr?K.mix(C.panel,C.hyd,0.4):K.mix(C.panel,C.ink,0.35); g.fillRect(rwEnd,gy,thr-rwEnd,5); g.restore(); K.tx(g,AP.runway,(thr+rwEnd)/2,gy+M.sm+8,{c:C.muted,s:M.sm});
    var xr=thr-unit, xc=thr-unit*r.r; ln(g,[[xr,gy-26],[xr,gy+4]],K.alpha(C.ink,0.6),1.4,[4,3]); K.tx(g,"×1",xr,gy-32,{c:C.muted,s:M.sm,m:true}); ln(g,[[xc,gy-26],[xc,gy+4]],r.r>RW?C.power:C.accent,2);
    if(st.gr){ g.save(); g.fillStyle=K.alpha(C.fuel,0.25); g.fillRect(xc-unit*0.25,gy-6,unit*0.25,6); g.restore(); K.tx(g,"?",xc-unit*0.27,gy-16,{c:C.fuel,s:M.sm,w:700}); }
    if(st.fs){ ln(g,[[thr-unit*0.25,gy-6],[thr-unit*0.4,gy-6]],C.power,2,[3,3]); K.tx(g,AP.float,thr-unit*0.33,gy-L*0.9,{c:C.power,s:M.sm}); }
    /* aircraft: descends over the threshold, flares, rolls to a stop at the current distance; loops */ var u=md(st.t*0.11,1), xa, ya, pit=-3;
    var tdx=thr-unit*0.25*(st.fs?1.6:1);
    if(u<0.35){ var f=u/0.35; xa=lerp(x0+L*0.3,tdx,f); ya=lerp(gy-b.h*0.5,gy-K.iconGround(L),f*f*(3-2*f)); pit=lerp(-3,5,sm(0.7,1,f)); }
    else { var f2=(u-0.35)/0.65, e2=1-(1-f2)*(1-f2); xa=lerp(tdx,xc,Math.min(1,e2*1.05)); ya=gy-K.iconGround(L); pit=Math.max(0,5-f2*12); }
    g.save(); g.beginPath(); g.rect(b.x,b.y,b.w,b.h); g.clip(); K.icon(g,xa,ya,L,pit,C,{fill:C.accent,prop:true}); g.restore();
    if(st.hw>0){ for(var q=0;q<3;q++){ var fq=md(st.t*0.9+q/3,1); K.arrow(g,b.x+b.w*fq*0.6+10,b.y+b.h*(0.2+q*0.12),b.x+b.w*fq*0.6+34,b.y+b.h*(0.2+q*0.12),K.alpha(C.ctrl,0.7),1.6,6); } }
    var cy=H-M.pad-(M.ph?10:M.sm+10); chipRow(g,[{t:"W² "+nf(r.fw,2)},{t:"1/σ "+nf(r.fd,2)},{t:"(1−h)² "+nf(r.fh,2)},st.fs?{t:"(1+e)² "+nf(r.fe,2),c:C.power}:null,st.gr&&!M.ph?{t:AP.surf+" · "+AP.longer,c:C.fuel}:null],W/2,cy,C,M,{box:[M.pad,W-M.pad]});
    if(!M.ph) K.tx(g,AP.ref,W/2,H-M.pad-M.sm*0.3,{c:C.muted,s:M.sm,mw:W-2*M.pad});
  }

  /* ================= landing profiles ================= */
  function sv(c){ return c>=0?c*90:c===-3?(SA||VT):VT; }
  function kfAt(p){ var A=KF[md2], k=Math.min(4,Math.floor(p)), f=Math.min(1,p-k), a=A[k], c=A[k+1]; return [lerp(a[0],c[0],f),lerp(a[1],c[1],f),lerp(a[2],c[2],f),lerp(sv(a[3]),sv(c[3]),f)]; }
  function drawProf(g,W,H,st,C,M){ var ph=st.p|0, A=PH[md2], cap=md2==="normal"?AP.capN:md2==="softland"?AP.capS:AP.capH, y0=head(g,W,C,M,cap,(ph+1)+". "+A[ph][0]+" · "+A[ph][1],{line:C.accent});
    var tw2=M.ph?0:Math.min(64,(W-2*M.pad)*0.1), b={x:M.pad,y:y0,w:W-2*M.pad-tw2-(tw2?8:0),h:H-y0-M.pad-(M.ph?22:0)}, gy=b.y+b.h-M.fs*1.2, L=Math.max(30,Math.min(b.w*0.11,64));
    var xs=b.x+b.w-L*0.7, xe=b.x+L*0.4, span=xs-xe, hgt=gy-b.y-M.fs, soft=md2==="softland", sh=md2==="shortland";
    skyBg(g,b.x,b.y,b.w,b.h,C,st,{gnd:b.y+b.h-gy});
    var thrF=sh?0.36:0.44, xT=xs-span*thrF; g.save(); g.fillStyle=soft?K.mix(C.panel,C.hyd,0.45):K.mix(C.panel,C.ink,0.4); g.fillRect(b.x+4,gy,xT-b.x-4,soft?6:5); g.restore();
    if(soft){ for(var gq=0;gq<30;gq++){ var gxq=b.x+6+gq*(xT-b.x-12)/30; ln(g,[[gxq,gy],[gxq+2,gy-4]],K.alpha(C.hyd,0.6),1); } }
    else { for(var tq=0;tq<6;tq++) ln(g,[[xT-3-tq*4,gy+1],[xT-3-tq*4,gy+4]],"#FFFFFF",2); }
    /* glide path, aiming point and touchdown */ var A0=KF[md2][0], A1=KF[md2][1], slope=(A1[1]-A0[1])/(A1[0]-A0[0]), xaim=A0[0]-A0[1]/slope, xA=xs-span*xaim;
    ln(g,[[xs-span*A0[0],gy-hgt*A0[1]],[xA,gy]],K.alpha(C.accent,0.4),1.3,[5,4]); if(!soft){ g.save(); g.fillStyle="#FFFFFF"; g.fillRect(xA-10,gy+0.5,6,3); g.fillRect(xA-18,gy+0.5,6,3); g.restore(); }
    dot(g,xA,gy,3.5,C.accent); if(!M.ph) K.tx(g,AP.aim,xA,gy+M.sm+8,{c:C.accent,s:M.sm});
    if(sh){ var ox=xs-span*0.2, oh=hgt*0.2; g.save(); g.fillStyle=K.mix(C.panel,C.hyd,0.55); g.beginPath(); g.moveTo(ox-10,gy); g.lineTo(ox,gy-oh); g.lineTo(ox+10,gy); g.closePath(); g.fill(); g.restore(); if(!M.ph) K.tx(g,AP.obst,ox,gy+M.sm+8,{c:C.muted,s:M.sm}); }
    /* the aircraft */ var u=md((st.t-(st.t0||0))*0.3,1), q=kfAt(ph+u), xa=xs-span*q[0], ya=gy-K.iconGround(L)-hgt*q[1], pit=q[2];
    var trail=[]; for(var k=0;k<=12;k++){ var pp=kfAt(Math.max(0,ph+u-k*0.06)); trail.push([xs-span*pp[0],gy-K.iconGround(L)-hgt*pp[1]+L*0.05]); } ln(g,trail,K.alpha(C.accent,0.35),2,[3,4]);
    if(q[1]<0.06&&q[1]>0.004){ g.save(); g.fillStyle=K.alpha(C.ctrl,0.12); g.beginPath(); g.ellipse(xa,gy,L*0.9,L*0.18,0,PI,PI2); g.fill(); g.restore(); if(!M.ph&&soft&&ph===1) K.tx(g,AP.ge,xa,gy-L*0.55-M.sm,{c:C.ctrl,s:M.sm}); }
    K.icon(g,xa,ya,L,pit,C,{fill:C.accent,prop:true});
    if(!M.ph&&((md2==="normal"&&ph===1)||(sh&&ph===0))){ var iw=Math.min(b.w*0.26,170), ih=iw*0.62, ix=b.x+8, iy=b.y+8, ax=ix+iw/2, ay=iy+ih*0.58, hz=iy+ih*0.3, sc=1+u*1.6;
      g.save(); K.rr(g,ix,iy,iw,ih,8); g.clip(); g.fillStyle=K.mix(C.panel,C.ctrl,0.18); g.fillRect(ix,iy,iw,hz-iy); g.fillStyle=K.mix(C.panel,C.hyd,0.22); g.fillRect(ix,hz,iw,iy+ih-hz);
      var fy=hz+2, ny=ay+ih*0.16*sc, fw=iw*0.012*(1+u*0.5), nw=iw*0.1*sc, wAt=function(yq){ return lerp(fw,nw,(yq-fy)/(ny-fy)); };
      g.fillStyle="#5A5F66"; g.beginPath(); g.moveTo(ax-fw,fy); g.lineTo(ax+fw,fy); g.lineTo(ax+nw,ny); g.lineTo(ax-nw,ny); g.closePath(); g.fill();
      g.strokeStyle="#FFFFFF"; g.lineWidth=1; g.setLineDash([4,4]); g.beginPath(); g.moveTo(ax,fy); g.lineTo(ax,ny); g.stroke(); g.setLineDash([]);
      var wa=wAt(ay); g.fillStyle="#FFFFFF"; g.fillRect(ax-wa*0.75,ay-1.5,wa*0.35,3); g.fillRect(ax+wa*0.4,ay-1.5,wa*0.35,3); g.restore(); ring(g,ax,ay,5,C.accent,1.6);
      g.save(); g.strokeStyle=C.line; g.lineWidth=1.2; K.rr(g,ix,iy,iw,ih,8); g.stroke(); g.restore(); K.tx(g,AP.aim,ix+iw/2,iy+ih+M.sm*0.8,{c:C.accent,s:M.sm,mw:iw}); }
    var cue=[]; if(sh&&ph===0&&F30) cue.push({t:AP.flaps+" · "+nf(F30)+"°"}); if(sh&&ph>=2&&ph<=3) cue.push({t:AP.hd2,c:C.power}); if(soft&&ph>=2) cue.push({t:AP.sd3,c:C.fuel});
    if(cue.length) chipRow(g,cue,b.x+b.w/2,b.y+M.sm+6,C,M,{box:[b.x+4,b.x+b.w-4]});
    if(tw2){ var tx=W-M.pad-tw2+14, ty=b.y+6, th=b.h-20, arcs=[], marks=[]; if(A30) arcs.push([A30[0],A30[1],K.alpha(C.hyd,0.85),6]); if(AN&&!sh) arcs.push([AN[0],AN[1],K.alpha(C.ctrl,0.6),3]); if(SA&&sh) marks.push({v:SA,t:nf(SA),col:C.accent});
      tape(g,tx,ty,tw2-30,th,C,M,{lo:0,hi:95,v:q[3],marks:marks,arcs:arcs,vc:C.accent}); K.tx(g,"KIAS",tx+(tw2-30)/2,b.y+b.h-4,{c:C.muted,s:9,m:true}); }
    if(M.ph) chipRow(g,[{t:A[ph][1],on:true}],W/2,H-M.pad-8,C,M);
  }
  function spdTxt(ph){ var r=null; if(md2==="shortland"){ if(ph<=1&&SA) r=K.ft("speed.short_approach"); }
    else if(ph<=1){ r=A30?K.ft("speed.approach_flaps30"):null; } return r; }

  /* ================= forward slip ================= */
  function drawSlip(g,W,H,st,C,M){ var s=st.s/100, xw=st.xw, y0=head(g,W,C,M,AP.capSl,(xw?AP.sideS:AP.fwd)+" · "+(xw?AP.nosePar:AP.noseAway),{line:C.ctrl});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad}, half=M.ph?b.w:b.w*0.48;
    /* top view: runway at the top, the aircraft coming up the extended centreline */ var tb={x:b.x+b.w-half,y:b.y,w:half,h:M.ph?b.h*0.62:b.h}, cx=tb.x+tb.w/2;
    g.save(); g.beginPath(); K.rr(g,tb.x,tb.y,tb.w,tb.h,8); g.fillStyle=K.mix(C.panel,C.hyd,0.06); g.fill(); g.clip();
    g.fillStyle=K.mix(C.panel,C.ink,0.3); g.fillRect(cx-tb.w*0.07,tb.y,tb.w*0.14,tb.h*0.32); g.fillStyle="#FFFFFF"; for(var d=0;d<3;d++) g.fillRect(cx-1,tb.y+6+d*tb.h*0.08,2,tb.h*0.04); for(var d2=0;d2<4;d2++){ g.fillRect(cx-tb.w*0.06+d2*tb.w*0.017,tb.y+tb.h*0.32-7,tb.w*0.009,6); g.fillRect(cx+tb.w*0.01+d2*tb.w*0.017,tb.y+tb.h*0.32-7,tb.w*0.009,6); }
    ln(g,[[cx,tb.y+tb.h*0.32],[cx,tb.y+tb.h]],K.alpha(C.accent,0.5),1.2,[5,4]);
    var yy=tb.y+tb.h*(0.75-0.25*md(st.t*0.08,1)), hd=xw?0:s*24, L=Math.max(26,Math.min(tb.w*0.22,62)); K.top(g,cx,yy,L,hd,C,{fill:C.accent});
    if(!xw&&s>0.05){ K.arrow(g,cx,yy+L*0.7,cx,yy+L*0.7-L*0.55,C.hyd,2,7); if(!M.ph) K.tx(g,AP.onCL,cx+8,yy+L*0.85,{c:C.hyd,s:M.sm,a:"left"}); }
    /* the crosswind (sideslip) or the relative wind meeting the side of the fuselage (forward slip) */ if(xw){ for(var q=0;q<3;q++){ var f=md(st.t*1.2+q/3,1), wx=tb.x+8+tb.w*0.3*f, wy=yy-L*0.3+q*L*0.25; K.arrow(g,wx,wy,wx+16,wy,K.alpha(C.ctrl,0.5+0.5*(1-f)),1.6,6); } }
    else if(s>0.05){ for(var q2=0;q2<3;q2++){ var f2=md(st.t*1.2+q2/3,1), rx=cx+(q2-1)*L*0.45, ry=yy-L*1.4+L*0.8*f2; K.arrow(g,rx,ry,rx,ry+12,K.alpha(C.ctrl,0.5+0.5*(1-f2)),1.6,6); } }
    g.restore();
    if(M.ph){ chipRow(g,[{t:AP.ail},{t:AP.rud}],W/2,H-M.pad-8,C,M); return; }
    /* rear view with crossed controls, and the descent path */ var rb={x:b.x,y:b.y,w:b.w-half-M.pad,h:b.h}, bank=-(xw?0.6:1)*s*20;
    rear(g,rb.x+rb.w*0.5,rb.y+rb.h*0.3,Math.min(rb.w*0.7,rb.h*0.75),bank,C,{prop:st.t*30,hl:function(g2,sp){ g2.fillStyle=C.ctrl; g2.fillRect(-sp*0.5,-sp*0.112,sp*0.12,sp*0.024); g2.fillRect(sp*0.38,-sp*0.112,sp*0.12,sp*0.024); g2.fillStyle=C.power; g2.fillRect(-sp*0.008,-sp*0.3,sp*0.016,sp*0.18); }});
    var bx=rb.x+rb.w*0.5, by=rb.y+rb.h*0.3+Math.min(rb.w*0.7,rb.h*0.75)*0.32; g.save(); g.fillStyle=K.surf(C,0.12); K.rr(g,bx-30,by-7,60,14,7); g.fill(); g.restore(); dot(g,bx-cl(s*1.6,0,1)*22*(xw?0.6:1),by,5,C.ink);
    K.tx(g,AP.ball,bx,by+M.sm+6,{c:C.muted,s:M.sm,mw:rb.w});
    var pb={x:rb.x,y:rb.y+rb.h*0.68,w:rb.w,h:rb.h*0.32}, g0=pb.y+pb.h-4; ln(g,[[pb.x,g0],[pb.x+pb.w,g0]],K.alpha(C.ink,0.4),1.2);
    var tE=pb.x+pb.w*0.12, st0=[pb.x+pb.w,g0-pb.h*0.45], st1=[pb.x+pb.w,g0-pb.h*0.45-(xw?0:pb.h*0.5*s)]; ln(g,[st0,[tE,g0]],K.alpha(C.ink,0.4),1.2,[4,3]); ln(g,[st1,[tE,g0]],C.accent,2);
    K.tx(g,AP.normal,pb.x+pb.w-4,st0[1]+M.sm,{c:C.muted,s:M.sm,a:"right"}); if(s>0.1&&!xw) K.tx(g,AP.steeper,pb.x+pb.w-4,st1[1]-M.sm*0.8,{c:C.accent,s:M.sm,a:"right",mw:pb.w*0.8});
  }

  /* ================= stabilized approach ================= */
  function eState(st){ var hi=st.dp>0.5, lo=st.dp<-0.5, fa=st.dv>5, sl=st.dv<-5;
    if(hi&&fa) return [AP.eHF,AP.cHF,0]; if(lo&&sl) return [AP.eLS,AP.cLS,0]; if(hi&&sl) return [AP.eHS,AP.cHS,0]; if(lo&&fa) return [AP.eLF,AP.cLF,0];
    if(hi) return [AP.eH,AP.cH,0]; if(lo) return [AP.eL,AP.cL,0]; if(fa) return [AP.eF,AP.cF,0]; if(sl) return [AP.eS,AP.cS,0]; return [AP.eOK,AP.cOK,1]; }
  function drawStab(g,W,H,st,C,M){ var e=eState(st), ok=e[2]===1, dec=ok?AP.cont:st.gt?AP.ga:AP.fix, y0=head(g,W,C,M,AP.capSt,e[0]+" · "+dec,{line:ok?C.hyd:st.gt?C.power:C.fuel,c:!ok&&st.gt?C.power:C.ink});
    var b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad}, sw=M.ph?b.w:b.w*0.5;
    /* side view: glide path with the aircraft above/below */ var sb={x:b.x+b.w-sw,y:b.y,w:sw,h:M.ph?b.h*0.5:b.h*0.62}, gy=sb.y+sb.h-M.fs, L=Math.max(26,Math.min(sb.w*0.16,54));
    skyBg(g,sb.x,sb.y,sb.w,sb.h,C,st,{gnd:sb.y+sb.h-gy}); var p0=[sb.x+sb.w-6,sb.y+sb.h*0.12], p1=[sb.x+sb.w*0.1,gy]; g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.4); g.fillRect(sb.x+4,gy,sb.w*0.16,5); g.restore();
    var u=0.35+0.2*Math.sin(st.t*0.4), px=lerp(p0[0],p1[0],u), py=lerp(p0[1],p1[1],u), dpx=st.dp*sb.h*0.08;
    g.save(); g.fillStyle=K.alpha(C.hyd,0.12); g.beginPath(); g.moveTo(p0[0],p0[1]-sb.h*0.04); g.lineTo(p1[0],p1[1]-2); g.lineTo(p1[0],p1[1]+2); g.lineTo(p0[0],p0[1]+sb.h*0.04); g.closePath(); g.fill(); g.restore();
    ln(g,[p0,p1],K.alpha(C.hyd,0.8),1.4,[6,4]); K.icon(g,px,py-dpx,L,-3+st.dv*0.1,C,{fill:C.accent,prop:true});
    if(!M.ph){ var vs=(VT+st.dv)*101.3*Math.tan(3*DEG); K.tx(g,AP.vs+" · "+nf(Math.round(vs/10)*10)+" ft/min",sb.x+sb.w-6,sb.y+sb.h-4-M.fs*1.4,{c:C.muted,s:M.sm,a:"right"}); }
    /* energy chart: speed (x) against height (y) */ var cb=M.ph?{x:b.x+30,y:sb.y+sb.h+M.sm+8,w:b.w-40,h:b.h-sb.h-M.sm*2-14}:{x:b.x+16,y:b.y+M.sm+4,w:b.w-sw-M.pad-30,h:b.h-M.sm*3-10};
    var X=function(v){ return cb.x+cb.w*(v+15)/30; }, Y=function(v){ return cb.y+cb.h*(1-(v+2)/4); };
    g.save(); g.fillStyle=K.surf(C,0.05); g.fillRect(cb.x,cb.y,cb.w,cb.h); g.fillStyle=K.alpha(C.hyd,0.18+0.06*Math.sin(st.t*3)); g.fillRect(X(-5),Y(0.5),X(5)-X(-5),Y(-0.5)-Y(0.5)); g.restore();
    g.save(); g.strokeStyle=K.alpha(C.ink,0.3); g.lineWidth=1; g.strokeRect(cb.x,cb.y,cb.w,cb.h); g.setLineDash([3,3]); g.beginPath(); g.moveTo(X(0),cb.y); g.lineTo(X(0),cb.y+cb.h); g.moveTo(cb.x,Y(0)); g.lineTo(cb.x+cb.w,Y(0)); g.stroke(); g.restore();
    if(!M.ph){ [[AP.eHS,cb.x+4,cb.y+M.sm,"left"],[AP.eHF,cb.x+cb.w-4,cb.y+M.sm,"right"],[AP.eLS,cb.x+4,cb.y+cb.h-M.sm*0.7,"left"],[AP.eLF,cb.x+cb.w-4,cb.y+cb.h-M.sm*0.7,"right"]].forEach(function(q){ K.tx(g,q[0],q[1],q[2],{c:q[0]===e[0]?C.ink:C.muted,s:M.sm,w:q[0]===e[0]?700:400,a:q[3]}); });
      K.tx(g,AP.win,X(0),Y(0.5)-M.sm*0.7,{c:C.hyd,s:M.sm}); K.tx(g,G.slow,cb.x+2,cb.y+cb.h+M.sm+3,{c:C.muted,s:M.sm,a:"left"}); K.tx(g,AP.sp,cb.x+cb.w/2,cb.y+cb.h+M.sm+3,{c:C.muted,s:M.sm}); K.tx(g,G.fast,cb.x+cb.w-2,cb.y+cb.h+M.sm+3,{c:C.muted,s:M.sm,a:"right"}); }
    var mx=X(st.dv), my=Y(st.dp); ring(g,mx,my,9+2*Math.sin(st.t*4),ok?C.hyd:st.gt?C.power:C.fuel,2); dot(g,mx,my,4.5,ok?C.hyd:st.gt?C.power:C.fuel);
    if(!M.ph&&A30) K.tx(g,AP.range+" · "+K.ft("speed.approach_flaps30").replace(/–/g,"-"),b.x+b.w-sw,b.y+b.h-M.sm*0.4,{c:C.muted,s:M.sm,a:"left"});
    if(!M.ph) K.plate(g,AP.corr+" · "+e[1],sb.x+sb.w/2,sb.y+sb.h+(b.h-sb.h)*0.4,C,{s:M.sm+1,c:ok?C.hyd:C.ink,line:ok?C.hyd:C.fuel,box:[sb.x,sb.x+sb.w],mw:sb.w-8});
    if(st.gt&&!ok){ K.plate(g,AP.ga,sb.x+sb.w/2,sb.y+M.sm+6,C,{s:M.fs,w:700,c:C.power,line:C.power}); }
  }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.bx=0; st.t0=0; },
    step:function(st,dt){ st.bx=(st.bx||0)+dt*8; },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(md2==="landing") drawLand(g,W,H,st,C,M); else if(md2==="slip") drawSlip(g,W,H,st,C,M); else if(md2==="stable") drawStab(g,W,H,st,C,M); else drawProf(g,W,H,st,C,M); },
    ro:function(st){
      if(md2==="landing"){ var r=landC(st), o=[[AP.rel,"×"+nf(r.r,2)],[AP.fW,"×"+nf(r.fw,2)],[AP.fD,"×"+nf(r.fd,2)],[AP.fH,"×"+nf(r.fh,2)]]; if(st.fs) o.push([AP.fE,"×"+nf(r.fe,2)]); o.push([AP.surf,st.gr?AP.longer:AP.paved]); return o; }
      if(md2==="slip"){ return [[AP.slip,nf(st.s)+"%"],[AP.noseD,st.xw?AP.nosePar:AP.noseAway],[AP.track,AP.onCL],[AP.desc,st.s>5&&!st.xw?AP.steeper:AP.normal],[G.mean,AP.ball]]; }
      if(md2==="stable"){ var e=eState(st), vs=(VT+st.dv)*101.3*Math.tan(3*DEG); return [[AP.energy,e[0]],[AP.corr,e[1]],[AP.decide,e[2]?AP.cont:st.gt?AP.ga:AP.fix],[AP.range,A30?K.ft("speed.approach_flaps30"):AP.poh],[AP.vs,nf(Math.round(vs/10)*10)+" ft/min · "+G.ex]]; }
      var ph=st.p|0, A=PH[md2], s=spdTxt(ph), fl=md2==="shortland"&&F30?nf(F30)+"°":AP.poh; return [[AP.ph,(ph+1)+". "+A[ph][0]],[AP.todo,A[ph][1]],[AP.spd,s||(ph>=2?"—":AP.poh)],[AP.flaps,fl]];
    }
  };
};

/* =====================================================================================================================
   abnormal_flight — P = {mode: goaround|efato|glide|descent}
   Speeds only from verified facts (balked landing, engine failure after takeoff, best glide, Vne, Va, Vfe).
   The glide ratio is generic (slider, «مثال»): range = h × L/D, time aloft = h ÷ (V ÷ L/D), wind drift = w × time.
   Turning back: a 180° turn at 45° bank (n = 1.41, sink × n^1.5) plus the glide back, with an example climb gradient of 1:10.
   ===================================================================================================================== */
var AB={capG:a("إعادة المحاولة والهبوط المرفوض","Go-around and balked landing"),capE:a("عطل المحرك بعد الإقلاع","Engine failure after takeoff"),capL:a("أفضل انزلاق واختيار حقل","Best glide and choosing a field"),capD:a("النزول السريع ومعدات النجاة","Emergency descent and survival gear"),
 g0:a("القرار مبكراً","Decide early"),g1:a("القدرة كاملة","Full power"),g2:a("القلابات إلى الموضع الأول","Flaps to the first stage"),g3:a("الصعود بسرعة الهبوط المرفوض","Climb at the balked-landing speed"),g4:a("ارتفاع آمن: القلابات كاملة إلى الأعلى","Safe height: flaps fully up"),
 gd0:a("اقتراب غير مستقر أو المدرج مشغول","Unstable approach or runway occupied"),gd1:a("بسلاسة وبلا تردد","Smoothly and without hesitation"),gd2:a("فور إضافة القدرة، لا دفعة واحدة","Right after power, not all at once"),gd3:a("قلابات أقل إن كانت أمامك عوائق","Less flap if there are obstacles ahead"),
 gd4:a("ثم سرعة الصعود العادية، وابتعد إلى جانب المدرج","Then normal climb speed, and move to the side of the runway"),pac:a("أولاً القدرة، ثم الوضع، ثم التهيئة","Power, then attitude, then configuration"),fly:a("الطيران قبل الكلام","Fly first, then talk"),
 tend:a("ميل الأنف والانعراج","Pitch-up and yaw tendencies"),occ:a("طائرة على المدرج","Aircraft on the runway"),noseUp:a("الأنف يرتفع","The nose rises"),fwdP:a("ضغط أمامي ثم الموازنة","Forward pressure, then trim"),yawL:a("انعراج لليسار","Yaw to the left"),rRud:a("دواسة يمنى","Right rudder"),
 sideStep:a("ابتعد إلى جانب المدرج لترى الطائرة","Move to the side of the runway to see the traffic"),power:a("القدرة","Power"),full:a("كاملة","Full"),idle:a("خمول","Idle"),appr:a("الاقتراب","Approach"),flaps:a("القلابات","Flaps"),spd:a("السرعة","Speed"),
 h:a("الارتفاع فوق الأرض","Height above ground"),ld:a("نسبة الانزلاق · مثال","Glide ratio · example"),back:a("حاول الرجوع إلى المدرج","Try turning back to the runway"),late:a("تأخّر خفض المقدمة","Late lowering of the nose"),fail:a("عطل","Failure"),
 climb:a("صعود بعد الإقلاع","Climb after takeoff"),failed:a("توقف المحرك","Engine stopped"),ahead:a("الهبوط أمامك","Land ahead"),turnB:a("الرجوع للمدرج","Turning back"),noReach:a("لا يكفي الارتفاع","Not enough height")+" · "+G.ex,
 maybe:a("ممكن نظرياً · مثال، والقرار من إحاطتك","Possible in theory · example, the decision comes from your briefing"),lower:a("خفّض المقدمة فوراً","Lower the nose at once"),stall:a("السرعة تنهار: خطر انهيار","Speed decaying: stall danger"),field:a("حقل","Field"),
 reach:a("المنطقة الممكنة أمامك","The reachable area ahead"),have:a("المتاح","Available"),need:a("اللازم للرجوع · مثال","Needed to return · example"),turnLoss:a("خسارة الانعطاف · مثال","Turn loss · example"),small:a("تغييرات صغيرة في الاتجاه","Small changes of heading"),
 rw:a("المدرج","Runway"),speedFly:a("السرعة المطلوبة","Speed to fly"),result:a("النتيجة","Result"),brief:a("حدّد خطتك في إحاطة ما قبل الإقلاع","Set your plan in the pre-takeoff briefing"),
 wind:a("الريح · مثال","Wind · example"),pull:a("اسحب المقود لتمديد الانزلاق","Pull back to stretch the glide"),range:a("مدى الانزلاق · مثال","Glide range · example"),time:a("الوقت في الجو · مثال","Time aloft · example"),
 shorter:a("أقصر: السحب لا يمدّ الانزلاق","Shorter: pulling back does not stretch the glide"),pick:a("الحقل المختار","Chosen field"),none:a("لا حقل في المدى","No field in range"),fA:a("حقل صغير قرب أشجار","Small field near trees"),fB:a("حقل كبير مستوٍ","Large level field"),fC:a("طريق ريفي","Country road"),
 drift:a("الريح تزيح دائرة المدى","The wind shifts the range circle"),bg:a("أفضل انزلاق","Best glide"),key:a("خطط دائرة إلى الحقل بنقطة مفتاحية","Plan a pattern to the field with a key point"),trim:a("ثبّت السرعة ووازن الطائرة","Hold the speed and trim"),
 v:a("السرعة المشار إليها","Indicated airspeed"),cond:a("الحالة","Condition"),fl:a("القلابات","Flaps"),kit:a("معدات النجاة","Survival gear"),c0:a("هواء هادئ والهيكل سليم","Smooth air, airframe sound"),c1:a("هواء مضطرب","Turbulent air"),c2:a("شك في سلامة الهيكل","Doubt about the airframe"),
 lim:a("الحد","Limit"),over:a("تجاوزت الحد","Over the limit"),inLim:a("ضمن الحد","Within the limit"),margin:a("وبهامش منه","With a margin from it"),lighter:a("وأقل مع وزن أقل","And lower at lighter weight"),slower:a("أبطأ لتخفيف الحمل","Slower to ease the load"),
 dIdle:a("القدرة إلى الخمول","Power to idle"),dBank:a("انعطاف بميلان معتدل","A turn with moderate bank"),dLook:a("انظر تحتك وحولك أولاً","Look below and around first"),dLevel:a("ابدأ التسوية قبل الارتفاع المطلوب","Start the level-off before the target height"),
 posG:a("الميلان يبقي معامل الحمل موجباً","The bank keeps the load factor positive"),rate:a("معدل النزول · نسبي","Descent rate · relative"),up0:a("مرفوعة","Up"),elt:a("ELT في مؤخرة الطائرة","ELT in the rear fuselage"),ext:a("المطفأة في متناول الطيار","Extinguisher within the pilot's reach"),
 bag:a("عدة النجاة · مثال","Survival kit · example"),k1:a("الصحراء: ماء وظل وغطاء رأس","Desert: water, shade, head cover"),k2:a("فوق الماء: سترة لكل راكب","Over water: a life vest for each person"),k3:a("للجميع: إسعافات، مصباح، مرآة، صفارة","For all: first aid, torch, mirror, whistle"),
 stay:a("ابقَ قرب الطائرة غالباً","Usually stay near the aircraft"),manual:a("إن لم يبدأ وحده فشغّله باليد","Switch it on by hand if it did not start by itself"),yourAc:a("الموضع حسب طائرتك","Position depends on your aircraft"),tgt:a("الارتفاع المطلوب","Target height"),mayS:a("ممكن نظرياً","Possible in theory"),needS:a("اللازم للرجوع","Needed to return"),turnS:a("خسارة الانعطاف","Turn loss"),rangeS:a("مدى الانزلاق","Glide range")};

LAB.abnormal_flight=function(P){
  P=P||{}; var md2=P.mode||"goaround";
  var VBL=fv("speed.balked_landing"), F10=fv("flaps.setting_10"), F20=fv("flaps.setting_20"), F30=fv("flaps.setting_30"), VY=fv("speed.vy_sl"), E70=fv("speed.engine_fail_after_to_noflap"), E65=fv("speed.engine_fail_after_to_flaps"),
    VBG=fv("speed.best_glide"), VNE=fv("speed.vne"), VA=fv("speed.va_2550"), VF1=fv("speed.vfe_10"), VF2=fv("speed.vfe_10_30"), A30=K.rng("speed.approach_flaps30"), GRN=K.rng("speed.arc_green"), YEL=K.rng("speed.arc_yellow"), WHT=K.rng("speed.arc_white");
  var ctl=[], tog=[], pre=[], act=null, eq=[];
  var VT=A30?(A30[0]+A30[1])/2:64, CONDS=[AB.c0,AB.c1,AB.c2];
  var GP=[[AB.g0,AB.gd0],[AB.g1,AB.gd1],[AB.g2,AB.gd2],[AB.g3,AB.gd3],[AB.g4,AB.gd4]];
  /* go-around key frames: [x 0..1 from the right, height 0..1, pitch°, flap stage (3 full, 2 first, 1 obstacle stage, 0 up), speed code (-1 approach, -2 balked, -3 Vy)] */
  var GK=[[0,0.42,-3,3,-1],[0.3,0.12,-3,3,-1],[0.4,0.09,3,3,-1],[0.5,0.13,6,2,-2],[0.72,0.3,7,1,-2],[0.98,0.55,8,0,-3]];
  if(md2==="goaround"){ ctl.push({k:"p",ar:G.phase,min:0,max:4,step:1,v:0,f:function(v){ return (v+1)+". "+GP[v|0][0]; }}); tog.push({k:"tr",ar:AB.tend,v:true},{k:"oc",ar:AB.occ,v:true});
    act={ar:G.next,fn:function(st){ st.p=(st.p+1)%5; st.t0=st.t; }}; eq=[AB.pac,AB.fly]; }
  else if(md2==="efato"){ ctl.push({k:"h",ar:AB.h,min:200,max:1500,step:50,v:600,f:function(v){ return nf(v)+" ft"; }},{k:"ld",ar:AB.ld,min:6,max:12,step:0.5,v:9,f:function(v){ return "1:"+nf(v,1); }});
    tog.push({k:"bk",ar:AB.back,v:false},{k:"dl",ar:AB.late,v:false}); act={ar:AB.fail,fn:function(st){ st.t0=st.t-0.8; }};
    eq=["Δh ≈ (arc ÷ L/D) × n^1.5 + (back ÷ L/D)",a("n = 1 ÷ cos 45° ≈ 1.41 · صعود 1:10 · مثال","n = 1 ÷ cos 45° ≈ 1.41 · climb 1:10 · example"),AB.brief]; }
  else if(md2==="glide"){ ctl.push({k:"h",ar:AB.h,min:500,max:6000,step:100,v:3000,f:function(v){ return nf(v)+" ft"; }},{k:"ld",ar:AB.ld,min:6,max:12,step:0.5,v:9,f:function(v){ return "1:"+nf(v,1); }},
      {k:"w",ar:AB.wind,min:0,max:30,step:1,v:10,f:function(v){ return nf(v)+" kt"; }}); tog.push({k:"pl",ar:AB.pull,v:false});
    eq=[a("المدى ≈ h × L/D · الانجراف ≈ الريح × الزمن","Range ≈ h × L/D · drift ≈ wind × time"),AB.key]; }
  else { ctl.push({k:"v",ar:AB.v,min:60,max:175,step:1,v:100,f:function(v){ return nf(v)+" KIAS"; }},{k:"cd",ar:AB.cond,min:0,max:2,step:1,v:0,f:function(v){ return CONDS[v|0]; }},
      {k:"fl",ar:AB.fl,min:0,max:2,step:1,v:0,f:function(v){ return v===0?AB.up0:v===1?(F10?nf(F10)+"°":"1"):(F30?nf(F30)+"°":"2"); }}); tog.push({k:"kt",ar:AB.kit,v:false}); eq=[AB.posG,AB.dLevel]; }

  function flapDeg(stage){ return stage>=3?(F30!=null?F30:36):stage>=2?(F20!=null?F20:25):stage>=1?(F10!=null?F10:13):0; }
  function flapC(s){ return s<=1?s*flapDeg(1):s<=2?lerp(flapDeg(1),flapDeg(2),s-1):lerp(flapDeg(2),flapDeg(3),Math.min(1,s-2)); }
  function flapTxt(stage){ var d=stage>=3?F30:stage>=2?F20:stage>=1?F10:0; return stage===0?AB.up0:d?nf(d)+"°":G.poh; }
  function gsv(c){ return c===-2?(VBL!=null?VBL:63):c===-3?(VY!=null?VY:66):VT; }
  function gkAt(p){ var k=Math.min(4,Math.floor(p)), f=Math.min(1,p-k), a1=GK[k], c1=GK[k+1]; return [lerp(a1[0],c1[0],f),lerp(a1[1],c1[1],f),lerp(a1[2],c1[2],f),lerp(a1[3],c1[3],f),lerp(gsv(a1[4]),gsv(c1[4]),f)]; }
  /* an airfoil with its flap at d degrees; x,y leading edge, c chord */
  function airfoil(g,x,y,c,d,C){ g.save(); g.translate(x,y); g.fillStyle=K.mix(C.panel,C.struct,0.45); g.strokeStyle=K.mix(C.panel,C.ink,0.6); g.lineWidth=1.2;
    g.beginPath(); g.moveTo(0,0); g.bezierCurveTo(c*0.05,-c*0.13,c*0.35,-c*0.14,c*0.72,-c*0.05); g.lineTo(c*0.72,c*0.03); g.bezierCurveTo(c*0.4,c*0.04,c*0.08,c*0.05,0,0); g.closePath(); g.fill(); g.stroke();
    g.translate(c*0.72,-c*0.01); g.rotate(d*DEG); g.fillStyle=K.mix(C.panel,C.ctrl,0.55); g.beginPath(); g.moveTo(0,-c*0.04); g.lineTo(c*0.3,0); g.lineTo(0,c*0.04); g.closePath(); g.fill(); g.stroke(); g.restore(); }

  /* ================= go-around ================= */
  function drawGA(g,W,H,st,C,M){ var ph=st.p|0, y0=head(g,W,C,M,AB.capG,(ph+1)+". "+GP[ph][0]+" · "+GP[ph][1],{line:ph===0?C.fuel:C.accent});
    var tw2=M.ph?0:Math.min(64,(W-2*M.pad)*0.1), b={x:M.pad,y:y0,w:W-2*M.pad-tw2-(tw2?8:0),h:H-y0-M.pad-(M.ph?22:0)}, gy=b.y+b.h-M.fs*1.2, L=Math.max(30,Math.min(b.w*0.11,64));
    var xs=b.x+b.w-L*0.7, span=xs-(b.x+L*0.4), hgt=gy-b.y-M.fs; skyBg(g,b.x,b.y,b.w,b.h,C,st,{gnd:b.y+b.h-gy});
    var xT=xs-span*0.35; g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.4); g.fillRect(b.x+4,gy,xT-b.x-4,5); g.restore(); for(var tq=0;tq<6;tq++) ln(g,[[xT-3-tq*4,gy+1],[xT-3-tq*4,gy+4]],"#FFFFFF",2);
    if(st.oc){ var oL=L*0.7, ox=xs-span*0.62; K.icon(g,ox,gy-K.iconGround(oL),oL,0,C,{fill:K.mix(C.panel,C.fuel,0.55)}); if(!M.ph) K.tx(g,AB.occ,ox,gy+M.sm+8,{c:C.fuel,s:M.sm}); }
    var u=md((st.t-(st.t0||0))*0.3,1), q=gkAt(ph+u), xa=xs-span*q[0], ya=gy-K.iconGround(L)-hgt*q[1];
    var trail=[]; for(var k=0;k<=14;k++){ var pp=gkAt(Math.max(0,ph+u-k*0.06)); trail.push([xs-span*pp[0],gy-K.iconGround(L)-hgt*pp[1]+L*0.05]); } ln(g,trail,K.alpha(C.accent,0.4),2,[3,4]);
    var a0=GK[0], a1=GK[1]; ln(g,[[xs-span*a0[0],gy-hgt*a0[1]],[xs-span*(a0[0]-a0[1]*(a1[0]-a0[0])/(a1[1]-a0[1])),gy]],K.alpha(C.ink,0.2),1.2,[5,4]);
    K.icon(g,xa,ya,L,q[2],C,{fill:C.accent,prop:true});
    if(st.tr&&(ph===1||ph===2)&&!M.ph){ var nx=xa-L*0.55, ny=ya-L*0.05; g.save(); g.strokeStyle=C.power; g.lineWidth=2; g.beginPath(); g.arc(xa,ya,L*0.62,PI*1.02,PI*1.22); g.stroke(); g.restore();
      K.arrow(g,nx+2,ny-L*0.24,nx+8,ny-L*0.34,C.power,2,6); chipRow(g,[{t:AB.noseUp+" ← "+AB.fwdP,c:C.power},{t:AB.yawL+" ← "+AB.rRud,c:C.ctrl}],b.x+b.w/2,b.y+M.sm+6,C,M,{box:[b.x+4,b.x+b.w-4]}); }
    /* inset: flap stage on an airfoil, or the side-step seen from above in the last step */
    if(!M.ph){ var iw=Math.min(b.w*0.24,150), ih=iw*0.55, ix=b.x+8, iy=b.y+(st.tr&&(ph===1||ph===2)?M.sm*2+16:8);
      g.save(); g.fillStyle=K.alpha(C.panel,0.85); K.rr(g,ix,iy,iw,ih,8); g.fill(); g.strokeStyle=C.line; g.lineWidth=1; g.stroke(); g.restore();
      if(ph<4||q[3]>0.5){ airfoil(g,ix+iw*0.12,iy+ih*0.45,iw*0.62,flapC(q[3]),C); K.tx(g,AB.flaps+" · "+flapTxt(q[3]>2.5?3:q[3]>1.5?2:q[3]>0.5?1:0),ix+iw/2,iy+ih-M.sm*0.6,{c:C.ctrl,s:M.sm,mw:iw-6}); }
      else { var rx=ix+iw*0.35, ry0=iy+6, ry1=iy+ih-6; g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.35); g.fillRect(rx-5,ry0,10,ry1-ry0); g.restore(); K.top(g,rx,iy+ih*0.55,14,0,C,{fill:K.mix(C.panel,C.fuel,0.6)});
        var sx=rx+iw*0.3, f3=md(st.t*0.3,1); ln(g,[[rx,ry1],[rx+6,iy+ih*0.7],[sx,iy+ih*0.45],[sx,ry0]],K.alpha(C.accent,0.7),1.6,[3,3]); K.top(g,lerp(rx+6,sx,Math.min(1,f3*1.6)),lerp(iy+ih*0.7,iy+ih*0.3,f3),16,f3<0.6?20:0,C,{fill:C.accent});
        K.tx(g,AB.sideStep,ix+iw/2,iy+ih+M.sm*0.8,{c:C.accent,s:M.sm,mw:iw+40}); } }
    if(tw2){ var tx=W-M.pad-tw2+14, arcs=[], marks=[]; if(WHT) arcs.push([WHT[0],WHT[1],K.alpha(C.ink,0.55),4]); if(GRN) arcs.push([GRN[0],Math.min(GRN[1],95),K.alpha(C.hyd,0.85),6]);
      if(VBL) marks.push({v:VBL,t:nf(VBL),col:C.accent}); if(VY&&ph===4) marks.push({v:VY,t:nf(VY),col:C.hyd});
      tape(g,tx,b.y+6,tw2-30,b.h-20,C,M,{lo:30,hi:95,v:q[4],marks:marks,arcs:arcs,vc:C.accent}); K.tx(g,"KIAS",tx+(tw2-30)/2,b.y+b.h-4,{c:C.muted,s:9,m:true}); }
    if(M.ph) chipRow(g,[{t:GP[ph][1],on:true}],W/2,H-M.pad-8,C,M);
  }

  /* ================= engine failure after takeoff ================= */
  function efM(st){ var h=st.h, LD=st.ld, r=410, n=Math.SQRT2, D=h*10, arc=PI*r, turn=arc/LD*Math.pow(n,1.5), bk=Math.hypot(2*r,D)/LD; return {D:D,turn:turn,need:turn+bk,R:h*LD,ok:turn+bk<=h}; }
  function drawEF(g,W,H,st,C,M){ var e=efM(st), cyc=md(st.t-(st.t0||0)+2.2,11), fl=cyc>=3, gl=fl?Math.min(1,(cyc-3)/6.5):0, bk=st.bk;
    var foc=!fl?AB.climb:bk?(AB.turnB+" · "+(e.ok?AB.mayS:AB.noReach)):(AB.ahead+" · "+AB.small);
    var y0=head(g,W,C,M,AB.capE,foc,{line:!fl?C.hyd:bk&&!e.ok?C.power:C.accent}), b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?22:0)};
    var pw=M.ph?0:Math.min(b.w*0.36,230), mb={x:b.x+pw+(pw?10:0),y:b.y,w:b.w-pw-(pw?10:0),h:b.h};
    /* top view, schematic (not to scale): runway at the bottom, climb straight ahead */
    g.save(); g.beginPath(); K.rr(g,mb.x,mb.y,mb.w,mb.h,8); g.fillStyle=K.mix(C.panel,C.hyd,0.08); g.fill(); g.clip();
    for(var q=0;q<9;q++){ var px=mb.x+((q*137)%97)/97*mb.w, py=mb.y+((q*61)%89)/89*mb.h*0.75; g.fillStyle=K.alpha(C.hyd,0.12); g.fillRect(px,py,mb.w*0.12,mb.h*0.08); }
    var cx=mb.x+mb.w*0.5, rwT=mb.y+mb.h*0.82, rwW=Math.max(10,mb.w*0.05); g.fillStyle=K.mix(C.panel,C.ink,0.35); g.fillRect(cx-rwW/2,rwT,rwW,mb.h*0.3); g.fillStyle="#FFFFFF"; for(var d2=0;d2<3;d2++) g.fillRect(cx-1,rwT+6+d2*12,2,6);
    var fy=mb.y+mb.h*0.5, rr=Math.max(9,mb.w*0.06), Rpx=Math.min(mb.h*0.46,mb.w*0.45)*cl(e.R/8000,0.45,1);
    var fx2=cx+mb.w*0.08, fy2=fy-Rpx*0.62; g.fillStyle=K.alpha(C.hyd,0.45); g.fillRect(fx2-mb.w*0.06,fy2-mb.h*0.05,mb.w*0.12,mb.h*0.1); g.strokeStyle=C.hyd; g.lineWidth=1.2; g.strokeRect(fx2-mb.w*0.06,fy2-mb.h*0.05,mb.w*0.12,mb.h*0.1);
    /* the paths */ var path=null, ax=cx, ay=fy, hd=0, endI=0, cur=0;
    if(fl&&!bk){ path=[]; for(var i=0;i<=20;i++){ var f=i/20; path.push([cx+(fx2-cx)*sm(0,1,f),lerp(fy,fy2+mb.h*0.03,f)]); } }
    else if(fl){ path=[]; for(var j=0;j<=24;j++){ var an=PI*j/24; path.push([cx-rr+rr*Math.cos(an),fy-rr*Math.sin(an)]); } var ex=cx-2*rr; for(var j2=1;j2<=16;j2++){ var f2=j2/16; path.push([lerp(ex,cx,f2),lerp(fy,rwT+2,f2)]); } }
    if(path){ var frac=bk&&!e.ok?cl(st.h/e.need,0.15,1):1, nP=path.length-1; endI=Math.max(1,Math.round(nP*frac)); cur=Math.min(endI,gl*nP);
      var ci=Math.floor(cur), cf=cur-ci, p0=path[Math.min(ci,nP-1)], p1=path[Math.min(nP,ci+1)]; ax=lerp(p0[0],p1[0],cf); ay=lerp(p0[1],p1[1],cf); hd=Math.atan2(p1[0]-p0[0],-(p1[1]-p0[1]))/DEG; }
    /* reachable area ahead of the aircraft: shrinks as height is lost */ var Rnow=Math.max(8,Rpx*(1-0.7*gl));
    if(fl&&!bk){ g.save(); g.translate(ax,ay); g.rotate(hd*DEG); g.fillStyle=K.alpha(C.hyd,0.16+0.06*Math.sin(st.t*3)); g.beginPath(); g.moveTo(0,0); g.arc(0,0,Rnow,-PI/2-0.55,-PI/2+0.55); g.closePath(); g.fill(); g.strokeStyle=K.alpha(C.hyd,0.8); g.lineWidth=1.4; g.stroke(); g.restore(); }
    g.restore(); if(!M.ph) K.tx(g,AB.field,fx2,fy2-mb.h*0.05-M.sm*0.8,{c:C.hyd,s:M.sm});
    if(!fl){ var cu=cyc/3; K.top(g,cx,lerp(rwT+mb.h*0.06,fy,cu),Math.max(22,mb.w*0.09),0,C,{fill:C.accent}); ln(g,[[cx,rwT],[cx,lerp(rwT,fy,cu)]],K.alpha(C.accent,0.5),1.6,[4,3]); }
    if(path){ ln(g,[[cx,rwT],[cx,fy]],K.alpha(C.accent,0.4),1.4,[4,3]); ln(g,path.slice(0,endI+1),bk&&!e.ok?K.alpha(C.power,0.8):K.alpha(C.hyd,0.8),2,[5,3]);
      if(bk&&!e.ok&&cur>=endI-0.01){ var xp=path[endI]; ln(g,[[xp[0]-6,xp[1]-6],[xp[0]+6,xp[1]+6]],C.power,2.5); ln(g,[[xp[0]-6,xp[1]+6],[xp[0]+6,xp[1]-6]],C.power,2.5); }
      else K.top(g,ax,ay,Math.max(22,mb.w*0.09),hd,C,{fill:C.accent});
      if(!M.ph&&!bk){ g.save(); g.fillStyle=K.alpha(C.hyd,0.35); g.fillRect(mb.x+8,mb.y+mb.h-M.sm-10,12,9); g.restore(); K.tx(g,AB.reach,mb.x+24,mb.y+mb.h-M.sm*0.5-6,{c:C.hyd,s:M.sm,a:"left",mw:mb.w*0.45}); } }
    if(fl) K.ping(g,cx,fy,7,cyc,C.power);
    /* side panel: attitude, airspeed and the height comparison */
    if(pw){ var sx=b.x, aR=Math.min(pw*0.2,b.h*0.15), aX=sx+aR+6, aY=b.y+aR+6, late=st.dl, ff=fl?Math.min(1,(cyc-3)/(late?3.2:0.8)):0;
      var pit=!fl?8:late?lerp(8,10,ff):lerp(8,-3,ff); adi(g,aX,aY,aR,pit,0,C);
      var vy=VY!=null?VY:66, Vc=!fl?vy:late?lerp(vy,GRN?GRN[0]:52,ff):lerp(vy,E70!=null?E70:63,ff), tX=aX+aR+20, tW=26, tH=aR*2, mk=[]; if(E70) mk.push({v:E70,t:nf(E70),col:C.accent}); if(E65) mk.push({v:E65,col:K.alpha(C.accent,0.7),dash:[3,2]});
      tape(g,tX+14,aY-aR,tW,tH,C,M,{lo:30,hi:95,v:Vc,marks:mk,arcs:GRN?[[GRN[0],Math.min(GRN[1],95),K.alpha(C.hyd,0.8),5]]:[],vc:late&&fl?C.power:C.accent});
      var msg=!fl?AB.climb:late?AB.stall:AB.lower; K.plate(g,msg,sx+pw/2,aY+aR+M.sm+8,C,{s:M.sm,c:late&&fl?C.power:C.ink,line:late&&fl?C.power:C.line,box:[sx,sx+pw],mw:pw-6});
      /* bars */ var by=aY+aR+M.sm*2+26, bw=pw-12, hmax=Math.max(st.h,e.need)*1.1;
      [[AB.have,st.h,C.hyd],[AB.need,e.need,e.ok?C.hyd:C.power],[AB.turnLoss,e.turn,C.fuel]].forEach(function(rw,ri){ var yy=by+ri*(M.sm+20);
        K.tx(g,rw[0]+" · "+nf(Math.round(rw[1]/10)*10)+" ft",sx+pw-4,yy,{c:C.muted,s:M.sm,a:"right",mw:pw-8}); meter(g,sx+4,yy+M.sm*0.9+2,bw,rw[1]/hmax,C,M,rw[2],null,{h:7}); }); }
    if(M.ph) chipRow(g,[{t:fl?(bk?(e.ok?AB.turnB:AB.noReach):AB.lower):AB.climb,on:true,c:bk&&!e.ok&&fl?C.power:null}],W/2,H-M.pad-8,C,M);
  }

  /* ================= best glide and field choice ================= */
  var FLD=[{n:AB.fA,x:-1.3,y:1.5,w:0.6,h:0.4,q:1},{n:AB.fB,x:2.2,y:-3.0,w:1.6,h:1.0,q:3},{n:AB.fC,x:-4.8,y:-3.6,w:2.8,h:0.22,q:2}];
  function glM(st){ var V=VBG!=null?VBG:66, LD=st.ld, core=function(xr){ var LDe=LD*2/(xr*xr+1/(xr*xr)), sink=V*xr*101.3/LDe, T=st.h/sink; return {LDe:LDe,R:st.h*LDe/6076,T:T,dr:st.w*T/60}; }, c0=core(1), c1=st.pl?core(0.8):c0, LDe=c1.LDe, R=c1.R, T=c1.T, dr=c1.dr;
    var best=null; FLD.forEach(function(f){ var dx=f.x, dy=f.y+dr, ok=Math.hypot(dx,dy)<=R; f.ok=ok; if(ok&&(!best||f.q>best.q)) best=f; }); return {R:R,T:T,dr:dr,best:best,LDe:LDe,R0:c0.R,dr0:c0.dr}; }
  /* the plate: the chosen field, and after a pull-back why the glide got shorter; too long for one line on a phone, the second part alone
     (the field stays lit on the map and in the readouts) */
  function drawGL(g,W,H,st,C,M){ var e=glM(st), f1=e.best?AB.pick+" · "+e.best.n:AB.none, foc=st.pl?(K.tw(g,f1+" · "+AB.shorter,8.5,600,false)+12>W-2*M.pad-8?AB.shorter:f1+" · "+AB.shorter):f1,
    y0=head(g,W,C,M,AB.capL,foc,{line:e.best?C.hyd:C.power}), b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?22:0)};
    var sw=M.ph?0:Math.min(b.w*0.34,220), mb={x:b.x+sw+(sw?10:0),y:b.y,w:b.w-sw-(sw?10:0),h:b.h}, cx=mb.x+mb.w/2, cy=mb.y+mb.h/2, sc=Math.min(mb.w,mb.h)*0.45/6;
    g.save(); g.beginPath(); K.rr(g,mb.x,mb.y,mb.w,mb.h,8); g.fillStyle=K.mix(C.panel,C.hyd,0.07); g.fill(); g.clip();
    g.strokeStyle=K.alpha(C.ink,0.07); g.lineWidth=1; for(var gi=-8;gi<=8;gi++){ g.beginPath(); g.moveTo(cx+gi*sc,mb.y); g.lineTo(cx+gi*sc,mb.y+mb.h); g.moveTo(mb.x,cy+gi*sc); g.lineTo(mb.x+mb.w,cy+gi*sc); g.stroke(); }
    /* range circle, drifted downwind (wind from the top of the map) */ var ccy=cy+e.dr*sc;
    if(st.pl){ ring(g,cx,cy+e.dr0*sc,e.R0*sc,K.alpha(C.hyd,0.6),1.4,[5,4]); }
    g.fillStyle=K.alpha(C.hyd,0.14+0.04*Math.sin(st.t*2.5)); g.beginPath(); g.arc(cx,ccy,Math.max(2,e.R*sc),0,PI2); g.fill(); ring(g,cx,ccy,e.R*sc,st.pl?C.fuel:C.hyd,2);
    FLD.forEach(function(f){ var fx=cx+f.x*sc, fy=cy-f.y*sc, fw=f.w*sc, fh=f.h*sc, on=e.best===f; g.fillStyle=f.q===2?K.mix(C.panel,C.ink,on?0.6:0.4):K.alpha(C.hyd,on?0.6:f.ok?0.4:0.2); g.fillRect(fx-fw/2,fy-fh/2,fw,fh);
      if(f.q===1){ for(var tq=0;tq<4;tq++) dot(g,fx-fw/2-4,fy-fh/2+tq*fh/3,3,K.alpha(C.hyd,0.9)); }
      g.strokeStyle=on?C.accent:f.ok?C.hyd:K.alpha(C.ink,0.3); g.lineWidth=on?2.4:1.2; g.strokeRect(fx-fw/2,fy-fh/2,fw,fh); });
    g.restore();
    FLD.forEach(function(f){ if(M.ph&&e.best!==f) return; var fx=cx+f.x*sc, fy=cy-f.y*sc; K.tx(g,f.n,cl(fx,mb.x+50,mb.x+mb.w-50),cl(fy+f.h*sc/2+M.sm*0.9,mb.y+M.sm,mb.y+mb.h-M.sm*0.6),{c:e.best===f?C.accent:f.ok?C.ink:C.muted,s:M.sm,w:e.best===f?700:400,mw:110}); });
    /* aircraft gliding in a slow circle above the start point, wind arrows */ var an=st.t*0.4; K.top(g,cx+Math.cos(an)*12,cy+Math.sin(an)*12,Math.max(22,mb.w*0.09),Math.atan2(-Math.sin(an),Math.cos(an))/DEG,C,{fill:C.accent});
    if(st.w>0){ for(var q=0;q<3;q++){ var fq=md(st.t*0.5+q/3,1), wx=mb.x+mb.w*(0.12+0.06*q), wy=mb.y+10+fq*mb.h*0.3; K.arrow(g,wx,wy,wx,wy+16,K.alpha(C.ctrl,0.4+0.6*(1-fq)),1.6,6); }
      if(!M.ph) K.tx(g,AB.drift,mb.x+mb.w-6,mb.y+M.sm,{c:C.ctrl,s:M.sm,a:"right",mw:mb.w*0.6}); }
    /* side panel: the glide line and the numbers */
    if(sw){ var sb={x:b.x,y:b.y,w:sw,h:b.h*0.5}, gy=sb.y+sb.h-6, Lg=Math.max(24,sw*0.16); skyBg(g,sb.x,sb.y,sb.w,sb.h,C,st,{gnd:6});
      var hx=sb.x+sb.w-Lg*0.7, hy=sb.y+Lg*0.5+6, tdx=sb.x+8, slope=(gy-hy)/(hx-tdx), u=md(st.t*0.1,1), px=lerp(hx,tdx,u), py=lerp(hy,gy-K.iconGround(Lg)*0.6,u);
      ln(g,[[hx,hy],[tdx,gy]],K.alpha(C.hyd,0.8),1.6,[5,4]); if(st.pl){ ln(g,[[hx,hy],[lerp(hx,tdx,e.LDe/st.ld*0.98),gy]],K.alpha(C.fuel,0.9),1.6); }
      K.icon(g,px,py,Lg,-Math.atan(slope)/DEG*0.6,C,{fill:C.accent}); K.tx(g,AB.ld,sb.x+sb.w/2,sb.y+sb.h*0.62-M.sm-4,{c:C.muted,s:8.5,mw:sw-8}); K.tx(g,"1 : "+nf(e.LDe,1),sb.x+sb.w/2,sb.y+sb.h*0.62,{c:C.hyd,s:M.sm,m:true});   /* the ratio has its name above it */
      var ry=sb.y+sb.h+M.sm+8, rows=[[AB.speedFly,VBG?K.ft("speed.best_glide"):G.poh],[AB.range,nf(e.R,1)+" NM"],[AB.time,nf(e.T,1)+" min"]];
      rows.forEach(function(r2,ri){ var yy=ry+ri*(M.sm*2+12); K.tx(g,r2[0],sb.x+sb.w-4,yy,{c:C.muted,s:M.sm,a:"right",mw:sw-8}); K.tx(g,r2[1],sb.x+sb.w-4,yy+M.sm+4,{c:ri===0?C.accent:C.ink,s:M.sm+1,w:600,a:"right",mw:sw-8}); }); }
    if(M.ph) chipRow(g,[{t:AB.range+" · "+nf(e.R,1)+" NM",on:true}],W/2,H-M.pad-8,C,M);
  }

  /* ================= emergency descent ================= */
  function dLim(st){ var cd=st.cd|0, lim=cd===0?VNE:VA, why=cd===0?AB.margin:cd===1?AB.lighter:AB.slower; if(st.fl===1&&VF1&&(!lim||VF1<lim)) lim=VF1; if(st.fl===2&&VF2&&(!lim||VF2<lim)) lim=VF2; return {lim:lim,why:why,over:lim!=null&&st.v>lim}; }
  function drawDS(g,W,H,st,C,M){ if(st.kt) return drawKit(g,W,H,st,C,M); var d=dLim(st), y0=head(g,W,C,M,AB.capD,CONDS[st.cd|0]+" · "+(d.over?AB.over:AB.inLim),{line:d.over?C.power:C.hyd,c:d.over?C.power:C.ink});
    var tw2=Math.min(80,(W-2*M.pad)*0.16), b={x:M.pad,y:y0,w:W-2*M.pad-tw2-10,h:H-y0-M.pad-(M.ph?22:0)};
    skyBg(g,b.x,b.y,b.w,b.h,C,st,{gnd:M.fs*1.4}); var gy=b.y+b.h-M.fs*1.4, cx=b.x+b.w*0.55, rx=Math.min(b.w*0.26,140), ry=rx*0.22, top=b.y+M.fs, rate=cl((st.v-50)/(VNE!=null?VNE:160),0.2,1)*(st.fl?0.85:1), pitchY=(gy-top)*0.18*(0.6+rate);
    /* the helix */ var turns=(gy-top-ry*2)/pitchY, ph0=st.t*1.3, pts=[], k; for(k=0;k<=Math.floor(turns*40);k++){ var th=k/40*PI2; pts.push([cx+rx*Math.cos(th+ph0*0),top+ry+th/PI2*pitchY+ry*Math.sin(th)]); }
    ln(g,pts,K.alpha(C.accent,0.35),1.6,[4,4]);
    var thA=md(st.t*1.1,turns*PI2), ax=cx+rx*Math.cos(thA), ay=top+ry+thA/PI2*pitchY+ry*Math.sin(thA), back=Math.sin(thA)<0, Lh=Math.max(26,Math.min(b.w*0.12,56));
    K.icon(g,ax,ay,Lh,-6,C,{fill:C.accent,flip:Math.cos(thA+PI/2)>0,al:back?0.55:1});
    var tgtY=gy-(gy-top)*0.16; ln(g,[[b.x+6,tgtY],[b.x+b.w-6,tgtY]],K.alpha(C.fuel,0.8),1.4,[6,4]); K.tx(g,AB.tgt,b.x+8,tgtY-M.sm*0.8,{c:C.fuel,s:M.sm,a:"left"}); if(!M.ph) K.tx(g,AB.dLevel,b.x+8,tgtY+M.sm+2,{c:C.muted,s:M.sm,a:"left",mw:b.w*0.5});
    if(!M.ph){ var rs=Math.min(b.w*0.2,110); rear(g,b.x+rs*0.6+6,b.y+rs*0.4+6,rs,-28,C,{prop:st.t*30}); K.tx(g,AB.dBank,b.x+rs*0.6+6,b.y+rs*0.4+6+rs*0.32,{c:C.muted,s:M.sm,mw:rs*1.3});
      meter(g,b.x+b.w-130,b.y+M.sm+6,70,rate,C,M,C.accent,null); K.tx(g,AB.rate,b.x+b.w-136,b.y+M.sm+6,{c:C.muted,s:M.sm,a:"right",mw:b.w*0.3}); }
    /* the airspeed tape */ var tx=W-M.pad-tw2+22, ty=b.y+4, th2=b.h-22, arcs=[], marks=[];
    if(WHT) arcs.push([WHT[0],WHT[1],K.alpha(C.ink,0.6),4]); if(GRN) arcs.push([GRN[0],GRN[1],K.alpha(C.hyd,0.85),7]); if(YEL) arcs.push([YEL[0],YEL[1],K.alpha(C.fuel,0.9),7]);
    if(VNE) marks.push({v:VNE,t:nf(VNE),col:C.power}); if(VA) marks.push({v:VA,t:st.fl===1?null:nf(VA),col:C.ctrl,dash:[3,2]}); if(st.fl===1&&VF1) marks.push({v:VF1,t:nf(VF1),col:C.ink,dash:[2,2]}); if(st.fl===2&&VF2) marks.push({v:VF2,t:nf(VF2),col:C.ink,dash:[2,2]});
    var Yf=tape(g,tx,ty,tw2-30,th2,C,M,{lo:40,hi:175,v:st.v,marks:marks,arcs:arcs,vc:d.over?C.power:C.accent});
    if(d.lim){ g.save(); g.fillStyle=K.alpha(C.power,0.16); g.fillRect(tx,ty,tw2-30,Math.max(0,Yf(d.lim)-ty)); g.restore(); }
    K.tx(g,"KIAS",tx+(tw2-30)/2,b.y+b.h-4,{c:C.muted,s:9,m:true});
    if(M.ph) chipRow(g,[{t:d.why,on:!d.over,c:d.over?C.power:null}],b.x+b.w/2,H-M.pad-8,C,M,{box:[M.pad,b.x+b.w]});
  }
  function drawKit(g,W,H,st,C,M){ var y0=head(g,W,C,M,AB.capD,AB.kit+" · "+AB.stay,{line:C.hyd}), b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad};
    var aw=M.ph?b.w:b.w*0.5, L=Math.min(aw*0.8,b.h*0.95), cx=b.x+b.w-aw/2, cy=b.y+b.h*0.5, eltY=cy+L*0.4, cabY=cy-L*0.08, bagY=cy+L*0.12;
    K.top(g,cx,cy-L*0.1,L,0,C,{fill:K.mix(C.panel,C.struct,0.35)});
    K.ping(g,cx,eltY,Math.max(6,L*0.04),st.t+2,C.power); dot(g,cx,eltY,4,C.power); dot(g,cx-L*0.05,cabY,4,C.fuel); ring(g,cx,bagY,5,C.hyd,2);
    if(!M.ph){ var lx=b.x+b.w-aw-8; [[AB.elt,eltY,C.power,cx],[AB.ext+" · "+AB.yourAc,cabY,C.fuel,cx-L*0.05],[AB.bag,bagY,C.hyd,cx]].forEach(function(r2){ ln(g,[[r2[3]-6,r2[1]],[lx+4,r2[1]]],K.alpha(r2[2],0.6),1.2,[3,3]); K.tx(g,r2[0],lx,r2[1],{c:r2[2],s:M.sm,a:"right",mw:b.w-aw-30}); });
      var ky=b.y+M.sm+8; [AB.k1,AB.k2,AB.k3].forEach(function(t2,ki){ K.plate(g,t2,b.x+(b.w-aw)/2,ky+ki*(M.sm*1.6+8),C,{s:M.sm,c:C.ink,line:C.line,box:[b.x,b.x+b.w-aw-6],mw:b.w-aw-16}); });
      K.plate(g,"ELT · "+K.ft("elt.freqs_im"),b.x+(b.w-aw)/2,ky+3*(M.sm*1.6+8),C,{s:M.sm,c:C.power,line:C.power,m:true,box:[b.x,b.x+b.w-aw-6]}); }
    else chipRow(g,[{t:AB.manual,c:C.power}],W/2,H-M.pad-8,C,M);
  }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.bx=0; st.t0=0; },
    step:function(st,dt){ st.bx=(st.bx||0)+dt*(md2==="descent"?4:8); },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(md2==="goaround") drawGA(g,W,H,st,C,M); else if(md2==="efato") drawEF(g,W,H,st,C,M); else if(md2==="glide") drawGL(g,W,H,st,C,M); else drawDS(g,W,H,st,C,M); },
    ro:function(st){
      if(md2==="goaround"){ var ph=st.p|0, stg=[3,3,2,1,0][ph], sp=ph<=1?(A30?K.ft("speed.approach_flaps30"):G.poh):ph<=3?(VBL?K.ft("speed.balked_landing"):G.poh):(VY?K.ft("speed.vy_sl"):G.poh);
        return [[G.phase,(ph+1)+". "+GP[ph][0]],[G.act,GP[ph][1]],[AB.power,ph===0?AB.appr:AB.full],[AB.flaps,flapTxt(stg)],[AB.spd,sp]]; }
      if(md2==="efato"){ var e=efM(st); return [[AB.speedFly,E70?K.ft("speed.engine_fail_after_to_noflap"):G.poh],[AB.have,nf(st.h)+" ft"],[AB.need,nf(Math.round(e.need/10)*10)+" ft"],[AB.turnLoss,nf(Math.round(e.turn/10)*10)+" ft"],[AB.result,st.bk?(e.ok?AB.maybe:AB.noReach):AB.ahead]]; }
      if(md2==="glide"){ var e2=glM(st); return [[AB.speedFly,VBG?K.ft("speed.best_glide"):G.poh],[AB.range,nf(e2.R,1)+" NM"],[AB.time,nf(e2.T,1)+" min"],[AB.pick,e2.best?e2.best.n:AB.none],[G.mean,st.pl?AB.shorter:AB.trim]]; }
      var d=dLim(st); if(st.kt) return [[AB.elt,K.ft("elt.freqs_im")],[AB.ext,AB.yourAc],[AB.kit,AB.k3],[G.act,AB.manual]];
      return [[AB.cond,CONDS[st.cd|0]],[AB.lim,d.lim?nf(d.lim)+" KIAS":G.poh],[G.state,d.over?AB.over:AB.inLim],[G.mean,d.why],[G.act,AB.dIdle]];
    }
  };
};

/* =====================================================================================================================
   airport — P = {mode: markings|pattern|lightgun|incursion}
   FAA model (AIM / PHAK / AFH). Pattern altitudes, distances, entry angles and click counts are not verified, so none is printed.
   Runway numbers and taxiway letters are examples.
   ===================================================================================================================== */
var AI={capM:a("علامات المطار ولوحاته وإنارته","Airport markings, signs and lighting"),capP:a("دائرة المطار","The traffic pattern"),capL:a("إشارات المصباح من البرج","Light-gun signals from the tower"),capI:a("تجنب التوغل على المدرج","Runway incursion avoidance"),
 topic:a("الموضوع","Topic"),see:a("ماذا ترى","What you see"),mean:a("المعنى","Meaning"),act:a("ماذا تفعل","What to do"),night:a("ليلاً","At night"),hgt:a("الارتفاع على الاقتراب · نسبي","Height on the approach · relative"),
 m0:a("أبيض للمدرج وأصفر للممرات","White for the runway, yellow for taxiways"),m1:a("العتبة المزاحة","The displaced threshold"),m2:a("الأسهم الصفراء على شكل V","Yellow V-shaped chevrons"),m3:a("علامة موقع الانتظار","The runway holding position marking"),m4:a("اللوحات الست","The six kinds of sign"),m5:a("مؤشر الانحدار البصري","The visual glide-slope indicator"),
 s0:a("رقم المدرج، العتبة، نقطة التصويب، خط المنتصف","Runway number, threshold, aiming point, centreline"),s1:a("أسهم بيضاء تقود إلى خط عرضي","White arrows leading to a crossing bar"),s2:a("قبل طرف المدرج","Before the end of the runway"),s3:a("خطان متصلان وخطان متقطعان","Two solid and two dashed lines"),
 s4:a("أحمر، أسود، أصفر","Red, black, yellow"),s5:a("أبيض وأحمر حسب ارتفاعك","White and red depending on your height"),
 e0:a("خط أصفر يعني أنك على ممر أو قرب حد","A yellow line means you are on a taxiway or near a limit"),e1:a("للدرج والإقلاع، لا للملامسة","For taxi and takeoff, not for touchdown"),e2:a("حماية من النفث: لا درج ولا إقلاع ولا هبوط","Blast protection: no taxi, takeoff or landing"),
 e3:a("المتصلان من جهة الممر: قف قبلهما","The solid pair faces the taxiway: stop before it"),e4:a("الأحمر أمر، والأسود موقعك، والأصفر اتجاه أو معلومة","Red is an order, black is where you are, yellow is direction or information"),e5:a("أحمر فوق أبيض: على المسار","Red over white: on the path"),
 a0:a("أبقِ العجلة الأمامية على الخط الأصفر","Keep the nosewheel on the yellow line"),a1:a("المس الأرض بعد الخط العرضي","Touch down after the crossing bar"),a2:a("لا تستعمل هذا الجزء","Do not use this part"),a3:a("لا تعبر إلا بتصريح صريح","Do not cross without an explicit clearance"),
 a4:a("الحمراء: لا تتجاوزها دون تصريح","Red: do not pass without a clearance"),a5:a("لا تنزل تحت المسار","Stay on or above the path"),
 sgM:a("إلزامية","Mandatory"),sgL:a("موقع","Location"),sgD:a("اتجاه","Direction"),sgT:a("وجهة","Destination"),sgI:a("معلومات","Information"),sgR:a("المسافة المتبقية","Distance remaining"),
 pH:a("عالٍ","High"),pSH:a("عالٍ قليلاً","Slightly high"),pOn:a("على المسار","On the path"),pSL:a("منخفض قليلاً","Slightly low"),pL:a("منخفض: خطر العوائق","Low: obstacle danger"),
 lEdge:a("حافة المدرج بيضاء","Runway edges white"),lThr:a("العتبة خضراء","Threshold green"),lEnd:a("النهاية حمراء","Runway end red"),lTwy:a("الممرات زرقاء","Taxiways blue"),lGuard:a("أصفر وامض عند الانتظار","Flashing yellow at the hold"),lBcn:a("المنارة: أبيض وأخضر","Beacon: white and green"),pcl:a("إنارة يشغّلها الطيار: التفاصيل في دليل المطارات","Pilot-controlled lighting: details in the Chart Supplement"),
 ex:a("الأرقام والحروف مثال","Numbers and letters are examples"),
 leg:a("الضلع","Leg"),l0:a("الدخول","Entry"),l1:a("الضلع الموازي","Downwind"),l2:a("الضلع الأساسي","Base"),l3:a("الاقتراب النهائي","Final"),l4:a("ضلع المغادرة","Departure"),l5:a("الضلع المستعرض","Crosswind"),l6:a("الخروج","Departing the pattern"),
 d0:a("بزاوية مائلة إلى منتصف الموازي، على ارتفاع الدائرة","At an angle to mid-downwind, at pattern height"),d1:a("راقب الحركة وأنجز قائمة ما قبل الهبوط","Before-landing checklist, watch for traffic"),d2:a("انعطف إذا صار المدرج خلفك بزاوية مناسبة","Turn when the runway is suitably behind you"),
 d3:a("ميلان معتدل، لا تتجاوز خط المدرج","Moderate bank, do not overshoot the centreline"),d4:a("مستقيماً على امتداد خط المنتصف","Straight along the extended centreline"),d5:a("بعد نهاية المدرج وقرب ارتفاع الدائرة","After the runway end and near pattern height"),d6:a("مستقيماً أو بانعطاف نحو جهة الدائرة","Straight out or turning toward the pattern side"),
 ann:a("أعلن موقعك في كل ضلع","Announce your position on every leg"),rt:a("دائرة يمين منشورة","Published right-hand pattern"),ov:a("خطأ: تجاوز خط المدرج","Error: overshooting the centreline"),ovFix:a("صحّح بلطف، وإلا فأعد المحاولة","Correct gently or go around"),
 sock:a("كيس الريح والدائرة المقسّمة","Windsock and segmented circle"),wnd:a("الهبوط نحو الريح","Land into the wind"),lft:a("انعطافات يسار","Left turns"),rgt:a("انعطافات يمين","Right turns"),rw:a("المدرج","Runway"),noAlt:a("الارتفاعات والمسافات من دليل المطارات","Heights and distances from the Chart Supplement"),
 sig:a("الإشارة","Signal"),g1:a("أخضر ثابت","Steady green"),g2:a("أخضر وامض","Flashing green"),r1:a("أحمر ثابت","Steady red"),r2:a("أحمر وامض","Flashing red"),w2:a("أبيض وامض","Flashing white"),rg:a("أحمر وأخضر بالتناوب","Alternating red and green"),
 air:a("في الجو","In the air"),gnd:a("على الأرض","On the ground"),ia1:a("مسموح لك بالهبوط","Cleared to land"),ia2:a("ارجع لتهبط، وانتظر الأخضر الثابت","Return for landing, wait for steady green"),ia3:a("أعطِ الطريق لغيرك وواصل الدوران","Give way and keep circling"),ia4:a("المطار غير آمن: لا تهبط","Airport unsafe: do not land"),
 ia5:a("في الجو ليس له معنى","No meaning in the air"),ia6:a("احذر بشدة","Exercise extreme caution"),ig1:a("مسموح لك بالإقلاع","Cleared for takeoff"),ig2:a("مسموح لك بالدرج","Cleared to taxi"),ig3:a("توقف","Stop"),ig4:a("ابتعد عن المدرج المستعمل","Taxi clear of the runway in use"),ig5:a("عد إلى نقطة انطلاقك","Return to your starting point"),
 ack:a("التأكيد","Acknowledge"),kAD:a("هزّ الجناحين","Rock the wings"),kGD:a("حرّك الجنيحين أو الدفة","Move the ailerons or rudder"),kN:a("أطفئ الأضواء وأشعلها","Flash the lights"),dayN:a("ليلاً","At night"),tower:a("البرج","Tower"),noRw:a("الضوء لا يخبرك بالمدرج ولا بالريح","The light does not tell you the runway or the wind"),
 i0:a("خطط قبل الحركة","Plan before moving"),i1:a("عند خط الانتظار","At the hold line"),i2:a("قبل العبور","Before crossing"),i3:a("دخول المدرج","Entering the runway"),i4:a("بعد الهبوط","After landing"),
 id0:a("مخطط المطار والنقاط الساخنة والنوتام","Airport diagram, hot spots and NOTAMs"),id1:a("قف قبل الخطين المتصلين، ولا يتجاوزهما أي جزء","Stop before the solid lines, no part of the aircraft past them"),id2:a("التصريح لطائرتك ولهذا المدرج، وانظر إلى الاقتراب","The clearance is for you and this runway, and look at the approach"),
 id3:a("طابق الاتجاه مع رقم المدرج","Match the heading with the runway number"),id4:a("لا تتوقف حتى تتجاوز الخطين المتقطعين","Do not stop until past the dashed lines"),hot:a("نقطة ساخنة","Hot spot"),clr:a("تصريح العبور","Crossing clearance"),err:a("خطأ: تجاوز الخط","Error: past the line"),
 inc:a("توغل: طائرة على النهائي","Incursion: aircraft on final"),hold:a("انتظر قبل الخط","Hold short"),cross:a("اعبر دون توقف","Cross without stopping"),lost:a("إن تهت فتوقف واسأل","If lost, stop and ask"),final:a("طائرة على النهائي","Aircraft on final"),you:a("طائرتك","Your aircraft"),
 hdgOk:a("الاتجاه يطابق رقم المدرج","The heading matches the runway number"),hdg27:a("الاتجاه يطابق رقم المدرج 27","The heading matches runway 27"),clear:a("خارج المدرج","Clear of the runway"),notClr:a("لم تغادر منطقة المدرج بعد","Still inside the runway area")};

LAB.airport=function(P){
  P=P||{}; var md2=P.mode||"markings", ctl=[], tog=[], pre=[], act=null, eq=[];
  var MT=[[AI.m0,AI.s0,AI.e0,AI.a0],[AI.m1,AI.s1,AI.e1,AI.a1],[AI.m2,AI.s2,AI.e2,AI.a2],[AI.m3,AI.s3,AI.e3,AI.a3],[AI.m4,AI.s4,AI.e4,AI.a4],[AI.m5,AI.s5,AI.e5,AI.a5]];
  var LG=[[AI.l0,AI.d0],[AI.l1,AI.d1],[AI.l2,AI.d2],[AI.l3,AI.d3],[AI.l4,AI.d4],[AI.l5,AI.d5],[AI.l6,AI.d6]];
  var SG=[{n:AI.g1,c:["#2ECC71"],f:0,a:AI.ia1,g:AI.ig1},{n:AI.g2,c:["#2ECC71"],f:1,a:AI.ia2,g:AI.ig2},{n:AI.r1,c:["#E74C3C"],f:0,a:AI.ia3,g:AI.ig3},{n:AI.r2,c:["#E74C3C"],f:1,a:AI.ia4,g:AI.ig4},{n:AI.w2,c:["#FFFFFF"],f:1,a:AI.ia5,g:AI.ig5},{n:AI.rg,c:["#E74C3C","#2ECC71"],f:2,a:AI.ia6,g:AI.ia6}];
  var IS=[[AI.i0,AI.id0],[AI.i1,AI.id1],[AI.i2,AI.id2],[AI.i3,AI.id3],[AI.i4,AI.id4]];
  if(md2==="markings"){ ctl.push({k:"i",ar:AI.topic,min:0,max:5,step:1,v:0,f:function(v){ return (v+1)+". "+MT[v|0][0]; }},{k:"h",ar:AI.hgt,min:-2,max:2,step:0.25,v:0,f:function(v){ return (v>=0?"+":"−")+nf(Math.abs(v),2); }});
    tog.push({k:"nt",ar:AI.night,v:false}); act={ar:G.next,fn:function(st){ st.i=(st.i+1)%6; }}; eq=[AI.ex,AI.pcl]; }
  else if(md2==="pattern"){ ctl.push({k:"i",ar:AI.leg,min:0,max:6,step:1,v:1,f:function(v){ return (v+1)+". "+LG[v|0][0]; }}); tog.push({k:"rt",ar:AI.rt,v:false},{k:"ov",ar:AI.ov,v:false});
    act={ar:G.next,fn:function(st){ st.i=(st.i+1)%7; st.t0=st.t; }}; eq=[AI.ann,AI.noAlt]; }
  else if(md2==="lightgun"){ ctl.push({k:"s",ar:AI.sig,min:0,max:5,step:1,v:0,f:function(v){ return SG[v|0].n; }}); tog.push({k:"ai",ar:AI.air,v:true},{k:"nt",ar:AI.night,v:false});
    act={ar:G.next,fn:function(st){ st.s=(st.s+1)%6; }}; eq=[AI.noRw]; }
  else { ctl.push({k:"i",ar:G.step,min:0,max:4,step:1,v:1,f:function(v){ return (v+1)+". "+IS[v|0][0]; }}); tog.push({k:"cl",ar:AI.clr,v:false},{k:"er",ar:AI.err,v:false});
    act={ar:G.next,fn:function(st){ st.i=(st.i+1)%5; st.t0=st.t; }}; eq=[AI.lost,AI.ex]; }

  /* ---------- shared drawing: a runway seen from above, horizontal; landing direction toward the left ---------- */
  function lamp(g,x,y,col,r,on){ g.save(); if(on!==false){ g.fillStyle=K.alpha(col,0.25); g.beginPath(); g.arc(x,y,r*2.4,0,PI2); g.fill(); } g.fillStyle=on===false?K.alpha(col,0.25):col; g.strokeStyle="rgba(0,0,0,0.55)"; g.lineWidth=1; g.beginPath(); g.arc(x,y,r,0,PI2); g.fill(); g.stroke(); g.restore(); }
  function num(g,txt,x,y,rot,sz){ if(sz<9) return; g.save(); g.translate(x,y); g.rotate(rot); g.fillStyle="#FFFFFF"; g.font="700 "+Math.round(sz)+"px sans-serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText(txt,0,0); g.restore(); }
  function runway(g,x0,x1,yc,w,C,o){ o=o||{}; var asph=o.night?"#2A2E35":"#5A5F66"; g.save(); g.fillStyle=asph; g.fillRect(x0,yc-w/2,x1-x0,w);
    var dx=o.disp?(x1-x0)*0.16:0, thr=x1-dx; /* right (approach) end */
    if(o.chev){ var cw=(x1-x0)*0.07; g.fillStyle=o.night?"#262A30":"#4A4F56"; g.fillRect(x1,yc-w/2,cw,w); g.strokeStyle="#F2C200"; g.lineWidth=Math.max(1.5,w*0.05); for(var k=0;k<3;k++){ var cx=x1+cw*(0.25+k*0.3); g.beginPath(); g.moveTo(cx+cw*0.15,yc-w*0.42); g.lineTo(cx,yc); g.lineTo(cx+cw*0.15,yc+w*0.42); g.stroke(); } }
    g.fillStyle="#FFFFFF"; if(o.disp){ for(var a1=0;a1<3;a1++){ var ax=x1-dx*(0.25+a1*0.3); g.fillRect(ax,yc-1,dx*0.16,2); g.beginPath(); g.moveTo(ax-w*0.08,yc); g.lineTo(ax,yc-w*0.06); g.lineTo(ax,yc+w*0.06); g.closePath(); g.fill(); } g.fillRect(thr-3,yc-w/2,3,w); }
    for(var s=0;s<4;s++){ var sy=yc-w*0.42+s*w*0.07; g.fillRect(thr-w*0.32,sy,w*0.26,w*0.04); g.fillRect(thr-w*0.32,yc+w*0.42-s*w*0.07-w*0.04,w*0.26,w*0.04); }
    for(var s2=0;s2<4;s2++){ var sy2=yc-w*0.42+s2*w*0.07; g.fillRect(x0+w*0.06,sy2,w*0.26,w*0.04); g.fillRect(x0+w*0.06,yc+w*0.42-s2*w*0.07-w*0.04,w*0.26,w*0.04); }
    num(g,"27",thr-w*0.55,yc,-PI/2,w*0.34); num(g,"09",x0+w*0.55,yc,PI/2,w*0.34);
    var ap=thr-(x1-x0)*0.2; g.fillRect(ap-w*0.3,yc-w*0.36,w*0.3,w*0.12); g.fillRect(ap-w*0.3,yc+w*0.24,w*0.3,w*0.12);
    for(var c=x0+w*0.85;c<thr-w*0.8;c+=w*0.6) if(Math.abs(c-(ap-w*0.15))>w*0.4) g.fillRect(c,yc-1,w*0.35,2);
    g.restore();
    if(o.night){ for(var e=x0;e<=x1;e+=(x1-x0)/12){ lamp(g,e,yc-w/2-3,"#FFFFFF",2.2); lamp(g,e,yc+w/2+3,"#FFFFFF",2.2); } for(var t=-3;t<=3;t++){ lamp(g,thr+3,yc+t*w*0.14,"#2ECC71",2.4); lamp(g,x0-3,yc+t*w*0.14,"#E74C3C",2.4); } }
    return {thr:thr,ap:ap}; }
  function holdMark(g,x,y,w,C){ /* across a vertical taxiway of width w, the runway above: solid pair below (taxiway side), dashed pair above */
    g.save(); g.strokeStyle="#F2C200"; g.lineWidth=2; g.beginPath(); g.moveTo(x-w/2,y+5); g.lineTo(x+w/2,y+5); g.moveTo(x-w/2,y+1); g.lineTo(x+w/2,y+1); g.stroke();
    g.setLineDash([4,3]); g.beginPath(); g.moveTo(x-w/2,y-3); g.lineTo(x+w/2,y-3); g.moveTo(x-w/2,y-7); g.lineTo(x+w/2,y-7); g.stroke(); g.restore(); }
  var SC={m:["#C8102E","#FFFFFF","#C8102E"],l:["#111111","#F2C200","#F2C200"],d:["#F2C200","#111111","#111111"],r:["#111111","#FFFFFF","#111111"]};
  function sign(g,x,y,kind,txt,sz){ var c=SC[kind], tw=K.tw(g,txt,sz,700,true)+10, h=sz+8; g.save(); g.fillStyle=c[0]; g.fillRect(x-tw/2,y-h/2,tw,h); g.strokeStyle=c[2]; g.lineWidth=kind==="l"?2:1; g.strokeRect(x-tw/2+(kind==="l"?2:0),y-h/2+(kind==="l"?2:0),tw-(kind==="l"?4:0),h-(kind==="l"?4:0)); g.restore();
    K.tx(g,txt,x,y+0.5,{c:c[1],s:sz,w:700,m:true}); return tw; }

  /* ================= markings ================= */
  function papi(dev){ return dev>1.5?4:dev>0.5?3:dev>-0.5?2:dev>-1.5?1:0; }
  function drawMk(g,W,H,st,C,M){ var i=st.i|0, T=MT[i], y0=head(g,W,C,M,AI.capM,M.ph?(i+1)+". "+T[0]:(i+1)+". "+T[0]+" · "+T[1],{line:C.accent}), b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?22:0)}, nt=st.nt;
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.fillStyle=nt?"#0E1420":K.mix(C.panel,C.hyd,0.12); g.fill(); g.clip();
    var vg=i===5, rwW=Math.min(b.h*0.2,52), yc=b.y+b.h*(vg?0.72:0.36), x0=b.x+b.w*0.06, x1=b.x+b.w*0.86, R=runway(g,x0,x1,yc,rwW,C,{disp:i===1||i===0,chev:i===2||i===0,night:nt});
    /* taxiway from below with the hold marking and signs */ var tx=b.x+b.w*0.4, tw=Math.max(14,rwW*0.42), ty=yc+rwW/2, hy=ty+Math.min(b.h*0.14,34);
    if(!vg){ g.fillStyle=nt?"#262A30":"#6A6F76"; g.fillRect(tx-tw/2,ty,tw,b.y+b.h-ty); g.strokeStyle="#F2C200"; g.lineWidth=1.6; g.beginPath(); g.moveTo(tx,b.y+b.h); g.lineTo(tx,ty+2); g.stroke();
      holdMark(g,tx,hy,tw,C); if(nt){ for(var q=0;q<5;q++){ lamp(g,tx-tw/2-3,ty+8+q*(b.h-ty+b.y)/5,"#3D7DFF",2); lamp(g,tx+tw/2+3,ty+8+q*(b.h-ty+b.y)/5,"#3D7DFF",2); } var fl=Math.sin(st.t*6)>0; lamp(g,tx-tw/2-8,hy,"#F2C200",3,fl); lamp(g,tx+tw/2+8,hy,"#F2C200",3,!fl); }
      if(i===3&&!nt) ring(g,tx,hy,tw*0.9+3*Math.sin(st.t*4),C.accent,2);
      var ssz=M.ph?8.5:Math.max(9,Math.min(11,rwW*0.24)); sign(g,tx-tw/2-28,hy+M.sm+4,"m","27-09",ssz); sign(g,tx+tw/2+18,hy+M.sm+4,"l","A",ssz); }
    if(i===2) ring(g,x1+(x1-x0)*0.035,yc,rwW*0.75+3*Math.sin(st.t*4),C.accent,2);
    if(i===1){ var dpx=x1-(x1-x0)*0.08; ring(g,dpx,yc,rwW*0.7+3*Math.sin(st.t*4),C.accent,2); }
    /* an aircraft taxiing, or on approach in the glide-slope topic */
    if(!vg&&i!==4){ var u=md(st.t*0.07,1), ay=lerp(b.y+b.h+20,hy+M.sm*0.5+tw*0.9,Math.min(1,u*1.4)); K.top(g,tx,ay,Math.max(20,tw*1.6),0,C,{fill:C.accent}); }
    if(nt){ var on=Math.floor(st.t*1.2)%2; lamp(g,b.x+b.w-18,b.y+16,on?"#FFFFFF":"#2ECC71",4); }
    g.restore();
    if(i===4){ var kinds=[["m","27-09",AI.sgM],["l","A",AI.sgL],["d","B →",AI.sgD],["d","RAMP →",AI.sgT],["d","FREQ",AI.sgI],["r","3",AI.sgR]], n=M.ph?3:6, cw=(b.w-20)/n, sy=b.y+b.h*0.75;
      g.save(); g.fillStyle=K.alpha(C.panel,0.88); K.rr(g,b.x+6,sy-M.sm*1.6-10,b.w-12,M.sm*3.6+20,8); g.fill(); g.restore();
      for(var k=0;k<n;k++){ var kk=kinds[(M.ph?(Math.floor(st.t/2.5)%2)*3:0)+k], cx=b.x+b.w-10-cw*(k+0.5); sign(g,cx,sy-M.sm*0.4,kk[0],kk[1],M.ph?9:10.5); K.tx(g,kk[2],cx,sy+M.sm*1.3,{c:C.ink,s:M.sm,mw:cw-4}); } }
    if(vg){ var dev=st.h, nw=papi(dev), py=b.y+b.h*0.2, Lp=Math.min(b.w*0.12,70), gx0=b.x+b.w*0.12, gx1=R.thr-(x1-x0)*0.1, gy=yc-rwW/2;
      var u2=md(st.t*0.12,1), pxA=lerp(b.x+b.w-Lp*0.5,b.x+b.w*0.55,u2), slope=(gy-py)/(b.x+b.w-gx1), pyA=gy-(pxA-gx1)*slope*(b.w>0?1:0)-dev*b.h*0.06;
      ln(g,[[gx1,gy],[b.x+b.w,gy-(b.x+b.w-gx1)*slope]],K.alpha(nt?"#FFFFFF":C.ink,0.35),1.3,[5,4]); K.icon(g,pxA,pyA,Lp,-3,C,{fill:C.accent,prop:true});
      var bx=b.x+12, by=b.y+12, bw=Math.min(b.w*0.42,240), bh=M.ph?44:62; g.save(); g.fillStyle="rgba(10,14,22,0.92)"; K.rr(g,bx,by,bw,bh,8); g.fill(); g.restore();
      for(var p=0;p<4;p++) lamp(g,bx+bw*0.12+p*bw*0.1,by+bh*0.3,p<nw?"#FFFFFF":"#E74C3C",M.ph?3.5:4.5); K.tx(g,"PAPI",bx+bw*0.27,by+bh*0.72,{c:"#C9CED6",s:9,m:true});
      var vt=dev>0.6?"#FFFFFF":"#E74C3C", vb=dev<-0.6?"#E74C3C":"#FFFFFF"; lamp(g,bx+bw*0.7,by+bh*0.22,vt,M.ph?3.5:4.5); lamp(g,bx+bw*0.8,by+bh*0.22,vt,M.ph?3.5:4.5); lamp(g,bx+bw*0.7,by+bh*0.45,vb,M.ph?3.5:4.5); lamp(g,bx+bw*0.8,by+bh*0.45,vb,M.ph?3.5:4.5);
      K.tx(g,"VASI",bx+bw*0.75,by+bh*0.72,{c:"#C9CED6",s:9,m:true}); var st2=[AI.pL,AI.pSL,AI.pOn,AI.pSH,AI.pH][nw];
      K.plate(g,st2,b.x+b.w*0.7,b.y+M.sm+10,C,{s:M.sm+1,w:600,c:nw===2?C.hyd:nw===0?C.power:C.ink,line:nw===2?C.hyd:nw===0?C.power:C.fuel,box:[b.x+bw+20,b.x+b.w-4]}); }
    if(nt&&!M.ph&&!vg) chipRow(g,[{t:AI.lEdge},{t:AI.lThr,c:C.hyd},{t:AI.lEnd,c:C.power},{t:AI.lTwy,c:C.ctrl},{t:AI.lGuard,c:C.fuel}],b.x+b.w/2,b.y+b.h-M.sm-8,C,M,{box:[b.x+4,b.x+b.w-4]});
    else if(!M.ph&&!vg&&i!==4) K.plate(g,T[2],b.x+b.w*0.74,b.y+b.h-M.sm-8,C,{s:M.sm,c:C.ink,line:C.accent,box:[tx+tw+60,b.x+b.w-4],mw:b.w*0.4});
    if(M.ph) chipRow(g,[{t:T[3],on:true}],W/2,H-M.pad-8,C,M);
  }

  /* ================= traffic pattern ================= */
  function patPts(b,rt){ var cx=b.x+b.w*0.5, ry=b.y+b.h*(rt?0.64:0.3), L=b.w*0.32, off=Math.min(b.h*0.36,b.w*0.2), s=rt?-1:1;
    var thrR=cx+L*0.5, endL=cx-L*0.5, dy=ry+s*off;
    return {cx:cx,ry:ry,L:L,dy:dy,thrR:thrR,endL:endL,s:s,
      legs:[ [[cx-off*0.8,dy+s*off*0.8],[cx,dy]], [[cx,dy],[thrR+L*0.45,dy]], [[thrR+L*0.45,dy],[thrR+L*0.45,ry]], [[thrR+L*0.45,ry],[thrR,ry]],
             [[endL,ry],[endL-L*0.45,ry]], [[endL-L*0.45,ry],[endL-L*0.45,dy]], [[endL,ry],[endL-L*0.8,ry+s*off*0.55]] ]}; }
  function drawPt(g,W,H,st,C,M){ var i=st.i|0, rt=st.rt, y0=head(g,W,C,M,AI.capP,(i+1)+". "+LG[i][0]+" · "+LG[i][1],{line:C.accent}), b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?22:0)};
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.fillStyle=K.mix(C.panel,C.hyd,0.1); g.fill(); g.clip();
    var Q=patPts(b,rt), rwW=Math.max(10,Math.min(b.h*0.08,22)); runway(g,Q.endL,Q.thrR,Q.ry,rwW,C,{});
    /* the whole circuit dimmed, the chosen leg bright */ var circ=[[Q.endL-Q.L*0.45,Q.ry],[Q.endL-Q.L*0.45,Q.dy],[Q.thrR+Q.L*0.45,Q.dy],[Q.thrR+Q.L*0.45,Q.ry],[Q.thrR,Q.ry]];
    ln(g,[[Q.thrR,Q.ry],[Q.endL,Q.ry]].concat(circ),K.alpha(C.ink,0.25),1.6,[5,4]);
    Q.legs.forEach(function(l,k){ if(k===i) return; if(k===0||k===6) ln(g,l,K.alpha(C.ink,0.18),1.4,[3,4]); });
    var Lg=Q.legs[i]; ln(g,Lg,C.accent,3); var u=md((st.t-(st.t0||0))*0.22,1), ov=st.ov&&(i===2||i===3);
    var pa, hd;
    if(ov){ var A=Q.legs[2][0], B=[Q.thrR+Q.L*0.45,Q.ry], over=[Q.thrR+Q.L*0.35,Q.ry-Q.s*rwW*1.8], E=[Q.thrR,Q.ry]; var path=[A,B,over,E]; ln(g,path,K.alpha(C.power,0.9),2.4,[4,3]);
      var segs=3, f=u*segs, si=Math.min(2,Math.floor(f)), sf=f-si, P0=path[si], P1=path[si+1]; pa=[lerp(P0[0],P1[0],sf),lerp(P0[1],P1[1],sf)]; hd=Math.atan2(P1[0]-P0[0],-(P1[1]-P0[1]))/DEG;
      K.plate(g,AI.ovFix,over[0],over[1]-Q.s*(M.sm+10),C,{s:M.sm,c:C.power,line:C.power,box:[b.x+4,b.x+b.w-4]}); }
    else { pa=[lerp(Lg[0][0],Lg[1][0],u),lerp(Lg[0][1],Lg[1][1],u)]; hd=Math.atan2(Lg[1][0]-Lg[0][0],-(Lg[1][1]-Lg[0][1]))/DEG; }
    K.top(g,pa[0],pa[1],Math.max(20,Math.min(b.w*0.06,40)),hd,C,{fill:C.accent});
    /* a second aircraft on downwind to look for */ var u3=md(st.t*0.05,1), o3=[lerp(Q.legs[1][0][0],Q.legs[1][1][0],u3),Q.dy]; if(i!==1) K.top(g,o3[0],o3[1],Math.max(16,b.w*0.04),90,C,{fill:K.mix(C.panel,C.struct,0.5)});
    /* segmented circle with the windsock: wind from the left (landing toward the left) */ var sx=b.x+b.w*0.12, sy=Q.ry+Q.s*(-b.h*0.18), sr=Math.min(b.h*0.09,22);
    ring(g,sx,sy,sr,K.alpha(C.ink,0.6),2,[4,3]); var flt=Math.sin(st.t*3)*2; g.save(); g.fillStyle="#F28C28"; g.beginPath(); g.moveTo(sx,sy-3); g.lineTo(sx+sr*0.9,sy-2+flt); g.lineTo(sx+sr*0.9,sy+2+flt); g.lineTo(sx,sy+3); g.closePath(); g.fill(); g.restore();
    [[sx+sr*1.4,sy]].forEach(function(pq,k){ var lx=pq[0], ly=pq[1]; ln(g,[[lx-sr*0.35,ly],[lx+sr*0.35,ly],[lx+sr*0.35,ly+Q.s*sr*0.5]],C.ink,2.4); });
    g.restore();
    if(!M.ph){ K.tx(g,AI.sock,sx+sr*0.4,sy+(rt?1:-1)*(sr+M.sm),{c:C.muted,s:M.sm,mw:b.w*0.3}); chipRow(g,[{t:rt?AI.rgt:AI.lft,on:true},{t:AI.wnd},{t:AI.ann,c:C.ctrl}],b.x+b.w/2,b.y+b.h-M.sm-8,C,M,{box:[b.x+4,b.x+b.w-4]});
      var mx=(Lg[0][0]+Lg[1][0])/2, my=(Lg[0][1]+Lg[1][1])/2, ox=mx-Q.cx, oy=my-(Q.ry+Q.dy)/2; if(i===4||i===6){ ox=0; oy=-Q.s; } if(i===3){ ox=0; oy=-Q.s; }
      if(ov){} else if(Math.abs(ox)>Math.abs(oy)*1.2) K.tx(g,LG[i][0],mx+(ox>0?12:-12),my,{c:C.accent,s:M.sm,w:700,a:ox>0?"left":"right",mw:140}); else K.tx(g,LG[i][0],mx,my+(oy>0?1:-1)*(M.sm+10),{c:C.accent,s:M.sm,w:700,mw:140}); }
    else chipRow(g,[{t:LG[i][1],on:true}],W/2,H-M.pad-8,C,M);
  }

  /* ================= light gun ================= */
  function lit(S,t){ if(S.f===0) return S.c[0]; if(S.f===1) return (t*2.2)%1<0.55?S.c[0]:null; return S.c[Math.floor(t*2.2)%2]; }
  function drawLg(g,W,H,st,C,M){ var S=SG[st.s|0], ai=st.ai, mean=ai?S.a:S.g, y0=head(g,W,C,M,AI.capL,S.n+" · "+mean,{line:C.accent}), b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?22:0)};
    var tbw=M.ph?0:Math.min(b.w*0.38,250), sb={x:b.x+tbw+(tbw?10:0),y:b.y,w:b.w-tbw-(tbw?10:0),h:b.h}, nt=st.nt;
    g.save(); g.beginPath(); K.rr(g,sb.x,sb.y,sb.w,sb.h,8); g.fillStyle=nt?"#0E1420":"#7FA9D6"; g.fill(); g.clip();
    var gy=sb.y+sb.h*0.82; g.fillStyle=nt?"#151A22":"#6D8F5A"; g.fillRect(sb.x,gy,sb.w,sb.y+sb.h-gy);
    /* tower on the right */ var txx=sb.x+sb.w*0.84, tH=sb.h*0.5, cab=gy-tH; g.fillStyle=nt?"#3A3F48":"#D9D4C7"; g.fillRect(txx-6,cab,12,tH); g.fillStyle=nt?"#4A505A":"#E9E4D7"; g.fillRect(txx-16,cab-16,32,16); g.fillStyle=nt?"#C9B26A":"#35506E"; g.fillRect(txx-14,cab-13,28,8);
    g.fillStyle=nt?"#4A505A":"#BDB6A6"; g.beginPath(); g.moveTo(txx-18,cab-16); g.lineTo(txx+18,cab-16); g.lineTo(txx+12,cab-22); g.lineTo(txx-12,cab-22); g.closePath(); g.fill();
    /* the aircraft: in the air seen from behind, or on the ground */ var sp=Math.min(sb.w*0.34,sb.h*0.55), axx=sb.x+sb.w*0.34, ayy=ai?sb.y+sb.h*0.38:gy-sp*0.24;
    var day=!nt, rock=day&&ai?Math.sin(st.t*4)*14:0, flash=nt&&Math.floor(st.t*2.5)%2===0;
    var col=lit(S,st.t); if(col){ g.save(); var gr=g.createLinearGradient(txx-14,cab-9,axx,ayy); gr.addColorStop(0,K.alpha(col,0.75)); gr.addColorStop(1,K.alpha(col,0.12)); g.fillStyle=gr; g.beginPath(); g.moveTo(txx-14,cab-11); g.lineTo(axx+sp*0.1,ayy-sp*0.18); g.lineTo(axx+sp*0.1,ayy+sp*0.18); g.lineTo(txx-14,cab-7); g.closePath(); g.fill(); g.restore(); }
    lamp(g,txx-15,cab-9,col||"#555555",4,!!col);
    rear(g,axx,ayy,sp,rock,C,{prop:st.t*30,hl:function(g2,s){ if(day&&!ai){ var dfl=Math.sin(st.t*5)*s*0.02; g2.fillStyle=C.ctrl; g2.fillRect(-s*0.48,-s*0.112+dfl,s*0.14,s*0.024); g2.fillRect(s*0.34,-s*0.112-dfl,s*0.14,s*0.024); }
      if(flash){ g2.fillStyle="#FFFFFF"; g2.beginPath(); g2.arc(-s*0.3,-s*0.09,s*0.02,0,PI2); g2.arc(s*0.3,-s*0.09,s*0.02,0,PI2); g2.fill(); g2.fillStyle="#E74C3C"; g2.beginPath(); g2.arc(-s*0.5,-s*0.1,s*0.015,0,PI2); g2.fill(); g2.fillStyle="#2ECC71"; g2.beginPath(); g2.arc(s*0.5,-s*0.1,s*0.015,0,PI2); g2.fill(); } }});
    g.restore();
    K.tx(g,AI.tower,txx,gy+M.sm+4,{c:nt?"#C9CED6":"#1B2430",s:M.sm});
    var ackT=nt?AI.kN:ai?AI.kAD:AI.kGD; K.plate(g,AI.ack+" · "+ackT,sb.x+sb.w*0.4,sb.y+M.sm+8,C,{s:M.sm,c:C.ink,line:C.accent,box:[sb.x+4,sb.x+sb.w-4]});
    /* the table for the chosen phase of flight */
    if(tbw){ var rh=Math.min((b.h-M.sm*2-8)/6,34); K.tx(g,ai?AI.air:AI.gnd,b.x+tbw-4,b.y+M.sm*0.8,{c:C.muted,s:M.sm,w:700,a:"right"});
      SG.forEach(function(q,k){ var yy=b.y+M.sm*2+4+k*rh+rh/2, on=k===(st.s|0); if(on){ g.save(); g.fillStyle=K.alpha(C.accent,0.15); K.rr(g,b.x,yy-rh/2+1,tbw,rh-2,6); g.fill(); g.restore(); }
        var c0=lit(q,st.t)||K.alpha(q.c[0],0.25); g.save(); g.fillStyle="#1A1F27"; K.rr(g,b.x+tbw-22,yy-8,16,16,4); g.fill(); g.restore(); lamp(g,b.x+tbw-14,yy,c0,4.5,true);
        K.tx(g,ai?q.a:q.g,b.x+tbw-30,yy,{c:on?C.ink:C.muted,s:M.sm,w:on?600:400,a:"right",mw:tbw-34}); }); }
    if(M.ph) chipRow(g,[{t:mean,on:true}],W/2,H-M.pad-8,C,M);
  }

  /* ================= incursion ================= */
  function drawIn(g,W,H,st,C,M){ var i=st.i|0, er=st.er, cl2=st.cl, y0=head(g,W,C,M,AI.capI,(i+1)+". "+IS[i][0]+" · "+IS[i][1],{line:er?C.power:C.accent}), b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?22:0)};
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.fillStyle=K.mix(C.panel,C.hyd,0.12); g.fill(); g.clip();
    var rwW=Math.min(b.h*0.2,48), yc=b.y+b.h*0.3, x0=b.x+b.w*0.04, x1=b.x+b.w*0.9; runway(g,x0,x1,yc,rwW,C,{});
    var tx=b.x+b.w*0.45, tw=Math.max(14,rwW*0.42), ty=yc+rwW/2, hy=ty+Math.min(b.h*0.16,40);
    g.fillStyle="#6A6F76"; g.fillRect(tx-tw/2,ty,tw,b.y+b.h-ty); g.fillRect(tx-b.w*0.3,b.y+b.h*0.8,b.w*0.6,tw); g.strokeStyle="#F2C200"; g.lineWidth=1.6; g.beginPath(); g.moveTo(tx,b.y+b.h); g.lineTo(tx,ty+2); g.moveTo(tx-b.w*0.3,b.y+b.h*0.8+tw/2); g.lineTo(tx+b.w*0.3,b.y+b.h*0.8+tw/2); g.stroke();
    holdMark(g,tx,hy,tw,C); var fl=Math.sin(st.t*6)>0; lamp(g,tx-tw/2-7,hy,"#F2C200",3,fl); lamp(g,tx+tw/2+7,hy,"#F2C200",3,!fl);
    /* hot spot */ var hx=tx, hyy=b.y+b.h*0.8+tw/2; ring(g,hx,hyy,tw*1.6,C.power,1.6,[4,3]); if(!M.ph) K.tx(g,AI.hot+" · HS1",hx+tw*1.7+4,hyy-tw*0.9-M.sm*0.6,{c:C.power,s:M.sm,a:"left"});
    /* aircraft on final and landing, from the right */ var cyc=md(st.t*0.09,1), lx=lerp(b.x+b.w+30,x0+b.w*0.15,cyc), ly=yc, Lf=Math.max(20,rwW*0.9); K.top(g,lx,ly,Lf,-90,C,{fill:K.mix(C.panel,C.struct,0.55)});
    /* our aircraft: where it is depends on the step */ var u=md((st.t-(st.t0||0))*0.25,1), La=Math.max(18,tw*1.5), ox=tx, oy, oh=0;
    if(i===0){ oy=b.y+b.h*0.8+tw/2; ox=lerp(tx+b.w*0.25,tx,Math.min(1,u*1.2)); oh=-90; }
    else if(i===1){ oy=er?hy-La*0.35:hy+La*0.55; }
    else if(i===2){ var cp=cl2&&cyc>0.78?(cyc-0.78)/0.22:0; oy=cl2?lerp(hy+La*0.55,yc-rwW/2-La*0.9,cp):(er?yc:hy+La*0.55); }
    else if(i===3){ oy=yc; ox=lerp(tx,tx-rwW*0.2,u); oh=-90*Math.min(1,u*1.5); }
    else { oy=lerp(yc,hy+La*0.9,u); oh=180; }
    K.top(g,ox,oy,La,oh,C,{fill:er?C.power:C.accent}); g.restore();
    var conflict=er&&(i===1||i===2)&&lx<b.x+b.w&&lx>tx-rwW; if(conflict){ K.ping(g,ox,yc,10,st.t+1,C.power); K.plate(g,AI.inc,b.x+b.w/2,b.y+M.sm+8,C,{s:M.fs,w:700,c:C.power,line:C.power,box:[b.x+4,b.x+b.w-4]}); }
    var ssz=M.ph?8.5:Math.max(9,Math.min(11,rwW*0.24)); sign(g,tx-tw/2-30,hy+M.sm+6,"m","27-09",ssz); if(!M.ph) sign(g,tx+tw/2+18,hy+M.sm+6,"l","A",ssz);
    if(i===3&&!M.ph) K.plate(g,AI.hdg27,b.x+b.w*0.75,yc+rwW/2+M.sm+12,C,{s:M.sm,c:C.hyd,line:C.hyd,box:[b.x+4,b.x+b.w-4]});
    if(i===4&&!M.ph){ var outS=u>0.85; K.plate(g,outS?AI.clear:AI.notClr,b.x+b.w*0.75,hy+M.sm+12,C,{s:M.sm,c:outS?C.hyd:C.fuel,line:outS?C.hyd:C.fuel,box:[b.x+4,b.x+b.w-4]}); }
    if(!M.ph&&!conflict) chipRow(g,[{t:AI.final,c:C.struct},{t:AI.you,c:C.accent},{t:(i===2&&cl2)?AI.cross:AI.hold,on:true}],b.x+b.w/2,b.y+b.h-M.sm*0.5-6-(b.h*0.0),C,M,{box:[b.x+4,b.x+b.w-4]});
    if(M.ph) chipRow(g,[{t:conflict?AI.inc:IS[i][1],on:!conflict,c:conflict?C.power:null}],W/2,H-M.pad-8,C,M);
  }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.t0=0; },
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(md2==="markings") drawMk(g,W,H,st,C,M); else if(md2==="pattern") drawPt(g,W,H,st,C,M); else if(md2==="lightgun") drawLg(g,W,H,st,C,M); else drawIn(g,W,H,st,C,M); },
    ro:function(st){
      if(md2==="markings"){ var T=MT[st.i|0]; if((st.i|0)===5){ var nw=papi(st.h); return [[AI.topic,T[0]],[AI.see,"PAPI · "+nw+"/4"],[AI.mean,[AI.pL,AI.pSL,AI.pOn,AI.pSH,AI.pH][nw]],[AI.act,T[3]]]; }
        return [[AI.topic,T[0]],[AI.see,T[1]],[AI.mean,T[2]],[AI.act,T[3]]].concat(st.nt?[[AI.night,AI.pcl]]:[]); }
      if(md2==="pattern"){ var Lq=LG[st.i|0]; return [[AI.leg,Lq[0]],[AI.act,Lq[1]],[G.mean,AI.ann],[G.state,st.rt?AI.rgt:AI.lft]].concat(st.ov&&((st.i|0)===2||(st.i|0)===3)?[[AI.ov,AI.ovFix]]:[]); }
      if(md2==="lightgun"){ var S=SG[st.s|0]; return [[AI.sig,S.n],[AI.air,S.a],[AI.gnd,S.g],[AI.ack,st.nt?AI.kN:st.ai?AI.kAD:AI.kGD]]; }
      var I=IS[st.i|0], ii=st.i|0; return [[G.step,I[0]],[AI.act,I[1]],[AI.clr,st.cl?G.yes:G.no],[G.state,st.er&&(ii===1||ii===2)?AI.inc:ii===2&&st.cl?AI.cross:ii<=2?AI.hold:ii===3?AI.hdgOk:AI.clear]];
    }
  };
};

/* =====================================================================================================================
   vision — P = {topic: scan|night|vestibular}
   Scan dwell times, eye-movement angles, dark-adaptation minutes and hypoxia altitudes are not verified: everything is relative.
   The inner-ear sensation is a high-pass of the turn rate with an illustrative time constant (relative).
   ===================================================================================================================== */
var VI={capS:a("المسح البصري وتجنب الاصطدام","Scanning and collision avoidance"),capN:a("العين في الليل","The eye at night"),capV:a("الأذن الداخلية والتوهان","The inner ear and disorientation"),
 sec:a("القطاع","Sector"),auto:a("مسح تلقائي","Automatic scan"),meth:a("من الأمام إلى الجانب","Front to side"),meth0:a("من الجانب إلى الجانب","Side to side"),blind:a("النقاط العمياء","Blind spots"),start:a("ابدأ","Start"),
 coll:a("مسار تصادم: لا يتحرك ويكبر فقط","Collision course: it does not move, it only grows"),cross:a("يتحرك في الزجاج: ليس تصادماً","It moves in the windshield: not a collision"),act:a("غيّر المسار بحزم","Change course firmly"),
 bear:a("تغيّر موقعها في الزجاج","Change of position in the windshield"),none:a("لا تغيّر","No change"),yes:a("يتغيّر","Changing"),method:a("الطريقة","Method"),focus:a("العين تتوقف عند كل قطاع","The eye stops at each sector"),
 periph:a("الرؤية المحيطية ضعيفة في التفاصيل","Peripheral vision is poor at detail"),wing:a("الجناح العالي يحجب ما فوقك","The high wing blocks what is above you"),raise:a("ارفع الجناح وانظر قبل الانعطاف","Raise the wing and look before turning"),
 nose:a("الأنف يحجب ما أمامك في الصعود","The nose blocks the view ahead in the climb"),inst:a("نظرة قصيرة للأجهزة ثم إلى الخارج","A short look at the instruments, then outside"),now:a("تصرّف الآن","Act now"),far:a("ركّز على شيء بعيد بين حين وآخر","Focus on something distant now and then"),
 off:a("النظر جانباً · نسبي","Looking off-centre · relative"),dk:a("الوقت في الظلام · نسبي","Time in the dark · relative"),bright:a("ضوء ساطع","Bright light"),ill:a("خدع الليل","Night illusions"),
 cones:a("المخاريط في المركز: لون وتفاصيل","Cones in the centre: colour and detail"),rods:a("العصيّ في الأطراف: ضوء خافت وحركة","Rods at the edges: dim light and motion"),blindN:a("نقطة عمياء ليلية في المركز","Night blind spot in the centre"),
 gone:a("الضوء الخافت يختفي إن نظرت إليه مباشرة","A dim light vanishes if you look straight at it"),seen:a("النظر جانباً يُظهره","Looking off-centre shows it"),adapt:a("التكيف مع الظلام · نسبي","Dark adaptation · relative"),lost:a("ضوء ساطع يُضيّعه في ثوانٍ","Lost in seconds in a bright light"),
 oneEye:a("أغمض عيناً واحدة لتحفظ تكيفها","Close one eye to keep its adaptation"),dimP:a("خفّض إضاءة الشاشات واللوحة","Dim the screens and panel"),il0:a("الحركة الذاتية للضوء","Autokinesis"),il1:a("الأفق الكاذب","False horizon"),il2:a("الاقتراب فوق ثقب أسود","Black-hole approach"),
 ild0:a("ضوء ثابت يبدو متحركاً: حرّك عينيك ولا تحدّق","A steady light seems to move: move your eyes, do not stare"),ild1:a("غيم مائل يوهمك بأفق مائل: صدّق مؤشر الموقف","A sloping cloud suggests a tilted horizon: trust the attitude indicator"),
 ild2:a("تشعر أنك أعلى فتنزل أكثر: استعمل مؤشر الانحدار","You feel higher and descend too much: use the glide-slope indicator"),feel:a("ما تشعر به","What you feel"),real:a("الحقيقة","Reality"),trueH:a("الأفق الحقيقي","True horizon"),falseH:a("الأفق الكاذب","False horizon"),
 felt:a("المسار الذي تظنه","The path you think"),actual:a("المسار الفعلي","The actual path"),short:a("خطر الملامسة قبل المدرج","Danger of touching down short"),
 bank:a("ميلان الانعطاف · مثال","Bank of the turn · example"),pull:a("سحب المقود دون تصحيح الميلان","Pulling back without correcting the bank"),ph:a("المرحلة","Phase"),
 v0:a("طيران مستقيم","Straight flight"),v1:a("الدخول في الانعطاف","Entering the turn"),v2:a("انعطاف طويل","Prolonged turn"),v3:a("التسوية","Rolling out"),v4:a("بعد التسوية","After the roll-out"),
 sT:a("تشعر بالانعطاف","You feel the turn"),sN:a("تشعر بالاستواء","You feel level"),sO:a("تشعر بانعطاف معاكس","You feel a turn the other way"),fluid:a("السائل يتأخر ثم يلحق","The fluid lags, then catches up"),
 lean:a("خدعة الميلان","The leans"),spiral:a("الحلزون القاتل","Graveyard spiral"),trust:a("صدّق الأجهزة لا جسمك","Trust the instruments, not your body"),head:a("تجنب حركات الرأس الكبيرة","Avoid large head movements"),
 canal:a("قناة الأذن الداخلية","Inner-ear canal"),turning:a("مائلة وتنعطف","Banked and turning"),level:a("مستوية","Level"),desc:a("تنزل ويضيق الحلزون","Descending, the spiral tightens"),alt:a("الارتفاع · نسبي","Height · relative")};

LAB.vision=function(P){
  P=P||{}; var tp=P.topic||"scan", ctl=[], tog=[], pre=[], act=null, eq=[];
  var IL=[[VI.il0,VI.ild0],[VI.il1,VI.ild1],[VI.il2,VI.ild2]], VP=[VI.v0,VI.v1,VI.v2,VI.v3,VI.v4];
  if(tp==="scan"){ ctl.push({k:"k",ar:VI.sec,min:1,max:9,step:1,v:5,f:function(v){ return nf(v)+" / 9"; }}); tog.push({k:"au",ar:VI.auto,v:true},{k:"m",ar:VI.meth,v:false},{k:"bl",ar:VI.blind,v:false});
    act={ar:VI.start,fn:function(st){ st.t0=st.t; }}; eq=[VI.focus,VI.far]; }
  else if(tp==="night"){ ctl.push({k:"of",ar:VI.off,min:0,max:100,step:5,v:0,f:function(v){ return nf(v)+"%"; }},{k:"dk",ar:VI.dk,min:0,max:100,step:5,v:60,f:function(v){ return nf(v)+"%"; }});
    tog.push({k:"br",ar:VI.bright,v:false},{k:"il",ar:VI.ill,v:false}); act={ar:G.next,fn:function(st){ st.ix=((st.ix|0)+1)%3; st.il=true; }}; eq=[VI.oneEye,VI.dimP]; }
  else { ctl.push({k:"bk",ar:VI.bank,min:10,max:45,step:5,v:30,f:function(v){ return nf(v)+"°"; }}); tog.push({k:"sp",ar:VI.pull,v:false}); act={ar:VI.start,fn:function(st){ st.t0=st.t; }}; eq=[VI.trust,VI.head]; }

  /* ================= scanning ================= */
  var ORD0=[0,1,2,3,4,5,6,7,8], ORD1=[4,3,2,1,0,4,5,6,7,8];
  function focusSec(st){ if(!st.au) return (st.k|0)-1; var o=st.m?ORD1:ORD0, i=Math.floor(md(st.t*1.1,o.length)); return o[i]; }
  function drawScan(g,W,H,st,C,M){ var cyc=md(st.t-(st.t0||0),14), grow=1/(1-Math.min(0.93,cyc/14*0.95)), fs=focusSec(st), y0=head(g,W,C,M,VI.capS,cyc>11.5?VI.now+" · "+VI.act:VI.coll,{line:cyc>11.5?C.power:C.accent,c:cyc>11.5?C.power:C.ink}), b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?22:0)};
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.clip();
    var hz=b.y+b.h*0.5; g.fillStyle="#86B5E6"; g.fillRect(b.x,b.y,b.w,hz-b.y); g.fillStyle="#7E9A6A"; g.fillRect(b.x,hz,b.w,b.y+b.h-hz); g.strokeStyle="rgba(255,255,255,0.6)"; g.lineWidth=1; g.beginPath(); g.moveTo(b.x,hz); g.lineTo(b.x+b.w,hz); g.stroke();
    for(var q=0;q<5;q++){ var cx0=b.x+md(q*b.w*0.27+st.t*4,b.w+80)-40; cloud(g,cx0,b.y+b.h*(0.12+0.06*(q%3)),Math.min(b.w,b.h)*0.04,"rgba(255,255,255,0.75)"); }
    /* sectors */ var sw=b.w/9; for(var s=1;s<9;s++) ln(g,[[b.x+s*sw,hz-b.h*0.32],[b.x+s*sw,hz+b.h*0.08]],"rgba(20,30,45,0.25)",1,[3,4]);
    /* the collision target: fixed position, grows; the crossing aircraft: moves */ var tx=b.x+sw*6.5, ty=hz-b.h*0.06, ts=Math.min(b.w*0.5,(8+5*(grow-1))*(b.w/720)*1.6), tSec=6;
    var cx=b.x+md(st.t*18,b.w+60)-30, cy2=hz-b.h*0.22, cSec=cl(Math.floor((cx-b.x)/sw),0,8);
    function tgt(x,y,sz,al){ rear(g,x,y,Math.max(4,sz),0,C,{fill:"#3A4048",line:"#222428",al:al}); }
    tgt(tx,ty,ts,fs===tSec||ts>40?1:0.28); tgt(cx,cy2,12*(b.w/720)*1.4,fs===cSec?0.95:0.3);
    /* veil outside the focus sector */ var fx=b.x+fs*sw; g.save(); g.fillStyle="rgba(12,16,22,0.38)"; g.beginPath(); g.rect(b.x,b.y,b.w,b.h); g.rect(fx+sw,hz-b.h*0.34,-sw,b.h*0.44); g.fill("evenodd"); g.restore();
    g.save(); g.strokeStyle=C.accent; g.lineWidth=2; K.rr(g,fx+2,hz-b.h*0.34,sw-4,b.h*0.44,6); g.stroke(); g.restore();
    /* cockpit frame: high-wing roots at the top corners, pillars, glareshield and panel */
    var pnl=b.y+b.h*0.8; g.fillStyle="#2B2F36"; g.beginPath(); g.moveTo(b.x,b.y); g.lineTo(b.x+b.w*0.18,b.y); g.lineTo(b.x+b.w*0.08,b.y+b.h*0.18); g.lineTo(b.x,b.y+b.h*0.2); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(b.x+b.w,b.y); g.lineTo(b.x+b.w*0.82,b.y); g.lineTo(b.x+b.w*0.92,b.y+b.h*0.18); g.lineTo(b.x+b.w,b.y+b.h*0.2); g.closePath(); g.fill();
    g.fillStyle="#3A3F47"; g.fillRect(b.x+b.w*0.1,b.y,b.w*0.022,pnl-b.y); g.fillRect(b.x+b.w*0.878,b.y,b.w*0.022,pnl-b.y); g.fillRect(b.x,b.y,b.w,b.h*0.035);
    g.fillStyle="#24272D"; g.beginPath(); g.moveTo(b.x,pnl); g.quadraticCurveTo(b.x+b.w/2,pnl-b.h*0.08,b.x+b.w,pnl); g.lineTo(b.x+b.w,b.y+b.h); g.lineTo(b.x,b.y+b.h); g.closePath(); g.fill();
    for(var d=0;d<6;d++){ ring(g,b.x+b.w*(0.3+d*0.08),pnl+b.h*0.1,Math.min(b.h*0.05,14),"#6B717A",1.5); }
    if(st.bl){ g.save(); g.fillStyle="rgba(217,80,63,0.28)"; g.fillRect(b.x,b.y,b.w,b.h*0.035); g.beginPath(); g.moveTo(b.x,b.y); g.lineTo(b.x+b.w*0.18,b.y); g.lineTo(b.x+b.w*0.08,b.y+b.h*0.18); g.lineTo(b.x,b.y+b.h*0.2); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(b.x+b.w,b.y); g.lineTo(b.x+b.w*0.82,b.y); g.lineTo(b.x+b.w*0.92,b.y+b.h*0.18); g.lineTo(b.x+b.w,b.y+b.h*0.2); g.closePath(); g.fill(); g.fillRect(b.x+b.w*0.3,pnl-b.h*0.06,b.w*0.4,b.h*0.06); g.restore(); }
    g.restore();
    if(!M.ph){ K.ping(g,tx,ty,Math.max(8,ts*0.4),st.t,K.alpha(C.power,0.8)); K.plate(g,VI.bear+" · "+VI.none,tx,ty+Math.max(14,ts*0.3)+M.sm+6,C,{s:M.sm,c:C.power,line:C.power,box:[b.x+4,b.x+b.w-4],mw:b.w*0.4});
      if(st.bl){ K.plate(g,VI.wing,b.x+b.w*0.2,b.y+b.h*0.26,C,{s:M.sm,c:C.power,line:C.power,box:[b.x+4,b.x+b.w-4],mw:b.w*0.36}); K.plate(g,VI.raise,b.x+b.w*0.8,b.y+b.h*0.26,C,{s:M.sm,c:C.ink,line:C.accent,box:[b.x+4,b.x+b.w-4],mw:b.w*0.36}); K.plate(g,VI.nose,b.x+b.w*0.5,pnl-b.h*0.1,C,{s:M.sm,c:C.power,line:C.power,box:[b.x+4,b.x+b.w-4]}); }
      else K.plate(g,VI.periph,b.x+b.w/2,pnl-b.h*0.11,C,{s:M.sm,c:C.ink,line:C.line,box:[b.x+4,b.x+b.w-4]});
      K.tx(g,st.m?VI.meth:VI.meth0,b.x+b.w-8,b.y+b.h-M.sm*0.6,{c:"#C9CED6",s:M.sm,a:"right"}); }
    else chipRow(g,[{t:VI.coll,on:true}],W/2,H-M.pad-8,C,M);
  }

  /* ================= the eye at night ================= */
  function adaptAt(st){ return st.br?0.06:cl(st.dk/100,0,1); }
  function drawNight(g,W,H,st,C,M){ if(st.il) return drawIll(g,W,H,st,C,M); var off=st.of/100, vis=sm(0.12,0.4,off)*(0.35+0.65*adaptAt(st)), y0=head(g,W,C,M,VI.capN,vis>0.3?VI.seen:VI.gone,{line:vis>0.3?C.hyd:C.fuel}), b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?22:0)};
    var ew=M.ph?0:b.w*0.36, sb={x:b.x+ew+(ew?10:0),y:b.y,w:b.w-ew-(ew?10:0),h:M.ph?b.h:b.h*0.66};
    /* the night sky with a dim light; the gaze ring moves off the light */ var A=adaptAt(st); g.save(); g.beginPath(); K.rr(g,sb.x,sb.y,sb.w,sb.h,8); g.fillStyle="#070B14"; g.fill(); g.clip();
    for(var s=0;s<40;s++){ var sx=sb.x+((s*97)%101)/101*sb.w, sy=sb.y+((s*53)%89)/89*sb.h*0.8, br=((s*31)%10)/10; if(br<A*1.1) dot(g,sx,sy,0.8+br*0.9,"rgba(255,255,255,"+((0.25+0.6*A*br)*(0.75+0.25*Math.sin(st.t*2+s)))+")"); }
    var nx=sb.x+sb.w-md(st.t*sb.w*0.05,sb.w+40)+20, ny=sb.y+sb.h*0.16; dot(g,nx,ny,1.8,"#2ECC71"); dot(g,nx+9,ny,1.8,"#E74C3C"); if(md(st.t,1.2)<0.12) dot(g,nx+4.5,ny-1,2.4,"#FFFFFF");
    g.fillStyle="#0D1220"; g.fillRect(sb.x,sb.y+sb.h*0.82,sb.w,sb.h*0.18); var lx=sb.x+sb.w*0.5, ly=sb.y+sb.h*0.42;
    dot(g,lx,ly,3.2,"rgba(255,90,80,"+cl(vis,0,1)+")"); if(vis>0.2){ g.fillStyle="rgba(255,90,80,"+(vis*0.25)+")"; g.beginPath(); g.arc(lx,ly,9,0,PI2); g.fill(); }
    var gx=lx+off*sb.w*0.3+Math.sin(st.t*0.8)*2, gy=ly+off*sb.h*0.12; ring(g,gx,gy,10,"rgba(255,200,80,0.9)",1.6); ln(g,[[gx-15,gy],[gx-11,gy]],"rgba(255,200,80,0.9)",1.4); ln(g,[[gx+11,gy],[gx+15,gy]],"rgba(255,200,80,0.9)",1.4);
    if(st.br){ g.fillStyle="rgba(255,255,230,"+(0.25+0.15*Math.sin(st.t*8))+")"; g.fillRect(sb.x,sb.y,sb.w,sb.h); }
    g.restore();
    if(M.ph){ chipRow(g,[{t:off<0.12?VI.blindN:VI.seen,on:off>=0.12}],W/2,H-M.pad-8,C,M); return; }
    K.tx(g,VI.blindN,lx,ly-18,{c:"#C9CED6",s:M.sm,mw:sb.w*0.8});
    /* the eye: cones crowd the centre, rods the edges */ var ex=b.x+ew*0.5, ey=b.y+b.h*0.36, er=Math.min(ew*0.42,b.h*0.3);
    g.save(); g.fillStyle=K.mix(C.panel,C.ink,0.08); g.strokeStyle=K.mix(C.panel,C.ink,0.45); g.lineWidth=1.5; g.beginPath(); g.arc(ex,ey,er,0,PI2); g.fill(); g.stroke(); g.restore();
    g.save(); g.fillStyle=K.alpha(C.ctrl,0.35); g.beginPath(); g.ellipse(ex-er*0.95,ey,er*0.12,er*0.4,0,0,PI2); g.fill(); g.restore();
    for(var k=0;k<46;k++){ var an=-PI*0.42+k/45*PI*0.84, cen=Math.abs(an)<0.12, rx=ex+Math.cos(an)*er*0.9, ry=ey+Math.sin(an)*er*0.9; dot(g,rx,ry,cen?2.2:1.6,cen?C.fuel:K.alpha(C.ctrl,0.4+0.5*Math.min(1,Math.abs(an)/0.5))); }
    ln(g,[[ex-er*0.95,ey],[ex+er*0.9,ey]],K.alpha(C.ink,0.35),1,[3,3]); var ga=off*0.7; ln(g,[[ex-er*0.95,ey],[ex+Math.cos(ga)*er*0.9,ey+Math.sin(ga)*er*0.9]],C.accent,1.6);
    K.tx(g,VI.cones,ex,ey+er+M.sm+4,{c:C.fuel,s:M.sm,mw:ew}); K.tx(g,VI.rods,ex,ey+er+M.sm*2+12,{c:C.ctrl,s:M.sm,mw:ew});
    /* dark-adaptation curve (relative) */ var cb={x:sb.x+30,y:sb.y+sb.h+M.sm+10,w:sb.w-40,h:b.y+b.h-(sb.y+sb.h)-M.sm*2-16};
    if(cb.h>24){ var X=function(v){ return cb.x+v*cb.w; }, Y=function(v){ return cb.y+cb.h*(1-v); }; ln(g,[[cb.x,cb.y],[cb.x,cb.y+cb.h],[cb.x+cb.w,cb.y+cb.h]],K.alpha(C.ink,0.35),1);
      curve(g,function(v){ return [X(v),Y(1-Math.exp(-3.2*v))]; },0,1,40,C.hyd,2); var tv=st.br?0.02:cl(st.dk/100,0,1); dot(g,X(tv),Y(1-Math.exp(-3.2*tv)),5,st.br?C.power:C.hyd);
      K.tx(g,VI.adapt,cb.x+4,cb.y-M.sm*0.6,{c:C.muted,s:M.sm,a:"left"}); if(st.br) K.tx(g,VI.lost,cb.x+cb.w,cb.y+cb.h-M.sm*0.7,{c:C.power,s:M.sm,a:"right",mw:cb.w*0.6}); }
  }
  function drawIll(g,W,H,st,C,M){ var ix=st.ix|0, y0=head(g,W,C,M,VI.capN,IL[ix][0]+" · "+IL[ix][1],{line:C.fuel}), b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?22:0)};
    g.save(); g.beginPath(); K.rr(g,b.x,b.y,b.w,b.h,8); g.fillStyle="#070B14"; g.fill(); g.clip();
    if(ix===0){ var lx=b.x+b.w*0.5, ly=b.y+b.h*0.45, wx=lx+Math.sin(st.t*0.7)*b.w*0.14+Math.sin(st.t*1.9)*b.w*0.03, wy=ly+Math.cos(st.t*0.5)*b.h*0.12;
      var tr=[]; for(var k=0;k<30;k++){ var tt=st.t-k*0.1; tr.push([lx+Math.sin(tt*0.7)*b.w*0.14+Math.sin(tt*1.9)*b.w*0.03,ly+Math.cos(tt*0.5)*b.h*0.12]); } ln(g,tr,"rgba(255,220,150,0.45)",1.6,[3,3]);
      dot(g,lx,ly,4,"#FFFFFF"); g.fillStyle="rgba(255,255,255,0.18)"; g.beginPath(); g.arc(lx,ly,12,0,PI2); g.fill(); dot(g,wx,wy,4.5,"rgba(255,220,150,0.75)"); ring(g,lx,ly,16,"rgba(255,255,255,0.4)",1);
      g.restore(); K.tx(g,VI.real,lx,ly-30,{c:"#C9CED6",s:M.sm}); K.tx(g,VI.feel,wx,wy+22,{c:"#FFDC96",s:M.sm}); return; }
    if(ix===1){ var tilt=-0.14, cxm=b.x+b.w/2, hy=b.y+b.h*0.6; g.fillStyle="rgba(140,150,170,0.25)"; g.beginPath(); g.moveTo(b.x,hy-b.h*0.18+Math.tan(tilt)*(-b.w/2)); g.lineTo(b.x+b.w,hy-b.h*0.18+Math.tan(tilt)*(b.w/2)); g.lineTo(b.x+b.w,hy-b.h*0.05+Math.tan(tilt)*(b.w/2)); g.lineTo(b.x,hy-b.h*0.05+Math.tan(tilt)*(-b.w/2)); g.closePath(); g.fill();
      for(var s=0;s<16;s++) dot(g,b.x+((s*67)%97)/97*b.w,hy+6+((s*29)%11)*b.h*0.025,1.2,"rgba(255,230,170,0.8)");
      ln(g,[[b.x,hy],[b.x+b.w,hy]],"rgba(120,200,140,0.9)",1.6,[6,4]); ln(g,[[b.x,hy-b.h*0.115-Math.tan(tilt)*b.w/2],[b.x+b.w,hy-b.h*0.115+Math.tan(tilt)*b.w/2]],"rgba(255,170,80,0.9)",1.6,[6,4]);
      var bk=Math.sin(st.t*0.6)*0.5+0.5; g.restore(); rear(g,cxm,b.y+b.h*0.3,Math.min(b.w*0.3,b.h*0.6),tilt/DEG*bk,C,{fill:"#9AA3AE",line:"#222428"}); if(!M.ph){ adi(g,b.x+b.w-40,b.y+44,30,0,tilt/DEG*bk,C);
        K.tx(g,VI.trueH,b.x+b.w-8,hy+M.sm+4,{c:"#8CD1A0",s:M.sm,a:"right"}); K.tx(g,VI.falseH,b.x+b.w-8,hy-b.h*0.115+Math.tan(tilt)*b.w/2-M.sm*0.9,{c:"#FFAA50",s:M.sm,a:"right"}); } return; }
    var gy=b.y+b.h*0.8, rx0=b.x+b.w*0.06, rx1=b.x+b.w*0.3; g.fillStyle="#0B1018"; g.fillRect(b.x,gy,b.w,b.h-gy+b.y); g.fillStyle="#3A3F48"; g.fillRect(rx0,gy-3,rx1-rx0,4); for(var e=rx0;e<=rx1;e+=(rx1-rx0)/8){ dot(g,e,gy-4,2,"#FFFFFF"); }
    var sx0=b.x+b.w*0.95, feltY=b.y+b.h*0.18, actY=b.y+b.h*0.32; ln(g,[[sx0,feltY],[rx0+(rx1-rx0)*0.25,gy-4]],"rgba(120,200,140,0.8)",1.6,[6,4]);
    var cur=[[sx0,actY],[b.x+b.w*0.55,gy-b.h*0.18],[b.x+b.w*0.38,gy-4]]; ln(g,cur,"rgba(255,110,90,0.9)",2); var u=md(st.t*0.1,1), pp=u<0.5?[lerp(cur[0][0],cur[1][0],u*2),lerp(cur[0][1],cur[1][1],u*2)]:[lerp(cur[1][0],cur[2][0],(u-0.5)*2),lerp(cur[1][1],cur[2][1],(u-0.5)*2)];
    g.restore(); K.icon(g,pp[0],pp[1],Math.max(24,b.w*0.07),-4,C,{fill:"#C9CED6"});
    if(!M.ph){ K.tx(g,VI.felt,b.x+b.w*0.7,feltY+(actY-feltY)*0.2-M.sm,{c:"#8CD1A0",s:M.sm}); K.tx(g,VI.actual,b.x+b.w*0.62,gy-b.h*0.1,{c:"#FF8C78",s:M.sm}); K.plate(g,VI.short,b.x+b.w*0.36,gy+M.sm+6,C,{s:M.sm,c:C.power,line:C.power,box:[b.x+4,b.x+b.w-4]}); }
  }

  /* ================= vestibular ================= */
  var TL=16;
  function omega(tt,bk){ var w=Math.tan(bk*DEG)/Math.tan(45*DEG); return tt<2?0:tt<4?w*(tt-2)/2:tt<11?w:tt<13?w*(13-tt)/2:0; }
  function vest(st){ var tt=md(st.t-(st.t0||0),TL), bk=st.bk, L=0, dt=1/30, tau=2.6; for(var x=0;x<tt;x+=dt){ L+=(omega(x,bk)-L)*dt/tau; } var w=omega(tt,bk); return {tt:tt,w:w,s:w-L,ph:tt<2?0:tt<4?1:tt<11?2:tt<13?3:4}; }
  function drawVest(g,W,H,st,C,M){ var V=vest(st), sens=Math.abs(V.s)<0.06?VI.sN:V.s>0?VI.sT:VI.sO, wv=Math.tan(st.bk*DEG)/Math.tan(45*DEG), trueBank=st.sp&&V.ph>=2&&V.ph<=2?st.bk+(V.tt-4)*2:(V.w/(wv||1))*st.bk;
    var y0=head(g,W,C,M,VI.capV,VP[V.ph]+" · "+sens,{line:V.ph===2&&Math.abs(V.s)<0.06?C.power:C.accent}), b={x:M.pad,y:y0,w:W-2*M.pad,h:H-y0-M.pad-(M.ph?22:0)};
    var cw=M.ph?0:b.w*0.34, rest={x:b.x+cw+(cw?10:0),w:b.w-cw-(cw?10:0)};
    /* the canal: fluid dots lag the head rotation; the cupula bends with the difference */
    if(cw){ var cx=b.x+cw*0.5, cy=b.y+b.h*0.42, r=Math.min(cw*0.36,b.h*0.3), headAng=0, vv=0;
      g.save(); g.strokeStyle=K.mix(C.panel,C.ctrl,0.6); g.lineWidth=r*0.28; g.beginPath(); g.arc(cx,cy,r,0,PI2); g.stroke(); g.restore();
      var tt2=0, dt=1/30, phA=0, phF=0, L=0; for(var x=0;x<V.tt;x+=dt){ var om=omega(x,st.bk); L+=(om-L)*dt/2.6; phA+=om*dt*1.6; phF+=L*dt*1.6; }
      for(var k=0;k<12;k++){ var an=k/12*PI2+phF; dot(g,cx+Math.cos(an)*r,cy+Math.sin(an)*r,2.4,K.alpha(C.ctrl,0.9)); }
      for(var k2=0;k2<4;k2++){ var a2=k2/4*PI2+phA; ln(g,[[cx+Math.cos(a2)*(r+r*0.2),cy+Math.sin(a2)*(r+r*0.2)],[cx+Math.cos(a2)*(r+r*0.3),cy+Math.sin(a2)*(r+r*0.3)]],K.alpha(C.ink,0.5),2); }
      var cuA=-PI/2+phA, defl=cl(V.s,-1,1)*0.5; g.save(); g.translate(cx+Math.cos(cuA)*r,cy+Math.sin(cuA)*r); g.rotate(cuA+PI/2+defl); g.fillStyle=C.accent; g.beginPath(); g.moveTo(-3,r*0.14); g.lineTo(3,r*0.14); g.lineTo(2,-r*0.14); g.lineTo(-2,-r*0.14); g.closePath(); g.fill(); g.restore();
      K.tx(g,VI.canal,cx,cy+r+r*0.3+M.sm+4,{c:C.muted,s:M.sm,mw:cw}); K.tx(g,VI.fluid,cx,cy+r+r*0.3+M.sm*2+12,{c:C.ctrl,s:M.sm,mw:cw}); }
    /* what you feel (rear view tilted by the sensation) against reality (attitude indicator) */
    var fx=rest.x+rest.w*0.72, fy=b.y+b.h*0.36, sp=Math.min(rest.w*0.4,b.h*0.55), feltBank=cl(V.s,-1,1)*st.bk;
    rear(g,fx,fy,sp,feltBank,C,{fill:K.mix(C.panel,C.struct,0.45),prop:st.t*30}); K.tx(g,VI.feel,fx,fy+sp*0.32+M.sm,{c:C.accent,s:M.sm,w:700}); K.tx(g,sens,fx,fy+sp*0.32+M.sm*2+8,{c:C.ink,s:M.sm,mw:rest.w*0.45});
    var ar=Math.min(rest.w*0.16,b.h*0.22), axx=rest.x+rest.w*0.22, ayy=b.y+b.h*0.36, pit=st.sp&&V.ph>=2&&V.ph<=3?-3-(V.tt-4)*0.6:0; adi(g,axx,ayy,ar,cl(pit,-10,10),trueBank,C);
    K.tx(g,VI.real,axx,ayy+ar+M.sm+4,{c:C.hyd,s:M.sm,w:700}); K.tx(g,Math.abs(trueBank)>3?VI.turning:VI.level,axx,ayy+ar+M.sm*2+12,{c:C.ink,s:M.sm,mw:rest.w*0.4});
    if(st.sp&&V.ph===2&&!M.ph){ var hm=cl(1-(V.tt-4)/7*0.8,0.1,1); meter(g,rest.x+8,ayy+ar+M.sm*3+26,rest.w*0.3,hm,C,M,C.power,VI.alt); K.plate(g,VI.spiral+" · "+VI.desc,rest.x+rest.w/2,b.y+b.h-M.sm-10,C,{s:M.sm,c:C.power,line:C.power,box:[rest.x,rest.x+rest.w]}); }
    else if(!M.ph&&V.ph>=3) K.plate(g,VI.lean+" · "+VI.trust,rest.x+rest.w/2,b.y+b.h-M.sm-10,C,{s:M.sm,c:C.ink,line:C.accent,box:[rest.x,rest.x+rest.w]});
    /* the timeline */ if(!M.ph){ var tl={x:rest.x+8,y:b.y+6,w:rest.w-16}; g.save(); g.fillStyle=K.surf(C,0.1); K.rr(g,tl.x,tl.y,tl.w,6,3); g.fill(); g.fillStyle=C.accent; K.rr(g,tl.x,tl.y,tl.w*V.tt/TL,6,3); g.fill(); g.restore(); }
    if(M.ph) chipRow(g,[{t:sens,on:true}],W/2,H-M.pad-8,C,M);
  }

  return {
    ctl:ctl, tog:tog, pre:pre, act:act, eq:eq,
    init:function(st){ st.t0=0; st.ix=0; },
    onSet:function(st,k){ if(tp==="scan"&&k==="k") st.au=false; },   /* choosing a sector means scanning by hand: the slider then shows on the canvas */
    draw:function(g,W,H,st,C){ var M=K.m(W,H); if(tp==="scan") drawScan(g,W,H,st,C,M); else if(tp==="night") drawNight(g,W,H,st,C,M); else drawVest(g,W,H,st,C,M); },
    ro:function(st){
      if(tp==="scan"){ var fs=focusSec(st); return [[VI.method,st.m?VI.meth:VI.meth0],[VI.sec,st.au?VI.auto:nf(fs+1)+" / 9"],   /* the automatic scan moves with time; the panel refreshes only after an input */[VI.bear,VI.none],[G.mean,VI.coll],[G.act,VI.act]]; }
      if(tp==="night"){ if(st.il){ var I=IL[st.ix|0]; return [[VI.ill,I[0]],[G.mean,I[1]],[G.act,VI.trust]]; } var off=st.of/100; return [[VI.off,nf(st.of)+"%"],[G.state,off<0.12?VI.gone:VI.seen],[VI.adapt,st.br?VI.lost:nf(st.dk)+"%"],[G.act,st.br?VI.oneEye:VI.dimP]]; }
      var V=vest(st); return [[VI.ph,VP[V.ph]],[VI.feel,Math.abs(V.s)<0.06?VI.sN:V.s>0?VI.sT:VI.sO],[VI.real,V.w>0.02||(st.sp&&V.ph===2)?VI.turning:VI.level],[G.act,VI.trust]];
    }
  };
};

/* ---- readouts: a value with no Arabic is isolated in <bdi> so signs, × and ranges never flip in the RTL panel ---- */
["forces","aoa_stall","aero_effects","nav","wind_triangle","crosswind","airspace","weather","takeoff","approach","abnormal_flight","airport","vision"].forEach(function(n){ var f=LAB[n]; if(typeof f!=="function") return;
  LAB[n]=function(P){ var L=f(P), r=L&&L.ro; if(typeof r!=="function") return L;
    L.ro=function(st){ return (r(st)||[]).map(function(row){ var v=String(row[1]); if(!/[؀-ۿ]/.test(v)&&v.indexOf("<bdi>")<0&&/[A-Za-z]|[0-9]/.test(v)) v="<bdi>"+v+"</bdi>"; return [row[0],v]; }); }; return L; }; });

K.en(Z);
})();
