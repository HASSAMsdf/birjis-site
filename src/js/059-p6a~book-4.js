/* ---------------- Book 4: Mechanics of Flight ---------------- */
/* the Cessna 172S in this book's labs, besides LCS (056-p6a.js). Printed values: data/c172s-training-values.json.
   vs0, cl10: the stall speed with the flaps up at 2550 lb, 53 KCAS (stall.vs_kcas_flaps0), and the highest C_L with the flaps at 10 degrees from 51 KCAS
   (stall.vs_kcas_flaps10): 2W/(rho S V^2).
   rLof, r50: the short field take-off lifts off at 51 KIAS and passes 50 ft at 56 KIAS (spd.short_*), 57.6 and 60.6 KCAS by asi.cal_flaps10, so
   57.6/51 = 1.13 times the stall speed and 60.6/57.6 = 1.052 times the lift-off speed (in calibrated knots: the indicated ones give 51/43 = 1.19).
   rLofU, r50U: the same two with the flaps up, 60.9 and 65.8 KCAS. Not printed: chosen so that 10 degrees of flap shorten the ground roll and the distance to
   50 ft by about 10 percent, as the manual says (flaps.takeoff_10_saving_pct): 10.7 and 10.2 percent on a standard day, 10.9 and 9.3 at 5000 ft and ISA + 25 C.
   T0, kv: the propeller's thrust T = T0 sigma (1 - kv V) is not printed anywhere; it is derived. At 74 KIAS (73.2 KCAS, 37.66 m/s) the 730 ft/min of
   perf.roc_sl need T = W (ROC/V + D/L) = 0.187 W = 2122 N; T0 = 2600 N on the same line gives the ground roll of perf.short_to_sl (925 ft at 10 C, 995 ft
   at 20 C) with the rolling friction mu. mu, muG (paved, grass): usual textbook sizes, examples only. cd10, the drag of 10 degrees of flap: 0.005 brings the
   distance to 50 ft within 1 percent of the same table (1575 ft at 10 C, 1690 ft at 20 C).
   rRef: 61 KIAS (spd.short_approach) = 63.9 KCAS by asi.cal_flaps30, 1.33 times the 48 KCAS stall speed with the flaps at 30 degrees
   (61/40 = 1.53 in indicated knots: the ratio holds for calibrated or true speeds only).
   rTd, cd30: the touchdown speed and the drag with the flaps at 30 degrees and the propeller windmilling, chosen so that the lab gives the ground roll
   (565 ft at 10 C, 585 ft at 20 C) and the total (1320 ft, 1350 ft) of perf.short_ldg_sl. ge, ge50: ground effect on the induced drag, on the wheels and
   on the average up to 50 ft (ge.reduction_table) */
const MOF={vs0:53,cl10:1.66,rLof:1.13,r50:1.052,rLofU:1.15,r50U:1.08,T0:2600,kv:0.00488,mu:0.04,muG:0.07,cd10:0.005,rRef:1.33,rTd:0.85,cd30:0.082,ge:0.66,ge50:0.92,k:1/(Math.PI*LCS.e*LCS.b*LCS.b/LCS.S)};
const mofFt=m=>nf(m/0.3048,0)+" ft";
/* the Cessna from above, nose along ang (radians, screen); s: its span in pixels. Metres behind the spinner's tip and from the centre line, from the same file (fuselage.plan_half_width, wing.*, htail.*, prop.*) */
function mofTop(g,x,y,s,ang,C){ const k=s/11, X=m=>(2.9-m)*k, body=[[0.3,0.13],[0.5,0.41],[1.1,0.51],[2,0.555],[3.4,0.555],[4.22,0.455],[5.46,0.31],[6.5,0.18],[7.7,0.04]];
  const both=(P,f)=>{ g.fillStyle=f; g.beginPath(); P.concat(P.slice().reverse().map(p=>[p[0],-p[1]])).forEach((p,i)=>i?g.lineTo(X(p[0]),p[1]*k):g.moveTo(X(p[0]),p[1]*k)); g.closePath(); g.fill(); g.stroke(); };
  g.save(); g.translate(x,y); g.rotate(ang); g.strokeStyle=C.ink; g.lineWidth=1.1; g.lineJoin="round";
  { const f=mixC(C.panel,C.struct,0.45), T=[[6.4,0],[6.62,1.727],[7.38,1.727],[7.65,0]]; both(T,f); }
  both(body,mixC(C.panel,C.struct,0.25)); both([[2,0],[2,2.6],[2.11,5.28],[2.25,5.44],[3.2,5.44],[3.24,5.28],[3.63,2.6],[3.63,0]],mixC(C.panel,C.struct,0.55));
  g.beginPath(); g.moveTo(X(6.71),0); g.lineTo(X(8.1),0); g.stroke(); g.lineWidth=1.8; g.beginPath(); g.moveTo(X(0.36),-0.965*k); g.lineTo(X(0.36),0.965*k); g.stroke(); g.restore(); }
/* the Cessna from behind, banked (radians, right wing down positive); s: half its span in pixels; the origin is the middle of the wing. Heights in metres as in lesson itf 4 (gear.*, strut.*, htail.*, fin.tip) */
function mofRear(g,x,y,s,bank,C){ const m=s/5.5, Z=h=>(1.93-h)*m, fill=(P,f)=>{ g.fillStyle=f; g.beginPath(); P.forEach((p,i)=>i?g.lineTo(p[0]*m,Z(p[1])):g.moveTo(p[0]*m,Z(p[1]))); g.closePath(); g.fill(); g.stroke(); }, w=(a,b,c,q)=>lline(g,[[a[0]*m,Z(a[1])],[b[0]*m,Z(b[1])]],c,q);
  g.save(); g.translate(x,y); g.rotate(bank); g.strokeStyle=C.ink; g.lineWidth=1.2;
  [-1,1].forEach(q=>{ w([0.45*q,0.6],[1.28*q,0.3],C.muted,2); g.fillStyle=C.muted; g.fillRect((1.28*q-0.09)*m,Z(0.44),0.18*m,0.44*m); w([0.51*q,0.68],[2.55*q,1.84],C.muted,2); });
  fill([[-0.55,1.3],[-0.45,1.93],[0.45,1.93],[0.55,1.3],[0.45,0.6],[-0.45,0.6]],mixC(C.panel,C.struct,0.35)); w([-5.5,1.93],[5.5,1.93],C.ink,4); w([-1.73,0.88],[1.73,0.88],C.struct,3); w([0,0.95],[0,2.3],C.struct,3); g.restore(); }
LESSONS.mof.push({
  ar:"الصعود والانزلاق: توازن القوى على مسار مائل", en:"Climbing and gliding flight", alt:"طائرة على مسار مائل مع أسهم الرفع والسحب والدفع والوزن، تصعد أو تنزلق",
  intro:["في الطيران المستقيم المائل تكون القوى الأربع متوازنة، لكن الوزن ينقسم: جزء عمودي على المسار يوازنه الرفع، وجزء على طول المسار يضاف للسحب في الصعود أو يدفع الطائرة في الانزلاق.",
         "بدون محرك تنزلق الطائرة بزاوية تعتمد فقط على L/D: كل متر ارتفاع يعطي L/D متر مسافة أفقية. السيسنا 172S حوالي 9، والطائرة الشراعية حوالي 40 وأكثر، ولهذا تقطع مسافات طويلة جداً."],
  /* the climb: 74 KIAS = 73.2 KCAS = 37.66 m/s at sea level and 730 ft/min at 2550 lb (spd.vy_sl, perf.roc_sl) with L/D 11.3 (LCS: C_L 0.81, C_D 0.0715) need T/W 0.1866: 0.187 and 37.5 m/s give the same 730.
     The glide: 68 KIAS = 68.4 KCAS = 35.2 m/s (spd.best_glide); 1.5 NM per 1000 ft (glide.nm_per_1000ft, read off the manual's graph) is L/D 9.1 */
  ctl:[{k:"tw",ar:"الدفع / الوزن",min:0,max:0.3,step:0.001,v:0.187,f:v=>nf(v,3)},{k:"LD",ar:"نسبة الرفع إلى السحب L/D",min:6,max:45,step:0.1,v:11.3,f:v=>nf(v,1)},{k:"V",ar:"السرعة الحقيقية",min:25,max:75,step:0.1,v:37.5,f:v=>nf(v,1)+" m/s ("+nf(v*KT,0)+" kt)"}],
  pre:[{ar:"السيسنا تصعد: 74 عقدة مؤشرة",set:{tw:0.187,LD:11.3,V:37.5}},{ar:"السيسنا بلا محرك: 68 عقدة مؤشرة",set:{tw:0,LD:9.1,V:35.2}},{ar:"طائرة شراعية",set:{tw:0,LD:45,V:30}}],
  init(st){ st.ph=0; },
  calc(st){ const k=1/st.LD, R=Math.sqrt(1+k*k), x=clamp(st.tw/R,-1,1); st.gam=Math.asin(x)-Math.atan(k); st.roc=st.V*Math.sin(st.gam); st.gd=3000*0.3048/1000*Math.abs(1/Math.tan(Math.min(-1e-4,st.gam))); },
  step(st,dt){ st.ph+=dt*0.18; },
  draw(g,W,H,st,C){
    const gm=st.gam, gx=W*0.08, gy=gm>=0?H*0.7:H*0.4, L=W*0.84, ex=gx+L*Math.cos(gm), ey=gy-L*Math.sin(gm);
    lline(g,[[0,H*0.92],[W,H*0.92]],C.line,2); lline(g,[[gx,gy],[ex,ey]],C.accent,1.6,[6,5]);
    const f=st.ph%1, px=gx+(ex-gx)*f, py=gy+(ey-gy)*f;
    lplane(g,px,py,Math.min(W*0.24,H*0.4),gm/D2R,C,{flip:true,c7:1});
    const k=H*0.22, c=Math.cos(gm), s=Math.sin(gm), tx=Math.cos(gm), ty=-Math.sin(gm);
    larrow(g,px,py,px-ty*k*c* -1,py+tx*k*c*-1,C.hyd,3,9);
    larrow(g,px,py,px-tx*k*c/st.LD*2.5,py-ty*k*c/st.LD*2.5,C.power,3,9);
    if(st.tw>0) larrow(g,px,py,px+tx*k*st.tw*2.5,py+ty*k*st.tw*2.5,C.ctrl,3,9);
    larrow(g,px,py,px,py+k,C.ink,3,9);
    ltx(g,"L",px+ty*k*c-12,py-tx*k*c-2,{c:C.hyd,s:12,w:600,m:true}); ltx(g,"W",px+13,py+k-6,{s:12,w:600,m:true});
    { const z=Math.min(W*0.24,H*0.4), d=k*c/st.LD*2.5+8, t=Math.max(k*st.tw*2.5,z*0.27)+12; ltx(g,"D",px-tx*d,py-ty*d+z*0.064+12,{c:C.power,s:12,w:600,m:true}); if(st.tw>0.02) ltx(g,"T",px+tx*t,py+ty*t,{c:C.ctrl,s:12,w:600,m:true}); }
    ltx(g,(gm>=0?"زاوية الصعود ":"زاوية الانزلاق ")+nf(Math.abs(gm)/D2R,2)+"°",W-12,20,{s:13,w:600,a:"right",rtl:true});
    ltx(g,"سهما السحب والدفع مكبّران 2.5 مرة",W-12,40,{c:C.muted,s:10,a:"right",rtl:true});
    if(!(st.tw>0)&&st.LD>9.15) ltx(g,"السيسنا بلا محرك: L/D حوالي 9.1",W-12,58,{c:C.power,s:11,w:600,a:"right",rtl:true});   /* a glide with a better L/D than the Cessna's own (glide.nm_per_1000ft) */
  },
  ro(st){ return [["زاوية المسار γ",nf(st.gam/D2R,2)+"°"],["معدل الصعود",nf(st.roc,2)+" m/s ("+nf(st.roc*196.85,0)+" ft/min)"],["نسبة الانزلاق",st.tw>0?"— (المحرك يدفع)":nf(st.LD,1)+" : 1"],["مسافة الانزلاق من 3,000 قدم",st.gam>=0?"— (الطائرة تصعد)":st.tw>0?"— (المحرك يدفع)":st.gd>99?"—":nf(st.gd,1)+" km ("+nf(st.gd/1.852,1)+" NM)"]]; },
  eq:["على المسار: T − D − W sin γ = 0","عمودياً عليه: L − W cos γ = 0","sin γ = T/W − (cos γ)/(L/D)","الانزلاق (T = 0): tan γ = 1/(L/D)"],
  note:["من رسم الانزلاق بدليل السيسنا 172S: حوالي 1.5 ميل بحري لكل 1,000 قدم، بسرعة 68 عقدة مؤشرة والقلابات مرفوعة وبلا ريح. يعني L/D حوالي 9.","زاوية الانزلاق لا تعتمد على الوزن؛ الطائرة الأثقل تنزلق بنفس الزاوية لكن بسرعة أعلى.","أفضل زاوية صعود ليست أفضل معدل صعود: الأولى لتجاوز العوائق، والثانية للوصول لارتفاع بأسرع وقت. بالسيسنا عند سطح البحر: 62 عقدة مؤشرة لأفضل زاوية، و74 لأفضل معدل.","زر الصعود محسوب من معدل الصعود بالدليل: 730 قدم بالدقيقة بأقصى وزن عند سطح البحر. قيمتا L/D تقديريتان: 11.3 بالصعود، و9.1 بالانزلاق لأن المروحة اللي يدوّرها الهواء تزيد السحب."],
  quiz:[{q:"السيسنا على ارتفاع 3,000 قدم فوق الأرض وتوقف محركها، وL/D حوالي 9. تقريباً كم تقطع بلا ريح؟",o:["3,000 قدم","27,000 قدم","270,000 قدم"],a:1,why:"مسافة الانزلاق ≈ الارتفاع × L/D = 3,000 × 9 = 27,000 قدم، يعني حوالي 4.4 ميل بحري."},
        {q:"هل يغيّر الوزن زاوية الانزلاق؟",o:["نعم، الأثقل ينزلق أطول","لا، الزاوية تعتمد على L/D فقط","نعم، الأثقل ينزلق أقصر"],a:1,why:"tan γ = D/L؛ الوزن يغيّر السرعة المناسبة فقط."}],
  ref:"الموضوع المقابل: الطيران الصاعد والانزلاقي (Climbing and Gliding Flight)."
});

LESSONS.mof.push({
  ar:"الانعطاف ومعامل الحمل", en:"Turning flight and load factor", alt:"منظر علوي لمسار دائري، ومنظر خلفي لطائرة مائلة مع تحليل الرفع إلى مركبة رأسية وأفقية، ومؤشر الجاذبية",
  intro:["لكي تنعطف الطائرة تميل جناحيها، فيميل الرفع ويعطي مركبة أفقية تسحب الطائرة نحو مركز الدائرة. لكن المركبة الرأسية لازم تبقى مساوية للوزن، فيجب أن يكبر الرفع الكلي.",
         "نسبة الرفع إلى الوزن اسمها «معامل الحمل» n. عند ميل 60° يكون n = 2: الركاب يشعرون بضعف وزنهم، والجناح يحمل ضعف الحمل، وسرعة الانهيار تزيد بحوالي 41%."],
  ctl:[{k:"ph",ar:"زاوية الميل φ",min:0,max:70,step:0.5,v:30,f:v=>nf(v,1)+"°"},{k:"V",ar:"السرعة الحقيقية",min:25,max:75,step:0.5,v:51.5,f:v=>nf(v,1)+" m/s ("+nf(v*KT,0)+" kt)"}],
  /* 100 kt is 51.5 m/s; 3 degrees a second (turn.standard_rate_dps) there needs atan(0.05236 V/g) = 15.4 degrees of bank */
  pre:[{ar:"انعطاف قياسي: 100 عقدة وميل 15.5°",set:{ph:15.5,V:51.5}},{ar:"انعطاف حاد: ميل 45°",set:{ph:45,V:51.5}},{ar:"ميل 60°: ضعف الحمل",set:{ph:60,V:51.5}}],
  init(st){ st.a=0; },
  calc(st){ const p=st.ph*D2R; st.n=1/Math.cos(p); st.R=st.ph>0.01?st.V*st.V/(G0*Math.tan(p)):Infinity; st.w=st.ph>0.01?G0*Math.tan(p)/st.V:0; st.T360=st.w>0?2*Math.PI/st.w:Infinity; st.vs=(Math.sqrt(st.n)-1)*100; st.vst=MOF.vs0*Math.sqrt(st.n); st.stl=st.V*KT<st.vst; },   /* the stall speed in the turn: 57, 63 and 75 KCAS at 30, 45 and 60 degrees, as in the manual (stall.table_fwd_cg); at sea level the true airspeed is the calibrated one */
  step(st,dt){ st.a+=st.w*dt*6; },
  draw(g,W,H,st,C){
    const cx=W*0.27, cy=H*0.5, Rp=Math.min(W*0.22,H*0.4), rr=isFinite(st.R)?clamp(Rp*Math.sqrt(st.R/1000),12,Rp):Rp;
    g.strokeStyle=C.line; g.setLineDash([5,5]); g.lineWidth=1.2; g.beginPath(); if(isFinite(st.R)) g.arc(cx,cy,rr,0,Math.PI*2); else { g.moveTo(cx-Rp,cy); g.lineTo(cx+Rp,cy); } g.stroke(); g.setLineDash([]);
    const a=st.a, px=isFinite(st.R)?cx+rr*Math.cos(a):cx+((st.t*40)%(2*Rp))-Rp, py=isFinite(st.R)?cy+rr*Math.sin(a):cy, hd=isFinite(st.R)?a+Math.PI/2:0;
    mofTop(g,px,py,Math.min(W*0.1,H*0.16),hd,C);
    ltx(g,"منظر علوي · نصف القطر "+(isFinite(st.R)?nf(st.R,0)+" m":"∞"),cx,H-12,{c:C.muted,s:10,rtl:true});
    const bx=W*0.7, by=H*0.52, sp=Math.min(W*0.2,H*0.35), p=st.ph*D2R;
    mofRear(g,bx,by,sp,p,C);
    const k=Math.min(H*0.2,(W*0.96-bx)/Math.max(0.01,Math.tan(p))), Lx=Math.sin(p)*k*st.n, Ly=-Math.cos(p)*k*st.n;
    larrow(g,bx,by,bx+Lx,by+Ly,C.hyd,3.5,10); lline(g,[[bx,by],[bx,by-k]],C.hyd,1.5,[4,4]); lline(g,[[bx,by-k],[bx+Lx,by+Ly]],C.hyd,1.5,[4,4]);
    larrow(g,bx,by,bx,by+k,C.power,3.5,10); ltx(g,"L = "+nf(st.n,2)+" W",Math.min(bx+Lx,W-44),by+Ly-12,{c:C.hyd,s:12,w:600,m:true}); ltx(g,"W",bx+8,by+k-6,{c:C.power,s:12,w:600,a:"left",m:true});
    ltx(g,"n = "+nf(st.n,2)+" g",W-14,22,{s:16,w:600,a:"right",m:true}); if(st.stl) ltx(g,"أبطأ من سرعة الانهيار بهذا الميل",W-14,44,{c:C.power,s:11,w:600,a:"right",rtl:true});
    if(st.ph>60) ltx(g,"فوق 60°: خارج حد الفئة العادية",W-14,st.stl?61:44,{c:C.power,s:11,w:600,a:"right",rtl:true});   /* limit.bank_normal_deg */
  },
  ro(st){ return [["معامل الحمل n",nf(st.n,2)+" g"],["نصف قطر الانعطاف",isFinite(st.R)?nf(st.R,0)+" m":"—"],["معدل الانعطاف",nf(st.w/D2R,2)+" °/s"],["زمن دورة كاملة",isFinite(st.T360)?nf(st.T360,0)+" s":"—"],["زيادة سرعة الانهيار",nf(st.vs,1)+"%"],["سرعة الانهيار بهذا الميل",nf(st.vst,0)+" KCAS"]]; },
  eq:["n = L/W = 1 / cos φ","R = V² / (g · tan φ)","ω = g · tan φ / V","V_s,turn = V_s · √n"],
  note:["الانعطاف «القياسي» للطائرات بمعدل 3 درجات في الثانية، أي دورة كاملة في دقيقتين. بسرعة حقيقية 100 عقدة يحتاج ميلاً حوالي 15°.","بنفس الميل، الطائرة الأسرع تحتاج دائرة أكبر بكثير (R يتناسب مع V²).","حد الحمل للسيسنا 172S والقلابات مرفوعة 3.8g بالفئة العادية (Normal)، و4.4g بفئة Utility بشروطها. وبالفئة العادية ما يسمح الدليل بانعطاف ميله أكثر من 60°. قبل ما توصل حد الحمل، انتبه لسرعة الانهيار لأنها تصعد مع الميل.","جدول الانهيار بدليل السيسنا 172S (أقصى وزن، القلابات مرفوعة، بلا قدرة): 53 عقدة مصحّحة (معايرة، KCAS) والجناح مستوٍ، و57 بميل 30°، و63 بميل 45°، و75 بميل 60°."],
  quiz:[{q:"عند ميل 60° في انعطاف مستوٍ، معامل الحمل:",o:["1.15","1.41","2"],a:2,why:"n = 1/cos 60° = 2."},
        {q:"إذا ضاعفت السرعة بنفس زاوية الميل، نصف قطر الانعطاف:",o:["يتضاعف","يصير 4 أضعاف","لا يتغيّر"],a:1,why:"R = V²/(g tan φ)، فمضاعفة V تضرب R في 4."}],
  show:{ar:"اعرض الجنيحات على الطائرة",c7:["aileron"]},
  ref:"الموضوع المقابل: الانعطاف ومعامل الحمل (Turning Flight, Load Factor)."
});

LESSONS.mof.push({
  ar:"الإقلاع: المسافة على المدرج", en:"Takeoff: ground roll", alt:"مدرج عليه علامات مسافة، والطائرة تتسارع حتى سرعة الإقلاع ثم ترفع أنفها وتصعد، مع مؤشر السرعة",
  intro:["أثناء الجري على المدرج تدفع المروحة الطائرة للأمام، ويقاومها السحب واحتكاك العجلات. نحسب التسارع لحظة بلحظة حتى تصل لسرعة رفع العجلات. هنا، والقلابات 10°، هي 1.13 من سرعة الانهيار بالسرعة المصحّحة (معايرة، KCAS). حسبناها من سرعة رفع العجلات بجدول الإقلاع القصير بدليل السيسنا 172S، وهي 51 عقدة مؤشرة.",
         "المطارات المرتفعة والأيام الحارة تقلل كثافة الهواء: المحرك يعطي دفعاً أقل، والجناح يحتاج سرعة حقيقية أعلى لنفس الرفع، فتطول المسافة كثيراً. لكن المؤشر يقرأ نفس الـ51 عقدة بنفس الوزن، فلا تنتظر رقماً أكبر عليه. جرّب إعداد «يوم حار في مطار مرتفع»."],
  ctl:[{k:"w",ar:"الوزن (نسبة من أقصى وزن إقلاع)",min:0.7,max:1,step:0.01,v:1,f:v=>nf(v*100,0)+"% ("+nf(v*LCS.mtow,0)+" kg)"},{k:"thr",ar:"الدفع المستخدم",min:0.7,max:1,step:0.01,v:1,f:v=>nf(v*100,0)+"%"},
       {k:"el",ar:"ارتفاع المطار",min:0,max:2438.4,step:30.48,v:0,f:v=>nf(v/0.3048,0)+" ft ("+nf(v,0)+" m)"},{k:"dT",ar:"الحرارة فوق القياسي",min:0,max:35,step:1,v:0,f:v=>"ISA + "+nf(v,0)+"°C"}],
  tog:[{k:"fl",ar:"القلابات 10°",v:true},{k:"gr",ar:"مدرج عشب",v:false}],
  pre:[{ar:"يوم قياسي عند سطح البحر",set:{el:0,dT:0}},{ar:"يوم حار في مطار مرتفع",set:{el:1524,dT:25}},{ar:"وزن خفيف",set:{w:0.8,el:0,dT:0}}],
  init(st){ st.tp=0; }, onSet(st){ st.tp=0; },
  calc(st){ const Ti=288.15-0.0065*st.el, p=101325*Math.pow(Ti/288.15,5.25588), Ta=Ti+st.dT, rho=p/(RAIR*Ta), sig=rho/1.225, S=LCS.S, Wt=st.w*LCS.mtow*G0, m=Wt/G0; st.r5=st.fl?MOF.r50:MOF.r50U;
    const Vs=Math.sqrt(2*Wt/(rho*S*(st.fl?MOF.cl10:LCS.cl0))), Vl=(st.fl?MOF.rLof:MOF.rLofU)*Vs, cd0=LCS.cd0+(st.fl?MOF.cd10:0), CLg=0.6, CDg=cd0+MOF.k*CLg*CLg*MOF.ge, mu=st.gr?MOF.muG:MOF.mu, T=v=>MOF.T0*st.thr*sig*(1-MOF.kv*v);
    let V=0,x=0,t=0; const tr=[[0,0,0]]; while(V<Vl&&t<240){ const q=0.5*rho*V*V, acc=(T(V)-q*S*CDg-mu*(Wt-q*S*CLg))/m; if(acc<=0.02) break; V+=acc*0.05; x+=(V-acc*0.025)*0.05; t+=0.05; tr.push([t,x,V]); }
    /* from the lift-off to 50 ft by energy: (height + the gain of V^2/2g) / ((T - D)/W) at the mean speed */
    const V5=st.r5*Vl, Vm=(Vl+V5)/2, q=0.5*rho*Vm*Vm, CL=Wt/(q*S), ex=T(Vm)/Wt-(cd0+MOF.k*CL*CL*MOF.ge50)/CL;
    st.ok=V>=Vl; st.up=st.ok&&ex>0.012; st.Vl=Vl; st.sg=x; st.tg=t; st.tr=tr; st.sig=sig; st.a0=(T(0)-mu*Wt)/m/G0; st.s50=x+((V5*V5-Vl*Vl)/(2*G0)+15.24)/Math.max(ex,0.012); st.Lr=Math.max(600,Math.ceil((st.up?st.s50:st.ok?x*1.4:x)*1.12/100)*100); },
  step(st,dt){ st.tp+=dt*3; if(st.tp>st.tg+(st.up?(st.Lr-st.sg)/st.Vl:3)) st.tp=0; },
  draw(g,W,H,st,C){
    const Lr=st.Lr, x0=W*0.115, x1=W*0.96, ry=H*0.68, X=d=>x0+d/Lr*(x1-x0), ob=H*0.22, stp=Lr<=700?100:Lr<=1600?200:Lr<=3500?500:1000;
    g.fillStyle=st.gr?mixC(C.panel,C.hyd,0.4):mixC(C.panel,C.ink,0.65); g.fillRect(0,ry,x1,H*0.08); if(!st.gr){ g.strokeStyle=C.panel; g.setLineDash([14,12]); g.lineWidth=2; g.beginPath(); g.moveTo(4,ry+H*0.04); g.lineTo(x1,ry+H*0.04); g.stroke(); g.setLineDash([]); }
    for(let d=0;d<=Lr;d+=stp){ lline(g,[[X(d),ry+H*0.08],[X(d),ry+H*0.08+6]],C.muted,1); if(X(d)<W-36) ltx(g,nf(d,0),X(d),ry+H*0.08+16,{c:C.muted,s:9,m:true}); } ltx(g,"m",W-14,ry+H*0.08+16,{c:C.muted,s:9,m:true});
    if(st.ok){ lline(g,[[X(st.sg),ry-H*0.34],[X(st.sg),ry+H*0.08]],C.hyd,1.4,[4,4]); ltx(g,"رفع العجلات",X(st.sg),ry-H*0.34-10,{c:C.hyd,s:11,rtl:true}); }
    if(st.up){ lline(g,[[X(st.s50),ry],[X(st.s50),ry-ob]],C.fuel,3); ltx(g,"50 ft",X(st.s50),ry-ob-10,{c:C.fuel,s:11,m:true}); }
    let x,V,alt=0,pit=0; const tr=st.tr;
    if(st.tp<=st.tg||!st.ok){ let i=0; while(i<tr.length-1&&tr[i+1][0]<st.tp) i++; x=tr[i][1]; V=tr[i][2]; }
    else { const tt=st.tp-st.tg; V=Math.min(st.Vl*(1+0.03*tt),st.Vl*st.r5); x=st.sg+V*tt; pit=Math.min(7,tt*4); alt=st.up?(x-st.sg)/(st.s50-st.sg)*(ob+6):0; }
    const sz=Math.min(W*0.22,H*0.5); lplane(g,X(Math.min(x,Lr)),ry-sz*0.128-alt,sz,pit,C,{flip:true,c7:1});
    ltx(g,nf(V*KT,0)+" kt",W-14,22,{s:16,w:600,a:"right",m:true}); ltx(g,"الزمن مسرّع ×3",W-14,42,{c:C.muted,s:10,a:"right",rtl:true});
    if(!st.up) ltx(g,st.ok?"الدفع لا يكفي للصعود فوق العائق":"الدفع لا يكفي للوصول لسرعة الإقلاع",W/2,H*0.2,{c:C.power,s:13,w:600,rtl:true});
  },
  ro(st){ return [["سرعة رفع العجلات الحقيقية",nf(st.Vl*KT,0)+" kt"],["مسافة الجري على الأرض",st.ok?nf(st.sg,0)+" m ("+mofFt(st.sg)+")":"—"],["المسافة حتى ارتفاع 50 قدم",st.up?nf(st.s50,0)+" m ("+mofFt(st.s50)+")":"—"],["زمن الجري",st.ok?nf(st.tg,0)+" s":"—"],["التسارع الأولي",nf(st.a0,3)+" g"],["نسبة الكثافة σ",nf(st.sig,3)]]; },
  eq:["m dV/dt = T − D − μ(W − L)","T ≈ T₀ σ (1 − k V)","V_LOF = 1.13 V_s   (القلابات نازلة)","V_LOF = 1.15 V_s   (القلابات مرفوعة)","V_s = √(2W / (ρ S C_L,max))","S_g = ∫ V dt   (تكامل عددي كل 0.05 s)","ρ = p / (R T) ,  T = T_ISA + ΔT"],
  note:["دليل السيسنا يعطي رقمين لكل إقلاع: الجري على الأرض، والمسافة الكلية لتجاوز عائق ارتفاعه 50 قدم. بالإقلاع القصير، وبأقصى وزن عند سطح البحر و20°C، ومدرج معبّد جاف بلا ريح: 995 قدم و1,690 قدم.","بالإقلاع العادي ترفع عجلة الأنف عند 55 عقدة مؤشرة، فالمسافة أطول من جدول الإقلاع القصير.","دليل السيسنا يقول إن القلابات 10° تقصّر الجري والمسافة الكلية حوالي 10%. سرعات هذا الحساب والقلابات مرفوعة (رفع العجلات عند 1.15 من سرعة الانهيار) اخترناها حتى يطلع نفس الفرق.","بيوم حار أو بمطار مرتفع ممكن ما يكفي المدرج. الطيار يحسب المسافة من جداول الدليل قبل الرحلة، ويخفف الوزن إذا احتاج.","معامل احتكاك العجلات هنا 0.04 على المدرج المعبّد و0.07 على العشب، وهي أمثلة تقريبية.","هذا حساب مبسّط: دفع المروحة يقل كلما زادت السرعة، والدليل ما يذكر قيمته، فحسبناه من جدول الإقلاع ومن معدل الصعود. للطيران خذ المسافة من دليل طائرتك."],
  quiz:[{q:"لماذا يطول الإقلاع في مطار مرتفع حار؟",o:["لأن الجاذبية أقوى","لأن الكثافة أقل: دفع أقل وسرعة إقلاع حقيقية أعلى","لأن المدرج أقصر"],a:1,why:"الهواء الأقل كثافة يقلل الدفع ويزيد سرعة الانهيار الحقيقية، فيتأثر الطرفان معاً."},
        {q:"إذا زاد الوزن، سرعة رفع العجلات:",o:["تقل","تزيد مع جذر الوزن","لا تتغيّر"],a:1,why:"V_s ∝ √W، فالطائرة الأثقل تحتاج سرعة أكبر لتولّد رفعاً أكبر."}],
  ref:"الموضوع المقابل: أداء الإقلاع والهبوط (Takeoff and Landing Performance).",
  show:{ar:"اعرض العجلات الرئيسية",c7:["main_wheel_tire","main_gear_strut"]}
});

LESSONS.mof.push({
  ar:"المروحة: نظرية الزخم", en:"Propellers: momentum (actuator-disk) theory", alt:"مروحة تدور والهواء يتسارع خلفها وينكمش أنبوب التدفق، مع أسهم السرعة قبل المروحة وبعدها",
  intro:["المروحة تشبه قرصاً رقيقاً يرفع ضغط الهواء المار خلاله، فيتسارع الهواء للخلف. نصف الزيادة في السرعة تحدث قبل القرص ونصفها بعده، لذلك ينكمش أنبوب الهواء خلف المروحة.",
         "الكفاءة المثالية تعتمد على «حمل القرص»: قرص كبير يدفع كمية هواء كبيرة بزيادة سرعة صغيرة فيكون أكفأ. مروحة السيسنا 172S بشفرتين وخطوة ثابتة، وقطرها 76 إنش (1.93 متر)."],
  /* the thrusts are derived, the manual prints none: 2.6 kN standing (MOF.T0), 2.1 kN at 74 KIAS (0.187 W, lesson 0) and 1.35 kN in the cruise at 2000 ft, 77 % and 118 KTAS
     (perf.cruise_table): 0.80 x 0.77 x 134.2 kW / 60.7 m/s = 1.36 kN with the propeller efficiency LCS assumes */
  ctl:[{k:"T",ar:"دفع المروحة",min:0.3,max:4,step:0.05,v:2.1,f:v=>nf(v,2)+" kN"},{k:"D",ar:"قطر المروحة",min:1.5,max:2.5,step:0.01,v:1.93,f:v=>nf(v,2)+" m ("+nf(v/0.0254,0)+" in)"},{k:"V",ar:"سرعة الطيران الحقيقية",min:0,max:70,step:0.1,v:37.7,f:v=>nf(v,0)+" m/s ("+nf(v*KT,0)+" kt)"},{k:"h",ar:"الارتفاع",min:0,max:4260,step:30,v:0,f:v=>nf(v/1000,1)+" km ("+nf(Math.round(v/30.48)*100,0)+" ft)"}],
  pre:[{ar:"بداية الإقلاع",set:{T:2.6,V:0,h:0,D:1.93}},{ar:"السيسنا تصعد: 74 عقدة مؤشرة",set:{T:2.1,V:37.7,h:0,D:1.93}},{ar:"السيسنا بالتطواف: 118 عقدة حقيقية",set:{T:1.35,V:60.7,h:610,D:1.93}}],
  init(st){ st.p=[]; st.ang=0; for(let i=0;i<150;i++) st.p.push({x:Math.random(),r:Math.random()*2-1}); },
  calc(st){ const rho=isa(st.h).rho, A=Math.PI*st.D*st.D/4, T=st.T*1000; st.A=A; st.vi=-st.V/2+Math.sqrt(st.V*st.V/4+T/(2*rho*A)); st.Vw=st.V+2*st.vi;
    st.eta=st.V>0?st.V/(st.V+st.vi):0; st.P=T*(st.V+st.vi); st.dl=T/A; st.ar=(st.V+st.vi)/(st.V+2*st.vi); st.pc=st.P/LCS.P0*100; },
  step(st,dt){ st.ang+=dt*30; const ref=Math.max(10,st.Vw); st.p.forEach(q=>{ const x=q.x, v=x<0.4?st.V+st.vi*(1+Math.tanh((x-0.4)*8)):st.V+st.vi*(1+Math.tanh((x-0.4)*8)); q.x+=dt*(0.03+0.3*v/ref); if(q.x>1){ q.x=0; q.r=Math.random()*2-1; } }); },
  draw(g,W,H,st,C){
    const cy=H*0.5, xd=W*0.4, Rn=H*0.24, Rd=Rn*st.D/1.93, sc=Rn/(0.965*0.88/8.28), rUp=st.V>0.5?Math.min(1.6*Rd,Rd*Math.sqrt((st.V+st.vi)/st.V)):1.6*Rd, rDn=Rd*Math.sqrt((st.V+st.vi)/(st.V+2*st.vi)), rad=x=>rUp+(rDn-rUp)*(1+Math.tanh((x-0.4)*8))/2;
    const top=[],bot=[]; for(let i=0;i<=60;i++){ const x=i/60; top.push([x*W,cy-rad(x)]); bot.push([x*W,cy+rad(x)]); }
    g.save(); g.globalAlpha=0.4; g.beginPath(); g.rect(0,0,W,H); g.clip(); lplane(g,xd+(2.9-0.36)*0.88/8.28*sc,cy+(1.37-1.2)*0.88/8.28*sc,sc,0,C,{c7:1}); g.restore(); g.fillStyle=C.panel; g.globalAlpha=0.55; g.fillRect(xd+4,0,W,H); g.globalAlpha=1;   /* the Cessna's nose behind its propeller (the disc at 0.36 m, the hub 1.37 m up in lcessna) */
    lline(g,top,C.muted,1.2,[5,4]); lline(g,bot,C.muted,1.2,[5,4]);
    st.p.forEach(q=>{ const y=cy+q.r*rad(q.x)*0.95; ldot(g,q.x*W,y,1.9,q.x>0.4?C.ctrl:C.muted,0.85); });
    g.fillStyle=C.ink; g.beginPath(); g.ellipse(xd,cy,6,Rd*0.12,0,0,Math.PI*2); g.fill();
    for(let i=0;i<2;i++){ const a=st.ang+i*Math.PI, y=Math.sin(a)*Rd; g.strokeStyle=C.ink; g.globalAlpha=0.3+0.5*Math.abs(Math.cos(a)); g.lineWidth=5; g.beginPath(); g.moveTo(xd,cy); g.lineTo(xd+Math.cos(a)*4,cy+y); g.stroke(); } g.globalAlpha=1;
    const k=W*0.0018; [[W*0.03,st.V,"V"],[xd+14,st.V+st.vi,"V + v"],[W*0.72,st.Vw,"V + 2v"]].forEach(([x,v,l])=>{ larrow(g,x,cy,x+Math.max(4,v*k),cy,C.accent,2.5,8); ltx(g,l+" = "+nf(v,1),x+2,cy+22,{s:10,a:"left",m:true,bg:C.panel}); });
    ltx(g,"m/s",W*0.03+2,cy+38,{c:C.muted,s:10,a:"left",m:true,bg:C.panel}); if(st.pc>100) ltx(g,"تحتاج قدرة أكثر من محرك السيسنا",W/2,H-14,{c:C.power,s:12,w:600,rtl:true,bg:C.panel});
    ltx(g,"أنبوب الهواء ينكمش خلف المروحة",W-12,18,{c:C.muted,s:11,a:"right",rtl:true});
  },
  ro(st){ return [["السرعة المستحثة عند القرص v",nf(st.vi,2)+" m/s"],["سرعة الهواء البعيدة خلفها",nf(st.Vw,1)+" m/s"],["الكفاءة المثالية",st.V>0?nf(st.eta*100,1)+"%":"— (عند السكون)"],["القدرة المثالية",nf(st.P/1000,0)+" kW"],["نسبتها من قدرة المحرك (180 حصان)",nf(st.pc,0)+"%"],["حمل القرص T/A",nf(st.dl,0)+" N/m²"]]; },
  eq:["T = ṁ · 2v = 2ρA v (V + v)","v = −V/2 + √(V²/4 + T/(2ρA))","η_ideal = V/(V + v) = 2 / (1 + √(1 + T/(qA)))","P_ideal = T (V + v)"],
  note:["الكفاءة الحقيقية أقل من المثالية بسبب سحب الشفرات ودوران الهواء الخارج. كتاب إدارة الطيران الأمريكية للطيارين (PHAK) يذكر من 50 إلى 87% حسب ظروف المروحة.","مروحة السيسنا ثابتة الخطوة: كفاءتها قليلة جداً وهي واقفة أو ببداية الإقلاع، وتتحسن لما تزيد السرعة.","نظرية الزخم لا تعرف شكل الشفرة؛ تعطي الحد الأعلى للكفاءة لحمل قرص معيّن.","القطر الأكبر أكفأ، لكن له حدود: خلوص مروحة السيسنا عن الأرض 11.25 إنش بس، وطرف شفرتها عند 2,700 دورة بالدقيقة يوصل حوالي 80% من سرعة الصوت.","دليل السيسنا ما يذكر دفع المروحة، فقيم الدفع بالأزرار تقديرية: حسبناها من أداء الطائرة بالدليل."],
  quiz:[{q:"أين يحدث نصف التسارع الكلي للهواء؟",o:["كله بعد المروحة","نصفه قبل القرص ونصفه بعده","كله قبل المروحة"],a:1,why:"عند القرص السرعة V + v، وبعيداً خلفه V + 2v."},
        {q:"لزيادة الكفاءة المثالية بنفس الدفع:",o:["نصغّر القطر","نكبّر القطر (حمل قرص أقل)","نزيد سرعة الدوران فقط"],a:1,why:"مساحة أكبر تعني زيادة سرعة أصغر لنفس الدفع، فطاقة ضائعة أقل."}],
  show:{ar:"اعرض المروحة على الطائرة",c7:["propeller"]},
  ref:"الموضوع المقابل: المراوح ونظرية الزخم (Propellers — Momentum Theory)."
});
