// Small inside parts (docs/PARTS-3D-HOWTO.md): the skeleton under the skin: spar fittings, stringers, carry-through spar, door post, spars and ribs of the tail.
// Model axes, metres. Every sheet follows the drawn outer surfaces (wing, body, tailplane and fin) a few millimetres inside them and meets what the model already draws: the strut, the
// doors, the hinges of the tail; the wing's two spars and the strut are drawn again here, on their own lines, because the joints need their real form. That these members are there, and which of them joins which, is in the information manual (Section 7, Airframe); how many ribs, stringers and stiffeners there are, how
// thick a sheet is, and the form of a fitting are choices of the picture, not of the aircraft (the cards say so in needs_review).
import { forms } from "./forms.js";
export function structure(K) {
  const { THREE, V, M, sys, detail, redraw, merge, solid, outward, sweep, box, at, lerp, tab, wingPt, wingAt, sectionAt, halfAt, mx, nacaT, ZT, ST, SB, HTY, HLE, HTIP, HTS, HTE, EH, hingeX, finLE, rudTE, vSt, htSt, bolt, rad, rr } = forms(K);
  const SHEET = sys("structure"), one = (f) => merge([f(1), f(-1)].flat(9)), X0 = mx(0);

  // ---- sheet metal
  const area = (p) => p.reduce((q, a, i) => { const b = p[(i + 1) % p.length]; return q + a[0] * b[1] - b[0] * a[1]; }, 0), v2 = (p) => new THREE.Vector2(p[0], p[1]);
  const quad = (T, a, b, c, d) => T.push(...a, ...b, ...c, ...a, ...c, ...d), quad2 = (T, a, b, c, d) => { quad(T, a, b, c, d); quad(T, d, c, b, a); };
  const faces = (p, holes) => { const all = [...p, ...holes.flat()]; return THREE.ShapeUtils.triangulateShape(p.map(v2), holes.map((h) => h.map(v2))).map((f) => { const t = f.map((i) => all[i]); return area(t) > 0 ? t : t.reverse(); }); };
  // a solid between flat outlines [a, b], each set at a height h by put(a, b, h): a plate, a channel, a post. The ends are closed as they are shaped, hollow or not
  const prism = (L, put, crease = 25) => { const back = area(L[0][0]) < 0, R = L.map(([p, h]) => [back ? [...p].reverse() : p, h]), T = [], n = R[0][0].length;
    for (let i = 1; i < R.length; i++) { const [p, h] = R[i - 1], [q, k] = R[i]; for (let j = 0; j < n; j++) { const m = (j + 1) % n; quad(T, put(...p[j], h), put(...p[m], h), put(...q[m], k), put(...q[j], k)); } }
    const [A, ha] = R[0], [B, hb] = R[R.length - 1]; for (const f of faces(A, [])) for (const p of [...f].reverse()) T.push(...put(...p, ha)); for (const f of faces(B, [])) for (const p of f) T.push(...put(...p, hb));
    return solid(outward(T), crease); };
  const plate = (pts, put, h0, h1, crease) => prism([[pts, h0], [pts, h1]], put, crease);
  // a thin sheet seen from both sides: a web with its holes, and the strip bent over along an edge (from the line A to the line B)
  const web = (T, pts, holes, put) => { for (const f of faces(pts, holes)) { const [a, b, c] = f.map((p) => put(...p)); T.push(...a, ...b, ...c, ...a, ...c, ...b); } }, strip = (T, A, B) => { for (let i = 1; i < A.length; i++) quad2(T, A[i - 1], A[i], B[i], B[i - 1]); };
  const round = (a, b, r, n = 8, g0 = 0, g1 = 360) => Array.from({ length: g1 - g0 === 360 ? n : n + 1 }, (_, i) => { const g = rad(g0 + ((g1 - g0) * i) / n); return [a + r * Math.cos(g), b + r * Math.sin(g)]; });
  // the section of a channel [along x, up]: its web at x0, its flanges reaching to x1; h(x) is half its height there
  const chan = (x0, x1, h, w = 0.003, f = 0.0025) => { const xw = x0 + Math.sign(x1 - x0) * w; return [[x0, h(x0)], [x1, h(x1)], [x1, h(x1) - f], [xw, h(xw) - f], [xw, f - h(xw)], [x1, f - h(x1)], [x1, -h(x1)], [x0, -h(x0)]]; };

  // ---- the spars. model.js has a bare tube for each wing spar; the aircraft's are beams of sheet metal, a thin web with a flange above and below it (AF, chapter 1), so they are drawn that way here, on the same lines and as long as before:
  // the front one an I, the rear one a channel with its flat side aft, where the brackets of the flaps' drive lie on it. A section: the flanges reach from a to b fore and aft of the line, the web from p to q
  const F = wingPt(0.6, 0.24, 0), B = wingPt(0.6, 0.66, 0), RISE = wingPt(1.6, 0.24, 0)[1] - wingPt(0.6, 0.24, 0)[1], FRONT = [-0.028, 0.028, -0.002, 0.002], REAR = [-0.0195, 0.0215, -0.0195, -0.0165];
  const skinY = (x, s, z = 0.6) => wingPt(z, (wingPt(z, 0, 0)[0] - x) / wingAt(z).c, s)[1] - 0.005 * s;   // the wing's skin at x, 5 mm inside
  const beam = (x, z, [a, b, p, q], f = 0.005) => [[a, 1, 0], [b, 1, 0], [b, 1, f], [q, 1, f], [q, -1, f], [b, -1, f], [b, -1, 0], [a, -1, 0], ...(p > a ? [[a, -1, f], [p, -1, f], [p, 1, f], [a, 1, f]] : [])].map(([d, s, k]) => [x + d, skinY(x + d, s, z) - k * s]);
  const wingSpar = (u, S, L = [[0.6, ZT, 5.2]]) => one((s) => L.map((Z) => prism(Z.map((z) => [beam(wingPt(z, u, 0)[0], z, S), z]), (a, b, z) => [a, b, z * s])));
  redraw("front_spar", wingSpar(0.24, FRONT, [[1.62, ZT, 5.2], [0.6, 1.24]]));   // the bay between is taken apart in skins.js (spar_web, spar_cap); the long length first, detail.js reads the spar's line off it
  // the rear one is a sheet formed to a channel: two flanges and a web with flanged holes, which make it lighter without making it weak (AF, chapter 1), a larger opening where the arm of the aileron's bellcrank reaches through it (cables.js), a doubler on
  // the web at the root, the plate and lug there that take the bolt to the body, a hair inside those of wing_attach_fitting below, and behind the web the angles that carry what stands behind the spar for the flap and the aileron. Where the ribs, cables and
  // brackets touch the web there is no hole; how many holes and angles there are is a choice of the picture. The upper flange comes first: detail.js reads the spar's line off the first piece
  { const [a, b, , q] = REAR, Q = a + 0.0002, X = (z) => wingPt(z, 0.66, 0)[0], y = (z, k) => skinY(X(z) + a, k, z) - 0.004 * k, mid = (z) => (y(z, 1) + y(z, -1)) / 2, half = (z) => (y(z, 1) - y(z, -1)) / 2;
    const HOLES = [1.01, 1.76, 2.25, 2.69, 3.2, 4.37].map((z) => [z, round(z, mid(z), half(z) * 0.52, 8, 22.5, 382.5)]), OPEN = [3.7865, rr(3.7865, mid(3.7865) - 0.004, 0.0385, 0.0365, 0.016, 3)], grow = ([z, p], k) => { const m = p.reduce((t, c) => t + c[1] / p.length, 0); return p.map(([u, v]) => [z + (u - z) * k, m + (v - m) * k]); };
    const side = (s) => { const T = [], put = (d) => ([z, h]) => [X(z) + d, h, z * s], add = (P, ahead) => T.push(...(ahead === s > 0 ? [...P].reverse() : P).flat());
      const flange = (k) => prism([0.6, ZT, 5.2].map((z) => [[[a, 0], [b, 0], [b, 1], [a, 1]].map(([d, i]) => [X(z) + d, skinY(X(z) + d, k, z) - 0.005 * k * i]), z]), (c, h, z) => [c, h, z * s]);
      for (const [z0, z1] of [[0.6, ZT], [ZT, 5.2]]) { const O = [[z0, y(z0, -1)], [z1, y(z1, -1)], [z1, y(z1, 1)], [z0, y(z0, 1)]], H = [...HOLES, OPEN].filter(([z]) => z > z0 && z < z1); for (const [d, k, ahead] of [[Q, 1, false], [q, 1.07, true]]) for (const f of faces(O, H.map((h) => grow(h, k)))) add(f.map(put(d)), ahead); }
      // the edge of a hole, bent forward: seen from inside the hole and from outside
      for (const h of [...HOLES, OPEN]) { const A = grow(h, 1), B = grow(h, 1.07), E = grow(h, 0.96); for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, w = (R, d, ahead) => { const p = [put(d)(R[i]), put(d)(R[j]), put(q + 0.008)(E[j]), put(q + 0.008)(E[i])]; add([p[0], p[1], p[2]], ahead); add([p[0], p[2], p[3]], ahead); }; w(A, Q, false); w(B, q, true); } }
      const h0 = half(0.7) * 0.86, pad = plate([[0.602, -h0], [0.84, -h0], [0.93, -h0 * 0.25], [0.93, h0 * 0.25], [0.84, h0], [0.602, h0]], (z, h, c) => [X(z) + a + c, mid(z) + h, z * s], -0.0025, 0.0005);
      const clip = (z) => { const m = half(z) * 0.62, x = X(z) + a, P = (d, h, t) => [x + d, mid(z) + h, (z + t) * s]; return [plate([[-0.016, -m], [0.016, -m], [0.016, m], [-0.016, m]], (t, h, d) => P(d, h, t), -0.002, 0.0003), plate([[-0.001, -m], [-0.001, m], [-0.045, m * 0.45], [-0.045, -m * 0.45]], P, -0.0012, 0.0012)]; };
      // the plate and the lug with the hole for the bolt that joins it to the body
      const [x0, y0] = B, L = [...round(0.553, 0, 0.0232, 3, 110, 250), [0.606, -0.023], [0.646, -0.0352], [0.749, -0.0352], [0.749, 0.0352], [0.646, 0.0352], [0.606, 0.023]], R = round(0.553, 0, 0.0076, 6), PL = [], lug = (d) => ([z, h]) => [x0 + q + d, y0 + Math.max(0, z - 0.6) * RISE + h, z * s], near = lug(0.0006), far = lug(0.0092), wall = (P, out) => P.forEach((p, i) => { const r = P[(i + 1) % P.length], w = [near(p), near(r), far(r), far(p)]; PL.push(...(out === s > 0 ? [w[2], w[1], w[0], w[3], w[2], w[0]] : [w[0], w[1], w[2], w[0], w[2], w[3]]).flat()); });
      for (const f of faces(L, [R])) { PL.push(...(s > 0 ? f : [...f].reverse()).map(near).flat(), ...(s > 0 ? [...f].reverse() : f).map(far).flat()); } wall(area(L) > 0 ? L : L.reverse(), true); wall(R, false);
      return [flange(1), flange(-1), solid(T, 50), pad, solid(PL, 50), ...[0.785, 2.36, 2.875, 3.925, 4.93].flatMap(clip)]; };
    redraw("rear_spar", one(side)); }

  // over the cabin: the two beams that carry the wings through the body, on the same two lines, in the middle piece of the wing between its two skins, above the headliner; upright stiffeners on the web, a thick pad at each end for the joint
  const END = 0.5, PAD = 0.0105, across = ([x], S) => { const q = S[3], y0 = skinY(x + q, -1) + 0.005, y1 = skinY(x + q, 1) - 0.005, mid = (y0 + y1) / 2, w = Math.min(0.03, S[1] - q);
    return [plate(beam(x, 0.6, S), (a, b, z) => [a, b, z], -END, END), ...[-0.3, -0.15, 0, 0.15, 0.3].map((z) => at(box(w, y1 - y0, 0.004), x + q + w / 2, mid, z)), ...[1, -1].map((s) => at(box(PAD, 0.085, 0.13), x + q + PAD / 2, mid, (END - 0.065) * s))]; };
  detail("carry_through_spar", "fuselage", [[merge([...across(F, FRONT), ...across(B, REAR)]), SHEET]], { system: "structure", internal: true, explode: [0, 0.35, 0], look: [0.75, 0.6, 0.8] });

  // the wing's end of each joint is a plate riveted on the forward side of the spar's web, with a lug that reaches in past the end of the spar; the body's end is a fork, a plate on each side of the beam's end; one bolt goes through both,
  // fore and aft. Both plates of the wing come off forward, away from their web
  const rivet = (x, y, z) => bolt([x, y, z], [1, 0, 0], 0.0048, 0.0026, 5), through = (x, y, z, a, b, r) => [bolt([x + b, y, z], [1, 0, 0], r * 0.6, 0.0004, 12), bolt([x + a, y, z], [-1, 0, 0], r * 0.6, 0.0004, 12)];   // the hole through a fork, seen from both sides; the bolt in it is a part of its own (skins.js), r half the width of its head
  const EYE = 0.553, up = (z) => Math.max(0, z - 0.6) * RISE, eye = (q, g0, g1, n) => round(EYE, 0, q, n, g0, g1);
  const joint = ([x0, y], S, h, s) => { const x = x0 + S[3], put = (z, b, a) => [x + a, y + up(z) + b, z * s], fork = [[0.375, -h], [0.465, -h], ...eye(0.026, -60, 60, 3), [0.465, h], [0.375, h]], lug = [...eye(0.024, 110, 250, 3), [0.605, -h * 0.66], [0.645, -h], [0.75, -h], [0.75, h], [0.645, h], [0.605, h * 0.66]];
    return [plate(fork, put, PAD, PAD + 0.005), plate(fork, put, S[2] - S[3] - 0.0015, S[2] - S[3] + 0.0035), plate(lug, put, 0, PAD - 0.0005), ...[0.665, 0.725].flatMap((z) => [1, -1].map((k) => rivet(x + PAD - 0.0005, y + up(z) + k * h * 0.62, z * s))), ...[1, -1].map((k) => rivet(x + PAD + 0.005, y + k * h * 0.62, 0.405 * s))]; };
  detail("wing_attach_fitting", "front_spar", [[one((s) => [joint(F, FRONT, 0.056, s), joint(B, REAR, 0.036, s)]), M.metal], [one((s) => [[F, FRONT], [B, REAR]].map(([[x, y], S]) => through(x + S[3], y, EYE * s, S[2] - S[3] - 0.0015, PAD + 0.005, 0.013))), M.dark]], { system: "structure", internal: true, explode: [0.3, 0, 0], look: [0.8, 0.6, -0.35] });

  // ---- the wing: thin angles along the span under the upper and the lower skin; the ribs leave this room under the skin, so an angle lies on them
  const angle = (u, q, s) => prism([0.63, 2.6, 5.14].map((z) => { const c = wingAt(z).c, d = Math.max(0.0085, 0.13 * nacaT(u, 0.12) * c), L = [[0, 0.004], [0.024, 0.004], [0.024, 0.006], [0.002, 0.006], [0.002, d], [0, d]]; return [L, z]; }), (a, d, z) => wingPt(z * s, u + a / wingAt(z).c, q, -d));
  detail("wing_stringer", "wing_skin", [[one((s) => [...[0.11, 0.18, 0.33, 0.42, 0.51, 0.59].map((u) => angle(u, 1, s)), ...[0.12, 0.36, 0.57].map((u) => angle(u, -1, s))]), SHEET]], { system: "structure", internal: true, explode: [0, 0.3, 0], look: [0.7, 0.8, 0.9] });

  // ---- the door posts: a channel ahead of the door and one behind it, just inside the skin, standing on a bulkhead under the floor; a gusset over the door's corner takes the forward one up to the beam (the bulkhead under the rear one is gear_bulkhead, hull.js)
  // the drawn skin is flat between its lines, so here and there it lies inside the body's true section, most of all beside the windshield: DIP, by height, at the belly, ahead of the door and aft of it
  const DIP = [[0.5, 0.008], [0.525, 0.004], [0.612, 0], [1.3, 0]], ahead = [...DIP, [1.42, 0.01], [1.55, 0.016], [1.8, 0.017], [1.845, 0.007]], aft = [...DIP, [1.55, 0.006], [1.65, 0.008], [1.79, 0.012], [1.87, 0.003]], dip = (x, y) => (x > 0 ? tab(ahead, y) * lerp(0.3, 1, Math.min(1, Math.max(0, (x - 0.4) / 0.13))) : tab(aft, y));
  const wall = (x, y, e = 0.004) => halfAt(sectionAt(X0 - x), y) - e - dip(x, y), TOPF = 0.612;
  const post = (x0, x1, Y, s, lip) => { const d = Math.sign(x1 - x0), w = 0.003; return prism(Y.map((y) => { const zi = wall(x0, y) - 0.05; return [[[x0, wall(x0, y)], [x1, wall(x1, y)], [x1, wall(x1, y) - w], [x0 + d * w, wall(x0 + d * w, y) - w], ...(lip ? [[x0 + d * w, zi + w], [x0 + d * 0.022, zi + w], [x0 + d * 0.022, zi]] : [[x0 + d * w, zi]]), [x0, zi]], y]; }), (a, z, y) => [a, y, z * s]); };
  const under = (x, d) => { const T = [], Y = [TOPF, 0.565, 0.525, 0.5], R = Y.map((y) => [wall(x, y, 0.005), y]), O = [...R, ...R.map(([z, y]) => [-z, y]).reverse()], put = (z, y) => [x, y, z]; web(T, O, [-0.17, 0.17].map((z) => round(z, 0.556, 0.034, 10)), put);
    strip(T, O.map(([z, y]) => [x, y, z]), O.map(([z, y]) => [x + d * 0.022, y, z])); strip(T, [O[0], O[O.length - 1]].map(([z, y]) => [x, y, z]), [O[0], O[O.length - 1]].map(([z, y]) => [x + d * 0.022, y, z])); return solid(T, 25); };
  const TOPS = [F, B].map(([x]) => skinY(x, -1) + 0.0005);   // the under side of the two beams over the cabin
  const corner = (s) => { const T = [], C = [[2.02, 1.715, 1.81], [2.16, 1.715, 1.845], [2.29, 1.755, 1.864], [2.367, 1.787, TOPS[0]], [2.422, 1.81, TOPS[0]]], P = (X, y, e = 0.008) => [X0 - X, y, wall(X0 - X, y, e) * s], row = (k) => C.map(([X, a, b]) => P(X, lerp(a, b, k)));
    strip(T, row(0), row(0.5)); strip(T, row(0.5), row(1)); strip(T, row(0), C.map(([X, a]) => P(X, a, 0.03))); strip(T, row(1).slice(3), C.slice(3).map(([X, , b]) => P(X, b, 0.034))); return solid(T, 40); };
  const PF = 0.605, PB = B[0] - 0.004;
  detail("door_post", "fuselage", [[merge([one((s) => [post(PF, PF - 0.06, [TOPF, 0.78, 1.1, 1.42, 1.65, 1.8], s, true), post(PB, PB + 0.053, [TOPF, 0.78, 1.1, 1.42, 1.65, 1.79, TOPS[1]], s), corner(s)]), under(PF, -1)]), SHEET]], { system: "structure", internal: true, explode: [0, -0.5, 0], look: [0.8, 0.35, 0.9] });

  // ---- the strut's two joints. The strut stops short of both, with a flat tongue on each end between the two ears of the fitting; the cuffs of wing.js cover that
  const lo = [mx(SB[0]) - 0.02, SB[2], SB[1]], hi = wingPt(ST[1], (wingPt(ST[1], 0)[0] - mx(ST[0])) / wingAt(ST[1]).c, -1, -0.01), T3 = V(...hi).sub(V(...lo)), LEN = T3.length(), dir = T3.normalize();
  const on = (w, s) => [lo[0] + dir.x * w, lo[1] + dir.y * w, (lo[2] + dir.z * w) * s], PINS = [0.046, LEN - 0.072], EAR = 0.0285;
  const tongue = (w, k, s) => { const e1 = V(1, 0, 0).addScaledVector(dir, -dir.x).normalize(), e2 = new THREE.Vector3().crossVectors(dir, e1), o = V(...on(w, 1)); return plate([...round(0, 0, 0.0185, 4, 100, 260), [0.04, -0.0122], [0.04, 0.0122]], (a, b, h) => { const p = o.clone().addScaledVector(dir, a * k).addScaledVector(e2, b).addScaledVector(e1, h); return [p.x, p.y, p.z * s]; }, -0.022, 0.022); };
  const strut = (s) => { const W = [[PINS[0] + 0.036, 0.03, 0.019], [PINS[0] + 0.075, 0.055, 0.0225], [LEN / 2, 0.055, 0.0225], [PINS[1] - 0.075, 0.055, 0.0225], [PINS[1] - 0.036, 0.03, 0.019]]; return [sweep(W.map(([w]) => on(w, s)), (k) => W[Math.round(k * 4)].slice(1), [1, 0, 0], 16), tongue(PINS[0], 1, s), tongue(PINS[1], -1, s)]; };
  redraw("wing_strut", one(strut));
  // below: a pad inside the skin on the forward post, two ears out through the skin, and an arm down on the bulkhead under the floor. above: a plate on the forward side of the front spar's web and an arm ahead of it, with two ears down through the lower skin
  const ears = (x, z, y, base, g0, s) => [EAR, -EAR].map((e) => plate([...round(z, y, 0.0195, 4, g0, g0 + 180), ...base], (b, h, a) => [x + e + a, h, b * s], -0.0035, 0.0035));
  const foot = (s) => { const [x, y, z] = on(PINS[0], 1), k = (h, e = 0.008) => wall(x, h, e); return [prism([y - 0.055, y, y + 0.055].map((h) => [[[x - 0.045, k(h)], [x + 0.045, k(h)], [x + 0.045, k(h, 0.02)], [x - 0.045, k(h, 0.02)]], h]), (a, b, h) => [a, h, b * s]),
    ears(x, z, y, [[k(y + 0.04), y + 0.04], [k(y - 0.04), y - 0.04]], -90, s), plate([[k(y + 0.05, 0.021), y + 0.05], [k(y - 0.05, 0.021), y - 0.05], [0.4, 0.545], [0.36, 0.56], [0.36, 0.6], [k(y + 0.05, 0.06), y + 0.05]], (b, h, a) => [a, h, b * s], PF + 0.001, PF + 0.009)]; };
  const head = (s) => { const [x, y, z] = on(PINS[1], 1), S = wingPt(2.517, 0.24, 0), w = S[0] + FRONT[3], low = (a) => skinY(a, -1, 2.52) - 0.001, R = (h, y0, y1) => [[[2.489, y0], [2.546, y0], [2.546, y1], [2.489, y1]], h];
    return [plate([[2.455, -0.068], [2.58, -0.068], [2.58, 0.068], [2.455, 0.068]], (b, c, a) => [w + a, S[1] + c + (b - 2.517) * RISE, b * s], 0, 0.007), ...[2.472, 2.563].flatMap((b) => [1, -1].map((k) => rivet(w + 0.007, S[1] + k * 0.05 + (b - 2.517) * RISE, b * s))),
      prism([R(w + 0.006, S[1] - 0.052, S[1] + 0.052), R(w + 0.034, S[1] - 0.045, S[1] + 0.022), R(w + 0.06, low(w + 0.06) + 0.008, S[1] - 0.012), R(x - 0.015, low(x - 0.015), low(x) + 0.032), R(x + 0.042, low(x + 0.042), low(x) + 0.02)], (b, c, a) => [a, c, b * s]),
      ears(x, z, y, [[2.545, low(x) + 0.012], [2.49, low(x) + 0.012]], 180, s)]; };
  detail("strut_attach_fitting", "wing_strut", [[one((s) => [foot(s), head(s)]), M.metal], [one((s) => PINS.map((w) => through(...on(w, s), -EAR - 0.0035, EAR + 0.0035, 0.0115))), M.dark]], { system: "structure", internal: true, explode: [0, 0.3, 0], look: [0.8, 0.3, 0.75] });

  // ---- the tailplane: a channel ahead and one behind, from tip to tip through the tail cone, and the ribs between them with the noses ahead of the forward one
  const hAt = (z, x, e) => { const xl = lerp(HLE, HTIP, z / HTS), c = xl - HTE; return nacaT(Math.max(0, (xl - x) / c), htSt(0, 1, () => ({})).t) * c - e; }, fwd = (z) => { const xl = lerp(HLE, HTIP, z / HTS); return xl - 0.23 * (xl - HTE); }, AFT = EH + 0.0195, TIP = 1.444;
  const level = (a, b, z) => [a, HTY + b, z], cut = [0.222, 0.28];   // where the trim tab's rod goes through the aft channel
  const spars = [prism([-TIP, 0, TIP].map((z) => [chan(fwd(Math.abs(z)), fwd(Math.abs(z)) + 0.026, (x) => hAt(Math.abs(z), x, 0.003)), z]), level)];
  const back = (a, b) => prism((a * b < 0 ? [a, -0.7, 0, b] : [a, 0.8, b]).map((z) => [chan(AFT, AFT + 0.028, (x) => hAt(Math.abs(z), x, 0.003)), z]), level);
  spars.push(back(-TIP, cut[0]), back(cut[1], TIP), prism(cut.map((z) => { const C = chan(AFT, AFT + 0.028, (x) => hAt(z, x, 0.003)); return [[...C.slice(0, 4), [C[3][0], 0.012], [AFT, 0.012]], z]; }), level));
  spars.push(at(box(0.004, 0.07, 0.3), AFT + 0.005, HTY, 0), ...[1, -1].flatMap((s) => [0.84, 1.458 - 0.045].map((z) => at(box(0.004, 0.05, 0.07), AFT + 0.005, HTY, z * s))));
  detail("stabilizer_spar", "horizontal_stabilizer", [[merge(spars), SHEET]], { system: "structure", internal: true, explode: [0, -0.3, 0], look: [0.7, 0.75, 0.8] });
  // a rib: points along the chord (k from 0 at its front to 1 at its rear), at(k, side up or down, how far along its flange), and its lightening holes [k, share of the height]
  const rib = (T, ks, P, holes, wide) => { const U = ks.map((k) => P(k, 1, 0)), L = ks.map((k) => P(k, -1, 0)); web(T, [...U, ...[...L].reverse()], holes, (...p) => P.put(p, 0)); for (const q of [1, -1]) strip(T, ks.map((k) => P.put(P(k, q, 0), 0)), ks.map((k) => P.put(P(k, q, wide), wide))); };
  const tailRibs = (s) => { const T = [];
    for (const z0 of [0.189, 0.609, 1.029]) { const span = (f) => { const P = (k, q, w) => { const x = f(k, z0 + w); return [x, hAt(z0 + w, x, 0.0062) * q]; }; P.put = ([x, y], w) => [x, HTY + y, (z0 + w) * s]; return P; }, a = fwd(z0) - 0.001, b = AFT + 0.004;
      const nose = (z) => fwd(z) + 0.004, main = span((k, z) => lerp(fwd(z) - 0.001, b, k)), len = a - b; rib(T, [0, 0.34, 0.7, 1], main, [0.25, 0.63].map((k) => round(lerp(a, b, k), 0, Math.min(0.62 * hAt(z0, lerp(a, b, k), 0), 0.17 * len))), 0.016);
      const tip = span((k, z) => { const xl = lerp(HLE, HTIP, z / HTS); return lerp(xl - 0.02 * (xl - HTE), nose(z), k); }); rib(T, [0, 0.35, 1], tip, [], 0.012); }
    return solid(T, 30); };
  detail("stabilizer_rib", "horizontal_stabilizer", [[one(tailRibs), SHEET]], { system: "structure", internal: true, explode: [0, 0.3, 0], look: [0.7, 0.8, 0.7] });

  // ---- the fin: one swept channel just ahead of the rudder's hinges, its foot over the tailplane in the tail cone; level ribs from the leading edge back to it
  const finT = vSt(1, () => ({})).t, tAt = (y, x, e) => { const le = finLE(y), c = rudTE(y) - le; return nacaT(Math.max(0, (X0 - x - le) / c), finT) * c - e; }, line = (y) => mx(hingeX(y)) + 0.0195, stand = (a, b, y) => [a, y, b], FOOT = 0.934;
  const finSpar = [prism([FOOT, 1.25, 1.557, 1.9, 2.124].map((y) => [chan(line(y), line(y) + 0.028, (x) => tAt(Math.max(y, 0.95), x, y === FOOT ? 0.009 : 0.003)), y]), stand), ...[1.03, 1.62, 2.09].map((y) => plate([[-0.034, -0.026], [0.034, -0.026], [0.034, 0.026], [-0.034, 0.026]], (a, b, h) => [line(y + a) + h, y + a, b], 0.0035, 0.007)),
    at(box(0.1, 0.004, 0.084), line(FOOT) + 0.053, FOOT + 0.002, 0), ...[0.03, -0.03].map((z) => plate([[0, 0], [0.095, 0], [0.012, 0.13], [0, 0.13]], (a, b, h) => [line(FOOT + b) + 0.004 + a, FOOT + 0.004 + b, z + h], -0.0015, 0.0015)), ...[0.03, 0.075].flatMap((a) => [0.018, -0.018].map((z) => bolt([line(FOOT) + a, FOOT + 0.004, z], [0, 1, 0], 0.0042, 0.0004, 10)))];   // the holes in the foot; the bolts are a part of their own (fin_attach_bolt, empennage.js)
  detail("fin_spar", "vertical_stabilizer", [[merge(finSpar), SHEET]], { system: "structure", internal: true, explode: [0, 0, 0.35], look: [0.75, 0.3, 0.9] });
  const finRibs = [1.15, 1.57, 1.99].map((y0) => { const T = [], P = (k, q, w) => { const y = y0 + w, x = lerp(mx(finLE(y)) - 0.012 * (rudTE(y) - finLE(y)), line(y) + 0.004, k); return [x, tAt(y, x, 0.0062) * q]; }; P.put = ([x, z], w) => [x, y0 + w, z]; const f = (k) => P(k, 1, 0)[0], L = f(0) - f(1);
    rib(T, [0, 0.045, 0.16, 0.36, 0.7, 1], P, [0.27, 0.52, 0.77].map((k) => round(f(k), 0, Math.min(0.66 * tAt(y0, f(k), 0), 0.1 * L), 12)), 0.016); return solid(T, 30); });
  detail("fin_rib", "vertical_stabilizer", [[merge(finRibs), SHEET]], { system: "structure", internal: true, explode: [0, 0, -0.35], look: [0.6, 0.8, 0.7] });
}
