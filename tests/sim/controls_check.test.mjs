// node --test tests/sim/ : step B6 (decision ق69), every cockpit control operated through sim/systems.js and judged against
// its function by tools/flight/controls_check.mjs (the same judge as the browser test, tools/flight/controls_expect.mjs).
// Fails when a row is not ok in the cockpit or in the air, when docs/controls-check.json is stale, and when the judge
// would pass a control that does nothing (it must not be a rubber stamp).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createSystems } from "../../sim/systems.js";
import { loadCtx, checkAll, render, OUT_FILE } from "../../tools/flight/controls_check.mjs";
import { snap, judge } from "../../tools/flight/controls_expect.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const ctx = loadCtx();
const pressed = new Set();   // "unit:level:key" of every softkey press of the check
const res = checkAll(ctx, null, pressed);

test("every one of the controls is checked, in both states, in its variants", () => {
  assert.equal(Object.keys(res).length, ctx.rows.length);
  for (const row of ctx.rows) {
    const r = res[row.id];
    assert.ok(r, row.id);
    assert.deepEqual(r.variants, row.variant ? [row.variant] : ["2017-2022", "2023+"], row.id);
    assert.equal(r.operable, row.type !== "display", row.id);
    if (row.type === "display") assert.ok(r.why, `${row.id}: a display row says why it is not operated`);
  }
});

test("every control does its job on the ground (power on, engine running) and in the air", () => {
  const bad = Object.entries(res).filter(([, r]) => !r.cockpit.ok || !r.air.ok).map(([id, r]) => `${id}: ${r.cockpit.ok ? "" : `cockpit ${r.cockpit.how}`} ${r.air.ok ? "" : `air ${r.air.how}`}`);
  assert.deepEqual(bad, []);
});

test("docs/controls-check.json is up to date (node tools/flight/controls_check.mjs)", () => {
  assert.equal(fs.readFileSync(ROOT + OUT_FILE, "utf8"), render(res));
});

test("the judge fails a control that does nothing or the wrong thing", () => {
  const env = ctx.ENVS.air;
  const s = createSystems(ctx.P, { controls: ctx.C, variant: "2023+", seed: 1, start: "air", env, avionics: ctx.AV, world: ctx.W });
  for (let i = 0; i < 30; i++) s.step(1 / 60, env);
  const row = (id) => ctx.rows.find((r) => r.id === id);
  const A = snap(s, env);
  const fake = (mut) => { const B = JSON.parse(JSON.stringify(A)); mut(B); return B; };
  // the throttle pushed in but the rpm does not move
  assert.equal(judge(row("throttle"), A, fake((B) => { B.sw["eng.throttle"] += 0.1; }), ctx).ok, false);
  // a breaker pulled but its load still fed
  assert.equal(judge(row("cb_ess_comm1"), A, fake((B) => { B.sw["cb.ess_comm1"] = "OUT"; }), ctx).ok, false);
  // the COM outer knob turned but the standby frequency stays
  assert.equal(judge(row("com_outer"), A, fake((B) => { B.sw["radio.com_outer"] = (B.sw["radio.com_outer"] || 0) + 1; }), ctx).ok, false);
  // the talk switch held but nothing transmits
  assert.equal(judge(row("ptt"), A, fake((B) => { B.held["radio.ptt"] = true; B.sw["radio.ptt"] = (Number(B.sw["radio.ptt"]) || 0) + 1; }), ctx).ok, false);
  // the landing light switched on but not drawing current
  assert.equal(judge(row("land"), A, fake((B) => { B.sw["lights.land"] = "ON"; }), ctx).ok, false);
  // the HDG knob turned two clicks but the bug moved one
  assert.equal(judge(row("hdg"), A, fake((B) => { B.sw["ap.hdg_bug"] = (B.sw["ap.hdg_bug"] || 0) + 2; B.out.av.ap.hdg_bug = A.out.av.ap.hdg_bug + 1; }), ctx).ok, false);
});

// the review of step B6-B: rules that let a control pass while it did nothing, or judged the wrong thing
const STEP = 1 / 60;
const runFor = (s, sec, env) => { for (let i = 0; i < Math.round(sec / STEP); i++) s.step(STEP, env); };
const rowOf = (id) => ctx.rows.find((r) => r.id === id);
function sysIn(state, variant = "2023+", o = {}) {
  const env = o.env || ctx.ENVS[state];
  const s = createSystems(ctx.P, { controls: ctx.C, variant, seed: 1, start: state === "air" ? "air" : "running", env, avionics: ctx.AV, world: ctx.W, ...(o.fuel_gal ? { fuel_gal: o.fuel_gal } : {}) });
  runFor(s, 0.5, env);
  return { s, env };
}
const fakeOf = (A, mut) => { const B = JSON.parse(JSON.stringify(A)); mut(B); return B; };

test("review B6-B R1: a lean or rich mixture move must change the fuel flow that way", () => {
  for (const state of ["cockpit", "air"]) {
    const { s, env } = sysIn(state);
    const A = snap(s, env);
    s.turn("mixture", -10); runFor(s, 1.5, env);
    const B = snap(s, env);
    assert.equal(judge(rowOf("mixture"), A, B, ctx).ok, true, `${state}: the real lean move`);
    assert.equal(judge(rowOf("mixture"), A, B, ctx).effect, true);
    // the lever moved lean, the fuel flow stayed (a mixture that works only at cut-off)
    assert.equal(judge(rowOf("mixture"), A, fakeOf(A, (X) => { X.sw["eng.mixture"] = B.sw["eng.mixture"]; }), ctx).ok, false, `${state}: lean without a fuel-flow change`);
    // the lever moved rich, the fuel flow went down
    assert.equal(judge(rowOf("mixture"), B, fakeOf(B, (X) => { X.sw["eng.mixture"] = A.sw["eng.mixture"]; X.out.eng.ff_gph = B.out.eng.ff_gph - 0.5; }), ctx).ok, false, `${state}: rich with less fuel`);
  }
  // full rich already: a push further does not move the lever, and nothing changes
  const { s, env } = sysIn("cockpit");
  const A = snap(s, env);
  s.turn("mixture", 5); runFor(s, 0.5, env);
  const r = judge(rowOf("mixture"), A, snap(s, env), ctx);
  assert.deepEqual([r.ok, r.effect], [true, false], r.how);
});

test("review B6-B R2: the MFD page keys are judged by their own field of out.av.mfd.page", async () => {
  const { maker, mfdPages } = await import("../../tools/flight/controls_check.mjs");
  const mk = maker(ctx), pages = mfdPages(mk);
  const at = (lvl) => { const [g, p] = pages.get(lvl); const s = mk("cockpit", "2023+"); if (g) s.turn("mfd_fms_outer", g); if (p) s.turn("mfd_fms_inner", p); runFor(s, 0.2, ctx.ENVS.cockpit); return s; };
  const env = ctx.ENVS.cockpit;
  const press = (s, i) => { const A = snap(s, env); s.press(`mfd_softkey_${i}`); s.release(`mfd_softkey_${i}`); runFor(s, 0.1, env); return [A, snap(s, env)]; };
  const sk = (i) => rowOf(`mfd_softkey_${i}`);
  {   // SYSTEM STATUS, LRU (key 8): the unit shown moves on; a LRU key that does nothing fails
    const s = at("SYSTEM_STATUS");
    const [A, B] = press(s, 8);
    assert.notEqual(B.out.av.mfd.page.status.lru, A.out.av.mfd.page.status.lru);
    assert.equal(judge(sk(8), A, B, ctx).ok, true);
    const dead = fakeOf(A, (X) => { X.sw["mfd.softkey_8"] = B.sw["mfd.softkey_8"]; });
    assert.equal(judge(sk(8), A, dead, ctx).ok, false, "LRU did nothing");
  }
  {   // TRAFFIC, OPERATE (key 5) after STANDBY (key 6)
    const s = at("TRAFFIC_PAGE");
    press(s, 6);
    const [A, B] = press(s, 5);
    const r = judge(sk(5), A, B, ctx);
    assert.deepEqual([r.ok, r.effect, B.out.av.mfd.page.traffic.tis], [true, true, "operate"], r.how);
    assert.equal(judge(sk(5), A, fakeOf(A, (X) => { X.sw["mfd.softkey_5"] = B.sw["mfd.softkey_5"]; }), ctx).ok, false, "OPERATE left TIS in standby");
  }
  {   // USER WPT: DELETE with no waypoint does nothing (as the unit); after NEW it asks to delete that one
    const s = at("USER_WPT");
    let [A, B] = press(s, 6);
    const r0 = judge(sk(6), A, B, ctx);
    assert.deepEqual([r0.ok, r0.effect], [true, false], r0.how);
    [A, B] = press(s, 5);
    assert.equal(judge(sk(5), A, B, ctx).effect, true, "NEW made a waypoint");
    [A, B] = press(s, 6);
    const r1 = judge(sk(6), A, B, ctx);
    assert.deepEqual([r1.ok, r1.effect], [true, true], r1.how);
    assert.equal(judge(sk(6), A, fakeOf(A, (X) => { X.sw["mfd.softkey_6"] = B.sw["mfd.softkey_6"]; }), ctx).ok, false, "DELETE asked nothing");
  }
});

test("review B6-B: every softkey with a label on every row of data/avionics.json is pressed by the check", () => {
  const missing = [];
  for (const u of ["pfd", "mfd"]) {
    for (const [lvl, keys] of Object.entries(ctx.AV.softkeys[u])) {
      if (!Array.isArray(keys)) continue;
      keys.forEach((k, i) => { if (k && k.label && k.action && !pressed.has(`${u}:${lvl}:${i + 1}`)) missing.push(`${u} ${lvl} ${i + 1} ${k.label}`); });
    }
  }
  assert.deepEqual(missing, []);
});

test("review B6-B: the flight plan keys behind the FPL key are judged by their question, editor or notice", async () => {
  const { storePlan } = await import("../../tools/flight/controls_check.mjs");
  const { s, env } = sysIn("cockpit");
  storePlan(s, ctx, env);
  s.press("mfd_fpl"); s.release("mfd_fpl"); s.turn("mfd_fms_inner", 1); runFor(s, 0.2, env);
  assert.equal(s.out.av.mfd.level, "FPL_CATALOG");
  const A = snap(s, env);
  s.press("mfd_softkey_3"); s.release("mfd_softkey_3"); runFor(s, 0.1, env);   // ACTIVE
  const B = snap(s, env);
  const r = judge(rowOf("mfd_softkey_3"), A, B, ctx);
  assert.deepEqual([r.ok, r.effect], [true, true], r.how);
  assert.equal(judge(rowOf("mfd_softkey_3"), A, fakeOf(A, (X) => { X.sw["mfd.softkey_3"] = B.sw["mfd.softkey_3"]; }), ctx).ok, false, "ACTIVE with a stored plan asked nothing");
  // IMPORT: the notice that there is no data card; without it the key did nothing
  assert.equal(judge(rowOf("mfd_softkey_8"), A, fakeOf(A, (X) => { X.sw["mfd.softkey_8"] = (Number(X.sw["mfd.softkey_8"]) || 0) + 1; }), ctx).ok, false, "IMPORT without a notice");
});

test("review B6-B R3: a short MFD CLR press clears what is open; only a press held av.clr_hold_s is judged as the default-page hold", () => {
  const row = rowOf("mfd_clr");
  const { s, env } = sysIn("cockpit");
  s.press("mfd_direct_to"); s.release("mfd_direct_to"); runFor(s, 0.2, env);
  const A = snap(s, env);
  s.press("mfd_clr"); runFor(s, 0.1, env);
  const B = snap(s, env);
  assert.equal(B.held["mfd.clr"], true, "still held at the second snap");
  const r = judge(row, A, B, ctx);
  assert.deepEqual([r.ok, r.effect], [true, true], r.how);
  assert.match(r.how, /window dto closed/);
  // the wrong effect: the window stays and a menu opens
  assert.equal(judge(row, A, fakeOf(B, (X) => { X.out.av.mfd.window = A.out.av.mfd.window; X.out.av.mfd.menu = { items: [] }; }), ctx).ok, false, "CLR opened a menu");
  // the window stays and nothing changes
  assert.equal(judge(row, A, fakeOf(A, (X) => { X.sw["mfd.clr"] = B.sw["mfd.clr"]; X.held["mfd.clr"] = true; }), ctx).ok, false, "CLR cleared nothing");
  // held long enough on another page: the default page; held long but still on the other page fails
  const t = sysIn("cockpit").s;
  t.turn("mfd_fms_outer", 1); runFor(t, 0.2, env);
  const A2 = snap(t, env);
  t.press("mfd_clr"); runFor(t, ctx.P.v("av.clr_hold_s") + 0.2, env);
  const B2 = snap(t, env);
  const r2 = judge(row, A2, B2, ctx);
  assert.deepEqual([r2.ok, r2.effect, B2.out.av.mfd.page.id], [true, true, ctx.AV.pages.mfd.default_page], r2.how);
  assert.equal(judge(row, A2, fakeOf(B2, (X) => { X.out.av.mfd.page = A2.out.av.mfd.page; }), ctx).ok, false, "held but the page stayed");
});

test("review B6-B R4: UP/DN in PIT or VS may leave the reference unchanged only at its limit", () => {
  const { s, env } = sysIn("air");
  s.press("afcs_fd"); s.release("afcs_fd"); runFor(s, 0.2, env);
  const up = rowOf("afcs_up"), dn = rowOf("afcs_dn");
  let A = snap(s, env);
  assert.equal(A.out.av.ap.vert.active, "PIT");
  s.press("afcs_up"); s.release("afcs_up"); runFor(s, 0.1, env);
  let B = snap(s, env);
  assert.deepEqual([judge(up, A, B, ctx).ok, judge(up, A, B, ctx).effect], [true, true]);
  // the key pressed in the middle of the range but the pitch reference stays: a dead key
  assert.equal(judge(up, A, fakeOf(A, (X) => { X.sw["ap.key_up"] = B.sw["ap.key_up"]; }), ctx).ok, false, "UP did nothing mid-range");
  assert.equal(judge(dn, A, fakeOf(A, (X) => { X.sw["ap.key_dn"] = (Number(A.sw["ap.key_dn"]) || 0) + 1; }), ctx).ok, false, "DN did nothing mid-range");
  // pressed up to the top limit: there, and only there, no change is right
  const [, hi] = ctx.P.v("afcs.pitch_limits_deg");
  for (let i = 0; i < 60 && snap(s, env).out.av.ap.pitch_ref < hi; i++) { s.press("afcs_up"); s.release("afcs_up"); runFor(s, 0.1, env); }
  A = snap(s, env);
  assert.equal(A.out.av.ap.pitch_ref, hi);
  s.press("afcs_up"); s.release("afcs_up"); runFor(s, 0.1, env);
  B = snap(s, env);
  const r = judge(up, A, B, ctx);
  assert.deepEqual([r.ok, r.effect], [true, false], r.how);
  assert.match(r.how, /already at its limit/);
  // VS: no change mid-range fails too
  s.press("afcs_vs"); s.release("afcs_vs"); runFor(s, 0.2, env);
  A = snap(s, env);
  assert.equal(A.out.av.ap.vert.active, "VS");
  assert.ok(Math.abs(A.out.av.ap.vs_ref) < ctx.P.v("sys.ap_vs_max_fpm"));
  assert.equal(judge(up, A, fakeOf(A, (X) => { X.sw["ap.key_up"] = (Number(X.sw["ap.key_up"]) || 0) + 1; }), ctx).ok, false, "UP did nothing in VS");
});

test("review B6-B R5: DFLTS is judged on every setting of its default set, after they were changed", () => {
  const { s, env } = sysIn("cockpit");
  const pressL = (label) => { const i = s.out.av.pfd.softkeys.findIndex((k) => k.label === label && k.enabled); assert.ok(i >= 0, label); s.press(`softkey_${i + 1}`); s.release(`softkey_${i + 1}`); runFor(s, 0.1, env); return i; };
  pressL("PFD");
  for (const l of ["WIND", "OPTN 2", "BACK", "BRG1", "BRG2", "HSI FRMT", "ARC HSI", "BACK", "ALT UNIT", "METERS", "HPA", "BACK"]) pressL(l);
  const A = snap(s, env);
  const p = A.out.av.pfd;
  assert.deepEqual([p.hsi, p.brg1.src, p.brg2.src, p.wind.on, p.altMeters, p.baroUnit], ["arc", "nav1", "nav2", true, true, "HPA"]);
  const i = pressL("DFLTS");
  const B = snap(s, env);
  const row = rowOf(`softkey_${i + 1}`);
  const r = judge(row, A, B, ctx);
  assert.deepEqual([r.ok, r.effect], [true, true], r.how);
  // a DFLTS that misses one setting fails, whichever it is
  for (const [f, set] of [["hsi", (X) => { X.out.av.pfd.hsi = "arc"; }], ["brg1", (X) => { X.out.av.pfd.brg1.src = "nav1"; }], ["brg2", (X) => { X.out.av.pfd.brg2.src = "nav2"; }],
    ["wind", (X) => { X.out.av.pfd.wind.on = true; }], ["altMeters", (X) => { X.out.av.pfd.altMeters = true; }], ["baroUnit", (X) => { X.out.av.pfd.baroUnit = "HPA"; }]]) {
    assert.equal(judge(row, A, fakeOf(B, set), ctx).ok, false, `DFLTS left ${f}`);
  }
  // pressed with the settings already at their defaults: right, but no effect
  assert.equal(snap(s, env).out.av.pfd.level, "PFD");
  const A2 = snap(s, env);
  pressL("DFLTS");
  const r2 = judge(row, A2, snap(s, env), ctx);
  assert.deepEqual([r2.ok, r2.effect], [true, false], r2.how);
  assert.match(r2.how, /already the defaults/);
});

test("review B6-B R6: the ELT in AUTO is judged on the impact the step gave it (B.env.impact_g against elt.auto_g)", () => {
  const row = rowOf("elt"), autoG = ctx.P.v("elt.auto_g");
  for (const state of ["cockpit", "air"]) {
    const { s, env } = sysIn(state);
    assert.equal(s.sw["elt.mode"], "AUTO");
    const A = snap(s, env);
    const hit = { ...env, impact_g: autoG + 0.5 };
    runFor(s, 0.2, hit);
    const B = snap(s, hit);
    const r = judge(row, A, B, ctx);
    assert.deepEqual([r.ok, r.effect, B.out.elt.transmitting], [true, true, true], `${state}: ${r.how}`);
    // the impact reached the switch but the ELT stayed silent
    assert.equal(judge(row, A, fakeOf(A, (X) => { X.env.impact_g = hit.impact_g; }), ctx).ok, false, `${state}: impact without the ELT`);
    // a jolt below the switch: it stays armed; started by it would be wrong
    const t = sysIn(state).s;
    const A2 = snap(t, env), jolt = { ...env, impact_g: autoG - 0.5 };
    runFor(t, 0.2, jolt);
    const B2 = snap(t, jolt);
    const r2 = judge(row, A2, B2, ctx);
    assert.deepEqual([r2.ok, r2.effect, B2.out.elt.triggered], [true, false, false], `${state}: ${r2.how}`);
    assert.equal(judge(row, A2, fakeOf(B2, (X) => { X.out.elt.triggered = true; X.out.elt.transmitting = true; X.out.lamps.elt = true; }), ctx).ok, false, `${state}: started below the switch`);
  }
  // the check's own scenario carries the impact into B.env
  const res1 = checkAll(ctx, ["elt"]);
  assert.match(res1.elt.air.how, new RegExp(`an impact of ${(autoG + 0.5).toFixed(2)} g`));
});

test("review B6-B R7: MKR/MUTE over a marker must mute that tone and keep MKR selected", () => {
  const row = rowOf("aud_mkr");
  const om = ctx.W.navaids.flatMap((n) => n.markers || []).find((m) => m.type === "O").pos;
  const env = { ...ctx.ENVS.air, x_m: om[0], z_m: om[1] };
  const { s } = sysIn("air", "2023+", { env });
  s.set("aud_mkr", "ON"); runFor(s, 0.2, env);
  const A = snap(s, env);
  assert.deepEqual([A.out.av.audio.markerTone, A.out.av.audio.sel.mkr], ["O", true], "the outer marker tone sounds");
  s.set("aud_mkr", "OFF"); runFor(s, 0.1, env);
  const B = snap(s, env);
  const r = judge(row, A, B, ctx);
  assert.deepEqual([r.ok, r.effect, B.out.av.audio.markerTone, B.out.av.audio.sel.mkr], [true, true, null, true], r.how);
  // the press deselected MKR instead of muting, or left the tone sounding: both fail
  assert.equal(judge(row, A, fakeOf(B, (X) => { X.out.av.audio.sel.mkr = false; X.sw["audio.mkr"] = "OFF"; }), ctx).ok, false, "MKR deselected over the marker");
  assert.equal(judge(row, A, fakeOf(B, (X) => { X.out.av.audio.markerTone = "O"; }), ctx).ok, false, "tone still sounding");
  // the second press, tone already muted: MKR off
  s.set("aud_mkr", "OFF"); runFor(s, 0.1, env);
  const r2 = judge(row, B, snap(s, env), ctx);
  assert.deepEqual([r2.ok, r2.effect], [true, true], r2.how);
  assert.match(r2.how, /marker audio off/);
  // the check presses it over the outer marker in the air
  assert.match(checkAll(ctx, ["aud_mkr"]).aud_mkr.air.how, /outer marker tone muted/);
});

test("review B6-B R8: the fuel shutoff gives supply only from the tank the selector takes", () => {
  const row = rowOf("fuel_shutoff");
  const unusable = ctx.P.v("fuel.per_tank") - ctx.P.v("fuel.usable_per_tank");
  const { s, env } = sysIn("cockpit", "2023+", { fuel_gal: [unusable, 20] });
  s.set("fuel_selector", "LEFT"); s.set("fuel_shutoff", "OFF"); runFor(s, 0.2, env);
  const A = snap(s, env);
  s.set("fuel_shutoff", "ON"); runFor(s, 0.2, env);
  const B = snap(s, env);
  assert.deepEqual([B.out.fuel.supply, B.out.fuel.l_usable_gal, B.out.fuel.r_usable_gal > 0], [false, 0, true]);
  const r = judge(row, A, B, ctx);
  assert.deepEqual([r.ok, r.effect], [true, false], r.how);
  // a supply from the right tank while the selector takes the empty left one is wrong
  assert.equal(judge(row, A, fakeOf(B, (X) => { X.out.fuel.supply = true; }), ctx).ok, false, "supply from an unselected tank");
  // the selector on RIGHT: supply
  s.set("fuel_shutoff", "OFF"); s.set("fuel_selector", "RIGHT"); runFor(s, 0.2, env);
  const A2 = snap(s, env);
  s.set("fuel_shutoff", "ON"); runFor(s, 0.2, env);
  const r2 = judge(row, A2, snap(s, env), ctx);
  assert.deepEqual([r2.ok, r2.effect], [true, true], r2.how);
});

test("review B6-B R13: the judge reads its aircraft numbers from the values file and claims nothing it does not check", () => {
  const src = fs.readFileSync(ROOT + "tools/flight/controls_expect.mjs", "utf8");
  assert.doesNotMatch(src, /29\.92|"1200"|121\.5|243 MHz|kcas > \d/, "no aircraft number written in the judge");
  const { s, env } = sysIn("cockpit");
  const pressL = (label) => { const i = s.out.av.pfd.softkeys.findIndex((k) => k.label === label && k.enabled); assert.ok(i >= 0, label); s.press(`softkey_${i + 1}`); s.release(`softkey_${i + 1}`); runFor(s, 0.1, env); return i; };
  // STD BARO: the setting is av.std_baro_inhg, read from B
  pressL("PFD");
  let A = snap(s, env);
  let i = pressL("STD BARO");
  let B = snap(s, env);
  const std = ctx.P.v("av.std_baro_inhg");
  let r = judge(rowOf(`softkey_${i + 1}`), A, B, ctx);
  assert.deepEqual([r.ok, r.effect], [true, true], r.how);
  assert.ok(r.how.includes(String(std)), r.how);
  assert.equal(judge(rowOf(`softkey_${i + 1}`), A, fakeOf(B, (X) => { X.out.av.nav.baro_inhg = std + 0.1; }), ctx).ok, false, "STD shown but the altimeter not on the standard setting");
  // VFR: the VFR code of the values file, then the typed code back
  pressL("BACK");
  pressL("XPDR"); pressL("CODE");
  for (const d of "1234") pressL(d);
  pressL("BACK");
  const VFR = String(ctx.P.v("av.vfr_code"));
  A = snap(s, env);
  i = pressL("VFR");
  B = snap(s, env);
  r = judge(rowOf(`softkey_${i + 1}`), A, B, ctx);
  assert.deepEqual([r.ok, r.effect, B.out.av.xpdr.code], [true, true, VFR], r.how);
  pressL("VFR");
  const C2 = snap(s, env);
  r = judge(rowOf(`softkey_${i + 1}`), B, C2, ctx);
  assert.deepEqual([r.ok, r.effect, C2.out.av.xpdr.code], [true, true, "1234"], r.how);
  assert.equal(judge(rowOf(`softkey_${i + 1}`), B, fakeOf(C2, (X) => { X.out.av.xpdr.code = "7000"; }), ctx).ok, false, "VFR again brought back another code");
  // the ELT text: no frequency it does not check
  const elt = checkAll(ctx, ["elt"]).elt;
  assert.doesNotMatch(elt.cockpit.how + elt.air.how, /MHz/);
});

test("review B6-B R11: the rules the judge still checks loosely are written down where the next step reads them", () => {
  const contract = fs.readFileSync(ROOT + "docs/flight-contract.md", "utf8");
  const todo = fs.readFileSync(ROOT + "TODO-VERIFY.md", "utf8");
  const loose = (/- Rules still loose \(review B6-B R11[^]*?(?=\n- |\n\n)/.exec(contract) || [""])[0];
  for (const w of ["ENT", "FMS knobs", "FMS push", "PFD CLR", "toggle", "CHKLIST"]) assert.ok(loose.includes(w), `the contract's loose rules name ${w}`);
  assert.match(todo, /قواعد بالحَكَم بعدها عامة \(مراجعة B6-B، R11\)/);
  assert.match(todo, /مصدر الصدمة لجهاز ELT \(مراجعة B6-B، R6\)/);
  // and a key the judge has no rule for fails, it is not passed as "something changed"
  const { s, env } = sysIn("cockpit");
  const A = snap(s, env);
  const fakeRow = { ...rowOf("aud_com1"), state_key: "audio.unknown_key" };
  assert.equal(judge(fakeRow, A, fakeOf(A, (X) => { X.sw["audio.unknown_key"] = "ON"; }), ctx).ok, false);
});
