/* ---------- Book 12: Flight Operations and Performance (3/3): ground fuel, routing, control, speeds ---------- */
/* ---- 19 ---- */
LK("prf",{
  ar:"وقود الأرض: التاكسي والوحدة المساعدة", en:"Ground fuel: taxi and auxiliary power",
  alt:"طائرة على الأرض بمحركات تعمل وصندوق وحدة طاقة مساعدة، وأعمدة استهلاك الوقود وانبعاثات CO₂، ومنحنى الوقود مع زمن التاكسي لمحرك أو عدة محركات",
  intro:["تحرق الطائرة وقوداً على الأرض أيضاً: المحركات تدور على السكون أثناء التاكسي، والوحدة المساعدة APU تولّد الكهرباء والهواء أثناء الوقوف. يبدو استهلاك كل محرك صغيراً، لكن مجموع آلاف الرحلات كبير.",
         "تقلل شركات الطيران هذا الاستهلاك بالتاكسي بمحرك واحد عند السماح بذلك، وبالتزويد بكهرباء أرضية GPU وهواء مكيّف أرضي بدل APU. كل كيلوغرام وقود يعطي نحو 3.16 كيلوغرام CO₂، فالتوفير مالي وبيئي معاً."],
  ctl:[{k:"tx",ar:"زمن التاكسي",min:5,max:45,step:1,v:15,f:v=>nf(v,0)+" min"},{k:"ne",ar:"عدد المحركات العاملة",min:1,max:4,step:1,v:2,f:v=>nf(v,0)},{k:"ff",ar:"استهلاك المحرك على السكون",min:3,max:15,step:0.5,v:6,f:v=>nf(v,1)+" kg/min"},{k:"ta",ar:"زمن الوحدة المساعدة",min:5,max:120,step:5,v:45,f:v=>nf(v,0)+" min"},{k:"fa",ar:"استهلاك الوحدة المساعدة",min:60,max:300,step:5,v:120,f:v=>nf(v,0)+" kg/h"},{k:"pr",ar:"سعر الوقود",min:0.4,max:1.6,step:0.05,v:0.8,f:v=>nf(v,2)+" /kg"}],
  tog:[{k:"gpu",ar:"استخدام كهرباء أرضية",v:false}],
  pre:[{ar:"737 تقريباً",set:{ne:2,ff:6,fa:120}},{ar:"A380 تقريباً",set:{ne:4,ff:11,fa:190,tx:20}}],
  calc(st){ st.taxi=st.tx*st.ne*st.ff; const ta=st.gpu?Math.min(5,st.ta):st.ta; st.apu=ta*st.fa/60; st.tot=st.taxi+st.apu; st.co2=st.tot*3.16; st.cost=st.tot*st.pr; st.one=st.tx*1*st.ff; st.fz=(t,n)=>t*n*st.ff; st.sav=st.taxi-st.one+(st.gpu?0:0); },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, y=r.y+r.h*0.42, W=r.w*0.7, ex=[0.18,0.38,0.62,0.82]; g.fillStyle=mixC(C.panel,C.struct,0.4); g.strokeStyle=C.ink; g.lineWidth=1.3; g.beginPath(); g.ellipse(cx,y,W*0.48,r.h*0.06,0,0,Math.PI*2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx-W*0.05,y); g.lineTo(cx-W*0.46,y-r.h*0.2); g.lineTo(cx-W*0.38,y-r.h*0.2); g.lineTo(cx+W*0.05,y); g.fill(); g.stroke(); g.beginPath(); g.moveTo(cx-W*0.05,y); g.lineTo(cx-W*0.46,y+r.h*0.2); g.lineTo(cx-W*0.38,y+r.h*0.2); g.lineTo(cx+W*0.05,y); g.fill(); g.stroke();
    const eys=[-0.16,-0.08,0.08,0.16]; for(let i=0;i<4;i++){ const on=(st.ne>=4)||(st.ne===1&&i===0)||(st.ne===2&&(i===1||i===2))||(st.ne===3&&i!==3); const ey=y+(i<2?-1:1)*r.h*(i%2?0.09:0.17); const exx=cx-W*(i%2?0.22:0.3); if(i>=2&&st.ne<3&&false) continue; g.fillStyle=on?mixC(C.panel,C.power,0.8):mixC(C.panel,C.ink,0.12); g.beginPath(); g.ellipse(exx,ey,r.w*0.03,r.h*0.03,0,0,Math.PI*2); g.fill(); g.stroke(); if(on) for(let k=0;k<3;k++){ const f=(st.t*0.6+k/3)%1; ldot(g,exx+r.w*0.03+f*18,ey,2.2*(1-f),C.muted,1-f); } }
    kBox(g,cx+W*0.4,y-10,r.w*0.07,20,st.gpu?mixC(C.panel,C.muted,0.2):mixC(C.panel,C.gear,0.6),C,"APU",{s:10}); const ps=[[st.taxi,"تاكسي","power"],[st.apu,"وحدة مساعدة","gear"]], mx=Math.max(st.tot,1);
    let x=r.x+r.w*0.1; ps.forEach(([v,t,c])=>{ const w=r.w*0.8*v/mx; g.fillStyle=mixC(C.panel,KC(c,C),0.7); g.fillRect(x,r.y+r.h*0.76,w,16); g.strokeStyle=C.ink; g.strokeRect(x,r.y+r.h*0.76,w,16); if(w>46) ltx(g,t+" "+nf(v,0),x+w/2,r.y+r.h*0.76+8,{s:10,rtl:true,c:"#fff"}); x+=w; });
    ltx(g,"المجموع "+nf(st.tot,0)+" kg  ·  CO₂ "+nf(st.co2,0)+" kg",r.x+r.w*0.5,r.y+r.h*0.9,{s:13,w:700,rtl:true}); },
  plot(st){ return {x:[5,45],y:[0,st.fz(45,Math.max(st.ne,2))*1.05],xl:"زمن التاكسي min",yl:"الوقود kg",curves:[{f:t=>st.fz(t,1),c:"hyd"},{f:t=>st.fz(t,st.ne),c:"power"}],leg:[{c:"hyd",t:"محرك واحد"},{c:"power",t:"المحركات الحالية"}],dots:[{x:st.tx,y:st.taxi,c:"power"}]}; },
  ro(st){ return [["وقود التاكسي",nf(st.taxi,0)+" kg"],["وقود الوحدة المساعدة",nf(st.apu,0)+" kg"],["المجموع",nf(st.tot,0)+" kg"],["انبعاث CO₂",nf(st.co2,0)+" kg"],["الكلفة",nf(st.cost,0)],["توفير التاكسي بمحرك واحد",nf(st.taxi-st.one,0)+" kg"]]; },
  eq:["وقود التاكسي = زمن × عدد المحركات × معدل","وقود APU = زمن × معدل","CO₂ ≈ 3.16 × كتلة الوقود"],
  note:["التاكسي بمحرك واحد يحتاج موافقة إجراءات الشركة وظروف المطار، ويبقى بعض التأخير في تشغيل المحرك الآخر.","استخدام الكهرباء الأرضية يخفض الضجيج والانبعاثات قرب المبنى كذلك."],
  quiz:[{q:"ماذا يوفّر التاكسي بمحرك واحد من أصل اثنين؟",o:["نصف وقود التاكسي تقريباً","ربع الوقود","لا شيء"],a:0,why:"الاستهلاك يتناسب مع عدد المحركات العاملة."},
        {q:"لماذا تُفضَّل الكهرباء الأرضية عن APU؟",o:["تقل الانبعاثات والضجيج والوقود","لأنها أقوى","لأنها أسرع"],a:0,why:"تشغيل APU يحرق وقوداً."}],
  show:{ar:"اعرض مخرج الوحدة المساعدة",fn:()=>lrnSel("apu_exhaust")},
  ref:"الموضوع: كفاءة الوقود على الأرض (Ground Operations Efficiency)."
});
/* ---- 20 ---- */
LK("prf",{
  ar:"التيار النفاث: شرقاً أسرع من غرب", en:"Jet stream and eastbound-westbound flight time",
  alt:"خط رحلة بين قارتين مع شريط التيار النفاث وأسهم الريح، ومنحنى زمن الرحلة شرقاً وغرباً مع سرعة التيار",
  intro:["التيار النفاث نهر هواء سريع غربي الاتجاه على ارتفاع نحو 9–12 كم. الرحلة نحو الشرق تستفيد منه ريحاً خلفية، ونحو الغرب تعاني ريحاً أمامية. السرعة الأرضية = TAS ± ريح المتوسط على المسار.",
         "إذا مرّت الطائرة بالتيار طوال نسبة f من المسار فالريح الفعالة W = f × سرعة التيار على المسار. زمن الرحلة D / (TAS ± W)، فتتباعد الأزمنة مع قوة التيار. وفرق الوقود يتبع الفرق بالزمن. ولذلك تُخطَّط مسارات الأطلسي يومياً حسب موقع التيار."],
  ctl:[{k:"D",ar:"طول المسار",min:1000,max:6000,step:50,v:3000,f:v=>nf(v,0)+" NM"},{k:"tas",ar:"السرعة الحقيقية",min:400,max:520,step:5,v:460,f:v=>nf(v,0)+" kt"},{k:"wj",ar:"سرعة التيار على المسار",min:0,max:200,step:5,v:80,f:v=>nf(v,0)+" kt"},{k:"fj",ar:"نسبة المسار داخل التيار",min:0,max:1,step:0.05,v:0.6,f:v=>nf(v*100,0)+" %"},{k:"FF",ar:"استهلاك الوقود",min:2000,max:12000,step:100,v:2600,f:v=>nf(v,0)+" kg/h"}],
  pre:[{ar:"تيار قوي",set:{wj:150,fj:0.8}},{ar:"بلا تيار",set:{wj:0}}],
  calc(st){ st.W=st.fj*st.wj; st.te=st.D/(st.tas+st.W); st.tw=st.D/(st.tas-st.W); st.dt=(st.tw-st.te)*60; st.df=(st.tw-st.te)*st.FF; st.tf=(w,s)=>st.D/(st.tas+s*w*st.fj); },
  scene(g,r,st,C){ const x0=r.x+r.w*0.08, x1=r.x+r.w*0.92, y=r.y+r.h*0.46; g.fillStyle=mixC(C.panel,C.hyd,0.12+0.22*st.wj/200); g.beginPath(); g.moveTo(x0+(x1-x0)*(0.5-st.fj*0.45),y-r.h*0.1); g.lineTo(x0+(x1-x0)*(0.5+st.fj*0.45),y-r.h*0.1); g.lineTo(x0+(x1-x0)*(0.5+st.fj*0.45),y+r.h*0.1); g.lineTo(x0+(x1-x0)*(0.5-st.fj*0.45),y+r.h*0.1); g.closePath(); g.fill();
    for(let i=0;i<7;i++){ const f=(st.t*0.12*(0.3+st.wj/100)+i/7)%1, x=x0+(x1-x0)*f; if(x>x0+(x1-x0)*(0.5-st.fj*0.45)&&x<x0+(x1-x0)*(0.5+st.fj*0.45)) larrow(g,x,y,x+(10+st.wj*0.15),y,C.hyd,1.6,6); }
    [[y-r.h*0.2,1,"شرقاً",C.hyd,st.te],[y+r.h*0.22,-1,"غرباً",C.power,st.tw]].forEach(([yy,sg,t,c,tm])=>{ lline(g,[[x0,yy],[x1,yy]],c,2); const px=sg>0?x0+(x1-x0)*((st.t*0.2)%1):x1-(x1-x0)*((st.t*0.2*(st.te/st.tw))%1); ldot(g,px,yy,5,c); ltx(g,t+": "+nf(Math.floor(tm),0)+" h "+nf(Math.round((tm-Math.floor(tm))*60),0)+" m",sg>0?x0:x1,yy+(sg>0?-14:16),{s:12,w:600,rtl:true,a:sg>0?"left":"right",c}); });
    ltx(g,"الفرق "+nf(st.dt,0)+" دقيقة  ·  وقود "+nf(st.df,0)+" kg",r.x+r.w*0.5,r.y+r.h*0.92,{s:13,w:700,rtl:true}); },
  plot(st){ return {x:[0,200],y:[0,st.tf(200,-1)*1.05],xl:"سرعة التيار kt",yl:"زمن الرحلة h",curves:[{f:w=>st.tf(w,1),c:"hyd"},{f:w=>st.tf(w,-1),c:"power"}],leg:[{c:"hyd",t:"شرقاً"},{c:"power",t:"غرباً"}],dots:[{x:st.wj,y:st.te,c:"hyd"},{x:st.wj,y:st.tw,c:"power"}]}; },
  ro(st){ return [["الريح الفعالة",nf(st.W,0)+" kt"],["زمن شرقاً",nf(st.te,2)+" h"],["زمن غرباً",nf(st.tw,2)+" h"],["الفرق",nf(st.dt,0)+" min"],["فرق الوقود",nf(st.df,0)+" kg"]]; },
  eq:["W = f · W_jet","t_شرق = D / (TAS + W)   ،   t_غرب = D / (TAS − W)","Δ الوقود = معدل × (t_غرب − t_شرق)"],
  note:["المحاكاة تفترض مساراً مستقيماً. التخطيط الحقيقي يغيّر المسار ليدخل التيار شرقاً ويتجنبه غرباً، ما يقلل الفرق عن هذا الحساب.","حرارة الجو والاضطراب المصاحب للتيار يؤثران أيضاً على اختيار الارتفاع."],
  quiz:[{q:"لماذا تزيد رحلة الغرب زمناً؟",o:["الريح الأمامية تخفض السرعة الأرضية","الطائرة أثقل","الجاذبية"],a:0,why:"G = TAS − W."},
        {q:"إذا ضاعفنا سرعة التيار فالفرق بين الاتجاهين يزداد:",o:["بنسبة أكبر من الضعف قليلاً","بالضعف تماماً","لا يتغير"],a:0,why:"1/(TAS−W) − 1/(TAS+W) = 2W/(TAS²−W²)."}],
  ref:"الموضوع: تأثير الرياح العليا على التخطيط (Winds Aloft)."
});
/* ---- 21 ---- */
const pfTail={a380:{mac:12.3,St:205,lt:30.5},b737:{mac:3.96,St:32.8,lt:16.6},b747:{mac:8.3,St:136,lt:29}};
/* the Cessna's tail as in lesson rds "Tail volume coefficients" (measured on the three-view drawing): 3.5 m2, its quarter chord 4.6 m behind the wing's; the mean chord 58.8 in = 1.49 m (ITF_CG) */
const PRF_TAIL={mac:ITF_CG.mac*0.0254,St:3.5,lt:4.6};
LK("prf",{
  ar:"ضبط الذيل الأفقي: علاقته بمركز الثقل", en:"Stabiliser trim and centre of gravity",
  alt:"السيسنا من الجنب بسهم قوة الذيل، وتحتها وتر الجناح مكبّراً عليه مركز الثقل والمركز الهوائي ومركز الرفع والحدود المسموحة، ومنحنى قوة الذيل المطلوبة مع موقع مركز الثقل",
  intro:["لكي تبقى الطائرة متزنة يجب أن تصبح العزوم حول مركز الثقل صفراً: رفع الجناح عند مركزه الهوائي يعطي عزماً يتعلق بموقع الثقل، ومقطع الجناح نفسه يميل بالأنف إلى الأسفل (C_m سالب)، والذيل يضيف قوة رأسية بذراع طويل. قوة الذيل المطلوبة L_t = [W (x_cg − x_ac) + C_m q S c̄] / l_t.",
         "عندما يتقدم مركز الثقل يحتاج الذيل إلى قوة نحو الأسفل أكبر، وعندما يتأخر تقل هذه القوة أو تنقلب نحو الأعلى. ذيل السيسنا 172S الأفقي ثابت: الطيار يصنع القوة بدفة الارتفاع، ولسان الموازنة عليها يمسك هذه القوة بدل يده. لهذا يضبط عجلة الموازنة على علامة الإقلاع قبل كل إقلاع، ويحسب مركز الثقل من ورقة التحميل ويتأكد أنه داخل الحدود."],
  ctl:[{k:"cg",ar:"مركز الثقل",min:12,max:42,step:0.5,v:30,f:v=>nf(v,1)+" %MAC"},{k:"wf",ar:"الوزن (نسبة من أقصى وزن)",min:0.65,max:1,step:0.01,v:1,f:v=>nf(v*100,0)+"% ("+nf(v*2550,0)+" lb)"},{k:"V",ar:"سرعة الطيران",min:55,max:120,step:1,v:75,f:v=>nf(v,0)+" kt"},{k:"cm",ar:"عزم الجناح C_m (مثال)",min:-0.15,max:-0.03,step:0.01,v:-0.05,f:v=>nf(v,2)}],
  pre:[{ar:"الحد الأمامي بأقصى وزن",set:{cg:26,wf:1}},{ar:"الحد الخلفي",set:{cg:36,wf:1}},{ar:"مركز ثقل متقدم ووزن خفيف",set:{cg:20,wf:0.8}},{ar:"خارج الحد الخلفي",set:{cg:41,wf:1}}],
  calc(st){ const T=PRF_TAIL; st.T=T; st.q=0.5*1.225*Math.pow(st.V/KT,2); st.W=st.wf*LCS.mtow*G0; st.at=3.4; st.Lt=cg=>(st.W*(cg-25)/100*T.mac+st.cm*st.q*LCS.S*T.mac)/T.lt; st.Ltv=st.Lt(st.cg); st.alv=st.Ltv/(st.q*T.St*st.at)/D2R; st.inch=ITF_CG.lemac+st.cg/100*ITF_CG.mac; st.fw=itfMac(itfFwd(st.wf*2550)); st.af=itfMac(ITF_CG.aft); st.in=st.inch>=itfFwd(st.wf*2550)-1e-6&&st.inch<=ITF_CG.aft+1e-6; st.cp=25-100*st.cm*st.q*LCS.S/st.W; },   /* cp: the wing's centre of lift, the aerodynamic centre (25 %) moved aft by C_m; there L_t = 0 */
  scene(g,r,st,C){ const cx=r.x+r.w*0.48, y=r.y+r.h*0.33, s=Math.min(r.w*0.92,r.h*1.1), c=st.Ltv>=0?C.hyd:C.power, tx=cx+0.438*s, ln=clamp(Math.abs(st.Ltv)/600*r.h*0.2,7,r.h*0.19)*(1+0.06*Math.sin(st.t*3)), ty=y+0.02*s; lplane(g,cx,y,s,0,C,{c7:1}); larrow(g,tx,st.Ltv>=0?ty-6:ty+6,tx,st.Ltv>=0?ty-6-ln:ty+6+ln,c,3,9);
    ltx(g,"قوة الذيل "+nf(Math.abs(st.Ltv),0)+" N "+(st.Ltv>=0?"لأعلى":"لأسفل"),r.x+r.w*0.5,r.y+r.h*0.04,{s:13,w:700,rtl:true,c});
    /* the mean chord, enlarged: the allowed band for this weight, the aerodynamic centre at 25 %, the centre of lift and the centre of gravity */
    const bx=r.x+r.w*0.05, bw=r.w*0.9, by=r.y+r.h*0.71, X=p=>bx+(p-10)/35*bw; g.fillStyle=mixC(C.panel,C.ink,0.1); g.fillRect(bx,by-6,bw,12); g.fillStyle=mixC(C.panel,C.hyd,0.55); g.fillRect(X(st.fw),by-6,X(st.af)-X(st.fw),12);
    const mk=(p,q,col,t,ly)=>{ const x=X(p); g.fillStyle=col; g.beginPath(); g.moveTo(x,by+q*7); g.lineTo(x-6,by+q*16); g.lineTo(x+6,by+q*16); g.closePath(); g.fill(); prfLab(g,r,t,x,by+(ly||q*25),{s:11,w:600,rtl:true,c:col}); }; mk(st.cg,-1,st.in?C.ink:C.power,"مركز الثقل "+nf(st.cg,st.cg%1?1:0)+"%"); mk(25,1,C.ctrl,"المركز الهوائي");
    if(st.cp<=44) mk(st.cp,1,C.fuel,"مركز الرفع",39); else { larrow(g,X(41),by+12,X(45),by+12,C.fuel,2,6); prfLab(g,r,"مركز الرفع",X(45),by+39,{s:11,w:600,rtl:true,c:C.fuel}); }   /* fast and light it is behind the drawn part of the chord */
    ltx(g,st.in?"داخل الحدود":"خارج الحدود المسموحة",r.x+r.w*0.5,r.y+r.h*0.96,{s:12,w:600,rtl:true,c:st.in?C.hyd:C.power}); },
  plot(st){ const m=Math.max(300,Math.abs(st.Lt(12)),Math.abs(st.Lt(42)))*1.08; return {x:[12,42],y:[-m,m],xt:[15,25,35],xl:"مركز الثقل MAC%",yl:"قوة الذيل N",curves:[{f:st.Lt,c:"ctrl"}],hl:[{y:0,c:"muted",t:""}],band:[{x0:st.fw,x1:st.af,c:"hyd",a:0.22}],leg:[{c:"hyd",t:"المسموح"}],dots:[{x:st.cg,y:st.Ltv,c:st.in?"hyd":"power"}]}; },
  ro(st){ return [["مركز الثقل عن المرجع",nf(st.inch,1)+" in"],["الحدود بهذا الوزن",nf(itfFwd(st.wf*2550),1)+" – 47.3 in"],["الضغط الديناميكي",nf(st.q,0)+" Pa"],["قوة الذيل",nf(st.Ltv,0)+" N ("+nf(st.Ltv/4.448,0)+" lb)"],["زاوية هجوم الذيل المكافئة",nf(st.alv,2)+"°"],["ذراع الذيل (تقريبي)",nf(st.T.lt,1)+" m"]]; },
  eq:["L_t = [ W (x_cg − x_ac) + C_m q S c̄ ] / l_t","α_t = L_t / (q S_t a_t)"],
  note:["الشريط الأخضر حدود السيسنا 172S بالفئة العادية من دليلها: الحد الخلفي 47.3 إنش خلف المرجع، والأمامي 35 إنش لحد 1,950 رطلاً ثم يتأخر حتى 41 إنش عند 2,550 رطلاً.","قوة الذيل تقدير تقريبي: مساحة الذيل 3.5 م² وذراعه 4.6 م مقيسان من رسم الطائرة، وC_m قيمة مثال تكبر مع إنزال القلابات. والنموذج يهمل البدن والهواء النازل خلف الجناح ودفع المروحة، ويستخدم a_t = 3.4 لكل راديان. ومركز الرفع على الرسم محسوب: عزم الجناح C_m يجعله خلف المركز الهوائي، وإذا وقع مركز الثقل عليه تصير قوة الذيل صفراً.","الحد الأمامي حتى تبقى دفة الارتفاع قادرة على رفع الأنف، والحد الخلفي حتى تبقى الطائرة مستقرة وتخرج من الانهيار."],
  quiz:[{q:"عند تقدم مركز الثقل، الذيل يحتاج:",o:["قوة أكبر نحو الأسفل","قوة نحو الأعلى","لا شيء"],a:0,why:"الثقل أمام مركز الرفع يميل بالأنف إلى الأسفل، فتوازنه قوة ذيل نحو الأسفل."},
        {q:"لماذا توجد حدود لمركز الثقل؟",o:["حتى يبقى الذيل قادراً على الموازنة والتحكم","لتوفير الوقود فقط","للراحة"],a:0,why:"تجاوز الحد يستنفد قدرة دفة الارتفاع، أو يفقد الطائرة استقرارها."}],
  show:{ar:"اعرض لسان الموازنة وعجلته",c7:["elevator_trim_tab","trim_wheel_indicator"]},
  ref:"الموضوع: الاتزان الطولي والتحكم بالموازنة (Longitudinal Trim)."
});
/* ---- 22 ---- */
LK("prf",{
  ar:"السرعة الدنيا للتحكم VMC بمحرك معطل", en:"Minimum control speed with one engine inoperative",
  alt:"طائرة من أعلى بمحرك معطّل يتولد منه عزم انعراج ودفة تقاومه، ومنحنى عزم الدفة مع السرعة وتقاطعه مع العزم غير المتناظر",
  intro:["عندما يتعطل محرك يبقى المحرك الآخر يدفع على جانب واحد فيدير الطائرة نحو المحرك المعطل: عزم الانعراج N = T·y (يضاف إليه سحب المروحة المعطلة). تقاوم الدفة هذا العزم بقوة جانبية على الذيل، وعزمها يتناسب مع مربع السرعة: N_rudder = ½ρV²·S_f·C_Y·l_f.",
         "السرعة التي تتعادل عندها الدفة عند أقصى انحراف مع العزم هي VMC. تحتها تفقد الطائرة التحكم الاتجاهي. لذلك يجب أن تكون سرعة الإقلاع بعد القرار V₂ أعلى من VMC بهامش، وكلما بعد المحرك عن المحور زاد العزم، وكلما زاد الدفع زاد VMC."],
  ctl:[{k:"T",ar:"دفع المحرك الواحد",min:80,max:350,step:5,v:121,f:v=>nf(v,0)+" kN"},{k:"y",ar:"بعد المحرك عن المحور",min:3,max:32,step:0.1,v:5.7,f:v=>nf(v,1)+" m"},{k:"Sf",ar:"مساحة الذيل العمودي",min:15,max:130,step:1,v:26,f:v=>nf(v,0)+" m²"},{k:"lf",ar:"ذراع الذيل العمودي",min:10,max:35,step:0.5,v:16.5,f:v=>nf(v,1)+" m"},{k:"cy",ar:"أقصى معامل قوة جانبية",min:0.3,max:1,step:0.01,v:0.65,f:v=>nf(v,2)},{k:"kw",ar:"سحب المروحة المعطلة",min:0,max:0.3,step:0.01,v:0.15,f:v=>nf(v,2)+" T"}],
  pre:[{ar:"737 تقريباً",set:{T:121,y:5.7,Sf:26,lf:16.5}},{ar:"A380 محرك خارجي",set:{T:310,y:29,Sf:122,lf:30}}],
  calc(st){ st.Nas=st.T*1000*(1+st.kw)*st.y; st.mr=V=>0.5*1.225*V*V*st.Sf*st.cy*st.lf; st.Vm=Math.sqrt(2*st.Nas/(1.225*st.Sf*st.cy*st.lf)); st.Vk=st.Vm*KT; st.mrk=vk=>st.mr(vk/KT)/1000; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.5, L=r.h*0.38, b=Math.min(r.w*0.4,r.h*0.45), flick=Math.sin(st.t*3)*0.02; g.save(); g.translate(cx,cy); g.rotate(flick); g.fillStyle=mixC(C.panel,C.struct,0.4); g.strokeStyle=C.ink; g.lineWidth=1.3; g.beginPath(); g.ellipse(0,0,L*0.07,L,0,0,Math.PI*2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0,-L*0.2); g.lineTo(b,L*0.12); g.lineTo(b,L*0.2); g.lineTo(0,L*0.08); g.lineTo(-b,L*0.2); g.lineTo(-b,L*0.12); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0,L*0.82); g.lineTo(b*0.34,L*0.95); g.lineTo(b*0.34,L*1.0); g.lineTo(0,L*0.93); g.lineTo(-b*0.34,L*1.0); g.lineTo(-b*0.34,L*0.95); g.closePath(); g.fill(); g.stroke(); const ex=b*clamp(st.y/32,0.15,0.9)*0.9, ey=L*0.05;
    g.fillStyle=mixC(C.panel,C.muted,0.4); g.fillRect(-ex-8,ey-14,16,28); g.strokeRect(-ex-8,ey-14,16,28); g.fillStyle=mixC(C.panel,C.power,0.8); g.fillRect(ex-8,ey-14,16,28); g.strokeRect(ex-8,ey-14,16,28); ltx(g,"معطّل",-ex,ey+26,{s:10,rtl:true,c:C.muted}); larrow(g,ex,ey+30,ex,ey-30-Math.min(40,st.T/10),C.power,2.6,9);
    larrow(g,0,L*0.92,-b*0.5,L*0.92,C.hyd,2.6,9); g.restore(); ltx(g,"VMC ≈ "+nf(st.Vk,0)+" kt",r.x+r.w*0.5,r.y+r.h*0.07,{s:16,w:700,m:true}); ltx(g,"عزم الانعراج "+nf(st.Nas/1000,0)+" kN·m",r.x+r.w*0.5,r.y+r.h*0.93,{s:12,rtl:true,c:C.muted}); },
  plot(st){ const mx=Math.max(st.mrk(230),st.Nas/1000)*1.05; return {x:[80,230],y:[0,mx],xl:"السرعة kt",yl:"العزم kN·m",curves:[{f:st.mrk,c:"hyd"}],hl:[{y:st.Nas/1000,c:"power",t:"العزم غير المتناظر"}],vl:[{x:st.Vk,c:"muted",t:"VMC"}],dots:[{x:st.Vk,y:st.Nas/1000,c:"power"}]}; },
  ro(st){ return [["العزم غير المتناظر",nf(st.Nas/1000,0)+" kN·m"],["VMC",nf(st.Vk,0)+" kt"],["VMC",nf(st.Vm,1)+" m/s"],["عزم الدفة عند 150 kt",nf(st.mrk(150),0)+" kN·m"]]; },
  eq:["N = T (1 + k_w) y","N_rudder = ½ ρ V² S_f C_Y l_f","V_MC = √( 2 N / (ρ S_f C_Y l_f) )"],
  note:["VMC المعتمد يُقاس بالاختبار ويتغير مع الارتفاع والحرارة والوزن وزاوية الميل. هذا نموذج توضيحي للهندسة.","في الطيران الحقيقي يراعى أن تكون V₁ وV_R وV₂ أعلى من V_MCG وV_MCA بهوامش محددة."],
  quiz:[{q:"زيادة دفع المحرك السليم تجعل VMC:",o:["أعلى","أدنى","كما هو"],a:0,why:"العزم أكبر فيلزم ضغط ديناميكي أكبر."},
        {q:"ما أثر مساحة ذيل عمودي أكبر؟",o:["VMC أدنى","VMC أعلى","لا أثر"],a:0,why:"عزم الدفة أكبر عند نفس السرعة."}],
  show:{ar:"اعرض الذيل العمودي",fn:()=>lrnSel("fin")},
  ref:"الموضوع: السرعات الدنيا للتحكم (Minimum Control Speeds)."
});
/* ---- 23 ---- */
LK("prf",{
  ar:"اختيار الجنيحات الخلفية للإقلاع", en:"Takeoff flap setting trade-off",
  alt:"جناح السيسنا بقلاب بزوايا مختلفة، وخطا الارتفاع بعد الإقلاع بالقلاب مرفوعاً وبقلاب 10 درجات فوق عائق 50 قدماً",
  intro:["القلاب الأكبر يزيد C_Lmax فتقل سرعة الإقلاع وتقصر مسافة الجري. لكنه يزيد السحب فيقل ميل الصعود. بالسيسنا 172S الاختيار للإقلاع بين وضعين فقط: القلاب مرفوع أو 10 درجات. والوضعان 20 و30 غير معتمدين للإقلاع، فهما للاقتراب والهبوط.",
         "ميل الصعود γ = T/W − C_D/C_L. دليل السيسنا يقول إن قلاب 10 درجات يقلل مسافة الجري والمسافة الكلية فوق عائق 50 قدماً بحوالي 10%، لذلك هو اختيار المدرج القصير. وبعد أن تتجاوز العائق تسرّع أولاً، وعندما تصير السرعة أكثر من 60 عقدة مؤشرة ترفع القلاب ببطء، فيرجع الصعود أفضل."],
  ctl:[{k:"fd",ar:"زاوية القلاب",min:0,max:30,step:10,v:10,f:v=>nf(v,0)+"°"},{k:"wf",ar:"الوزن (نسبة من أقصى وزن)",min:0.75,max:1,step:0.01,v:1,f:v=>nf(v*100,0)+"% ("+nf(v*2550,0)+" lb)"},{k:"dI",ar:"الحرارة فوق المعيارية",min:-10,max:30,step:1,v:15,f:v=>nf(v,0)+" °C"}],
  pre:[{ar:"مدرج قصير: قلاب 10",set:{fd:10}},{ar:"القلاب مرفوع",set:{fd:0}},{ar:"قلاب 20: غير معتمد",set:{fd:20}}],
  /* the take-off of lesson mof 2 and prf 6 (prfTo) at sea level, without wind; C_Lmax from the manual's stall speeds (LCS.cl0, MOF.cl10). More than 10 degrees is not approved for take-off (flaps.takeoff_max), so no figure is shown there.
     After the obstacle the flaps come up slowly, and only above 60 KIAS (manual NAV III, section 4: the short field takeoff list, and p. 4-31) */
  calc(st){ st.no=st.fd>10; st.at=fl=>prfTo({w:st.wf,el:0,dT:st.dI,fl}); st.a=st.at(false); st.b=st.at(true); st.e=st.fd<10?st.a:st.b; st.sv=(1-st.b.s50/st.a.s50)*100; st.ft=m=>m/0.3048; },
  scene(g,r,st,C){ const ch=r.w*0.62, x0=r.x+r.w*0.17, y=r.y+r.h*0.36, col=st.no?C.power:C.ink; kFoil(g,x0,y,ch,2,C,{E:0.24,fd:st.fd,m:0.02,t:0.12}); const a=st.fd*D2R, hx=x0+ch*0.76;
    for(let i=0;i<6;i++){ const f=(st.t*0.35+i/6)%1, up=i%2===0, px=r.x+4+f*(r.w-8), u=clamp((px-x0)/ch,0,1), dn=px>hx?Math.sin(a)*(px-hx)*0.7:0, py=y+(up?-1:1)*(10+Math.floor(i/2)*9)-(up?Math.sin(u*Math.PI)*ch*0.085:-Math.sin(u*Math.PI)*ch*0.03)+dn; ldot(g,px,py,1.8,C.hyd,0.8); }
    prfLab(g,r,"زاوية القلاب "+nf(st.fd,0)+"°",r.x+r.w*0.5,r.y+r.h*0.07,{s:14,w:700,rtl:true,c:col});
    if(st.no){ prfLab(g,r,"غير معتمد للإقلاع",r.x+r.w*0.5,r.y+r.h*0.7,{s:14,w:700,rtl:true,c:C.power}); prfLab(g,r,"الحد للإقلاع 10°",r.x+r.w*0.5,r.y+r.h*0.8,{s:12,rtl:true,c:C.muted}); return; }
    prfLab(g,r,"سرعة الانهيار الحقيقية "+nf(st.e.Vs*KT,0)+" kt",r.x+r.w*0.5,r.y+r.h*0.64,{s:11,rtl:true,c:C.muted}); prfLab(g,r,"مسافة الجري "+nf(st.ft(st.e.sg),0)+" ft",r.x+r.w*0.5,r.y+r.h*0.74,{s:12,w:600,rtl:true}); prfLab(g,r,"حتى 50 قدماً "+nf(st.ft(st.e.s50),0)+" ft",r.x+r.w*0.5,r.y+r.h*0.84,{s:12,w:600,rtl:true}); prfLab(g,r,"ميل الصعود "+nf(st.e.ex*100,1)+"%",r.x+r.w*0.5,r.y+r.h*0.94,{s:12,w:600,rtl:true,c:C.hyd}); },
  plot(st){ const L=(e,c,on)=>{ const s=st.ft(e.sg), o=st.ft(e.s50); return {pts:[[0,0],[s,0],[o,50],[o+22/e.ex,72]],c,w:on?3:1.6,dash:on?null:[5,3]}; }, mx=Math.ceil((st.ft(st.a.s50)+500)/500)*500, b=st.fd===10, z=st.fd<10; return {x:[0,mx],y:[0,100],xt:[0,1000,2000].filter(v=>v<mx),xl:"المسافة ft",yl:"الارتفاع ft",lines:[L(st.a,"power",z),L(st.b,"hyd",b)],hl:[{y:50,c:"muted"}],leg:[{c:"hyd",t:"قلاب 10°"},{c:"power",t:"قلاب 0°"}],dots:st.no?[]:[{x:st.ft(st.e.s50),y:50,c:b?"hyd":"power"}]}; },
  ro(st){ const n="غير معتمد"; return [["C_Lmax",st.no?n:nf(st.fd<10?LCS.cl0:MOF.cl10,2)],["سرعة الانهيار الحقيقية",st.no?n:nf(st.e.Vs*KT,0)+" kt"],["مسافة الجري",st.no?n:nf(st.ft(st.e.sg),0)+" ft ("+nf(st.e.sg,0)+" m)"],["المسافة حتى ارتفاع 50 قدماً",st.no?n:nf(st.ft(st.e.s50),0)+" ft ("+nf(st.e.s50,0)+" m)"],["ميل الصعود (تقديري)",st.no?n:nf(st.e.ex*100,1)+" %"],["توفير قلاب 10 حتى 50 قدماً",nf(st.sv,0)+" %"]]; },
  eq:["V_s = √( 2 W / (ρ S C_Lmax) )","γ = T / W − C_D / C_L"],
  note:["المسافات تقديرية لمدرج جاف عند سطح البحر بلا ريح، وبنفس حساب درس مسافة الإقلاع بهذا الكتاب. السرعات هنا حقيقية، والرقم الملزم بجداول الأداء بالدليل.","الفرق بميل الصعود صغير بقلاب 10، لذلك يفوز بالمدرج القصير. ومع القلاب الأكبر يكبر السحب بسرعة ويضعف الصعود كثيراً.","جدول الإقلاع القصير بالدليل محسوب بقلاب 10 درجات: 51 عقدة مؤشرة عند الرفع و56 عند ارتفاع 50 قدماً."],
  quiz:[{q:"ما أثر زيادة القلاب على مسافة الجري؟",o:["تقصر","تطول","لا تتغير"],a:0,why:"C_Lmax يرتفع فتنخفض سرعة الإقلاع."},
        {q:"وما أثرها على ميل الصعود بعد الإقلاع؟",o:["ينقص","يزيد","لا يتغير"],a:0,why:"السحب يزداد."}],
  show:{ar:"اعرض القلابات ومفتاحها",c7:["wing_flaps","flap_switch_indicator"]},
  ref:"الموضوع: اختيار إعداد الإقلاع (Takeoff Flap Selection)."
});
/* ---- 24 ---- */
/* the other way round of lcsIas (057): the calibrated airspeed for an indicated one. Below the stall speed (48 KIAS, 53 KCAS) the table has nothing, so the share 48/53 is kept: only to let the needle fall to zero */
const prfCas=i=>{ if(i<=48) return i*53/48; const T=LCS_CAL, n=T.length; let k=1; while(k<n-1&&i>T[k][0]) k++; const a=T[k-1], b=T[k]; return a[1]+(i-a[0])*(b[1]-a[1])/(b[0]-a[0]); };
const prfIas=c=>c<=53?c*48/53:lcsIas(c);
LK("prf",{
  ar:"انسداد أنبوب بيتو: عندما يتصرف المقياس كمقياس ارتفاع", en:"Blocked pitot tube",
  alt:"أنبوب بيتو مسدود بجليد ومؤشر سرعة السيسنا بألوانه، ومنحنى السرعة المؤشرة مع الارتفاع بعد الانسداد",
  intro:["مؤشر السرعة يقيس الفرق بين الضغط الكلي من أنبوب بيتو والضغط الساكن. إذا انسد مدخل أنبوب بيتو بالجليد وانسد ثقب التصريف أيضاً، يبقى في الأنبوب ضغط محبوس ثابت. حين تصعد الطائرة ينخفض الضغط الساكن فيرتفع الفرق، فيزيد المؤشر رغم ثبات السرعة الحقيقية، وكأنه مقياس ارتفاع.",
         "وعند الهبوط يحدث العكس ويقل المؤشر. أما إذا بقي ثقب التصريف مفتوحاً فيتسرب الضغط المحبوس وينخفض المؤشر نحو الصفر. وبسرعات السيسنا التأثير سريع: انسداد على 3,000 قدم بسرعة 75 عقدة، ثم صعود 1,000 قدم فقط، يجعل المؤشر يقرأ حوالي 163 عقدة، وهو الخط الأحمر نفسه، والطائرة باقية على 75."],
  ctl:[{k:"h0",ar:"الارتفاع عند الانسداد",min:0,max:12500,step:500,v:3000,f:v=>nf(v,0)+" ft"},{k:"i0",ar:"السرعة المؤشرة عند الانسداد",min:60,max:129,step:1,v:75,f:v=>nf(v,0)+" kt"},{k:"hn",ar:"تغيّر الارتفاع بعد الانسداد",min:-1500,max:1500,step:50,v:500,f:v=>(v>0?"+":"")+nf(v,0)+" ft"}],
  tog:[{k:"dr",ar:"ثقب التصريف مفتوح",v:false}],
  pre:[{ar:"صعود 1,000 قدم",set:{hn:1000}},{ar:"نزول 150 قدماً",set:{hn:-150}},{ar:"نفس الارتفاع",set:{hn:0}}],
  calc(st){ const FT=0.3048, a0=340.294, ps0=isa(st.h0*FT).p, qc0=101325*(Math.pow(1+0.2*Math.pow(prfCas(st.i0)/KT/a0,2),3.5)-1); st.pt=ps0+qc0; st.ind=h=>{ if(st.dr) return 0; const qc=st.pt-isa(h*FT).p; if(qc<=0) return 0; return prfIas(a0*Math.sqrt(5*(Math.pow(qc/101325+1,2/7)-1))*KT); }; st.h=Math.max(0,st.h0+st.hn); st.v=st.ind(st.h); st.err=st.v-st.i0; st.tx=st.v<40?"أقل من 40 kt":nf(st.v,0)+" kt"; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, R=Math.min(r.w*0.31,r.h*0.24), cy=r.y+R+4; kGauge(g,cx,cy,R,st.v,0,200,C,{step:40,labels:true,arcs:[{from:48,to:129,c:"hyd"},{from:129,to:163,c:"fuel"}]});
    { const a=(135+270*163/200)*D2R; lline(g,[[cx+Math.cos(a)*R*0.72,cy+Math.sin(a)*R*0.72],[cx+Math.cos(a)*R*0.95,cy+Math.sin(a)*R*0.95]],C.power,3.5); }   /* green 48-129, yellow 129-163, red line 163 KIAS */
    prfLab(g,r,st.tx,cx,cy+R+13,{s:12,w:700,rtl:st.v<40,m:st.v>=40});
    const tx=r.x+r.w*0.36, tw=r.w*0.5, ty=r.y+r.h*0.7; g.fillStyle=mixC(C.panel,C.struct,0.7); g.strokeStyle=C.ink; g.lineWidth=1.3; g.beginPath(); g.moveTo(tx,ty-7); g.lineTo(tx+tw,ty-9); g.lineTo(tx+tw,ty+9); g.lineTo(tx,ty+7); g.closePath(); g.fill(); g.stroke();
    g.fillStyle=mixC(C.panel,C.hyd,0.8); g.fillRect(tx-6,ty-8,10,16); g.strokeRect(tx-6,ty-8,10,16); prfLab(g,r,"جليد",tx-2,ty-19,{s:11,rtl:true,c:C.hyd}); for(let i=0;i<3;i++){ const f=(st.t*0.8+i/3)%1, L=tx-14-r.x; larrow(g,r.x+4+f*L*0.35,ty-8+i*8,r.x+4+f*L*0.35+L*0.55,ty-8+i*8,C.muted,1.2,5); }
    const hx=tx+tw*0.6; ldot(g,hx,ty+9,3.5,st.dr?C.hyd:C.power); if(st.dr) larrow(g,hx,ty+11,hx,ty+24,C.hyd,1.4,5); prfLab(g,r,st.dr?"التصريف مفتوح":"التصريف مسدود",hx,ty-19,{s:10,rtl:true,c:st.dr?C.hyd:C.power});
    if(!st.dr) prfLab(g,r,"الضغط المحبوس "+nf(st.pt/1000,1)+" kPa",cx,r.y+r.h*0.82,{s:11,rtl:true}); prfLab(g,r,st.dr?"المؤشر ينزل إلى الصفر":Math.abs(st.err)>5?(st.err>0?"أعلى من الصحيح بـ ":"أدنى من الصحيح بـ ")+nf(Math.abs(st.err),0)+" kt":"لا فرق ظاهر",cx,r.y+r.h*0.94,{s:12,w:700,rtl:true,c:Math.abs(st.err)>5?C.power:C.hyd}); },
  plot(st){ const a=Math.max(0,st.h0-1500), b=st.h0+1500; return {x:[a,b],y:[0,240],xt:[st.h0-1000,st.h0,st.h0+1000].filter(v=>v>=0),yt:[0,50,100,150,200],xl:"الارتفاع ft",yl:"المؤشرة kt",curves:[{f:st.ind,c:"power",n:200}],hl:[{y:st.i0,c:"hyd"},{y:163,c:"power"}],leg:[{c:"hyd",t:"الصحيحة",dash:[4,3]},{c:"power",t:"VNE",dash:[4,3]}],dots:[{x:st.h0,y:st.i0,c:"hyd"},{x:st.h,y:st.v,c:"power"}]}; },
  ro(st){ return [["الارتفاع الآن",nf(st.h,0)+" ft"],["الضغط الكلي المحبوس",st.dr?"تسرّب":nf(st.pt/1000,1)+" kPa"],["السرعة المؤشرة الآن",st.tx],["السرعة الصحيحة",nf(st.i0,0)+" kt"],["الخطأ",nf(st.err,0)+" kt"],["الحالة",st.dr?"التصريف مفتوح: تنخفض إلى الصفر":st.err>5?"فوق الحقيقة بالصعود":st.err<-5?"دون الحقيقة بالهبوط":"عند ارتفاع الانسداد"]]; },
  eq:["p_t,محبوس = p_s(h₀) + q_c(V₀)","q_c,مؤشر = p_t,محبوس − p_s(h)","V_c = a₀ √{5[(q_c/p₀ + 1)^(2/7) − 1]}"],
  note:["الحالة النموذجية: أنبوب بيتو مسدود من الخارج وثقب التصريف مسدود أيضاً. تُسخَّن أنابيب بيتو وتُغطّى على الأرض لمنع هذا. بالسيسنا ترفع الغطاء وتفحص الفتحة قبل كل رحلة، وتشغّل تسخين بيتو إذا طرت برطوبة مرئية وجو بارد. والتسخين يحمي الأنبوب فقط: الطيران بجليد معروف ممنوع على هذه الطائرة.","إذا السرعة ما تتفق مع وضع الأنف والقدرة وصوت الهواء، لا تلاحق المؤشر: ثبّت وضع أنف وقدرة تعرفهما، وتأكد أن تسخين بيتو شغال، واتبع قائمة دليل طائرتك.","السرعات محسوبة بضغط الجو المعياري وبجدول معايرة مؤشر السيسنا والقلابات مرفوعة. تحت 48 عقدة ما بالجدول قيم، فالإبرة هناك تقريبية."],
  quiz:[{q:"عند الصعود بأنبوب بيتو مسدود (التصريف مغلق) يزداد المؤشر لأن:",o:["الضغط الساكن ينخفض والكلي محبوس ثابت","السرعة الحقيقية تزداد","الحرارة ترتفع"],a:0,why:"الفرق q_c = p_t − p_s يزداد."},
        {q:"لماذا يوجد ثقب تصريف؟",o:["لتفريغ الماء المتجمع في الأنبوب","لزيادة الضغط","لتبريد الأنبوب"],a:0,why:"ويمنع تجمع الماء الذي قد يتجمد."}],
  show:{ar:"اعرض أنبوب بيتو على الطائرة",c7:["pitot_static"]},
  ref:"الموضوع: نظام بيانات الهواء (Pitot-Static System)."
});
/* ---- 25 ---- */
LK("prf",{
  ar:"سرعة المناورة VA وعلاقتها بالوزن", en:"Manoeuvring speed and weight",
  alt:"شريط سرعة السيسنا عليه الانهيار وسرعة المناورة ونهاية القوس الأخضر، والطائرة ترفع حملاً أكبر كلما زادت السرعة، ومنحنى VA مع الوزن",
  intro:["سرعة المناورة VA هي السرعة التي يصل عندها الجناح إلى انهياره قبل أن يتجاوز الحمل الأقصى المسموح. VA = V_s √n_lim، حيث V_s سرعة الانهيار وn_lim الحد الأقصى لعامل الحمل. للسيسنا 172S بالفئة العادية والقلابات مرفوعة n_lim = 3.8، فتكون VA حوالي 1.95 من سرعة الانهيار. تحتها تؤدي سحبة كاملة واحدة للمقود إلى انهيار الجناح قبل تلف الهيكل.",
         "V_s تزداد مع الوزن (V_s ∝ √W)، فتزداد VA مع الوزن أيضاً. لذلك إذا كانت نفس الطائرة بوزن أقل تكون VA أقل: دليل السيسنا يعطي 105 عقدة مؤشرة بوزن 2,550 رطل، و98 بوزن 2,200، و90 بوزن 1,900. وفي الهواء المضطرب انزل إلى هذه السرعة أو أقل."],
  ctl:[{k:"wf",ar:"الوزن (نسبة من أقصى وزن)",min:0.65,max:1,step:0.01,v:1,f:v=>nf(v*100,0)+"% ("+nf(v*2550,0)+" lb)"},{k:"n",ar:"أقصى عامل حمل",min:3,max:4.4,step:0.1,v:3.8,f:v=>nf(v,1)+" g"},{k:"cm",ar:"C_Lmax نظيف",min:1.3,max:1.8,step:0.01,v:1.54,f:v=>nf(v,2)},{k:"hf",ar:"الارتفاع",min:0,max:14000,step:500,v:3000,f:v=>nf(v,0)+" ft"}],
  pre:[{ar:"أقصى وزن 2,550 رطل",set:{wf:1,n:3.8,cm:1.54}},{ar:"وزن 2,200 رطل",set:{wf:2200/2550,n:3.8,cm:1.54}},{ar:"وزن 1,900 رطل",set:{wf:1900/2550,n:3.8,cm:1.54}}],
  /* speeds in KCAS, as in lesson mof 5; the strip stays in KCAS because V_A = V_s √n holds only between calibrated speeds. The 172S marks in KCAS: V_NO 126 (spd.vno_kcas), V_A 105/98/90 KIAS = 102/95/88 KCAS (manual, Figure 2-1).
     Utility 4.4 g: 2,200 lb or less, and the manual does not raise V_A for it: 98 KIAS (95 KCAS) at 2,200 lb (NAV III p. 2-4), no abrupt use of the controls above 98 KIAS (p. 2-10). So above 3.8 g (um) the strip keeps the V_A of 3.8 g, 95 KCAS at most (vg), and the readings give the manual's figure */
  calc(st){ st.Vs=w=>Math.sqrt(2*w*LCS.mtow*G0/(1.225*LCS.S*st.cm))*KT; st.Va=w=>st.Vs(w)*Math.sqrt(st.n); st.vs=st.Vs(st.wf); st.va=st.Va(st.wf); st.ias=lcsIas(st.va); st.tas=st.va*Math.sqrt(1.225/isa(st.hf*0.3048).rho); st.um=st.n>3.85; st.ut=st.um&&st.wf*2550>2200.5; st.vg=st.um?Math.min(st.vs*Math.sqrt(3.8),95):st.va; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.05, x1=r.x+r.w*0.95, y=r.y+r.h*0.34, mx=180, X=v=>x0+(x1-x0)*v/mx; prfLab(g,r,st.ut?"فئة Utility لحد 2,200 lb":st.um?"حد الدليل 98 KIAS":"VA عند هذا الوزن "+nf(st.va,0)+" KCAS",r.x+r.w*0.5,r.y+r.h*0.05,{s:13,w:700,rtl:true,c:st.um?C.power:C.ink}); if(st.um&&!st.ut) prfLab(g,r,"بوزن 2,200 رطل",r.x+r.w*0.5,r.y+r.h*0.05+16,{s:11,rtl:true,c:C.muted});
    g.fillStyle=mixC(C.panel,C.ink,0.08); g.fillRect(x0,y-8,x1-x0,16); g.fillStyle=mixC(C.panel,C.power,0.5); g.fillRect(x0,y-8,X(st.vs)-x0,16); g.fillStyle=mixC(C.panel,C.hyd,0.5); g.fillRect(X(st.vs),y-8,X(st.vg)-X(st.vs),16);
    for(let v=0;v<=150;v+=50){ lline(g,[[X(v),y+8],[X(v),y+14]],C.muted,1); ltx(g,String(v),X(v),y+23,{s:10,m:true,c:C.muted,a:v?"center":"left"}); } ltx(g,"KCAS",x1,y+36,{s:10,m:true,c:C.muted,a:"right"});
    [[st.vs,"Vs","power",-22],[st.vg,"VA","hyd",-22],[126,"VNO","ctrl",-38]].forEach(([v,t,c,dy])=>{ lline(g,[[X(v),y+8],[X(v),y+dy+8]],KC(c,C),2); ltx(g,t+" "+nf(v,0),X(v)+(t==="VNO"?0:t==="Vs"?6:Math.max(6,6.7*(3+nf(v,0).length)+11-X(st.vg)+X(st.vs))),y+dy,{s:11,w:700,m:true,c:KC(c,C),a:t==="VNO"?"center":"right"}); });
    /* a full pull at a speed that sweeps the strip: n = (V / V_s)², at V_A it is the limit; red above V_A */
    const V=clamp(st.vg+st.vg*0.42*Math.sin(st.t*0.5-0.5),st.vs,150), n=Math.pow(V/st.vs,2), over=st.um?V>st.vg+0.3:n>st.n+0.02, c=over?C.power:C.hyd, px=X(V); g.fillStyle=c; g.beginPath(); g.moveTo(px,y-6); g.lineTo(px-5,y+6); g.lineTo(px+5,y+6); g.closePath(); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1; g.stroke();
    const cx=r.x+r.w*0.5, py=r.y+r.h*0.78, s=Math.min(r.w*0.44,r.h*0.42); lplane(g,cx,py,s,10,C,{c7:1,flip:true}); larrow(g,cx,py-s*0.12,cx,py-s*0.12-clamp(n*r.h*0.034,6,r.h*0.22),c,3,9);
    prfLab(g,r,"سحبة كاملة على "+nf(V,0)+" KCAS: "+nf(n,1)+" g",cx,r.y+r.h*0.96,{s:12,w:600,rtl:true,c}); },
  plot(st){ return {x:[1650,2600],y:[30,140],xt:[1800,2100,2400],yt:[40,60,80,100,120],xl:"الوزن lb",yl:"مصحّحة kt",curves:[{f:w=>st.Vs(w/2550),c:"power"},{f:w=>st.Va(w/2550),c:"hyd"}],leg:[{c:"power",t:"Vs"},{c:"hyd",t:"VA"}],dots:[{x:2550,y:102,c:"ctrl"},{x:2200,y:95,c:"ctrl"},{x:1900,y:88,c:"ctrl"},{x:st.wf*2550,y:st.va,c:st.um?"power":"hyd"}]}; },
  ro(st){ return [["سرعة الانهيار V_s (مصحّحة)",nf(st.vs,0)+" kt"],["سرعة المناورة VA (مصحّحة)",nf(st.va,0)+(st.um?" kt بالحساب فقط":" kt")],["VA على المؤشر",st.um?"98 kt بالدليل لوزن 2,200 رطل":nf(st.ias,0)+" kt"],["نسبة VA/V_s",nf(Math.sqrt(st.n),2)],["السرعة الحقيقية المكافئة",st.um?"—":nf(st.tas,0)+" kt"],["حد الحمل",st.ut?"4.4 g لوزن 2,200 رطل أو أقل فقط":nf(st.n,1)+" g"]]; },
  eq:["V_s = √( 2 W / (ρ S C_Lmax) )","V_A = V_s √n_lim","V_A ∝ √W"],
  note:["VA تحمي من حركة واحدة كاملة بمقود واحد. الحركات الكاملة المتكررة أو المتعاكسة ممكن تتجاوز حد الهيكل حتى تحت VA.","النقاط الزرقاء على الرسم أرقام دليل السيسنا 172S. الحساب هنا تقديري ويطلع أعلى منها بعقدة أو عقدتين على حد 3.8g، والرقم الملزم رقم الدليل. وسرعات الشريط مصحّحة، لأن النسبة √n تصح بينها فقط: VNO عليه 126 مصحّحة، يعني 129 على المؤشر، وهي نهاية القوس الأخضر.","حد 3.8g للفئة العادية. وحد 4.4g لفئة Utility فقط: بوزن 2,200 رطل أو أقل والمقعد الخلفي وحجرة الأمتعة فارغين. ورقم الدليل لـVA بهذه الفئة هو 98 عقدة مؤشرة بوزن 2,200 رطل، وليس أعلى، حتى لو أعطى الحساب أكثر. لذلك لا يرفع الشريط VA بعد 3.8g. وإذا القلابات نازلة ينزل الحد إلى 3.0g."],
  quiz:[{q:"تقل VA إذا:",o:["قل وزن الطائرة","زاد وزنها","ارتفع التبريد"],a:0,why:"V_s تقل بنقص الوزن."},
        {q:"VA = 1.95 V_s عندما n = 3.8 لأن:",o:["√3.8 ≈ 1.95","3.8 ÷ 1.95","1.95 = ماخ"],a:0,why:"V_A = V_s √n."}],
  ref:"الموضوع: سرعة المناورة ومخطط V–n (Manoeuvring Speed)."
});
/* ---- 26 ---- */
LK("prf",{
  ar:"سرعة الاقتراب والمضافات للرياح والهبّات", en:"Approach speed additives for wind and gusts",
  alt:"السيسنا ومدرج من أعلى مع سهام الريح وزاويتها، وسرعة الاقتراب مع الإضافة، ومنحنى سرعة الاقتراب مع قوة الهبّة",
  intro:["سرعة الاقتراب V_app تساوي سرعة الاقتراب العادية V_ref زائداً إضافة تعوّض تقلب الهبّات. القاعدة الشائعة في الطائرات الخفيفة: أضف نصف الهبّة، أي نصف الفرق بين أقصى الهبّة والريح الثابتة. مثال: ريح 15 عقدة تهب إلى 25، الفرق 10 والإضافة 5، فالاقتراب على 65 يصير 70 عقدة. تحمي هذه الإضافة من هبوط مفاجئ في السرعة عند انقطاع الهبّة.",
         "دليل السيسنا 172S يعطي للاقتراب العادي من 60 إلى 70 عقدة مؤشرة بقلاب 30، ومن 65 إلى 75 والقلابات مرفوعة. الريح الأمامية الثابتة تقلل السرعة الأرضية ولا تحتاج إضافة بهذه القاعدة. وللريح الجانبية احسب المركبة V_w sin θ وقارنها بـ15 عقدة، وهي أكبر ريح جانبية جُرّبت بالطائرة، وليست حداً بالدليل. وزيادة السرعة تزيد مسافة الهبوط، لذلك لا نضيف أكثر مما يلزم."],
  ctl:[{k:"Vr",ar:"سرعة الاقتراب العادية V_ref",min:55,max:75,step:1,v:65,f:v=>nf(v,0)+" kt"},{k:"Wn",ar:"الريح الثابتة",min:0,max:25,step:1,v:15,f:v=>nf(v,0)+" kt"},{k:"an",ar:"زاوية الريح عن المدرج",min:0,max:90,step:1,v:30,f:v=>nf(v,0)+"°"},{k:"gu",ar:"سرعة الهبّة",min:0,max:35,step:1,v:25,f:v=>nf(v,0)+" kt"}],
  pre:[{ar:"ريح هادئة",set:{Wn:5,gu:5,an:20}},{ar:"ريح 15 تهب إلى 25",set:{Wn:15,gu:25,an:30}},{ar:"ريح جانبية",set:{Wn:15,gu:20,an:80}}],
  /* half the gust: the same rule as in lesson tof 10 (FAA Airplane Flying Handbook, ch. 9: "the normal approach speed plus one-half of the wind gust factors"). Flaps in a strong crosswind: the manual's section 4, crosswind landing (NAV III p. 4-47). The landing distance by prfLd (lessons mof 4 and prf 7), dry runway, full weight */
  calc(st){ const gu=Math.max(st.gu,st.Wn), s=Math.sin(st.an*D2R); st.hw=st.Wn*Math.cos(st.an*D2R); st.xw=st.Wn*s; st.xg=gu*s; st.gf=gu-st.Wn; st.add=0.5*st.gf; st.Va=st.Vr+st.add; st.gs=st.Va-st.hw; st.vaf=g=>st.Vr+0.5*Math.max(0,g-st.Wn); st.pc=(prfLd({w:1,dv:st.add,mu:0.35}).S/prfLd({w:1,dv:0,mu:0.35}).S-1)*100; st.xo=st.xg>15.05; st.vo=st.Va>85; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, top=r.y+r.h*0.13, L=r.h*0.64, w=Math.max(20,r.w*0.13); prfLab(g,r,"سرعة الاقتراب "+nf(st.Va,st.Va%1?1:0)+" kt",cx,r.y+r.h*0.05,{s:14,w:700,rtl:true,c:st.vo?C.power:C.ink});
    g.fillStyle=mixC(C.panel,C.struct,0.4); g.fillRect(cx-w/2,top,w,L*0.6); for(let i=0;i<5;i++) lline(g,[[cx,top+8+i*L*0.11],[cx,top+14+i*L*0.11]],"#fff",2); for(let i=0;i<4;i++) lline(g,[[cx-w*0.36+i*w*0.24,top+L*0.6-3],[cx-w*0.36+i*w*0.24,top+L*0.6-12]],"#fff",1.6);
    mofTop(g,cx,top+L*0.83,Math.min(r.w*0.4,r.h*0.3),-Math.PI/2,C);
    const s=Math.sin(st.an*D2R), dx=-s, dy=Math.cos(st.an*D2R), len=12+st.Wn*0.9, G=st.gf>0?1+st.gf/Math.max(8,st.Wn)*0.5*Math.max(0,Math.sin(st.t*2.2)):1; if(st.Wn>0||st.gf>0) for(let i=0;i<3;i++){ const f=(st.t*0.3+i/3)%1, l=len*G, bx=r.x+r.w*0.9-f*s*14, by=top+4+i*L*0.27+f*dy*10; larrow(g,bx,by,bx+dx*l,by+dy*l,C.hyd,1.8,7); }
    prfLab(g,r,"أمامية "+nf(st.hw+1e-6,0)+" · جانبية "+nf(st.xw+1e-6,0)+" kt",cx,r.y+r.h*0.86,{s:12,rtl:true,c:C.muted}); prfLab(g,r,"جانبية مع الهبّة "+nf(st.xg+1e-6,0)+" kt",cx,r.y+r.h*0.95,{s:12,w:600,rtl:true,c:st.xo?C.power:C.ink}); },
  plot(st){ return {x:[0,35],y:[50,95],xt:[0,10,20,30],yt:[50,60,70,80,90],xl:"سرعة الهبّة kt",yl:"الاقتراب kt",hband:[{y0:60,y1:70,c:"hyd",a:0.2}],curves:[{f:st.vaf,c:"hyd"}],hl:[{y:85,c:"power"}],leg:[{c:"power",t:"حد القلاب 85",dash:[4,3]}],dots:[{x:Math.max(st.gu,st.Wn),y:st.Va,c:st.vo?"power":"hyd"}]}; },
  ro(st){ return [["المركبة الأمامية",nf(st.hw,1)+" kt"],["المركبة الجانبية مع الهبّة",nf(st.xg,1)+" kt"],["مقارنة بـ15 عقدة المجرّبة",st.xo?"أعلى منها":"ضمنها"],["الفرق بين الهبّة والثابتة",nf(st.gf,0)+" kt"],["الإضافة",nf(st.add,1)+" kt"],["V_app",nf(st.Va,st.Va%1?1:0)+" kt"+(st.vo?" > 85":"")],["السرعة الأرضية (تقريباً)",nf(st.gs,0)+" kt"],["زيادة مسافة الهبوط (بلا الطفو)",nf(st.pc,0)+" %"]]; },
  eq:["ΔV = ½ (V_gust − V_w)","V_app = V_ref + ΔV","V_xwind = V_w sin θ"],
  note:["نصف الهبّة قاعدة تدريب شائعة وليست رقماً من دليل السيسنا، والرقم الملزم ما في دليل طائرتك. الشريط الأخضر على الرسم مدى الاقتراب بقلاب 30 بالدليل (60 إلى 70)، والخط الأحمر أقصى سرعة والقلاب فوق 10 درجات: 85 عقدة مؤشرة.","بالريح الجانبية القوية يقول دليل السيسنا: استعمل أقل قلاب يكفي لطول المدرج. وإذا المركبة الجانبية أكثر مما تدربت عليه، اختر مدرجاً آخر أو مطاراً آخر.","السرعة الأرضية هنا سرعة الاقتراب ناقص الريح الأمامية، والفرق بين المؤشرة والحقيقية قرب سطح البحر عقدتان تقريباً وهو مهمل. وزيادة مسافة الهبوط هنا تقدير لا يحسب الطفو فوق المدرج، والواقع أكثر: القاعدة العامة 21% على الأقل لزيادة 10% بسرعة الهبوط."],
  quiz:[{q:"هبّة 25 kt فوق ريح ثابتة 15 kt تضيف إلى V_app:",o:["5 kt","25 kt","لا شيء"],a:0,why:"الفرق بين الهبّة والثابتة 10، ونصفه 5."},
        {q:"ما أكثر إضافة بهذه القاعدة؟",o:["نصف الهبّة فقط","كامل سرعة الريح","كلما أكثر أفضل"],a:0,why:"السرعة الزائدة تطيل الطفو فوق المدرج ومسافة الهبوط."}],
  ref:"الموضوع: سرعات الاقتراب الإضافية للرياح (Approach Speed Additives)."
});
/* ---- 27 ---- */
LK("prf",{
  ar:"معدل النزول لمسار 3 درجات", en:"Rate of descent for a 3 degree path",
  alt:"السيسنا على مسار نزول بزاوية 3 درجات مع الارتفاع عند كل ميل بحري، ومنحنى معدل النزول مع السرعة الأرضية لزوايا مختلفة",
  intro:["لمتابعة مسار نزول بزاوية θ بسرعة أرضية G (بالعقدة) يجب أن يكون معدل النزول V/S = G × 101.3 × tan θ قدم/دقيقة. من أجل 3° يكون تقريباً 5.3 × G، وتبسّطها القاعدة الشائعة: ضع معدل النزول = السرعة الأرضية × 5. بالسيسنا على سرعة أرضية 65 عقدة: حوالي 345 قدماً بالدقيقة، والقاعدة تعطي 325.",
         "كل ميل بحري على الأرض يعادل نزولاً قدره 6076 × tan θ قدماً، أي 318 قدماً لكل ميل عند 3°، ولهذا قاعدة 3 إلى 1 (3 أميال لكل 1000 قدم). عند ريح خلفية تزداد G فيجب زيادة معدل النزول للحفاظ على المسار. مثال: اقتراب على 65 عقدة مع ريح أمامية 10 عقد يعني سرعة أرضية حوالي 55، ومعدل نزول حوالي 290 قدماً بالدقيقة."],
  ctl:[{k:"gs",ar:"السرعة الأرضية",min:45,max:110,step:1,v:65,f:v=>nf(v,0)+" kt"},{k:"th",ar:"زاوية المسار",min:2.5,max:6,step:0.1,v:3,f:v=>nf(v,1)+"°"}],
  pre:[{ar:"بلا ريح",set:{gs:65}},{ar:"ريح أمامية 10",set:{gs:55}},{ar:"ريح خلفية 10",set:{gs:75}},{ar:"مسار 3.5°",set:{th:3.5}}],
  calc(st){ const t=Math.tan(st.th*D2R); st.rod=st.gs*101.27*t; st.gr=6076*t; st.rule=st.gs*5; st.t1000=1000/st.rod; st.rf=(g,th)=>g*101.27*Math.tan(th*D2R); },
  scene(g,r,st,C){ const x0=r.x+r.w*0.06, x1=r.x+r.w*0.9, gy=r.y+r.h*0.78, W=x1-x0, N=3, sx=W/N, sy=(r.h*0.52)/Math.max(st.gr*N,1300), Y=n=>gy-n*st.gr*sy; prfLab(g,r,"معدل النزول "+nf(st.rod,0)+" ft/min",r.x+r.w*0.5,r.y+r.h*0.05,{s:14,w:700,rtl:true});
    g.fillStyle=mixC(C.panel,C.struct,0.35); g.fillRect(x0,gy,W,3); g.fillStyle=mixC(C.panel,C.ink,0.5); g.fillRect(x1-2,gy-1,r.x+r.w-x1,6); lline(g,[[x1,gy],[x0,Y(N)]],C.hyd,2.4);
    for(let n=0;n<=N;n++){ const x=x1-n*sx; if(n){ lline(g,[[x,gy],[x,Y(n)]],C.line,0.8,[2,4]); prfLab(g,r,nf(n*st.gr,0)+" ft",x+(n===N?8:25),Y(n)-12,{s:11,m:true}); } ltx(g,n?nf(n,0):"0",x,gy+14,{s:10,m:true,c:C.muted}); }
    ltx(g,"NM",x1-sx*0.5,gy+14,{s:10,m:true,c:C.muted});
    const f=0.06+0.86*((st.t*0.06)%1), px=x0+f*W, s=Math.min(r.w*0.24,r.h*0.24); lplane(g,Math.max(px,r.x+s*0.52),Y(N*(1-f))-s*0.02,s,-1,C,{c7:1,flip:true});
    prfLab(g,r,"القاعدة G × 5 = "+nf(st.rule,0)+" ft/min",r.x+r.w*0.5,r.y+r.h*0.95,{s:12,rtl:true,c:C.muted}); },
  plot(st){ return {x:[45,110],y:[0,1700],xt:[50,70,90],yt:[0,400,800,1200],xl:"السرعة الأرضية kt",yl:"النزول ft/min",curves:[{f:g=>st.rf(g,3),c:"hyd"},{f:g=>st.rf(g,4.5),c:"ctrl",dash:[5,3]},{f:g=>st.rf(g,6),c:"gear",dash:[5,3]}],leg:[{c:"gear",t:"6°",dash:[5,3]},{c:"ctrl",t:"4.5°",dash:[5,3]},{c:"hyd",t:"3°"}],dots:[{x:st.gs,y:st.rod,c:"power"}]}; },
  ro(st){ return [["معدل النزول",nf(st.rod,0)+" ft/min"],["القاعدة السريعة",nf(st.rule,0)+" ft/min"],["الميل لكل ميل بحري",nf(st.gr,0)+" ft"],["زمن نزول 1000 ft",nf(st.t1000,1)+" min"]]; },
  eq:["V/S = G × 6076/60 × tan θ ≈ 101.3 G tan θ","6076 tan θ (ft / NM)","θ = 3° : V/S ≈ 5.3 G"],
  note:["السرعة الأرضية هي الأساس، لا المؤشرة: نفس الاقتراب على 65 عقدة يحتاج معدل نزول أقل مع ريح أمامية وأكثر مع ريح خلفية. وعند ريح تتغير مع الارتفاع يتغير المعدل اللازم.","قاعدة × 5 تصلح لـ3° فقط. على مسار 4.5° اضرب بحوالي 8.","دليل السيسنا يبيّن أنها بلا محرك وقلاباتها مرفوعة تنزلق حوالي 1.5 ميل بحري لكل 1,000 قدم، أي بزاوية 6° تقريباً. فمسار 3° يحتاج قدرة من المحرك طول الاقتراب."],
  quiz:[{q:"زيادة السرعة الأرضية مع بقاء المسار 3° تتطلب معدل نزول:",o:["أكبر","أقل","نفسه"],a:0,why:"V/S تتناسب مع G."},
        {q:"عند 3° كم قدماً ينزل المسار في كل ميل؟",o:["نحو 318 ft","نحو 100 ft","نحو 1000 ft"],a:0,why:"6076 × tan 3° ≈ 318."}],
  ref:"الموضوع: مسارات النزول ومعدلاتها (Descent Gradients)."
});
