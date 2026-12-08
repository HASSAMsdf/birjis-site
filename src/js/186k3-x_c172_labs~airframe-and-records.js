/* ---------- 172 lesson labs, airframe and records: doc_flow, inspect_clock, risk_layers, hardware, sheet_metal, corrosion_ndi,
   structure, stations_wb, ground_handle, controls, cable_run, gear. Contract: docs/C172-LABS.md. Needs 186k1-x_c172_labs.js (window.C7LK).
   Aircraft numbers come only from verified facts (K.num/K.ft/K.rng); everything else is a generic slider, a textbook proportion or a
   computed value, and illustrative values are labelled «مثال». No timers, no DOM: the lessons framework drives step/draw. ---------- */
(function(){
"use strict";
var WIN=window, K=WIN.C7LK, LAB=WIN.C7LAB, PI2=Math.PI*2, DEG=Math.PI/180;
if(!K||!LAB) return;

/* ---------- shared private helpers ---------- */
/* T(ar,en): register an English pair and return the Arabic */
function T(ar,en){ var o={}; o[ar]=en; K.en(o); return ar; }
function TT(list){ var o={}; for(var i=0;i<list.length;i++) o[list[i][0]]=list[i][1]; K.en(o); }
/* JP(a,b[,sep]): join two [ar,en] pairs, register the joined pair at load, return [ar,en] */
function JP(a,b,sep){ sep=sep||" · "; var r=[a[0]+sep+b[0],a[1]+sep+b[1]]; TT([r]); return r; }
function EN0(ar){ var E=WIN.C7LAB_EN; return K.ar(ar)?(E&&E[ar]!=null?E[ar]:ar):ar; }
/* J(arA,arB): the same, from two Arabic strings already paired (load time only) */
function J(a,b,sep){ return JP([a,EN0(a)],[b,EN0(b)],sep)[0]; }
/* readout labels used inside ro(): registered here, at load, because the books merge the English pairs once (186l), before any ro() runs */
var LREMIND=T("تذكير","Reminder"), LVALUES=T("القيم","Values"), LTHEN=T("بعدها","Then"), LRAISE=T("ترفع المتانة","Raises the strength"), LNOEFF=T("لا تستجيب هنا","No effect here");
var S={ step:T("الخطوة","Step"), next:T("الخطوة التالية","Next step"), node:T("العقدة","Node"), mean:T("معناها","What it means"), nxt:T("التالي","Next"),
  out:T("النتيجة","Outcome"), ex:T("مثال","Example"), rel:T("نسبي","Relative"), yes:T("نعم","Yes"), no:T("لا","No"), none:T("لا شيء","None"),
  ok:T("ضمن الحد","Within the limit"), over:T("تجاوز الحد","Over the limit") };
function cl(v,a,b){ return v<a?a:v>b?b:v; }
function lerp(a,b,t){ return a+(b-a)*t; }
function ez(cur,tgt,dt,r){ return cur+(tgt-cur)*Math.min(1,dt*(r||6)); }
function sgn(v){ return v<0?-1:v>0?1:0; }
/* caption (top right, muted); returns the y where the next band starts */
function cap(g,W,M,C,s){ if(s) K.tx(g,s,W-M.pad,M.pad+M.fs*0.6,{c:C.muted,s:M.fs,w:600,a:"right",mw:W-2*M.pad}); return M.pad+(s?M.fs+8:2); }
/* focus label on an accent plate, centred on x but kept inside the canvas */
function focus(g,s,x,y,W,M,C,col){ return K.plate(g,s,x,y,C,{s:M.fs,w:600,line:col||C.accent,c:C.ink,box:[M.pad,W-M.pad],mw:W-2*M.pad-8}); }
function sub(g,s,x,y,W,M,C,col){ return K.plate(g,s,x,y,C,{s:M.sm,w:500,line:K.alpha(col||C.muted,0.7),c:col||C.ink,box:[M.pad,W-M.pad],mw:W-2*M.pad-8}); }
function line(g,pts,col,w,dash,al){ if(!pts||pts.length<2) return; g.save(); g.strokeStyle=col; g.lineWidth=w||1.5; g.lineCap="round"; g.lineJoin="round";
  if(dash) g.setLineDash(dash); if(al!=null) g.globalAlpha=al; g.beginPath(); g.moveTo(pts[0][0],pts[0][1]); for(var i=1;i<pts.length;i++) g.lineTo(pts[i][0],pts[i][1]); g.stroke(); g.restore(); }
function seg(g,x1,y1,x2,y2,col,w,dash){ g.save(); g.strokeStyle=col; g.lineWidth=w||1.5; g.lineCap="round"; if(dash) g.setLineDash(dash); g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); g.restore(); }
function dot(g,x,y,r,col){ g.beginPath(); g.arc(x,y,r,0,PI2); g.fillStyle=col; g.fill(); }
function ring(g,x,y,r,col,w){ g.beginPath(); g.arc(x,y,r,0,PI2); g.strokeStyle=col; g.lineWidth=w||1.5; g.stroke(); }
function box(g,x,y,w,h,r,fill,stroke,lw){ K.rr(g,x,y,w,h,r); if(fill){ g.fillStyle=fill; g.fill(); } if(stroke){ g.lineWidth=lw||1.2; g.strokeStyle=stroke; g.stroke(); } }
/* polyline length / point at distance */
function plen(p){ var L=0; for(var i=1;i<p.length;i++) L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]); return L; }
function pat(p,d){ for(var i=1;i<p.length;i++){ var l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]); if(d<=l||i===p.length-1){ var t=l>0?cl(d/l,0,1):0; return [lerp(p[i-1][0],p[i][0],t),lerp(p[i-1][1],p[i][1],t)]; } d-=l; } return p[0]; }
/* a small bar gauge (horizontal), frac 0..1 */
function hbar(g,x,y,w,h,f,col,C,lim){ box(g,x,y,w,h,h/2,K.surf(C,0.08),C.line,1); if(f>0){ g.save(); K.rr(g,x,y,w,h,h/2); g.clip(); g.fillStyle=col; g.fillRect(x,y,w*cl(f,0,1.2),h); g.restore(); }
  if(lim!=null){ var lx=x+w*cl(lim,0,1); seg(g,lx,y-3,lx,y+h+3,C.power,2); } }
/* deterministic pseudo random 0..1 */
function prn(n){ var x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }
/* a token with a halo */
function token(g,x,y,r,C,col){ g.save(); g.fillStyle=K.alpha(col||C.accent,0.25); g.beginPath(); g.arc(x,y,r*2.2,0,PI2); g.fill(); g.restore(); dot(g,x,y,r,col||C.accent); ring(g,x,y,r,C.panel,1.2); }
/* a cross mark */
function cross(g,x,y,r,col){ g.save(); g.strokeStyle=col; g.lineWidth=Math.max(1.6,r*0.35); g.lineCap="round"; g.beginPath(); g.moveTo(x-r,y-r); g.lineTo(x+r,y+r); g.moveTo(x+r,y-r); g.lineTo(x-r,y+r); g.stroke(); g.restore(); }
/* a spring (zigzag) between two points */
function spring(g,x1,y1,x2,y2,n,amp,col,w){ var dx=x2-x1, dy=y2-y1, L=Math.hypot(dx,dy)||1, nx=-dy/L, ny=dx/L; g.save(); g.strokeStyle=col; g.lineWidth=w||1.4; g.lineJoin="round"; g.beginPath(); g.moveTo(x1,y1);
  for(var i=1;i<n*2;i++){ var t=i/(n*2), s=(i%2?1:-1)*amp; g.lineTo(x1+dx*t+nx*s,y1+dy*t+ny*s); } g.lineTo(x2,y2); g.stroke(); g.restore(); }
/* a vertical "hex" decision shape path */
function hexPath(g,x,y,w,h){ var k=Math.min(h*0.45,w*0.18); g.beginPath(); g.moveTo(x-w/2+k,y-h/2); g.lineTo(x+w/2-k,y-h/2); g.lineTo(x+w/2,y); g.lineTo(x+w/2-k,y+h/2); g.lineTo(x-w/2+k,y+h/2); g.lineTo(x-w/2,y); g.closePath(); }
function ftOr(key,alt){ var v=K.ft(key); return v==null?alt:v; }

/* =====================================================================================================================
   doc_flow — documents and decisions as animated charts. P = {chart: tcds|pubs|rts|records|ad|major|mech|ipc|privileges|canifly|arrow|inop|poh}
   ===================================================================================================================== */
TT([["مخطط الوثائق والقرار","Documents and decision flow"]]);
/* --- generic flowchart: nodes on a grid (column 0 at the right), links with conditions, a token walking the path --- */
function flowLab(D){
  var N={}, NL=D.nodes, n0=NL[0];
  NL.forEach(function(n,j){ n.j=j; N[n.id]=n; TT([n.l]); if(n.s) TT([n.s]); });
  if(D.cap) TT([D.cap]);
  function pathOf(st){ var p=[n0.id], cur=n0, loop=null, guard=0;
    while(guard++<40){ var nx=null, outs=D.links.filter(function(l){ return l[0]===cur.id; });
      for(var k=0;k<outs.length;k++){ var l=outs[k], c=l[2];
        if(c==="y"||c==="n"){ var a=!!(cur.q&&cur.q(st)); if((c==="y")===a){ nx=l; break; } }
        else if(typeof c==="function"){ if(c(st)){ nx=l; break; } }
        else if(c==="side") continue;
        else { nx=l; break; } }
      if(!nx) break;
      if(p.indexOf(nx[1])>=0){ loop=nx; break; }
      p.push(nx[1]); cur=N[nx[1]]; }
    return {p:p,loop:loop}; }
  /* longest path over every toggle combination, for the slider range */
  var tks=(D.tog||[]).map(function(t){ return t.k; }), maxLen=1;
  (function(){ var extra=D.combos||[{}]; for(var m=0;m<(1<<tks.length);m++) extra.forEach(function(e){ var st={}; tks.forEach(function(k,i){ st[k]=!!(m&(1<<i)); }); for(var q in e) st[q]=e[q]; maxLen=Math.max(maxLen,pathOf(st).p.length); }); })();
  var LY={W:0,H:0};
  function layout(W,H,M,top,bot){ if(LY.W===W&&LY.H===H) return LY; var x0=M.pad, x1=W-M.pad, y0=top, y1=H-bot, cw=(x1-x0)/D.cols, rh=(y1-y0)/D.rows;
    var nw=Math.min(cw*0.9,170), nh=cl(rh*0.6,18,36), P={};
    NL.forEach(function(n){ var w=nw*(n.wf||1); P[n.id]={x:x1-(n.c+0.5)*cw,y:y0+(n.r+0.5)*rh,w:w,h:nh}; });
    var R={};
    D.links.forEach(function(l,i){ var a=P[l[0]], b=P[l[1]], m=l[3]||"h", pts;
      if(Math.abs(a.y-b.y)<2||m==="d") pts=[[a.x,a.y],[b.x,b.y]];
      else if(Math.abs(a.x-b.x)<2) pts=[[a.x,a.y],[b.x,b.y]];
      else if(Math.abs(a.x-b.x)<b.w/2-6&&m!=="h2") pts=[[a.x,a.y],[a.x,b.y]];
      else if(m==="v") pts=[[a.x,a.y],[a.x,b.y],[b.x,b.y]];
      else if(m==="b"){ var yy=Math.max(a.y,b.y)+rh*0.5; pts=[[a.x,a.y],[a.x,yy],[b.x,yy],[b.x,b.y]]; }
      else pts=[[a.x,a.y],[b.x,a.y],[b.x,b.y]];
      clipEnd(pts,a,true); clipEnd(pts,b,false); R[i]=pts; });
    LY={W:W,H:H,P:P,R:R,cw:cw,rh:rh}; return LY; }
  function clipEnd(pts,r,start){ var i=start?0:pts.length-1, j=start?1:pts.length-2, p=pts[i], q=pts[j], dx=q[0]-p[0], dy=q[1]-p[1], L=Math.hypot(dx,dy)||1, ux=dx/L, uy=dy/L;
    var tx=Math.abs(ux)>1e-6?(r.w/2)/Math.abs(ux):1e9, ty=Math.abs(uy)>1e-6?(r.h/2)/Math.abs(uy):1e9, t=Math.min(tx,ty)+(start?1:3);
    pts[i]=[p[0]+ux*Math.min(t,L-2),p[1]+uy*Math.min(t,L-2)]; }
  function linkIdx(a,b){ for(var i=0;i<D.links.length;i++) if(D.links[i][0]===a&&D.links[i][1]===b) return i; return -1; }
  var ctl=[{k:"n",ar:S.step,min:0,max:Math.max(1,maxLen-1),step:1,v:0,f:function(v,st){ var p=st&&st.pp?st.pp.p:null, id=p?p[Math.min(v|0,p.length-1)]:null; return (v+1)+" / "+(p?p.length:maxLen)+(id?" · "+N[id].l[0]:""); }}];
  return {
    ctl:ctl, tog:D.tog||[], pre:D.pre||[], eq:[],
    act:{ar:S.next,fn:function(st){ var L=st.pp?st.pp.p.length:1; st.n=(st.n+1)%L; }},
    onSet:function(st,k){ if(D.onSet) D.onSet(st,k); },
    init:function(st){ st.ph=0; st.tk=0; },
    calc:function(st){ st.pp=pathOf(st); st.n=cl(Math.round(st.n),0,st.pp.p.length-1); st.cur=st.pp.p[st.n]; },
    step:function(st,dt){ st.ph+=dt; st.tk+=dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,D.cap?D.cap[0]:""), cur=N[st.cur], showSub=!!cur.s&&(!M.ph||H>=260);
      var bandH=M.fs+12+(showSub?M.sm+10:0), bot=M.pad+16, Y=layout(W,H,M,top+bandH+2,bot), P=Y.P, pth=st.pp.p, onP={}, i;
      for(i=0;i<pth.length;i++) onP[pth[i]]=i;
      /* the walked polyline from the start to the current node (+ the loop when the current node closes it) */
      var walk=[], segs=[];
      for(i=1;i<=st.n;i++){ var li=linkIdx(pth[i-1],pth[i]); if(li>=0) segs.push(Y.R[li]); }
      var loopI=st.pp.loop?D.links.indexOf(st.pp.loop):-1, looping=loopI>=0&&st.n===pth.length-1;
      if(looping) segs.push(Y.R[loopI]);
      var nxI=st.n<pth.length-1?linkIdx(pth[st.n],pth[st.n+1]):(loopI>=0&&!looping?loopI:-1), prev=nxI>=0?Y.R[nxI]:null;
      segs.forEach(function(s){ for(var k=0;k<s.length;k++) walk.push(s[k]); });
      /* links */
      var LB=[];
      D.links.forEach(function(l,li){ var pts=Y.R[li], act=(onP[l[0]]!=null&&onP[l[1]]!=null&&onP[l[1]]===onP[l[0]]+1)||(li===loopI), done=act&&onP[l[1]]<=st.n, side=l[2]==="side";
        if(side&&!(N[l[1]].when&&N[l[1]].when(st))) return;
        var col=done?C.accent:act?K.mix(C.panel,C.ink,0.55):K.mix(C.panel,C.ink,0.22);
        if(li===loopI&&!looping) col=K.mix(C.panel,C.accent,0.5);
        line(g,pts,col,done?2:1.4,side?[3,4]:null);
        var e=pts[pts.length-1], f=pts[pts.length-2]; K.arrow(g,f[0],f[1],e[0],e[1],col,done?2:1.4,7);
        if(done) K.flow(g,pts,st.ph,K.alpha(C.panel,0.7),1.2,{dash:3,gap:9,v:22});
        else if(li===nxI) K.flow(g,pts,st.ph,K.alpha(C.accent,0.75),1.6,{dash:4,gap:6,v:18});
        if(l[2]==="y"||l[2]==="n"){ var s0=pts[0], s1=pts[1], mx=lerp(s0[0],s1[0],0.5), my=lerp(s0[1],s1[1],0.5), hz=Math.abs(s1[1]-s0[1])<2;
          LB.push([l[2]==="y"?S.yes:S.no,mx+(hz?0:-9),my+(hz?-8:0),act]); } });
      /* nodes */
      var tokD=-1, tokP=null, WL=walk.length>1?plen(walk):0;
      if(WL>0){ var per=WL/70+1.2, tt=st.tk%per; tokD=Math.min(WL,tt*70); tokP=pat(walk,tokD); }
      else if(prev){ var PL=plen(prev), t2=(st.tk%(PL/45+0.8))*45; tokP=pat(prev,Math.min(PL,t2)); }
      NL.forEach(function(n){ var p=P[n.id], on=onP[n.id]!=null, isCur=n.id===st.cur, hid=n.when&&!n.when(st);
        if(hid&&!on){ g.save(); g.globalAlpha=0.35; }
        var passed=on&&onP[n.id]<=st.n, kc=n.k==="ok"?C.hyd:n.k==="bad"?C.power:n.k==="start"?C.struct:C.ink;
        var fill=isCur?K.mix(C.panel,C.accent,0.2):passed?K.mix(C.panel,kc,0.1):K.surf(C,0.04), stroke=isCur?C.accent:on?K.mix(C.panel,kc,0.75):K.mix(C.panel,C.ink,0.25);
        if(n.k==="dec"){ hexPath(g,p.x,p.y,p.w,p.h); g.fillStyle=fill; g.fill(); g.lineWidth=isCur?2:1.2; g.strokeStyle=stroke; g.stroke(); }
        else box(g,p.x-p.w/2,p.y-p.h/2,p.w,p.h,n.k==="start"?p.h/2:6,fill,stroke,isCur?2:(n.k==="ok"||n.k==="bad")?1.8:1.2);
        K.tx(g,n.l[0],p.x,p.y+0.5,{c:on?C.ink:C.muted,s:M.fs,w:isCur?700:500,mw:p.w-(n.k==="dec"?p.h*0.7:8),rtl:true});
        if(hid&&!on) g.restore();
        if(isCur) K.ping(g,p.x+p.w/2-4,p.y-p.h/2+2,6,st.ph,C.accent); });
      LB.forEach(function(b){ var bw=K.tw(g,b[0],M.sm,600)+6; box(g,b[1]-bw/2,b[2]-M.sm/2-2,bw,M.sm+4,3,K.alpha(C.bg,0.85),null); K.tx(g,b[0],b[1],b[2],{c:b[3]?C.ink:C.muted,s:M.sm,w:600}); });
      if(tokP) token(g,tokP[0],tokP[1],Math.max(3,M.fs*0.32),C);
      /* focus band */
      var cp=P[st.cur], fy=top+(M.fs+12)/2, pl=focus(g,cur.l[0],cl(cp.x,M.pad+50,W-M.pad-50),fy,W,M,C,cur.k==="bad"?C.power:cur.k==="ok"?C.hyd:C.accent);
      if(showSub) sub(g,cur.s[0],pl.x+pl.w/2,fy+(M.fs+12)/2+(M.sm+10)/2,W,M,C,cur.k==="bad"?C.power:null);
      K.dots(g,pth.length,st.n,W/2,H-M.pad-5,C,{gap:Math.min(13,(W*0.6)/Math.max(1,pth.length))});
    },
    ro:function(st){ var pth=st.pp.p, cur=N[st.cur], nx=st.n<pth.length-1?N[pth[st.n+1]].l[0]:(st.pp.loop?N[st.pp.loop[1]].l[0]:"—"), end=N[pth[pth.length-1]];
      var r=[[S.step,(st.n+1)+" / "+pth.length],[S.node,cur.l[0]]]; if(cur.s) r.push([S.mean,cur.s[0]]); r.push([S.nxt,nx],[S.out,end.l[0]]); return r; }
  };
}
var DOCF={
  tcds:{cap:["من شهادة النوع إلى طائرتك","From the type certificate to your aircraft"],cols:4,rows:3,
    nodes:[{id:"tc",l:["شهادة النوع","Type certificate"],c:0,r:0,k:"start",s:["تعتمد تصميم الطراز","Approves the type design"]},
      {id:"ds",l:["صحيفة البيانات","Data sheet"],c:1,r:0,s:["المحرك والمروحة والحدود","Engine, propeller and limits"]},
      {id:"mn",l:["172N","172N"],c:2,r:0,s:["كاربوريتر","Carburettor"]},{id:"mp",l:["172P","172P"],c:3,r:0,s:["كاربوريتر","Carburettor"]},
      {id:"mr",l:["172R","172R"],c:3,r:1,s:["حقن وقود","Fuel injection"]},{id:"ms",l:["172S","172S"],c:2,r:1,s:["حقن وقود","Fuel injection"]},
      {id:"ac",l:["طائرة بعينها","One aircraft"],c:1,r:1,s:["لها شهادة صلاحية خاصة","Has its own airworthiness certificate"]},
      {id:"cm",l:["تطابق الصحيفة؟","Conforms?"],c:0,r:1,s:["قارن الطائرة بالتصميم","Compare the aircraft with the design"]},
      {id:"st",l:["STC أو 337","STC or 337"],c:1,r:2,s:["تعديل معتمد","Approved alteration"],when:function(st){ return !!st.stc; }},
      {id:"ok",l:["صالحة للطيران","Airworthy"],c:0,r:2,k:"ok",s:["تطابق التصميم وحالتها آمنة","Conforms and is in a safe condition"]}],
    links:[["tc","ds"],["ds","mn"],["mn","mp"],["mp","mr","","v"],["mr","ms"],["ms","ac"],["ac","st",function(st){ return !!st.stc; },"v"],["ac","cm",function(st){ return !st.stc; }],["st","cm","","d"],["cm","ok","","v"]],
    tog:[{k:"stc",ar:T("تعديل معتمد STC","Approved alteration (STC)"),v:false}]},
  ad:{cap:["مسار توجيه صلاحية الطيران","The airworthiness directive path"],cols:4,rows:3,
    nodes:[{id:"se",l:["ابحث","Search"],c:0,r:0,k:"start",s:["الهيكل والمحرك والمروحة والأجهزة","Airframe, engine, propeller, appliances"]},
      {id:"rd",l:["اقرأه كاملاً","Read it in full"],c:1,r:0,s:["النطاق والموعد والطريقة","Scope, timing and method"]},
      {id:"ap",l:["ينطبق؟","Applies?"],c:2,r:0,k:"dec",s:["الطراز والرقم التسلسلي","Model and serial number"],q:function(st){ return !!st.ap; }},
      {id:"na",l:["دوّن: لا ينطبق","Not applicable"],c:3,r:0,k:"ok",s:["مع السبب","With the reason"]},
      {id:"co",l:["طريقة الامتثال","Compliance"],c:2,r:1,s:["أو طريقة بديلة AMOC","Or an alternative method (AMOC)"]},
      {id:"re",l:["قيد في السجل","Record entry"],c:1,r:1,s:["الطريقة والتاريخ والوقت","Method, date and time"]},
      {id:"rc",l:["متكرر؟","Recurring?"],c:0,r:1,k:"dec",s:["له موعد قادم","Has a next due time"],q:function(st){ return !!st.rc; }},
      {id:"dn",l:["انتهى","Complete"],c:0,r:2,k:"ok",s:["امتثال نهائي","Terminating action"]},
      {id:"du",l:["الموعد القادم","Next due"],c:1,r:2,s:["بالساعات أو التاريخ","By hours or by date"]}],
    links:[["se","rd"],["rd","ap"],["ap","na","n"],["ap","co","y","v"],["co","re"],["re","rc"],["rc","dn","n","v"],["rc","du","y","d"],["du","co","","h"]],
    tog:[{k:"ap",ar:T("ينطبق على الطائرة","Applies to the aircraft"),v:true},{k:"rc",ar:T("توجيه متكرر","Recurring directive"),v:true}]},
  major:{cap:["إصلاح أو تعديل: كبير أم بسيط؟","Repair or alteration: major or minor?"],cols:4,rows:3,
    nodes:[{id:"in",l:["إصلاح أو تعديل","Repair or mod"],c:0,r:0,k:"start",s:["على الهيكل أو المحرك","On the airframe or engine"]},
      {id:"mj",l:["كبير؟","Major?"],c:1,r:0,k:"dec",s:["حسب التعريف في اللوائح","By the definition in the regulations"],q:function(st){ return !!st.mj; }},
      {id:"ac",l:["بيانات مقبولة","Acceptable data"],c:2,r:0,s:["مثل AC 43.13-1B","Such as AC 43.13-1B"]},
      {id:"lg",l:["قيد وإعادة A&P","A&P sign-off"],c:3,r:0,k:"ok",s:["في سجل الصيانة","In the maintenance record"]},
      {id:"ad",l:["بيانات معتمدة","Approved data"],c:1,r:1,s:["معتمدة من السلطة","Approved by the authority"]},
      {id:"f3",l:["نموذج 337","Form 337"],c:2,r:1,s:["وصف العمل والبيانات","The work and its data"]},
      {id:"ia",l:["موافقة IA","IA approval"],c:3,r:1,k:"ok",s:["إعادة إلى الخدمة","Return to service"]},
      {id:"cp",l:["نسخة للسلطة","Copy filed"],c:3,r:2,s:["ونسخة للمالك","And one for the owner"]},
      {id:"sc",l:["شهادة STC","STC"],c:1,r:2,s:["شهادة نوع إضافية","Supplemental type certificate"],when:function(st){ return !!st.mj&&!!st.stc; }}],
    links:[["in","mj"],["mj","ac","n"],["ac","lg"],["mj","ad","y","v"],["ad","f3",function(st){ return !st.stc; }],["ad","sc",function(st){ return !!st.stc; },"v"],["sc","f3","","d"],["f3","ia"],["ia","cp","","v"]],
    tog:[{k:"mj",ar:T("إصلاح كبير","Major repair"),v:true},{k:"stc",ar:T("بشهادة STC","Under an STC"),v:false}],
    pre:[{ar:T("جهاز بشهادة STC","Equipment under an STC"),set:{mj:true,stc:true}},{ar:T("قطعة مماثلة","Like-for-like part"),set:{mj:false,stc:false}}]},
  canifly:{cap:["هل أستطيع الطيران اليوم؟","Can I fly today?"],cols:4,rows:3,
    nodes:[{id:"ce",l:["الشهادة والهوية","Licence + ID"],c:0,r:0,k:"start",s:["معك وسارية","With you and current"]},
      {id:"md",l:["الشهادة الطبية","Medical"],c:1,r:0,s:["أو BasicMed بشروطه","Or BasicMed, with its conditions"]},
      {id:"fr",l:["المراجعة الدورية","Flight review"],c:2,r:0,s:["مع مدرّب، في موعدها","With an instructor, on time"]},
      {id:"px",l:["ركاب معك؟","Passengers?"],c:3,r:0,k:"dec",s:["حداثة لحمل الركاب","Currency to carry passengers"],q:function(st){ return !!st.pax; }},
      {id:"cu",l:["حداثة الركاب","Pax currency"],c:3,r:1,s:["إقلاعات وهبوطات حديثة","Recent takeoffs and landings"]},
      {id:"fi",l:["لياقتك اليوم","Fit today"],c:2,r:1,k:"dec",s:["IMSAFE","IMSAFE"],q:function(st){ return !!st.fit; }},
      {id:"go",l:["تطير","Go"],c:1,r:1,k:"ok",s:["كل الشروط متحققة","Every condition met"]},
      {id:"ng",l:["لا تطير","Do not fly"],c:2,r:2,k:"bad",s:["اللياقة شرط كل يوم","Fitness is a daily condition"]}],
    links:[["ce","md"],["md","fr"],["fr","px"],["px","cu","y","v"],["px","fi","n","d"],["cu","fi"],["fi","go","y"],["fi","ng","n","v"]],
    tog:[{k:"pax",ar:T("ركاب معك","Passengers aboard"),v:true},{k:"fit",ar:T("لائق اليوم","Fit today"),v:true}],
    pre:[{ar:T("تعب ودواء","Fatigue and medication"),set:{fit:false}},{ar:T("رحلة وحدك","Flying alone"),set:{pax:false,fit:true}}]},
  inop:{cap:["جهاز معطل: أربعة أسئلة","Inoperative equipment: four questions"],cols:4,rows:3,
    nodes:[{id:"st",l:["جهاز معطل","Inop item"],c:0,r:0,k:"start",s:["طائرة بلا قائمة MEL","An aircraft without an MEL"]},
      {id:"q1",l:["قواعد التشغيل؟","Ops rules?"],c:0,r:1,k:"dec",s:["91.205 ونوع الرحلة","91.205 and the kind of flight"],q:function(st){ return st.req===1; }},
      {id:"q2",l:["قائمة KOEL؟","KOEL list?"],c:1,r:1,k:"dec",s:["القسم 2 من الدليل","Handbook section 2"],q:function(st){ return st.req===2; }},
      {id:"q3",l:["توجيه صلاحية؟","An AD?"],c:2,r:1,k:"dec",s:["يشترط الجهاز","Requires the equipment"],q:function(st){ return st.req===3; }},
      {id:"q4",l:["شهادة النوع؟","Type cert?"],c:3,r:1,k:"dec",s:["متطلبات الصحيفة","Data sheet requirements"],q:function(st){ return st.req===4; }},
      {id:"rm",l:["أزله أو عطّله","Deactivate"],c:3,r:0,s:["ودوّن ذلك","And record it"]},
      {id:"pl",l:["لوحة INOP","INOP placard"],c:2,r:0,s:["على الجهاز أو قربه","On or near the equipment"]},
      {id:"go",l:["تطير","Go"],c:1,r:0,k:"ok",s:["إن لم يكن خطراً","If it is not a hazard"]},
      {id:"ng",l:["لا تطير","Do not fly"],c:1.5,r:2,k:"bad",wf:3.9,s:["أصلحه أو تصريح خاص","Repair it, or a special flight permit"]}],
    links:[["st","q1"],["q1","q2","n"],["q2","q3","n"],["q3","q4","n"],["q4","rm","n"],["rm","pl"],["pl","go"],["q1","ng","y"],["q2","ng","y"],["q3","ng","y"],["q4","ng","y"]],
    combos:[{req:0},{req:1},{req:2},{req:3},{req:4}],
    tog:[{k:"rq",ar:T("الجهاز مطلوب","The equipment is required"),v:false}],
    pre:[{ar:T("غير مطلوب","Not required"),set:{req:0}},{ar:T("في قائمة KOEL","In the KOEL"),set:{req:2}},{ar:T("يشترطه توجيه","Required by an AD"),set:{req:3}}],
    onSet:function(st,k){ if(k==="rq") st.req=st.rq?2:0; else if(k==="pre") st.rq=st.req>0; }}
};
/* --- pubs: the publication pyramid, a question drops to the level that answers it --- */
var pubsLab=(function(){
  var LV=[["اللوائح 14 CFR","Regulations (14 CFR)","فوق كل وثيقة","Above every document"],["التوجيهات وصحيفة البيانات","Directives and data sheet","AD إلزامي","An AD is mandatory"],
    ["البيانات المعتمدة","Approved data","STC · 337 معتمد","STC · approved 337"],["وثائق المصنّع","Manufacturer documents","الدليل · الكتالوج · SB","Manual · catalogue · SB"],
    ["البيانات المقبولة","Acceptable data","AC 43.13-1B","AC 43.13-1B"]];
  var Q=[["تعديل كبير","A major alteration",2],["توجيه على المروحة","A directive on the propeller",1],["طريقة فك المحرك","How to remove the engine",3],
    ["إصلاح عام بلا دليل","A general repair with no manual",4],["هل نشرة الخدمة ملزمة؟","Is a service bulletin mandatory?",1],["أي وثيقة تغلب؟","Which document prevails?",0]];
  LV.forEach(function(a){ TT([[a[0],a[1]],[a[2],a[3]]]); a.push(JP([a[0],a[1]],[a[2],a[3]])[0]); }); Q.forEach(function(a){ TT([[a[0],a[1]]]); });
  var CAP=T("تسلسل وثائق الصيانة","The maintenance document hierarchy"), SQ=T("السؤال","Question"), SA=T("يجيب عنه","Answered by"), SN=T("ملاحظة","Note"),
    SR=T("القاعدة","Rule"), SRV=T("الأعلى يغلب الأدنى","The higher level prevails"), SAQ=T("سؤال آخر","Another question");
  return function(){ return {
    ctl:[{k:"q",ar:SQ,min:0,max:Q.length-1,step:1,v:0,f:function(v){ return (v+1)+" / "+Q.length+" · "+Q[v|0][0]; }}], eq:[],
    act:{ar:SAQ,fn:function(st){ st.q=(st.q+1)%Q.length; }},
    init:function(st){ st.ph=0; st.tq=0; st.lq=-1; }, calc:function(st){ st.q=cl(Math.round(st.q),0,Q.length-1); },
    step:function(st,dt){ st.ph+=dt; if(st.lq!==st.q){ st.lq=st.q; st.tq=0; } st.tq+=dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), q=Q[st.q], a=q[2], showSub=!M.ph||H>=260, bandH=M.fs+12+(showSub?M.sm+10:0);
      var side=!M.ph&&W>560, lw=side?W*0.32:0, y0=top+bandH+6, y1=H-M.pad-4, ph=y1-y0, cx=side?(W-lw-M.pad)/2+M.pad*0.5:W/2;
      var bw=Math.min((side?W-lw-3*M.pad:W-2*M.pad),ph*3.2), lh=ph/LV.length, dur=0.45+0.3*(a+1), tt=st.tq%(dur+1.6), f=Math.min(1,tt/dur), fe=f*f*(3-2*f);
      var yc=y0+(a+0.5)*lh, ty=lerp(y0-4,yc,fe), i, hA=bw/2*(0.18+0.82*(a+0.5)/LV.length), txp=cx-hA*0.78*fe;
      for(i=0;i<LV.length;i++){ var yT=y0+i*lh, yB=yT+lh-3, hT=bw/2*(0.18+0.82*i/LV.length), hB=bw/2*(0.18+0.82*(i+1)/LV.length);
        var isA=i===a, hit=ty>yT&&ty<yB+3&&i<=a, col=isA?C.accent:i===0?C.power:i===1?C.fuel:i===4?C.hyd:C.ctrl;
        g.beginPath(); g.moveTo(cx-hT,yT); g.lineTo(cx+hT,yT); g.lineTo(cx+hB,yB); g.lineTo(cx-hB,yB); g.closePath();
        g.fillStyle=K.mix(C.panel,col,isA?0.32:hit?0.26:0.12); g.fill(); g.lineWidth=isA?2:1; g.strokeStyle=isA?C.accent:K.mix(C.panel,col,0.6); g.stroke();
        var wmid=hT+hB, room=Math.max(30,wmid-10), txs=Math.min(M.fs,lh*0.42);
        if(!M.ph&&lh>30&&wmid>200){ K.tx(g,LV[i][0],cx,yT+lh*0.34,{c:C.ink,s:txs,w:isA?700:600,mw:room}); K.tx(g,LV[i][2],cx,yT+lh*0.7,{c:C.muted,s:Math.min(M.sm,lh*0.34),mw:room}); }
        else K.tx(g,LV[i][0],cx,yT+lh*0.47,{c:C.ink,s:Math.max(8.5,txs),w:isA?700:500,mw:room}); }
      /* the question token */
      g.save(); g.fillStyle=K.alpha(C.accent,0.25); g.beginPath(); g.arc(txp,ty,9,0,PI2); g.fill(); g.restore(); dot(g,txp+(f<1?0:Math.sin(st.ph*6)*1.5),ty,6,C.accent);
      K.tx(g,"?",txp,ty+0.5,{c:C.panel,s:9,w:700});
      if(f>=1) K.ping(g,cx+hA*0.8,yc,8,st.ph,C.accent);
      if(side){ var qx=W-M.pad, qy=y0+4, qh=Math.min(26,(ph-8)/Q.length);
        for(i=0;i<Q.length;i++){ var on=i===st.q, yy=qy+i*qh+qh/2; if(on) box(g,W-M.pad-lw+4,yy-qh/2+2,lw-4,qh-4,6,K.mix(C.panel,C.accent,0.15),C.accent,1.2);
          K.tx(g,Q[i][0],qx-8,yy,{c:on?C.ink:C.muted,s:M.sm,w:on?700:400,a:"right",mw:lw-16}); } }
      var fy=top+(M.fs+12)/2, pl=focus(g,q[0],W/2,fy,W,M,C);
      if(showSub) sub(g,LV[a][4],pl.x+pl.w/2,fy+(M.fs+12)/2+(M.sm+10)/2,W,M,C,null);
    },
    ro:function(st){ var q=Q[st.q], L=LV[q[2]]; return [[SQ,q[0]],[SA,L[0]],[SN,L[2]],[SR,SRV]]; }
  }; };
})();
/* --- rts: job -> who does it -> who returns the aircraft to service --- */
var rtsLab=(function(){
  var J=[["صيانة وقائية","Preventive maintenance",0,0,"الملحق A من Part 43","Part 43 appendix A"],["إصلاح بسيط","Minor repair",1,1,"الموقّع هو المشرف","The supervisor signs"],
    ["إصلاح كبير","Major repair",2,2,"مع نموذج 337","With Form 337"],["الفحص السنوي","Annual inspection",3,2,"تفويض الفحص فقط","Inspection authorization only"],
    ["فحص 100 ساعة","100-hour inspection",2,1,"فني بتأهيلي الهيكل والمحرك","A mechanic with both ratings"]];
  var PF=[["الطيار المالك","Pilot-owner"],["تحت إشراف فني","Under supervision"],["فني A&P","A&P mechanic"],["حامل IA","IA holder"]];
  var SG=[["الطيار المالك","Pilot-owner"],["فني A&P","A&P mechanic"],["حامل IA","IA holder"]];
  J.forEach(function(a){ TT([[a[0],a[1]],[a[4],a[5]]]); a.push(JP([a[0],a[1]],[a[4],a[5]])[0]); }); TT(PF); TT(SG);
  var CAP=T("من يصون ومن يعيد للخدمة","Who maintains, who returns to service"), H1=T("العمل","The job"), H2=T("من ينفّذ","Who does it"), H3=T("من يعيد للخدمة","Who returns to service"),
    SE=T("القيد مكتوب","Entry written"), NOE=T("لا إعادة بلا قيد","No return without an entry"), SJ=T("المهمة التالية","Next job"), SRT=T("الإعادة للخدمة","Return to service"),
    SDONE=T("أُعيدت للخدمة","Returned to service");
  J.forEach(function(a){ a.push(JP([a[0],a[1]],[NOE,"No return without an entry"])[0]); });
  return function(){ return {
    ctl:[{k:"n",ar:H1,min:0,max:J.length-1,step:1,v:0,f:function(v){ return (v+1)+" / "+J.length+" · "+J[v|0][0]; }}], tog:[{k:"ent",ar:SE,v:true}], eq:[],
    act:{ar:SJ,fn:function(st){ st.n=(st.n+1)%J.length; }},
    init:function(st){ st.ph=0; st.tj=0; st.ln=-1; }, calc:function(st){ st.n=cl(Math.round(st.n),0,J.length-1); },
    step:function(st,dt){ st.ph+=dt; if(st.ln!==st.n){ st.ln=st.n; st.tj=0; } st.tj+=dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), j=J[st.n], bandH=M.fs+12, y0=top+bandH+M.sm+12, y1=H-M.pad-4;
      var colW=(W-2*M.pad)/3, xs=[W-M.pad-colW/2,W/2,M.pad+colW/2], bw=colW*(M.ph?0.92:0.84), i;
      [H1,H2,H3].forEach(function(h,k){ K.tx(g,h,xs[k],y0-M.sm*0.9,{c:C.muted,s:M.sm,w:600,mw:colW-6}); });
      function col(list,k,sel,col0){ var n=list.length, rh=(y1-y0)/n, bh=Math.min(rh*0.72,32), out=[];
        for(var q=0;q<n;q++){ var y=y0+rh*(q+0.5), on=q===sel; box(g,xs[k]-bw/2,y-bh/2,bw,bh,7,on?K.mix(C.panel,col0,0.2):K.surf(C,0.04),on?col0:C.line,on?1.8:1);
          K.tx(g,list[q][0],xs[k],y+0.5,{c:on?C.ink:C.muted,s:M.fs,w:on?700:400,mw:bw-8}); out.push([xs[k],y,bh]); } return out; }
      var A=col(J,0,st.n,C.accent), B=col(PF,1,j[2],C.ctrl), Cc=col(SG,2,j[3],st.ent?C.hyd:C.power);
      var a=A[st.n], b=B[j[2]], c=Cc[j[3]], p1=[[a[0]-bw/2,a[1]],[b[0]+bw/2,b[1]]], p2=[[b[0]-bw/2,b[1]],[c[0]+bw/2,c[1]]];
      line(g,p1,C.accent,2); K.arrow(g,p1[0][0],p1[0][1],p1[1][0],p1[1][1],C.accent,2,7);
      line(g,p2,st.ent?C.hyd:C.power,2,st.ent?null:[4,4]); K.arrow(g,p2[0][0],p2[0][1],p2[1][0],p2[1][1],st.ent?C.hyd:C.power,2,7);
      var tt=st.tj%3.2, f=Math.min(1,tt/1.6), pp=f<0.5?pat(p1,plen(p1)*f*2):pat(p2,plen(p2)*(f-0.5)*2);
      if(f<1) token(g,pp[0],pp[1],Math.max(3,M.fs*0.3),C);
      else if(st.ent){ /* the signature being written */ var sx=c[0]-bw*0.32, sw=bw*0.64, k2=Math.min(1,(tt-1.6)/1.0), pts=[];
        for(var u=0;u<=24*k2;u++){ var x=sx+sw*u/24; pts.push([x,c[1]+c[2]*0.62+Math.sin(u*1.3)*2.4]); } line(g,pts,C.hyd,1.4); if(k2>=1) K.tick(g,c[0]+bw/2-2,c[1]-c[2]/2+2,5,C); }
      else cross(g,c[0]+bw/2-4,c[1]-c[2]/2+4,3.5,C.power);
      var fy=top+(M.fs+12)/2; focus(g,st.ent?j[6]:j[7],W/2,fy,W,M,C,st.ent?C.accent:C.power);
    },
    ro:function(st){ var j=J[st.n]; return [[H1,j[0]],[H2,PF[j[2]][0]],[H3,SG[j[3]][0]],[SRT,st.ent?SDONE:NOE]]; }
  }; };
})();
/* --- records: a logbook entry filling line by line --- */
var recLab=(function(){
  var LM=[["وصف العمل","Description of the work"],["تاريخ الإنجاز","Date completed"],["اسم المنفّذ","Name of the person"],["التوقيع","Signature"],["رقم الشهادة ونوعها","Certificate number and kind"]];
  var LI=[["نوع الفحص ونطاقه","Type and extent of inspection"],["التاريخ","Date"],["الوقت الكلي في الخدمة","Total time in service"],["التوقيع","Signature"],["رقم الشهادة ونوعها","Certificate number and kind"],["صالحة أو قائمة العيوب","Airworthy, or a list of defects"]];
  TT(LM); TT(LI);
  var CAPM=T("قيد صيانة","Maintenance record entry"), CAPI=T("قيد فحص","Inspection entry"), SL=T("السطر","Line"), SI=T("قيد فحص","Inspection entry"), SM=T("نسيت التوقيع","Signature forgotten"),
    SNX=T("السطر التالي","Next line"), SST=T("حالة القيد","Entry status"), SCMP=T("مكتمل","Complete"), SINC=T("القيد غير مكتمل","Entry incomplete"), SWR=T("يُكتب الآن","Being written"), SKIND=T("نوع القيد","Entry type");
  function lines(st){ return st.ins?LI:LM; }
  return function(){ return {
    ctl:[{k:"n",ar:SL,min:0,max:LI.length-1,step:1,v:0,f:function(v,st){ var L=st?lines(st):LM, i=Math.min(v|0,L.length-1); return (i+1)+" / "+L.length+" · "+L[i][0]; }}],
    tog:[{k:"ins",ar:SI,v:false},{k:"miss",ar:SM,v:false}], eq:[],
    act:{ar:SNX,fn:function(st){ st.n=(st.n+1)%lines(st).length; }},
    init:function(st){ st.ph=0; st.tl=0; st.ln=-1; }, calc:function(st){ st.n=cl(Math.round(st.n),0,lines(st).length-1); },
    step:function(st,dt){ st.ph+=dt; if(st.ln!==st.n){ st.ln=st.n; st.tl=0; } st.tl+=dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), L=lines(st), top=cap(g,W,M,C,st.ins?CAPI:CAPM), y0=top+M.fs+16, y1=H-M.pad-14, sigI=3;
      var pw=Math.min(W-2*M.pad,540), px=(W-pw)/2, lh=(y1-y0)/L.length, labW=pw*(M.ph?0.46:0.38), i;
      box(g,px,y0-4,pw,y1-y0+8,8,K.mix(C.panel,C.fuel,0.06),C.line,1);
      seg(g,px+pw-labW,y0,px+pw-labW,y1,K.alpha(C.power,0.4),1);
      for(i=0;i<L.length;i++){ var y=y0+lh*(i+1)-4, yc=y0+lh*(i+0.5), done=i<st.n, cur=i===st.n, miss=st.miss&&i===sigI;
        seg(g,px+8,y,px+pw-8,y,K.alpha(C.ink,0.15),1);
        if(cur) box(g,px+3,yc-lh/2+1,pw-6,lh-2,5,K.alpha(miss?C.power:C.accent,0.1),null);
        K.tx(g,L[i][0],px+pw-10,yc,{c:miss?C.power:cur?C.ink:done?C.ink:C.muted,s:M.fs,w:cur?700:500,a:"right",mw:labW-16});
        var x0=px+pw-labW-10, xw=x0-(px+12), k=done?1:cur?Math.min(1,st.tl/1.6):0;
        if(miss&&(done||cur)){ box(g,px+12,yc-lh*0.28,xw,lh*0.56,4,null,C.power,1.4); if(cur||done) K.tx(g,"?",px+12+xw/2,yc,{c:C.power,s:M.fs,w:700}); continue; }
        if(k>0){ var pts=[], n=Math.max(2,Math.round(30*k)), amp=Math.min(4,lh*0.18); for(var u=0;u<=n;u++){ var x=x0-xw*(u/30); pts.push([x,yc+Math.sin(u*1.7+i)*amp*(i===sigI?1.6:0.7)+Math.sin(u*0.6)*amp*0.4]); }
          line(g,pts,i===sigI?C.ctrl:K.mix(C.ink,C.panel,0.2),i===sigI?1.6:1.2);
          if(cur&&k<1){ var e=pts[pts.length-1]; seg(g,e[0],e[1],e[0]+9,e[1]-12,C.accent,2.4); } } }
      var fy=top+(M.fs+12)/2, cl0=L[st.n][0];
      focus(g,cl0,W/2,fy,W,M,C,st.miss&&st.n>=sigI?C.power:C.accent);
      K.dots(g,L.length,st.n,W/2,H-M.pad-4,C,{});
    },
    ro:function(st){ var L=lines(st); return [[SKIND,st.ins?CAPI:CAPM],[SL,(st.n+1)+" / "+L.length],[SWR,L[st.n][0]],[SST,st.miss?SINC:st.n===L.length-1?SCMP:"—"]]; }
  }; };
})();
/* --- mech: what each certificate lets you do --- */
var mechLab=(function(){
  var R=[["صيانة الهيكل وإعادته","Airframe work and return",function(a,p,i){ return a; },"A"],["صيانة المحرك وإعادته","Engine work and return",function(a,p,i){ return p; },"P"],
    ["فحص 100 ساعة","100-hour inspection",function(a,p,i){ return a&&p; },"A+P"],["إصلاح كبير: العمل","Major repair: the work",function(a,p,i){ return a||p; },"A/P"],
    ["إصلاح كبير: الإعادة","Major repair: return to service",function(a,p,i){ return i; },"IA"],["الفحص السنوي","Annual inspection",function(a,p,i){ return i; },"IA"],
    ["إصلاح كبير للمروحة","Major propeller repair",function(){ return false; },"x"],["إصلاح الأجهزة","Instrument repair",function(){ return false; },"x"]];
  R.forEach(function(r){ TT([[r[0],r[1]]]); });
  var SY0=["يستطيع","Can"], SN0=["لا يستطيع","Cannot"]; R.forEach(function(r){ r.push(JP([r[0],r[1]],SY0)[0],JP([r[0],r[1]],SN0)[0]); });
  var CAP=T("صلاحيات فني الصيانة","Mechanic privileges"), SA=T("تأهيل الهيكل","Airframe rating"), SP=T("تأهيل المحرك","Powerplant rating"), SIA=T("تفويض الفحص IA","Inspection authorization (IA)"),
    ST=T("المهمة","Task"), SN=T("المهمة التالية","Next job"), SNEED=T("يحتاج","Needs"), SCAN=T("هذا الفني","This mechanic"), SY=T("يستطيع","Can"), SNo=T("لا يستطيع","Cannot"),
    SRS=T("محطة إصلاح","Repair station"), HA=T("الهيكل","Airframe"), HP=T("مجموعة المحرك","Powerplant"), HI=T("IA","IA");
  function need(r){ return r[3]==="x"?SRS:r[3]==="A+P"?HA+" + "+HP:r[3]==="A/P"?HA+" / "+HP:r[3]==="A"?HA:r[3]==="P"?HP:SIA; }
  return function(){ return {
    ctl:[{k:"n",ar:ST,min:0,max:R.length-1,step:1,v:0,f:function(v){ return (v+1)+" / "+R.length+" · "+R[v|0][0]; }}],
    tog:[{k:"a",ar:SA,v:true},{k:"p",ar:SP,v:true},{k:"ia",ar:SIA,v:false}], eq:[],
    act:{ar:SN,fn:function(st){ st.n=(st.n+1)%R.length; }},
    onSet:function(st,k){ if(k==="ia"&&st.ia){ st.a=true; st.p=true; } if((k==="a"||k==="p")&&!st[k]) st.ia=false; },
    init:function(st){ st.ph=0; st.tr=0; st.ln=-1; }, calc:function(st){ st.n=cl(Math.round(st.n),0,R.length-1); },
    step:function(st,dt){ st.ph+=dt; if(st.ln!==st.n){ st.ln=st.n; st.tr=0; } st.tr+=dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), y0=top+M.fs+16+M.sm+4, y1=H-M.pad-2, n=R.length, rh=(y1-y0)/n, x1=W-M.pad, x0=M.pad, tw=(x1-x0);
      var taskW=tw*0.46, cw=(tw-taskW)/4, cx=[x1-taskW-cw*0.5,x1-taskW-cw*1.5,x1-taskW-cw*2.5], vx=x0+cw*0.5, i, k;
      [HA,HP,HI].forEach(function(h,j){ var on=j===0?st.a:j===1?st.p:st.ia; K.plate(g,M.ph?["A","P","IA"][j]:h,cx[j],y0-M.sm*0.9,C,{s:M.sm,c:on?C.ink:C.muted,line:on?C.hyd:C.line,bg:on?K.mix(C.panel,C.hyd,0.15):null,mw:cw-2,m:M.ph}); });
      for(i=0;i<n;i++){ var r=R[i], yc=y0+rh*(i+0.5), on=i===st.n, can=r[2](st.a,st.p,st.ia);
        if(on) box(g,x0,yc-rh/2+1,tw,rh-2,5,K.mix(C.panel,C.accent,0.12),C.accent,1.2); else if(i%2) box(g,x0,yc-rh/2+1,tw,rh-2,4,K.surf(C,0.03),null);
        K.tx(g,r[0],x1-6,yc,{c:on?C.ink:C.muted,s:Math.min(M.fs,rh*0.62),w:on?700:400,a:"right",mw:taskW-10});
        var cols=r[3]==="x"?[]:r[3]==="A"?[0]:r[3]==="P"?[1]:r[3]==="IA"?[2]:[0,1], rr=Math.min(rh*0.28,6);
        for(k=0;k<3;k++){ if(cols.indexOf(k)>=0){ dot(g,cx[k],yc,rr,on?C.accent:K.mix(C.panel,C.ink,0.5)); } else dot(g,cx[k],yc,1.6,K.mix(C.panel,C.ink,0.2)); }
        if(r[3]==="A+P") seg(g,cx[0]-rr,yc,cx[1]+rr,yc,on?C.accent:K.mix(C.panel,C.ink,0.4),1.4);
        if(r[3]==="x") cross(g,cx[1],yc,rr*0.8,K.alpha(C.power,on?1:0.5));
        if(can) K.tick(g,vx,yc,Math.min(rh*0.32,7),C); else cross(g,vx,yc,Math.min(rh*0.22,4.5),K.alpha(C.power,on?1:0.55)); }
      var yc2=y0+rh*(st.n+0.5), f=(st.tr%2.2)/2.2, tx=lerp(x1-taskW,vx+8,Math.min(1,f*1.4)); token(g,tx,yc2,Math.max(2.5,Math.min(rh*0.18,4)),C);
      var r2=R[st.n], can2=r2[2](st.a,st.p,st.ia), fy=top+(M.fs+12)/2;
      focus(g,can2?r2[4]:r2[5],W/2,fy,W,M,C,can2?C.hyd:C.power);
    },
    ro:function(st){ var r=R[st.n], can=r[2](st.a,st.p,st.ia); return [[ST,r[0]],[SNEED,need(r)],[SCAN,can?SY:SNo]]; }
  }; };
})();
/* --- ipc: an exploded drawing with item numbers and the list rows (no part numbers) --- */
var ipcLab=(function(){
  var IT=[["غطاء","Cover",1],["حشية","Gasket",1],["برغي","Screw",6],["حلقة قفل","Lock washer",6],["حلقة مسطحة","Flat washer",6]];
  IT.forEach(function(a,i){ TT([[a[0],a[1]]]); a.push(JP(["البند "+(i+1),"Item "+(i+1)],[a[0],a[1]])[0]); });
  var CAP=T("صفحة كتالوج: شكل مثال","Catalogue page: example figure"), SI=T("البند","Item"), SD=T("الوصف","Description"), SPN=T("رقم القطعة","Part number"), SQ=T("العدد","Qty"),
    SX=T("مفكّك","Exploded"), SS=T("قطعة بديلة","Superseded part"), SNX=T("البند التالي","Next item"), SFROM=T("من الكتالوج الساري","From the current catalogue"),
    SSUP=T("يحل محلها رقم أحدث","A newer number replaces it"), SCHK=T("طابق الرقم التسلسلي","Match the serial number"), SAPP=T("التحقق","Check");
  return function(){ return {
    ctl:[{k:"n",ar:SI,min:0,max:IT.length-1,step:1,v:0,f:function(v){ return (v+1)+" / "+IT.length+" · "+IT[v|0][0]; }}], tog:[{k:"ex",ar:SX,v:true},{k:"sup",ar:SS,v:false}], eq:[],
    act:{ar:SNX,fn:function(st){ st.n=(st.n+1)%IT.length; }},
    init:function(st){ st.ph=0; st.e=1; }, calc:function(st){ st.n=cl(Math.round(st.n),0,IT.length-1); },
    step:function(st,dt){ st.ph+=dt; var tg=st.ex?(0.78+0.22*Math.sin(st.ph*1.1)):0; st.e=ez(st.e,tg,dt,3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), y0=top+M.fs+16, y1=H-M.pad-2, dw=W*(M.ph?0.4:0.44), cx=M.pad+dw/2, e=st.e, ah=y1-y0;
      var u=Math.min(dw*0.8,ah*0.9), base=y1-ah*0.08, gap=ah*0.15*e, sel=st.n, i;
      function hi(i){ return i===sel; }
      function pcol(i,b){ return hi(i)?C.accent:b; }
      /* base surface (not an item) */
      g.save(); g.setLineDash([3,3]); box(g,cx-u/2,base,u,ah*0.07,3,K.surf(C,0.06),K.mix(C.panel,C.ink,0.3),1); g.restore();
      var gy=base-3-gap*0.6, cy=gy-4-gap, wy=cy-u*0.22-gap*0.9, ly=wy-5-gap*0.5, sy=ly-6-gap*0.9;
      /* 2 gasket */ box(g,cx-u*0.44,gy-2,u*0.88,4,2,K.mix(C.panel,pcol(1,C.struct),0.45),pcol(1,K.mix(C.panel,C.ink,0.5)),hi(1)?1.8:1);
      /* 1 cover */ g.beginPath(); g.moveTo(cx-u*0.45,cy); g.lineTo(cx-u*0.42,cy-u*0.16); g.quadraticCurveTo(cx,cy-u*0.27,cx+u*0.42,cy-u*0.16); g.lineTo(cx+u*0.45,cy); g.closePath();
      g.fillStyle=K.mix(C.panel,pcol(0,C.struct),0.35); g.fill(); g.lineWidth=hi(0)?2:1.2; g.strokeStyle=pcol(0,K.mix(C.panel,C.ink,0.6)); g.stroke();
      var sxs=[cx-u*0.34,cx+u*0.34];
      sxs.forEach(function(x){ /* 5 flat washer */ box(g,x-u*0.06,wy-1.5,u*0.12,3,1.5,K.mix(C.panel,pcol(4,C.struct),0.5),pcol(4,K.mix(C.panel,C.ink,0.5)),hi(4)?1.6:1);
        /* 4 lock washer */ g.beginPath(); g.ellipse(x,ly,u*0.05,2.2,0,0,PI2); g.lineWidth=hi(3)?2.2:1.4; g.strokeStyle=pcol(3,K.mix(C.panel,C.ink,0.55)); g.stroke();
        /* 3 screw */ box(g,x-u*0.045,sy-u*0.05,u*0.09,u*0.05,2,K.mix(C.panel,pcol(2,C.struct),0.45),pcol(2,K.mix(C.panel,C.ink,0.6)),hi(2)?1.6:1);
        g.save(); g.strokeStyle=pcol(2,K.mix(C.panel,C.ink,0.5)); g.lineWidth=hi(2)?1.8:1.1; g.beginPath(); g.moveTo(x,sy); g.lineTo(x,sy+u*0.12+gap*0.5); g.stroke();
        for(var k=1;k<5;k++){ var yy=sy+k*(u*0.12+gap*0.5)/5; g.beginPath(); g.moveTo(x-2.5,yy); g.lineTo(x+2.5,yy+1.2); g.stroke(); } g.restore(); });
      if(e>0.15){ g.save(); g.strokeStyle=K.alpha(C.muted,0.5); g.setLineDash([2,3]); g.lineWidth=1; g.beginPath(); g.moveTo(sxs[0],sy); g.lineTo(sxs[0],base); g.moveTo(sxs[1],sy); g.lineTo(sxs[1],base); g.stroke(); g.restore(); }
      /* index balloons with leaders */
      var bal=[[cx+u*0.1,cy-u*0.2],[cx+u*0.1,gy],[sxs[1],sy-u*0.03],[sxs[1],ly],[sxs[1],wy]], bx=cx+u*0.62, br=Math.max(6,M.fs*0.7);
      for(i=0;i<IT.length;i++){ var by=y0+br+i*Math.min((ah-2*br)/(IT.length-1),br*3.2), p=bal[i], on=hi(i);
        seg(g,bx-br,by,p[0],p[1],on?C.accent:K.alpha(C.ink,0.35),on?1.4:1); dot(g,bx,by,br,on?C.accent:K.surf(C,0.1)); ring(g,bx,by,br,on?C.accent:K.mix(C.panel,C.ink,0.4),1.2);
        K.tx(g,String(i+1),bx,by+0.5,{c:on?C.panel:C.ink,s:Math.min(M.fs,br*1.3),w:700,m:true}); if(on) K.ping(g,p[0],p[1],7,st.ph,C.accent); }
      /* the list (right side) */
      var tx0=bx+br+M.pad, tx1=W-M.pad, tw=tx1-tx0, rows=IT.length+1, rh=Math.min(28,ah/rows), ty=y0+2;
      var cI=tx1-tw*0.12, cD=tx1-tw*0.42, cP=tx1-tw*0.77, cQ=tx0+tw*0.08, fs=Math.min(M.fs,rh*0.5);
      box(g,tx0,ty,tw,rh*rows,6,K.surf(C,0.03),C.line,1);
      [[SI,cI],[SD,cD],[M.ph?"P/N":SPN,cP],[SQ,cQ]].forEach(function(h){ K.tx(g,h[0],h[1],ty+rh/2,{c:C.muted,s:Math.min(M.sm,fs),w:600,mw:tw*0.3}); });
      for(i=0;i<IT.length;i++){ var ry=ty+rh*(i+1), on2=hi(i); if(on2) box(g,tx0+2,ry+1,tw-4,rh-2,4,K.mix(C.panel,C.accent,0.16),C.accent,1.2);
        seg(g,tx0+4,ry,tx1-4,ry,K.alpha(C.ink,0.1),1);
        K.tx(g,String(i+1),cI,ry+rh/2,{c:C.ink,s:fs,w:on2?700:400,m:true}); K.tx(g,IT[i][0],cD,ry+rh/2,{c:on2?C.ink:C.muted,s:fs,w:on2?700:400,mw:tw*0.33});
        g.save(); g.strokeStyle=K.alpha(C.ink,0.28); g.lineWidth=2; g.setLineDash([5,3]); g.beginPath(); g.moveTo(cP-tw*0.12,ry+rh/2); g.lineTo(cP+tw*0.12,ry+rh/2); g.stroke(); g.restore();
        if(on2&&st.sup) K.arrow(g,cP+tw*0.14,ry+rh/2,cP-tw*0.14,ry+rh/2,C.power,1.6,6);
        K.tx(g,String(IT[i][2]),cQ,ry+rh/2,{c:C.ink,s:fs,m:true}); }
      var fy=top+(M.fs+12)/2; focus(g,IT[sel][3],W/2,fy,W,M,C,st.sup?C.power:C.accent);
    },
    ro:function(st){ var it=IT[st.n]; return [[SI,String(st.n+1)],[SD,it[0]],[SPN,st.sup?SSUP:SFROM],[SQ,String(it[2])],[SAPP,SCHK]]; }
  }; };
})();
/* --- privileges: no pay; cost sharing on a balance --- */
var privLab=(function(){
  var CAP=T("امتياز بلا أجر: تقاسم النفقات","No pay: sharing the costs"), SPX=T("عدد الركاب","Passengers"), SSH=T("حصة الطيار","Pilot's share"), SEQ=T("الحصة المتساوية","Equal share"),
    SCP=T("غاية مشتركة","Common purpose"), SOK=T("تقاسم مسموح","Sharing allowed"), SNO=T("تعويض: ممنوع","Compensation: not allowed"), SNP=T("ممنوع: بلا غاية مشتركة","Not allowed: no common purpose"),
    SCOST=T("وقود · زيت · رسوم المطار · الإيجار","Fuel · oil · airport fees · rental"), SPIL=T("الطيار","Pilot"), SPAX=T("راكب","Passenger"), SV=T("الحكم","Verdict"),
    SEND=T("172S: لا تظهير إضافي","172S: no extra endorsement"), SFX=T("مروحة ثابتة الخطوة","Fixed-pitch propeller"), SFG=T("عجلات ثابتة","Fixed landing gear"), SCOSTS=T("النفقات","Expenses"), TFX=T("✓ مروحة ثابتة الخطوة","✓ Fixed-pitch propeller"), TFG=T("✓ عجلات ثابتة","✓ Fixed landing gear");
  return function(){ return {
    ctl:[{k:"pax",ar:SPX,min:1,max:3,step:1,v:2,f:function(v){ return K.nf(v,0); }},{k:"sh",ar:SSH,min:0,max:100,step:1,v:20,f:function(v){ return K.nf(v,0)+" %"; }}],
    tog:[{k:"cp",ar:SCP,v:true}], eq:[T("الحصة المتساوية = 100 % ÷ (عدد الركاب + 1)","Equal share = 100 % / (passengers + 1)"),T("حصة الطيار ≥ الحصة المتساوية","Pilot share ≥ equal share")],
    pre:[{ar:T("الطيار يدفع حصته","The pilot pays a full share"),set:{sh:34,pax:2}},{ar:T("الركاب يدفعون كل شيء","The passengers pay everything"),set:{sh:0}}],
    init:function(st){ st.ph=0; st.tilt=0; }, calc:function(st){ st.eq=100/(st.pax+1); st.ok=st.sh>=st.eq-0.5&&st.cp; },
    step:function(st,dt){ st.ph+=dt; var tg=cl((st.sh-st.eq)/40,-1,1)*0.32; st.tilt=ez(st.tilt,tg,dt,3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), n=st.pax+1, y0=top+M.fs+18, bx0=M.pad, bx1=W-M.pad, bw=bx1-bx0, bh=Math.max(16,M.fs*1.7), i;
      /* the cost bar split into seats */
      K.tx(g,SCOST,W/2,y0+bh+M.sm,{c:C.muted,s:M.sm,mw:bw});
      var pw=bw*st.sh/100, rest=(bw-pw)/st.pax;
      box(g,bx1-pw,y0,pw,bh,4,K.mix(C.panel,C.accent,0.5),C.accent,1.2);
      for(i=0;i<st.pax;i++){ var x=bx1-pw-rest*(i+1); box(g,x,y0,rest,bh,4,K.mix(C.panel,C.ctrl,0.25+0.08*i),C.ctrl,1); if(rest>40) K.tx(g,SPAX,x+rest/2,y0+bh/2,{c:C.ink,s:M.sm,mw:rest-6}); }
      if(pw>34) K.tx(g,SPIL,bx1-pw/2,y0+bh/2,{c:C.ink,s:M.sm,w:700,mw:pw-6});
      var ex=bx1-bw/n; g.save(); g.setLineDash([3,3]); seg(g,ex,y0-5,ex,y0+bh+5,C.hyd,2); g.restore();
      /* the balance */
      var by=y0+bh+M.sm*2+8, bcy=by+(H-M.pad-by)*0.32, L=Math.min(bw*0.36,140), a=st.tilt+Math.sin(st.ph*2)*0.01, cx=W/2, hy=(H-M.pad-by)*0.34;
      g.save(); g.fillStyle=K.mix(C.panel,C.struct,0.4); g.beginPath(); g.moveTo(cx,bcy); g.lineTo(cx-10,H-M.pad-2); g.lineTo(cx+10,H-M.pad-2); g.closePath(); g.fill(); g.restore();
      var lx=cx+Math.cos(a)*L, ly=bcy+Math.sin(a)*L, rx=cx-Math.cos(a)*L, ry=bcy-Math.sin(a)*L;
      seg(g,rx,ry,lx,ly,K.mix(C.panel,C.ink,0.6),3); dot(g,cx,bcy,4,C.ink);
      function pan(x,y,lab,val,col){ seg(g,x,y,x-14,y+hy*0.6,K.alpha(C.ink,0.4),1); seg(g,x,y,x+14,y+hy*0.6,K.alpha(C.ink,0.4),1);
        box(g,x-26,y+hy*0.6,52,6,3,K.mix(C.panel,col,0.5),col,1.2); K.tx(g,lab,x,y+hy*0.6+M.sm+6,{c:C.ink,s:M.sm,w:600,mw:Math.min(110,L)}); K.tx(g,val,x,y+hy*0.6-M.sm*0.8,{c:col,s:M.sm,w:700,m:true}); }
      pan(lx,ly,SSH,K.nf(st.sh,0)+" %",C.accent); pan(rx,ry,SEQ,K.nf(st.eq,0)+" %",C.hyd);
      if(!M.ph){ var sx=M.pad+8, sy=bcy-6; K.tx(g,SEND,sx,sy,{c:C.ink,s:M.sm,w:600,a:"left",mw:W*0.28}); K.tx(g,TFX,sx,sy+M.sm+6,{c:C.muted,s:M.sm,a:"left",mw:W*0.28}); K.tx(g,TFG,sx,sy+2*(M.sm+6),{c:C.muted,s:M.sm,a:"left",mw:W*0.28}); }
      var fy=top+(M.fs+12)/2; focus(g,st.ok?SOK:st.cp?SNO:SNP,W/2,fy,W,M,C,st.ok?C.hyd:C.power);
    },
    ro:function(st){ return [[SPX,K.nf(st.pax,0)],[SEQ,K.nf(st.eq,0)+" %"],[SSH,K.nf(st.sh,0)+" %"],[SCP,st.cp?S.yes:S.no],[SV,st.ok?SOK:st.cp?SNO:SNP]]; }
  }; };
})();
/* --- arrow: documents aboard and the recurring inspections, checked one by one --- */
var arrowLab=(function(){
  var D=[["A","شهادة الصلاحية","Airworthiness certificate","معروضة للركاب","Displayed for the passengers"],["R","شهادة التسجيل","Registration certificate","سارية","Current"],
    ["R","رخصة اللاسلكي","Radio station licence","للرحلات الدولية","For international flights"],["O","حدود التشغيل","Operating limitations","الدليل واللوحات","Handbook and placards"],
    ["W","الوزن والاتزان","Weight and balance","لهذه الطائرة","For this aircraft"]];
  var I=[["الفحص السنوي","Annual inspection","reg.annual_months"],["فحص 100 ساعة","100-hour inspection","reg.hundred_hour"],["فحص ELT","ELT inspection",""],["الترانسبوندر","Transponder",""],["توجيهات AD","ADs",""]];
  D.forEach(function(a){ TT([[a[1],a[2]],[a[3],a[4]]]); }); I.forEach(function(a){ TT([[a[0],a[1]]]); });
  var FN=[], FX=[], NEED0=["مطلوب","Required"], NN0=["غير مطلوب هنا","Not required here"];
  D.forEach(function(a){ FN.push(JP([a[1],a[2]],NEED0)[0]); FX.push(JP([a[1],a[2]],NN0)[0]); }); I.forEach(function(a){ FN.push(JP([a[0],a[1]],NEED0)[0]); FX.push(JP([a[0],a[1]],NN0)[0]); });
  var TAG=["ANN","100 h","ELT","XPDR","AD"];
  var CAP=T("على متن الطائرة: ARROW والفحوص","Aboard: ARROW and the inspections"), SINT=T("رحلة دولية","International flight"), SHIRE=T("للأجرة أو التدريب بأجر","For hire or paid instruction"),
    SIT=T("البند","Item"), SNX=T("البند التالي","Next item"), SNEED=T("مطلوب","Required"), SNN=T("غير مطلوب هنا","Not required here"), SDUE=T("الموعد","Interval"),
    SOV=T("تجاوز للوصول فقط","Overfly to get there only"), SDOC=T("الوثائق","Documents"), SINS=T("الفحوص","Inspections"), SREC=T("انظر السجلات","See the records");
  var NT=D.length+I.length;
  function need(st,i){ if(i===2) return !!st.intl; if(i===D.length+1) return !!st.hire; return true; }
  function lab(i){ return i<D.length?D[i][1]:I[i-D.length][0]; }
  function val(i){ if(i<D.length) return D[i][3]; var k=I[i-D.length][2], v=k?K.ft(k):null; return v==null?SREC:v; }
  return function(){ return {
    ctl:[{k:"n",ar:SIT,min:0,max:NT-1,step:1,v:0,f:function(v){ return (v+1)+" / "+NT+" · "+lab(v|0); }}], tog:[{k:"intl",ar:SINT,v:false},{k:"hire",ar:SHIRE,v:false}], eq:[],
    act:{ar:SNX,fn:function(st){ st.n=(st.n+1)%NT; }},
    init:function(st){ st.ph=0; st.mx=0; st.my=0; st.mi=-1; }, calc:function(st){ st.n=cl(Math.round(st.n),0,NT-1); },
    step:function(st,dt){ st.ph+=dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), y0=top+M.fs+16, y1=H-M.pad-2, ah=y1-y0, i;
      var r1h=ah*0.56, r2h=ah*0.38, cw=(W-2*M.pad)/5, pos=[];
      for(i=0;i<NT;i++){ var row=i<D.length?0:1, c=row?i-D.length:i, x=W-M.pad-cw*(c+0.5), y=row?y0+r1h+ah*0.06+r2h/2:y0+r1h/2, w=cw*0.9, h=row?r2h:r1h, on=i===st.n, nd=need(st,i), past=i<st.n;
        var col=on?C.accent:nd?(row?C.ctrl:C.struct):K.mix(C.panel,C.ink,0.3);
        box(g,x-w/2,y-h/2,w,h,8,on?K.mix(C.panel,C.accent,0.16):nd?K.surf(C,0.05):K.surf(C,0.02),col,on?2:1);
        if(!row){ K.tx(g,D[i][0],x,M.ph?y:y-h*0.16,{c:nd?(on?C.accent:C.ink):C.muted,s:Math.min(h*0.42,M.fs*2.6),w:700,m:true});
          if(!M.ph) K.tx(g,D[i][1],x,y+h*0.24,{c:nd?C.ink:C.muted,s:M.sm,w:600,mw:w-6}); }
        else if(M.ph) K.tx(g,TAG[c],x,y,{c:nd?(on?C.accent:C.ink):C.muted,s:M.sm,w:700,m:true,mw:w-4});
        else { K.tx(g,I[c][0],x,y-h*0.18,{c:nd?C.ink:C.muted,s:M.sm,w:600,mw:w-6}); var v=val(i); K.tx(g,v,x,y+h*0.2,{c:nd?C.muted:K.alpha(C.muted,0.6),s:Math.max(8.5,M.sm-1),mw:w-6}); }
        if(!nd) seg(g,x-w*0.35,y+h*0.42,x+w*0.35,y-h*0.42,K.alpha(C.muted,0.4),1.2);
        else if(past) K.tick(g,x+w/2-7,y-h/2+7,5,C);
        pos.push([x,y,w,h]); }
      var p=pos[st.n]; if(st.mi<0){ st.mx=p[0]; st.my=p[1]; st.mi=0; }
      st.mx=ez(st.mx,p[0],1/30,5); st.my=ez(st.my,p[1],1/30,5);
      var bob=Math.sin(st.ph*3)*2; ring(g,st.mx,st.my-p[3]/2-6+bob,5,C.accent,2); seg(g,st.mx,st.my-p[3]/2-1+bob,st.mx,st.my-p[3]/2+4+bob,C.accent,2);
      K.ping(g,p[0]+p[2]/2-6,p[1]-p[3]/2+6,5,st.ph,C.accent);
      var sxb=p[0]-p[2]/2+5+(p[2]-10)*(0.5+0.5*Math.sin(st.ph*2.4)); seg(g,sxb,p[1]-p[3]/2+5,sxb,p[1]+p[3]/2-5,K.alpha(C.accent,0.5),2);
      var fy=top+(M.fs+12)/2, nd2=need(st,st.n); focus(g,nd2?FN[st.n]:FX[st.n],W/2,fy,W,M,C,nd2?C.accent:C.struct);
    },
    ro:function(st){ var r=[[SIT,lab(st.n)],[SNEED,need(st,st.n)?S.yes:S.no]]; var v=val(st.n); r.push([st.n<D.length?S.mean:SDUE,v]);
      if(st.n===D.length+1){ var ov=K.ft("reg.hundred_hour_overfly"); if(ov) r.push([SOV,ov]); } return r; }
  }; };
})();
/* --- poh: the nine handbook sections, a book that opens at the chosen one --- */
function pohIcon(g,k,x,y,s,C,t){ var i, u=s/2;
  if(k===0){ ring(g,x,y,u*0.8,C.ctrl,2); K.tx(g,"i",x,y+1,{c:C.ctrl,s:Math.max(9,u),w:700,m:true}); ring(g,x,y,u*(0.85+0.15*((t*0.8)%1)),K.alpha(C.ctrl,1-((t*0.8)%1)),1.2); }
  else if(k===1){ K.dial(g,x,y+u*0.2,u*0.85,C,{min:0,max:10,v:5+4.5*Math.sin(t*1.3),a0:180,a1:360,arcs:[[2,6.5,C.hyd],[6.5,8.5,C.fuel]],red:9}); }
  else if(k===2){ var bl=(t%1.2)<0.7; g.beginPath(); g.moveTo(x,y-u*0.8); g.lineTo(x+u*0.9,y+u*0.7); g.lineTo(x-u*0.9,y+u*0.7); g.closePath(); g.fillStyle=K.alpha(C.power,bl?0.35:0.15); g.fill(); g.lineWidth=2; g.strokeStyle=C.power; g.stroke();
    K.tx(g,"!",x,y+u*0.15,{c:C.power,s:Math.max(9,u*0.9),w:700,m:true}); }
  else if(k===3){ var nT=Math.floor((t*1.2)%5); for(i=0;i<4;i++){ var yy=y-u*0.6+i*u*0.4; box(g,x-u*0.8,yy-u*0.12,u*0.24,u*0.24,2,null,C.muted,1); seg(g,x-u*0.4,yy,x+u*0.8,yy,K.alpha(C.ink,0.35),1.5); if(i<nT) K.tick(g,x-u*0.68,yy,u*0.12+1,C); } }
  else if(k===4){ seg(g,x-u*0.8,y+u*0.7,x+u*0.8,y+u*0.7,C.muted,1.2); seg(g,x-u*0.8,y+u*0.7,x-u*0.8,y-u*0.8,C.muted,1.2); var f=(t*0.5)%1, pts=[];
    for(i=0;i<=20*f;i++){ var q=i/20; pts.push([x-u*0.8+q*u*1.6,y+u*0.7-u*1.4*q*q]); } line(g,pts,C.accent,2); }
  else if(k===5){ var a=Math.sin(t*1.6)*0.18; seg(g,x-Math.cos(a)*u*0.85,y-Math.sin(a)*u*0.85,x+Math.cos(a)*u*0.85,y+Math.sin(a)*u*0.85,C.ink,2);
    g.beginPath(); g.moveTo(x,y); g.lineTo(x-u*0.2,y+u*0.7); g.lineTo(x+u*0.2,y+u*0.7); g.closePath(); g.fillStyle=C.struct; g.fill(); dot(g,x-Math.cos(a)*u*0.85,y-Math.sin(a)*u*0.85+4,4,C.accent); dot(g,x+Math.cos(a)*u*0.85,y+Math.sin(a)*u*0.85+4,4,C.hyd); }
  else if(k===6){ box(g,x-u*0.9,y-u*0.35,u*0.6,u*0.7,4,K.mix(C.panel,C.sys,0.2),C.sys,1.2); box(g,x+u*0.3,y-u*0.35,u*0.6,u*0.7,4,K.mix(C.panel,C.fuel,0.2),C.fuel,1.2); K.pipe(g,[[x-u*0.3,y],[x+u*0.3,y]],C,C.fuel,4,t); }
  else if(k===7){ var fd=(t*0.9)%1; g.beginPath(); g.moveTo(x,y-u*0.7+fd*u*0.6); g.quadraticCurveTo(x+u*0.35,y-u*0.1+fd*u*0.6,x,y+fd*u*0.6); g.quadraticCurveTo(x-u*0.35,y-u*0.1+fd*u*0.6,x,y-u*0.7+fd*u*0.6); g.fillStyle=K.alpha(C.fuel,1-fd*0.7); g.fill();
    seg(g,x-u*0.6,y+u*0.75,x+u*0.6,y+u*0.75,C.muted,1.4); }
  else { box(g,x-u*0.6,y-u*0.8,u*1.2,u*1.6,4,K.surf(C,0.06),C.ctrl,1.3); var pz=1+0.12*Math.sin(t*3); seg(g,x-u*0.35*pz,y,x+u*0.35*pz,y,C.ctrl,2.5); seg(g,x,y-u*0.35*pz,x,y+u*0.35*pz,C.ctrl,2.5); } }
var pohLab=(function(){
  var SEC=[["عام","General","المصطلحات والرموز","Terms and symbols"],["الحدود","Limitations","قبل كل رحلة","Before every flight"],["إجراءات الطوارئ","Emergency procedures","عند الطوارئ","In an emergency"],
    ["الإجراءات العادية","Normal procedures","قوائم الفحص","The checklists"],["الأداء","Performance","المسافات والوقود","Distances and fuel"],["الوزن والاتزان","Weight and balance","التحميل قبل الإقلاع","Loading before takeoff"],
    ["الطائرة وأنظمتها","Airplane and systems","فهم الأنظمة على الأرض","Learn the systems on the ground"],["المناولة والخدمة","Handling and servicing","الخدمة والعناية","Service and care"],
    ["الملاحق","Supplements","جهاز إضافي مركّب","Optional equipment installed"]];
  SEC.forEach(function(a,i){ TT([[a[0],a[1]],[a[2],a[3]]]); var t=JP([String(i+1),String(i+1)],[a[0],a[1]]); a.push(t[0],JP(t,[a[2],a[3]]," — ")[0]); });
  var CAP=T("دليل تشغيل الطيار: تسعة أقسام","The pilot's operating handbook: nine sections"), SS=T("القسم","Section"), SW=T("متى تفتحه","When you open it"), SSUP=T("ملحق مركّب","Supplement installed"),
    SNX=T("القسم التالي","Next section"), SMOD=T("الملحق يعدّل الأقسام 2 و3 و4","The supplement amends sections 2, 3 and 4"), SAFF=T("يتأثر بالملحق","Affected by the supplement");
  return function(){ return {
    ctl:[{k:"n",ar:SS,min:0,max:8,step:1,v:1,f:function(v){ return (v+1)+" / 9 · "+SEC[v|0][0]; }}], tog:[{k:"sup",ar:SSUP,v:false}], eq:[],
    act:{ar:SNX,fn:function(st){ st.n=(st.n+1)%9; }},
    init:function(st){ st.ph=0; st.fl=1; st.ln=st.n; }, calc:function(st){ st.n=cl(Math.round(st.n),0,8); },
    step:function(st,dt){ st.ph+=dt; if(st.ln!==st.n){ st.ln=st.n; st.fl=0; } st.fl=Math.min(1,st.fl+dt*1.8); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), y0=top+M.fs+16, y1=H-M.pad-2, ah=y1-y0, tabW=Math.min(W*0.34,170), bx0=M.pad, bx1=W-M.pad-tabW-6, bw=bx1-bx0, i;
      var th=ah/9, sel=st.n, aff=st.sup&&(sel===1||sel===2||sel===3);
      /* tabs (right) */
      for(i=0;i<9;i++){ var y=y0+th*i, on=i===sel, a2=st.sup&&(i===1||i===2||i===3||i===8), off=on?6:0;
        box(g,W-M.pad-tabW-off,y+1,tabW+off,th-2,5,on?K.mix(C.panel,C.accent,0.25):a2?K.mix(C.panel,C.ctrl,0.14):K.surf(C,0.05),on?C.accent:a2?C.ctrl:C.line,on?1.6:1);
        K.tx(g,SEC[i][4],W-M.pad-8,y+th/2,{c:on?C.ink:C.muted,s:Math.min(M.fs,th*0.55),w:on?700:400,a:"right",mw:tabW-12}); }
      /* the open book */
      var cx=bx0+bw/2, bt=y0+4, bh=ah-8, f=st.fl, fe=f*f*(3-2*f);
      box(g,bx0,bt,bw,bh,6,K.mix(C.panel,C.fuel,0.05),C.line,1); seg(g,cx,bt+4,cx,bt+bh-4,K.alpha(C.ink,0.25),1.2);
      for(i=0;i<5;i++){ var ly=bt+bh*0.5+i*bh*0.09; seg(g,cx+bw*0.06,ly,bx1-bw*0.08,ly,K.alpha(C.ink,0.12),1); }
      K.tx(g,String(sel+1),cx+bw*0.25,bt+bh*0.24,{c:C.accent,s:Math.min(bh*0.26,40),w:700,m:true});
      K.tx(g,SEC[sel][0],cx-bw*0.25,bt+bh*0.16,{c:C.ink,s:M.fs,w:700,mw:bw*0.44}); K.tx(g,SEC[sel][2],cx-bw*0.25,bt+bh*0.29,{c:C.muted,s:M.sm,mw:bw*0.44});
      if(f>=1) pohIcon(g,sel,cx-bw*0.25,bt+bh*0.64,Math.min(bw*0.3,bh*0.42),C,st.ph);
      var rl=Math.floor(st.ph*0.9)%5, ry=bt+bh*0.5+rl*bh*0.09; seg(g,cx+bw*0.06,ry,cx+bw*0.06+(bx1-bw*0.08-cx-bw*0.06)*((st.ph*0.9)%1),ry,K.alpha(C.accent,0.6),2);
      if(f<1){ var px=lerp(bx1,bx0+2,fe), pw2=Math.abs(px-cx); g.save(); g.fillStyle=K.mix(C.panel,C.fuel,0.12); g.strokeStyle=C.line; g.lineWidth=1;
        g.beginPath(); g.moveTo(cx,bt+2); g.quadraticCurveTo(lerp(cx,px,0.6),bt-6*Math.sin(fe*Math.PI),px,bt+4); g.lineTo(px,bt+bh-4); g.quadraticCurveTo(lerp(cx,px,0.6),bt+bh+4*Math.sin(fe*Math.PI),cx,bt+bh-2); g.closePath(); g.fill(); g.stroke(); g.restore(); }
      if(st.sup){ var sy9=y0+th*8.5; [1,2,3].forEach(function(k){ var yk=y0+th*(k+0.5); line(g,[[W-M.pad-tabW-4,sy9],[W-M.pad-tabW-14,(sy9+yk)/2],[W-M.pad-tabW-4,yk]],K.alpha(C.ctrl,0.7),1.2,[3,3]); });
        K.ping(g,W-M.pad-tabW+6,sy9,6,st.ph,C.ctrl); }
      K.ping(g,W-M.pad-tabW-6,y0+th*(sel+0.5),5,st.ph,C.accent);
      var fy=top+(M.fs+12)/2; focus(g,SEC[sel][5],W/2,fy,W,M,C,aff?C.ctrl:C.accent);
    },
    ro:function(st){ var s=SEC[st.n], r=[[SS,s[4]],[SW,s[2]]]; if(st.sup) r.push([SSUP,SMOD]); if(st.sup&&st.n>=1&&st.n<=3) r.push([SAFF,S.yes]); return r; }
  }; };
})();
(function(){ for(var c in DOCF){ var D=DOCF[c]; if(D.cap) TT([D.cap]); D.nodes.forEach(function(n){ TT([n.l]); if(n.s) TT([n.s]); }); } })();
LAB.doc_flow=function(P){ P=P||{}; var c=P.chart||"tcds";
  if(c==="pubs") return pubsLab(); if(c==="rts") return rtsLab(); if(c==="records") return recLab(); if(c==="mech") return mechLab(); if(c==="ipc") return ipcLab();
  if(c==="privileges") return privLab(); if(c==="arrow") return arrowLab(); if(c==="poh") return pohLab();
  return flowLab(DOCF[c]||DOCF.tcds); };
/*@@c01@@*/
/* =====================================================================================================================
   inspect_clock — when inspections fall due. P = {mode: annual100|progressive|life}
   ===================================================================================================================== */
TT([["ساعة الفحوص","Inspection clock"]]);
var ICK_ACT=T("شهر واحد","One month"), ICK_MO=T("الشهر","Month");
/* a 12-month calendar ring: hand at month mh (eased), filled arc, optional due mark at month 12 */
function monthRing(g,cx,cy,R,mh,C,M,o){ o=o||{}; var i, a0=-Math.PI/2;
  dot(g,cx,cy,R,K.mix(C.panel,C.bg,0.55)); ring(g,cx,cy,R,K.mix(C.panel,C.ink,0.3),1.4);
  if(o.arcs) o.arcs.forEach(function(q){ g.beginPath(); g.arc(cx,cy,R*0.82,a0+q[0]/12*PI2+0.03,a0+q[1]/12*PI2-0.03); g.strokeStyle=q[2]; g.lineWidth=Math.max(5,R*0.16); g.stroke(); });
  else { g.beginPath(); g.arc(cx,cy,R*0.82,a0,a0+cl(mh,0,12)/12*PI2); g.strokeStyle=K.alpha(C.accent,0.55); g.lineWidth=Math.max(5,R*0.14); g.stroke(); }
  for(i=0;i<12;i++){ var a=a0+i/12*PI2, big=i%3===0; seg(g,cx+Math.cos(a)*R*(big?0.66:0.71),cy+Math.sin(a)*R*(big?0.66:0.71),cx+Math.cos(a)*R*0.62,cy+Math.sin(a)*R*0.62,K.alpha(C.ink,big?0.7:0.35),big?1.6:1);
    if(big&&R>44) K.tx(g,K.nf(i===0?12:i,0),cx+Math.cos(a)*R*0.5,cy+Math.sin(a)*R*0.5,{c:C.muted,s:M.sm,m:true}); }
  var ah=a0+cl(mh,0,12)/12*PI2; seg(g,cx,cy,cx+Math.cos(ah)*R*0.9,cy+Math.sin(ah)*R*0.9,C.accent,2.4); dot(g,cx,cy,3.5,C.ink);
  if(o.due) K.ping(g,cx,cy-R*0.82,Math.max(6,R*0.12),o.t,o.dueCol||C.ctrl); }

var ickA=(function(){
  var CAP=T("السنوي وفحص 100 ساعة: أيهما أولاً؟","Annual or 100-hour: which comes first?"),
    SHPM=T("ساعات الطيران شهرياً","Flight hours per month"), UHPM=T("ساعة شهرياً","hr per month"), SOVF=T("تجاوز موعد 100 ساعة","Hours flown past the 100-hour"),
    SHIRE=T("للأجرة أو التدريب بأجر","For hire or paid instruction"), SHRS=T("ساعات الطيران","Hours flown"), SAN=T("السنوي يستحق كل","Annual due every"),
    SNX=T("فحص 100 ساعة التالي","Next 100-hour due"), SDED=T("التجاوز المخصوم","Overfly deducted"), SFIRST=T("الأسبق","Comes first"),
    SAF=T("السنوي أولاً","The annual first"), SHF=T("100 ساعة أولاً","The 100-hour first"), SNR=T("لا يلزم: ليست للأجرة","Not required: not for hire"),
    SFERRY=T("في المهلة: للوصول إلى الورشة فقط","In the margin: only to reach the shop"), SDONE=T("أُنجز الفحص","Inspection done"), SANN=T("السنوي","Annual"),
    SANNOW=T("السنوي مستحق الآن","Annual due now"), SNXI=T("الفترة التالية","Next interval"), SWRONG=T("حساب خطأ","Wrong count"), SHRAX=T("الساعات","Hours"), SMOAX=T("الأشهر","Months"),
    PT=T("طائرة تدريب","Training aircraft"), PP=T("طائرة خاصة","Private aircraft");
  return function(){
    var hh=K.num("reg.hundred_hour"), ov=K.num("reg.hundred_hour_overfly"), am=K.num("reg.annual_months"), U=K.unit("reg.hundred_hour")||"", UO=K.unit("reg.hundred_hour_overfly")||"";
    var ctl=[{k:"hpm",ar:SHPM,min:5,max:40,step:5,v:15,f:function(v){ return K.nf(v,0)+" "+UHPM; }}];
    if(hh!=null&&ov!=null) ctl.push({k:"ovf",ar:SOVF,min:0,max:ov,step:1,v:Math.round(ov/2),f:function(v){ return K.nf(v,0)+" "+UO; }});
    var eq=hh!=null?[T("الأشهر حتى الفحص التالي = "+K.nf(hh,0)+" ÷ ساعات الطيران في الشهر","Months to the next inspection = "+K.nf(hh,0)+" ÷ flight hours per month"),T("الموعد التالي = الموعد السابق + "+K.nf(hh,0)+" (ساعات التأخير تُحسب من الفترة التالية)","Next due = previous due + "+K.nf(hh,0)+" (late hours count inside the next interval)")]:[];
    function nextDue(st){ var h=st.h, o=st.ovf||0; if(h<hh) return [hh,0]; if(h<hh+o) return [hh,1]; return [(Math.floor(h/hh)+1)*hh,2]; }
    return {
      ctl:ctl, tog:[{k:"hire",ar:SHIRE,v:true}], eq:eq,
      pre:[{ar:PT,set:{hpm:40,hire:true}},{ar:PP,set:{hpm:5,hire:false}}],
      act:{ar:ICK_ACT,fn:function(st){ st.mo=st.mo>=12?0:st.mo+1; }},
      init:function(st){ st.mo=4; st.mh=4; st.ph=0; st.ym=0; if(st.ovf==null) st.ovf=0; },
      calc:function(st){ st.h=st.hpm*st.mo; var d=hh!=null&&st.hire?nextDue(st):null; st.nx=d?d[0]:null; st.phase=d?d[1]:-1;
        st.first=(!st.hire||hh==null)?0:(am!=null&&hh/st.hpm>=am)?0:1; },
      step:function(st,dt){ st.ph+=dt; st.mh=ez(st.mh,st.mo,dt,4); var tg=Math.max(st.hpm*12*1.06,hh!=null?hh*1.35:52); st.ym=st.ym?ez(st.ym,tg,dt,4):tg; },
      draw:function(g,W,H,st,C){
        var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+20, bh=H-M.pad-by, i, o=st.ovf||0;
        var R=Math.max(26,Math.min(bh/2-4,W*0.16)), rcx=W-M.pad-R-2, rcy=by+bh/2;
        monthRing(g,rcx,rcy,R,st.mh,C,M,{due:am!=null&&st.mo>=12,t:st.ph});
        K.tx(g,ICK_MO,rcx,rcy-R*0.24,{c:C.muted,s:M.sm}); K.tx(g,K.nf(st.mo,0),rcx,rcy+R*0.16,{c:C.ink,s:Math.min(22,R*0.36),w:700,m:true});
        /* hours chart (time runs left to right like any graph) */
        var x0=M.pad+(M.ph?24:34), x1=rcx-R-(M.ph?12:22), y0=by+M.sm+4, y1=H-M.pad-M.sm-8, ym=st.ym||1;
        function X(m){ return x0+(x1-x0)*m/12; } function Y(h){ return y1-(y1-y0)*cl(h/ym,0,1.05); }
        box(g,x0,y0,x1-x0,y1-y0,4,K.surf(C,0.03),null);
        seg(g,x0,y1,x1,y1,K.alpha(C.ink,0.45),1.2); seg(g,x0,y0,x0,y1,K.alpha(C.ink,0.45),1.2);
        for(i=0;i<=12;i+=3){ seg(g,X(i),y1,X(i),y1+4,K.alpha(C.ink,0.5),1); K.tx(g,K.nf(i,0),X(i),y1+M.sm*0.5+6,{c:C.muted,s:M.sm,m:true}); }
        if(!M.ph){ K.tx(g,SMOAX,X(4.5),y1+M.sm*0.5+6,{c:C.muted,s:M.sm}); K.tx(g,SHRAX,x0,y0-M.sm*0.6-2,{c:C.muted,s:M.sm,a:"left"}); }
        if(hh!=null){ for(var k=1;k*hh<=ym;k++){ var yy=Y(k*hh), on=st.hire; seg(g,x0,yy,x1,yy,on?K.alpha(C.power,0.55):K.alpha(C.ink,0.14),on?1.4:1,on?null:[3,4]);
            K.tx(g,K.nf(k*hh,0),x0-4,yy,{c:on?C.power:C.muted,s:M.sm,m:true,a:"right"}); } }
        if(am!=null){ seg(g,X(12),y0,X(12),y1,K.alpha(C.ctrl,0.8),2,[5,4]); K.plate(g,SANN,X(12),y0+M.sm,C,{s:M.sm,line:C.ctrl,c:C.ctrl,box:[x0,x1+12]}); }
        /* overfly: the band, the inspection done late, the next due unchanged */
        if(hh!=null&&st.hire&&o>0){ var m1=hh/st.hpm, md=(hh+o)/st.hpm;
          if(m1<12){ g.save(); g.fillStyle=K.alpha(C.power,0.16); g.fillRect(x0,Y(hh+o),x1-x0,Y(hh)-Y(hh+o)); g.restore(); }
          if(md<=12){ var dx=X(md), dyy=Y(hh+o); g.save(); g.translate(dx,dyy); g.rotate(Math.PI/4); g.fillStyle=C.hyd; g.fillRect(-4,-4,8,8); g.restore();
            if(2*hh<=ym){ var y2=Y(2*hh), bxk=Math.min(x1-8,dx+10); seg(g,bxk,dyy,bxk,y2,C.hyd,1.6); seg(g,bxk-4,dyy,bxk+4,dyy,C.hyd,1.6); seg(g,bxk-4,y2,bxk+4,y2,C.hyd,1.6);
              if(!M.ph&&2*hh+o<=ym){ var yw=Y(2*hh+o); seg(g,x0,yw,x1,yw,K.alpha(C.ink,0.22),1,[2,4]); cross(g,x1-10,yw,3.5,K.alpha(C.power,0.8)); K.tx(g,SWRONG,x1-18,yw,{c:C.muted,s:M.sm,a:"right"}); } } } }
        /* the hours line: flown (solid) and ahead (dashed), the current point, a preview dot */
        var mEnd=12, hE=st.hpm*mEnd, mh=cl(st.mh,0,12);
        seg(g,X(mh),Y(st.hpm*mh),X(mEnd),Y(hE),K.alpha(C.ink,0.35),1.4,[4,4]);
        seg(g,X(0),Y(0),X(mh),Y(st.hpm*mh),C.accent,2.6);
        var pf=(st.ph*0.35)%1; dot(g,X(pf*12),Y(st.hpm*pf*12),2.6,K.alpha(C.accent,0.6));
        if(hh!=null&&st.hire) for(k=1;k*hh<=st.hpm*mh&&k<9;k++){ var mk=k*hh/st.hpm; ring(g,X(mk),Y(k*hh),4.5,C.power,1.6); }
        K.ping(g,X(mh),Y(st.hpm*mh),6,st.ph,C.accent);
        /* focus */
        var ft=am!=null&&st.mo>=12?SANNOW:!st.hire||hh==null?SNR:st.phase===1?SFERRY:st.first?SHF:SAF;
        focus(g,ft,W/2,fy,W,M,C,st.phase===1?C.power:st.mo>=12?C.ctrl:C.accent);
        if(hh!=null&&st.hire&&o>0&&!M.ph) K.plate(g,SNXI+" · "+K.nf(hh-o,0)+" "+U,(x0+x1)/2,y0+M.sm+2,C,{s:M.sm,line:C.hyd,c:C.hyd,box:[x0,x1]});
      },
      ro:function(st){ var r=[[ICK_MO,K.nf(st.mo,0)],[SHRS,K.nf(st.h,0)+" "+U],[SAN,ftOr("reg.annual_months","—")],
          [SNX,hh!=null&&st.hire?K.nf(st.nx,0)+" "+U:SNR]];
        if(hh!=null&&ov!=null) r.push([SDED,K.nf(st.ovf||0,0)+" "+UO]); r.push([SFIRST,st.first?SHF:SAF]); return r; }
    }; }; })();

var ickP=(function(){
  var CAP=T("الفحص التدريجي: مراحل ضمن دورة","Progressive inspection: phases within a cycle"), SNP=T("عدد المراحل","Number of phases"), UNP=T("مراحل","phases"),
    SCMP=T("قارن بالفحص دفعة واحدة","Compare with one full inspection"), SPH=T("المرحلة الحالية","Current phase"), SEV=T("كل مرحلة","Each phase"),
    SCYC=T("دورة كاملة","Full cycle"), SCOV=T("تغطي","Covers"), SBLK=T("دفعة واحدة: توقف طويل","All at once: one long stop"), SPRG=T("تدريجي: زيارات قصيرة","Progressive: short visits"),
    SST=T("يبدأ البرنامج بفحص كامل","The programme starts with a full inspection"), SDN=T("أُنجزت","Done");
  var GR=[[["المحرك والمروحة","Engine and propeller"],["cowling_baffling","propeller","spinner"]],[["المقصورة","Cabin"],["cabin_door","windshield"]],
    [["الأجنحة","Wings"],["wing","wing_strut","aileron","wing_flaps"]],[["الذيل","Tail"],["vertical_stabilizer","rudder","horizontal_stabilizer","elevator"]],
    [["العجلات","Landing gear"],["main_gear_strut","main_wheel_tire","nose_gear_strut","nose_wheel_tire","wheel_fairing"]],[[K.pn("fuselage"),K.pe("fuselage")],["fuselage"]]];
  GR.forEach(function(q){ TT([q[0]]); });
  var PHN=[]; for(var i=1;i<=6;i++) PHN.push(T("المرحلة "+i,"Phase "+i));
  return function(){
    var cy=K.num("reg.progressive_cycle_months"), UC=K.unit("reg.progressive_cycle_months")||"";
    function grp(st,p){ var r=[]; for(var j=0;j<GR.length;j++) if(j%st.np===p) r.push(j); return r; }
    return {
      ctl:[{k:"np",ar:SNP,min:2,max:6,step:1,v:4,f:function(v){ return K.nf(v,0)+" "+UNP; }}], tog:[{k:"cmp",ar:SCMP,v:true}],
      eq:[T("فترة المرحلة = طول الدورة ÷ عدد المراحل (مراحل متساوية للتوضيح)","Phase interval = cycle / number of phases (equal phases, for illustration)")],
      act:{ar:ICK_ACT,fn:function(st){ st.mo=(st.mo+1)%12; }},
      init:function(st){ st.mo=1; st.mh=1; st.ph=0; },
      calc:function(st){ st.cur=Math.min(st.np-1,Math.floor(st.mo/(12/st.np))); },
      step:function(st,dt){ st.ph+=dt; var tg=st.mo; if(st.mh>tg+6) st.mh-=12; st.mh=ez(st.mh,tg,dt,4); },
      draw:function(g,W,H,st,C){
        var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+20, cmpH=st.cmp?(M.sm+12)*2+6:0, bh=H-M.pad-by-cmpH, i;
        var R=Math.max(26,Math.min(bh/2-4,W*0.16)), rcx=W-M.pad-R-2, rcy=by+bh/2, arcs=[];
        for(i=0;i<st.np;i++){ var s0=i*12/st.np, s1=(i+1)*12/st.np; arcs.push([s0,s1,i===st.cur?C.accent:i<st.cur?K.mix(C.panel,C.hyd,0.7):K.mix(C.panel,C.ink,0.2)]); }
        monthRing(g,rcx,rcy,R,((st.mh%12)+12)%12,C,M,{arcs:arcs});
        for(i=0;i<st.np;i++){ var am=-Math.PI/2+(i+0.5)/st.np*PI2; K.tx(g,K.nf(i+1,0),rcx+Math.cos(am)*R*1.08,rcy+Math.sin(am)*R*1.08,{c:i===st.cur?C.accent:C.muted,s:M.sm,w:700,m:true}); }
        /* the aircraft: this phase's zones lit, earlier phases done */
        var ax0=M.pad, ax1=rcx-R-(M.ph?14:24), hi={}, cur=grp(st,st.cur), p, j;
        for(p=0;p<st.cur;p++) grp(st,p).forEach(function(q){ GR[q][1].forEach(function(id){ hi[id]=C.hyd; }); });
        var pul=0.4+0.25*Math.sin(st.ph*3);
        cur.forEach(function(q){ GR[q][1].forEach(function(id){ hi[id]=C.accent; }); });
        var chipH=M.sm+10, T0=K.acFit("side",{x:ax0,y:by,w:ax1-ax0,h:bh-chipH-4});
        K.ac(g,T0,C,{hi:hi,ha:pul});
        var names=cur.map(function(q){ return GR[q][0][0]; }), cw=(ax1-ax0)/Math.max(1,names.length);
        for(j=0;j<names.length;j++) K.plate(g,names[j],ax1-cw*(j+0.5),by+bh-chipH/2,C,{s:M.sm,line:C.accent,c:C.ink,mw:cw-4});
        /* compare: one long stop vs short visits; a month cursor runs over both */
        if(st.cmp){ var cx0=M.pad, cx1=W-M.pad, rh=M.sm+4, ry1=H-M.pad-rh/2-2, ry0=ry1-rh-8, lw2=(cx1-cx0)*0.42, zx1=cx1-lw2-8, zx0=cx0, zw=zx1-zx0;
          function ZX(m){ return zx1-zw*m/12; }
          K.tx(g,SBLK,cx1,ry0,{c:C.muted,s:M.sm,a:"right",mw:lw2}); K.tx(g,SPRG,cx1,ry1,{c:C.muted,s:M.sm,a:"right",mw:lw2});
          box(g,zx0,ry0-rh/2-3,zw,rh*2+14,4,K.surf(C,0.03),C.line,1);
          box(g,ZX(1.2),ry0-rh/2,ZX(0)-ZX(1.2),rh,3,K.mix(C.panel,C.power,0.45),C.power,1);
          for(i=0;i<st.np;i++){ var m0=i*12/st.np; box(g,ZX(m0+0.35),ry1-rh/2,ZX(m0)-ZX(m0+0.35),rh,2,i===st.cur?C.accent:i<st.cur?K.mix(C.panel,C.hyd,0.6):K.mix(C.panel,C.ink,0.25),null); }
          var mxc=ZX(((st.mh%12)+12)%12); seg(g,mxc,ry0-rh/2-2,mxc,ry1+rh/2+2,C.accent,1.6); }
        var pl=focus(g,PHN[st.cur],W/2,fy,W,M,C,C.accent);
        if(cy!=null&&!M.ph) sub(g,SCYC+" · "+K.ft("reg.progressive_cycle_months"),W/2,fy+(M.fs+12)/2+(M.sm+10)/2,W,M,C,null);
      },
      ro:function(st){ var r=[[SPH,PHN[st.cur]],[SNP,K.nf(st.np,0)]];
        if(cy!=null){ r.push([SEV,K.nf(cy/st.np,1)+" "+UC]); r.push([SCYC,K.ft("reg.progressive_cycle_months")]); }
        r.push([SCOV,grp(st,st.cur).map(function(q){ return GR[q][0][0]; }).join(" · ")]); return r; }
    }; }; })();

var ickL=(function(){
  var CAP=T("العمر: توصية أم إلزام؟","Life: recommended or mandatory?"), SENG=T("المحرك: الساعات منذ العَمرة","Engine: hours since overhaul"), SCAL=T("المحرك: الحد بالسنوات","Engine: calendar limit"),
    SFIL=T("مرشح هواء السحب","Induction air filter"), SBIND=T("تفرضه وثيقة ملزمة","Imposed by a binding document"), SBAD=T("المؤشرات تسوء","Indicators getting worse"),
    SREC=T("توصية","Recommended"), SMAN=T("إلزامي","Mandatory"), SNOT=T("لا يتجاوز","Not beyond"), SFIRST=T("يبلغه أولاً","Reached first"),
    SHRS=T("الساعات","Hours"), SYRS=T("السنوات","Years"), SST=T("الحالة","Status"), SKIND=T("قوة الحد","Kind of limit"), SOK=T("ضمن المدة","Within the interval"), SNEAR=T("قريب من المدة","Near the interval"),
    SOVR=T("بعد المدة: قرار بدليل","Past it: decide on evidence"), SSTOP=T("بعد المدة: العَمرة واجبة","Past it: overhaul required"), SEARLY=T("المؤشرات تسبق المدة","Indicators ahead of the interval"),
    SREPL=T("استبدل المرشح","Replace the filter"), SCOND=T("حسب الحالة","On condition"), SOIL=T("استهلاك الزيت","Oil consumption"), SCMP=T("الانضغاط","Compression"),
    SUSED=T("المستهلك","Used"), SNOH=T("بلا ساعات: النسبة فقط","No hours shown: share only");
  return function(){
    var FI=K.num("filter.induction_max"), UF=K.unit("filter.induction_max")||"";
    var ctl=[{k:"eng",ar:SENG,min:0,max:130,step:5,v:70,f:function(v){ return K.nf(v,0)+" %"; }},{k:"cal",ar:SCAL,min:0,max:130,step:5,v:40,f:function(v){ return K.nf(v,0)+" %"; }}];
    if(FI!=null) ctl.push({k:"fil",ar:SFIL,min:0,max:Math.round(FI*1.2),step:Math.max(1,Math.round(FI/20)),v:Math.round(FI*0.6),f:function(v){ return K.nf(v,0)+" "+UF; }});
    return {
      ctl:ctl, tog:[{k:"bind",ar:SBIND,v:false},{k:"bad",ar:SBAD,v:false}], eq:[T("النسبة المستهلكة = الوقت منذ العَمرة ÷ الفترة الموصى بها","Share used = time since overhaul / recommended interval"),T("المحرك: الساعات أو السنوات، أيهما يأتي أولاً","Engine: hours or years, whichever comes first")],
      init:function(st){ st.ph=0; st.ue=0; st.uc=0; st.uf=0; st.nd=0; if(st.fil==null) st.fil=0; },
      calc:function(st){ st.used=Math.max(st.eng,st.cal); st.byY=st.cal>st.eng;
        st.sx=st.used>=100?(st.bind?SSTOP:SOVR):st.bad?SEARLY:st.used>=85?SNEAR:SOK; st.frep=FI!=null&&st.fil>=FI; },
      step:function(st,dt){ st.ph+=dt; st.ue=ez(st.ue,st.eng,dt,5); st.uc=ez(st.uc,st.cal,dt,5); st.uf=ez(st.uf,FI?st.fil/FI*100:0,dt,5); st.nd=ez(st.nd,st.used,dt,3); },
      draw:function(g,W,H,st,C){
        var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+20, bh=H-M.pad-by, i;
        var dR=Math.max(24,Math.min(bh*0.3,W*0.11)), dcx=M.pad+dR+2, dcy=by+dR+4;
        /* the dial: share of the interval used (no hours) */
        K.dial(g,dcx,dcy,dR,C,{min:0,max:130,v:st.nd+Math.sin(st.ph*7)*0.4,a0:150,a1:390,arcs:[[0,85,K.mix(C.panel,C.hyd,0.8)],[85,100,C.fuel],[100,130,C.power]],red:st.bind?100:null,major:dR>34?50:0,lab:function(v){ return K.nf(v,0); }});
        K.tx(g,K.nf(st.used,0)+" %",dcx,dcy+dR*0.55,{c:C.ink,s:M.fs,w:700,m:true});
        /* trend card under the dial */
        var ty0=dcy+dR+10, ty1=H-M.pad, tw=dR*2.2, tx0=dcx-tw/2;
        if(ty1-ty0>30){ box(g,tx0,ty0,tw,ty1-ty0,5,K.surf(C,0.04),C.line,1);
          var n=24, sp=(st.ph*0.25)%1, ptsO=[], ptsC=[], lb=M.sm+6, gy0=ty0+lb, gy1=ty1-lb, hh2=gy1-gy0;
          for(i=0;i<=n;i++){ var q=i/n, xx=tx0+6+q*(tw-12), rise=st.bad?q*q:0.05*Math.sin(q*9);
            ptsO.push([xx,gy1-hh2*(0.15+0.6*rise)-Math.sin(q*13+3)*1.2]); ptsC.push([xx,gy1-hh2*(0.85-0.45*(st.bad?q*q:0))+Math.sin(q*11)*1.2]); }
          line(g,ptsO,C.fuel,1.6); line(g,ptsC,C.ctrl,1.6); var cp=pat(ptsO,sp*plen(ptsO)); dot(g,cp[0],cp[1],2.5,C.fuel); var cq=pat(ptsC,sp*plen(ptsC)); dot(g,cq[0],cq[1],2.5,C.ctrl);
          K.tx(g,SCMP,tx0+tw/2,ty0+lb/2+1,{c:C.ctrl,s:M.sm,mw:tw-8}); K.tx(g,SOIL,tx0+tw/2,ty1-lb/2,{c:C.fuel,s:M.sm,mw:tw-8}); }
        /* three life bars, filling from the right (reading direction) */
        var lx0=dcx+tw/2+(M.ph?10:20), lx1=W-M.pad, rows=FI!=null?3:2, rh=Math.min(bh/rows,64), y=by+(bh-rh*rows)/2;
        function lifeBar(yc,lab,frac,kind,col,mark){ var bw=lx1-lx0, bh2=Math.max(10,rh*0.24), yb=yc+rh*0.08, full=bw/1.3;
          K.tx(g,lab,lx1,yc-rh*0.22,{c:C.ink,s:M.fs,w:600,a:"right",mw:bw*0.62});
          box(g,lx0,yb,bw,bh2,bh2/2,K.surf(C,0.07),C.line,1);
          var fw=Math.min(bw,full*cl(frac,0,130)/100); g.save(); K.rr(g,lx0,yb,bw,bh2,bh2/2); g.clip(); g.fillStyle=K.mix(C.panel,col,0.6); g.fillRect(lx1-fw,yb,fw,bh2);
          K.flow(g,[[lx1,yb+bh2/2],[lx1-fw,yb+bh2/2]],st.ph,K.alpha(C.panel,0.45),bh2*0.5,{dash:5,gap:7,v:16}); g.restore();
          var mx=lx1-full; seg(g,mx,yb-5,mx,yb+bh2+5,mark?C.power:C.accent,2,mark?null:[3,3]);
          K.plate(g,kind,mx,yc-rh*0.22,C,{s:M.sm,line:mark?C.power:C.accent,c:mark?C.power:C.accent,box:[lx0,lx1-K.tw(g,lab,M.fs,600)-8]});
          if(frac>=100) K.ping(g,lx1-fw,yb+bh2/2,6,st.ph,mark?C.power:C.fuel); }
        lifeBar(y+rh*0.5,SENG,st.ue,st.bind?SMAN:SREC,st.byY?K.mix(C.panel,C.ink,0.5):C.accent,st.bind);
        lifeBar(y+rh*1.5,SCAL,st.uc,st.bind?SMAN:SREC,st.byY?C.accent:K.mix(C.panel,C.ink,0.5),st.bind);
        if(FI!=null){ lifeBar(y+rh*2.5,SFIL,st.uf,SNOT+" · "+K.ft("filter.induction_max"),st.frep?C.power:C.sys,true); }
        focus(g,st.sx,W/2,fy,W,M,C,st.used>=100||st.bad?C.power:C.accent);
      },
      ro:function(st){ var r=[[SENG,K.nf(st.eng,0)+" %"],[SCAL,K.nf(st.cal,0)+" %"],[SFIRST,st.byY?SYRS:SHRS],[SKIND,st.bind?SMAN:SREC],[SST,st.sx]];
        if(FI!=null) r.push([SFIL,K.nf(st.fil,0)+" "+UF+(st.frep?" · "+SREPL:"")]); return r; }
    }; }; })();
LAB.inspect_clock=function(P){ P=P||{}; var m=P.mode; return m==="progressive"?ickP():m==="life"?ickL():ickA(); };
/*@@/c01@@*/
/*@@c02@@*/
/* =====================================================================================================================
   risk_layers — human factors and decisions. P = {model: swiss|pave|checklist|decide}
   ===================================================================================================================== */
TT([["طبقات الخطر والقرار","Risk layers and decisions"]]);
var RK={ act:T("حدث جديد","New event"), lo:T("منخفض","Low"), md:T("متوسط","Medium"), hi:T("مرتفع","High"), risk:T("الخطر الكلي","Overall risk"), ex:S.ex };
function riskWord(v){ return v<35?RK.lo:v<65?RK.md:RK.hi; }
function riskCol(v,C){ return v<35?C.hyd:v<65?C.fuel:C.power; }

/* --- swiss: defence layers with holes; an error passes only where holes line up --- */
var rkSwiss=(function(){
  var CAP=T("طبقات الدفاع: نموذج الجبن السويسري","Layers of defence: the Swiss cheese model"),
    SF=T("الإرهاق","Fatigue"), SP=T("الضغط","Pressure"), SC=T("قلة التواصل","Lack of communication"), STL=T("ضبط العدد","Tool control"), SHO=T("تسليم مكتوب للمناوبة","Written shift handover"),
    SHZ=T("خطأ","Error"), SBR=T("الطبقات المخترقة","Layers breached"), SRES=S.out, SPASS=T("وصل الخطأ إلى الطائرة","The error reached the aircraft"),
    SDD=T("العوامل الاثنا عشر","The dirty dozen"), SACTV=T("عوامل نشطة","Active factors"), PRE1=T("مناوبة ليلية مستعجلة","A rushed night shift"), PRE2=T("عمل منظم","Organised work");
  var LY=[["الإجراءات والإدارة","Procedures and management"],["الفني وأدواته","Technician and tools"],["الفحص المستقل","Independent inspection"],["فحص ما قبل الطيران","Preflight check"]];
  LY.forEach(function(l){ TT([l]); }); var STOP=LY.map(function(l){ return JP(["أوقفته طبقة","Stopped by"],l)[0]; });
  var DD=[["قلة التواصل","Lack of communication"],["التهاون","Complacency"],["قلة المعرفة","Lack of knowledge"],["التشتت","Distraction"],["قلة العمل الجماعي","Lack of teamwork"],["الإرهاق","Fatigue"],
    ["قلة الموارد","Lack of resources"],["الضغط","Pressure"],["قلة الحزم","Lack of assertiveness"],["التوتر","Stress"],["قلة الوعي","Lack of awareness"],["الأعراف","Norms"]];
  DD.forEach(function(d){ TT([d]); });
  var BRN=[]; for(var i=0;i<=4;i++) BRN.push(K.nf(i,0)+" / 4");
  return function(){
    function holes(st,i){ var ev=st.ev, f=[st.press/100,(st.fat/100)*(st.tool?0.45:1),(st.comm/100)*(st.hand?0.35:1)*0.8+st.press/100*0.25,(st.fat+st.press)/200*0.55][i];
      var n=2+(prn(ev*7+i)>0.55?1:0), r=[]; for(var k=0;k<n;k++) r.push([0.14+0.72*prn(ev*31+i*7+k*3+1),0.035+0.03*prn(ev*13+i*5+k)+f*0.12]); return r; }
    return {
      ctl:[{k:"fat",ar:SF,min:0,max:100,step:5,v:55,f:function(v){ return K.nf(v,0)+" %"; }},{k:"press",ar:SP,min:0,max:100,step:5,v:60,f:function(v){ return K.nf(v,0)+" %"; }},
        {k:"comm",ar:SC,min:0,max:100,step:5,v:45,f:function(v){ return K.nf(v,0)+" %"; }}],
      tog:[{k:"tool",ar:STL,v:false},{k:"hand",ar:SHO,v:false}],
      pre:[{ar:PRE1,set:{fat:85,press:85,comm:75,tool:false,hand:false}},{ar:PRE2,set:{fat:20,press:20,comm:15,tool:true,hand:true}}],
      act:{ar:RK.act,fn:function(st){ st.ev++; st.ax=0; }}, eq:[T("حجم الثغرة يكبر مع كل عامل (توضيح)","Hole size grows with each factor (illustration)"),T("لا يصل الخطأ إلى الطائرة إلا عبر ثغرة في كل طبقة","An error reaches the aircraft only through holes in every layer")],
      init:function(st){ st.ev=3; st.ph=0; st.ax=0; },
      calc:function(st){ var H0=holes(st,0), ay=cl(H0[0][0]+(prn(st.ev*97+5)-0.5)*0.1,0.08,0.92), br=0;
        st.H=[H0,holes(st,1),holes(st,2),holes(st,3)]; st.ay=ay;
        for(var i=0;i<4;i++){ var ok=st.H[i].some(function(h){ return Math.abs(ay-h[0])<h[1]; }); if(!ok) break; br++; }
        st.br=br; st.pass=br===4; st.rv=(st.fat+st.press+st.comm)/3; },
      step:function(st,dt){ st.ph+=dt; st.ax+=dt/2.6; if(st.ax>1.35) st.ax=0; },
      draw:function(g,W,H,st,C){
        var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, chipsH=M.ph?0:(M.sm+10)*2+8, by=top+M.fs+22, bh=H-M.pad-by-chipsH-M.sm-8, i, k;
        var srcX=W-M.pad-M.fs*1.6, acW=Math.min(W*0.2,110), acX=M.pad+acW*0.5, x0=M.pad+acW+10, x1=srcX-M.fs*1.8, sw=Math.max(12,W*0.036), sk=sw*0.55, sh=bh*0.86, sy=by+bh*0.08;
        var LX=[]; for(i=0;i<4;i++) LX.push(x1-(x1-x0)*(i+0.5)/4);
        /* source and target */
        dot(g,srcX,sy+st.ay*sh,M.fs*0.9,K.alpha(C.power,0.25)); ring(g,srcX,sy+st.ay*sh,M.fs*0.9,C.power,1.6); K.tx(g,SHZ,srcX,sy+st.ay*sh+M.fs*1.6,{c:C.power,s:M.sm,w:600});
        K.icon(g,acX,sy+sh*0.5,acW*0.92,0,C,{al:st.pass?1:0.75});
        /* the slabs: a skewed plate with elliptic holes */
        var bre=0.06*Math.sin(st.ph*2.2);
        for(i=0;i<4;i++){ var x=LX[i], hit=i<st.br, stop=i===st.br&&!st.pass;
          var fc=stop?C.hyd:C.fuel; g.save(); g.beginPath(); g.moveTo(x+sw/2,sy); g.lineTo(x+sw/2+sk,sy-sk*0.7); g.lineTo(x+sw/2+sk,sy+sh-sk*0.7); g.lineTo(x+sw/2,sy+sh); g.closePath();
          g.fillStyle=K.mix(C.panel,fc,0.25); g.fill(); g.lineWidth=1; g.strokeStyle=K.mix(C.panel,fc,0.6); g.stroke();
          g.beginPath(); g.moveTo(x-sw/2,sy); g.lineTo(x-sw/2+sk,sy-sk*0.7); g.lineTo(x+sw/2+sk,sy-sk*0.7); g.lineTo(x+sw/2,sy); g.closePath(); g.fillStyle=K.mix(C.panel,fc,0.55); g.fill(); g.stroke();
          box(g,x-sw/2,sy,sw,sh,2,K.mix(C.panel,fc,0.45),stop?C.hyd:K.mix(C.panel,fc,0.85),stop?2:1.2);
          st.H[i].forEach(function(h){ var hy=sy+h[0]*sh, ry=Math.max(3,h[1]*sh*(1+bre)); g.beginPath(); g.ellipse(x,hy,sw*0.32,ry,0,0,PI2); g.fillStyle=C.panel; g.fill(); g.strokeStyle=K.alpha(C.ink,0.4); g.lineWidth=1; g.stroke(); });
          g.restore();
          K.tx(g,M.ph?K.nf(i+1,0):LY[i][0],x,sy+sh+M.sm*0.9,{c:stop?C.hyd:hit?C.power:C.muted,s:M.sm,w:stop||hit?700:500,mw:(x1-x0)/4-4}); }
        /* the error arrow travels until it is stopped or reaches the aircraft */
        var endX=st.pass?acX+acW*0.42:LX[st.br]+sw/2+1, ay=sy+st.ay*sh, f=cl(st.ax,0,1), ex=srcX-(srcX-endX)*f;
        line(g,[[srcX,ay],[ex,ay]],K.alpha(C.power,0.9),2.4);
        K.arrow(g,ex+10,ay,ex,ay,C.power,2.4,9);
        if(st.ax>=1) K.ping(g,endX,ay,9,st.ph,st.pass?C.power:C.hyd);
        /* the dirty dozen */
        if(!M.ph){ var on=[st.comm>=50&&!st.hand,false,false,false,false,st.fat>=50,false,st.press>=50,false,false,false,false], items=[], cw=(W-2*M.pad)/6;
          for(k=0;k<12;k++){ var cx=W-M.pad-cw*((k%6)+0.5), cyy=H-M.pad-(M.sm+10)*(k<6?1.5:0.5)-(k<6?4:0);
            K.plate(g,DD[k][0],cx,cyy,C,{s:M.sm,line:on[k]?C.power:C.line,c:on[k]?C.power:C.muted,mw:cw-4}); } }
        var rc=riskCol(st.rv,C); focus(g,st.pass?SPASS:STOP[st.br],W/2,fy,W,M,C,st.pass?C.power:C.hyd);
      },
      ro:function(st){ var n=(st.comm>=50&&!st.hand?1:0)+(st.fat>=50?1:0)+(st.press>=50?1:0);
        return [[SBR,BRN[st.br]],[SRES,st.pass?SPASS:STOP[st.br]],[RK.risk,riskWord(st.rv)],[SACTV,K.nf(n,0)+" / 12"]]; }
    }; }; })();

/* --- pave: four risk gauges against written personal minimums --- */
var rkPave=(function(){
  var CAP=T("PAVE: أين تبحث عن المخاطر","PAVE: where to look for risk"), SP=T("الطيار","Pilot"), SA=T("الطائرة","Aircraft"), SV=T("البيئة والطقس","Environment and weather"), SE=T("الضغوط الخارجية","External pressures"),
    SAQ=T("ملاحظة مفتوحة على الطائرة","An open squawk on the aircraft"), SWR=T("حدودي الشخصية مكتوبة","My personal minimums are written"), SMIN=T("حدّي الشخصي","My personal limit"),
    SGO=T("طِر","Go"), SMIT=T("خفّف المخاطر أولاً","Mitigate first"), SNO=T("لا تطِر","No-go"), SDEC=T("القرار","Decision"), SACC=T("المخاطر تتراكم","Risks add up"),
    SMOV=T("الحد يتحرك مع الضغط","The limit moves with pressure"), PRE1=T("مساء بعد يوم عمل","Evening after a work day"), PRE2=T("صباح هادئ","A calm morning");
  var IMS=[["I","المرض","Illness"],["M","الدواء","Medication"],["S","التوتر","Stress"],["A","الكحول","Alcohol"],["F","الإرهاق","Fatigue"],["E","العاطفة","Emotion"]];
  IMS.forEach(function(q){ TT([[q[1],q[2]]]); });
  var LET=["P","A","V","E"], NM=[SP,SA,T("البيئة","Environment"),T("الضغوط","Pressures")];
  return function(){ return {
    ctl:[{k:"pil",ar:T("الطيار: IMSAFE","Pilot: IMSAFE"),min:0,max:100,step:5,v:30,f:function(v){ return K.nf(v,0)+" %"; }},{k:"env",ar:SV,min:0,max:100,step:5,v:45,f:function(v){ return K.nf(v,0)+" %"; }},
      {k:"ext",ar:SE,min:0,max:100,step:5,v:35,f:function(v){ return K.nf(v,0)+" %"; }}],
    tog:[{k:"sq",ar:SAQ,v:false},{k:"wr",ar:SWR,v:true}],
    pre:[{ar:PRE1,set:{pil:70,env:55,ext:65,wr:false}},{ar:PRE2,set:{pil:15,env:15,ext:10,sq:false,wr:true}}],
    eq:[T("مستويات الخطر عامة (من 0 إلى 100 %)، والحدود شخصية لا تنظيمية","Risk levels are generic (0–100 %), limits are personal, not regulatory"),T("لا تطر إذا تجاوز أي مؤشر حدّه كثيراً؛ وخفّف الخطر إذا تجاوزه أي مؤشر أو ارتفعت ثلاثة منها","No-go if any gauge is far past its limit; mitigate if any passes it or three are high")],
    init:function(st){ st.ph=0; st.nv=[0,0,0,0]; },
    calc:function(st){ st.lv=[st.pil,st.sq?65:15,st.env,st.ext]; st.thr=st.wr?60:Math.min(92,60+st.ext*0.35);
      var over=0, far=false, hiN=0; st.lv.forEach(function(v){ if(v>=st.thr) over++; if(v>=st.thr+20) far=true; if(v>=45) hiN++; });
      st.dec=far?2:(over>0||hiN>=3)?1:0; st.acc=hiN>=3&&over===0; st.rv=(st.lv[0]+st.lv[1]+st.lv[2]+st.lv[3])/4; },
    step:function(st,dt){ st.ph+=dt; for(var i=0;i<4;i++) st.nv[i]=ez(st.nv[i],st.lv[i],dt,4); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, barH=M.sm+22, bh=H-M.pad-by-barH, cw=(W-2*M.pad)/4, i;
      var R=Math.max(20,Math.min(cw*0.42,(bh-M.fs*2.6)*0.55));
      for(i=0;i<4;i++){ var cx=W-M.pad-cw*(i+0.5), cy=by+M.fs*1.5+R+2, v=st.nv[i]+Math.sin(st.ph*5+i)*0.6, over=st.lv[i]>=st.thr;
        K.tx(g,LET[i],cx,by+M.fs*0.6,{c:over?C.power:C.accent,s:M.fs*1.4,w:700,m:true});
        K.dial(g,cx,cy,R,C,{min:0,max:100,v:v,a0:180,a1:360,arcs:[[0,35,K.mix(C.panel,C.hyd,0.8)],[35,65,C.fuel],[65,100,C.power]],nc:over?C.power:C.accent});
        var ta=Math.PI+st.thr/100*Math.PI; g.save(); if(!st.wr) g.setLineDash([3,3]); seg(g,cx+Math.cos(ta)*R*0.55,cy+Math.sin(ta)*R*0.55,cx+Math.cos(ta)*R*1.08,cy+Math.sin(ta)*R*1.08,C.ink,2.2); g.restore();
        K.tx(g,K.nf(st.lv[i],0)+" %",cx,cy+M.sm,{c:over?C.power:C.ink,s:M.sm,w:700,m:true});
        K.tx(g,NM[i],cx,cy+M.sm*2.4+2,{c:C.muted,s:M.sm,mw:cw-6});
        if(over) K.ping(g,cx,cy-R-4,5,st.ph,C.power); }
      /* the overall bar */
      var bx0=M.pad, bx1=W-M.pad, yb=Math.min(H-M.pad-12,by+M.fs*1.5+R*2+M.sm*2+14), bw=bx1-bx0;
      box(g,bx0,yb,bw,9,4.5,null,C.line,1); g.save(); K.rr(g,bx0,yb,bw,9,4.5); g.clip();
      g.fillStyle=K.mix(C.panel,C.hyd,0.5); g.fillRect(bx1-bw*0.35,yb,bw*0.35,9); g.fillStyle=K.mix(C.panel,C.fuel,0.5); g.fillRect(bx1-bw*0.65,yb,bw*0.3,9); g.fillStyle=K.mix(C.panel,C.power,0.5); g.fillRect(bx0,yb,bw*0.35,9); g.restore();
      var mx=bx1-bw*st.rv/100; g.beginPath(); g.moveTo(mx,yb-1); g.lineTo(mx-5,yb-8); g.lineTo(mx+5,yb-8); g.closePath(); g.fillStyle=C.ink; g.fill();
      K.tx(g,RK.risk+": "+riskWord(st.rv),bx1,yb-M.sm*0.9,{c:C.muted,s:M.sm,a:"right"});
      if(!st.wr&&!M.ph) K.tx(g,SMOV,bx0,yb-M.sm*0.9,{c:C.power,s:M.sm,a:"left"});
      var ly=yb+M.sm+18;
      if(ly+M.fs*2.6<H-M.pad){ g.save(); if(!st.wr) g.setLineDash([3,3]); seg(g,bx1-4,ly-7,bx1-4,ly+7,C.ink,2.2); g.restore(); K.tx(g,SMIN,bx1-12,ly,{c:C.muted,s:M.sm,a:"right"});
        var iw=(bw*0.7)/6, lit=Math.floor(st.ph/1.1)%6, iy=ly+M.fs*1.7;
        K.tx(g,"IMSAFE",bx0,ly,{c:C.accent,s:M.sm,w:700,a:"left",m:true});
        for(var q=0;q<6;q++){ var ix=bx0+iw*(5-q+0.5)+bw*0.3, on=q===lit; K.plate(g,M.ph?IMS[q][0]:IMS[q][0]+" · "+IMS[q][1],ix,iy,C,{s:M.sm,line:on?C.accent:C.line,c:on?C.ink:C.muted,mw:iw-4,m:M.ph}); }
        if(M.ph) K.tx(g,IMS[lit][1],bx0,iy,{c:C.accent,s:M.sm,w:600,a:"left",mw:bw*0.28}); }
      focus(g,st.dec===2?SNO:st.dec===1?(st.acc?SACC:SMIT):SGO,W/2,fy,W,M,C,st.dec===0?C.hyd:st.dec===1?C.fuel:C.power);
    },
    ro:function(st){ return [[SP,K.nf(st.lv[0],0)+" %"],[SA,K.nf(st.lv[1],0)+" %"],[SV,K.nf(st.lv[2],0)+" %"],[SE,K.nf(st.lv[3],0)+" %"],[RK.risk,riskWord(st.rv)],[SDEC,st.dec===2?SNO:st.dec===1?SMIT:SGO]]; }
  }; }; })();
TT([[RK.risk+": "+RK.lo,"Overall risk: Low"],[RK.risk+": "+RK.md,"Overall risk: Medium"],[RK.risk+": "+RK.hi,"Overall risk: High"]]);

/* --- checklist: read-do vs do-verify, an interruption, the SAFETY briefing --- */
var rkCheck=(function(){
  var CAP=T("قائمة الفحص وإحاطة الركاب","Checklist and passenger briefing"), SRD=T("اقرأ ثم نفّذ","Read, then do"), SDV=T("نفّذ بالذاكرة ثم تحقق","Do from memory, then verify"),
    SIN=T("مقاطعة","Interruption"), SBACK=T("ارجع إلى آخر بند متأكد منه","Go back to the last item you are sure of"), SITEM=T("البند","Item"), SMODE=T("الطريقة","Method"),
    SREAD=T("اقرأ","Read"), SDO=T("نفّذ","Do"), SVER=T("تحقق","Verify"), SFLOW=T("تدفق بالذاكرة","Memory flow"), SBRF=T("إحاطة الركاب","Passenger briefing"), SNEXT=T("التالي","Next"),
    SDONE=T("اكتملت القائمة","Checklist complete"), SAT=T("بعد المقاطعة","After the interruption");
  var IT=[["الأبواب والأحزمة","Doors and belts"],["المقاعد مقفلة","Seats locked"],["محدِّد الوقود","Fuel selector"],["أدوات التحكم حرة","Controls free"],["الموازنة للإقلاع","Trim for takeoff"],
    ["القلابات","Flaps"],["الأجهزة والمحرك","Instruments and engine"],["الأضواء والترانسبوندر","Lights and transponder"]];
  var BR=[["S","الأحزمة","Seat belts"],["A","التهوية","Air vents"],["F","مطفأة الحريق","Fire extinguisher"],["E","المخارج","Exits"],["T","الطائرات والحديث","Traffic and talking"],["Y","أسئلتك","Your questions"]];
  IT.forEach(function(a){ TT([a]); }); BR.forEach(function(b){ TT([[b[1],b[2]]]); });
  var NL=IT.map(function(a,i){ return JP([K.nf(i+1,0)+" / "+IT.length,K.nf(i+1,0)+" / "+IT.length],a)[0]; });
  return function(){ return {
    ctl:[{k:"n",ar:SITEM,min:0,max:IT.length-1,step:1,v:2,f:function(v){ return NL[v|0]; }}],
    tog:[{k:"rd",ar:SRD,v:true},{k:"intr",ar:SIN,v:false}],
    pre:[{ar:SDV,set:{rd:false,n:IT.length-1}},{ar:SBACK,set:{intr:true,n:5}}],
    eq:[T("اقرأ ثم نفّذ: بند يُقرأ ويُنفّذ، وبعده البند التالي","Read-do: read an item, do it, then the next"),T("نفّذ ثم تحقق: نفّذ التسلسل من الذاكرة ثم اقرأ القائمة لتأكيد كل بند","Do-verify: do the flow from memory, then read the list to confirm each item")],
    init:function(st){ st.ph=0; st.py=-1; },
    calc:function(st){ st.back=st.intr&&st.n>=4; st.ptr=st.back?3:st.n; },
    step:function(st,dt){ st.ph+=dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      /* the list reads from its start edge: the right in Arabic, the left in English (K.ltr), its circles at the start of each line and
         the pointer beside its end. X mirrors an x position and A an anchor about the canvas' middle, so one layout serves both; the
         briefing ring only changes side (its S-A-F-E-T-Y still runs clockwise) */
      var L=K.ltr(), X=function(x){ return L?W-x:x; }, A=function(a){ return L?(a==="right"?"left":a==="left"?"right":a):a; };
      var cw=Math.min(W*0.56,340), cx1=W-M.pad, cx0=cx1-cw, rh=Math.min(bh/(IT.length+1),26), cy0=by+(bh-rh*(IT.length+1))/2, bx0=L?W-cx1:cx0;
      box(g,bx0,cy0,cw,rh*(IT.length+1),8,K.surf(C,0.04),C.line,1.2);
      K.tx(g,st.rd?SRD:SDV,X(cx1-10),cy0+rh*0.55,{c:C.accent,s:M.sm,w:700,a:A("right"),mw:cw-20});
      var flowF=(st.ph*0.6)%1.6;
      for(i=0;i<IT.length;i++){ var y=cy0+rh*(i+1.5), cur=i===st.ptr, done=i<st.ptr, lost=st.back&&i>3&&i<=st.n;
        if(cur){ box(g,bx0+3,y-rh/2+1,cw-6,rh-2,5,K.mix(C.panel,C.accent,0.18),C.accent,1.2); }
        seg(g,bx0+8,y+rh/2,bx0+cw-8,y+rh/2,K.alpha(C.ink,0.08),1);
        K.tx(g,IT[i][0],X(cx1-12-rh*0.7),y,{c:cur?C.ink:lost?C.power:done?C.ink:C.muted,s:Math.min(M.fs,rh*0.5),w:cur?700:400,a:A("right"),mw:cw*0.62});
        var bx=X(cx1-10-rh*0.35); if(done&&!lost) K.tick(g,bx,y,Math.min(7,rh*0.28),C); else if(lost){ K.tx(g,"?",bx,y,{c:C.power,s:M.fs,w:700,m:true}); } else ring(g,bx,y,Math.min(6,rh*0.25),K.alpha(C.ink,0.35),1.2);
        if(!st.rd){ var fd=cl(flowF*IT.length-i,0,1); if(fd>0&&fd<1||flowF*IT.length>i) dot(g,X(cx0+14),y,3,K.alpha(C.sys,fd>=1?0.5:0.9)); } }
      if(!st.rd&&!M.ph) K.tx(g,SFLOW,X(cx0+10),cy0+rh*0.55,{c:C.sys,s:M.sm,a:A("left"),mw:cw*0.4});
      /* the finger on the current line, with what it is doing now */
      var py=cy0+rh*(st.ptr+1.5); st.py=st.py<0?py:st.py+(py-st.py)*0.2; var phs=Math.floor(st.ph*1.2)%3, wd=st.rd?[SREAD,SDO,S.yes][phs]:[SVER,SVER,S.yes][phs];
      g.save(); g.fillStyle=C.accent; g.beginPath(); g.moveTo(X(cx0-2),st.py); g.lineTo(X(cx0-12),st.py-6); g.lineTo(X(cx0-12),st.py+6); g.closePath(); g.fill(); g.restore();
      if(phs<2) K.plate(g,wd,X(cx0-16),st.py,C,{s:M.sm,a:A("right"),line:C.accent,c:C.accent}); else K.tick(g,X(cx0-24),st.py,6,C);
      if(st.intr){ var iy=cy0+rh*(4+1.0); seg(g,bx0+4,iy,bx0+cw-4,iy,C.power,2,[5,3]); K.plate(g,SIN,X(cx0+cw*0.3),iy,C,{s:M.sm,line:C.power,c:C.power});
        if(st.back){ var fy2=cy0+rh*(st.n+1.5), ty=cy0+rh*(3+1.5); g.save(); g.strokeStyle=C.power; g.lineWidth=2; g.beginPath(); g.moveTo(X(cx0-4),fy2); g.bezierCurveTo(X(cx0-30),fy2,X(cx0-30),ty,X(cx0-6),ty); g.stroke(); g.restore(); K.arrow(g,X(cx0-14),ty,X(cx0-4),ty,C.power,2,7); } }
      /* the SAFETY briefing ring */
      var rx1=cx0-(M.ph?56:84), rcx=X(M.pad+(rx1-M.pad)/2), rR=Math.max(22,Math.min((rx1-M.pad)/2-6,bh/2-M.sm-6)), rcy=by+bh/2, lit=Math.floor(st.ph/1.4)%6;
      if(rR>18){ ring(g,rcx,rcy,rR,K.alpha(C.ink,0.2),1.4);
        for(i=0;i<6;i++){ var a=-Math.PI/2+i/6*PI2, px=rcx+Math.cos(a)*rR, pyy=rcy+Math.sin(a)*rR, on=i===lit;
          dot(g,px,pyy,Math.max(8,rR*0.2),on?C.accent:K.mix(C.panel,C.ink,0.15)); K.tx(g,BR[i][0],px,pyy,{c:on?C.panel:C.ink,s:Math.max(9,rR*0.2),w:700,m:true}); }
        if(!M.ph) K.tx(g,SBRF,rcx,rcy-M.sm*0.8,{c:C.muted,s:M.sm,mw:rR*1.6}); K.tx(g,BR[lit][1],rcx,rcy+M.sm*0.7,{c:C.ink,s:M.fs,w:700,mw:rR*1.7}); }
      focus(g,st.back?SBACK:st.ptr===IT.length-1?SDONE:IT[st.ptr][0],W/2,fy,W,M,C,st.back?C.power:C.accent);
    },
    ro:function(st){ var r=[[SMODE,st.rd?SRD:SDV],[SITEM,IT[st.ptr][0]],[SNEXT,st.ptr<IT.length-1?IT[st.ptr+1][0]:SDONE]]; if(st.intr) r.push([SIN,st.back?SBACK:S.no]); r.push([SBRF,"S A F E T Y"]); return r; }
  }; }; })();

/* --- decide: 3P inside, DECIDE around, an event to work through --- */
var rkDecide=(function(){
  var CAP=T("اتخاذ القرار: 3P وDECIDE","Decision making: 3P and DECIDE"), SSTEP=T("خطوة DECIDE","DECIDE step"), SEV=T("الحدث","Event"), S3P=T("مرحلة 3P","3P stage"),
    SATT=T("موقف خطر","Hazardous attitude"), SANT=T("ما يقابله","Antidote"), SLOOP=T("ثم أعد الدورة","Then go round again");
  var EV=[["سحب تنخفض أمامك","Clouds lowering ahead"],["الوقود أقل من المتوقع","Less fuel than expected"],["اهتزاز في المحرك","Engine roughness"],["راكب متوعك","A passenger feels unwell"],["رياح جانبية أقوى","A stronger crosswind"]];
  var P3=[["أدرِك","Perceive"],["عالِج","Process"],["نفِّذ","Perform"]];
  var DC=[["D","اكتشف","Detect"],["E","قدّر","Estimate"],["C","اختر","Choose"],["I","حدّد","Identify"],["D","اعمل","Do"],["E","قيّم","Evaluate"]], MAP=[0,0,1,1,2,2];
  var AT=[["مضاد للسلطة","Anti-authority","اتبع القواعد","Follow the rules"],["الاندفاع","Impulsivity","تمهّل وفكّر أولاً","Not so fast: think first"],["الحصانة","Invulnerability","قد يحدث لي","It could happen to me"],
    ["الاستعراض","Macho","المجازفة حماقة","Taking chances is foolish"],["الاستسلام","Resignation","لست عاجزاً","I am not helpless"]];
  EV.forEach(function(e){ TT([e]); }); P3.forEach(function(p){ TT([p]); }); DC.forEach(function(d){ TT([[d[1],d[2]]]); }); AT.forEach(function(a){ TT([[a[0],a[1]],[a[2],a[3]]]); });
  var SL=DC.map(function(d,i){ return JP([(i+1)+" / 6",(i+1)+" / 6"],[d[1],d[2]])[0]; });
  return function(){ return {
    ctl:[{k:"s",ar:SSTEP,min:0,max:5,step:1,v:0,f:function(v){ return SL[v|0]; }}], tog:[{k:"att",ar:SATT,v:false}],
    act:{ar:RK.act,fn:function(st){ st.ev=(st.ev+1)%EV.length; st.s=0; }},
    eq:[T("أدرك الخطر، قدّر المخاطرة، نفّذ الإجراء (3P)","Perceive the hazard, process the risk, perform the action (3P)"),T("اكتشف، قدّر، اختر، حدّد، نفّذ، قيّم (DECIDE)","Detect, estimate, choose, identify, do, evaluate (DECIDE)")],
    init:function(st){ st.ev=0; st.ph=0; st.ra=0; },
    calc:function(st){ st.p=MAP[st.s]; },
    step:function(st,dt){ st.ph+=dt; var tg=st.s/6*PI2; while(tg<st.ra-Math.PI) tg+=PI2; st.ra=ez(st.ra,tg,dt,5); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, side=M.ph?0:Math.min(W*0.3,200), i;
      var R=Math.max(40,Math.min(bh/2-4,(W-side-2*M.pad)/2-6)), cx=M.pad+side+(W-2*M.pad-side)/2, cy=by+bh/2, rIn=R*0.52, rOut=R;
      /* outer: DECIDE sectors */
      for(i=0;i<6;i++){ var a0=-Math.PI/2+i/6*PI2+0.03, a1=-Math.PI/2+(i+1)/6*PI2-0.03, on=i===st.s, done=i<st.s;
        g.beginPath(); g.arc(cx,cy,rOut,a0,a1); g.arc(cx,cy,rIn+6,a1,a0,true); g.closePath(); g.fillStyle=on?K.mix(C.panel,C.accent,0.35):done?K.mix(C.panel,C.hyd,0.18):K.surf(C,0.06); g.fill();
        g.lineWidth=on?2:1; g.strokeStyle=on?C.accent:C.line; g.stroke();
        var am=(a0+a1)/2, rm=(rOut+rIn+6)/2; K.tx(g,DC[i][0],cx+Math.cos(am)*rm,cy+Math.sin(am)*rm-M.sm*0.55,{c:on?C.accent:C.ink,s:M.fs*1.15,w:700,m:true});
        if(R>70) K.tx(g,DC[i][1],cx+Math.cos(am)*rm,cy+Math.sin(am)*rm+M.sm*0.7,{c:on?C.ink:C.muted,s:M.sm,mw:R*0.5}); }
      /* the orbiting token marks the current step */
      var ta=-Math.PI/2+st.ra+PI2/12; token(g,cx+Math.cos(ta)*(rOut+7),cy+Math.sin(ta)*(rOut+7),4,C);
      /* inner: the 3P cycle with turning arrows */
      for(i=0;i<3;i++){ var b0=-Math.PI/2+i/3*PI2+0.12, b1=-Math.PI/2+(i+1)/3*PI2-0.12, onp=i===st.p;
        g.beginPath(); g.arc(cx,cy,rIn,b0,b1); g.strokeStyle=onp?C.accent:K.mix(C.panel,C.ink,0.3); g.lineWidth=onp?5:3; g.stroke();
        var ex=cx+Math.cos(b1)*rIn, ey=cy+Math.sin(b1)*rIn; K.arrow(g,ex-Math.cos(b1+Math.PI/2)*6,ey-Math.sin(b1+Math.PI/2)*6,ex,ey,onp?C.accent:K.mix(C.panel,C.ink,0.3),2,7);
        var bm=(b0+b1)/2; K.tx(g,P3[i][0],cx+Math.cos(bm)*rIn*0.6,cy+Math.sin(bm)*rIn*0.6,{c:onp?C.accent:C.muted,s:M.ph?8.5:M.sm,w:onp?700:500,mw:rIn*0.9}); }
      var sp=(st.ph*0.7)%1, sa=-Math.PI/2+sp*PI2; dot(g,cx+Math.cos(sa)*rIn,cy+Math.sin(sa)*rIn,3,K.alpha(C.accent,0.8));
      K.ping(g,cx,cy,Math.min(10,rIn*0.18),st.ph,C.power);
      /* the event and the attitude */
      if(side>0){ var sx=M.pad+side/2, sy=by+bh*0.22; K.tx(g,SEV,sx,sy-M.fs*1.2,{c:C.muted,s:M.sm});
        K.plate(g,EV[st.ev][0],sx,sy,C,{s:M.fs,line:C.power,c:C.ink,mw:side-4});
        if(st.att){ var a=AT[st.ev]; K.tx(g,SATT,sx,sy+M.fs*2.6,{c:C.muted,s:M.sm}); K.plate(g,a[0],sx,sy+M.fs*3.8,C,{s:M.sm,line:C.power,c:C.power,mw:side-4});
          K.arrow(g,sx,sy+M.fs*4.7,sx,sy+M.fs*5.6,C.hyd,1.6,6); K.plate(g,a[2],sx,sy+M.fs*6.5,C,{s:M.sm,line:C.hyd,c:C.hyd,mw:side-4}); }
        if(st.s===5) K.tx(g,SLOOP,sx,by+bh-M.sm,{c:C.accent,s:M.sm,mw:side-4}); }
      focus(g,M.ph?EV[st.ev][0]:DC[st.s][0]+" · "+DC[st.s][1],W/2,fy,W,M,C,C.accent);
    },
    ro:function(st){ var r=[[SEV,EV[st.ev][0]],[SSTEP,DC[st.s][1]],[S3P,P3[st.p][0]]]; if(st.att){ r.push([SATT,AT[st.ev][0]]); r.push([SANT,AT[st.ev][2]]); } return r; }
  }; }; })();
LAB.risk_layers=function(P){ P=P||{}; var m=P.model; return m==="pave"?rkPave():m==="checklist"?rkCheck():m==="decide"?rkDecide():rkSwiss(); };
/*@@/c02@@*/
/*@@c03@@*/
/* =====================================================================================================================
   hardware — bolts, safety wire, torque and measuring, hoses. P = {part: bolt|safety|torque|hose}. All values generic («مثال»).
   ===================================================================================================================== */
TT([["العُدد والوصلات","Hardware and fittings"]]);
var HW={ ex:S.ex, gu:T("وحدة مثال","example units") };
/* a hex head seen from above, rotated by a */
function hexTop(g,x,y,r,a,fill,stroke){ g.beginPath(); for(var i=0;i<6;i++){ var t=a+i*Math.PI/3; if(i) g.lineTo(x+Math.cos(t)*r,y+Math.sin(t)*r); else g.moveTo(x+Math.cos(t)*r,y+Math.sin(t)*r); } g.closePath();
  g.fillStyle=fill; g.fill(); g.lineWidth=1.4; g.strokeStyle=stroke; g.stroke(); }
/* hatch a rectangle (a section cut) */
function hatch(g,x,y,w,h,col){ g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.strokeStyle=col; g.lineWidth=1; g.beginPath(); for(var d=-h;d<w;d+=6){ g.moveTo(x+d,y+h); g.lineTo(x+d+h,y); } g.stroke(); g.restore(); }

/* --- bolt: grip vs stack, washers, nut type --- */
var hwBolt=(function(){
  var CAP=T("طول القبضة والحلقات والصامولة","Grip length, washers and the nut"), SSTK=T("سماكة القطع المربوطة","Stack thickness"), SGRP=T("طول القبضة","Grip length"),
    SCAS=T("صامولة تاجية ومسمار فاصل","Castle nut and cotter pin"), SHOT=T("موضع حار قرب العادم","Hot spot near the exhaust"),
    STHR=T("السن داخل الثقب","Threads in the hole"), SWAS=T("الحلقات اللازمة","Washers needed"), SNUT=T("الصامولة","Nut"), SPRO=T("بروز السن","Thread protrusion"),
    SOK=T("تركيب سليم","Correct installation"), SBEAR=T("السن يحمل في الثقب: برغي أطول قبضة","Threads bear in the hole: use a longer grip"),
    SLONG=T("القبضة طويلة جداً: الصامولة لا تشد","Grip far too long: the nut cannot tighten"), SNYL=T("لا صامولة بحلقة غير معدنية هنا","No nylon-insert nut here"),
    SSL=T("ذاتية القفل","Self-locking"), SCN=T("تاجية","Castle"), SENO=T("كافٍ","Enough"), SSHRT=T("قصير","Too short"), SHEAD=T("الرأس للأعلى","Head up"),
    SGR=T("الجزء الأملس","Smooth shank"), STH=T("السن","Threads"), SHE=T("حرارة العادم","Exhaust heat");
  return function(){ return {
    ctl:[{k:"stk",ar:SSTK,min:4,max:14,step:1,v:8,f:function(v){ return K.nf(v,0)+" "+HW.gu; }},{k:"grp",ar:SGRP,min:4,max:16,step:1,v:6,f:function(v){ return K.nf(v,0)+" "+HW.gu; }}],
    tog:[{k:"cas",ar:SCAS,v:false},{k:"hot",ar:SHOT,v:false}],
    pre:[{ar:T("قبضة مطابقة","Matching grip"),set:{stk:8,grp:9}},{ar:SBEAR,set:{stk:10,grp:6}}],
    eq:[T("طول الجزء الأملس ≈ سماكة القطع المجمّعة (الأملس داخل الثقب والسنّ خارجه)","Grip length ≈ stack thickness (smooth shank in the hole, threads outside)"),T("الزيادة القليلة في الطول تأخذها الحلقات","A small extra grip is taken up by washers")],
    onSet:function(st){ st.an=0; },
    init:function(st){ st.ph=0; st.an=0; },
    calc:function(st){ var d=st.grp-st.stk; st.bear=d<0; st.nw=d>0?Math.min(3,Math.ceil(d/1.2)):0; st.long=d>3.6; st.nyl=st.hot&&!st.cas;
      st.pro=st.grp+6-(st.stk+st.nw*1.2+3); st.v=st.long?SLONG:st.bear?SBEAR:st.nyl?SNYL:SOK; },
    step:function(st,dt){ st.ph+=dt; st.an+=dt; if(st.an>6.5) st.an=0; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+24, bh=H-M.pad-by, i;
      var u=Math.max(4,Math.min(bh/27,W*0.024)), cx=M.ph?W*0.6:W*0.58, pw=Math.min(W*0.42,u*22), py0=by+u*4, d=u*2.4;
      var ins=cl(st.an/1.4,0,1), spin=cl((st.an-1.5)/1.6,0,1), off=(1-ins*ins)*(-u*14), sp=st.stk*u, pb=py0+sp;
      /* plates (section), with the hole */
      [[py0,sp/2],[py0+sp/2,sp/2]].forEach(function(p,j){ var col=j?C.struct:C.ctrl; box(g,cx-pw/2,p[0],pw/2-d/2-1,p[1],0,K.mix(C.panel,col,0.3),K.mix(C.panel,col,0.8),1); hatch(g,cx-pw/2,p[0],pw/2-d/2-1,p[1],K.alpha(col,0.35));
        box(g,cx+d/2+1,p[0],pw/2-d/2-1,p[1],0,K.mix(C.panel,col,0.3),K.mix(C.panel,col,0.8),1); hatch(g,cx+d/2+1,p[0],pw/2-d/2-1,p[1],K.alpha(col,0.35)); });
      /* washers and nut position (they rise into place while spinning) */
      var nwY=pb, nutH=u*3, gap=(1-spin)*Math.min(u*8,Math.max(0,H-M.pad-(pb+st.nw*u*1.2+nutH)));
      for(i=0;i<st.nw;i++){ box(g,cx-u*3.2,nwY+gap+i*u*1.2,u*6.4,u*1.1,1,K.mix(C.panel,C.ink,0.35),K.mix(C.panel,C.ink,0.7),1); }
      var ny=nwY+gap+st.nw*u*1.2;
      /* bolt: head, smooth grip, threads */
      var hy=py0+off, gl=st.grp*u, tl=u*6, sx=cx-d/2;
      /* the bolt slides in from the top edge of the drawing area (clipped so it never crosses the caption) */
      g.save(); g.beginPath(); g.rect(0,by-u*1.5,W,H-by+u*1.5); g.clip();
      box(g,cx-u*2.6,hy-u*2,u*5.2,u*2,2,K.mix(C.panel,C.ink,0.55),C.ink,1.2);
      box(g,sx,hy,d,gl,0,K.mix(C.panel,C.ink,0.5),C.ink,1);
      box(g,sx,hy+gl,d,tl,0,K.mix(C.panel,C.ink,0.4),C.ink,1);
      g.save(); g.strokeStyle=K.alpha(C.ink,0.6); g.lineWidth=1; g.beginPath(); for(var t=hy+gl+2;t<hy+gl+tl-1;t+=u*0.55){ g.moveTo(sx,t); g.lineTo(sx+d,t+u*0.3); } g.stroke(); g.restore(); g.restore();
      if(st.bear&&ins>=1){ g.save(); g.fillStyle=K.alpha(C.power,0.45+0.2*Math.sin(st.ph*4)); g.fillRect(sx-1,hy+gl,d+2,pb-(hy+gl)); g.restore();
        K.plate(g,STHR,cx+pw/2+4,hy+gl+(pb-hy-gl)/2,C,{s:M.sm,a:"left",line:C.power,c:C.power,box:[M.pad,W-M.pad]}); }
      /* the nut: castle (slots + pin) or self-locking (insert band) */
      var nw2=u*5.6, ncol=st.nyl?C.power:C.ink; box(g,cx-nw2/2,ny,nw2,nutH,1.5,K.mix(C.panel,C.ink,0.3),ncol,st.nyl?2:1.2);
      var rot=spin<1?st.an*9:0; for(i=0;i<3;i++){ var e=((i/3+rot*0.05)%1)*nw2; seg(g,cx-nw2/2+e,ny+1,cx-nw2/2+e,ny+nutH-1,K.alpha(C.ink,0.35),1); }
      if(st.cas){ for(i=0;i<3;i++) box(g,cx-nw2/2+nw2*(0.12+i*0.32),ny+nutH-u*1.1,nw2*0.12,u*1.1,0,C.panel,null);
        if(spin>=1){ seg(g,cx-u*3.4,ny+nutH-u*0.6,cx+u*3.4,ny+nutH-u*0.6,C.fuel,2.2); seg(g,cx+u*3.4,ny+nutH-u*0.6,cx+u*3.4,ny+nutH+u*1.2,C.fuel,2); seg(g,cx-u*3.4,ny+nutH-u*0.6,cx-u*3.4,ny-u*0.6,C.fuel,2); } }
      else box(g,cx-nw2/2,ny+nutH*0.62,nw2,nutH*0.3,0,K.alpha(C.sys,0.6),null);
      /* protrusion below the nut */
      var ty=hy+gl+tl; if(spin>=1&&ty>ny+nutH) K.ping(g,cx,ty+2,5,st.ph,st.pro<1?C.power:C.hyd);
      /* exhaust heat */
      if(st.hot){ var ex=cx+pw/2+u*2; for(i=0;i<3;i++){ var wpts=[]; for(var q=0;q<=10;q++){ var yy=Math.min(H-M.pad,ny+nutH+u*2)-q*u*1.2; wpts.push([ex+i*u*1.6+Math.sin(q*1.1+st.ph*5+i)*u*0.5,yy]); } line(g,wpts,K.alpha(C.power,0.7),1.5); }
        if(!M.ph) K.tx(g,SHE,ex+u*1.6,Math.min(H-M.pad-M.sm*0.6,ny+nutH+u*3.2),{c:C.power,s:M.sm,mw:W-ex-M.pad}); }
      /* labels at the side */
      if(!M.ph&&ins>=1){ var lx=cx-pw/2-8; K.tx(g,SGR,lx,hy+gl/2,{c:C.muted,s:M.sm,a:"right"}); seg(g,lx+2,hy+gl/2,sx-2,hy+gl/2,K.alpha(C.ink,0.3),1,[2,3]);
        K.tx(g,STH,lx,hy+gl+tl/2,{c:C.muted,s:M.sm,a:"right"}); seg(g,lx+2,hy+gl+tl/2,sx-2,hy+gl+tl/2,K.alpha(C.ink,0.3),1,[2,3]);
        K.tx(g,SHEAD,cx,hy-u*2.9,{c:C.muted,s:M.sm}); }
      focus(g,st.v,W/2,fy,W,M,C,st.v===SOK?C.hyd:C.power);
    },
    ro:function(st){ return [[SSTK,K.nf(st.stk,0)+" "+HW.gu],[SGRP,K.nf(st.grp,0)+" "+HW.gu],[STHR,st.bear?S.yes:S.no],[SWAS,K.nf(st.nw,0)],[SNUT,st.cas?SCN:SSL],[SPRO,st.pro>=1?SENO:SSHRT]]; }
  }; }; })();

/* --- safety: wire pulling the tightening way; a cotter pin in four steps --- */
var hwSafe=(function(){
  var CAP=T("سلك الأمان والمسمار الفاصل","Safety wire and cotter pin"), SDIR=T("السلك يسحب باتجاه الشد","Wire pulls the tightening way"), SVIB=T("الاهتزاز","Vibration"),
    SCP=T("خطوة المسمار الفاصل","Cotter pin step"), SHELD=T("السلك يمنع الفك","The wire stops loosening"), SLOOSE=T("السلك يرتخي والصامولة تفك","The wire slackens and the bolt backs off"),
    SDIRR=T("الاتجاه","Direction"), STIGHT=T("باتجاه الشد","Tightening way"), SLOOSD=T("باتجاه الفك","Loosening way"), SRES=S.out, SPIG=T("ذيل مجدول","Pigtail"),
    SREUSE=T("المسمار الفاصل لا يُعاد استعماله","A cotter pin is never reused");
  var CPS=[["أدخل المسمار","Insert the pin"],["اثنِ طرفاً فوق البرغي","Bend one prong over the bolt"],["اثنِ الآخر على وجه الصامولة","Bend the other onto the nut"],["قصّ الزائد","Trim the excess"]];
  CPS.forEach(function(c){ TT([c]); }); var CPL=CPS.map(function(c,i){ return JP([(i+1)+" / 4",(i+1)+" / 4"],c)[0]; });
  return function(){ return {
    ctl:[{k:"vib",ar:SVIB,min:0,max:100,step:10,v:60,f:function(v){ return K.nf(v,0)+" %"; }},{k:"cp",ar:SCP,min:0,max:3,step:1,v:1,f:function(v){ return CPL[v|0]; }}],
    tog:[{k:"dir",ar:SDIR,v:true}], eq:[T("يجب أن يشدّ السلك كل مثبّت في اتجاه ربطه","The wire must pull each fastener in its tightening direction"),T("اربط أولاً ثم ضع السلك، ولا تُرخِ المثبّت أبداً لتطابق الثقب","Torque first, then wire; never back off to line up a hole")],
    onSet:function(st,k){ if(k==="dir") st.la=0; },
    init:function(st){ st.ph=0; st.la=0; st.cpe=st.cp; },
    calc:function(st){},
    step:function(st,dt){ st.ph+=dt; if(!st.dir&&st.vib>0) st.la=Math.min(0.75,st.la+dt*st.vib/100*0.25); else st.la=ez(st.la,0,dt,3); st.cpe=ez(st.cpe,st.cp,dt,4); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      /* left: two bolt heads from above, the twisted wire between them (right to left) */
      var pw=(W-2*M.pad)*0.56, px1=W-M.pad, px0=px1-pw, r=Math.max(12,Math.min(pw*0.13,bh*0.22)), ay=by+bh*0.5, ax=px1-r*1.6, bx=px0+r*1.6;
      var jit=st.vib/100*0.05*Math.sin(st.ph*31), aA=0.3+jit-st.la, aB=0.3+jit*0.8-st.la*0.9;
      box(g,px0,by,pw,bh,8,K.surf(C,0.03),C.line,1);
      [[ax,aA],[bx,aB]].forEach(function(h){ hexTop(g,h[0],ay,r,h[1],K.mix(C.panel,C.ink,0.3),C.ink); ring(g,h[0],ay,r*0.45,K.alpha(C.ink,0.3),1); });
      /* hole exits: correct = A pulled from below, B from above (both turn clockwise = tighten) */
      var hA=aA+Math.PI/2, hB=aB+Math.PI/2, sA=st.dir?1:-1;
      var PA=[ax+Math.cos(hA)*r*0.8*sA,ay+Math.sin(hA)*r*0.8*sA], PB=[bx-Math.cos(hB)*r*0.8*sA,ay-Math.sin(hB)*r*0.8*sA];
      seg(g,ax-Math.cos(hA)*r*0.9,ay-Math.sin(hA)*r*0.9,ax+Math.cos(hA)*r*0.9,ay+Math.sin(hA)*r*0.9,K.alpha(C.ink,0.5),2);
      seg(g,bx-Math.cos(hB)*r*0.9,ay-Math.sin(hB)*r*0.9,bx+Math.cos(hB)*r*0.9,ay+Math.sin(hB)*r*0.9,K.alpha(C.ink,0.5),2);
      var sag=st.la*r*1.4, n=14, L=Math.hypot(PB[0]-PA[0],PB[1]-PA[1]), ux=(PB[0]-PA[0])/L, uy=(PB[1]-PA[1])/L, s1=[], s2=[];
      for(i=0;i<=n*4;i++){ var q=i/(n*4), bx2=PA[0]+(PB[0]-PA[0])*q, by2=PA[1]+(PB[1]-PA[1])*q+Math.sin(q*Math.PI)*sag, w=Math.sin(q*n*Math.PI)*r*0.12;
        s1.push([bx2-uy*w,by2+ux*w]); s2.push([bx2+uy*w,by2-ux*w]); }
      var wc=st.dir?C.fuel:K.mix(C.fuel,C.power,0.5); line(g,s1,wc,1.6); line(g,s2,K.mix(wc,C.ink,0.3),1.6);
      /* tension arrows on the heads (turning way) */
      [[ax,aA,1],[bx,aB,1]].forEach(function(h){ var dirc=st.dir?1:-1, a0=-Math.PI*0.75, a1=a0+dirc*0.9; g.beginPath(); g.arc(h[0],ay,r*1.25,Math.min(a0,a1),Math.max(a0,a1)); g.strokeStyle=st.dir?C.hyd:C.power; g.lineWidth=1.6; g.stroke();
        var ea=a1, ex=h[0]+Math.cos(ea)*r*1.25, ey=ay+Math.sin(ea)*r*1.25; K.arrow(g,ex-Math.cos(ea+dirc*Math.PI/2)*5,ey-Math.sin(ea+dirc*Math.PI/2)*5,ex,ey,st.dir?C.hyd:C.power,1.6,6); });
      /* pigtail at B */
      var pg=[PB]; for(i=1;i<=6;i++) pg.push([PB[0]-i*r*0.12,PB[1]+(i%2?2:-2)+i*r*0.05]); line(g,pg,wc,1.5);
      if(!M.ph) K.tx(g,SPIG,bx,ay+r*1.7,{c:C.muted,s:M.sm});
      /* right: cotter pin in a castle nut, side view */
      var qx1=px0-10, qx0=M.pad, qw=qx1-qx0, cxn=qx0+qw*0.55, u=Math.max(3.5,Math.min(qw/17,bh/9)), ny=by+bh*0.45, e=st.cpe;
      box(g,qx0,by,qw,bh,8,K.surf(C,0.03),C.line,1);
      box(g,cxn-u*1.2,ny-u*1.8,u*2.4,u*6,0,K.mix(C.panel,C.ink,0.45),C.ink,1);
      box(g,cxn-u*3.4,ny,u*6.8,u*3.2,1,K.mix(C.panel,C.ink,0.3),C.ink,1.2);
      for(i=0;i<3;i++) box(g,cxn-u*3.4+u*6.8*(0.12+i*0.32),ny,u*6.8*0.12,u*1.1,0,C.panel,null);
      var py=ny+u*0.55, hx=cxn+u*3.6, bt=ny-u*1.8, pvx=cxn-u*3.6;
      dot(g,hx+u*0.4,py,u*0.6,K.mix(C.panel,C.fuel,0.6)); ring(g,hx+u*0.4,py,u*0.6,C.fuel,1.4);
      var b1=cl(e,0,1), b2=cl(e-1,0,1), cut=cl(e-2,0,1), lp=u*(6.6-cut*2.2), av=py-bt+u*0.5;
      g.save(); g.strokeStyle=C.fuel; g.lineWidth=2.2; g.lineCap="round"; g.lineJoin="round";
      g.beginPath(); g.moveTo(hx,py-1.3); g.lineTo(pvx,py-1.3);
      if(b1<0.5){ var t1=Math.PI+b1*2*(Math.PI/2); g.lineTo(pvx+Math.cos(t1)*lp,py-1.3+Math.sin(t1)*lp); }
      else { var kx=pvx, ky=py-1.3-Math.min(av,lp), rest=Math.max(0,lp-av), t2=-Math.PI/2+(b1-0.5)*2*(Math.PI/2); g.lineTo(kx,ky); g.lineTo(kx+Math.cos(t2)*rest,ky+Math.sin(t2)*rest); }
      g.stroke();
      var t3=Math.PI-b2*(Math.PI/2); g.beginPath(); g.moveTo(hx,py+1.3); g.lineTo(pvx,py+1.3); g.lineTo(pvx+Math.cos(t3)*lp*0.8,py+1.3+Math.sin(t3)*lp*0.8); g.stroke(); g.restore();
      K.ping(g,e<0.5?hx:e<2.5?pvx:pvx-u,e<0.5?py:e<1.5?bt:e<2.5?ny+u*2.5:py,5,st.ph,C.accent);
      if(!M.ph) K.tx(g,CPS[st.cp][0],cxn,by+bh-M.sm,{c:C.ink,s:M.sm,w:600,mw:qw-8});
      focus(g,st.dir?SHELD:SLOOSE,W/2,fy,W,M,C,st.dir?C.hyd:C.power);
    },
    ro:function(st){ return [[SDIRR,st.dir?STIGHT:SLOOSD],[SVIB,K.nf(st.vib,0)+" %"],[SRES,st.dir?SHELD:SLOOSE],[SCP,CPS[st.cp][0]],[LREMIND,SREUSE]]; }
  }; }; })();

/* --- torque: wrench with an extension; a micrometer reading --- */
var hwTorque=(function(){
  var CAP=T("مفتاح العزم والوصلة والميكرومتر","Torque wrench, extension and micrometer"), SL=T("طول ذراع المفتاح","Wrench arm length"), SE=T("طول الوصلة","Extension length"),
    STQ=T("العزم المطلوب","Desired torque"), SPERP=T("الوصلة عمودية على المفتاح","Extension at a right angle"), SSET=T("اضبط المفتاح على","Set the wrench to"),
    SRAT=T("النسبة","Ratio"), SMIC=T("قراءة الميكرومتر","Micrometer reading"), SNEW=T("قياس جديد","New measurement"), SSLV=T("الجلبة","Sleeve"), STHM=T("الكشتبان","Thimble"),
    SNOC=T("لا تصحيح: الذراع لم يتغير","No correction: the arm is unchanged"), SCLK=T("طقطقة","Click"), UT=T("وحدة عزم","torque units");
  var MIC=[[0.275,12],[0.150,7],[0.425,21],[0.300,3]];
  return function(){ return {
    ctl:[{k:"L",ar:SL,min:8,max:20,step:1,v:12,f:function(v){ return K.nf(v,0)+" "+HW.gu; }},{k:"E",ar:SE,min:0,max:8,step:1,v:3,f:function(v){ return K.nf(v,0)+" "+HW.gu; }},
      {k:"T",ar:STQ,min:50,max:300,step:10,v:200,f:function(v){ return K.nf(v,0)+" "+UT; }}],
    tog:[{k:"perp",ar:SPERP,v:false}], act:{ar:SNEW,fn:function(st){ st.mi=(st.mi+1)%MIC.length; }},
    eq:[T("قراءة المفتاح = T × L ÷ (L + E) (الوصلة على استقامة المفتاح)","Setting = T × L / (L + E)  (extension in line with the wrench)"),T("قراءة الميكرومتر = تدريج الغلاف + تدريج الكشتبان × 0.001 in (أداة مثال)","Micrometer = sleeve + thimble × 0.001 in (example tool)")],
    init:function(st){ st.ph=0; st.mi=0; st.th=MIC[0][1]; st.sv=MIC[0][0]; },
    calc:function(st){ var e=st.perp?0:st.E; st.set=st.T*st.L/(st.L+e); st.rat=st.L/(st.L+e); st.mr=MIC[st.mi][0]+MIC[st.mi][1]*0.001; },
    step:function(st,dt){ st.ph+=dt; st.th=ez(st.th,MIC[st.mi][1],dt,3); st.sv=ez(st.sv,MIC[st.mi][0],dt,3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, micH=M.ph?0:Math.min(110,(H-by)*0.42), bh=H-M.pad-by-micH, i;
      /* the wrench: hand on the left, the nut on the right (in line) or above the head (perpendicular) */
      var x0=M.pad+M.fs*2, x1=W-M.pad-M.fs*2, U=(x1-x0)/30, wy=by+bh*0.55, cyc=(st.ph%2.4)/2.4, pull=Math.sin(Math.min(1,cyc/0.7)*Math.PI/2), ang=-pull*0.06;
      var hx=x0+U*2, headX=hx+st.L*U, nutX=st.perp?headX:headX+st.E*U, nutY=st.perp?wy-st.E*U*0.6:wy;
      g.save(); g.translate(nutX,nutY); g.rotate(ang); g.translate(-nutX,-nutY);
      box(g,hx-U*1.6,wy-U*0.9,U*3.2,U*1.8,U*0.9,K.mix(C.panel,C.ink,0.25),C.ink,1);
      box(g,hx,wy-U*0.45,st.L*U,U*0.9,U*0.4,K.mix(C.panel,C.struct,0.55),C.ink,1.2);
      dot(g,headX,wy,U*1.1,K.mix(C.panel,C.ink,0.4)); ring(g,headX,wy,U*1.1,C.ink,1.2);
      if(st.E>0){ if(st.perp){ box(g,headX-U*0.35,nutY,U*0.7,wy-nutY,1,K.mix(C.panel,C.accent,0.45),C.accent,1.2); }
        else box(g,headX,wy-U*0.35,st.E*U,U*0.7,1,K.mix(C.panel,C.accent,0.45),C.accent,1.2); }
      g.restore();
      hexTop(g,nutX,nutY,U*1.2,st.ph*0.1*0,K.mix(C.panel,C.ink,0.3),C.ink);
      /* force at the hand, the arm brackets */
      K.arrow(g,hx,wy+U*4.2,hx,wy+U*1.6+pull*U*0.6,C.power,2,8);
      var ly=wy+U*2.8; seg(g,hx,ly,headX,ly,K.alpha(C.ink,0.4),1); K.tx(g,"L",(hx+headX)/2,ly+M.sm*0.8,{c:C.ink,s:M.sm,w:700,m:true});
      if(st.E>0&&!st.perp){ seg(g,headX,ly,nutX,ly,C.accent,1.4); K.tx(g,"E",(headX+nutX)/2,ly+M.sm*0.8,{c:C.accent,s:M.sm,w:700,m:true}); }
      /* the dial on the wrench with the click at the setting */
      var dr=Math.max(16,Math.min(U*3,bh*0.28)), dx=hx+st.L*U*0.45, dy=wy-dr-U*1.4, nv=st.set*pull;
      K.dial(g,dx,dy,dr,C,{min:0,max:300,v:nv,a0:200,a1:340,arcs:[[st.set-4,st.set+4,C.accent]],major:dr>30?100:0});
      if(cyc>0.68&&cyc<0.85) K.plate(g,SCLK,dx+dr+6,dy,C,{s:M.sm,a:"left",line:C.accent,c:C.accent});
      K.tx(g,K.nf(st.set,0),dx,dy+dr*0.45,{c:C.ink,s:M.sm,w:700,m:true});
      /* micrometer: sleeve scale and turning thimble */
      if(micH>0){ var my=H-M.pad-micH/2, mx0=M.pad+10, mx1=W-M.pad-10, mw=mx1-mx0, sw=mw*0.5, sx0=mx0+mw*0.18, sx1=sx0+sw, th=Math.min(micH*0.45,40);
        box(g,mx0,my-th*0.9,mw*0.08,th*1.8,6,null,K.mix(C.panel,C.ink,0.6),3);
        seg(g,mx0+mw*0.08,my,sx0,my,C.ink,3);
        box(g,sx0,my-th*0.28,sw,th*0.56,2,K.mix(C.panel,C.struct,0.35),C.ink,1);
        var per=sw/0.6, tsx=sx0+st.sv*per+st.th*0.001*per;
        seg(g,sx0,my,sx1,my,K.alpha(C.ink,0.7),1);
        for(i=0;i<=24;i++){ var xx=sx0+i*0.025*per; if(xx>tsx) break; var big=i%4===0; seg(g,xx,my,xx,my-(big?th*0.25:th*0.15),C.ink,1); if(big) K.tx(g,K.nf(i/40,1),xx,my-th*0.25-M.sm*0.6,{c:C.muted,s:M.sm*0.9,m:true}); }
        box(g,tsx,my-th*0.5,mw*0.2,th,4,K.mix(C.panel,C.ink,0.22),C.ink,1.2);
        for(i=-4;i<=4;i++){ var val=Math.round(st.th)+i, fr=val-st.th, yy=my-fr*th*0.11; if(Math.abs(yy-my)>th*0.46) continue; seg(g,tsx,yy,tsx+(val%5===0?th*0.3:th*0.18),yy,C.ink,1);
          if(val%5===0) K.tx(g,K.nf(((val%25)+25)%25,0),tsx+th*0.42,yy,{c:C.muted,s:M.sm*0.9,m:true,a:"left"}); }
        seg(g,tsx-4,my,tsx+mw*0.2+4,my,C.accent,1.4);
        K.tx(g,K.nf(st.mr,3)+" in",mx1,my-th*0.62,{c:C.accent,s:M.fs*1.1,w:700,m:true,a:"right"});
        K.tx(g,S.ex,mx1,my+th*0.55,{c:C.muted,s:M.sm,a:"right"}); }
      focus(g,st.perp||st.E===0?SNOC:SSET+": "+K.nf(st.set,0)+" "+UT+" · "+S.ex,W/2,fy,W,M,C,C.accent);
    },
    ro:function(st){ return [[STQ,K.nf(st.T,0)+" "+UT],[SRAT,K.nf(st.rat,2)],[SSET,K.nf(st.set,0)+" "+UT],[SMIC,K.nf(st.mr,3)+" in"],[S.ex,HW.gu]]; }
  }; }; })();

/* --- hose: lay line twist, bend radius, a flared fitting --- */
var hwHose=(function(){
  var CAP=T("الخرطوم: خط الالتواء والانحناء والوصلة","Hose: lay line, bend and fitting"), STW=T("التواء الخرطوم","Hose twist"), SBND=T("انحناء أضيق من الحد الأدنى","Bend tighter than the minimum"),
    SOVT=T("شد زائد للوصلة","Fitting over-tightened"), STWS=T("الالتواء","Twist"), SBNDS=T("الانحناء","Bend"), SFIT=T("الوصلة","Fitting"),
    SOK=T("تركيب سليم","Correct installation"), STWIST=T("خط الالتواء حلزوني: الخرطوم ملتوٍ","Spiral lay line: the hose is twisted"), SKINK=T("انثناء: التدفق يضيق","Kink: the flow is choked"),
    SCRK=T("البوق رقيق ومشقوق","Flare thinned and cracked"), SNONE=T("بلا التواء","No twist"), SGOOD=T("ضمن الحد","Within the limit"), STIGHT=T("أضيق من اللازم","Too tight"),
    SLAY=T("خط الالتواء","Lay line"), SBN=T("صامولة الوصلة","B-nut"), SSLV=T("الجلبة","Sleeve"), SFL=T("البوق","Flare"), SCN=T("مخروط الوصلة","Fitting cone"), SSLK=T("ارتخاء كافٍ","Enough slack");
  return function(){ return {
    ctl:[{k:"tw",ar:STW,min:0,max:360,step:30,v:180,f:function(v){ return K.nf(v,0)+"°"; }}],
    tog:[{k:"bnd",ar:SBND,v:false},{k:"ovt",ar:SOVT,v:false}],
    pre:[{ar:SOK,set:{tw:0,bnd:false,ovt:false}}],
    eq:[T("خط العلامة المستقيم يعني أن الخرطوم غير ملتوٍ","A straight lay line means no twist"),T("اترك ارتخاءً: تحت الضغط يقصر الخرطوم قليلاً","Leave slack: a hose shortens a little under pressure")],
    init:function(st){ st.ph=0; st.twv=0; st.bv=0; },
    calc:function(st){ st.v=st.ovt?SCRK:st.bnd?SKINK:st.tw>=30?STWIST:SOK; },
    step:function(st,dt){ st.ph+=dt; st.twv=ez(st.twv,st.tw,dt,3); st.bv=ez(st.bv,st.bnd?1:0,dt,3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var insW=M.ph?0:Math.min(W*0.3,200), x1=W-M.pad-12, x0=M.pad+insW+20, hw=Math.max(8,Math.min(bh*0.11,18));
      /* hose centreline: a U bend; tighter radius when bnd */
      var R=lerp(bh*0.3,hw*0.9,st.bv), yT=by+bh*0.3, yB=yT+2*R, xr=x1-hw*2.2, xb=x0+R+hw, pts=[];
      for(i=0;i<=20;i++) pts.push([xr-(xr-xb)*i/20,yT]);
      for(i=1;i<=24;i++){ var a=-Math.PI/2-i/24*Math.PI; pts.push([xb+Math.cos(a)*R,yT+R+Math.sin(a)*R]); }
      for(i=1;i<=20;i++) pts.push([xb+(xr-xb)*i/20,yB]);
      /* casing */
      g.save(); g.lineCap="round"; g.lineJoin="round"; g.beginPath(); g.moveTo(pts[0][0],pts[0][1]); for(i=1;i<pts.length;i++) g.lineTo(pts[i][0],pts[i][1]);
      g.strokeStyle=K.mix(C.panel,C.ink,0.55); g.lineWidth=hw*2+2; g.stroke(); g.strokeStyle=K.mix(C.panel,C.struct,0.5); g.lineWidth=hw*2; g.stroke(); g.restore();
      /* flow pulses, choked at a kink */
      K.flow(g,pts,st.ph,K.alpha(C.fuel,st.bnd?0.3:0.55),hw*0.3,{dash:5,gap:11,v:st.bnd?8:30});
      if(st.bv>0.5){ var kp=pts[32]; ring(g,kp[0],kp[1],hw*1.5,C.power,2); K.ping(g,kp[0],kp[1],hw*0.8,st.ph,C.power); }
      /* the lay line: a spiral when twisted (front solid, back faint) */
      var Lp=plen(pts), turns=st.twv/360*3, prev=null, d;
      for(d=0;d<=Lp;d+=3){ var p=pat(pts,d), p2=pat(pts,Math.min(Lp,d+1)), nx=-(p2[1]-p[1]), ny=p2[0]-p[0], nl=Math.hypot(nx,ny)||1, ph=turns*PI2*d/Lp+st.twv*0.002*Math.sin(st.ph);
        var o=Math.sin(ph)*hw*0.85, front=Math.cos(ph)>0, q=[p[0]+nx/nl*o,p[1]+ny/nl*o];
        if(prev&&prev[2]===front){ seg(g,prev[0],prev[1],q[0],q[1],front?C.ink:K.alpha(C.ink,0.2),front?2.4:1); } prev=[q[0],q[1],front]; }
      /* fittings at both ends */
      [[xr,yT],[xr,yB]].forEach(function(f){ box(g,f[0],f[1]-hw*1.15,hw*2.2,hw*2.3,2,K.mix(C.panel,C.ink,0.35),C.ink,1.2); hexTop(g,f[0]+hw*1.1,f[1],hw*0.75,0.5,K.mix(C.panel,C.ink,0.5),C.ink); });
      if(!M.ph) K.tx(g,SLAY,(xb+xr)/2,yT-hw-M.sm,{c:C.muted,s:M.sm});
      /* inset: flared fitting cut-away */
      if(insW>0){ var ix0=M.pad, iy0=by+4, iw=insW, ih=bh-8, mcy=iy0+ih*0.5, s=Math.min(iw/12,ih/8);
        box(g,ix0,iy0,iw,ih,8,K.surf(C,0.03),C.line,1);
        var cxF=ix0+iw*0.62;
        g.beginPath(); g.moveTo(cxF+s*3.5,mcy-s*1.6); g.lineTo(cxF,mcy-s*1.6); g.lineTo(cxF-s*1.2,mcy-s*0.5); g.lineTo(cxF-s*1.2,mcy+s*0.5); g.lineTo(cxF,mcy+s*1.6); g.lineTo(cxF+s*3.5,mcy+s*1.6); g.closePath();
        g.fillStyle=K.mix(C.panel,C.ink,0.35); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1; g.stroke();
        var fl=st.ovt?0.45:1, fc=st.ovt?C.power:C.fuel;
        g.save(); g.strokeStyle=fc; g.lineWidth=Math.max(1.5,s*0.4*fl); g.beginPath(); g.moveTo(cxF-s*5,mcy-s*0.55); g.lineTo(cxF-s*1.6,mcy-s*0.55); g.lineTo(cxF-s*0.5,mcy-s*1.5);
        g.moveTo(cxF-s*5,mcy+s*0.55); g.lineTo(cxF-s*1.6,mcy+s*0.55); g.lineTo(cxF-s*0.5,mcy+s*1.5); g.stroke(); g.restore();
        box(g,cxF-s*3.6,mcy-s*1.25,s*2.2,s*0.55,1,K.mix(C.panel,C.hyd,0.4),C.hyd,1); box(g,cxF-s*3.6,mcy+s*0.7,s*2.2,s*0.55,1,K.mix(C.panel,C.hyd,0.4),C.hyd,1);
        box(g,cxF-s*4.4,mcy-s*2.3,s*3.6,s*0.9,1,K.mix(C.panel,C.ink,0.25),C.ink,1); box(g,cxF-s*4.4,mcy+s*1.4,s*3.6,s*0.9,1,K.mix(C.panel,C.ink,0.25),C.ink,1);
        if(st.ovt){ cross(g,cxF-s*1,mcy-s*1.1,s*0.35,C.power); K.ping(g,cxF-s*1,mcy-s*1.1,s*0.6,st.ph,C.power); }
        K.tx(g,SFL,cxF-s*1,iy0+M.sm,{c:fc,s:M.sm,w:600}); K.tx(g,SBN,cxF-s*2.6,mcy+s*3.2,{c:C.muted,s:M.sm}); K.tx(g,SCN,cxF+s*1.8,mcy+s*2.6,{c:C.muted,s:M.sm,mw:iw*0.4});
        K.flow(g,[[ix0+6,mcy],[cxF+s*3.5,mcy]],st.ph,K.alpha(C.fuel,0.7),2,{dash:4,gap:6,v:20}); }
      focus(g,st.v,W/2,fy,W,M,C,st.v===SOK?C.hyd:C.power);
    },
    ro:function(st){ return [[STWS,K.nf(st.tw,0)+"° · "+(st.tw>=30?STWIST:SNONE)],[SBNDS,st.bnd?STIGHT:SGOOD],[SFIT,st.ovt?SCRK:SOK],[S.out,st.v]]; }
  }; }; })();
LAB.hardware=function(P){ P=P||{}; var p=P.part; return p==="safety"?hwSafe():p==="torque"?hwTorque():p==="hose"?hwHose():hwBolt(); };
/*@@/c03@@*/
/*@@c04@@*/
/* =====================================================================================================================
   sheet_metal — rivets, materials, cracks, bends, composites. P = {topic: rivet|material|crack|bend|composite}. Generic values («مثال»).
   ===================================================================================================================== */
TT([["الصفائح والبرشام والمواد","Sheet metal, rivets and materials"]]);

/* --- rivet: a solid rivet driven, shop head in D units; edge distance and pitch as multiples of D --- */
var smRivet=(function(){
  var CAP=T("البرشامة المصمتة: كل شيء بمضاعفات القطر","Solid rivet: everything in multiples of D"), SD=T("قطر البرشامة","Rivet diameter"), SDRV=T("الدق","Driving"),
    SICE=T("برشامة تبريد دفئت قبل الدق","Icebox rivet warmed before driving"), SSH=T("الرأس المشكَّل","Shop head"), SMF=T("الرأس المصنوع","Manufactured head"),
    SED=T("المسافة من الحافة","Edge distance"), SPI=T("خطوة البرشمة","Rivet pitch"), SFROM=T("القيم من AC 43.13","Values from AC 43.13"), SGUN=T("مسدس البرشمة","Rivet gun"), SBAR=T("قضيب الإسناد","Bucking bar"),
    SFORM=T("يتشكل","Forming"), SDONE=T("رأس مكتمل","Head complete"), SCRK=T("الرأس تشقق: أزل البرشامة","Cracked head: remove the rivet"), SW=T("عرض الرأس","Head width"), SHH=T("ارتفاع الرأس","Head height");
  var SEDV=JP(["× D","× D"],[SFROM,"Values from AC 43.13"])[0];
  return function(){ return {
    ctl:[{k:"d",ar:SD,min:3,max:6,step:1,v:4,f:function(v){ return K.nf(v,0)+"/32 in"; }},{k:"drv",ar:SDRV,min:0,max:100,step:10,v:60,f:function(v){ return K.nf(v,0)+" %"; }}],
    tog:[{k:"ice",ar:SICE,v:false}], eq:[T("الرأس المشكَّل ≈ عرض 1.5 D × ارتفاع 0.5 D (قاعدة تقريبية)","Shop head ≈ 1.5 D wide × 0.5 D high (rule of thumb)"),T("مسافة الحافة والخطوة مضاعفات للقطر D من AC 43.13","Edge distance and pitch are multiples of D taken from AC 43.13")],
    init:function(st){ st.ph=0; st.dv=st.drv; },
    calc:function(st){ st.f=st.drv/100; st.v=st.ice&&st.f>0.5?SCRK:st.f>=1?SDONE:SFORM; },
    step:function(st,dt){ st.ph+=dt; st.dv=ez(st.dv,st.drv,dt,4); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i, f=st.dv/100;
      /* left: section of two sheets, the rivet, the gun above and the bar below */
      var pw=(W-2*M.pad)*0.5, cx=W-M.pad-pw/2, D=Math.max(8,Math.min(pw*0.07,bh*0.075))*(st.d/4), sy=by+bh*0.45, t1=D*0.7;
      [[sy-t1,C.ctrl],[sy,C.struct]].forEach(function(p){ box(g,cx-pw*0.45,p[0],pw*0.9,t1,0,K.mix(C.panel,p[1],0.3),K.mix(C.panel,p[1],0.8),1); hatch(g,cx-pw*0.45,p[0],pw*0.9,t1,K.alpha(p[1],0.3)); });
      box(g,cx-D/2-1,sy-t1,D+2,t1*2,0,C.panel,null);
      /* manufactured head on top */
      g.beginPath(); g.ellipse(cx,sy-t1,D*0.95,D*0.45,0,Math.PI,PI2); g.closePath(); g.fillStyle=K.mix(C.panel,C.ink,0.5); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1; g.stroke();
      /* shank and the forming shop head below */
      var ext=D*1.5*(1-f)+D*0.15, hw=D*(1+0.5*f), hh=D*(0.15+0.35*f), yb=sy+t1;
      box(g,cx-D/2,sy-t1,D,t1*2+ext*(1-f),0,K.mix(C.panel,C.ink,0.5),C.ink,1);
      g.beginPath(); g.moveTo(cx-D/2,yb); g.lineTo(cx-hw/2,yb+hh*0.3); g.quadraticCurveTo(cx-hw/2,yb+hh,cx,yb+hh); g.quadraticCurveTo(cx+hw/2,yb+hh,cx+hw/2,yb+hh*0.3); g.lineTo(cx+D/2,yb); g.closePath();
      g.fillStyle=K.mix(C.panel,C.ink,0.5); g.fill(); g.strokeStyle=st.v===SCRK?C.power:C.ink; g.lineWidth=st.v===SCRK?2:1; g.stroke();
      if(st.v===SCRK){ seg(g,cx-hw*0.3,yb+hh*0.9,cx-hw*0.12,yb+hh*0.35,C.power,1.6); seg(g,cx+hw*0.25,yb+hh*0.85,cx+hw*0.1,yb+hh*0.4,C.power,1.6); K.ping(g,cx,yb+hh*0.6,6,st.ph,C.power); }
      /* gun hammering and the bucking bar */
      var hit=Math.abs(Math.sin(st.ph*14))*D*0.25*(f<1?1:0.2);
      box(g,cx-D*1.1,sy-t1-D*0.45-D*2.6-hit,D*2.2,D*2.6,4,K.mix(C.panel,C.struct,0.5),C.ink,1);
      box(g,cx-D*1.6,yb+hh+1,D*3.2,D*1.4,3,K.mix(C.panel,C.ink,0.35),C.ink,1);
      if(!M.ph){ K.tx(g,SGUN,cx+D*1.5,sy-t1-D*2.2,{c:C.muted,s:M.sm,a:"left"}); K.tx(g,SBAR,cx+D*1.9,yb+hh+D*0.8,{c:C.muted,s:M.sm,a:"left"});
        K.tx(g,SMF,cx-pw*0.45,sy-t1-D*0.9,{c:C.muted,s:M.sm,a:"left"}); }
      /* shop head dimensions in D */
      var dy=yb+hh+D*1.4+M.sm+6; if(dy<H-M.pad-2){ seg(g,cx-D*0.75,dy,cx+D*0.75,dy,C.accent,1.4); seg(g,cx-D*0.75,dy-4,cx-D*0.75,dy+4,C.accent,1.4); seg(g,cx+D*0.75,dy-4,cx+D*0.75,dy+4,C.accent,1.4);
        K.tx(g,"1.5 D × 0.5 D",cx,dy+M.sm+2,{c:C.accent,s:M.sm,w:700,m:true}); }
      /* right: plan view of a rivet row along an edge */
      var qx0=M.pad, qx1=W-M.pad-pw-10, qw=qx1-qx0, ey=by+bh*0.3, rr=Math.max(3,Math.min(qw*0.035,9)), pitch=qw*0.22, edge=qw*0.1;
      if(qw>80){ box(g,qx0,by,qw,bh,8,K.surf(C,0.03),C.line,1);
        box(g,qx0+6,ey-edge-6,qw-12,bh*0.55,3,K.mix(C.panel,C.ctrl,0.2),C.ctrl,1);
        for(i=0;i<4;i++){ var rx=qx1-12-edge-i*pitch; if(rx<qx0+rr+8) break; var lit=(Math.floor(st.ph*1.5)%4)===i; dot(g,rx,ey,rr,lit?C.accent:K.mix(C.panel,C.ink,0.5)); ring(g,rx,ey,rr,C.ink,1); }
        var r0=qx1-12-edge, r1=r0-pitch; seg(g,r0,ey+rr*2.5,r1,ey+rr*2.5,C.accent,1.4); K.tx(g,SPI,(r0+r1)/2,ey+rr*2.5+M.sm,{c:C.accent,s:M.sm,mw:pitch*1.6});
        seg(g,r0,ey-6-edge,r0,ey,C.hyd,1.4); K.tx(g,SED,r0-6,ey-edge*0.5-6,{c:C.hyd,s:M.sm,a:"right",mw:qw*0.6});
        K.tx(g,"× D",(r0+r1)/2,ey+rr*2.5+M.sm*2.2,{c:C.muted,s:M.sm,m:true}); K.tx(g,SFROM,qx0+qw/2,by+bh-M.sm,{c:C.muted,s:M.sm,mw:qw-8}); }
      focus(g,st.v,W/2,fy,W,M,C,st.v===SCRK?C.power:st.v===SDONE?C.hyd:C.accent);
    },
    ro:function(st){ return [[SD,K.nf(st.d,0)+"/32 in"],[SDRV,K.nf(st.drv,0)+" %"],[SSH,"1.5 D × 0.5 D"],[SED,SEDV],[S.out,st.v]]; }
  }; }; })();

/* --- material: families compared without numbers; heat treatment --- */
var smMat=(function(){
  var CAP=T("المواد: مقارنة بلا أرقام","Materials: a comparison without numbers"), SSEL=T("المادة","Material"), SHT=T("معالجة حرارية","Heat treatment"),
    SST=T("المتانة إلى الوزن","Strength to weight"), SLT=T("الخفة","Lightness"), SCR=T("مقاومة التآكل","Corrosion resistance"), SHR=T("تحمّل الحرارة","Heat resistance"),
    SSOL=T("تسخين","Solution heat"), SQ=T("تبريد سريع","Quench"), SAG=T("تعتيق","Ageing"), SUSE=T("مثال الاستعمال","Example use"), SNOSPEC=T("بلا مواصفة ومصدر: لا تُركَّب","No spec and source: do not install"),
    SQUAL=T("نوعي، ليس قيماً","Qualitative, not values");
  var MT=[["سبيكة ألومنيوم","Aluminium alloy",[4,4,2,2],"القشرة والأضلاع","Skin and ribs"],["ألومنيوم مكسو","Clad aluminium",[3.6,4,4,2],"القشرة الخارجية","Outer skin"],
    ["فولاذ سبائكي","Alloy steel",[3,1.5,1.5,4],"قاعدة المحرك","Engine mount"],["فولاذ مقاوم للتآكل","Stainless steel",[2.8,1.3,4.8,4.8],"الجدار الناري","Firewall"],
    ["ألياف زجاجية وراتنج","Fibreglass and resin",[3.4,4.2,4.8,1.5],"أطراف وأغطية","Tips and fairings"]];
  MT.forEach(function(m){ TT([[m[0],m[1]],[m[3],m[4]]]); }); var PR=[SST,SLT,SCR,SHR];
  var ML=MT.map(function(m,i){ return JP([(i+1)+" / 5",(i+1)+" / 5"],[m[0],m[1]])[0]; });
  return function(){ return {
    ctl:[{k:"m",ar:SSEL,min:0,max:4,step:1,v:0,f:function(v){ return ML[v|0]; }}], tog:[{k:"ht",ar:SHT,v:false}],
    eq:[T("الأعمدة مقارنة نوعية، لا قيم مواد","Bars are qualitative comparisons, not material values"),T("المعالجة الحرارية: تسخين محلولي ثم تبريد سريع ثم تعتيق (للسبائك التي تستجيب لها)","Heat treatment: solution heat, quench, age (alloys that respond to it)")],
    init:function(st){ st.ph=0; st.bv=[0,0,0,0]; },
    calc:function(st){ var r=MT[st.m][2].slice(); if(st.ht&&(st.m===0||st.m===2)) r[0]=Math.min(5,r[0]+0.8); st.r=r; },
    step:function(st,dt){ st.ph+=dt; for(var i=0;i<4;i++) st.bv[i]=ez(st.bv[i],st.r[i],dt,4); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i, j;
      var htH=st.ht&&!M.ph?Math.min(90,bh*0.32):0, ch=bh-(htH||(M.ph?0:M.sm+18))-6, x1=W-M.pad, x0=M.pad, lw=Math.min((x1-x0)*0.3,160), rowH=ch/4;
      for(i=0;i<4;i++){ var y=by+rowH*(i+0.5), bx1=x1-lw-8, bx0=x0, bw=bx1-bx0;
        K.tx(g,PR[i],x1,y,{c:C.ink,s:M.fs,w:600,a:"right",mw:lw});
        /* ghost bars: the other materials */
        box(g,bx0,y-rowH*0.18,bw,rowH*0.36,4,K.surf(C,0.05),null);
        var vv=st.bv[i]/5; box(g,bx1-bw*vv,y-rowH*0.18,bw*vv,rowH*0.36,4,K.mix(C.panel,i===0&&st.ht?C.power:C.accent,0.55),i===0&&st.ht?C.power:C.accent,1.2);
        K.flow(g,[[bx1,y],[bx1-bw*vv,y]],st.ph,K.alpha(C.panel,0.4),rowH*0.2,{dash:4,gap:8,v:14}); }
      K.tx(g,SQUAL,x0,by+ch+2,{c:C.muted,s:M.sm,a:"left"});
      if(!M.ph&&htH===0){ var cw2=(W-2*M.pad)/5; for(j=0;j<5;j++) K.plate(g,MT[j][0],W-M.pad-cw2*(j+0.5),H-M.pad-M.sm,C,{s:M.sm,line:j===st.m?C.accent:C.line,c:j===st.m?C.ink:C.muted,mw:cw2-4}); }
      /* heat treatment curve */
      if(htH>0){ var hy0=H-M.pad-htH, hx0=M.pad+10, hx1=W-M.pad-10, pts=[[hx0,hy0+htH*0.9],[hx0+(hx1-hx0)*0.15,hy0+htH*0.15],[hx0+(hx1-hx0)*0.4,hy0+htH*0.15],[hx0+(hx1-hx0)*0.45,hy0+htH*0.9],[hx0+(hx1-hx0)*0.6,hy0+htH*0.65],[hx1,hy0+htH*0.65]];
        box(g,M.pad,hy0-4,W-2*M.pad,htH+4,6,K.surf(C,0.03),C.line,1); line(g,pts,C.power,2);
        var pp=pat(pts,((st.ph*0.25)%1)*plen(pts)); token(g,pp[0],pp[1],3.5,C,C.power);
        K.tx(g,SSOL,hx0+(hx1-hx0)*0.27,hy0+htH*0.15-M.sm*0.8,{c:C.muted,s:M.sm}); K.tx(g,SQ,hx0+(hx1-hx0)*0.43,hy0+htH*0.5,{c:C.muted,s:M.sm,a:"right"}); K.tx(g,SAG,hx0+(hx1-hx0)*0.8,hy0+htH*0.65-M.sm*0.8,{c:C.muted,s:M.sm}); }
      focus(g,MT[st.m][0],W/2,fy,W,M,C,C.accent);
    },
    ro:function(st){ var m=MT[st.m]; return [[SSEL,m[0]],[SUSE,m[3]],[SHT,st.ht?(st.m===0||st.m===2?LRAISE:LNOEFF):S.no],[S.ex,SNOSPEC]]; }
  }; }; })();

/* --- crack: a crack in an acrylic window grows with load cycles; a stop hole halts it --- */
var smCrack=(function(){
  var CAP=T("شق في نافذة بلاستيكية","A crack in a plastic window"), SSTR=T("الإجهاد والاهتزاز","Stress and vibration"), SSTOP=T("ثقب إيقاف عند طرف الشق","Stop hole at the crack tip"),
    SVIEW=T("في مجال رؤية الطيار","In the pilot's field of view"), SGROW=T("الشق يمتد","The crack is growing"), SHALT=T("الثقب أوقف الامتداد","The hole stopped the growth"),
    SREP=T("في مجال الرؤية: استبدال","In the field of view: replace"), SSRC=T("يبدأ من ثقب المسمار","Starts at a screw hole"), SLEN=T("طول الشق","Crack length"), SRES=T("الحكم","Verdict");
  return function(){ return {
    ctl:[{k:"s",ar:SSTR,min:10,max:100,step:10,v:60,f:function(v){ return K.nf(v,0)+" %"; }}], tog:[{k:"stop",ar:SSTOP,v:false},{k:"view",ar:SVIEW,v:false}],
    eq:[T("رأس الشق الحاد يركّز الإجهاد، والثقب المستدير يوزّعه","A sharp crack tip concentrates stress; a round hole spreads it"),T("ثقب إيقاف الشق إصلاح محدود: اتبع البيانات المعتمدة","Stop drilling is a limited fix; follow the approved data")],
    onSet:function(st,k){ if(k==="stop"&&!st.stop) st.cl=0.08; },
    init:function(st){ st.ph=0; st.cl=0.08; },
    calc:function(st){ st.v=st.view?SREP:st.stop?SHALT:SGROW; },
    step:function(st,dt){ st.ph+=dt; if(st.stop) return; st.cl+=dt*st.s/100*0.14; if(st.cl>0.92) st.cl=0.08; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var fw=Math.min(W-2*M.pad,bh*2.2), fx0=(W-fw)/2, fx1=fx0+fw, fh=bh*0.92, fy0=by+bh*0.04;
      /* frame with screws, the window pane */
      box(g,fx0,fy0,fw,fh,14,K.mix(C.panel,C.struct,0.45),C.ink,1.4);
      var ix0=fx0+fw*0.06, iy0=fy0+fh*0.1, iw=fw*0.88, ih=fh*0.8; box(g,ix0,iy0,iw,ih,10,K.alpha(C.ctrl,0.12),K.alpha(C.ctrl,0.6),1.2);
      if(st.view){ g.save(); g.setLineDash([5,4]); box(g,ix0+iw*0.3,iy0+ih*0.12,iw*0.4,ih*0.6,8,K.alpha(C.accent,0.08),C.accent,1.4); g.restore(); }
      for(i=0;i<8;i++){ var sx=ix0+iw*(i+0.5)/8; dot(g,sx,fy0+fh*0.05,2.6,C.ink); dot(g,sx,fy0+fh*0.95,2.6,C.ink); }
      /* the crack: from the screw hole into the pane, jagged; its length grows unless stopped */
      var hx=ix0+iw*(0.5+(st.view?0:0.25))/1, hy=fy0+fh*0.05, len=ih*0.85*(st.stop?0.32:st.cl), pts=[[hx,hy]], n=18;
      for(i=1;i<=n;i++){ var q=i/n; if(q*ih*0.85>len) break; pts.push([hx+Math.sin(q*9+1)*iw*0.02-q*iw*0.12,hy+q*ih*0.85]); }
      line(g,pts,K.alpha(C.panel,0.6),4); line(g,pts,C.ink,2); var tip=pts[pts.length-1];
      for(i=0;i<4;i++){ var fr=((st.ph*0.8)+i/4)%1, rad=(st.stop?10:4)+fr*(st.stop?26:16)*(0.5+st.s/100); g.beginPath(); g.arc(tip[0],tip[1]+(st.stop?3:0),rad,0,PI2);
        g.strokeStyle=K.alpha(st.stop?C.hyd:C.power,(1-fr)*(st.stop?0.35:0.7)); g.lineWidth=st.stop?1.2:2; g.stroke(); }
      if(st.stop){ dot(g,tip[0],tip[1]+3,5,C.panel); ring(g,tip[0],tip[1]+3,5,C.hyd,2); K.ping(g,tip[0],tip[1]+3,8,st.ph,C.hyd); }
      else { for(i=0;i<3;i++){ var a=Math.PI/2+(i-1)*0.6, f=(st.ph*1.5+i*0.3)%1; seg(g,tip[0],tip[1],tip[0]+Math.cos(a)*(6+f*10),tip[1]+Math.sin(a)*(6+f*10),K.alpha(C.power,1-f),1.4); } }
      if(!M.ph) K.tx(g,SSRC,hx+24,hy+M.sm*2.2,{c:C.muted,s:M.sm,a:"left"});
      /* stress arrows on the frame edges (pulsing with the load) */
      var pul=0.6+0.4*Math.sin(st.ph*st.s/12);
      K.arrow(g,fx0+4,fy0+fh/2,fx0-12*pul,fy0+fh/2,K.alpha(C.power,0.8),2,7); K.arrow(g,fx1-4,fy0+fh/2,fx1+12*pul,fy0+fh/2,K.alpha(C.power,0.8),2,7);
      focus(g,st.v,W/2,fy,W,M,C,st.v===SHALT?C.hyd:C.power);
    },
    ro:function(st){ return [[SSTR,K.nf(st.s,0)+" %"],[SSTOP,st.stop?S.yes:S.no],[SLEN,st.stop?SHALT:SGROW],[SRES,st.v]]; }
  }; }; })();

/* --- bend: sheet folded around a radius; bend allowance and setback (FAA formula) --- */
var smBend=(function(){
  var CAP=T("الثني: سماح الثني والتراجع","Bending: bend allowance and setback"), SANG=T("زاوية الثني","Bend angle"), SR=T("نصف قطر الثني","Bend radius"), ST=T("السماكة","Thickness"),
    STIGHT=T("أضيق من الحد الأدنى","Tighter than the minimum"), SBA=T("سماح الثني","Bend allowance"), SSB=T("التراجع","Setback"), SOK=T("ثني سليم","Sound bend"),
    SCRK=T("تشقق على الحافة الخارجية","Cracks on the outside of the bend"), SFLAT=T("الشكل المسطح","Flat pattern"), SNA=T("المحور المحايد","Neutral axis"), SMIN=T("الحد الأدنى من جداول المرجع","Minimum from the reference tables");
  return function(){ return {
    ctl:[{k:"a",ar:SANG,min:30,max:150,step:5,v:90,f:function(v){ return K.nf(v,0)+"°"; }},{k:"r",ar:SR,min:0.06,max:0.5,step:0.02,v:0.18,f:function(v){ return K.nf(v,2)+" in"; }},
      {k:"th",ar:ST,min:0.02,max:0.08,step:0.005,v:0.04,f:function(v){ return K.nf(v,3)+" in"; }}],
    tog:[{k:"tight",ar:STIGHT,v:false}], eq:["BA = (0.01743 × R + 0.0078 × T) × θ","setback = tan(θ/2) × (R + T)"],
    init:function(st){ st.ph=0; st.av=0; },
    calc:function(st){ st.ba=(0.01743*st.r+0.0078*st.th)*st.a; st.sb=Math.tan(st.a*DEG/2)*(st.r+st.th); st.v=st.tight?SCRK:SOK; },
    step:function(st,dt){ st.ph+=dt; st.av=ez(st.av,st.a,dt,3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, flatH=Math.max(30,M.fs*3.4), bh=H-M.pad-by-flatH, i;
      var sc=Math.min((W-2*M.pad)*0.35,bh*0.8)/1.4, R=(st.tight?0.02:st.r)*sc*1.6+2, Tt=Math.max(3,st.th*sc*2.4), L=sc*0.9, a=st.av*DEG, cx=W*0.55, cy=by+bh*0.82;
      /* the sheet: flat leg to the right, bend around (cx, cy-R), the other leg rising at angle a */
      function legPts(off){ var r=R+off, p=[], k; p.push([cx+L,cy-R+r]); p.push([cx,cy-R+r]);
        for(k=1;k<=16;k++){ var t=k/16*a; p.push([cx-Math.sin(t)*r,cy-R+Math.cos(t)*r]); }
        var e=p[p.length-1]; p.push([e[0]-Math.cos(a)*L,e[1]-Math.sin(a)*L]); return p; }
      var inner=legPts(0), outer=legPts(Tt), mid=legPts(Tt*0.45);
      g.beginPath(); g.moveTo(inner[0][0],inner[0][1]); for(i=1;i<inner.length;i++) g.lineTo(inner[i][0],inner[i][1]); for(i=outer.length-1;i>=0;i--) g.lineTo(outer[i][0],outer[i][1]); g.closePath();
      g.fillStyle=K.mix(C.panel,C.struct,0.5); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.2; g.stroke();
      /* the bend allowance arc on the neutral axis */
      line(g,mid.slice(1,18),C.accent,2.6); line(g,mid,K.alpha(C.ink,0.4),1,[3,3]);
      if(st.tight){ for(i=0;i<5;i++){ var t2=(i+0.5)/5*a, rr=R+Tt; var ox=cx-Math.sin(t2)*rr, oy=cy-R+Math.cos(t2)*rr; seg(g,ox,oy,ox-Math.sin(t2)*5,oy+Math.cos(t2)*5,C.power,1.6); } K.ping(g,cx-Math.sin(a/2)*(R+Tt),cy-R+Math.cos(a/2)*(R+Tt),7,st.ph,C.power); }
      else K.ping(g,mid[9][0],mid[9][1],6,st.ph,C.accent);
      /* setback: from the bend tangent to the mold line intersection */
      var ml=Math.tan(a/2)*(R+Tt); seg(g,cx,cy+Tt+8,cx-ml,cy+Tt+8,C.hyd,1.6); seg(g,cx,cy+Tt+4,cx,cy+Tt+12,C.hyd,1.4); seg(g,cx-ml,cy+Tt+4,cx-ml,cy+Tt+12,C.hyd,1.4);
      if(!M.ph){ K.tx(g,SSB,cx-ml/2,cy+Tt+8+M.sm,{c:C.hyd,s:M.sm}); K.tx(g,SNA,mid[mid.length-1][0]-6,mid[mid.length-1][1],{c:C.muted,s:M.sm,a:"right"}); }
      /* flat pattern: leg + BA + leg */
      var fy2=H-M.pad-flatH*0.45, fx0=M.pad+6, fx1=W-M.pad-6, tot=L*2+st.ba*sc*1.6, k2=(fx1-fx0)/Math.max(tot,1), lA=L*k2, bA=st.ba*sc*1.6*k2;
      box(g,fx0,fy2-5,fx1-fx0,10,2,K.mix(C.panel,C.struct,0.4),C.ink,1); box(g,fx1-lA-bA,fy2-5,bA,10,0,K.mix(C.panel,C.accent,0.6),C.accent,1.2);
      K.tx(g,SFLAT,fx1,fy2-M.sm-4,{c:C.muted,s:M.sm,a:"right"}); K.tx(g,SBA,fx1-lA-bA/2,fy2+M.sm+4,{c:C.accent,s:M.sm,w:600});
      focus(g,st.tight?SCRK:SBA+": "+K.nf(st.ba,3)+" in",W/2,fy,W,M,C,st.tight?C.power:C.accent);
    },
    ro:function(st){ return [[SANG,K.nf(st.a,0)+"°"],[SBA,K.nf(st.ba,3)+" in"],[SSB,K.nf(st.sb,3)+" in"],[STIGHT,st.tight?SCRK:SMIN],[LVALUES,S.ex]]; }
  }; }; })();

/* --- composite: tap test along a panel; a delamination sounds dull --- */
var smComp=(function(){
  var CAP=T("فحص النقر لقطعة مركّبة","Tap test on a composite part"), SX=T("موضع النقر","Tap position"), SDEL=T("انفصال بين الطبقات","Delamination"),
    SCLR=T("صوت حاد صافٍ","Clear, sharp sound"), SDULL=T("صوت مكتوم: انفصال محتمل","Dull sound: likely delamination"), SSND=T("الصوت","Sound"), SFND=T("ما وجدته","Finding"),
    SOK=T("طبقات ملتصقة","Layers bonded"), SMARK=T("علّم المنطقة وافحص بطريقة أدق","Mark the area and use a finer method"), SPLY=T("طبقات الألياف","Fibre plies");
  return function(){ return {
    ctl:[{k:"x",ar:SX,min:0,max:100,step:5,v:65,f:function(v){ return K.nf(v,0)+" %"; }}], tog:[{k:"del",ar:SDEL,v:true}],
    eq:[T("الطبقات الملتصقة ترنّ بصوت صافٍ، والفراغ تحت السطح صوته مكتوم","Bonded plies ring clear; a void under the surface sounds dull"),T("اختبار النقر فرز أولي بسيط، والفحص غير الإتلافي الأدق يؤكد (E034)","The tap test is a simple screen; finer NDI confirms (E034)")],
    init:function(st){ st.ph=0; st.hx=st.x; },
    calc:function(st){ st.dull=st.del&&st.x>=50&&st.x<=78; },
    step:function(st,dt){ st.ph+=dt; st.hx=ez(st.hx,st.x,dt,5); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var px0=M.pad+8, px1=W-M.pad-8, pw=px1-px0, py=by+bh*0.36, plies=5, ph2=Math.max(3,bh*0.022);
      function PX(v){ return px1-pw*v/100; }
      /* plies (section) with a gap where delaminated */
      for(i=0;i<plies;i++){ var y=py+i*(ph2+1); box(g,px0,y,pw,ph2,1,K.mix(C.panel,i%2?C.sys:C.struct,0.45),null); }
      if(st.del){ g.beginPath(); g.ellipse((PX(78)+PX(50))/2,py+3*(ph2+1)-0.5,(PX(50)-PX(78))/2*0.92,ph2*0.75,0,0,PI2); g.fillStyle=C.panel; g.fill(); g.strokeStyle=K.alpha(C.power,0.6); g.lineWidth=1; g.stroke(); }
      if(st.del){ g.save(); g.setLineDash([3,3]); box(g,PX(78),py-4,PX(50)-PX(78),plies*(ph2+1)+ph2+8,4,null,K.alpha(C.power,0.7),1.2); g.restore(); }
      if(!M.ph) K.tx(g,SPLY,px1,py-M.sm-4,{c:C.muted,s:M.sm,a:"right"});
      /* the tapping coin/hammer */
      var hx=PX(st.hx), tp=(st.ph*2.2)%1, lift=tp<0.15?(1-tp/0.15)*0:Math.min(1,(tp-0.15)/0.4)*bh*0.12, hy=py-6-lift;
      seg(g,hx+bh*0.16,hy-bh*0.12,hx,hy,K.mix(C.panel,C.ink,0.6),3); dot(g,hx,hy,5,C.fuel); ring(g,hx,hy,5,C.ink,1);
      if(tp<0.3){ var rr=(tp/0.3)*bh*0.12; g.beginPath(); g.arc(hx,py,rr+4,Math.PI*1.1,Math.PI*1.9); g.strokeStyle=K.alpha(st.dull?C.power:C.hyd,1-tp/0.3); g.lineWidth=1.6; g.stroke(); }
      /* waveform: a ringing sine (clear) or a short damped thud (dull) */
      var wy0=py+plies*(ph2+1)+ph2+18, wh=H-M.pad-wy0-4, wx0=M.pad+8, wx1=W-M.pad-8;
      if(wh>24){ box(g,wx0,wy0,wx1-wx0,wh,6,K.surf(C,0.04),C.line,1); var cyw=wy0+wh/2, pts=[], tt=(st.ph*2.2)%1;
        for(i=0;i<=120;i++){ var q=i/120, tq=q-0.02; var a=tq<0?0:st.dull?Math.exp(-tq*28)*Math.sin(tq*70):Math.exp(-tq*5)*Math.sin(tq*190); pts.push([wx1-q*(wx1-wx0),cyw-a*wh*0.42*Math.min(1,tt*4+0.15)]); }
        line(g,pts,st.dull?C.power:C.hyd,1.6); seg(g,wx0+4,cyw,wx1-4,cyw,K.alpha(C.ink,0.15),1); }
      focus(g,st.dull?SDULL:SCLR,W/2,fy,W,M,C,st.dull?C.power:C.hyd);
    },
    ro:function(st){ return [[SX,K.nf(st.x,0)+" %"],[SSND,st.dull?SDULL:SCLR],[SFND,st.dull?SMARK:SOK]]; }
  }; }; })();
LAB.sheet_metal=function(P){ P=P||{}; var t=P.topic; return t==="material"?smMat():t==="crack"?smCrack():t==="bend"?smBend():t==="composite"?smComp():smRivet(); };
/*@@/c04@@*/
/*@@c05@@*/
/* =====================================================================================================================
   corrosion_ndi — corrosion types and the galvanic cell, penetrant and eddy current, the nose gear fork. P = {topic: types|ndi|fork}
   ===================================================================================================================== */
TT([["التآكل والفحص غير الإتلافي","Corrosion and NDI"]]);

/* --- types: a galvanic cell and the forms of corrosion --- */
var cnTypes=(function(){
  var CAP=T("التآكل: الخلية الغلفانية وأشكاله","Corrosion: the galvanic cell and its forms"), SPAIR=T("المعدنان المتلامسان","Metals in contact"), STYPE=T("شكل التآكل","Form of corrosion"),
    SWAT=T("رطوبة (إلكتروليت)","Moisture (electrolyte)"), SBAR=T("عازل بين المعدنين","Insulation between the metals"), SAN=T("المصعد يتآكل","Anode (corrodes)"), SCA=T("المهبط","Cathode"),
    SRATE=T("سرعة التآكل النسبية","Relative corrosion rate"), SEL=T("إلكترونات","Electrons"), SNONE=T("لا خلية: لا تآكل غلفاني","No cell: no galvanic corrosion"), SPROT=T("العازل يقطع الخلية","The insulation breaks the cell");
  var PR=[["ألومنيوم مع فولاذ","Aluminium with steel","ألومنيوم","Aluminium","فولاذ","Steel",2],["مغنيسيوم مع ألومنيوم","Magnesium with aluminium","مغنيسيوم","Magnesium","ألومنيوم","Aluminium",3],
    ["فولاذ مع نحاس","Steel with copper","فولاذ","Steel","نحاس","Copper",2],["ألومنيوم مع ألومنيوم","Aluminium with aluminium","ألومنيوم","Aluminium","ألومنيوم","Aluminium",0]];
  var TY=[["تآكل سطحي","Surface corrosion"],["تآكل نقري","Pitting"],["تآكل غلفاني","Galvanic corrosion"],["بين الحبيبات","Intergranular"],["تآكل تقشري","Exfoliation"],["تآكل خيطي","Filiform"]];
  PR.forEach(function(p){ TT([[p[0],p[1]],[p[2],p[3]],[p[4],p[5]]]); }); TY.forEach(function(t){ TT([t]); });
  var RW=[S.none,RK.lo,RK.md,RK.hi], TL=TY.map(function(t,i){ return JP([(i+1)+" / 6",(i+1)+" / 6"],t)[0]; });
  return function(){ return {
    ctl:[{k:"pr",ar:SPAIR,min:0,max:3,step:1,v:0,f:function(v){ return PR[v|0][0]; }},{k:"ty",ar:STYPE,min:0,max:5,step:1,v:1,f:function(v){ return TL[v|0]; }}],
    tog:[{k:"wat",ar:SWAT,v:true},{k:"bar",ar:SBAR,v:false}],
    eq:[T("الخلية تحتاج: أنوداً وكاثوداً وإلكتروليتاً ومساراً معدنياً","A cell needs: anode, cathode, electrolyte and a metal path"),T("المعدن الأنشط (الأنود) هو الذي يتآكل، والمعدلات هنا نسبية","The more active metal (anode) is consumed; rates here are relative")],
    init:function(st){ st.ph=0; st.pit=0; },
    calc:function(st){ st.rate=(st.wat&&!st.bar)?PR[st.pr][6]:0; },
    step:function(st,dt){ st.ph+=dt; st.pit=st.rate>0?Math.min(1,st.pit+dt*st.rate*0.04):ez(st.pit,st.pit,dt,1); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i, p=PR[st.pr];
      /* right: the cell: anode block, cathode block, electrolyte pool, electrons over the contact */
      var cw=(W-2*M.pad)*(M.ph?0.58:0.55), cx1=W-M.pad, cx0=cx1-cw, gy=by+bh*0.62, bw=cw*0.34, bht=bh*0.3;
      var ax=cx1-bw-cw*0.08, kx=cx0+cw*0.08;
      if(st.wat){ box(g,cx0,gy+bht*0.55,cw,H-M.pad-(gy+bht*0.55),6,K.alpha(C.ctrl,0.2),K.alpha(C.ctrl,0.5),1);
        for(i=0;i<8;i++){ var f=((st.ph*0.4+i/8)%1), ix=ax-f*(ax-(kx+bw)), iy=gy+bht*0.75+Math.sin(i*2+st.ph)*bh*0.05; if(st.rate>0) dot(g,ix+bw*0.1,iy,2.2,K.alpha(C.ctrl,0.9)); } }
      box(g,ax,gy-bht*0.4,bw,bht*1.3,3,K.mix(C.panel,C.fuel,0.4),C.fuel,1.4);
      box(g,kx,gy-bht*0.4,bw,bht*1.3,3,K.mix(C.panel,C.struct,0.45),C.struct,1.4);
      /* pits eating the anode face that touches the water */
      if(st.rate>0) for(i=0;i<6;i++){ var px=ax+bw*(0.12+i*0.15), pr=2+st.pit*5*(0.5+prn(i)); g.beginPath(); g.arc(px,gy+bht*0.9,pr,Math.PI,PI2); g.fillStyle=K.alpha(C.ink,0.18); g.fill(); dot(g,px,gy+bht*0.9-pr-2,1.6,K.alpha(C.ink,0.8)); }
      /* metal path on top (the fastener/contact), electrons anode → cathode */
      var path=[[ax+bw*0.5,gy-bht*0.4],[ax+bw*0.5,gy-bht*0.95],[kx+bw*0.5,gy-bht*0.95],[kx+bw*0.5,gy-bht*0.4]];
      line(g,path,st.bar?K.alpha(C.ink,0.3):C.ink,2.2,st.bar?[4,4]:null);
      if(st.rate>0) K.flow(g,path,st.ph,C.accent,2.6,{dash:3,gap:9,v:30});
      if(st.bar){ box(g,(ax+kx+bw)/2-6,gy-bht*1.05,12,bht*0.2,2,C.hyd,null); }
      K.tx(g,p[2],ax+bw/2,gy+bht*0.25,{c:C.ink,s:M.sm,w:700,mw:bw-4}); K.tx(g,p[4],kx+bw/2,gy+bht*0.25,{c:C.ink,s:M.sm,w:700,mw:bw-4});
      if(st.rate>0){ K.plate(g,SAN,ax+bw/2,gy-bht*0.4-M.sm*0.2-bht*0.75,C,{s:M.sm,line:C.fuel,c:C.fuel,box:[cx0,cx1]}); if(!M.ph) K.tx(g,SEL,(ax+kx+bw)/2,gy-bht*0.95-M.sm,{c:C.accent,s:M.sm}); }
      /* left: the selected form, in section */
      var lx0=M.pad, lx1=cx0-10, lw=lx1-lx0, sy=by+bh*0.38, sh=bh*0.38;
      if(lw>70){ box(g,lx0,by,lw,bh,8,K.surf(C,0.03),C.line,1); K.tx(g,TY[st.ty][0],lx0+lw/2,by+M.sm+4,{c:C.accent,s:M.sm,w:700,mw:lw-8});
        box(g,lx0+6,sy,lw-12,sh,2,K.mix(C.panel,C.struct,0.45),null); var gr=(st.ph*0.15)%1;
        if(st.ty===0){ for(i=0;i<22;i++){ var xx=lx0+8+i*(lw-16)/22; dot(g,xx,sy+1+prn(i)*2,1.5+prn(i+3)*1.5,K.alpha(C.ink,0.7)); } }
        else if(st.ty===1){ for(i=0;i<4;i++){ var px2=lx0+lw*(0.2+i*0.2), d=sh*(0.15+0.25*prn(i+7))*(0.7+0.3*Math.sin(st.ph*0.6+i)); g.beginPath(); g.ellipse(px2,sy+d/2+1,d*0.3,d/2,0,0,PI2); g.fillStyle=K.mix(C.panel,C.bg,0.5); g.fill(); g.strokeStyle=K.alpha(C.ink,0.4); g.lineWidth=1; g.stroke(); dot(g,px2,sy-2,2,K.alpha(C.ink,0.85)); } }
        else if(st.ty===2){ var fx=lx0+lw/2; box(g,fx-6,sy-8,12,sh+8,2,K.mix(C.panel,C.ink,0.5),C.ink,1); for(i=0;i<2;i++){ g.beginPath(); g.ellipse(fx+(i?10:-10),sy+sh*0.25,5+3*Math.sin(st.ph),sh*0.2,0,0,PI2); g.fillStyle=K.alpha(C.panel,0.95); g.fill(); } }
        else if(st.ty===3){ g.save(); g.strokeStyle=K.alpha(C.ink,0.25); g.lineWidth=1; for(i=0;i<9;i++){ var gx=lx0+10+i*(lw-20)/9; g.beginPath(); g.moveTo(gx,sy); g.lineTo(gx+6,sy+sh*0.5); g.lineTo(gx-3,sy+sh); g.stroke(); } g.restore();
          var dep=sh*(0.3+0.6*gr), x3=lx0+lw*0.45; line(g,[[x3,sy],[x3+6,sy+Math.min(dep,sh*0.5)],[x3-3,sy+dep]],C.power,2); }
        else if(st.ty===4){ for(i=0;i<5;i++){ var ly=sy+i*sh/5, lift=(i<3?(3-i)*3:0)*(0.6+0.4*Math.sin(st.ph+i)); g.beginPath(); g.moveTo(lx0+6,ly); g.lineTo(lx1-30,ly); g.quadraticCurveTo(lx1-14,ly-lift,lx1-6,ly-lift*1.6); g.strokeStyle=K.alpha(C.ink,0.5); g.lineWidth=1.4; g.stroke(); } }
        else { box(g,lx0+6,sy-4,lw-12,4,1,K.alpha(C.sys,0.6),null); for(i=0;i<3;i++){ var w2=[]; for(var q=0;q<=14;q++){ var tq=q/14*Math.min(1,0.3+gr); w2.push([lx0+12+tq*(lw-24),sy-2+Math.sin(tq*12+i*2)*3+i*0]); } line(g,w2,K.alpha(C.ink,0.75),1.4); } }
      }
      focus(g,st.rate>0?SAN+" · "+p[2]:st.bar&&st.wat&&PR[st.pr][6]>0?SPROT:SNONE,W/2,fy,W,M,C,st.rate>0?C.power:C.hyd);
    },
    ro:function(st){ var p=PR[st.pr]; return [[SPAIR,p[0]],[SAN,p[6]?p[2]:S.none],[SCA,p[6]?p[4]:S.none],[SRATE,RW[st.rate]],[STYPE,TY[st.ty][0]]]; }
  }; }; })();

/* --- ndi: penetrant steps and an eddy-current probe --- */
var cnNdi=(function(){
  var CAP=T("السائل النافذ والتيارات الدوامية","Dye penetrant and eddy current"), SSTEP=T("خطوة السائل النافذ","Penetrant step"), SX=T("موضع المجس","Probe position"), SCRK=T("شق سطحي","Surface crack"),
    SIND=T("إشارة","Indication"), SNOIND=T("لا إشارة","No indication"), SEDDY=T("التيارات الدوامية","Eddy current"), SPEN=T("السائل النافذ","Dye penetrant"),
    SSIG=T("الإشارة ليست عيباً بعد: يقيّمها مؤهل","An indication is not yet a defect: a qualified person evaluates it");
  var STP=[["تنظيف","Clean"],["ضع السائل النافذ","Apply penetrant"],["مدة الانتظار","Dwell time"],["إزالة الزائد","Remove the excess"],["المُظهِر","Apply developer"],["قراءة الإشارة","Read the indication"]];
  STP.forEach(function(s){ TT([s]); }); var SL=STP.map(function(s,i){ return JP([(i+1)+" / 6",(i+1)+" / 6"],s)[0]; });
  return function(){ return {
    ctl:[{k:"s",ar:SSTEP,min:0,max:5,step:1,v:5,f:function(v){ return SL[v|0]; }},{k:"x",ar:SX,min:0,max:100,step:5,v:40,f:function(v){ return K.nf(v,0)+" %"; }}],
    tog:[{k:"crk",ar:SCRK,v:true}], eq:[T("السائل النافذ: الشقوق المفتوحة على السطح فقط","Penetrant: only cracks open to the surface"),T("التيار الدوّامي: المعادن الموصلة، وشقوق السطح وما تحته مباشرة","Eddy current: conductive metals, surface and near-surface cracks")],
    init:function(st){ st.ph=0; st.xv=st.x; st.sv=st.s; },
    calc:function(st){ st.hit=st.crk&&Math.abs(st.x-62)<=8; st.pind=st.crk&&st.s>=4; },
    step:function(st,dt){ st.ph+=dt; st.xv=ez(st.xv,st.x,dt,4); st.sv=ez(st.sv,st.s,dt,3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      /* right half: penetrant, a section across the crack */
      var pw=(W-2*M.pad-10)/2, px1=W-M.pad, px0=px1-pw, sy=by+bh*0.45, cxk=px0+pw/2, dp=bh*0.3;
      box(g,px0,by,pw,bh,8,K.surf(C,0.03),C.line,1); K.tx(g,SPEN,px1-8,by+M.sm+2,{c:C.muted,s:M.sm,a:"right"});
      box(g,px0+8,sy,pw-16,bh*0.45,2,K.mix(C.panel,C.struct,0.45),null);
      if(st.crk){ g.beginPath(); g.moveTo(cxk-4,sy); g.lineTo(cxk+1,sy+dp); g.lineTo(cxk+4,sy); g.closePath(); g.fillStyle=C.panel; g.fill(); }
      var s=st.sv, red=K.alpha(C.power,0.85);
      if(s<0.5){ for(i=0;i<7;i++) dot(g,px0+14+i*(pw-28)/6,sy-2-prn(i)*3,2+prn(i+2)*2,K.alpha(C.fuel,0.8*(1-s*2))); }
      if(s>=0.5&&s<3.5){ var lay=s<2.5?1:cl(3.5-s,0,1); box(g,px0+8,sy-5,pw-16,5*lay,1,K.alpha(C.power,0.7*lay),null);
        if(st.crk){ var fill=cl((s-0.8)/1.7,0,1)*(0.85+0.15*Math.sin(st.ph*3)); g.beginPath(); g.moveTo(cxk-4,sy); g.lineTo(cxk-4+(5*fill),sy+dp*fill); g.lineTo(cxk+4-3*fill,sy); g.closePath(); g.fillStyle=red; g.fill(); } }
      if(s>=2.5&&st.crk){ g.beginPath(); g.moveTo(cxk-3,sy); g.lineTo(cxk+1,sy+dp*0.95); g.lineTo(cxk+3,sy); g.closePath(); g.fillStyle=red; g.fill(); }
      if(s>=3.5){ var dv=cl(s-3.5,0,1); box(g,px0+8,sy-6,pw-16,6,1,K.alpha(C.ink,0.85*dv),null);
        if(s>=4.5&&st.crk){ var bl=(0.6+0.4*Math.sin(st.ph*2))*Math.min(1,s-4.5+0.4); g.beginPath(); g.ellipse(cxk,sy-3,6+bl*14,4+bl*2,0,0,PI2); g.fillStyle=K.alpha(C.power,0.75); g.fill(); K.ping(g,cxk,sy-12,7,st.ph,C.power); } }
      K.tx(g,STP[st.s][0],cxk,by+bh-M.sm,{c:C.ink,s:M.sm,w:600,mw:pw-8});
      /* left half: eddy current scan and its trace */
      var ex0=M.pad, ex1=ex0+pw, ey=by+bh*0.36;
      box(g,ex0,by,pw,bh,8,K.surf(C,0.03),C.line,1); K.tx(g,SEDDY,ex1-8,by+M.sm+2,{c:C.muted,s:M.sm,a:"right"});
      function EX(v){ return ex1-10-(pw-20)*v/100; }
      box(g,ex0+8,ey-bh*0.08,pw-16,bh*0.16,3,K.mix(C.panel,C.struct,0.4),null);
      if(st.crk) seg(g,EX(62),ey-bh*0.07,EX(61),ey+bh*0.07,C.ink,1.6);
      var xp=st.xv+Math.sin(st.ph*3)*2, prx=EX(xp);
      for(i=0;i<3;i++){ g.beginPath(); g.ellipse(prx,ey,6+i*4,3+i*2,0,0,PI2); g.strokeStyle=K.alpha(C.ctrl,0.8-i*0.25); g.lineWidth=1.2; g.stroke(); }
      box(g,prx-4,ey-bh*0.22,8,bh*0.14,3,K.mix(C.panel,C.ctrl,0.5),C.ctrl,1.2);
      var ty0=ey+bh*0.16, th=by+bh-ty0-M.sm*1.6, tc=ty0+th*0.6, pts=[];
      for(i=0;i<=80;i++){ var v=i/80*100, d=v-62, a=st.crk?Math.exp(-d*d/18):0; pts.push([EX(v),tc-a*th*0.55-Math.sin(i*1.7+st.ph*4)*1.2]); }
      line(g,pts,C.ctrl,1.6); seg(g,prx,ty0,prx,ty0+th,K.alpha(C.accent,0.8),1.4,[3,3]);
      var cur=pts[Math.round(cl(xp,0,100)/100*80)]; dot(g,cur[0],cur[1],3.2,st.hit?C.power:C.accent);
      focus(g,(st.hit||st.pind)?SIND:SNOIND,W/2,fy,W,M,C,(st.hit||st.pind)?C.power:C.hyd);
    },
    ro:function(st){ return [[SSTEP,STP[st.s][0]],[SPEN,st.pind?SIND:SNOIND],[SEDDY,st.hit?SIND:SNOIND],[LREMIND,SSIG]]; }
  }; }; })();

/* --- fork: nose gear fork hot spots --- */
var cnFork=(function(){
  var CAP=T("شوكة العجلة الأمامية: أين تبدأ الشقوق","Nose gear fork: where cracks start"), SSPOT=T("الموضع","Spot"), SPEN=T("فحص بالسائل النافذ","Dye penetrant check"),
    SCRK=T("شق عند ثقب المحور","Crack at the axle hole"), SWHY=T("السبب","Why"), SFND=T("ما تراه","What you see"), SACT=T("الإجراء","Action"),
    SCLEAN=T("نظّف أولاً: الطين يخفي الشقوق","Clean first: dirt hides cracks"), SLINE=T("خط صدأ رفيع: يحتاج فحصاً غير إتلافي","Thin rust line: needs NDI"), SIND=T("إشارة واضحة","Clear indication"),
    SREPL=T("يُستبدل بقطعة معتمدة: لا لحام ولا جلخ","Replace with an approved part: no welding, no grinding"), SREC=T("سجّل وأبلغ","Record and report"), SNONE=T("لا شيء ظاهر","Nothing visible"),
    SVL=T("حمل رأسي","Vertical load"), SSL=T("حمل جانبي","Side load"), SRL=T("حمل متكرر","Repeated load");
  var SP=[["ثقوب المحور","Axle holes","تركيز إجهاد حول الثقب","Stress concentrates round the hole"],["عروات ذراع منع الدوران","Torque link lugs","حمل التوجيه والانعطاف","Steering and turning loads"],
    ["انتقال المقطع","Section change","من سميك إلى رقيق","From thick to thin"],["الحواف","Edges","خدوش وتآكل","Nicks and corrosion"]];
  SP.forEach(function(p){ TT([[p[0],p[1]],[p[2],p[3]]]); }); var SL=SP.map(function(p,i){ return JP([(i+1)+" / 4",(i+1)+" / 4"],[p[0],p[1]])[0]; });
  return function(){ return {
    ctl:[{k:"sp",ar:SSPOT,min:0,max:3,step:1,v:0,f:function(v){ return SL[v|0]; }}], tog:[{k:"crk",ar:SCRK,v:true},{k:"pen",ar:SPEN,v:false}],
    eq:[T("الأحمال المتكررة تنمّي شقوق الكلال من مواضع تركّز الإجهاد","Repeated loads grow fatigue cracks from stress concentrations"),T("لا تُعرض هنا فترات فحص ولا حدود للشقوق","No inspection intervals or crack limits are shown here")],
    init:function(st){ st.ph=0; st.lx=0; st.ly=0; },
    calc:function(st){ st.found=st.crk&&st.sp===0; st.f=!st.found?SNONE:st.pen?SIND:SLINE; },
    step:function(st,dt){ st.ph+=dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var bt0=M.ph?0:M.sm+14; by+=bt0; bh-=bt0; var cx=M.ph?W*0.5:W*0.6, u=Math.max(4,Math.min(bh/21,W/40)), tY=by+u*0.3, cY=by+bh*0.7, wr=u*4.6;
      /* strut tube, torque link lugs, fork arms around the wheel */
      box(g,cx-u*1.3,tY,u*2.6,u*7,2,K.mix(C.panel,C.ink,0.4),C.ink,1.2);
      box(g,cx-u*1.8,tY+u*7,u*3.6,u*2.2,3,K.mix(C.panel,C.struct,0.55),C.ink,1.2);
      var lugY=tY+u*7.6; dot(g,cx+u*2.6,lugY,u*0.8,K.mix(C.panel,C.struct,0.6)); ring(g,cx+u*2.6,lugY,u*0.8,C.ink,1.2); seg(g,cx+u*1.8,lugY,cx+u*2.2,lugY,C.ink,2);
      var wa=st.ph*1.2; g.save(); g.translate(cx,cY); dot(g,0,0,wr,K.mix(C.panel,C.ink,0.18)); ring(g,0,0,wr,C.ink,2); ring(g,0,0,wr*0.55,K.alpha(C.ink,0.5),1.2);
      for(i=0;i<5;i++){ var a=wa+i*PI2/5; seg(g,Math.cos(a)*wr*0.2,Math.sin(a)*wr*0.2,Math.cos(a)*wr*0.5,Math.sin(a)*wr*0.5,K.alpha(C.ink,0.4),1.4); } g.restore();
      [-1,1].forEach(function(sd){ g.beginPath(); g.moveTo(cx+sd*u*1.6,tY+u*9.2); g.lineTo(cx+sd*(wr+u*1.2),tY+u*10.5); g.lineTo(cx+sd*(wr+u*1.2),cY); g.lineTo(cx+sd*(wr+u*0.3),cY+u*0.8); g.lineTo(cx+sd*(wr+u*0.3),tY+u*11.2); g.lineTo(cx+sd*u*1.2,tY+u*10.2); g.closePath();
        g.fillStyle=K.mix(C.panel,C.struct,0.55); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.2; g.stroke(); dot(g,cx+sd*(wr+u*0.75),cY,u*0.55,C.panel); ring(g,cx+sd*(wr+u*0.75),cY,u*0.55,C.ink,1.2); });
      seg(g,cx-wr-u*0.8,cY,cx+wr+u*0.8,cY,K.alpha(C.ink,0.5),1.6);
      /* the hot spots, the lens on the chosen one */
      var SPXY=[[cx+wr+u*0.75,cY],[cx+u*2.6,lugY],[cx+(wr+u*0.7),tY+u*10.6],[cx-(wr+u*1.2),cY-u*3]];
      for(i=0;i<4;i++){ var on=i===st.sp; ring(g,SPXY[i][0],SPXY[i][1],on?u*1.4:u*0.9,on?C.accent:K.alpha(C.ink,0.35),on?2:1.2); if(!M.ph||on) K.tx(g,K.nf(i+1,0),SPXY[i][0]+u*1.9,SPXY[i][1]-u*1.1,{c:on?C.accent:C.muted,s:M.sm,w:700,m:true}); }
      var tg=SPXY[st.sp]; st.lx=st.lx?st.lx+(tg[0]-st.lx)*0.12:tg[0]; st.ly=st.ly?st.ly+(tg[1]-st.ly)*0.12:tg[1];
      K.torch(g,W-M.pad-u*2,by+bh*0.2,st.lx,st.ly,u*1.4,C,0.8+0.2*Math.sin(st.ph*3));
      if(st.crk){ var cxa=SPXY[0][0], cya=SPXY[0][1]; seg(g,cxa+u*0.5,cya-u*0.3,cxa+u*1.3,cya-u*1.1,st.pen?C.power:K.mix(C.fuel,C.ink,0.3),st.pen?2.4:1.4);
        if(st.pen&&st.sp===0){ g.beginPath(); g.ellipse(cxa+u*0.9,cya-u*0.7,u*0.9,u*0.4,-0.8,0,PI2); g.fillStyle=K.alpha(C.power,0.4+0.2*Math.sin(st.ph*3)); g.fill(); } }
      if(st.found) K.ping(g,SPXY[0][0]+u*0.9,SPXY[0][1]-u*0.7,u*1.2,st.ph,C.power);
      /* the three loads */
      if(!M.ph){ var lx=M.pad+4, ly=by+bh*0.25, pul=0.5+0.5*Math.sin(st.ph*4);
        K.arrow(g,lx+u*2,ly,lx+u*2,ly+u*3,C.ctrl,2,7); K.tx(g,SVL,lx+u*3.4,ly+u*1.5,{c:C.muted,s:M.sm,a:"left"});
        K.arrow(g,lx,ly+u*5.5,lx+u*3.5,ly+u*5.5,C.ctrl,2,7); K.tx(g,SSL,lx+u*4.2,ly+u*5.5,{c:C.muted,s:M.sm,a:"left"});
        for(i=0;i<3;i++) seg(g,lx+u*(0.5+i*1.2),ly+u*8.5-pul*u*0.8*(i%2?1:-1),lx+u*(1.1+i*1.2),ly+u*8.5+pul*u*0.8*(i%2?1:-1),C.ctrl,1.6); K.tx(g,SRL,lx+u*4.2,ly+u*8.5,{c:C.muted,s:M.sm,a:"left"}); }
      focus(g,SP[st.sp][0],W/2,fy,W,M,C,st.found?C.power:C.accent);
      if(!M.ph) sub(g,st.found?st.f:SP[st.sp][2],W/2,fy+(M.fs+12)/2+(M.sm+10)/2+2,W,M,C,st.found?C.power:null);
    },
    ro:function(st){ return [[SSPOT,SP[st.sp][0]],[SWHY,SP[st.sp][2]],[SFND,st.f],[SACT,st.found?SREPL:SCLEAN],[LTHEN,SREC]]; }
  }; }; })();
LAB.corrosion_ndi=function(P){ P=P||{}; var t=P.topic; return t==="ndi"?cnNdi():t==="fork"?cnFork():cnTypes(); };
/*@@/c05@@*/
/*@@c06@@*/
/* =====================================================================================================================
   structure — the fuselage as a beam, the wing, the strut. P = {topic: monocoque|wing|strut}. Load factor limits are verified facts.
   ===================================================================================================================== */
TT([["الهيكل والأحمال","Structure and loads"]]);
var STR={ n:T("معامل الحمل","Load factor"), cat:T("حدود فئة المنفعة","Utility category limits"), lim:T("حد الفئة","Category limit"), ok:S.ok, over:S.over,
  ten:T("شد","Tension"), com:T("ضغط","Compression"), nor:T("الفئة العادية","Normal category"), uti:T("فئة المنفعة","Utility category"), rel:S.rel };
function ftX(key){ var v=K.num(key); if(v==null) return null; var t=String(v), i=t.indexOf("."); return K.ft(key,i<0?0:Math.min(3,t.length-i-1)); }
function nLim(){ var a=K.num("load.normal_neg_flaps_up"), b=K.num("load.normal_pos_flaps_up"), c=K.num("load.utility_neg_flaps_up"), d=K.num("load.utility_pos_flaps_up");
  var lo=Math.min(a==null?0:a,c==null?0:c), hi=Math.max(b==null?0:b,d==null?0:d), ok=a!=null&&b!=null;
  if(!ok){ lo=-1; hi=3; } return {nn:a,np:b,un:c,up:d,lo:Math.floor(lo*10)/10,hi:Math.ceil(hi*10)/10,ok:ok}; }
function nCtl(L){ return {k:"n",ar:STR.n,min:L.lo,max:L.hi,step:0.1,v:Math.min(L.hi,2),f:function(v){ return L.ok?K.nf(v,1)+" g":K.nf(v,1)+" · "+STR.rel; }}; }
function nState(st,L){ var lo=st.cat?L.un:L.nn, hi=st.cat?L.up:L.np; st.lo=lo; st.hi=hi; st.over=lo!=null&&hi!=null&&(st.n>hi+1e-9||st.n<lo-1e-9); }
/* a load-factor strip: the slider range, the two category limit sets, the current value */
function nStrip(g,x0,x1,y,st,L,C,M){ var w=x1-x0; function X(v){ return x1-w*(v-L.lo)/(L.hi-L.lo); }
  box(g,x0,y-4,w,8,4,K.surf(C,0.08),C.line,1);
  if(L.ok){ var lo=st.cat?L.un:L.nn, hi=st.cat?L.up:L.np; box(g,X(hi),y-4,X(lo)-X(hi),8,4,K.mix(C.panel,C.hyd,0.45),null);
    [[L.nn,!st.cat],[L.np,!st.cat],[L.un,st.cat],[L.up,st.cat]].forEach(function(q){ if(q[0]==null) return; seg(g,X(q[0]),y-8,X(q[0]),y+8,q[1]?C.ink:K.alpha(C.ink,0.3),q[1]?2:1); });
    K.tx(g,ftX(st.cat?"load.utility_pos_flaps_up":"load.normal_pos_flaps_up"),X(hi),y+M.sm+6,{c:C.muted,s:M.sm,m:true});
    K.tx(g,ftX(st.cat?"load.utility_neg_flaps_up":"load.normal_neg_flaps_up"),X(lo),y+M.sm+6,{c:C.muted,s:M.sm,m:true});
    K.tx(g,st.cat?STR.uti:STR.nor,(X(hi)+X(lo))/2,y+M.sm+6,{c:K.mix(C.muted,C.hyd,0.5),s:M.sm}); }
  seg(g,X(0),y-6,X(0),y+6,K.alpha(C.ink,0.5),1); var nx=X(cl(st.nv,L.lo,L.hi)); g.beginPath(); g.moveTo(nx,y-6); g.lineTo(nx-6,y-14); g.lineTo(nx+6,y-14); g.closePath(); g.fillStyle=st.over?C.power:C.accent; g.fill(); }

/* --- monocoque: the fuselage as a beam hung on the wing (nose left, tail right) --- */
var stMono=(function(){
  var CAP=T("الهيكل شبه الأحادي القشرة كعارضة","The semi-monocoque fuselage as a beam"), SSTR=T("المقويات الطولية تعمل","Stringers carrying load"), STOR=T("عزم الالتواء","Torsion"),
    STOP=T("القشرة العليا","Upper skin"), SBOT=T("القشرة السفلى","Lower skin"), SBUCK=T("انبعاج القشرة تحت الضغط","Skin buckles in compression"), SSHEAR=T("تدفق القص","Shear flow"),
    SSHARE=T("القشرة والحواجز والمقويات تتقاسم الحمل","Skin, bulkheads and stringers share the load"), SBH=T("حاجز ومقويات","Bulkhead and stringers"),
    SENG=T("وزن المحرك","Engine weight"), STL=T("حمل الذيل","Tail load"), SWL=T("الجناح يحمل الجسم","The wing carries the fuselage");
  return function(){ var L=nLim(); return {
    ctl:[nCtl(L),{k:"tor",ar:STOR,min:-100,max:100,step:10,v:0,f:function(v){ return K.nf(v,0)+" %"; }}], tog:[{k:"cat",ar:STR.cat,v:false},{k:"stg",ar:SSTR,v:true}],
    eq:[T("معامل حمل موجب: الجسم معلّق بالجناح، فجلده العلوي في شدّ والسفلي في انضغاط","Positive load factor: the fuselage hangs on the wing, upper skin in tension, lower in compression"),T("الحدود: معاملات الحمل المؤكدة للفئة (القلابات مرفوعة)","Limits: verified load factors of the category (flaps up)")],
    init:function(st){ st.ph=0; st.nv=st.n; st.tv=0; },
    calc:function(st){ nState(st,L); st.buck=!st.stg&&Math.abs(st.n)>1.5; },
    step:function(st,dt){ st.ph+=dt; st.nv=ez(st.nv,st.n,dt,4); st.tv=ez(st.tv,st.tor,dt,4); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, stripH=M.sm*2+22, bh=H-M.pad-by-stripH, i, j;
      var insW=M.ph?0:Math.min(W*0.22,150), x0=M.pad+10, x1=W-M.pad-insW-(insW?16:10), len=x1-x0, hgt=Math.min(bh*0.36,len*0.17), cy=by+bh*0.56, xs=x0+len*0.33;
      var nn=st.nv+Math.sin(st.ph*2.2)*0.05, kk=nn/Math.max(1,L.hi)*hgt*0.42;
      function dAt(x){ var d=x<xs?(xs-x)/(xs-x0):(x-xs)/(x1-xs); return kk*d*d; }
      function hAt(x){ var q=(x-x0)/len; if(q<0.06) return hgt*(0.72+0.28*q/0.06); return q<0.45?hgt:hgt*(1-(q-0.45)/0.55*0.7); }
      function tY(x){ return cy+dAt(x)-hAt(x)/2; } function bY(x){ return cy+dAt(x)+hAt(x)/2; }
      var N=36, T0=[], B0=[]; for(i=0;i<=N;i++){ var x=x0+len*i/N; T0.push([x,tY(x)]); B0.push([x,bY(x)]); }
      /* fin and the propeller line for recognition */
      var fx0=x1-len*0.1; g.beginPath(); g.moveTo(fx0,tY(fx0)); g.lineTo(x1-len*0.03,tY(fx0)-hgt*0.75); g.lineTo(x1,tY(fx0)-hgt*0.75); g.lineTo(x1,tY(x1)); g.closePath(); g.fillStyle=K.mix(C.panel,C.struct,0.16); g.fill(); g.strokeStyle=K.alpha(C.ink,0.35); g.lineWidth=1; g.stroke();
      seg(g,x0-5,cy+dAt(x0)-hgt*0.62,x0-5,cy+dAt(x0)+hgt*0.62,K.alpha(C.ink,0.35),2);
      g.beginPath(); g.moveTo(T0[0][0],T0[0][1]); for(i=1;i<=N;i++) g.lineTo(T0[i][0],T0[i][1]); for(i=N;i>=0;i--) g.lineTo(B0[i][0],B0[i][1]); g.closePath();
      g.fillStyle=K.mix(C.panel,C.struct,st.over?0.1:0.22); g.fill(); if(st.over){ g.fillStyle=K.alpha(C.power,0.12+0.08*Math.sin(st.ph*6)); g.fill(); }
      for(i=1;i<12;i++){ var bx=x0+len*i/12; seg(g,bx,tY(bx),bx,bY(bx),K.alpha(C.ink,0.28),1.2); }
      if(st.stg) for(i=1;i<4;i++){ var pts=[]; for(j=0;j<=N;j++){ var xx=x0+len*j/N; pts.push([xx,tY(xx)+hAt(xx)*i/4]); } line(g,pts,K.alpha(C.ink,0.2),1); }
      var pos=nn>=0, topC=pos?C.ctrl:C.power, botC=pos?C.power:C.ctrl, inten=cl(Math.abs(nn)/3,0.2,1);
      line(g,T0,K.mix(C.panel,topC,0.35+0.6*inten),3.4); line(g,B0,K.mix(C.panel,botC,0.35+0.6*inten),3.4);
      if(st.buck){ var wv=[]; for(i=0;i<=48;i++){ var q=i/48, xb=x0+len*(0.12+q*0.7), e=Math.sin(q*Math.PI); wv.push([xb,(pos?bY(xb):tY(xb))+Math.sin(q*44-st.ph*3)*3*e]); } line(g,wv,C.power,1.8); }
      /* the wing on top at the support, lift up; engine weight at the nose, tail load at the tail */
      var wx0=xs-len*0.07, wx1=xs+len*0.07, wyy=tY(xs)-5; box(g,wx0,wyy-7,wx1-wx0,7,3,K.mix(C.panel,C.struct,0.55),C.ink,1);
      var sg=pos?1:-1, pul=1+0.1*Math.sin(st.ph*4), aL=Math.min(hgt*0.6,bh*0.15,(Math.abs(nn)*7+8))*pul;
      K.arrow(g,xs,wyy-8,xs,wyy-8-sg*aL*1.4,C.hyd,2.6,9);
      var ex=x0+len*0.05, tx2=x1-len*0.05; K.arrow(g,ex,bY(ex)+2,ex,bY(ex)+2+sg*aL,C.accent,2.2,8); K.arrow(g,tx2,bY(tx2)+2,tx2,bY(tx2)+2+sg*aL*0.6,C.accent,2.2,8);
      if(!M.ph){ K.tx(g,SENG,ex,bY(ex)+aL+M.sm+6,{c:C.accent,s:M.sm,a:"left"}); K.tx(g,STL,tx2,bY(tx2)+aL*0.6+M.sm+6,{c:C.accent,s:M.sm,a:"right"}); K.tx(g,SWL,xs+10,wyy-aL*0.9,{c:C.hyd,s:M.sm,a:"left"}); }
      var lx=x0+len*0.6; K.tx(g,STOP+": "+(pos?STR.ten:STR.com),lx,Math.min(tY(lx),tY(lx-len*0.12))-M.sm*1.2,{c:topC,s:M.sm,w:600});
      K.tx(g,SBOT+": "+(pos?STR.com:STR.ten),lx,Math.max(bY(lx),bY(lx-len*0.12))+M.sm*1.2,{c:botC,s:M.sm,w:600});
      /* inset: cross-section with stringers and the shear flow from torsion */
      if(insW>0){ var ix0=W-M.pad-insW, icx=ix0+insW/2, icy=by+bh*0.48, ir=Math.min(insW*0.34,bh*0.32);
        box(g,ix0,by,insW,bh,8,K.surf(C,0.03),C.line,1); g.beginPath(); g.ellipse(icx,icy,ir*0.82,ir,0,0,PI2); g.strokeStyle=C.ink; g.lineWidth=3; g.stroke();
        if(st.stg) for(i=0;i<14;i++){ var a=i/14*PI2; dot(g,icx+Math.cos(a)*ir*0.82*0.9,icy+Math.sin(a)*ir*0.9,2.4,C.ink); }
        if(Math.abs(st.tv)>2){ var dir=st.tv>0?1:-1, sp=st.ph*dir*(0.4+Math.abs(st.tv)/80); for(i=0;i<6;i++){ var a2=sp+i/6*PI2, a3=a2+dir*0.4; K.arrow(g,icx+Math.cos(a2)*ir*0.82*1.16,icy+Math.sin(a2)*ir*1.16,icx+Math.cos(a3)*ir*0.82*1.16,icy+Math.sin(a3)*ir*1.16,C.sys,1.8,6); } }
        K.tx(g,Math.abs(st.tv)>2?SSHEAR:SBH,icx,by+bh-M.sm,{c:Math.abs(st.tv)>2?C.sys:C.muted,s:M.sm,mw:insW-8}); }
      nStrip(g,M.pad+8,W-M.pad-8,H-M.pad-stripH+12,st,L,C,M);
      focus(g,st.over?STR.over:st.buck?SBUCK:SSHARE,W/2,fy,W,M,C,st.over||st.buck?C.power:C.accent);
    },
    ro:function(st){ var r=[[STR.n,L.ok?K.nf(st.n,1)+" g":K.nf(st.n,1)],[STR.lim,st.over?STR.over:STR.ok],[STOP,st.n>=0?STR.ten:STR.com],[SBOT,st.n>=0?STR.com:STR.ten]];
      r.push([SSHEAR,Math.abs(st.tor)>0?K.nf(Math.abs(st.tor),0)+" %":S.none]); return r; }
  }; }; })();

/* --- wing: lift along the span, the strut point, bending moment; spars, ribs and the torsion box (root right, tip left) --- */
var stWing=(function(){
  var CAP=T("الجناح المدعوم: الرفع والانحناء","The strut-braced wing: lift and bending"), SFUEL=T("وقود في الجناح","Fuel in the wing"), SSH=T("صندوق الالتواء: تدفق القص","Torsion box: shear flow"),
    SBM=T("الانحناء عند الدعامة","Bending at the strut"), SMAX=T("أكبر انحناء","Largest bending"), SATS=T("عند نقطة الدعامة","At the strut point"), SREL=T("الوقود يخفف الانحناء","Fuel relieves the bending"),
    SFS=T("العارضة الأمامية","Front spar"), SRS=T("العارضة الخلفية","Rear spar"), SLIFT=T("الرفع","Lift"), SRIB=T("الأضلاع تحفظ الشكل","Ribs keep the shape"), SPCT=T("نسبي إلى 1 g","Relative to 1 g"),
    SMD=T("عزم الانحناء على طول الجناح","Bending moment along the wing"), SROOT=T("الجذر: مفصل","Root: pinned");
  function mom(q,sp){ return q<sp?q/sp:Math.pow((1-q)/(1-sp),2); }
  return function(){ var L=nLim(); return {
    ctl:[nCtl(L)], tog:[{k:"fuel",ar:SFUEL,v:true},{k:"shr",ar:SSH,v:false},{k:"cat",ar:STR.cat,v:false}],
    eq:[T("الدعامة تجعل الجناح عارضة على مسندين: أقصى انحناء عند نقطة الدعامة","The strut turns the wing into a beam on two supports: bending peaks at the strut point"),T("عزم الجزء الخارجي: M = w × L² ÷ 2 (نسبي)","Outboard part: M = w × L² ÷ 2 (relative)")],
    init:function(st){ st.ph=0; st.nv=st.n; },
    calc:function(st){ nState(st,L); st.bm=Math.abs(st.n)*(st.fuel?0.82:1); },
    step:function(st,dt){ st.ph+=dt; st.nv=ez(st.nv,st.n,dt,4); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, stripH=M.sm*2+22, bh=H-M.pad-by-stripH, i;
      var secW=st.shr&&!M.ph?Math.min(W*0.28,180):0, rx=W-M.pad-8, fbw=Math.max(12,W*0.02), wr=rx-fbw, tx=M.pad+secW+(secW?14:6), span=wr-tx, sp=0.55;
      var wy=by+bh*0.3, n=st.nv+Math.sin(st.ph*2.5)*0.05, rel=st.fuel?0.82:1, sc=Math.abs(n)/Math.max(1,L.hi);
      /* fuselage side at the root */
      box(g,wr,wy-bh*0.1,fbw,bh*0.44,5,K.mix(C.panel,C.struct,0.4),C.ink,1);
      var defl=function(q){ var a=q<=sp?0.15*q/sp:0.15+(q-sp)/(1-sp)*0.85; return -n/Math.max(1,L.hi)*a*a*bh*0.16*rel; };
      var pts=[]; for(i=0;i<=40;i++){ var q=i/40; pts.push([wr-q*span,wy+defl(q)]); }
      for(i=0;i<40;i++){ var mq=mom((i+0.5)/40,sp)*cl(sc*1.6,0.12,1)*rel; seg(g,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],K.mix(K.mix(C.panel,C.struct,0.5),n>=0?C.accent:C.power,mq),8); }
      var si=Math.round(sp*40), spt=pts[si], fb=[wr,wy+bh*0.3]; line(g,[fb,spt],n>=0?C.ctrl:C.power,3.4); dot(g,wr,wy,3.5,C.ink);
      /* lift arrows (elliptic) scaled with n; fuel weight arrows down on the inner half */
      for(i=1;i<10;i++){ var q2=i/10, p=pts[Math.round(q2*40)], lh=Math.sqrt(1-q2*q2)*bh*0.17*n/Math.max(1,L.hi)*1.6*(1+0.07*Math.sin(st.ph*4+i)); if(Math.abs(lh)>2) K.arrow(g,p[0],p[1]-5,p[0],p[1]-5-lh,K.alpha(C.hyd,0.9),1.6,6);
        if(st.fuel&&q2<0.5) K.arrow(g,p[0],p[1]+5,p[0],p[1]+5+bh*0.05,K.alpha(C.fuel,0.9),1.5,5); }
      K.ping(g,spt[0],spt[1],8,st.ph,C.accent);
      if(!M.ph){ K.tx(g,SLIFT,pts[36][0],pts[36][1]-bh*0.12,{c:C.hyd,s:M.sm,w:600}); K.tx(g,SROOT,wr-6,wy-bh*0.1-M.sm*0.8,{c:C.muted,s:M.sm,a:"right"}); }
      /* bending-moment diagram: zero at the pinned root, peak at the strut, zero at the tip */
      var yb=by+bh*0.72, mh=bh*0.15; seg(g,tx,yb,wr,yb,K.alpha(C.ink,0.4),1);
      g.beginPath(); g.moveTo(wr,yb); for(i=0;i<=40;i++){ g.lineTo(wr-i/40*span,yb-mom(i/40,sp)*mh*cl(sc*1.6,0.12,1)*rel); } g.lineTo(tx,yb); g.closePath();
      g.fillStyle=K.alpha(n>=0?C.accent:C.power,0.28); g.fill(); g.strokeStyle=n>=0?C.accent:C.power; g.lineWidth=1.6; g.stroke();
      var pk=yb-mh*cl(sc*1.6,0.12,1)*rel; seg(g,spt[0],spt[1]+6,spt[0],pk,K.alpha(C.accent,0.5),1,[3,3]);
      if(!M.ph){ K.tx(g,SMD,tx+4,yb+M.sm*0.9,{c:C.muted,s:M.sm,a:"left"}); K.tx(g,SATS,spt[0],pk-M.sm*0.8,{c:C.accent,s:M.sm}); if(st.fuel) K.tx(g,SREL,pts[10][0],yb+M.sm*0.9,{c:C.fuel,s:M.sm}); }
      /* plan strip: two spars and ribs */
      var py0=by+bh*0.84, ph2=Math.min(bh*0.15,26); box(g,tx,py0,span,ph2,4,K.mix(C.panel,C.struct,0.2),C.line,1);
      seg(g,tx,py0+ph2*0.28,wr,py0+ph2*0.28,C.ink,2); seg(g,tx,py0+ph2*0.72,wr,py0+ph2*0.72,C.ink,2);
      for(i=1;i<16;i++){ var rxx=wr-span*i/16; seg(g,rxx,py0+2,rxx,py0+ph2-2,K.alpha(C.ink,0.35),1); }
      if(!M.ph){ K.tx(g,SFS+" · "+SRS+" · "+SRIB,tx+span/2,py0+ph2+M.sm*0.8,{c:C.muted,s:M.sm*0.9}); }
      /* section: the torsion box with shear flow */
      if(secW>0){ var sx0=M.pad, scx=sx0+secW/2, scy=by+bh*0.45, sw=secW*0.86, sh2=sw*0.16;
        box(g,sx0,by,secW,bh,8,K.surf(C,0.03),C.line,1);
        g.beginPath(); g.moveTo(scx+sw/2,scy); g.bezierCurveTo(scx+sw*0.25,scy-sh2*1.2,scx-sw*0.3,scy-sh2,scx-sw/2,scy); g.bezierCurveTo(scx-sw*0.3,scy+sh2*0.5,scx+sw*0.25,scy+sh2*0.4,scx+sw/2,scy); g.strokeStyle=C.ink; g.lineWidth=1.6; g.stroke();
        var fsx=scx+sw*0.22, rsx=scx-sw*0.15; seg(g,fsx,scy-sh2*0.95,fsx,scy+sh2*0.4,C.ink,2.6); seg(g,rsx,scy-sh2*0.85,rsx,scy+sh2*0.35,C.ink,2.6);
        var box2=[[fsx,scy-sh2*0.95],[rsx,scy-sh2*0.85],[rsx,scy+sh2*0.35],[fsx,scy+sh2*0.4],[fsx,scy-sh2*0.95]]; K.flow(g,box2,st.ph,C.sys,2.6,{dash:5,gap:6,v:20});
        K.tx(g,SSH,scx,by+bh-M.sm,{c:C.sys,s:M.sm,mw:secW-8}); }
      nStrip(g,M.pad+8,W-M.pad-8,H-M.pad-stripH+12,st,L,C,M);
      focus(g,st.over?STR.over:SBM+": "+K.nf(st.bm*100,0)+" %",W/2,fy,W,M,C,st.over?C.power:C.accent);
    },
    ro:function(st){ return [[STR.n,L.ok?K.nf(st.n,1)+" g":K.nf(st.n,1)],[SBM,K.nf(st.bm*100,0)+" % · "+SPCT],[SMAX,SATS],[SFUEL,st.fuel?SREL:S.no],[STR.lim,st.over?STR.over:STR.ok]]; }
  }; }; })();

/* --- strut: tension in flight, compression on the ground (front view) --- */
var stStrut=(function(){
  var CAP=T("دعامة الجناح: شد في الجو وضغط على الأرض","Wing strut: tension in flight, compression on the ground"), SGND=T("على الأرض","On the ground"),
    SSTATE=T("حالة الدعامة","Strut state"), SFORCE=T("قوة الدعامة","Strut force"), SW=T("الوزن الأقصى","Maximum weight"), SPATH=T("الجناح ← الدعامة ← الجسم","Wing → strut → fuselage"),
    SFL=T("في الجو","In flight"), SWW=T("وزن الجناح يتدلّى والدعامة تدفعه","The wing hangs and the strut pushes it up"), SFIT=T("نقطة التثبيت","Attach fitting");
  return function(){ var L=nLim(); return {
    ctl:[nCtl(L)], tog:[{k:"gnd",ar:SGND,v:false},{k:"cat",ar:STR.cat,v:false}],
    eq:[T("قوة الدعامة ∝ n × W (نسبي)","Strut force ∝ n × W (relative)"),T("في الطيران يسحب الرفع الجناح إلى الأعلى والدعامة في شدّ؛ وعلى الأرض الجناح معلّق والدعامة تدفع","Flight: lift pulls the wing up, the strut is in tension; ground: the wing hangs, the strut pushes")],
    init:function(st){ st.ph=0; st.nv=st.n; st.gv=0; },
    calc:function(st){ nState(st,L); if(st.gnd) st.over=false; st.ten=!st.gnd&&st.n>0; st.f=st.gnd?-0.12:st.n; },
    step:function(st,dt){ st.ph+=dt; st.nv=ez(st.nv,st.gnd?-0.6:st.n,dt,4); st.gv=ez(st.gv,st.gnd?1:0,dt,3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, stripH=st.gnd?M.sm+10:M.sm*2+22, bh=H-M.pad-by-stripH, i;
      var cx=W/2, wy=by+bh*0.3, fh=bh*0.24, fw=Math.min(fh*0.72,W*0.08), fcy=wy+fh*0.92, gy=fcy+fh+bh*0.14, hs=W/2-M.pad-6-fw*0.4;
      var n=st.nv+Math.sin(st.ph*2.4)*(st.gnd?0.03:0.06), ten=n>0.05, col=Math.abs(n)<=0.05?K.mix(C.panel,C.ink,0.5):ten?C.ctrl:C.power, sp=0.5;
      /* ground, gear legs, wheels */
      seg(g,M.pad,gy+bh*0.05,W-M.pad,gy+bh*0.05,K.alpha(C.ink,0.15+st.gv*0.45),1.4);
      [-1,1].forEach(function(sd){ seg(g,cx+sd*fw*0.55,fcy+fh*0.75,cx+sd*fw*2.3,gy,K.alpha(C.ink,0.6),2.4); dot(g,cx+sd*fw*2.3,gy,bh*0.045,K.mix(C.panel,C.ink,0.45)); });
      seg(g,cx,fcy+fh*0.9,cx,gy,K.alpha(C.ink,0.5),2); dot(g,cx,gy+bh*0.005,bh*0.035,K.mix(C.panel,C.ink,0.45));
      /* wings across the top, bending with n */
      var spts=[];
      [-1,1].forEach(function(sd){ var pts=[]; for(i=0;i<=24;i++){ var q=i/24, a=q<=sp?0.12*q/sp:0.12+(q-sp)/(1-sp)*0.88; pts.push([cx+sd*(fw*0.4+q*hs),wy-n/Math.max(1,L.hi)*a*a*bh*0.2]); }
        line(g,pts,K.mix(C.panel,C.struct,0.7),7); spts.push([pts[Math.round(sp*24)],sd,pts]); });
      g.beginPath(); g.ellipse(cx,fcy,fw,fh,0,0,PI2); g.fillStyle=K.mix(C.panel,C.struct,0.35); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.2; g.stroke();
      spts.forEach(function(o){ var spt=o[0], sd=o[1], pts=o[2], f0=[cx+sd*fw*0.86,fcy+fh*0.38]; line(g,[f0,spt],col,4.4); dot(g,f0[0],f0[1],3.5,C.ink); dot(g,spt[0],spt[1],3.5,C.ink);
        var mx=(f0[0]+spt[0])/2, my=(f0[1]+spt[1])/2, ux=spt[0]-f0[0], uy=spt[1]-f0[1], ul=Math.hypot(ux,uy); ux/=ul; uy/=ul;
        var nx2=-uy*sd*0, al=Math.min(ul*0.3,12+Math.abs(n)*6)*(1+0.06*Math.sin(st.ph*6)), off=10;
        var ox=uy*off*(sd>0?-1:1), oy=-ux*off*(sd>0?-1:1); if(oy>0){ ox=-ox; oy=-oy; }
        if(ten){ K.arrow(g,mx+ox,my+oy,mx+ox+ux*al,my+oy+uy*al,col,2.4,8); K.arrow(g,mx+ox,my+oy,mx+ox-ux*al,my+oy-uy*al,col,2.4,8); }
        else if(Math.abs(n)>0.05){ K.arrow(g,mx+ox+ux*al,my+oy+uy*al,mx+ox+ux*3,my+oy+uy*3,col,2.4,8); K.arrow(g,mx+ox-ux*al,my+oy-uy*al,mx+ox-ux*3,my+oy-uy*3,col,2.4,8); }
        for(var k=1;k<6;k++){ var p=pts[Math.round(k/6*24)], lh=bh*0.12*n/Math.max(1,L.hi)*2; if(!st.gnd&&Math.abs(lh)>2) K.arrow(g,p[0],p[1]-5,p[0],p[1]-5-lh,K.alpha(C.hyd,0.85),1.6,6); else if(st.gnd) K.arrow(g,p[0],p[1]+5,p[0],p[1]+5+bh*0.06,K.alpha(C.fuel,0.85),1.5,5); }
        K.ping(g,spt[0],spt[1],6,st.ph+(sd>0?0.8:0),col); });
      if(!M.ph){ var sp0=spts[1][0]; K.tx(g,SFIT,sp0[0]+8,sp0[1]-M.sm*1.6,{c:C.muted,s:M.sm,a:"left"}); K.tx(g,SPATH,cx,gy+bh*0.05+M.sm*1.1,{c:C.muted,s:M.sm});
        var wf=K.ft("weight.max_takeoff_landing"); if(wf) K.plate(g,"W · "+wf,W-M.pad,by+M.sm,C,{s:M.sm,a:"right",m:true}); }
      if(!st.gnd) nStrip(g,M.pad+8,W-M.pad-8,H-M.pad-stripH+12,st,L,C,M); else K.tx(g,SWW,W/2,H-M.pad-M.sm*0.6,{c:C.fuel,s:M.sm,mw:W-2*M.pad});
      focus(g,st.over?STR.over:(st.gnd?SGND:SFL)+" · "+(st.ten?STR.ten:STR.com),W/2,fy,W,M,C,st.over?C.power:st.ten?C.ctrl:C.power);
    },
    ro:function(st){ var r=[[SSTATE,st.ten?STR.ten:STR.com],[SFORCE,K.nf(Math.abs(st.f)*100,0)+" % · "+STR.rel],[STR.n,st.gnd?"—":(L.ok?K.nf(st.n,1)+" g":K.nf(st.n,1))]];
      var wf=K.ft("weight.max_takeoff_landing"); if(wf) r.push([SW,wf]); r.push([STR.lim,st.over?STR.over:STR.ok]); return r; }
  }; }; })();
LAB.structure=function(P){ P=P||{}; var t=P.topic; return t==="wing"?stWing():t==="strut"?stStrut():stMono(); };
/*@@/c06@@*/
/*@@c07@@*/
/* =====================================================================================================================
   stations_wb — stations from the datum, jacking and tipping, weighing, equipment changes, weight limits, the loading calculation.
   P = {mode: stations|jack|weigh|equip|limits|calc}. Only verified weights, baggage stations and load factors are printed as facts;
   empty weight, arms, fuel and the envelope are generic round examples (not the aircraft's own data, which is in its weight and
   balance report) and carry the word «مثال». Without a verified maximum weight no envelope and no verdict are drawn.
   ===================================================================================================================== */
TT([["المحطات والوزن والاتزان","Stations, weight and balance"]]);
var WB={ st:T("المحطة الطولية","Fuselage station"), arm:T("الذراع","Arm"), mom:T("العزم","Moment"), w:T("الوزن","Weight"), cg:T("مركز الثقل","Centre of gravity"), dat:T("نقطة الإسناد","Datum"),
  a1:T("منطقة الأمتعة 1","Baggage area 1"), a2:T("منطقة الأمتعة 2","Baggage area 2"), bt:T("أقصى مجموع للأمتعة","Maximum total baggage"), approx:T("الرسم تقريبي","Drawing not to scale"),
  cgx:T("مركز الثقل (مثال)","Centre of gravity (example)"), wx:T("الوزن (مثال)","Weight (example)"), ew:T("الوزن الفارغ (مثال)","Empty weight (example)"), mx:T("العزم (مثال)","Moment (example)"),
  fwd:T("إلى الأمام","Forward"), aft:T("إلى الخلف","Aft"), same:T("لم يتغيّر","Unchanged"), ok:S.ok, over:S.over, ex:S.ex, rel:S.rel };
/* the drawing: datum at the firewall (view x 73) and 1.293 view units per inch, so the verified baggage stations land on the baggage compartment.
   nose and main are where the drawing's wheels stand; the seat, fuel and device arms, the scale readings (nose, left, right) and so the
   empty weight and CG are generic round examples */
var WBX0=73, WBK=1.293, WBARM={nose:-11,main:70,front:40,rear:75,fuel:50,bag:100,old:15}, WBR=[600,500,500],
  WBW0=WBR[0]+WBR[1]+WBR[2], WBCG0=(WBR[0]*WBARM.nose+(WBR[1]+WBR[2])*WBARM.main)/WBW0;
function wbX(T,s){ return T.X(WBX0+s*WBK); }
function wbS(vx){ return (vx-WBX0)/WBK; }
function wbRuler(g,T,y,s0,s1,C,M,st0){ var x0=wbX(T,s0), x1=wbX(T,s1), ppi=Math.abs(wbX(T,1)-wbX(T,0)), lab=ppi*50>44?50:100, s;
  seg(g,x0,y,x1,y,K.alpha(C.ink,0.6),1.4);
  for(s=Math.ceil(s0/10)*10;s<=s1;s+=10){ var x=wbX(T,s), big=s%lab===0; seg(g,x,y,x,y+(big?7:4),K.alpha(C.ink,big?0.7:0.4),1); if(big) K.tx(g,K.nf(s,0),x,y+7+M.sm*0.75,{c:C.muted,s:M.sm*0.9,m:true}); }
  K.tx(g,"in",x1+4,y+7+M.sm*0.75,{c:C.muted,s:M.sm*0.9,a:"left",m:true}); }
function cgMark(g,x,y,r,col,C){ g.save(); g.beginPath(); g.arc(x,y,r,0,PI2); g.fillStyle=C.panel; g.fill(); g.strokeStyle=col; g.lineWidth=1.6; g.stroke(); g.fillStyle=col;
  g.beginPath(); g.moveTo(x,y); g.arc(x,y,r,-Math.PI/2,0); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x,y); g.arc(x,y,r,Math.PI/2,Math.PI); g.closePath(); g.fill(); g.restore(); }
function wbIn(v){ return K.nf(v,1)+" in"; }
function wbLb(v){ return K.nf(v,0)+" lb"; }
function bagR(k){ var r=K.rng(k); return r&&r[1]>r[0]?r:null; }

/* --- stations: a ruler from the datum, the baggage areas at their verified stations, a pointer that names what is there --- */
var wbStations=(function(){
  var CAP=T("نقطة الإسناد والمحطات","Datum and stations"), SXR=T("رؤية داخلية","X-ray view"), SBAG=T("مناطق الأمتعة","Baggage areas"), SDIST=T("الذراع = المسافة من نقطة الإسناد","Arm = distance from the datum"),
    SFW=T("الجدار الناري","Firewall"), SPOS=T("موضع المؤشر","Pointer position"), SFWD=T("أمام نقطة الإسناد","Forward of the datum");
  var PRI=["spinner","propeller","engine_io360","firewall","g1000_displays_gi275","seats_rails","baggage_compartment","elt","tailcone_bulkhead","horizontal_stabilizer","rudder"];
  return function(){ var r1=bagR("bag.area1_stations"), r2=bagR("bag.area2_stations"), m1=r1?(r1[0]+r1[1])/2:null, m2=r2?(r2[0]+r2[1])/2:null;
    var P0=T("منطقة الأمتعة 1 · الوسط","Baggage area 1 · middle"), P1=T("منطقة الأمتعة 2 · الوسط","Baggage area 2 · middle");
    return {
    ctl:[{k:"s",ar:SPOS,min:-40,max:240,step:1,v:m1!=null?Math.round(m1):0,f:function(v){ return K.nf(v,0)+" in"; }}], tog:[{k:"xr",ar:SXR,v:true},{k:"bag",ar:SBAG,v:true}],
    pre:[{ar:SFW,set:{s:0}}].concat(m1!=null?[{ar:P0,set:{s:Math.round(m1)}}]:[],m2!=null?[{ar:P1,set:{s:Math.round(m2)}}]:[]),
    eq:[T("الذراع = المسافة من نقطة الإسناد (المحطة 0)","Arm = distance from the datum (station 0)"),T("العزم = الوزن × الذراع","Moment = weight × arm")],
    init:function(st){ st.ph=0; st.sv=st.s; },
    calc:function(st){ var s=st.s; st.zone=r1&&s>=r1[0]&&s<=r1[1]?1:r2&&s>r2[0]&&s<=r2[1]?2:0; },
    step:function(st,dt){ st.ph+=dt; st.sv=ez(st.sv,st.s,dt,5); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, rh=M.sm*2+14, bh=H-M.pad-by-rh, i;
      var T0=K.acFit("side",{x:M.pad+M.sm*1.5,y:by+M.sm,w:W-2*M.pad-M.sm*3.5,h:bh-M.sm});
      var vx=WBX0+st.sv*WBK, id=null; for(i=0;i<PRI.length;i++){ var e=T0.g.P[PRI[i]]; if(e&&vx>=e.bb[0]-0.5&&vx<=e.bb[2]+0.5){ id=PRI[i]; break; } }
      var hi={}; if(id) hi[id]=C.accent; K.ac(g,T0,C,{int:st.xr,keep:["firewall","baggage_compartment","seats_rails"],hi:hi,ha:0.35});
      var yT=T0.Y(98), yB=T0.Y(123);
      if(st.bag){ [[r1,C.accent,WB.a1],[r2,C.fuel,WB.a2]].forEach(function(q,k){ if(!q[0]) return; var xa=wbX(T0,q[0][0]), xb=wbX(T0,q[0][1]);
        box(g,Math.min(xa,xb),yT,Math.abs(xb-xa),yB-yT,3,K.alpha(q[1],(st.zone===k+1?0.42:0.22)+0.06*Math.sin(st.ph*3)),q[1],1.2);
        if(!M.ph) K.tx(g,(k+1)+"",(xa+xb)/2,(yT+yB)/2,{c:q[1],s:M.sm,w:700,m:true}); }); }
      /* datum line */
      var dx=wbX(T0,0), ry=H-M.pad-rh+4; seg(g,dx,T0.Y(56),dx,ry,K.alpha(C.ink,0.7),1.4,[4,3]); K.plate(g,WB.dat,dx,T0.Y(56)-M.sm*0.4,C,{s:M.sm,line:C.ink,a:"center"});
      wbRuler(g,T0,ry,-40,240,C,M);
      /* pointer and the measuring tape from the datum */
      var px=wbX(T0,st.sv); K.flow(g,[[dx,ry-5],[px,ry-5]],st.ph,C.accent,2.4,{dash:6,gap:5,v:24});
      seg(g,px,T0.Y(60),px,ry,C.accent,1.6); token(g,px,ry,4.5,C,C.accent); K.ping(g,px,T0.Y(60),6,st.ph,C.accent);
      if(!M.ph) K.tx(g,WB.approx,W-M.pad,by+M.sm*0.4,{c:C.muted,s:M.sm*0.9,a:"right"});
      var nm=st.zone===1?WB.a1:st.zone===2?WB.a2:id?K.pn(id):(st.s<0?SFWD:"");
      K.plate(g,K.nf(st.s,0)+" in",px,ry-M.sm*1.6,C,{s:M.sm,m:true,line:C.accent,a:"center"});
      focus(g,nm?nm:WB.st+" · "+K.nf(st.s,0),W/2,fy,W,M,C,st.zone?(st.zone===1?C.accent:C.fuel):C.accent);
    },
    ro:function(st){ var r=[[WB.st,K.nf(st.s,0)+" in"],[WB.arm,K.nf(st.s,0)+" in"]];
      if(r1) r.push([WB.a1,K.ft("bag.area1_stations")+(K.ft("bag.area1_max")?" · "+K.ft("bag.area1_max"):"")]);
      if(r2) r.push([WB.a2,K.ft("bag.area2_stations")+(K.ft("bag.area2_max")?" · "+K.ft("bag.area2_max"):"")]);
      if(K.ft("bag.total_max")) r.push([WB.bt,K.ft("bag.total_max")]); return r; }
  }; }; })();

/* --- jack: the aircraft on its wheels; the CG moves aft (load in the tail, engine removed) and it tips onto its tail unless a tail stand holds it --- */
var wbJack=(function(){
  var CAP=T("الرفع والإسناد: مركز الثقل والعجلات الرئيسية","Jacking and support: CG and the main wheels"), SAFT=T("وزن في مؤخرة الجسم","Weight in the aft fuselage"), SENG=T("المحرك منزوع","Engine removed"),
    SSTAND=T("حامل الذيل مركّب","Tail stand fitted"), SNOSE=T("حمل عجلة المقدمة","Nose wheel load"), SMAIN=T("حمل العجلتين الرئيسيتين","Main wheels load"), STS=T("حامل الذيل","Tail stand"),
    SSTATE=T("الحالة","Status"), SSTAB=T("ثابتة على عجلاتها","Stable on its wheels"), STIP=T("تنقلب على ذيلها","Tips onto its tail"), SHELD=T("حامل الذيل يسندها","The tail stand holds it"),
    SRAMP=T("أقصى وزن على الساحة","Maximum ramp weight"), SNP=T("ضغط دعامة المقدمة","Nose strut pressure"), SPIV=T("المحور: العجلات الرئيسية","Pivot: the main wheels"), SNEAR=T("مركز الثقل قريب من العجلات","CG close to the wheels");
  var MX=164, NX=58.5, TX=352, TY=110, GY=152, CGY=100;
  return function(){ return {
    ctl:[{k:"aft",ar:SAFT,min:0,max:100,step:5,v:30,f:function(v){ return K.nf(v,0)+" % · "+WB.rel; }}], tog:[{k:"eng",ar:SENG,v:false},{k:"stand",ar:SSTAND,v:false}],
    eq:[T("الطائرة ترتكز على العجلتين الرئيسيتين: مركز الثقل أمامهما = عجلة المقدمة تحمل وزناً","The aircraft pivots on the main wheels: CG forward of them = nose wheel carries load"),T("مركز الثقل خلف العجلتين الرئيسيتين = تنقلب على ذيلها","CG aft of the main wheels = it tips onto the tail")],
    init:function(st){ st.ph=0; st.tv=0; st.tw=0; st.cgv=null; },
    calc:function(st){ var x=146+st.aft*0.14+(st.eng?24:0); st.xcg=x; st.tip=x>MX; st.ang=Math.atan2(GY-TY,TX-MX)/DEG;
      if(!st.tip){ st.fn=(MX-x)/(MX-NX); st.ft=0; } else { st.fn=0; st.ft=st.stand?(x-MX)/(TX-MX):0; } },
    step:function(st,dt){ st.ph+=dt; var tgt=st.tip&&!st.stand?st.ang:0, a=(tgt-st.tv)*60-st.tw*7; st.tw+=a*dt; st.tv+=st.tw*dt; if(st.tv>st.ang){ st.tv=st.ang; st.tw=-st.tw*0.3; } if(st.tv<0){ st.tv=0; st.tw=-st.tw*0.3; }
      st.cgv=st.cgv==null?st.xcg:ez(st.cgv,st.xcg,dt,4); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by-(M.ph?2:M.sm*1.6), i;
      var T0=K.acFit("side",{x:M.pad,y:by+bh*0.08,w:W-2*M.pad,h:bh*0.86},{ay:0.7}), px=T0.X(MX), py=T0.Y(GY), s=T0.s;
      seg(g,M.pad,py,W-M.pad,py,K.alpha(C.ink,0.5),1.6); for(i=0;i<16;i++){ var hx=M.pad+i*(W-2*M.pad)/16; seg(g,hx,py+1,hx-6,py+7,K.alpha(C.ink,0.18),1); }
      /* tail stand */
      var tx0=T0.X(TX), ty0=T0.Y(TY); if(st.stand){ box(g,tx0-5,ty0,10,py-ty0,2,K.mix(C.panel,C.struct,0.6),C.ink,1); box(g,tx0-12,py-4,24,4,1,C.ink,null); }
      var th=st.tv*DEG, cgx=st.cgv==null?st.xcg:st.cgv;
      g.save(); g.translate(px,py); g.rotate(th); g.translate(-px,-py);
      K.ac(g,T0,C,{int:true,keep:["engine_io360","baggage_compartment","tailcone_bulkhead"],hi:st.eng?{}:{engine_io360:C.sys},ha:0.3});
      if(st.eng){ var eb=K.pb(T0,"engine_io360"); if(eb){ g.save(); g.setLineDash([3,3]); g.strokeStyle=K.alpha(C.power,0.8); g.lineWidth=1.4; g.strokeRect(eb[0],eb[1],eb[2],eb[3]); g.restore(); } }
      var ax=T0.X(225+st.aft*0.6), ay=T0.Y(110), bs=Math.max(4,s*(3+st.aft*0.06)); if(st.aft>0) box(g,ax-bs,ay-bs,bs*2,bs*2,2,K.mix(C.panel,C.fuel,0.7),C.ink,1);
      var cx=T0.X(cgx), cy=T0.Y(CGY), pul=1+0.18*Math.sin(st.ph*4); cgMark(g,cx,cy,Math.max(6,s*4),st.tip?C.power:C.accent,C);
      g.restore();
      /* weight straight down from the rotated CG; reactions up */
      var ccx=px+(cx-px)*Math.cos(th)-(cy-py)*Math.sin(th), ccy=py+(cx-px)*Math.sin(th)+(cy-py)*Math.cos(th), wl=Math.min(bh*0.3,40)*pul;
      K.ping(g,ccx,ccy,Math.max(8,s*5),st.ph,st.tip?C.power:C.accent); K.ping(g,px,py,7,st.ph+0.8,C.hyd);
      K.flow(g,[[ccx,ccy],[ccx,py]],st.ph,K.alpha(st.tip?C.power:C.accent,0.7),1.2,{dash:3,gap:5,v:18});
      K.arrow(g,ccx,ccy+Math.max(6,s*4)+2,ccx,ccy+Math.max(6,s*4)+2+wl,st.tip?C.power:C.accent,2.6,9);
      var nxp=px+(T0.X(NX)-px)*Math.cos(th), nyp=py+(T0.X(NX)-px)*Math.sin(th);
      if(st.fn>0.01) K.arrow(g,nxp,py+wl*0.15+wl*st.fn*1.2,nxp,py+2,C.hyd,2.4,8);
      K.arrow(g,px,py+wl*0.15+wl*(1-st.fn-st.ft)*1.1,px,py+2,C.hyd,2.6,9); dot(g,px,py,4,C.ink);
      if(st.ft>0.005) K.arrow(g,tx0+12,py-4,tx0+12,ty0+2,C.hyd,2.2,8);
      if(st.tip&&!st.stand&&st.tv>st.ang-0.5) K.ping(g,tx0,py-3,9,st.ph,C.power);
      if(!M.ph){ K.tx(g,SPIV,px-12,py+M.sm*1.2,{c:C.muted,s:M.sm,a:"right"}); if(st.stand) K.tx(g,STS,tx0,ty0-M.sm,{c:C.muted,s:M.sm}); }
      var stt=st.tip?(st.stand?SHELD:STIP):(st.fn<0.08?SNEAR:SSTAB);
      focus(g,stt,W/2,fy,W,M,C,st.tip&&!st.stand?C.power:st.tip||st.fn<0.08?C.accent:C.hyd);
    },
    ro:function(st){ var r=[[SNOSE,K.nf(st.fn*100,0)+" % · "+WB.rel],[SMAIN,K.nf((1-st.fn-st.ft)*100,0)+" % · "+WB.rel],[STS,st.ft>0?K.nf(st.ft*100,0)+" % · "+WB.rel:"—"],
      [SSTATE,st.tip?(st.stand?SHELD:STIP):SSTAB]];
      var a=K.ft("weight.ramp"), b=K.ft("strut.nose_pressure"); if(a) r.push([SRAMP,a]); if(b) r.push([SNP,b]); return r; }
  }; }; })();

/* --- weigh: three scales, level the aircraft, subtract the tare, then W = Σ net and CG = Σ(net × arm) / W (example readings) --- */
var wbWeigh=(function(){
  var CAP=T("التسوية والوزن: ثلاثة موازين","Levelling and weighing: three scales"), SBLK=T("وزن الأدوات على كل ميزان","Blocks and chocks on each scale"), SLVL=T("الطائرة مستوية","Aircraft level"),
    STARE=T("طرح التارة","Subtract the tare"), SRE=T("أعد الوزن","Weigh again"), SNOSE=T("المقدمة","Nose"), SLM=T("الرئيسية اليسرى","Left main"), SRM=T("الرئيسية اليمنى","Right main"),
    SMAINS=T("الرئيسيتان","Mains"), SBAD1=T("خطأ: الطائرة غير مستوية","Error: aircraft not level"), SBAD2=T("خطأ: التارة لم تُطرح","Error: tare not subtracted"), SGOOD=T("القراءة صحيحة","Reading correct"),
    STRUE=T("الصحيح","True"), SCALC=T("المحسوب","Computed"), SSTATE=T("الحالة","Status"), SLV=T("ميزان التسوية","Level");
  return function(){ return {
    ctl:[{k:"blk",ar:SBLK,min:0,max:30,step:1,v:12,f:function(v){ return K.nf(v,0)+" lb · "+WB.ex; }}], tog:[{k:"lvl",ar:SLVL,v:true},{k:"tare",ar:STARE,v:true}],
    act:{ar:SRE,fn:function(st){ st.kick=1; }},
    eq:[T("الصافي = قراءة الميزان − التارة","Net = scale reading − tare"),T("الوزن = Σ الصافي؛ مركز الثقل = Σ(الصافي × الذراع) ÷ الوزن","W = Σ net; CG = Σ(net × arm) / W")],
    init:function(st){ st.ph=0; st.kick=1; st.nd=[0,0,0]; st.nv=[0,0,0]; st.pv=0; },
    calc:function(st){ var R=WBR.slice(), tot=R[0]+R[1]+R[2], d=st.lvl?0:tot*0.03; var gr=[R[0]-d+st.blk,R[1]+d/2+st.blk,R[2]+d/2+st.blk];
      st.gross=gr; st.net=gr.map(function(v){ return v-(st.tare?st.blk:0); }); st.W=st.net[0]+st.net[1]+st.net[2];
      st.M=st.net[0]*WBARM.nose+(st.net[1]+st.net[2])*WBARM.main; st.cg=st.M/st.W; st.cgT=(R[0]*WBARM.nose+(R[1]+R[2])*WBARM.main)/tot; st.Wt=tot;
      st.bad=!st.lvl?1:(!st.tare&&st.blk>0)?2:0; },
    step:function(st,dt){ st.ph+=dt; for(var i=0;i<3;i++){ var tg=st.gross[i]+(st.kick>0?Math.sin(st.ph*9+i)*st.kick*120:0), a=(tg-st.nd[i])*40-st.nv[i]*6; st.nv[i]+=a*dt; st.nd[i]+=st.nv[i]*dt; }
      st.kick=Math.max(0,st.kick-dt*0.9); st.pv=ez(st.pv,st.lvl?0:3,dt,3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var dR=Math.min(bh*0.2,W*0.075,46), dy=by+dR+2, acH=bh-dR*2-M.sm*3-14, T0=K.acFit("side",{x:M.pad,y:dy+dR+M.sm*2+8,w:W-2*M.pad,h:acH},{ay:1}), px=T0.X(164), py=T0.Y(152);
      /* scales under the wheels */
      [[58.5,0],[164,1]].forEach(function(q){ var x=T0.X(q[0]); box(g,x-T0.s*12,py,T0.s*24,Math.max(5,T0.s*5),2,K.mix(C.panel,C.sys,0.35),C.ink,1); });
      seg(g,M.pad,py+Math.max(5,T0.s*5),W-M.pad,py+Math.max(5,T0.s*5),K.alpha(C.ink,0.35),1.2);
      g.save(); g.translate(px,py); g.rotate(-st.pv*DEG); g.translate(-px,-py); K.ac(g,T0,C,{});
      /* level on the door sill */
      var lx=T0.X(140), ly=T0.Y(109), lw=Math.max(30,T0.s*30); box(g,lx-lw/2,ly-5,lw,10,5,K.mix(C.panel,C.hyd,0.25),C.ink,1); seg(g,lx-4,ly-5,lx-4,ly+5,K.alpha(C.ink,0.5),1); seg(g,lx+4,ly-5,lx+4,ly+5,K.alpha(C.ink,0.5),1);
      var bxp=lx-st.pv/3*lw*0.38; g.beginPath(); g.ellipse(bxp,ly,5,3.2,0,0,PI2); g.fillStyle=st.lvl?C.hyd:C.power; g.fill();
      g.restore();
      /* three dials */
      var labs=[SNOSE,SLM,SRM], xs=[W*0.2,W*0.5,W*0.8]; if(M.ph) xs=[W/6,W/2,W*5/6];
      for(i=0;i<3;i++){ var v=st.nd[i]; K.dial(g,xs[i],dy,dR,C,{min:0,max:1000,v:v,major:200,minor:50,a0:150,a1:390,lab:function(x){ return K.nf(x/100,0); },title:"lb ×100"});
        var a=(150+cl(v,0,1000)/1000*240)*DEG; seg(g,xs[i],dy,xs[i]+Math.cos(a)*dR*0.82,dy+Math.sin(a)*dR*0.82,C.accent,2.2); dot(g,xs[i],dy,3,C.accent);
        K.tx(g,labs[i],xs[i],dy+dR+M.sm*0.9,{c:C.ink,s:M.sm,w:600}); K.tx(g,wbLb(st.net[i]),xs[i],dy+dR+M.sm*2.1,{c:C.muted,s:M.sm*0.95,m:true}); }
      /* CG: true vs computed on a short ruler under the aircraft */
      var rx0=T0.X(WBX0+20*WBK), rx1=T0.X(WBX0+60*WBK), ry=py+Math.max(5,T0.s*5)+M.sm*0.9;
      if(!M.ph){ seg(g,rx0,ry,rx1,ry,K.alpha(C.ink,0.4),1); var cT=T0.X(WBX0+st.cgT*WBK), cC=T0.X(WBX0+st.cg*WBK);
        g.globalAlpha=0.5; cgMark(g,cT,ry,5,C.hyd,C); g.globalAlpha=1; cgMark(g,cC,ry,5,st.bad?C.power:C.hyd,C);
        if(Math.abs(cC-cT)>3) K.arrow(g,cT,ry-9,cC,ry-9,C.power,1.4,5); }
      /* the scale readings are illustrative, so the status line carries «مثال» */
      focus(g,(st.bad===1?SBAD1:st.bad===2?SBAD2:SGOOD)+" · "+WB.ex,W/2,fy,W,M,C,st.bad?C.power:C.hyd);
    },
    ro:function(st){ return [[SNOSE,wbLb(st.net[0])+" · "+WB.ex],[SMAINS,wbLb(st.net[1]+st.net[2])+" · "+WB.ex],[WB.ew,wbLb(st.W)],[WB.mx,K.nf(st.M,0)+" lb·in"],[WB.cgx,wbIn(st.cg)],
      [SSTATE,st.bad===1?SBAD1:st.bad===2?SBAD2:SGOOD]]; }
  }; }; })();

/* --- equip: install a device at an arm, remove the old one; new CG = (W0·CG0 ± w·a) / (W0 ± w) --- */
var wbEquip=(function(){
  var CAP=T("الوزن والاتزان بعد تغيير المعدات","Weight and balance after an equipment change"), SW=T("وزن الجهاز","Device weight"), SA=T("ذراع الجهاز (مثال)","Device arm (example)"),
    SOLD=T("الجهاز القديم مركّب","Old device installed"), SADD=T("أضف جهازاً","Add a device"), SBEF=T("قبل","Before"), SAFTR=T("بعد","After"), SSH=T("انتقال مركز الثقل","CG shift"),
    SUL=T("الحمولة المفيدة (مثال)","Useful load (example)"), SOLDS=T("الجهاز القديم","Old device"), SINS=T("مركّب","Installed"), SREM=T("أزيل","Removed"), SHERE=T("سيُركّب هنا","Goes here"),
    SMA=T("انتقل مركز الثقل إلى الخلف","The CG moved aft"), SMF=T("انتقل مركز الثقل إلى الأمام","The CG moved forward"), SNEW=T("أجهزة مضافة","Devices added");
  return function(){ var mtw=K.num("weight.max_takeoff_landing"); return {
    ctl:[{k:"w",ar:SW,min:1,max:40,step:1,v:12,f:function(v){ return K.nf(v,0)+" lb"; }},{k:"a",ar:SA,min:-20,max:230,step:1,v:150,f:function(v){ return K.nf(v,0)+" in · "+WB.ex; }}],
    tog:[{k:"old",ar:SOLD,v:true}], act:{ar:SADD,fn:function(st){ st.adds=(st.adds||[]).concat([{w:st.w,a:st.a}]); if(st.adds.length>3) st.adds=st.adds.slice(1); st.drop=1; }},
    eq:["new CG = (W0 × CG0 ± w × a) / (W0 ± w)",T("وزن يُنقل إلى الخلف يأخذ مركز الثقل معه إلى الخلف","Moving weight aft moves the CG aft")],
    init:function(st){ st.ph=0; st.adds=[]; st.drop=0; st.cgv=null; },
    calc:function(st){ var W=WBW0, Mm=WBW0*WBCG0, ow=8; if(!st.old){ W-=ow; Mm-=ow*WBARM.old; } (st.adds||[]).forEach(function(d){ W+=d.w; Mm+=d.w*d.a; });
      st.W1=W; st.cg1=Mm/W; st.dcg=st.cg1-WBCG0; st.ul=mtw!=null?mtw-W:null; },
    step:function(st,dt){ st.ph+=dt; st.drop=Math.max(0,st.drop-dt*1.6); st.cgv=st.cgv==null?st.cg1:ez(st.cgv,st.cg1,dt,3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, rh=M.sm*2+14, bh=H-M.pad-by-rh, i;
      var T0=K.acFit("side",{x:M.pad+M.sm,y:by+bh*0.12,w:W-2*M.pad-M.sm*3,h:bh*0.86},{ay:0.6}), ry=H-M.pad-rh+4, s=T0.s, cy=T0.Y(100), bw=function(w){ return Math.max(5,s*(2.5+w*0.18)); };
      K.ac(g,T0,C,{int:true,keep:["firewall","baggage_compartment","g1000_displays_gi275"]});
      wbRuler(g,T0,ry,-20,230,C,M);
      var dx=wbX(T0,0); seg(g,dx,T0.Y(60),dx,ry,K.alpha(C.ink,0.5),1,[4,3]);
      /* the old device and the added ones */
      var ox=wbX(T0,WBARM.old), ob=bw(8); if(st.old) box(g,ox-ob,cy-ob,ob*2,ob*2,2,K.mix(C.panel,C.sys,0.6),C.ink,1); else { g.save(); g.setLineDash([3,3]); g.strokeStyle=K.alpha(C.power,0.8); g.lineWidth=1.3; g.strokeRect(ox-ob,cy-ob,ob*2,ob*2); g.restore(); cross(g,ox,cy,ob*0.7,C.power); }
      (st.adds||[]).forEach(function(d,k){ var x=wbX(T0,d.a), b=bw(d.w), last=k===st.adds.length-1, yy=cy-(last?st.drop*st.drop*bh*0.5:0)+k*0; box(g,x-b,yy-b,b*2,b*2,2,K.mix(C.panel,C.accent,0.65),C.ink,1); });
      /* the pending device hovers above its arm */
      var hx=wbX(T0,st.a), hb=bw(st.w), hy=T0.Y(52)+Math.sin(st.ph*2.4)*3; g.globalAlpha=0.75; box(g,hx-hb,hy-hb,hb*2,hb*2,2,K.alpha(C.accent,0.35),C.accent,1.4); g.globalAlpha=1;
      seg(g,hx,hy+hb+2,hx,cy-hb-2,K.alpha(C.accent,0.6),1,[3,3]); if(!M.ph) K.tx(g,SHERE,hx+hb+4,hy,{c:C.accent,s:M.sm,a:"left"});
      /* CG before (ghost) and after on the ruler */
      var c0=wbX(T0,WBCG0), c1=wbX(T0,st.cgv==null?st.cg1:st.cgv); g.globalAlpha=0.45; cgMark(g,c0,ry-10,6,C.hyd,C); g.globalAlpha=1; cgMark(g,c1,ry-10,6,C.accent,C);
      if(Math.abs(c1-c0)>2) K.arrow(g,c0,ry-20,c1,ry-20,C.accent,1.6,6);
      var dir=Math.abs(st.dcg)<0.05?WB.same:st.dcg>0?WB.aft:WB.fwd;
      focus(g,Math.abs(st.dcg)<0.05?SSH+": "+WB.same:st.dcg>0?SMA:SMF,W/2,fy,W,M,C,Math.abs(st.dcg)<0.05?C.hyd:C.accent);
    },
    ro:function(st){ var r=[[SBEF,wbLb(WBW0)+" · "+wbIn(WBCG0)+" · "+WB.ex],[SAFTR,wbLb(st.W1)+" · "+wbIn(st.cg1)+" · "+WB.ex],[SSH,(st.dcg>=0?"+":"")+K.nf(st.dcg,2)+" in · "+(Math.abs(st.dcg)<0.05?WB.same:st.dcg>0?WB.aft:WB.fwd)],
      [SOLDS,st.old?SINS:SREM],[SNEW,K.nf((st.adds||[]).length,0)]]; if(st.ul!=null) r.push([SUL,wbLb(st.ul)]); return r; }
  }; }; })();

/* --- limits: normal vs utility category: maximum weights and positive load factors (all verified); n × W is the load the structure sees --- */
var wbLimits=(function(){
  var CAP=T("حدود الوزن والفئات","Weight limits and categories"), SW=T("الوزن","Weight"), SN=T("معامل الحمل","Load factor"), SRAMP=T("على الساحة قبل الإقلاع","On the ramp before take-off"),
    SNOR=T("الفئة العادية","Normal category"), SUTI=T("فئة المنفعة","Utility category"), SBOTH=T("الفئتان مسموحتان","Both categories allowed"), SNONLY=T("الفئة العادية فقط","Normal category only"),
    SMAXW=T("أقصى وزن","Maximum weight"), SMAXN=T("أقصى معامل حمل","Maximum load factor"), SNW=T("الحمل على الهيكل n × W","Load on the structure n × W"), SDES=T("من حمل التصميم","Of the design load"),
    SOVW=T("الوزن فوق الحد","Weight over the limit"), SOVN=T("معامل الحمل فوق الحد","Load factor over the limit");
  return function(){ var wn=K.num("weight.max_takeoff_landing"), wu=K.num("weight.utility_takeoff"), rn=K.num("weight.ramp"), ru=K.num("weight.utility_ramp"), nn=K.num("load.normal_pos_flaps_up"), nu=K.num("load.utility_pos_flaps_up");
    var ok=wn!=null&&wu!=null&&nn!=null&&nu!=null, wlo=ok?Math.floor((wu-500)/100)*100:1000, whi=ok?Math.ceil(((rn||wn)+150)/50)*50:3000, nhi=ok?Math.max(nn,nu):5;   /* without the facts: a plain range, no limit drawn */
    function cats(st){ var lw=st.ramp?[rn||wn,ru||wu]:[wn,wu]; return [{w:lw[0],n:nn,name:SNOR,kw:st.ramp?"weight.ramp":"weight.max_takeoff_landing",kn:"load.normal_pos_flaps_up"},{w:lw[1],n:nu,name:SUTI,kw:st.ramp?"weight.utility_ramp":"weight.utility_takeoff",kn:"load.utility_pos_flaps_up"}]; }
    return {
    ctl:[{k:"w",ar:SW,min:wlo,max:whi,step:10,v:ok?Math.round((wu-100)/10)*10:2000,f:function(v){ return K.nf(v,0)+" lb"; }},{k:"n",ar:SN,min:1,max:nhi,step:0.1,v:2,f:function(v){ return K.nf(v,1)+" g"; }}],
    tog:[{k:"ramp",ar:SRAMP,v:false}],
    eq:[T("الحمل على الهيكل ∝ n × W","Structure load ∝ n × W"),T("فئة المنفعة: وزن أقل ومعامل حمل أعلى","Utility: lower weight, higher load factor")],
    init:function(st){ st.ph=0; st.wv=st.w; },
    calc:function(st){ var c=cats(st); st.okc=c.map(function(q){ return ok&&st.w<=q.w+1e-9&&st.n<=q.n+1e-9; }); st.wok=c.map(function(q){ return ok&&st.w<=q.w+1e-9; }); st.nok=c.map(function(q){ return ok&&st.n<=q.n+1e-9; });
      st.ld=c.map(function(q){ return ok?st.n*st.w/(q.n*q.w):0; }); },
    step:function(st,dt){ st.ph+=dt; st.wv=ez(st.wv,st.w,dt,5); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i, c=cats(st);
      /* weight bar with zones */
      /* the weight scale runs left to right in both languages, like every lab chart (the canvas is never mirrored) */
      var x0=M.pad+8, x1=W-M.pad-8, bw=x1-x0, yb=by+bh*0.3, hb=10; function X(v){ return x0+bw*(v-wlo)/(whi-wlo); }
      var icL=Math.min(bh*0.5,W*0.2,110), icy=yb-K.iconGround(icL)-2+Math.sin(st.ph*3)*(st.n-1)*0.8, icx=cl(X(st.wv),x0+icL*0.45,x1-icL*0.45);
      if(ok){ box(g,x0,yb,X(c[1].w)-x0,hb,0,K.mix(C.panel,C.hyd,0.55),null); box(g,X(c[1].w),yb,X(c[0].w)-X(c[1].w),hb,0,K.mix(C.panel,C.accent,0.5),null); box(g,X(c[0].w),yb,x1-X(c[0].w),hb,0,K.mix(C.panel,C.power,0.5),null);
        [[c[0],0],[c[1],1]].forEach(function(q){ var xx=X(q[0].w); seg(g,xx,yb-4,xx,yb+hb+4,C.ink,2); K.tx(g,K.ft(q[0].kw),xx,yb+hb+M.sm*0.95,{c:C.ink,s:M.sm*0.95,m:true}); }); }
      box(g,x0,yb,bw,hb,2,null,C.line,1);
      K.icon(g,icx,icy,icL,0,C,{});
      var px=X(st.wv); g.beginPath(); g.moveTo(px,yb-2); g.lineTo(px-6,yb-10); g.lineTo(px+6,yb-10); g.closePath(); g.fillStyle=st.okc[0]?C.ink:C.power; g.fill();
      /* the two category cards */
      var cy0=yb+hb+M.sm*2+8, gap=10, cw=(W-2*M.pad-gap)/2, ch=Math.min(H-M.pad-cy0,M.sm*1.6*4.4+14);
      c.forEach(function(q,k){ var cx0=W-M.pad-cw-(k?cw+gap:0), good=st.okc[k], col=k?C.hyd:C.accent; box(g,cx0,cy0,cw,ch,8,K.alpha(good?col:C.power,0.08),good?col:C.power,1.4);
        var rx=cx0+cw-8, ly=cy0+M.sm*1.1, lh=Math.min(M.sm*1.55,(ch-12)/4.4);
        K.tx(g,q.name,rx,ly,{c:col,s:M.sm,w:700,a:"right"}); if(good) K.tick(g,cx0+12,ly,6,C); else cross(g,cx0+12,ly,4.5,C.power);
        K.tx(g,SMAXW,rx,ly+lh,{c:C.muted,s:M.sm*0.92,a:"right"}); K.tx(g,ok?K.ft(q.kw):"—",cx0+8,ly+lh,{c:st.wok[k]?C.ink:C.power,s:M.sm*0.92,a:"left",m:true});
        K.tx(g,SMAXN,rx,ly+lh*2,{c:C.muted,s:M.sm*0.92,a:"right"}); K.tx(g,ok?ftX(q.kn):"—",cx0+8,ly+lh*2,{c:st.nok[k]?C.ink:C.power,s:M.sm*0.92,a:"left",m:true});
        var by2=ly+lh*3-4, f=st.ld[k]*(0.97+0.03*Math.sin(st.ph*4+k)); hbar(g,cx0+8,by2,cw-16,Math.max(6,lh*0.45),f/1.2,f>1?C.power:col,C,1/1.2);
        if(ch>lh*4.1){ K.tx(g,M.ph?"n × W":SNW,rx,by2+lh*0.95,{c:C.muted,s:M.sm*0.9,a:"right",mw:cw-60}); K.tx(g,K.nf(st.ld[k]*100,0)+" %",cx0+8,by2+lh*0.95,{c:f>1?C.power:C.ink,s:M.sm*0.9,a:"left",m:true}); } });
      focus(g,st.okc[1]?SBOTH:st.okc[0]?SNONLY:(!st.wok[0]?SOVW:SOVN),W/2,fy,W,M,C,st.okc[1]?C.hyd:st.okc[0]?C.accent:C.power);
    },
    ro:function(st){ var c=cats(st), r=[[SW,wbLb(st.w)],[SN,K.nf(st.n,1)+" g"]];
      c.forEach(function(q,k){ r.push([q.name,st.okc[k]?WB.ok:WB.over]); }); r.push([SNW,K.nf(st.ld[0]*100,0)+" % · "+SDES]); return r; }
  }; }; })();

/* --- calc: loading, total moment, CG and a point in an illustrative envelope; landing after the fuel burns --- */
var wbCalc=(function(){
  var CAP=T("حساب الوزن والاتزان","Weight and balance calculation"), SF=T("المقعدان الأماميان","Front seats"), SR=T("المقعدان الخلفيان","Rear seats"), SB=T("الأمتعة","Baggage"),
    SLDG=T("الهبوط بعد استهلاك الوقود","Landing after the fuel burns"), STOW=T("الوزن الكلي","Total weight"), STOM=T("العزم الكلي (مثال)","Total moment (example)"), SENV=T("الغلاف (مثال)","Envelope (example)"),
    SIN=T("داخل الغلاف","Inside the envelope"), SOUT=T("خارج الغلاف","Outside the envelope"), SBOV=T("الأمتعة فوق الحد","Baggage over the limit"), SFUEL=T("وقود (مثال)","Fuel (example)"),
    SPIL=T("طيار وراكب","Pilot and passenger"), SFOUR=T("أربعة ركاب","Four people"), SHEAVY=T("أمتعة ثقيلة","Heavy baggage"), STO=T("الإقلاع","Take-off"), SLD=T("الهبوط","Landing"),
    SOVW=T("الوزن فوق الحد","Weight over the limit"), SXAX=T("→ مركز الثقل","Centre of gravity →"), SUTZ=T("فئة المنفعة","Utility category");
  return function(){ var wn=K.num("weight.max_takeoff_landing"), wu=K.num("weight.utility_takeoff"), bmax=K.num("bag.area1_max"), btot=K.num("bag.total_max"), r1=bagR("bag.area1_stations");
    /* the chart is not mirrored (CG grows to the right): the axis arrow points right in both languages, at the right end of the Arabic label */
    var bArm=r1?(r1[0]+r1[1])/2:WBARM.bag, bLim=bmax!=null?Math.min(bmax,btot==null?bmax:btot):null, FUEL=240, BURN=150, wTop=wn;
    /* a generic round envelope in (CG in, W lb), not the aircraft's: the forward limit moves aft above a knee, the aft limit is constant.
       It hangs on the verified maximum weight: without it there is no envelope and no verdict */
    function env(w,util){ var top=util&&wu!=null?wu:wTop, knee=wTop*0.75, fw=w<=knee?36:36+(w-knee)/(wTop-knee)*4, af=util?41:46; return {f:fw,a:af,top:top}; }
    function inEnv(cg,w,util){ if(wTop==null) return null; var e=env(w,util); return w<=e.top+1e-9&&cg>=e.f-1e-9&&cg<=e.a+1e-9&&w>=1500; }
    function sumUp(st,ldg){ var fuel=ldg?FUEL-BURN:FUEL, W=WBW0+st.f+st.r+st.b+fuel, Mm=WBW0*WBCG0+st.f*WBARM.front+st.r*WBARM.rear+st.b*bArm+fuel*WBARM.fuel; return {W:W,M:Mm,cg:Mm/W}; }
    return {
    ctl:[{k:"f",ar:SF,min:0,max:400,step:10,v:340,f:function(v){ return K.nf(v,0)+" lb"; }},{k:"r",ar:SR,min:0,max:400,step:10,v:0,f:function(v){ return K.nf(v,0)+" lb"; }},
      {k:"b",ar:SB,min:0,max:bLim!=null?bLim+40:200,step:5,v:20,f:function(v){ return K.nf(v,0)+" lb"; }}],
    tog:[{k:"ldg",ar:SLDG,v:false}], pre:[{ar:SPIL,set:{f:340,r:0,b:20}},{ar:SFOUR,set:{f:340,r:340,b:40}},{ar:SHEAVY,set:{f:170,r:0,b:bLim!=null?bLim:150}}],
    eq:[T("العزم = الوزن × الذراع؛ مركز الثقل = Σ العزوم ÷ Σ الأوزان","Moment = weight × arm; CG = Σ moment / Σ weight"),T("الأذرع والوزن الفارغ والوقود والغلاف للتوضيح (مثال)","Arms, empty weight, fuel and envelope are illustrative (example)")],
    init:function(st){ st.ph=0; st.pv=null; },
    calc:function(st){ st.to=sumUp(st,false); st.ld=sumUp(st,true); var p=st.ldg?st.ld:st.to; st.cur=p; st.inN=inEnv(p.cg,p.W,false);   /* null: no envelope */ st.bov=bLim!=null&&st.b>bLim; st.wov=wn!=null&&st.to.W>wn; },
    step:function(st,dt){ st.ph+=dt; var p=st.ldg?st.ld:st.to; if(!st.pv) st.pv={cg:p.cg,W:p.W}; st.pv.cg=ez(st.pv.cg,p.cg,dt,4); st.pv.W=ez(st.pv.W,p.W,dt,4); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      /* aircraft strip with the loads */
      var aw=M.ph?W-2*M.pad:W*0.42, ah=M.ph?bh*0.34:bh, T0=K.acFit("side",{x:W-M.pad-aw,y:by,w:aw,h:M.ph?ah:ah*0.55},{ay:M.ph?0.5:0.2}), s=T0.s;
      K.ac(g,T0,C,{int:true,keep:["seats_rails","baggage_compartment","fuel_tank"],al:0.95});
      var loads=[[WBARM.front,st.f,C.ctrl],[WBARM.rear,st.r,C.ctrl],[bArm,st.b,st.bov?C.power:C.accent],[WBARM.fuel,st.ldg?FUEL-BURN:FUEL,C.fuel]];
      loads.forEach(function(q,k){ if(q[1]<=0) return; var x=wbX(T0,q[0]), hh=Math.max(3,s*q[1]/14), yy=k===3?T0.Y(64):T0.Y(118); box(g,x-s*4,yy-hh,s*8,hh,2,K.alpha(q[2],0.75),q[2],1); });
      var cxp=wbX(T0,st.pv?st.pv.cg:st.cur.cg); var good=st.inN==null?C.accent:st.inN&&!st.wov?C.hyd:C.power; cgMark(g,cxp,T0.Y(100),Math.max(5,s*3.5),good,C);
      if(!M.ph){ var ly=T0.Y(152)+M.sm*1.2; [[SF,WBARM.front],[SR,WBARM.rear],[SB,bArm]].forEach(function(q,k){ K.tx(g,q[0],wbX(T0,q[1]),ly+(k%2)*M.sm*1.2,{c:C.muted,s:M.sm*0.9}); }); }
      /* envelope chart */
      var gx0=M.pad+M.sm*1.6, gx1=M.ph?W-M.pad-4:W-M.pad-aw-14, gy0=M.ph?by+ah+6:by+4, gy1=H-M.pad-M.sm*1.4, cgA=33, cgB=49, wA=1500, wB=wTop!=null?wTop+150:wA+1200;   /* a plain axis without the fact (no number on it) */
      function X(cg){ return gx0+(gx1-gx0)*(cg-cgA)/(cgB-cgA); } function Y(w){ return gy1-(gy1-gy0)*(w-wA)/(wB-wA); }
      box(g,gx0,gy0,gx1-gx0,gy1-gy0,4,K.surf(C,0.03),C.line,1);
      if(wTop!=null) [false,true].forEach(function(u){ if(u&&wu==null) return; var pts=[], w; for(w=wA;w<=env(0,u).top+1;w+=25) pts.push([X(env(w,u).f),Y(w)]); var e=env(env(0,u).top,u); pts.push([X(e.a),Y(e.top)]); pts.push([X(e.a),Y(wA)]);
        g.beginPath(); pts.forEach(function(p,j){ if(j) g.lineTo(p[0],p[1]); else g.moveTo(p[0],p[1]); }); g.lineTo(X(env(wA,u).f),Y(wA)); g.closePath();
        g.fillStyle=K.alpha(u?C.hyd:C.ctrl,u?0.16:0.12); g.fill(); g.strokeStyle=u?C.hyd:C.ctrl; g.lineWidth=1.4; g.stroke(); });
      if(wn!=null){ seg(g,gx0,Y(wn),gx1,Y(wn),K.alpha(C.power,0.7),1,[4,3]); K.tx(g,K.ft("weight.max_takeoff_landing"),gx1-4,Y(wn)-M.sm*0.7,{c:C.power,s:M.sm*0.9,a:"right",m:true}); }
      if(wu!=null&&!M.ph){ K.tx(g,SUTZ+" · "+K.ft("weight.utility_takeoff"),gx0+4,Y(wu)-M.sm*0.7,{c:C.hyd,s:M.sm*0.9,a:"left"}); }
      K.tx(g,SENV,gx0+4,gy1-M.sm*0.7,{c:C.muted,s:M.sm*0.9,a:"left"});
      /* take-off and landing points and the line between */
      var pT=[X(st.to.cg),Y(st.to.W)], pL=[X(st.ld.cg),Y(st.ld.W)]; K.flow(g,[pT,pL],st.ph,K.alpha(C.fuel,0.9),1.6,{dash:4,gap:4,v:14});
      dot(g,pL[0],pL[1],3.5,C.fuel); var pv=st.pv||st.cur, pp=[cl(X(pv.cg),gx0,gx1),cl(Y(pv.W),gy0,gy1)]; token(g,pp[0],pp[1],5,C,good); K.ping(g,pp[0],pp[1],7,st.ph,good);
      K.tx(g,SXAX,(gx0+gx1)/2,H-M.pad-M.sm*0.45,{c:C.muted,s:M.sm*0.9});
      var msg=st.bov?SBOV:st.wov?SOVW:st.inN==null?"":st.inN?SIN:SOUT; focus(g,(st.ldg?SLD:STO)+(msg?" · "+msg:""),W/2,fy,W,M,C,st.bov||st.wov||st.inN===false?C.power:st.inN==null?C.accent:C.hyd);
    },
    ro:function(st){ var p=st.cur, r=[[STOW,wbLb(p.W)+" · "+WB.ex],[STOM,K.nf(p.M,0)+" lb·in"],[WB.cgx,wbIn(p.cg)],[SB,wbLb(st.b)+(bLim!=null?" · ≤ "+K.ft("bag.area1_max"):"")],
      [SENV,st.inN==null?"—":st.inN?SIN:SOUT],[SFUEL,wbLb(st.ldg?FUEL-BURN:FUEL)]]; if(wn!=null) r.push([SOVW,st.wov?S.yes:S.no]); return r; }
  }; }; })();
LAB.stations_wb=function(P){ P=P||{}; var m=P.mode; return m==="jack"?wbJack():m==="weigh"?wbWeigh():m==="equip"?wbEquip():m==="limits"?wbLimits():m==="calc"?wbCalc():wbStations(); };
/*@@/c07@@*/
/*@@c08@@*/
/* =====================================================================================================================
   ground_handle — towing, tie-down in the wind, control positions while taxiing, after landing to secured.
   P = {mode: tow|tiedown|taxi|secure}. Verified: pedal steering and differential braking angles, demonstrated crosswind.
   The towing turn limit is not verified: it is shown as a zone with no number ("the value is in your aircraft manual").
   ===================================================================================================================== */
TT([["المناولة الأرضية","Ground handling"]]);
var GH={ wd:T("اتجاه الريح","Wind direction"), ws:T("سرعة الريح","Wind speed"), ped:T("التوجيه بالدواسات","Pedal steering"), dif:T("مع الفرملة التفاضلية","With differential braking"),
  xw:T("المكوّن الجانبي","Crosswind component"), hw:T("المكوّن الأمامي","Headwind component"), tw:T("ريح خلفية","Tailwind"), demo:T("أقصى ريح جانبية مُختبرة","Maximum demonstrated crosswind"),
  gen:T("قيمة عامة","Generic value") };
/* a point of the plan geometry (view units) drawn by K.top(x,y,len,hdg): returns canvas [x,y] */
function topPt(x,y,len,hdg,px,py){ var s=len/292, dx=(px-200)*s, dy=(py-170.8)*s, a=hdg*DEG, c=Math.cos(a), si=Math.sin(a); return [x+dx*c-dy*si,y+dx*si+dy*c]; }
/* wind streaks across a box, blowing FROM wd (deg clockwise from up) */
function windStreaks(g,x0,y0,w,h,wd,ws,t,col){ var a=(wd+180)*DEG, ux=Math.sin(a), uy=-Math.cos(a), L=Math.hypot(w,h), cx=x0+w/2, cy=y0+h/2, n=Math.round(10+ws*0.8), i;
  if(ws<=0.5) return; g.save(); g.beginPath(); g.rect(x0,y0,w,h); g.clip(); g.strokeStyle=col; g.lineCap="round";
  for(i=0;i<n;i++){ var d=((prn(i)*L+t*(20+ws*6))%L)-L/2, o=(prn(i+57)-0.5)*L, px=cx+ux*d-uy*o, py=cy+uy*d+ux*o, ln=8+ws*0.6; g.globalAlpha=0.25+0.4*prn(i+9); g.lineWidth=1.2;
    g.beginPath(); g.moveTo(px,py); g.lineTo(px-ux*ln,py-uy*ln); g.stroke(); }
  g.restore(); }
/* a control wheel seen from the seat: hub, two arms and grips, the column below */
function ghYoke(g,w,C){ var lw=Math.max(3,w*0.11); g.lineCap="round"; g.lineJoin="round"; seg(g,0,w*0.1,0,w*0.6,K.mix(C.ink,C.panel,0.45),lw*1.3);
  g.strokeStyle=C.ink; g.lineWidth=lw; [-1,1].forEach(function(sd){ g.beginPath(); g.moveTo(sd*w*0.25,0); g.lineTo(sd*w*0.78,0); g.quadraticCurveTo(sd*w,0,sd*w,-w*0.22); g.lineTo(sd*w,-w*0.5); g.stroke(); });
  box(g,-w*0.3,-w*0.14,w*0.6,w*0.28,w*0.1,K.mix(C.panel,C.ink,0.3),C.ink,1.2); }
function windArrow(g,cx,cy,R,wd,col,w){ var a=wd*DEG, sx=cx+Math.sin(a)*R, sy=cy-Math.cos(a)*R, ex=cx+Math.sin(a)*R*0.55, ey=cy-Math.cos(a)*R*0.55; K.arrow(g,sx,sy,ex,ey,col,w||3,10); }

/* --- tow: the tow bar turns the nosewheel; the path it will follow; steering ranges and the tow-limit zone (no number) --- */
var ghTow=(function(){
  var CAP=T("السحب: زاوية العجلة الأمامية","Towing: the nosewheel angle"), SANG=T("زاوية قضيب السحب","Tow bar angle"), SWALK=T("مراقبو الأجنحة","Wing walkers"),
    SNA=T("زاوية العجلة الأمامية","Nosewheel angle"), SRNG=T("المدى الحالي","Current range"), SIN1=T("ضمن مدى الدواسات","Within pedal steering"), SIN2=T("ضمن مدى الفرملة التفاضلية","Within differential braking"),
    SOUT=T("أبعد من مدى التوجيه: انتبه لحد السحب","Past the steering range: mind the tow limit"), STL=T("حد السحب","Tow limit"), STLV=T("القيمة من دليل طائرتك","The value is in your aircraft manual"),
    SNOW=T("بلا مراقبين: خطر اصطدام الجناح","No walkers: risk of a wingtip strike"), SPATH=T("المسار المتوقع","Expected path"), SBAR=T("قضيب السحب","Tow bar");
  return function(){ var b1=K.num("steer.bungee_deg"), b2=K.num("steer.diff_brake_deg"); return {
    ctl:[{k:"ang",ar:SANG,min:-45,max:45,step:1,v:18,f:function(v){ return K.nf(v,0)+"°"; }}], tog:[{k:"walk",ar:SWALK,v:true}],
    eq:[T("قضيب السحب يدير العجلة أبعد مما يسمح به نابض التوجيه","The tow bar can turn the wheel further than the steering spring"),T("نصف قطر الدوران ∝ المسافة بين العجلات ÷ ظل الزاوية","Turn radius ∝ wheelbase / tan(angle)")],
    init:function(st){ st.ph=0; st.av=st.ang; st.d=0; },
    calc:function(st){ var a=Math.abs(st.ang); st.zone=b1!=null&&a<=b1?1:b2!=null&&a<=b2?2:3; },
    step:function(st,dt){ st.ph+=dt; st.av=ez(st.av,st.ang,dt,4); st.d+=dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var inR=M.ph?0:Math.min(bh*0.36,W*0.14), len=Math.min(bh*0.8,W*0.42), cx=M.ph?W/2:W*0.56, cy=by+bh*0.5, a=st.av;
      /* ground dots */
      for(i=0;i<40;i++){ var gx=M.pad+prn(i)*(W-2*M.pad), gyy=by+((prn(i+40)*bh+st.d*14)%bh); dot(g,gx,gyy,1.2,K.alpha(C.ink,0.18)); }
      /* expected path: turn centre on the main axle line */
      var nw=topPt(cx,cy,len,0,200,88), mw=topPt(cx,cy,len,0,200,172), wb=mw[1]-nw[1], pts=[];
      if(Math.abs(a)>0.5){ var R=wb/Math.tan(Math.abs(a)*DEG), sg=a>0?1:-1, ccx=mw[0]+sg*R, ccy=mw[1], r0=Math.hypot(nw[0]-ccx,nw[1]-ccy), a0=Math.atan2(nw[1]-ccy,nw[0]-ccx);
        for(i=0;i<=30;i++){ var aa=a0+sg*i/30*Math.min(2.2,bh*1.2/r0); pts.push([ccx+Math.cos(aa)*r0,ccy+Math.sin(aa)*r0]); } }
      else for(i=0;i<=10;i++) pts.push([nw[0],nw[1]-i*bh*0.08]);
      g.save(); g.beginPath(); g.rect(0,by+M.sm,W,bh); g.clip(); K.flow(g,pts,st.ph,K.alpha(C.accent,0.7),2,{dash:6,gap:7,v:24}); g.restore();
      K.top(g,cx,cy,len,0,C,{});
      /* nosewheel and tow bar */
      g.save(); g.translate(nw[0],nw[1]); g.rotate(a*DEG); box(g,-len*0.012,-len*0.03,len*0.024,len*0.06,2,C.ink,null);
      var bl=len*0.2; seg(g,0,0,0,-bl,C.gear,3); dot(g,0,-bl,3,C.gear); g.restore();
      var tx=nw[0]+Math.sin(a*DEG)*len*0.2, ty=nw[1]-Math.cos(a*DEG)*len*0.2; K.personTop(g,tx,ty-len*0.03+Math.sin(st.ph*6)*1.2,len*0.035,a*DEG,C,{vest:C.gear});
      if(st.walk){ [14,386].forEach(function(px,k){ var p=topPt(cx,cy,len,0,px+(k?-6:6),150); K.personTop(g,p[0]+(k?1:-1)*len*0.03,p[1]+Math.sin(st.ph*5+k)*1.5,len*0.032,0,C,{vest:C.accent}); }); }
      /* inset: the angle arc with zones */
      if(inR>0){ var ix=M.pad+inR+6, iy=by+bh-inR*0.35-M.sm*1.6, A=function(d){ return (-90+d)*DEG; };
        g.save(); g.lineCap="butt";
        function arc(d0,d1,col,wid){ g.beginPath(); g.arc(ix,iy,inR,A(d0),A(d1)); g.strokeStyle=col; g.lineWidth=wid; g.stroke(); g.beginPath(); g.arc(ix,iy,inR,A(-d1),A(-d0)); g.stroke(); }
        if(b2!=null){ for(i=0;i<8;i++){ var d0=b2+i*(45-b2)/8; arc(d0,d0+(45-b2)/8+0.3,K.alpha(C.power,0.12+i*0.1),inR*0.16); } }
        if(b2!=null) arc(b1!=null?b1:0,b2,K.mix(C.panel,C.accent,0.7),inR*0.16); if(b1!=null) arc(0,b1,K.mix(C.panel,C.hyd,0.75),inR*0.16);
        g.restore();
        [[b1,C.hyd],[b2,C.accent]].forEach(function(q){ if(q[0]==null) return; [1,-1].forEach(function(sd){ var aa=A(sd*q[0]); seg(g,ix+Math.cos(aa)*inR*0.82,iy+Math.sin(aa)*inR*0.82,ix+Math.cos(aa)*inR*1.12,iy+Math.sin(aa)*inR*1.12,q[1],2); }); });
        if(b1!=null) K.tx(g,K.ft("steer.bungee_deg"),ix+Math.cos(A(b1))*inR*1.32,iy+Math.sin(A(b1))*inR*1.32,{c:C.hyd,s:M.sm*0.9,m:true});
        if(b2!=null) K.tx(g,K.ft("steer.diff_brake_deg"),ix+Math.cos(A(b2))*inR*1.36,iy+Math.sin(A(b2))*inR*1.36,{c:C.accent,s:M.sm*0.9,m:true});
        var na=A(a); seg(g,ix,iy,ix+Math.cos(na)*inR*0.9,iy+Math.sin(na)*inR*0.9,st.zone===3?C.power:C.ink,2.4); dot(g,ix,iy,3,C.ink);
        K.tx(g,STL+" · "+STLV,ix,iy+M.sm*1.2,{c:C.power,s:M.sm*0.9,mw:inR*2.6}); }
      focus(g,!st.walk&&Math.abs(st.ang)>5?SNOW:st.zone===1?SIN1:st.zone===2?SIN2:SOUT,W/2,fy,W,M,C,st.zone===3||!st.walk?C.power:st.zone===2?C.accent:C.hyd);
    },
    ro:function(st){ var r=[[SNA,K.nf(st.ang,0)+"° · "+GH.gen],[SRNG,st.zone===1?SIN1:st.zone===2?SIN2:SOUT]];
      if(b1!=null) r.push([GH.ped,"± "+K.ft("steer.bungee_deg")]); if(b2!=null) r.push([GH.dif,"± "+K.ft("steer.diff_brake_deg")]); r.push([STL,STLV]); return r; }
  }; }; })();

/* --- tiedown: three ropes, chocks and the control lock; the wind turns and the rope on the windward side takes the load --- */
var ghTie=(function(){
  var CAP=T("الربط بالأرض في الريح","Tying down in the wind"), SLOCK=T("قفل أدوات التحكم","Control lock"), SCHK=T("حواجز العجلات","Wheel chocks"),
    SLW=T("حبل الجناح الأيسر","Left wing rope"), SRW=T("حبل الجناح الأيمن","Right wing rope"), STR=T("حبل الذيل","Tail rope"), SMOST=T("الحبل الأكثر حملاً","Most loaded rope"),
    SNOL=T("بلا قفل: الأسطح تضربها الريح","No lock: the wind slams the surfaces"), SNOC=T("بلا حواجز: قد تتحرك الطائرة","No chocks: the aircraft can roll"), SCALM=T("الريح هادئة","Calm wind");
  return function(){ return {
    ctl:[{k:"wd",ar:GH.wd,min:0,max:350,step:10,v:60,f:function(v){ return K.nf(v,0)+"°"; }},{k:"ws",ar:GH.ws,min:0,max:40,step:1,v:22,f:function(v){ return K.nf(v,0)+" kt · "+GH.gen; }}],
    tog:[{k:"lock",ar:SLOCK,v:true},{k:"chk",ar:SCHK,v:true}],
    eq:[T("الريح من جانب ترفع الجناح المواجه لها، فيحمل حبله الحمل","Wind from one side lifts the windward wing: its rope carries the load"),T("حمل الحبل ∝ مربع سرعة الريح (نسبي)","Rope load ∝ wind speed² (relative)")],
    init:function(st){ st.ph=0; st.wv=st.wd; },
    calc:function(st){ var a=st.wd*DEG, q=st.ws*st.ws/1600, c=Math.cos(a), s=Math.sin(a);
      st.L=[q*(0.5*Math.max(0,c)+Math.max(0,-s)),q*(0.5*Math.max(0,c)+Math.max(0,s)),q*Math.max(0,-c)*0.8]; var m=0; for(var i=1;i<3;i++) if(st.L[i]>st.L[m]) m=i; st.mi=st.ws<3?-1:m;
      st.cw=st.ws*s; st.hw=st.ws*c; },
    step:function(st,dt){ st.ph+=dt; var d=((st.wd-st.wv+540)%360)-180; st.wv+=d*Math.min(1,dt*3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var len=Math.min(bh*0.86,W*0.36), cx=W/2, cy=by+bh*0.55, jig=!st.chk&&st.ws>10?Math.sin(st.ph*3.1)*st.ws*0.08:0;
      windStreaks(g,M.pad,by,W-2*M.pad,bh,st.wv,st.ws,st.ph,K.alpha(C.sys,0.9));
      /* anchors and ropes */
      var rings=[[104,158],[296,158],[200,326]], anc=[[-0.62,0.02],[0.62,0.02],[0,0.72]], names=[SLW,SRW,STR];
      K.top(g,cx,cy+jig,len,0,C,{});
      for(i=0;i<3;i++){ var rp=topPt(cx,cy+jig,len,0,rings[i][0],rings[i][1]), ax=cx+anc[i][0]*len*0.95, ay=cy+anc[i][1]*len+len*0.08, ld=st.L[i];
        var col=K.mix(C.muted,C.power,cl(ld*1.6,0,1)), slack=1-cl(ld*3,0,1), sag=slack*len*(0.05+0.025*Math.sin(st.ph*5+i*2.1)*cl(st.ws/12,0,1));
        g.beginPath(); g.moveTo(ax,ay); g.quadraticCurveTo((ax+rp[0])/2,(ay+rp[1])/2+sag,rp[0],rp[1]); g.strokeStyle=col; g.lineWidth=1.4+ld*4; g.stroke();
        box(g,ax-5,ay-5,10,10,2,K.mix(C.panel,C.ink,0.5),null); dot(g,rp[0],rp[1],2.6,C.ink);
        if(i===st.mi) K.ping(g,rp[0],rp[1],7,st.ph,C.power); }
      /* chocks */
      if(st.chk) [157,243].forEach(function(px){ var p=topPt(cx,cy+jig,len,0,px,172); box(g,p[0]-len*0.03,p[1]-len*0.06,len*0.06,len*0.022,2,C.accent,null); box(g,p[0]-len*0.03,p[1]+len*0.04,len*0.06,len*0.022,2,C.accent,null); });
      /* control surfaces flapping without the lock */
      if(!st.lock&&st.ws>2){ var fl=Math.sin(st.ph*11)*cl(st.ws/25,0.3,1);
        [[60,182,1],[340,182,-1]].forEach(function(q){ var p=topPt(cx,cy+jig,len,0,q[0],q[1]); box(g,p[0]-len*0.09,p[1]-len*0.012+fl*q[2]*len*0.02,len*0.18,len*0.024,2,K.alpha(C.power,0.8),null); });
        var pe=topPt(cx,cy+jig,len,0,200,338); box(g,pe[0]-len*0.17,pe[1]-len*0.012+fl*len*0.02,len*0.34,len*0.024,2,K.alpha(C.power,0.8),null); }
      else if(st.lock){ var pl=topPt(cx,cy+jig,len,0,190,116); K.tick(g,pl[0],pl[1],Math.max(5,len*0.025),C); }
      var cr=Math.min(bh*0.17,36), ccx=M.pad+cr+4, ccy=by+cr+4; ring(g,ccx,ccy,cr,K.alpha(C.ink,0.35),1.2); K.top(g,ccx,ccy+cr*0.1,cr*1.1,0,C,{al:0.7}); windArrow(g,ccx,ccy,cr*1.0,st.wv,C.sys,2.6);
      if(!M.ph) K.tx(g,GH.wd+" · "+K.nf(st.wd,0)+"°",ccx+cr+6,ccy,{c:C.sys,s:M.sm,a:"left"});
      focus(g,!st.lock&&st.ws>2?SNOL:!st.chk&&st.ws>10?SNOC:st.mi<0?SCALM:SMOST+": "+names[st.mi],W/2,fy,W,M,C,(!st.lock&&st.ws>2)||(!st.chk&&st.ws>10)?C.power:C.accent);
    },
    ro:function(st){ return [[SLW,K.nf(st.L[0]*100,0)+" % · "+S.rel],[SRW,K.nf(st.L[1]*100,0)+" % · "+S.rel],[STR,K.nf(st.L[2]*100,0)+" % · "+S.rel],
      [SMOST,st.mi<0?S.none:[SLW,SRW,STR][st.mi]],[GH.xw,K.nf(Math.abs(st.cw),0)+" kt"]]; }
  }; }; })();

/* --- taxi: wind quadrants and the control wheel / elevator / aileron positions (FAA airplane flying handbook rule) --- */
var ghTaxi=(function(){
  var CAP=T("الدرج في الريح: أوضاع أدوات التحكم","Taxiing in wind: control positions"), SYOKE=T("المقود","Control wheel"), SELEV=T("الرافع","Elevator"), SAIL=T("الجنيحات","Ailerons"),
    SINTO=T("نحو الريح","Into the wind"), SAWAY=T("بعيداً عن الريح","Away from the wind"), SNEU=T("محايد","Neutral"), SFWD=T("إلى الأمام","Forward"), SQH=T("ريح أمامية مائلة","Quartering headwind"),
    SQT=T("ريح خلفية مائلة","Quartering tailwind"), SHEAD=T("ريح أمامية","Headwind"), STAIL=T("ريح خلفية","Tailwind"), SCROSS=T("ريح جانبية","Crosswind"), SOVD=T("فوق المُختبرة (ليست حداً)","Above the demonstrated value (not a limit)"),
    SYIN=T("المقود نحو الريح","Wheel into the wind"), SYAW=T("المقود بعيداً عن الريح","Wheel away from the wind"), SYN=T("المقود محايد","Wheel neutral"), SLEFT=T("يسار","Left"), SRIGHT=T("يمين","Right"), SUP=T("أعلى","Up"), SDN=T("أسفل","Down");
  return function(){ var demo=K.num("wind.max_demo_xwind"); return {
    ctl:[{k:"wd",ar:GH.wd,min:0,max:350,step:10,v:310,f:function(v){ return K.nf(v,0)+"°"; }},{k:"ws",ar:GH.ws,min:0,max:30,step:1,v:12,f:function(v){ return K.nf(v,0)+" kt · "+GH.gen; }}],
    eq:[T("ريح من الأمام: المقود نحو الريح والرافع محايد","Headwind quarter: wheel into the wind, elevator neutral"),T("ريح من الخلف: المقود بعيداً عن الريح والرافع إلى الأسفل (المقود إلى الأمام)","Tailwind quarter: wheel away from the wind, elevator down (wheel forward)"),T("الريح العرضية = V × sin θ؛ الريح الأمامية = V × cos θ","Crosswind = V × sin θ; headwind = V × cos θ")],
    init:function(st){ st.ph=0; st.rv=0; st.ev=0; st.wv=st.wd; },
    calc:function(st){ var a=st.wd*DEG, s=Math.sin(a), c=Math.cos(a); st.cw=st.ws*s; st.hw=st.ws*c; st.roll=st.ws<1?0:cl((c>=-0.02?1:-1)*s*1.3,-1,1); st.el=st.ws<1||c>=-0.02?0:cl(-c*1.4,0,1);
      st.q=st.ws<1?-1:Math.abs(s)<0.2?(c>0?0:1):Math.abs(c)<0.2?2:(c>0?3:4); },
    step:function(st,dt){ st.ph+=dt; st.rv=ez(st.rv,st.roll,dt,4); st.ev=ez(st.ev,st.el,dt,4); var d=((st.wd-st.wv+540)%360)-180; st.wv+=d*Math.min(1,dt*3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var R=Math.min(bh*0.44,W*0.2), dcx=W-M.pad-R-M.sm*1.6, dcy=by+bh*0.5;
      /* wind dial: headwind quadrants vs tailwind quadrants */
      [[-90,0,C.hyd],[0,90,C.hyd],[90,180,C.accent],[180,270,C.accent]].forEach(function(q,k){ var a0=(q[0]-90)*DEG, a1=(q[1]-90)*DEG, on=(st.wd>=((q[0]+360)%360)&&st.wd<((q[1]+360)%360||360))||(q[0]<0&&st.wd>=270);
        g.beginPath(); g.moveTo(dcx,dcy); g.arc(dcx,dcy,R,a0,a1); g.closePath(); g.fillStyle=K.alpha(q[2],on?0.3:0.1); g.fill(); });
      ring(g,dcx,dcy,R,K.alpha(C.ink,0.4),1.2); seg(g,dcx-R,dcy,dcx+R,dcy,K.alpha(C.ink,0.25),1); seg(g,dcx,dcy-R,dcx,dcy+R,K.alpha(C.ink,0.25),1);
      windStreaks(g,dcx-R,dcy-R,R*2,R*2,st.wv,st.ws,st.ph,K.alpha(C.sys,0.8));
      K.top(g,dcx,dcy,R*1.15,0,C,{});
      windArrow(g,dcx,dcy,R*1.05,st.wv,C.sys,3.2);
      if(!M.ph){ K.tx(g,SHEAD,dcx,dcy-R-M.sm*0.7,{c:C.hyd,s:M.sm}); K.tx(g,STAIL,dcx,dcy+R+M.sm*0.8,{c:C.accent,s:M.sm}); }
      /* control wheel (front view) rotated, column forward shown by a side bar; ailerons rear view; elevator side view */
      var px0=M.pad, pw=dcx-R-M.sm*2-px0, ycx=px0+pw*0.5, ycy=by+bh*0.3, yw=Math.min(pw*0.3,bh*0.17), rv=st.rv*35*DEG;
      g.save(); g.translate(ycx,ycy); g.globalAlpha=0.18; ghYoke(g,yw,C); g.globalAlpha=1; g.rotate(rv); ghYoke(g,yw,C); g.restore();

      if(Math.abs(st.rv)>0.08){ var ad=st.rv>0?1:-1; g.beginPath(); g.arc(ycx,ycy,yw*1.3,(-90-ad*10)*DEG,(-90+ad*40)*DEG,ad<0); g.strokeStyle=C.accent; g.lineWidth=2; g.stroke(); }
      K.tx(g,SYOKE+" · "+(Math.abs(st.roll)<0.05?SNEU:(st.hw>=-0.1?SINTO:SAWAY)),ycx,ycy+yw*0.95+M.sm*0.4,{c:C.ink,s:M.sm,w:600,mw:pw});
      /* ailerons rear view */
      var ay=by+bh*0.66, aw=Math.min(pw*0.44,bh*0.6); seg(g,ycx-aw,ay,ycx+aw,ay,K.mix(C.panel,C.struct,0.7),4); box(g,ycx-6,ay-6,12,12,3,K.mix(C.panel,C.struct,0.5),null);
      [-1,1].forEach(function(sd){ var dd=sd*st.rv*14*DEG, x0=ycx+sd*aw*0.62, l=aw*0.36; seg(g,x0,ay,x0+sd*l*Math.cos(dd),ay-l*Math.sin(dd),C.ctrl,3.4); });
      /* elevator side view */
      var ex=ycx, ey=by+bh*0.86, el=st.ev*20*DEG; seg(g,ex-aw*0.5,ey,ex,ey,K.mix(C.panel,C.struct,0.7),4); seg(g,ex,ey,ex+aw*0.3*Math.cos(el),ey+aw*0.3*Math.sin(el),C.ctrl,3.4);
      if(!M.ph){ K.tx(g,SAIL,ycx,ay-M.sm*1.3,{c:C.muted,s:M.sm}); K.tx(g,SELEV+" · "+(st.ev>0.05?SDN:SNEU),ex+aw*0.36,ey,{c:C.muted,s:M.sm,a:"left"}); }
      var qn=[SHEAD,STAIL,SCROSS,SQH,SQT][st.q]||S.none;
      focus(g,st.q<0?S.none:qn+" · "+(Math.abs(st.roll)<0.05?SYN:(st.hw>=-0.1?SYIN:SYAW)),W/2,fy,W,M,C,st.hw>=-0.1?C.hyd:C.accent);
    },
    ro:function(st){ var r=[[GH.xw,K.nf(Math.abs(st.cw),1)+" kt"],[GH.hw,(st.hw<0?"−":"")+K.nf(Math.abs(st.hw),1)+" kt"+(st.hw<-0.05?" · "+GH.tw:"")],
      [SYOKE,Math.abs(st.roll)<0.05?SNEU:(st.hw>=-0.1?SINTO:SAWAY)],[SELEV,st.el>0.05?SFWD:SNEU]];
      if(demo!=null) r.push([GH.demo,K.ft("wind.max_demo_xwind")+(Math.abs(st.cw)>demo?" · "+SOVD:"")]); if(K.ft("steer.bungee_deg")) r.push([GH.ped,"± "+K.ft("steer.bungee_deg")]); return r; }
  }; }; })();

/* --- secure: after landing → secured, step by step on a small airport plan --- */
var ghSecure=(function(){
  var CAP=T("بعد الهبوط حتى التأمين","After landing to secured"), SNEXT=S.next;
  var STEPS=[["اخرج من المدرج كلياً","Exit the runway completely"],["قائمة ما بعد الهبوط","After-landing checklist"],["ادرج إلى الموقف","Taxi to parking"],["أوقف المحرك وفق القائمة","Shut down by the checklist"],
    ["نزول الركاب بعد توقف المروحة","Passengers leave after the propeller stops"],["اربط وضع الحواجز وقفل التحكم","Tie down, chock and fit the control lock"],["ضع الأغطية","Fit the covers"],["الفحص بعد الطيران وسجّل العيوب","Post-flight inspection, record defects"]];
  TT(STEPS); var N=STEPS.length, LB=STEPS.map(function(s,i){ return JP([(i+1)+" / "+N,(i+1)+" / "+N],s)[0]; });
  var SHOLD=T("خط الانتظار","Holding line"), SRWY=T("المدرج","Runway"), SAPR=T("الموقف","Parking"), SDONE=T("الطائرة مؤمَّنة","Aircraft secured");
  /* path in a unit box: runway along the top, taxiway down the start side, apron at the bottom */
  var PATH=[[0.15,0.14],[0.62,0.14],[0.78,0.2],[0.8,0.36],[0.8,0.6],[0.72,0.78],[0.5,0.82],[0.36,0.8]], STOPAT=[3.2,3.2,7,7,7,7,7,7];
  function pAt(u){ var i=Math.min(PATH.length-2,Math.floor(u)), f=cl(u-i,0,1); return [lerp(PATH[i][0],PATH[i+1][0],f),lerp(PATH[i][1],PATH[i+1][1],f),Math.atan2(PATH[i+1][1]-PATH[i][1],PATH[i+1][0]-PATH[i][0])]; }
  return function(){ return {
    ctl:[{k:"i",ar:S.step,min:0,max:N-1,step:1,v:0,f:function(v){ return LB[v|0]; }}], act:{ar:SNEXT,fn:function(st){ st.i=(st.i+1)%N; }},
    eq:[T("أخلِ المدرج أولاً ثم القائمة","Clear the runway first, then the checklist"),T("يجب أن تتوقف المروحة قبل أن ينزل أحد","The propeller must be stopped before anyone leaves")],
    init:function(st){ st.ph=0; st.u=0; st.prop=1; },
    calc:function(st){ st.i=Math.round(cl(st.i,0,N-1)); },
    step:function(st,dt){ st.ph+=dt; var tg=STOPAT[st.i]; if(st.i===0&&st.u>=tg-0.01) st.u=0; st.u=st.u<tg?Math.min(tg,st.u+dt*0.9):Math.max(tg,st.u-dt*3); st.prop=ez(st.prop,st.i>=3?0:1,dt,2); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var listW=M.ph?0:Math.min(W*0.34,230), x0=M.pad, w=W-2*M.pad-listW-(listW?12:0), X=function(u){ return x0+u*w; }, Y=function(v){ return by+v*bh; };
      /* runway, taxiway, holding line, apron */
      box(g,X(0.02),Y(0.06),w*0.96,bh*0.16,3,K.mix(C.panel,C.ink,0.18),null); for(i=0;i<10;i++) box(g,X(0.06+i*0.09),Y(0.135),w*0.05,2,1,K.alpha(C.panel,0.9),null);
      box(g,X(0.74),Y(0.2),w*0.12,bh*0.6,2,K.mix(C.panel,C.ink,0.12),null); box(g,X(0.2),Y(0.68),w*0.62,bh*0.26,4,K.mix(C.panel,C.ink,0.08),C.line,1);
      var hy=Y(0.3); seg(g,X(0.74),hy,X(0.86),hy,C.accent,2.4); seg(g,X(0.74),hy+5,X(0.86),hy+5,C.accent,2.4,[5,4]);
      if(!M.ph){ K.tx(g,SRWY,X(0.04),Y(0.04),{c:C.muted,s:M.sm,a:"left"}); K.tx(g,SHOLD,X(0.72),hy+2,{c:C.accent,s:M.sm*0.9,a:"right"}); K.tx(g,SAPR,X(0.24),Y(0.95),{c:C.muted,s:M.sm,a:"left"}); }
      /* the aircraft */
      var p=pAt(st.u), ax=X(p[0]), ay=Y(p[1]), len=Math.min(bh*0.2,w*0.12), hdg=p[2]/DEG+90;
      K.top(g,ax,ay,len,hdg,C,{}); var np=topPt(ax,ay,len,hdg,200,56);
      if(st.prop>0.05){ g.save(); g.globalAlpha=st.prop*0.5; g.beginPath(); g.arc(np[0],np[1],len*0.12,0,PI2); g.fillStyle=K.alpha(C.ink,0.35); g.fill(); g.restore(); seg(g,np[0]-Math.cos(st.ph*30)*len*0.12,np[1]-Math.sin(st.ph*30)*len*0.12,np[0]+Math.cos(st.ph*30)*len*0.12,np[1]+Math.sin(st.ph*30)*len*0.12,K.alpha(C.ink,st.prop),2); }
      if(st.i===1) K.ping(g,ax,ay,len*0.3,st.ph,C.accent);
      if(st.i>=4){ for(i=0;i<2;i++){ var f=((st.ph*0.35+i*0.5)%1), pp=topPt(ax,ay,len,hdg,i?250:150,140); K.personTop(g,pp[0]+(i?1:-1)*f*len*0.4,pp[1]+f*len*0.25,len*0.06,0,C,{vest:C.ctrl}); } }
      if(st.i>=5){ [[104,158],[296,158],[200,326]].forEach(function(r,k){ var rp=topPt(ax,ay,len,hdg,r[0],r[1]), d=k===2?[0,len*0.25]:[(k?1:-1)*len*0.25,len*0.05]; seg(g,rp[0],rp[1],rp[0]+d[0],rp[1]+d[1],C.ink,1.4); box(g,rp[0]+d[0]-3,rp[1]+d[1]-3,6,6,1,C.ink,null); });
        [157,243].forEach(function(px){ var cp=topPt(ax,ay,len,hdg,px,172); dot(g,cp[0],cp[1],2.6,C.accent); }); }
      if(st.i>=6){ var pc=topPt(ax,ay,len,hdg,130,150); dot(g,pc[0],pc[1],3.5,C.power); }
      if(st.i>=7){ var oa=st.ph*0.8, ox=ax+Math.cos(oa)*len*0.75, oy=ay+Math.sin(oa)*len*0.55; K.personTop(g,ox,oy,len*0.06,oa+Math.PI/2,C,{vest:C.accent}); }
      /* the step list */
      if(listW){ var lx1=W-M.pad, rowH=Math.min(M.sm*2.2,bh/N), ly=by+(bh-rowH*N)/2;
        for(i=0;i<N;i++){ var yy=ly+rowH*(i+0.5), on=i===st.i, done=i<st.i; if(on) box(g,lx1-listW,yy-rowH/2+1,listW,rowH-2,5,K.alpha(C.accent,0.14),C.accent,1);
          if(done) K.tick(g,lx1-listW+10,yy,5,C); else dot(g,lx1-listW+10,yy,3,on?C.accent:K.alpha(C.ink,0.3));
          K.tx(g,STEPS[i][0],lx1-8,yy,{c:on?C.ink:done?C.muted:K.alpha(C.ink,0.55),s:M.sm*0.92,a:"right",w:on?700:400,mw:listW-28}); } }
      focus(g,st.i===N-1?LB[st.i]:LB[st.i],W/2,fy,W,M,C,C.accent);
    },
    ro:function(st){ return [[S.step,LB[st.i]],[S.nxt,st.i<N-1?STEPS[st.i+1][0]:SDONE]]; }
  }; }; })();
LAB.ground_handle=function(P){ P=P||{}; var m=P.mode; return m==="tiedown"?ghTie():m==="taxi"?ghTaxi():m==="secure"?ghSecure():ghTow(); };
/*@@/c08@@*/
/*@@c09@@*/
/* =====================================================================================================================
   controls — the three axes, ailerons and adverse yaw, elevator and trim tab, rudder and steering bungee, surface balance,
   control column and lock. P = {surf: axes|aileron|elevator|rudder|balance|yoke}. No travel limits (not verified): deflections are relative.
   ===================================================================================================================== */
TT([["أسطح التحكم","Flight controls"]]);
var CT={ roll:T("التدحرج","Roll"), pitch:T("وضع المقدمة","Pitch"), yaw:T("الانعراج","Yaw"), ail:T("الجنيحان","Ailerons"), elev:T("دفة الارتفاع","Elevator"), rud:T("دفة الاتجاه","Rudder"),
  up:T("أعلى","Up"), dn:T("أسفل","Down"), left:T("يساراً","Left"), right:T("يميناً","Right"), neu:T("محايد","Neutral"), lock:T("قفل أدوات التحكم","Control lock"), locked:T("مقفل","Locked"),
  free:T("حر","Free"), rel:S.rel, wheel:T("عجلة التحكم","Control wheel"), ped:T("الدواسة","Pedal"), rearv:T("منظر من الخلف","Rear view"), sidev:T("منظر جانبي","Side view"), topv:T("منظر علوي","Top view") };
function pct(v){ return K.nf(Math.abs(v),0)+" %"; }
/* a point of the side geometry drawn by K.icon(x,y,len,pitch): canvas [x,y] */
function icPt(x,y,len,pitch,vx,vy){ var c=K.geo("side"), f=c.bb, s=len/(f[2]-f[0]), cx=f[0]+(f[2]-f[0])*0.42, cy=f[1]+(f[3]-f[1])*0.5, a=pitch*DEG, dx=(vx-cx)*s, dy=(vy-cy)*s;
  return [x+dx*Math.cos(a)-dy*Math.sin(a),y+dx*Math.sin(a)+dy*Math.cos(a)]; }
/* rear view schematic: high wing, struts, fin, gear; ail = −1..1 (positive = right roll: right aileron up); bank deg */
function rearView(g,cx,cy,span,bank,C,o){ o=o||{}; var hs=span/2, fr=span*0.075, ail=o.ail||0, i;
  g.save(); g.translate(cx,cy); g.rotate(bank*DEG); g.lineCap="round";
  var body=K.mix(C.panel,C.struct,0.45), ink=K.mix(C.panel,C.ink,0.6);
  seg(g,-hs*0.3,-fr*0.25,hs*0.3,-fr*0.25,K.mix(C.panel,C.struct,0.35),Math.max(2,span*0.012));
  [-1,1].forEach(function(sd){ seg(g,sd*fr*0.8,fr*0.35,sd*hs*0.45,-fr*0.95,ink,1.4); seg(g,sd*fr*0.5,fr*0.8,sd*fr*2.4,fr*2.2,ink,1.6); dot(g,sd*fr*2.4,fr*2.4,Math.max(2.5,fr*0.35),ink); });
  g.beginPath(); g.arc(0,0,fr,0,PI2); g.fillStyle=body; g.fill(); g.strokeStyle=ink; g.lineWidth=1; g.stroke();
  seg(g,0,-fr,0,-fr*3.4,body,Math.max(3,span*0.02));
  var wy=-fr*0.95; seg(g,-hs,wy,hs,wy,body,Math.max(4,span*0.03));
  [-1,1].forEach(function(sd){ var d=ail*sd*Math.max(3,span*0.03)*(o.k||1), x0=sd*hs*0.6, x1=sd*hs*0.96; box(g,Math.min(x0,x1),wy-d-Math.max(2,span*0.012),Math.abs(x1-x0),Math.max(3,span*0.024),2,o.col||C.ctrl,null); });
  g.restore(); }
function rotArc(g,cx,cy,r,dir,t,col){ if(Math.abs(dir)<0.05) return; var sg=dir>0?1:-1, a0=-Math.PI/2-0.9, pts=[]; for(var i=0;i<=16;i++){ var a=a0+i/16*1.8; pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]); }
  if(sg<0) pts.reverse(); K.flow(g,pts,t,col,2,{dash:5,gap:5,v:14+Math.abs(dir)*20}); var e=pts[pts.length-1], p=pts[pts.length-2]; K.arrow(g,p[0],p[1],e[0],e[1],col,2,7); }

/* --- axes: three views, each surface and its axis; the attitude follows --- */
var ctAxes=(function(){
  var CAP=T("ثلاثة محاور وثلاثة أسطح","Three axes, three surfaces"), SFLAP=T("القلابات إلى أقصاها","Flaps fully down"), SFL=T("القلابات","Flaps"), SUPF=T("مرفوعة","Up"),
    SLON=T("المحور الطولي","Longitudinal axis"), SLAT=T("المحور العرضي","Lateral axis"), SVER=T("المحور العمودي","Vertical axis"), SNU=T("الأنف يرتفع","Nose up"), SND=T("الأنف ينخفض","Nose down"),
    SBR=T("يميل يميناً","Banks right"), SBL=T("يميل يساراً","Banks left"), SYR=T("الأنف إلى اليمين","Nose right"), SYL=T("الأنف إلى اليسار","Nose left"), SLEV=T("مستوية","Level");
  return function(){ return {
    ctl:[{k:"roll",ar:CT.roll,min:-100,max:100,step:5,v:40,f:function(v){ return K.nf(v,0)+" %"; }},{k:"pitch",ar:CT.pitch,min:-100,max:100,step:5,v:30,f:function(v){ return K.nf(v,0)+" %"; }},
      {k:"yaw",ar:CT.yaw,min:-100,max:100,step:5,v:0,f:function(v){ return K.nf(v,0)+" %"; }}], tog:[{k:"flap",ar:SFLAP,v:false}],
    eq:[T("الجنيحات ← دوران حول المحور الطولي","Ailerons → roll about the longitudinal axis"),T("الرافع ← انحدار حول المحور العرضي","Elevator → pitch about the lateral axis"),T("الدفة ← انعراج حول المحور العمودي","Rudder → yaw about the vertical axis")],
    init:function(st){ st.ph=0; st.bv=0; st.pv=0; st.yv=0; st.fv=0; },
    step:function(st,dt){ st.ph+=dt; st.bv=ez(st.bv,st.roll*0.3,dt,2.5); st.pv=ez(st.pv,st.pitch*0.12,dt,2.5); st.yv=ez(st.yv,st.yaw*0.15,dt,2.5); st.fv=ez(st.fv,st.flap?1:0,dt,3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, gap=8, pw=(W-2*M.pad-gap*2)/3, i;
      var titles=[[CT.ail,SLON],[CT.elev,SLAT],[CT.rud,SVER]], cols=[C.ctrl,C.ctrl,C.ctrl];
      for(i=0;i<3;i++){ var x0=W-M.pad-pw-(pw+gap)*i; box(g,x0,by,pw,bh,8,K.surf(C,0.03),C.line,1);
        K.tx(g,titles[i][0],x0+pw/2,by+M.sm*0.95,{c:C.ink,s:M.sm,w:700,mw:pw-6}); if(!M.ph) K.tx(g,titles[i][1],x0+pw/2,by+bh-M.sm*0.8,{c:C.muted,s:M.sm*0.92,mw:pw-6}); }
      /* 1: rear view, roll */
      var p1=W-M.pad-pw/2, cy=by+bh*0.52, sp=pw*0.86; rearView(g,p1,cy,sp,st.bv,C,{ail:st.roll/100}); dot(g,p1,cy,3,C.accent); rotArc(g,p1,cy,Math.min(pw*0.38,bh*0.34),st.roll/100,st.ph,C.accent);
      /* 2: side view, pitch */
      var p2=W-M.pad-pw*1.5-gap, ln=pw*0.86, e0=icPt(p2,cy,ln,st.pv,365,103), el=st.pitch/100*22*DEG; K.icon(g,p2,cy,ln,st.pv,C,{});
      var ea=st.pv*DEG-el, e1=[e0[0]+Math.cos(ea)*ln*0.045,e0[1]+Math.sin(ea)*ln*0.045]; seg(g,e0[0],e0[1],e1[0],e1[1],C.ctrl,3);
      if(st.fv>0.02){ var fl=K.num("flaps.max"), fa=st.pv*DEG+(fl!=null?fl:32)*st.fv*DEG, f0=icPt(p2,cy,ln,st.pv,166,66); seg(g,f0[0],f0[1],f0[0]+Math.cos(fa)*ln*0.05,f0[1]+Math.sin(fa)*ln*0.05,C.accent,3); }
      dot(g,icPt(p2,cy,ln,st.pv,150,95)[0],icPt(p2,cy,ln,st.pv,150,95)[1],3,C.accent); var cg=icPt(p2,cy,ln,st.pv,150,95); rotArc(g,cg[0],cg[1],Math.min(pw*0.36,bh*0.34),-st.pitch/100,st.ph,C.accent);
      /* 3: top view, yaw */
      var p3=W-M.pad-pw*2.5-gap*2, tl=Math.min(bh*0.6,pw*0.72), tc=by+bh*0.52; K.top(g,p3,tc,tl,st.yv,C,{});
      var r0=topPt(p3,tc,tl,st.yv,200,325), ra=(st.yv)*DEG, rd=-st.yaw/100*25*DEG, rl=tl*0.075; seg(g,r0[0],r0[1],r0[0]-Math.sin(ra+rd)*rl,r0[1]+Math.cos(ra+rd)*rl,C.ctrl,3);
      dot(g,p3,tc,3,C.accent); rotArc(g,p3,tc,Math.min(pw*0.4,bh*0.36),st.yaw/100,st.ph,C.accent);
      var msg=Math.abs(st.roll)>=Math.abs(st.pitch)&&Math.abs(st.roll)>=Math.abs(st.yaw)?(st.roll>0?SBR:st.roll<0?SBL:SLEV):Math.abs(st.pitch)>=Math.abs(st.yaw)?(st.pitch>0?SNU:SND):(st.yaw>0?SYR:SYL);
      focus(g,msg,W/2,fy,W,M,C,C.accent);
    },
    ro:function(st){ var fl=K.ft("flaps.max"); return [[CT.ail,pct(st.roll)+" · "+(st.roll>0?SBR:st.roll<0?SBL:CT.neu)],[CT.elev,pct(st.pitch)+" · "+(st.pitch>0?SNU:st.pitch<0?SND:CT.neu)],
      [CT.rud,pct(st.yaw)+" · "+(st.yaw>0?SYR:st.yaw<0?SYL:CT.neu)],[SFL,st.flap?(fl||SFLAP):SUPF]]; }
  }; }; })();

/* --- aileron: opposite movement, more lift and more drag on the down-aileron wing → adverse yaw; design and rudder reduce it --- */
var ctAil=(function(){
  var CAP=T("الجنيحان والانعراج المعاكس","Ailerons and adverse yaw"), SDES=T("تصميم يقلل الانعراج المعاكس","Design that reduces adverse yaw"), SCO=T("دواسة منسّقة","Coordinated rudder"),
    SADV=T("الانعراج المعاكس","Adverse yaw"), SRA=T("الجنيح الأيمن","Right aileron"), SLA=T("الجنيح الأيسر","Left aileron"), SLIFT=T("رفع أكبر","More lift"), SDRAG=T("سحب أكبر","More drag"),
    SNOSE=T("الأنف ينعرج عكس الانعطاف","The nose yaws against the turn"), SOK=T("انعطاف متناسق","Coordinated turn"), SRED=T("الانعراج المعاكس أقل","Less adverse yaw"), SNOR=T("لا دوران","No roll");
  return function(){ return {
    ctl:[{k:"roll",ar:CT.wheel,min:-100,max:100,step:5,v:60,f:function(v){ return K.nf(v,0)+" %"; }}], tog:[{k:"des",ar:SDES,v:false},{k:"co",ar:SCO,v:false}],
    eq:[T("الجنيح النازل: رفع أكثر ومقاومة مستحثة أكثر","Down aileron: more lift and more induced drag"),T("الانعراج المعاكس: تنحرف المقدمة نحو الجناح الصاعد","Adverse yaw: the nose swings toward the rising wing"),T("الدفة في اتجاه الانعطاف تلغيه","Rudder in the direction of the turn cancels it")],
    init:function(st){ st.ph=0; st.av=0; st.yv=0; },
    calc:function(st){ st.adv=st.roll/100*(st.des?0.35:1)*(st.co?0:1); },
    step:function(st,dt){ st.ph+=dt; st.av=ez(st.av,st.roll/100,dt,4); st.yv=ez(st.yv,-st.adv*14+(st.co?st.roll/100*4:0),dt,2.5); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i, a=st.av;
      var sp=M.ph?Math.min(W*0.8,bh*1.25):Math.min(W*0.62,bh*1.45), cx=W/2, cy=by+bh*0.3; rearView(g,cx,cy,sp,a*8,C,{ail:a,k:1.6});
      /* lift arrows: bigger on the down-aileron (rising) side */
      [-1,1].forEach(function(sd){ var lf=1-sd*a*0.55, x=cx+sd*sp*0.4, y=cy-sp*0.075*0.95+sd*Math.sin(a*8*DEG)*sp*0.4, L=bh*0.16*lf*(1+0.05*Math.sin(st.ph*4+sd));
        K.arrow(g,x,y-6,x,y-6-L,K.alpha(C.hyd,0.9),2.2,8); });
      if(!M.ph){ K.tx(g,CT.rearv,M.pad,by+M.sm*0.5,{c:C.muted,s:M.sm*0.9,a:"left"}); if(Math.abs(a)>0.1){ var sd2=a>0?-1:1; K.tx(g,SLIFT,cx+sd2*sp*0.4,cy-bh*0.3,{c:C.hyd,s:M.sm}); } }
      /* bottom: top view with drag arrows and the yaw; aileron sections */
      var tl=Math.min(bh*0.34,W*0.22), tx=W/2, ty=H-M.pad-tl*0.62; K.top(g,tx,ty,tl,st.yv,C,{});
      [-1,1].forEach(function(sd){ var p=topPt(tx,ty,tl,st.yv,200+sd*170,175), dr=(1-sd*a*0.6)*(st.des?(1-sd*a*0.6)*0.5+0.5:1), L=tl*0.18*dr; K.arrow(g,p[0],p[1]+3,p[0],p[1]+3+L,K.alpha(C.power,0.85),2,7); });
      if(Math.abs(st.yv)>0.5){ var nz=topPt(tx,ty,tl,st.yv,200,54); rotArc(g,tx,ty,tl*0.55,st.yv>0?1:-1,st.ph,st.co?C.hyd:C.power); }
      if(!M.ph){ var aw=Math.min(W*0.2,140), ah=aw*0.18;
        [[-1,SLA],[1,SRA]].forEach(function(q){ var sd=q[0], ax=sd<0?M.pad+aw*0.1:W-M.pad-aw*1.1, ay=H-M.pad-M.sm*2.6-ah, def=sd*a*20*DEG;
          g.beginPath(); g.moveTo(ax,ay); g.bezierCurveTo(ax+aw*0.1,ay-ah,ax+aw*0.45,ay-ah,ax+aw*0.7,ay-ah*0.2); g.lineTo(ax+aw*0.7,ay+ah*0.25); g.bezierCurveTo(ax+aw*0.4,ay+ah*0.4,ax+aw*0.1,ay+ah*0.35,ax,ay); g.fillStyle=K.mix(C.panel,C.struct,0.4); g.fill();
          var hx=ax+aw*0.72, hy=ay; g.save(); g.translate(hx,hy); g.rotate(-def); g.beginPath(); g.moveTo(st.des&&def>0?-aw*0.06:0,0); g.lineTo(aw*0.3,0); g.strokeStyle=C.ctrl; g.lineWidth=4; g.lineCap="round"; g.stroke();
          if(st.des&&def>0.05){ g.beginPath(); g.arc(-aw*0.03,ah*0.15,ah*0.25,0,PI2); g.fillStyle=K.alpha(C.power,0.6); g.fill(); } g.restore();
          K.tx(g,q[1]+" · "+(sd*a>0.05?CT.up:sd*a<-0.05?CT.dn:CT.neu),ax+aw*0.5,ay+ah+M.sm*1.1,{c:C.muted,s:M.sm*0.92,mw:aw+20}); }); }
      var msg=Math.abs(st.roll)<5?SNOR:st.co?SOK:st.des?SRED:SNOSE; focus(g,msg,W/2,fy,W,M,C,st.co||Math.abs(st.roll)<5?C.hyd:st.des?C.accent:C.power);
    },
    ro:function(st){ var r=st.roll/100; return [[CT.roll,Math.abs(st.roll)<5?CT.neu:(r>0?CT.right:CT.left)],[SRA,r>0.05?CT.up:r<-0.05?CT.dn:CT.neu],[SLA,r>0.05?CT.dn:r<-0.05?CT.up:CT.neu],
      [SADV,K.nf(Math.abs(st.adv)*100,0)+" % · "+CT.rel],[SCO,st.co?S.yes:S.no]]; }
  }; }; })();

/* --- elevator and its trim tab: the tab moves opposite and holds the elevator; the hand force goes to zero when trimmed --- */
var ctElev=(function(){
  var CAP=T("دفة الارتفاع ولسان الموازنة","Elevator and trim tab"), SPUSH=T("سحب ودفع العجلة","Wheel pull and push"), STRIM=T("الموازنة","Trim"), STAB=T("لسان الموازنة","Trim tab"),
    SFORCE=T("قوة اليد","Hand force"), SNOSE=T("الأنف","Nose"), SUPN=T("يرتفع","Rises"), SDNN=T("ينخفض","Drops"), STRIMMED=T("موزونة: اليد مرتاحة","Trimmed: no hand force"),
    SHOLD=T("اليد تمسك قوة","The hand holds a force"), SLOCKED=T("القفل مركّب: الدفة لا تتحرك","Lock fitted: the elevator does not move"), SOPP=T("عكس الدفة","Opposite the elevator"), SAIR=T("قوة الهواء على اللسان","Air force on the tab");
  return function(){ return {
    ctl:[{k:"pitch",ar:SPUSH,min:-100,max:100,step:5,v:40,f:function(v){ return K.nf(v,0)+" %"; }},{k:"trim",ar:STRIM,min:-100,max:100,step:5,v:0,f:function(v){ return K.nf(v,0)+" %"; }}],
    tog:[{k:"lock",ar:CT.lock,v:false}],
    eq:[T("لتبقى الحافة الخلفية للرافع مرفوعة يتحرك اللسان إلى الأسفل","To hold the elevator trailing edge up, the tab moves down"),T("الموازنة تزيل قوة اليد ولا تزيد فاعلية الرافع","Trim removes the hand force; it does not add elevator power")],
    init:function(st){ st.ph=0; st.ev=0; st.tv=0; st.pv=0; },
    calc:function(st){ st.el=st.lock?0:st.pitch/100; st.tab=st.lock?0:-st.trim/100; st.force=st.lock?0:(st.pitch-st.trim)/100; },
    step:function(st,dt){ st.ph+=dt; st.ev=ez(st.ev,st.el+(st.lock&&st.pitch?Math.sin(st.ph*30)*0.01:0),dt,4); st.tv=ez(st.tv,st.tab,dt,4); st.pv=ez(st.pv,st.el*8,dt,1.5); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var x0=M.pad+(M.ph?4:W*0.04), ch=Math.min(W*0.62,bh*2.1), cy=by+bh*0.48, th=ch*0.09, hx=x0+ch*0.58, el=-st.ev*22*DEG, eL=ch*0.32, tL=ch*0.1, ta=el-st.tv*28*DEG;
      /* flow lines bending with the elevator */
      for(i=-3;i<=3;i++){ if(i===0) continue; var yy=cy+i*th*1.25, bend=-st.ev*th*(1.6-Math.abs(i)*0.3)*(i<0?1:0.8), pts=[]; for(var j=0;j<=24;j++){ var u=j/24, xx=x0-ch*0.05+u*ch*1.15; pts.push([xx,yy+(u>0.55?bend*Math.pow((u-0.55)/0.45,1.4):0)]); }
        K.flow(g,pts,st.ph,K.alpha(C.sys,0.55),1.3,{dash:8,gap:10,v:40}); }
      /* stabilizer */
      g.beginPath(); g.moveTo(x0,cy); g.bezierCurveTo(x0+ch*0.05,cy-th,x0+ch*0.35,cy-th*0.9,hx,cy-th*0.45); g.lineTo(hx,cy+th*0.45); g.bezierCurveTo(x0+ch*0.35,cy+th*0.8,x0+ch*0.05,cy+th*0.8,x0,cy); g.fillStyle=K.mix(C.panel,C.struct,0.45); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1; g.stroke();
      /* elevator and tab */
      g.save(); g.translate(hx,cy); g.rotate(el); g.beginPath(); g.moveTo(0,-th*0.45); g.lineTo(eL,-th*0.08); g.lineTo(eL,th*0.08); g.lineTo(0,th*0.45); g.closePath(); g.fillStyle=K.alpha(C.ctrl,0.8); g.fill(); g.strokeStyle=C.ink; g.stroke();
      g.translate(eL,0); g.rotate(ta-el); box(g,0,-th*0.07,tL,th*0.14,2,C.accent,null); g.restore(); dot(g,hx,cy,3,C.ink);
      /* forces: tail force from the elevator, air force on the tab */
      var tfx=hx+eL*0.5, tfL=Math.abs(st.ev)*bh*0.2; if(tfL>3) K.arrow(g,tfx,cy,tfx,cy+(st.ev>0?1:-1)*tfL,C.power,2.4,8);
      var tp=[hx+Math.cos(el)*eL,cy+Math.sin(el)*eL]; if(Math.abs(st.tv)>0.05) K.arrow(g,tp[0]+tL*0.6,tp[1]+(st.tv>0?-1:1)*bh*0.18,tp[0]+tL*0.6,tp[1]+(st.tv>0?-1:1)*4,C.accent,2,7);
      if(!M.ph){ K.tx(g,CT.elev,hx+eL*0.45,cy-th-M.sm*1.6,{c:C.ctrl,s:M.sm}); K.tx(g,STAB,tp[0]+tL,tp[1]+(st.tv<-0.05?-1:1)*(th+M.sm*1.6),{c:C.accent,s:M.sm}); if(Math.abs(st.tv)>0.05) K.tx(g,SAIR,tp[0]+tL*0.6,tp[1]+(st.tv>0?-1:1)*(bh*0.18+M.sm),{c:C.accent,s:M.sm*0.9}); }
      /* side: small aircraft pitching, hand-force bar, trim wheel */
      var sx=W-M.pad-Math.min(W*0.14,90), sl=Math.min(W*0.22,bh*0.8,150); K.icon(g,sx,by+bh*0.2,sl,st.pv,C,{});
      var fx=sx, fb=by+bh*0.52, fw=Math.min(W*0.2,130), f=cl(st.force,-1,1); box(g,fx-fw/2,fb,fw,8,4,K.surf(C,0.08),C.line,1); seg(g,fx,fb-3,fx,fb+11,K.alpha(C.ink,0.5),1);
      if(Math.abs(f)>0.02) box(g,f>0?fx-fw/2*f:fx,fb,fw/2*Math.abs(f),8,4,Math.abs(f)>0.05?C.power:C.hyd,null);
      K.tx(g,SFORCE,fx,fb+M.sm*1.6,{c:C.muted,s:M.sm*0.92,mw:fw+20});
      var wx=sx, wy=by+bh*0.8, wr=Math.min(bh*0.12,22); box(g,wx-wr*0.45,wy-wr,wr*0.9,wr*2,4,K.mix(C.panel,C.ink,0.25),C.ink,1);
      for(i=0;i<6;i++){ var yy2=wy-wr+((i*wr/3+st.trim/100*wr*2+200*wr)%(wr*2)); seg(g,wx-wr*0.4,yy2,wx+wr*0.4,yy2,K.alpha(C.ink,0.5),1); }
      if(!M.ph) K.tx(g,STRIM,wx-wr*0.6,wy,{c:C.muted,s:M.sm*0.92,a:"right"});
      var msg=st.lock?SLOCKED:Math.abs(st.force)<0.03?STRIMMED:SHOLD; focus(g,msg,W/2,fy,W,M,C,st.lock?C.power:Math.abs(st.force)<0.03?C.hyd:C.accent);
    },
    ro:function(st){ return [[CT.elev,st.lock?CT.locked:(pct(st.pitch)+" · "+(st.pitch>0?CT.up:st.pitch<0?CT.dn:CT.neu))],[STAB,st.trim===0?CT.neu:((st.trim>0?CT.dn:CT.up)+" · "+SOPP)],
      [SFORCE,pct(st.force*100)+" · "+CT.rel],[SNOSE,st.lock||st.pitch===0?CT.neu:(st.pitch>0?SUPN:SDNN)]]; }
  }; }; })();

/* --- rudder and steering bungee: pedals move the rudder and, through springs, the nosewheel; in flight the wheel centres --- */
var ctRud=(function(){
  var CAP=T("دفة الاتجاه ونابض التوجيه","Rudder and steering bungee"), SGND=T("على الأرض","On the ground"), SBRK=T("فرملة تفاضلية","Differential braking"), SNW=T("العجلة الأمامية (تقريبي)","Nosewheel (approximate)"),
    SCEN=T("متمركزة","Centred"), SFLY=T("في الجو: العجلة متمركزة والنابض يتمدد","In flight: the wheel centres and the spring stretches"), SSPR=T("نابض التوجيه","Steering bungee"),
    SGT=T("الدواسة توجه العجلة عبر النابض","The pedal steers the wheel through the spring"), SBT=T("الفرملة تزيد زاوية الانعطاف","Braking tightens the turn");
  return function(){ var b1=K.num("steer.bungee_deg"), b2=K.num("steer.diff_brake_deg"); return {
    ctl:[{k:"yaw",ar:CT.ped,min:-100,max:100,step:5,v:60,f:function(v){ return K.nf(v,0)+" %"; }}], tog:[{k:"gnd",ar:SGND,v:true},{k:"brk",ar:SBRK,v:false}],
    eq:[T("الدواسة ← الكابلات ← الدفة؛ الدواسة ← النوابض المرنة ← عجلة المقدمة","Pedal → cables → rudder; pedal → bungee springs → nosewheel"),T("النابض يسمح للعجلة بالتأخر، والدعامة تعيدها إلى المنتصف حين تمتد","The spring lets the wheel lag; the strut centres it when extended")],
    init:function(st){ st.ph=0; st.nv=0; st.rv=0; st.hd=0; },
    calc:function(st){ var mx=st.brk?b2:b1; st.nw=!st.gnd||mx==null?0:st.yaw/100*mx; },
    step:function(st,dt){ st.ph+=dt; st.nv=ez(st.nv,st.nw,dt,3); st.rv=ez(st.rv,st.yaw/100,dt,4); st.hd=(st.hd+(st.gnd?st.nv*dt*0.8:st.rv*dt*4))%360; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var len=Math.min(bh*0.98,W*0.5), cx=M.ph?W/2:W*0.42, cy=by+bh*0.47;
      for(i=0;i<30;i++){ var a=(st.hd*DEG), gx=M.pad+prn(i)*(W-2*M.pad), gyy=by+((prn(i+30)*bh+st.ph*(st.gnd?12:30))%bh); dot(g,gx,gyy,1.1,K.alpha(C.ink,0.15)); }
      K.top(g,cx,cy,len,0,C,{al:0.55});
      var pd=topPt(cx,cy,len,0,200,106), nw=topPt(cx,cy,len,0,200,88), rh=topPt(cx,cy,len,0,200,325), pw=len*0.05;
      /* pedals: one forward, the other back */
      [-1,1].forEach(function(sd){ var off=-sd*st.rv*len*0.02; box(g,pd[0]+sd*pw-pw*0.35,pd[1]+off-pw*0.2,pw*0.7,pw*0.4,2,sd*st.rv>0?C.accent:K.mix(C.panel,C.ink,0.5),null);
        /* cables to the rudder horn */
        var hx=rh[0]+sd*len*0.035; seg(g,pd[0]+sd*pw,pd[1]+off,hx,rh[1]-len*0.01,K.alpha(C.ctrl,0.75),1.4);
        /* bungee spring from the pedal bar to the steering arm */
        var ax=nw[0]+sd*len*0.022, ay=nw[1]+len*0.012, stretch=!st.gnd?1:0; spring(g,pd[0]+sd*pw*0.8,pd[1]+off,ax,ay,5,len*0.008*(1-sd*st.rv*0.5*stretch),K.mix(C.fuel,C.power,stretch*Math.abs(st.rv)),1.6); });
      /* nosewheel and rudder */
      g.save(); g.translate(nw[0],nw[1]); g.rotate(st.nv*DEG); box(g,-len*0.012,-len*0.03,len*0.024,len*0.06,2,C.ink,null); g.restore();
      var rd=-st.rv*25*DEG, rl=len*0.075; seg(g,rh[0],rh[1],rh[0]-Math.sin(rd)*rl,rh[1]+Math.cos(rd)*rl,C.ctrl,3.4);
      if(st.gnd&&Math.abs(st.nv)>0.5){ var mw=topPt(cx,cy,len,0,200,172), wb=mw[1]-nw[1], R=wb/Math.tan(Math.abs(st.nv)*DEG), sg=st.nv>0?1:-1, cc=[mw[0]+sg*R,mw[1]], r0=Math.hypot(nw[0]-cc[0],nw[1]-cc[1]), a0=Math.atan2(nw[1]-cc[1],nw[0]-cc[0]), pts=[];
        for(i=0;i<=24;i++){ var aa=a0+sg*i/24*Math.min(1.6,bh*0.8/r0); pts.push([cc[0]+Math.cos(aa)*r0,cc[1]+Math.sin(aa)*r0]); } g.save(); g.beginPath(); g.rect(0,by+M.sm,W,bh); g.clip(); K.flow(g,pts,st.ph,K.alpha(C.accent,0.7),2,{dash:6,gap:6,v:22}); g.restore(); }
      if(st.brk&&st.gnd&&Math.abs(st.yaw)>5){ var bw=topPt(cx,cy,len,0,st.yaw>0?243:157,172); K.ping(g,bw[0],bw[1],len*0.03,st.ph,C.power); }
      /* side panel: ranges */
      if(!M.ph){ var px=W-M.pad, py=by+M.sm*1.2, lh=M.sm*1.7;
        K.tx(g,SSPR,px,py,{c:C.fuel,s:M.sm,w:700,a:"right"});
        if(b1!=null) K.tx(g,GH.ped+": ± "+K.ft("steer.bungee_deg"),px,py+lh,{c:C.ink,s:M.sm*0.95,a:"right"});
        if(b2!=null) K.tx(g,GH.dif+": ± "+K.ft("steer.diff_brake_deg"),px,py+lh*2,{c:C.ink,s:M.sm*0.95,a:"right"});
        K.tx(g,SNW+": "+(st.gnd?K.nf(st.nw,0)+"°":SCEN),px,py+lh*3.2,{c:C.accent,s:M.sm*0.95,a:"right",w:600}); }
      if(!M.ph){ var iw=Math.min(W*0.3,200), ih=bh*0.5, ix0=W-M.pad-iw, iy0=by+bh*0.48, icx=ix0+iw/2; box(g,ix0,iy0,iw,ih,8,K.surf(C,0.04),C.line,1);
        var pby=iy0+ih*0.2, aby=iy0+ih*0.62, pdx=st.rv*iw*0.06, wa=st.nv*DEG, arm=iw*0.18;
        seg(g,icx-iw*0.32,pby,icx+iw*0.32,pby,K.alpha(C.ink,0.3),1);
        [-1,1].forEach(function(sd){ var px2=icx+sd*iw*0.26, py2=pby-sd*pdx; box(g,px2-iw*0.06,py2-5,iw*0.12,10,3,sd*st.rv>0.02?C.accent:K.mix(C.panel,C.ink,0.5),null);
          var axx=icx+sd*arm*Math.cos(wa), ayy=aby+sd*arm*Math.sin(wa); var Lr=Math.hypot(axx-px2,ayy-py2), Ln=aby-pby, k=cl((Lr-Ln)/Ln,-0.4,0.4);
          spring(g,px2,py2+5,axx,ayy,6,iw*0.035*(1-k*1.5),k>0.03?C.power:k<-0.03?C.ctrl:C.fuel,1.8); });
        g.save(); g.translate(icx,aby); g.rotate(wa); seg(g,-arm,0,arm,0,C.ink,3); box(g,-iw*0.04,ih*0.06,iw*0.08,ih*0.22,3,K.mix(C.panel,C.ink,0.7),null); g.restore(); dot(g,icx,aby,3.5,C.ink);
        K.tx(g,SSPR,icx,iy0+ih-M.sm*0.7,{c:C.fuel,s:M.sm*0.9,mw:iw-8}); }
      focus(g,!st.gnd?SFLY:st.brk?SBT:SGT,W/2,fy,W,M,C,!st.gnd?C.fuel:C.accent);
    },
    ro:function(st){ var r=[[CT.ped,pct(st.yaw)+" · "+(st.yaw>0?CT.right:st.yaw<0?CT.left:CT.neu)],[CT.rud,pct(st.yaw)+" · "+CT.rel],[SNW,st.gnd?K.nf(st.nw,0)+"°":SCEN]];
      if(b1!=null) r.push([GH.ped,"± "+K.ft("steer.bungee_deg")]); if(b2!=null) r.push([GH.dif,"± "+K.ft("steer.diff_brake_deg")]); return r; }
  }; }; })();

/* --- balance: a surface on knife edges at its hinge; paint behind the hinge makes it tail-heavy; hinge moment = weight × distance --- */
var ctBal=(function(){
  var CAP=T("موازنة السطح بعد الطلاء","Surface balance after painting"), SPAINT=T("طلاء إضافي","Extra paint"), SPOS=T("بُعده خلف المفصل","Distance behind the hinge"), SREB=T("أعد الموازنة","Rebalance"),
    SHM=T("عزم المفصل","Hinge moment"), SBAL=T("متزن","Balanced"), STH=T("ثقيل من الخلف: يحتاج موازنة","Tail heavy: needs balancing"), SLIM=T("مدى مقبول (مثال)","Acceptable band (example)"),
    SBW=T("وزن الموازنة","Balance weight"), SHINGE=T("المفصل","Hinge"), SEQ=T("الوزن × المسافة","Weight × distance"), SSTAT=T("الحالة","Status");
  return function(){ return {
    ctl:[{k:"paint",ar:SPAINT,min:0,max:100,step:5,v:40,f:function(v){ return K.nf(v,0)+" % · "+CT.rel; }},{k:"pos",ar:SPOS,min:10,max:100,step:5,v:70,f:function(v){ return K.nf(v,0)+" % · "+CT.rel; }}],
    tog:[{k:"reb",ar:SREB,v:false}],
    eq:[T("عزم المفصل = الوزن × المسافة خلف المفصل (نسبي)","Hinge moment = weight × distance behind the hinge (relative)"),T("افحص الاتزان الساكن لسطح التحكم بعد طلائه أو إصلاحه","Check static balance after any paint or repair on a control surface")],
    init:function(st){ st.ph=0; st.av=0; st.aw=0; },
    calc:function(st){ st.m=st.paint*st.pos/100*(st.reb?0:1); st.over=st.m>15; },
    step:function(st,dt){ st.ph+=dt; var tg=cl(st.m*0.25,0,14), a=(tg-st.av)*30-st.aw*4; st.aw+=a*dt; st.av+=st.aw*dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var cl0=Math.min(W*0.62,bh*2.2), hx=M.pad+(W-2*M.pad)*0.32, hy=by+bh*0.42, th=cl0*0.1, ang=st.av*DEG;
      /* stand with knife edges */
      g.beginPath(); g.moveTo(hx,hy+3); g.lineTo(hx-th*0.6,by+bh*0.7); g.lineTo(hx+th*0.6,by+bh*0.7); g.closePath(); g.fillStyle=K.mix(C.panel,C.ink,0.3); g.fill();
      seg(g,hx-th*2,by+bh*0.7,hx+th*2,by+bh*0.7,C.ink,2);
      /* reference: level line and the scale at the trailing edge */
      var tex=hx+cl0*0.72; seg(g,hx-cl0*0.3,hy,tex+10,hy,K.alpha(C.ink,0.2),1,[4,4]);
      var sx=tex+14; seg(g,sx,hy-th*1.5,sx,hy+cl0*0.72*Math.sin(16*DEG),K.alpha(C.ink,0.5),1.2); box(g,sx-4,hy-3,8,6,2,K.alpha(C.hyd,0.5),null); var tip=hy+Math.sin(ang)*cl0*0.72; g.beginPath(); g.moveTo(sx-2,tip); g.lineTo(sx-10,tip-4); g.lineTo(sx-10,tip+4); g.closePath(); g.fillStyle=st.over?C.power:C.hyd; g.fill();
      g.save(); g.translate(hx,hy); g.rotate(ang);
      /* the surface: horn ahead of the hinge with the balance weight, the body behind it */
      g.beginPath(); g.moveTo(-cl0*0.18,0); g.quadraticCurveTo(-cl0*0.18,-th*0.6,0,-th*0.6); g.lineTo(cl0*0.72,-th*0.05); g.lineTo(cl0*0.72,th*0.05); g.lineTo(0,th*0.6); g.quadraticCurveTo(-cl0*0.18,th*0.6,-cl0*0.18,0); g.closePath();
      g.fillStyle=K.mix(C.panel,C.ctrl,0.35); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.1; g.stroke();
      box(g,-cl0*0.17,-th*0.32,cl0*0.08,th*0.64,3,K.mix(C.panel,C.ink,0.6),null); if(st.reb){ box(g,-cl0*0.26,-th*0.28,cl0*0.08,th*0.56,3,C.hyd,null); }
      /* paint coat */
      var p0=cl0*0.72*Math.max(0.05,st.pos/100-0.2), p1=cl0*0.72*Math.min(1,st.pos/100+0.1), pt=th*0.08+st.paint/100*th*0.25; if(st.paint>0){ g.beginPath(); g.moveTo(p0,-th*0.6*(1-p0/(cl0*0.72))-pt); g.lineTo(p1,-th*0.6*(1-p1/(cl0*0.72))-pt*0.8); g.lineTo(p1,-th*0.6*(1-p1/(cl0*0.72))); g.lineTo(p0,-th*0.6*(1-p0/(cl0*0.72))); g.closePath(); g.fillStyle=C.accent; g.fill(); }
      /* weight arrow of the paint at its distance */
      if(st.paint>0){ var px=cl0*0.72*st.pos/100; g.restore(); var wx=hx+px*Math.cos(ang), wy=hy+px*Math.sin(ang), wl=10+st.paint*0.25; K.arrow(g,wx,wy+4,wx,wy+4+wl,C.accent,2,7); g.save(); g.translate(hx,hy); g.rotate(ang); }
      g.restore(); dot(g,hx,hy,4,C.ink);
      /* hinge moment arc */
      if(st.m>1) rotArc(g,hx,hy,th*1.6,1,st.ph,st.over?C.power:C.accent);
      /* moment gauge */
      var gx=M.pad, gy=by+bh-M.sm*2.4, gw=W-2*M.pad, f=cl(st.m/50,0,1); hbar(g,gx,gy,gw,8,f,st.over?C.power:C.hyd,C,15/50);
      K.tx(g,SHM+" · "+SEQ,gx+gw,gy+M.sm*1.5,{c:C.muted,s:M.sm*0.92,a:"right"}); K.tx(g,SLIM,gx+gw*0.3,gy-M.sm*0.8,{c:C.power,s:M.sm*0.9,a:"left"});
      if(!M.ph){ K.tx(g,SHINGE,hx,by+bh*0.7+M.sm*1.1,{c:C.muted,s:M.sm*0.92}); K.tx(g,SBW,hx-cl0*0.13,hy+th*1.4,{c:C.muted,s:M.sm*0.92}); }
      focus(g,st.over?STH:SBAL,W/2,fy,W,M,C,st.over?C.power:C.hyd);
    },
    ro:function(st){ return [[SHM,K.nf(st.m,0)+" % · "+CT.rel],[SSTAT,st.over?STH:SBAL],[SPAINT,K.nf(st.paint,0)+" %"],[SREB,st.reb?S.yes:S.no]]; }
  }; }; })();

/* --- yoke: rotation → ailerons, push/pull → elevator; the internal lock holds both, not the rudder --- */
var ctYoke=(function(){
  var CAP=T("عمود التحكم وقفل التحكم","Control column and lock"), SROT=T("تدوير العجلة","Wheel rotation"), SPP=T("سحب ودفع","Pull and push"), SNOTL=T("غير مقفلة بالقفل الداخلي","Not held by the internal lock"),
    SFLAG=T("العلم: أزل القفل قبل التشغيل","Flag: remove before engine start"), SLOCKM=T("القفل للجنيحين ودفة الارتفاع فقط","The lock holds the ailerons and elevator only"),
    SFREE=T("افحص الحرية والاتجاه الصحيح","Check freedom and correct direction"), SPANEL=T("لوحة العدادات","Instrument panel");
  return function(){ return {
    ctl:[{k:"roll",ar:SROT,min:-100,max:100,step:5,v:40,f:function(v){ return K.nf(v,0)+" %"; }},{k:"pitch",ar:SPP,min:-100,max:100,step:5,v:-30,f:function(v){ return K.nf(v,0)+" %"; }}],
    tog:[{k:"lock",ar:CT.lock,v:false}],
    eq:[T("تدوير المقود ← الجنيحات؛ دفع العمود وسحبه ← الرافع","Wheel rotation → ailerons; column push and pull → elevator"),T("القفل الداخلي يثبّت الاثنين، والدفة تحتاج قفل رياح خارجياً","The internal lock holds both; the rudder needs an external gust lock")],
    init:function(st){ st.ph=0; st.rv=0; st.pv=0; },
    calc:function(st){ st.r=st.lock?0:st.roll/100; st.p=st.lock?0:st.pitch/100; },
    step:function(st,dt){ st.ph+=dt; var sh=st.lock&&(st.roll||st.pitch)?Math.sin(st.ph*28)*0.015:0; st.rv=ez(st.rv,st.r+sh,dt,4); st.pv=ez(st.pv,st.p,dt,4); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      /* side view: panel slab, column tube, wheel moving fore and aft */
      var sw=(W-2*M.pad)*0.5, px=W-M.pad-sw*0.35, py0=by+bh*0.1, py1=by+bh*0.72, ty=by+bh*0.38, tl=sw*0.55, ext=-st.pv*sw*0.14;
      box(g,px-6,py0,12,py1-py0,3,K.mix(C.panel,C.struct,0.5),C.ink,1); if(!M.ph) K.tx(g,SPANEL,px,py0-M.sm*0.6,{c:C.muted,s:M.sm*0.9});
      var wx=px-tl*0.6+ext; seg(g,px+tl*0.35,ty,wx,ty,K.mix(C.panel,C.ink,0.55),Math.max(4,bh*0.025)); box(g,wx-6,ty-bh*0.14,8,bh*0.28,3,C.ink,null);
      if(st.lock){ box(g,px-14,ty-5,10,10,2,C.power,null); g.beginPath(); g.moveTo(px-12,ty-5); g.lineTo(px-12,ty-bh*0.16); g.lineTo(px-12-bh*0.12,ty-bh*0.13+Math.sin(st.ph*3)*2); g.lineTo(px-12,ty-bh*0.1); g.closePath(); g.fillStyle=C.power; g.fill(); }
      K.arrow(g,wx-8,ty+bh*0.2,wx-8-(st.pitch>0?-1:1)*sw*0.08,ty+bh*0.2,Math.abs(st.pitch)>2?(st.lock?C.power:C.accent):K.alpha(C.ink,0.2),1.8,6);
      /* front view: the wheel rotating */
      var fx=M.pad+sw*0.5, fyy=by+bh*0.36, yw=Math.min(sw*0.32,bh*0.22); g.save(); g.translate(fx,fyy); g.globalAlpha=0.16; ghYoke(g,yw,C); g.globalAlpha=1; g.rotate(st.rv*40*DEG); ghYoke(g,yw,C); g.restore();
      if(st.lock){ box(g,fx-yw*0.12,fyy-yw*0.12,yw*0.24,yw*0.24,3,C.power,null); }
      /* surfaces: aileron (rear view) and elevator (side) */
      var sy=by+bh*0.86, sl=Math.min(sw*0.7,bh*0.9); rearView(g,fx,sy-sl*0.03,sl,0,C,{ail:st.rv,k:1.3,col:st.lock?C.power:C.ctrl});
      var ex=px-sw*0.25, ey=sy; seg(g,ex-sl*0.25,ey,ex,ey,K.mix(C.panel,C.struct,0.7),4); seg(g,ex,ey,ex+sl*0.16*Math.cos(-st.pv*22*DEG),ey+sl*0.16*Math.sin(-st.pv*22*DEG),st.lock?C.power:C.ctrl,3.4);
      if(!M.ph){ K.tx(g,CT.ail+" · "+(st.lock?CT.locked:CT.free),fx,H-M.pad-M.sm*0.3,{c:st.lock?C.power:C.muted,s:M.sm*0.92}); K.tx(g,CT.elev+" · "+(st.lock?CT.locked:CT.free),ex,H-M.pad-M.sm*0.3,{c:st.lock?C.power:C.muted,s:M.sm*0.92});
        K.tx(g,CT.rud+": "+SNOTL,W-M.pad,by+bh*0.78,{c:C.accent,s:M.sm*0.9,a:"right"}); }
      focus(g,st.lock?SLOCKM:SFREE,W/2,fy,W,M,C,st.lock?C.power:C.hyd);
    },
    ro:function(st){ return [[CT.ail,st.lock?CT.locked:pct(st.roll)+" · "+(st.roll>0?CT.right:st.roll<0?CT.left:CT.neu)],[CT.elev,st.lock?CT.locked:pct(st.pitch)+" · "+(st.pitch>0?CT.up:st.pitch<0?CT.dn:CT.neu)],
      [CT.rud,SNOTL],[CT.lock,st.lock?SFLAG:S.no]]; }
  }; }; })();
LAB.controls=function(P){ P=P||{}; var s=P.surf; return s==="aileron"?ctAil():s==="elevator"?ctElev():s==="rudder"?ctRud():s==="balance"?ctBal():s==="yoke"?ctYoke():ctAxes(); };
/*@@/c09@@*/
/*@@c10@@*/
/* =====================================================================================================================
   cable_run — the aileron cable run (wheel, pulleys, bellcranks, balance cable), cable and turnbuckle inspection, rigging with an
   inclinometer. P = {topic: route|inspect|rig}. No tensions, no travel values: angles are generic and stops are examples.
   ===================================================================================================================== */
TT([["كابلات التحكم","Control cables"]]);
var CB={ wheel:T("عجلة التحكم","Control wheel"), pul:T("بكرة","Pulley"), bell:T("ذراع زاوية","Bellcrank"), bal:T("كابل الموازنة","Balance cable"), rod:T("قضيب دفع","Push rod"),
  up:T("أعلى","Up"), dn:T("أسفل","Down"), neu:T("محايد","Neutral"), gen:T("قيمة عامة","Generic value"), ex:S.ex };
function pulley(g,x,y,r,a,C,col){ ring(g,x,y,r,col||C.ink,1.6); for(var k=0;k<3;k++){ var b=a+k*Math.PI*2/3; seg(g,x,y,x+Math.cos(b)*r*0.8,y+Math.sin(b)*r*0.8,K.alpha(C.ink,0.5),1); } dot(g,x,y,2,C.ink); }

/* --- route: the wheel drives a cable to each bellcrank; the balance cable joins the bellcranks; ailerons move opposite --- */
var cbRoute=(function(){
  var CAP=T("مسار كابلات الجنيحين","Aileron cable run"), SBALT=T("أظهر كابل الموازنة","Show the balance cable"), SLA=T("الجنيح الأيسر","Left aileron"), SRA=T("الجنيح الأيمن","Right aileron"),
    SPULL=T("الكابل المشدود","Pulled cable"), SLC=T("كابل الجناح الأيسر","Left wing cable"), SRC=T("كابل الجناح الأيمن","Right wing cable"), SLOOP=T("حلقة مغلقة: كل حركة لها كابل يسحب","Closed loop: every movement has a cable that pulls"),
    SIDLE=T("العجلة في الوسط","Wheel centred");
  return function(){ return {
    ctl:[{k:"wheel",ar:CB.wheel,min:-100,max:100,step:5,v:50,f:function(v){ return K.nf(v,0)+" %"; }}], tog:[{k:"bal",ar:SBALT,v:true}],
    eq:[T("المقود ← الكابلات ← البكرات ← الذراع الزاوية ← قضيب الدفع ← الجنيح","Wheel → cables → pulleys → bellcrank → push rod → aileron"),T("جنيح يرتفع والآخر ينخفض","One aileron up, the other down")],
    init:function(st){ st.ph=0; st.wv=0; st.off=0; },
    step:function(st,dt){ st.ph+=dt; var p=st.wv; st.wv=ez(st.wv,st.wheel/100,dt,3); st.off+=(st.wv-p)*300; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i, w=st.wv;
      var cx=W/2, wy=by+bh*0.62, xr=W-M.pad-M.sm*0.6, xl=M.pad+M.sm*0.6, half=(xr-xl)/2, pr=Math.max(5,Math.min(bh*0.045,10));
      /* wing outline (schematic, rear-ish plan) */
      box(g,xl,by+bh*0.16,xr-xl,bh*0.22,6,K.mix(C.panel,C.struct,0.12),C.line,1);
      /* control wheel at the centre */
      var ycy=by+bh*0.82, yw=Math.min(bh*0.12,W*0.06); g.save(); g.translate(cx,ycy); g.rotate(w*40*DEG); ghYoke(g,yw,C); g.restore();
      var sprk=[cx,ycy-yw*0.7]; pulley(g,sprk[0],sprk[1],pr*1.1,w*3,C,C.ink);
      /* each side: wheel → pulley at the root → along the wing → bellcrank → push rod → aileron */
      var bA=w*25*DEG, items=[];
      [-1,1].forEach(function(sd){ var root=[cx+sd*half*0.18,by+bh*0.48], spar=[cx+sd*half*0.24,by+bh*0.3], bc=[cx+sd*half*0.72,by+bh*0.3], al=[cx+sd*half*0.84,by+bh*0.3];
        var pull=sd*w<0?0:1, col=Math.abs(w)<0.03?K.alpha(C.ink,0.5):(sd*w>0?C.power:C.ctrl);
        var path=[[sprk[0]+sd*pr*1.1,sprk[1]],[root[0],root[1]],[spar[0],spar[1]+pr],[bc[0]-sd*pr*1.5,bc[1]+pr*1.2]];
        K.flow(g,path,-st.off*sd*0.2,col,2,{dash:7,gap:5,v:1}); pulley(g,root[0],root[1],pr,st.off/30,C); pulley(g,spar[0],spar[1],pr,-st.off/30,C);
        /* tension pulse along the pulled cable */
        if(Math.abs(w)>0.05&&sd*w>0){ var L=plen(path), q=pat(path,((st.ph*80)%L)); token(g,q[0],q[1],3,C,C.power); }
        /* bellcrank */
        var ba=sd*bA; g.save(); g.translate(bc[0],bc[1]); g.rotate(ba); seg(g,0,0,-sd*pr*1.6,pr*1.2,C.ink,3); seg(g,0,0,sd*pr*1.6,pr*0.2,C.ink,3); g.restore(); dot(g,bc[0],bc[1],3,C.accent);
        var rodS=[bc[0]+sd*pr*1.6*Math.cos(ba),bc[1]+sd*pr*1.6*Math.sin(ba)]; var adef=-sd*w;
        /* aileron (section at the tip): trailing edge up or down */
        var ah=Math.min(bh*0.12,half*0.13); seg(g,rodS[0],rodS[1],al[0],al[1]+ah*0.1,C.gear,2.2);
        g.save(); g.translate(al[0],al[1]); g.rotate(-adef*22*DEG*sd); box(g,0,-3,sd*ah,6,2,C.ctrl,null); g.restore(); dot(g,al[0],al[1],2.5,C.ink);
        items.push([sd,adef]); });
      if(st.bal){ var b1=[cx-half*0.72,by+bh*0.3-pr*1.2], b2=[cx+half*0.72,by+bh*0.3-pr*1.2]; var bp=[[b1[0],b1[1]],[cx-half*0.3,by+bh*0.2],[cx+half*0.3,by+bh*0.2],[b2[0],b2[1]]];
        K.flow(g,bp,st.off*0.2,K.alpha(C.sys,0.9),1.8,{dash:4,gap:5,v:1}); if(!M.ph) K.tx(g,CB.bal,cx,by+bh*0.2-M.sm*0.7,{c:C.sys,s:M.sm*0.9}); }
      if(!M.ph){ K.tx(g,CB.bell,cx+half*0.72,by+bh*0.3+M.sm*2,{c:C.accent,s:M.sm*0.9}); K.tx(g,CB.pul,cx+half*0.18+pr+6,by+bh*0.48,{c:C.muted,s:M.sm*0.9,a:"left"});
        K.tx(g,SRA+" · "+(w>0.05?CB.up:w<-0.05?CB.dn:CB.neu),xr-4,by+bh*0.16+M.sm*0.9,{c:C.ctrl,s:M.sm*0.9,a:"right"}); K.tx(g,SLA+" · "+(w>0.05?CB.dn:w<-0.05?CB.up:CB.neu),xl+4,by+bh*0.16+M.sm*0.9,{c:C.ctrl,s:M.sm*0.9,a:"left"}); }
      focus(g,Math.abs(st.wheel)<5?SIDLE:SLOOP,W/2,fy,W,M,C,C.accent);
    },
    ro:function(st){ var w=st.wheel; return [[CB.wheel,K.nf(w,0)+" %"],[SRA,w>0?CB.up:w<0?CB.dn:CB.neu],[SLA,w>0?CB.dn:w<0?CB.up:CB.neu],[SPULL,w>0?SRC:w<0?SLC:S.none]]; }
  }; }; })();

/* --- inspect: a cloth along the cable catches broken strands; turnbuckle thread engagement and its safety --- */
var cbInspect=(function(){
  var CAP=T("فحص الكابل ووصلة الشد","Cable and turnbuckle inspection"), SPOS=T("موضع القماشة","Cloth position"), SENG=T("دخول اللولب","Thread engagement"), SFAULT=T("أسلاك مقطوعة","Broken wires"),
    SCLIP=T("مشبك التأمين","Locking clip"), SFOUND=T("وجدت أسلاكاً مقطوعة: قيّم حسب AC 43.13","Broken wires found: assess per AC 43.13"), SCLEAN=T("الكابل سليم هنا","Cable sound here"),
    SLOW=T("دخول اللولب غير كافٍ","Not enough thread engagement"), SNOCL=T("وصلة الشد غير مؤمَّنة","Turnbuckle not safetied"), SOKT=T("وصلة الشد سليمة ومؤمَّنة","Turnbuckle sound and safetied"),
    SHOLE=T("ثقب الفحص","Inspection hole"), SBAR=T("البرميل","Barrel"), SRES=T("نتيجة الفحص","Finding"), STB=T("وصلة الشد","Turnbuckle"), SPLY=T("آثار البكرة","Pulley wear"), SSAF=T("التأمين","Safety");
  return function(){ return {
    ctl:[{k:"pos",ar:SPOS,min:0,max:100,step:1,v:40,f:function(v){ return K.nf(v,0)+" %"; }},{k:"eng",ar:SENG,min:0,max:100,step:5,v:80,f:function(v){ return K.nf(v,0)+" % · "+S.rel; }}],
    tog:[{k:"fault",ar:SFAULT,v:true},{k:"clip",ar:SCLIP,v:true}],
    eq:[T("مرّر قماشة على طول الكابل: الأسلاك المقطوعة تعلق بها","Run a cloth along the cable: broken wires snag it"),T("يجب أن تتجاوز الأطراف المسننة ثقب الفحص، ثم أمّن الجلبة","The threaded ends must reach past the inspection hole, then safety the barrel")],
    init:function(st){ st.ph=0; },
    calc:function(st){ st.snag=st.fault&&Math.abs(st.pos-62)<7; st.low=st.eng<50; },
    step:function(st,dt){ st.ph+=dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      /* cable over a pulley */
      var x0=M.pad+8, x1=W-M.pad-8, cy=by+bh*0.26, pr=Math.min(bh*0.12,26), px=x0+(x1-x0)*0.18, fx=x0+(x1-x0)*0.62;
      pulley(g,px,cy+pr,pr,0,C); seg(g,px,cy,x1,cy,K.mix(C.ink,C.panel,0.2),3); g.beginPath(); g.arc(px,cy+pr,pr,-Math.PI/2,-Math.PI,true); g.strokeStyle=K.mix(C.ink,C.panel,0.2); g.lineWidth=3; g.stroke(); seg(g,px-pr,cy+pr,px-pr,cy+pr*2.4,K.mix(C.ink,C.panel,0.2),3);
      for(i=0;i<40;i++){ var sx=px+(x1-px)*i/40; seg(g,sx,cy-1.5,sx+5,cy+1.5,K.alpha(C.panel,0.5),1); }
      if(st.fault){ for(i=0;i<5;i++){ var a=-Math.PI/2+(i-2)*0.4+Math.sin(st.ph*3+i)*0.08; seg(g,fx+(i-2)*2,cy,fx+(i-2)*2+Math.cos(a)*7,cy+Math.sin(a)*7,C.power,1.3); } }
      /* cloth: wiggles around its position, snags at the broken wires */
      var cx=px+(x1-px)*st.pos/100+(st.snag?0:Math.sin(st.ph*4)*4), cw=Math.min(28,bh*0.12); g.save(); g.translate(cx,cy); g.rotate(st.snag?Math.sin(st.ph*12)*0.12:0);
      g.beginPath(); g.moveTo(-cw/2,-cw*0.25); g.quadraticCurveTo(0,-cw*0.55,cw/2,-cw*0.25); g.lineTo(cw*0.45,cw*0.35); g.quadraticCurveTo(0,cw*0.6,-cw*0.45,cw*0.35); g.closePath(); g.fillStyle=K.alpha(st.snag?C.power:C.sys,0.8); g.fill(); g.restore();
      if(st.snag) K.ping(g,fx,cy,10,st.ph,C.power);
      if(!M.ph){ K.tx(g,CB.pul,px,cy+pr*2.6+M.sm*0.6,{c:C.muted,s:M.sm*0.9}); K.tx(g,SPLY,px+pr+6,cy+pr*1.5,{c:C.muted,s:M.sm*0.9,a:"left"}); }
      /* turnbuckle: barrel with an inspection hole; threaded ends enter from both sides */
      var ty=by+bh*0.7, bw=Math.min((x1-x0)*0.36,220), bx=W/2, bhh=Math.min(bh*0.13,24), eng=st.eng/100, hole=bw*0.3;
      seg(g,x0,ty,bx-bw*0.9,ty,K.mix(C.ink,C.panel,0.2),3); seg(g,bx+bw*0.9,ty,x1,ty,K.mix(C.ink,C.panel,0.2),3);
      [-1,1].forEach(function(sd){ var inner=bx+sd*(bw/2-eng*bw*0.45), outer=bx+sd*bw*0.9; box(g,Math.min(inner,outer),ty-bhh*0.22,Math.abs(outer-inner),bhh*0.44,2,K.mix(C.panel,C.ink,0.45),null);
        for(var k=0;k<14;k++){ var tx=outer-sd*k*Math.abs(outer-inner)/14; seg(g,tx,ty-bhh*0.22,tx-sd*3,ty+bhh*0.22,K.alpha(C.panel,0.6),1); } });
      box(g,bx-bw/2,ty-bhh/2,bw,bhh,bhh*0.3,K.alpha(K.mix(C.panel,C.struct,0.6),0.92),C.ink,1.2);
      [-1,1].forEach(function(sd){ var hx=bx+sd*hole/2; ring(g,hx,ty,bhh*0.16,C.ink,1.2); var reach=(bw/2-eng*bw*0.45)<hole/2; if(!reach){ seg(g,hx,ty-bhh*0.9,hx,ty+bhh*0.9,K.alpha(C.power,0.9),1.6); } });
      if(st.clip){ g.beginPath(); g.moveTo(bx-bw*0.42,ty-bhh*0.52); g.lineTo(bx+bw*0.42,ty-bhh*0.52); g.strokeStyle=C.hyd; g.lineWidth=2.4; g.stroke(); dot(g,bx-bw*0.42,ty-bhh*0.52,2.6,C.hyd); dot(g,bx+bw*0.42,ty-bhh*0.52,2.6,C.hyd); }
      if(!M.ph){ K.tx(g,SBAR,bx,ty+bhh+M.sm*0.6,{c:C.muted,s:M.sm*0.9}); K.tx(g,SHOLE,bx+hole/2+8,ty-bhh-M.sm*0.5,{c:C.muted,s:M.sm*0.9,a:"left"}); K.tx(g,STB,x0,ty-bhh-M.sm*0.5,{c:C.ink,s:M.sm,a:"left",w:600}); }
      var msg=st.snag?SFOUND:st.low?SLOW:!st.clip?SNOCL:st.fault?SCLEAN:SOKT; focus(g,msg,W/2,fy,W,M,C,st.snag||st.low||!st.clip?C.power:C.hyd);
    },
    ro:function(st){ return [[SPOS,K.nf(st.pos,0)+" %"],[SRES,st.snag?SFOUND:SCLEAN],[SENG,st.low?SLOW:S.ok],[SSAF,st.clip?SCLIP:SNOCL]]; }
  }; }; })();

/* --- rig: zero the inclinometer at neutral, move the surface, read the angle, find the stop (example) --- */
var cbRig=(function(){
  var CAP=T("ضبط السطح وقياس مداه","Rigging and travel measurement"), SANG=T("زاوية السطح","Surface angle"), SZERO=T("صفّر الجهاز على الوضع المحايد","Zero the inclinometer at neutral"),
    SPIN=T("دبوس الضبط مركّب","Rigging pin fitted"), SREAD=T("القراءة","Reading"), SSTOP=T("المصدّ","Stop"), SREACH=T("وصل المصدّ (مثال)","Stop reached (example)"), SNOT=T("لم يصل","Not reached"),
    SOFF=T("الجهاز غير مصفّر: القراءة خاطئة","Not zeroed: the reading is wrong"), SPINM=T("الدبوس يثبّت المحايد: أزله قبل القياس","The pin holds neutral: remove it before measuring"),
    SSRC=T("القيم من دليل الصيانة المعتمد","Values come from the approved maintenance manual"), SINC=T("مقياس الميل","Inclinometer"), SMEAS=T("قِس واكتب القراءة","Measure and record the reading");
  var STOP=25;
  return function(){ return {
    ctl:[{k:"ang",ar:SANG,min:-30,max:30,step:1,v:15,f:function(v){ return K.nf(v,0)+"° · "+CB.gen; }}], tog:[{k:"zero",ar:SZERO,v:true},{k:"pin",ar:SPIN,v:false}],
    eq:[T("صفّر مقياس الميل على السطح وهو محايد، ثم قس كل اتجاه","Zero the inclinometer on the surface at neutral, then measure each direction"),T("قارن بالقيم المعتمدة وتأكد من تلامس المصدّات","Compare with the approved values; check the stops contact")],
    init:function(st){ st.ph=0; st.av=0; },
    calc:function(st){ st.real=st.pin?0:cl(st.ang,-STOP,STOP); st.read=st.real+(st.zero?0:-4); st.stop=Math.abs(st.ang)>=STOP&&!st.pin; },
    step:function(st,dt){ st.ph+=dt; st.av=ez(st.av,st.real+(st.pin&&st.ang?Math.sin(st.ph*25)*0.4:0),dt,4); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var hx=M.pad+(W-2*M.pad)*(M.ph?0.36:0.42), hy=by+bh*0.48, L=Math.min((W-2*M.pad)*0.42,bh*1.1), th=L*0.12, a=st.av*DEG;
      /* fixed part (wing or stabilizer) */
      g.beginPath(); g.moveTo(hx-L*0.9,hy); g.bezierCurveTo(hx-L*0.85,hy-th*1.2,hx-L*0.3,hy-th*1.1,hx,hy-th*0.5); g.lineTo(hx,hy+th*0.5); g.bezierCurveTo(hx-L*0.3,hy+th*0.8,hx-L*0.85,hy+th*0.8,hx-L*0.9,hy); g.fillStyle=K.mix(C.panel,C.struct,0.45); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1; g.stroke();
      /* stops (example) */
      [-1,1].forEach(function(sd){ var sa=sd*STOP*DEG; seg(g,hx+Math.cos(sa)*L*1.05,hy+Math.sin(sa)*L*1.05,hx+Math.cos(sa)*L*1.18,hy+Math.sin(sa)*L*1.18,C.power,3); });
      seg(g,hx,hy,hx+L*1.2,hy,K.alpha(C.ink,0.25),1,[4,4]);
      g.beginPath(); g.arc(hx,hy,L*0.75,0,a,a<0); g.strokeStyle=K.alpha(C.accent,0.7); g.lineWidth=1.5; g.stroke();
      /* the surface with the inclinometer on it */
      g.save(); g.translate(hx,hy); g.rotate(a); g.beginPath(); g.moveTo(0,-th*0.5); g.lineTo(L,-th*0.08); g.lineTo(L,th*0.08); g.lineTo(0,th*0.5); g.closePath(); g.fillStyle=K.alpha(C.ctrl,0.85); g.fill(); g.strokeStyle=C.ink; g.stroke();
      var iw=L*0.34, ih=th*0.9; box(g,L*0.3,-th*0.45-ih,iw,ih,3,K.mix(C.panel,C.ink,0.8),C.ink,1); g.restore(); dot(g,hx,hy,3.5,C.ink);
      if(st.pin){ box(g,hx-5,hy-th,10,th*2,2,C.power,null); }
      /* the inclinometer display, kept upright */
      var dx=hx+Math.cos(a)*L*0.47-Math.sin(a)*(-th*0.45-ih/2), dy=hy+Math.sin(a)*L*0.47+Math.cos(a)*(-th*0.45-ih/2);
      K.tx(g,K.nf(st.read,0)+"°",dx,dy,{c:st.zero?C.hyd:C.power,s:Math.max(9,Math.min(ih*0.8,M.fs)),m:true,w:700});
      if(st.stop) K.ping(g,hx+Math.cos(a)*L*1.1,hy+Math.sin(a)*L*1.1,8,st.ph,C.power);
      if(!M.ph){ var rx=W-M.pad, ry=by+M.sm*1.2, lh=M.sm*1.7; K.tx(g,SINC,rx,ry,{c:C.ink,s:M.sm,w:700,a:"right"});
        K.tx(g,SREAD+": "+K.nf(st.read,0)+"°",rx,ry+lh,{c:st.zero?C.hyd:C.power,s:M.sm,a:"right"}); K.tx(g,SSTOP+": "+(st.stop?SREACH:SNOT),rx,ry+lh*2,{c:st.stop?C.power:C.muted,s:M.sm,a:"right"});
        K.tx(g,SSRC,rx,H-M.pad-M.sm*0.4,{c:C.muted,s:M.sm*0.9,a:"right"}); }
      var msg=st.pin?SPINM:!st.zero?SOFF:st.stop?SREACH:SMEAS; focus(g,msg,W/2,fy,W,M,C,st.pin||!st.zero?C.power:st.stop?C.accent:C.hyd);
    },
    ro:function(st){ return [[SANG,K.nf(st.real,0)+"° · "+CB.gen],[SREAD,K.nf(st.read,0)+"°"+(st.zero?"":" · "+SOFF)],[SSTOP,st.stop?SREACH:SNOT],[SPIN,st.pin?S.yes:S.no]]; }
  }; }; })();
LAB.cable_run=function(P){ P=P||{}; var t=P.topic; return t==="inspect"?cbInspect():t==="rig"?cbRig():cbRoute(); };
/*@@/c10@@*/
/*@@c11@@*/
/* =====================================================================================================================
   gear — spring-steel main leg, air/oil nose strut, shimmy and its damper, wheel bearings, tires, disc brakes, parking brake,
   steering. P = {part: spring|oleo|shimmy|bearing|tire|brake|parking|steer}. Verified: strut and tire pressures, tire sizes,
   hydraulic fluid, steering angles. No axle torques and no wear limits.
   ===================================================================================================================== */
TT([["جهاز الهبوط والمكابح","Landing gear and brakes"]]);
var GR={ load:T("الحمل","Load"), rel:S.rel, gen:T("قيمة عامة","Generic value"), fl:T("السائل الهيدروليكي","Hydraulic fluid"), msz:T("مقاس الإطار الرئيسي","Main tire size"),
  nsz:T("مقاس الإطار الأمامي","Nose tire size"), mp:T("ضغط الإطار الرئيسي","Main tire pressure"), np:T("ضغط الإطار الأمامي","Nose tire pressure"), sp:T("ضغط دعامة الأنف","Nose strut pressure"),
  st:T("الحالة","Status"), ok:T("سليم","Sound") };
function grFacts(r,keys){ var L={"tire.main_size":GR.msz,"tire.nose_size":GR.nsz,"tire.main_pressure":GR.mp,"tire.nose_pressure":GR.np,"strut.nose_pressure":GR.sp,"fluid.hydraulic":GR.fl};
  keys.forEach(function(k){ var v=K.ft(k); if(v) r.push([L[k],v]); }); return r; }
/* a wheel seen from the side: tire, rim, spokes turning */
var RUB="#2E3137"; /* tire rubber: a physical colour, outlined so it reads on both themes */
function wheelSide(g,x,y,r,a,C,o){ o=o||{}; g.beginPath(); g.arc(x,y,r,0,PI2); g.fillStyle=o.tire||RUB; g.fill(); g.strokeStyle=C.line; g.lineWidth=1; g.stroke(); g.beginPath(); g.arc(x,y,r*0.55,0,PI2); g.fillStyle=K.mix(C.panel,C.struct,0.5); g.fill();
  for(var k=0;k<5;k++){ var b=a+k*PI2/5; seg(g,x+Math.cos(b)*r*0.15,y+Math.sin(b)*r*0.15,x+Math.cos(b)*r*0.5,y+Math.sin(b)*r*0.5,K.alpha(C.ink,0.6),1.4); } dot(g,x,y,r*0.12,C.ink); }
/* periodic taxi bumps: a short push every ~1.6 s */
function bump(t){ var f=(t%1.6)/1.6; return f<0.08?Math.sin(f/0.08*Math.PI):0; }

/* --- spring: the steel leg bends under load; camber and track change; a hard landing rings and decays --- */
var grSpring=(function(){
  var CAP=T("العجلة الرئيسية ذات النابض الفولاذي","Spring-steel main gear"), SHARD=T("هبوط عنيف","Hard landing"), SDEF=T("الانثناء","Deflection"), SCAM=T("ميل العجلة","Wheel camber"),
    STRK=T("المسافة بين العجلتين","Wheel track"), SWIDER=T("تزداد","Increases"), SLESS=T("يقل","Decreases"), SHARDM=T("بعد الهبوط العنيف: افحص التثبيت والمحور","After a hard landing: inspect the attachment and the axle"),
    SABS=T("الدعامة تمتص الحمل بالانثناء","The leg absorbs the load by bending"), SATT=T("نقطة التثبيت","Attach fitting"),
    SCOUT=T("الحافة العليا إلى الخارج","Top edge outward"), SCIN=T("الحافة العليا إلى الداخل","Top edge inward");
  return function(){ return {
    ctl:[{k:"load",ar:GR.load,min:0,max:300,step:10,v:100,f:function(v){ return K.nf(v,0)+" % · "+GR.rel; }}], tog:[{k:"hard",ar:SHARD,v:false}],
    eq:[T("الانثناء ∝ الحمل (نابض)","Deflection ∝ load (spring)"),T("حمل أكبر: تتسع المسافة بين العجلتين ويميل أعلى العجلة إلى الداخل، فيتبع تآكل الإطار الحمل","More load: the track widens and the top of the wheel tilts inward, so tire wear follows the load")],
    init:function(st){ st.ph=0; st.x=st.load/100; st.v=0; st.kick=0; },
    calc:function(st){ st.def=st.load/100; },
    step:function(st,dt){ st.ph+=dt; var tgt=st.load/100+bump(st.ph)*0.25;
      if(st.hard&&(st.ph%3)<dt) st.v+=2.6; var a=(tgt-st.x)*90-st.v*(st.hard?3:9); st.v+=a*dt; st.x+=st.v*dt; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var cx=W/2, gy=by+bh*0.9, x=cl(st.x,-0.3,4), r=Math.min(bh*0.15,W*0.065), spanX=Math.min(W*0.34,bh*0.9), fw=Math.min(W*0.17,bh*0.42), fh=Math.min(bh*0.3,fw*0.62);
      seg(g,M.pad,gy,W-M.pad,gy,K.alpha(C.ink,0.5),1.6);
      /* cabin seen from the front: the body drops as the legs flex */
      var fb=by+bh*0.5+x*bh*0.05, ft=fb-fh; box(g,cx-fw/2,ft,fw,fh,fh*0.3,K.mix(C.panel,C.struct,0.35),C.ink,1); box(g,cx-fw*0.4,ft+fh*0.14,fw*0.8,fh*0.3,fh*0.12,K.alpha(C.sys,0.3),null);
      seg(g,cx-fw*1.45,ft+fh*0.08,cx+fw*1.45,ft+fh*0.08,K.mix(C.panel,C.struct,0.5),Math.max(4,fh*0.12));
      [-1,1].forEach(function(sd){ var a0=[cx+sd*fw*0.38,fb-2], ax=cx+sd*spanX*(0.9+x*0.05), ay=gy-r, cam=-sd*(x-1)*4*DEG;
        /* tapered steel leg: nearly straight, flattening under load */
        var N=12, pts=[]; for(i=0;i<=N;i++){ var u=i/N; pts.push([lerp(a0[0],ax,u),lerp(a0[1],ay,u)+u*(1-u)*(x-1)*bh*0.05]); }
        for(i=0;i<N;i++){ var wv=lerp(Math.max(6,bh*0.04),Math.max(3,bh*0.018),i/N); seg(g,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],K.mix(K.mix(C.panel,C.gear,0.7),C.power,cl((x-1.2)/1.6,0,1)*(i<4?1:0.35)),wv); }
        dot(g,a0[0],a0[1],3.5,C.ink);
        g.save(); g.translate(ax,ay); g.rotate(cam); box(g,-r*0.36,-r,r*0.72,r*2,r*0.3,RUB,C.line,1); box(g,-r*0.14,-r*0.5,r*0.28,r,3,K.mix(C.panel,C.struct,0.55),null); g.restore();
        if(Math.abs(x-1)>0.15){ seg(g,ax,ay-r*1.35,ax,ay-r*0.2,K.alpha(C.ink,0.3),1,[3,3]); seg(g,ax,ay,ax+Math.sin(cam)*r*1.35,ay-Math.cos(cam)*r*1.35,C.accent,1.8); } });
      if(!M.ph) K.tx(g,SATT,cx,fb+M.sm*1.1,{c:C.muted,s:M.sm*0.9});
      /* track: the distance between the wheels, a dimension line under the ground */
      var tx1=cx-spanX*(0.9+x*0.05), tx2=cx+spanX*(0.9+x*0.05), ty=gy+Math.min(M.pad*0.6,10); if(ty<H-4){ seg(g,tx1,ty,tx2,ty,K.alpha(C.accent,0.6),1.2); dot(g,tx1,ty,2.4,C.accent); dot(g,tx2,ty,2.4,C.accent); }
      var bx=M.pad, bw=Math.min(W*0.3,180), byy=by+M.sm*0.6; hbar(g,bx,byy,bw,8,cl(st.x/3,0,1),st.x>2?C.power:C.hyd,C,null); K.tx(g,SDEF,bx,byy+M.sm*1.5,{c:C.muted,s:M.sm*0.9,a:"left"});
      focus(g,st.hard?SHARDM:SABS,W/2,fy,W,M,C,st.hard?C.power:C.accent);
    },
    ro:function(st){ var r=[[SDEF,K.nf(st.def*100,0)+" % · "+GR.rel],[SCAM,st.def>1.05?SCIN:st.def<0.95?SCOUT:S.none],[STRK,st.def>1.05?SWIDER:st.def<0.95?SLESS:S.none]];
      return grFacts(r,["tire.main_size","tire.main_pressure"]); }
  }; }; })();

/* --- oleo: air above oil; load compresses the air (Boyle) and the strut shortens; oil passes the orifice and damps --- */
var grOleo=(function(){
  var CAP=T("دعامة الأنف: هواء فوق زيت","Nose strut: air over oil"), SPR=T("ضغط الخدمة","Servicing pressure"), SEXT=T("امتداد الدعامة","Strut extension"), SAIR=T("هواء","Air"), SOIL=T("زيت","Oil"),
    SORF=T("الفتحة","Orifice"), SLOW=T("ضغط قليل: الدعامة منخفضة وقد ترتطم","Low pressure: the strut sits low and may bottom"), SHIGH=T("ضغط عالٍ: الدعامة ممتدة وقاسية","High pressure: the strut is extended and stiff"),
    SGOOD=T("الدعامة تعمل: الهواء نابض والزيت مخمد","Working: the air springs, the oil damps"), SPN=T("ضغط الهواء الآن","Air pressure now"), SMARK=T("القيمة المعتمدة","Approved value");
  return function(){ var pv=K.num("strut.nose_pressure"); return {
    ctl:[{k:"load",ar:GR.load,min:20,max:200,step:10,v:100,f:function(v){ return K.nf(v,0)+" % · "+GR.rel; }},{k:"press",ar:SPR,min:10,max:80,step:1,v:pv!=null?pv:32,f:function(v){ return K.nf(v,0)+" psi · "+GR.gen+(pv!=null&&v===pv?" · "+SMARK:""); }}],
    eq:["Boyle: p1 · V1 = p2 · V2",T("الهواء هو النابض، والزيت المارّ عبر الفتحة هو المخمّد","The air is the spring, the oil through the orifice is the damper")],
    init:function(st){ st.ph=0; st.ev=0.6; st.vv=0; },
    calc:function(st){ var F=st.load/100*75, A=1, p0=st.press, V0=1; var V=p0*V0/Math.max(F/A,0.1); st.ext=cl(V,0.05,1); st.pnow=p0*V0/Math.max(st.ext,0.05); st.bot=st.ext<0.2; st.stiff=st.ext>=0.98; },
    step:function(st,dt){ st.ph+=dt; var tgt=st.ext-bump(st.ph)*0.12; var a=(tgt-st.ev)*60-st.vv*8; st.vv+=a*dt; st.ev=cl(st.ev+st.vv*dt,0.03,1); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var cx=M.ph?W*0.4:W*0.42, cw=Math.min(W*0.12,bh*0.22), ytop=by+bh*0.04, clen=bh*0.5, stroke=bh*0.28, e=st.ev, pist=ytop+clen*0.35+e*stroke*0.6;
      /* outer cylinder (upper) */
      box(g,cx-cw/2,ytop,cw,clen,6,K.mix(C.panel,C.struct,0.25),C.ink,1.4);
      var oilTop=ytop+clen*0.55-e*clen*0.18; box(g,cx-cw/2+3,oilTop,cw-6,ytop+clen-oilTop-3,4,K.alpha(C.fuel,0.55),null);
      box(g,cx-cw/2+3,ytop+3,cw-6,oilTop-ytop-3,4,K.alpha(C.sys,0.16+0.3*(1-e)),null);
      /* orifice plate and the piston tube */
      var orY=oilTop+(ytop+clen-oilTop)*0.35; seg(g,cx-cw/2+3,orY,cx-3,orY,C.ink,2.4); seg(g,cx+3,orY,cx+cw/2-3,orY,C.ink,2.4);
      var ptube=cw*0.7, py0=ytop+clen*0.62+e*stroke; box(g,cx-ptube/2,ytop+clen*0.62,ptube,py0-ytop-clen*0.62+bh*0.12,4,K.mix(C.panel,C.ink,0.35),C.ink,1);
      /* oil jets through the orifice when moving */
      var sp=Math.abs(st.vv); for(i=0;i<5;i++){ var f=((st.ph*(1+sp*3)+i*0.2)%1), jy=orY+(st.vv>0?1:-1)*f*cw*0.6; dot(g,cx+(i-2)*1.2,jy,1.6+sp*2,K.alpha(C.fuel,0.9*(1-f))); }
      /* fork and wheel */
      var fyk=py0+bh*0.12, r=Math.min(bh*0.12,cw*0.9); seg(g,cx-ptube/2,fyk,cx-ptube/2,fyk+r*0.6,C.ink,3); seg(g,cx+ptube/2,fyk,cx+ptube/2,fyk+r*0.6,C.ink,3); wheelSide(g,cx,fyk+r*0.8,r,st.ph*4,C);
      seg(g,M.pad,fyk+r*1.8,W-M.pad,fyk+r*1.8,K.alpha(C.ink,0.5),1.4);
      if(!M.ph){ K.tx(g,SAIR,cx+cw/2+8,ytop+(oilTop-ytop)/2,{c:C.sys,s:M.sm,a:"left"}); K.tx(g,SOIL,cx+cw/2+8,(oilTop+ytop+clen)/2,{c:C.fuel,s:M.sm,a:"left"}); K.tx(g,SORF,cx-cw/2-8,orY,{c:C.muted,s:M.sm*0.9,a:"right"}); }
      /* pressure gauge with the approved value marked */
      var gx=W-M.pad-Math.min(W*0.16,bh*0.36), gyc=by+bh*0.36, gr=Math.min(W*0.13,bh*0.3);
      K.dial(g,gx,gyc,gr,C,{min:0,max:100,major:20,minor:5,lab:function(v){ return K.nf(v,0); },unit:"psi"});
      if(pv!=null){ var am=(135+pv/100*270)*DEG; seg(g,gx+Math.cos(am)*gr*0.78,gyc+Math.sin(am)*gr*0.78,gx+Math.cos(am)*gr*1.02,gyc+Math.sin(am)*gr*1.02,C.hyd,3); }
      var pn2=cl(st.press/Math.max(st.ev,0.05),0,100), aa=(135+pn2/100*270)*DEG; seg(g,gx,gyc,gx+Math.cos(aa)*gr*0.8,gyc+Math.sin(aa)*gr*0.8,C.accent,2.4); dot(g,gx,gyc,3,C.ink);
      K.tx(g,SPN,gx,gyc+gr+M.sm*0.9,{c:C.muted,s:M.sm*0.9,mw:gr*2.4}); if(pv!=null&&!M.ph) K.tx(g,SMARK+" · "+K.ft("strut.nose_pressure"),gx,gyc+gr+M.sm*2.1,{c:C.hyd,s:M.sm*0.9,mw:gr*2.6});
      focus(g,st.bot?SLOW:st.stiff?SHIGH:SGOOD,W/2,fy,W,M,C,st.bot||st.stiff?C.power:C.hyd);
    },
    ro:function(st){ var r=[[SEXT,K.nf(st.ext*100,0)+" % · "+GR.rel],[SPN,K.nf(st.pnow,0)+" psi · "+GR.gen]]; return grFacts(r,["strut.nose_pressure","fluid.hydraulic","tire.nose_size","tire.nose_pressure"]); }
  }; }; })();

/* --- shimmy: the castering nosewheel wobbles; the damper makes it die out (damped oscillation) --- */
var grShimmy=(function(){
  var CAP=T("اهتزاز العجلة الأمامية ومخمده","Nosewheel shimmy and its damper"), SDMP=T("مخمد الاهتزاز","Shimmy damper"), SSPD=T("سرعة الدرج","Taxi speed"), SWEAR=T("ارتخاء وتآكل","Play and wear"),
    SDIE=T("الاهتزاز يتلاشى بسرعة","The wobble dies out quickly"), SKEEP=T("الاهتزاز يستمر ويكبر","The wobble keeps going and grows"), SAMP=T("سعة الاهتزاز","Wobble amplitude"), STR=T("زاوية العجلة عبر الزمن","Wheel angle over time");
  return function(){ return {
    ctl:[{k:"spd",ar:SSPD,min:0,max:100,step:5,v:60,f:function(v){ return K.nf(v,0)+" % · "+GR.rel; }},{k:"wear",ar:SWEAR,min:0,max:100,step:5,v:30,f:function(v){ return K.nf(v,0)+" % · "+GR.rel; }}],
    tog:[{k:"dmp",ar:SDMP,v:true}],
    eq:["θ(t) = A · e^(−ζωt) · cos(ωt)",T("المخمّد يرفع ζ، والخلوص والسرعة يغذّيان الاهتزاز","The damper raises ζ; play and speed feed the wobble")],
    init:function(st){ st.ph=0; st.th=0; st.w=0; st.hist=[]; st.hk=0; },
    calc:function(st){ st.z=st.dmp?0.35:Math.max(-0.02,0.05-st.wear/100*0.07); st.amp=st.spd/100*(st.dmp?0.25:0.6+st.wear/100*0.6); },
    step:function(st,dt){ st.ph+=dt; var om=6+st.spd/100*10, a=-om*om*st.th-2*st.z*om*st.w; if(bump(st.ph*1.3)>0.5) a+=st.spd*1.2*(0.3+st.wear/100); st.w+=a*dt; st.th+=st.w*dt; st.th=cl(st.th,-1.2,1.2);
      st.hk+=dt; if(st.hk>1/30){ st.hk=0; st.hist.push(st.th); if(st.hist.length>120) st.hist.shift(); } },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var vw=M.ph?W*0.44:W*0.42, cx=W-M.pad-vw/2, cy=by+bh*0.48, len=Math.min(bh*0.95,vw), a=cl(st.th,-0.9,0.9), hot=Math.abs(st.th)>0.3;
      /* the ground streams past under the nosewheel (top view, travelling up the screen) */
      g.save(); g.beginPath(); g.rect(cx-vw/2,by,vw,bh); g.clip(); for(i=-3;i<=3;i++) K.flow(g,[[cx+i*len*0.16,by],[cx+i*len*0.16,by+bh]],st.ph,K.alpha(C.ink,0.18),1.2,{dash:3,gap:12,v:10+st.spd*1.2}); g.restore();
      /* strut pivot, fork, wheel trailing behind it (caster), damper from the strut to the steering arm */
      var pv=[cx,cy-len*0.22]; ring(g,pv[0],pv[1],len*0.07,K.mix(C.panel,C.ink,0.45),3); dot(g,pv[0],pv[1],len*0.035,K.mix(C.panel,C.struct,0.5));
      g.save(); g.translate(pv[0],pv[1]); g.rotate(a); seg(g,-len*0.075,0,-len*0.075,len*0.34,C.ink,3); seg(g,len*0.075,0,len*0.075,len*0.34,C.ink,3); seg(g,-len*0.075,0,len*0.075,0,C.ink,3);
        box(g,-len*0.045,len*0.16,len*0.09,len*0.34,len*0.03,RUB,C.line,1); dot(g,0,len*0.33,len*0.02,K.mix(C.panel,C.struct,0.6)); g.restore();
      var dk=[pv[0]+len*0.32,pv[1]-len*0.02], arm=[pv[0]+Math.cos(a)*len*0.075,pv[1]+Math.sin(a)*len*0.075];
      if(st.dmp){ var mid=[lerp(dk[0],arm[0],0.45),lerp(dk[1],arm[1],0.45)]; seg(g,dk[0],dk[1],mid[0],mid[1],C.sys,len*0.05); seg(g,mid[0],mid[1],arm[0],arm[1],K.mix(C.panel,C.ink,0.5),3); dot(g,dk[0],dk[1],3.5,C.ink); }
      else seg(g,dk[0],dk[1],arm[0],arm[1],K.alpha(C.ink,0.25),2,[3,3]);
      K.ping(g,pv[0],pv[1]+len*0.33,len*0.08,st.ph,hot?C.power:C.accent);
      if(!M.ph) K.tx(g,SDMP,dk[0],dk[1]-len*0.07,{c:st.dmp?C.sys:C.muted,s:M.sm*0.9});
      /* trace of the wheel angle */
      var tx0=M.pad, tw=W-2*M.pad-vw-12, ty=cy, th2=Math.min(bh*0.34,80); box(g,tx0,ty-th2,tw,th2*2,6,K.surf(C,0.03),C.line,1); seg(g,tx0,ty,tx0+tw,ty,K.alpha(C.ink,0.25),1);
      var hs=st.hist; if(hs.length>1){ var pts=[]; for(i=0;i<hs.length;i++) pts.push([tx0+tw-(hs.length-1-i)*tw/120,ty-cl(hs[i]/0.6,-1,1)*th2*0.85]); line(g,pts,hot?C.power:C.accent,1.8); dot(g,pts[pts.length-1][0],pts[pts.length-1][1],3,hot?C.power:C.accent); }
      K.tx(g,STR,tx0+tw/2,ty+th2+M.sm*0.9,{c:C.muted,s:M.sm*0.9,mw:tw});
      focus(g,st.z>0.1?SDIE:SKEEP,W/2,fy,W,M,C,st.z>0.1?C.hyd:C.power);
    },
    ro:function(st){ var r=[[SDMP,st.dmp?S.yes:S.no],[SAMP,K.nf(st.amp*100,0)+" % · "+GR.rel],[GR.st,st.z>0.1?SDIE:SKEEP]]; return grFacts(r,["fluid.hydraulic"]); }
  }; }; })();

/* --- bearing: the wheel apart along the axle: halves, tapered roller bearings, cups, seals; a damaged bearing runs rough --- */
var grBearing=(function(){
  var CAP=T("العجلة المنقسمة ومحامل البكرات المخروطية","Split wheel and tapered roller bearings"), SEXP=T("فك العجلة","Take the wheel apart"), SSPD=T("سرعة الدوران","Rotation speed"),
    SDAM=T("محمل متضرر","Damaged bearing"), SCONE=T("المحمل المخروطي","Bearing cone"), SCUP=T("الحلقة الخارجية","Cup (race)"), SSEAL=T("مانع الشحم","Grease seal"), SHALF=T("نصف العجلة","Wheel half"),
    SAXLE=T("المحور","Axle"), SROUGH=T("دوران خشن وحرارة: افحص واستبدل","Rough and hot: inspect and replace"), SSMOOTH=T("دوران ناعم: نظّف وافحص وشحّم","Smooth: clean, inspect, grease"), SNUT=T("صامولة المحور: المبدأ من الدليل لا الرقم","Axle nut: the method from the manual, no number here");
  return function(){ return {
    ctl:[{k:"exp",ar:SEXP,min:0,max:100,step:5,v:60,f:function(v){ return K.nf(v,0)+" %"; }},{k:"spd",ar:SSPD,min:0,max:100,step:5,v:50,f:function(v){ return K.nf(v,0)+" % · "+GR.rel; }}],
    tog:[{k:"dam",ar:SDAM,v:false}],
    eq:[T("البكرات المخروطية تحمل الأحمال القطرية والجانبية","Tapered rollers carry radial and side loads"),T("يظهر التلف خشونةً في الدوران وصوتاً وحرارة","Damage shows as rough running, noise and heat")],
    init:function(st){ st.ph=0; st.ev=0; st.rot=0; },
    step:function(st,dt){ st.ph+=dt; st.ev=ez(st.ev,st.exp/100,dt,3); st.rot+=dt*st.spd/100*6; },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var cx=M.ph?W/2:W*0.4, cy=by+bh*0.47, R=Math.min(bh*0.3,W*0.13), e=st.ev, room=M.ph?W*0.5-M.pad-R*0.85:W*0.3-M.pad-R*0.6, sh=st.dam?Math.sin(st.ph*40)*1.6*st.spd/100:0, hub=R*0.3, ax=Math.max(4,R*0.12);
      var metal=K.mix(C.panel,C.struct,0.45), dark=K.mix(C.panel,C.ink,0.5);
      seg(g,M.pad+4,cy,(M.ph?W-M.pad-4:W*0.76),cy,K.mix(C.panel,C.ink,0.4),ax); if(!M.ph) K.tx(g,SAXLE,M.pad+6,cy-ax-M.sm*0.6,{c:C.muted,s:M.sm*0.9,a:"left"});
      /* the tire around both halves while assembled */
      if(e<0.4){ g.save(); g.globalAlpha=1-e/0.4; [-1,1].forEach(function(v){ box(g,cx-R*0.72,v<0?cy-R*1.4:cy+R*0.98,R*1.44,R*0.42,R*0.18,RUB,C.line,1); }); g.restore(); }
      [-1,1].forEach(function(sd){ var h0=cx+sd*(R*0.04+e*room*0.3)+sh, hw=R*0.46, c0=h0+sd*(hw+R*0.06+e*room*0.38), s0=c0+sd*(R*0.2+e*room*0.3), xo=function(v){ return Math.min(v,v+sd*hw); };
        [-1,1].forEach(function(v){ /* section of one wheel half: hub, web, rim with its flange */
          var yh=v<0?cy-hub:cy+ax/2+1, hh=hub-ax/2-1; box(g,xo(h0),yh,hw,hh,2,metal,C.ink,1);
          var wx=h0+sd*hw*0.25; box(g,Math.min(wx,wx+sd*R*0.1),v<0?cy-R:cy+hub,R*0.1,R-hub,1,metal,null);
          box(g,xo(h0),v<0?cy-R-R*0.07:cy+R-R*0.01,hw,R*0.08,2,metal,C.ink,1); seg(g,h0+sd*hw,cy+v*(R-R*0.03),h0+sd*hw,cy+v*(R+R*0.14),C.ink,2.4);
          /* cup pressed in the hub (outer end) */
          box(g,Math.min(h0+sd*hw*0.62,h0+sd*hw*0.98),v<0?cy-hub+2:cy+ax/2+3,hw*0.36,hh-4,1,dark,null);
          /* cone with its tapered rollers */
          g.beginPath(); g.moveTo(c0-sd*R*0.1,cy+v*(ax/2+1)); g.lineTo(c0-sd*R*0.1,cy+v*hub*0.9); g.lineTo(c0+sd*R*0.1,cy+v*hub*0.6); g.lineTo(c0+sd*R*0.1,cy+v*(ax/2+1)); g.closePath(); g.fillStyle=K.mix(C.panel,C.gear,0.55); g.fill();
          /* grease seal */
          box(g,s0-R*0.025,v<0?cy-hub*0.85:cy+ax/2+1,R*0.05,hub*0.85-ax/2-1,1,C.sys,null); });
        if(!M.ph&&sd>0&&e>0.3){ K.tx(g,SHALF,h0+hw/2,cy-R-R*0.2-M.sm*0.6,{c:C.muted,s:M.sm*0.9}); K.tx(g,SCUP,h0+hw*0.45,cy+hub+M.sm*1.2,{c:C.muted,s:M.sm*0.9,a:"left"});
          K.tx(g,SCONE,c0,cy-hub-M.sm*0.9,{c:C.gear,s:M.sm*0.9}); K.tx(g,SSEAL,s0,cy+hub+M.sm*2.6,{c:C.sys,s:M.sm*0.9}); } });
      /* end view of one bearing: rollers orbit between the cone and the cup */
      if(!M.ph||e>0.3){ var er=M.ph?Math.min(R*0.5,bh*0.13):Math.min(W*0.09,R*0.85), ex=W-M.pad-er*1.15, ey=M.ph?H-M.pad-er*1.15:cy, jx=st.dam?Math.sin(st.ph*37)*1.5:0;
        ring(g,ex+jx,ey,er,dark,er*0.14); ring(g,ex+jx,ey,er*0.48,K.mix(C.panel,C.gear,0.55),er*0.12); dot(g,ex+jx,ey,er*0.3,K.mix(C.panel,C.ink,0.4));
        for(i=0;i<10;i++){ var aa=st.rot*0.5+i*PI2/10, bad=st.dam&&i===3; dot(g,ex+jx+Math.cos(aa)*er*0.72,ey+Math.sin(aa)*er*0.72,er*0.11,bad?C.power:K.mix(C.panel,C.ink,0.7)); if(bad) K.ping(g,ex+jx+Math.cos(aa)*er*0.72,ey+Math.sin(aa)*er*0.72,er*0.2,st.ph,C.power); }
        if(st.dam) for(i=0;i<3;i++){ var hy=ey-er-6-((st.ph*18+i*5)%14); seg(g,ex-8+i*8,hy,ex-5+i*8,hy-5,K.alpha(C.power,0.7),1.4); } }
      if(!M.ph) K.tx(g,SNUT,W/2,H-M.pad-M.sm*0.5,{c:C.muted,s:M.sm*0.9});
      focus(g,st.dam?SROUGH:SSMOOTH,W/2,fy,W,M,C,st.dam?C.power:C.hyd);
    },
    ro:function(st){ var r=[[GR.st,st.dam?SROUGH:SSMOOTH],[SEXP,K.nf(st.exp,0)+" %"]]; return grFacts(r,["tire.main_size","tire.nose_size"]); }
  }; }; })();

/* --- tire: pressure vs the approved value; under-inflation flexes the sidewall and wears the shoulders, over-inflation the centre --- */
var grTire=(function(){
  var CAP=T("الإطار: الضغط والاهتراء","Tire: pressure and wear"), SPR=T("الضغط","Pressure"), SNOSE=T("الإطار الأمامي","Nose tire"), SUND=T("نفخ قليل: الكتفان يهترئان والجدار ينثني","Under-inflated: shoulders wear, the sidewall flexes"),
    SOVR=T("نفخ زائد: الوسط يهترئ","Over-inflated: the centre wears"), SOKP=T("قريب من الضغط المعتمد","Near the approved pressure"), SCOLD=T("قِس والإطار بارد","Measure with the tire cold"), SWEAR=T("نمط الاهتراء","Wear pattern"),
    SSH=T("الكتفان","Shoulders"), SCEN=T("الوسط","Centre"), SEVEN=T("متساوٍ","Even"), SAPP=T("الضغط المعتمد","Approved pressure"), SSZ=T("المقاس","Size");
  return function(){ var pm=K.num("tire.main_pressure"), pn=K.num("tire.nose_pressure"); return {
    ctl:[{k:"press",ar:SPR,min:10,max:70,step:1,v:pm!=null?pm:32,f:function(v){ return K.nf(v,0)+" psi · "+GR.gen; }}], tog:[{k:"nose",ar:SNOSE,v:false}],
    eq:[T("مساحة التلامس ≈ الحمل ÷ الضغط","Contact patch ≈ load / pressure"),T("اقرأ التآكل: الحافتان = ضغط منخفض، الوسط = ضغط مرتفع","Read the wear: shoulders = low pressure, centre = high pressure")],
    init:function(st){ st.ph=0; st.pv=st.press; },
    calc:function(st){ var ap=st.nose?pn:pm; st.ap=ap; st.d=ap!=null?(st.press-ap)/ap:0; st.state=st.d<-0.12?1:st.d>0.15?2:0; },
    step:function(st,dt){ st.ph+=dt; st.pv=ez(st.pv,st.press,dt,4); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i;
      var ap=st.ap||40, d=(st.pv-ap)/ap, cx=W*0.3, gy=by+bh*0.74, tw=Math.min(W*0.22,bh*0.42)*(st.nose?0.85:1), thh=tw*1.15, flat=cl(-d*0.6,-0.15,0.6), bul=cl(-d,0,0.8), wob=bump(st.ph)*0.03;
      seg(g,M.pad,gy,W*0.56,gy,K.alpha(C.ink,0.5),1.6);
      /* front section of the tire on the ground: the sidewalls bulge when it is soft */
      var top2=gy-thh*(1-flat*0.25-wob); g.beginPath(); g.moveTo(cx-tw*0.3,top2); g.bezierCurveTo(cx-tw*(0.55+bul*0.25),top2+thh*0.15,cx-tw*(0.55+bul*0.3),gy-thh*0.15,cx-tw*(0.4+flat*0.25),gy);
      g.lineTo(cx+tw*(0.4+flat*0.25),gy); g.bezierCurveTo(cx+tw*(0.55+bul*0.3),gy-thh*0.15,cx+tw*(0.55+bul*0.25),top2+thh*0.15,cx+tw*0.3,top2); g.closePath(); g.fillStyle=RUB; g.fill(); g.strokeStyle=C.line; g.lineWidth=1; g.stroke();
      box(g,cx-tw*0.32,top2-thh*0.06,tw*0.64,thh*0.22,4,K.mix(C.panel,C.struct,0.55),C.ink,1);
      if(bul>0.15) [-1,1].forEach(function(s){ K.arrow(g,cx+s*tw*(0.62+bul*0.3),gy-thh*0.35,cx+s*tw*(0.78+bul*0.35),gy-thh*0.35,C.power,1.6,6); });
      /* contact patch seen from below: longer when soft */
      var py=gy+Math.min(bh*0.1,tw*0.32), pw2=tw*(0.7+flat*0.4), ph2=tw*0.26*(1+flat*1.6); g.beginPath(); g.ellipse(cx,py,pw2/2,ph2/2,0,0,PI2); g.fillStyle=K.alpha(C.accent,0.3); g.fill(); g.strokeStyle=C.accent; g.lineWidth=1.2; g.stroke();
      /* the tread rolling past: circumferential grooves fade where it wears */
      var bx=W*0.6, bw=W-M.pad-bx, byy=by+bh*0.08, bhh=bh*0.5, ng=4;
      box(g,bx,byy,bw,bhh,6,RUB,C.line,1); g.save(); K.rr(g,bx,byy,bw,bhh,6); g.clip();
      for(i=0;i<5;i++){ var x0=bx+bw*i/5, wv=st.state===1?(i===0||i===4?1:0):st.state===2?(i===2?1:i===1||i===3?0.35:0):0; if(wv>0){ g.fillStyle=K.alpha(C.power,0.28*wv); g.fillRect(x0,byy,bw/5,bhh); } }
      var rows=Math.max(6,Math.round(bhh/16)), gy0=bhh/rows, sh=(st.ph*40)%gy0;
      for(i=0;i<=ng;i++){ var r0=bx+bw*i/(ng+1)+4, r1=bx+bw*(i+1)/(ng+1)-4, zc=Math.min(4,Math.floor(((r0+r1)/2-bx)/(bw/5))), wr=st.state===1?(zc===0||zc===4):st.state===2?(zc===2):false;
        for(var j=-1;j<rows;j++){ var yy=byy+j*gy0+sh; seg(g,r0,yy,r1,yy+gy0*0.25,K.alpha(C.ink,wr?0.08:0.28),1.4); } }
      for(i=1;i<=ng;i++){ var gx=bx+bw*i/(ng+1), zone=Math.min(4,Math.floor((gx-bx)/(bw/5))), worn=st.state===1?(zone===0||zone===4):st.state===2?(zone===2):false;
        seg(g,gx,byy,gx,byy+bhh,worn?K.alpha(C.ink,0.12):K.alpha(C.ink,0.6),Math.max(2,bw*0.025)); }
      g.restore(); K.tx(g,SWEAR,bx+bw/2,byy+bhh+M.sm*0.9,{c:C.muted,s:M.sm*0.9,mw:bw});
      var sz=K.ft(st.nose?"tire.nose_size":"tire.main_size"), apf=K.ft(st.nose?"tire.nose_pressure":"tire.main_pressure"), lx=bx+bw, ly=byy+bhh+M.sm*2.4;
      if(sz) K.tx(g,SSZ+" · "+sz,lx,ly,{c:C.ink,s:M.sm*0.95,a:"right",mw:bw+M.pad}); if(apf) K.tx(g,SAPP+" · "+apf,lx,ly+M.sm*1.4,{c:C.hyd,s:M.sm*0.95,a:"right",mw:bw+M.pad});
      K.tx(g,K.nf(st.press,0)+" psi",cx,top2-thh*0.2,{c:st.state?C.power:C.hyd,s:M.fs,m:true,w:700});
      focus(g,st.state===1?SUND:st.state===2?SOVR:SOKP,W/2,fy,W,M,C,st.state?C.power:C.hyd);
    },
    ro:function(st){ var r=[[SPR,K.nf(st.press,0)+" psi · "+GR.gen],[SWEAR,st.state===1?SSH:st.state===2?SCEN:SEVEN],[S.ex,SCOLD]];
      return grFacts(r,st.nose?["tire.nose_size","tire.nose_pressure"]:["tire.main_size","tire.main_pressure"]); }
  }; }; })();

/* --- brake: toe pedal → master cylinder → line → caliper; Pascal: F2 = F1 × A2 / A1 --- */
var grBrake=(function(){
  var CAP=T("المكبح القرصي: من الدواسة إلى القرص","Disc brake: from pedal to disc"), SPED=T("قوة القدم","Foot force"), SRAT=T("نسبة المساحتين A2 / A1","Area ratio A2 / A1"), SAIR=T("هواء في الخط","Air in the line"),
    SMC=T("الأسطوانة الرئيسية","Master cylinder"), SCAL=T("الملقط والقرص","Caliper and disc"), SF2=T("قوة الضغط على القرص","Clamp force on the disc"), SMUL=T("مضاعفة القوة","Force multiplication"),
    SSPONGY=T("دواسة إسفنجية: نفّس الهواء","Spongy pedal: bleed the air"), SGOODB=T("الضغط ينتقل بالسائل ويتضاعف","Pressure travels through the fluid and multiplies");
  return function(){ return {
    ctl:[{k:"f1",ar:SPED,min:0,max:100,step:5,v:60,f:function(v){ return K.nf(v,0)+" % · "+GR.rel; }},{k:"ratio",ar:SRAT,min:1,max:8,step:0.5,v:4,f:function(v){ return "× "+K.nf(v,1)+" · "+GR.gen; }}],
    tog:[{k:"air",ar:SAIR,v:false}],
    eq:[T("الضغط واحد في كل السائل: p = F1 ÷ A1","Same pressure everywhere in the fluid: p = F1 ÷ A1"),"F2 = p × A2 = F1 × A2 / A1"],
    init:function(st){ st.ph=0; st.pv=0; },
    calc:function(st){ st.f2=st.f1*st.ratio*(st.air?0.45:1); },
    step:function(st,dt){ st.ph+=dt; st.pv=ez(st.pv,st.f1/100*(st.air?0.45:1),dt,st.air?1.5:5); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i, p=st.pv;
      /* toe pedal hanging from its pivot (right), pushrod into the master cylinder; caliper and disc on the left */
      var L=bh*0.5, pvx=W-M.pad-Math.max(18,L*0.25), pvy=by+bh*0.06, ra=p*0.45, mw=Math.min(W*0.12,70), mh=Math.max(12,bh*0.1), my=pvy+L*0.45, mx=pvx-L*0.3-mw/2, pd=p*mw*0.35;
      var rp=[pvx-Math.sin(ra)*L*0.45,pvy+Math.cos(ra)*L*0.45], ep=[pvx-Math.sin(ra)*L,pvy+Math.cos(ra)*L];
      seg(g,pvx,pvy,ep[0],ep[1],C.ink,4); dot(g,pvx,pvy,4,K.mix(C.panel,C.ink,0.5)); g.save(); g.translate(ep[0],ep[1]); g.rotate(ra); box(g,-6,-14,12,18,3,C.accent,null); g.restore();
      if(p>0.05) K.arrow(g,ep[0]+28,ep[1]-4,ep[0]+9,ep[1]-4,C.accent,2,7);
      box(g,mx-mw/2,my-mh/2,mw,mh,4,K.mix(C.panel,C.struct,0.3),C.ink,1); var pxp=mx+mw/2-mw*0.22-pd; box(g,pxp,my-mh/2+2,mw*0.14,mh-4,2,C.ink,null); seg(g,pxp+mw*0.14,my,rp[0],rp[1],K.alpha(C.ink,0.7),2.4);
      box(g,mx-mw/2+3,my-mh/2+2,pxp-(mx-mw/2+3),mh-4,2,K.alpha(C.fuel,0.25+p*0.5),null);
      /* the line */
      var line2=[[mx-mw/2,my],[W*0.5,my],[W*0.5,by+bh*0.68],[M.pad+Math.min(W*0.2,140),by+bh*0.68]];
      K.pipe(g,line2,C,st.air?K.mix(C.fuel,C.sys,0.4):C.fuel,Math.max(5,bh*0.03),st.ph*(0.5+p*2));
      if(st.air){ for(i=0;i<5;i++){ var q=pat(line2,((i*40+st.ph*12)%plen(line2))); ring(g,q[0],q[1],2.5,C.panel,1.2); } }
      /* caliper and disc */
      var dx=M.pad+Math.min(W*0.12,90), dy=by+bh*0.68, dr=Math.min(bh*0.24,W*0.1);
      g.beginPath(); g.arc(dx,dy,dr,0,PI2); g.fillStyle=K.mix(C.panel,C.ink,0.3+p*0.2); g.fill(); for(i=0;i<6;i++){ var aa=st.ph*(3-p*2.6)+i*PI2/6; dot(g,dx+Math.cos(aa)*dr*0.6,dy+Math.sin(aa)*dr*0.6,dr*0.08,K.mix(C.panel,C.bg,0.6)); }
      if(p>0.6) K.ping(g,dx+dr,dy,8,st.ph,C.power);
      box(g,dx+dr*0.55,dy-dr*0.35,dr*0.7,dr*0.7,4,K.mix(C.panel,C.power,0.25+p*0.5),C.ink,1);
      var clamp=Math.min(30,st.f2*0.06); if(clamp>2){ K.arrow(g,dx+dr*0.9,dy-dr*0.35-clamp-4,dx+dr*0.9,dy-dr*0.35-2,C.power,2,7); K.arrow(g,dx+dr*0.9,dy+dr*0.35+clamp+4,dx+dr*0.9,dy+dr*0.35+2,C.power,2,7); }
      if(!M.ph){ K.tx(g,SMC,mx,my-mh/2-M.sm*0.8,{c:C.muted,s:M.sm*0.9}); K.tx(g,SCAL,dx+dr*0.4,dy+dr+M.sm*1.1,{c:C.muted,s:M.sm*0.9});
        var fl=K.ft("fluid.hydraulic"); if(fl) K.tx(g,GR.fl+" · "+fl,W*0.5+8,by+bh*0.55,{c:C.fuel,s:M.sm*0.9,a:"left"}); }
      /* force bars */
      var bx=M.pad, bw=Math.min(W*0.32,200), byy=by+M.sm*0.4; hbar(g,bx,byy,bw,7,st.f1/100,C.accent,C,null); hbar(g,bx,byy+M.sm*1.6,bw,7,cl(st.f2/800,0,1),C.power,C,null);
      K.tx(g,"F1",bx+bw+6,byy+3,{c:C.accent,s:M.sm*0.9,a:"left",m:true}); K.tx(g,"F2",bx+bw+6,byy+M.sm*1.6+3,{c:C.power,s:M.sm*0.9,a:"left",m:true});
      focus(g,st.air?SSPONGY:SGOODB,W/2,fy,W,M,C,st.air?C.power:C.hyd);
    },
    ro:function(st){ var r=[[SMUL,"× "+K.nf(st.ratio*(st.air?0.45:1),1)],[SF2,K.nf(st.f2,0)+" % · "+GR.rel],[SAIR,st.air?SSPONGY:S.no]]; return grFacts(r,["fluid.hydraulic"]); }
  }; }; })();

/* --- parking: the valve traps the pressure; heating raises it, cooling and leaks lower it --- */
var grPark=(function(){
  var CAP=T("مكبح الإيقاف: ضغط محبوس","Parking brake: trapped pressure"), STEMP=T("تغيّر الحرارة بعد الضبط","Temperature change after setting"), SHRS=T("ساعات الوقوف","Hours parked"),
    SSET=T("مكبح الإيقاف مضبوط","Parking brake set"), SLEAK=T("تسرّب صغير","Small leak"), STRAP=T("الضغط المحبوس","Trapped pressure"), SHOLD=T("المكبح يمسك","The brake holds"),
    SWEAK=T("الضغط نزل: المكبح قد يفلت، استعمل الحواجز والربط","Pressure dropped: the brake may slip, use chocks and tie-downs"), SOFF=T("المكبح غير مضبوط","Brake not set"), SVALVE=T("صمام الإيقاف","Parking valve"), SMC2=T("الأسطوانة الرئيسية","Master cylinder");
  return function(){ return {
    ctl:[{k:"dt",ar:STEMP,min:-40,max:40,step:5,v:-20,f:function(v){ return (v>0?"+":"")+K.nf(v,0)+" °C · "+GR.gen; }},{k:"hrs",ar:SHRS,min:0,max:24,step:1,v:4,f:function(v){ return K.nf(v,0)+" h · "+GR.gen; }}],
    tog:[{k:"set",ar:SSET,v:true},{k:"leak",ar:SLEAK,v:false}],
    eq:[T("السائل المحبوس: يرتفع ضغطه حين يسخن وينخفض حين يبرد (نسبي)","Trapped fluid: pressure rises when it warms and falls when it cools (relative)"),T("للوقوف الطويل استعمل الحواجز والربط، لا فرامل الوقوف","For long parking use chocks and tie-downs, not the parking brake")],
    init:function(st){ st.ph=0; st.pv=0; },
    calc:function(st){ st.p=st.set?cl((1+st.dt*0.012)*(st.leak?Math.exp(-st.hrs/6):1),0,1.6):0; st.weak=st.set&&st.p<0.7; },
    step:function(st,dt){ st.ph+=dt; st.pv=ez(st.pv,st.p,dt,2); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i, p=st.pv;
      var vx=W*0.55, vy=by+bh*0.4, vr=Math.min(bh*0.12,W*0.06);
      /* lines: master cylinder side (right) → valve → caliper (left) */
      var mcw=Math.min(W*0.1,64), mch=Math.max(12,bh*0.08), up=[[W-M.pad-mcw,vy],[vx+vr,vy]], dn=[[vx-vr,vy],[M.pad+Math.min(W*0.18,110),vy],[M.pad+Math.min(W*0.18,110),by+bh*0.7]];
      K.pipe(g,up,C,C.fuel,Math.max(5,bh*0.03),st.set?null:st.ph); K.pipe(g,dn,C,K.mix(C.fuel,C.power,cl((p-1)*1.5,0,1)),Math.max(5,bh*0.03)*(0.8+p*0.3),null);
      box(g,W-M.pad-mcw,vy-mch/2,mcw,mch,4,K.mix(C.panel,C.struct,0.3),C.ink,1); if(!M.ph) K.tx(g,SMC2,W-M.pad-mcw/2,vy-mch/2-M.sm*0.8,{c:C.muted,s:M.sm*0.9,mw:mcw*1.8});
      g.beginPath(); g.arc(vx,vy,vr,0,PI2); g.fillStyle=K.mix(C.panel,C.struct,0.4); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.2; g.stroke();
      g.save(); g.translate(vx,vy); g.rotate(st.set?Math.PI/2:0); seg(g,-vr*0.8,0,vr*0.8,0,st.set?C.power:C.hyd,4); g.restore();
      if(!M.ph) K.tx(g,SVALVE,vx,vy-vr-M.sm*0.8,{c:C.muted,s:M.sm*0.9});
      /* pressure molecules in the trapped part */
      if(st.set) for(i=0;i<10;i++){ var q=pat(dn,(prn(i)*plen(dn)+Math.sin(st.ph*(2+p*4)+i)*6)); dot(g,q[0],q[1],1.8,K.alpha(C.panel,0.8)); }
      if(st.leak&&st.set){ var lq=dn[2]; for(i=0;i<3;i++){ var f=((st.ph*0.7+i*0.33)%1); dot(g,lq[0]+6,lq[1]+f*bh*0.15,2.4*(1-f),K.alpha(C.fuel,0.9)); } }
      var dx=M.pad+Math.min(W*0.18,110), dy=by+bh*0.78, dr=Math.min(bh*0.12,W*0.07); g.beginPath(); g.arc(dx,dy,dr,0,PI2); g.fillStyle=K.mix(C.panel,C.ink,0.35); g.fill(); box(g,dx+dr*0.4,dy-dr*0.3,dr*0.6,dr*0.6,3,K.mix(C.panel,C.power,0.2+p*0.4),null);
      /* thermometer and gauge */
      var tx=W*0.78, ty0=by+bh*0.55, th=bh*0.38; box(g,tx-5,ty0,10,th,5,K.surf(C,0.1),C.line,1); var tf=cl((st.dt+40)/80,0,1); box(g,tx-3,ty0+th*(1-tf),6,th*tf,3,st.dt>0?C.power:C.ctrl,null); dot(g,tx,ty0+th+5,7,st.dt>0?C.power:C.ctrl); K.tx(g,(st.dt>0?"+":"")+K.nf(st.dt,0)+" °C",tx+12,ty0+th*(1-tf),{c:st.dt>0?C.power:C.ctrl,s:M.sm*0.95,a:"left",m:true});
      var gx=W*0.38, gyc=by+bh*0.78, gr=Math.min(bh*0.17,W*0.09); K.dial(g,gx,gyc,gr,C,{min:0,max:160,major:40,minor:10,arcs:[[0,70,K.alpha(C.power,0.6)],[70,160,K.alpha(C.hyd,0.5)]],v:p*100});
      if(!M.ph) K.tx(g,STRAP,gx,gyc+gr+M.sm*0.9,{c:C.muted,s:M.sm*0.9});
      focus(g,!st.set?SOFF:st.weak?SWEAK:SHOLD,W/2,fy,W,M,C,!st.set||st.weak?C.power:C.hyd);
    },
    ro:function(st){ return [[STRAP,K.nf(st.p*100,0)+" % · "+GR.rel],[GR.st,!st.set?SOFF:st.weak?SWEAK:SHOLD],[SSET,st.set?S.yes:S.no],[SLEAK,st.leak?S.yes:S.no]]; }
  }; }; })();

/* --- steer: turning on the ramp; pedal steering through the bungee, tighter with differential braking --- */
var grSteer=(function(){
  var CAP=T("التوجيه على الأرض","Steering on the ground"), SPED=T("الدواسة","Pedal"), SBRK=T("فرملة تفاضلية","Differential braking"), SNW=T("العجلة الأمامية (تقريبي)","Nosewheel (approximate)"),
    SRAD=T("نصف قطر الدوران","Turn radius"), SWIDE=T("دوران واسع بالدواسات","Wide turn on the pedals"), STIGHT=T("دوران أضيق مع الفرملة التفاضلية","Tighter turn with differential braking"), SSTR=T("سير مستقيم","Straight ahead");
  return function(){ var b1=K.num("steer.bungee_deg"), b2=K.num("steer.diff_brake_deg"); return {
    ctl:[{k:"ped",ar:SPED,min:-100,max:100,step:5,v:70,f:function(v){ return K.nf(v,0)+" %"; }}], tog:[{k:"brk",ar:SBRK,v:false}],
    eq:[T("نصف القطر ≈ المسافة بين العجلات ÷ ظل زاوية عجلة المقدمة","Radius ≈ wheelbase / tan(nosewheel angle)"),T("الفرملة التفاضلية تدير الطائرة أبعد من مدى التوجيه بالدواسات","Differential braking turns the aircraft past the pedal steering range")],
    init:function(st){ st.ph=0; st.av=0; st.hd=0; },
    calc:function(st){ var mx=st.brk?b2:b1; st.ang=mx==null?0:st.ped/100*mx; },
    step:function(st,dt){ st.ph+=dt; st.av=ez(st.av,st.ang,dt,3); },
    draw:function(g,W,H,st,C){
      var M=K.m(W,H), top=cap(g,W,M,C,CAP), fy=top+(M.fs+12)/2, by=top+M.fs+22, bh=H-M.pad-by, i, a=st.av;
      var len=Math.min(bh*0.62,W*0.3), cx=M.ph?W/2:W*0.45, cy=by+bh*0.55, nw=topPt(cx,cy,len,0,200,88), mw=topPt(cx,cy,len,0,200,172), wb=mw[1]-nw[1];
      /* the ground streams past along circles about the turn centre (straight lines when going straight) */
      var R=Math.abs(a)>0.3?wb/Math.tan(Math.abs(a)*DEG):1e5, sg=a>=0?1:-1, tc=[mw[0]+sg*R,mw[1]], gc=K.alpha(C.ink,0.22), gap=Math.max(18,len*0.12), sp=Math.max(W,bh);
      g.save(); g.beginPath(); g.rect(M.pad,by,W-2*M.pad,bh); g.clip();
      if(R>5e4){ for(i=-8;i<=8;i++){ var lx=cx+i*gap; K.flow(g,[[lx,by],[lx,by+bh]],st.ph,gc,1.3,{dash:3,gap:12,v:30}); } }
      else { var base=sg>0?Math.PI:0, R0=Math.hypot(nw[0]-tc[0],nw[1]-tc[1]);
        for(i=-8;i<=8;i++){ var rr=R+i*gap; if(rr<6) continue; var span=Math.min(Math.PI,1.6*sp/rr), pts=[], n=Math.max(16,Math.ceil(span*rr/20)), k;
          for(k=0;k<=n;k++){ var ph=base+sg*span-2*sg*span*k/n; pts.push([tc[0]+Math.cos(ph)*rr,tc[1]+Math.sin(ph)*rr]); }
          K.flow(g,pts,st.ph,gc,1.3,{dash:3,gap:12,v:30*rr/Math.max(R,1)}); }
        ring(g,tc[0],tc[1],R0,K.alpha(C.accent,0.55),1.4); dot(g,tc[0],tc[1],3,C.accent); seg(g,mw[0],mw[1],tc[0],tc[1],K.alpha(C.accent,0.45),1,[4,4]); }
      g.restore();
      K.top(g,cx,cy,len,0,C,{});
      g.save(); g.translate(nw[0],nw[1]); g.rotate(a*DEG); box(g,-len*0.012,-len*0.03,len*0.024,len*0.06,2,C.ink,null); g.restore();
      /* inset: the nosewheel angle against the pedal range and the differential-braking range */
      var ix=M.ph?W-M.pad-bh*0.12:W-M.pad-Math.min(W*0.12,bh*0.22), iy=by+bh*0.88, ir=M.ph?bh*0.1:Math.min(W*0.1,bh*0.2), lims=[[b2,C.accent],[b1,C.hyd]];
      g.beginPath(); g.arc(ix,iy,ir,-Math.PI*0.9,-Math.PI*0.1); g.strokeStyle=K.alpha(C.ink,0.2); g.lineWidth=1.4; g.stroke();
      lims.forEach(function(q){ if(q[0]==null) return; [-1,1].forEach(function(s){ var aa=-Math.PI/2+s*q[0]*DEG; seg(g,ix+Math.cos(aa)*ir*0.82,iy+Math.sin(aa)*ir*0.82,ix+Math.cos(aa)*ir*1.08,iy+Math.sin(aa)*ir*1.08,q[1],2.6); });
        g.beginPath(); g.arc(ix,iy,ir*0.95,-Math.PI/2-q[0]*DEG,-Math.PI/2+q[0]*DEG); g.strokeStyle=K.alpha(q[1],0.35); g.lineWidth=4; g.stroke(); });
      var na=-Math.PI/2+a*DEG; seg(g,ix,iy,ix+Math.cos(na)*ir*0.9,iy+Math.sin(na)*ir*0.9,C.ink,2); g.save(); g.translate(ix,iy-ir*0.45); g.rotate(a*DEG); box(g,-ir*0.07,-ir*0.22,ir*0.14,ir*0.44,ir*0.05,RUB,C.line,1); g.restore(); dot(g,ix,iy,2.5,C.ink);
      if(st.brk&&Math.abs(st.ped)>5){ var bw=topPt(cx,cy,len,0,st.ped>0?243:157,172); K.ping(g,bw[0],bw[1],len*0.04,st.ph,C.power); }
      if(!M.ph){ var px=W-M.pad, py=by+M.sm*1.2, lh=M.sm*1.6, row=0;
        [["steer.bungee_deg",GH.ped],["steer.diff_brake_deg",GH.dif]].forEach(function(q){ var v=K.ft(q[0]); if(v){ K.tx(g,q[1]+": ± "+v,px,py+lh*row,{c:C.ink,s:M.sm*0.95,a:"right"}); row++; } });
        K.tx(g,SNW+": "+K.nf(st.ang,0)+"°",px,py+lh*row,{c:C.accent,s:M.sm*0.95,a:"right",w:600}); }
      focus(g,Math.abs(st.ped)<5?SSTR:st.brk?STIGHT:SWIDE,W/2,fy,W,M,C,C.accent);
    },
    ro:function(st){ var r=[[SPED,K.nf(st.ped,0)+" %"],[SNW,K.nf(st.ang,0)+"°"]]; if(b1!=null) r.push([GH.ped,"± "+K.ft("steer.bungee_deg")]); if(b2!=null) r.push([GH.dif,"± "+K.ft("steer.diff_brake_deg")]);
      return grFacts(r,["tire.nose_pressure","tire.main_pressure","strut.nose_pressure"]); }
  }; }; })();
LAB.gear=function(P){ P=P||{}; var p=P.part; return p==="oleo"?grOleo():p==="shimmy"?grShimmy():p==="bearing"?grBearing():p==="tire"?grTire():p==="brake"?grBrake():p==="parking"?grPark():p==="steer"?grSteer():grSpring(); };
/*@@/c11@@*/
/*@@END@@*/
})();
