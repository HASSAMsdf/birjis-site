/* ---------- Book 1: Introduction to Flight — 10 more lessons ---------- */
LK("itf",{
  ar:"مقياس الارتفاع: الارتفاع الضغطي وارتفاع الكثافة", en:"Altimetry: pressure altitude and density altitude",
  alt:"مقياسا ارتفاع: الأول مضبوط على QNH ويقرأ ارتفاع المطار، والثاني على 1013 ويقرأ الارتفاع الضغطي، ومنحنى ارتفاع الكثافة مع درجة الحرارة",
  intro:["مقياس الارتفاع في الطائرة هو مقياس ضغط. إذا ضبطه الطيار على ضغط المطار المحوّل إلى سطح البحر (QNH) يقرأ ارتفاع المطار، وإذا ضبطه على 1013 يقرأ «الارتفاع الضغطي». من هذا الرقم تبدأ جداول الأداء بدليل السيسنا، وعليه تطير الطائرات فوق ارتفاع الانتقال.",
         "أداء الطائرة لا يتبع الارتفاع الحقيقي بل كثافة الهواء. في يوم حار يكون الهواء أخف، فتتصرف السيسنا كأنها على ارتفاع أعلى: هذا «ارتفاع الكثافة». المحرك يعطي قدرة أقل، والمروحة دفعاً أقل، والجناح يحتاج سرعة حقيقية أكبر، فيطول الإقلاع."],
  ctl:[{k:"elev",ar:"ارتفاع المطار",min:0,max:10000,step:10,v:114,f:v=>nf(v,0)+" ft"},{k:"qnh",ar:"QNH",min:960,max:1050,step:1,v:1003,f:v=>nf(v,0)+" hPa"},{k:"oat",ar:"درجة الحرارة الخارجية",min:-30,max:55,step:1,v:48,f:v=>nf(v,0)+" °C"}],
  pre:[{ar:"صيف بغداد",set:{elev:114,qnh:1003,oat:48}},{ar:"يوم قياسي",set:{elev:0,qnh:1013,oat:15}},{ar:"مطار مرتفع وحار",set:{elev:5400,qnh:1018,oat:35}},{ar:"شتاء بارد",set:{elev:114,qnh:1030,oat:2}}],
  calc(st){ const elm=st.elev*0.3048, ps=st.qnh*Math.pow(1-2.25577e-5*elm,5.25588);
    st.PA=(1-Math.pow(ps/1013.25,0.190263))/2.25577e-5/0.3048;
    st.dAt=o=>{ const rho=ps*100/(287.05*(o+273.15)), sig=rho/1.225; return {sig,da:(1-Math.pow(sig,1/4.25588))/2.25577e-5/0.3048}; };
    const r=st.dAt(st.oat); st.sig=r.sig; st.DA=r.da; st.isaT=15-1.98*st.PA/1000; st.DAr=st.PA+120*(st.oat-st.isaT); },
  scene(g,r,st,C){ const R=Math.min(r.w*0.22,r.h*0.3), y=r.y+r.h*0.38;
    const alt=(cx,v,set,t)=>{ kGauge(g,cx,y,R,((v%1000)+1000)%1000,0,1000,C,{a0:-90,sw:360,step:100,lf:x=>x>=1000?"":nf(x/100,0),val:nf(v,0)+" ft"}); ltx(g,set,cx,y+R+29,{c:C.muted,s:10,m:true}); ltx(g,t,cx,y-R-12,{c:C.muted,s:10,rtl:true}); };
    alt(r.x+r.w*0.25,st.elev,"QNH "+st.qnh,"ارتفاع المطار"); alt(r.x+r.w*0.75,st.PA,"1013 hPa","الارتفاع الضغطي");
    const by=r.y+r.h*0.88, bw=r.w*0.86, bx=r.x+r.w*0.07, mx=Math.max(12000,st.DA*1.1);
    kBar(g,bx,by,bw,10,st.DA/mx,st.DA>st.elev+1500?"power":"ctrl",C,"ارتفاع الكثافة "+nf(st.DA,0)+" ft");
    lline(g,[[bx+bw*st.elev/mx,by-4],[bx+bw*st.elev/mx,by+14]],C.ink,2); },
  plot(st){ const f=o=>st.dAt(o).da, lo=Math.min(f(-30),st.PA)-800, hi=Math.max(f(55),st.PA)+800;
    return {x:[-30,55],y:[lo,hi],xl:"درجة الحرارة °C",yl:"ارتفاع الكثافة ft",curves:[{f,c:"hyd"}],hl:[{y:st.PA,t:"PA"}],vl:[{x:st.isaT}],dots:[{x:st.isaT,y:lo+(hi-lo)*0.04,r:0.01,c:"muted",t:"ISA"},{x:st.oat,y:st.DA}]}; },
  ro(st){ return [["الارتفاع الضغطي PA",nf(st.PA,0)+" ft"],["حرارة ISA عند المطار",nf(st.isaT,1)+" °C"],["ارتفاع الكثافة",nf(st.DA,0)+" ft"],["بقاعدة الإبهام",nf(st.DAr,0)+" ft"],["σ = ρ/ρ₀",nf(st.sig,3)],["أقصى قدرة لمحرك السيسنا (تقدير)",st.sig<1?nf(itfPow(st.sig)*100,0)+"%":"100% أو أكثر"]]; },
  eq:["PA ≈ ارتفاع المطار + 27 × (1013 − QNH) ft","DA ≈ PA + 120 × (OAT − ISA) ft","σ = ρ/ρ₀ ، والسرعة الحقيقية = المؤشرة ÷ √σ تقريباً","P/P₀ ≈ 1.132 σ − 0.132 (محرك بلا شاحن توربيني)"],
  note:["بظهيرة صيف بغداد (48 درجة) يصل ارتفاع الكثافة إلى أكثر من 4,000 قدم رغم أن المطار قرب مستوى البحر. فيطول إقلاع السيسنا ويضعف صعودها، ولهذا يُحسب الأداء قبل كل رحلة.","أرقام دليل السيسنا 172S عند سطح البحر بأقصى وزن: دحرجة الإقلاع من مدرج قصير (قلابات 10°، مدرج معبّد مستوٍ وجاف، بلا ريح) 925 قدماً عند حرارة 10 درجات و1,150 قدماً عند 40 درجة. وأقصى معدل صعود ينزل من 785 قدماً بالدقيقة عند صفر درجة إلى 645 عند 40. آخر عمود بالجدولين 40 درجة، فاليوم الأحر خارج الجدول.","الحسابات هنا للهواء الجاف؛ الرطوبة تزيد ارتفاع الكثافة قليلاً."],
  quiz:[{q:"في يوم حار جداً، ارتفاع الكثافة:",o:["أقل من ارتفاع المطار","أعلى من ارتفاع المطار","يساويه دائماً"],a:1,why:"الهواء الحار أقل كثافة، فتتصرف الطائرة كأنها أعلى."},
        {q:"مقياس الارتفاع المضبوط على 1013 hPa يقرأ:",o:["الارتفاع الحقيقي","الارتفاع الضغطي","ارتفاع الكثافة"],a:1,why:"1013.25 هو ضغط سطح البحر القياسي، فالقراءة هي الارتفاع الضغطي."}],
  show:{ar:"اعرض شاشات القمرة على الطائرة",c7:["g1000_displays_gi275"]},
  ref:"الموضوع المقابل: الغلاف الجوي القياسي ومقاييس الارتفاع (Altimeters)."
});
LK("itf",{
  ar:"السرعات: المؤشرة والمعايرة والمكافئة والحقيقية وماخ", en:"Airspeeds: IAS, CAS, EAS, TAS and Mach",
  alt:"مؤشر سرعة إبرته على السرعة المؤشرة، وصناديق تعرض المعايرة والمكافئة والحقيقية ورقم ماخ، ومنحنيات السرعات مع الارتفاع",
  intro:["مؤشر السرعة يقيس فرق الضغط بين أنبوب بيتو والضغط الساكن، فهو يعرض سرعة «تشعر بها» الطائرة لا سرعتها الحقيقية. بعد تصحيح أخطاء الموضع نحصل على السرعة المعايرة CAS، وبعد تصحيح الانضغاط على السرعة المكافئة EAS.",
         "السرعة الحقيقية TAS أكبر كلما صعدنا لأن الهواء أخف. فإذا صعدت السيسنا بسرعة معايرة ثابتة تزيد سرعتها الحقيقية ويزيد رقم ماخ، لكنه يبقى صغيراً: حوالي 0.2 بالتطواف. لذلك تصحيح الانضغاط عندها صغير جداً، والسرعة المكافئة تساوي المعايرة تقريباً."],
  ctl:[{k:"cas",ar:"السرعة المعايرة CAS",min:53,max:160,step:1,v:109,f:v=>nf(v,0)+" kt"},{k:"alt",ar:"الارتفاع الضغطي",min:0,max:14000,step:250,v:6000,f:v=>nf(v,0)+" ft"},{k:"dev",ar:"الانحراف عن ISA",min:-20,max:30,step:1,v:0,f:v=>(v>0?"+":"")+nf(v,0)+" °C"}],
  pre:[{ar:"اقتراب بلا قلابات",set:{cas:70,alt:1000}},{ar:"صعود",set:{cas:78,alt:3000}},{ar:"تطواف على 6,000 قدم",set:{cas:109,alt:6000}}],
  calc(st){ const p0=101325, a0=340.294;
    st.at=altft=>{ const s=isa(altft*0.3048), T=s.T+st.dev, p=s.p, a=Math.sqrt(1.4*287.05*T), rho=p/(287.05*T), V=st.cas/KT, qc=p0*(Math.pow(1+0.2*(V/a0)**2,3.5)-1), M=Math.sqrt(5*(Math.pow(qc/p+1,2/7)-1)), tas=M*a; return {M,tas:tas*KT,eas:tas*Math.sqrt(rho/1.225)*KT,a:a*KT}; };
    Object.assign(st,st.at(st.alt)); st.ias=lcsIas(st.cas); },
  /* the speed marks of the 172S on its indicator (KIAS): green 48-129, yellow 129-163, red line 163, white 40-85 */
  scene(g,r,st,C){ const R=Math.min(r.w*0.26,r.h*0.36), cx=r.x+r.w*0.27, cy=r.y+r.h*0.45, ang=v=>(135+v/200*270)*D2R;
    kGauge(g,cx,cy,R,st.ias,0,200,C,{step:40,minor:4,arcs:[{from:48,to:129,c:"#3cb371"},{from:129,to:163,c:"#e0b43c"}],label:"KIAS",ly:0.62,val:"IAS "+nf(st.ias,0)+" kt"});
    g.save(); g.strokeStyle="#e8edf2"; g.lineWidth=R*0.045; g.beginPath(); g.arc(cx,cy,R*0.94,ang(40),ang(85)); g.stroke(); g.restore(); lline(g,[[cx+Math.cos(ang(163))*R*0.76,cy+Math.sin(ang(163))*R*0.76],[cx+Math.cos(ang(163))*R*0.95,cy+Math.sin(ang(163))*R*0.95]],"#d9534f",3);
    const bx=r.x+r.w*0.57, bw=r.w*0.43, rows=[["CAS",nf(st.cas,0)+" kt"],["EAS",nf(st.eas,0)+" kt"],["TAS",nf(st.tas,0)+" kt"],["M",nf(st.M,2)]];
    rows.forEach(([k,v],i)=>{ const h=r.h*0.15, y=r.y+r.h*0.1+i*r.h*0.18; kBox(g,bx,y,bw,h,"#1d242b",C,"",{stroke:"#5d6873"}); ltx(g,k,bx+6,y+h/2,{c:"#9fb0bf",s:10,a:"left",m:true}); ltx(g,v,bx+bw-6,y+h/2,{c:i===3?"#7fe08a":"#ffffff",s:12,w:600,a:"right",m:true}); }); },
  plot(st){ return {x:[0,14000],y:[40,220],xt:[0,5000,10000],xf:v=>v?nf(v/1000,0)+"k":"0",yt:[50,100,150,200],xl:"الارتفاع ft",yl:"kt",curves:[{f:h=>st.at(h).tas,c:"power"},{f:h=>st.at(h).eas,c:"ctrl"},{f:()=>st.cas,c:"muted",dash:[5,4]}],
    dots:[{x:st.alt,y:st.tas,c:"power"},{x:st.alt,y:st.eas,c:"ctrl"}],leg:[{c:"power",t:"TAS"},{c:"ctrl",t:"EAS"},{c:"muted",t:"CAS",dash:[5,4]}]}; },
  ro(st){ return [["السرعة المؤشرة IAS",nf(st.ias,0)+" kt"],["السرعة المكافئة EAS",nf(st.eas,1)+" kt"],["السرعة الحقيقية TAS",nf(st.tas,0)+" kt"],["رقم ماخ",nf(st.M,3)],["سرعة الصوت هنا",nf(st.a,0)+" kt"]]; },
  eq:["q_c = p₀[(1 + 0.2 (CAS/a₀)²)^3.5 − 1]","M = √(5[(q_c/p + 1)^(2/7) − 1])","TAS = M · a ، EAS = TAS · √σ"],
  note:["جدول المعايرة بدليل السيسنا 172S والقلابات مرفوعة: 50 عقدة مؤشرة تقابل 56 معايرة، و70 تقابل 70، و100 تقابل 97، و130 تقابل 127، و160 تقابل 157.","عند سقف خدمة السيسنا (14,000 قدم) السرعة الحقيقية أكبر من المعايرة بحوالي 24%.","الطائرة تنهار عند نفس السرعة المكافئة تقريباً على أي ارتفاع (بنفس الوزن وبدون ميلان)، لذلك يطير الطيار بالمؤشرة لا بالحقيقية."],
  quiz:[{q:"السيسنا تصعد بسرعة معايرة ثابتة. سرعتها الحقيقية ورقم ماخ:",o:["يقلّان","يزيدان","يبقيان ثابتين"],a:1,why:"الهواء يخفّ كلما صعدت فتزيد السرعة الحقيقية، وسرعة الصوت تقل مع البرودة، فيزيد رقم ماخ كذلك."},
        {q:"أي سرعة تحدد الرفع والحمل على الهيكل؟",o:["الحقيقية TAS","المكافئة EAS","الأرضية GS"],a:1,why:"الضغط الديناميكي ½ρ₀EAS² هو ما يولّد القوى الهوائية."}],
  show:{ar:"اعرض أنبوب بيتو على الطائرة",c7:["pitot_static"]},
  ref:"الموضوع المقابل: قياس السرعة الجوية (Measurement of Airspeed)."
});
LK("itf",{
  ar:"مقاطع NACA ذات الأرقام الأربعة", en:"NACA four-digit airfoils",
  alt:"مقطع جناح NACA مرسوم مع خط التحدب وخط الوتر، ومنحنى معامل الرفع مع زاوية الهجوم مقارنة بالمقطع المتماثل",
  intro:["سلسلة NACA ذات الأرقام الأربعة طريقة قديمة وواضحة لتسمية المقطع: الرقم الأول أقصى تحدب بالنسبة المئوية من الوتر، والثاني مكانه بالأعشار، والأخيران أقصى سماكة بالنسبة المئوية. فالمقطع 2412 تحدبه 2% عند 40% وسماكته 12%، وهو من المقاطع المعروفة بالطائرات الصغيرة. لذلك نبدأ به هنا كمثال، لأن دليل السيسنا 172S ما يذكر اسم مقطع جناحها.",
         "التحدب يجعل المقطع يولّد رفعاً حتى عند زاوية هجوم صفر، فتصبح «زاوية الرفع الصفري» سالبة، ويظهر عزم يدير الأنف للأسفل. السماكة لا تغيّر الرفع كثيراً في النظرية الرقيقة لكنها تؤثر على الانهيار والسحب والمتانة."],
  ctl:[{k:"m",ar:"أقصى تحدب",min:0,max:9,step:1,v:2,f:v=>nf(v,0)+"%"},{k:"p",ar:"مكان أقصى تحدب",min:1,max:9,step:1,v:4,f:v=>nf(v*10,0)+"%"},{k:"th",ar:"أقصى سماكة",min:6,max:24,step:1,v:12,f:v=>nf(v,0)+"%"},{k:"al",ar:"زاوية الهجوم",min:-6,max:12,step:0.5,v:4,f:v=>nf(v,1)+"°"}],
  pre:[{ar:"NACA 0012",set:{m:0,p:4,th:12}},{ar:"NACA 2412",set:{m:2,p:4,th:12}},{ar:"NACA 4415",set:{m:4,p:4,th:15}},{ar:"NACA 6409",set:{m:6,p:4,th:9}}],
  calc(st){ const m=st.m/100, p=st.p/10, dz=x=>m===0?0:(x<p?2*m/(p*p)*(p-x):2*m/((1-p)*(1-p))*(p-x)); let i0=0,i1=0,i2=0; const N=400;
    for(let i=0;i<N;i++){ const th=(i+0.5)/N*Math.PI, x=(1-Math.cos(th))/2, d=dz(x)*Math.PI/N; i0+=d*(Math.cos(th)-1); i1+=d*Math.cos(th); i2+=d*Math.cos(2*th); }
    st.aL0=-i0/Math.PI/D2R; const A1=2/Math.PI*i1, A2=2/Math.PI*i2; st.cm=Math.PI/4*(A2-A1); st.cl=2*Math.PI*(st.al-st.aL0)*D2R; st.rle=1.1019*(st.th/100)**2*100;
    st.name="NACA "+st.m+(st.m?st.p:0)+String(st.th).padStart(2,"0"); },
  scene(g,r,st,C){ const ch=r.w*0.84, ox=r.x+r.w*0.08, oy=r.y+r.h*0.55;
    const P=kFoil(g,ox,oy,ch,st.al,C,{m:st.m/100,p:st.p/10,t:st.th/100,camber:true});
    if(st.m>0){ const q=P(st.p/10,P.yc(st.p/10)); ldot(g,q[0],q[1],4,C.power); ltx(g,"أقصى تحدب",q[0],q[1]-14,{c:C.power,s:10,rtl:true}); }
    const q2=P(0.3,P.yc(0.3)+P.yt(0.3)), q3=P(0.3,P.yc(0.3)-P.yt(0.3)); lline(g,[q2,q3],C.hyd,1.5); ltx(g,nf(st.th,0)+"%",q3[0],q3[1]+12,{c:C.hyd,s:10,m:true});
    ltx(g,st.name,r.x+r.w*0.5,r.y+16,{s:16,w:600,m:true}); larrow(g,r.x+4,oy+r.h*0.25,r.x+44,oy+r.h*0.25,C.muted,1.5,6); ltx(g,"الهواء",r.x+24,oy+r.h*0.25+14,{c:C.muted,s:10,rtl:true}); },
  plot(st){ return {x:[-8,14],y:[-0.8,2],xl:"α (°)",yl:"c_l",curves:[{f:a=>2*Math.PI*(a-st.aL0)*D2R,c:"hyd"},{f:a=>2*Math.PI*a*D2R,c:"muted",dash:[5,4]}],
    hl:[{y:0,c:"line",dash:[2,3]}],dots:[{x:st.aL0,y:0,c:"power",t:"α₀"},{x:st.al,y:st.cl,c:"accent"}],leg:[{c:"hyd",t:st.name},{c:"muted",t:"متماثل",dash:[5,4]}]}; },
  ro(st){ return [["المقطع",st.name],["زاوية الرفع الصفري",nf(st.aL0,2)+"°"],["c_l عند α",nf(st.cl,2)],["c_m حول ربع الوتر",nf(st.cm,3)],["نصف قطر الحافة الأمامية",nf(st.rle,2)+"% c"]]; },
  eq:["y_c = (m/p²)(2px − x²) قبل p ، و y_c = (m/(1−p)²)[(1−2p) + 2px − x²] بعده","α_L0 = −(1/π)∫ (dz/dx)(cos θ − 1) dθ","c_m,c/4 = (π/4)(A₂ − A₁)"],
  note:["القيم هنا من نظرية المقطع الرقيق، وهي قريبة من الاختبار حتى قبل الانهيار بقليل.","زاوية الهجوم هنا هي الزاوية بين خط الوتر والهواء، وليست زاوية أنف الطائرة مع الأفق.","إذا كان التحدب صفراً يصير الرقم الثاني صفراً كذلك، مثل 0012: مقطع متماثل ما عنده مكان تحدب.","أرقام NACA ما زالت شائعة في الطائرات الصغيرة. والطائرات السريعة تستخدم مقاطع أحدث مصممة بالحاسوب."],
  quiz:[{q:"ماذا يعني الرقم 12 في NACA 2412؟",o:["التحدب 12%","السماكة 12% من الوتر","زاوية الهجوم 12°"],a:1,why:"آخر رقمين هما أقصى سماكة كنسبة من الوتر."},
        {q:"زيادة التحدب تجعل زاوية الرفع الصفري:",o:["أكثر سالبية","موجبة","صفراً"],a:0,why:"المقطع المتحدب يرفع عند α = 0، فيجب خفض الأنف أكثر ليختفي الرفع."}],
  show:{ar:"اعرض ضلع الجناح على الطائرة",c7:["wing_rib"]},
  ref:"الموضوع المقابل: تسمية المقاطع وخصائصها (Airfoil Nomenclature)."
});
LK("itf",{
  ar:"نفق الرياح: الفنتوري وسرعة قسم الاختبار", en:"Low-speed wind tunnel and the Venturi",
  alt:"نفق رياح بغرفة تهدئة ثم تضييق ثم قسم اختبار، وجزيئات تسرع في الجزء الضيق، ومانومتر على شكل U يعرض فرق الضغط",
  intro:["في نفق الرياح يمر الهواء من غرفة واسعة إلى قسم ضيق، فتزيد سرعته بنسبة تضييق المساحة (معادلة الاستمرارية)، وينخفض ضغطه (برنولي). قياس فرق الضغط بين الجزأين يعطي سرعة الهواء في قسم الاختبار.",
         "يقاس فرق الضغط بمانومتر: أنبوب على شكل U فيه ماء، يرتفع الماء في جهة الضغط المنخفض. كل مليمتر ماء يساوي نحو 9.8 باسكال. وهذا المبدأ نفسه في أنبوب الفنتوري الذي كان يشغّل بعض أجهزة الطائرات القديمة."],
  ctl:[{k:"cr",ar:"نسبة التضييق A₁/A₂",min:3,max:12,step:0.5,v:8,f:v=>nf(v,1)},{k:"dh",ar:"فرق ارتفاع الماء",min:10,max:400,step:5,v:120,f:v=>nf(v,0)+" mm"},{k:"ch",ar:"وتر النموذج",min:0.1,max:0.5,step:0.01,v:0.25,f:v=>nf(v,2)+" m"}],
  calc(st){ st.dp=1000*9.81*st.dh/1000; st.V2=Math.sqrt(2*st.dp/(1.225*(1-1/(st.cr*st.cr)))); st.V1=st.V2/st.cr; st.Re=1.225*st.V2*st.ch/1.79e-5; },
  scene(g,r,st,C){ const cy=r.y+r.h*0.34, H1=r.h*0.44, H2=H1/Math.sqrt(st.cr), x0=r.x+4, x1=r.x+r.w*0.3, x2=r.x+r.w*0.45, x3=r.x+r.w*0.72, x4=r.x+r.w*0.98;
    const top=x=>x<x1?cy-H1/2:x<x2?cy-H1/2+(H1-H2)/2*(1-Math.cos(Math.PI*(x-x1)/(x2-x1)))/2:x<x3?cy-H2/2:cy-H2/2-(x-x3)/(x4-x3)*(H1-H2)*0.3;
    g.fillStyle=mixC(C.panel,C.hyd,0.08); g.beginPath(); for(let x=x0;x<=x4;x+=4) g.lineTo(x,top(x)); for(let x=x4;x>=x0;x-=4) g.lineTo(x,2*cy-top(x)); g.closePath(); g.fill();
    const tl=[], bl=[]; for(let x=x0;x<=x4;x+=4){ tl.push([x,top(x)]); bl.push([x,2*cy-top(x)]); } lline(g,tl,C.ink,2); lline(g,bl,C.ink,2);
    for(let k=0;k<5;k++){ const f=(k+0.5)/5; let x=x0+((st.t*40*(1+k*0.13))%(x4-x0)); for(let j=0;j<3;j++){ const xx=x0+((x-x0+j*(x4-x0)/3)%(x4-x0)), w=cy-top(xx); ldot(g,xx,cy-w+2*w*f,2,C.hyd,0.8); } }
    const mc=(x2+x3)/2; kFoil(g,mc-r.w*0.06,cy,r.w*0.12,4,C,{m:0.02,t:0.12});
    ltx(g,"غرفة التهدئة",(x0+x1)/2,cy-H1/2-10,{c:C.muted,s:10,rtl:true}); ltx(g,"قسم الاختبار",mc,cy-H2/2-10,{c:C.muted,s:10,rtl:true});
    const my=r.y+r.h*0.9, ux=r.x+r.w*0.36, uw=r.w*0.12, hpx=Math.min(r.h*0.18,st.dh*0.12);
    lline(g,[[(x0+x1)/2,cy+H1/2],[(x0+x1)/2,my-r.h*0.22],[ux,my-r.h*0.22],[ux,my]],C.muted,1.2); lline(g,[[mc,cy+H2/2],[mc,my-r.h*0.26],[ux+uw,my-r.h*0.26],[ux+uw,my]],C.muted,1.2);
    g.strokeStyle=C.ink; g.lineWidth=1.5; g.beginPath(); g.moveTo(ux,my-r.h*0.2); g.lineTo(ux,my); g.arc(ux+uw/2,my,uw/2,Math.PI,0,true); g.lineTo(ux+uw,my-r.h*0.2); g.stroke();
    g.fillStyle=C.hyd; g.fillRect(ux-2,my-r.h*0.06+hpx/2,4,r.h*0.06-hpx/2+2); g.fillRect(ux+uw-2,my-r.h*0.06-hpx/2,4,r.h*0.06+hpx/2+2);
    ltx(g,"Δh = "+nf(st.dh,0)+" mm",ux+uw+10,my-r.h*0.05,{s:11,a:"left",m:true}); },
  plot(st){ const f=h=>Math.sqrt(2*1000*9.81*h/1000/(1.225*(1-1/(st.cr*st.cr)))); return {x:[0,400],y:[0,90],xl:"Δh (mm ماء)",yl:"V m/s",curves:[{f,c:"hyd"}],dots:[{x:st.dh,y:st.V2,t:nf(st.V2,1)+" m/s"}]}; },
  ro(st){ return [["فرق الضغط",nf(st.dp,0)+" Pa"],["سرعة قسم الاختبار",nf(st.V2,1)+" m/s ("+nf(st.V2*3.6,0)+" km/h)"],["سرعة غرفة التهدئة",nf(st.V1,2)+" m/s"],["رينولدز النموذج",sci(st.Re,2)]]; },
  eq:["A₁V₁ = A₂V₂","p₁ − p₂ = ½ρ(V₂² − V₁²)","V₂ = √(2Δp / (ρ[1 − (A₂/A₁)²]))"],
  note:["رقم رينولدز للنموذج الصغير أقل بكثير من الطائرة الحقيقية، ولهذا تُصحَّح نتائج الأنفاق قبل استخدامها.","نسبة التضييق الكبيرة تهدّئ الاضطراب وتجعل الهواء في قسم الاختبار أكثر انتظاماً."],
  quiz:[{q:"إذا ضاعفت فرق الضغط، سرعة قسم الاختبار:",o:["تتضاعف","تزيد بمعامل √2","لا تتغيّر"],a:1,why:"V ∝ √Δp."},
        {q:"لماذا يرتفع الماء في جهة قسم الاختبار؟",o:["لأن ضغطه أعلى","لأن ضغطه أقل","بسبب الحرارة"],a:1,why:"الهواء أسرع هناك فضغطه الساكن أقل."}],
  ref:"الموضوع المقابل: نفق الرياح منخفض السرعة (Low-Speed Wind Tunnels)."
});
/* what LK() draws for a lesson of the kit (its layout, 074-p6t.js), for the lessons below that add their own labels to the plot:
   gives back the plot's rectangle and its scales */
function itfKit(l,g,W,H,st,C){ const narrow=W<560, pw=l.pw||0.42, pr={x:W*(1-pw)+(narrow?24:46),y:H*0.12,w:W*pw-(narrow?30:58),h:H*0.68};
  g.save(); g.beginPath(); g.rect(0,0,W*(1-pw)+(narrow?6:14),H); g.clip(); l.scene(g,{x:W*0.02,y:H*0.04,w:W*(1-pw)-W*0.04,h:H*0.92},st,C,W,H); g.restore();
  return {P:kPlot(g,pr,l.plot(st,C),C),pr}; }
LK("itf",{
  ar:"القدرة المطلوبة والتحمّل لطائرة بمروحة", en:"Power required and endurance of a propeller airplane",
  alt:"منحنى القدرة المطلوبة مع السرعة وخط القدرة المتاحة، مع نقاط أقل قدرة وأفضل مدى والسرعة القصوى",
  intro:["لطائرة المروحة مثل السيسنا 172S نتكلم عن القدرة (الدفع × السرعة). القدرة المطلوبة كبيرة عند السرعات البطيئة بسبب السحب المستحث، وكبيرة عند السرعات العالية بسبب السحب الطفيلي، وبينهما قاع واضح.",
         "عند قاع المنحنى تستهلك الطائرة أقل وقود في الساعة: هذه سرعة أطول تحمّل. أما أفضل مدى لطائرة المروحة فعند أقل سحب، أي حيث يمس خط من نقطة الصفر المنحنى. الفرق بين القدرة المتاحة والمطلوبة هو ما يصعد بالطائرة."],
  ctl:[{k:"W",ar:"كتلة الطائرة",min:807,max:1157,step:10,v:1157,f:v=>nf(v,0)+" kg ("+nf(Math.round(v/4.5359237)*10,0)+" lb)"},{k:"cd0",ar:"معامل السحب الطفيلي C_D0",min:0.025,max:0.05,step:0.001,v:0.033,f:v=>nf(v,3)},
       {k:"AR",ar:"نسبة الباع",min:5,max:12,step:0.1,v:7.5,f:v=>nf(v,1)},{k:"P",ar:"قدرة المحرك عند سطح البحر",min:60,max:200,step:1,v:134,f:v=>nf(v,0)+" kW ("+nf(v/0.7457,0)+" hp)"},{k:"alt",ar:"الارتفاع",min:0,max:14000,step:500,v:0,f:v=>nf(v,0)+" ft"}],
  /* the Cessna's wing and drag (LCS), its engine and propeller as in itf 5 (itfPow, itfEta: fitted to the manual's climb table).
     The rate of climb is the best over the speeds above the stall; with the manual's 1157 kg this gives 724 ft/min at sea level (table: 730)
     and 291 at 10,000 ft (table: 315) */
  calc(st){ const S=LCS.S, rho=isa(st.alt*0.3048).rho, sg=rho/1.225, k=1/(Math.PI*LCS.e*st.AR), Wn=st.W*G0;
    st.Pr=V=>0.5*rho*V**3*S*st.cd0+k*Wn*Wn/(0.5*rho*V*S); st.Pe=st.P*1000*itfPow(sg); st.PaV=V=>itfEta(V)*st.Pe;
    st.Vs=Math.sqrt(2*Wn/(rho*S*LCS.cl0)); st.Vmd=Math.sqrt(2*Wn/(rho*S))*Math.pow(k/st.cd0,0.25); const v0=st.Vmd/Math.pow(3,0.25); st.low=v0<st.Vs; st.Vmp=Math.max(v0,st.Vs); st.Pmin=st.Pr(st.Vmp);
    let b=-1e9; st.Vy=st.Vs; for(let V=st.Vs;V<80;V+=0.2){ const x=st.PaV(V)-st.Pr(V); if(x>b){ b=x; st.Vy=V; } } st.roc=b/Wn; st.Vmax=b>0?kRoot(V=>st.Pr(V)-st.PaV(V),st.Vy,120):NaN; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.22, s=Math.min(r.w*0.72,r.h*0.8);
    lplane(g,cx,cy,s,-2-clamp(st.roc,0,6)-Math.sin(st.t*1.3)*0.8,C,{flip:true,c7:1});
    const bx=r.x+r.w*0.06, bw=r.w*0.88, P=st.P*1000, b=(y,p,c,t)=>kBar(g,bx,r.y+r.h*y,bw,10,p/P,c,C,t+" "+nf(p/1000,0)+" kW");
    b(0.56,st.Pe,"fuel","أقصى قدرة للمحرك هنا"); b(0.76,st.PaV(st.Vy),"accent","المفيد منها للطيران"); b(0.96,st.Pr(st.Vy),"ctrl","الطيران المستوي يحتاج"); },
  plot(st){ const kt=v=>v*KT; return {x:[40,160],y:[0,Math.max(st.PaV(72),st.Pr(125/KT))/1000*1.12],xt:[60,100,140],xl:"السرعة الحقيقية kt",yl:"kW",
    curves:[{f:v=>st.Pr(v/KT)/1000,c:"hyd"},{f:v=>st.PaV(v/KT)/1000,c:"accent",dash:[5,4]},{f:v=>st.Pr(st.Vmd)/st.Vmd*v/KT/1000,c:"muted",dash:[2,3]}],band:[{x0:40,x1:kt(st.Vs),c:"power"}],
    dots:[{x:kt(st.Vmp),y:st.Pmin/1000,c:"ctrl"},{x:kt(st.Vmd),y:st.Pr(st.Vmd)/1000,c:"power"},...(isFinite(st.Vmax)?[{x:kt(st.Vmax),y:st.PaV(st.Vmax)/1000,c:"accent"}]:[])]}; },
  draw(g,W,H,st,C){ const {P,pr}=itfKit(this,g,W,H,st,C), t=(s,V,p,dx,dy,c,m)=>ltx(g,s,clamp(P.X(V*KT)+dx,pr.x+30,pr.x+pr.w-16),clamp(P.Y(p/1000)+dy,pr.y+8,pr.y+pr.h-7),{c:C[c],s:10,w:600,m,rtl:!m,bg:C.panel});
    t("تحمّل",st.Vmp,st.Pmin,0,17,"ctrl"); t("مدى",st.Vmd,st.Pr(st.Vmd),6,-15,"power"); if(isFinite(st.Vmax)) t("Vmax",st.Vmax,st.PaV(st.Vmax),-14,-15,"accent",true); },
  ro(st){ return [["سرعة أطول تحمّل",st.low?"أبطأ من سرعة الانهيار":nf(st.Vmp*KT,0)+" kt"],["سرعة أفضل مدى",nf(st.Vmd*KT,0)+" kt"],["السرعة القصوى (تقريبية)",isFinite(st.Vmax)?nf(st.Vmax*KT,0)+" kt":"لا تطير أفقياً"],["أقصى معدل صعود",nf(Math.max(0,st.roc)*196.85,0)+" ft/min"]]; },
  eq:["P_R = ½ρV³S C_D0 + 2kW² / (ρVS)","V(أقل قدرة) = V(أقل سحب) / 3^¼","معدل الصعود = (P_A − P_R) / W","P_A = η · P"],
  note:["كل السرعات هنا حقيقية، والقلابات مرفوعة. والمنطقة الحمراء تحت سرعة الانهيار.","المختبر تقدير مضبوط على جدول التسلق بدليل السيسنا 172S. بأقصى وزن يعطي 724 قدماً بالدقيقة عند سطح البحر والدليل يقول 730، ويعطي 291 على 10,000 قدم والدليل يقول 315. لكن أقصى سرعة بالمختبر تقل عن الدليل كلما ارتفعت: على 10,000 قدم تطلع 117 عقدة، أقل من جدول التطواف بحوالي 6 عقد.","كفاءة المروحة تتغيّر مع السرعة: قليلة بالبداية، وتكبر إلى سرعة معيّنة، وبعدها تنزل، لأن مروحة السيسنا ثابتة الخطوة. لذلك خط القدرة المتاحة ما هو مستوي.","أشرطة القدرة بالرسم محسوبة عند سرعة أقصى معدل صعود. والفرق بين أول شريطين مو كله من المروحة: أقصى قدرة للمحرك تكون عند 2,700 دورة بالدقيقة، ومع مروحة ثابتة الخطوة ما يوصل المحرك لهذه الدورات بالصعود.","سرعة أطول تحمّل قريبة من سرعة الانهيار، فالطيار عملياً يطير أسرع منها شوية.","مع الارتفاع يقل الفرق بين المنحنيين حتى ينعدم عند السقف المطلق. وسقف الخدمة أوطأ منه: عنده تبقى الطائرة تصعد 100 قدم بالدقيقة، وهو 14,000 قدم للسيسنا بالدليل."],
  quiz:[{q:"أطول بقاء في الجو لطائرة المروحة يكون عند:",o:["أقل سحب","أقل قدرة مطلوبة","أعلى سرعة"],a:1,why:"استهلاك الوقود يتناسب مع القدرة لمحرك المكبس."},
        {q:"أفضل مدى لطائرة المروحة يكون عند:",o:["أقل قدرة","أقل سحب، أي أكبر L/D","السرعة القصوى"],a:1,why:"الوقود لكل كيلومتر يتناسب مع P/V = D."}],
  show:{ar:"اعرض المحرك على الطائرة",c7:["engine_io360"]},
  ref:"الموضوع المقابل: القدرة المطلوبة والمتاحة (Power Required and Power Available)."
});
LK("itf",{
  ar:"التحمّل للطائرة النفاثة وسرعة الانتظار", en:"Jet endurance and holding speed",
  alt:"نمط انتظار بيضوي تدور فيه طائرة، ومنحنى استهلاك الوقود بالساعة مع السرعة وأدنى نقطة عند سرعة أقل سحب",
  intro:["عندما تنتظر الطائرة دورها للهبوط يريد الطيار أن يبقى أطول وقت بأقل وقود. للمحرك النفاث يتناسب الاستهلاك مع الدفع، والدفع المطلوب أقل ما يمكن عند أقل سحب، أي عند أكبر نسبة رفع إلى سحب.",
         "معادلة بريغيه للتحمّل تقول إن الزمن يتناسب مع L/D ويقل مع استهلاك المحرك، ويعتمد على لوغاريتم نسبة الوزن قبل وبعد. لذلك تنتظر الطائرات على ارتفاع متوسط وبسرعة قريبة من سرعة أقل سحب."],
  ctl:[{k:"m",ar:"الكتلة",min:50,max:79,step:0.5,v:65,f:v=>nf(v,1)+" t"},{k:"alt",ar:"ارتفاع الانتظار",min:5000,max:25000,step:500,v:15000,f:v=>nf(v,0)+" ft"},{k:"F",ar:"الوقود المتاح للانتظار",min:500,max:8000,step:100,v:3000,f:v=>nf(v,0)+" kg"},{k:"cd0",ar:"C_D0",min:0.018,max:0.03,step:0.001,v:0.022,f:v=>nf(v,3)}],
  calc(st){ const S=124.6, k=1/(Math.PI*0.8*9.45), at=isa(st.alt*0.3048), W=st.m*1000*G0, tsfc=1.5e-5;
    st.D=V=>0.5*at.rho*V*V*S*st.cd0+k*W*W/(0.5*at.rho*V*V*S); st.Vmd=Math.sqrt(2*W/(at.rho*S))*Math.pow(k/st.cd0,0.25); st.E=1/(2*Math.sqrt(k*st.cd0));
    st.ff=V=>tsfc*st.D(V)*3600; st.ffmin=st.ff(st.Vmd); st.tE=st.E/(tsfc*G0)*Math.log(W/(W-st.F*G0))/60; st.ias=st.Vmd*Math.sqrt(at.rho/1.225)*KT; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.45, L=r.w*0.28, R=r.h*0.2, per=2*L+2*Math.PI*R, d=(st.t*0.12*per)%per;
    g.strokeStyle=C.line; g.lineWidth=1.5; g.setLineDash([5,4]); g.beginPath(); g.moveTo(cx-L/2,cy-R); g.lineTo(cx+L/2,cy-R); g.arc(cx+L/2,cy,R,-Math.PI/2,Math.PI/2); g.lineTo(cx-L/2,cy+R); g.arc(cx-L/2,cy,R,Math.PI/2,Math.PI*1.5); g.stroke(); g.setLineDash([]);
    let x,y,a; if(d<L){ x=cx-L/2+d; y=cy-R; a=0; } else if(d<L+Math.PI*R){ const t=(d-L)/R; x=cx+L/2+Math.sin(t)*R; y=cy-Math.cos(t)*R; a=t; } else if(d<2*L+Math.PI*R){ x=cx+L/2-(d-L-Math.PI*R); y=cy+R; a=Math.PI; } else { const t=(d-2*L-Math.PI*R)/R; x=cx-L/2-Math.sin(t)*R; y=cy+Math.cos(t)*R; a=Math.PI+t; }
    tplane(g,x,y,Math.min(36,r.w*0.1),a,C); ldot(g,cx-L/2,cy-R,4,C.power); ltx(g,"نقطة الانتظار",cx-L/2,cy-R-14,{c:C.power,s:10,rtl:true});
    ltx(g,"IAS ≈ "+nf(st.ias,0)+" kt",cx,r.y+r.h*0.86,{s:13,w:600,m:true}); },
  plot(st){ const lo=st.Vmd*0.6*KT, hi=st.Vmd*1.8*KT; return {x:[lo,hi],y:[0,st.ff(st.Vmd*0.6)*1.1],xl:"TAS kt",yl:"kg/h",curves:[{f:v=>st.ff(v/KT),c:"fuel"}],vl:[{x:st.Vmd*KT,c:"ctrl"}],dots:[{x:st.Vmd*KT,y:st.ffmin,c:"ctrl",t:"أقل استهلاك"}]}; },
  ro(st){ return [["سرعة الانتظار (TAS)",nf(st.Vmd*KT,0)+" kt"],["تقريباً (IAS)",nf(st.ias,0)+" kt"],["L/D الأقصى",nf(st.E,1)],["استهلاك الوقود",nf(st.ffmin,0)+" kg/h"],["زمن الانتظار بالوقود المتاح",nf(st.tE,0)+" min"]]; },
  eq:["t = (1/c)(L/D) ln(W₀/W₁)","الدفع المطلوب الأدنى = W / (L/D)max","(L/D)max = 1 / (2√(k C_D0))"],
  note:["نموذج مبسّط لطائرة بحجم 737-800 باستهلاك ثابت للمحرك؛ أرقام الانتظار الفعلية في دليل الأداء.","يطير الطيار عادة أسرع قليلاً من سرعة أقل سحب لأن الطائرة هناك أقل ثباتاً في السرعة."],
  quiz:[{q:"أطول انتظار للنفاثة يكون عند:",o:["أقل قدرة","أقل سحب (أكبر L/D)","أعلى سرعة"],a:1,why:"استهلاك النفاثة يتناسب مع الدفع، والدفع الأدنى عند أقل سحب."},
        {q:"عندما تخف الطائرة أثناء الانتظار، سرعة أقل سحب:",o:["تزيد","تقل","لا تتغيّر"],a:1,why:"V_md ∝ √W."}],
  show:{ar:"اعرض المحرك",fn:()=>lrnSel("engine")},
  ref:"الموضوع المقابل: التحمّل للطائرات النفاثة (Endurance of Jet Airplanes)."
});
/* weight and balance of the 172S, normal category (data/c172s-training-values.json): arms in inches behind the datum as the manual prints them on its
   Loading Arrangements diagram (NAV III manual, figure 6-5, page 6-13): front seats 37, rear seat 73, baggage A 95 and B 123, fuel 48. The rear seat is not
   station.rear_in, which holds the label «FS 74» of the sample loading problem (its own moment, 24.8 / 340 lb, gives 73). Fuel 6 lb per gallon, limits cg.* and weight.max_takeoff through itfFwd and
   itfMac (057-p6a~framework.js). The empty aircraft (weight.empty_standard 1663 lb) at 38.1 in is an example, not a printed figure */
const ITF_WB={e:1663,ea:38.1,pf:37,pa:73,cf:95,ca:123,fu:48,gal:6,max:2550,bag:120};
const ITF_WBE=[[35,1500],[35,1950],[41,2550],[47.3,2550],[47.3,1500],[35,1500]].map(([i,w])=>[itfMac(i),w]);
LK("itf",{
  ar:"الوزن والتوازن: مركز الثقل ونسبة الوتر المتوسط", en:"Weight and balance: CG and %MAC",
  alt:"جسم طائرة بمناطق الركاب والشحن والوقود ملوّنة حسب الحمل، ومؤشر مركز الثقل على مقياس نسبة الوتر المتوسط، ومخطط الحدود المسموحة",
  intro:["قبل كل رحلة يُحسب مكان مركز الثقل من وزن كل حمل وذراعه: الوزن × الذراع يعطي العزم، ومجموع العزوم ÷ مجموع الأوزان يعطي مكان المركز. ويُكتب كنسبة مئوية من «الوتر الهوائي المتوسط» MAC.",
         "لكل طائرة حدود أمامية وخلفية. المركز الأمامي جداً يجعل رفع الأنف صعباً ويزيد السحب، والخلفي جداً يجعل الطائرة غير مستقرة. لذلك نوزّع الركاب والأمتعة والوقود. وبالسيسنا أثر المقعد الخلفي والأمتعة كبير لأن ذراعها أطول."],
  ctl:[{k:"pf",ar:"المقعدان الأماميان",min:0,max:440,step:10,v:340,f:v=>nf(v,0)+" lb ("+nf(v*0.45359237,0)+" kg)"},{k:"pa",ar:"المقعد الخلفي",min:0,max:400,step:10,v:170,f:v=>nf(v,0)+" lb ("+nf(v*0.45359237,0)+" kg)"},
       {k:"cf",ar:"الأمتعة: المنطقة A",min:0,max:120,step:5,v:30,f:v=>nf(v,0)+" lb"},{k:"ca",ar:"الأمتعة: المنطقة B",min:0,max:50,step:5,v:0,f:v=>nf(v,0)+" lb"},{k:"fu",ar:"الوقود الصالح",min:0,max:53,step:1,v:53,f:v=>nf(v,0)+" gal ("+nf(v*6,0)+" lb)"}],
  pre:[{ar:"أربعة أشخاص وخزانات مليانة",set:{pf:340,pa:340,cf:0,ca:0,fu:53}},{ar:"مدرّب وطالب فقط",set:{pf:340,pa:0,cf:0,ca:0,fu:53}},{ar:"حمل كثير بالخلف",set:{pf:120,pa:400,cf:70,ca:50,fu:10}}],
  calc(st){ const Q=ITF_WB, L=[[Q.e,Q.ea],[st.pf,Q.pf],[st.pa,Q.pa],[st.cf,Q.cf],[st.ca,Q.ca],[st.fu*Q.gal,Q.fu]]; let m=0,mo=0; L.forEach(([w,a])=>{ m+=w; mo+=w*a; });
    st.TOW=m; st.cg=mo/m; st.mac=itfMac(st.cg); const f=st.fu*Q.gal; st.ZFW=m-f; st.zcg=(mo-f*Q.fu)/st.ZFW; st.zmac=itfMac(st.zcg); st.fwd=itfFwd(m);
    st.why=m>Q.max?"خارج الحدود: الوزن زائد":st.cf+st.ca>Q.bag?"خارج الحدود: الأمتعة أكثر من 120 رطلاً":st.cg>ITF_CG.aft?"خارج الحدود: المركز خلفي":st.cg<st.fwd?"خارج الحدود: المركز أمامي":""; st.ok=!st.why; },
  /* the cabin at the scale u (pixels per inch): the loads stand under their true places in the aircraft */
  scene(g,r,st,C){ const Q=ITF_WB, u=Math.min(r.w/190,r.h/222), X=i=>r.x+(i+32)*u, ks=u/0.0254, s=ks*8.28/0.88, y0=r.y+(r.h-206*u)/2, cy=y0+42*u, by=y0+164*u;
    g.save(); g.beginPath(); g.rect(r.x,r.y,r.w-10,r.h); g.clip(); lplane(g,X(0)+(2.9-ITF_CG.dat)*ks,cy,s,0,C,{c7:1}); g.restore();
    const ld=[["أمام",Q.pf,st.pf,C.hyd,0],["وقود",Q.fu,st.fu*Q.gal,C.fuel,1],["خلف",Q.pa,st.pa,C.sys,0],["A",Q.cf,st.cf,C.gear,1],["B",Q.ca,st.ca,C.gear,0]];
    ld.forEach(([t,a,w,c,row])=>{ const h=w*0.1*u, bw=9*u; g.fillStyle=c; g.fillRect(X(a)-bw/2,by-4-h,bw,h); lline(g,[[X(a)-bw/2,by-4],[X(a)+bw/2,by-4]],c,2);
      ltx(g,t,X(a),by-(row?54:66)*u,{c,s:10,w:600,rtl:t.length>1,m:t.length===1}); });
    g.fillStyle=mixC(C.panel,C.ink,0.25); g.fillRect(X(0),by-3,X(140)-X(0),6); g.fillStyle=C.ctrl; g.fillRect(X(st.fwd),by-3,X(ITF_CG.aft)-X(st.fwd),6);
    [0,70,140].forEach(v=>{ lline(g,[[X(v),by+3],[X(v),by+8]],C.muted,1); ltx(g,v+(v===140?" in":""),X(v)-(v===140?8:0),by+15,{c:C.muted,s:9,m:true}); });
    const c=st.ok?C.ctrl:C.power, x=X(st.cg); g.fillStyle=c; g.beginPath(); g.moveTo(x,by+3); g.lineTo(x-7,by+16); g.lineTo(x+7,by+16); g.closePath(); g.fill(); ltx(g,"CG "+nf(st.cg,1)+" in",x,by+27,{c,s:11,w:600,m:true}); },
  plot(st){ return {x:[10,42],y:[1500,2750],xt:[10,20,30,40],yt:[1500,2000,2500],yf:v=>nf(v/1000,1)+"k",xl:"% MAC",yl:"الوزن lb",lines:[{pts:ITF_WBE,c:"ctrl",fill:"ctrl"},{pts:[[st.zmac,st.ZFW],[st.mac,st.TOW]],c:"fuel",dash:[4,3]}],
    hl:[{y:2550,c:"power"}],dots:[{x:st.zmac,y:st.ZFW,c:"fuel",r:4},{x:st.mac,y:st.TOW,c:st.ok?"ctrl":"power"}]}; },
  ro(st){ return [["وزن الإقلاع",nf(st.TOW,0)+" lb ("+nf(st.TOW*0.45359237,0)+" kg)"],["مركز الثقل",nf(st.cg,1)+" in = "+nf(st.mac,1)+"% MAC"],["المركز بعد حرق كل الوقود",nf(st.zcg,1)+" in = "+nf(st.zmac,1)+"% MAC"],["الحالة",st.ok?"ضمن الحدود ✓":st.why]]; },
  eq:["العزم = الوزن × الذراع","CG = Σ(W·arm) / ΣW","%MAC = (CG − LEMAC) / MAC × 100"],
  note:["الأذرع والحدود من دليل السيسنا 172S (الفئة العادية)، مقاسة بالإنش خلف المرجع. الراكبان الأماميان 37، والمقعد الخلفي 73، والوقود 48، ومنطقتا الأمتعة 95 و123، وكلها من مخطط ترتيب التحميل بالدليل.","الوزن الفارغ 1,663 رطلاً وزن قياسي من الدليل، وذراعه 38.1 مثال فقط. بكل طائرة تأخذ الرقمين من سجل وزنها هي.","أقصى وزن إقلاع 2,550 رطلاً. وأقصى أمتعة 120 رطلاً بالمنطقتين سوا، ومنها 50 فقط بالمنطقة B.","الخط المتقطع بالمخطط يبيّن حركة المركز مع حرق الوقود. وهي حركة قليلة للأمام، لأن الوقود عند 48 إنش وراء المركز شوية.","أربعة أشخاص وزن كل واحد 170 رطلاً مع خزانات مليانة يطلعون فوق أقصى وزن. فلازم تقلل الوقود أو الحمل."],
  quiz:[{q:"مركز الثقل الخلفي جداً يجعل الطائرة:",o:["أكثر استقراراً","أقل استقراراً وأخف في التحكم","أثقل في الهبوط"],a:1,why:"الذراع بين مركز الثقل ونقطة الحياد يقل، فتضعف قدرة الطائرة على العودة."},
        {q:"لماذا يُحسب الوزن ومركز الثقل مرة ثانية بلا وقود؟",o:["لأن المركز يتحرك مع حرق الوقود ولازم يبقى ضمن الحدود","لأنه يحدد سرعة الإقلاع","لأنه يساوي الوزن الفارغ"],a:0,why:"الحمل اللي داخل الحدود عند الإقلاع لازم يبقى داخلها إلى الهبوط. وبطائرات أكبر للوزن بلا وقود (ZFW) حد هيكلي كذلك، لأن الوقود داخل الجناح يخفف انحناء جذره."}],
  show:{ar:"اعرض مقصورة الأمتعة على الطائرة",c7:["baggage_compartment"]},
  ref:"الموضوع المقابل: الوزن ومركز الثقل والاستقرار (Weight and Balance)."
});
LK("itf",{
  ar:"الرفع والضغط الديناميكي: لماذا يطير الطيار بالمؤشرة", en:"Lift and dynamic pressure: why pilots fly indicated airspeed",
  alt:"طائرتان على ارتفاعين مختلفين بنفس زاوية الهجوم وسهمَي سرعة حقيقية مختلفي الطول، ومنحنى معامل الرفع مع السرعة المكافئة",
  intro:["الرفع = الضغط الديناميكي × مساحة الجناح × معامل الرفع. والضغط الديناميكي ½ρV² يساوي ½ρ₀EAS²، أي أنه يعتمد على السرعة المكافئة فقط مهما كان الارتفاع. وبسرعات السيسنا السرعة المكافئة تساوي المعايرة تقريباً، والمؤشرة قريبة منها.",
         "لذلك إذا طارت السيسنا بنفس الوزن وبنفس السرعة المؤشرة على أي ارتفاع تحتاج نفس معامل الرفع ونفس زاوية الهجوم، وتنهار عند نفس السرعة المؤشرة تقريباً. لكن سرعتها الحقيقية فوق تكون أكبر."],
  ctl:[{k:"m",ar:"كتلة الطائرة",min:807,max:1157,step:10,v:1157,f:v=>nf(v,0)+" kg ("+nf(Math.round(v/4.5359237)*10,0)+" lb)"},{k:"eas",ar:"السرعة المكافئة EAS",min:45,max:160,step:1,v:100,f:v=>nf(v,0)+" kt"},{k:"alt",ar:"الارتفاع",min:0,max:14000,step:500,v:10000,f:v=>nf(v,0)+" ft"}],
  /* flaps up: 0.084 a degree from -2 degrees, the straight part of the Cessna's lift curve in itf 3 (liftCL) */
  calc(st){ const S=LCS.S, W=st.m*G0, s=isa(st.alt*0.3048); st.q=0.5*1.225*(st.eas/KT)**2; st.CL=W/(st.q*S); st.al=st.CL/0.084-2; st.tas=st.eas/Math.sqrt(s.rho/1.225); st.vs=Math.sqrt(2*W/(1.225*S*LCS.cl0))*KT; st.stall=st.CL>LCS.cl0; },
  scene(g,r,st,C){ const s=Math.min(r.w*0.5,r.h*0.62), pit=-clamp(st.al,-2,17), x0=r.x+r.w*0.27;
    const lv=(y,tas,lab)=>{ lplane(g,x0,y,s,-pit,C,{flip:true,c7:1}); larrow(g,x0+s*0.55,y,x0+s*0.55+tas/200*r.w*0.42,y,C.power,2.5,8); ltx(g,lab,r.x+r.w*0.98,y-34,{c:C.muted,s:10,a:"right",rtl:kAr(lab),m:!kAr(lab)}); ltx(g,"TAS "+nf(tas,0)+" kt",r.x+r.w*0.98,y-18,{s:11,w:600,a:"right",m:true}); };
    lv(r.y+r.h*0.26,st.tas,nf(st.alt,0)+" ft"); lv(r.y+r.h*0.69,st.eas,"سطح البحر");
    ltx(g,st.stall?"أبطأ من سرعة الانهيار":"نفس زاوية الهجوم: "+nf(st.al,1)+"°",r.x+r.w*0.5,r.y+r.h*0.97,{s:12,w:600,c:st.stall?C.power:C.ctrl,rtl:true}); },
  plot(st){ return {x:[45,160],y:[0,2],xt:[60,100,140],xl:"EAS kt",yl:"C_L",curves:[{f:v=>st.m*G0/(0.5*1.225*(v/KT)**2*LCS.S),c:"hyd"}],hband:[{y0:LCS.cl0,y1:2,c:"power",a:0.18}],hl:[{y:LCS.cl0,t:"انهيار (نظيف)",c:"power"}],dots:[{x:st.eas,y:st.CL}]}; },
  ro(st){ return [["الضغط الديناميكي q",nf(st.q,0)+" Pa"],["معامل الرفع C_L",nf(st.CL,3)],["زاوية الهجوم تقريباً",st.stall?"فوق زاوية الانهيار":nf(st.al,1)+"°"],["السرعة الحقيقية",nf(st.tas,0)+" kt"],["سرعة الانهيار المكافئة",nf(st.vs,0)+" kt"]]; },
  eq:["L = q S C_L ، q = ½ρV² = ½ρ₀ EAS²","C_L = W / (q S)","TAS = EAS / √σ"],
  note:["سرعة انهيار السيسنا 172S بالدليل، بأقصى وزن والقلابات مرفوعة وبدون ميلان: 53 عقدة معايرة، ويقرأها العدّاد 48 عقدة مؤشرة.","الفرق بين المؤشرة والمعايرة يجي من مكان أنبوب بيتو والفتحة الساكنة. عند 100 عقدة معايرة يقرأ العدّاد حوالي 103، وعند السرعات البطيئة يقرأ أقل من الصحيح.","إذا خفّت الطائرة أو زادت الحمولة تتغيّر سرعة الانهيار. جرّب منزلق كتلة الطائرة.","بالطائرات السريعة على الارتفاعات العالية يتدخل الانضغاط (ماخ) ويرفع سرعة الانهيار المؤشرة قليلاً. السيسنا بطيئة فما يظهر عندها هذا.","معامل الرفع الأقصى محسوب من سرعة الانهيار بالدليل، وزاوية الهجوم تقدير بجناح بلا قلابات."],
  quiz:[{q:"السيسنا تطير بـ100 عقدة مؤشرة على سطح البحر وعلى 10,000 قدم وبنفس الوزن. زاوية الهجوم:",o:["أكبر فوق","نفسها تقريباً","أصغر فوق"],a:1,why:"نفس EAS تعني نفس q ونفس C_L."},
        {q:"على 10,000 قدم وبنفس EAS، السرعة الحقيقية:",o:["أقل","نفسها","أكبر بحوالي 16%"],a:2,why:"TAS = EAS/√σ، وσ هناك حوالي 0.74."}],
  ref:"الموضوع المقابل: معادلة الرفع والضغط الديناميكي (Dynamic Pressure)."
});
LK("itf",{
  ar:"الكفاءة الدافعة: نفاث، ومروحي نفاث، وطائرة بمروحة", en:"Propulsive efficiency: turbojet, turbofan and propeller",
  alt:"مروحة طائرة صغيرة وأنبوب الهواء اللي يمر منها ويضيق خلفها، ومنحنى الكفاءة الدافعة مع نسبة سرعة الهواء الخارج إلى سرعة الطيران",
  intro:["المحرك يولد الدفع بتسريع الهواء: الدفع = كمية الهواء في الثانية × (سرعة العادم − سرعة الطيران). يمكن تحقيق نفس الدفع بكمية قليلة تُسرّع كثيراً، أو بكمية كبيرة تُسرّع قليلاً.",
         "الطريقة الثانية أكفأ: الطاقة الضائعة في الهواء المتروك خلف الطائرة أقل. لهذا للسيسنا مروحة كبيرة تسرّع هواءً كثيراً بمقدار قليل. والمحرك النفاث يسرّع هواءً أقل بمقدار كبير، فيضيع أكثر عند السرعات البطيئة. ومحرك التوربوفان بينهما."],
  ctl:[{k:"V0",ar:"سرعة الطيران",min:25,max:80,step:1,v:61,f:v=>nf(v,0)+" m/s ("+nf(v*KT,0)+" kt)"},{k:"D",ar:"قطر المروحة",min:0.4,max:2.4,step:0.01,v:1.93,f:v=>nf(v,2)+" m ("+nf(v/0.0254,0)+" in)"},{k:"T",ar:"الدفع المطلوب",min:500,max:2500,step:10,v:1360,f:v=>nf(v,0)+" N"}],
  pre:[{ar:"مروحة السيسنا: تطواف",set:{V0:61,D:1.93,T:1360}},{ar:"مروحة السيسنا: صعود",set:{V0:38,D:1.93,T:2090}},{ar:"مروحة أصغر",set:{V0:61,D:1.2,T:1360}},{ar:"نفث ضيق وسريع",set:{V0:61,D:0.4,T:1360}}],
  /* the ideal propeller (a disc that speeds the air up, sea level density): half of the speed-up w happens in front of it, so
     T = rho A (V0+w) 2w. The propeller is 76 in = 1.93 m across (facts.d prop.diameter). Thrust of the presets: the drag of itf 5 at 118 kt
     and 2000 ft (1360 N), and the thrust available there at 74 kt at sea level (2090 N) */
  calc(st){ const rA=1.225*Math.PI*st.D*st.D/4; st.w=(Math.sqrt(st.V0*st.V0+2*st.T/rA)-st.V0)/2; st.ve=st.V0+2*st.w; st.eta=2/(1+st.ve/st.V0); st.md=rA*(st.V0+st.w); st.waste=0.5*st.md*(st.ve-st.V0)**2/1000; st.use=st.T*st.V0/1000; },
  scene(g,r,st,C){ const pm=Math.min(r.h*0.6/2.4,r.w/3.6), xd=r.x+r.w*0.34, cy=r.y+r.h*0.46, s=pm*8.28/0.88, R=st.D/2*pm, Vd=st.V0+st.w, x0=r.x, x1=r.x+r.w;
    g.save(); g.beginPath(); g.rect(x0,r.y,r.w,r.h); g.clip(); g.globalAlpha=0.4; lplane(g,xd+(2.9-0.36)*pm,cy+(1.37-1.2)*pm,s,0,C,{c7:1}); g.restore();
    /* the speed of the air along the tube, and the tube's half width that lets the same air through */
    const v=x=>{ const z=(x-xd)/(0.9*pm); return st.V0+st.w*(1+z/Math.sqrt(1+z*z)); }, hw=x=>R*Math.sqrt(Vd/v(x)), up=[], dn=[]; for(let i=0;i<=40;i++){ const x=x0+(x1-x0)*i/40; up.push([x,cy-hw(x)]); dn.push([x,cy+hw(x)]); }
    g.save(); g.globalAlpha=0.14; g.fillStyle=C.hyd; g.beginPath(); up.concat(dn.slice().reverse()).forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])); g.closePath(); g.fill(); g.restore();
    lline(g,up,C.hyd,1.4); lline(g,dn,C.hyd,1.4);
    /* the particles: a table of the time the air needs along the tube, so that they speed up through the disc */
    const N=40, T=[0]; for(let i=1;i<=N;i++) T.push(T[i-1]+1/v(x0+(x1-x0)*(i-0.5)/N)); for(let k=0;k<18;k++){ let t=((st.t*0.45*(st.V0/61)+k/18)%1)*T[N], i=1; while(i<N&&T[i]<t) i++; const x=x0+(x1-x0)*(i-1+(t-T[i-1])/(T[i]-T[i-1]))/N; ldot(g,x,cy+((k*7%5)-2)*0.42*hw(x),2,x<xd?C.hyd:C.power,0.9); }
    g.fillStyle=mixC(C.panel,C.ink,0.75); g.beginPath(); g.ellipse(xd,cy,Math.max(2.5,R*0.05),R,0,0,Math.PI*2); g.fill();
    ltx(g,"V₀ "+nf(st.V0,0)+" m/s",x0+2,r.y+12,{s:11,c:C.hyd,a:"left",m:true}); ltx(g,"Ve "+nf(st.ve,0)+" m/s",x1,r.y+12,{s:11,c:C.power,a:"right",m:true});
    ltx(g,"كمية الهواء "+nf(st.md,0)+" kg/s",(x0+x1)/2,r.y+r.h-8,{s:11,rtl:true}); },
  plot(st){ const q=st.ve/st.V0, m=Math.max(4,q*1.1); return {x:[1,m],y:[0,1],xt:[1,2,3,4,5,6,7,8].filter(v=>v<=m),xl:"Ve / V0",yl:"η_p",curves:[{f:x=>2/(1+x),c:"ctrl"}],dots:[{x:q,y:st.eta}]}; },
  draw(g,W,H,st,C){ const {P,pr}=itfKit(this,g,W,H,st,C), x=P.X(st.ve/st.V0), right=x<pr.x+pr.w-40; ltx(g,nf(st.eta*100,0)+"%",x+(right?10:-4),Math.max(P.Y(st.eta)-(right?3:16),pr.y+8),{c:C.power,s:11,w:600,a:right?"left":"right",m:true}); },
  ro(st){ return [["الكفاءة الدافعة",nf(st.eta*100,1)+"%"],["كمية الهواء المطلوبة",nf(st.md,0)+" kg/s"],["سرعة الهواء الخارج Ve",nf(st.ve,0)+" m/s"],["قدرة مفيدة T·V",nf(st.use,0)+" kW"],["قدرة ضائعة بالهواء الخارج",nf(st.waste,1)+" kW"]]; },
  eq:["T = ṁ (Ve − V₀)","ṁ = ρ A (V₀ + Ve) / 2","η_p = 2 / (1 + Ve/V₀)","القدرة الضائعة = ½ ṁ (Ve − V₀)²"],
  note:["الكفاءة الدافعة جزء واحد من الكفاءة الكلية؛ الجزء الآخر هو الكفاءة الحرارية للمحرك نفسه.","النسبة هنا هي الحد المثالي لقرص يسرّع الهواء فقط. المروحة الحقيقية تخسر كذلك من احتكاك ريشها ومن دوران الهواء خلفها. وبدروس السيسنا هنا نفترض أن كفاءة المروحة بالتطواف 80%، وهو الرقم التقريبي بكتاب FAA للطيارين (PHAK، الفصل 5)، لأن دليل الطائرة ما يطبعها.","قيم الدفع بأمثلة السيسنا تقدير من درس قطبية السحب، ومو من دليل الطائرة.","مروحة السيسنا 172S بريشتين وقطرها 76 إنش (1.93 م). عند 2,700 دورة بالدقيقة يتحرك طرف الريشة بحوالي 273 م/ث، يعني حوالي 0.8 من سرعة الصوت.","تكبير المروحة له حد عملي: يزيد الوزن، ويقرّب طرف الريشة من سرعة الصوت ومن الأرض."],
  quiz:[{q:"لنفس الدفع، المحرك ذو المروحة الكبيرة:",o:["يسرّع هواءً قليلاً كثيراً","يسرّع هواءً كثيراً قليلاً فيكون أكفأ","لا فرق"],a:1,why:"سرعة عادم أقل تعني طاقة ضائعة أقل."},
        {q:"إذا كانت سرعة العادم تساوي ضعف سرعة الطيران، الكفاءة الدافعة:",o:["50%","67%","100%"],a:1,why:"2/(1+2) = 0.67."}],
  show:{ar:"اعرض المروحة على الطائرة",c7:["propeller"]},
  ref:"الموضوع المقابل: الدفع والكفاءة الدافعة (Propulsive Efficiency)."
});
LK("itf",{
  ar:"الطيران فوق الصوتي العالي: نظرية نيوتن", en:"Hypersonic flow: Newtonian theory",
  alt:"لوح مائل في تيار فوق صوتي عالٍ تصطدم به جزيئات الهواء من الأسفل، وظل خالٍ من الضغط فوقه، ومنحنيات معاملي الرفع والسحب مع زاوية الهجوم",
  intro:["عند السرعات فوق الصوتية العالية جداً تلتصق الموجة الصدمية بالجسم تقريباً، فيتصرف الهواء كجزيئات تصطدم بالسطح وتفقد سرعتها العمودية. هذه فكرة نيوتن القديمة، وهي تعمل جيداً هنا رغم أنها فشلت في السرعات المنخفضة.",
         "معامل الضغط على السطح المواجه = Cp,max × sin²θ، والسطح الخلفي في «ظل» بلا ضغط تقريباً. لهذا تكون نسبة الرفع إلى السحب صغيرة، وتعود المركبات الفضائية بزاوية هجوم كبيرة لتزيد السحب وتبطئ."],
  ctl:[{k:"al",ar:"زاوية الهجوم",min:0,max:60,step:0.5,v:40,f:v=>nf(v,1)+"°"},{k:"M",ar:"رقم ماخ",min:3,max:25,step:0.5,v:10,f:v=>nf(v,1)}],
  calc(st){ const g=1.4, M2=st.M*st.M, a=Math.pow((g+1)**2*M2/(4*g*M2-2*(g-1)),g/(g-1))*(1-g+2*g*M2)/(g+1); st.cpm=2/(g*M2)*(a-1);
    const s=Math.sin(st.al*D2R), c=Math.cos(st.al*D2R), CN=st.cpm*s*s; st.CL=CN*c; st.CD=CN*s; st.LD=st.al>0.5?c/s:Infinity; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.5, L=Math.min(r.w,r.h)*0.42, a=Math.max(st.al,0.01)*D2R, ca=Math.cos(a), sa=Math.sin(a), dx=ca*L, dy=sa*L;
    g.fillStyle=mixC(C.panel,C.ink,0.07); g.beginPath(); g.moveTo(cx-dx,cy-dy); g.lineTo(cx+dx,cy+dy); g.lineTo(r.x+r.w,cy+dy); g.lineTo(r.x+r.w,cy-dy); g.closePath(); g.fill();
    ltx(g,"ظل: لا ضغط تقريباً",Math.min(cx+dx,r.x+r.w*0.82),cy-dy-12,{c:C.muted,s:10,rtl:true});
    for(let i=0;i<24;i++){ const y=r.y+r.h*(0.06+0.88*i/23), x=r.x+((st.t*0.45+i*0.137)%1)*r.w;
      if(y>cy-dy&&y<cy+dy){ const u=(y-cy)/sa, xp=cx+u*ca; if(x<xp) ldot(g,x,y,1.7,C.hyd,0.8); else { const u2=u+(x-xp)*0.8; if(u2<L) ldot(g,cx+u2*ca,cy+u2*sa,2,C.power,0.9); } }
      else ldot(g,x,y,1.7,C.hyd,0.8); }
    const l0=L*0.32*st.cpm*sa*sa; for(let i=1;i<6;i++){ const u=-L+2*L*i/6, px=cx+u*ca, py=cy+u*sa, nx=-sa, ny=ca; if(l0>3) larrow(g,px+nx*(l0+4),py+ny*(l0+4),px+nx*3,py+ny*3,C.power,1.6,6); }
    lline(g,[[cx-dx,cy-dy],[cx+dx,cy+dy]],C.ink,4); },
  plot(st){ const f=(k)=>a=>{ const s=Math.sin(a*D2R), c=Math.cos(a*D2R), N=st.cpm*s*s; return k?N*c:N*s; };
    return {x:[0,60],y:[0,1.6],xl:"α (°)",yl:"معامل",curves:[{f:f(1),c:"ctrl"},{f:f(0),c:"power"}],dots:[{x:st.al,y:st.CL,c:"ctrl"},{x:st.al,y:st.CD,c:"power"}],leg:[{c:"ctrl",t:"C_L"},{c:"power",t:"C_D"}]}; },
  ro(st){ return [["Cp الأقصى (خلف الصدمة العمودية)",nf(st.cpm,3)],["C_L",nf(st.CL,3)],["C_D",nf(st.CD,3)],["L/D",isFinite(st.LD)?nf(st.LD,2):"—"]]; },
  eq:["Cp = Cp,max sin²θ","لوح مستوٍ: C_N = Cp,max sin²α ، C_L = C_N cos α ، C_D = C_N sin α","L/D = cot α (بلا احتكاك)"],
  note:["أقصى رفع لوح نيوتني عند α ≈ 54.7°، وهو أعلى بكثير من زاوية انهيار الجناح العادي.","الاحتكاك والتسخين مهملان هنا، وهما مهمّان جداً في العودة الحقيقية إلى الغلاف الجوي."],
  quiz:[{q:"في نظرية نيوتن، السطح الذي لا يواجه التيار:",o:["عليه ضغط كبير","في ظل بلا ضغط تقريباً","عليه رفع"],a:1,why:"الجزيئات لا تصطدم به."},
        {q:"لماذا تعود المركبات الفضائية بزاوية هجوم كبيرة؟",o:["لزيادة السحب وتوزيع الحرارة","لزيادة السرعة","لتقليل الوزن"],a:0,why:"السحب الكبير يبطئها في الهواء الرقيق العالي."}],
  ref:"الموضوع المقابل: التدفق فوق الصوتي العالي (Hypersonic Vehicles, Newtonian Theory)."
});
