/* ---------- Book 14: Maintenance Engineering and Reliability (1/3): fasteners, joints, corrosion, fatigue, inspection ---------- */
/* gamma function (Lanczos), used by the Weibull lessons */
function mnGam(z){ if(z<0.5) return Math.PI/(Math.sin(Math.PI*z)*mnGam(1-z)); z-=1; const g=7, c=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7]; let x=c[0]; for(let i=1;i<g+2;i++) x+=c[i]/(z+i); const t=z+g+0.5; return Math.sqrt(2*Math.PI)*Math.pow(t,z+0.5)*Math.exp(-t)*x; }
/* small helpers of this book's drawings: powers of ten for a log axis, and a left-to-right run kept whole inside an Arabic label */
const mnP10=v=>{ const e=Math.round(Math.log10(v)); return e===0?"1":e===1?"10":"10"+String(e).split("").map(c=>"⁰¹²³⁴⁵⁶⁷⁸⁹"[c]||"⁻").join(""); };
/* The Cessna in this book. The general practice comes from FAA AC 43.13-1B (content/sources.json, AC43.13): torque 7-40 (calibrate the wrench once a
   year, add the friction drag, correct the setting for an adapter that changes the length), rivet edge distance 4-57c (match the original; 2 D and a
   spacing of 3 D at least for a single row), cadmium plate 6-194, eddy current 5-27 to 5-31, ultrasonic 5-89 to 5-93, penetrant 5-60, aluminium
   propellers 8-93b. No torque, thickness, bolt size, load, stress or inspection setting of the aircraft is known here: those on the sliders are examples */
/* ---- 1 ---- */
LK("mnt",{
  ar:"مفتاح العزم مع وصلة التمديد", en:"Torque wrench with an extension",
  alt:"مفتاح عزم بوصلة تمديد على مسمار من مسامير المروحة، وسهم القوة والذراع الفعلي، ومنحنى زيادة العزم مع طول الوصلة لثلاث زوايا",
  intro:["مسامير المروحة في السيسنا تُشدّ بمفتاح عزم. المفتاح معايَر على طوله L، أي أنه يقرأ T = F · L حيث F قوة يدك على المقبض. إذا ركّبت وصلة طولها E على استقامة المفتاح صار الذراع الفعلي L + E، فيصل إلى المسمار عزم أكبر مما تقرأ: T_فعلي = T_قراءة (L + E)/L.",
         "للوصول إلى العزم المطلوب اضبط المفتاح على T_ضبط = T_هدف · L / (L + E cos θ)، حيث θ زاوية الوصلة مع محور المفتاح. بلا هذا التصحيح يُشدّ المسمار أكثر من اللازم، وقد تتلف أسنانه أو ينكسر. لذلك يطلب المرجع العام للصيانة AC 43.13-1B تعديل الضبط كلما غيّرت القطعة المضافة طول المفتاح."],
  ctl:[{k:"Tt",ar:"العزم المطلوب (رقم للتدريب)",min:5,max:100,step:1,v:40,f:v=>nf(v,0)+" N·m"},{k:"L",ar:"طول المفتاح",min:150,max:600,step:10,v:300,f:v=>nf(v,0)+" mm"},{k:"E",ar:"طول الوصلة",min:0,max:200,step:5,v:100,f:v=>nf(v,0)+" mm"},{k:"th",ar:"زاوية الوصلة",min:0,max:90,step:1,v:0,f:v=>nf(v,0)+"°"}],
  pre:[{ar:"وصلة على استقامة",set:{th:0,E:100}},{ar:"وصلة عمودية",set:{th:90,E:100}}],
  calc(st){ const c=Math.cos(st.th*D2R); st.Ts=st.Tt*st.L/(st.L+st.E*c); st.err=st.E*c/st.L*100; st.Ta=st.Tt*(st.L+st.E*c)/st.L; st.ef=(e,th)=>e*Math.cos(th*D2R)/st.L*100; },
  scene(g,r,st,C){ const bx=r.x+r.w*0.74, by=r.y+r.h*0.48, s=Math.min(r.w*0.66/(st.L+st.E),0.7), a=st.th*D2R, ex=bx-st.E*s*Math.cos(a), ey=by+st.E*s*Math.sin(a), x0=ex-st.L*s, R=Math.min(r.w*0.13,r.h*0.12), cx=bx+R*0.62;
    /* the propeller hub from the front, two blades, the wrench on one of its bolts */
    g.strokeStyle=C.muted; g.lineWidth=1.2; g.fillStyle=mixC(C.panel,C.struct,0.35); [-1,1].forEach(d=>{ g.beginPath(); g.moveTo(cx-R*0.5,by+d*R*0.8); g.quadraticCurveTo(cx-R*0.75,by+d*R*2,cx-R*0.35,by+d*r.h*0.33); g.lineTo(cx+R*0.35,by+d*r.h*0.33); g.quadraticCurveTo(cx+R*0.75,by+d*R*2,cx+R*0.5,by+d*R*0.8); g.closePath(); g.fill(); g.stroke(); });
    g.fillStyle=mixC(C.panel,C.struct,0.6); g.beginPath(); g.arc(cx,by,R,0,Math.PI*2); g.fill(); g.stroke(); for(let i=1;i<6;i++) ldot(g,cx-Math.cos(i*Math.PI/3)*R*0.62,by-Math.sin(i*Math.PI/3)*R*0.62,R*0.13,C.muted);
    g.strokeStyle=C.ink; g.lineWidth=1.3; g.fillStyle=mixC(C.panel,C.struct,0.75); g.fillRect(x0,ey-6,st.L*s,12); g.strokeRect(x0,ey-6,st.L*s,12); g.fillStyle=mixC(C.panel,C.ink,0.35); g.fillRect(x0,ey-8,Math.min(26,st.L*s*0.4),16); g.strokeRect(x0,ey-8,Math.min(26,st.L*s*0.4),16);
    g.fillStyle=mixC(C.panel,C.hyd,0.7); g.save(); g.translate(ex,ey); g.rotate(-a); g.fillRect(0,-5,st.E*s,10); g.strokeRect(0,-5,st.E*s,10); g.restore();
    g.fillStyle=mixC(C.panel,C.ink,0.6); g.beginPath(); for(let i=0;i<6;i++) g.lineTo(bx+Math.cos(i*Math.PI/3)*R*0.36,by+Math.sin(i*Math.PI/3)*R*0.36); g.closePath(); g.fill(); g.stroke();
    larrow(g,x0+9,ey-36,x0+9,ey-10,C.power,2.6,9); ltx(g,"F",x0+20,ey-27,{s:12,w:700,m:true,c:C.power}); const yd=by-r.h*0.2; lline(g,[[x0,yd],[bx,yd]],C.muted,1.2); lline(g,[[x0,yd-4],[x0,yd+4]],C.muted,1.2); lline(g,[[bx,yd-4],[bx,yd+4]],C.muted,1.2); ltx(g,"L + E cosθ = "+nf(st.L+st.E*Math.cos(a),0)+" mm",Math.max((x0+bx)/2,r.x+59),yd-11,{s:10,m:true,bg:C.panel});
    ltx(g,"اضبط المفتاح على "+nf(st.Ts,1)+" N·m",r.x+r.w*0.5,r.y+r.h*0.06,{s:14,w:700,rtl:true,c:C.hyd}); const c=st.err>10?C.power:C.muted; ltx(g,"بلا تصحيح: "+nf(st.Ta,1)+" N·m",r.x+r.w*0.5,r.y+r.h*0.88,{s:12,w:600,rtl:true,c}); ltx(g,"زيادة "+nf(st.err,0)+" %",r.x+r.w*0.5,r.y+r.h*0.96,{s:12,w:600,rtl:true,c}); },
  plot(st){ return {x:[0,215],xt:[0,100,200],y:[0,Math.max(10,st.ef(200,0))*1.08],xl:"طول الوصلة mm",yl:"زيادة العزم %",curves:[{f:e=>st.ef(e,0),c:"power"},{f:e=>st.ef(e,45),c:"ctrl"},{f:e=>st.ef(e,90),c:"hyd"}],leg:[{c:"power",t:"0°"},{c:"ctrl",t:"45°"},{c:"hyd",t:"90°"}],dots:[{x:st.E,y:st.err,c:"power"}]}; },
  ro(st){ return [["العزم المطلوب",nf(st.Tt,1)+" N·m"],["الضبط الصحيح",nf(st.Ts,1)+" N·m"],["الذراع الفعلي",nf(st.L+st.E*Math.cos(st.th*D2R),0)+" mm"],["الزيادة لو لم نصحح",nf(st.err,1)+" %"]]; },
  eq:["T_فعلي = F (L + E cos θ)","T_ضبط = T_هدف · L / (L + E cos θ)","الخطأ = E cos θ / L"],
  note:["أرقام الدرس كلها للتدريب، وليست لمسمار محدد في السيسنا. العزم المطلوب وطريقة الشدّ يؤخذان من دليل صيانة الطائرة.","قِس L من مكان يدك على المقبض إلى مركز رأس المفتاح. والوصلة العمودية (90°) لا تغيّر العزم لأن cos 90° = 0.","من نفس المرجع العام: عايِر المفتاح مرة في السنة على الأقل، وبعد كل سقوط. وإذا كانت الصامولة تقاوم الدوران قبل أن تلامس السطح فأضف عزم الاحتكاك هذا إلى العزم المطلوب."],
  quiz:[{q:"وصلة تمديد على استقامة المفتاح بدون تصحيح تجعل العزم الفعلي:",o:["أكبر من القراءة","أقل","نفسه"],a:0,why:"الذراع أطول."},
        {q:"وصلة بزاوية 90° على المفتاح:",o:["لا تغيّر العزم","تضاعفه","تنصّفه"],a:0,why:"cos 90° = 0."}],
  show:{ar:"اعرض المروحة على الطائرة",c7:["propeller"]},
  ref:"الموضوع: أدوات ربط البراغي والعزم (Torque Tools)."
});
/* ---- 2 ---- */
LK("mnt",{
  ar:"المسمار تحت القص: الأضرار بالقص والضغط", en:"Bolt shear versus bearing failure",
  alt:"مسمار يربط طرف دعامة الجناح بوصلتها، مع مستويات القص وسهمي الشد، ومنحنى سعة القص وسعة الضغط مع قطر المسمار",
  intro:["طرف دعامة الجناح في السيسنا مثبت بمسمار يمر في وصلة، وفي الطيران تُشدّ الدعامة فيحمل المسمار. قد تفشل الوصلة بقص المسمار نفسه، أو بسحق جدار الثقب (ضغط الحمل bearing)، أو بانخلاع حافة الثقب. سعة القص P_s = n · τ · (π d²/4) حيث n عدد مستويات القص: 1 إذا تراكبت قطعتان، و2 إذا دخلت قطعة بين قطعتين. وسعة الضغط P_b = σ_b · d · t حيث t سماكة القطعة التي يضغط عليها المسمار (الوسطى في القص المزدوج).",
         "السعة الفعلية هي الأقل بينهما. زيادة القطر ترفع القص بمربع القطر، وترفع الضغط بنسبة القطر نفسها، فعند قطر كبير يصبح الضغط هو الحاكم. والقص المزدوج يضاعف سعة القص ولا يغيّر سعة الضغط، لذلك يفيد عندما يكون المسمار هو الحلقة الأضعف. جرّب «قص مفرد» ثم «قص مزدوج»: المسمار نفسه والحمل نفسه."],
  ctl:[{k:"d",ar:"قطر المسمار",min:4,max:14,step:0.5,v:6,f:v=>nf(v,1)+" mm"},{k:"tk",ar:"سماكة القطعة",min:1,max:8,step:0.25,v:3,f:v=>nf(v,2)+" mm"},{k:"tau",ar:"مقاومة القص المسموحة",min:150,max:500,step:10,v:300,f:v=>nf(v,0)+" MPa"},{k:"sb",ar:"مقاومة الضغط المسموحة",min:300,max:900,step:10,v:600,f:v=>nf(v,0)+" MPa"},{k:"n",ar:"عدد مستويات القص",min:1,max:2,step:1,v:2,f:v=>nf(v,0)},{k:"P",ar:"الحمل",min:0,max:40,step:1,v:9,f:v=>nf(v,0)+" kN"}],
  pre:[{ar:"قص مفرد",set:{n:1}},{ar:"قص مزدوج",set:{n:2}},{ar:"قطعة سميكة",set:{n:2,tk:6}}],
  calc(st){ st.cs=d=>st.n*st.tau*Math.PI*d*d/4/1000; st.cb=d=>st.sb*d*st.tk/1000; st.Ps=st.cs(st.d); st.Pb=st.cb(st.d); st.Pm=Math.min(st.Ps,st.Pb); st.mode=st.Ps<st.Pb?"قص المسمار":"سحق الثقب"; st.mg=st.Pm-st.P; st.ok=st.mg>=0; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, y=r.y+r.h*0.47, w=r.w*0.62, th=clamp(st.tk*5,8,32), ea=Math.max(7,th*0.6), d=clamp(st.d*2.2,9,30), two=st.n===2, up=two?y-th/2-1:y-1, dn=two?y+th/2+1:y+1, box=(x,yy,ww,h,c)=>{ g.fillStyle=c; g.fillRect(x,yy,ww,h); g.strokeRect(x,yy,ww,h); }, F=mixC(C.panel,C.struct,0.6), B=mixC(C.panel,C.struct,0.35);
    g.strokeStyle=C.ink; g.lineWidth=1.3; const xl=cx-w/2, xr=cx+w/2, lap=w*0.26, yb=two?y:y+1+th/2;
    if(two){ box(xl,up-ea,w/2+lap,ea,B); box(xl,dn,w/2+lap,ea,B); box(cx-lap,y-th/2,w/2+lap,th,F); } else { box(xl,up-th,w/2+lap,th,B); box(cx-lap,dn,w/2+lap,th,F); }
    const t0=two?up-ea:up-th, t1=two?dn+ea:dn+th; g.fillStyle=mixC(C.panel,C.hyd,0.7); g.fillRect(cx-d/2,t0,d,t1-t0); g.strokeRect(cx-d/2,t0,d,t1-t0); box(cx-d*0.85,t0-7,d*1.7,7,mixC(C.panel,C.hyd,0.5)); box(cx-d*0.85,t1,d*1.7,8,mixC(C.panel,C.hyd,0.5));
    (two?[up,dn]:[y]).forEach(v=>lline(g,[[cx-d/2-7,v],[cx+d/2+7,v]],C.power,2.4,[4,3]));
    const yl=two?y:up-th/2; larrow(g,xl-2,yl,xl-30,yl,C.power,2.6,9); larrow(g,xr+2,yb,xr+30,yb,C.power,2.6,9); ltx(g,nf(st.P,0)+" kN",xr+4,yb-20,{s:11,m:true,c:C.power,a:"left"});
    ltx(g,"وصلة الجسم",xl+w*0.12,t0-15,{s:10,rtl:true,c:C.muted}); ltx(g,"طرف الدعامة",xr-w*0.08,t1+17,{s:10,rtl:true,c:C.muted});
    ltx(g,"سعة القص "+nf(st.Ps,1)+" kN",r.x+r.w*0.5,r.y+r.h*0.05,{s:13,w:600,rtl:true,c:C.power}); ltx(g,"سعة الضغط "+nf(st.Pb,1)+" kN",r.x+r.w*0.5,r.y+r.h*0.13,{s:13,w:600,rtl:true,c:C.hyd});
    ltx(g,"الأضعف: "+st.mode,r.x+r.w*0.5,r.y+r.h*0.87,{s:13,w:700,rtl:true}); ltx(g,st.ok?"هامش "+nf(st.mg,1)+" kN":"نقص "+nf(-st.mg,1)+" kN",r.x+r.w*0.5,r.y+r.h*0.955,{s:13,w:700,rtl:true,c:st.ok?C.hyd:C.power}); },
  plot(st){ return {x:[4,14.6],xt:[5,10,14],y:[0,Math.max(st.cs(14),st.cb(14),st.P)*1.08],xl:"قطر المسمار mm",yl:"السعة kN",curves:[{f:st.cs,c:"power"},{f:st.cb,c:"hyd"}],leg:[{c:"power",t:"قص"},{c:"hyd",t:"ضغط الثقب"},{c:"muted",t:"الحمل",dash:[4,4]}],hl:[{y:st.P,c:"muted"}],dots:[{x:st.d,y:st.Pm,c:st.ok?"hyd":"power"}]}; },
  ro(st){ return [["سعة القص",nf(st.Ps,1)+" kN"],["سعة الضغط",nf(st.Pb,1)+" kN"],["الأضعف",st.mode],["الهامش",nf(st.mg,1)+" kN"]]; },
  eq:["P_قص = n τ π d² / 4","P_ضغط = σ_b d t","السعة = min(P_قص ، P_ضغط)"],
  /* 43 kN: 2,550 lb x 0.4536 x 9.807 x 3.8 = 43,100 N (weight.max_takeoff_landing, load.normal_pos_flaps_up); the tail load is left out */
  note:["القطر والسماكة والمقاومة والحمل أرقام للتدريب، وبلا معامل أمان. للمقياس فقط: عند الوزن الأقصى 2,550 رطلاً وحد الحمل 3.8 g (الفئة العادية والقلابات مرفوعة) يحمل جناحا السيسنا معاً نحو 43 kN. أما حصة الدعامة من هذا الحمل فليست في مراجعنا.","المسمار يُختار بنوعه وطوله من وثائق صانع الطائرة، ولا يُبدَّل بمسمار يشبهه."],
  quiz:[{q:"زيادة قطر المسمار مع ثبات السماكة ترفع:",o:["القص بسرعة أكبر من الضغط","الضغط فقط","لا شيء"],a:0,why:"القص ∝ d² والضغط ∝ d."},
        {q:"تحويل القص المفرد إلى مزدوج:",o:["يضاعف سعة القص فقط","يضاعف الضغط","يضاعف الاثنين"],a:0,why:"n تدخل في القص فقط."}],
  show:{ar:"اعرض دعامة الجناح على الطائرة",c7:["wing_strut"]},
  ref:"الموضوع: وصلات المسامير (Bolted Joint Analysis)."
});
/* ---- 3 ---- */
LK("mnt",{
  ar:"مسافة الحافة: لماذا قاعدة 2 أضعاف القطر؟", en:"Edge distance and tear-out",
  alt:"ثقب برشام بقرب حافة صفيحة، مع خطي القص نحو الحافة وسهم الحمل، ومنحنى سعة الانخلاع وسعة الضغط مع النسبة e/D",
  intro:["قشرة جناح السيسنا صفائح رقيقة من سبائك الألمنيوم مثبتة بصفوف من البراشيم. إذا كان ثقب البرشام قريباً من حافة الصفيحة فقد تنخلع القطعة التي بين الثقب والحافة، بقصها على خطين متوازيين: P_حافة = 2 (e − D/2) t τ_u. وسعة الضغط على جدار الثقب P_ضغط = σ_br D t. والأصغر بينهما هو الذي يحكم.",
         "نعبّر عن القرب من الحافة بالنسبة e/D، وعندما تصغر تنخفض السعة بسرعة. المرجع العام للصيانة AC 43.13-1B يطلب أولاً أن تطابق مسافات البنية الأصلية. وإذا كان في متانة البنية الأصلية شك فهو يعطي حداً أدنى لصف واحد من البراشيم: مسافة الحافة ضعفا القطر، والتباعد بين البراشيم ثلاثة أضعافه. بهذا يحكم الضغط ولا تنخلع الحافة."],
  ctl:[{k:"D",ar:"قطر الثقب",min:2.4,max:8,step:0.8,v:3.2,f:v=>nf(v,1)+" mm"},{k:"tk",ar:"سماكة الصفيحة",min:0.4,max:3,step:0.1,v:0.8,f:v=>nf(v,1)+" mm"},{k:"e",ar:"مسافة الحافة",min:3,max:24,step:0.2,v:6.4,f:v=>nf(v,1)+" mm"},{k:"tu",ar:"مقاومة القص",min:200,max:400,step:10,v:300,f:v=>nf(v,0)+" MPa"},{k:"sb",ar:"مقاومة الضغط",min:500,max:800,step:10,v:650,f:v=>nf(v,0)+" MPa"}],
  pre:[{ar:"حافة قريبة",set:{D:3.2,e:4}},{ar:"e/D = 2",set:{D:3.2,e:6.4}},{ar:"حافة بعيدة",set:{D:3.2,e:12.8}}],
  calc(st){ st.Pb=st.sb*st.D*st.tk/1000; st.Pse=ee=>2*Math.max(0,ee-st.D/2)*st.tk*st.tu/1000; st.Ps=st.Pse(st.e); st.ra=st.e/st.D; st.Pm=Math.min(st.Pb,st.Ps); st.mode=st.Ps<st.Pb?"انخلاع الحافة":"سحق الثقب"; st.rmin=0.5+st.sb/(2*st.tu); },
  scene(g,r,st,C){ const x0=r.x+r.w*0.08, y0=r.y+r.h*0.33, w=r.w*0.84, h=r.h*0.36, sc=Math.min(w*0.6/Math.max(st.e,8),h*0.36/st.D,11), hx=x0+st.e*sc, hy=y0+h/2, R=st.D*sc/2, bad=st.Ps<st.Pb, cc=bad?C.power:C.muted; g.fillStyle=mixC(C.panel,C.struct,0.5); g.fillRect(x0,y0,w,h); lline(g,[[x0+w,y0],[x0,y0],[x0,y0+h],[x0+w,y0+h]],C.ink,1.5);
    if(bad&&hx-R>x0){ g.fillStyle=mixC(C.panel,C.power,0.35); g.fillRect(x0,hy-R,hx-x0,2*R); } if(hx-R*0.2>x0){ lline(g,[[x0,hy-R],[hx,hy-R]],cc,2.4,[4,3]); lline(g,[[x0,hy+R],[hx,hy+R]],cc,2.4,[4,3]); }
    g.save(); g.beginPath(); g.rect(x0-1,y0,w,h); g.clip(); g.fillStyle=mixC(C.panel,C.hyd,0.55); g.strokeStyle=C.ink; g.lineWidth=1.4; g.beginPath(); g.arc(hx,hy,R,0,Math.PI*2); g.fill(); g.stroke(); g.restore(); larrow(g,hx+R+34,hy,hx+R+3,hy,C.power,2.8,10);
    lline(g,[[hx,y0-14],[hx,hy]],C.muted,1,[2,3]); lline(g,[[x0,y0-14],[x0,y0]],C.muted,1); lline(g,[[x0,y0-10],[hx,y0-10]],C.muted,1.4); ltx(g,"e = "+nf(st.e,1)+" mm",Math.max((x0+hx)/2,x0+38),y0-21,{s:11,m:true});
    ltx(g,"e/D = "+nf(st.ra,2),r.x+r.w*0.5,r.y+r.h*0.05,{s:15,w:700,m:true,c:st.ra<2?C.power:C.hyd}); ltx(g,"يحكم الضغط من: "+nf(st.rmin,2),r.x+r.w*0.5,r.y+r.h*0.135,{s:11,rtl:true,c:C.muted}); ltx(g,"حافة الصفيحة",x0+2,y0+h+12,{s:10,rtl:true,a:"left",c:C.muted});
    ltx(g,"الأضعف: "+st.mode,r.x+r.w*0.5,r.y+r.h*0.87,{s:13,w:700,rtl:true,c:bad?C.power:C.hyd}); ltx(g,"السعة "+nf(st.Pm,2)+" kN",r.x+r.w*0.5,r.y+r.h*0.955,{s:13,w:700,rtl:true,c:bad?C.power:C.hyd}); },
  plot(st){ return {x:[1,4.15],xt:[1,2,3,4],y:[0,Math.max(st.Pb,st.Pse(4*st.D))*1.1],xl:"e / D",yl:"السعة kN",curves:[{f:x=>st.Pse(x*st.D),c:"power"},{f:()=>st.Pb,c:"hyd"}],leg:[{c:"power",t:"انخلاع"},{c:"hyd",t:"ضغط الثقب"},{c:"muted",t:"القاعدة 2D",dash:[4,4]}],vl:[{x:2,c:"muted"}],dots:[{x:st.ra,y:st.Pm,c:"ink"}]}; },
  ro(st){ return [["e / D",nf(st.ra,2)],["سعة الانخلاع",nf(st.Ps,2)+" kN"],["سعة الضغط",nf(st.Pb,2)+" kN"],["الأضعف",st.mode],["e/D الأدنى لحكم الضغط",nf(st.rmin,2)]]; },
  eq:["P_حافة = 2 (e − D/2) t τ_u","P_ضغط = σ_br D t","(e/D)_حرج = 0.5 + σ_br / (2 τ_u)"],
  note:["القاعدة 2D أكبر من النسبة الحرجة في هذا الحساب (نحو 1.6)، والفرق يعوّض عيوب الثقب وخطأ القياس.","قطر البرشام وسماكة الصفيحة والمقاومات هنا أمثلة، وليست أرقام السيسنا. أي إصلاح يتبع دليل صيانة الطائرة."],
  quiz:[{q:"لماذا لا نقرّب الثقب كثيراً من الحافة؟",o:["لأن الحافة تنخلع قبل أن يتحمل الجدار","لأن المسمار يتلف","لأن الصفيحة تنثني"],a:0,why:"سعة الانخلاع تنخفض بسرعة."},
        {q:"ماذا يحدث للسعة عند e/D كبيرة جداً؟",o:["تحكمها سعة الضغط وتثبت","تزداد دون حد","تنعدم"],a:0,why:"P_ضغط لا يتأثر بـ e."}],
  show:{ar:"اعرض قشرة الجناح على الطائرة",c7:["wing_skin"]},
  ref:"الموضوع: تصميم وصلات الألواح (Joint Edge Distance)."
});
/* ---- 4 ---- */
/* potentials in volts: FAA AC 43-4B, table 4-1 (0.1 N calomel scale; 2024-T3 is printed as -0.68 to -0.70, "mild steel" is our carbon steel). Titanium and carbon
   fibre are not in the table: approximate values. The danger is graded from the relative rate, so that the areas and the water count too (AC 43-4B, 2.5.3);
   the limits 0.5 and 2 are ours */
const mnMat=[["مغنيسيوم",-1.73],["ألمنيوم 7075",-0.81],["ألمنيوم 2024",-0.69],["كادميوم",-0.82],["فولاذ كربوني",-0.58],["نحاس",-0.20],["تيتانيوم",-0.15],["ألياف كربون",0.20]];
LK("mnt",{
  ar:"التآكل الجلفاني: معدنان وماء مالح", en:"Galvanic corrosion",
  alt:"معدنان متلامسان فوقهما قطرة ماء، الأقل نبلاً يذوب، وسهم التيار داخل الماء، ومنحنى معدل التآكل النسبي مع نسبة مساحة المهبط إلى المصعد",
  intro:["عندما يتلامس معدنان مختلفان ويجتمع عليهما ماء أو رطوبة مالحة تتكون خلية كهربائية صغيرة. المعدن صاحب الجهد الأكثر سلبية (الأقل نبلاً) يصير مصعداً ويذوب، والآخر يصير مهبطاً. ويزداد التآكل مع فرق الجهد ΔE، ومع كبر مساحة المهبط بالنسبة إلى المصعد. هيكل السيسنا من الألمنيوم، وفيه مسامير فولاذ وأطراف أسلاك نحاسية، فالفكرة تخصها مباشرة.",
         "يفتح الدرس على طرف سلك من النحاس مثبت على ألمنيوم: فرق الجهد كبير، والألمنيوم هو الذي يذوب. أما الفرق بين الفولاذ الكربوني والألمنيوم 2024 فأصغر كثيراً، لكنهما معدنان مختلفان، والألمنيوم هو الذي يتآكل إذا بقي بينهما ماء. لذلك يُطلى مسمار الفولاذ بالكادميوم: هو أقل نبلاً من الاثنين في هذا الجدول، فيذوب بدلاً منهما، وإذا زال صدئ الفولاذ أيضاً. الوقاية: طلاء، ومانع تسرب يُبعد الماء، وعزل بين المعدنين. وإذا لزم معدنان فليكن الأنبل هو القطعة الصغيرة، لا العكس."],
  ctl:[{k:"ia",ar:"المادة الأولى",min:0,max:7,step:1,v:2,f:v=>mnMat[Math.round(v)][0]},{k:"ib",ar:"المادة الثانية",min:0,max:7,step:1,v:5,f:v=>mnMat[Math.round(v)][0]},{k:"ae",ar:"نسبة المساحة (مهبط إلى مصعد)",min:-1,max:2,step:0.1,v:0,f:v=>nf(Math.pow(10,v),1)+" : 1"},{k:"ec",ar:"توصيلية الإلكتروليت",min:0.2,max:5,step:0.1,v:2,f:v=>nf(v,1)+" ×"}],
  pre:[{ar:"نحاس على ألمنيوم",set:{ia:2,ib:5,ae:0}},{ar:"مسمار فولاذ في ألمنيوم",set:{ia:2,ib:4,ae:-1}},{ar:"ألمنيوم مع كربون",set:{ia:2,ib:7,ae:1}}],
  calc(st){ const a=mnMat[Math.round(st.ia)], b=mnMat[Math.round(st.ib)]; st.an=a[1]<=b[1]?a:b; st.ca=a[1]<=b[1]?b:a; st.dE=Math.abs(a[1]-b[1]); st.ar=Math.pow(10,st.ae); st.rr=ar=>st.dE/0.25*Math.pow(ar,0.7)*st.ec; st.rate=st.rr(st.ar); st.risk=st.dE<0.001?"لا خلية: معدن واحد":st.rate<0.5?"منخفض":st.rate<2?"متوسط":"مرتفع"; },
  scene(g,r,st,C){ const xa=r.x+r.w*0.04, W=r.w*0.92, fa=clamp(1/(1+st.ar),0.2,0.8), xj=xa+W*fa, yM=r.y+r.h*0.46, h=r.h*0.16, rx=W*0.19, ry=r.h*0.14, P=f=>[xj+(2*f-1)*rx*0.72,yM-Math.sin(Math.PI*f)*ry*0.6-2];
    g.fillStyle=mixC(C.panel,"#4a90d9",0.35); g.beginPath(); g.ellipse(xj,yM,rx,ry,0,Math.PI,0); g.closePath(); g.fill();
    g.strokeStyle=C.ink; g.lineWidth=1.3; g.fillStyle=mixC(C.panel,C.power,0.5); g.fillRect(xa,yM,W*fa,h); g.strokeRect(xa,yM,W*fa,h); g.fillStyle=mixC(C.panel,C.struct,0.7); g.fillRect(xj,yM,W*(1-fa),h); g.strokeRect(xj,yM,W*(1-fa),h);
    if(st.dE>=0.001){ g.fillStyle=mixC(C.panel,"#4a90d9",0.35); g.beginPath(); g.ellipse(xj-rx*0.45,yM,rx*0.42,clamp(st.rate*1.8,1.5,h*0.7),0,0,Math.PI); g.fill();   /* the pit in the anode, beside the joint */
      const arc=[]; for(let i=0;i<=20;i++) arc.push(P(i/20)); lline(g,arc.slice(0,19),C.ctrl,1.8); larrow(g,arc[17][0],arc[17][1],arc[20][0],arc[20][1],C.ctrl,1.8,7); for(let i=0;i<5;i++){ const q=P((st.t*0.35+i/5)%1); ldot(g,q[0],q[1]-6,2.4,C.hyd,0.9); }
      ltx(g,"التيار في الماء",clamp(xj,r.x+44,r.x+r.w-44),yM-ry-10,{s:10,rtl:true,c:C.ctrl}); larrow(g,xj-16,yM+h*0.8,xj+18,yM+h*0.8,C.ink,1.6,6); ltx(g,"إلكترونات في المعدن",clamp(xj,r.x+58,r.x+r.w-58),yM+h+12,{s:10,rtl:true,c:C.muted}); }
    ltx(g,"ΔE = "+nf(st.dE,2)+" V",r.x+r.w*0.5,r.y+r.h*0.05,{s:14,w:700,m:true,c:st.dE>=0.3?C.power:C.ink}); ltx(g,"المعدل النسبي "+nf(st.rate,1),r.x+r.w*0.5,r.y+r.h*0.135,{s:12,w:600,rtl:true});
    ltx(g,"المصعد (يتآكل): "+st.an[0],r.x+r.w*0.5,r.y+r.h*0.79,{s:11,w:600,rtl:true,c:C.power}); ltx(g,"المهبط: "+st.ca[0],r.x+r.w*0.5,r.y+r.h*0.865,{s:11,w:600,rtl:true}); ltx(g,"الخطر: "+st.risk,r.x+r.w*0.5,r.y+r.h*0.955,{s:12,w:700,rtl:true,c:st.rate>=2?C.power:C.ink}); },
  plot(st){ return {x:[0.1,108],xt:[1,50,100],y:[0,Math.max(3,st.rr(100))*1.05],xl:"مساحة المهبط ÷ المصعد",yl:"معدل نسبي",curves:[{f:st.rr,c:"power"}],dots:[{x:st.ar,y:st.rate,c:"ink"}]}; },
  ro(st){ return [["المصعد (يتآكل)",st.an[0]],["المهبط",st.ca[0]],["فرق الجهد",nf(st.dE,2)+" V"],["معدل التآكل النسبي",nf(st.rate,1)],["الخطر",st.risk]]; },
  eq:["ΔE = E_مهبط − E_مصعد","المعدل ∝ ΔE · (A_مهبط / A_مصعد)^0.7 · توصيلية الإلكتروليت"],
  note:["جهود المعادن من الجدول 4-1 في المرجع العام AC 43-4B، مقيسة في محلول ملحي. أما التيتانيوم وألياف الكربون فليسا فيه، وقيمتاهما تقريبيتان. وتتغير الجهود بالسبيكة وحالة السطح والطلاء. والمعدل النسبي للمقارنة فقط، وليس سرعة تآكل حقيقية، ودرجة الخطر مأخوذة منه لتقريب الفكرة.","عند الفحص ابحث عن مسحوق أبيض أو انتفاخ في الطلاء حول مسمار أو طرف سلك، خصوصاً إذا كانت الطائرة تقف قرب البحر. ألياف الكربون والتيتانيوم في القائمة للمقارنة فقط."],
  quiz:[{q:"أي المعدنين يتآكل عند تلامسهما؟",o:["الأقل نبلاً (جهده أكثر سلبية)","الأنبل","كلاهما بالتساوي"],a:0,why:"هو المصعد."},
        {q:"أخطر توليفة من حيث المساحة:",o:["مصعد صغير ومهبط كبير","مصعد كبير ومهبط صغير","متساويان"],a:0,why:"التيار يتركز على سطح المصعد الصغير."}],
  show:{ar:"اعرض جسم الطائرة",c7:["fuselage"]},
  ref:"الموضوع: التآكل الكهروكيميائي في الطائرات (Corrosion Control)."
});
/* ---- 5 ---- */
LK("mnt",{
  ar:"قاعدة ماينر: تراكم تلف الكلال", en:"Miner's rule and spectrum fatigue",
  alt:"ثلاثة أعمدة تبيّن حصة كل نوع من الدورات في تلف الكلال لكل رحلة، ومنحنى S–N وعليه نقاط الإجهاد الثلاث",
  intro:["في كل رحلة يُحمَّل هيكل السيسنا ويُفرَّغ مرات كثيرة. الدورة الكبيرة هي أرض–جو–أرض: الجناح بلا رفع على الأرض، ثم يحمل وزن الطائرة في الجو. ومعها دورات أصغر من الهبّات، ودورات من المنعطفات وتمارين التدريب والهبوط. كل مستوى إجهاد S له عمر N حسب منحنى S–N: N = 10⁶ (S₀/S)ᵐ حيث S₀ الإجهاد الذي يتحمله المعدن مليون دورة.",
         "تقول قاعدة ماينر إن التلف يتراكم بالجمع: D = Σ n_i / N_i، ويُتوقع الفشل عند D = 1. فعدد الرحلات حتى الفشل = 1 ÷ تلف الرحلة الواحدة، ثم نقسمه على معامل تشتت لأن العينات تختلف كثيراً. والإجهاد العالي يهيمن لأن N تقل بقوة m. مثال: منعطف مستوٍ بميل 60° يحمّل الجناح 2 g، أي ضعف الطيران المستقيم، وعند m = 8 يعني ضعف الإجهاد عمراً أقصر 256 مرة."],
  ctl:[{k:"S1",ar:"إجهاد الدورة الكبيرة",min:60,max:250,step:5,v:150,f:v=>nf(v,0)+" MPa"},{k:"S2",ar:"إجهاد هبّات صغيرة (40 دورة)",min:20,max:100,step:2,v:50,f:v=>nf(v,0)+" MPa"},{k:"S3",ar:"إجهاد المنعطفات والهبّات الأكبر (6 دورات)",min:30,max:160,step:2,v:100,f:v=>nf(v,0)+" MPa"},{k:"m",ar:"أس منحنى S–N",min:4,max:12,step:0.5,v:8,f:v=>nf(v,1)},{k:"SF",ar:"معامل التشتت",min:2,max:5,step:0.5,v:3,f:v=>nf(v,1)},{k:"ny",ar:"رحلات الطائرة في السنة (مثال)",min:100,max:1500,step:50,v:600,f:v=>nf(v,0)}],
  pre:[{ar:"رحلات هادئة",set:{S1:150,S2:30,S3:60}},{ar:"تدريب مكثف وهبّات قوية",set:{S1:150,S2:70,S3:140}}],
  calc(st){ const S0=120; st.Nf=S=>1e6*Math.pow(S0/S,st.m); st.bl=[[st.S1,1],[st.S2,40],[st.S3,6]].map(([S,n])=>({S,n,N:st.Nf(S),d:n/st.Nf(S)})); st.D=st.bl.reduce((a,b)=>a+b.d,0); st.life=1/st.D; st.safe=st.life/st.SF; st.yrs=st.safe/st.ny; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.03, x1=r.x+r.w*0.97, y=r.y+r.h*0.66, hh=r.h*0.4, mx=Math.max(...st.bl.map(b=>b.d),1e-12), cols=["hyd","ctrl","power"], names=["الكبيرة","هبّات ×40","منعطفات ×6"], cw=(x1-x0)/3; lline(g,[[x0,y],[x1,y]],C.muted,1.2);
    st.bl.forEach((b,i)=>{ const bw=cw*0.62, x=x0+cw*(i+0.5), h=Math.max(1.5,hh*b.d/mx); g.fillStyle=mixC(C.panel,KC(cols[i],C),0.65); g.fillRect(x-bw/2,y-h,bw,h); g.strokeStyle=C.ink; g.lineWidth=1; g.strokeRect(x-bw/2,y-h,bw,h); ltx(g,nf(b.d/st.D*100,0)+" %",x,y-h-10,{s:12,w:700,m:true}); ltx(g,names[i],x,y+12,{s:10,rtl:true}); ltx(g,nf(b.S,0)+" MPa",x,y+26,{s:9,m:true,c:C.muted}); });
    ltx(g,"التلف لكل رحلة",r.x+r.w*0.5,r.y+r.h*0.04,{s:12,w:600,rtl:true}); ltx(g,"D = "+sci(st.D,2),r.x+r.w*0.5,r.y+r.h*0.115,{s:14,w:700,m:true}); ltx(g,"العمر "+nf(st.life,0)+" رحلة",r.x+r.w*0.5,r.y+r.h*0.87,{s:12,w:600,rtl:true,c:C.muted}); ltx(g,"المسموح "+nf(st.safe,0)+" رحلة",r.x+r.w*0.5,r.y+r.h*0.955,{s:13,w:700,rtl:true}); },
  plot(st){ return {x:[20,262],xt:[100,200],y:[1e3,1e10],yt:[1e3,1e5,1e7,1e9],yf:mnP10,log:true,xl:"إجهاد الدورة MPa",yl:"عدد الدورات N",curves:[{f:st.Nf,c:"hyd"}],dots:st.bl.map((b,i)=>({x:b.S,y:b.N,c:["hyd","ctrl","power"][i]}))}; },
  ro(st){ return [["N للدورة الكبيرة",sci(st.bl[0].N,1)],["التلف لكل رحلة",sci(st.D,2)],["عمر الفشل",nf(st.life,0)+" رحلة"],["العمر المسموح",nf(st.safe,0)+" رحلة"],["العمر المسموح بالسنوات",nf(st.yrs,1)]]; },
  eq:["N(S) = 10⁶ (S₀ / S)ᵐ","D = Σ n_i / N_i","عدد الرحلات = 1 / D  ؛  المسموح = ÷ SF"],
  /* the inspections: 14 CFR 91.409 (reg.hundred_hour); 2 g at 60 degrees = 1/cos 60 */
  note:["الإجهادات وعدد الدورات وS₀ = 120 MPa ومعامل التشتت وعدد الرحلات في السنة كلها أمثلة، وليست بيانات السيسنا. والقاعدة الخطية تتجاهل ترتيب الأحمال والإجهاد المتوسط.","في الواقع لا تطير الطائرة على هذا الرقم بل على الفحوص. القاعدة الأمريكية 14 CFR 91.409 تطلب فحصاً سنوياً، وفحصاً كل 100 ساعة إذا كانت الطائرة تنقل أشخاصاً بأجر أو يُدرَّس عليها بأجر. ومعها تعليمات الصانع وتوجيهات الصلاحية. وبعد هبوط قاسٍ أو اضطراب شديد تُفحص قبل الرحلة التالية."],
  quiz:[{q:"عند زيادة الإجهاد 10%، يتغير عمر الكلال بنسبة:",o:["تنخفض بقوة (أسّ m)","تنخفض 10%","لا تتغير"],a:0,why:"N ∝ S^(−m)."},
        {q:"لماذا نقسم العمر على معامل تشتت؟",o:["بسبب تباين نتائج الكلال بين العينات","لتخفيف الوزن","للتبسيط"],a:0,why:"أعمار الكلال تتفرق كثيراً."}],
  show:{ar:"اعرض عارضة الجناح ودعامته",c7:["front_spar","wing_strut"]},
  ref:"الموضوع: الكلال وتراكم التلف (Fatigue Damage Accumulation)."
});
/* ---- 6 ---- */
LK("mnt",{
  ar:"التيارات الدوامية: عمق النفاذ وتردد الفحص", en:"Eddy current inspection and skin depth",
  alt:"ملف فحص فوق سطح معدني وتيارات دوامية تضعف مع العمق، وشق تحت السطح، ومنحنى عمق النفاذ مع التردد",
  intro:["يمر في الملف تيار متناوب فيولّد مجالاً مغناطيسياً متغيراً، وهذا المجال يولّد في المعدن تيارات دوامية تقل كثافتها مع العمق أسّياً: J(z) = J₀ e^(−z/δ). عمق النفاذ δ = 1 / √(π f μ σ) حيث f التردد وμ النفاذية المغناطيسية وσ التوصيلية. تردد أعلى يعني فحصاً أدق للسطح لكنه أقل عمقاً.",
         "مثال من السيسنا: شق يبدأ عند ثقب برشام في العارضة الأمامية، تحت قشرة الجناح. إشارة الشق على عمق d تتناسب تقريباً مع e^(−d/δ)، لذلك التردد العالي يرى سطح القشرة فقط، والتردد الأقل يصل إلى الطبقة التي تحتها. المعادن الأقل توصيلاً (مثل التيتانيوم) تعطي δ أكبر لنفس التردد. والفولاذ المغناطيسي يعطي δ أصغر كثيراً لأن μ_r كبيرة."],
  ctl:[{k:"lf",ar:"تردد الفحص",min:2,max:5.5,step:0.1,v:4,f:v=>fmtF(Math.pow(10,v))},{k:"sg",ar:"التوصيلية",min:0.5,max:40,step:0.5,v:17,f:v=>nf(v,1)+" MS/m"},{k:"mu",ar:"النفاذية النسبية",min:1,max:200,step:1,v:1,f:v=>nf(v,0)},{k:"dd",ar:"عمق الشق",min:0,max:3,step:0.1,v:1,f:v=>nf(v,1)+" mm"}],
  pre:[{ar:"ألمنيوم: شق سطحي",set:{sg:17,mu:1,lf:5,dd:0.1}},{ar:"ألمنيوم: شق تحت القشرة",set:{sg:17,mu:1,lf:3.6,dd:1}},{ar:"فولاذ مغناطيسي",set:{sg:5,mu:100,lf:4,dd:0.1}}],
  calc(st){ st.dl=f=>1/Math.sqrt(Math.PI*f*4e-7*Math.PI*st.mu*st.sg*1e6)*1000; st.f=Math.pow(10,st.lf); st.d=st.dl(st.f); st.sig=Math.exp(-st.dd/st.d)*100; st.pen=3*st.d; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.08, w=r.w*0.84, y0=r.y+r.h*0.3, H=r.h*0.46, mx=3.4, Y=z=>y0+Math.min(z,mx)/mx*H; g.fillStyle=mixC(C.panel,C.struct,0.5); g.fillRect(x0,y0,w,H); g.strokeStyle=C.ink; g.lineWidth=1.3; g.strokeRect(x0,y0,w,H); g.fillStyle=mixC(C.panel,C.power,0.7); g.fillRect(x0+w*0.38,y0-22,w*0.24,18); g.strokeRect(x0+w*0.38,y0-22,w*0.24,18); ltx(g,"ملف",x0+w*0.5,y0-31,{s:11,rtl:true});
    g.save(); g.beginPath(); g.rect(x0,y0,w,H); g.clip(); for(let k=0;k<18;k++){ const z=(k+0.4)/18*mx, a=Math.exp(-z/st.d); g.strokeStyle=mixC(C.panel,C.hyd,0.15+0.85*a); g.globalAlpha=0.15+0.85*a; g.lineWidth=0.8+1.8*a; g.beginPath(); g.ellipse(x0+w*0.5,Y(z),w*(0.12+0.06*z/mx),(H/18)*0.42,0,0,Math.PI*2); g.stroke(); } g.restore();
    if(st.d<mx) lline(g,[[x0,Y(st.d)],[x0+w,Y(st.d)]],C.power,1.6,[5,3]); const ys=Y(st.dd); g.fillStyle=C.ink; g.beginPath(); g.moveTo(x0+w*0.58-3,Math.max(y0,ys-5)); g.lineTo(x0+w*0.58+3,Math.max(y0,ys-5)); g.lineTo(x0+w*0.58,ys+8); g.closePath(); g.fill(); ltx(g,"شق",x0+w*0.58+14,ys+3,{s:11,w:600,rtl:true,a:"left"});
    ltx(g,"δ = "+nf(st.d,2)+" mm",r.x+r.w*0.5,r.y+r.h*0.05,{s:15,w:700,m:true,c:C.power}); ltx(g,"عمق الشق "+nf(st.dd,1)+" mm",r.x+r.w*0.5,r.y+r.h*0.84,{s:12,rtl:true}); ltx(g,"الإشارة المتبقية "+nf(st.sig,0)+" %",r.x+r.w*0.5,r.y+r.h*0.93,{s:13,w:700,rtl:true,c:st.sig<20?C.power:C.ink}); },
  plot(st){ return {x:[2,5.6],xt:[2,3,4,5],xf:v=>["100","1k","10k","100k"][v-2],y:[0.01,30],yt:[0.01,0.1,1,10],log:true,xl:"التردد Hz",yl:"δ mm",curves:[{f:x=>st.dl(Math.pow(10,x)),c:"hyd"}],dots:[{x:st.lf,y:st.d,c:"power"}]}; },
  ro(st){ return [["التردد",fmtF(st.f)],["عمق النفاذ δ",nf(st.d,2)+" mm"],["عمق مفيد تقريباً 3δ",nf(st.pen,2)+" mm"],["إشارة الشق",nf(st.sig,0)+" %"]]; },
  eq:["δ = 1 / √(π f μ₀ μ_r σ)","J(z) = J₀ e^(−z/δ)","الإشارة ≈ e^(−d/δ)"],
  note:["النموذج لوح لانهائي. الفحص الفعلي يعتمد على نوع الملف وهندسة الشق وإعداد الجهاز بمعايير مرجعية.","يُعاير الجهاز على قطعة مرجعية من نفس المعدن فيها شقوق معروفة. والأعماق والترددات هنا أمثلة: مكان الفحص وتردده وموعده من تعليمات الفحص لتلك القطعة في وثائق الطائرة."],
  quiz:[{q:"رفع التردد يجعل عمق النفاذ:",o:["أقل","أكبر","كما هو"],a:0,why:"δ ∝ 1/√f."},
        {q:"أي معدن يعطي δ أكبر لنفس التردد؟",o:["الأقل توصيلاً مثل التيتانيوم","الأعلى توصيلاً","لا فرق"],a:0,why:"δ ∝ 1/√σ."}],
  show:{ar:"اعرض العارضة الأمامية",c7:["front_spar"]},
  ref:"الموضوع: الفحص بالتيارات الدوامية (Eddy Current Testing)."
});
function fmtF(f){ return f>=1e6?nf(f/1e6,2)+" MHz":f>=1e3?nf(f/1e3,1)+" kHz":nf(f,0)+" Hz"; }
/* ---- 7 ---- */
LK("mnt",{
  ar:"الفحص بالموجات فوق الصوتية: السماكة والعيوب", en:"Ultrasonic thickness and flaw detection",
  alt:"مجس فوق صوتي على جدار أنبوب من الخارج، وتحته شاشة A-scan فيها نبضة البداية وصدى عيب وصدى الجدار الخلفي، ومنحنى طول الموجة مع التردد",
  intro:["دعامة الجناح في السيسنا أنبوب من الألمنيوم، والتآكل الذي يبدأ داخله لا تراه العين. المجس يقيس سماكة الجدار من الخارج: يرسل نبضة فوق صوتية تنتقل في المعدن بسرعة v وتنعكس عند الجدار الخلفي أو عند عيب. الزمن بين الإرسال وعودة الصدى t يعطي المسافة: d = v t / 2. فإذا قصر زمن الصدى الخلفي عن جدار سليم فقد رقّ الجدار.",
         "أصغر عيب يمكن كشفه نحو نصف طول الموجة λ = v / f، لذلك ترفع الترددات العالية الحساسية للعيوب الصغيرة لكنها تضعف أسرع داخل المعدن. وفي المنطقة القريبة من المجس، وطولها N = D² f / (4 v)، تتذبذب قوة الموجة فلا يُعرف حجم العيب من قوة صداه. وصدى الجدار الرقيق قد يختفي أيضاً تحت نبضة البداية. لذلك تُفحص الجدران الرقيقة بمجس فيه وصلة تأخير، أو بمجس له بلورتان: واحدة ترسل وواحدة تستقبل."],
  ctl:[{k:"v",ar:"سرعة الصوت في المعدن",min:2000,max:6500,step:10,v:6320,f:v=>nf(v,0)+" m/s"},{k:"tm",ar:"زمن الصدى الخلفي",min:0.3,max:6,step:0.1,v:1.2,f:v=>nf(v,1)+" µs"},{k:"f",ar:"التردد",min:1,max:15,step:0.5,v:10,f:v=>nf(v,1)+" MHz"},{k:"Dp",ar:"قطر المجس",min:3,max:15,step:1,v:6,f:v=>nf(v,0)+" mm"}],
  tog:[{k:"fl",ar:"وجود عيب",v:true}],
  pre:[{ar:"جدار ألمنيوم سليم",set:{v:6320,tm:1.2,fl:false}},{ar:"رقّقه التآكل من الداخل",set:{v:6320,tm:0.8,fl:false}},{ar:"فولاذ فيه عيب",set:{v:5900,tm:1.2,fl:true}}],
  calc(st){ st.d=st.v*st.tm*1e-6/2*1000; st.lam=st.v/(st.f*1e6)*1000; st.fm=st.lam/2; st.nf=(st.Dp*1e-3)**2*st.f*1e6/(4*st.v)*1000; st.fd=st.d*0.42; st.tf=st.fd*2/st.v*1e3; st.lm=f=>st.v/(f*1e6)*1000; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.06, w=r.w*0.88, y0=r.y+r.h*0.3, H=clamp(8+st.d*5,11,r.h*0.24), px=x0+w*0.4, pw=clamp(st.Dp*3.2,10,48); g.strokeStyle=C.ink; g.lineWidth=1.4; g.fillStyle=mixC(C.panel,C.struct,0.55); g.fillRect(x0,y0,w,H); lline(g,[[x0,y0],[x0+w,y0]],C.ink,1.4); lline(g,[[x0,y0+H],[x0+w,y0+H]],C.hyd,2);
    g.fillStyle=mixC(C.panel,C.power,0.8); g.fillRect(px-pw/2,y0-15,pw,13); g.strokeRect(px-pw/2,y0-15,pw,13); ltx(g,"مجس",px-pw/2-6,y0-9,{s:10,rtl:true,a:"right",c:C.muted});
    if(st.fl){ g.fillStyle=C.power; g.beginPath(); g.ellipse(px+6,y0+H*0.42,9,2.4,0,0,Math.PI*2); g.fill(); }
    const ph=(st.t*0.5)%1; for(let i=0;i<3;i++){ const q=((ph+i*0.13)%1)*2, f=q<1?q:2-q; lline(g,[[px-pw*0.4,y0+H*f],[px+pw*0.4,y0+H*f]],C.ctrl,1.6-i*0.4); }
    const ax=x0, aw=w, ay=r.y+r.h*0.8, ah=r.h*0.17, T=st.tm<0.7?1:st.tm<=1.7?2:7, X=t=>ax+aw*(t/T*0.94+0.04), pulse=(t0,a,c)=>{ const x=X(t0); lline(g,[[x-5,ay],[x-2.5,ay-ah*a],[x,ay+ah*a*0.1],[x+2.5,ay-ah*a*0.3],[x+5,ay]],c,1.8); };
    lline(g,[[ax,ay],[ax+aw,ay]],C.ink,1.2); pulse(0,1,C.ink); if(st.fl) pulse(st.tf,0.5,C.power); pulse(st.tm,0.8,C.hyd); if(st.fl) ltx(g,"عيب",X(st.tf)+2,ay-ah*0.5-9,{s:10,rtl:true,c:C.power}); ltx(g,"الجدار الخلفي",Math.min(X(st.tm)+8,ax+aw-34),ay-ah*0.8-(st.fl?20:10),{s:10,rtl:true,c:C.hyd}); ltx(g,"0",X(0),ay+13,{s:9,m:true,c:C.muted}); ltx(g,T+" µs",X(T)-8,ay+13,{s:9,m:true,c:C.muted}); ltx(g,"A-scan",ax+aw/2,ay+13,{s:10,m:true,c:C.muted});
    ltx(g,"d = v t / 2 = "+nf(st.d,2)+" mm",r.x+r.w*0.5,r.y+r.h*0.05,{s:14,w:700,m:true}); ltx(g,"أصغر عيب: "+nf(st.fm,2)+" mm",r.x+r.w*0.5,r.y+r.h*0.135,{s:11,rtl:true,c:C.muted}); ltx(g,"المنطقة القريبة: "+nf(st.nf,1)+" mm",r.x+r.w*0.5,r.y+r.h*0.955,{s:12,w:600,rtl:true,c:st.d<st.nf?C.power:C.muted}); },
  plot(st){ return {x:[1,15.8],xt:[5,10,15],y:[0,Math.max(1,st.lm(1))*1.05],xl:"التردد MHz",yl:"طول الموجة mm",curves:[{f:st.lm,c:"hyd"}],dots:[{x:st.f,y:st.lam,c:"power"}]}; },
  ro(st){ return [["السماكة",nf(st.d,2)+" mm"],["طول الموجة",nf(st.lam,2)+" mm"],["أصغر عيب تقريباً",nf(st.fm,2)+" mm"],["المنطقة القريبة",nf(st.nf,1)+" mm"],["عمق العيب (إن وُجد)",st.fl?nf(st.fd,1)+" mm":"—"]]; },
  eq:["d = v t / 2","λ = v / f","N = D² f / (4 v)","أصغر عيب ≈ λ / 2"],
  note:["زمن الصدى والسماكة هنا مثال، وليسا قياس دعامة السيسنا. السماكة الدنيا المقبولة ومكان القياس من دليل صيانة الطائرة.","سرعة الصوت في المعدن تؤخذ من معايرة على كتلة مرجعية بسماكة معروفة، لا من الجداول وحدها. ويظهر رقم المنطقة القريبة بالأحمر عندما يكون الجدار أرقّ منها.","تُضاف مادة اقتران (جل) بين المجس والسطح لتنتقل الموجة بلا هواء."],
  quiz:[{q:"زمن الصدى 1 µs في ألمنيوم (6320 m/s) يعطي سماكة نحو:",o:["3.2 mm","6.3 mm","1.6 mm"],a:0,why:"d = v t / 2."},
        {q:"رفع التردد يجعل أصغر عيب مرئي:",o:["أصغر","أكبر","كما هو"],a:0,why:"λ أقل."}],
  show:{ar:"اعرض دعامة الجناح على الطائرة",c7:["wing_strut"]},
  ref:"الموضوع: الفحص بالموجات فوق الصوتية (Ultrasonic Testing)."
});
/* ---- 8 ---- */
LK("mnt",{
  ar:"السائل المتغلغل: الخاصية الشعرية داخل الشق", en:"Penetrant inspection and capillary action",
  alt:"شق ضيق في سطح معدني يتغلغل فيه سائل ملوّن بالخاصية الشعرية، ومنحنى زمن التغلغل مع عرض الشق",
  intro:["مروحة السيسنا من الألمنيوم، والألمنيوم لا يتمغنط، فلا ينفع معه الفحص بالجسيمات المغناطيسية. إذا اشتبه الفني بشق في الشفرة استعمل السائل المتغلغل، وهذا ما يقوله المرجع العام AC 43.13-1B عن مراوح الألمنيوم. نغطي السطح بسائل ملوّن منخفض التوتر السطحي، فيدخل الشقوق السطحية بقوة شعرية ضغطها p = 2γ cos θ / w (لشق عرضه w). كلما ضاق الشق قوي الضغط، لكن يطول زمن الوصول لعمق معين.",
         "زمن ملء شق بعمق L يعطيه قانون لوكاس–واشبورن للشق المستوي: t = 3 η L² / (γ w cos θ) حيث η لزوجة السائل. من أجل الكشف يُترك السائل على السطح زمناً (زمن المكث) ثم يُمسح السطح ويُرش مظهر يسحب السائل المخزون في الشق فتظهر علامة ملوّنة."],
  ctl:[{k:"w",ar:"عرض الشق",min:0.5,max:50,step:0.5,v:5,f:v=>nf(v,1)+" µm"},{k:"L",ar:"عمق الشق",min:0.2,max:5,step:0.1,v:2,f:v=>nf(v,1)+" mm"},{k:"ga",ar:"التوتر السطحي",min:20,max:40,step:1,v:28,f:v=>nf(v,0)+" mN/m"},{k:"th",ar:"زاوية التماس",min:0,max:60,step:1,v:10,f:v=>nf(v,0)+"°"},{k:"et",ar:"اللزوجة",min:2,max:20,step:0.5,v:6,f:v=>nf(v,1)+" mPa·s"}],
  pre:[{ar:"شق دقيق",set:{w:1}},{ar:"شق عريض",set:{w:40}}],
  calc(st){ const c=Math.cos(st.th*D2R); st.pc=2*st.ga*1e-3*c/(st.w*1e-6)/1000; st.twf=w=>3*st.et*1e-3*Math.pow(st.L*1e-3,2)/(st.ga*1e-3*w*1e-6*c); st.tw=st.twf(st.w); },
  scene(g,r,st,C){ const cx=r.x+r.w*0.36, y0=r.y+r.h*0.24, H=r.h*0.48, W=r.w*0.6, cw=clamp(st.w*0.9,3,26), cyc=Math.max(0.6,Math.min(6,st.tw*3)), ph=((st.t*0.6)%(cyc+1.2)), fr=clamp(ph/cyc,0,1); g.fillStyle=mixC(C.panel,C.struct,0.55); g.strokeStyle=C.ink; g.lineWidth=1.4; g.fillRect(cx-W/2,y0,W/2-cw/2,H); g.fillRect(cx+cw/2,y0,W/2-cw/2,H); g.strokeRect(cx-W/2,y0,W,H);
    g.fillStyle=mixC(C.panel,C.power,0.75); g.fillRect(cx-cw/2,y0,cw,H*fr); g.fillRect(cx-W/2,y0-6,W,6); ltx(g,"سائل متغلغل",cx,y0-17,{s:11,rtl:true,c:C.power}); lline(g,[[cx-cw/2,y0+H+10],[cx+cw/2,y0+H+10]],C.muted,1.2); ltx(g,nf(st.w,1)+" µm",cx,y0+H+22,{s:11,m:true}); lline(g,[[cx+W/2+8,y0],[cx+W/2+8,y0+H*fr]],C.hyd,2); ltx(g,nf(st.L*fr,2)+" mm",cx+W/2+13,y0+Math.max(H*fr/2,6),{s:10,m:true,a:"left",c:C.hyd});
    ltx(g,"ضغط شعري "+nf(st.pc,1)+" kPa",r.x+r.w*0.5,r.y+r.h*0.06,{s:14,w:700,rtl:true}); ltx(g,"زمن الملء "+(st.tw<60?nf(st.tw,2)+" s":nf(st.tw/60,1)+" min"),r.x+r.w*0.5,r.y+r.h*0.94,{s:13,w:700,rtl:true,c:st.tw>120?C.power:C.ink}); },
  plot(st){ return {x:[0.5,52],xt:[10,30,50],y:[0.01,3000],yt:[0.01,1,100],yf:v=>v<1?"0.01":nf(v,0),log:true,xl:"عرض الشق µm",yl:"زمن الملء s",curves:[{f:st.twf,c:"hyd"}],hl:[{y:600,c:"muted",t:"10 min"}],dots:[{x:st.w,y:st.tw,c:"power"}]}; },
  ro(st){ return [["الضغط الشعري",nf(st.pc,1)+" kPa"],["زمن ملء "+nf(st.L,1)+" mm",st.tw<60?nf(st.tw,2)+" s":nf(st.tw/60,1)+" min"],["زاوية التماس",nf(st.th,0)+"°"],["لزوجة السائل",nf(st.et,1)+" mPa·s"]]; },
  eq:["p = 2 γ cos θ / w","t = 3 η L² / (γ w cos θ)"],
  note:["القانون للشق المستوي المثالي ويفترض سطحاً نظيفاً ومبللاً. الشقوق الحقيقية متعرجة ومعبأة بالأوساخ فيطول الزمن كثيراً.","خط 10 دقائق على المنحنى للمقارنة فقط. التنظيف قبل الفحص وزمن المكث ونوع المظهر تحددها تعليمات صانع السائل ودليل صيانة الطائرة، لا هذه الحسبة."],
  quiz:[{q:"شق أضيق يعطي ضغطاً شعرياً:",o:["أكبر","أقل","كما هو"],a:0,why:"p ∝ 1/w."},
        {q:"لماذا يختلف زمن الملء مع العمق؟",o:["لأنه يتناسب مع مربع العمق","خطياً","لا يختلف"],a:0,why:"t ∝ L²."}],
  show:{ar:"اعرض المروحة على الطائرة",c7:["propeller"]},
  ref:"الموضوع: الفحص بالسوائل المتغلغلة (Liquid Penetrant Testing)."
});
/* ---- 9 ---- */
LK("mnt",{
  ar:"توزيع ويبل ومنحنى حوض الاستحمام", en:"Weibull distribution and the bathtub curve",
  alt:"منحنى معدل الفشل بحسب الزمن لثلاثة أشكال: وفيات الطفولة وفشل عشوائي وفشل بلى، ومنحنى الموثوقية للقيم الحالية",
  intro:["تنفصل أعطال الأجزاء إلى ثلاث مراحل: فشل مبكر ينخفض معدله (عيوب التصنيع)، ثم فترة فشل عشوائي معدلها ثابت، ثم فشل بلى يرتفع معدله. يلخّصها توزيع ويبل بمعاملين: عمر مميز η وشكل β. الموثوقية R(t) = exp(−(t/η)^β) ومعدل الفشل h(t) = (β/η)(t/η)^(β−1).",
         "إذا كانت β أقل من 1 فمعدل الفشل ينخفض مع الزمن (فشل مبكر)، وإذا كانت 1 فالمعدل ثابت (توزيع أسّي)، وإذا زادت عن 1 فالمعدل يرتفع (بلى). وتخبرنا قيمتها كيف نخطط الصيانة: لا فائدة في الاستبدال الوقائي للجزء ذي β ≤ 1، وهو يفيد عندما β كبيرة."],
  ctl:[{k:"eta",ar:"العمر المميز η",min:1000,max:60000,step:500,v:20000,f:v=>nf(v,0)+" h"},{k:"be",ar:"معامل الشكل β",min:0.5,max:4,step:0.1,v:2.5,f:v=>nf(v,1)},{k:"tt",ar:"زمن التشغيل",min:0,max:60000,step:500,v:15000,f:v=>nf(v,0)+" h"}],
  pre:[{ar:"فشل مبكر",set:{be:0.6}},{ar:"فشل عشوائي",set:{be:1}},{ar:"بلى",set:{be:3.5}}],
  calc(st){ st.R=t=>Math.exp(-Math.pow(t/st.eta,st.be)); st.hz=(x,b)=>b*Math.pow(x,b-1); st.r=st.R(st.tt); st.F=1-st.r; st.h=(st.be/st.eta)*Math.pow(Math.max(st.tt,1e-6)/st.eta,st.be-1); st.mttf=st.eta*mnGam(1+1/st.be); st.cls=st.be<0.95?"فشل مبكر (يتحسن بالتشغيل)":st.be<1.05?"فشل عشوائي":"بلى (يزداد مع العمر)"; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.12, x1=r.x+r.w*0.9, y=r.y+r.h*0.78, H=r.h*0.5, N=60; const pts=[], pr=[]; for(let i=1;i<=N;i++){ const x=i/N*3, h=Math.min(5,st.hz(x,st.be)); pts.push([x0+(x1-x0)*x/3,y-H*h/5]); pr.push([x0+(x1-x0)*x/3,y-H*Math.exp(-Math.pow(x,st.be))]); } lline(g,[[x0,y],[x1,y]],C.ink,1.4); lline(g,pts,C.power,2.4); lline(g,pr,C.hyd,2.4,[5,3]); ltx(g,"معدل الفشل",x1-4,pts[N-1][1]-8,{s:11,rtl:true,a:"right",c:C.power}); ltx(g,"الموثوقية",x0+4,y-H-8,{s:11,rtl:true,a:"left",c:C.hyd});
    const tx=x0+(x1-x0)*Math.min(3,st.tt/st.eta)/3; lline(g,[[tx,y],[tx,y-H]],C.muted,1.2,[4,3]); ltx(g,"R = "+nf(st.r*100,0)+" %  ·  "+st.cls,r.x+r.w*0.5,r.y+r.h*0.08,{s:14,w:700,rtl:true}); ltx(g,"MTTF = "+nf(st.mttf,0)+" h",r.x+r.w*0.5,r.y+r.h*0.94,{s:12,m:true,c:C.muted}); },
  plot(st){ return {x:[0,3],y:[0,5],xl:"الزمن ÷ η",yl:"h(t) × η",curves:[{f:x=>Math.min(5,st.hz(x,0.6)),c:"gear",x:[0.02,3]},{f:x=>st.hz(x,1),c:"hyd"},{f:x=>Math.min(5,st.hz(x,3.5)),c:"power"}],leg:[{c:"gear",t:"β 0.6"},{c:"hyd",t:"β 1"},{c:"power",t:"β 3.5"}],vl:[{x:Math.min(3,st.tt/st.eta),c:"muted",t:"الآن"}]}; },
  ro(st){ return [["الموثوقية R(t)",nf(st.r*100,1)+" %"],["احتمال الفشل",nf(st.F*100,1)+" %"],["معدل الفشل الآن",sci(st.h,2)+" /h"],["متوسط العمر MTTF",nf(st.mttf,0)+" h"],["النمط",st.cls]]; },
  eq:["R(t) = exp[ −(t/η)^β ]","h(t) = (β/η)(t/η)^(β−1)","MTTF = η Γ(1 + 1/β)"],
  note:["منحنى الحوض الكامل يجمع ثلاثة توزيعات ويبل مختلفة β؛ هنا نعرض كل واحدة منها منفردة.","تقدّر قيم η وβ من بيانات التشغيل بتقنيات إحصائية، وتتطلب بيانات كافية."],
  quiz:[{q:"إذا كانت β = 1 فمعدل الفشل:",o:["ثابت","يرتفع","ينخفض"],a:0,why:"h = 1/η."},
        {q:"الاستبدال الوقائي مجدٍ عندما:",o:["β أكبر من 1 بوضوح","β أقل من 1","β = 1"],a:0,why:"لأن معدل الفشل يرتفع مع العمر."}],
  ref:"الموضوع: تحليل الموثوقية وتوزيع ويبل (Reliability Analysis)."
});
