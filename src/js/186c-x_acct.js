/* ---------- accounts and the monthly subscription in the page (prefix ac) ----------
   The site (dist/site) carries <meta name="birjis-acct">, written by tools/mksite.py: the account button talks to netlify/functions/account.mjs.
   Sign-in is an HttpOnly cookie that lasts a year (the student does not sign in again on the same device).
   Free for everybody: the 3D models, the main parts (no parent), the first AC_FREE_LESSONS lessons in book order, and every other section.
   Subscribers: every lesson, the detailed sub-parts, and Meyslon on the site's server (tier b). The Claude artifact copy has no meta tag:
   it is a demo with the free part only. This lock lives in the page (a technical visitor can lift it); serving the paid lessons from the
   server is part of splitting the page (plan step 4). Saved progress is untouched: nothing here reads or writes the atlas-/birjis-/bw- keys. */
const AC_FREE_LESSONS=25;
const AC_PRICE_USD=50;
const ACCT={on:false, user:null, cfg:{}, ready:null, loaded:false};
/* the Claude copy has no meta tag and no server: it is a PREVIEW of the sign-in screen and the subscription page (the owner, 2026-11-25:
   "let me see them in the Claude link"). There an account is kept on this device only, no password is stored, nothing is unlocked and
   paying says it happens on the website (acPreviewApi). */
try{ const m=document.querySelector('meta[name="birjis-acct"]'), c=m&&m.getAttribute("content"); ACCT.preview=!m; ACCT.on=ACCT.preview||(c!=="off"&&/^https?:$/.test(location.protocol)); ACCT.login=ACCT.preview||c==="login"; }catch(e){}
/* the last known subscription on this device (offline use for subscribers): {e: email, u: paid until} */
const acCache=v=>{ try{ if(v===undefined) return JSON.parse(localStorage.getItem("birjis-acct")||"null"); if(v===null) localStorage.removeItem("birjis-acct"); else localStorage.setItem("birjis-acct",JSON.stringify(v)); }catch(e){} return null; };
/* a deployment without the account function (a drag-and-drop of dist/site) unlocks everything rather than locking students out with no way to pay */
const acPaid=()=>{ if(!ACCT.on) return false; if(ACCT.off) return true; if(ACCT.user) return !!(ACCT.user.active||ACCT.user.admin);
  if(!ACCT.loaded||ACCT.net){ const c=acCache(); return !!(c&&c.u>Date.now()); } return false; };
/* lesson number in book order (the books in the order the site lists them) */
let AC_IDX=null;
function acLessonNo(b,i){ if(!AC_IDX){ AC_IDX={}; let n=0; Object.keys(LESSONS).forEach(k=>{ if(acC7Book(k)) return; AC_IDX[k]=n; n+=LESSONS[k].length; }); } return (AC_IDX[b]||0)+i; }   /* the Cessna books (186l) are not numbered: they have their own rule */
/* v2 (site package with <meta name="birjis-legacy" content="split">): three yearly sections. The airliner library is shared by sections 2 and 3,
   the first lesson of every book is free, and the detailed sub-parts need the section of the aircraft on screen (2 = 737, 3 = A380/747). */
ACCT.v2=!!document.querySelector('meta[name="birjis-legacy"]');
const acSecLive=n=>!!(ACCT.user&&ACCT.user.ent&&ACCT.user.ent[n]&&ACCT.user.ent[n].live);
/* one section map: which section sells each aircraft (= content/sections.json "aircraft"; tests/regression.js compares them). The section
   of an item comes from the item: a Cessna book or part (LBOOK[b].ac / PARTS[id].only "c172") is section 1 whatever is on screen; the
   airliner library is shared by sections 2 and 3 ([2,3]); an airliner sub-part belongs to the section of the airliner on screen. */
const AC_SEC={c172:1,b737:2,a380:3,b747:3};
const acC7Book=b=>!!(typeof LBOOK!=="undefined"&&LBOOK[b]&&LBOOK[b].ac==="c172");
const acC7Part=id=>!!(typeof PARTS!=="undefined"&&PARTS[id]&&PARTS[id].only==="c172");
function acSecOf(kind,a){
  if(kind==="lesson") return acC7Book(a)?1:[2,3];
  if(kind==="part"){ if(acC7Part(a)) return 1; const s=AC_SEC[typeof S!=="undefined"&&S.ac]; return s>1?s:3; }
  if(kind==="cockpit") return AC_SEC.c172;   /* only the Cessna's cockpit has subscriber modes (186k); the airliners' stay free */
  return AC_SEC[a]||0;   /* any other kind: a = the aircraft */
}
/* the owner's private review copy carries the Cessna's text itself (BIRJIS_C172.full, written by tools/pages/review_book.mjs only) */
const acC7Full=()=>!!(window.BIRJIS_C172&&window.BIRJIS_C172.full);
function acLocked(kind,a,b){
  /* a Cessna lesson (186l), b = its index. The review copy has them all. The Claude copies have the titles only, for everyone, the owner
     too (the text is not in this copy, so nothing here can open it). The website: the first lesson of each module is free (the build's
     free flag, the same rule as paid.mjs and content.mjs), the rest is section 1; an admin or an old monthly subscriber passes and the
     server decides (a 402 then shows this lock). Whether the lesson is published in this deploy at all is c7State, asked first. */
  if(kind==="lesson"&&acC7Book(a)){ if(acC7Full()) return false; if(!ACCT.v2) return true; if(acPaid()) return false;
    const l=LESSONS[a]&&LESSONS[a][b]; return !(l&&l.free)&&!acSecLive(AC_SEC.c172); }
  if(acPaid()) return false;
  /* a Cessna part: its name, ATA, group and function are free; the detailed card (186j c7Card) is section 1, in every copy */
  if(kind==="part"&&acC7Part(a)) return !acC7Full()&&!acSecLive(1);
  /* the Cessna cockpit (186k), a = its mode: explore is free; the quiz, checklist, simulation and failures are section 1, in every copy */
  if(kind==="cockpit") return a!=="explore"&&!acC7Full()&&!acSecLive(AC_SEC.c172);
  if(ACCT.v2){ if(kind==="lesson") return b>0&&!acSecLive(2)&&!acSecLive(3); if(kind==="part") return !!(PARTS[a]&&PARTS[a].parent)&&!acSecLive(typeof S!=="undefined"&&S.ac==="b737"?2:3); return false; }
  if(kind==="lesson") return acLessonNo(a,b)>=AC_FREE_LESSONS;
  if(kind==="part") return !!(PARTS[a]&&PARTS[a].parent);
  return false;
}
const AC_LOCK_ICO=`<svg class="acLk" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
/* the lock box. v2 (the website): the section that opens it, named with its yearly price from SEC_V2 (186e, = config/pricing.json; tests/
   regression.js compares them), and «الاشتراك» buys that section. sec = 1, 2 or 3 names that one section; [2,3] (the airliner library,
   the default for a lesson) names both airliner sections, as before, and buys the one on screen. Without sec: acSecOf(kind) of what is on
   screen. The Claude copies (no server) keep the demo text. dir="auto": the box takes the direction of its own text, so an English lock
   reads left to right inside the card, which stays RTL. */
function acLockHTML(kind,sec){
  const what=kind==="lesson"?ilTA("هذا الدرس للمشتركين.","This lesson is for subscribers."):kind==="cockpit"?ilTA("الاختبار وقائمة الفحص والمحاكاة والأعطال للمشتركين.","The quiz, checklist, simulation and failures are for subscribers.")
    :ilTA("تفاصيل هذه القطعة للمشتركين.","The details of this part are for subscribers.");
  if(ACCT.v2){ const s=sec==null?acSecOf(kind,kind==="part"&&typeof S!=="undefined"?S.sel:null):sec, sv=n=>SEC_V2.find(x=>x.id===n)||{id:n,ar:"",en:"",usd:""};
    let how, buy;
    if(Array.isArray(s)){ const a=sv(2), c=sv(3); how=ilTA(`ضمن اشتراك قسم بوينغ 737 (${a.usd}$ سنوياً) أو قسم A380 و747 (${c.usd}$ سنوياً).`,`Included in the Boeing 737 section ($${a.usd} a year) or the A380 + 747 section ($${c.usd} a year).`); buy=typeof S!=="undefined"&&S.ac==="b737"?2:3; }
    else { const x=sv(s); how=ilTA(`ضمن اشتراك قسم ${x.ar} (${x.usd}$ سنوياً).`,`Included in the ${x.en} section ($${x.usd} a year).`); buy=s; }
    return `<span class="acLock" role="note" dir="auto">${AC_LOCK_ICO}<b>${esc(what)}</b> <span>${esc(how)}</span> <a class="btn pri" href="/account/?buy=${buy}">${esc(ilTA("الاشتراك","Subscribe"))}</a></span>`; }
  /* the Cessna (section 1: its cockpit modes, its detailed part cards) in a Claude copy: that section is sold on the website alone. This
     copy's own plans (one monthly price, the cockpit free) are not its plans, so the box says where it is and has no button to them. */
  if(sec===AC_SEC.c172) return `<span class="acLock" role="note" dir="auto">${AC_LOCK_ICO}<b>${esc(what)}</b> <span>${esc(ilTA("ضمن اشتراك قسم سيسنا 172 على موقع بيرجس.","Part of the Cessna 172 section's subscription on the Birjis website."))}</span></span>`;
  const how=!ACCT.on?ilTA("هذه نسخة تجريبية. الاشتراك والمحتوى الكامل على موقع بيرجس.","This is a demo copy. The subscription and the full content are on the Birjis website.")
    :ilTA(`الاشتراك ${AC_PRICE_USD}$ بالشهر ويفتح كل الدروس وكل القطع.`,`The subscription is $${AC_PRICE_USD} a month and opens every lesson and every part.`);
  return `<span class="acLock" role="note" dir="auto">${AC_LOCK_ICO}<b>${esc(what)}</b> <span>${esc(how)}</span> <button type="button" class="btn pri" ${ACCT.on?'data-acplans="1"':'data-acopen="1"'}>${esc(ACCT.on?ilTA("شوف الاشتراك","See the subscription"):ilTA("عن الاشتراك","About the subscription"))}</button></span>`;
}
/* the part card (showCard, p4s): name, ATA and picture stay; description, components, fasteners and inspection are locked.
   A Cessna part has its own detail block (186j c7Card wraps this function). */
function acCardLock(id){
  const lock=acLocked("part",id), card=document.getElementById("card"); if(card) card.classList.toggle("acLocked",lock); if(!lock) return;
  const s=document.getElementById("cSum"); if(s) s.innerHTML=acLockHTML("part",acSecOf("part",id));
  ["cComp","cFx","cIns"].forEach(k=>{ const e=document.getElementById(k); if(e) e.innerHTML=""; });
}
/* after sign-in, a payment or sign-out: redraw what depends on it */
function acRefresh(){
  if(ACCT.loaded&&!ACCT.net) acCacheSet();
  try{ acGateSync(); }catch(e){}
  try{ acBannerSync(); }catch(e){}
  try{ const p=document.getElementById("acPlans"); if(p&&p.open) acPlansRender(); }catch(e){}
  try{ acBtnSync(); }catch(e){}
  try{ if(S.sel) showCard(S.sel); }catch(e){}
  try{ if(S.tab==="learn"&&LRN.el) lrnOpen(LRN.book,LRN.i,false); }catch(e){}
  try{ document.dispatchEvent(new CustomEvent("acct",{detail:ACCT.user})); }catch(e){}
}
/* every signed-in user is remembered (no sign-in screen flash on the next visit); u = paid until (0 = not subscribed) */
function acCacheSet(){ const u=ACCT.user; acCache(u?{e:u.email,u:u.active?u.paidUntil:(u.admin?Date.now()+30*864e5:0)}:null); }
const AC_PV_KEY="birjis-preview-user";
function acPvUser(v){ try{ if(v===undefined) return JSON.parse(localStorage.getItem(AC_PV_KEY)||"null"); if(v===null) localStorage.removeItem(AC_PV_KEY); else localStorage.setItem(AC_PV_KEY,JSON.stringify(v)); }catch(e){} return null; }
async function acPreviewApi(path,body){
  body=body||{}; const ok=o=>Object.assign({ok:true,status:200},o), bad=(e,s)=>({ok:false,status:s||400,error:e});
  if(path==="/api/auth/me") return ok({user:acPvUser(),config:{google:"",pay:"preview",priceIqd:0}});
  if(path==="/api/auth/register"||path==="/api/auth/login"){ const email=String(body.email||"").trim().toLowerCase();
    if(!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/.test(email)) return bad("bad_email"); if(String(body.password||"").length<8) return bad("weak_password");
    const u={email,name:String(body.name||"").trim().slice(0,80),paidUntil:0,active:false,admin:false,google:false,password:false,preview:true}; acPvUser(u); return ok({user:u}); }
  if(path==="/api/auth/logout"){ acPvUser(null); return ok({user:null}); }
  if(path==="/api/auth/history") return ok({log:[]});
  if(path.startsWith("/api/pay/")) return bad("preview_pay");
  return bad("preview_only");
}
async function acApi(path,body){
  if(ACCT.preview) return acPreviewApi(path,body);
  const o={method:body?"POST":"GET",headers:body?{"Content-Type":"application/json"}:{},credentials:"same-origin",cache:"no-store"}; if(body) o.body=JSON.stringify(body);
  let r=null, j={}; try{ r=await fetch(path,o); j=await r.json().catch(()=>({})); }catch(e){ return {ok:false,status:0,error:"network"}; }
  return Object.assign({ok:r.ok,status:r.status},j);
}
/* The owner of the Claude link gets full permissions: Claude itself says who is viewing (user.isOwner()), so no email or password
   is written into the page (anyone with the link can read the page's source). Other viewers stay in the preview. */
async function acOwnerCheck(){
  if(!ACCT.preview||!window.claude||typeof window.claude.use!=="function") return false;
  let u=null, own=false; try{ u=await window.claude.use("user"); }catch(e){ u=null; } if(!u) return false;
  try{ own=await u.isOwner(); }catch(e){ own=false; } if(!own) return false;
  ACCT.owner=true; ACCT.loaded=true; ACCT.net=false;
  ACCT.user={email:"",name:"",paidUntil:0,active:true,admin:true,google:false,password:false,preview:true,owner:true};
  acRefresh(); return true;
}
function acLoad(){
  if(!ACCT.on) return Promise.resolve(null);
  return ACCT.ready=acApi("/api/auth/me").then(r=>{ ACCT.loaded=true; ACCT.net=false;
    if(r.ok){ ACCT.user=r.user||null; ACCT.cfg=r.config||{}; acCacheSet(); } else if(r.error==="not_configured"||r.status===404||r.status===405) ACCT.off=true; else ACCT.net=true;
    acRefresh(); if(ACCT.preview) acOwnerCheck(); return ACCT.user; });
}
const AC_ERR={bad_email:["البريد غير صحيح.","That email is not valid."],weak_password:["كلمة السر لازم تكون 8 أحرف على الأقل.","The password needs at least 8 characters."],email_taken:["هذا البريد مسجّل من قبل. سجّل دخولك بدل حساب جديد.","This email already has an account. Sign in instead."],
  wrong_login:["البريد أو كلمة السر غير صحيحة.","Wrong email or password."],rate_limited:["محاولات كثيرة. انتظر شوية وحاول مرة ثانية.","Too many tries. Wait a little and try again."],network:["ما في اتصال بالخادم. تأكد من الإنترنت.","No connection to the server. Check the internet."],
  not_configured:["الحسابات غير مفعّلة بعد على هذا النشر.","Accounts are not switched on in this deployment yet."],google_invalid:["تعذّر التحقق من حساب Google.","The Google account could not be verified."],google_unreachable:["تعذّر الوصول إلى Google الآن.","Google could not be reached right now."],
  pay_off:["الدفع الإلكتروني غير مفعّل بعد. تواصل مع إدارة الموقع للاشتراك.","Online payment is not switched on yet. Contact the site to subscribe."],pay_unreachable:["تعذّر الوصول إلى زين كاش الآن.","ZainCash could not be reached right now."],pay_refused:["زين كاش رفض بدء الدفع. حاول لاحقاً.","ZainCash refused to start the payment. Try later."],
  signed_out:["سجّل دخولك أولاً.","Sign in first."],preview_pay:["هذه نسخة معاينة على Claude: الدفع الحقيقي بزين كاش يشتغل على موقع بيرجس بعد نشره.","This is a preview copy on Claude: real payment with ZainCash works on the Birjis website once it is deployed."],preview_only:["هذا يشتغل على موقع بيرجس، مو بنسخة المعاينة.","This works on the Birjis website, not in the preview copy."],no_user:["ما في حساب بهذا البريد.","No account with this email."],bad_months:["عدد أشهر غير صحيح.","Wrong number of months."]};
const acErr=c=>{ const m=AC_ERR[c]; return m?ilTA(m[0],m[1]):ilTA("صار خطأ. حاول مرة ثانية.","Something went wrong. Try again."); };
const acDate=t=>{ try{ return new Date(t).toLocaleDateString(IL.lang==="en"?"en-GB":"ar-IQ",{year:"numeric",month:"long",day:"numeric"}); }catch(e){ return new Date(t).toISOString().slice(0,10); } };

/* ---- the header button and the dialog ---- */
function acBtnSync(){
  const b=document.getElementById("acBtn"); if(!b) return; const u=ACCT.user;
  b.dataset.state=!ACCT.on?"demo":u?(acPaid()?"paid":"in"):"out";
  b.setAttribute("aria-label",!ACCT.on?ilTA("الحساب (نسخة تجريبية)","Account (demo copy)"):u?ilTA("حسابك","Your account"):ilTA("تسجيل الدخول","Sign in"));
}
function acBtnMount(){
  if(document.getElementById("acBtn")) return; const host=document.getElementById("ilLangBtn")||document.getElementById("uiTheme"); if(!host) return;
  const b=document.createElement("button"); b.type="button"; b.id="acBtn"; b.className="uiTheme acBtn";
  b.innerHTML=`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg><i class="acDot" aria-hidden="true"></i>`;
  b.addEventListener("click",()=>acOpen()); host.parentNode.insertBefore(b,host.nextSibling); acBtnSync();
}
function acDlg(){
  let d=document.getElementById("acDlg"); if(d) return d;
  d=document.createElement("dialog"); d.id="acDlg"; d.className="acDlg"; d.setAttribute("aria-labelledby","acDlgT");
  d.addEventListener("click",e=>{ if(e.target===d) d.close(); });
  d.addEventListener("submit",acSubmit); d.addEventListener("click",acClick); document.body.appendChild(d); return d;
}
let acMode="login";
function acOpen(mode){ if(mode) acMode=mode; const d=acDlg(); acRender(); if(!d.open) try{ d.showModal(); }catch(e){ d.setAttribute("open",""); } const f=d.querySelector("input,button.pri"); if(f) f.focus(); }
function acRender(msg){
  const d=acDlg(), u=ACCT.user, L=(a,e)=>esc(ilTA(a,e));
  const head=`<header><h2 id="acDlgT">${!ACCT.on?L("بيرجس: الحساب والاشتراك","Birjis: account and subscription"):u?L("حسابك","Your account"):acMode==="new"?L("حساب جديد","New account"):L("تسجيل الدخول","Sign in")}</h2><button type="button" class="x" data-acx="1" aria-label="${L("إغلاق","Close")}">×</button></header>`;
  const note=msg?`<p class="acMsg" role="alert">${esc(msg)}</p>`:"";
  let body="";
  if(!ACCT.on) body=`<p>${L("هذه نسخة تجريبية من بيرجس: بيها الـ3D والأجزاء الرئيسية وأول 25 درس، وكل الأقسام الثانية.","This is a demo copy of Birjis: the 3D models, the main parts, the first 25 lessons and every other section.")}</p><p>${L(`الحساب والاشتراك (${AC_PRICE_USD}$ بالشهر) على موقع بيرجس، ويفتحون كل الدروس وكل القطع:`,`The account and the subscription ($${AC_PRICE_USD} a month) are on the Birjis website and open every lesson and every part:`)} <b dir="ltr">birjis3.netlify.app</b></p>`;
  else if(ACCT.off) body=`<p>${L("الحسابات غير مفعّلة بعد على هذا النشر.","Accounts are not switched on in this deployment yet.")}</p>`;
  else if(!u){
    const g=ACCT.cfg.google?`<div class="acG" id="acG"></div><p class="acOr"><span>${L("أو بالبريد","or with email")}</span></p>`:"";
    body=`${g}<form class="acForm" data-acf="${acMode}">
      <label>${L("البريد الإلكتروني","Email")}<input name="email" type="email" autocomplete="email" required maxlength="254" dir="ltr"></label>
      ${acMode==="new"?`<label>${L("الاسم (اختياري)","Name (optional)")}<input name="name" autocomplete="name" maxlength="80"></label>`:""}
      <label>${L("كلمة السر","Password")}<input name="password" type="password" autocomplete="${acMode==="new"?"new-password":"current-password"}" required minlength="8" maxlength="200" dir="ltr"></label>
      <button type="submit" class="btn pri">${acMode==="new"?L("أنشئ الحساب","Create the account"):L("دخول","Sign in")}</button></form>
      <p class="acSw">${acMode==="new"?`${L("عندك حساب؟","Have an account?")} <button type="button" class="lnk" data-acm="login">${L("سجّل دخولك","Sign in")}</button>`:`${L("ما عندك حساب؟","No account?")} <button type="button" class="lnk" data-acm="new">${L("أنشئ حساباً","Create one")}</button>`}</p>
      <p class="status">${L("يبقى دخولك محفوظاً على هذا الجهاز سنة. نحفظ بريدك فقط لحسابك واشتراكك، وكلمة السر تُحفظ مشفّرة. تقدّمك بالدروس يبقى على جهازك.","You stay signed in on this device for a year. We keep your email only for your account and subscription; the password is stored hashed. Your lesson progress stays on your device.")}</p>`;
  } else {
    const st=u.owner?L("صاحب الموقع: صلاحيات كاملة","Site owner: full permissions"):acPaid()?(u.admin&&!u.active?L("مدير الموقع","Site admin"):L("مشترك حتى ","Subscribed until ")+esc(acDate(u.paidUntil))):(u.paidUntil?L("انتهى اشتراكك في ","Your subscription ended on ")+esc(acDate(u.paidUntil)):L("غير مشترك","Not subscribed"));
    const pay=`<button type="button" class="btn pri" data-acplans="1">${acPaid()?L("الاشتراك والفواتير","Subscription and payments"):L(`اشترك (${AC_PRICE_USD}$ بالشهر)`,`Subscribe ($${AC_PRICE_USD} a month)`)}</button>`;
    /* the Claude copy's owner (acOwnerCheck: no server, no account). The site's owner (the owner code, the server sets user.owner) gets the
       normal account view below: e-mail, password, sign-out and the admin tools */
    if(u.owner&&u.preview){ const c7a=typeof c7OwnerAbsent==="function"&&c7OwnerAbsent();
      body=`<p class="acState" data-paid="true">${L("صاحب الموقع: صلاحيات كاملة","Site owner: full permissions")}</p><p>${c7a?L("Claude يتعرّف عليك تلقائياً لأنك صاحب هذا الرابط، فدروس المكتبة والقطع مفتوحة لك بدون كلمة سر. نص دروس سيسنا 172 وبطاقات قطعها ونصوص قمرتها مو بهذا الرابط العام (عناوينها فقط): هي في نسختك الخاصة الكاملة. الزوار الآخرون يشوفون نسخة المعاينة.","Claude recognises you automatically as the owner of this link, so the library lessons and the parts are open to you with no password. The Cessna 172 lessons' text, part cards and cockpit texts are not in this public link (titles only): they are in your private full copy. Other visitors see the preview copy."):L("Claude يتعرّف عليك تلقائياً لأنك صاحب هذا الرابط، فكل الدروس والقطع مفتوحة لك بدون كلمة سر. الزوار الآخرون يشوفون نسخة المعاينة.","Claude recognises you automatically as the owner of this link, so every lesson and part is open to you with no password. Other visitors see the preview copy.")}</p>${pay}`; d.innerHTML=head+note+`<div class="acBody">${body}</div>`; acDir(d); return; }
    body=`<p class="acWho"><b dir="ltr">${esc(u.email)}</b>${u.name?` · ${esc(u.name)}`:""}</p><p class="acState" data-paid="${acPaid()}">${st}</p>${pay}
      <details class="acMore"><summary>${L("كلمة السر والخروج","Password and signing out")}</summary>
        <form class="acForm" data-acf="pw">${u.password?`<label>${L("كلمة السر الحالية","Current password")}<input name="old" type="password" autocomplete="current-password" required dir="ltr"></label>`:""}<label>${L("كلمة سر جديدة","New password")}<input name="password" type="password" autocomplete="new-password" required minlength="8" maxlength="200" dir="ltr"></label><button type="submit" class="btn">${L("غيّر كلمة السر","Change the password")}</button></form>
        <div class="acRow"><button type="button" class="btn" data-acout="1">${L("تسجيل الخروج","Sign out")}</button><button type="button" class="btn" data-acout="all">${L("الخروج من كل الأجهزة","Sign out everywhere")}</button></div></details>
      ${u.admin?acAdminHTML():""}`;
  }
  if(typeof acDir==="function") acDir(d); d.innerHTML=head+note+`<div class="acBody">${body}</div>`;
  if(ACCT.on&&!ACCT.user&&ACCT.cfg.google) acGoogle(d.querySelector("#acG"));
}
function acAdminHTML(){
  /* with v2 sections on sale the months are gone from here (the server answers 410); sections are granted in /admin/ */
  const L=(a,e)=>esc(ilTA(a,e));
  return `<details class="acAdmin" open><summary>${L("صفحة الإدارة","Admin")}</summary><form class="acForm" data-acf="admin"><label>${L("بريد الطالب","Student email")}<input name="email" type="email" required dir="ltr"></label>
    <div class="acRow"><button type="submit" class="btn" name="do" value="find">${L("ابحث","Find")}</button>${ACCT.v2&&ACCT.cfg.v2sales?"":`<button type="submit" class="btn pri" name="do" value="1">${L("+ شهر","+1 month")}</button><button type="submit" class="btn" name="do" value="3">${L("+ 3 أشهر","+3 months")}</button><button type="submit" class="btn" name="do" value="12">${L("+ سنة","+1 year")}</button><button type="submit" class="btn" name="do" value="-1">${L("− شهر","−1 month")}</button>`}<button type="submit" class="btn" name="do" value="reset">${L("كلمة سر مؤقتة","Temporary password")}</button></div></form>
    <div id="acAdminOut" class="status" aria-live="polite"></div><button type="button" class="btn" data-acusers="1">${L("قائمة المشتركين","List of accounts")}</button></details>`;
}
async function acSubmit(e){
  const f=e.target.closest("form[data-acf]"); if(!f) return; e.preventDefault();
  const k=f.dataset.acf, v=Object.fromEntries(new FormData(f)), btn=e.submitter||f.querySelector("[type=submit]"); if(btn) btn.disabled=true;
  try{
    if(k==="login"||k==="new"){ const r=await acApi(k==="new"?"/api/auth/register":"/api/auth/login",{email:v.email,password:v.password,name:v.name||""});
      if(r.ok){ ACCT.user=r.user; acRefresh(); acRender(ilTA("أهلاً! دخولك محفوظ على هذا الجهاز.","Welcome! You stay signed in on this device.")); } else acRender(acErr(r.error)); return; }
    if(k==="pw"){ const r=await acApi("/api/auth/password",{old:v.old||"",password:v.password}); acRender(r.ok?ilTA("تغيّرت كلمة السر، وخرجت الأجهزة الثانية.","Password changed; other devices are signed out."):acErr(r.error)); return; }
    if(k==="admin"){ const what=btn&&btn.value||"find", out=document.getElementById("acAdminOut");
      const r=what==="find"?await acApi("/api/admin/find",{email:v.email}):what==="reset"?await acApi("/api/admin/reset",{email:v.email}):await acApi("/api/admin/grant",{email:v.email,months:+what});
      if(out) out.textContent=!r.ok?acErr(r.error):(r.user.email+" · "+(r.user.active?ilTA("مشترك حتى ","subscribed until ")+acDate(r.user.paidUntil):ilTA("غير مشترك","not subscribed"))+(r.password?" · "+ilTA("كلمة السر المؤقتة: ","temporary password: ")+r.password:"")); return; }
  } finally{ if(btn&&btn.isConnected) btn.disabled=false; }
}
async function acClick(e){
  const t=e.target.closest("button"); if(!t) return;
  if(t.dataset.acx){ acDlg().close(); return; }
  if(t.dataset.acm){ acMode=t.dataset.acm; acRender(); return; }
  if(t.dataset.acout){ const r=await acApi("/api/auth/logout",{everywhere:t.dataset.acout==="all"}); if(r.ok){ ACCT.user=null; acRefresh(); acMode="login"; acRender(ilTA("خرجت من حسابك.","You are signed out.")); } else acRender(acErr(r.error)); return; }
  if(t.dataset.acpay){ t.disabled=true; const r=await acApi("/api/pay/zaincash/start",{lang:IL.lang}); if(r.ok&&r.url&&/^https:\/\/[a-z0-9.-]*zaincash\.iq\//.test(r.url)) location.href=r.url; else { t.disabled=false; acRender(acErr(r.error)); } return; }
  if(t.dataset.acusers){ const r=await acApi("/api/admin/users"), out=document.getElementById("acAdminOut"); if(out) out.textContent=r.ok?r.users.map(u=>u.email+(u.active?" ✓ "+acDate(u.paidUntil):"")).join(" · ")+` (${r.total})`:acErr(r.error); return; }
}
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-acopen]"); if(b){ e.preventDefault(); acOpen(ACCT.user?undefined:"login"); return; }
  const p=e.target.closest&&e.target.closest("[data-acplans]"); if(p){ e.preventDefault(); const d=document.getElementById("acDlg"); if(d&&d.open) d.close(); acPlansOpen(); } });
/* Google sign-in: Google's script is loaded only when the dialog is open and the site has a Google client id */
let acGsi=null;
function acGoogle(host){
  if(!host) return;
  const draw=()=>{ try{ google.accounts.id.initialize({client_id:ACCT.cfg.google,callback:async res=>{ const r=await acApi("/api/auth/google",{credential:res.credential}); if(r.ok){ ACCT.user=r.user; acRefresh(); const d=document.getElementById("acDlg"); if(d&&d.open) acRender(ilTA("أهلاً! دخولك محفوظ على هذا الجهاز.","Welcome! You stay signed in on this device.")); } else if(!acGateMsg(acErr(r.error))) acRender(acErr(r.error)); }});
    google.accounts.id.renderButton(host,{theme:"outline",size:"large",text:"continue_with",locale:IL.lang==="en"?"en":"ar",width:Math.min(320,host.clientWidth||320)}); }catch(e){ host.textContent=acErr("google_unreachable"); } };
  if(window.google&&google.accounts&&google.accounts.id){ draw(); return; }
  if(!acGsi) acGsi=new Promise((ok,no)=>{ const s=document.createElement("script"); s.src="https://accounts.google.com/gsi/client"; s.async=true; s.onload=ok; s.onerror=no; document.head.appendChild(s); });
  acGsi.then(draw,()=>{ acGsi=null; host.textContent=acErr("google_unreachable"); });
}
/* back from ZainCash: /?paid=1 | 0 | bad */
function acPaidReturn(){
  let q=""; try{ q=new URLSearchParams(location.search).get("paid")||""; }catch(e){} if(!q) return;
  try{ const u=new URL(location.href); u.searchParams.delete("paid"); history.replaceState(null,"",u.pathname+u.search+u.hash); }catch(e){}
  (ACCT.ready||Promise.resolve()).then(()=>acPlansOpen(q==="1"?ilTA("تم الدفع، شكراً! اشتراكك فعّال الآن.","Paid, thank you! Your subscription is active now."):q==="0"?ilTA("لم يكتمل الدفع. ما انسحب منك شي، وتكدر تحاول مرة ثانية.","The payment did not go through. Nothing was charged; you can try again."):ilTA("تعذّر التحقق من الدفع. إذا انسحب المبلغ تواصل مع الموقع.","The payment could not be verified. If you were charged, contact the site.")));
}
document.addEventListener("il-lang",()=>{ acBtnSync(); const d=document.getElementById("acDlg"); if(d&&d.open) acRender(); });
ilExtra([["هذا الدرس للمشتركين.","This lesson is for subscribers."],["تفاصيل هذه القطعة للمشتركين.","The details of this part are for subscribers."],
  ["الاختبار وقائمة الفحص والمحاكاة والأعطال للمشتركين.","The quiz, checklist, simulation and failures are for subscribers."],["ضمن اشتراك قسم سيسنا 172 على موقع بيرجس.","Part of the Cessna 172 section's subscription on the Birjis website."]]);
