// node --test tests/sim/ : sim/airframe.js, the airframe of the flight model (contract «sim/airframe.js», decisions ق75, ق79).
// Reference values are worked out here again from the rows by closed formulas (planform areas, the contract's contact table,
// the IM 2-8 envelope, the IM 6-10 moment sums), not by calling the module's own integrator.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createAirframe, massProps, rgyrInertia } from "../../sim/airframe.js";
import { FT, IN, LB, DEG } from "../../sim/atmosphere.js";
import * as V from "../../sim/vec.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const v = (id) => P.v(id);
const af = createAirframe(P);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const rel = (a, b, r, msg) => assert.ok(Math.abs(a - b) <= r * Math.abs(b), `${msg}: ${a} vs ${b} (±${r * 100} %)`);
const S = (X, Y, H) => [v("cg.datum_x") - X, Y, -H];

test("the module is pure and imports only vec.js and atmosphere.js", () => {
  const code = fs.readFileSync(ROOT + "sim/airframe.js", "utf8");
  const imports = [...code.matchAll(/^\s*import\s.*from\s+"([^"]+)"/gm)].map((m) => m[1]).sort();
  assert.deepEqual(imports, ["./atmosphere.js", "./vec.js"]);
  for (const bad of ["Math.random", "Date.now", "document.", "window.", "THREE", "require(", "fetch("]) assert.ok(!code.includes(bad), bad);
});

test("wing: S = 16.17 m² ±1 % (row and panels), aspect ratio, MAC by the closed formula", () => {
  near(af.wing.S, 16.17, 0.01 * 16.17, "wing.area in m²");
  near(af.wing.S, v("wing.area") * FT * FT, 1e-12, "the row, converted");
  const panels = af.panels.filter((p) => p.kind === "wing").reduce((s, p) => s + p.area, 0);
  rel(panels, 16.17, 0.01, "the panels' planform");
  near(af.wing.A, 7.48, 0.01, "A = b²/S (plan §2.4: 7.48)");
  // one side, closed form: constant chord, straight taper, the tip cap at the tip chord
  const c0 = v("wing.chord_root"), c1 = v("wing.chord_tip"), yT = v("wing.taper_start_y"), yE = v("wing.tip_station_y"), yEnd = v("wing.tip_end_y");
  const half = c0 * yT + ((c0 + c1) / 2) * (yE - yT) + c1 * (yEnd - yE);
  const c2 = c0 * c0 * yT + ((yE - yT) * (c0 * c0 + c0 * c1 + c1 * c1)) / 3 + c1 * c1 * (yEnd - yE);
  rel(panels, 2 * half, 1e-6, "panel areas = the closed-form planform");
  rel(af.wing.mac, c2 / half, 1e-5, "MAC = ∫c²/∫c");
  assert.ok(af.wing.mac > c1 && af.wing.mac < c0, "MAC between tip and root chords");
  // the IM's weighing form (6-5): the MAC is cg.mac_in long and starts cg.lemac_in aft of the datum (ق80)
  rel(af.wing.mac / IN, v("cg.mac_in"), 0.02, "the drawn planform's MAC against the IM's");
  near(-af.wing.mac_le_s / IN, v("cg.lemac_in"), 1e-9, "the flight model's MAC starts at the IM's LEMAC");
  // the drawn wing (wing.root_le_x) would put it wing.shift_m further aft; the panels are the drawn ones moved by that much
  const xDrawn = (y) => v("wing.root_le_x") + v("wing.le_taper_back") * Math.min(1, Math.max(0, (y - yT) / (yE - yT)));
  assert.ok(af.wing.shift_m > 0 && af.wing.shift_m < 0.2, `a small shift forward (${af.wing.shift_m} m)`);
  for (const p of af.panels.filter((q) => q.kind === "wing")) near(p.corners_s[0][0], S(xDrawn(p.y0) - af.wing.shift_m, 0, 0)[0], 1e-12, `${p.id} leading edge`);
});

test("panels: 6 strips a wing side, 2 a tailplane side, 2 on the fin; mirror images; right-handed axes", () => {
  const by = (k) => af.panels.filter((p) => p.kind === k);
  assert.equal(by("wing").length, 12); assert.equal(by("htail").length, 4); assert.equal(by("fin").length, 2);
  assert.equal(new Set(af.panels.map((p) => p.id)).size, af.panels.length, "unique ids");
  for (const p of af.panels) {
    near(V.norm(p.x_s), 1, 1e-15, p.id); near(V.norm(p.y_s), 1, 1e-15, p.id); near(V.norm(p.z_s), 1, 1e-15, p.id);
    V.cross(p.z_s, p.x_s).forEach((c, i) => near(c, p.y_s[i], 1e-15, `${p.id} y = z × x`));
    if (p.kind !== "fin") assert.ok(p.z_s[2] > 0.99, `${p.id}: lift (−z_s) points up`);
    if (p.side) {
      const m = af.panels.find((q) => q.kind === p.kind && q.side === -p.side && q.y0 === p.y0);
      assert.ok(m, `${p.id} has a mirror`);
      assert.deepEqual([m.area, m.chord, m.inc_rad, m.ctl, m.ctl_frac], [p.area, p.chord, p.inc_rad, p.ctl, p.ctl_frac]);
      assert.deepEqual([m.pos_s[0], -m.pos_s[1], m.pos_s[2]], p.pos_s);
    }
  }
  // dihedral: an outboard right strip's lift leans inboard (−y), the left one's +y
  const ra = af.panels.find((p) => p.id === "wing_r_a2"), la = af.panels.find((p) => p.id === "wing_l_a2");
  near(Math.atan2(ra.z_s[1], ra.z_s[2]), v("wing.dihedral_deg") * DEG, 1e-12, "the outboard strip's dihedral");
  assert.ok(-ra.z_s[1] < 0 && -la.z_s[1] > 0, "the up-normal of a dihedral wing leans inboard");
  // washout: incidence from the root value down to the tip value, never up; the flight model adds its calibrated
  // fdm.wing_incidence_add_deg to the drawn rows (ق119)
  const inc = by("wing").filter((p) => p.side > 0).map((p) => p.inc_rad), add = v("fdm.wing_incidence_add_deg");
  near(inc[0], (v("wing.incidence_root_deg") + add) * DEG, 1e-12, "the centre strip at the root incidence");
  for (let i = 1; i < inc.length; i++) assert.ok(inc[i] <= inc[i - 1], "washout");
  assert.ok(inc[inc.length - 1] >= (v("wing.incidence_tip_deg") + add) * DEG - 1e-12, "not past the tip incidence");
});

test("control surfaces: flap and aileron spans, chord ratios from the rows", () => {
  const c0 = v("wing.chord_root"), c1 = v("wing.chord_tip"), yT = v("wing.taper_start_y"), yE = v("wing.tip_station_y");
  const [f0, f1] = v("flap.span_y"), [a0, a1] = v("aileron.span_y");
  const right = af.panels.filter((p) => p.side === 1 && p.kind === "wing");
  const flapA = right.filter((p) => p.ctl === "flap").reduce((s, p) => s + p.area * p.ctl_frac, 0);
  rel(flapA, c0 * (f1 - f0), 1e-6, "flap span area (the flap is on the constant-chord part)");
  const chord = (y) => (y <= yT ? c0 : c0 + ((c1 - c0) * (y - yT)) / (yE - yT));
  const ailA = right.filter((p) => p.ctl === "aileron").reduce((s, p) => s + p.area * p.ctl_frac, 0);
  rel(ailA, ((chord(a0) + chord(a1)) / 2) * (a1 - a0), 1e-6, "aileron span area");
  for (const p of right.filter((q) => q.ctl === "flap")) near(p.ctl_E, v("flap.chord") / c0, 1e-12, "flap chord ratio");
  for (const p of right.filter((q) => q.ctl === "aileron")) assert.ok(p.ctl_E > v("aileron.chord") / c0 && p.ctl_E < v("aileron.chord") / c1, "aileron chord ratio");
  for (const p of af.panels.filter((q) => q.kind === "htail")) assert.equal(p.ctl, "elevator");
  for (const p of af.panels.filter((q) => q.kind === "fin")) { assert.equal(p.ctl, "rudder"); assert.ok(p.ctl_E > 0.3 && p.ctl_E < 0.6, "rudder chord ratio"); }
});

test("tailplane and fin areas by the closed formula / the outline polygon", () => {
  const cr = v("htail.te_x") - v("htail.root_le_x"), ct = v("htail.tip_chord"), s = v("tail.h_span") / 2;
  rel(af.surfaces.htail.S, s * (cr + ct), 1e-6, "tailplane");
  near(af.surfaces.htail.b, v("tail.h_span"), 0, "tailplane span");
  const FB = v("fin.le_base"), FTp = v("fin.tip"), RT0 = v("rudder.te_bottom"), RT1 = v("rudder.te_top");
  const poly = [[FB[0], RT0[1]], [FB[0], FB[1]], FTp, [RT1[0], FTp[1]], RT1, RT0];
  let a2 = 0;
  for (let i = 0; i < poly.length; i++) { const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length]; a2 += x0 * y1 - x1 * y0; }
  rel(af.surfaces.fin.S, Math.abs(a2) / 2, 1e-5, "fin outline (shoelace)");
  const fin = af.panels.filter((p) => p.kind === "fin").reduce((t, p) => t + p.area, 0);
  rel(fin, af.surfaces.fin.S, 1e-6, "fin strips");
  near(af.surfaces.fin.A, (2 * (FTp[1] - RT0[1]) ** 2) / af.surfaces.fin.S, 1e-12, "fin aspect ratio with the fuselage as a reflection plane");
});

test("contacts: the contract's table, every position by its formula", () => {
  assert.deepEqual(af.contacts.map((c) => c.id), ["nose", "main_l", "main_r", "prop", "tail", "belly", "wingtip_l", "wingtip_r", "fin_top"]);
  const c = Object.fromEntries(af.contacts.map((k) => [k.id, k]));
  const nx = v("gear.nose_x"), mx = nx + v("gear.wheelbase"), tr = v("gear.track") / 2, rN = v("tire.nose_diameter") / 2, rM = v("tire.main_diameter") / 2;
  assert.deepEqual(c.nose.pos_s, S(nx, 0, rN));
  assert.deepEqual([c.nose.kind, c.nose.radius, c.nose.width, c.nose.steer, c.nose.brake, c.nose.strut], ["wheel", rN, v("tire.nose_width"), true, null, 0]);
  assert.deepEqual(c.main_l.pos_s, S(mx, -tr, rM)); assert.deepEqual(c.main_r.pos_s, S(mx, tr, rM));
  assert.deepEqual([c.main_l.brake, c.main_r.brake, c.main_l.strut, c.main_l.steer], ["l", "r", 1, false]);
  for (const w of [c.nose, c.main_l, c.main_r]) assert.deepEqual(w.axis_s, [0, 0, 1]);
  const R = v("prop.diameter") / 2;
  assert.deepEqual(c.prop.pos_s, S(v("prop.plane_x"), 0, v("prop.ground_clearance") + R), "disk centre from the verified clearance, not prop.hub_h");
  assert.deepEqual([c.prop.kind, c.prop.radius, c.prop.axis_s, c.prop.crash], ["disk", R, [1, 0, 0], "prop_strike"]);
  // tail: smallest H_bottom/(X − X_main) aft of the main axle; belly: lowest bottom point between the axles
  const prof = v("fuselage.side_profile");
  const aft = prof.filter((r) => r[0] > mx).sort((a, b) => a[2] / (a[0] - mx) - b[2] / (b[0] - mx))[0];
  assert.deepEqual(c.tail.pos_s, S(aft[0], 0, aft[2]));
  assert.deepEqual([c.tail.event, c.tail.crash], ["tail_strike", "structural"]);
  const mid = prof.filter((r) => r[0] > nx && r[0] < mx);
  const low = mid.find((r) => r[2] === Math.min(...mid.map((q) => q[2])));
  assert.deepEqual(c.belly.pos_s, S(low[0], 0, low[2]));
  const tipX = v("wing.root_le_x") + v("wing.le_taper_back") + v("wing.chord_tip") / 2;
  const tipH = v("wing.chord_line_h") + v("wing.tip_end_y") * Math.tan(v("wing.dihedral_deg") * DEG);
  assert.deepEqual(c.wingtip_l.pos_s, S(tipX, -v("wing.tip_end_y"), tipH)); assert.deepEqual(c.wingtip_r.pos_s, S(tipX, v("wing.tip_end_y"), tipH));
  assert.deepEqual(c.fin_top.pos_s, S(v("fin.tip")[0], 0, v("fin.tip")[1]));
  assert.deepEqual(af.contacts.map((k) => k.crash), [null, null, null, "prop_strike", "structural", "belly", "wingtip", "wingtip", "nose_over"]);
  for (const w of [c.nose, c.main_l, c.main_r]) near(-w.pos_s[2], w.radius, 0, `${w.id}: the tyre touches H = 0 in the static pose`);
});

test("the empty aircraft: lumped masses sum to the empty weight at cg.empty_in / cg.empty_h", () => {
  const E = af.empty;
  const m = E.items.reduce((s, it) => s + it.m, 0);
  near(m, v("weight.empty_standard") * LB, 1e-9, "mass");
  near(E.items.reduce((s, it) => s + it.m * it.s[0], 0) / m, -v("cg.empty_in") * IN, 1e-9, "CG arm");
  near(E.items.reduce((s, it) => s + it.m * it.s[2], 0) / m, -v("cg.empty_h"), 1e-9, "CG height");
  near(E.items.reduce((s, it) => s + it.m * it.s[1], 0), 0, 1e-12, "on the centreline");
  near(E.items.filter((it) => it.part === "engine").reduce((s, it) => s + it.m, 0), v("mass.engine_lb") * LB, 1e-12, "engine");
  near(E.items.filter((it) => it.part === "wing").reduce((s, it) => s + it.m, 0), v("mass.wing_lb") * LB, 1e-9, "wing");
  assert.ok(E.items.every((it) => it.m > 0), "every lumped mass positive");
  assert.ok(Math.abs(E.fuse_dz_m) < 0.3, `the fuselage mass needed a small vertical shift only (${E.fuse_dz_m} m)`);
});

test("the wing, tailplane and fin masses sit at mass.struct_chord_frac of the local chord (a row, not a literal)", () => {
  // the structure's place along the chord is a game row: built at 0 (leading edge) and 1 (trailing edge), every surface
  // mass of the default build lies that fraction of the way between, and moving it changes the inertia
  const build = (f) => { const J = JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")); J.values.find((r) => r.id === "mass.struct_chord_frac").value = f; return createAirframe(makeParams(J)); };
  const f = v("mass.struct_chord_frac");
  assert.ok(f > 0 && f < 1, `a fraction of the chord (${f})`);
  const a0 = build(0), a1 = build(1), surf = (a) => a.empty.items.filter((it) => ["wing", "htail", "fin"].includes(it.part));
  const s = surf(af), s0 = surf(a0), s1 = surf(a1);
  assert.ok(s.length > 50 && s.length === s0.length && s.length === s1.length);
  s.forEach((it, i) => {
    near(it.s[0], s0[i].s[0] + f * (s1[i].s[0] - s0[i].s[0]), 1e-12, `${it.part} mass ${i}: x at the fraction`);
    assert.ok(s1[i].s[0] < s0[i].s[0], "the trailing edge is aft of the leading edge");
    assert.deepEqual([it.s[1], it.s[2], it.m], [s0[i].s[1], s0[i].s[2], s0[i].m], "only x moves");
  });
  assert.notEqual(build(0.25).empty.I[1][1], af.empty.I[1][1], "Iyy follows the row");
});

const LOADS = {
  default: [undefined, undefined],
  solo_full: [{ front_lb: [170, 0], rear_lb: 0, bag_lb: [0, 0] }, { l_gal: 28, r_gal: 28 }],
  two_bag_full: [{ front_lb: [170, 170], rear_lb: 0, bag_lb: [50, 0] }, { l_gal: 28, r_gal: 28 }],
  max_weight: [{ front_lb: [170, 170], rear_lb: 200, bag_lb: [50, 0] }, { l_gal: 1.5 + 24.75, r_gal: 1.5 + 24.75 }],
};
const handCg = (load, fuel) => {
  const L = load || { front_lb: [170, 170], rear_lb: 0, bag_lb: [0, 0] }, F = fuel || { l_gal: 28, r_gal: 28 };
  const fuelLb = (Math.max(0, F.l_gal - 1.5) + Math.max(0, F.r_gal - 1.5)) * 6;
  const parts = [[1663, 38.1], [L.front_lb[0] + L.front_lb[1], 37], [L.rear_lb, 74], [L.bag_lb[0], 95], [L.bag_lb[1], 125], [fuelLb, 48]];
  const W = parts.reduce((s, p) => s + p[0], 0);
  return { W, cg: parts.reduce((s, p) => s + p[0] * p[1], 0) / W };
};

test("standard loadings: weight and CG by the IM 6-10 moment sum, inside the IM 2-8 envelope", () => {
  for (const [name, [load, fuel]] of Object.entries(LOADS)) {
    const mp = massProps(af, P, load, fuel), h = handCg(load, fuel);
    near(mp.weight_lb, h.W, 1e-9, `${name} weight`);
    near(mp.cg_in, h.cg, 1e-9, `${name} CG arm`);
    near(mp.m, h.W * LB, 1e-9, `${name} mass`);
    assert.ok(mp.inEnvelope, `${name}: ${mp.cg_in.toFixed(2)} in at ${mp.weight_lb} lb within [${mp.cg_fwd_in.toFixed(2)}, ${mp.cg_aft_in}]`);
    assert.equal(mp.overweight, false);
    // in % MAC by the IM's formula (cg − LEMAC)/MAC: inside the 15.5–36.4 % the envelope spans, and aft of the flight
    // model's MAC leading edge by the same amount
    const pm = (mp.cg_in - v("cg.lemac_in")) / v("cg.mac_in");
    assert.ok(pm > 0.15 && pm < 0.37, `${name}: ${(pm * 100).toFixed(1)} % MAC`);
    near((af.wing.mac_le_s - mp.cg_s[0]) / IN, pm * v("cg.mac_in"), 1e-9, `${name}: CG aft of the panels' LEMAC`);
  }
  near(massProps(af, P).weight_lb, 1663 + 340 + 318, 1e-9, "the default load is mass.default_load_lb with full tanks");
  near(massProps(af, P, LOADS.max_weight[0], LOADS.max_weight[1]).weight_lb, v("weight.max_takeoff"), 1e-9, "max weight case");
});

test("the envelope: forward line 35 in at 1950 lb → 41 in at 2550 lb, aft 47.3 in; loadings outside it are flagged", () => {
  assert.deepEqual(v("cg.fwd_line_lb"), [1950, 2550], "the row of the forward line's weights (IM 2-8)");
  const fwdAt = (W) => massProps(af, P, { front_lb: [W - 1663, 0], rear_lb: 0, bag_lb: [0, 0] }, { l_gal: 1.5, r_gal: 1.5 }).cg_fwd_in;
  near(fwdAt(1900), 35, 0, "≤ 1950 lb"); near(fwdAt(1950), 35, 1e-12, "1950 lb"); near(fwdAt(2250), 38, 1e-12, "half-way"); near(fwdAt(2550), 41, 1e-12, "2550 lb");
  const aftHeavy = massProps(af, P, { front_lb: [170, 0], rear_lb: 340, bag_lb: [120, 50] }, { l_gal: 6, r_gal: 6 });
  assert.ok(aftHeavy.cg_in > 47.3 && !aftHeavy.inEnvelope && !aftHeavy.overweight, `aft of the limit (${aftHeavy.cg_in})`);
  const noseHeavy = massProps(af, P, { front_lb: [300, 300], rear_lb: 0, bag_lb: [0, 0] }, { l_gal: 1.5, r_gal: 1.5 });
  assert.ok(noseHeavy.cg_in < noseHeavy.cg_fwd_in && !noseHeavy.inEnvelope, `forward of the limit (${noseHeavy.cg_in} < ${noseHeavy.cg_fwd_in})`);
  const heavy = massProps(af, P, { front_lb: [200, 200], rear_lb: 400, bag_lb: [0, 0] }, { l_gal: 28, r_gal: 28 });
  assert.ok(heavy.overweight && !heavy.inEnvelope, "over weight.max_takeoff");
  // burning fuel (arm 48 in, aft of the CG) moves the CG forward
  const full = massProps(af, P, undefined, { l_gal: 28, r_gal: 28 }), low = massProps(af, P, undefined, { l_gal: 8, r_gal: 8 });
  assert.ok(low.cg_in < full.cg_in && low.m < full.m, "fuel burn: lighter, CG forward");
});

test("inertia: the lumped masses agree with the radius-of-gyration estimate within ±30 %, and the tensor is physical", () => {
  for (const [name, [load, fuel]] of Object.entries(LOADS)) {
    const mp = massProps(af, P, load, fuel), ref = rgyrInertia(P, mp.m);
    for (let i = 0; i < 3; i++) rel(mp.I[i][i], ref[i], 0.3, `${name} I${"xyz"[i]}${"xyz"[i]}`);
    const [a, b, c] = [mp.I[0][0], mp.I[1][1], mp.I[2][2]];
    assert.ok(a + b >= c && b + c >= a && a + c >= b, "triangle inequalities");
    assert.ok(c > a && c > b, "yaw inertia the largest");
    assert.ok(Math.abs(mp.I[0][2]) < 0.05 * a, "small product of inertia Ixz");
    const sym = !load || (load.front_lb[0] === load.front_lb[1] && fuel.l_gal === fuel.r_gal);
    if (sym) assert.deepEqual([mp.I[0][1], mp.I[1][2], mp.cg_s[1]], [0, 0, 0], `${name}: symmetric loading, Ixy = Iyz = 0 and the CG on the centreline`);
    else assert.ok(mp.cg_s[1] < 0 && mp.I[0][1] !== 0, `${name}: the pilot alone in the left seat moves the CG left`);
    const E3 = V.mulMM(mp.I, mp.Iinv);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) near(E3[i][j], i === j ? 1 : 0, 1e-12, "I·I⁻¹");
  }
  const asym = massProps(af, P, { front_lb: [200, 0], rear_lb: 0, bag_lb: [0, 0] }, { l_gal: 28, r_gal: 5 });
  assert.ok(asym.cg_s[1] < 0, "left-heavy loading: the CG moves left");
  assert.ok(asym.I[0][1] !== 0 && asym.I[0][1] === asym.I[1][0], "then the full tensor (symmetric)");
});

test("static gear loads from the contacts match the CG of the loading", () => {
  const c = Object.fromEntries(af.contacts.map((k) => [k.id, k]));
  for (const [name, [load, fuel]] of Object.entries({ ...LOADS, asym: [{ front_lb: [200, 0], rear_lb: 0, bag_lb: [0, 0] }, { l_gal: 28, r_gal: 5 }] })) {
    const mp = massProps(af, P, load, fuel), W = mp.weight_lb;
    const xn = c.nose.pos_s[0], xm = c.main_l.pos_s[0], x = mp.cg_s[0];
    assert.ok(x < xn && x > xm, `${name}: the CG lies between the nose and the main axles`);
    const nose = (W * (x - xm)) / (xn - xm), mains = W - nose;
    // the two frames agree: the gear loads' moment about the datum (contact arms) is the loading's moment (station arms)
    near((nose * -xn + mains * -xm) / IN / W, mp.cg_in, 1e-9, `${name}: Σ load·arm / W = cg_in`);
    assert.ok(nose / W > 0.15 && nose / W < 0.35, `${name}: nose wheel carries ${(100 * nose / W).toFixed(1)} %`);
    // lateral: the main loads split by the CG's offset; equal when symmetric
    const yl = c.main_l.pos_s[1], yr = c.main_r.pos_s[1];
    const right = (mains * (mp.cg_s[1] - yl)) / (yr - yl), left = mains - right;
    near(left * yl + right * yr, mains * mp.cg_s[1], 1e-9, `${name}: lateral balance`);
    if (mp.cg_s[1] === 0) near(left, right, 1e-9, `${name}: equal mains`); else assert.ok(left > right, `${name}: left-heavy`);
  }
});

test("deterministic, frozen, finite: built twice the same; the static data cannot be changed; odd loads give no NaN", () => {
  assert.equal(JSON.stringify(createAirframe(P)), JSON.stringify(af));
  assert.throws(() => { af.wing.S = 1; }, TypeError);
  assert.throws(() => { af.panels[0].pos_s[0] = 1; }, TypeError);
  for (const [load, fuel] of [[{}, {}], [{ front_lb: [-5, "x"], rear_lb: null, bag_lb: [NaN, Infinity] }, { l_gal: -3, r_gal: "?" }], [null, null]]) {
    const mp = massProps(af, P, load, fuel);
    const s = JSON.stringify(mp);
    assert.ok(!s.includes("null") && !s.includes("NaN"), s.slice(0, 120));
  }
  // the station positions are the IM arms
  near(-af.stations.front_s[0][0] / IN, v("station.front_in"), 1e-12, "front seats");
  near(-af.stations.fuel_s[1][0] / IN, v("station.fuel_in"), 1e-12, "fuel");
  near(-af.stations.bag_s[1][0] / IN, (v("station.bag_b_in")[0] + v("station.bag_b_in")[1]) / 2, 1e-12, "baggage B");
});
