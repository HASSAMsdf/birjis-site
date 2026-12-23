/* ---------- Book 4: Mechanics of Flight — 10 more lessons ---------- */
LK("mof",{
  ar:"ارتفاع الطاقة والقدرة الزائدة النوعية", en:"Energy height and specific excess power",
  alt:"عمودان للطاقة الكامنة والحركية وطائرة تتبادل السرعة بالارتفاع، ومنحنيات ارتفاع الطاقة الثابت في مستوى السرعة والارتفاع",
  intro:["الطائرة تخزن طاقة بشكلين: ارتفاع (طاقة كامنة) وسرعة (طاقة حركية). مجموعهما مقسوماً على الوزن يسمى «ارتفاع الطاقة»: h + V²/2g. يستطيع الطيار تحويل أحدهما للآخر، كأن يصعد بسرعة فيفقد سرعة.",
         "القدرة الزائدة النوعية Ps = V(T − D)/W هي معدل زيادة ارتفاع الطاقة. إذا كانت موجبة تستطيع الطائرة أن تصعد أو تتسارع أو الاثنين، وإذا كانت سالبة فلا بد أن تخسر سرعة أو ارتفاعاً."],
  /* at 3000 ft and 2550 lb: 73 KIAS is 76 kt true, and T/W 0.17 with L/D 11.3 gives 627 ft/min where the manual's table has 620 (perf.time_to_climb).
     The buttons: the climb and the glide of lesson 0 (730 ft/min; 68 KIAS is 72 kt true at 3000 ft); the cruise at 2000 ft, 2500 RPM and 115 KTAS (perf.cruise_table, 73 % power: the rows above 75 % are printed for interpolation only) with the L/D 8.7 that LCS gives there */
  ctl:[{k:"h",ar:"الارتفاع",min:0,max:14000,step:100,v:3000,f:v=>nf(v,0)+" ft"},{k:"V",ar:"السرعة الحقيقية",min:45,max:160,step:1,v:76,f:v=>nf(v,0)+" kt"},{k:"tw",ar:"الدفع ÷ الوزن الآن",min:0,max:0.3,step:0.001,v:0.17,f:v=>nf(v,3)},{k:"LD",ar:"L/D الآن",min:6,max:12,step:0.1,v:11.3,f:v=>nf(v,1)}],
  pre:[{ar:"السيسنا تصعد: 74 عقدة مؤشرة",set:{h:0,V:73,tw:0.187,LD:11.3}},{ar:"السيسنا بالتطواف: 115 عقدة حقيقية",set:{h:2000,V:115,tw:0.115,LD:8.7}},{ar:"السيسنا بلا محرك: 68 عقدة مؤشرة",set:{h:3000,V:72,tw:0,LD:9.1}}],
  calc(st){ const V=st.V/KT; st.Es=st.h+V*V/(2*G0)/0.3048; st.Ps=V*(st.tw-1/st.LD)/0.3048*60; st.ke=V*V/(2*G0)/0.3048; st.Pr=Math.round(st.Ps/10)*10||0; },
  scene(g,r,st,C){ const bx=r.x+r.w*0.02, bw=r.w*0.13, y0=r.y+r.h*0.9, top=st.Es<=4500?5000:st.Es<=9000?10000:16000, s=r.h*0.78/top, hs=st.h*s, ks=st.ke*s;
    kBox(g,bx,y0-hs,bw,hs,mixC(C.panel,C.hyd,0.5),C); kBox(g,bx,y0-hs-ks,bw,ks,mixC(C.panel,C.power,0.6),C);
    if(hs>14) ltx(g,"ارتفاع",bx+bw+5,y0-hs/2,{c:C.hyd,s:11,a:"left",rtl:true}); ltx(g,"سرعة",bx+bw+5,y0-hs-ks/2-2,{c:C.power,s:11,a:"left",rtl:true});
    ltx(g,"Es = "+nf(st.Es,0)+" ft",bx,y0-hs-ks-14,{s:11,w:600,m:true,a:"left"});
    /* trading speed for altitude along a hump, faster at the bottom than at the top (a sketch, not to scale) */
    const px=r.x+r.w*0.42, pw=r.w*0.52, py=r.y+r.h*0.6, hh=Math.min(r.h*0.18,pw*0.3), Y=u=>py-(1-Math.cos(u*2*Math.PI))/2*hh, path=[]; for(let i=0;i<=40;i++) path.push([px+i/40*pw,Y(i/40)]); lline(g,path,C.line,1.5,[4,3]);
    const f=(st.t*0.14)%1, u=f+0.35/(2*Math.PI)*Math.sin(2*Math.PI*f), sl=Math.atan(Math.PI*Math.sin(u*2*Math.PI)*hh/pw)/D2R; lplane(g,px+u*pw,Y(u),r.w*0.26,sl*0.6,C,{flip:true,c7:1});
    ltx(g,"تبادل: ارتفاع ↔ سرعة",px+pw/2+4,py+r.h*0.13,{c:C.muted,s:9,rtl:true});
    ltx(g,"Ps = "+(st.Pr>0?"+":"")+nf(st.Pr,0)+" ft/min",px+pw/2,r.y+r.h*0.95,{s:12,w:600,m:true,c:st.Pr>=0?C.ctrl:C.power}); },
  plot(st){ const hE=E=>v=>E-(v/KT)**2/(2*G0)/0.3048, lo=Math.max(0,Math.floor((st.h-1500)/1000)*1000), L=[]; for(let E=lo;E<=lo+5000;E+=500) L.push({f:hE(E),c:"line",w:1.2});
    return {x:[45,160],y:[lo,lo+4000],xl:"TAS kt",yl:"ft",yt:[0,1000,2000,3000,4000].map(v=>lo+v),yf:v=>nf(v,0),curves:[...L,{f:hE(st.Es),c:"power",w:2}],dots:[{x:st.V,y:st.h}],leg:[{c:"power",t:"Es"}]}; },
  ro(st){ return [["ارتفاع الطاقة Es",nf(st.Es,0)+" ft"],["منها بسبب السرعة",nf(st.ke,0)+" ft"],["Ps",nf(st.Pr,0)+" ft/min"],["زمن كسب 1000 ft طاقة",st.Ps>5?nf(1000/st.Ps*60,0)+" s":"لا يمكن"]]; },
  eq:["E_s = h + V²/(2g)","P_s = dE_s/dt = V (T − D) / W","P_s = dh/dt + (V/g) dV/dt"],
  note:["المنحنيات في المخطط خطوط ارتفاع طاقة ثابت: الطيران عليها يعني تبادلاً بلا كسب ولا خسارة.","في الصعود الحقيقي يقسّم الطيار Ps بين صعود وتسارع حسب الحاجة.","مثال بالسيسنا: إذا توقف محركها وهي بسرعة حقيقية 120 عقدة، ورفع الطيار الأنف حتى نزلت السرعة إلى 68، أقصى كسب نظري حوالي 430 قدم. الكسب الحقيقي أقل، لأن السحب ياخذ جزءاً من الطاقة.","للمقارنة: جدول الصعود بدليل السيسنا 172S يعطي 620 قدم بالدقيقة على 3,000 قدم بأقصى وزن. الدفع وL/D بالأزرار قيم تقديرية حسبناها من أداء الطائرة."],
  quiz:[{q:"السيسنا على 3,000 قدم بسرعة حقيقية 120 عقدة، ارتفاع طاقتها تقريباً:",o:["3,000 ft","3,640 ft","6,000 ft"],a:1,why:"V²/2g ≈ 640 ft عند 120 kt."},
        {q:"إذا كانت Ps سالبة:",o:["يمكن الصعود مع ثبات السرعة","يجب خسارة سرعة أو ارتفاع","الطائرة تتسارع"],a:1,why:"ارتفاع الطاقة يتناقص."}],
  show:{ar:"اعرض المحرك على الطائرة",c7:["engine_io360"]},
  ref:"الموضوع المقابل: طرق الطاقة في الأداء (Energy Methods)."
});
LK("mof",{
  ar:"الصعود الحاد والحلقة الرأسية", en:"Pull-up and the vertical loop",
  alt:"مسار دائري رأسي تدور فيه طائرة مع سهم معامل الحمل في الأسفل والأعلى، ومنحنى نصف قطر الدوران مع السرعة",
  intro:["في الصعود الحاد من طيران أفقي يجب أن يزيد الرفع على الوزن ليدير المسار للأعلى. نصف قطر المنحنى يعتمد على السرعة ومعامل الحمل: R = V²/(g(n−1)) في أسفل المسار.",
         "في الحلقة بسرعة ثابتة (دفع كافٍ) يكون معامل الحمل في القمة أقل بـ 2g من الأسفل، لأن الوزن نفسه يساعد على الدوران هناك. أما بلا دفع فتخسر الطائرة سرعة وهي تصعد، وتحتاج دائرة كاملة نحو 6g في الأسفل، ولهذا تكون الحلقات الحقيقية بيضاوية ويساعدها المحرك.",
         "الحلقة هنا حساب نظري فقط، والسيسنا 172S ممنوع تسوي حلقات، حتى لو كان الحمل قليلاً: الدليل ما يسمح بالمناورات البهلوانية بالفئة العادية (Normal)، وقائمة المناورات المسموحة بفئة Utility ما بيها حلقة. وحد حملها 3.8g بالفئة العادية، و4.4g بفئة Utility (بوزن 2,200 رطل أو أقل، والمقعد الخلفي وحجرة الأمتعة فارغين). لهذا الرسم يخلّي السيسنا تسوي بداية الصعود بس، وباقي الدائرة نقطة تكمّل الفكرة."],
  ctl:[{k:"V",ar:"السرعة الحقيقية عند الدخول",min:60,max:160,step:1,v:100,f:v=>nf(v,0)+" kt"},{k:"n",ar:"معامل الحمل في الأسفل",min:1.5,max:4.4,step:0.1,v:2,f:v=>nf(v,1)+" g"}],
  tog:[{k:"glide",ar:"بلا دفع (طاقة فقط)",v:false}],
  pre:[{ar:"100 عقدة و2g",set:{V:100,n:2}},{ar:"أسرع بنفس الحمل: 120 عقدة",set:{V:120,n:2}},{ar:"حد الفئة العادية: 3.8g",set:{V:105,n:3.8}}],
  calc(st){ const V=st.V/KT; st.R=V*V/(G0*(st.n-1)); if(st.glide){ const vt2=V*V-4*G0*st.R; st.Vt=vt2>0?Math.sqrt(vt2):0; st.nt=vt2>0?vt2/(G0*st.R)-1:-1; } else { st.Vt=V; st.nt=st.n-2; } st.ok=st.nt>=0; st.vst=MOF.vs0*Math.sqrt(st.n); st.stl=st.V<st.vst; },   /* the stall speed at this load (MOF, 059); at sea level the true airspeed is the calibrated one */
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, R=Math.min(r.w*0.36,r.h*0.36), cy=r.y+r.h*0.48, c=st.ok?C.ctrl:C.power, A=50*D2R, sz=Math.min(r.w*0.26,r.h*0.3);
    lline(g,[[r.x,cy+R],[cx,cy+R]],C.accent,2.4); g.strokeStyle=C.accent; g.lineWidth=2.4; g.beginPath(); g.arc(cx,cy,R,Math.PI/2,Math.PI/2-A,true); g.stroke();
    g.strokeStyle=c; g.lineWidth=1.6; g.setLineDash([4,6]); g.beginPath(); g.arc(cx,cy,R,Math.PI/2-A,Math.PI/2,true); g.stroke(); g.setLineDash([]);
    /* the Cessna flies in level and pulls up through 50 degrees; from there a dot finishes the circle of the theory */
    const L=cx-r.x, tot=L/R+Math.PI*2, d=(st.t*0.7)%tot, a=d-L/R;
    if(a<0) lplane(g,cx+a*R,cy+R,sz,0,C,{flip:true,c7:1}); else if(a<=A) lplane(g,cx+Math.sin(a)*R,cy+Math.cos(a)*R,sz,a/D2R,C,{flip:true,c7:1}); else ldot(g,cx+Math.sin(a)*R,cy+Math.cos(a)*R,5,c);
    larrow(g,cx,cy+R,cx,cy+R-R*0.18*st.n,C.power,3,8); ltx(g,"n = "+nf(st.n,1),cx,cy+R-R*0.18*st.n-10,{s:11,w:600,m:true,c:C.power});
    ltx(g,st.ok?"في القمة n = "+nf(st.nt,2):"الحلقة ما تكتمل: السرعة بالقمة قليلة",cx,cy-R-14,{s:11,w:600,c,rtl:true}); ltx(g,"R = "+nf(st.R,0)+" m",cx,cy-R*0.4,{s:12,m:true}); if(st.n>3.8001) ltx(g,"فوق حد الفئة العادية: 3.8g",cx,cy-R*0.4+18,{s:10,w:600,c:C.power,rtl:true});   /* load.pos_flaps_up */
    if(st.stl) ltx(g,"أبطأ من سرعة الانهيار بهذا الحمل",cx,r.y+r.h*0.96,{s:11,w:600,c:C.power,rtl:true}); },
  plot(st){ const f=n=>v=>(v/KT)**2/(G0*(n-1)); return {x:[60,160],y:[0,Math.max(f(st.n)(160),f(3.8)(160))*1.4],xl:"V kt",yl:"R m",curves:[{f:f(3.8),c:"muted",dash:[4,3]},{f:f(st.n),c:"hyd"}],dots:[{x:st.V,y:st.R}],leg:[{c:"hyd",t:"n الحالي"},{c:"muted",t:"3.8g",dash:[4,3]}]}; },
  ro(st){ return [["نصف القطر في الأسفل",nf(st.R,0)+" m"],["قطر الحلقة",nf(2*st.R,0)+" m"],["السرعة في القمة",nf(st.Vt*KT,0)+" kt"],["معامل الحمل في القمة",st.ok?nf(st.nt,2)+" g":"سالب"],["سرعة الانهيار بهذا الحمل",nf(st.vst,0)+" KCAS"]]; },
  eq:["n = 1 + V²/(gR) في أسفل المسار","R = V² / (g(n − 1))","بسرعة ثابتة: n_top = n − 2 ، وبلا دفع: V_top² = V² − 4gR ، n_top = V_top²/(gR) − 1"],
  note:["الحساب يفترض دائرة مثالية؛ اختر «بلا دفع» لترى لماذا تحتاج الحلقة الدائرية بلا محرك نحو 6g.","مثال عند سطح البحر بحمل 2g: بسرعة 100 عقدة نصف القطر حوالي 270 متر، وبسرعة 120 عقدة حوالي 390 متر.","سرعة الانهيار تزيد مع جذر معامل الحمل: للسيسنا 172S بأقصى وزن من 53 عقدة مصحّحة (معايرة، KCAS) عند 1g إلى حوالي 103 عند 3.8g. إذا سحبت المقود بقوة وأنت أبطأ، ينهار الجناح قبل حد الهيكل."],
  quiz:[{q:"مضاعفة السرعة بنفس معامل الحمل تجعل نصف القطر:",o:["ضعفاً","أربعة أضعاف","نصفاً"],a:1,why:"R ∝ V²."},
        {q:"لماذا يقل معامل الحمل في قمة الحلقة؟",o:["الجاذبية في اتجاه مركز الحلقة والسرعة أقل","المحرك يتوقف","الجناح ينهار"],a:0,why:"في القمة الوزن نفسه يساعد على الدوران، والسرعة أقل."}],
  ref:"الموضوع المقابل: المناورات في المستوى الرأسي (Pull-up Maneuvers)."
});
LK("mof",{
  ar:"الرياح الجانبية: مركباتها وزاوية التصحيح", en:"Crosswind: components and crab angle",
  alt:"مدرج من الأعلى وطائرة تقترب مائلة بزاوية نحو الريح وسهم الريح بمركبتيه الأمامية والجانبية، ومنحنى المركبة الجانبية مع زاوية الريح",
  intro:["الريح التي تأتي بزاوية على المدرج تُقسم إلى مركبة أمامية (تساعد على الإقلاع والهبوط) ومركبة جانبية (تدفع الطائرة عن خط المدرج). الطيار يوجّه أنف الطائرة نحو الريح قليلاً ليبقى المسار على الخط: هذه «زاوية التصحيح».",
         "دليل السيسنا 172S يذكر 15 عقدة كأقوى ريح جانبية مُثبتة بالتجربة في الإقلاع والهبوط، ويقول إنها ليست حداً تشغيلياً. قاعدة سريعة: عند 30° المركبة الجانبية نصف الريح، وعند 45° حوالي 70%، وعند 60° حوالي 90%."],
  ctl:[{k:"W",ar:"سرعة الريح",min:0,max:30,step:1,v:15,f:v=>nf(v,0)+" kt"},{k:"ang",ar:"زاوية الريح على المدرج",min:0,max:90,step:1,v:40,f:v=>nf(v,0)+"°"},{k:"tas",ar:"سرعة الاقتراب الحقيقية",min:55,max:90,step:1,v:65,f:v=>nf(v,0)+" kt"},{k:"lim",ar:"حدك أنت للريح الجانبية",min:5,max:15,step:1,v:10,f:v=>nf(v,0)+" kt"}],   /* no personal limit above the 15 kt the manual demonstrates (wind.max_demo_xwind) */
  pre:[{ar:"ريح 20 عقدة بزاوية 30°",set:{W:20,ang:30}},{ar:"15 عقدة من الجنب تماماً",set:{W:15,ang:90}},{ar:"ريح قوية بزاوية 60°",set:{W:25,ang:60}}],
  calc(st){ const a=st.ang*D2R; st.hw=st.W*Math.cos(a); st.xw=st.W*Math.sin(a); st.crab=Math.asin(clamp(st.xw/st.tas,-1,1))/D2R; st.ok=st.xw<=st.lim; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.34, rw=r.w*0.16; g.fillStyle=mixC(C.panel,C.ink,0.22); g.fillRect(cx-rw/2,r.y+28,rw,r.h-28); for(let y=r.y+36;y<r.y+r.h-13;y+=26) lline(g,[[cx,y],[cx,y+13]],"#f2f2ee",2);
    const py=r.y+r.h*(0.85-((st.t*0.08)%0.7)); mofTop(g,cx,py,Math.min(rw*1.7,r.w*0.28),-Math.PI/2+st.crab*D2R,C);
    const wx=r.x+r.w*0.82, wy=r.y+r.h*0.3, a=st.ang*D2R, L=Math.min(r.w*0.16,r.h*0.25)*st.W/20, dx=Math.sin(a)*L, dy=-Math.cos(a)*L;
    larrow(g,wx+dx,wy+dy,wx,wy,C.power,2.5,8); ltx(g,"الريح "+nf(st.W,0)+" kt",wx,wy+18,{c:C.power,s:11,rtl:true});
    ltx(g,"أمامية "+nf(st.hw,0)+" kt",r.x+r.w*0.82,r.y+r.h*0.7,{s:11,rtl:true}); ltx(g,"جانبية "+nf(st.xw,0)+" kt",r.x+r.w*0.82,r.y+r.h*0.78,{s:11,w:600,rtl:true,c:st.ok?C.ink:C.power});
    ltx(g,"زاوية التصحيح "+nf(st.crab,1)+"°",cx,r.y+14,{s:12,w:600,rtl:true}); },
  plot(st){ return {x:[0,90],y:[0,Math.max(st.W,st.lim,10)*1.45],xt:[0,30,45,60,90],xl:"زاوية الريح (°)",yl:"kt",curves:[{f:a=>st.W*Math.sin(a*D2R),c:"hyd"},{f:a=>st.W*Math.cos(a*D2R),c:"muted",dash:[4,3]}],hl:[{y:st.lim,t:"الحد",c:"power"}],dots:[{x:st.ang,y:st.xw,c:st.ok?"ctrl":"power"}],leg:[{c:"hyd",t:"جانبية"},{c:"muted",t:"أمامية",dash:[4,3]}]}; },
  ro(st){ return [["المركبة الأمامية",nf(st.hw,1)+" kt"],["المركبة الجانبية",nf(st.xw,1)+" kt"],["زاوية التصحيح",nf(st.crab,1)+"°"],["الحالة",st.ok?"ضمن الحد ✓":"فوق الحد ✗"]]; },
  eq:["أمامية = W cos θ","جانبية = W sin θ","زاوية التصحيح = sin⁻¹(جانبية / TAS)"],
  note:["رقم الـ15 عقدة «مُثبت بالتجربة»، يعني أقوى ريح جانبية جرّبوا بيها الطائرة، وليس حداً هيكلياً. المدرسة أو الطيار يختار حداً أقل حسب الخبرة وحالة المدرج. لهذا حدك بهذا الحساب ما يزيد على 15، والـ10 اللي يبدأ بيها مثال، مو قاعدة.","سرعة الاقتراب العادية للسيسنا 172S والقلابات 30° هي من 60 إلى 70 عقدة مؤشرة. كلما كانت أبطأ، احتاجت زاوية تصحيح أكبر لنفس الريح.","قبل الملامسة يعدّل الطيار الاتجاه ليتوافق الجسم مع المدرج، بالدفة وخفض الجناح المواجه للريح."],
  quiz:[{q:"ريح 20 عقدة بزاوية 30° على المدرج، المركبة الجانبية:",o:["10 kt","17 kt","20 kt"],a:0,why:"sin 30° = 0.5."},
        {q:"زاوية التصحيح أكبر عندما تكون:",o:["سرعة الطائرة أكبر","سرعة الطائرة أقل","الريح أمامية"],a:1,why:"sin(زاوية) = جانبية/TAS."}],
  show:{ar:"اعرض دفة الاتجاه على الطائرة",c7:["rudder"]},
  ref:"الموضوع المقابل: الإقلاع والهبوط مع الرياح الجانبية (Crosswind Operations)."
});
const nrm360=a=>((a%360)+360)%360;
LK("mof",{
  ar:"مثلث الرياح: الاتجاه والسرعة الأرضية", en:"The wind triangle: heading and ground speed",
  alt:"مثلث متجهات فيه سرعة الطائرة في الهواء ومتجه الريح والمسار الناتج فوق الأرض داخل بوصلة، ومنحنى السرعة الأرضية مع اتجاه المسار",
  intro:["الطائرة تطير في كتلة هواء تتحرك. ما تراه الأرض هو مجموع متجه الطائرة في الهواء ومتجه الريح. لكي تتبع الطائرة مساراً معيناً على الخريطة يجب أن يوجّه الطيار الأنف قليلاً نحو الريح.",
         "الريح الأمامية تبطئ السرعة الأرضية والخلفية تزيدها. لذلك تختلف مدة الرحلة نفسها ذهاباً وإياباً، ويختلف الوقود اللي تحتاجه. السيسنا أبطأ من الطائرات الكبيرة، فنفس الريح تأثر عليها أكثر."],
  ctl:[{k:"tas",ar:"السرعة الحقيقية",min:70,max:140,step:1,v:120,f:v=>nf(v,0)+" kt"},{k:"crs",ar:"المسار المطلوب",min:0,max:359,step:1,v:90,f:v=>nf(v,0).padStart(3,"0")+"°"},{k:"wd",ar:"الريح من اتجاه",min:0,max:359,step:1,v:300,f:v=>nf(v,0).padStart(3,"0")+"°"},{k:"ws",ar:"سرعة الريح",min:0,max:50,step:1,v:20,f:v=>nf(v,0)+" kt"}],
  pre:[{ar:"ريح أمامية 20 عقدة",set:{tas:120,crs:90,wd:90,ws:20}},{ar:"ريح خلفية 20 عقدة",set:{tas:120,crs:90,wd:270,ws:20}},{ar:"ريح جانبية 20 عقدة",set:{tas:120,crs:90,wd:0,ws:20}}],
  calc(st){ const d=(st.wd-st.crs)*D2R; st.wca=Math.asin(clamp(st.ws*Math.sin(d)/st.tas,-1,1))/D2R; st.gs=st.tas*Math.cos(st.wca*D2R)-st.ws*Math.cos(d); st.hdg=nrm360(st.crs+st.wca);
    st.gsf=c=>{ const dd=(st.wd-c)*D2R, w=Math.asin(clamp(st.ws*Math.sin(dd)/st.tas,-1,1)); return st.tas*Math.cos(w)-st.ws*Math.cos(dd); }; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.47, R=Math.min(r.w,r.h)*0.42, s=R/Math.max(st.tas+st.ws,1)*0.95, dir=a=>[Math.sin(a*D2R),-Math.cos(a*D2R)];
    g.strokeStyle=C.line; g.lineWidth=1; g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.stroke(); [["N",0],["E",90],["S",180],["W",270]].forEach(([t,a])=>{ const d=dir(a); ltx(g,t,cx+d[0]*(R+10),cy+d[1]*(R+10),{c:C.muted,s:10,m:true}); });
    const h=dir(st.hdg), w=dir(st.wd+180), A=[cx,cy], B=[cx+h[0]*st.tas*s,cy+h[1]*st.tas*s], Cc=[B[0]+w[0]*st.ws*s,B[1]+w[1]*st.ws*s];
    larrow(g,A[0],A[1],B[0],B[1],C.hyd,2.5,9); larrow(g,B[0],B[1],Cc[0],Cc[1],C.power,2.5,9); larrow(g,A[0],A[1],Cc[0],Cc[1],C.ctrl,3,10);
    const f=(st.t*0.2)%1; mofTop(g,A[0]+(Cc[0]-A[0])*f,A[1]+(Cc[1]-A[1])*f,Math.min(34,R*0.3),(st.hdg-90)*D2R,C);
    /* the names: the nose's at the tip of its arrow, the track's half way out on the other side */
    const t=dir(st.crs), q=(h[0]*t[1]-h[1]*t[0])>0?1:-1, N=[t[1]*q,-t[0]*q], M=0.55*st.gs*s, o=12+Math.abs(N[0])*22, fx=x=>clamp(x,r.x+40,r.x+r.w-40);
    ltx(g,"اتجاه الأنف "+nf(Math.round(st.hdg)%360,0).padStart(3,"0"),fx(B[0]+N[0]*(o+14)),B[1]+N[1]*o,{c:C.hyd,s:10,w:600,rtl:true}); ltx(g,"المسار",cx+t[0]*M-N[0]*o,cy+t[1]*M-N[1]*(o+4),{c:C.ctrl,s:10,w:600,rtl:true});
    ltx(g,"الريح "+nf(st.ws,0)+" kt",r.x+r.w*0.5,r.y+r.h*0.97,{c:C.power,s:11,rtl:true}); },
  plot(st){ return {x:[0,360],y:[Math.max(0,st.tas-st.ws-20),st.tas+st.ws+20],xt:[0,90,180,270],xl:"المسار (°)",yl:"GS kt",curves:[{f:st.gsf,c:"ctrl"}],hl:[{y:st.tas,t:"TAS",c:"muted"}],dots:[{x:st.crs,y:st.gs}]}; },
  ro(st){ return [["الاتجاه المطلوب للأنف",nf(Math.round(st.hdg)%360,0).padStart(3,"0")+"°"],["زاوية تصحيح الريح",(st.wca>=0?"+":"")+nf(st.wca,1)+"°"],["السرعة الأرضية",nf(st.gs,0)+" kt"],["زمن 100 NM",st.gs>1?nf(100/st.gs*60,0)+" min":"—"]]; },
  eq:["sin(WCA) = W sin(θ_w − TC) / TAS","GS = TAS cos(WCA) − W cos(θ_w − TC)","HDG = TC + WCA"],
  note:["اتجاه الريح في الأرصاد هو الاتجاه الذي تأتي منه.","مثال: 100 ميل بحري ذهاباً ضد ريح 20 عقدة ثم رجوعاً معها، بسرعة حقيقية 120 عقدة: 60 دقيقة ثم 43 دقيقة. المجموع 103 دقائق، وبلا ريح 100 دقيقة. يعني الريح ما تتعادل بالذهاب والرجوع.","شاشة الطيران الأساسية (PFD) بالسيسنا 172S بيها زر WIND يعرض الريح اللي تحسبها الطائرة وهي طايرة."],
  quiz:[{q:"ريح من اليمين تجعل الطيار يوجّه الأنف:",o:["نحو اليمين","نحو اليسار","مستقيماً"],a:0,why:"يوجّه نحو الريح ليعوّض انجرافه."},
        {q:"السيسنا TAS 110 kt وريح أمامية مباشرة 20 kt، السرعة الأرضية:",o:["130","110","90"],a:2,why:"110 − 20."}],
  show:{ar:"اعرض شاشات القمرة على الطائرة",c7:["g1000_displays_gi275"]},
  ref:"الموضوع المقابل: الملاحة ومثلث الرياح (Wind Triangle)."
});
/* descent planning with the Cessna: the 3-degree rule is geometry. The pattern altitude of a propeller aircraft, usually 1000 ft above the airport: AIM 4-3-3
   (facts.d pattern.altitude_typical). The yellow arc from 129 KIAS: speed.vno, arc.yellow; rough air 105, 98 and 90 KIAS at 2550, 2200 and 1900 lb: spd.turb_*.
   The descent checklist: NAV III manual 4-20 */
LK("mof",{
  ar:"تخطيط النزول: متى تبدأ الهبوط", en:"Descent planning: when to start down",
  alt:"مقياس معدل الصعود والهبوط يعرض معدل النزول، وتحته السيسنا تنزل على مسار مائل، ومقطع جانبي لمسار النزول من ارتفاع الطيران حتى المطار مع نقطة بدء النزول",
  intro:["طيار السيسنا ما ينتظر حتى يوصل فوق المطار ثم ينزل. يخفف قدرة المحرك ويبدأ النزول قبل المطار بمسافة محسوبة، حتى يوصل إلى ارتفاع دائرة المطار (عادة 1,000 قدم فوق أرض المطار) قبل أن يدخلها. إذا بدأ مبكراً طار وقتاً أطول على ارتفاع منخفض، وإذا تأخر احتاج نزولاً حاداً أو دوراناً حتى يضيّع الارتفاع.",
         "القاعدة المشهورة: لمسار 3° تحتاج 3 أميال بحرية لكل 1000 قدم. ومعدل النزول المناسب ≈ السرعة الأرضية × 5 قدم/دقيقة. مثال: من 5,500 إلى 1,000 قدم بسرعة أرضية 110 عقدة، تبدأ قبل حوالي 14 ميلاً وتنزل حوالي 580 قدماً بالدقيقة."],
  ctl:[{k:"alt",ar:"ارتفاع الطيران",min:3000,max:12000,step:500,v:5500,f:v=>nf(v,0)+" ft"},{k:"tgt",ar:"الارتفاع المستهدف",min:0,max:2500,step:100,v:1000,f:v=>nf(v,0)+" ft"},{k:"gs",ar:"متوسط السرعة الأرضية",min:70,max:150,step:5,v:110,f:v=>nf(v,0)+" kt"},{k:"gam",ar:"زاوية النزول",min:2,max:4,step:0.1,v:3,f:v=>nf(v,1)+"°"}],
  pre:[{ar:"من 5,500 قدم إلى دائرة المطار",set:{alt:5500,tgt:1000,gs:110,gam:3}},{ar:"من 9,500 قدم إلى دائرة المطار",set:{alt:9500,tgt:1000,gs:110,gam:3}},{ar:"نفس النزول مع ريح خلفية 20 عقدة",set:{alt:5500,tgt:1000,gs:130,gam:3}}],
  calc(st){ const dh=st.alt-st.tgt, tg=Math.tan(st.gam*D2R); st.dist=dh/(6076*tg); st.rule=dh/1000*3; st.rod=st.gs*101.27*tg; st.time=dh/st.rod; st.r10=Math.round(st.rod/10)*10; },
  scene(g,r,st,C){ const R=Math.min(r.w*0.36,r.h*0.29), cx=r.x+r.w*0.5, cy=r.y+R+2; kGauge(g,cx,cy,R,-st.rod/1000,-2,2,C,{a0:20,sw:320,step:0.5,minor:5,lf:v=>String(Math.abs(Math.round(v*10)/10)),val:"−"+nf(st.r10,0)+" ft/min"});
    ltx(g,"صعود",cx+R*0.06,cy-R*0.27,{c:"#9fb0bf",s:9,rtl:true}); ltx(g,"نزول",cx+R*0.06,cy+R*0.27,{c:"#9fb0bf",s:9,rtl:true}); ltx(g,"×1000",cx+R*0.34,cy,{c:"#c7d0d8",s:8,m:true});
    /* the Cessna on its way down, towards the airport on the left as in the plot; the slope is drawn three times steeper than it is */
    const x0=r.x+r.w*0.04, x1=r.x+r.w*0.96, y1=r.y+r.h*0.97, s=3*Math.tan(st.gam*D2R), sz=Math.min(r.w*0.42,150), yb=y1-10, f=(st.t*0.07)%1, x=x1-sz*0.45-(x1-x0-sz*0.9)*f, Y=q=>yb-sz*0.2-(q-x0-sz*0.45)*s;
    lline(g,[[x0,yb],[x1,yb]],C.line,2); lline(g,[[x0+sz*0.45,Y(x0+sz*0.45)],[x1,Y(x1)]],C.hyd,1.5,[4,4]); lplane(g,x,Y(x),sz,-st.gam,C,{c7:1}); },
  plot(st){ const d=st.dist; return {x:[0,d*1.25],y:[0,15000],yt:[0,4000,8000,12000],yf:v=>nf(v/1000,0),xl:"المسافة إلى الهدف NM",yl:"1000 ft",lines:[{pts:[[d*1.25,st.alt],[d,st.alt],[0,st.tgt]],c:"hyd",w:2.6}],vl:[{x:d,c:"power",t:"TOD"}],dots:[{x:d,y:st.alt,t:nf(d,1)+" NM"}]}; },
  ro(st){ return [["نقطة بدء النزول",nf(st.dist,1)+" NM قبل الهدف"],["بقاعدة 3 لكل 1000",nf(st.rule,1)+" NM"],["معدل النزول",nf(st.r10,0)+" ft/min"],["زمن النزول",nf(st.time,1)+" min"]]; },
  eq:["المسافة (NM) = Δh / (6076 · tan γ)","معدل النزول (ft/min) = GS (kt) × 101.3 × tan γ","لـ 3°: المسافة ≈ 3 × Δh/1000 ، والمعدل ≈ 5 × GS"],
  note:["الحساب بالسرعة الأرضية، لا بالمؤشرة. الريح الخلفية تزيد السرعة الأرضية، فتحتاج معدل نزول أكبر لنفس الزاوية.","ارتفاع الدائرة يختلف من مطار لآخر، فراجع معلومات المطار وأضف ارتفاع أرضه فوق سطح البحر. مثال: مطار ارتفاعه 800 قدم، دائرته عادة على 1,800.","السرعة تزيد بسهولة بالنزول، لذلك يخفف الطيار القدرة ويراقب السرعة المؤشرة. القوس الأصفر بالسيسنا 172S يبدأ من 129 عقدة، ولا تدخله إلا بهواء هادئ وبحذر. وبالهواء المضطرب لا تتجاوز 105 عقد بأقصى وزن، وأقل من هذا إذا كانت الطائرة أخف.","قائمة النزول بدليل الطائرة: القدرة أولاً، ثم الخليط إذا احتاج المحرك تعديلاً حتى يشتغل بنعومة، ثم ضبط مقاييس الارتفاع.","بعض شاشات الملاحة تحسب نقطة بدء النزول وحدها. احسبها أنت أولاً حتى تنتبه إذا كان الرقم المدخل غلط."],
  quiz:[{q:"السيسنا تنزل من 5,500 إلى 1,000 قدم بمسار 3°، المسافة تقريباً:",o:["5 NM","14 NM","45 NM"],a:1,why:"3 × 4.5 = 13.5."},
        {q:"سرعة أرضية 120 عقدة على 3°، معدل النزول تقريباً:",o:["300 ft/min","600 ft/min","1200 ft/min"],a:1,why:"120 × 5 = 600."}],
  show:{ar:"اعرض شاشات القمرة على الطائرة",c7:["g1000_displays_gi275"]},
  ref:"الموضوع المقابل: أداء النزول (Descent Performance)."
});
LK("mof",{
  ar:"سرعة القرار V1: التوقف أم الإكمال", en:"V1: accelerate-stop versus accelerate-go",
  alt:"منحنيان لمسافة التوقف ومسافة الإكمال مع محرك معطل بدلالة سرعة تعطل المحرك يتقاطعان عند V1 المتوازن، ومدرج يبين المسافة",
  intro:["إذا تعطل محرك مبكراً في الإقلاع فالتوقف أسهل، وإذا تعطل متأخراً فالإكمال أسلم. مسافة التوقف تزيد مع سرعة التعطل، ومسافة الإكمال تقل معها، والمنحنيان يتقاطعان عند سرعة واحدة: V1 المتوازن.",
         "قبل V1 يتوقف الطيار عند أي عطل خطير، وبعده يكمل الإقلاع حتى لو تعطل محرك. المدرج المبتل يقلل قوة الفرامل فينخفض V1 وتطول المسافة."],
  ctl:[{k:"tw",ar:"الدفع ÷ الوزن",min:0.22,max:0.4,step:0.005,v:0.3,f:v=>nf(v,3)},{k:"mu",ar:"معامل الفرملة",min:0.1,max:0.45,step:0.01,v:0.35,f:v=>nf(v,2)},{k:"vr",ar:"سرعة رفع الأنف VR",min:130,max:170,step:1,v:150,f:v=>nf(v,0)+" kt"}],
  pre:[{ar:"مدرج جاف",set:{mu:0.35}},{ar:"مدرج مبتل",set:{mu:0.18}},{ar:"أربعة محركات",set:{N:4}},{ar:"محركان",set:{N:2}}],
  init(st){ st.N=2; },
  calc(st){ const N=st.N||2, aA=G0*(st.tw-0.02), aO=G0*(st.tw*(N-1)/N-0.02), b=G0*(st.mu+0.04), VR=st.vr/KT, sAir=320;
    st.go=v=>{ const V=v/KT; return V*V/(2*aA)+(VR*VR-V*V)/(2*Math.max(aO,0.2))+sAir; }; st.stop=v=>{ const V=v/KT; return V*V/(2*aA)+V*2+V*V/(2*b); };
    st.v1=st.stop(st.vr)<=st.go(st.vr)?st.vr:kRoot(v=>st.stop(v)-st.go(v),60,st.vr); st.d=st.stop(st.v1); },
  scene(g,r,st,C){ const y=r.y+r.h*0.55, x0=r.x+r.w*0.04, L=r.w*0.92, mx=Math.max(st.d*1.15,2500), X=d=>x0+d/mx*L, s1=st.go(st.v1)-320-((st.vr/KT)**2-(st.v1/KT)**2)/(2*G0*(st.tw*((st.N||2)-1)/(st.N||2)-0.02));
    g.fillStyle=mixC(C.panel,C.ink,0.22); g.fillRect(X(0),y,X(st.d)-X(0),10); for(let d=0;d<=mx;d+=500){ lline(g,[[X(d),y+10],[X(d),y+15]],C.muted,1); if(d%1000===0) ltx(g,nf(d,0),X(d),y+25,{c:C.muted,s:9,m:true}); }
    const xv=X(st.d*0.55); lline(g,[[xv,y-30],[xv,y+10]],C.accent,2,[3,3]); ltx(g,"V1 = "+nf(st.v1,0)+" kt",xv,y-38,{c:C.accent,s:12,w:600,m:true});
    const f=(st.t*0.15)%1, px=X(st.d*0.55*Math.min(1,f*1.6)); tplane(g,Math.min(px,xv),y+5,Math.min(40,r.w*0.08),0,C);
    ltx(g,"طول المدرج المتوازن "+nf(st.d,0)+" m",r.x+r.w*0.5,r.y+r.h*0.88,{s:12,w:600,rtl:true}); },
  plot(st){ return {x:[80,st.vr],y:[0,Math.max(st.go(80),st.stop(st.vr))*1.05],xl:"سرعة تعطل المحرك kt",yl:"m",curves:[{f:st.stop,c:"power"},{f:st.go,c:"ctrl"}],vl:[{x:st.v1,c:"accent"}],dots:[{x:st.v1,y:st.d,c:"accent",t:"V1"}],leg:[{c:"power",t:"توقف"},{c:"ctrl",t:"إكمال"}]}; },
  ro(st){ return [["V1 المتوازن",nf(st.v1,0)+" kt"],["V1 / VR",nf(st.v1/st.vr,2)],["طول المدرج المتوازن",nf(st.d,0)+" m"]]; },
  eq:["مسافة التوقف = V1²/(2a) + V1·t_رد الفعل + V1²/(2b)","مسافة الإكمال = V1²/(2a) + (VR² − V1²)/(2a_OEI) + مسافة الصعود إلى 35 ft","V1 المتوازن: التوقف = الإكمال"],
  note:["نموذج مبسّط بتسارع ثابت ورد فعل ثانيتين ومسافة جوية ثابتة؛ V1 الحقيقي من دليل الأداء ولا يتجاوز VR.","على المدرج المبتل يسمح للطيار باستخدام V1 أقل حتى تكفي مسافة التوقف."],
  quiz:[{q:"إذا تعطل محرك بعد V1:",o:["يتوقف الطيار","يكمل الإقلاع","يعود فوراً"],a:1,why:"بعد V1 لا تكفي مسافة التوقف المتبقية."},
        {q:"المدرج المبتل يجعل V1 المتوازن:",o:["أعلى","أقل","كما هو"],a:1,why:"الفرملة أضعف فمنحنى التوقف يرتفع ويتقاطع مبكراً."}],
  show:{ar:"اعرض العجلات والفرامل",fn:()=>lrnSel("wheels")},
  ref:"الموضوع المقابل: أداء الإقلاع مع تعطل محرك (Engine Failure on Takeoff)."
});
/* the Cessna's propeller: two blades, fixed pitch, 76 in = 1.93 m across (prop.diameter). The manual prints no blade angle: 22 degrees, measured from the section's
   zero-lift line, is an estimate chosen so that the section is near its best at the cruise table's 115 KTAS and 2500 RPM (2000 ft, 73 %). Standing, 2300-2400 RPM
   at full throttle (engine.static_rpm). 2400 RPM at 73 kt true (74 KIAS) is an estimate too: there the propeller of the flight simulator (eng.prop_cp) takes the
   power the engine gives at that speed of rotation, 160 hp */
const PBD=1.93;
LK("mof",{
  ar:"عنصر شفرة المروحة: الخطوة ونسبة التقدم", en:"Propeller blade element: pitch and advance ratio",
  alt:"مقطع شفرة مروحة السيسنا بزاويته مع مثلث السرعات الدورانية والأمامية والناتجة وزاوية الهجوم، ومنحنى كفاءة المقطع مع نسبة التقدم لثلاث زوايا شفرة",
  intro:["كل مقطع من شفرة المروحة جناح صغير يدور. الهواء يأتيه بمحصلة سرعتين: سرعة الدوران ωr وسرعة الطائرة V. زاوية الهجوم = زاوية الشفرة − زاوية المحصلة.",
         "مروحة السيسنا 172S بشفرتين وزاويتها ثابتة، وهذا حل وسط بين الصعود والتطواف. بالصعود السرعة قليلة فتكون زاوية الهجوم كبيرة، وبالتطواف تزيد السرعة فتقل زاوية الهجوم وتقترب الشفرة من أحسن كفاءة. نسبة التقدم J = V/(nD) تلخص الحالة، والكفاءة تصل لقمتها عند J معين لكل زاوية شفرة."],
  ctl:[{k:"V",ar:"سرعة الطيران الحقيقية",min:0,max:160,step:1,v:115,f:v=>nf(v,0)+" kt"},{k:"rpm",ar:"دورات المروحة",min:1500,max:2700,step:10,v:2500,f:v=>nf(v,0)+" rpm"},{k:"beta",ar:"زاوية الشفرة عند 75%",min:14,max:32,step:0.5,v:22,f:v=>nf(v,1)+"°"}],
  pre:[{ar:"السيسنا واقفة ببداية الإقلاع",set:{V:0,rpm:2350,beta:22}},{ar:"السيسنا تصعد: 74 عقدة مؤشرة",set:{V:73,rpm:2400,beta:22}},{ar:"السيسنا بالتطواف: 115 عقدة حقيقية",set:{V:115,rpm:2500,beta:22}}],
  calc(st){ const n=st.rpm/60; st.sec=(V,beta)=>{ const Ut=2*Math.PI*n*0.75*PBD/2, phi=Math.atan2(V,Ut), al=beta*D2R-phi, cl=al<0.26?2*Math.PI*0.9*al:Math.max(0.6,1.47-(al-0.26)*3), cd=0.012+0.9*al*al, gm=Math.atan2(cd,Math.max(cl,1e-3)); return {phi,al,cl,cd,eta:cl>0?Math.tan(phi)/Math.tan(phi+gm):0,Ut}; };
    const s=st.sec(st.V/KT,st.beta); Object.assign(st,s); st.J=(st.V/KT)/(n*PBD); st.n=n; },
  scene(g,r,st,C){ /* everything at the blade's leading edge P: the plane of rotation is level, the blade moves to the left and the aircraft up, both speeds to the same scale so that the angles are true */
    const px=r.x+r.w*0.47, py=r.y+r.h*0.5, sc=r.w*0.44/205, U=st.Ut*sc, Va=st.V/KT*sc, ch=r.w*0.44, b=st.beta*D2R, e=r.w*0.4;
    const cR=Math.min(r.w*0.13,r.h*0.13), qx=r.x+r.w-cR-4, qy=r.y+cR+4; g.strokeStyle=C.line; g.lineWidth=1; g.beginPath(); g.arc(qx,qy,cR,0,Math.PI*2); g.stroke(); g.save(); g.setLineDash([3,3]); g.strokeStyle=C.power; g.beginPath(); g.arc(qx,qy,cR*0.75,0,Math.PI*2); g.stroke(); g.restore();
    [0,Math.PI].forEach(o=>{ const a=-(0.4+st.t*0.8)+o; lline(g,[[qx,qy],[qx+Math.cos(a)*cR,qy+Math.sin(a)*cR]],C.ink,3.5); ldot(g,qx+Math.cos(a)*cR*0.75,qy+Math.sin(a)*cR*0.75,3,C.power); }); ltx(g,"75%",qx-cR-4,qy-cR+5,{c:C.power,s:10,a:"right",m:true});
    lline(g,[[r.x+4,py],[r.x+r.w-2,py]],C.line,1,[3,3]); ltx(g,"مستوى الدوران",r.x+r.w-2,py-9,{c:C.muted,s:9,a:"right",rtl:true});
    if(Math.abs(st.al)>0.004){ g.save(); g.globalAlpha=0.35; g.fillStyle=st.al<0?C.power:C.fuel; g.beginPath(); g.moveTo(px,py); g.arc(px,py,e,Math.PI+st.phi,Math.PI+b,st.al<0); g.closePath(); g.fill(); g.restore(); }
    lline(g,[[px,py],[px-Math.cos(b)*e,py-Math.sin(b)*e]],C.muted,1.2,[5,3]); kFoil(g,px,py,ch,st.beta,C,{m:0.03,t:0.1});
    larrow(g,px-U,py-Va,px,py-Va,C.hyd,2,7); if(Va>9) larrow(g,px,py-Va,px,py,C.muted,2,7); larrow(g,px-U,py-Va,px,py,C.ctrl,2.6,8);
    ltx(g,"ωr",px-U*0.8,py-Va-9,{c:C.hyd,s:11,m:true}); if(Va>9) ltx(g,"V",px+8,py-Va+2,{c:C.muted,s:11,a:"left",m:true}); ltx(g,"المحصلة",px-U*0.5,py+13,{c:C.ctrl,s:10,rtl:true});
    ltx(g,"β = "+nf(st.beta,1)+"°   φ = "+nf(st.phi/D2R,1)+"°",r.x+r.w*0.5,r.y+r.h*0.86,{s:11,m:true,c:C.muted}); ltx(g,"α = β − φ = "+nf(st.al/D2R,1)+"°",r.x+r.w*0.5,r.y+r.h*0.95,{s:12,w:600,m:true,c:st.al<0||st.al>0.26?C.power:C.ink}); },
  plot(st){ const cv=be=>{ const p=[]; for(let v=0;v<=300;v+=1){ const s=st.sec(v/KT,be); if(s.al>0) p.push([(v/KT)/(st.n*PBD),Math.max(0,s.eta)]); } p.push([0.75*Math.PI*Math.tan(be*D2R),0]); return p; };
    return {x:[0,1.5],y:[0,1.4],xt:[0,0.5,1],yt:[0,0.25,0.5,0.75,1],xl:"J = V/(nD)",yl:"η",lines:[{pts:cv(st.beta-4),c:"muted",w:1.4,dash:[4,3]},{pts:cv(st.beta+4),c:"gear",w:1.4,dash:[4,3]},{pts:cv(st.beta),c:"hyd",w:2.4}],dots:[{x:st.J,y:Math.max(0,st.eta),t:nf(Math.max(0,st.eta)*100,0)+"%"}],
      leg:[{c:"muted",t:"β "+nf(st.beta-4,1)+"°",dash:[4,3]},{c:"hyd",t:"β "+nf(st.beta,1)+"°"},{c:"gear",t:"β "+nf(st.beta+4,1)+"°",dash:[4,3]}]}; },
  ro(st){ return [["نسبة التقدم J",nf(st.J,3)],["زاوية المحصلة φ",nf(st.phi/D2R,1)+"°"],["زاوية الهجوم α",nf(st.al/D2R,1)+"°"+(st.al>0.26?" (المقطع منهار)":"")],["كفاءة المقطع",st.al>0?nf(Math.max(0,st.eta)*100,1)+"%":"الهواء يدفع المروحة"]]; },
  eq:["φ = tan⁻¹(V / ωr) ، α = β − φ","J = V / (nD)","η ≈ tan φ / tan(φ + γ) ، tan γ = c_d / c_l"],
  note:["دليل السيسنا ما يذكر زاوية الشفرة. 22° هنا تقديرية، ومقيسة من الخط اللي ينعدم عنده رفع المقطع. ودورات الصعود (2,400) تقديرية أيضاً.","الحساب لمقطع واحد عند 75% من نصف القطر، وهو تقريب شائع لأداء المروحة كاملة. كفاءة المروحة كاملة أقل من كفاءة المقطع، لأن هذا الحساب يهمل الهواء اللي تسرّعه المروحة وأطراف الشفرات. بدروس الأداء نفرض 80% بالتطواف.","عند الإقلاع والسرعة صفر تكون الكفاءة صفراً بالتعريف رغم أن الدفع كبير. والمروحة تسحب الهواء إليها، فزاوية الهجوم الحقيقية وهي واقفة أصغر من اللي بالرسم.","لأن الزاوية ثابتة، تتغير الدورات مع السرعة: 2,300 إلى 2,400 والسيسنا واقفة بكامل الخانق، والحد الأعلى 2,700. بالنزول السريع راقب الدورات وخفف الخانق.","بطائرات أخرى مروحة متغيرة الخطوة: زاوية الشفرة تصغر للإقلاع والصعود وتكبر للتطواف. الخطان المتقطعان بالمخطط يبيّنان شفرة أصغر بـ4° وأكبر بـ4°."],
  quiz:[{q:"زيادة سرعة الطائرة مع ثبات زاوية الشفرة تجعل زاوية الهجوم:",o:["تزيد","تقل","لا تتغير"],a:1,why:"φ تزيد مع V، وα = β − φ."},
        {q:"مروحة السيسنا ثابتة الخطوة. ماذا تعطيها مروحة متغيرة الخطوة لو كانت مكانها؟",o:["زاوية هجوم مناسبة في كل السرعات","وزناً أقل","صوتاً أهدأ فقط"],a:0,why:"كل سرعة تحتاج زاوية شفرة مختلفة لأفضل كفاءة، والزاوية الثابتة حل وسط."}],
  show:{ar:"اعرض المروحة على الطائرة",c7:["propeller"]},
  ref:"الموضوع المقابل: نظرية عنصر الشفرة (Blade Element Theory)."
});
/* the holding pattern (AIM 5-3-8): one minute inbound up to 14,000 ft; 3 degrees per second, or a bank of 30 degrees (25 with a flight director), whichever needs the
   least bank; at most 200 KIAS up to 6000 ft. The manual gives no holding speed for the Cessna: 90 kt true is an example.
   The outbound time counts the wind in the two half turns as well: over the ground the pattern closes when (TAS - W)·60 = (TAS + W)·t + 2·W·(time of half a turn),
   W being the headwind on the inbound leg; t runs from the end of the turn, which is where the AIM starts the clock only if the abeam position cannot
   be determined. From abeam the fix: 35 s, not 26, at 90 kt with a 15 kt headwind, and 96 s, not 108, with a tailwind. The usual short formula leaves the turns out, which matters to a slow aircraft */
LK("mof",{
  ar:"نمط الانتظار: نصف القطر والتوقيت مع الريح", en:"The holding pattern: radius and timing in wind",
  alt:"مسار السيسنا فوق الأرض بنمط الانتظار: ساقان ونصفا دورة تمطّهما الريح مع سهم الريح، ومنحنى نصف قطر الدوران مع السرعة",
  intro:["عندما يُطلب من الطائرة الانتظار تدور في نمط بيضوي: ساق داخلية نحو نقطة الانتظار مدتها دقيقة (حتى 14,000 قدم)، ونصف دورة، وساق خارجية، ونصف دورة. الدوران بمعدل 3° في الثانية أو بأقصى ميل محدد (25° أو 30°)، أيهما أقل ميلاً. السيسنا بسرعة حقيقية 90 عقدة يكفيها ميل حوالي 14°.",
         "مع وجود ريح يعدّل الطيار زمن الساق الخارجية لتبقى الداخلية دقيقة واحدة: إذا كانت الريح أمامية في الداخلية تكون الخارجية أقصر زمناً. والسيسنا بطيئة، فتأثير نفس الريح عليها أكبر من تأثيرها على طائرة سريعة."],
  ctl:[{k:"tas",ar:"السرعة الحقيقية",min:75,max:140,step:5,v:90,f:v=>nf(v,0)+" kt"},{k:"bmax",ar:"أقصى ميل",min:15,max:30,step:1,v:25,f:v=>nf(v,0)+"°"},{k:"w",ar:"ريح أمامية على الساق الداخلية",min:-25,max:25,step:1,v:15,f:v=>nf(v,0)+" kt"}],
  pre:[{ar:"90 عقدة وريح أمامية 15",set:{tas:90,w:15,bmax:25}},{ar:"90 عقدة بلا ريح",set:{tas:90,w:0,bmax:25}},{ar:"90 عقدة وريح خلفية 15",set:{tas:90,w:-15,bmax:25}}],
  calc(st){ const V=st.tas/KT, b1=Math.atan(V*3*D2R/G0)/D2R; st.bank=Math.min(st.bmax,b1); st.R=V*V/(G0*Math.tan(st.bank*D2R))/1852; st.rate=G0*Math.tan(st.bank*D2R)/V/D2R; const T=st.T=180/st.rate;
    st.tsim=60*(st.tas-st.w)/(st.tas+st.w); st.tout=Math.max(0,((st.tas-st.w)*60-2*st.w*T)/(st.tas+st.w));
    /* where the aircraft is over the ground s seconds after the start of the inbound leg: NM from the fix, x along the legs (it flies in towards -x, right turns), y away from the inbound leg; a: its heading */
    st.per=60+T+st.tout+T; const R=st.R, w=st.w/3600, v=st.tas/3600, k=Math.PI/T;
    st.pos=s=>{ if(s<60) return [(v-w)*(60-s),0,Math.PI]; s-=60; if(s<T) return [w*s-R*Math.sin(k*s),R*(1-Math.cos(k*s)),Math.PI+k*s]; s-=T; if(s<st.tout) return [w*T+(v+w)*s,2*R,0]; s-=st.tout; return [w*T+(v+w)*st.tout+R*Math.sin(k*s)+w*s,R*(1+Math.cos(k*s)),k*s]; };
    st.path=[]; for(let i=0;i<=120;i++) st.path.push(st.pos(st.per*Math.min(i/120,0.99999))); const X=st.path.map(p=>p[0]); st.x0=Math.min(...X); st.x1=Math.max(...X); },
  scene(g,r,st,C){ const sc=Math.min(r.w*0.86/(st.x1-st.x0),r.h*0.5/(2*st.R)), ox=r.x+r.w*0.5-(st.x0+st.x1)/2*sc, oy=r.y+r.h*0.5+st.R*sc, M=p=>[ox+p[0]*sc,oy-p[1]*sc];
    lline(g,st.path.map(M).concat([M(st.path[0])]),C.hyd,2); const p=st.pos(((st.t*0.09)%1)*st.per), q=M(p); mofTop(g,q[0],q[1],Math.min(40,Math.max(18,st.R*sc*0.9)),p[2],C);
    const F=M([0,0]), mx=(M([(st.tas-st.w)/60,0])[0]+F[0])/2, yt=oy-2*st.R*sc; ldot(g,F[0],F[1],5,C.power); ltx(g,"نقطة الانتظار",clamp(F[0],r.x+36,r.x+r.w-36),oy+17,{c:C.power,s:10,rtl:true}); ltx(g,"الداخلية: 1 دقيقة",r.x+r.w*0.5,oy-13,{s:10,rtl:true}); ltx(g,"الخارجية: "+nf(st.tout,0)+" ثانية",r.x+r.w*0.5,yt+14,{s:10,rtl:true});
    if(Math.abs(st.w)>0.5){ const s=Math.sign(st.w), ax=r.x+r.w*0.16; larrow(g,ax-s*20,r.y+r.h*0.07,ax+s*20,r.y+r.h*0.07,C.power,2.5,8); ltx(g,"الريح",ax,r.y+r.h*0.07+14,{c:C.power,s:10,rtl:true}); } },
  plot(st){ return {x:[60,150],y:[0,1.2],xt:[60,90,120],yt:[0,0.5,1],xl:"TAS kt",yl:"R NM",curves:[{f:v=>{ const V=v/KT, b=Math.min(st.bmax,Math.atan(V*3*D2R/G0)/D2R); return V*V/(G0*Math.tan(b*D2R))/1852; },c:"hyd"}],dots:[{x:st.tas,y:st.R}]}; },
  ro(st){ return [["الميل المستخدم",nf(st.bank,1)+"°"],["معدل الدوران",nf(st.rate,2)+"°/s"],["نصف القطر",nf(st.R,2)+" NM"],["زمن الساق الخارجية (من نهاية الدوران)",nf(st.tout,0)+" s"],["بالمعادلة المختصرة (بلا ريح الدوران)",nf(st.tsim,0)+" s"]]; },
  eq:["ميل الدوران القياسي = tan⁻¹(V·ω/g) ، ω = 3°/s","R = V² / (g tan φ)","t_out = 60 (TAS − 3W) / (TAS + W)   [s , 3°/s]","t_short = 60 (TAS − W) / (TAS + W)   [s]"],
  note:["بالمعادلات: W الريح الأمامية على الساق الداخلية، وt_out زمن الساق الخارجية، وt_short نفس الزمن بالمعادلة المختصرة.","المعادلة المختصرة تهمل الريح أثناء الدوران. كل نصف دورة ياخذ دقيقة، وريح 15 عقدة تدفع الطائرة بيها ربع ميل بحري. بسرعة 90 عقدة يطلع الزمن بهذا الحساب 26 ثانية، والمختصرة تعطي 43. والـ26 محسوبة من نهاية الدوران: إذا بدأت التوقيت بمحاذاة نقطة الانتظار، مثل ما يقول دليل الطيارين الأمريكي AIM، يصير حوالي 35 ثانية.","بالتطبيق يطير الطيار أول ساق خارجية دقيقة واحدة، ويقيس الداخلية، ثم يعدّل الخارجية بالدورة التالية.","فوق 14,000 قدم تكون الساق دقيقة ونصفاً، لكن سقف خدمة السيسنا 172S هو 14,000 قدم، فتبقى ساقها دقيقة. والسرعة القصوى للانتظار (200 عقدة مؤشرة حتى 6,000 قدم) أعلى من كل سرعات السيسنا.","دليل السيسنا ما يحدد سرعة للانتظار، و90 عقدة هنا مثال. وبهذه السرعات ما يحتاج الدوران ميل 25° أبداً: أكثر شي حوالي 21° بسرعة 140 عقدة. وإذا صغّرت «أقصى ميل» تحت الميل المطلوب يصير الدوران أبطأ من 3° بالثانية."],
  quiz:[{q:"طائرة سريعة (250 عقدة مثلاً) لا تستطيع بنمط الانتظار الدوران بمعدل 3°/s لأن:",o:["الميل المطلوب أكبر من 25°","المحرك ضعيف","الريح قوية"],a:0,why:"tan φ = Vω/g يزيد مع V: 250 عقدة تحتاج حوالي 34°، والسيسنا بـ90 عقدة تحتاج 14° فقط."},
        {q:"مع ريح أمامية على الساق الداخلية، الخارجية تكون:",o:["أطول زمناً","أقصر زمناً","دقيقة دائماً"],a:1,why:"الريح تساعدها في الخارجية فتقطع المسافة أسرع."}],
  show:{ar:"اعرض شاشات القمرة على الطائرة",c7:["g1000_displays_gi275"]},
  ref:"الموضوع المقابل: الطيران المنحني والملاحة (Turning Flight, Holding)."
});
/* the buttons, full throttle, flaps up, 2550 lb: sea level 730 ft/min at 74 KIAS (perf.time_to_climb), 73 kt true; 4000 ft and 40 °C 495 ft/min at 73 KIAS (perf.max_roc_table),
   72.4 KCAS (asi.cal_flaps0) = 81 kt true at the density ratio 0.795; 10,000 ft 315 ft/min at 72 KIAS (perf.time_to_climb), 71.6 KCAS = 83 kt true.
   The standard departure needs 200 ft per NM (3.3 %), more where the procedure says so: AIM 5-2-9 */
LK("mof",{
  ar:"ميل الصعود وتجاوز العوائق", en:"Climb gradient and obstacle clearance",
  alt:"مقطع جانبي لمسار صعود السيسنا بعد الإقلاع وتلة على مسافة، والمسار أخضر إذا تجاوزها وأحمر إذا لم يتجاوزها، ومنحنى معدل الصعود المطلوب مع السرعة الأرضية",
  intro:["معدل الصعود (قدم في الدقيقة) لا يكفي وحده لتجاوز العوائق؛ المهم «الميل»: كم ترتفع الطائرة لكل مسافة أفقية. نفس المعدل مع سرعة أرضية أكبر يعطي ميلاً أصغر. السيسنا 172S عند سطح البحر تصعد 730 قدماً بالدقيقة بسرعة حقيقية 73 عقدة، يعني 600 قدم لكل ميل بحري، وميلها حوالي 10%.",
         "إجراءات المغادرة الآلية تفترض ميلاً لا يقل عن 200 قدم لكل ميل بحري (حوالي 3.3%)، وتطلب أكثر إذا كان قدامها جبل. على الطيار أن يحسب معدل الصعود المطلوب من سرعته الأرضية، وتزيد الحاجة مع الريح الخلفية."],
  ctl:[{k:"roc",ar:"معدل الصعود",min:100,max:900,step:5,v:730,f:v=>nf(v,0)+" ft/min"},{k:"gs",ar:"السرعة الأرضية",min:50,max:120,step:1,v:73,f:v=>nf(v,0)+" kt"},{k:"oh",ar:"ارتفاع العائق",min:100,max:2000,step:50,v:1000,f:v=>nf(v,0)+" ft"},{k:"od",ar:"بُعد العائق",min:1,max:10,step:0.1,v:2.5,f:v=>nf(v,1)+" NM"}],
  pre:[{ar:"عند سطح البحر بأقصى وزن",set:{roc:730,gs:73,oh:1000,od:2.5}},{ar:"على 4,000 قدم بيوم حار (40 °C)",set:{roc:495,gs:81,oh:1000,od:2.5}},{ar:"على 10,000 قدم",set:{roc:315,gs:83,oh:1000,od:2.5}},{ar:"سطح البحر وريح خلفية 10 عقد",set:{roc:730,gs:83,oh:1000,od:2.5}}],
  calc(st){ st.grad=st.roc/(st.gs*101.27); st.ftnm=st.roc/st.gs*60; st.req=st.oh/(st.od*6076); st.rocreq=st.req*st.gs*101.27; st.hat=st.grad*st.od*6076; st.ok=st.hat>=st.oh; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.04, y0=r.y+r.h*0.92, L=r.w*0.92, D=Math.max(st.od*1.4,3), H=Math.max(st.oh*1.35,st.grad*D*6076*1.12,800), X=d=>x0+d/D*L, Y=h=>y0-h/H*r.h*0.74, hw=D*0.17;
    g.fillStyle=mixC(C.panel,C.struct,0.5); g.beginPath(); g.moveTo(X(st.od-hw),y0); g.lineTo(X(st.od),Y(st.oh)); g.lineTo(X(st.od+hw),y0); g.closePath(); g.fill(); lline(g,[[x0,y0],[x0+L,y0]],C.ink,2);
    lline(g,[[X(0),y0],[X(D),Y(st.grad*D*6076)]],st.ok?C.ctrl:C.power,2.5); const f=0.12+0.76*((st.t*0.1)%1), sl=Math.atan2(y0-Y(st.grad*D*6076),L)/D2R; lplane(g,X(D*f),Y(st.grad*D*f*6076)-r.w*0.02,Math.min(r.w*0.24,110),Math.min(14,sl*0.4),C,{flip:true,c7:1});
    ltx(g,"العائق "+nf(st.oh,0)+" ft",clamp(X(st.od),r.x+42,r.x+r.w-42),y0+11,{s:10,rtl:true}); ltx(g,st.ok?"يتجاوز العائق بـ "+nf(st.hat-st.oh,0)+" ft":"لا يتجاوز العائق!",r.x+r.w*0.5,r.y+10,{s:12,w:600,c:st.ok?C.ctrl:C.power,rtl:true}); },
  plot(st){ return {x:[50,120],y:[0,Math.max(1000,st.rocreq*1.25)],xt:[50,75,100],xl:"GS kt",yl:"ft/min المطلوب",curves:[{f:v=>st.req*v*101.27,c:"power"}],dots:[{x:st.gs,y:st.roc,c:st.ok?"ctrl":"power",t:"الحالي"}]}; },
  ro(st){ return [["الميل الحالي",nf(st.grad*100,2)+"%"],["قدم لكل ميل بحري",nf(st.ftnm,0)+" ft/NM"],["الميل المطلوب للعائق",nf(st.req*100,2)+"%"],["معدل الصعود المطلوب",nf(st.rocreq,0)+" ft/min"]]; },
  eq:["الميل = ROC / (GS × 101.3)","قدم لكل NM = ROC × 60 / GS","ROC المطلوب = الميل × GS × 101.3"],
  note:["معدلات الصعود بالأزرار من جداول دليل السيسنا 172S بوزن 2,550 رطلاً والقلابات مرفوعة والخانق مفتوح بالكامل. لاحظ أن الارتفاع والحر يضربان مرتين: معدل الصعود يقل، والسرعة الحقيقية تزيد لنفس السرعة المؤشرة، فيقل الميل من الجهتين.","على 10,000 قدم يبقى حوالي 230 قدماً لكل ميل بحري، قريب من حد الـ200.","إذا كان العائق قريباً يصعد الطيار أولاً بسرعة أحسن زاوية (V_x)، وهي 62 عقدة مؤشرة عند سطح البحر: تعطي أكبر ارتفاع لكل ميل. وبعد العائق ينتقل إلى أحسن معدل (V_y)، وهي 74 عقدة: تعطي أكبر ارتفاع لكل دقيقة.","في الإجراءات الحقيقية يضاف هامش فوق العائق، ويحسب الميل من نهاية المدرج.","الحساب هنا لميل ثابت، والصعود الحقيقي يتغير مع السرعة والارتفاع."],
  quiz:[{q:"نفس معدل الصعود مع ريح خلفية قوية يجعل الميل:",o:["أكبر","أصغر","كما هو"],a:1,why:"السرعة الأرضية أكبر فتقطع مسافة أكبر لنفس الارتفاع."},
        {q:"ميل 5% بسرعة أرضية 75 kt يحتاج معدل صعود حوالي:",o:["190 ft/min","380 ft/min","760 ft/min"],a:1,why:"0.05 × 75 × 101 ≈ 380."}],
  ref:"الموضوع المقابل: الصعود والإجراءات بعد الإقلاع (Climb Gradient)."
});
/* fuel over the ground, 6000 ft on a standard day. The power comes from the drag of LCS and a propeller efficiency of 0.80 (within 2 points of the percentages of the cruise
   table, perf.cruise_table); the fuel flow is a straight line through all 18 rows of that table: 1.5 + 11.6·P/P0 gal/h, within 0.15 gal/h from 42 to 77 % of the power.
   So the lab is fitted to the table. The manual prints no best-range speed. The example of the first note is the table alone: 6000 ft, 94 kt 6.7, 101 kt 7.4, 119 kt 9.9 gal/h */
const MOFG={ft:6000,a:1.5,b:11.6};
LK("mof",{
  ar:"الريح الأمامية وسرعة أفضل مدى", en:"Headwind and best-range speed",
  alt:"السيسنا تطير ضد ريح أمامية، ومنحنى الوقود لكل 100 ميل بحري على الأرض مع السرعة بدون ريح ومع الريح، وأفضل سرعة تزيد مع الريح الأمامية",
  intro:["ما يهم الطيار هو الوقود لكل ميل على الأرض، لا في الهواء. في الريح الأمامية تقل السرعة الأرضية، فتبقى الطائرة وقتاً أطول في الهواء وتصرف وقوداً أكثر، ولهذا يستحق الطيران أسرع قليلاً.",
         "في الريح الخلفية العكس: يمكن الإبطاء قليلاً لأن الريح تحمل الطائرة. التوفير من تغيير السرعة صغير عادة، لكن تأثير الريح على الوقود كبير، لذلك احسب وقود رحلتك على السرعة الأرضية المتوقعة."],
  ctl:[{k:"w",ar:"ريح أمامية (سالب = خلفية)",min:-40,max:50,step:5,v:30,f:v=>nf(v,0)+" kt"},{k:"m",ar:"كتلة الطائرة",min:850,max:1157,step:1,v:1157,f:v=>nf(v,0)+" kg"}],
  pre:[{ar:"بلا ريح",set:{w:0,m:1157}},{ar:"ريح أمامية 30 عقدة",set:{w:30,m:1157}},{ar:"ريح خلفية 30 عقدة",set:{w:-30,m:1157}},{ar:"نفس الريح الأمامية وطائرة أخف",set:{w:30,m:950}}],
  calc(st){ const rho=isa(MOFG.ft*0.3048).rho, W=st.m*G0;
    st.pw=v=>{ const V=v/KT, q=0.5*rho*V*V, CL=W/(q*LCS.S); return q*LCS.S*(LCS.cd0+MOF.k*CL*CL)*V/LCS.eta/LCS.P0; };   /* part of the 180 hp at v knots true */
    st.fpk=(v,w)=>v-w>5?(MOFG.a+MOFG.b*st.pw(v))/(v-w)*100:NaN;   /* gallons for 100 NM over the ground */
    const best=w=>{ let bv=1e9,bV=0; for(let v=60;v<=125;v+=0.25){ const f=st.fpk(v,w); if(f<bv){ bv=f; bV=v; } } return [bV,bv]; };
    [st.V0,st.f0]=best(0); [st.Vw,st.fw]=best(st.w); st.fslow=st.fpk(st.V0,st.w); st.save=(st.fslow-st.fw)/st.fslow*100; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.42;   /* the nose points to the left, so a headwind blows to the right */
    for(let i=0;i<8;i++){ const y=r.y+r.h*(0.05+0.1*i), s=Math.sign(st.w)||1, f=((st.t*0.4+i*0.37)%1+1)%1, L=8+Math.abs(st.w)*0.4, x=r.x+(s>0?f:1-f)*(r.w-L-4)+(s>0?0:L)+2; if(Math.abs(st.w)>2) larrow(g,x,y,x+s*L,y,mixC(C.power,C.panel,0.4),1.5,5); }
    lplane(g,cx,cy,Math.min(r.w*0.8,300),0,C,{c7:1});
    ltx(g,"أفضل سرعة: "+nf(st.Vw,0)+" kt TAS",cx,r.y+r.h*0.86,{s:13,w:600,rtl:true,c:C.ctrl}); ltx(g,"بدون ريح: "+nf(st.V0,0)+" kt",cx,r.y+r.h*0.95,{s:11,c:C.muted,rtl:true}); },
  plot(st){ return {x:[60,125],y:[0,Math.ceil(Math.max(st.fw,st.f0)*1.9/5)*5],xt:[60,80,100,120],xl:"TAS kt",yl:"gal / 100 NM",curves:[{f:v=>st.fpk(v,0),c:"muted",dash:[4,3]},{f:v=>st.fpk(v,st.w),c:"hyd"}],dots:[{x:st.V0,y:st.f0,c:"muted",r:4},{x:st.Vw,y:st.fw,c:"ctrl",t:"الأفضل"}],leg:[{c:"hyd",t:"مع الريح"},{c:"muted",t:"بدون",dash:[4,3]}]}; },
  ro(st){ return [["أفضل TAS بدون ريح",nf(st.V0,0)+" kt"],["أفضل TAS مع الريح",nf(st.Vw,0)+" kt"],["الوقود لكل 100 ميل بحري على الأرض",nf(st.fw,1)+" gal"],["القدرة بهذه السرعة (تقريباً)",nf(st.pw(st.Vw)*100,0)+"%"],["التوفير مقارنة بسرعة بلا ريح",nf(Math.max(0,st.save),1)+"%"]]; },
  eq:["الوقود لكل ميل على الأرض = FF / (V − V_w)","FF ≈ 1.5 + 11.6 · P/P₀   (gal/h)","P = D(V) · V / η","أفضل سرعة: أقل قيمة لـ FF / (V − V_w)"],
  note:["مثال من جدول التطواف بدليل السيسنا 172S على 6,000 قدم. بلا ريح تصرف 7.1 غالون لكل 100 ميل بحري بسرعة 94 عقدة، و8.3 بسرعة 119. وضد ريح 30 عقدة تصير 101 عقدة هي الأوفر من هذه الثلاث: 10.4 غالون، مقابل 10.5 بسرعة 94 و11.1 بسرعة 119.","المختبر تقدير على 6,000 قدم بجو قياسي: حسبنا القدرة من سحب الطائرة، وضبطنا صرف الوقود على نفس جدول التطواف. الدليل ما يذكر سرعة لأفضل مدى. وتحت 42% من القدرة ما بالجدول أرقام للجو القياسي، فالمختبر يمدّ الخط.","الريح أهم من السرعة: ضد 30 عقدة يزيد الوقود لنفس المسافة حوالي 45% حتى لو طرت بأفضل سرعة. احسب هذا قبل الرحلة واترك احتياطاً.","الأسرع يوصل أبكر أيضاً، فقد يختار الطيار سرعة أعلى قليلاً من سرعة أفضل مدى ويصرف وقوداً أكثر قليلاً."],
  quiz:[{q:"في ريح أمامية قوية، أفضل سرعة للمدى:",o:["تزيد","تقل","لا تتغير"],a:0,why:"البقاء في الريح أطول مكلف، فالأسرع أفضل."},
        {q:"لماذا يقل التوفير عندما تكون الريح خفيفة؟",o:["لأن المنحنى مسطح قرب أفضل سرعة","لأن المحرك يتغير","لأن الوزن يقل"],a:0,why:"قرب أفضل سرعة يتغير الاستهلاك ببطء."}],
  show:{ar:"اعرض المحرك على الطائرة",c7:["engine_io360"]},
  ref:"الموضوع المقابل: المدى وأثر الرياح (Range in Wind)."
});
