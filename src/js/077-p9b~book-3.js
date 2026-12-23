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
LK("rds",{
  ar:"نسبة نحافة الجسم", en:"Fuselage fineness ratio",
  alt:"شكل جسم يتغير بين قصير سميك وطويل نحيف بنفس الحجم، ومنحنى السحب مع نسبة النحافة",
  intro:["لنفس الحجم الداخلي يمكن أن يكون الجسم قصيراً سميكاً أو طويلاً نحيفاً. القصير السميك سطحه أصغر لكن الهواء ينفصل خلفه فيزيد «سحب الشكل»، والطويل النحيف انسيابي لكن سطحه أكبر فيزيد الاحتكاك.",
         "بين الحالتين نسبة طول إلى قطر تعطي أقل سحب، وفي هذا النموذج تقع قرب 8. طائرات الركاب تستخدم عادة 8 إلى 12 لأن الجسم الطويل يعطي أيضاً ذراعاً أطول للذيل فيصغر حجمه، وتتسع المقصورة لصفوف أكثر."],
  ctl:[{k:"V",ar:"الحجم الداخلي",min:50,max:1500,step:10,v:400,f:v=>nf(v,0)+" m³"},{k:"fr",ar:"نسبة النحافة L/D",min:3,max:16,step:0.1,v:10,f:v=>nf(v,1)}],
  calc(st){ const nu=3.9e-5, Vt=230; st.fn=f=>{ const D=Math.pow(4*st.V/(0.8*Math.PI*f),1/3), L=f*D, Re=Vt*L/nu, Cf=0.455/Math.pow(Math.log10(Re),2.58)/Math.pow(1+0.144*0.6,0.65), FF=1+60/f**3+f/400, Sw=Math.PI*D*L*0.82; return {D,L,Sw,f:Cf*FF*Sw}; };
    const r=st.fn(st.fr); Object.assign(st,{D:r.D,L:r.L,Sw:r.Sw,fa:r.f}); let best=3,bv=1e9; for(let f=3;f<=16;f+=0.05){ const v=st.fn(f).f; if(v<bv){ bv=v; best=f; } } st.best=best; st.bv=bv; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.48, sc=Math.min(r.w*0.9/st.L,r.h*0.6/st.D*0.5), L=st.L*sc, D=st.D*sc;
    g.fillStyle=mixC(C.panel,C.struct,0.35); g.strokeStyle=C.ink; g.lineWidth=1.5; g.beginPath(); g.moveTo(cx-L/2,cy); g.bezierCurveTo(cx-L/2,cy-D/2,cx-L/2+D*0.8,cy-D/2,cx-L/2+D*1.2,cy-D/2); g.lineTo(cx+L/2-D*1.8,cy-D/2); g.quadraticCurveTo(cx+L/2-D*0.4,cy-D/2,cx+L/2,cy-D*0.1); g.lineTo(cx+L/2,cy+D*0.05); g.quadraticCurveTo(cx+L/2-D*0.6,cy+D/2,cx+L/2-D*1.8,cy+D/2); g.lineTo(cx-L/2+D*1.2,cy+D/2); g.bezierCurveTo(cx-L/2+D*0.8,cy+D/2,cx-L/2,cy+D/2,cx-L/2,cy); g.fill(); g.stroke();
    ltx(g,"L = "+nf(st.L,1)+" m",cx,cy+D/2+16,{s:11,m:true}); ltx(g,"D = "+nf(st.D,2)+" m",cx-L/2-4,cy-D/2-10,{s:11,m:true,a:"left"}); },
  plot(st){ return {x:[3,16],y:[0,st.fn(3).f*1.3],xl:"L/D",yl:"مساحة السحب m²",curves:[{f:f=>st.fn(f).f,c:"hyd"}],band:[{x0:8,x1:12,c:"ctrl",a:0.12}],dots:[{x:st.best,y:st.bv,c:"ctrl",t:"أقل سحب"},{x:st.fr,y:st.fa}]}; },
  ro(st){ return [["الطول × القطر",nf(st.L,1)+" × "+nf(st.D,2)+" m"],["مساحة السطح المبلل",nf(st.Sw,0)+" m²"],["مساحة السحب f = C_f·FF·S_wet",nf(st.fa,3)+" m²"],["أقل سحب عند L/D ≈",nf(st.best,1)]]; },
  eq:["FF = 1 + 60/f³ + f/400 (معامل الشكل)","C_f ≈ 0.455 / (log₁₀Re)^2.58","مساحة السحب = C_f · FF · S_wet"],
  note:["الحساب للاحتكاك والشكل فقط عند ظروف الطيران، ولا يشمل الوزن وذراع الذيل اللذين يدفعان نحو النحافة.","المنطقة المظللة 8–12 هي المجال الشائع لطائرات الركاب."],
  quiz:[{q:"الجسم الطويل جداً (L/D = 16) سحبه أكبر لأن:",o:["سطحه المبلل أكبر فيزيد الاحتكاك","الهواء ينفصل خلفه","وزنه أقل"],a:0,why:"لنفس الحجم يزيد الطول مساحة السطح، والاحتكاك يتناسب معها."},
        {q:"الجسم القصير جداً سيئ لأن:",o:["معامل شكله كبير (انفصال)","سطحه كبير","ثقيل"],a:0,why:"FF = 1 + 60/f³ يكبر بسرعة عندما تقل f."}],
  show:{ar:"اعرض الجسم الأمامي",fn:()=>lrnSel("fuse_fwd")},
  ref:"الموضوع المقابل: تقدير السحب وشكل الجسم (Fuselage Fineness Ratio)."
});
const flapTau=E=>{ const th=Math.acos(clamp(2*E-1,-1,1)); return 1-(th-Math.sin(th))/Math.PI; };
LK("rds",{
  ar:"تحجيم الجنيحات ومعدل الالتفاف", en:"Aileron sizing and roll rate",
  alt:"منظر أمامي لطائرة تلتف ومنظر علوي لنصف جناح مع موضع الجنيح مظلل، ومنحنى معدل الالتفاف مع زاوية الجنيح",
  intro:["الجنيح يغيّر الرفع قرب طرف الجناح فيولّد عزم التفاف. كلما كان أبعد عن الجسم وأعرض كان عزمه أكبر. لكن الطائرة عندما تلتف يقاومها الجناح نفسه: الجناح النازل يرى زاوية هجوم أكبر فيرتفع.",
         "يتوازن العزمان بسرعة فتصل الطائرة إلى معدل التفاف ثابت. المصمم يختار طول الجنيح ووتره ليصل المعدل إلى المطلوب، مثل الوصول إلى ميل 30° في بضع ثوانٍ."],
  ctl:[{k:"y1",ar:"بداية الجنيح (من نصف الباع)",min:40,max:85,step:1,v:70,f:v=>nf(v,0)+"%"},{k:"y2",ar:"نهاية الجنيح",min:60,max:100,step:1,v:95,f:v=>nf(v,0)+"%"},{k:"cf",ar:"وتر الجنيح ÷ وتر الجناح",min:0.15,max:0.35,step:0.01,v:0.25,f:v=>nf(v*100,0)+"%"},{k:"da",ar:"زاوية الجنيح",min:0,max:20,step:0.5,v:15,f:v=>nf(v,1)+"°"},{k:"V",ar:"السرعة",min:100,max:300,step:5,v:160,f:v=>nf(v,0)+" kt"}],
  calc(st){ const b=34.3, S=124.6, lam=0.28, a=5.0, cr=2*S/(b*(1+lam)), h=b/2, y1=h*st.y1/100, y2=h*Math.max(st.y2,st.y1+5)/100, I=y=>cr*(y*y/2-(1-lam)*y**3/(3*h));
    st.tau=flapTau(st.cf); st.cld=2*a*st.tau/(S*b)*(I(y2)-I(y1)); st.clp=-(a/12)*(1+3*lam)/(1+lam); st.p=-(st.cld/st.clp)*st.da*D2R*2*(st.V/KT)/b; st.pd=st.p/D2R; st.t30=st.pd>0.1?30/st.pd:Infinity; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.3, ph=30*D2R*Math.sin(st.t*Math.max(st.pd,0.5)/30), sp=r.w*0.42;
    g.save(); g.translate(cx,cy); g.rotate(ph); g.strokeStyle=C.ink; g.lineWidth=3; lline(g,[[-sp,0],[sp,0]],mixC(C.panel,C.struct,0.7),5); g.fillStyle=mixC(C.panel,C.struct,0.6); g.beginPath(); g.arc(0,0,r.h*0.06,0,Math.PI*2); g.fill(); lline(g,[[0,-r.h*0.06],[0,-r.h*0.16]],mixC(C.panel,C.struct,0.8),3);
    lline(g,[[sp*st.y1/100,0],[sp*Math.max(st.y2,st.y1+5)/100,0]],C.power,6); g.restore(); ltx(g,"منظر أمامي",cx,r.y+10,{c:C.muted,s:10,rtl:true});
    const ry=r.y+r.h*0.62, rx=r.x+r.w*0.06, L=r.w*0.88, cR=r.h*0.26, P=(y,x)=>[rx+y*L,ry+y*cR*0.25+x*cR*(1-0.72*y)];
    g.fillStyle=mixC(C.panel,C.struct,0.3); g.beginPath(); g.moveTo(...P(0,0)); g.lineTo(...P(1,0)); g.lineTo(...P(1,1)); g.lineTo(...P(0,1)); g.closePath(); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.2; g.stroke();
    const a1=st.y1/100, a2=Math.max(st.y2,st.y1+5)/100; g.fillStyle=mixC(C.panel,C.power,0.6); g.beginPath(); g.moveTo(...P(a1,1-st.cf)); g.lineTo(...P(a2,1-st.cf)); g.lineTo(...P(a2,1)); g.lineTo(...P(a1,1)); g.closePath(); g.fill();
    ltx(g,"الجنيح",P((a1+a2)/2,1)[0],P((a1+a2)/2,1)[1]+12,{c:C.power,s:10,rtl:true}); },
  plot(st){ const k=st.pd/Math.max(st.da,0.01); return {x:[0,20],y:[0,Math.max(40,k*20*1.1)],xl:"δa (°)",yl:"°/s",curves:[{f:d=>k*d,c:"hyd"}],dots:[{x:st.da,y:st.pd,t:nf(st.pd,1)+"°/s"}]}; },
  ro(st){ return [["فعالية الجنيح τ",nf(st.tau,3)],["C_lδa",nf(st.cld,4)+" /rad"],["C_lp (تخميد الالتفاف)",nf(st.clp,3)+" /rad"],["معدل الالتفاف",nf(st.pd,1)+" °/s"],["زمن الوصول إلى 30°",isFinite(st.t30)?nf(st.t30,1)+" s":"—"]]; },
  eq:["C_lδa = (2 C_Lα τ / S b) ∫ c(y) y dy (على طول الجنيح)","C_lp ≈ −(C_Lα/12)(1 + 3λ)/(1 + λ)","p = −(C_lδa / C_lp) · δa · (2V/b)"],
  note:["الجناح بأبعاد 737-800 تقريباً. الطائرات الكبيرة تستخدم أيضاً الكوابح الهوائية (spoilers) للمساعدة في الالتفاف.","الحساب يهمل التواء الجناح عند السرعة العالية، الذي قد يعكس فعل الجنيح (aileron reversal)."],
  quiz:[{q:"لماذا تُوضع الجنيحات قرب أطراف الجناح؟",o:["لأن ذراع العزم أطول","لأن الهواء أسرع هناك","لتقليل الوزن"],a:0,why:"العزم = القوة × البعد عن المحور."},
        {q:"ضعف السرعة مع نفس زاوية الجنيح يجعل معدل الالتفاف:",o:["نصفاً","ضعفاً","كما هو"],a:1,why:"p ∝ V في هذا النموذج."}],
  show:{ar:"اعرض الجنيحات",fn:()=>lrnSel("aileron",1)},
  ref:"الموضوع المقابل: تحجيم أسطح التحكم (Control Surface Sizing)."
});
