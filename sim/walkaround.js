// The preflight walk-around, pure core (Phase 6, M7; decisions ق17, ق166; docs/flight-contract.md «Phase 6, lane B part 2»).
// Pure: no DOM, no three.js, no JSON import, no Math.random, no Date.now. site/v2/flight/walkaround.js draws it over the
// exterior model (exterior.js) and the chase camera (extcam.js setWalk); the mission module (lane A, sim/mission.js) owns the
// seed and plants the items with setItems; a free flight draws them with pickItems and the page's own seed.
//
// The order is the IM's exterior inspection (Section 4, «Preflight Inspection», Figure 4-1), in our own words, grouped into the
// five areas of data/missions.json walkaround.points (cabin, tail, wing_r, nose, wing_l: the trailing and leading edges go with
// their wing, as lane A merged them). Inside an area the points keep the IM's order; the pitot tube is seen at the left wing,
// where its cover hangs (the IM removes the cover in its cabin step: data/missions.json puts the cover at wing_l too).
//
// AREAS  [{ id, az }]       az: where the walker stands, degrees from the nose clockwise seen from above (+90 = the right side)
// POINTS [{ id, area, name_ar, name_en, at: { node, box?, pick }, items: [item ids found there], show }]
//        at = where the marker sits on site/v2/viewer/model.js's model (metres, +x forward, +y up, +z right): the named node's
//        vertices, only those inside box [[x0, y0, z0], [x1, y1, z1]] when given, and the point of their bounding box that pick
//        names: "center" | "top" | "bottom" | "front" | "back" | "out" (the side away from the centre line); show = the card's
//        drawing: "sampler" (a fuel sample: water in it when fuel_water is planted there) | "dipstick" (the oil reading) | null
// ITEMS  { id: { kind: "cover" | "defect", point, act, effect } }   the ids of data/missions.json walkaround.covers and
//        .defects. cover = what a secured aircraft has on (removed by its act); defect = a planted fault (put right by its act).
//        effect: hold = the flight model's chocks while on; fail = a failure of sim/systems.js while on. The covers are seen on the
//        model (site/v2/flight/walkaround.js props), the defects in the card (its words, the point's drawing)
// ACTS   { act: [ar, en] }   the action buttons' words
//
// pickItems(rng, { n, pool, avoid }) → ids   n distinct items of pool (default every item) drawn with rng (sim/rng.js createRng);
//        avoid: ids not drawn first (the last attempt's), as long as enough others are left
// createWalkaround({ items, onEvent }) → walk
//   walk.setItems(ids)       plants these items (covers and defects); the marks and acts start over. Unknown id: it throws
//   walk.clear()             no item, no mark
//   walk.items() → ids       the planted items (in ITEMS order)
//   walk.present(id) → bool  planted and not yet removed or put right
//   walk.mark(pointId, verdict) → event   verdict "ok" (fine) | "issue" (something is wrong): { kind: "walk_mark", point, area,
//        verdict, items: the planted items of the point, correct, first: the point's first mark, areaDone: every point of its
//        area marked now }
//   walk.act(pointId, itemId) → event     removes a cover / puts a defect right; the point counts as marked "issue": { kind:
//        "walk_act", point, area, item, act, kind_: "cover" | "defect", areaDone }. Nothing there: null
//   walk.holds() → { wheels, fails: { name: true } }   what the present items do to the aircraft (the page applies it when no
//        mission does)
//   walk.state() → { points: [{ id, area, mark, items, present }], areas: [{ id, done }], marked, total }
//   walk.result() → { total, marked, correct (marked points judged right), missed: [planted item ids not found: never marked
//        "issue" nor acted on], wrong: [point ids marked "issue" with nothing planted there], left: [item ids still present], complete }
//   walk.events() → [...]   drains the events (also handed to onEvent as they happen)
//   walk.serialize() / walk.restore(o)

export const AREAS = [
  { id: "cabin", az: -100 },
  { id: "tail", az: -160 },
  { id: "wing_r", az: 105 },
  { id: "nose", az: -25 },
  { id: "wing_l", az: -75 },
];

// UI: the marker boxes (model frame, metres): only the vertices of a node inside them (the node holds both sides, or two pieces)
const L = [[-99, -99, -99], [99, 99, -0.5]], R = [[-99, -99, 0.5], [99, 99, 99]], MID = [[-99, -99, -0.5], [99, 99, 0.5]];
const P = (id, area, name_ar, name_en, at, items = [], show = null) => ({ id, area, name_ar, name_en, at, items, show });
export const POINTS = [
  // the cabin (from the door): the IM's cabin items are done in the seat (the checklists); here the walker looks in
  P("cabin_door", "cabin", "المقصورة والباب", "Cabin and door", { node: "cabin_door", box: L, pick: "out" }),
  // the empennage
  P("tail_tiedown", "tail", "رباط الذيل", "Tail tie-down", { node: "fuselage", box: [[-99, -99, -99], [-4.3, 99, 99]], pick: "bottom" }, ["tiedown_tail"]),
  P("tail_surfaces", "tail", "أسطح الذيل ولسان التوازن", "Tail surfaces and trim tab", { node: "elevator", box: L, pick: "center" }),
  P("antennas", "tail", "الهوائيات", "Antennas", { node: "antennas_top", pick: "top" }),   // the two COM blades stand on the roof, either side of the middle
  // the right wing: its trailing edge, then the wing
  P("right_te", "wing_r", "الجنيح والقلاب الأيمنان", "Right aileron and flap", { node: "wing_flaps_r", pick: "out" }),
  P("right_tiedown", "wing_r", "رباط الجناح الأيمن", "Right wing tie-down", { node: "wing_strut", box: [[-99, 1.8, 0.5], [99, 99, 99]], pick: "top" }, ["tiedown_r"]),
  P("right_tire", "wing_r", "إطار العجلة الرئيسية اليمنى", "Right main tire", { node: "main_wheel_tire", box: R, pick: "out" }),
  P("right_sump", "wing_r", "صنبور تصريف الخزان الأيمن", "Right tank sump drain", { node: "fuel_sampler_drain", box: R, pick: "center" }, ["fuel_water"], "sampler"),
  P("right_fuel", "wing_r", "وقود الخزان الأيمن وغطاؤه", "Right tank fuel and cap", { node: "fuel_filler_cap", box: R, pick: "center" }),
  // the nose
  P("strainer", "nose", "صنبور تصريف المصفاة", "Fuel strainer drain", { node: "fuel_sampler_drain", box: MID, pick: "center" }, [], "sampler"),
  P("oil", "nose", "عصا قياس الزيت", "Oil dipstick", { node: "oil_filler_dipstick", pick: "top" }, ["oil_low"], "dipstick"),
  P("inlets", "nose", "فتحات هواء التبريد", "Cooling air inlets", { node: "air_inlets", box: [[2.0, -99, -99], [99, 99, -0.15]], pick: "front" }),
  P("prop", "nose", "المروحة والمخروط", "Propeller and spinner", { node: "spinner", pick: "front" }),
  P("air_filter", "nose", "فلتر الهواء", "Air filter", { node: "induction_air_filter", pick: "front" }),
  P("nose_tire", "nose", "عجلة الأنف ومساعدها", "Nose wheel, strut and tire", { node: "nose_wheel_tire", pick: "center" }, ["chocks"]),
  P("static", "nose", "فتحة الضغط الساكن اليسرى", "Left static port", { node: "pitot_static", box: [[-99, -99, -1.2], [99, 99, 99]], pick: "out" }),
  // the left wing, its leading edge, its trailing edge
  P("left_fuel", "wing_l", "وقود الخزان الأيسر وغطاؤه", "Left tank fuel and cap", { node: "fuel_filler_cap", box: L, pick: "center" }),
  P("left_sump", "wing_l", "صنبور تصريف الخزان الأيسر", "Left tank sump drain", { node: "fuel_sampler_drain", box: [[-99, -99, -99], [99, 99, -0.5]], pick: "center" }, [], "sampler"),
  P("left_tire", "wing_l", "إطار العجلة الرئيسية اليسرى", "Left main tire", { node: "main_wheel_tire", box: L, pick: "out" }),
  P("pitot", "wing_l", "أنبوب البيتوت", "Pitot tube", { node: "pitot_static", box: [[-99, -99, -99], [99, 99, -1.3]], pick: "front" }, ["pitot_cover", "pitot_blocked"]),
  P("fuel_vent", "wing_l", "فتحة تهوية الخزان", "Fuel tank vent", { node: "fuel_vent_line", pick: "bottom" }),
  P("stall_warn", "wing_l", "فتحة منبّه الانهيار", "Stall warning opening", { node: "stall_warning_inlet", pick: "front" }),
  P("left_tiedown", "wing_l", "رباط الجناح الأيسر", "Left wing tie-down", { node: "wing_strut", box: [[-99, 1.8, -99], [99, 99, -0.5]], pick: "top" }, ["tiedown_l"]),
  P("landing_light", "wing_l", "مصباح الهبوط والتاكسي", "Landing and taxi light", { node: "landing_lights", pick: "front" }),
  P("left_te", "wing_l", "الجنيح والقلاب الأيسران", "Left aileron and flap", { node: "wing_flaps_l", pick: "out" }),
];

// the items, by data/missions.json walkaround (covers: all on at a mission's cold start; defects: one planted per attempt)
export const ITEMS = {
  pitot_cover: { kind: "cover", point: "pitot", act: "remove_cover", effect: { fail: "pitot_blocked" } },
  tiedown_tail: { kind: "cover", point: "tail_tiedown", act: "untie", effect: { hold: true } },
  tiedown_r: { kind: "cover", point: "right_tiedown", act: "untie", effect: { hold: true } },
  tiedown_l: { kind: "cover", point: "left_tiedown", act: "untie", effect: { hold: true } },
  chocks: { kind: "cover", point: "nose_tire", act: "pull_chocks", effect: { hold: true } },
  fuel_water: { kind: "defect", point: "right_sump", act: "drain_clear", effect: null },
  oil_low: { kind: "defect", point: "oil", act: "add_oil", effect: null },
  pitot_blocked: { kind: "defect", point: "pitot", act: "clear_opening", effect: { fail: "pitot_blocked" } },
};
export const ITEM_IDS = Object.keys(ITEMS);
export const ACTS = {
  remove_cover: ["انزع الغطاء", "Remove the cover"],
  untie: ["فكّ الرباط", "Untie"],
  pull_chocks: ["اسحب حواجز العجلة", "Pull the chocks"],
  drain_clear: ["صرّف حتى يصفو", "Drain until clear"],
  add_oil: ["أضف زيتاً", "Add oil"],
  clear_opening: ["نظّف الفتحة", "Clear the opening"],
};
export const PICKS = ["center", "top", "bottom", "front", "back", "out"];
export const VERDICTS = ["ok", "issue"];

const byId = new Map(POINTS.map((p) => [p.id, p]));
const areaIds = AREAS.map((a) => a.id);

export function pickItems(rng, { n = 1, pool = ITEM_IDS, avoid = [] } = {}) {
  if (!rng || typeof rng.int !== "function") throw new Error("walkaround: pickItems(rng) needs sim/rng.js createRng(seed)");
  const all = pool.filter((id) => id in ITEMS);
  const k = Math.max(0, Math.min(all.length, Math.floor(Number(n) || 0)));
  const fresh = all.filter((id) => !avoid.includes(id)), first = fresh.length >= k ? fresh : all;
  const bag = first.slice(), out = [];
  while (out.length < k && bag.length) out.push(bag.splice(rng.int(bag.length), 1)[0]);
  return ITEM_IDS.filter((id) => out.includes(id));
}

export function createWalkaround(opts = {}) {
  const onEvent = typeof opts.onEvent === "function" ? opts.onEvent : null;
  let planted = [], gone = new Set(), found = new Set(), marks = {}, queue = [];
  const emit = (ev) => { queue.push(ev); if (onEvent) { try { onEvent(ev); } catch {} } return ev; };
  const itemsAt = (pid) => planted.filter((i) => ITEMS[i].point === pid);
  const present = (i) => planted.includes(i) && !gone.has(i);
  const areaDone = (aid) => POINTS.every((p) => p.area !== aid || marks[p.id]);

  function setItems(ids = []) {
    if (!Array.isArray(ids)) throw new Error("walkaround: setItems(ids) takes an array of item ids");
    for (const i of ids) if (!(i in ITEMS)) throw new Error(`walkaround: unknown item "${i}" (${ITEM_IDS.join(", ")})`);
    planted = ITEM_IDS.filter((i) => ids.includes(i));
    gone = new Set(); found = new Set(); marks = {}; queue = [];
    return planted.slice();
  }
  function mark(pid, verdict) {
    const p = byId.get(pid);
    if (!p) throw new Error(`walkaround: unknown point "${pid}"`);
    if (!VERDICTS.includes(verdict)) throw new Error(`walkaround: a verdict is "ok" or "issue", not "${verdict}"`);
    const first = !marks[pid], items = itemsAt(pid);
    // a planted item counts as found once its point is marked "issue" or the item is acted on, and stays found; "ok" is right
    // where nothing is planted, or once everything planted there is removed or put right
    marks[pid] = verdict;
    if (verdict === "issue") for (const i of items) found.add(i);
    const correct = verdict === "issue" ? items.length > 0 : !items.some(present);
    return emit({ kind: "walk_mark", point: pid, area: p.area, verdict, items, correct, first, areaDone: areaDone(p.area) });
  }
  function act(pid, item) {
    const p = byId.get(pid);
    if (!p) throw new Error(`walkaround: unknown point "${pid}"`);
    const it = ITEMS[item];
    if (!it || it.point !== pid || !present(item)) return null;
    gone.add(item); found.add(item);
    marks[pid] = "issue";
    return emit({ kind: "walk_act", point: pid, area: p.area, item, act: it.act, kind_: it.kind, areaDone: areaDone(p.area) });
  }
  function holds() {
    const fails = {};
    let wheels = false;
    for (const i of planted) if (present(i)) { const e = ITEMS[i].effect; if (e && e.hold) wheels = true; if (e && e.fail) fails[e.fail] = true; }
    return { wheels, fails };
  }
  function state() {
    return {
      points: POINTS.map((p) => ({ id: p.id, area: p.area, mark: marks[p.id] || null, items: itemsAt(p.id), present: itemsAt(p.id).filter(present) })),
      areas: AREAS.map((a) => ({ id: a.id, done: areaDone(a.id) })),
      marked: POINTS.filter((p) => marks[p.id]).length, total: POINTS.length,
    };
  }
  function result() {
    let correct = 0;
    const wrong = [];
    for (const p of POINTS) {
      const m = marks[p.id], items = itemsAt(p.id);
      if (!m) continue;
      if (items.length ? items.every((i) => found.has(i)) && (m === "issue" || !items.some(present)) : m === "ok") correct++;
      else if (!items.length) wrong.push(p.id);
    }
    const marked = POINTS.filter((p) => marks[p.id]).length;
    return { total: POINTS.length, marked, correct, missed: planted.filter((i) => !found.has(i)), wrong, left: planted.filter(present), complete: marked === POINTS.length };
  }
  function serialize() { return { v: 1, planted: planted.slice(), gone: [...gone], found: [...found], marks: { ...marks } }; }
  function restore(o) {
    if (!o || o.v !== 1 || !Array.isArray(o.planted)) throw new Error("walkaround: restore(o) takes walk.serialize()");
    setItems(o.planted);
    for (const i of o.gone || []) if (planted.includes(i)) gone.add(i);
    for (const i of o.found || []) if (planted.includes(i)) found.add(i);
    for (const [k, v] of Object.entries(o.marks || {})) if (byId.has(k) && VERDICTS.includes(v)) marks[k] = v;
    queue = [];
  }
  if (opts.items) setItems(opts.items);
  return {
    setItems, clear: () => setItems([]), mark, act, holds, state, result, serialize, restore,
    items: () => planted.slice(),
    present,
    events: () => { const q = queue; queue = []; return q; },
    areaOf: (pid) => (byId.get(pid) || {}).area || null,
  };
}

// the list's own problems (tests/sim/walkaround.test.mjs): [] when sound
export function walkIssues() {
  const out = [], seen = new Set();
  let last = -1;
  for (const p of POINTS) {
    if (seen.has(p.id)) out.push(`point ${p.id} twice`); seen.add(p.id);
    const ai = areaIds.indexOf(p.area);
    if (ai < 0) out.push(`point ${p.id}: unknown area ${p.area}`);
    if (ai < last) out.push(`point ${p.id}: area ${p.area} out of the IM's order`); last = Math.max(last, ai);
    if (!p.at || typeof p.at.node !== "string" || !PICKS.includes(p.at.pick)) out.push(`point ${p.id}: at needs a node and a pick`);
    if (!/[\u0600-\u06FF]/.test(p.name_ar) || /[\u0600-\u06FF]/.test(p.name_en) || !p.name_en) out.push(`point ${p.id}: names`);
    if (p.show !== null && !["sampler", "dipstick"].includes(p.show)) out.push(`point ${p.id}: show ${p.show}`);
    for (const i of p.items) if (!ITEMS[i] || ITEMS[i].point !== p.id) out.push(`point ${p.id}: item ${i} is not placed here`);
  }
  for (const [id, it] of Object.entries(ITEMS)) {
    if (!byId.has(it.point)) out.push(`item ${id}: no point ${it.point}`);
    else if (!byId.get(it.point).items.includes(id)) out.push(`item ${id}: its point does not list it`);
    if (!ACTS[it.act]) out.push(`item ${id}: no words for act ${it.act}`);
  }
  for (const a of AREAS) if (!POINTS.some((p) => p.area === a.id)) out.push(`area ${a.id} has no point`);
  return out;
}
