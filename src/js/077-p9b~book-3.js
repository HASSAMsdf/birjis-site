/* ---------- Book 3: Aircraft Design — 10 more lessons ---------- */
const kornM=(tc,L,CL,k)=>{ const c=Math.cos(L*D2R); return k/c-tc/(c*c)-CL/(10*c*c*c); };
LK("rds",{
  ar:"معادلة كورن: السماكة والميلان وارتفاع السحب", en:"The Korn equation: thickness, sweep and drag divergence",
  alt:"مقطع جناح بسماكة قابلة للتغيير ومنظر علوي للميلان، ومنحنى رقم ماخ لارتفاع السحب مع نسبة السماكة",
  intro:["المصمم يريد جناحاً سميكاً لأنه أخف وأقوى ويتسع لوقود أكثر، لكن السماكة تقرّب الصدمات وارتفاع السحب. معادلة كورن تجمع الثلاثة: السماكة والميلان ومعامل الرفع في رقم ماخ واحد يبدأ عنده السحب بالارتفاع.",
         "المقاطع فوق الحرجة (supercritical) تعطي ماخ أعلى بنفس السماكة، ولذلك تستخدمها كل طائرات النقل الحديثة. والميلان يرفع الحد لكنه يكلّف وزناً."],
  ctl:[{k:"tc",ar:"نسبة السماكة t/c",min:0.08,max:0.18,step:0.005,v:0.12,f:v=>nf(v*100,1)+"%"},{k:"L",ar:"زاوية الميلان",min:0,max:40,step:0.5,v:25,f:v=>nf(v,1)+"°"},{k:"CL",ar:"معامل الرفع في الطيران",min:0.2,max:0.8,step:0.01,v:0.5,f:v=>nf(v,2)}],
  tog:[{k:"sc",ar:"مقطع فوق حرج",v:true}],
  calc(st){ st.k=st.sc?0.95:0.87; st.Mdd=kornM(st.tc,st.L,st.CL,st.k); st.Mcr=st.Mdd-0.108; },
  scene(g,r,st,C){ kFoil(g,r.x+r.w*0.08,r.y+r.h*0.32,r.w*0.84,0,C,{m:st.sc?0.01:0.02,p:0.5,t:st.tc});
    const rx=r.x+r.w*0.5, ry=r.y+r.h*0.55, sp=r.w*0.36, L=st.L*D2R, ch=r.h*0.14; g.fillStyle=mixC(C.panel,C.struct,0.3); g.strokeStyle=C.ink; g.lineWidth=1.3;
    [-1,1].forEach(s=>{ g.beginPath(); g.moveTo(rx,ry); g.lineTo(rx+s*sp,ry+sp*Math.tan(L)); g.lineTo(rx+s*sp,ry+sp*Math.tan(L)+ch*0.4); g.lineTo(rx,ry+ch); g.closePath(); g.fill(); g.stroke(); });
    ltx(g,"Mdd = "+nf(st.Mdd,3),r.x+r.w*0.5,r.y+r.h*0.95,{s:14,w:600,m:true,c:C.ctrl}); },
  plot(st){ return {x:[0.06,0.2],y:[0.55,1],xl:"t/c",yl:"Mdd",curves:[{f:t=>kornM(t,st.L,st.CL,st.k),c:"hyd"},{f:t=>kornM(t,st.L,st.CL,st.sc?0.87:0.95),c:"muted",dash:[4,3]}],dots:[{x:st.tc,y:st.Mdd}],leg:[{c:"hyd",t:st.sc?"فوق حرج":"تقليدي"},{c:"muted",t:st.sc?"تقليدي":"فوق حرج",dash:[4,3]}]}; },
  ro(st){ return [["ماخ ارتفاع السحب Mdd",nf(st.Mdd,3)],["ماخ الحرج تقريباً",nf(st.Mcr,3)],["κ للمقطع",nf(st.k,2)]]; },
  eq:["Mdd = κ/cos Λ − (t/c)/cos²Λ − C_L/(10 cos³Λ)","κ ≈ 0.87 تقليدي ، 0.95 فوق حرج","Mcr ≈ Mdd − (0.1/80)^(1/3)"],
  note:["المعادلة تقديرية للتصميم الأولي ودقتها في حدود ±0.02 من ماخ.","زيادة الوزن (C_L أعلى) تخفض Mdd قليلاً، ولهذا تطير الطائرة الثقيلة أبطأ قليلاً."],
  quiz:[{q:"لرفع Mdd بدون تغيير الميلان:",o:["زيادة السماكة","تقليل السماكة أو استخدام مقطع فوق حرج","زيادة C_L"],a:1,why:"السماكة والرفع يخفضان Mdd، والمقطع فوق الحرج يرفع κ."},
        {q:"لماذا لا يُصنع الجناح رقيقاً جداً؟",o:["لأنه أثقل ويتسع لوقود أقل","لأنه أبطأ","لأنه أقل رفعاً دائماً"],a:0,why:"الجناح الرقيق يحتاج هيكلاً أثقل لنفس الانحناء ومساحة خزانات أقل."}],
  show:{ar:"اعرض صندوق الجناح",fn:()=>lrnSel("wingbox")},
  ref:"الموضوع المقابل: اختيار المقطع والسماكة (Airfoil Selection, Thickness Ratio)."
});
/* the Cessna at full throttle, for this lesson only. f(σ) = 1.1σ − 0.1: the power left at the density ratio σ, fitted to the time-to-climb table
   (730 ft/min at sea level to 220 at 12,000 ft; the lab is within about 30 ft/min of it) and near the 77 % and 72 % of the cruise table at 8000
   and 10,000 ft (2700 RPM). Thrust = f·(T0 − a·V²), V in m/s: T0 = 2410 N and a = 0.2033 give 730 ft/min at 74 KIAS and 126 kt in level
   flight, both at sea level and 2550 lb, with the drag of LCS. T0, the thrust standing still, is therefore an estimate, not a published figure.
   180 hp · f(σ) is the power at 2700 RPM: standing still the fixed pitch propeller holds the engine to 2300-2400 RPM (engine.static_rpm), so it
   gives less. The lab's highest level speed is 120.6 kt at 8000 ft and 118.5 at 10,000 (cruise table: 124 and 123): the note says so */
const RDS7={T0:2410,a:0.2033,sig:(ft,dT)=>{ const t=288.15-0.0019812*ft; return isa(ft*0.3048).rho/1.225*t/(t+dT); },f:s=>1.1*s-0.1};
LK("rds",{
  ar:"انخفاض دفع المحرك مع الارتفاع والسرعة", en:"Engine thrust lapse with altitude and speed",
  alt:"السيسنا وأمام مروحتها سهم دفع يقصر مع الارتفاع والسرعة، وشريطان لكثافة الهواء وقدرة المحرك، ومنحنيات الدفع مع السرعة لثلاثة ارتفاعات",
  intro:["قدرة 180 حصاناً المكتوبة لمحرك السيسنا 172S هي بـ2,700 دورة بالدقيقة وبهواء سطح البحر. محركها يتنفس الهواء مباشرة بلا شاحن، فكلما ارتفعت صار الهواء أخف ودخل الأسطوانات هواء أقل، فتقل القدرة ويقل معها الدفع.",
         "والسرعة تقلل الدفع أيضاً. الدفع يأتي من تسريع الهواء للخلف، وكلما طارت الطائرة أسرع وصل الهواء إلى المروحة وهو سريع أصلاً، فتزيده المروحة سرعة أقل. لذلك أقوى دفع يكون والطائرة واقفة ببداية المدرج، وأقل فائض يكون عند الصعود بالارتفاع العالي."],
  ctl:[{k:"alt",ar:"الارتفاع الضغطي",min:0,max:14000,step:500,v:8000,f:v=>nf(v,0)+" ft"},{k:"V",ar:"السرعة الحقيقية",min:0,max:130,step:1,v:81,f:v=>nf(v,0)+" kt"},{k:"dT",ar:"الحرارة فوق القياسية",min:0,max:30,step:1,v:0,f:v=>"+"+nf(v,0)+" °C"}],
  pre:[{ar:"واقفة ببداية المدرج",set:{alt:0,V:0,dT:0}},{ar:"صعود من سطح البحر",set:{alt:0,V:73,dT:0}},{ar:"تطواف على 8,000 قدم",set:{alt:8000,V:118,dT:0}},{ar:"قرب سقف الخدمة",set:{alt:14000,V:89,dT:0}},{ar:"يوم حار",set:{dT:25}}],
  calc(st){ const s=RDS7.sig(st.alt,st.dT), f=RDS7.f(s), v=st.V/KT, rho=1.225*s, W=LCS.mtow*G0, q=0.5*rho*v*v, CL=q>0?W/(q*LCS.S):99, k=1/(Math.PI*LCS.e*LCS.b*LCS.b/LCS.S);
    st.sig=s; st.pw=f; st.T=f*(RDS7.T0-RDS7.a*v*v); st.r=st.T/RDS7.T0; st.slow=CL>LCS.cl0; st.roc=st.slow?0:(st.T-q*LCS.S*(LCS.cd0+k*CL*CL))*v/W*196.85; },
  scene(g,r,st,C){ const sz=r.w*0.58, cx=r.x+r.w*0.33, cy=r.y+r.h*0.27, x0=cx+sz*0.32, al=r.x+r.w*0.97-x0, y=cy-sz*0.018;
    lplane(g,cx,cy,sz,0,C,{c7:1,flip:true});
    larrow(g,x0,y-r.h*0.13,x0+al,y-r.h*0.13,C.muted,1.5,6); ltx(g,"وهي واقفة على الأرض",x0+al,y-r.h*0.13-12,{c:C.muted,s:10,a:"right",rtl:true});
    larrow(g,x0,y,x0+Math.max(10,al*st.r),y,C.power,4,9); ltx(g,nf(Math.round(st.T/10)*10,0)+" N",x0+al,y+18,{c:C.power,s:13,w:600,a:"right",m:true});
    kBar(g,r.x+r.w*0.06,r.y+r.h*0.64,r.w*0.88,10,st.sig,"hyd",C,"كثافة الهواء σ = "+nf(st.sig,2)); kBar(g,r.x+r.w*0.06,r.y+r.h*0.86,r.w*0.88,10,st.pw,"fuel",C,"القدرة عند 2,700 دورة ≈ "+nf(180*st.pw,0)+" hp"); },
  plot(st){ const T=(ft,v)=>RDS7.f(RDS7.sig(ft,st.dT))*(RDS7.T0-RDS7.a*(v/KT)**2); return {x:[0,130],y:[0,3400],xt:[0,50,100],yt:[0,1000,2000,3000],yf:v=>nf(v/1000,0),xl:"kt",yl:"T (kN)",curves:[{f:v=>T(0,v),c:"ctrl"},{f:v=>T(7000,v),c:"hyd"},{f:v=>T(14000,v),c:"power"}],dots:[{x:st.V,y:st.T,c:"accent"}],
    leg:[{c:"ctrl",t:"0 ft"},{c:"hyd",t:"7000 ft"},{c:"power",t:"14000 ft"}]}; },
  ro(st){ return [["σ = ρ/ρ₀",nf(st.sig,3)],["القدرة عند 2,700 دورة (تقريباً)",nf(180*st.pw,0)+" hp ("+nf(st.pw*100,0)+"%)"],["الدفع المتاح (تقديري)",nf(Math.round(st.T/10)*10,0)+" N"],["نسبته إلى الدفع وهي واقفة",nf(st.r*100,0)+"%"],["معدل الصعود الممكن (تقديري)",st.slow?"أبطأ من سرعة الانهيار":st.roc<-10?"الدفع لا يكفي لطيران مستوٍ":nf(Math.round(st.roc/10)*10,0)+" ft/min"]]; },
  eq:["P(2700 RPM) ≈ 180 hp · (1.1σ − 0.1)","T ≈ (1.1σ − 0.1) · (T₀ − a·V²)","معدل الصعود = (T − D)·V / W"],
  note:["المنحنيات تقدير: ضبطناها حتى يطلع معدل الصعود قريباً من جداول الدليل (730 قدماً بالدقيقة عند سطح البحر، وحوالي 315 على 10,000 قدم)، وأقصى سرعة عند سطح البحر 126 عقدة مثل الدليل. لكن بالارتفاع تطلع أقصى سرعة بالمختبر أقل من الدليل بحوالي 3 إلى 5 عقد: الدليل يعطي 124 عقدة على 8,000 قدم و123 على 10,000. رقم الدفع والطائرة واقفة ما موجود بالدليل، فلا تأخذه كرقم رسمي.","جدول التطواف يقول نفس الشي: بـ2,700 دورة يبقى حوالي 77% من القدرة على 8,000 قدم، وحوالي 72% على 10,000 قدم.","سقف الخدمة (14,000 قدم بالدليل) هو الارتفاع اللي ينزل عنده أحسن معدل صعود إلى 100 قدم بالدقيقة. المختبر يعطي عنده حوالي 170 لأنه تقدير.","اليوم الحار يشبه الارتفاع: الهواء أخف، فالدفع أقل والإقلاع أطول. جرّب زر «يوم حار».","مروحة السيسنا خطوتها ثابتة، فكفاءتها ودورات المحرك تتغير مع السرعة. والطائرة واقفة والخانق مفتوح بالكامل يوصل المحرك 2,300 إلى 2,400 دورة فقط، فقدرته وقتها أقل من 180 حصاناً. الحساب هنا بخانق مفتوح بالكامل دائماً."],
  quiz:[{q:"لماذا يقل الدفع مع الارتفاع؟",o:["لأن الهواء أخف فتدخل كتلة أقل","لأن المحرك يبرد","لأن الوقود أقل"],a:0,why:"هواء أخف يعني احتراقاً أقل بكل دورة، فتقل قدرة المحرك ومعها دفع المروحة."},
        {q:"السيسنا تتسارع على المدرج والخانق مفتوح بالكامل. دفع المروحة:",o:["يقل مع زيادة السرعة","يزيد مع زيادة السرعة","لا يتأثر"],a:0,why:"الهواء يصل إلى المروحة أسرع، فتقل الزيادة التي تعطيها المروحة لسرعته، ويقل الدفع."}],
  show:{ar:"اعرض المروحة والمحرك",c7:["propeller","engine_io360"]},
  ref:"الموضوع المقابل: تحجيم المحرك وأداؤه (Engine Sizing, Thrust Lapse)."
});
/* the Cessna 172S: empty 1663 lb, useful load 895 lb (406 kg: with it the ramp weight is 2558 lb), usable fuel 53 gal (318 lb); before take-off
   it burns 1.4 gal, and climbing to 8000 ft takes 1.4 gal more than the same distance in cruise (3 gal less 1.6). Fuel for each kilowatt-hour from the
   cruise table: 0.302 kg at 45 % of the power (6.7 gal/h), 0.274 at 77 % (10.4 gal/h). Propeller efficiency 0.8, assumed; 8000 ft, standard day.
   Check: with full tanks 520 NM at 124 KTAS, and 650 at 95 KTAS (44 % power); the manual's range diagrams give about 518, and 638 at 45 % and 10,000 ft */
const RDS8={use:406,taxi:3.8,clb:3.8,one:77};
function rdsRange(pl,V,res){ const F=Math.max(0,Math.min(RDSC.fuel,RDS8.use-pl)), W0=RDSC.we+pl+F-RDS8.taxi, W1=W0-Math.max(0,F-RDS8.taxi-RDS8.clb), Wm=(W0+W1)/2*G0, v=V/KT, q=0.5*isa(2438).rho*v*v, CL=Wm/(q*LCS.S), k=1/(Math.PI*LCS.e*LCS.b*LCS.b/LCS.S);
  const LD=CL/(LCS.cd0+k*CL*CL), pw=Wm/LD*v/LCS.eta/LCS.P0, c=0.302-0.028*(pw-0.45)/0.32, R=LCS.eta*3.6e6/(c*G0)*LD*Math.log(W0/W1)/1000-V*1.852*res/60; return {F,W0,LD,pw,R:Math.max(0,R)}; }
LK("rds",{
  ar:"مخطط الحمولة والمدى", en:"The payload–range diagram",
  alt:"عمود يبين الوزن الفارغ والحمولة والوقود مقارنة بأقصى وزن إقلاع للسيسنا، ومخطط الحمولة مقابل المدى",
  intro:["لا تستطيع السيسنا 172S أن تحمل أربعة أشخاص وأمتعة وخزانات مليانة معاً، لأن المجموع يتجاوز أقصى وزن إقلاع (2,550 رطلاً). مخطط الحمولة والمدى يبين الممكن: إذا زدت الحمولة لازم تنقص الوقود كيلوغراماً مقابل كل كيلوغرام، فيقصر المدى.",
         "الوزن الفارغ القياسي بالدليل 1,663 رطلاً، ووقود الخزانات المليانة 53 غالوناً صالحة للاستعمال، يعني حوالي 318 رطلاً. يبقى للطيار والركاب والأمتعة حوالي 569 رطلاً (258 كغم). وإذا كانت الحمولة أقل من هذا فالخزانات مليانة أصلاً، والطائرة الأخف تطير أبعد قليلاً فقط. هذا الحساب يعمله الطيار قبل كل رحلة، لكن بالوزن الفارغ الأساسي لطائرته هو: ياخذه من سجل الوزن والاتزان مالها. وأي تجهيز إضافي بيها يقلل الباقي للحمولة."],
  ctl:[{k:"pl",ar:"الحمولة (الطيار والركاب والأمتعة)",min:77,max:360,step:1,v:258,f:v=>nf(v,0)+" kg ("+nf(v*2.20462,0)+" lb)"},{k:"V",ar:"سرعة التطواف الحقيقية على 8,000 قدم",min:90,max:124,step:1,v:124,f:v=>nf(v,0)+" kt"},{k:"res",ar:"وقود الاحتياط",min:0,max:60,step:5,v:45,f:v=>nf(v,0)+" min"}],
  pre:[{ar:"الطيار وحده",set:{pl:77}},{ar:"ثلاثة أشخاص و27 كغم أمتعة",set:{pl:258}},{ar:"أربعة أشخاص بلا أمتعة",set:{pl:308}},{ar:"أربعة أشخاص و50 كغم أمتعة",set:{pl:358}},{ar:"تطواف أبطأ",set:{V:95}}],
  calc(st){ const r=rdsRange(st.pl,st.V,st.res); Object.assign(st,{F:r.F,TOW:r.W0,LD:r.LD,pw:r.pw,R:r.R}); st.pts=[[0,360]]; for(let p=360;p>=77;p-=(p>266?2:p>260?0.5:20)) st.pts.push([rdsRange(Math.max(77,p),st.V,st.res).R,Math.max(77,p)]); st.R1=rdsRange(77,st.V,st.res).R; st.pts.push([st.R1,77]); },
  scene(g,r,st,C){ const x=r.x+r.w*0.03, w=r.w*0.44, y0=r.y+r.h*0.97, s=r.h*0.84/LCS.mtow;
    const seg=(v,c,t,yy)=>{ kBox(g,x,yy-v*s,w,v*s,mixC(C.panel,KC(c,C),0.55),C,v*s>14?t:""); return yy-v*s; };
    let y=seg(RDSC.we,"struct","الوزن الفارغ",y0); const yp=y; y=seg(st.pl,"hyd","الحمولة",y); seg(st.F,"fuel","الوقود",y);
    const ym=y0-LCS.mtow*s; lline(g,[[x-4,ym],[r.x+r.w,ym]],C.power,2,[5,4]); ltx(g,"أقصى وزن إقلاع",r.x+r.w,ym-10,{c:C.power,s:11,a:"right",rtl:true});
    const n=Math.min(4,Math.floor((st.pl+1)/RDS8.one)), h=Math.min(r.h*0.13,r.w*0.17), pw=(r.w*0.5)/5, yb=Math.max(yp-(st.pl*s-h)/2,ym+h*1.15); for(let i=0;i<n;i++){ const px=x+w+pw*(i+0.75); ldot(g,px,yb-h*0.82,h*0.17,C.hyd); g.fillStyle=C.hyd; g.beginPath(); g.roundRect?g.roundRect(px-h*0.2,yb-h*0.6,h*0.4,h*0.6,h*0.12):g.rect(px-h*0.2,yb-h*0.6,h*0.4,h*0.6); g.fill(); }
    if(st.pl-n*RDS8.one>4){ const px=x+w+pw*(n+0.75); g.fillStyle=C.fuel; g.fillRect(px-h*0.22,yb-h*0.36,h*0.44,h*0.36); lline(g,[[px-h*0.1,yb-h*0.36],[px-h*0.1,yb-h*0.47],[px+h*0.1,yb-h*0.47],[px+h*0.1,yb-h*0.36]],C.fuel,1.5); } },
  plot(st){ return {x:[0,1600],y:[0,400],xt:[0,500,1000,1500],yt:[0,100,200,300,400],xf:v=>v===1500?"":nf(v,0),xl:"المدى km",yl:"الحمولة kg",lines:[{pts:st.pts,c:"hyd",w:2.6}],dots:[{x:st.R,y:st.pl},{x:40,y:35,r:0.01,t:nf(st.R,0)+" km"}]}; },
  ro(st){ return [["المدى بهذه الحمولة",st.R>0?nf(st.R,0)+" km ("+nf(st.R/1.852,0)+" NM)":"الوقود لا يكفي حتى للاحتياط"],["الوقود",nf(st.F,0)+" kg ("+nf(st.F/RDSC.gal,0)+" gal)"],["وزن الإقلاع",nf(st.TOW,0)+" kg"],["L/D في التطواف",nf(st.LD,1)],["قدرة المحرك",nf(st.pw*100,0)+"%"],["أبعد مدى (الطيار وحده)",nf(st.R1,0)+" km"]]; },
  eq:["R = (η / (c g)) (L/D) ln(W₀/W₁) − الاحتياط","الوقود = min(سعة الخزانات ، الحمل المفيد − الحمولة)","الحمل المفيد = 895 lb = 406 kg"],
  note:["المدى تقديري: من معادلة بريغيه للمروحة، وأخذنا الاستهلاك من جدول التطواف وكفاءة مروحة 0.8. الدليل يعطي 518 ميلاً بحرياً بقدرة 75% على 8,500 قدم، و638 بقدرة 45% على 10,000 قدم، والاثنان بالخزانات المليانة مع احتياط 45 دقيقة. والمختبر قريب منهما بلا ريح.","الحمل المفيد 895 رطلاً محسوب من أقصى وزن بالساحة، 2,558 رطلاً: 8 أرطال من الوقود تُحرق قبل الإقلاع. لهذا يبقى للحمولة مع الخزانات المليانة حوالي 569 رطلاً، لا 577.","الشخص محسوب 77 كغم (170 رطلاً) مثل مثال التحميل بالدليل. الأوزان الحقيقية تختلف، فاحسبها كل مرة.","ثلاثة حدود تراقبها معاً: أقصى وزن إقلاع، وحد الأمتعة 120 رطلاً (54 كغم)، ومركز الثقل. الدرس هنا يحسب الوزن فقط."],
  quiz:[{q:"بعد امتلاء الخزانات، تقليل الحمولة:",o:["يزيد المدى كثيراً","يزيد المدى قليلاً فقط","لا يغيّر شيئاً"],a:1,why:"لا يمكن إضافة وقود، فقط الطائرة تخف."},
        {q:"عند أقصى حمولة، ما الذي يحد الوقود؟",o:["سعة الخزانات","أقصى وزن إقلاع","سرعة الطائرة"],a:1,why:"الوقود = أقصى وزن − الوزن الفارغ − الحمولة. مع أربعة أشخاص وأمتعة يبقى للوقود أقل بكثير من سعة الخزانات."}],
  show:{ar:"اعرض خزان الوقود",c7:["fuel_tank"]},
  ref:"الموضوع المقابل: الحمولة والمدى في التحجيم (Payload–Range)."
});
LK("rds",{
  ar:"طول المدرج المتوازن", en:"Balanced field length",
  alt:"مدرج عليه مساران: تسارع ثم توقف، وتسارع مع محرك معطل ثم إقلاع، يتساويان في الطول، ومنحنى طول المدرج مع نسبة الدفع إلى الوزن",
  intro:["إذا تعطل محرك أثناء الإقلاع على الطيار أن يقرر: يتوقف أو يكمل. «طول المدرج المتوازن» هو الطول الذي تتساوى فيه مسافة التوقف ومسافة الإكمال حتى 35 قدماً، والسرعة التي يتخذ عندها القرار هي V1.",
         "يقدّر المصمم هذا الطول من حمل الجناح ونسبة الدفع إلى الوزن وأقصى معامل رفع للإقلاع وارتفاع المطار. الطائرة ذات المحركين تحتاج نسبة دفع أعلى من ذات الأربعة لأن فقدان محرك يعني فقدان نصف الدفع."],
  ctl:[{k:"ws",ar:"حمل الجناح",min:400,max:750,step:5,v:600,f:v=>nf(v,0)+" kg/m²"},{k:"tw",ar:"الدفع ÷ الوزن",min:0.2,max:0.4,step:0.005,v:0.3,f:v=>nf(v,3)},{k:"cl",ar:"أقصى C_L للإقلاع",min:1.6,max:2.6,step:0.05,v:2.0,f:v=>nf(v,2)},{k:"el",ar:"ارتفاع المطار",min:0,max:2500,step:50,v:0,f:v=>nf(v,0)+" m"}],
  pre:[{ar:"محركان",set:{N:2}},{ar:"أربعة محركات",set:{N:4}},{ar:"مطار مرتفع",set:{el:2200}}],
  init(st){ st.N=2; },
  calc(st){ const sig=isa(st.el).rho/1.225, rho=1.225*sig, WS=st.ws*G0, CL2=0.694*st.cl, U=0.01*st.cl+0.02, tw=st.tw*Math.pow(sig,0.7), N=st.N||2;
    st.g2=tw*(N-1)/N-0.1; st.G=Math.max(0,st.g2-(N===2?0.024:0.030));
    st.bfl=0.863/(1+2.3*st.G)*(WS/(rho*G0*CL2)+10.7)*(1/Math.max(0.02,0.75*tw-U)+2.7)+199.6/Math.sqrt(sig); st.sig=sig;
    st.fn=tw0=>{ const t=tw0*Math.pow(sig,0.7), G=Math.max(0,t*(N-1)/N-0.1-(N===2?0.024:0.030)); return 0.863/(1+2.3*G)*(WS/(rho*G0*CL2)+10.7)*(1/Math.max(0.02,0.75*t-U)+2.7)+199.6/Math.sqrt(sig); }; },
  scene(g,r,st,C){ const y=r.y+r.h*0.62, x0=r.x+r.w*0.05, L=r.w*0.9, mx=Math.max(4000,st.bfl*1.1), X=d=>x0+d/mx*L, v1=st.bfl*0.62;
    g.fillStyle=mixC(C.panel,C.ink,0.22); g.fillRect(X(0),y,X(st.bfl)-X(0),10); for(let d=0;d<=mx;d+=1000){ lline(g,[[X(d),y+10],[X(d),y+16]],C.muted,1); ltx(g,nf(d,0),X(d),y+26,{c:C.muted,s:9,m:true}); }
    larrow(g,X(0),y-14,X(v1),y-14,C.ink,2,7); larrow(g,X(v1),y-14,X(st.bfl),y-14,C.power,2,7); ltx(g,"توقف",(X(v1)+X(st.bfl))/2,y-26,{c:C.power,s:10,rtl:true});
    const p=[[X(v1),y-40]]; for(let i=1;i<=10;i++){ const f=i/10; p.push([X(v1)+(X(st.bfl)-X(v1))*f,y-40-f*f*r.h*0.25]); } lline(g,[[X(0),y-40],[X(v1),y-40]],C.ink,2); lline(g,p,C.ctrl,2); ltx(g,"إكمال بمحرك معطل حتى 35 ft",X(st.bfl),y-46-r.h*0.25,{c:C.ctrl,s:10,a:"right",rtl:true});
    lline(g,[[X(v1),y-56],[X(v1),y+10]],C.accent,2,[3,3]); ltx(g,"V1",X(v1),y-62,{c:C.accent,s:11,w:600,m:true}); },
  plot(st){ return {x:[0.2,0.4],y:[0,Math.min(8000,Math.max(st.fn(0.2),st.bfl)*1.1)],xl:"T/W",yl:"m",curves:[{f:st.fn,c:"hyd"}],dots:[{x:st.tw,y:st.bfl,t:nf(st.bfl,0)+" m"}]}; },
  ro(st){ return [["طول المدرج المتوازن",nf(st.bfl,0)+" m"],["ميل الصعود بمحرك معطل",nf(st.g2*100,1)+"%"],["σ عند المطار",nf(st.sig,3)]]; },
  eq:["BFL ≈ 0.863/(1+2.3G) · [ (W/S)/(ρ g C_L2) + h ] · [ 1/(T̄/W − U) + 2.7 ] + 200/√σ  (متر)","C_L2 = 0.694 C_Lmax ، U = 0.01 C_Lmax + 0.02","G = ميل الصعود الثاني − الحد الأدنى (2.4% لمحركين)"],
  note:["هذه معادلة تقديرية للتصميم الأولي (بوحدات SI)، والطول الحقيقي يُحسب من دليل الأداء لكل وزن وحرارة.","الرسم يبين فكرة V1: قبلها التوقف أقصر، وبعدها الإكمال أقصر."],
  quiz:[{q:"في المطار المرتفع، طول المدرج المطلوب:",o:["يقل","يزيد","لا يتغير"],a:1,why:"الهواء أخف: سرعة أكبر مطلوبة ودفع أقل."},
        {q:"ماذا يعني «متوازن»؟",o:["مسافة التوقف = مسافة الإكمال","الوزن موزع بالتساوي","المحركات متساوية الدفع"],a:0,why:"يُختار V1 بحيث تتساوى المسافتان."}],
  show:{ar:"اعرض العجلات والفرامل",fn:()=>lrnSel("wheels")},
  ref:"الموضوع المقابل: تحليل الإقلاع وطول المدرج المتوازن (Balanced Field Length)."
});
/* the Cessna: 56 gal in the two tanks (28 each), 53 of them usable; avgas 6 lb for each gallon (0.72 kg/L). The wing's thickness ratio, 12 %, is of
   its aerofoil family and not printed in the manual: approximate */
LK("rds",{
  ar:"حجم الوقود في الجناح", en:"Wing fuel volume",
  alt:"منظر علوي لنصف جناح بين صاريتيه صندوق فاتح وجزء ملوّن بحجم خزان السيسنا، ومنحنى حجم الصندوق مع نسبة سماكة الجذر",
  intro:["وقود السيسنا 172S كله في الأجنحة: خزان داخل كل جناح قرب الجسم، بين الصاري الأمامي والصاري الخلفي. والفراغ بين الصاريين يتناسب مع مساحة الجناح ووتره وسماكته، لذلك الجناح الأسمك والأعرض وتراً يتسع لوقود أكثر.",
         "يقدّر المصمم الحجم بمعادلة بسيطة، ثم يتأكد أنه يكفي للمدى المطلوب. إذا لم يكفِ يضيف خزاناً في الجسم أو يعيد التفكير في الجناح. بالسيسنا الفراغ أكبر بكثير من الحاجة: المعادلة تعطي حوالي 310 غالونات للصندوق كله، والخزانان الحقيقيان 56 غالوناً فقط."],
  ctl:[{k:"S",ar:"مساحة الجناح",min:10,max:30,step:0.1,v:16.2,f:v=>nf(v,1)+" m²"},{k:"b",ar:"الباع",min:8,max:15,step:0.1,v:11,f:v=>nf(v,1)+" m"},{k:"tcr",ar:"سماكة الجذر t/c",min:0.08,max:0.18,step:0.005,v:0.12,f:v=>nf(v*100,1)+"%"},{k:"lam",ar:"نسبة الاستدقاق",min:0.3,max:1,step:0.01,v:0.69,f:v=>nf(v,2)},{k:"tau",ar:"نسبة سماكة الطرف ÷ نسبة سماكة الجذر",min:0.5,max:1,step:0.01,v:1,f:v=>nf(v,2)}],
  pre:[{ar:"السيسنا 172S (تقريبي)",set:{S:16.2,b:11,tcr:0.12,lam:0.69,tau:1}},{ar:"جناح رقيق",set:{tcr:0.08}},{ar:"جناح أصغر وأرفع",set:{S:11,b:11,tcr:0.1}}],
  calc(st){ const f=tc=>0.54*st.S*st.S/st.b*tc*(1+st.lam*Math.sqrt(st.tau)+st.lam*st.lam*st.tau)/((1+st.lam)**2); st.fn=f; st.V=f(st.tcr); st.m=st.V*719; st.AR=st.b*st.b/st.S; st.sh=0.212/st.V;
    const d=(1-st.lam), F=y=>y-d*y*y+d*d*y*y*y/3; st.yt=kRoot(y=>F(y)-Math.min(1,st.sh)*F(1),0,1); },
  scene(g,r,st,C){ const rx=r.x+r.w*0.04, sp=r.w*0.92, cr=Math.min(r.h*0.62,2*st.S/(st.b*(1+st.lam))/(st.b/2)*sp), ry=r.y+r.h*0.34-cr*0.35, ct=cr*st.lam, sw=0.07*cr;
    const P=(y,x)=>[rx+y*sp,ry+y*sw+x*(cr+(ct-cr)*y)], quad=(a,b)=>{ g.beginPath(); g.moveTo(...P(a,0.15)); g.lineTo(...P(b,0.15)); g.lineTo(...P(b,0.6)); g.lineTo(...P(a,0.6)); g.closePath(); g.fill(); };
    g.fillStyle=mixC(C.panel,C.struct,0.3); g.strokeStyle=C.ink; g.lineWidth=1.4; g.beginPath(); g.moveTo(...P(0,0)); g.lineTo(...P(1,0)); g.lineTo(...P(1,1)); g.lineTo(...P(0,1)); g.closePath(); g.fill(); g.stroke();
    g.fillStyle=mixC(C.panel,C.fuel,0.28); quad(0,1); g.fillStyle=mixC(C.panel,C.fuel,0.8); quad(0,st.yt);
    lline(g,[P(0,0.15),P(1,0.15)],C.ink,1.2,[4,3]); lline(g,[P(0,0.6),P(1,0.6)],C.ink,1.2,[4,3]);
    ltx(g,"صاري أمامي",rx+sp,ry-10,{c:C.muted,s:10,a:"right",rtl:true}); lline(g,[P(0.72,0.15),[P(0.72,0)[0],ry-4]],C.muted,1); ltx(g,"صاري خلفي",rx+sp,P(1,1)[1]+12,{c:C.muted,s:10,a:"right",rtl:true}); lline(g,[P(0.72,0.6),[P(0.72,1)[0],P(0.72,1)[1]+7]],C.muted,1);
    const y=r.y+r.h*0.78; g.fillStyle=mixC(C.panel,C.fuel,0.8); g.fillRect(rx+sp-12,y-6,12,12); ltx(g,"خزانا السيسنا: 56 gal",rx+sp-18,y,{s:11,a:"right",rtl:true});
    g.fillStyle=mixC(C.panel,C.fuel,0.28); g.fillRect(rx+sp-12,y+14,12,12); ltx(g,"الصندوق كله ≈ "+nf(st.V*264.172,0)+" gal",rx+sp-18,y+20,{s:11,a:"right",rtl:true}); },
  plot(st){ return {x:[0.08,0.18],y:[0,st.fn(0.18)*1.15],xt:[0.08,0.12,0.16],xf:v=>nf(v*100,0)+"%",xl:"t/c (الجذر)",yl:"m³",curves:[{f:st.fn,c:"fuel"}],hl:[{y:0.212,c:"ctrl",t:"56 gal"}],dots:[{x:st.tcr,y:st.V},{x:0.081,y:st.fn(0.18)*1.02,r:0.01,t:nf(st.V,2)+" m³"}]}; },
  ro(st){ return [["حجم الصندوق (الجناحان)",nf(st.V,2)+" m³ ("+nf(st.V*264.172,0)+" gal)"],["وقود يملأ الصندوق (0.72 kg/L)",nf(st.m,0)+" kg"],["خزانا السيسنا الحقيقيان","0.21 m³ (56 gal)"],["حصتهما من الصندوق",nf(st.sh*100,0)+"%"],["نسبة الباع",nf(st.AR,2)]]; },
  eq:["V ≈ 0.54 (S²/b) (t/c)_r · (1 + λ√τ + λ²τ) / (1 + λ)²","τ = (t/c)_tip / (t/c)_root ، λ = c_tip / c_root"],
  note:["المعادلة تقديرية وتحسب الصندوق كله من الجذر إلى الطرف. الخزان الحقيقي يأخذ الجزء الداخلي فقط. الجزء الغامق بالرسم يبين حصة 56 غالوناً من الحجم، لا حدود الخزان الدقيقة. ونسبة السماكة 12% للسيسنا مأخوذة من عائلة مقطع الجناح، مو رقم مكتوب بالدليل.","كل خزان بالسيسنا 28 غالوناً، والصالح للاستعمال من الاثنين 53 غالوناً. والجناح فوق الجسم، فينزل الوقود إلى صمام الاختيار بالجاذبية.","ليش ما يملؤون الصندوق كله؟ لأن وزن الوقود يأكل من الحمولة: 53 غالوناً تزن حوالي 318 رطلاً، وهي أكثر من ثلث الحمل المفيد (895 رطلاً)."],
  quiz:[{q:"مضاعفة مساحة الجناح مع ثبات الباع تجعل حجم الوقود:",o:["يتضاعف","يزيد أربع مرات","لا يتغير"],a:1,why:"V ∝ S²/b."},
        {q:"لماذا يوضع الوقود في الأجنحة؟",o:["لأنها أكبر مكان فارغ ووزنه يخفف انحناء الجناح","لأنها أبرد","لأنها أقرب للمحرك فقط"],a:0,why:"وزن الوقود في الجناح يقابل الرفع فيقل عزم الجذر."}],
  show:{ar:"اعرض خزان الوقود",c7:["fuel_tank"]},
  ref:"الموضوع المقابل: تخطيط الجناح وحجم الوقود (Wing Fuel Volume)."
});
const CABCFG={4:"2-2",5:"2-3",6:"3-3",7:"2-3-2",8:"2-4-2",9:"3-3-3",10:"3-4-3"};
LK("rds",{
  ar:"مقطع المقصورة: المقاعد في الصف وقطر الجسم", en:"Cabin cross-section: seats abreast and fuselage diameter",
  alt:"مقطع عرضي لجسم طائرة دائري فيه مقاعد وممرات وخزائن علوية وتحتها عنبر الشحن، ومنحنى القطر مع عدد المقاعد في الصف",
  intro:["قطر الجسم يبدأ من الداخل: عدد المقاعد في الصف وعرض كل مقعد والممرات ومساند الأذرع. ستة مقاعد مع ممر واحد تعطي جسماً بقطر قرابة 3.8 م، وعشرة مع ممرين تعطي أكثر من 6 م.",
         "الجسم الأعرض يحمل ركاباً أكثر بطول أقل، لكن سحبه ووزنه أكبر لكل راكب إذا لم يمتلئ. ولهذا تختار الشركة المصنعة القطر بعناية لأنه يبقى ثابتاً لعشرات السنين."],
  ctl:[{k:"n",ar:"المقاعد في الصف",min:4,max:10,step:1,v:6,f:v=>nf(v,0)+" ("+CABCFG[v]+")"},{k:"ws",ar:"عرض المقعد",min:0.42,max:0.52,step:0.005,v:0.44,f:v=>nf(v*100,1)+" cm"}],
  calc(st){ st.aisles=st.n<=6?1:2; const blocks=st.aisles+1; st.W=st.n*st.ws+(st.n+blocks)*0.05+st.aisles*0.5+0.1; st.D=st.W+0.22; st.A=Math.PI*st.D*st.D/4;
    st.fn=n=>{ const a=n<=6?1:2; return n*st.ws+(n+a+1)*0.05+a*0.5+0.32; }; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.5, R=Math.min(r.w,r.h)*0.45, s=2*R/st.D, fy=cy+R*0.22;
    g.fillStyle=mixC(C.panel,C.struct,0.2); g.strokeStyle=C.ink; g.lineWidth=3; g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.fill(); g.stroke();
    g.fillStyle=mixC(C.panel,C.gear,0.25); g.beginPath(); g.arc(cx,cy,R-2,0.25*Math.PI,0.75*Math.PI); g.closePath(); g.fill(); ltx(g,"عنبر الشحن",cx,cy+R*0.72,{s:10,rtl:true});
    lline(g,[[cx-R*0.97,fy],[cx+R*0.97,fy]],C.ink,2);
    const grp=CABCFG[st.n].split("-").map(Number); let x=cx-(st.W-0.1)/2*s; grp.forEach((k,gi)=>{ for(let i=0;i<k;i++){ x+=0.05*s; kBox(g,x,fy-0.45*s,st.ws*s,0.45*s,mixC(C.panel,C.hyd,0.55),C,""); ldot(g,x+st.ws*s/2,fy-0.9*s,0.12*s,mixC(C.panel,C.ink,0.5)); x+=st.ws*s; } x+=0.05*s; if(gi<grp.length-1) x+=0.5*s; });
    [-1,1].forEach(sg=>{ g.fillStyle=mixC(C.panel,C.ink,0.15); g.fillRect(cx+sg*R*0.55-(sg<0?R*0.3:0),cy-R*0.62,R*0.3,R*0.2); });
    ltx(g,"Ø "+nf(st.D,2)+" m",cx,cy-R-10,{s:13,w:600,m:true}); },
  plot(st){ return {x:[4,10],y:[2.5,7],xt:[4,5,6,7,8,9,10],xl:"مقاعد في الصف",yl:"القطر m",lines:[{pts:[4,5,6,7,8,9,10].map(n=>[n,st.fn(n)]),c:"hyd"}],dots:[{x:6,y:3.76,c:"muted",r:4,t:"737"},{x:9,y:5.96,c:"muted",r:4,t:"A350"},{x:10,y:6.2,c:"muted",r:4,t:"777"},{x:st.n,y:st.D}]}; },
  ro(st){ return [["الترتيب",CABCFG[st.n]+" ("+st.aisles+(st.aisles>1?" ممران)":" ممر)")],["عرض المقصورة",nf(st.W,2)+" m"],["القطر الخارجي",nf(st.D,2)+" m"],["مساحة المقطع",nf(st.A,1)+" m²"]]; },
  eq:["عرض المقصورة = n·w_seat + (n + كتل المقاعد)·w_arm + ممرات·w_aisle + فراغ","القطر الخارجي ≈ عرض المقصورة + 0.22 m (الجلد والإطارات والعزل)"],
  note:["الأرقام تقريبية: مسند ذراع 5 سم، ممر 50 سم، و22 سم للهيكل والعزل.","A380 يستخدم جسماً بيضاوياً بطابقين: 10 مقاعد في الأسفل و8 في الأعلى."],
  quiz:[{q:"لماذا تستخدم الطائرات العريضة ممرين؟",o:["لأن قواعد الإخلاء والراحة تمنع أكثر من 3 مقاعد بين الراكب والممر","لتقليل الوزن","للتوازن فقط"],a:0,why:"مع أكثر من 6 مقاعد يحتاج الراكب ممراً قريباً."},
        {q:"زيادة عرض المقعد 2.5 سم في صف من 10 مقاعد تزيد القطر بحوالي:",o:["2.5 سم","25 سم","2.5 م"],a:1,why:"10 × 2.5 سم = 25 سم."}],
  show:{ar:"اعرض منتصف الجسم",fn:()=>lrnSel("fuse_mid")},
  ref:"الموضوع المقابل: تصميم الجسم وترتيب المقصورة (Fuselage and Cabin Layout)."
});
/* the ICAO code letter by wing span (Annex 14, aerodrome reference code): from the first number up to, but not including, the second one */
const ICAO=[["A",0,15],["B",15,24],["C",24,36],["D",36,52],["E",52,65],["F",65,80]];
LK("rds",{
  ar:"رمز المطار الدولي والباع", en:"ICAO aerodrome code letter and wingspan",
  alt:"ثلاثة مواقف بعروض مختلفة حسب رمز الحرف وفيها طائرة بشكل السيسنا بحجم الباع المختار، ومنحنى السحب المستحث مع الباع",
  intro:["الباع الأكبر يقلل السحب المستحث ويوفر الوقود، لكن المطارات تصمم ممراتها ومواقفها حسب رمز يعتمد على الباع: الرمز A للباع الأقل من 15 م، وB من 15 إلى أقل من 24 م، وC من 24 إلى أقل من 36 م، وبعدها D وE وF للطائرات الأكبر.",
         "السيسنا 172S باعها 11 م، يعني ضمن الرمز A، فتكفيها أصغر المواقف والممرات. ولو زاد المصمم الباع كثيراً يقل السحب المستحث، لكن الطائرة تنتقل إلى رمز أكبر ولا تدخل المواقف الصغيرة. لذلك يحاول المصممون أن يبقوا تحت حد الرمز."],
  ctl:[{k:"b",ar:"الباع",min:8,max:40,step:0.1,v:11,f:v=>nf(v,1)+" m"}],
  pre:[{ar:"السيسنا 172S",set:{b:11}},{ar:"تحت حد الرمز A مباشرة",set:{b:14.9}},{ar:"ضعف باع السيسنا",set:{b:22}},{ar:"تحت حد الرمز C مباشرة",set:{b:35.9}}],
  calc(st){ const c=ICAO.find(q=>st.b<q[2]); st.code=c[0]; st.lo=c[1]; st.lim=c[2]; st.di=Math.pow(LCS.b/st.b,2); },
  scene(g,r,st,C){ const s=r.w*0.98/40, cx=r.x+r.w*0.5, y0=r.y+r.h*0.04, yb=r.y+r.h*0.82; [["C",36],["B",24],["A",15]].forEach(([k,w],i)=>{ const on=k===st.code, yy=y0+i*r.h*0.13; g.strokeStyle=on?C.ctrl:C.muted; g.lineWidth=on?2.2:1; g.setLineDash([5,4]); g.strokeRect(cx-w/2*s,yy,w*s,yb-yy); g.setLineDash([]); ltx(g,k+" < "+w+" m",cx,yy+r.h*0.065,{c:on?C.ctrl:C.muted,s:11,w:on?600:400,m:true}); });
    rdsTop(g,cx,r.y+r.h*0.56,s,C,{b:st.b});
    lline(g,[[cx-st.b/2*s,yb+9],[cx+st.b/2*s,yb+9]],C.power,2.5); [-1,1].forEach(q=>lline(g,[[cx+q*st.b/2*s,yb+5],[cx+q*st.b/2*s,yb+13]],C.power,2)); ltx(g,"الباع "+nf(st.b,1)+" m",cx,r.y+r.h*0.95,{c:C.power,s:12,w:600,rtl:true}); },
  plot(st){ return {x:[8,40],y:[0,2],xt:[10,20,30],yt:[0,0.5,1,1.5,2],yf:v=>nf(v,1),xl:"الباع m",yl:"D_i ÷ D_i (11 m)",curves:[{f:b=>Math.pow(LCS.b/b,2),c:"hyd"}],band:ICAO.filter(q=>q[1]<40).map((q,i)=>({x0:Math.max(8,q[1]),x1:Math.min(40,q[2]),c:i%2?"ctrl":"fuel",a:0.1})),dots:[...[["A",8.6],["B",16.6],["C",33],["D",40.4]].map(q=>({x:q[1],y:1.8,r:0.01,c:"muted",t:q[0]})),{x:st.b,y:st.di}]}; },
  ro(st){ return [["حرف الرمز المرجعي (حسب الباع)",st.code],["مجال الباع لهذا الرمز",st.lo?nf(st.lo,0)+" – < "+nf(st.lim,0)+" m":"< "+nf(st.lim,0)+" m"],["السحب المستحث مقارنة بباع 11 م (نفس الرفع)",nf(st.di*100,0)+"%"]]; },
  eq:["D_i = L² / (π q b² e)","لنفس الرفع: D_i ∝ 1/b²"],
  note:["المقارنة هنا بنفس الوزن والسرعة لتوضيح أثر الباع وحده.","بالواقع الباع الأطول له ثمن ثانٍ: جناح أثقل، ومكان أكبر بالهنجر. لهذا الطائرات الصغيرة لا تطوّل أجنحتها بلا حساب.","الرمز فكرته بسيطة: المطارات اللي تتبع معايير الإيكاو تستعمل نفس الحروف، فيساعدك الحرف تعرف إذا كان الممر والموقف مناسبين لباع طائرتك. ومطارات أمريكا تستعمل نظاماً مشابهاً بأرقام بدل الحروف (Airplane Design Group). لكن الطيار يبقى ينتبه لأطراف جناحه بنفسه."],
  quiz:[{q:"زيادة الباع 10% (بنفس الرفع) تقلل السحب المستحث بحوالي:",o:["10%","17%","50%"],a:1,why:"1/1.1² ≈ 0.83."},
        {q:"لماذا تكفي السيسنا 172S أصغر المواقف والممرات؟",o:["لأن باعها 11 م، أقل من حد الرمز A وهو 15 م","لأن وزنها قليل","لأن سرعتها قليلة"],a:0,why:"حرف الرمز يعتمد على الباع، لا على الوزن أو السرعة. وباع السيسنا أقل من حد أصغر رمز بحوالي 4 أمتار."}],
  show:{ar:"اعرض طرف الجناح",c7:["wingtip","wing"]},
  ref:"الموضوع المقابل: قيود المطارات على الأبعاد (Airport Compatibility)."
});
const OEIREQ={2:0.024,3:0.027,4:0.030};
LK("rds",{
  ar:"الصعود بمحرك معطل: ميل المقطع الثاني", en:"One-engine-inoperative climb gradient",
  alt:"طائرة تصعد بزاوية صغيرة وأحد محركاتها معطل، ومنحنيات ميل الصعود مع نسبة الدفع إلى الوزن لطائرات بمحركين وثلاثة وأربعة",
  intro:["القواعد تشترط أن تصعد الطائرة بعد الإقلاع حتى لو تعطل أحد محركاتها: ميل لا يقل عن 2.4% لذات المحركين، و2.7% لثلاثة، و3% لأربعة. وهذا الشرط غالباً هو الذي يحدد حجم المحركات.",
         "عند تعطل محرك في طائرة بمحركين يضيع نصف الدفع، أما في ذات الأربعة فالربع فقط. لهذا تحتاج الطائرة ذات المحركين نسبة دفع إلى وزن أعلى، وتكون أقوى بكثير من حاجتها في الطيران العادي."],
  ctl:[{k:"tw",ar:"الدفع ÷ الوزن (كل المحركات)",min:0.18,max:0.45,step:0.005,v:0.3,f:v=>nf(v,3)},{k:"LD",ar:"L/D عند V2",min:8,max:14,step:0.1,v:10,f:v=>nf(v,1)}],
  pre:[{ar:"محركان",set:{N:2}},{ar:"ثلاثة",set:{N:3}},{ar:"أربعة",set:{N:4}}],
  init(st){ st.N=2; },
  calc(st){ const N=st.N||2; st.gam=st.tw*(N-1)/N-1/st.LD; st.req=OEIREQ[N]; st.twmin=(st.req+1/st.LD)*N/(N-1); st.ok=st.gam>=st.req; },
  scene(g,r,st,C){ const a=Math.atan(clamp(st.gam,-0.05,0.15))*4, x0=r.x+r.w*0.08, y0=r.y+r.h*0.8; lline(g,[[x0,y0],[r.x+r.w*0.95,y0]],C.line,2);
    lline(g,[[x0,y0],[x0+r.w*0.85,y0-Math.tan(a)*r.w*0.85]],st.ok?C.ctrl:C.power,2,[6,4]); const px=x0+r.w*0.5, py=y0-Math.tan(a)*r.w*0.5-10;
    lplane(g,px,py,Math.min(r.w*0.45,140),a/D2R,C,{flip:true});
    const N=st.N||2; for(let i=0;i<N;i++){ const ex=r.x+r.w*0.3+i*r.w*0.12, ey=r.y+r.h*0.14; g.fillStyle=i===0?mixC(C.panel,C.power,0.5):mixC(C.panel,C.ctrl,0.5); g.beginPath(); g.ellipse(ex,ey,r.w*0.045,r.h*0.05,0,0,Math.PI*2); g.fill(); if(i===0){ lline(g,[[ex-8,ey-8],[ex+8,ey+8]],C.power,2.5); lline(g,[[ex-8,ey+8],[ex+8,ey-8]],C.power,2.5); } }
    ltx(g,"ميل "+nf(st.gam*100,2)+"% (المطلوب "+nf(st.req*100,1)+"%)",r.x+r.w*0.5,r.y+r.h*0.95,{s:12,w:600,c:st.ok?C.ctrl:C.power,rtl:true}); },
  plot(st){ const ln=N=>({f:t=>100*(t*(N-1)/N-1/st.LD),c:N===2?"power":N===3?"fuel":"ctrl",dash:N===(st.N||2)?null:[4,3]}); return {x:[0.18,0.45],y:[-6,25],xl:"T/W",yl:"ميل الصعود %",curves:[ln(2),ln(3),ln(4)],hl:[{y:st.req*100,t:"الحد",c:"muted"}],dots:[{x:st.tw,y:st.gam*100}],leg:[{c:"power",t:"2"},{c:"fuel",t:"3"},{c:"ctrl",t:"4"}]}; },
  ro(st){ return [["ميل الصعود بمحرك معطل",nf(st.gam*100,2)+"%"],["الحد المطلوب",nf(st.req*100,1)+"%"],["أقل T/W مطلوب",nf(st.twmin,3)],["الحالة",st.ok?"يحقق الشرط ✓":"لا يحقق ✗"]]; },
  eq:["γ = (T_OEI − D) / W = (T/W)·(N−1)/N − 1/(L/D)","T/W المطلوب = (γ_req + 1/(L/D)) · N/(N−1)"],
  note:["الحساب بعد سحب العجلات وبالجنيحات في وضع الإقلاع، ويهمل سحب المحرك المعطل والانعراج.","لهذا تبدو الطائرات ذات المحركين «أقوى» على الإقلاع من ذات الأربعة."],
  quiz:[{q:"طائرة بمحركين تفقد محركاً، تفقد من دفعها:",o:["25%","50%","100%"],a:1,why:"يبقى محرك واحد من اثنين."},
        {q:"لماذا يكون الشرط أعلى لذات الأربعة (3%)؟",o:["لأن احتمال تعطل محرك أكبر مع محركات أكثر","لأنها أثقل","لا سبب"],a:0,why:"القواعد توازن الأمان الكلي مع عدد المحركات."}],
  show:{ar:"اعرض المحرك",fn:()=>lrnSel("engine")},
  ref:"الموضوع المقابل: متطلبات الصعود بمحرك معطل (OEI Climb Requirements)."
});
/* the Cessna's fuselage, measured on the manual's three-view (fuselage.side_profile, fuselage.plan_half_width; approximate): 7.6 m from the spinner's tip to the tail, 1.3 m
   equivalent diameter and 19 m2 wetted, the numbers of the drag build-up lesson (DBG). Between an ellipse and a box, as there, the same sections hold 4.6 m3.
   kv, ks: the volume and the wetted area of that shape as parts of a cylinder's, so 4.6 m3 at L/D 5.8 gives back 7.6 x 1.3 m and 19 m2. The air is
   that lesson's too: 61.2 m/s (119 kt true) at 1830 m (6000 ft) */
const RDSF={L:7.6,D:1.3,kv:0.456,ks:0.6137,V:61.2,h:1830};
LK("rds",{
  ar:"نسبة نحافة الجسم", en:"Fuselage fineness ratio",
  alt:"جسم السيسنا من الجنب يتغير بين قصير سميك وطويل نحيف بنفس الحجم، والخط المتقطع شكله الحقيقي، ومنحنى السحب مع نسبة النحافة",
  intro:["لنفس الحجم يمكن أن يكون الجسم قصيراً سميكاً أو طويلاً نحيفاً. القصير السميك سطحه أصغر لكن الهواء ينفصل خلفه فيزيد «سحب الشكل»، والطويل النحيف انسيابي لكن سطحه أكبر فيزيد الاحتكاك.",
         "بين الحالتين نسبة طول إلى قطر تعطي أقل سحب، وفي هذا النموذج تقع قرب 8.6. جسم السيسنا 172S طوله حوالي 7.6 متر وقطره المكافئ حوالي 1.3 متر، فنسبته حوالي 5.8. المصمم لا يختار النسبة من السحب وحده: المقصورة لازم تكفي شخصين جالسين جنب بعض، والجسم الأطول أثقل."],
  ctl:[{k:"V",ar:"حجم الجسم كله",min:3,max:10,step:0.1,v:4.6,f:v=>nf(v,1)+" m³"},{k:"fr",ar:"نسبة النحافة L/D",min:3,max:16,step:0.1,v:5.8,f:v=>nf(v,1)}],
  pre:[{ar:"جسم السيسنا 172S",set:{V:4.6,fr:5.8}},{ar:"أقل سحب لنفس الحجم",set:{V:4.6,fr:8.6}},{ar:"قصير سميك",set:{V:4.6,fr:3.5}},{ar:"طويل نحيف",set:{V:4.6,fr:14}}],
  calc(st){ const at=isa(RDSF.h), nu=at.mu/at.rho; st.fn=f=>{ const D=Math.pow(4*st.V/(RDSF.kv*Math.PI*f),1/3), L=f*D, Re=RDSF.V*L/nu, Cf=0.455/Math.pow(Math.log10(Re),2.58), FF=1+60/f**3+f/400, Sw=RDSF.ks*Math.PI*D*L; return {D,L,Sw,f:Cf*FF*Sw}; };
    const r=st.fn(st.fr); Object.assign(st,{D:r.D,L:r.L,Sw:r.Sw,fa:r.f}); let best=3,bv=1e9; for(let f=3;f<=16;f+=0.05){ const v=st.fn(f).f; if(v<bv){ bv=v; best=f; } } st.best=best; st.bv=bv;
    st.b0=best; st.b1=best; while(st.b0>3&&st.fn(st.b0).f<bv*1.02) st.b0-=0.05; while(st.b1<16&&st.fn(st.b1).f<bv*1.02) st.b1+=0.05; },
  scene(g,r,st,C){ /* the Cessna's side view (LC_SIDE, 0.1-7.7 m behind the spinner's tip, the middle 1.2 m up) stretched to L and D; dashed: as it is, to the same scale */
    const Lm=Math.max(st.L,RDSF.L), sc=Math.min(r.w*0.9/Lm,r.h*0.36/(1.46*Math.max(st.D,RDSF.D)/RDSF.D)), x0=r.x+r.w*0.5-Lm*sc/2, cy=r.y+r.h*0.42, S0=[[0.1,1.37,1.37],[0.3,1.5,1.24]].concat(LC_SIDE);
    const out=(L,D)=>{ const X=x=>x0+(x-0.1)/RDSF.L*L*sc, Y=h=>cy-(h-1.2)*D/RDSF.D*sc; return S0.map(p=>[X(p[0]),Y(p[1])]).concat(S0.slice().reverse().map(p=>[X(p[0]),Y(p[2])])); };
    const P=out(st.L,st.D), n=S0.length; g.fillStyle=mixC(C.panel,C.struct,0.35); g.strokeStyle=C.ink; g.lineWidth=1.5; g.lineJoin="round"; g.beginPath(); P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.fill(); g.stroke();
    const G=out(RDSF.L,RDSF.D); lline(g,G.concat([G[0]]),C.accent,1.2,[4,3]);
    /* air along the back: it breaks up behind a short fat body (the 60/f^3 of the form factor) */
    const top=u=>{ const x=x0+u*st.L*sc; for(let i=1;i<n;i++) if(x<=P[i][0]) return lerp(P[i-1][1],P[i][1],(x-P[i-1][0])/Math.max(P[i][0]-P[i-1][0],1e-6)); return P[n-1][1]; };
    for(let i=0;i<16;i++){ const u=(i/16+st.t*0.12)%1, w=Math.max(0,(u-0.6)/0.4)*Math.min(1,60/st.fr**3/1.4)*st.D*sc*0.22; ldot(g,x0+u*st.L*sc,top(u)-6-w*(1+Math.sin(st.t*8+i*2.3)),1.7,C.hyd,0.85); }
    const yb=cy+1.46*Math.max(st.D,RDSF.D)/RDSF.D*sc*0.5+16, xe=x0+st.L*sc; lline(g,[[x0,yb],[xe,yb]],C.muted,1.2); [x0,xe].forEach(x=>lline(g,[[x,yb-4],[x,yb+4]],C.muted,1.2));
    ltx(g,"L = "+nf(st.L,1)+" m",r.x+r.w*0.5,yb+13,{s:11,m:true}); ltx(g,"D = "+nf(st.D,2)+" m",r.x+r.w*0.5,r.y+r.h*0.08,{s:11,m:true}); ltx(g,"الخط المتقطع: جسم السيسنا الحقيقي",r.x+r.w*0.5,r.y+r.h*0.94,{c:C.accent,s:9,rtl:true}); },
  plot(st){ return {x:[3,16],y:[0,st.fn(3).f*1.15],xl:"L/D",yl:"مساحة السحب m²",curves:[{f:f=>st.fn(f).f,c:"hyd"}],band:[{x0:st.b0,x1:st.b1,c:"ctrl",a:0.12}],dots:[{x:st.best,y:st.bv,c:"ctrl",t:"الأقل"},{x:st.fr,y:st.fa}]}; },
  ro(st){ return [["الطول × القطر",nf(st.L,1)+" × "+nf(st.D,2)+" m"],["مساحة السطح المبلل",nf(st.Sw,1)+" m²"],["مساحة السحب f = C_f·FF·S_wet",nf(st.fa,3)+" m²"],["أقل سحب عند L/D ≈",nf(st.best,1)],["زيادة السحب عن الأقل",nf((st.fa/st.bv-1)*100,0)+"%"]]; },
  eq:["FF = 1 + 60/f³ + f/400 (معامل الشكل)","C_f ≈ 0.455 / (log₁₀Re)^2.58","مساحة السحب = C_f · FF · S_wet"],
  note:["الحساب للاحتكاك والشكل فقط، بسرعة حقيقية 119 عقدة على 6,000 قدم. لا يدخل فيه ذراع الذيل: الجسم الأطول يبعد الذيل فيكفي ذيل أصغر. ولا الوزن: الجسم الأطول والأنحف يحتاج هيكلاً أثقل.","المنطقة المظللة هي النسب اللي سحبها لا يزيد على الأقل بأكثر من 2%، من حوالي 7 إلى 11. المنحنى مسطح هناك، فعند المصمم حرية بالاختيار.","سحب جسم السيسنا بهذا النموذج أكثر من الأقل بحوالي 8%. ومساحة سحبه 0.064 متر مربع، يعني حوالي 40 وحدة سحب إذا قسمناها على مساحة الجناح، نفس رقم درس السحب الطفيلي.","الأبعاد مقاسة من رسم الطائرة بدليلها فهي تقريبية، والحجم محسوب منها. القطر المكافئ هو قطر دائرة مساحتها قريبة من مساحة أكبر مقطع بالجسم. الطول الكلي المذكور بالدليل 8.28 متر، لأنه يشمل الذيل."],
  quiz:[{q:"الجسم الطويل جداً (L/D = 16) سحبه أكبر لأن:",o:["سطحه المبلل أكبر فيزيد الاحتكاك","الهواء ينفصل خلفه","وزنه أقل"],a:0,why:"لنفس الحجم يزيد الطول مساحة السطح، والاحتكاك يتناسب معها."},
        {q:"الجسم القصير جداً سيئ لأن:",o:["معامل شكله كبير (انفصال)","سطحه كبير","ثقيل"],a:0,why:"FF = 1 + 60/f³ يكبر بسرعة عندما تقل f."}],
  show:{ar:"اعرض جسم الطائرة",c7:["fuselage"]},
  ref:"الموضوع المقابل: تقدير السحب وشكل الجسم (Fuselage Fineness Ratio)."
});
const flapTau=E=>{ const th=Math.acos(clamp(2*E-1,-1,1)); return 1-(th-Math.sin(th))/Math.PI; };
/* the Cessna's wing and ailerons. 11 m and 16.17 m2 (LCS), taper 0.69 as in the wing geometry lesson; the ailerons from 2.60 to 5.25 m of the 5.5 m half span and 0.29 m wide,
   measured on the manual's three-view (aileron.span_y, aileron.chord; approximate): 47 to 95 %, about a fifth of the chord. a = 5.0 per radian: 2π·AR/(AR + 2) for AR 7.5.
   eff: the thin-aerofoil effectiveness is cut to 0.8, the assumption of the site's flight simulator (fdm.ctl_eff). Full aileron, 17.5 degrees as the mean of about 20 up and
   15 down (surf.aileron_deg, an estimate), gives 76 degrees per second here at 100 kt and 53 at 70; the simulator gives 78 at 101 kt and 53 at 71. The manual prints no roll rate.
   va: 105 KIAS at 2550 lb (spd.va_2550) = 102 KCAS by asi.cal_flaps0, the true airspeed at sea level. The outline of the wing: wing.*, flap.span_y, flap.chord */
const RDSA={lam:0.69,a:5,eff:0.8,va:102};
LK("rds",{
  ar:"تحجيم الجنيحات ومعدل الالتفاف", en:"Aileron sizing and roll rate",
  alt:"السيسنا من الخلف تلتف وجنيحاها يتحركان، ومنظر علوي لنصف جناحها مع موضع الجنيح مظلل، ومنحنى معدل الالتفاف مع زاوية الجنيح",
  intro:["الجنيح يغيّر الرفع قرب طرف الجناح فيولّد عزم التفاف. كلما كان أبعد عن الجسم وأعرض كان عزمه أكبر. لكن الطائرة عندما تلتف يقاومها الجناح نفسه: الجناح النازل يرى زاوية هجوم أكبر فيزيد رفعه.",
         "يتوازن العزمان بسرعة فتصل الطائرة إلى معدل التفاف ثابت. بالسيسنا 172S ياخذ الجنيح الجزء الخارجي من الجناح، والقلاب الجزء الداخلي. المصمم يختار طول الجنيح ووتره حتى يكفي المعدل للسيطرة على الطائرة حتى بسرعة الاقتراب القليلة، بلا ما ياخذ مكان القلاب."],
  ctl:[{k:"y1",ar:"بداية الجنيح (من نصف الباع)",min:40,max:85,step:1,v:47,f:v=>nf(v,0)+"%"},{k:"y2",ar:"نهاية الجنيح",min:60,max:100,step:1,v:95,f:v=>nf(v,0)+"%"},{k:"cf",ar:"وتر الجنيح ÷ وتر الجناح",min:0.15,max:0.35,step:0.01,v:0.21,f:v=>nf(v*100,0)+"%"},{k:"da",ar:"زاوية الجنيح",min:0,max:20,step:0.5,v:10,f:v=>nf(v,1)+"°"},{k:"V",ar:"السرعة الحقيقية عند سطح البحر",min:55,max:130,step:5,v:100,f:v=>nf(v,0)+" kt"}],
  pre:[{ar:"السيسنا بسرعة 100 عقدة",set:{y1:47,y2:95,cf:0.21,da:10,V:100}},{ar:"نفس الزاوية بسرعة الاقتراب 65",set:{y1:47,y2:95,cf:0.21,da:10,V:65}},{ar:"الجنيح لآخره تقريباً",set:{y1:47,y2:95,cf:0.21,da:17.5,V:100}},{ar:"جنيح أقصر: نصف الطول",set:{y1:71,y2:95,cf:0.21,da:10,V:100}}],
  calc(st){ const b=LCS.b, S=LCS.S, lam=RDSA.lam, a=RDSA.a, cr=2*S/(b*(1+lam)), h=b/2, y1=h*st.y1/100, y2=h*Math.max(st.y2,st.y1+5)/100, I=y=>cr*(y*y/2-(1-lam)*y**3/(3*h));
    st.tau=RDSA.eff*flapTau(st.cf); st.cld=2*a*st.tau/(S*b)*(I(y2)-I(y1)); st.clp=-(a/12)*(1+3*lam)/(1+lam); st.p=-(st.cld/st.clp)*st.da*D2R*2*(st.V/KT)/b; st.pd=st.p/D2R; st.t30=st.pd>0.1?30/st.pd:Infinity; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.27, w=Math.max(st.pd,0.5)/30, ph=30*D2R*Math.sin(st.t*w), q=Math.cos(st.t*w), sp=Math.min(r.w*0.46,r.h*0.62), a1=st.y1/100, a2=Math.max(st.y2,st.y1+5)/100;
    /* from behind: the aileron angle follows the roll rate; rolling to the right the right one goes up and the left one down */
    mofRear(g,cx,cy,sp,ph,C); g.save(); g.translate(cx,cy); g.rotate(ph); g.fillStyle=C.power; [1,-1].forEach(s=>{ const e=-s*q*st.da/20*sp*0.11; g.beginPath(); g.rect(Math.min(s*a1,s*a2)*sp,Math.min(0,e),(a2-a1)*sp,Math.abs(e)); g.fill(); lline(g,[[s*a1*sp,0],[s*a2*sp,0]],C.power,4); }); g.restore();
    ltx(g,"من الخلف",r.x+4,r.y+6,{c:C.muted,s:10,a:"left",rtl:true}); if(st.V>RDSA.va) ltx(g,"أسرع من V_A: لا تحرّكه لآخره",r.x+r.w*0.5,r.y+r.h*0.51,{c:C.power,s:10,w:600,rtl:true,bg:C.panel});
    /* half the wing from above, metres: y from the centre line, x behind the spinner's tip */
    const k=Math.min(r.w*0.96/5.5,r.h*0.3/1.63), x0=r.x+r.w*0.5-2.75*k, ry=r.y+r.h*0.6, X=y=>x0+y*k, Z=x=>ry+(x-2)*k, te=y=>y<=2.6?3.63:3.63-0.39*(y-2.6)/2.68, le=y=>y<=2.6?2:2+0.11*(y-2.6)/2.68;
    const area=(P,f,s)=>{ g.beginPath(); P.forEach((p,i)=>i?g.lineTo(X(p[0]),Z(p[1])):g.moveTo(X(p[0]),Z(p[1]))); g.closePath(); if(f){ g.fillStyle=f; g.fill(); } if(s){ g.strokeStyle=s; g.lineWidth=1.2; g.stroke(); } };
    area([[0,2],[2.6,2],[5.28,2.11],[5.44,2.25],[5.44,3.2],[5.28,3.24],[2.6,3.63],[0,3.63]],mixC(C.panel,C.struct,0.3),C.ink); g.save(); g.setLineDash([3,3]); area([[0.56,3.24],[2.58,3.24],[2.58,3.62],[0.56,3.62]],null,C.muted); g.restore();
    const n=12, U=[], D=[]; for(let i=0;i<=n;i++){ const y=Math.min(5.44,5.5*(a1+(a2-a1)*i/n)), t=te(Math.min(y,5.28)), c=t-le(Math.min(y,5.28)); U.push([y,t-st.cf*c]); D.unshift([y,t]); } area(U.concat(D),mixC(C.panel,C.power,0.6));
    ltx(g,"الجنيح",X(Math.min(5.5*(a1+a2)/2,4.9)),Z(3.63)+11,{c:C.power,s:10,rtl:true}); ltx(g,"القلاب",X(1.1),Z(3.63)+11,{c:C.muted,s:10,rtl:true}); ltx(g,"نصف الجناح من فوق",r.x+r.w*0.5,r.y+r.h*0.97,{c:C.muted,s:10,rtl:true}); },
  plot(st){ const k=st.pd/Math.max(st.da,0.01); return {x:[0,20],y:[0,Math.max(40,k*20*1.1)],xl:"δa (°)",yl:"°/s",curves:[{f:d=>k*d,c:"hyd"}],dots:[{x:st.da,y:st.pd,t:nf(st.pd,0)+"°/s"}]}; },
  ro(st){ return [["فعالية الجنيح τ",nf(st.tau,3)],["C_lδa",nf(st.cld,4)+" /rad"],["C_lp (تخميد الالتفاف)",nf(st.clp,3)+" /rad"],["معدل الالتفاف (تقديري)",nf(st.pd,0)+" °/s"],["زمن 30° بهذا المعدل",isFinite(st.t30)?nf(st.t30,1)+" s":"—"]]; },
  eq:["C_lδa = (2 C_Lα τ / S b) ∫ c(y) y dy","C_lp ≈ −(C_Lα/12)(1 + 3λ)/(1 + λ)","p = −(C_lδa / C_lp) · δa · (2V/b)"],
  note:["الجناح بأبعاد السيسنا 172S: جنيحها من حوالي 47% إلى 95% من نصف الباع، وعرضه حوالي خُمس الوتر (قياس تقريبي من رسم الدليل). المختبر يقرّب شكل الجناح بخط مستقيم واحد من الجذر للطرف، والتكامل بأول معادلة على طول الجنيح فقط.","معدل الالتفاف هنا تقديري، والدليل ما يذكر له رقماً. فرضنا أن فعالية الجنيح 80% من النظرية، نفس فرض محاكي الطيران بالموقع. والزمن هنا بلا وقت التسارع القصير بالبداية.","سرعة المناورة V_A بالسيسنا 105 عقد مؤشرة عند 2,550 رطلاً، و90 عند 1,900. فوقها لا تحرّك الجنيح لآخره، لأن حمل الهواء عليه وعلى الجناح يكبر.","الجنيح الصاعد بالسيسنا يتحرك أكثر من النازل، تقريباً 20° مقابل 15°. هذا يقلل سحب الجناح الصاعد مقارنة بالنازل، فيقل ميل الأنف للدوران عكس جهة الالتفاف (adverse yaw). الزاوية بالمختبر متوسط الاثنين.","الحساب يهمل التواء الجناح. بالطائرات السريعة ذات الأجنحة المرنة قد يعكس هذا الالتواء فعل الجنيح (aileron reversal)."],
  quiz:[{q:"لماذا تُوضع الجنيحات قرب أطراف الجناح؟",o:["لأن ذراع العزم أطول","لأن الهواء أسرع هناك","لتقليل الوزن"],a:0,why:"العزم = القوة × البعد عن المحور."},
        {q:"ضعف السرعة مع نفس زاوية الجنيح يجعل معدل الالتفاف:",o:["نصفاً","ضعفاً","كما هو"],a:1,why:"p ∝ V في هذا النموذج."}],
  show:{ar:"اعرض الجنيح على الطائرة",c7:["aileron"]},
  ref:"الموضوع المقابل: تحجيم أسطح التحكم (Control Surface Sizing)."
});
