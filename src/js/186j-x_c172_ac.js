/* ---------- Cessna 172: the fourth aircraft of the app (prefix c7) ----------
   Its 100 parts join PARTS as c7_<id> (only:"c172"), its 3D model is the v2 model (C7M, 186g) rebuilt as the app's B by
   c7BuildAircraft (buildAircraft hands "c172" over to it), and every aircraft-keyed site gets the Cessna case: specs, materials,
   2D drawing and thumbnails, HUD, cockpit and MCDU tabs, AMM note, the flight refusal, the library groups.
   Numbers shown to the student come only from verified C7D facts. GEO.c172 (the model's box) is internal: camera, explode scale
   and hangar size, never printed. The model's axes: v2 +X forward, +Y up, +Z right; the app's: nose at -z, +x right, wheels on y=0. */
const C7_SYS={A:"struct",C:"struct",B:"sys",L:"sys",M:"sys",D:"ctrl",E:"gear",F:"power",G:"power",I:"power",J:"power",K:"power",H:"fuel"};
const C7_IDS=[];   /* c7_<id> in catalog order */
/* a verified fact as text ("180 BHP"), or "" (a fact that waits for review is never shown) */
function c7Fact(k){ try{ const f=C7D.facts[k]; return f&&f.status==="verified"?C7R.factText(f):""; }catch(e){ return ""; } }
/* parts of the Home tiles and the cinematic Home: the airliner library's count (the Cessna's parts are not added to it; AMENDMENTS B5) */
function uiPartsCount(){ return Object.keys(PARTS).filter(id=>PARTS[id].only!=="c172").length; }

/* the 100 parts: name, English name, ATA, system colour from the catalog group, function; group parts get `kids` when the model is built */
(function(){
  if(typeof C7D==="undefined"||!C7D.parts) return;
  C7D.parts.forEach(r=>{
    const id=r[0], k="c7_"+id, internal=!!r[5], cam=r[8];
    PARTS[k]={ar:r[1],en:r[2],ata:"ATA "+r[3],sys:C7_SYS[r[4]]||"struct",sum:r[7]||"",comps:[],fast:[],insp:[],only:"c172",src:id,c7g:r[4],int:internal,lv:internal?2:1};
    C7_IDS.push(k);
    /* the part's camera (v2 axes) as the app's [azimuth, elevation] */
    if(cam&&cam[0]&&cam[1]){ const p=cam[0], t=cam[1], dx=p[2]-t[2], dy=p[1]-t[1], dz=-(p[0]-t[0]), n=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;
      MAIN_ANG[k]=[Math.atan2(dx,dz),Math.acos(Math.max(-1,Math.min(1,dy/n)))]; }
  });
  Object.keys(C7D.groups||{}).sort().forEach(L=>UI_GRP7.push({id:"c7"+L,ar:String(C7D.groups[L]).replace(/،[^،]*$/,"").trim(),ata:[],c:C7_SYS[L]||"struct",bk:[],lt:L}));
  AC.c172={name:"Cessna 172S"};
  SPECS.c172=(C7D.specs||[]).map(r=>[r[0],r[1],r[2]]);   /* label, value (verified fact), source */
  MATS.c172={};
  try{ ilExtra(C7D.parts.map(r=>[r[1],r[2]]).concat((C7D.specs||[]).map(r=>[r[0],r[4]]))); }catch(e){}
})();

/* motions: the hinge ranges and the propeller speed are the airliners' own values (copied, not new numbers); the flaps stop at the
   verified flaps.max */
(function(){
  const fm=(typeof C7D!=="undefined"&&C7D.facts&&C7D.facts["flaps.max"])||null, fmax=fm&&fm.status==="verified"&&typeof fm.value==="number"?fm.value:ANIM.flaps.a[1];
  ANIM.c7_aileron={t:"rot",ax:"x",pv:"build",a:ANIM.aileron.a.slice(),diff:true,v0:ANIM.aileron.v0,lbl:"الجنيحان يميلان",d:"يتحرك الجنيحان عكس بعضهما: يرتفع واحد وينزل الآخر، فيختلف الرفع بين الجناحين وتميل الطائرة حول محورها الطولي."};
  ANIM.c7_elevator={t:"rot",ax:"x",pv:"build",a:ANIM.elevator.a.slice(),v0:ANIM.elevator.v0,lbl:"دفة الارتفاع ترفع الأنف أو تخفضه",d:"سحب عجلة التحكم يرفع الحافة الخلفية لدفة الارتفاع فيرتفع الأنف، ودفعها يخفضه. لسان الموازنة يتحرك معها."};
  ANIM.c7_rudder={t:"rot",ax:"y",pv:"build",a:ANIM.fin.a.slice(),v0:ANIM.fin.v0,lbl:"دفة الاتجاه تتحرك يميناً ويساراً",d:"دواستا القدمين تحركان دفة الاتجاه فيدور أنف الطائرة يميناً أو يساراً حول محورها الرأسي."};
  ANIM.c7_wing_flaps={t:"rot",ax:"x",pv:"build",a:[ANIM.flaps.a[0],fmax],v0:0,lbl:"القلّابات تنزل",d:"تنزل القلّابات على مراحل فيزيد الرفع والمقاومة، فتقلع الطائرة وتهبط بسرعة أقل."};
  ANIM.c7_propeller={t:"spin",ax:"z",pv:"build",spd:ANIM.eng_fan.spd,v0:ANIM.eng_fan.v0,lbl:"دوران المروحة",d:"المحرك يدير المروحة مباشرة فتسحب الهواء وتعطي قوة الدفع. السرعة هنا تتبع المنزلق."};
  ilExtra(["c7_aileron","c7_elevator","c7_rudder","c7_wing_flaps","c7_propeller"].map(k=>[ANIM[k].lbl,{c7_aileron:"The ailerons roll the aircraft",c7_elevator:"The elevator raises or lowers the nose",c7_rudder:"The rudder moves left and right",c7_wing_flaps:"The flaps go down",c7_propeller:"Propeller turning"}[k]]));
})();

/* the app's B for the Cessna, from the v2 model: every part's own meshes, moved into the app's axes, as root-level meshes (moveParts
   resets them each frame); hinges from the model's pivot groups; the trim tab rides on the elevator; prepAnim gives the pivots */
function c7BuildAircraft(opt){
  const T=THREE, M=C7M.buildC172(); M.root.updateMatrixWorld(true);
  const bb=new T.Box3().setFromObject(M.root), cx=(bb.min.x+bb.max.x)/2;
  const ROT=new T.Matrix4().makeRotationY(Math.PI/2), A=new T.Matrix4().makeTranslation(0,-bb.min.y,cx).multiply(ROT);
  const c=GEO.c172={L:bb.max.x-bb.min.x,span:bb.max.z-bb.min.z,H:bb.max.y-bb.min.y};   /* internal only: never displayed */
  if(M.parts.wing_skin){ const w=new T.Box3().setFromObject(M.parts.wing_skin); c.rc=w.max.x-w.min.x; }
  const B={key:"c172",c,root:new T.Group(),mats:[],cache:{},byId:{},ed:2,vwInt:true,c7:true};   /* ed/vwInt: no airliner detail or cabin transplant */
  B.mat=(id,mk,layer)=>{   /* the same materials as buildAircraft (014) */
    const k=id+"|"+mk;
    if(!B.cache[k]){
      const sp=SPEC[mk]||SPEC.skin, glossy=AL_GLOSS.indexOf(mk)>=0;
      const m=glossy
        ? new T.MeshPhysicalMaterial({color:sp.c,roughness:sp.r,metalness:sp.m,clearcoat:0.55,clearcoatRoughness:0.22,side:T.DoubleSide})
        : new T.MeshStandardMaterial({color:sp.c,roughness:sp.r,metalness:sp.m,side:T.DoubleSide});
      if(sp.e){ m.emissive=new T.Color(sp.e); m.emissiveIntensity=0.9; }
      m.userData={id,mk,layer:layer||"ext",base:sp.c};
      B.cache[k]=m; B.mats.push(m);
    }
    return B.cache[k];
  };
  /* paint follows the livery (body or wing colour), the two stripes take the livery's cheat-line and accent; every other model
     colour keeps its own value as a c7<name> entry of SPEC (taken from the model, not typed here) */
  const WING={wing:1,wing_skin:1,wingtip:1,aileron:1,wing_flaps:1,horizontal_stabilizer:1,elevator:1,elevator_trim_tab:1};
  const mkOf=(pid,mat)=>{ const n=mat.name||"";
    if(n==="paint") return WING[pid]?"wing":"skin";
    if(n==="stripe2") return "stripe"; if(n==="stripe") return "acc"; if(n==="glass") return "glass";
    const k="c7"+n; if(!SPEC[k]){ SPEC[k]={c:"#"+mat.color.getHexString(),r:mat.roughness,m:mat.metalness}; if(mat.emissive&&mat.emissive.getHex()) SPEC[k].e="#"+mat.emissive.getHexString(); }
    return k; };
  const pOf=o=>{ for(let q=o;q;q=q.parent) if(q.userData&&q.userData.part_id) return q; return null; };       /* the part group that holds an object */
  const pivOf=o=>{ for(let q=o;q&&q!==M.root;q=q.parent) if(q.userData&&q.userData.hinge) return q; return null; };   /* its nearest hinge */
  /* group parts: every part inside a part's group (wing, engine, elevator, propeller) is highlighted and framed with it */
  const kids={};
  Object.keys(M.parts).forEach(id=>{ for(let q=M.parts[id].parent;q;q=q.parent){ const p=q.userData&&q.userData.part_id; if(p) (kids[p]=kids[p]||[]).push("c7_"+id); } });
  Object.keys(kids).forEach(id=>{ if(PARTS["c7_"+id]) PARTS["c7_"+id].kids=kids[id]; });
  /* explode: the model's offsets (metres) of the part and the groups above it, in the app's axes and in units of the length */
  const exOf=g=>{ const e=new T.Vector3(); for(let q=g;q;q=q.parent){ const x=q.userData&&q.userData.part_id&&q.userData.explode; if(x) e.add(new T.Vector3(x[0],x[1],x[2])); } return e.applyMatrix4(ROT).divideScalar(c.L); };
  const W=new T.Matrix4(), riders=[];
  M.root.traverse(o=>{
    if(!o.isMesh) return;
    let pid=o.userData.part; if(!M.parts[pid]) pid=o.name==="panel_body"?"g1000_displays_gi275":null;   /* the panel body carries the displays */
    const id="c7_"+pid, P=pid&&PARTS[id]; if(!P) return;
    const lay=P.int?"int":"ext", g=o.geometry.clone().applyMatrix4(W.multiplyMatrices(A,o.matrixWorld)), m=new T.Mesh(g,B.mat(id,mkOf(pid,o.material),lay));
    const d=exOf(pOf(o)||M.parts[pid]), u={id,layer:lay,mirror:false,dir:[d.x,d.y,d.z],child:false,piv:null,hinge:null,nl:false};
    const pv=pivOf(o), own=pv&&pOf(pv);
    m.userData=u; (B.byId[id]=B.byId[id]||[]).push(m);
    if(own&&own.userData.part_id!==pid){ riders.push([m,"c7_"+own.userData.part_id]); return; }   /* the trim tab turns with the elevator */
    if(pv){ const w=new T.Vector3().setFromMatrixPosition(pv.matrixWorld).applyMatrix4(A), ax=(pv.userData.hinge==="y"?new T.Vector3(0,1,0):new T.Vector3(0,0,1)).transformDirection(pv.matrixWorld).transformDirection(ROT);
      if(pv.userData.side===-1){ ax.negate(); u.mirror=true; u.dir[0]=-u.dir[0]; }   /* the left surface follows the airliners' mirror rule: a diff surface (aileron) deflects the other way, a flap the same way */
      u.piv=[w.x,w.y,w.z]; u.hinge=[[w.x,w.y,w.z],[w.x+ax.x,w.y+ax.y,w.z+ax.z]]; }
    else if(ANIM[id]&&ANIM[id].pv==="build"){ const w=new T.Vector3().setFromMatrixPosition(M.parts[pid].matrixWorld).applyMatrix4(A); u.piv=[w.x,w.y,w.z]; }   /* the propeller turns about its hub */
    B.root.add(m);
  });
  prepAnim(B);
  riders.forEach(([m,hid])=>{ const host=(B.byId[hid]||[]).find(h=>h.parent===B.root); if(!host){ B.root.add(m); return; }
    const p=host.userData.P||[0,0,0]; m.geometry.translate(-p[0],-p[1],-p[2]); m.userData.child=true; m.userData.cf=true; host.add(m); });
  /* a group part without meshes of its own (the engine) answers for its parts' meshes */
  Object.keys(kids).forEach(id=>{ const k="c7_"+id; if(!B.byId[k]) B.byId[k]=[].concat.apply([],kids[id].map(q=>B.byId[q]||[])); });
  return B;
}

/* 2D drawing (no 3D) and thumbnails from the generated outlines (C7D.views: plan nose up, side nose left; largest first) */
const C7V={};
function c7View(k){
  if(C7V[k]) return C7V[k];
  const V=C7D.views[k], reg=[], rows=[]; let ext="", int="", tx="";
  V.r.forEach(r=>{ const id="c7_"+r[0], p=PARTS[id]; if(!p) return; rows.push(r);
    const pts=[r[2]].concat(r[3]?[r[3]]:[]), h=pts.map(q=>`<polygon class="hs" data-id="${id}" data-sys="${p.sys}" role="button" tabindex="0" aria-label="${esc(p.ar)}" points="${q}"/>`).join("");
    reg.push([k,r[1],id]); if(r[1]==="int") int+=h; else { ext+=h; tx+=pts.map(q=>`<polygon class="hs" data-id="${id}" data-sys="${p.sys}" points="${q}"/>`).join(""); } });
  const gl=k==="side"&&V.gy?`<line class="ln" x1="6" y1="${V.gy}" x2="${V.w-6}" y2="${V.gy}"/>`:"";
  return C7V[k]={svg:`<svg viewBox="0 0 ${V.w} ${V.h}" role="group" aria-label="${k==="plan"?"منظر علوي":"منظر جانبي"}">${gl}<g class="layer-ext">${ext}</g><g class="layer-int">${int}</g></svg>`,reg,rows,thumbExt:tx,gl,w:V.w,h:V.h};
}
(function(){
  const oViews=views, oThumb=partThumb, oBest=bestView;
  views=function(ac){ if(ac!=="c172") return oViews(ac); return CACHE.c172||(CACHE.c172={plan:c7View("plan"),side:c7View("side")}); };
  /* the view where the part's outline covers more of the drawing */
  const area=(k,id)=>{ const r=c7View(k).rows.find(q=>"c7_"+q[0]===id); if(!r) return 0; const n=r[2].split(/[ ,]/).map(Number), xs=n.filter((v,i)=>i%2===0), ys=n.filter((v,i)=>i%2===1);
    return (Math.max.apply(null,xs)-Math.min.apply(null,xs)+1)*(Math.max.apply(null,ys)-Math.min.apply(null,ys)+1)/(c7View(k).w*c7View(k).h); };
  bestView=function(ac,id){ if(ac!=="c172") return oBest(ac,id); return area("side",id)>area("plan",id)?"side":"plan"; };
  /* a light thumbnail: the outer outlines and the part itself (an inner part is drawn on top) */
  partThumb=function(ac,id,view){
    if(ac!=="c172") return oThumb(ac,id,view);
    const key="c172|"+id+"|"+view; if(THUMBS[key]!==undefined) return THUMBS[key];
    const V=c7View(view==="side"?"side":"plan"), r=V.rows.find(q=>"c7_"+q[0]===id);
    if(!r) return (THUMBS[key]="");
    const hl=r[1]==="int"?[r[2]].concat(r[3]?[r[3]]:[]).map(q=>`<polygon class="hs" data-id="${id}" points="${q}"/>`).join(""):"";
    const css=`<style>${THUMB_BASE}.hs{opacity:.2}.hs[data-id="${id}"]{fill:#F08A4B;stroke:#B83A08;stroke-width:2;opacity:1}</style>`;
    return (THUMBS[key]=svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${V.w} ${V.h}">${css}${V.gl}${V.thumbExt}${hl}</svg>`));
  };
})();

/* HUD: the name and verified facts only (never the model's box) */
(function(){
  const o=hudUpdate;
  hudUpdate=function(){ if(S.ac!=="c172") return o(); const h=$("#hud"); if(!h) return;
    const pw=c7Fact("engine.power"), mt=c7Fact("weight.max_takeoff_landing");
    h.innerHTML=`<span><b>CESSNA 172S</b></span>${pw?`<span>${esc(pw)}</span>`:""}${mt?`<span>MTOW ${esc(mt)}</span>`:""}`; };
})();

/* cockpit tab: the Cessna's own cockpit comes later (B5); until then a note, never the A380 panel */
const C7A_TXT={
  ckT:["قمرة سيسنا 172","Cessna 172 cockpit"],
  ckP:["القمرة التفاعلية للسيسنا 172 لم تُضف إلى هذا القسم بعد. شاشات القمرة وعجلة التحكم ودواسات القدمين موجودة الآن كقطع على المجسّم.","The interactive Cessna 172 cockpit is not in this section yet. The cockpit displays, control wheel and rudder pedals are parts on the model now."],
  ckB:["اعرض شاشات القمرة على المجسّم","Show the cockpit displays on the model"],
  mcP:["حاسوب إدارة الطيران (MCDU) في هذا القسم للطائرات الكبيرة. السيسنا 172 ليس فيها وحدة MCDU منفصلة، وأجهزتها كلها في لوحة القمرة.","The flight management computer (MCDU) in this section is for the airliners. The Cessna 172 has no separate MCDU; its instruments are on the cockpit panel."],
  mcB:["افتح القمرة","Open the cockpit"],
  amm:["مهام AMM هنا مكتوبة للطائرات الكبيرة في الموقع، وليست للسيسنا 172.","The AMM tasks here are written for the site's airliners, not for the Cessna 172."],
  flyN:["الطيران بالسيسنا 172 لم يُضف بعد. اختر طائرة أدناه، وعند البدء ينتقل العرض إليها.","Flying the Cessna 172 is not available yet. Pick an aircraft below; the view switches to it when the flight starts."],
  flyX:["الطيران بالسيسنا 172 لم يُضف بعد. اختر طائرة أخرى ثم ابدأ.","Flying the Cessna 172 is not available yet. Pick another aircraft, then start."],
  mat:["لا توجد بيانات مواد لهذه الطائرة بعد","No materials data for this aircraft yet"],
  eff:["الطائرات الكبيرة في الموقع","The site's airliners"]};
ilExtra(Object.keys(C7A_TXT).map(k=>C7A_TXT[k]));
(function(){
  const oH=ckHTML, oM=ckMount;
  ckHTML=function(){ if(S.ac!=="c172") return oH();
    return `<div class="uiEmpty c7note" role="note"><b>${C7A_TXT.ckT[0]}</b><p>${C7A_TXT.ckP[0]}</p><button type="button" class="btn" data-c7part="c7_g1000_displays_gi275">${C7A_TXT.ckB[0]}</button></div>`; };
  ckMount=function(root){ if(S.ac!=="c172") return oM(root);
    const b=root.querySelector("[data-c7part]"); if(b) b.addEventListener("click",()=>{ setTab("parts"); select(b.dataset.c7part); }); };
  /* MCDU tab: the 172 has none */
  const oMH=mcHTML, oMM=mcMount;
  mcHTML=function(){ if(S.ac!=="c172") return oMH();
    return `<div class="uiEmpty c7note" role="note"><p>${C7A_TXT.mcP[0]}</p><button type="button" class="btn" data-c7tab="ckpt">${C7A_TXT.mcB[0]}</button></div>`; };
  mcMount=function(root){ if(S.ac!=="c172") return oMM(root);
    root.onclick=e=>{ const b=e.target.closest&&e.target.closest("[data-c7tab]"); if(b) setTab(b.dataset.c7tab); }; };
  /* AMM tab: the training tasks are the airliners' */
  const oA=ammHTML;
  ammHTML=function(){ const h=oA(); return S.ac==="c172"?h.replace('<p class="ammnote">',`<p class="ammnote c7note" role="note">${C7A_TXT.amm[0]}</p><p class="ammnote">`):h; };
  /* fly tab: the Cessna flight comes later (D7); until then the form says so and a saved c172 choice is refused */
  const oF=flyHTML, oS=flyStart, oSS=flyStartSoft;
  const refuse=()=>{ const st=document.getElementById("flySt"); if(st) st.textContent=ilTA(C7A_TXT.flyX[0],C7A_TXT.flyX[1]); };
  flyHTML=function(){ const h=oF(); return S.ac==="c172"?h.replace('<div class="flysetup">',`<div class="flysetup"><p class="status c7note" role="note">${C7A_TXT.flyN[0]}</p>`):h; };
  flyStart=function(){ if(FLY.opts&&FLY.opts.ac==="c172"){ refuse(); return; } return oS.apply(this,arguments); };
  flyStartSoft=function(){ if(FLY.opts&&FLY.opts.ac==="c172"){ refuse(); return; } return oSS.apply(this,arguments); };
})();
