// Small parts of list 3 (docs/PARTS-3D-HOWTO.md): the tail: its sheets, spars and ribs, the bolts that hold and stop it, its cables and its lights. Model axes, metres.
// The information manual names the members (Section 7, Airframe: which surface has which spars and skins) and draws the ways of the cables with their pulleys (Figure 7-1, pp. 7-7 and 7-8). Every sheet lies on the drawn surface and every
// frame stays under it. How many ribs, beads and rivets there are, how thick a sheet is, where a seam runs and the form of a bracket or a stop are choices of the picture, not of the aircraft (the cards say so in needs_review).
import TV from "../../../../data/c172s-training-values.json";
import { forms } from "./forms.js";
const d = (id) => { const r = TV.values.find((v) => v.id === id); if (!r) throw new Error("c172 tail parts: no training value " + id); return r.value; };
export function empennage(K) {
  const { THREE, V, M, HP, sys, rad, lerp, steps, parts, find, detail, redraw, merge, solid, box, at, lathe, sweep, mx, nacaT, HTY, HTS, HTE, HLE, HTIP, EH, HORN, EIN, TT, TC, FB, FTOP, RT0, hingeX, finLE, rudTE, htSt, vSt, beaconX, panelX, pedX, tailHinges, elevatorAim,
    add, unit, turn, bolt, hull, Z, slab, both } = forms(K);
  const SHEET = sys("structure"), J = (...g) => merge(g.flat(9)), one = (f) => J(both(f)), IN = { system: "structure", internal: true }, CT = { system: "controls", internal: true };

  // ---- sheet metal: soups of triangles T
  const vec = (a, b) => b.map((v, i) => v - a[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const tri = (T, a, b, c, n) => (dot(cross(vec(a, b), vec(a, c)), n) < 0 ? T.push(...a, ...c, ...b) : T.push(...a, ...b, ...c)), quad = (T, a, b, c, e, n) => { tri(T, a, b, c, n); tri(T, a, c, e, n); };   // seen from the side n points to
  const quad2 = (T, a, b, c, e) => T.push(...a, ...b, ...c, ...a, ...c, ...e, ...a, ...c, ...b, ...a, ...e, ...c), strip = (T, A, B) => { for (let i = 1; i < A.length; i++) quad2(T, A[i - 1], A[i], B[i], B[i - 1]); };   // seen from both sides
  const ring = (x, y, r, n) => Array.from({ length: n }, (_, i) => { const g = (i / n) * 2 * Math.PI; return [x + r * Math.cos(g), y + r * Math.sin(g)]; });
  const web = (T, pts, holes, put) => { const all = [...pts, ...holes.flat()], v = (p) => new THREE.Vector2(...p), O = THREE.ShapeUtils.isClockWise(pts.map(v)) ? [...pts].reverse() : pts; if (O !== pts) all.splice(0, pts.length, ...O); for (const f of THREE.ShapeUtils.triangulateShape(O.map(v), holes.map((h) => h.map(v)))) { const [a, b, c] = f.map((i) => put(...all[i])); T.push(...a, ...b, ...c, ...a, ...c, ...b); } };
  // a sheet over a net of points: at(i, j, e) is the point i along one way, j along the other, e above the skin; from A to B above it. Its edges are closed, so it is a sheet with a thickness
  const shell = (T, ni, nj, at, A, B) => { const mid = (i, j) => { const o = at(i + 0.5, j + 0.5, B, true), p = at(i + 0.5, j + 0.5, A, true); return vec(p, o); };
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const n = mid(i, j), q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; quad(T, ...q.map((p) => at(...p, B)), n); quad(T, ...q.map((p) => at(...p, A)), n.map((v) => -v)); }
    const edge = (P, a, b) => { for (let k = 1; k < P.length; k++) quad(T, at(...P[k - 1], A), at(...P[k], A), at(...P[k], B), at(...P[k - 1], B), vec(at(P[k][0] + a, P[k][1] + b, A), at(...P[k], A))); }, I = steps(0, ni, ni), Q = steps(0, nj, nj); edge(I.map((i) => [i, 0]), 0, 1); edge(I.map((i) => [i, nj]), 0, -1); edge(Q.map((j) => [0, j]), 1, 0); edge(Q.map((j) => [ni, j]), -1, 0); };
  // a sheet pressed into V-shaped beads, from a to b along the span with a whole number of them, at the step of the beads that the drawn aircraft is painted with; each runs along the chord through the places ks. at(s, k, rise, e): the
  // point at the span s and the place k, e above the skin, rise 1 on the crest of a bead
  const PITCH = d("skin.bead_pitch"), beaded = (T, a, b, at, up, ks = [0, 1]) => { const n = Math.max(1, Math.round((b - a) / PITCH)), p = (b - a) / n; for (let i = 0; i < n; i++) { const Q = [0, 0.52, 0.76, 1].map((k) => a + (i + k) * p), on = (k, u) => at(Q[k], u, k === 2 ? 1 : 0); for (let j = 1; j < ks.length; j++) for (let k = 0; k < 3; k++) quad(T, on(k, ks[j - 1]), on(k + 1, ks[j - 1]), on(k + 1, ks[j]), on(k, ks[j]), up); tri(T, on(1, 0), on(2, 0), on(3, 0), [1, 0, 0]); }
    for (let j = 1; j < ks.length; j++) quad(T, at(a, ks[j - 1], 0, 0.0012), at(b, ks[j - 1], 0, 0.0012), at(b, ks[j], 0, 0.0012), at(a, ks[j], 0, 0.0012), up.map((v) => -v)); };   // the last: the sheet's own under side, seen from the inside
  // a flat rivet head on a sheet: p its middle, n out of the sheet
  const pin = (T, p, n, r = 0.0036, h = 0.0012) => { const u = unit(cross(n, [0.31, 0.62, 0.72])), w = cross(n, u), Q = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => p.map((v, i) => v + (u[i] * a + w[i] * b) * r)), top = add(p, n, h); Q.forEach((q, i) => tri(T, q, Q[(i + 1) % 4], top, n)); };

  // the two foils of the tail: half the thickness of the tailplane at the span z and the place x; the same of the fin and the rudder at the height y
  const xle = (z) => lerp(HLE, HTIP, z / HTS), chordH = (z) => xle(z) - HTE, tH = htSt(0, 1, () => ({})).t, hH = (z, x) => nacaT(Math.min(1, Math.max(0, (xle(z) - x) / chordH(z))), tH) * chordH(z);
  const tV = vSt(1, () => ({})).t, chordV = (y) => rudTE(y) - finLE(y), hV = (y, x) => nacaT(Math.min(1, Math.max(0, (mx(finLE(y)) - x) / chordV(y))), tV) * chordV(y);
  // round a leading or a trailing edge: the chord fractions u of a sheet from its upper (right) side to its lower (left) one
  const NOSE = Array.from({ length: 12 }, (_, i) => ((12 - i) / 12) ** 1.9);   // the same steps as the drawn skin (foilRing in model.js), so that the sheet lies on it and does not cut under it between two of them

  // ===================== the frames of the tail cone. model.js draws them as three round rings, each longer than it is deep; here each is a formed sheet: a web that stands across the cone, its edge bent over along the skin and along
  // the opening. The last one is open above, where the stabilizer goes through the cone
  const cone = [];   // the seat of the fin's foot and the four angles that hold the stabilizer are drawn with them
  { const T = [], n = 24; for (const [X, cut] of [[4.9, 0], [5.9, 0], [6.9, 0.813]]) { const o = K.sectionAt(X), top = cut || o.top, L = steps(0, n, n).map((i) => { const g = (i / n) * 2 * Math.PI, c = cut ? lerp(-1, 1, i / n) : 0, h = cut ? lerp(o.bot, top, Math.abs(c) ** 1.6) : (o.top + o.bot) / 2 + ((o.top - o.bot) / 2) * Math.cos(g), s = cut ? (c < 0 ? -1 : 1) : Math.sin(g) < 0 ? -1 : 1, p = K.skinP(X, h, s), m = K.skinN(X, h, s), l = Math.hypot(m[1], m[2]); return (e, x) => [p[0] + x, p[1] - (m[1] / l) * e, p[2] - (m[2] / l) * e]; });
      const row = (e, x) => L.map((f) => f(e, x)); strip(T, row(0.003, 0.016), row(0.003, 0)); strip(T, row(0.003, 0), row(0.043, 0)); strip(T, row(0.043, 0), row(0.043, 0.012)); }
    // under the foot of the fin's spar: a seat of sheet that hangs from the top of the cone, its two sides bent up to the skin, inside the way of the elevator's upper cable. The fin's bolts (fin_attach_bolt) go through both
    const x0 = mx(hingeX(0.934)) + 0.0195, W = 0.0436, S = [x0 + 0.008, x0 + 0.054, x0 + 0.1], top = (x) => { let h = 0.934; while (K.skinP(mx(x), h, 1)[2] > W && h < 0.98) h += 0.0005; return h - 0.0008; }, y = 0.9324;
    const E = [[-1, top], [-1, () => y], [1, () => y], [1, top]].map(([q, h]) => S.map((x) => [x, h(x), q * W])); for (let i = 1; i < 4; i++) strip(T, E[i - 1], E[i]);
    cone.push(solid(T, 32)); }
  // the stringers keep their lines as far as the second frame; behind it they come up close under the skin, where they leave the cables, the bellcrank and the stops their room (model.js runs them all the way 3 cm inside it). The one on
  // top ends ahead of the fin's foot
  { const onSec = (s, a) => { const c = Math.cos(a), n = Math.sin(a), up = n >= 0, e = 2 / (up ? s.et : s.eb); return [s.x, s.wy + Math.sign(n) * Math.abs(n) ** e * (up ? s.top - s.wy : s.wy - s.bot), Math.sign(c) * Math.abs(c) ** e * s.hw]; };   // a point of a cross-section of the body, as in model.js
    redraw("stringer", J([0.6, 1.4, 2.2, 3.0, 3.8, 4.6, 5.4].map((a) => K.tube(steps(4.3, a === 1.4 ? 6.85 : 7.5, 8).map((X) => onSec(K.sectionAt(X, X < 6 ? 0.03 : X < 6.5 ? 0.027 : X < 7 ? 0.014 : 0.011), a)), 0.008, 32)))); }

  // a part that lies in several places far apart, or a cable metres long: its close-up shows one place, c the middle, s the size (the kit would take the whole length)
  const nearAt = (g, c, s) => Object.defineProperty(g.userData, "focus", { get: () => [...c, s], set() {}, enumerable: true, configurable: true });

  // ===================== the stabilizer
  // ===== a skin panel of each half: one sheet that goes round the leading edge, from the rear edge above to the rear edge below; between them in the body the middle panel stays. Rivets along the spars and along two ribs
  { const Zs = [0.2, HORN - 0.004], U = [...NOSE.map((k) => [k, 1]), [0, 1], ...NOSE.map((k) => [k, -1]).reverse()], end = (z) => (xle(z) - EH - 0.0075) / chordH(z);
    const half = (s) => { const T = [], P = (i, j, e) => { const f = Math.floor(i), z = lerp(...Zs, j), g = (n) => { const [k, q] = U[Math.min(n, U.length - 1)], x = xle(z) - k * end(z) * chordH(z); return [x, HTY + q * hH(z, x), k, q]; }, a = g(f), b = g(f + 1), t = i - f, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t);
        const w = (n) => { const p = g(Math.max(0, n - 1)), q = g(Math.min(U.length - 1, n + 1)); return unit([-(q[1] - p[1]), q[0] - p[0], 0]); }, m = t ? unit(add(w(f), w(f + 1))) : w(f); return [x + m[0] * e, y + m[1] * e, z * s]; };
      shell(T, U.length - 1, 1, P, 0.0006, 0.0018); const row = (z, x, q) => pin(T, [x, HTY + q * (hH(z, x) + 0.0019), z * s], unit([0, q, 0]));
      for (const q of [1, -1]) { for (const z of steps(Zs[0] + 0.05, Zs[1] - 0.05, 8)) row(z, xle(z) - 0.23 * chordH(z) + 0.013, q); for (const z of steps(Zs[0] + 0.05, Zs[1] - 0.05, 5)) row(z, EH + 0.033, q); for (const z of [0.615, 1.035]) for (const k of [0.36, 0.68]) row(z, lerp(xle(z) - 0.23 * chordH(z), EH + 0.033, k), q); }
      return solid(T, 34); };
    detail("stabilizer_skin", "horizontal_stabilizer", [[one(half), M.paint]], { ...IN, explode: [0.42, 0, 0], look: [0.5, 1, 0.55] }); }

  // ===== the bolts that hold it in the tail cone: two through the forward spar and two through the rear one. Each goes from ahead through an angle of the body's frame, whose other leg lies along the body's side, and through the web of
  // the spar; its nut is behind the web. The angles belong to the frames of the tail cone. The forward spar is swept back, so its bolts and angles stand square to it, not to the aircraft
  const through = (p, d, a, b, r, n = 7) => { const o = (w) => add(p, d, w), m = d.map((v) => -v), disc = [[0, 0], [r * 2, 0], [r * 2, 0.0014], [0, 0.0014]];   // a bolt along d, whole: its head and washer beyond b, its washer and nut beyond a
    return [turn([[0, 0.0064], [r * 1.72, 0.0064], [r * 1.72, 0.0014]], o(b), d, 6, 25), turn(disc, o(b), d, n, 25), turn([[r, b - a], [r, 0]], o(b), m, n), turn(disc, o(a), m, n, 25), turn([[0, 0.0076], [r * 1.72, 0.0076], [r * 1.72, 0.0014]], o(a), m, 6, 25), turn([[0, 0.0122], [r * 0.95, 0.0122], [r * 0.95, 0.0076]], o(a), m, 6, 25)]; };
  const ell = (x, y, z, f, l1, l2, h, t = 0.0035) => { const s = Math.sign(z); return [at(box(t, h, l1), x + (f * t) / 2, y, z - (s * l1) / 2), at(box(l2 - t, h, t), x + (f * (l2 + t)) / 2, y, z - (s * t) / 2)]; };   // an angle of sheet standing upright: one leg across, l1 wide, on the face x; the other fore and aft, l2 long, outboard at z
  { const web1 = (z) => xle(z) - 0.23 * chordH(z), z1 = 0.106, sweepBack = Math.atan((web1(0.3) - web1(0)) / 0.3), z2 = 0.074, xj = EH + 0.0265, r = 0.0058, bolts = [], T = 0.003;   // T: the web of the spar; the rear one has a plate on it (structure.js)
    for (const s of [1, -1]) { const side = (g) => at(g, web1(z1), HTY, z1 * s, 0, sweepBack * s, 0), out = 0.031;
      bolts.push(side(J(through([0, 0, 0], [1, 0, 0], 0, T + 0.0037, r, 8))), through([xj, HTY - 0.0265, z2 * s], [1, 0, 0], -0.0072, 0.0045, 0.005, 8));
      cone.push(side(J(ell(T, 0.003, out * s, 1, 0.045, 0.022, 0.034))), ell(xj + 0.0008, HTY - 0.0215, 0.0895 * s, 1, 0.027, 0.02, 0.028)); }
    redraw("tailcone_bulkhead", J(cone));
    nearAt(detail("stabilizer_attach_bolt", "horizontal_stabilizer", [[J(bolts), M.dark]], { ...IN, explode: [0.3, 0, 0], look: [0.8, 0.6, 0.75] }), [web1(z1), HTY, z1], 0.13); }

  // ===================== the elevator
  const XF = EH - 0.0512, XA = HTE + TC + 0.0055, T0 = TT[0] - 0.005, T1 = TT[1] + 0.005;   // the web of its front spar, close behind the hinge brackets; the web of the channel aft, just ahead of the trim tab; the opening of the tab
  // ===== its skin: an upper and a lower sheet on each half, behind the smooth nose, pressed into V-shaped beads that run fore and aft; the right ones are cut out for the trim tab. One bead at every step of the drawn aircraft's own beads. A sheet runs straight from front to rear, so in front it lies a little higher, over the swell of the drawn surface
  { const x0 = EH - 0.0515, cuts = [EIN + 0.002, T0, T1, HORN + 0.004], half = (s) => { const T = []; for (const q of [1, -1]) for (let c = 1; c < cuts.length; c++) { const xr = s > 0 && c === 2 ? HTE + TC + 0.0045 : HTE + 0.0005;
        beaded(T, cuts[c - 1], cuts[c], (z, k, rise, e = 0.002) => { const x = lerp(x0, xr, k); return [x, HTY + q * (hH(z, x) + e + lerp(0.0024, 0.0004, k) + rise * lerp(0.0052, 0.0022, k)), z * s]; }, [0, q, 0]); }
      return solid(T, 9); };
    detail("elevator_skin", "elevator", [[one(half), M.paint]], { ...IN, explode: [-0.42, 0, 0], look: [-0.55, 1, 0.5] }); }
  // a channel along the span or up the fin: its web between two lines and a flange on each side: P(t, side, how deep into the flange)
  const channel = (T, L, P) => { const [a, b, c, e] = [[1, 1], [1, 0], [-1, 0], [-1, 1]].map(([q, f]) => L.map((t) => P(t, q, f))); strip(T, a, b); strip(T, b, c); strip(T, c, e); };
  // ===== its spars: a channel close behind the nose, on which the hinge brackets sit (a plate behind each), and a channel aft, ahead of the trim tab
  { const half = (s) => { const T = [], Zs = [EIN + 0.0025, HORN + 0.001]; channel(T, Zs, (z, q, f) => { const x = XF - f * 0.021; return [x, HTY + q * (hH(z, x) - 0.0022), z * s]; }); channel(T, Zs, (z, q, f) => { const x = XA + f * 0.019; return [x, HTY + q * (hH(z, x) - 0.0022), z * s]; });
      return [solid(T, 25), ...tailHinges.eZ.map((z) => { const h = hH(z, XF) - 0.007; return [at(box(0.003, h * 2, 0.07), XF - 0.0016, HTY, z * s), ...[-1, 1].flatMap((q) => [-1, 1].map((k) => bolt([XF - 0.003, HTY + q * h * 0.55, (z + k * 0.024) * s], [-1, 0, 0], 0.004, 0.0026, 5)))]; })]; };
    detail("elevator_spar", "elevator", [[one(half), SHEET]], { ...IN, explode: [0, -0.28, 0], look: [-0.7, 0.8, 0.75] }); }
  // ===== its ribs between the two spars, each with a hole that takes weight off it and its edges bent over under the skin; the first one also closes the root, where the flange of the torque tube is bolted
  { const FLG = 0.014, half = (s) => { const T = [], y = (z, x, q) => HTY + q * (hH(z, x) - 0.0024); for (const [z, f] of [[EIN + 0.0012, 1], [0.5, 1], [0.852, 1], [1.16, 1], [HORN + 0.0025, -1]]) { const X = [XF - 0.0008, lerp(XF, XA, 0.45), XA + 0.0008], c = lerp(XF, XA, 0.42), put = (x, h) => [x, h, z * s];
        web(T, [...X.map((x) => [x, y(z, x, 1)]), ...[...X].reverse().map((x) => [x, y(z, x, -1)])], [ring(c, HTY, 0.6 * hH(z, c), 9)], put); for (const q of [1, -1]) strip(T, X.map((x) => put(x, y(z, x, q))), X.map((x) => [x, y(z + FLG * f, x, q), (z + FLG * f) * s])); }
      const z = EIN + 0.0012, r = hH(z, EH - 0.02) - 0.002, O = [[XF - 0.0008, y(z, XF, 1)], [EH - 0.026, HTY + r], [EH - 0.009, HTY + r * 0.72], [EH - 0.0025, HTY + r * 0.25], [EH - 0.0025, HTY - r * 0.25], [EH - 0.009, HTY - r * 0.72], [EH - 0.026, HTY - r], [XF - 0.0008, y(z, XF, -1)]];
      web(T, O, [], (x, h) => [x, h, z * s]); return solid(T, 25); };
    detail("elevator_rib", "elevator", [[one(half), SHEET]], { ...IN, explode: [0, 0.3, 0], look: [-0.6, 0.85, 0.8] }); }

  // ===== the bolt of a hinge, taken out of the forks that tail.js draws: head, washers, shank, nut, and the split pin through its end. Drawn along z about the hinge line
  const hingeBolt = () => J(through([0, 0, 0], [0, 0, 1], -0.0167, 0.0167, 0.006), at(box(0.0178, 0.0018, 0.0018), 0, 0, -0.0278));
  detail("elevator_hinge_bolt", "elevator_hinge", [[one((s) => tailHinges.eZ.map((z) => at(hingeBolt(), EH, HTY, z * s, 0, 0, HP / 3))), M.metal]], { ...CT, explode: [0, 0, 0.11], look: [-0.5, 1, 0.6] });

  // ===== the two stop bolts: they stand on a bracket under the rear spar of the stabilizer, one ahead of the lower arm of the bellcrank (linkage.js) and one behind it, beside its cable. At each end of the elevator's travel, as the
  // aircraft is drawn, the edge of the arm comes to rest on the head of one of them. Each is screwed through the bracket and held by a nut on both sides, so its length can be set
  { const g = rad(d("anim.elevator_deg")), A = [0.002, -0.058], R = 0.0155, arm = (q) => [A[0] * Math.cos(g) - q * A[1] * Math.sin(g), A[1] * Math.cos(g) + q * A[0] * Math.sin(g)], y = HTY + (arm(1)[1] + arm(-1)[1]) / 2, z = -0.0643, ear = [EH + 0.0605, EH - 0.0565], yb = HTY - 0.0835;
    const stop = (xc, xe, f) => { const D = [f, 0, 0], L = Math.abs(xe - xc), o = [xc, y, z], r = 0.0034; return [turn([[0, 0], [0.0062, 0], [0.007, 0.0008], [0.007, 0.005], [r, 0.005], [r, L + 0.0145], [0, L + 0.0155]], o, D, 8, 25), ...[-0.0068, 0.0018].map((w) => turn([[r, 0], [0.0064, 0], [0.0064, 0.005], [r, 0.005]], add(o, D, L + w), D, 6, 25))]; };
    const bolts = [stop(EH + arm(1)[0] + R, ear[0], 1), stop(EH + arm(-1)[0] - R, ear[1], -1)], top = [HTY - hH(0, ear[0]) - 0.001, y + 0.0085];
    const hold = [...ear.map((x, i) => at(box(0.0032, top[i] - yb, 0.0135), x, (top[i] + yb) / 2, z + 0.0008)), at(box(ear[0] - ear[1] + 0.0032, 0.0028, 0.0135), (ear[0] + ear[1]) / 2, yb, z + 0.0008), at(box(0.026, 0.0028, 0.034), ear[0] + 0.0115, top[0] - 0.0012, z + 0.006), ...[-1, 1].map((k) => bolt([ear[0] + 0.0165, top[0] - 0.0026, z + 0.006 + k * 0.0105], [0, -1, 0], 0.0034, 0.0024, 5))];
    detail("elevator_stop_bolt", "horizontal_stabilizer", [[J(bolts), M.dark], [J(hold), SHEET]], { ...CT, explode: [0, -0.24, 0], look: [0.5, -0.35, -1] }); }

  // ===================== the fin
  // ===== its skin: one sheet round the leading edge, from the rear edge on the right to the rear edge on the left; the dorsal fin and the cap are pieces of their own
  { const Ys = [1.04, 1.25, FB[1], 1.9, 2.126], U = [...NOSE.map((k) => [k, 1]), [0, 1], ...NOSE.map((k) => [k, -1]).reverse()], end = (y) => (hingeX(y) - 0.0075 - finLE(y)) / chordV(y);
    const T = [], P = (i, j, e) => { const jj = Math.floor(j), y = lerp(Ys[jj], Ys[Math.min(Ys.length - 1, jj + 1)], j - jj), f = Math.floor(i), g = (n) => { const [k, q] = U[Math.min(n, U.length - 1)], x = mx(finLE(y)) - k * end(y) * chordV(y); return [x, q * hV(y, x)]; }, w = (n) => { const p = g(Math.max(0, n - 1)), q = g(Math.min(U.length - 1, n + 1)); return unit([-(q[1] - p[1]), q[0] - p[0], 0]); };
      const a = g(f), b = g(f + 1), t = i - f, m = t ? unit(add(w(f), w(f + 1))) : w(f); return [lerp(a[0], b[0], t) + m[0] * e, y, lerp(a[1], b[1], t) + m[1] * e]; };
    shell(T, U.length - 1, Ys.length - 1, P, 0.0004, 0.0016);
    for (const q of [1, -1]) for (const y of steps(1.09, 2.09, 13)) pin(T, [mx(hingeX(y)) + 0.034, y, q * (hV(y, mx(hingeX(y)) + 0.034) + 0.0018)], [0, 0, q]);
    for (const q of [1, -1]) for (const y of [1.15, 1.57, 1.99]) for (const k of [0.3, 0.52, 0.76]) { const x = mx(finLE(y)) - k * end(y) * chordV(y); pin(T, [x, y, q * (hV(y, x) + 0.0018)], [0, 0, q]); }
    detail("fin_skin", "vertical_stabilizer", [[solid(T, 34), M.paint]], { ...IN, explode: [0.34, 0.34, 0], look: [0.55, 0.3, 1] }); }
  // ===== the bolts of the fin's foot, taken out of the spar that structure.js draws: through the foot plate and through the seat under it, which is drawn with the frames of the tail cone
  { const x0 = mx(hingeX(0.934)) + 0.0195; detail("fin_attach_bolt", "vertical_stabilizer", [[J([0.03, 0.075].flatMap((a) => [0.018, -0.018].map((z) => through([x0 + a, 0.934, z], [0, 1, 0], -0.0018, 0.0042, 0.0042)))), M.dark]], { ...IN, explode: [0.02, 0.16, 0], look: [0.7, 0.75, 0.8] }); }

  // ===================== the rudder
  const OF = 0.0638, YR = [0.957, 1.35, 1.75, 2.13], xf = (y) => mx(hingeX(y)) - OF, xm = (y) => lerp(xf(y), mx(rudTE(y)), 0.5);   // the web of its front spar behind the hinge line; the spar in the middle of it
  // ===== its skin: one sheet round the trailing edge, from the front spar on the right to the front spar on the left, with beads like the elevator's (the drawn rudder is painted with them). The painted band goes across it as on the drawn rudder
  { const xt = (y) => mx(rudTE(y)) + 0.0002, piece = (T, a, b) => { for (const q of [1, -1]) beaded(T, a, b, (y, k, rise, e = 0.0022) => { const x = lerp(xf(y), xt(y), k); return [x, y, q * (hV(y, x) + e * (1 - k * 0.5) + rise * 0.0052 * (1 - k))]; }, [0, 0, q], [0, 0.45, 1]);
      const [p, o] = [a, b].map((y) => [1, -1].map((q) => [xt(y) - 0.0002, y, q * (hV(y, xt(y)) + 0.0012)])); quad(T, p[0], p[1], o[1], o[0], [-1, 0, 0]); return T; }, A = piece([], 0.958, 1.92), top = piece([], 2.08, 2.097), B = piece([], 1.92, 2.08);
    for (const q of [1, -1]) for (let i = 0; i < 14; i++) { const y = 0.958 + ((i + 0.26) * (1.92 - 0.958)) / 14, x = xf(y) - 0.012; pin(A, [x, y, q * (hV(y, x) + 0.0022)], [0, 0, q]); }
    detail("rudder_skin", "rudder", [[J(solid(A, 9), solid(top, 9)), M.paint], [solid(B, 9), M.stripe]], { ...IN, explode: [-0.42, 0, 0], look: [-0.45, 0.3, 1] }); }
  // the arm across the foot of the front spar, on which the two cables pull: drawn about the hinge line at the height HA, x forward, y to the left
  const HA = 0.79, LA = 0.055, RA = 0.0115, armP = hull([[0, 0, 0.021], [0, LA, RA], [0, -LA, RA]], 24), onLine = tailHinges.onLine;
  // ===== its spars: a channel behind the hinges, with the blocks that carry their brackets, a channel in the middle, and at the foot two plates that reach down ahead of the elevator's tube to the arm of the cables
  { const T = []; channel(T, YR, (y, q, f) => { const x = xf(y) - f * 0.02; return [x, y, q * (hV(y, x) - 0.0022)]; }); channel(T, [0.962, ...YR.slice(1)], (y, q, f) => { const x = xm(y) - f * 0.017; return [x, y, q * (hV(y, x) - 0.0022)]; });
    const kf = (mx(hingeX(HA)) - mx(hingeX(HA - 0.1))) / 0.1, lf = Math.hypot(1, kf), sit = (a) => { const y = HA - (kf * a) / lf; return [y, mx(hingeX(y)) - mx(hingeX(HA)) - a / lf]; };   // sit: on the arm's middle plane, a ahead of the hinge line
    const foot = [sit(0.0075), sit(-0.0135), [0.845, 0.036], [0.925, 0.042], [0.94, OF - 0.0008], [0.976, OF - 0.0008], [0.976, 0.044], [0.925, 0.012], [0.845, 0.002]].map(([y, o]) => [mx(hingeX(y)) - o, y]), plate = (z) => { const S = []; web(S, foot, [], (x, y) => [x, y, z]); return S; };
    for (const z of [0.0135, -0.0135]) T.push(...plate(z)); strip(T, foot.slice(5, 8).map(([x, y]) => [x + 0.0002, y, 0.0135]), foot.slice(5, 8).map(([x, y]) => [x + 0.0002, y, -0.0135]));
    const blocks = tailHinges.rH.map((h) => { const w = hV(h, xf(h)) - 0.008; return onLine(at(box(OF - 0.0505, w * 2, 0.05), -(OF + 0.0495) / 2, 0, 0), h); });
    const arm = onLine(J(slab(Z, armP, -0.0028, 0.0028, 30), both((s) => turn([[0, 0.0088], [0.0048, 0.0088], [0.0048, 0.0028], [0.0028, 0.0028]], [0, s * LA, 0], [0, 0, 1], 6)), both((s) => turn([[0, 0.0088], [0.0048, 0.0088], [0.0048, 0.0028]], [0, s * LA, 0], [0, 0, -1], 6))), HA);
    detail("rudder_spar", "rudder", [[J(solid(T, 25), blocks, arm), SHEET]], { ...IN, explode: [0, 0, 0.32], look: [0.3, 0.25, 1] }); }
  // ===== its ribs: level sheets between the two spars and behind the middle one, with a hole in each length and the edges bent over under the skin
  { const T = [], FLG = 0.012; for (const [y, f] of [[0.962, 1], [1.24, 1], [1.5, 1], [1.8, 1], [2.115, -1]]) for (const [a, b, k, r] of [[xf(y) - 0.0008, xm(y) + 0.0008, 0.46, 0.6], [xm(y) - 0.0008, mx(rudTE(y)) + 0.018, 0.36, 0.56]]) { const w = (h, x) => Math.max(0.0008, hV(h, x) - 0.0024), c = lerp(a, b, k), put = (x, z) => [x, y, z]; web(T, [[a, w(y, a)], [b, w(y, b)], [b, -w(y, b)], [a, -w(y, a)]], [ring(c, 0, r * w(y, c), 9)], put); for (const q of [1, -1]) strip(T, [a, b].map((x) => [x, y, q * w(y, x)]), [a, b].map((x) => { const s = mx(hingeX(y + FLG * f)) - mx(hingeX(y)); return [x + s, y + FLG * f, q * w(y + FLG * f, x + s)]; })); }
    detail("rudder_rib", "rudder", [[solid(T, 25), SHEET]], { ...IN, explode: [0, 0, -0.32], look: [-0.5, 0.75, 0.9] }); }
  detail("rudder_hinge_bolt", "rudder_hinge", [[J(tailHinges.rH.map((h) => onLine(at(hingeBolt(), 0, 0, 0, 0, 0, HP / 3), h))), M.metal]], { ...CT, explode: [0.03, 0.11, 0], look: [0.3, 0.3, 1] });
  // ===== its two stop bolts: on a bracket that hangs under the rear of the stabilizer ahead of the arm, one on each side inboard of the cable. At each end of the rudder's travel, as the aircraft is drawn, the front edge of the arm comes to rest on one of them
  { const g = rad(d("anim.rudder_deg")), ys = 0.034, edge = armP.map(([x, y]) => [x * Math.cos(g) + y * Math.sin(g), y * Math.cos(g) - x * Math.sin(g)]);   // the arm turned to the end: its left half has come forward
    const xc = Math.max(...edge.map((p, i) => { const q = edge[(i + 1) % edge.length]; if ((p[1] - ys) * (q[1] - ys) > 0 || p[1] === q[1]) return -1; return lerp(p[0], q[0], (ys - p[1]) / (q[1] - p[1])); })), xp = xc + 0.0235, r = 0.0032;
    const stop = (s) => { const o = [xc, s * ys, 0], D = [1, 0, 0]; return [turn([[0, 0], [0.0058, 0], [0.0066, 0.0008], [0.0066, 0.0048], [r, 0.0048], [r, 0.036], [0, 0.037]], o, D, 8, 25), ...[-0.0066, 0.0018].map((w) => turn([[r, 0], [0.006, 0], [0.006, 0.0048], [r, 0.0048]], add(o, D, xp - xc + w), D, 6, 25))]; };
    const x1 = mx(hingeX(HA)) + xp * 0.86, yt = HTY - hH(0, x1) - 0.001, yl = HA + 0.018, legs = [at(box(0.003, yt - yl, 0.046), x1 + 0.001, (yt + yl) / 2, 0), at(box(0.024, 0.0026, 0.046), x1 + 0.0115, yt - 0.0013, 0), ...[0.015, -0.015].map((z) => bolt([x1 + 0.0155, yt - 0.0026, z], [0, -1, 0], 0.0036, 0.0024, 6))];
    detail("rudder_stop_bolt", "horizontal_stabilizer", [[onLine(J(both(stop)), HA), M.dark], [J(onLine(at(box(0.0032, 0.085, 0.0175), xp, 0, 0), HA), legs), SHEET]], { ...CT, explode: [0.02, -0.24, 0], look: [-0.8, 0.75, 0.45] }); }

  // ===================== the ways of the cables (Figure 7-1)
  // a way given by its corners, rounded where it bends round a wheel: rho[i] = how far the middle of the cable is from the wheel's axle at the corner i. Gives the points of the cable and the wheels [middle, axle]
  const way = (P, rho) => { const pts = [P[0]], wheels = []; for (let i = 1; i < P.length - 1; i++) { const u = unit(vec(P[i], P[i - 1])), v = unit(vec(P[i], P[i + 1])), th = Math.PI - Math.acos(Math.max(-1, Math.min(1, dot(u, v)))), r = rho[i - 1]; if (!r) { pts.push(P[i]); continue; }
      const t = r * Math.tan(th / 2), c = add(P[i], unit(add(u, v)), r / Math.cos(th / 2)), ax = unit(cross(u, v)), a = add(P[i], u, t), n = Math.max(1, Math.round(th / 0.45)), ra = vec(c, a), q = new THREE.Quaternion(); wheels.push([c, ax]);
      for (let k = 0; k <= n; k++) { q.setFromAxisAngle(V(...ax), (-th * k) / n); pts.push(add(c, V(...ra).applyQuaternion(q).toArray())); } }
    return { pts: [...pts, P[P.length - 1]], wheels }; };
  // a cable of few sides along points; the ring is carried along, so that it may turn any way
  const cord = (pts, r, seg = 4) => { const T = [], n = pts.length, e = V(0.3, 0.52, 0.8); const R = pts.map((p, i) => { const t = V(...unit(vec(pts[Math.max(0, i - 1)], pts[Math.min(n - 1, i + 1)]))); e.addScaledVector(t, -e.dot(t)).normalize(); const f = new THREE.Vector3().crossVectors(t, e); return Array.from({ length: seg }, (_, k) => { const g = (k / seg) * 2 * Math.PI, a = Math.cos(g) * r, b = Math.sin(g) * r; return [[p[0] + e.x * a + f.x * b, p[1] + e.y * a + f.y * b, p[2] + e.z * a + f.z * b], [e.x * a + f.x * b, e.y * a + f.y * b, e.z * a + f.z * b]]; }); });
    for (let i = 1; i < n; i++) for (let k = 0; k < seg; k++) { const m = (k + 1) % seg; quad(T, R[i - 1][k][0], R[i - 1][m][0], R[i][m][0], R[i][k][0], add(R[i][k][1], R[i][m][1])); } return solid(T, 100); };
  const wheel = ([c, ax], r, h, n = 10) => turn([[0, h], [r, h], [r - r / 9, 0], [r, -h], [0, -h]], c, ax, n, 30);   // a pulley with its groove; the cable lies in it

  // the elevator: two cables side by side under a pair of pulleys behind the baggage floor, the lower cable's a little higher, so that it clears the edge of the frame behind. The upper one goes up to a pulley just ahead of the stabilizer and over the stabilizer to the upper arm of the bellcrank, past the pitch servo's
  // clamps on its way; the lower one goes over a pulley in the middle of the tail cone and under the stabilizer to the lower arm
  const RC = 0.004, RP = 0.045, RHO = RP - 0.0035 + RC, XB = -1.66, zE = -0.05, [UP, LO] = elevatorAim, lead = (p, q, w) => add(p, unit(vec(p, q)), w), PIN = [[EH + 0.002, HTY + 0.05, zE], [EH + 0.002, HTY - 0.058, zE]];
  const E0 = [panelX - 0.2, 0.565], el = [[...UP, 1, 0.565, -0.056], [...LO, -1, 0.58, zE]].map(([x, y, s, yb, z], i) => way([[E0[0], E0[1], zE - s * 0.0065], [XB, yb, zE - s * 0.0065], [x, y, z], lead(PIN[i], [x, y, z], 0.07)], [RHO, RHO]));
  // the rudder: from the pulleys behind the pedals under the floor, one cable for each side, up behind the baggage floor under a pair of pulleys, over another pair in the tail cone, to the two ends of the arm at the rudder's foot
  const ru = [1, -1].map((s) => { const a = [mx(hingeX(HA)), HA, LA * s], m = [-3.1, 0.765, s * 0.032 + 0.0035]; return way([[pedX, 0.72, 0.3 + s * 0.0065], [0.5, 0.588 - RHO, 0.12 + s * 0.0065], [XB, 0.618, 0.0075 + s * 0.0065], m, lead(a, m, 0.044)], [RHO, RHO, RHO]); });
  const cut = (w, x) => { const i = w.pts.findIndex((p) => p[0] < x); return [w.pts.slice(0, i), w.pts.slice(i - 1)]; };   // the way ahead of a place, and behind it
  const elA = el.map((w) => cut(w, XB + 0.1)), ruA = ru.map((w) => cut(w, 0.5));
  // model.js draws each pair as one line. The runs under the cabin's floor stay with the parent, now as two cables; what goes back to the tail is a part of its own. The lines of the ailerons are the ones that were there
  { const me = find("control_cable_mesh"), g = me.geometry.clone(), N = (g.attributes.position.count / 4) * 2, W = new THREE.BufferGeometry(); for (const k of ["position", "normal"]) W.setAttribute(k, new THREE.BufferAttribute(g.attributes[k].array.slice(0, N * 3), 3)); me.updateWorldMatrix(true, false); W.applyMatrix4(me.matrixWorld);
    redraw("control_cable", J(W, elA.map(([a, b]) => cord([...a, b[1]].slice(0, -1).concat([lerpP(a[a.length - 1], b[1], XB + 0.1)]), RC)), ruA.map(([a]) => cord(a, RC)))); }
  function lerpP(p, q, x) { const t = (x - p[0]) / (q[0] - p[0]); return p.map((v, i) => lerp(v, q[i], t)); }
  // a fork on the end of a cable, round the pin of an arm, as the bellcrank of the elevator has them (linkage.js)
  const fork = (p, q) => { const e = unit(vec(p, q)); return [turn([[0, 0.011], [0.0072, 0.011], [0.0072, 0.026], [RC + 0.0006, 0.034], [RC + 0.0006, 0.05]], p, e, 6), ...[-1, 1].map((k) => { const u = V(...e), y = V(0, 1, 0), z = new THREE.Vector3().crossVectors(u, y).normalize(); return at(box(0.03, 0.0024, 0.011), 0, 0, 0).applyMatrix4(new THREE.Matrix4().makeBasis(u, new THREE.Vector3().crossVectors(z, u), z).setPosition(p[0] + e[0] * 0.007, p[1] + e[1] * 0.007 + k * 0.0056, p[2] + e[2] * 0.007)); })]; };
  // the sleeve pressed on the end of a cable, just ahead of the fork that the bellcrank holds
  const sleeve = (w) => { const n = w.pts.length, e = unit(vec(w.pts[n - 1], w.pts[n - 2])); return turn([[RC, 0.046], [0.0066, 0.041], [0.0066, 0.006], [0.0052, 0.002], [0.0052, 0]], w.pts[n - 1], e, 8, 30); };
  nearAt(detail("elevator_cable", "control_cable", [[J(elA.map(([a, b]) => cord([lerpP(a[a.length - 1], b[1], XB + 0.1), ...b.slice(1)], RC))), sys("controls")], [J(el.map(sleeve)), M.metal]], { ...CT, explode: [0, -0.3, 0], look: [0.35, 0.45, -1] }), [-4.24, 0.88, zE], 0.5);
  nearAt(detail("rudder_cable", "control_cable", [[J(ruA.map(([, b]) => cord(b, RC))), sys("controls")], [J(ru.map((w, i) => fork([mx(hingeX(HA)), HA, LA * (i ? -1 : 1)], w.pts[w.pts.length - 1]))), M.metal]], { ...CT, explode: [0, -0.3, 0], look: [0.4, 0.8, 1] }), [-4.33, 0.795, 0], 0.32);
  // the two turnbuckles in the tail cone sat on the old lines: they go with the cables
  { const old = find("turnbuckle_mesh"), g = old.geometry.clone(), n = g.attributes.position.count / 4, W = new THREE.BufferGeometry(); for (const k of ["position", "normal"]) W.setAttribute(k, new THREE.BufferAttribute(g.attributes[k].array.slice(0, n * 2 * 3), 3)); old.updateWorldMatrix(true, false); W.applyMatrix4(old.matrixWorld);
    const on = (w, x) => { const i = w.pts.findIndex((p) => p[0] < x), a = w.pts[i - 1], b = w.pts[i]; return turn([[RC, -0.058], [0.0062, -0.052], [0.0062, -0.036], [0.0095, -0.03], [0.0095, 0.03], [0.0062, 0.036], [0.0062, 0.052], [RC, 0.058]], lerpP(a, b, x), unit(vec(a, b)), 8, 30); };
    redraw("turnbuckle", J(W, on(el[1], -2.55), on(ru[0], -2.35))); }

  // ===== the trim tab's cable: its two ends hang from the chain on the trim wheel (linkage.js), go down through the floor and to the left, back under the floor beside the elevator's cables, up through the tail cone, under the front spar of the
  // stabilizer into it, and across to the drum of the actuator in the right half
  const trimWheels = [];
  { const C = [panelX - 0.24, 0.0255], RH = 0.0095 / (2 * Math.sin(Math.PI / 12)), r = 0.0028, rw = 0.017, rho = rw - 0.0008 + r, st = htSt(TT[0] + 0.05, 1, () => ({})), rz = TT[0] + 0.05, sk = HTY - nacaT((st.p[0] - EH - 0.04) / st.c, st.t) * st.c + 0.001, r0 = [EH + 0.04, sk, rz], dr = unit(vec(r0, [EH + 0.3, HTY - 0.012, rz])), w0 = add(r0, dr, 0.223);
    const run = (k) => { const zl = -0.17 - k * 0.015, zb = -0.14 - k * 0.0068, zt = -0.072 - k * 0.0068, x = C[0] + k * RH, y1 = w0[1] + k * 0.0187; return way([[x, 0.737, C[1]], [x, 0.558, C[1]], [x, 0.542, zl], [XB, 0.6, zb], [-4.02, 0.79, zt], [w0[0], y1, zt], [w0[0], y1, 0.114]], [rho, rho, rho, rho, rho]); }, W = [1, -1].map(run);
    trimWheels.push(...W.flatMap((w) => w.wheels.map((q) => wheel(q, rw, 0.0032, 8))));
    nearAt(detail("trim_cable", "control_cable", [[J(W.map((w) => cord(w.pts, r))), M.metal]], { ...CT, explode: [0, -0.26, 0], look: [0.75, 0.7, -0.7] }), [-4.2, 0.85, 0.01], 0.36); }

  // the pulleys of all three, with a groove, where the cables bend; the two of the ailerons stay where they were
  redraw("pulley", J([-0.44, 0.44].map((z) => wheel([[0.5, 1.82, z], [0, 0, 1]], RP, 0.01, 12)), el.flatMap((w) => [wheel(w.wheels[0], RP, 0.006, 12), wheel(w.wheels[1], RP, 0.0065, 12)]), ru.flatMap((w) => [wheel(w.wheels[0], RP, 0.006, 12), wheel(w.wheels[1], RP, 0.006, 12), wheel(w.wheels[2], RP, 0.0065, 12)]), trimWheels));

  // ===================== the lights
  // ===== the beacon's lens: a thin shell with its ribs, on the collar of the fin's cap. The light's own body, which every view draws, steps back behind it
  { const o = [beaconX, FTOP + 0.001, 0], H = new THREE.Box3().setFromObject(find("beacon"), true).max.y - o[1], rib = (e) => [0.026, 0.0195, 0.013].flatMap((y) => [[0.0288 - e, y + 0.0045], [0.0268 - e, y + 0.0015]]), out = [[0, H], [0.011, H - 0.0018], [0.0195, H - 0.0068], [0.0255, H - 0.0155], [0.0286, H - 0.028]];
    redraw("beacon_light", at(lathe([[0, H - 0.0024], [0.0104, H - 0.0041], [0.0181, H - 0.0088], [0.0237, H - 0.0168], [0.0264, H - 0.0285], ...rib(0.0022), [0.0266, 0.0095], [0.0266, 0.006], [0.0335, 0.0055], [0.0335, -0.002]], 16, "y"), ...o), "beacon");
    detail("beacon_lens", "beacon_light", [[at(lathe([...out, ...rib(0), [0.0288, 0.0095], [0.0288, 0.0086], [0.0318, 0.0082], [0.0318, 0.0058], [0.0272, 0.0058], [0.0272, 0.028], [0.0243, H - 0.0165], [0.0106, H - 0.0036], [0, H - 0.0018]], 15, "y"), ...o), M.light_red]], { system: "electrical", internal: true, explode: [0, 0.12, 0], look: [0.6, 0.4, 1] });
    // ===== its lamp: a bulb of clear glass whose metal foot turns into a socket on a round plate; the filament on two posts; two wires that go down through the cap
    const y0 = 0.006, socket = lathe([[0, -0.012], [0.0075, -0.012], [0.0075, 0.001], [0.0225, 0.001], [0.0225, 0.0028], [0.0088, 0.0028], [0.0088, 0.0125], [0.0074, 0.0132], [0.0074, 0.0165], [0.006, 0.0175]], 12, "y"), glass = lathe([[0.006, 0.0172], [0.0064, 0.02], [0.0122, 0.0285], [0.0128, 0.0345], [0.0098, 0.0412], [0.0045, 0.0446], [0, 0.0452]], 12, "y");
    const posts = both((s) => sweep([[0, 0.0168, s * 0.0024], [0, 0.0318, s * 0.0044]], [0.0006, 0.0006], [1, 0, 0], 4)), coil = at(box(0.0015, 0.0015, 0.0092), 0, 0.0318, 0), pins = both((s) => bolt([s * 0.0172, 0.0028, 0], [0, 1, 0], 0.0026, 0.0018, 5)), wires = both((s) => cord([[s * 0.003, -0.0118, 0], [s * 0.0035, -0.02, 0], [0.008 + s * 0.002, -0.03, 0.003], [0.011 + s * 0.002, -0.042, 0.004]], 0.0013));
    detail("beacon_lamp", "beacon_light", [[at(J(socket, posts, coil, pins), o[0], o[1] + y0, 0), M.metal], [at(glass, o[0], o[1] + y0, 0), M.glass], [at(J(wires), o[0], o[1] + y0, 0), M.dark]], { system: "electrical", internal: true, explode: [0, 0.19, 0], look: [0.8, 0.35, 0.7] }); }
  // ===== the lens of the tail light: a clear dome with the flange that is screwed over the end of the rudder's skin
  { const o = (() => { const b = new THREE.Box3().setFromObject(find("tail_light"), true); return [b.min.x + 0.0211, (b.min.y + b.max.y) / 2, 0]; })(), FR = 0.0195;
    redraw("tail_light", at(lathe([[0, -0.0193], [0.0062, -0.0183], [0.0111, -0.0153], [0.0142, -0.0106], [0.0154, -0.006], [0.0154, -0.0014], [FR - 0.0004, -0.0011], [FR - 0.0004, 0.0012], [0.0135, 0.0017], [0.0135, 0.02], [0.0095, 0.021], [0.0095, 0.034], [0, 0.034]], 18, "x"), ...o), "tail_light");
    detail("tail_light_lens", "tail_light", [[at(J(lathe([[0, -0.0211], [0.0068, -0.02], [0.0122, -0.0167], [0.0157, -0.0115], [0.0171, -0.0062], [0.0171, -0.0036], [FR, -0.0032], [FR, -0.0013], [0.0158, -0.0013], [0.0158, -0.006], [0.0114, -0.0158], [0, -0.0197]], 18, "x"), both((s) => bolt([-0.0033, 0, s * 0.0183], [-1, 0, 0], 0.0016, 0.0011, 5))), ...o), M.light_white]], { system: "electrical", internal: true, explode: [-0.1, 0, 0], look: [-1, 0.35, 0.8] }); }
}
