/* ---------- Book 14: Maintenance Engineering and Reliability (2/3): redundancy, impact, lightning, fluids, trends ---------- */
const mnC=(n,k)=>{ let r=1; for(let i=1;i<=k;i++) r=r*(n-k+i)/i; return r; };
/* ---- 10 ---- */
/* the Cessna: 2 magnetos and 2 plugs in each cylinder (ignition.magnetos, ignition.plugs_per_cylinder), one alternator (elec.alternator), a standby battery (NAV III only)
   for the essential bus only, 30 min at least (elec.stby_batt_min). The reliability of one unit is an example: no source gives it */
LK("mnt",{
  ar:"الازدواجية: كم نظاماً نحتاج؟", en:"Redundancy: k-out-of-n reliability",
  alt:"مجموعة من الأنظمة المتوازية يلزم عمل k منها، تتعطل واحداً بعد الآخر، ومنحنى موثوقية المجموعة مع موثوقية المكوّن",
  intro:["محرك السيسنا مثال جاهز: فيه مغناطيسان، ولكل أسطوانة شمعتان، يغذي كل مغناطيس واحدة منهما. فإذا تعطل مغناطيس أكمل الآخر. ومضخة الوقود التي يديرها المحرك معها مضخة كهربائية احتياطية. إذا كانت موثوقية كل نظام p وكان يلزم عمل k على الأقل من n، فموثوقية المجموعة R = Σ_{i=k}^{n} C(n,i) pⁱ (1−p)^{n−i}.",
         "عندما يكفي نظام واحد من اثنين (k = 1، n = 2) تصبح R = 1 − (1−p)²، فيقل احتمال الفشل كثيراً. أما إن لزم عمل الكل (k = n) فتنزل الموثوقية إلى pⁿ، أي أقل من نظام واحد. والحساب يفترض أعطالاً مستقلة: الماء في الوقود يوقف المحرك مهما كان عدد المغانيط والمضخات، والمحرك نفسه واحد. لذلك يتدرب الطالب على الهبوط بلا محرك."],
  ctl:[{k:"p",ar:"موثوقية النظام الواحد",min:0.9,max:0.999,step:0.001,v:0.98,f:v=>nf(v*100,1)+" %"},{k:"n",ar:"عدد الأنظمة n",min:1,max:5,step:1,v:2,f:v=>nf(v,0)},{k:"kk",ar:"المطلوب عمله k",min:1,max:5,step:1,v:1,f:v=>nf(v,0)}],
  pre:[{ar:"1 من 2: مغناطيسان",set:{n:2,kk:1}},{ar:"2 من 3",set:{n:3,kk:2}},{ar:"الكل مطلوب",set:{n:3,kk:3}}],
  calc(st){ st.k2=Math.min(st.kk,st.n); st.rs=(p,n,k)=>{ let s=0; for(let i=k;i<=n;i++) s+=mnC(n,i)*Math.pow(p,i)*Math.pow(1-p,n-i); return s; }; st.R=st.rs(st.p,st.n,st.k2); st.F=1-st.R; const q=(1-st.p)/Math.max(st.F,1e-15), t=v=>nf(v,v<10?1:0); st.cmp=Math.abs(q-1)<0.02?"نفسه":q>1?"أقل "+t(q)+" مرة":"أكثر "+t(1/q)+" مرة"; },
  scene(g,r,st,C){ const n=st.n, gap=8, bw=Math.min(62,(r.w*0.92-gap*(n-1))/n), bh=Math.min(bw*0.8,r.h*0.17), x0=r.x+r.w*0.5-(n*bw+gap*(n-1))/2, y=r.y+r.h*0.24, dn=Math.floor(st.t/2.2+1)%(n+1), up=n-dn>=st.k2; g.lineWidth=1.4; for(let i=0;i<n;i++){ const ok=i>=dn, x=x0+i*(bw+gap); g.fillStyle=ok?mixC(C.panel,C.hyd,0.55):mixC(C.panel,C.power,0.6); g.fillRect(x,y,bw,bh); g.strokeStyle=C.ink; g.strokeRect(x,y,bw,bh); if(n>3){ const m=bh*0.2, X=x+bw/2, Y=y+bh/2; if(ok) lline(g,[[X-m*1.2,Y],[X-m*0.3,Y+m*0.9],[X+m*1.3,Y-m]],C.ink,2.2); else { lline(g,[[X-m,Y-m],[X+m,Y+m]],C.ink,2.2); lline(g,[[X-m,Y+m],[X+m,Y-m]],C.ink,2.2); } } else ltx(g,ok?"يعمل":"عطل",x+bw/2,y+bh/2,{s:12,w:700,rtl:true}); ltx(g,nf(st.p*100,1)+"%",x+bw/2,y-9,{s:n>3?9:10,m:true,c:C.muted}); }
    ltx(g,"المطلوب عمل "+st.k2+" من "+n,r.x+r.w*0.5,r.y+r.h*0.06,{s:15,w:700,rtl:true}); ltx(g,"تعطل "+dn+" من "+n,r.x+r.w*0.5,r.y+r.h*0.49,{s:11,rtl:true,c:C.muted}); ltx(g,up?"المجموعة تعمل":"المجموعة توقفت",r.x+r.w*0.5,r.y+r.h*0.57,{s:13,w:700,rtl:true,c:up?C.hyd:C.power});
    ltx(g,"موثوقية المجموعة",r.x+r.w*0.5,r.y+r.h*0.7,{s:11,rtl:true,c:C.muted}); ltx(g,nf(st.R*100,3)+" %",r.x+r.w*0.5,r.y+r.h*0.775,{s:14,w:700,m:true,c:C.hyd}); ltx(g,"احتمال الفشل",r.x+r.w*0.5,r.y+r.h*0.875,{s:11,rtl:true,c:C.muted}); ltx(g,sci(st.F,2),r.x+r.w*0.5,r.y+r.h*0.95,{s:14,w:700,m:true}); },
  plot(st){ return {x:[0.9,1.005],xt:[0.9,0.95,1],y:[0.55,1.0005],yt:[0.6,0.7,0.8,0.9,1],xl:"موثوقية المكوّن",yl:"موثوقية المجموعة",curves:[{f:p=>p,c:"muted",dash:[4,3],x:[0.9,1]},{f:p=>st.rs(p,st.n,st.k2),c:"hyd",x:[0.9,1]},{f:p=>Math.pow(p,st.n),c:"power",dash:[2,3],x:[0.9,1]}],dots:[{x:st.p,y:st.R,c:"hyd"}]}; },
  ro(st){ return [["موثوقية المجموعة",nf(st.R*100,4)+" %"],["احتمال الفشل",sci(st.F,2)],["احتمال الفشل لنظام واحد",sci(1-st.p,2)],["الفشل مقارنة بنظام واحد",st.cmp]]; },
  eq:["R = Σ_{i=k}^{n} C(n,i) pⁱ (1−p)^{n−i}","1 من 2: R = 1 − (1 − p)²","الكل: R = pⁿ"],
  note:["على المنحنى: الأخضر الترتيب الحالي، والرمادي نظام واحد، والأحمر عندما يلزم عمل الكل. وموثوقية النظام الواحد هنا مثال لكل رحلة، وليست رقماً منشوراً لقطعة في السيسنا.","كهرباء السيسنا بنفس الفكرة: مولد واحد، وإذا توقف تغذي البطارية الرئيسية الأحمال. وفي النسخة ذات الشاشات (NAV III)، إذا توقفت هي أيضاً تغذي البطارية الاحتياطية الأجهزة الأساسية وحدها 30 دقيقة على الأقل.","الازدواجية تنفع إذا عرفت أن الاثنين سليمان. لذلك يُفحص كل مغناطيس وحده قبل الإقلاع."],
  quiz:[{q:"أي ترتيب أعلى موثوقية؟",o:["1 من 3","3 من 3","2 من 2"],a:0,why:"يكفي نظام واحد من ثلاثة."},
        {q:"عند p = 0.99، 1 من 2 يعطي احتمال فشل:",o:["10⁻⁴","10⁻²","10⁻⁶"],a:0,why:"(1−p)² = 10⁻⁴."}],
  show:{ar:"اعرض المغناطيسين على الطائرة",c7:["magnetos"]},
  ref:"الموضوع: الموثوقية والتكرار (Redundancy and Reliability)."
});
/* ---- 11 ---- */
LK("mnt",{
  ar:"الاستبدال الوقائي: الفترة الأمثل", en:"Optimum preventive replacement interval",
  alt:"أعمدة تكلفة الاستبدال الوقائي وتكلفة العطل لفترة محددة، ومنحنى معدل التكلفة مع الفترة وتعليم الحد الأدنى",
  intro:["لجزء يبلى مع العمر (β > 1) نختار استبداله عند فترة T قبل فشله. إن اخترنا T قصيرة جداً صرفنا كثيراً على استبدالات لا حاجة لها، وإن اخترنا T كبيرة فتزيد احتمالية الفشل غير المخطط (وكلفته أعلى بكثير من الاستبدال المخطط).",
         "معدل التكلفة لكل ساعة g(T) = [ C_p R(T) + C_u (1 − R(T)) ] / ∫₀ᵀ R(t) dt. أدنى قيمة له عند فترة مثلى T*. وإن كان معدل الفشل ثابتاً (β = 1) فلا فائدة من الاستبدال الوقائي ويكفي التشغيل حتى الفشل. تُحسب الفترة المثلى لكل جزء بحسب بيانات η وβ ونسبة التكلفة."],
  ctl:[{k:"eta",ar:"العمر المميز η",min:2000,max:40000,step:500,v:12000,f:v=>nf(v,0)+" h"},{k:"be",ar:"معامل الشكل β",min:1.2,max:5,step:0.1,v:3,f:v=>nf(v,1)},{k:"cu",ar:"تكلفة العطل ÷ تكلفة الاستبدال",min:2,max:50,step:1,v:8,f:v=>nf(v,0)+" ×"},{k:"T",ar:"فترة الاستبدال",min:500,max:80000,step:500,v:8000,f:v=>nf(v,0)+" h"}],
  pre:[{ar:"عطل مكلف جداً",set:{cu:30}},{ar:"عطل رخيص",set:{cu:3}},{ar:"معدل ثابت",set:{be:1.2}}],
  calc(st){ const R=t=>Math.exp(-Math.pow(t/st.eta,st.be)); st.Rf=R; st.gf=T=>{ const N=300, h=T/N; let I=0; for(let i=0;i<N;i++) I+=R((i+0.5)*h)*h; return (R(T)+st.cu*(1-R(T)))/I*1000; }; let bT=st.eta*0.05,bg=1e9; for(let T=st.eta*0.05;T<=st.eta*3;T+=st.eta*0.01){ const v=st.gf(T); if(v<bg){ bg=v; bT=T; } } st.Ts=bT; st.gs=bg; st.g=st.gf(st.T); st.mttf=st.eta*mnGam(1+1/st.be); st.gr=st.cu/st.mttf*1000; st.sv=(1-st.gs/st.gr)*100; st.Rt=R(st.T); },
  scene(g,r,st,C){ const x0=r.x+r.w*0.12, x1=r.x+r.w*0.88, y=r.y+r.h*(r.w<330?0.74:0.78), H=r.h*0.5, mx=Math.max(st.g,st.gr,st.gs)*1.1, B=[[st.g,"عند الفترة الحالية","hyd"],[st.gs,"عند الفترة المثلى","ctrl"],[st.gr,"حتى الفشل","power"]]; B.forEach(([v,t,c],i)=>{ const bw=(x1-x0)/3-18, x=x0+i*(x1-x0)/3+9, h=H*v/mx; g.fillStyle=mixC(C.panel,KC(c,C),0.65); g.fillRect(x,y-h,bw,h); g.strokeStyle=C.ink; g.strokeRect(x,y-h,bw,h); ltx(g,nf(v,2),x+bw/2,y-h-10,{s:12,w:700,m:true}); ltx(g,t,x+bw/2,y+16+(r.w<330&&i===1?15:0),{s:11,rtl:true}); });
    ltxW(g,"الفترة المثلى T* = "+nf(st.Ts,0)+" h  ·  وفر "+nf(st.sv,0)+" % عن التشغيل حتى الفشل",r.x+r.w*0.5,r.y+r.h*0.1,r.w,{s:13,w:700,rtl:true}); ltx(g,"احتمال بقاء الجزء حتى T الحالية "+nf(st.Rt*100,0)+" %",r.x+r.w*0.5,r.y+r.h*0.93,{s:12,rtl:true,c:C.muted}); },
  plot(st){ return {x:[st.eta*0.05,st.eta*3],y:[0,Math.min(st.gr*2.2,st.gf(st.eta*0.05)*1.05)],xl:"فترة الاستبدال h",yl:"التكلفة / 1000 h",curves:[{f:st.gf,c:"hyd",n:200}],hl:[{y:st.gr,c:"power",t:"حتى الفشل"}],dots:[{x:st.Ts,y:st.gs,c:"ctrl"},{x:st.T,y:st.g,c:"power"}]}; },
  ro(st){ return [["الفترة المثلى T*",nf(st.Ts,0)+" h"],["معدل التكلفة عند T*",nf(st.gs,2)],["معدل التكلفة الحالي",nf(st.g,2)],["معدل التشغيل حتى الفشل",nf(st.gr,2)],["الوفر المحتمل",nf(st.sv,0)+" %"]]; },
  eq:["g(T) = [ C_p R(T) + C_u (1 − R(T)) ] / ∫₀ᵀ R(t) dt","T* = argmin g(T)","للتشغيل حتى الفشل: g = C_u / MTTF"],
  note:["الوحدات نسبية (تكلفة الاستبدال = 1). الوفر الحقيقي يعتمد على بيانات التكاليف الدقيقة وعلى ما إذا كان العطل يؤثر على السلامة، فتُعدّ بعض الأجزاء بحدود إلزامية مستقلة عن التكلفة.","نتائج الفترة المثلى تتغير بتغير β، ويُعاد تقديرها عند توفر بيانات تشغيل أحدث."],
  quiz:[{q:"زيادة تكلفة العطل نسبة إلى الاستبدال تجعل الفترة المثلى:",o:["أقصر","أطول","نفسها"],a:0,why:"نستبدل أبكر لتجنب العطل."},
        {q:"لجزء β = 1 الاستبدال الوقائي:",o:["لا يخفض التكلفة","دائماً يخفضها","يضاعفها"],a:0,why:"معدل الفشل ثابت."}],
  ref:"الموضوع: سياسات الاستبدال المثلى (Age Replacement Policy)."
});
/* ---- 12 ---- */
/* speeds: speed.va_2550, speed.vno, speed.vne (KIAS). Birds: FAA AIM 7-5-1 and 7-5-2 (over 90 % of the reported strikes at or below 3,000 ft AGL; climb).
   The 4 lb windshield bird is a rule for transport aircraft (14 CFR 25.775), not for this one */
const mnVA=105, mnVNO=129, mnS=(v,d)=>nf(v,Math.abs(v)<1?2:d);
LK("mnt",{
  ar:"ضربة الطيور: الطاقة والقوة على الزجاج", en:"Bird strike energy and impact force",
  alt:"طائر يصطدم بالزجاج الأمامي للسيسنا، ومنحنى طاقة الاصطدام مع السرعة لثلاث كتل من الطيور",
  intro:["السيسنا تطير منخفضة حيث الطيور كثيرة، وزجاجها الأمامي لوح بلاستيكي شفاف. الطاقة الحركية لطائر كتلته m يصطدم بها بسرعة نسبية v هي E = ½ m v²، فتزيد مع مربع السرعة. وبسبب المدة القصيرة للتصادم Δt يبلغ متوسط القوة F ≈ m v / Δt، والضغط على الزجاج p = F / A حيث A مساحة التلامس.",
         "أكثر من 90 % من الضربات المُبلَّغ عنها تقع عند 3,000 قدم فوق الأرض أو أقل، كما يقول دليل الطيارين الأمريكي AIM. ونصيحته إذا قابلت طيوراً: اصعد، لأن السرب ينتشر عادة إلى أسفل والقائد أعلاه. وتخفيف السرعة يساعد كثيراً: من 105 إلى 65 عقدة تنزل الطاقة إلى نحو 38 %. أما اختبار الزجاج بطائر كتلته 1.8 kg (4 أرطال) فقاعدة لطائرات النقل الكبيرة ولا تشمل السيسنا، فلا تعتمد على زجاجها."],
  ctl:[{k:"mb",ar:"كتلة الطائر",min:0.1,max:4,step:0.1,v:1.8,f:v=>nf(v,1)+" kg"},{k:"V",ar:"السرعة النسبية",min:50,max:163,step:1,v:105,f:v=>nf(v,0)+" kt"},{k:"dt",ar:"مدة التصادم",min:1,max:12,step:0.5,v:5,f:v=>nf(v,1)+" ms"},{k:"A",ar:"مساحة التلامس",min:50,max:300,step:10,v:120,f:v=>nf(v,0)+" cm²"}],
  pre:[{ar:"طائر صغير",set:{mb:0.4,V:105}},{ar:"طائر 1.8 kg",set:{mb:1.8,V:105}},{ar:"طائر كبير سريع",set:{mb:3.6,V:129}},{ar:"نفسه بسرعة الاقتراب",set:{mb:3.6,V:65}}],
  calc(st){ const v=st.V/KT; st.E=0.5*st.mb*v*v; st.J=st.mb*v; st.F=st.J/(st.dt*1e-3); st.p=st.F/(st.A*1e-4)/1e6; st.ef=(m,V)=>0.5*m*Math.pow(V/KT,2)/1000; st.Ek=st.E/1000; st.zn=st.V>mnVNO?"فوق 129: للهواء الساكن فقط":st.V>mnVA?"سرعة طيران اعتيادية":"حتى سرعة المناورة 105"; },
  scene(g,r,st,C){ const S=Math.min(r.w*1.9,r.h*1.75), cx=r.x+r.w*0.7, cy=r.y+r.h*0.53, wx=cx+(1.72-2.9)*0.1063*S, wy=cy-(1.68-1.2)*0.1063*S, x0=r.x+8, ph=(st.t*0.45+0.5)%1, hit=ph>0.6, s=Math.min(4+st.mb*2.2,13);
    lplane(g,cx,cy,S,0,C,{c7:1}); const bx=hit?wx-s*1.5:x0+(wx-s*1.5-x0)*(ph/0.6), by=wy; if(hit) for(let i=0;i<7;i++){ const a=-2.6+i*0.55, q=s+4+6*((ph-0.6)/0.4); lline(g,[[wx+Math.cos(a)*q,wy+Math.sin(a)*q],[wx+Math.cos(a)*(q+8),wy+Math.sin(a)*(q+8)]],C.power,2); }
    g.fillStyle=mixC(C.panel,C.ctrl,0.7); g.strokeStyle=C.ink; g.lineWidth=1.2; g.beginPath(); g.ellipse(bx,by,s*1.4,s*0.75,0,0,Math.PI*2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(bx-s*0.5,by); g.lineTo(bx-s*0.2,by-s*1.7); g.lineTo(bx+s*0.6,by); g.closePath(); g.fill(); g.stroke(); if(!hit) larrow(g,bx+s*1.6,by,bx+s*1.6+18,by,C.power,2,7);
    ltx(g,"E = "+mnS(st.Ek,1)+" kJ",r.x+r.w*0.5,r.y+r.h*0.05,{s:16,w:700,m:true}); ltx(g,"كمية الحركة "+nf(st.J,0)+" N·s",r.x+r.w*0.5,r.y+r.h*0.14,{s:11,rtl:true,c:C.muted}); ltx(g,"قوة متوسطة "+mnS(st.F/1000,0)+" kN",r.x+r.w*0.5,r.y+r.h*0.78,{s:13,w:700,rtl:true}); ltx(g,"ضغط "+mnS(st.p,1)+" MPa",r.x+r.w*0.5,r.y+r.h*0.865,{s:12,w:600,rtl:true}); ltx(g,st.zn,r.x+r.w*0.5,r.y+r.h*0.955,{s:11,rtl:true,c:st.V>mnVNO?C.power:C.muted}); },
  plot(st){ return {x:[50,174],xt:[50,105,163],y:[0,st.ef(3.6,163)*1.6],xl:"السرعة kt",yl:"الطاقة kJ",curves:[{f:v=>st.ef(0.4,v),c:"hyd"},{f:v=>st.ef(1.8,v),c:"ctrl"},{f:v=>st.ef(3.6,v),c:"power"}],dots:[{x:st.V,y:st.Ek,c:"ink"}],vl:[{x:mnVA,c:"muted"}],leg:[{c:"power",t:"3.6 kg"},{c:"ctrl",t:"1.8 kg"},{c:"hyd",t:"0.4 kg"}]}; },
  ro(st){ return [["الطاقة الحركية",mnS(st.Ek,1)+" kJ"],["كمية الحركة m·v",nf(st.J,0)+" N·s"],["القوة المتوسطة",mnS(st.F/1000,0)+" kN"],["الضغط المتوسط",mnS(st.p,1)+" MPa"],["موقع السرعة",st.zn]]; },
  eq:["E = ½ m v²","F ≈ m v / Δt","p = F / A"],
  note:["حساب تقريبي للتدريب: مدة التصادم ومساحة التلامس مثالان، والقوة تبلغ ذروة أعلى من المتوسط. والسرعة النسبية هنا هي سرعة الطائرة قرب سطح البحر، والطائر بطيء.","105 عقدة سرعة المناورة عند الوزن الأقصى، و129 أقصى سرعة طيران اعتيادية، وكلتاهما مؤشرة.","إذا ضرب طائر الطائرة فاهبط وافحصها قبل أن تطير ثانية: الزجاج الأمامي، وحافة الجناح والدعامة، والمروحة، وفتحات هواء المحرك."],
  quiz:[{q:"مضاعفة السرعة النسبية تضاعف الطاقة:",o:["أربع مرات","مرتين","لا تغير"],a:0,why:"E ∝ v²."},
        {q:"لماذا يزداد الخطر قرب الأرض؟",o:["كثرة الطيور رغم انخفاض السرعة","لأن الطائرة أثقل","لأن الزجاج أرق"],a:0,why:"تواجد الطيور في الارتفاعات المنخفضة."}],
  show:{ar:"اعرض الزجاج الأمامي",c7:["windshield"]},
  ref:"الموضوع: اصطدام الطيور (Bird Strike Certification)."
});
/* ---- 13 ---- */
/* resistivity Ω·m, density kg/m³, specific heat J/kg·K: rounded handbook values; the first row is the alloy 2024 (17 MS/m in the eddy current lesson) */
const mnLM=[["ألمنيوم",5.8e-8,2780,875],["كربون بلا حماية",1.0e-5,1600,1000],["كربون مع شبكة نحاسية",1.7e-8,8960,385]];
LK("mnt",{
  ar:"الصاعقة: تسخين الجلد بالتيار", en:"Lightning strike: skin heating",
  alt:"صاعقة تدخل من جناح السيسنا وتخرج من الذيل، وتحتها شريط من الجلد ملوّن حسب الحرارة، ومنحنى ارتفاع الحرارة مع سماكة الجلد لثلاث مواد",
  intro:["إذا ضربت الصاعقة طائرة دخل التيار من نقطة، ومرّ عبر الجلد، وخرج من نقطة أخرى. جلد السيسنا ألمنيوم في معظمه، فيحمل التيار من الخارج. وتسخّن مقاومة الجلد المسار حسب مكامل الفعل ∫I²dt (بوحدة A²·s): ΔT = (AI · ρ_el) / (A_cs² · ρ_m · c) حيث A_cs مساحة مقطع المسار وρ_el المقاومية الكهربائية وρ_m c السعة الحرارية الحجمية.",
         "الألمنيوم موصل جيد فتبقى ΔT صغيرة على طول المسار. وللمقارنة: الألياف الكربونية مقاوميتها أكبر بأكثر من 100 مرة، فترتفع حرارتها إلى مئات الدرجات أو أكثر، لذلك تُدمج شبكة نحاسية في سطح الأجزاء المركبة بالطائرات المصنوعة منها. والحرارة تتناسب عكسياً مع مربع السماكة. ومع هذا تبقى السيسنا بعيدة عن العواصف: دليل الطيارين الأمريكي AIM ينصح بالابتعاد 20 ميلاً على الأقل عن كل عاصفة رعدية شديدة، لأن البَرَد والاضطراب والبرق كلها خطر عليها."],
  ctl:[{k:"mi",ar:"مادة الجلد",min:0,max:2,step:1,v:0,f:v=>mnLM[Math.round(v)][0]},{k:"tk",ar:"سماكة الموصل",min:0.1,max:3,step:0.1,v:0.8,f:v=>nf(v,1)+" mm"},{k:"w",ar:"عرض مسار التيار",min:10,max:200,step:5,v:50,f:v=>nf(v,0)+" mm"},{k:"AI",ar:"مكامل الفعل",min:0.25,max:2,step:0.05,v:0.5,f:v=>nf(v,2)+"×10⁶ A²·s"}],
  pre:[{ar:"ألمنيوم",set:{mi:0,tk:0.8}},{ar:"ألمنيوم بنصف السماكة",set:{mi:0,tk:0.4}},{ar:"للمقارنة: كربون بلا حماية",set:{mi:1,tk:0.8}},{ar:"للمقارنة: كربون مع نحاس",set:{mi:2,tk:0.1}}],
  calc(st){ st.dTf=(mi,tk)=>{ const m=mnLM[mi], A=st.w*1e-3*tk*1e-3; return st.AI*1e6*m[1]/(A*A*m[2]*m[3]); }; st.m=mnLM[Math.round(st.mi)]; st.dT=st.dTf(Math.round(st.mi),st.tk); st.dk=st.dT>3000?"> 3,000 K":mnS(st.dT,st.dT<10?1:0)+" K"; st.cl=st.dT<150?"تسخين بسيط على المسار":st.dT<500?"تلف محتمل":"ذوبان أو احتراق"; },
  scene(g,r,st,C){ const S=Math.min(r.w*0.72,r.h*0.95), cx=r.x+r.w*0.52, cy=r.y+r.h*0.42, X=x=>cx+(x-2.9)*0.1063*S, Y=h=>cy-(h-1.2)*0.1063*S, B="#f2c200"; lplane(g,cx,cy,S,0,C,{c7:1});
    const wx=X(1.9), wy=Y(2.25), jz=(st.t*9|0)%2?4:-4; lline(g,[[wx-16,r.y+r.h*0.19],[wx-4+jz,r.y+r.h*0.235],[wx-12,r.y+r.h*0.265],[wx,wy]],B,2.6); lline(g,[[X(7.6),Y(1.55)],[X(7.6)+8,Y(1.0)],[X(7.6)+2+jz,Y(0.5)],[X(7.6)+12,Y(-0.2)]],B,2);
    const x0=r.x+r.w*0.06, x1=r.x+r.w*0.94, xm=(x0+x1)/2, y=r.y+r.h*0.71, h=clamp(6+st.tk*7,7,27), f=clamp(Math.log10(Math.max(st.dT,1))/3.3,0,1); g.fillStyle=mixC(C.panel,C.power,0.1+0.8*f); g.fillRect(x0,y-h/2,x1-x0,h); g.strokeStyle=C.ink; g.lineWidth=1.3; g.strokeRect(x0,y-h/2,x1-x0,h); larrow(g,x0+6,y,x1-6,y,B,2.2,8); ltx(g,"التيار في الجلد",xm,y-h/2-10,{s:10,rtl:true,c:C.muted});
    const hot=st.dT>=150; ltx(g,st.m[0],r.x+r.w*0.5,r.y+r.h*0.05,{s:12,w:600,rtl:true}); ltx(g,"ΔT "+(st.dT>3000?"":"= ")+st.dk,r.x+r.w*0.5,r.y+r.h*0.13,{s:15,w:700,m:true,c:hot?C.power:C.ink}); ltx(g,nf(st.tk,1)+" mm × "+nf(st.w,0)+" mm",xm,y+h/2+12,{s:10,m:true,c:C.muted}); ltx(g,st.cl,r.x+r.w*0.5,r.y+r.h*0.93,{s:13,w:700,rtl:true,c:hot?C.power:C.hyd}); },
  plot(st){ return {x:[0.1,3.12],xt:[1,2,3],y:[0.1,1e7],yt:[1,100,1e4,1e6],yf:mnP10,log:true,xl:"سماكة الموصل mm",yl:"ΔT K",curves:[{f:t=>st.dTf(0,t),c:"hyd"},{f:t=>st.dTf(1,t),c:"power"},{f:t=>st.dTf(2,t),c:"ctrl"}],leg:[{c:"power",t:"كربون"},{c:"hyd",t:"ألمنيوم"},{c:"ctrl",t:"كربون + نحاس"}],dots:[{x:st.tk,y:Math.max(0.11,st.dT),c:"ink"}]}; },
  ro(st){ return [["المادة",st.m[0]],["المقاومية",sci(st.m[1],1)+" Ω·m"],["ΔT",st.dk],["الحالة",st.cl]]; },
  eq:["ΔT = AI · ρ_el / ( A_cs² · ρ_m · c )","AI = ∫ I² dt","A_cs = w · t"],
  note:["حساب مبسّط: يفترض تياراً منتظماً عبر المقطع ولا يحسب التبريد. وبعد الانصهار لا يصح الحساب، لذلك تقف القراءة عند 3,000 K. والسماكة وعرض المسار ومكامل الفعل أمثلة، وليست أرقام السيسنا.","الحساب لا يشمل نقطة دخول الصاعقة ونقطة خروجها: هناك قد ينصهر المعدن وتبقى حفرة صغيرة أو ثقب. لذلك تُفحص الطائرة بعد كل ضربة قبل أن تطير ثانية.","وصلات ربط كهربائي تعبر مفصلات أسطح التحكم حتى يمر التيار فيها ولا يحرق المفصلة."],
  quiz:[{q:"لماذا يحتاج الكربون إلى شبكة معدنية؟",o:["لأن مقاوميته عالية فيحترق بالتيار","لأنه أثقل","لأنه أرخص"],a:0,why:"ΔT ∝ ρ_el."},
        {q:"مضاعفة سماكة الموصل تخفض ΔT إلى:",o:["ربع القيمة","نصفها","لا تتغير"],a:0,why:"ΔT ∝ 1/A_cs²."}],
  show:{ar:"اعرض قشرة الجناح على الطائرة",c7:["wing_skin"]},
  ref:"الموضوع: الحماية من الصواعق (Lightning Protection)."
});
/* ---- 14 ---- */
/* the tank: fuel.per_tank 28 gal. No source gives the conductivity of avgas: the values of the slider are examples */
const mnT=t=>t<1?nf(t*1000,0)+" ms":nf(t,1)+" s";
LK("mnt",{
  ar:"الكهرباء الساكنة في الوقود: زمن الاسترخاء", en:"Static charge relaxation in fuel",
  alt:"تعبئة خزان جناح السيسنا من مضخة: شحنات تسير في الخرطوم وتقل مع الزمن، وسلك ربط بين المضخة والطائرة، ومنحنى الشحنة الباقية مع توصيلية الوقود",
  intro:["تُملأ السيسنا ببنزين الطيران 100LL من غطاء فوق كل جناح، وكل خزان يسع 28 غالوناً. حركة الوقود في الخرطوم والمرشح تولّد شحنة كهربائية ساكنة، ثم تتبدد الشحنة عبر الوقود نفسه بثابت زمني τ = ε₀ ε_r / σ، حيث ε₀ = 8.85×10⁻¹² F/m وε_r السماحية النسبية (نحو 2) وσ التوصيلية. والشحنة الباقية تتناقص أسّياً: q(t) = q₀ e^(−t/τ).",
         "توصيلية الوقود النقي صغيرة جداً، فقد يصل τ إلى عشرات الثواني وتدخل الشحنة إلى الخزان مع الوقود. وإضافة مادة مبدّدة للشحنة ترفع التوصيلية فيقصر τ. هذه المادة شأن مورّد الوقود، أما الطيار والفني فلا يضيفان إلى الوقود إلا ما يسمح به دليل الطائرة. والخطر شرارة بين الفوهة وفتحة الخزان، وهناك بخار البنزين. لذلك صِل سلك الربط من المضخة أو مركبة الوقود إلى الطائرة قبل فتح الغطاء، وأبقِ الفوهة ملامسة للفتحة أثناء التعبئة. جرّب فصل السلك وانظر إلى الفتحة."],
  ctl:[{k:"sg",ar:"توصيلية الوقود",min:0.5,max:300,step:0.5,v:3,f:v=>nf(v,1)+" pS/m"},{k:"er",ar:"السماحية النسبية",min:1.9,max:2.3,step:0.05,v:2,f:v=>nf(v,2)},{k:"tr",ar:"زمن بقاء الوقود قبل الخزان",min:1,max:60,step:1,v:10,f:v=>nf(v,0)+" s"}],
  tog:[{k:"bd",ar:"سلك الربط موصول",v:true}],
  pre:[{ar:"وقود بلا مبدّد",set:{sg:0.8}},{ar:"مع مبدّد",set:{sg:100}},{ar:"نسي سلك الربط",set:{sg:3,bd:false}}],
  calc(st){ st.tau=8.854e-12*st.er/(st.sg*1e-12); st.q=t=>Math.exp(-t/st.tau)*100; st.qr=st.q(st.tr); st.t95=3*st.tau; st.qf=s=>Math.exp(-st.tr/(8.854e-12*st.er/(s*1e-12)))*100; st.risk=st.qr>30?"عالية":st.qr>5?"متوسطة":"منخفضة"; },
  scene(g,r,st,C){ const px=r.x+r.w*0.02, pw=r.w*0.2, py=r.y+r.h*0.5, ph=r.h*0.24, wx=r.x+r.w*0.36, ww=r.w*0.62, wy=r.y+r.h*0.43, wh=Math.min(r.h*0.2,ww*0.4), nx=wx+ww*0.36, hy=r.y+r.h*0.27, B="#f2c200";
    g.strokeStyle=C.ink; g.lineWidth=1.4; g.fillStyle=mixC(C.panel,C.struct,0.45); g.beginPath(); g.moveTo(wx,wy+wh*0.6); g.bezierCurveTo(wx,wy+wh*0.1,wx+ww*0.2,wy,wx+ww*0.4,wy); g.quadraticCurveTo(wx+ww*0.75,wy+wh*0.15,wx+ww,wy+wh*0.8); g.lineTo(wx+ww*0.12,wy+wh); g.quadraticCurveTo(wx,wy+wh*0.95,wx,wy+wh*0.6); g.closePath(); g.fill(); g.stroke();
    const tx=wx+ww*0.17, tw=ww*0.42, ty=wy+wh*0.2, th=wh*0.68; g.fillStyle=mixC(C.panel,C.fuel,0.15); g.fillRect(tx,ty,tw,th); g.fillStyle=mixC(C.panel,C.fuel,0.55); g.fillRect(tx,ty+th*0.3,tw,th*0.7); g.strokeRect(tx,ty,tw,th); g.fillStyle=mixC(C.panel,C.struct,0.5); g.fillRect(px,py,pw,ph); g.strokeRect(px,py,pw,ph);
    const x1=px+pw*0.5, L=[py-hy,nx-x1,wy+wh*0.22-hy], T=L[0]+L[1]+L[2], P=f=>{ let d=f*T; if(d<L[0]) return [x1,py-d]; d-=L[0]; if(d<L[1]) return [x1+d,hy]; return [nx,hy+d-L[1]]; }; lline(g,[[x1,py],[x1,hy],[nx,hy],[nx,wy-9]],mixC(C.panel,C.fuel,0.5),9); lline(g,[[nx,wy-10],[nx,wy+wh*0.22]],C.ink,4);
    for(let i=0;i<16;i++){ const f=(st.t*0.16+i/16)%1, a=P(f), q=Math.exp(-(f*st.tr)/st.tau); ldot(g,a[0]+(i%2?1.6:-1.6),a[1]+(i%3-1)*1.4,2.3,i%2?C.power:C.hyd,0.12+0.88*q); } for(let i=0;i<6;i++) ldot(g,tx+tw*(0.12+0.15*i),ty+th*(0.48+0.36*((i*5)%3)/2),2.3,i%2?C.power:C.hyd,0.06+0.94*st.qr/100);
    if(st.bd){ const a=[px+pw,py+ph*0.8], b=[wx+ww*0.5,wy+wh*0.95]; g.strokeStyle=B; g.lineWidth=2; g.beginPath(); g.moveTo(a[0],a[1]); g.quadraticCurveTo((a[0]+b[0])/2+8,a[1]+16,b[0],b[1]); g.stroke(); ldot(g,b[0],b[1],3.6,B); ldot(g,a[0],a[1],3.6,B); } else { lline(g,[[px+pw,py+ph*0.8],[px+pw+7,py+ph*0.9],[px+pw+9,py+ph]],B,2); const z=(st.t*8|0)%2?2:-2; lline(g,[[nx+3,wy-7],[nx+9+z,wy-4],[nx+6,wy],[nx+13+z,wy+4]],B,2.2); }
    ltx(g,"المضخة",px+pw/2,py+ph+11,{s:10,rtl:true,c:C.muted}); ltx(g,"خزان الجناح",wx+ww*0.72,wy-8,{s:10,rtl:true,c:C.muted}); if(st.bd) ltx(g,"سلك الربط",wx+ww*0.5,py+ph*0.8+20,{s:10,rtl:true,c:C.muted});
    ltx(g,"τ = "+mnT(st.tau),r.x+r.w*0.5,r.y+r.h*0.05,{s:16,w:700,m:true}); ltx(g,"الشحنة الباقية "+nf(st.qr,1)+" %",r.x+r.w*0.5,r.y+r.h*0.14,{s:13,w:700,rtl:true,c:st.qr>30?C.power:C.ink}); ltx(g,st.bd?"السلك موصول: لا فرق جهد":"بلا ربط: خطر شرارة",r.x+r.w*0.5,r.y+r.h*0.94,{s:13,w:700,rtl:true,c:st.bd?C.hyd:C.power}); },
  plot(st){ const m=st.sg>50||st.tr<3?300:50; return {x:[0.5,m*1.05],xt:[m/5,m*3/5,m],y:[0,104],yt:[0,50,100],xl:"التوصيلية pS/m",yl:"الشحنة الباقية %",curves:[{f:st.qf,c:"hyd",n:300}],hl:[{y:5,c:"muted",t:"5 %"}],dots:[{x:st.sg,y:st.qr,c:"power"}]}; },
  ro(st){ return [["الثابت الزمني τ",mnT(st.tau)],["الشحنة بعد "+nf(st.tr,0)+" s",nf(st.qr,1)+" %"],["زمن التبدد إلى 5%",mnT(st.t95)],["الشحنة الداخلة إلى الخزان",st.risk],["الربط الكهربائي",st.bd?"موصول":"غير موصول: خطر شرارة"]]; },
  eq:["τ = ε₀ ε_r / σ","q(t) = q₀ e^(−t/τ)","زمن 5% ≈ 3 τ"],
  note:["التوصيلية وزمن البقاء أمثلة: لا رقم منشور لبنزين 100LL في مراجعنا، وحدود «عالية» و«متوسطة» و«منخفضة» لتقريب الفكرة فقط.","سلك الربط يساوي الجهد بين الفوهة والطائرة، لكنه لا يزيل الشحنة من داخل الوقود، فتلك تحتاج إلى زمن. لذلك لا يُستعجل التدفق ولا يُحرَّك الخرطوم داخل الخزان.","ممنوع التدخين واللهب قرب التعبئة، والمفاتيح مطفأة. وبعدها يُعاد الغطاء ويُفصل السلك آخراً."],
  quiz:[{q:"زيادة توصيلية الوقود تجعل τ:",o:["أقصر","أطول","كما هي"],a:0,why:"τ ∝ 1/σ."},
        {q:"لماذا يلزم ربط الطائرة بمعدات التزويد؟",o:["لمساواة الجهد وتجنب الشرر","لزيادة التدفق","لتسخين الوقود"],a:0,why:"فرق الجهد قد يولّد شرارة."}],
  show:{ar:"اعرض غطاء تعبئة الوقود",c7:["fuel_filler_cap"]},
  ref:"الموضوع: الكهرباء الساكنة وسلامة التزود بالوقود (Static Electricity in Fuel)."
});
/* ---- 15 ---- */
/* pressures: main tyre 6.00-6 at 42 psi and nose tyre 5.00-5 at 45 psi (172S NAV III manual, section 8, landing gear servicing table; the 2004 manual
   prints 38 for the main tyre). Nitrogen, the danger beside the tyre, too much and too little pressure: FAA AC 43.13-1B, 9-15 and 9-16.
   No source gives a tyre temperature: those on the sliders are examples */
const mnPA=14.696, mnSg=(v,d)=>(v>=0?"+":"−")+nf(Math.abs(v),d);
LK("mnt",{
  ar:"ضغط الإطار والحرارة: قانون الغاز", en:"Tyre pressure and temperature",
  alt:"إطار السيسنا الرئيسي على الأرض ملوّن حسب حرارته، وبجانبه مقياس الضغط، ومنحنى الضغط مع حرارة الإطار",
  intro:["الإطار غاز محصور بحجم ثابت تقريباً، فيتبع ضغطه المطلق حرارته المطلقة: p₂/p₁ = T₂/T₁ (الحرارة بالكلفن، والضغط المطلق = ضغط المقياس + 14.7 psi). ضغط إطار السيسنا الأمامي 45 psi، والرئيسي 42 psi في دليل النسخة ذات الشاشات و38 في دليل 2004. خذ الرقم من دليل طائرتك.",
         "الفرملة تسخّن الإطار فيرتفع ضغطه، ومن يضبطه وهو ساخن يجده ناقصاً حين يبرد. وفي الشتاء إطار ضُبط في حظيرة دافئة ينزل ضغطه حين تخرج الطائرة إلى البرد. لذلك افحص الضغط والإطار بارد، في المكان الذي ستطير منه. الضغط الناقص يزيد انبطاح الإطار وبلاه، والزائد قد يضر الطائرة ومن يقف قربها."],
  ctl:[{k:"ps",ar:"الضغط المضبوط (مقياس)",min:25,max:60,step:1,v:42,f:v=>nf(v,0)+" psi"},{k:"Ts",ar:"حرارة الضبط",min:-20,max:50,step:1,v:20,f:v=>nf(v,0)+" °C"},{k:"Tn",ar:"حرارة الإطار الآن",min:-30,max:80,step:1,v:45,f:v=>nf(v,0)+" °C"}],
  pre:[{ar:"بعد فرملة قوية",set:{ps:42,Ts:20,Tn:70}},{ar:"من حظيرة دافئة إلى البرد",set:{ps:42,Ts:20,Tn:-10}},{ar:"ضغط الإطار الأمامي",set:{ps:45,Ts:20,Tn:45}}],
  calc(st){ st.pf=T=>(st.ps+mnPA)*(T+273.15)/(st.Ts+273.15)-mnPA; st.pn=st.pf(st.Tn); st.dp=st.pn-st.ps; st.rise=st.pf(st.Ts+10)-st.ps; st.stt=st.dp>0.5?"أعلى من المضبوط: انتظر حتى يبرد":st.dp<-0.5?"أقل من المضبوط: يحتاج نفخاً":"كما ضُبط"; },
  scene(g,r,st,C){ const R=Math.min(r.w*0.22,r.h*0.21), cx=r.x+r.w*0.27, gy=r.y+r.h*0.7, fl=R*clamp(0.09*42/Math.max(st.pn,8),0.04,0.34), cy=gy-R+fl, a=Math.acos(clamp((gy-cy)/R,-1,1)), f=clamp((st.Tn+30)/110,0,1);
    lline(g,[[r.x+r.w*0.01,gy],[r.x+r.w*0.99,gy]],C.muted,1.6); g.fillStyle=mixC(C.panel,C.power,0.1+0.7*f); g.strokeStyle=C.ink; g.lineWidth=2; g.beginPath(); g.arc(cx,cy,R,Math.PI/2+a,Math.PI/2-a+Math.PI*2); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle=C.muted; g.lineWidth=1; [0.9,0.8].forEach(k=>{ g.beginPath(); g.arc(cx,cy,R*k,Math.PI*0.75,Math.PI*2.25); g.stroke(); }); const rr=R*0.46; g.fillStyle=mixC(C.panel,C.struct,0.75); g.strokeStyle=C.ink; g.lineWidth=1.5; g.beginPath(); g.arc(cx,cy,rr,0,Math.PI*2); g.fill(); g.stroke(); g.beginPath(); g.arc(cx,cy,rr*0.36,0,Math.PI*2); g.stroke(); for(let i=0;i<3;i++){ const b=-Math.PI/2+i*Math.PI*2/3; ldot(g,cx+Math.cos(b)*rr*0.68,cy+Math.sin(b)*rr*0.68,rr*0.1,C.ink); }
    kGauge(g,r.x+r.w*0.74,cy-R*0.1,Math.min(r.w*0.2,r.h*0.17),st.pn,0,100,C,{step:20,labels:true,val:nf(st.pn,1)+" psi"});
    ltx(g,nf(st.Tn,0)+" °C",cx,gy+15,{s:13,w:700,m:true,c:mixC(C.ink,C.power,f)}); ltx(g,"مضبوط على "+nf(st.ps,0)+" psi",r.x+r.w*0.5,r.y+r.h*0.05,{s:12,rtl:true,c:C.muted}); ltx(g,mnSg(st.dp,1)+" psi",r.x+r.w*0.5,r.y+r.h*0.145,{s:16,w:700,m:true}); ltx(g,st.stt,r.x+r.w*0.5,r.y+r.h*0.92,{s:12,w:700,rtl:true,c:Math.abs(st.dp)>0.5?C.power:C.hyd}); },
  plot(st){ return {x:[-30,86],xt:[-20,30,80],y:[0,Math.max(60,st.pf(80)*1.06)],xl:"حرارة الإطار °C",yl:"ضغط المقياس psi",curves:[{f:st.pf,c:"hyd"}],hl:[{y:st.ps,c:"muted",t:"المضبوط"}],dots:[{x:st.Tn,y:st.pn,c:"power"}]}; },
  ro(st){ return [["الضغط الآن",nf(st.pn,1)+" psi"],["الفرق عن المضبوط",mnSg(st.dp,1)+" psi"],["ارتفاع كل 10 °C",nf(st.rise,1)+" psi"],["نسبة الارتفاع",mnSg(st.dp/st.ps*100,0)+" %"],["الحالة",st.stt]]; },
  eq:["p₂ / p₁ = T₂ / T₁   (مطلق)","p_مطلق = p_مقياس + 14.7 psi","كل 10 °C ≈ 3.4 % من الضغط المطلق"],
  note:["الحساب لغاز مثالي وحجم ثابت؛ الإطار الحقيقي يتمدد قليلاً مع الضغط والحرارة. وحرارات الإطار هنا أمثلة، والانبطاح في الرسم للتوضيح.","لا تُنقص هواء إطار ساخن: انتظر حتى يبرد ثم افحص. دليل معلومات السيسنا يعطي ضغطاً واحداً لكل إطار بلا جدول حرارة.","يُفضَّل النيتروجين لنفخ الإطارات، والأوكسجين ممنوع. وعند النفخ قف أمام العجلة أو خلفها، لا إلى جانبها."],
  quiz:[{q:"كل 10 °C زيادة في حرارة الإطار ترفع الضغط المطلق نحو:",o:["3.4%","10%","0.1%"],a:0,why:"10/293 ≈ 3.4%."},
        {q:"لماذا نقيس الضغط والإطار بارد؟",o:["لأن الحرارة ترفع القراءة","لأن المقياس لا يعمل","لتوفير الوقت"],a:0,why:"ضغط الإطار الساخن أعلى من الحقيقي البارد."}],
  show:{ar:"اعرض العجلة والإطار الرئيسي",c7:["main_wheel_tire","nose_wheel_tire"]},
  ref:"الموضوع: صيانة الإطارات (Tyre Servicing)."
});
/* ---- 16 ---- */
/* the engine oil: 8 qt in the sump and 1 in the filter, 5 qt at least to run (oil.sump, oil.total, oil.min_operate); a full flow filter after the pump and the
   cooler, first change after 25 hours, then at the engine maker's times (172S manual, sections 7 and 8). No source gives the flow of the pump, the beta of
   the filter or the wear particles: those on the sliders are examples */
const mnQT=0.946353;
LK("mnt",{
  ar:"مرشح الهيدروليك: نسبة بيتا ونظافة السائل", en:"Hydraulic filter beta ratio and fluid cleanliness",
  alt:"زيت محرك السيسنا يدور من الحوض إلى المضخة ثم المرشح ثم المحرك ويعود، والمرشح يحجز الجسيمات، ومنحنى تركيز الجسيمات مع الزمن",
  intro:["السيسنا ليس فيها نظام هيدروليك بمضخة ومرشح: السائل الهيدروليكي فيها للفرامل ودعامة العجلة الأمامية فقط. السائل الذي يدور ويُرشَّح هو زيت المحرك، والقاعدة نفسها. تقاس كفاءة المرشح بنسبة بيتا β = عدد الجسيمات قبل المرشح ÷ بعده (لحجم محدد)، والكفاءة η = 1 − 1/β: فـ β=2 يعني 50% وβ=100 يعني 99% وβ=1000 يعني 99.9%.",
         "مرشح السيسنا كامل التدفق: كل الزيت الخارج من المضخة يمر به قبل أجزاء المحرك. تدخل الجسيمات بمعدل ثابت من بلى المحرك، ويمر الزيت بمعدل Q عبر المرشح، فيستقر التركيز عند C = معدل_الدخول / (Q · η). السعة 9 كوارت: 8 في الحوض وواحد في المرشح، فيمر الزيت كله بالمرشح مرة كل نصف دقيقة تقريباً في هذا المثال. ورمز ISO 4406 مقياس عام لنظافة السوائل (الرمز 14 يقارب 80–160 جسيماً/mL للأكبر من 4 µm)."],
  ctl:[{k:"lb",ar:"لوغاريتم β",min:0.3,max:3,step:0.05,v:1,f:v=>"β = "+nf(Math.pow(10,v),0)},{k:"Q",ar:"تدفق المضخة (مثال)",min:5,max:40,step:1,v:20,f:v=>nf(v,0)+" L/min"},{k:"ing",ar:"دخول الجسيمات",min:0.1,max:100,step:0.1,v:4,f:v=>nf(v,1)+" مليون/min"},{k:"V",ar:"الزيت في الحوض",min:5,max:8,step:0.5,v:8,f:v=>nf(v,1)+" qt"}],
  pre:[{ar:"مرشح ضعيف β=2",set:{lb:0.3}},{ar:"مرشح ممتاز β=1000",set:{lb:3}},{ar:"محرك يبلى أسرع",set:{ing:40}}],
  calc(st){ st.be=Math.pow(10,st.lb); st.eff=1-1/st.be; st.cf=b=>st.ing*1e6/(st.Q*1000*(1-1/b)); st.Css=st.cf(st.be); st.VL=(st.V+1)*mnQT; st.tau=st.VL/(st.Q*st.eff)*60; st.tc=st.VL/st.Q*60; st.iso=Math.max(0,13+Math.ceil(Math.log2(Math.max(st.Css,0.02)/80))); st.Ct=t=>st.Css*(1-Math.exp(-t/st.tau)); st.t95=3*st.tau; },
  scene(g,r,st,C){ const X=f=>r.x+r.w*f, Y=f=>r.y+r.h*f, oil=mixC(C.panel,C.fuel,0.55), xl=X(0.13), yp=Y(0.34), f0=X(0.3), f1=X(0.52), e0=X(0.64), e1=X(0.94), xr=X(0.79), ys=Y(0.63), yb=Y(0.78), P=[[xl,ys],[xl,yp],[f0,yp]];
    lline(g,P,oil,9); lline(g,[[f1,yp],[e0,yp]],oil,9); lline(g,[[xr,Y(0.47)],[xr,ys+4]],oil,9);
    kBox(g,X(0.03),ys,r.w*0.91,yb-ys,C.panel,C,"",{}); const h=(yb-ys-3)*(0.35+0.6*(st.V-5)/3); g.fillStyle=oil; g.fillRect(X(0.03)+1.5,yb-1.5-h,r.w*0.91-3,h);
    kBox(g,e0,Y(0.24),e1-e0,Y(0.47)-Y(0.24),mixC(C.panel,C.struct,0.55),C,"المحرك",{}); kBox(g,f0,yp-20,f1-f0,40,mixC(C.panel,C.struct,0.35),C,"",{}); const z=[]; for(let i=0;i<=8;i++) z.push([f0+(f1-f0)*(0.3+i*0.05),yp+(i%2?15:-15)]); lline(g,z,C.ctrl,1.6);
    g.fillStyle=mixC(C.panel,C.struct,0.8); g.strokeStyle=C.ink; g.lineWidth=1.3; g.beginPath(); g.arc(xl,Y(0.5),11,0,Math.PI*2); g.fill(); g.stroke(); const w=st.t*4; [0,2.09,4.19].forEach(k=>lline(g,[[xl,Y(0.5)],[xl+Math.cos(w+k)*8,Y(0.5)+Math.sin(w+k)*8]],C.ink,1.6));
    const n=Math.round(clamp(4+st.Css/16,4,30)), L=[ys-yp,f0-xl], T=L[0]+L[1], nO=Math.round(n*(1-st.eff)*(e0-f1)/T); for(let i=0;i<n;i++){ const d=((st.t*0.22+i/n)%1)*T, j=((i*37)%10)/10*5-2.5; ldot(g,d<L[0]?xl+j:xl+d-L[0],d<L[0]?ys-d:yp+j,1.9,C.ink,0.9); ldot(g,X(0.08)+((i*53)%97)/97*r.w*0.81,yb-4-((i*29)%31)/31*(h-6),1.6,C.ink,0.75); }
    for(let i=0;i<nO;i++){ const f=(st.t*0.5+i/Math.max(nO,1))%1; ldot(g,f1+(e0-f1)*f,yp+((i*37)%10)/10*5-2.5,1.9,C.ink,0.9); } const cg=Math.round(st.eff*14); for(let i=0;i<cg;i++) ldot(g,f0+4+(i%2)*4,yp-15+i*2.3,1.6,C.power); for(let i=0;i<4;i++){ const f=(st.t*0.35+i/4)%1; ldot(g,xr+(i%2?2:-2),Y(0.47)+(ys-Y(0.47))*f,1.9,C.power,0.9); }
    ltx(g,"كفاءة المرشح "+nf(st.eff*100,st.eff>0.989?1:0)+" %",X(0.5),Y(0.05),{s:14,w:700,rtl:true}); ltx(g,"المرشح",(f0+f1)/2,yp-31,{s:11,rtl:true}); ltx(g,"المضخة",xl+16,Y(0.5),{s:10,rtl:true,a:"left",c:C.muted}); ltx(g,"الحوض",X(0.5),yb+11,{s:10,rtl:true,c:C.muted});
    ltx(g,"يستقر عند "+nf(st.Css,0)+" في كل mL",X(0.5),Y(0.905),{s:12,w:700,rtl:true}); ltx(g,"رمز ISO التقريبي "+nf(st.iso,0),X(0.5),Y(0.98),{s:11,rtl:true,c:C.muted}); },
  plot(st){ const T=Math.max(60,st.tau*5); return {x:[0,T*1.06],xt:kTicks(0,T,3),y:[0,Math.max(10,st.Css*1.15)],xl:"الزمن s",yl:"جسيم/mL",curves:[{f:st.Ct,c:"hyd"}],hl:[{y:st.Css,c:"muted",t:"القيمة المستقرة"}]}; },
  ro(st){ return [["نسبة بيتا",nf(st.be,0)],["الكفاءة",nf(st.eff*100,1)+" %"],["التركيز المستقر",nf(st.Css,0)+" /mL"],["رمز ISO التقريبي",nf(st.iso,0)],["يمر الزيت كله بالمرشح كل",nf(st.tc,0)+" s"],["ثابت الزمن",nf(st.tau,0)+" s"]]; },
  eq:["η = 1 − 1/β","C_ss = معدل_الدخول / (Q · η)","C(t) = C_ss (1 − e^(−t/τ)) ،  τ = V / (Q η)"],
  note:["نموذج صندوق واحد مخلوط يتجاهل توزيع الأحجام وانسداد المرشح مع الزمن. تدفق المضخة وβ ومعدل دخول الجسيمات أمثلة: لا رقم منشور لها في مراجعنا.","رمز ISO هنا مقياس لفهم الفكرة وليس حداً لزيت المحرك. نستخدم 80 جسيماً/mL كبداية للرمز 14 والمضاعفة لكل رمز، وهي قاعدة تقريبية للتعليم.","يُغيَّر الزيت والمرشح أول مرة بعد أول 25 ساعة من عمر المحرك، ثم في المواعيد التي يحددها صانعه. ويُفتح المرشح القديم ويُفتَّش عن المعدن. ولا يُشغَّل المحرك بأقل من 5 كوارت."],
  quiz:[{q:"β = 100 تعني كفاءة:",o:["99%","90%","100%"],a:0,why:"1 − 1/100."},
        {q:"زيادة تدفق المرشح تخفض التركيز المستقر لأن:",o:["السائل يُنظَّف بمعدل أكبر","المرشح أنظف","الجسيمات أقل"],a:0,why:"C_ss ∝ 1/Q."}],
  show:{ar:"اعرض مرشح الزيت على الطائرة",c7:["oil_filter","oil_pump"]},
  ref:"الموضوع: تلوث السوائل الهيدروليكية (Hydraulic Fluid Contamination)."
});
/* ---- 17 ---- */
LK("mnt",{
  ar:"هامش حرارة العادم EGT: اتجاه التدهور", en:"Engine EGT margin trend and shop-visit forecast",
  alt:"نقاط قياس لهامش EGT مع الدورات مع خط انحدار ونقطة تقاطعه مع حد الاستبدال، ومنحنى تقدير العمر المتبقي",
  intro:["تقيس شركات الطيران كل رحلة هامش حرارة غاز العادم EGT: الفرق بين أقصى حرارة مسموحة وحرارة المحرك الفعلية عند الإقلاع. ينقص هذا الهامش تدريجياً مع تآكل الضاغط والتوربين. تُرسم القيم المصححة مقابل عدد الدورات.",
         "يطبق المهندس انحداراً خطياً على النقاط (مع تباين القياس)، ويقدّر العدد الذي يبلغ عنده الهامش حد الاستبدال، فيخطط لزيارة الورشة قبله. الدقة تعتمد على عدد النقاط وضجيجها: خطأ ميل الانحدار se = σ_res / √Σ(x − x̄)². وقدرة التنبؤ تتحسن مع المزيد من البيانات."],
  ctl:[{k:"m0",ar:"الهامش الابتدائي",min:40,max:120,step:1,v:80,f:v=>nf(v,0)+" °C"},{k:"rt",ar:"معدل التدهور",min:2,max:25,step:0.5,v:9,f:v=>nf(v,1)+" °C/1000 cyc"},{k:"nz",ar:"ضجيج القياس",min:0,max:12,step:0.5,v:4,f:v=>nf(v,1)+" °C"},{k:"lim",ar:"حد الهامش المسموح",min:0,max:40,step:1,v:20,f:v=>nf(v,0)+" °C"},{k:"np",ar:"عدد النقاط",min:6,max:40,step:1,v:20,f:v=>nf(v,0)}],
  pre:[{ar:"ضجيج عالٍ",set:{nz:10,np:10}},{ar:"بيانات كثيرة",set:{nz:6,np:40}}],
  calc(st){ const n=st.np, X=[],Y=[]; const rnd=i=>{ const v=Math.sin(i*12.9898+78.233)*43758.5453; return (v-Math.floor(v))*2-1; }; for(let i=0;i<n;i++){ const x=i*4800/Math.max(1,n-1)/1000*1000; X.push(x); Y.push(st.m0-st.rt*x/1000+st.nz*rnd(i+1)); } const mx=X.reduce((a,b)=>a+b,0)/n, my=Y.reduce((a,b)=>a+b,0)/n; let sxx=0,sxy=0; for(let i=0;i<n;i++){ sxx+=(X[i]-mx)**2; sxy+=(X[i]-mx)*(Y[i]-my); } st.b=sxy/sxx; st.a=my-st.b*mx; let ss=0; for(let i=0;i<n;i++) ss+=(Y[i]-(st.a+st.b*X[i]))**2; st.se=Math.sqrt(ss/Math.max(1,n-2))/Math.sqrt(sxx); st.X=X; st.Y=Y; st.cyc=st.b<0?(st.lim-st.a)/st.b:Infinity; st.cycT=(st.m0-st.lim)/st.rt*1000; st.rngc=st.b<0?Math.abs((st.lim-st.a)/(st.b+2*st.se)-(st.lim-st.a)/(st.b-2*st.se)):Infinity; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.1, x1=r.x+r.w*0.9, y0=r.y+r.h*0.14, H=r.h*0.62, xm=Math.max(6000,isFinite(st.cyc)?st.cyc*1.1:6000), X=c=>x0+(x1-x0)*c/xm, Y=m=>y0+H-(m/Math.max(120,st.m0+5))*H; lline(g,[[x0,y0+H],[x1,y0+H]],C.ink,1.4); lline(g,[[x0,Y(st.lim)],[x1,Y(st.lim)]],C.power,1.6,[6,3]); ltx(g,"حد "+nf(st.lim,0)+" °C",x1,Y(st.lim)-9,{s:11,m:true,a:"right",c:C.power});
    st.X.forEach((c,i)=>ldot(g,X(c),Y(st.Y[i]),3.4,C.hyd)); lline(g,[[X(0),Y(st.a)],[X(xm),Y(st.a+st.b*xm)]],C.ink,1.8); if(isFinite(st.cyc)&&st.cyc>0){ ldot(g,X(st.cyc),Y(st.lim),6,C.power); ltx(g,nf(st.cyc,0)+" دورة",X(st.cyc),Y(st.lim)+18,{s:12,w:700,rtl:true,c:C.power}); }
    ltx(g,"زيارة الورشة المتوقعة بعد "+(isFinite(st.cyc)?nf(st.cyc,0):"—")+" دورة (±"+nf(st.rngc/2,0)+")",r.x+r.w*0.5,r.y+r.h*0.06,{s:13,w:700,rtl:true}); ltx(g,"الميل المقدّر "+nf(st.b*1000,1)+" °C لكل 1000 دورة  ·  الحقيقي "+nf(-st.rt,1),r.x+r.w*0.5,r.y+r.h*0.92,{s:11,rtl:true,c:C.muted}); },
  plot(st){ return {x:[0,Math.max(6000,isFinite(st.cyc)?st.cyc*1.1:6000)],y:[0,Math.max(100,st.m0+10)],xl:"الدورات",yl:"هامش EGT °C",curves:[{f:c=>st.a+st.b*c,c:"ink"}],hl:[{y:st.lim,c:"power",t:"الحد"}],dots:st.X.map((c,i)=>({x:c,y:st.Y[i],c:"hyd",r:3}))}; },
  ro(st){ return [["الميل المقدّر",nf(st.b*1000,2)+" °C/1000"],["خطأ الميل (se)",nf(st.se*1000,2)],["الدورات حتى الحد",isFinite(st.cyc)?nf(st.cyc,0):"—"],["المدى التقريبي ±2se",isFinite(st.rngc)?nf(st.rngc/2,0)+" دورة":"—"],["القيمة الحقيقية",nf(st.cycT,0)+" دورة"]]; },
  eq:["y = a + b x   (انحدار خطي)","se(b) = s_res / √Σ(x − x̄)²","الدورات حتى الحد = (y_lim − a) / b"],
  note:["البيانات مولّدة بضجيج شبه عشوائي ثابت لكل إعداد حتى تتكرر النتيجة. البيانات الحقيقية تُصحَّح بالتأثيرات الجوية والارتفاع ودرجة الحرارة.","التدهور قد لا يكون خطياً بالكامل؛ يستخدم المهندسون أيضاً أنماط الاتجاه الأحدث وتنبيهات التغير المفاجئ."],
  quiz:[{q:"زيادة عدد النقاط مع نفس الضجيج تجعل خطأ الميل:",o:["أقل","أكبر","كما هو"],a:0,why:"se ∝ 1/√Σ(x−x̄)²."},
        {q:"ماذا يدل ارتفاع مفاجئ في هامش EGT بعد الغسيل؟",o:["تحسن بسبب إزالة الأوساخ","عطل شديد","لا شيء"],a:0,why:"غسل الضاغط يعيد جزءاً من الهامش."}],
  show:{ar:"اعرض توربين الضغط العالي",fn:()=>lrnSel("eng_hp_turbine")},
  ref:"الموضوع: مراقبة حالة المحرك (Engine Condition Monitoring)."
});
/* ---- 18 ---- */
/* propeller: 2 blades (prop.blades), 2,700 rpm at most (engine.tach_redline). Track, spinner wobble and vibration: FAA AC 43.13-1B, 8-107 to 8-109. No source gives an
   imbalance, a radius for the weight or a limit for this propeller: those of the lab are examples (mnUL is the example of a limit) */
const mnUL=500;
LK("mnt",{
  ar:"موازنة المروحة: جمع متجهات الخلل", en:"Propeller balancing by vector addition",
  alt:"مروحة السيسنا من الأمام وفوقها متجه الخلل الابتدائي ومتجه وزن الموازنة والمتجه المحصّل، ومنحنى الخلل المتبقي مع زاوية وزن الموازنة",
  intro:["مروحة السيسنا ريشتان تدوران مع مخروطهما بسرعة المحرك. إذا كان جانب أثقل من الآخر ولّد قوة طاردة F = m e ω² تهز المحرك والمقصورة. نعبّر عن ذلك بالخلل U = m e (بوحدة g·mm). لإزالته نضيف وزن موازنة متجهه T = m_t · r_t على زاوية مناسبة، فتصبح المحصلة R = U + T (جمع متجهات).",
         "الحل المثالي: وزن عزمه m_t · r_t يساوي U، في الجهة المقابلة تماماً، أي بعد نصف دورة من الجهة الثقيلة. يُثبَّت الوزن على حاجز المخروط الخلفي في المواضع التي يسمح بها الصانع. نقيس الاهتزاز، ونضيف وزناً، ونقيس التغيير، ثم نصحح الزاوية والمقدار. والقوة تتناسب مع مربع الدوران: من 1,200 إلى 2,400 دورة بالدقيقة تصير أربعة أضعاف."],
  ctl:[{k:"U0",ar:"الخلل الابتدائي",min:500,max:8000,step:100,v:4000,f:v=>nf(v,0)+" g·mm"},{k:"a0",ar:"زاوية الخلل",min:0,max:359,step:1,v:40,f:v=>nf(v,0)+"°"},{k:"mt",ar:"وزن الموازنة",min:0,max:100,step:1,v:15,f:v=>nf(v,0)+" g"},{k:"at",ar:"زاوية الوزن",min:0,max:359,step:1,v:150,f:v=>nf(v,0)+"°"},{k:"rt",ar:"نصف قطر التثبيت",min:80,max:200,step:5,v:150,f:v=>nf(v,0)+" mm"},{k:"N",ar:"سرعة الدوران",min:600,max:2700,step:50,v:2400,f:v=>nf(v,0)+" rpm"}],
  pre:[{ar:"الحل المثالي",set:{U0:4000,a0:40,rt:150,mt:27,at:220}},{ar:"بلا وزن",set:{mt:0}},{ar:"الوزن في الجهة الخطأ",set:{U0:4000,a0:40,rt:150,mt:27,at:40}}],
  calc(st){ const ux=st.U0*Math.cos(st.a0*D2R), uy=st.U0*Math.sin(st.a0*D2R); st.mtq=(m,a)=>{ const tx=m*st.rt*Math.cos(a*D2R), ty=m*st.rt*Math.sin(a*D2R); return Math.hypot(ux+tx,uy+ty); }; st.res=st.mtq(st.mt,st.at); st.w=2*Math.PI*st.N/60; st.F=st.res*1e-6*st.w*st.w; st.F0=st.U0*1e-6*st.w*st.w; st.mid=st.U0/st.rt; st.aid=(st.a0+180)%360; st.ok=st.res<mnUL; st.tx=st.mt*st.rt*Math.cos(st.at*D2R); st.ty=st.mt*st.rt*Math.sin(st.at*D2R); st.ux=ux; st.uy=uy; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.5, R=Math.min(r.w*0.31,r.h*0.27), sc=R*0.94/Math.max(st.U0,st.mt*st.rt,st.res,1000), P=(x,y)=>[cx+x*sc,cy-y*sc];
    g.fillStyle=mixC(C.panel,C.struct,0.3); g.strokeStyle=C.muted; g.lineWidth=1.1; [1,-1].forEach(d=>{ g.beginPath(); g.moveTo(cx+d*R*0.3,cy-6); g.quadraticCurveTo(cx+d*R*1.1,cy-15,cx+d*r.w*0.42,cy-7); g.quadraticCurveTo(cx+d*r.w*0.45,cy,cx+d*r.w*0.42,cy+4); g.quadraticCurveTo(cx+d*R*0.9,cy+9,cx+d*R*0.3,cy+6); g.closePath(); g.fill(); g.stroke(); });
    g.fillStyle=C.panel; g.strokeStyle=C.muted; g.lineWidth=1.3; g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.fill(); g.stroke(); g.strokeStyle=C.line; g.lineWidth=1; [0.33,0.66].forEach(f=>{ g.beginPath(); g.arc(cx,cy,R*f,0,Math.PI*2); g.stroke(); }); lline(g,[[cx-R,cy],[cx+R,cy]],C.line,1); lline(g,[[cx,cy-R],[cx,cy+R]],C.line,1); ltx(g,"0°",cx+R+9,cy-17,{s:9,m:true,c:C.muted}); ltx(g,"90°",cx,cy-R-9,{s:9,m:true,c:C.muted});
    const rim=(a,c)=>ldot(g,cx+Math.cos(a*D2R)*R,cy-Math.sin(a*D2R)*R,4.5,c), lab=(a,b,t,c)=>{ const dx=b[0]-a[0], dy=b[1]-a[1], l=Math.hypot(dx,dy); if(l<14) return; ltx(g,t,(a[0]+b[0])/2-dy/l*11,(a[1]+b[1])/2+dx/l*11,{s:13,w:700,m:true,c}); }; rim(st.a0,C.power); if(st.mt>0) rim(st.at,C.hyd);
    const o=[cx,cy], u=P(st.ux,st.uy), e=P(st.ux+st.tx,st.uy+st.ty); larrow(g,cx,cy,u[0],u[1],C.power,2.8,10); if(st.mt>0){ larrow(g,u[0],u[1],e[0],e[1],C.hyd,2.4,9); larrow(g,cx,cy,e[0],e[1],C.ink,2.8,10); } lab(o,u,"U",C.power); if(st.mt>0){ lab(u,e,"T",C.hyd); const l=Math.hypot(e[0]-cx,e[1]-cy); if(l>20) ltx(g,"R",cx+(e[0]-cx)*0.62+(e[1]-cy)/l*11,cy+(e[1]-cy)*0.62-(e[0]-cx)/l*11,{s:13,w:700,m:true}); }
    ltx(g,"المتبقي "+nf(st.res,0)+" g·mm",r.x+r.w*0.5,r.y+r.h*0.04,{s:14,w:700,rtl:true,c:st.ok?C.hyd:C.power}); ltx(g,"قوة تهز المحرك "+nf(st.F,0)+" N",r.x+r.w*0.5,r.y+r.h*0.125,{s:12,rtl:true}); ltx(g,st.ok?"ضمن حد المثال":"الوزن الأفضل "+nf(st.mid,0)+" g عند "+nf(st.aid,0)+"°",r.x+r.w*0.5,r.y+r.h*0.95,{s:13,w:700,rtl:true,c:st.ok?C.hyd:C.power}); },
  plot(st){ return {x:[0,385],xt:[0,180,360],y:[0,(st.U0+st.mt*st.rt)*1.08],xl:"زاوية وزن الموازنة °",yl:"المتبقي g·mm",curves:[{f:a=>a>360?NaN:st.mtq(st.mt,a),c:"hyd",n:300}],hl:[{y:mnUL,c:"power",t:"حد المثال"}],dots:[{x:st.at,y:st.res,c:"ink"}]}; },
  ro(st){ return [["الخلل الابتدائي",nf(st.U0,0)+" g·mm"],["المتبقي",nf(st.res,0)+" g·mm"],["القوة الطاردة المتبقية",nf(st.F,0)+" N"],["قوة بلا موازنة",nf(st.F0,0)+" N"],["الحل الأمثل",nf(st.mid,0)+" g عند "+nf(st.aid,0)+"°"]]; },
  eq:["R = U + T   (جمع متجهات)","T = m_t r_t ∠ θ_t","F = R · 10⁻⁶ · ω²"],
  note:["القياس الحقيقي والمحرك يعمل: حساس اهتزاز قرب المروحة، وعلامة على إحدى الريشتين تعطي الزاوية، وجهاز يحسب الوزن وموضعه. الخلل ونصف القطر وحد 500 g·mm هنا أمثلة، والحد المقبول من تعليمات صانع المروحة والجهاز.","لا تُبرد ريشة ولا تُثقب لتخفيفها: يُضاف وزن على الجهة الخفيفة. وقبل الموازنة تُفحص الريشتان وتتبعهما والمخروط، لأن ريشة منحنية أو مخروطاً يتمايل يسبب اهتزازاً لا يعالجه وزن."],
  quiz:[{q:"لموازنة خلل زاويته 40° نضع الوزن عند:",o:["220°","40°","90°"],a:0,why:"معاكس بزاوية 180°."},
        {q:"مضاعفة سرعة الدوران تضاعف قوة الخلل:",o:["أربع مرات","مرتين","لا تغيرها"],a:0,why:"F ∝ ω²."}],
  show:{ar:"اعرض المروحة والمخروط",c7:["propeller","spinner"]},
  ref:"الموضوع: موازنة الأجزاء الدوّارة (Rotor Balancing)."
});
