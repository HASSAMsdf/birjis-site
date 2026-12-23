/* ---------- Book 11: Jet Aircraft Systems (1/3): hydraulics and landing gear ---------- */
/* a vertical cylinder: x centre, y top, width w, height h; fluid fills from the bottom; the piston sits at fraction pos (0 top, 1 bottom) of the height */
function ayCyl(g,x,y,w,h,pos,C,o){ o=o||{}; const py=y+h*clamp(pos,0,1);
  g.fillStyle=mixC(C.panel,C.hyd,0.35); g.fillRect(x-w/2,py,w,y+h-py);
  g.strokeStyle=C.ink; g.lineWidth=1.3; g.strokeRect(x-w/2,y,w,h);
  g.fillStyle=mixC(C.panel,C.struct,0.8); g.fillRect(x-w/2+1,py-5,w-2,7); g.strokeRect(x-w/2+1,py-5,w-2,7);
  lline(g,[[x,py-5],[x,y-(o.rod||18)]],C.ink,o.rw||3); }
/* ---- 1 ---- */
/* the areas, the force and the stroke are example values (no public source gives those of the Cessna's brakes); the parts are those of its manual: a master cylinder at each pilot pedal, one line, one single-disc brake on each main wheel */
LK("asy",{
  ar:"قانون باسكال: الرافعة الهيدروليكية", en:"Pascal's law and the hydraulic jack",
  alt:"دواسة تضغط مكبساً صغيراً، والسائل ينقل الضغط إلى مكبس أكبر يضغط بطانة على قرص الفرامل، ومنحنى القوة الناتجة مع مساحة المكبس الكبير",
  intro:["السائل لا ينضغط تقريباً، وأي ضغط يُطبَّق عليه ينتقل بالقيمة نفسها إلى كل نقطة فيه. هذا قانون باسكال، وعليه تعمل فرامل السيسنا: تضغط أعلى الدواسة، فتدفع الأسطوانة الرئيسية السائل إلى الكالبر عند العجلة.",
         "المكبس الصغير عند الدواسة يصنع ضغطاً p = F₁/A₁، والمكبس الأكبر في الكالبر يحوّله إلى قوة F₂ = p·A₂. القوة تكبر بنسبة المساحتين. لا شيء مجاني: حجم السائل ثابت، فيتحرك المكبس الكبير مسافة أصغر بالنسبة نفسها، والشغل المبذول يساوي الشغل الناتج."],
  ctl:[{k:"A1",ar:"مساحة مكبس الدواسة",min:1,max:6,step:0.1,v:2.5,f:v=>nf(v,1)+" cm²"},{k:"A2",ar:"مساحة مكبس الكالبر",min:5,max:40,step:1,v:20,f:v=>nf(v,0)+" cm²"},{k:"F1",ar:"القوة على مكبس الدواسة",min:50,max:1000,step:10,v:300,f:v=>nf(v,0)+" N"},{k:"s1",ar:"شوط مكبس الدواسة",min:2,max:30,step:1,v:16,f:v=>nf(v,0)+" mm"}],
  pre:[{ar:"فرامل خفيفة (مثال)",set:{A1:2.5,A2:20,F1:300,s1:16}},{ar:"قدم أقوى",set:{F1:700}},{ar:"مكبس كالبر أكبر",set:{A2:36}}],
  calc(st){ st.p=st.F1/(st.A1*1e-4); st.F2=st.p*st.A2*1e-4; st.gain=st.A2/st.A1; st.s2=st.s1/st.gain; st.W=st.F1*st.s1*1e-3; },
  scene(g,r,st,C){ const ph=(Math.sin(st.t*1.6)+1)/2, base=r.y+r.h*0.84, hh=r.h*0.3, top=base-hh, w1=14+22*Math.sqrt(st.A1/6), w2=22+Math.min(r.w*0.24,44*Math.sqrt(st.A2/40)), x1=r.x+r.w*0.19, x2=r.x+r.w*0.68;
    g.fillStyle=mixC(C.panel,C.hyd,0.35); g.fillRect(x1,base-6,x2-x1,12); g.strokeStyle=C.ink; g.lineWidth=1.2; g.strokeRect(x1,base-6,x2-x1,12);
    const p1=0.14+0.5*ph, y1=top+hh*p1, my=clamp(0.5*hh/Math.max(1,st.gain),2,12), y2=top+hh*0.34+my*(1-ph), yp=y1-hh*0.8;   /* the caliper piston moves less: the ratio of the areas */
    ayCyl(g,x1,top,w1,hh,p1,C,{rod:0.01}); lline(g,[[x1,y1-5],[x1,yp]],C.ink,3); lline(g,[[x1-15,yp+7],[x1+15,yp-7]],C.struct,6); ltx(g,"الدواسة",x1+20,yp-1,{s:10,a:"left",rtl:false,c:C.muted});
    larrow(g,x1,yp-32,x1,yp-7,C.power,2.6,9); ltx(g,"F₁ = "+nf(st.F1,0)+" N",x1,yp-42,{s:11,w:600,c:C.power,m:true});
    ayCyl(g,x2,top,w2,hh,(y2-top)/hh,C,{rod:0.01}); const yd=top-20, cal=mixC(C.panel,C.struct,0.55), pad=mixC(C.panel,C.power,0.45), bx=x2-w2/2;
    g.fillStyle=mixC(C.panel,C.struct,0.8); g.fillRect(x2-w2*0.22,yd+18+my*(1-ph),w2*0.44,y2-5-(yd+18+my*(1-ph)));   /* piston rod up to the lining */
    g.fillStyle=cal; g.fillRect(bx-9,yd-19,8,top+8-(yd-19)); g.fillRect(bx-9,yd-19,w2+9,8); g.strokeStyle=C.ink; g.strokeRect(bx-9,yd-19,w2+9,8);
    g.fillStyle=pad; g.fillRect(bx+3,yd-10,w2-6,9); g.strokeRect(bx+3,yd-10,w2-6,9); g.fillRect(bx+3,yd+10+my*(1-ph),w2-6,8); g.strokeRect(bx+3,yd+10+my*(1-ph),w2-6,8);
    const xr=r.x+r.w*1.0; g.fillStyle=mixC(C.panel,C.ink,0.45); g.fillRect(bx+2,yd,xr-bx-2,9); g.strokeRect(bx+2,yd,xr-bx-2,9); for(let i=0;i<4;i++){ const q=((st.t*0.5+i/4)%1); lline(g,[[bx+2+(xr-bx-2)*q,yd+1],[bx+2+(xr-bx-2)*q,yd+8]],C.panel,1.5); }
    ltx(g,"القرص",xr,yd+20,{s:10,a:"right",c:C.muted}); larrow(g,x2,yd+44,x2,yd+22,C.ctrl,2.4,8);
    ltx(g,"F₂ = "+nf(st.F2,0)+" N",x2+4,yd-31,{s:11,w:600,c:C.ctrl,m:true}); ltx(g,"p = "+nf(st.p*1e-5,1)+" bar",(x1+x2)/2,base+20,{s:12,w:600,m:true,c:C.hyd}); },
  plot(st){ const mx=Math.max(1,st.p*40e-4/1000*1.05); return {x:[5,40],y:[0,mx],xl:"A₂ (cm²)",yl:"F₂ (kN)",curves:[{f:a=>st.p*a*1e-4/1000,c:"hyd"}],dots:[{x:st.A2,y:st.F2/1000,c:"power"}]}; },
  ro(st){ return [["الضغط p",nf(st.p*1e-5,1)+" bar ("+nf(st.p/6894.76,0)+" psi)"],["القوة الناتجة F₂",nf(st.F2,0)+" N"],["تضخيم القوة",nf(st.gain,1)+" ×"],["شوط مكبس الكالبر",nf(st.s2,2)+" mm"],["الشغل المبذول = الناتج",nf(st.W,1)+" J"]]; },
  eq:["p = F₁ / A₁","F₂ = p · A₂ = F₁ · A₂ / A₁","s₂ = s₁ · A₁ / A₂","F₁ s₁ = F₂ s₂"],
  note:["المساحات والقوة والشوط هنا أرقام مثال لتوضيح القانون، وليست أرقام فرامل السيسنا. حدود البطانات والقرص في دليل صيانة الطائرة.","الرافعة تضخّم القوة وتخسر المسافة بالنسبة نفسها؛ لا تضيف طاقة. الطاقة الداخلة والخارجة متساوية إذا أهملنا الاحتكاك.","في السيسنا لا توجد مضخة هيدروليك: القوة كلها من قدمك. عند كل دواسة من دواستي الطيار أسطوانة رئيسية تغذي فرامل العجلة التي في جهتها، ودواستا الراكب الأمامي مربوطتان بهما. القلابات كهربائية، والعجلات ثابتة لا تُرفع.","القانون يفترض سائلاً لا ينضغط. إذا دخل هواء في الخط انضغط الهواء بدل أن يندفع المكبس، فتصير الدواسة إسفنجية. هذه علامة تحتاج إلى فني."],
  quiz:[{q:"ضاعفنا مساحة مكبس الكالبر وبقيت القوة على الدواسة كما هي. تصبح القوة على البطانة:",o:["ضعف القيمة","نصف القيمة","كما هي"],a:0,why:"F₂ = p·A₂، والضغط p لم يتغير."},
        {q:"ماذا يحدث لشوط مكبس الكالبر حين تكبر مساحته؟",o:["يقصر","يطول","لا يتغير"],a:0,why:"حجم السائل المزاح ثابت، فتقل المسافة بنسبة المساحتين."}],
  show:{ar:"اعرض الأسطوانة الرئيسية للفرامل على الطائرة",c7:["brake_master_cylinder","disc_brake"]},
  ref:"الموضوع: مبادئ الهيدروليك (Hydraulic Systems)."
});
/* ---- 2 ---- */
LK("asy",{
  ar:"المشغّل الهيدروليكي: القوة والسرعة", en:"Hydraulic actuator force and speed",
  alt:"أسطوانة مشغّل بمكبس وساق تتحرك بسرعة تتناسب مع التدفق، وخطان لقوة الدفع والسحب مع الضغط",
  intro:["الأسطوانة تحوّل ضغط السائل إلى قوة، وتحوّل تدفقه إلى سرعة. قوة الدفع F = p·A، وسرعة الحركة v = Q/A. المساحة الأكبر تعطي قوة أكبر لكنها تحتاج تدفقاً أكبر لتتحرك بالسرعة نفسها.",
         "عند السحب تنقص المساحة الفعالة بمساحة الساق، فتكون قوة السحب أقل من قوة الدفع، وتكون السرعة أعلى لنفس التدفق. لهذا تُصمَّم أحمال الطائرة (جهاز الهبوط، القلابات) مع مراعاة اتجاه الحركة."],
  ctl:[{k:"D",ar:"قطر المكبس",min:30,max:160,step:1,v:80,f:v=>nf(v,0)+" mm"},{k:"d",ar:"قطر الساق",min:15,max:70,step:1,v:40,f:v=>nf(v,0)+" mm"},{k:"p",ar:"ضغط النظام",min:100,max:350,step:5,v:207,f:v=>nf(v,0)+" bar"},{k:"Q",ar:"التدفق",min:5,max:100,step:1,v:30,f:v=>nf(v,0)+" L/min"}],
  pre:[{ar:"3000 psi",set:{p:207}},{ar:"5000 psi",set:{p:345}}],
  calc(st){ st.d=Math.min(st.d,st.D*0.9); const A=Math.PI/4*(st.D*1e-3)**2, Ar=Math.PI/4*(st.d*1e-3)**2, p=st.p*1e5, Q=st.Q/60000; st.Fe=p*A; st.Fr=p*(A-Ar); st.ve=Q/A; st.vr=Q/(A-Ar); st.P=p*Q; },
  scene(g,r,st,C){ const cy=r.y+r.h*0.45, x0=r.x+r.w*0.08, L=r.w*0.5, ph=(st.t*0.35)%2, f=ph<1?ph:2-ph, hh=r.h*0.2, rod=hh*st.d/Math.max(st.D,1)*0.9;
    g.fillStyle=mixC(C.panel,C.hyd,0.3); g.fillRect(x0,cy-hh/2,L,hh); g.strokeStyle=C.ink; g.lineWidth=1.3; g.strokeRect(x0,cy-hh/2,L,hh);
    const px=x0+L*(0.1+0.8*f); g.fillStyle=mixC(C.panel,C.struct,0.8); g.fillRect(px-4,cy-hh/2+1,8,hh-2); g.strokeRect(px-4,cy-hh/2+1,8,hh-2);
    g.fillStyle=mixC(C.panel,C.struct,0.6); g.fillRect(px,cy-rod/2,x0+L+r.w*0.3-px,rod); g.strokeRect(px,cy-rod/2,x0+L+r.w*0.3-px,rod);
    const dir=ph<1?1:-1, F=ph<1?st.Fe:st.Fr; larrow(g,x0+L+r.w*0.3,cy-hh*0.9,x0+L+r.w*0.3+dir*Math.min(60,10+Math.log10(F)*8),cy-hh*0.9,C.power,2.6,9);
    ltx(g,(ph<1?"دفع: ":"سحب: ")+nf(F/1000,1)+" kN  ·  "+nf((ph<1?st.ve:st.vr)*1000,0)+" mm/s",r.x+r.w*0.5,r.y+r.h*0.14,{s:12,w:600,rtl:true,c:C.power});
    ltx(g,"p = "+nf(st.p,0)+" bar",x0+L*0.5,cy+hh*0.9,{s:11,m:true,c:C.hyd}); },
  plot(st){ const A=Math.PI/4*(st.D*1e-3)**2, Ar=Math.PI/4*(st.d*1e-3)**2, mx=A*350e5/1000*1.05; return {x:[100,350],y:[0,mx],xl:"الضغط bar",yl:"القوة kN",curves:[{f:x=>A*x*1e5/1000,c:"power"},{f:x=>(A-Ar)*x*1e5/1000,c:"hyd",dash:[5,4]}],leg:[{c:"power",t:"دفع"},{c:"hyd",t:"سحب",dash:[5,4]}],dots:[{x:st.p,y:st.Fe/1000,c:"power"},{x:st.p,y:st.Fr/1000,c:"hyd"}]}; },
  ro(st){ return [["قوة الدفع",nf(st.Fe/1000,1)+" kN"],["قوة السحب",nf(st.Fr/1000,1)+" kN"],["سرعة الدفع",nf(st.ve*1000,0)+" mm/s"],["سرعة السحب",nf(st.vr*1000,0)+" mm/s"],["القدرة الهيدروليكية p·Q",nf(st.P/1000,1)+" kW"]]; },
  eq:["F = p · A","v = Q / A","A_سحب = A_مكبس − A_ساق","P = p · Q"],
  note:["القدرة هي القوة × السرعة = p·Q، ولا تتغير بين الدفع والسحب. ما يتغير هو التقسيم بين القوة والسرعة.","الضغط الأعلى يعطي قوة أكبر من أسطوانة أصغر، وهذا سبب انتقال الطائرات الحديثة إلى 5000 psi."],
  quiz:[{q:"لماذا قوة السحب أقل من قوة الدفع عند نفس الضغط؟",o:["لأن الساق تشغل جزءاً من مساحة المكبس","لأن الضغط ينخفض","لأن الاحتكاك أكبر"],a:0,why:"المساحة الفعالة عند السحب A − A_ساق."},
        {q:"ماذا يحدث للسرعة إذا زاد التدفق وبقيت الأسطوانة نفسها؟",o:["تزداد","تقل","لا تتغير"],a:0,why:"v = Q/A."}],
  show:{ar:"اعرض مشغّل رفع جهاز الهبوط",fn:()=>lrnSel("gear_actuator")},
  ref:"الموضوع: المشغّلات الهيدروليكية الخطية (Linear Actuators)."
});
/* ---- 3 ---- */
LK("asy",{
  ar:"المراكم: مخزن الضغط بغاز النيتروجين", en:"The hydraulic accumulator",
  alt:"وعاء بجدار مرن يفصل غاز النيتروجين عن السائل، ومنحنى الضغط مع حجم الغاز مع نطاق الضغط العامل",
  intro:["المراكم وعاء نصفه غاز نيتروجين مضغوط ونصفه سائل. حين ينخفض ضغط النظام فجأة يدفع الغاز السائل إلى المشغّلات، فيسد الفرق ويخفف الصدمات ويحمي المضخة من التذبذب.",
         "الغاز يتبع قانون p·Vᵏ = ثابت. التفريغ البطيء قريب من ثبات الحرارة (k ≈ 1)، والتفريغ السريع أقرب لانعدام تبادل الحرارة (k ≈ 1.4) فيعطي سائلاً أقل. الضغط المسبق في الغاز يجب أن يبقى أقل من أدنى ضغط عامل، وإلا لم يعد يعطي شيئاً."],
  ctl:[{k:"V0",ar:"حجم الوعاء",min:0.5,max:10,step:0.1,v:3,f:v=>nf(v,1)+" L"},{k:"p0",ar:"الضغط المسبق للغاز",min:40,max:200,step:5,v:100,f:v=>nf(v,0)+" bar"},{k:"pmin",ar:"أدنى ضغط عامل",min:110,max:250,step:5,v:150,f:v=>nf(v,0)+" bar"},{k:"pmax",ar:"أعلى ضغط عامل",min:160,max:350,step:5,v:207,f:v=>nf(v,0)+" bar"}],
  tog:[{k:"fast",ar:"تفريغ سريع (k = 1.4)",v:false}],
  calc(st){ st.k=st.fast?1.4:1; const p0=st.p0, pmin=Math.max(st.pmin,p0+5), pmax=Math.max(st.pmax,pmin+5); st.pn=pmin; st.px=pmax; st.vg=p=>st.V0*Math.pow(p0/p,1/st.k);
    st.dV=st.vg(pmin)-st.vg(pmax); st.ratio=st.dV/st.V0; st.ok=st.p0<st.pmin; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, w=r.w*0.34, top=r.y+r.h*0.12, h=r.h*0.72, ph=(Math.sin(st.t*1.2)+1)/2, p=st.px+(st.pn-st.px)*ph, gv=clamp(st.vg(p)/st.V0,0.05,1), yg=top+h*(1-gv);
    g.fillStyle=mixC(C.panel,C.hyd,0.35); g.fillRect(cx-w/2,top,w,h); g.fillStyle=mixC(C.panel,C.ctrl,0.35); g.fillRect(cx-w/2,top,w,yg-top);
    g.strokeStyle=C.ink; g.lineWidth=1.4; g.beginPath(); g.ellipse(cx,top,w/2,10,0,Math.PI,0); g.lineTo(cx+w/2,top+h); g.lineTo(cx-w/2,top+h); g.closePath(); g.stroke();
    lline(g,[[cx-w/2,yg],[cx+w/2,yg]],C.ink,2); ltx(g,"غاز N₂",cx,(top+yg)/2+4,{s:12,w:600,rtl:true}); ltx(g,"سائل",cx,(yg+top+h)/2,{s:12,w:600,rtl:true});
    lline(g,[[cx,top+h],[cx,top+h+18]],C.hyd,5); ltx(g,"p = "+nf(p,0)+" bar",cx,r.y+8,{s:12,w:600,m:true,c:C.hyd}); },
  plot(st){ const V=st.V0; return {x:[0,V],y:[0,360],xl:"حجم الغاز L",yl:"الضغط bar",curves:[{f:v=>st.p0*Math.pow(V/v,st.k),c:"ctrl",x:[V*0.08,V]}],hband:[{y0:st.pn,y1:st.px,c:"hyd",a:0.18}],hl:[{y:st.p0,c:"muted",t:"الشحن المسبق"}],dots:[{x:st.vg(st.px),y:st.px,c:"power"},{x:st.vg(st.pn),y:st.pn,c:"gear"}]}; },
  ro(st){ return [["سائل مفيد عند التفريغ",nf(st.dV,2)+" L"],["نسبة من حجم الوعاء",nf(st.ratio*100,0)+" %"],["حجم الغاز عند أعلى ضغط",nf(st.vg(st.px),2)+" L"],["حجم الغاز عند أدنى ضغط",nf(st.vg(st.pn),2)+" L"],["الحالة",st.ok?"الشحن المسبق مناسب":"الشحن المسبق عالٍ: المراكم لا يعمل"]]; },
  eq:["p₀ V₀ᵏ = p V ᵏ","V(p) = V₀ (p₀/p)^(1/k)","ΔV = V(p_min) − V(p_max)"],
  note:["الشحن المسبق يُفحص والمراكم فارغ من السائل؛ التسرب البطيء للنيتروجين يقلل السائل المفيد تدريجياً.","اختيار الشحن المسبق قريباً من 0.6–0.9 من أدنى ضغط عامل يعطي أكبر سائل مفيد عملياً."],
  quiz:[{q:"أي التفريغين يعطي سائلاً أكثر؟",o:["البطيء (k قريب من 1)","السريع (k = 1.4)","متساويان"],a:0,why:"في التفريغ السريع يبرد الغاز ويفقد جزءاً من الضغط فيدفع سائلاً أقل."},
        {q:"إذا ارتفع الشحن المسبق فوق أدنى ضغط عامل:",o:["يتوقف المراكم عن تزويد السائل في نطاق العمل","يزداد السائل المفيد","لا يتأثر"],a:0,why:"الغاز لا يتمدد حين يكون الضغط الخارجي أعلى من شحنه."}],
  show:{ar:"اعرض المراكم",fn:()=>lrnSel("hyd_accumulator")},
  ref:"الموضوع: مراكمات الهيدروليك وتذبذب الضغط (Accumulators)."
});
/* ---- 4 ---- */
/* 0.62 L/min is the 9.9 gal/h of the cruise table (perf.cruise_table: 6,000 ft, 2,600 RPM, 73 %; its rows above 75 % are printed for interpolation only); 719 kg/m3 is 6 lb per US gallon; the bore, the length, the viscosity and the 0.5 m between the tank and the pump are example values */
const ayFr=Re=>Re<2300?64/Re:Re>4000?0.316/Math.pow(Re,0.25):64/2300+(0.316/Math.pow(4000,0.25)-64/2300)*(Re-2300)/1700, ayPa=v=>v<1000?nf(v,0)+" Pa":nf(v/1000,1)+" kPa";
LK("asy",{
  ar:"فقد الضغط في الأنابيب", en:"Pressure drop in hydraulic lines",
  alt:"خزان جناح ينزل منه الوقود في أنبوب إلى مضخة المحرك مع تدرّج لون يدل على هبوط الضغط، ومنحنى هبوط الضغط مع قطر الأنبوب",
  intro:["السائل الذي يجري في أنبوب يفقد جزءاً من ضغطه بالاحتكاك. مثالنا خط الوقود في السيسنا: ينزل البنزين من خزان الجناح بالجاذبية إلى المنتقي ثم إلى مضخة المحرك. فقد الضغط يزيد مع طول الخط ومع السرعة، ويزيد كثيراً حين يضيق الأنبوب.",
         "المعيار هو رقم رينولدز Re = v·D/ν. أقل من نحو 2300 يكون الجريان طبقياً وعامل الاحتكاك 64/Re، وأعلى من نحو 4000 يصبح مضطرباً. ما دام الفقد أصغر من ضغط عمود الوقود ρ·g·h بين الخزان والمضخة تكفي الجاذبية وحدها."],
  ctl:[{k:"D",ar:"القطر الداخلي",min:3,max:12,step:0.5,v:8,f:v=>nf(v,1)+" mm"},{k:"Q",ar:"التدفق",min:0.2,max:1.5,step:0.01,v:0.62,f:v=>nf(v,2)+" L/min"},{k:"Lm",ar:"طول الخط",min:1,max:6,step:0.5,v:4,f:v=>nf(v,1)+" m"},{k:"nu",ar:"اللزوجة الحركية",min:0.5,max:1,step:0.05,v:0.7,f:v=>nf(v,2)+" cSt"}],
  pre:[{ar:"تطواف السيسنا",set:{Q:0.62,D:8}},{ar:"خط ضيّق",set:{Q:0.62,D:5}},{ar:"خط شبه مسدود",set:{Q:0.62,D:3}}],
  calc(st){ const Q=st.Q/60000, nu=st.nu*1e-6, rho=719, V=d=>Q/(Math.PI/4*d*d), D=st.D*1e-3; st.v=V(D); st.Re=st.v*D/nu; st.dpf=d=>{ const Dd=d*1e-3, vv=V(Dd); return ayFr(vv*Dd/nu)*(st.Lm/Dd)*rho*vv*vv/2; }; st.dp=st.dpf(st.D); st.head=rho*G0*0.5; },
  scene(g,r,st,C){ const xa=r.x+r.w*0.24, xb=r.x+r.w*0.86, y0=r.y+r.h*0.35, y1=r.y+r.h*0.68, hh=clamp(st.D*1.7,5,22), loss=clamp(st.dp/st.head,0,1), La=y1-y0, Lt=La+xb-xa, P=q=>{ const d=q*Lt; return d<La?[xa,y0+d]:[xa+d-La,y1]; };
    g.fillStyle=mixC(C.panel,C.fuel,0.15); g.fillRect(r.x+r.w*0.03,y0-r.h*0.16,r.w*0.42,r.h*0.16); g.fillStyle=mixC(C.panel,C.fuel,0.6); g.fillRect(r.x+r.w*0.03,y0-r.h*0.11,r.w*0.42,r.h*0.11); g.strokeStyle=C.ink; g.lineWidth=1.3; g.strokeRect(r.x+r.w*0.03,y0-r.h*0.16,r.w*0.42,r.h*0.16); ltx(g,"خزان الجناح",r.x+r.w*0.24,y0-r.h*0.085,{s:10,w:600,rtl:true});
    for(let i=0;i<60;i++){ const a=P(i/60), b=P((i+1.15)/60); lline(g,[a,[a[0]===xa&&b[0]!==xa?xa:b[0],a[0]===xa&&b[0]!==xa?y1:b[1]],b],mixC(C.panel,C.fuel,0.95-0.8*loss*i/60),hh); }
    const n=16; for(let i=0;i<n;i++){ const q=P((st.t*0.35*Math.min(2,0.3+st.v)+i/n)%1), k=(((i*37)%11)/11-0.5)*hh*0.6; ldot(g,q[0]+(q[1]<y1?k:0),q[1]+(q[1]<y1?0:k),1.8,C.ink,0.75); }
    g.fillStyle=mixC(C.panel,C.struct,0.7); g.beginPath(); g.arc(xb,y1,17,0,Math.PI*2); g.fill(); g.strokeStyle=C.ink; g.stroke(); ltx(g,"المضخة",xb-2,y1-26,{s:10,rtl:true});
    const xh=r.x+r.w*0.52; larrow(g,xh,(y0+y1)/2-4,xh,y0-3,C.muted,1.2,6); larrow(g,xh,(y0+y1)/2+4,xh,y1-hh/2-3,C.muted,1.2,6); ltx(g,"0.5 m",xh+6,(y0+y1)/2,{s:10,m:true,a:"left",c:C.muted});
    ltx(g,"v = "+nf(st.v,2)+" m/s · Re = "+nf(st.Re,0),r.x+r.w*0.5,r.y+r.h*0.05,{s:11,w:600,m:true}); ltx(g,"Δp = "+ayPa(st.dp),r.x+r.w*0.5,y1+30,{s:12,w:600,m:true,c:st.dp>st.head?C.power:C.hyd}); ltx(g,st.dp>st.head?"الجاذبية لا تكفي":"الجاذبية تكفي",r.x+r.w*0.5,y1+50,{s:12,w:600,rtl:true,c:st.dp>st.head?C.power:C.hyd}); },
  plot(st){ return {x:[3,12],y:[1,3e5],log:true,xt:[3,6,9,12],xl:"القطر mm",yl:"الفقد Pa",curves:[{f:st.dpf,c:"hyd"}],hl:[{y:st.head,c:"power",t:"ضغط العمود"}],dots:[{x:st.D,y:Math.max(1.05,st.dp),c:"power"}]}; },
  ro(st){ return [["السرعة",nf(st.v,2)+" m/s"],["رقم رينولدز",nf(st.Re,0)],["نوع الجريان",st.Re<2300?"طبقي":st.Re>4000?"مضطرب":"انتقالي"],["هبوط الضغط",ayPa(st.dp)],["ضغط عمود الوقود (0.5 m)",ayPa(st.head)],["الحالة",st.dp>st.head?"الجاذبية لا تكفي":"الجاذبية تكفي"]]; },
  eq:["Re = v D / ν","Δp = f (L/D) (ρ v²/2)","f = 64/Re (طبقي) ،  f ≈ 0.316 Re^−0.25 (مضطرب ناعم)"],
  note:["تقليل القطر إلى النصف يزيد الفقد نحو ‏16 ضعفاً في الجريان الطبقي، ونحو ‏27 ضعفاً في المضطرب بنفس التدفق.","تدفق البداية هو استهلاك التطواف في جدول الدليل: 9.9 غالون في الساعة عند 6,000 قدم و2,600 دورة (73% من القدرة)، أي 0.62 لتر في الدقيقة. أما قطر الخط وطوله ولزوجة البنزين وفرق الارتفاع 0.5 متر فأرقام مثال.","الخط الحقيقي فيه منتقٍ ومصفاة وصمامات، وكل واحد منها يضيف فقداً لم نحسبه هنا. المصفاة المسدودة تشبه خطاً أضيق: يقل الضغط عند المضخة وقد يضعف التدفق. لذلك تُسحب عينة وقود من نقاط التصريف قبل الطيران."],
  quiz:[{q:"ماذا يحدث لفقد الضغط إذا ضاق الأنبوب مع بقاء التدفق ثابتاً؟",o:["يزداد بسرعة كبيرة","يقل","لا يتغير"],a:0,why:"السرعة تزداد مع تقلص المساحة، والفقد يعتمد على v² وعلى 1/D."},
        {q:"أي رقم رينولدز يدل على جريان طبقي؟",o:["1500","8000","50000"],a:0,why:"الجريان طبقي تحت نحو 2300."}],
  ref:"الموضوع: ميكانيكا الموائع في الأنابيب (Pipe Flow)."
});
/* ---- 5 ---- */
LK("asy",{
  ar:"ضغط النظام: 3000 أم 5000 psi؟", en:"System pressure level and weight",
  alt:"منحنى كتلة الأنابيب والسائل مع ضغط النظام لنفس القدرة، مع خطين عند 3000 و5000 psi",
  intro:["لنقل القدرة نفسها بتدفق أقل نرفع الضغط، لأن القدرة P = p·Q. تدفق أقل يعني أنابيب أنحف وسائلاً أقل وخزاناً أصغر. لهذا اعتمدت الطائرة الكبيرة الحديثة 5000 psi بينما بقيت طائرات كثيرة عند 3000 psi.",
         "لكن الجدار يجب أن يتحمل ضغطاً أعلى، فيزداد سمكه (t ≈ p·D/2σ)، وتصير الأختام والمضخات أدق وأغلى. المحصلة أن الكتلة الكلية تقل بارتفاع الضغط حتى حد، ثم يتباطأ التحسن."],
  ctl:[{k:"P",ar:"القدرة المنقولة",min:5,max:150,step:5,v:50,f:v=>nf(v,0)+" kW"},{k:"p",ar:"ضغط النظام",min:150,max:400,step:5,v:207,f:v=>nf(v,0)+" bar"},{k:"vm",ar:"السرعة المسموحة",min:3,max:8,step:0.5,v:5,f:v=>nf(v,1)+" m/s"},{k:"Ld",ar:"طول الخطوط الكلي",min:100,max:600,step:10,v:300,f:v=>nf(v,0)+" m"}],
  pre:[{ar:"3000 psi",set:{p:207}},{ar:"5000 psi",set:{p:345}}],
  calc(st){ const mass=p=>{ const Q=st.P*1e3/(p*1e5), D=Math.sqrt(4*Q/(Math.PI*st.vm)), t=Math.max(0.0005,p*1e5*D/(2*300e6)), mt=Math.PI*D*t*4500, mf=Math.PI/4*D*D*1000; return {Q,D,t,mt,mf,m:(mt+mf)*st.Ld}; }; st.f=mass; const o=mass(st.p); Object.assign(st,{Q:o.Q*60000,Dd:o.D*1000,t:o.t*1000,mt:o.mt*st.Ld,mf:o.mf*st.Ld,mtot:o.m}); st.m3=mass(207).m; st.m5=mass(345).m; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, y=r.y+r.h*0.46, Dd=clamp(st.Dd*4.4,20,r.h*0.4), wall=clamp(st.t*12,3,Dd*0.4);
    g.fillStyle=mixC(C.panel,C.struct,0.8); g.beginPath(); g.arc(cx,y,Dd/2+wall,0,Math.PI*2); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.2; g.stroke();
    g.fillStyle=mixC(C.panel,C.hyd,0.55); g.beginPath(); g.arc(cx,y,Dd/2,0,Math.PI*2); g.fill(); g.stroke();
    ltx(g,"D = "+nf(st.Dd,1)+" mm",cx,y+Dd/2+wall+18,{s:12,m:true}); ltx(g,"جدار "+nf(st.t,2)+" mm",cx,y+Dd/2+wall+34,{s:12,rtl:true,c:C.muted});
    ltx(g,"Q = "+nf(st.Q,0)+" L/min",cx,r.y+r.h*0.1,{s:12,w:600,m:true,c:C.hyd}); ltx(g,"كتلة الخطوط ≈ "+nf(st.mtot,0)+" kg",cx,r.y+r.h*0.9,{s:13,w:600,rtl:true,c:C.power}); },
  plot(st){ const hi=st.f(150).m*1.05; return {x:[150,400],y:[0,hi],xl:"الضغط bar",yl:"كتلة الخطوط kg",curves:[{f:p=>st.f(p).m,c:"hyd"}],vl:[{x:207,c:"muted",t:"3000 psi"},{x:345,c:"muted",t:"5000 psi"}],dots:[{x:st.p,y:st.mtot,c:"power"}]}; },
  ro(st){ return [["التدفق المطلوب",nf(st.Q,0)+" L/min"],["قطر الأنبوب",nf(st.Dd,1)+" mm"],["سمك الجدار",nf(st.t,2)+" mm"],["كتلة المعدن + السائل",nf(st.mt,0)+" + "+nf(st.mf,0)+" kg"],["توفير 5000 مقابل 3000 psi",nf(st.m3-st.m5,0)+" kg"]]; },
  eq:["Q = P / p","D = √(4Q / π v)","t = p D / (2 σ)   (حد أدنى للسمك)","الكتلة = L (π D t ρₘ + π D² ρₛ / 4)"],
  note:["الأرقام مبسطة: σ = 300 MPa تقريباً مع هامش أمان، وسرعة محددة وسائل كثافته 1000 kg/m³. الغرض فهم الاتجاه لا حساب نظام حقيقي.","التوفير الفعلي في الطائرة أصغر لأن المضخات والمشغّلات وخزان السائل تتأثر أيضاً، لكنه يبقى أحد أسباب اختيار الضغط الأعلى."],
  quiz:[{q:"لماذا يقل التدفق المطلوب عند رفع ضغط النظام؟",o:["لأن القدرة تساوي الضغط × التدفق","لأن السائل يصبح أخف","لأن الأنابيب أطول"],a:0,why:"لنقل P ثابتة، رفع p يعني تدفقاً Q أقل."},
        {q:"ماذا يزيد عند رفع الضغط؟",o:["سمك جدار الأنبوب","قطر الأنبوب","طول الخطوط"],a:0,why:"السمك يتناسب مع p·D."}],
  ref:"الموضوع: اختيار مستوى الضغط في النظام الهيدروليكي."
});
/* ---- 6 ---- */
LK("asy",{
  ar:"سعة المضخة وطلب الأنظمة", en:"Pump capacity versus demand",
  alt:"مضخة يديرها صندوق تروس المحرك ومنحنى تدفقها مع سرعة المحرك مقابل خط الطلب",
  intro:["مضخة المحرك (EDP) تدور بصندوق تروس يتبع سرعة المحرك، وتدفقها الأقصى Q = D·N·η_v. عند الدوران البطيء، مثل الهبوط بقوة دفع منخفضة، قد لا يكفي التدفق لتشغيل كل المشغّلات معاً.",
         "حين يزيد الطلب عن السعة ينخفض الضغط ما لم يتدخل المراكم أو مضخة كهربائية أو وحدة نقل القدرة. لذلك يحدد المصممون الطلب الأعلى المحتمل (مثل مد العجلات والقلابات) ويتأكدون أن النظام يغطيه في أبطأ سرعة محرك متوقعة."],
  ctl:[{k:"Dp",ar:"إزاحة المضخة",min:20,max:80,step:1,v:40,f:v=>nf(v,0)+" cc/rev"},{k:"N",ar:"دوران صندوق التروس",min:2000,max:7000,step:100,v:3500,f:v=>nf(v,0)+" rpm"},{k:"ev",ar:"الكفاءة الحجمية",min:0.85,max:0.97,step:0.01,v:0.92,f:v=>nf(v*100,0)+" %"},{k:"dem",ar:"طلب الأنظمة",min:10,max:150,step:1,v:80,f:v=>nf(v,0)+" L/min"}],
  pre:[{ar:"محرك على الدوران البطيء",set:{N:2200,dem:80}},{ar:"قدرة الإقلاع",set:{N:6500,dem:80}}],
  calc(st){ st.cap=st.Dp*st.N*st.ev/1000; st.def=Math.max(0,st.dem-st.cap); st.acc=2; st.tac=st.def>0?st.acc*60/st.def:Infinity; st.mrg=st.cap-st.dem; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.3, cy=r.y+r.h*0.45, R=Math.min(r.w*0.2,r.h*0.28), a=st.t*st.N/700;
    g.fillStyle=mixC(C.panel,C.struct,0.6); g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.3; g.stroke();
    for(let i=0;i<7;i++){ const an=a+i*Math.PI*2/7; ldot(g,cx+Math.cos(an)*R*0.6,cy+Math.sin(an)*R*0.6,R*0.12,C.hyd); }
    ltx(g,"مضخة",cx,cy+R+16,{s:12,rtl:true}); ltx(g,nf(st.N,0)+" rpm",cx,cy,{s:11,m:true});
    const bx=r.x+r.w*0.62, bw=r.w*0.12, bh=r.h*0.62, by=r.y+r.h*0.14, mx=Math.max(st.cap,st.dem,10)*1.15;
    g.strokeStyle=C.ink; g.strokeRect(bx,by,bw,bh); g.fillStyle=mixC(C.panel,C.hyd,0.6); const hc=bh*st.cap/mx; g.fillRect(bx,by+bh-hc,bw,hc);
    const yd=by+bh-bh*st.dem/mx; lline(g,[[bx-8,yd],[bx+bw+8,yd]],C.power,2.4); ltx(g,"الطلب "+nf(st.dem,0),bx+bw+10,yd,{s:11,a:"left",rtl:true,c:C.power}); ltx(g,"السعة "+nf(st.cap,0),bx+bw/2,by+bh+16,{s:11,rtl:true,c:C.hyd});
    lline(g,[[cx+R,cy],[bx,cy]],C.hyd,4); },
  plot(st){ return {x:[2000,7000],y:[0,Math.max(60,st.Dp*7000*st.ev/1000*1.05)],xl:"دوران صندوق التروس rpm",yl:"التدفق L/min",curves:[{f:n=>st.Dp*n*st.ev/1000,c:"hyd"}],hl:[{y:st.dem,c:"power",t:"الطلب"}],dots:[{x:st.N,y:st.cap,c:"hyd"}]}; },
  ro(st){ return [["سعة المضخة",nf(st.cap,1)+" L/min"],["الطلب",nf(st.dem,0)+" L/min"],[st.mrg>=0?"فائض":"عجز",nf(Math.abs(st.mrg),1)+" L/min"],["مدة تغطية مراكم 2 L للعجز",isFinite(st.tac)?nf(st.tac,1)+" s":"لا حاجة"]]; },
  eq:["Q = D · N · η_v","العجز = الطلب − Q","مدة التغطية = ΔV_مراكم / العجز"],
  note:["مضخات الطائرات الحقيقية متغيرة الإزاحة وتقلل إزاحتها تلقائياً حين يقل الطلب، فلا تضيع طاقة بلا فائدة.","وجود مضخات كهربائية وPTU يعني أن النظام يبقى عاملاً حتى مع محرك واحد أو على الأرض."],
  quiz:[{q:"متى تكون سعة مضخة المحرك أقل؟",o:["عند دوران المحرك البطيء","عند الإقلاع","عند الرحلة المستوية فقط"],a:0,why:"Q تتناسب مع N."},
        {q:"ما دور المراكم عند العجز اللحظي؟",o:["يزوّد سائلاً مضغوطاً لسد الفرق","يرفع دوران المحرك","يخفض الطلب"],a:0,why:"يخزن سائلاً مضغوطاً ويطلقه عند هبوط الضغط."}],
  show:{ar:"اعرض مضخة المحرك",fn:()=>lrnSel("hyd_edp")},
  ref:"الموضوع: مضخات الهيدروليك متغيرة الإزاحة (Variable Displacement Pumps)."
});
/* ---- 7 ---- */
function aySimStrut(st){ const m=st.m, mg=m*G0, s=st.sm, f0=st.f0*mg, n=1.3, ko=st.ko, dt=0.0005; let x=0, v=st.v, E=0, Fm=0, xm=0; const F=(x,v)=>f0*Math.pow(1/Math.max(0.02,1-x/(1.1*s)),n)+ko*mg*Math.pow(v/3.05,2), tr=[[0,0,F(0,st.v)]];
  for(let i=0;i<9000&&v>0;i++){ const f=F(x,v); v-=f/m*dt; x+=v*dt; E+=f*v*dt; if(f>Fm) Fm=f; xm=Math.max(xm,x); if(i%2===0) tr.push([i*dt,x,f]); if(x>=s) break; }
  st.bot=xm>=s*0.999; st.xm=xm; st.Fm=Fm; st.ng=Fm/mg; st.eta=st.bot?0:0.5*m*st.v*st.v/Math.max(1,Fm*xm); st.tr=tr; st.Fg=x=>f0*Math.pow(1/Math.max(0.02,1-x/(1.1*s)),n); st.Tend=tr[tr.length-1][0]; }
/* 300 kg: about the largest share of the nosewheel standing at 2,550 lb: 2550 × (58.2 − 41.0) / 65 = 675 lb = 306 kg (wheel arms 58.2 and −6.8 in, forward limit 41.0 in). 2.6 m/s = 8.6 ft/s, the vertical speed 4.4 (W/S)^0.25 of 14 CFR 23.473 (limit.sink_fps). Stroke, air charge and damper are example values */
LK("asy",{
  ar:"الماصّ الزيتي: امتصاص صدمة الهبوط", en:"Oleo-pneumatic shock strut",
  alt:"دعامة عجلة الأنف تنضغط عند اللمس مع منحنى القوة مع الشوط يظهر مكوّن الهواء ومكوّن التخميد",
  intro:["في السيسنا دعامة زيتية واحدة: دعامة عجلة الأنف. فيها هواء مضغوط يعمل كنابض، وزيت يمر من فتحة ضيقة فيبدد الطاقة، وقوته تتناسب مع مربع السرعة. أما الساقان الرئيسيتان فمن فولاذ نابضي: تنثنيان عند اللمس بلا زيت ولا هواء، وتعيدان معظم الطاقة.",
         "عند اللمس يجب أن تُمتص طاقة النزول ½·m·v². أفضل حالة قوة ثابتة على طول الشوط، لأنها تمتص الطاقة بأقل قوة قصوى. الفتحة الضيقة جداً تعطي ذروة قوة في أول لحظة، والفتحة الواسعة تترك الهواء وحده يحمل آخر الشوط. وإذا انتهى الشوط قبل أن تضيع الطاقة ترتطم الدعامة بقاعها وتقفز القوة."],
  ctl:[{k:"m",ar:"الكتلة على الدعامة",min:50,max:600,step:10,v:300,f:v=>nf(v,0)+" kg"},{k:"v",ar:"معدل الهبوط الرأسي",min:0.3,max:3,step:0.05,v:0.6,f:v=>nf(v,2)+" m/s"},{k:"sm",ar:"شوط الدعامة",min:0.05,max:0.25,step:0.01,v:0.15,f:v=>nf(v*100,0)+" cm"},{k:"f0",ar:"شحن الهواء (من الوزن)",min:0.1,max:0.9,step:0.01,v:0.4,f:v=>nf(v,2)},{k:"ko",ar:"مخمّد الفتحة",min:0.1,max:5,step:0.05,v:3,f:v=>nf(v,2)+" ×"}],
  pre:[{ar:"نزول هادئ",set:{v:0.6,ko:3}},{ar:"هبوط شديد",set:{v:2.6,ko:3}},{ar:"هبوط شديد ومخمّد ضعيف",set:{v:2.6,ko:0.3}}],
  calc(st){ aySimStrut(st); },
  scene(g,r,st,C){ const T=st.Tend+0.35, ph=((st.t/9)%T), idx=Math.min(st.tr.length-1,Math.floor(ph/(st.Tend/Math.max(1,st.tr.length-1)))), x=ph>st.Tend?st.tr[st.tr.length-1][1]*Math.max(0,1-(ph-st.Tend)/0.35):st.tr[idx][1];
    const cx=r.x+r.w*0.46, gy=r.y+r.h*0.92, R=r.h*0.11, sc=r.h*0.14/st.sm, wy=gy-R, hing=wy-r.h*0.55, top=hing+x*sc, ink=C.ink;
    g.fillStyle=mixC(C.panel,C.struct,0.35); g.fillRect(r.x+r.w*0.06,gy,r.w*0.88,3);
    g.fillStyle="#2b3036"; g.beginPath(); g.arc(cx,wy,R,0,Math.PI*2); g.fill(); g.strokeStyle=C.muted; g.lineWidth=1.2; g.stroke(); g.fillStyle="#8b949c"; g.beginPath(); g.arc(cx,wy,R*0.42,0,Math.PI*2); g.fill();
    const yk=wy-R-8; g.fillStyle=mixC(C.panel,C.struct,0.8); g.strokeStyle=ink; [-1,1].forEach(q=>{ g.fillRect(cx+q*(R*0.55)-2.5,yk,5,wy-yk); }); g.fillRect(cx-R*0.55-2.5,yk-3,R*1.1+5,6);   /* the fork */
    g.fillStyle="#c9d2da"; g.fillRect(cx-6,top+10,12,yk-top-12); g.strokeRect(cx-6,top+10,12,yk-top-12);   /* the bright piston tube */
    const ch=r.h*0.25; g.fillStyle=mixC(C.panel,C.struct,0.35); g.fillRect(cx-12,top,24,ch); g.fillStyle=mixC(C.panel,C.ctrl,0.35); g.fillRect(cx-10,top+2,20,ch*0.36-x*sc*0.25); g.fillStyle=mixC(C.panel,C.hyd,0.7); g.fillRect(cx-10,top+2+ch*0.36-x*sc*0.25,20,ch*0.62-4+x*sc*0.25); g.strokeRect(cx-12,top,24,ch);
    ltx(g,"هواء",cx+18,top+ch*0.18,{s:10,a:"left",c:C.ctrl}); ltx(g,"زيت",cx+18,top+ch*0.65,{s:10,a:"left",c:C.hyd});
    const bw=r.w*0.5; g.fillStyle=mixC(C.panel,C.struct,0.45); g.fillRect(cx-bw/2,top-20,bw,18); g.strokeRect(cx-bw/2,top-20,bw,18);
    ltx(g,"مقدمة الطائرة",cx,top-11,{s:10,rtl:true}); larrow(g,cx+bw/2+16,top-34,cx+bw/2+16,top-8,C.muted,1.6,7);
    ltx(g,st.bot?"ارتطام قاع الشوط!":"أقصى انضغاط "+nf(st.xm*100,0)+" cm",r.x+r.w*0.5,r.y+r.h*0.04,{s:12,w:600,rtl:true,c:st.bot?C.power:C.ink}); },
  plot(st){ const mg=st.m*G0, mx=Math.max(st.Fm*1.3,mg*2.7), xe=1.1*st.sm*(1-Math.pow(st.f0*mg/(0.76*mx),1/1.3)); return {x:[0,st.sm*100],y:[0,mx/1000],xl:"الانضغاط cm",yl:"القوة kN",curves:[{f:x=>st.Fg(x/100)/1000,c:"ctrl",x:[0,Math.min(st.sm*98,xe*100)]}],lines:[{pts:st.tr.map(q=>[q[1]*100,q[2]/1000]),c:"power",w:2.4}],hl:[{y:st.m*G0/1000,c:"muted",t:"الوزن"}],leg:[{c:"ctrl",t:"الهواء"},{c:"power",t:"الهواء + المخمّد"}]}; },
  ro(st){ return [["أقصى انضغاط",nf(st.xm*100,1)+" cm من "+nf(st.sm*100,0)],["أقصى قوة",nf(st.Fm/1000,1)+" kN"],["القوة ÷ الوزن على الدعامة",nf(st.ng,2)],["كفاءة الامتصاص",st.bot?"—":nf(st.eta*100,0)+" %"],["طاقة الهبوط",nf(0.5*st.m*st.v*st.v,0)+" J"]]; },
  eq:["E = ½ m v²","F = F_هواء + F_مخمّد","F_هواء ∝ (1 − x/s′)^−n ،  F_مخمّد = k v²","η = E / (F_max · x_max)"],
  note:["النموذج مبسط: الرفع يساوي الوزن أثناء اللمس، والمخمّد يُحسب أثناء الانضغاط فقط. الشوط وشحن الهواء وقوة المخمّد أرقام مثال وليست من الدليل، فالعبرة بالمقارنة بين الحالات.","الكتلة 300 kg قريبة من أكبر حصة لعجلة الأنف والسيسنا واقفة بوزنها الأقصى ومركز ثقلها عند الحد الأمامي.","المس الأرض بالعجلتين الرئيسيتين أولاً، ثم أنزل عجلة الأنف بهدوء. اللمس بعجلة الأنف أولاً يعطيها صدمة ليست لها، وقد تبدأ الطائرة بالقفز.","الدليل: تُملأ الدعامة بسائل MIL-H-5606، ويُضبط الهواء فيها على 45 psi وهي بلا حمل. وفي الوقفة العادية يظهر من العمود اللامع نحو 5 سم."],
  quiz:[{q:"لتقليل ذروة القوة على الهيكل مع نفس الطاقة نحتاج:",o:["قوة أقرب لثابتة على كامل الشوط","ذروة قوية في أول الشوط","شوطاً أقصر"],a:0,why:"القوة الثابتة تمتص الطاقة بأقل قوة قصوى."},
        {q:"ما الذي يحدث لو كان شوط الدعامة أقصر من اللازم؟",o:["ارتطام قاع وقفزة في القوة","قوة أقل","لا شيء"],a:0,why:"ينتهي الانضغاط قبل أن تتبدد الطاقة."}],
  show:{ar:"اعرض دعامة عجلة الأنف على الطائرة",c7:["nose_gear_strut","main_gear_strut"]},
  ref:"الموضوع: ماصّات صدمة جهاز الهبوط (Landing Gear Shock Absorbers)."
});
/* ---- 8 ---- */
/* 4.5 kN: the share of one main wheel standing at 2,550 lb (between 938 lb at the forward limit of the centre of gravity and 1,061 lb at the aft one). 2.9 bar = 42 psi (NAV III manual, page 8-23), 3.1 bar = 45 psi (nosewheel); widths: 6.00 and 5.00 in are the first number of the tyre sizes. The factor 13 is chosen so that this case gives a deflection of about 20 % */
LK("asy",{
  ar:"الإطار: بصمة التلامس والضغط", en:"Tyre footprint and inflation pressure",
  alt:"بصمة إطار بيضاوية على الأرض مع مقدار الانحناء، ومنحنى نسبة الانحناء مع ضغط النفخ",
  intro:["الإطار يحمل الطائرة بالهواء المضغوط فيه. مساحة بصمة التلامس تساوي تقريباً الحمل مقسوماً على ضغط النفخ، لأن جدار الإطار يحمل جزءاً صغيراً فقط: A ≈ W / p. إطار السيسنا الرئيسي مقاسه ‎6.00-6‎: عرضه نحو 6 إنش على جنط قطره 6 إنش.",
         "الضغط الأقل من اللازم يزيد انحناء جدار الإطار مع كل دورة، فيسخن ويتعب نسيجه. لذلك يُفحص الضغط والإطار بارد. الهواء الجاف يكفي لإطارات السيسنا. الطائرات الثقيلة تُنفخ بالنيتروجين لأنه جاف ولا يحمل أكسجيناً يغذّي النار، لا لأنه يتأثر بالحرارة أقل: ضغط الغازين يزيد مع الحرارة بالنسبة نفسها تقريباً."],
  ctl:[{k:"W",ar:"الحمل على الإطار",min:1,max:7,step:0.1,v:4.5,f:v=>nf(v,1)+" kN"},{k:"p",ar:"ضغط النفخ",min:1.5,max:4,step:0.05,v:2.9,f:v=>nf(v,2)+" bar ("+nf(v*14.5038,0)+" psi)"},{k:"w",ar:"عرض الإطار",min:110,max:170,step:1,v:152,f:v=>nf(v,0)+" mm"}],
  pre:[{ar:"العجلة الرئيسية (42 psi)",set:{W:4.5,p:2.9,w:152}},{ar:"ضغط منخفض (25 psi)",set:{W:4.5,p:1.7,w:152}},{ar:"عجلة الأنف (45 psi)",set:{W:3,p:3.1,w:127}}],
  calc(st){ st.pc=1.1*st.p*1e5; st.A=st.W*1000/st.pc; st.l=4*st.A/(Math.PI*st.w*1e-3); st.df=p=>13*st.W/p; st.defl=st.df(st.p); st.lb=st.W*1000/G0*2.20462; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.35, k=Math.min(r.w*0.78/170,r.h*0.56/300), wp=st.w*k, lp=Math.min(st.l*1000*k,r.h*0.56), hot=st.defl>30;   /* one scale for the width and the length */
    g.fillStyle=mixC(C.panel,C.struct,0.15); g.fillRect(r.x+r.w*0.06,r.y+r.h*0.03,r.w*0.88,r.h*0.7);
    g.save(); g.globalAlpha=0.5; g.strokeStyle=C.muted; g.setLineDash([4,4]); [-1,1].forEach(q=>{ g.beginPath(); g.moveTo(cx+q*wp/2,r.y+r.h*0.04); g.lineTo(cx+q*wp/2,r.y+r.h*0.72); g.stroke(); }); g.restore();
    g.fillStyle=mixC(C.panel,hot?C.power:C.hyd,0.55); g.beginPath(); g.ellipse(cx,cy,wp/2,lp/2,0,0,Math.PI*2); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.4; g.stroke();
    ltx(g,"A = "+nf(st.A*1e4,0)+" cm²",cx,r.y+r.h*0.77,{s:12,w:600,m:true,c:hot?C.power:C.hyd}); ltx(g,nf(st.w,0)+" mm",cx,r.y+r.h*0.68,{s:11,m:true,c:C.muted,bg:mixC(C.panel,C.struct,0.15)});
    kBar(g,r.x+r.w*0.1,r.y+r.h*0.9,r.w*0.8,10,st.defl/60,hot?"power":"hyd",C,"انحناء الجدار "+nf(st.defl,0)+" %"); },
  plot(st){ return {x:[1.5,4],y:[0,65],xl:"ضغط النفخ bar",yl:"الانحناء %",xt:[2,3,4],curves:[{f:st.df,c:"hyd"}],hband:[{y0:30,y1:65,c:"power",a:0.14}],hl:[{y:30,c:"power",t:"تعب وحرارة"}],dots:[{x:st.p,y:st.defl,c:"power"}]}; },
  ro(st){ return [["الحمل",nf(st.lb,0)+" lb"],["مساحة التلامس",nf(st.A*1e4,0)+" cm²"],["طول البصمة",nf(st.l*1000,0)+" mm"],["إجهاد التلامس",nf(st.pc/1e6,2)+" MPa"],["انحناء الجدار التقريبي",nf(st.defl,0)+" %"],["الحالة",st.defl>45?"إطار شبه فارغ: خارج النموذج":st.defl>30?"انحناء كبير: خطر حرارة":st.defl<10?"انحناء قليل: حمل خفيف أو ضغط زائد":"ضمن المعتاد"]]; },
  eq:["A ≈ W / (1.1 p)","l = 4A / (π w)","الانحناء ≈ 13 W / p  (%)"],
  note:["العامل 1.1 والمعامل 13 تقديريان لتوضيح الاتجاه: اخترنا 13 ليعطي نحو 20% في الحالة العادية. لا تأخذ منهما حداً لإطار حقيقي.","ضغط الدليل: 45 psi لعجلة الأنف. وللعجلتين الرئيسيتين 42 psi في دليل النسخة ذات الشاشات و38 في دليل 2004: خذ الرقم من دليل طائرتك.","الحمل 4.5 kN (نحو 1,000 رطل) هو حصة عجلة رئيسية واحدة والسيسنا واقفة بوزنها الأقصى.","ضغط الإطار يرتفع بالحرارة بعد الهبوط (قانون غاي لوساك)، فلا يصح ضبطه والإطار ساخن."],
  quiz:[{q:"ماذا يحدث لمساحة البصمة إذا انخفض ضغط النفخ مع بقاء الحمل؟",o:["تزداد","تقل","لا تتغير"],a:0,why:"A ≈ W/p."},
        {q:"لماذا تُنفخ إطارات الطائرات الثقيلة بالنيتروجين؟",o:["لأنه جاف ولا يحمل أكسجيناً يغذّي النار","لأن ضغطه لا يتغير مع الحرارة","لأنه يحمل وزناً أكبر"],a:0,why:"ضغط النيتروجين يزيد مع الحرارة مثل الهواء تقريباً. فائدته أنه بلا رطوبة ولا أكسجين."}],
  show:{ar:"اعرض الإطار الرئيسي على الطائرة",c7:["main_wheel_tire","nose_wheel_tire"]},
  ref:"الموضوع: إطارات الطائرات وضغط النفخ (Aircraft Tyres)."
});
/* ---- 9 ---- */
/* 2,550 lb = weight.max_takeoff_landing. 23 m/s = 45 kt true, just under the stall speed with the flaps at 30 degrees (48 KCAS). The mass of the two discs, the share of the brakes, the cooling constant and the 100 °C mark are example values; c = 480 J/kg·K is that of steel */
LK("asy",{
  ar:"تبريد الفرامل بعد الهبوط", en:"Brake heating and cooling",
  alt:"عجلة وقرص فرامل ساخن يبرد بالهواء، ومنحنى حرارة القرص مع الزمن بعد وقفة واحدة أو ثلاث وقفات متتالية",
  intro:["أثناء الكبح تتحول طاقة الحركة إلى حرارة يأخذها قرصا الفرامل على العجلتين الرئيسيتين: ΔT = E_فرامل / (m·c). جزء من الطاقة تأخذه مقاومة الهواء والدحرجة، فتقل حصة الفرامل.",
         "بعد التوقف يبرد القرص ببطء: T(t) = T_محيط + ΔT·e^(−t/τ). وإذا جاءت وقفة ثانية قبل أن يبرد، تُضاف حرارتها إلى ما بقي من الأولى. لذلك دع الفرامل ترتاح بين الوقفات القوية المتكررة في التدريب."],
  ctl:[{k:"mt",ar:"وزن الهبوط",min:1800,max:2550,step:10,v:2550,f:v=>nf(v,0)+" lb"},{k:"V",ar:"السرعة الحقيقية عند بدء الفرملة",min:10,max:35,step:1,v:23,f:v=>nf(v,0)+" m/s ("+nf(v*KT,0)+" kt)"},{k:"fb",ar:"حصة الفرامل من الطاقة",min:0.2,max:1,step:0.02,v:0.6,f:v=>nf(v*100,0)+" %"},{k:"mb",ar:"كتلة القرصين معاً",min:2,max:10,step:0.5,v:4,f:v=>nf(v,1)+" kg"},{k:"tau",ar:"ثابت التبريد",min:5,max:40,step:1,v:15,f:v=>nf(v,0)+" min"}],
  tog:[{k:"rep",ar:"ثلاث وقفات، بينها 6 دقائق",v:false}],
  pre:[{ar:"فرملة هادئة",set:{V:18,fb:0.3,rep:false}},{ar:"وقفة قصيرة قوية",set:{V:25,fb:0.9,rep:false}},{ar:"ثلاث وقفات متتالية",set:{V:23,fb:0.6,rep:true}}],
  calc(st){ st.E=st.fb*0.5*st.mt/2.20462*st.V*st.V; st.dT=st.E/(st.mb*480); st.Ta=30; st.lim=100; const N=st.rep?3:1; st.Tf=t=>{ let T=st.Ta; for(let i=0;i<N;i++) if(t>=6*i) T+=st.dT*Math.exp(-(t-6*i)/st.tau); return T; };
    st.tL=6*(N-1); st.T0=st.Tf(st.tL); st.tl=st.T0>st.lim?st.tau*Math.log((st.T0-st.Ta)/(st.lim-st.Ta)):0; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.42, R=Math.min(r.w*0.36,r.h*0.36), tm=(st.t*3)%45, T=st.Tf(tm), f=clamp((T-30)/250,0,1), dc=mixC("#8f979e",C.power,f);
    g.fillStyle="#262b30"; g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.fill(); g.strokeStyle=C.muted; g.lineWidth=1.2; g.stroke(); g.fillStyle="#59626a"; g.beginPath(); g.arc(cx,cy,R*0.62,0,Math.PI*2); g.fill();
    g.strokeStyle=dc; g.lineWidth=R*0.2; g.beginPath(); g.arc(cx,cy,R*0.44,0,Math.PI*2); g.stroke(); g.fillStyle="#3a4147"; g.beginPath(); g.arc(cx,cy,R*0.24,0,Math.PI*2); g.fill();
    g.save(); g.translate(cx,cy); g.fillStyle=mixC(C.panel,C.struct,0.75); g.strokeStyle=C.ink; g.lineWidth=1.2; g.fillRect(R*0.3,-R*0.2,R*0.34,R*0.4); g.strokeRect(R*0.3,-R*0.2,R*0.34,R*0.4); g.restore();   /* the caliper over the disc */
    for(let i=0;i<4;i++){ const q=(st.t*0.5+i/4)%1; lline(g,[[cx-R*0.5+i*R*0.33,cy-R*(1.08+q*0.22)],[cx-R*0.44+i*R*0.33,cy-R*(1.18+q*0.22)]],C.power,2,null,f*(1-q)); }
    ltx(g,nf(T,0)+" °C",cx,cy+R+18,{s:14,w:700,m:true,c:f>0.28?C.power:C.ink}); ltx(g,"بعد "+nf(tm,0)+" دقيقة",cx,cy+R+38,{s:12,rtl:true,c:C.muted}); },
  plot(st){ return {x:[0,45],y:[0,Math.max(200,st.T0*1.08)],xt:[0,15,30,45],xl:"الزمن min",yl:"°C",curves:[{f:st.Tf,c:"power",n:360}],hl:[{y:st.lim,c:"hyd",t:"100 °C"}],dots:[{x:st.tL,y:st.T0,c:"power"}].concat(st.tl>0&&st.tL+st.tl<45?[{x:st.tL+st.tl,y:st.lim,c:"hyd"}]:[])}; },
  ro(st){ return [["طاقة الفرامل في الوقفة",nf(st.E/1000,0)+" kJ"],["ارتفاع الحرارة ΔT",nf(st.dT,0)+" °C"],["الذروة المقدّرة",nf(st.T0,0)+" °C"],["زمن النزول إلى 100 °C",st.tl>0?nf(st.tl,0)+" min":"لا انتظار"]]; },
  eq:["E = f_b · ½ m V²","ΔT = E / (m_b c)   ،   c ≈ 480 J/kg·K","T(t) = T_a + ΔT e^(−t/τ)","t = τ ln[(T₀ − T_a)/(T_مقارنة − T_a)]"],
  note:["الوزن من الدليل، والباقي أرقام مثال: كتلة القرصين وحصة الفرامل وثابت التبريد. وعلامة 100 °C للمقارنة فقط، وليست حداً من دليل السيسنا.","لتأخذ الفرامل أقل: المس الأرض بالسرعة الصحيحة بلا زيادة، واترك مقاومة الهواء تبطئ الطائرة أولاً، ثم افرمل بقدر ما يحتاجه المدرج.","في التاكسي خفّف قدرة المحرك بدل أن تمشي وقدمك على الفرامل: الاحتكاك المستمر يسخن القرص ويأكل البطانات.","إذا ضعفت الفرامل أثناء الدحرجة فارفع قدميك ثم اضغط من جديد بقوة. وبعد وقفات قوية لا تشدّ فرامل الوقوف والأقراص ساخنة."],
  quiz:[{q:"ماذا يقلل حرارة الفرامل بعد الهبوط؟",o:["ترك مقاومة الهواء تبطئ الطائرة أولاً","الكبح بقوة من لحظة اللمس","زيادة سرعة اللمس"],a:0,why:"مقاومة الهواء تأخذ جزءاً من الطاقة فتقل حصة الفرامل."},
        {q:"لماذا تنتظر بين الوقفات القوية المتكررة؟",o:["لأن حرارة كل وقفة تُضاف إلى ما بقي من التي قبلها","لأن الوقود يحتاج أن يبرد","لأن وزن الطائرة يتغير"],a:0,why:"القرص يبرد ببطء، فإذا لم تنتظر ترتفع الذروة مع كل وقفة."}],
  show:{ar:"اعرض الفرامل على الطائرة",c7:["disc_brake"]},
  ref:"الموضوع: فرامل الطائرات وإدارة الحرارة (Brake Energy Management)."
});
