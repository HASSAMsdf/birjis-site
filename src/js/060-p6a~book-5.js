/* ---------------- Book 5: Aircraft Structures ---------------- */
/* half a Cessna wing from the front, for the lessons of this book (0, 1, 9). Metres from the centre line: half span 5.5 (dim.c172_span);
   root pin at the side of the cabin 0.555 (half of fuselage.width_max); strut head 2.55, strut 2.4 m long and rising 1.23 m (strut.top, strut.bottom,
   wing.chord_line_h, wing.dihedral_deg: measured on the drawing of the manual, approximate). Loads: elliptic lift n·W/2, W = LCS.mtow; the full tank,
   28 gal x 6 lb/gal = 168 lb (fuel.per_tank, fuel.lb_per_gal), spread evenly between the root and the strut (assumed). The wing's own weight has no
   published figure and is left out, so the forces come out a little high. The root is a pin (bolted fittings): no bending moment there. */
const STRW={s:5.5,yr:0.555,ys:2.55,len:2.4,rise:1.23,fuel:168*0.45359237};
/* everything is proportional to n, so this is the wing at 1 g: V shear, M bending moment, F the pull in the strut (N), def the bent shape (relative) */
function strWing(fuel,nost){ const {s,yr,ys}=STRW, N=300, dy=(s-yr)/N, L=LCS.mtow*G0/2, wf=fuel?STRW.fuel*G0/(ys-yr):0, y=i=>yr+i*dy;
  const wl=v=>4*L/(Math.PI*s)*Math.sqrt(Math.max(0,1-(v/s)**2)), w=v=>wl(v)-(v<ys?wf:0), V=new Float64Array(N+1), M=new Float64Array(N+1);
  for(let i=N-1;i>=0;i--){ V[i]=V[i+1]+w(y(i+0.5))*dy; M[i]=M[i+1]+(V[i]+V[i+1])/2*dy; }
  const Fv=nost?0:M[0]/(ys-yr), is=Math.round((ys-yr)/dy); for(let i=0;i<=N;i++) if(y(i)<ys){ V[i]-=Fv; M[i]-=Fv*(ys-y(i)); }
  const def=new Float64Array(N+1), ch=v=>v<2.6?1:1-0.31*(v-2.6)/2.68; let sl=0; for(let i=1;i<=N;i++){ sl+=(M[i]+M[i-1])/2/Math.pow(ch(y(i)),3)*dy; def[i]=def[i-1]+sl*dy; }   /* chord 1.63 m to y 2.6, 1.13 at 5.28 (wing.chord_root, chord_tip) */
  if(!nost){ const k=def[is]/(ys-yr); for(let i=0;i<=N;i++) def[i]-=k*i*dy; }   /* the strut holds its point */
  let im=0; for(let i=1;i<=N;i++) if(Math.abs(M[i])>Math.abs(M[im])) im=i; let vm=0; V.forEach(v=>{ vm=Math.max(vm,Math.abs(v)); });
  return {s,yr,ys,N,dy,V,M,def,wl,is,im,vm,F:Fv*STRW.len/STRW.rise}; }
const STRW1=strWing(false,false);   /* the scale of the drawing and of the colours */
const strF=v=>Math.abs(v)<50?"0 kN":(v>0?"شد ":"ضغط ")+nf(Math.abs(v)/1000,1)+" kN";
LESSONS.str.push({
  ar:"الجناح كعارضة: القص والانحناء", en:"The wing as a beam: shear force and bending moment", alt:"السيسنا من الأمام: الجناح العلوي ينحني للأعلى تحت الرفع ويتلوّن حسب عزم الانحناء، وتحته الدعامتان، مع مخططي قوة القص وعزم الانحناء من الجذر إلى الطرف",
  intro:["الجناح عارضة يدفعها الرفع للأعلى على طولها، فيتولد فيها قص وعزم انحناء. جناح السيسنا مدعوم: يتصل بالجسم عند الجذر بوصلة تعمل مثل المفصل، وتمسكه من تحت دعامة. لذلك أكبر عزم انحناء عند نقطة الدعامة، لا عند الجذر.",
         "في الطيران الدعامة مشدودة، لأن الرفع يسحب الجناح للأعلى. ولو كان الجناح نفسه بلا دعامة ومثبتاً من الجذر، لصار أكبر عزم فيه أكثر من ثلاثة أضعاف: فعّل «بلا دعامة» وقارن. ووزن الوقود داخل الجناح يدفع للأسفل عكس الرفع، فيخفف حمل الدعامة. الأرقام تقدير مبسّط لسيسنا بأقصى وزن (2,550 رطلاً)، وليست من دليلها."],
  ctl:[{k:"n",ar:"معامل الحمل n",min:-1.52,max:3.8,step:0.02,v:1,f:v=>nf(v,2)+" g"}],
  tog:[{k:"fuel",ar:"الأجنحة مملوءة بالوقود",v:true},{k:"nost",ar:"بلا دعامة (للمقارنة)",v:false}],
  pre:[{ar:"طيران مستوٍ 1g",set:{n:1}},{ar:"الحد الموجب 3.8g",set:{n:3.8}},{ar:"الحد السالب −1.52g",set:{n:-1.52}}],
  init(st){ st.nd=st.n; },
  calc(st){ st.u=strWing(st.fuel,st.nost); st.dry=strWing(false,st.nost); st.M=st.n*st.u.M[st.u.im]; st.F=st.n*st.u.F; },
  step(st,dt){ st.nd=lease(st.nd,st.n,dt,3); },
  draw(g,W,H,st,C){
    const u=st.u, cx=W/2, k=W*0.45/5.5, y0=H*0.29, n=st.nd, tip=u.def[u.N]*n/(3.8*STRW1.def[STRW1.N])*H*0.15, sc=Math.abs(tip)<0.01?0:H*0.17*Math.tanh(tip/(H*0.17))/u.def[u.N], up=v=>u.def[Math.round((v-u.yr)/u.dy)]*sc, mref=3.8*STRW1.M[STRW1.is];
    /* the cabin from the front, the landing gear, the propeller line */
    const X=v=>cx+v*k, Y=h=>y0+(1.93-h)*k; g.save(); g.strokeStyle=C.muted; g.lineWidth=2; g.lineCap="round"; [-1,1].forEach(d=>{ lline(g,[[X(d*0.42),Y(0.62)],[X(d*1.28),Y(0.22)]],C.muted,2.4); ldot(g,X(d*1.28),Y(0.2),0.2*k,mixC(C.panel,C.ink,0.6)); }); lline(g,[[X(0),Y(0.6)],[X(0),Y(0.2)]],C.muted,2); ldot(g,X(0),Y(0.18),0.17*k,mixC(C.panel,C.ink,0.6));
    g.fillStyle=mixC(C.panel,C.struct,0.35); g.strokeStyle=C.ink; g.lineWidth=1.4; g.beginPath(); g.moveTo(X(-0.45),Y(1.95)); g.lineTo(X(0.45),Y(1.95)); g.lineTo(X(0.55),Y(1.45)); g.quadraticCurveTo(X(0.55),Y(0.5),X(0),Y(0.5)); g.quadraticCurveTo(X(-0.55),Y(0.5),X(-0.55),Y(1.45)); g.closePath(); g.fill(); g.stroke();
    g.fillStyle=mixC(C.panel,C.ink,0.45); g.beginPath(); g.moveTo(X(-0.38),Y(1.88)); g.lineTo(X(0.38),Y(1.88)); g.lineTo(X(0.46),Y(1.5)); g.lineTo(X(-0.46),Y(1.5)); g.closePath(); g.fill(); ldot(g,X(0),Y(1.3),0.12*k,C.ink); g.restore();
    /* wings coloured by the bending moment, struts by their pull */
    const col=i=>mixC(C.ctrl,C.power,Math.min(1,Math.abs(u.M[i]*n)/mref)), P=i=>{ const v=u.yr+i*u.dy; return [v,y0-up(v)]; }, F=st.F, fc=Math.abs(F)<50?C.muted:F>0?C.hyd:C.power;
    lline(g,[[X(-u.yr),y0],[X(u.yr),y0]],C.muted,5);
    for(const d of [-1,1]){ if(!st.nost) lline(g,[[X(d*0.51),Y(0.68)],[X(d*u.ys),y0-up(u.ys)+4]],fc,3.4);
      for(let i=0;i<u.N;i+=6){ const a=P(i), b=P(i+6); lline(g,[[X(d*a[0]),a[1]],[X(d*b[0]),b[1]]],col(i+3),7.5-3.5*i/u.N); }
      for(let v=0.95;v<5.4;v+=0.55){ const f=u.wl(v)/u.wl(0)*n*H*0.034; if(Math.abs(f)>2) larrow(g,X(d*v),y0-up(v)-6-(f<0?-f:0),X(d*v),y0-up(v)-6-(f>0?f:0),C.hyd,1.5,5); }
      if(st.fuel) for(let v=0.9;v<2.5;v+=0.5){ const f=Math.sign(n||1)*8; larrow(g,X(d*v),y0-up(v)+(f>0?6:14),X(d*v),y0-up(v)+(f>0?14:6),C.fuel,1.5,5); }
      ldot(g,X(d*u.yr),y0,3,C.ink); }
    if(!st.nost) ltx(g,strF(F),W<560?W-8:X(4.2),Y(0.75),{c:fc,s:11,w:600,a:"right",rtl:true});
    ltx(g,"الانحناء مكبّر للتوضيح",cx,13,{c:C.muted,s:10,rtl:true}); if(st.fuel) ltx(g,"وزن الوقود",W<560?8:X(-4.2),Y(0.75),{c:C.fuel,s:11,a:"left",rtl:true});
    /* the two diagrams, root on the left */
    const r1={x:46,y:H*0.63,w:W/2-62,h:H*0.26}, r2={x:W/2+38,y:H*0.63,w:W/2-54,h:H*0.26}, V=Array.from(u.V,v=>v*n/1000), M=Array.from(u.M,v=>v*n/1000), top=a=>{ const m=Math.max(0.5,...a.map(Math.abs)); return kTicks(0,m*1.15,2).slice(-1)[0]||m; }, tv=top(V), tm=top(M), lim=a=>Math.max(0.6,...a.map(Math.abs))*1.2;
    const P1=lplot(g,r1,[u.yr,u.s],[-lim(V),lim(V)],{yt:[-tv,0,tv],yf:kFmt,yl:"قوة القص (kN)",ylr:true}), P2=lplot(g,r2,[u.yr,u.s],[-lim(M),lim(M)],{yt:[-tm,0,tm],yf:kFmt,yl:"عزم الانحناء (kN·m)",ylr:true});
    [[r1,P1,V,C.accent],[r2,P2,M,C.power]].forEach(([r,Q,a,c])=>{ lline(g,[[r.x,Q.Y(0)],[r.x+r.w,Q.Y(0)]],C.line,1); if(!st.nost) lline(g,[[Q.X(u.ys),r.y],[Q.X(u.ys),r.y+r.h]],C.muted,1,[3,3]); lline(g,a.map((v,i)=>[Q.X(u.yr+i*u.dy),Q.Y(v)]),c,2);
      ltx(g,"الجذر",r.x,r.y+r.h+12,{c:C.muted,s:10,rtl:true}); if(!st.nost) ltx(g,"الدعامة",Q.X(u.ys),r.y+r.h+12,{c:C.muted,s:10,rtl:true}); ltx(g,"الطرف",r.x+r.w,r.y+r.h+12,{c:C.muted,s:10,rtl:true}); });
  },
  ro(st){ const u=st.u, z=Math.abs(st.n)<0.005; return [["أكبر عزم انحناء",nf(Math.abs(st.M)/1000,1)+" kN·m"],["مكانه",z?"—":u.im===0?"عند الجذر":"عند نقطة الدعامة"],["أكبر قوة قص",nf(Math.abs(st.n)*u.vm/1000,1)+" kN"],[st.nost?"قوة الدعامة":st.F<0?"ضغط الدعامة":"شد الدعامة",st.nost?"—":nf(Math.abs(st.F)/1000,1)+" kN"],["تخفيف الحمل بوزن الوقود",st.fuel?nf((1-(st.nost?u.M[0]/st.dry.M[0]:u.F/st.dry.F))*100,0)+"%":"—"],["معامل الحمل",nf(st.n,2)+" g"]]; },
  eq:["dV/dy = −(w_lift − w_weight) ,  dM/dy = −V","w_lift(y) = (4L/πs) √(1 − (y/s)²)   (توزيع إهليلجي)","F = M₀ / (d · sin θ)   (قوة الدعامة)","σ = M·z / I   (إجهاد الانحناء)"],
  note:["أعلى إجهاد قرب نقطة الدعامة، لذلك يهم فحص وصلاتها والعارضة الأمامية هناك.","عند مطب سالب ينقلب الحمل: الجزء العلوي من الجناح يصير تحت الشد والسفلي تحت الضغط، والدعامة تنضغط بدل ما تنشد.","الحدان +3.8g و−1.52g للفئة العادية والقلابات مرفوعة. هيكل السيسنا مصمم على 1.5 ضعف الحد، وهذا هامش للتصميم وليس مساحة للطيار: لا تتجاوز الحد.","قوة الدعامة F تأتي من عزم الرفع والوقود حول الجذر (M₀)، مقسوماً على بُعد نقطة الدعامة عن الجذر (d) وعلى جيب ميلها (sin θ). فالدعامة المائلة قليلاً تنشد أكثر.","غير محسوب هنا: وزن الجناح نفسه (يخفف الأحمال قليلاً)، والرفع على الذيل، وفتل الجناح، والضغط على طول الجزء الداخلي من الجناح: الدعامة المائلة المشدودة تسحبه نحو الجسم بمقدار F·cos θ.","افترضنا الوقود موزعاً بالتساوي من الجذر إلى الدعامة. لو كان أقرب إلى الجذر لقلّ تخفيف الحمل عن الرقم المعروض."],
  quiz:[{q:"في جناح السيسنا المدعوم، أين يكون عزم الانحناء أكبر؟",o:["عند الطرف","عند نقطة الدعامة","عند الجذر"],a:1,why:"الجزء الخارجي كله ينثني حول نقطة الدعامة. أما الجذر فوصلته مثل المفصل، فعزم الانحناء عنده صفر تقريباً. وفي جناح بلا دعامة يكون الأكبر عند الجذر."},
        {q:"كيف يؤثر الوقود داخل الجناح على حمل الدعامة في الطيران؟",o:["يزيده لأنه يزيد الرفع","يقلله لأن وزنه يعاكس الرفع","لا يؤثر عليه أبداً"],a:1,why:"وزن الوقود داخل الجناح يعطي عزماً حول الجذر معاكساً لعزم الرفع، فتحتاج الدعامة شداً أقل عند نفس الوزن الكلي."}],
  ref:"الموضوع المقابل: انحناء العوارض وتحليل أحمال الجناح (Bending of Beams, Wing Loads).",
  show:{ar:"اعرض الجناح والدعامة على الطائرة",c7:["wing","wing_strut"]}
});

const MAT={al:{n:"ألمنيوم 2024",E:73e9,sy:324e6},ti:{n:"تيتانيوم Ti-6Al-4V",E:114e9,sy:880e6},st:{n:"فولاذ 4340",E:200e9,sy:1000e6}};
LESSONS.str.push({
  ar:"انبعاج الأعمدة", en:"Buckling of columns", alt:"عمود يُضغط تدريجياً فيبدأ ينحني جانبياً حتى ينبعج، مع منحنى أويلر للإجهاد الحرج",
  intro:["الأجزاء النحيفة تحت الضغط قد تفشل قبل أن يصل الإجهاد لحد المادة: تنحني فجأة جانبياً. هذا «الانبعاج». مثاله في السيسنا دعامة الجناح: في الطيران تكون مشدودة، لكنها تنضغط على الأرض تحت وزن الجناح ووقوده، وتنضغط أكثر عند الحمل السالب.",
         "الحمل الحرج يقل مع مربع الطول، ويعتمد على طريقة تثبيت الطرفين. العمود القصير السميك يفشل بالسحق، والطويل النحيف بالانبعاج. المثال هنا أنبوب مستدير بطول دعامة السيسنا تقريباً (2.4 m)، وحمله 15 kN قريب من تقديرنا للدعامة عند ‎−1.52g‎ في الدرس الأول من هذا الكتاب. أما القطر والسماكة فمثال للشرح، ومقطع الدعامة الحقيقي انسيابي. حرّك الحمل واقترب من الحد."],
  ctl:[{k:"P",ar:"الحمل المضغوط P",min:0,max:120,step:0.5,v:15,f:v=>nf(v,1)+" kN"},{k:"L",ar:"طول العمود",min:0.3,max:3,step:0.05,v:2.4,f:v=>nf(v,2)+" m"},{k:"D",ar:"القطر الخارجي للأنبوب",min:20,max:80,step:1,v:70,f:v=>nf(v,0)+" mm"},{k:"tw",ar:"سماكة الجدار",min:1,max:5,step:0.1,v:2,f:v=>nf(v,1)+" mm"}],
  pre:[{ar:"طرفان مفصليان K=1",set:{K:1}},{ar:"مثبت وحر K=2",set:{K:2}},{ar:"طرفان مثبتان K=0.5",set:{K:0.5}},{ar:"أنبوب فولاذ",set:{mat:"st"}},{ar:"أنبوب ألمنيوم",set:{mat:"al"}}],
  init(st){ st.K=1; st.mat="al"; st.amp=0; },
  calc(st){ const m=MAT[st.mat]||MAT.al, Do=st.D/1000, Di=Do-2*st.tw/1000, I=Math.PI/64*(Do**4-Di**4), A=Math.PI/4*(Do*Do-Di*Di), r=Math.sqrt(I/A);
    st.m=m; st.A=A; st.r=r; st.lam=st.K*st.L/r; st.Pcr=Math.PI*Math.PI*m.E*I/Math.pow(st.K*st.L,2); st.Py=m.sy*A; st.sig=st.P*1000/A;
    st.Pf=Math.min(st.Pcr,st.Py); st.mode=st.Pcr<st.Py?"انبعاج":"سحق (خضوع المادة)"; st.rat=st.P*1000/st.Pf; },
  step(st,dt){ const tgt=st.rat>=1?1:Math.min(1,0.02/(1-st.rat)); st.amp=lease(st.amp,tgt,dt,5); },
  draw(g,W,H,st,C){
    const cx=W*0.22, yt=Math.max(H*0.16,66), yb=H*0.9, Lp=yb-yt, A=st.amp*Lp*0.22, failed=st.rat>=1;
    const shp=f=>st.K===2?(1-Math.cos(Math.PI*f/2)):(st.K===0.5?(1-Math.cos(2*Math.PI*f))/2:Math.sin(Math.PI*f));
    const pts=[]; for(let i=0;i<=40;i++){ const f=i/40; pts.push([cx+A*shp(f),yb-f*Lp]); }
    lline(g,pts,failed?C.power:C.ink,Math.max(3,st.D/6));
    g.fillStyle=C.muted; g.fillRect(cx-30,yb,60,8); if(st.K!==2) g.fillRect(cx-30+(st.K===2?A:0),yt-8,60,8);
    larrow(g,pts[40][0],yt-42,pts[40][0],yt-10,C.power,3+Math.min(5,st.rat*3),10); ltx(g,"P",pts[40][0]+16,yt-28,{c:C.power,s:13,w:600,m:true});
    ltx(g,failed?(st.mode==="انبعاج"?"انبعج العمود!":"سُحقت المادة!"):"P / P_crit = "+nf(st.rat,2),cx,13,{c:failed?C.power:C.ink,s:12,w:600,rtl:failed});
    const r={x:W*0.46,y:22,w:W*0.5,h:H-70}, smax=Math.max(st.m.sy*1.3,1);
    const P=lplot(g,r,[0,250],[0,smax],{xt:[0,50,100,150,200,250],yt:[0,st.m.sy],yf:t=>nf(t/1e6,0),xl:"النحافة KL/r",xlr:true,yl:"الإجهاد الحرج (MPa)",ylr:true});
    lclip(g,r); const e=[]; for(let l=8;l<=250;l+=2) e.push([P.X(l),P.Y(Math.min(smax,Math.PI*Math.PI*st.m.E/(l*l)))]); lline(g,e,C.ctrl,2.2);
    lline(g,[[r.x,P.Y(st.m.sy)],[r.x+r.w,P.Y(st.m.sy)]],C.fuel,1.6,[5,4]); ldot(g,P.X(Math.min(250,st.lam)),P.Y(Math.min(smax,st.Pf/st.A)),6,C.accent); g.restore();
    ltx(g,"منحنى أويلر",r.x+r.w-6,r.y+14,{c:C.ctrl,s:10,a:"right",rtl:true}); ltx(g,"حد خضوع المادة",r.x+r.w-6,P.Y(st.m.sy)-9,{c:C.fuel,s:10,a:"right",rtl:true});
  },
  ro(st){ return [["الحمل الحرج للانبعاج",nf(st.Pcr/1000,1)+" kN"],["حمل السحق",nf(st.Py/1000,1)+" kN"],["نمط الفشل الأول",st.mode],["النحافة KL/r",nf(st.lam,0)],["الإجهاد الحالي",nf(st.sig/1e6,1)+" MPa"],["المادة / K",st.m.n+" / "+nf(st.K,1)]]; },
  eq:["P_cr = π² E I / (K L)²","σ_cr = π² E / (KL/r)² ,  r = √(I/A)","أنبوب: I = π(D⁴ − d⁴)/64","K: مفصلي–مفصلي 1 · مثبت–حر 2 · مثبت–مثبت 0.5"],
  note:["مضاعفة الطول تقسم حمل الانبعاج على 4.","الطعجة أو الانحناء في الدعامة خطر حتى لو كان صغيراً: الأنبوب المنحني أصلاً ينبعج بحمل أقل من هذا الحساب. لا تحكم عليه بالعين، اعرضه على فني الصيانة.","العمود المتوسط، بين القصير والطويل، يفشل بحمل أقل من الحسابين معاً (في ألمنيوم هذا المثال عند نحافة أقل من 67 تقريباً)، فالرقم هنا متفائل. مثلاً: إذا كان طرفا الأنبوب مثبتين (K=0.5) وبقيت مقاساته الأولى، فالحمل المعروض أعلى بنحو الربع من معادلة جونسون المستعملة للأعمدة المتوسطة.","الأنبوب أكفأ من القضيب المصمت لنفس الوزن لأن المادة بعيدة عن المحور فيكبر I.","في جلد الطائرة الرقيق قد «يتجعد» الجلد بين الأعمدة الطولية تحت الضغط بدون أن ينهار الهيكل؛ التصميم يسمح بذلك أحياناً."],
  quiz:[{q:"إذا ضاعفنا طول عمود مفصلي الطرفين، حمل الانبعاج:",o:["يقل للنصف","يقل للربع","لا يتغيّر"],a:1,why:"P_cr ∝ 1/L²."},
        {q:"عمود قصير وسميك جداً يفشل غالباً بـ:",o:["الانبعاج","السحق (خضوع المادة)","الالتواء"],a:1,why:"نحافته صغيرة فحمل أويلر عالٍ جداً، والمادة تخضع قبله."}],
  ref:"الموضوع المقابل: انبعاج الأعمدة والصفائح (Elastic Buckling of Columns and Plates).",
  show:{ar:"اعرض دعامة الجناح على الطائرة",c7:["wing_strut"]}
});

LESSONS.str.push({
  ar:"الالتواء: المقاطع المغلقة والمفتوحة", en:"Torsion of thin-walled closed and open sections", alt:"صندوق جناح يلتف تحت عزم، وتدفق القص يدور حول المقطع، ومقارنة مع مقطع مشقوق مفتوح",
  intro:["صندوق الجناح أنبوب مغلق رقيق الجدار. عندما يُلوى، يدور «تدفق قص» ثابت حول الجدار كله (معادلة بريت–باتو)، ويقاوم الالتواء بصلابة عالية جداً.",
         "إذا انقطع الجدار في مكان واحد (مقطع مفتوح)، تنهار صلابة الالتواء آلاف المرات أو أكثر، لأن القص يضطر يدور داخل سماكة الجدار الرقيق فقط. فعّل «مقطع مفتوح» وشاهد الفرق.",
         "في السيسنا يلتوي الجناح لما ينزل القلاب أو يتحرك الجُنيح، والصندوق الذي يقاوم الالتواء هو العارضتان مع الجلد بينهما. والعارضة الخلفية في السيسنا لا تمتد على طول الجناح كله (دليل الطائرة، القسم 7)، فلا يصل هذا الصندوق إلى الطرف. المقاسات والعزم هنا مثال بحجم طائرة خفيفة، وليست من دليلها."],
  ctl:[{k:"T",ar:"عزم الالتواء",min:0.1,max:10,step:0.1,v:1.5,f:v=>nf(v,1)+" kN·m"},{k:"b",ar:"عرض الصندوق",min:0.3,max:1.2,step:0.05,v:0.7,f:v=>nf(v,2)+" m"},{k:"h",ar:"ارتفاع الصندوق",min:0.1,max:0.4,step:0.01,v:0.18,f:v=>nf(v,2)+" m"},{k:"tk",ar:"سماكة الجلد",min:0.4,max:2,step:0.1,v:0.6,f:v=>nf(v,1)+" mm"}],
  tog:[{k:"open",ar:"مقطع مفتوح (مشقوق)",v:false}],
  init(st){ st.phd=0; st.ph=0; },
  calc(st){ const G=27e9, t=st.tk/1000, A=st.b*st.h, per=2*(st.b+st.h), T=st.T*1000, J=per*t*t*t/3;
    st.q=T/(2*A); st.tauC=st.q/t; st.thC=T*per/t/(4*A*A*G); st.tauO=T*t/J; st.thO=T/(G*J); const two=v=>{ const e=Math.pow(10,Math.floor(Math.log10(v))-1); return Math.round(v/e)*e; }; st.ratio=two(st.thO/st.thC);   /* two figures are enough for the ratio and for the twist of the open section */
    st.thr=st.open?two(st.thO/D2R):st.thC/D2R; st.tau=st.open?st.tauO:st.tauC; st.th=st.open?st.thO:st.thC; },
  step(st,dt){ st.ph+=dt; st.phd=lease(st.phd,Math.min(1.2,st.th*5*15),dt,4); },
  draw(g,W,H,st,C){
    const L=W*0.5, x0=W*0.12, cy=H*0.5, bw=Math.min(W*0.18,H*0.5)*st.b/0.7, bh=Math.min(W*0.18,H*0.5)*st.h/0.42;
    const corner=(f)=>{ const a=st.phd*f, ca=Math.cos(a), sa=Math.sin(a), cx=x0+f*L, cyy=cy-f*H*0.08; return [[-bw/2,-bh/2],[bw/2,-bh/2],[bw/2,bh/2],[-bw/2,bh/2]].map(([u,v])=>[cx+(u*ca-v*sa)*0.55+u*0.0,cyy+(u*sa+v*ca)]); };
    for(let c=0;c<4;c++){ const pts=[]; for(let i=0;i<=20;i++){ pts.push(corner(i/20)[c]); } lline(g,pts,C.muted,1.4); }
    const f0=corner(0), f1=corner(1);
    g.fillStyle=mixC(C.panel,C.struct,0.4); g.strokeStyle=C.ink; g.lineWidth=2; g.beginPath(); f1.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.fill(); g.stroke();
    g.fillStyle=mixC(C.panel,C.struct,0.2); g.beginPath(); f0.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.fill(); g.stroke();
    if(st.open){ const m=[(f1[0][0]+f1[1][0])/2,(f1[0][1]+f1[1][1])/2]; g.strokeStyle=C.panel; g.lineWidth=6; g.beginPath(); g.moveTo(m[0]-3,m[1]); g.lineTo(m[0]+3,m[1]); g.stroke(); }
    g.save(); g.strokeStyle=C.power; g.lineWidth=2.5; g.setLineDash([8,7]); g.lineDashOffset=-st.ph*30; g.beginPath(); f1.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); if(!st.open) g.closePath(); g.stroke(); g.restore();
    larrow(g,x0+L+bw*0.8,cy-H*0.08-bh*0.7,x0+L+bw*0.8,cy-H*0.08+bh*0.7,C.ink,2,8); ltx(g,"T",x0+L+bw*0.8+10,cy-H*0.08,{s:13,w:600,m:true});
    ltx(g,"الالتواء مكبّر للتوضيح · طول الصندوق 5 m",W-12,18,{c:C.muted,s:10,a:"right",rtl:true});
    ltx(g,st.open?"مفتوح: صلابة أقل بـ "+nf(st.ratio,0)+" مرة":"مغلق: تدفق قص ثابت q حول الجدار",W-12,H-16,{c:st.open?C.power:C.hyd,s:12,w:600,a:"right",rtl:true});
  },
  ro(st){ return [["تدفق القص q (مغلق)",nf(st.q/1000,1)+" N/mm"],["أقصى إجهاد قص",nf(st.tau/1e6,1)+" MPa"],["معدل الالتواء",nf(st.thr,st.open?0:4)+" °/m"],["صلابة المفتوح أقل بـ",nf(st.ratio,0)+" مرة"]]; },
  eq:["مغلق (بريت–باتو): q = T / (2A) ,  τ = q / t","dθ/dz = (T / 4A²G) ∮ ds/t","مفتوح: J = (1/3) Σ s t³ ,  τ_max = T t / J ,  dθ/dz = T / (G J)"],
  note:["لهذا يُبنى الجناح كصندوق مغلق بين العارضتين الأمامية والخلفية، والجلد جزء أساسي من الهيكل.","الفتحات تقطع المسار المغلق، فتُقوّى حوافها: أبواب المقصورة في الجسم، وفتحات الفحص تحت الجناح. لذلك ركّب أغطية الفحص بكل براغيها.","في المقطع المفتوح يظهر أحياناً إجهاد أعلى بكثير مما تتحمله أي سبيكة، والتواء غير واقعي: معناه أن المقطع لا يستطيع حمل هذا العزم أصلاً.","المساحة المحصورة A أهم من سماكة الجدار: صندوق أعرض يقاوم الالتواء أفضل بكثير."],
  quiz:[{q:"لماذا المقطع المغلق أصلب بكثير في الالتواء من المفتوح؟",o:["لأنه أثقل","لأن تدفق القص يدور حول المساحة المحصورة كلها","لأن مادته مختلفة"],a:1,why:"في المغلق ذراع العزم هو المساحة المحصورة، وفي المفتوح القص يدور داخل السماكة الرقيقة فقط."},
        {q:"في المقطع المغلق، تدفق القص q:",o:["ثابت حول المحيط","صفر عند الزوايا","يتغيّر مع السماكة"],a:0,why:"q = T/(2A) ثابت، بينما الإجهاد τ = q/t يكبر حيث الجدار أرق."}],
  ref:"الموضوع المقابل: التواء المقاطع رقيقة الجدار (Torsion of Thin-Walled Sections).",
  show:{ar:"اعرض العارضتين وجلد الجناح على الطائرة",c7:["wing_skin","front_spar","rear_spar"]}
});

LESSONS.str.push({
  ar:"ضغط المقصورة والإجهاد في جسم الطائرة", en:"Pressurized fuselage: hoop and longitudinal stress", alt:"مقطع دائري لجسم الطائرة ينتفخ قليلاً بضغط المقصورة، مع أسهم إجهاد الطوق والإجهاد الطولي ومؤشر الضغط",
  intro:["على ارتفاع 12 كم الضغط خارج الطائرة حوالي ربع ضغط سطح البحر، بينما المقصورة مضغوطة كأنها على ارتفاع 2400 م تقريباً. الفرق يدفع الجدار للخارج مثل البالون.",
         "جسم الطائرة أسطوانة رقيقة الجدار، والإجهاد حول المحيط («الطوق») ضعف الإجهاد على الطول. وكل رحلة دورة ضغط كاملة، لذلك التعب (Fatigue) من أهم ما يصمم عليه الهيكل."],
  ctl:[{k:"hf",ar:"ارتفاع الطيران",min:0,max:13000,step:100,v:12500,f:v=>nf(v,0)+" m"},{k:"hc",ar:"ارتفاع المقصورة المكافئ",min:0,max:2500,step:50,v:2400,f:v=>nf(v,0)+" m"},{k:"r",ar:"نصف قطر الجسم",min:1.5,max:4,step:0.05,v:3.55,f:v=>nf(v,2)+" m"},{k:"tk",ar:"سماكة الجلد",min:1,max:4,step:0.1,v:2,f:v=>nf(v,1)+" mm"}],
  pre:[{ar:"قريب من A380",set:{r:3.55,tk:2}},{ar:"قريب من 737",set:{r:1.88,tk:1.6}}],
  init(st){ st.inf=0; },
  calc(st){ st.dp=Math.max(0,isa(st.hc).p-isa(st.hf).p); st.sh=st.dp*st.r/(st.tk/1000); st.sl=st.sh/2; },
  step(st,dt){ st.inf=lease(st.inf,st.dp,dt,3); },
  draw(g,W,H,st,C){
    const cx=W*0.3, cy=H*0.5, R0=Math.min(W*0.2,H*0.36), R=R0*(1+0.06*st.inf/60000);
    g.fillStyle=mixC(C.panel,C.sys,0.12); g.strokeStyle=C.ink; g.lineWidth=3; g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.fill(); g.stroke();
    lline(g,[[cx-R*0.95,cy+R*0.35],[cx+R*0.95,cy+R*0.35]],C.muted,2);
    for(let i=0;i<12;i++){ const a=i/12*Math.PI*2, k=clamp(st.inf/60000,0,1.2); larrow(g,cx+Math.cos(a)*R*0.45,cy+Math.sin(a)*R*0.45,cx+Math.cos(a)*R*(0.45+0.4*k),cy+Math.sin(a)*R*(0.45+0.4*k),C.sys,1.6,6); }
    for(let i=0;i<8;i++){ const a=i/8*Math.PI*2+st.t*0.2, x=cx+Math.cos(a)*(R+10), y=cy+Math.sin(a)*(R+10), L=6+24*clamp(st.sh/150e6,0,1.3); larrow(g,x,y,x-Math.sin(a)*L,y+Math.cos(a)*L,C.power,2,6); }
    ltx(g,"σ_طوق",cx,cy-R-24,{c:C.power,s:12,w:600});
    const sx=W*0.58, sw=W*0.36, sy=cy-H*0.12, shh=H*0.24;
    g.fillStyle=mixC(C.panel,C.sys,0.08); g.strokeStyle=C.ink; g.lineWidth=2; g.beginPath(); g.ellipse(sx,sy+shh/2,10,shh/2,0,0,Math.PI*2); g.fill(); g.stroke(); g.strokeRect(sx,sy,sw,shh);
    const Ll=8+30*clamp(st.sl/75e6,0,1.3); [[sy+shh*0.25],[sy+shh*0.75]].forEach(([y])=>{ larrow(g,sx+sw+4,y,sx+sw+4+Ll,y,C.fuel,2,7); });
    ltx(g,"σ_طولي = نصف σ_طوق",sx+sw/2,sy+shh+18,{c:C.fuel,s:11,rtl:true});
    const gx=W*0.76, gy=H*0.18; ltx(g,"Δp = "+nf(st.dp/1000,1)+" kPa ("+nf(st.dp/6894.76,2)+" psi)",gx,gy,{s:13,w:600,m:true});
  },
  ro(st){ return [["فرق الضغط Δp",nf(st.dp/1000,1)+" kPa ("+nf(st.dp/6894.76,2)+" psi)"],["إجهاد الطوق",nf(st.sh/1e6,1)+" MPa"],["الإجهاد الطولي",nf(st.sl/1e6,1)+" MPa"],["دورة ضغط لكل رحلة","نعم: حمل تعب متكرر"]]; },
  eq:["σ_hoop = Δp · r / t","σ_long = Δp · r / (2t)","Δp = p_cabin − p_outside"],
  note:["في الخمسينيات تحطمت طائرات «كومت» بسبب شقوق تعب بدأت من زوايا نوافذ مربعة؛ منذها النوافذ مستديرة الزوايا.","الطائرات الحديثة المصنوعة من المركبات (مثل 787) تسمح بارتفاع مقصورة أقل (حوالي 1800 م) لأن مقاومتها للتعب أعلى.","الجلد الحقيقي يُدعّم بإطارات دائرية وأعمدة طولية، فالإجهاد الفعلي أقل من هذا الحساب البسيط في أغلب المواقع."],
  quiz:[{q:"في أسطوانة رقيقة تحت ضغط داخلي، إجهاد الطوق مقارنة بالطولي:",o:["مساوٍ","ضعفه","نصفه"],a:1,why:"σ_hoop = pr/t و σ_long = pr/(2t)."},
        {q:"لماذا يُحسب الهيكل على التعب؟",o:["لأن كل رحلة تضغط وتفرّغ المقصورة مرة","لأن الطائرة تطير ببطء","لأن الوقود ثقيل"],a:0,why:"آلاف دورات الضغط عبر عمر الطائرة يمكن أن تنمّي شقوقاً صغيرة."}],
  ref:"الموضوع المقابل: الأوعية رقيقة الجدار تحت الضغط والتعب (Thin-Walled Pressure Vessels, Fatigue).",
  show:{ar:"اعرض تمدد الهيكل على الطائرة",fn:()=>lrnSel("fuse_mid",1)}
});

/* =====================================================================================
   Books 6–7: flight stability & automatic control; aerodynamics, aeronautics & flight mechanics
   ===================================================================================== */
/* small complex helpers and polynomial roots (Durand–Kerner) */
const cx_=(re,im)=>({re,im}), cmul=(a,b)=>cx_(a.re*b.re-a.im*b.im,a.re*b.im+a.im*b.re), cdiv=(a,b)=>{ const d=b.re*b.re+b.im*b.im||1e-30; return cx_((a.re*b.re+a.im*b.im)/d,(a.im*b.re-a.re*b.im)/d); }, csub=(a,b)=>cx_(a.re-b.re,a.im-b.im), cadd=(a,b)=>cx_(a.re+b.re,a.im+b.im);
function polyRoots(c){ /* c: [1,c1,...,cn] for x^n + c1 x^(n-1) + ... */ const n=c.length-1; let z=[]; for(let i=0;i<n;i++) z.push(cmul(cx_(0.4,0.9),i?z[i-1]:cx_(1,0)));
  const P=x=>{ let r=cx_(1,0); for(let i=1;i<=n;i++) r=cadd(cmul(r,x),cx_(c[i],0)); return r; };
  for(let it=0;it<500;it++){ let mv=0; z=z.map((zi,i)=>{ let d=cx_(1,0); z.forEach((zj,j)=>{ if(j!==i) d=cmul(d,csub(zi,zj)); }); const dz=cdiv(P(zi),d); mv=Math.max(mv,Math.hypot(dz.re,dz.im)); return csub(zi,dz); }); if(mv<1e-12) break; }
  return z; }
function charPoly(A){ const n=A.length, I=A.map((r,i)=>r.map((_,j)=>i===j?1:0)); let M=A.map(r=>r.map(()=>0)), c=[1];
  const mm=(X,Y)=>X.map((r,i)=>Y[0].map((_,j)=>r.reduce((s,v,k)=>s+v*Y[k][j],0)));
  for(let k=1;k<=n;k++){ M=mm(A,M).map((r,i)=>r.map((v,j)=>v+c[k-1]*I[i][j])); const AM=mm(A,M); let tr=0; for(let i=0;i<n;i++) tr+=AM[i][i]; c.push(-tr/k); }
  return c; }
