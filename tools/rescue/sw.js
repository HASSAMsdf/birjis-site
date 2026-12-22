/* Birjis service worker (made from tools/rescue/sw.js by tools/mksite.py).
   It keeps NO page and no file: every page always comes from the network, so nobody is left on an old version. Its one job is a kind page
   in Arabic when a page of the site cannot be reached (no connection, or the host answers without a page).
   Updating: the browser compares this file on every visit (Cache-Control: no-cache, updateViaCache "none"), and a changed one takes over at once.
   To retire it for good, publish this file with only these three lines:
     self.addEventListener("install",()=>self.skipWaiting());
     self.addEventListener("activate",e=>e.waitUntil(self.registration.unregister()));
     // (and drop the register line of tools/rescue/rescue.js) */
const PAGE = "__ERROR_PAGE__";
self.addEventListener("install", () => self.skipWaiting());
// copies left by any other worker of this address are dropped; the visitor's own data (localStorage, IndexedDB, cookies) is not here
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.map((n) => caches.delete(n))))));
const sorry = () => new Response(PAGE, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
// the host's own failure: 5xx, or a 404 that is not a page (the site's own 404 is a page and is shown as it is)
const down = (r) => r.type !== "opaqueredirect" && (r.status >= 500 || (r.status === 404 && !/text\/html/i.test(r.headers.get("content-type") || "")));
self.addEventListener("fetch", (e) => {
  const q = e.request; if (q.mode !== "navigate" || q.method !== "GET") return;                            // files, data and forms: untouched
  const u = new URL(q.url); if (u.origin !== self.location.origin || /^\/(api|\.netlify)\//.test(u.pathname)) return;   // sign-in, payment returns: untouched
  e.respondWith(fetch(q).then((r) => (down(r) ? sorry() : r), sorry));
});
