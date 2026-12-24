// The small parts of the landing gear (docs/PARTS-3D-HOWTO.md). Each shape is written in the aircraft's own axes (metres, +X forward, +Y up, +Z right) at its place on the
// drawn aircraft; K is the kit of site/v2/viewer/model.js (addDetails).
// The wheel, the brake and the nose strut are one mesh each in model.js, so nothing here can be adopted: these shapes are laid over the simple ones and hide them.
// A thickness or a bolt circle below is a choice of the picture, not a dimension of the aircraft.
export function gear(K) {
  const { V, M, rad, lerp, steps, solid, outward, ringSoup, lathe, sweep, tube, cyl, box, at, merge, both, detail, pair, sec, sectionAt, halfAt, mx, RM, MX, MZ, LT, RN, NX, nTop, nMid, nLow, nDir, HP } = K;

  // ---- around a main wheel: r from the axle, w metres inboard of the wheel's middle (minus: outboard), a the angle up from straight ahead, s the side
  const P = (r, a, w, s) => [MX + r * Math.cos(rad(a)), RM + r * Math.sin(rad(a)), (MZ - w) * s];
  // a turned shape about the axle: profile [r, w]
  const turned = (prof, s, seg = 24, crease) => lathe(prof.map(([r, w]) => [r, (MZ - w) * s]), seg, "z", crease).translate(MX, RM, 0);
  // a piece of a ring about the axle, from angle a0 to a1; its section is the closed loop [r, w] (or a function of the angle)
  const arc = (loop, a0, a1, s, n = 8) => solid(outward(ringSoup(steps(a0, a1, n).map((a) => (typeof loop === "function" ? loop(a) : loop).map(([r, w]) => P(r, a, w, s))))), 35);
  const slab = (r0, r1, w0, w1) => [[r0, w0], [r1, w0], [r1, w1], [r0, w1]];
  const pin = (r, len, seg, q, a, w, s) => { const p = P(q, a, w, s); return at(cyl(r, r, len, seg), p[0], p[1], p[2], HP, 0, 0); };   // a bolt or a stub along the axle's direction, its middle at w

  const lerpP = (p, q, k) => p.map((v, i) => lerp(v, q[i], k));

  // the leg: the same line the drawn leg follows, and a fairing round its upper part that flares onto the body where the leg comes out
  const legP = [[mx(LT[0]), LT[2], LT[1]], [MX + 0.01, 0.5, MZ - 0.55], [MX, 0.33, MZ - 0.2], [MX, RM + 0.03, MZ - 0.09]];
  const leg = (z, s = 1) => { for (let i = 1; i < 4; i++) if (z <= legP[i][2] || i === 3) { const a = legP[i - 1], b = legP[i], k = (z - a[2]) / (b[2] - a[2]); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), z * s]; } };
  const inBody = (p) => { const c = sectionAt(mx(p[0])); return p[1] > c.bot && p[1] < c.top && halfAt(c, p[1]) > Math.abs(p[2]); };
  const drop = (z, s, af, ab, b) => { const c = leg(z, s), e = leg(z + 0.02, s), t = V(e[0] - c[0], e[1] - c[1], e[2] - c[2]).normalize(), up = V(0, t.z, -t.y).normalize();
    return Array.from({ length: 20 }, (_, i) => { const g = (i / 20) * 2 * Math.PI, x = Math.cos(g), y = Math.sin(g), u = x > 0 ? x * af : x * ab, v = b * y * (x > 0 ? 1 : Math.abs(y) ** 0.7); return [c[0] + u, c[1] + up.y * v, c[2] + up.z * v]; }); };
  const Z0 = (() => { let z = LT[1]; while (inBody(leg(z)) && z < MZ) z += 0.004; return z; })();   // where the leg's middle comes out of the skin
  const Z1 = lerp(Z0, MZ - 0.12, 0.6);
  const legCover = (s) => { const rim = drop(Z0 + 0.02, s, 0.1, 0.24, 0.062), a = leg(Z0, s), b = leg(Z0 + 0.05, s), d = V(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize();
    const onSkin = rim.map((p) => { let q = [...p], k = 0; while (inBody(q) && k++ < 60) q = q.map((v, i) => v - [d.x, d.y, d.z][i] * 0.003); k = 0; while (!inBody(q) && k++ < 60) q = q.map((v, i) => v + [d.x, d.y, d.z][i] * 0.003); return q; });
    return solid(outward(ringSoup([onSkin, drop(Z0 + 0.055, s, 0.086, 0.145, 0.038), drop(Z0 + 0.1, s, 0.08, 0.115, 0.032), ...[0.35, 0.7, 1].map((k) => drop(lerp(Z0 + 0.1, Z1, k), s, lerp(0.08, 0.072, k), lerp(0.115, 0.1, k), lerp(0.032, 0.029, k)))], false, true)), 50); };
  detail("gear_leg_fairing", "main_gear_strut", [[both(legCover), M.paint]], { system: "gear", explode: [0.3, -0.04, 0], look: [0.7, -0.1, 0.9] });

  // the axle: a stub that points outboard from the plate at the foot of the leg, a thread and a slotted nut at its outer end
  const axle = (s) => merge([turned([[0, 0.119], [0.0505, 0.119], [0.0538, 0.1165], [0.0538, 0.1], [0.026, 0.0995], [0.022, 0.085], [0.0185, 0.08], [0.0185, -0.05], [0.0145, -0.052], [0.0145, -0.083], [0.012, -0.085], [0, -0.085]], s, 20),
    turned([[0.0145, -0.068], [0.024, -0.068], [0.024, -0.08], [0.0145, -0.08]], s, 6), ...[45, 135, 225, 315].map((a) => pin(0.0055, 0.008, 6, 0.04, a, 0.1215, s))]);
  pair("main_axle", ["main_wheel_tire", "main_wheel_tire"], (s) => [[axle(s), M.metal]], { system: "gear", internal: true, explode: [0, -0.04, -0.45], look: [-0.3, 0.05, -1] });

  // the outer half of the split wheel: the flange that holds the tyre's bead, the drum that goes under the tyre, the web with its through bolts, the boss for the bearing
  const half = (s) => merge([turned([[0.0305, -0.066], [0.041, -0.066], [0.047, -0.054], [0.088, -0.0525], [0.106, -0.0665], [0.1185, -0.0665], [0.1185, -0.061], [0.1055, -0.05], [0.1015, 0], [0.095, 0], [0.092, -0.04], [0.045, -0.043], [0.041, 0], [0.0305, 0], [0.0305, -0.066]], s, 24),
    ...[90, 210, 330].map((a) => pin(0.0085, 0.009, 6, 0.071, a, -0.057, s))]);
  pair("wheel_half", ["main_wheel_tire", "main_wheel_tire"], (s) => [[half(s), M.metal]], { system: "gear", internal: true, explode: [0, 0, 0.42], look: [0.6, 0.25, 1] });

  // the outer tapered roller bearing: cone, rollers in their cage, and the cup that sits in the boss
  const roll = (s) => merge([turned([[0.0188, -0.069], [0.0225, -0.069], [0.0212, -0.052], [0.0188, -0.052], [0.0188, -0.069]], s, 16), turned([[0.0302, -0.068], [0.0302, -0.053], [0.0272, -0.053], [0.0288, -0.068], [0.0302, -0.068]], s, 16),
    ...Array.from({ length: 12 }, (_, i) => { const a = i * 30, p = P(0.0252, a, -0.0605, s), q = P(0.0242, a, -0.0525, s), o = P(0.0262, a, -0.0685, s); return sweep([o, p, q], (k) => [lerp(0.0034, 0.0029, k), lerp(0.0034, 0.0029, k)], [Math.cos(rad(a)), Math.sin(rad(a)), 0], 6); })]);
  pair("wheel_bearing", ["main_wheel_tire", "main_wheel_tire"], (s) => [[roll(s), M.metal]], { system: "gear", internal: true, explode: [0, 0, 0.3], look: [0.45, 0.2, 1] });

  // the valve of the inner tube comes out through a hole in the outer wheel half
  const valve = (s) => { const S = (r, w0, w1, seg = 10) => { const p = P(0.083, -48, (w0 + w1) / 2, s); return at(cyl(r, r, Math.abs(w1 - w0), seg), p[0], p[1], p[2], HP, 0, 0); }; return [[merge([S(0.0065, -0.046, -0.06), S(0.0042, -0.06, -0.074)]), M.rubber], [merge([S(0.0036, -0.074, -0.08), S(0.0048, -0.08, -0.092)]), M.metal]]; };
  pair("tire_valve", ["main_wheel_tire", "main_wheel_tire"], valve, { system: "gear", internal: true, explode: [0, 0, 0.22], look: [0.5, -0.1, 1] });

  // the brake: a disc that turns with the wheel, and a caliper that straddles its front edge with a lining on each face
  // seen from the leg: a flat ring for the linings, and in its middle a cup whose floor is bolted to the wheel
  const disc = (s) => merge([turned([[0.028, 0.0502], [0.0478, 0.0502], [0.0478, 0.0988], [0.0868, 0.0988], [0.0868, 0.0855], [0.0525, 0.0855], [0.0525, 0.046], [0.028, 0.046], [0.028, 0.0502]], s, 30),
    ...[90, 210, 330].map((a) => pin(0.0055, 0.005, 6, 0.038, a, 0.0522, s))]);
  pair("brake_disc", ["disc_brake", "disc_brake"], (s) => [[disc(s), M.metal]], { system: "gear", internal: true, explode: [0, 0, -0.3], look: [0.7, 0.2, -1], always: true });   // always: it is the only disc drawn
  const pads = (s) => merge([arc(slab(0.0542, 0.0855, 0.099, 0.1065), -28, 63, s), arc(slab(0.0542, 0.0855, 0.0785, 0.0853), -28, 63, s)]);
  const rivets = (s) => merge([[0.103, 0.0088], [0.0817, 0.0088]].flatMap(([w, l]) => [[-20, 0.065], [5, 0.077], [30, 0.065], [52, 0.077]].map(([a, q]) => pin(0.0035, l, 8, q, a, w, s))));
  detail("brake_lining", "disc_brake", [[both(pads), M.dark], [both(rivets), M.metal]], { system: "gear", internal: true, explode: [0.26, -0.2, 0], look: [0.9, -0.75, -0.55] });
  const lo = (a) => Math.max(0.0535, 0.0325 / Math.cos(rad(a))), inlet = 4;   // lo: the caliper's inner edge clears the axle's plate and the leg; inlet: the angle where the hose goes in
  const caliper = (s) => merge([arc((a) => slab(lo(a), 0.112, 0.11, 0.128), -19, 63, s, 10), arc((a) => slab(lo(a), 0.1, 0.1067, 0.11), -21, 63, s, 10),   // the body that holds the pistons, and the pressure plate
    arc((a) => [[0.086, 0.128], [0.106, 0.128], [0.103, 0.137], [0.09, 0.137]], -12, 56, s), arc(slab(0.0885, 0.112, 0.0725, 0.1105), -5, 63, s), arc((a) => slab(lo(a), 0.112, 0.0725, 0.0783), -21, 63, s, 10),   // the fluid gallery, the bridge over the disc's edge, the back plate
    pin(0.015, 0.014, 16, 0.082, 22, 0.133, s), ...[-14, 58].map((a) => pin(0.0085, 0.022, 12, 0.062, a, 0.132, s)), ...[2, 22, 42].map((a) => pin(0.005, 0.006, 6, 0.106, a, 0.131, s))]);
  detail("brake_caliper", "disc_brake", [[both(caliper), M.metal]], { system: "gear", internal: true, explode: [0.32, 0.1, 0], look: [0.9, -0.1, -0.6] });

  // the brake line: a metal tube along the back of the leg, then a rubber hose under the leg to the caliper, with a fitting at each end of the hose
  const lineP = (s) => { const back = (z, r) => { const p = leg(z, s); return [p[0] - r, p[1], p[2]]; }, H = (x, y, w) => [MX + x, RM + y, (MZ - w) * s], z1 = MZ - 0.26, e = back(z1, 0.062), f = back(z1 + 0.024, 0.0605);
    return [[back(Z0 - 0.04, 0.078), back(Z0 + 0.1, 0.077), back(lerp(Z0, z1, 0.6), 0.07), e], [e, [f[0], f[1] - 0.004, f[2]], H(-0.046, 0.09, 0.213), H(-0.008, 0.07, 0.197), H(0.036, 0.055, 0.184), H(0.074, 0.035, 0.17), H(0.0935, 0.0125, 0.153), P(0.095, inlet, 0.135, s)]]; };
  const line = (s) => tube(lineP(s)[0], 0.004, 10), hose = (s) => tube(lineP(s)[1], 0.0065, 30);
  const fittings = (s) => { const [a, b] = lineP(s), n = b.length; return merge([sweep([lerpP(a[2], a[3], 0.93), lerpP(a[2], a[3], 1.02)], [0.0085, 0.0085], [0, 1, 0], 6), sweep([lerpP(b[n - 2], b[n - 1], 0.4), b[n - 1]], [0.0088, 0.0088], [0, 1, 0], 6)]); };
  detail("brake_line", "disc_brake", [[merge([both(line), both(fittings)]), M.metal], [both(hose), M.rubber]], { system: "gear", internal: true, explode: [-0.2, -0.2, 0], look: [0.3, -0.35, -1] });

  // the nose strut's piston: the bright tube that slides in the strut's cylinder; the part that shows is the one the drawn strut shows, the rest is inside
  const along = (q, k) => [q[0] + nDir.x * k, q[1] + nDir.y * k, 0], shows = Math.hypot(nLow[0] - nMid[0], nLow[1] - nMid[1]);
  const rod = merge([sweep([along(nMid, -0.17), along(nMid, shows + 0.001)], [0.0218, 0.0218], [0, 0, 1], 20), ...[[-0.172, -0.155, 0.029], [-0.09, -0.06, 0.029]].map(([a, b, r]) => sweep([along(nMid, a), along(nMid, b)], [r, r], [0, 0, 1], 20))]);
  detail("nose_strut_piston", "nose_gear_strut", [[rod, M.metal]], { system: "gear", internal: true, explode: [nDir.x, nDir.y, 0].map((v) => +(v * 0.17).toFixed(3)), look: [0.8, 0.4, -1] });   // it slides out of the cylinder along its own axis, as far as the fork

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

  // the torque links: two arms hinged to each other behind the strut; the upper one swings on the cylinder, the lower one is a fork that straddles the lug of the collar which turns with the wheel.
  const jU = nAt(nMid, -0.012, 0.0415), jA = [1.4315, 0.4185, 0], jL = nAt(nLow, -0.0265, 0.0465), two = (f) => merge([1, -1].map(f));
  const linkU = merge([arm([[[1.5055, 0.4745, 0], 0.0128, 0.0212], [jA, 0.0128, 0.0145]]), two((s) => arm([[jU, 0.006, 0.0125, 0.0232 * s], [jA, 0.0045, 0.0112, 0.0168 * s]])), across(0.0142, -0.0295, 0.0295, jU, 16)]);
  const linkL = merge([arm([[lerpP(jL, jA, 0.3), 0.0128, 0.0108], [jA, 0.0125, 0.0128]]), two((s) => arm([[jL, 0.0055, 0.0088, 0.0212 * s], [lerpP(jL, jA, 0.6), 0.0045, 0.0092, 0.0118 * s]])), two((s) => across(0.0108, 0.0157 * s, 0.0268 * s, jL, 16))]);
  const bolt = (p, r, z) => merge([across(r * 0.62, -z - 0.004, z + 0.007, p, 10), across(r, -z - 0.005, -z, p, 6), across(r, z, z + 0.005, p, 6)]);
  detail("torque_links", "nose_gear_strut", [[merge([linkU, linkL, across(0.0157, -0.0213, 0.0213, jA, 18)]), M.plate], [merge([bolt(jU, 0.0088, 0.0295), bolt(jL, 0.0072, 0.0268), bolt(jA, 0.0092, 0.0213)]), M.metal]], { system: "gear", explode: [-0.24, 0.02, 0], look: [-0.5, 0.24, -1] });

  // where the tow bar takes hold: a collar with a wider foot just over the wheel's fairing, a lug behind it for the lower torque link, and a short pin with a head on each side
  const col = merge([sweep([nAt(nLow, -0.034), nAt(nLow, -0.0305), nAt(nLow, 0.004)], (k) => (k < 0.1 ? [0.0285, 0.0285] : [0.0325, 0.0325]), [0, 0, 1], 20), sweep([nAt(nLow, -0.0045), nAt(nLow, -0.002), nAt(nLow, 0.014)], (k) => (k < 0.1 ? [0.0305, 0.05] : [0.0325, 0.0525]), [0, 0, 1], 20), arm([[nAt(nLow, -0.02, 0.026), 0.0125, 0.0125], [jL, 0.0125, 0.0098]]), across(0.0104, -0.0148, 0.0148, jL, 16)]), tp = nAt(nLow, -0.0185);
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

  // ---- the low points: a tube from the bottom of the selector and of the strainer, down to a small valve in the bottom of the body that opens when a sampler cup pushes its stem
  const lowPoint = (from, x, z, r) => { const y = sectionAt(mx(x)).bot + (halfAt(sectionAt(mx(x)), sectionAt(mx(x)).bot + 0.004) < Math.abs(z) ? 0.002 : 0), D = (r0, a, b, seg = 14) => at(cyl(r0, r0, a - b, seg), x, y + (a + b) / 2, z);
    const pipe = tube([from, [from[0], from[1] - 0.03, from[2]], [x, y + 0.055, z], [x, y + 0.02, z]], 0.0062, 14);
    return [merge([pipe, D(0.0105, 0.034, 0.018, 6), D(r + 0.0085, 0.0005, -0.0035, 18), D(r, 0.018, -0.02, 6), D(r * 0.8, -0.02, -0.026)]), merge([D(0.0052, -0.026, -0.034, 10), D(0.0078, -0.034, -0.038, 12)])]; };
  const drain = (id, on, sys, from, x, z, r, ex, look) => { const [a, b] = lowPoint(from, x, z, r); detail(id, on, [[a, M.metal], [b, M.dark]], { system: sys, internal: true, explode: ex, look }); };
  drain("fuel_selector_drain", "fuel_selector_valve", "fuel", [0.55, 0.637, 0], 0.55, 0, 0.0115, [0, -0.24, 0], [0.7, -0.35, 1]);
  drain("strainer_drain", "fuel_strainer", "fuel", [1.36, 0.762, -0.2], 1.36, -0.12, 0.0142, [0, -0.26, 0], [0.7, -0.35, -1]);
}
