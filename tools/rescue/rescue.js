/* Birjis rescue (tools/rescue/rescue.js, put inline in the pages by tools/mksite.py and tools/pages/build.mjs, and in the app's page
   of the full Claude copy by tools/pages/review_book.mjs).
   Plain ES5: it must run in a browser too old for the app itself.
   - [data-rescue=reload] and [data-rescue=clear] buttons work on any page that has this script.
   - «مسح النسخة المحفوظة» removes the saved copies of the PAGES only (service worker, Cache Storage, the browser's copy of this page and its
     scripts). It never touches localStorage, IndexedDB or cookies: the progress, the notebook and the sign-in stay.
   - on the app's page it shows the card when the page arrived cut or its script stopped (window.birjisUp is set by the script's last line). */
(function(w,d){
  "use strict";
  var busy=false, TXT={
    boot:["لم يكتمل فتح بيرجس","قد تكون الصفحة وصلت ناقصة بسبب الشبكة، أو أن جهازك يحتفظ بنسخة قديمة منها."],
    offline:["لا يوجد اتصال بالإنترنت","تأكّد من الشبكة. تُفتح الصفحة وحدها عند رجوع الاتصال."],
    server:["الموقع لا يردّ الآن","المشكلة من جهتنا أو من الشبكة، وليست من جهازك. جرّب بعد قليل."]
  };
  function say(t){ var m=d.querySelectorAll("[data-rescue-msg]"), i; for(i=0;i<m.length;i++) m[i].textContent=t; }
  function go(){ if(/^\/error(\.html)?$/.test(w.location.pathname)) w.location.replace("/"); else w.location.reload(); }
  function noop(){}
  function files(){ var u=[w.location.href.split("#")[0]], q=d.querySelectorAll("script[src],link[rel=stylesheet][href]"), i, s;
    for(i=0;i<q.length;i++){ s=q[i].src||q[i].href; if(s.indexOf(w.location.origin+"/")===0&&s.indexOf("/.netlify/")<0) u.push(s); } return u; }
  function clear(){
    if(busy) return; busy=true; say("جارٍ المسح…");
    if(!w.fetch||!w.Promise){ go(); return; }
    var u=files(), body=null, after=function(ms){ return new Promise(function(ok,no){ setTimeout(function(){ no(new Error("late")); },ms); }); };
    /* the network first: with no connection nothing is removed (this very page may be all the visitor has) */
    Promise.race([w.fetch(u[0],{cache:"reload",credentials:"same-origin"}),after(20000)]).then(function(r){ body=r.text().then(noop,noop); }).then(function(){
      var j=u.slice(1).map(function(s){ return w.fetch(s,{cache:"reload"}).then(noop,noop); }); j.push(body);
      try{ if(w.caches) j.push(w.caches.keys().then(function(k){ return Promise.all(k.map(function(n){ return w.caches["delete"](n); })); }).then(noop,noop)); }catch(x){}   /* a closed frame throws */
      try{ if(navigator.serviceWorker) j.push(navigator.serviceWorker.getRegistrations().then(function(r){ return Promise.all(r.map(function(x){ return x.unregister(); })); }).then(noop,noop)); }catch(x){}
      return Promise.race([Promise.all(j),after(60000)]).then(noop,noop);   /* a slow phone may need long for the fresh copy: then it goes on without waiting */
    }).then(go,function(){ busy=false; say("لم يصل الاتصال، فلم يُمسح شيء. تأكّد من الشبكة ثم أعد المحاولة."); });
  }
  function card(kind){ var t=TXT[kind]||TXT.server;
    return '<div class="bjr"><img src="'+(w.birjisLogo||"/logo.png")+'" alt="" width="44" height="44" onerror="this.remove()"><h1 id="bjrT">'+t[0]+'</h1><p>'+t[1]+'</p>'
      +'<div class="bjrB"><button type="button" data-rescue="reload">إعادة التحميل</button><button type="button" class="g" data-rescue="clear">مسح النسخة المحفوظة</button></div>'
      /* the script ran and stopped part way: much of the app may still work, so the card can be closed */
      +(kind==="boot"&&typeof w.setTab==="function"?'<p><button type="button" class="t" data-rescue="close">أغلق الرسالة وأكمل</button></p>':"")
      +'<p class="s">تقدّمك ودفترك وتسجيل دخولك تبقى كما هي.</p><p class="s" role="status" data-rescue-msg></p></div>'; }
  function show(kind){ if(d.getElementById("bjRescue")) return; var e=d.createElement("div"), b=d.body, i, c;
    e.id="bjRescue"; e.setAttribute("role","alertdialog"); e.setAttribute("aria-modal","true"); e.setAttribute("aria-labelledby","bjrT"); e.lang="ar"; e.dir="rtl"; e.innerHTML=card(kind);
    for(i=0,c=b.children;i<c.length;i++) c[i].inert=true;
    b.appendChild(e); try{ e.querySelector("button").focus(); }catch(x){} }
  function hide(){ var e=d.getElementById("bjRescue"), i, c=d.body.children; if(e) e.parentNode.removeChild(e); for(i=0;i<c.length;i++) c[i].inert=false; }
  d.addEventListener("click",function(ev){ var t=ev.target, a; while(t&&t.getAttribute&&!t.getAttribute("data-rescue")) t=t.parentNode;
    a=t&&t.getAttribute&&t.getAttribute("data-rescue"); if(a==="reload") go(); else if(a==="clear") clear(); else if(a==="close") hide(); });
  w.birjisRescue={card:card,show:show,clear:clear,go:go};
  /* the self-updating service worker (/sw.js): it keeps no page, so nobody is left on an old version. A Claude copy (BIRJIS_C172) has none */
  if(!w.BIRJIS_C172&&"serviceWorker" in navigator&&w.isSecureContext) w.addEventListener("load",function(){ try{ navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).then(noop,noop); }catch(x){} });
})(window,document);
