// Small parts of list 3 (docs/PARTS-3D-HOWTO.md): the wheels, the tyre, the brakes and the nose strut in detail. The bodies they belong to are drawn in gear.js, which runs before this file; a piece that a body there held is left out
// there and drawn here. A thickness, a count or a bolt circle below is a choice of the picture, not a dimension of the aircraft.
import { forms } from "./forms.js";
export function wheels(K) {
  const { THREE, V, M, HP, rad, lerp, steps, solid, outward, ringSoup, lathe, sweep, cyl, at, merge, detail, pair, redraw, sys, mx, RM, MX, MZ, LT, nTop, nMid, nLow, nDir, pedX, FX, EX, add, unit, turn, bolt, pipe, rr, X } = forms(K), WALL = FX + EX;   // WALL: the firewall's face
  // two materials of their own: the valve's core and the bushings are brass and bronze, and none of the model's metals has that colour
  const BRASS = M.brass || (M.brass = new THREE.MeshStandardMaterial({ color: 0xb9914f, roughness: 0.36, metalness: 0.85, name: "brass" }));

  // ---- around a main wheel, as in gear.js: r from the axle, a the angle up from straight ahead, w metres inboard of the wheel's middle (minus: outboard), s the side
  const P = (r, a, w, s) => [MX + r * Math.cos(rad(a)), RM + r * Math.sin(rad(a)), (MZ - w) * s];
  const turnedAt = (q, a, prof, s, seg = 20, crease) => lathe(prof.map(([r, w]) => [r, (MZ - w) * s]), seg, "z", crease).translate(MX + q * Math.cos(rad(a)), RM + q * Math.sin(rad(a)), 0), turned = (prof, s, seg, crease) => turnedAt(0, 0, prof, s, seg, crease);
  const arc = (loop, A, s, crease = 35) => solid(outward(ringSoup(A.map((a, i) => (typeof loop === "function" ? loop(a, i) : loop).map(([r, w]) => P(r, a, w, s))))), crease);   // a piece of a ring through the angles A; its section is the closed loop [r, w]
  const slab = (r0, r1, w0, w1) => [[r0, w0], [r1, w0], [r1, w1], [r0, w1]];
  const flat = (L, w0, w1, s) => solid(outward(ringSoup([w0, w1].map((w) => L.map(([x, y]) => [MX + x, RM + y, (MZ - w) * s])))), 30);   // a sheet that stands across the axle: its outline [x, y] from the wheel's middle
  // ---- along the nose strut: k metres down its axis from q, b metres behind it
  const nAt = (q, k, b = 0, z = 0) => [q[0] + nDir.x * k + nDir.y * b, q[1] + nDir.y * k - nDir.x * b, z], DOWN = nDir.toArray();
  const across = (r, z0, z1, p, seg = 14) => at(cyl(r, r, Math.abs(z1 - z0), seg), p[0], p[1], (z0 + z1) / 2, HP, 0, 0), two = (f) => merge([1, -1].flatMap(f));

  // ===================== the leg and the axle
  // ===== the bolt that holds a leg in the body: it goes down through the inner end of the leg, a washer under its head and one over its nut
  const legBolt = (s) => { const a = [mx(LT[0]), LT[2], LT[1] * s], t = unit([-0.011, -0.12, 0.315 * s]), up = unit([0, 0.934, 0.356 * s]), c = add(a, t, 0.024), T = (prof, n, cr) => turn(prof, c, up, n, cr);
    return merge([T([[0, -0.0405], [0.0066, -0.0405], [0.0078, -0.039], [0.0078, 0.0262]], 12), T([[0.0078, 0.0246], [0.0172, 0.0246], [0.0172, 0.0268], [0.0078, 0.0268]], 14), T([[0.0078, -0.0268], [0.0172, -0.0268], [0.0172, -0.0246], [0.0078, -0.0246]], 14),
      T([[0, 0.0348], [0.0118, 0.0348], [0.0136, 0.0335], [0.0136, 0.0268]], 6), T([[0.0078, -0.0365], [0.0136, -0.0365], [0.0136, -0.0268]], 6)]); };
  pair("gear_leg_bolt", ["main_gear_strut", "main_gear_strut"], (s) => [[legBolt(s), M.metal]], { system: "gear", internal: true, explode: [0, 0.16, 0.06], look: [0.7, 0.4, 1] });

  // ===== the four bolts of the axle: from the leg's side through the plate at the axle's foot and the torque plate of the brake; the plate of the fairing (fairing_bracket) lies under three of the heads
  const axleBolts = (s) => merge([45, 135, 225, 315].flatMap((a) => { const T = (r, w0, w1) => { const p = P(0.04, a, (w0 + w1) / 2, s); return at(cyl(r, r, w1 - w0, 6), ...p, HP, 0, 0); }; return [T(0.0062, a === 45 ? 0.119 : 0.1204, 0.1262), T(0.006, 0.0952, 0.1), turnedAt(0.04, a, [[0.0033, 0.1205], [0.0033, 0.0938], [0, 0.0938]], s, 6, 70)]; }));
  pair("axle_attach_bolt", ["main_axle", "main_axle_l"], (s) => [[axleBolts(s), M.metal]], { system: "gear", internal: true, explode: [0, 0, -0.14], look: [0.55, 0.3, -1] });

  // ===== the nut on the end of the axle, that keeps the wheel on: a washer, a nut with slots like a crown, and through two of the slots and the axle the cotter pin with its two ends bent back
  const nut = (s) => { const y = (r, h) => [MX, RM + r, (MZ - h) * s], wire = (pts, ref, caps = false) => sweep(pts, [0.0012, 0.0012], ref, 4, caps);
    const star = steps(0, 5, 5).flatMap((i) => [[-22, 0.0207], [22, 0.0207], [23.5, 0.0156], [36.5, 0.0156]].map(([d, r]) => [r, i * 60 + d])), crownAt = (w, q) => star.map(([r, a]) => P(q || r, a, w, s));
    const crown6 = [crownAt(-0.0868), crownAt(-0.091), crownAt(-0.091, 0.0147), crownAt(-0.0776, 0.0147)];   // the crown: a ring with six slots, two of them over and under the axle; open where it stands on the nut
    return merge([turned([[0.0147, -0.0776], [0.0248, -0.0776], [0.0248, -0.0794], [0.02, -0.0794]], s, 10), turned([[0.024, -0.0794], [0.024, -0.087], [0.0146, -0.087]], s, 6, 25), solid(ringSoup(s > 0 ? crown6 : [...crown6].reverse(), false, false), 25),
      wire([y(-0.0225, -0.0896), y(0.0225, -0.0896)], [0, 0, 1]), wire([y(0.0225, -0.0896), y(0.0253, -0.0873), y(0.0284, -0.0896), y(0.0253, -0.0919), y(0.0225, -0.0896)], [1, 0, 0]), wire([y(-0.0222, -0.0896), y(-0.0238, -0.0945)], [1, 0, 0], true), wire([y(-0.0222, -0.0896), y(-0.0256, -0.0848)], [1, 0, 0], true)]); };
  pair("axle_nut", ["main_axle", "main_axle_l"], (s) => [[nut(s), M.metal]], { system: "gear", internal: true, explode: [0, 0.04, 0.95], look: [0.65, 0.4, 1] });

  // ===== the hub cap: a dish of thin sheet over the end of the axle, its edge screwed to the web of the outer wheel half
  const cap = (s) => merge([turned([[0.0466, -0.0535], [0.0585, -0.0535], [0.0585, -0.0548], [0.0482, -0.0548], [0.0468, -0.057], [0.045, -0.0885], [0.0395, -0.0955], [0.022, -0.0995], [0, -0.1005]], s, 16, 45), ...[30, 150, 270].map((a) => turnedAt(0.0533, a, [[0.0036, -0.0546], [0.003, -0.057], [0, -0.057]], s, 6, 25))]);
  pair("hub_cap", ["main_axle", "main_axle_l"], (s) => [[cap(s), M.prop]], { system: "gear", internal: true, explode: [0, 0.04, 1.08], look: [0.6, 0.35, 1] });

  // ===================== the tyre of the right main wheel, cut open: every layer is a piece of a ring that ends behind the same cut (165 degrees up from straight ahead) and starts a step further forward than the one over it.
  // The outside follows the drawn tyre (main_wheel_tire, gear.js): from the wheel's flange over the moulded rib and the widest line up to the shoulder, and over the shoulder to the crown
  const CUT = 165, skin = [[0.12, 0.0664], [0.128, 0.0705], [0.1305, 0.0685], [0.1745, 0.08], [0.2057, 0.0662]], TY = { system: "gear", internal: true, look: [0.72, 0.62, 1] };
  const crown = (w) => { const k = Math.abs(w); return (k < 0.029 ? RM : k < 0.036 ? lerp(RM, 0.2215, (k - 0.029) / 0.007) : lerp(0.2215, 0.2057, (k - 0.036) / 0.0302)) + 0.0004; }, turnsTo = (a, n) => steps(a, CUT, n);
  // ===== the tread: the rubber that meets the runway, with grooves that run round the tyre
  { const top = [0.0638, 0.036, 0.0343, 0.0307, 0.029], dip = (w, i) => [crown(w) - ([2, 3].includes(i) ? 0.0044 : 0), w], L = [...top.map(dip), ...[...top].reverse().map((w, i) => dip(-w, 4 - i)), [0.2052, -0.0622], [0.2158, -0.0288], [0.2158, 0.0288], [0.2052, 0.0622]];
    detail("tire_tread", "main_wheel_tire", [[arc(L, turnsTo(76, 12), 1, 40), M.rubber]], { ...TY, explode: [0, 0.34, 0] }); }
  // ===== the two sidewalls: from under the edge of the tread down to the bead
  { const T = 0.0032, side = (f) => arc([...skin.map(([r, w]) => [r, (w + 0.0011) * f]), ...[...skin].reverse().map(([r, w]) => [r - (r > 0.2 ? 0.0028 : 0), (w - T) * f])], turnsTo(60, 14), 1, 50);
    detail("tire_sidewall", "main_wheel_tire", [[merge([side(1), side(-1)]), M.rubber]], { ...TY, explode: [0, 0.25, 0] }); }
  // ===== the plies: layers of cord cloth from bead to bead, each ending a step further on; on the two bare steps the cords show, and they cross the ones of the next layer
  { const half = [[0.119, 0.0566, -0.2, 1], [0.1525, 0.0676, -0.2, 1], [0.178, 0.0764, 0, 1], [0.208, 0.0598, 0.7, 0.7], [0.2154, 0.0288, 1, 0.15]], t = 0.0013, at3 = (d) => half.map(([r, w, i, j]) => [r - i * d, w - j * d]), loop = (d) => { const o = at3(d), q = at3(3 * t); return [...o, ...[...o].reverse().map(([r, w]) => [r, -w]), ...q.map(([r, w]) => [r, -w]), ...[...q].reverse()]; };
    const A = [28, 36, 44, 44, 52, 60, 60, 80, 100, 122, 143.5, CUT], D = [2, 2, 2, 1, 1, 1, 0, 0, 0, 0, 0, 0], G = arc((a, i) => loop(D[i] * t), A, 1, 45);
    const cords = [[29, 44, 2, 1], [45, 60, 1, -1]].flatMap(([a0, a1, d, f]) => steps(a0 + 0.5, a1 - 7.7, 3).map((a) => sweep([-1, 1].map((e) => P(0.2154 - d * t + 0.0002, a + 3.6 + 3.6 * e * f, 0.027 * e, 1)), [0.0009, 0.0009], [0, 1, 0], 4)));
    detail("tire_cord_plies", "main_wheel_tire", [[G, M.seat], [merge(cords), M.liner]], { ...TY, explode: [0, 0.16, 0] }); }
  // ===== the two beads: a bundle of steel wire in rubber, that sits on the drum of the wheel and against the inside of its flange; the wire runs on where the rubber stops
  { const S = [[0.1186, 0.0602], [0.1123, 0.0549], [0.1061, 0.0494], [0.1056, 0.042], [0.112, 0.0438], [0.119, 0.0505]], lobe = Array.from({ length: 8 }, (_, i) => { const g = (i / 8) * 2 * Math.PI, r = i % 2 ? 0.0024 : 0.0036; return [0.1118 + r * Math.sin(g), 0.0498 + r * Math.cos(g)]; }), f = (L, e) => L.map(([r, w]) => [r, w * e]);
    detail("tire_bead", "main_wheel_tire", [[merge([1, -1].map((e) => arc(f(S, e), turnsTo(34, 13), 1, 40))), M.rubber], [merge([1, -1].flatMap((e) => [arc(f(lobe, e), steps(14, 36, 3), 1, 50), arc(f(lobe, e), [CUT - 1, CUT + 1.2], 1, 50)])), M.metal]], { ...TY, explode: [0, 0.07, 0] }); }

  // ===== inside the stem of the valve: the core, a small plug with a screwed head, a rubber ring that seals it, a spring, and through its middle the pin that opens it when it is pushed
  const core = (s) => { const T = (prof, seg, cr) => turnedAt(0.083, -48, prof, s, seg, cr), H = steps(0, 1, 12).map((k) => { const g = k * 1.6 * 2 * Math.PI, c = P(0.083, -48, lerp(-0.0555, -0.0632, k), s); return [c[0] + 0.0021 * Math.cos(g), c[1] + 0.0021 * Math.sin(g), c[2]]; });
    return [[merge([T([[0.0009, -0.0797], [0.0029, -0.0797], [0.0029, -0.0757], [0.0019, -0.075], [0.0019, -0.072], [0.0027, -0.0714], [0.0021, -0.0636], [0, -0.063]], 8, 30), T([[0, -0.0822], [0.0009, -0.0822], [0.0009, -0.0797]], 6), sweep([P(0.083, -48, -0.063, s), P(0.083, -48, -0.0535, s)], [0.0007, 0.0007], [1, 0, 0], 4), T([[0, -0.0532], [0.0027, -0.0532], [0.0027, -0.0552], [0, -0.0552]], 8, 30)]), BRASS],
      [sweep(H, [0.0004, 0.0004], [0, 0, 1], 3), M.metal], [T([[0.0021, -0.0702], [0.0032, -0.0697], [0.0031, -0.0675], [0.0021, -0.067]], 8), M.rubber]]; };
  pair("valve_core", ["tire_valve", "tire_valve_l"], core, { system: "gear", internal: true, explode: [0, 0, 0.07], look: [0.8, 0.2, 0.8] });
  // ===== the cap on the end of the valve: hollow, with ribs for the fingers
  const vcap = (s) => { const R = (r, w, k = 0) => Array.from({ length: 20 }, (_, i) => { const g = (i / 20) * 2 * Math.PI, q = P(0.083, -48, w, s), u = r + (i % 2 ? 0 : k); return [q[0] + u * Math.cos(g), q[1] + u * Math.sin(g), q[2]]; }); return solid(outward(ringSoup([R(0.0038, -0.0885), R(0.0038, -0.0795), R(0.0045, -0.0793, 0.0006), R(0.0045, -0.0902, 0.0006), R(0.0034, -0.0918, 0.0004)])), 15); };
  pair("valve_cap", ["tire_valve", "tire_valve_l"], (s) => [[vcap(s), M.metal]], { system: "gear", internal: true, explode: [0, 0, 0.13], look: [0.6, 0.35, 0.8] });

  // ===================== the brake (AN, AQ: where the two anchor bolts are, as in gear.js)
  const AN = [-14, 58], AQ = 0.062, lo = (a) => Math.max(0.0535, 0.0325 / Math.cos(rad(a)));
  // ===== the back plate on the wheel's side of the disc, that carries one of the two linings and is as long as it: the bolts of the cylinder end in it. Its faces stand a hair outside those of the bridge of the caliper (gear.js), so the two never flicker
  const backPlate = (s) => merge([arc((a) => slab(lo(a), 0.1127, 0.0716, 0.0783), steps(-28, 63.6, 11), s), ...[2, 22, 42].map((a) => turnedAt(0.106, a, [[0.0042, 0.0718], [0.0042, 0.07], [0, 0.0696]], s, 8))]);
  pair("brake_back_plate", ["brake_caliper", "brake_caliper"], (s) => [[backPlate(s), M.metal]], { system: "gear", internal: true, explode: [0, 0, 0.09], look: [0.75, 0.3, 1] });
  // ===== the two anchor bolts: their nuts hold them in the body of the caliper, and their smooth ends slide in the bushings of the torque plate
  const anchors = (s) => merge(AN.flatMap((a) => { const T = (prof, seg, cr) => turnedAt(AQ, a, prof, s, seg, cr); return [T([[0, 0.0978], [0.0046, 0.0978], [0.0058, 0.0992], [0.0058, 0.1285]], 10), T([[0.0102, 0.128], [0.0102, 0.1296], [0.0052, 0.1296]], 10), T([[0.0088, 0.1296], [0.0088, 0.1352], [0.0048, 0.1356]], 6, 25), T([[0.0048, 0.1352], [0.0048, 0.139], [0, 0.139]], 8)]; }));
  pair("caliper_anchor_bolt", ["brake_caliper", "brake_caliper"], (s) => [[anchors(s), M.metal]], { system: "gear", internal: true, explode: [0, 0, -0.1], look: [0.75, 0.35, -1] });
  // ===== the rivets of the linings: the head sunk in the face that rubs, the other end opened out behind the plate
  const rivets = (s) => merge([[0.0989, 0.1107], [0.0854, 0.071]].flatMap(([w0, w1]) => [[-16.5, 0.0798], [5, 0.077], [38, 0.062], [55, 0.0798]].map(([a, q]) => { const d = Math.sign(w1 - w0); return turnedAt(q, a, [[0, w0], [0.0044, w0], [0.0026, w0 + 0.002 * d], [0.0036, w1], [0, w1]], s, 6, 30); })));
  pair("lining_rivet", ["brake_lining", "brake_lining"], (s) => [[rivets(s), BRASS]], { system: "gear", internal: true, explode: [0.06, -0.06, 0], look: [0.6, -0.3, -1] });
  // ===== the hose: rubber from the end of the metal tube at the foot of the leg, forward under the leg to the caliper, with a steel end pressed on at each side; long enough to follow the caliper as it slides
  { const LEG = [[mx(LT[0]), LT[2], LT[1]], [MX + 0.01, 0.5, MZ - 0.55], [MX, 0.33, MZ - 0.2], [MX, RM + 0.03, MZ - 0.09]], back = (z, r, s) => { const i = z <= LEG[1][2] ? 1 : z <= LEG[2][2] ? 2 : 3, a = LEG[i - 1], b = LEG[i], k = (z - a[2]) / (b[2] - a[2]); return [lerp(a[0], b[0], k) - r, lerp(a[1], b[1], k), z * s]; };
    const H = (x, y, w, s) => [MX + x, RM + y, (MZ - w) * s], z1 = MZ - 0.26, way = (s) => { const e = back(z1, 0.062, s), f = back(z1 + 0.024, 0.0605, s); return [e, [f[0], f[1] - 0.004, f[2]], H(-0.046, 0.09, 0.213, s), H(-0.008, 0.07, 0.197, s), H(0.036, 0.055, 0.184, s), H(0.074, 0.035, 0.17, s), H(0.0935, 0.0125, 0.153, s), P(0.095, 4, 0.135, s)]; };
    const end = (p, q, r, n) => { const d = unit(add(q, p, -1)); return turn([[0, 0], [r, 0], [r, 0.013], [0.007, 0.0135]].slice(n > 8 ? 0 : 1), p, d, 8, 50); };
    const steel = (s) => { const w = way(s), n = w.length, a = w[n - 1], u = unit(add(w[n - 2], a, -1)); return merge([end(w[0], w[1], 0.0083, 9), end(add(a, u, 0.0065), w[n - 2], 0.0083, 8), turn([[0, -0.002], [0.0088, -0.002], [0.0088, 0.0066], [0.006, 0.0075]], a, u, 6, 25)]); };
    pair("brake_hose", ["brake_line", "brake_line"], (s) => [[pipe(way(s), 0.0065, 14, 7), M.rubber], [steel(s), M.metal]], { system: "gear", internal: true, explode: [0, -0.12, 0], look: [0.45, -0.3, -1] }); }

  // ===================== the two master cylinders at the pilot's pedals: each stands on the slant; [x, y] in its own frame, y along it from its middle
  const MC = [-0.36, -0.18], own = (z, x, y, d = 0) => [pedX - 0.02 + x * Math.cos(0.5) - y * Math.sin(0.5), 0.88 + x * Math.sin(0.5) + y * Math.cos(0.5), z + d];
  // ===== the spring under the piston, that pushes it and the pedal back; its two ends lie flat
  const coil = (z) => sweep(steps(0, 1, 36).map((k) => { const g = k * 4.5 * 2 * Math.PI, y = k < 0.12 ? -0.0555 : k > 0.88 ? -0.0135 : lerp(-0.0555, -0.0135, (k - 0.12) / 0.76); return own(z, 0.0088 * Math.cos(g), y, 0.0088 * Math.sin(g)); }), [0.0013, 0.0013], [-Math.sin(0.5), Math.cos(0.5), 0], 4);
  detail("master_cylinder_spring", "brake_master_cylinder", [[merge(MC.map(coil)), M.metal]], { system: "gear", internal: true, explode: [0.075, -0.137, 0], look: [0.7, 0.2, -1] });
  // ===== the filler: a port on the upper end of the cylinder, where the fluid is kept, and in it a plug with a small hole that lets air in
  const filler = (z) => { const p = own(z, 0.0085, 0.044), T = (prof, n, cr) => turn(prof, p, [0, 1, 0], n, cr); return [merge([T([[0.0066, -0.008], [0.0086, -0.003], [0.0086, 0.0085], [0.0045, 0.0085]], 14, 30), T([[0.0062, 0.0085], [0.0062, 0.0102]], 12), T([[0.006, 0.0102], [0.0092, 0.0102], [0.0092, 0.0162], [0.0082, 0.0172], [0.0016, 0.0172]], 6, 25), T([[0.0016, 0.0172], [0.0016, 0.014]], 8)]), T([[0.0016, 0.0142], [0, 0.0142]], 8)]; }, FI = MC.map(filler);
  detail("brake_fluid_filler", "brake_master_cylinder", [[merge(FI.map((q) => q[0])), M.metal], [merge(FI.map((q) => q[1])), M.dark]], { system: "gear", internal: true, explode: [0, 0.14, 0], look: [0.7, 0.6, -1] });

  // ===================== the plate that carries the fairing of a main wheel: bolted with the axle, it reaches back inside the fairing, whose wall is screwed to it. wall: how far inboard the fairing's skin is, x behind the axle and y over it
  { const wall = (x, y) => { const c = (k) => { const T = [[0.0876, 0.098, 0.1015, 0.0997], [0.0953, 0.1037, 0.1072, 0.1049], [0.1013, 0.1079, 0.1114, 0.1087]][k], i = Math.min(2, Math.max(0, Math.floor(y / 0.04))); return lerp(T[i], T[i + 1], y / 0.04 - i); }, u = Math.min(2, Math.max(0, (x + 0.15) / 0.05)), j = Math.min(1, Math.floor(u)); return lerp(c(j), c(j + 1), u - j); };
    const t = 0.0016, plate = (s) => { const at2 = (x, y, w) => [MX + x, RM + y, (MZ - w) * s], ST = [[-0.051, -0.0185, 0.046, 0.119], [-0.082, 0.012, 0.075, 0], [-0.15, 0.034, 0.09, 0]], W = (x, y, w) => w || wall(x, y) - 0.0022 - t, holes = [[-0.105, 0.032], [-0.105, 0.072], [-0.139, 0.043], [-0.139, 0.0805]];
      const arm = solid(outward(ringSoup(ST.map(([x, a, b, w]) => [at2(x, a, W(x, a, w)), at2(x, b, W(x, b, w)), at2(x, b, W(x, b, w) + t), at2(x, a, W(x, a, w) + t)]))), 20), lip = (k, d) => solid(outward(ringSoup(ST.map(([x, a, b, w]) => { const y = k ? b : a; return [at2(x, y, W(x, y, w) - 0.009), at2(x, y - d, W(x, y, w) - 0.009), at2(x, y - d, W(x, y, w) + t), at2(x, y, W(x, y, w) + t)]; }))), 20);
      const set = (x, y, prof) => turnedAt(Math.hypot(x, y), (Math.atan2(y, x) * 180) / Math.PI, prof, s, 6, 30), screws = holes.flatMap(([x, y]) => { const w = wall(x, y), v = w - 0.0022 - t; return [set(x, y, [[0, w + 0.0024], [0.0046, w]]), set(x, y, [[0.0021, w], [0.0021, w - 0.0085]]), set(x, y, [[0.0046, v], [0.0036, v - 0.0032], [0.0021, v - 0.0032]])]; });
      return [[merge([arm, lip(1, t), lip(0, -t), flat([[-0.051, -0.046], [-0.043, -0.053], [0.041, -0.053], [0.048, -0.045], [0.043, -0.0185], [-0.051, -0.0185]], 0.119, 0.119 + t, s), flat([[-0.051, -0.0185], [-0.0245, -0.0185], [-0.0245, 0.046], [-0.051, 0.046]], 0.119, 0.119 + t, s)]), M.plate], [merge(screws), M.metal]]; };
    pair("fairing_bracket", ["wheel_fairing", "wheel_fairing"], plate, { system: "gear", internal: true, explode: [-0.22, 0.1, -0.16], look: [-1, 0.12, -0.6] }); }

  // ===================== the nose strut
  const LEN = Math.hypot(nMid[0] - nTop[0], nMid[1] - nTop[1]);
  // ===== the strut itself: a cylinder closed on top by a flange with the boss of its filler valve, a band with two ears for the upper torque link, a thicker mouth, and out of it the piston, plainly thinner. It stays a hair inside the finer pieces of
  // the strut (nose_strut_cylinder, nose_strut_valve, nose_strut_piston, steering_collar), which hide it where they are drawn
  { const T = (prof, n = 16, cr = 30) => turn(prof, nTop, DOWN, n, cr), hex = (r, k0, k1) => sweep([nAt(nTop, -k0), nAt(nTop, -k1)], [r, r], [0, 0, 1], 6), hU = nAt(nMid, -0.012, 0.0415);
    redraw("nose_gear_strut", merge([T([[0.0055, -0.052], [0.0055, -0.026], [0.0142, -0.0085], [0.0294, -0.0085], [0.0294, -0.0036], [0.0348, -0.0036], [0.0358, -0.0026], [0.0358, 0.0116], [0.0338, 0.0122], [0.0338, LEN - 0.036], [0.0402, LEN - 0.0355], [0.0402, LEN - 0.027], [0.0338, LEN - 0.0265], [0.0338, LEN - 0.0162], [0.0354, LEN - 0.0132], [0.0354, LEN - 0.0012], [0.0342, LEN - 0.0002], [0.0214, LEN - 0.0002], [0.0214, LEN + 0.058], [0.0196, LEN + 0.061], [0, LEN + 0.061]]),
      T([[0, -0.0702], [0.006, -0.0702], [0.007, -0.0692], [0.007, -0.05]], 10), hex(0.0144, 0.0085, 0.0254), hex(0.0112, 0.0304, 0.0406),
      two((s) => [sweep([nAt(nMid, -0.031, 0.022), hU].map((p) => [p[0], p[1], 0.0316 * s]), (k) => [lerp(0.0049, 0.0092, k), 0.0013], [0.5, 0.85, 0], 8), across(0.0098, 0.0304 * s, 0.0328 * s, hU, 12)])])); }
  // ===== the outer cylinder: a tube with a thicker mouth, where the seals sit and the piston comes out, and a groove for the ring that holds them
  detail("nose_strut_cylinder", "nose_gear_strut", [[turn([[0.0319, 0.0004], [0.0319, LEN - 0.0095], [0.0332, LEN - 0.0095], [0.0332, LEN - 0.0065], [0.0319, LEN - 0.0065], [0.0319, LEN + 0.0004], [0.036, LEN + 0.0004], [0.036, LEN - 0.0135], [0.0344, LEN - 0.016], [0.0344, 0.0004], [0.0319, 0.0004]], nTop, DOWN, 26, 30), M.metal]], { system: "gear", internal: true, explode: [0.16, 0.03, 0], look: [0.75, -0.35, 1] });
  // ===== the two mounts: a collar in two halves, bolted together round the cylinder, on two arms from a foot that is bolted to the bottom of the firewall; they come off upward, along the cylinder. The lower foot is under the edge of the drawn firewall, so it is thicker and reaches the front face of the body (back)
  const mount = (k0, k1, fy, fh, fz, back = WALL + 0.0004) => { const mid = nAt(nTop, (k0 + k1) / 2), h = (k1 - k0) / 2, F = V(...add(nAt(mid, 0, -1), mid, -1)).toArray(), box8 = (p, q, hy0, hz0, hy1, hz1) => X([[rr(p[1], p[2], hy0, hz0, 0.0015, 2), p[0]], [rr(q[1], q[2], hy1, hz1, 0.0015, 2), q[0]]]);
    const ear = (s, f) => { const c = nAt(mid, 0, -0.0048 * f, 0.0465 * s), a = add(c, DOWN, -h), R = (q) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(add(q, F, 0.0042 * i), [0, 0, 1], 0.0085 * j)); return solid(outward(ringSoup([R(a), R(add(c, DOWN, h))])), 30); };
    return merge([turn([[0.0346, 0], [0.0346, 2 * h], [0.0408, 2 * h], [0.0425, 2 * h - 0.0015], [0.0425, 0.0015], [0.0408, 0], [0.0346, 0]], nAt(nTop, k0), DOWN, 16, 30), two((s) => [ear(s, 1), ear(s, -1), turn([[0, -0.0145], [0.0036, -0.0145], [0.0036, 0.0125], [0.0066, 0.0125], [0.0066, 0.0172], [0, 0.0172]], nAt(mid, 0, 0, 0.049 * s), F, 6, 25), turn([[0.0036, -0.0132], [0.0064, -0.0132], [0.0064, -0.009]], nAt(mid, 0, 0, 0.049 * s), F, 6, 25)]),
      two((s) => [box8([WALL + 0.004, fy, fz * 0.62 * s], nAt(mid, 0, 0.031, 0.0285 * s), fh * 0.62, 0.0052, h * 0.8, 0.0075)]), X([[rr(fy, 0, fh, fz, 0.007), back], [rr(fy, 0, fh, fz, 0.007), WALL + 0.0055]]), ...[1, -1].flatMap((u) => [1, -1].map((s) => bolt([WALL + 0.0055, fy + (fh - 0.0068) * u, (fz - 0.0075) * s], [1, 0, 0], 0.005, 0.0045)))]); };
  detail("nose_strut_upper_mount", "nose_gear_strut", [[mount(0.0128, 0.0288, 0.667, 0.0175, 0.044), M.metal]], { system: "gear", internal: true, explode: [-0.077, 0.295, 0], look: [0.8, 0.55, 1] });
  detail("nose_strut_lower_mount", "nose_gear_strut", [[mount(0.074, 0.093, 0.6175, 0.0175, 0.058, WALL - 0.0116), M.metal]], { system: "gear", internal: true, explode: [-0.0485, 0.186, 0], look: [0.8, 0.45, 1] });

  // ===== the steering collar: a ring that turns round the lower end of the cylinder, an arm to each side for a steering rod, and behind it two ears that take the bolt of the upper torque link; it comes off upward too, for the mouth of the cylinder is wider than its ring
  const jU = nAt(nMid, -0.012, 0.0415), jA = [1.4315, 0.4185, 0], jL = nAt(nLow, -0.0265, 0.0465), HORN = (s) => nAt(nMid, -0.015, 0.05, 0.085 * s);   // jU, jA, jL: the three hinges of the torque links, as in gear.js
  { const ear = (s) => sweep([nAt(nMid, -0.031, 0.022), jU].map((p) => [p[0], p[1], 0.0316 * s]), (k) => [lerp(0.0055, 0.0098, k), 0.0019], [0.5, 0.85, 0], 8), arm = (s) => sweep([nAt(nMid, -0.031, 0.006, 0.036 * s), nAt(nMid, -0.0285, 0.027, 0.059 * s), HORN(s)], (k) => [lerp(0.0046, 0.0036, k), lerp(0.0105, 0.0072, k)], DOWN, 8);
    detail("steering_collar", "nose_gear_strut", [[merge([turn([[0.0347, 0], [0.0347, 0.0095], [0.0405, 0.0095], [0.0415, 0.0085], [0.0415, 0.001], [0.0405, 0], [0.0347, 0]], nAt(nMid, -0.036), DOWN, 16, 30), ...[1, -1].flatMap((s) => [arm(s), ear(s), turn([[0.0032, -0.0048], [0.0092, -0.0048], [0.0092, 0.0048], [0.0032, 0.0048], [0.0032, -0.0048]], HORN(s), DOWN, 8)]), ...[1, -1].map((s) => across(0.0104, 0.0299 * s, 0.0333 * s, jU, 12))]), M.plate]], { system: "gear", explode: [-0.0467, 0.179, 0], look: [-0.65, 0.5, 1] }); }

  // ===== the steering rods: from the front end of each spring link a round rod runs down and forward, out under the cowl, to the arm of the collar; its end is an eye, screwed on and locked with a nut, and bolted to the arm.
  // the link itself (steering_bungee) ended in the air over the strut: it is drawn again on the line from its pedal to the collar, a tube with a cap at each end
  { const Q = (s) => [pedX + 0.05, 0.72, 0.192 * s], top = (s) => add(HORN(s), DOWN, -0.0095), dir = (s) => unit(add(Q(s), top(s), -1)), len = Math.hypot(...add(Q(1), top(1), -1)), G = len * 0.6;
    // from the collar's end to the pedal's: an eye, its lock nut, the rod; the housing of the springs, a tube with a screwed cap at each end; a short rod with its lock nut, and the eye that is bolted to the arm of the pedal bar.
    // The rod and the eye at the collar's end stay a hair inside steering_rod, which hides them where it is drawn
    const link = (s) => { const p = top(s), d = dir(s), T = (prof, n, cr = 30) => turn(prof, p, d, n, cr), E = len - 0.0085;
      return [T([[0.0033, 0.0065], [0.0033, 0.0268], [0.0061, 0.0278], [0.0061, 0.0338], [0.0048, 0.0348], [0.0048, G], [0.0092, G], [0.0092, G + 0.005], [0.0138, G + 0.006], [0.0138, G + 0.018], [0.0124, G + 0.019], [0.0124, len - 0.052], [0.0138, len - 0.051], [0.0138, len - 0.039], [0.0092, len - 0.038], [0.0092, len - 0.032], [0.005, len - 0.032], [0.005, E], [0, E]], 10),
        T([[0.0033, 0.0183], [0.0064, 0.0183], [0.0064, 0.0232], [0.0033, 0.0232]], 6, 25), T([[0.005, len - 0.026], [0.0085, len - 0.026], [0.0085, len - 0.02], [0.005, len - 0.02]], 6, 25),
        turn([[0.0034, -0.0031], [0.0075, -0.0031], [0.0075, 0.0031], [0.0034, 0.0031], [0.0034, -0.0031]], p, DOWN, 8), turn([[0.0038, -0.0055], [0.0098, -0.0055], [0.0098, 0.0055], [0.0038, 0.0055], [0.0038, -0.0055]], Q(s), [0, 0, 1], 10)]; };
    redraw("steering_bungee", two(link));
    const rods = two((s) => { const p = top(s), d = dir(s), T = (prof, n, cr) => turn(prof, p, d, n, cr); return [T([[0.0052, 0.03], [0.0052, G + 0.02], [0, G + 0.02]], 8), T([[0.0036, 0.006], [0.0036, 0.031]], 8), T([[0.0036, 0.018], [0.0068, 0.018], [0.0068, 0.0235], [0.0036, 0.0235]], 6, 25), T([[0.0036, 0.0265], [0.0066, 0.0275], [0.0066, 0.034], [0.0052, 0.035]], 8, 30),
        turn([[0.0032, -0.0035], [0.0078, -0.0035], [0.0084, 0], [0.0078, 0.0035], [0.0032, 0.0035]], p, DOWN, 12), turn([[0, -0.0085], [0.0055, -0.0085], [0.0055, -0.0045], [0.0032, -0.0045], [0.0032, 0.0146], [0.0055, 0.0146], [0.0055, 0.0186], [0, 0.0186]], p, DOWN, 6, 25)]; });
    detail("steering_rod", "steering_bungee", [[rods, M.metal]], { system: "gear", internal: true, explode: [0.1, -0.14, 0], look: [0.8, 0.15, 1] }); }

  // ===== the three bolts of the torque links: head, washers and nut outside the arms; the upper one also goes through the ears of the collar
  const linkBolt = (p, r, z, w) => merge([across(r * 0.62, -z - 0.001, z + w + 0.0072, p, 8), ...[1, -1].map((s) => across(r * 1.2, z * s, (z + w) * s, p, 10)), across(r, -z - w - 0.005, -z - w, p, 6), across(r, z + w, z + w + 0.005, p, 6)]);
  detail("torque_link_bolt", "torque_links", [[merge([linkBolt(jU, 0.0088, 0.0335, 0.0015), linkBolt(jL, 0.0072, 0.0277, 0.0013), linkBolt(jA, 0.0092, 0.0222, 0.0015)]), M.metal]], { system: "gear", explode: [-0.02, 0.1, 0], look: [-0.5, 0.35, 1] });
  // ===== the bushings in the hinges: a sleeve pressed into each end of a hinge, with a thin flange outside it; the bolt turns in the sleeve and wears it, not the arm
  const bush = (p, r, R, z, l) => two((s) => [lathe([[r, z * s], [R, z * s], [R, (z - 0.001) * s], [r + 0.0017, (z - 0.001) * s], [r + 0.0017, (z - l) * s], [r, (z - l) * s], [r, z * s]], 8, "z", 50).translate(p[0], p[1], 0)]);
  detail("torque_link_bushing", "torque_links", [[merge([bush(jU, 0.0056, 0.0118, 0.0299, 0.015), bush(jL, 0.0046, 0.0095, 0.0276, 0.011), bush(jA, 0.0058, 0.0125, 0.0221, 0.013)]), BRASS]], { system: "gear", internal: true, explode: [-0.06, -0.09, 0], look: [-0.5, 0.35, 1] });

  // ===== the rod of the shimmy damper: it goes through the damper from end to end, with the piston on it (shimmy_piston, gear.js); its rear end is an eye, bolted to the lug of the part that turns with the wheel. t metres along the damper from its middle, plus toward the tail
  { const DT = Math.PI / 2.4, DC = [nMid[0] + 0.03, nMid[1] + 0.03, 0.07], ax = [-Math.sin(DT), Math.cos(DT), 0], tE = (() => { let t = 0; for (let i = 0; i < 40; i++) { const p = add(DC, ax, t), k = (p[1] - nMid[1]) / nDir.y; t += (p[0] - (nMid[0] + nDir.x * k)) * 0.8; } return t; })(), eye = add(DC, ax, tE), E = (prof, n, cr) => turn(prof, eye, DOWN, n, cr);
    detail("shimmy_damper_rod", "shimmy_damper", [[merge([turn([[0, -0.105], [0.0036, -0.105], [0.0045, -0.104], [0.0045, tE - 0.014], [0.0058, tE - 0.013], [0.0058, tE - 0.0055], [0, tE - 0.0055]], DC, ax, 14, 30), E([[0.0036, -0.0048], [0.0084, -0.0048], [0.0092, -0.0038], [0.0092, 0.0038], [0.0084, 0.0048], [0.0036, 0.0048]], 16, 30), E([[0, -0.009], [0.0066, -0.009], [0.0066, -0.0048], [0.0036, -0.0048], [0.0036, 0.011], [0.0062, 0.011], [0.0062, 0.0146], [0, 0.0146]], 6, 25)]), M.metal]], { system: "gear", internal: true, explode: [-0.235, 0.063, 0], look: [-0.2, 0.45, 1] }); }
}
