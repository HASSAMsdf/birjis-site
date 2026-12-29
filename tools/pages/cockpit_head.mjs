// The first lines of the two cockpit pages (docs/cockpit-unify-contract.md, sections 1 and 3), for the website (build.mjs) and the Claude copy
// (review_book.mjs). The Cessna has one cockpit and it opens inside the app (src/js/186t-x_c172_cockpit3d.js), so:
//   - in the app's frame (BJ_EMBED, or ?embed=1 in a frame) the page is <html class="emb">: its own header, titles, notes and footer are not
//     shown, and a link to another page of the site is handed to the app («go»), because a frame made from a blob has no address of its own;
//   - alone, it goes to the app at the same place before anything heavy starts (BJ_GONE: its big scripts then do not run). The page's own
//     addresses and the app's are the same words: #missions, #mission-<id> (its briefing), #play-<id> (it starts), #fly-<start>, #logbook;
//   - ?solo=1 (the browser tests), ?flat=1 and localStorage birjis-flat keep it a page of its own.
// app: the app's address, "/" or "index.html"
const KEEP = `/[?&](solo|flat)=1\\b/.test(q)||flat()`;
const PRE = `var h=document.documentElement,q=location.search;function flat(){try{return localStorage.getItem("birjis-flat")==="1"}catch(e){return false}}`;
export const flightHead = (app) => `<script>(function(){${PRE}
if(window.BJ_EMBED||(/[?&]embed=1\\b/.test(q)&&window.parent!==window)){h.classList.add("emb");
addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||a.target==="_blank"||a.hasAttribute("download"))return;
var t=a.getAttribute("href");if(t.charAt(0)==="#"||/^(blob|data|mailto|javascript):/i.test(t))return;e.preventDefault();parent.postMessage({bj:"ck",ev:"go",to:t},"*")});return}
if(${KEEP})return;
var m=/^#((?:missions|full|free|logbook)|(?:fly|play|mission)-[a-z0-9_]{1,60})$/.exec(location.hash);window.BJ_GONE=1;
location.replace("${app}#c172-"+(m?m[1]:"cockpit"))})();</script>
<style>html.emb :is(.skip,header.top,header.rv-top,.crumbs,.foot,.toolbar.ckOut,.disclaimer,#flNotice,#nl-badge-frame),html.emb h1:not(#flight *){display:none!important}
html.emb,html.emb body{height:100%;margin:0;padding:0!important;overflow:hidden}html.emb :is(#main,#main>.wrap){height:100%;max-width:none;margin:0;padding:0}html.emb #flight{height:100%}</style>`;
// the website's old flat cockpit page: the app's cockpit, with the hotspots and the panel it was asked for
export const flatHead = () => `<script>(function(){${PRE}
if(${KEEP})return;var g=function(k){var m=new RegExp("[?&]"+k+"=([\\\\w,%-]{1,400})").exec(q);return m?m[1]:""},hl=g("hl"),p=g("panel");window.BJ_GONE=1;
location.replace(hl||p?"/?ac=c172&tab=ckpt"+(hl?"&hl="+hl:"")+(p?"&panel="+p:""):"/#c172-cockpit")})();</script>`;
// a page's own module script, not started on the way to the app
export const unlessGone = (src) => `<script>window.BJ_GONE||document.write('<script type="module" src="${src}"><\\/script>')</script>`;
