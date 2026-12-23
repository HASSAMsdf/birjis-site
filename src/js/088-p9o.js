/* ---------- Book 12: Flight Operations and Performance (1/3): fuel, routes, cost, runway ---------- */
/* a label kept inside the scene: x is moved until the whole text (in the page's language) fits */
const prfLab=(g,r,t,x,y,o)=>{ g.save(); g.font=(o.w||400)+" "+(o.s||12)+"px "+(o.m?LM:LF); const h=g.measureText(ilT(t)).width/2+3; g.restore(); ltx(g,t,clamp(x,r.x+h,r.x+r.w-h-6),y,o); };
/* a number that may be negative, with its unit, inside an Arabic label: the minus stays before the number */
const prfN=(v,d,u)=>"\u2066"+nf(v,d)+" "+u+"\u2069";
/* the Cessna's take-off as in lesson mof 2, with the same constants (MOF, 059): the roll by steps of 0.05 s, then to 50 ft by energy. w: weight / 2,550 lb; el: metres; dT: °C above the standard day; fl: flaps at 10 degrees;
   hw: headwind in knots, by the manual's own correction of both distances (perf.wind_corr_head, perf.wind_corr_tail: 10 % less for each 9 kt, 10 % more for each 2 kt from behind); sl: slope in %, only the part of the weight along the runway (the manual gives no figure) */
function prfTo(o){ const I=isa(o.el), Ta=I.T+(o.dT||0), rho=I.p/(RAIR*Ta), sig=rho/1.225, S=LCS.S, W=o.w*LCS.mtow*G0, m=W/G0, Vs=Math.sqrt(2*W/(rho*S*(o.fl?MOF.cl10:LCS.cl0))), Vl=(o.fl?MOF.rLof:MOF.rLofU)*Vs, cd0=LCS.cd0+(o.fl?MOF.cd10:0), CDg=cd0+MOF.k*0.36*MOF.ge, T=v=>MOF.T0*sig*(1-MOF.kv*v), hw=o.hw||0, kw=hw>=0?1-0.1*hw/9:1-0.1*hw/2;
  let V=0,x=0,t=0; while(V<Vl&&t<240){ const q=0.5*rho*V*V, a=(T(V)-q*S*CDg-MOF.mu*(W-q*S*0.6))/m-G0*(o.sl||0)/100; if(a<=0.02) break; V+=a*0.05; x+=(V-a*0.025)*0.05; t+=0.05; }
  const V5=(o.fl?MOF.r50:MOF.r50U)*Vl, Vm=(Vl+V5)/2, CL=W/(0.5*rho*Vm*Vm*S), ex=T(Vm)/W-(cd0+MOF.k*CL*CL*MOF.ge50)/CL, ok=V>=Vl, up=ok&&ex>0.012;
  return {rho,Vs,Vl,V5,ok,up,ex,sg:x*kw,s50:up?(x+((V5*V5-Vl*Vl)/(2*G0)+15.24)/ex)*kw:1e5}; }
/* the landing as in lesson mof 4, with the same constants: full flaps, power off, 1.33 V_s at 50 ft, touchdown at 0.85 of the approach speed, two seconds before the brakes, the flaps up on the ground. dv: knots above V_ref (the touchdown is faster by the same share);
   tw: tailwind in knots by the manual's correction (10 % for each 2 kt) */
function prfLd(o){ const rho=1.225, S=LCS.S, W=o.w*LCS.mtow*G0, m=W/G0, Vr=MOF.rRef*Math.sqrt(2*W/(rho*S*LCS.cl30)), Va=Vr+(o.dv||0)/KT, Vtd=MOF.rTd*Va, Vm=(Va+Vtd)/2, CLm=2*W/(rho*S*Vm*Vm), LD=CLm/(MOF.cd30+MOF.k*CLm*CLm*MOF.ge50), kw=1+0.1*(o.tw||0)/2, air=(15.24+(Va*Va-Vtd*Vtd)/(2*G0))*LD*kw;
  let V=Vtd, s=Vtd*2; const CD=LCS.cd0g+MOF.k*0.09*MOF.ge; while(V>0.2){ const q=0.5*rho*V*V, a=(o.mu*Math.max(0,W-q*S*0.3)+q*S*CD)/m; s+=(V-a*0.025)*0.05; V-=a*0.05; }
  return {Vr,Va,Vtd,air,gr:s*kw,S:air+s*kw}; }
/* ---- 1 ---- */
LK("prf",{
  ar:"سياسة الوقود: من الرحلة إلى الاحتياطي", en:"Fuel policy: trip, contingency, alternate and final reserve",
  alt:"أشرطة متتابعة داخل إطار يمثل سعة خزانات السيسنا: التشغيل والتاكسي والرحلة والاحتياطي الطارئ والبديل والاحتياطي النهائي، ومنحنى الوقود الكلي مع المسافة",
  intro:["لا تُقلع الطائرة بوقود الرحلة وحده. تضاف إليه طبقات أمان: وقود للتشغيل والتاكسي، واحتياطي طارئ نسبته من وقود الرحلة (هنا 5%) لتغطية تغيّر الريح والمسار، ووقود للتحويل إلى مطار بديل، ثم احتياطي نهائي يكفي للطيران 30 دقيقة على الأقل.",
         "الوقود الكلي قبل التشغيل (block fuel) هو مجموع هذه الأجزاء. أما وقود الإقلاع فأقل منه، لأن جزءاً يُحرق بالتشغيل والتاكسي. خزانات السيسنا 172S تعطي 53 غالوناً صالحاً للاستعمال، وكل غالون يزن حوالي 6 أرطال. القليل يُعرّض للخطر، والكثير يأخذ من وزن الركاب والأمتعة. الدرس يفتح على 110 عقد و9 غالونات بالساعة، وهذا سطر من جدول الدليل على ارتفاع 2,000 قدم و2,400 دورة بالدقيقة."],
  ctl:[{k:"D",ar:"مسافة الرحلة",min:50,max:500,step:10,v:200,f:v=>nf(v,0)+" NM"},{k:"FF",ar:"استهلاك الوقود في الرحلة",min:6.5,max:10.5,step:0.1,v:9,f:v=>nf(v,1)+" GPH"},{k:"tas",ar:"السرعة الحقيقية",min:90,max:124,step:1,v:110,f:v=>nf(v,0)+" kt"},{k:"wd",ar:"الريح على المسار (+ خلفية)",min:-40,max:40,step:5,v:0,f:v=>nf(v,0)+" kt"},{k:"cp",ar:"الاحتياطي الطارئ",min:3,max:10,step:0.5,v:5,f:v=>nf(v,1)+" %"},{k:"da",ar:"مسافة البديل",min:20,max:100,step:5,v:40,f:v=>nf(v,0)+" NM"},{k:"hd",ar:"الاحتياطي النهائي",min:30,max:60,step:5,v:30,f:v=>nf(v,0)+" min"},{k:"tx",ar:"وقود التشغيل والتاكسي",min:1,max:3,step:0.1,v:1.4,f:v=>nf(v,1)+" gal"}],
  pre:[{ar:"رحلة قصيرة",set:{D:80,wd:0}},{ar:"رحلة طويلة",set:{D:350,wd:0}},{ar:"رحلة طويلة ضد الريح",set:{D:400,wd:-30}}],
  calc(st){   /* 53 gal usable (fuel.usable), 6 lb per gal, 1.4 gal for the start and the taxi (fuel.climb_allowance_gal); 110 KTAS and 9.0 GPH: the cruise table at 2,000 ft and 2,400 RPM. The alternate and the reserve at the cruise fuel flow */
    const gs=Math.max(50,st.tas+st.wd); st.gs=gs; st.tt=st.D/gs; st.fr=st.FF*st.tt; st.fc=st.fr*st.cp/100; st.fa=st.FF*st.da/st.tas; st.ff=st.FF*st.hd/60; st.ld=st.fc+st.fa+st.ff; st.bl=st.tx+st.fr+st.ld; st.us=53; st.mar=st.us-st.bl; st.ok=st.mar>=0;
    st.blk=D=>st.tx+st.FF*D/gs*(1+st.cp/100)+st.fa+st.ff; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.03, mx=clamp(st.bl,st.us,80)*1.03, X=v=>x0+r.w*0.94*Math.min(v,mx)/mx, y0=r.y+r.h*0.13, rh=r.h*0.142, xt=X(st.us), rows=[[st.tx,"التشغيل والتاكسي","muted"],[st.fr,"الرحلة","hyd"],[st.fc,"طارئ","ctrl"],[st.fa,"بديل","gear"],[st.ff,"احتياطي نهائي","power"]]; let s=0;
    g.fillStyle=mixC(C.panel,C.ink,0.05); g.fillRect(x0,y0,xt-x0,rh*5+4); g.strokeStyle=st.ok?C.line:C.power; g.lineWidth=1.4; g.strokeRect(x0,y0,xt-x0,rh*5+4);
    rows.forEach(([v,t,c],i)=>{ const y=y0+rh*i, a=X(s), b=X(s+v), h=rh*0.3; ltx(g,t,xt-5,y+rh*0.35,{s:11,a:"right",rtl:true,c:C.muted}); ltx(g,nf(v,1),x0+5,y+rh*0.35,{s:11,a:"left",m:true}); g.fillStyle=mixC(C.panel,KC(c,C),0.8); g.fillRect(a,y+rh*0.62,Math.max(2,b-a),h);
      if(i===1){ const f=(st.t*0.12)%1, xx=a+(b-a)*f; g.fillStyle=mixC(C.panel,C.ink,0.18); g.fillRect(a,y+rh*0.62,xx-a,h); lline(g,[[xx,y+rh*0.52],[xx,y+rh*1.0]],C.ink,2); } s+=v; });   /* the trip fuel is burned from the start of its bar */
    ltx(g,"الوقود الكلي "+nf(st.bl,1)+" gal",r.x+r.w*0.5,r.y+r.h*0.05,{s:14,w:700,rtl:true}); ltx(g,st.ok?"يبقى مكان بالخزانات":"أكثر من سعة الخزانات",r.x+r.w*0.5,r.y+r.h*0.91,{s:12,w:600,rtl:true,c:st.ok?C.hyd:C.power}); },
  plot(st){ return {x:[50,500],y:[0,Math.max(60,st.blk(500)*1.05)],xt:[100,200,300,400],xl:"مسافة الرحلة NM",yl:"الوقود الكلي gal",curves:[{f:d=>st.blk(d),c:"hyd"}],hl:[{y:st.us,c:"power",t:"53 gal"}],dots:[{x:st.D,y:st.bl,c:st.ok?"hyd":"power"}]}; },
  ro(st){ return [["وقود الرحلة",nf(st.fr,1)+" gal"],["الاحتياطي الطارئ",nf(st.fc,1)+" gal"],["البديل",nf(st.fa,1)+" gal"],["الاحتياطي النهائي",nf(st.ff,1)+" gal"],["الوقود الكلي قبل التشغيل",nf(st.bl,1)+" gal"],["وقود الإقلاع",nf(st.bl-st.tx,1)+" gal"],["وزن الوقود الكلي",nf(st.bl*6,0)+" lb"],["زمن الرحلة",nf(st.tt,2)+" h"]]; },
  eq:["الوقود الكلي = تشغيل وتاكسي + رحلة + طارئ + بديل + نهائي","وقود الإقلاع = الوقود الكلي − تشغيل وتاكسي","طارئ = c % × وقود الرحلة","نهائي = الاستهلاك بالساعة × الزمن"],
  note:["الحساب يأخذ استهلاكاً ثابتاً طول الرحلة. التسلّق يحتاج أكثر: بجدول الدليل، الصعود من مستوى البحر إلى 6,000 قدم يأخذ 10 دقائق و2.2 غالون و13 ميلاً بحرياً. والدليل يحسب 1.4 غالون للتشغيل والتاكسي والإقلاع. ووقود البديل هنا محسوب بلا ريح: إذا كانت الريح ضدك إلى البديل فزِد الوقود.","نسبة الطارئ ومسافة البديل أمثلة. القاعدة الأمريكية للطيران البصري تطلب احتياطي 30 دقيقة نهاراً و45 دقيقة ليلاً. اتبع قواعد سلطة الطيران ببلدك.","قبل الرحلة افحص مستوى الوقود بعينك من فتحة التعبئة فوق كل جناح، ولا تعتمد على مؤشر الوقود وحده."],
  quiz:[{q:"لماذا نضيف وقوداً للبديل؟",o:["لتغطية الذهاب إلى مطار آخر إن تعذّر الهبوط","لزيادة الوزن","لتبريد المحرك"],a:0,why:"قد يُغلق المطار أو يسوء الطقس."},
        {q:"ماذا يحدث لوقود الرحلة لو ازدادت الرياح الأمامية؟",o:["يزداد","يقل","لا يتغير"],a:0,why:"السرعة الأرضية تقل فيطول زمن الطيران."}],
  show:{ar:"اعرض خزانات الوقود وفتحات التعبئة",c7:["fuel_tank","fuel_filler_cap"]},
  ref:"الموضوع: تخطيط الوقود (Fuel Planning)."
});
/* ---- 2 ---- */
LK("prf",{
  ar:"نقطة التساوي ونقطة اللاعودة", en:"Equal time point and point of no return",
  alt:"السيسنا من فوق تطير على خط بين مطارين عليه نقطتا التساوي واللاعودة وأسهم الريح، ومنحنى موقع نقطة التساوي مع سرعة الريح",
  intro:["إذا حدث طارئ في منتصف الطريق فالسؤال: أعود أم أكمل؟ نقطة التساوي ETP هي النقطة التي يكون عندها زمن العودة إلى الأصل مساوياً لزمن المتابعة إلى الوجهة. تتغير مع الرياح: الريح الخلفية في الاتجاه نحو الوجهة تقرّب النقطة من المطار الأصلي.",
         "نقطة اللاعودة PNR تعتمد على الوقود: بعدها لا يكفي الوقود للعودة. d_PNR = E·G_out·G_ret/(G_out + G_ret) حيث E هي المدة التي يكفيها الوقود بعد طرح الاحتياطي، وG_out وG_ret السرعتان الأرضيتان في الاتجاهين. مثال السيسنا 172S: من 53 غالوناً نطرح 1.4 للتشغيل والتاكسي و6.75 لاحتياطي 45 دقيقة، ونقسم الباقي على 9 غالونات بالساعة، فالمدة حوالي 5 ساعات."],
  ctl:[{k:"D",ar:"طول المسار",min:100,max:500,step:10,v:300,f:v=>nf(v,0)+" NM"},{k:"tas",ar:"السرعة الحقيقية",min:90,max:124,step:1,v:110,f:v=>nf(v,0)+" kt"},{k:"W",ar:"الريح الخلفية نحو الوجهة",min:-40,max:40,step:5,v:15,f:v=>nf(v,0)+" kt"},{k:"E",ar:"مدة الوقود المتاحة",min:2,max:6.5,step:0.25,v:5,f:v=>nf(v,2)+" h"}],
  pre:[{ar:"بلا رياح",set:{W:0}},{ar:"ريح خلفية قوية",set:{W:30}},{ar:"ريح أمامية قوية",set:{W:-30}}],
  calc(st){ st.go=st.tas+st.W; st.gr=st.tas-st.W; st.etp=st.D*st.gr/(st.go+st.gr); st.tetp=st.etp/st.go; st.pnr=st.E*st.go*st.gr/(st.go+st.gr); st.pnrIn=st.pnr<st.D; st.etpf=w=>st.D*(st.tas-w)/(2*st.tas); },
  scene(g,r,st,C){ const x0=r.x+r.w*0.12, x1=r.x+r.w*0.88, y=r.y+r.h*0.47, X=d=>x0+(x1-x0)*d/st.D; lline(g,[[x0,y],[x1,y]],C.ink,2); [x0,x1].forEach((x,i)=>{ ldot(g,x,y,6,C.ink); });
    const mk=(d,t,c,dy)=>{ lline(g,[[X(d),y],[X(d),y+dy]],KC(c,C),1.4,[3,3]); ldot(g,X(d),y,7,KC(c,C)); prfLab(g,r,t,X(d),y+dy+(dy>0?14:-14),{s:12,w:600,rtl:true,c:KC(c,C)}); };
    mk(st.etp,"نقطة التساوي "+nf(st.etp,0)+" NM","hyd",-40); if(st.pnrIn) mk(st.pnr,"نقطة اللاعودة "+nf(st.pnr,0)+" NM","power",42);
    [x0,x1].forEach((x,i)=>prfLab(g,r,i?"الوجهة B":"المصدر A",x,y-27,{s:11,w:600,rtl:true,bg:C.panel}));
    ltopc(g,X(st.D*((st.t*0.07)%1)),y,Math.min(26,r.w*0.13),0,C);
    const wa=clamp(st.W/40,-1,1); if(Math.abs(st.W)>1) for(let i=0;i<5;i++){ const f=(st.t*0.25+i/5)%1, x=x0+(x1-x0)*f; larrow(g,x,r.y+r.h*0.14,x+Math.sign(wa)*(10+22*Math.abs(wa)),r.y+r.h*0.14,C.muted,1.5,6); }
    ltx(g,"ريح "+prfN(st.W,0,"kt"),r.x+r.w*0.5,r.y+r.h*0.06,{s:11,rtl:true,c:C.muted}); ltx(g,"زمن حتى التساوي "+nf(st.tetp*60,0)+" min",r.x+r.w*0.5,r.y+r.h*0.88,{s:12,rtl:true}); },
  plot(st){ return {x:[-40,40],y:[0,st.D],xt:[-30,0,30],xl:"الريح الخلفية kt",yl:"البعد عن A NM",curves:[{f:st.etpf,c:"hyd"}],hl:[{y:st.D/2,c:"muted",t:"المنتصف"}],dots:[{x:st.W,y:st.etp,c:"power"}]}; },
  ro(st){ return [["السرعة الأرضية للمتابعة",nf(st.go,0)+" kt"],["السرعة الأرضية للعودة",nf(st.gr,0)+" kt"],["بعد نقطة التساوي عن A",nf(st.etp,0)+" NM"],["نقطة اللاعودة",st.pnrIn?nf(st.pnr,0)+" NM":"أبعد من الوجهة: لا توجد"]]; },
  eq:["G_out = TAS + W   ،   G_ret = TAS − W","d_ETP = D · G_ret / (G_out + G_ret)","d_PNR = E · G_out · G_ret / (G_out + G_ret)","E = (الوقود الصالح − التاكسي − الاحتياطي) / الاستهلاك بالساعة"],
  note:["الحساب يفترض أن السرعتين ثابتتان. بالواقع التسلّق أبطأ والريح تتغير على الطريق، فأعد الحساب بالجو من السرعة الأرضية المقيسة.","النقطتان مهمتان لما تعبر صحراء أو ماءً والمطارات قليلة: تعرف قرارك قبل ما تحتاجه. هذا لقرار مثل طقس سيئ أو راكب مريض. إذا توقف المحرك الوحيد فالقرار غير: تنزلق وتختار أقرب مكان مناسب للهبوط."],
  quiz:[{q:"ريح خلفية نحو الوجهة تجعل نقطة التساوي:",o:["أقرب إلى المصدر","أقرب إلى الوجهة","في المنتصف دائماً"],a:0,why:"العودة ضد الريح أبطأ، فيجب أن نكون أقرب إلى المصدر لتساوي الزمنين."},
        {q:"ما الذي يحدد نقطة اللاعودة؟",o:["كمية الوقود","عدد الركاب","لون الطائرة"],a:0,why:"هي النقطة التي لا يكفي بعدها الوقود للعودة."}],
  ref:"الموضوع: تخطيط الطيران ومسارات الطوارئ (Flight Planning)."
});
/* ---- 3 ---- */
LK("prf",{
  ar:"ETOPS: دائرة التحويل ومطارات الطوارئ", en:"ETOPS diversion radius and alternate spacing",
  alt:"مطاران بديلان بدائرتين نصفا قطرهما مسافة التحويل خلال زمن محدد وبينهما فجوة، ومنحنى أقصى تباعد مع زمن القاعدة",
  intro:["الطائرة ثنائية المحرك فوق المحيط يجب أن تبقى دائماً قريبة من مطار صالح للهبوط. تحدد قاعدة ETOPS أقصى زمن طيران بمحرك واحد إلى أقرب بديل: مثلاً 120 أو 180 أو 240 دقيقة. نصف قطر الدائرة R = V_OEI × t_div.",
         "إذا وُجد مطاران بديلان على طرفي مقطع من الطريق، يغطي كل منهما دائرته، فيتحقق الشرط إذا كانت الفجوة بينهما أقل من أو تساوي 2R (على امتداد الطريق). ريح التحويل تغير الدائرة؛ لذلك يُحسب الأسوأ الاحتمالي."],
  ctl:[{k:"td",ar:"زمن التحويل المسموح",min:60,max:330,step:10,v:180,f:v=>nf(v,0)+" min"},{k:"vo",ar:"سرعة بمحرك واحد (هواء ساكن)",min:300,max:420,step:5,v:330,f:v=>nf(v,0)+" kt"},{k:"wh",ar:"ريح أمامية متوسطة للتحويل",min:-40,max:80,step:5,v:20,f:v=>nf(v,0)+" kt"},{k:"gap",ar:"الفجوة بين البديلين",min:500,max:3500,step:50,v:1800,f:v=>nf(v,0)+" NM"}],
  pre:[{ar:"قاعدة 120 دقيقة",set:{td:120}},{ar:"قاعدة 240 دقيقة",set:{td:240}}],
  calc(st){ st.R=Math.max(0,(st.vo-st.wh)*st.td/60); st.mx=2*st.R; st.ok=st.gap<=st.mx; st.mg=st.mx-st.gap; st.fx=t=>2*(st.vo-st.wh)*t/60; },
  scene(g,r,st,C){ const cy=r.y+r.h*0.5, x0=r.x+r.w*0.08, x1=r.x+r.w*0.92, s=Math.min((x1-x0)*0.45/Math.max(st.R,st.gap/2,1),r.h*0.42/Math.max(st.R,1)), ctr=r.x+r.w*0.5, a=ctr-st.gap/2*s, b=ctr+st.gap/2*s;
    g.save(); g.beginPath(); g.rect(r.x,r.y,r.w,r.h); g.clip(); [a,b].forEach(x=>{ g.fillStyle=mixC(C.panel,st.ok?C.hyd:C.power,0.14); g.beginPath(); g.arc(x,cy,st.R*s,0,Math.PI*2); g.fill(); g.strokeStyle=st.ok?C.hyd:C.power; g.lineWidth=1.4; g.stroke(); ldot(g,x,cy,5,C.ink); });
    lline(g,[[a,cy],[b,cy]],C.ink,2.4); const px=a+(b-a)*((st.t*0.1)%1); ldot(g,px,cy,4,C.ctrl); g.restore(); ltx(g,"بديل 1",a,cy+16,{s:11,rtl:true}); ltx(g,"بديل 2",b,cy+16,{s:11,rtl:true});
    ltx(g,"R = "+nf(st.R,0)+" NM  ·  أقصى فجوة "+nf(st.mx,0)+" NM",r.x+r.w*0.5,r.y+r.h*0.08,{s:13,w:600,m:true}); ltx(g,st.ok?"الطريق مغطّى":"الفجوة أكبر من 2R",r.x+r.w*0.5,r.y+r.h*0.92,{s:13,w:600,rtl:true,c:st.ok?C.hyd:C.power}); },
  plot(st){ return {x:[60,330],y:[0,st.fx(330)*1.05],xl:"زمن القاعدة min",yl:"أقصى فجوة NM",curves:[{f:st.fx,c:"hyd"}],hl:[{y:st.gap,c:"power",t:"الفجوة الحالية"}],dots:[{x:st.td,y:st.mx,c:st.ok?"hyd":"power"}]}; },
  ro(st){ return [["نصف قطر التحويل R",nf(st.R,0)+" NM"],["أقصى تباعد بين البديلين",nf(st.mx,0)+" NM"],["الفجوة الحالية",nf(st.gap,0)+" NM"],["الهامش",nf(st.mg,0)+" NM"],["الحالة",st.ok?"مغطّى":"يحتاج بديلاً إضافياً"]]; },
  eq:["R = (V_OEI − W_ريح أمامية) × t_div","أقصى فجوة = 2R"],
  note:["السرعة الأرضية الفعلية في التحويل تتبع الريح والارتفاع المتاح بمحرك واحد، لكننا نستخدم رقماً متوسطاً.","الشروط الكاملة تشمل حالة المطار والطقس عند وقت الوصول وقدرة التحمّل للأنظمة؛ هذا الدرس يعرض الهندسة فقط."],
  quiz:[{q:"زيادة زمن القاعدة من 120 إلى 240 دقيقة تجعل أقصى فجوة:",o:["تتضاعف","تنصف","لا تتغير"],a:0,why:"R تتناسب مع الزمن."},
        {q:"ريح أمامية قوية أثناء التحويل تجعل نصف القطر:",o:["أصغر","أكبر","كما هو"],a:0,why:"السرعة الأرضية أقل."}],
  ref:"الموضوع: عمليات الطائرات ثنائية المحرك بعيدة المدى (Extended-range Operations)."
});
/* ---- 4 ---- */
const pfR=3440.065;
function pfGC(p1,p2,dl){ const a=p1*D2R,b=p2*D2R,l=dl*D2R, s=Math.acos(clamp(Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(l),-1,1)); return s*pfR; }
function pfRh(p1,p2,dl){ const a=p1*D2R,b=p2*D2R,l=dl*D2R, ps=x=>Math.log(Math.tan(Math.PI/4+x/2)), dpsi=ps(b)-ps(a), q=Math.abs(dpsi)>1e-9?(b-a)/dpsi:Math.cos(a); return pfR*Math.hypot(b-a,q*l); }
LK("prf",{
  ar:"الدائرة العظمى والخط المعيّن", en:"Great circle versus rhumb line",
  alt:"خريطة ميركاتور فيها مسار مستقيم (الخط المعيّن) ومسار منحنٍ نحو القطب (الدائرة العظمى)، ومنحنى وفر المسافة مع فرق خط الطول",
  intro:["أقصر مسافة بين نقطتين على سطح الكرة هي قوس الدائرة العظمى. على خريطة ميركاتور تظهر هذه الدائرة منحنية نحو القطب، بينما الخط المستقيم على الخريطة (الخط المعيّن، rhumb line) يقطع كل خطوط الطول بزاوية ثابتة لكنه أطول.",
         "الفرق يزداد كلما زاد فرق خط الطول وارتفع خط العرض. لذلك تطير الرحلات بين أوروبا وأمريكا الشمالية بمسارات منحنية قريبة من القطب. قوة الريح تُغيّر المسار الأمثل لاحقاً، لكن الهندسة هي الأساس."],
  ctl:[{k:"p1",ar:"خط عرض المنطلق",min:-60,max:70,step:0.5,v:51.5,f:v=>nf(v,1)+"°"},{k:"p2",ar:"خط عرض الوصول",min:-60,max:70,step:0.5,v:40.6,f:v=>nf(v,1)+"°"},{k:"dl",ar:"فرق خط الطول",min:10,max:150,step:1,v:74,f:v=>nf(v,0)+"°"}],
  pre:[{ar:"عبر الأطلسي",set:{p1:51.5,p2:40.6,dl:74}},{ar:"قريبة من خط الاستواء",set:{p1:5,p2:-5,dl:60}},{ar:"مسار شمالي طويل",set:{p1:60,p2:55,dl:130}}],
  calc(st){ st.gc=pfGC(st.p1,st.p2,st.dl); st.rh=pfRh(st.p1,st.p2,st.dl); st.sv=st.rh-st.gc; st.pc=st.sv/st.rh*100; st.dfn=d=>(pfRh(st.p1,st.p2,d)-pfGC(st.p1,st.p2,d))/pfRh(st.p1,st.p2,d)*100;
    const a=st.p1*D2R,b=st.p2*D2R,l=st.dl*D2R, y=Math.sin(l)*Math.cos(b), x=Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(l); st.c0=(Math.atan2(y,x)/D2R+360)%360;
    st.ps=x=>Math.log(Math.tan(Math.PI/4+x*D2R/2)); const P1=[Math.cos(a),0,Math.sin(a)], P2=[Math.cos(b)*Math.cos(l),Math.cos(b)*Math.sin(l),Math.sin(b)], om=Math.acos(clamp(P1[0]*P2[0]+P1[1]*P2[1]+P1[2]*P2[2],-1,1)); st.gcp=[]; for(let i=0;i<=40;i++){ const f=i/40, A=Math.sin((1-f)*om)/Math.sin(om||1), B=Math.sin(f*om)/Math.sin(om||1), v=[A*P1[0]+B*P2[0],A*P1[1]+B*P2[1],A*P1[2]+B*P2[2]]; st.gcp.push([Math.atan2(v[1],v[0])/D2R,Math.asin(clamp(v[2],-1,1))/D2R]); } },
  scene(g,r,st,C){ const mx=r.x+r.w*0.1, mw=r.w*0.8, my=r.y+r.h*0.1, mh=r.h*0.74, lat0=Math.min(st.p1,st.p2,...st.gcp.map(p=>p[1]))-8, lat1=Math.max(st.p1,st.p2,...st.gcp.map(p=>p[1]))+8, y0=st.ps(lat0), y1=st.ps(lat1), X=l=>mx+(l/st.dl*0.9+0.05)*mw, Y=la=>my+mh-(st.ps(la)-y0)/(y1-y0)*mh;
    g.fillStyle=mixC(C.panel,C.hyd,0.07); g.fillRect(mx,my,mw,mh); g.strokeStyle=C.line; g.lineWidth=1; g.strokeRect(mx,my,mw,mh); for(let la=Math.ceil(lat0/10)*10;la<=lat1;la+=10){ lline(g,[[mx,Y(la)],[mx+mw,Y(la)]],C.line,0.8,[2,4]); ltx(g,la+"°",mx-4,Y(la),{s:9,m:true,a:"right",c:C.muted}); }
    lline(g,[[X(0),Y(st.p1)],[X(st.dl),Y(st.p2)]],C.ctrl,2.2); lline(g,st.gcp.map(p=>[X(p[0]),Y(p[1])]),C.power,2.4); ldot(g,X(0),Y(st.p1),5,C.ink); ldot(g,X(st.dl),Y(st.p2),5,C.ink); const f=(st.t*0.12)%1, q=st.gcp[Math.floor(f*40)]; ldot(g,X(q[0]),Y(q[1]),4,C.power);
    ltx(g,"أ",X(0),Y(st.p1)+14,{s:12,w:700,rtl:true}); ltx(g,"ب",X(st.dl),Y(st.p2)+14,{s:12,w:700,rtl:true}); const two=r.w<300; ltx(g,"دائرة عظمى "+nf(st.gc,0)+" NM",r.x+r.w*(two?0.5:0.3),r.y+r.h*(two?0.9:0.93),{s:12,rtl:true,c:C.power}); ltx(g,"خط معيّن "+nf(st.rh,0)+" NM",r.x+r.w*(two?0.5:0.72),r.y+r.h*(two?0.96:0.93),{s:12,rtl:true,c:C.ctrl}); },
  plot(st){ return {x:[10,150],y:[0,Math.max(1,st.dfn(150)*1.1)],xl:"فرق خط الطول °",yl:"الوفر %",curves:[{f:st.dfn,c:"power"}],dots:[{x:st.dl,y:st.pc,c:"hyd"}]}; },
  ro(st){ return [["الدائرة العظمى",nf(st.gc,0)+" NM"],["الخط المعيّن",nf(st.rh,0)+" NM"],["الوفر",nf(st.sv,0)+" NM"],["الوفر %",nf(st.pc,1)+" %"],["الاتجاه الابتدائي",nf(st.c0,0)+"°"]]; },
  eq:["cos σ = sin φ₁ sin φ₂ + cos φ₁ cos φ₂ cos Δλ ،  d = R σ","ψ = ln tan(π/4 + φ/2) ،  q = Δφ/Δψ","d_rhumb = R √(Δφ² + q² Δλ²)"],
  note:["نصف قطر الأرض 3440 NM، ويفترض الحساب كرة مثالية. الخرائط الاسمية تأخذ شكل الأرض البيضاوي بدقة أعلى.","الاتجاه على الدائرة العظمى يتغير باستمرار، ولذلك تُقسم الرحلة إلى نقاط طريق."],
  quiz:[{q:"أين يظهر المسار الأقصر على خريطة ميركاتور؟",o:["منحنياً نحو القطب","خطاً مستقيماً","منحنياً نحو خط الاستواء"],a:0,why:"الدائرة العظمى تتقوس نحو القطب في نصف الكرة الشمالي."},
        {q:"متى يتساوى المساران تقريباً؟",o:["عند فرق خط طول صغير أو قرب خط الاستواء","دائماً","عند خطوط عرض عالية فقط"],a:0,why:"التقوس صغير في هذه الحالات."}],
  ref:"الموضوع: الملاحة الكروية (Spherical Navigation)."
});
/* ---- 5 ---- */
LK("prf",{
  ar:"مؤشر التكلفة: السرعة الاقتصادية", en:"Cost index and economic cruise Mach",
  alt:"منحنى تكلفة كل ميل مع رقم ماخ يتألف من جزء الوقود وجزء الوقت، مع نقطة أدنى تكلفة",
  intro:["الطيران أسرع يحرق وقوداً أكثر لكل ميل بعد حد معين، لكنه يوفر الوقت (طاقم وصيانة وإيجار). التكلفة لكل ميل C = وقود/ميل × سعر الوقود + تكلفة الساعة / السرعة. أدنى تكلفة تعطي رقم ماخ اقتصادياً يتغير مع نسبة تكلفة الوقت إلى الوقود، وتسمى هذه النسبة مؤشر التكلفة.",
         "عندما يرتفع سعر الوقود يميل الاقتصادي إلى البطء، وعندما ترتفع تكلفة الوقت يميل إلى السرعة. وأقل وقود لكل ميل (أطول مدى) يحدث عند ماخ مدى أقصى M₀، والاقتصادي يكون عادة أعلى منه قليلاً."],
  ctl:[{k:"Pf",ar:"سعر الوقود",min:0.4,max:1.6,step:0.05,v:0.8,f:v=>nf(v,2)+" /kg"},{k:"Ct",ar:"تكلفة الوقت",min:200,max:6000,step:100,v:1200,f:v=>nf(v,0)+" /h"},{k:"fm",ar:"أقل وقود لكل ميل",min:3,max:25,step:0.5,v:5,f:v=>nf(v,1)+" kg/NM"},{k:"M0",ar:"ماخ المدى الأقصى",min:0.72,max:0.80,step:0.005,v:0.76,f:v=>nf(v,3)}],
  pre:[{ar:"وقود غالٍ",set:{Pf:1.4,Ct:800}},{ar:"وقت غالٍ",set:{Pf:0.6,Ct:4500}}],
  calc(st){ st.fn=M=>st.fm*(1+14*Math.pow(M-st.M0,2)+260*Math.pow(Math.max(0,M-0.8),2)); st.ts=M=>1/(573*M); st.cf=M=>st.fn(M)*st.Pf; st.ct=M=>st.Ct*st.ts(M); st.cn=M=>st.cf(M)+st.ct(M); let b=0.65,bv=1e9; for(let M=0.65;M<=0.9;M+=0.001){ const c=st.cn(M); if(c<bv){ bv=c; b=M; } } st.Mo=b; st.co=bv; st.fx=st.fn(b)/st.fm*100-100; st.tsv=(1/(573*st.M0)-1/(573*b))*60*1000; st.ci=st.Ct/st.Pf; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.52, R=Math.min(r.w*0.2,r.h*0.34), a0=135*D2R, sw=270*D2R, v=(st.Mo-0.65)/0.25; g.strokeStyle=C.line; g.lineWidth=R*0.2; g.beginPath(); g.arc(cx,cy,R,a0,a0+sw); g.stroke(); g.strokeStyle=mixC(C.panel,C.hyd,0.8); g.beginPath(); g.arc(cx,cy,R,a0,a0+sw*v); g.stroke();
    const an=a0+sw*v; lline(g,[[cx,cy],[cx+Math.cos(an)*R*0.9,cy+Math.sin(an)*R*0.9]],C.ink,3); ldot(g,cx,cy,6,C.ink); ltx(g,"M "+nf(st.Mo,3),cx,cy+R+26,{s:16,w:700,m:true}); ltx(g,"أقل تكلفة: "+nf(st.co,1)+" لكل ميل",cx,cy+R+48,{s:12,rtl:true,c:C.muted});
    ltx(g,"مؤشر التكلفة (الوقت ÷ الوقود) = "+nf(st.ci,0),r.x+r.w*0.5,r.y+r.h*0.08,{s:12,rtl:true}); ltx(g,"وقود إضافي "+nf(st.fx,1)+" %  ·  وقت أقل "+nf(st.tsv,0)+" s/NM",r.x+r.w*0.5,r.y+r.h*0.9,{s:11,rtl:true,c:C.muted}); },
  plot(st){ return {x:[0.65,0.9],y:[0,st.cn(0.65)*1.05],xl:"رقم ماخ",yl:"التكلفة لكل ميل",curves:[{f:st.cn,c:"power",w:2.6},{f:st.cf,c:"fuel",dash:[5,3]},{f:st.ct,c:"hyd",dash:[5,3]}],leg:[{c:"power",t:"الكلية"},{c:"fuel",t:"وقود",dash:[5,3]},{c:"hyd",t:"وقت",dash:[5,3]}],dots:[{x:st.Mo,y:st.co,c:"power"}]}; },
  ro(st){ return [["ماخ الأدنى تكلفة",nf(st.Mo,3)],["السرعة الحقيقية",nf(573*st.Mo,0)+" kt"],["الوقود الإضافي عن أقصى مدى",nf(st.fx,1)+" %"],["مؤشر التكلفة",nf(st.ci,0)]]; },
  eq:["C(M) = f(M) · P_f + C_t / (a M)   ،   a ≈ 573 kt","f(M) = f_min [1 + k₁ (M − M₀)² + k₂ (M − 0.8)₊²]","M* = argmin C(M)"],
  note:["دالة الوقود لكل ميل شكل نموذجي: انحدار صغير حول M₀ ثم ارتفاع حاد عند اقتراب تأثير الانضغاط. القيم الفعلية من كتيب أداء الطائرة.","شركات الطيران تضبط مؤشر التكلفة لكل رحلة حسب مواعيد الربط وأسعار الوقود."],
  quiz:[{q:"إذا ارتفعت تكلفة الساعة مقارنة بالوقود، فالسرعة الاقتصادية:",o:["تزداد","تقل","لا تتغير"],a:0,why:"الوقت أغلى فيستحق توفيره."},
        {q:"ما الذي يمنع الطيران بأقصى ماخ دائماً؟",o:["ارتفاع استهلاك الوقود لكل ميل","نقص الوقود في الجو","الغيوم"],a:0,why:"السحب يزداد بشدة عند اقتراب انضغاطية الهواء."}],
  ref:"الموضوع: مؤشر التكلفة وتحسين السرعة (Cost Index)."
});
/* ---- 6 ---- */
LK("prf",{
  ar:"الارتفاع الأمثل ومراحل الصعود المتدرج", en:"Optimum cruise altitude and step climbs",
  alt:"منحنى نسبة الرفع إلى السحب مع ارتفاع الطيران مع تعليم الارتفاع الأمثل والمحدد الحالي",
  intro:["في الطيران المستوي الرفع يساوي الوزن: W = ½ρV²S·C_L. عند ماخ ثابت يتناسب الضغط الديناميكي مع الضغط الجوي، فيحدد الارتفاع قيمة C_L اللازمة: C_L = W / (0.7 p M² S). يقل السحب على الطائرة كثيراً عندما يقترب C_L من قيمة أفضل نسبة رفع إلى سحب.",
         "كلما احترقت الوقود قل الوزن، فيلزم C_L أقل عند الارتفاع نفسه، فيقل L/D عن الأفضل، ولذلك ترتفع الطائرة تدريجياً (صعود متدرج) إلى ارتفاع أمثل جديد. يمنع الاهتزاز عند اقتراب C_L من حد الانهيار الارتفاعات الأعلى."],
  ctl:[{k:"wf",ar:"الوزن كنسبة من MTOW",min:0.5,max:1,step:0.01,v:0.85,f:v=>nf(v,2)},{k:"M",ar:"رقم ماخ",min:0.72,max:0.85,step:0.005,v:0.78,f:v=>nf(v,3)},{k:"CD0",ar:"سحب الصفر",min:0.016,max:0.03,step:0.001,v:0.022,f:v=>nf(v,3)},{k:"fl",ar:"ارتفاع الطيران",min:250,max:430,step:10,v:350,f:v=>"FL"+nf(v,0)}],
  pre:[{ar:"بعد الإقلاع",set:{wf:0.98}},{ar:"قبيل الهبوط",set:{wf:0.66}}],
  calc(st){ const a=lac(), AR=a.b*a.b/a.S, k=1/(Math.PI*AR*a.e); st.k=k; st.W=st.wf*a.mtow*G0; st.CL=h=>st.W/(0.7*isa(h*0.3048*100).p*st.M*st.M*a.S); st.LD=h=>{ const c=st.CL(h); return c/(st.CD0+k*c*c); }; st.CLo=Math.sqrt(st.CD0/k); st.LDm=st.CLo/(2*st.CD0); st.cl=st.CL(st.fl); st.ld=st.LD(st.fl); st.dr=st.LDm/st.ld; let lo=100,hi=550; for(let i=0;i<40;i++){ const m=(lo+hi)/2; if(st.CL(m)>st.CLo) hi=m; else lo=m; } st.fo=(lo+hi)/2; st.cb=0.68; st.mgb=(st.cb-st.cl)/st.cb; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.12, x1=r.x+r.w*0.88, Y=f=>r.y+r.h*0.82-(f-250)/200*r.h*0.68; g.fillStyle=mixC(C.panel,C.hyd,0.07); g.fillRect(x0,r.y+r.h*0.14,x1-x0,r.h*0.68); [250,300,350,400].forEach(f=>{ lline(g,[[x0,Y(f)],[x1,Y(f)]],C.line,0.8,[2,4]); ltx(g,"FL"+f,x0-6,Y(f),{s:10,m:true,a:"right",c:C.muted}); });
    lline(g,[[x0,Y(st.fo)],[x1,Y(st.fo)]],C.hyd,1.8,[6,3]); ltx(g,"الأمثل FL"+nf(st.fo,0),x1,Y(st.fo)-9,{s:11,m:true,a:"right",c:C.hyd}); const px=x0+(x1-x0)*((st.t*0.08)%1); lplane(g,px,Y(st.fl),0.12*(x1-x0)/0.9,0,C); ltx(g,"FL"+nf(st.fl,0)+"  ·  L/D "+nf(st.ld,1),(x0+x1)/2,r.y+r.h*0.08,{s:13,w:600,m:true}); ltx(g,st.mgb<0.1?"قريب من حد الاهتزاز":"هامش الاهتزاز "+nf(st.mgb*100,0)+" %",(x0+x1)/2,r.y+r.h*0.92,{s:12,rtl:true,c:st.mgb<0.1?C.power:C.muted}); },
  plot(st){ const pts=[]; for(let f=250;f<=430;f+=5) pts.push([f,st.LD(f)]); return {x:[250,430],y:[8,Math.max(20,st.LDm*1.1)],xl:"مستوى الطيران FL",yl:"L/D",lines:[{pts,c:"hyd",w:2.4}],vl:[{x:st.fo,c:"muted",t:"الأمثل"}],dots:[{x:st.fl,y:st.ld,c:"power"}]}; },
  ro(st){ return [["C_L الحالي",nf(st.cl,3)],["L/D الحالي",nf(st.ld,1)],["أفضل L/D",nf(st.LDm,1)],["الارتفاع الأمثل",st.fo>100?"FL"+nf(st.fo,0):"—"],["زيادة السحب عن الأفضل",nf((st.dr-1)*100,1)+" %"]]; },
  eq:["C_L = W / (0.7 p M² S)","L/D = C_L / (C_D0 + k C_L²)","C_L,opt = √(C_D0 / k)"],
  note:["الدرس يستخدم طائرة المعاينة الحالية لقيم S والباع وe. القيم تقريبية وتغفل زيادة السحب الانضغاطي عند ماخ أعلى.","الهامش من الاهتزاز يُحسب مقابل C_L = 0.68 مثالياً؛ يحدده المصنّع لكل ماخ."],
  quiz:[{q:"مع نقص الوزن بالاحتراق يصبح الارتفاع الأمثل:",o:["أعلى","أدنى","ثابتاً"],a:0,why:"C_L الأمثل يتحقق عند ضغط أقل."},
        {q:"ماذا يحدث لـL/D إذا طارت الطائرة أعلى بكثير من الأمثل؟",o:["ينخفض لأن C_L يرتفع جداً","يرتفع","لا يتغير"],a:0,why:"السحب المستحث يزداد."}],
  show:{ar:"اعرض الجناح",fn:()=>lrnSel("wingbox")},
  ref:"الموضوع: أداء الطيران المستوي والارتفاع الأمثل (Cruise Performance)."
});
/* ---- 7 ---- */
LK("prf",{
  ar:"حدود وزن الإقلاع: الحرارة والارتفاع والمدرج", en:"Takeoff weight limit: hot, high and runway length",
  alt:"السيسنا تجري على مدرج ثم ترفع عجلاتها، مع نهاية المدرج المتاح والمسافة المطلوبة حتى ارتفاع 50 قدماً، ومنحنى المسافة مع الوزن",
  intro:["مسافة الإقلاع تعتمد على سرعة رفع العجلات وتسارع الطائرة. هذه السرعة تتناسب مع √(W / ρ S C_L,max)، فتزداد السرعة الحقيقية عندما يقل ρ (حرارة وارتفاع)، والمؤشر يقرأ نفس الرقم. والتسارع يقل لأن المحرك والمروحة يعطيان دفعاً أقل بالهواء الخفيف.",
         "لذلك يعطي مدرج واحد وزناً أقصى مختلفاً في الشتاء والصيف. الطيار يحسب المسافة من جداول الدليل قبل الرحلة حسب الوزن والحرارة والارتفاع والريح، وإذا المدرج ما يكفي يقلل الوقود أو الأمتعة أو الركاب، أو ينتظر وقتاً أبرد. المثال هنا إقلاع قصير بالسيسنا 172S والقلابات 10°."],
  ctl:[{k:"wf",ar:"وزن الإقلاع (نسبة من أقصى وزن)",min:0.75,max:1,step:0.01,v:1,f:v=>nf(v*100,0)+"% ("+nf(v*2550,0)+" lb)"},{k:"el",ar:"ارتفاع المطار",min:0,max:2438.4,step:30.48,v:0,f:v=>nf(v/0.3048,0)+" ft ("+nf(v,0)+" m)"},{k:"dI",ar:"الحرارة فوق المعيارية",min:-20,max:35,step:1,v:15,f:v=>nf(v,0)+" °C"},{k:"hw",ar:"ريح أمامية (سالب = خلفية)",min:-10,max:20,step:1,v:0,f:v=>nf(v,0)+" kt"},{k:"sl",ar:"ميل المدرج (+ صعوداً)",min:-2,max:2,step:0.1,v:0,f:v=>nf(v,1)+" %"},{k:"rw",ar:"طول المدرج المتاح",min:300,max:1200,step:20,v:900,f:v=>nf(v,0)+" m"}],
  pre:[{ar:"بارد على مستوى البحر",set:{el:0,dI:-10}},{ar:"حار وعالٍ",set:{el:1524,dI:25,rw:600}},{ar:"حار وعالٍ والوزن أخف",set:{el:1524,dI:25,wf:0.8,rw:800}}],
  /* the verdict has three states. Against the manual's three short field tables (2,550, 2,400 and 2,200 lb, 0-40 °C, sea level to 8,000 ft; NAV III p. 5-14 to 5-16) this distance is from 6 % shorter (in the cold) to 6 % longer,
     so the takeoff is called possible only on a runway of 1.5 times the distance: an example of a margin, not a rule of the manual */
  calc(st){ const f=w=>prfTo({w,el:st.el,dT:st.dI,fl:true,hw:st.hw,sl:st.sl}), R=f(st.wf); st.sto=w=>f(w).s50; st.R=R; st.S=R.s50; st.ok=st.S<=st.rw; st.mg=st.S*1.5<=st.rw; let lo=0.6,hi=1.2; for(let i=0;i<24;i++){ const m=(lo+hi)/2; if(f(m).s50<=st.rw) lo=m; else hi=m; } st.wm=lo; },
  step(st,dt){ st.ph=((st.ph||0)+dt*0.16)%1.15; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.04, x1=r.x+r.w*0.96, y=r.y+r.h*0.55, w=x1-x0, S=st.R.up?st.S:st.R.ok?st.R.sg*1.6:st.rw*1.2, mx=Math.max(st.rw,S)*1.04, X=d=>x0+w*Math.min(d,mx)/mx, h=r.h*0.06, p=Math.min(1,st.ph||0), d=p*p*S, sz=Math.min(r.w*0.3,r.h*0.3), ob=r.h*0.13;
    g.fillStyle=mixC(C.panel,C.struct,0.35); g.fillRect(x0,y,X(st.rw)-x0,h); lline(g,[[X(st.rw),y-10],[X(st.rw),y+h+8]],C.ctrl,3); prfLab(g,r,"نهاية المدرج "+nf(st.rw,0)+" m",X(st.rw),r.y+r.h*0.2,{s:11,rtl:true,c:C.ctrl}); lline(g,[[X(st.rw),r.y+r.h*0.24],[X(st.rw),y-10]],C.ctrl,1,[3,4]);
    const air=st.R.up&&d>st.R.sg, f=air?(d-st.R.sg)/(st.S-st.R.sg):0; lplane(g,clamp(X(d),r.x+sz*0.5,r.x+r.w-sz*0.45),y-sz*0.128-f*ob,sz,air?7:0,C,{flip:true,c7:1});
    const c=st.mg?C.hyd:C.power; if(st.R.up){ lline(g,[[x0,y+h+16],[X(st.S),y+h+16]],c,3); lline(g,[[X(st.R.sg),y+h+10],[X(st.R.sg),y+h+22]],C.ink,2); prfLab(g,r,"حتى ارتفاع 50 قدم "+nf(st.S,0)+" m",X(st.S)/2+x0/2,y+h+32,{s:12,w:600,rtl:true,c}); prfLab(g,r,"الجري على الأرض "+nf(st.R.sg,0)+" m",X(st.S)/2+x0/2,y+h+49,{s:11,rtl:true}); }
    ltx(g,"كثافة الهواء "+nf(st.R.rho,3)+" kg/m³",r.x+r.w*0.5,r.y+r.h*0.06,{s:12,rtl:true}); ltx(g,!st.R.up?"الدفع لا يكفي للصعود":st.mg?"الإقلاع ممكن مع الهامش":st.ok?"الهامش لا يكفي: راجع الجدول":"خفف الوزن أو انتظر",r.x+r.w*0.5,r.y+r.h*0.92,{s:13,w:700,rtl:true,c}); },
  plot(st){ const pts=[], cap=Math.max(st.rw*1.5,900); for(let w=0.75;w<=1.0001;w+=0.01) pts.push([w*100,Math.min(st.sto(w),cap*2)]); return {x:[75,100],y:[0,cap],xt:[80,85,90,95],xl:"الوزن % من الأقصى",yl:"المسافة m",lines:[{pts,c:"hyd",w:2.4}],hl:[{y:st.rw,c:"ctrl",t:"المدرج"}],dots:[{x:st.wf*100,y:Math.min(st.S,cap),c:st.mg?"hyd":"power"}]}; },
  ro(st){ const R=st.R; return [["الجري على الأرض",R.ok?nf(R.sg,0)+" m ("+mofFt(R.sg)+")":"—"],["المسافة حتى ارتفاع 50 قدم",R.up?nf(st.S,0)+" m ("+mofFt(st.S)+")":"—"],["وزن الإقلاع",nf(st.wf*2550,0)+" lb"],["أقصى وزن لهذا المدرج (بلا هامش)",st.wm>=1?"2,550 lb":st.wm<0.7?"المدرج أقصر من اللازم":nf(Math.floor(st.wm*255)*10,0)+" lb"],["سرعة رفع العجلات الحقيقية",nf(R.Vl*KT,0)+" kt"],["الحالة",st.mg?"ضمن المدرج مع الهامش":st.ok?"الهامش لا يكفي":"أطول من المدرج"]]; },
  eq:["V_s = √(2 W / (ρ S C_L,max)) ،  V_LOF = 1.13 V_s","T ≈ T₀ σ (1 − k V)","S_g = ∫ V dt   (تكامل عددي كل 0.05 s)","K = 1 − 0.1 V_w / 9   (V_w ≥ 0 kt)","K = 1 − 0.1 V_w / 2   (V_w < 0 kt)"],
  note:["نفس حساب درس «الإقلاع: المسافة على المدرج»، وثوابته مختارة حتى يطابق جدول الدليل عند سطح البحر. للمقارنة، جدول الإقلاع القصير بأقصى وزن عند سطح البحر و30°C وبلا ريح: 1,070 قدم جري و1,810 قدم حتى ارتفاع 50 قدم. وعلى الارتفاعات والحرارات والأوزان الأخرى يختلف الحساب عن جداول الدليل لحد 6% زيادة أو نقصاناً، والنقصان بالبرد.","الريح V_w بتصحيح الدليل، والمسافتان تُضربان بالمعامل K: أقل 10% لكل 9 عقد أمامية، وأكثر 10% لكل عقدتين خلفية. أما الميل فالدليل ما يعطيه رقماً، والحساب هنا يضيف جزء الوزن على طول المدرج فقط، فخذه تقديراً.","المسافات بلا هامش أمان ولمدرج معبّد جاف. العشب والماء والعوائق وتعب المحرك تزيد المسافة. لذلك لا يكتب الدرس «الإقلاع ممكن مع الهامش» إلا إذا كان المدرج 1.5 مرة من المسافة حتى ارتفاع 50 قدماً أو أكثر، وهذا مثال على الهامش وليس رقماً من الدليل. وللطيران خذ الأرقام من دليل طائرتك."],
  quiz:[{q:"ما أثر ارتفاع الحرارة على مسافة الإقلاع؟",o:["تزداد","تقل","لا أثر"],a:0,why:"الكثافة تقل فتزداد السرعة المطلوبة ويقل الدفع."},
        {q:"ريح أمامية تجعل مسافة الجري:",o:["أقصر","أطول","كما هي"],a:0,why:"السرعة الأرضية المطلوبة أقل."}],
  show:{ar:"اعرض المحرك",c7:["engine_io360","propeller"]},
  ref:"الموضوع: أداء الإقلاع (Takeoff Performance)."
});
/* ---- 8 ---- */
LK("prf",{
  ar:"مسافة الهبوط وعوامل الأمان", en:"Landing distance and safety factors",
  alt:"السيسنا تقترب وتلمس المدرج ثم تتوقف، مع خط لمسافة الهبوط المحسوبة وخط للمسافة بعد ضربها بعامل أمان، ومنحنى المسافة مع معامل الاحتكاك",
  intro:["بعد عبور عتبة المدرج على ارتفاع 50 قدماً تقطع الطائرة مسافة هوائية حتى اللمس، ثم مسافة فرملة. الفرملة تعتمد على الاحتكاك μ بين الإطار والمدرج: التباطؤ a ≈ μ·g، ويساعده سحب الهواء بأول الجري. المدرج المبلل أو الجليدي يخفض μ كثيراً. المثال هبوط قصير بالسيسنا 172S: القلابات كاملة و61 عقدة مؤشرة بأقصى وزن.",
         "الرقم بجدول الدليل لمدرج جاف وأقصى فرملة وسرعة مضبوطة، فلازم هامش فوقه. مثال على الهامش: شركات النقل الجوي تخطط على أن تقف الطائرة ضمن 60% من المدرج، يعني تضرب المسافة بـ1/0.6 = 1.67، وتضيف 15% إذا المدرج مبلل. هذي القاعدة ما تلزم طائرة التدريب، لكنها تبيّن أهمية الهامش. وزيادة سرعة الاقتراب تطوّل مسافة الجري تقريباً مع مربع السرعة. والقاعدة العامة: زيادة 10% بسرعة الهبوط تطوّل مسافة الهبوط 21% على الأقل."],
  ctl:[{k:"wf",ar:"وزن الهبوط (نسبة من أقصى وزن)",min:0.75,max:1,step:0.01,v:1,f:v=>nf(v*100,0)+"% ("+nf(v*2550,0)+" lb)"},{k:"dv",ar:"زيادة سرعة الاقتراب",min:0,max:15,step:1,v:0,f:v=>nf(v,0)+" kt"},{k:"mu",ar:"معامل احتكاك الفرملة",min:0.05,max:0.45,step:0.01,v:0.35,f:v=>nf(v,2)},{k:"tw",ar:"ريح خلفية",min:0,max:10,step:1,v:0,f:v=>nf(v,0)+" kt"},{k:"lda",ar:"المدرج المتاح للهبوط",min:300,max:1200,step:20,v:700,f:v=>nf(v,0)+" m"}],
  pre:[{ar:"جاف",set:{mu:0.35}},{ar:"مبلل",set:{mu:0.18}},{ar:"جليد",set:{mu:0.06}},{ar:"سريع بـ10 عقد",set:{mu:0.35,dv:10}}],
  /* the rule for more speed: "a ten percent excess landing speed causes at least a 21 percent increase in landing distance" (FAA Pilot's Handbook of Aeronautical Knowledge, ch. 11). prfLd has no float: 13 % (dry, full weight) */
  calc(st){ st.dist=mu=>prfLd({w:st.wf,dv:st.dv,mu,tw:st.tw}); const R=st.dist(st.mu); st.R=R; st.S=R.S; st.req=st.S*1.67; st.ok=st.req<=st.lda; st.can=st.S<=st.lda; st.dryS=st.dist(0.35).S; st.mv=st.lda-st.req; st.pc=(st.S/prfLd({w:st.wf,dv:0,mu:st.mu,tw:st.tw}).S-1)*100; },
  step(st,dt){ st.ph=((st.ph||0)+dt*0.16)%1.2; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.03, x1=r.x+r.w*0.94, y=r.y+r.h*0.5, w=x1-x0, mx=Math.max(st.lda,Math.min(st.req,st.lda*1.6))*1.03, X=d=>x0+w*Math.min(d,mx)/mx, h=r.h*0.055, sz=Math.min(r.w*0.28,r.h*0.28), ob=r.h*0.16;
    g.fillStyle=mixC(C.panel,C.struct,0.35); g.fillRect(x0,y,X(st.lda)-x0,h); lline(g,[[X(st.lda),y-12],[X(st.lda),y+h+10]],C.ctrl,3); prfLab(g,r,"نهاية المدرج "+nf(st.lda,0)+" m",X(st.lda),r.y+r.h*0.2,{s:11,rtl:true,c:C.ctrl});
    const p=Math.min(1,st.ph||0), f=p/0.4, q=(p-0.4)/0.6, e=1-(1-q)*(1-q), d=p<0.4?st.R.air*f:st.R.air+(st.S-st.R.air)*e, al=p<0.4?ob*Math.pow(1-f,1.3):0, pit=p<0.4?-3+9*f:Math.max(0,6-q*60); lplane(g,clamp(X(d),r.x+sz*0.5,r.x+r.w-sz*0.45),y-sz*0.128-al,sz,pit,C,{flip:true,c7:1});
    [[st.S,"المحسوبة","ink",0.68],[st.req,"مع العامل 1.67",st.ok?"hyd":"power",0.8]].forEach(([d,t,c,yy])=>{ lline(g,[[x0,r.y+r.h*yy],[X(d),r.y+r.h*yy]],KC(c,C),4); ltx(g,t,x1,r.y+r.h*yy-11,{s:11,a:"right",rtl:true,c:KC(c,C)}); ltx(g,nf(d,0)+" m",x0+2,r.y+r.h*yy-11,{s:11,w:600,a:"left",m:true,c:KC(c,C)}); });
    ltx(g,"سرعة الاقتراب "+nf(st.R.Va*KT,0)+" KCAS",r.x+r.w*0.5,r.y+r.h*0.05,{s:12,w:600,rtl:true}); ltx(g,st.ok?"المدرج كافٍ مع الهامش":st.can?"يكفي بلا هامش":"المدرج غير كافٍ",r.x+r.w*0.5,r.y+r.h*0.93,{s:13,w:700,rtl:true,c:st.ok?C.hyd:C.power}); },
  plot(st){ return {x:[0.05,0.45],y:[0,Math.max(st.lda*1.65,st.req*1.6)],xt:[0.1,0.2,0.3,0.4],xl:"معامل الاحتكاك μ",yl:"المسافة m",curves:[{f:m=>st.dist(m).S,c:"ink",n:40},{f:m=>st.dist(m).S*1.67,c:"power",n:40}],leg:[{c:"ink",t:"محسوبة"},{c:"power",t:"×1.67"},{c:"ctrl",t:"المتاح",dash:[4,3]}],hl:[{y:st.lda,c:"ctrl"}],dots:[{x:st.mu,y:st.S,c:"ink"}]}; },
  ro(st){ return [["الجري على الأرض",nf(st.R.gr,0)+" m ("+mofFt(st.R.gr)+")"],["المسافة من ارتفاع 50 قدم",nf(st.S,0)+" m ("+mofFt(st.S)+")"],["مع العامل 1.67",nf(st.req,0)+" m"],["المتاح",nf(st.lda,0)+" m"],["الفرق بين المتاح والمطلوب",nf(st.mv,0)+" m"],["الجاف للمقارنة",nf(st.dryS,0)+" m"],["زيادة المسافة بسبب السرعة (بلا الطفو)",nf(st.pc,0)+" %"]]; },
  eq:["التباطؤ: a = [μ(W − L) + D] / m","مسافة التوقف ∝ V²","المسافة مع الهامش = 1.67 × المسافة المحسوبة"],
  note:["نفس حساب درس «الهبوط: المسافة من 50 قدماً حتى التوقف»، وثوابته مختارة حتى يطابق جدول الدليل عند سطح البحر. جدول الهبوط القصير بأقصى وزن وبلا ريح وعند 20°C: 585 قدم جري و1,350 قدم من ارتفاع 50 قدماً.","الحساب يفترض أن سرعة اللمس تزيد بنفس نسبة سرعة الاقتراب. وبالواقع الطائرة السريعة تطفو فوق المدرج وتلمس أبعد، فلا تجبرها على اللمس بسرعة عالية. وهذا الطفو غير محسوب هنا، لذلك زيادة المسافة بالدرس أقل من القاعدة: حوالي 13% على المدرج الجاف لزيادة 10% بالسرعة، والقاعدة 21% على الأقل.","معاملات الاحتكاك أمثلة تقريبية، والدليل ما يعطي مسافات للمدرج المبلل أو الجليدي. الريح الخلفية بتصحيح الدليل: 10% زيادة لكل عقدتين، لحد 10 عقد. للطيران خذ المسافة من دليل طائرتك."],
  quiz:[{q:"زيادة سرعة الاقتراب بمقدار صغير تزيد مسافة التوقف تقريباً:",o:["بنسبة مربع السرعة","بنسبة خطية فقط","لا تزيد"],a:0,why:"طاقة الحركة ½mV²."},
        {q:"على مدرج مبلل نحتاج:",o:["مسافة مطلوبة أكبر","أقل","كما هي"],a:0,why:"μ أقل فالتباطؤ أقل."}],
  show:{ar:"اعرض فرامل العجلات على الطائرة",c7:["disc_brake"]},
  ref:"الموضوع: أداء الهبوط (Landing Performance)."
});
/* ---- 9 ---- */
LK("prf",{
  ar:"الدوران القياسي: ميل الجناحين ومعدل الدوران", en:"Standard rate turn and bank angle",
  alt:"منظر علوي للسيسنا تدور في دائرة مع معدل الدوران بالثانية ونصف القطر، ومنحنى زاوية الميل اللازمة مع السرعة",
  intro:["معدل الدوران ω ≈ 1091·tan φ / V بالدرجة في الثانية حيث V بالعقدة. الدوران القياسي (rate-1) هو 3°/s، أي دورة كاملة في دقيقتين. زاوية الميل اللازمة تزداد مع السرعة: tan φ = ω V/1091، وللتقدير السريع: φ ≈ V/10 + 7 درجة. مثال السيسنا 172S بسرعة 100 عقدة: تحتاج حوالي 15.4° ميلاً، والقاعدة السريعة تعطي 17°.",
         "نصف قطر الدوران R = V² / (g tan φ). بنفس الميل، كلما زادت السرعة كبرت الدائرة: ضعف السرعة يعني أربعة أضعاف نصف القطر. وكلما زاد الميل ارتفع عامل الحمل 1/cos φ، وزادت معه سرعة الانهيار."],
  ctl:[{k:"V",ar:"السرعة الحقيقية",min:60,max:130,step:1,v:100,f:v=>nf(v,0)+" kt"},{k:"ph",ar:"زاوية الميل",min:5,max:45,step:0.5,v:15.5,f:v=>nf(v,1)+"°"}],
  pre:[{ar:"سرعة الاقتراب",set:{V:65,ph:10}},{ar:"سرعة الإبحار",set:{V:118,ph:18}},{ar:"ميل 45° حاد",set:{V:100,ph:45}}],
  calc(st){ const t=Math.tan(st.ph*D2R); st.om=1091*t/st.V; st.Rm=Math.pow(st.V/KT,2)/(G0*t); st.T360=360/st.om; st.n=1/Math.cos(st.ph*D2R); st.phs=V=>Math.atan(3*V/1091)/D2R; st.phh=V=>Math.atan(1.5*V/1091)/D2R; st.phr=Math.atan(3*st.V/1091)/D2R; st.rule=st.V/10+7; },
  step(st,dt){ st.az=((st.az==null?Math.PI:st.az)+dt*st.om*D2R*4)%(Math.PI*2); },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.52, R=Math.min(r.w*0.35,r.h*0.34), a=st.az==null?Math.PI:st.az, wx=r.x+r.w*0.5; g.strokeStyle=C.line; g.lineWidth=1.2; g.setLineDash([4,4]); g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.stroke(); g.setLineDash([]);
    for(let i=0;i<12;i++){ const an=i*Math.PI/6; lline(g,[[cx+Math.cos(an)*R*0.97,cy+Math.sin(an)*R*0.97],[cx+Math.cos(an)*R*1.05,cy+Math.sin(an)*R*1.05]],C.muted,1.2); }
    mofTop(g,cx+Math.cos(a)*R,cy+Math.sin(a)*R,Math.min(46,R*0.62),a+Math.PI/2,C);   /* a right turn, clockwise from above; 4 times faster than real */
    ltx(g,nf(st.om,2)+" °/s",cx,cy-14,{s:15,w:700,m:true,c:Math.abs(st.om-3)<0.2?C.hyd:C.ink}); ltx(g,"دائرة كاملة",cx,cy+5,{s:11,rtl:true,c:C.muted}); ltx(g,nf(st.T360/60,1)+" min",cx,cy+21,{s:12,m:true,c:C.muted}); ltx(g,"R = "+nf(st.Rm,0)+" m",wx,r.y+r.h*0.03,{s:12,w:600,m:true}); ltx(g,"الحركة مسرّعة ×4",wx,r.y+r.h*0.98,{s:10,rtl:true,c:C.muted}); },
  plot(st){ return {x:[60,130],y:[0,45],xt:[60,80,100,120],xl:"السرعة kt",yl:"زاوية الميل °",curves:[{f:st.phs,c:"hyd"},{f:st.phh,c:"ctrl",dash:[5,3]},{f:V=>V/10+7,c:"muted",dash:[2,3]}],leg:[{c:"hyd",t:"3 °/s"},{c:"ctrl",t:"1.5 °/s",dash:[5,3]},{c:"muted",t:"القاعدة"}],dots:[{x:st.V,y:st.ph,c:"power"}]}; },
  ro(st){ return [["معدل الدوران",nf(st.om,2)+" °/s"],["نصف القطر",nf(st.Rm,0)+" m"],["نصف القطر",nf(st.Rm/1852,2)+" NM"],["ميل الدوران القياسي",nf(st.phr,1)+"°"],["القاعدة V/10 + 7",nf(st.rule,1)+"°"],["عامل الحمل",nf(st.n,2)+" g"]]; },
  eq:["ω = 1091 tan φ / V   (°/s ، V بالعقدة)","R = V² / (g tan φ)","n = 1 / cos φ"],
  note:["المعادلة تفترض دوراناً منسقاً بلا انزلاق جانبي وبارتفاع ثابت.","القاعدة V/10 + 7 تعطي أكثر من اللازم بالسرعات القليلة: عند 65 عقدة تعطي 13.5° والحساب 10.1°. تقريب أدق هنا: 15% من السرعة. بالطيران اتبع مؤشر معدل الدوران على الشاشة.","بفئة الطيران العادية للسيسنا 172S الميل ما يتجاوز 60°."],
  quiz:[{q:"للحفاظ على معدل 3 °/s عند سرعة أكبر نحتاج ميلاً:",o:["أكبر","أقل","نفسه"],a:0,why:"tan φ = ω V / 1091."},
        {q:"بزيادة الميل يزداد نصف قطر الدوران؟",o:["لا، يقل","نعم يزداد","لا يتغير"],a:0,why:"R = V²/(g tan φ)."}],
  ref:"الموضوع: الدوران المنسق ومعدل الدوران (Coordinated Turn)."
});
