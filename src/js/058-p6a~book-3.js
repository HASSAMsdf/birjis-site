/* ---------------- Book 3: Aircraft Design (conceptual design) ---------------- */
/* the Cessna 172S of this book's lessons, next to LCS (p6a). From data/c172s-training-values.json and content/facts:
   we = the standard empty weight, 1663 lb; fuel = the usable fuel, 53 gal x 6 lb (gal: kilograms in one gallon); ws and pw = 2550 lb on
   174 ft2 and on 180 BHP, in kg/m2 and W/kg (the manual prints 14.7 lb/ft2 and 14.2 lb/hp); to50 = the short-field take-off over 50 ft at
   sea level and 15 °C, 10 degrees of flap (between the table's 1575 ft at 10 °C and 1690 ft at 20 °C, about 1632 ft).
   Computed: bsfc, kg of fuel per kW and hour, from the cruise table (77 % = 10.4 gal/h; 73 % = 9.9 gal/h).
   Measured on the three-view of the manual (approximate): the outline from above and the tail (see DBG below and the lesson on tail volume):
   ch and cv, its tail volume coefficients. cgh, the height of the centre of gravity, is an estimate */
const RDSC={we:754.3,fuel:144.2,gal:2.7216,ws:71.5,pw:116,to50:497,bsfc:0.274,ch:0.67,cv:0.04,cgh:1.2};
/* the Cessna from above, nose up (metres: x behind the spinner's tip, y from the centre line; x = 2.6 is put on oy). o.fill(i): the colour of
   part i (0 wing, 1 fuselage, 2 horizontal tail, 3 fin, 4 struts, 5 wheels); o.b: another wing span; o.ghost: only the wing's outline */
const RDS_TOP=[[0.5,0.41],[0.89,0.49],[1.33,0.525],[2,0.555],[3.4,0.555],[4.22,0.455],[5.05,0.355],[5.88,0.26],[6.5,0.18],[7.7,0.04]];
function rdsWing(b){ const f=(b||11)/11; return [[2,0],[2,2.6*f],[2.11,5.28*f],[2.3,5.5*f],[3.12,5.5*f],[3.24,5.28*f],[3.63,2.6*f],[3.63,0]]; }
function rdsTop(g,ox,oy,m,C,o){
  o=o||{}; const col=o.fill||(()=>mixC(C.panel,C.struct,0.35)), P=(x,y)=>[ox+y*m,oy+(x-2.6)*m];
  const sym=(pts,i)=>{ g.beginPath(); pts.forEach((p,k)=>k?g.lineTo(...P(p[0],p[1])):g.moveTo(...P(p[0],p[1]))); pts.slice().reverse().forEach(p=>g.lineTo(...P(p[0],-p[1]))); g.closePath(); if(i!=null){ g.fillStyle=col(i); g.fill(); } g.stroke(); };
  g.save(); g.lineJoin="round"; g.lineWidth=o.lw||1.2; g.strokeStyle=o.ghost||C.ink;
  if(o.ghost){ g.setLineDash([5,4]); sym(rdsWing(o.b)); g.restore(); return; }
  sym([[6.4,0],[6.62,1.6],[6.75,1.727],[7.65,1.727],[7.65,0]],2); sym([[0.12,0],[0.5,0.13]].concat(RDS_TOP),1); sym(rdsWing(o.b),0);
  g.fillStyle=col(3); g.beginPath(); g.ellipse(...P(7.2,0),0.07*m+0.8,0.95*m,0,0,Math.PI*2); g.fill(); g.stroke();
  lline(g,[P(0.36,-0.965),P(0.36,0.965)],C.muted,2);
  if(o.under){ [-1,1].forEach(s=>{ lline(g,[P(2,0.51*s),P(2.3,2.55*s)],col(4),Math.max(2.5,0.16*m)); g.fillStyle=col(5); g.beginPath(); g.ellipse(...P(2.67,1.285*s),0.14*m,0.45*m,0,0,Math.PI*2); g.fill(); g.stroke(); });
    g.fillStyle=col(5); g.beginPath(); g.ellipse(...P(1.02,0),0.11*m,0.38*m,0,0,Math.PI*2); g.fill(); g.stroke(); }
  g.restore();
}
LESSONS.rds.push({
  ar:"تحجيم الوزن الأولي من المهمة", en:"Initial sizing: takeoff weight from the mission", alt:"مسار المهمة من الإقلاع إلى الهبوط، وشريط يقسم وزن الإقلاع إلى فارغ ووقود وحمولة، ونقاط تتقارب نحو الحل",
  intro:["أول سؤال في تصميم أي طائرة: كم سيكون وزنها عند الإقلاع؟ الوزن = الحمولة (الطيار والركاب والأمتعة) + الوقود + الوزن الفارغ. الوقود يُحسب من مراحل المهمة (إقلاع، صعود، تطواف، احتياط)، والوزن الفارغ نسبة من الوزن الكلي مأخوذة من طائرة مشابهة. هنا أخذناها من السيسنا 172S: 1,663 رطلاً فارغة من أصل 2,550 رطلاً، يعني حوالي 65%.",
         "المشكلة أن الوزن الفارغ يعتمد على الوزن الكلي اللي نبحث عنه، فنخمّن ونكرر الحساب حتى يتقارب الجواب. شاهد النقاط في الأسفل وهي تتقارب. الدرس يفتح على رحلة تشبه السيسنا بخزانات مليانة: حوالي 960 كم مع احتياط 45 دقيقة. زِد المدى أو الحمولة وراقب الوزن."],
  ctl:[{k:"R",ar:"مدى التصميم",min:300,max:1200,step:10,v:960,f:v=>nf(v,0)+" km ("+nf(v/1.852,0)+" NM)"},{k:"pl",ar:"الحمولة (الطيار والركاب والأمتعة)",min:100,max:400,step:2,v:258,f:v=>nf(v,0)+" kg"},
       {k:"LD",ar:"L/D في التطواف",min:7,max:11,step:0.1,v:8.5,f:v=>nf(v,1)},{k:"c",ar:"استهلاك الوقود النوعي",min:0.24,max:0.36,step:0.002,v:0.274,f:v=>nf(v,3)+" kg/kWh"}],
  pre:[{ar:"السيسنا بخزانات مليانة",set:{R:960,pl:258,LD:8.5,c:0.274}},{ar:"طائرة أصغر: طالب ومدرّب لمسافة قصيرة",set:{R:300,pl:170,LD:8.5,c:0.274}},{ar:"مدى أطول بنفس الحمولة",set:{R:1200,pl:258,LD:8.5,c:0.274}}],
  init(st){ st.ph=0; }, onSet(st){ st.ph=0; },
  /* take-off: 1.4 gal of 2550 lb (the note of the climb table). Climb: the 3 gal of the climb to 8000 ft less the 1.6 gal the same 19 NM take
     in cruise. Reserve: 45 minutes at 124 kt, as distance. Propeller efficiency 0.8, assumed */
  calc(st){ const k=st.c/3.6e6*G0/(LCS.eta*st.LD), we=W=>RDSC.we/LCS.mtow*Math.pow(W/LCS.mtow,-0.18);
    const fr=[1-1.4*6/2550,1-1.4*6/2550,Math.exp(-st.R*1000*k),Math.exp(-0.75*3600*124/KT*k)];
    let wx=1; fr.forEach(f=>wx*=f); const ff=1-wx; st.fr=fr; st.ff=ff;
    let W0=2*st.pl; const hist=[W0];
    for(let i=0;i<60;i++){ const Wn=(W0+st.pl/Math.max(0.03,1-ff-we(W0)))/2, d=Math.abs(Wn-W0); W0=Wn; hist.push(Wn); if(d<1) break; }
    st.hist=hist; st.W0=W0; st.we=we(W0); st.Wf=ff*W0; st.We=st.we*W0; },
  step(st,dt){ st.ph+=dt*0.12; },
  draw(g,W,H,st,C){
    const x0=W*0.05, x1=W*0.95, yb=H*0.3, yt=H*0.12, X=f=>x0+f*(x1-x0);
    const prof=[[0,yb],[0.06,yb],[0.25,yt],[0.63,yt],[0.68,yt+H*0.03],[0.8,yt+H*0.03],[0.94,yb],[1,yb]].map(p=>[X(p[0]),p[1]]);
    lline(g,[[x0,yb],[x1,yb]],C.line,2); lline(g,prof,C.accent,2,[6,5]);
    [["إقلاع",0.03],["صعود",0.19],["تطواف",0.44],["احتياط",0.74],["هبوط",0.95]].forEach(([n,f],i)=>{ ltx(g,n,X(f),yb+13,{c:C.muted,s:10,rtl:true}); if(i<4) ltx(g,nf(st.fr[i],3),X(f),yb+27,{s:10,m:true}); });
    let L=0; const seg=[]; for(let i=1;i<prof.length;i++){ const d=Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]); seg.push(d); L+=d; }
    let f=(st.ph%1)*L, k=0; while(k<seg.length-1&&f>seg[k]){ f-=seg[k]; k++; } const a=prof[k], b=prof[k+1], u=Math.min(1,f/seg[k]), sz=Math.min(W*0.11,H*0.17);
    lplane(g,a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-sz*0.13,sz,clamp(-Math.atan2(b[1]-a[1],b[0]-a[0])/D2R*0.5,-10,14),C,{c7:1,flip:true});
    const by=H*0.54, bh=H*0.095; let xx=x1;
    [["فارغ",st.We,C.struct],["وقود",st.Wf,C.fuel],["حمولة",st.pl,C.hyd]].forEach(([n,w,c],i)=>{ const ww=(x1-x0)*w/st.W0, t=n+" "+nf(w,0)+" kg", cx=xx-ww/2; g.fillStyle=c; g.globalAlpha=0.85; g.fillRect(xx-ww,by,ww,bh); g.globalAlpha=1;
      if(i===1) ltx(g,t,cx,by-10,{c,s:11,w:600,rtl:true}); else if(ww>70) ltx(g,t,cx,by+bh/2,{c:"#fff",s:11,w:600,rtl:true}); xx-=ww; });
    ltx(g,"وزن الإقلاع W₀ = "+nf(st.W0,0)+" kg",x1,by-10,{s:12,w:600,a:"right",rtl:true});
    { const r={x:52,y:H*0.7,w:W-76,h:H*0.165}, mx=Math.max(...st.hist,LCS.mtow)*1.15, n=st.hist.length;
      const P=lplot(g,r,[0,Math.max(6,n)],[0,mx],{yt:[0,500,1000,1500,2000].filter(v=>v<mx),yf:t=>nf(t,0),xl:"دورة الحساب",xlr:true});
      lline(g,[[r.x,P.Y(LCS.mtow)],[r.x+r.w,P.Y(LCS.mtow)]],C.muted,1.2,[4,4]); ltx(g,"172S",r.x+r.w-6,P.Y(LCS.mtow)+10,{c:C.muted,s:10,a:"right",m:true});
      const shown=Math.min(n,1+Math.floor((st.ph%1)*n*2.2)), pts=st.hist.slice(0,shown).map((w,i)=>[P.X(i+0.5),P.Y(w)]);
      lline(g,pts,C.accent,1.6); pts.forEach(p=>ldot(g,p[0],p[1],3.5,C.accent)); }
  },
  ro(st){ return [["وزن الإقلاع W₀",nf(st.W0,0)+" kg"],["الوزن الفارغ",nf(st.We,0)+" kg ("+nf(st.we*100,1)+"%)"],["الوقود",nf(st.Wf,0)+" kg ("+nf(st.Wf/RDSC.gal,0)+" gal)"],["نسبة الحمولة",nf(st.pl/st.W0*100,1)+"%"],["عدد دورات الحساب",String(st.hist.length-1)],["أقصى وزن إقلاع للسيسنا 172S","1,157 kg"]]; },
  eq:["W₀ = W_payload / (1 − W_f/W₀ − W_e/W₀)","W_e/W₀ ≈ 0.65 (W₀ / 1157)^−0.18   (تمر بنقطة السيسنا)","تطواف بمروحة: W₃/W₂ = exp(−R·c·g / (η·L/D))","احتياط 45 دقيقة: W₄/W₃ = exp(−V·t·c·g / (η·L/D))","W_f/W₀ = 1 − W₄/W₀"],
  note:["زيادة المدى ترفع الوزن بأكثر من وزن الوقود الإضافي: الوقود يحتاج هيكلاً يحمله، والهيكل الأثقل يحتاج وقوداً أكثر.","كل تحسين صغير في L/D أو في استهلاك المحرك يخفض وزن الإقلاع. لهذا مثلاً يهتم المصمم بأغطية العجلات وبسطح أملس.","هذه طريقة المرحلة الأولى فقط؛ بعدها تُحسب الأوزان قطعة قطعة بدقة أكبر.","الحساب تقديري: استهلاك المحرك محسوب من جدول التطواف بدليل السيسنا، وكفاءة المروحة 0.8 والأس −0.18 مفترضان. والوقود غير الصالح للاستعمال محسوب ضمن الوزن الفارغ."],
  quiz:[{q:"لماذا نحتاج تكرار الحساب لإيجاد وزن الإقلاع؟",o:["لأن الوقود ثابت","لأن نسبة الوزن الفارغ تعتمد على الوزن الكلي المجهول","لأن الحمولة تتغيّر"],a:1,why:"W_e/W₀ دالة في W₀ نفسه، فنخمّن W₀ ونصحح حتى يتطابق الطرفان."},
        {q:"بنفس الحمولة، ضاعفنا مدى التصميم من 600 إلى 1,200 كم. وزن الإقلاع:",o:["يتضاعف تماماً","يزيد بأكثر من وزن الوقود الإضافي وحده","لا يتغيّر"],a:1,why:"الطائرة تحتاج وقوداً أكثر، وهيكلاً أثقل يحمله، ووقوداً يحمل الهيكل. جرّبها بالمختبر: مع حمولة 258 كغم الوقود يزيد حوالي 90 كغم، والوزن الكلي حوالي 190 كغم."}],
  ref:"الموضوع المقابل: التحجيم الأولي ونسب أوزان المهمة (Sizing from a Conceptual Sketch)."
});

/* Cessna: the constants make each limit pass near the aircraft's own point: take-off over 50 ft in 497 m; 73 % power gives 119 KTAS at 6000 ft
   (cruise table, propeller efficiency 0.8); 730 ft/min at sea level with C_L 0.81 (74 KIAS), which needs 0.6 of the 180 BHP as thrust power */
function rdsCons(st,ws){ const W=ws*G0, k=1/(Math.PI*LCS.e*st.AR), rho=isa(1829).rho, V=119/KT, q=0.5*rho*V*V, CLc=0.81, Vc=Math.sqrt(2*W/(1.225*CLc));
  return {to:RDSC.pw*(ws/RDSC.ws)*(RDSC.to50/st.BFL), cr:G0*V*(q*LCS.cd0/W+k*W/q)/(LCS.eta*0.73), cl:G0*(st.roc/196.85+Vc*(LCS.cd0/CLc+k*CLc))/0.6}; }
LESSONS.rds.push({
  ar:"مخطط القيود: الدفع/الوزن وحمل الجناح", en:"Constraint diagram: thrust-to-weight vs wing loading", alt:"منحنيات القيود للإقلاع والتطواف والصعود وسرعة الاقتراب، والمنطقة المسموحة، ونقطة التصميم ونقطة السيسنا 172S",
  intro:["قرار مبكر مهم: كم نضع من قوة المحرك لكل كيلوغرام، وكم وزناً نحمّل على كل متر مربع من الجناح (W/S)؟ بالطائرة النفاثة نقيس الأول بالدفع ÷ الوزن (T/W). وبطائرة المروحة مثل السيسنا نقيسه بالقدرة ÷ الوزن (P/W)، لأن محركها يعطي قدرة والمروحة تحوّلها إلى دفع. كل متطلب أداء يرسم حداً: مسافة الإقلاع، ومعدل الصعود، والتطواف، وسرعة الاقتراب للهبوط.",
         "المنطقة المظللة هي اللي تحقق كل المتطلبات. المصمم عادةً يختار أعلى حمل جناح ممكن (جناح أصغر وأخف) بأقل قدرة (محرك أصغر)، أي الزاوية السفلية اليمنى من المنطقة المسموحة."],
  ctl:[{k:"Va",ar:"سرعة الاقتراب المصحّحة",min:28,max:42,step:0.1,v:32.1,f:v=>nf(v,1)+" m/s ("+nf(v*KT,0)+" kt)"},{k:"CLl",ar:"أقصى C_L عند الهبوط",min:1.4,max:2.6,step:0.02,v:1.88,f:v=>nf(v,2)},
       {k:"BFL",ar:"المسافة المتاحة للإقلاع فوق عائق 50 قدماً",min:300,max:1000,step:10,v:500,f:v=>nf(v,0)+" m ("+nf(v*3.2808,0)+" ft)"},{k:"roc",ar:"معدل الصعود المطلوب",min:300,max:1200,step:10,v:730,f:v=>nf(v,0)+" ft/min"},{k:"AR",ar:"نسبة الباع",min:5,max:12,step:0.1,v:7.5,f:v=>nf(v,1)}],
  pre:[{ar:"متطلبات السيسنا 172S",set:{Va:32.1,CLl:1.88,BFL:500,roc:730,AR:7.5}},{ar:"مدرج قصير",set:{BFL:350}},{ar:"صعود أسرع",set:{roc:1100}},{ar:"بلا قلابات",set:{CLl:1.54}}],
  calc(st){ st.wsS=0.5*1.225*Math.pow(st.Va/1.3,2)*st.CLl/G0; const ws=Math.min(st.wsS,130); st.dws=ws; const c=rdsCons(st,ws); st.dpw=Math.max(c.to,c.cr,c.cl); st.lim=c.to>=c.cr&&c.to>=c.cl?"الإقلاع":(c.cr>=c.cl?"التطواف":"معدل الصعود"); },
  draw(g,W,H,st,C){
    const r={x:46,y:22,w:W-64,h:H-64}, P=lplot(g,r,[30,130],[0,320],{xt:[40,60,80,100,120],yt:[0,100,200,300],xl:"حمل الجناح W/S (kg/m²)",xlr:true,yl:"P/W (W/kg)"});
    lclip(g,r);
    const top=[], to=[], cr=[], cl=[]; for(let ws=30;ws<=130;ws++){ const c=rdsCons(st,ws); to.push([P.X(ws),P.Y(c.to)]); cr.push([P.X(ws),P.Y(c.cr)]); cl.push([P.X(ws),P.Y(c.cl)]); }
    for(let i=0;i<=60;i++){ const ws=30+(Math.min(st.wsS,130)-30)*i/60, c=rdsCons(st,ws); top.push([P.X(ws),P.Y(Math.max(c.to,c.cr,c.cl))]); }
    g.save(); g.globalAlpha=0.16; g.fillStyle=C.hyd; g.beginPath(); g.moveTo(top[0][0],r.y); top.forEach(p=>g.lineTo(p[0],p[1])); g.lineTo(top[60][0],r.y); g.closePath(); g.fill(); g.restore();
    lline(g,to,C.power,2.2); lline(g,cr,C.ctrl,2.2); lline(g,cl,C.fuel,2.2); lline(g,[[P.X(st.wsS),r.y],[P.X(st.wsS),r.y+r.h]],C.gear,2.2);
    ldot(g,P.X(st.dws),P.Y(st.dpw),6+1.5*Math.sin(st.t*4),C.accent); ldot(g,P.X(RDSC.ws),P.Y(RDSC.pw),4,C.ink);
    g.restore();
    ltx(g,"172S",P.X(RDSC.ws)-9,P.Y(RDSC.pw)-13,{s:11,w:600,a:"right",m:true,bg:C.panel});
    [["الإقلاع",C.power],["التطواف",C.ctrl],["معدل الصعود",C.fuel],["سرعة الاقتراب",C.gear],["المنطقة المسموحة",C.hyd]].forEach(([t,c],i)=>{ ltx(g,t,r.x+r.w-22,r.y+12+i*15,{c,s:10,a:"right",rtl:true,bg:C.panel}); lline(g,[[r.x+r.w-16,r.y+12+i*15],[r.x+r.w-5,r.y+12+i*15]],c,3); });
  },
  ro(st){ return [["أقصى حمل جناح (الاقتراب)",nf(st.wsS,0)+" kg/m²"],["نقطة التصميم P/W",nf(st.dpw,0)+" W/kg"],["القيد الحاكم",st.lim],["مساحة الجناح لوزن 1,157 كغم",nf(LCS.mtow/st.dws,1)+" m²"],["قدرة المحرك لوزن 1,157 كغم",nf(st.dpw*LCS.mtow/745.7,0)+" hp"]]; },
  eq:["الاقتراب: W/S ≤ ½ρ (V_app/1.3)² C_L,max","الإقلاع: P/W ≥ K·(W/S) / s_TO ، و s_TO المسافة المتاحة للإقلاع","التطواف: P/W = V·[q C_D0/(W/S) + (W/S)/(q π A e)] / (0.73·η) ، η = 0.8","الصعود: P/W = (RC + V·D/W) / η_climb ، η_climb = 0.6","العلاقة مع الدفع: T/W = η·(P/W) / V"],
  note:["نقطة السيسنا 172S (حوالي 71.5 كغم لكل متر مربع و116 واط لكل كيلوغرام) تقع عند زاوية المنطقة المسموحة. هذا لأننا عايرنا المعادلات على أرقام دليلها، فالمختبر يفيد لمقارنة أثر كل متطلب، لا لحساب أداء حقيقي.","كفاءة المروحة بالمعادلات افتراض: 0.8 بالتطواف و0.6 بالصعود. والرقم 0.6 مو منشور: اخترناه حتى يمر حد الصعود من نقطة السيسنا. والمروحة الثابتة الخطوة كفاءتها بسرعة الصعود أقل مما هي بالتطواف.","وحدات المعادلات: السرعات ومعدل الصعود بالمتر بالثانية، وW وزن بالنيوتن. فقبل التعويض اضرب حمل الجناح (kg/m²) في 9.81، واقسم القدرة على الوزن (W/kg) على 9.81.","القلابات الأقوى (C_L,max أعلى) تسمح بجناح أصغر. قلابات السيسنا بزاوية 30° ترفع أقصى معامل رفع من حوالي 1.54 إلى 1.88.","دليل السيسنا يكتب الرقمين بوحدات ثانية: حمل الجناح 14.7 رطل لكل قدم مربع، وحمل القدرة 14.2 رطل لكل حصان. وحمل القدرة مقلوب P/W: كلما صغر كان المحرك أقوى بالنسبة للوزن. وسرعة الاقتراب هنا مصحّحة: 1.3 × 48 عقدة (KCAS) = 62 عقدة، أما سرعات الاقتراب بالدليل فمكتوبة للطيار بالسرعة المؤشرة (KIAS)."],
  quiz:[{q:"لماذا يفضّل المصمم أعلى حمل جناح مسموح؟",o:["لأن الجناح الأصغر أخف وأقل سحباً","لأنه يقلل سرعة الهبوط","لأنه يزيد الدفع"],a:0,why:"W/S أعلى يعني مساحة أقل للجناح لنفس الوزن، فوزن ومساحة مبللة وسحب أقل."},
        {q:"أي قيد يمنع زيادة حمل الجناح أكثر في هذا المخطط؟",o:["التطواف","سرعة الاقتراب والهبوط","الصعود"],a:1,why:"سرعة الانهيار عند الهبوط تحدد أقصى W/S لأن الرفع المتاح محدود بـ C_L,max."}],
  ref:"الموضوع المقابل: نسبة الدفع إلى الوزن وحمل الجناح (Thrust-to-Weight Ratio and Wing Loading)."
});

/* e: the statistical formula for a wing without sweep (the leading edge under 30 degrees) */
function plan(st){ const b=Math.sqrt(st.AR*st.S), cr=2*st.S/(b*(1+st.lam)), ct=st.lam*cr, mac=(2/3)*cr*(1+st.lam+st.lam*st.lam)/(1+st.lam), ym=(b/6)*(1+2*st.lam)/(1+st.lam);
  const tLE=Math.tan(st.sw*D2R)+(1-st.lam)/(st.AR*(1+st.lam)), LLE=Math.atan(tLE)/D2R;
  return {b,cr,ct,mac,ym,tLE,LLE,e:1.78*(1-0.045*Math.pow(st.AR,0.68))-0.64,c2:Math.pow(Math.cos(st.sw*D2R),2)}; }
LESSONS.rds.push({
  ar:"تصميم شكل الجناح: الباع والتدبيب والميلان", en:"Wing planform: aspect ratio, taper and sweep", alt:"منظر علوي لجناح يتغير شكله مع الميلان والتدبيب، مع الوتر الهوائي المتوسط وتحليل سرعة الهواء إلى مركبتين، وحدود جناح السيسنا الحقيقي منقّطة",
  intro:["شكل الجناح من الأعلى يحدده أربعة أرقام: المساحة، ونسبة الباع، ونسبة التدبيب، وزاوية الميلان (Sweep). كل واحد له ثمن ومكسب.",
         "الميلان للخلف يجعل الهواء «يرى» سرعة أقل عمودية على الجناح (V·cos Λ). هذا يفيد الطائرات السريعة جداً لأنه يؤخر الموجات الصدمية، لكنه يقلل الرفع بالسرعات المنخفضة ويحتاج هيكلاً أثقل. السيسنا 172S تطوف بسرعة حقيقية حوالي 119 عقدة (على 6,000 قدم)، أقل من خُمس سرعة الصوت، فما عندها موجات صدمية، وجناحها بلا ميلان تقريباً."],
  ctl:[{k:"S",ar:"مساحة الجناح",min:10,max:30,step:0.1,v:16.2,f:v=>nf(v,1)+" m²"},{k:"AR",ar:"نسبة الباع",min:5,max:12,step:0.1,v:7.5,f:v=>nf(v,1)},
       {k:"lam",ar:"نسبة التدبيب λ",min:0.3,max:1,step:0.01,v:0.69,f:v=>nf(v,2)},{k:"sw",ar:"ميلان خط ربع الوتر Λ",min:0,max:25,step:0.5,v:0,f:v=>nf(v,1)+"°"}],
  pre:[{ar:"السيسنا 172S",set:{S:16.2,AR:7.5,lam:0.69,sw:0}},{ar:"جناح مستطيل",set:{lam:1,sw:0}},{ar:"باع أطول بنفس المساحة",set:{AR:11,sw:0}},{ar:"نفس الجناح بميلان 25°",set:{sw:25}}],
  init(st){ st.p=[]; for(let i=0;i<70;i++) st.p.push({u:Math.random(),v:Math.random()}); },
  calc(st){ Object.assign(st,plan(st)); },
  step(st,dt){ st.p.forEach(q=>{ q.v+=dt*0.25; if(q.v>1){ q.v=0; q.u=Math.random(); } }); },
  draw(g,W,H,st,C){
    const tipLE=(st.b/2)*st.tLE, ext=Math.max(st.cr,tipLE+st.ct), s=Math.min((W*0.92)/Math.max(st.b,11),(H*0.42)/ext), cx=W/2, y0=H*0.09+(H*0.42-ext*s)*0.45, X=y=>cx+y*s, Y=x=>y0+x*s;
    g.fillStyle=mixC(C.panel,C.struct,0.3); g.strokeStyle=C.ink; g.lineWidth=1.6;
    g.beginPath(); g.moveTo(X(0),Y(0)); g.lineTo(X(st.b/2),Y(tipLE)); g.lineTo(X(st.b/2),Y(tipLE+st.ct)); g.lineTo(X(0),Y(st.cr)); g.lineTo(X(-st.b/2),Y(tipLE+st.ct)); g.lineTo(X(-st.b/2),Y(tipLE)); g.closePath(); g.fill(); g.stroke();
    lline(g,[[X(-st.b/2),Y(tipLE+st.ct*0.25)],[X(0),Y(st.cr*0.25)],[X(st.b/2),Y(tipLE+st.ct*0.25)]],C.muted,1.2,[5,4]);
    rdsTop(g,cx,Y(0.6),s,C,{ghost:C.hyd});
    const yl=st.ym, xl=yl*st.tLE; lline(g,[[X(yl),Y(xl)],[X(yl),Y(xl+st.mac)]],C.accent,3); lline(g,[[X(-yl),Y(xl)],[X(-yl),Y(xl+st.mac)]],C.accent,3);
    st.p.forEach(q=>{ const yy=(q.u*2-1)*st.b/2, le=Math.abs(yy)*st.tLE, ch=st.cr+(st.ct-st.cr)*Math.abs(yy)/(st.b/2), x=-ext*0.2+q.v*(ext*1.4), on=x>le&&x<le+ch;
      const sx=X(yy+(on?(x-le)*Math.sin(st.sw*D2R)*0.25*Math.sign(yy):0)), sy=Y(x); ldot(g,sx,sy,1.8,on?C.ctrl:C.muted,on?0.85:0.4); });
    ltx(g,"MAC",X(yl),Y(xl+st.mac)+10,{c:C.accent,s:11,w:600,m:true,bg:C.panel});
    ltx(g,"منقّط أخضر: جناح السيسنا الحقيقي",W*0.04,H*0.94,{c:C.hyd,s:11,a:"left",rtl:true});
    const L=H*0.24, ax=W*0.72, ay=H*0.6, sw=st.sw*D2R, c=Math.cos(sw), d=Math.sin(sw);
    larrow(g,ax,ay,ax,ay+L,C.ink,2.2,8); ltx(g,"V",ax+9,ay+L*0.86,{s:12,w:600,a:"left",m:true});
    if(st.sw>=3){ larrow(g,ax,ay,ax-L*c*d,ay+L*c*c,C.power,2,7); larrow(g,ax,ay,ax+L*d*c,ay+L*d*d,C.sys,2,7); ltx(g,"على امتداد الجناح",W-8,ay+L*d*d+14,{c:C.sys,s:10,a:"right",rtl:true}); }
    ltx(g,"V cos Λ = "+nf(c*100,0)+"%",ax-L*c*d-10,ay+L*c*c-4,{c:C.power,s:11,w:600,a:"right",m:true});
  },
  ro(st){ return [["الباع b",nf(st.b,1)+" m"],["وتر الجذر / الطرف",nf(st.cr,2)+" / "+nf(st.ct,2)+" m"],["الوتر الهوائي المتوسط",nf(st.mac,2)+" m"],["موقعه من المنتصف",nf(st.ym,2)+" m"],["ميلان الحافة الأمامية",nf(st.LLE,1)+"°"],["كفاءة أوزوالد e (تقديرية)",nf(st.e,3)],["الرفع الباقي بنفس السرعة (cos²Λ)",nf(st.c2*100,0)+"%"]]; },
  eq:["b = √(AR · S) ,  c_r = 2S / (b(1 + λ)) ,  c_t = λ·c_r","MAC = (2/3) c_r (1 + λ + λ²)/(1 + λ) ,  ȳ = (b/6)(1 + 2λ)/(1 + λ)","tan Λ_LE = tan Λ_c/4 + (1 − λ)/(AR(1 + λ))","e ≈ 1.78 (1 − 0.045 AR^0.68) − 0.64   (جناح بلا ميلان)"],
  note:["الوتر الهوائي المتوسط هو «الوتر المرجعي» اللي يُقاس عليه مركز الثقل (مثل 25% MAC).","التدبيب حوالي 0.3 يقرّب الرفع من الإهليلجي ويخفف وزن الجذر، لكن التدبيب الزائد يجعل الأطراف تنهار أولاً. تدبيب السيسنا قليل: حوالي 0.69.","جناح السيسنا الحقيقي وتره ثابت بالجزء الداخلي (حوالي 1.63 م)، وبعده يضيق إلى حوالي 1.13 م قرب الطرف. الرسم هنا يقرّبه بخط مستقيم واحد من الجذر للطرف، ومع هذا يطلع الوتر المتوسط 1.49 م، نفس اللي بدليلها (58.8 إنش)."],
  quiz:[{q:"لماذا جناح السيسنا 172S بلا ميلان تقريباً؟",o:["لأن الميلان يزيد الرفع عند الإقلاع","لأنها بعيدة عن سرعة الموجات الصدمية، فالميلان يكلّفها رفعاً ووزناً بلا فائدة","لأن الجناح المائل أخف"],a:1,why:"الميلان يفيد قرب سرعة الصوت. السيسنا تطوف بأقل من خُمسها، فالجناح المستقيم أخف ويرفع أحسن بالسرعات المنخفضة."},
        {q:"زيادة نسبة الباع مع ثبات المساحة:",o:["تقلل السحب المستحث لكنها تزيد وزن الجناح","تزيد السحب المستحث","لا تغيّر شيئاً"],a:0,why:"جناح أطول وأنحف أكفأ هوائياً، لكنه يحتاج هيكلاً أقوى لتحمل عزم الانحناء."}],
  ref:"الموضوع المقابل: اختيار المقطع وهندسة الجناح (Airfoil and Geometry Selection).",
  show:{ar:"اعرض الجناح على الطائرة",c7:["wing"]}
});

/* the Cessna's surfaces, metres and square metres. S and the overall length are printed in the manual; the rest is measured on its three-view
   (data/c172s-training-values.json), so it is approximate: fl and fd, the fuselage's length and equivalent diameter; fw, its wetted area (its
   outlines from the side and from above, between an ellipse and a box); Sx, the wing outside the cabin; Sh and Sv the tail; the two struts;
   Ag, the frontal area of the three wheels, their fairings and legs. Cg, the drag of those on their frontal area, is an assumption */
const DBG={S:16.17,Sx:14.4,c:1.49,tc:0.12,fl:7.6,fd:1.3,fw:19,Sh:3.5,ch:1.02,Sv:1.5,cv:1.1,sl:2.37,sc:0.11,st:0.4,Ag:0.4,Cg:0.3};
function dbuild(st){ const d=DBG, a=isa(st.h), V=st.V, Re=L=>a.rho*V*L/a.mu, Cf=L=>0.455/Math.pow(Math.log10(Re(L)),2.58), ff=tc=>1+0.6/0.3*tc+100*Math.pow(tc,4), f=d.fl/d.fd;
  const parts=[
    {n:"الجناح",c:LRN.C.ctrl,v:Cf(d.c)*ff(d.tc)*2.04*d.Sx/d.S},
    {n:"جسم الطائرة",c:LRN.C.struct,v:Cf(d.fl)*(1+60/Math.pow(f,3)+f/400)*d.fw/d.S},
    {n:"الذيل الأفقي",c:LRN.C.hyd,v:Cf(d.ch)*ff(0.09)*1.04*2.02*d.Sh/d.S},
    {n:"الذيل العمودي",c:LRN.C.gear,v:Cf(d.cv)*ff(0.09)*1.04*2.02*d.Sv/d.S},
    {n:"دعامتا الجناح",c:LRN.C.sys,v:Cf(d.sc)*ff(d.st)*1.3*2*2.1*d.sl*d.sc/d.S},
    {n:"العجلات الثابتة",c:LRN.C.fuel,v:d.Cg*d.Ag/d.S}];
  let sum=parts.reduce((s,p)=>s+p.v,0); st.cln=sum; const misc=sum*st.ex/100; parts.push({n:"تبريد وتسرب ونتوءات",c:LRN.C.muted,v:misc}); sum+=misc;
  return {parts,sum,ReW:Re(d.c),CfW:Cf(d.c)}; }
LESSONS.rds.push({
  ar:"تقدير السحب الطفيلي قطعةً قطعة", en:"Parasite drag: component build-up", alt:"منظر علوي للسيسنا تتلوّن أجزاؤها حسب نصيبها من السحب، وأشرطة تبيّن عدد وحدات السحب لكل جزء",
  intro:["السحب الطفيلي C_D0 ما يُقاس بالحدس؛ المصمم يحسبه لكل جزء على حدة: احتكاك سطحه (يعتمد على رينولدز)، ومعامل الشكل (السماكة والنحافة)، والتداخل مع الأجزاء المجاورة، ثم يجمع الكل نسبةً إلى مساحة الجناح.",
         "النتيجة تقاس عادة بـ«وحدات سحب» (Drag counts)، والوحدة = 0.0001. بالسيسنا 172S الجناح والجسم أكبر الأسطح، لكن العجلات الثابتة ودعامتي الجناح تأخذ حصة واضحة رغم صغرها، لأنها واقفة بوجه الهواء طول الرحلة."],
  ctl:[{k:"V",ar:"السرعة الحقيقية",min:28,max:84,step:0.2,v:61.2,f:v=>nf(v,0)+" m/s ("+nf(v*KT,0)+" kt)"},{k:"h",ar:"الارتفاع الضغطي",min:0,max:4260,step:30,v:1830,f:v=>nf(v/1000,1)+" km ("+nf(Math.round(v/30.48)*100,0)+" ft)"},{k:"ex",ar:"تبريد المحرك والتسرب والنتوءات",min:0,max:60,step:1,v:20,f:v=>nf(v,0)+"%"}],
  pre:[{ar:"السيسنا بالتطواف",set:{V:61.2,h:1830}},{ar:"سرعة الاقتراب، القلابات مرفوعة",set:{V:33,h:0}}],
  init(st){ st.disp=[0,0,0,0,0,0,0]; },
  calc(st){ Object.assign(st,dbuild(st)); },
  step(st,dt){ st.parts.forEach((p,i)=>st.disp[i]=lease(st.disp[i],p.v,dt,4)); },
  draw(g,W,H,st,C){
    const n=st.parts.length, hi=Math.floor(st.t/1.6)%6, mx=Math.max(...st.parts.map(p=>p.v)), m=Math.min(W*0.44/11,H*0.86/8.4);
    rdsTop(g,W*0.245,H*0.5-1.5*m,m,C,{under:1,fill:i=>mixC(C.panel,st.parts[i].c,(hi===i?0.55:0.25)+0.45*Math.min(1,st.parts[i].v/mx))});
    const bx=W*0.52, bw=W*0.45, y0=H*0.04, bh=H*0.92/n, max=Math.max(0.0001,...st.disp);
    st.parts.forEach((p,i)=>{ const y=y0+i*bh, w=(bw-34)*st.disp[i]/max; ltx(g,p.n,bx+bw,y+bh*0.28,{s:11,w:hi===i?600:400,a:"right",rtl:true});
      g.save(); g.fillStyle=p.c; g.globalAlpha=hi===i?1:0.75; g.fillRect(bx,y+bh*0.55,w,bh*0.3); g.restore(); ltx(g,nf(st.disp[i]*1e4,0),bx+w+5,y+bh*0.71,{c:C.muted,s:10,a:"left",m:true}); });
  },
  ro(st){ const big=st.parts.slice().sort((a,b)=>b.v-a.v)[0]; return [["C_D0 الكلي",nf(st.sum,4)+" ("+nf(st.sum*1e4,0)+" counts)"],["أكبر مساهم",big.n],["حصة أكبر مساهم",nf(big.v/st.sum*100,0)+"%"],["للمقارنة: C_D0 من جدول التطواف","≈ 0.033"],["رينولدز الجناح",sci(st.ReW)],["معامل احتكاك الجناح C_f",nf(st.CfW,5)]]; },
  eq:["C_D0 = Σ C_f · FF · Q · S_wet / S_ref  + العجلات + نتوءات","C_f = 0.455 / (log₁₀ Re)^2.58   (طبقة مضطربة، سرعة منخفضة)","FF_جناح = 1 + 0.6/(x/c)_m · (t/c) + 100(t/c)⁴","FF_جسم = 1 + 60/f³ + f/400 ,  f = طول/قطر","العجلات: C_D0 = C_D · A_frontal / S_ref   (C_D = 0.3 افتراض)"],
  note:["الجمع هنا تقديري: الأبعاد مقاسة من رسم الطائرة بدليلها، ومعامل سحب العجلات مفترض. ومن سرعات جدول التطواف (مع كفاءة مروحة مفترضة 0.8) يطلع C_D0 حوالي 0.033، أعلى من مجموع القطع: الفرق من هواء تبريد المحرك والفتحات والهوائيات والبراشيم والتداخل بين القطع. حرّك المنزلق الأخير وشوف كم لازم تضيف حتى تصلها.","سطح أملس ونظيف مهم: الأوساخ والتآكل والفجوات ترفع السحب، وبالتالي استهلاك الوقود.","المساحة «المبللة» هي كل السطح الذي يلامسه الهواء، وهي أكبر بكثير من مساحة الجناح المرجعية.","أغطية العجلات الانسيابية موجودة لهذا السبب: العجلة المكشوفة تسحب أكثر.","الحساب هنا كله والقلابات مرفوعة. بالاقتراب الحقيقي تنزل القلابات، وهي تزيد السحب كثيراً."],
  quiz:[{q:"ماذا يعني «وحدة سحب» (drag count)؟",o:["0.01","0.0001 من C_D","نيوتن واحد"],a:1,why:"تُستخدم لأن فروق السحب الصغيرة مهمة: سحب السيسنا بالتطواف حوالي 400 وحدة، فكل 10 وحدات تعني حوالي 2.5% منه."},
        {q:"لماذا يقل معامل الاحتكاك C_f لجسم الطائرة الطويل؟",o:["لأن رينولدز أكبر","لأن السرعة أقل","لأن السطح خشن"],a:0,why:"C_f المضطرب يقل كلما كبر رينولدز (طول أكبر)."}],
  ref:"الموضوع المقابل: تقدير السحب بطريقة تجميع المكونات (Component Build-up Method)."
});
