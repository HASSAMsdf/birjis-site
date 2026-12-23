/* ---------- Book 11: Jet Aircraft Systems (2/3): steering, fuel, electrical power ---------- */
/* ---- 10 ---- */
/* 1.651 m = 65 in between the nosewheel and the main wheels, 11 m span, 10° by the pedals alone and up to 30° with one brake (gear.wheelbase, steer.bungee_deg, steer.diff_brake_deg). Check: 1.651/tan 30° + 5.5 = 8.36 m; the manual (page 1-4) gives 27 ft 5½ in = 8.37 m from the pivot point to the outboard wing tip. The rear corner of the wing tip is about 0.5 m behind the main wheels */
LK("asy",{
  ar:"توجيه العجلة الأمامية ونصف قطر الدوران", en:"Nose wheel steering and turning radius",
  alt:"السيسنا من فوق تدور حول مركز لحظي مع أقواس مسار العجلة الأمامية والعجلات الرئيسية وطرفي الجناح، ومنحنى نصف القطر مع زاوية التوجيه",
  intro:["عند الدوران على الأرض تدور السيسنا حول نقطة على امتداد محور العجلات الرئيسية، اسمها المركز اللحظي. زاوية العجلة الأمامية δ تحدد مكانها: نصف قطر مسار منتصف العجلات الرئيسية R = L / tan δ، حيث L المسافة بين العجلة الأمامية والرئيسية.",
         "الدواستان وحدهما تديران العجلة الأمامية نحو 10° لكل جهة عن طريق نابض. وإذا ضغطت فرامل جهة واحدة مع الدواسة تصل إلى نحو 30°. طرف الجناح البعيد يرسم أكبر قوس، فراقبه هو لا الأنف حين تدور قرب طائرة أو حظيرة."],
  ctl:[{k:"L",ar:"المسافة بين العجلة الأمامية والرئيسية",min:1,max:3,step:0.01,v:1.65,f:v=>nf(v,2)+" m"},{k:"dl",ar:"زاوية التوجيه",min:5,max:30,step:1,v:30,f:v=>nf(v,0)+"°"},{k:"b",ar:"باع الجناح",min:8,max:15,step:0.1,v:11,f:v=>nf(v,1)+" m"},{k:"xw",ar:"طرف الجناح خلف الرئيسية",min:0,max:1,step:0.1,v:0.5,f:v=>nf(v,1)+" m"}],
  pre:[{ar:"الدواستان وحدهما",set:{L:1.65,b:11,dl:10}},{ar:"مع فرامل جهة واحدة",set:{L:1.65,b:11,dl:30}},{ar:"قاعدة عجلات أطول (مثال)",set:{L:2.6,b:11,dl:30}}],
  calc(st){ const d=st.dl*D2R; st.Rm=st.L/Math.tan(d); st.Rn=st.L/Math.sin(d); st.Ro=Math.hypot(st.Rm+st.b/2,st.xw); st.Ri=Math.hypot(st.Rm-st.b/2,st.xw); st.Rf=(dd,sel)=>{ const q=dd*D2R, rm=st.L/Math.tan(q); return sel===0?rm:Math.hypot(rm+st.b/2,st.xw); }; },
  scene(g,r,st,C){ const s=Math.min(r.w*0.49,r.h*0.4)/Math.max(st.Ro,8), icx=r.x+r.w*0.5, icy=r.y+r.h*0.5, th=(st.t*0.25)%(Math.PI*2);
    g.save(); g.beginPath(); g.rect(r.x-6,r.y,r.w+12,r.h); g.clip();
    [[st.Ri,C.muted],[st.Rm,C.ctrl],[st.Rn,C.hyd],[st.Ro,C.power]].forEach(([R,c])=>{ g.strokeStyle=c; g.lineWidth=1.3; g.setLineDash([5,4]); g.beginPath(); g.arc(icx,icy,R*s,0,Math.PI*2); g.stroke(); g.setLineDash([]); });
    g.translate(icx,icy); g.rotate(-th); g.translate(st.Rm*s,0);
    g.save(); g.scale(st.b/11,st.L/1.651); ltopc(g,0,0.29*s,8.28*s,-Math.PI/2,C); g.restore();   /* the drawing's origin is 0.29 m behind the main wheels */
    const e=st.dl*D2R; lline(g,[[-1.27*s,0],[1.27*s,0]],C.ctrl,1.6); ldot(g,-1.27*s,0,2.6,C.ctrl); ldot(g,1.27*s,0,2.6,C.ctrl); ldot(g,0,-st.L*s,3,C.hyd); lline(g,[[Math.sin(e)*7,-st.L*s+Math.cos(e)*7],[-Math.sin(e)*13,-st.L*s-Math.cos(e)*13]],C.hyd,2.6); g.restore();
    lline(g,[[icx,icy],[icx+Math.cos(th)*st.Rm*s,icy-Math.sin(th)*st.Rm*s]],C.ctrl,1.2,[3,3]); ldot(g,icx,icy,4,C.ink);
    ltx(g,"R = L / tan δ = "+nf(st.Rm,1)+" m",r.x+r.w*0.5,r.y+6,{s:12,w:600,m:true}); ldot(g,r.x+r.w*0.2,r.y+r.h*0.98,3.5,C.ink); ltx(g,"المركز اللحظي",r.x+r.w*0.2+9,r.y+r.h*0.98,{s:10,a:"left",c:C.muted}); },
  plot(st){ return {x:[5,30],y:[1,60],log:true,xt:[10,20,30],xl:"زاوية التوجيه °",yl:"نصف القطر m",curves:[{f:d=>st.Rf(d,0),c:"ctrl"},{f:d=>st.Rf(d,1),c:"power"}],leg:[{c:"ctrl",t:"العجلات الرئيسية"},{c:"power",t:"طرف الجناح"}],dots:[{x:st.dl,y:st.Rm,c:"ctrl"},{x:st.dl,y:st.Ro,c:"power"}]}; },
  ro(st){ return [["مسار العجلات الرئيسية R",nf(st.Rm,2)+" m"],["مسار العجلة الأمامية",nf(st.Rn,2)+" m"],["الطرف الخارجي",nf(st.Ro,2)+" m ("+nf(st.Ro/0.3048,1)+" ft)"],["الطرف الداخلي",nf(st.Ri,2)+" m"],["قطر دائرة الطرف الخارجي",nf(2*st.Ro,1)+" m"]]; },
  eq:["R = L / tan δ","R_أنف = L / sin δ","R_طرف = √[(R + b/2)² + x_w²]"],
  note:["في الدليل: أقل نصف قطر دوران من نقطة الدوران إلى طرف الجناح الخارجي 27 قدماً و5½ إنش، أي 8.37 م. والمعادلة عند 30° تعطي الرقم نفسه تقريباً.","النموذج يفترض دحرجة بلا انزلاق للعجلات. الانزلاق يزيد نصف القطر قليلاً.","في الدوران الضيق ارفع القدرة قليلاً فقط، ولا تثبّت العجلة الداخلية تماماً بالفرامل: الدوران حول عجلة واقفة يأكل إطارها.","عند سحب الطائرة بقضيب السحب لا تُدِر عجلة الأنف أكثر من 30° لأي جهة، حتى لا تتضرر."],
  quiz:[{q:"عند زيادة زاوية التوجيه، نصف قطر الدوران:",o:["يقل","يزداد","لا يتغير"],a:0,why:"R = L / tan δ يقل مع ازدياد δ."},
        {q:"أي نقطة تتحكم عادة بعرض الممر اللازم للدوران؟",o:["طرف الجناح الخارجي","العجلة الأمامية","منتصف الجسم"],a:0,why:"هو الأبعد عن المركز اللحظي."}],
  show:{ar:"اعرض نابض التوجيه على الطائرة",c7:["steering_bungee","nose_gear_strut"]},
  ref:"الموضوع: هندسة الدوران على الأرض (Ground Turning Geometry)."
});
/* ---- 11 ---- */
/* 212 L = 56 US gal in the two tanks, 200 L = about the 53 usable; 0.719 kg/L = 6 lb per US gallon, the manual's planning figure; the expansion 0.0012 per °C is a typical value for gasoline (estimate) */
LK("asy",{
  ar:"كثافة الوقود وكتلته مع الحرارة", en:"Fuel density and temperature",
  alt:"خزان وقود بحجم ثابت ومقياس حرارة، وعمودان للكتلة عند 15 درجة وعند الحرارة الحالية، ومنحنى الكثافة مع الحرارة",
  intro:["بنزين السيسنا يُباع ويُقرأ بالغالون، أي بالحجم. لكن الطائرة تشعر بوزنه. والكثافة تقل مع ارتفاع الحرارة لأن الوقود يتمدد: ρ(T) = ρ₁₅·[1 − β(T − 15)]، ومعامل التمدد β للبنزين نحو 0.0012 لكل درجة (تقريباً).",
         "لذلك الخزان الممتلئ في صيف حار فيه كتلة أقل من الخزان نفسه في شتاء بارد. لحساب الوزن يستعمل الدليل رقماً ثابتاً: 6 أرطال لكل غالون. الفرق عن الرقم الحقيقي صغير في السيسنا، بضعة كيلوغرامات، لكنه يشرح لماذا نفرّق بين الحجم والكتلة."],
  ctl:[{k:"V",ar:"حجم الوقود في الخزانين",min:50,max:212,step:1,v:200,f:v=>nf(v,0)+" L ("+nf(v/3.78541,0)+" gal)"},{k:"T",ar:"درجة حرارة الوقود",min:-20,max:45,step:1,v:35,f:v=>nf(v,0)+" °C"},{k:"r15",ar:"الكثافة عند 15 °C",min:0.68,max:0.75,step:0.001,v:0.719,f:v=>nf(v,3)+" kg/L"}],
  pre:[{ar:"صيف حار",set:{T:42}},{ar:"شتاء بارد",set:{T:0}},{ar:"هواء بارد في الارتفاع",set:{T:-5}}],
  calc(st){ st.b=0.0012; st.rho=T=>st.r15*(1-st.b*(T-15)); st.m=st.V*st.rho(st.T); st.m15=st.V*st.r15; st.dm=st.m-st.m15; st.dV=st.b*(st.T-15)*100; st.lbk=st.V/3.78541*6; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.02, w=r.w*0.33, y0=r.y+r.h*0.16, h=r.h*0.6, f=clamp(st.V/212,0.1,1), yf=y0+h*(1-f)+Math.sin(st.t*1.5)*1.2; g.fillStyle=mixC(C.panel,C.fuel,0.45); g.fillRect(x0,Math.max(y0,yf),w,y0+h-Math.max(y0,yf)); g.strokeStyle=C.ink; g.lineWidth=1.4; g.strokeRect(x0,y0,w,h);
    ltx(g,nf(st.V,0)+" L",x0+w/2,y0+h-24,{s:12,w:600,m:true}); ltx(g,nf(st.V/3.78541,0)+" gal",x0+w/2,y0+h-9,{s:11,m:true}); const tx=r.x+r.w*0.46; g.strokeStyle=C.ink; g.strokeRect(tx-4,y0+8,8,h*0.7); const lv=clamp((st.T+25)/75,0,1); g.fillStyle=mixC(C.panel,C.power,0.8); g.fillRect(tx-3,y0+8+h*0.7*(1-lv),6,h*0.7*lv); ldot(g,tx,y0+h*0.7+14,8,C.power); ltx(g,nf(st.T,0)+" °C",tx,y0+h+14,{s:11,m:true});
    const bw=r.w*0.14, mx=Math.max(st.m,st.m15)*1.1; [[st.m15,"15 °C","muted",0.68],[st.m,"الآن","fuel",0.92]].forEach(([m,t,c,q])=>{ const hh=h*m/mx, x=r.x+r.w*q-bw/2; g.fillStyle=mixC(C.panel,KC(c,C),0.7); g.fillRect(x,y0+h-hh,bw,hh); g.strokeRect(x,y0+h-hh,bw,hh); ltx(g,nf(m,0)+" kg",x+bw/2,y0+h-hh-10,{s:10,m:true}); ltx(g,t,x+bw/2,y0+h+14,{s:11,rtl:true}); }); },
  plot(st){ return {x:[-20,45],y:[0.64,0.8],xt:[-20,0,20,40],xl:"درجة الحرارة °C",yl:"الكثافة kg/L",curves:[{f:st.rho,c:"fuel"}],dots:[{x:st.T,y:st.rho(st.T),c:"power"}]}; },
  ro(st){ return [["الكثافة الآن",nf(st.rho(st.T),3)+" kg/L"],["وزن الوقود الآن",nf(st.m,1)+" kg ("+nf(st.m*2.20462,0)+" lb)"],["وزنه عند 15 °C",nf(st.m15,1)+" kg"],["بقاعدة 6 أرطال للغالون",nf(st.lbk,0)+" lb"],["الفرق",nf(st.dm,1)+" kg ("+nf(st.dm/st.m15*100,1)+" %)"]]; },
  eq:["ρ(T) = ρ₁₅ [1 − β (T − 15)]","m = V · ρ(T)","β ≈ 0.0012 / °C"],
  note:["معامل التمدد تقريبي. الكثافة 0.719 هي 6 أرطال لكل غالون مكتوبة بالكيلوغرام واللتر.","عدادات السيسنا تقيس مستوى الوقود بعوّامة داخل كل خزان وتعطي غالونات، ولا تقيس الكثافة. الطائرات الكبيرة تقيس الكثافة أيضاً لأن فرق الكتلة عندها كبير.","خزانان ممتلئان ببنزين بارد ثم وقفت الطائرة تحت الشمس: الوقود يتمدد وقد يخرج جزء منه من فتحة التهوية.","قبل الطيران لا تعتمد على العداد وحده: انظر داخل الخزان وقِس المستوى."],
  quiz:[{q:"إذا ملأنا الخزان بنفس الحجم والوقود أسخن، فالكتلة:",o:["تقل","تزيد","لا تتغير"],a:0,why:"الكثافة تقل مع الحرارة."},
        {q:"لماذا نحوّل الغالونات إلى أرطال قبل حساب الوزن والتوازن؟",o:["لأن وزن الوقود هو ما يهم الأداء ومركز الثقل","لأن الغالون يتغير حجمه","لتقليل استهلاك الوقود"],a:0,why:"الحجم وحده لا يعطي الوزن. نضرب الغالونات في 6."}],
  show:{ar:"اعرض خزان الوقود على الطائرة",c7:["fuel_tank"]},
  ref:"الموضوع: خصائص وقود الطائرات (Aviation Fuel Properties)."
});
/* ---- 12 ---- */
/* 26.5 gal usable in each tank, 6 lb per gallon; 10 gal/h: the cruise table (8,000 ft, 2,700 RPM: 10.4); 90 lb: the largest fuel imbalance allowed with the autopilot engaged (NAV III manual, supplement 3, page S3-15); 1.6 m from the centre line to the middle of a tank is an estimate (mass.fuel_y_m) */
LK("asy",{
  ar:"توازن الوقود بين الجناحين", en:"Lateral fuel balance and crossfeed",
  alt:"السيسنا كما يراها من يقف خلفها: خزانان في الجناح العلوي وخطان ينزلان إلى منتقي الوقود ثم إلى المحرك، وخط يبين تغيّر فرق الوقود مع الزمن",
  intro:["في كل جناح من جناحي السيسنا خزان. إذا صار أحدهما أثقل، ينشأ عزم لف نحو الجهة الثقيلة، فتضطر إلى تثبيت الجنيحات بيدك طوال الطريق.",
         "لا توجد في السيسنا تغذية متقاطعة ولا مضخة تنقل الوقود من خزان إلى خزان. عندك منتقٍ بثلاثة أوضاع: LEFT وBOTH وRIGHT. في الطيران المستوي ضعه على الخزان الأثقل، فيشرب المحرك منه وحده وينقص الفرق بمقدار استهلاك المحرك فقط."],
  ctl:[{k:"mL",ar:"وقود الخزان الأيسر",min:0,max:26.5,step:0.5,v:20,f:v=>nf(v,1)+" gal"},{k:"mR",ar:"وقود الخزان الأيمن",min:0,max:26.5,step:0.5,v:13,f:v=>nf(v,1)+" gal"},{k:"sel",ar:"منتقي الوقود",min:0,max:2,step:1,v:0,f:v=>["LEFT","BOTH","RIGHT"][v]},{k:"rt",ar:"استهلاك المحرك",min:6,max:12,step:0.1,v:10,f:v=>nf(v,1)+" gal/h"},{k:"ya",ar:"ذراع مركز الخزان",min:1,max:2.5,step:0.1,v:1.6,f:v=>nf(v,1)+" m"},{k:"lim",ar:"الحد المسموح للفرق",min:30,max:120,step:5,v:90,f:v=>nf(v,0)+" lb"}],
  pre:[{ar:"الأيسر أثقل، المنتقي LEFT",set:{mL:20,mR:13,sel:0}},{ar:"المنتقي على الخزان الخطأ",set:{mL:20,mR:13,sel:2}},{ar:"نسيته على الأيمن طويلاً",set:{mL:26,mR:10,sel:0}}],
  calc(st){ const V=st.mL-st.mR, hv=V>0?0:V<0?2:1, w=[st.mL,st.mL+st.mR,st.mR][st.sel]; st.dg=V; st.dm=V*6; st.ad=Math.abs(st.dm); st.M=st.dm/2.20462*G0*st.ya; st.cg=st.dm/2.20462*st.ya/LCS.mtow; st.good=hv!==1&&st.sel===hv; st.bad=hv!==1&&st.sel===2-hv; st.tb=Math.abs(V)/st.rt*60; st.dry=w/st.rt*60; st.over=st.ad>st.lim;
    st.fm=t=>{ const q=Math.min(t,st.dry)/60*st.rt; return Math.abs(V-(st.sel===0?q:st.sel===2?-q:0))*6; }; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, yw=r.y+r.h*0.13, hw=r.h*0.21, ws=r.w*0.5, sy=r.y+r.h*0.55, roll=clamp(-st.dm/160,-1,1)*0.05, pipe=C.fuel, off=mixC(C.panel,C.fuel,0.35); g.save(); g.translate(cx,yw+hw); g.rotate(roll); g.translate(-cx,-yw-hw);
    g.strokeStyle=C.ink; g.lineWidth=1.3; g.fillStyle=mixC(C.panel,C.struct,0.28); g.beginPath(); g.moveTo(cx-r.w*0.17,yw+hw); g.lineTo(cx+r.w*0.17,yw+hw); g.lineTo(cx+r.w*0.2,yw+hw+r.h*0.2); g.quadraticCurveTo(cx+r.w*0.17,yw+hw+r.h*0.46,cx,yw+hw+r.h*0.46); g.quadraticCurveTo(cx-r.w*0.17,yw+hw+r.h*0.46,cx-r.w*0.2,yw+hw+r.h*0.2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle=mixC(C.panel,C.struct,0.2); g.fillRect(cx-ws,yw,2*ws,hw); g.strokeRect(cx-ws,yw,2*ws,hw);
    [-1,1].forEach(q=>{ const v=q<0?st.mL:st.mR, f=clamp(v/26.5,0,1), tw=ws*0.8, tx=q<0?cx-ws*0.94:cx+ws*0.14, act=st.sel===1||st.sel===(q<0?0:2), xm=q<0?cx-ws*0.24:cx+ws*0.24; g.fillStyle=mixC(C.panel,C.fuel,0.16); g.fillRect(tx,yw+4,tw,hw-8); g.fillStyle=mixC(C.panel,C.fuel,0.75); g.fillRect(tx,yw+4+(hw-8)*(1-f),tw,(hw-8)*f); g.strokeRect(tx,yw+4,tw,hw-8); ltx(g,nf(v,1)+" gal",tx+tw/2,yw+hw/2,{s:11,w:600,m:true}); ltx(g,q<0?"الأيسر":"الأيمن",tx+tw/2,yw-10,{s:10,c:C.muted,rtl:true});
      lline(g,[[xm,yw+hw-4],[xm,sy],[cx,sy]],act?pipe:off,act?4:2.5); if(act&&v>0){ const La=sy-yw-hw+4, Lb=Math.abs(cx-xm); for(let i=0;i<4;i++){ const d=((st.t*0.45+i/4)%1)*(La+Lb); ldot(g,d<La?xm:xm-q*(d-La),d<La?yw+hw-4+d:sy,2,C.ink); } } });
    const pe=st.dry>0?pipe:off; lline(g,[[cx,sy],[cx,r.y+r.h*0.73]],pe,4); larrow(g,cx,r.y+r.h*0.72,cx,r.y+r.h*0.775,pe,3,7); g.fillStyle=mixC(C.panel,C.struct,0.75); g.beginPath(); g.arc(cx,sy,13,0,Math.PI*2); g.fill(); g.stroke(); const a=[Math.PI,-Math.PI/2,0][st.sel]; lline(g,[[cx-Math.cos(a)*7,sy-Math.sin(a)*7],[cx+Math.cos(a)*11,sy+Math.sin(a)*11]],C.power,3); g.restore();
    ltx(g,["LEFT","BOTH","RIGHT"][st.sel],cx+r.w*0.22,sy+1,{s:11,w:600,m:true,a:"left",c:C.power}); ltx(g,"إلى المحرك",cx+r.w*0.22,r.y+r.h*0.72,{s:10,a:"left",c:C.muted});
    ltx(g,st.dry===0?"الخزان المختار فارغ":st.over?"الفرق أكبر من الحد":st.bad?"الفرق يكبر: بدّل المنتقي":st.good?"الفرق ينقص":st.sel===1?"الفرق يبقى كما هو":"الخزانان متساويان",cx,r.y+r.h*0.93,{s:12,w:600,rtl:true,c:st.dry===0||st.over||st.bad?C.power:C.ink}); },
  plot(st){ const T=clamp(Math.ceil(Math.max(30,st.good?st.tb*1.5:60)/30)*30,30,150); return {x:[0,T],xt:{30:[0,10,20,30],60:[0,20,40,60],90:[0,30,60,90],120:[0,40,80],150:[0,50,100]}[T],y:[0,Math.max(st.ad*1.1,st.fm(T)*1.1,st.lim*1.15)],xl:"الزمن min",yl:"فرق الوقود lb",curves:[{f:st.fm,c:"fuel"}],hl:[{y:st.lim,c:"power",t:"الحد"}],dots:[{x:0,y:st.ad,c:"power"}].concat(st.good&&st.tb<T?[{x:st.tb,y:0,c:"hyd"}]:[])}; },
  ro(st){ return [["الفرق بين الخزانين",nf(Math.abs(st.dg),1)+" gal = "+nf(st.ad,0)+" lb"],["عزم اللف الإضافي",nf(Math.abs(st.M),0)+" N·m"],["انحراف مركز الثقل",nf(Math.abs(st.cg)*100,1)+" cm"],["زمن التساوي",st.good?nf(st.tb,0)+" min":st.dg===0?"متساويان":"لا يتساويان"],["الوقود يكفي هذا الوضع",nf(st.dry,0)+" min"],["الحالة",st.dry===0?"الخزان المختار فارغ":st.over?"أكبر من الحد":"مقبول"]]; },
  eq:["ΔW = 6 · (V_L − V_R)","M = Δm · g · y","t = ΔV / استهلاك المحرك"],
  note:["في الدليل: LEFT وRIGHT للطيران المستوي فقط. ضع المنتقي على BOTH للإقلاع والصعود والهبوط، وفي الانزلاق الجانبي الطويل.","الحد 90 رطلاً في الدليل يخص الطيران والطيار الآلي يعمل: لا تشغّله والفرق أكبر منه. ذراع الخزان 1.6 م تقدير.","حتى على BOTH قد لا ينقص الخزانان بالتساوي. لا تعتمد على الساعة وحدها: راقب العدادين.","إذا تركت المنتقي على خزان واحد حتى يفرغ توقف المحرك وفي الخزان الثاني وقود. بدّل قبل ذلك بوقت كافٍ.","الطائرات الكبيرة فيها تغذية متقاطعة أو نقل بين الخزانات. إذا نقلت الوقود من خزان إلى آخر ينقص الفرق بضعف المعدل، لأن ما يخرج من جهة يدخل الأخرى."],
  quiz:[{q:"الخزان الأيسر أثقل بـ5 غالونات، والمنتقي على LEFT، والمحرك يستهلك 10 غالونات في الساعة. متى يتساوى الخزانان؟",o:["بعد 30 دقيقة","بعد 15 دقيقة","بعد 60 دقيقة"],a:0,why:"5 ÷ 10 = نصف ساعة. المحرك يحرق من الخزان الأيسر فقط، ولا يدخل الأيمن شيء."},
        {q:"ما أثر الفرق الكبير على الطيران؟",o:["عزم لف تعوّضه الجنيحات","تغيّر في الرفع فقط","لا أثر"],a:0,why:"يميل الجناح الأثقل ويحتاج تعويضاً."}],
  show:{ar:"اعرض منتقي الوقود على الطائرة",c7:["fuel_selector_valve","fuel_tank"]},
  ref:"الموضوع: نظام الوقود وإدارة التوازن (Fuel Management)."
});
/* ---- 13 ---- */
/* vapour pressure of avgas, an estimate: 43 kPa at 37.8 °C (the avgas standard allows 38 to 49) and about 30 kJ/mol of heat of vaporisation: pv = 43 exp[3600 (1/310.95 − 1/T)]. The pump pressures, the loss of 3 kPa and the pressure the pump needs are example values */
const ayPv=T=>43*Math.exp(3600*(1/310.95-1/(T+273.15)));
LK("asy",{
  ar:"ضغط بخار الوقود والتجويف", en:"Vapour pressure, NPSH and boost pumps",
  alt:"خزان جناح ينزل منه الوقود إلى المضخة الإضافية ثم إلى مضخة المحرك، ومنحنى الضغط الفائض فوق ضغط البخار مع الارتفاع مقابل الحد المطلوب",
  intro:["البنزين يتبخر بسهولة. إذا هبط الضغط عند مدخل مضخة المحرك إلى ضغط بخار الوقود يغلي الوقود داخل الخط وتتكون فقاعات. المضخة تضخ بخاراً بدل السائل فيضطرب التدفق. هذا هو التجويف (cavitation)، ويسمى في خطوط الوقود «انغلاق البخار». الضغط الفائض فوق ضغط البخار اسمه NPSH.",
         "NPSH المتاح = ضغط الخزان + ضغط عمود الوقود + ضغط المضخة الإضافية − الفقد − ضغط البخار. كلما صعدت قل ضغط الجو في الخزان، وكلما سخن الخط قرب المحرك زاد ضغط البخار. لهذا في السيسنا مضخة إضافية كهربائية تحت الأرضية، تشغّلها أنت من مفتاح FUEL PUMP."],
  ctl:[{k:"h",ar:"الارتفاع الضغطي",min:0,max:14000,step:500,v:3000,f:v=>nf(v,0)+" ft"},{k:"T",ar:"حرارة الوقود في الخط",min:-10,max:65,step:1,v:30,f:v=>nf(v,0)+" °C"},{k:"hd",ar:"عمود الوقود فوق المضخة",min:0,max:1,step:0.1,v:0.5,f:v=>nf(v,1)+" m"},{k:"pb",ar:"ضغط المضخة الإضافية",min:0,max:60,step:5,v:30,f:v=>nf(v,0)+" kPa"},{k:"nr",ar:"NPSH المطلوب",min:5,max:40,step:1,v:15,f:v=>nf(v,0)+" kPa"}],
  tog:[{k:"on",ar:"المضخة الإضافية تعمل",v:false}],
  pre:[{ar:"يوم معتدل",set:{T:30,h:3000,on:false}},{ar:"خط ساخن والمضخة مطفأة",set:{T:55,h:6000,on:false}},{ar:"خط ساخن والمضخة تعمل",set:{T:55,h:6000,on:true}}],
  calc(st){ st.npsh=(h,T)=>isa(h*0.3048).p/1000+719*G0*st.hd/1000+(st.on?st.pb:0)-3-ayPv(T); st.na=st.npsh(st.h,st.T); st.pv=ayPv(st.T); st.pa=isa(st.h*0.3048).p/1000; st.ok=st.na>=st.nr; st.mar=st.na-st.nr; },
  scene(g,r,st,C){ const xa=r.x+r.w*0.2, x2=r.x+r.w*0.8, y0=r.y+r.h*0.32, y1=r.y+r.h*0.6; g.strokeStyle=C.ink; g.lineWidth=1.3; g.fillStyle=mixC(C.panel,C.fuel,0.15); g.fillRect(r.x+r.w*0.02,r.y+r.h*0.14,r.w*0.4,y0-r.y-r.h*0.14); g.fillStyle=mixC(C.panel,C.fuel,0.55); g.fillRect(r.x+r.w*0.02,r.y+r.h*0.18,r.w*0.4,y0-r.y-r.h*0.18); g.strokeRect(r.x+r.w*0.02,r.y+r.h*0.14,r.w*0.4,y0-r.y-r.h*0.14); ltx(g,"خزان الجناح",r.x+r.w*0.22,r.y+r.h*0.25,{s:10,w:600,rtl:true});
    lline(g,[[xa,y0],[xa,y1],[x2,y1]],mixC(C.panel,C.fuel,0.85),6); const La=y1-y0, Lt=La+x2-xa; for(let i=0;i<9;i++){ const d=((st.t*0.3+i/9)%1)*Lt; ldot(g,d<La?xa:xa+d-La,d<La?y0+d:y1,1.8,C.ink,0.8); }
    [[r.x+r.w*0.38,st.on?C.hyd:C.muted,14,"المضخة الإضافية"],[x2,C.struct,17,"مضخة المحرك"]].forEach(([x,c,q,t],i)=>{ g.fillStyle=mixC(C.panel,c,0.7); g.beginPath(); g.arc(x,y1,q,0,Math.PI*2); g.fill(); g.strokeStyle=C.ink; g.stroke(); const a=i||st.on?st.t*4:0.6; lline(g,[[x-Math.cos(a)*q*0.6,y1-Math.sin(a)*q*0.6],[x+Math.cos(a)*q*0.6,y1+Math.sin(a)*q*0.6]],C.ink,2); ltx(g,t,x,y1+q+12,{s:10,rtl:true}); });
    if(!st.ok) for(let i=0;i<9;i++){ const f=(st.t*0.7+i*0.37)%1; ldot(g,x2-14-((i*17)%34),y1+3-f*26,2+(i%3),C.ink,0.75*(1-f)); }
    ltx(g,st.ok?"لا تجويف":"فقاعات بخار",r.x+r.w*0.74,r.y+r.h*0.2,{s:12,w:600,rtl:true,c:st.ok?C.hyd:C.power}); kBar(g,r.x+r.w*0.06,r.y+r.h*0.92,r.w*0.88,10,st.na/80,st.ok?"hyd":"power",C,"NPSH المتاح "+nf(Math.max(0,st.na),0)+" kPa مقابل "+nf(st.nr,0)); },
  plot(st){ return {x:[0,14000],y:[-40,120],xt:[0,5000,10000],xl:"الارتفاع ft",yl:"NPSH kPa",curves:[{f:h=>st.npsh(h,st.T),c:"fuel"}],hl:[{y:st.nr,c:"power",t:"المطلوب"}],dots:[{x:st.h,y:Math.max(-40,st.na),c:st.ok?"hyd":"power"}]}; },
  ro(st){ return [["ضغط الجو",nf(st.pa,1)+" kPa"],["ضغط بخار الوقود",nf(st.pv,1)+" kPa"],["NPSH المتاح",nf(st.na,1)+" kPa"],["الهامش",nf(st.mar,1)+" kPa"],["الحالة",st.ok?"آمن":"خطر بخار في الخط"]]; },
  eq:["NPSH_متاح = p_خزان + ρ g h + Δp_مضخة − Δp_فقد − p_بخار","التجويف عندما NPSH_متاح < NPSH_مطلوب"],
  note:["ضغط البخار تقريبي من مواصفة بنزين الطائرات، وضغط المضخة والفقد والحد المطلوب أرقام مثال. الدرس يوضح الاتجاه فقط.","متى يحدث؟ في الدليل: أقرب ما يكون على الأرض في الجو الحار بعد تاكسي طويل، وفي الارتفاع الأعلى من المعتاد. العلامة: مؤشر تدفق الوقود يتذبذب أكثر من 1 غالون في الساعة.","إجراء الدليل يبدأ بتشغيل FUEL PUMP ثم ضبط الخليط حتى يهدأ المحرك. اقرأه كاملاً من قائمة طائرتك.","المضخة الإضافية تُستعمل أيضاً لتحضير المحرك قبل التشغيل، وإذا تعطلت مضخة المحرك. في الإقلاع والهبوط العاديين تبقى مطفأة."],
  quiz:[{q:"ماذا يحدث لـNPSH المتاح مع صعود الطائرة؟",o:["يقل لأن ضغط الجو ينخفض","يزداد","لا يتغير"],a:0,why:"ضغط الخزان يتبع ضغط الجو."},
        {q:"ما فائدة المضخة الإضافية حين يظهر بخار في الخط؟",o:["رفع ضغط مدخل مضخة المحرك فوق ضغط البخار","تبريد الوقود","قياس الكمية"],a:0,why:"تزيد NPSH المتاح."}],
  show:{ar:"اعرض مضخة الوقود الإضافية على الطائرة",c7:["aux_fuel_pump","engine_fuel_pump"]},
  ref:"الموضوع: ارتفاع الشفط الإيجابي الصافي NPSH (Net Positive Suction Head)."
});
/* ---- 14 ---- */
LK("asy",{
  ar:"حرارة الوقود في الرحلة ونقطة التجمد", en:"Fuel temperature in cruise and freezing",
  alt:"مقطع في خزان جناح بوقود يبرد تدريجياً، ومنحنى حرارة الوقود مع الزمن يقترب من حرارة الهواء الخارجي مقابل نقطة التجمد",
  intro:["في الرحلة الطويلة على ارتفاع عالٍ تبلغ الحرارة الخارجية نحو −55 °C، وتبرد الأجنحة والوقود بالتدريج. لكن كتلة الوقود الكبيرة تتغير حرارتها ببطء: dT/dt = (T_هدف − T)/τ، فيها زمن ثابت τ قد يبلغ عدة ساعات.",
         "إن اقتربت حرارة الوقود من نقطة التجمد (نحو −47 °C لوقود Jet A-1 و−40 °C لـJet A) يتكوّن بلّور شمعي يسدّ المرشحات. الحل بإنزال الارتفاع أو رفع السرعة (فترتفع الحرارة الكلية TAT) أو الاتجاه لمنطقة أدفأ."],
  ctl:[{k:"T0",ar:"حرارة الوقود عند الإقلاع",min:0,max:35,step:1,v:15,f:v=>nf(v,0)+" °C"},{k:"Tt",ar:"الحرارة المستهدفة (TAT قريب)",min:-60,max:-10,step:1,v:-32,f:v=>nf(v,0)+" °C"},{k:"tau",ar:"الزمن الثابت للخزان",min:1,max:8,step:0.1,v:3.5,f:v=>nf(v,1)+" h"},{k:"fp",ar:"نقطة التجمد",min:-50,max:-35,step:1,v:-47,f:v=>nf(v,0)+" °C"},{k:"hr",ar:"مدة الرحلة",min:1,max:16,step:0.5,v:10,f:v=>nf(v,1)+" h"}],
  pre:[{ar:"رحلة قطبية باردة",set:{Tt:-50,hr:12}},{ar:"رحلة استوائية",set:{Tt:-20,hr:8}}],
  calc(st){ st.Tf=t=>st.Tt+(st.T0-st.Tt)*Math.exp(-t/st.tau); st.Te=st.Tf(st.hr); st.mar=st.Te-st.fp; st.tc=st.Tt<st.fp+3?st.tau*Math.log((st.T0-st.Tt)/(st.fp+3-st.Tt)):Infinity; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, y0=r.y+r.h*0.22, w=r.w*0.7, h=r.h*0.4, ph=(st.t*0.12)%1, T=st.Tf(ph*st.hr), f=clamp((T-st.fp)/(40-st.fp),0,1);
    g.fillStyle=mixC(C.panel,C.fuel,0.35); g.beginPath(); g.moveTo(cx-w/2,y0+h*0.2); g.lineTo(cx+w/2,y0); g.lineTo(cx+w/2,y0+h); g.lineTo(cx-w/2,y0+h*0.9); g.closePath(); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.4; g.stroke();
    g.fillStyle=mixC(C.panel,C.hyd,0.2+0.5*(1-f)); g.globalAlpha=0.6; g.fillRect(cx-w/2+3,y0+h*0.5,w-6,h*0.45); g.globalAlpha=1;
    for(let i=0;i<10;i++){ const x=cx-w/2+((i*53+st.t*20)%w), y=y0-14-(i%3)*10; ltx(g,"❄",x,y,{s:11,c:C.hyd,al:0.7}); }
    ltx(g,"بعد "+nf(ph*st.hr,1)+" h : "+nf(T,1)+" °C",cx,y0+h+28,{s:13,w:600,rtl:true,c:T<st.fp+3?C.power:C.ink}); kBar(g,cx-w/2,r.y+r.h*0.84,w,10,f,T<st.fp+3?"power":"hyd",C,"الهامش فوق التجمد "+nf(Math.max(0,T-st.fp),1)+" °C"); },
  plot(st){ return {x:[0,st.hr],y:[-60,40],xl:"الزمن h",yl:"°C",curves:[{f:st.Tf,c:"fuel"}],hl:[{y:st.fp,c:"power",t:"التجمد"},{y:st.Tt,c:"muted",t:"الهدف"}],dots:[{x:st.hr,y:st.Te,c:"power"}]}; },
  ro(st){ return [["حرارة الوقود في النهاية",nf(st.Te,1)+" °C"],["الهامش فوق التجمد",nf(st.mar,1)+" °C"],["الوصول إلى هامش 3 °C",isFinite(st.tc)?"بعد "+nf(st.tc,1)+" h":"لا يصل"],["الحالة",st.mar<3?"قريب من التجمد: يلزم إجراء":"آمن"]]; },
  eq:["dT/dt = (T_هدف − T) / τ","T(t) = T_هدف + (T₀ − T_هدف) e^(−t/τ)"],
  note:["النموذج يفترض هدفاً ثابتاً، بينما تتغير الحرارة الكلية مع الارتفاع والسرعة والمنطقة.","الطواقم تراقب حرارة الوقود في الخزانات وتقرر تغيير الارتفاع قبل الوصول إلى الحد."],
  quiz:[{q:"أي خزان يبرد أبطأ؟",o:["الأكبر كتلة (τ أكبر)","الأصغر","كلاهما سواء"],a:0,why:"τ يزيد مع الكتلة."},
        {q:"ما أحد حلول اقتراب الوقود من التجمد؟",o:["إنزال الارتفاع إلى هواء أدفأ","رفع الارتفاع","إطفاء المضخات"],a:0,why:"الهواء الأدفأ يرفع حرارة الهدف."}],
  show:{ar:"اعرض خزانات الوقود",fn:()=>lrnSel("fuel")},
  ref:"الموضوع: إدارة حرارة الوقود في الرحلات الطويلة (Fuel Temperature Management)."
});
/* ---- 15 ---- */
/* 1 V continuous and 2 V intermittent: the drop allowed on a 28 V system in FAA AC 43.13-1B, table 11-6 (page 11-21). 10 A: the flap breaker (cb.flaps). The lengths, the sections and the other currents are example values */
LK("asy",{
  ar:"قانون أوم وهبوط الجهد في الأسلاك", en:"Ohm's law and wire voltage drop",
  alt:"سلك طويل يغذي حملاً من منبع 28 فولت مع تدرّج جهد، ومنحنى هبوط الجهد مع مساحة مقطع السلك",
  intro:["السلك النحاسي له مقاومة R = ρ·L/A. إذا مرّ فيه تيار I ضاع عبره جهد V = I·R وتحوّل جزء من القدرة I²R إلى حرارة. السيسنا تعمل على 28 فولت، فضياع فولت واحد محسوس في ضوء بعيد في طرف الجناح أو في محرك القلابات.",
         "لخفض الهبوط نكبّر مقطع السلك أو نقصّر طوله، لكن السلك الأكبر أثقل. مرجع الصيانة العام AC 43.13-1B يسمح على نظام 28 فولت بهبوط 1 فولت لحمل يعمل باستمرار و2 فولت لحمل يعمل لحظات. والطائرات الكبيرة ترفع الجهد إلى 115 فولت متناوب ليقل التيار للقدرة نفسها."],
  ctl:[{k:"I",ar:"التيار",min:1,max:60,step:1,v:10,f:v=>nf(v,0)+" A"},{k:"L",ar:"طول السلك",min:1,max:10,step:0.5,v:5,f:v=>nf(v,1)+" m"},{k:"A",ar:"مساحة المقطع",min:1,max:10,step:0.1,v:1.5,f:v=>nf(v,1)+" mm²"},{k:"Vs",ar:"جهد المنبع",min:24,max:29,step:0.5,v:28,f:v=>nf(v,1)+" V"}],
  tog:[{k:"ret",ar:"رجوع بسلك (ذهاب وإياب)",v:false}],
  pre:[{ar:"محرك القلابات (10 A)",set:{I:10,L:5,A:1.5}},{ar:"ضوء في طرف الجناح",set:{I:5,L:8,A:1}},{ar:"سلك أرفع من اللازم",set:{I:20,L:8,A:1}}],
  calc(st){ st.rho=1.72e-8; st.vdf=A=>st.I*st.rho*st.L*(st.ret?2:1)/(A*1e-6); st.R=st.rho*st.L*(st.ret?2:1)/(st.A*1e-6); st.vd=st.I*st.R; st.pl=st.I*st.I*st.R; st.pct=st.vd/st.Vs*100; st.vl=Math.max(0,st.Vs-st.vd); st.cd=st.I/st.A; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.03, x1=r.x+r.w*0.94, bw=r.w*0.2, y=r.y+r.h*0.32, hh=clamp(st.A*1.4,3,22), f=clamp(st.vd/st.Vs,0,1), col=st.vd>2?C.power:st.vd>1?C.fuel:C.hyd;
    for(let i=0;i<30;i++){ const f0=i/30; g.fillStyle=mixC(C.panel,C.power,0.85-0.7*f*f0); g.fillRect(x0+bw+(x1-x0-2*bw)*f0,y-hh/2,(x1-x0-2*bw)/30+1,hh); }
    for(let i=0;i<9;i++){ const fx=(st.t*0.18*Math.min(3,0.4+st.I/15)+i/9)%1; ldot(g,x0+bw+(x1-x0-2*bw)*fx,y+(i%3-1)*hh*0.25,1.8,C.ink,0.85); }
    kBox(g,x0,y-24,bw,48,mixC(C.panel,C.power,0.5),C,nf(st.Vs,0)+" V",{s:11}); kBox(g,x1-bw,y-24,bw,48,mixC(C.panel,C.fuel,0.2+0.5*(st.vl/st.Vs)),C,"حمل",{s:11});
    const yr=y+42; if(st.ret) lline(g,[[x1-bw/2,y+24],[x1-bw/2,yr],[x0+bw/2,yr],[x0+bw/2,y+24]],C.muted,3); else { lline(g,[[x0+bw/2,y+24],[x0+bw/2,yr]],C.muted,2); lline(g,[[x1-bw/2,y+24],[x1-bw/2,yr]],C.muted,2); g.fillStyle=mixC(C.panel,C.struct,0.6); g.fillRect(x0,yr,x1-x0,9); g.strokeStyle=C.ink; g.lineWidth=1; g.strokeRect(x0,yr,x1-x0,9); }
    ltx(g,st.ret?"سلك الرجوع":"الرجوع عبر الهيكل المعدني",(x0+x1)/2,yr+20,{s:10,rtl:true,c:C.muted});
    ltx(g,"V عند الحمل = "+nf(st.vl,2)+" V",(x0+x1)/2,r.y+r.h*0.7,{s:12,w:600,rtl:true,c:col}); kBar(g,x0,r.y+r.h*0.9,x1-x0,10,st.pct/10,st.vd>2?"power":st.vd>1?"fuel":"hyd",C,"هبوط "+nf(st.vd,2)+" V، أي "+nf(st.pct,1)+" %"); },
  plot(st){ return {x:[1,10],y:[0.01,60],log:true,xl:"مساحة المقطع mm²",yl:"هبوط الجهد V",curves:[{f:st.vdf,c:"power"}],hband:[{y0:0.01,y1:1,c:"hyd",a:0.14}],hl:[{y:1,c:"hyd",t:"1 V"}],dots:[{x:st.A,y:Math.max(0.011,st.vd),c:"power"}]}; },
  ro(st){ return [["مقاومة السلك",nf(st.R*1000,1)+" mΩ"],["هبوط الجهد",nf(st.vd,2)+" V"],["القدرة الضائعة",nf(st.pl,1)+" W"],["كثافة التيار",nf(st.cd,1)+" A/mm²"],["الجهد عند الحمل",nf(st.vl,2)+" V"],["مقابل المرجع",st.vd>2?"أكبر من 2 V":st.vd>1?"لحمل يعمل لحظات فقط":"مقبول لحمل مستمر"]]; },
  eq:["R = ρ L / A   ،   ρ_نحاس ≈ 1.72×10⁻⁸ Ω·m","V = I R","P_ضائعة = I² R"],
  note:["جسم السيسنا معدني، فيُستعمل مسار رجوع للتيار: سلك واحد يذهب إلى الحمل ويعود التيار عبر الهيكل. في الهياكل المركّبة يلزم سلك رجوع، فيتضاعف الطول الفعال.","قاطع القلابات في السيسنا 10 أمبير. أما أطوال الأسلاك ومقاطعها هنا فأرقام مثال، والمقاس الحقيقي من مخططات الأسلاك في دليل الصيانة.","وصلة متأكسدة أو رخوة تضيف مقاومة مثل سلك رفيع: الضوء يضعف والوصلة تسخن. إذا قفز القاطع فالتيار زاد، وهذه مشكلة ثانية غير هبوط الجهد."],
  quiz:[{q:"إذا ضاعفنا مقطع السلك، يصبح هبوط الجهد:",o:["النصف","الضعف","لا يتغير"],a:0,why:"R تتناسب عكسياً مع المساحة."},
        {q:"إذا تضاعف التيار، فالقدرة الضائعة في السلك:",o:["تتضاعف أربع مرات","تتضاعف","تبقى"],a:0,why:"P = I² R."}],
  show:{ar:"اعرض صندوق توزيع الكهرباء على الطائرة",c7:["power_distribution_jbox"]},
  ref:"الموضوع: أسلاك الطائرات وهبوط الجهد (Aircraft Wiring)."
});
/* ---- 16 ---- */
LK("asy",{
  ar:"التيار المتناوب ثلاثي الطور 115/200 فولت", en:"Three-phase 400 Hz AC power",
  alt:"مخطط متجهات دوّارة لثلاثة أطوار بينها 120 درجة، وموجات الجهد الثلاث مع الزمن",
  intro:["المولّد الكبير في الطائرة ينتج ثلاث موجات جهد متماثلة تتأخر كل واحدة عن سابقتها 120°. مجموع التيارات في الحمل المتزن يساوي صفراً، فلا يلزم سلك رجوع ثقيل. ويُستخدم تردد 400 Hz لأن الآلات الكهربائية والمحوّلات تصبح أخف وزناً مع التردد الأعلى.",
         "الجهد بين الطور والحياد 115 V يعني جهداً بين طورين = √3 × 115 ≈ 200 V. القدرة الفعلية للحمل المتزن P = 3·V_ph·I·cos φ. والقيمة العظمى للموجة V_ph·√2 أعلى من القيمة الفعالة."],
  ctl:[{k:"Vp",ar:"جهد الطور الفعال",min:100,max:130,step:1,v:115,f:v=>nf(v,0)+" V"},{k:"f",ar:"التردد",min:300,max:800,step:10,v:400,f:v=>nf(v,0)+" Hz"},{k:"I",ar:"تيار كل طور",min:10,max:100,step:1,v:40,f:v=>nf(v,0)+" A"},{k:"pf",ar:"معامل القدرة",min:0.6,max:1,step:0.01,v:0.85,f:v=>nf(v,2)}],
  tog:[{k:"ll",ar:"إظهار الجهد بين طورين",v:true}],
  calc(st){ st.pk=st.Vp*Math.SQRT2; st.VL=st.Vp*Math.sqrt(3); st.P=3*st.Vp*st.I*st.pf; st.S=3*st.Vp*st.I; st.T=1000/st.f; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.5, cy=r.y+r.h*0.5, R=Math.min(r.w,r.h)*0.36, w=st.t*2.4, cols=[C.power,C.fuel,C.hyd];
    g.strokeStyle=C.line; g.lineWidth=1; g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.stroke(); lline(g,[[cx-R-6,cy],[cx+R+6,cy]],C.line,1); lline(g,[[cx,cy-R-6],[cx,cy+R+6]],C.line,1);
    [0,1,2].forEach(i=>{ const a=-w-i*2*Math.PI/3; larrow(g,cx,cy,cx+Math.cos(a)*R,cy+Math.sin(a)*R,cols[i],2.6,9); ltx(g,["A","B","C"][i],cx+Math.cos(a)*(R+14),cy+Math.sin(a)*(R+14),{s:12,w:700,c:cols[i],m:true}); });
    if(st.ll){ const a0=-w, a1=-w-2*Math.PI/3; lline(g,[[cx+Math.cos(a0)*R,cy+Math.sin(a0)*R],[cx+Math.cos(a1)*R,cy+Math.sin(a1)*R]],C.muted,1.4,[4,3]); }
    ltx(g,nf(st.Vp,0)+" V طور  ·  "+nf(st.VL,0)+" V بين طورين",cx,r.y+r.h*0.06,{s:12,w:600,rtl:true}); ltx(g,"P = "+nf(st.P/1000,1)+" kW",cx,r.y+r.h*0.95,{s:13,w:600,m:true}); },
  plot(st){ const T=2*st.T; const cv=[0,1,2].map(i=>({f:t=>st.pk*Math.sin(2*Math.PI*t/st.T-i*2*Math.PI/3),c:["power","fuel","hyd"][i],n:200,w:1.8})); if(st.ll) cv.push({f:t=>st.pk*Math.sqrt(3)*Math.sin(2*Math.PI*t/st.T+Math.PI/6),c:"muted",dash:[4,3],n:200,w:1.2}); return {x:[0,T],y:[-230,230],xl:"الزمن ms",yl:"الجهد V",curves:cv,hl:[{y:st.pk,c:"muted",t:"الذروة"}]}; },
  ro(st){ return [["القيمة العظمى للطور",nf(st.pk,0)+" V"],["الجهد بين طورين",nf(st.VL,0)+" V"],["القدرة الفعلية",nf(st.P/1000,2)+" kW"],["القدرة الظاهرية",nf(st.S/1000,2)+" kVA"],["زمن الدورة",nf(st.T,2)+" ms"]]; },
  eq:["v_ph(t) = V_p √2 sin(2π f t − k·120°)","V_LL = √3 · V_ph","P = 3 V_ph I cos φ"],
  note:["الحمل المتزن مفترض: تيارات الأطوار الثلاثة متساوية، ولذلك ينعدم تيار الحياد.","الأجهزة الكهربائية تعتمد على القيم الفعالة (RMS)، لا العظمى."],
  quiz:[{q:"إذا كان جهد الطور 115 V، فالجهد بين طورين تقريباً:",o:["200 V","115 V","230 V"],a:0,why:"√3 × 115 ≈ 199 V."},
        {q:"لماذا يستخدم 400 Hz في الطائرات؟",o:["لتخفيف وزن المحولات والمولدات","لأنه أرخص","لا فرق"],a:0,why:"الأحمال المغناطيسية تصغر كلما زاد التردد."}],
  show:{ar:"اعرض مولّد المحرك",fn:()=>lrnSel("eng_generator")},
  ref:"الموضوع: أنظمة التيار المتناوب في الطائرات (AC Power Generation)."
});
/* ---- 17 ---- */
LK("asy",{
  ar:"تردد المولّد: السرعة الثابتة أم التردد المتغير", en:"Generator frequency: constant speed drive versus variable frequency",
  alt:"صندوق تروس يدير مولداً، ومنحنى تردد الخرج مع سرعة المحرك للنظامين: سرعة ثابتة وتردد متغير",
  intro:["تردد الخرج لمولد متزامن f = p·N/120 حيث p عدد الأقطاب وN دوران العمود. لو دار المولد بسرعة المحرك المتغيرة لتغيّر التردد، لذلك تضع بعض الطائرات صندوقاً هيدروميكانيكياً يثبّت السرعة (CSD/IDG) لينتج 400 Hz دائماً.",
         "في طائرات أحدث حذف المصممون الصندوق فبقي التردد متغيراً (VFG)، وصار الحمل الإلكتروني يحوّل الكهرباء بعدها. يوفّر ذلك وزناً وصيانة، لكنه يتطلب أجهزة تقبل تردداً من نحو 360 إلى 800 Hz."],
  ctl:[{k:"N",ar:"دوران صندوق تروس المحرك",min:3000,max:7000,step:100,v:5000,f:v=>nf(v,0)+" rpm"},{k:"p",ar:"عدد الأقطاب",min:2,max:8,step:2,v:4,f:v=>nf(v,0)},{k:"kg",ar:"نسبة التروس إلى المولد",min:1,max:4,step:0.1,v:2.4,f:v=>nf(v,1)}],
  tog:[{k:"csd",ar:"سرعة ثابتة (IDG)",v:true}],
  calc(st){ st.Ng=st.csd?(12000*4/st.p):st.N*st.kg; st.fo=st.p*st.Ng/120; st.fv=n=>st.p*n*st.kg/120; st.fc=st.p*(12000*4/st.p)/120; st.inb=st.fo>=360&&st.fo<=800; },
  scene(g,r,st,C){ const cx=r.x+r.w*0.28, cy=r.y+r.h*0.44, R=Math.min(r.w*0.18,r.h*0.26), a=st.t*st.Ng/900;
    g.fillStyle=mixC(C.panel,C.struct,0.5); g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.fill(); g.strokeStyle=C.ink; g.lineWidth=1.4; g.stroke();
    for(let i=0;i<st.p;i++){ const an=a+i*2*Math.PI/st.p; g.fillStyle=i%2?C.power:C.hyd; g.beginPath(); g.arc(cx,cy,R*0.85,an,an+Math.PI/st.p*0.8); g.arc(cx,cy,R*0.45,an+Math.PI/st.p*0.8,an,true); g.closePath(); g.fill(); }
    ltx(g,"مولّد "+nf(st.Ng,0)+" rpm",cx,cy+R+16,{s:11,rtl:true}); const gx=r.x+r.w*0.56, gw=r.w*0.34; g.fillStyle=mixC(C.panel,C.struct,0.35); g.fillRect(gx,cy-R*0.5,gw,R); g.strokeRect(gx,cy-R*0.5,gw,R);
    ltx(g,st.csd?"صندوق السرعة الثابتة":"توصيل مباشر بنسبة تروس",gx+gw/2,cy,{s:11,w:600,rtl:true}); lline(g,[[cx+R,cy],[gx,cy]],C.ink,3);
    ltx(g,nf(st.fo,0)+" Hz",r.x+r.w*0.5,r.y+r.h*0.1,{s:16,w:700,m:true,c:st.inb?C.ink:C.power}); kBar(g,r.x+r.w*0.1,r.y+r.h*0.86,r.w*0.8,10,(st.fo-300)/600,st.inb?"hyd":"power",C,"التردد المقبول 360 إلى 800 Hz"); },
  plot(st){ return {x:[3000,7000],y:[200,900],xl:"دوران المحرك rpm",yl:"التردد Hz",curves:[{f:st.fv,c:"ctrl"},{f:()=>st.fc,c:"hyd"}],leg:[{c:"ctrl",t:"تردد متغير"},{c:"hyd",t:"سرعة ثابتة"}],hband:[{y0:360,y1:800,c:"hyd",a:0.1}],dots:[{x:st.N,y:st.fo,c:"power"}]}; },
  ro(st){ return [["دوران المولد",nf(st.Ng,0)+" rpm"],["تردد الخرج",nf(st.fo,0)+" Hz"],["عدد أقطاب الأزواج",nf(st.p/2,0)],["الحالة",st.csd?"ثابت بنظام السرعة":st.inb?"ضمن 360–800 Hz":"خارج المجال"]]; },
  eq:["f = p N / 120","N_مولد = k · N_محرك (توصيل مباشر)"],
  note:["الدرس مبسّط: الأقطاب هنا عدد الأقطاب الكلي، وقيم التردد والسرعات أمثلة لتوضيح الفكرة.","التردد المتغير يحتاج تحويلاً للأحمال الحساسة، وتفضيله أو رفضه قرار تصميمي في كل طائرة."],
  quiz:[{q:"لماذا يلزم صندوق السرعة الثابتة؟",o:["ليبقى التردد 400 Hz مهما تغيّر دوران المحرك","ليبرد المولد","لزيادة القدرة"],a:0,why:"f تتبع السرعة، فنثبّتها."},
        {q:"ما ميزة المولد المتغير التردد؟",o:["خفة وصيانة أقل لحذف الصندوق","تردد أدق","جهد أعلى"],a:0,why:"الصندوق الميكانيكي هو الجزء الأثقل والأكثر صيانة."}],
  show:{ar:"اعرض مولّد المحرك",fn:()=>lrnSel("eng_generator")},
  ref:"الموضوع: مولدات التردد الثابت والمتغير (CSD and VFG)."
});
/* ---- 18 ---- */
/* 12.75 Ah, 24 V: the main battery in the manual's equipment list (24-02-R). The loads, the Peukert exponent, the reference rate of one hour and the fall of 0.8 % of the capacity per degree below 20 °C are example values */
LK("asy",{
  ar:"تفريغ البطارية وزمن التشغيل الطارئ", en:"Battery discharge and emergency endurance",
  alt:"بطارية بخلايا تتفرغ تدريجياً ومنحنى زمن التشغيل مع تيار الحمل بمقياس لوغاريتمي مقابل حد 30 دقيقة",
  intro:["إذا تعطل المولّد في الجو تبقى الأجهزة على البطارية وحدها. بطارية السيسنا الرئيسية 24 فولت وسعتها 12.75 أمبير ساعة. كلما زاد التيار قلّ ما تعطيه البطارية فعلياً، وتقدّر ذلك معادلة بوكرت: t = H · (C / (I·H))ᵏ.",
         "لهذا إذا لم يرجع المولّد بعد إجراء الإعادة من القائمة، قلّل الحمل فوراً: أطفئ كل ما لا تحتاجه، فيطول الزمن بنسبة أكبر من نسبة نقص التيار. والبرد يبطئ التفاعل الكيميائي فتنقص السعة المتاحة."],
  ctl:[{k:"C",ar:"سعة البطارية",min:5,max:30,step:0.25,v:12.75,f:v=>nf(v,2)+" Ah"},{k:"I",ar:"تيار الحمل",min:2,max:40,step:1,v:20,f:v=>nf(v,0)+" A"},{k:"kp",ar:"أس بوكرت",min:1,max:1.35,step:0.01,v:1.12,f:v=>nf(v,2)},{k:"Tc",ar:"حرارة البطارية",min:-20,max:40,step:1,v:20,f:v=>nf(v,0)+" °C"}],
  pre:[{ar:"لم تُطفئ شيئاً (مثال)",set:{C:12.75,I:30,Tc:20}},{ar:"الضروري فقط (مثال)",set:{C:12.75,I:10,Tc:20}},{ar:"الضروري فقط والبطارية باردة",set:{C:12.75,I:10,Tc:-15}}],
  calc(st){ st.ft=st.Tc>=20?1:Math.max(0.4,1-0.008*(20-st.Tc)); st.Ce=st.C*st.ft; st.tf=I=>60*Math.pow(st.Ce/I,st.kp); st.te=st.tf(st.I); st.ok=st.te>=30; st.th=st.tf(st.I/2)/st.te; },
  scene(g,r,st,C){ const x0=r.x+r.w*0.12, w=r.w*0.72, y0=r.y+r.h*0.24, h=r.h*0.34, ph=(st.t*0.1)%1, f=clamp(1-ph,0,1);
    g.strokeStyle=C.ink; g.lineWidth=1.6; g.strokeRect(x0,y0,w,h); g.fillStyle=C.ink; g.fillRect(x0+w,y0+h*0.3,8,h*0.4); const n=8; for(let i=0;i<n;i++){ const cx0=x0+4+i*(w-8)/n, cw=(w-8)/n-3, fill=clamp(f*n-i,0,1); g.fillStyle=mixC(C.panel,st.ok?C.hyd:C.power,0.25+0.6*fill); g.fillRect(cx0,y0+4,cw,h-8); }
    ltx(g,"زمن التشغيل المقدّر: "+nf(st.te,0)+" دقيقة",r.x+r.w*0.5,r.y+r.h*0.1,{s:12,w:600,rtl:true,c:st.ok?C.ink:C.power}); ltx(g,"السعة الفعلية "+nf(st.Ce,2)+" Ah عند ‎"+nf(st.Tc,0)+" °C",r.x+r.w*0.5,y0+h+22,{s:11,rtl:true,c:C.muted});
    kBar(g,x0,r.y+r.h*0.88,w,10,st.te/60,st.ok?"hyd":"power",C,"الخط الأبيض: 30 دقيقة"); lline(g,[[x0+w/2,r.y+r.h*0.88-3],[x0+w/2,r.y+r.h*0.88+13]],C.ink,1.6); },
  plot(st){ return {x:[2,40],y:[5,900],log:true,xt:[10,20,30],xl:"تيار الحمل A",yl:"الزمن min",curves:[{f:st.tf,c:"hyd"}],hl:[{y:30,c:"power",t:"30 دقيقة"}],dots:[{x:st.I,y:clamp(st.te,5.2,890),c:st.ok?"hyd":"power"}]}; },
  ro(st){ return [["عامل الحرارة",nf(st.ft*100,0)+" %"],["السعة الفعلية",nf(st.Ce,2)+" Ah"],["زمن التشغيل",nf(st.te,0)+" min"],["إذا نزل التيار إلى النصف",nf(st.te*st.th,0)+" min"],["الحالة",st.ok?"يكفي 30 دقيقة":"لا يكفي 30 دقيقة"]]; },
  eq:["t = H (C_فعلية / (I H))ᵏ ،  H = 1 h","C_فعلية = C · f(T)"],
  note:["السعة من دليل السيسنا. أما التيارات وأس بوكرت وعامل الحرارة فأرقام مثال: البطارية القديمة أو غير المشحونة تماماً تعطي أقل.","العلامة: يضيء LOW VOLTS حين ينزل الجهد تحت 24.5 فولت. جرّب إجراء إعادة المولّد مرة واحدة من القائمة، فإذا عاد الضوء فالمشكلة باقية: قلّل الحمل واهبط بأقرب وقت مناسب.","في النسخة ذات الشاشات بطارية احتياطية منفصلة تغذي الأجهزة الضرورية 30 دقيقة على الأقل. هي غير الرقم المحسوب هنا، وعند 20 فولت لا يبقى فيها شيء يُذكر.","وفّر من البطارية الرئيسية لآخر الرحلة: القلابات وضوء الهبوط يحتاجانها."],
  quiz:[{q:"زيادة تيار التفريغ تجعل السعة المستفاد منها:",o:["أقل","أكبر","كما هي"],a:0,why:"بوكرت: التفريغ السريع يعطي سعة أقل."},
        {q:"ما أثر البرد على البطارية؟",o:["ينقص السعة المتاحة","يزيدها","لا أثر"],a:0,why:"التفاعل الكيميائي يبطؤ."}],
  show:{ar:"اعرض البطارية الرئيسية على الطائرة",c7:["battery"]},
  ref:"الموضوع: بطاريات الطائرة وتحجيمها (Aircraft Batteries)."
});
