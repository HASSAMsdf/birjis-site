/* ---------- Cessna 172: the fourth aircraft of the app (prefix c7) ----------
   Its 100 parts join PARTS as c7_<id> (only:"c172"), its 3D model is the v2 model (C7M, 186g) rebuilt as the app's B by
   c7BuildAircraft (buildAircraft hands "c172" over to it), and every aircraft-keyed site gets the Cessna case: specs, materials,
   2D drawing and thumbnails, HUD, MCDU tab, AMM note, the flight refusal, the library groups (its cockpit tab: 186k).
   Numbers shown to the student come only from verified C7D facts. GEO.c172 (the model's box) is internal: camera, explode scale
   and hangar size, never printed. The model's axes: v2 +X forward, +Y up, +Z right; the app's: nose at -z, +x right, wheels on y=0. */
const C7_SYS={A:"struct",C:"struct",B:"sys",L:"sys",M:"sys",D:"ctrl",E:"gear",F:"power",G:"power",I:"power",J:"power",K:"power",H:"fuel",N:"struct",O:"struct",Q:"struct",R:"gear",S:"sys",T:"sys",U:"power",V:"power",W:"power",X:"fuel",Y:"power",AA:"power",BB:"sys",CC:"struct",DD:"gear",EE:"struct",FF:"sys",GG:"struct",HH:"struct",II:"ctrl",JJ:"gear",KK:"power",LL:"power",MM:"power",NN:"sys",OO:"sys"};
const C7_IDS=[];   /* c7_<id> in catalog order */
/* the catalog groups' titles in English (the catalog has group_title_ar only; the library and the card name the group in English) */
const C7_GRP_EN={A:"Airframe",B:"Doors, windows and cabin",C:"Empennage (tail group)",D:"Flight controls",E:"Landing gear and brakes",F:"Engine",
  G:"Lubrication system",H:"Fuel and injection system",I:"Induction, exhaust and cooling",J:"Ignition and starting",K:"Propeller",L:"Electrical system",
  M:"Instruments, avionics and safety",N:"Wing, seen from outside",O:"Fuselage, seen from outside",Q:"Tail, seen from outside",R:"Landing gear, seen from outside",S:"Seats and cabin",T:"Instrument panel and controls",
  U:"Crankshaft and pistons, inside",V:"Cylinder and valve train, inside",W:"Lubrication, inside",X:"Fuel, inside",Y:"Ignition, starting and charging, inside",AA:"Induction, exhaust and heating, inside",
  BB:"Electrical and avionics, inside",CC:"Structure and controls, inside",DD:"Wheels and brakes, inside",EE:"Wing: skins, ribs and fasteners",FF:"Wing: lights and sensors",GG:"Fuselage and doors",HH:"Tail",
  II:"Drive to the control surfaces",JJ:"Wheels and brakes: details",KK:"Propeller and outside the engine",LL:"Around the engine: air, fuel and exhaust",MM:"Ignition, starting and charging: details",NN:"Electrical: wiring and connections",OO:"Cabin: details"};
/* a verified fact as text ("180 BHP"), or "" (a fact that waits for review is never shown) */
function c7Fact(k){ try{ const f=C7D.facts[k]; return f&&f.status==="verified"?C7R.factText(f):""; }catch(e){ return ""; } }
/* parts of the Home tiles and the cinematic Home: the parts of the aircraft the site shows (the Cessna's 100 while it is the only one) */
function uiPartsCount(){ return Object.keys(PARTS).filter(partShown).length; }
/* the Cessna's English (c7Extra in place of ilExtra): a Cessna text whose Arabic the dictionary already translates otherwise (the
   airliners' «مخروط المروحة» is "Fan spinner", «دوران المروحة» "Fan rotation") keeps that English, and the Cessna's applies only while the
   Cessna is on screen (C7_ALT); every other Cessna pair joins the dictionary. So the A380, 747 and 737 read in English exactly as before.
   Each merge first takes out the entries the Cessna added (C7_SET), then compares with the translation the app gives without them. */
const C7_EN=[], C7_ALT=new Map(), C7_SET={}, C7_ALW=new Map(), C7_ALWK=new Set();
let c7ilT=null;
/* always: whole texts that are the Cessna's alone, such as its lesson titles (the Lessons tab, Home, search and the journey show them
   whatever aircraft is on screen): when the airliner dictionary would give such a title a half translation (a part of it is a phrase
   it knows), the Cessna's English wins on every aircraft (C7_ALW). Only a text the dictionary has no entry for as a whole goes there:
   a title it already knows whole (such as «الجنيحات», which an airliner text also says) keeps the airliner's English on an airliner
   and the Cessna's while the Cessna is on screen (C7_ALT), so no airliner text changes. Any other Cessna text the dictionary has no
   entry for as a whole and can only half translate (Arabic letters left in its English, such as a lab's «انهيار: الهواء منفصل», where it knows
   «انهيار» alone) gets the Cessna's English on every aircraft too: no airliner had a whole English for it. tests/c172_labs_test.js
   checks that no text in C7_ALW is also an airliner text in src/js (a whole string literal or a « · » piece). */
function c7Extra(pairs,always){ (pairs||[]).forEach(p=>{ if(p&&p[0]&&p[1]!=null){ C7_EN.push([p[0],p[1]]); if(always) C7_ALWK.add(ilC(p[0])); } }); if(IL.d) c7Merge(); }
function c7Merge(){
  if(!IL.d||!c7ilT) return;
  Object.keys(C7_SET).forEach(h=>{ if(IL.d[h]===C7_SET[h]) delete IL.d[h]; delete C7_SET[h]; });
  IL.cache.clear(); C7_ALT.clear(); C7_ALW.clear();
  const add=[];
  C7_EN.forEach(([ar,en])=>{ const k=ilC(ar), was=c7ilT(k,false,0); if(was==null) add.push([ilH(k),en]); else if(was!==en) (!(ilH(k) in IL.d)&&(C7_ALWK.has(k)||IL_ARL.test(was))?C7_ALW:C7_ALT).set(k,en); });
  add.forEach(([h,en])=>{ IL.d[h]=en; C7_SET[h]=en; });
  IL.cache.clear();
}
(function(){
  const oM=ilExtraMerge, oT=ilTrans; let fam=null; c7ilT=oT;
  ilExtraMerge=function(){ oM(); c7Merge(); };
  ilTrans=function(k,html,lv){ const f=typeof S!=="undefined"&&S.ac==="c172";
    if(f!==fam){ fam=f; if(IL.cache) IL.cache.clear(); }   /* a composite text cached for the other family is worked out again */
    if(C7_ALW.size){ const v=C7_ALW.get(k); if(v!==undefined) return v; }
    if(f&&C7_ALT.size){ const v=C7_ALT.get(k); if(v!==undefined) return v; }
    return oT(k,html,lv); };
})();

/* the 100 parts: name, English name, ATA, system colour from the catalog group, function; group parts get `kids` when the model is built */
(function(){
  if(typeof C7D==="undefined"||!C7D.parts) return;
  C7D.parts.forEach(r=>{
    const id=r[0], k="c7_"+id, internal=!!r[5], cam=r[8];
    /* the system colour and filter: flight controls for every ATA 27 part (the elevator, rudder and trim tab sit in the tail group C,
       the control lock in the cabin group B), otherwise from the catalog group; the library still groups by the catalog letter */
    PARTS[k]={ar:r[1],en:r[2],ata:"ATA "+r[3],sys:String(r[3]).split("/").indexOf("27")>=0?"ctrl":C7_SYS[r[4]]||"struct",sum:r[7]||"",sumEn:r[10]||"",comps:[],fast:[],insp:[],only:"c172",src:id,c7g:r[4],apx:!!r[11],int:internal,lv:internal?2:1};
    C7_IDS.push(k);
    /* the part's camera (v2 axes) as the app's [azimuth, elevation] */
    if(cam&&cam[0]&&cam[1]){ const p=cam[0], t=cam[1], dx=p[2]-t[2], dy=p[1]-t[1], dz=-(p[0]-t[0]), n=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;
      MAIN_ANG[k]=[Math.atan2(dx,dz),Math.acos(Math.max(-1,Math.min(1,dy/n)))]; }
  });
  Object.keys(C7D.groups||{}).sort((a,b)=>a.length-b.length||(a<b?-1:1)).forEach(L=>UI_GRP7.push({id:"c7"+L,ar:String(C7D.groups[L]).replace(/،[^،]*$/,"").trim(),en:C7_GRP_EN[L]||"",ata:[],c:C7_SYS[L]||"struct",bk:[],lt:L}));
  /* the library in English: the 13 group titles and the browse line under «تصفّح كل القطع» (150 writes it with this count) */
  c7Extra(UI_GRP7.filter(g=>g.en).map(g=>[g.ar,g.en]).concat([[`مرتبة في ${UI_GRP7.length} مجموعة بحسب أنظمة الطائرة`,`Sorted into ${UI_GRP7.length} groups by aircraft system`]]));
  AC.c172={name:"Cessna 172S"};
  SPECS.c172=(C7D.specs||[]).map(r=>[r[0],r[1],r[2]]);   /* label, value (verified fact), source */
  MATS.c172={};
  try{ c7Extra(C7D.parts.map(r=>[r[1],r[2]]).concat((C7D.specs||[]).map(r=>[r[0],r[4]]))); }catch(e){}
  /* the free function line (#cSum, 180) in English: the card's function_en (r[10], its facts written in like r[7]) where it has one */
  try{ c7Extra(C7D.parts.filter(r=>r[7]&&r[10]).map(r=>[r[7],r[10]]),true); }catch(e){}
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
  /* each label and description in English: [label, description] */
  const EN={c7_aileron:["The ailerons roll the aircraft","The ailerons move opposite each other: one goes up and the other down, so the two wings make different lift and the aircraft rolls about its longitudinal axis."],
    c7_elevator:["The elevator raises or lowers the nose","Pulling the control wheel raises the elevator's trailing edge and the nose comes up; pushing it lowers the nose. The trim tab moves with it."],
    c7_rudder:["The rudder moves left and right","The rudder pedals move the rudder, and the nose turns left or right about the vertical axis."],
    c7_wing_flaps:["The flaps go down","The flaps go down in stages, adding lift and drag, so the aircraft takes off and lands at a lower speed."],
    c7_propeller:["Propeller turning","The engine turns the propeller directly; it pulls the air back and gives the thrust. The speed here follows the slider."]};
  c7Extra([].concat.apply([],Object.keys(EN).map(k=>[[ANIM[k].lbl,EN[k][0]],[ANIM[k].d,EN[k][1]]])));
})();

/* (R057) the composed explode's layout (model axes: +X forward, +Y up, +Z right; metres at full explode; a sideways value is outward
   on the right and mirrored on the left): these groups' offsets replace the model's, every other part keeps its own. The wing goes
   out to its side (not up), the struts half as far; the engine forward and the propeller further ahead of it; the cowling lifts clear
   of the engine; the wheels go down below their struts and fairings */
const C7_EXP={wing:[0,0.2,1.5],wing_strut:[0,-0.1,0.75],engine_io360:[1.2,0,0],propeller:[2.1,0,0],spinner:[0.35,0,0],cowling_baffling:[0.3,0.95,0],
  main_gear_strut:[0,-0.45,0],main_wheel_tire:[0,-0.75,0],wheel_fairing:[0,-0.35,0],nose_gear_strut:[0.2,-0.45,0],nose_gear_fork:[0.2,-0.6,0],nose_wheel_tire:[0.2,-0.8,0]};
const C7_EXW=new Set(["fuel_tank","fuel_filler_cap","bellcrank"]);   /* drawn on both sides, out in the wing: each half goes with its wing */
const C7_EXS=new Set(["wing_strut","cabin_door","rear_side_window","elevator_hinge_bolt"]);   /* drawn on both sides: each half goes out to its own side, with what is mounted on it */
/* (E5) the model's thin pieces laid on another surface (mesh names): drawn with a polygon offset */
const C7_DECAL=/^(belly_stripe|side_stripe|windshield_mesh|door_windows|door_seams|fuselage_seams|rudder_stripe|air_inlets)$/;
const C7_EXR=new Set(["pitot_static","control_cable","turnbuckle","fuel_sampler_drain","fuel_vent_line","fuel_lines"]);   /* from the fuselage out into the wing (a part id or a mesh name) */
/* the app's B for the Cessna, from the v2 model: every part's own meshes, moved into the app's axes, as root-level meshes (moveParts
   resets them each frame); hinges from the model's pivot groups; the trim tab rides on the elevator; prepAnim gives the pivots */
function c7BuildAircraft(opt){
  const T=THREE, M=C7M.buildC172(); M.root.updateMatrixWorld(true);
  const bb=new T.Box3().setFromObject(M.root), cx=(bb.min.x+bb.max.x)/2;
  const ROT=new T.Matrix4().makeRotationY(Math.PI/2), A=new T.Matrix4().makeTranslation(0,-bb.min.y,cx).multiply(ROT);
  const c=GEO.c172={L:bb.max.x-bb.min.x,span:bb.max.z-bb.min.z,H:bb.max.y-bb.min.y};   /* internal only: never displayed */
  if(M.parts.wing_skin){ const w=new T.Box3().setFromObject(M.parts.wing_skin); c.rc=w.max.x-w.min.x; }
  const B={key:"c172",c,root:new T.Group(),mats:[],cache:{},byId:{},ed:2,vwInt:true,c7:true};   /* ed/vwInt: no airliner detail or cabin transplant */
  B.mkFlow=o=>c7xFlow(B,o);   /* (E4) 052 setFlow: the airflow's lanes come from this model (186p) */
  /* (E5) the /c172/ viewer's look (site/v2/viewer/model.js): each material is the model's own, a plain MeshStandardMaterial with its
     colour, roughness, metalness and glow. Both faces are drawn, as before: the model's stripes, windshield and door windows face into
     the cabin (on /c172/, which draws front faces only, they vanish from outside), and the glass stays opaque in the model's tint, so
     the white inside walls never show through it. The paint and the stripes keep their mk (skin/wing, stripe, acc), so a livery other
     than the default one still paints them (052 syncI: on the default livery the Cessna wears the model's own white, navy and amber).
     The thin pieces laid on another surface (the stripes, the windshield and door windows, the door seams, the rudder stripe, the air
     inlets) are drawn with a polygon offset, so they never flicker into the skin under them */
  const MSRC={};   /* mk -> the model's material it was made from */
  B.mat=(id,mk,layer,dc)=>{
    const k=id+"|"+mk+(dc?"|d":"");
    if(!B.cache[k]){
      const q=MSRC[mk], sp=SPEC[mk]||SPEC.skin;
      const m=new T.MeshStandardMaterial({color:q?q.color.getHex():sp.c,roughness:q?q.roughness:sp.r,metalness:q?q.metalness:sp.m,side:T.DoubleSide});
      const em=q&&q.emissive&&q.emissive.getHex()?"#"+q.emissive.getHexString():undefined; if(em) m.emissiveIntensity=q.emissiveIntensity;
      if(dc){ m.polygonOffset=true; m.polygonOffsetFactor=-1; m.polygonOffsetUnits=-4; }
      m.userData={id,mk,layer:layer||"ext",base:q?"#"+q.color.getHexString():sp.c,em};
      B.cache[k]=m; B.mats.push(m);
    }
    return B.cache[k];
  };
  /* paint follows a livery (body or wing colour), the two stripes its cheat-line and accent; every other model colour keeps its own
     value as a c7<name> entry of SPEC (taken from the model, not typed here) */
  const WING={wing:1,wing_skin:1,wingtip:1,aileron:1,wing_flaps:1,horizontal_stabilizer:1,elevator:1,elevator_trim_tab:1};
  const mkOf=(pid,mat)=>{ const n=mat.name||""; let k;
    if(n==="paint") k=WING[pid]?"wing":"skin"; else if(n==="stripe2") k="stripe"; else if(n==="stripe") k="acc"; else if(n==="glass") k="glass";
    else { k="c7"+n; if(!SPEC[k]){ SPEC[k]={c:"#"+mat.color.getHexString(),r:mat.roughness,m:mat.metalness}; if(mat.emissive&&mat.emissive.getHex()) SPEC[k].e="#"+mat.emissive.getHexString(); } }
    if(!MSRC[k]) MSRC[k]=mat;
    return k; };
  const pOf=o=>{ for(let q=o;q;q=q.parent) if(q.userData&&q.userData.part_id) return q; return null; };       /* the part group that holds an object */
  const pivOf=o=>{ for(let q=o;q&&q!==M.root;q=q.parent) if(q.userData&&q.userData.hinge) return q; return null; };   /* its nearest hinge */
  /* group parts: every part inside a part's group (wing, engine, elevator, propeller) is highlighted and framed with it */
  const kids={};
  Object.keys(M.parts).forEach(id=>{ for(let q=M.parts[id].parent;q;q=q.parent){ const p=q.userData&&q.userData.part_id; if(p) (kids[p]=kids[p]||[]).push("c7_"+id); } });
  Object.keys(kids).forEach(id=>{ if(PARTS["c7_"+id]) PARTS["c7_"+id].kids=kids[id]; });
  /* one offset of one part node, for a piece of it on side s (1 right, -1 left, 0 the centre). A copy (twin) moves as the viewer moves it (main.js: the first one's
     movement, in its holder's own frame, with z turned over), so the left one of a pair goes out to the left, and the other cylinder of the same side, whose holder
     is turned half round, goes the first one's way. A part one node draws on both sides, in the wing or on a strut or a door: each half to its own side. Any other
     part has one place and goes the way the model says */
  const twM=new Map(), offOf=(q,x,s)=>{ const v=new T.Vector3(x[0],x[1],x[2]), k=q.userData.part_id;
    if(q.userData.twin){ let m=twM.get(q); if(!m){ const r=o=>new T.Matrix4().extractRotation(o.matrixWorld); m=r(q.parent).multiply(new T.Matrix4().makeScale(1,1,-1)).multiply(r(M.parts[k].parent).transpose()); twM.set(q,m); } return v.applyMatrix4(m); }
    if(isTwo(q)) v.z*=s||0; return v; };
  const own={}, two={}, isTwo=q=>{ const k=q.userData.part_id; if(!k||q.userData.twin) return false; if(k in two) return two[k];
    let r=k==="wing"||C7_EXS.has(k)||C7_EXW.has(k); if(!r&&own[k]&&own[k].min.z<-0.03&&own[k].max.z>0.03) for(let p=q.parent;p&&!r;p=p.parent) r=isTwo(p); return two[k]=r; };
  M.root.traverse(o=>{ const k=o.isMesh&&o.userData.part, q=k&&M.parts[k]&&pOf(o); if(!q||q.userData.twin) return; if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); (own[k]=own[k]||new T.Box3()).union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); });
  /* (R057) the explode is composed, not a push from the centre: each half of the wing goes out to its own side, the engine forward
     with the propeller ahead of it, the wheels down, the tail back, the fuselage stays. A mesh the model draws on both sides (the
     spars, ribs, wingtips, tanks, struts, door windows) is cut into its left and right halves here; a part that runs from the
     fuselage out into the wing (the pitot, the cables, the drains, the fuel lines) is cut where the wing starts, and its pieces out
     in the wing go with that half. Offsets: model axes and metres (C7_EXP replaces the model's offset of a group, the others keep
     theirs), a sideways value outward on the right and mirrored on the left */
  const fhw=M.parts.fuselage?new T.Box3().setFromObject(M.parts.fuselage).max.z+0.05:0.6;   /* the wing starts just outside the fuselage's side */
  const inChain=(o,k)=>{ for(let q=o;q;q=q.parent) if(q.userData&&q.userData.part_id===k) return true; return false; };
  const exC=(o,pid,s,ride)=>{ const e=new T.Vector3(), w=C7_EXP.wing;
    for(let q=pOf(o)||M.parts[pid];q;q=q.parent){ const k=q.userData&&q.userData.part_id; if(!k) continue; const x=C7_EXP[k]||q.userData.explode; if(x) e.add(offOf(q,x,s)); }
    if(ride&&s) e.add(new T.Vector3(w[0],w[1],w[2]*s));
    return e.applyMatrix4(ROT).divideScalar(c.L); };
  /* the pieces of one mesh (app axes: +x is the model's right): [geometry, side (1 right, -1 left, 0 the centre)] */
  const cut=(g,cls)=>{ const src=g.index?g.toNonIndexed():g, P=src.attributes.position, n=P.count/3, key=new Array(n), cnt=new Map();
    for(let t=0;t<n;t++){ const i=t*3; key[t]=cls((P.getX(i)+P.getX(i+1)+P.getX(i+2))/3); cnt.set(key[t],(cnt.get(key[t])||0)+1); }
    if(cnt.size<2) return [[g,n?key[0]:0]];
    return [...cnt.keys()].sort().map(k=>{ const ng=new T.BufferGeometry();
      Object.keys(src.attributes).forEach(a=>{ const A=src.attributes[a], z=A.itemSize, arr=new A.array.constructor(cnt.get(k)*3*z); let w=0;
        for(let t=0;t<n;t++) if(key[t]===k) for(let j=0;j<3*z;j++) arr[w++]=A.array[t*3*z+j];
        ng.setAttribute(a,new T.BufferAttribute(arr,z,A.normalized)); });
      return [ng,k]; }); };
  const side=x=>x>=0?1:-1, sideOf=g=>{ g.computeBoundingBox(); const x=(g.boundingBox.min.x+g.boundingBox.max.x)/2; return Math.abs(x)<1e-3?0:side(x); };
  const pieces=(o,pid,g)=>{
    const at=pOf(o)||M.parts[pid], any=f=>{ for(let q=at;q;q=q.parent) if(q.userData&&q.userData.part_id&&f(q.userData.part_id,q)) return true; return false; };   /* what is mounted on one of these parts goes with it */
    const wing=inChain(o,"wing"), reg=C7_EXR.has(o.name)||any(k=>C7_EXR.has(k)), sd=!reg&&any((k,q)=>isTwo(q)); g.computeBoundingBox();
    const mid=Math.max(-g.boundingBox.min.x,g.boundingBox.max.x)<0.15;   /* a small thing on the centre line (the GPS antenna) is not cut in two */
    const list=reg?cut(g,x=>Math.abs(x)>fhw?side(x):0):sd?mid?[[g,0]]:cut(g,side):[[g,null]];
    return list.map(([pg,s])=>{ if(s===null) s=sideOf(pg);
      return [pg,exC(o,pid,s,reg||(sd&&!wing&&any(k=>C7_EXW.has(k)))),s]; }); };
  /* pull («فكّ القطعة»): the part itself and every part group above it, each with its way out: its own explode offset without those of the groups it is on
     (as /c172/ takes a part out: a plate under the wing comes down, not up through the wing), as a unit vector of the airliners' default pull length
     (052 PULLD [0,0.35,0], the way of a part with no offset); so pulling the wing or the engine moves every mesh in it the same way */
  const PL=0.35, pgC={};
  const pgDir=(q,s)=>{ const k=q.uuid+"|"+s; if(!pgC[k]){ const x=q.userData.explode, e=x?offOf(q,x,s).applyMatrix4(ROT):new T.Vector3(); pgC[k]=e.lengthSq()>1e-12?e.normalize().multiplyScalar(PL):new T.Vector3(0,PL,0); } return pgC[k]; };
  const pgOf=(o,pid,s)=>{ const r=[]; for(let q=pOf(o)||M.parts[pid];q;q=q.parent){ const k=q.userData&&q.userData.part_id; if(k&&PARTS["c7_"+k]){ const v=pgDir(q,s); r.push(["c7_"+k,v.x,v.y,v.z]); } } return r; };
  const W=new T.Matrix4(), riders=[], small=[], decal=[];
  M.root.traverse(o=>{
    if(!o.isMesh) return;
    let pid=o.userData.part; if(!M.parts[pid]) pid=o.name==="panel_body"?"g1000_displays_gi275":null;   /* the panel body carries the displays */
    const id="c7_"+pid, P=pid&&PARTS[id]; if(!P) return;
    const lay=P.int?"int":"ext", mat=B.mat(id,mkOf(pid,o.material),lay,C7_DECAL.test(o.name)), pv=pivOf(o), own=pv&&pOf(pv);
    pieces(o,pid,o.geometry.clone().applyMatrix4(W.multiplyMatrices(A,o.matrixWorld))).forEach(([g,d,s])=>{
      const pg=pgOf(o,pid,s), m=new T.Mesh(g,mat), u={id,layer:lay,mirror:false,dir:[d.x,d.y,d.z],child:false,piv:null,hinge:null,nl:false,pg};
      m.userData=u; (B.byId[id]=B.byId[id]||[]).push(m); if(/_stripe$|_seams$|^cowl_belly$/.test(o.name)) decal.push(m);
      if(M.parts[pid]&&M.parts[pid].userData.detail){ g.computeBoundingBox(); small.push([m,g.boundingBox.getCenter(new T.Vector3()),M.parts[pid].userData.focus[3],pg.map(q=>q[0])]); }
      if(own&&own.userData.part_id!==pid){ riders.push([m,"c7_"+own.userData.part_id,pv.userData.side===-1]); return; }   /* the trim tab turns with the elevator */
      if(pv){ const w=new T.Vector3().setFromMatrixPosition(pv.matrixWorld).applyMatrix4(A), ax=(pv.userData.hinge==="y"?new T.Vector3(0,1,0):new T.Vector3(0,0,1)).transformDirection(pv.matrixWorld).transformDirection(ROT);
        if(pv.userData.side===-1){ ax.negate(); u.mirror=true; u.dir[0]=-u.dir[0]; }   /* the left surface follows the airliners' mirror rule: a diff surface (aileron) deflects the other way, a flap the same way; moveParts mirrors dir[0] back */
        u.piv=[w.x,w.y,w.z]; u.hinge=[[w.x,w.y,w.z],[w.x+ax.x,w.y+ax.y,w.z+ax.z]]; }
      else if((ANIM[id]&&ANIM[id].pv==="build")||inChain(o,"propeller")||inChain(o,"spinner")){ const w=new T.Vector3().setFromMatrixPosition(M.parts.propeller.matrixWorld).applyMatrix4(A); u.piv=[w.x,w.y,w.z]; if(pid!=="propeller") u.turn="c7_propeller"; }   /* the propeller turns about its hub, and what is bolted to it (the blade tips, the spinner and its screws, the hub's parts) turns with it: 012 and 052 read u.turn */
      B.root.add(m);
    });
  });
  prepAnim(B);
  const rid=[];
  riders.forEach(([m,hid,mir])=>{ const L=(B.byId[hid]||[]).filter(h=>h.parent===B.root), host=L.find(h=>!!h.userData.mirror===mir)||L[0]; if(!host){ B.root.add(m); return; }
    const p=host.userData.P||[0,0,0]; m.geometry.translate(-p[0],-p[1],-p[2]); m.userData.child=true; m.userData.cf=true; host.add(m); rid.push(m); });
  /* a rider pulled by itself (the trim tab) comes off its host; pulled with its host's group it simply rides along (052 calls this
     each frame with the pulled values and the pull length) */
  const hq=new T.Quaternion(), rv=new T.Vector3();
  B.c7Pull=(pulled,k)=>rid.forEach(m=>{ const u=m.userData, hp=m.parent.userData.pg||[]; let nv=0, g=null;
    (u.pg||[]).forEach(q=>{ if(hp.some(z=>z[0]===q[0])) return; const v=pulled[q[0]]||0; if(v>nv){ nv=v; g=q; } });
    if(!g){ m.position.set(0,0,0); return; }
    rv.set(g[1],g[2],g[3]).multiplyScalar(nv*k).applyQuaternion(hq.copy(m.parent.quaternion).conjugate()); m.position.copy(rv); });
  /* the small parts (site/v2/viewer/parts/): model.js chooseSmall says which are drawn: the ones big enough on the screen, and the one
     chosen, isolated or taken off, or what is mounted on it. By the drawn layer (0), so the X-ray and the cockpit view (which use .visible and layer 1) are not undone; 052 calls it before each picture */
  const sv=new T.Vector3(), rows=small.map(([m,c,z,q])=>{ m.geometry.computeBoundingBox(); m.geometry.boundingBox.getCenter(c); return {m,c,q,n:1,z,at:new T.Vector3(),near:false,on:false}; });
  B.c7Near={}; Object.keys(M.parts).forEach(id=>{ const f=M.parts[id].userData.detail&&M.parts[id].userData.focus; if(f) B.c7Near["c7_"+id]=[new T.Vector3(f[0],f[1],f[2]).applyMatrix4(A),f[3]]; });
  /* c7At(id): that point now, on the piece it lies on: it goes with it when the part is taken out, spread apart or turned in the engine lab. null: the piece is not shown
     (with any: also of a hidden one, as an inside part is chosen before the sync that draws it) */
  B.root.children.forEach(m=>{ const p=m.userData.P; if(p) m.position.set(p[0],p[1],p[2]); });   /* a hinged mesh (a control surface, the propeller) stands at its hinge: moveParts puts it there only at the first picture */
  B.root.updateMatrixWorld(true); Object.keys(B.c7Near).forEach(id=>{ const n=B.c7Near[id], bx=new T.Box3(), c=new T.Vector3(); let d0=Infinity; (B.byId[id]||[]).forEach(m=>{
    if(!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bx.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); const d=bx.distanceToPoint(n[0])+0.01*bx.getCenter(c).distanceTo(n[0]); if(d<d0){ d0=d; n[2]=m; } }); if(n[2]) n[3]=n[2].worldToLocal(n[0].clone()); });
  const av=new T.Vector3(); B.c7At=(id,any)=>{ const n=B.c7Near[id]; if(!n) return null; if(!n[2]) return n[0]; return any||n[2].visible?av.copy(n[3]).applyMatrix4(n[2].matrixWorld):null; };
  B.c7Small=(cam,h,s)=>{ const k=h/(2*Math.tan(cam.fov*Math.PI/360)), near=q=>q.some(i=>i===s.sel||(s.grp&&s.grp.indexOf(i)>=0)||(s.isolate&&s.isolate.has(i))||(s.pulled&&s.pulled.has(i)));
    const L=rows.filter(r=>{ if(!r.m.visible||(r.m.layers.mask&2)) return false; r.near=near(r.q); r.at.copy(r.c).applyMatrix4(r.m.matrixWorld); return true; }); C7M.chooseSmall(L,cam,k,sv);
    L.forEach(r=>{ if(r.on) r.m.layers.enable(0); else r.m.layers.disable(0); });
    decal.forEach(m=>{ if(m.layers.mask&2) return; if(s.layer==="int") m.layers.disable(0); else m.layers.enable(0); }); };   /* the painted stripes and seam lines: an X-ray that looks through the skin does not draw them */
  /* the inside meshes that stand clear of the meshes of some parts, in the aircraft as it is put together (186p c7xAround does not draw them) */
  let boxes=null;
  B.c7Far=ids=>{ if(!boxes){ boxes=new Map(); B.root.updateMatrixWorld(true); Object.keys(B.byId).forEach(k=>B.byId[k].forEach(m=>{ if(boxes.has(m)) return; const g=m.geometry; if(!g.boundingBox) g.computeBoundingBox();
        const e=m.matrixWorld.elements, b=g.boundingBox.clone(), p=m.parent===B.root?m.userData.P||[0,0,0]:[e[12],e[13],e[14]]; boxes.set(m,b.translate(new T.Vector3(p[0],p[1],p[2]))); })); }
    const own=[]; ids.forEach(id=>(B.byId[id]||[]).forEach(m=>own.push(boxes.get(m)))); const far=new Set();
    const wide=own.map(b=>b.clone().expandByScalar(Math.max(0.3,0.5*b.getSize(new T.Vector3()).length())));
    boxes.forEach((b,m)=>{ if(m.userData.layer==="int"&&!wide.some(w=>w.intersectsBox(b))) far.add(m); }); return far; };
  /* a group part without meshes of its own (the engine) answers for its parts' meshes */
  Object.keys(kids).forEach(id=>{ const k="c7_"+id; if(!B.byId[k]) B.byId[k]=[].concat.apply([],kids[id].map(q=>B.byId[q]||[])); });
  return B;
}

/* 2D drawing (no 3D) and thumbnails from the generated outlines (C7D.views: plan nose up, side nose left; largest first; a row holds
   one outline per piece of the part, so the two tanks or the cable runs are drawn apart, never as one hull across the cabin) */
/* small outlines (under 14 units on a side, about 12 px on a phone: the propeller, trim tab, strut, wheels…) take a tap a few px
   around them: each layer is drawn as [the other outlines][an invisible wide copy of each small outline (a transparent stroke of
   about 20 screen px; inline style, so .sel never paints it)][the small outlines], so a tap on any outline still opens that outline's
   part and a tap just beside a small one opens it rather than the larger part under it. The first, largest outline of a part is its
   one keyboard stop; the others are only for the pointer. */
const C7V={}, C7_HIT="fill:none;stroke:transparent;stroke-width:12px;stroke-linejoin:round;vector-effect:non-scaling-stroke;pointer-events:stroke";
const c7Box=q=>{ const n=q.split(/[ ,]/).map(Number); let x0=1/0,x1=-1/0,y0=1/0,y1=-1/0;
  for(let i=0;i+1<n.length;i+=2){ x0=Math.min(x0,n[i]); x1=Math.max(x1,n[i]); y0=Math.min(y0,n[i+1]); y1=Math.max(y1,n[i+1]); } return [x0,y0,x1,y1]; };
const c7Thin=q=>{ const b=c7Box(q); return Math.min(b[2]-b[0],b[3]-b[1])<14; };
/* three crowded nose parts of the plan stay where the model puts them, but get a tap pad (the fairing round the nose wheel: behind its tail, where no other small part stands, 9 units beyond its long edges): the propeller (seen edge-on from above, a
   sliver whose middle lies under the spinner) and the nose-gear fork (between the strut, the tyre and the fairing). A pad is an
   invisible polygon on top of the layer at an end of the part's long side ("both" ends, or the "start": the low x / y end): it reaches
   1/5 of the part's length in from that end and 10 units out (about 7 px on a phone), and 3 units beyond its two long edges, so a tap
   beside the spinner opens the propeller and a tap just beside the nose wheel, at the fork's height, opens the fork. A pad stops at the
   box of every other small outline it would reach or touch (the spinner, the nose wheel's tyre, its fairing: their own outlines keep their
   taps), so it covers only empty ground, the cowling's large outline and the small parts' wider tap strokes. Pads are not drawn
   (inline style, so .sel never paints them) and are no keyboard stop. */
const C7V_PAD={plan:{propeller:"both",nose_gear_fork:"start",nose_wheel_fairing:["end",9]}}, C7_PAD="fill:transparent;stroke:none;pointer-events:all";
function c7Pads(q,pad0,others){
  const [how,side=3]=[].concat(pad0), [x0,y0,x1,y1]=c7Box(q), hz=x1-x0>=y1-y0, a0=hz?x0:y0, a1=hz?x1:y1, c0=(hz?y0:x0)-side, c1=(hz?y1:x1)+side, len=a1-a0, out=[], r=v=>Math.round(v*10)/10;
  const pad=(s,e)=>{ (others||[]).forEach(b=>{ const bs=hz?b[0]:b[1], be=hz?b[2]:b[3], cs=hz?b[1]:b[0], ce=hz?b[3]:b[2];   /* another small outline in the pad's way */
      if(ce<=c0||cs>=c1||be<=s-2||bs>=e+2) return; if((bs+be)/2>=(s+e)/2) e=Math.min(e,bs-2); else s=Math.max(s,be+2); });   /* 2 units (1.5 px on a phone) clear of its edge */
    if(e-s>=2) out.push((hz?[[s,c0],[e,c0],[e,c1],[s,c1]]:[[c0,s],[c1,s],[c1,e],[c0,e]]).map(p=>r(p[0])+","+r(p[1])).join(" ")); };
  if(how!=="end") pad(a0-10,a0+len/5); if(how!=="start") pad(a1-len/5,a1+10); return out;
}
function c7View(k){
  if(C7V[k]) return C7V[k];
  const V=C7D.views[k], reg=[], rows=[], L={ext:["","","",""],int:["","","",""]}, PAD=C7V_PAD[k]||{}; let tx="";
  const small=lay=>V.r.filter(r=>PARTS["c7_"+r[0]]&&(r[1]==="int")===(lay==="int")).flatMap(r=>r.slice(2).filter(c7Thin).map(q=>[r[0],c7Box(q)]));   /* the small outlines of a layer, for the pads */
  V.r.forEach(r=>{ const id="c7_"+r[0], p=PARTS[id]; if(!p) return; rows.push(r);
    const pts=r.slice(2), b=L[r[1]==="int"?"int":"ext"];
    pts.forEach((q,i)=>{ const t=c7Thin(q);
      b[t?2:0]+=`<polygon class="hs" data-id="${id}" data-sys="${p.sys}" ${i?'aria-hidden="true"':`role="button" tabindex="0" aria-label="${esc(p.ar)}"`} points="${q}"/>`;
      if(t) b[1]+=`<polygon class="hs hit" data-id="${id}" aria-hidden="true" style="${C7_HIT}" points="${q}"/>`;
      if(PAD[r[0]]&&!i) c7Pads(q,PAD[r[0]],small(r[1]).filter(o=>o[0]!==r[0]).map(o=>o[1])).forEach(s=>{ b[3]+=`<polygon class="hs hit pad" data-id="${id}" aria-hidden="true" style="${C7_PAD}" points="${s}"/>`; }); });
    reg.push([k,r[1],id]); if(r[1]!=="int") tx+=pts.map(q=>`<polygon class="hs" data-id="${id}" data-sys="${p.sys}" points="${q}"/>`).join(""); });
  /* the small parts (V.s): drawn only while chosen (app.html, .layer-sm), with a ring round each piece that is hard to see; found by the list, the search and the 3D view */
  const sm=(V.s||[]).map(r=>{ const id="c7_"+r[0], p=PARTS[id]; if(!p) return ""; rows.push([r[0],"sm"].concat(r.slice(1))); reg.push([k,"sm",id]);
    return r.slice(1).map(q=>{ const b=c7Box(q); return `<polygon class="hs" data-id="${id}" data-sys="${p.sys}" aria-hidden="true" points="${q}"/>`+(Math.max(b[2]-b[0],b[3]-b[1])<24?`<circle class="hs line" data-id="${id}" aria-hidden="true" cx="${Math.round((b[0]+b[2])*5)/10}" cy="${Math.round((b[1]+b[3])*5)/10}" r="13" style="fill:none"/>`:""); }).join(""); }).join("");
  const ext=L.ext.join(""), int=L.int.join("");
  const gl=k==="side"&&V.gy?`<line class="ln" x1="6" y1="${V.gy}" x2="${V.w-6}" y2="${V.gy}"/>`:"";
  /* the drawing's viewBox is the aircraft plus a margin (the frame's empty band is not drawn), so the parts come out larger */
  let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0; rows.forEach(r=>r.slice(2).forEach(q=>{ const n=q.split(/[ ,]/).map(Number);
    for(let i=0;i+1<n.length;i+=2){ x0=Math.min(x0,n[i]); x1=Math.max(x1,n[i]); y0=Math.min(y0,n[i+1]); y1=Math.max(y1,n[i+1]); } }));
  if(gl) y1=Math.max(y1,V.gy);
  const vb=x1>x0&&y1>y0?[Math.max(0,x0-8),Math.max(0,y0-8),Math.min(V.w,x1+8)-Math.max(0,x0-8),Math.min(V.h,y1+8)-Math.max(0,y0-8)].map(v=>Math.round(v*10)/10).join(" "):`0 0 ${V.w} ${V.h}`;
  return C7V[k]={svg:`<svg class="c7v" viewBox="${vb}" role="group" aria-label="${k==="plan"?"منظر علوي":"منظر جانبي"}">${gl}<g class="layer-ext">${ext}</g><g class="layer-int">${int}</g>${sm?`<g class="layer-sm">${sm}</g>`:""}</svg>`,reg,rows,thumbExt:tx,gl,w:V.w,h:V.h};
}
(function(){
  const oViews=views, oThumb=partThumb, oBest=bestView;
  views=function(ac){ if(ac!=="c172") return oViews(ac); return CACHE.c172||(CACHE.c172={plan:c7View("plan"),side:c7View("side")}); };
  /* the view where the part's outline covers more of the drawing */
  const area=(k,id)=>{ const r=c7View(k).rows.find(q=>"c7_"+q[0]===id); if(!r) return 0; const n=r.slice(2).join(" ").split(/[ ,]/).map(Number), xs=n.filter((v,i)=>i%2===0), ys=n.filter((v,i)=>i%2===1);
    return (Math.max.apply(null,xs)-Math.min.apply(null,xs)+1)*(Math.max.apply(null,ys)-Math.min.apply(null,ys)+1)/(c7View(k).w*c7View(k).h); };
  bestView=function(ac,id){ if(ac!=="c172") return oBest(ac,id); return area("side",id)>area("plan",id)?"side":"plan"; };
  /* a light thumbnail: the outer outlines and the part itself (an inner part is drawn on top) */
  partThumb=function(ac,id,view){
    if(ac!=="c172") return oThumb(ac,id,view);
    const key="c172|"+id+"|"+view; if(THUMBS[key]!==undefined) return THUMBS[key];
    const V=c7View(view==="side"?"side":"plan"), r=V.rows.find(q=>"c7_"+q[0]===id);
    if(!r) return (THUMBS[key]="");
    const hl=r[1]!=="ext"?r.slice(2).map(q=>`<polygon class="hs" data-id="${id}" points="${q}"/>`).join(""):"";
    /* a part too small to see at thumbnail size (every outline under 24 units across: the trim tab, the drains, a cap) gets a ring
       around each of its outlines */
    const bx=r.slice(2).map(q=>{ const n=q.split(/[ ,]/).map(Number), xs=n.filter((v,i)=>i%2===0), ys=n.filter((v,i)=>i%2===1);
      return [Math.min.apply(null,xs),Math.min.apply(null,ys),Math.max.apply(null,xs),Math.max.apply(null,ys)]; });
    const mk=bx.every(b=>Math.max(b[2]-b[0],b[3]-b[1])<24)?bx.map(b=>`<circle class="mk" cx="${Math.round((b[0]+b[2])*5)/10}" cy="${Math.round((b[1]+b[3])*5)/10}" r="22"/>`).join(""):"";
    const css=`<style>${THUMB_BASE}.hs{opacity:.2}.hs[data-id="${id}"]{fill:#F08A4B;stroke:#B83A08;stroke-width:2;opacity:1}.mk{fill:none;stroke:#B83A08;stroke-width:5}</style>`;
    return (THUMBS[key]=svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${V.w} ${V.h}">${css}${V.gl}${V.thumbExt}${hl}${mk}</svg>`));
  };
})();

/* HUD: the name and verified facts only (never the model's box) */
(function(){
  const o=hudUpdate;
  hudUpdate=function(){ if(S.ac!=="c172") return o(); const h=$("#hud"); if(!h) return;
    const pw=c7Fact("engine.power"), mt=c7Fact("weight.max_takeoff_landing");
    h.innerHTML=`<span><b>CESSNA 172S</b></span>${pw?`<span>${esc(pw)}</span>`:""}${mt?`<span>MTOW ${esc(mt)}</span>`:""}`; };
})();

/* the Cessna's notes in the tabs it has no airliner content for. Its cockpit is 186k (the v2 cockpit in the Cockpit tab): ckT and ckB
   serve its one-line fallback and its «show the displays on the model» button there; ckP was the note shown before it came, kept with
   its English (no translation is deleted) */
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
c7Extra(Object.keys(C7A_TXT).map(k=>C7A_TXT[k]));
(function(){
  /* MCDU tab: the 172 has none */
  const oMH=mcHTML, oMM=mcMount;
  mcHTML=function(){ if(S.ac!=="c172") return oMH();
    return `<div class="uiEmpty c7note" role="note"><p>${C7A_TXT.mcP[0]}</p><button type="button" class="btn" data-c7tab="ckpt">${C7A_TXT.mcB[0]}</button></div>`; };
  mcMount=function(root){ if(S.ac!=="c172") return oMM(root);
    root.onclick=e=>{ const b=e.target.closest&&e.target.closest("[data-c7tab]"); if(b) setTab(b.dataset.c7tab); }; };
  /* AMM tab: the training tasks are the airliners' */
  const oA=ammHTML;
  ammHTML=function(){ const h=oA(); return S.ac==="c172"&&JETS?h.replace('<p class="ammnote">',`<p class="ammnote c7note" role="note">${C7A_TXT.amm[0]}</p><p class="ammnote">`):h; };
  /* fly tab: the Cessna flies since D7 (186m: its setup, panels, HUD and coach), so the A6 note and the refusal of a saved c172
     choice are gone; flyN and flyX stay in C7A_TXT with their English (no translation is deleted), unused */
})();

/* ---- the Cessna part card's detail block (A7). The free part (name, English name, ATA, group, function) is in the card for everyone;
   the detailed card (description, where it is, inspection points, pilot notes, related parts, lessons) is section 1 and lives in one
   place per copy, given by c7State:
     "inline"  the owner's private review copy (BIRJIS_C172.full): its own data in C7_INLINE (filled by that copy only);
     "fetch"   the website, for an item listed in this deploy's visibility meta (tools/pages/c7_site.mjs): /api/part/1/<id>;
     "review"  the website, for an item this deploy does not publish yet (drafts in production): «قيد المراجعة», no request;
     "absent"  the Claude copies: «البطاقة الكاملة على موقع بيرجس».
   The state comes first and the lock second, and an id that is not in the meta is never fetched (AMENDMENTS B6). */
const C7_INLINE={parts:null,lessons:null};
let C7_VIS=null;
function c7Visible(kind,id){
  if(!C7_VIS){ C7_VIS={};
    [["lesson","birjis-c7l"],["part","birjis-c7p"]].forEach(([k,n])=>{ let c=""; try{ const m=document.querySelector(`meta[name="${n}"]`); c=m&&m.getAttribute("content")||""; }catch(e){}
      C7_VIS[k]=new Set(c.split(",").map(s=>s.trim()).filter(Boolean)); }); }
  return !!(C7_VIS[kind]&&C7_VIS[kind].has(id));
}
function c7State(kind,id){
  id=String(id||"").replace(/^c7_/,"");
  if(acC7Full()) return "inline";
  if(ACCT.v2) return c7Visible(kind,id)?"fetch":"review";
  return "absent";
}
/* the owner of a Claude link (Claude says so: ACCT.owner, or an owner account) reading a copy without the Cessna's texts: they are in
   his private full copy, so a box says that instead of «يحتاج كود» or «على الموقع» only */
function c7LinkOwner(){ return !!(ACCT.owner||(ACCT.user&&ACCT.user.owner)); }
function c7OwnerAbsent(){ return c7LinkOwner()&&c7State("lesson","E001")==="absent"; }
const C7C_TXT={
  rev:["البطاقة التفصيلية قيد المراجعة: تُنشر بعد أن يراجعها مهندس أو طيار مؤهل.","The detailed card is under review: it is published once a qualified engineer or pilot has checked it."],
  site:["البطاقة الكاملة على موقع بيرجس: الوصف ومكان القطعة ونقاط الفحص وملاحظات الطيار.","The full card is on the Birjis website: the description, where the part is, the inspection points and the pilot notes."],
  own:["أنت صاحب هذا الرابط: البطاقة الكاملة لهذه القطعة (الوصف ومكانها ونقاط الفحص وملاحظات الطيار) في نسختك الخاصة الكاملة من بيرجس. هذا الرابط العام فيه اسمها ووظيفتها فقط.","You own this link: this part's full card (the description, where it is, the inspection points and the pilot notes) is in your private full copy of Birjis. This public link has its name and function only."],
  load:["جارٍ تحميل البطاقة التفصيلية…","Loading the detailed card…"],
  err:["تعذّر تحميل البطاقة التفصيلية. تأكد من الاتصال.","The detailed card could not be loaded. Check the connection."],
  retry:["أعد المحاولة","Try again"],
  in:["سجّل دخولك لرؤية البطاقة التفصيلية.","Sign in to see the detailed card."],
  inB:["تسجيل الدخول","Sign in"],
  desc:["الوصف","Description"], loc:["مكانها","Where it is"], insp:["نقاط الفحص (للمهندس)","Inspection points (for the engineer)"],
  pil:["ملاحظات الطيار","Pilot notes"], rel:["قطع ذات صلة","Related parts"], les:["اعرضها في الدروس","In the lessons"],
  nr:["قيد التحقق","Being checked"], draft:["مسودة قيد المراجعة","Draft under review"], grp:["المجموعة","Group"],
  apx:["الموقع تقريبي","Approximate location"], apxW:["مكانها على المجسّم تقريبي إلى أن تصل صورة من الطائرة.","Its place on the model is approximate until a photo of the aircraft settles it."]};   /* place_approx: the mark in the free part of the card, and the line under «مكانها» (render.mjs says the same on the website) */
c7Extra(Object.keys(C7C_TXT).map(k=>C7C_TXT[k]));
/* render.mjs's inline() (C7R: escaped text, {{fact:…}} as <bdi class="fact">); an older browser without String.prototype.matchAll gets
   the same text with the facts written in, still escaped */
function c7Inline(t,F,en){ try{ return C7R.inline(t,F||{},!!en); }catch(e){ return esc(String(t==null?"":t).replace(/\{\{fact:([a-z0-9_.]+)\}\}/g,(m,k)=>C7R.factText((F||{})[k]))); } }
/* ---- the Cessna's texts in English (the app's English mode). Each Arabic text X of a lesson, a part card, a cockpit hotspot or the cockpit
   modes has its English in X with _ar replaced by _en, or in X+"_en" (summary_ar → summary_en, text → text_en, items → items_en: the
   content files' model, CLAUDE.md, checked by validate:content). c7EnObj(o): a copy of o whose every Arabic text (a string, or a list of
   strings) is its English, under the same key, so the code that draws the Arabic draws the English unchanged; null when one of them has
   no English yet (the caller then shows that unit in Arabic, marked lang="ar" dir="rtl", with the «Arabic only for now» note). needs_review,
   notes and sources stay Arabic; a text with no Arabic letter (a formula, a code) is kept as it is. */
const C7_ARX=/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/, C7_ENSKIP={needs_review:1,reviewed_by:1,note:1,sources:1,_comment:1,title_ar:1,name_ar:1};
function c7En(){ return typeof IL!=="undefined"&&IL.lang==="en"; }
function c7EnKey(k){ return /_ar$/.test(k)?k.slice(0,-3)+"_en":k+"_en"; }
function c7EnObj(o){
  if(!o||typeof o!=="object") return o; const r=Object.assign({},o);
  for(const k of Object.keys(o)){ if(C7_ENSKIP[k]||/_en$/.test(k)) continue; const v=o[k], e=o[c7EnKey(k)];
    if(typeof v==="string"){ if(!C7_ARX.test(v)) continue; if(typeof e!=="string"||!e.trim()) return null; r[k]=e; }
    else if(Array.isArray(v)&&v.length&&v.every(x=>typeof x==="string")){ if(!v.some(x=>C7_ARX.test(x))) continue;
      if(!Array.isArray(e)||e.length!==v.length||e.some(x=>typeof x!=="string"||!x.trim())) return null; r[k]=e.slice(); }
    else if(Array.isArray(v)&&v.length&&v.every(x=>x&&typeof x==="object")){ const q=v.map(c7EnObj); if(q.some(x=>!x)) return null; r[k]=q; } }   /* a motion's steps: each its own text and English */
  return r;
}
/* AMENDMENTS B1 in the app: a number shown to the student comes from a VERIFIED fact. The card's text (from /api/part/1, or the
   review copy's inline data) may cite a fact still under review; its value is never written out: that spot reads «قيد التحقق» */
function c7Shown(F,ar){ const w=c7En()&&!ar?"being checked":"قيد التحقق", o={};   /* ar: for a text left in Arabic in English mode */ Object.keys(F||{}).forEach(k=>{ const f=F[k]; o[k]=f&&f.status==="verified"?f:{value:w,unit:"",status:"withheld",source_id:f&&f.source_id||""}; }); return o; }
/* the detailed card in the language on screen: in English each section (description, location, inspection points, pilot notes) is its
   English (description_en, …: c7EnObj) when the card has it, else its Arabic marked lang="ar" dir="rtl" with one «Arabic only for now»
   line; a fact not verified reads "being checked" in an English text. Arabic: as before, byte for byte. */
function c7CardHTML(p,F,state){
  const en=c7En(), FV=c7Shown(F,true), FE=en?c7Shown(F):FV, T=k=>C7C_TXT[k][0];
  let arN=0;
  const pick=k=>{ const v=p[k]; if(!en||v==null) return [v,false]; const e=c7EnObj({[k]:v,[c7EnKey(k)]:p[c7EnKey(k)]}); if(e) return [e[k],false]; arN++; return [v,true]; };
  const I=(t,ar)=>en&&!ar?c7Inline(t,FE,true):c7Inline(t,FV), li=(a,ar)=>(a||[]).map(x=>`<li>${I(x,ar)}</li>`).join(""), sk=(x,ar)=>`<div data-il-skip${en?ar?' lang="ar" dir="rtl"':' lang="en" dir="ltr"':""}>${x}</div>`;   /* dir: the card itself is direction:rtl */
  /* the headings and the chip rows (related parts, lessons) in English: left to right as well (the page dictionary writes their English);
     in Arabic they carry no attribute, as before */
  const LTR=en?' dir="ltr" lang="en"':"", H=k=>`<h3${LTR}>${T(k)}</h3>`;
  const [ds,dA]=pick("description_ar"), [lc,lA]=pick("location_ar"), [ins,iA]=pick("inspection_ar"), [pn,pA]=pick("pilot_notes_ar");
  let h=p.status!=="published"&&p.status!=="reviewed"?`<p><span class="uiBadge">${T("draft")}</span></p>`:"";
  /* said once per card, when something on it has no English: under the function line (c7ArNote, placed before this block is drawn) or else here */
  if(en&&arN&&!document.getElementById("c7ArNote")) h+=`<p class="status" data-il-skip>This is available in Arabic only for now.</p>`;
  const d=String(ds||"").split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
  if(d.length) h+=H("desc")+sk(d.map(x=>`<p>${I(x,dA)}</p>`).join(""),dA);
  if(lc) h+=H("loc")+(p.place_approx?`<p class="status"${LTR}>${T("apxW")}</p>`:"")+sk(`<p>${I(lc,lA)}</p>`,lA);
  if(ins&&ins.length) h+=H("insp")+sk(`<ul>${li(ins,iA)}</ul>`,iA);
  if(pn&&pn.length) h+=H("pil")+sk(`<ul>${li(pn,pA)}</ul>`,pA);
  const rel=(p.related||[]).map(x=>"c7_"+x).filter(k=>PARTS[k]);
  if(rel.length) h+=`${H("rel")}<div class="c7chips"${LTR}>${rel.map(k=>`<button type="button" class="uiRel" data-uirel="${esc(k)}"><i class="uiDot" style="--c:var(--${PARTS[k].sys})"></i>${esc(PARTS[k].ar)}</button>`).join("")}</div>`;
  /* the lessons that show this part: each opens in the Lessons tab (c7OpenLesson, 186l), in its own state there; on the website the link
     keeps the lesson page's address for a new tab */
  const ls=(p.lessons||[]).filter(x=>/^[EP]\d{3}$/.test(x)).map(x=>[x,((typeof C7D!=="undefined"&&C7D.lessons)||[]).find(r=>r[0]===x)]);
  if(ls.length) h+=`${H("les")}<div class="c7chips" data-il-skip${LTR}>${ls.map(([x,r])=>{ const t=`<bdi>${x}</bdi> ${esc(r?ilTA(r[3],r[4]):"")}`;
    return state==="fetch"?`<a data-c7lesson="${x}" href="/c172/lessons/${x[0]==="E"?"engineer":"pilot"}/${x.toLowerCase()}/">${t}</a>`:`<button type="button" data-c7lesson="${x}">${t}</button>`; }).join("")}</div>`;
  /* the reviewers' claims have no English (needs_review stays Arabic, CLAUDE.md): in English the section says how many points are checked */
  if(p.needs_review&&p.needs_review.length) h+=H("nr")+(en?sk(`<p>${p.needs_review.length===1?"One point of this card is":p.needs_review.length+" points of this card are"} still being checked against published sources.</p>`)
    :sk(`<ul>${p.needs_review.map(n=>`<li>${I(n.claim_ar)}</li>`).join("")}</ul>`));
  return h;
}
/* the review copy's detailed cards: C7_INLINE.parts, written by tools/pages/review_book.mjs alone, opened once (again if it is replaced).
   Accepted forms: {parts:{<id>:<card>}, facts} (shared facts), the same as JSON text or a {z,n} raw-deflate payload (dlrUnz, 107), or one
   entry per id ({<id>:<card>} or {<id>:{part, facts}}, like the /api/part/1/<id> answer). The facts the card cites come on top of the
   page's own (C7D, public); c7CardHTML shows a fact only when it is verified. */
let C7_PIN=null;
function c7PartInline(src){
  try{ const raw=typeof C7_INLINE!=="undefined"&&C7_INLINE.parts; if(!raw) return null;
    if(!C7_PIN||C7_PIN.raw!==raw){ let d=raw; if(typeof d==="string") d=JSON.parse(d); else if(typeof d.z==="string"&&d.n&&!d.parts) d=JSON.parse(dlrUnz(d.z,d.n)); C7_PIN={raw,d}; }
    const d=C7_PIN.d, C=typeof C7D!=="undefined"&&C7D.facts||{}, e=d.parts?d.parts[src]:d[src]; if(!e||typeof e!=="object") return null;
    const p=d.parts?e:e.part||e; return p&&typeof p==="object"?{part:p,facts:Object.assign({},C,d.parts?d.facts:e.facts)}:null;
  }catch(e){ return null; }
}
const C7C={}, C7P={};   /* this session's answers of /api/part/1/<id>: {st, j} (200, 404 and a second 402 are kept); C7P: requests on the way */
function c7ArNote(on){ const sm=document.getElementById("cSum"), n=document.getElementById("c7ArNote");
  if(on&&sm&&!n) sm.insertAdjacentHTML("afterend",`<p class="status" id="c7ArNote" data-il-skip>This is available in Arabic only for now.</p>`); else if(!on&&n) n.remove(); }
/* a state line (sign in, under review, retry): a flex row, so inside the card (direction:rtl) its English would start from the right
   edge under the left-aligned English function line; in English it is a left-to-right row (its text: the page dictionary's English) */
function c7Note(k,btn){ return `<p class="status c7st" role="note"${c7En()?' dir="ltr" lang="en"':""}>${C7C_TXT[k][0]}${btn||""}</p>`; }
function c7Card(id){
  const box=document.getElementById("c7Det"), p=PARTS[id], card=document.getElementById("card"); if(!box||!p) return;
  const src=p.src, st=c7State("part",src);
  /* the free part: the catalog group next to the level and ATA badges */
  try{ const m=document.getElementById("uiCardMeta"), g=p.c7g, gt=typeof C7D!=="undefined"&&C7D.groups&&C7D.groups[g];
    /* one inner span: the badge is a flex box, so loose text and the <bdi> would be separate items (the space lost, their order
       flipped in English); dir="auto" gives the line its own direction in each language */
    const gn=IL.lang==="en"?C7_GRP_EN[g]||"":gt?String(gt).replace(/،[^،]*$/,"").trim():"";
    if(m&&g&&!m.querySelector(".c7grp")) m.insertAdjacentHTML("beforeend",`<span class="uiBadge c7grp" data-il-skip><span dir="auto">${esc(ilTA(C7C_TXT.grp[0],C7C_TXT.grp[1]))} <bdi>${esc(g)}</bdi>${gn?" · "+esc(gn):""}</span></span>`);
    if(m&&p.apx&&!m.querySelector(".c7apx")) m.insertAdjacentHTML("beforeend",`<span class="uiBadge c7apx" data-il-skip>${esc(ilTA(C7C_TXT.apx[0],C7C_TXT.apx[1]))}</span>`); }catch(e){}
  ["cComp","cFx","cIns"].forEach(k=>{ const e=document.getElementById(k), d=e&&e.closest("details"); if(d) d.hidden=true; });   /* empty for a Cessna part: its inspection points are in the detailed card */
  /* a free function line without its English (function_en) stays Arabic, whole and marked (the page dictionary would put the few words it
     knows into English, the rest left Arabic in a left-to-right line), and the card says so in English (PLAN 3.7). With function_en the
     dictionary writes the whole line (c7Extra above); in Arabic it is the plain text 180 writes, as before */
  const sumAr=IL.lang==="en"&&!!p.sum&&!p.sumEn;
  if(sumAr){ const sm=document.getElementById("cSum"); if(sm) sm.innerHTML=`<span lang="ar" dir="rtl" data-il-skip style="display:block">${esc(p.sum)}</span>`; }
  c7ArNote(sumAr);
  if(card) card.classList.remove("acLocked"); box.hidden=false;
  if(st==="absent"){ box.innerHTML=c7Note(c7LinkOwner()?"own":"site"); return; }
  if(st==="review"){ box.innerHTML=c7Note("rev"); return; }
  if(st==="inline"){ const d=c7PartInline(src); box.innerHTML=d?c7CardHTML(d.part,d.facts,st):c7Note("rev"); return; }
  if(acLocked("part",id)){ if(card) card.classList.add("acLocked"); box.innerHTML=acLockHTML("part",1); return; }
  const c=C7C[src];
  if(c) return c7Show(id,c);
  box.innerHTML=`<p class="status" role="status">${C7C_TXT.load[0]}</p><div class="c7skel"></div><div class="c7skel" style="width:70%"></div>`;
  if(!C7P[src]) c7Fetch(id,src);
}
function c7Show(id,c){
  const box=document.getElementById("c7Det"); if(!box||S.sel!==id) return;
  if(c.st===200) box.innerHTML=c7CardHTML(c.j.part,c.j.facts,"fetch");
  else if(c.st===404) box.innerHTML=c7Note("rev");
  else if(c.st===402) box.innerHTML=acLockHTML("part",1);
  else if(c.st===401) box.innerHTML=c7Note("in",` <button type="button" class="btn pri" data-c7signin="1">${C7C_TXT.inB[0]}</button>`);
  else box.innerHTML=c7Note("err",` <button type="button" class="btn" data-c7retry="${esc(id)}">${C7C_TXT.retry[0]}</button>`);
}
/* a 401 from /api/part/1 or /api/lesson/1 (186l): the server has no session for this browser, whatever the page still holds (ACCT.user
   from the cache or an earlier /api/auth/me). The sign-in button forgets that account and opens the sign-in form itself, not the
   account panel; where the site asks for a sign-in first (the gate), the gate is that form */
function c7SignIn(){
  try{ if(ACCT.user){ ACCT.user=null; acRefresh(); } }catch(e){}
  try{ if(typeof acGateNeeded==="function"&&acGateNeeded()) return; }catch(e){}
  acOpen("login");
}
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-c7signin]"); if(!b) return; e.preventDefault(); c7SignIn(); });
async function c7Fetch(id,src){
  let st=0, j={}; C7P[src]=1;
  try{ const r=await fetch("/api/part/1/"+encodeURIComponent(src),{credentials:"same-origin",cache:"no-store"}); st=r.status; j=await r.json().catch(()=>({})); }catch(e){ st=0; }
  delete C7P[src]; const c={st,j};
  if(st===200&&!(j&&j.part)) c.st=0;   /* an answer without the card is a failure: retry */
  if(c.st===200||c.st===404) C7C[src]=c;   /* a 404 ({} or not_found) is «قيد المراجعة», never «retry» */
  else if(c.st===402){ if(C7C._re) C7C[src]=c; else { C7C._re=1; try{ acLoad(); }catch(e){} } }   /* the account changed on the server: reload it once, then the lock */
  c7Show(id,c);
}
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-c7retry]"); if(!b) return; const id=b.dataset.c7retry; if(PARTS[id]){ delete C7C[PARTS[id].src]; c7Card(id); } });
/* the card of every part goes through acCardLock (showCard, 180): a Cessna part gets its detail block, an airliner part the card as before */
(function(){
  const o=acCardLock;
  acCardLock=function(id){
    const box=document.getElementById("c7Det");
    if(!acC7Part(id)){ c7ArNote(false); if(box){ box.hidden=true; box.innerHTML=""; } ["cComp","cFx","cIns"].forEach(k=>{ const e=document.getElementById(k), d=e&&e.closest("details"); if(d) d.hidden=false; }); return o(id); }
    c7Card(id);
  };
  document.addEventListener("il-lang",()=>{ try{ if(S.sel&&acC7Part(S.sel)&&!document.getElementById("card").hidden) showCard(S.sel); }catch(e){} });
})();
/* the Cessna's parts on the model, from anywhere (a lesson's «اعرض على الطائرة», 186l): the Cessna picked (its model built first when
   it is not yet), the Parts tab, the first part selected with its card open, and all of them framed together. mode as on the /c172/
   viewer: xray and system turn the X-ray view on (so does cutaway, which this viewer does not have, and any link that names an inside
   part), explode spreads the parts, focus only frames them. ids: catalog ids or c7_ ids, "a,b" or an array; anything that is not a Cessna part is dropped. Returns false when
   none is left (the caller then follows the link's own address). */
function c7ShowParts(ids,mode){
  const want=[];
  (Array.isArray(ids)?ids:String(ids||"").split(",")).forEach(s=>{ const k="c7_"+String(s).trim().replace(/^c7_/,"");
    if(/^c7_[a-z0-9_]{1,60}$/.test(k)&&PARTS[k]&&PARTS[k].only==="c172"&&want.indexOf(k)<0) want.push(k); });
  if(!want.length) return false;
  const md=String(mode||"");
  const go=()=>{
    if(S.tab!=="parts") setTab("parts");
    c7xLabFor(want); S.c7With=want.length>1?want:null;   /* the other parts of the link stay solid beside the first (186p c7xAround) */
    select(want[0]);
    if(md==="xray"||md==="system"||md==="cutaway"||(!S.xray&&!C7X.cut&&want.some(k=>PARTS[k].int))){ S.xrayAuto=!/^(xray|system|cutaway)$/.test(md); S.xray=true; syncDock(); if(GLOK){ GL.sync(); GL.kick(); } applyFlat(); }   /* an inside part anywhere in the link opens the X-ray view, as choosing it alone does (it goes with the next outer part); not over the cutaway, which shows them already */
    if(md==="explode"&&S.exT<0.5){ const b=document.getElementById("bExplode"); if(b) b.click(); }
    if(want.length>1) exFrame();
    const v=document.getElementById("view"); if(v&&v.scrollIntoView) try{ v.scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"}); }catch(e){}
  };
  if(S.tab!=="parts") setTab("parts");   /* the Parts tab first: the aircraft switch then draws it once, for the Cessna */
  if(S.ac!=="c172") setAcSoft("c172",go); else go();
  return true;
}
