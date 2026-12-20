// node --test tests/sim/ : sim/trim.js, Newton trim on the fdm's own accelerations: level, climb, glide, turn, and the
// scripted test pilot tests/sim/lib/pilot.mjs, and the first, uncalibrated performance numbers next to the IM's
// (docs/flight-contract.md «Phase 4, F8», ق93–ق95).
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
// the IM's performance points are at sea level, below every place in the world: a ground 2 km down (no ground effect)
const DEEP = { at: () => ({ h_m: -2000, n_w: [0, 1, 0], surf: "paved", area: null }), height: () => -2000 };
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
    // 80 KIAS with flaps 30 descends 400 fpm: level there needs more than full throttle at 2550 lb (review R6, TODO-VERIFY)
    for (const [kias, flaps, vs] of [[65, 0, 0], [90, 0, 0], [120, 0, 0], [70, 10, 0], [65, 30, 0], [80, 30, -400]]) cases.push({ kias, flaps_deg: flaps, vs_fpm: vs, load });
  }
  const f = mk();
  for (const c of cases) {
    const r = trim(P, f, { ...c, alt_ft: 3000, ...AWAY });
    const tag = `${c.kias} KIAS flaps ${c.flaps_deg} ${c.load === FWD ? "fwd" : c.load === AFT ? "aft" : "default"} CG`;
    assert.ok(r.ok, `${tag}: ${r.why}`);
    assert.ok(r.residual < 1e-7 && r.iterations <= 12, `${tag}: ${r.residual} in ${r.iterations}`);
    near(r.kias, c.kias, 1e-6, `${tag}: speed`);
    near(r.vs_fpm, c.vs_fpm, 1e-4, `${tag}: the flight path`);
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

test("the trim balances the mean wind: the fdm's turbulence and gusts change nothing in it and are left as they were (review R4)", () => {
  const go = (w) => {
    const f = mk({ seed: 4 });
    f.wind.set(w);
    for (let i = 0; i < 120; i++) f.step(H, {});   // the turbulence and the gust timeline have a state by now
    const w0 = f.wind.serialize();
    const r = trim(P, f, { kias: 90, alt_ft: 4000, hdg_deg: 120, ...AWAY });
    return { f, r, w0 };
  };
  const calm = go({ dir_deg: 300, kt: 25 }), rough = go({ dir_deg: 300, kt: 25, gust_kt: 12, turb: 2 });
  assert.ok(calm.r.ok && rough.r.ok, `${calm.r.why} / ${rough.r.why}`);
  assert.notDeepEqual(rough.w0.x, [0, 0, 0], "turbulence is running");
  assert.deepEqual(rough.r, calm.r, "the same trim, bit for bit");
  assert.deepEqual(rough.f.wind.serialize(), rough.w0, "the wind's state is untouched");
  // steady in the mean air; the instant's air (turbulence) is what the fdm's sensors see
  const d = rough.f.deriv({}, { meanWind: true });
  for (const x of [...d.dv_b, ...d.dw_b]) assert.ok(Math.abs(x) < 1e-6, `steady in the mean wind: ${x}`);
  assert.ok(Math.abs(rough.f.sens().kcas - rough.r.kcas) > 0.01, "the sensors see the turbulence of the moment");
});

test("a coordinated turn in a 25 kt wind is steady in the air: 60 s hands off within 10 ft and 0.5 kt (review R3)", () => {
  for (const [bank, hdg] of [[30, 120], [-30, 300], [45, 30]]) {
    const f = mk();
    f.wind.set({ dir_deg: 300, kt: 25 });   // above the boundary layer at 4000 ft (the ground 600 ft): the same wind all round
    const r = trim(P, f, { kias: 90, alt_ft: 4000, bank_deg: bank, hdg_deg: hdg, ...AWAY });
    assert.ok(r.ok, `${bank}°: ${r.why}`);
    // the air-relative acceleration vanishes; the one over the ground is the turning of the wind in body axes
    const d = f.deriv({}, { meanWind: true }), w = f.kin().w_b, wb = d.wind_b;
    const air = [d.dv_b[0] + w[1] * wb[2] - w[2] * wb[1], d.dv_b[1] + w[2] * wb[0] - w[0] * wb[2], d.dv_b[2] + w[0] * wb[1] - w[1] * wb[0]];
    for (const x of air) assert.ok(Math.abs(x) < 1e-6, `${bank}°: air-relative ${x}`);
    assert.ok(Math.hypot(...d.dv_b) > 0.5, `${bank}°: the ground-relative velocity turns: ${Math.hypot(...d.dv_b)} m/s²`);
    const e0 = f.env();
    let dAlt = 0, dV = 0, dPhi = 0, dPsi = 0;
    for (let i = 0; i < 60 * 120; i++) {
      f.step(H, { ctl: r.ctl, eng: r.eng });
      const e = f.env();
      dAlt = Math.max(dAlt, Math.abs(e.msl_ft - e0.msl_ft));
      dV = Math.max(dV, Math.abs(e.kcas - e0.kcas));
      dPhi = Math.max(dPhi, Math.abs(e.roll_deg - e0.roll_deg));
      dPsi = Math.max(dPsi, Math.abs(((((e.hdg_deg - e0.hdg_deg - r.turn_dps * f.t) % 360) + 540) % 360) - 180));
    }
    assert.ok(dAlt < 10 && dV < 0.5 && dPhi < 1 && dPsi < 2, `${bank}°: ${[dAlt, dV, dPhi, dPsi].map((x) => x.toFixed(3))}`);
    assert.deepEqual(f.events(), []);
  }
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

test("a trim that needs more than a control's travel says which control is at its stop (review R7)", () => {
  const f = createFdm(P, { af: AF, ground: DEEP });
  const tg = { kias: 60, alt_ft: 0, vs_fpm: -500 };   // slow, flaps up: the trim wheel near its nose-up stop already wings level
  const level = trim(P, f, tg);
  assert.ok(level.ok && level.ctl.trim > 0.7 && level.ctl.trim < 1, `${level.why} ${level.ctl.trim}`);
  const steep = trim(P, f, { ...tg, bank_deg: 30 });
  assert.equal(steep.ok, false);
  assert.match(steep.why, /^trim at its stop \(1\)/, steep.why);
});

test("a level flight the engine cannot give is not a trim: beyond full throttle or above engine.rpm_max (review R6)", () => {
  const f = createFdm(P, { af: AF, ground: DEEP });
  const s0 = f.serialize();
  const fast = trim(P, f, { kias: 140, alt_ft: 0 });
  assert.equal(fast.ok, false);
  assert.match(fast.why, /^beyond the engine/, fast.why);
  assert.ok(fast.eng.rpm > fast.rpm_full, `${fast.eng.rpm} > ${fast.rpm_full}`);
  assert.deepEqual(f.serialize(), s0, "restored");
  const redline = trim(P, f, { kias: 132, alt_ft: 0 });   // past engine.rpm_max (about 130 KIAS since F10), short of full throttle
  assert.equal(redline.ok, false);
  assert.match(redline.why, /^above engine\.rpm_max/, redline.why);
  assert.ok(redline.eng.rpm > P.v("engine.rpm_max") && redline.eng.rpm < redline.rpm_full);
  const high = trim(P, f, { kias: 120, alt_ft: 8000 });
  assert.equal(high.ok, false, "thin air: full throttle gives less");
  assert.match(high.why, /^beyond the engine/, high.why);
  const ok = trim(P, f, { kias: 120, alt_ft: 0 });
  assert.ok(ok.ok && ok.eng.rpm < ok.rpm_full && ok.rpm_full > 0, `${ok.why} ${ok.eng.rpm} ${ok.rpm_full}`);
  assert.equal(trim(P, f, { alt_ft: 4000, power: { rpm: 2400 }, free: "speed" }).rpm_full, null, "only with the power free");
});

test("a misuse or a failure leaves the fdm exactly as it was, the target's load and the pending events too (review R8)", () => {
  const f = mk({ state: { x_m: 0, z_m: -3000, msl_m: 1500, hdg_deg: 90, v_b: [60, 0, 2] } });
  f.step(H, {});
  f.step(H, { ctl: { flaps_deg: 30 } });   // flaps out above their speed: an event waiting to be drained
  const s0 = f.serialize();
  const load = { front_lb: [250, 250], rear_lb: 300, bag_lb: [100, 0] };
  assert.throws(() => trim(P, f, { alt_ft: 3000, load, ...AWAY }), /kcas, kias or ktas/);
  assert.deepEqual(f.serialize(), s0, "the target's load did not stay behind");
  const slow = trim(P, f, { kias: 30, alt_ft: 3000, load, ...AWAY });
  assert.equal(slow.ok, false);
  assert.deepEqual(f.serialize(), s0);
  assert.deepEqual(f.events().map((e) => e.kind), ["flap_overspeed"], "the pending event survives the failed trim");
  // a plain restore still clears them (loading a saved flight)
  f.step(H, { ctl: { flaps_deg: 0 } }); f.step(H, { ctl: { flaps_deg: 30 } });
  f.restore(s0);
  assert.deepEqual(f.events(), []);
});

// the extremes of x(t) between its sign changes, after t0: { done, running } (running: the half-cycle still going at the
// end, its extreme so far; a growing motion shows there first)
function halfCycles(samples, t0) {
  const done = [];
  let cur = null;
  for (const [t, x] of samples) {
    if (t < t0 || x === 0) continue;
    const sg = Math.sign(x);
    if (!cur || sg !== cur.sg) { if (cur) done.push(cur); cur = { sg, t, x }; } else if (Math.abs(x) > Math.abs(cur.x)) { cur.t = t; cur.x = x; }
  }
  return { done, running: cur };
}

test("60 s hands off from a trim stays there; after a pitch pulse it comes back (short period in 2 s, a damped phugoid)", (tt) => {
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
  const sv = [];
  for (let i = 0; i < 90 * 120; i++) {
    const t = f.t;
    f.step(H, { ctl: { ...r.ctl, elevator: t < 1 ? 0.1 : 0 }, eng: r.eng });
    const q = f.sens().w_b[1], e = f.env();
    if (Math.abs(q) > qMax) qMax = Math.abs(q);
    if (f.t > 2.95 && f.t < 3.05) q2 = Math.max(q2, Math.abs(q));
    dAlt = Math.max(dAlt, Math.abs(e.msl_ft - e0.msl_ft));
    dV = Math.max(dV, Math.abs(e.kcas - e0.kcas));
    sv.push([f.t, e.kcas - e0.kcas]);
  }
  assert.ok(q2 < 0.1 * qMax, `the pitch rate 2 s after the pulse: ${q2} of ${qMax}`);
  assert.ok(dAlt < 100 && dV < 8, `the phugoid: ${dAlt} ft, ${dV} kt`);
  // the phugoid's envelope (review R5: one sample at 90 s can pass at a lucky phase): every speed half-cycle within the 90 s
  // is smaller than the one before, and the last full cycle is less than 0.6 of the first. Past about 95 s the spiral mode
  // (next test) takes over the hands-off aircraft, so the window ends at 90 s.
  const { done: hc, running } = halfCycles(sv, 2);
  assert.ok(hc.length >= 6, `${hc.length} half-cycles in 90 s`);
  const all = [...hc, running];
  for (let k = 1; k < all.length; k++) assert.ok(Math.abs(all[k].x) < Math.abs(all[k - 1].x), `half-cycle ${k}: ${all[k].x} after ${all[k - 1].x}`);
  const last = hc.length - 1 - ((hc.length - 1) % 2);
  assert.ok(Math.abs(hc[last].x) < 0.6 * Math.abs(hc[0].x), `${hc[last].x} of ${hc[0].x}`);
  const period = (2 * (hc[last].t - hc[0].t)) / last, ratio = Math.pow(Math.abs(hc[last].x / hc[0].x), 2 / last);
  const V = trim(P, mk(), { kias: 90, alt_ft: 4000, ...AWAY }).ktas * KT;
  tt.diagnostic(`phugoid: period ${period.toFixed(1)} s (π√2·V/g = ${((Math.PI * Math.SQRT2 * V) / G0).toFixed(1)} s), amplitude ratio per cycle ${ratio.toFixed(2)}, speed half-cycles ${JSON.stringify(hc.map((h) => [+h.t.toFixed(1), +h.x.toFixed(2)]))}`);
});

test("the spiral mode, hands off after a small aileron pulse: measured and printed (review R5; F10 sets its bound)", (tt) => {
  const f = mk();
  const r = trim(P, f, { kias: 90, alt_ft: 4000, ...AWAY });
  const roll = [];
  for (let i = 0; i < 80 * 120; i++) {
    const t = f.t;
    f.step(H, { ctl: { ...r.ctl, aileron: r.ctl.aileron + (t < 1 ? 0.02 : 0) }, eng: r.eng });
    if (i % 120 === 119) roll.push([f.t, f.env().roll_deg]);
  }
  // after the roll mode and the dutch roll have died out (20 s) the bank follows one exponential: a least-squares line
  // through ln|φ| from 20 to 80 s; its slope gives the time to double (divergent) or to half (convergent)
  const pts = roll.filter(([t]) => t >= 20).map(([t, p]) => [t, Math.log(Math.abs(p))]);
  const n = pts.length, mt = pts.reduce((a, p) => a + p[0], 0) / n, ml = pts.reduce((a, p) => a + p[1], 0) / n;
  const k = pts.reduce((a, p) => a + (p[0] - mt) * (p[1] - ml), 0) / pts.reduce((a, p) => a + (p[0] - mt) ** 2, 0);
  const resid = Math.max(...pts.map(([t, l]) => Math.abs(l - (ml + k * (t - mt)))));
  assert.ok(resid < 0.15, `one mode: ln|φ| within ${resid} of a line`);
  assert.ok(roll.every(([, p]) => p > 0), "the bank keeps its side");
  const t2 = Math.LN2 / Math.abs(k);
  tt.diagnostic(`spiral: ${k > 0 ? "divergent, time to double" : "convergent, time to half"} ${t2.toFixed(1)} s; bank ${[20, 40, 60, 80].map((s) => roll.find(([t]) => t >= s - 1e-6)[1].toFixed(2)).join(" → ")}° at 20/40/60/80 s`);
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

// F8's first look with wide bounds; since F10 the plan's tolerances are in tests/sim/fdm_calibration.test.mjs
test("the performance numbers next to the IM with wide bounds (stall, horn, Vy climb, best glide, cruise)", (t) => {
  const f = createFdm(P, { af: AF, ground: DEEP });
  const idle = { throttle: 0, mixture: 1 };
  // stall: the slowest steady glide at idle with no stalled wing strip, 2550 lb at the forward CG, elevator free
  const stalled = (kcas, flaps) => {
    const r = trim(P, f, { kcas, alt_ft: 3000, flaps_deg: flaps, load: FWD, power: idle, handsOff: false });
    return !r.ok || r.stalled.l || r.stalled.r;
  };
  const horn = (kcas, flaps) => {
    const r = trim(P, f, { kcas, alt_ft: 3000, flaps_deg: flaps, load: FWD, power: idle, handsOff: false });
    return !r.ok || r.horn;
  };
  const edge = (fn, lo, hi) => { for (let i = 0; i < 14; i++) { const m = 0.5 * (lo + hi); if (fn(m)) lo = m; else hi = m; } return hi; };
  const out = {};
  for (const fl of [0, 10, 30]) {
    const vs = edge((k) => stalled(k, fl), 30, 80), vh = edge((k) => horn(k, fl), vs, vs + 30);
    out[`stall_kcas_flaps${fl}`] = +vs.toFixed(1);
    out[`horn_margin_kt_flaps${fl}`] = +(vh - vs).toFixed(1);
    near(vs, P.v(`stall.vs_kcas_flaps${fl}`), 8, `flaps ${fl}: the stall in the right region`);
    assert.ok(vh > vs, "the horn sounds before the stall");
  }
  // Vy: 74 KIAS, full throttle, full rich, sea level ISA, 2550 lb
  const vy = trim(P, f, { kias: P.v("spd.vy_sl"), alt_ft: 0, load: FWD, power: { throttle: 1, mixture: 1 } });
  assert.ok(vy.ok, vy.why);
  out.vy_roc_fpm = Math.round(vy.vs_fpm);
  out.vy_rpm = Math.round(vy.eng.rpm);
  assert.ok(vy.vs_fpm > 400 && vy.vs_fpm < 1200, `Vy climb ${vy.vs_fpm}`);
  // best glide: engine off, the propeller windmilling (mixture cut off), 2550 lb, 1 kt steps
  let best = null;
  for (let k = 55; k <= 90; k++) {
    const r = trim(P, f, { kias: k, alt_ft: 6000, load: FWD, power: { throttle: 0, mixture: 0 } });
    if (!r.ok) continue;
    const ratio = -1 / Math.tan(r.gamma_deg * DEG);
    if (!best || ratio > best.ratio) best = { kias: k, ratio, rpm: r.eng.rpm };
  }
  out.best_glide_kias = best.kias;
  out.glide_nm_per_1000ft = +((best.ratio * 1000) / 6076.12).toFixed(2);
  out.windmill_rpm = Math.round(best.rpm);
  assert.ok(best.kias > 55 && best.kias < 90 && best.ratio > 5, JSON.stringify(best));
  // cruise: every row of the IM's table, level at its RPM and pressure altitude, standard day, 2550 lb
  const rows = P.v("perf.cruise_table").map(([alt, rpm, , ktas]) => {
    const r = trim(P, f, { alt_ft: alt, power: { rpm }, free: "speed", load: FWD });
    assert.ok(r.ok, `${alt} ft ${rpm} RPM: ${r.why}`);
    return r.ktas - ktas;
  });
  out.cruise_ktas_err_mean = +(rows.reduce((s, x) => s + x, 0) / rows.length).toFixed(1);
  // the maximum level speed at sea level: where the RPM level flight needs reaches what full throttle gives (review R6)
  const need = (kcas) => trim(P, f, { kcas, alt_ft: 0, load: FWD });
  let lo = 100, hi = 160;
  for (let i = 0; i < 14; i++) { const m = 0.5 * (lo + hi), r = need(m); if (r.eng.rpm < r.rpm_full) lo = m; else hi = m; }
  const vmax = need(lo);
  out.vmax_sl_ktas = +vmax.ktas.toFixed(1);
  out.vmax_sl_rpm = Math.round(vmax.eng.rpm);
  assert.ok(Math.abs(vmax.ktas - P.v("spd.max_sl")) < 20, `maximum level speed ${vmax.ktas} KTAS`);
  out.cruise_ktas_err_range = [+Math.min(...rows).toFixed(1), +Math.max(...rows).toFixed(1)];
  assert.ok(rows.every((x) => Math.abs(x) < 20), JSON.stringify(rows));
  t.diagnostic(`model: ${JSON.stringify(out)}`);
  const im = { stall_kcas: [0, 10, 30].map((fl) => P.v(`stall.vs_kcas_flaps${fl}`)), horn_margin_kt: P.v("stall.warning_margin"),
    vy_roc_fpm: P.v("perf.roc_sl"), best_glide_kias: P.v("spd.best_glide"), glide_nm_per_1000ft: P.v("glide.nm_per_1000ft"), cruise_ktas_err: 0,
    vmax_sl_ktas: P.v("spd.max_sl"), rpm_max: P.v("engine.rpm_max") };
  t.diagnostic(`IM: ${JSON.stringify(im)}`);
});
