/* ---------- Book 14: Maintenance Engineering and Reliability (3/3): fluids, weighing, repairs, planning ---------- */
/* ---- 19 ---- */
/* the metals and their sources, what dilutes a sample and what the analysis cannot see: our lesson E087 (FAA-H-8083-32B). No source gives a limit in ppm or the time
   between samples: the readings, the 50 hours between them and the size of the jump are examples */
LK("mnt",{
  ar:"تحليل الزيت: مخطط التحكم وكشف الاتجاه", en:"Oil analysis and control charts",
  alt:"قنينة عينة من زيت محرك السيسنا فيها جسيمات، ومنحنى تركيز معدن البلى مع ساعات التشغيل وخط حد التحكم العلوي ونقطة الإنذار",
  intro:["يمر زيت محرك السيسنا على المحامل والأسطوانات وعمود الكامات ثم يعود إلى الحوض ومعه جسيمات معدنية دقيقة من البلى. تُؤخذ عينة عند تغيير الزيت، ويقيس المختبر تركيز كل معدن (جزء في المليون ppm): الحديد مثلاً من الأسطوانات وعمود الكامات والتروس، والنحاس من المحامل والجلب، والألمنيوم من المكابس. القيمة المرجعية من الفترة الأولى المستقرة: متوسط m وانحراف معياري s. وحد التحكم العلوي UCL = m + 3s.",
         "في هذا الدرس يصدر الإنذار حين تتجاوز قراءتان متتاليتان الحد. زيادة بطيئة في التركيز (بلى طبيعي) تختلف عن قفزة مفاجئة قد تدل على عطل ناشئ في محمل أو أسطوانة أو عمود الكامات. وكلما كان الضجيج أقل قلّ زمن كشف القفزة. لا تحكم من عينة واحدة: الاتجاه هو المهم، ومعه ما تجده في المرشح."],
  ctl:[{k:"mu",ar:"التركيز الأساسي",min:2,max:20,step:0.5,v:6,f:v=>nf(v,1)+" ppm"},{k:"sg",ar:"ضجيج القياس",min:0.3,max:3,step:0.1,v:1,f:v=>nf(v,1)+" ppm"},{k:"dr",ar:"انجراف بطيء",min:0,max:2,step:0.05,v:0.1,f:v=>nf(v,2)+" ppm/100h"},{k:"sp",ar:"حجم القفزة",min:0,max:30,step:0.5,v:8,f:v=>nf(v,1)+" ppm"},{k:"ts",ar:"بدء القفزة",min:450,max:1800,step:50,v:1200,f:v=>nf(v,0)+" h"}],
  pre:[{ar:"بلا عطل",set:{sp:0,dr:0.1}},{ar:"عطل ناشئ سريع",set:{sp:25,ts:900}},{ar:"ضجيج عالٍ",set:{sg:2.5}}],
  calc(st){ const rnd=i=>{ const v=Math.sin(i*12.9898+4.1414)*43758.5453; return (v-Math.floor(v))*2-1; }; st.pts=[]; for(let i=0;i<=40;i++){ const t=i*50, v=st.mu+st.dr*t/100+(t>st.ts?st.sp*(1-Math.exp(-(t-st.ts)/150)):0)+st.sg*1.7*rnd(i+1); st.pts.push([t,Math.max(0,v)]); } const b=st.pts.slice(0,9).map(p=>p[1]); st.m=b.reduce((a,c)=>a+c,0)/b.length; st.s=Math.sqrt(b.reduce((a,c)=>a+(c-st.m)**2,0)/(b.length-1)); st.ucl=st.m+3*Math.max(st.s,0.2); st.al=null; for(let i=9;i<st.pts.length-1;i++){ if(st.pts[i][1]>st.ucl&&st.pts[i+1][1]>st.ucl){ st.al=st.pts[i+1][0]; break; } } st.dl=st.al!=null&&st.sp>0&&st.al>st.ts?st.al-st.ts:null; },
  scene(g,r,st,C){ const xm=r.x+r.w*0.5, bw=Math.min(r.w*0.5,r.h*0.42), x0=xm-bw/2, y0=r.y+r.h*0.33, H=r.h*0.36, tm=(st.t*160+100)%2000, i0=Math.min(40,Math.floor(tm/50)), v=st.pts[i0][1], n=Math.round(clamp(v*3,2,110)), al=st.al!=null, hot=v>st.ucl;
    g.fillStyle=mixC(C.panel,C.struct,0.7); g.strokeStyle=C.ink; g.lineWidth=1.4; g.fillRect(xm-bw*0.24,y0-20,bw*0.48,13); g.strokeRect(xm-bw*0.24,y0-20,bw*0.48,13); g.fillStyle=C.panel; g.beginPath(); g.moveTo(xm-bw*0.19,y0-7); g.lineTo(xm+bw*0.19,y0-7); g.lineTo(xm+bw*0.19,y0); g.quadraticCurveTo(x0+bw,y0+2,x0+bw,y0+14); g.lineTo(x0+bw,y0+H); g.lineTo(x0,y0+H); g.lineTo(x0,y0+14); g.quadraticCurveTo(x0,y0+2,xm-bw*0.19,y0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle=mixC(C.panel,C.fuel,0.45); g.fillRect(x0+1.5,y0+22,bw-3,H-23.5); for(let i=0;i<n;i++){ const x=x0+6+((i*61+st.t*6)%(bw-12)), y=y0+27+((i*37)%Math.round(H-33)); ldot(g,x,y,1.3+(i%3)*0.5,C.ink,0.8); }
    ltx(g,"عينة عند "+nf(i0*50,0)+" h",xm,r.y+r.h*0.04,{s:12,rtl:true,c:C.muted}); ltx(g,nf(v,1)+" ppm",xm,r.y+r.h*0.125,{s:17,w:700,m:true,c:hot?C.power:C.ink}); kBar(g,r.x+r.w*0.12,r.y+r.h*0.79,r.w*0.76,8,v/Math.max(st.ucl*2,1),hot?"power":"hyd",C,"حد التحكم "+nf(st.ucl,1)+" ppm");
    ltx(g,al?"الإنذار عند "+nf(st.al,0)+" h":"لا إنذار",xm,r.y+r.h*0.89,{s:13,w:700,rtl:true,c:al?C.power:C.hyd}); if(al) ltx(g,st.dl!=null?"بعد "+nf(st.dl,0)+" h من بدء القفزة":st.sp>0?"قبل القفزة: الارتفاع البطيء وحده":"من الارتفاع البطيء وحده",xm,r.y+r.h*0.97,{s:11,rtl:true,c:C.muted}); },
  plot(st){ return {x:[0,2050],xt:[0,900,1800],y:[0,Math.max(st.ucl*1.3,Math.max(...st.pts.map(p=>p[1]))*1.1)],xl:"ساعات التشغيل",yl:"ppm",lines:[{pts:st.pts,c:"hyd",w:1.8}],hl:[{y:st.ucl,c:"power",t:"UCL"},{y:st.m,c:"muted",t:"المتوسط"}],vl:st.sp>0?[{x:st.ts,c:"muted",t:"القفزة"}]:[],dots:st.al!=null?[{x:st.al,y:st.pts[Math.round(st.al/50)][1],c:"power"}]:[]}; },
  ro(st){ return [["المتوسط المرجعي",nf(st.m,2)+" ppm"],["الانحراف s",nf(st.s,2)],["حد التحكم UCL",nf(st.ucl,2)+" ppm"],["ساعة الإنذار",st.al!=null?nf(st.al,0)+" h":"لا إنذار"],["زمن الكشف بعد القفزة",st.dl!=null?nf(st.dl,0)+" h":"—"]]; },
  eq:["UCL = m + 3 s","إنذار: قراءتان متتاليتان > UCL","m وs من فترة الأساس (أول 400 h)"],
  note:["بيانات المختبر هنا مولّدة وثابتة لكل إعداد حتى تتكرر النتيجة، وعينة كل 50 ساعة مثال. في الواقع تُحلَّل عدة معادن معاً (حديد ونحاس وألمنيوم وغيرها) لتحديد المصدر.","حدود الإنذار الفعلية يعطيها المختبر وصانع المحرك لكل معدن وطراز. والمخطط ينبه الفني، والقرار يحتاج أدلة أخرى مثل محتوى المرشح وفحص الانضغاط.","الزيت الجديد الذي تضيفه بين تغييرين يخفف التركيز، فاكتب للمختبر كم أضفت وكم ساعة عمل هذا الزيت. والجسيمات الكبيرة لا يراها التحليل جيداً: ابحث عنها في المرشح والمصفاة."],
  quiz:[{q:"ما فائدة حد التحكم 3s؟",o:["تمييز القفزة الحقيقية عن التذبذب العشوائي","زيادة الضجيج","لا فائدة"],a:0,why:"أغلب التذبذب العشوائي يبقى دونه."},
        {q:"ضجيج قياس أكبر يجعل كشف القفزة:",o:["أبطأ","أسرع","كما هو"],a:0,why:"UCL ترتفع وتحتاج قفزة أكبر."}],
  show:{ar:"اعرض مرشح الزيت على الطائرة",c7:["oil_filter","oil_filler_dipstick"]},
  ref:"الموضوع: تحليل الزيوت ومراقبة الحالة (Oil Analysis)."
});
/* ---- 20 ---- */
/* everything is measured from the manual's datum, the lower front face of the firewall. Wheels: main 58.2 in and nose -6.8 in, 65 in apart (gear.main_arm_in,
   gear.nose_arm_in, gear.wheelbase); mean chord 58.8 in from 25.9 in (cg.mac_in, cg.lemac_in). Limits of the normal category: 35 in to 1,950 lb, then a straight line to
   41 in at 2,550 lb; aft 47.3 in (cg.fwd_1950_in, cg.fwd_2550_in, cg.aft_in). The weighing steps and x = A - W_nose B / W: section 6 of the 172S manual.
   The opening loads are not printed anywhere: they are the standard empty weight 1,663 lb (weight.empty_standard) at 38.1 in, the arm of the empty aircraft in the
   manual's sample loading problem (cg.empty_in) */
const mnLE=25.9, mnMC=58.8, mnAF=47.3, mnFW=W=>35+6*clamp((W-1950)/600,0,1), mnPC=x=>(x-mnLE)/mnMC*100;
LK("mnt",{
  ar:"وزن الطائرة ومركز الثقل من خلايا الأحمال", en:"Aircraft weighing and centre of gravity",
  alt:"السيسنا على ثلاثة موازين تحت العجلة الأمامية والعجلتين الرئيسيتين، ومركز الثقل محسوب من الأحمال نسبة لوتر الجناح، ومنحنى مركز الثقل مع حمل العجلة الأمامية",
  intro:["لمعرفة الوزن الفارغ ومركز ثقله تُوزَن السيسنا على ثلاثة موازين: تحت العجلة الأمامية وتحت كل عجلة رئيسية. الوزن الكلي هو مجموع القراءات الثلاث. وعزوم الأحمال تعطي موضع مركز الثقل خلف المرجع، وهو أسفل الوجه الأمامي للجدار الناري: x_cg = A − W_N · B / W، حيث W_N حمل العجلة الأمامية وA بُعد العجلتين الرئيسيتين خلف المرجع، وB المسافة بين العجلة الأمامية والرئيسيتين.",
         "كل المسافات تُقاس من المرجع نفسه، وإلا كان الناتج خطأً. بعدها يُحوَّل x_cg إلى نسبة من الوتر الهوائي الوسطي (MAC): تُطرح منه بداية الوتر ثم يُقسم على طوله. وتر السيسنا يبدأ 25.9 إنشاً خلف المرجع وطوله 58.8 إنشاً. توزن الطائرة في حظيرة مغلقة، مستوية، والفرامل محررة، والوقود مُصرَّف، والزيت كامل، والقلابات مرفوعة. وفرق كبير بين الرئيسيتين يدل على ميل جانبي أو خطأ قراءة."],
  ctl:[{k:"wn",ar:"حمل العجلة الأمامية",min:250,max:700,step:1,v:514,f:v=>nf(v,0)+" lb"},{k:"wl",ar:"حمل الرئيسية اليسرى",min:450,max:1100,step:1,v:576,f:v=>nf(v,0)+" lb"},{k:"wr",ar:"حمل الرئيسية اليمنى",min:450,max:1100,step:1,v:573,f:v=>nf(v,0)+" lb"},{k:"A",ar:"A: الرئيسيتان خلف المرجع",min:55,max:62,step:0.1,v:58.2,f:v=>nf(v,1)+" in"},{k:"L",ar:"B: المسافة بين الأمامية والرئيسية",min:62,max:68,step:0.1,v:65,f:v=>nf(v,1)+" in"}],
  pre:[{ar:"السيسنا فارغة",set:{wn:514,wl:576,wr:573,A:58.2,L:65}},{ar:"محمّلة إلى 2,550 رطلاً",set:{wn:560,wl:995,wr:995,A:58.2,L:65}},{ar:"حمل أمامي مرتفع",set:{wn:680,wl:576,wr:573,A:58.2,L:65}}],
  calc(st){ st.W=st.wn+st.wl+st.wr; st.x=st.A-st.wn*st.L/st.W; st.cg=mnPC(st.x); st.im=(st.wl-st.wr)/st.W*100; st.cgf=w=>mnPC(st.A-w*st.L/st.W); st.xf=mnFW(st.W); st.lo=mnPC(st.xf); st.hi=mnPC(mnAF); st.ok=st.W<=2550&&st.x>=st.xf&&st.x<=mnAF; st.stt=st.W>2550?"فوق الوزن الأقصى 2,550 lb":st.x<st.xf?"أمام الحد الأمامي":st.x>mnAF?"خلف الحد الخلفي":"المركز ضمن الحدود"; },
  scene(g,r,st,C){ const S=Math.min(r.w*1.06,r.h*0.95), k=0.1063*S, xm=r.x+r.w*0.5, cx=xm-1.24*k, cy=r.y+r.h*0.36, X=m=>cx+(m-2.9)*k, gy=cy+0.1275*S, nx=X(1.02), mx=X(2.671), c=st.ok?C.hyd:C.power; lplane(g,cx,cy,S,0,C,{c7:1});
    [nx,mx].forEach(x=>{ g.fillStyle=mixC(C.panel,C.struct,0.8); g.strokeStyle=C.ink; g.lineWidth=1.2; g.fillRect(x-9,gy,18,6); g.strokeRect(x-9,gy,18,6); larrow(g,x,gy+26,x,gy+8,C.hyd,2.2,7); }); ltx(g,nf(st.wn,0)+" lb",nx+9,gy+35,{s:11,m:true,w:600,a:"right"}); ltx(g,"الأمامية",nx+9,gy+48,{s:10,rtl:true,a:"right",c:C.muted}); ltx(g,nf(st.wl+st.wr,0)+" lb",mx-7,gy+35,{s:11,m:true,w:600,a:"left"}); ltx(g,"الرئيسيتان",mx-7,gy+48,{s:10,rtl:true,a:"left",c:C.muted});
    const IN=x=>nx+(x+6.8)/65*(mx-nx), dx=IN(0), gx=IN(clamp(st.x,-6.8,75)), hy=cy+0.0053*S; lline(g,[[dx,cy-0.13*S],[dx,gy]],C.muted,1.1,[3,3]); ltx(g,"المرجع",dx-3,cy-0.13*S-7,{s:9,rtl:true,c:C.muted,a:"right"}); lline(g,[[gx,cy-0.15*S],[gx,hy]],c,1.2); ldot(g,gx,hy,5.5,c); ltx(g,"مركز الثقل",gx-2,cy-0.15*S-8,{s:11,w:700,rtl:true,c,a:"left"});
    const bx=r.x+r.w*0.06, bw=r.w*0.88, by=r.y+r.h*0.81, Q=p=>bx+bw*clamp(p,0,50)/50; g.fillStyle=mixC(C.panel,C.hyd,0.3); g.fillRect(Q(st.lo),by,Q(st.hi)-Q(st.lo),11); g.strokeStyle=C.ink; g.lineWidth=1.2; g.strokeRect(bx,by,bw,11); ldot(g,Q(st.cg),by+5.5,5.5,c); ltx(g,"MAC "+nf(st.cg,1)+" %",clamp(Q(st.cg),bx+36,bx+bw-36),by-10,{s:12,w:700,m:true});
    ltx(g,"الوزن "+nf(st.W,0)+" lb",r.x+r.w*0.73,r.y+r.h*0.03,{s:12,w:700,rtl:true}); ltx(g,"x = "+nf(st.x,1)+" in",r.x+r.w*0.23,r.y+r.h*0.03,{s:12,w:700,m:true}); ltx(g,st.stt,xm,r.y+r.h*0.95,{s:13,w:700,rtl:true,c}); },
  plot(st){ return {x:[250,740],xt:[300,500,700],y:[-10,52],yt:[0,20,40],xl:"حمل العجلة الأمامية lb",yl:"MAC %",curves:[{f:w=>w>700?NaN:st.cgf(w),c:"hyd"}],hband:[{y0:st.lo,y1:st.hi,c:"hyd",a:0.16}],dots:[{x:st.wn,y:st.cg,c:st.ok?"hyd":"power"}]}; },
  ro(st){ return [["الوزن الكلي",nf(st.W,0)+" lb"],["بعد مركز الثقل خلف المرجع",nf(st.x,1)+" in"],["مركز الثقل % MAC",nf(st.cg,1)+" %"],["فرق الرئيسيتين",nf(st.im,2)+" %"],["الحدود عند هذا الوزن",nf(st.xf,1)+"–"+nf(mnAF,1)+" in"],["الحالة",st.stt]]; },
  eq:["W = W_N + W_L + W_R","x_cg = A − W_N · B / W   (من المرجع)","CG% = (x_cg − 25.9) / 58.8 × 100"],
  note:["حدود الفئة العادية خلف المرجع: الأمامي 35 إنشاً حتى 1,950 رطلاً ثم يزيد بخط مستقيم إلى 41 عند 2,550، والخلفي 47.3. هذه الحدود للطائرة المحمّلة للطيران، والوزنة تعطي الوزن الفارغ ومركزه، ومنهما يبدأ حساب كل رحلة.","أحمال الموازين هنا محسوبة من الوزن الفارغ القياسي 1,663 رطلاً، وليست وزنة طائرة حقيقية. والمسافتان A وB تُقاسان على الطائرة نفسها بخيط شاقول، لأن الإطار والدعامة يغيّرانهما قليلاً.","قبل القراءة تُنفخ الإطارات بضغطها الصحيح وتُصفَّر الموازين، وبعدها يُطرح وزن كل مسند فوق الميزان. وفرق كبير بين الرئيسيتين يستدعي فحص استواء الطائرة والموازين."],
  quiz:[{q:"زيادة حمل العجلة الأمامية مع ثبات الوزن الكلي تجعل مركز الثقل:",o:["أكثر تقدماً","أكثر تأخراً","كما هو"],a:0,why:"يقترب من العجلة الأمامية."},
        {q:"ماذا نحتاج لتحويل x_cg إلى % MAC؟",o:["موضع بداية الوتر وطوله","الارتفاع","السرعة"],a:0,why:"(x − LEMAC) / MAC، وكلها من المرجع نفسه."}],
  show:{ar:"اعرض دعامة العجلة الأمامية",c7:["nose_gear_strut","main_gear_strut"]},
  ref:"الموضوع: الوزن والتوازن بالوزن الفعلي (Weighing and Balance)."
});
/* ---- 21 ---- */
/* the example is a fibreglass fairing that carries no structural load (our lesson E045). Scarf of about 50 times the thickness of the face ply for a hole under 3 in,
   light pressure from sand bags or a vacuum bag: FAA AC 43.13-1B, 3-2 and 3-3. The stress in the laminate, its thickness and the strength of the resin are examples */
LK("mnt",{
  ar:"إصلاح المركّبات: نسبة الوصلة المشطوفة", en:"Composite scarf repair and bond shear",
  alt:"لوح من الألياف الزجاجية فيه رقعة مشطوفة بنسبة ميل، ومنحنى إجهاد القص في طبقة اللصق مع نسبة الشطف",
  intro:["أغطية عجلات السيسنا وأطراف جناحها في الغالب من ألياف زجاجية، وهي أجزاء لا تحمل هيكل الطائرة. لإصلاح شق فيها تُزال المنطقة التالفة وتُصنفر حافتها بميل متدرج (scarf)، ثم تُلصق طبقات جديدة بالميل نفسه. حين يعمل اللوح بإجهاد σ، تتوزع القوة على سطح اللصق المائل بزاوية θ: قص τ يزحلق الوجهين أحدهما على الآخر، وإجهاد عمودي σ_n يباعد بينهما. ونسبة الشطف n هي طول الميل مقسوماً على سماكة اللوح.",
         "كلما كبرت n (أشد تدرجاً) قلّ إجهاد القص على اللاصق، لكن المنطقة المصنفرة أكبر (الطول = n × السماكة لكل جانب). المرجع العام AC 43.13-1B يذكر للثقوب الصغيرة شطفاً بنحو 50 ضعف سماكة طبقة الوجه. إجهاد الغطاء قليل، فحساب القص وحده يقبل شطفاً أقصر بكثير. لكن هذا الحساب لا يرى التقشير وتركّز الإجهاد عند الحافة، لذلك يُتبع الدليل أو المرجع لا الحساب."],
  ctl:[{k:"n",ar:"نسبة الشطف 1 : n",min:5,max:60,step:1,v:50,f:v=>"1 : "+nf(v,0)},{k:"sg",ar:"إجهاد اللوح",min:10,max:200,step:5,v:40,f:v=>nf(v,0)+" MPa"},{k:"ta",ar:"مقاومة قص اللاصق",min:5,max:30,step:1,v:12,f:v=>nf(v,0)+" MPa"},{k:"tk",ar:"سماكة اللوح",min:0.5,max:5,step:0.5,v:1.5,f:v=>nf(v,1)+" mm"}],
  pre:[{ar:"شطف متدرج",set:{n:50,sg:40}},{ar:"شطف حاد",set:{n:8,sg:40}},{ar:"شطف حاد وإجهاد عالٍ",set:{n:8,sg:150,ta:12}}],
  calc(st){ st.th=Math.atan(1/st.n); st.tau=st.sg*Math.sin(st.th)*Math.cos(st.th); st.sn=st.sg*Math.sin(st.th)**2; st.L=st.n*st.tk; st.ratio=st.tau/st.ta; st.ok=st.ratio<=1; const s=st.ta/st.sg; st.nmin=s>=0.5?1:1/Math.tan(Math.asin(2*s)/2); st.tf=n=>{ const t=Math.atan(1/n); return st.sg*Math.sin(t)*Math.cos(t); }; },
  scene(g,r,st,C){ const xm=r.x+r.w*0.5, x0=r.x+r.w*0.12, x1=r.x+r.w*0.88, y=r.y+r.h*0.38, H=clamp(10+st.tk*7,12,46), len=(x1-x0)*clamp(0.06+st.n/60*0.74,0.1,0.8), a=xm-len/2, b=xm+len/2, col=st.ok?C.hyd:C.power, poly=(P,f)=>{ g.beginPath(); P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.fillStyle=f; g.fill(); }; g.strokeStyle=C.ink; g.lineWidth=1.4;
    poly([[x0,y],[a,y],[b,y+H],[x0,y+H]],mixC(C.panel,C.struct,0.55)); g.stroke(); poly([[x1,y],[a,y],[b,y+H],[x1,y+H]],mixC(C.panel,C.ctrl,0.45)); g.stroke(); const n=Math.max(2,Math.round(st.tk*2)); for(let i=1;i<n;i++) lline(g,[[x0+1,y+H*i/n],[x1-1,y+H*i/n]],C.muted,0.8,[4,3],0.6); lline(g,[[a,y],[b,y+H]],col,3.4);
    larrow(g,x0-2,y+H/2,r.x+r.w*0.01,y+H/2,C.power,2.6,9); larrow(g,x1+2,y+H/2,r.x+r.w*0.99,y+H/2,C.power,2.6,9); ltx(g,"القديم",x0+2,y-10,{s:10,rtl:true,a:"left",c:C.muted}); ltx(g,"الرقعة",x1-2,y-10,{s:10,rtl:true,a:"right",c:C.muted});
    ltx(g,"الشطف 1 : "+nf(st.n,0),xm,r.y+r.h*0.06,{s:15,w:700,rtl:true}); ltx(g,"θ = "+nf(st.th/D2R,1)+"°",xm,r.y+r.h*0.15,{s:12,m:true,c:C.muted}); ltx(g,"طول الشطف لكل جانب "+nf(st.L,0)+" mm",xm,r.y+r.h*0.66,{s:12,rtl:true,c:C.muted});
    ltx(g,"τ = "+nf(st.tau,1)+" MPa",xm,r.y+r.h*0.77,{s:15,w:700,m:true,c:col}); ltx(g,"اللاصق يتحمل "+nf(st.ta,0)+" MPa",xm,r.y+r.h*0.86,{s:12,rtl:true}); const sh=st.ok&&st.n<40;   /* the shear alone accepts it, the reference (about 50) does not */ ltx(g,sh?"القص وحده مقبول، والمرجع نحو 50":st.ok?"القص مقبول":"القص كبير: زِد n إلى "+nf(Math.ceil(st.nmin),0),xm,r.y+r.h*0.95,{s:sh?11:13,w:700,rtl:true,c:sh?C.ink:col}); },
  plot(st){ return {x:[5,63],xt:[10,30,50],y:[0,Math.max(st.tf(5),st.ta)*1.2],xl:"n",yl:"إجهاد القص MPa",curves:[{f:st.tf,c:"hyd"}],hl:[{y:st.ta,c:"power",t:"مقاومة اللاصق"}],dots:[{x:st.n,y:st.tau,c:st.ok?"hyd":"power"}]}; },
  ro(st){ return [["زاوية الشطف",nf(st.th/D2R,2)+"°"],["إجهاد القص",nf(st.tau,1)+" MPa"],["الإجهاد العمودي",nf(st.sn,2)+" MPa"],["نسبة للمقاومة",nf(st.ratio*100,0)+" %"],["أقل n بحساب القص وحده",nf(Math.ceil(st.nmin),0)],["طول الشطف لكل جانب",nf(st.L,0)+" mm"]]; },
  eq:["tan θ = 1 / n","τ = σ sin θ cos θ","σ_n = σ sin² θ","الطول = n × t"],
  note:["نموذج مبسط لوصلة لاصقة تحت إجهاد منتظم، والإجهاد والسماكة ومقاومة اللاصق أمثلة للتدريب. نوع القماش والراتنج وعدد الطبقات وطول الشطف من دليل الطائرة، أو من المرجع العام حيث يُقبل لجزء غير حامل.","يتصلب الراتنج بالزمن والحرارة اللذين يحددهما صانعه، تحت ضغط خفيف من أكياس رمل أو كيس تفريغ. بعدها يُفحص الإصلاح بالنظر وبالنقر: الصوت المكتوم يدل على انفصال.","غبار الألياف والراتنج يؤذي الرئتين والجلد والعينين: كمامة مناسبة ونظارة وقفازات."],
  quiz:[{q:"شطف أكثر تدرجاً (n أكبر) يعطي إجهاد قص:",o:["أقل","أكبر","كما هو"],a:0,why:"sin θ cos θ ≈ 1/n."},
        {q:"ما ثمن زيادة n؟",o:["منطقة إزالة وإصلاح أكبر","اللاصق أضعف","لا ثمن"],a:0,why:"الطول = n × السماكة."}],
  show:{ar:"اعرض غطاء العجلة وطرف الجناح",c7:["wheel_fairing","wingtip"]},
  ref:"الموضوع: إصلاح المركّبات (Composite Repair)."
});
/* ---- 22 ---- */
/* the tank is part of the wing, its seams are closed with sealant (our part fuel_tank); 28 gal in each wing: fuel.per_tank. The curing times, the factor Q10 and the ratio
   of full to surface cure are training examples: the real ones are on the product's data sheet */
LK("mnt",{
  ar:"معالجة مانع التسرب: أثر الحرارة على زمن التصلب", en:"Sealant cure time versus temperature",
  alt:"خط من مانع التسرب على وصلة في خزان جناح السيسنا يتصلب مع الزمن، ومنحنى زمن التصلب مع الحرارة",
  intro:["خزان وقود السيسنا جزء من الجناح نفسه: 28 غالوناً في كل جناح، ووصلاته مختومة بمانع تسرب. المانع يتصلب بتفاعل كيميائي يتسارع مع الحرارة. قاعدة عامة: يتضاعف معدل التفاعل لكل ارتفاع 10 °C تقريباً (Q₁₀ ≈ 2). فإذا عرفت زمن زوال اللزوجة السطحية عند 25 °C، وهو t₂₅، حسبت الزمن عند أي حرارة T بالمعادلة الأولى.",
         "مثالنا ختم وصلة خزان في حظيرة حرارتها 15 °C: يطول الانتظار إلى الضعف. وفي يوم حار يقصر، ويقصر معه زمن العمل المتاح قبل أن يتصلب المانع. لذلك تُسجَّل حرارة المكان وتُتبع جداول صانع المنتج، ولا يُملأ الخزان بالوقود قبل اكتمال التصلب وفحص التسرب."],
  ctl:[{k:"T",ar:"الحرارة",min:0,max:50,step:1,v:15,f:v=>nf(v,0)+" °C"},{k:"t25",ar:"زمن التصلب السطحي عند 25 °C",min:2,max:48,step:1,v:12,f:v=>nf(v,0)+" h"},{k:"Q",ar:"عامل Q₁₀",min:1.5,max:3,step:0.1,v:2,f:v=>nf(v,1)},{k:"kf",ar:"نسبة التصلب الكامل إلى السطحي",min:3,max:10,step:0.5,v:6,f:v=>nf(v,1)+" ×"}],
  pre:[{ar:"حظيرة باردة",set:{T:5}},{ar:"يوم حار",set:{T:38}}],
  calc(st){ st.tt=T=>st.t25*Math.pow(st.Q,(25-T)/10); st.ts=st.tt(st.T); st.tfull=st.ts*st.kf; st.fct=st.ts/st.t25; },
  scene(g,r,st,C){ const xm=r.x+r.w*0.5, x0=r.x+r.w*0.1, x1=r.x+r.w*0.9, y=r.y+r.h*0.42, T=st.tfull*1.15, tm=(st.t*0.6)%1*T, pr=clamp(tm/st.ts,0,1), pf=clamp(tm/st.tfull,0,1), hh=11, xe=xm+r.w*0.06; g.strokeStyle=C.ink; g.lineWidth=1.3;
    g.fillStyle=mixC(C.panel,C.struct,0.5); g.fillRect(x0,y,xe-x0+r.w*0.12,hh); g.strokeRect(x0,y,xe-x0+r.w*0.12,hh); g.fillStyle=mixC(C.panel,C.struct,0.75); g.fillRect(xe-r.w*0.2,y-hh,x1-xe+r.w*0.2,hh); g.strokeRect(xe-r.w*0.2,y-hh,x1-xe+r.w*0.2,hh);
    [xe-r.w*0.1,xe+r.w*0.05].forEach(x=>{ g.fillStyle=mixC(C.panel,C.ink,0.55); g.beginPath(); g.arc(x,y-hh,6,Math.PI,0); g.closePath(); g.fill(); g.stroke(); });
    const e=xe-r.w*0.2; g.fillStyle=mixC(C.panel,C.ctrl,0.3+0.6*pf); g.beginPath(); g.moveTo(e-r.w*0.16,y); g.quadraticCurveTo(e-r.w*0.05,y-hh*1.9,e+r.w*0.03,y-hh); g.lineTo(e,y-hh); g.lineTo(e,y); g.closePath(); g.fill(); g.stroke(); ltx(g,"مانع التسرب",e-r.w*0.05,y-hh-20,{s:11,rtl:true,c:C.ctrl}); ltx(g,"جهة الوقود",x1,y-hh-20,{s:10,rtl:true,a:"right",c:C.muted});
    ltx(g,"بعد "+nf(tm,tm<100?1:0)+" h",xm,r.y+r.h*0.07,{s:15,w:700,rtl:true}); kBar(g,x0,r.y+r.h*0.62,x1-x0,9,pr,"hyd",C,"تصلب سطحي "+nf(pr*100,0)+" %"); kBar(g,x0,r.y+r.h*0.74,x1-x0,9,pf,"ctrl",C,"تصلب كامل "+nf(pf*100,0)+" %");
    ltx(g,"السطحي بعد "+nf(st.ts,st.ts<100?1:0)+" h",xm,r.y+r.h*0.86,{s:13,w:700,rtl:true}); ltx(g,"الكامل بعد "+nf(st.tfull,0)+" h",xm,r.y+r.h*0.95,{s:13,w:700,rtl:true}); },
  plot(st){ return {x:[0,53],xt:[0,25,50],y:[1,Math.max(1000,st.tt(0)*st.kf*2)],log:true,xl:"الحرارة °C",yl:"الزمن h",curves:[{f:st.tt,c:"hyd"},{f:T=>st.tt(T)*st.kf,c:"ctrl",dash:[4,3]}],leg:[{c:"hyd",t:"سطحي"},{c:"ctrl",t:"كامل",dash:[4,3]}],dots:[{x:st.T,y:st.ts,c:"power"},{x:st.T,y:st.tfull,c:"power"}]}; },
  ro(st){ return [["زمن التصلب السطحي",nf(st.ts,st.ts<100?1:0)+" h"],["التصلب الكامل",nf(st.tfull,0)+" h"],["نسبة لزمن 25 °C",nf(st.fct,2)+" ×"]]; },
  eq:["t(T) = t₂₅ · Q^((25 − T)/10)","t_كامل = k · t_سطحي"],
  note:["المعادلة تقريب لقاعدة Q₁₀، والأزمنة هنا أمثلة للتدريب. ورقة بيانات المنتج تعطي زمن العمل وزمن التصلب وحدود الحرارة والرطوبة، ونوع المانع من دليل الطائرة.","بعض المواد تعتمد في تصلبها على رطوبة الجو أيضاً.","قبل فتح الخزان يُصرَّف الوقود ويُهوّى الخزان وتؤرَّض الطائرة. وبخار الوقود يشتعل: لا لهب ولا مدفأة ولا مسدس حراري لتسريع التصلب إلا بما يسمح به الدليل."],
  quiz:[{q:"انخفاض الحرارة 10 °C مع Q = 2 يجعل زمن التصلب:",o:["الضعف","النصف","نفسه"],a:0,why:"t ∝ Q^(−ΔT/10)."},
        {q:"لماذا لا نتجاوز حدود التسخين المعتمدة؟",o:["حتى لا تفسد خواص المانع","للتوفير","لا سبب"],a:0,why:"التسخين الزائد يغير الكيمياء."}],
  show:{ar:"اعرض خزان الوقود في الجناح",c7:["fuel_tank"]},
  ref:"الموضوع: موانع التسرب وعمليات المعالجة (Sealing and Curing)."
});

/* ---- 23 ---- */
/* paint of the aircraft 19.2 lb (weight.paint_lb: equipment list of the 172S NAV III manual, p. 6-18), useful load 895 lb (weight.useful_load), fuel 6 lb/gal (fuel.lb_per_gal).
   No source gives the painted area, the film thickness or the density: 70 m2, 90 um and 1.4 g/cm3 are examples that come out near the printed weight.
   Extra fuel per hour, our estimate of 0.8 % of the added weight: D/W of the induced drag 2 k CL = 0.038 at 2,550 lb and 118 kt, propeller 0.8, 10.5 gal/h at 77 % power (perf.cruise_table) */
const mnPT=19.2, mnUS=895, mnLB=0.45359237;
LK("mnt",{
  ar:"وزن الطلاء: كم وقوداً يكلّف؟", en:"Paint weight and its fuel cost",
  alt:"السيسنا وطبقات الطلاء على جلدها بسماكة محددة وكتلة الطلاء الكلية، ومنحنى الوقود السنوي الإضافي مع سماكة الطلاء",
  intro:["الطلاء يضيف وزناً: الكتلة m = مساحة الجلد × سماكة الطلاء الجاف × كثافته. قائمة معدات السيسنا تذكر وزن طلائها: 19.2 رطلاً، أي نحو 8.7 كغم. وفي هذا المثال مساحة 70 m² وسماكة 90 µm وكثافة 1.4 g/cm³، وهي تقديرات تعطي وزناً قريباً من ذلك. لا يبدو كثيراً لكنه يُحمل في كل رحلة.",
         "الكلفة الأولى حمولة: عند الوزن الأقصى يأخذ كل رطل طلاء مكان رطل من الحمولة المفيدة (895 رطلاً)، و19 رطلاً تعادل نحو 3 غالونات وقود تبقى على الأرض. والكلفة الثانية وقود: الوزن الزائد يزيد المقاومة قليلاً، فتحرق السيسنا في الساعة نحو 0.8% من ذلك الوزن وقوداً (تقديرنا). لذلك يُزال الطلاء القديم قبل الجديد ولا تتراكم الطبقات، دون المساس بالحماية من التآكل."],
  ctl:[{k:"A",ar:"مساحة الطلاء (تقدير)",min:40,max:100,step:1,v:70,f:v=>nf(v,0)+" m²"},{k:"dft",ar:"سماكة الطلاء الجاف",min:30,max:250,step:5,v:90,f:v=>nf(v,0)+" µm"},{k:"rho",ar:"الكثافة",min:1.1,max:1.9,step:0.05,v:1.4,f:v=>nf(v,2)+" g/cm³"},{k:"hr",ar:"ساعات الطيران سنوياً",min:50,max:800,step:10,v:300,f:v=>nf(v,0)+" h"},{k:"fb",ar:"استهلاك الوزن الإضافي",min:0.3,max:2,step:0.1,v:0.8,f:v=>nf(v,1)+" %/h"},{k:"pr",ar:"سعر الغالون (مثال)",min:2,max:12,step:0.5,v:6,f:v=>nf(v,1)}],
  pre:[{ar:"طلاء رقيق",set:{dft:60}},{ar:"طلاء جديد فوق القديم",set:{dft:180}}],
  calc(st){ st.mf=d=>st.A*d*1e-6*st.rho*1000; st.m=st.mf(st.dft); st.lb=st.m/mnLB; st.us=st.lb/mnUS*100; st.lf=st.lb/6; st.ff=d=>st.mf(d)/mnLB/6*st.fb/100*st.hr; st.fy=st.ff(st.dft); st.cost=st.fy*st.pr; st.sv=st.m-st.mf(Math.max(0,st.dft-30)); },
  scene(g,r,st,C){ const xm=r.x+r.w*0.5, x0=r.x+r.w*0.04, w=r.w*0.3, yb=r.y+r.h*0.6, H=r.h*0.36, h1=H*st.dft*0.35/250, h2=H*st.dft*0.65/250, S=Math.min(r.w*0.48,r.h*0.5), px=r.x+r.w*0.77, py=r.y+r.h*0.38;
    g.strokeStyle=C.ink; g.lineWidth=1.3; g.fillStyle=mixC(C.panel,C.struct,0.55); g.fillRect(x0,yb,w,11); g.strokeRect(x0,yb,w,11); g.fillStyle=mixC(C.panel,C.hyd,0.65); g.fillRect(x0,yb-h1,w,h1); g.strokeRect(x0,yb-h1,w,h1); g.fillStyle=mixC(C.panel,C.power,0.65); g.fillRect(x0,yb-h1-h2,w,h2); g.strokeRect(x0,yb-h1-h2,w,h2);
    ltx(g,nf(st.dft,0)+" µm",x0+w/2,yb-h1-h2-10,{s:11,m:true,w:600}); const y1=yb-Math.max(h1/2,5); ltx(g,"الأساس",x0+w+5,y1,{s:10,rtl:true,a:"left",c:C.hyd}); ltx(g,"اللون",x0+w+5,Math.min(y1-13,yb-h1-h2/2),{s:10,rtl:true,a:"left",c:C.power}); ltx(g,"الجلد",x0+w/2,yb+22,{s:10,rtl:true,c:C.muted});
    lplane(g,px,py,S,0,C,{c7:1}); larrow(g,px,py+S*0.16,px,py+S*0.16+12+clamp(st.lb*0.45,3,26),C.power,2.6,8); ltx(g,nf(st.lb,1)+" lb",px,yb+22,{s:12,w:700,m:true,c:C.power});
    ltx(g,"كتلة الطلاء "+nf(st.m,1)+" kg",xm,r.y+r.h*0.06,{s:15,w:700,rtl:true}); kBar(g,r.x+r.w*0.06,r.y+r.h*0.79,r.w*0.88,8,st.us/100,"power",C,"من الحمولة المفيدة "+nf(st.us,1)+" %"); ltx(g,"وقود يبقى على الأرض "+nf(st.lf,1)+" gal",xm,r.y+r.h*0.88,{s:11.5,rtl:true}); ltx(g,"وقود إضافي بالسنة "+nf(st.fy,1)+" gal",xm,r.y+r.h*0.96,{s:12.5,w:700,rtl:true}); },
  plot(st){ return {x:[20,265],xt:[50,150,250],y:[0,st.ff(250)*1.08],xl:"سماكة الطلاء µm",yl:"وقود السنة gal",curves:[{f:d=>d<30||d>250?NaN:st.ff(d),c:"power"}],dots:[{x:st.dft,y:st.fy,c:"ink"}]}; },
  ro(st){ return [["كتلة الطلاء",nf(st.m,1)+" kg = "+nf(st.lb,1)+" lb"],["نسبة من الحمولة المفيدة",nf(st.us,1)+" %"],["وقود يبقى على الأرض عند الوزن الأقصى",nf(st.lf,1)+" gal"],["وقود إضافي سنوياً",nf(st.fy,1)+" gal"],["الكلفة السنوية",nf(st.cost,0)],["أثر تخفيف 30 µm",nf(st.sv,1)+" kg"]]; },
  eq:["m = A · t · ρ","وقود إضافي = m · ك_احتراق · ساعات","نسبة الحمولة = m / 895 lb"],
  note:["الأرقام تقريبية ومبسطة: توزيع السماكة غير منتظم، والمساحة والكثافة والسعر أمثلة. نظام الطلاء وسماكته من دليل الطائرة وتعليمات صانع الطلاء.","بعد طلاء الجنيحات والرافع والدفة يُفحص توازنها: وزن صغير خلف المفصل قد يسبب الرفرفة. لا تُضاف طبقات أكثر مما وضعه الصانع أول مرة.","يُحدَّث سجل الوزن والتوازن بعد الطلاء: ذراع الطلاء في الدليل 95.4 إنشاً خلف المرجع، أي خلف مركز ثقل الطائرة، فالطلاء الزائد يحرك المركز إلى الخلف."],
  quiz:[{q:"ضعف سماكة الطلاء يضاعف كتلته:",o:["نعم تقريباً","لا يتغير","بل أربع مرات"],a:0,why:"m ∝ t."},
        {q:"لماذا يهم وزن 9 kg رغم صغره؟",o:["لأنه يُحمل في كل رحلة ويكلّف وقوداً","لأنه ثقيل جداً","لا يهم"],a:0,why:"يأخذ من حمولة كل رحلة، والأثر تراكمي."}],
  show:{ar:"اعرض جلد الجناح والجنيح والرافع",c7:["wing_skin","aileron","elevator"]},
  ref:"الموضوع: كفاءة الوزن والتشطيب (Paint Weight)."
});

/* ---- 24 ---- */
/* hydraulic fluid is only in the brakes and the nose strut: MIL-H-5606 (fluid.hydraulic). No source gives the volume of a brake line or its pressure:
   0.1 L, 30 bar, 1,500 MPa and the share of air are examples. A drop is 0.05 mL */
const mnVl=v=>v>=1000?nf(v/1000,1)+" L":nf(v,v<1?2:1)+" mL";
LK("mnt",{
  ar:"تقدير التسرب الهيدروليكي من هبوط الضغط", en:"Hydraulic leak rate from pressure decay",
  alt:"خط فرملة السيسنا من الأسطوانة الرئيسية إلى المكبح القرصي ومقياس ضغط يهبط مع الزمن وقطرات تسرب، ومنحنى معدل التسرب مع هبوط الضغط",
  intro:["السيسنا ليس فيها نظام هيدروليك كبير: السائل فيها للفرامل ودعامة العجلة الأمامية فقط. وخط الفرملة نظام مغلق صغير. إذا احتُجز الضغط فيه وهبط خلال مدة، يمكن تقدير حجم السائل الذي تسرب: السائل شبه غير قابل للانضغاط، فهبوط الضغط Δp مع حجم V يعني فقد حجم ΔV = V · Δp / B حيث B معامل الانضغاط الحجمي للسائل (نحو 1500 MPa).",
         "لذلك تكفي قطرة واحدة لتُنزل ضغط خط صغير عدة bar. والهواء المحبوس يخفض B الفعلي كثيراً (المعادلة الثانية، وα نسبة الهواء من الحجم)، فيصير الهبوط نفسه يعني تسرباً أكبر. والهواء ينضغط تحت القدم فتصبح الدواسة إسفنجية، وعلاجه تنفيس الفرملة حتى يخرج سائل بلا فقاعات. ونقطة كل ثانية من التسرب تعادل نحو 4.3 لتر في اليوم."],
  ctl:[{k:"V",ar:"حجم خط الفرملة (مثال)",min:0.02,max:0.5,step:0.01,v:0.1,f:v=>nf(v,2)+" L"},{k:"dp",ar:"هبوط الضغط",min:0.5,max:20,step:0.5,v:5,f:v=>nf(v,1)+" bar"},{k:"dt",ar:"المدة",min:1,max:60,step:1,v:10,f:v=>nf(v,0)+" min"},{k:"p0",ar:"الضغط المحتجز (مثال)",min:5,max:60,step:1,v:30,f:v=>nf(v,0)+" bar"},{k:"B",ar:"معامل الانضغاط",min:1000,max:2000,step:50,v:1500,f:v=>nf(v,0)+" MPa"},{k:"al",ar:"هواء محبوس",min:0,max:2,step:0.05,v:0.2,f:v=>nf(v,2)+" %"}],
  pre:[{ar:"بلا هواء",set:{al:0}},{ar:"هواء محبوس 1%",set:{al:1}}],
  calc(st){ st.Be=1/(1/st.B+st.al/100/(st.p0/10)); st.dpc=Math.min(st.dp,st.p0); st.dv=ddp=>st.V*1000*(ddp/10)/st.Be; st.dV=st.dv(st.dpc); st.q=st.dV/st.dt; st.drops=st.q/0.05; st.day=st.q*1440; st.pd=0.05/st.dv(1); st.qf=ddp=>ddp>st.p0?NaN:st.dv(ddp)/st.dt; const m=1/st.drops; st.dr=st.drops>=1?nf(st.drops,st.drops<10?1:0)+" نقطة/min":m<90?"نقطة كل "+nf(m,m<10?1:0)+" min":"نقطة كل "+nf(m/60,0)+" h"; },
  scene(g,r,st,C){ const xm=r.x+r.w*0.5, yl=r.y+r.h*0.64, R=Math.min(r.w*0.21,r.h*0.17), gx=r.x+r.w*0.42, gy=r.y+r.h*0.38, mx=r.x+r.w*0.05, dx=r.x+r.w*0.84, tm=(st.t*0.4)%1, p=st.p0-st.dpc*tm;
    lline(g,[[mx+r.w*0.2,yl],[dx,yl]],mixC(C.panel,C.hyd,0.75),6); lline(g,[[gx,yl],[gx,gy+R]],mixC(C.panel,C.hyd,0.75),4); const nb=Math.round(st.al*6); for(let i=0;i<nb;i++) ldot(g,mx+r.w*0.24+((i*47)%Math.round(dx-mx-r.w*0.3)),yl+(i%3-1)*1.3,1.7,C.ink,0.9);
    g.strokeStyle=C.ink; g.lineWidth=1.3; g.fillStyle=mixC(C.panel,C.struct,0.7); g.fillRect(mx,yl-9,r.w*0.2,18); g.strokeRect(mx,yl-9,r.w*0.2,18); g.fillStyle=mixC(C.panel,C.hyd,0.6); g.fillRect(mx+r.w*0.08,yl-5,r.w*0.12-2,10); lline(g,[[mx+r.w*0.08,yl-7],[mx+r.w*0.08,yl+7]],C.ink,2.4); ltx(g,"أسطوانة الدواسة",mx,yl+20,{s:10,rtl:true,a:"left",c:C.muted});
    const RD=Math.min(r.w*0.13,r.h*0.12); g.fillStyle=mixC(C.panel,C.struct,0.45); g.beginPath(); g.arc(dx,yl,RD,0,Math.PI*2); g.fill(); g.stroke(); g.beginPath(); g.arc(dx,yl,RD*0.4,0,Math.PI*2); g.stroke(); g.fillStyle=mixC(C.panel,C.ctrl,0.6); g.fillRect(dx-RD-5,yl-9,RD*0.75,18); g.strokeRect(dx-RD-5,yl-9,RD*0.75,18); ltx(g,"المكبح",dx,yl-RD-9,{s:10,rtl:true,c:C.muted});
    kGauge(g,gx,gy,R,p,0,60,C,{step:20}); ltx(g,nf(p,1)+" bar",r.x+r.w*0.66,gy-4,{s:11,m:true,w:700,a:"left"}); const lx=r.x+r.w*0.56, f=(st.t*0.9)%1; ldot(g,lx,yl+3,2.6,C.power); ldot(g,lx,yl+6+f*20,2.8,C.hyd,1-f*0.8);
    ltx(g,"تسرب "+nf(st.q,st.q<0.01?4:st.q<0.1?3:2)+" mL/min",xm,r.y+r.h*0.05,{s:14,w:700,rtl:true}); ltx(g,st.dr,xm,r.y+r.h*0.135,{s:12,rtl:true,c:C.muted}); ltx(g,"قطرة واحدة من هذا الخط:",xm,r.y+r.h*0.86,{s:11.5,rtl:true}); ltx(g,st.pd>=st.p0?"تُنزل الضغط كله":"تُنزل الضغط "+nf(st.pd,1)+" bar",xm,r.y+r.h*0.945,{s:14,w:700,rtl:true,c:C.power}); },
  plot(st){ return {x:[0,21.5],xt:[0,10,20],y:[0,st.dv(Math.min(20,st.p0))/st.dt*1440*1.15],xl:"هبوط الضغط bar",yl:"التسرب mL باليوم",curves:[{f:x=>x>20?NaN:st.qf(x)*1440,c:"hyd"}],dots:[{x:st.dpc,y:st.day,c:"power"}]}; },
  ro(st){ return [["B الفعلي",nf(st.Be,0)+" MPa"],["الحجم المتسرب",nf(st.dV,3)+" mL"],["معدل التسرب",nf(st.q,st.q<0.1?4:2)+" mL/min"],["القطرات",st.dr],["باليوم",mnVl(st.day)],["قطرة واحدة تُنزل الضغط",nf(Math.min(st.pd,st.p0),1)+" bar"]]; },
  eq:["ΔV = V Δp / B_eff","1/B_eff = 1/B + α / p","التسرب = ΔV / Δt"],
  note:["الهواء المحبوس وتغيّر الحرارة يعطيان هبوط ضغط ظاهرياً دون تسرب حقيقي: السائل الذي سخن بالفرملة ينكمش حين يبرد. لذلك تُجرى القياسات بعد استقرار الحرارة وتفريغ الهواء.","نقطة السائل تساوي نحو 0.05 mL تقريباً. وحجم الخط وضغطه وB هنا أمثلة: دليل معلومات السيسنا لا يعطيها.","السائل الذي يذكره الدليل للفرامل بمواصفة MIL-H-5606، ولا يُضاف غيره إلا بما يسمح به دليل الصيانة. وأي سائل عند المكبح أو على أرضية المقصورة تحت الدواسات يعني: لا طيران قبل أن تراه الصيانة."],
  quiz:[{q:"هواء محبوس أكثر يجعل التسرب المقدّر:",o:["أكبر لنفس الهبوط","أقل","كما هو"],a:0,why:"B_eff أقل."},
        {q:"ما أثر مضاعفة حجم النظام مع نفس الهبوط؟",o:["يتضاعف حجم التسرب","ينصف","لا يتغير"],a:0,why:"ΔV ∝ V."}],
  show:{ar:"اعرض أسطوانة الفرملة والمكبح",c7:["brake_master_cylinder","disc_brake"]},
  ref:"الموضوع: اختبار الأنظمة الهيدروليكية (Hydraulic System Testing)."
});

/* ---- 25 ---- */
/* the depths, the years and the limit are examples: no public source gives the thickness of the wing skin or the depth that may be removed from it.
   Corrosion is removed completely when it is found and the surface protected again: FAA AC 43.13-1B, chapter 6 */
const mnYr=v=>v>99?"أكثر من 99 سنة":nf(v,1)+" سنة";
LK("mnt",{
  ar:"نمو الحفر التآكلية: كم بقي من العمر؟", en:"Corrosion pit growth and remaining life",
  alt:"مقطع في جلد جناح السيسنا فيه حفرة تآكل تتعمق مع الزمن، ومنحنى عمق الحفرة مع الزمن مع نقطتي قياس وحد القبول",
  intro:["جلد جناح السيسنا صفائح ألمنيوم رقيقة، والرطوبة تحت الطلاء وعند الوصلات تبدأ فيه حفراً صغيرة. عمق الحفر التآكلية لا ينمو خطياً بل يتباطأ غالباً مع تكوّن نواتج التآكل: d = k tⁿ مع n أقل من 1 في كثير من الحالات. بقياسين لعمق الحفرة d₁ عند t₁ وd₂ عند t₂ نقدّر n ثم k.",
         "ثم نتنبأ بالزمن t_lim الذي يبلغ عنده العمق حد القبول d_lim (المعادلة الأخيرة). يبيّن هذا كم الأمر مستعجل ومتى يُعاد الفحص. لكنه لا يعني ترك التآكل سنوات: ما تجده منه يُزال كله، وتُقاس السماكة الباقية وتُقارن بحد دليل الطائرة، ثم يُحمى السطح ويُطلى."],
  ctl:[{k:"d1",ar:"العمق الأول",min:0.01,max:0.2,step:0.01,v:0.04,f:v=>nf(v,2)+" mm"},{k:"t1",ar:"عند السنة",min:0.5,max:10,step:0.5,v:2,f:v=>nf(v,1)},{k:"d2",ar:"العمق الثاني",min:0.02,max:0.4,step:0.01,v:0.07,f:v=>nf(v,2)+" mm"},{k:"t2",ar:"عند السنة",min:1,max:20,step:0.5,v:5,f:v=>nf(v,1)},{k:"dl",ar:"حد القبول (مثال)",min:0.05,max:0.6,step:0.01,v:0.1,f:v=>nf(v,2)+" mm"}],
  pre:[{ar:"نمو متباطئ",set:{d1:0.04,t1:2,d2:0.06,t2:6}},{ar:"نمو متسارع",set:{d1:0.02,t1:2,d2:0.07,t2:5}}],
  calc(st){ const d2=Math.max(st.d2,st.d1*1.01), t2=Math.max(st.t2,st.t1*1.1); st.n=Math.log(d2/st.d1)/Math.log(t2/st.t1); st.k=st.d1/Math.pow(st.t1,st.n); st.df=t=>st.k*Math.pow(t,st.n); st.tl=Math.min(1e6,Math.pow(st.dl/st.k,1/st.n)); st.rem=st.tl-t2; st.t2c=t2; st.d2c=d2; st.ov=st.rem<=0; st.ok=st.rem>2; st.stt=st.ov?"تجاوزت الحد: يُصلَح الآن":st.tl>99?"لا تبلغ الحد خلال 99 سنة":""; },
  scene(g,r,st,C){ const xm=r.x+r.w*0.5, x0=r.x+r.w*0.06, w=r.w*0.88, y=r.y+r.h*0.2, H=r.h*0.36, T=Math.min(30,Math.max(st.tl*1.1,st.t2c*1.5)), tm=(st.t*1.2)%T, d=st.df(tm), sc=H/Math.max(st.dl*1.6,0.05), dp=Math.min(H*0.97,d*sc), ly=y+st.dl*sc, col=st.ok?C.hyd:C.power;
    g.fillStyle=mixC(C.panel,C.struct,0.5); g.fillRect(x0,y,w,H); g.strokeStyle=C.ink; g.lineWidth=1.4; g.strokeRect(x0,y,w,H); lline(g,[[x0,y-3],[x0+w*0.05,y-3]],C.ctrl,4); lline(g,[[x0+w*0.29,y-3],[x0+w,y-3]],C.ctrl,4); ltx(g,"الطلاء",x0+w,y-14,{s:10,rtl:true,a:"right",c:C.ctrl});
    g.fillStyle=mixC(C.panel,C.power,0.6); g.beginPath(); g.moveTo(x0+w*0.06,y); g.quadraticCurveTo(x0+w*0.17,y+dp*2,x0+w*0.28,y); g.closePath(); g.fill(); g.stroke(); lline(g,[[x0,ly],[x0+w,ly]],C.power,1.6,[6,3]); ltx(g,"حد القبول "+nf(st.dl,2)+" mm",x0+w-4,ly-9,{s:10.5,rtl:true,a:"right",c:C.power}); ltx(g,"جلد الجناح",x0+w-4,y+H-9,{s:10,rtl:true,a:"right",c:C.muted});
    ltx(g,"بعد "+nf(tm,1)+" سنة: "+nf(d,3)+" mm",xm,r.y+r.h*0.05,{s:14,w:700,rtl:true}); ltx(g,"d = "+nf(st.k,3)+" · t^"+nf(st.n,2),xm,r.y+r.h*0.67,{s:12,m:true,w:600,c:C.muted}); if(st.stt) ltx(g,st.stt,xm,r.y+r.h*0.83,{s:13,w:700,rtl:true,c:col}); else { ltx(g,"تبلغ الحد بعد "+nf(st.tl,1)+" سنة",xm,r.y+r.h*0.79,{s:13,w:700,rtl:true}); ltx(g,"المتبقي "+nf(st.rem,1)+" سنة",xm,r.y+r.h*0.9,{s:15,w:700,rtl:true,c:col}); } },
  plot(st){ const T=Math.min(40,Math.max(10.6,st.tl*1.45,st.t2c*1.3)); return {x:[0,T],xt:kTicks(0,T,4).filter(v=>v<=T*0.95),y:[0,Math.max(st.dl,st.d2c)*1.3],xl:"الزمن سنة",yl:"عمق الحفرة mm",curves:[{f:st.df,c:"hyd"}],hl:[{y:st.dl,c:"power",t:"الحد"}],dots:[{x:st.t1,y:st.d1,c:"ink"},{x:st.t2c,y:st.d2c,c:"ink"}].concat(st.tl<T?[{x:st.tl,y:st.dl,c:"power"}]:[])}; },
  ro(st){ return [["الأس n",nf(st.n,2)],["المعامل k",nf(st.k,3)],["زمن بلوغ الحد",mnYr(st.tl)],["المتبقي من آخر قياس",st.ov?"تجاوزت الحد: يُصلَح الآن":mnYr(st.rem)],["نوع النمو",st.n<0.95?"متباطئ":st.n>1.05?"متسارع":"خطي"]]; },
  eq:["d = k tⁿ","n = ln(d₂/d₁) / ln(t₂/t₁)","k = d₁ / t₁ⁿ","t_lim = (d_lim / k)^(1/n)"],
  note:["نموذج قانون القوة يصلح لنمو الحفرة الواحدة في ظروف ثابتة؛ البيئة المتغيرة وتجديد الطلاء تغيران المعدل. والقياسان والحد هنا أمثلة، لا أرقام جلد السيسنا.","حدود القبول وإجراءات الإصلاح من دليل صيانة الطائرة لكل جزء. ما لا يذكره الدليل يُسأل عنه الصانع.","علامات تحت الطلاء: انتفاخ أو مسحوق أبيض، خصوصاً عند الوصلات المتراكبة وحول الخزان. فتحات تصريف مفتوحة وطائرة نظيفة تبطئ التآكل."],
  quiz:[{q:"إذا كانت n أقل من 1 فالنمو:",o:["يتباطأ مع الزمن","يتسارع","يبقى ثابتاً"],a:0,why:"d ∝ tⁿ."},
        {q:"كلما زاد حد القبول فالزمن المتاح:",o:["أطول","أقصر","كما هو"],a:0,why:"t_lim يزداد مع d_lim."}],
  show:{ar:"اعرض جلد الجناح على الطائرة",c7:["wing_skin"]},
  ref:"الموضوع: مراقبة التآكل وجدولة الإصلاح (Corrosion Monitoring)."
});

/* ---- 26 ---- */
/* 14 CFR 91.409: an annual inspection every 12 calendar months and one every 100 hours for hire or paid instruction (reg.annual_months, reg.hundred_hour).
   No source gives the growth of a crack or its critical length for this aircraft: they, a50 and the slope are examples */
LK("mnt",{
  ar:"احتمال الكشف وفترات الفحص", en:"Probability of detection and inspection intervals",
  alt:"شق عند وصلة دعامة جناح السيسنا ينمو أسّياً مع ساعات الطيران ونقاط فحص عليها احتمال الكشف، ومنحنى احتمال الكشف الكلي مع فاصل الفحص",
  intro:["مثالنا شق صغير عند وصلة دعامة جناح السيسنا بالعارضة، حيث يتركز الحمل. لا يكشف الفحص كل الشقوق: احتمال الكشف POD يزداد مع حجم الشق a (المعادلة الأولى)، حيث a₅₀ الحجم الذي يُكشف باحتمال 50% وs ميل المنحنى. الشقوق الصغيرة قد تفوت في فحص واحد.",
         "الشق ينمو أسّياً تقريباً: a(t) = a₀ e^(t/τ) حتى الطول الحرج a_c. ولذلك نفحص مرات متعددة قبل بلوغه، واحتمال أن يفوتنا كل مرة هو حاصل ضرب احتمالات الفوات في الفحوص كلها. السيسنا تُفحص كل 12 شهراً، وكل 100 ساعة إذا كانت تعمل بأجر أو في تدريب بأجر. تقليل الفاصل يزيد فرص الكشف لكن يزيد التكلفة؛ وتحسين طريقة الفحص (a₅₀ أصغر) يعطي فائدة مماثلة."],
  ctl:[{k:"a0",ar:"طول الشق الأولي",min:0.3,max:3,step:0.1,v:1,f:v=>nf(v,1)+" mm"},{k:"ac",ar:"الطول الحرج",min:10,max:60,step:1,v:20,f:v=>nf(v,0)+" mm"},{k:"tau",ar:"ثابت النمو",min:50,max:2000,step:10,v:150,f:v=>nf(v,0)+" h"},{k:"I",ar:"فاصل الفحص",min:50,max:2000,step:10,v:100,f:v=>nf(v,0)+" h"},{k:"a50",ar:"a₅₀",min:0.5,max:10,step:0.1,v:6,f:v=>nf(v,1)+" mm"},{k:"s",ar:"ميل POD",min:2,max:10,step:0.5,v:4,f:v=>nf(v,1)}],
  pre:[{ar:"كل 100 ساعة",set:{I:100,a50:6}},{ar:"سنوي فقط، 300 ساعة بالسنة",set:{I:300,a50:6}},{ar:"سنوي بطريقة أدق",set:{I:300,a50:2}}],
  calc(st){ st.pod=a=>1/(1+Math.pow(st.a50/a,st.s)); st.tc=st.tau*Math.log(st.ac/st.a0); const detect=I=>{ let miss=1; for(let t=I;t<st.tc;t+=I){ const a=st.a0*Math.exp(t/st.tau); miss*=1-st.pod(a); } return 1-miss; }; st.pdf=detect; st.insp=[]; for(let t=st.I;t<st.tc;t+=st.I) st.insp.push([t,st.a0*Math.exp(t/st.tau)]); st.P=detect(st.I); st.n=st.insp.length; st.Pt=st.P>0.9995?"> 99.9 %":nf(st.P*100,1)+" %"; st.af=t=>st.a0*Math.exp(t/st.tau); },
  scene(g,r,st,C){ const xm=r.x+r.w*0.5, x0=r.x+r.w*0.06, x1=r.x+r.w*0.96, y0=r.y+r.h*0.27, H=r.h*0.48, X=t=>x0+(x1-x0)*t/st.tc, Y=a=>y0+H-H*Math.log(a/st.a0+0.0001+1)/Math.log(st.ac/st.a0+1), col=st.P<0.9?C.power:C.hyd, gap=st.I/st.tc*(x1-x0); lline(g,[[x0,y0+H],[x1,y0+H]],C.ink,1.4); const pts=[]; for(let i=0;i<=80;i++){ const t=st.tc*i/80; pts.push([X(t),Y(st.af(t))]); } lline(g,pts,C.hyd,2.4); lline(g,[[x0,Y(st.ac)],[x1,Y(st.ac)]],C.power,1.4,[6,3]); ltx(g,"الطول الحرج "+nf(st.ac,0)+" mm",x0+2,Y(st.ac)-9,{s:10.5,rtl:true,a:"left",c:C.power});
    st.insp.forEach(([t,a],i)=>{ const p=st.pod(a); const low=Y(a)<Y(st.ac)+22; if(gap>8) lline(g,[[X(t),y0+H],[X(t),Y(a)]],C.line,0.8,[2,3]); ldot(g,X(t),Y(a),gap>14?6:3,mixC(C.panel,p>0.5?C.hyd:C.power,0.95)); if(gap>30) ltx(g,nf(p*100,0)+"%",low?X(t)+3:X(t)-6,low?Y(a)+16:Y(a)-12,{s:10,m:true,w:700,a:low?"left":"right"}); }); ltx(g,"0",x0,y0+H+11,{s:10,m:true,a:"left",c:C.muted}); ltx(g,nf(st.tc,0)+" h",x1,y0+H+11,{s:10,m:true,a:"right",c:C.muted});
    ltx(g,"نكشفه قبل الحرج باحتمال",xm,r.y+r.h*0.04,{s:12,rtl:true}); ltx(g,st.Pt,xm,r.y+r.h*0.13,{s:18,w:700,m:true,c:col}); ltx(g,st.n?"الفحوص قبل الحرج: "+nf(st.n,0):"لا فحص قبل الحرج",xm,r.y+r.h*0.93,{s:13,w:700,rtl:true,c:st.n?C.ink:C.power}); },
  plot(st){ const xm=Math.max(st.I*1.1,Math.min(st.tc*1.35,2200)); return {x:[0,xm],xt:kTicks(0,xm,3).filter(v=>v<=xm*0.93),y:[0,1.04],yt:[0,0.5,1],xl:"فاصل الفحص h",yl:"احتمال الكشف",curves:[{f:x=>x<20?NaN:st.pdf(x),c:"hyd",n:300}],hl:[{y:0.9,c:"power",t:"90 %"}],dots:[{x:st.I,y:st.P,c:"power"}]}; },
  ro(st){ return [["الزمن إلى الطول الحرج",nf(st.tc,0)+" h"],["عدد الفحوصات",nf(st.n,0)],["احتمال الكشف",st.Pt],["احتمال الفوات",nf((1-st.P)*100,2)+" %"],["POD عند الطول الحرج",nf(st.pod(st.ac)*100,0)+" %"]]; },
  eq:["POD(a) = 1 / (1 + (a₅₀/a)^s)","a(t) = a₀ e^(t/τ)","P_كشف = 1 − Π (1 − POD(a_i))"],
  note:["المنحنى مسنّن لأن موضع الفحص الأخير قبل الطول الحرج يتغير مع الفاصل، فقد يقع فحص متأخر فيرفع الاحتمال فجأة. النموذج يفترض استقلال الفحوص، وهو متفائل لأن العيب نفسه قد يفوت بالطريقة نفسها كل مرة.","سرعة نمو الشق وطوله الحرج وa₅₀ أمثلة للتدريب، لا أرقام السيسنا. مواعيد الفحص الحقيقية من دليل الصيانة وبرنامج الفحص وتوجيهات الصلاحية.","أي شق تجده في وصلة الدعامة أو العارضة يوقف الطائرة عن الطيران حتى يُصلَح ببيانات معتمدة. وبعد هبوط قاسٍ أو اضطراب شديد لا تنتظر الموعد: افحص الآن."],
  quiz:[{q:"تقصير الفاصل يرفع احتمال الكشف لأن:",o:["عدد الفحوصات يزداد","الشق يتوقف","POD تنخفض"],a:0,why:"فرص أكثر لكشف الشق."},
        {q:"أيهما أنفع: تحسين a₅₀ أم إضافة فحص؟",o:["كلاهما يرفع الاحتمال","لا شيء","تحسين a₅₀ فقط يضر"],a:0,why:"يرفع POD أو يزيد الفحوص."}],
  show:{ar:"اعرض دعامة الجناح والعارضة",c7:["wing_strut","front_spar"]},
  ref:"الموضوع: الفحص غير المتلف وفترات التفتيش (NDT Reliability and Inspection Intervals)."
});

/* ---- 27 ---- */
LK("mnt",{
  ar:"قطع الغيار: مستوى المخزون واحتمال النفاد", en:"Spares provisioning with Poisson demand",
  alt:"رف قطع غيار بعدد معين ونقاط طلب تصل عشوائياً، ومنحنى مستوى الخدمة مع كمية المخزون",
  intro:["الطلب على قطعة غيار يأتي عشوائياً بمعدل λ في السنة. أثناء زمن التوريد L (حتى تصل القطعة المطلوبة) يكون متوسط الطلب μ = λ L / 365. توزيع بواسون يعطي احتمال أن يكون الطلب k: P(k) = e^(−μ) μᵏ / k!.",
         "مستوى الخدمة = احتمال ألا ينفد المخزون خلال زمن التوريد = P(D ≤ s) مجموع الاحتمالات حتى المخزون s. لبلوغ 95% أو 99% نختار أقل s يحققها. الزيادة الأولى في المخزون ترفع الاحتمال كثيراً، ثم تتباطأ؛ ولذلك توازن الشركات بين تكلفة القطعة وكلفة تعطل الطائرة (AOG)."],
  ctl:[{k:"lam",ar:"معدل الطلب",min:0.5,max:30,step:0.5,v:6,f:v=>nf(v,1)+" /سنة"},{k:"Ld",ar:"زمن التوريد",min:5,max:180,step:5,v:45,f:v=>nf(v,0)+" يوم"},{k:"s",ar:"المخزون",min:0,max:20,step:1,v:2,f:v=>nf(v,0)}],
  pre:[{ar:"قطعة نادرة بتوريد طويل",set:{lam:2,Ld:150,s:1}},{ar:"قطعة شائعة",set:{lam:24,Ld:30,s:3}}],
  calc(st){ st.mu=st.lam*st.Ld/365; st.pk=k=>Math.exp(-st.mu)*Math.pow(st.mu,k)/mnGam(k+1); st.cdf=s=>{ let a=0; for(let k=0;k<=Math.floor(s);k++) a+=st.pk(k); return Math.min(1,a); }; st.sl=st.cdf(st.s); st.eb=(()=>{ let e=0; for(let k=Math.floor(st.s)+1;k<60;k++) e+=(k-st.s)*st.pk(k); return e; })(); st.s95=(()=>{ for(let k=0;k<=40;k++) if(st.cdf(k)>=0.95) return k; return 40; })(); st.s99=(()=>{ for(let k=0;k<=40;k++) if(st.cdf(k)>=0.99) return k; return 40; })(); },
  scene(g,r,st,C){ const x0=r.x+r.w*0.1, x1=r.x+r.w*0.9, y=r.y+r.h*0.42, bw=Math.min(40,(x1-x0)/Math.max(8,st.s+1)-8); g.strokeStyle=C.ink; g.lineWidth=1.6; lline(g,[[x0,y+bw+8],[x1,y+bw+8]],C.ink,2); for(let i=0;i<st.s;i++){ const x=x0+i*(bw+8); g.fillStyle=mixC(C.panel,C.hyd,0.6); g.fillRect(x,y,bw,bw); g.strokeRect(x,y,bw,bw); } ltx(g,"المخزون "+nf(st.s,0)+" قطعة",(x0+x1)/2,y-26,{s:13,w:700,rtl:true});
    const ph=(st.t*0.8)%1; for(let i=0;i<Math.round(clamp(st.mu*2,1,6));i++){ const f=(ph+i/6)%1, x=x0+(x1-x0)*f; ldot(g,x,y+bw+34,4,C.power,0.5+0.5*Math.sin(f*Math.PI)); } ltx(g,"طلبات خلال التوريد: متوسط "+nf(st.mu,2),r.x+r.w*0.5,r.y+r.h*0.74,{s:12,rtl:true,c:C.muted});
    ltx(g,"مستوى الخدمة "+nf(st.sl*100,1)+" %",r.x+r.w*0.5,r.y+r.h*0.1,{s:16,w:700,rtl:true,c:st.sl<0.9?C.power:C.hyd}); ltxW(g,"للوصول 95%: "+nf(st.s95,0)+" قطعة  ·  99%: "+nf(st.s99,0)+"  ·  نقص متوقع "+nf(st.eb,2),r.x+r.w*0.5,r.y+r.h*0.91,r.w,{s:12,w:600,rtl:true}); },
  plot(st){ const X=Math.max(8,st.s99+4), pts=[]; for(let k=0;k<=X;k++) pts.push([k,st.cdf(k)]); return {x:[0,X],y:[0,1.02],xl:"المخزون s",yl:"مستوى الخدمة",lines:[{pts,c:"hyd",w:2.4}],hl:[{y:0.95,c:"power",t:"95 %"},{y:0.99,c:"muted",t:"99 %"}],dots:[{x:st.s,y:st.sl,c:"power"}]}; },
  ro(st){ return [["متوسط الطلب خلال التوريد",nf(st.mu,2)],["مستوى الخدمة",nf(st.sl*100,1)+" %"],["النقص المتوقع",nf(st.eb,3)],["أقل مخزون لـ95%",nf(st.s95,0)],["أقل مخزون لـ99%",nf(st.s99,0)]]; },
  eq:["μ = λ L / 365","P(D = k) = e^(−μ) μᵏ / k!","مستوى الخدمة = Σ_{k=0}^{s} P(D = k)"],
  note:["النموذج يفترض طلباً مستقلاً ومعدلاً ثابتاً؛ في الأسطول الحقيقي ترتبط الأعطال بعمر الأسطول وبعمليات الإصلاح (مخزون الصالح للإصلاح).","كلفة نفاد قطعة حرجة (طائرة متوقفة) تفوق كلفة احتفاظ قطعة إضافية، فيُختار مستوى خدمة عالٍ للأجزاء الحيوية."],
  quiz:[{q:"زيادة زمن التوريد مع نفس الطلب تحتاج مخزوناً:",o:["أكبر","أقل","نفسه"],a:0,why:"μ يزداد."},
        {q:"إضافة قطعة إلى مخزون صغير ترفع مستوى الخدمة:",o:["كثيراً في البداية","لا ترفعه","تخفضه"],a:0,why:"CDF شديد الانحدار عند s صغيرة."}],
  ref:"الموضوع: تخطيط قطع الغيار (Spares Provisioning)."
});
/* header lesson count, run after every lesson file has registered */
try{ const n=Object.values(LESSONS).reduce((a,l)=>a+l.length,0), el=document.querySelector(".brand .sub"); if(el) el.textContent=el.textContent.replace(/\d+\s*درساً من \d+ كتاباً?/,n+" درساً من "+Object.keys(LESSONS).length+" كتاباً"); }catch(e){}
