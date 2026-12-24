// The small parts of the cabin (docs/PARTS-3D-HOWTO.md). Each shape is written in the aircraft's own axes (metres, +X forward, +Y up, +Z right) at its place on the
// drawn aircraft; K is the kit of site/v2/viewer/model.js (addDetails).
// Their places follow the seats, the lap belt and the cabin roof that are already drawn. How long an arm or how thick a tube is drawn is a choice of the picture, not a
// dimension of the aircraft. Only the seats and the head rests are marked seen: the others are hidden from outside by the door or by the belts' own setting.
export function cabin(K) {
  const { THREE, V, M, HP, rad, lerp, detail, pair, adopt, both, find, merge, at, box, pad, cyl, lathe, sweep, solid, outward, ringSoup, SFX, SFY, SW, CT, LEAN, backH, FLOOR, wingPt, wingAt, sectionAt, halfAt, mx, steps, tab, clamp, DOOR, SILL, FW, WS1 } = K;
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

  // ===================== the doors' inside, the lining, the floor and the loose equipment. Where a part sits fore and aft comes from the information manual when it gives it (figure 6-4, the arms of the
  // equipment list): FS(q) = data X of a fuselage station of q inches. Its form, its size and what the manual does not say are choices of the picture (the cards say so in needs_review)
  const FS = (q) => FW + q * 0.0254, DOORS = ["cabin_door", "cabin_door"], wall = (X, H, t = 0.02) => halfAt(sectionAt(X, t), H);   // wall: the half width of the lining t inside the skin
  const mirror = (g) => { const o = g.clone(); for (const k of ["position", "normal"]) { const a = o.attributes[k].array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j], q = j === 2 ? -1 : 1; a[i + j] *= q; a[i + 3 + j] = a[i + 6 + j] * q; a[i + 6 + j] = t * q; } } return o; };   // the left one of a right-hand shape (merged: no index)
  const basis = (y) => { const x = unit(add([1, 0, 0], y, -y[0])); return [x, y, cross(x, y)]; };   // the axes of something that stands on a surface: y its normal, x as far forward as it can be
  const hand = (s, L) => L.map(([g, m]) => [s > 0 ? g : mirror(g), m]), twoOf = (L) => L.map(([g, m]) => [merge([g, mirror(g)]), m]);
  const head = lathe([[0.0046, 0], [0.0038, 0.0016], [0, 0.0021]], 8, "y"), stud = at(new THREE.ConeGeometry(0.0046, 0.002, 6, 1, true), 0, 0.001, 0), inward = (g) => g.clone().rotateX(-HP);   // a screw head, +Y out; stud: the same with fewer triangles, for long rows; inward: looking to the middle of the cabin from the right-hand wall
  const loft = (S) => solid(outward(ringSoup(S)), 40), rrect = (w, h, r, n = 2) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => steps(0, 1, n).map((k) => { const g = (q + k) * HP; return [a * (w / 2 - r) + r * Math.cos(g), b * (h / 2 - r) + r * Math.sin(g)]; }));

  // the door's inside handle: a lever that turns in the arm rest, fore and aft (manual, section 7). It stands in its middle position, CLOSE (up); forward is LOCK, where it lies on the arm rest, aft is OPEN.
  // The plate at its foot carries three marks and no words
  { const X = 2.5, H = 1.07, zw = wall(X, H), D = 0.056, x0 = mx(X), rest = [[0.225, 0.4, 0.55], [0.215, 0.8, 0.86], [0.18, 1, 1], [-0.17, 1, 1], [-0.205, 0.8, 0.86], [-0.215, 0.4, 0.55]].map(([x, h, k]) => rrect(1, 1, 0.3, 3).map(([a, b]) => [x0 + x, H + b * 0.05 * h, zw - D * k * (0.5 - a)]));
    const xp = x0 - 0.045, yt = H + 0.025, zc = zw - 0.029, up = rad(74), dir = [Math.cos(up), Math.sin(up)], at2 = (l, n = 0) => [xp + dir[0] * l - dir[1] * n, yt - 0.012 + dir[1] * l + dir[0] * n, zc];
    const lever = sweep([at2(0), at2(0.03), at2(0.05, -0.002), at2(0.09, -0.004), at2(0.122, -0.002), at2(0.128, -0.001)], (k) => (k < 0.3 ? [0.0085, 0.006] : k > 0.95 ? [0.009, 0.004] : [0.0135, 0.0075]), [0, 0, 1], 12);
    const marks = [-0.034, 0.012, 0.05].map((k) => at(box(0.003, 0.0012, 0.011), xp + k, yt + 0.0032, zc + 0.013));
    const mk = [[loft(rest), M.interior], [merge([at(box(0.118, 0.003, 0.042), xp + 0.008, yt + 0.001, zc), lever, at(cyl(0.0095, 0.0095, 0.03, 12), xp, yt - 0.006, zc, HP, 0, 0), ...[-0.044, 0.06].flatMap((k) => [-0.014, 0.014].map((q) => at(head, xp + k, yt + 0.0024, zc + q)))]), M.metal], [merge([at(box(0.082, 0.0012, 0.017), xp + 0.008, yt + 0.0027, zc - 0.004), ...marks]), M.dark]];
    pair("door_handle_interior", DOORS, (s) => hand(s, mk), { system: "cabin", internal: true, explode: [0, 0.05, -0.2], look: [0.7, 0.6, -1] }); }

  // the latch of the door's window, on the lower edge of its frame: a small lever that is turned upward to open. Closed, its foot is behind the catch on the door, and a detent (the small ball) keeps it there
  { const X = lerp(DOOR[0], DOOR[1], 0.5), x = mx(X), y = SILL + 0.013, z = wall(X, y) - 0.001, plate = (g) => at(g, x, 0, z, 0, 0, 0);
    const frame = at(box(0.17, 0.024, 0.008), 0, y, -0.003), base = at(pad(0.054, 0.022, 0.006, 0.003), 0, y, -0.009), boss = at(lathe([[0, 0.012], [0.0085, 0.012], [0.0105, 0.009], [0.0105, 0]], 14, "y"), 0, y, -0.011, -HP, 0, 0);
    const lever = sweep([[0.002, y + 0.004, -0.018], [0, y - 0.01, -0.0185], [-0.001, y - 0.03, -0.0205], [-0.002, y - 0.046, -0.027], [-0.002, y - 0.054, -0.034]], (k) => [k < 0.1 ? 0.006 : lerp(0.008, 0.0125, k), k > 0.95 ? 0.0018 : 0.0034], [1, 0, 0], 10);
    const strike = [at(box(0.05, 0.026, 0.004), 0, SILL - 0.021, -0.002), at(box(0.03, 0.007, 0.011), 0, SILL - 0.0115, -0.009), at(new THREE.SphereGeometry(0.0042, 8, 6), 0, SILL - 0.0235, -0.012)], scr = [[-0.021, y, -0.0125], [0.021, y, -0.0125], [-0.019, SILL - 0.027, -0.004], [0.019, SILL - 0.027, -0.004]].map((p) => at(inward(head), ...p));
    const mk = [[plate(merge([frame, base])), M.dark], [plate(merge([boss, lever, ...strike, ...scr])), M.metal]];
    pair("window_latch", DOORS, (s) => hand(s, mk), { system: "cabin", internal: true, explode: [0, 0, -0.16], look: [0.6, 0.35, -1] }); }

  // ---- the ceiling. It is the underside of the wing over the middle of the cabin and the body's own lining towards its sides: ceil(X, z, t) = its height, t metres inside
  const ceil = (X, z, t = 0) => { const S = sectionAt(X, 0.02 + t), y = S.wy + (S.top - S.wy) * (1 - Math.min(1, Math.abs(z) / S.hw) ** S.et) ** (1 / S.et); return Math.min(roof(mx(X)) - t, y); };

  // the sun visors, one in front of each front seat (equipment list: a set of 2): a padded plate on a rod that turns in a bracket behind the windshield's upper edge. Drawn turned down
  { const X = WS1[0] + 0.045, x = mx(X), zb = 0.3, yb = ceil(X, zb) - 0.001, yr = yb - 0.03, tilt = 0.2, h = 0.14, w = 0.265, zc = 0.165;
    const n0 = unit([(ceil(X + 0.01, zb) - ceil(X - 0.01, zb)) / 0.02, -1, (ceil(X, zb + 0.01) - ceil(X, zb - 0.01)) / 0.02]), rod = sweep([[x, yb, zb], [x, yb - 0.016, zb], [x, yr - 0.002, zb - 0.008], [x, yr, zb - 0.02], [x, yr, zc - w / 2 + 0.004]], [0.004, 0.004], [1, 0, 0], 8), blade = at(at(pad(0.013, h, w, 0.0062), 0, -h / 2 + 0.008, 0), x, yr, zc, 0, 0, tilt);
    const foot = [set(merge([at(box(0.044, 0.004, 0.028), -0.007, 0.0055, 0), at(head, -0.022, 0.0075, 0), at(head, 0.008, 0.0075, 0)]), ...basis(n0), [x, yb, zb]), at(cyl(0.0095, 0.0075, 0.02, 12), x, yb - 0.008, zb), ...[0.09, 0.24].map((z) => at(cyl(0.0082, 0.0082, 0.02, 10), x, yr, z, HP, 0, 0))];
    detail("sun_visor", "windshield", twoOf([[merge([blade]), M.interior], [merge([rod, ...foot]), M.metal]]), { system: "cabin", internal: true, seen: true, explode: [-0.12, -0.16, 0], look: [1, 0.2, 0.4] }); }

  // the headliner: a thin sheet under the roof from the windshield's upper edge to the rear window, down to just above the doors. A shallow box runs along its middle (the overhead console, which holds the
  // speaker and the cabin lights) and is open round the plate of the front reels. It is drawn in the lining's own material, so it turns see-through with the skin in the X-ray
  const CON = { x0: 2.17, x1: 3.32, half: 0.125, slope: 0.022, deep: 0.03 }, GAP = 0.011, HOLE = [mx(X0 + 0.07), mx(X0 - 0.11), 0.112];
  { const Xs = [2.035, 2.09, CON.x0 - 0.025, CON.x0, 2.5, HOLE[0], HOLE[1], 3.16, CON.x1, CON.x1 + 0.025, 3.41, 3.47], edgeY = (X) => tab([[2.0, 1.74], [3.38, 1.735], [3.53, 1.79]], X), mid = [0, 0.056, HOLE[2], CON.half, CON.half + CON.slope];
    const side = (X, t) => { const zE = halfAt(sectionAt(X, 0.02 + GAP), edgeY(X)), P = steps(CON.half + CON.slope, zE, 60).map((z) => [z, ceil(X, z, GAP)]), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      return steps(0, L[60], 5).slice(1).map((l) => { let i = 1; while (i < 60 && L[i] < l) i++; const k = (l - L[i - 1]) / (L[i] - L[i - 1]); return P[i].map((v, j) => lerp(P[i - 1][j], v, k)); }); };
    const deep = (X, z) => (X >= CON.x0 - 1e-6 && X <= CON.x1 + 1e-6 && z <= CON.half + 1e-6 ? CON.deep : 0), half = (X) => [...mid.map((z) => [z, ceil(X, z, GAP) - deep(X, z)]), ...side(X)], full = (X) => { const h = half(X); return [...h.slice(1).reverse().map(([z, y]) => [-z, y]), ...h]; };
    const G = Xs.map(full), n = G[0].length, mm = (n - 1) / 2, T = 0.004, inHole = (i, j) => Math.abs(Xs[i] - HOLE[0]) < 1e-6 && j >= mm - 2 && j < mm + 2, has = (i, j) => i >= 0 && j >= 0 && i < Xs.length - 1 && j < n - 1 && !inHole(i, j), S = [], quad = (a, b, c, d) => S.push(...a, ...b, ...c, ...a, ...c, ...d);
    const low = (i, j) => [mx(Xs[i]), G[i][j][1], G[i][j][0]], high = (i, j) => { const [z, y] = G[i][j], a = G[i][Math.max(0, j - 1)], b = G[i][Math.min(n - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [mx(Xs[i]), y + (T * (b[0] - a[0])) / l, z - (T * (b[1] - a[1])) / l]; };
    for (let i = 0; i < Xs.length - 1; i++) for (let j = 0; j < n - 1; j++) { if (!has(i, j)) continue; const C = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], N = [[i, j - 1], [i + 1, j], [i, j + 1], [i - 1, j]], a = C.map(([p, q]) => low(p, q)), b = C.map(([p, q]) => high(p, q));
      quad(...a); quad(b[3], b[2], b[1], b[0]); for (let k = 0; k < 4; k++) if (!has(...N[k])) { const m = (k + 1) % 4; quad(a[m], a[k], b[k], b[m]); } }
    // flat trim strips on its lower face, seen from both sides: all round its edge, along the two sides of the console, and over the seams that go straight across it. They are drawn wide on purpose: in
    // the X-ray the sheet is almost clear, and the strips are what shows its shape
    const sheet = solid(outward(S), 32), low3 = (X) => ([z, y]) => [mx(X), y - 0.0055, z], cutAt = (X) => { const i = Math.max(1, Xs.findIndex((v) => v >= X)), t = (X - Xs[i - 1]) / (Xs[i] - Xs[i - 1]); return G[i - 1].map((v, k) => v.map((q, m) => lerp(q, G[i][k][m], t))).map(low3(X)); };
    const inset = (P, l) => { for (let k = n - 1; ; k--) { const [a, b] = [P[k], P[k - 1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l <= d) return a.map((v, m) => lerp(v, b[m], l / d)); l -= d; } };
    const band = (A, B) => { const L = []; for (let k = 0; k < A.length - 1; k++) { const [a, b, c, e] = [A[k], B[k], B[k + 1], A[k + 1]]; L.push(...a, ...b, ...c, ...a, ...c, ...e, ...a, ...c, ...b, ...a, ...e, ...c); } return solid(L, 20); }, flip = (P, q) => P.map(([x, y, z]) => [x, y, z * q]);
    const EDGE = 0.032, rim = Xs.map((X, i) => [G[i][n - 1], inset(G[i], EDGE)].map(low3(X))), ribs = Xs.flatMap((X, i) => (X >= CON.x0 - 1e-6 && X <= CON.x1 + 1e-6 ? [[G[i][mm + 3], G[i][mm + 4]].map(low3(X))] : []));
    const trim = [1, -1].flatMap((q) => [rim, ribs].map((L) => band(flip(L.map((v) => v[0]), q), flip(L.map((v) => v[1]), q))));
    const across = [[Xs[0] + EDGE / 2, EDGE], [2.34, 0.014], [2.68, 0.014], [3.24, 0.014], [Xs[Xs.length - 1] - EDGE / 2, EDGE]].map(([X, w]) => band(cutAt(X - w / 2), cutAt(X + w / 2)));
    const yc = (X) => ceil(X, 0, GAP) - CON.deep, grille = steps(2.47, 2.55, 4).map((X) => at(box(0.009, 0.003, 0.11), mx(X), yc(X) - 0.001, 0));
    detail("headliner", "fuselage", [[sheet, M.liner], [merge([...trim, ...across, ...grille]), M.interior]], { system: "cabin", internal: true, explode: [0, -0.35, 0], look: [0.75, 1, -0.1] }); }

  // the rear light of the cabin, in the overhead console behind the front reels: a housing that hangs from the roof, a frame, the lens and the push switch beside it, and its wires
  { const X = 3.12, x = mx(X), y1 = ceil(X, 0), y = y1 - GAP - CON.deep - 0.002, L = 0.13, W = 0.078, ring = (w, h, r, yy) => rrect(w, h, r, 3).map(([a, b]) => [x + a, yy, b]);
    const lens = loft([ring(L - 0.044, W - 0.02, 0.014, y - 0.002), ring(L - 0.047, W - 0.023, 0.013, y - 0.009), ring(L - 0.06, W - 0.036, 0.009, y - 0.0125)].map((r) => r.map(([a, b, c]) => [a + 0.013, b, c])));
    const frame = loft([ring(L, W, 0.016, y + 0.003), ring(L, W, 0.016, y - 0.002), ring(L - 0.008, W - 0.008, 0.013, y - 0.005)]), house = loft([ring(L - 0.02, W - 0.014, 0.01, y + 0.001), ring(L - 0.026, W - 0.02, 0.009, y1 - 0.001)]);
    const key = at(pad(0.017, 0.012, 0.026, 0.004), x - 0.047, y - 0.007, 0), wires = [-0.006, 0.006].map((z) => sweep([[x + 0.02, y1 - 0.004, z], [x + 0.022, y1 + 0.012, z], [x + 0.034, y1 + 0.026, z * 1.6], [x + 0.05, y1 + 0.031, z * 2]], [0.0021, 0.0021], [0, 0, 1], 5));
    detail("dome_light", "fuselage", [[lens, M.light_white], [merge([frame, house]), M.interior], [merge([key, ...wires]), M.dark]], { system: "electrical", internal: true, explode: [0, -0.2, 0], look: [0.6, -1, -0.55] }); }

  // the adjustable air outlets: one near each upper corner of the windshield, and a pair for the rear seat (figure 7-8; the arm of the rear pair in the equipment list). A flange on the lining, a sleeve that
  // turns in it, a ring round the mouth and the small knob in its middle. The first node is the front pair, the second, which follows it, the rear one
  { const vent = (X, H, aft) => { const T = 0.02 + GAP + 0.003, z = wall(X, H, T), k = 0.01, n = unit([(wall(X - k, H, T) - wall(X + k, H, T)) / (-2 * k), (wall(X, H + k, T) - wall(X, H - k, T)) / (2 * k), -1]), Y = unit([n[0] - aft, n[1] - 0.05, n[2]]), P = [mx(X), H, z];
      const put = (g, y) => set(g, ...basis(y), P);
      return [[merge([put(lathe([[0.037, -0.004], [0.037, 0.0025], [0.028, 0.006]], 16, "y"), n), put(lathe([[0.0222, 0.0385], [0.0248, 0.0412], [0.0275, 0.032]], 16, "y"), Y), put(lathe([[0.0042, 0.029], [0.0042, 0.0435], [0.0092, 0.045], [0.0092, 0.0545], [0, 0.0575]], 8, "y"), Y)]), M.metal],
        [merge([put(lathe([[0.0295, 0.002], [0.0262, 0.02], [0.0262, 0.0385], [0.0222, 0.0385], [0.0215, 0.029], [0, 0.029]], 16, "y"), Y), ...[0, 1, 2].map((q) => { const a = (q * 2 * Math.PI) / 3 + 0.6; return put(at(box(0.004, 0.011, 0.004), 0.0268 * Math.cos(a), 0.027, 0.0268 * Math.sin(a), 0, -a, 0), Y); })]), M.dark]]; };
    pair("overhead_vent", ["cabin_heat_air_controls", "cabin_heat_air_controls"], (s) => twoOf(s > 0 ? vent(WS1[0] + 0.175, 1.785, 0.35) : vent(FS(60), 1.785, 0.35)), { system: "cabin", internal: true, explode: [0, -0.16, 0], look: [-0.75, -0.35, -1] }); }

  // ---- the floor: thin panels on the floor's frame, held by rows of screws; the narrow one in the middle covers what runs under the floor along the centreline. In the lining's material, as the headliner is
  { const y = FLOOR + 0.0004, top = FLOOR + 0.003, g = 0.003, C = 0.088, edge = (X) => wall(X, FLOOR, 0.03) - 0.006, R = [1.6, 2.24, 2.98, 3.4], P = [], D = [];
    const panel = (X0p, X1p, a0, a1) => { const N = 2, Q = [], xs = steps(X0p + g, X1p - g, N), rim = (e, h) => [...xs.map((X, i) => [mx(clamp(X, X0p + g + e, X1p - g - e)), h, a0(X) + e]), ...xs.map((X) => [mx(clamp(X, X0p + g + e, X1p - g - e)), h, a1(X) - e]).reverse()];
      P.push(loft([rim(0, y), rim(0, top - 0.001), rim(0.0015, top)])); const r0 = rim(-0.003, top + 0.0003), r1 = rim(0.006, top + 0.0003), n = r0.length; const S = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; S.push(...r0[i], ...r0[j], ...r1[j], ...r0[i], ...r1[j], ...r1[i]); } const f = solid(S, 30); if (f.attributes.normal.array[1] < 0) { const a = f.attributes.position.array, m = f.attributes.normal.array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } for (let i = 0; i < m.length; i++) m[i] = -m[i]; }
      const c = 0.018, e0 = X0p + g + c, e1 = X1p - g - c, nX = Math.max(1, Math.round((e1 - e0) / 0.17)), nZ = Math.round((a1(e0) - a0(e0) - 2 * c) / 0.17); steps(e0, e1, nX).forEach((X) => { Q.push([X, a0(X) + c], [X, a1(X) - c]); }); if (nZ > 1) for (const X of [e0, e1]) steps(a0(X) + c, a1(X) - c, nZ).slice(1, -1).forEach((z) => Q.push([X, z])); D.push(merge([f, ...Q.map(([X, z]) => at(stud, mx(X), top - 0.0002, z))])); };
    for (let i = 0; i < 3; i++) { panel(R[i], R[i + 1], () => C + g, edge); panel(R[i], R[i + 1], () => -C + g, () => C - g); panel(R[i], R[i + 1], (X) => -edge(X), () => -C - g); }
    // the first node is one panel, the one under the front passenger's feet, so that the camera goes close to it and not to the whole floor, which the seats cover; the second is the other eight
    pair("floor_panel", ["fuselage", "fuselage"], (s) => (s > 0 ? [P.slice(0, 1), D.slice(0, 1)] : [P.slice(1), D.slice(1)]).map((L, i) => [merge(L), i ? M.dark : M.liner]), { system: "structure", internal: true, explode: [0, 0.3, 0], look: [0.4, 0.8, 1] }); }

  // the fire extinguisher, on the floor between the front seats (manual, section 7; its arm and the clamp's in the equipment list): the bottle lies in a cradle, held by a clamp with a toggle; on its neck the
  // valve with its two levers, the pin with its ring, the pressure gauge and the nozzle
  { const xc = mx(FS(44)), r = 0.041, y = FLOOR + 0.0125 + r, xk = mx(FS(42.2)), xn = xc + 0.115, bottle = lathe([[0, -0.125], [r * 0.8, -0.125], [r * 0.97, -0.119], [r, -0.108], [r, 0.078], [r * 0.93, 0.095], [r * 0.7, 0.108], [r * 0.38, 0.115], [r * 0.38, 0.121]], 22, "x").translate(xc, y, 0);
    // the fixed handle and, in front of it, the lever that is pressed towards it; the pin with its ring goes through both
    const grip2 = (P, w) => sweep(P.map(([a, b]) => [xn + a, y + b, 0]), (k) => [k > 0.95 ? w * 0.75 : w, 0.0026], [0, 0, 1], 8), valve = [at(pad(0.036, 0.034, 0.03, 0.006), xn + 0.02, y, 0), grip2([[0.012, 0.012], [0.007, 0.028], [0.004, 0.05], [0.007, 0.075], [0.004, 0.084]], 0.0115), grip2([[0.031, 0.008], [0.031, 0.024], [0.026, 0.04], [0.031, 0.064], [0.041, 0.086]], 0.0115), at(cyl(0.0085, 0.0105, 0.022, 12), xn + 0.02, y - 0.002, 0.024, -HP, 0, 0)];
    const gauge = at(lathe([[0.0125, 0], [0.0125, 0.009], [0.0108, 0.0105], [0.0102, 0.0092], [0, 0.0092]], 16, "x"), xn + 0.037, y - 0.004, 0), pin = [at(cyl(0.0022, 0.0022, 0.034, 6), xn + 0.0195, y + 0.024, -0.003, HP, 0, 0), at(new THREE.TorusGeometry(0.0125, 0.0014, 5, 16), xn + 0.0195, y + 0.0125, -0.0215, 0, 0.3, 0)];
    const band = at(lathe([[r + 0.0006, -0.0125], [r + 0.0026, -0.0125], [r + 0.0026, 0.0125], [r + 0.0006, 0.0125]], 22, "x"), xk, y, 0), toggle = [at(box(0.021, 0.028, 0.004), xk, y + 0.012, -r - 0.005), at(box(0.017, 0.01, 0.01), xk, y - 0.008, -r - 0.004), at(box(0.017, 0.004, 0.012), xk, y + 0.027, -r - 0.0085)];
    const cradle = [at(box(0.16, 0.003, 0.062), xk, FLOOR + 0.0045, 0), at(box(0.025, 0.012, 0.03), xk, FLOOR + 0.0085, 0), ...[-0.06, 0.06].map((k) => at(loft([[-0.03, 0], [0.03, 0], [0.03, 0.019], [0.0185, 0.0125 + r - Math.sqrt(r * r - 0.0185 ** 2)], [0, 0.0115], [-0.0185, 0.0125 + r - Math.sqrt(r * r - 0.0185 ** 2)], [-0.03, 0.019]].reduce((R, [z, h]) => { R[0].push([-0.002, h, z]); R[1].push([0.002, h, z]); return R; }, [[], []])), xk + k, FLOOR + 0.004, 0)), ...[-0.073, 0.073].map((k) => at(head, xk + k, FLOOR + 0.006, 0))];
    detail("fire_extinguisher", "seats_rails", [[bottle, M.tip], [merge(valve), M.dark], [merge([gauge, ...pin, band, ...toggle, ...cradle, at(cyl(0.0165, 0.0165, 0.012, 14), xn + 0.004, y, 0, 0, 0, HP)]), M.metal]], { system: "cabin", internal: true, explode: [-0.42, 0.06, 0], look: [0.5, 1, 0] }); }

  // the baggage net over the block that stands for the baggage: straps crossed into a net, a strap from each corner to an eyebolt in the floor. The six eyebolts are where the manual puts them (section 6,
  // figure 6-4): a pair in the floor near FS 90, a pair in the floor and a pair under the rear window near FS 107
  { const B = new THREE.Box3().setFromObject(find("baggage_compartment")), e = 0.005, back = new THREE.Box3().setFromBufferAttribute(bench.geometry.attributes.position).min.x, x0 = B.min.x - e, x1 = back - 0.004, yt = B.max.y + e, zs = B.max.z + e, yl = yt - 0.15, c = 0.009, tape = [0.0065, 0.0016];
    const over = (p) => [p(-1, yl), p(-1, yt - c), p(-1 + c * 2, yt), p(1 - c * 2, yt), p(1, yt - c), p(1, yl)], strip = (path, ref) => { const L = path.length, V3 = path.map((q) => V(...q)); return solid(outward(ringSoup(V3.map((q, i) => { const t = V3[Math.min(L - 1, i + 1)].clone().sub(V3[Math.max(0, i - 1)]).normalize(), a = V(...ref), n = new THREE.Vector3().crossVectors(t, a).normalize(); return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([u, v]) => [0, 1, 2].map((k) => q.getComponent(k) + a.getComponent(k) * u * tape[0] + n.getComponent(k) * v * tape[1])); }))), 40); };
    const cx = (x0 + x1) / 2, hx = (x1 - x0) / 2, lines = [...steps(x0 + 0.045, x1 - 0.095, 4).map((x) => strip(over((k, y) => [x, y, k * zs]), [1, 0, 0])), ...steps(-zs + 0.04, zs - 0.04, 5).map((z) => strip([[x0, yl, z], [x0, yt - c, z], [x0 + c * 0.7, yt + 0.0015, z], [x1, yt + 0.0015, z]], [0, 0, 1]))];
    const hem = [strip(over((k, y) => [x1 - 0.008, y + 0.002 * (y > yt - 0.001), k * (zs + 0.001)]), [1, 0, 0]), at(box(0.0045, 0.016, 2 * zs + 0.006), x0, yl, 0), ...[1, -1].map((s) => at(box(2 * hx + 0.006, 0.016, 0.0045), cx, yl, zs * s))];
    const eyes = [[90, 0.036, null], [107, 0.03, null], [107, 0.0005, 1.262]].map(([q, inn, H]) => { const X = FS(q); return H ? [mx(X), H, wall(X, H) - inn, 1] : [mx(X), FLOOR, wall(X, FLOOR) - inn, 0]; });
    const ring = (n) => merge([at(new THREE.TorusGeometry(0.0125, 0.0028, 4, 9), 0, 0.021, 0), at(cyl(0.0034, 0.0034, 0.012, 5), 0, 0.006, 0), at(cyl(0.0105, 0.0105, 0.003, 8), 0, 0.0015, 0)]).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...n))));
    const tie = (a, b) => { const t = unit(add(b, a, -1)), n = unit(cross(t, [1, 0, 0])); return strip([a, add(b, t, -0.004)], unit(cross(n, t))); };
    const cloth = merge([...lines, ...hem, ...[1, -1].flatMap((s) => [tie([x1 - 0.004, yl, (zs + 0.001) * s], [eyes[0][0], FLOOR + 0.033, eyes[0][2] * s]), tie([x0 + 0.004, yl, (zs + 0.001) * s], [eyes[1][0], FLOOR + 0.033, eyes[1][2] * s])])]);
    detail("baggage_net", "baggage_compartment", [[cloth, M.dark], [both((s) => merge(eyes.map(([x, y, z, w]) => ring(w ? [0, 0, -s] : [0, 1, 0]).translate(x, y, z * s)))), M.metal]], { system: "cabin", internal: true, explode: [0, 0.3, 0], look: [-1, 0.5, -0.55] }); }
}
