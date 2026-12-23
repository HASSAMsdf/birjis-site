/* ---------- sign-in screen first, and the reminder before a section closes (prefix ac) ----------
   Sign-in screen: on the website with "login" accounts (meta birjis-acct content="login", from site.config.json), a visitor who is
   not signed in sees it before anything else. Signed in once = never again on that device (cookie for a year + the birjis-acct note,
   so it does not even flash). The Claude preview copy (no birjis-acct meta, so ACCT.login comes from ACCT.preview) shows it too, marked
   «نسخة معاينة», with a preview account kept on that device only (birjis-preview-user, acPreviewApi in 186c), except for the owner of
   the Claude link, whom acOwnerCheck (186c) lets straight in. Not shown when the account function is missing (fail-open).
   There is no subscription page and no price (the owner, 2026-12-22): sections open with a code, entered in the account window (186c). */
const acL=(a,e)=>esc(ilTA(a,e));
const acSignedHint=()=>{ const c=acCache(); return !!(c&&c.e); };
/* windows appended to <body> sit outside the page's dir="rtl" container: give each one the active direction */
function acDir(el){ if(!el) return el; const en=typeof IL!=="undefined"&&IL.lang==="en"; el.dir=en?"ltr":"rtl"; el.lang=en?"en":"ar"; return el; }
const acDaysTxt=n=>ilTA(arCount(n,"يوم واحد","يومان","أيام","يوماً"),`${n} day${n===1?"":"s"}`);

/* ---- the sign-in screen ---- */
let acGateEl=null, acGateMode="login", acGateInert=[];
/* the website (meta birjis-acct, from tools/mksite.py) has the policy pages the screen links (/privacy/, /terms/: tools/pages/build.mjs);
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
    <p class="acGateSub">${acL("سيسنا 172 تفاعلية ثلاثية الأبعاد لطلبة الطيران، ودروس، ومحاكي طيران. تسجّل مرة وحدة ويبقى دخولك محفوظاً على هذا الجهاز.","An interactive 3D Cessna 172 for aviation students, lessons and a flight simulator. Sign in once and you stay signed in on this device.")}</p>
    ${ACCT.preview?`<p class="acPv">${acL("نسخة معاينة على Claude: الحساب هنا يُحفظ على هذا الجهاز فقط ولا تُحفظ كلمة السر. الدخول والأكواد على موقع بيرجس.","Preview copy on Claude: the account here is kept on this device only and no password is stored. Real sign-in and codes are on the Birjis website.")}</p>`:""}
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
    <p class="acGateFree">${acL("الحساب مجاني، وبيه المجسّم وأسماء القطع. الدروس وتفاصيل القطع تنفتح بكود تفعيل تستلمه من إدارة بيرجس.","The account is free, with the 3D model and the names of the parts. The lessons and the details of the parts open with an activation code from Birjis.")}</p>
    <div class="acGateFt"><div class="acLangSw" role="group" aria-label="${acL("لغة الموقع","Site language")}"><button type="button" data-acglang="ar" lang="ar" aria-pressed="${IL.lang!=="en"}">العربية</button><button type="button" data-acglang="en" lang="en" aria-pressed="${IL.lang==="en"}">English</button></div>
      <p class="status">${acL("للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة. نحفظ بريدك لحسابك فقط، وكلمة السر تُحفظ مشفّرة.","For educational use only, not for operation or maintenance. We keep your email only for your account; the password is stored hashed.")}</p>
      ${acSitePages()?`<nav class="acGateLinks" aria-label="${acL("السياسات","Policies")}"><a href="/privacy/">${acL("الخصوصية","Privacy")}</a><a href="/terms/">${acL("الشروط","Terms")}</a></nav>`:""}</div>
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
document.addEventListener("il-lang",()=>{ if(acGateEl) acGateRender(); acBannerSync(); });

/* ---- a reminder in the last five days of a section opened for a limited time (most codes open it for good) ---- */
function acBannerSync(){
  let b=document.getElementById("acBan"); const u=ACCT.user, now=Date.now();
  const e=ACCT.on&&u&&!u.admin?acOpenSecs(u).filter(x=>!x.forever&&Date.parse(x.until)-now<=5*864e5).sort((a,c)=>Date.parse(a.until)-Date.parse(c.until))[0]:null, key=e?e.id+" "+e.until:"";
  let shut=""; try{ shut=sessionStorage.getItem("birjis-acban")||""; }catch(er){}
  if(!e||shut===key){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement("div"); b.id="acBan"; b.className="acBan"; b.setAttribute("role","status");
    b.addEventListener("click",ev=>{ const t=ev.target.closest("button"); if(t&&t.dataset.acbx){ try{ sessionStorage.setItem("birjis-acban",b.dataset.key||""); }catch(er){} b.remove(); } });
    const top=document.querySelector(".top"); (top&&top.parentNode?top.parentNode:document.body).insertBefore(b,top?top.nextSibling:document.body.firstChild); }
  const days=Math.max(1,Math.ceil((Date.parse(e.until)-now)/864e5)), n=acSecNames([e.id]);
  acDir(b); b.dataset.key=key; b.innerHTML=`<span>${esc(ilTA(`قسم ${n} ينقفل بعد ${acDaysTxt(days)}. اطلب كوداً جديداً من إدارة بيرجس.`,`The ${n} section closes in ${acDaysTxt(days)}. Ask Birjis for a new code.`))}</span><button type="button" class="btn pri" data-accode="1">${acL("عندي كود","I have a code")}</button><button type="button" class="x" data-acbx="1" aria-label="${acL("إخفاء التذكير","Hide the reminder")}">×</button>`;
}

/* start: the button, the sign-in screen at once when nobody is remembered on this device, who is signed in (async) */
acBtnMount(); acGateSync(); acLoad();
