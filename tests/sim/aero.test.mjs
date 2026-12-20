// node --test tests/sim/ : sim/aero.js, the aerodynamic and propeller loads (contract «sim/aero.js», decisions ق81–ق84).
// Plan §3 tests: the CL curve to the break, CLmax per flap, the post-stall drop, symmetry, derivative signs by finite
// differences (test 17), ground effect against ge.reduction_table (test 21), no NaN all round. The coefficients are game
// values (F10 calibrates them): these tests check shapes and signs, not the aircraft's numbers.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createAirframe, massProps } from "../../sim/airframe.js";
import { aeroLoads, helmbold, camberTheory, flapTheory, geFactor, PROP_SPIN } from "../../sim/aero.js";
import { air, DEG } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const JSON0 = JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8"));
const P = makeParams(JSON0);
const v = (id) => P.v(id);
const af = createAirframe(P), mp = massProps(af, P);
const A0 = air(0);
const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
// an airframe built from the rows with some of them replaced (to switch one effect off)
const withRows = (over) => { const J = JSON.parse(JSON.stringify(JSON0)); for (const r of J.values) if (r.id in over) r.value = over[r.id]; const Q = makeParams(J); const a = createAirframe(Q); return { af: a, mp: massProps(a, Q) }; };

// the CG moving at V (m/s) through still air at angle of attack al and sideslip be (rad), body rates w, far from the ground
function kin(V, al = 0, be = 0, w = [0, 0, 0], agl = Infinity) {
  return { v_b: [V * Math.cos(al) * Math.cos(be), V * Math.sin(be), V * Math.sin(al) * Math.cos(be)], w_b: w, R_bn: I3, agl_m: agl, cg_s: mp.cg_s };
}
const CTL0 = Object.freeze({ elevator: 0, aileron: 0, rudder: 0, trim: 0, flaps_deg: 0 });
const run = (k, ctl = CTL0, eng = null, A = af, M = mp, wind = null) => aeroLoads(A, M, k, A0, wind, ctl, eng);
const wingCl = (o) => { let s = 0; af.panels.forEach((p, i) => { if (p.kind === "wing") s += o.panels[i].cl * p.area; }); return s / af.wing.S; };

test("the module is pure and imports only atmosphere.js", () => {
  const code = fs.readFileSync(ROOT + "sim/aero.js", "utf8");
  const imports = [...code.matchAll(/^\s*import\s.*from\s+"([^"]+)"/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["./atmosphere.js"]);
  for (const bad of ["Math.random", "Date.now", "document.", "window.", "THREE", "require(", "fetch(", "P.v("]) assert.ok(!code.includes(bad), bad);
});

test("textbook pieces: Helmbold, thin-airfoil camber and flap theory, the propeller's sense", () => {
  // Helmbold is a closed formula: checked at the wing's A and at its two limits (no integral behind it)
  near(helmbold(af.surfaces.wing.A), 4.825, 0.002, "wing A 7.49");
  near(helmbold(1e6), 2 * Math.PI, 1e-4, "A → ∞: 2π");
  near(helmbold(1e-4) / 1e-4, Math.PI / 2, 1e-4, "A → 0: πA/2");
  // NACA 2412 mean line: α0 ≈ −2.08°, cm_c/4 ≈ −0.053 (closed forms of the Glauert integrals, done here by Simpson in θ)
  const ct = camberTheory(v("wing.camber_ratio"), v("wing.camber_position"));
  const m = v("wing.camber_ratio"), p = v("wing.camber_position");
  const dz = (x) => (x < p ? ((2 * m) / (p * p)) * (p - x) : ((2 * m) / ((1 - p) * (1 - p))) * (p - x));
  const simpson = (f, n = 4000) => { const h = Math.PI / n; let s = f(0) + f(Math.PI); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(i * h); return (s * h) / 3; };
  const x = (t) => (1 - Math.cos(t)) / 2;
  near(ct.alpha0_rad, -simpson((t) => dz(x(t)) * (Math.cos(t) - 1)) / Math.PI, 1e-5, "α0");
  near(ct.alpha0_rad / DEG, -2.08, 0.02, "α0 in degrees");
  const A1 = (2 / Math.PI) * simpson((t) => dz(x(t)) * Math.cos(t)), A2 = (2 / Math.PI) * simpson((t) => dz(x(t)) * Math.cos(2 * t));
  near(ct.cm0, (Math.PI / 4) * (A2 - A1), 1e-5, "cm_c/4");
  assert.deepEqual(camberTheory(0, 0.4), { alpha0_rad: 0, cm0: 0 }, "symmetric section");
  // flap theory, checked against the Glauert integrals of the flapped mean line itself (not against the module's closed
  // forms): a plain flap of chord ratio E turned 1 rad trailing edge down is the mean line z = 0 ahead of the hinge
  // x_h = 1 − E and z = −(x − x_h) behind it, so dz/dx = 0 then −1. Thin-airfoil theory: α_L0 = −(1/π)∫(dz/dx)(cos θ − 1)dθ
  // (τ = −α_L0 per radian of flap), A_n = (2/π)∫(dz/dx) cos nθ dθ, cm_c/4 = (π/4)(A2 − A1), x = (1 − cos θ)/2; Simpson in
  // θ, split where x crosses the hinge so each piece is smooth
  const glauert = (E) => {
    const xh = 1 - E, slope = (t) => (x(t) < xh ? 0 : -1), th = Math.acos(1 - 2 * xh);
    const sp = (f, a, b, n = 2000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3; };
    const I = (g) => sp((t) => slope(Math.min(t, th - 1e-12)) * g(t), 0, th) + sp((t) => slope(Math.max(t, th + 1e-12)) * g(t), th, Math.PI);
    const a0 = -I((t) => Math.cos(t) - 1) / Math.PI, A1f = (2 / Math.PI) * I(Math.cos), A2f = (2 / Math.PI) * I((t) => Math.cos(2 * t));
    return { tau: -a0, dcm: (Math.PI / 4) * (A2f - A1f) };
  };
  for (const E of [0.1, 0.2, 0.25, 0.3, 0.4, 0.6, 0.9]) {
    const g = glauert(E), f = flapTheory(E);
    near(f.tau, g.tau, 1e-9, `τ(${E}) against the Glauert integral`);
    near(f.dcm, g.dcm, 1e-9, `Δcm(${E}) against the Glauert integral`);
  }
  near(flapTheory(0.25).tau, 0.609, 0.001, "τ(0.25) ≈ 0.61");
  // a full-chord "flap" turns the whole section: τ = 1 and no moment about the quarter chord
  near(flapTheory(1).tau, 1, 1e-12, "τ(1)"); near(flapTheory(1).dcm, 0, 1e-12, "Δcm(1)");
  assert.deepEqual(flapTheory(0), { tau: 0, dcm: 0 });
  for (let E = 0.05; E < 1; E += 0.05) assert.ok(flapTheory(E).tau > flapTheory(E - 0.05 || 0.01).tau - 1e-12 && flapTheory(E).dcm < 0, `τ grows, Δcm < 0 at E ${E}`);
  assert.equal(PROP_SPIN, 1, "clockwise from the pilot's seat (PHAK 5-31)");
});

test("ground effect: Wieselsberger's factor against ge.reduction_table (PHAK 5-11) within 2 points", () => {
  for (const [hb, pct] of v("ge.reduction_table")) near((1 - geFactor(hb)) * 100, pct, 2, `h/b ${hb}`);
  for (let x = 0.01; x < 1.2; x += 0.01) assert.ok(geFactor(x) >= geFactor(x - 0.01) - 1e-15, "φ grows with height");
  assert.equal(geFactor(Infinity), 1); assert.ok(geFactor(-1) > 0 && geFactor(0) === geFactor(-1), "clamped at the ground");
});

test("ground effect on the aircraft: the wing's induced drag at the same wing lift, against the table", () => {
  const al = 4 * DEG, ref = run(kin(40, al)), clRef = wingCl(ref), diRef = ref.Di_n;
  // area-weighted height of the wing strips above the standing ground; agl puts their mean at h
  let s = 0, hs = 0; for (const p of af.panels) if (p.kind === "wing") { s += p.area; hs += -p.pos_s[2] * p.area; }
  const hWing = hs / s, hCg = -mp.cg_s[2];
  for (const [hb, pct] of v("ge.reduction_table")) {
    const agl = hb * af.wing.b - hWing + hCg;
    let lo = al - 3 * DEG, hi = al + 1 * DEG;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (wingCl(run(kin(40, m, 0, [0, 0, 0], agl))) < clRef) lo = m; else hi = m; }
    const o = run(kin(40, (lo + hi) / 2, 0, [0, 0, 0], agl));
    near(wingCl(o), clRef, 1e-6, "same wing lift");
    near((1 - o.Di_n / diRef) * 100, pct, 2, `induced-drag reduction at h/b ${hb}`);
    assert.ok(hb > 0.5 || o.alpha_rad < al, "less angle for the same lift near the ground");
    assert.ok(o.eps_rad < ref.eps_rad + 1e-12, "less downwash at the tail near the ground");
  }
});

test("CL: straight then rounded up to the break, CLmax grows with the flaps, a drop past the stall", () => {
  const cmax = [];
  for (const fl of v("flaps.positions")) {
    const ctl = { ...CTL0, flaps_deg: fl };
    let prev = -Infinity, broke = false, best = -Infinity, aBest = 0;
    for (let a = -6; a <= 40; a += 0.25) {
      const o = run(kin(40, a * DEG), ctl);
      if (!broke && (o.stalled.l || o.stalled.r)) broke = true;
      if (!broke) { assert.ok(o.CL > prev, `flaps ${fl}: CL rises at ${a}° (${o.CL} after ${prev})`); prev = o.CL; }
      if (o.CL > best) { best = o.CL; aBest = a; }
    }
    assert.ok(broke, `flaps ${fl}: the wing stalls inside 40°`);
    cmax.push(best);
    const after = run(kin(40, (aBest + 8) * DEG), ctl).CL;
    assert.ok(after < 0.92 * best, `flaps ${fl}: post-stall drop (${after.toFixed(3)} after ${best.toFixed(3)} at ${aBest}°)`);
  }
  for (let i = 1; i < cmax.length; i++) assert.ok(cmax[i] > cmax[i - 1], `CLmax ordering ${cmax.map((x) => x.toFixed(3))}`);
  // the flaps also lift more at the same angle, and add drag
  const a = run(kin(40, 4 * DEG)), b = run(kin(40, 4 * DEG), { ...CTL0, flaps_deg: 30 });
  assert.ok(b.CL > a.CL + 0.3 && b.CD > a.CD, "flaps 30 at 4°");
  // the attached slope of the whole aircraft is below the 2-D 2π and near the wing's Helmbold slope
  const s = (run(kin(40, 4 * DEG)).CL - run(kin(40, 0)).CL) / (4 * DEG);
  assert.ok(s > 3.5 && s < 5.5, `dCL/dα ${s}`);
});

test("the stall: flags, the root first (washout), the horn's angle", () => {
  assert.deepEqual(run(kin(40, 5 * DEG)).stalled, { l: false, r: false });
  assert.deepEqual(run(kin(40, 25 * DEG)).stalled, { l: true, r: true });
  // with flaps up the washout makes the inboard wing stall first: at the first flag the aileron strips still gain lift
  // with angle while an inboard strip has passed its peak
  const idx = (id) => af.panels.findIndex((p) => p.id === id);
  let first = null;
  for (let a = 10; a < 25 && first === null; a += 0.05) if (run(kin(40, a * DEG)).stalled.l) first = a;
  assert.ok(first !== null);
  const o1 = run(kin(40, first * DEG)), o2 = run(kin(40, (first + 0.5) * DEG));
  for (const id of ["wing_l_a1", "wing_l_a2", "wing_l_a3"]) assert.ok(o2.panels[idx(id)].cl > o1.panels[idx(id)].cl, `${id} still lifting more at the first stall (${first.toFixed(2)}°)`);
  assert.ok(["wing_l_c", "wing_l_f1", "wing_l_f2"].some((id) => o2.panels[idx(id)].cl < o1.panels[idx(id)].cl), "an inboard strip past its peak");
  // rolling right: the right wing goes down, meets the air at a higher angle and stalls first
  let firstR = null;
  for (let a = 10; a < 25 && firstR === null; a += 0.1) { const o = run(kin(40, a * DEG, 0, [0.3, 0, 0])); if (o.stalled.l || o.stalled.r) firstR = o.stalled; }
  assert.deepEqual(firstR, { l: false, r: true }, "a right roll stalls the right wing first");
  // the horn: local angle at the left leading edge, rising with α, with the flaps' shift added
  const h0 = run(kin(40, 0)).alpha_horn_rad, h5 = run(kin(40, 5 * DEG)).alpha_horn_rad;
  // the horn's own frame leans with the dihedral: its local angle is atan(tan α · cos Γ) plus its incidence
  near(h5 - h0, Math.atan2(Math.sin(5 * DEG) * af.horn.z_s[2], Math.cos(5 * DEG)), 1e-12, "horn angle follows α");
  near(h0, af.horn.inc_rad, 1e-12, "at α 0 the horn sees its incidence");
  assert.ok(run(kin(40, 5 * DEG), { ...CTL0, flaps_deg: 30 }).alpha_horn_rad > h5, "flaps raise the horn's reading");
  // one threshold for every flap angle: the reading at the first stall flag stays within 2° of the flaps-up one, and with
  // the present fdm.horn_alpha_deg the horn sounds before the wing stalls at every flap angle
  let ref = null;
  for (const fl of v("flaps.positions")) {
    const ctl = { ...CTL0, flaps_deg: fl };
    let a = 5; while (a < 30 && !run(kin(40, a * DEG), ctl).stalled.l) a += 0.05;
    const hs = run(kin(40, a * DEG), ctl).alpha_horn_rad;
    if (ref === null) ref = hs;
    near(hs, ref, 2 * DEG, `horn reading at the stall, flaps ${fl}`);
    assert.ok(hs > v("fdm.horn_alpha_deg") * DEG + 2 * DEG, `flaps ${fl}: the horn sounds before the stall`);
    assert.ok(run(kin(40, 3 * DEG), ctl).alpha_horn_rad < v("fdm.horn_alpha_deg") * DEG, `flaps ${fl}: silent at α 3°`);
  }
  assert.ok(run(kin(40, 5 * DEG, 0, [-0.3, 0, 0])).alpha_horn_rad > h5, "the left wing going down raises it");
});

test("symmetry: no side force, roll or yaw at zero sideslip, centred controls, engine off", () => {
  for (const fl of [0, 30]) for (const a of [-170, -60, -10, 0, 4, 14, 30, 90, 179]) for (const q of [0, 0.2]) {
    const o = run(kin(45, a * DEG, 0, [0, q, 0], 3), { ...CTL0, flaps_deg: fl, elevator: 0.3 });
    const scale = Math.abs(o.F_b[0]) + Math.abs(o.F_b[2]) + 1;
    near(o.F_b[1], 0, 1e-9 * scale, `Fy α ${a}`); near(o.M_b[0], 0, 1e-8 * scale, `Mx α ${a}`); near(o.M_b[2], 0, 1e-8 * scale, `Mz α ${a}`);
    assert.equal(o.beta_rad, 0); assert.equal(o.stalled.l, o.stalled.r);
  }
});

test("derivative signs by finite differences (plan §3 test 17) and the controls' senses", () => {
  const V = 50, al = 3 * DEG, d = 1 * DEG, w = 0.1;
  const M = (k, ctl) => run(k, ctl).M_b;
  assert.ok(M(kin(V, al + d))[1] - M(kin(V, al - d))[1] < 0, "Cm_α < 0");
  assert.ok(M(kin(V, al, 0, [0, w, 0]))[1] - M(kin(V, al, 0, [0, -w, 0]))[1] < 0, "Cm_q < 0");
  assert.ok(M(kin(V, al, 2 * DEG))[2] - M(kin(V, al, -2 * DEG))[2] > 0, "Cn_β > 0");
  assert.ok(M(kin(V, al, 2 * DEG))[0] - M(kin(V, al, -2 * DEG))[0] < 0, "Cl_β < 0");
  assert.ok(M(kin(V, al, 0, [w, 0, 0]))[0] - M(kin(V, al, 0, [-w, 0, 0]))[0] < 0, "Cl_p < 0");
  assert.ok(M(kin(V, al, 0, [0, 0, w]))[2] - M(kin(V, al, 0, [0, 0, -w]))[2] < 0, "Cn_r < 0");
  assert.ok(run(kin(V, al, 2 * DEG)).F_b[1] < 0, "CY_β < 0 (the side force opposes the slip)");
  // controls: pull = nose up, right aileron = roll right with adverse yaw left, right pedal = yaw right, nose-up trim = nose up
  const slow = 35, alS = 8 * DEG;
  assert.ok(M(kin(V, al), { ...CTL0, elevator: 0.5 })[1] > M(kin(V, al))[1], "elevator pull: nose up");
  assert.ok(M(kin(V, al), { ...CTL0, trim: 1 })[1] > M(kin(V, al))[1], "trim nose up");
  assert.ok(M(kin(V, al), { ...CTL0, trim: -1 })[1] < M(kin(V, al))[1], "trim nose down");
  // adverse yaw is a yaw about the flight path (stability axes): at α > 0 a roll about the path also shows in the body
  // axes as yaw toward the roll (N_body = L_s·sin α + N_s·cos α), so the body-axis yaw alone does not tell the sign
  const stab = (m, al) => [m[0] * Math.cos(al) + m[2] * Math.sin(al), m[1], -m[0] * Math.sin(al) + m[2] * Math.cos(al)];
  for (const [V2, a2] of [[slow, alS], [V, al], [V, 0]]) {
    const m0 = M(kin(V2, a2)), mR = M(kin(V2, a2), { ...CTL0, aileron: 0.5 }), mL = M(kin(V2, a2), { ...CTL0, aileron: -0.5 });
    const dR = stab(mR.map((x, i) => x - m0[i]), a2), dL = stab(mL.map((x, i) => x - m0[i]), a2);
    assert.ok(dR[0] > 0 && dL[0] < 0, "right aileron: roll right; left: roll left");
    assert.ok(dR[2] < 0, `adverse yaw: right aileron yaws left about the flight path (${dR[2]} at ${V2} m/s, ${a2 / DEG}°)`);
    assert.ok(dL[2] > 0, "left aileron yaws right");
  }
  const sA = (a2) => { const m0 = M(kin(V, a2)), m1 = M(kin(V, a2), { ...CTL0, aileron: 0.5 }); return stab(m1.map((x, i) => x - m0[i]), a2)[2]; };
  assert.ok(sA(10 * DEG) < sA(2 * DEG), "more adverse yaw at a higher lift coefficient");
  assert.ok(M(kin(V, al), { ...CTL0, rudder: 0.5 })[2] > 0, "right pedal: yaw right");
  // travel limits: full pull already at the elevator stop, nose-up trim cannot add to it
  assert.deepEqual(M(kin(V, al), { ...CTL0, elevator: 1, trim: 1 }), M(kin(V, al), { ...CTL0, elevator: 1 }));
  // inputs past ±1 (a pilot input plus an autopilot servo, F12) stop at the surface's travel: aileron, rudder, elevator, trim
  for (const [k, x] of [["aileron", 1.5], ["aileron", -1.5], ["rudder", 1.7], ["rudder", -1.7], ["elevator", 1.5], ["elevator", -1.5], ["trim", 3], ["trim", -3]]) {
    assert.deepEqual(run(kin(V, al), { ...CTL0, [k]: x }), run(kin(V, al), { ...CTL0, [k]: Math.sign(x) }), `${k} ${x} = ${k} ${Math.sign(x)}`);
  }
  // trim past its stop cannot take the elevator past the full-down input's angle either
  assert.deepEqual(M(kin(V, al), { ...CTL0, elevator: -1, trim: 3 }), M(kin(V, al), { ...CTL0, elevator: -1, trim: 1 }), "trim 3 = trim 1 with full push");
  const fMax = Math.max(...v("flaps.positions"));
  assert.deepEqual(run(kin(V, al), { ...CTL0, flaps_deg: fMax + 15 }), run(kin(V, al), { ...CTL0, flaps_deg: fMax }), "flaps held at their stop");
  assert.deepEqual(run(kin(V, al), { ...CTL0, flaps_deg: -5 }), run(kin(V, al)), "no negative flap");
});

test("propeller: thrust on the shaft, torque reaction, gyroscopic, P-factor, slipstream and swirl", () => {
  const T = 2000, Q = 400, rpm = 2400;
  const iso = withRows({ "fdm.swirl_k": 0, "fdm.slip_frac": [0, 0] });   // no slipstream: the propeller's own loads alone
  const o0 = run(kin(30, 0), CTL0, null, iso.af, iso.mp), o1 = run(kin(30, 0), CTL0, { thrust_n: T, torque_nm: Q, rpm }, iso.af, iso.mp);
  near(o1.F_b[0] - o0.F_b[0], T, 1e-9, "thrust along +x");
  near(o1.F_b[1] - o0.F_b[1], 0, 1e-9, "no side force"); near(o1.F_b[2] - o0.F_b[2], 0, 1e-9, "no normal force");
  near(o1.M_b[0] - o0.M_b[0], -PROP_SPIN * Q, 1e-9, "torque reaction rolls left");
  const r = [iso.af.prop.centre_s[0] - iso.mp.cg_s[0], 0, iso.af.prop.centre_s[2] - iso.mp.cg_s[2]];
  near(o1.M_b[1] - o0.M_b[1], r[2] * T, 1e-9, "the thrust line's pitching moment (above the CG: nose down)");
  near(o1.M_b[2] - o0.M_b[2], 0, 1e-9, "no yaw at α 0 without slipstream");
  // gyroscopic: pitching up yaws right, yawing right pitches down (clockwise from the seat)
  const H = iso.af.prop.inertia_kgm2 * ((rpm * 2 * Math.PI) / 60);
  const g0 = run(kin(30, 0), CTL0, { thrust_n: 0, torque_nm: 0, rpm }, iso.af, iso.mp), gq = run(kin(30, 0, 0, [0, 0.2, 0]), CTL0, { thrust_n: 0, torque_nm: 0, rpm }, iso.af, iso.mp);
  const nq = run(kin(30, 0, 0, [0, 0.2, 0]), CTL0, null, iso.af, iso.mp), n0 = run(kin(30, 0), CTL0, null, iso.af, iso.mp);
  near((gq.M_b[2] - g0.M_b[2]) - (nq.M_b[2] - n0.M_b[2]), 0.2 * H, 1e-9, "gyroscopic: pitching up yaws right (+0.2·H)");
  // P-factor: at positive α the right (descending) blade pulls more: yaw left; at zero α none
  const pf = run(kin(30, 10 * DEG), CTL0, { thrust_n: T, torque_nm: 0, rpm: 0 }, iso.af, iso.mp), pn = run(kin(30, 10 * DEG), CTL0, null, iso.af, iso.mp);
  assert.ok(pf.M_b[2] - pn.M_b[2] < 0, "P-factor yaws left at positive α");
  // slipstream at a standstill: the tail feels the propeller's blast (the elevator works), the swirl yaws left
  const still = { thrust_n: T, torque_nm: 0, rpm: 0 };
  const s0 = run(kin(0, 0), CTL0, still), sE = run(kin(0, 0), { ...CTL0, elevator: 1 }, still), sR = run(kin(0, 0), { ...CTL0, rudder: 1 }, still);
  assert.ok(s0.slip_dv_ms > 20, `slipstream speed ${s0.slip_dv_ms}`);
  assert.ok(sE.M_b[1] > s0.M_b[1] + 50, "elevator authority in the blast");
  assert.ok(s0.M_b[2] < 0, `swirl on the fin: yaw left at full power standing (${s0.M_b[2]})`);
  assert.ok(sR.M_b[2] > s0.M_b[2] + 50, "right rudder counters it");
  const noSwirl = withRows({ "fdm.swirl_k": 0 });
  near(run(kin(0, 0), CTL0, still, noSwirl.af, noSwirl.mp).M_b[2], 0, 1e-9, "no yaw at rest without the swirl");
});

test("slipstream: a tail strip's share is the part of its span inside the contracted wake; outside it, no Δv and no swirl", () => {
  const idx = (id) => af.panels.findIndex((p) => p.id === id);
  const R = af.prop.radius, pc = af.prop.centre_s, [kH, kF] = v("fdm.slip_frac"), tails = ["htail_l_1", "htail_l_2", "htail_r_1", "htail_r_2", "fin_1", "fin_2"];
  // the share worked out here by sampling the strip's span line (corners 0 → 1) seen along the shaft against the far wake's
  // circle of momentum theory, R·√((V + Δv/2)/(V + Δv)) about the disk centre
  const share = (id, V, dv) => {
    const p = af.panels[idx(id)], Rw = R * Math.sqrt(dv > 0 ? (V + dv / 2) / (V + dv) : 1), N = 20000;
    let n = 0;
    for (let k = 0; k < N; k++) {
      const t = (k + 0.5) / N, y = p.corners_s[0][1] + t * (p.corners_s[1][1] - p.corners_s[0][1]) - pc[1], z = p.corners_s[0][2] + t * (p.corners_s[1][2] - p.corners_s[0][2]) - pc[2];
      if (y * y + z * z <= Rw * Rw) n++;
    }
    return (n / N) * (p.kind === "htail" ? kH : kF);
  };
  const full = { thrust_n: 2000, torque_nm: 0, rpm: 2400 }, iso = withRows({ "fdm.slip_frac": [0, 0], "fdm.swirl_k": 0 });
  for (const [V, T] of [[0, 2000], [15, 2000], [30, 1700], [55, 1000], [40, 0]]) {
    const e = { ...full, thrust_n: T }, o = run(kin(V, 0), CTL0, e), off = run(kin(V, 0), CTL0, null, iso.af, iso.mp);
    for (const id of tails) near(o.panels[idx(id)].slip, share(id, V, o.slip_dv_ms), 2e-4, `${id} share at ${V} m/s, ${T} N`);
    for (const p of o.panels) if (p.id.startsWith("wing")) assert.equal(p.slip, 0);
    // the outer tailplane strips (|y| ≥ 0.86 m, 0.94 m from the shaft at their inner end) lie outside the wake of a working
    // propeller up to climb speeds: power changes nothing there; at cruise the wake, less contracted, touches a sliver
    if (T > 0 && V > 50) for (const id of ["htail_l_2", "htail_r_2"]) assert.ok(o.panels[idx(id)].slip < 0.01, `${id} at cruise`);
    if (T > 0 && V <= 30) for (const id of ["htail_l_2", "htail_r_2"]) {
      assert.equal(o.panels[idx(id)].slip, 0, `${id} outside the wake at ${V} m/s`);
      assert.deepEqual(o.panels[idx(id)], { ...off.panels[idx(id)], slip: 0 }, `${id}: no Δv, no swirl at ${V} m/s (as with no slipstream at all)`);
    }
    assert.ok(o.panels[idx("htail_l_1")].slip > 0.2 && o.panels[idx("fin_2")].slip > 0.1, "the inner strips are in it");
  }
  // the swirl gives back only part of the torque (the plan's left-turning tendency): standing at full power with a torque
  // of 400 N·m the airframe still rolls left by most of it; a fin strip across the shaft line feels opposite swirl above
  // and below it, which cancels, while the strip above the shaft feels it all
  const Q = 400, s = run(kin(0, 0), CTL0, { ...full, torque_nm: Q }), noSw = withRows({ "fdm.swirl_k": 0 });
  assert.ok(s.M_b[0] < -0.75 * Q, `roll at full power standing ${s.M_b[0].toFixed(0)} N·m (torque reaction ${-Q})`);
  const n = run(kin(0, 0), CTL0, full, noSw.af, noSw.mp), w = run(kin(0, 0), CTL0, full);
  // (a strip's cl is (1 − share)·cl outside + share·cl inside the slipstream: the swirl's change of cl inside, per share)
  const dIn = (id) => Math.abs(w.panels[idx(id)].cl - n.panels[idx(id)].cl) / w.panels[idx(id)].slip;
  assert.ok(dIn("fin_2") > 0.05 && dIn("fin_1") < 0.1 * dIn("fin_2"), `swirl's cl on fin_1 (across the shaft) ${dIn("fin_1")} against fin_2 ${dIn("fin_2")}`);
});

test("low speed and wind: nothing at rest without power, the air's own motion and rotation", () => {
  const o = run(kin(0, 0), { ...CTL0, elevator: 1, aileron: 1, rudder: 1, flaps_deg: 30 });
  assert.deepEqual([...o.F_b, ...o.M_b].map((x) => Math.abs(x)), [0, 0, 0, 0, 0, 0], "zero loads at rest, engine off");
  assert.deepEqual([o.CL, o.CD, o.tas_ms, o.qbar_pa], [0, 0, 0, 0]);
  const tiny = run(kin(0.2 * v("fdm.low_speed_ms"), 5 * DEG)), half = run(kin(v("fdm.low_speed_ms"), 5 * DEG));
  assert.ok(Math.abs(tiny.F_b[2]) < Math.abs(half.F_b[2]) * 0.2, "faded below fdm.low_speed_ms");
  // standing still in a 20 m/s headwind = moving at 20 m/s in still air (the body x axis points north here)
  const k = kin(0, 0, 0, [0, 0, 0], 5), w = run(k, CTL0, null, af, mp, { w_ned: [-20, 0, 0], rot_b: [0, 0, 0] });
  const m = run(kin(20, 0, 0, [0, 0, 0], 5));
  assert.deepEqual([...w.F_b, ...w.M_b], [...m.F_b, ...m.M_b]);
  // a rotating air mass with the same rate as the body: no damping
  const ra = run(kin(40, 3 * DEG, 0, [0.2, -0.1, 0.05]), CTL0, null, af, mp, { w_ned: [0, 0, 0], rot_b: [0.2, -0.1, 0.05] });
  assert.deepEqual([...ra.F_b, ...ra.M_b], [...run(kin(40, 3 * DEG)).F_b, ...run(kin(40, 3 * DEG)).M_b]);
});

test("no stall flag and no horn reading on the ground: parked or taxiing in any wind, strut bounce, signed zeros", () => {
  // the contract has F7 sound the horn above fdm.horn_alpha_deg and fire `stall` from the flags: both need the air coming
  // from ahead at fdm.stall_flag_min_ms or more at the strip / the inlet, else no flag and a reading of 0
  const hornMax = v("fdm.horn_alpha_deg") * DEG, vMin = v("fdm.stall_flag_min_ms");
  assert.ok(vMin > 3 * v("fdm.low_speed_ms") && vMin < 15, `a taxi speed, far below any stall speed (${vMin} m/s)`);
  const ground = (v_b, w_ned, w_b = [0, 0, 0]) => run({ v_b, w_b, R_bn: I3, agl_m: 1.26, cg_s: mp.cg_s }, CTL0, null, af, mp, w_ned ? { w_ned, rot_b: [0, 0, 0] } : null);
  const quiet = (o, msg) => {
    assert.deepEqual(o.stalled, { l: false, r: false }, `${msg}: no stall flag`);
    assert.ok(o.alpha_horn_rad < hornMax, `${msg}: horn reading ${(o.alpha_horn_rad / DEG).toFixed(1)}°`);
  };
  // parked, heading north (body x = north): tailwinds (air moving north), crosswinds, a headwind, a gusty quartering wind
  for (const w of [[0.01, 0, 0], [5, 0, 0], [15, 0, 0], [25, 0, -2], [0, 3, 0], [0, -12, 0], [-8, 0, 0], [6, 6, 1]]) quiet(ground([0, 0, 0], w), `parked, air moving ${w}`);
  quiet(ground([5, 0, 0], [7, 0, 0]), "taxi 5 m/s with a 7 m/s tailwind");
  for (const [vx, vz] of [[1, 0.3], [0.5, 0.15], [2, 0.5], [4, 1.2]]) quiet(ground([vx, 0, vz]), `taxi ${vx} m/s, strut bounce ${vz} m/s`);
  quiet(ground([1, 0, 0], null, [0, 0, 0.6]), "turning on the spot");
  // exact rest: the sign of a zero changes nothing (JSON turns −0 into 0, so a restored state must give the same loads)
  const zp = ground([0, 0, 0], null, [0, 0, 0]), zm = ground([-0, -0, -0], null, [-0, -0, -0]);
  quiet(zm, "rest with −0");
  assert.deepStrictEqual(zm, zp, "−0 and +0 give the same output");
  assert.equal(zm.alpha_rad, 0);
  // in the air the gate does not change anything: just above it a high angle still stalls and sounds the horn
  const o = run(kin(vMin * 1.2, 25 * DEG));
  assert.deepEqual(o.stalled, { l: true, r: true }, "stalled at 25° just above the gate");
  assert.ok(o.alpha_horn_rad > hornMax, "horn at 25° just above the gate");
  assert.deepEqual(run(kin(40, 25 * DEG)).stalled, { l: true, r: true });
});

test("CL and CD: the airframe in the free stream, finite at any speed, the usual coefficients in flight", () => {
  // engine off above fdm.low_speed_ms: the aerodynamic force in stability axes over the free stream's q·S (F_b is that force)
  const S = af.wing.S, v0 = v("fdm.low_speed_ms");
  for (const [V, a, fl] of [[40, 4, 0], [30, 12, 30], [60, -3, 10], [2 * v0, 8, 0]]) {
    const o = run(kin(V, a * DEG), { ...CTL0, flaps_deg: fl }), ca = Math.cos(o.alpha_rad), sa = Math.sin(o.alpha_rad), qS = o.qbar_pa * S;
    near(o.CL, (o.F_b[0] * sa - o.F_b[2] * ca) / qS, 1e-9, `CL = L/qS at ${V} m/s ${a}°`);
    near(o.CD, -(o.F_b[0] * ca + o.F_b[2] * sa) / qS, 1e-9, `CD = D/qS at ${V} m/s ${a}°`);
  }
  // the propeller and its slipstream are not in them (they are in F_b, M_b): power changes F_b, not CL or CD
  const full = { thrust_n: 2000, torque_nm: 400, rpm: 2400 };
  for (const [V, a] of [[40, 4], [25, 14], [12, 2]]) {
    const off = run(kin(V, a * DEG)), on = run(kin(V, a * DEG), CTL0, full);
    assert.equal(on.CL, off.CL, `CL with power at ${V} m/s`); assert.equal(on.CD, off.CD, `CD with power at ${V} m/s`);
    assert.ok(Math.abs(on.F_b[2] - off.F_b[2]) > 1, "the slipstream does load the tail");
  }
  // finite and small near rest: full power standing or creeping (the tail's blast used to be divided by q → 0), and a
  // pivot on the spot (rotation with no airspeed); continuous through fdm.low_speed_ms, 0 at rest
  for (const V of [0, 1e-9, 1e-6, 0.01, 0.5, 0.99 * v0, v0, 2, 5]) for (const w of [[0, 0, 0], [0, 0, 0.5], [0.3, 0.2, 0]]) {
    const o = run(kin(V, 0, 0, w, 1.26), CTL0, full);
    assert.ok(Math.abs(o.CL) < 3 && Math.abs(o.CD) < 3, `V ${V} m/s, rates ${w}: CL ${o.CL}, CD ${o.CD}`);
  }
  assert.deepEqual([run(kin(0, 0), CTL0, full).CL, run(kin(0, 0), CTL0, full).CD], [0, 0], "0 at rest");
  const lo = run(kin(v0 * (1 - 1e-9), 6 * DEG)), hi = run(kin(v0 * (1 + 1e-9), 6 * DEG));
  near(lo.CL, hi.CL, 1e-6, "continuous at fdm.low_speed_ms"); near(lo.CD, hi.CD, 1e-6, "CD continuous");
});

test("no NaN for any angle all round, speeds 0..90 m/s, near and far from the ground, any controls", () => {
  let n = 0;
  for (let V = 0; V <= 90; V += 7.5) for (let a = -180; a <= 180; a += 10) for (let b = -180; b <= 180; b += 20) {
    for (const [agl, eng, ctl] of [[Infinity, null, CTL0], [0.4, { thrust_n: 2200, torque_nm: 350, rpm: 2500 }, { elevator: -1, aileron: 1, rudder: -1, trim: -1, flaps_deg: 30 }], [-2, { thrust_n: -300, torque_nm: 0, rpm: 900 }, { elevator: 1, aileron: -1, rudder: 1, trim: 1, flaps_deg: 12 }]]) {
      const o = run(kin(V, a * DEG, b * DEG, [0.5, -0.4, 0.3], agl), ctl, eng);
      const all = [...o.F_b, ...o.M_b, o.CL, o.CD, o.alpha_rad, o.beta_rad, o.alpha_horn_rad, o.eps_rad, o.slip_dv_ms, o.ge_phi, o.Di_n, ...o.panels.flatMap((p) => [p.alpha_rad, p.cl, p.cd])];
      assert.ok(all.every(Number.isFinite), `V ${V} α ${a} β ${b} agl ${agl}`);
      n++;
    }
  }
  assert.ok(n > 10000);
});

test("pure and deterministic: the same inputs, the same bits; `out` reuse; nothing carried between calls", () => {
  const k1 = kin(45, 6 * DEG, 3 * DEG, [0.1, 0.05, -0.02], 2), c1 = { elevator: 0.2, aileron: -0.3, rudder: 0.1, trim: 0.4, flaps_deg: 20 }, e1 = { thrust_n: 1500, torque_nm: 300, rpm: 2300 };
  const a = JSON.stringify(run(k1, c1, e1));
  const other = run(kin(80, -30 * DEG, 40 * DEG, [1, 1, 1], 0.2), { ...CTL0, flaps_deg: 30 }, { thrust_n: 2500, torque_nm: 500, rpm: 2700 });
  assert.equal(JSON.stringify(run(k1, c1, e1)), a, "a different call in between changes nothing");
  const out = aeroLoads(af, mp, k1, A0, null, c1, e1);
  const same = aeroLoads(af, mp, k1, A0, null, c1, e1, other);
  assert.equal(same, other, "fills the object handed in");
  assert.equal(JSON.stringify(same), JSON.stringify(out));
  assert.equal(JSON.stringify(out), a);
  assert.deepEqual(Object.keys(out).slice(0, 12), ["F_b", "M_b", "alpha_rad", "beta_rad", "tas_ms", "qbar_pa", "CL", "CD", "alpha_horn_rad", "stalled", "panels", "eps_rad"]);
  assert.deepEqual(out.panels.map((p) => p.id), af.panels.map((p) => p.id), "panels in the airframe's order");
});

test("cost: one call well under the step budget (informational time printed)", () => {
  const k = kin(55, 4 * DEG, 1 * DEG, [0.05, 0.02, -0.01], 30), c = { elevator: -0.1, aileron: 0.1, rudder: 0.05, trim: 0.1, flaps_deg: 10 }, e = { thrust_n: 1800, torque_nm: 350, rpm: 2400 };
  const out = aeroLoads(af, mp, k, A0, null, c, e);
  for (let i = 0; i < 20000; i++) aeroLoads(af, mp, k, A0, null, c, e, out);
  const N = 50000, t0 = process.hrtime.bigint();
  for (let i = 0; i < N; i++) aeroLoads(af, mp, k, A0, null, c, e, out);
  const us = Number(process.hrtime.bigint() - t0) / 1e3 / N;
  console.log(`# aeroLoads: ${us.toFixed(2)} µs per call (reusing out); 4 calls per 1/120 s step = ${((us * 480) / 1e4).toFixed(3)} % of one core`);
  assert.ok(us < 50, `${us} µs per call`);
});
