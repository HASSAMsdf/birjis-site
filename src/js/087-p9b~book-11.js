/* ---------- Book 11: Jet Aircraft Systems (3/3): rectifiers, air systems, oxygen, evacuation, fire ---------- */
/* ---- 19 ---- */
/* the alternator's rating is 60 A at 28 V (elec.alternator), idle about 600 and the red line 2,700 RPM. Six pole pairs, a pulley ratio of 3 and the battery counted as a capacitor are example values: f = N × 3 / 60 × 6. The peak voltage is set in three passes so that the true mean is the regulated voltage */
LK("asy",{
  ar:"محوّل التيار TRU: التقويم والتموّج", en:"Transformer rectifier unit and ripple",
  alt:"مخطط كتلي من مولّد ثم مقوّم ثم بطارية إلى 28 فولت، وموجة الخرج المقوّمة مع التموّج بلا بطارية ومعها",
  intro:["كل أجهزة السيسنا تعمل بتيار مستمر 28 فولت، لكن أي مولّد دوّار يصنع تياراً متناوباً. في الطائرات الكبيرة وحدة منفصلة اسمها TRU تخفض الجهد وتقوّمه. في السيسنا لا توجد TRU: ستة صمامات ثنائية (دايودات) داخل المولّد نفسه تقوّم الأطوار الثلاثة، فيخرج ست نبضات في كل دورة كهربائية.",
         "المولّد يدور بحزام من المحرك، فتردده f يتبع دورات المحرك. الخرج المقوّم وحده يتموّج نحو 14% بين الذروة والقاع. البطارية موصولة على الخط نفسه فتملأ الفراغ بين النبضات، ويصير التموّج أصغر: ΔV ≈ I / (6 f · C)."],
  ctl:[{k:"N",ar:"دورات المحرك",min:600,max:2700,step:50,v:2400,f:v=>nf(v,0)+" RPM"},{k:"Iz",ar:"تيار الحمل",min:5,max:60,step:1,v:30,f:v=>nf(v,0)+" A"},{k:"Cm",ar:"تنعيم البطارية (مكثف مكافئ)",min:0,max:20,step:0.5,v:10,f:v=>nf(v,1)+" mF"},{k:"Vd",ar:"جهد الخرج المستهدف",min:24,max:30,step:0.5,v:28,f:v=>nf(v,1)+" V"}],
  pre:[{ar:"تطواف",set:{N:2400,Iz:30,Cm:10}},{ar:"المحرك على الهدوء",set:{N:600,Iz:30,Cm:10}},{ar:"بلا بطارية (للمقارنة)",set:{N:2400,Iz:30,Cm:0}}],
  calc(st){ st.f=st.N*3/60*6; const f=st.f, T=1/f, dt=T/600, N=Math.round(3*T/dt), C=st.Cm*1e-3; let Vpk=st.Vd/0.955;
    for(let q=0;q<3;q++){ st.rect=[]; st.filt=[]; let v=0, s=0, n=0, hi=0, lo=1e9; for(let i=0;i<N;i++){ const t=i*dt, a=(i/100)%1, et=Vpk*Math.cos((a-0.5)*Math.PI/3); v=C>0?Math.max(et,v-st.Iz/C*dt):et; if(i>=600){ s+=v; n++; hi=Math.max(hi,v); lo=Math.min(lo,v); } if(i>=600&&i%4===0){ st.rect.push([(t-T)*1000,et]); st.filt.push([(t-T)*1000,v]); } }
      st.mean=s/n; st.vmax=hi; st.vmin=lo; st.Vpk=Vpk; if(q<2) Vpk*=st.Vd/st.mean; }
    st.rpp=st.vmax-st.vmin; st.rpct=st.rpp/st.mean*100; st.fr=6*f; st.Pd=st.Iz*st.mean; st.Vpp0=st.Vpk*(1-Math.cos(Math.PI/6)); },
  scene(g,r,st,C){ const y=r.y+r.h*0.16, bw=r.w*0.232, bh=r.h*0.15, xs=[0,0.256,0.512,0.768].map(q=>r.x+r.w*q), tx=["مولّد","مقوّم","بطارية",nf(st.Vd,0)+" V"], cl=["struct","power","hyd","fuel"], a=st.t*st.N/400;
    xs.forEach((x,i)=>{ kBox(g,x,y,bw,bh,mixC(C.panel,KC(i===2&&!st.Cm?"muted":cl[i],C),i===2&&!st.Cm?0.12:0.35),C,tx[i],{s:i<3?9:11,tc:i===2&&!st.Cm?"muted":"ink"}); if(i<3) lline(g,[[x+bw,y+bh/2],[xs[i+1],y+bh/2]],C.ink,2); });
    lline(g,[[xs[0]+bw/2-Math.cos(a)*9,y-12-Math.sin(a)*9],[xs[0]+bw/2+Math.cos(a)*9,y-12+Math.sin(a)*9]],C.struct,3); ldot(g,xs[0]+bw/2,y-12,2.4,C.ink);
    ltx(g,"f = "+nf(st.f,0)+" Hz",xs[0],y+bh+16,{s:11,m:true,a:"left",c:C.muted}); ltx(g,nf(st.mean,1)+" V · "+nf(st.Pd/1000,2)+" kW",xs[3]+bw,y+bh+16,{s:11,m:true,a:"right",c:C.muted});
    ltx(g,"تموّج "+nf(st.rpct,1)+" %",r.x+r.w*0.5,y+bh+42,{s:13,w:600,rtl:true,c:st.rpct>5?C.power:C.ink});
    const wx=r.x, ww=r.w, wb=r.y+r.h*0.92, hh=r.h*0.24, v0=st.Vd-5, X=t=>wx+t/st.rect[st.rect.length-1][0]*ww, Y=v=>wb-clamp((v-v0)/8,0,1)*hh, ph=(st.t*0.25)%1, k=Math.floor(ph*(st.filt.length-1));
    lline(g,[[wx,wb],[wx+ww,wb]],C.muted,1); lline(g,st.rect.map(p=>[X(p[0]),Y(p[1])]),C.muted,1.2); lline(g,st.filt.map(p=>[X(p[0]),Y(p[1])]),C.power,2.2); ldot(g,X(st.filt[k][0]),Y(st.filt[k][1]),3.5,C.ink); },
  plot(st){ return {x:[0,st.rect[st.rect.length-1][0]],y:[st.Vd-8,st.Vd+12],xl:"الزمن ms",yl:"الجهد V",lines:[{pts:st.rect,c:"muted",w:1.2},{pts:st.filt,c:"power",w:2.2}],leg:[{c:"muted",t:"بلا بطارية"},{c:"power",t:"مع البطارية"},{c:"hyd",t:"المتوسط",dash:[4,4]}],hl:[{y:st.mean,c:"hyd"}]}; },
  ro(st){ return [["تردد المولّد f",nf(st.f,0)+" Hz"],["تردد التموّج 6 f",nf(st.fr,0)+" Hz"],["التموّج بلا بطارية",nf(st.Vpp0,2)+" V"],["التموّج الآن",nf(st.rpp,2)+" V ("+nf(st.rpct,1)+" %)"],["الجهد المتوسط",nf(st.mean,2)+" V"],["من قدرة المولّد 60 A",nf(st.Iz/60*100,0)+" %"]]; },
  eq:["V_dc ≈ 0.955 V_pk  (بلا بطارية)","ΔV_بلا بطارية = V_pk (1 − cos 30°)","ΔV ≈ I / (6 f C)"],
  note:["المولّد يعطي حتى 60 أمبير عند 28 فولت. أما عدد الأقطاب ونسبة البكرتين وتمثيل البطارية بمكثف فأرقام مثال، فلا تأخذ التردد رقماً لطائرتك.","المحاكاة مثالية: لا هبوط جهد في الدايودات، ومنظّم الجهد يثبّت المتوسط دائماً. في الحقيقة، والمحرك على دورات منخفضة مع حمل كبير، قد يضيء LOW VOLTS لأن المولّد لا يلحق.","الدايودات تتلف من الحرارة ومن عكس قطبي البطارية. دايود تالف يحذف نبضات فيكبر التموّج، وقد يُسمع صفيراً في السماعة يتغير مع دورات المحرك."],
  quiz:[{q:"لماذا يكون تموّج مقوّم الأطوار الثلاثة أقل من الطور الواحد؟",o:["لأن نبضاته ست في الدورة وأقرب إلى القيمة العظمى","لأنه أسخن","لأن جهده أعلى"],a:0,why:"النبضات المتقاربة تترك هبوطاً أصغر بين كل نبضة والتي تليها."},
        {q:"ماذا يحدث للتموّج إذا ارتفع تيار الحمل وبقيت البطارية نفسها؟",o:["يزداد","يقل","لا يتغير"],a:0,why:"ΔV ≈ I/(6 f C)."}],
  show:{ar:"اعرض المولّد على الطائرة",c7:["alternator_belt","battery"]},
  ref:"الموضوع: وحدات المحوّل المقوّم (Transformer Rectifier Units)."
});
/* ---- 20 ---- */
LK("asy",{
  ar:"جدول ضغط المقصورة: ارتفاع المقصورة والفرق الأقصى", en:"Cabin pressure schedule",
  alt:"منحنى ارتفاع المقصورة مع ارتفاع الطيران وحد 8000 قدم وفرق الضغط الأقصى",
  intro:["جسم الطائرة يتحمل فرق ضغط محدداً بين الداخل والخارج Δp_max. الطائرة ترفع الضغط داخل المقصورة ليبقى مريحاً، لكن لا يمكن أن يتجاوز الفرق الحد. فعند الارتفاع الأعلى يصبح ضغط المقصورة p_amb + Δp_max ويرتفع 'ارتفاع المقصورة' تدريجياً.",
         "يُصمَّم الجدول بحيث لا يتجاوز ارتفاع المقصورة نحو 8000 قدم عند أعلى ارتفاع طيران للطائرة. أما معدل صعود المقصورة فيبقى صغيراً (نحو 300–500 قدم/د) حفاظاً على راحة الأذنين."],
  ctl:[{k:"ft",ar:"ارتفاع الطيران",min:0,max:45000,step:500,v:37000,f:v=>nf(v,0)+" ft"},{k:"dp",ar:"فرق الضغط الأقصى",min:6,max:10,step:0.1,v:8.6,f:v=>nf(v,1)+" psi"},{k:"vs",ar:"معدل صعود الطائرة",min:0,max:3000,step:100,v:1800,f:v=>nf(v,0)+" ft/min"},{k:"ca",ar:"حد ارتفاع المقصورة المسموح",min:6000,max:10000,step:100,v:8000,f:v=>nf(v,0)+" ft"}],
  calc(st){ const FT=0.3048, ps=101.325, ppa=st.dp*6.89476; st.cab=ft=>{ const pc=Math.min(ps,isa(ft*FT).p/1000+ppa); let lo=0,hi=60000; for(let i=0;i<40;i++){ const m=(lo+hi)/2; if(isa(m*FT).p/1000>pc) lo=m; else hi=m; } return lo<30?0:lo; };
    st.ch=st.cab(st.ft); st.pa=isa(st.ft*FT).p/1000; st.dpn=Math.min(ps,st.pa+ppa)-st.pa; st.rc=(st.cab(st.ft+250)-st.cab(Math.max(0,st.ft-250)))/(st.ft<250?250+st.ft:500)*st.vs; st.okc=st.ch<=st.ca; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.5, rx=r.w*0.4, ry=r.h*0.2; g.fillStyle=mixC(C.panel,C.struct,0.25); g.strokeStyle=C.ink; g.lineWidth=1.5; g.beginPath(); g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2); g.fill(); g.stroke();
    const pulse=1+0.03*Math.sin(st.t*3); g.strokeStyle=mixC(C.panel,C.hyd,0.8); g.lineWidth=2; g.beginPath(); g.ellipse(cx,cy,rx*0.9*pulse,ry*0.8*pulse,0,0,Math.PI*2); g.stroke();
    for(let i=0;i<10;i++){ const a=i*Math.PI/5+st.t*0.2; larrow(g,cx+Math.cos(a)*rx*1.02,cy+Math.sin(a)*ry*1.02,cx+Math.cos(a)*rx*(1.02+0.1*Math.min(1,st.dpn/60)),cy+Math.sin(a)*ry*(1.02+0.1*Math.min(1,st.dpn/60)),C.power,1.4,5); }
    ltx(g,"داخل المقصورة: "+nf(st.ch,0)+" ft",cx,cy-6,{s:13,w:600,rtl:true}); ltx(g,"فرق الضغط "+nf(st.dpn/6.89476,2)+" psi",cx,cy+14,{s:12,rtl:true,c:C.muted}); ltx(g,"الارتفاع الخارجي "+nf(st.ft,0)+" ft",cx,r.y+r.h*0.12,{s:12,rtl:true}); },
  plot(st){ const pts=[]; for(let h=0;h<=45000;h+=500) pts.push([h,st.cab(h)]); return {x:[0,45000],y:[0,10000],xl:"ارتفاع الطيران ft",yl:"ارتفاع المقصورة ft",lines:[{pts,c:"hyd",w:2.4}],hl:[{y:st.ca,c:"power",t:"الحد"}],dots:[{x:st.ft,y:st.ch,c:st.okc?"hyd":"power"}]}; },
  ro(st){ return [["ارتفاع المقصورة",nf(st.ch,0)+" ft"],["ضغط الجو",nf(st.pa,1)+" kPa"],["فرق الضغط الحالي",nf(st.dpn/6.89476,2)+" psi"],["معدل صعود المقصورة",nf(st.rc,0)+" ft/min"],["حالة الارتفاع",st.okc?"ضمن الحد":"فوق الحد: الطائرة فوق سقفها"],["حالة المعدل",st.rc>500?"أعلى من المريح":"مريح"]]; },
  eq:["p_مقصورة = min( p_أرض ,  p_جو + Δp_max )","ارتفاع المقصورة = الارتفاع الجوي المكافئ لـ p_مقصورة","معدل صعود المقصورة = (d h_مقصورة / d h) × معدل صعود الطائرة"],
  note:["الجدول المبسط يُبقي المقصورة عند مستوى البحر حتى يبلغ الفرق حده الأقصى. أنظمة الطائرات الحقيقية تضيف منحنيات هبوط وصعود لراحة الركاب.","الفرق الأقصى وأرقام الارتفاع هنا أمثلة؛ الحدود المعتمدة في دليل الطائرة."],
  quiz:[{q:"عند الارتفاع الأعلى، ارتفاع المقصورة:",o:["يزداد قليلاً لأن فرق الضغط محدود","يبقى عند الصفر","ينقص"],a:0,why:"ضغط المقصورة = ضغط الجو + Δp_max."},
        {q:"لماذا يبقى معدل صعود المقصورة صغيراً؟",o:["لراحة الأذنين","لتوفير الوقود","لتبريد الهواء"],a:0,why:"تغيّر الضغط السريع يؤذي الأذن."}],
  show:{ar:"اعرض صمام التفريغ",fn:()=>lrnSel("outflow_valve")},
  ref:"الموضوع: أنظمة تضغيط المقصورة (Cabin Pressurization)."
});
/* ---- 21 ---- */
LK("asy",{
  ar:"وحدة دورة الهواء: التبريد بالتمدد", en:"Air cycle machine: cooling by expansion",
  alt:"مخطط: هواء ساخن من المحرك ثم مبادل حراري ثم توربين يوسّع الهواء ويبرده، ومنحنى حرارة الخروج مع نسبة التمدد",
  intro:["هواء المحرك المسحوب ساخن وكثيف ويصل لنحو 200 °C أو أكثر. تبرّده الوحدة بمرحلتين: مبادل حراري يمرر الحرارة إلى هواء خارجي، ثم توربين يوسّع الهواء من ضغط مرتفع إلى ضغط المقصورة فيبرد بشدة لأنه ينجز شغلاً على عمود التوربين.",
         "الحرارة بعد التمدد: T₂ = T₁ [1 − η_t (1 − π^(−(γ−1)/γ))] بحيث π نسبة الضغط عبر التوربين وη_t كفاءته. كلما زادت نسبة التمدد انخفضت الحرارة أكثر، لكن الرطوبة قد تتجمد في مخرج التوربين، فيُراقَب أن تبقى فوق نحو 0 °C."],
  ctl:[{k:"Tb",ar:"حرارة هواء السحب",min:150,max:260,step:5,v:200,f:v=>nf(v,0)+" °C"},{k:"Tr",ar:"حرارة هواء التبريد الخارجي",min:-10,max:50,step:1,v:30,f:v=>nf(v,0)+" °C"},{k:"ep",ar:"فعالية المبادل",min:0.5,max:0.95,step:0.01,v:0.75,f:v=>nf(v*100,0)+" %"},{k:"pi",ar:"نسبة التمدد",min:1.2,max:4,step:0.05,v:2.2,f:v=>nf(v,2)},{k:"et",ar:"كفاءة التوربين",min:0.6,max:0.92,step:0.01,v:0.8,f:v=>nf(v*100,0)+" %"}],
  pre:[{ar:"أرض حارة",set:{Tr:45,Tb:220}},{ar:"رحلة باردة",set:{Tr:-30,Tb:190}}],
  calc(st){ st.T1=st.Tb-st.ep*(st.Tb-st.Tr); const k=0.2857; st.To=pi=>{ const T=st.T1+273.15; return T*(1-st.et*(1-Math.pow(pi,-k)))-273.15; }; st.T2=st.To(st.pi); st.wt=1.005*(st.T1-st.T2); st.ice=st.T2<0; st.dT=st.Tb-st.T2; },
  scene(g,r,st,C){ const y=r.y+r.h*0.44, bw=r.w*0.2, bh=r.h*0.22, xs=[r.x+r.w*0.04,r.x+r.w*0.3,r.x+r.w*0.56,r.x+r.w*0.8], tx=["سحب المحرك","مبادل حراري","توربين تمدد","المقصورة"], T=[st.Tb,st.T1,st.T2,st.T2];
    xs.forEach((x,i)=>{ const f=clamp((T[i]+20)/260,0,1); kBox(g,x,y,bw*0.9,bh,mixC(C.panel,C.power,0.12+0.7*f),C,"",{}); ltx(g,tx[i],x+bw*0.45,y-12,{s:11,rtl:true}); ltx(g,nf(T[i],0)+" °C",x+bw*0.45,y+bh/2,{s:13,w:700,m:true,c:T[i]<0?C.hyd:C.ink}); if(i<3) larrow(g,x+bw*0.9,y+bh/2,xs[i+1],y+bh/2,C.muted,1.6,6); });
    for(let i=0;i<6;i++){ const f=(st.t*0.5+i/6)%1; ldot(g,xs[0]+(xs[3]+bw*0.9-xs[0])*f,y+bh+18,3,mixC(C.panel,f<0.4?C.power:C.hyd,0.9)); }
    ltx(g,st.ice?"خطر تجمد الرطوبة في المخرج":"حرارة المخرج مقبولة",r.x+r.w*0.5,r.y+r.h*0.9,{s:12,w:600,rtl:true,c:st.ice?C.power:C.ink}); },
  plot(st){ return {x:[1.2,4],y:[-80,st.T1],xl:"نسبة التمدد",yl:"حرارة المخرج °C",curves:[{f:st.To,c:"hyd"}],hl:[{y:0,c:"power",t:"0 °C"}],dots:[{x:st.pi,y:st.T2,c:st.ice?"power":"hyd"}]}; },
  ro(st){ return [["بعد المبادل",nf(st.T1,0)+" °C"],["بعد التوربين",nf(st.T2,1)+" °C"],["الانخفاض الكلي",nf(st.dT,0)+" °C"],["شغل مأخوذ من الهواء",nf(st.wt,0)+" kJ/kg"],["الحالة",st.ice?"قد تتجمد الرطوبة":"آمن من التجمد"]]; },
  eq:["T₁ = T_b − ε (T_b − T_ram)","T₂ = T₁ [1 − η_t (1 − π^(−0.2857))]","w = c_p (T₁ − T₂)"],
  note:["دورة مبسطة: الوحدة الحقيقية تضيف ضاغطاً وفاصل ماء ومراحل مبادلات، وتتحكم بحرارة المخرج بخلطها مع هواء حار.","الشغل المأخوذ من التوربين يدير المروحة والضاغط على العمود نفسه."],
  quiz:[{q:"لماذا يبرد الهواء عند مروره بالتوربين؟",o:["لأنه ينجز شغلاً فيفقد طاقته الحرارية","لأنه يمر بالماء","لأنه يضغط"],a:0,why:"التمدد مع انتزاع شغل يخفض الحرارة."},
        {q:"أي المتغيرات يخفض الحرارة الخارجة أكثر؟",o:["نسبة تمدد أكبر","كفاءة توربين أقل","هواء خارجي أسخن"],a:0,why:"π أكبر يعطي تبريداً أكبر."}],
  show:{ar:"اعرض وحدة دورة الهواء",fn:()=>lrnSel("pack_acm")},
  ref:"الموضوع: دورة الهواء للتكييف (Air Cycle Refrigeration)."
});
/* ---- 22 ---- */
LK("asy",{
  ar:"هواء السحب من المحرك والمبرّد المسبق", en:"Engine bleed air temperature and the precooler",
  alt:"ضاغط محرك بمراحل ومخرجي سحب منخفض وعالٍ، ومنحنى حرارة الهواء المسحوب مع نسبة الضغط عند نقطة السحب",
  intro:["الهواء يسخن كلما ضُغِط في الضاغط. عند سحبه من مرحلة وسطى (منفذ منخفض) تكون حرارته أقل مما لو سُحب من مرحلة أخيرة (منفذ عالٍ). تتحكم الطائرة بمنفذ السحب بحسب حاجتها: المنفذ المنخفض يوفر الوقود، والعالي يلزم عند دوران بطيء.",
         "الحرارة بعد الضغط: T = T₀ [1 + (π^(0.2857) − 1)/η_c]. تتجاوز غالباً 250 °C، فتمرر الطائرة الهواء بمبرّد مسبق يبرّده بهواء المروحة إلى نحو 200 °C لحماية الأنابيب ولأن الحد الأعلى يجب أن يبقى دون حرارة الاشتعال التلقائي للوقود في حال تسرب."],
  ctl:[{k:"opr",ar:"نسبة الضغط الكلية للمحرك",min:10,max:50,step:1,v:32,f:v=>nf(v,0)},{k:"x",ar:"موقع السحب على الضاغط",min:0.2,max:1,step:0.02,v:0.6,f:v=>nf(v*100,0)+" %"},{k:"Ti",ar:"حرارة الدخول",min:-50,max:50,step:1,v:15,f:v=>nf(v,0)+" °C"},{k:"ec",ar:"كفاءة الضاغط",min:0.8,max:0.92,step:0.01,v:0.87,f:v=>nf(v*100,0)+" %"},{k:"mb",ar:"تدفق السحب",min:0.1,max:1.5,step:0.05,v:0.6,f:v=>nf(v,2)+" kg/s"}],
  pre:[{ar:"منفذ منخفض",set:{x:0.5}},{ar:"منفذ عالٍ",set:{x:0.95}}],
  calc(st){ st.pb=x=>Math.pow(st.opr,x); st.Tbf=x=>(st.Ti+273.15)*(1+(Math.pow(st.pb(x),0.2857)-1)/st.ec)-273.15; st.pr=st.pb(st.x); st.Tb=st.Tbf(st.x); st.Ts=200; st.q=st.mb*1.005*Math.max(0,st.Tb-st.Ts); st.over=st.Tb>st.Ts; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.06, w=r.w*0.62, cy=r.y+r.h*0.45, h0=r.h*0.3, n=10; for(let i=0;i<n;i++){ const f=i/(n-1), x=x0+f*w, hh=h0*(1-0.55*f), on=Math.abs(f-st.x)<0.06;
      g.fillStyle=mixC(C.panel,C.power,0.12+0.7*clamp((st.Tbf(Math.max(f,0.02))+50)/700,0,1)); g.fillRect(x,cy-hh/2,w/n-2,hh); g.strokeStyle=on?C.ink:C.line; g.lineWidth=on?2:1; g.strokeRect(x,cy-hh/2,w/n-2,hh); }
    const bx=x0+st.x*w+w/n*0.5; lline(g,[[bx,cy-h0*0.5],[bx,r.y+r.h*0.18]],C.ink,3); ltx(g,"سحب "+nf(st.Tb,0)+" °C",bx,r.y+r.h*0.1,{s:12,w:600,rtl:true,c:st.over?C.power:C.ink});
    const px=r.x+r.w*0.78; kBox(g,px,r.y+r.h*0.2,r.w*0.16,r.h*0.3,mixC(C.panel,C.hyd,0.3),C,"مبرّد مسبق",{s:11}); lline(g,[[bx,r.y+r.h*0.18],[px,r.y+r.h*0.3]],C.power,2); ltx(g,nf(Math.min(st.Tb,st.Ts),0)+" °C",px+r.w*0.08,r.y+r.h*0.58,{s:13,w:700,m:true});
    ltx(g,"حرارة محكومة بعد المبرّد",px+r.w*0.08,r.y+r.h*0.66,{s:10,rtl:true,c:C.muted}); ltx(g,"حرارة المبرّد المنزوعة "+nf(st.q,0)+" kW",r.x+r.w*0.5,r.y+r.h*0.9,{s:12,rtl:true,c:C.muted}); },
  plot(st){ return {x:[0.2,1],y:[0,900],xl:"موقع السحب",yl:"حرارة الهواء °C",curves:[{f:st.Tbf,c:"power"}],hl:[{y:st.Ts,c:"hyd",t:"هدف المبرّد"}],dots:[{x:st.x,y:st.Tb,c:"power"}]}; },
  ro(st){ return [["نسبة الضغط عند المنفذ",nf(st.pr,1)],["حرارة الهواء المسحوب",nf(st.Tb,0)+" °C"],["الهدف بعد المبرّد",nf(st.Ts,0)+" °C"],["الحرارة المنزوعة",nf(st.q,0)+" kW"]]; },
  eq:["π_سحب = OPR^x","T = T₀ [1 + (π^0.2857 − 1)/η_c]","Q = ṁ c_p (T − T_هدف)"],
  note:["الحساب لضغط ثابت الحرارة النوعية 1.005 kJ/kg·K، وهو تقريب. ارتفاع الحرارة الفعلي يتأثر بتبريد الجدران والتسرب.","اختيار المنفذ يعتمد على الارتفاع وقدرة المحرك، فالمنفذ المنخفض يوفر وقوداً لأن الضغط المطلوب أقل."],
  quiz:[{q:"أي منفذ يعطي هواءً أسخن؟",o:["المنفذ العالي (قرب نهاية الضاغط)","المنفذ المنخفض","متساويان"],a:0,why:"الضغط أعلى فالحرارة أعلى."},
        {q:"ما دور المبرّد المسبق؟",o:["خفض الحرارة إلى حد آمن للأنابيب","رفع الضغط","زيادة التدفق"],a:0,why:"يبرّد هواء السحب بهواء المروحة."}],
  show:{ar:"اعرض صمام السحب",fn:()=>lrnSel("eng_bleed_valve")},
  ref:"الموضوع: أنظمة الهواء المضغوط (Pneumatic Systems)."
});
/* ---- 23 ---- */
LK("asy",{
  ar:"التهوية وتركيز ثاني أكسيد الكربون", en:"Cabin ventilation and carbon dioxide",
  alt:"مقصورة بمسافرين وهواء جديد يدخل وهواء يخرج، ومنحنى تركيز ثاني أكسيد الكربون مع الزمن نحو قيمة الاستقرار",
  intro:["كل مسافر ينتج نحو 0.005 L/s من ثاني أكسيد الكربون. في المقصورة المغلقة يتراكم الغاز حتى يتوازن مع تدفق الهواء الجديد: C_ss = C_خارج + (G·N)/Q_جديد. كلما قل الهواء الجديد لكل راكب ارتفع التركيز.",
         "الوصول إلى القيمة المستقرة بطيء بالنسبة لحجم المقصورة: τ = V / Q_جديد. وإعادة تدوير الهواء مع ترشيحه لا تخفض CO₂ لأن المرشح لا يزيله، فمعيار التهوية هو الهواء الخارجي الداخل فقط."],
  ctl:[{k:"N",ar:"عدد الركاب",min:20,max:550,step:5,v:180,f:v=>nf(v,0)},{k:"q",ar:"هواء جديد لكل راكب",min:2,max:12,step:0.1,v:5,f:v=>nf(v,1)+" L/s"},{k:"V",ar:"حجم المقصورة",min:100,max:1200,step:10,v:300,f:v=>nf(v,0)+" m³"},{k:"Co",ar:"CO₂ في الهواء الخارجي",min:380,max:500,step:5,v:420,f:v=>nf(v,0)+" ppm"}],
  pre:[{ar:"تهوية قليلة",set:{q:3}},{ar:"تهوية جيدة",set:{q:9}}],
  calc(st){ const Q=st.q*st.N/1000, G=0.005*st.N/1000; st.Q=Q; st.tau=st.V/Q; st.Css=st.Co+G/Q*1e6; st.Cf=t=>st.Css-(st.Css-st.Co)*Math.exp(-t*60/st.tau); st.ach=Q*3600/st.V; st.C60=st.Cf(60); },
  scene(g,r,st,C){ const x0=r.x+r.w*0.08, w=r.w*0.84, y0=r.y+r.h*0.3, h=r.h*0.3; g.fillStyle=mixC(C.panel,C.struct,0.15); g.fillRect(x0,y0,w,h); g.strokeStyle=C.ink; g.lineWidth=1.4; g.strokeRect(x0,y0,w,h);
    const n=Math.min(60,Math.round(st.N/9)); for(let i=0;i<n;i++){ ldot(g,x0+12+((i*37)%(w-24)),y0+h*0.3+(i%6)*h*0.1,2.6,C.muted); }
    const sev=clamp((st.Css-400)/3000,0,1); for(let i=0;i<14;i++){ const f=(st.t*0.2+i/14)%1; ldot(g,x0+f*w,y0+h*0.12+((i*53)%10)*h*0.04,3.2+sev*2,mixC(C.panel,C.power,0.2+0.7*sev),0.8); }
    for(let i=0;i<4;i++){ const f=(st.t*0.4+i/4)%1; larrow(g,x0+w*(0.15+0.2*i),y0-30+f*14,x0+w*(0.15+0.2*i),y0-10+f*14,C.hyd,1.8,6); } ltx(g,"هواء جديد "+nf(st.Q*1000,0)+" L/s",x0+w*0.5,y0-44,{s:12,rtl:true,c:C.hyd});
    ltx(g,"CO₂ المستقر "+nf(st.Css,0)+" ppm",r.x+r.w*0.5,y0+h+30,{s:13,w:600,rtl:true,c:st.Css>2500?C.power:C.ink}); ltx(g,"تجدد الهواء "+nf(st.ach,1)+" مرة بالساعة",r.x+r.w*0.5,y0+h+52,{s:12,rtl:true,c:C.muted}); },
  plot(st){ return {x:[0,60],y:[300,Math.max(1500,st.Css*1.1)],xl:"الزمن min",yl:"CO₂ ppm",curves:[{f:st.Cf,c:"power"}],hl:[{y:1000,c:"hyd",t:"1000"},{y:st.Css,c:"muted",t:"المستقر"}],dots:[{x:60,y:st.C60,c:"power"}]}; },
  ro(st){ return [["هواء جديد كلي",nf(st.Q*1000,0)+" L/s"],["ثابت الزمن τ",nf(st.tau/60,1)+" min"],["CO₂ المستقر",nf(st.Css,0)+" ppm"],["بعد ساعة",nf(st.C60,0)+" ppm"],["مرات تجدد الهواء",nf(st.ach,1)+" /h"]]; },
  eq:["C_ss = C_خارج + G N / Q_جديد","τ = V / Q_جديد","C(t) = C_ss − (C_ss − C₀) e^(−t/τ)"],
  note:["التهوية في الطائرات الحقيقية تقاس بحجم هواء جديد لكل شخص، ويعتمد مقدارها على الطراز ومرحلة الرحلة.","الأرقام تقريبية؛ هذا النموذج يفترض خلطاً كاملاً للهواء، بينما تتفاوت التراكيز فعلاً بين مناطق المقصورة."],
  quiz:[{q:"لو ضاعفنا الهواء الجديد لكل راكب، فإضافة CO₂ فوق الخارج:",o:["تنخفض إلى النصف","تتضاعف","لا تتغير"],a:0,why:"C_ss − C_خارج يتناسب عكسياً مع Q."},
        {q:"هل يخفض ترشيح الهواء المعاد تدويره CO₂؟",o:["لا، لا يزيله المرشح","نعم تماماً","جزئياً بالحرارة"],a:0,why:"المرشحات تحجز الجسيمات لا الغازات."}],
  show:{ar:"اعرض مراوح إعادة التدوير",fn:()=>lrnSel("recirc_fan")},
  ref:"الموضوع: التهوية وجودة الهواء في المقصورة (Cabin Air Quality)."
});
/* ---- 24 ---- */
const ayTUC=[[18000,1500],[22000,500],[25000,240],[28000,165],[30000,90],[35000,45],[40000,18],[45000,12]];
function ayTucAt(ft){ if(ft<=ayTUC[0][0]) return ayTUC[0][1]; for(let i=1;i<ayTUC.length;i++){ if(ft<=ayTUC[i][0]){ const a=ayTUC[i-1], b=ayTUC[i], f=(ft-a[0])/(b[0]-a[0]); return Math.exp(Math.log(a[1])+(Math.log(b[1])-Math.log(a[1]))*f); } } return ayTUC[ayTUC.length-1][1]; }
LK("asy",{
  ar:"فقدان الضغط: كم من الوقت لدينا؟", en:"Decompression through a hole and time of useful consciousness",
  alt:"مقصورة بها ثقب يتسرب منه الهواء، ومنحنى ارتفاع المقصورة مع الزمن مقابل حد 14000 قدم وزمن الوعي المفيد",
  intro:["عند وجود فتحة في جسم الطائرة يندفع الهواء إلى الخارج بسرعة الصوت إذا كان فرق الضغط كبيراً، فينخفض ضغط المقصورة تقريباً أسّياً: τ = V / (0.58 C_d A √(γ R T)). كلما كبرت الفتحة أو صغر الحجم قصر الوقت.",
         "ما يهم الإنسان هو 'زمن الوعي المفيد' عند الارتفاع الذي وصلت إليه المقصورة، وهو يقصر بسرعة مع الارتفاع (دقائق عند 25000 قدم، ثوانٍ عند 40000). لذلك تنزل أقنعة الأكسجين تلقائياً عند 14000 قدم تقريباً، وتبدأ الطائرة هبوطاً طارئاً."],
  ctl:[{k:"ft",ar:"ارتفاع الطيران",min:20000,max:43000,step:500,v:37000,f:v=>nf(v,0)+" ft"},{k:"Ah",ar:"مساحة الفتحة",min:50,max:10000,step:50,v:1000,f:v=>nf(v,0)+" cm²"},{k:"Vc",ar:"حجم المقصورة",min:100,max:800,step:10,v:300,f:v=>nf(v,0)+" m³"},{k:"cc",ar:"ارتفاع المقصورة قبل الحادث",min:0,max:8000,step:100,v:6500,f:v=>nf(v,0)+" ft"}],
  pre:[{ar:"نافذة صغيرة",set:{Ah:400}},{ar:"فتحة كبيرة",set:{Ah:8000}}],
  calc(st){ const FT=0.3048, po=isa(st.ft*FT).p, R=287.05, T=288, g=1.4, A=st.Ah*1e-4, Cd=0.8, dt=0.05; let pc=isa(st.cc*FT).p, tt=0; st.tr=[]; st.t14=Infinity; const alt=p=>{ let lo=0,hi=60000; for(let i=0;i<30;i++){ const m=(lo+hi)/2; if(isa(m*FT).p>p) lo=m; else hi=m; } return lo; };
    for(let i=0;i<=3000;i++){ tt=i*dt; const ca=alt(pc); if(i%4===0) st.tr.push([tt,ca]); if(ca>=14000&&!isFinite(st.t14)) st.t14=tt; const pr=pc/po; let m; if(pr>1.893) m=Cd*A*pc*Math.sqrt(g/(R*T))*Math.pow(2/(g+1),(g+1)/(2*(g-1))); else if(pr>1.0001){ const r=1/pr; m=Cd*A*pc*Math.sqrt(2*g/((g-1)*R*T))*Math.sqrt(Math.max(0,Math.pow(r,2/g)-Math.pow(r,(g+1)/g))); } else m=0; pc-=R*T/(st.Vc)*m*dt; if(pc<po) pc=po; }
    st.cf=st.tr[st.tr.length-1][1]; st.tuc=ayTucAt(st.cf); st.tau=st.Vc/(0.58*Cd*A*Math.sqrt(g*R*T)); st.cabAt=t=>{ const k=Math.min(st.tr.length-1,Math.max(0,Math.round(t/(dt*4)))); return st.tr[k][1]; }; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.1, w=r.w*0.8, y0=r.y+r.h*0.25, h=r.h*0.34, tm=(st.t*3)%60, ca=st.cabAt(tm), f=clamp(ca/st.ft,0,1); g.fillStyle=mixC(C.panel,C.hyd,0.12+0.3*(1-f)); g.beginPath(); g.ellipse(x0+w/2,y0+h/2,w/2,h/2,0,0,Math.PI*2); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.5; g.stroke();
    const hx=x0+w*0.78, hy=y0+h*0.1; ldot(g,hx,hy,4+Math.sqrt(st.Ah)/10,C.bg); for(let i=0;i<10;i++){ const q=(st.t*1.6+i*0.37)%1; ldot(g,hx+q*50,hy-q*34+((i*7)%5),2.4*(1-q),C.hyd,1-q); }
    ltx(g,"بعد "+nf(tm,0)+" s : ارتفاع المقصورة "+nf(ca,0)+" ft",x0+w/2,y0+h/2,{s:13,w:600,rtl:true,c:ca>=14000?C.power:C.ink}); kBar(g,x0,r.y+r.h*0.82,w,10,ca/Math.max(st.ft,14000),ca>=14000?"power":"hyd",C,"حد الأقنعة 14000 ft"); },
  plot(st){ return {x:[0,Math.min(st.tr[st.tr.length-1][0],Math.max(15,Math.round(6*st.tau)))],y:[0,st.ft*1.05],xl:"الزمن s",yl:"ارتفاع المقصورة ft",lines:[{pts:st.tr,c:"hyd",w:2.4}],hl:[{y:14000,c:"power",t:"14000 ft"},{y:st.ft,c:"muted",t:"الخارج"}],dots:isFinite(st.t14)?[{x:st.t14,y:14000,c:"power",t:nf(st.t14,0)+" s"}]:[]}; },
  ro(st){ return [["ثابت الزمن τ",nf(st.tau,1)+" s"],["وقت بلوغ 14000 ft",isFinite(st.t14)?nf(st.t14,0)+" s":"لا يبلغ"],["ارتفاع المقصورة النهائي",nf(st.cf,0)+" ft"],["زمن الوعي المفيد التقريبي",st.tuc>=120?nf(st.tuc/60,1)+" min":nf(st.tuc,0)+" s"]]; },
  eq:["τ = V / (0.58 C_d A √(γ R T))","dp/dt = −(R T / V) ṁ(p)","ṁ = C_d A p √(γ/RT) (2/(γ+1))^((γ+1)/(2(γ−1)))  عند الاختناق"],
  note:["التمدد المتجه للخارج يُحاكى بتدفق خانق إذا تجاوزت نسبة الضغط 1.89. أثر الحرارة والتسرب عبر الأبواب أهمل.","أزمنة الوعي المفيد تقريبية جداً وتتفاوت بين الأشخاص؛ العبرة أنها تنهار بين 25 و40 ألف قدم."],
  quiz:[{q:"تكبير الثقب يجعل زمن فقدان الضغط:",o:["أقصر","أطول","كما هو"],a:0,why:"τ يتناسب عكسياً مع المساحة."},
        {q:"ما فائدة الهبوط الطارئ بعد فقدان الضغط؟",o:["الوصول إلى ارتفاع يتنفس فيه الناس","توفير الوقود","تقليل الضجيج"],a:0,why:"الأقنعة تعطي أكسجين لمدة محدودة."}],
  show:{ar:"اعرض مولدات الأكسجين",fn:()=>lrnSel("oxygen_pax")},
  ref:"الموضوع: فقدان ضغط المقصورة والنزول الطارئ (Rapid Decompression)."
});
/* ---- 25 ---- */
/* 14,000 ft: the service ceiling (perf.ceiling). The states follow the FAA's AIM 8-1-2: night vision from 5,000 ft, judgment, memory and alertness from 12,000 ft. The equivalent altitude is the one at which ordinary air gives the same alveolar oxygen pressure */
LK("asy",{
  ar:"الأكسجين: الضغط الجزئي والقناع", en:"Oxygen partial pressure and the mask",
  alt:"رئتان وسيسنا على سلّم ارتفاع، ومنحنى ضغط الأكسجين في الحويصلات مع الارتفاع للهواء العادي وللنسبة المختارة مع حد 12,000 قدم",
  intro:["نسبة الأكسجين في الهواء ثابتة (21%) في كل ارتفاع تصله السيسنا، لكن ضغطه الجزئي ينخفض مع الضغط الكلي، وهو ما يهم الجسم. ضغط الأكسجين في الحويصلات بالكيلوباسكال: P_A = F_O₂ (p − 6.3) − P_CO₂ / 0.8، حيث 6.3 ضغط بخار الماء، وP_CO₂ ضغط ثاني أكسيد الكربون في الحويصلات.",
         "مقصورة السيسنا غير مضغوطة: ارتفاعك هو ارتفاع الطائرة نفسه. فوق 12,000 قدم يبدأ الحكم والذاكرة والانتباه بالضعف، وقد لا تشعر بذلك. رفع نسبة الأكسجين بقناع أو أنبوب أنفي محمول يعوّض نقص الضغط، فتصير كأنك على ارتفاع أقل."],
  ctl:[{k:"ft",ar:"الارتفاع الضغطي",min:0,max:15000,step:500,v:10000,f:v=>nf(v,0)+" ft"},{k:"fo",ar:"نسبة الأكسجين المستنشق",min:21,max:60,step:1,v:21,f:v=>nf(v,0)+" %"}],
  pre:[{ar:"مستوى البحر",set:{ft:0,fo:21}},{ar:"سقف السيسنا، هواء عادي",set:{ft:14000,fo:21}},{ar:"سقف السيسنا، أكسجين محمول (مثال)",set:{ft:14000,fo:35}}],
  calc(st){ const FT=0.3048; st.PA=(h,f)=>{ const p=isa(h*FT).p/1000, pc=Math.max(2.7,5.3-2.6*h/25000); return f/100*(p-6.3)-pc/0.8; }; st.p=isa(st.ft*FT).p/1000; st.pa=st.PA(st.ft,st.fo); st.p0=st.PA(0,21); st.p12=st.PA(12000,21); st.pct=st.pa/st.p0*100; st.eqa=st.pa>=st.p0?0:kRoot(h=>st.PA(h,21)-st.pa,0,30000);
    st.lv=st.eqa>=11950?2:st.eqa>4950?1:0; st.msg=["الأكسجين كافٍ","الرؤية الليلية تضعف","الحكم والذاكرة يضعفان"][st.lv]; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.27, cy=r.y+r.h*0.42, s=Math.min(r.w*0.17,r.h*0.27), br=0.5+0.5*Math.sin(st.t*(1.8+st.lv*0.5)), col=[C.hyd,C.fuel,C.power][st.lv]; [-1,1].forEach(sg=>{ g.fillStyle=mixC(C.panel,col,0.3+0.35*Math.min(1,st.pct/100)); g.beginPath(); g.ellipse(cx+sg*s*0.55,cy,s*(0.42+0.05*br),s*(0.7+0.07*br),sg*0.08,0,Math.PI*2); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.3; g.stroke(); });
    lline(g,[[cx,cy-s*0.95],[cx,cy-s*0.2]],C.ink,3); if(st.fo>21) for(let i=0;i<4;i++){ const f=(st.t*0.6+i/4)%1; ldot(g,cx+(i%2?2.5:-2.5),cy-s*(1.25-f*0.9),2.2,C.ctrl,0.9*(1-f*0.5)); }
    ltx(g,"P_A = "+nf(st.pa,1)+" kPa",cx,cy+s*1.08,{s:12,w:700,m:true,c:st.lv===2?C.power:C.ink}); ltx(g,nf(st.pct,0)+" % من مستوى البحر",cx,cy+s*1.08+18,{s:10,rtl:true,c:C.muted});
    const ax=r.x+r.w*0.97, yb=r.y+r.h*0.78, yt=r.y+r.h*0.17, Y=h=>yb-(yb-yt)*h/15000; lline(g,[[ax,yb],[ax,yt]],C.muted,1.4); [0,5000,10000,15000].forEach(h=>lline(g,[[ax-5,Y(h)],[ax,Y(h)]],C.muted,1.4)); ltx(g,"15,000 ft",ax,yt-9,{s:9,m:true,a:"right",c:C.muted}); lline(g,[[ax-r.w*0.4,Y(12000)],[ax,Y(12000)]],C.power,1,[3,3]); lplane(g,ax-r.w*0.21,Y(st.ft)-3,r.w*0.3,0,C,{c7:1}); g.fillStyle=mixC(C.panel,C.hyd,0.5); g.fillRect(ax-r.w*0.4,yb+8,r.w*0.42,3);
    ltx(g,st.eqa>0?"يكافئ هواء عادياً عند "+nf(st.eqa,0)+" ft":"مستوى البحر أو أفضل",r.x+r.w*0.5,r.y+r.h*0.02,{s:10.5,w:600,rtl:true}); ltx(g,st.msg,r.x+r.w*0.5,r.y+r.h*0.95,{s:12,w:600,rtl:true,c:col}); },
  plot(st){ return {x:[0,15000],y:[0,Math.max(18,st.fo>21?st.PA(0,st.fo)*1.25:0)],xt:[0,5000,10000],xl:"الارتفاع ft",yl:"P_A kPa",curves:[{f:h=>st.PA(h,21),c:"muted"}].concat(st.fo>21?[{f:h=>st.PA(h,st.fo),c:"hyd"}]:[]),leg:[{c:"muted",t:"هواء عادي"},{c:"power",t:"12,000 ft",dash:[4,4]}].concat(st.fo>21?[{c:"hyd",t:"النسبة الحالية"}]:[]),hband:[{y0:0,y1:st.p12,c:"power",a:0.12}],hl:[{y:st.p12,c:"power"}],dots:[{x:st.ft,y:st.pa,c:["hyd","fuel","power"][st.lv]}]}; },
  ro(st){ return [["الضغط الكلي",nf(st.p,1)+" kPa"],["ضغط الأكسجين في الحويصلات",nf(st.pa,1)+" kPa"],["نسبة من مستوى البحر",nf(st.pct,0)+" %"],["الارتفاع المكافئ بالهواء",st.eqa>0?nf(st.eqa,0)+" ft":"مستوى البحر أو أفضل"],["الحالة",st.msg]]; },
  eq:["P_A = F_O₂ (p − 6.3) − P_CO₂ / 0.8   (kPa)","P_CO₂ ≈ 5.3 kPa عند مستوى البحر، ويقل مع الارتفاع","حد 12,000 ft ≈ 7.1 kPa"],
  note:["المعادلة تقريب شائع للحويصلات. الأرقام الفعلية تختلف من شخص إلى آخر، والتدخين والتعب يجعلان الأعراض تبدأ أبكر.","دليل الطيارين الأمريكي AIM: الرؤية الليلية تضعف من 5,000 قدم، والحكم والذاكرة والانتباه بين 12,000 و15,000. وينصح بالأكسجين فوق 10,000 نهاراً و5,000 ليلاً.","القاعدة الأمريكية: الطاقم يستعمل الأكسجين بعد 30 دقيقة بين 12,500 و14,000 قدم، وفوراً فوق 14,000. قواعد بلدك قد تختلف.","سقف السيسنا العملي 14,000 قدم، فهي تصل إلى هذه الارتفاعات. إذا شعرت بصداع أو نشوة أو بطء تفكير فانزل فوراً."],
  quiz:[{q:"لماذا يقل الأكسجين الذي يستفيد منه الجسم رغم ثبات نسبة 21%؟",o:["لأن الضغط الكلي يهبط فيهبط الضغط الجزئي","لأن النسبة تتغير","لأن الحرارة ترتفع"],a:0,why:"الضغط الجزئي = النسبة × الضغط الكلي."},
        {q:"ما أثر قناع الأكسجين عند ارتفاع عالٍ؟",o:["يرفع الضغط الجزئي للأكسجين","يخفض الضغط","لا أثر"],a:0,why:"نسبة الأكسجين F_O₂ تصير أكبر من 21%."}],
  show:{ar:"اعرض الشاشات التي تقرأ منها الارتفاع",c7:["g1000_displays_gi275"]},
  ref:"الموضوع: فسيولوجيا الطيران والأكسجين (Aviation Physiology)."
});
/* ---- 26 ---- */
LK("asy",{
  ar:"الإخلاء في 90 ثانية", en:"Emergency evacuation time",
  alt:"مقصورة من أعلى فيها صف من المخارج ومسافرون يتحركون نحوها، ومنحنى عدد المخلَين مع الزمن مقابل حد 90 ثانية",
  intro:["من شروط اعتماد الطائرة أن يمكن إخلاء كل ركابها بسعتها القصوى خلال 90 ثانية باستخدام نصف المخارج فقط (أي مع افتراض أن نصفها غير صالح). تتدفق الركاب عبر كل مخرج بمعدل شبه ثابت تقريباً.",
         "زمن الإخلاء ≈ زمن تهيئة المخرج + N / (n · r). وكل ما يبطئ التدفق، كحقائب في الممر أو مخرج محجوب، يزيد الزمن. لهذا تُحسب أعداد وأنواع المخارج بما يتناسب مع عدد المقاعد."],
  ctl:[{k:"N",ar:"عدد الركاب",min:100,max:850,step:5,v:189,f:v=>nf(v,0)},{k:"n",ar:"عدد المخارج الصالحة",min:2,max:16,step:1,v:4,f:v=>nf(v,0)},{k:"r",ar:"معدل المخرج الواحد",min:20,max:90,step:1,v:45,f:v=>nf(v,0)+" pax/min"},{k:"d0",ar:"زمن فتح المخرج",min:3,max:25,step:1,v:10,f:v=>nf(v,0)+" s"}],
  pre:[{ar:"طائرة ممرّ واحد",set:{N:189,n:4,r:45}},{ar:"طائرة كبيرة",set:{N:600,n:12,r:50}}],
  calc(st){ st.tev=st.d0+st.N/(st.n*st.r/60); st.ok=st.tev<=90; st.fl=t=>Math.min(st.N,Math.max(0,(t-st.d0)*st.n*st.r/60)); st.nmin=Math.ceil(st.N/((90-st.d0)*st.r/60)); },
  scene(g,r,st,C){ const x0=r.x+r.w*0.06, w=r.w*0.88, y0=r.y+r.h*0.3, h=r.h*0.3; g.fillStyle=mixC(C.panel,C.struct,0.15); g.fillRect(x0,y0,w,h); g.strokeStyle=C.ink; g.lineWidth=1.4; g.strokeRect(x0,y0,w,h);
    const n=st.n, tm=(st.t*5)%100; for(let i=0;i<n;i++){ const x=x0+w*(0.1+0.8*i/Math.max(1,n-1)), top=i%2===0; g.fillStyle=C.bg; g.fillRect(x-7,(top?y0-3:y0+h-3),14,6); g.strokeRect(x-7,(top?y0-3:y0+h-3),14,6); const fr=clamp((tm-st.d0)/(st.tev-st.d0),0,1); const k=12; for(let j=0;j<k;j++){ const q=(fr*3+j/k)%1; if(fr>0&&fr<1) ldot(g,x,(top?y0+h*0.45-q*h*0.5:y0+h*0.55+q*h*0.5),2.4,C.hyd,0.9*(1-q*0.4)); } }
    const out=st.fl(tm); const nd=Math.round(60*(1-out/st.N)); for(let j=0;j<nd;j++) ldot(g,x0+8+((j*61)%(w-16)),y0+8+((j*29)%(h-16)),2.2,C.muted,0.8);
    ltx(g,"بعد "+nf(tm,0)+" s : خرج "+nf(out,0)+" من "+nf(st.N,0),x0+w/2,y0-22,{s:12,w:600,rtl:true}); ltx(g,"زمن الإخلاء "+nf(st.tev,0)+" s",x0+w/2,y0+h+30,{s:14,w:700,rtl:true,c:st.ok?C.ink:C.power}); },
  plot(st){ return {x:[0,Math.max(100,st.tev*1.1)],y:[0,st.N*1.05],xl:"الزمن s",yl:"عدد المخلَين",curves:[{f:st.fl,c:"hyd"}],vl:[{x:90,c:"power",t:"90 s"}],dots:[{x:st.tev,y:st.N,c:st.ok?"hyd":"power"}]}; },
  ro(st){ return [["زمن الإخلاء المقدّر",nf(st.tev,1)+" s"],["حد الشرط",nf(90,0)+" s"],["الحالة",st.ok?"ضمن الحد":"أكثر من الحد"],["أقل مخارج لتحقيق الحد",nf(st.nmin,0)],["تدفق كل المخارج",nf(st.n*st.r,0)+" pax/min"]]; },
  eq:["t = t₀ + N / (n r)","n_أدنى = ⌈ N / ((90 − t₀) r) ⌉"],
  note:["الدرس لا يستخدم أرقام معدّلات معتمدة لطراز معين، بل يبين الاتجاه. الاعتماد الحقيقي يتطلب اختباراً فعلياً أو تحليلاً يقبله المنظّم.","حجب نصف المخارج في الاختبار يفسّر لماذا تُصمَّم المخارج بوفرة."],
  quiz:[{q:"إذا تعطّل مخرجان من أربعة، فزمن التدفق (الجزء المتعلق بالركاب):",o:["يتضاعف","ينصف","لا يتغير"],a:0,why:"التدفق الكلي ينقص إلى النصف."},
        {q:"ما أثر زيادة زمن فتح المخرج؟",o:["زيادة الزمن الكلي بنفس المقدار","لا أثر","تقليل الزمن"],a:0,why:"t = t₀ + N/(n r)."}],
  show:{ar:"اعرض زحليقة الطوارئ",fn:()=>lrnSel("escape_slide")},
  ref:"الموضوع: متطلبات الإخلاء الطارئ (Emergency Evacuation)."
});
/* ---- 27 ---- */
/* 165.4 g/mol: Halon 1211 (CBrClF2), the agent named on page 7-71 of the NAV III manual; the bottle weighs 4.8 lb in all (equipment list 26-01-S). 2.5 m3 is computed from the cabin's inside dimensions (figure 6-6). The mass of agent, the air changes and the required 5 % are example values */
LK("asy",{
  ar:"الإطفاء: تركيز العامل ومدة الاحتفاظ به", en:"Fire suppression: agent concentration and hold time",
  alt:"مقصورة السيسنا من الجنب وفيها مطفأة يد بين المقعدين، ومنحنى تركيز عامل الإطفاء يتناقص مع الزمن مقابل التركيز اللازم",
  intro:["في السيسنا مطفأة يد واحدة على الأرضية بين المقعدين الأماميين. فيها غاز مسيّل (هالون 1211 في دليل النسخة ذات الشاشات). إذا أُفرغت في مقصورة صغيرة مغلقة صار تركيز الغاز عالياً: c₀ ≈ (m / ρ) / V، حيث ρ = p·M/(R·T) كثافة العامل كغاز.",
         "بعدها يتناقص التركيز مع تبديل الهواء: c(t) = c₀ e^(−λ t). وهنا مطلبان متعاكسان: والنار مشتعلة تريد هواءً قليلاً ليبقى العامل، فتغلق منافذ التهوية. وبعد أن تنطفئ تريد هواءً كثيراً، لأن الغازات الناتجة مؤذية، فتفتح التهوية فوراً."],
  ctl:[{k:"m",ar:"كتلة العامل",min:0.2,max:2,step:0.1,v:1.1,f:v=>nf(v,1)+" kg"},{k:"Vv",ar:"حجم المقصورة",min:1.5,max:5,step:0.1,v:2.5,f:v=>nf(v,1)+" m³"},{k:"lam",ar:"معدل تبديل الهواء",min:0,max:2,step:0.05,v:0.1,f:v=>nf(v,2)+" /min"},{k:"cr",ar:"التركيز اللازم",min:2,max:8,step:0.1,v:5,f:v=>nf(v,1)+" %"},{k:"Tk",ar:"حرارة المقصورة",min:0,max:45,step:1,v:20,f:v=>nf(v,0)+" °C"}],
  pre:[{ar:"المنافذ مغلقة",set:{m:1.1,lam:0.1}},{ar:"تهوية بعد الإطفاء",set:{m:1.1,lam:1.2}},{ar:"نصف المطفأة فقط",set:{m:0.5,lam:0.1}}],
  calc(st){ const M=0.1654, rho=101325*M/(8.314*(st.Tk+273.15)); st.rho=rho; st.c0=st.m/rho/st.Vv*100; st.cf=t=>st.c0*Math.exp(-st.lam*t); st.th=st.c0>st.cr?(st.lam>0?Math.log(st.c0/st.cr)/st.lam:Infinity):0; st.t90=st.lam>0?Math.log(10)/st.lam:Infinity; st.ok=st.c0>=st.cr; st.mn=st.cr/100*st.Vv*rho; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.02, w=r.w*0.96, y0=r.y+r.h*0.2, h=r.h*0.44, tm=(st.t*0.5)%10, c=st.cf(tm), f=clamp(c/8,0,1), P=()=>{ g.beginPath(); g.moveTo(x0,y0+h*0.95); g.lineTo(x0,y0+h*0.5); g.lineTo(x0+w*0.1,y0+h*0.46); g.lineTo(x0+w*0.27,y0); g.lineTo(x0+w*0.78,y0); g.lineTo(x0+w,y0+h*0.4); g.lineTo(x0+w,y0+h*0.95); g.closePath(); };
    P(); g.fillStyle=mixC(C.panel,C.struct,0.2); g.fill(); g.save(); P(); g.clip(); g.globalAlpha=0.12+0.6*f; g.fillStyle=c>=st.cr?C.hyd:C.fuel; g.fillRect(x0,y0,w,h); g.globalAlpha=1; const n=Math.round(6+26*f); for(let i=0;i<n;i++){ const u=(i*0.7549+st.t*(0.02+0.12*st.lam))%1, px=x0+u*w, py=y0+h*(0.12+0.8*((i*0.5698)%1))+Math.sin(st.t+i)*3; ldot(g,px,py,1.8,C.ink,0.55); } g.restore();
    P(); g.strokeStyle=C.ink; g.lineWidth=1.5; g.stroke(); lline(g,[[x0+w*0.1,y0+h*0.46],[x0+w*0.27,y0]],C.ctrl,3);
    [0.42,0.72].forEach(q=>{ const sx=x0+w*q, sy=y0+h*0.66; g.fillStyle=mixC(C.panel,C.struct,0.75); g.strokeStyle=C.ink; g.lineWidth=1.1; g.fillRect(sx,sy,w*0.15,h*0.1); g.strokeRect(sx,sy,w*0.15,h*0.1); g.beginPath(); g.moveTo(sx+w*0.12,sy); g.lineTo(sx+w*0.16,sy-h*0.36); g.lineTo(sx+w*0.2,sy-h*0.36); g.lineTo(sx+w*0.15,sy+h*0.1); g.closePath(); g.fill(); g.stroke(); });
    const bx=x0+w*0.35, by=y0+h*0.95; g.fillStyle=C.power; g.fillRect(bx-5,by-h*0.24,10,h*0.24); g.strokeRect(bx-5,by-h*0.24,10,h*0.24); g.fillStyle=C.ink; g.fillRect(bx-3,by-h*0.29,6,h*0.05); if(tm<0.9) for(let i=0;i<6;i++){ const q=(st.t*1.6+i/6)%1; ldot(g,bx-6-q*w*0.2,by-h*0.27+Math.sin(i*2)*q*8,2+q*2,C.ink,0.8*(1-q)); }
    if(st.lam>=0.5) for(let i=0;i<3;i++){ const q=(st.t*0.8+i/3)%1; larrow(g,x0+w*(0.8+0.12*q),y0-3-10*q,x0+w*(0.84+0.12*q),y0-9-10*q,C.ctrl,1.6,5); }
    ltx(g,"قارورة "+nf(st.m,1)+" kg",r.x+r.w*0.5,r.y+r.h*0.06,{s:11,rtl:true,c:C.muted}); ltx(g,"التركيز بعد "+nf(tm,1)+" دقيقة : "+nf(c,1)+" %",r.x+r.w*0.5,y0+h+22,{s:11,w:600,rtl:true,c:c>=st.cr?C.hyd:C.ink}); ltx(g,c>=st.cr?"يتجاوز التركيز اللازم":"أقل من اللازم",r.x+r.w*0.5,y0+h+42,{s:11,w:600,rtl:true,c:c>=st.cr?C.hyd:C.muted}); },
  plot(st){ return {x:[0,10],y:[0,Math.max(st.c0*1.15,st.cr*1.25)],xl:"الزمن min",yl:"التركيز %",curves:[{f:st.cf,c:"hyd"}],hl:[{y:st.cr,c:"power",t:"اللازم"}],dots:[{x:0,y:st.c0,c:"hyd"}].concat(isFinite(st.th)&&st.th>0&&st.th<10?[{x:st.th,y:st.cr,c:"power"}]:[])}; },
  ro(st){ return [["التركيز الأولي",nf(st.c0,1)+" %"],["زمن الاحتفاظ بالتركيز اللازم",st.ok?(isFinite(st.th)?nf(st.th,1)+" min":"غير محدود"):"لا يبلغ"],["أقل كتلة للتركيز اللازم",nf(st.mn,2)+" kg"],["زمن خروج 90% من الغاز",isFinite(st.t90)?nf(st.t90,1)+" min":"لا يخرج"],["الحالة",st.ok?"كافٍ":"غير كافٍ"]]; },
  eq:["ρ = p M / (R T)","c₀ = m / (ρ V)","c(t) = c₀ e^(−λ t)","t_احتفاظ = ln(c₀/c_لازم) / λ"],
  note:["كتلة العامل والتركيز اللازم ومعدل تبديل الهواء أرقام مثال، وحجم المقصورة 2.5 م³ محسوب تقريباً من أبعادها الداخلية. الحساب يفترض خلطاً كاملاً.","مطفأة اليد لا تملأ المقصورة لتنجح: وجّه الغاز نحو قاعدة اللهب من حافته القريبة، وحرّك الفوهة بسرعة يميناً ويساراً. تفرغ في نحو 8 ثوانٍ، فلا تضيّعها.","تحذير الدليل: هوِّ المقصورة فوراً بعد نجاح الإطفاء، لتقليل الغازات الناتجة من تحلل العامل بالحرارة. تأكد أولاً أن النار انطفأت فعلاً.","قبل كل طيران: مؤشر المطفأة في القوس الأخضر ومسمار الأمان في مكانه. نوع العامل وكميته يختلفان من طائرة إلى أخرى: اقرأ لوحة المطفأة."],
  quiz:[{q:"لماذا تدخل حرارة المقصورة في حساب التركيز؟",o:["كثافة بخار العامل تتغير مع الحرارة","لأن الحجم يتغير","لأن الكتلة تتغير"],a:0,why:"ρ = pM/RT."},
        {q:"أي تغيير يطيل زمن الاحتفاظ بالتركيز؟",o:["تقليل معدل تبديل الهواء","زيادة التسرب","تقليل كتلة العامل"],a:0,why:"c تتناقص أسّياً بمعدل λ."}],
  show:{ar:"اعرض أدوات تهوية المقصورة على الطائرة",c7:["cabin_heat_air_controls"]},
  ref:"الموضوع: أنظمة الإطفاء في الطائرات (Fire Protection)."
});
