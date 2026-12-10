/* ---------- home screen (prefix ui), a work board: a head line, continue where you left beside today's figures, the destinations, part and lesson of the day, the library's figures ---------- */
const UIH={bob:null,cnt:0};
const uiLS=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } };
const uiDayN=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/86400000);
const uiHash=(n,salt)=>n?((Math.imul(uiDayN()+17,2654435761)^Math.imul(salt+3,40503))>>>0)%n:0;
const uiIcon={
  book:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5C4.7 19 4 19.7 4 20.5z" transform="translate(0 -.5)"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5.7 1.5 1.5z" transform="translate(0 -.5)"/></svg>',
  part:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M12 12 4.5 7.8M12 12l7.5-4.2M12 12v9"/></svg>',
  fly:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.9 0 1.5.8 1.5 2v5.2l7.5 4.3v2.2l-7.5-2.3v4.6l2 1.5V22L12 21l-3.5 1v-1.5l2-1.5v-4.6L3 16.7v-2.2l7.5-4.3V5c0-1.2.6-2 1.5-2z"/></svg>',
  cockpit:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="m12 13 4-4"/><path d="M7 13h1.2M12 8v1.2M17 13h-1.2"/></svg>',
  cam:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3.2l1.6-2.5h6.4L16.8 8H20v11H4z"/><circle cx="12" cy="13.2" r="3.6"/></svg>',
  chat:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9.5L4 20.5z"/><path d="M9 10h.01M15 10h.01M9.5 13c1.4 1.1 3.6 1.1 5 0"/></svg>',
  go:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  search:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  flame:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/></svg>'
};
function uiHomeStop(){ try{ if(UIH.bob&&UIH.bob.destroy) UIH.bob.destroy(); }catch(e){} UIH.bob=null; cancelAnimationFrame(UIH.cnt); }
/* a figure of the learner's own progress: the value, its label and a thin bar (v3: the rings are gone) */
function uiFig(p,txt,label){
  const v=Math.max(0,Math.min(1,+p||0));
  return `<div class="uiRg"><b>${txt}</b><small>${label}</small><span class="uiRgB" aria-hidden="true"><i style="--p:${v.toFixed(3)}"></i></span></div>`;
}
function uiLastLesson(){
  let l=null; try{ l=JSON.parse(localStorage.getItem("atlas-lrn")||"null"); }catch(e){}
  if(l&&LESSONS[l.b]&&LESSONS[l.b][l.i]&&!LDONE.has(l.b+":"+l.i)) return {b:l.b,i:l.i,cont:true};
  const n=nextLessons(1)[0]; if(n) return {b:n[0],i:n[1],cont:!!l};
  return l&&LESSONS[l.b]&&LESSONS[l.b][l.i]?{b:l.b,i:l.i,cont:true}:null;
}
function uiLessonOfDay(){
  const bs=Object.keys(LESSONS).filter(b=>LESSONS[b].length), tot=bs.reduce((a,b)=>a+LESSONS[b].length,0); if(!tot) return null;
  let k=uiHash(tot,7); for(const b of bs){ if(k<LESSONS[b].length) return {b,i:k}; k-=LESSONS[b].length; } return null;
}
function uiPartOfDay(){
  const ks=Object.keys(PARTS).filter(id=>partVisible(id)&&(S.ac==="c172"||!PARTS[id].only)).sort(); return ks.length?ks[uiHash(ks.length,11)]:null;
}
/* the line under the part of the day: its summary. On the website an airliner sub-part's summary is on the server (186f1, sum null): the
   line then reads like the free line of its card, «قطعة فرعية تتبع: …» */
function uiPodSum(id){ const p=PARTS[id]; if(p.sum!=null||!p.parent||!PARTS[p.parent]) return p.sum||""; const q=PARTS[p.parent]; return ilTA("قطعة فرعية تتبع:","A sub-part of:")+" "+ilTA(q.ar,q.en||q.ar); }
function uiHomeHTML(){
  const st=streak(), td=STUDY.days[today()]||{l:0,r:0}, goal=Math.max(1,STUDY.goal||2), tot=totalLessons(), dn=totalDone(), due=srsDue().length, hr=new Date().getHours();
  const greet=hr<5?"مساء النور":hr<12?"صباح الخير":hr<17?"أهلاً بك":"مساء الخير", ds=(typeof dlStats==="function")?dlStats():{lessons:tot,books:Object.keys(LBOOK).length};
  const last=uiLastLesson(), L=last&&LESSONS[last.b][last.i], pid=uiLS("atlas-lastpart");
  const lp=pid&&PARTS[pid]&&partVisible(pid)?pid:null, pod=uiPartOfDay(), lod=uiLessonOfDay(), LL=lod&&LESSONS[lod.b][lod.i];
  const stT=st?arCount(st,"يوم واحد","يومان","أيام","يوماً"):"ابدأ اليوم";
  const thumb=id=>{ const tid=thumbOf(id), s=partThumb(S.ac,tid,bestView(S.ac,tid)); return s?`<img src="${s}" alt="" loading="lazy" decoding="async">`:uiIcon.part; };
  const cont=[];
  if(last&&L) cont.push(`<button type="button" class="uiRowC" data-uih="lesson:${last.b}:${last.i}"><span class="uiRi">${uiIcon.book}</span><span class="uiRt2"><small>${last.cont?"تابع الدرس":"ابدأ درسك"}</small><b>${esc(L.ar)}</b><em><span>${esc(LBOOK[last.b].ar)}</span><span><span>الدرس</span> ${last.i+1}</span></em></span><span class="uiGoI">${uiIcon.go}</span></button>`);
  if(due) cont.push(`<button type="button" class="uiRowC" data-uih="go:review"><span class="uiRi uiRiN"><b>${due}</b></span><span class="uiRt2"><small>مراجعة مستحقة</small><b>ابدأ المراجعة</b></span><span class="uiGoI">${uiIcon.go}</span></button>`);
  if(lp) cont.push(`<button type="button" class="uiRowC" data-uih="part:${lp}"><span class="uiRi uiRiImg">${thumb(lp)}</span><span class="uiRt2"><small>آخر قطعة فتحتها</small><b>${esc(PARTS[lp].ar)}</b><em class="uiEn">${esc(PARTS[lp].en||"")}</em></span><span class="uiGoI">${uiIcon.go}</span></button>`);
  cont.push(`<button type="button" class="uiRowC" data-uih="go:fly"><span class="uiRi">${uiIcon.fly}</span><span class="uiRt2"><small>تدرّب</small><b>جرّب الطيران بمنظور الطيار</b><em>إقلاع وهبوط واقتراب بسيناريوهات جاهزة</em></span><span class="uiGoI">${uiIcon.go}</span></button>`);
  return `${typeof uiStageHTML==="function"?uiStageHTML():""}<div class="uiHome">
  <section class="uiHero" aria-label="الترحيب">
    <div class="uiHeroTxt">
      <h2>${typeof myHeroTitle==="function"&&myHeroTitle(greet)||`${greet}، هل أنت مستعد للتحليق؟`}</h2>
      <p>${td.l?`أنجزت اليوم ${arCount(td.l,"درساً واحداً","درسين","دروس","درساً")}. أحسنت، واصل.`:"اختر درساً قصيراً أو اكتشف قطعة من الطائرة، وابدأ بخطوة صغيرة."}</p>
    </div>
    <div class="uiHeroBob" id="uiHeroBob" aria-hidden="true"></div>
  </section>
  <section class="uiSec uiNow"><h3 class="uiH3">تابع</h3><div class="uiBoard">
    <div class="uiConts">${cont.join("")}</div>
    <div class="uiRings" role="group" aria-label="تقدّمك">
      ${uiFig(td.l/goal,`${td.l}/${goal}`,"هدف اليوم")}
      ${uiFig(Math.min(1,st/7),`${st}`,st?"يوم متتالٍ":"السلسلة")}
      ${uiFig(tot?dn/tot:0,`${tot?Math.round(dn/tot*100):0}%`,"الدروس")}
    </div>
  </div></section>
  <div class="uiHeroBtns"><button type="button" class="btn uiGhost" data-uih="search">${uiIcon.search}<span>ابحث عن قطعة أو درس…</span></button></div>
  <p class="uiEduNote" role="note"><b>للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.</b></p>
  <section class="uiSec"><h3 class="uiH3">ابدأ من هنا</h3><div class="uiQuick">
    <button type="button" class="uiQ" data-uih="go:parts"><span class="uiQi">${uiIcon.part}</span><b>المجسّم ثلاثي الأبعاد</b><small>قطع وتفكيك ومواد</small></button>
    <button type="button" class="uiQ" data-uih="go:learn"><span class="uiQi">${uiIcon.book}</span><b>الدروس</b><small>من الأساس للمتقدم</small></button>
    <button type="button" class="uiQ" data-uih="go:fly"><span class="uiQi">${uiIcon.fly}</span><b>طيران</b><small>منظور الطيار</small></button>
    <button type="button" class="uiQ" data-uih="go:ckpt"><span class="uiQi">${uiIcon.cockpit}</span><b>قمرة القيادة</b><small>كل زر بمكانه</small></button>
    <button type="button" class="uiQ" data-uih="go:cam"><span class="uiQi">${uiIcon.cam}</span><b>كاميرا</b><small>صوّر قطعة واسأل</small></button>
    <button type="button" class="uiQ" data-uih="go:ask"><span class="uiQi">${uiIcon.chat}</span><b>اسأل ميسلون</b><small>المهندس المساعد</small></button>
  </div></section>
  ${typeof lvCardHTML==="function"?lvCardHTML():""}
  ${typeof myHomeHTML==="function"?myHomeHTML():""}
  <section class="uiSec"><h3 class="uiH3">اختيار اليوم</h3><div class="uiDaily">
    ${pod?`<article class="uiDay"><span class="uiDk">قطعة اليوم</span><div class="uiDi">${thumb(pod)}</div><b>${esc(PARTS[pod].ar)}</b><small dir="ltr" class="uiEn">${esc(PARTS[pod].en||"")}</small><p>${esc(typeof ilTrunc==="function"?ilTrunc(uiPodSum(pod),120):uiPodSum(pod).slice(0,120)+(uiPodSum(pod).length>120?"…":""))}</p><button type="button" class="btn" data-uih="part:${pod}">اعرضها على الطائرة</button></article>`:""}
    ${lod&&LL?`<article class="uiDay"><span class="uiDk">درس اليوم</span><div class="uiDi uiDl">${uiIcon.book}</div><b>${esc(LL.ar)}</b><small class="uiDm"><span>${esc(LBOOK[lod.b].ar)}</span>${LL.min?`<span>${LL.min} دقيقة</span>`:""}${LL.lv?`<span>${UI_LVN[LL.lv]||""}</span>`:""}</small><p>${LDONE.has(lod.b+":"+lod.i)?"أكملت هذا الدرس من قبل، ويمكنك مراجعته بسرعة.":"درس قصير مناسب لبداية اليوم."}</p><button type="button" class="btn" data-uih="lesson:${lod.b}:${lod.i}">ابدأ الدرس</button></article>`:""}
  </div></section>
  <section class="uiStats" aria-label="أرقام"><div><b data-uicnt="${uiPartsCount()}">0</b><span>قطعة</span></div><div><b data-uicnt="${ds.lessons}">0</b><span>درس</span></div><div><b data-uicnt="${ds.books}">0</b><span>كتاباً</span></div></section>
  ${typeof bwReplayHTML==="function"?bwReplayHTML():""}
  ${typeof abHTML==="function"?abHTML():""}
  </div>`;
}
function uiOpenLesson(b,i){ try{ localStorage.setItem("atlas-lrn",JSON.stringify({b,i:+i})); }catch(e){} setTab("learn");
  const a=document.getElementById("lArt"); if(a&&a.scrollIntoView){ try{ a.scrollIntoView({block:"start"}); }catch(e){} } }   /* the lesson, not the book list above it; instant, since the shell has just reset the scroll */
function uiHomeMount(root){
  const box=root.querySelector("#uiHeroBob");
  if(box){ let ok=false; if(typeof bobMount==="function"){ try{ UIH.bob=bobMount(box,{size:matchMedia("(min-width:900px)").matches?100:76,view:"full"}); ok=!!UIH.bob; }catch(e){ UIH.bob=null; } }
    if(!ok) box.innerHTML=`<svg viewBox="0 0 48 48" class="uiFallback"><circle cx="24" cy="25" r="11"/><path d="M4 31C14 41 34 35 44 20 36 31 16 35 4 31Z"/></svg>`; }
  root.addEventListener("click",e=>{
    const b=e.target.closest("[data-uih]"); if(!b) return; const p=b.dataset.uih.split(":"), k=p[0];
    if(k==="go") setTab(p[1]);
    else if(k==="lesson") uiOpenLesson(p[1],p[2]);
    else if(k==="part"){ setTab("parts"); select(p[1]); }
    else if(k==="xray"){ setTab("parts"); if(!S.xray){ const x=document.getElementById("bXray"); if(x) x.click(); } }
    else if(k==="eng"){ setTab("parts"); select("eng_fan"); }
    else if(k==="search"){ setTab("parts"); setTimeout(()=>{ const i=document.getElementById("uiPq"); if(i) i.focus(); },60); }
  });
  /* count-up of the stat tiles */
  const els=[...root.querySelectorAll("[data-uicnt]")], t0=performance.now(), rm=reduced();
  const step=t=>{ const k=rm?1:Math.min(1,(t-t0)/420), e=1-Math.pow(1-k,3); els.forEach(el=>{ el.textContent=Math.round(+el.dataset.uicnt*e).toLocaleString("en-US"); }); if(k<1&&root.isConnected) UIH.cnt=requestAnimationFrame(step); };
  UIH.cnt=requestAnimationFrame(step);
  if(typeof uiStageBind==="function") uiStageBind(root);
}
/* the Home's styles are in src/app.html (the v3 layer at the end of its <style>): one place, read before any script runs */
