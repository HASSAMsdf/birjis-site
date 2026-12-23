/* ---------- Book 3: Aircraft Design ---------- */
/* the side of the Cessna 172 without its wheels (the lesson moves them): the outlines of lcessna (p6a), drawn through P(x,h), metres behind the
   spinner's tip and metres above the ground as it stands */
function rdsSide(g,P,C,m){ const poly=(A,f)=>{ g.fillStyle=f; g.beginPath(); A.forEach((p,i)=>i?g.lineTo(...P(p[0],p[1])):g.moveTo(...P(p[0],p[1]))); g.closePath(); g.fill(); g.stroke(); };
  g.strokeStyle=C.ink; g.lineWidth=1.2; g.lineJoin="round"; poly([[6.71,1.03],[7.52,2.3],[8.28,2.18],[7.72,0.95],[7.13,0.85]],mixC(C.panel,C.ctrl,0.5)); poly([[0.1,1.37],[0.3,1.5],[0.5,1.5],[0.5,1.24],[0.3,1.24]],mixC(C.panel,C.struct,0.6));
  poly(LC_SIDE.map(p=>[p[0],p[1]]).concat(LC_SIDE.slice().reverse().map(p=>[p[0],p[2]])),mixC(C.panel,C.struct,0.25));
  [[[1.6,1.55],[2.02,1.86],[2.14,1.82],[2.14,1.36]],[[2.22,1.82],[3.0,1.82],[3.0,1.3],[2.22,1.34]],[[3.09,1.76],[3.62,1.72],[3.77,1.4],[3.09,1.3]]].forEach(A=>poly(A,mixC(C.panel,C.ink,0.45)));
  poly([[2,1.97],[2.3,2.1],[2.7,2.08],[3.63,1.92],[2.7,1.88],[2.1,1.88]],mixC(C.panel,C.struct,0.6)); lline(g,[P(2.0,0.68),P(2.3,1.86)],C.muted,1.6); lline(g,[P(6.4,0.98),P(7.65,0.98)],C.ink,Math.max(2.5,0.09*m)); lline(g,[P(0.36,0.42),P(0.36,2.33)],C.muted,1.6); }
/* the Cessna: the manual prints the arms of the wheels (equipment list, page 6-20: main 58.2 in behind the datum, nose 6.8 in ahead of it; the
   wheelbase is 65 in) and the limits of the centre of gravity at 2550 lb (41 to 47.3 in behind the datum): a and dx come from them. dx = 58.2 − cg
   = 0.44 m at the forward limit, 0.28 m at the aft one; a = cg + 6.8 in = 1.21 and 1.37 m; nose load = dx / 65 in = 26.5 to 16.8 %. Empty, like the
   manual's loading sample (38.1 in, page 6-10): 31 %. Measured on its three-view, so approximate: the track, where the nose wheel is in the drawing
   (x = 1.02 m) and the tail's lowest point (x = 7.13 m, 0.65 m above the ground), which gives the tail-strike angle. The height of the centre of
   gravity is an estimate (RDSC.cgh) */
LESSONS.rds.push({
  ar:"تصميم عجلات الهبوط: زوايا الانقلاب وضرب الذيل", en:"Landing-gear layout: tip-back, tail-strike and overturn",
  alt:"منظر جانبي للسيسنا على عجلاتها تدور للخلف حول العجلات الرئيسية حتى يلامس ذيلها الأرض، مع مركز الثقل وزاوية الانقلاب الخلفي، ومنظر علوي لمثلث العجلات",
  intro:["مكان العجلات الرئيسية بالنسبة لمركز الثقل قرار تصميمي دقيق. إذا كانت قريبة جداً من مركز الثقل قد تنقلب الطائرة على ذيلها، وإذا كانت بعيدة جداً تحمل عجلة الأنف وزناً كبيراً ويصعب رفع الأنف عند الإقلاع.",
         "يفحص المصمم ثلاثة أشياء. الأول زاوية الانقلاب الخلفي (Tip-back): لازم تكون أكبر من زاوية ضرب الذيل، حتى يلمس الذيل الأرض قبل أن يصل مركز الثقل فوق العجلات، فترجع الطائرة وحدها على عجلة الأنف. الثاني حمل عجلة الأنف. الثالث زاوية الانقلاب الجانبي (Overturn): لا تتجاوز نحو 63°. المثال هنا السيسنا 172S: مواقع عجلاتها وحدود مركز ثقلها من أرقام دليلها، وباقي الأبعاد مقاسة تقريباً من رسمها."],
  ctl:[{k:"dx",ar:"العجلات الرئيسية خلف مركز الثقل",min:0.1,max:0.8,step:0.01,v:0.36,f:v=>nf(v,2)+" m"},{k:"h",ar:"ارتفاع مركز الثقل عن الأرض",min:0.8,max:1.6,step:0.01,v:1.2,f:v=>nf(v,2)+" m"},
       {k:"a",ar:"عجلة الأنف أمام مركز الثقل",min:0.8,max:1.8,step:0.01,v:1.29,f:v=>nf(v,2)+" m"},{k:"tr",ar:"المسافة بين العجلات الرئيسية",min:1.5,max:3.5,step:0.01,v:2.57,f:v=>nf(v,2)+" m"}],
  pre:[{ar:"السيسنا، مركز الثقل للأمام",set:{dx:0.44,h:1.2,a:1.21,tr:2.57}},{ar:"السيسنا، مركز الثقل للخلف",set:{dx:0.28,h:1.2,a:1.37,tr:2.57}},{ar:"عجلات قريبة جداً",set:{dx:0.12,h:1.2,a:1.29,tr:2.57}},{ar:"عجلات متقاربة وطائرة عالية",set:{dx:0.45,h:1.6,a:1.2,tr:1.6}}],
  init(st){ st.ph=0; },
  calc(st){ st.xm=1.02+st.a+st.dx; st.ts=Math.atan(Math.max(0.05,0.65+st.h-RDSC.cgh)/(7.13-st.xm))/D2R;
    st.tip=Math.atan(st.dx/st.h)/D2R; st.nose=st.dx/(st.a+st.dx)*100; const y=st.a*(st.tr/2)/Math.hypot(st.a+st.dx,st.tr/2); st.over=Math.atan(st.h/y)/D2R;
    st.okTip=st.tip>st.ts; st.okNose=st.nose>=8&&st.nose<=27; st.okOver=st.over<=63; },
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
  ro(st){ return [["زاوية الانقلاب الخلفي",nf(st.tip,1)+"° "+(st.okTip?"✓":"✗")],["زاوية ضرب الذيل (تقريبية)",nf(st.ts,1)+"°"],["حمل عجلة الأنف",nf(st.nose,1)+"% "+(st.okNose?"✓":"✗ (8–27%)")],["زاوية الانقلاب الجانبي",nf(st.over,1)+"° "+(st.okOver?"✓":"✗ (≤ 63°)")]]; },
  eq:["tan(tip-back) = Δx / h_cg","tan(tail-strike) = z / d ، و z ارتفاع أوطأ نقطة بالذيل و d بعدها خلف العجلات الرئيسية","حمل الأنف ÷ W = Δx / (a + Δx)","tan(overturn) = h_cg / y ، و y أقصر مسافة من CG إلى الخط الواصل بين عجلة الأنف والعجلة الرئيسية"],
  note:["مركز ثقل السيسنا مسموح يتحرك بين 41 و47.3 إنش خلف نقطة الإسناد (بوزن 2,550 رطلاً). العجلات الرئيسية 58.2 إنش خلف هذه النقطة، وعجلة الأنف 6.8 إنش قدّامها (جدول المعدات بالدليل)، يعني 65 إنشاً بينهما. من هذه الأرقام يطلع حمل عجلة الأنف تقريباً بين 17 و27% من الوزن: أكثر كلما كان مركز الثقل للأمام.","قواعد البداية بكتب التصميم: حمل على عجلة الأنف حوالي 8 إلى 15%، وزاوية انقلاب خلفي 15° أو أكثر. السيسنا بهذا الحساب تطلع بين 13 و20° حسب مركز الثقل، وتبقى أكبر من زاوية ضرب الذيل بكل المواضع، وهذا هو المهم. لذلك يقبل المختبر حمل أنف حتى 27%.","تحميل الأمتعة للخلف يقرّب مركز الثقل من العجلات الرئيسية: تصغر زاوية الانقلاب الخلفي ويخف الأنف. لكن الحد الخلفي لمركز الثقل بالدليل سببه الأهم بالجو: كلما رجع مركز الثقل يقل استقرار الطائرة ويصعب التخلص من الانهيار.","ارتفاع مركز الثقل هنا (1.2 م) تقدير وليس رقماً منشوراً."],
  quiz:[{q:"إذا قرّبت العجلات الرئيسية من مركز الثقل:",o:["يزيد حمل الأنف","تقل زاوية الانقلاب الخلفي ويسهل انقلاب الطائرة على ذيلها","تزيد زاوية الانقلاب الخلفي"],a:1,why:"tan(tip-back) = Δx/h، فتصغير Δx يصغّر الزاوية."},
        {q:"السيسنا 172S واقفة على الأرض بأقصى وزن (2,550 رطلاً) ومركز ثقلها ضمن الحدود. حمل عجلة الأنف من وزنها تقريباً:",o:["1–3%","17–27%","40–50%"],a:1,why:"الأقل يضعف التوجيه على الأرض، والأكثر يصعّب رفع الأنف. والباقي على العجلتين الرئيسيتين. والطائرة الفارغة أنفها أثقل نسبياً: حوالي 31% بطائرة مثال التحميل بالدليل."}],
  show:{ar:"اعرض العجلات الرئيسية على الطائرة",c7:["main_gear_strut","main_wheel_tire"]},
  ref:"الموضوع المقابل: تصميم جهاز الهبوط وترتيبه (Landing Gear and Subsystems)."
});
/* the Cessna: span, area and mean chord (58.8 in) are printed in the manual; the tail is measured on its three-view, so it is approximate:
   horizontal area 3.5 m2 with its quarter chord 4.6 m behind the wing's; vertical area above the fuselage 1.5 m2, 4.8 m behind */
LESSONS.rds.push({
  ar:"معاملات حجم الذيل", en:"Tail volume coefficients",
  alt:"منظر علوي للسيسنا بمساحات الجناح والذيل وذراع الذيل، ومقياسان لمعامل حجم الذيل الأفقي والعمودي وعليهما علامة السيسنا 172S",
  intro:["في التصميم الأولي يُحدَّد حجم الذيل من «معامل الحجم»: مساحة الذيل مضروبة في بعده عن الجناح، مقسومة على مساحة الجناح ووتره (أو باعه في حالة الذيل العمودي). كلما زاد المعامل زادت قدرة الذيل على إعادة الطائرة إلى وضعها.",
         "الطائرات المتشابهة لها معاملات متقاربة، لذلك يبدأ المصمم من معامل طائرة تشبه طائرته. للسيسنا 172S يطلع الأفقي حوالي 0.67 والعمودي حوالي 0.04 (أبعاد ذيلها مقاسة من الرسم، فهي تقريبية). والذيل الأبعد (ذراع أطول) يكفيه مساحة أصغر."],
  ctl:[{k:"Sw",ar:"مساحة الجناح",min:10,max:30,step:0.1,v:16.2,f:v=>nf(v,1)+" m²"},{k:"c",ar:"الوتر المتوسط للجناح",min:1,max:2.2,step:0.01,v:1.49,f:v=>nf(v,2)+" m"},
       {k:"b",ar:"باع الجناح",min:8,max:15,step:0.1,v:11,f:v=>nf(v,1)+" m"},{k:"Lh",ar:"ذراع الذيل الأفقي",min:3,max:7,step:0.1,v:4.6,f:v=>nf(v,1)+" m"},
       {k:"Sh",ar:"مساحة الذيل الأفقي",min:1,max:6,step:0.1,v:3.5,f:v=>nf(v,1)+" m²"},{k:"Lv",ar:"ذراع الذيل العمودي",min:3,max:7,step:0.1,v:4.8,f:v=>nf(v,1)+" m"},{k:"Sv",ar:"مساحة الذيل العمودي",min:0.5,max:4,step:0.1,v:1.5,f:v=>nf(v,1)+" m²"}],
  pre:[{ar:"السيسنا 172S (تقريبي)",set:{Sw:16.2,c:1.49,b:11,Lh:4.6,Sh:3.5,Lv:4.8,Sv:1.5}},{ar:"ذيل أبعد وأصغر",set:{Lh:6.2,Sh:2.6,Lv:6.4,Sv:1.1}},{ar:"ذيل صغير",set:{Sh:1.8,Sv:0.7}}],
  init(st){ st.th=0; st.om=0; st.kick=0; },
  calc(st){ st.ch=st.Lh*st.Sh/(st.c*st.Sw); st.cv=st.Lv*st.Sv/(st.b*st.Sw); st.Shreq=RDSC.ch*st.c*st.Sw/st.Lh; st.Svreq=RDSC.cv*st.b*st.Sw/st.Lv; },
  step(st,dt){ const r=st.cv/RDSC.cv, w=2.2*Math.sqrt(Math.max(0.1,r)), z=0.18*Math.min(2,r); st.kick-=dt; if(st.kick<=0){ st.om=0.9; st.kick=5; } st.om+=(-w*w*st.th-2*z*w*st.om)*dt; st.th=clamp(st.th+st.om*dt,-0.8,0.8); },
  draw(g,W,H,st,C){
    const cx=W*0.29, s=Math.min(W*0.54/st.b,H*0.84/(st.Lh+4)), cy=H*0.08+2.2*s, wc=st.Sw/st.b*s, wb=st.b*s/2, ar=3.4, tb=Math.sqrt(st.Sh*ar)*s/2, tc=Math.sqrt(st.Sh/ar)*s, ty=st.Lh*s, vy=st.Lv*s, vc=Math.sqrt(st.Sv/1.3)*s;
    const sh=(P,f)=>{ g.fillStyle=f; g.beginPath(); P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); P.slice().reverse().forEach(p=>g.lineTo(-p[0],p[1])); g.closePath(); g.fill(); g.stroke(); }, end=Math.max(ty+tc*0.75,vy+vc*0.75);
    g.save(); g.translate(cx,cy); g.rotate(st.th*0.25); g.strokeStyle=C.ink; g.lineWidth=1.3; g.lineJoin="round";
    lline(g,[[-0.965*s,-2*s],[0.965*s,-2*s]],C.muted,2);
    sh([[0,ty-tc*0.25],[tb,ty-tc*0.05],[tb,ty+tc*0.75],[0,ty+tc*0.75]],mixC(C.panel,C.ctrl,0.4));
    sh([[0,-2.2*s],[0.13*s,-1.85*s],[0.41*s,-1.8*s],[0.52*s,-1*s],[0.555*s,0],[0.5*s,wc],[0.05*s,end]],mixC(C.panel,C.struct,0.25));
    sh([[0,-wc*0.25],[wb*0.48,-wc*0.27],[wb,-wc*0.18],[wb,wc*0.52],[wb*0.48,wc*0.76],[0,wc*0.76]],mixC(C.panel,C.struct,0.4));
    g.fillStyle=C.hyd; g.beginPath(); g.ellipse(0,vy+vc*0.25,Math.max(2,0.08*s),vc*0.5,0,0,Math.PI*2); g.fill();
    g.restore();
    const lx=cx-Math.min(wb*0.62,W*0.15); lline(g,[[lx,cy],[lx,cy+ty]],C.power,1.5,[4,3]); ldot(g,lx,cy,2.5,C.power); ldot(g,lx,cy+ty,2.5,C.power); ltx(g,"L_HT",lx-5,cy+ty*0.55,{c:C.power,s:11,m:true,a:"right"});
    const bar=(y,v,ref,mx,lbl)=>{ const x0=W*0.62, w=W*0.35, X=q=>x0+w*Math.min(q,mx)/mx; g.fillStyle=mixC(C.panel,C.ink,0.1); g.fillRect(x0,y,w,14); g.fillStyle=mixC(C.panel,C.ctrl,0.5); g.fillRect(x0,y,X(v)-x0,14); g.fillStyle=C.accent; g.fillRect(X(ref)-1.5,y-4,3,22);
      ltx(g,lbl+" = "+nf(v,3),x0+w,y-14,{s:12,w:600,a:"right",m:true}); ltx(g,"172S",clamp(X(ref),x0+14,x0+w-14),y+28,{c:C.accent,s:10,m:true}); };
    bar(H*0.26,st.ch,RDSC.ch,1.4,"c_HT"); bar(H*0.58,st.cv,RDSC.cv,0.1,"c_VT");
    ltx(g,"العلامة: السيسنا 172S",W*0.97,H*0.86,{c:C.muted,s:11,a:"right",rtl:true});
  },
  ro(st){ return [["معامل الذيل الأفقي c_HT",nf(st.ch,3)],["معامل الذيل العمودي c_VT",nf(st.cv,3)],["مساحة الأفقي لمعامل السيسنا 0.67",nf(st.Shreq,1)+" m²"],["مساحة العمودي لمعامل السيسنا 0.04",nf(st.Svreq,1)+" m²"]]; },
  eq:["c_HT = L_HT · S_HT / (c̄_W · S_W)","c_VT = L_VT · S_VT / (b_W · S_W)","S_HT = c_HT · c̄_W · S_W / L_HT"],
  note:["المعامل نقطة بداية فقط؛ بعده تأتي حسابات الاستقرار والتحكم الدقيقة. وأبعاد ذيل السيسنا هنا مقاسة من رسمها، فلا تأخذها كأرقام رسمية.","في الرسم تتأرجح الطائرة بعد كل هبّة: كلما زاد معامل الذيل العمودي عادت أسرع وبتأرجح أقل.","ذراع الذيل يُقاس من الجناح، لكن قدرة الذيل الفعلية على إرجاع الأنف تنقص كلما رجع مركز الثقل للخلف. لهذا بدليل السيسنا حد خلفي: 47.3 إنش خلف نقطة الإسناد."],
  quiz:[{q:"إذا ضاعفت ذراع الذيل الأفقي مع ثبات المعامل، المساحة المطلوبة:",o:["تتضاعف","تنقص إلى النصف","لا تتغيّر"],a:1,why:"S_HT = c_HT c̄ S_W / L_HT، فالمساحة تتناسب عكسياً مع الذراع."},
        {q:"معامل الذيل العمودي يُقسم على:",o:["الوتر المتوسط","باع الجناح","طول الجسم"],a:1,why:"الذيل العمودي يقاوم الانعراج، والطول المرجعي لعزم الانعراج هو الباع."}],
  show:{ar:"اعرض الذيل الأفقي على الطائرة",c7:["horizontal_stabilizer","vertical_stabilizer"]},
  ref:"الموضوع المقابل: التحجيم الأولي للأسطح الخلفية (Tail Volume Coefficient)."
});
