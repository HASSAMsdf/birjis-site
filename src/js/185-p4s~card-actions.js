/* ---------- card actions ---------- */
$("#cClose").addEventListener("click",clearSel);
$("#cPull").addEventListener("click",()=>{
  if(!S.sel) return;
  if(S.pull.has(S.sel)) S.pull.delete(S.sel); else S.pull.add(S.sel);
  if(GLOK){ GL.sync(); const N=GL.dbg().c7Near; if(N&&N[S.sel]) GL.focus(partGrp(S.sel)||S.sel); GL.kick(); }   /* (c7) the camera stands close to a small part: it goes out and back with it */
  showCard(S.sel);
});
