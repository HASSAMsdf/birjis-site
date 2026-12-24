// The small parts of what is mounted round the engine (docs/PARTS-3D-HOWTO.md): oil system, induction, exhaust, cooling, ignition, starter, alternator and the firewall's boxes. Each shape is written in the aircraft's own axes (metres, +X forward, +Y up,
// +Z right) at its place on the drawn aircraft; K is the kit of site/v2/viewer/model.js (addDetails). Here every point is given from the middle of the engine, [x, y, z], and R() carries the finished shape to EX, EY.
// What the aircraft has and where: section 7 of the 172S information manual (engine p. 7-19, oil 7-21, ignition, induction 7-22, exhaust 7-23, battery 7-29, power distribution module 7-32, heater figure 7-8) and section 6 (equipment list).
// What such a unit looks like: the FAA powerplant handbook, figures 1-6 (exploded engine), 3-39 and 3-42 (shroud, stacks, mufflers), 4-11 to 4-19 (harness, lead, magneto, its flange), 5-10 to 5-12 (starter and ring gear), 6-6 to 6-9 (oil pump,
// spin-on filter), 6-15 (oil path), 6-17 (sump with the intake tubes through it), 8-16 (engine mount).
// A thickness, a number of teeth or a bolt circle below is a choice of the picture, not a dimension of the engine.
export function powerplant(K) {
  const { THREE, V, HP, rad, lerp, steps, merge, at, box, cyl, lathe, sweep, solid, outward, ringSoup, redraw, CYL, EX, EY, fwS } = K;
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

  // ===== the engine mount: a frame of welded tubes, bolted to the firewall at four feet; four cups with rubber inside hold the engine by the corners of its rear end,
  // each with its bolt screwed into one of the four lugs that site/v2/viewer/parts/engine.js draws on the crankcase (y -0.108 and 0.112, z 0.113 on each side)
  const MY = [-0.108, 0.112], MZ1 = 0.122, CUP = -0.334, foot = (u, s) => (u > 0 ? [FX, 0.13, 0.205 * s] : [FX, -0.31, 0.19 * s]), cup = (u, s) => [CUP, MY[u > 0 ? 1 : 0], MZ1 * s];
  { const G = []; for (const s of [1, -1]) for (const u of [1, -1]) { const c = cup(u, s), f = foot(u, s); G.push(at(lathe([[0, -0.021], [0.009, -0.021], [0.009, -0.014], [0.0235, -0.014], [0.0235, 0.013], [0.0125, 0.013], [0.0125, 0.018], [0, 0.018]], 12), ...c), bolt(add(c, [0.0175, 0, 0]), [1, 0, 0], 0.0078, 0.0165));
      G.push(at(lathe([[0, 0], [0.0195, 0], [0.0195, 0.0055], [0.0125, 0.009], [0, 0.009]], 10), ...f), bolt(add(f, [0.0055, 0, 0]), [1, 0, 0], 0.008, 0.008), bar(add(f, [0.004, 0, 0]), add(c, [-0.004, 0, 0]), 0.0092)); }
    for (const s of [1, -1]) G.push(bar(add(foot(-1, s), [0.004, 0, 0]), add(cup(1, s), [-0.004, 0, 0]), 0.0085), bar(cup(1, s), cup(-1, s), 0.0092, 8, [1, 0, 0]));
    G.push(pipe([cup(-1, 1), [CUP, -0.144, 0.07], [CUP, -0.144, -0.07], cup(-1, -1)], 0.0092, 6, 8, false));
    R("engine_mount", G); }

  // ===== oil
  // the pump: two round bores side by side in one body (a gear in each), a cover held by screws, the drive shaft's end in the upper bore. It stands inside the accessory housing, its cover towards the rear pad
  { const IN = HOUSE + 0.061, y = -0.0715, k = 0.82, H = (r) => hull([[y + 0.0145, 0, r], [y - 0.0145, 0, r]], 16);
    R("oil_pump", [[slab(X, H(0.0255), IN, IN - 0.007), slab(X, H(0.021), IN - 0.007, IN - 0.029), slab(X, H(0.0245), IN - 0.029, IN - 0.0345), ...hull([[y + 0.0145, 0, 0.0205], [y - 0.0145, 0, 0.0205]], 6, 30).map(([a, b]) => bolt([IN - 0.0345, a, b], [-1, 0, 0], 0.0036, 0.0035)),
      turn([[0.0115, 0], [0.0115, 0.004], [0.0065, 0.004], [0.0065, 0.0095], [0, 0.0095]], [IN - 0.0345, y + 0.0145, 0], [-1, 0, 0], 12), turn([[0.0085, 0], [0.0085, 0.003], [0, 0.003]], [IN - 0.0345, y - 0.0145, 0], [-1, 0, 0], 12)].flat(9).map((g) => g.translate(-IN, -y, 0).scale(k, k, k).translate(IN, y, 0))]); }

  // the sump: an open casting under the whole crankcase, deep behind and shallower ahead where the fuel/air control unit hangs; a flange with its bolts all round; through it run the four intake passages, from the chamber
  // the metered air comes up into, out to a socket in each side for each intake pipe; behind, the plug of the suction screen; below, the boss of the drain
  const SY = -0.196, SZ = 0.098, sockX = { "-0.2": -0.145, "-0.07": -0.075, "0.07": 0.045, "0.2": 0.105 }, sock = (x, s) => [sockX[x], SY, SZ * s];
  { const U = (yb, hw, r) => [[-0.158, hw], [yb + r, hw - 0.003], [yb + r * 0.3, hw - r * 0.3 - 0.003], [yb, hw - r], [yb, -hw + r], [yb + r * 0.3, -hw + r * 0.3 + 0.003], [yb + r, -hw + 0.003], [-0.158, -hw]], T = 0.0045;
    const ST = [[-0.286, -0.25, 0.09, 0.02], [-0.278, -0.262, SZ, 0.026], [-0.065, -0.262, SZ, 0.026], [-0.03, -0.231, SZ, 0.026], [0.09, -0.226, SZ, 0.026], [0.186, -0.206, SZ - 0.004, 0.02], [0.196, -0.197, 0.088, 0.016]], wall = ([x, b, h, r], e) => slab(X, U(b, h, r), x, x + e);
    const O = rr(-0.043, 0, 0.253, 0.113, 0.022, 3), I = rr(-0.043, 0, 0.237, 0.0935, 0.012, 3), rim = solid(outward(ringSoup([...O, O[0]].map((o, i) => { const q = I[i % 12]; return [[o[0], -0.16, o[1]], [o[0], -0.15, o[1]], [q[0], -0.15, q[1]], [q[0], -0.16, q[1]]]; }), false, false)), 38);
    const nuts = [-0.27, -0.17, -0.07, 0.03, 0.13].flatMap((x) => both((s) => bolt([x, -0.16, 0.1055 * s], [0, -1, 0], 0.0048, 0.0055))).concat(both((s) => bolt([-0.29, -0.16, 0.055 * s], [0, -1, 0], 0.0048, 0.0055)), both((s) => bolt([0.204, -0.16, 0.05 * s], [0, -1, 0], 0.0048, 0.0055)));
    R("oil_sump_screen", [X(ST.map(([x, b, h, r]) => [[...U(b, h, r), ...U(b + T, h - T, r - T * 0.5).reverse()], x]), false), wall(ST[0], T), wall(ST[6], -T), rim, nuts,
      turn([[0, 0.034], [0.03, 0.034], [0.037, 0.026], [0.037, 0]], [-0.05, -0.214, 0], [0, 1, 0], 12), CYL.map(([x, s]) => pipe([[-0.05, SY, 0.012 * s], [lerp(-0.05, sockX[x], 0.6), SY, 0.05 * s], sock(x, s)], 0.0165, 4, 7, false, [0, 1, 0])),
      CYL.map(([x, s]) => turn([[0.0245, 0], [0.0205, 0.006], [0.0205, 0.012], [0.015, 0.012]], add(sock(x, s), [0, 0, -0.004 * s]), [0, 0, s], 10)),
      turn([[0.0185, 0], [0.0185, 0.007], [0, 0.007]], [-0.284, -0.228, -0.045], [-1, 0, 0], 12), bolt([-0.291, -0.228, -0.045], [-1, 0, 0], 0.013, 0.009), turn([[0.016, 0], [0.0145, 0.005], [0, 0.005]], [-0.235, -0.262, 0.045], [0, -1, 0], 12)]); }

  // the filler neck at the right rear, leaning out under the access door of the cowl; its cap carries the dipstick, a flat blade that goes down the neck into the sump
  { const T = [-0.315, 0.096, 0.243], d = unit([0.02, -0.181, -0.131]), P = (w) => add(T, d, w), up = d.map((v) => -v);
    R("oil_filler_dipstick", [bar(P(0), P(0.208), 0.0112, 10, [1, 0, 0]), turn([[0.0112, 0], [0.0145, 0.002], [0.0145, 0.009], [0.0112, 0.009]], P(0.004), d, 12), bolt(P(0.186), d, 0.014, 0.011), turn([[0.0165, -0.004], [0.0185, -0.002], [0.0185, 0.0085], [0.0155, 0.0115], [0, 0.0115]], P(0), up, 14),
      along(box(0.0065, 0.013, 0.031), P(-0.0165), up), sweep([P(0.205), P(0.372)], [0.0042, 0.0013], [1, 0, 0], 4), bolt(P(0.366), d, 0.0045, 0.012, 6)]); }

  // the spin-on filter on its adapter between the two magnetos: the crimped rim, the can, the hexagon at its closed end
  { const p = [HOUSE, 0.06, 0];
    R("oil_filter", [slab(X, rr(p[1], p[2], 0.031, 0.031, 0.01), HOUSE, HOUSE - 0.0075), [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => bolt([HOUSE - 0.0075, p[1] + 0.0265 * a, p[2] + 0.0265 * b], [-1, 0, 0], 0.0036, 0.004)),
      turn([[0.024, 0.007], [0.024, 0.0095], [0.0335, 0.0095], [0.0345, 0.011], [0.0345, 0.014], [0.0325, 0.0155], [0.0325, 0.05], [0.0295, 0.0565], [0.0215, 0.0605], [0.013, 0.0615]], p, [-1, 0, 0], 20), bolt([HOUSE - 0.061, p[1], p[2]], [-1, 0, 0], 0.013, 0.0085)]); }

  // the cooler on the right rear baffle, behind the rear cylinder (section 7, p. 7-21), with the piece of the baffle's sheet it is bolted to, open in the middle for the air: a tank at each end, flat tubes across between them, folded fins where the air goes through, four ears to hang it by, two hose fittings on the inner tank
  { const x0 = -0.343, x1 = -0.311, z0 = 0.213, z1 = 0.381, y0 = -0.118, y1 = 0.012, w = 0.019, n = 26, za = z0 + w, zb = z1 - w, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
    const fold = (x, q) => { const T = []; for (let i = 0; i < n; i++) { const a = lerp(za, zb, i / n), b = lerp(za, zb, (i + 1) / n), A = x + q * (i % 2 ? 0 : -0.005), B = x + q * (i % 2 ? -0.005 : 0), p = [A, y0 + 0.004, a], r = [B, y0 + 0.004, b], t = [B, y1 - 0.004, b], u = [A, y1 - 0.004, a]; if (q > 0) T.push(...p, ...u, ...t, ...p, ...t, ...r); else T.push(...p, ...t, ...u, ...p, ...r, ...t); } return solid(T, 20); };
    const tank = (z) => slab(X, rr(ym, z, (y1 - y0) / 2 + 0.003, w / 2 + 0.001, 0.007), x0, x1), ear = (z, y) => [at(box(0.004, 0.016, 0.02), x1 - 0.002, y, z), bolt([x1, y, z], [1, 0, 0], 0.0045, 0.0035)];
    const sheet = [[y1 - 0.004, y1 + 0.02, z0 - 0.002, z1 + 0.012], [y0 - 0.02, y0 + 0.004, z0 - 0.002, z1 + 0.012], [y0, y1, z0 - 0.002, z0 + 0.012], [y0, y1, z1 - 0.012, z1 + 0.012]].map(([a, b, c, d]) => at(box(0.0012, b - a, d - c), x1 + 0.0006, (a + b) / 2, (c + d) / 2));
    R("oil_cooler", [sheet, tank(z0 + w / 2), tank(z1 - w / 2), fold(x1 - 0.002, 1), fold(x0 + 0.002, -1), steps(0, 1, 7).map((k) => at(box(x1 - x0, 0.0045, zb - za), xm, lerp(y0 + 0.002, y1 - 0.002, k), (za + zb) / 2)),
      [[z0 + 0.01, y1 + 0.009], [z0 + 0.01, y0 - 0.009], [z1 - 0.01, y1 + 0.009], [z1 - 0.01, y0 - 0.009]].map(([z, y]) => ear(z, y)), [y0 + 0.098, y0 + 0.028].map((y) => [turn([[0.0125, 0], [0.0125, 0.004], [0.0075, 0.004], [0.0075, 0.02], [0.0045, 0.02]], [xm, y, z0], [0, 0, -1], 12), bolt([xm, y, z0 - 0.006], [0, 0, -1], 0.0105, 0.007)])]); }

  // the thermostatic bypass valve: a hexagon-headed plug screwed into a cast arm of the accessory housing; from the arm's rear face go the two hoses of the cooler
  { const b = [-0.3955, 0.065], arm = (h, k = 1) => [rr(b[0], b[1], 0.0135 * k, 0.0135 * k, 0.005), h];
    R("oil_cooler_bypass_valve", [Z([arm(0.088, 1.25), arm(0.113, 1.25), arm(0.12), arm(0.206), arm(0.211, 0.8)]), turn([[0.0155, 0], [0.0155, 0.006], [0.0115, 0.0065], [0.0115, 0.0085]], [b[0], b[1] + 0.0125, 0.193], [0, 1, 0], 14), bolt([b[0], b[1] + 0.0205, 0.193], [0, 1, 0], 0.0142, 0.01), turn([[0.0085, 0], [0.0085, 0.006], [0.006, 0.0095], [0, 0.0105]], [b[0], b[1] + 0.0305, 0.193], [0, 1, 0], 12),
      [0.142, 0.17].map((z) => [turn([[0.0095, 0], [0.0095, 0.004], [0.007, 0.004], [0.007, 0.019], [0.0042, 0.019]], [b[0] - 0.013, b[1], z], [-1, 0, 0], 12), bolt([b[0] - 0.018, b[1], z], [-1, 0, 0], 0.0098, 0.0065)])]); }

  // ===== induction
  // a flange with two studs on a port of the head: d = the way out of the port
  const flange = (p, r, l, h) => { const o = hull([[p[0], p[2], r], [p[0] - l, p[2], 0.0085], [p[0] + l, p[2], 0.0085]], 14); return [slab(Y, o, p[1], p[1] - h), ...[-1, 1].map((q) => bolt([p[0] + q * l, p[1] - h, p[2]], [0, -1, 0], 0.0055, 0.006))]; };
  // the four pipes: from a socket of the sump through a rubber sleeve with its two clamps, out and up to the flange of the intake port; and the elbow that brings the metered air from the control unit up into the sump
  R("intake_pipe", [CYL.map(([x, s]) => { const p = IN(x, s), q = sock(x, s), z = (v) => v * s; return [flange(p, 0.0198, 0.0262, 0.006),
      pipe([add(p, [0, -0.004, 0]), add(p, [-0.004, -0.034, z(-0.001)]), [x - 0.03, -0.169, z(0.33)], [x - 0.046, -0.184, z(0.292)], [lerp(x - 0.046, q[0], 0.65), SY - 0.001, z(0.2)], [q[0], SY, z(SZ + 0.036)]], 0.0155, 10, 7),
      turn([[0.0205, 0.0015], [0.0205, 0.0085], [0.0182, 0.0105], [0.0182, 0.0245], [0.0205, 0.0265], [0.0205, 0.0325], [0.0155, 0.037]], [q[0], q[1], z(SZ + 0.004)], [0, 0, s], 8, 50)]; }),
    pipe([[0.0005, -0.27, 0], [-0.022, -0.27, 0], [-0.043, -0.257, 0], [-0.05, -0.23, 0]], 0.0275, 5, 12, false, [0, 0, 1]), at(lathe([[0.0275, -0.0065], [0.0302, -0.006], [0.0302, 0]], 12), -0.0002, -0.27, 0)]);

  const FY = -0.25;   // the middle of the inlet in the nose bowl
  // the flat filter: a frame, and folded paper seen from both sides, held by three bars
  { const x0 = 0.2465, x1 = 0.2745, hy = 0.041, hz = 0.101, t = 0.0065, n = 40, path = [[1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]];
    const frame = solid(outward(ringSoup(path.map(([a, b]) => [[x0, 0], [x1, 0], [x1, t], [x0, t]].map(([x, i]) => [x, FY + a * (hy - i), b * (hz - i)])), false, false)), 30);
    const fold = (x, q) => { const T = [], z = (i) => lerp(-hz + t, hz - t, i / n), u = FY + hy - t, l = FY - hy + t, X1 = (i) => x - q * (i % 2 ? 0.0095 : 0); for (let i = 0; i < n; i++) { const p = [X1(i), l, z(i)], r = [X1(i + 1), l, z(i + 1)], c = [X1(i + 1), u, z(i + 1)], e = [X1(i), u, z(i)]; if (q > 0) T.push(...p, ...e, ...c, ...p, ...c, ...r); else T.push(...p, ...c, ...e, ...p, ...r, ...c); } return solid(T, 20); };
    R("induction_air_filter", [frame, fold(x1 - 0.004, 1), fold(x0 + 0.003, -1), [-0.018, 0, 0.018].map((y) => at(box(0.003, 0.0026, 2 * (hz - t)), x1 - 0.0025, FY + y, 0)), at(box(0.003, 2 * (hy - t), 0.0035), x1 - 0.0025, FY, 0)]); }

  // the box behind the filter: sheet metal, open at the mouth that carries the filter, at the round neck on the flange of the control unit and at the opening the alternate air door shuts
  const BX = 0.114, BB = -0.334, BT = -0.2265, BW = 0.105, DOOR = [-0.2905, 0.075, 0.0265, 0.0165];   // its rear wall, its floor, its roof, half its width; the opening of the door [y, z, half its height, half its width]
  { const sec = (t, b, w, r = 0.012) => rr((t + b) / 2, 0, (t - b) / 2, w, r), mouth = (o) => sec(FY + 0.0435 + o, FY - 0.0435 - o, 0.104 + o, 0.008), T = 0.0016, back = (i) => sec(BT - 0.003 - i, BB + 0.003 + i, BW - 0.003 - i, 0.007);
    const path = (C, pts, q) => pts.reduce((g, [y, z], i) => (i ? g.lineTo(-q * z, y) : g.moveTo(-q * z, y), g), new C());   // an outline [y, z] seen from the side q of the wall
    const wall = (x, q) => { const g = path(THREE.Shape, back(q < 0 ? 0 : T), q); g.holes.push(path(THREE.Path, hull([[-0.27, 0, 0.03]], 16), q), path(THREE.Path, rr(...DOOR, 0.004, 2), q)); return at(new THREE.ShapeGeometry(g), x, 0, 0, 0, HP * q, 0); };
    R("air_box", [X([[back(0), BX], [sec(BT, BB, BW), BX + 0.004], [sec(BT + 0.002, BB, BW), 0.15], [mouth(0), 0.234], [mouth(0), 0.2418], [mouth(0.006), 0.242], [mouth(0.006), 0.246],
      [mouth(-T), 0.246], [mouth(-T), 0.234], [sec(BT + 0.002 - T, BB + T, BW - T), 0.15], [back(T), BX + T]], false), wall(BX, -1), wall(BX + T, 1),
      at(lathe([[0.03, BX + T], [0.0405, BX + 0.001], [0.0355, BX - 0.004], [0.0355, 0.1085], [0.0405, 0.1085], [0.0405, 0.1005], [0.03, 0.1005], [0.03, BX + T]], 16), 0, -0.27, 0),
      [45, 135, 225, 315].map((g) => bolt([0.1085, -0.27 + 0.0372 * Math.sin(rad(g)), 0.0372 * Math.cos(rad(g))], [1, 0, 0], 0.0032, 0.0035)),
      [-0.08, -0.04, 0, 0.04, 0.08].map((z) => bolt([0.246, FY + 0.0455, z], [1, 0, 0], 0.0028, 0.0025))]); }

  // the alternate air door in the rear wall of the box, on the right: the plate round the opening, the door on its hinge at the top, the spring wound on the hinge pin that keeps it shut
  { const z0 = 0.05, z1 = 0.1, y0 = -0.327, y1 = -0.249, zm = (z0 + z1) / 2, x = BX - 0.001;
    const O = rr((y0 + y1) / 2, zm, (y1 - y0) / 2, (z1 - z0) / 2, 0.003, 2), I = rr(...DOOR, 0.004, 2), frame = solid(outward(ringSoup([...O, O[0]].map((o, i) => { const q = I[i % 8]; return [[x - 0.001, ...o], [x + 0.001, ...o], [x + 0.001, ...q], [x - 0.001, ...q]]; }), false, false)), 30);
    R("alternate_air_door", [frame, X([[rr(-0.2905, zm, 0.0315, 0.0205, 0.004), x - 0.001], [rr(-0.2905, zm, 0.0315, 0.0205, 0.004), x - 0.004], [rr(-0.2905, zm, 0.0215, 0.0115, 0.003), x - 0.0058]]), at(cyl(0.0028, 0.0028, z1 - z0 - 0.002, 8), x - 0.005, -0.2565, zm, HP),
      [-1, 1].map((q) => at(box(0.0055, 0.0045, 0.009), x - 0.0028, -0.2565, zm + q * 0.0195)), steps(-0.0105, 0.0105, 6).map((k) => at(new THREE.TorusGeometry(0.0046, 0.0011, 4, 10), x - 0.005, -0.2565, zm + k)), bar([x - 0.0085, -0.2595, zm + 0.0115], [x - 0.0062, -0.285, zm + 0.0095], 0.0012, 4),
      [[y0 + 0.004, z0 + 0.004], [y0 + 0.004, z1 - 0.004], [y1 - 0.0035, z0 + 0.004], [y1 - 0.0035, z1 - 0.004]].map(([a, b]) => bolt([x - 0.001, a, b], [-1, 0, 0], 0.0024, 0.002))]); }

  // ===== exhaust
  const QY = -0.41, QR = 0.07, stubX = { "-0.2": -0.125, "-0.07": -0.055, "0.07": 0.07, "0.2": 0.105 }, tilt = rad(24), stub = (x, s, r) => [stubX[x], QY + r * Math.sin(tilt), s * r * Math.cos(tilt)];   // stub: where a riser meets the muffler
  // the four risers: a flange on the exhaust port, the bent pipe, and the clamped slip joint on the muffler's stub
  R("exhaust_riser", CYL.map(([x, s]) => { const p = OUT(x, s), e = stub(x, s, 0.104), o = [0, Math.sin(tilt), s * Math.cos(tilt)], z = (v) => v * s;
    return [flange(p, 0.0222, 0.028, 0.0065), pipe([add(p, [0, -0.004, 0]), add(p, [0, -0.055, z(-0.001)]), [lerp(p[0], e[0], 0.3), -0.25, z(0.277)], [lerp(p[0], e[0], 0.8), -0.332, z(0.2)], add(e, o, 0.005)], 0.0178, 8, 9),
      turn([[0.0232, -0.013], [0.0232, -0.003], [0.0215, -0.002], [0.0215, 0.007], [0.0178, 0.0095]], e, o, 10), bolt(add(e, [-0.0085, 0.022, 0.009 * s]), [1, 0, 0], 0.0045, 0.017)]; }));
  // the muffler, and round it the sheet jacket in two halves that heats the cabin's air: the four stubs come out through it, the seam runs along each side, one round neck takes fresh air in and one sends it on to the cabin; the outlet goes down to the tailpipe
  { const neck = (x, g, l) => { const d = [0, Math.sin(rad(g)), Math.cos(rad(g))]; return turn([[0.0245, QR - 0.004], [0.0235, QR + l - 0.005], [0.0252, QR + l - 0.003], [0.0235, QR + l], [0.0205, QR + l], [0.0205, QR + 0.004], [0, QR + 0.004]], [x, QY, 0], d, 10); };
    R("muffler_heat_shroud", [at(lathe([[0, -0.206], [0.044, -0.2], [0.057, -0.187], [0.0585, -0.157], [0.0715, -0.1545], [0.0735, -0.147], [QR, -0.138], [QR, 0.119], [0.0735, 0.128], [0.0715, 0.1355], [0.0585, 0.138], [0.057, 0.152], [0.044, 0.163], [0, 0.167]], 18), 0, QY, 0),
      CYL.map(([x, s]) => turn([[0.026, QR - 0.004], [0.0222, QR + 0.002], [0.0222, QR + 0.026]], [stubX[x], QY, 0], [0, Math.sin(tilt), s * Math.cos(tilt)], 10)), both((s) => [at(box(0.262, 0.0022, 0.013), -0.0095, QY - 0.006, (QR + 0.005) * s), [-0.11, -0.01, 0.09].map((x) => bolt([x, QY - 0.0049, (QR + 0.0065) * s], [0, 1, 0], 0.0034, 0.003))]),
      neck(-0.02, 200, 0.028), neck(-0.105, 97, 0.024), pipe([[-0.18, QY - 0.03, 0.018], [-0.166, QY - 0.058, 0.07], [-0.133, QY - 0.09, 0.142], [-0.1095, QY - 0.119, 0.189], [-0.1225, QY - 0.1415, 0.19]], 0.0255, 8, 10), turn([[0.0285, -0.012], [0.0315, -0.011], [0.0315, 0.0], [0.0285, 0.001]], [-0.12, QY - 0.137, 0.19], [-0.08, -0.14, 0], 12)]); }

  // ===== ignition
  // a magneto on the back of the accessory housing: the flange held by two clamps, the round neck, the square-shouldered housing in two halves, the cap with the four lead sockets, the condenser's stud and the vent
  const GY = 0.098, GZ = 0.079, GC = HOUSE - 0.049, tower = (s, i) => [GC - 0.004, GY + 0.036, (GZ + 0.0165 - i * 0.011) * s], TD = unit([-0.35, 0.94, 0]);   // GC: the plane of the cap; TD: the way the leads leave it
  R("magnetos", both((s) => { const z = GZ * s, S = (h, k, x, r = 0.011) => [rr(GY, z, h, k, r), HOUSE - x];
    return [slab(X, hull([[GY, z, 0.0285], [GY + 0.026, z - 0.017 * s, 0.0075], [GY - 0.026, z + 0.017 * s, 0.0075]], 16), HOUSE, HOUSE - 0.0065), [[1, -1], [-1, 1]].map(([a, b]) => bolt([HOUSE - 0.0065, GY + 0.0265 * a, z + 0.0172 * b * s], [-1, 0, 0], 0.005, 0.0055)),
      X([[hull([[GY, z, 0.0245]], 12), HOUSE - 0.0065], [hull([[GY, z, 0.0245]], 12), HOUSE - 0.0125]]), X([S(0.027, 0.0245, 0.0125), S(0.0335, 0.0295, 0.016), S(0.0335, 0.0295, 0.029), S(0.0355, 0.0312, 0.0295), S(0.0355, 0.0312, 0.033), S(0.0335, 0.0295, 0.0335), S(0.0335, 0.0295, 0.0465), S(0.036, 0.0305, 0.047), S(0.036, 0.0305, 0.052), S(0.026, 0.024, 0.0595)]),
      [0, 1, 2, 3].map((i) => turn([[0.0052, -0.004], [0.0052, 0.007], [0.0036, 0.007]], tower(s, i), TD, 8)), [-1, 1].map((q) => bolt([HOUSE - 0.0595 + 0.003, GY - 0.021, z + q * 0.0165], [-1, 0, 0], 0.0032, 0.0045)), turn([[0.0072, 0], [0.0072, 0.006], [0.0032, 0.006], [0.0032, 0.0115], [0, 0.0115]], [HOUSE - 0.0575, GY - 0.006, z], [-1, 0, 0], 10), bolt([HOUSE - 0.038, GY - 0.0345, z], [0, -1, 0], 0.0046, 0.0045)]; }));

  // the spark plug: thread, gasket, hexagon, shielded barrel. Two to a cylinder, one above and one below
  R("spark_plug", CYL.flatMap(([x, s]) => [1, -1].map((u) => { const { p, d } = plug(x, s, u); return [turn([[0.0035, -0.023], [0.0066, -0.0225], [0.0066, 0], [0.0112, 0], [0.0112, 0.0022]], p, d, 8), bolt(add(p, d, 0.0022), d, 0.0118, 0.0115), turn([[0.0088, 0.0137], [0.0088, 0.0275], [0.005, 0.0275]], p, d, 8)]; })));

  // the harness: from each magneto four shielded leads, one to a plug. The right magneto feeds the upper plugs on the left and the lower ones on the right, the left magneto the others (IM, p. 7-22)
  { const end = (x, s, u) => { const { p, d, k } = plug(x, s, u), q = add(p, d, 0.0245); return { d, k, g: [bolt(q, d, 0.0104, 0.0085), turn([[0.0072, 0.0085], [0.0072, 0.0125], [0.0045, 0.0125]], q, d, 7)], top: add(q, d, 0.0125) }; };
    const lead = (m, i, x, s, u) => { const e = end(x, s, u), t = add(tower(m, i), TD, 0.0065), k = i % 2, w = add(add(e.top, e.d, 0.0075), [-0.004 * e.k, -0.001 * u, -0.026 * s]), P = u > 0
        ? [t, add(t, TD, 0.011), [-0.445, 0.1525 + 0.0085 * k, (0.045 - 0.01 * k) * m], [-0.355, 0.15 + 0.0075 * k, (0.068 + 0.006 * k) * s], [-0.26, 0.1325 + 0.0085 * k, 0.095 * s], ...(x > -0.15 ? [[(x - 0.32) / 2, 0.1345, 0.1 * s]] : []), [w[0] - 0.03, 0.125, 0.142 * s], [w[0], 0.1125, 0.215 * s], w, e.top]
        : [t, add(t, TD, 0.009), [-0.452, 0.138 - 0.005 * k, (0.108 + 0.004 * k) * m], [-0.443, 0.07, (0.129 + 0.001 * k) * m], [-0.415, 0.004, (0.154 + 0.006 * k) * m], [-0.372, -0.052 - 0.006 * k, (0.1665 + 0.003 * k) * m], [-0.302, -0.092 - 0.01 * k, 0.151 * s], [-0.255, -0.117 - 0.002 * k, (0.138 + 0.01 * k) * s], ...(x > -0.15 ? [[x - 0.09, -0.121, (0.132 + 0.01 * k) * s]] : []), [w[0] + 0.004 * e.k, -0.124, 0.2 * s], [w[0], w[1], w[2] + 0.004 * s], e.top];
      return [e.g, pipe(P, 0.0046, 14, 5, false, [0, 0.3, 1])]; };
    const near = CYL.filter(([, s]) => s > 0), far = CYL.filter(([, s]) => s < 0);
    R("ignition_harness", [near.map(([x, s], i) => lead(1, i, x, s, -1)), far.map(([x, s], i) => lead(1, 2 + i, x, s, 1)), far.map(([x, s], i) => lead(-1, i, x, s, -1)), near.map(([x, s], i) => lead(-1, 2 + i, x, s, 1))]); }

  // ===== the starter: the motor with its end cap, the two through bolts and the terminal, and ahead of it the drive housing, open towards the ring gear, with the foot that bolts it to the engine
  { const y = -0.135, z = 0.082, c = [0, y, z], up = Math.atan2(-y, -z), O = (r, g) => [y + r * Math.sin(g), z + r * Math.cos(g)], ear = [75, -75].map((g) => O(0.0405, up + rad(g)));   // up: the angle from the starter's axis to the crankshaft
    const shell = solid(outward(ringSoup(steps(rad(64), 2 * Math.PI - rad(64), 9).map((g) => [[0.351, 0.0345], [0.408, 0.0335], [0.408, 0.0292], [0.351, 0.0292]].map(([x, r]) => [x, ...O(r, up + g)])))), 35);
    R("starter_motor", [at(lathe([[0, 0.251], [0.013, 0.251], [0.013, 0.256], [0.036, 0.257], [0.0405, 0.261], [0.0405, 0.274], [0.0425, 0.275], [0.0425, 0.328], [0.0405, 0.329], [0.0405, 0.333], [0.0445, 0.334], [0.0445, 0.341], [0.036, 0.352], [0, 0.352]], 18), ...c), shell, at(lathe([[0, 0.4035], [0.0335, 0.4035], [0.0335, 0.411], [0.017, 0.4155], [0, 0.4155]], 16), ...c),
      [0, 180].map((g) => { const [a, b] = O(0.0335, up + rad(90 + g)); return bolt([0.2575, a, b], [-1, 0, 0], 0.0042, 0.0045); }), turn([[0.0105, -0.004], [0.0105, 0.006], [0.0045, 0.006], [0.0045, 0.019], [0, 0.019]], [0.296, y - 0.0415, z + 0.006], [0, -1, 0], 10), bolt([0.296, y - 0.0505, z + 0.006], [0, -1, 0], 0.0078, 0.0045),
      slab(X, hull([[...ear[0], 0.011], [...ear[1], 0.011], [y, z, 0.036]], 16), 0.333, 0.3405), ear.map((p) => [bolt([0.3405, ...p], [1, 0, 0], 0.0058, 0.005), turn([[0.0105, 0.285], [0.0095, 0.333]], [0, ...p], [1, 0, 0], 8)])]); }

  // ===== electrical
  // the alternator at the front, on the left: two cast end bells with their air slots round the wound ring, the pulley, the arm that sets the belt's tension, the hinge below; its V belt also runs in the groove of the wheel that carries
  // the starter's ring gear on the crankshaft (site/v2/viewer/parts/engine.js draws that wheel: the groove is GR out from the crankshaft, in the plane BPX)
  { const A = [0, -0.092, -0.121], BPX = 0.38, GR = 0.0675, PR = 0.0315, r = 0.052, C = [[0, 0, GR], [A[1], A[2], PR]], lug = [-0.134, -0.09];
    const slots = (x, q) => Array.from({ length: 10 }, (_, i) => { const g = (i / 10) * 2 * Math.PI; return at(box(0.0045, 0.011, 0.0055), x + q * 0.0005, A[1] + 0.037 * Math.cos(g), A[2] + 0.037 * Math.sin(g), g); });
    R("alternator_belt", [at(lathe([[0, 0.297], [0.018, 0.297], [0.02, 0.301], [0.041, 0.302], [r, 0.31], [r, 0.318], [0.0492, 0.3185], [0.0492, 0.3345], [r, 0.335], [r, 0.3445], [0.041, 0.355], [0, 0.355]], 20), ...A), slots(0.355, 1),
      at(lathe([[0, -0.0085], [PR + 0.002, -0.0065], [PR - 0.008, 0], [PR + 0.002, 0.0062], [0.012, 0.0062], [0.012, 0.003], [0, 0.003]], 20), BPX, A[1], A[2]), at(lathe([[0.0125, 0.353], [0.0125, 0.3725]], 12), ...A), at(lathe([[0, 0.382], [0.0095, 0.382], [0.0095, 0.3895], [0, 0.3895]], 6), ...A),
      band(onX, C, [[-0.0048, BPX - 0.0029], [0.0022, BPX - 0.0055], [0.0022, BPX + 0.0055], [-0.0048, BPX + 0.0029]], 30),
      slab(X, hull([[A[1] + 0.054, A[2] + 0.008, 0.009], [A[1] + 0.03, A[2] + 0.004, 0.012]], 10), 0.3355, 0.3425), slab(X, hull([[...lug, 0.0105], [A[1] - 0.024, A[2] + 0.017, 0.015]], 12), 0.31, 0.3425), bolt([0.3425, ...lug], [1, 0, 0], 0.0062, 0.005), turn([[0.0105, 0.284], [0.0105, 0.31]], [0, ...lug], [1, 0, 0], 10),
      slab(X, hull([[A[1] + 0.054, A[2] + 0.008, 0.0085], [0.085, -0.096, 0.0085]], 10), 0.343, 0.347), bolt([0.347, A[1] + 0.054, A[2] + 0.008], [1, 0, 0], 0.0062, 0.005), bolt([0.347, 0.085, -0.096], [1, 0, 0], 0.0062, 0.005), turn([[0.0095, 0.284], [0.0085, 0.343]], [0, 0.085, -0.096], [1, 0, 0], 8)]); }

  // the battery on the left of the firewall: the case with its ribs, the lid with the manifold over the cells and its two vents, the two terminals with their bolted lugs
  { const x0 = FX + 0.001, x1 = -0.302, y0 = -0.09, y1 = 0.02, z0 = -0.357, z1 = -0.247, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, O = (d, y) => [rr(xm, zm, hx - d, hz - d, 0.007), y];
    R("battery", [Y([O(0.005, y0), O(0.003, y1), O(0, y1 + 0.001), O(0, y1 + 0.014), O(0.003, y1 + 0.017)]), steps(-0.6, 0.6, 4).flatMap((k) => both((s) => at(box(0.005, y1 - y0 - 0.004, 0.005), xm + k * hx, (y0 + y1) / 2, zm + s * (hz - 0.0025)))), steps(-0.5, 0.5, 2).map((k) => at(box(0.005, y1 - y0 - 0.004, 0.005), x1 - 0.0025, (y0 + y1) / 2, zm + k * hz)),
      Y([[rr(xm - 0.008, zm, hx - 0.04, 0.0215, 0.006), y1 + 0.016], [rr(xm - 0.008, zm, hx - 0.04, 0.0215, 0.006), y1 + 0.026], [rr(xm - 0.008, zm, hx - 0.046, 0.0165, 0.005), y1 + 0.029]]), both((s) => turn([[0.0042, 0], [0.0042, 0.012], [0.0028, 0.012]], [xm - 0.008 + s * 0.02, y1 + 0.022, zm + 0.02], [0, 0, 1], 8)),
      both((s) => { const p = [x1 - 0.021, y1 + 0.016, zm + s * 0.034]; return [turn([[0.0095, 0], [0.0095, 0.005], [0.0062, 0.005], [0.0062, 0.013], [0, 0.013]], p, [0, 1, 0], 10), at(box(0.026, 0.0035, 0.014), p[0] + 0.004, p[1] + 0.0068, p[2]), bolt(add(p, [0, 0.0085, 0]), [0, 1, 0], 0.0072, 0.0045), bar([p[0] + 0.014, p[1] + 0.007, p[2]], [p[0] + 0.027, p[1] + 0.005, p[2]], 0.0052)]; })]); }

  // the alternator control unit, inside the power distribution module (section 7, p. 7-32): a small closed box on two feet, its cover's screws, and the round connector of its wires below
  { const x0 = FX + 0.003, x1 = -0.443, y0 = -0.258, y1 = -0.194, z0 = -0.3455, z1 = -0.2585, zm = (z0 + z1) / 2, ym = (y0 + y1) / 2;
    R("alternator_control_unit", [X([[rr(ym, zm, 0.032, 0.0435, 0.005), x0 + 0.001], [rr(ym, zm, 0.032, 0.0435, 0.005), x1 - 0.004], [rr(ym, zm, 0.0335, 0.045, 0.005), x1 - 0.0038], [rr(ym, zm, 0.0335, 0.045, 0.005), x1 - 0.001], [rr(ym, zm, 0.0315, 0.043, 0.004), x1]]), [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => bolt([x1, ym + 0.0265 * a, zm + 0.038 * b], [1, 0, 0], 0.003, 0.0022)),
      both((s) => [at(box(0.003, 0.03, 0.016), x0 + 0.0015, ym, zm + s * 0.0505), bolt([x0 + 0.003, ym, zm + s * 0.053], [1, 0, 0], 0.0042, 0.004)]), turn([[0.013, 0], [0.013, 0.003], [0.0105, 0.003], [0.0105, 0.008], [0.0122, 0.008], [0.0122, 0.018], [0.008, 0.021], [0.0048, 0.021], [0.0048, 0.03]], [-0.468, y0 + 0.0005, zm - 0.012], [0, -1, 0], 12), at(box(0.0008, 0.024, 0.036), x1 + 0.0004, ym, zm)]); }

  // the power distribution module on the left forward side of the firewall, under the battery (section 7, p. 7-32): a sheet box flanged to the firewall, a cover with its screws, on the cover's step the three big studs for the heavy cables under their nuts, a block of fuses, two connectors below
  { const ym = -0.26, zm = -0.302, x1 = -0.424, S = (h, k, x, r = 0.006) => [rr(ym, zm, h, k, r), x], st = [-0.05, 0, 0.05];
    R("power_distribution_jbox", [slab(X, rr(ym, zm, 0.084, 0.084, 0.008), FX, FX + 0.003), X([S(0.076, 0.076, FX + 0.003), S(0.076, 0.076, x1 - 0.006), S(0.079, 0.079, x1 - 0.0058), S(0.079, 0.079, x1 - 0.001), S(0.0765, 0.0765, x1)]), [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [bolt([x1, ym + 0.07 * a, zm + 0.07 * b], [1, 0, 0], 0.0038, 0.003), bolt([FX + 0.003, ym + 0.0798 * a, zm + 0.0798 * b * 0.6], [1, 0, 0], 0.0036, 0.0035)]),
      slab(X, rr(ym - 0.03, zm, 0.019, 0.0665, 0.005), x1, x1 + 0.005), st.map((k) => [turn([[0.0098, 0], [0.0098, 0.0035], [0.0042, 0.0035], [0.0042, 0.0165], [0, 0.0165]], [x1 + 0.005, ym - 0.03, zm + k], [1, 0, 0], 10), bolt([x1 + 0.0085, ym - 0.03, zm + k], [1, 0, 0], 0.0082, 0.0055)]),
      slab(X, rr(ym + 0.034, zm - 0.018, 0.0175, 0.042, 0.004), x1, x1 + 0.006), steps(-0.03, 0.03, 4).map((k) => at(box(0.0055, 0.022, 0.0075), x1 + 0.0085, ym + 0.034, zm - 0.018 + k)), [-0.034, 0.034].map((k) => turn([[0.0135, 0], [0.0135, 0.004], [0.0112, 0.004], [0.0112, 0.0085], [0.013, 0.0085], [0.013, 0.02], [0.0062, 0.0225], [0.0062, 0.03]], [-0.455, ym - 0.0755, zm + k], [0, -1, 0], 12))]); }
}
