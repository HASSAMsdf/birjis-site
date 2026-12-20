// node --test tests/sim/ : sim/trim.js, Newton trim on the fdm's own accelerations: level, climb, glide, turn, and the
// scripted test pilot tests/sim/lib/pilot.mjs (docs/flight-contract.md «Phase 4, F8», ق93–ق94).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirframe, massProps } from "../../sim/airframe.js";
import { trim } from "../../sim/trim.js";
import { createNav } from "../../sim/nav.js";
import { createGround } from "../../sim/ground.js";
import { createEngine } from "../../sim/engine.js";
import { FT, DEG, G0, KT } from "../../sim/atmosphere.js";
import { createPilot } from "./lib/pilot.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const GROUND = createGround(WORLD, createNav(WORLD));
const AF = createAirframe(P);
const ENGINE = createEngine(P);
const H = 1 / 120;
const XSDR = WORLD.airports.find((a) => a.ident === "XSDR");
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const mk = (o = {}) => createFdm(P, { af: AF, ground: GROUND, world: WORLD, ...o });
const AWAY = { x_m: 0, z_m: -3000 };   // 3 km north of XSDR's runway, the ground there at 600 ft

// a loading of this weight and CG from two stations (front seats shared, rear seat, baggage area A), full fuel
function loadingFor(weight_lb, cg_in, a, b) {
  const L = (k) => ({ front_lb: [(k.f || 0) / 2, (k.f || 0) / 2], rear_lb: k.r || 0, bag_lb: [k.b || 0, 0] });
  const mom = (k) => { const m = massProps(AF, P, L(k)); return [m.weight_lb, m.weight_lb * m.cg_in]; };
  const [w0, m0] = mom({}), [wa, ma] = mom({ [a]: 1 }), [wb, mb] = mom({ [b]: 1 });
  const A = [[wa - w0, wb - w0], [ma - m0, mb - m0]], r = [weight_lb - w0, weight_lb * cg_in - m0];
  const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  const load = L({ [a]: (r[0] * A[1][1] - A[0][1] * r[1]) / det, [b]: (A[0][0] * r[1] - r[0] * A[1][0]) / det });
  const m = massProps(AF, P, load);
  near(m.weight_lb, weight_lb, 1e-6, "loading weight"); near(m.cg_in, cg_in, 1e-6, "loading CG");
  assert.ok(m.inEnvelope, `${weight_lb} lb at ${cg_in} in is inside the IM envelope`);
  return load;
}
const MTOW = P.v("weight.max_takeoff");
const FWD = loadingFor(MTOW, P.v("cg.fwd_2550_in"), "f", "r");          // 2550 lb at the forward limit (the IM's stall case)
const AFT = loadingFor(2400, P.v("cg.aft_in") - 0.3, "r", "b");          // near the aft limit

test("the module is pure: no DOM, three.js, JSON import, time or Math.random", () => {
  const code = fs.readFileSync(ROOT + "sim/trim.js", "utf8");
  for (const bad of ["Math.random", "Date.now", "performance.", "document.", "window.", "THREE", "require(", "fetch(", ".json\""]) assert.ok(!code.includes(bad), bad);
  const imports = [...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]).sort();
  assert.deepEqual(imports, ["./atmosphere.js", "./engine.js", "./vec.js"]);
});

test("trims converge at several speeds, flap settings and CGs: the fdm's accelerations vanish, the controls inside travel", () => {
  const cases = [];
  for (const load of [FWD, undefined, AFT]) {
    for (const [kias, flaps] of [[65, 0], [90, 0], [120, 0], [70, 10], [65, 30], [80, 30]]) cases.push({ kias, flaps_deg: flaps, load });
  }
  const f = mk();
  for (const c of cases) {
    const r = trim(P, f, { ...c, alt_ft: 3000, ...AWAY });
    const tag = `${c.kias} KIAS flaps ${c.flaps_deg} ${c.load === FWD ? "fwd" : c.load === AFT ? "aft" : "default"} CG`;
    assert.ok(r.ok, `${tag}: ${r.why}`);
    assert.ok(r.residual < 1e-7 && r.iterations <= 12, `${tag}: ${r.residual} in ${r.iterations}`);
    near(r.kias, c.kias, 1e-6, `${tag}: speed`);
    near(r.vs_fpm, 0, 1e-4, `${tag}: level`);
    for (const k of ["trim", "aileron", "rudder"]) assert.ok(Math.abs(r.ctl[k]) <= 1, `${tag}: ${k} ${r.ctl[k]}`);
    assert.equal(r.ctl.elevator, 0, "hands off");
    assert.ok(!r.stalled.l && !r.stalled.r, `${tag}: not stalled`);
    // the fdm is left in that state and it is steady there
    const d = f.deriv({});
    for (const x of [...d.dv_b, ...d.dw_b]) assert.ok(Math.abs(x) < 1e-6, `${tag}: steady ${x}`);
    near(f.env().kcas, r.kcas, 1e-9, `${tag}: the fdm flies it`);
  }
  // more nose-up trim for slower flight and for a forward CG (static stability)
  const tr = (kias, load) => trim(P, mk(), { kias, alt_ft: 3000, load, ...AWAY }).ctl.trim;
  assert.ok(tr(65, FWD) > tr(90, FWD) && tr(90, FWD) > tr(120, FWD), "trim against speed");
  assert.ok(tr(90, FWD) > tr(90, AFT), "trim against CG");
});

test("climb, glide, a held RPM and a coordinated turn; the elevator mode; the same target gives the same bits", () => {
  const f = mk();
  const climb = trim(P, f, { kias: 75, alt_ft: 3000, vs_fpm: 500, ...AWAY });
  assert.ok(climb.ok, climb.why);
  near(climb.vs_fpm, 500, 1e-4, "climb rate");
  assert.ok(climb.eng.rpm > trim(P, mk(), { kias: 75, alt_ft: 3000, ...AWAY }).eng.rpm, "more power to climb");
  const glide = trim(P, f, { kias: 70, alt_ft: 5000, power: { throttle: 0, mixture: 0 }, ...AWAY });
  assert.ok(glide.ok && glide.vs_fpm < -300 && glide.eng.thrust_n < 0, `windmilling glide ${glide.vs_fpm} fpm, ${glide.eng.thrust_n} N`);
  const rpm = trim(P, f, { alt_ft: 4000, power: { rpm: 2400 }, free: "speed", ...AWAY });
  assert.ok(rpm.ok && rpm.ktas > 80 && rpm.ktas < 140, `${rpm.ktas} KTAS at 2400 RPM`);
  near(rpm.eng.rpm, 2400, 0, "the RPM held");
  for (const bank of [-30, 30, 45]) {
    const t = trim(P, f, { kias: 95, alt_ft: 4000, bank_deg: bank, hdg_deg: 120, ...AWAY });
    assert.ok(t.ok, `${bank}°: ${t.why}`);
    const V = t.ktas * KT;
    near(t.turn_dps, (G0 * Math.tan(bank * DEG)) / V / DEG, 0.02 * Math.abs(t.turn_dps), `${bank}°: turn rate = g tan φ / V`);
    // level and steady: the specific force is g up plus the centripetal V ψ̇, exactly; about 1/cos φ of g (the Euler bank
    // of a coordinated turn is a little less than the bank of the lift when the nose is up)
    const fb = f.sens().f_b;
    near(Math.hypot(...fb) / G0, Math.hypot(1, (V * t.turn_dps * DEG) / G0), 1e-6, `${bank}°: the specific force`);
    near(t.nz, 1 / Math.cos(bank * DEG), 0.02, `${bank}°: load factor`);
    assert.ok(Math.abs(fb[1]) < 1e-6, "the ball centred");
  }
  const el = trim(P, f, { kias: 100, alt_ft: 3000, handsOff: false, trim: 0.1, ...AWAY });
  assert.ok(el.ok && el.ctl.trim === 0.1 && el.ctl.elevator !== 0, JSON.stringify(el.ctl));
  const a = trim(P, mk(), { kias: 88, alt_ft: 3500, bank_deg: 20, flaps_deg: 10, ...AWAY });
  const b = trim(P, mk(), { kias: 88, alt_ft: 3500, bank_deg: 20, flaps_deg: 10, ...AWAY });
  assert.deepEqual(a, b);
});

test("failures leave the fdm as it was: below the terrain, slower than the stall, a bad target", () => {
  const f = mk({ state: { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 90, v_b: [50, 0, 3] } });
  const s0 = f.serialize();
  const low = trim(P, f, { kias: 90, alt_ft: 0, ...AWAY });
  assert.equal(low.ok, false);
  assert.match(low.why, /terrain/);
  const slow = trim(P, f, { kias: 30, alt_ft: 3000, load: FWD, ...AWAY });
  assert.equal(slow.ok, false, "no steady flight at 30 KIAS flaps up");
  assert.deepEqual(f.serialize(), s0);
  assert.throws(() => trim(P, f, { kias: 90 }), /alt_ft/);
  assert.throws(() => trim(P, f, { alt_ft: 3000, power: { rpm: 2300 }, free: "power" }), /free power/);
});

test("60 s hands off from a trim stays there; after a pitch pulse it comes back (short period in 2 s, a damped phugoid)", () => {
  for (const tg of [{ kias: 90, alt_ft: 4000 }, { kias: 65, alt_ft: 3000, flaps_deg: 30 }, { kias: 95, alt_ft: 4000, bank_deg: 20 }, { kias: 74, alt_ft: 3000, power: { throttle: 1, mixture: 1 } }]) {
    const f = mk();
    const r = trim(P, f, { ...tg, ...AWAY });
    assert.ok(r.ok, r.why);
    const e0 = f.env();
    let dAlt = 0, dV = 0, dPhi = 0, dPsi = 0;
    for (let i = 0; i < 60 * 120; i++) {
      f.step(H, { ctl: r.ctl, eng: r.eng });
      const e = f.env();
      dAlt = Math.max(dAlt, Math.abs(e.msl_ft - e0.msl_ft - (r.vs_fpm * f.t) / 60));
      dV = Math.max(dV, Math.abs(e.kcas - e0.kcas));
      dPhi = Math.max(dPhi, Math.abs(e.roll_deg - e0.roll_deg));
      dPsi = Math.max(dPsi, Math.abs(((e.hdg_deg - e0.hdg_deg - r.turn_dps * f.t + 540) % 360) - 180));
    }
    // a climb at full throttle drifts a little: the air thins as it climbs and the thrust is held
    assert.ok(dAlt < 10 && dV < 0.5 && dPhi < 1 && dPsi < 2, `${JSON.stringify(tg)}: ${[dAlt, dV, dPhi, dPsi].map((x) => x.toFixed(3))}`);
    assert.deepEqual(f.events(), []);
  }
  // the pitch pulse: 0.1 of elevator for 1 s
  const f = mk();
  const r = trim(P, f, { kias: 90, alt_ft: 4000, ...AWAY });
  const e0 = f.env();
  let qMax = 0, q2 = 0, dAlt = 0, dV = 0;
  for (let i = 0; i < 90 * 120; i++) {
    const t = f.t;
    f.step(H, { ctl: { ...r.ctl, elevator: t < 1 ? 0.1 : 0 }, eng: r.eng });
    const q = f.sens().w_b[1], e = f.env();
    if (Math.abs(q) > qMax) qMax = Math.abs(q);
    if (f.t > 2.95 && f.t < 3.05) q2 = Math.max(q2, Math.abs(q));
    dAlt = Math.max(dAlt, Math.abs(e.msl_ft - e0.msl_ft));
    dV = Math.max(dV, Math.abs(e.kcas - e0.kcas));
  }
  assert.ok(q2 < 0.1 * qMax, `the pitch rate 2 s after the pulse: ${q2} of ${qMax}`);
  assert.ok(dAlt < 100 && dV < 8, `the phugoid: ${dAlt} ft, ${dV} kt`);
  const e = f.env();
  assert.ok(Math.abs(e.kcas - e0.kcas) < 0.6 * dV && Math.abs(e.msl_ft - e0.msl_ft) < 0.6 * dAlt, "damped after 90 s");
});

test("the pilot holds a new heading and speed, and lands on runway 27 with the flare law", (t) => {
  const f = mk();
  const r = trim(P, f, { kias: 90, alt_ft: 4000, ...AWAY });
  const target = P.kcasFromKias(80, 0);
  const pilot = createPilot({ kcas: target, hdg_deg: 60, ff: r.ctl });
  const ctl = { ...r.ctl };
  for (let i = 0; i < 90 * 120; i++) { Object.assign(ctl, pilot.step(H, f)); f.step(H, { ctl, eng: r.eng }); }
  const s = f.env();
  near(s.kcas, target, 0.5, "speed held");
  near(s.hdg_deg, 60, 0.5, "heading held");
  near(s.roll_deg, 0, 0.5, "wings level");
  assert.ok(Math.abs(f.sens().f_b[1]) < 0.02, "ball centred");
  assert.deepEqual(f.events(), []);

  // the approach to runway 27: flaps 30, 65 KIAS, 500 fpm down, aimed 300 m past the threshold; idle and flare at 20 ft
  const thr = XSDR.runways[0].ends.find((e) => e.id === "27").thr;
  const tg = { kias: 65, flaps_deg: 30, vs_fpm: -500, hdg_deg: 270, alt_ft: XSDR.elev_ft + 500 };
  const g0 = trim(P, mk(), { ...tg, x_m: thr[0] + 2000, z_m: thr[1] }).gamma_deg;
  const x0 = thr[0] - 300 + (500 * FT) / Math.tan(-g0 * DEG);
  const g = mk();
  const a = trim(P, g, { ...tg, x_m: x0, z_m: thr[1] });
  assert.ok(a.ok, a.why);
  const p = createPilot({ kcas: a.kcas, rwy: { thr, hdg_deg: 270 }, ff: a.ctl, flare_ft: 20, tau_s: 3 });
  const c = { ...a.ctl };
  let eng = a.eng, idle = false, td = null;
  const ev = [];
  for (let i = 0; i < 150 * 120 && !g.crashed; i++) {
    const e = g.env();
    if (e.agl_ft < 20) idle = true;
    if (idle) {
      const rpm = ENGINE.steadyRpm({ throttle: 0, mixture: 1, rho: e.rho, tas_ms: e.tas_ms });
      eng = { thrust_n: ENGINE.propThrust(rpm, e.tas_ms, e.rho), torque_nm: ENGINE.propTorque(rpm, e.tas_ms, e.rho), rpm };
    }
    Object.assign(c, p.step(H, g));
    if (td) c.brake_l = c.brake_r = 0.6;
    g.step(H, { ctl: c, eng });
    for (const x of g.events()) { ev.push(x); if (x.kind === "touchdown") td = x; }
    if (td && g.env().gs_kt < 1) break;
  }
  assert.equal(g.crashed, null);
  assert.ok(td, JSON.stringify(ev));
  assert.deepEqual(ev.map((x) => x.kind), ["touchdown"], "no hard landing, no bounce, no excursion");
  assert.equal(td.rwy, "27");
  assert.ok(td.sink_fps < P.v("limit.sink_fps"), `sink ${td.sink_fps} fps`);
  assert.ok(td.wheel !== "nose" && td.pitch_deg > 0, `on the mains first, nose up: ${td.wheel} ${td.pitch_deg}°`);
  assert.ok(Math.abs(td.cl_dev_m) < 3 && td.x_from_thr_m > 0 && td.x_from_thr_m < 600, `${td.cl_dev_m} m, ${td.x_from_thr_m} m`);
  const end = g.env();
  assert.ok(end.gs_kt < 1 && end.onGround, "stopped on the runway");
  assert.ok(Math.abs(end.z_m - thr[1]) < XSDR.runways[0].width_m / 2 && end.x_m > XSDR.runways[0].a[0], `${end.x_m}, ${end.z_m}`);
  const r1 = (x) => +x.toFixed(1);
  t.diagnostic(`touchdown: ${JSON.stringify({ wheel: td.wheel, sink_fps: r1(td.sink_fps), kias: r1(td.kias), pitch_deg: r1(td.pitch_deg), x_from_thr_m: r1(td.x_from_thr_m), cl_dev_m: r1(td.cl_dev_m), stop_x_m: r1(end.x_m), t_s: r1(g.t) })}`);
});
