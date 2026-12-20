// Aerodynamic and propeller loads of the Cessna 172S for the flight model (Node + browser), by strip theory over the panels of
// sim/airframe.js. Pure: imports only atmosphere.js; no DOM, three.js, JSON import, time or randomness; the same inputs give
// bit-identical outputs. The aircraft numbers come from the rows through af.coef (aeroLoads has no P); the constants written
// here belong to the textbook methods named next to them (decisions ق81–ق84).
// Contract: docs/flight-contract.md, «Phase 4: flight model», sim/aero.js and «Phase 4, lane A (airframe, aero)».
//
// Per panel (strip): the panel's velocity through the air u = va_b + (w_b − rot_b) × r (r from the CG), α = atan2(u·z, u·x)
// in the strip's own plane (the spanwise part is left out), plus the strip's incidence. Its section:
//  - lift slope of the finite surface by Helmbold, a = 2πA/(2 + √(A² + 4)) (A of that surface; near the ground A/φ);
//  - zero-lift angle and pitching moment of the wing's NACA 4-digit camber line by thin-airfoil theory (the tails are
//    symmetric);
//  - a control surface shifts the zero-lift line by τ·δ and adds Δcm, both from thin-airfoil flap theory on its chord ratio
//    E (cos θh = 2E − 1, τ = 1 − (θh − sin θh)/π, Δcm = −½ sin θh (1 − cos θh) δ), times fdm.ctl_eff;
//  - a rounded top to cl_max (fdm.clmax_flaps on the flap strips, by flap angle; the other wing strips the flaps-up value;
//    fdm.tail_clmax on the tails; fdm.clmax_neg below), a drop of fdm.stall_drop past the break, then a blend over
//    fdm.post_stall_blend_deg into the flat plate of Viterna and Corrigan (CDmax = 1.11 + 0.018 A, cl = CDmax sin α cos α,
//    cd = CDmax sin² α), valid all round the circle; the separated part's moment from the flat plate's centre of pressure
//    (Kirchhoff–Rayleigh, x_cp/c = ½ − 3 cos α / (4 (4 + π sin α)));
//  - profile drag fdm.cd0_section, induced drag cl²/(π e A) times the ground-effect factor φ.
// Ground effect: φ(h/b) = 1 − (1 − 1.32 x)/(1.05 + 7.4 x) (Wieselsberger's formula, ق82) from each wing strip's height,
// on the induced drag, the lift slope (A/φ) and the downwash at the tail.
// Tail: downwash ε = φ̄ (fdm.eps0_deg + 2 (CL_wing − CL_wing,0)/(π A)) (CL_wing,0: flaps up, body α 0), sidewash on the fin
// u_y·fdm.sidewash_k, dynamic-pressure ratio fdm.tail_eta outside the slipstream. Momentum theory gives the slipstream:
// v_s = √(V² + 2T/(ρ A_disk)), the far-wake increment v_s − V in a wake contracted to R·√((V + Δv/2)/(V + Δv)) about the
// shaft, and a swirl fdm.swirl_k (v_s² − V²)/v_s² · v_s turning with the propeller. A tail strip's share in it is the part
// of its span inside that circle times fdm.slip_frac; that part takes the increment and the swirl (its mean direction over
// the part) at its own middle, and a strip outside the circle takes neither.
// Propeller (the engine gives thrust and torque): thrust on the shaft line at the disk, the torque's reaction −Q about the
// shaft, the gyroscopic moment −ω × (I Ω), and P-factor moments from the disk's inflow angles (fdm.pfactor_k). It turns
// clockwise seen from the pilot's seat (PROP_SPIN).
// Body: fdm.cd0_body, the side force fdm.body_cyb, the crossflow drag fdm.body_cd_side on the side and plan areas, and the
// destabilising body moments fdm.body_cma (pitch) and fdm.body_cnb (yaw).
// Below fdm.low_speed_ms every strip and body load fades to zero with a smoothstep; nothing divides by the speed.
// The stall flags and the horn reading need the air coming from ahead (along the strip's or the inlet's chord) at
// fdm.stall_flag_min_ms or more: parked or taxiing in a tailwind or crosswind, or with the struts bouncing, nothing stalls and
// the horn reads 0 (the loads themselves still use the flat plate all round).

import { DEG } from "./atmosphere.js";

// The propeller turns clockwise seen from the pilot's seat: rotation vector +x (body forward). Source: FAA PHAK
// FAA-H-8083-25B, chapter 5, p. 5-31 (note on left-turning tendencies: most US-built engines turn the propeller clockwise
// as seen from the pilot's seat). +1 = clockwise from the seat; the left-turning tendencies follow from it.
export const PROP_SPIN = 1;

// numerical method only: midpoint steps of the thin-airfoil integrals
const N_THIN = 2000;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const TWO_PI = 2 * Math.PI;

/** Helmbold's lift slope of a straight wing of aspect ratio A (per radian). */
export function helmbold(A) { return (TWO_PI * A) / (2 + Math.sqrt(A * A + 4)); }

/** Thin-airfoil theory on a NACA 4-digit mean line (camber m, position p, fractions of the chord): zero-lift angle and
 * the pitching moment about the quarter chord. Numerical integration over θ (x = (1 − cos θ)/2). */
export function camberTheory(m, p) {
  if (!(m > 0)) return { alpha0_rad: 0, cm0: 0 };
  const h = Math.PI / N_THIN;
  let i0 = 0, i1 = 0, i2 = 0;
  for (let i = 0; i < N_THIN; i++) {
    const th = (i + 0.5) * h, ct = Math.cos(th), x = (1 - ct) / 2;
    const s = x < p ? ((2 * m) / (p * p)) * (p - x) : ((2 * m) / ((1 - p) * (1 - p))) * (p - x);
    i0 += s * (ct - 1); i1 += s * ct; i2 += s * Math.cos(2 * th);
  }
  const A1 = (2 / Math.PI) * i1 * h, A2 = (2 / Math.PI) * i2 * h;
  return { alpha0_rad: (-i0 * h) / Math.PI, cm0: (Math.PI / 4) * (A2 - A1) };
}

/** Thin-airfoil flap theory: a plain flap of chord ratio E. tau = dα0/dδ (the zero-lift line moves by −τδ), dcm = dcm_c/4/dδ. */
export function flapTheory(E) {
  if (!(E > 0)) return { tau: 0, dcm: 0 };
  const th = Math.acos(clamp(2 * E - 1, -1, 1));
  return { tau: 1 - (th - Math.sin(th)) / Math.PI, dcm: -0.5 * Math.sin(th) * (1 - Math.cos(th)) };
}

/** Ground-effect factor on the induced drag at a wing height of x spans (Wieselsberger's formula; 1 at x ≥ 1/1.32). */
export function geFactor(x) {
  if (!(x < 1 / 1.32)) return 1;
  const h = x > 0 ? x : 0;
  return 1 - (1 - 1.32 * h) / (1.05 + 7.4 * h);
}

// two parallel arrays read at x (straight lines between, the ends held), written to W[at] (no boxed return)
function interpW(xs, ys, x, at) {
  if (x <= xs[0]) { W[at] = ys[0]; return; }
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) { W[at] = ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]); return; }
  W[at] = ys[ys.length - 1];
}

// ------------------------------------------------------------------ derived constants, once per airframe
const CACHE = new WeakMap();
const KIND = { wing: 0, htail: 1, fin: 2 };
const CTL = { none: 0, flap: 1, aileron: 2, elevator: 3, rudder: 4 };

function prep(af) {
  let c = CACHE.get(af);
  if (c) return c;
  const k = af.coef, v = (id) => { if (!(id in k)) throw new Error(`aero: af.coef has no ${id}`); return k[id]; };
  const Aw = af.surfaces.wing.A, Ah = af.surfaces.htail.A, Af = af.surfaces.fin.A;
  const camber = camberTheory(v("wing.camber_ratio"), v("wing.camber_position"));
  const eff = v("fdm.ctl_eff");   // [flaps, ailerons, elevator, rudder]
  const [tailClH, tailClF] = v("fdm.tail_clmax");
  const slip = v("fdm.slip_frac");
  const Sref = af.wing.S;
  const pc = af.prop.centre_s, R = af.prop.radius;
  let flapArea = 0;
  for (const p of af.panels) if (p.ctl === "flap") flapArea += p.area * p.ctl_frac;
  const panels = af.panels.map((p) => {
    const kind = KIND[p.kind], ctl = CTL[p.ctl || "none"];
    const ft = flapTheory(p.ctl_E);
    const e = ctl === CTL.flap ? eff[0] : ctl === CTL.aileron ? eff[1] : ctl === CTL.elevator ? eff[2] : ctl === CTL.rudder ? eff[3] : 0;
    const A = kind === 0 ? Aw : kind === 1 ? Ah : Af;
    // the strip's span line seen along the shaft (corners 0 → 1, from the disk centre): unit direction (sgY, sgZ), the foot
    // of the perpendicular from the shaft (hY, hZ; length hh) and the span stations σ = sg0 … sg0 + sgL along the line
    const ay = p.corners_s[0][1] - pc[1], az = p.corners_s[0][2] - pc[2];
    const dy = p.corners_s[1][1] - p.corners_s[0][1], dz = p.corners_s[1][2] - p.corners_s[0][2], sgL = Math.hypot(dy, dz) || 1;
    const sgY = dy / sgL, sgZ = dz / sgL, sg0 = ay * sgY + az * sgZ, hY = ay - sg0 * sgY, hZ = az - sg0 * sgZ, hh = Math.hypot(hY, hZ);
    const slipK = kind === 1 ? slip[0] : kind === 2 ? slip[1] : 0;
    // the share at zero thrust (an uncontracted wake, radius R): what CL and CD count for the strip (see the tail loop)
    const w0 = R > hh ? Math.sqrt(R * R - hh * hh) : 0, o0 = Math.min(sg0 + sgL, w0) - Math.max(sg0, -w0);
    return {
      id: p.id, kind, ctl, side: p.side,
      px: p.pos_s[0], py: p.pos_s[1], pz: p.pos_s[2],
      xx: p.x_s[0], xy: p.x_s[1], xz: p.x_s[2], yx: p.y_s[0], yy: p.y_s[1], yz: p.y_s[2], zx: p.z_s[0], zy: p.z_s[1], zz: p.z_s[2],
      S: p.area, c: p.chord, inc: p.inc_rad, A,
      a: helmbold(A), cdmax: 1.11 + 0.018 * Math.min(A, 50),   // Viterna–Corrigan (NASA CP-2230), A capped at 50 as there
      alpha0: kind === 0 ? camber.alpha0_rad : 0, cm0: kind === 0 ? camber.cm0 : 0,
      tau: ft.tau * e * p.ctl_frac, dcm: ft.dcm * e * p.ctl_frac,
      clmaxFixed: kind === 1 ? tailClH : kind === 2 ? tailClF : 0,   // 0: the wing's, by flap angle
      clneg: kind === 0 ? v("fdm.clmax_neg") : kind === 1 ? tailClH : tailClF,
      slip: slipK, slip0: o0 > 0 ? (slipK * o0) / sgL : 0,
      sgY, sgZ, sg0, sgL, hY, hZ, hh, hh2: hh * hh,
      flapCd: ctl === CTL.flap && flapArea > 0 ? Sref / flapArea : 0,   // fdm.flap_dcd is on the wing area: spread over the flap strips
    };
  });
  // the horn's inlet lies in front of the flap: the flap's circulation reaches it (τ·δ), and its stall comes at the flap
  // strip's own cl_max; hornTau and hornA give the reading's shift with the flap angle (see the horn below)
  const hornFlap = !!af.horn.flap;
  let hornTau = 0, hornA = 1;
  if (hornFlap) { const f = panels.find((q) => q.ctl === CTL.flap && q.side === -1); if (f) { hornTau = f.tau; hornA = f.a; } }
  c = {
    panels,
    wingIdx: panels.map((p, i) => (p.kind === 0 ? i : -1)).filter((i) => i >= 0),
    tailIdx: panels.map((p, i) => (p.kind !== 0 ? i : -1)).filter((i) => i >= 0),
    Sref, b: af.wing.b, cbar: af.wing.mac, Aw,
    flapPos: v("flaps.positions"), flapMax: Math.max(...v("flaps.positions")), clmaxFlaps: v("fdm.clmax_flaps"), flapDcd: v("fdm.flap_dcd"), flapDcm: v("fdm.flap_dcm"),
    round: v("fdm.stall_round_deg") * DEG, drop: v("fdm.stall_drop"), blend: v("fdm.post_stall_blend_deg") * DEG,
    cd0s: v("fdm.cd0_section"), cd0b: v("fdm.cd0_body"), eOs: v("fdm.e_oswald"),
    eta: v("fdm.tail_eta"), eps0: v("fdm.eps0_deg") * DEG, sidewash: v("fdm.sidewash_k"),
    cma: v("fdm.body_cma"), cnb: v("fdm.body_cnb"), cyb: v("fdm.body_cyb"), cdSide: v("fdm.body_cd_side"),
    pk: v("fdm.pfactor_k"), swirl: v("fdm.swirl_k"),
    trim: v("fdm.trim_elev_deg"), elev: v("surf.elevator_deg"), ail: v("surf.aileron_deg"), rud: v("surf.rudder_deg"),
    v0: v("fdm.low_speed_ms"), stMin2: v("fdm.stall_flag_min_ms") ** 2,
    body: af.body, prop: af.prop,
    horn: af.horn, hornTau, hornA,
    clw0: 0,
  };
  CACHE.set(af, c);
  // the wing's lift coefficient with flaps up at body α = 0, far from the ground: the zero of the downwash's α-dependent part
  c.clw0 = wingClAt(c, 0);
  return c;
}

// the wing strips' Σ cl·S / S_ref at body angle alpha_b (no rotation, flaps up, out of ground effect, attached flow)
function wingClAt(c, alpha_b) {
  let s = 0;
  for (const i of c.wingIdx) {
    const p = c.panels[i];
    const ae = alpha_b + p.inc - p.alpha0;
    W[X_AE] = ae; W[X_A] = p.a; W[X_CLM] = c.clmaxFlaps[0];
    section(p, c);
    s += W[X_SCL] * p.S;
  }
  return s / c.Sref;
}

// ------------------------------------------------------------------ scratch of one call
// A typed array: writing a number into it allocates nothing (a module-level `let` holding a double, or a double returned
// from a call that is not inlined, is boxed on the heap in V8). Nothing is carried from one call to the next.
// The helpers below take their numbers from it too (a double passed to a call that is not inlined is boxed as well).
const W = new Float64Array(42);
// results: section (SEP, SIN, COS, SCL), strip (F*, M*, AL, CL, CD, CDI, QS, ST), sums (SF*, SM*, SA*)
const X_SEP = 0, X_SIN = 1, X_COS = 2, X_FX = 3, X_FY = 4, X_FZ = 5, X_MX = 6, X_MY = 7, X_MZ = 8, X_AL = 9, X_CL = 10, X_CD = 11,
  X_CDI = 12, X_QS = 13, X_ST = 14, X_SFX = 15, X_SFY = 16, X_SFZ = 17, X_SMX = 18, X_SMY = 19, X_SMZ = 20, X_SAX = 21, X_SAY = 22,
  X_SAZ = 23, X_SCL = 24;
// inputs: the strip's velocity through the air (U*), air density, dynamic-pressure factor, zero-lift shift, extra cm and cd,
// cl_max, ground-effect factor, lift slope; the section's angle; the arm of a load (R*)
const X_UX = 25, X_UY = 26, X_UZ = 27, X_RHO = 28, X_QK = 29, X_DA = 30, X_DCM = 31, X_DCD = 32, X_CLM = 33, X_PHI = 34, X_A = 35,
  X_AE = 36, X_RX = 37, X_RY = 38, X_RZ = 39;
// the scales addLoad applies: to the loads (KF) and to the free-stream aerodynamic force behind CL and CD (KA)
const X_KF = 40, X_KA = 41;

// ------------------------------------------------------------------ the section
// cl at the effective angle ae (from the zero-lift line, any angle): straight to a rounded top at clP (below: −clN), a drop
// past the break, then the flat plate. Writes cl (W[X_SCL]), the separated share (W[X_SEP], 0 attached … 1) and, when
// separated, the sine and cosine of |ae|.
function section(p, c) {
  const ae = W[X_AE], a = W[X_A], clP = W[X_CLM], clN = p.clneg, w = c.round, drop = c.drop, blend = c.blend, cdmax = p.cdmax;
  const neg = ae < 0, x = neg ? -ae : ae, cm = neg ? clN : clP;
  const xs = cm / a, x0 = xs - w, xb = xs + w;
  let cl;
  if (x <= x0) { W[X_SEP] = 0; cl = a * x; }
  else if (x <= xb) { const d = x - x0; W[X_SEP] = 0; cl = cm - a * w + a * d - (a * d * d) / (4 * w); }
  else {
    const k1 = smooth((x - xb) / w), k2 = smooth((x - xb - w) / blend);
    const sa = Math.sin(x), ca = Math.cos(x);
    W[X_SIN] = sa; W[X_COS] = ca;
    cl = (1 - k2) * cm * (1 - drop * k1) + k2 * cdmax * sa * ca;
    W[X_SEP] = k1;
  }
  W[X_SCL] = neg ? -cl : cl;
}

// adds the load in W[X_F*], W[X_M*] acting at W[X_R*] (from the CG) to the sums: all loads, times W[X_KF] (W[X_SF*],
// W[X_SM*]), and the free-stream aerodynamic force, times W[X_KA] (W[X_SA*], for CL and CD)
function addLoad() {
  const kf = W[X_KF], ka = W[X_KA], fx = W[X_FX], fy = W[X_FY], fz = W[X_FZ], rx = W[X_RX], ry = W[X_RY], rz = W[X_RZ];
  W[X_SFX] += kf * fx; W[X_SFY] += kf * fy; W[X_SFZ] += kf * fz; W[X_SAX] += ka * fx; W[X_SAY] += ka * fy; W[X_SAZ] += ka * fz;
  W[X_SMX] += kf * (W[X_MX] + ry * fz - rz * fy); W[X_SMY] += kf * (W[X_MY] + rz * fx - rx * fz); W[X_SMZ] += kf * (W[X_MZ] + rx * fy - ry * fx);
}

// loads of one strip at panel velocity (ux, uy, uz) relative to the air, dynamic-pressure factor qk, zero-lift shift dA (rad),
// extra cm and cd, cl_max, ground-effect factor phi, lift slope a. Results in the scratch above (force on the strip; the
// moment of the section about its quarter chord only).
function strip(p, c) {
  const ux = W[X_UX], uy = W[X_UY], uz = W[X_UZ], rho = W[X_RHO], qk = W[X_QK], dA = W[X_DA], dcm = W[X_DCM], dcd = W[X_DCD];
  const phi = W[X_PHI];
  const ua = ux * p.xx + uy * p.xy + uz * p.xz, un = ux * p.zx + uy * p.zy + uz * p.zz;
  const V2 = ua * ua + un * un, V = Math.sqrt(V2);
  const fade = smooth(V / c.v0);
  let al = Math.atan2(un, ua) + p.inc;
  let ae = al - p.alpha0 + dA;
  if (ae > Math.PI) ae -= TWO_PI; else if (ae <= -Math.PI) ae += TWO_PI;
  W[X_AE] = ae;   // W[X_A] and W[X_CLM] are set by the caller
  section(p, c);
  const cl = W[X_SCL], sep = W[X_SEP];
  // the stall flag: separated, with the air from ahead at the gate's speed or more (not reverse flow, not a taxi gust)
  W[X_ST] = sep > 0 && ua > 0 && V2 >= c.stMin2 ? 1 : 0;
  const cdi = sep < 1 ? ((cl * cl * phi) / (Math.PI * c.eOs * p.A)) * (1 - sep) : 0;
  let cd = c.cd0s + dcd + cdi, cm = p.cm0 + dcm;
  if (sep > 0) {
    const sa = W[X_SIN], ca = W[X_COS];   // of |ae|
    cd += sep * p.cdmax * sa * sa;
    const xcp = 0.5 - (3 * ca) / (4 * (4 + Math.PI * sa));   // Kirchhoff–Rayleigh flat plate (from the leading edge, |ae|)
    const cn = p.cdmax * (ae < 0 ? -sa : sa);
    cm = (1 - sep) * cm - sep * cn * (xcp - 0.25);
  }
  // force = ½ρ S V (cl·un − cd·ua) x̂ + ½ρ S V (−cl·ua − cd·un) ẑ (no division by V)
  const k = 0.5 * rho * p.S * qk * fade;
  const fx = k * V * (cl * un - cd * ua), fz = k * V * (-cl * ua - cd * un);
  W[X_FX] = fx * p.xx + fz * p.zx; W[X_FY] = fx * p.xy + fz * p.zy; W[X_FZ] = fx * p.xz + fz * p.zz;
  const m = k * V2 * p.c * cm;
  W[X_MX] = m * p.yx; W[X_MY] = m * p.yy; W[X_MZ] = m * p.yz;
  W[X_AL] = al; W[X_CL] = cl; W[X_CD] = cd; W[X_CDI] = cdi; W[X_QS] = k * V2;
}

function newOut(c) {
  return {
    F_b: [0, 0, 0], M_b: [0, 0, 0], alpha_rad: 0, beta_rad: 0, tas_ms: 0, qbar_pa: 0, CL: 0, CD: 0, alpha_horn_rad: 0,
    stalled: { l: false, r: false },
    panels: c.panels.map((p) => ({ id: p.id, alpha_rad: 0, cl: 0, cd: 0, slip: 0 })),
    eps_rad: 0, slip_dv_ms: 0, ge_phi: 1, Di_n: 0,
  };
}

/**
 * Aerodynamic and propeller loads (contract AeroOut). af = createAirframe(P); mp = massProps(...) (its cg_s); kin, air, wind,
 * ctl, eng as in the contract (wind and eng may be null). `out` (optional): an AeroOut from an earlier call to fill in place
 * instead of allocating a new one (nothing else in the call allocates).
 */
export function aeroLoads(af, mp, kin, air, wind, ctl, eng, out) {
  const c = prep(af);
  const o = out || newOut(c);
  const rho = air.rho, cg = mp.cg_s, R = kin.R_bn;
  // air-relative velocity of the CG in body axes: v_b − R_bnᵀ w_ned (+ 0 turns a −0 into +0 and leaves every other number
  // as it is: JSON writes −0 as 0, so a restored state must give the same angles at rest as the one it was saved from)
  let vx = kin.v_b[0] + 0, vy = kin.v_b[1] + 0, vz = kin.v_b[2] + 0;
  const wn = wind && wind.w_ned;
  if (wn) {
    vx -= R[0][0] * wn[0] + R[1][0] * wn[1] + R[2][0] * wn[2];
    vy -= R[0][1] * wn[0] + R[1][1] * wn[1] + R[2][1] * wn[2];
    vz -= R[0][2] * wn[0] + R[1][2] * wn[1] + R[2][2] * wn[2];
  }
  const rot = wind && wind.rot_b;
  const p = kin.w_b[0] - (rot ? rot[0] : 0), q = kin.w_b[1] - (rot ? rot[1] : 0), r = kin.w_b[2] - (rot ? rot[2] : 0);
  const V2 = vx * vx + vy * vy + vz * vz, V = Math.sqrt(V2), qbar = 0.5 * rho * V2;
  const alpha = Math.atan2(vz, vx), beta = Math.atan2(vy, Math.sqrt(vx * vx + vz * vz));
  const agl = kin.agl_m, geOn = Number.isFinite(agl);
  const R20 = R[2][0], R21 = R[2][1], R22 = R[2][2];
  const b = c.b;

  // controls (degrees → radians; TE down / TE right positive in each strip's frame); every input held to −1..1 (a pilot input
  // plus an autopilot servo can pass 1), so no surface goes past its travel
  const ce = ctl || {};
  const el = clamp(ce.elevator || 0, -1, 1), ai = clamp(ce.aileron || 0, -1, 1), ru = clamp(ce.rudder || 0, -1, 1), tr = clamp(ce.trim || 0, -1, 1);
  const flap = ce.flaps_deg > 0 ? Math.min(ce.flaps_deg, c.flapMax) : 0;
  const trimUp = tr >= 0 ? tr * c.trim[1] : tr * c.trim[0];
  const eUp = clamp(trimUp + (el >= 0 ? el * c.elev[0] : el * c.elev[1]), -c.elev[1], c.elev[0]);
  const dElev = -eUp * DEG;
  const dAilR = (ai >= 0 ? -ai * c.ail[0] : -ai * c.ail[1]) * DEG, dAilL = (ai >= 0 ? ai * c.ail[1] : ai * c.ail[0]) * DEG;
  const dRud = (ru >= 0 ? ru * c.rud[1] : ru * c.rud[0]) * DEG;
  const dFlap = flap * DEG;
  W.fill(0);
  W[X_RHO] = rho; W[X_KF] = 1; W[X_KA] = 1;
  interpW(c.flapPos, c.clmaxFlaps, flap, X_SEP); const clmaxF = W[X_SEP], clmax0 = c.clmaxFlaps[0];
  interpW(c.flapPos, c.flapDcd, flap, X_SEP); const flapDcd = W[X_SEP];
  interpW(c.flapPos, c.flapDcm, flap, X_SEP); const flapDcm = W[X_SEP];
  let stL = false, stR = false, clW = 0, phiS = 0, phiW = 0, Di = 0;

  // ---------------------------------------------------------------- wing strips
  const wi = c.wingIdx, ti = c.tailIdx;
  for (let n = 0; n < wi.length; n++) {
    const i = wi[n], P = c.panels[i];
    const rx = P.px - cg[0], ry = P.py - cg[1], rz = P.pz - cg[2];
    const ux = vx + q * rz - r * ry, uy = vy + r * rx - p * rz, uz = vz + p * ry - q * rx;
    let phi = 1;
    if (geOn) phi = geFactor((agl - (R20 * rx + R21 * ry + R22 * rz)) / b);
    const a = phi < 1 ? helmbold(c.Aw / phi) : P.a;
    let dA = 0, dcm = 0, dcd = 0, clmax = clmax0;
    if (P.ctl === CTL.flap) { dA = P.tau * dFlap; dcm = P.dcm * dFlap + flapDcm; dcd = flapDcd * P.flapCd; clmax = clmaxF; }
    else if (P.ctl === CTL.aileron) { const d = P.side > 0 ? dAilR : dAilL; dA = P.tau * d; dcm = P.dcm * d; }
    W[X_UX] = ux; W[X_UY] = uy; W[X_UZ] = uz; W[X_QK] = 1; W[X_DA] = dA; W[X_DCM] = dcm; W[X_DCD] = dcd; W[X_CLM] = clmax;
    W[X_PHI] = phi; W[X_A] = a; W[X_RX] = rx; W[X_RY] = ry; W[X_RZ] = rz;
    strip(P, c);
    addLoad();
    if (W[X_ST] > 0) { if (P.side < 0) stL = true; else stR = true; }
    clW += W[X_CL] * P.S; phiS += phi * P.S; phiW += P.S; Di += W[X_CDI] * W[X_QS];
    const po = o.panels[i]; po.alpha_rad = W[X_AL]; po.cl = W[X_CL]; po.cd = W[X_CD];
  }
  clW /= c.Sref;
  const phiBar = phiW > 0 ? phiS / phiW : 1;

  // ---------------------------------------------------------------- downwash, slipstream
  const fwd = V > 0 ? clamp(vx / V, 0, 1) : 0;
  const eps = phiBar * (c.eps0 + (2 * (clW - c.clw0)) / (Math.PI * c.Aw)) * fwd;
  const T = eng && eng.thrust_n ? eng.thrust_n : 0, Q = eng && eng.torque_nm ? eng.torque_nm : 0, rpm = eng && eng.rpm ? eng.rpm : 0;
  const Vax = vx > 0 ? vx : 0;
  const vs2 = Vax * Vax + (2 * T) / (rho * c.prop.disk_m2);
  const vs = vs2 > 0 ? Math.sqrt(vs2) : 0;
  const dv = vs - Vax;
  const vsw = vs > 1e-6 ? c.swirl * ((vs * vs - Vax * Vax) / (vs * vs)) * vs * PROP_SPIN : 0;
  // the wake's radius at the tail: the far wake of momentum theory contracts to R·√((V + Δv/2)/(V + Δv)) (continuity: the
  // disk passes V + Δv/2, the far wake V + Δv); no contraction when the propeller adds nothing (Δv ≤ 0)
  const Rw2 = dv > 0 ? (c.prop.radius * c.prop.radius * (Vax + dv / 2)) / (Vax + dv) : c.prop.radius * c.prop.radius;

  // ---------------------------------------------------------------- tail strips (out of and in the slipstream)
  const pc = c.prop.centre_s;
  for (let n = 0; n < ti.length; n++) {
    const i = ti[n], P = c.panels[i];
    const rx = P.px - cg[0], ry = P.py - cg[1], rz = P.pz - cg[2];
    let ux = vx + q * rz - r * ry, uy = vy + r * rx - p * rz, uz = vz + p * ry - q * rx;
    const wd = vx * eps;   // the downwash: air moving down (+z) at the tail
    uz -= wd;
    if (P.kind === 2) uy += c.sidewash * vy;
    const d = P.kind === 1 ? dElev : dRud, dA = P.tau * d, dcm = P.dcm * d;
    // the slipstream's share of the strip: the part of its span inside the wake's circle about the shaft (σ within ±w of the
    // perpendicular's foot), times fdm.slip_frac (how much of the momentum-theory wake reaches the tail); a strip outside
    // the circle gets no Δv and no swirl
    let f = 0, s1 = 0, s2 = 0;
    if (P.slip > 0 && Rw2 > P.hh2) {
      const w = Math.sqrt(Rw2 - P.hh2);
      s1 = P.sg0 > -w ? P.sg0 : -w; s2 = P.sg0 + P.sgL < w ? P.sg0 + P.sgL : w;
      if (s2 > s1) f = (P.slip * (s2 - s1)) / P.sgL;
    }
    let al = 0, cl = 0, cd = 0;
    W[X_DA] = dA; W[X_DCM] = dcm; W[X_DCD] = 0; W[X_CLM] = P.clmaxFixed; W[X_PHI] = 1; W[X_RX] = rx; W[X_RY] = ry; W[X_RZ] = rz;
    // the strip in the free stream at unit dynamic-pressure factor: the loads take the share outside the slipstream (η),
    // CL and CD take the whole strip as the model has it at zero thrust (η outside the uncontracted wake, 1 in it)
    W[X_UX] = ux; W[X_UY] = uy; W[X_UZ] = uz; W[X_QK] = 1; W[X_A] = P.a;
    strip(P, c);
    W[X_KF] = c.eta * (1 - f); W[X_KA] = c.eta * (1 - P.slip0) + P.slip0;
    addLoad();
    al = W[X_AL]; cl = (1 - f) * W[X_CL]; cd = (1 - f) * W[X_CD];
    if (f > 0) {
      // the share in the slipstream (the loads only: the propeller's effect is not in CL and CD), at the middle of the
      // strip's part inside the wake, with the swirl's mean direction over that part: x̂ × mean(r⊥/|r⊥|), where
      // ∫ r⊥/|r⊥| dσ = h·asinh(σ/|h|) + ŝ·√(|h|² + σ²) along the line (a part across the shaft cancels itself)
      const sm = (s1 + s2) / 2, ly = s2 - s1;
      const ka = P.hh > 1e-9 ? (Math.asinh(s2 / P.hh) - Math.asinh(s1 / P.hh)) / ly : 0;
      const kb = (Math.sqrt(P.hh2 + s2 * s2) - Math.sqrt(P.hh2 + s1 * s1)) / ly;
      const mY = P.hY * ka + P.sgY * kb, mZ = P.hZ * ka + P.sgZ * kb;
      const qy = pc[1] + P.hY + sm * P.sgY - cg[1], qz = pc[2] + P.hZ + sm * P.sgZ - cg[2];
      let sx = vx + q * qz - r * qy, sy = vy + r * rx - p * qz, sz = vz + p * qy - q * rx;
      sz -= wd;
      if (P.kind === 2) sy += c.sidewash * vy;
      W[X_UX] = sx + dv; W[X_UY] = sy + vsw * mZ; W[X_UZ] = sz - vsw * mY; W[X_QK] = f; W[X_A] = P.a;
      W[X_RY] = qy; W[X_RZ] = qz;
      strip(P, c);
      W[X_KF] = 1; W[X_KA] = 0;
      addLoad();
      if (f >= 1) al = W[X_AL];
      cl += f * W[X_CL]; cd += f * W[X_CD];
    }
    const po = o.panels[i]; po.alpha_rad = al; po.cl = cl; po.cd = cd; po.slip = f;
  }

  // ---------------------------------------------------------------- body
  {
    const fade = smooth(V / c.v0), k = 0.5 * rho * c.Sref * fade, bd = c.body;
    const sc = bd.side_c_s, rx = sc[0] - cg[0], ry = sc[1] - cg[1], rz = sc[2] - cg[2];
    const vxz = Math.sqrt(vx * vx + vz * vz);
    W[X_KF] = 1; W[X_KA] = 1;
    // CD0 against the motion, the side force, and the crossflow drag of the side area, at the side-area centroid
    W[X_FX] = -k * c.cd0b * V * vx;
    W[X_FY] = -k * c.cd0b * V * vy + k * c.cyb * vy * vxz - 0.5 * rho * fade * c.cdSide * bd.side_m2 * vy * Math.abs(vy);
    W[X_FZ] = -k * c.cd0b * V * vz;
    W[X_MX] = 0; W[X_MY] = 0; W[X_MZ] = 0; W[X_RX] = rx; W[X_RY] = ry; W[X_RZ] = rz;
    addLoad();
    // crossflow drag of the plan area at its centroid
    const pl = bd.plan_c_s, qx = pl[0] - cg[0], qy = pl[1] - cg[1], qz = pl[2] - cg[2];
    W[X_FX] = 0; W[X_FY] = 0; W[X_FZ] = -0.5 * rho * fade * c.cdSide * bd.plan_m2 * vz * Math.abs(vz);
    W[X_RX] = qx; W[X_RY] = qy; W[X_RZ] = qz;
    addLoad();
    // the body's own (destabilising) moments: ∝ sin α cos α and sin β cos β at small angles
    W[X_SMY] += k * c.cbar * c.cma * vx * vz;
    W[X_SMZ] += k * b * c.cnb * vx * vy;
  }

  // ---------------------------------------------------------------- propeller
  {
    const rx = pc[0] - cg[0], ry = pc[1] - cg[1], rz = pc[2] - cg[2];
    // thrust along the shaft (+x) at the disk
    W[X_SFX] += T; W[X_SMY] += rz * T; W[X_SMZ] -= ry * T;
    // the torque's reaction on the airframe
    W[X_SMX] -= PROP_SPIN * Q;
    // gyroscopic: −ω × (I Ω x̂) = (0, −r H, q H)
    const H = c.prop.inertia_kgm2 * ((rpm * TWO_PI) / 60) * PROP_SPIN;
    W[X_SMY] -= r * H; W[X_SMZ] += q * H;
    // P-factor: the inflow angles at the disk (from the axial inflow with the induced velocity), the blade going down on
    // the right (clockwise prop) loaded more at positive α: yaw left; in sideslip to the right the upper blade: nose down
    if (T > 0) {
      const ux = vx + q * rz - r * ry, uy = vy + r * rx - p * rz, uz = vz + p * ry - q * rx;
      const ax = ux + dv / 2, den = Math.sqrt(ax * ax + uy * uy + uz * uz);
      if (den > 1e-9) {
        const k = c.pk * T * c.prop.radius * PROP_SPIN;
        W[X_SMZ] -= (k * uz) / den;
        W[X_SMY] -= (k * uy) / den;
      }
    }
  }

  // ---------------------------------------------------------------- horn (left wing leading edge)
  {
    const h = c.horn, rx = h.pos_s[0] - cg[0], ry = h.pos_s[1] - cg[1], rz = h.pos_s[2] - cg[2];
    const ux = vx + q * rz - r * ry, uy = vy + r * rx - p * rz, uz = vz + p * ry - q * rx;
    const un = uy * h.z_s[1] + uz * h.z_s[2];
    // the local angle plus the flap's shift measured against the stall: τ·δ moves the leading-edge loading up, the higher
    // cl_max of the flapped section moves the break up by Δcl_max/a; their difference is how much closer the flapped wing
    // is to its break at the same angle, so one threshold (fdm.horn_alpha_deg) serves every flap angle (free-air slope).
    // No reading (0) unless the air reaches the inlet from ahead at fdm.stall_flag_min_ms or more.
    o.alpha_horn_rad = ux > 0 && ux * ux + un * un >= c.stMin2 ? Math.atan2(un, ux) + h.inc_rad + c.hornTau * dFlap - (clmaxF - clmax0) / c.hornA : 0;
  }

  o.F_b[0] = W[X_SFX]; o.F_b[1] = W[X_SFY]; o.F_b[2] = W[X_SFZ];
  o.M_b[0] = W[X_SMX]; o.M_b[1] = W[X_SMY]; o.M_b[2] = W[X_SMZ];
  o.alpha_rad = alpha; o.beta_rad = beta; o.tas_ms = V; o.qbar_pa = qbar;
  // CL, CD: the free-stream aerodynamic force (no propeller, no slipstream increment on the tail) in stability axes, over
  // ½ρ·max(V, fdm.low_speed_ms)²·S: the usual coefficients in flight; below fdm.low_speed_ms the force fades with V while
  // the divisor stays, so they go smoothly to 0 at rest and stay finite when the aircraft turns on the spot
  const qr = 0.5 * rho * (V2 > c.v0 * c.v0 ? V2 : c.v0 * c.v0);
  if (qr > 0) {
    const ca = Math.cos(alpha), sa = Math.sin(alpha);
    // stability axes: drag against the x–z velocity, lift perpendicular to it (up)
    const ax = W[X_SAX], az = W[X_SAZ];
    o.CD = -(ax * ca + az * sa) / (qr * c.Sref) + 0;   // + 0: a −0 at rest becomes 0
    o.CL = (ax * sa - az * ca) / (qr * c.Sref) + 0;
  } else { o.CL = 0; o.CD = 0; }
  o.stalled.l = stL; o.stalled.r = stR;
  o.eps_rad = eps; o.slip_dv_ms = dv; o.ge_phi = phiBar; o.Di_n = Di;
  return o;
}
