// The small parts of the engine's core (docs/PARTS-3D-HOWTO.md): crankcase, crankshaft, camshaft, cylinders, pistons, rods, valves, accessory housing. Each shape is written from the middle of the engine
// (metres, +X forward, +Y up, +Z right; the crankshaft lies on the x axis, the camshaft above it) and A() puts it at its place on the drawn aircraft; K is the kit of site/v2/viewer/model.js (addDetails).
// Where the shapes come from: the FAA powerplant handbook, chapter 1 (an opposed engine taken apart, Figure 1-6; the four-throw crankshaft, Figure 1-7; the plain rod, Figure 1-11; the piston, Figures 1-13 and 1-14) and the
// engine text of the information manual's Section 7. A thickness, a number of teeth, fins or bolts and a bolt circle below is a choice of the picture, not a dimension of the engine.
// ---- the engine in numbers, kept together, here and for valvetrain.js: what turns, slides or hangs on something else is worked out from these
export const CORE = {
  R: 0.035, THROW: [1, -1, -1, 1],                  // the crank's throw; which way each cylinder's crankpin points, up or down (PP Figure 1-7: the outer two together, the inner two opposite)
  BORE: 0.0655, HEAD: [0.282, 0.382], PAD: 0.118,   // the cylinders' bore; the cylinder head along the cylinder; the crankcase's machined pads
  CAMY: 0.1, VX: 0.03, VY: 0.027,                   // the camshaft's height; the valves stand VX before and behind their cylinder's middle, VY above it (behind: intake, on the injector's side; before: exhaust)
  GX: [-0.385, -0.357],                             // the plane of the timing gears, inside the accessory housing
  ROOF: 0.2935, BOX: { hx: 0.053, y0: -0.004, y1: 0.09, z: 0.424, floor: 0.372 }, GAP: 0.0014,   // the roof of the combustion chamber; the rocker box (half its width, its bottom, top and rim, the floor the springs stand on); the gasket under its cover
  ONE: 2,                                           // the cylinder that valvetrain.js takes apart: the front one on the right
  SPIN: -1, SPRING: [0.3745, 0.4062],               // the camshaft's gear is driven by the crankshaft's gear itself (PP p. 1-20), so it turns the other way; a valve's spring, from the floor of the box to its retainer
  LOBE: { base: 0.0148, rise: 0.0122, w: 0.0075 }, FIRE: [90, 450, 270, 630], PEAK: { e: 250, i: 470 },   // a cam lobe; crank degrees from the drawing to each cylinder's firing top centre, and from there to the middle of its exhaust and of its intake opening
  // a pushrod runs from its lifter's socket, S = [y, z], out over the fins to the ball under the rocker, B; TUBE: the outside of the tube round it
  PUSH: { S: [0.1, 0.0745], B: [0.0772, 0.414] }, TUBE: 0.0062,
  // a valve: the head and the top end of the stem, [r, z] along it, shut. The intake's head is the bigger, the exhaust's stem the thicker
  VALVE: { i: { r: 0.0235, s: 0.0042, tip: 0.4225 }, e: { r: 0.0205, s: 0.005, tip: 0.4205 } },   // the exhaust valve is shorter by what the cap on its tip is thick (valve_rotator_cap in valvetrain.js), so both rockers stand alike
};
export const lobeR = (a) => CORE.LOBE.base + CORE.LOBE.rise * Math.max(0, Math.cos(a)) ** 3;   // a from the lobe's nose
const LIFT = Array.from({ length: 181 }, (_, d) => { let m = 0; for (let t = 0; t <= 90; t++) m = Math.max(m, lobeR((t * Math.PI) / 180) * Math.cos(((t - d) * Math.PI) / 180)); return Math.max(0, m - CORE.LOBE.base); });
// how far the lobe of cylinder i's valve k ("i" or "e") pushes its flat-footed lifter out when the camshaft has turned by a from the drawing
export const lift = (i, k, a) => { const d = Math.abs(((((CORE.FIRE[i] + CORE.PEAK[k]) / 2 - (CORE.SPIN * a * 180) / Math.PI) % 360) + 540) % 360 - 180), j = Math.min(179, Math.floor(d)); return LIFT[j] + (LIFT[j + 1] - LIFT[j]) * (d - j); };
// the rocker between the two: P its shaft, A the middle of the round pad that rests on the valve's stem (in the shaft's own frame), H the ball end's place. How far the valve is pushed in, and how far the rocker is tilted, for a lift h
export const ROCK = { P: [0.0516, 0.4155], PADR: 0.0075 };
export const rock = (h) => { const [py, pz] = ROCK.P, { S, B } = CORE.PUSH, L = Math.hypot(B[0] - S[0], B[1] - S[1]), by = B[0] - py, bz = B[1] - pz; let q = h / by; const f = (g) => Math.hypot(py + by * Math.cos(g) - bz * Math.sin(g) - S[0], pz + bz * Math.cos(g) + by * Math.sin(g) - S[1] - h) - L;
  for (let n = 0; n < 4; n++) q -= (f(q) * 1e-4) / (f(q + 1e-4) - f(q)); const ay = CORE.VY - py, az = CORE.VALVE.i.tip + ROCK.PADR - pz; return { q, v: az * Math.cos(q) + ay * Math.sin(q) - az, y: py + by * Math.cos(q) - bz * Math.sin(q), z: pz + bz * Math.cos(q) + by * Math.sin(q) }; };
// where a moving shape of cylinder ONE's valve gear stands when the camshaft has turned by a: turned by q about the engine's length, then moved by y and z; s: how far it is squeezed along the cylinder (a spring). valvetrain.js and the app's engine lab (186p) both ask here
export const pose = (id, k, a) => { const h = lift(CORE.ONE, k, a), r = rock(h), about = (q, y, z, dz) => ({ q, y: y - y * Math.cos(q) + z * Math.sin(q), z: z + dz - y * Math.sin(q) - z * Math.cos(q), s: 1 }), [SY, SZ] = CORE.PUSH.S, [BY, BZ] = CORE.PUSH.B, [Z0, Z1] = CORE.SPRING;
  if (id === "hydraulic_lifter") return { q: 0, y: 0, z: h, s: 1 };
  if (id === "pushrod") return about(Math.atan2(r.z - SZ - h, r.y - SY) - Math.atan2(BZ - SZ, BY - SY), SY, SZ, h);
  if (id === "rocker_arm") return about(r.q, ROCK.P[0], ROCK.P[1], 0);
  if (id === "valve_spring") { const s = 1 + r.v / (Z1 - Z0); return { q: 0, y: 0, z: Z0 * (1 - s), s }; }   // squeezed between the floor of the box and the retainer
  return { q: 0, y: 0, z: r.v, s: 1 }; };
// what the crankshaft's gear turns through its gears: an idler on each side (17 teeth on the crankshaft's 18), and behind the left one the gear of its magneto with all that turns on the same axis: 18 teeth again, for a two-pole magnet gives two sparks a turn and four cylinders want two sparks for one
// turn of the crankshaft, so it turns as fast as that; and in the magneto the distributor's gear at half that speed, as on every four-stroke engine (PP p. 4-6). The numbers of teeth are the drawing's; the idler stands where it meets both gears. y, z: its middle; r: its turn for one of the crankshaft. geared() makes a drawn part turn so
const MAG = { y: 0.098, z: -0.079, r: 1 };
export const GEARS = { idler_gear: { y: 0.04, z: 0.0507, r: -18 / 17 }, magneto_drive_gear: MAG, impulse_coupling: MAG, magneto_rotor: MAG, distributor_gear: { y: MAG.y + 0.018, z: MAG.z, r: -MAG.r / 2 } };
export const geared = (THREE, crank, g, { y, z, r }) => { const o = g.getWorldPosition(new THREE.Vector3()).sub(crank.getWorldPosition(new THREE.Vector3())), Y = y - o.y, Z = z - o.z;
  g.children.filter((c) => c.isMesh).forEach((me) => { me.updateMatrix = function () { const q = crank.rotation.x * r, c = Math.cos(q), s = Math.sin(q); this.matrix.makeRotationX(q).setPosition(0, Y - Y * c + Z * s, Z - Y * s - Z * c); this.matrixWorldNeedsUpdate = true; }; }); };

export function engine(K) {
  const { THREE, M, EX, EY, CYL, HP, rad, lerp, at, box, cyl, lathe, merge, solid, ringSoup, outward, detail, pair, redraw, parts, find, twins } = K;
  const A = (g) => at(g, EX, EY, 0), TAU = Math.PI * 2, sq = Math.hypot;

  const { R, THROW, BORE, HEAD, PAD, CAMY, VX, VY, GX, ROOF, BOX, GAP, ONE, LOBE, FIRE, PEAK, PUSH, TUBE, VALVE } = CORE, ZP = 0.185, LR = sq(ZP, R);   // how far out the piston pins stand with the throws upright (as drawn); the rod from centre to centre
  const JR = 0.0295, PINR = 0.026, N = "engine";    // main journals, crankpins

  // ---- shapes
  const ring = (r, n, a0 = 0, a1 = TAU, y = 0, z = 0) => Array.from({ length: n }, (_, k) => { const a = a0 + ((a1 - a0) * k) / (a1 - a0 === TAU ? n : n - 1); return [y + r * Math.cos(a), z + r * Math.sin(a)]; });
  // a flat band between two lines of [y, z] points (the same number in each), x0 to x1 thick: a closed ring, or open with two ends
  const band = (o, i, x0, x1, closed) => { const S = o.map((p, k) => [[x0, ...p], [x1, ...p], [x1, ...i[k]], [x0, ...i[k]]]); if (closed) S.push(S[0]); return solid(outward(ringSoup(S, !closed, !closed)), 35); };
  const slab = (o, x0, x1) => solid(outward(ringSoup([x0, x1].map((x) => o.map((p) => [x, ...p])))), 35);   // a flat plate of one outline
  const pipe = (x0, x1, r1, r0, n) => band(ring(r1, n), ring(r0, n), x0, x1, true);
  const inside = (g) => { for (const [k, s] of [["position", 1], ["normal", -1]]) { const a = g.attributes[k].array; for (let o = 0; o < a.length; o += 9) for (let j = 0; j < 9; j++) { if (j < 3) a[o + j] *= s; else if (j < 6) { const t = a[o + j]; a[o + j] = a[o + j + 3] * s; a[o + j + 3] = t * s; } } } return g; };   // the same skin seen from its other side
  const alongX = (r, h, n, x, y, z) => at(cyl(r, r, h, n), x, y, z, 0, 0, HP), alongZ = (r, h, n, x, y, z) => at(cyl(r, r, h, n), x, y, z, HP, 0, 0);
  const square = (h, n, e, z, x, y = 0, hy = h) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * TAU, c = Math.cos(a), s = Math.sin(a); return [x + Math.sign(c) * Math.abs(c) ** (2 / e) * h, y + Math.sign(s) * Math.abs(s) ** (2 / e) * hy, z]; });   // a rounded square across a cylinder

  // ===== the crankcase: two halves that meet on the upright plane through the crankshaft, four pads with the cylinders' openings, a web at each main bearing, the nose round the front bearing
  const CX = [-0.31, 0.29];
  { const half = [[0.15, 0.03], [0.138, 0.066], [0.118, 0.1], [0.09, PAD], [-0.09, PAD], [-0.12, 0.106], [-0.15, 0.1]], outl = (d) => { const h = half.map(([y, z]) => [y - Math.sign(y) * (Math.abs(y) > 0.1 ? d : 0), z - d]); return [...h, ...h.slice().reverse().map(([y, z]) => [y, -z])]; };
    const O = outl(0), I = outl(0.007), n = O.length, T = [], q = (a, b, c, e) => T.push(...a, ...b, ...c, ...a, ...c, ...e);
    const wall = (P, out) => { for (let k = 0; k < n; k++) { if (k === 3 || k === n - 5) continue; const a = P[k], b = P[(k + 1) % n], c = [[CX[0], ...a], [CX[0], ...b], [CX[1], ...b], [CX[1], ...a]]; if (out) q(...c); else q(...c.reverse()); } };   // all round but for the two sides, which carry the cylinders
    const side = (s, z, out) => { const F = (x, y) => [x, y, z * s], put = (a, b, c, e) => (out === s > 0 ? q(a, b, c, e) : q(e, c, b, a)), mine = CYL.filter((c) => c[1] === s).map((c) => c[0]).sort((a, b) => a - b), H = 0.085, r = 0.0715, m = 16, c0 = Math.atan2(0.09, H), qd = [0, c0 / 2, c0, (c0 + HP) / 2], TH = [...qd, HP, ...qd.slice(1).reverse().map((v) => Math.PI - v)].flatMap((v) => [v, v + Math.PI]).sort((v, w) => v - w), th = (j) => TH[j % 16];
      let x = CX[0]; for (const c of [...mine, null]) { const e = c === null ? CX[1] : c - H; put(F(x, -0.09), F(e, -0.09), F(e, 0.09), F(x, 0.09)); if (c === null) break; x = c + H;
        for (let k = 0; k < m; k++) { const P = (j, k2) => { const a = th(j), u = Math.cos(a), v = Math.sin(a), g = k2 ? 1 / Math.max(Math.abs(u) / H, Math.abs(v) / 0.09) : r; return F(c + u * g, v * g); }; put(P(k, 0), P(k, 1), P(k + 1, 1), P(k + 1, 0)); }
        if (out) for (let k = 0; k < m; k++) { const P = (j, zz) => { const a = th(j); return [c + r * Math.cos(a), r * Math.sin(a), zz * s]; }; const g = [P(k, z), P(k + 1, z), P(k + 1, z - 0.007), P(k, z - 0.007)]; if (s > 0) q(...g); else q(...g.reverse()); } } };
    wall(O, false); wall(I, true); for (const s of [1, -1]) { side(s, PAD, true); side(s, PAD - 0.007, false); }
    const about = (P, r) => P.map((_, k) => { const a = ((k + 0.5) / P.length) * TAU; return [r * Math.cos(a), r * Math.sin(a)]; });
    const web = (x, w) => band(I, about(I, 0.034), x - w, x + w, true), nose = [[CX[1], O], [0.302, O.map(([y, z]) => [y * 0.72, z * 0.72])], [0.33, about(O, 0.055)], [0.365, about(O, 0.052)], [0.365, about(O, 0.0465)], [0.349, about(O, 0.0465)], [0.349, about(O, 0.034)]];
    const lug = (y, s) => at(cyl(0.013, 0.018, 0.034, 8), -0.297, y, 0.113 * s, HP * s * 0.9, 0, 0);
    redraw("crankcase", A(merge([solid(T, 35), solid(outward(ringSoup(nose.map(([x, P]) => P.map((p) => [x, ...p])), false, false)), 35), web(0, 0.012), web(-0.27, 0.012),
      at(box(0.57, 0.014, 0.018), -0.012, 0.155, 0), ...[-0.25, -0.12, 0.1, 0.23].map((x) => alongZ(0.0055, 0.036, 6, x, 0.154, 0)), ...[1, -1].flatMap((s) => [lug(0.112, s), lug(-0.108, s), at(box(0.57, 0.012, 0.012), -0.012, -0.143, 0.105 * s), ...(s > 0 ? [-0.065, 0.2, 0.245] : [-0.245, -0.2, 0.065]).map((x) => at(box(0.009, 0.17, 0.011), x, -0.005, PAD * s))])]))); }

  // ===== the crankshaft: the front journal with the propeller flange, the middle and the rear journal, four crankpins between their cheeks. Turned a half turn about the middle of each pair of throws it is
  // the same shape again, and as long before the middle as behind it: the app's engine lab reads the throws from this mesh
  const XE = 0.405, FL = 0.0545, hull = (y, r) => { const c = ring(JR + 0.004, 7, rad(90), rad(270)), d = ring(r, 7, rad(-90), rad(90), Math.abs(y)); return [...d, ...c].map(([a, b]) => [a * Math.sign(y), b * Math.sign(y)]); };
  const cheek = (y, x0, x1) => slab(hull(y, 0.0295), x0, x1), neck = (r, x0, x1) => lathe([[r + 0.0035, x0], [r, x0 + 0.0035], [r, x1 - 0.0035], [r + 0.0035, x1]], 12, "x", 60), jrn = (x0, x1) => lathe([[JR, x0], [JR, x1]], 14, "x");
  const PINW = 0.0145, fly = (a, y) => { const S = [[-0.0505, 0.0295, 0], [-0.024, 0.041, 0.0135], [0.024, 0.041, -0.0135], [0.0505, 0.0295, 0]]; return solid(outward(ringSoup(S.map(([x, h, o], k) => ring(1, 14).map(([p, t]) => [a + x, (k < 2 ? -y : y) + (o ? Math.sign(o) * y * 0.4 : 0) + p * h, t * 0.0295])))), 35); };
  { const G = []; CYL.forEach(([x], i) => { const s = Math.sign(x) || 1, inner = Math.abs(x) < 0.1, m = inner ? -s : s, c = x + m * PINW, y = THROW[i] * R; G.push(at(neck(PINR, x - PINW, x + PINW), 0, y, 0), cheek(y, c, c + m * 0.0155)); });
    G.push(jrn(-0.0405, 0.0405), fly(0.135, THROW[3] * R), fly(-0.135, THROW[1] * R));
    G.push(jrn(0.2295, 0.3895), lathe([[JR, 0.388], [FL, 0.392], [FL, XE - 0.0025], [0.019, XE - 0.0025], [0.019, 0.396], [0, 0.396]], 18, "x"), ...ring(0.0425, 6).map((p) => at(lathe([[0, 0.3865], [0.0088, 0.3865], [0.0088, XE], [0.0056, XE], [0, XE - 0.006]], 6, "x"), 0, ...p)));   // the flange and, through it, the six bushings the propeller's bolts go into
    G.push(jrn(-0.3385, -0.2295), lathe([[JR, -0.3385], [0.023, -0.3385], [0.023, -0.356], [0.0138, -0.356], [0.0138, -0.387]], 12, "x"), alongX(0.0125, XE - 0.386, 6, -(XE + 0.386) / 2, 0, 0));
    redraw("crankshaft", A(merge(G))); }

  // ===== the camshaft: a lobe for every valve, three plain journals, the flange its gear is bolted to. The lobes stand as they do with the crankshaft as drawn: in each cylinder the exhaust valve opens before the intake,
  // half a turn of the cam (one turn of the crank) after the opposite cylinder. The lab turns the part about its own origin, so the origin is put on the cam's own line (the crankshaft's before: the cam swung round it)
  const cam = parts.get("camshaft"); cam.position.y = CAMY; cam.updateMatrixWorld(true);
  { const lobe = (x, g) => { const n = 12, p = Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, r = lobeR(a); return [r * Math.cos(a + g), r * Math.sin(a + g)]; }); return at(slab(p, x - LOBE.w, x + LOBE.w), 0, CAMY, 0); };
    const dir = (i, k) => rad(CYL[i][1] > 0 ? 90 : 270) - rad((CORE.SPIN * (FIRE[i] + PEAK[k])) / 2);   // the lobe points at its own side of the engine when the crank has turned so far. The two lobes of cylinder ONE are drawn in valvetrain.js
    const jour = (x, w) => at(lathe([[0.011, x - w], [0.0165, x - w], [0.0165, x + w], [0.011, x + w]], 12, "x"), 0, CAMY, 0);
    redraw("camshaft", A(merge([alongX(0.011, 0.645, 10, -0.0275, CAMY, 0), jour(-0.27, 0.016), jour(0, 0.014), jour(0.275, 0.016), at(lathe([[0.011, -0.341], [0.0285, -0.341], [0.0285, -0.35], [0, -0.35]], 16, "x"), 0, CAMY, 0), ...CYL.flatMap(([x], i) => (i === ONE ? [] : [lobe(x - VX, dir(i, "i")), lobe(x + VX, dir(i, "e"))]))]))); }

  // ===== a cylinder: a steel barrel with its fins and the skirt that reaches into the case, the head with deeper fins, the rocker box at the top of its outer end, the two ports underneath.
  // Cylinder ONE is open: its rocker box is hollow, its roof has the two valve openings, and barrel and head are two shapes, which valvetrain.js makes two parts of. The top of the head's fins is cut down where the pushrods' tubes pass
  const tubeY = (z) => PUSH.S[0] + ((PUSH.B[0] - PUSH.S[0]) * (z - PUSH.S[1])) / (PUSH.B[1] - PUSH.S[1]), round = (r, n, x, z) => ring(r, n, Math.PI / n, Math.PI / n + TAU).map(([a, b]) => [x + a, b, z]);
  const cylinder = ([x, s], open) => { const Z = (r, z) => [r, z * s], fins = (z0, z1, k, lo, hi) => Array.from({ length: k }, (_, j) => { const p = (z1 - z0) / k, z = z0 + j * p; return [[lo, z], [hi, z + p * 0.7]]; }).flat(), g = (a) => at(a, x, 0, 0), skin = (L, a, b, c = 35) => solid(outward(ringSoup(L, a, b)), c), TOP = ROOF - 0.001;
    const barrel = [g(inside(lathe([[BORE, open ? TOP : 0.281], [BORE, 0.104], [0.0695, 0.104], [0.0695, 0.119]].map(([r, z]) => Z(r, z)), 14, "z").rotateZ(Math.PI / 14))), g(lathe([[0.0755, 0.127], ...fins(0.13, 0.27, 5, 0.0705, 0.0885), [0.0705, 0.271], ...(open ? [[0.0705, 0.2745], [0.0688, 0.278], [0.0705, 0.2815], [0.0688, 0.285], [0.0705, 0.2885], [0.069, TOP], [BORE, TOP]] : [])].map(([r, z]) => Z(r, z)), 12, "z", 30)),
      skin([[0.069, 2, 0.1178], [0.0835, 5, 0.1178], [0.0835, 5, 0.1275], [0.0695, 2, 0.1275]].map(([h, e, z]) => square(h, 12, e, z * s, x)), false, false)];
    const FIN = fins(HEAD[0] - 0.013, HEAD[1] + 0.0065, 5, 0.0725, 0.0965).map(([h, z]) => square(h, 16, 2.9, z * s, x).map(([a, y, w]) => [a, Math.min(y, Math.abs(a - x) < 0.04 ? tubeY(Math.min(z, 0.362)) - TUBE - 0.0008 : 1), w])), W = open ? 0.0712 : BORE;
    // the roof: flat, with the valves side by side in it; open: a hole for each valve's seat and the beginning of the passage behind it
    const holes = [-VX, VX].map((o, k) => ({ x: x + o, r: VALVE[k ? "e" : "i"].r + 0.0013 })), flat = (z, o, P, ...H) => { const V = (L) => L.map(([a, b]) => new THREE.Vector2(a, b)), all = [P, ...H].flat(); return THREE.ShapeUtils.triangulateShape(V(P), H.map(V)).flatMap((t) => { const q = t.map((i) => [all[i][0], all[i][1], z * s]), up = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); return (up * s * o > 0 ? q : [q[0], q[2], q[1]]).flat(); }); },   // a flat face across the cylinder with holes in it, seen from outboard (o 1) or from the piston (-1)
      roof = () => flat(ROOF, -1, round(W, 16, x, 0), ...holes.map((h) => round(h.r, 8, h.x, 0).map(([a, b]) => [a, b + VY])));
    const bowl = (h) => { const P = round(h.r, 8, h.x, ROOF * s).map(([a, b, z]) => [a, b + VY, z]), tip = [h.x, VY, (ROOF + 0.03) * s]; return solid(P.flatMap((p, i) => { const q = P[(i + 1) % 8]; return s > 0 ? [...p, ...tip, ...q] : [...p, ...q, ...tip]; }), 50); };   // seen from the chamber
    const box = (d, z) => [[1, 1, 0], [-1, 1, 1], [-1, -1, 0], [1, -1, 1]].flatMap(([a, b, q]) => { const c = 0.007, P = [[a * (BOX.hx - d), (b > 0 ? BOX.y1 - d : BOX.y0 + d) - b * c], [a * (BOX.hx - d - c), b > 0 ? BOX.y1 - d : BOX.y0 + d]]; return (q ? P.reverse() : P).map(([u, v]) => [x + u, v, z * s]); });
    const port = (z, r, w) => { const oct = (a, b, y) => Array.from({ length: 8 }, (_, k) => { const t = ((k + 0.5) / 8) * TAU, c = Math.cos(t), v = Math.sin(t); return [x + Math.sign(c) * a * (Math.abs(c) > 0.5 ? 1 : 0.62), y, z * s + Math.sign(v) * b * (Math.abs(v) > 0.5 ? 1 : 0.5)]; }), hole = (y) => ring(r - 0.0045, 8, TAU / 16, TAU / 16 + TAU).map(([a, b]) => [x + a, y, z * s + b]);
      return skin([oct(r + 0.002, r, -0.07), oct(w, r * 1.04, -0.104), oct(w, r * 1.04, -0.111), hole(-0.111), hole(-0.08)], false, true); };   // a port: a cast boss under the head that ends in a flange with the opening in it
    const END = FIN[FIN.length - 1], head = [skin([round(W, 16, x, ROOF * s), ...FIN], !open, !open, 30), skin([box(0, HEAD[1] - 0.02), box(0, BOX.z), ...(open ? [box(0.0028, BOX.z), box(0.0028, BOX.floor)] : [])], true, true), port(0.299, 0.0225, 0.036), port(0.346, 0.021, 0.032), ...(open ? [solid(roof(), 35), solid(flat(END[0][2] * s, 1, END, box(0.0014, 0)), 35), ...holes.map(bowl)] : [])];
    return { barrel: merge(barrel), head: merge(head) }; };
  // the nuts that hold a cylinder's flange on its pad (ONE's own are drawn in valvetrain.js)
  const nut = (x, y, s) => alongZ(0.0075, 0.008, 6, x, y, 0.1315 * s), NUTS = [[0.05, 0.072], [0.072, 0.05]].flatMap(([a, b]) => [[a, b], [-a, b], [a, -b], [-a, -b]]);
  { const host = redraw("cylinder_assembly", A(merge(CYL.flatMap((c, i) => { if (i === ONE) return []; const q = cylinder(c, false); return [q.barrel, q.head, ...NUTS.map(([a, b]) => nut(c[0] + a, b, c[1]))]; })))), q = cylinder(CYL[ONE], true), into = host.parent.matrixWorld.clone().invert();
    for (const [n, geo] of [["one_barrel", q.barrel], ["one_head", q.head]]) { const me = new THREE.Mesh(A(geo).applyMatrix4(into), host.material); me.name = n; host.parent.add(me); } }

  // the rocker boxes' covers: a flange on the box's gasket, a pressed dome (propulsion.js draws the screw at each corner)
  redraw("rocker_box_cover", A(merge(CYL.map(([x, s], i) => { const cy = (BOX.y0 + BOX.y1) / 2, hy = (BOX.y1 - BOX.y0) / 2, F = BOX.z + GAP, S = [...(i === ONE ? [[F + 0.0225, -15.5], [F + 0.015, -8.6], [F, -5.6]] : []), [F, 3], [F + 0.004, 3], [F + 0.004, -5], [F + 0.017, -7], [F + 0.025, -14]];   // ONE's is hollow: the rockers move in it
    return solid(outward(ringSoup(S.map(([z, d]) => square(BOX.hx + d / 1000, 16, d > 0 ? 7 : 5, z * s, x, cy, hy + d / 1000)))), 50); }))));

  // the valves of the other three cylinders, each as far open as its lobe holds it: the head in the roof of the combustion chamber, the stem up into the rocker box. When the camshaft turns, in the lab, each goes with its own lobe
  { const W = CYL.flatMap(([x, s], i) => (i === ONE ? [] : ["i", "e"].map((k) => ({ i, k, s, x: x + (k === "i" ? -VX : VX) })))), one = ({ k, s, x }) => { const { r, s: q, tip } = VALVE[k]; return at(lathe([[0, 0.2905], [r, 0.2905], [r, 0.2925], [r * 0.8, 0.2972], [r * 0.42, 0.3015], [q, 0.31], [q, tip], [0, tip]].map(([a, z]) => [a, z * s]), 10, "z"), x, VY, 0); };
    const me = redraw("valves", A(merge(W.map(one)))), P = me.geometry.attributes.position, shut = P.array.slice(), n = P.count / W.length; let was = null;
    me.updateMatrix = function () { const a = cam.rotation.x; if (a !== was) { was = a; W.forEach((w, j) => { const d = rock(lift(w.i, w.k, a)).v * w.s; for (let v = j * n; v < (j + 1) * n; v++) P.array[v * 3 + 2] = shut[v * 3 + 2] + d; }); P.needsUpdate = true; } THREE.Object3D.prototype.updateMatrix.call(this); }; me.updateMatrix(); }

  // ===== the pistons and the rods, one mesh a cylinder, drawn with the throws upright: every piston half way
  const at0 = CYL.map(([x, s], i) => { const c = [THROW[i] * R, 0], u = [-c[0] / LR, (s * ZP) / LR]; return new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, u[1], -u[0]), new THREE.Vector3(0, u[0], u[1])).setPosition(x, c[0], c[1]); });
  const onRod = (i, g) => A(g.clone().applyMatrix4(at0[i])), onPin = (i, g) => A(at(g, CYL[i][0], 0, CYL[i][1] * ZP, CYL[i][1] > 0 ? 0 : Math.PI, 0, 0));   // a shape given from the crankpin, +Z along the rod to the piston; a shape given from the piston pin, +Z out to the crown
  const PR = 0.0643, SEG = 14, GROOVE = [[0.0425, 0.0021], [0.0335, 0.0021], [0.0225, 0.0032]], CROWN = 0.052, SKIRT = -0.036;
  const piston = lathe([[0, CROWN], [PR - 0.0006, CROWN], ...GROOVE.flatMap(([z, h]) => [[PR, z + h], [0.0585, z], [PR, z - h]]), [PR, SKIRT], [0.0555, 0.0235], [0, 0.028]], SEG, "z", 30).rotateZ(Math.PI / SEG);
  const boss = (d) => lathe([[0.0113, 0.0145 * d], [0.0185, 0.0145 * d], [0.0185, 0.0575 * d]], 8, "x");   // the two bosses in the skirt that carry the piston pin
  const whole = merge([piston, boss(1), boss(-1)]); CYL.forEach((_, i) => redraw("piston_rings", onPin(i, whole), "piston_" + (i + 1)));
  const mir = (P) => [...P, ...P.slice(0, -1).reverse().map(([y, z]) => [-y, z])], BIG = 0.0292, W = 0.0105, EYE = 0.0136;
  const upper = mir([[0.0425, 0.0002], [0.0425, 0.014], [0.0305, 0.0145], [0.0245, 0.0265], [0.014, 0.0335], [0, 0.0345]]), lower = mir([[0.0425, -0.0002], [0.0425, -0.012], [0.0305, -0.0125], [0.0268, -0.0255], [0.0155, -0.0345], [0, -0.0375]]);
  const arc = (P, r, up) => P.map((_, k) => { const a = (k / (P.length - 1)) * Math.PI; return [r * Math.cos(a), r * Math.sin(a) * up]; });
  const beam = ([w, t, b, z]) => [[w, b], [w, -b], [w - t, -b], [w - t, -0.0024], [t - w, -0.0024], [t - w, -b], [-w, -b], [-w, b], [t - w, b], [t - w, 0.0024], [w - t, 0.0024], [w - t, b]].map(([y, x]) => [x, y, z]);   // the shank: an H across
  const rod = merge([band(upper, arc(upper, BIG, 1), -W, W, false), solid(outward(ringSoup([[0.0215, 0.005, 0.0088, 0.0295], [0.0145, 0.0042, 0.0078, LR - 0.0155]].map(beam), false, false)), 35), at(pipe(-0.0098, 0.0098, 0.0195, EYE, 14), 0, 0, LR)]);
  CYL.forEach((_, i) => redraw("connecting_rod", onRod(i, rod), "rod_" + (i + 1)));

  // In the lab the page turns the crankshaft and writes a simple swing on these eight meshes. Their place is worked out here from the crankshaft's angle instead: each rod's big end stays on its crankpin and its small end on the
  // piston pin, whatever the angle. At rest (angle 0) both are where they are drawn, and what is mounted on them goes along
  const crank = parts.get("crankshaft"), pose = (i, a) => { const s = CYL[i][1], y = THROW[i] * R * Math.cos(a), z = THROW[i] * R * Math.sin(a), p = z + s * Math.sqrt(LR * LR - y * y); return { y, z, p, g: Math.atan2(p - z, -y) }; };
  const ex = new THREE.Vector3(1, 0, 0), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), qt = new THREE.Quaternion();
  CYL.forEach((_, i) => { const r0 = pose(i, 0), set = (me, f) => { me.updateMatrix = function () { f(pose(i, crank.rotation.x)); this.matrix.compose(v, qt, one); this.matrixWorldNeedsUpdate = true; }; };
    set(find("piston_" + (i + 1)), (q) => { v.set(0, 0, q.p - r0.p); qt.identity(); });
    set(find("rod_" + (i + 1)), (q) => { const g = q.g - r0.g; qt.setFromAxisAngle(ex, g); v.set(0, q.y - r0.y * Math.cos(g), q.z - r0.y * Math.sin(g)); }); });

  // ===== the accessory housing on the back of the case: a cast cover arched over the timing gears, its flange and screws, round pads for what is bolted on behind (the magnetos, the filter, the pumps). Its front part is higher and round:
  // the camshaft's gear, twice as big as the crankshaft's, turns in there, and a flat wall closes it above the case's rear end
  { const LOW = [[0.112, 0.094], [0.06, 0.11], [-0.075, 0.11], [-0.108, 0.098], [-0.122, 0.06]], mirror = (H) => [...H, ...H.slice().reverse().map(([y, z]) => [y, -z])], P = mirror([[0.158, 0.012], [0.154, 0.036], [0.139, 0.06], ...LOW]), inset = (H, d) => H.map(([y, z]) => { const cy = 0.015, l = sq(y - cy, z); return [cy + (y - cy) * (1 - d / l), z * (1 - d / l)]; }), k = (d) => inset(P, d);
    const dome = (r, d) => mirror([12, 36, 60].map((g) => [CAMY + (r / Math.cos(rad(12))) * Math.cos(rad(g)), (r / Math.cos(rad(12))) * Math.sin(rad(g))]).concat(inset(LOW, d))), HI = 0.0687, HO = 0.0706, X1 = GX[1] - 0.0073;   // inside and outside of the round part; where it ends behind
    const S = [[-0.3935, k(0.022)], [-0.389, k(0.0175)], [X1, k(0.0165)], [X1, dome(HI, 0.0165)], [-0.31, dome(HI, 0.015)], [-0.31, dome(0.075, 0)], [-0.318, dome(0.075, 0)], [-0.318, dome(HO, 0.009)], [X1 - 0.0012, dome(HO, 0.0106)], [X1 - 0.0026, k(0.011)], [-0.398, k(0.012)], [-0.41, k(0.022)]], pad = (y, z, r, x0, R = r) => { const g = at(lathe([...(x0 ? [[R * 0.72, x0]] : []), [R, x0 ? x0 - 0.02 : -0.4], ...(x0 ? [[R, R > r ? -0.3945 : -0.3995]] : []), ...(R > r ? [[r, -0.3995]] : []), [r, -0.4135], [0, -0.4135]], R > r ? 18 : 12, "x"), 0, y, z), v = g.attributes.position.array, H = k(0.0115), keep = []; const inn = (o) => v[o] > -0.4 && H.every(([a, b], n) => { const [c, e] = H[(n + 1) % H.length]; return (c - a) * (v[o + 2] - b) - (e - b) * (v[o + 1] - a) >= 0; });
      for (let o = 0; o < v.length; o += 9) if (![0, 3, 6].every((q) => inn(o + q))) keep.push(...v.slice(o, o + 9)); return solid(keep, 35); };   // a pad on the cover's back; at a corner it is the end of a boss that grows out of the cover's side, and only that outer side of it is drawn
    const F = dome(0.0728, 0.0055), N1 = F.length - 1, arch = [...F.slice(0, 3).reverse(), ...F.slice(-3).reverse()], under = [[0.122, 0.074], [0.138, 0.052], [0.146, 0.018], [0.146, -0.018], [0.138, -0.052], [0.122, -0.074]];
    redraw("accessory_housing", A(merge([solid(outward(ringSoup(S.map(([x, H]) => H.map((p) => [x, ...p])))), 35), band(arch, under, -0.3135, -0.3102, false), pad(CAMY - 0.002, 0.077, 0.032, -0.352, 0.041), pad(CAMY - 0.002, -0.077, 0.032, -0.352, 0.041), pad(-0.075, 0, 0.034), pad(-0.075, -0.078, 0.026, -0.335), pad(0.02, 0.06, 0.019),
      ...F.filter((_, j) => [0, 2, 3, 5, 7].includes(Math.min(j, N1 - j))).map((p) => alongX(0.0042, 0.006, 6, -0.3205, ...p))]))); }
  // the tachometer drive: a small flanged housing on the back of it, the big union nut and the end of the drive's sheath
  redraw("tach_drive", A(merge([at(lathe([[0, -0.4125], [0.0175, -0.4125], [0.0175, -0.417], [0.0105, -0.418], [0.0105, -0.4265], [0, -0.4265]], 14, "x"), 0, 0.02, 0.06), alongX(0.0125, 0.0115, 6, -0.4322, 0.02, 0.06), at(lathe([[0.0085, -0.4375], [0.0085, -0.444], [0.006, -0.445], [0.006, -0.452], [0, -0.452]], 10, "x"), 0, 0.02, 0.06), ...[1, -1].map((q) => alongX(0.0032, 0.004, 6, -0.4185, 0.02 + q * 0.0138, 0.06))])));

  // the baffle between the two cylinders of each side: a thin sheet that hugs the fins underneath and closes the gap, so the cooling air must go between the fins; the rod and its nut that pull it up
  { const piece = (s) => { const [a, b] = CYL.filter((c) => c[1] === s).map((c) => c[0]).sort((p, q) => p - q), m = (a + b) / 2, e = 2.9;
      const S = [[0.165, 0], [0.271, 0], [0.276, 1], [0.372, 1]].map(([z, head]) => { const L = [-64, -52, -40, -28, -17].map((g) => { const c = Math.cos(rad(g)), v = Math.sin(rad(g)), r = head ? 0.098 / (c ** e + (-v) ** e) ** (1 / e) : 0.0905; return [a + r * c, r * v]; }), line = [...L, [m, -0.012], ...L.slice().reverse().map(([x, y]) => [2 * m - x, y])];
        return [...line.map(([x, y]) => [x, y, z * s]), ...line.slice().reverse().map(([x, y]) => [x, y - 0.0028, z * s])]; }), T = ringSoup(S, false, false);
      for (const [k, q] of [[0, 1], [S.length - 1, 0]]) { const e = S[k], n = e.length / 2; for (let j = 0; j < n - 1; j++) { const c = [e[j], e[j + 1], e[2 * n - 2 - j], e[2 * n - 1 - j]]; if (q) c.reverse(); T.push(...c[0], ...c[1], ...c[2], ...c[0], ...c[2], ...c[3]); } }
      return merge([solid(outward(T), 35), at(cyl(0.0028, 0.0028, 0.1, 6), m, 0.022, 0.27 * s), at(cyl(0.0065, 0.0065, 0.005, 6), m, -0.0185, 0.27 * s), at(box(0.09, 0.004, 0.016), m, 0.071, 0.27 * s)]); };
    redraw("intercylinder_baffle", A(merge([piece(1), piece(-1)]))); }

  // ===================================================== the new parts
  const D = { system: N, internal: true };
  // ---- on the crankshaft and its case
  const halves = (x0, x1, r0, r1, turn, n = 8, which = [0, Math.PI]) => which.map((g) => { const a = rad(1.6), l = ring(r1, n + 1, g + turn + a, g + turn + Math.PI - a), i = ring(r0, n + 1, g + turn + a, g + turn + Math.PI - a); return band(l, i, x0, x1, false); });   // two half shells with a hair's gap between them
  // the right shells are the part's own node, the left ones follow it as in a mirror: taken off, each goes to its own half of the case, not through the shaft
  pair("main_bearing", ["crankshaft", "crankshaft"], (side) => [[A(merge([[0.244, 0.336], [-0.0265, 0.0265], [-0.3, -0.24]].flatMap(([a, b]) => halves(a, b, JR + 0.0007, 0.0334, 0, 8, [side > 0 ? 0 : Math.PI])))), M.metal]], { ...D, explode: [0, 0, 0.3], look: [0.7, 0.55, 1] });
  // teeth: four points each, root root tip tip
  const teeth = (n, r0, r1) => Array.from({ length: n * 4 }, (_, k) => { const q = [-0.2, 0.2, 0.35, 0.65][k % 4] + ((k / 4) | 0), a = (q / n) * TAU, r = k % 4 < 2 ? r0 : r1; return [r * Math.cos(a), r * Math.sin(a)]; });
  // its pitch line stands a third of the way to the camshaft: the cam's gear has twice as many teeth (it turns at half the speed)
  { const o = teeth(18, 0.0302, 0.0362); detail("crankshaft_gear", "crankshaft", [[A(band(o, o.map(([y, z]) => { const l = sq(y, z); return [(y / l) * 0.0142, (z / l) * 0.0142]; }), GX[0] + 0.0005, GX[1], true)), M.metal]], { ...D, explode: [-0.22, 0, 0], look: [-1, 0.45, 0.6] }); }
  detail("crankshaft_oil_seal", "crankshaft", [[A(lathe([[0.0452, 0.3505], [0.0452, 0.3625], [0.0405, 0.3625], [0.038, 0.355], [0.0328, 0.3615], [0.03, 0.3565], [0.0335, 0.3505], [0.0452, 0.3505]], 20, "x")), M.dark]], { ...D, explode: [0.24, 0, 0], look: [1, 0.35, 0.7] });
  // the wheel it sits on also has the groove of the alternator's belt (powerplant.js draws the belt in it)
  { const HB = 0.067, prof = [[0.021, XE + 0.0003], [FL + 0.0015, XE + 0.0003], [FL + 0.0015, 0.373], [HB, 0.373], [HB - 0.009, 0.38], [HB, 0.387], [0.1255, 0.387], [0.1255, 0.4], [HB, 0.398], [HB - 0.008, 0.4125], [0.021, 0.4125], [0.021, XE + 0.0003]], n = 48, tooth = [[0.1225, -0.42], [0.1225, 0.42], [0.1325, 0.17], [0.1325, -0.17]];
    const T = Array.from({ length: n }, (_, k) => { const [a, b] = [0.3882, 0.3988].map((x) => tooth.map(([r, q]) => { const t = ((k + q) / n) * TAU; return [x, r * Math.cos(t), r * Math.sin(t)]; })), quad = (p, q, u, w) => [...p, ...q, ...u, ...p, ...u, ...w]; return [...quad(a[3], a[2], a[1], a[0]), ...quad(b[0], b[1], b[2], b[3]), ...[1, 2, 3].flatMap((j) => { const m = (j + 1) % 4; return quad(a[j], a[m], b[m], b[j]); })]; }).flat();   // a tooth: front, back, tip and two flanks; its foot is in the rim
    detail("starter_ring_gear", "crankshaft", [[A(merge([lathe(prof, 18, "x", 30), solid(T, 20)])), M.metal]], { ...D, explode: [0.36, 0, 0], look: [0.75, 0.4, 0.9] }); }
  // the bolts that go through both halves beside each main bearing; their ends stand out on the pads
  detail("crankcase_through_bolt", "crankcase", [[A(merge([[-0.27, 0.118, 0.13], [0, 0.13, 0.13], [0.27, 0.13, 0.118]].flatMap(([x, zl, zr]) => { const [r, l] = x === 0 ? [zr, zl] : x > 0 ? [0.118, 0.1295] : [0.1295, 0.118]; return [0.075, -0.075].flatMap((y) => [alongZ(0.0052, r + l + 0.022, 8, x, y, (r - l) / 2), alongZ(0.0098, 0.008, 6, x, y, r + 0.004), alongZ(0.0098, 0.008, 6, x, y, -l - 0.004)]); }))), M.metal]], { ...D, explode: [0, 0, 0.42], look: [0.55, 0.75, 1] });

  // ---- one of each for every cylinder, mounted on that cylinder's own rod or piston mesh, so it moves with it in the lab. The part's own node is on the front cylinder of the right side. The viewer moves the other nodes with it as
  // in a mirror (z turned over): for the other cylinder of the same side the node therefore hangs in a holder turned half round
  const G0 = ONE, four = (id, on, mk, o) => { const g = detail(id, on + (G0 + 1), mk(G0), o);
    CYL.forEach(([, s], i) => { if (i === G0) return; let host = find(on + (i + 1)); if (s === CYL[G0][1]) { const h = new THREE.Group(); h.rotation.x = Math.PI; host.add(h); host = h; }
      const t = new THREE.Group(); t.name = id + "_" + (i + 1); t.userData = { ...g.userData, twin: true }; host.add(t); t.updateWorldMatrix(true, false); const inv = t.matrixWorld.clone().invert();
      for (const [geo, mat] of mk(i)) { const me = new THREE.Mesh(geo.applyMatrix4(inv), mat); me.name = t.name + "_mesh"; me.castShadow = false; t.add(me); } t.updateMatrixWorld(true); twins.push([g, t]); }); return g; };
  // the bearings' shells and the seal sit in the case: in the lab the shaft they are mounted on turns inside them, and they stand still
  const back = new THREE.Matrix4(); for (const g of [parts.get("main_bearing"), find("main_bearing_l"), parts.get("crankshaft_oil_seal")]) g.updateMatrix = function () { this.matrix.compose(this.position, this.quaternion, this.scale).premultiply(back.makeRotationX(-crank.rotation.x)); this.matrixWorldNeedsUpdate = true; };

  const perRod = (id, geo, mat, o) => four(id, "rod_", (i) => [[onRod(i, geo), mat]], { ...D, ...o }), perPiston = (id, geo, mat, o) => four(id, "piston_", (i) => [[onPin(i, geo), mat]], { ...D, ...o });
  perRod("rod_cap", band(lower, arc(lower, BIG, -1), -W, W, false), M.metal, { explode: [0, 0, -0.2], look: [0.8, 0.5, -0.7] });   // the rod's own mesh ends at the joint; choosing the rod draws its cap too
  const BY = 0.0366; perRod("rod_bolt", merge([1, -1].flatMap((s) => [alongZ(0.0033, 0.037, 6, 0, BY * s, -0.0005), alongZ(0.0058, 0.0045, 6, 0, BY * s, 0.0163), alongZ(0.0058, 0.0055, 6, 0, BY * s, -0.015)])), M.dark, { explode: [0, 0, 0.24], look: [0.9, 0.5, 0.5] });
  perRod("rod_bearing", merge(halves(-0.0096, 0.0096, PINR + 0.0002, BIG - 0.0001, 0)), M.metal, { explode: [0, 0, -0.26], look: [0.9, 0.45, -0.5] });
  perRod("piston_pin_bushing", at(pipe(-0.0104, 0.0104, EYE - 0.0001, 0.0114, 12), 0, 0, LR), M.metal, { explode: [0.18, 0, 0], look: [1, 0.5, 0.6] });
  perPiston("piston_pin", pipe(-0.052, 0.052, 0.0112, 0.0066, 12), M.metal, { explode: [0.24, 0, 0], look: [0.7, 0.55, 1] });
  perPiston("piston_pin_plug", merge([1, -1].map((s) => lathe([[0, 0.0637], [0.0082, 0.0632], [0.0109, 0.0612], [0.0109, 0.0522], [0.0064, 0.0522], [0.0064, 0.0462], [0, 0.0462]].map(([r, x]) => [r, x * s]), 8, "x"))), M.dark, { explode: [0.32, 0, 0], look: [0.85, 0.4, 1] });
  // a ring is cut: its two ends stand a little apart, so that it can be spread over the piston
  const cut = (sec, z, g) => { const n = SEG, S = Array.from({ length: n + 1 }, (_, k) => { const a = ((g + k + 0.5) / n) * TAU + (k === 0 ? 0.045 : k === n ? -0.045 : 0); return sec.map(([r, h]) => [r * Math.cos(a), r * Math.sin(a), z + h]); }); return solid(outward(ringSoup(S)), 35); };
  perPiston("compression_ring", merge([[GROOVE[0][0], 1], [GROOVE[1][0], 8]].map(([z, g]) => cut([[0.0653, -0.0016], [0.0653, 0.0016], [0.0592, 0]], z, g))), M.metal, { explode: [0, 0, 0.34], look: [0.55, 0.6, 1] });
  perPiston("oil_control_ring", cut([[0.0653, -0.0026], [0.0636, 0], [0.0653, 0.0026], [0.0596, 0.0012], [0.0596, -0.0012]], GROOVE[2][0], 5), M.metal, { explode: [0, 0, 0.26], look: [0.55, 0.6, 1] });
}
