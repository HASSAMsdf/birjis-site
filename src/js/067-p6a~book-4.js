/* ---------- Book 4: Mechanics of Flight ---------- */
LESSONS.mof.push({
  ar:"الهبوط: المسافة من 50 قدماً حتى التوقف", en:"Landing distance",
  alt:"طائرة تنزل فوق عتبة المدرج على ارتفاع 50 قدماً، ثم تلامس وتفرمل حتى التوقف، مع علامة نقطة التوقف وطول المدرج مع هامش الأمان",
  intro:["مسافة الهبوط جزءان: جزء جوي من ارتفاع 50 قدماً فوق عتبة المدرج حتى ملامسة العجلات، وجزء أرضي من الملامسة حتى التوقف. سرعة الاقتراب للمدرج القصير بدليل السيسنا 172S هي 61 عقدة مؤشرة والقلابات 30° بأقصى وزن. هذي حوالي 64 عقدة مصحّحة (معايرة، KCAS)، يعني 1.33 من سرعة الانهيار المصحّحة بهذا الوضع، وهي 48. لا تحسب النسبة من السرعات المؤشرة، لأن خطأ المؤشر يكبر بالسرعات القليلة. الطيار يطير 61 على المؤشر.",
         "على الأرض تُبطئ الطائرة الفرامل، ويحدّها احتكاك الإطارات بالمدرج. ورفع القلابات بعد الملامسة يقلل الرفع، فيضغط وزن الطائرة على العجلات وتقوى الفرملة. المدرج المبتل أو المتجمد يقلل الاحتكاك فتطول المسافة كثيراً."],
  ctl:[{k:"wf",ar:"الوزن (نسبة من أقصى وزن هبوط)",min:0.7,max:1,step:0.01,v:1,f:v=>nf(v*100,0)+"% ("+nf(v*LCS.mtow,0)+" kg)"},{k:"mu",ar:"معامل الفرملة الفعّال",min:0.04,max:0.45,step:0.01,v:0.35,f:v=>nf(v,2)},
       {k:"elev",ar:"ارتفاع المطار",min:0,max:2438.4,step:30.48,v:0,f:v=>nf(v/0.3048,0)+" ft ("+nf(v,0)+" m)"},{k:"wind",ar:"رياح أمامية (سالب = خلفية)",min:-10,max:25,step:1,v:0,f:v=>nf(v,0)+" kt"},{k:"mg",ar:"هامش الأمان اللي تختاره",min:0,max:100,step:5,v:50,f:v=>"+"+nf(v,0)+"%"}],
  tog:[{k:"fl",ar:"القلابات 30°",v:true},{k:"up",ar:"رفع القلابات بعد الملامسة",v:true}],
  pre:[{ar:"مدرج جاف",set:{mu:0.35}},{ar:"مدرج مبتل",set:{mu:0.18}},{ar:"جليد",set:{mu:0.06}},{ar:"مطار مرتفع",set:{elev:1524,mu:0.35}}],
  init(st){ st.ph=0; },
  calc(st){   /* constants: MOF (059) with their sources. The approach is power off and the flare is worked out by energy: from 50 ft at Vref to the touchdown speed, at the lift to drag ratio of the mean speed.
    kw: the wind by the manual's own correction of both distances (perf.wind_corr_head, perf.wind_corr_tail): 10 % less for each 9 kt of headwind, 10 % more for each 2 kt of tailwind up to 10 kt.
    The change of the ground speed alone would be too optimistic: 24 % more, not 50 %, with 10 kt from behind */
    const m=LCS.mtow*st.wf, S=LCS.S, rho=isa(st.elev).rho, W=m*G0, wnd=st.wind/KT, kw=st.wind>=0?1-0.1*st.wind/9:1-0.1*st.wind/2, cd0=st.fl?MOF.cd30:LCS.cd0g;
    st.Vs=Math.sqrt(2*W/(rho*S*(st.fl?LCS.cl30:LCS.cl0))); st.Vref=MOF.rRef*st.Vs; st.Vc=st.Vref*Math.sqrt(rho/1.225); const Vtd=MOF.rTd*st.Vref, Vm=(st.Vref+Vtd)/2, CLm=2*W/(rho*S*Vm*Vm);
    st.LD=CLm/(cd0+MOF.k*CLm*CLm*MOF.ge50); st.sAir=(15.24+(st.Vref*st.Vref-Vtd*Vtd)/(2*G0))*st.LD*kw;
    /* on the wheels the wing keeps a C_L of about 0.3 with the flaps up and 0.9 with them at 30 degrees (estimates) */
    let V=Vtd, s=Vtd*2, t=2; const dt=0.05, dn=st.fl&&!st.up, CL=dn?0.9:0.3, CD=(dn?MOF.cd30:LCS.cd0g)+MOF.k*CL*CL*MOF.ge;
    while((V>0.2||V-wnd>0.2)&&t<200){ const q=0.5*rho*V*V, a=(st.mu*Math.max(0,W-q*S*CL)+q*S*CD)/m; if(V>0.2) s+=(V-a*dt/2)*dt; if(V-wnd>0.2) t+=dt; V-=a*dt; }   /* s: the roll without wind; t: until the ground speed is gone */
    st.sGround=s*kw; st.tGround=t; st.total=st.sAir+st.sGround; st.req=st.total*(1+st.mg/100);
  },
  step(st,dt){ st.ph=(st.ph+dt*0.12)%1.2; },
  draw(g,W,H,st,C){
    const gy=H*0.74, x0=W*0.03, x1=W*0.97, span=Math.max(st.req*1.06,600), back=Math.max(180,span*0.1), X=d=>x0+(d+back)/(span+back)*(x1-x0), vk=Math.min(2.6,gy*0.5/45), stp=span<=750?100:span<=1600?200:span<=3500?500:1000, sl=1/st.LD, e=st.sAir*sl/15.24;
    g.fillStyle=mixC(C.panel,C.ink,0.2); g.fillRect(X(0),gy,X(span)-X(0),9);
    for(let d=0;d<=span;d+=stp){ lline(g,[[X(d),gy+9],[X(d),gy+15]],C.muted,1); if(X(d)<W-36) ltx(g,nf(d,0),X(d),gy+25,{c:C.muted,s:9,m:true}); }
    ltx(g,"m",W-12,gy+25,{c:C.muted,s:9,m:true});
    lline(g,[[X(-back),gy-(15.24+back*sl)*vk],[X(0),gy-15.24*vk]],C.muted,1,[3,4]); lline(g,[[X(0),gy-15.24*vk],[X(0),gy]],C.muted,1.2); ltx(g,"50 ft",X(0)-5,gy-15.24*vk*0.4,{c:C.muted,s:9,m:true,a:"right"});
    const lab=(t,d,y,c)=>{ const x=X(d), r=x>W*0.72; ltx(g,t,r?Math.min(W-6,x+22):x,y,{c,s:10,w:600,a:r?"right":"center",rtl:true}); };
    lline(g,[[X(st.total),gy-10],[X(st.total),gy+9]],C.power,2.5); lab("التوقف",st.total,gy-18,C.power);
    if(st.mg>0){ lline(g,[[X(st.req),gy-34],[X(st.req),gy+9]],C.ctrl,2,[5,4]); lab("مع هامش الأمان",st.req,gy-42,C.ctrl); }
    const p=Math.min(1,st.ph); let d,hgt,pitch;
    if(p<0.4){ const f=p/0.4; d=-back+f*(back+st.sAir); hgt=d<0?15.24-d*sl:15.24*Math.pow(1-d/st.sAir,Math.max(1.2,e)); pitch=d<0?-3:-3+9*(d/st.sAir); }
    else { const f=(p-0.4)/0.6, q=1-Math.pow(1-f,2); d=st.sAir+q*st.sGround; hgt=0; pitch=Math.max(0,6-f*60); }
    const sz=Math.min(W*0.15,H*0.3);
    lplane(g,X(d),gy-hgt*vk-sz*0.128,sz,pitch,C,{flip:true,c7:1});
    ltx(g,"الجوية "+nf(st.sAir,0)+" م · الأرضية "+nf(st.sGround,0)+" م",W-12,18,{s:12,w:600,a:"right",rtl:true});
  },
  ro(st){ return [["سرعة الاقتراب Vref (مصحّحة)",nf(st.Vc*KT,0)+" KCAS"],["المسافة الجوية من 50 قدماً",nf(st.sAir,0)+" m ("+mofFt(st.sAir)+")"],["الجري على الأرض",nf(st.sGround,0)+" m ("+mofFt(st.sGround)+")"],["زمن الجري على الأرض",nf(st.tGround,0)+" s"],["مسافة الهبوط الكلية",nf(st.total,0)+" m ("+mofFt(st.total)+")"],["طول المدرج مع هامشك",nf(st.req,0)+" m ("+mofFt(st.req)+")"]]; },
  eq:["V_s = √(2W / (ρ S C_L,max))","Vref = 1.33 V_s   (سرعات مصحّحة)","تباطؤ الجري: a = [μ(W − L) + D] / m","طول المدرج مع الهامش = المسافة الكلية × (1 + الهامش)"],
  note:["للمقارنة، جدول الهبوط القصير بدليل السيسنا 172S بأقصى وزن عند سطح البحر و20°C، مدرج معبّد جاف بلا ريح وأقصى فرملة: 585 قدم جري على الأرض، و1,350 قدم كلية من ارتفاع 50 قدم.","الريح هنا محسوبة بتصحيح دليل السيسنا: كل 9 عقد ريح أمامية تقصّر المسافات 10%، وكل عقدتين ريح خلفية تطوّلها 10%، لحد 10 عقد خلفية. يعني 10 عقد ريح خلفية تطوّل الهبوط 50%.","هامش الأمان تختاره أنت قبل الرحلة حسب خبرتك وحالة المدرج. الـ50% هنا مثال، مو قاعدة.","هذا نموذج مبسّط: ثانيتان قبل بدء الفرملة، والمحرك على الخمول، ومعاملات الفرملة أمثلة تقريبية. واخترنا سرعة الملامسة وسحب القلابات والفرملة حتى يطابق الحساب جدول الدليل عند سطح البحر. للطيران خذ المسافة من دليل طائرتك."],
  quiz:[{q:"المدرج المبتل يطيل مسافة الهبوط لأن:",o:["Vref تزيد","احتكاك الفرامل يقل","الوزن يزيد"],a:1,why:"الماء يقلل معامل الاحتكاك بين الإطار والمدرج، فتقل قوة الفرملة."},
        {q:"الرياح الأمامية:",o:["تقصّر المسافة على الأرض","تطيلها","لا تؤثر"],a:0,why:"السرعة بالنسبة للأرض أقل، فالطاقة الحركية التي يجب تبديدها أقل."}],
  show:{ar:"اعرض فرامل العجلات على الطائرة",c7:["disc_brake"]},
  ref:"الموضوع المقابل: أداء الهبوط (Landing Performance)."
});
LESSONS.mof.push({
  ar:"مخطط V-n: حدود السرعة والحمل", en:"The V-n diagram",
  alt:"مخطط معامل الحمل مقابل السرعة: منحنى الانهيار وخط الحمل الأقصى وسرعة الغوص وخطوط الهبّات، ونقطة تتحرك داخل الحدود",
  intro:["لكل طائرة «غلاف» مسموح. عند السرعات المنخفضة يحد الانهيار معامل الحمل، وعند السرعات الأعلى تحدّه متانة الهيكل. للسيسنا 172S والقلابات مرفوعة: 3.8g موجباً و−1.52g سالباً بالفئة العادية (Normal)، و4.4g و−1.76g بفئة Utility (بوزن 2,200 رطل أو أقل، والمقعد الخلفي وحجرة الأمتعة فارغين). وينتهي المخطط عند سرعة الغوص التصميمية VD، لكن الطيار لا يتجاوز VNE وهي قبلها.",
         "يتقاطع منحنى الانهيار مع خط الحمل الأقصى عند «سرعة المناورة» VA: تحتها ينهار الجناح قبل أن تتجاوز سحبة واحدة للمقود حد الهيكل. وتُضاف خطوط الهبّات الهوائية لأن الاضطراب يغيّر زاوية الهجوم فجأة."],
  /* W/S 71.5 kg/m2: 14.7 lb/sq ft (loading.wing), 53.3 at 1900 lb. The mean chord 1.49 m (cg.mac_in 58.8 in). C_L,max: LCS.cl0.
     VC and VD are not in the manual. VC: the 126 KCAS of spd.vno_kcas (64.8 m/s). VD: 1.41 VC, so that the 160 KCAS of spd.vne_kcas are 0.9 VD. The lift slope 4.81 per
     radian is the 0.084 per degree of the first book's lift lesson. The gust lines: 50 ft/s at VC and 25 ft/s at VD with the usual alleviation factor.
     At the speeds the manual recommends in turbulent air (spd.turb_*: 102, 95 and 87 KCAS) the 50 ft/s gust gives +3.23/-1.23, +3.31/-1.31 and +3.34/-1.34 g; at VNO +3.75/-1.75 at 2550 lb and +4.40 at 1900 lb */
  ctl:[{k:"ws",ar:"حمل الجناح W/S",min:40,max:120,step:0.5,v:71.5,f:v=>nf(v,1)+" kg/m²"},{k:"cl",ar:"أقصى معامل رفع (نظيف)",min:1.1,max:1.8,step:0.01,v:1.54,f:v=>nf(v,2)},
       {k:"cbar",ar:"الوتر المتوسط",min:1,max:2.5,step:0.05,v:1.5,f:v=>nf(v,2)+" m"},{k:"vc",ar:"سرعة الطيران التصميمية VC (مكافئة)",min:40,max:90,step:0.1,v:64.8,f:v=>nf(v,1)+" m/s ("+nf(v*KT,0)+" kt)"},{k:"nl",ar:"حد الحمل الموجب",min:2.5,max:6,step:0.1,v:3.8,f:v=>nf(v,1)+" g"}],
  pre:[{ar:"السيسنا بأقصى وزن: 2,550 رطل",set:{ws:71.5,cl:1.54,cbar:1.5,vc:64.8,nl:3.8}},{ar:"السيسنا أخف: 1,900 رطل",set:{ws:53.5,cl:1.54,cbar:1.5,vc:64.8,nl:3.8}},{ar:"للمقارنة: حمل جناح أكبر",set:{ws:110,cl:1.54,cbar:1.5,vc:64.8,nl:3.8}}],
  init(st){ st.ph=0; },
  calc(st){ const rho=1.225, w=st.ws*G0, a=4.81; st.Vs=Math.sqrt(2*w/(rho*st.cl)); st.Va=st.Vs*Math.sqrt(st.nl); st.Vd=1.41*st.vc; st.Vne=0.9*st.Vd; st.nn=-0.4*st.nl;
    const mu=2*st.ws/(rho*st.cbar*a), Kg=0.88*mu/(5.3+mu); st.Kg=Kg; st.gust=V=>1+rho*15.24*V*a*Kg/(2*w); st.ngc=st.gust(st.vc); st.ngd=1+(st.ngc-1)*0.5*st.Vd/st.vc; },
  step(st,dt){ st.ph+=dt*0.25; },
  draw(g,W,H,st,C){
    const r={x:W*0.1,y:H*0.13,w:W*0.84,h:H*0.69}, vmax=st.Vd*1.06, nmax=Math.max(st.nl,st.ngc)+0.6, nmin=Math.min(st.nn,2-st.ngc)-0.8;
    const xt=[]; for(let v=0;v<=vmax*KT;v+=50) xt.push(v); const yt=[]; for(let n=Math.ceil(nmin);n<=nmax;n++) yt.push(n);
    const Q=lplot(g,r,[0,vmax*KT],[nmin,nmax],{xt,yt,xl:"السرعة المكافئة (kt)",xlr:true,yl:"n (g)"}), P={X:v=>Q.X(v*KT),Y:Q.Y};
    const Vp=Math.min(st.Va,st.Vd), pos=[]; for(let i=0;i<=60;i++){ const V=Vp*i/60; pos.push([P.X(V),P.Y(Math.min(st.nl,(V/st.Vs)**2))]); }
    const neg=[], Vn=Math.min(st.vc,st.Vs*Math.sqrt(-st.nn/0.8)); for(let i=0;i<=40;i++){ const V=Vn*i/40; neg.push([P.X(V),P.Y(Math.max(st.nn,-0.8*(V/st.Vs)**2))]); }   /* the wing upside down: about 0.8 of the lift (an example) */
    const env=[...pos]; if(st.Va<st.Vd) env.push([P.X(st.Vd),P.Y(st.nl)]); env.push([P.X(st.Vd),P.Y(0)],[P.X(st.vc),neg[40][1]],...neg.slice().reverse());
    g.fillStyle=mixC(C.panel,C.ctrl,0.16); g.beginPath(); env.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.fill();
    lline(g,env.concat([env[0]]),C.ctrl,2);
    lline(g,[[P.X(0),P.Y(1)],[P.X(st.vc),P.Y(st.ngc)],[P.X(st.Vd),P.Y(st.ngd)]],C.power,1.4,[6,4]); lline(g,[[P.X(0),P.Y(1)],[P.X(st.vc),P.Y(2-st.ngc)],[P.X(st.Vd),P.Y(2-st.ngd)]],C.power,1.4,[6,4]);
    lline(g,[[P.X(0),P.Y(1)],[P.X(vmax),P.Y(1)]],C.line,1,[2,4]);
    [["VS",st.Vs],["VA",st.Va],["VC",st.vc],["VNE",st.Vne],["VD",st.Vd]].filter(q=>q[1]<=vmax).sort((p,q)=>p[1]-q[1]).forEach(([l,v],i)=>{ const c=l==="VNE"?C.power:C.line; lline(g,[[P.X(v),r.y+r.h],[P.X(v),r.y]],c,l==="VNE"?1.6:1,l==="VNE"?null:[2,4]); ltx(g,l,P.X(v),r.y-7-(i%2)*12,{c:l==="VNE"?C.power:C.muted,s:10,m:true}); });
    const V=st.Vs+(st.vc-st.Vs)*(0.5+0.45*Math.sin(st.ph)), nlim=Math.min(st.nl,(V/st.Vs)**2), sw=Math.sin(st.ph*2.3), n=1+(nlim-1)*0.85*Math.max(0,sw)-0.6*Math.max(0,-sw);
    ldot(g,P.X(V),P.Y(n),6,C.accent);
    ltx(g,"خطوط الهبّات",P.X(st.vc)-8,P.Y(2-st.ngc)+9,{c:C.power,s:10,a:"right",rtl:true,bg:C.panel});
  },
  ro(st){ return [["سرعة الانهيار VS (1g)",nf(st.Vs*KT,0)+" kt"],["سرعة المناورة VA",nf(st.Va*KT,0)+" kt"],["سرعة الغوص VD ≈ 1.41 VC",nf(st.Vd*KT,0)+" kt"],["VNE ≈ 0.9 VD",nf(st.Vne*KT,0)+" kt"],["حمل الهبّة عند VC",nf(st.ngc,2)+" g"]]; },
  eq:["على منحنى الانهيار: n = ½ ρ V² C_L,max / (W/S)","V_A = V_S · √n_limit","هبّة: Δn = ρ₀ U_de V a K_g / (2 W/S) ، و K_g = 0.88μ/(5.3+μ)"],
  note:["الهيكل مصمم ليتحمّل 1.5 ضعف حد الحمل دون أن ينكسر (معامل الأمان)، لكن حد الطيار هو حد الحمل نفسه. وإذا القلابات نازلة، حد السيسنا الموجب ينزل إلى 3.0g.","سرعة المناورة بدليل السيسنا 172S: 105 عقدة مؤشرة بوزن 2,550 رطل، و98 بوزن 2,200، و90 بوزن 1,900. تقل كلما خف الوزن لأن سرعة الانهيار تقل.","VA تحمي من حركة واحدة كاملة بمقود واحد. الحركات الكاملة المتكررة أو المتعاكسة ممكن تتجاوز حد الهيكل حتى تحت VA.","الطائرة الأخف (W/S أصغر) تتأثر بالهبّات أكثر، لذلك ترتج الطائرات الصغيرة أكثر في الاضطراب.","بهذا الحساب وبأقصى وزن، هبّة صاعدة 50 قدماً بالثانية عند VNO، يعني 129 عقدة مؤشرة أو 126 مصحّحة (معايرة، KCAS)، تقرّب الحمل من الحد الموجب، وهبّة نازلة بنفس القوة تتعدى الحد السالب. وبوزن 1,900 رطل تتعدى الهبّة الصاعدة الحد الموجب أيضاً. قوة الـ50 قدماً بالثانية مثال من كتب التصميم، مو رقم من دليل السيسنا.","بالهواء المضطرب خفف السرعة: أقصى سرعة يوصي بيها دليل السيسنا 172S هي 105 عقدة مؤشرة بوزن 2,550 رطل، و98 بوزن 2,200، و90 بوزن 1,900، يعني نفس سرعة المناورة. وبهذي السرعات تبقى خطوط الهبّات بهذا الحساب داخل الحدين.","السرعات فوق VNO للهواء الهادئ فقط وبحذر. وهذا ما يعني إن كل سرعة تحت VNO تصلح للهواء المضطرب.","الرسم تقريبي وبسرعة مكافئة عند سطح البحر. الدليل ما يذكر VC ولا VD: أخذنا VC من VNO (126 عقدة مصحّحة)، وVD بحيث تكون VNE (160 عقدة مصحّحة) 0.9 منها."],
  quiz:[{q:"تحت سرعة المناورة VA، سحب المقود بقوة يؤدي إلى:",o:["كسر الجناح","انهيار الجناح قبل بلوغ حد الحمل","لا شيء"],a:1,why:"عند السرعة المنخفضة يبلغ الجناح أقصى رفع قبل أن يصل الحمل إلى حد الهيكل."},
        {q:"لماذا تتأثر الطائرات ذات حمل الجناح المنخفض بالهبّات أكثر؟",o:["لأن Δn يتناسب عكسياً مع W/S","لأنها أبطأ","لأن أجنحتها أقصر"],a:0,why:"نفس التغيّر في الرفع يُقسم على وزن أقل لكل متر مربع."}],
  show:{ar:"اعرض عارضة الجناح ودعامته على الطائرة",c7:["front_spar","wing_strut"]},
  ref:"الموضوع المقابل: غلاف الطيران ومخطط V-n (Flight Envelope, V-n Diagram)."
});
