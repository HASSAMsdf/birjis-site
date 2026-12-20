// A test rig for sim/gear.js before sim/fdm.js exists (lane B, F5; ق87): the contact list built from the rows by the
// contract's formulas (docs/flight-contract.md «Contacts»: F7 checks that sim/airframe.js gives the same list), the mass and
// CG of a loading by the contract's mass formulas, and a small rigid body integrated like the FDM will be (classic RK4 at a
// fixed step on pos_w, q, v_b, w_b, the gear re-evaluated at each stage, gear.commit after the step).
// Not a flight model: no aerodynamics; thrust is a force along body x at the propeller disk. The inertia is the textbook
// radius-of-gyration estimate of the inertia.rgyr_ref row (a cross-check row, used here only to have a plausible body).
import { IN, LB, G0, DEG } from "../../../sim/atmosphere.js";

// ---- vectors and quaternions ([w, x, y, z], body → NED), as the contract writes them ----
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mv = (M, v) => [dot(M[0], v), dot(M[1], v), dot(M[2], v)];
export const mtv = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]];
export const nedToW = (v) => [v[1], -v[2], -v[0]];
export const wToNed = (v) => [-v[2], v[0], -v[1]];
export function qToMat([w, x, y, z]) {
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ];
}
export function qFromEuler(psi, theta, phi) {
  const cy = Math.cos(psi / 2), sy = Math.sin(psi / 2), cp = Math.cos(theta / 2), sp = Math.sin(theta / 2), cr = Math.cos(phi / 2), sr = Math.sin(phi / 2);
  return [cr * cp * cy + sr * sp * sy, sr * cp * cy - cr * sp * sy, cr * sp * cy + sr * cp * sy, cr * cp * sy - sr * sp * cy];
}
export function euler(R) {   // [psi (0..2π), theta, phi]
  const th = Math.asin(Math.max(-1, Math.min(1, -R[2][0])));
  let ps = Math.atan2(R[1][0], R[0][0]);
  if (ps < 0) ps += 2 * Math.PI;
  return [ps, th, Math.atan2(R[2][1], R[2][2])];
}
const qDeriv = ([w, x, y, z], [p, q, r]) => [0.5 * (-x * p - y * q - z * r), 0.5 * (w * p + y * r - z * q), 0.5 * (w * q + z * p - x * r), 0.5 * (w * r + x * q - y * p)];
const qNorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]); return q.map((v) => v / l); };

// ---- the contact list of the contract's table, from the rows ----
export function contactsFromRows(P) {
  const dx = P.v("cg.datum_x");
  const S = (X, Y, H) => [dx - X, Y, -H];
  const nx = P.v("gear.nose_x"), xm = nx + P.v("gear.wheelbase"), tr = P.v("gear.track");
  const rn = P.v("tire.nose_diameter") / 2, rm = P.v("tire.main_diameter") / 2;
  const prof = P.v("fuselage.side_profile");
  let tail = null, best = Infinity, belly = null;
  for (const [X, , Hb] of prof) {
    if (X > xm && Hb / (X - xm) < best) { best = Hb / (X - xm); tail = [X, Hb]; }
    if (X > nx && X < xm && (!belly || Hb < belly[1])) belly = [X, Hb];
  }
  const tipX = P.v("wing.root_le_x") + P.v("wing.le_taper_back") + P.v("wing.chord_tip") / 2;
  const tipY = P.v("wing.tip_end_y"), tipH = P.v("wing.chord_line_h") + tipY * Math.tan(P.v("wing.dihedral_deg") * DEG);
  const fin = P.v("fin.tip");
  const D = P.v("prop.diameter");
  const wheel = (id, X, Y, r, w, steer, brake, strut) => ({ id, kind: "wheel", pos_s: S(X, Y, r), radius: r, width: w, axis_s: [0, 0, 1], steer, brake, strut, event: null, crash: null });
  return [
    wheel("nose", nx, 0, rn, P.v("tire.nose_width"), true, null, 0),
    wheel("main_l", xm, -tr / 2, rm, P.v("tire.main_width"), false, "l", 1),
    wheel("main_r", xm, tr / 2, rm, P.v("tire.main_width"), false, "r", 1),
    { id: "prop", kind: "disk", pos_s: S(P.v("prop.plane_x"), 0, P.v("prop.ground_clearance") + D / 2), radius: D / 2, axis_s: [1, 0, 0], event: null, crash: "prop_strike" },
    { id: "tail", kind: "hard", pos_s: S(tail[0], 0, tail[1]), event: "tail_strike", crash: "structural" },
    { id: "belly", kind: "hard", pos_s: S(belly[0], 0, belly[1]), event: null, crash: "belly" },
    { id: "wingtip_l", kind: "hard", pos_s: S(tipX, -tipY, tipH), event: null, crash: "wingtip" },
    { id: "wingtip_r", kind: "hard", pos_s: S(tipX, tipY, tipH), event: null, crash: "wingtip" },
    { id: "fin_top", kind: "hard", pos_s: S(fin[0], 0, fin[1]), event: null, crash: "nose_over" },
  ];
}

// ---- mass, CG (S frame) and a plausible inertia of a loading, by the contract's mass formulas ----
// load = { front_lb: [l, r], rear_lb, bag_lb: [a, b] } (default mass.default_load_lb); fuel = { l_gal, r_gal } (default full)
export function massFromRows(P, load, fuel) {
  const dl = P.v("mass.default_load_lb");
  const L = load || { front_lb: [dl[0], dl[1]], rear_lb: dl[2], bag_lb: [dl[3], dl[4]] };
  const per = P.v("fuel.per_tank");
  const F = fuel || { l_gal: per, r_gal: per };
  const arm = (a) => -a * IN;
  const seatH = P.v("seat.cushion_top_h") + P.v("mass.occupant_h_m");
  const mid = (r) => (r[0] + r[1]) / 2;
  const half = P.v("fuel.unusable") / 2, lbg = P.v("fuel.lb_per_gal"), fy = P.v("mass.fuel_y_m"), fh = P.v("wing.chord_line_h");
  const items = [
    [P.v("weight.empty_standard"), [arm(P.v("cg.empty_in")), 0, -P.v("cg.empty_h")]],
    [L.front_lb[0], [arm(P.v("station.front_in")), -P.v("seat.front_y"), -seatH]],
    [L.front_lb[1], [arm(P.v("station.front_in")), P.v("seat.front_y"), -seatH]],
    [L.rear_lb, [arm(P.v("station.rear_in")), 0, -seatH]],
    [L.bag_lb[0], [arm(mid(P.v("station.bag_a_in"))), 0, -P.v("mass.bag_h_m")]],
    [L.bag_lb[1], [arm(mid(P.v("station.bag_b_in"))), 0, -P.v("mass.bag_h_m")]],
    [Math.max(0, F.l_gal - half) * lbg, [arm(P.v("station.fuel_in")), -fy, -fh]],
    [Math.max(0, F.r_gal - half) * lbg, [arm(P.v("station.fuel_in")), fy, -fh]],
  ];
  let w = 0, c = [0, 0, 0];
  for (const [lb, p] of items) { w += lb; c = add(c, scl(p, lb)); }
  const cg_s = scl(c, 1 / w), m = w * LB;
  const b = P.v("wing.span"), len = P.v("fuselage.length_overall"), [rx, ry, rz] = P.v("inertia.rgyr_ref");
  const I = [m * (rx * b / 2) ** 2, m * (ry * len / 2) ** 2, m * (rz * (b + len) / 4) ** 2];
  return { m, cg_s, I, weight_lb: w, cg_in: -cg_s[0] / IN };
}

// ---- the rigid body ----
// opts = { P, gear, ground, mass, contacts, x, z, psi, theta, phi, dh, v_b, w_b }: placed in the static pose (every tyre
// touching the ground at x, z) and raised by dh (m)
export function createRig(o) {
  const { gear, ground, mass } = o;
  const prop = (o.contacts || []).find((c) => c.id === "prop");
  const rProp = prop ? sub(prop.pos_s, mass.cg_s) : [0, 0, 0];
  const g0 = ground.at(o.x || 0, o.z || 0);
  const st = {
    t: 0,
    p: [o.x || 0, g0.h_m - mass.cg_s[2] + (o.dh || 0), o.z || 0],
    q: qFromEuler(o.psi || 0, o.theta || 0, o.phi || 0),
    v: (o.v_b || [0, 0, 0]).slice(), w: (o.w_b || [0, 0, 0]).slice(),
  };
  const kinOf = (y, t) => {
    const R = qToMat(y.q), gnd = ground.at(y.p[0], y.p[2]);
    return { t, pos_w: y.p, q: y.q, R_bn: R, v_b: y.v, w_b: y.w, cg_s: mass.cg_s, m: mass.m, agl_m: y.p[1] - gnd.h_m, gnd };
  };
  function deriv(y, t, ctl, ext) {
    const k = kinOf(y, t);
    const gl = gear.loads(k, ctl, ground);
    const T = [ext.thrust_n || 0, 0, 0];
    const grav = mtv(k.R_bn, [0, 0, mass.m * G0]);
    const extF = ext.F_ned ? mtv(k.R_bn, ext.F_ned) : [0, 0, 0];
    const F = add(add(add(gl.F_b, T), grav), add(extF, ext.F_b || [0, 0, 0]));
    const M = add(add(gl.M_b, crs(rProp, T)), ext.M_b || [0, 0, 0]);
    const I = mass.I, w = y.w;
    const Iw = [I[0] * w[0], I[1] * w[1], I[2] * w[2]];
    const r = sub(M, crs(w, Iw));
    return {
      p: nedToW(mv(k.R_bn, y.v)), q: qDeriv(y.q, w),
      v: sub(scl(F, 1 / mass.m), crs(w, y.v)), w: [r[0] / I[0], r[1] / I[1], r[2] / I[2]],
    };
  }
  const comb = (y, d, h) => ({ p: add(y.p, scl(d.p, h)), q: y.q.map((v, i) => v + d.q[i] * h), v: add(y.v, scl(d.v, h)), w: add(y.w, scl(d.w, h)) });
  function step(h, ctl = {}, ext = {}) {
    const y = { p: st.p, q: st.q, v: st.v, w: st.w }, t = st.t;
    const k1 = deriv(y, t, ctl, ext);
    const k2 = deriv(comb(y, k1, h / 2), t + h / 2, ctl, ext);
    const k3 = deriv(comb(y, k2, h / 2), t + h / 2, ctl, ext);
    const k4 = deriv(comb(y, k3, h), t + h, ctl, ext);
    const sum = (a, b, c, d) => a.map((v, i) => (v + 2 * b[i] + 2 * c[i] + d[i]) * (h / 6));
    st.p = add(y.p, sum(k1.p, k2.p, k3.p, k4.p));
    st.q = qNorm(y.q.map((v, i) => v + sum(k1.q, k2.q, k3.q, k4.q)[i]));
    st.v = add(y.v, sum(k1.v, k2.v, k3.v, k4.v));
    st.w = add(y.w, sum(k1.w, k2.w, k3.w, k4.w));
    st.t = t + h;
    return gear.commit(kinOf(st, st.t), ctl, ground, h);
  }
  const kin = () => kinOf(st, st.t);
  const loads = (ctl = {}) => gear.loads(kin(), ctl, ground);
  const save = () => JSON.parse(JSON.stringify({ st, gear: gear.serialize() }));
  const load = (s) => { st.t = s.st.t; st.p = s.st.p.slice(); st.q = s.st.q.slice(); st.v = s.st.v.slice(); st.w = s.st.w.slice(); gear.restore(s.gear); };
  return { st, step, kin, loads, save, load, deriv };
}

// a flat ground for the tests that need none of the world (a plane at height h, paved or grass, optionally tilted:
// slope_deg uphill toward the north, i.e. the height grows with −z)
export function planeGround(h = 0, surf = "paved", slope_deg = 0) {
  const s = Math.tan(slope_deg * DEG), l = Math.hypot(1, s);
  const n_w = [0, 1 / l, s / l];
  return { at: (x, z) => ({ h_m: h - s * z, n_w: n_w.slice(), surf, area: surf === "paved" ? { airport: "TEST", kind: "runway", id: "T" } : null }) };
}
