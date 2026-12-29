// The tabs of the cockpit (site/v2/flight/tabs.js, docs/cockpit-restore-contract.md §1): the owner's order, whose tab a page is, the full
// flight's stages, the free flight's conditions, the drawer's rows of views. No browser.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TABS, tabOf, tabBarHTML, fullHTML, freeHTML, freeOpts, windOf, viewRowsHTML } from "../../site/v2/flight/tabs.js";
import { STAGE_AR, PHASE_AR } from "../../site/v2/flight/mission_view.js";
import { MODES, MODE_AR } from "../../site/v2/flight/modes.js";
import { makeParams } from "../../sim/params.js";

const J = (p) => JSON.parse(fs.readFileSync(new URL("../../" + p, import.meta.url), "utf8"));
const P = makeParams(J("data/c172s-training-values.json")), M = J("data/missions.json").missions, full = M.find((m) => m.id === "m9_full");
const bare = (h) => h.replace(/<[^>]*>/g, "");

test("five tabs in the owner's order, one of them chosen, the first", () => {
  assert.deepEqual(TABS.map((t) => t[1]), ["القمرة", "المهمات", "رحلة كاملة", "طيران حر", "دفتر الطيار"]);
  const h = tabBarHTML();
  assert.deepEqual([...h.matchAll(/data-tab="(\w+)"/g)].map((x) => x[1]), ["cockpit", "missions", "full", "free", "logbook"]);
  assert.equal(h.split('aria-selected="true"').length - 1, 1);
  assert.equal(h.split('tabindex="0"').length - 1, 1);
});

test("the five modes keep the owner's names and order", () => {
  assert.deepEqual(MODES.map((m) => MODE_AR[m]), ["استكشاف", "أين الجهاز؟", "قائمة الفحص", "محاكاة", "أعطال"]);
});

test("a page's tab: a briefing is the missions', the full flight's own briefing the full flight's; anything else has none", () => {
  assert.equal(tabOf("brief", "m3_takeoff", "m9_full"), "missions");
  assert.equal(tabOf("brief", "m9_full", "m9_full"), "full");
  for (const [t] of TABS) assert.equal(tabOf(t, null, "m9_full"), t);
  for (const x of ["lock", "scenarios", "", undefined]) assert.equal(tabOf(x, null, "m9_full"), null);
});

test("the full flight: its nineteen stages, numbered, in the owner's order and names; open, its two ways in; closed, only what opens it", () => {
  const h = fullHTML({ def: full, best: "B", tries: 3, names: STAGE_AR });
  const li = [...h.matchAll(/<li>([^]*?)<\/li>/g)].map((x) => bare(x[1]));
  assert.deepEqual(li, ["الفحص الخارجي", "قبل التشغيل", "التشغيل", "قبل التحرك", "التاكسي", "فحص المحرك", "قبل الإقلاع", "الإقلاع", "الصعود", "الضلع المتعامد (العرضي)", "ضلع مع الريح (الموازي)", "الضلع القاعدي (الأساسي)",
    "الاقتراب", "الهبوط", "الجري على المدرج", "الرجوع للموقف", "الإطفاء", "التأمين", "النهاية"].map((t, i) => `${i + 1}${t}`));
  assert.ok(h.includes('data-play="m9_full"') && h.includes('href="#mission-m9_full"') && bare(h).includes("أفضل درجة B · المحاولات 3"));
  const shut = fullHTML({ def: full, lock: "<p>LOCK</p>", names: STAGE_AR });
  assert.ok(shut.includes("LOCK") && !shut.includes("data-play") && !shut.includes("أفضل درجة"));
  for (const k of full.phases) assert.ok(PHASE_AR[k], k);
});

test("the free flight's conditions: calm at first; each wind from the runway in use, turbulence as a level", () => {
  const o = freeOpts(P), hdg = 270;
  assert.deepEqual(Object.keys(o), ["time", "wind", "turb", "fail"]);
  assert.deepEqual(windOf(P, { wind: "calm", turb: "0" }, hdg), { dir: 0, kt: 0, gust_kt: 0, turb: 0 });
  assert.deepEqual(windOf(P, null, hdg), { dir: 0, kt: 0, gust_kt: 0, turb: 0 });
  const w = Object.fromEntries(["cross", "cross2", "head", "tail"].map((k) => [k, windOf(P, { wind: k, turb: "2" }, hdg)]));
  assert.equal(w.head.dir, 270); assert.equal(w.tail.dir, 90); assert.equal(w.cross.dir, 0); assert.equal(w.cross2.dir, 0);   // 270 + 90: from the right
  assert.ok(w.cross.kt > 0 && w.cross2.kt > w.cross.kt && w.head.turb === 2);
  for (const [v, ar] of o.wind) if (v !== "calm") assert.ok(ar.endsWith(`${w[v].kt} kt`), ar);
});

test("the free flight's page: a choice for each condition with the one in force, every start with its way in; closed, only the lock", () => {
  const starts = [{ id: "rwy", title: ["على المدرج"], note: ["جاهزة"] }, { id: "final", title: ["قبل الهبوط ", { ltr: "3 NM" }], note: ["في الجو"] }];
  const h = freeHTML({ starts, opts: freeOpts(P), wx: { time: "dusk", wind: "cross", turb: "0", fail: "" } });
  assert.deepEqual([...h.matchAll(/data-fopt="(\w+)"/g)].map((x) => x[1]), ["time", "wind", "turb", "fail"]);
  assert.deepEqual([...h.matchAll(/<option value="(\w*)" selected>/g)].map((x) => x[1]), ["dusk", "cross", "0", ""]);
  assert.deepEqual([...h.matchAll(/data-fly="(\w+)"/g)].map((x) => x[1]), ["rwy", "final"]);
  assert.ok(h.includes('<bdi dir="ltr">3 NM</bdi>'));
  assert.ok(!freeHTML({ starts, opts: freeOpts(P), lock: "<p>LOCK</p>" }).includes("data-fly"));
});

test("the drawer's views: one a row; the halves side by side, the left one in the left column", () => {
  const base = (v) => v.name, word = (v) => (v.path[0][1] ? "اليمين" : "اليسار");
  const h = viewRowsHTML([{ name: "eye", part: 0, parts: 1, path: [] }, { name: "panel", part: 0, parts: 2, path: [["x", 0]] }, { name: "panel", part: 1, parts: 2, path: [["x", 1]] }], { base, word });
  assert.equal(h.split('class="fl-prow"').length - 1, 2);
  assert.ok(/dir="ltr" data-n="2"/.test(h));
  assert.deepEqual([...h.matchAll(/data-preset="panel" data-part="(\d)"[^>]*data-col="(\d)"/g)].map((x) => [x[1], x[2]]), [["0", "1"], ["1", "2"]]);
  assert.equal(bare(h), "eyepanel: اليسارpanel: اليمين");
  // a half cut again on a small screen: two columns all the same, its two pieces under each other
  const k = viewRowsHTML([[["x", 0], ["y", 0]], [["x", 0], ["y", 1]], [["x", 1]]].map((path, part) => ({ name: "panel", part, parts: 3, path })), { base, word });
  assert.ok(/data-n="2"/.test(k) && !/data-n="3"/.test(k));
  assert.deepEqual([...k.matchAll(/data-col="(\d)"/g)].map((x) => x[1]), ["1", "1", "2"]);
});

test("the simple flight of before: one line under the starts, only where the app around the page has it, and open without a code as before", () => {
  const o = { time: [["day", "نهار"]], wind: [["calm", "بلا ريح"]], turb: [["0", "هادئ"]], fail: [["", "بلا"]] };
  assert.ok(!freeHTML({ starts: [], opts: o }).includes("data-oldfly"));
  for (const lock of ["", "<p>قفل</p>"]) assert.equal(freeHTML({ starts: [], opts: o, lock, old: true }).split("data-oldfly").length - 1, 1, lock);
});
