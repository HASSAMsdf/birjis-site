/* ---------- Book 3: Aircraft Design ---------- */
/* the side of the Cessna 172 without its wheels (the lesson moves them): the outlines of lcessna (p6a), drawn through P(x,h), metres behind the
   spinner's tip and metres above the ground as it stands */
function rdsSide(g,P,C,m){ const poly=(A,f)=>{ g.fillStyle=f; g.beginPath(); A.forEach((p,i)=>i?g.lineTo(...P(p[0],p[1])):g.moveTo(...P(p[0],p[1]))); g.closePath(); g.fill(); g.stroke(); };
  g.strokeStyle=C.ink; g.lineWidth=1.2; g.lineJoin="round"; poly([[6.71,1.03],[7.52,2.3],[8.28,2.18],[7.72,0.95],[7.13,0.85]],mixC(C.panel,C.ctrl,0.5)); poly([[0.1,1.37],[0.3,1.5],[0.5,1.5],[0.5,1.24],[0.3,1.24]],mixC(C.panel,C.struct,0.6));
  poly(LC_SIDE.map(p=>[p[0],p[1]]).concat(LC_SIDE.slice().reverse().map(p=>[p[0],p[2]])),mixC(C.panel,C.struct,0.25));
  [[[1.6,1.55],[2.02,1.86],[2.14,1.82],[2.14,1.36]],[[2.22,1.82],[3.0,1.82],[3.0,1.3],[2.22,1.34]],[[3.09,1.76],[3.62,1.72],[3.77,1.4],[3.09,1.3]]].forEach(A=>poly(A,mixC(C.panel,C.ink,0.45)));
  poly([[2,1.97],[2.3,2.1],[2.7,2.08],[3.63,1.92],[2.7,1.88],[2.1,1.88]],mixC(C.panel,C.struct,0.6)); lline(g,[P(2.0,0.68),P(2.3,1.86)],C.muted,1.6); lline(g,[P(6.4,0.98),P(7.65,0.98)],C.ink,Math.max(2.5,0.09*m)); lline(g,[P(0.36,0.42),P(0.36,2.33)],C.muted,1.6); }
/* the Cessna: the wheelbase is printed in the manual (65 in) and the centre of gravity runs from 41 to 47.3 in behind the datum at 2550 lb;
   where the datum and the nose wheel are (x = 1.23 and 1.02 m) and the track are measured on its three-view, so a and dx are approximate: dx
   0.40 m at the forward limit, 0.24 m at the aft one. The height of the centre of gravity is an estimate (RDSC.cgh). The tail's lowest point is
   at x = 7.13 m, 0.65 m above the ground: the tail-strike angle is computed from it */
LESSONS.rds.push({
  ar:"تصميم عجلات الهبوط: زوايا الانقلاب وضرب الذيل", en:"Landing-gear layout: tip-back, tail-strike and overturn",
  alt:"منظر جانبي للسيسنا على عجلاتها تدور للخلف حول العجلات الرئيسية حتى يلامس ذيلها الأرض، مع مركز الثقل وزاوية الانقلاب الخلفي، ومنظر علوي لمثلث العجلات",
  intro:["مكان العجلات الرئيسية بالنسبة لمركز الثقل قرار تصميمي دقيق. إذا كانت قريبة جداً من مركز الثقل قد تنقلب الطائرة على ذيلها، وإذا كانت بعيدة جداً تحمل عجلة الأنف وزناً كبيراً ويصعب رفع الأنف عند الإقلاع.",
         "يفحص المصمم ثلاثة أشياء. الأول زاوية الانقلاب الخلفي (Tip-back): لازم تكون أكبر من زاوية ضرب الذيل، حتى يلمس الذيل الأرض قبل أن يصل مركز الثقل فوق العجلات، فترجع الطائرة وحدها. الثاني حمل عجلة الأنف. الثالث زاوية الانقلاب الجانبي (Overturn): لا تتجاوز نحو 63°. المثال هنا السيسنا 172S، وأبعادها التقريبية مقاسة من رسمها بالدليل."],
  ctl:[{k:"dx",ar:"العجلات الرئيسية خلف مركز الثقل",min:0.1,max:0.8,step:0.01,v:0.32,f:v=>nf(v,2)+" m"},{k:"h",ar:"ارتفاع مركز الثقل عن الأرض",min:0.8,max:1.6,step:0.01,v:1.2,f:v=>nf(v,2)+" m"},
       {k:"a",ar:"عجلة الأنف أمام مركز الثقل",min:0.8,max:1.8,step:0.01,v:1.33,f:v=>nf(v,2)+" m"},{k:"tr",ar:"المسافة بين العجلات الرئيسية",min:1.5,max:3.5,step:0.01,v:2.57,f:v=>nf(v,2)+" m"}],
  pre:[{ar:"السيسنا، مركز الثقل للأمام",set:{dx:0.4,h:1.2,a:1.25,tr:2.57}},{ar:"السيسنا، مركز الثقل للخلف",set:{dx:0.24,h:1.2,a:1.41,tr:2.57}},{ar:"عجلات قريبة جداً",set:{dx:0.12,h:1.2,a:1.33,tr:2.57}},{ar:"عجلات متقاربة وطائرة عالية",set:{dx:0.45,h:1.6,a:1.2,tr:1.6}}],
  init(st){ st.ph=0; },
  calc(st){ st.xm=1.02+st.a+st.dx; st.ts=Math.atan(Math.max(0.05,0.65+st.h-RDSC.cgh)/(7.13-st.xm))/D2R;
    st.tip=Math.atan(st.dx/st.h)/D2R; st.nose=st.dx/(st.a+st.dx)*100; const y=st.a*(st.tr/2)/Math.hypot(st.a+st.dx,st.tr/2); st.over=Math.atan(st.h/y)/D2R;
    st.okTip=st.tip>st.ts; st.okNose=st.nose>=8&&st.nose<=25; st.okOver=st.over<=63; },
  step(st,dt){ st.ph+=dt; },
  draw(g,W,H,st,C){
    const m=Math.min(W*0.62/8.4,H*0.19), gy=H*0.8, mx=W*0.02+st.xm*m, up=st.h-RDSC.cgh, P=(x,z)=>[(x-st.xm)*m,-(z+up)*m], w=(x,z)=>[(x-st.xm)*m,-z*m];
    lline(g,[[6,gy],[W*0.67,gy]],C.line,2);
    const top=Math.min(st.ts,st.tip), rock=Math.max(0,Math.sin(st.ph*0.9))*top;
    g.save(); g.translate(mx,gy); g.rotate(rock*D2R);
    lline(g,[w(st.xm,0.22),P(st.xm-0.02,0.62)],C.gear,3); lline(g,[w(1.02,0.18),P(1.12,0.6)],C.gear,2.5);
    rdsSide(g,P,C,m); ldot(g,...w(st.xm,0.22),0.22*m,C.gear); ldot(g,...w(1.02,0.18),0.18*m,C.gear);
    const cg=w(1.02+st.a,st.h); lline(g,[[0,0],cg],C.power,1.6,[4,3]); lline(g,[[0,0],[0,cg[1]-8]],C.ink,1.2,[3,3]); ldot(g,cg[0],cg[1],5.5,C.power);
    g.restore();
    ltx(g,"CG",mx-Math.cos(rock*D2R)*st.dx*m+Math.sin(rock*D2R)*st.h*m-15,gy-st.h*m-Math.sin(rock*D2R)*st.dx*m,{c:C.power,s:11,w:600,m:true,bg:C.panel});
    ltx(g,"زاوية الانقلاب الخلفي "+nf(st.tip,1)+"°",W*0.33,gy+17,{c:st.okTip?C.ctrl:C.power,s:12,w:600,rtl:true}); ltx(g,"زاوية ضرب الذيل "+nf(st.ts,1)+"°",W*0.33,gy+36,{c:C.muted,s:11,rtl:true});
    if(rock>top*0.6) ltx(g,st.okTip?"الذيل يلمس أولاً: ترجع الطائرة":"مركز الثقل فوق العجلات: تقع على ذيلها",W*0.33,H*0.1,{c:st.okTip?C.ctrl:C.power,s:11,w:600,rtl:true});
    const ox=W*0.84, s2=Math.min(W*0.13/(st.tr/2),H*0.42/(st.a+st.dx)), oy=H*0.24+st.a*s2;
    const N=[ox,oy-st.a*s2], Lm=[ox-st.tr/2*s2,oy+st.dx*s2], Rm=[ox+st.tr/2*s2,oy+st.dx*s2];
    g.fillStyle=mixC(C.panel,C.gear,0.12); g.beginPath(); g.moveTo(...N); g.lineTo(...Lm); g.lineTo(...Rm); g.closePath(); g.fill(); lline(g,[N,Lm,Rm,N],C.gear,1.5);
    [N,Lm,Rm].forEach(p=>ldot(g,p[0],p[1],4,C.gear)); ldot(g,ox,oy,5,C.power);
    ltx(g,"منظر علوي",ox,Lm[1]+20,{c:C.muted,s:10,rtl:true}); ltx(g,"الجانبي "+nf(st.over,1)+"°",ox,H*0.1,{c:st.okOver?C.ctrl:C.power,s:12,w:600,rtl:true});
  },
  ro(st){ return [["زاوية الانقلاب الخلفي",nf(st.tip,1)+"° "+(st.okTip?"✓":"✗")],["زاوية ضرب الذيل (تقريبية)",nf(st.ts,1)+"°"],["حمل عجلة الأنف",nf(st.nose,1)+"% "+(st.okNose?"✓":"✗ (8–25%)")],["زاوية الانقلاب الجانبي",nf(st.over,1)+"° "+(st.okOver?"✓":"✗ (≤ 63°)")]]; },
  eq:["tan(tip-back) = Δx / h_cg","tan(tail-strike) = z / d ، و z ارتفاع أوطأ نقطة بالذيل و d بعدها خلف العجلات الرئيسية","حمل الأنف ÷ W = Δx / (a + Δx)","tan(overturn) = h_cg / y ، و y أقصر مسافة من CG إلى الخط الواصل بين عجلة الأنف والعجلة الرئيسية"],
  note:["مركز ثقل السيسنا مسموح يتحرك بين 41 و47.3 إنش خلف نقطة الإسناد (بوزن 2,550 رطلاً)، والمسافة بين عجلة الأنف والعجلات الرئيسية 65 إنشاً. من هذه الأرقام يطلع حمل عجلة الأنف تقريباً بين 15 و25% من الوزن: أكثر كلما كان مركز الثقل للأمام.","قواعد البداية بكتب التصميم: حمل على عجلة الأنف حوالي 8 إلى 15%، وزاوية انقلاب خلفي 15° أو أكثر. السيسنا بهذا الحساب تطلع بين 11 و18° حسب مركز الثقل، وتبقى أكبر من زاوية ضرب الذيل بكل المواضع، وهذا هو المهم. لذلك يقبل المختبر حمل أنف حتى 25%.","تحميل الأمتعة للخلف يقرّب مركز الثقل من العجلات الرئيسية: تصغر زاوية الانقلاب الخلفي ويخف الأنف. لهذا يوجد حد خلفي لمركز الثقل.","ارتفاع مركز الثقل هنا (1.2 م) تقدير وليس رقماً منشوراً."],
  quiz:[{q:"إذا قرّبت العجلات الرئيسية من مركز الثقل:",o:["يزيد حمل الأنف","تقل زاوية الانقلاب الخلفي ويسهل انقلاب الطائرة على ذيلها","تزيد زاوية الانقلاب الخلفي"],a:1,why:"tan(tip-back) = Δx/h، فتصغير Δx يصغّر الزاوية."},
        {q:"السيسنا 172S واقفة على الأرض. حمل عجلة الأنف من وزنها تقريباً:",o:["1–3%","15–25%","40–50%"],a:1,why:"الأقل يضعف التوجيه على الأرض، والأكثر يصعّب رفع الأنف. والباقي على العجلتين الرئيسيتين."}],
  show:{ar:"اعرض العجلات الرئيسية على الطائرة",c7:["main_gear_strut","main_wheel_tire"]},
  ref:"الموضوع المقابل: تصميم جهاز الهبوط وترتيبه (Landing Gear and Subsystems)."
});
LESSONS.rds.push({
  ar:"معاملات حجم الذيل", en:"Tail volume coefficients",
  alt:"منظر علوي لطائرة بمساحات الجناح والذيل وذراع الذيل، ومقياسان لمعامل حجم الذيل الأفقي والعمودي مع النطاق المعتاد لطائرات النقل",
  intro:["في التصميم الأولي يُحدَّد حجم الذيل من «معامل الحجم»: مساحة الذيل مضروبة في بعده عن الجناح، مقسومة على مساحة الجناح ووتره (أو باعه في حالة الذيل العمودي). كلما زاد المعامل زادت قدرة الذيل على إعادة الطائرة إلى وضعها.",
         "الطائرات المتشابهة لها معاملات متقاربة، لذلك يبدأ المصمم من القيمة المعتادة لنوع الطائرة. لطائرات النقل النفاثة يكون الأفقي غالباً بين 0.8 و1.2 والعمودي بين 0.06 و0.11 تقريباً. والذيل الأبعد (ذراع أطول) يكفيه مساحة أصغر."],
  ctl:[{k:"Sw",ar:"مساحة الجناح",min:15,max:900,step:1,v:124.6,f:v=>nf(v,0)+" m²"},{k:"c",ar:"الوتر المتوسط للجناح",min:1,max:14,step:0.05,v:3.96,f:v=>nf(v,2)+" m"},
       {k:"b",ar:"باع الجناح",min:8,max:80,step:0.1,v:34.3,f:v=>nf(v,1)+" m"},{k:"Lh",ar:"ذراع الذيل الأفقي",min:3,max:40,step:0.1,v:17.7,f:v=>nf(v,1)+" m"},
       {k:"Sh",ar:"مساحة الذيل الأفقي",min:2,max:220,step:0.5,v:32.8,f:v=>nf(v,1)+" m²"},{k:"Lv",ar:"ذراع الذيل العمودي",min:3,max:40,step:0.1,v:16.5,f:v=>nf(v,1)+" m"},{k:"Sv",ar:"مساحة الذيل العمودي",min:1,max:140,step:0.5,v:26.4,f:v=>nf(v,1)+" m²"}],
  pre:[{ar:"737-800 (تقريبي)",set:{Sw:124.6,c:3.96,b:34.3,Lh:17.7,Sh:32.8,Lv:16.5,Sv:26.4}},{ar:"A380 (تقريبي)",set:{Sw:845,c:12.0,b:79.8,Lh:31,Sh:205.6,Lv:29,Sv:122.3}},{ar:"طائرة صغيرة (تقريبي)",set:{Sw:16.2,c:1.5,b:11,Lh:4.6,Sh:3.4,Lv:4.9,Sv:1.7}}],
  init(st){ st.th=0; st.om=0; st.kick=0; },
  calc(st){ st.ch=st.Lh*st.Sh/(st.c*st.Sw); st.cv=st.Lv*st.Sv/(st.b*st.Sw); st.Shreq=1.0*st.c*st.Sw/st.Lh; st.Svreq=0.09*st.b*st.Sw/st.Lv; },
  step(st,dt){ const w=2.2*Math.sqrt(Math.max(0.02,st.cv/0.09)), z=0.18*Math.min(2,st.cv/0.09); st.kick-=dt; if(st.kick<=0){ st.om=0.9; st.kick=5; } st.om+=(-w*w*st.th-2*z*w*st.om)*dt; st.th=clamp(st.th+st.om*dt,-0.8,0.8); },
  draw(g,W,H,st,C){
    const cx=W*0.3, Lf=st.Lh+st.c*1.6, s=Math.min(W*0.5/st.b,H*0.7/Lf), cy=H*0.12+st.c*s*0.5;
    const wb=st.b*s/2, wc=st.Sw/st.b*s, tb=Math.sqrt(st.Sh*4)*s/2, tc=st.Sh/Math.sqrt(st.Sh*4)*s, ty=st.Lh*s;
    g.save(); g.translate(cx,cy); g.rotate(st.th*0.25);
    g.fillStyle=mixC(C.panel,C.ink,0.15); g.fillRect(-Math.max(2,s*1.8),-wc*0.9,Math.max(4,s*3.6),ty+tc*1.1);
    g.fillStyle=mixC(C.panel,C.struct,0.3); g.strokeStyle=C.ink; g.lineWidth=1.3;
    g.beginPath(); g.moveTo(0,-wc*0.4); g.lineTo(wb,wc*0.25); g.lineTo(wb,wc*0.6); g.lineTo(0,wc*0.7); g.lineTo(-wb,wc*0.6); g.lineTo(-wb,wc*0.25); g.closePath(); g.fill(); g.stroke();
    g.fillStyle=mixC(C.panel,C.ctrl,0.35); g.beginPath(); g.moveTo(0,ty-tc*0.6); g.lineTo(tb,ty+tc*0.2); g.lineTo(tb,ty+tc*0.6); g.lineTo(-tb,ty+tc*0.6); g.lineTo(-tb,ty+tc*0.2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle=C.hyd; g.fillRect(-Math.max(1.5,s*0.4),ty-tc*1.1-st.Sv/st.Sh*tc*0.4,Math.max(3,s*0.8),tc*1.5);
    g.restore();
    const lx=cx-Math.min(wb*0.5,W*0.08); lline(g,[[lx,cy],[lx,cy+ty]],C.power,1.5,[4,3]); ltx(g,"L_HT",lx-6,cy+ty*0.5,{c:C.power,s:11,m:true,a:"right"});
    const bar=(y,v,lo,hi,mx,lbl)=>{ const x0=W*0.62, w=W*0.34; g.fillStyle=mixC(C.panel,C.ink,0.07); g.fillRect(x0,y,w,14); g.fillStyle=mixC(C.panel,C.ctrl,0.45); g.fillRect(x0+w*lo/mx,y,w*(hi-lo)/mx,14);
      ldot(g,x0+w*Math.min(v,mx)/mx,y+7,6,v>=lo&&v<=hi?C.ctrl:C.power); ltx(g,lbl+" = "+nf(v,3),x0+w,y-12,{s:12,w:600,a:"right",m:true}); };
    bar(H*0.3,st.ch,0.8,1.2,1.6,"c_HT"); bar(H*0.6,st.cv,0.06,0.11,0.16,"c_VT");
    ltx(g,"الشريط الملوّن: المدى المعتاد لطائرات النقل",W*0.96,H*0.82,{c:C.muted,s:10,a:"right",rtl:true});
  },
  ro(st){ return [["معامل الذيل الأفقي c_HT",nf(st.ch,3)],["معامل الذيل العمودي c_VT",nf(st.cv,3)],["مساحة الأفقي لمعامل 1.0",nf(st.Shreq,1)+" m²"],["مساحة العمودي لمعامل 0.09",nf(st.Svreq,1)+" m²"]]; },
  eq:["c_HT = L_HT · S_HT / (c̄_W · S_W)","c_VT = L_VT · S_VT / (b_W · S_W)","S_HT = c_HT · c̄_W · S_W / L_HT"],
  note:["المعامل نقطة بداية فقط؛ بعده تأتي حسابات الاستقرار والتحكم الدقيقة. معاملات A380 هنا أقل من المعتاد، وهذا متوقع مع التحكم الإلكتروني.","في الرسم تتأرجح الطائرة بعد كل هبّة: كلما زاد معامل الذيل العمودي عادت أسرع وبتأرجح أقل.","الطائرات ذات التحكم الإلكتروني (Fly-by-wire) قد تقبل ذيلاً أصغر من المعتاد لأن الحاسوب يساعد في الاستقرار، فتوفّر وزناً وسحباً."],
  quiz:[{q:"إذا ضاعفت ذراع الذيل الأفقي مع ثبات المعامل، المساحة المطلوبة:",o:["تتضاعف","تنقص إلى النصف","لا تتغيّر"],a:1,why:"S_HT = c_HT c̄ S_W / L_HT، فالمساحة تتناسب عكسياً مع الذراع."},
        {q:"معامل الذيل العمودي يُقسم على:",o:["الوتر المتوسط","باع الجناح","طول الجسم"],a:1,why:"الذيل العمودي يقاوم الانعراج، والطول المرجعي لعزم الانعراج هو الباع."}],
  show:{ar:"اعرض الذيل الأفقي",fn:()=>lrnSel("stabilizer")},
  ref:"الموضوع المقابل: التحجيم الأولي للأسطح الخلفية (Tail Volume Coefficient)."
});
