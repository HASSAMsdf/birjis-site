// node --test tests/sim/ : step B3, the PFD draws the avionics state (docs/flight-contract.md, Phase 3b, "B3: what the
// PFD draws"). site/v2/flight/displays.js runs here on recording fake canvases (createDisplays({ canvas })): every
// fillText is kept with its place and colour, so the tests press the real keys of sim/systems.js + sim/avionics.js and
// read the Latin words the PFD and the MFD draw (softkey labels, windows, transponder box, HSI source, AFCS box).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { createDisplays } from "../../site/v2/flight/displays.js";
import { C, SOFT, softkeyStyle } from "../../site/v2/flight/draw2d.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const CT = J("data/cockpit-controls.json");
const AV = J("data/avionics.json");
const W = J("data/world.json");
const HOME_APT = W.airports[0], HOME = HOME_APT.parking[0];
const PARKED = { tas_ms: 0, rho: 1.204, oat_c: 14, onGround: true, alt_ft: HOME_APT.elev_ft, hdg_deg: HOME.hdg, vs_fpm: 0, pitch_deg: 0, roll_deg: 0, x_m: HOME.pos[0], z_m: HOME.pos[1] };
const FLIGHT = { tas_ms: 110 * 0.514444, rho: 1.12, oat_c: 10, onGround: false, alt_ft: 3000, hdg_deg: 270, trk_deg: 270, gs_kt: 110, vs_fpm: 0, pitch_deg: 2, roll_deg: 0, x_m: 15000, z_m: 0 };

// ---------------------------------------------------------------------------------------------------- fake canvas
// a 2D context that keeps what is written (fillText: the string, where, its colour) and ignores the rest
function fakeCanvas(w, h) {
  const log = [];
  const t = {
    fillStyle: "#000", strokeStyle: "#000", font: "", log,
    measureText(s) { const m = /(\d+)px/.exec(this.font || ""); return { width: String(s).length * (m ? Number(m[1]) : 10) * 0.6 }; },
    createLinearGradient: () => ({ addColorStop() {} }),
    fillText(s, x, y) { log.push({ s: String(s), x, y, color: this.fillStyle, align: this.textAlign }); },
  };
  const ctx = new Proxy(t, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return { width: w, height: h, getContext: () => ctx, log };
}

// ---------------------------------------------------------------------------------------------------- the aircraft
const make = (o = {}) => createSystems(P, { controls: CT, variant: "2017-2022", seed: 1, start: "cold", avionics: AV, world: W, ...o });
function run(sys, s, env = PARKED, dt = 1 / 60) { for (let i = 0; i < Math.round(s / dt); i++) sys.step(dt, env); return sys.out; }
const press = (s, id) => { s.press(id); s.release(id); };
// powered and started: both displays past their boot, the MFD past its power-up page (ENT)
function powered(env = PARKED, o = {}) {
  const s = make({ env, ...o });
  for (const id of ["master_bat", "master_alt", "avn_bus1", "avn_bus2"]) s.set(id, "ON");
  run(s, P.v("av.gdu_boot_s") + 1, env);
  press(s, "mfd_ent"); run(s, 0.3, env);
  return s;
}
// the view of site/v2/flight/main.js (the parts the displays read)
function viewOf(s, env = PARKED) {
  const o = s.out, pw = o.pwr || {};
  const tas = (env.tas_ms || 0) / 0.514444;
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
// draw one display now and return what it wrote; now picks the blink phase (0 = lit)
function texts(s, name = "pfd", env = PARKED, now = 0, view = null) {
  D[name].log.length = 0;
  D.draw(name, view || viewOf(s, env), now);
  return D[name].log.slice();
}
const has = (log, str, where = () => true) => log.some((e) => e.s === str && where(e));
const strip = (e) => e.y > SOFT.y && e.y < 768;
const keyAt = (log, i) => log.filter((e) => strip(e) && e.x > i * SOFT.w && e.x < (i + 1) * SOFT.w);
const labels = (s, u = "pfd") => s.out.av[u].softkeys.map((k) => k.label);
function pressLabel(s, label, u = "pfd", env = PARKED) {
  const i = labels(s, u).indexOf(label);
  assert.ok(i >= 0, `${u}: no softkey ${label} in [${labels(s, u).join("|")}]`);
  press(s, u === "pfd" ? `softkey_${i + 1}` : `mfd_softkey_${i + 1}`);
  run(s, 0.1, env);
}
const back = (s) => { while (s.out.av.pfd.level !== "top") pressLabel(s, "BACK"); };

// ---------------------------------------------------------------------------------------------------- softkeys
test("softkey strips: the 12 labels of av.out under each screen; blank keys draw nothing, disabled grey, on inverted", () => {
  const s = powered();
  const keys = s.out.av.pfd.softkeys, log = texts(s, "pfd");
  keys.forEach((k, i) => {
    const at = keyAt(log, i);
    if (!k.label) { assert.equal(at.length, 0, `key ${i + 1} is blank: nothing drawn`); return; }
    assert.equal(at.length, 1, `key ${i + 1}: one label`);
    assert.equal(at[0].s, k.label);
    if (!k.enabled) assert.equal(at[0].color, C.dim, `${k.label} disabled: grey`);
  });
  for (const l of ["INSET", "PFD", "CDI", "DME", "XPDR", "IDENT", "TMR/REF", "NRST"]) assert.ok(has(log, l, strip), l);
  assert.equal(keyAt(log, labels(s).indexOf("OBS"))[0].color, C.dim, "OBS without a leg: disabled, grey");
  // MFD: its own strip (ENGINE, MAP, DCLTR; CHKLIST disabled until Phase 6)
  const m = texts(s, "mfd"), mk = s.out.av.mfd.softkeys;
  mk.forEach((k, i) => { const at = keyAt(m, i); assert.equal(at.length, k.label ? 1 : 0, `MFD key ${i + 1}`); if (k.label) assert.equal(at[0].s, k.label); });
  assert.ok(has(m, "ENGINE", strip) && has(m, "MAP", strip) && has(m, "CHKLIST", (e) => strip(e) && e.color === C.dim));
  // a key that is on: inverted (grey box, black label)
  pressLabel(s, "PFD");
  const st = softkeyStyle({ label: "DFLTS", on: true, enabled: true }, 0);
  assert.deepEqual([st.bg, st.fg], [C.grey, C.black]);
});

test("the ALERTS key blinks in its level's colour while an alert waits; acknowledged it reads ALERTS", () => {
  const s = powered();
  assert.equal(s.out.av.pfd.alerts.softkeyLabel, "WARNING", "engine off: OIL PRESSURE is a warning");
  const i = labels(s).indexOf("WARNING");
  const lit = keyAt(texts(s, "pfd", PARKED, 0), i)[0], dark = keyAt(texts(s, "pfd", PARKED, 500), i)[0];
  assert.equal(lit.color, C.white, "lit: white on red");
  assert.equal(dark.color, C.red, "dark half: red label");
  // each press acknowledges the highest level waiting (sim/avionics.js doAlerts); then ALERTS opens the window
  pressLabel(s, "WARNING");
  assert.equal(labels(s)[i], "CAUTION", "the warning acknowledged, the caution waits");
  assert.equal(keyAt(texts(s, "pfd", PARKED, 500), i)[0].color, C.yellow, "CAUTION blinks yellow");
  pressLabel(s, "CAUTION");
  assert.equal(labels(s)[i], "ALERTS");
  const quiet = keyAt(texts(s, "pfd", PARKED, 500), i)[0];
  assert.equal(quiet.color, C.white, "ALERTS: a plain key");
  pressLabel(s, "ALERTS");
  assert.equal(s.out.av.pfd.window.kind, "alerts");
  const log = texts(s), list = s.out.av.pfd.alerts.list;
  assert.ok(list.length > 0 && has(log, "ALERTS"), "alerts window");
  for (const a of list) assert.ok(has(log, a.text, (e) => e.color === (a.level === "warning" ? C.red : a.level === "caution" ? C.yellow : C.white)), `${a.text} in its level's colour`);
});

// ---------------------------------------------------------------------------------------------------- top bar
test("top bar: NAV and COM pairs from av.out.radio, the cyan box on the tuned radio, the mic's COM in green", () => {
  const s = powered();
  const R = s.out.av.radio, log = texts(s);
  for (const k of ["nav1", "nav2"]) { assert.ok(has(log, R[k].active.toFixed(2)), `${k} active`); assert.ok(has(log, R[k].stby.toFixed(2)), `${k} stby`); }
  for (const k of ["com1", "com2"]) { assert.ok(has(log, R[k].active.toFixed(3)), `${k} active`); assert.ok(has(log, R[k].stby.toFixed(3)), `${k} stby`); }
  assert.ok(has(log, R.com1.active.toFixed(3), (e) => e.color === C.green), "COM1 (mic) active in green");
  assert.ok(has(log, "COM1", (e) => e.color === C.green) && has(log, "COM2", (e) => e.color === C.white));
  if (R.nav1.ident) assert.ok(has(log, R.nav1.ident), "NAV1 ident");
  // no leg: GS and TRK in the middle
  assert.ok(has(log, "GS") && has(log, "TRK") && !has(log, "DIS"));
});

test("top bar: a direct-to shows the leg, DIS and DTK in magenta", () => {
  const s = powered(FLIGHT);
  press(s, "direct_to"); run(s, 0.1, FLIGHT);
  for (const ch of "XDR") { s.turn("fms_inner", "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".indexOf(ch) + 1); if (ch !== "R") s.turn("fms_outer", 1); }
  press(s, "ent"); run(s, 0.1, FLIGHT); press(s, "ent"); run(s, 0.5, FLIGHT);
  const g = s.out.av.nav.gps;
  assert.equal(g.active, "XDR", "direct-to XDR active");
  assert.ok(Array.isArray(g.active_pos) && Array.isArray(g.from_pos), "the leg's ends for the maps");
  const log = texts(s, "pfd", FLIGHT);
  assert.ok(has(log, "XDR", (e) => e.y < 58 && e.color === C.magenta), "the active waypoint in the top bar");
  assert.ok(has(log, "DIS") && has(log, "DTK") && log.some((e) => e.y < 58 && /NM$/.test(e.s) && e.color === C.magenta));
});

// ---------------------------------------------------------------------------------------------------- the time
test("the time on the PFD's lower edge (IM 172S NAV III p. 7-62): the simulator's clock, one redraw a second, the clock of the MFD's DEPARTURE TIME", () => {
  const s = powered({ ...PARKED, t: 3599 });
  const at = (log) => log.filter((e) => e.y > 700 && e.y < 736 && e.x > 893).map((e) => e.s);
  assert.deepEqual(at(texts(s, "pfd")), ["TIME", "00:59:59"]);
  const sig = () => D.signature ? D.signature("pfd", viewOf(s)) : JSON.stringify(s.out.av.pfd);
  s.step(1 / 60, { ...PARKED, t: 3599.2 }); const a = sig(); s.step(1 / 60, { ...PARKED, t: 3599.9 }); assert.equal(sig(), a, "within the second the picture does not change");
  s.step(1 / 60, { ...PARKED, t: 3600.1 }); assert.notEqual(sig(), a);
  assert.deepEqual(at(texts(s, "pfd")), ["TIME", "01:00:00"]);
  // the same clock stamps the departure time (sim/avionics.js, the utility page)
  s.step(1 / 60, { ...PARKED, t: 3725.5 }); s.step(1 / 60, { ...FLIGHT, t: 3725.6 });
  assert.deepEqual(at(texts(s, "pfd", FLIGHT)), ["TIME", "01:02:05"]);
  // it leaves the screen in an unusual attitude, with the OAT and the transponder (CRG p110)
  for (let i = 0; i < 30; i++) s.step(1 / 60, { ...FLIGHT, roll_deg: 80, t: 3726 });
  assert.deepEqual(at(texts(s, "pfd", { ...FLIGHT, roll_deg: 80 })), []);
});

// ---------------------------------------------------------------------------------------------------- transponder
test("XPDR > CODE: the typed digits show in the transponder box, then the new code", () => {
  const s = powered();
  const box = (log) => log.filter((e) => e.y > 700 && e.y < 736 && e.x > 712 && e.x < 893);   // left of the time (Figure 7-2 has the two side by side)
  assert.ok(has(box(texts(s)), "1200") && has(box(texts(s)), "GND"), "XPDR box: code and mode");
  pressLabel(s, "XPDR"); pressLabel(s, "CODE");
  pressLabel(s, "4"); pressLabel(s, "5");
  let b = box(texts(s)).map((e) => e.s);
  assert.deepEqual(b.slice(1, 5), ["4", "5", "-", "-"], `typed so far: ${b.join(" ")}`);
  pressLabel(s, "2"); pressLabel(s, "1");
  b = box(texts(s)).map((e) => e.s);
  assert.equal(s.out.av.xpdr.code, "4521");
  assert.ok(b.includes("4521"), `new code shown: ${b.join(" ")}`);
});

test("XPDR > CODE with the FMS knobs: four cyan digits, the pair under the knob changes", () => {
  const s = powered();
  const box = (log) => log.filter((e) => e.y > 700 && e.y < 736 && e.x > 712 && e.x < 893);   // left of the time (Figure 7-2 has the two side by side)
  pressLabel(s, "XPDR"); pressLabel(s, "CODE");
  s.turn("fms_inner", 1); run(s, 0.1);
  assert.equal(s.out.av.xpdr.entryPair, 0);
  let b = box(texts(s));
  assert.deepEqual(b.slice(1, 5).map((e) => e.s), s.out.av.xpdr.entry.split(""), `pair entry: ${b.map((e) => e.s).join(" ")}`);
  assert.ok(b.slice(1, 5).every((e) => e.color === C.cyan), "the entry digits are cyan");
  assert.notEqual(s.out.av.xpdr.entry, "1200", "the inner knob changed the first pair");
  s.turn("fms_outer", 1); run(s, 0.1);
  assert.equal(s.out.av.xpdr.entryPair, 1);
  press(s, "ent"); run(s, 0.1);
  b = box(texts(s));
  assert.ok(b.some((e) => e.s === s.out.av.xpdr.code), `committed: ${b.map((e) => e.s).join(" ")}`);
});

// ---------------------------------------------------------------------------------------------------- windows
test("TMR/REF opens the timer and references window; NRST the nearest airports", () => {
  const s = powered();
  pressLabel(s, "TMR/REF");
  let log = texts(s);
  assert.equal(s.out.av.pfd.window.kind, "tmr");
  for (const w of ["TIMER/REFERENCES", "TIMER", "GLIDE", "Vr", "Vx", "Vy", "MINIMUMS", "START?"]) assert.ok(has(log, w), w);
  // the FMS cursor: cyan box with black text on the field under it
  assert.ok(log.some((e) => e.color === C.black && e.x > 760 && e.y > 512 && e.y < 700), "a field under the cursor");
  pressLabel(s, "NRST");
  log = texts(s);
  assert.equal(s.out.av.pfd.window.kind, "nrst");
  assert.ok(has(log, "NEAREST AIRPORTS") && has(log, HOME_APT.ident), "nearest airports with the home field");
});

test("menus and confirmations draw over the window: PFD MENU with its options", () => {
  const s = powered();
  press(s, "menu"); run(s, 0.1);
  const m = s.out.av.pfd.menu, log = texts(s);
  assert.ok(m, "a PFD menu");
  assert.ok(has(log, "PAGE MENU"));
  for (const it of m.items || []) assert.ok(has(log, it.label), it.label);
});

// ---------------------------------------------------------------------------------------------------- HSI
test("CDI cycles GPS → NAV1 → NAV2 → GPS; the HSI label follows (GPS magenta, VOR/LOC green)", () => {
  const s = powered();
  const hsiLabel = (log) => log.find((e) => e.y > 494 && e.y < 734 && e.x > 392 && e.x < 632 && /^(GPS|VOR\d|LOC\d)$/.test(e.s));
  const seen = [];
  for (let i = 0; i < 4; i++) {
    const c = s.out.av.pfd.cdi, l = hsiLabel(texts(s));
    assert.ok(l, `HSI source label drawn (${c.source})`);
    assert.equal(l.s, c.label);
    assert.equal(l.color, c.source === "GPS" ? C.magenta : C.green, `${c.label} colour`);
    seen.push(c.source);
    pressLabel(s, "CDI");
  }
  assert.deepEqual(seen, ["GPS", "NAV1", "NAV2", "GPS"]);
});

test("BRG1 on NAV1: the bearing window shows the station; HSI ARC format; DME window", () => {
  const s = powered(FLIGHT);
  pressLabel(s, "PFD", "pfd", FLIGHT);
  pressLabel(s, "BRG1", "pfd", FLIGHT);
  const b = s.out.av.pfd.brg1;
  assert.equal(b.src, "nav1");
  let log = texts(s, "pfd", FLIGHT);
  assert.ok(has(log, "BRG1") && has(log, "NAV1", (e) => e.color === C.cyan), "BRG1 window with its source");
  if (b.ident) assert.ok(has(log, b.ident, (e) => e.color === C.cyan), "the station's ident");
  pressLabel(s, "HSI FRMT", "pfd", FLIGHT);
  pressLabel(s, "ARC HSI", "pfd", FLIGHT);
  assert.equal(String(s.out.av.pfd.hsi).toUpperCase(), "ARC");
  log = texts(s, "pfd", FLIGHT);
  assert.ok(has(log, "W") || has(log, "27") || has(log, "24"), "the arc's compass labels around 270");
  back(s);
  pressLabel(s, "DME", "pfd", FLIGHT);
  assert.ok(has(texts(s, "pfd", FLIGHT), "DME"), "DME window");
});

// ---------------------------------------------------------------------------------------------------- AFCS
test("AFCS box: FD shows the active modes in green with the armed ones, AP in green, ALT with its reference", () => {
  const s = powered(FLIGHT);
  for (let i = 0; i < 120 && s.out.av.ap.pft !== "pass"; i++) run(s, 0.5, FLIGHT);   // the AFCS preflight test first
  assert.equal(s.out.av.ap.pft, "pass");
  press(s, "afcs_fd"); run(s, 0.3, FLIGHT);
  let log = texts(s, "pfd", FLIGHT, 0);
  const f = s.out.av.pfd.afcs;
  assert.ok(has(log, f.lat_active, (e) => e.color === C.green), `lateral ${f.lat_active}`);
  assert.ok(has(log, f.vert_active, (e) => e.color === C.green), `vertical ${f.vert_active}`);
  if (f.vert_armed) assert.ok(has(log, f.vert_armed, (e) => e.color === C.white), `armed ${f.vert_armed} in white`);
  assert.ok(s.out.av.pfd.fd.shown, "the flight director's bars are drawn");
  press(s, "afcs_ap"); run(s, 0.3, FLIGHT);
  log = texts(s, "pfd", FLIGHT, 0);
  assert.ok(has(log, "AP", (e) => e.color === C.green && e.y < 100), "AP");
  press(s, "afcs_alt"); run(s, 0.3, FLIGHT);
  log = texts(s, "pfd", FLIGHT, 0);
  assert.equal(s.out.av.pfd.afcs.vert_active, "ALT");
  assert.ok(has(log, "ALT", (e) => e.y < 100) && log.some((e) => e.y < 100 && /FT$/.test(e.s)), "ALT with its reference");
});

// ---------------------------------------------------------------------------------------------------- inset map
test("INSET: the map draws the world around the aircraft; NO GPS POSITION without the GPS", () => {
  const s = powered();
  pressLabel(s, "INSET");
  assert.ok(s.out.av.pfd.inset.shown);
  const log = texts(s).filter((e) => e.x < 260 && e.y > 512 && e.y < 700);
  assert.ok(has(log, HOME_APT.ident), "the home airport on the inset");
  assert.ok(log.some((e) => /NM$/.test(e.s)), "its range");
  // the GPS's three breakers out: no position, the message instead of the map (CRG p109)
  for (const id of ["cb_ess_nav1_eng", "cb_avn1_nav1_eng", "cb_avn2_nav2"]) s.set(id, "OUT");
  run(s, 0.5);
  assert.equal(s.out.av.pfd.inset.gpsPos, false);
  const l2 = texts(s).filter((e) => e.x < 260 && e.y > 512 && e.y < 700);
  assert.ok(has(l2, "NO GPS POSITION") && !has(l2, HOME_APT.ident), "NO GPS POSITION, no map");
});

// ---------------------------------------------------------------------------------------------------- phases and fallback
test("a unit that boots shows the start screen; without view.av the PFD keeps its old fields", () => {
  const s = make();
  for (const id of ["master_bat", "master_alt", "avn_bus1", "avn_bus2"]) s.set(id, "ON");
  run(s, 0.5);
  assert.equal(s.out.av.pfd.phase, "boot");
  assert.ok(has(texts(s), "INITIALIZING"));
  // the old view (no av): frequencies and the course pointer's box from view.radio / view.nav
  const v = { power: { pfd: true, mfd: true }, air: { hdg_deg: 90 }, nav: { crs_deg: 123, baro_inhg: 29.92 }, ap: {}, radio: { com_active: 118.3, com_stby: 121.9, nav_active: 110.5, nav_stby: 113.9 } };
  const log = texts(null, "pfd", PARKED, 0, v);
  for (const w of ["118.300", "121.900", "110.50", "113.90", "123°", "29.92IN"]) assert.ok(has(log, w), w);
});
