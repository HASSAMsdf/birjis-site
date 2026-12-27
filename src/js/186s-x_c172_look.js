/* ---------- Cessna 172: the two ways of showing the chosen part (the owner's choice, 2026-12-27) ----------
   «الشكل الحقيقي»: the part alone, close, in the colours of the materials it is made of (052 GL.look, site/v2/viewer/look.js);
   «مكانها بالأصفر»: strong amber in its place on the pale backdrop, as 052 always draws it: nothing here changes that view.
   Two large buttons over the 3D view (#lkBar, app.html) while a Cessna part is chosen. The choice is kept in "birjis-look" ("real" | "place") and holds for the
   next part too. What acts on the aircraft (taking apart, the inside view, the airflow, a movement, a tour, the engine lab, the cutaway, a lesson link that shows
   several parts) shows the aircraft, until one of the two buttons is pressed or another part is chosen. */
const C7LK={mode:(()=>{ try{ return localStorage.getItem("birjis-look")==="real"?"real":"place"; }catch(e){ return "place"; } })(),off:false,link:false,key:""};
ilExtra([["الشكل الحقيقي","Real look"],["مكانها بالأصفر","In its place"],["طريقة عرض القطعة","How the part is shown"],
  ["رسم من المجسّم بألوان مواد تقريبية، وليس صورة كاميرا","Drawn from the 3D model in approximate material colours, not a camera photo"]]);
function c7lkOk(){ return typeof GLOK!=="undefined"&&GLOK&&!!GL.look&&typeof C7M!=="undefined"&&!!C7M.makeLook&&S.ac==="c172"&&!!S.sel&&!!PARTS[S.sel]&&PARTS[S.sel].only==="c172"&&!$view.classList.contains("uiStage")&&!(typeof C7X!=="undefined"&&(C7X.lab||C7X.cut||C7X.tour)); }
function c7lkOn(){ return !!(typeof GLOK!=="undefined"&&GLOK&&GL.lookState&&GL.lookState()); }
function c7lkSync(){
  const ok=c7lkOk(), on=GLOK&&GL.look?GL.look(ok&&C7LK.mode==="real"&&!C7LK.off?S.sel:null):false, bar=$("#lkBar"); if(!bar) return;
  C7LK.key=c7lkKey(); bar.hidden=!ok; $("#lkNote").hidden=!on; $view.classList.toggle("lkReal",!!on); c7lkFit();
  $("#lkReal").setAttribute("aria-pressed",String(!!on)); $("#lkPlace").setAttribute("aria-pressed",String(!on)); if(on){ $tag.hidden=true; c7lkPad(); }
}
/* the part's card stands beside the picture (a wide screen, a phone on its side): the buttons keep to the room it leaves, small, then one under the other; so does the note */
function c7lkFit(){
  const bar=$("#lkBar"); if(!bar||bar.hidden) return;
  const v=$view.getBoundingClientRect(), c=$card&&!$card.hidden?$card.getBoundingClientRect():null, side=c&&c.width&&c.width<v.width*0.7&&c.bottom>v.top&&c.top<v.bottom, free=side?Math.floor(c.left+c.right<v.left+v.right?v.right-c.right:c.left-v.left)-26:0;
  $view.style.setProperty("--lkFree",side?free+"px":"calc(100% - 36px)"); bar.classList.remove("lkS","lkC");
  if(side&&bar.offsetWidth>free) bar.classList.add("lkS"); if(side&&bar.offsetWidth>free) bar.classList.add("lkC");
}
/* what lies over the view: the two buttons above, the tool bar below, the part's card at a side (or, over a full screen on a phone, below). The part is framed in what is left */
function c7lkPad(){
  const v=$view.getBoundingClientRect(), r=e=>{ const q=e&&!e.hidden?e.getBoundingClientRect():null; return q&&q.width&&q.right>v.left&&q.left<v.right&&q.bottom>v.top&&q.top<v.bottom?q:null; };
  const b=r($("#lkBar")), d=r($view.querySelector(".dock")), c=r($card), p=[b?b.bottom-v.top+4:0,0,d?v.bottom-d.top+20:20,0];
  const under=c&&c.width>=v.width*0.7&&c.top>v.top+v.height*0.3; $view.style.setProperty("--lkB",under?Math.round(v.bottom-c.top+5)+"px":"71px");   /* the line that says it is a drawing stands over the card */
  if(under) p[2]=Math.max(p[2],v.bottom-c.top+24); else if(c&&c.width<v.width*0.7){ if(c.left+c.right<v.left+v.right) p[3]=c.right-v.left+4; else p[1]=v.right-c.left+4; }
  GL.lookPad(p.map(Math.round));
}
const c7lkKey=()=>[c7lkOk(),c7lkOn(),GLOK&&GL.lost(),S.sel,C7LK.mode,C7LK.off,S.livery].join("|");
function c7lkTick(){ if(C7LK.key!==c7lkKey()) c7lkSync(); }   /* after each picture (183 updateTag): the lab, a tour, the cutaway, another livery or the opening's stage came on, the aircraft was built again, or the graphics came back */
function c7lkPlace(){ if(!C7LK.off){ C7LK.off=true; c7lkSync(); } }   /* the aircraft is shown for now; the choice itself is not changed */
function c7lkSet(m){ C7LK.mode=m==="real"?"real":"place"; C7LK.off=false; try{ localStorage.setItem("birjis-look",C7LK.mode); }catch(e){} c7lkSync(); if(GLOK) GL.kick(); }
(function(){
  try{ const f=()=>{ c7lkFit(); if(c7lkOn()) c7lkPad(); }, o=new ResizeObserver(f); $card.addEventListener("animationend",f); $card.addEventListener("transitionend",f); o.observe($view); o.observe($card); }catch(e){}
  const r=$("#lkReal"), p=$("#lkPlace"); if(!r||!p) return;
  r.addEventListener("click",()=>c7lkSet("real")); p.addEventListener("click",()=>c7lkSet("place"));
  const oS=select; select=function(id){ oS.apply(this,arguments); if(S.sel!==id) return; C7LK.off=C7LK.link; C7LK.link=false; c7lkSync(); };
  const oC=clearSel; clearSel=function(){ oC.apply(this,arguments); c7lkSync(); };
  const oP=c7ShowParts; c7ShowParts=function(ids,mode){ C7LK.link=!!mode||(Array.isArray(ids)?ids:String(ids||"").split(",")).length>1; const r=oP.apply(this,arguments); if(r===false) C7LK.link=false; return r; };
  [["cPull","click"],["aPlay","click"],["aV","input"],["bExplode","click"],["bXray","click"],["bFlow","click"],["bPlayAll","click"],["bEnv","change"]].forEach(([id,ev])=>{ const e=document.getElementById(id); if(e) e.addEventListener(ev,c7lkPlace); });
})();
