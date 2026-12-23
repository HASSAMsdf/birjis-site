/* ---------- glossary ---------- */
const GL_Q={q:"",cat:"all"};
function glossHTML(){
  const cats=[["all","الكل"]].concat(GLOSS_CATS);
  return `<div class="gloss"><div class="lsrch" role="search"><label for="gQ">ابحث بالقاموس</label><input id="gQ" type="search" dir="auto" autocomplete="off" placeholder="مثلاً: Lift، رفع، stall" value="${esc(GL_Q.q)}"></div>
    <div class="chips" role="group" aria-label="التصنيف">${cats.map(([k,t])=>`<button type="button" class="chip" data-gcat="${k}" aria-pressed="${GL_Q.cat===k}">${t}</button>`).join("")}</div>
    <p class="status" id="gCount"></p><div class="gl" id="gList"></div></div>`;
}
ilExtra([["لا يوجد درس لهذا المصطلح بعد","No lesson for this term yet"]]);
function glossFilter(){
  const q=arNorm(GL_Q.q).trim().toLowerCase(), L=GLOSS.filter(g=>(GL_Q.cat==="all"||g.c===GL_Q.cat)&&(!q||arNorm(g.ar).toLowerCase().indexOf(q)>=0||g.en.toLowerCase().indexOf(q)>=0||arNorm(g.d).toLowerCase().indexOf(q)>=0));
  const rank=g=>!q?0:(arNorm(g.ar).toLowerCase().indexOf(q)>=0||g.en.toLowerCase().indexOf(q)>=0?0:1);      /* term matches before definition matches */
  return L.sort((a,b)=>rank(a)-rank(b)||a.en.localeCompare(b.en));
}
function glossRender(root){
  const L=glossFilter(), box=root.querySelector("#gList"); if(!box) return;
  root.querySelector("#gCount").textContent=L.length+" من "+GLOSS.length+" مصطلحاً";
  box.innerHTML=L.length?L.map(g=>`<article class="gt"><b class="ltr">${esc(g.en)}</b><span class="gar">${esc(g.ar)}</span><p>${esc(g.d)}</p><button type="button" class="chip" data-gfind="${esc(g.ar)}">اعثر على دروسه</button></article>`).join(""):`<p class="status">لا يوجد مصطلح مطابق.</p>`;
}
/* what to look for in the lessons: a term written with its brackets («الانهيار (الستول)») is in no lesson as it stands, so its parts are tried from
   the most exact to the loosest: without the brackets, each side of them, without «ال» and the last «ة», then the English */
function glossFind(g){
  const ar=String(g.ar), out=[], add=x=>{ x=String(x||"").replace(/\s+/g," ").trim(); if(x.length>2&&!out.includes(x)) out.push(x); };
  const head=ar.replace(/\([^)]*\)/g," "), inn=(ar.match(/\(([^)]*)\)/)||[])[1]||"", sides=[head,inn].concat(head.split(/[\/،]| أو /));
  add(head); sides.forEach(add); sides.forEach(x=>add(x.trim().split(/\s+/).map(w=>w.replace(/^(وال|بال|لل|ال)/,"").replace(/ة$/,"")).join(" ")));
  add(g.en.replace(/\([^)]*\)/g," ")); ((g.en.match(/\(([^)]*)\)/)||[])[1]||"").split(/[\/,]/).forEach(add);
  for(const q of out){ const r=lrnSearch(q); if(r&&r.length) return q; }
  return "";
}
function glossMount(root){
  const el=root.querySelector(".gloss"); if(!el) return; glossRender(el);
  el.querySelector("#gQ").addEventListener("input",e=>{ GL_Q.q=e.target.value; glossRender(el); });
  el.addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return;
    if(b.dataset.gcat){ GL_Q.cat=b.dataset.gcat; el.querySelectorAll("[data-gcat]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.gcat===GL_Q.cat)); glossRender(el); return; }
    if(b.dataset.gfind){ const g=GLOSS.find(x=>x.ar===b.dataset.gfind), q=g&&glossFind(g); if(!q){ b.disabled=true; b.textContent="لا يوجد درس لهذا المصطلح بعد"; return; } LRN.pendingQ=q; setTab("learn"); } });
}
