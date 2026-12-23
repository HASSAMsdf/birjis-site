/* ---------- accounts and activation codes in the page (prefix ac) ----------
   The site (dist/site) carries <meta name="birjis-acct">, written by tools/mksite.py: the account button talks to netlify/functions/account.mjs.
   Sign-in is an HttpOnly cookie that lasts a year (the student does not sign in again on the same device).
   The owner's decision (2026-12-22): nobody pays or subscribes here. The owner gives a student a code; the student signs in and enters it
   once (/api/redeem), and the sections it opens stay on the account. No lesson is free. Open to everybody: the 3D models, the names and
   functions of the main parts, the cockpit's explore mode and every other section.
   This file only draws the lock: the locked text itself is not in the website's page, the server sends it to an account that has the
   section (content.mjs), and no code and no list of codes is ever in the page. The Claude artifact copy has no meta tag and no server. */
const ACCT={on:false, user:null, cfg:{}, ready:null, loaded:false};
/* the Claude copy has no meta tag and no server: it is a PREVIEW of the sign-in screen and the account window (the owner, 2026-11-25:
   "let me see them in the Claude link"). There an account is kept on this device only, no password is stored, nothing is unlocked and
   a code says it works on the website (acPreviewApi). */
try{ const m=document.querySelector('meta[name="birjis-acct"]'), c=m&&m.getAttribute("content"); ACCT.preview=!m; ACCT.on=ACCT.preview||(c!=="off"&&/^https?:$/.test(location.protocol)); ACCT.login=ACCT.preview||c==="login"; }catch(e){}
/* the last known account on this device (no sign-in screen flash on the next visit): {e: email, u: full access until} */
const acCache=v=>{ try{ if(v===undefined) return JSON.parse(localStorage.getItem("birjis-acct")||"null"); if(v===null) localStorage.removeItem("birjis-acct"); else localStorage.setItem("birjis-acct",JSON.stringify(v)); }catch(e){} return null; };
/* a deployment without the account function (a drag-and-drop of dist/site) unlocks everything rather than locking students out with no way in */
const acPaid=()=>{ if(!ACCT.on) return false; if(ACCT.off) return true; if(ACCT.user) return !!(ACCT.user.active||ACCT.user.admin);
  if(!ACCT.loaded||ACCT.net){ const c=acCache(); return !!(c&&c.u>Date.now()); } return false; };
/* v2 (site package with <meta name="birjis-legacy" content="split">): three sections, each opened by a code. The library's lessons open
   with any of the three (the owner's decision, 2026-12-23), and the airliners' detailed sub-parts need the section of the aircraft on screen (2 = 737, 3 = A380/747). */
ACCT.v2=!!document.querySelector('meta[name="birjis-legacy"]');
const acSecLive=n=>!!(ACCT.user&&ACCT.user.ent&&ACCT.user.ent[n]&&ACCT.user.ent[n].live);
/* one section map: which section opens each aircraft (= content/sections.json "aircraft"; tests/regression.js compares them). The section
   of an item comes from the item: a Cessna book or part (LBOOK[b].ac / PARTS[id].only "c172") is section 1 whatever is on screen; a
   library lesson opens with any section (AC_LIB, = content.mjs libSecs); an airliner sub-part belongs to the section of the airliner on screen. */
const AC_SEC={c172:1,b737:2,a380:3,b747:3}, AC_LIB=[1,2,3];
const acC7Book=b=>!!(typeof LBOOK!=="undefined"&&LBOOK[b]&&LBOOK[b].ac==="c172");
const acC7Part=id=>!!(typeof PARTS!=="undefined"&&PARTS[id]&&PARTS[id].only==="c172");
function acSecOf(kind,a){
  if(kind==="lesson") return acC7Book(a)?1:AC_LIB;
  if(kind==="part"){ if(acC7Part(a)) return 1; const s=AC_SEC[typeof S!=="undefined"&&S.ac]; return s>1?s:3; }
  if(kind==="cockpit") return AC_SEC.c172;   /* only the Cessna's cockpit has locked modes (186k); the airliners' stay free */
  return AC_SEC[a]||0;   /* any other kind: a = the aircraft */
}
/* the owner's private review copy carries the Cessna's text itself (BIRJIS_C172.full, written by tools/pages/review_book.mjs only) */
const acC7Full=()=>!!(window.BIRJIS_C172&&window.BIRJIS_C172.full);
function acLocked(kind,a,b){
  /* a Cessna lesson (186l), b = its index. The review copy has them all. The Claude copies have the titles only, for everyone, the owner
     too (the text is not in this copy, so nothing here can open it). The website: every lesson is section 1 (the build's free flag is
     false for all: config/access.json, the same rule as paid.mjs and content.mjs); an admin passes and the server decides (a 402 then
     shows this lock). Whether the lesson is published in this deploy at all is c7State, asked first. */
  if(kind==="lesson"&&acC7Book(a)){ if(acC7Full()) return false; if(!ACCT.v2) return true; if(acPaid()) return false;
    const l=LESSONS[a]&&LESSONS[a][b]; return !(l&&l.free)&&!acSecLive(AC_SEC.c172); }
  if(acPaid()) return false;
  /* a Cessna part: its name, ATA, group and function are free; the detailed card (186j c7Card) is section 1, in every copy */
  if(kind==="part"&&acC7Part(a)) return !acC7Full()&&!acSecLive(1);
  /* the Cessna cockpit (186k), a = its mode: explore is free; the quiz, checklist, simulation and failures are section 1, in every copy */
  if(kind==="cockpit") return a!=="explore"&&!acC7Full()&&!acSecLive(AC_SEC.c172);
  if(ACCT.v2){ if(kind==="lesson") return !AC_LIB.some(acSecLive); if(kind==="part") return !!(PARTS[a]&&PARTS[a].parent)&&!acSecLive(typeof S!=="undefined"&&S.ac==="b737"?2:3); return false; }
  if(kind==="lesson") return true;
  if(kind==="part") return !!(PARTS[a]&&PARTS[a].parent);
  return false;
}
const AC_LOCK_ICO=`<svg class="acLk" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
/* the lock box: what is locked, which section's code opens it, and «عندي كود» (the account window, or sign-in first). sec = 1, 2 or 3 names
   that one section; AC_LIB (a library lesson, the default for a lesson) says the Cessna's code, or any section's when the airliners show. Without sec: acSecOf(kind) of what
   is on screen. The Claude copies have no server to check a code, so their box has no button. dir="auto": the box takes the direction of
   its own text, so an English lock reads left to right inside the card, which stays RTL. */
const AC_LOCK={lesson:["هذا الدرس يحتاج كود تفعيل.","This lesson needs an activation code."],cockpit:["الاختبار وقائمة الفحص والمحاكاة والأعطال تحتاج كود تفعيل.","The quiz, checklist, simulation and failures need an activation code."],
  part:["تفاصيل هذه القطعة تحتاج كود تفعيل.","The details of this part need an activation code."],
  how:["تكتب الكود مرة وحدة، ويبقى القسم مفتوح على حسابك.","You enter the code once, and the section stays open on your account."],
  prev:["هذه نسخة معاينة، والأكواد تتفعّل على موقع بيرجس.","This is a preview copy; codes are activated on the Birjis website."]};
const acLockSec=x=>[`يفتحه كود قسم ${x.ar}.`,`The ${x.en} section's code opens it.`], AC_LOCK_LIB=JETS?["يفتحه كود أي قسم: سيسنا 172 أو بوينغ 737 أو A380 و747.","The code of any section opens it: Cessna 172, Boeing 737, or A380 + 747."]:["يفتحه كود قسم سيسنا 172.","The Cessna 172 section's code opens it."];
function acLockHTML(kind,sec){
  const T=p=>esc(ilTA(p[0],p[1])), s=sec==null?acSecOf(kind,kind==="part"&&typeof S!=="undefined"?S.sel:null):sec, x=Array.isArray(s)?null:SEC_V2.find(v=>v.id===s&&acVis(v.ac));
  return `<span class="acLock" role="note" dir="auto">${AC_LOCK_ICO}<b>${T(AC_LOCK[kind]||AC_LOCK.part)}</b> <span>${T(x?acLockSec(x):AC_LOCK_LIB)} ${T(ACCT.v2?AC_LOCK.how:AC_LOCK.prev)}</span>${ACCT.v2?` <button type="button" class="btn pri" data-accode="1">${esc(ilTA("عندي كود","I have a code"))}</button>`:""}</span>`;
}
/* the part card (showCard, p4s): name, ATA and picture stay; description, components, fasteners and inspection are locked.
   A Cessna part has its own detail block (186j c7Card wraps this function). */
function acCardLock(id){
  const lock=acLocked("part",id), card=document.getElementById("card"); if(card) card.classList.toggle("acLocked",lock); if(!lock) return;
  const s=document.getElementById("cSum"); if(s) s.innerHTML=acLockHTML("part",acSecOf("part",id));
  ["cComp","cFx","cIns"].forEach(k=>{ const e=document.getElementById(k); if(e) e.innerHTML=""; });
}
/* after sign-in, an activated code or sign-out: redraw what depends on it */
function acRefresh(){
  if(ACCT.loaded&&!ACCT.net) acCacheSet();
  try{ acGateSync(); }catch(e){}
  try{ acBannerSync(); }catch(e){}
  try{ acBtnSync(); }catch(e){}
  try{ if(S.sel) showCard(S.sel); }catch(e){}
  try{ if(S.tab==="learn"&&LRN.el) lrnOpen(LRN.book,LRN.i,false); }catch(e){}
  try{ document.dispatchEvent(new CustomEvent("acct",{detail:ACCT.user})); }catch(e){}
}
/* every signed-in user is remembered (no sign-in screen flash on the next visit); u = full access until (0 = by section, or none) */
function acCacheSet(){ const u=ACCT.user; acCache(u?{e:u.email,u:u.active?u.paidUntil:(u.admin?Date.now()+30*864e5:0)}:null); }
const AC_PV_KEY="birjis-preview-user";
function acPvUser(v){ try{ if(v===undefined) return JSON.parse(localStorage.getItem(AC_PV_KEY)||"null"); if(v===null) localStorage.removeItem(AC_PV_KEY); else localStorage.setItem(AC_PV_KEY,JSON.stringify(v)); }catch(e){} return null; }
async function acPreviewApi(path,body){
  body=body||{}; const ok=o=>Object.assign({ok:true,status:200},o), bad=(e,s)=>({ok:false,status:s||400,error:e});
  if(path==="/api/auth/me") return ok({user:acPvUser(),config:{google:"",codes:true}});
  if(path==="/api/auth/register"||path==="/api/auth/login"){ const email=String(body.email||"").trim().toLowerCase();
    if(!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/.test(email)) return bad("bad_email"); if(String(body.password||"").length<8) return bad("weak_password");
    const u={email,name:String(body.name||"").trim().slice(0,80),paidUntil:0,active:false,admin:false,google:false,password:false,preview:true}; acPvUser(u); return ok({user:u}); }
  if(path==="/api/auth/logout"){ acPvUser(null); return ok({user:null}); }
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
  signed_out:["سجّل دخولك أولاً.","Sign in first."],preview_only:["هذا يشتغل على موقع بيرجس، مو بنسخة المعاينة.","This works on the Birjis website, not in the preview copy."],no_user:["ما في حساب بهذا البريد.","No account with this email."]};
/* the answers of /api/redeem (the same words as site/v2/common.js REDEEM_MSG) */
const AC_CODE={invalid:["الكود غلط. تأكد من الحروف والأرقام وجرّب مرة ثانية.","That code is wrong. Check the letters and digits and try again."],
  used:["هذا الكود مفعّل على حساب ثاني. كل كود لطالب واحد.","This code is already active on another account. Each code is for one student."],
  revoked:["هذا الكود ملغي. راسل إدارة بيرجس.","This code has been cancelled. Contact Birjis."],
  expired:["انتهت مدة هذا الكود. اطلب كوداً جديداً من إدارة بيرجس.","This code has expired. Ask Birjis for a new one."],
  already_yours:["هذا الكود مفعّل على حسابك من قبل.","This code is already active on your account."],
  already_open:["القسم مفتوح على حسابك على طول، فما استعملنا هذا الكود.","The section is already open on your account for good, so this code was not used."],
  not_configured:["الأكواد غير مفعّلة بعد على الموقع.","Codes are not switched on on this site yet."],
  signin:["سجّل دخولك أولاً، وبعدها اكتب الكود.","Sign in first, then enter the code."]};
function acCodeMsg(r){
  if(r.error==="slow_down"){ const n=Math.max(1,r.retry_min|0||15); return ilTA(`محاولات كثيرة. انتظر ${arCount(n,"دقيقة واحدة","دقيقتين","دقائق","دقيقة")} وجرّب مرة ثانية.`,`Too many tries. Wait ${n} minute${n===1?"":"s"} and try again.`); }
  const m=AC_CODE[r.error]; if(!m) return acErr(r.error);
  return ilTA(m[0],m[1])+(r.error==="invalid"&&r.left!=null?" "+(r.left>0?ilTA(`باقي لك ${arCount(r.left,"محاولة وحدة","محاولتين","محاولات","محاولة")}.`,`${r.left} ${r.left===1?"try":"tries"} left.`):ilTA("هذي آخر محاولة، انتظر ربع ساعة.","That was the last try; wait 15 minutes.")):""); }
/* a section of a hidden aircraft (000-visible.js) goes by what it still opens on the site: the library lessons */
const acSecNames=l=>[...new Set(l.map(n=>{ const x=SEC_V2.find(v=>v.id===+n); return x?acVis(x.ac)?ilTA(x.ar,x.en):ilTA("دروس المكتبة","Library lessons"):n; }))].join(ilTA(" و"," and "));
function acCodeDone(r){ if(r.kind==="owner") return ilTA("تم! حسابك صار حساب صاحب الموقع.","Done! Your account is now the site owner's.");
  /* an end for each section, or one for all; the year 9999 = for ever. One date for all of them is said once, else each section with its own */
  const l=r.sections||[r.section_id], ex=r.expires_at||{}, at=n=>typeof ex==="object"?ex[n]:ex, end=n=>r.forever||!at(n)||Date.parse(at(n))>=Date.parse("9999-12-31")?"":ilTA(" حتى "," until ")+acDate(at(n)), same=l.every(n=>end(n)===end(l[0])), many=new Set(l.map(n=>acSecNames([n]))).size>1;
  return ilTA("تم! ","Done! ")+(same?ilTA(`${many?"انفتحت الأقسام:":"انفتح قسم"} ${acSecNames(l)} على حسابك`,`Open on your account: ${acSecNames(l)}`)+end(l[0])
    :ilTA("انفتح على حسابك: ","Open on your account: ")+[...new Set(l.map(n=>acSecNames([n])+end(n)))].join(ilTA("، ",", ")))+"."; }
const acErr=c=>{ const m=AC_ERR[c]; return m?ilTA(m[0],m[1]):ilTA("صار خطأ. حاول مرة ثانية.","Something went wrong. Try again."); };
const acDate=t=>{ try{ return new Date(t).toLocaleDateString(IL.lang==="en"?"en-GB":"ar-IQ-u-nu-latn",{year:"numeric",month:"long",day:"numeric"}); }catch(e){ return new Date(t).toISOString().slice(0,10); } };

/* the sections open on an account now: [{id, forever, until}] (user.ent, from the server) */
const acOpenSecs=u=>Object.entries(u&&u.ent||{}).filter(([,e])=>e&&e.live).map(([id,e])=>({id:+id,forever:!!e.forever,until:e.expires_at}));
/* the same, one row for each name: the hidden sections 2 and 3 are both «the library lessons», and those open with any section (acLocked), so
   the library's row says the latest of the three ends */
const acOpenRows=u=>{ const m=new Map(); const l=acOpenSecs(u), end=x=>x.forever?8.64e15:Date.parse(x.until), c=l.find(x=>x.id===AC_SEC.c172); l.forEach(x=>{ const n=acSecNames([x.id]), s=SEC_V2.find(v=>v.id===x.id); if(c&&s&&!acVis(s.ac)&&end(c)>end(x)) x={id:x.id,forever:c.forever,until:c.until}; const o=m.get(n); if(!o||end(x)>end(o)) m.set(n,x); }); return [...m.values()]; };

/* ---- the header button and the dialog ---- */
function acBtnSync(){
  const b=document.getElementById("acBtn"); if(!b) return; const u=ACCT.user;
  b.dataset.state=!ACCT.on?"demo":u?(acPaid()||acOpenSecs(u).length?"paid":"in"):"out";
  b.setAttribute("aria-label",!ACCT.on?ilTA("الحساب (نسخة تجريبية)","Account (demo copy)"):u?ilTA("حسابك","Your account"):ilTA("تسجيل الدخول","Sign in"));
}
function acBtnMount(){
  if(document.getElementById("acBtn")) return; const host=document.getElementById("ilLangBtn")||document.getElementById("uiTheme"); if(!host) return;
  const b=document.createElement("button"); b.type="button"; b.id="acBtn"; b.className="uiTheme acBtn";
  b.innerHTML=`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg><i class="acDot" aria-hidden="true"></i>`;
  b.addEventListener("click",()=>{ acWant=false; acOpen(); }); host.parentNode.insertBefore(b,host.nextSibling); acBtnSync();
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
  const head=`<header><h2 id="acDlgT">${!ACCT.on?L("بيرجس: الحساب","Birjis: account"):u?L("حسابك","Your account"):acMode==="new"?L("حساب جديد","New account"):L("تسجيل الدخول","Sign in")}</h2><button type="button" class="x" data-acx="1" aria-label="${L("إغلاق","Close")}">×</button></header>`;
  const note=msg?`<p class="acMsg" role="alert">${esc(msg)}</p>`:"";
  let body="";
  if(!ACCT.on) body=`<p>${L("هذه نسخة معاينة من بيرجس: المجسّمات والقطع وعناوين الدروس. الحساب والأكواد على موقع بيرجس.","This is a preview copy of Birjis: the models, the parts and the lesson titles. Accounts and codes are on the Birjis website.")}</p>`;
  else if(ACCT.off) body=`<p>${L("الحسابات غير مفعّلة بعد على هذا النشر.","Accounts are not switched on in this deployment yet.")}</p>`;
  else if(!u){
    const g=ACCT.cfg.google?`<div class="acG" id="acG"></div><p class="acOr"><span>${L("أو بالبريد","or with email")}</span></p>`:"";
    body=`${acWant?`<p class="acState">${L(AC_CODE.signin[0],AC_CODE.signin[1])}</p>`:""}${g}<form class="acForm" data-acf="${acMode}">
      <label>${L("البريد الإلكتروني","Email")}<input name="email" type="email" autocomplete="email" required maxlength="254" dir="ltr"></label>
      ${acMode==="new"?`<label>${L("الاسم (اختياري)","Name (optional)")}<input name="name" autocomplete="name" maxlength="80"></label>`:""}
      <label>${L("كلمة السر","Password")}<input name="password" type="password" autocomplete="${acMode==="new"?"new-password":"current-password"}" required minlength="8" maxlength="200" dir="ltr"></label>
      <button type="submit" class="btn pri">${acMode==="new"?L("أنشئ الحساب","Create the account"):L("دخول","Sign in")}</button></form>
      <p class="acSw">${acMode==="new"?`${L("عندك حساب؟","Have an account?")} <button type="button" class="lnk" data-acm="login">${L("سجّل دخولك","Sign in")}</button>`:`${L("ما عندك حساب؟","No account?")} <button type="button" class="lnk" data-acm="new">${L("أنشئ حساباً","Create one")}</button>`}</p>
      <p class="status">${L("يبقى دخولك محفوظاً على هذا الجهاز سنة. نحفظ بريدك لحسابك فقط، وكلمة السر تُحفظ مشفّرة. تقدّمك بالدروس يبقى على جهازك.","You stay signed in on this device for a year. We keep your email only for your account; the password is stored hashed. Your lesson progress stays on your device.")}</p>`;
  } else {
    const op=acOpenRows(u), st=u.owner?L("صاحب الموقع: صلاحيات كاملة","Site owner: full permissions"):u.admin?L("مدير الموقع: كل الأقسام مفتوحة لك","Site admin: every section is open to you")
      :op.length?op.map(x=>`<span>✓ ${esc(acSecNames([x.id]))}: ${x.forever?L("مفتوح على طول","open for good"):L("مفتوح حتى ","open until ")+esc(acDate(x.until))}</span>`).join(""):L("ما عندك قسم مفتوح بعد. اكتب الكود اللي استلمته.","No section is open yet. Enter the code you were given.");
    const code=u.admin||u.owner?"":`<form class="acForm acCodeF" data-acf="code"><label>${L("كود التفعيل","Activation code")}<input name="code" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" required maxlength="60" placeholder="BRJS-XXXX-XXXX-XXXX"></label><button type="submit" class="btn pri">${L("فعّل الكود","Activate")}</button></form>`;
    /* the Claude copy's owner (acOwnerCheck: no server, no account). The site's owner (the owner code, the server sets user.owner) gets the
       normal account view below: e-mail, password, sign-out and the admin tools */
    if(u.owner&&u.preview){ const c7a=typeof c7OwnerAbsent==="function"&&c7OwnerAbsent();
      body=`<p class="acState" data-paid="true">${L("صاحب الموقع: صلاحيات كاملة","Site owner: full permissions")}</p><p>${c7a?L("Claude يتعرّف عليك تلقائياً لأنك صاحب هذا الرابط، فدروس المكتبة والقطع مفتوحة لك بدون كلمة سر. نص دروس سيسنا 172 وبطاقات قطعها ونصوص قمرتها مو بهذا الرابط العام (عناوينها فقط): هي في نسختك الخاصة الكاملة. الزوار الآخرون يشوفون نسخة المعاينة.","Claude recognises you automatically as the owner of this link, so the library lessons and the parts are open to you with no password. The Cessna 172 lessons' text, part cards and cockpit texts are not in this public link (titles only): they are in your private full copy. Other visitors see the preview copy."):L("Claude يتعرّف عليك تلقائياً لأنك صاحب هذا الرابط، فكل الدروس والقطع مفتوحة لك بدون كلمة سر. الزوار الآخرون يشوفون نسخة المعاينة.","Claude recognises you automatically as the owner of this link, so every lesson and part is open to you with no password. Other visitors see the preview copy.")}</p>`; d.innerHTML=head+note+`<div class="acBody">${body}</div>`; acDir(d); return; }
    body=`<p class="acWho"><b dir="ltr">${esc(u.email)}</b>${u.name?` · ${esc(u.name)}`:""}</p><p class="acState" data-paid="${acPaid()||op.length>0}">${st}</p>${code}
      <details class="acMore"><summary>${L("كلمة السر والخروج","Password and signing out")}</summary>
        <form class="acForm" data-acf="pw">${u.password?`<label>${L("كلمة السر الحالية","Current password")}<input name="old" type="password" autocomplete="current-password" required dir="ltr"></label>`:""}<label>${L("كلمة سر جديدة","New password")}<input name="password" type="password" autocomplete="new-password" required minlength="8" maxlength="200" dir="ltr"></label><button type="submit" class="btn">${L("غيّر كلمة السر","Change the password")}</button></form>
        <div class="acRow"><button type="button" class="btn" data-acout="1">${L("تسجيل الخروج","Sign out")}</button><button type="button" class="btn" data-acout="all">${L("الخروج من كل الأجهزة","Sign out everywhere")}</button></div></details>
      ${u.admin?acAdminHTML():""}`;
  }
  if(typeof acDir==="function") acDir(d); d.innerHTML=head+note+`<div class="acBody">${body}</div>`;
  if(ACCT.on&&!ACCT.user&&ACCT.cfg.google) acGoogle(d.querySelector("#acG"));
}
function acAdminHTML(){
  /* the owner's panel (codes, their state, the tries) is the page /admin/; here: find a student and a temporary password */
  const L=(a,e)=>esc(ilTA(a,e));
  return `<details class="acAdmin" open><summary>${L("صفحة الإدارة","Admin")}</summary>${document.querySelector('meta[name="birjis-acct"]')?`<a class="btn pri" href="/admin/">${L("لوحة الأكواد","The codes panel")}</a>`:""}
    <form class="acForm" data-acf="admin"><label>${L("بريد الطالب","Student email")}<input name="email" type="email" required dir="ltr"></label>
    <div class="acRow"><button type="submit" class="btn" name="do" value="find">${L("ابحث","Find")}</button><button type="submit" class="btn" name="do" value="reset">${L("كلمة سر مؤقتة","Temporary password")}</button></div></form>
    <div id="acAdminOut" class="status" aria-live="polite"></div><button type="button" class="btn" data-acusers="1">${L("قائمة الحسابات","List of accounts")}</button></details>`;
}
async function acSubmit(e){
  const f=e.target.closest("form[data-acf]"); if(!f) return; e.preventDefault();
  const k=f.dataset.acf, v=Object.fromEntries(new FormData(f)), btn=e.submitter||f.querySelector("[type=submit]"); if(btn) btn.disabled=true;
  try{
    if(k==="login"||k==="new"){ const r=await acApi(k==="new"?"/api/auth/register":"/api/auth/login",{email:v.email,password:v.password,name:v.name||""});
      if(r.ok){ ACCT.user=r.user; acWant=false; acRefresh(); acRender(ilTA("أهلاً! دخولك محفوظ على هذا الجهاز.","Welcome! You stay signed in on this device.")); acCodeFocus(); } else acRender(acErr(r.error)); return; }
    if(k==="code"){ const r=await acApi("/api/redeem",{code:v.code}); if(!r.ok){ acRender(acCodeMsg(r)); const i=acCodeFocus(); if(i&&r.error!=="slow_down") i.value=v.code; return; }
      const m=acCodeDone(r); await acLoad(); acRender(m); return; }
    if(k==="pw"){ const r=await acApi("/api/auth/password",{old:v.old||"",password:v.password}); acRender(r.ok?ilTA("تغيّرت كلمة السر، وخرجت الأجهزة الثانية.","Password changed; other devices are signed out."):acErr(r.error)); return; }
    if(k==="admin"){ const what=btn&&btn.value==="reset"?"reset":"find", out=document.getElementById("acAdminOut");
      const r=await acApi("/api/admin/"+what,{email:v.email}), op=r.ok?acOpenSecs(r.user):[];
      if(out) out.textContent=!r.ok?acErr(r.error):(r.user.email+" · "+(op.length?ilTA("مفتوح: ","open: ")+acSecNames(op.map(x=>x.id)):ilTA("ما عنده قسم مفتوح","no open section"))+(r.password?" · "+ilTA("كلمة السر المؤقتة: ","temporary password: ")+r.password:"")); return; }
  } finally{ if(btn&&btn.isConnected) btn.disabled=false; }
}
async function acClick(e){
  const t=e.target.closest("button"); if(!t) return;
  if(t.dataset.acx){ acDlg().close(); return; }
  if(t.dataset.acm){ acMode=t.dataset.acm; acRender(); return; }
  if(t.dataset.acout){ const r=await acApi("/api/auth/logout",{everywhere:t.dataset.acout==="all"}); if(r.ok){ ACCT.user=null; acRefresh(); acMode="login"; acRender(ilTA("خرجت من حسابك.","You are signed out.")); } else acRender(acErr(r.error)); return; }
  if(t.dataset.acusers){ const r=await acApi("/api/admin/users"), out=document.getElementById("acAdminOut"); if(out) out.textContent=r.ok?r.users.map(u=>u.email).join(" · ")+` (${r.total})`:acErr(r.error); return; }
}
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-acopen]"); if(b){ e.preventDefault(); acOpen(ACCT.user?undefined:"login"); return; }
  if(e.target.closest&&e.target.closest("[data-accode]")){ e.preventDefault(); acCodeOpen(); } });
/* «عندي كود»: the code box of the account window; signed out, the sign-in form first, then the box (acSubmit) */
let acWant=false;
const acCodeFocus=()=>{ const i=document.querySelector('#acDlg form[data-acf="code"] input'); if(i) i.focus(); return i; };
function acCodeOpen(){ acWant=!ACCT.user; acOpen(ACCT.user?undefined:"login"); acCodeFocus(); }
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
document.addEventListener("il-lang",()=>{ acBtnSync(); const d=document.getElementById("acDlg"); if(d&&d.open) acRender(); });
ilExtra(Object.values(AC_LOCK).concat([AC_LOCK_LIB,["عندي كود","I have a code"]]));
