// The small parts of the wing seen from outside (group N, from no. 101): model axes, metres (docs/PARTS-3D-HOWTO.md).
// Their places follow the wing, strut, aileron and flap that are already drawn; how thick a bracket or a rod is drawn is a choice of the
// picture, not a dimension of the aircraft.
export function wing(K) {
  const { THREE, M, detail, pair, both, onWing, wingPt, wingSt, wingAt, foil, merge, cyl, box, tube, sweep, lathe, at, lerp, HP, FL, AL, fc0, ac0, ZR, ST, SB, AF, mx, rad } = K;
  const AILERON = ["aileron_r", "aileron_l"], FLAPS = ["wing_flaps_r", "wing_flaps_l"];

  // the strip that closes the gap between the wing root and the cabin roof: the wing's own section, a little fuller
  const root = (s) => foil([[ZR - 0.05, 1.0], [ZR - 0.01, 1.05], [ZR + 0.06, 1.05], [ZR + 0.075, 1.0]].map(([z, k]) => { const w = wingSt(z, s), c = w.c * lerp(1, 1.012, (k - 1) / 0.05); return { ...w, p: [w.p[0] + (c - w.c) * 0.5, w.p[1], w.p[2]], c, t: AF.t * k }; }), { n: 14 });
  detail("wing_root_fairing", "wing_skin", [[both(root), M.paint]], { system: "structure", explode: [0, 0.25, 0], always: true });

  // the two ends of the strut wear a cuff that flares into the skin
  const a = (s) => [mx(SB[0]) - 0.02, SB[2], SB[1] * s], b = (s) => { const uc = (wingPt(ST[1], 0)[0] - mx(ST[0])) / wingAt(ST[1]).c; return wingPt(ST[1] * s, uc, -1, -0.01); };
  const along = (s, k) => { const p = a(s), q = b(s); return [0, 1, 2].map((i) => lerp(p[i], q[i], k)); };
  const cuff = (s, k0, k1) => sweep([0, 0.35, 0.7, 1].map((k) => along(s, lerp(k0, k1, k))), (k) => [lerp(0.125, 0.075, Math.sqrt(k)), lerp(0.055, 0.026, Math.sqrt(k))], [1, 0, 0], 16);
  detail("strut_fairing_upper", "wing_strut", [[both((s) => cuff(s, 1.0, 0.91)), M.paint]], { system: "structure", explode: [0, -0.25, 0] });
  detail("strut_fairing_lower", "wing_strut", [[both((s) => cuff(s, 0.0, 0.09)), M.paint]], { system: "structure", explode: [0, -0.25, 0.2] });

  // the ring under the wing by the top of the strut, where the tie-down rope is made fast
  const ring = (s) => { const p = b(s), z = p[2] + 0.12 * s, q = wingPt(z, 0.3, -1); return merge([at(new THREE.TorusGeometry(0.028, 0.0055, 8, 20), q[0], q[1] - 0.036, z, 0, 0, 0), at(cyl(0.011, 0.014, 0.014, 12), q[0], q[1] - 0.005, z)]); };
  detail("wing_tiedown_ring", "wing_skin", [[both(ring), M.metal]], { system: "structure", explode: [0, -0.25, 0.1] });

  // round covers in the lower skin, each over a place inside the wing that is looked at in an inspection
  const plate = lathe([[0, 0.005], [0.057, 0.005], [0.064, 0]], 20, "y"), screw = cyl(0.004, 0.004, 0.003, 6);
  const cover = (z) => merge([onWing(plate, z, 0.5, -1), ...[45, 135, 225, 315].map((g) => onWing(at(screw, 0.048 * Math.cos(rad(g)), 0.006, 0.048 * Math.sin(rad(g))), z, 0.5, -1))]);
  detail("wing_inspection_plate", "wing_skin", [[both((s) => merge([1.6, 2.45, 3.3, 4.15].map((z) => cover(z * s)))), M.plate]], { system: "structure", explode: [0, -0.3, 0] });

  // ailerons: hinge brackets at the lower front edge, the weight that balances the surface about its hinge, and the rod that moves it
  const aZ = [AL[0] + 0.25, (AL[0] + AL[1]) / 2, AL[1] - 0.25], aF = (z, d, off = 0.004) => wingPt(z, ac0(Math.abs(z)) + d, -1, off);
  pair("aileron_hinge", AILERON, (s) => [[merge(aZ.map((z) => { const p = aF(z * s, 0.012), q = aF(z * s, 0.075), w = aF(z * s, -0.045); return merge([sweep([w, p, q], [0.006, 0.045], [0, 1, 0], 6), at(cyl(0.007, 0.007, 0.11, 10), p[0], p[1] - 0.006, z * s, HP, 0, 0)]); })), M.metal]], { system: "controls", explode: [0, -0.22, 0] });
  pair("aileron_balance_weight", AILERON, (s) => [[sweep([aF((AL[0] + 0.5) * s, 0.02, 0.002), aF((AL[1] - 0.5) * s, 0.02, 0.002)], [0.013, 0.016], [0, 1, 0], 10), M.dark]], { system: "controls", explode: [0.15, -0.22, 0] });
  pair("aileron_pushrod", AILERON, (s) => { const z = (AL[0] + 0.62) * s, p = aF(z, -0.2, 0.004), q = aF(z, 0.05, 0.028); return [[merge([sweep([[p[0], p[1] + 0.01, z], q], [0.008, 0.008], [0, 1, 0], 10), at(lathe([[0.006, -0.012], [0.014, -0.012], [0.014, 0.012], [0.006, 0.012]], 14, "z"), ...q), at(box(0.04, 0.035, 0.012), q[0] - 0.004, q[1] + 0.02, z + 0.02 * s)]), M.metal]]; }, { system: "controls", explode: [0.05, -0.3, 0] });

  // flaps: the slotted plates they run in stay with the wing; the rollers and the rod go with the flap
  const fZ = [FL[0] + 0.16, FL[1] - 0.2], fP = (z, d, off) => wingPt(z, fc0(Math.abs(z)) + d, -1, off);
  detail("flap_track", "wing_flaps", [[both((s) => merge(fZ.map((z) => { const p = [fP(z * s, -0.1, -0.02), fP(z * s, 0.0, 0.012), fP(z * s, 0.09, 0.05)]; return merge([sweep(p, [0.03, 0.005], [0, 1, 0], 6), sweep(p.map((q) => [q[0], q[1] - 0.004, q[2] + 0.004 * s]), [0.008, 0.006], [0, 1, 0], 6)]); }))), M.metal]], { system: "controls", explode: [0.12, -0.25, 0] });
  pair("flap_roller", FLAPS, (s) => [[merge(fZ.map((z) => { const p = fP(z * s, 0.03, 0.026); return merge([at(cyl(0.013, 0.013, 0.02, 16), p[0], p[1], (z + 0.014) * s, HP, 0, 0), at(cyl(0.006, 0.006, 0.05, 10), p[0], p[1], (z + 0.03) * s, HP, 0, 0)]); })), M.metal]], { system: "controls", explode: [0, -0.18, 0.12] });
  pair("flap_pushrod", FLAPS, (s) => { const z = ((FL[0] + FL[1]) / 2) * s, p = fP(z, -0.22, -0.01), q = fP(z, 0.07, 0.022); return [[merge([sweep([p, q], [0.011, 0.011], [0, 1, 0], 10), at(lathe([[0.006, -0.014], [0.017, -0.014], [0.017, 0.014], [0.006, 0.014]], 14, "z"), ...q)]), M.metal]]; }, { system: "controls", explode: [0, -0.3, 0] });
}
