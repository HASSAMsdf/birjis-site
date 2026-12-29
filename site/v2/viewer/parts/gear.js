// The small parts of the landing gear (docs/PARTS-3D-HOWTO.md). Each shape is written in the aircraft's own axes (metres, +X forward, +Y up, +Z right) at its place on the
// drawn aircraft; K is the kit of site/v2/viewer/model.js (addDetails).
// The wheel, the brake and the nose strut are one mesh each in model.js, so nothing here can be adopted: these shapes are laid over the simple ones and hide them.
// A thickness or a bolt circle below is a choice of the picture, not a dimension of the aircraft.
export function gear(K) {
  const { THREE, V, M, parts, rad, lerp, steps, solid, outward, ringSoup, lathe, sweep, tube, cyl, box, at, merge, both, detail, pair, redraw, sec, sectionAt, halfAt, mx, RM, MX, MZ, LT, RN, NX, nTop, nMid, nLow, nDir, HP, pedX } = K;

  // ---- around a main wheel: r from the axle, w metres inboard of the wheel's middle (minus: outboard), a the angle up from straight ahead, s the side
  const P = (r, a, w, s) => [MX + r * Math.cos(rad(a)), RM + r * Math.sin(rad(a)), (MZ - w) * s];
  // a turned shape about the axle: profile [r, w]
  const turned = (prof, s, seg = 24, crease) => lathe(prof.map(([r, w]) => [r, (MZ - w) * s]), seg, "z", crease).translate(MX, RM, 0);
  // a piece of a ring about the axle, from angle a0 to a1; its section is the closed loop [r, w] (or a function of the angle)
  const arc = (loop, a0, a1, s, n = 8) => solid(outward(ringSoup(steps(a0, a1, n).map((a) => (typeof loop === "function" ? loop(a) : loop).map(([r, w]) => P(r, a, w, s))))), 35);
  const slab = (r0, r1, w0, w1) => [[r0, w0], [r1, w0], [r1, w1], [r0, w1]];
  const pin = (r, len, seg, q, a, w, s) => { const p = P(q, a, w, s); return at(cyl(r, r, len, seg), p[0], p[1], p[2], HP, 0, 0); };   // a bolt or a stub along the axle's direction, its middle at w

  const turnedAt = (q, a, prof, s, seg = 20, crease) => lathe(prof.map(([r, w]) => [r, (MZ - w) * s]), seg, "z", crease).translate(MX + q * Math.cos(rad(a)), RM + q * Math.sin(rad(a)), 0);   // the same about the line that runs beside the axle at (q, a)
  const ringOf = (R, r, h, n = 8, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const g = -((i % n) / n) * 2 * Math.PI; return [R + r * Math.cos(g), h + ry * Math.sin(g)]; });   // the closed round profile of an O-ring or a tube

  const lerpP = (p, q, k) => p.map((v, i) => lerp(v, q[i], k));

  // the leg: the same line the drawn leg follows, and a fairing round its upper part that flares onto the body where the leg comes out
  const legP = [[mx(LT[0]), LT[2], LT[1]], [MX + 0.01, 0.5, MZ - 0.55], [MX, 0.33, MZ - 0.2], [MX, RM + 0.03, MZ - 0.09]];
  const leg = (z, s = 1) => { for (let i = 1; i < 4; i++) if (z <= legP[i][2] || i === 3) { const a = legP[i - 1], b = legP[i], k = (z - a[2]) / (b[2] - a[2]); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), z * s]; } };
  // the drawn leg ran on through the plate of the axle into the brake: here it follows the same line, narrows above the brake and ends on the back of that plate
  redraw("main_gear_strut", both((s) => { const q = (w, y = leg(MZ - w)[1]) => [MX, y, (MZ - w) * s], S = [[0.075, 0.024], [0.065, 0.0227], [0.055, 0.0213], [0.038, 0.0207], [0.0235, 0.0205], [0.0235, 0.019], [0.0235, 0.019]];
    return sweep([...legP.slice(0, 3).map(([x, y, z]) => [x, y, z * s]), q(0.166), q(0.143, RM + 0.054), q(0.123, RM + 0.036), q(0.1135, RM + 0.036)], (k) => S[Math.round(k * 6)], [1, 0, 0], 10); }));
  const inBody = (p) => { const c = sectionAt(mx(p[0])); return p[1] > c.bot && p[1] < c.top && halfAt(c, p[1]) > Math.abs(p[2]); };
  const drop = (z, s, af, ab, b) => { const c = leg(z, s), e = leg(z + 0.02, s), t = V(e[0] - c[0], e[1] - c[1], e[2] - c[2]).normalize(), up = V(0, t.z, -t.y).normalize();
    return Array.from({ length: 20 }, (_, i) => { const g = (i / 20) * 2 * Math.PI, x = Math.cos(g), y = Math.sin(g), u = x > 0 ? x * af : x * ab, v = b * y * (x > 0 ? 1 : Math.abs(y) ** 0.7); return [c[0] + u, c[1] + up.y * v, c[2] + up.z * v]; }); };
  const Z0 = (() => { let z = LT[1]; while (inBody(leg(z)) && z < MZ) z += 0.004; return z; })();   // where the leg's middle comes out of the skin
  const Z1 = lerp(Z0, MZ - 0.12, 0.6);
  const legCover = (s) => { const rim = drop(Z0 + 0.02, s, 0.1, 0.24, 0.062), a = leg(Z0, s), b = leg(Z0 + 0.05, s), d = V(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize();
    const onSkin = rim.map((p) => { let q = [...p], k = 0; while (inBody(q) && k++ < 60) q = q.map((v, i) => v - [d.x, d.y, d.z][i] * 0.003); k = 0; while (!inBody(q) && k++ < 60) q = q.map((v, i) => v + [d.x, d.y, d.z][i] * 0.003); return q; });
    return solid(outward(ringSoup([onSkin, drop(Z0 + 0.055, s, 0.086, 0.145, 0.038), drop(Z0 + 0.1, s, 0.08, 0.115, 0.032), ...[0.35, 0.7, 1].map((k) => drop(lerp(Z0 + 0.1, Z1, k), s, lerp(0.08, 0.072, k), lerp(0.115, 0.1, k), lerp(0.032, 0.029, k)))], false, true)), 50); };
  detail("gear_leg_fairing", "main_gear_strut", [[both(legCover), M.paint]], { system: "gear", explode: [0.3, -0.04, 0], look: [0.7, -0.1, 0.9] });

  // the axle: a stub that points outboard from the plate at the foot of the leg, a spacer that passes through the grease seal, a thread at its outer end;
  // its nut and the four bolts of the plate, which also hold the torque plate of the brake, are axle_nut and axle_attach_bolt (wheels.js)
  const axle = (s) => turned([[0, 0.119], [0.0505, 0.119], [0.0538, 0.1165], [0.0538, 0.1048], [0.026, 0.1048], [0.026, 0.0965], [0.022, 0.085], [0.0185, 0.08], [0.0185, -0.0692], [0.0198, -0.0692], [0.0198, -0.0775], [0.0145, -0.0775], [0.0145, -0.092], [0.012, -0.094], [0, -0.094]], s, 18);
  pair("main_axle", ["main_wheel_tire", "main_wheel_tire"], (s) => [[axle(s), M.metal]], { system: "gear", internal: true, explode: [0, -0.04, -0.45], look: [-0.3, 0.05, -1] });

  // the tyres: a ring of rubber, not a drum. Out of the wheel's flange comes a thick moulded rib, then the sidewall swells to the widest line and rounds over the shoulder to the crown, where straight grooves run round the tyre: one toward each
  // shoulder, and on the nose tyre one in the middle too. The outer radius and the width are the model's own. L: one half, [r, w], from the flange to the crown; the layers of the cut tyre (wheels.js) lie over the same line. It is turned so that one of its corners stands on the ground
  const ring = (L, seg, x, y, z, out = 0) => lathe([1, -1].flatMap((f) => (f > 0 ? L : [...L].reverse().filter(([, w]) => w)).map(([r, w]) => [r, w * f + (w > 0.075 && out * f > 0 ? out : 0)])), seg, "z", 45).rotateZ(rad(270 % (360 / seg))).translate(x, y, z);
  // the wheel in the tyre's hole, in metal: its two faces, each a flange, a web and a hub with the bore for the bearing, and the heads of the tie bolts (of the main wheel on the outer face only: the brake disc stands before the inner one). It is the one mesh a tyre has beside its rubber, and it stays a hair under the
  // finer pieces of the wheel (wheel_half, bearing_cup, wheel_tie_bolt, brake_disc, nose_axle), which hide it where they are drawn. F: [r, w] of one face from the flange to the middle, B: of the other; T: [radius of the bolts' circle, where their heads start and end]
  const disk = (F, B, T, seg, x, y, z, s = 1) => merge([lathe([...F, ...[...B].reverse()].map(([r, w]) => [r, -w * s]), seg, "z", 32), ...[90, 210, 330].flatMap((a) => T.map(([q, r, w0, w1]) => lathe([[0, -w1 * s], [r, -w1 * s], [r, -w0 * s]], 6, "z", 25).translate(q * Math.cos(rad(a)), q * Math.sin(rad(a)), 0)))]).translate(x, y, z);
  const rim = (id, geo) => { const g = parts.get(id), me = new THREE.Mesh(geo.applyMatrix4(g.matrixWorld.clone().invert()), M.metal); me.name = id + "_rim"; me.castShadow = true; g.add(me); };
  // the outer sidewall is a hair wider than the inner one: the look (look.js) weighs the two sides against each other, and so it first shows the outer face, with the hub and the bolts
  redraw("main_wheel_tire", both((s) => ring([[0.1125, 0.0605], [0.128, 0.0705], [0.1305, 0.0685], [0.1745, 0.08], [0.2057, 0.0662], [0.2215, 0.036], [0.2171, 0.0325], [RM, 0.029]], 16, MX, RM, MZ * s, 0.0004 * s)));
  // the edge of each face goes a little way into the rubber, so no gap shows between the two, and the bore goes right through: the axle passes there
  rim("main_wheel_tire", both((s) => disk([[0.128, -0.0655], [0.112, -0.0655], [0.0942, -0.0515], [0.0435, -0.0525], [0.0402, -0.0757], [0.0309, -0.0757]], [[0.128, 0.0655], [0.1165, 0.0652], [0.0915, 0.0465], [0.0285, 0.0456]], [[0.071, 0.0079, -0.0515, -0.0612]], 10, MX, RM, MZ * s, s)));
  redraw("nose_wheel_tire", ring([[0.075, 0.0475], [0.0852, 0.055], [0.0878, 0.0532], [0.1335, 0.065], [0.1655, 0.0515], [0.1775, 0.0335], [0.1735, 0.0305], [0.1788, 0.0275], [RN, 0.0032], [0.1758, 0]], 20, NX, RN, 0));
  { const F = [[0.0785, -0.0455], [0.0785, -0.0512], [0.0715, -0.0512], [0.0575, -0.0375], [0.0295, -0.0345], [0.0262, -0.0362], [0.0158, -0.0362], [0.0094, -0.026], [0, -0.0235]], S = (L) => L.map(([r, w]) => [r, -w]), T = [0.0455, 0.0068, -0.035, -0.0435]; rim("nose_wheel_tire", disk(F, S(F), [T, [T[0], T[1], -T[2], -T[3]]], 12, NX, RN, 0)); }

  // the outer half of the split wheel: the flange that holds the tyre's bead, the drum that goes under the tyre, the web, the boss for the bearing and its grease seal; inside the boss a shoulder on which the bearing's cup sits
  const half = (s) => turned([[0.0305, -0.0765], [0.041, -0.0765], [0.0425, -0.06], [0.047, -0.054], [0.088, -0.0525], [0.106, -0.0665], [0.1185, -0.0665], [0.1185, -0.061], [0.1055, -0.05], [0.1015, 0], [0.095, 0], [0.092, -0.04], [0.045, -0.043], [0.041, 0], [0.0278, 0], [0.0278, -0.053], [0.0305, -0.053], [0.0305, -0.0765]], s, 22);
  pair("wheel_half", ["main_wheel_tire", "main_wheel_tire"], (s) => [[half(s), M.metal]], { system: "gear", internal: true, explode: [0, 0, 0.42], look: [0.6, 0.25, 1] });
  // the bolts that hold the two halves together: they pass through both webs, a washer under the head and under the nut; the nuts are on the brake's side
  const tie = (s) => merge([90, 210, 330].flatMap((a) => [pin(0.0085, 0.007, 6, 0.071, a, -0.0585, s), pin(0.0098, 0.0018, 14, 0.071, a, -0.0543, s), pin(0.0046, 0.1165, 10, 0.071, a, 0.0045, s), pin(0.0098, 0.0018, 14, 0.071, a, 0.0479, s), pin(0.0082, 0.0085, 6, 0.071, a, 0.0531, s)]));
  pair("wheel_tie_bolt", ["wheel_half", "wheel_half_l"], (s) => [[tie(s), M.metal]], { system: "gear", internal: true, explode: [0, 0, 0.15], look: [1, 0.35, 0.75] });

  // the outer tapered roller bearing: cone and rollers in their cage
  const roll = (s) => merge([turned([[0.0188, -0.069], [0.0225, -0.069], [0.0212, -0.052], [0.0188, -0.052], [0.0188, -0.069]], s, 16),
    ...Array.from({ length: 12 }, (_, i) => { const a = i * 30, p = P(0.0249, a, -0.0605, s), q = P(0.024, a, -0.0525, s), o = P(0.0258, a, -0.0685, s); return sweep([o, p, q], (k) => [lerp(0.0032, 0.0028, k), lerp(0.0032, 0.0028, k)], [Math.cos(rad(a)), Math.sin(rad(a)), 0], 6); })]);
  pair("wheel_bearing", ["main_wheel_tire", "main_wheel_tire"], (s) => [[roll(s), M.metal]], { system: "gear", internal: true, explode: [0, 0, 0.3], look: [0.45, 0.2, 1] });

  // the bearing's cup: a hardened ring pressed into the boss of the wheel half, its inner face a cone on which the rollers run
  pair("bearing_cup", ["wheel_bearing", "wheel_bearing_l"], (s) => [[turned([[0.0305, -0.0672], [0.0305, -0.0536], [0.0299, -0.053], [0.0271, -0.053], [0.0291, -0.068], [0.0298, -0.068], [0.0305, -0.0672]], s, 28, 25), M.metal]], { system: "gear", internal: true, explode: [0, 0, 0.042], look: [0.55, 0.2, 1] });
  // the grease seal outside the bearing: a felt ring between two thin metal rings, held in the mouth of the boss by a snap ring; the axle's spacer turns in the felt
  const seal = (s) => [[merge([turned([[0.0215, -0.0694], [0.0302, -0.0694], [0.0302, -0.0702], [0.0215, -0.0702], [0.0215, -0.0694]], s, 20), turned([[0.0225, -0.0738], [0.0302, -0.0738], [0.0302, -0.0746], [0.0225, -0.0746], [0.0225, -0.0738]], s, 20), arc([[0.0284, -0.0748], [0.0306, -0.0748], [0.0306, -0.0761], [0.0284, -0.0761]], 105, 435, s, 16)]), M.metal],
    [turned([[0.02, -0.0704], [0.0298, -0.0704], [0.0298, -0.0736], [0.02, -0.0736], [0.02, -0.0704]], s, 20), M.dark]];
  pair("grease_seal", ["wheel_bearing", "wheel_bearing_l"], seal, { system: "gear", internal: true, explode: [0, 0, 0.2], look: [0.55, 0.2, 1] });

  // the inner tube: a closed rubber ring that fills the tyre and rests on the drum of the wheel; its valve leaves it through a thick round patch on the wheel's side
  const inner = (s) => { const S = (r, w) => P(r, -48, w, s); return merge([turned(ringOf(0.1565, 0.055, 0, 11, 0.0605), s, 24), sweep([S(0.1144, -0.029), S(0.1092, -0.0321)], [0.0128, 0.0128], [0, 0, 1], 14), sweep([S(0.11, -0.0316), S(0.0855, -0.0452)], (k) => [lerp(0.0085, 0.0066, k), lerp(0.0085, 0.0066, k)], [0, 0, 1], 10)]); };
  pair("inner_tube", ["main_wheel_tire", "main_wheel_tire"], (s) => [[inner(s), M.rubber]], { system: "gear", internal: true, explode: [0, 0, 0.22], look: [0.55, 0.2, 1] });

  // the valve of the inner tube comes out through a hole in the outer wheel half
  const valve = (s) => { const S = (r, w0, w1, seg = 10) => { const p = P(0.083, -48, (w0 + w1) / 2, s); return at(cyl(r, r, Math.abs(w1 - w0), seg), p[0], p[1], p[2], HP, 0, 0); }; return [[merge([S(0.0065, -0.046, -0.06), S(0.0042, -0.06, -0.074)]), M.rubber], [S(0.0036, -0.074, -0.088), M.metal]]; };   // its cap and its core: valve_cap, valve_core (wheels.js)
  pair("tire_valve", ["main_wheel_tire", "main_wheel_tire"], valve, { system: "gear", internal: true, explode: [0, 0, 0.22], look: [0.5, -0.1, 1] });

  // the brake: a disc that turns with the wheel, and a caliper that straddles its front edge with a lining on each face
  // seen from the leg: a flat ring for the linings, and in its middle a cup whose floor is bolted to the wheel
  const disc = (s) => merge([turned([[0.028, 0.0502], [0.0478, 0.0502], [0.0478, 0.0988], [0.0868, 0.0988], [0.0868, 0.0855], [0.0525, 0.0855], [0.0525, 0.046], [0.028, 0.046], [0.028, 0.0502]], s, 30),
    ...[90, 210, 330].map((a) => pin(0.0055, 0.005, 6, 0.038, a, 0.0522, s))]);
  pair("brake_disc", ["disc_brake", "disc_brake"], (s) => [[disc(s), M.metal]], { system: "gear", internal: true, explode: [0, 0, -0.3], look: [0.7, 0.2, -1], always: true });   // always: it is the only disc drawn
  // each lining is narrower at its two ends: there the anchor bolts of the caliper pass, in the lugs of the torque plate
  const AN = [-14, 58], AQ = 0.062, padIn = (a) => (a < -0.9 || a > 44.9 ? 0.0742 : 0.0542), pad = (w0, w1, s) => { const A = [-28, -21, -14, -7, -1, -0.8, 8, 17, 26, 35, 44.8, 45, 51, 57, 63]; return solid(outward(ringSoup(A.map((a) => slab(padIn(a), 0.0855, w0, w1).map(([r, w]) => P(r, a, w, s))))), 35); };
  const pads = (s) => merge([pad(0.099, 0.1065, s), pad(0.0785, 0.0853, s)]);
  detail("brake_lining", "disc_brake", [[both(pads), M.dark]], { system: "gear", internal: true, explode: [0.26, -0.2, 0], look: [0.9, -0.75, -0.55] });
  const PIS = [0.082, 22];   // the cylinder of the caliper: how far from the axle, and at which angle
  const lo = (a) => Math.max(0.0535, 0.0325 / Math.cos(rad(a))), inlet = 4;   // lo: the caliper's inner edge clears the axle's plate and the leg; inlet: the angle where the hose goes in
  const caliper = (s) => merge([arc((a) => slab(lo(a), 0.112, 0.11, 0.128), -19, 63, s, 10), arc((a) => slab(lo(a), 0.1, 0.1067, 0.11), -21, 63, s, 10),   // the body that holds the pistons, and the pressure plate
    arc((a) => [[0.086, 0.128], [0.106, 0.128], [0.103, 0.137], [0.09, 0.137]], -12, 56, s), arc(slab(0.0885, 0.112, 0.0725, 0.1105), -5, 63, s),   // the fluid gallery, the bridge over the disc's edge; the cylinder's cover; the bolts of the back plate. The back plate, the two anchor bolts and the rivets of the linings: wheels.js
    pin(0.0195, 0.014, 16, ...PIS, 0.133, s), ...[2, 22, 42].map((a) => pin(0.005, 0.006, 6, 0.106, a, 0.131, s))]);
  detail("brake_caliper", "disc_brake", [[both(caliper), M.metal]], { system: "gear", internal: true, explode: [0.32, 0.1, 0], look: [0.9, -0.1, -0.6] });

  // from far away, when the small parts are not drawn, the brake is a plain saddle over the disc's edge: it stays inside the caliper
  redraw("disc_brake", both((s) => arc(slab(0.1025, 0.1105, 0.0735, 0.1265), -4, 61, s, 6)));
  // inside the caliper: a round piston that pushes the pressure plate, hollow behind, with a groove round it for the O-ring that keeps the fluid in the cylinder
  const pis = (s) => turnedAt(...PIS, [[0, 0.1103], [0.0158, 0.1103], [0.0172, 0.1115], [0.0172, 0.1172], [0.0142, 0.1174], [0.0142, 0.1222], [0.0172, 0.1224], [0.0172, 0.1268], [0.0162, 0.1276], [0.011, 0.1276], [0.011, 0.1175], [0, 0.1175]], s, 22, 30);
  pair("brake_piston", ["disc_brake", "disc_brake"], (s) => [[pis(s), M.metal]], { system: "gear", internal: true, explode: [0.32, 0.1, 0.085], look: [0.9, 0.3, -0.6] });
  pair("brake_piston_seal", ["disc_brake", "disc_brake"], (s) => [[turnedAt(...PIS, ringOf(0.0161, 0.0022, 0.1198, 8), s, 26), M.rubber]], { system: "gear", internal: true, explode: [0.32, 0.1, 0.125], look: [0.9, 0.3, -0.6] });
  // the torque plate: bolted to the plate of the axle, it carries the caliper: the two anchor bolts slide in bushings in its two lugs
  const torque = (s) => { const w0 = 0.1, w1 = 0.1046, R0 = 0.0278, R1 = 0.0535, RL = 0.0108, lug = (d) => { const c = AQ * Math.cos(rad(d)); return Math.max(R1, c + Math.sqrt(Math.max(0, RL * RL - AQ * AQ + c * c))); };
    // its outline, [angle, radius]: the round hub, and from it a straight edge to the far side of each lug
    const far = [0, 3.4, 6.4].map((d) => [d, lug(d)]).concat([[46.5, R1]]), near = [3.4, 6.4, 9, 10].map((d) => [d, lug(d)]), L = [...far.map(([d, r]) => [AN[0] - d, r]).reverse(), ...near.map(([d, r]) => [AN[0] + d, r]), ...steps(AN[0] + 14, AN[1] - 14, 4).map((g) => [g, R1]), ...near.map(([d, r]) => [AN[1] - d, r]).reverse(), ...far.map(([d, r]) => [AN[1] + d, r]), ...steps(AN[1] + 46.5, 360 + AN[0] - 46.5, 9).slice(1).map((g) => [g, R1])];
    return [merge([solid(outward(ringSoup(L.map(([g, r]) => slab(R0, r, w0, w1).map(([q, w]) => P(q, g, w, s))), false, false)), 35), ...AN.map((a) => turnedAt(AQ, a, [[0.006, 0.0994], [0.0084, 0.0994], [0.0084, 0.1064], [0.006, 0.1064], [0.006, 0.0994]], s, 14))]), M.metal]; };
  pair("brake_torque_plate", ["disc_brake", "disc_brake"], (s) => [torque(s)], { system: "gear", internal: true, explode: [0, 0, -0.37], look: [0.7, 0.1, -1] });
  // the bleeder: a small hollow screw with a nipple at the low end of the caliper's passage, and its dust cap
  const bleed = (s) => { const a = -12, t = [Math.sin(rad(a)), -Math.cos(rad(a))], q = P(0.0955, a, 0.1335, s), S = (r, k0, k1, seg = 10, r1 = r) => sweep([k0, k1].map((k) => [q[0] + t[0] * k, q[1] + t[1] * k, q[2]]), (k) => [lerp(r, r1, k), lerp(r, r1, k)], [0, 0, 1], seg); return [[merge([S(0.0036, -0.006, 0.004), S(0.0062, 0.003, 0.0095, 6), S(0.0036, 0.0095, 0.0135), S(0.0044, 0.0135, 0.0165, 10, 0.003)]), M.metal], [merge([S(0.0056, 0.0165, 0.025, 12, 0.005), S(0.0036, 0.025, 0.0275, 10)]), M.rubber]]; };
  pair("brake_bleeder", ["disc_brake", "disc_brake"], bleed, { system: "gear", internal: true, explode: [0.32, 0.02, 0], look: [1, -0.3, -0.42] });

  // the brake line: a metal tube along the back of the leg, with the fitting to which the hose is screwed; the rubber hose from there under the leg to the caliper is brake_hose (wheels.js). It is drawn from inside the leg's fairing, which hides
  // the rest of its way to the body: drawn up to the body, its cut end stood right before the eye when the brake is looked at alone (look.js), and hid it like a big cone
  const lineP = (s) => { const back = (z, r) => { const p = leg(z, s); return [p[0] - r, p[1], p[2]]; }, H = (x, y, w) => [MX + x, RM + y, (MZ - w) * s], z1 = MZ - 0.26, e = back(z1, 0.062), f = back(z1 + 0.024, 0.0605);
    return [[back(lerp(Z0, z1, 0.3), 0.077), back(lerp(Z0, z1, 0.65), 0.07), e], [e, [f[0], f[1] - 0.004, f[2]], H(-0.046, 0.09, 0.213), H(-0.008, 0.07, 0.197), H(0.036, 0.055, 0.184), H(0.074, 0.035, 0.17), H(0.0935, 0.0125, 0.153), P(0.095, inlet, 0.135, s)]]; };
  const line = (s) => { const [a] = lineP(s); return merge([sweep(a, [0.0032, 0.0032], [0, 1, 0], 8), sweep([lerpP(a[1], a[2], 0.84), a[2]], [0.0085, 0.0085], [0, 1, 0], 6)]); };
  detail("brake_line", "disc_brake", [[both(line), M.metal]], { system: "gear", internal: true, explode: [-0.2, -0.2, 0], look: [0.3, -0.35, -1] });

  // the nose strut's piston: the bright tube that slides in the strut's cylinder; the part that shows is the one the drawn strut shows, the rest is inside
  const along = (q, k) => [q[0] + nDir.x * k, q[1] + nDir.y * k, 0], shows = Math.hypot(nLow[0] - nMid[0], nLow[1] - nMid[1]);
  // a turned shape about the strut's axis: profile [r, k], k metres down from the mouth of the cylinder
  const down = (prof, seg = 20, crease) => at(lathe(prof.map(([r, k]) => [r, -k]), seg, "y", crease), nMid[0], nMid[1], 0, 0, 0, Math.atan2(nDir.x, -nDir.y));
  const rod = down([[0.0186, -0.172], [0.029, -0.172], [0.029, -0.155], [0.0218, -0.155], [0.0218, -0.09], [0.029, -0.09], [0.029, -0.06], [0.0218, -0.06], [0.0218, shows + 0.001], [0, shows + 0.001], [0, 0.0155], [0.0186, 0.0155], [0.0186, -0.172]], 22);
  detail("nose_strut_piston", "nose_gear_strut", [[rod, M.metal]], { system: "gear", internal: true, explode: [nDir.x, nDir.y, 0].map((v) => +(v * 0.17).toFixed(3)), look: [0.8, 0.4, -1] });   // it slides out of the cylinder along its own axis, as far as the fork
  // the orifice: a tube that hangs from the top of the cylinder into the hollow piston, and at its foot a plate with one small hole; the fluid must pass that hole when the piston moves
  const orif = down([[0.0118, -0.187], [0.0315, -0.187], [0.0315, -0.1815], [0.0148, -0.1815], [0.0148, -0.108], [0.0178, -0.1075], [0.0178, -0.1025], [0.0168, -0.1015], [0.0085, -0.1015], [0.0042, -0.1045], [0.0042, -0.1075], [0.0118, -0.1085], [0.0118, -0.187]], 20, 30);
  detail("strut_orifice", "nose_gear_strut", [[orif, M.metal]], { system: "gear", internal: true, explode: [nDir.x, nDir.y, 0].map((v) => +(v * -0.1).toFixed(3)), look: [0.75, -0.55, -1] });
  // the metering pin: it stands on a base plug that rests on the floor of the hollow piston, and goes up with it through the orifice's hole into the tube. It is thicker towards its foot, so the ring that is left open in the hole grows narrower as the strut
  // is pushed in. It is long enough to stay in the hole, and thin enough not to touch it (the hole's radius is 0.0042), as far as the piston is drawn to move either way
  const pinM = down([[0, -0.1495], [0.0016, -0.1495], [0.0023, -0.148], [0.003, -0.1], [0.0038, -0.045], [0.0038, -0.002], [0.0072, -0.002], [0.0082, -0.001], [0.0082, 0.0045], [0.0165, 0.0045], [0.018, 0.006], [0.018, 0.0152], [0, 0.0152]], 16, 30);
  detail("strut_metering_pin", "nose_strut_piston", [[pinM, M.metal]], { system: "gear", internal: true, explode: [nDir.x, nDir.y, 0].map((v) => +(v * -0.2).toFixed(3)), look: [0.75, 0.35, -1] });   // out of the piston along the strut's axis, to stand between it and the orifice
  // the seals in the mouth of the cylinder, round the piston: an O-ring, under it (away from the pressure) the back-up ring that supports it, and at the mouth the wiper that keeps dirt out
  const back = (k) => down([[0.0222, k], [0.0312, k], [0.0312, k + 0.0035], [0.0222, k + 0.0035], [0.0222, k]], 18);
  detail("strut_seal", "nose_gear_strut", [[merge([down(ringOf(0.0267, 0.0046, -0.0365, 8), 18), down([[0.0222, -0.0135], [0.0312, -0.0135], [0.0312, -0.0045], [0.0258, -0.0045], [0.0222, 0.0005], [0.0222, -0.0135]], 18)]), M.rubber], [back(-0.0312), M.plate]], { system: "gear", internal: true, explode: [nDir.x, nDir.y, 0].map((v) => +(v * 0.085).toFixed(3)), look: [0.8, 0.45, -1] });

  // ---- what hangs on the nose strut and on the legs
  // a point of the nose strut: k metres along its axis from q (plus: down), b metres behind the axis
  const nAt = (q, k, b = 0, z = 0) => [q[0] + nDir.x * k + nDir.y * b, q[1] + nDir.y * k - nDir.x * b, z];
  // a flat forged arm in the strut's plane: stations [point, half width along z, half depth, z of its middle]; its edges are bevelled
  const arm = (S) => { const [a, b] = [S[0][0], S[S.length - 1][0]], t = V(b[0] - a[0], b[1] - a[1], 0).normalize();
    return solid(outward(ringSoup(S.map(([p, w, d, z = 0]) => [[1, -0.55], [1, 0.55], [0.6, 1], [-0.6, 1], [-1, 0.55], [-1, -0.55], [-0.6, -1], [0.6, -1]].map(([i, j]) => [p[0] - t.y * j * d, p[1] + t.x * j * d, z + i * w])))), 30); };
  const across = (r, z0, z1, p, seg = 14) => at(cyl(r, r, Math.abs(z1 - z0), seg), p[0], p[1], (z0 + z1) / 2, HP, 0, 0);   // a round piece that lies across the strut

  // the air valve on the top of the strut: the flange that closes the cylinder, a hexagonal body with a smaller swivel nut on it, the threaded stem and its cap
  const up = (r, k0, k1, seg = 16) => sweep([nAt(nTop, -k0), nAt(nTop, -k1)], [r, r], [0, 0, 1], seg);
  detail("nose_strut_valve", "nose_gear_strut", [[merge([up(0.0365, -0.012, 0.004, 20), up(0.03, 0.004, 0.009, 20), up(0.015, 0.009, 0.026, 6), up(0.0085, 0.026, 0.03, 12), up(0.0118, 0.03, 0.041, 6), up(0.0058, 0.041, 0.05, 10)]), M.metal],
    [merge([up(0.0088, 0.05, 0.057, 6), up(0.0074, 0.057, 0.071, 12)]), M.dark]], { system: "gear", internal: true, explode: [-0.05, 0.19, 0], look: [0.8, 0.45, -1] });

  // the torque links: two arms hinged to each other behind the strut; the upper one swings on the cylinder, the lower one is a fork that straddles the lug of the collar which turns with the wheel. Their bolts and bushings: wheels.js
  const jU = nAt(nMid, -0.012, 0.0415), jA = [1.4315, 0.4185, 0], jL = nAt(nLow, -0.0265, 0.0465), two = (f) => merge([1, -1].map(f));
  const linkU = merge([arm([[[1.5055, 0.4745, 0], 0.0128, 0.0212], [jA, 0.0128, 0.0145]]), two((s) => arm([[jU, 0.006, 0.0125, 0.0232 * s], [jA, 0.0045, 0.0112, 0.0168 * s]])), across(0.0142, -0.0295, 0.0295, jU, 16)]);
  const linkL = merge([arm([[lerpP(jL, jA, 0.3), 0.0128, 0.0108], [jA, 0.0125, 0.0128]]), two((s) => arm([[jL, 0.0055, 0.0088, 0.0212 * s], [lerpP(jL, jA, 0.6), 0.0045, 0.0092, 0.0118 * s]])), two((s) => across(0.0108, 0.0157 * s, 0.0268 * s, jL, 16))]);
  detail("torque_links", "nose_gear_strut", [[merge([linkU, linkL, across(0.0157, -0.0213, 0.0213, jA, 18)]), M.plate]], { system: "gear", explode: [-0.24, 0.02, 0], look: [-0.5, 0.24, -1] });

  // the shimmy damper lies beside the strut: a small closed cylinder that is held by a lug on the fixed cylinder of the strut, and whose rod ends in an eye, bolted to the lug of the collar that turns with the wheel. The rod goes through both end caps
  // (the handbook's photograph), and on top of the cylinder is the plug through which it is filled. The finer rod, its eye and bolt are shimmy_damper_rod (wheels.js): the ones here lie a hair inside them
  // t metres along it from its middle, plus toward the tail; the eye is level with the strut's axis
  const DT = Math.PI / 2.4, DC = [nMid[0] + 0.03, nMid[1] + 0.03, 0.07], dAt = (t, y = 0, z = 0) => [DC[0] - Math.sin(DT) * t + Math.cos(DT) * y, DC[1] + Math.cos(DT) * t + Math.sin(DT) * y, DC[2] + z], damp = (prof, seg = 16, crease) => at(lathe(prof, seg, "y", crease), ...DC, 0, 0, DT);
  const eyeT = (() => { let t = 0; for (let i = 0; i < 40; i++) { const p = dAt(t), k = (p[1] - nMid[1]) / nDir.y; t += (p[0] - (nMid[0] + nDir.x * k)) * 0.8; } return t; })(), eye = dAt(eyeT);
  { const tA = -0.045, zA = -0.0305, over = (prof, n, p, a, cr = 30) => at(lathe(prof, n, "y", cr), ...p, 0, 0, a), UP = DT - HP, ALONG = Math.atan2(nDir.x, -nDir.y);   // tA, zA: the bolt of the fixed end, beside the band round the cylinder
    const ears = [1, -1].map((f) => solid(outward(ringSoup([0.0046, 0.0082].map((y) => [[-0.0085, -0.012], [-0.0085, -0.031], [-0.0048, -0.038], [0.0048, -0.038], [0.0085, -0.031], [0.0085, -0.012]].map(([t, z]) => dAt(tA + t, y * f, z))))), 30));
    redraw("shimmy_damper", merge([damp([[0, -0.1045], [0.0034, -0.1045], [0.0041, -0.1037], [0.0041, -0.0945], [0.009, -0.0945], [0.0098, -0.0905], [0.0178, -0.0895], [0.0178, -0.079], [0.0158, -0.0775], [0.0158, -0.0555], [0.0174, -0.0545], [0.0174, -0.0355], [0.0158, -0.0345], [0.0158, -0.0045], [0.0178, -0.003], [0.0178, 0.0075], [0.0098, 0.0085], [0.009, 0.0125], [0.0041, 0.0125], [0.0041, eyeT - 0.0055]], 14, 30),
      over([[0.0038, -0.0042], [0.0087, -0.0042], [0.0087, 0.0042], [0.0038, 0.0042], [0.0038, -0.0042]], 12, eye, ALONG), over([[0.0072, 0.013], [0.0072, 0.0185], [0.0035, 0.0185]], 10, dAt(-0.02), UP), over([[0, 0.0245], [0.0056, 0.0245], [0.0056, 0.0185]], 6, dAt(-0.02), UP),
      ...ears, over([[0, 0.0124], [0.0056, 0.0124], [0.0056, 0.0082]], 6, dAt(tA, 0, zA), UP), over([[0.0056, -0.0082], [0.0056, -0.0124], [0, -0.0124]], 6, dAt(tA, 0, zA), UP), over([[0.0078, -0.0042], [0.0078, 0.0042]], 10, dAt(tA, 0, zA), UP),
      solid(outward(ringSoup(steps(-12, 60, 4).map((a) => [[0.0357, -0.0255], [0.0388, -0.0245], [0.0388, -0.0035], [0.0357, -0.0025]].map(([r, k]) => nAt(nMid, k, -r * Math.sin(rad(a)), r * Math.cos(rad(a))))))), 40),   // the foot of the lug, bent round the strut's cylinder
      sweep([nAt(nMid, -0.014, -0.0155, 0.0335), nAt(nMid, -0.0105, -0.036, 0.0385), dAt(tA + 0.006, 0, zA)], (k) => [lerp(0.0098, 0.0042, k), lerp(0.0068, 0.005, k)], [nDir.x, nDir.y, 0], 8)])); }
  const turnZ = Math.atan2(nDir.x, -nDir.y);
  // the piston in the damper, a ring on the rod; the rod with its eye and the bolt of the eye: shimmy_damper_rod (wheels.js)
  const head = damp([[0.0046, -0.046], [0.0128, -0.046], [0.0136, -0.045], [0.0136, -0.0425], [0.0118, -0.042], [0.0118, -0.038], [0.0136, -0.0375], [0.0136, -0.035], [0.0128, -0.034], [0.0046, -0.034], [0.0046, -0.046]], 20, 30);
  detail("shimmy_piston", "shimmy_damper", [[head, M.metal], [merge([damp(ringOf(0.0126, 0.0017, -0.04, 6), 16), ...[1, -1].map((f) => at(cyl(0.0017, 0.0017, 0.0126, 8), ...dAt(-0.04, 0.0085 * f), 0, 0, DT))]), M.dark]], { system: "gear", internal: true, explode: [-0.145, 0.039, 0], look: [-0.2, 0.45, 1] });

  // where the tow bar takes hold: a collar with a wider foot just over the wheel's fairing, a lug behind it for the lower torque link, beside it a lug that rises to the eye of the shimmy damper, and a short pin with a head on each side
  const kE = (eye[1] - nMid[1]) / nDir.y + 0.005, k0 = shows - 0.0345, flat = (ka, kb, za, zb) => { const k = (ka + kb) / 2; return at(box(0.018, kb - ka, zb - za), nMid[0] + nDir.x * k, nMid[1] + nDir.y * k, (za + zb) / 2, 0, 0, turnZ); };
  const col = merge([flat(kE, kE + 0.006, 0.04, 0.0795), flat(kE + 0.006, k0, 0.04, 0.046), flat(k0, k0 + 0.0055, 0.0215, 0.046), sweep([nAt(nLow, -0.034), nAt(nLow, -0.0305), nAt(nLow, 0.004)], (k) => (k < 0.1 ? [0.0285, 0.0285] : [0.0325, 0.0325]), [0, 0, 1], 20), sweep([nAt(nLow, -0.0045), nAt(nLow, -0.002), nAt(nLow, 0.014)], (k) => (k < 0.1 ? [0.0305, 0.05] : [0.0325, 0.0525]), [0, 0, 1], 20), arm([[nAt(nLow, -0.02, 0.026), 0.0125, 0.0125], [jL, 0.0125, 0.0098]]), across(0.0104, -0.0148, 0.0148, jL, 16)]), tp = nAt(nLow, -0.0185);
  detail("tow_bar_pins", "nose_gear_fork", [[merge([col, ...[1, -1].map((s) => across(0.0125, 0.026 * s, 0.038 * s, tp))]), M.plate], [merge([1, -1].flatMap((s) => [across(0.0068, 0.036 * s, 0.056 * s, tp, 12), across(0.0098, 0.056 * s, 0.061 * s, tp, 12)])), M.metal]], { system: "gear", explode: [0.3, 0.05, 0], look: [0.7, 0.4, -1] });

  // the nose wheel's axle: a rod through both legs of the fork and the hub, a spacer on each side of the hub, a washer and a thin nut outside each leg, all inside the wheel's fairing
  const axN = [NX, RN, 0], ends = (f) => merge([1, -1].flatMap(f));
  detail("nose_axle", "nose_wheel_tire", [[merge([across(0.0095, -0.0963, 0.0963, axN, 16), ends((s) => [across(0.0165, 0.036 * s, 0.0735 * s, axN, 16), across(0.0205, 0.0715 * s, 0.0745 * s, axN, 16), across(0.0195, 0.0912 * s, 0.0928 * s, axN, 16), across(0.0155, 0.0928 * s, 0.0954 * s, axN, 6)])]), M.metal]], { system: "gear", internal: true, explode: [0, 0, 0.36], look: [0.55, 0.3, 1] });

  // the fairing of the nose wheel: a hollow shell, open underneath for the tyre and on top for the collar; blunt nose, flat bottom, tail cut off short. u goes from its nose to its tail, the heights are parts of its depth
  const FL = 0.77, FH = 0.29, F0 = 0.12, SH = [   // [u, top, bottom, half width in metres]
    [-0.006, 0.525, 0.365, 0.02], [0.004, 0.575, 0.325, 0.0285], [0.03, 0.635, 0.27, 0.041], [0.06, 0.695, 0.185, 0.0525], [0.1, 0.785, 0.085, 0.0655], [0.158, 0.885, 0.005, 0.081], [0.24, 0.965, -0.012, 0.0955], [0.33, 1.008, -0.012, 0.102], [0.411, 1.013, -0.012, 0.103],
    [0.55, 0.998, -0.012, 0.101], [0.642, 0.962, -0.012, 0.0935], [0.76, 0.912, 0.02, 0.082], [0.86, 0.866, 0.062, 0.068], [0.94, 0.825, 0.105, 0.055], [0.99, 0.7, 0.27, 0.042], [1.008, 0.625, 0.37, 0.034]];
  const shell = (t) => SH.map(([u, a, b, w], i) => { const s = { ...sec(NX + (0.4 - u) * FL + (i === 0 ? -t : i === SH.length - 1 ? t : 0), w - t, F0 + FH * a - t, F0 + FH * b + t, 2.8, 0.46), eb: w > 0.09 ? 4.8 : w > 0.08 ? 3.9 : 3 };
    const lo = -Math.acos((Math.min(0.07, 0.7 * w) / w) ** (s.eb / 2)), hi = Math.acos((Math.min(0.035, 0.4 * w) / w) ** 1.4), H = [-HP, lo, lo * 0.72, lo * 0.42, 0, hi * 0.36, hi * 0.7, hi, HP], q = (a, m) => { const c = Math.cos(a), n = Math.sin(a), e = n >= 0 ? s.et : s.eb; return [s.x, s.wy + Math.sign(n) * Math.abs(n) ** (2 / e) * (n >= 0 ? s.top - s.wy : s.wy - s.bot), m * Math.max(0, c) ** (2 / e) * s.hw]; };
    return [...H.map((a) => q(a, 1)), ...H.slice(1, -1).reverse().map((a) => q(a, -1))]; });
  const fair = (() => { const A = shell(0), B = shell(0.0022), T = [], n = A[0].length, t3 = (a, b, c) => T.push(...a, ...b, ...c), q4 = (a, b, c, e) => { t3(a, b, c); t3(a, c, e); };
    const half = n / 2, open = (i, j) => { if (i < 0 || i > SH.length - 2) return false; const k = ((j % n) + n) % n; return ((k === 0 || k === n - 1) && i >= 5 && i <= 9) || ((k === half - 1 || k === half) && i === 8); };   // the cells left out: under the wheel, round the collar
    for (let i = 0; i < SH.length - 1; i++) for (let j = 0; j < n; j++) { if (open(i, j)) continue; const k = (j + 1) % n; q4(A[i][j], A[i][k], A[i + 1][k], A[i + 1][j]); q4(B[i][j], B[i + 1][j], B[i + 1][k], B[i][k]);
      if (open(i, j - 1)) q4(A[i][j], A[i + 1][j], B[i + 1][j], B[i][j]); if (open(i, j + 1)) q4(A[i + 1][k], A[i][k], B[i][k], B[i + 1][k]); if (open(i - 1, j)) q4(A[i][k], A[i][j], B[i][j], B[i][k]); if (open(i + 1, j)) q4(A[i + 1][j], A[i + 1][k], B[i + 1][k], B[i + 1][j]); }
    for (const [R, i, f] of [[A, 0, 1], [B, 0, -1], [A, SH.length - 1, -1], [B, SH.length - 1, 1]]) { const r = R[i], c = [r[0][0], (r[0][1] + r[half][1]) / 2, 0]; for (let j = 0; j < n; j++) { const a = r[j], b = r[(j + 1) % n]; f > 0 ? t3(c, b, a) : t3(c, a, b); } }
    return solid(outward(T), 38); })();
  detail("nose_wheel_fairing", "nose_gear_fork", [[merge([fair, ...[1, -1].map((s) => across(0.011, 0.091 * s, 0.0992 * s, [NX - 0.014, RN + 0.066, 0], 10))]), M.paint]], { system: "gear", explode: [0.62, -0.02, 0], look: [0.75, 0.3, 1], always: true });   // always: model.js draws no fairing of its own on the nose wheel

  // the step on each leg, just below the leg's fairing: a bracket clamped round the leg, a level tread on two ribs, and under the bracket the pad for a jack
  const step = (s) => { const z0 = Z1 + 0.012, z1 = z0 + 0.05, c = leg(z0, 1), y = c[1] + 0.036, X = c[0], W = 0.078, D = 0.094, zi = z0 - 0.012;
    const wrap = (z, d = 0) => { const p = leg(z, s), e = leg(z + 0.02, s), t = V(e[0] - p[0], e[1] - p[1], e[2] - p[2]).normalize(), n = V(0, t.z, -t.y).normalize(); if (n.y < 0) n.negate(); return Array.from({ length: 16 }, (_, i) => { const g = (i / 16) * 2 * Math.PI; return [p[0] + Math.cos(g) * (0.0615 - d), p[1] + n.y * Math.sin(g) * (0.0262 - d), p[2] + n.z * Math.sin(g) * (0.0262 - d)]; }); };
    const rib = (x) => { const w = 0.0035, zo = zi + D - 0.008, q = [[zi + 0.004, y - 0.005], [zo, y - 0.005], [zo, y - 0.017], [z1 - 0.004, leg(z1, 1)[1] - 0.004], [zi + 0.016, leg(zi + 0.016, 1)[1]]]; return solid(outward(ringSoup([x - w, x + w].map((v) => q.map(([a, b]) => [v, b, a * s])))), 20); };
    const pan = at(box(2 * W, 0.006, D), X, y - 0.003, (zi + D / 2) * s), lip = at(box(2 * W, 0.013, 0.004), X, y - 0.0065, (zi + D - 0.002) * s), jz = (z0 + z1) / 2 + 0.004, j = leg(jz, s);
    const cup = lathe([[0, 0.012], [0.016, 0.012], [0.021, 0.004], [0.021, -0.012], [0.0155, -0.012], [0.0135, -0.005], [0, -0.004]], 16, "y").translate(j[0], j[1] - 0.034, j[2]);
    return [merge([solid(outward(ringSoup([wrap(z0), wrap(z1), wrap(z1, 0.004), wrap(z0, 0.004), wrap(z0)], false, false)), 35), rib(X - 0.036), rib(X + 0.036), pan, lip, cup]), merge([at(box(2 * W - 0.014, 0.0022, D - 0.014), X, y + 0.0009, (zi + D / 2) * s), ...[-2, -1, 0, 1, 2].map((k) => at(box(2 * W - 0.022, 0.0026, 0.0055), X, y + 0.0028, (zi + D / 2 + k * 0.0145) * s))])]; };
  const st = [step(1), step(-1)];
  detail("cabin_step", "main_gear_strut", [[merge([st[0][0], st[1][0]]), M.plate], [merge([st[0][1], st[1][1]]), M.dark]], { system: "structure", explode: [0.06, 0.26, 0], look: [0.55, 0.55, 0.95] });

  // inside each brake master cylinder: the rod the toe pedal pushes down and the piston with its O-ring; the spring under it: master_cylinder_spring (wheels.js)
  const master = (z) => { const C = [pedX - 0.02, 0.88, z], L = (prof, seg, crease) => at(lathe(prof, seg, "y", crease), ...C, 0, 0, 0.5);
    return [L([[0, -0.012], [0.0118, -0.012], [0.0118, -0.007], [0.0095, -0.0065], [0.0095, -0.0025], [0.0118, -0.002], [0.0118, 0.002], [0.0068, 0.003], [0.0068, 0.016], [0.0042, 0.017], [0.0042, 0.0635], [0, 0.0635]], 14, 30), L(ringOf(0.0108, 0.0021, -0.0045, 5), 10)]; }, mc = [-0.36, -0.18].map(master);
  detail("master_cylinder_piston", "brake_master_cylinder", [[merge(mc.map((q) => q[0])), M.metal], [merge(mc.map((q) => q[1])), M.rubber]], { system: "gear", internal: true, explode: [-0.072, 0.132, 0], look: [0.35, 0.15, -1] });

  // ---- the low points: a tube from the bottom of the selector and of the strainer, down to a small valve in the bottom of the body that opens when a sampler cup pushes its stem
  const lowPoint = (from, x, z, r) => { const y = sectionAt(mx(x)).bot + (halfAt(sectionAt(mx(x)), sectionAt(mx(x)).bot + 0.004) < Math.abs(z) ? 0.002 : 0), D = (r0, a, b, seg = 14) => at(cyl(r0, r0, a - b, seg), x, y + (a + b) / 2, z);
    const pipe = tube([from, [from[0], from[1] - 0.03, from[2]], [x, y + 0.055, z], [x, y + 0.02, z]], 0.0062, 14);
    return [merge([pipe, D(0.0105, 0.034, 0.018, 6), D(r + 0.0085, 0.0005, -0.0035, 18), D(r, 0.018, -0.02, 6), D(r * 0.8, -0.02, -0.026)]), merge([D(0.0052, -0.026, -0.034, 10), D(0.0078, -0.034, -0.038, 12)])]; };
  const drain = (id, on, sys, from, x, z, r, ex, look) => { const [a, b] = lowPoint(from, x, z, r); detail(id, on, [[a, M.metal], [b, M.dark]], { system: sys, internal: true, explode: ex, look }); };
  drain("fuel_selector_drain", "fuel_selector_valve", "fuel", [0.55, 0.637, 0], 0.55, 0, 0.0115, [0, -0.24, 0], [0.7, -0.35, 1]);
  drain("strainer_drain", "fuel_strainer", "fuel", [1.36, 0.762, -0.2], 1.36, -0.12, 0.0142, [0, -0.26, 0], [0.7, -0.35, -1]);
}
