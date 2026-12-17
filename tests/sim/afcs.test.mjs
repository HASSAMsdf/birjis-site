// sim/afcs.js: GFC 700 keys and knobs (parked and in flight), armed/active modes, captures, reversions, disconnects,
// alerts, power, determinism, and flight director commands that converge on a point-mass aircraft (heading change,
// altitude capture from VS, LOC/GS intercept on the sim/nav.js ILS, FLC climb).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createNav } from "../../sim/nav.js";
import { createAfcs } from "../../sim/afcs.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const world = J("data/world.json");
const avionics = J("data/avionics.json");
const controls = J("data/cockpit-controls.json");

const ON = { ap: true, pfd: true, mfd: true, ahrs: true, adc: true };
const PARK = { alt_ft: 600, ias_kt: 0, tas_kt: 0, gs_kt: 0, vs_fpm: 0, hdg_deg: 90, trk_deg: 90, pitch_deg: 0, roll_deg: 0, onGround: true };
const AIR = { alt_ft: 3000, ias_kt: 100, tas_kt: 105, gs_kt: 105, vs_fpm: 0, hdg_deg: 90, trk_deg: 90, pitch_deg: 2, roll_deg: 0, onGround: false };
const WHERE = [["parked", PARK], ["in flight", AIR]];
const VOR_OK = { cdi: { source: "NAV1" }, nav1: { kind: "VOR", inRange: true, obs: 90, dots: 1.8, toFrom: "TO" } };
const LOC_OK = { cdi: { source: "NAV1" }, nav1: { kind: "LOC", inRange: true, crs: 270, dev_dots: 0.2, gsValid: true, gs_dots: 1.5, gs_dev_deg: 0.5, dist_thr_nm: 6 } };

function ready(env = AIR, nav = null, start = "air") {
  const a = createAfcs(P, { data: avionics, start });
  a.step(0.1, env, ON, nav);
  return a;
}
const run = (a, s, env, pwr = ON, nav = null, dt = 0.1) => { let o; for (let i = 0; i < Math.round(s / dt); i++) o = a.step(dt, env, pwr, nav); return o; };
const press = (a, k, arg) => { assert.equal(a.input("press", k, arg), true, k); a.input("release", k); };
const allSounds = [];
function stepCollect(a, s, env, pwr = ON, nav = null) {
  const snd = [];
  const ev = [];
  for (let i = 0; i < Math.round(s / 0.1); i++) { const o = a.step(0.1, env, pwr, nav); snd.push(...o.sounds); ev.push(...o.events); }
  allSounds.push(...snd);
  return { snd, ev };
}

test("every ap.* control of the cockpit is accepted by the AFCS", () => {
  const a = ready();
  const keys = controls.controls.filter((c) => /^ap\./.test(c.state_key)).map((c) => c.state_key);
  assert.ok(keys.length >= 15);
  for (const k of keys) assert.equal(a.input(k === "ap.hdg_bug" || k === "ap.alt_sel" ? "turn" : "press", k, 1), true, k);
  for (const k of ["ap.key_nose_up", "ap.key_nose_dn", "ap.met", "ap.met_up", "ap.met_dn", "ap.met_l", "ap.met_r", "ap.alt_sel_outer", "ap.alt_sel_inner", "ap.ga"]) {
    assert.equal(a.input("release", k), true, k);
  }
  assert.equal(a.input("press", "ap.no_such_key"), false);
  assert.equal(a.input("fail", "no_such_failure"), false);
});

test("preflight test: AP and MET wait for it, aural alert at the end (CRG p118)", () => {
  const a = createAfcs(P, {});
  let o = a.step(0.1, PARK, { ...ON, ap: false }, null);
  assert.equal(o.ap.pft, "off");
  o = a.step(0.1, PARK, ON, null);
  assert.equal(o.ap.pft, "running");
  assert.ok(o.ap.alerts.some((x) => x.id === "PFT" && x.color === "white"));
  press(a, "ap.key_ap");
  o = a.step(0.1, PARK, ON, null);
  assert.equal(o.ap.on, false);
  assert.equal(o.ap.unavailable_why, "pft");
  assert.ok(o.events.some((e) => e.kind === "ap_refused"));
  a.input("set", "ap.met", "UP");
  o = a.step(0.1, PARK, ON, null);
  assert.equal(o.ap.trim_cmd, 0, "MET waits for the PFT");
  a.input("release", "ap.met");
  const { snd } = stepCollect(a, P.v("afcs.pft_s"), PARK);
  assert.ok(snd.some((s) => s.kind === "pft_done" && s.pass === true));
  assert.equal(a.out.ap.pft, "pass");
  press(a, "ap.key_ap");
  o = a.step(0.1, PARK, ON, null);
  assert.equal(o.ap.on, true, "AP engages after the PFT, also parked");
  // a failed PFT keeps the AP unavailable
  const b = createAfcs(P, {});
  b.input("fail", "pft", true);
  b.step(0.1, PARK, ON, null);
  run(b, P.v("afcs.pft_s") + 0.2, PARK);
  assert.equal(b.out.ap.pft, "fail");
  assert.ok(b.out.ap.alerts.some((x) => x.id === "PFT" && x.color === "red"));
  // start "air": already passed
  assert.equal(ready().out.ap.pft, "pass");
});

for (const [where, env] of WHERE) {
  test(`FD and AP keys ${where}`, () => {
    const a = ready(env);
    press(a, "ap.key_fd");
    let o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.fd, true);
    assert.deepEqual([o.ap.lat.active, o.ap.vert.active], ["ROL", "PIT"]);
    assert.equal(o.lamps.afcs_fd, true);
    a.input("set", "ap.alt_sel", env.alt_ft);
    o = run(a, 1, env);
    assert.equal(o.ap.vert.active, env.onGround ? "PIT" : "ALT", "ALTS captures in the air only");
    a.input("set", "ap.alt_sel", 0);
    press(a, "ap.key_fd");
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.fd, false);
    assert.equal(o.ap.cmd_pitch_deg, null);
    press(a, "ap.key_ap");
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.on, true);
    assert.equal(o.ap.fd, true, "AP brings the FD in ROL/PIT (CRG p19)");
    assert.deepEqual([o.ap.lat.active, o.ap.vert.active], ["ROL", "PIT"]);
    assert.equal(o.ap.box.ap, "AP");
    press(a, "ap.key_fd");
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.fd, true, "FD key ignored while the AP is engaged");
    press(a, "ap.key_ap");
    const { snd } = stepCollect(a, 0.2, env);
    assert.equal(a.out.ap.on, false);
    assert.equal(a.out.ap.fd, true, "FD stays after the AP is disengaged");
    const tone = snd.find((s) => s.kind === "ap_disconnect" && s.on);
    assert.ok(tone && tone.abnormal === false && tone.dur_s === P.v("afcs.disc_tone_s"));
    assert.equal(a.out.ap.alert.abnormal, false);
    assert.equal(a.out.ap.box.ap_color, "yellow");
    run(a, Math.max(P.v("afcs.disc_tone_s"), P.v("afcs.disc_flash_s")) + 0.2, env);
    assert.equal(a.out.ap.alert, null, "normal disconnect alert ends by itself");
  });

  test(`HDG knob and ALT SEL knob ${where}`, () => {
    const a = ready(env);
    a.input("set", "ap.hdg_bug", 358);
    a.input("turn", "ap.hdg_bug", 3);
    let o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.hdg_bug, 1, "wraps past 360");
    a.input("turn", "ap.hdg_bug", -2);
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.hdg_bug, 359);
    press(a, "ap.hdg_bug");
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.hdg_bug, env.hdg_deg, "push = sync to the current heading");
    a.input("set", "ap.alt_sel", 3000);
    a.input("turn", "ap.alt_sel", 2);
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.alt_sel, 3000 + 2 * P.v("sys.ap_alt_sel_step_ft"));
    a.input("turn", "ap.alt_sel_outer", -1);
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.alt_sel, 3000 + 2 * P.v("sys.ap_alt_sel_step_ft") - P.v("afcs.alt_sel_outer_ft"));
    a.input("turn", "ap.alt_sel_inner", 1);
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.alt_sel, 3000 + 3 * P.v("sys.ap_alt_sel_step_ft") - P.v("afcs.alt_sel_outer_ft"));
    a.input("turn", "ap.alt_sel_outer", 1000);
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.alt_sel, P.v("sys.ap_alt_sel_range_ft")[1]);
    a.input("turn", "ap.alt_sel_outer", -1000);
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.alt_sel, P.v("sys.ap_alt_sel_range_ft")[0]);
    assert.equal(o.ap.alt_sel_ft, o.ap.alt_sel);
    assert.equal(o.ap.hdg_bug_deg, o.ap.hdg_bug);
    // knobs need a powered display
    a.input("set", "ap.alt_sel", 5000);
    a.step(0.1, env, { ...ON, pfd: false, mfd: false }, null);
    a.input("set", "ap.alt_sel", 7000);
    a.input("turn", "ap.hdg_bug", 10);
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.alt_sel, 5000);
  });

  test(`GA switch ${where}`, () => {
    const a = ready(env);
    if (!env.onGround) { press(a, "ap.key_ap"); a.step(0.1, env, ON, null); assert.equal(a.out.ap.on, true); }
    press(a, "ap.key_ga");
    const { snd, ev } = stepCollect(a, 3, env);
    const o = a.out;
    if (env.onGround) {
      assert.deepEqual([o.ap.lat.active, o.ap.vert.active], ["TO", "TO"]);
      assert.ok(Math.abs(o.ap.cmd_pitch_deg - P.v("afcs.toga_pitch_deg")[0]) < 0.01);
      press(a, "ap.key_ap");
      a.step(0.1, env, ON, null);
      assert.deepEqual([a.out.ap.on, a.out.ap.lat.active, a.out.ap.vert.active], [true, "ROL", "PIT"], "AP in TO -> ROL/PIT");
    } else {
      assert.equal(o.ap.on, false, "GA disengages the AP (CRG p21)");
      assert.ok(snd.some((s) => s.kind === "ap_disconnect" && s.on && !s.abnormal));
      assert.deepEqual([o.ap.lat.active, o.ap.vert.active], ["GA", "GA"]);
      assert.ok(o.ap.vert.armed.includes("ALTS"));
      assert.ok(Math.abs(o.ap.cmd_pitch_deg - P.v("afcs.toga_pitch_deg")[1]) < 0.01);
      assert.equal(o.ap.cmd_roll_deg, 0);
      assert.ok(ev.some((e) => e.kind === "missed_approach" && e.seq === 1), "GA starts the missed approach (CRG p50)");
      assert.equal(o.ap.missed_seq, 1);
    }
  });

  test(`AP DISC / TRIM INT ${where}`, () => {
    const a = ready(env);
    press(a, "ap.key_ap");
    a.step(0.1, env, ON, null);
    a.input("press", "ap.disc");
    let o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.on, false);
    assert.equal(o.ap.trim_interrupt, true);
    assert.equal(o.ap.met.available, false);
    press(a, "ap.key_ap");
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.on, false, "AP cannot engage while AP DISC is held");
    a.input("release", "ap.disc");
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.trim_interrupt, false);
    press(a, "ap.key_ap");
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.on, true);
    // abnormal disconnect (AP power lost): the alert stays until AP DISC
    o = a.step(0.1, env, { ...ON, ap: false }, null);
    assert.equal(o.ap.on, false);
    assert.equal(o.ap.alert.abnormal, true);
    assert.ok(o.sounds.some((s) => s.kind === "ap_disconnect" && s.on && s.abnormal && s.dur_s === null));
    o = run(a, 30, env, { ...ON, ap: false });
    assert.equal(o.ap.alert.tone, true);
    assert.equal(o.ap.box.ap_color, "red");
    press(a, "ap.disc");
    o = a.step(0.1, env, { ...ON, ap: false }, null);
    assert.equal(o.ap.alert, null);
    assert.ok(o.sounds.some((s) => s.kind === "ap_disconnect" && s.on === false));
  });

  test(`manual electric trim ${where}`, () => {
    const a = ready(env);
    a.input("set", "ap.met", "UP");
    let o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.trim_cmd, 1);
    a.input("release", "ap.met");
    a.input("press", "ap.met_dn");
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.trim_cmd, -1);
    a.input("release", "ap.met_dn");
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.trim_cmd, 0);
    // MET with the AP engaged disconnects it
    press(a, "ap.key_ap");
    a.step(0.1, env, ON, null);
    a.input("press", "ap.met_up");
    o = a.step(0.1, env, ON, null);
    assert.equal(o.ap.on, false);
    assert.equal(o.ap.trim_cmd, 1);
    assert.equal(o.ap.alert.why, "met");
    a.input("release", "ap.met_up");
    // one half alone: no trim, PTRM after afcs.met_stuck_s
    a.input("set", "ap.met_l", "UP");
    o = run(a, P.v("afcs.met_stuck_s") - 0.5, env);
    assert.equal(o.ap.trim_cmd, 0);
    assert.ok(!o.ap.alerts.some((x) => x.id === "PTRM"));
    o = run(a, 1, env);
    assert.ok(o.ap.alerts.some((x) => x.id === "PTRM"));
    a.input("set", "ap.met_l", "OFF");
    o = a.step(0.1, env, ON, null);
    assert.ok(!o.ap.alerts.some((x) => x.id === "PTRM"));
    // no AP power: no trim
    a.input("set", "ap.met", "DN");
    o = a.step(0.1, env, { ...ON, ap: false }, null);
    assert.equal(o.ap.trim_cmd, 0);
  });
}

test("mode keys from FD off, in flight (CRG p19-20 activation table)", () => {
  const vnav = { status: "before_tod", target: { ident: "XRIMA", alt_ft: 2300 }, vdev_ft: null, vs_tgt_fpm: -500, fpa_deg: 3 };
  const cases = [
    ["ap.key_alt", null, "ROL", "ALT"], ["ap.key_vs", null, "ROL", "VS"], ["ap.key_flc", null, "ROL", "FLC"],
    ["ap.key_hdg_mode", null, "HDG", "PIT"], ["ap.key_nav", VOR_OK, "ROL", "PIT", "VOR"],
    ["ap.key_apr", LOC_OK, "LOC", "PIT"], ["ap.key_vnv", { vnav }, "ROL", "PIT"],
    ["ap.key_nav", { cdi: { source: "GPS" }, gps: { active: { ident: "XRIMA" }, dtk: 270, dev_dots: 0.1 } }, "GPS", "PIT"],
    ["ap.key_apr", { cdi: { source: "NAV1" }, nav1: { kind: "VOR", inRange: true, obs: 90, dots: 0.4 } }, "VAPP", "PIT"],
  ];
  for (const [k, nav, lat, vert, armed] of cases) {
    const a = ready(AIR, nav);
    press(a, k);
    const o = a.step(0.1, AIR, ON, nav);
    assert.equal(o.ap.fd, true, k);
    assert.deepEqual([o.ap.lat.active, o.ap.vert.active], [lat, vert], k);
    if (armed) assert.equal(o.ap.lat.armed, armed, k);
    if (k === "ap.key_apr" && lat === "LOC") assert.ok(o.ap.vert.armed.includes("GS"));
    if (k === "ap.key_vnv") assert.ok(o.ap.vert.armed.includes("VPTH"));
    if (k === "ap.key_nav" && lat === "LOC") assert.ok(!o.ap.vert.armed.includes("GS"));
  }
  // NAV with a localizer: LOC, glideslope does not arm (CRG p22)
  const b = ready(AIR, LOC_OK);
  press(b, "ap.key_nav");
  let o = b.step(0.1, AIR, ON, LOC_OK);
  assert.equal(o.ap.lat.active, "LOC");
  assert.ok(!o.ap.vert.armed.includes("GS"));
  // NAV, APR without a valid signal, VNV without a VNV plan: nothing happens (CRG p20 footnotes)
  for (const [k, nav] of [["ap.key_nav", { cdi: { source: "NAV1" }, nav1: { kind: null, inRange: false } }], ["ap.key_apr", { cdi: { source: "GPS" }, gps: { active: null } }], ["ap.key_vnv", { vnav: { status: "none" } }]]) {
    const c = ready(AIR, nav);
    press(c, k);
    o = c.step(0.1, AIR, ON, nav);
    assert.equal(o.ap.fd, false, k);
  }
});

test("BC key: a valid LOC only, no glideslope, the needle reversed (CRG p19)", () => {
  // flying the back course of a 270 localizer = heading 090
  const nav = { ...LOC_OK, nav1: { ...LOC_OK.nav1, dev_dots: 0.5 } };
  const bc = ready(AIR, nav);
  press(bc, "ap.key_bc");
  let o = bc.step(0.1, AIR, ON, nav);
  assert.equal(o.ap.fd, true);
  assert.deepEqual([o.ap.lat.active, o.ap.vert.active], ["BC", "PIT"]);
  assert.ok(!o.ap.vert.armed.includes("GS"), "no glideslope on a back course");
  assert.equal(o.lamps.afcs_bc, true);
  for (let i = 0; i < 40; i++) o = bc.step(0.1, AIR, ON, nav);
  const rollBc = o.ap.cmd_roll_deg;
  const fwd = ready({ ...AIR, hdg_deg: 270, trk_deg: 270 }, nav);
  press(fwd, "ap.key_nav");
  let f = fwd.step(0.1, { ...AIR, hdg_deg: 270, trk_deg: 270 }, ON, nav);
  for (let i = 0; i < 40; i++) f = fwd.step(0.1, { ...AIR, hdg_deg: 270, trk_deg: 270 }, ON, nav);
  assert.equal(f.ap.lat.active, "LOC");
  assert.ok(Math.abs(rollBc) > 0.5 && Math.abs(f.ap.cmd_roll_deg) > 0.5, `${rollBc} ${f.ap.cmd_roll_deg}`);
  // dev +0.5 on the front course (heading 270, a right turn) = the aircraft south of the centreline; on the back course
  // (heading 090) the centreline is then on the left: the opposite bank for the same needle (reverse sensing)
  assert.equal(Math.sign(f.ap.cmd_roll_deg), 1);
  assert.equal(Math.sign(rollBc), -1, "BC: reverse sensing");
  // a VOR or GPS on the CDI: BC does nothing
  for (const n of [VOR_OK, { cdi: { source: "GPS" }, gps: { active: { ident: "XRIMA" }, dtk: 270, dev_dots: 0.1 } }]) {
    const c = ready(AIR, n);
    press(c, "ap.key_bc");
    assert.equal(c.step(0.1, AIR, ON, n).ap.fd, false);
  }
  // the localizer lost: back to ROL
  o = bc.step(0.1, AIR, ON, { cdi: { source: "NAV1" }, nav1: { kind: null, inRange: false } });
  assert.equal(o.ap.lat.active, "ROL");
});

test("CWS: FD on from off (CRG p19); held with the AP on, the servos let go and the release holds the new attitude", () => {
  const a = ready(AIR);
  press(a, "ap.cws");
  let o = a.step(0.1, AIR, ON, null);
  assert.deepEqual([o.ap.fd, o.ap.lat.active, o.ap.vert.active, o.ap.on], [true, "ROL", "PIT", false]);
  press(a, "ap.key_vs");
  press(a, "ap.key_ap");
  o = a.step(0.1, AIR, ON, null);
  assert.equal(o.ap.on, true);
  assert.equal(a.input("press", "ap.cws"), true);
  const hand = { ...AIR, pitch_deg: 6, roll_deg: 12, vs_fpm: 640 };
  o = a.step(0.1, hand, ON, null);
  assert.equal(o.ap.on, true, "CWS does not disconnect");
  assert.equal(o.ap.cws, true);
  assert.equal(o.ap.cmd_pitch_deg, 6); assert.equal(o.ap.cmd_roll_deg, 12);
  assert.equal(a.input("release", "ap.cws"), true);
  o = a.step(0.1, hand, ON, null);
  assert.equal(o.ap.cws, false);
  assert.equal(o.ap.vert.active, "VS");
  assert.equal(o.ap.vs_ref, Math.round(640 / P.v("sys.ap_vs_step_fpm")) * P.v("sys.ap_vs_step_fpm"), "the VS reference syncs to the aircraft");
  assert.equal(o.ap.roll_ref, 12, "ROL holds the new bank");
});

test("mode keys toggle back to the default mode; references and UP/DN", () => {
  const a = ready({ ...AIR, vs_fpm: 730, ias_kt: 87.4 });
  const env = { ...AIR, vs_fpm: 730, ias_kt: 87.4 };
  press(a, "ap.key_vs");
  let o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.vs_ref, 700, "VS reference rounded to sys.ap_vs_step_fpm");
  assert.equal(o.ap.box.vert_ref, "700FPM");
  assert.ok(o.ap.vert.armed.includes("ALTS"), "ALTS armed in VS (CRG p21)");
  press(a, "ap.key_up");
  press(a, "ap.key_up");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.vs_ref, 700 + 2 * P.v("sys.ap_vs_step_fpm"));
  for (let i = 0; i < 40; i++) press(a, "ap.key_up");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.vs_ref, P.v("sys.ap_vs_max_fpm"));
  press(a, "ap.key_vs");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.vert.active, "PIT");
  assert.ok(o.ap.vert.armed.includes("ALTS"), "ALTS armed in PIT");
  const p0 = o.ap.pitch_ref;
  press(a, "ap.key_dn");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.pitch_ref, p0 - P.v("sys.ap_pitch_step_deg"));
  for (let i = 0; i < 200; i++) press(a, "ap.key_dn");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.pitch_ref, P.v("afcs.pitch_limits_deg")[0]);
  press(a, "ap.key_flc");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.flc_ref, 87);
  assert.equal(o.ap.box.vert_ref, "87KT");
  assert.ok(o.ap.vert.armed.includes("ALTS"), "ALTS armed in FLC");
  press(a, "ap.key_up");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.flc_ref, 87 - P.v("afcs.flc_step_kt"), "NOSE UP = slower");
  press(a, "ap.key_flc");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.vert.active, "PIT");
  press(a, "ap.key_alt");
  o = a.step(0.1, { ...env, alt_ft: 3004 }, ON, null);
  assert.equal(o.ap.alt_ref, 3000);
  assert.equal(o.ap.box.vert_ref, "3000FT");
  assert.ok(!o.ap.vert.armed.includes("ALTS"), "no ALTS in ALT");
  press(a, "ap.key_up");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.alt_ref, 3000 + P.v("sys.ap_alt_step_ft"));
  press(a, "ap.key_alt");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.vert.active, "PIT");
  press(a, "ap.key_hdg_mode");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.lat.active, "HDG");
  assert.equal(o.lamps.afcs_hdg_mode, true);
  press(a, "ap.key_hdg_mode");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.lat.active, "ROL");
  // NOSE UP held: repeats after afcs.updn_repeat_s
  press(a, "ap.key_vs");
  a.step(0.1, env, ON, null);
  const v0 = a.out.ap.vs_ref;
  const [r0, r1] = P.v("afcs.updn_repeat_s");
  a.input("press", "ap.key_nose_up");
  run(a, 1.0, env);
  a.input("release", "ap.key_nose_up");
  run(a, 1.0, env);
  const presses = 1 + Math.floor((1.0 - r0) / r1 + 1e-9) + 1;
  assert.equal(a.out.ap.vs_ref, v0 + presses * P.v("sys.ap_vs_step_fpm"));
});

test("ROL holds the bank, or rolls wings level below afcs.rol_level_deg", () => {
  const lvl = P.v("afcs.rol_level_deg");
  const a = ready({ ...AIR, roll_deg: lvl - 1 });
  press(a, "ap.key_fd");
  let o = run(a, 10, { ...AIR, roll_deg: lvl - 1 });
  assert.equal(o.ap.roll_ref, 0);
  assert.ok(Math.abs(o.ap.cmd_roll_deg) < 1e-6);
  const b = ready({ ...AIR, roll_deg: 15 });
  press(b, "ap.key_fd");
  o = run(b, 10, { ...AIR, roll_deg: 15 });
  assert.equal(o.ap.roll_ref, 15);
  assert.ok(Math.abs(o.ap.cmd_roll_deg - 15) < 1e-6);
  const c = ready({ ...AIR, roll_deg: 40 });
  press(c, "ap.key_fd");
  o = run(c, 20, { ...AIR, roll_deg: 40 });
  assert.equal(o.ap.cmd_roll_deg, P.v("afcs.bank_max_deg"));
});

test("ALT SEL changed during ALTS capture reverts to PIT; ADC loss reverts to PIT; attitude loss disengages", () => {
  const env = { ...AIR, alt_ft: 3950, vs_fpm: 700 };
  const a = ready(env);
  a.input("set", "ap.alt_sel", 4000);
  press(a, "ap.key_vs");
  let o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.vert.active, "ALTS");
  assert.equal(o.ap.vert.flash, true);
  a.input("turn", "ap.alt_sel", 1);
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.vert.active, "PIT");
  // ADC loss: ALT -> PIT, flashing (CRG p19)
  press(a, "ap.key_alt");
  press(a, "ap.key_ap");
  o = a.step(0.1, env, ON, null);
  assert.equal(o.ap.vert.active, "ALT");
  o = a.step(0.1, env, { ...ON, adc: false }, null);
  assert.equal(o.ap.vert.active, "PIT");
  assert.equal(o.ap.vert.flash, true);
  assert.equal(o.ap.on, true, "air data loss keeps the AP (default mode)");
  o = run(a, P.v("afcs.flash_s") + 0.2, env, { ...ON, adc: false });
  assert.equal(o.ap.vert.flash, false);
  // attitude loss: AP off (abnormal) and FD off (CRG p19)
  o = a.step(0.1, { ...env }, { ...ON, ahrs: false }, null);
  assert.equal(o.ap.on, false);
  assert.equal(o.ap.fd, false);
  assert.equal(o.ap.alert.abnormal, true);
  assert.equal(o.ap.alert.why, "attitude");
});

test("AFCS failures and mistrim alerts (CRG p117-118)", () => {
  for (const [f, id, fdStays] of [["pitch", "PTCH", true], ["roll", "ROLL", true], ["system", "AFCS", true]]) {
    const a = ready();
    press(a, "ap.key_ap");
    a.step(0.1, AIR, ON, null);
    assert.equal(a.input("fail", f, true), true);
    const o = a.step(0.1, AIR, ON, null);
    assert.equal(o.ap.on, false, f);
    assert.equal(o.ap.alert.abnormal, true, f);
    assert.ok(o.ap.alerts.some((x) => x.id === id), f);
    assert.equal(o.ap.fd, fdStays, f);
    press(a, "ap.key_ap");
    assert.equal(a.step(0.1, AIR, ON, null).ap.on, false, f);
    if (f === "system") { a.input("set", "ap.met", "UP"); assert.equal(a.step(0.1, AIR, ON, null).ap.trim_cmd, 0, "MET unavailable"); }
  }
  const t = ready();
  t.input("fail", "trim", true);
  let o = t.step(0.1, AIR, ON, null);
  assert.ok(o.ap.alerts.some((x) => x.id === "PTRM"));
  t.input("set", "ap.met", "UP");
  assert.equal(t.step(0.1, AIR, ON, null).ap.trim_cmd, 0);
  t.input("fail", "trim", false);
  assert.equal(t.step(0.1, AIR, ON, null).ap.trim_cmd, 1);
  const m = ready();
  press(m, "ap.key_ap");
  o = run(m, P.v("afcs.mistrim_s") + 0.3, { ...AIR, ap_elev: 0.5, ap_ail: -0.6 });
  assert.ok(o.ap.alerts.some((x) => x.id === "ELE UP"));
  assert.ok(o.ap.alerts.some((x) => x.id === "AIL L"));
  o = m.step(0.1, AIR, ON, null);
  assert.ok(!o.ap.alerts.some((x) => /^ELE|^AIL/.test(x.id)));
});

test("CDI source change in NAV reverts to ROL with flashing; signal loss too", () => {
  const a = ready(AIR, VOR_OK);
  press(a, "ap.key_nav");
  let o = a.step(0.1, AIR, ON, { ...VOR_OK, nav1: { ...VOR_OK.nav1, dots: 0.5 } });
  assert.equal(o.ap.lat.active, "VOR");
  assert.equal(o.ap.lat.flash, true);
  o = a.step(0.1, AIR, ON, { cdi: { source: "GPS" }, gps: { active: { ident: "X" }, dtk: 90, dev_dots: 0 } });
  assert.equal(o.ap.lat.active, "ROL");
  assert.equal(o.ap.lat.flash, true);
  assert.ok(o.events.some((e) => e.kind === "mode" && e.why === "source"));
  const b = ready(AIR, LOC_OK);
  press(b, "ap.key_apr");
  o = b.step(0.1, AIR, ON, LOC_OK);
  assert.equal(o.ap.lat.active, "LOC");
  o = b.step(0.1, AIR, ON, { cdi: { source: "NAV1" }, nav1: { kind: null, inRange: false } });
  assert.equal(o.ap.lat.active, "ROL");
  assert.deepEqual(o.ap.vert.armed.filter((x) => x === "GS"), []);
  // second press of the key cancels
  const c = ready(AIR, VOR_OK);
  press(c, "ap.key_nav");
  o = c.step(0.1, AIR, ON, VOR_OK);
  assert.equal(o.ap.lat.armed, "VOR");
  press(c, "ap.key_nav");
  o = c.step(0.1, AIR, ON, VOR_OK);
  assert.equal(o.ap.lat.armed, null);
});

test("APR on GPS: RNAV arms GP; an ILS approach arms LOC + GS and the CDI switch is no reversion", () => {
  const gpsNav = (gpDots, valid = true) => ({
    cdi: { source: "GPS" },
    gps: { active: { ident: "RW09" }, dtk: 90, dev_dots: 0.1, approach: { type: "RNAV", active: true }, gp: valid ? { valid: true, dots: gpDots, dev_ft: -40 } : null },
  });
  const a = ready(AIR, gpsNav(1.5));
  press(a, "ap.key_apr");
  let o = a.step(0.1, AIR, ON, gpsNav(1.5));
  assert.equal(o.ap.lat.active, "GPS");
  assert.ok(o.ap.vert.armed.includes("GP"));
  o = a.step(0.1, AIR, ON, gpsNav(0.3));
  assert.equal(o.ap.vert.active, "GP");
  assert.ok(o.ap.cmd_pitch_deg != null);

  const ilsGps = { cdi: { source: "GPS" }, gps: { active: { ident: "XRIMA" }, dtk: 270, dev_dots: 0.2, approach: { type: "ILS", nav: "IXSD", active: true }, ils_capture: false } };
  const b = ready(AIR, ilsGps);
  press(b, "ap.key_nav");
  o = b.step(0.1, AIR, ON, ilsGps);
  assert.equal(o.ap.lat.active, "GPS");
  press(b, "ap.key_apr");
  o = b.step(0.1, AIR, ON, ilsGps);
  assert.equal(o.ap.lat.active, "GPS");
  assert.equal(o.ap.lat.armed, "LOC");
  assert.ok(o.ap.vert.armed.includes("GS"));
  const switched = { ...LOC_OK, gps: ilsGps.gps };
  o = b.step(0.1, AIR, ON, switched);
  assert.equal(o.ap.lat.active, "LOC", "the CDI switch to the localizer captures LOC");
  assert.ok(!o.events.some((e) => e.why === "source"));
});

test("VNV: VPTH arms, captures at the path and ALTV captures the VNV target (CRG p21)", () => {
  const vn = (status, vdev) => ({ vnav: { status, target: { ident: "XRIMA", alt_ft: 3000 }, vdev_ft: vdev, vs_tgt_fpm: -480, fpa_deg: 3 } });
  const env = { ...AIR, alt_ft: 5000 };
  const a = ready(env, vn("before_tod", null));
  a.input("set", "ap.alt_sel", 2000);
  press(a, "ap.key_vnv");
  let o = a.step(0.1, env, ON, vn("before_tod", null));
  assert.equal(o.ap.vert.active, "PIT");
  assert.ok(o.ap.vert.armed.includes("VPTH"));
  assert.equal(o.lamps.afcs_vnv, true);
  o = a.step(0.1, env, ON, vn("descent", 50));
  assert.equal(o.ap.vert.active, "VPTH");
  assert.ok(o.ap.vert.armed.includes("ALTV"), "VNV target 3000 comes before ALT SEL 2000");
  assert.ok(o.ap.cmd_pitch_deg < env.pitch_deg);
  o = a.step(0.1, { ...env, alt_ft: 3060, vs_fpm: -480 }, ON, vn("descent", 0));
  assert.equal(o.ap.vert.active, "ALTV");
  o = a.step(0.1, { ...env, alt_ft: 3010, vs_fpm: -100 }, ON, vn("descent", 0));
  assert.equal(o.ap.vert.active, "ALT");
  assert.equal(o.ap.alt_ref, 3000);
  // ALT SEL above the VNV target: ALTS is armed under VPTH instead
  const b = ready(env, vn("descent", 20));
  b.input("set", "ap.alt_sel", 4000);
  press(b, "ap.key_vnv");
  o = b.step(0.1, env, ON, vn("descent", 20));
  assert.equal(o.ap.vert.active, "VPTH");
  assert.ok(o.ap.vert.armed.includes("ALTS"));
  press(b, "ap.key_vnv");
  o = b.step(0.1, env, ON, vn("descent", 20));
  assert.equal(o.ap.vert.active, "PIT");
});

// ---------------------------------------------------------------- point-mass convergence
const D2R = Math.PI / 180;
const ALPHA = 2;                    // test aircraft: constant angle of attack (deg)
function pmEnv(s) {
  return { x_m: s.x, z_m: s.z, alt_ft: s.alt, ias_kt: s.ias, tas_kt: s.ias, gs_kt: s.ias, vs_fpm: s.vs, hdg_deg: s.hdg, trk_deg: s.hdg, pitch_deg: s.pitch, roll_deg: s.roll, onGround: false };
}
function pmStep(s, ap, dt, energy) {
  const tau = 1;
  if (ap.cmd_roll_deg != null) s.roll += (ap.cmd_roll_deg - s.roll) * Math.min(1, dt / tau);
  if (ap.cmd_pitch_deg != null) s.pitch += (ap.cmd_pitch_deg - s.pitch) * Math.min(1, dt / tau);
  const gam = s.pitch - ALPHA;
  if (energy) s.ias += 0.333 * (energy(s.ias) - gam) * dt;       // kt/s: available climb gradient minus the flown one
  const V = s.ias * 0.514444;
  s.vs = s.ias * (6076.12 / 60) * Math.sin(gam * D2R);
  s.hdg = (((s.hdg + (9.81 * Math.tan(s.roll * D2R) / V) / D2R * dt) % 360) + 360) % 360;
  s.x += V * Math.cos(gam * D2R) * Math.sin(s.hdg * D2R) * dt;
  s.z -= V * Math.cos(gam * D2R) * Math.cos(s.hdg * D2R) * dt;
  s.alt += (s.vs / 60) * dt;
}

test("FD converges: heading change 090 -> 180 in HDG", () => {
  const s = { x: 0, z: -20000, alt: 3000, ias: 100, vs: 0, hdg: 90, pitch: ALPHA, roll: 0 };
  const a = ready(pmEnv(s));
  a.input("set", "ap.hdg_bug", 180);
  press(a, "ap.key_hdg_mode");
  press(a, "ap.key_alt");
  let maxBank = 0;
  for (let i = 0; i < 900; i++) {
    const o = a.step(0.1, pmEnv(s), ON, null);
    maxBank = Math.max(maxBank, Math.abs(o.ap.cmd_roll_deg));
    pmStep(s, o.ap, 0.1);
  }
  assert.ok(Math.abs(s.hdg - 180) < 1, `heading ${s.hdg}`);
  assert.ok(Math.abs(s.roll) < 1);
  assert.ok(maxBank <= P.v("afcs.bank_max_deg") + 1e-9);
  assert.ok(Math.abs(s.alt - 3000) < 30, `altitude held ${s.alt}`);
});

test("FD converges: VS climb, ALTS capture, ALT at the selected altitude", () => {
  const s = { x: 0, z: -20000, alt: 3000, ias: 90, vs: 0, hdg: 90, pitch: ALPHA, roll: 0 };
  const a = ready(pmEnv(s));
  a.input("set", "ap.alt_sel", 4000);
  press(a, "ap.key_vs");
  for (let i = 0; i < 7; i++) press(a, "ap.key_up");
  const seen = [];
  let peak = 0;
  for (let i = 0; i < 1800; i++) {
    const o = a.step(0.1, pmEnv(s), ON, null);
    if (seen[seen.length - 1] !== o.ap.vert.active) seen.push(o.ap.vert.active);
    peak = Math.max(peak, s.alt);
    pmStep(s, o.ap, 0.1);
  }
  assert.deepEqual(seen, ["VS", "ALTS", "ALT"]);
  assert.ok(Math.abs(s.alt - 4000) < 15, `altitude ${s.alt}`);
  assert.ok(peak < 4000 + 40, `overshoot ${peak}`);
  assert.ok(Math.abs(s.vs) < 30);
});

test("FD converges: LOC and GS intercept on the sim/nav.js ILS (IXSD 27)", () => {
  const nav = createNav(world, avionics.av_nav);
  const ils = world.navaids.find((n) => n.type === "ILS");
  const navOut = (s) => ({ cdi: { source: "NAV1" }, nav1: nav.receiver(ils.mhz, [s.x, s.z], s.alt, null) });
  // 11 nm east of the field, 1.6 nm north of the final course, level at 2300 ft, 30 deg intercept heading
  const s = { x: 20000, z: -3000, alt: 2300, ias: 90, vs: 0, hdg: 240, pitch: ALPHA, roll: 0 };
  const a = ready(pmEnv(s), navOut(s));
  a.input("set", "ap.hdg_bug", 240);
  a.input("set", "ap.alt_sel", 2300);
  press(a, "ap.key_hdg_mode");
  press(a, "ap.key_alt");
  a.step(0.1, pmEnv(s), ON, navOut(s));
  press(a, "ap.key_apr");
  let o = a.step(0.1, pmEnv(s), ON, navOut(s));
  assert.equal(o.ap.lat.armed, "LOC");
  assert.ok(o.ap.vert.armed.includes("GS"));
  const lat = [];
  const vert = [];
  let r;
  let worstLoc = 0;
  let worstGs = 0;
  for (let i = 0; i < 6000; i++) {
    const no = navOut(s);
    r = no.nav1;
    o = a.step(0.1, pmEnv(s), ON, no);
    if (lat[lat.length - 1] !== o.ap.lat.active) lat.push(o.ap.lat.active);
    if (vert[vert.length - 1] !== o.ap.vert.active) vert.push(o.ap.vert.active);
    if (o.ap.vert.active === "GS" && r.dist_thr_nm < 4 && r.dist_thr_nm > 1) {
      worstLoc = Math.max(worstLoc, Math.abs(r.dev_dots));
      worstGs = Math.max(worstGs, Math.abs(r.gs_dots));
    }
    pmStep(s, o.ap, 0.1);
    if (r.dist_thr_nm != null && r.dist_thr_nm < 1) break;
  }
  assert.deepEqual(lat, ["HDG", "LOC"]);
  assert.deepEqual(vert, ["ALT", "GS"]);
  assert.ok(r.dist_thr_nm < 1.05, `reached ${r.dist_thr_nm} nm`);
  assert.ok(worstLoc < 0.25, `LOC deviation ${worstLoc} dots`);
  assert.ok(worstGs < 0.25, `GS deviation ${worstGs} dots`);
  assert.ok(Math.abs(s.z) < 60, `lateral ${s.z} m`);
});

test("FD converges: FLC climb holds the reference airspeed and captures ALT SEL", () => {
  const s = { x: 0, z: -20000, alt: 3000, ias: 90, vs: 0, hdg: 90, pitch: ALPHA, roll: 0 };
  const energy = (ias) => 4 - 0.1 * (ias - 75);      // climb gradient available at climb power (deg)
  const a = ready(pmEnv(s));
  a.input("set", "ap.alt_sel", 4500);
  press(a, "ap.key_flc");
  for (let i = 0; i < 15; i++) press(a, "ap.key_up");     // 15 kt slower: 75 kt
  let o;
  let seenAlts = false;
  for (let i = 0; i < 900; i++) {
    o = a.step(0.1, pmEnv(s), ON, null);
    pmStep(s, o.ap, 0.1, energy);
  }
  assert.equal(o.ap.flc_ref, 75);
  assert.ok(Math.abs(s.ias - 75) < 2, `airspeed ${s.ias}`);
  assert.ok(s.vs > 300, `climbing ${s.vs}`);
  for (let i = 0; i < 3000; i++) {
    o = a.step(0.1, pmEnv(s), ON, null);
    if (o.ap.vert.active === "ALTS") seenAlts = true;
    pmStep(s, o.ap, 0.1, (ias) => energy(ias) - (o.ap.vert.active === "FLC" ? 0 : 4.5));   // power back at the top
  }
  assert.ok(seenAlts);
  assert.equal(o.ap.vert.active, "ALT");
  assert.ok(Math.abs(s.alt - 4500) < 20, `altitude ${s.alt}`);
});

test("FLC never climbs or descends away from the selected altitude", () => {
  const env = { ...AIR, ias_kt: 120, alt_ft: 3000, vs_fpm: 0, pitch_deg: 2 };
  const a = ready(env);
  a.input("set", "ap.alt_sel", 2000);
  press(a, "ap.key_flc");
  for (let i = 0; i < 40; i++) press(a, "ap.key_up");      // much slower reference: would pitch up
  const o = run(a, 10, env);
  assert.ok(o.ap.cmd_pitch_deg <= env.pitch_deg + 1e-6, `${o.ap.cmd_pitch_deg}`);
});

test("FD commands are limited and rate limited", () => {
  const a = ready({ ...AIR, pitch_deg: 0 });
  press(a, "ap.key_fd");
  for (let i = 0; i < 100; i++) press(a, "ap.key_up");
  const [rp] = P.v("afcs.cmd_rate_dps");
  let o = a.step(0.1, { ...AIR, pitch_deg: 0 }, ON, null);
  assert.ok(Math.abs(o.ap.cmd_pitch_deg) <= rp * 0.1 + 1e-9);
  o = run(a, 30, { ...AIR, pitch_deg: 0 });
  assert.equal(o.ap.cmd_pitch_deg, P.v("afcs.pitch_limits_deg")[1]);
});

test("serialize/restore and determinism", () => {
  const script = (a, from, to) => {
    const outs = [];
    for (let i = from; i < to; i++) {
      if (i === 3) press(a, "ap.key_ap");
      if (i === 10) { a.input("set", "ap.alt_sel", 4000); press(a, "ap.key_vs"); press(a, "ap.key_up"); }
      if (i === 20) press(a, "ap.key_hdg_mode");
      if (i === 30) a.input("turn", "ap.hdg_bug", 15);
      const env = { ...AIR, alt_ft: 3000 + i * 5, vs_fpm: 300, hdg_deg: 90 + i * 0.2 };
      outs.push(JSON.stringify(a.step(0.1, env, ON, null)));
    }
    return outs;
  };
  const a = ready();
  const b = ready();
  assert.deepEqual(script(a, 0, 60), script(b, 0, 60));
  const c = ready();
  const first = script(c, 0, 25);
  const saved = JSON.parse(JSON.stringify(c.serialize()));
  const rest = script(c, 25, 60);
  const d = createAfcs(P, { data: avionics });
  d.restore(saved);
  assert.deepEqual(script(d, 25, 60), rest);
  assert.equal(first.length, 25);
  assert.throws(() => d.restore({}));
});
