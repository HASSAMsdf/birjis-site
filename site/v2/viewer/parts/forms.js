// Drawing tools shared by the files of what is mounted round the engine (powerplant.js, oil.js, servo.js, ignition.js): pipes, turned shapes, plates and skins, all from points given from the middle of the engine, [x, y, z],
// +X forward, +Y up, +Z right; and where the engine's own faces are. K is the kit of site/v2/viewer/model.js (addDetails). forms(K) gives the kit and these tools together.
export function forms(K) {
  const { THREE, V, rad, steps, merge, lathe, sweep, solid, outward, ringSoup, redraw, CYL, EX, EY, fwS } = K;
  const FX = fwS.x + 0.012 - EX;   // the firewall's face
  const R = (id, geos) => redraw(id, merge(geos.flat(9)).translate(EX, EY, 0));
  const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), unit = (d) => { const l = Math.hypot(...d); return d.map((v) => v / l); };
  // a shape drawn about its own y axis, set at p with that axis along d; a turned shape and a bolt head, both along d
  const along = (g, p, d) => g.clone().applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...unit(d))), V(1, 1, 1)));
  const turn = (prof, p, d, n = 12, crease = 40) => along(lathe(prof, n, "y", crease), p, d), bolt = (p, d, r = 0.004, h = 0.004, n = 6) => turn([[0, h], [r, h], [r, 0]], p, d, n);
  // a pipe through points, rounded at its bends: n steps, closer together where it turns; its ring is carried along without twisting, and shaded round even when it has few sides
  const pipe = (pts, r, n, seg = 8, caps = false, ref = [1, 0, 0]) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, "centripetal"), F = c.getPoints(160), D = F.slice(1).map((p, i) => p.clone().sub(F[i])), sum = (a) => a.reduce((q, v) => q + v, 0);
    const len = D.map((d) => d.length()), turnBy = D.map((d, i) => (i ? d.angleTo(D[i - 1]) : 0)), Ls = sum(len), Ts = sum(turnBy) || 1, W = [0]; D.forEach((_, i) => W.push(W[i] + (0.62 * len[i]) / Ls + (0.38 * turnBy[i]) / Ts));
    const path = steps(0, 1, n).map((k, i) => { if (!i) return F[0].toArray(); if (i === n) return F[160].toArray(); const j = W.findIndex((w) => w >= k * W[160]), t = (k * W[160] - W[j - 1]) / (W[j] - W[j - 1]); return F[j - 1].clone().lerp(F[j], t).toArray(); });
    const e1 = V(...ref), rings = path.map((p, i) => { const t = V(...add(path[Math.min(n, i + 1)], path[Math.max(0, i - 1)], -1)).normalize(); e1.addScaledVector(t, -e1.dot(t)).normalize(); const e2 = new THREE.Vector3().crossVectors(t, e1);
      return Array.from({ length: seg }, (_, k) => { const g = (k / seg) * 2 * Math.PI, a = Math.cos(g) * r, b = Math.sin(g) * r; return [p[0] + e1.x * a + e2.x * b, p[1] + e1.y * a + e2.y * b, p[2] + e1.z * a + e2.z * b]; }); });
    return solid(outward(ringSoup(rings, caps, caps)), 80); };
  const bar = (p, q, r, seg = 8, ref = [0, 1, 0.01]) => sweep([p, q], [r, r], ref, seg);
  // flat outlines [a, b]: the rubber band round a set of circles [a, b, r], and a rectangle with rounded corners
  const hull = (C, n = 16, a0 = 0) => Array.from({ length: n }, (_, i) => { const g = rad(a0) + (i / n) * 2 * Math.PI, u = [Math.cos(g), Math.sin(g)], m = C.reduce((q, c) => (c[0] * u[0] + c[1] * u[1] + c[2] > q[0] * u[0] + q[1] * u[1] + q[2] + 1e-7 ? c : q)); return [m[0] + m[2] * u[0], m[1] + m[2] * u[1]]; });
  const rr = (a, b, ha, hb, r, n = 3) => [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].flatMap(([p, q, g0]) => Array.from({ length: n }, (_, i) => { const g = rad(g0 + (90 * i) / (n - 1)); return [a + p * (ha - r) + r * Math.cos(g), b + q * (hb - r) + r * Math.sin(g)]; }));
  // a skin through outlines: X takes [y, z] outlines set at an x, Y takes [x, z] at a y, Z takes [x, y] at a z
  const loft = (put) => (L, caps = true, crease = 38) => solid(outward(ringSoup(L.map(([pts, h]) => pts.map(([a, b]) => put(a, b, h))), caps, caps)), crease);
  const X = loft((a, b, h) => [h, a, b]), Y = loft((a, b, h) => [a, h, b]), Z = loft((a, b, h) => [a, b, h]), slab = (L, pts, h0, h1, crease) => L([[pts, h0], [pts, h1]], true, crease);
  // a strip bent round a closed outline: sec = its section [out from the outline, along the axis]
  const band = (put, C, sec, n = 28) => { const O = sec.map(([d]) => hull(C.map(([a, b, r]) => [a, b, r + d]), n)), rings = Array.from({ length: n + 1 }, (_, i) => sec.map(([, h], k) => put(...O[k][i % n], h))); return solid(outward(ringSoup(rings, false, false)), 38); };
  const onX = (a, b, h) => [h, a, b];
  const both = (f) => [f(1), f(-1)];

  // where the engine's own ports, plugs and faces are, as site/v2/viewer/parts/engine.js draws them: under each head two square port faces side by side, the exhaust inboard and the intake outboard; the plugs go in askew between the fins,
  // the upper ones on the side of the gap between the two cylinders, the lower ones on the other side, away from the baffle that lies in that gap
  const PORT = -0.111, IN = (x, s) => [x, PORT, 0.346 * s], OUT = (x, s) => [x, PORT, 0.299 * s], HOUSE = -0.413;   // HOUSE: the rear face of the pads on the accessory housing
  const plug = (x, s, u) => { const k = CYL.every((c) => c[1] !== s || c[0] <= x) ? -u : u; return { p: [x + 0.05 * k, 0.0725 * u, 0.288 * s], d: unit([0.62 * k, 0.785 * u, 0]), k }; };   // u: 1 the upper plug, -1 the lower
  // a new part's shape, or its list of [shape, material], carried from the engine's middle to its place on the aircraft
  const E = (geos) => merge([geos].flat(9)).translate(EX, EY, 0);
  return { ...K, FX, R, add, unit, along, turn, bolt, pipe, bar, hull, rr, X, Y, Z, slab, band, onX, both, PORT, IN, OUT, HOUSE, plug, E };
}
