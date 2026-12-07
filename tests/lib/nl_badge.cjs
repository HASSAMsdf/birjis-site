// A fake of the Netlify free-plan badge, shared by tests/regression.js and tests/acct_page_test.js (not a test by itself).
// Netlify adds <script src="/.netlify/scripts/hud?variant=public" data-account-tier="free"> to every page; it appends iframe#nl-badge-frame
// to <body> (position:fixed;bottom:0;right:0;z-index:2147483645), first 216x92 clipped to nothing, then, once its page has loaded, the
// pill's box plus padding (201x64 here, clip-path = the pill + 5 px) and data-nl-ready. This fake does the same (an init script: pass it
// to page.addInitScript or context.addInitScript); src/js/191a-x_nl_badge.js measures it and sets html.nlBadge and --nl-badge-h.
const NLFAKE = `(()=>{ if(window!==window.top) return; const add=()=>{ if(document.getElementById('nl-badge-frame')) return; const f=document.createElement('iframe');
    const base='position:fixed;bottom:0;right:0;border:0;margin:0;padding:0;background:transparent;color-scheme:dark;z-index:2147483645;';
    f.id='nl-badge-frame'; f.title='Powered by Netlify'; f.style.cssText=base+'width:216px;height:92px;clip-path:path("M0 0Z")';
    f.srcdoc='<!doctype html><html style="background:transparent"><head><meta name="color-scheme" content="dark"></head><body style="margin:0;background:transparent"><button style="position:absolute;left:8px;top:8px;width:175px;height:38px;border-radius:999px;border:1px solid #333;background:#142b34;color:#f4f9f9">Powered by Netlify</button></body></html>';
    f.addEventListener('load',()=>setTimeout(()=>{ f.style.width='201px'; f.style.height='64px'; f.style.clipPath='path("M3 3H188V51H3Z")'; f.dataset.nlReady='1'; },150));
    document.body.appendChild(f); }; if(document.body) add(); else document.addEventListener('DOMContentLoaded',add); })();`;
module.exports = { NLFAKE };
