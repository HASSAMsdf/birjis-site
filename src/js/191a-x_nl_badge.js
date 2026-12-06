/* ---------- the Netlify free-plan badge ----------
   On the free plan Netlify adds <script src="/.netlify/scripts/hud?variant=public" data-account-tier="free"> to every page. It appends
   iframe#nl-badge-frame to <body>: position:fixed;bottom:0;right:0;z-index:2147483645, 216x92 and clipped to nothing until its page loads,
   then the size of the «Powered by Netlify» pill plus its padding (about 201x64; the card it opens on a tap makes it taller for a while).
   It cannot be hidden on the free tier and offers no option to place it elsewhere. So we measure it and move our own controls above it:
   html.nlBadge and --nl-badge-h (the closed badge's height), used by the CSS at the end of the page's style (app.html). The owner's HUD
   (iframe#nl-hud-frame, shown only to the site's owner) is treated the same way. Without the badge nothing changes. */
(function(){
  var root=document.documentElement, cur=0, fr=null, mo=null;
  function apply(h){
    if(h===cur) return; cur=h;
    if(h>0){ root.style.setProperty("--nl-badge-h",h+"px"); root.classList.add("nlBadge"); }
    else { root.style.removeProperty("--nl-badge-h"); root.classList.remove("nlBadge"); }
  }
  function watch(f){
    if(f===fr) return; if(mo){ mo.disconnect(); mo=null; } fr=f;
    if(f&&typeof MutationObserver==="function"){ mo=new MutationObserver(measure); mo.observe(f,{attributes:true,attributeFilter:["style","data-nl-ready"]}); }
  }
  function measure(){
    var f=document.getElementById("nl-badge-frame")||document.getElementById("nl-hud-frame");
    if(!f||!f.parentNode){ watch(null); apply(0); return; }
    watch(f);
    var h=Math.ceil(f.getBoundingClientRect().height||0);
    /* not sized yet (92px, nothing shown), or its card is open (up to the whole screen): keep the closed badge's height */
    if(!f.getAttribute("data-nl-ready")||h<1||h>120) h=cur>0?cur:64;
    apply(h);
  }
  try{ if(typeof MutationObserver==="function") new MutationObserver(measure).observe(document.body,{childList:true}); measure(); }catch(e){}
})();
