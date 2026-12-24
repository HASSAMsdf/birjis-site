// The small parts of the wing seen from outside (group N, from no. 101): model axes, metres (docs/PARTS-3D-HOWTO.md).
// Their places follow the wing, strut, aileron, flap, pitot tube and lamps that are already drawn. How thick a bracket or a rod is drawn, and how many
// hinges, tracks and covers there are, is a choice of the picture, not a dimension of the aircraft (the cards say so in needs_review).
export function wing(K) {
  const { THREE, M, detail, pair, both, adopt, find, onWing, wingPt, wingSt, wingAt, foil, merge, cyl, box, sweep, lathe, at, lerp, V, HP, FL, AL, fc0, ac0, ZR, ST, SB, AF, mx, rad, nacaT, sectionAt, halfAt, solid, outward, ringSoup } = K;
  const AILERON = ["aileron_r", "aileron_l"], FLAPS = ["wing_flaps_r", "wing_flaps_l"], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const rivet = (r = 0.005, h = 0.002) => lathe([[0, h], [r, 0]], 6, "y"), head = lathe([[0, 0.003], [0.0042, 0.003], [0.005, 0]], 6, "y");   // a rivet and a screw head, +Y out of the skin

  // the strip that closes the gap between the wing root and the cabin: the wing's own section, a little fuller, with its row of screws
  const inward = (g) => { for (const [k, q] of [["position", 1], ["normal", -1]]) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + j] *= q; a[i + 3 + j] = a[i + 6 + j] * q; a[i + 6 + j] = t * q; } } return g; };   // the same surface seen from its other side
  const band = (S, s) => foil(S.map(([z, k]) => { const w = wingSt(z, s), c = w.c * lerp(1, 1.012, (k - 1) / 0.055); return { ...w, p: [w.p[0] + (c - w.c) * 0.5, w.p[1], w.p[2]], c, t: AF.t * k }; }), { capA: false, capB: false });
  const rootZ = ZR + 0.015, root = (s) => merge([band([[ZR - 0.05, 1.0], [ZR - 0.04, 1.055], [ZR + 0.035, 1.055], [ZR + 0.043, 1.0]], s), inward(band([[ZR - 0.05, 1.0], [ZR + 0.043, 1.0]], s)),
    ...[0.12, 0.3, 0.48, 0.66, 0.84].flatMap((u) => [1, -1].map((q) => onWing(head, rootZ * s, u, q, 0.0055)))]);
  detail("wing_root_fairing", "wing_skin", [[both(root), M.paint]], { system: "structure", explode: [0, 0.25, 0], look: [0.55, 0.8, 0.9] });

  // the two ends of the strut wear a cuff: it starts as a lip closed on the strut and flares until its edge lies on the skin
  const X0 = mx(0), kX = mx(1) - X0, lowY = (x, z) => { let u = (wingPt(z, 0)[0] - x) / wingAt(z).c, p; for (let i = 0; i < 4; i++) { p = wingPt(z, Math.min(1, Math.max(0, u)), -1); u += (p[0] - x) / wingAt(z).c; } return p[1]; };
  const low = (s) => [mx(SB[0]) - 0.02, SB[2], SB[1] * s], high = (s) => wingPt(ST[1] * s, (wingPt(ST[1], 0)[0] - mx(ST[0])) / wingAt(ST[1]).c, -1, -0.01);
  const cuff = (C, from, out, L, e0, e1, flare, seg = 20) => { const t = V(...sub(C, from)).normalize(), a = V(1, 0, 0), T = [t.x, t.y, t.z]; a.addScaledVector(t, -a.dot(t)).normalize(); const b = new THREE.Vector3().crossVectors(t, a);
    const line = (g, k, w) => { const p = k < 0 ? [(e0[0] - 0.009) * Math.cos(g), (e0[1] - 0.007) * Math.sin(g)] : [lerp(e0[0], e1[0], k) * Math.cos(g), lerp(e0[1], e1[1], k) * Math.sin(g)]; return [0, 1, 2].map((i) => C[i] + a.getComponent(i) * p[0] + b.getComponent(i) * p[1] + T[i] * w); };
    // how far along the strut each line of the cuff meets the skin
    const meet = (g) => { let w = -0.18; while (w < 0.3 && out(line(g, 1, w)) > 0) w += 0.004; let lo = w - 0.004, hi = w; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (out(line(g, 1, m)) > 0) lo = m; else hi = m; } return lo; };
    const G = Array.from({ length: seg }, (_, j) => (j / seg) * 2 * Math.PI), W = G.map(meet);
    const at3 = (g, k) => line(g, flare(k), lerp(-L, meet(g), k)), screw = (g, k) => { const p = at3(g, k), e = 0.02, y = new THREE.Vector3().crossVectors(V(...sub(at3(g + e, k), p)), V(...sub(at3(g, k + e), p))).normalize(), x = new THREE.Vector3().crossVectors(y, t).normalize(); if (y.dot(V(...sub(p, C)).addScaledVector(t, -t.dot(V(...sub(p, C))))) < 0) { y.negate(); x.negate(); }
      return head.clone().applyMatrix4(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)).setPosition(...p)); };
    return merge([solid(outward(ringSoup([-1, 0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => G.map((g, j) => line(g, k < 0 ? k : flare(k), lerp(-L, W[j], Math.max(0, k))))), false, false)), 60), ...[1, 2, 4, 5].map((q) => screw((q * Math.PI) / 3, 0.1))]); };   // two screws on each flat side of the sleeve
  const E = [0.06, 0.0275];   // a close sleeve: the strut's own section is a little smaller
  detail("strut_fairing_upper", "wing_strut", [[both((s) => cuff(high(s), low(s), (p) => lowY(p[0], p[2]) - p[1], 0.17, E, [0.1, 0.052], (k) => k ** 2.2)), M.paint]], { system: "structure", explode: [0, -0.25, 0], look: [0.75, -0.75, 0.9] });
  detail("strut_fairing_lower", "wing_strut", [[both((s) => cuff(low(s), high(s), (p) => Math.abs(p[2]) - halfAt(sectionAt((p[0] - X0) / kX), p[1]), 0.15, E, [0.118, 0.052], (k) => Math.sin(k * HP))), M.paint]], { system: "structure", explode: [0, -0.3, 0], look: [0.6, 0.35, 1] });

  // the ring under the wing by the top of the strut, where the tie-down rope is made fast: a small plate, an eye and the ring that hangs in it
  const ring = (s) => { const p = high(s), z = p[2] + 0.12 * s, u = (wingPt(z, 0)[0] - p[0]) / wingAt(z).c + 0.09, q = wingPt(z, u, -1); return merge([onWing(lathe([[0, 0.004], [0.021, 0.004], [0.024, 0]], 14, "y"), z, u, -1), at(new THREE.TorusGeometry(0.009, 0.004, 6, 12), q[0], q[1] - 0.009, z, 0, HP, 0), at(new THREE.TorusGeometry(0.027, 0.005, 8, 20), q[0], q[1] - 0.04, z)]); };
  detail("wing_tiedown_ring", "wing_skin", [[both(ring), M.metal]], { system: "structure", explode: [0, -0.22, 0], look: [0.5, -0.45, 1] });

  // round covers in the lower skin, each over a place inside the wing that is looked at in an inspection (between the ribs, where detail.js paints them)
  const plate = lathe([[0, 0.004], [0.059, 0.004], [0.065, 0]], 18, "y"), cover = (z) => merge([onWing(plate, z, 0.5, -1), ...[45, 135, 225, 315].map((g) => onWing(at(head, 0.047 * Math.cos(rad(g)), 0.0035, 0.047 * Math.sin(rad(g))), z, 0.5, -1))]);
  detail("wing_inspection_plate", "wing_skin", [[both((s) => merge([1.5, 3.5, 5.5, 7.5, 9.5].map((k) => cover((0.8 + 0.42 * k) * s)))), M.plate]], { system: "structure", explode: [0, -0.25, 0], look: [0.35, -1, 0.45] });

  // a flat frame at the front of a moving surface: its origin in the middle of the rounded nose, x forward along the chord, y up through the wing, z along the span.
  // rn = the nose's radius, xw = the wing's rear face, y(x, s) = the skin there
  const nose = (z, c0) => { const w = wingAt(z), u0 = c0(Math.abs(z)), r = nacaT(u0, AF.t), st = wingSt(Math.abs(z), Math.sign(z)), O = wingPt(z, u0 + r, 0), ex = st.u.map((v) => -v), ey = st.v;
    const frame = (o = O) => new THREE.Matrix4().makeBasis(V(...ex), V(...ey), V(0, 0, 1)).setPosition(...o);
    return { O, ex, ey, u0, c: w.c, rn: r * w.c, xw: r * w.c + 0.006, put: (g) => g.applyMatrix4(frame()), y: (x, s) => dot(sub(wingPt(z, u0 + r - x / w.c, s), O), ey) }; };
  const bar = (p, q, r, seg = 10) => sweep([[...p, 0], [...q, 0]], [r, r], [0, 0, 1], seg), plateZ = (pts, th, z, holes = []) => { const S = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))); for (const h of holes) S.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(...p)))); return at(new THREE.ExtrudeGeometry(S, { depth: th, bevelEnabled: false, curveSegments: 1 }), 0, 0, z - th / 2); };
  // a push-pull rod in that frame, from inside the wing (F) to the bracket under the surface's nose (B): the rod, a bearing eye with its shank and locknut on each end, the bracket and its bolt
  const rod = (n, F, B, r) => { const l = Math.hypot(F[0] - B[0], F[1] - B[1]), u = [(F[0] - B[0]) / l, (F[1] - B[1]) / l], P = (w) => [B[0] + u[0] * w, B[1] + u[1] * w], eye = lathe([[r * 0.6, -r], [r * 1.9, -r], [r * 1.9, r], [r * 0.6, r]], 12, "z"), y = n.y(B[0], -1);
    return n.put(merge([bar(P(r * 5.5), P(l - r * 5.5), r), bar(P(r * 1.6), P(r * 5.5), r * 0.55, 8), bar(P(l - r * 1.6), P(l - r * 5.5), r * 0.55, 8), bar(P(r * 4), P(r * 5.2), r * 1.25, 6), bar(P(l - r * 4), P(l - r * 5.2), r * 1.25, 6), at(eye, ...B, 0), at(eye, ...F, 0),
      at(cyl(r * 0.6, r * 0.6, r * 5, 8), ...B, 0, HP, 0, 0), ...[1, -1].map((k) => at(box(r * 4, y - B[1] + r * 1.6, 0.003), B[0], (y + B[1] - r * 1.6) / 2, k * r * 1.7)), at(box(r * 6.5, 0.003, r * 6), B[0], y - 0.0005, 0)])); };

  // ailerons. Hinges: short lengths of piano hinge at the upper edge of the gap, one leaf on the wing, one on the aileron, the knuckles between them on one pin
  const aZ = [AL[0] + 0.3, (AL[0] + AL[1]) / 2, AL[1] - 0.3], rodZ = 3.85;   // rodZ: where model.js has the aileron's bellcrank
  const hingeA = (z) => { const n = nose(z, ac0), xm = n.xw / 2, ym = (n.y(n.xw, 1) + n.y(0, 1)) / 2 + 0.001, W = 0.1, w = W / 3, leaf = (x, l) => { const u = n.u0 + (n.rn - x) / n.c; return [onWing(box(l, 0.0024, W), z, u, 1, 0.0012), ...[-1, 0, 1].map((k) => onWing(at(rivet(), 0, 0.0024, k * 0.034), z, u, 1))]; };
    return merge([...leaf(n.xw + 0.012, 0.03), ...leaf(-0.012, 0.03), n.put(merge([...[-1, 0, 1].flatMap((k) => { const x = k ? 0.002 : n.xw, y = n.y(x, 1) + 0.0012; return [at(cyl(0.0056, 0.0056, w - 0.002, 7), xm, ym, k * w, HP, 0, 0), at(box(Math.abs(xm - x), 0.0024, w - 0.004), (xm + x) / 2, (ym + y) / 2, k * w, 0, 0, Math.atan2(ym - y, xm - x) + (k ? 0 : Math.PI)),
      ...((X, Y) => { const l = Math.abs(xm - X), m = (l - 0.0075) / 2, q = m / l; return m > 0 ? [at(box(2 * m, 0.0024, w), lerp(X, xm, q), lerp(Y, ym, q), k * w, 0, 0, Math.atan2(ym - Y, xm - X) + (k ? Math.PI : 0))] : []; })(k ? n.xw : 0.002, n.y(k ? n.xw : 0.002, 1) + 0.0012)]; }),   // the last piece: the other leaf, up to this knuckle
      at(cyl(0.0024, 0.0024, W + 0.02, 5), xm, ym, 0, HP, 0, 0), at(box(0.013, 0.002, 0.002), xm, ym, W / 2 + 0.006)]))]); };
  detail("aileron_hinge", "aileron", [[both((s) => merge(aZ.map((z) => hingeA(z * s)))), M.metal]], { system: "controls", explode: [0, 0.2, 0], look: [-0.25, 1, 0.55] });
  // the weights that balance the surface about its hinge: bars along the lower front of its nose, ahead of the hinge line
  const weight = (z, l) => { const g = [-88, -76, -64, -52].map(rad), end = (q) => { const n = nose(q, ac0), P = (r, a) => [0, 1, 2].map((i) => n.O[i] + n.ex[i] * r * Math.cos(a) + n.ey[i] * r * Math.sin(a)); return [...g.map((a) => P(n.rn + 0.01, a)), ...g.slice().reverse().map((a) => P(n.rn - 0.003, a))]; };
    const n = nose(z, ac0); return merge([solid(outward(ringSoup([end(z - l / 2), end(z + l / 2)])), 35), ...[-0.36, 0, 0.36].map((k) => n.put(at(cyl(0.0045, 0.0055, 0.004, 8), Math.cos(rad(-70)) * (n.rn + 0.0115), Math.sin(rad(-70)) * (n.rn + 0.0115), k * l, 0, 0, rad(-70) + HP)))]); };
  pair("aileron_balance_weight", AILERON, (s) => [[merge([-0.8, -0.42, 0.32, 0.72].map((k) => weight((rodZ + k) * s, 0.24))), M.dark]], { system: "controls", explode: [0.08, -0.2, 0], look: [0.5, -0.9, 0.45] });
  // it stays with the wing when the aileron turns: the bracket is so near the hinge line that it hardly moves, and a rod that turned with the surface would come through the skin
  detail("aileron_pushrod", "aileron", [[both((s) => { const n = nose(rodZ * s, ac0); return rod(n, [n.xw + 0.1, 0.008], [-0.012, -n.rn - 0.017], 0.0052); }), M.metal]], { system: "controls", explode: [0, -0.22, 0], look: [0.35, -0.75, 0.9] });

  // flaps. In the frame of the line the flap turns about (model.js), two slots bent round that line are cut in a plate that hangs from the wing; the flap's own bracket carries a roller for each
  // the track and the roller wait (blocked in content/catalog/expansion.json): no document that could be opened says how the flap of the 172S is carried
  const WAIT = false;
  const fZ = [FL[0] + 0.2, FL[1] - 0.24], midF = (FL[0] + FL[1]) / 2, R1 = [-0.02, 0.028], R2 = [-0.075, 0.026], turn = (r, g) => { const c = Math.cos(rad(g)), q = Math.sin(rad(g)); return [r[0] * c - r[1] * q, r[0] * q + r[1] * c]; };
  const axis = (z) => { const n = nose(z, fc0), P = wingPt(z, fc0(Math.abs(z)) + 0.02, -1, 0.045), o = sub(P, n.O), dx = dot(o, n.ex), dy = dot(o, n.ey); return { y: (x) => n.y(x + dx, -1) - dy, put: (g) => n.put(at(g, dx, dy, 0)), edge: n.xw - dx }; };
  const slot = (r, h) => { const e = Math.hypot(...r), k = (g, d) => { const p = turn(r, g); return [p[0] * (1 + d / e), p[1] * (1 + d / e)]; }, S = [0, 10, 20, 30], cap = (g, q) => [60, 0, -60].map((a) => { const p = turn(r, g), n = [p[0] / e, p[1] / e], t = [-n[1] * q, n[0] * q]; return [p[0] + h * (t[0] * Math.cos(rad(a)) + n[0] * Math.sin(rad(a))), p[1] + h * (t[1] * Math.cos(rad(a)) + n[1] * Math.sin(rad(a)))]; });
    return [...S.map((g) => k(g, h)), ...cap(30, 1), ...S.slice().reverse().map((g) => k(g, -h)), ...cap(0, -1).reverse()]; };
  const track = (z) => { const a = axis(z), y = a.y, e = a.edge, out = [[0.17, y(0.17) - 0.001], [e, y(e) - 0.001], [e - 0.012, y(e) - 0.007], [0, y(0) - 0.006], [-0.05, y(-0.05) - 0.006], [-0.082, y(-0.082) - 0.007], [-0.092, 0.041], [-0.098, 0.028], [-0.101, 0.006], [-0.1, -0.015], [-0.095, -0.027], [-0.086, -0.034], [-0.076, -0.034], [-0.066, -0.028], [-0.048, -0.012], [-0.026, -0.002], [0, 0.003], [0.05, 0.008], [0.12, 0.016], [0.17, 0.026]];
    return a.put(merge([plateZ(out, 0.006, 0, [slot(R1, 0.0068), slot(R2, 0.0068)]), at(box(0.125, 0.004, 0.045), e + 0.066, (y(e) + y(0.17)) / 2 - 0.002, 0, 0, 0, Math.atan2(y(0.17) - y(e), 0.17 - e)), ...[0.03, 0.066, 0.102].flatMap((x) => [1, -1].map((k) => at(rivet(), e + x, y(e + x) - 0.0045, k * 0.015, Math.PI, 0, 0)))])); };
  if (WAIT) detail("flap_track", "wing_flaps", [[both((s) => merge(fZ.map((z) => track(z * s)))), M.metal]], { system: "controls", explode: [0.05, -0.25, 0], look: [-0.25, -0.35, 1] });
  const roller = (z, s) => { const a = axis(z), y = a.y, k = -0.011 * s; return a.put(merge([plateZ([[0.0, y(0) + 0.003], [-0.1, y(-0.1) + 0.003], [-0.09, 0.012], [-0.075, 0.01], [-0.02, 0.012], [-0.005, 0.02]], 0.004, k), ...[R1, R2].flatMap((r) => [at(cyl(0.0062, 0.0062, 0.018, 14), ...r, 0, HP, 0, 0), at(cyl(0.011, 0.011, 0.004, 14), ...r, 0.0065 * s, HP, 0, 0), at(cyl(0.0035, 0.0045, 0.004, 8), ...r, 0.0105 * s, s * HP, 0, 0)])])); };
  if (WAIT) pair("flap_roller", FLAPS, (s) => [[merge(fZ.map((z) => roller(z * s, s))), M.dark]], { system: "controls", explode: [0, -0.2, 0], look: [-0.25, -0.35, 1] });
  pair("flap_pushrod", FLAPS, (s) => { const n = nose(midF * s, fc0); return [[rod(n, [n.xw + 0.073, -0.015], [-0.004, -n.rn - 0.012], 0.0063), M.metal]]; }, { system: "controls", explode: [0, -0.22, 0], look: [0.35, -0.75, 0.9] });

  // a patch laid round the leading edge between z0 and z1: v runs from the lower skin (negative) through the nose (0) to the upper (positive), v*v = the chord fraction; lift(v, k) off the skin, k = 0..1 along z
  const leP = (z, v, off = 0) => { const p = wingPt(z, v * v, v < 0 ? -1 : 1), e = 0.004, a = wingPt(z, (v - e) ** 2, v - e < 0 ? -1 : 1), b = wingPt(z, (v + e) ** 2, v + e < 0 ? -1 : 1), t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t); return [p[0] + (t[1] / l) * off, p[1] - (t[0] / l) * off, z]; };
  const lePatch = (z0, z1, v0, v1, lift, nz, nv, hole) => { const T = [], P = (i, j) => { const k = i / nz, v = lerp(v0, v1, j / nv); return leP(lerp(z0, z1, k), v, lift(v, k, j / nv)); }; for (let i = 0; i < nz; i++) for (let j = 0; j < nv; j++) { if (hole && hole(i, j)) continue; const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), e = P(i, j + 1); T.push(...a, ...c, ...b, ...a, ...e, ...c); } return solid(T, 50); };

  // the stall warning's inlet, in the left wing's leading edge just inboard of the strut, a little below the nose: a small plate with an opening. model.js marks it with a plain box further in: this shape takes its place
  const mark = find("stall_warning_inlet"); if (mark) mark.parent.remove(mark);
  const sz = -(ST[1] - 0.18), sv = -0.125, sN = (() => { const a = leP(sz, sv), b = leP(sz, sv, 1); return V(...sub(b, a)); })(), face = (g, lift) => { const p = leP(sz, sv, lift), y = sN, x = new THREE.Vector3().crossVectors(y, V(0, 0, 1)).normalize(); return g.clone().applyMatrix4(new THREE.Matrix4().makeBasis(x, y, V(0, 0, 1)).setPosition(...p)); };
  const oval = (g, k) => at(g, 0, 0, 0, 0, 0, 0, 1, 1, k);
  detail("stall_warning_inlet", "wing_skin", [[merge([lePatch(sz - 0.043, sz + 0.043, sv - 0.052, sv + 0.052, (v, k, q) => (k < 0.01 || k > 0.99 || q < 0.01 || q > 0.99 ? 0 : 0.0025), 6, 6), face(oval(lathe([[0.0075, 0], [0.0075, 0.0055], [0.0105, 0.0055], [0.012, 0.002]], 18, "y"), 1.9), 0), ...[1, -1].map((k) => { const p = leP(sz + 0.033 * k, sv, 0.002); return at(head, 0, 0, 0).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(sN, V(0, 0, 1)).normalize(), sN, V(0, 0, 1)).setPosition(...p)); })]), M.plate],
    [face(oval(lathe([[0, 0.0035], [0.0077, 0.0035]], 18, "y"), 1.9), 0), M.dark, "stall_warning_inlet"]], { system: "instruments", explode: [0.2, -0.08, 0], look: [1, -0.35, -0.45] });

  // the mast that holds the pitot tube below the left wing: model.js draws the tube and a thin core, read here so that this shape follows it
  const pm = []; { const P = find("pitot_static_mesh").geometry.attributes.position; for (let i = 0; i < P.count; i++) if (P.getZ(i) < -1.5) pm.push([P.getX(i), P.getY(i), P.getZ(i)]); }
  const mid = (k) => (Math.min(...pm.map((p) => p[k])) + Math.max(...pm.map((p) => p[k]))) / 2, pz = mid(2), yT = pm.filter((p) => p[0] === Math.max(...pm.map((q) => q[0]))).reduce((a, p, i, A) => a + p[1] / A.length, 0);   // the tube's height, from its front end
  const core = pm.filter((p) => p[1] > yT + 0.03), cx = (Math.min(...core.map((p) => p[0])) + Math.max(...core.map((p) => p[0]))) / 2, uM = (wingPt(pz, 0)[0] - cx) / wingAt(pz).c, yW = lowY(cx, pz), back = pm.reduce((a, p) => Math.min(a, p[0]), 9);
  const mast = (x, y, c, t) => ({ p: [x + c * 0.4, y, pz], c, u: [-1, 0, 0], v: [0, 0, 1], t });
  detail("pitot_mast", "pitot_static", [[merge([foil([mast(cx - 0.004, yW + 0.004, 0.105, 0.36), mast(cx - 0.002, yW - 0.014, 0.088, 0.33), mast(cx + 0.004, (yW + yT) / 2, 0.082, 0.32), mast(cx + 0.012, yT + 0.004, 0.08, 0.32)], { n: 9 }), at(lathe([[0.0125, -0.042], [0.0165, -0.034], [0.0165, 0.03], [0.0125, 0.042]], 14, "x"), cx + 0.012, yT, pz),
    onWing(oval(at(lathe([[0, 0.004], [0.066, 0.004], [0.07, 0]], 20, "y"), 0, 0, 0), 0.5), pz, uM, -1), ...[[0.054, 0], [-0.054, 0], [0, 0.026], [0, -0.026]].map(([x, z]) => onWing(at(head, x, 0.0035, z), pz, uM, -1))]), M.paint]], { system: "instruments", explode: [-0.16, 0.06, 0], look: [0.55, -0.35, 1] });

  // the landing and the taxi light side by side in the left leading edge: the model's own mesh, given the shape of two round lamps in a dark tray
  const lamp = find("landing_lights"), LZ = []; { const P = lamp.geometry.attributes.position; for (let i = 0; i < P.count; i++) LZ.push(P.getZ(i)); } const lm = (Math.min(...LZ) + Math.max(...LZ)) / 2, avg = (a) => a.reduce((p, q) => p + q / a.length, 0), zL = [avg(LZ.filter((z) => z < lm)), avg(LZ.filter((z) => z > lm))], z0 = zL[0] - 0.092, z1 = zL[1] + 0.092, vW = 0.24;
  const RL = 0.044, nx = (z) => wingPt(z, 0)[0], ny = (z) => lerp(wingPt(z, 0)[1], (leP(z, vW)[1] + leP(z, -vW)[1]) / 2, 0.4);   // the lamps look straight ahead, about the middle of the window's height
  lamp.geometry = merge(zL.map((z) => at(lathe([[0, 0.009], [RL * 0.45, 0.0065], [RL * 0.86, -0.001], [RL * 0.86, -0.008]], 20, "x"), nx(z) + 0.006, ny(z), z)));
  const lights = adopt("landing_taxi_lights", "wing_skin", ["landing_lights"], { system: "electrical", explode: [0.22, 0, 0], look: [1, -0.12, -0.35], always: true });
  const tray = new THREE.Mesh(merge([lePatch(z0 + 0.003, z1 - 0.003, 0.004 - vW, vW - 0.004, () => 0.002, 6, 12), ...zL.map((z) => at(lathe([[RL * 0.86, -0.003], [RL * 0.9, 0.002], [RL, -0.001], [RL * 1.03, -0.062]], 20, "x"), nx(z) + 0.006, ny(z), z))]), M.dark); tray.name = "landing_lights";   // the viewer cuts away what bears this name together with the skin
  lights.add(tray);
  // the clear cover over both lamps: it carries the leading edge's line across the opening, held in a frame of screws
  const bulge = (v, k) => { const a = Math.min(1, Math.min(k, 1 - k) / 0.12), b = Math.min(1, (vW - Math.abs(v)) / 0.09), e = (q) => q * q * (3 - 2 * q); return 0.005 + e(Math.max(0, a)) * e(Math.max(0, b)) * (0.013 + 0.014 * Math.min(1, Math.abs(v) / 0.12)); };
  const edge = [[z0, 0], [z1, 0]], scr = (z, v) => { const p = leP(z, v, 0.0055), a = leP(z, v), n = V(...sub(p, a)).normalize(); return head.clone().applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(n, V(0, 0, 1)).normalize(), n, V(0, 0, 1)).setPosition(...p)); };
  detail("light_lens", "wing_skin", [[lePatch(z0, z1, -vW, vW, bulge, 16, 16), M.glass], [merge([lePatch(z0 - 0.012, z1 + 0.012, -vW - 0.012, vW + 0.012, (v, k, q) => (k < 0.001 || k > 0.999 || q < 0.001 || q > 0.999 ? 0.0015 : 0.0055), 18, 18, (i, j) => i > 0 && i < 17 && j > 0 && j < 17), ...edge.flatMap(([z]) => [-0.2, -0.1, 0.1, 0.2].map((v) => scr(z, v))), ...[0.25, 0.5, 0.75].flatMap((k) => [1, -1].map((q) => scr(lerp(z0, z1, k), q * vW)))]), M.plate]], { system: "electrical", explode: [0.4, 0, 0], look: [1, -0.12, -0.35] });
}
