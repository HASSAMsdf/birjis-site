// node --test tests/sim/ : step B4, the MFD draws the avionics state (docs/flight-contract.md, "Step B4: the MFD draws
// the avionics"). site/v2/flight/displays.js + mfd_av.js run on recording fake canvases (the harness of
// pfd_draw.test.mjs): the tests turn and press the real controls of sim/systems.js + sim/avionics.js and read the Latin
// words the MFD writes: the page title and group indicator, the map's range, the nearest list, the flight plan, the
// engine strip's LEAN and SYSTEM pages, the windows, menus, confirmations and notices, the pan pointer.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { createDisplays } from "../../site/v2/flight/displays.js";
import { C, SOFT } from "../../site/v2/flight/draw2d.js";
import { rangeLabel, nm, deg } from "../../site/v2/flight/pfd_av.js";
import { MFD_BODY, MFD_PANEL } from "../../site/v2/flight/mfd_av.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const CT = J("data/cockpit-controls.json");
const AV = J("data/avionics.json");
const W = J("data/world.json");
const HOME_APT = W.airports[0], HOME = HOME_APT.parking[0];
const PARKED = { tas_ms: 0, rho: 1.204, oat_c: 14, onGround: true, alt_ft: HOME_APT.elev_ft, hdg_deg: HOME.hdg, vs_fpm: 0, pitch_deg: 0, roll_deg: 0, x_m: HOME.pos[0], z_m: HOME.pos[1] };
const FLIGHT = { tas_ms: 110 * 0.514444, rho: 1.12, oat_c: 10, onGround: false, alt_ft: 3000, hdg_deg: 270, trk_deg: 270, gs_kt: 110, vs_fpm: 0, pitch_deg: 2, roll_deg: 0, x_m: 15000, z_m: 0 };
const TOP_H = 58, EIS_W = 235;

// boxes: the rectangles drawn as outlines (draw2d box() with a stroke: rect / roundRect, then stroke), with their colour; a path of
// lines (seg, poly) starts with beginPath and has no rectangle, so it is not one
function fakeCanvas(w, h) {
  const log = [], boxes = [];
  const t = {
    fillStyle: "#000", strokeStyle: "#000", font: "", lineWidth: 1, log, __r: null,
    measureText(s) { const m = /(\d+)px/.exec(this.font || ""); return { width: String(s).length * (m ? Number(m[1]) : 10) * 0.6 }; },
    createLinearGradient: () => ({ addColorStop() {} }),
    fillText(s, x, y) { log.push({ s: String(s), x, y, color: this.fillStyle, align: this.textAlign }); },
    beginPath() { this.__r = null; },
    rect(x, y, w, h) { this.__r = { x, y, w, h }; },
    roundRect(x, y, w, h) { this.__r = { x, y, w, h }; },
    stroke() { if (this.__r) boxes.push({ ...this.__r, color: this.strokeStyle, lw: this.lineWidth }); },
  };
  const ctx = new Proxy(t, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return { width: w, height: h, getContext: () => ctx, log, boxes };
}
const make = (o = {}) => createSystems(P, { controls: CT, variant: "2017-2022", seed: 1, start: "cold", avionics: AV, world: W, ...o });
function run(sys, s, env = PARKED, dt = 1 / 60) { for (let i = 0; i < Math.round(s / dt); i++) sys.step(dt, env); return sys.out; }
const press = (s, id, env = PARKED) => { s.press(id); s.release(id); run(s, 0.1, env); };
const turn = (s, id, n, env = PARKED) => { s.turn(id, n); run(s, 0.1, env); };
function powered(env = PARKED, o = {}) {
  const s = make({ env, ...o });
  for (const id of ["master_bat", "master_alt", "avn_bus1", "avn_bus2"]) s.set(id, "ON");
  run(s, P.v("av.gdu_boot_s") + 1, env);
  press(s, "mfd_ent", env); run(s, 0.3, env);
  return s;
}
// in the air with the engine running (start "air"): the cylinders have temperatures
function flying(env = FLIGHT) {
  const s = make({ env, start: "air" });
  run(s, 2, env);
  if (s.out.av.mfd.phase === "powerup") press(s, "mfd_ent", env);
  run(s, 0.5, env);
  return s;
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
const D = createDisplays({ P, variant: "2017-2022", world: W, canvas: fakeCanvas });
function texts(s, env = PARKED, now = 0) {
  D.mfd.log.length = 0; D.mfd.boxes.length = 0;
  D.draw("mfd", viewOf(s, env), now);
  return D.mfd.log.slice();
}
const has = (log, str, where = () => true) => log.some((e) => e.s === str && where(e));
const title = (log) => log.filter((e) => e.y === TOP_H + 13 && e.x === EIS_W + (1024 - EIS_W) / 2).map((e) => e.s);
const onMap = (e) => e.y > MFD_BODY.y && e.y < SOFT.y && e.x > EIS_W;
// the page group indicator: the group names in its box, low right (the one shown in cyan)
const groupRow = (log) => log.filter((e) => e.y > 700 && e.y < SOFT.y && e.x > 700);
const inStrip = (e) => e.x < EIS_W && e.y > TOP_H && e.y < SOFT.y;
const inPanel = (e) => e.x >= MFD_PANEL.x && e.x <= MFD_PANEL.x + MFD_PANEL.w && e.y > MFD_PANEL.y && e.y < MFD_PANEL.y + MFD_PANEL.h;
const labels = (s) => s.out.av.mfd.softkeys.map((k) => k.label);
function key(s, label, env = PARKED) {
  const i = labels(s).indexOf(label);
  assert.ok(i >= 0, `MFD: no softkey ${label} in [${labels(s).join("|")}]`);
  press(s, `mfd_softkey_${i + 1}`, env);
}
// an identifier typed with the MFD's FMS knobs: the small knob picks the letter, the large knob goes to the next one
function typeMfd(s, ident, env) {
  [...ident].forEach((ch, i) => { if (i) s.turn("mfd_fms_outer", 1); s.turn("mfd_fms_inner", "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".indexOf(ch) + 1); });
  run(s, 0.1, env);
}

// ---------------------------------------------------------------------------------------------------- page title
test("the FMS knobs change the page title and the page group indicator (large knob: group, small knob: page)", () => {
  const s = powered();
  let log = texts(s);
  assert.deepEqual(title(log), ["MAP - NAVIGATION MAP"]);
  const groups = s.out.av.mfd.page.groups;
  for (const g of groups) assert.ok(has(groupRow(log), g), `group ${g} in the indicator`);
  assert.equal(groupRow(log).find((e) => e.s === "MAP").color, C.cyan, "the group shown in cyan");
  assert.equal(groupRow(log).find((e) => e.s === "WPT").color, C.grey);
  turn(s, "mfd_fms_outer", 1);
  log = texts(s);
  assert.deepEqual(title(log), ["WPT - AIRPORT INFORMATION"]);
  assert.equal(groupRow(log).find((e) => e.s === "WPT").color, C.cyan);
  turn(s, "mfd_fms_inner", 2);
  assert.deepEqual(title(texts(s)), ["WPT - VOR INFORMATION"]);
  turn(s, "mfd_fms_outer", 1);
  assert.deepEqual(title(texts(s)), ["AUX - TRIP PLANNING"]);
  turn(s, "mfd_fms_inner", 3);
  log = texts(s);
  assert.deepEqual(title(log), ["AUX - SYSTEM STATUS"]);
  for (const u of s.out.av.mfd.page.status.lrus) assert.ok(has(log, u.name), `LRU ${u.name}`);
  turn(s, "mfd_fms_outer", 1);
  assert.deepEqual(title(texts(s)), ["NRST - NEAREST AIRPORTS"]);
  // the FPL key: its own group, the catalog behind the small knob
  press(s, "mfd_fpl");
  log = texts(s);
  assert.deepEqual(title(log), ["FPL - ACTIVE FLIGHT PLAN"]);
  assert.equal(groupRow(log).find((e) => e.s === "FPL").color, C.cyan);
  turn(s, "mfd_fms_inner", 1);
  log = texts(s);
  assert.deepEqual(title(log), ["FPL - FLIGHT PLAN CATALOG"]);
  assert.ok(has(log, "FLIGHT PLAN CATALOG", (e) => e.x < 640), "the catalog list");
});

test("power-up page: our words and ENT; the checklist page says there is no checklist file", () => {
  const s = make({ env: PARKED });
  for (const id of ["master_bat", "master_alt", "avn_bus1", "avn_bus2"]) s.set(id, "ON");
  run(s, P.v("av.gdu_boot_s") + 1);
  assert.equal(s.out.av.mfd.phase, "powerup");
  let log = texts(s);
  assert.ok(has(log, "POWER-UP") && has(log, "PRESS ENT TO CONTINUE") && has(log, "N/A"));
  press(s, "mfd_ent");
  turn(s, "mfd_fms_outer", 4);
  log = texts(s);
  assert.equal(s.out.av.mfd.page.id, "checklist");
  assert.ok(has(log, "NO CHECKLIST FILE"));
});

// step B6-A: the checklist page with a file (stub texts made from the ids; the real lines are paid): GROUP and CHECKLIST, the
// items with their boxes, check marks in green, the selected one boxed in white, the status line and GO TO NEXT CHECKLIST?
test("the checklist page with a file: GROUP / CHECKLIST, items, green checks, white cursor box, status, GO TO NEXT", async () => {
  const { buildChecklists } = await import("../../sim/checklists.js");
  const st = J("data/checklists.json"), tx = { groups: {}, lists: {}, lines: {} };
  for (const g of st.groups) { tx.groups[g.id] = { chk_grp_en: g.id }; for (const l of g.lists) { tx.lists[l.id] = { chk_list_en: l.id }; for (const it of l.items) tx.lines[it.id] = { chk_line_en: it.id, chk_act_en: "set" }; } }
  const env = { ...PARKED, checklists: buildChecklists(st, tx, { variant: "2017-2022", P }) };
  const s = powered(env);
  key(s, "CHKLIST", env);
  let log;
  // the page opens with the cursor on the current item (checklist_page.cursor_start)
  const K = s.out.av.mfd.chklist;
  assert.equal(K.field, "items");
  log = texts(s, env);
  assert.ok(has(log, "GROUP") && has(log, "NORMAL", (e) => e.color === C.cyan), "GROUP field");
  assert.ok(has(log, "CHECKLIST") && has(log, "PREFLIGHT_CABIN", (e) => e.color === C.cyan), "CHECKLIST field");
  const first = K.items[0].text;
  assert.ok(has(log, first, (e) => e.color === C.white && e.align === "left"), "an unchecked item in white");
  assert.ok(has(log, "SET", (e) => e.align === "right"), "what to do on the right");
  assert.ok(has(log, "*CHECKLIST NOT FINISHED*", (e) => e.color === C.yellow), "not finished, yellow");
  assert.ok(has(log, "GO TO NEXT CHECKLIST?"));
  // two checks: green
  press(s, "mfd_ent", env); press(s, "mfd_ent", env);
  log = texts(s, env);
  assert.ok(has(log, first, (e) => e.color === C.green), "a checked item in green");
  // the white box around the selected item (p104 step 5): one row-wide white outline, around the selected item's line and no other
  // (the small boxes of the items are 12 px wide)
  assert.equal(s.out.av.mfd.chklist.item, 2);
  const cursorBox = (log) => {
    const K2 = s.out.av.mfd.chklist, rows = K2.items.map((it) => log.find((e) => e.s === it.text && e.align === "left"));
    const wide = D.mfd.boxes.filter((b) => b.color === C.white && b.w > 200);
    return { wide, rows, inside: (b, e) => !!e && e.y > b.y && e.y < b.y + b.h && e.x > b.x && e.x < b.x + b.w };
  };
  let cb = cursorBox(log);
  assert.equal(cb.wide.length, 1, `one white cursor box (${cb.wide.length})`);
  assert.ok(cb.inside(cb.wide[0], cb.rows[2]), "around the selected (third) item");
  assert.ok(cb.rows.every((e, i) => i === 2 || !cb.inside(cb.wide[0], e)), "and around no other item");
  assert.ok(has(log, s.out.av.mfd.chklist.items[2].text, (e) => e.color === C.white), "the selected item in white text");
  // the cursor moves: the box follows; on the CHECKLIST field there is no box on the items
  turn(s, "mfd_fms_inner", 1, env);
  log = texts(s, env); cb = cursorBox(log);
  assert.ok(cb.wide.length === 1 && cb.inside(cb.wide[0], cb.rows[3]) && !cb.inside(cb.wide[0], cb.rows[2]), "the box on the fourth item");
  turn(s, "mfd_fms_outer", -4, env);
  assert.equal(s.out.av.mfd.chklist.field, "list");
  log = texts(s, env); cb = cursorBox(log);
  assert.equal(cb.wide.length, 0, "no item box while the cursor is on CHECKLIST");
  turn(s, "mfd_fms_outer", 1, env);
  assert.deepEqual([s.out.av.mfd.chklist.field, s.out.av.mfd.chklist.item], ["items", 0]);
  // every item checked: *Checklist Finished* in green; ENT puts the cursor on GO TO NEXT CHECKLIST? (black text in the cyan box)
  while (!s.out.av.mfd.chklist.finished) press(s, "mfd_ent", env);
  log = texts(s, env);
  assert.ok(has(log, "*Checklist Finished*", (e) => e.color === C.green), "finished, green");
  assert.ok(has(log, "GO TO NEXT CHECKLIST?", (e) => e.color === C.white), "GO TO NEXT CHECKLIST? without the cursor");
  press(s, "mfd_ent", env);
  log = texts(s, env);
  assert.ok(has(log, "GO TO NEXT CHECKLIST?", (e) => e.color === C.black), "the cursor on GO TO NEXT CHECKLIST?");
  // the longest list of ours (run-up) fits the page whole
  press(s, "mfd_ent", env);
  turn(s, "mfd_fms_outer", -1);
  const lk = s.out.av.mfd.chklist;
  turn(s, "mfd_fms_inner", lk.groups[0].listIds.indexOf("runup") - lk.list); press(s, "mfd_ent", env);
  assert.equal(s.out.av.mfd.chklist.ids.list, "runup");
  log = texts(s, env);
  for (const it of s.out.av.mfd.chklist.items) assert.ok(has(log, it.text), `${it.text} drawn`);
  // a longer list scrolls: the selected item stays on the page
  const long = { groups: [{ name: "G", lists: [{ name: "L", items: Array.from({ length: 40 }, (_, i) => ({ id: `i${i}`, text: `ITEM ${i}`, action: "X" })) }] }] };
  const env2 = { ...PARKED, checklists: long }, q = powered(env2);
  key(q, "CHKLIST", env2);
  log = texts(q, env2);
  assert.ok(has(log, "ITEM 0") && !has(log, "ITEM 39"));
  turn(q, "mfd_fms_inner", 39, env2);
  log = texts(q, env2);
  assert.ok(has(log, "ITEM 39") && !has(log, "ITEM 0"), "scrolled to the selected item");
  // the power-up page and the system status say the file is there
  const p = make({ env });
  for (const id of ["master_bat", "master_alt", "avn_bus1", "avn_bus2"]) p.set(id, "ON");
  run(p, P.v("av.gdu_boot_s") + 1, env);
  assert.ok(has(texts(p, env), "READY"), "power-up: CHECKLIST FILE READY");
});

// ---------------------------------------------------------------------------------------------------- the map
test("the joystick turns the map range: the range label follows av.map_ranges_nm", () => {
  const s = powered(FLIGHT);
  const ranges = P.v("av.map_ranges_nm");
  const lab = (log) => log.filter((e) => /NM$/.test(e.s) && e.y > 700 && e.x < 330).map((e) => e.s);
  let log = texts(s, FLIGHT);
  assert.deepEqual(lab(log), [rangeLabel(s.out.av.mfd.map.range_nm)]);
  assert.equal(s.out.av.mfd.map.range_nm, P.v("av.map_default_range_nm")[0]);
  turn(s, "mfd_joystick", -2, FLIGHT);
  const r = s.out.av.mfd.map.range_nm;
  assert.equal(r, ranges[ranges.indexOf(P.v("av.map_default_range_nm")[0]) - 2]);
  log = texts(s, FLIGHT);
  assert.deepEqual(lab(log), [rangeLabel(r)]);
  assert.ok(has(log, rangeLabel(r), (e) => e.y < 700), "and on the range ring");
  turn(s, "mfd_joystick", -99, FLIGHT);
  assert.deepEqual(lab(texts(s, FLIGHT)), [rangeLabel(ranges[0])]);
  // orientation: heading up by default, the setup menu's north up
  assert.ok(has(texts(s, FLIGHT), "HDG UP"));
});

test("the map draws the world: airports, VORs, intersections; DCLTR removes them in steps; hill names with TOPO", () => {
  const s = powered(FLIGHT);
  let log = texts(s, FLIGHT);
  assert.ok(has(log, "XSDR") && has(log, "XDR") && has(log, "XRIMA"), "airport, VOR, intersection near us");
  assert.ok(has(log, "SAQR HILL"), "TOPO on by default: the hill's name");
  key(s, "DCLTR", FLIGHT);
  log = texts(s, FLIGHT);
  assert.ok(!has(log, "SAQR HILL") && has(log, "XRIMA") && has(log, "DCLTR-1"));
  key(s, "DCLTR-1", FLIGHT);
  log = texts(s, FLIGHT);
  assert.ok(!has(log, "XRIMA") && has(log, "XDR") && has(log, "DCLTR-2"), "no intersections at DCLTR-2");
  key(s, "DCLTR-2", FLIGHT);
  log = texts(s, FLIGHT).filter(onMap);
  assert.ok(!has(log, "XDR") && !has(log, "XSDR") && has(log, "DCLTR-3"), "DCLTR-3: nothing but the flight plan");
});

test("traffic on the map (TRAFFIC key): TIS targets with their relative altitude; the traffic page's mode", () => {
  const env = { ...FLIGHT, traffic: [{ x_m: 14000, z_m: -800, alt_ft: 3300, trk_deg: 90, gs_kt: 100 }] };
  const s = powered(env);
  for (const l of ["XPDR", "ALT"]) { const i = s.out.av.pfd.softkeys.findIndex((k) => k.label === l); assert.ok(i >= 0, l); press(s, `softkey_${i + 1}`, env); }
  run(s, 0.5, env);
  assert.ok(s.out.av.mfd.traffic.length, "TIS sees the target (transponder in ALT, in the air)");
  assert.ok(!has(texts(s, env), "+03"), "no traffic before the key");
  key(s, "MAP", env); key(s, "TRAFFIC", env);
  assert.ok(has(texts(s, env), "+03"), "300 ft above: +03");
  key(s, "BACK", env);
  turn(s, "mfd_fms_inner", 1, env);
  const log = texts(s, env);
  assert.deepEqual(title(log), ["MAP - TRAFFIC MAP"]);
  assert.ok(has(log, "OPERATING") && has(log, "+03"));
  for (const r of s.out.av.mfd.page.traffic.rings_nm) assert.ok(has(log, rangeLabel(r)), `ring ${r}`);
});

test("pan: the joystick's pointer with what it points at, its bearing and distance; no GPS: the message", () => {
  const s = powered();
  press(s, "mfd_joystick");
  const m = s.out.av.mfd.map;
  assert.ok(m.pan && m.pointer);
  let log = texts(s);
  assert.ok(has(log, `${HOME_APT.ident} ${HOME_APT.name_en}`), "the pointer starts on us, at the home airport");
  assert.ok(has(log, `${deg(m.pointer.brg_deg)}  ${nm(m.pointer.dist_nm)}`));
  s.move("mfd_joystick", [6, -4]); run(s, 0.1);
  const p = s.out.av.mfd.map.pointer;
  log = texts(s);
  assert.ok(has(log, `${deg(p.brg_deg)}  ${nm(p.dist_nm)}`), "bearing and distance follow the pointer");
  assert.ok(log.some((e) => /^N\d\d°/.test(e.s)), "the pointer's position");
  press(s, "mfd_joystick");
  for (const id of ["cb_ess_nav1_eng", "cb_avn1_nav1_eng", "cb_avn2_nav2"]) s.set(id, "OUT");
  run(s, 0.5);
  assert.equal(s.out.av.mfd.map.gpsPos, false);
  log = texts(s);
  assert.ok(has(log, "NO GPS POSITION") && !has(log, HOME_APT.ident), "no position, no map (CRG p109)");
});

test("PROFILE draws the vertical profile with its track; TERRAIN page: 360 and ARC with its bands", () => {
  const s = powered(FLIGHT);
  key(s, "MAP", FLIGHT); key(s, "PROFILE", FLIGHT);
  assert.ok(s.out.av.mfd.map.profile);
  assert.ok(has(texts(s, FLIGHT), "PROFILE  TRK 270°"));
  key(s, "BACK", FLIGHT);
  turn(s, "mfd_fms_inner", 2, FLIGHT);
  let log = texts(s, FLIGHT);
  assert.deepEqual(title(log), ["MAP - TERRAIN PROXIMITY"]);
  const b = P.v("av.terrain_bands_ft");
  assert.ok(has(log, `ABOVE OR WITHIN ${b[0]}FT BELOW`) && has(log, `${b[0]}-${b[1]}FT BELOW`) && has(log, "360°"));
  key(s, "VIEW", FLIGHT); key(s, "ARC", FLIGHT);
  assert.ok(has(texts(s, FLIGHT), `ARC ${s.out.av.mfd.page.terrain.arc_deg}°`));
});

// ---------------------------------------------------------------------------------------------------- pages
test("NRST lists the world's nearest airport first, with its runway and frequencies; the cursor sits on a frequency", () => {
  const s = powered(FLIGHT);
  turn(s, "mfd_fms_outer", 3, FLIGHT);
  assert.equal(s.out.av.mfd.page.id, "nrst_airports");
  const near = W.airports.map((a) => ({ a, d: Math.hypot(a.pos[0] - FLIGHT.x_m, a.pos[1] - FLIGHT.z_m) })).sort((x, y) => x.d - y.d)[0].a;
  let log = texts(s, FLIGHT).filter(inPanel);
  const ids = log.filter((e) => W.airports.some((a) => a.ident === e.s)).sort((x, y) => x.y - y.y);
  assert.equal(ids[0].s, near.ident, "the nearest airport on top");
  assert.ok(has(log, near.freqs[0].mhz.toFixed(3)), "its first frequency");
  assert.ok(log.some((e) => e.s.startsWith(`RWY ${near.runways[0].id}`)), "its runway");
  press(s, "mfd_fms_inner", FLIGHT);
  log = texts(s, FLIGHT).filter(inPanel);
  assert.equal(log.find((e) => e.s === near.freqs[0].mhz.toFixed(3)).color, C.black, "the cursor on the first frequency");
  turn(s, "mfd_fms_inner", 2, FLIGHT); press(s, "mfd_ent", FLIGHT);
  assert.equal(Math.round(s.out.av.radio.com1.stby * 1000), Math.round(near.freqs[2].mhz * 1000), "ENT loads it into COM standby");
  // the other nearest pages: VOR with its frequency
  press(s, "mfd_fms_inner", FLIGHT); turn(s, "mfd_fms_inner", 2, FLIGHT);
  assert.equal(s.out.av.mfd.page.id, "nrst_vor");
  log = texts(s, FLIGHT).filter(inPanel);
  const vor = s.out.av.mfd.page.nrst.list[0];
  assert.ok(has(log, `${vor.ident}  ${vor.type}`) && has(log, vor.mhz.toFixed(2)), "nearest VOR");
});

test("WPT airport information: runways, frequencies, elevation; the identifier typed with the knobs", () => {
  const s = powered(FLIGHT);
  turn(s, "mfd_fms_outer", 1, FLIGHT);
  let log = texts(s, FLIGHT).filter(inPanel);
  const I = s.out.av.mfd.page.info, a = W.airports.find((x) => x.ident === I.ident);
  assert.ok(has(log, a.ident) && has(log, a.name_en) && has(log, `${a.elev_ft}FT`));
  assert.ok(has(log, `${a.runways[0].len_ft}X${a.runways[0].wid_ft}FT ${a.runways[0].surface}`));
  for (const f of a.freqs) assert.ok(has(log, f.mhz.toFixed(3)), f.type);
  for (const ap of I.approaches) assert.ok(has(log, ap), ap);
  press(s, "mfd_fms_inner", FLIGHT);
  s.turn("mfd_fms_inner", 1); run(s, 0.1, FLIGHT);
  const cur = s.out.av.mfd.page.info.cursor;
  assert.ok(cur.text, "editing");
  assert.ok(has(texts(s, FLIGHT).filter(inPanel), cur.text, (e) => e.color === C.black), "the typed identifier under the cursor");
});

test("AUX pages: trip planning, utility (timers and trip), GPS status", () => {
  const s = powered(FLIGHT);
  turn(s, "mfd_fms_outer", 2, FLIGHT);
  let log = texts(s, FLIGHT);
  assert.ok(has(log, "PAGE MODE") && has(log, "AUTOMATIC") && has(log, "FROM") && has(log, "P.POS") && has(log, "ENDURANCE"));
  turn(s, "mfd_fms_inner", 1, FLIGHT);
  log = texts(s, FLIGHT);
  assert.ok(has(log, "FLIGHT TIMER") && has(log, "ODOMETER") && has(log, "RESET TRIP?"));
  press(s, "mfd_fms_inner", FLIGHT);
  assert.equal(texts(s, FLIGHT).find((e) => e.s === "RESET TRIP?").color, C.black, "the cursor on RESET TRIP");
  press(s, "mfd_fms_inner", FLIGHT);
  turn(s, "mfd_fms_inner", 1, FLIGHT);
  log = texts(s, FLIGHT);
  assert.ok(has(log, "3D NAV") && has(log, s.out.av.mfd.page.gps.pos));
});

test("FPL shows the legs: a direct-to row, then a plan built with the FPL cursor (DTK, DIS, the active leg magenta)", () => {
  const s = powered(FLIGHT);
  press(s, "mfd_direct_to", FLIGHT);
  assert.equal(s.out.av.mfd.window.kind, "dto");
  assert.ok(has(texts(s, FLIGHT), "DIRECT TO"), "the direct-to window");
  typeMfd(s, "XDR", FLIGHT); press(s, "mfd_ent", FLIGHT); press(s, "mfd_ent", FLIGHT);
  assert.equal(s.out.av.nav.gps.active, "XDR");
  press(s, "mfd_fpl", FLIGHT);
  let log = texts(s, FLIGHT).filter(inPanel);
  assert.ok(has(log, "XDR", (e) => e.color === C.magenta), "D-> XDR in magenta");
  assert.ok(has(log, `${String(Math.round(s.out.av.nav.gps.dtk)).padStart(3, "0")}°`), "its DTK");
  // a plan: XSDR then XNKL, inserted with the small knob and ENT
  press(s, "mfd_fms_inner", FLIGHT);
  for (const id of ["XSDR", "XNKL"]) { turn(s, "mfd_fms_inner", 1, FLIGHT); typeMfd(s, id, FLIGHT); press(s, "mfd_ent", FLIGHT); press(s, "mfd_ent", FLIGHT); }
  const legs = s.out.av.mfd.fpl.legs;
  assert.deepEqual(legs.map((L) => L.ident), ["XSDR", "XNKL"]);
  log = texts(s, FLIGHT).filter(inPanel);
  assert.ok(has(log, "XSDR") && has(log, "XNKL"), "both legs");
  assert.ok(has(log, `${String(Math.round(legs[1].dtk) % 360).padStart(3, "0")}°`) && has(log, legs[1].dis_nm.toFixed(1)), "the second leg's DTK and DIS");
  assert.ok(has(log, "XSDR / XNKL"), "the plan's name");
  // CLR on a leg: the confirmation
  turn(s, "mfd_fms_outer", -9, FLIGHT); press(s, "mfd_clr", FLIGHT);
  assert.ok(s.out.av.mfd.confirm);
  log = texts(s, FLIGHT);
  assert.ok(has(log, s.out.av.mfd.confirm.prompt) && has(log, "OK") && has(log, "CANCEL"));
  press(s, "mfd_clr", FLIGHT);
  // the map draws the plan
  press(s, "mfd_fms_inner", FLIGHT);
  press(s, "mfd_fpl", FLIGHT);
  assert.equal(s.out.av.mfd.page.id, "nav_map");
});

test("PROC window and the map setup menu on the MFD; a notice for an unknown identifier", () => {
  const s = powered(FLIGHT);
  press(s, "mfd_proc", FLIGHT);
  let log = texts(s, FLIGHT);
  assert.ok(has(log, "PROCEDURES") && has(log, "SELECT APPROACH"));
  press(s, "mfd_ent", FLIGHT);
  log = texts(s, FLIGHT);
  for (const a of s.out.av.mfd.window.list) assert.ok(has(log, a), `airport ${a}`);
  press(s, "mfd_clr", FLIGHT); press(s, "mfd_clr", FLIGHT);
  assert.equal(s.out.av.mfd.window, null);
  press(s, "mfd_menu", FLIGHT);
  log = texts(s, FLIGHT);
  assert.ok(has(log, "PAGE MENU") && has(log, "Map Setup"));
  press(s, "mfd_ent", FLIGHT);
  log = texts(s, FLIGHT);
  const items = s.out.av.mfd.menu.items;
  assert.ok(items.some((i) => i.label === "Topo data"));
  const row = (label) => log.find((e) => e.s === label);
  assert.ok(log.some((e) => e.s === "ON" && Math.abs(e.y - row("Orientation: Heading up").y) < 1), "the orientation in use: ON");
  assert.ok(log.some((e) => e.s === "ON" && Math.abs(e.y - row("Topo data").y) < 1), "TOPO on");
  press(s, "mfd_clr", FLIGHT); press(s, "mfd_clr", FLIGHT);
  // WPT: an identifier that is not in the database
  turn(s, "mfd_fms_outer", 1, FLIGHT); press(s, "mfd_fms_inner", FLIGHT);
  typeMfd(s, "QQQ", FLIGHT); press(s, "mfd_ent", FLIGHT);
  assert.equal(s.out.av.mfd.notice && s.out.av.mfd.notice.code, "wpt_not_found");
  assert.ok(has(texts(s, FLIGHT), "QQQ NOT FOUND", (e) => e.color === C.amber));
});

// ---------------------------------------------------------------------------------------------------- engine strip
test("LEAN shows each cylinder's EGT and CHT; CYL SLCT boxes the chosen cylinder; ASSIST adds DPEAK; SYSTEM the numbers", () => {
  const s = flying();
  let log = texts(s, FLIGHT).filter(inStrip);
  const E0 = s.out.av.mfd.engine;
  assert.ok(isFinite(E0.hotEgt), "the hottest cylinder is known");
  assert.ok(has(log, String(E0.hotEgt + 1), (e) => e.color === C.black), "ENGINE: the hottest cylinder's number in the EGT pointer");
  key(s, "ENGINE", FLIGHT); key(s, "LEAN", FLIGHT);
  const E = s.out.av.mfd.engine;
  assert.equal(E.page, "LEAN");
  log = texts(s, FLIGHT).filter(inStrip);
  assert.ok(has(log, "EGT °F") && has(log, "CHT °F"));
  for (let i = 0; i < P.v("av.eis_cylinders"); i++) assert.ok(has(log, String(i + 1)), `cylinder ${i + 1}`);
  assert.ok(has(log, String(Math.round(E.egt_cyl[E.cylShown]))), "the EGT of the cylinder shown");
  assert.ok(has(log, String(Math.round(E.cht_cyl[E.cylShown]))), "its CHT");
  assert.ok(has(log, String(E.cylShown + 1), (e) => e.color === C.cyan), "the cylinder shown in cyan");
  assert.ok(!has(log, "DPEAK °F"));
  key(s, "CYL SLCT", FLIGHT);
  const c = s.out.av.mfd.engine.cylSel;
  assert.ok(Number.isInteger(c));
  log = texts(s, FLIGHT).filter(inStrip);
  assert.ok(has(log, String(c + 1), (e) => e.color === C.cyan), "the chosen cylinder");
  assert.ok(has(log, String(Math.round(s.out.av.mfd.engine.egt_cyl[c]))), "its EGT");
  key(s, "ASSIST", FLIGHT);
  assert.ok(s.out.av.mfd.engine.assist.on);
  assert.ok(has(texts(s, FLIGHT).filter(inStrip), "DPEAK °F"));
  key(s, "SYSTEM", FLIGHT);
  log = texts(s, FLIGHT).filter(inStrip);
  const E2 = s.out.av.mfd.engine;
  // (the labels are on the page's static layer; the numbers are drawn each time)
  assert.ok(has(log, E2.galRem.toFixed(1)) && has(log, E2.galUsed.toFixed(1)), "GAL REM and GAL USED");
  assert.ok(has(log, s.out.eng.oilP.toFixed(0)) && has(log, s.out.eng.ff_gph.toFixed(1)), "oil pressure and fuel flow numbers");
  key(s, "GAL REM", FLIGHT);
  assert.equal(texts(s, FLIGHT).filter(inStrip).find((e) => e.s === s.out.av.mfd.engine.galRem.toFixed(1)).color, C.black, "GAL REM in the cyan box while its keys show");
});

test("the MFD redraw signature: parked and unchanged, no redraw; a page change redraws", () => {
  const s = powered();
  const v = viewOf(s);
  const d = createDisplays({ P, variant: "2017-2022", world: W, canvas: fakeCanvas });
  assert.equal(d.tick(1000, v).mfd || d.tick(1000.1, v).mfd, true);
  assert.equal(d.tick(1500, viewOf(s)).mfd, false, "nothing changed");
  turn(s, "mfd_fms_outer", 1);
  const t = [d.tick(2000, viewOf(s)), d.tick(2050, viewOf(s))];
  assert.ok(t.some((x) => x.mfd), "the page changed");
  assert.ok(MFD_BODY.w > 700);
});
