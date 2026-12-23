/* ---------- Book 5: Aircraft Structures ---------- */
LESSONS.str.push({
  ar:"الكلال (Fatigue): منحنى S-N وقاعدة ماينر", en:"Fatigue: S-N curve and Miner's rule",
  alt:"منحنى الإجهاد مقابل عدد الدورات على مقياس لوغاريتمي، ووصلة دعامة الجناح تُشد وترتخي مع كل رحلة، وشريط ضرر يمتلئ، وشق صغير يظهر عند حافة ثقب البرغي",
  intro:["المعدن يتلف من التكرار حتى لو كان الإجهاد أقل بكثير من حد الكسر. في كل رحلة ينتقل وزن السيسنا من العجلات إلى الجناح ودعامتيه، ثم يرجع إلى العجلات بعد الهبوط، فيتغير الإجهاد في الوصلات ويعود: هذه «دورة» واحدة. والمطبات والمناورات والهبوط القاسي تضيف دورات أخرى. منحنى S-N يعطي عدد الدورات حتى الكسر لكل مستوى إجهاد.",
         "قاعدة ماينر تجمع الضرر: كل دورة تستهلك جزءاً قدره 1/N من العمر، وعندما يصل المجموع إلى 1 نتوقع ظهور شق. لذلك تُقسم النتيجة على معامل أمان، ويُفحص الهيكل دورياً لاكتشاف الشقوق مبكراً. الأرقام هنا مثال للشرح: ليست إجهادات السيسنا ولا عمرها."],
  ctl:[{k:"sa",ar:"الإجهاد في كل رحلة (بعيداً عن الثقب)",min:30,max:160,step:1,v:70,f:v=>nf(v,0)+" MPa"},{k:"kt",ar:"تركيز الإجهاد عند حافة ثقب البرغي Kt",min:1,max:4,step:0.05,v:2.5,f:v=>nf(v,2)},
       {k:"fpd",ar:"مرات الإقلاع والهبوط في اليوم",min:1,max:20,step:1,v:6,f:v=>nf(v,0)},{k:"sf",ar:"معامل الأمان على العمر",min:1,max:5,step:0.5,v:3,f:v=>nf(v,1)}],
  pre:[{ar:"تدريب: دورات حول المطار",set:{sa:70,kt:2.5,fpd:16,sf:3}},{ar:"رحلات تنقّل قليلة",set:{sa:70,kt:2.5,fpd:2,sf:3}},{ar:"ثقب بحافة مخدوشة",set:{kt:3.8}}],
  init(st){ st.cyc=0; },
  calc(st){ st.smax=st.sa*st.kt; st.lgN=5.3-4*Math.log10(st.smax/190); st.N=Math.pow(10,st.lgN); st.Nd=st.N/st.sf; st.years=st.Nd/(st.fpd*365); },
  step(st,dt){ st.cyc+=dt*st.Nd/16; if(st.cyc>st.Nd*1.15) st.cyc=0; },
  draw(g,W,H,st,C){
    const r={x:W*0.1,y:H*0.1,w:W*0.48,h:H*0.7};
    const sup="⁰¹²³⁴⁵⁶⁷⁸⁹", P=lplot(g,r,[2,9],[20,600],{log:true,xt:r.w<300?[2,4,6,8]:[2,3,4,5,6,7,8,9],xf:t=>"10"+sup[t],yt:[20,50,100,200,500],xl:"عدد الدورات حتى الكسر",xlr:true,yl:"الإجهاد (MPa)"});
    const pts=[]; for(let lg=2;lg<=9;lg+=0.05){ const S=190*Math.pow(10,(5.3-lg)/4); if(S<=600) pts.push([P.X(lg),P.Y(S)]); } lline(g,pts,C.struct,2.5);
    const lx=clamp(st.lgN,2,9), ly=clamp(st.smax,20,600); ldot(g,P.X(lx),P.Y(ly),6,C.power); lline(g,[[P.X(lx),P.Y(ly)],[P.X(lx),r.y+r.h]],C.power,1,[3,3]);
    /* the end fitting of the wing strut: a lug pulled at each flight, its bolt hole, and the crack from the edge of the hole across the pull */
    const D=st.cyc/st.Nd, fx=W*0.81, fy=H*0.38, R=Math.min(W*0.1,H*0.17), pull=0.35+0.65*Math.max(0,Math.sin(st.t*5)), hr=R*0.36, hw=R*0.85, hh=R*1.35;
    g.fillStyle=mixC(C.panel,C.struct,0.35); g.strokeStyle=C.ink; g.lineWidth=1.5; g.beginPath(); g.moveTo(fx-hw,fy-hh); g.lineTo(fx+hw,fy-hh); g.lineTo(fx+hw,fy+hh); g.lineTo(fx-hw,fy+hh); g.closePath(); g.fill(); g.stroke();
    g.fillStyle=mixC(C.panel,C.power,0.25+0.5*pull); g.beginPath(); g.arc(fx,fy,hr*1.5,-0.7,0.7); g.arc(fx,fy,hr*1.5,Math.PI-0.7,Math.PI+0.7); g.fill();
    g.fillStyle=C.panel; g.beginPath(); g.arc(fx,fy,hr,0,Math.PI*2); g.fill(); g.stroke();
    if(st.kt>3.3){ g.fillStyle=C.panel; g.beginPath(); g.moveTo(fx+hr*0.9,fy-hr*0.35); g.lineTo(fx+hr*1.45,fy); g.lineTo(fx+hr*0.9,fy+hr*0.35); g.closePath(); g.fill(); lline(g,[[fx+hr*0.94,fy-hr*0.33],[fx+hr*1.45,fy],[fx+hr*0.94,fy+hr*0.33]],C.ink,1.2); }   /* a scratched edge */
    [-1,1].forEach(d=>larrow(g,fx,fy+d*(hh+3),fx,fy+d*(hh+5+R*0.7*pull),C.hyd,2,7));
    if(D>0.7){ const q=Math.min(1,(D-0.7)/0.4), x0=fx+hr*(st.kt>3.3?1.4:1); lline(g,[[x0,fy],[x0+q*(fx+hw-x0),fy-R*0.05*q]],C.power,2.4); }
    ltx(g,"ثقب البرغي",fx,fy+hr+11,{c:C.muted,s:10,rtl:true});
    const bx=W*0.66, by=H*0.83, bw=W*0.3; g.fillStyle=mixC(C.panel,C.ink,0.08); g.fillRect(bx,by,bw,12); g.fillStyle=D<0.8?C.ctrl:C.power; g.fillRect(bx,by,bw*Math.min(1,D),12);
    ltx(g,"الضرر المتراكم",bx+bw,by-27,{s:11,w:600,a:"right",rtl:true}); ltx(g,"D = "+nf(D,2),bx+bw,by-11,{s:12,w:600,a:"right",m:true});
  },
  ro(st){ return [["الإجهاد عند حافة الثقب",nf(st.smax,0)+" MPa"],["دورات حتى الكسر (مثال)",sci(st.N,2)],["العمر التصميمي بعد معامل الأمان",sci(st.Nd,2)+" رحلة"],["بالسنوات (مثال)",nf(st.years,1)+" سنة"]]; },
  eq:["قاعدة ماينر: D = Σ nᵢ / Nᵢ ، والشق متوقع عند D ≈ 1","عند الثقب: σ_max = K_t · σ","منحنى S-N تقريبي: N ∝ σ^(−m)"],
  note:["منحنى S-N هنا شكل توضيحي لسبيكة ألمنيوم حول ثقب؛ القيم الحقيقية تأتي من اختبارات المادة والهيكل، وحدود السيسنا في دليل صيانتها.","في الخمسينيات تحطمت طائرات بسبب شقوق كلال بدأت من زوايا فتحات شبه مربعة في الجسم. الدرس الباقي: تُدوَّر زوايا كل فتحة، ويُفترض أن الشق قد يوجد فيُبحث عنه قبل أن يصير خطراً.","السيسنا تُفحص فحصاً سنوياً كل 12 شهراً. وإذا كانت تنقل ركاباً بأجرة، أو يقدّمها المدرب أو المدرسة لتدريب مأجور، فكل 100 ساعة طيران أيضاً (القاعدة الأمريكية 91.409). وقد يحدد دليل الصيانة أيضاً فحوصاً خاصة للهيكل بفتراتها."],
  quiz:[{q:"طائرتا سيسنا طارتا نفس عدد الساعات: الأولى دورات قصيرة حول المطار، والثانية رحلات طويلة هادئة. لماذا تتعب وصلات جناح الأولى أسرع؟",o:["لأن كل إقلاع وهبوط دورة حمل كاملة، وهي تعمل دورات أكثر","لأن الساعات لا تُسجّل","لأن المحرك يحدد العمر"],a:0,why:"الكلال يتجمع مع الدورات، لا مع الساعات وحدها. دورة الأرض ثم الجو ثم الأرض تحدث مرة مع كل إقلاع وهبوط، وتُضاف إليها دورات المطبات والمناورات."},
        {q:"إذا ارتفع تركيز الإجهاد Kt من 2 إلى 4:",o:["العمر ينقص قليلاً","العمر ينقص بشدة","العمر يزيد"],a:1,why:"الإجهاد يتضاعف، والعمر يتناسب مع قوة سالبة كبيرة للإجهاد (هنا الرابعة)، فينقص نحو 16 مرة."}],
  show:{ar:"اعرض دعامة الجناح والعارضة الأمامية على الطائرة",c7:["wing_strut","front_spar"]},
  ref:"الموضوع المقابل: الكلال وتراكم الضرر (Fatigue, Miner's Rule)."
});
LESSONS.str.push({
  ar:"تركيز الإجهاد حول الثقوب والنوافذ", en:"Stress concentration at holes and windows",
  alt:"لوح فيه ثقب بيضوي ملوّن حسب شدة الإجهاد، والأحمر عند حافتي الثقب العموديتين على الحمل، وأسهم الحمل على الطرفين",
  intro:["عندما يمر الحمل في لوح فيه ثقب، تلتف خطوط القوة حول الثقب وتتزاحم عند حافتيه، فيرتفع الإجهاد هناك. في الثقب الدائري يصل الإجهاد إلى 3 أضعاف الإجهاد البعيد.",
         "الثقب البيضوي الممدود عرضياً على اتجاه الحمل أخطر: Kt = 1 + 2a/b، أما إذا كان ممدوداً مع الحمل فيقل. وإذا كان اللوح مشدوداً بالاتجاه الثاني أيضاً، ينقص الإجهاد عند الحافة قليلاً.",
         "في السيسنا ثقوب كثيرة من هذا النوع: ثقوب البرشام في الجلد، وفتحات الفحص تحت الجناح، وفتحات تخفيف الوزن في الأضلاع. قيمة الإجهاد هنا مثال للشرح."],
  ctl:[{k:"ab",ar:"نسبة الثقب: العرضي a ÷ الطولي b",min:0.25,max:3,step:0.05,v:1,f:v=>nf(v,2)},{k:"s",ar:"الإجهاد البعيد σ",min:20,max:150,step:1,v:90,f:v=>nf(v,0)+" MPa"}],
  tog:[{k:"bi",ar:"شد بالاتجاه الثاني أيضاً (نصف الأول)",v:false}],
  pre:[{ar:"ثقب دائري",set:{ab:1}},{ar:"بيضوي عرضي على الحمل",set:{ab:3}},{ar:"بيضوي مع الحمل",set:{ab:0.4}}],
  init(st){},
  calc(st){ st.kt=1+2*st.ab; st.kEff=st.bi?st.kt-0.5:st.kt; st.max=st.s*st.kEff; },
  step(st,dt){},
  draw(g,W,H,st,C){
    const cx=W*0.42, cy=H*0.5, pw=W*0.6, ph=H*0.66, base=Math.min(pw,ph)*0.13, a=base*Math.sqrt(st.ab), b=base/Math.sqrt(st.ab);
    const key=[st.ab,st.bi,Math.round(pw),Math.round(ph),C.ctrl,C.fuel,C.power].join("|");
    if(st._key!==key){
      const iw=Math.ceil(pw/3), ih=Math.ceil(ph/3), off=document.createElement("canvas"); off.width=iw; off.height=ih; const og=off.getContext("2d"), img=og.createImageData(iw,ih);
      const c1=hx(C.ctrl), c2=hx(C.fuel), c3=hx(C.power);
      for(let j=0;j<ih;j++) for(let i=0;i<iw;i++){
        const x=i*3-pw/2, y=j*3-ph/2, e=(x*x)/(a*a)+(y*y)/(b*b), k=4*(i+j*iw);
        if(e<1){ img.data[k+3]=0; continue; }
        const rr=Math.sqrt(e), cosT=Math.abs(x)/(a*rr), fall=Math.pow(rr,2.4), conc=1+(st.kEff-1)*cosT*cosT/fall-0.6*(1-cosT*cosT)/fall;
        const v=clamp((conc-0.7)/5,0,1), cc=v<0.5?c1.map((q,u)=>q+(c2[u]-q)*v*2):c2.map((q,u)=>q+(c3[u]-q)*(v-0.5)*2);
        img.data[k]=cc[0]; img.data[k+1]=cc[1]; img.data[k+2]=cc[2]; img.data[k+3]=235; }
      og.putImageData(img,0,0); st._off=off; st._key=key; }
    g.imageSmoothingEnabled=true; g.drawImage(st._off,cx-pw/2,cy-ph/2,pw,ph);
    g.strokeStyle=C.ink; g.lineWidth=1.5; g.strokeRect(cx-pw/2,cy-ph/2,pw,ph); g.beginPath(); g.ellipse(cx,cy,a,b,0,0,Math.PI*2); g.stroke();
    for(let i=-2;i<=2;i++){ larrow(g,cx+i*pw*0.18,cy-ph/2-3,cx+i*pw*0.18,cy-ph/2-22,C.ink,2,7); larrow(g,cx+i*pw*0.18,cy+ph/2+3,cx+i*pw*0.18,cy+ph/2+22,C.ink,2,7); }
    if(st.bi){ [-1,0,1].forEach(i=>{ larrow(g,cx-pw/2-3,cy+i*ph*0.25,cx-pw/2-18,cy+i*ph*0.25,C.muted,1.6,6); larrow(g,cx+pw/2+3,cy+i*ph*0.25,cx+pw/2+18,cy+i*ph*0.25,C.muted,1.6,6); }); }
    ldot(g,cx+a,cy,4,C.ink); ldot(g,cx-a,cy,4,C.ink);
    const lx=cx+pw/2+26; ltx(g,"σ_max",lx,H*0.36,{s:11,a:"left",m:true,c:C.muted}); ltx(g,nf(st.max,0)+" MPa",lx,H*0.36+16,{s:13,w:600,a:"left",m:true,c:C.power});
    ltx(g,"K = "+nf(st.kEff,2),lx,H*0.36+34,{s:12,a:"left",m:true});
  },
  ro(st){ return [["Kt (حمل باتجاه واحد)",nf(st.kt,2)],["أقصى إجهاد على الحافة",nf(st.max,0)+" MPa"],["المعامل الفعلي",nf(st.kEff,2)+" ×"]]; },
  eq:["ثقب دائري: σ_max = 3σ","ثقب بيضوي (a عمودي على الحمل): K_t = 1 + 2a/b","حملان σ₁ و σ₂: σ_max ≈ σ₁(1 + 2a/b) − σ₂"],
  note:["لهذا تكون فتحات الأضلاع دائرية، وزوايا الأبواب والنوافذ مستديرة، ويُقوّى اللوح حول الفتحات الكبيرة. أما ثني حواف فتحات الأضلاع فلسبب آخر: يعيد الصلابة إلى الصفيحة الرقيقة.","الشق يشبه ثقباً بيضوياً رفيعاً جداً (a كبيرة و b صغيرة جداً)، فتركيز الإجهاد عند طرفه هائل؛ لذلك يُثقب طرف الشق أحياناً (Stop-drill) لإيقاف نموه، مثلاً في الأغطية الانسيابية. أما القطع الحاملة فلا يكفيها هذا: يُتبع دليل الصيانة.","التلوين توضيحي، ويطابق الحل الدقيق عند حافة الثقب فقط."],
  quiz:[{q:"ثقب دائري في لوح تحت شد 100 MPa، أقصى إجهاد:",o:["100 MPa","200 MPa","300 MPa"],a:2,why:"Kt = 3 للثقب الدائري."},
        {q:"أي شكل فتحة أفضل في صفيحة محمّلة؟",o:["مربع بزوايا حادة","مستطيل بزوايا مستديرة كبيرة","مثلث"],a:1,why:"نصف قطر الزاوية الكبير يقلل تركيز الإجهاد."}],
  show:{ar:"اعرض أضلاع الجناح وجلده على الطائرة",c7:["wing_rib","wing_skin"]},
  ref:"الموضوع المقابل: تركيز الإجهاد (Stress Concentrations)."
});
