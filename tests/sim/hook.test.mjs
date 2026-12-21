// node tests/sim/index.mjs : sim/hook.js, window.__sim of the flight page, here on the same loop the page builds (F14,
// ق115–ق116): pause and step, the state, setState, the teleports, the trim and the air start (level hands-off for 30 s),
// the inputs, the wind and its seed, the chocks, the events, save and restore. tests/flight_sim_hook_test.js runs the same
// methods in the page.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createLoop } from "../../sim/loop.js";
import { createSimHook } from "../../sim/hook.js";
import { createSystems } from "../../sim/systems.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirdata } from "../../sim/airdata.js";
import { createAutopilot } from "../../sim/autopilot.js";
import { createGround } from "../../sim/ground.js";
import { createNav } from "../../sim/nav.js";
import { FT, NM, DEG } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const VALUES = J("data/c172s-training-values.json"), CONTROLS = J("data/cockpit-controls.json"), AV = J("data/avionics.json"), W = J("data/world.json");
const P = makeParams(VALUES);
const APT = W.airports[0], PK = APT.parking[0];
const GROUND = createGround(W, createNav(W));

// the page's rig (site/v2/flight/main.js): the systems cold with the avionics, the aircraft on the ramp with the chocks
function rig(variant = "2023+") {
  const makeSys = (start, env) => createSystems(P, { controls: CONTROLS, variant, seed: 1, start, env, avionics: AV, world: W });
  const fdm = createFdm(P, { ground: GROUND, world: W, state: { x_m: PK.pos[0], z_m: PK.pos[1], hdg_deg: PK.hdg, onGround: true } });
  fdm.setChocks(true);
  const loop = createLoop({ P, sys: makeSys("cold"), fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
  const told = [];
  const hook = createSimHook({ P, loop, world: W, makeSys, onSys: (s) => told.push(s) });
  return { hook, loop, told };
}
const run = (hook, s) => { hook.pause(); return hook.step(Math.round(s * 120)); };

test("sim/hook.js is pure: it imports only sim modules, and uses no DOM, three.js, JSON, time or Math.random", () => {
  const code = fs.readFileSync(ROOT + "sim/hook.js", "utf8");
  const imports = [...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]).sort();
  assert.deepEqual(imports, ["./assist.js", "./atmosphere.js", "./engine.js", "./mission.js", "./trim.js", "./wind.js"]);
  for (const bad of ["Math.random", "Date.now", "performance.", "document.", "window.", "THREE", "require(", "fetch(", "JSON."]) assert.ok(!code.includes(bad), bad);
  assert.throws(() => createSimHook({}), /needs the params/);
  assert.throws(() => createSimHook({ P }), /needs the loop/);
});

test("pause and step: step(n) runs n steps only while paused, and two hooks from the same start give the same bits", () => {
  const A = rig(), B = rig();
  assert.equal(A.hook.paused, false);
  assert.throws(() => A.hook.step(1), /pause\(\) before step/);
  A.hook.pause(); B.hook.pause();
  assert.equal(A.hook.paused, true);
  assert.throws(() => A.hook.step(0), /step\(n\) takes/);
  const sa = A.hook.step(240), sb = B.hook.step(240);
  assert.equal(sa.steps, 240); assert.ok(Math.abs(sa.t - 2) < 1e-9);
  assert.deepStrictEqual(sa, sb);
  A.hook.resume();
  assert.equal(A.loop.paused, false);
});

test("state(): the plan's fields, on the ramp standing on three wheels with the chocks", () => {
  const { hook } = rig();
  const s = run(hook, 1);
  for (const k of ["t", "x_m", "y_m", "z_m", "alt_ft", "msl_ft", "agl_ft", "kias", "kcas", "ktas", "gs_kt", "vs_fpm", "pitch", "roll", "hdg", "trk",
    "alpha_deg", "beta_deg", "p_dps", "q_dps", "r_dps", "nz", "slip", "turn_dps", "aoa", "flaps_deg", "rpm", "thrust_n", "fuel_gal", "mass_kg", "cg_in", "steps", "seed"]) {
    assert.ok(Number.isFinite(s[k]), `${k}: ${s[k]}`);
  }
  assert.equal(s.onGround, true); assert.equal(s.chocks, true); assert.equal(s.crashed, null); assert.equal(s.horn, false);
  assert.equal(s.wheels.length, 3);
  for (const w of s.wheels) assert.ok(w.load_n > 0, `${w.id} carries`);
  assert.ok(Math.abs(s.x_m - PK.pos[0]) < 0.01 && Math.abs(s.z_m - PK.pos[1]) < 0.01, "at the parking spot");
  assert.ok(s.hdg >= 0 && s.hdg < 360);
  assert.ok(Math.abs(s.nz - 1) < 0.01, `1 g standing: ${s.nz}`);
  assert.ok(Math.abs(s.msl_ft - APT.elev_ft - s.agl_ft) < 6, "the CG above the field");
  assert.deepEqual(s.wind, { dir: 0, kt: 0 });
});

test("the air start: the systems' air start, the aircraft trimmed level hands-off at sys.air_start; it flies level for 30 s", (t) => {
  const { hook, loop, told } = rig();
  const r = hook.airStart();
  assert.ok(r.ok, r.why);
  assert.equal(told.length, 1, "the page was told of the new systems");
  const [altFt, ktas] = P.v("sys.air_start");
  const s0 = hook.state();
  assert.equal(s0.onGround, false); assert.equal(s0.chocks, false);
  assert.ok(Math.abs(s0.ktas - ktas) < 0.01 && Math.abs(s0.msl_ft - altFt) < 1, `at ${s0.ktas} KTAS, ${s0.msl_ft} ft`);
  assert.equal(loop.sys.sw["ctl.yoke"][0], 0, "hands-off in pitch: the trim wheel holds it");
  assert.equal(loop.sys.out.eng.running, true);
  let dAlt = 0, dVs = 0, dIas = 0, dRoll = 0, dHdg = 0;
  hook.pause();
  hook.step(120);
  const a0 = hook.state();
  for (let i = 0; i < 30; i++) {
    const s = hook.step(120);
    dAlt = Math.max(dAlt, Math.abs(s.alt_ft - a0.alt_ft)); dVs = Math.max(dVs, Math.abs(s.vs_fpm));
    dIas = Math.max(dIas, Math.abs(s.kias - a0.kias)); dRoll = Math.max(dRoll, Math.abs(s.roll)); dHdg = Math.max(dHdg, Math.abs(((s.hdg - a0.hdg + 540) % 360) - 180));
  }
  t.diagnostic(`air start: trim ${r.ctl.trim.toFixed(3)}, aileron ${r.ctl.aileron.toFixed(3)}, rudder ${r.ctl.rudder.toFixed(3)}, ${r.eng.rpm.toFixed(0)} RPM (the row says ${P.v("sys.air_start")[2]}); 30 s hands-off: altitude ±${dAlt.toFixed(1)} ft, |VS| ≤ ${dVs.toFixed(0)} fpm, IAS ±${dIas.toFixed(2)} kt, |roll| ≤ ${dRoll.toFixed(2)}°, heading ±${dHdg.toFixed(2)}°`);
  assert.ok(dAlt <= 20, `altitude ±${dAlt}`);
  assert.ok(dVs <= 100, `VS ${dVs}`);
  assert.ok(dIas <= 2, `IAS ±${dIas}`);
  assert.ok(dRoll <= 2 && dHdg <= 2, `roll ${dRoll}, heading ${dHdg}`);
});

test("teleports: ramp, hold-short, threshold on the ground; a 3 nm final on the glide path and a downwind at the pattern altitude, trimmed", (t) => {
  const { hook, loop } = rig();
  let s = hook.teleport("hold_27");
  assert.equal(s.onGround, true);
  const hs = APT.hold_short.find((h) => h.rwy === "27");
  // facing the runway (north, −z), the spinner tip on the line: the CG that far south of it (review F5)
  const ahead = P.v("cg.datum_x") - loop.fdm.detail().mass.cg_s[0];
  assert.ok(ahead > 1 && ahead < 4, `the spinner ${ahead} m ahead of the CG`);
  assert.ok(Math.abs(s.x_m - hs.pos[0]) < 0.01 && Math.abs(s.z_m - (hs.pos[1] + ahead)) < 0.01, `${s.x_m}, ${s.z_m}`);
  assert.ok(Math.abs(s.hdg - 0) < 0.01 || Math.abs(s.hdg - 360) < 0.01, `facing the runway (north): ${s.hdg}`);
  s = hook.teleport("rwy_27");
  assert.ok(Math.abs(s.x_m - 762) < 0.01 && Math.abs(s.hdg - 270) < 0.01);
  s = hook.teleport({ airport: "XNKL", at: "ramp" });
  const nk = W.airports.find((a) => a.ident === "XNKL").parking[0];
  assert.ok(Math.abs(s.x_m - nk.pos[0]) < 0.01 && Math.abs(s.z_m - nk.pos[1]) < 0.01 && s.onGround, "another airport's ramp");
  s = hook.teleport("ramp");
  assert.ok(Math.abs(s.x_m - PK.pos[0]) < 0.01);
  assert.throws(() => hook.teleport("moon"), /unknown teleport/);
  assert.throws(() => hook.teleport("rwy_18"), /no runway 18/);
  // a 3 nm final to 27: on the ILS's 3° path, flaps full, the IM's full-flap approach speed, descending at the path's rate
  s = hook.teleport("final_3nm_27");
  const gs = W.navaids.find((n) => n.apt === "XSDR" && n.rwy === "27").gs;   // the ILS 27 glide slope
  assert.ok(Math.abs(s.x_m - (762 + 3 * NM)) < 0.5 && Math.abs(s.z_m) < 0.5 && Math.abs(s.hdg - 270) < 0.01);
  const hWant = 600 + gs.tch_ft + (3 * NM * Math.tan(gs.angle_deg * DEG)) / FT;
  assert.ok(Math.abs(s.msl_ft - hWant) < 1, `${s.msl_ft} ft vs ${hWant}`);
  assert.equal(s.flaps_deg, P.v("flaps.max_deg"));
  const [lo, hi] = P.v("spd.approach_flaps_full");
  const s1 = run(hook, 10);
  const slope = (s1.msl_ft - s.msl_ft) / ((s.x_m - s1.x_m) / FT);
  t.diagnostic(`final 3 nm: ${s.msl_ft.toFixed(0)} ft, ${s1.kias.toFixed(1)} KIAS, VS ${s1.vs_fpm.toFixed(0)} fpm, path ${(Math.atan(-slope) / DEG).toFixed(2)}° over 10 s`);
  assert.ok(s1.kias >= lo - 1 && s1.kias <= hi + 1, `${s1.kias} KIAS`);
  assert.ok(Math.abs(Math.atan(-slope) / DEG - gs.angle_deg) < 0.2, "on the glide path");
  // the downwind of 27 (left traffic: south of the runway), heading 090 at the pattern altitude
  s = hook.teleport("downwind_27");
  const [off, kias] = P.v("sys.teleport_downwind");
  assert.ok(Math.abs(s.z_m - off) < 0.5 && Math.abs(s.x_m - 762) < 0.5 && Math.abs(s.hdg - 90) < 0.01, `${s.x_m}, ${s.z_m}, ${s.hdg}`);
  assert.ok(Math.abs(s.msl_ft - APT.tpa_ft) < 1);
  const s2 = run(hook, 10);
  assert.ok(Math.abs(s2.kias - kias) < 1.5 && Math.abs(s2.vs_fpm) < 100, `${s2.kias} KIAS, ${s2.vs_fpm} fpm`);
});

test("setState places the aircraft; trimmed: true trims there; input moves the cockpit's controls", () => {
  const { hook, loop } = rig();
  let s = hook.setState({ x_m: 100, z_m: -2000, msl_ft: 2500, hdg: 45, kias: 90, onGround: false });
  assert.ok(Math.abs(s.x_m - 100) < 1e-6 && Math.abs(s.msl_ft - 2500) < 1e-6 && Math.abs(s.hdg - 45) < 1e-6 && !s.onGround);
  assert.ok(Math.abs(s.kcas - P.kcasFromKias(90, 0)) < 0.05, `${s.kcas}`);
  s = hook.setState({ alt_ft: 3000 });
  assert.ok(Math.abs(s.msl_ft - 3000) < 0.01, "a standard day: the pressure altitude is the height");
  s = hook.setState({ agl_ft: 500 });
  assert.ok(Math.abs(s.agl_ft - 500) < 0.01);
  s = hook.setState({ trimmed: true, kias: 90, alt_ft: 4000, hdg: 180 });
  assert.ok(!s.onGround && Math.abs(s.msl_ft - 4000) < 1 && Math.abs(s.hdg - 180) < 0.01);
  assert.equal(loop.sys.out.eng.running, true, "an air start of the systems for the trim");
  const sw = hook.input({ throttle: 0.4, mixture: 0.9, trim: 0.1, park: "SET", yoke: [0.1, -0.2], pedals: [0.3, 0, 0], "lights.nav": "ON" });
  assert.equal(sw["eng.throttle"], 0.4); assert.equal(sw["eng.mixture"], 0.9); assert.equal(sw["ctl.trim"], 0.1); assert.equal(sw["ctl.park"], "SET");
  assert.deepEqual(sw["ctl.yoke"], [0.1, -0.2]); assert.equal(sw["lights.nav"], "ON");
  s = hook.setState({ x_m: 0, z_m: 120, hdg: 90, onGround: true });
  assert.ok(s.onGround && s.ktas < 0.01 && Math.abs(s.agl_ft) < 0.5);
  assert.throws(() => hook.setState(null), /needs an object/);
});

test("setState's airspeed is through the air: the asked speed in any wind, no sideslip, no climb at any pitch or bank (review F2)", (t) => {
  const { hook } = rig();
  hook.wind({ dir: 270, kt: 20 });
  const want = P.kcasFromKias(90, 0);
  const cases = [
    ["headwind", { x_m: 100, z_m: -2000, msl_ft: 2500, hdg: 270, pitch: 0, roll: 0 }],
    ["crosswind", { hdg: 0 }],
    ["tailwind, nose 10° up", { hdg: 90, pitch: 10 }],
    ["crosswind, nose 5° up, banked 30°", { hdg: 180, pitch: 5, roll: 30 }],
  ];
  const out = [];
  for (const [name, pose] of cases) {
    const s = hook.setState({ ...pose, kias: 90, onGround: false });
    const wantAlpha = Math.atan(Math.tan(s.pitch * DEG) / Math.cos(s.roll * DEG)) / DEG;
    out.push(`${name}: ${s.kcas.toFixed(3)} KCAS, β ${s.beta_deg.toFixed(4)}°, VS ${s.vs_fpm.toFixed(3)} fpm, α ${s.alpha_deg.toFixed(3)}° (pitch ${s.pitch.toFixed(1)}), GS ${s.gs_kt.toFixed(1)}`);
    assert.ok(Math.abs(s.kcas - want) < 0.01, `${name}: ${s.kcas} KCAS, asked ${want}`);
    assert.ok(Math.abs(s.beta_deg) < 1e-6, `${name}: sideslip ${s.beta_deg}`);
    assert.ok(Math.abs(s.vs_fpm) < 1e-6, `${name}: VS ${s.vs_fpm}`);
    assert.ok(Math.abs(s.alpha_deg - wantAlpha) < 1e-6, `${name}: α ${s.alpha_deg} vs ${wantAlpha}`);
  }
  t.diagnostic(out.join("; "));
  // the ground speed is the airspeed plus the wind: 20 kt of headwind at 2500 ft is the profile's (state().wind)
  const s = hook.setState({ hdg: 270, pitch: 0, roll: 0, kias: 90 });
  assert.ok(Math.abs(s.gs_kt - (s.ktas - s.wind.kt)) < 1e-6, `GS ${s.gs_kt}, TAS ${s.ktas}, wind ${s.wind.kt}`);
});

test("parked: the AoA indication is dark and the GPS track is the heading at every step, so the MFD's track-up map is the heading (review F3)", () => {
  const { hook, loop } = rig();
  for (const [k, v] of [["elec.bat", "ON"], ["elec.avn1", "ON"], ["elec.avn2", "ON"]]) loop.sys.set(k, v);
  hook.pause(); hook.step(120 * 40);   // the displays boot
  // the MFD map track-up (the setting in the systems' state, as its menu would leave it)
  const snap = loop.serialize();
  const path = [];
  (function find(o, p) { if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (k === "orient" && p.includes("map")) path.push([...p, k]); find(v, [...p, k]); } })(snap, []);
  assert.equal(path.length, 1, JSON.stringify(path));
  let o = snap; for (const k of path[0].slice(0, -1)) o = o[k];
  o.orient = "trk_up";
  hook.restore(snap);
  const tooSmall = P.v("sys.gps_trk_min_kt"), aoaMin = P.v("airdata.aoa_min_kt");
  let n = 0, lit = 0, trkOff = 0, upOff = 0, gsMax = 0, kcasMax = 0;
  for (let i = 0; i < 1200; i++) {
    const s = hook.step(1), e = loop.env, m = loop.sys.out.av && loop.sys.out.av.mfd && loop.sys.out.av.mfd.map;
    n++;
    if (loop.ad.aoa !== 0 || s.aoa !== 0) lit++;
    if (e.trk_deg !== e.hdg_deg || Math.abs(s.trk - s.hdg) > 1e-9) trkOff++;
    if (m && m.orient === "trk_up" && Math.abs(((m.up_deg - s.hdg + 540) % 360) - 180) > 1e-6) upOff++;
    gsMax = Math.max(gsMax, e.gs_kt); kcasMax = Math.max(kcasMax, loop.fdm.sens().kcas);
  }
  assert.ok(gsMax < tooSmall && kcasMax < aoaMin, `still: GS ≤ ${gsMax} kt, KCAS ≤ ${kcasMax}`);
  assert.equal(lit, 0, `the AoA lit on ${lit} of ${n} steps`);
  assert.equal(trkOff, 0, `the track left the heading on ${trkOff} of ${n} steps`);
  assert.equal(upOff, 0, `the track-up map turned away from the heading on ${upOff} steps`);
  // flying, both are the air's and the ground's again: the air start's AoA is lit, its track is the GPS's
  const r = hook.airStart();
  assert.ok(r.ok);
  const s = hook.step(120);
  assert.ok(s.aoa > 0 && s.aoa < 1 && Math.abs(s.aoa - (s.alpha_deg - P.v("airdata.aoa_deg")[0]) / (P.v("airdata.aoa_deg")[1] - P.v("airdata.aoa_deg")[0])) < 0.01, `in the air: ${s.aoa}`);
  assert.equal(s.trk, ((loop.fdm.env().trk_deg % 360) + 360) % 360);
});

test("a ground teleport stands still: throttle closed, parking brake SET, controls centred, even after a trimmed flight; at the hold the whole aircraft is on the holding side (review F5)", (t) => {
  const { hook, loop } = rig();
  const hs = APT.hold_short.find((h) => h.rwy === "27"), out = [];
  for (const [from, to] of [["final_3nm_27", "hold_27"], ["downwind_27", "rwy_27"], ["cruise_3000", "ramp"], ["final_3nm_09", { airport: "XNKL", at: "ramp" }]]) {
    hook.resume();
    hook.teleport(from);
    assert.equal(loop.sys.out.eng.running, true, `${from}: flying`);
    const s0 = hook.teleport(to), sw = loop.sys.sw;
    const name = typeof to === "string" ? to : `${to.airport} ${to.at}`;
    assert.equal(sw["eng.throttle"], 0, `${name}: the throttle closed`);
    assert.equal(sw["ctl.park"], "SET", `${name}: the parking brake`);
    assert.deepEqual([sw["ctl.yoke"], sw["ctl.pedals"]], [[0, 0], [0, 0, 0]], `${name}: hands off`);
    assert.equal(s0.chocks, false, `${name}: the chocks as they were (the trim took them out)`);
    hook.pause();
    const s = hook.step(1200);
    const moved = Math.hypot(s.x_m - s0.x_m, s.z_m - s0.z_m);
    out.push(`${from} → ${name}: ${moved.toFixed(4)} m in 10 s at ${s.rpm.toFixed(0)} RPM`);
    assert.equal(loop.sys.out.eng.running, true, `${name}: the engine still idles`);
    assert.ok(moved < 0.05 && s.gs_kt < 0.05 && s.onGround && !s.crashed, `${name}: moved ${moved} m, ${s.gs_kt} kt`);
    if (name === "hold_27") {
      // the spinner tip (X = 0: cg.datum_x ahead of the datum) projected on the way to the runway (north: −z)
      const k = loop.fdm.kin(), R = k.R_bn, ahead = P.v("cg.datum_x") - k.cg_s[0];
      const tipZ = s.z_m - (R[0][0] * ahead);   // body x → north (NED) = R[0][0]; the world's z is south
      out.push(`hold 27: the spinner ${(hs.pos[1] - tipZ).toFixed(3)} m short of the line`);
      assert.ok(tipZ >= hs.pos[1] - 0.02, `the spinner tip at z ${tipZ}, the line at ${hs.pos[1]}`);
    }
  }
  t.diagnostic(out.join("; "));
});

test("a trim that fails changes nothing: not the systems, the chocks, the controls nor the aircraft (review F1)", () => {
  // on the cold ramp with the chocks: 20 KIAS cannot be trimmed (the solver gives up near the ground)
  const A = rig();
  A.hook.pause(); A.hook.step(120);
  const sys0 = A.loop.sys, before = JSON.stringify(A.loop.serialize());
  const r = A.hook.trim({ kias: 20 });
  assert.equal(r.ok, false);
  assert.equal(A.told.length, 0, "no air start of the systems was put in");
  assert.equal(A.loop.sys, sys0, "the same systems");
  assert.equal(JSON.stringify(A.loop.serialize()), before, "the loop's whole state is as it was");
  assert.equal(A.hook.state().chocks, true);
  assert.equal(A.loop.sys.sw["ctl.park"], "SET");
  const s = A.hook.step(1200);
  assert.ok(Math.hypot(s.x_m - PK.pos[0], s.z_m - PK.pos[1]) < 0.01, "it does not drive itself away");
  // setState({ trimmed }) and the air teleports answer with state(): a failed trim throws there, and nothing changed either
  const before2 = JSON.stringify(A.loop.serialize());
  assert.throws(() => A.hook.setState({ trimmed: true, kias: 20 }), /setState\(\{ trimmed \}\): the trim failed .*nothing changed/);
  assert.equal(JSON.stringify(A.loop.serialize()), before2);
  assert.equal(A.told.length, 0); assert.equal(A.loop.sys, sys0); assert.equal(A.hook.state().chocks, true);
  // the solver holds but no throttle gives its RPM at the mixture in use (the mixture leaned to half): the fdm goes back too
  const B = rig();
  assert.ok(B.hook.airStart().ok);
  B.hook.input({ mixture: 0.5 });
  B.hook.pause(); B.hook.step(240);
  const sysB = B.loop.sys, snapB = JSON.stringify(B.loop.serialize()), sw = JSON.stringify(sysB.sw);
  const rb = B.hook.trim({ kias: 110, alt_ft: 3000 });
  assert.equal(rb.ok, false); assert.match(rb.why, /no throttle gives .* RPM at this mixture/);
  assert.equal(B.told.length, 1, "only the air start's systems");
  assert.equal(B.loop.sys, sysB);
  assert.equal(JSON.stringify(sysB.sw), sw, "no control moved");
  assert.equal(JSON.stringify(B.loop.serialize()), snapB, "the aircraft is where it was");
});

test("wind, seed, chocks, events, serialize/restore", () => {
  const { hook, loop } = rig();
  assert.equal(hook.seed(), 1, "the page's seed");
  assert.deepEqual(hook.wind({ dir: 270, kt: 10, turb: 2 }), { dir_deg: 270, kt: 10, gust_kt: 0, turb: 2 });
  hook.airStart();
  const snap = hook.serialize();
  const a = run(hook, 5);
  hook.restore(snap);
  assert.equal(hook.state().steps, 0);
  const b = run(hook, 5);
  assert.deepStrictEqual(b, { ...a, steps: b.steps, paused: b.paused });
  assert.equal(b.steps, 600);
  hook.restore(snap);
  assert.equal(hook.seed(7), 7);
  assert.equal(hook.state().seed, 7);
  assert.deepEqual(loop.fdm.wind.get(), { dir_deg: 270, kt: 10, gust_kt: 0, turb: 2 }, "the settings kept");
  const c = run(hook, 5);
  assert.notEqual(c.roll, a.roll, "another seed, other turbulence");
  assert.equal(hook.chocks(true), true); assert.equal(hook.chocks(), true); assert.equal(hook.chocks(false), false);
  // a drop onto the runway: the touchdown is the fdm's event; events() drains it
  hook.wind({ kt: 0, turb: 0 });
  hook.teleport("rwy_27");
  hook.events();
  hook.setState({ agl_ft: 1, onGround: false });   // the wheels a foot above the runway
  run(hook, 2);
  const ev = hook.events();
  assert.ok(ev.some((e) => e.kind === "touchdown" && e.src === "fdm"), JSON.stringify(ev.map((e) => e.kind)));
  assert.deepEqual(hook.events(), []);
  assert.throws(() => hook.restore({ v: 9 }), /version 9/);
});
