/* ---------- Cessna 172 flight deck in the cockpit view (D9, prefix c7g): FD_FAMILY.c172 = "ga" ----------
   The airliner deck (115-122: an Airbus- or Boeing-style PFD, ND, ECAM / EICAS, FCU / MCP, gear and speedbrake levers, fuel page in kg)
   never draws for the Cessna: fdDraw and fdLay hand the "ga" family to this file, which draws a glass panel in the look of a two-screen
   light-aircraft avionics suite (look only, no maker's name or logo):
   - the PFD: the attitude over the whole screen, a single-cue aircraft symbol and command bars, the airspeed tape in KIAS (fphKias: the
     simulator's IAS is KCAS) with the airspeed indicator's markings from the VERIFIED speed facts (white = speed.arc_white, green =
     speed.arc_green, yellow = speed.arc_yellow, red from speed.vne; a marking whose fact is not verified is not drawn), the altitude tape
     with the selected altitude, the vertical speed scale, the compass rose with the heading bug and, on an approach, the localizer
     deviation and the glide slope, and the autopilot's modes along the top (the vertical mode amber when the airspeed is too low for
   the autopilot to hold it, 186m c7FlyApSlow);
   - the MFD: an engine strip (RPM from s.rpm[0] on a dial with the tachometer's red line, engine.tach_redline, up to
     engine.tach_flash_above; the oil pressure on a bar with its verified markings, oil.press_min / press_normal / press_max, and no
     number, the simulation has no oil pressure: its pointer sits in the normal band while the engine runs; the fuel in each wing tank in
     US gallons on a scale of fuel.per_tank) and the moving map (163 fhMap);
   - a flap switch with the aircraft's four detents (FPH_AC.c172.flaps, the verified flaps.settings), the throttle (the lever) and the
     mixture (full rich: the simulation has no mixture), and the control wheel behind the stick pad.
   No number is typed here: the scale ends and markings are the facts' own values, every reading is the simulation's state. The panel
   and its canvases are left to right (the flight overlay is dir="ltr") and are never mirrored. */
const C7G={};
const C7GC={tape:"rgba(28,32,38,0.66)",cy:"#22e3ff",mag:"#ff3cf0",grn:"#2ef05a",yel:"#ffe100",wht:"#f4f7fa",red:"#ff3b30",gry:"#9aa4ae"};
FD_TXT.ar.mfd="الشاشة متعددة الوظائف MFD"; FD_TXT.en.mfd="Multi-function display (MFD)";
/* a verified fact as numbers ([v], or [lo, hi] for a range "40–85"), else null: a marking without a verified fact is not drawn */
function c7GaNum(k){ try{ const f=C7D.facts[k]; if(!f||f.status!=="verified") return null; const v=String(f.value).split(/[–-]/).map(Number); return v.length&&v.every(x=>Number.isFinite(x))?v:null; }catch(e){ return null; } }
function c7GaMarks(){
  if(C7G.mk) return C7G.mk; const N=c7GaNum, vne=N("speed.vne"), rl=N("engine.tach_redline"), rf=N("engine.tach_flash_above");
  return C7G.mk={white:N("speed.arc_white"),green:N("speed.arc_green"),yellow:N("speed.arc_yellow"),vne:vne?vne[0]:null,
    rpmRed:rl?rl[0]:null,rpmTop:rf?rf[0]:null,opMin:N("oil.press_min"),opNorm:N("oil.press_normal"),opMax:N("oil.press_max"),tank:N("fuel.per_tank")};
}

/* ---------- layout: the glare shield, the PFD and the MFD in their bezels (knobs at the sides, soft keys under the screen), a narrow
   audio-panel strip between them, and the control column (flap switch over the throttle and mixture); portrait: the PFD and the engine
   strip side by side, the controls in a row under them (the stick and the throttle slider keep the bottom of the screen) ---------- */
/* portrait: the top of the overlay's own bottom controls (166: the throttle slider #fThr, the stick #fPad), less a gap, in the panel's
   coordinates. The control row (and the flap switch's two tap zones in it) ends above it: on a short screen (a 360x640 phone with the
   Netlify badge's strip under the flight screen, 191a) the throttle covered the flap switch's "+" half and a tap there moved the
   throttle. Not laid out yet: the stylesheet's sizes (bottom 12 + slider 164 + gap 4 + label 19, and the gap) */
function c7GaBot(H){
  try{ const o=document.getElementById("fly"), r0=o.getBoundingClientRect(); let t=H;
    ["fThr","fPad"].forEach(id=>{ const e=document.getElementById(id), r=e&&e.getBoundingClientRect(); if(r&&r.width) t=Math.min(t,r.top-r0.top); });
    if(t<H) return Math.floor(t)-6; }catch(e){}
  return H-205;
}
function c7GaLay(W,H){
  const key=W+"|"+H+"|"+FD.big+"|"+FD.enl+"|ga|"+(document.documentElement.lang||"");
  if(FD.lay&&FD.key===key) return FD.lay; FD.key=key;
  const port=H>W*1.05, big=FD.big, L={W,H,port,fam:"ga",big,boe:false,key,d:{},bz:{},fo:{}};
  if(port){
    /* the screens get shorter first (down to 76; 90 was the floor) and the panel starts higher only when they and the control row (44)
       still would not fit above the bottom controls, so it covers little more of the outside view and of Meyslon's corner (103) */
    const bot=c7GaBot(H), gh=Math.round(Math.max(22,W*0.06)), gp=4, need=gh+gp+76+gp+44;
    let pt=Math.round(H*(big?0.33:0.40)); if(bot-pt<need) pt=Math.max(Math.round(H*0.2),bot-need);
    const y=pt+gh+gp, wP=Math.round((W-3*gp)*0.64), wE=W-3*gp-wP;
    const ds=Math.max(76,Math.min(Math.round(wP*0.78),bot-y-gp-44)), y2=y+ds+gp, h2=Math.max(44,Math.min(84,bot-y2));
    L.pt=pt; L.ph=H-pt; L.gh=gh; L.ds=ds; L.d.pfd={x:gp,y,w:wP,h:ds}; L.d.mfd={x:2*gp+wP,y,w:wE,h:ds}; L.ctl={x:gp,y:y2,w:W-2*gp,h:h2,row:true};
    ["pfd","mfd"].forEach(id=>{ const r=L.d[id]; L.bz[id]={x:r.x-2,y:r.y-2,w:r.w+4,h:r.h+4,k:false}; });
  } else {
    const ph0=Math.round(H*(big?0.53:0.42)), gh=Math.round(Math.max(14,ph0*0.1)), pad=Math.max(3,Math.round(ph0*0.03)), hf=ph0-gh-pad*2, ml=H<=430?126:150, mr=76;
    const ds=Math.floor(Math.min(hf/1.13,(W-ml-mr)/(2*(4/3+0.2)+0.56+0.12))), gap=Math.max(3,Math.round(ds*0.04)), bx=Math.round(ds*0.1), bt=Math.round(ds*0.04), bb=Math.round(ds*0.09);
    const sw=Math.round(ds*4/3), wa=Math.round(ds*0.12), wc=Math.round(ds*0.44), tot=2*(sw+2*bx)+wa+wc+3*gap, x0=Math.round(ml+(W-ml-mr-tot)/2), ph=gh+pad*2+bt+ds+bb, pt=H-ph, y=pt+gh+pad+bt;
    let x=x0; L.pt=pt; L.ph=ph; L.gh=gh; L.ds=ds;
    L.d.pfd={x:x+bx,y,w:sw,h:ds}; L.bz.pfd={x,y:y-bt,w:sw+2*bx,h:ds+bt+bb,k:true}; x+=sw+2*bx+gap;
    L.aud={x,y:y-bt,w:wa,h:ds+bt+bb}; x+=wa+gap;
    L.d.mfd={x:x+bx,y,w:sw,h:ds}; L.bz.mfd={x,y:y-bt,w:sw+2*bx,h:ds+bt+bb,k:true}; x+=sw+2*bx+gap;
    L.ctl={x,y:y-bt,w:wc,h:ds+bt+bb}; L.x0=x0; L.x1=x0+tot;
  }
  const c=L.ctl;
  if(c.row){ const w3=c.w/3; L.tz={x:c.x,y:c.y,w:w3,h:c.h}; L.mz={x:c.x+w3,y:c.y,w:w3,h:c.h}; L.fz={x:c.x+2*w3,y:c.y,w:w3,h:c.h}; }
  else { const hf=Math.round(c.h*0.52); L.fz={x:c.x,y:c.y,w:c.w,h:hf}; L.tz={x:c.x,y:c.y+hf,w:c.w/2,h:c.h-hf}; L.mz={x:c.x+c.w/2,y:c.y+hf,w:c.w/2,h:c.h-hf}; }
  L.shift=Math.round(H/2-L.pt*0.5);
  /* enlarged display: as the airliner deck's (a big box in the middle of the window) */
  if(FD.enl&&L.d[FD.enl]){ const r=L.d[FD.enl], asp=r.h/r.w, aw=port?W-8:Math.min(W*0.7,(H-52)/asp), w=Math.round(Math.min(aw,port?(L.pt+L.gh)*0.98/asp:aw)), h=Math.round(w*asp); L.enlR={x:Math.round((W-w)/2),y:Math.round(port?Math.max(48,(H*0.42-h/2)):Math.max(44,(H-h)/2)),w,h,id:FD.enl}; }
  FD.lay=L; c7GaPlaceDom(L); return L;
}
/* the hit zones (115 fdPut / fdClick): a tap on a screen enlarges it, the flap switch's upper / lower half moves it one detent; the
   panel's two buttons (bigger panel, hide the panel) as on the airliners */
function c7GaPlaceDom(L){
  if(!FD.root) return; for(const k in FD.btn) FD.btn[k].hidden=true;
  const o=FD.root.parentNode; o.style.setProperty("--fdph",L.ph+"px"); o.classList.toggle("fdboe",false);
  if(L.enlR){ fdPut("close",{x:0,y:0,w:L.W,h:L.H},fdT("back")); const e=L.enlR; fdPut("e:"+e.id,e,fdT("back")); }
  else { fdPut("d:pfd",L.d.pfd,fdT("pfd")); fdPut("d:mfd",L.d.mfd,fdT("mfd"));
    const fz=L.fz, fh=Math.round(fz.h/2); fdPut("a:flapup",{x:fz.x,y:fz.y,w:fz.w,h:fh},fdT("flap")+" -","fdh fdz"); fdPut("a:flapdn",{x:fz.x,y:fz.y+fh,w:fz.w,h:fz.h-fh},fdT("flap")+" +","fdh fdz"); }
  fdMeasure(L);
  const pb=fdBtn("big","fdbig"); pb.hidden=!!L.enlR; pb.textContent=FD.big?fdT("small"):fdT("big"); pb.setAttribute("aria-pressed",FD.big); const pw=Math.max(96,pb.textContent.length*8+28); pb.style.width=pw+"px"; pb.style.left=Math.round(L.W-pw-10)+"px"; pb.style.top=Math.round(L.pt-34)+"px";
  const hb=fdBtn("hide","fdbig"); hb.hidden=!!L.enlR; hb.textContent=fdT("hide")+" ▼"; hb.setAttribute("aria-label",fdT("hide")); const hw=Math.max(96,hb.textContent.length*8+28); hb.style.width=hw+"px"; hb.style.left=Math.round(L.W-pw-10-hw-8)+"px"; hb.style.top=Math.round(L.pt-34)+"px";
}

/* ---------- panel art (cached per size): panel face and glare shield, bezels with knobs and soft keys, the audio strip, the control
   column's slots and placards ---------- */
function c7GaBg(L,d){
  const W=L.W, H=L.H, pt=L.pt, ph=L.ph, c=document.createElement("canvas"); c.width=Math.round(W*d); c.height=Math.round((H-pt)*d); const g=c.getContext("2d"); g.scale(d,d); g.translate(0,-pt);
  let gr=g.createLinearGradient(0,pt,0,H); gr.addColorStop(0,"#141619"); gr.addColorStop(L.gh/ph,"#0e1012"); gr.addColorStop(L.gh/ph+0.001,"#2a2d31"); gr.addColorStop(1,"#1b1d20");
  fdPanelPath(g,W,pt,ph); g.fillStyle=gr; g.fill(); g.strokeStyle="rgba(200,210,220,0.16)"; g.lineWidth=2; fdPanelPath(g,W,pt,ph); g.stroke();
  g.fillStyle="rgba(255,255,255,0.05)"; g.fillRect(0,pt+ph*0.02,W,L.gh*0.12); g.fillStyle="rgba(0,0,0,0.4)"; g.fillRect(0,pt+L.gh-2,W,3);
  const knob=(x,y,r)=>{ g.fillStyle="#1e2125"; g.beginPath(); g.arc(x,y,r,0,6.2832); g.fill(); g.strokeStyle="#4a5057"; g.lineWidth=1; g.stroke(); g.fillStyle="#2c3035"; g.beginPath(); g.arc(x,y,r*0.62,0,6.2832); g.fill(); g.strokeStyle="#5d646c"; g.stroke(); };
  ["pfd","mfd"].forEach(id=>{ const b=L.bz[id], r=L.d[id];
    g.fillStyle="rgba(0,0,0,0.45)"; fdRR(g,b.x+1,b.y+2,b.w,b.h,6); g.fill(); g.fillStyle="#0b0c0e"; fdRR(g,b.x,b.y,b.w,b.h,6); g.fill(); g.strokeStyle="#3b4046"; g.lineWidth=1; g.stroke();
    if(!b.k) return;
    const kr=Math.max(4,(r.x-b.x)*0.32), kxL=b.x+(r.x-b.x)/2, kxR=r.x+r.w+(b.x+b.w-r.x-r.w)/2; [0.14,0.4].forEach(f=>knob(kxL,r.y+r.h*f,kr)); [0.14,0.45,0.82].forEach(f=>knob(kxR,r.y+r.h*f,kr));
    const sy=r.y+r.h+(b.y+b.h-r.y-r.h)*0.5, sk=r.w/12, kh=Math.max(3,(b.y+b.h-r.y-r.h)*0.42);
    for(let i=0;i<12;i++){ g.fillStyle="#1c1f23"; fdRR(g,r.x+i*sk+sk*0.14,sy-kh/2,sk*0.72,kh,2); g.fill(); g.strokeStyle="#41464c"; g.lineWidth=0.8; g.stroke(); } });
  if(L.aud){ const a=L.aud; g.fillStyle="#141619"; fdRR(g,a.x,a.y,a.w,a.h,4); g.fill(); g.strokeStyle="#3b4046"; g.lineWidth=1; g.stroke();
    const n=9, bh=(a.h-12)/n; for(let i=0;i<n;i++){ g.fillStyle="#24282d"; fdRR(g,a.x+a.w*0.18,a.y+6+i*bh+bh*0.16,a.w*0.64,bh*0.62,2); g.fill(); } }
  /* control column: the flap switch slot with its detents and labels, the throttle and mixture tracks */
  const fs=Math.max(7,Math.round(Math.min(L.fz.w*0.14,L.fz.h*0.12))), tc="#d6dce2";
  if(!L.ctl.row){ const cc=L.ctl; g.fillStyle="#181a1d"; fdRR(g,cc.x,cc.y,cc.w,cc.h,5); g.fill(); g.strokeStyle="#3b4046"; g.lineWidth=1; g.stroke(); }
  else { const cc=L.ctl; g.fillStyle="#181a1d"; fdRR(g,cc.x,cc.y,cc.w,cc.h,5); g.fill(); }
  const fz=L.fz, sl=c7GaFlapSlot(L), A=FPH_AC.c172, nf=A.flaps.length;
  g.font="600 "+fs+"px "+FDF; g.textAlign="center"; g.textBaseline="middle"; g.fillStyle=tc; g.fillText("FLAPS",fz.x+fz.w/2,fz.y+fs*0.9);
  g.fillStyle="#050608"; fdRR(g,sl.x-sl.w/2,sl.y0-sl.w/2,sl.w,sl.h+sl.w,sl.w/2); g.fill();
  g.strokeStyle=tc; g.lineWidth=0.9; g.textAlign="right"; g.font="600 "+Math.round(fs*0.9)+"px "+FDF;
  for(let i=0;i<nf;i++){ const y=sl.y0+sl.h*i/(nf-1); g.beginPath(); g.moveTo(sl.x-sl.w*1.6,y); g.lineTo(sl.x-sl.w*0.9,y); g.stroke(); g.fillText(A.flaps[i]+"°",sl.x-sl.w*1.9,y); }
  [[L.tz,"THROTTLE"],[L.mz,"MIXTURE"]].forEach(([z,t])=>{ const k=c7GaKnobTrack(z); g.fillStyle="#050608"; fdRR(g,k.x-k.w/2,k.y0-k.w/2,k.w,k.h+k.w,k.w/2); g.fill();
    g.font="600 "+Math.max(6,Math.round(Math.min(z.w*0.15,fs*0.85)))+"px "+FDF; g.textAlign="center"; g.fillStyle=tc; g.fillText(t,z.x+z.w/2,z.y+z.h-Math.max(5,fs*0.55),z.w*0.92); });
  return c;
}
function c7GaFlapSlot(L){ const z=L.fz, fs=Math.max(7,Math.min(z.w*0.14,z.h*0.12)), w=Math.max(3,Math.min(z.w*0.07,8)); return {x:z.x+z.w*0.62,y0:z.y+fs*2,h:Math.max(10,z.h-fs*3.2),w}; }
function c7GaKnobTrack(z){ const w=Math.max(3,Math.min(z.w*0.1,7)), fs=Math.max(6,z.h*0.12); return {x:z.x+z.w/2,y0:z.y+Math.max(8,z.h*0.12),h:Math.max(10,z.h-Math.max(8,z.h*0.12)-fs*1.7),w}; }
/* the moving controls: the flap switch handle at the selected detent with a pointer at the flaps' real position, the throttle knob
   (black) at the lever, the mixture knob (red) at full rich */
function c7GaCtlDyn(g,L,s){
  const sl=c7GaFlapSlot(L), nf=s.A.flaps.length, hy=sl.y0+sl.h*fdC(s.flapsT/(nf-1),0,1), py=sl.y0+sl.h*fdC(s.flaps/(nf-1),0,1), hw=Math.max(10,L.fz.w*0.3), hh=Math.max(5,hw*0.36);
  g.fillStyle="#e9edf0"; fdRR(g,sl.x-hw/2,hy-hh/2,hw,hh,2); g.fill(); g.strokeStyle="#59626b"; g.lineWidth=1; g.stroke();
  g.fillStyle=C7GC.wht; g.beginPath(); g.moveTo(sl.x+sl.w*1.1,py); g.lineTo(sl.x+sl.w*2.2,py-sl.w*0.7); g.lineTo(sl.x+sl.w*2.2,py+sl.w*0.7); g.closePath(); g.fill();
  const kn=(z,f,col,rim)=>{ const k=c7GaKnobTrack(z), y=k.y0+k.h*(1-fdC(f,0,1)), r=Math.max(5,Math.min(z.w*0.22,k.h*0.2)); g.fillStyle=col; g.beginPath(); g.arc(k.x,y,r,0,6.2832); g.fill(); g.strokeStyle=rim; g.lineWidth=1.2; g.stroke(); g.fillStyle="rgba(255,255,255,0.18)"; g.beginPath(); g.arc(k.x-r*0.3,y-r*0.3,r*0.35,0,6.2832); g.fill(); };
  kn(L.tz,Math.max(0,s.lever),"#15171a","#8c949c"); kn(L.mz,1,"#c8241c","#f08a80");
}
/* the throttle slider of the overlay (#fThr) gets the same black knob behind it */
function c7GaThrK(g,t,s){ const x=t.x+t.w/2, y0=t.y+t.h*0.12, h=t.h*0.76, y=y0+h*(1-fdC(Math.max(0,s.lever),0,1)), r=Math.min(t.w*0.32,16);
  g.fillStyle="rgba(5,6,8,0.8)"; fdRR(g,x-3,y0,6,h,3); g.fill(); g.fillStyle="#15171a"; g.beginPath(); g.arc(x,y,r,0,6.2832); g.fill(); g.strokeStyle="#8c949c"; g.lineWidth=1.4; g.stroke(); }

/* ---------- PFD: drawn in a 100-unit-wide box (h tall), as the airliner displays ---------- */
function c7GaPfd(g,h,info,s,ils,ts){
  const ap=s.ap, C=C7GC, M=c7GaMarks(), cx=50, cy=h*0.43, ppd=h/50, kias=fphKias(s,info.ias), alt=info.alt;
  g.fillStyle="#000"; g.fillRect(0,0,100,h);
  /* attitude over the whole screen */
  g.save(); g.beginPath(); g.rect(0,0,100,h); g.clip(); g.translate(cx,cy); g.rotate(-info.bank*FDD); g.translate(0,info.pitch*ppd);
  g.fillStyle=fdG(g,"c7s",0,-h,0,0,[0,"#0d4aa8",1,"#4f91de"]); g.fillRect(-250,-400,500,400);
  g.fillStyle=fdG(g,"c7g",0,0,0,h,[0,"#86562a",1,"#4a2e13"]); g.fillRect(-250,0,500,400);
  fdLn(g,-250,0,250,0,"#fff",0.6); g.restore();
  g.save(); g.beginPath(); g.rect(cx-19,cy-h*0.25,38,h*0.42); g.clip(); g.translate(cx,cy); g.rotate(-info.bank*FDD); g.translate(0,info.pitch*ppd);
  g.strokeStyle="#fff"; g.lineWidth=0.5; g.beginPath(); for(let a=-30;a<=30;a+=2.5){ if(!a) continue; const y=-a*ppd, m=a%10===0?8:a%5===0?4:2; g.moveTo(-m,y); g.lineTo(m,y); } g.stroke();
  for(let a=-30;a<=30;a+=10){ if(!a) continue; const y=-a*ppd, t=String(Math.abs(a)); fdTx(g,t,-11.5,y,3.4,"#fff"); fdTx(g,t,11.5,y,3.4,"#fff"); }
  g.restore();
  /* the bank scale and its zero mark turn with the horizon, the pointer stays with the aircraft symbol (NAV III manual 2005, p. 7-16; the other way round from fdRoll) */
  { const r=h*0.3; g.save(); g.translate(cx,cy); g.save(); g.rotate(-info.bank*FDD); g.strokeStyle="#fff"; g.lineWidth=0.5; g.beginPath(); g.arc(0,0,r,-Math.PI/2-1.05,-Math.PI/2+1.05); g.stroke();
    g.beginPath(); for(let i=0;i<11;i++){ if(i===5) continue; const a=FD_RT[i]*FDD, l=(i===0||i===10||i===3||i===7)?3.2:1.8, sn=Math.sin(a), cn=Math.cos(a); g.moveTo(sn*r,-cn*r); g.lineTo(sn*(r+l),-cn*(r+l)); } g.stroke();
    g.fillStyle="#fff"; g.beginPath(); g.moveTo(0,-r-0.4); g.lineTo(-2.2,-r-3.6); g.lineTo(2.2,-r-3.6); g.closePath(); g.fill(); g.restore();
    g.fillStyle="#fff"; g.beginPath(); g.moveTo(0,-r+0.4); g.lineTo(-1.8,-r+3.4); g.lineTo(1.8,-r+3.4); g.closePath(); g.fill(); g.restore(); }
  /* command bars (autopilot on) and the single-cue aircraft symbol */
  if(ap.on){ const q=fdFdCue(info,s,ils); g.save(); g.translate(cx,cy-q.p*ppd); g.rotate(q.r*2*FDD); g.fillStyle=C.mag; g.beginPath(); g.moveTo(0,-0.6); g.lineTo(-15,5); g.lineTo(-13.4,6.2); g.lineTo(0,1.4); g.lineTo(13.4,6.2); g.lineTo(15,5); g.closePath(); g.fill(); g.restore(); }
  g.fillStyle=C.yel; g.strokeStyle="#000"; g.lineWidth=0.5; g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx-14,cy+5.6); g.lineTo(cx-8.5,cy+5.6); g.lineTo(cx,cy+2.4); g.lineTo(cx+8.5,cy+5.6); g.lineTo(cx+14,cy+5.6); g.closePath(); g.fill(); g.stroke();
  /* airspeed tape (KIAS) and its markings */
  const tx=3, tw=14, ty=cy-h*0.27, th=h*0.54, pp=th/60, Y=v=>cy-(v-kias)*pp;
  g.fillStyle=C.tape; g.fillRect(tx,ty,tw,th);
  g.save(); g.beginPath(); g.rect(tx,ty,tw+2,th); g.clip();
  g.strokeStyle="#fff"; g.lineWidth=0.5; g.beginPath();
  for(let v=Math.max(20,Math.floor((kias-32)/5)*5);v<=kias+32;v+=5){ const y=Y(v), l=v%10===0?2.4:1.3; g.moveTo(tx+tw-2-l,y); g.lineTo(tx+tw-2,y); } g.stroke();
  for(let v=Math.max(20,Math.floor((kias-32)/10)*10);v<=kias+32;v+=10) fdTx(g,String(v),tx+tw-5.2,Y(v),3.8,"#fff","right");
  const band=(a,col,x,w)=>{ if(!a) return; const y0=Y(a[0]), y1=Y(a[a.length-1]); g.fillStyle=col; g.fillRect(x,y1,w,y0-y1); };
  band(M.white,"#f4f7fa",tx+tw-1.8,1); band(M.green,"#2bd24f",tx+tw-0.6,1.6); band(M.yellow,"#ffd21a",tx+tw-0.6,1.6);
  if(M.vne!==null){ const y=Y(M.vne); g.fillStyle=C.red; g.fillRect(tx+tw-0.6,ty-1,1.6,Math.max(0,y-ty+1)); g.fillRect(tx+tw-1.8,y-0.35,2.8,0.7); }
  g.restore();
  { const tr=fdTrend(info,ts); if(Math.abs(tr)>2){ const y=fdC(cy-tr*pp,ty,ty+th); fdLn(g,tx+tw+1.4,cy,tx+tw+1.4,y,C.mag,0.9); } }
  g.fillStyle="#000"; g.beginPath(); g.moveTo(tx+0.6,cy-3.4); g.lineTo(tx+tw-0.6,cy-3.4); g.lineTo(tx+tw-0.6,cy-1.4); g.lineTo(tx+tw+1.6,cy); g.lineTo(tx+tw-0.6,cy+1.4); g.lineTo(tx+tw-0.6,cy+3.4); g.lineTo(tx+0.6,cy+3.4); g.closePath(); g.fill(); g.strokeStyle="#cfd6dc"; g.lineWidth=0.4; g.stroke();
  fdTx(g,kias>=20?String(Math.round(kias)):"---",tx+tw-1.6,cy,5,M.vne!==null&&kias>M.vne?C.red:"#fff","right");
  fdTx(g,"KIAS",tx+tw/2,ty+th+2.6,2.9,C.gry);
  /* altitude tape, selected altitude, readout */
  const ax=73, aw=14, pa=th/600, YA=v=>cy-(v-alt)*pa;
  g.fillStyle=C.tape; g.fillRect(ax,ty,aw,th);
  g.save(); g.beginPath(); g.rect(ax,ty,aw,th); g.clip(); g.strokeStyle="#fff"; g.lineWidth=0.5; g.beginPath();
  for(let v=Math.floor((alt-320)/20)*20;v<=alt+320;v+=20){ const y=YA(v), l=v%100===0?2.2:1.1; g.moveTo(ax,y); g.lineTo(ax+l,y); } g.stroke();
  for(let v=Math.floor((alt-320)/100)*100;v<=alt+320;v+=100){ if(v<0) continue; fdTx(g,String(v),ax+aw-0.8,YA(v),3.5,"#fff","right",600,aw-3.4); }
  const hid=c7AltHid(s);   /* the scenario's selected altitude is a fact that waits for review (186m): no bug, dashes in the box */
  if(!hid){ const y=fdC(YA(ap.alt),ty+1.2,ty+th-1.2); g.fillStyle=C.cy; g.fillRect(ax,y-1.6,1.2,3.2); }
  g.restore();
  g.fillStyle="#000"; g.fillRect(ax,ty-5.4,aw,4.8); g.strokeStyle="#59616a"; g.lineWidth=0.4; g.strokeRect(ax,ty-5.4,aw,4.8); fdTx(g,hid?"----":String(ap.alt),ax+aw/2,ty-3,3.8,C.cy);
  g.fillStyle="#000"; g.beginPath(); g.moveTo(ax-1.8,cy); g.lineTo(ax+0.4,cy-1.6); g.lineTo(ax+0.4,cy-3.6); g.lineTo(ax+aw+0.4,cy-3.6); g.lineTo(ax+aw+0.4,cy+3.6); g.lineTo(ax+0.4,cy+3.6); g.lineTo(ax+0.4,cy+1.6); g.closePath(); g.fill(); g.strokeStyle="#cfd6dc"; g.lineWidth=0.4; g.stroke();
  { const a=Math.max(0,Math.round(alt/20)*20), hun=Math.floor(a/100), ten=a%100; fdTx(g,String(hun),ax+aw*0.66,cy,4.8,"#fff","right",600,aw*0.62); fdTx(g,String(ten).padStart(2,"0"),ax+aw*0.68,cy,3.4,"#fff","left"); }
  fdTx(g,"FT",ax+aw/2,ty+th+2.6,2.9,C.gry);
  /* glide slope (approach): dots left of the altitude tape and a green diamond */
  if(ils){ const gx=ax-3.2; g.strokeStyle="#fff"; g.lineWidth=0.4; for(let i=-2;i<=2;i++){ if(!i) continue; g.beginPath(); g.arc(gx,cy+i*4.2,0.7,0,7); g.stroke(); }
    const gy=cy+fdC(ils.gs/0.7*4.2,-10,10); g.fillStyle=C.grn; g.beginPath(); g.moveTo(gx,gy-1.8); g.lineTo(gx+1.4,gy); g.lineTo(gx,gy+1.8); g.lineTo(gx-1.4,gy); g.closePath(); g.fill(); }
  /* vertical speed scale (feet per minute, the simulation's own) */
  { const vx=88.5, vw=8, vh=h*0.24, V=v=>cy-fdC(v,-2000,2000)/2000*vh; g.fillStyle=C.tape; g.fillRect(vx,cy-vh-1.5,vw,2*vh+3);
    g.strokeStyle="#fff"; g.lineWidth=0.4; g.beginPath(); for(let v=-2000;v<=2000;v+=500){ const y=V(v); g.moveTo(vx,y); g.lineTo(vx+(v%1000===0?2:1.2),y); } g.stroke();
    fdTx(g,"1",vx+3.6,V(1000),3,"#fff"); fdTx(g,"2",vx+3.6,V(2000),3,"#fff"); fdTx(g,"1",vx+3.6,V(-1000),3,"#fff"); fdTx(g,"2",vx+3.6,V(-2000),3,"#fff");
    const y=V(info.vs); g.fillStyle="#000"; g.beginPath(); g.moveTo(vx,y); g.lineTo(vx+1.6,y-2.2); g.lineTo(vx+vw+3,y-2.2); g.lineTo(vx+vw+3,y+2.2); g.lineTo(vx+1.6,y+2.2); g.closePath(); g.fill(); g.strokeStyle="#cfd6dc"; g.stroke();
    if(Math.abs(info.vs)>=100) fdTx(g,String(Math.round(info.vs/50)*50),vx+vw+2.6,y,2.9,"#fff","right",600,vw); }
  /* compass rose: the heading under the lubber line, the heading bug, on an approach the runway course with the localizer deviation */
  { const hr=h*0.19, hx=50, hy=h*0.79; g.save(); g.translate(hx,hy);
    g.fillStyle="rgba(22,26,31,0.9)"; g.beginPath(); g.arc(0,0,hr,0,6.2832); g.fill(); g.strokeStyle="#c9d1d8"; g.lineWidth=0.4; g.stroke();
    g.save(); g.rotate(-info.hdg*FDD); g.strokeStyle="#fff"; g.lineWidth=0.4; g.beginPath(); for(let a=0;a<360;a+=5){ const l=a%10===0?2.2:1.2, t=a*FDD, sn=Math.sin(t), cs=Math.cos(t); g.moveTo(sn*hr,-cs*hr); g.lineTo(sn*(hr-l),-cs*(hr-l)); } g.stroke();
    const lab=["N","3","6","E","12","15","S","21","24","W","30","33"]; for(let i=0;i<12;i++){ g.save(); g.rotate(i*30*FDD); fdTx(g,lab[i],0,-(hr-4.4),3.2,"#fff"); g.restore(); }
    g.save(); g.rotate(ap.hdg*FDD); g.fillStyle=C.cy; g.fillRect(-1.5,-hr,3,1.6); g.restore();
    if(ils){ const dv=fdC(-ils.loc/2.5*hr*0.32,-hr*0.42,hr*0.42); g.strokeStyle=C.grn; g.lineWidth=0.9; g.beginPath(); g.moveTo(0,-hr+3); g.lineTo(0,-hr*0.45); g.moveTo(0,hr*0.45); g.lineTo(0,hr-3); g.stroke();
      g.fillStyle=C.grn; g.beginPath(); g.moveTo(0,-hr+2.2); g.lineTo(-1.6,-hr+4.6); g.lineTo(1.6,-hr+4.6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(dv,-hr*0.4); g.lineTo(dv,hr*0.4); g.stroke(); }
    g.restore();
    g.fillStyle="#fff"; g.beginPath(); g.moveTo(-2.4,-0.6); g.lineTo(2.4,-0.6); g.lineTo(0.4,-1.2); g.lineTo(0.4,-3); g.lineTo(-0.4,-3); g.lineTo(-0.4,-1.2); g.closePath(); g.fill(); g.fillRect(-0.4,-1,0.8,3.2); g.fillRect(-1.2,1.8,2.4,0.6);
    g.fillStyle="#fff"; g.beginPath(); g.moveTo(0,-hr+0.2); g.lineTo(-1.3,-hr-1.6); g.lineTo(1.3,-hr-1.6); g.closePath(); g.fill();
    g.fillStyle="#000"; g.fillRect(-5,-hr-6.6,10,4.8); g.strokeStyle="#cfd6dc"; g.lineWidth=0.4; g.strokeRect(-5,-hr-6.6,10,4.8); fdTx(g,fdP3(info.hdg)+"°",0,-hr-4.2,3.6,"#fff");
    g.restore(); }
  /* the autopilot's modes: lateral, AP, vertical (green = active), an armed approach in white */
  g.fillStyle="rgba(0,0,0,0.8)"; g.fillRect(0,0,100,5.4); fdLn(g,0,5.4,100,5.4,"#3a4048",0.4);
  if(ap.on){ fdTx(g,ap.lat==="LOC"?"LOC":"HDG",22,2.8,3.4,C.grn); fdTx(g,"AP",50,2.8,3.4,C.grn);
    fdTx(g,ap.vert==="GS"?"GS":ap.vert==="VS"?"VS "+ap.vs+"FPM":"ALT",76,2.8,3.4,c7FlyApSlow(s,info)?C.yel:C.grn,"center",600,30);   /* amber: the airspeed is too low for it (186m) */
    if(ap.appr&&ap.lat!=="LOC") fdTx(g,"LOC",34,2.8,2.8,C.wht); if(ap.appr&&ap.vert!=="GS") fdTx(g,"GS",93,2.8,2.8,C.wht); }
}
/* ---------- MFD: the engine strip (and, on a 4:3 screen, the moving map, drawn by fhMap over the blit) ---------- */
function c7GaEis(g,x,y,w,h,s){
  const M=c7GaMarks(), fs=Math.min(w*0.11,h*0.045), on=s.eng[0]!==false, rpm=s.rpm?Math.max(0,s.rpm[0]):0, cx=x+w/2;
  g.fillStyle="#07090c"; g.fillRect(x,y,w,h); fdTx(g,"ENGINE",cx,y+fs*1.1,fs,"#fff");
  /* RPM: a three-quarter dial up to engine.tach_flash_above, red from engine.tach_redline; the digits read what the needle shows (a
     stopped engine's windmilling RPM too) */
  if(M.rpmTop){ const r=Math.min(w*0.34,h*0.13), dy=y+h*0.2, a0=Math.PI*0.75, sw=Math.PI*1.5, A=v=>a0+sw*fdC(v/M.rpmTop,0,1);
    g.strokeStyle="#cfd6dc"; g.lineWidth=fs*0.18; g.beginPath(); g.arc(cx,dy,r,a0,M.rpmRed?A(M.rpmRed):a0+sw); g.stroke();
    if(M.rpmRed){ g.strokeStyle=C7GC.red; g.lineWidth=fs*0.36; g.beginPath(); g.arc(cx,dy,r,A(M.rpmRed),a0+sw); g.stroke(); }
    const a=A(rpm), red=M.rpmRed&&Math.round(rpm/10)*10>M.rpmRed;   /* red from the reading (to 10 RPM, as the digits): the red line itself reads white */ g.strokeStyle=red?C7GC.red:"#fff"; g.lineWidth=fs*0.22; g.beginPath(); g.moveTo(cx,dy); g.lineTo(cx+Math.cos(a)*r*1.02,dy+Math.sin(a)*r*1.02); g.stroke();
    fdTx(g,String(Math.round(rpm/10)*10),cx,dy+r*0.62,fs*1.15,red?C7GC.red:"#fff"); fdTx(g,"RPM",cx,dy+r*1.08,fs*0.85,C7GC.gry); }
  /* a bar with its markings: [lo, hi] spans of the scale (0 … top), a pointer at f (0 … top), no number */
  const bar=(by,lab,top,spans,f,ptr2)=>{ const bx=x+w*0.1, bw=w*0.8, bh=Math.max(1.2,fs*0.42), X=v=>bx+bw*fdC(v/top,0,1);
    fdTx(g,lab,x+w*0.08,by-fs*(ptr2?1.6:0.95),fs*0.8,"#fff","left",600,w*0.84); g.fillStyle="#2b3037"; g.fillRect(bx,by,bw,bh);
    spans.forEach(([a,b,col])=>{ g.fillStyle=col; g.fillRect(X(a),by,Math.max(0.6,X(b)-X(a)),bh); });
    const pt=(v,up,t)=>{ const px=X(v); g.fillStyle="#fff"; g.beginPath(); if(up){ g.moveTo(px,by-0.2); g.lineTo(px-fs*0.36,by-fs*0.62); g.lineTo(px+fs*0.36,by-fs*0.62); } else { g.moveTo(px,by+bh+0.2); g.lineTo(px-fs*0.36,by+bh+fs*0.62); g.lineTo(px+fs*0.36,by+bh+fs*0.62); } g.closePath(); g.fill(); if(t) fdTx(g,t,px+fs*0.5,up?by-fs*0.4:by+bh+fs*0.4,fs*0.6,C7GC.gry,"left"); };
    if(f!==null) pt(f,true,ptr2?"L":""); if(ptr2) pt(ptr2[0],false,"R"); };
  if(M.opMax&&M.opMin&&M.opNorm){ const t=M.opMax[0], sp=[[0,M.opMin[0],C7GC.red],[M.opNorm[0],M.opNorm[M.opNorm.length-1],"#2bd24f"],[t-t*0.012,t,C7GC.red]];
    bar(y+h*0.48,"OIL PRES",t,sp,on&&rpm>0?(M.opNorm[0]+M.opNorm[M.opNorm.length-1])/2:0); }
  if(M.tank){ const t=M.tank[0], gk=s.A.galKg, gl=s.tank[0]/gk, gr=s.tank[2]/gk;
    bar(y+h*0.7,"FUEL QTY GAL",t,[],gl,[gr]); fdTx(g,"L "+gl.toFixed(1)+"   R "+gr.toFixed(1),cx,y+h*0.84,fs*0.95,"#fff",undefined,undefined,w*0.92);   /* a tenth of a gallon: two rounded tanks would not add up to the total */ }
}
function c7GaMfd(g,h,s){
  g.fillStyle="#000"; g.fillRect(0,0,100,h); const wide=h<=90, ew=wide?27:100;
  c7GaEis(g,0,0,ew,h,s);
  if(wide){ fdLn(g,ew,0,ew,h,"#3a4048",0.5); g.fillStyle="#17202b"; g.fillRect(ew+0.5,0,100-ew-0.5,5); fdTx(g,"MAP - NAVIGATION MAP",ew+(100-ew)/2,2.6,3,"#fff","center",600,100-ew-4); }
  return wide?{x:ew+1,y:6,w:98-ew,h:h-7}:null;
}

/* ---------- the main entry: fdDraw (169 / 186m c7FlyHud) for the "ga" family ---------- */
function c7GaDraw(g,W,H,info,ts){
  if(!FD.ok||FLY.view!=="cockpit"||!FLY.s) return false;
  try{
    if(!fdEnsure()) return false; if(FD.hide){ fdHidden(W,H); return true; }
    const s=FLY.s, d=Math.min(2,FLY.dpr||1), L=c7GaLay(W,H), il=fphIls(s), ils=(s.ap.appr||(!s.ground&&il.valid&&s.scn==="approach"))?il:null; FD.root.hidden=false; FD.ils=ils; FD.ilsOn=!!ils;
    const bk=L.key+"|"+d; if(FD.bgKey!==bk||!FD.bg){ FD.bg=c7GaBg(L,d); FD.bgKey=bk; }
    const low=FLY.opts.q==="low"||(FLY.W&&FLY.W.tier===0), per={pfd:low?80:42,mfd:low?330:125};
    ["pfd","mfd"].forEach(id=>{ const r=L.enlR&&L.enlR.id===id?L.enlR:L.d[id], pw=Math.max(64,Math.round(r.w*d)), ph=Math.round(pw*r.h/r.w), o=fdSurf("c7"+id,pw,ph), hh=100*r.h/r.w;
      if(ts-o.t>=per[id]){ o.t=ts; o.g.setTransform(pw/100,0,0,pw/100,0,0); FD.mu=6/(r.w/100); if(id==="pfd") c7GaPfd(o.g,hh,info,s,ils,ts); else o.map=c7GaMfd(o.g,hh,s); } });
    g.drawImage(FD.bg,0,L.pt,W,H-L.pt);
    if(FLY.W&&FLY.W.night){ g.fillStyle="rgba(0,0,14,0.4)"; g.fillRect(0,L.pt,W,H-L.pt); }
    if(ts-(FD.tm||0)>700){ FD.tm=ts; fdMeasure(L); }
    if(L.pad) fdStick(g,L.pad,s,true,false,1);   /* the control wheel (it follows the autopilot too, as a light aircraft's does) */
    if(L.thr) c7GaThrK(g,L.thr,s);
    const blit=(id,r)=>{ const o=FD.cv["c7"+id]; if(!o) return; g.drawImage(o.c,r.x,r.y,r.w,r.h); if(id==="mfd"&&o.map){ const m=o.map, k=r.w/100, sz=Math.min(m.w,m.h)*k; fhMap(g,r.x+m.x*k+(m.w*k-sz)/2,r.y+m.y*k+(m.h*k-sz)/2,sz,s,info,FLY.range); } };
    if(L.enlR){ const e=L.enlR; g.fillStyle="rgba(0,0,0,0.72)"; g.fillRect(0,0,W,H); const bz=Math.max(3,L.ds*0.028); g.fillStyle="#0b0c0e"; fdRR(g,e.x-bz,e.y-bz,e.w+2*bz,e.h+2*bz,6); g.fill(); g.strokeStyle="#5a636d"; g.lineWidth=1.5; g.stroke(); blit(e.id,e); }
    else { blit("pfd",L.d.pfd); blit("mfd",L.d.mfd); c7GaCtlDyn(g,L,s); }
    return true;
  }catch(e){ console.error("fdDraw",e); FD.ok=false; try{ fdView(FLY.view); }catch(x){} return false; }
}
/* the "ga" family never reaches the airliner deck's layout or drawing (116 fdLay: boe = fam === "boeing", an Airbus-style deck for
   any other family); the airliners' families go through untouched */
(function(){
  const oD=fdDraw, oL=fdLay;
  fdDraw=function(g,W,H,info,ts){ return fdFam()==="ga"?c7GaDraw(g,W,H,info,ts):oD.apply(this,arguments); };
  fdLay=function(W,H){ return fdFam()==="ga"?c7GaLay(W,H):oL.apply(this,arguments); };
})();
