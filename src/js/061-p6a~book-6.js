/* ---------------- Book 6: Flight Stability and Automatic Control ---------------- */
/* the Cessna in the stability labs of this book. Its manual prints no stability derivative, so these are ESTIMATES for level cruise at 64 m/s true
   (124 KTAS at 8,000 ft: data/c172s-training-values.json perf.cruise_table, 2700 RPM), rho 0.963, 2550 lb: rounded between the typical coefficients
   of a light single of this size and shape and what the site's own flight model gives (sim/aero.js on the measured outline, sim/airframe.js for the
   inertias 1739, 1807 and 3036 kg m2). Side motion: C_lb -0.09, C_lp -0.47, C_lr 0.10, C_nb 0.065, C_np -0.03, C_nr -0.10, C_Yb -0.31 make
   Yb/U -0.13, L_b -18, L_p -8.3, L_r 1.7, N_b 7.5, N_p -0.3, N_r -1.0. Nose up and down: Z_a/U 2.1, M_a -24, M_q + M_a' -5, M_de 32 (per second, per
   second squared): short period 5.9 rad/s with a damping ratio of 0.60 */
const FSC={U:64,Yb:-0.13,Lp:-8.3,Lr:1.7,Np:-0.3,Za:2.1,Ma:24,Mq:5,Mde:32};
/* the Cessna from behind (o.front: from ahead), m px per metre, the middle of the cabin at (x,y), rolled by ph (radians, clockwise on the screen);
   o.G the wing's angle upward (degrees), o.pos the wing's height on the body: 1 high (the Cessna, with its struts), 0 middle, -1 low */
function fscBack(g,x,y,m,ph,C,o){ o=o||{}; const pos=o.pos==null?1:o.pos, t=Math.tan((o.G==null?1.7:o.G)*D2R), hw=pos>0?1.95:pos<0?0.72:1.3, Y=h=>-(h-1.25)*m, X=v=>v*m;
  g.save(); g.translate(x,y); g.rotate(ph); g.strokeStyle=C.ink; g.lineWidth=1.2; g.lineJoin="round";
  if(o.front){ lline(g,[[X(-1.7),Y(0.95)],[X(1.7),Y(0.95)]],C.struct,2.5); lline(g,[[0,Y(1)],[0,Y(2.7)]],C.struct,2.5); }
  [-1,1].forEach(k=>{ lline(g,[[X(k*0.45),Y(0.65)],[X(k*1.28),Y(0.2)]],C.muted,2); g.fillStyle=mixC(C.panel,C.ink,0.7); g.fillRect(X(k*1.28)-0.09*m,Y(0.42),0.18*m,0.42*m); if(pos>0) lline(g,[[X(k*0.5),Y(0.7)],[X(k*2.55),Y(hw+2.55*t)]],C.muted,2); });
  g.fillStyle=mixC(C.panel,C.struct,0.35); g.beginPath(); [[-0.55,1.3],[-0.43,1.93],[0.43,1.93],[0.55,1.3],[0.42,0.6],[-0.42,0.6]].forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1]))); g.closePath(); g.fill(); g.stroke();
  [-1,1].forEach(k=>lline(g,[[0,Y(hw)],[X(k*5.5),Y(hw+5.5*t)]],mixC(C.panel,C.ink,0.75),Math.max(3,0.2*m)));
  if(o.front){ g.save(); g.globalAlpha=0.3; g.fillStyle=C.muted; g.beginPath(); g.arc(0,Y(1.37),0.965*m,0,Math.PI*2); g.fill(); g.restore(); ldot(g,0,Y(1.37),0.17*m,C.ink); }
  else { lline(g,[[X(-1.7),Y(0.95)],[X(1.7),Y(0.95)]],C.struct,2.5); lline(g,[[0,Y(1)],[0,Y(2.7)]],C.struct,2.5); }
  if(o.marks) o.marks(g,X,Y,hw,t); g.restore(); }
LESSONS.fsc.push({
  ar:"الأنماط الطولية: النمط القصير والفوغويد", en:"Longitudinal dynamic modes: short period and phugoid", alt:"لوحتان: على اليسار تذبذب سريع في زاوية الأنف يخمد خلال ثوانٍ، وعلى اليمين مسار طويل يرتفع وينخفض ببطء",
  intro:["إذا أزعجت طائرة مستقرة عن طيرانها المستوي، ترجع عبر نمطين مختلفين جداً. «النمط القصير»: تذبذب سريع في زاوية الأنف يخمد خلال ثوانٍ قليلة. و«الفوغويد»: تبادل بطيء بين الارتفاع والسرعة، تصعد فتبطئ ثم تنزل فتسرع. بالسيسنا على سرعة التطواف تاخذ الدورة نصف دقيقة تقريباً.",
         "اضغط «اضطراب» وشاهد الاثنين معاً. الفوغويد معروض بزمن مسرّع ×10 لأنه بطيء، ودوره يقارب √2·π·U/g، وU هي السرعة الحقيقية. تطواف السيسنا 172S على ارتفاع 8,000 قدم و2,700 دورة بالدقيقة 124 عقدة حقيقية، يعني حوالي 64 متراً بالثانية."],
  ctl:[{k:"U",ar:"السرعة الحقيقية",min:25,max:85,step:1,v:64,f:v=>nf(v,0)+" m/s ("+nf(v*KT,0)+" kt)"},{k:"LD",ar:"L/D",min:5,max:15,step:0.5,v:9,f:v=>nf(v,1)},{k:"wsp",ar:"تردد النمط القصير ωn",min:1,max:8,step:0.1,v:5.9,f:v=>nf(v,1)+" rad/s"},{k:"zsp",ar:"تخميد النمط القصير ζ",min:0.1,max:0.9,step:0.01,v:0.6,f:v=>nf(v,2)}],
  /* 68 KIAS is 68 KCAS, 35 m/s at sea level; the short period there by the same estimate as FSC: 3.7 rad/s, 0.67 */
  pre:[{ar:"السيسنا بالتطواف",set:{U:64,LD:9,wsp:5.9,zsp:0.6}},{ar:"السيسنا بأفضل انزلاق، مستوى البحر",set:{U:35,LD:9,wsp:3.7,zsp:0.67}}],
  act:{ar:"اضطراب",fn:st=>{ st.t0=st.t; }},
  init(st){ st.t0=0; }, onSet(st){ st.t0=st.t; },
  calc(st){ st.wp=Math.SQRT2*G0/st.U; st.zp=1/(Math.SQRT2*st.LD); st.wdp=st.wp*Math.sqrt(1-st.zp*st.zp); st.Tp=2*Math.PI/st.wdp;
    st.wds=st.wsp*Math.sqrt(1-st.zsp*st.zsp); st.Ts=2*Math.PI/st.wds; st.th2=Math.log(2)/(st.zp*st.wp); },
  draw(g,W,H,st,C){
    const tau=st.t-st.t0, ths=t=>6*Math.exp(-st.zsp*st.wsp*t)*Math.cos(st.wds*t), hp=t=>Math.exp(-st.zp*st.wp*t)*Math.sin(st.wdp*t);
    const half=W*0.48;
    ltx(g,"النمط القصير (زمن حقيقي)",half/2,16,{c:C.muted,s:11,rtl:true}); ltx(g,"الفوغويد (زمن مسرّع ×10)",half+W*0.04+half/2,16,{c:C.muted,s:11,rtl:true});
    lplane(g,half/2,H*0.3,Math.min(half*0.55,H*0.6),tau<12?ths(tau):0,C,{flip:true,c7:1});
    const r1={x:40,y:H*0.56,w:half-56,h:H*0.3}, P1=lplot(g,r1,[0,4],[-7,7],{xt:[0,1,2,3,4],yt:[-6,0,6],xl:"s",yl:"θ (°)"});
    lline(g,[[r1.x,P1.Y(0)],[r1.x+r1.w,P1.Y(0)]],C.line,1);
    const a1=[]; for(let t=0;t<=Math.min(4,tau);t+=0.02) a1.push([P1.X(t),P1.Y(ths(t))]); lline(g,a1,C.accent,2);
    const x2=half+W*0.04, r2={x:x2+30,y:H*0.56,w:half-46,h:H*0.3}, Tt=3*st.Tp, P2=lplot(g,r2,[0,Tt],[-1.2,1.2],{xt:[0,Math.round(st.Tp),Math.round(2*st.Tp),Math.round(3*st.Tp)],xl:"s",yl:"Δh"});
    lline(g,[[r2.x,P2.Y(0)],[r2.x+r2.w,P2.Y(0)]],C.line,1);
    const tp=Math.min(Tt,tau*10), a2=[]; for(let t=0;t<=tp;t+=Tt/300) a2.push([P2.X(t),P2.Y(hp(t))]); lline(g,a2,C.power,2);
    const py=H*0.3-hp(tp)*H*0.16, path=[]; for(let i=0;i<=60;i++){ const t=tp-i*st.Tp/60; if(t<0) break; path.push([x2+half*0.75-i*(half*0.7/60),H*0.3-hp(t)*H*0.16]); }
    lline(g,path,C.power,1.5,[4,4]); lplane(g,x2+half*0.75,py,Math.min(half*0.3,H*0.3),9*Math.exp(-st.zp*st.wp*tp)*Math.cos(st.wdp*tp),C,{flip:true,c7:1});
  },
  ro(st){ return [["دور الفوغويد",nf(st.Tp,0)+" s"],["تخميد الفوغويد ζ",nf(st.zp,3)],["زمن نصف السعة (فوغويد)",nf(st.th2,0)+" s"],["دور النمط القصير",nf(st.Ts,2)+" s"],["تخميد النمط القصير",nf(st.zsp,2)]]; },
  eq:["فوغويد (لانشستر): ω_n ≈ √2 · g / U₀ ,  ζ ≈ 1 / (√2 · L/D)","T = 2π / (ω_n √(1 − ζ²))","النمط القصير: θ(t) = A e^(−ζω_n t) cos(ω_d t)"],
  note:["النمط القصير سريع، ويحدد إحساس الطيار بالتحكم؛ لازم يكون تخميده جيداً (حوالي 0.35 إلى 1.3 في المعايير العسكرية).","الفوغويد بطيء وتخميده ضعيف، لكن الطيار يصححه بسهولة، والطيار الآلي يلغيه تقريباً.","كلما زادت L/D قلّ تخميد الفوغويد: الطائرة الأنظف تتأرجح أطول.","الأرقام هنا تقديرية: L/D حوالي 9 من رسم الانزلاق بدليل السيسنا، أما تردد النمط القصير وتخميده فلا يطبعهما الدليل، وحسبناهما بالتقريب من أبعاد الطائرة ووزنها. ومعادلة الفوغويد تفترض أن الدفع ثابت؛ دفع المروحة يقل لما تزيد السرعة، فالتخميد الحقيقي أكبر من المحسوب."],
  quiz:[{q:"في الفوغويد، ماذا يتبادل؟",o:["زاوية الهجوم وزاوية الأنف","الارتفاع والسرعة (طاقة كامنة وحركية)","الدفع والسحب"],a:1,why:"زاوية الهجوم شبه ثابتة، والطائرة تحوّل السرعة إلى ارتفاع وبالعكس."},
        {q:"دور الفوغويد للسيسنا عند 64 m/s تقريباً:",o:["2 ثانية","29 ثانية","10 دقائق"],a:1,why:"T ≈ √2·π·U/g = 1.414 × 3.14 × 64 / 9.81 ≈ 29 s."}],
  show:{ar:"اعرض دفة الارتفاع على الطائرة",c7:["elevator"]},
  ref:"الموضوع المقابل: الحركة الطولية — أنماط الطيران الديناميكية (Longitudinal Motion: Short-Period and Phugoid Modes)."
});

function latSys(st){ const g_U=G0/FSC.U, Yb=FSC.Yb, Lp=FSC.Lp, Lr=FSC.Lr, Np=FSC.Np;
  return [[Yb,0,-1,g_U],[st.Lb,Lp,Lr,0],[st.Nb,Np,st.Nr,0],[0,1,0,0]]; }
LESSONS.fsc.push({
  ar:"الأنماط الجانبية: الهولندي واللولبي والدحرجة", en:"Lateral–directional modes: Dutch roll, spiral and roll", alt:"منظر خلفي يبيّن ميلان الطائرة ومنظر علوي يبيّن اتجاهها، ومنحنيات الانزلاق الجانبي والميلان مع الزمن بعد ركلة دفة",
  intro:["الحركة الجانبية فيها ثلاثة أنماط. «الدحرجة الهولندية»: الطائرة تتأرجح يميناً ويساراً في الاتجاه والميلان معاً مثل متزلج. و«الدحرجة»: الميلان يتوقف بسرعة بعد ترك المقود. و«الحلزوني» (وهو «اللولبي» بعنوان الدرس): نمط بطيء جداً قد يجعل الطائرة تميل تدريجياً وتدخل في نزول حلزوني، وهو غير الدوران اللولبي (spin) الذي يأتي بعد الانهيار.",
         "النتائج هنا محسوبة من نموذج خطي بأربع متغيرات لطائرة خفيفة بحجم السيسنا 172S على سرعة تطوافها (64 متراً بالثانية): نحسب الجذور المميّزة للمصفوفة ونحاكي ركلة دفة. دليل الطائرة لا يطبع هذه المعاملات، فالقيم تقديرية. جرّب تقوية الاستقرار الاتجاهي (مثل ذيل عمودي أكبر)، أو تأثير الزاوية الزوجية (Dihedral)."],
  ctl:[{k:"Nb",ar:"الاستقرار الاتجاهي N_β (ذيل عمودي)",min:0.5,max:15,step:0.1,v:7.5,f:v=>nf(v,1)},{k:"Lb",ar:"تأثير الزاوية الزوجية L_β",min:-40,max:0,step:0.5,v:-18,f:v=>nf(v,1)},{k:"Nr",ar:"تخميد الانعراج N_r",min:-3,max:-0.1,step:0.05,v:-1,f:v=>nf(v,2)}],
  act:{ar:"ركلة دفة",fn:st=>{ st.t0=st.t; }},
  /* a bigger fin raises N_b and the yaw damping N_r together (the fin gives most of both), so its preset moves both */
  pre:[{ar:"السيسنا بالتطواف",set:{Nb:7.5,Lb:-18,Nr:-1}},{ar:"زاوية زوجية كبيرة",set:{Lb:-36,Nb:5,Nr:-1}},{ar:"ذيل عمودي كبير",set:{Nb:14,Lb:-6,Nr:-1.5}},{ar:"تخميد انعراج أكبر",set:{Nr:-2.5}}],
  init(st){ st.t0=0; }, onSet(st){ st.t0=st.t; },
  calc(st){ const A=latSys(st), r=polyRoots(charPoly(A)); st.roots=r;
    const cpx=r.filter(z=>Math.abs(z.im)>1e-6), real=r.filter(z=>Math.abs(z.im)<=1e-6).map(z=>z.re).sort((a,b)=>a-b);
    if(cpx.length){ const z=cpx[0], wn=Math.hypot(z.re,z.im); st.dr={wn,z:-z.re/wn,T:2*Math.PI/Math.abs(z.im)}; } else st.dr=null;
    st.roll=real.length?real[0]:null; st.spiral=real.length>1?real[real.length-1]:null;
    const tr=[]; let y=[0,0,0.5,0], psi=0; const f=(t,x)=>A.map(row=>row.reduce((s,v,j)=>s+v*x[j],0));
    for(let t=0;t<=40.0001;t+=0.02){ tr.push([t,y[0],y[3],psi]); psi+=y[2]*0.02; y=rk4(f,y,t,0.02); }
    st.tr=tr; },
  draw(g,W,H,st,C){
    const tau=(st.t-st.t0)%20, i=Math.min(st.tr.length-1,Math.round(tau/0.02)), [,b,ph,psi]=st.tr[i], cx=W*0.28, m=Math.min(W*0.46/11,H*0.05);
    ltx(g,"من الخلف: الميلان φ",cx,12,{c:C.muted,s:10,rtl:true}); fscBack(g,cx,H*0.24,m,clamp(ph,-1.4,1.4),C);
    const ty=H*0.66, L=Math.min(W*0.26,H*0.34), hd=psi+b; ltopc(g,cx,ty,L,-Math.PI/2+clamp(psi,-1.4,1.4),C);
    larrow(g,cx+Math.sin(hd)*L*0.78,ty-Math.cos(hd)*L*0.78,cx+Math.sin(hd)*L*0.5,ty-Math.cos(hd)*L*0.5,C.ctrl,2,7);
    ltx(g,"من الأعلى: الاتجاه والانزلاق β",cx,H-10,{c:C.muted,s:10,rtl:true});
    const r={x:W*0.63,y:24,w:W*0.34,h:H*0.42}; let mx=0.05; st.tr.forEach(p=>{ if(p[0]<=20) mx=Math.max(mx,Math.abs(p[1]),Math.abs(p[2])); }); mx=Math.min(mx*1.1,1.2);
    const P=lplot(g,r,[0,20],[-mx,mx],{xt:[0,5,10,15,20],yt:[-mx*0.8,0,mx*0.8],yf:t=>nf(t/D2R,mx<0.09?1:0)+"°",xl:"s"}); lline(g,[[r.x,P.Y(0)],[r.x+r.w,P.Y(0)]],C.line,1);
    lclip(g,r); const bb=[],pp=[]; st.tr.forEach((p,k)=>{ if(k%3) return; bb.push([P.X(p[0]),P.Y(p[1])]); pp.push([P.X(p[0]),P.Y(p[2])]); }); lline(g,bb,C.ctrl,1.8); lline(g,pp,C.power,1.8);
    lline(g,[[P.X(tau),r.y],[P.X(tau),r.y+r.h]],C.muted,1,[3,3]); g.restore();
    ltx(g,"β انزلاق",r.x,11,{c:C.ctrl,s:10,a:"left",rtl:true}); ltx(g,"φ ميلان",r.x+r.w,11,{c:C.power,s:10,a:"right",rtl:true});
    const rr={x:r.x,y:H*0.72,w:r.w,h:H*0.14}, Pr=lplot(g,rr,[-10,1.5],[-5,5],{xt:[-10,-5,0],xl:"Re(λ)"});
    lline(g,[[Pr.X(0),rr.y],[Pr.X(0),rr.y+rr.h]],C.line,1); lline(g,[[rr.x,Pr.Y(0)],[rr.x+rr.w,Pr.Y(0)]],C.line,1);
    st.roots.forEach(z=>{ const x=Pr.X(clamp(z.re,-10,1.5)), y=Pr.Y(clamp(z.im,-5,5)); g.strokeStyle=z.re>0?C.power:C.ink; g.lineWidth=2; g.beginPath(); g.moveTo(x-4,y-4); g.lineTo(x+4,y+4); g.moveTo(x+4,y-4); g.lineTo(x-4,y+4); g.stroke(); });
    ltx(g,"الجذور المميّزة",rr.x+rr.w,rr.y-10,{c:C.muted,s:10,a:"right",rtl:true});
  },
  ro(st){ const sp=st.spiral; return [["الهولندي: الدور",st.dr?nf(st.dr.T,2)+" s":"—"],["الهولندي: التخميد ζ",st.dr?nf(st.dr.z,3):"—"],["ثابت زمن الدحرجة",st.roll!=null?nf(-1/st.roll,2)+" s":"—"],
    ["الحلزوني",sp==null?"—":(sp<0?"مستقر (نصف السعة "+nf(Math.log(2)/-sp,0)+" s)":"غير مستقر (تضاعف "+nf(Math.log(2)/sp,0)+" s)")]]; },
  eq:["β̇ = Y_β β − r + (g/U₀) φ","ṗ = L_β β + L_p p + L_r r","ṙ = N_β β + N_p p + N_r r ,  φ̇ = p","det(λI − A) = 0  ⇒  الجذور المميّزة = الأنماط"],
  note:["زيادة الزاوية الزوجية تحسّن الاستقرار الحلزوني لكنها تسوء الدحرجة الهولندية؛ والذيل الكبير بالعكس. التصميم توازن بينهما. والذيل الأكبر يزيد N_β وتخميد الانعراج N_r سوا؛ إذا كبّرت N_β وحده تسرع الدحرجة الهولندية ولا تتخمد أحسن.","جناح السيسنا مستقيم وعالٍ وسرعتها قليلة، فتخميدها الطبيعي يكفي: بالحساب هنا تهدأ الدحرجة الهولندية بعد ثوانٍ، وطيارها الآلي يحرّك الجنيحات ودفة الارتفاع فقط. الطائرات النفاثة ذات الأجنحة المائلة تخميدها أضعف، لذلك فيها «مخمّد انعراج» يحرّك الدفة تلقائياً.","الحلزوني غير المستقر ببطء مقبول عادة لأن الطيار يصححه بسهولة. الخطر داخل الغيم: بلا أفق قد لا ينتبه الطيار إلى أن الطائرة تميل، فيراقب مؤشر الموقف دائماً."],
  quiz:[{q:"ما الذي يحسّن تخميد الدحرجة الهولندية مباشرة؟",o:["زيادة تخميد الانعراج (مخمّد انعراج)","تقليل الذيل العمودي","زيادة الوزن"],a:0,why:"المخمّد يعطي N_r أكبر سلبيةً فيستهلك طاقة التذبذب."},
        {q:"جذر حقيقي موجب صغير يعني:",o:["تذبذب سريع","انحراف بطيء يكبر مع الوقت (حلزوني غير مستقر)","استقرار تام"],a:1,why:"الجذر الموجب يعطي e^(λt) متزايداً، والصغير يعني أنه بطيء."}],
  show:{ar:"اعرض الذيل العمودي والدفة",c7:["vertical_stabilizer","rudder"]},
  ref:"الموضوع المقابل: الحركة الجانبية والاتجاهية (Lateral Directional Motion — Dutch Roll, Spiral, Roll Modes)."
});

/* st.mt: at 7 s a weight moves forward and the nose wants to go down, as much as 2 degrees of elevator (an illustration). Without a steady moment P alone
   would leave no error here, because the pitch angle is itself the integral of the pitch rate; with it P leaves 2 degrees / Kp and only I removes it.
   The overshoot, the rise and the settling time are read before that */
function pidSim(st){ const dt=0.002, Tend=14, T1=7, out=[]; let a=0,q=0,th=0,d=0,I=0; const lim=20*D2R, tc=st.cmd*D2R;
  for(let t=0;t<=Tend+dt/2;t+=dt){ const c=t>=1?tc:0, e=c-th; let dc=st.kp*e+st.ki*I-st.kd*q; const sat=Math.abs(dc)>lim; dc=clamp(dc,-lim,lim); if(!(sat&&Math.sign(e)===Math.sign(dc))) I+=e*dt;
    d+=(dc-d)/0.1*dt; const da=-FSC.Za*a+q, dq=-FSC.Ma*a-FSC.Mq*q+FSC.Mde*(d-(st.mt&&t>=T1?2*D2R:0)); a+=da*dt; q+=dq*dt; th+=q*dt; if(Math.round(t/dt)%10===0) out.push([t,th/D2R,d/D2R,c/D2R]); }
  const tgt=st.cmd, ys=out.filter(p=>p[0]>=1&&p[0]<T1); let mx=-1e9, tr10=null, tr90=null, ts=1; ys.forEach(p=>{ mx=Math.max(mx,p[1]); if(tr10==null&&p[1]>=0.1*tgt) tr10=p[0]; if(tr90==null&&p[1]>=0.9*tgt) tr90=p[0]; if(Math.abs(p[1]-tgt)>0.02*Math.abs(tgt)) ts=p[0]; });
  return {out,os:tgt?Math.max(0,(mx-tgt)/tgt*100):0,tr:tr10!=null&&tr90!=null?tr90-tr10:null,ts:ts-1,ess:tgt-out[out.length-1][1],dmax:Math.max(...out.map(p=>Math.abs(p[2])))}; }
LESSONS.fsc.push({
  ar:"الطيار الآلي: مثبّت زاوية الأنف (PID)", en:"Autopilot: pitch-attitude hold with PID control", alt:"طائرة ترفع أنفها نحو زاوية مطلوبة، ومنحنى الاستجابة مع الزمن وحركة دفة الارتفاع",
  intro:["الطيار الآلي يقيس زاوية الأنف θ، ويقارنها بالمطلوب، ويحرّك دفة الارتفاع (Elevator) ليصحح الفرق. أشهر طريقة: متحكم PID. الجزء P يتفاعل مع الخطأ الحالي، وI يزيل الخطأ المتبقي مع الوقت، وD يخمّد التذبذب. بالسيسنا 172S يحرّك الطيار الآلي محورين فقط: الميلان بالجنيحات، والأنف بدفة الارتفاع مع موازنة آلية. ما بيها خانق آلي، فالقدرة والسرعة تبقى مسؤولية الطيار.",
         "المحاكاة هنا لنموذج مبسّط لطائرة بحجم السيسنا على سرعة التطواف (النمط القصير + زاوية الأنف)، ومعاملاته تقديرية، مع محرّك صغير (Servo) لدفة الارتفاع له زمن استجابة، وحركته بالمختبر محدودة بـ±20°. غيّر المعاملات وراقب تجاوز الهدف والسرعة والتذبذب. وعند الثانية 7 يتحرك وزن داخل الطائرة للأمام فيريد الأنف أن ينزل: راقب أي متحكم يرجّعه إلى الهدف."],
  ctl:[{k:"cmd",ar:"زاوية الأنف المطلوبة",min:1,max:10,step:0.5,v:5,f:v=>nf(v,1)+"°"},{k:"kp",ar:"المعامل التناسبي Kp",min:0,max:5,step:0.05,v:2,f:v=>nf(v,2)},{k:"ki",ar:"المعامل التكاملي Ki",min:0,max:3,step:0.05,v:1,f:v=>nf(v,2)},{k:"kd",ar:"المعامل التفاضلي Kd",min:0,max:3,step:0.05,v:0.3,f:v=>nf(v,2)}],
  tog:[{k:"mt",ar:"وزن يتحرك للأمام عند الثانية 7",v:true}],
  pre:[{ar:"P فقط",set:{kp:2,ki:0,kd:0}},{ar:"PD",set:{kp:2,ki:0,kd:0.3}},{ar:"PID متوازن",set:{kp:2,ki:1,kd:0.3}},{ar:"عدواني",set:{kp:4.5,ki:2.5,kd:0.2}}],
  init(st){ st.t0=0; }, onSet(st){ st.t0=st.t; },
  calc(st){ Object.assign(st,pidSim(st)); },
  draw(g,W,H,st,C){
    const tau=(st.t-st.t0)%15, i=Math.min(st.out.length-1,Math.round(tau/0.02)), p=st.out[i], cx=W*0.21, cy=H*0.42;
    lline(g,[[W*0.02,cy],[W*0.4,cy]],C.line,1,[4,4]);
    lplane(g,cx,cy,Math.min(W*0.36,H*0.8),p[1],C,{flip:true,c7:1,marks:(g)=>{ g.save(); g.translate(0.46,0.023); g.rotate(-p[2]*D2R*2); g.fillStyle=C.power; g.fillRect(0,-0.007,0.06,0.014); g.restore(); }});
    const ca=-st.cmd*D2R, X=cx+Math.cos(ca)*W*0.2, Y=cy+Math.sin(ca)*W*0.2; lline(g,[[cx,cy],[X,Y]],C.hyd,1.6,[6,4]);
    ltx(g,"الهدف",X,Y-12,{c:C.hyd,s:10,rtl:true});
    ltx(g,"θ = "+nf(p[1],2)+"°",cx,H*0.74,{s:13,w:600,m:true}); ltx(g,"δ = "+nf(p[2],1)+"°",cx,H*0.82,{s:12,m:true,c:C.power}); ltx(g,"دفة الارتفاع",cx,H*0.89,{s:10,c:C.power,rtl:true});
    const r={x:W*0.51,y:24,w:W*0.45,h:H*0.42}, ymax=Math.max(st.cmd*1.6,...st.out.map(q=>q[1]))*1.05, P=lplot(g,r,[0,14],[0,ymax],{xt:[0,2,4,6,8,10,12,14],yt:[0,st.cmd],yl:"θ (°)"});
    lclip(g,r); lline(g,st.out.map(q=>[P.X(q[0]),P.Y(q[3])]),C.hyd,1.5,[5,4]); lline(g,st.out.map(q=>[P.X(q[0]),P.Y(q[1])]),C.accent,2.3);
    g.save(); g.globalAlpha=0.12; g.fillStyle=C.hyd; g.fillRect(r.x,P.Y(st.cmd*1.02),r.w,P.Y(st.cmd*0.98)-P.Y(st.cmd*1.02)); g.restore();
    if(st.mt) lline(g,[[P.X(7),r.y],[P.X(7),r.y+r.h]],C.power,1.2,[2,4]); lline(g,[[P.X(tau),r.y],[P.X(tau),r.y+r.h]],C.muted,1,[3,3]); g.restore();
    if(st.mt) ltx(g,"تحرّك الوزن",P.X(7),r.y-9,{s:10,c:C.power,rtl:true});
    const r2={x:r.x,y:H*0.7,w:r.w,h:H*0.17}, P2=lplot(g,r2,[0,14],[-20,20],{xt:[0,2,4,6,8,10,12,14],yt:[-20,0,20],xl:"s",yl:"دفة الارتفاع δ (°)",ylr:true});
    lline(g,[[r2.x,P2.Y(0)],[r2.x+r2.w,P2.Y(0)]],C.line,1); lline(g,st.out.map(q=>[P2.X(q[0]),P2.Y(q[2])]),C.power,1.8);
    ltx(g,"موجب = حافتها للأعلى",r2.x+r2.w-4,r2.y+r2.h-9,{c:C.muted,s:10,a:"right",rtl:true,bg:C.panel});   /* the next lesson counts it the other way: negative = edge up */
  },
  ro(st){ return [["تجاوز الهدف",nf(st.os,1)+"%"],["زمن الصعود 10→90%",st.tr!=null?nf(st.tr,2)+" s":"لا يصل"],["زمن الاستقرار (±2%)",st.ts<5.9?nf(st.ts,2)+" s":"> 6 s"],["الخطأ المتبقي",nf(st.ess,3)+"°"],["أقصى حركة لدفة الارتفاع",nf(st.dmax,1)+"°"]]; },
  eq:["δ_c = Kp·e + Ki·∫e dt − Kd·q ,  e = θ_cmd − θ","α̇ = −2.1 α + q ,  q̇ = −24 α − 5 q + 32 δ","δ̇ = (δ_c − δ) / 0.1   (الحد ±20°)"],
  note:["P وحده يترك خطأ متبقياً أو يتذبذب؛ إضافة D تخمّد، وإضافة I تزيل الخطأ النهائي.","المعاملات العدوانية تسرّع الاستجابة، لكنها تحرّك دفة الارتفاع بعنف وقد توصلها إلى حدها، وتسبب تجاوزاً كبيراً.","الطيار الآلي الحقيقي فيه حلقات متداخلة: حلقة داخلية لزاوية الأنف، وحلقة خارجية للارتفاع أو السرعة.","معاملات الطيار الآلي الحقيقي ما منشورة بدليل السيسنا، فالأرقام هنا للتوضيح فقط. والموازنة الآلية تحرّك لسان الموازنة حتى يخف الحمل المستمر عن محرّك دفة الارتفاع."],
  quiz:[{q:"ما وظيفة الجزء التكاملي I؟",o:["تخميد التذبذب","إزالة الخطأ المتبقي مع الوقت","تسريع الاستجابة فقط"],a:1,why:"يجمع الخطأ عبر الزمن فيستمر بالتصحيح حتى يصبح الخطأ صفراً."},
        {q:"لماذا يُستخدم معدل الأنف q في الجزء التفاضلي بدل مشتقة الخطأ؟",o:["لتجنب قفزة حادة في دفة الارتفاع عند تغيّر الأمر فجأة","لأنه أرخص","لأنه أكبر"],a:0,why:"اشتقاق الخطأ عند أمر مفاجئ يعطي قفزة كبيرة؛ استخدام القياس يتفاداها."}],
  show:{ar:"اعرض دفة الارتفاع على الطائرة",c7:["elevator","elevator_trim_tab"]},
  ref:"الموضوع المقابل: الطيار الآلي ونظرية التحكم الكلاسيكي (Autopilot Design — Displacement Autopilot, Classical Control)."
});

/* the Cessna: weight, wing area and the highest C_L from LCS. C_La, C_Lde and C_mde are estimates (not in the manual): rounded from the site's own flight
   model (sim/aero.js: 5.3, 0.36 and -1.16) and the typical figures of a light single; C_m0 so that the elevator is near neutral in the cruise. The angle of
   attack counts from the angle of no lift. Centre of gravity limits at 2550 lb (cg.fwd_2550_in 41, cg.aft_in 47.3, cg.lemac_in 25.9, cg.mac_in 58.8): 25.7 and 36.4 % MAC */
function trimSol(st){ const rho=isa(st.h*0.3048).rho, q=0.5*rho*st.V*st.V, W=st.w*LCS.mtow*G0, CL=W/(q*LCS.S), CLa=5.0, CLd=0.4, Cm0=0.06, Cmd=-1.2, Cma=-CLa*st.sm, det=CLa*Cmd-CLd*Cma;
  return {CL,al:(CL*Cmd+CLd*Cm0)/det,de:(CLa*(-Cm0)-Cma*CL)/det,q,Vs:Math.sqrt(2*W/(rho*LCS.S*LCS.cl0))}; }
LESSONS.fsc.push({
  ar:"التوازن والتقليم بالمصعد", en:"Trim: elevator angle for equilibrium", alt:"السيسنا من الجنب مع دفة الارتفاع مائلة لتحقيق التوازن، وأسهم رفع الجناح والذيل والوزن، ومنحنى زاوية دفة الارتفاع مع السرعة",
  intro:["لكي تطير الطائرة بثبات يجب أن يكون مجموع العزوم حول مركز الثقل صفراً. دفة الارتفاع تغيّر قوة الذيل حتى يتوازن العزم عند زاوية الهجوم المطلوبة للسرعة الحالية.",
         "عند السرعة البطيئة تحتاج زاوية هجوم أكبر، فيلزم دفة ارتفاع أكثر للأعلى. منحنى زاوية الدفة مع السرعة يجب أن يكون «مستقراً»: لتطير أسرع تدفع المقود للأمام. الوزن ومساحة الجناح هنا للسيسنا 172S، أما معاملات العزم والهامش الساكن فتقديرية، لأن دليل الطائرة لا يطبعها."],
  ctl:[{k:"V",ar:"السرعة الحقيقية",min:25,max:80,step:1,v:50,f:v=>nf(v,0)+" m/s ("+nf(v*KT,0)+" kt)"},{k:"sm",ar:"الهامش الساكن",min:0.02,max:0.3,step:0.005,v:0.18,f:v=>nf(v*100,1)+"% MAC"},{k:"w",ar:"الوزن (نسبة من الأقصى)",min:0.7,max:1,step:0.01,v:1,f:v=>nf(v*100,0)+"%"},{k:"h",ar:"الارتفاع",min:0,max:14000,step:500,v:4000,f:v=>nf(v,0)+" ft"}],
  /* forward and aft: 10.5 % MAC apart, no more than the limits at this weight allow (6.3 in, 10.7 % MAC) */
  pre:[{ar:"تطواف",set:{V:64,h:8000}},{ar:"اقتراب بطيء",set:{V:34,h:0}},{ar:"مركز ثقل متقدم",set:{sm:0.23}},{ar:"مركز ثقل خلفي",set:{sm:0.125}}],
  init(st){ st.ded=0; },
  calc(st){ Object.assign(st,trimSol(st)); },
  step(st,dt){ st.ded=lease(st.ded,st.de,dt,4); },
  draw(g,W,H,st,C){
    /* drawn level at the cruise C_L (0.35, 4 degrees from the angle of no lift) */
    const cx=W*0.3, cy=H*0.5, sc=Math.min(W*0.5,H*1.0), low=st.V<st.Vs;
    lplane(g,cx,cy,sc,clamp(st.al/D2R-4,-5,16),C,{flip:true,c7:1,marks:(g)=>{ g.save(); g.translate(0.46,0.023); g.rotate(st.ded*2.5); g.fillStyle=C.power; g.fillRect(0,-0.007,0.08,0.014); g.restore(); }});
    larrow(g,cx,cy,cx,cy+H*0.24,C.ink,3,9); ltx(g,"W",cx+8,cy+H*0.22,{s:12,w:600,a:"left",m:true});
    larrow(g,cx-sc*0.04,cy,cx-sc*0.04,cy-H*0.26,C.hyd,3,9); ltx(g,"L",cx-sc*0.04-7,cy-H*0.23,{c:C.hyd,s:12,w:600,a:"right",m:true});
    const tf=st.ded<0?-1:1, tx=cx-sc*0.4, ln=H*0.12*Math.min(1,Math.abs(st.ded)*8+0.2); larrow(g,tx,cy,tx,cy-tf*ln,C.power,2.5,8); ltx(g,"قوة الذيل",tx,tf>0?cy+H*0.09:cy+ln+12,{c:C.power,s:11,rtl:true});
    ltx(g,low?"تحت سرعة الانهيار: الجناح لا يحمل الوزن":st.de<0?"دفة الارتفاع للأعلى":"دفة الارتفاع للأسفل",W*0.29,14,{s:11,w:600,rtl:true,c:low?C.power:C.ink});
    const r={x:W*0.64,y:24,w:W*0.33,h:H-62}, Vs=[], P=lplot(g,r,[25,80],[-20,6],{xt:[30,40,50,60,70,80],yt:[-20,-15,-10,-5,0,5],xl:"V (m/s)",yl:"δe (°)"});
    lclip(g,r); g.fillStyle=mixC(C.panel,C.power,0.18); g.fillRect(r.x,r.y,Math.max(0,P.X(st.Vs)-r.x),r.h); lline(g,[[r.x,P.Y(0)],[r.x+r.w,P.Y(0)]],C.line,1);
    for(let V=Math.max(25,st.Vs);V<=80;V+=1){ const s=trimSol(Object.assign({},st,{V})); Vs.push([P.X(V),P.Y(s.de/D2R)]); } lline(g,Vs,C.accent,2.3); if(!low) ldot(g,P.X(st.V),P.Y(st.de/D2R),5,C.accent); g.restore();
    ltx(g,"سالب = حافتها للأعلى",r.x+r.w-4,r.y+r.h-10,{c:C.muted,s:10,a:"right",rtl:true,bg:C.panel});
  },
  ro(st){ return [["C_L المطلوب",nf(st.CL,3)],["زاوية الهجوم من زاوية الرفع الصفري",nf(st.al/D2R,1)+"°"],["زاوية دفة الارتفاع للتوازن",nf(st.de/D2R,1)+"° "+(st.de<0?"(للأعلى)":"(للأسفل)")],["سرعة الانهيار الحقيقية، القلابات مرفوعة",nf(st.Vs,1)+" m/s ("+nf(st.Vs*KT,0)+" kt)"]]; },
  eq:["C_L = C_Lα·α + C_Lδe·δe","C_m = C_m0 + C_mα·α + C_mδe·δe = 0","C_mα = −C_Lα · (h_n − h)"],
  note:["مركز ثقل متقدم (هامش أكبر) يحتاج دفة ارتفاع أكثر للأعلى، وقد ينفد مداها عند الهبوط البطيء؛ هذا من أسباب الحد الأمامي لمركز الثقل. حدود السيسنا بأقصى وزن: من 41 إلى 47.3 إنش خلف خط الإسناد، يعني من 26% إلى 36% تقريباً من الوتر المتوسط MAC.","«التقليم» (Trim) يضبط الذيل حتى تبقى القوة على المقود صفراً عند السرعة المطلوبة.","بالسيسنا الذيل الأفقي ثابت: الطيار يدير عجلة الموازنة فيتحرك لسان صغير على دفة الارتفاع ويثبّتها بزاويتها. بالمقابل، طائرات النقل الكبيرة تقلّم بتحريك الذيل الأفقي كله."],
  quiz:[{q:"عند الطيران أبطأ، زاوية دفة الارتفاع للتوازن:",o:["أكثر للأعلى (سالبة أكثر)","أكثر للأسفل","لا تتغيّر"],a:0,why:"السرعة الأقل تحتاج C_L أكبر، أي زاوية هجوم أكبر، والطائرة المستقرة تحتاج دفة ارتفاع للأعلى لإبقائها."},
        {q:"لماذا يوجد حد أمامي لمركز الثقل؟",o:["لأن دفة الارتفاع قد لا تكفي لرفع الأنف عند السرعات المنخفضة","لأن الطائرة تصبح غير مستقرة","لأن الوقود ينفد"],a:0,why:"كلما تقدم مركز الثقل زاد العزم المطلوب من الذيل، ومدى دفة الارتفاع محدود."}],
  show:{ar:"اعرض لسان الموازنة على الطائرة",c7:["elevator_trim_tab","horizontal_stabilizer","trim_wheel_indicator"]},
  ref:"الموضوع المقابل: التوازن الساكن والتحكم الطولي (Static Stability and Control — Elevator Angle to Trim)."
});
