/* ---------- v3 (2026-12): the v25/v28 skin that lived here (chart-paper grid, top glow, cursor spotlight on cards, the amber continue row) is gone;
   these components are styled by the v3 layer at the end of src/app.html's <style>. What stays: the browser-chrome colour and the search shortcut. ---------- */
(function(){
  /* keep the browser chrome colour in step with the ground (--bg) */
  try{ const m=document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute("content","#09141E"); }catch(e){}
})();

/* keyboard shortcut for search (Ctrl/Cmd+K or "/") */
(function(){
  document.addEventListener("keydown",e=>{
    /* the element that really has the key: inside a shadow root (the Cessna cockpit, 186k) e.target is only its host */
    const t=(e.composedPath&&e.composedPath()[0])||e.target, typing=t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable);
    const hit=((e.ctrlKey||e.metaKey)&&(e.key==="k"||e.key==="K"))||(e.key==="/"&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey);
    if(!hit||(typeof BW!=="undefined"&&BW.open)) return;
    const q=document.getElementById("q"); e.preventDefault();
    if(q&&q.offsetParent!==null){ q.focus(); q.select(); }
    else if(typeof setTab==="function"){ setTab("parts"); setTimeout(()=>{ const i=document.getElementById("uiPq"); if(i) i.focus(); },80); }
  });
})();
