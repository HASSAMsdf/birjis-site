// The small parts of the cabin (docs/PARTS-3D-HOWTO.md). Each shape is written in the aircraft's own axes (metres, +X forward, +Y up, +Z right) at its place on the
// drawn aircraft; K is the kit of site/v2/viewer/model.js (addDetails).
// Their places follow the seats, the lap belt and the cabin roof that are already drawn. How long an arm or how thick a tube is drawn is a choice of the picture, not a
// dimension of the aircraft. Only the seats and the head rests are marked seen: the others are hidden from outside by the door or by the belts' own setting.
export function cabin(K) {
  const { THREE, V, M, HP, rad, lerp, detail, pair, adopt, both, find, merge, at, box, pad, cyl, lathe, sweep, solid, outward, ringSoup, SFX, SFY, SW, CT, LEAN, backH, FLOOR, wingPt, wingAt, sectionAt, halfAt, mx } = K;
  const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const set = (g, x, y, z, p) => g.applyMatrix4(new THREE.Matrix4().makeBasis(V(...x), V(...y), V(...z)).setPosition(...p));   // from its own axes (right-handed) to the aircraft's

  // ---- the seats. model.js draws a front seat as one mesh: cushion, back, head rest (48 triangles each) and base. The head rest is taken out of it here and becomes a part
  const HEAD = [96 * 3, 144 * 3], cut = (g, keep) => { const n = g.attributes.position.count, out = new THREE.BufferGeometry(); if (n !== 156 * 3) throw new Error("parts: a front seat of model.js has changed, look at the head rest again");
    for (const k of ["position", "normal"]) { const a = g.attributes[k].array, [i, j] = HEAD.map((v) => v * 3); out.setAttribute(k, new THREE.BufferAttribute(keep ? a.slice(i, j) : Float32Array.from([...a.slice(0, i), ...a.slice(j)]), 3)); } return out; };
  const heads = ["seat_left", "seat_right"].map((n) => { const me = find(n), h = cut(me.geometry, true); me.geometry = cut(me.geometry, false); return h; });
  // the rear bench does not slide: it stands on the floor on two feet (model.js leaves room for a rail under every seat). REAR: how far it is behind the front seats
  const bench = find("seat_rear"), bb = new THREE.Box3().setFromBufferAttribute(bench.geometry.attributes.position), REAR = bb.max.x - new THREE.Box3().setFromBufferAttribute(find("seat_left").geometry.attributes.position).max.x;
  bench.geometry = merge([bench.geometry, ...[-0.33, 0.33].map((z) => at(box(0.3, bb.min.y - FLOOR + 0.002, 0.045), SFX + REAR, (bb.min.y + FLOOR) / 2, z))]);
  // the head rests: the two of the front seats, one for each place of the rear bench, and the two posts of each that go down into the seat back
  const post = (x, z) => { const p = (k) => [x - 0.21 - Math.sin(LEAN) * k, CT - 0.03 + Math.cos(LEAN) * k, z]; return sweep([p(backH - 0.13), p(backH + 0.06)], [0.006, 0.006], [0, 0, 1], 6); };
  const rests = merge([...heads, heads[1].clone().translate(REAR, 0, -0.025), heads[0].clone().translate(REAR, 0, 0.025), ...[-1, 1].flatMap((s) => [-0.06, 0.06].flatMap((k) => [post(SFX, SFY * s + k), post(SFX + REAR, (SFY - 0.025) * s + k)]))]);
  adopt("pilot_seat", "seats_rails", ["seat_left"], { system: "cabin", internal: true, seen: true, always: true, explode: [0, 0.06, -0.75], look: [0.75, 0.4, -1] });
  adopt("front_passenger_seat", "seats_rails", ["seat_right"], { system: "cabin", internal: true, seen: true, always: true, explode: [0, 0.06, 0.75], look: [0.75, 0.4, 1] });
  adopt("rear_seat", "seats_rails", ["seat_rear"], { system: "cabin", internal: true, seen: true, always: true, explode: [0.45, 0.08, 0], look: [1, 0.45, 0.6] });
  detail("headrest", "seats_rails", [[rests, M.seat]], { system: "cabin", internal: true, seen: true, always: true, explode: [-0.05, 0.24, 0], look: [0.9, 0.3, 0.8] });   // always: the front ones were drawn in every view before

  // ---- the three controls under the front edge of a front seat (manual, section 7 and figure 7-4). xb: the front face of the seat's base, yc: the underside of the cushion
  const xb = SFX + 0.17, yc = CT - 0.12, bar = (path, r, seg = 8) => sweep(path, [r, r], [0.3, 0.2, 1], seg);
  // fore and aft: a T-shaped handle below the middle of the seat, on one flat stem that is hinged under the front edge. Lifting it pulls, through a short link, a cross tube
  // just above the floor (on the aircraft it reaches both sides of the frame; here it is drawn shorter, so that the close-up stays clear of the instrument panel).
  // The lock pins are not drawn: the figure does not show them
  const grip = (s) => { const z = SFY * s, y0 = FLOOR + 0.105, y1 = FLOOR + 0.079, yt = FLOOR + 0.058, x0 = xb + 0.012, x1 = xb + 0.088, xt = xb + 0.02, xm = lerp(x0, x1, 0.45), ym = lerp(y0, y1, 0.45), p = (x, y, k) => [x, y, z + k];
    return [[merge([sweep([p(x0, y0, 0), p(x1, y1, 0)], [0.0035, 0.011], [0, 0, 1], 6), at(cyl(0.006, 0.006, 0.04, 10), x0, y0, z, HP, 0, 0), ...[-0.017, 0.017].map((k) => at(box(0.022, 0.024, 0.004), xb + 0.009, y0, z + k)),
      bar([p(xm, ym, 0), p(xt + 0.006, yt, 0)], 0.0045), at(cyl(0.0095, 0.0095, 0.02, 10), xt, yt, z, HP, 0, 0),
      bar([p(xt, yt, -0.11), p(xt, yt, 0.11)], 0.0065, 10), ...[-0.092, 0.092].map((k) => at(box(0.032, 0.022, 0.006), xb + 0.014, yt, z + k))]), M.metal],
      [lathe([[0, -0.05], [0.0105, -0.048], [0.0135, -0.038], [0.0095, -0.014], [0.0095, 0.014], [0.0135, 0.038], [0.0105, 0.048], [0, 0.05]], 12, "y").rotateX(HP).translate(x1, y1, z), M.dark]]; };
  const plus = (a, b) => a.map(([g, m], i) => [merge([g, b[i][0]]), m]), join = (f) => plus(f(1), f(-1));   // the same materials of two pieces, one mesh each
  detail("seat_position_handle", "seats_rails", join(grip), { system: "cabin", internal: true, explode: [0.2, 0, 0], look: [0.5, 0.45, -0.85] });
  // the seat back. A front seat: a ribbed release button in the middle, just under the cushion, that is pulled up. The rear bench: a lever below the middle of its frame, that is raised
  const button = (s) => { const z = SFY * s, y = yc - 0.024, x = xb + 0.046; return [[merge([at(box(0.036, 0.004, 0.02), xb + 0.018, y - 0.004, z), at(box(0.004, 0.032, 0.05), xb + 0.002, y - 0.006, z)]), M.metal],
    [merge([at(pad(0.032, 0.018, 0.058, 0.007), x, y, z), ...[-0.018, -0.006, 0.006, 0.018].map((k) => at(box(0.027, 0.004, 0.0055), x, y + 0.0085, z + k))]), M.dark]]; };
  const rearLever = () => { const x = xb + REAR, y = FLOOR + 0.1; return [[merge([at(box(0.004, 0.04, 0.05), x + 0.002, y, 0), at(box(0.024, 0.026, 0.004), x + 0.014, y, 0.013), at(box(0.024, 0.026, 0.004), x + 0.014, y, -0.013), at(cyl(0.0055, 0.0055, 0.036, 8), x + 0.018, y, 0, HP, 0, 0), sweep([[x + 0.018, y, 0], [x + 0.05, y - 0.004, 0], [x + 0.082, y - 0.018, 0]], [0.0095, 0.004], [0, 0, 1], 8)]), M.metal],
    [sweep([[x + 0.074, y - 0.0145, 0], [x + 0.082, y - 0.018, 0], [x + 0.112, y - 0.031, 0], [x + 0.12, y - 0.0345, 0]], (k) => (k > 0.95 ? [0.01, 0.006] : [0.0155, 0.0095]), [0, 0, 1], 10), M.dark]]; };
  detail("seat_recline_lever", "seats_rails", plus(join(button), rearLever()), { system: "cabin", internal: true, explode: [0.16, 0, 0], look: [1, 0.3, -0.6] });
  // the height: a large crank under the right-hand corner of the seat (the occupant's right, so the same side on both seats)
  const crank = (s) => { const z = SFY * s + 0.165, y = FLOOR + 0.085, x = xb + 0.05, a = rad(62), l = 0.058, q = [y + l * Math.sin(a), z + l * Math.cos(a)];
    return [[merge([bar([[xb - 0.004, y, z], [x + 0.004, y, z]], 0.008, 10), at(cyl(0.0125, 0.0125, 0.012, 12), x, y, z, 0, 0, HP), at(cyl(0.0095, 0.0095, 0.012, 10), x, ...q, 0, 0, HP), at(box(0.006, l, 0.015), x, (y + q[0]) / 2, (z + q[1]) / 2, HP - a, 0, 0), at(cyl(0.016, 0.016, 0.008, 12), xb + 0.004, y, z, 0, 0, HP)]), M.metal],
      [lathe([[0, 0.004], [0.0085, 0.004], [0.0105, 0.012], [0.0125, 0.026], [0.011, 0.036], [0.006, 0.041], [0, 0.0415]], 12, "x").translate(x, ...q), M.dark]]; };
  detail("seat_height_crank", "seats_rails", join(crank), { system: "cabin", internal: true, explode: [0.2, 0, 0], look: [0.65, 0.45, -0.7] });

  // the seat rail stop: a small block clamped over the rail at each end of it, held by a bolt through the rail, so that the seat cannot run off. It is on every rail (FAA SAFO 10016);
  // its form is a choice of the picture. The rail is the bar model.js draws under each front seat
  const RX = [SFX + 0.05 - 0.35, SFX + 0.05 + 0.35], RY = 0.0425, saddle = new THREE.Shape([[-0.026, 0.003], [-0.0158, 0.003], [-0.0158, RY + 0.0005], [0.0158, RY + 0.0005], [0.0158, 0.003], [0.026, 0.003], [0.026, RY + 0.018], [0.02, RY + 0.024], [-0.02, RY + 0.024], [-0.026, RY + 0.018]].map((p) => new THREE.Vector2(...p)));
  const stop = (s, e) => { const x = RX[(e + 1) / 2] - e * 0.028, z = SFY * s, bolt = (r, h, k, n) => at(cyl(r, r, h, n), x, FLOOR + 0.03, z + k, HP, 0, 0);
    return merge([at(new THREE.ExtrudeGeometry(saddle, { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02), x, FLOOR, z, 0, HP, 0), bolt(0.0035, 0.062, 0, 8), bolt(0.0095, 0.0016, 0.0268, 12), bolt(0.0075, 0.0055, 0.03, 6), bolt(0.0095, 0.0016, -0.0268, 12), bolt(0.007, 0.005, -0.0295, 6)]); };
  detail("seat_rail_stop", "seats_rails", [[both((s) => merge([stop(s, 1), stop(s, -1)])), M.metal]], { system: "cabin", internal: true, explode: [0, 0.15, 0], look: [0.55, 0.6, -0.7] });

  // ---- the belts. A strap along a path; dir(k): the direction of its width at 0..1 of the path; from, to: the piece of it that is drawn
  const WEB = M.sys_cabin, strap = (pts, dir, width = 0.046, n = 12, t = 0.0026, from = 0, to = 1) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), kk = (i) => lerp(from, to, i / n), P = Array.from({ length: n + 1 }, (_, i) => c.getPoint(kk(i)).toArray());
    return solid(outward(ringSoup(P.map((p, i) => { const g = c.getTangent(kk(i)).toArray(), d = dir(kk(i)), e = unit(add(d, g, -dot(d, g))), h = cross(g, e); return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => add(add(p, e, (a * width) / 2), h, (b * t) / 2)); }))), 30); };
  const mix = (a, b, k) => unit(a.map((v, i) => lerp(v, b[i], k)));

  // the buckle of a front seat stands at the outboard hip, where the lap belt drawn by model.js ends; a short strap holds it from the rear corner of the seat, and the belt's link is pushed in
  const LAP = [0.08, 0.94, 0.46], buckle = (s) => { const X = unit([0.88, 0.4, -0.16 * s]), n0 = [-0.4, 0.75, 0.45 * s], Y = unit(add(n0, X, -dot(n0, X))), Z = cross(X, Y), O = add([LAP[0], LAP[1], LAP[2] * s], X, -0.06), put = (g) => set(g, X, Y, Z, O);
    const link = new THREE.Shape([[-0.012, -0.0125], [0.043, -0.0125], [0.048, -0.029], [0.076, -0.029], [0.08, -0.024], [0.08, 0.024], [0.076, 0.029], [0.048, 0.029], [0.043, 0.0125], [-0.012, 0.0125]].map((p) => new THREE.Vector2(...p))); link.holes.push(new THREE.Path([[0.057, -0.022], [0.057, 0.022], [0.07, 0.022], [0.07, -0.022]].map((p) => new THREE.Vector2(...p))));
    const e = Z[2] * s > 0 ? 1 : -1, w1 = Z.map((v) => v * e);
    return [[merge([put(at(new THREE.ExtrudeGeometry(link, { depth: 0.003, bevelEnabled: false, curveSegments: 1 }), 0, 0.0005, 0, HP, 0, 0)), at(cyl(0.012, 0.012, 0.007, 12), -0.056, 0.841, 0.4945 * s, HP, 0, 0)]), M.metal],
      [merge([put(pad(0.066, 0.023, 0.05, 0.007)), put(at(box(0.012, 0.016, 0.044), -0.034, 0, 0))]), M.dark], [put(at(pad(0.02, 0.014, 0.036, 0.004), 0.0265, 0.0065, 0)), M.tip],
      [strap([[-0.064, 0.832, 0.4945 * s], [-0.045, 0.853, 0.4945 * s], [-0.015, 0.886, 0.489 * s], add(O, X, -0.032)], (k) => mix(unit([0.7, -0.7, 0]), w1, k), 0.044, 9), WEB]]; };
  detail("belt_buckle", "safety_belts", join(buckle), { system: "cabin", internal: true, explode: [0, 0.25, 0], look: [0.2, 1, -0.6] });

  // the inertia reels of the shoulder harness, in the upper cabin: the two front ones side by side on the centreline, a rear one outboard of each passenger.
  // N: the side the strap leaves, U: towards the plate that holds the reel
  const roof = (x) => wingPt(0, (wingPt(0, 0)[0] - x) / wingAt(0).c, -1)[1], RR = 0.024, screw = lathe([[0.0055, 0], [0.0045, -0.003], [0, -0.0035]], 6, "y");   // its head, -Y
  // a round housing with a smaller cap on one end, a foot on the plate, and a small frame under it that the strap comes out through
  const reel = (O, N, U) => { const A = cross(U, N); return set(merge([lathe([[0, -0.037], [RR + 0.0005, -0.0355], [RR + 0.003, -0.032], [RR + 0.003, 0.032], [0, 0.034]], 14, "x"), lathe([[0.017, 0.033], [0.015, 0.04], [0, 0.0405]], 10, "x"), at(box(0.05, 0.016, 0.026), 0, 0.028, 0),
    ...[1, -1].map((k) => at(box(0.0035, 0.034, 0.026), k * 0.029, -0.026, 0.02)), at(box(0.0615, 0.006, 0.005), 0, -0.04, 0.0095), at(box(0.0615, 0.006, 0.005), 0, -0.04, 0.0305)]), A, U, N, O); };
  // a front strap goes from its reel to the inboard shoulder of the seat back, through a guide there, and on over the shoulder to where the belts of model.js begin
  const X0 = -0.25, Y1 = roof(X0), shoulder = (s) => [SFX - 0.21 - Math.sin(LEAN) * backH, CT - 0.03 + Math.cos(LEAN) * backH, 0.11 * s], side = (s) => unit([0.8, 0, 0.6 * s]), hub = (s) => [X0, Y1 - 0.039, 0.048 * s];
  const web = (s, from, to, n) => { const N = side(s), O = hub(s), g = shoulder(s), a = add(O, N, RR - 0.002); return strap([add(a, [0, 1, 0], 0.004), add(a, [0, 1, 0], -0.05), [lerp(O[0], g[0], 0.55), lerp(O[1], g[1], 0.6), lerp(O[2], g[2], 0.75)], [g[0] - 0.01, g[1] + 0.033, g[2]], [g[0] + 0.045, g[1] + 0.021, g[2]], [-0.062, 1.458, 0.11 * s]],
    (k) => mix(cross(N, [0, 1, 0]), [0, 0, 1], Math.min(1, k * 1.8)), 0.044, n, 0.0026, from, to); };
  const guide = (s) => { const g = shoulder(s); return sweep([[-0.03, -0.012], [-0.03, 0.026], [-0.024, 0.032], [0.024, 0.032], [0.03, 0.026], [0.03, -0.012]].map(([z, y]) => [g[0] + 0.004, g[1] + y, g[2] + z]), [0.0035, 0.0035], [1, 0, 0], 5); };
  const plate = merge([at(box(0.15, 0.004, 0.2), X0 - 0.02, Y1 - 0.002, 0), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => at(screw, X0 - 0.02 + a * 0.066, Y1 - 0.004, b * 0.09)))]);
  // a rear reel sits on the cabin lining, which model.js draws about LINER inside the section of the body
  const rear = (s) => { const x = -0.95, y = 1.7, LINER = 0.046, zw = (X, Y) => halfAt(sectionAt(mx(X), LINER), Y), W = [x, y, zw(x, y) * s], U = unit([(zw(x - 0.05, y) - zw(x + 0.05, y)) / 0.1, (zw(x, y - 0.03) - zw(x, y + 0.03)) / 0.06, s]), n0 = [0.35, -U[2] * s, U[1] * -s], N = unit(add(n0, U, -dot(n0, U))), O = add(W, U, -0.0415), A = cross(U, N), f = (k) => [SFX + REAR - 0.21 - Math.sin(LEAN) * k + 0.062, CT - 0.03 + Math.cos(LEAN) * k];
    return [[strap([add(add(O, N, RR - 0.002), U, 0.002), add(add(O, N, RR - 0.003), U, -0.05), [...f(0.5), 0.405 * s], [...f(0.28), 0.41 * s], [...f(0.08), 0.42 * s], [f(0.04)[0] - 0.012, f(0.04)[1], 0.42 * s]], (k) => mix(A.map((v) => v * (A[2] < 0 ? -1 : 1)), [0, 0, 1], Math.min(1, k * 2)), 0.044, 10), WEB],
      [merge([reel(O, N, U), set(box(0.11, 0.004, 0.06), A, U, N, add(W, U, -0.004)), ...[-1, 1].map((k) => set(screw.clone(), A, U, N, add(add(W, U, -0.006), A, k * 0.047)))]), M.metal]]; };
  // one part, two nodes. The first is the front pair of reels with the two ends of their straps, so that the camera goes close to the reels and not to the whole
  // length of the straps (focus in model.js); the second, which always follows it, is the middle of the front straps and the rear pair
  const CUT = [0.3, 0.6];
  pair("inertia_reel", ["safety_belts", "safety_belts"], (s) => (s > 0 ? [[both((q) => merge([web(q, CUT[1], 1, 5), web(q, 0, CUT[0], 5)])), WEB], [merge([plate, both((q) => merge([reel(hub(q), side(q), [0, 1, 0]), guide(q)]))]), M.metal]]
    : plus([[both((q) => web(q, CUT[0], CUT[1], 4)), WEB]], [[both((q) => rear(q)[0][0])]]).concat([[both((q) => rear(q)[1][0]), M.metal]])), { system: "cabin", internal: true, explode: [0, -0.16, 0], look: [1, -0.25, 0.4] });
}
