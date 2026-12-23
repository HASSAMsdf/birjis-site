/* ---------- Book 7: Aerodynamics, Aeronautics and Flight Mechanics ---------- */
const WAKE_SEP={Super:{Super:3,Heavy:5,Medium:7,Light:8},Heavy:{Super:3,Heavy:4,Medium:5,Light:6},Medium:{Super:3,Heavy:3,Medium:3,Light:5},Light:{Super:3,Heavy:3,Medium:3,Light:3}};
LESSONS.aaf.push({
  ar:"اضطراب الأعقاب ومسافات الفصل", en:"Wake turbulence and separation",
  alt:"منظر خلفي لدوامتين تدوران عكس بعضهما وتنزلان خلف طائرة، وأشرطة مسافة الفصل بالأميال البحرية للطائرات اللاحقة",
  intro:["الجناح الذي يولّد رفعاً يترك خلفه دوامتين قويتين تدوران عكس بعضهما. قوتهما (الدوران Γ) تزيد مع وزن الطائرة وتقل مع سرعتها وباعها، لذلك أقوى الدوامات تتركها الطائرة الثقيلة البطيئة وقلاباتها مرفوعة، وأكثر ما تقابلها قرب الإقلاع والاقتراب.",
         "الدوامتان تنزلان ببطء وتضعفان مع الوقت. لذلك تفصل المراقبة الجوية بالرادار بين الطائرات حسب فئة الوزن. السيسنا من الفئة الخفيفة (Light)، فتبقى أثناء الاقتراب 5 أميال بحرية خلف الطائرة المتوسطة، و6 خلف الثقيلة، و8 خلف فئة Super."],
  ctl:[{k:"m",ar:"كتلة الطائرة القائدة",min:1,max:560,step:0.1,v:65,f:v=>nf(v,v<10?1:0)+" t"},{k:"V",ar:"سرعة الاقتراب",min:30,max:90,step:1,v:72,f:v=>nf(v,0)+" m/s ("+nf(v*KT,0)+" kt)"},{k:"b",ar:"الباع",min:10,max:80,step:0.1,v:35.8,f:v=>nf(v,1)+" m"}],
  /* the Cessna: 1,157 kg, 11.0 m, 35 m/s = 65 KIAS with full flaps */
  pre:[{ar:"فئة Super",set:{m:386,V:72,b:79.8}},{ar:"ثقيلة (Heavy)",set:{m:250,V:75,b:64.8}},{ar:"متوسطة (Medium)",set:{m:65,V:72,b:35.8}},{ar:"سيسنا 172S (Light)",set:{m:1.2,V:35,b:11}}],
  init(st){ st.p=[]; for(let i=0;i<260;i++){ st.p.push({s:i%2?1:-1,a:Math.random()*Math.PI*2,r:Math.sqrt(Math.random())}); } st.z=0; },
  calc(st){ const rho=1.225, W=st.m*1000*G0; st.b0=Math.PI/4*st.b; st.G=W/(rho*st.V*st.b0); st.w=st.G/(2*Math.PI*st.b0);
    st.cat=st.m>=380?"Super":st.m>=136?"Heavy":st.m>7?"Medium":"Light"; st.sep=WAKE_SEP[st.cat].Light; st.ok=W/(0.5*rho*st.V*st.V*st.b*st.b/8.5)<=2.8; },   /* ok: the lift coefficient this needs (aspect ratio 8.5) is one a wing can give */
  step(st,dt){ st.z=(st.z+dt*st.w*4)%60; const k=Math.min(3,st.G/300); st.p.forEach(q=>{ q.a+=dt*q.s*(1.5/(0.25+q.r))*k; }); },
  draw(g,W,H,st,C){
    const cx=W*0.28, top=H*0.16, sc=Math.min(W*(W<600?0.4:0.46),H*0.9)/(st.b*1.15), sep=st.b0*sc/2, cr=clamp(st.G/12,8,Math.min(60,sep*0.9)), cy=top+30+st.z*1.4;
    ltx(g,"منظر من الخلف",cx,14,{c:C.muted,s:10,rtl:true}); lline(g,[[cx-st.b*sc/2,top],[cx+st.b*sc/2,top]],C.ink,3); ldot(g,cx,top,4,C.ink);
    st.p.forEach(q=>{ const x=cx+q.s*sep+Math.cos(q.a)*q.r*cr, y=cy+Math.sin(q.a)*q.r*cr; ldot(g,x,y,1.6,q.s>0?C.hyd:C.power,0.75); });
    larrow(g,cx,top+10,cx,top+30,C.muted,1.5,6); ltx(g,st.ok?"الدوامتان تنزلان "+nf(st.w,2)+" m/s":"لا تطير هكذا: زد السرعة أو الباع",cx,H-14,{c:st.ok?C.muted:C.power,s:10,rtl:true});
    const x0=W*0.58, w=W*0.38, y0=H*0.36;
    ltx(g,"مسافة السيسنا خلف كل فئة",x0+w,y0-34,{s:12,w:600,a:"right",rtl:true}); ltx(g,"(بالميل البحري)",x0+w,y0-17,{c:C.muted,s:10,a:"right",rtl:true});
    ["Super","Heavy","Medium","Light"].forEach((c,i)=>{ const on=c===st.cat, v=WAKE_SEP[c].Light, y=y0+i*24, bx=x0+52, bwMax=w-52-38, bw=bwMax*v/8;
      ltx(g,c,x0,y+8,{s:10,a:"left",m:true,w:on?700:400,c:on?C.ink:C.muted}); g.fillStyle=on?C.power:mixC(C.panel,C.ctrl,0.35); g.fillRect(bx,y,bw,16); ltx(g,v+" NM",bx+bw+4,y+8,{s:10,a:"left",m:true,w:on?700:400}); });
    ltx(g,"3 NM = الحد الأدنى للرادار قرب المطار",x0+w,y0+4*24+10,{c:C.muted,s:9,a:"right",rtl:true});
  },
  ro(st){ return [["فئة الوزن (تقريبية)",st.cat],["مسافة السيسنا خلفها",st.sep+" NM"],["قوة الدوامة Γ₀",st.ok?nf(st.G,0)+" m²/s":"—"],["المسافة بين الدوامتين",nf(st.b0,1)+" m"],["سرعة نزول الدوامات",st.ok?nf(st.w,2)+" m/s ("+nf(st.w*196.85,0)+" ft/min)":"لا تطير هكذا: زد السرعة أو الباع"]]; },
  eq:["Γ₀ = W / (ρ V b₀) ، b₀ = (π/4) b للتوزيع الإهليلجي","سرعة النزول w = Γ₀ / (2π b₀)"],
  note:["الفئة الحقيقية تُحدَّد بأقصى وزن إقلاع: Light حتى 7 أطنان، وMedium فوقها، وHeavy من 136 طناً، وفئة Super لأضخم الطائرات. هنا تُقدَّر من الكتلة للتوضيح.","مسافات الفصل المعروضة هي حدود الاقتراب المعروفة في قواعد منظمة الطيران المدني الدولي، وبعض الدول تطبّق تصنيفاً أحدث بفئات أكثر.","في الرياح الجانبية الخفيفة قد تبقى إحدى الدوامتين فوق منطقة اللمس مدة أطول. وأكثر ما يحتاج الحذر ريح خفيفة مائلة من الخلف، لأنها تدفع الدوامات إلى منطقة اللمس.","إذا كنت تتبع طائرة كبيرة بالنظر فالمسافة مسؤوليتك: ابقَ على مسارها أو فوقه، والمس بعد نقطة ملامستها. وعند الإقلاع خلفها لاحظ نقطة رفع أنفها (Rotation)، وارفع أنف طائرتك قبلها، ثم ابقَ فوق مسار صعودها حتى تنعطف بعيداً عن أثرها."],
  quiz:[{q:"أقوى الدوامات تتركها الطائرة:",o:["الخفيفة السريعة","الثقيلة البطيئة","الخفيفة البطيئة"],a:1,why:"Γ ∝ W/(ρVb): وزن كبير وسرعة منخفضة."},
        {q:"الدوامات خلف الطائرة:",o:["تصعد","تنزل ببطء","تبقى على نفس الارتفاع"],a:1,why:"كل دوامة تدفع الأخرى للأسفل بسرعة w = Γ/(2πb₀)."}],
  show:{ar:"اعرض طرف الجناح على الطائرة",c7:["wingtip"]},
  ref:"الموضوع المقابل: الدوامات الخلفية واضطراب الأعقاب (Wake Vortices)."
});
/* cruise of the Cessna 172S against the manual's table (perf.cruise_table, 2,550 lb, standard day): power = D V / 0.80; fuel flow fitted to the table, GPH = 1.4 + 0.118 x %power.
   The model's NM per gallon is within 3 % of every row */
const AAFR={eta:0.8,g0:1.4,g1:0.118,tab:[[2000,118,10.5],[2000,115,9.9],[2000,110,9],[2000,104,8.1],[2000,97,7.3],[2000,90,6.6],[4000,120,10.4],[4000,117,9.9],[4000,115,9.5],[4000,109,8.5],[4000,102,7.7],[4000,96,7],[4000,89,6.4],[6000,122,10.4],[6000,119,9.9],[6000,114,9],[6000,108,8.2],[6000,101,7.4],[6000,94,6.7]]};
LESSONS.aaf.push({
  ar:"المدى النوعي وسرعة أفضل مدى", en:"Specific range and best-range cruise",
  alt:"منحنى الأميال لكل غالون مقابل السرعة الحقيقية، مع نقطة أفضل مدى ونقطة الطيران بعيد المدى، والسيسنا من فوق تطير وخزان وقود يفرغ",
  intro:["المدى النوعي (SAR) هو المسافة لكل وحدة وقود: السرعة مقسومة على استهلاك الوقود. في السيسنا نقيسه بالأميال البحرية لكل غالون. المحرك المكبسي يستهلك الوقود بحسب القدرة، لذلك يكون أفضل مدى قريباً من سرعة أقل سحب (أكبر L/D) وأعلى منها قليلاً.",
         "فوق هذه السرعة يزيد السحب الطفيلي بسرعة فيهبط المدى. لكن المنحنى مسطح قرب القمة: سرعة أعلى بحوالي 7 عقد تخسر 1% فقط من المدى وتكسب وقتاً. النقاط على الرسم من جدول التطواف في الدليل."],
  ctl:[{k:"m",ar:"الوزن",min:1800,max:2550,step:10,v:2550,f:v=>nf(v,0)+" lb"},{k:"alt",ar:"الارتفاع الضغطي",min:2000,max:12000,step:500,v:6000,f:v=>nf(v,0)+" ft"},{k:"cd0",ar:"C_D0",min:0.028,max:0.04,step:0.0005,v:0.033,f:v=>nf(v,4)}],
  init(st){ st.x=0; st.fuel=1; },
  calc(st){ const at=isa(st.alt*0.3048), W=st.m/2.20462*G0, k=1/(Math.PI*LCS.e*LCS.b*LCS.b/LCS.S);
    const gph=kt=>{ const V=kt/KT, q=0.5*at.rho*V*V, D=q*LCS.S*st.cd0+k*W*W/(q*LCS.S); return AAFR.g0+AAFR.g1*100*D*V/(AAFR.eta*LCS.P0); };
    const sar=kt=>kt/gph(kt); st.gph=gph; st.sarF=sar; let best=0, bm=60; for(let v=55;v<=130;v+=0.25){ const x=sar(v); if(x>best){ best=x; bm=v; } } st.best=best; st.bm=bm;
    let lrc=bm; for(let v=bm;v<=130;v+=0.25){ if(sar(v)>=0.99*best) lrc=v; } st.lrc=lrc; st.at=at; },
  step(st,dt){ st.x+=dt*st.lrc*0.6; st.fuel-=dt*0.01; if(st.fuel<0.05) st.fuel=1; },
  draw(g,W,H,st,C){
    const r={x:W*0.1,y:H*0.1,w:W*0.55,h:H*0.68}, P=lplot(g,r,[60,130],[8,19],{xt:[60,80,100,120],yt:[8,10,12,14,16,18],xl:"السرعة الحقيقية KTAS",xlr:true,yl:"ميل بحري لكل غالون",ylr:true});
    lclip(g,r); const pts=[]; for(let v=60;v<=130;v+=1) pts.push([P.X(v),P.Y(st.sarF(v))]); lline(g,pts,C.hyd,2.5);
    if(st.m>2540) AAFR.tab.forEach(t=>{ if(t[0]===st.alt) ldot(g,P.X(t[1]),P.Y(t[1]/t[2]),3.5,C.fuel); }); g.restore();
    ldot(g,P.X(st.bm),P.Y(st.best),6,C.ctrl); ltx(g,"أفضل مدى",P.X(st.bm)-6,P.Y(st.best)-14,{c:C.ctrl,s:11,rtl:true,a:"right"});
    ldot(g,P.X(st.lrc),P.Y(st.sarF(st.lrc)),6,C.power); ltx(g,"LRC",P.X(st.lrc)+8,P.Y(st.sarF(st.lrc))-12,{c:C.power,s:11,m:true,a:"left"});
    if(st.m>2540&&AAFR.tab.some(t=>t[0]===st.alt)){ ldot(g,r.x+r.w-10,r.y+r.h-12,3.5,C.fuel); ltx(g,"من جدول الدليل",r.x+r.w-18,r.y+r.h-12,{c:C.fuel,s:10,a:"right",rtl:true}); }
    const mx=W*0.72, my=H*0.14, mw=W*0.24, mh=H*0.5; g.strokeStyle=C.line; g.lineWidth=1; g.strokeRect(mx,my,mw,mh);
    g.save(); g.beginPath(); g.rect(mx,my,mw,mh); g.clip();
    for(let i=0;i<8;i++){ const y=my+((i*37+st.x)%mh); lline(g,[[mx+mw*0.06,y],[mx+mw*0.22,y+8]],C.line,1); lline(g,[[mx+mw*0.78,y+14],[mx+mw*0.94,y+4]],C.line,1); }
    ltopc(g,mx+mw/2,my+mh/2,Math.min(mw*0.62,64),-Math.PI/2,C); g.restore();
    g.fillStyle=mixC(C.panel,C.ink,0.08); g.fillRect(mx,my+mh+14,mw,12); g.fillStyle=C.fuel; g.fillRect(mx,my+mh+14,mw*st.fuel,12); ltx(g,"الوقود",mx+mw,my+mh+38,{c:C.muted,s:10,a:"right",rtl:true});
  },
  ro(st){ return [["سرعة أفضل مدى",nf(st.bm,0)+" KTAS"],["المدى النوعي الأقصى",nf(st.best,1)+" NM/gal"],["سرعة LRC (99% من أفضل مدى)",nf(st.lrc,0)+" KTAS"],["استهلاك الوقود عند LRC",nf(st.gph(st.lrc),1)+" gal/h"],["عند 119 عقدة",(st.gph(119)-AAFR.g0)/AAFR.g1>75?"فوق 75% قدرة":nf(st.sarF(119),1)+" NM/gal · "+nf(st.gph(119),1)+" gal/h"]]; },
  eq:["SAR = V / استهلاك الوقود","القدرة = D · V / η ,  η ≈ 0.80","GPH ≈ 1.4 + 0.118 × %power","طائرة بمروحة (حالة مثالية): أفضل مدى عند أكبر L/D"],
  note:["النموذج مضبوط على جدول التطواف في الدليل (2,550 رطلاً، جو قياسي، خليط مُفقَر)، وأرقامه أقل من الجدول بحدود 3%. فوق 75% من القدرة يوجب الدليل خليطاً غنياً، فيكون الاستهلاك أعلى مما يظهر هنا. خطط رحلتك من الجدول نفسه، ومعه احتياط الوقود.","مثال من الجدول على 6,000 قدم: 119 عقدة تستهلك 9.9 غالون بالساعة (حوالي 12.0 ميلاً لكل غالون)، و94 عقدة تستهلك 6.7 (حوالي 14.0). أبطأ، لكن أبعد بنفس الوقود."],
  quiz:[{q:"لماذا لا يطير الطيار عادةً بسرعة أفضل مدى تماماً؟",o:["لأنها ممنوعة","لأن سرعة أعلى قليلاً تخسر 1% من المدى وتوفّر وقتاً","لأن المحرك لا يعمل عليها"],a:1,why:"منحنى SAR مسطح قرب القمة، فزيادة السرعة قليلاً تكلّف وقوداً قليلاً جداً."},
        {q:"لماذا يقل ما تقطعه السيسنا بكل غالون عند السرعة العالية؟",o:["لأن السحب الطفيلي يزيد مع مربع السرعة", "لأن الوقود يصير أثقل", "لأن المروحة تتوقف عن الدفع"],a:0,why:"القدرة المطلوبة تزيد أسرع بكثير من السرعة، فيزيد استهلاك الوقود لكل ميل."}],
  show:{ar:"اعرض المحرك على الطائرة",c7:["engine_io360"]},
  ref:"الموضوع المقابل: أداء الطيران المستقيم والمدى (Cruise Performance, Range)."
});
