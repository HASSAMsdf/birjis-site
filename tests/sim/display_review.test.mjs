// node --test tests/sim/ : the review of steps B3 and B4 (the PFD and MFD drawings). Each test is a finding that the
// earlier tests let through: it drives the real controls of sim/systems.js + sim/avionics.js and draws with
// site/v2/flight/displays.js on a fake canvas that records EVERY call with its arguments and the styles in force, so
// "the picture did not change" is "the same calls were made" (a pixel-free check). The page area of the MFD is drawn on
// its own (mfd_av.js createMfdPainter) when the engine strip, which follows time, must stay out of the comparison.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { createDisplays } from "../../site/v2/flight/displays.js";
import { createMfdPainter, MFD_BODY } from "../../site/v2/flight/mfd_av.js";
import { avView, drawWindowSet } from "../../site/v2/flight/pfd_av.js";
import { num } from "../../site/v2/flight/draw2d.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const CT = J("data/cockpit-controls.json");
const AV = J("data/avionics.json");
const W = J("data/world.json");
const HOME_APT = W.airports[0], HOME = HOME_APT.parking[0];
const PARKED = { tas_ms: 0, rho: 1.204, oat_c: 14, onGround: true, alt_ft: HOME_APT.elev_ft, hdg_deg: HOME.hdg, vs_fpm: 0, pitch_deg: 0, roll_deg: 0, x_m: HOME.pos[0], z_m: HOME.pos[1] };
const FLIGHT = { tas_ms: 110 * 0.514444, rho: 1.12, oat_c: 10, onGround: false, alt_ft: 3000, hdg_deg: 270, trk_deg: 270, gs_kt: 110, vs_fpm: 0, pitch_deg: 2, roll_deg: 0, x_m: 15000, z_m: 0 };

const make = (o = {}) => createSystems(P, { controls: CT, variant: "2017-2022", seed: 1, start: "cold", avionics: AV, world: W, ...o });
function run(sys, s, env = PARKED, dt = 1 / 60) { for (let i = 0; i < Math.round(s / dt); i++) sys.step(dt, env); return sys.out; }
const AVIONICS_ON = ["master_bat", "master_alt", "avn_bus1", "avn_bus2"];
const press = (s, id, env = PARKED) => { s.press(id); s.release(id); run(s, 0.1, env); };
function softKey(s, unit, label, env = PARKED) {
  const ls = s.out.av[unit].softkeys.map((k) => k.label), i = ls.indexOf(label);
  assert.ok(i >= 0, `${unit}: no softkey ${label} in [${ls.join("|")}]`);
  press(s, unit === "pfd" ? `softkey_${i + 1}` : `mfd_softkey_${i + 1}`, env);
}
const pfdKey = (s, label, env) => softKey(s, "pfd", label, env);
function powered(env = PARKED, o = {}) {
  const s = make({ env, ...o });
  for (const id of AVIONICS_ON) s.set(id, "ON");
  run(s, P.v("av.gdu_boot_s") + 1, env);
  press(s, "mfd_ent", env); run(s, 0.3, env);
  return s;
}
const turn = (s, id, n, env = PARKED) => { s.turn(id, n); run(s, 0.1, env); };

// ---------------------------------------------------------------------------------------------------- recording canvas
// every call (method, arguments rounded to 0.1 px, fill and stroke styles at that moment), and every fillText also as
// { s, x, y, color, align, font } for the place checks
function recCanvas(w, h) {
  const ops = [], log = [];
  const t = {
    fillStyle: "#000", strokeStyle: "#000", font: "", lineWidth: 1, textAlign: "left", ops, log,
    measureText(s) { const m = /(\d+)px/.exec(this.font || ""); return { width: String(s).length * (m ? Number(m[1]) : 10) * 0.6 }; },
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  const r1 = (v) => (typeof v === "number" ? Math.round(v * 10) / 10 : typeof v === "object" && v ? "obj" : v);
  const ctx = new Proxy(t, {
    get: (o, k) => (k in o ? o[k] : (...a) => {
      ops.push(`${String(k)}(${a.map(r1).join(",")}) ${o.fillStyle} ${o.strokeStyle} ${o.lineWidth}`);
      if (k === "fillText") log.push({ s: String(a[0]), x: a[1], y: a[2], color: o.fillStyle, align: o.textAlign, font: o.font, maxW: a[3] || 0 });
    }),
    set: (o, k, v) => { o[k] = v; return true; },
  });
  return { width: w, height: h, getContext: () => ctx, ops, log };
}
function viewOf(s, env = PARKED) {
  const o = s.out, pw = o.pwr || {}, tas = (env.tas_ms || 0) / 0.514444;
  return {
    t: o.t, variant: "2017-2022", reversion: !!(o.disp && o.disp.reversion),
    power: { pfd: !!pw.pfd, mfd: !!pw.mfd, gi275: false, gi275Battery: false, adc: pw.adc !== false, ahrs: pw.ahrs !== false },
    air: { ias_kt: tas, tas_kt: tas, gs_kt: tas, alt_ft: env.alt_ft, vs_fpm: env.vs_fpm, pitch_deg: env.pitch_deg, roll_deg: env.roll_deg, hdg_deg: env.hdg_deg, trk_deg: env.hdg_deg, slip: 0, turn_dps: 0, aoa: 0, oat_c: env.oat_c },
    sb: { ias_kt: tas, alt_ft: env.alt_ft, pitch_deg: env.pitch_deg, roll_deg: env.roll_deg },
    nav: o.nav, ap: o.ap, radio: o.radio, eng: o.eng, fuel: o.fuel, elec: o.elec, eis: o.eis, vac_inhg: o.vac_inhg, annun: o.annun,
    av: o.av, map: { x_m: env.x_m, z_m: env.z_m, hdg_deg: env.hdg_deg }, units: { altStep: 20 },
  };
}
const D = createDisplays({ P, variant: "2017-2022", world: W, canvas: recCanvas });
// one whole display drawn now: its calls and its texts
function draw(s, name, env = PARKED, now = 0, view = null) {
  const c = D[name];
  c.ops.length = 0; c.log.length = 0;
  D.draw(name, view || viewOf(s, env), now);
  return { ops: c.ops.join("\n"), log: c.log.slice() };
}
// the MFD page area alone (no engine strip, no top bar): what mfd_av.js draws of view.av
const PAINTER = createMfdPainter({ world: W, terrainBands: P.has("av.terrain_bands_ft") ? P.v("av.terrain_bands_ft") : null });
const PAGE_CANVAS = recCanvas(1024, 768);
function mfdPage(s, env = PARKED, now = 0) {
  const v = viewOf(s, env), A = avView(v), hdg = num(v.air.hdg_deg);
  PAGE_CANVAS.ops.length = 0; PAGE_CANVAS.log.length = 0;
  const g = PAGE_CANVAS.getContext("2d");
  Object.assign(g, { fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, font: "", textAlign: "left", __font: "" });   // a fresh state, as on a new frame
  PAINTER.draw(g, { A, map: v.map, hdg, trk: num(v.air.trk_deg, hdg), gs: num(v.air.gs_kt), alt: num(v.air.alt_ft), vs: num(v.air.vs_fpm) }, now);
  return { ops: PAGE_CANVAS.ops.join("\n"), log: PAGE_CANVAS.log.slice() };
}
const has = (log, str, where = () => true) => log.some((e) => e.s === str && where(e));
// the PFD's window alone, in its place on the PFD (the window box of the layout; no clock, no attitude)
const WIN_BOX = { x: 803, y: 512, w: 217, h: 184 }, WIN_CANVAS = recCanvas(1024, 768);
function pfdWin(s, env = PARKED) {
  const A = avView(viewOf(s, env)), g = WIN_CANVAS.getContext("2d");
  WIN_CANVAS.ops.length = 0; WIN_CANVAS.log.length = 0;
  Object.assign(g, { fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, font: "", textAlign: "left", __font: "" });
  drawWindowSet(g, WIN_BOX, A.pfd, A);
  return { ops: WIN_CANVAS.ops.join("\n"), log: WIN_CANVAS.log.slice() };
}
const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

// ---------------------------------------------------------------------------------------------------- transponder
test("transponder: the avionics switched on in the air (cold aircraft, FLIGHT) start in ALT and reply; again after the bus is cycled", () => {
  const s = make({ env: FLIGHT });
  run(s, 1, FLIGHT);
  for (const id of AVIONICS_ON) s.set(id, "ON");
  run(s, P.v("av.gdu_boot_s") + 1, FLIGHT);
  assert.equal(s.out.av.xpdr.mode, "ALT", "powered in the air: no lift-off to wait for");
  assert.equal(s.out.av.xpdr.reply, true);
  // the pilot picks GND in the air (it stays), then the avionics bus is cycled: powered again in the air, ALT
  pfdKey(s, "XPDR", FLIGHT); pfdKey(s, "GND", FLIGHT); run(s, 1, FLIGHT);
  assert.equal(s.out.av.xpdr.mode, "GND");
  s.set("avn_bus1", "OFF"); s.set("avn_bus2", "OFF"); run(s, 1, FLIGHT);
  s.set("avn_bus1", "ON"); s.set("avn_bus2", "ON"); run(s, 1, FLIGHT);
  assert.equal(s.out.av.xpdr.mode, "ALT");
  assert.equal(s.out.av.xpdr.reply, true);
  // a save (in the air, GND) from before S.prev.xpdrPw: its first step counts as a power-up in the air, ALT
  pfdKey(s, "GND", FLIGHT); run(s, 0.2, FLIGHT);   // still on the XPDR keys
  const old = s.serialize();
  assert.equal(old.av.gdu.S.xpdr.mode, "GND");
  delete old.av.gdu.S.prev.xpdrPw;
  const r = make({ env: FLIGHT });
  r.restore(old); run(r, 0.2, FLIGHT);
  assert.equal(r.out.av.xpdr.mode, "ALT");
  // the same save with the flag: the pilot's GND stays
  const keep = s.serialize(), k = make({ env: FLIGHT });
  k.restore(keep); run(k, 0.2, FLIGHT);
  assert.equal(k.out.av.xpdr.mode, "GND");
});

// ---------------------------------------------------------------------------------------------------- MFD pages
// to a page from anywhere: CLR held = the navigation map, then the large knob to its group and the small knob to it
function gotoPage(s, id, env = PARKED) {
  if (s.out.av.mfd.page.id === id) return;
  s.press("mfd_clr"); run(s, P.v("av.clr_hold_s") + 0.1, env); s.release("mfd_clr"); run(s, 0.1, env);
  if (id === "fpl_active" || id === "fpl_catalog") { press(s, "mfd_fpl", env); if (id === "fpl_catalog") turn(s, "mfd_fms_inner", 1, env); }
  else if (id === "checklist") turn(s, "mfd_fms_outer", AV.pages.mfd.groups.length, env);
  else {
    const gi = AV.pages.mfd.groups.findIndex((g) => g.pages.some((p) => p.id === id));
    const pi = AV.pages.mfd.groups[gi].pages.findIndex((p) => p.id === id);
    if (gi) turn(s, "mfd_fms_outer", gi, env);
    const at = AV.pages.mfd.groups[gi].pages.findIndex((p) => p.id === s.out.av.mfd.page.id);   // the group opens on its last page
    if (pi !== at) turn(s, "mfd_fms_inner", pi - at, env);
  }
  assert.equal(s.out.av.mfd.page.id, id, `reached ${id}`);
}

// ---------------------------------------------------------------------------------------------------- MFD joystick
test("MFD joystick: on a page without a map it does nothing (no hidden pan, no hidden range change); a page change ends panning", () => {
  const s = powered();
  const r0 = s.out.av.mfd.map.range_nm, before = mfdPage(s);
  // the waypoint pages draw their map around the waypoint, without the pointer: a push is not pan
  gotoPage(s, "airport_info");
  press(s, "mfd_joystick");
  assert.equal(s.out.av.mfd.map.pan, false, "airport information: no pan");
  // pages without a map: turning leaves the navigation map's range alone
  for (const id of ["utility", "gps_status", "system_status", "fpl_catalog", "checklist"]) {
    gotoPage(s, id);
    const pg = mfdPage(s);
    turn(s, "mfd_joystick", -3); press(s, "mfd_joystick");
    assert.equal(s.out.av.mfd.map.range_nm, r0, `${id}: the range stays`);
    assert.equal(s.out.av.mfd.map.pan, false, `${id}: no pan`);
    assert.equal(mfdPage(s).ops, pg.ops, `${id}: nothing changed on the screen, nothing changed underneath`);
  }
  gotoPage(s, "nav_map");
  assert.equal(mfdPage(s).ops, before.ops, "back on the navigation map: the same picture (no pointer, same range)");
  // a map page: the range and the pointer work; leaving the page with the pointer on ends panning
  turn(s, "mfd_joystick", 1);
  assert.ok(s.out.av.mfd.map.range_nm > r0);
  press(s, "mfd_joystick");
  assert.equal(s.out.av.mfd.map.pan, true);
  assert.ok(has(mfdPage(s).log, "AIRPORT", (e) => e.x < 300), "the pointer's box names what it points at");
  turn(s, "mfd_fms_outer", 1);
  assert.equal(s.out.av.mfd.map.pan, false, "a page change ends panning");
  turn(s, "mfd_fms_outer", -1);
  assert.equal(s.out.av.mfd.page.id, "nav_map");
  assert.equal(s.out.av.mfd.map.pointer, null, "no pointer waiting on the navigation map");
  // the active flight plan page keeps its pointer (graphical flight plan, CRG p35); the terrain page takes the range
  gotoPage(s, "fpl_active"); press(s, "mfd_joystick");
  assert.equal(s.out.av.mfd.map.pan, true, "flight plan page: pan");
  gotoPage(s, "terrain");
  const r1 = s.out.av.mfd.map.range_nm, t0 = mfdPage(s);
  turn(s, "mfd_joystick", -1);
  assert.ok(s.out.av.mfd.map.range_nm < r1, "terrain page: the range");
  assert.notEqual(mfdPage(s).ops, t0.ops, "terrain page: the picture follows the range");
});

// ---------------------------------------------------------------------------------------------------- menus
test("map setup: a push of the small FMS knob closes it and the navigation map shows again (CRG p53); other menus close the same way", () => {
  const s = powered();
  const map = mfdPage(s);
  press(s, "mfd_menu");
  assert.equal(s.out.av.mfd.menu.ctx, "mfd_nav_map");
  press(s, "mfd_ent");
  assert.equal(s.out.av.mfd.menu.ctx, "mfd_map_setup");
  const open = mfdPage(s);
  assert.notEqual(open.ops, map.ops, "the map setup is drawn");
  assert.ok(has(open.log, "Traffic") || has(open.log, "Topo data"), "its items are written");
  press(s, "mfd_fms_inner");
  assert.equal(s.out.av.mfd.menu, null, "the push closes the map setup");
  assert.equal(s.out.av.mfd.page.id, "nav_map");
  assert.equal(s.out.av.mfd.cursor, false, "the push does not also put a cursor on the map");
  assert.equal(mfdPage(s).ops, map.ops, "the navigation map as before");
  // the PFD: the flight plan window's menu closes too, the window and its cursor stay
  press(s, "fpl"); press(s, "menu");
  assert.ok(s.out.av.pfd.menu && s.out.av.pfd.menu.items.length, "the flight plan menu");
  press(s, "fms_inner");
  assert.equal(s.out.av.pfd.menu, null);
  assert.equal(s.out.av.pfd.window.kind, "fpl");
  assert.notEqual(s.out.av.pfd.window.cursorOn, false, "the window keeps its cursor");
});

// ---------------------------------------------------------------------------------------------------- traffic map
test("traffic map: the joystick steps the ring pairs (2/6 NM first, CRG p76-77) and the picture follows; the navigation map's range stays", () => {
  const s = powered(FLIGHT);
  const pairs = P.v("av.traffic_ring_pairs_nm"), r0 = s.out.av.mfd.map.range_nm;
  gotoPage(s, "traffic_map", FLIGHT);
  const T = () => s.out.av.mfd.page.traffic;
  assert.deepEqual(T().rings_nm, [2, 6], "the page opens on the CRG's pair");
  const a = mfdPage(s, FLIGHT);
  for (const l of ["2NM", "6NM"]) assert.ok(has(a.log, l), `ring label ${l}`);
  turn(s, "mfd_joystick", 1, FLIGHT);
  const i = pairs.findIndex((p) => p[0] === 2 && p[1] === 6);
  assert.deepEqual(T().rings_nm, pairs[i + 1], "clockwise: a larger area");
  const b = mfdPage(s, FLIGHT);
  assert.notEqual(b.ops, a.ops, "the rings and the scale changed on the screen");
  for (const n of pairs[i + 1]) assert.ok(has(b.log, `${n}NM`), `ring label ${n}NM`);
  assert.ok(b.log.some((e) => e.s === `${pairs[i + 1][1]}NM` && e.x < 300 && e.y > 680), "the range box low left");
  turn(s, "mfd_joystick", -2, FLIGHT);
  assert.deepEqual(T().rings_nm, pairs[i - 1], "counter-clockwise: a smaller area");
  turn(s, "mfd_joystick", -99, FLIGHT); assert.deepEqual(T().rings_nm, pairs[0]);
  turn(s, "mfd_joystick", 99, FLIGHT); assert.deepEqual(T().rings_nm, pairs[pairs.length - 1]);
  assert.equal(s.out.av.mfd.map.range_nm, r0, "the navigation map keeps its own range");
  // the choice stays with the page, and with a save
  gotoPage(s, "nav_map", FLIGHT); gotoPage(s, "traffic_map", FLIGHT);
  assert.deepEqual(T().rings_nm, pairs[pairs.length - 1]);
  const saved = s.serialize(), r = make({ env: FLIGHT });
  r.restore(saved); run(r, 0.1, FLIGHT);
  assert.equal(r.out.av.mfd.page.id, "traffic_map");
  assert.deepEqual(r.out.av.mfd.page.traffic.rings_nm, pairs[pairs.length - 1], "restored");
  // a save from before the ring pairs (no mfd.tfcRange): the page opens on 2/6
  const old = JSON.parse(JSON.stringify(saved));
  delete old.av.gdu.S.mfd.tfcRange;
  const o2 = make({ env: FLIGHT });
  o2.restore(old); run(o2, 0.1, FLIGHT);
  assert.deepEqual(o2.out.av.mfd.page.traffic.rings_nm, [2, 6], "an older save");
});

// ---------------------------------------------------------------------------------------------------- PFD flight plan entry
test("PFD flight plan window, empty plan: the first small-knob click shows a blank entry unlike the empty row (CRG p36); letters and ENT TO INSERT follow", () => {
  const s = powered();
  press(s, "fpl");
  const w = () => s.out.av.pfd.window;
  assert.equal(w().kind, "fpl"); assert.equal(w().legs.length, 0);
  const empty = pfdWin(s);
  assert.ok(has(empty.log, "_____"), "the empty row");
  turn(s, "fms_inner", 1);
  assert.equal(w().ins.stage, "ident", "the first click opens the entry");
  const blank = pfdWin(s);
  assert.notEqual(blank.ops, empty.ops, "the first click changes the picture");
  assert.ok(!has(blank.log, "_____") && has(blank.log, "_"), "a one-character blank with its box, not the empty row again");
  // each letter shows; the character box moves with the large knob
  const typed = [];
  for (const ch of HOME_APT.ident) {
    turn(s, "fms_inner", ALPHA.indexOf(ch) + 1);
    typed.push(ch);
    assert.ok(has(pfdWin(s).log, typed.join("")), `typed ${typed.join("")}`);
    turn(s, "fms_outer", 1);
  }
  press(s, "ent");
  assert.equal(w().ins.stage, "confirm");
  const conf = pfdWin(s);
  const t = conf.log.find((e) => e.s === "ENT TO INSERT");
  assert.ok(t, "the confirmation line");
  const id = conf.log.find((e) => e.s === HOME_APT.ident);
  assert.ok(id && t.x <= WIN_BOX.x + WIN_BOX.w && id.x >= WIN_BOX.x, "inside the window");
  press(s, "ent");
  assert.deepEqual(w().legs.map((L) => L.ident), [HOME_APT.ident], "inserted");
});

// ---------------------------------------------------------------------------------------------------- reversion inset
test("reversion: the inset map in the window place is not drawn under an open window, menu or confirmation (ق40); it comes back when they close", () => {
  const s = powered(FLIGHT);
  pfdKey(s, "INSET", FLIGHT); pfdKey(s, "BACK", FLIGHT);
  s.set("display_backup", "ON"); run(s, 0.5, FLIGHT);
  assert.equal(s.out.disp.reversion, true);
  assert.ok(s.out.av.pfd.inset.shown);
  // the inset is the only thing on the PFD filled with the map colour (C.map), its frame at the window place
  const MAP_FILL = /^fill\(\) #0b1317 /m;
  const insetDrawn = (d) => MAP_FILL.test(d.ops);
  const alone = draw(s, "pfd", FLIGHT);
  assert.ok(insetDrawn(alone) && alone.ops.includes("roundRect(803,512,217,184,2)"), "the inset in the window place");
  const ways = [
    ["NRST", () => pfdKey(s, "NRST", FLIGHT), () => press(s, "clr", FLIGHT)],
    ["FPL", () => press(s, "fpl", FLIGHT), () => press(s, "fpl", FLIGHT)],
    ["PROC", () => press(s, "proc", FLIGHT), () => press(s, "proc", FLIGHT)],
    ["the page menu", () => press(s, "menu", FLIGHT), () => press(s, "menu", FLIGHT)],
  ];
  for (const [what, open, shut] of ways) {
    open();
    assert.ok(s.out.av.pfd.window || s.out.av.pfd.menu, `${what} open`);
    assert.ok(!insetDrawn(draw(s, "pfd", FLIGHT)), `${what}: no inset under it`);
    shut(); run(s, 0.2, FLIGHT);
    assert.ok(!s.out.av.pfd.window && !s.out.av.pfd.menu, `${what} closed`);
  }
  assert.ok(!s.out.av.pfd.window && !s.out.av.pfd.menu, "all closed");
  assert.ok(insetDrawn(draw(s, "pfd", FLIGHT)), "the inset again");
  // normal mode: the inset is lower left, away from the windows, and stays with a window open
  s.set("display_backup", "OFF"); run(s, 0.5, FLIGHT);
  pfdKey(s, "NRST", FLIGHT);
  const n = draw(s, "pfd", FLIGHT);
  assert.ok(s.out.av.pfd.window && insetDrawn(n) && n.ops.includes("roundRect(6,512,244,178,2)"), "normal mode: the inset stays lower left");
});

// ---------------------------------------------------------------------------------------------------- blink repaints
test("a blinking PFD alert key repaints the PFD on each blink, not the MFD (whose page and softkeys do not blink)", () => {
  const s = powered();
  assert.equal(s.out.av.pfd.alerts.softkeyLabel, "WARNING", "engine off: the PFD's alert key blinks");
  assert.ok(!s.out.av.mfd.softkeys.some((k) => ["WARNING", "CAUTION", "ADVISORY"].includes(k.label)), "nothing blinks on the MFD");
  const Dx = createDisplays({ P, variant: "2017-2022", world: W, canvas: recCanvas }), v = viewOf(s);
  const n = { pfd: 0, mfd: 0 };
  for (let t = 0; t <= 3000; t += 50) { const o = Dx.tick(t, v); for (const k of ["pfd", "mfd"]) if (o[k]) n[k]++; }
  assert.equal(n.mfd, 1, "the MFD is painted once and left alone");
  assert.ok(n.pfd >= 5, `the PFD follows the blink (${n.pfd} paints in 3 s)`);
  // reversion: the MFD draws the PFD picture with its own key row, which holds no alert key here: painted once too
  const r = make({ env: PARKED });
  for (const id of AVIONICS_ON) r.set(id, "ON");
  r.set("display_backup", "ON");
  run(r, P.v("av.gdu_boot_s") + 1);
  const Dr = createDisplays({ P, variant: "2017-2022", world: W, canvas: recCanvas }), vr = viewOf(r);
  assert.equal(vr.reversion, true);
  assert.equal(r.out.av.pfd.alerts.softkeyLabel, "WARNING");
  assert.ok(!r.out.av.mfd.softkeys.some((k) => ["WARNING", "CAUTION", "ADVISORY"].includes(k.label)));
  const m = { pfd: 0, mfd: 0 };
  for (let t = 0; t <= 3000; t += 50) { const o = Dr.tick(t, vr); for (const k of ["pfd", "mfd"]) if (o[k]) m[k]++; }
  assert.equal(m.mfd, 1, "reversion MFD: no blinking key of its own");
  assert.ok(m.pfd >= 5, "reversion PFD: its WARNING key blinks");
});

// ---------------------------------------------------------------------------------------------------- ALT UNIT METERS
test("ALT UNIT METERS: no altitude-tape number hides under the two metres boxes, at any altitude", () => {
  const s = powered(FLIGHT);
  pfdKey(s, "PFD", FLIGHT); pfdKey(s, "ALT UNIT", FLIGHT); pfdKey(s, "METERS", FLIGHT);
  assert.equal(s.out.av.pfd.altMeters, true);
  const tapeNum = (e) => /^\d+$/.test(e.s) && /\b21px\b/.test(e.font) && e.color === "#ffffff";
  let near = 0;
  const counts = {};
  for (let a = 3000; a < 3100; a += 4) {
    const env = { ...FLIGHT, alt_ft: a }, { log } = draw(s, "pfd", env);
    const boxes = log.filter((e) => /^-?\d+M$/.test(e.s));
    assert.equal(boxes.length, 2, `${a} ft: the selected altitude's and the altitude's metres`);
    const nums = log.filter(tapeNum);
    counts[a] = nums.length;
    for (const n of nums) for (const m of boxes) {
      const d = Math.abs(n.y - m.y);
      if (d < 40) near++;
      assert.ok(d >= 23, `${a} ft: tape number ${n.s} (y ${n.y.toFixed(1)}) under the box ${m.s} (y ${m.y.toFixed(1)})`);
    }
  }
  assert.ok(near > 0, "the sweep brought numbers right beside the boxes");
  // METERS again: feet only, the tape writes its numbers over its full height (more numbers somewhere in the sweep)
  pfdKey(s, "METERS", FLIGHT);
  assert.equal(s.out.av.pfd.altMeters, false);
  let more = 0;
  for (let a = 3000; a < 3100; a += 4) { const n = draw(s, "pfd", { ...FLIGHT, alt_ft: a }).log.filter(tapeNum).length; assert.ok(n >= counts[a]); if (n > counts[a]) more++; }
  assert.ok(more > 0, "the numbers come back where the boxes were");
});

// ---------------------------------------------------------------------------------------------------- map labels
// a text's rect as the fake canvas measures it (the drawing measures with the same canvas)
const pxOf = (e) => Number((/(\d+)px/.exec(e.font) || [0, 10])[1]);
function rectOf(e) {
  const px = pxOf(e);
  let w = e.s.length * px * 0.6;
  if (e.maxW > 0) w = Math.min(w, e.maxW);
  return { x: e.align === "right" ? e.x - w : e.align === "center" ? e.x - w / 2 : e.x, y: e.y - px / 2, w, h: px };
}
const hit = (r, k) => r.x < k.x + k.w - 0.5 && k.x < r.x + r.w - 0.5 && r.y < k.y + k.h - 0.5 && k.y < r.y + r.h - 0.5;
const LABELS = new Set([
  ...W.airports.flatMap((a) => [a.ident, a.name_en]), ...W.navaids.map((n) => n.ident), ...(W.intersections || []).map((n) => n.ident),
  ...((W.terrain && W.terrain.hills) || []).map((h) => h.name_en), ...(W.airways || []).map((a) => a.ident),
].filter(Boolean));
// every map label in R is whole inside R and off every other text of the map (orientation, range, DCLTR, the pointer's
// box, the ring's label, the page group indicator); the traffic tags (+03) are not counted. Returns the labels.
function checkLabels(log, R, what) {
  const inR = (e) => e.x >= R.x - 1 && e.x <= R.x + R.w + 1 && e.y >= R.y - 1 && e.y <= R.y + R.h + 1;
  const labels = log.filter((e) => LABELS.has(e.s) && inR(e) && pxOf(e) <= 13);
  const others = log.filter((e) => !labels.includes(e) && inR(e) && !/^[+-]\d\d$/.test(e.s)).map(rectOf);
  for (const l of labels) {
    const r = rectOf(l);
    assert.ok(r.x >= R.x && r.x + r.w <= R.x + R.w && r.y >= R.y && r.y + r.h <= R.y + R.h, `${what}: ${l.s} whole inside the map (${r.x.toFixed(0)}..${(r.x + r.w).toFixed(0)}, ${r.y.toFixed(0)})`);
    for (const o of others) assert.ok(!hit(r, o), `${what}: ${l.s} over another text at (${o.x.toFixed(0)}, ${o.y.toFixed(0)})`);
  }
  return labels;
}

test("MFD navigation map: the labels stay whole inside the map and off its own texts (XNAJM / HDG UP, EAST HILL at the edge, the group indicator)", () => {
  const s = powered();
  // the review's picture: parked at the start, heading up
  const start = mfdPage(s);
  const L0 = checkLabels(start.log, MFD_BODY, "parked start");
  for (const n of ["XNAJM", "EAST HILL", "XDR"]) assert.ok(L0.some((e) => e.s === n), `${n} still written`);
  // around the world: positions, headings, three ranges, the pointer's box, DCLTR-1
  const spots = [[HOME.pos[0], HOME.pos[1]], [15000, 0], [9000, -6000], [26000, -20000], [-20000, 40000]];
  let n = 0;
  for (const [dr, extra] of [[0, null], [-1, null], [1, null], [0, "pointer"], [0, "dcltr"]]) {
    const t = powered();
    if (dr) turn(t, "mfd_joystick", dr);
    if (extra === "pointer") press(t, "mfd_joystick");
    if (extra === "dcltr") softKey(t, "mfd", "DCLTR");
    for (const [x, z] of spots) for (let h = 0; h < 360; h += 45) {
      const env = { ...FLIGHT, x_m: x, z_m: z, hdg_deg: h, trk_deg: h };
      run(t, 0.05, env);
      n += checkLabels(mfdPage(t, env).log, MFD_BODY, `${x},${z} hdg ${h} range ${t.out.av.mfd.map.range_nm} ${extra || ""}`).length;
    }
  }
  assert.ok(n > 300, `labels checked: ${n}`);
});

// a flight plan typed on the PFD's flight plan window: each waypoint opened with the small knob, spelled, ENT twice
function enterPlan(s, idents, env = PARKED) {
  press(s, "fpl", env);
  for (const id of idents) {
    turn(s, "fms_inner", 1, env);
    [...id].forEach((ch, i) => { if (i) turn(s, "fms_outer", 1, env); turn(s, "fms_inner", ALPHA.indexOf(ch) + 1, env); });
    press(s, "ent", env); press(s, "ent", env);
  }
  press(s, "fpl", env);
  assert.deepEqual(s.out.av.mfd.fpl.legs.map((L) => L.ident), idents, "the plan entered");
}

test("MFD pages with the map beside a panel (flight plan, nearest, waypoint): labels stay left of the panel", () => {
  const s = powered(FLIGHT);
  enterPlan(s, ["XSDR", "XRIMA", "XKAMR", "XNAJM", "XFAJR", "XNKL"], FLIGHT);
  const MAPL = { x: MFD_BODY.x, y: MFD_BODY.y, w: 700 - 6 - MFD_BODY.x, h: MFD_BODY.h };
  let n = 0;
  for (const id of ["fpl_active", "nrst_airports", "nrst_int", "airport_info", "trip_planning"]) {
    gotoPage(s, id, FLIGHT);
    for (const [x, z] of [[15000, 0], [26000, -20000], [30000, -26000]]) for (let h = 0; h < 360; h += 90) {
      const env = { ...FLIGHT, x_m: x, z_m: z, hdg_deg: h, trk_deg: h };
      run(s, 0.05, env);
      n += checkLabels(mfdPage(s, env).log, MAPL, `${id} ${x},${z} hdg ${h}`).length;
    }
  }
  assert.ok(n > 40, `labels checked: ${n}`);
});

test("PFD inset map: the labels stay whole inside the inset and off its orientation, range and DCLTR texts", () => {
  const s = powered(FLIGHT);
  pfdKey(s, "INSET", FLIGHT);
  const IN = { x: 6, y: 512, w: 244, h: 178 };
  let n = 0;
  for (const dc of [0, 1]) {
    if (dc) pfdKey(s, "DCLTR", FLIGHT);
    for (const [x, z] of [[HOME.pos[0], HOME.pos[1]], [2600, -9000], [15000, 0], [9000, -6000], [26000, -20000]]) for (let h = 0; h < 360; h += 45) {
      const env = { ...FLIGHT, x_m: x, z_m: z, hdg_deg: h, trk_deg: h };
      run(s, 0.05, env);
      n += checkLabels(draw(s, "pfd", env).log, IN, `inset ${x},${z} hdg ${h} dcltr ${dc}`).length;
    }
  }
  assert.ok(n > 60, `labels checked: ${n}`);
});
