/* ---------- sign-in screen first, the subscription page, the renewal reminder (prefix ac) ----------
   Sign-in screen: on the website with "login" accounts (meta birjis-acct content="login", from site.config.json), a visitor who is
   not signed in sees it before anything else. Signed in once = never again on that device (cookie for a year + the birjis-acct note,
   so it does not even flash). The Claude preview copy (no birjis-acct meta, so ACCT.login comes from ACCT.preview) shows it too, marked
   «نسخة معاينة», with a preview account kept on that device only (birjis-preview-user, acPreviewApi in 186c), except for the owner of
   the Claude link, whom acOwnerCheck (186c) lets straight in. Not shown when the account function is missing (fail-open).
   Subscription page (#acPlans): what is free and what the subscription opens, the price, how to pay, the current state with the
   days left, the payment history, and short answers. Nothing here invents a price: $50 is the owner's, dinars only if PRICE_IQD is set. */
const AC_FEAT=[
  ["المجسّمات ثلاثية الأبعاد للطائرات الأربع: A380 و747 و737 وسيسنا 172","3D models of the four aircraft: A380, 747, 737 and Cessna 172",1,1],
  ["الأجزاء الرئيسية (41 بكل طائرة كبيرة، و100 قطعة للسيسنا) بأسمائها ووظائفها","The main parts (41 per airliner, 100 for the Cessna) with names and functions",1,1],
  ACCT.v2?["أول درس من كل كتاب","The first lesson of each book",1,1]:["أول 25 درساً تفاعلياً","The first 25 interactive lessons",1,1],   /* the website (v2) frees lesson 1 of each book (legacy_split.mjs); the Claude copies the first 25 */
  ["القاموس، المحاكي، القمرة، بطاقات AMM التدريبية والدفتر","Glossary, simulator, flight deck, training AMM cards and notebook",1,1],
  ["كل الدروس: 274 درساً في 14 كتاباً","Every lesson: 274 lessons in 14 books",0,1],
  ["تفاصيل كل القطع الفرعية (193 قطعة): المكوّنات والمثبّتات ونقاط الفحص","Details of every sub-part (193): components, fasteners and inspection points",0,1],
  ["ميسلون بالذكاء الاصطناعي على خادم الموقع","Meyslon with AI on the site's server",0,1]
];
const AC_FAQ=[
  ["هل يتجدد الاشتراك تلقائياً؟","Does it renew by itself?","لا. كل دفعة تفتح 30 يوماً، وقبل النهاية بخمسة أيام نذكّرك، وأنت تجدّد إذا تريد.","No. Each payment opens 30 days; five days before the end we remind you, and you renew if you want."],
  ["شنو يصير لتقدّمي إذا انتهى الاشتراك؟","What happens to my progress if it ends?","يبقى كما هو على جهازك. الدروس المدفوعة تنقفل فقط، وترجع تنفتح أول ما تجدّد.","It stays as it is on your device. Only the paid lessons lock, and they open again as soon as you renew."],
  ["هل تحفظون بيانات بطاقتي أو محفظتي؟","Do you keep my card or wallet details?","لا. الدفع يتم على صفحة زين كاش نفسها، ونحن نستلم فقط نتيجة الدفع.","No. You pay on ZainCash's own page; we only receive the result of the payment."],
  ["هل المحتوى للتشغيل أو الصيانة الفعلية؟","Is the content for real operation or maintenance?","لا. بيرجس للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.","No. Birjis is for educational use only, not for operation or maintenance."]
];
const acL=(a,e)=>esc(ilTA(a,e));
const acDays=u=>Math.max(0,Math.ceil((((u&&u.paidUntil)||0)-Date.now())/864e5));
const acSignedHint=()=>{ const c=acCache(); return !!(c&&c.e); };
/* windows appended to <body> sit outside the page's dir="rtl" container: give each one the active direction */
function acDir(el){ if(!el) return el; const en=typeof IL!=="undefined"&&IL.lang==="en"; el.dir=en?"ltr":"rtl"; el.lang=en?"en":"ar"; return el; }
const acDaysTxt=n=>ilTA(arCount(n,"يوم واحد","يومان","أيام","يوماً"),`${n} day${n===1?"":"s"}`);

/* ---- the sign-in screen ---- */
let acGateEl=null, acGateMode="login", acGateInert=[];
/* the website (meta birjis-acct, from tools/mksite.py) has the policy pages the screen links (/privacy/, /terms/, /refund/: tools/pages/build.mjs);
   the Claude copy has none. The links are inside #acGate, the one child of <body> that is not inert, so Tab and a tap reach them */
const acSitePages=()=>!!document.querySelector('meta[name="birjis-acct"]');
const acGateNeeded=()=>ACCT.on&&ACCT.login&&!ACCT.off&&!ACCT.user&&!((!ACCT.loaded||ACCT.net)&&acSignedHint());
function acGateSync(){ if(acGateNeeded()) acGateShow(); else acGateHide(); }
function acGateShow(msg){
  const first=!acGateEl;
  if(first){
    acGateEl=document.createElement("div"); acGateEl.className="acGate"; acGateEl.id="acGate"; acGateEl.setAttribute("role","dialog"); acGateEl.setAttribute("aria-modal","true"); acGateEl.setAttribute("aria-labelledby","acGateT");
    acGateEl.addEventListener("submit",acGateSubmit); acGateEl.addEventListener("click",acGateClick);
    document.body.appendChild(acGateEl);
    [...document.body.children].forEach(c=>{ if(c!==acGateEl&&!c.inert&&!/^(SCRIPT|STYLE|LINK)$/.test(c.tagName)){ c.inert=true; acGateInert.push(c); } });
    try{ if(typeof GL!=="undefined"&&GL.setPaused) GL.setPaused(true); }catch(e){}
    document.documentElement.classList.add("acGateOn");
  }
  acDir(acGateEl); acGateRender(msg);
  if(first){ const f=acGateEl.querySelector("input"); if(f) try{ f.focus({preventScroll:true}); }catch(e){} }
}
function acGateHide(){
  if(!acGateEl) return; acGateEl.remove(); acGateEl=null; acGateInert.forEach(c=>{ c.inert=false; }); acGateInert=[];
  document.documentElement.classList.remove("acGateOn");
  try{ if(typeof GL!=="undefined"&&GL.setPaused) GL.setPaused(false); }catch(e){}
}
function acGateMsg(m){ if(!acGateEl) return false; acGateRender(m); return true; }
function acGateRender(msg){
  if(!acGateEl) return; acDir(acGateEl); const nw=acGateMode==="new", g=ACCT.cfg.google;
  const logo=typeof bwLogo==="function"?bwLogo():"", word=typeof bwWord==="function"?bwWord():"";
  acGateEl.innerHTML=`<div class="acGateC">
    <div class="acGateBr"><span class="acGateLg">${logo}</span><span class="acGateWd">${word||"بيرجس"}<small dir="ltr">BIRJIS</small></span></div>
    <h1 id="acGateT">${nw?acL("أنشئ حسابك","Create your account"):acL("سجّل دخولك لتبدأ","Sign in to start")}</h1>
    <p class="acGateSub">${acL("طائرات تفاعلية ثلاثية الأبعاد، ودروس، ومحاكي طيران. تسجّل مرة وحدة ويبقى دخولك محفوظاً على هذا الجهاز.","Interactive 3D aircraft, lessons and a flight simulator. Sign in once and you stay signed in on this device.")}</p>
    ${ACCT.preview?`<p class="acPv">${acL("نسخة معاينة على Claude: الحساب هنا يُحفظ على هذا الجهاز فقط ولا تُحفظ كلمة السر. الدخول والاشتراك الحقيقيان على موقع بيرجس.","Preview copy on Claude: the account here is kept on this device only and no password is stored. Real sign-in and subscription are on the Birjis website.")}</p>`:""}
    ${msg?`<p class="acMsg" role="alert">${esc(msg)}</p>`:""}
    ${!ACCT.loaded?`<p class="status" aria-live="polite">${acL("لحظة…","One moment…")}</p>`:""}
    ${g?`<div class="acG" id="acGateG"></div><p class="acOr"><span>${acL("أو بالبريد","or with email")}</span></p>`:""}
    <form class="acForm" data-acg="${nw?"new":"login"}">
      <label>${acL("البريد الإلكتروني","Email")}<input name="email" type="email" autocomplete="email" required maxlength="254" dir="ltr"></label>
      ${nw?`<label>${acL("الاسم (اختياري)","Name (optional)")}<input name="name" autocomplete="name" maxlength="80"></label>`:""}
      <label>${acL("كلمة السر","Password")}<input name="password" type="password" autocomplete="${nw?"new-password":"current-password"}" required minlength="8" maxlength="200" dir="ltr"></label>
      <button type="submit" class="btn pri">${nw?acL("أنشئ الحساب وابدأ","Create the account and start"):acL("دخول","Sign in")}</button>
    </form>
    <p class="acSw">${nw?`${acL("عندك حساب؟","Have an account?")} <button type="button" class="lnk" data-acgm="login">${acL("سجّل دخولك","Sign in")}</button>`:`${acL("أول مرة هنا؟","First time here?")} <button type="button" class="lnk" data-acgm="new">${acL("أنشئ حساباً مجانياً","Create a free account")}</button>`}</p>
    <p class="acGateFree">${ACCT.v2?acL("الحساب مجاني: مجسّمات الطائرات الأربع وأجزاؤها الرئيسية وأول درس من كل كتاب. وكل قسم باشتراك سنوي يفتح دروسه وقطعه.","The account is free: the four aircraft's 3D models, their main parts and the first lesson of each book. Each section's yearly subscription opens its lessons and parts."):acL("الحساب مجاني: مجسّمات الطائرات الأربع وأجزاؤها الرئيسية وأول 25 درساً. والاشتراك يفتح كل شي.","The account is free: the four aircraft's 3D models, their main parts and the first 25 lessons. The subscription opens everything.")}</p>
    <div class="acGateFt"><div class="acLangSw" role="group" aria-label="${acL("لغة الموقع","Site language")}"><button type="button" data-acglang="ar" lang="ar" aria-pressed="${IL.lang!=="en"}">العربية</button><button type="button" data-acglang="en" lang="en" aria-pressed="${IL.lang==="en"}">English</button></div>
      <p class="status">${acL("للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة. نحفظ بريدك لحسابك واشتراكك فقط، وكلمة السر تُحفظ مشفّرة.","For educational use only, not for operation or maintenance. We keep your email only for your account and subscription; the password is stored hashed.")}</p>
      ${acSitePages()?`<nav class="acGateLinks" aria-label="${acL("السياسات","Policies")}"><a href="/privacy/">${acL("الخصوصية","Privacy")}</a><a href="/terms/">${acL("الشروط","Terms")}</a><a href="/refund/">${acL("سياسة الاسترجاع","Refund policy")}</a></nav>`:""}</div>
  </div>`;
  if(g) acGoogle(acGateEl.querySelector("#acGateG"));
}
async function acGateSubmit(e){
  const f=e.target.closest("form[data-acg]"); if(!f) return; e.preventDefault();
  const v=Object.fromEntries(new FormData(f)), nw=f.dataset.acg==="new", btn=f.querySelector("[type=submit]"); btn.disabled=true;
  const r=await acApi(nw?"/api/auth/register":"/api/auth/login",{email:v.email,password:v.password,name:v.name||""});
  if(r.ok){ ACCT.user=r.user; ACCT.loaded=true; ACCT.net=false; acRefresh(); return; }
  if(acGateEl){ acGateRender(acErr(r.error)); const i=acGateEl.querySelector('input[name="email"]'); if(i){ i.value=v.email||""; } }
}
function acGateClick(e){
  const t=e.target.closest("button"); if(!t) return;
  if(t.dataset.acgm){ acGateMode=t.dataset.acgm; acGateRender(); const i=acGateEl.querySelector("input"); if(i) i.focus(); return; }
  if(t.dataset.acglang){ const l=t.dataset.acglang==="en"?"en":"ar"; if(l!==IL.lang){ try{ ilSetLang(l); }catch(er){} } acGateRender(); }
}
document.addEventListener("il-lang",()=>{ if(acGateEl) acGateRender(); const p=document.getElementById("acPlans"); if(p&&p.open) acPlansRender(); acBannerSync(); });

/* ---- the subscription page ---- */
let acHist=null;
function acPlansEl(){
  let d=document.getElementById("acPlans"); if(d) return d;
  d=document.createElement("dialog"); d.id="acPlans"; d.className="acPlans"; d.setAttribute("aria-labelledby","acPlT");
  d.addEventListener("click",async e=>{ if(e.target===d){ d.close(); return; } const t=e.target.closest("button"); if(!t) return;
    if(t.dataset.acpx) d.close();
    else if(t.dataset.acpay){ t.disabled=true; const r=await acApi("/api/pay/zaincash/start",{lang:IL.lang}); if(r.ok&&r.url&&/^https:\/\/[a-z0-9.-]*zaincash\.iq\//.test(r.url)) location.href=r.url; else { t.disabled=false; acPlansRender(acErr(r.error)); } }
    else if(t.dataset.acpin){ d.close(); if(acGateNeeded()) acGateShow(); else acOpen(t.dataset.acpin); } });
  document.body.appendChild(d); return d;
}
function acPlansOpen(msg){
  if(!ACCT.on){ acOpen(); return; }
  const d=acPlansEl(); acPlansRender(msg); if(!d.open) try{ d.showModal(); }catch(e){ d.setAttribute("open",""); }
  const f=d.querySelector(".acPlCta .btn, .x"); if(f) f.focus();
  if(ACCT.user&&!acHist) acApi("/api/auth/history").then(r=>{ acHist=r.ok?r.log||[]:[]; if(d.open) acPlansRender(msg); });
}
function acPlansRender(msg){
  const d=acDir(document.getElementById("acPlans")); if(!d) return; const u=ACCT.user, paid=!!(u&&u.active), days=acDays(u), iqd=ACCT.cfg.priceIqd||0, zc=ACCT.cfg.pay==="zaincash"||ACCT.preview;
  const tick=`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" class="acOk"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`, no=`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" class="acNo"><path d="M7 7l10 10M17 7L7 17"/></svg>`;
  const state=!u?"":u.owner?`<div class="acPlState on"><b>${acL("صاحب الموقع: صلاحيات كاملة","Site owner: full permissions")}</b><span>${acL("كل الدروس والقطع مفتوحة لك. الزوار يشوفون الأسعار والاشتراك هنا كما تراه.","Every lesson and part is open to you. Visitors see the prices and the subscription as shown here.")}</span></div>`:paid?`<div class="acPlState on"><b>${acL("اشتراكك فعّال","Your subscription is active")}</b><span>${acL("حتى ","until ")}${esc(acDate(u.paidUntil))} · ${esc(ilTA("باقي ","left: "))}${esc(acDaysTxt(days))}</span><i class="acPlBar"><i style="width:${Math.min(100,Math.round(days/30*100))}%"></i></i></div>`
    :u.paidUntil?`<div class="acPlState off"><b>${acL("انتهى اشتراكك","Your subscription has ended")}</b><span>${acL("في ","on ")}${esc(acDate(u.paidUntil))}. ${acL("تقدّمك محفوظ، جدّد حتى تنفتح كل الدروس.","Your progress is kept; renew to open every lesson.")}</span></div>`:"";
  const cta=u&&u.owner?`<p class="acPlSoon">${acL("أنت صاحب الموقع، ما تحتاج اشتراك.","You own the site; you need no subscription.")}</p>`:!u?`<button type="button" class="btn pri" data-acpin="login">${acL("سجّل دخولك حتى تشترك","Sign in to subscribe")}</button>`
    :ACCT.v2&&ACCT.cfg.v2sales?`<a class="btn pri" href="/account/">${acL("اشترك بقسم من صفحة حسابي","Subscribe to a section on My account")}</a>`   /* v2 sections on sale: no new monthly plan (L4/R082) */
    :zc?`<button type="button" class="btn pri acPay" data-acpay="zaincash">${paid?acL("جدّد شهراً بزين كاش","Renew a month with ZainCash"):acL("اشترك الآن بزين كاش","Subscribe now with ZainCash")}</button>`
    :`<p class="acPlSoon">${acL("الدفع الإلكتروني يتفعّل قريباً. للاشتراك الآن تواصل مع إدارة الموقع، وتنضاف الأشهر على بريدك: ","Online payment is coming soon. To subscribe now, contact the site and the months are added to your email: ")}<b dir="ltr">${esc(u.email)}</b></p>`;
  const hist=u&&acHist&&acHist.length?`<section class="acPlHist"><h3>${acL("سجل الاشتراك","Subscription history")}</h3><ul>${acHist.slice().reverse().map(h=>`<li><span>${esc(acDate(h.t))}</span><span>${esc(h.m>0?ilTA(`+${h.m} شهر`,`+${h.m} month${h.m>1?"s":""}`):ilTA(`${h.m} شهر`,`${h.m} month`))}</span><span>${esc(h.how==="zaincash"?ilTA("زين كاش","ZainCash"):ilTA("من الإدارة","by the site"))}</span></li>`).join("")}</ul></section>`:"";
  d.innerHTML=`<header class="acPlHd"><div><p class="acPlKick">${acL("اشتراك بيرجس","Birjis subscription")}</p><h2 id="acPlT">${acL("تعلّم الطائرات كاملة","Learn the whole aircraft")}</h2></div><button type="button" class="x" data-acpx="1" aria-label="${acL("إغلاق","Close")}">×</button></header>
    ${ACCT.preview?`<p class="acPv">${acL("نسخة معاينة: هكذا تظهر صفحة الاشتراك. الدفع الحقيقي على موقع بيرجس.","Preview: this is how the subscription page looks. Real payment is on the Birjis website.")}</p>`:""}${msg?`<p class="acMsg" role="alert">${esc(msg)}</p>`:""}${state}
    <div class="acPlGrid">
      <section class="acPlCard"><h3>${acL("مجاني","Free")}</h3><p class="acPlPrice"><b>0$</b></p><p class="status">${acL("مع أي حساب","with any account")}</p></section>
      <section class="acPlCard pro"><span class="acPlTag">${acL("كل المحتوى","Everything")}</span><h3>${acL("المشترك","Subscriber")}</h3><p class="acPlPrice"><b dir="ltr">$${AC_PRICE_USD}</b><span>${acL("/ شهرياً","/ month")}</span></p><p class="status">${iqd?esc(ilTA(`يُدفع ${iqd.toLocaleString("ar-IQ")} دينار عبر زين كاش`,`Paid as ${iqd.toLocaleString("en")} IQD through ZainCash`)):acL("كل دفعة تفتح 30 يوماً، بدون سحب تلقائي","Each payment opens 30 days, never charged automatically")}</p>
        <div class="acPlCta">${cta}</div></section>
    </div>
    <table class="acPlTab"><caption class="sr">${acL("مقارنة المجاني والمشترك","Free and subscriber compared")}</caption><thead><tr><th scope="col">${acL("الميزة","Feature")}</th><th scope="col">${acL("مجاني","Free")}</th><th scope="col">${acL("مشترك","Subscriber")}</th></tr></thead>
      <tbody>${AC_FEAT.map(f=>`<tr><th scope="row">${acL(f[0],f[1])}</th><td>${f[2]?tick:no}<span class="sr">${f[2]?acL("نعم","yes"):acL("لا","no")}</span></td><td>${f[3]?tick:no}<span class="sr">${acL("نعم","yes")}</span></td></tr>`).join("")}</tbody></table>
    <ul class="acPlTrust"><li>${acL("الدفع على صفحة زين كاش نفسها، وما نحفظ بيانات الدفع.","You pay on ZainCash's own page; we keep no payment details.")}</li><li>${acL("بدون تجديد تلقائي: تدفع شهراً بشهر وقت ما تريد.","No automatic renewal: pay month by month when you want.")}</li><li>${acL("تقدّمك يبقى محفوظاً حتى لو توقف الاشتراك.","Your progress stays even if the subscription stops.")}</li></ul>
    ${hist}
    <section class="acPlFaq"><h3>${acL("أسئلة سريعة","Quick answers")}</h3>${AC_FAQ.map(q=>`<details><summary>${acL(q[0],q[1])}</summary><p>${acL(q[2],q[3])}</p></details>`).join("")}</section>`;
}

/* ---- a reminder five days before the end, and after it ---- */
function acBannerSync(){
  let b=document.getElementById("acBan"); const u=ACCT.user, days=acDays(u);
  const show=ACCT.on&&u&&!u.admin&&((u.active&&days<=5)||(!u.active&&u.paidUntil>0&&Date.now()-u.paidUntil<30*864e5));
  let shut=""; try{ shut=sessionStorage.getItem("birjis-acban")||""; }catch(e){}
  if(!show||shut===String(u.paidUntil)){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement("div"); b.id="acBan"; b.className="acBan"; b.setAttribute("role","status");
    b.addEventListener("click",e=>{ const t=e.target.closest("button"); if(!t) return; if(t.dataset.acbx){ try{ sessionStorage.setItem("birjis-acban",String(ACCT.user&&ACCT.user.paidUntil)); }catch(er){} b.remove(); } });
    const top=document.querySelector(".top"); (top&&top.parentNode?top.parentNode:document.body).insertBefore(b,top?top.nextSibling:document.body.firstChild); }
  acDir(b); b.innerHTML=`<span>${u.active?esc(ilTA("اشتراكك ينتهي بعد ","Your subscription ends in ")+acDaysTxt(days)+"."):acL("انتهى اشتراكك، والدروس المدفوعة مقفولة.","Your subscription has ended; the paid lessons are locked.")}</span><button type="button" class="btn pri" data-acplans="1">${acL("جدّد","Renew")}</button><button type="button" class="x" data-acbx="1" aria-label="${acL("إخفاء التذكير","Hide the reminder")}">×</button>`;
}

/* start: the button, the sign-in screen at once when nobody is remembered on this device, who is signed in (async), a return from ZainCash */
acBtnMount(); acGateSync(); acLoad(); acPaidReturn();
