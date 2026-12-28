// site/v2/flight/nav.js: the page's own history when it stands alone, a stack in memory (and no touch of the window) in the app's frame
import test from "node:test";
import assert from "node:assert/strict";
import { createNav, isEmbed } from "../../site/v2/flight/nav.js";

// a window with a history of its own: the parts createNav uses, each call counted
function fakeWindow(search = "", hash = "") {
  const calls = [], subs = [], st = [{ hash }];
  let i = 0;
  const location = { pathname: "/c172/flight/", search, get hash() { return st[i].hash; } };
  const at = (u) => { const k = u.indexOf("#"); return k < 0 ? "" : u.slice(k); };
  return {
    calls, location,
    addEventListener(t, f) { if (t === "popstate") subs.push(f); },
    history: {
      pushState(s, t, u) { calls.push(["push", u]); st.splice(i + 1); st.push({ hash: at(u) }); i++; },
      replaceState(s, t, u) { calls.push(["replace", u]); st[i] = { hash: at(u) }; },
      back() { calls.push(["back"]); if (i) i--; for (const f of subs) f(); },
    },
  };
}

test("embedded: known by the app's mark or by ?embed=1, nothing else", () => {
  assert.equal(isEmbed(null), false);
  assert.equal(isEmbed({ BJ_EMBED: 1, location: { search: "" } }), true);
  assert.equal(isEmbed({ location: { search: "?embed=1" } }), true);
  assert.equal(isEmbed({ location: { search: "?embed=0&solo=1" } }), false);
});

test("alone: the browser's history, the query kept, the same place not pushed twice", () => {
  const w = fakeWindow("?solo=1"), n = createNav({ embed: false, win: w });
  let pops = 0; const off = n.onPop(() => pops++);
  assert.equal(n.hash, "");
  n.push("#cockpit"); n.push("#cockpit");
  assert.deepEqual(w.calls, [["push", "/c172/flight/?solo=1#cockpit"]]);
  n.replace("#fly-lineup");
  assert.equal(n.hash, "#fly-lineup");
  n.back();
  assert.equal(n.hash, ""); assert.equal(pops, 1);
  n.replace("#");
  assert.equal(w.calls.at(-1)[1], "/c172/flight/?solo=1");
  off(); n.push("#logbook"); n.back();
  assert.equal(pops, 1);
});

test("in the app's frame: the same steps in memory; the window's history and address are not touched", () => {
  const w = fakeWindow("?embed=1", "#stays"), n = createNav({ embed: true, win: w });
  let pops = 0; n.onPop(() => pops++);
  assert.equal(n.hash, "");
  n.push("#missions"); n.push("#mission-m1_start"); n.push("#mission-m1_start");
  assert.equal(n.hash, "#mission-m1_start");
  n.back();
  assert.equal(n.hash, "#missions"); assert.equal(pops, 1);
  n.replace("#logbook"); n.back();
  assert.equal(n.hash, "");
  n.back();   // at the first one: stays, tells nobody
  assert.equal(n.hash, ""); assert.equal(pops, 2);
  assert.deepEqual(w.calls, []);
  assert.equal(w.location.hash, "#stays");
});
