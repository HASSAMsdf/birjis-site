// Where the page is, and its line to the app around it (docs/cockpit-unify-contract.md §1–§2).
//
// The flight page lives two lives: a page of its own (the website's /c172/flight/, with ?solo=1), whose screens are addresses in the
// browser's history, and the frame inside the Birjis app (window.BJ_EMBED, or ?embed=1), which must never touch the history or the
// address: the app's back button would then walk through the cockpit's screens, and a blob: address takes none. NAV is the one door to
// both: the same calls on the browser's history, or on a small stack in memory.
//
//   isEmbed(win)                       is this window the app's frame?
//   createNav({ embed, win }) → { embed, hash, push(hash), replace(hash), back(), onPop(fn) → off }
//        hash     "" or "#…" (the screen shown); push / replace take the same ("" or "#" = the page itself); onPop(fn): fn() after a
//                 step back (the browser's back button, or back())
//   NAV, EMBED                         this page's own
//   post(ev, data)                     tell the app: parent.postMessage({ bj: "ck", ev, ...data }); nothing when not embedded
// The pure parts run in Node (tests/sim/page_nav.test.mjs).

const clean = (h) => (h && h !== "#" ? String(h) : "");

export function isEmbed(win) {
  if (!win) return false;
  if (win.BJ_EMBED) return true;
  try { return new URLSearchParams(win.location.search).get("embed") === "1"; } catch { return false; }
}

export function createNav({ embed = false, win = null } = {}) {
  const subs = new Set();
  const told = () => { for (const f of [...subs]) f(); };
  const onPop = (fn) => { subs.add(fn); return () => subs.delete(fn); };
  if (embed) {
    const st = [""];
    return {
      embed: true,
      get hash() { return st[st.length - 1]; },
      push(h) { if (clean(h) !== st[st.length - 1]) st.push(clean(h)); },
      replace(h) { st[st.length - 1] = clean(h); },
      back() { if (st.length < 2) return; st.pop(); told(); },
      onPop,
    };
  }
  const L = win.location, url = (h) => L.pathname + L.search + clean(h);
  win.addEventListener("popstate", told);
  return {
    embed: false,
    get hash() { return clean(L.hash); },
    push(h) { if (clean(h) !== clean(L.hash)) win.history.pushState(null, "", url(h)); },
    replace(h) { win.history.replaceState(null, "", url(h)); },
    back() { win.history.back(); },
    onPop,
  };
}

const W = typeof window !== "undefined" ? window : null;
export const EMBED = isEmbed(W);
export const NAV = W && W.location && W.history ? createNav({ embed: EMBED, win: W }) : null;
export function post(ev, data = {}) {
  if (!EMBED || !W.parent || W.parent === W) return false;
  try { W.parent.postMessage({ bj: "ck", ev, ...data }, "*"); return true; } catch { return false; }
}
