// The small parts of the fuselage (docs/PARTS-3D-HOWTO.md). Each shape is written in the aircraft's own axes (metres, +X forward, +Y up, +Z right) at its place on the
// drawn aircraft; K is the kit of site/v2/viewer/model.js (addDetails).
// The nose: the model draws the engine's cowl as one skin (part cowling_baffling), so each of its two halves is made here as a sheet just under that skin, with an edge frame
// that lies on it and ribs inside: in its place only the frame shows, and what comes off (or stands alone) is a whole half. How wide a frame or a strip is drawn is a choice of the picture, not a dimension of the aircraft.
import TV from "../../../../data/c172s-training-values.json";

const D = Object.fromEntries(TV.values.map((v) => [v.id, v.value]));
const d = (id) => { if (!(id in D)) throw new Error("c172 fuselage parts: no training value " + id); return D[id]; };   // the viewer gets only the rows named here (viewerValues in tools/legacy/c172_gen.mjs)

export function fuselage(K) {
  const { THREE, V, M, detail, pair, adopt, both, find, sectionAt, solid, solids, outward, ringSoup, merge, sweep, lathe, cyl, box, at, lerp, clamp, steps, mx, HUB, FW, WS1, EX, HP, ZR, DOOR, SILL, RSW, RWX, skinP, skinN, onBody, wingPt } = K;
  const STEP = 1.5 * d("cowl.fastener_pitch");   // a little wider than the row painted on the skin (detail.js), so that each fastener is a piece of its own to look at
  const boxOf = (n) => new THREE.Box3().setFromObject(find(n)), CF = mx(0) - boxOf("cowling_baffling_mesh").max.x, FX = CF + 0.066;   // the cowl's front face; the joint behind its nose cap

  // ---- the body's skin as a surface: a point at data X and section angle a (0 the right side, a quarter turn the crown, half a turn the left side), and its outward normal
  const pt0 = (X, a) => { const s = sectionAt(X), c = Math.cos(a), n = Math.sin(a), e = n >= 0 ? s.et : s.eb; return [s.x, s.wy + Math.sign(n) * Math.abs(n) ** (2 / e) * (n >= 0 ? s.top - s.wy : s.wy - s.bot), Math.sign(c) * Math.abs(c) ** (2 / e) * s.hw]; };
  // on the cowl the skin is drawn straight between a few stations: the same stations here, so that what lies on it follows it
  const SX = [...new Set(["cowling_baffling_mesh", "cowl_belly"].flatMap((n) => { const P = find(n).geometry.attributes.position; return Array.from({ length: P.count }, (_, i) => Math.round((mx(0) - P.getX(i)) * 1e4) / 1e4); }))].sort((p, q) => p - q);
  const pt = (X, a) => { const i = SX.findIndex((x) => x >= X); if (i < 1) return pt0(X, a); const k = (X - SX[i - 1]) / (SX[i] - SX[i - 1]), p = pt0(SX[i - 1], a), q = pt0(SX[i], a); return p.map((v, j) => lerp(v, q[j], k)); };
  const sub = (p, q) => V(p[0] - q[0], p[1] - q[1], p[2] - q[2]), off = (p, n, d) => [p[0] + n.x * d, p[1] + n.y * d, p[2] + n.z * d];
  const nor = (X, a, e0 = 0.012, e1 = 0.012) => { const s = sectionAt(X), p = pt(X, a), n = new THREE.Vector3().crossVectors(sub(pt(X + e1, a), pt(X - e0, a)), sub(pt(X, a + 0.03), pt(X, a - 0.03))).normalize(); if (n.y * (p[1] - s.wy) + n.z * p[2] < 0) n.negate(); return n; };
  // one half of the cowl measured from its right joint line to its left one: arc(up)(X, d) = the angle at d metres along the skin; L(X) = the whole way round
  const joint = (X) => { const s = sectionAt(X); return Math.asin((0.02 / (s.top - s.wy)) ** (s.et / 2)); };   // the joint of the two halves, drawn by the model 2 cm above the widest line
  const memo = new Map(), way = (X, up) => { const k = X.toFixed(5) + up; if (memo.has(k)) return memo.get(k); const a0 = joint(X), a1 = up ? Math.PI - a0 : -Math.PI - a0, T = [[0, a0]]; let p = pt(X, a0), l = 0;
    for (let i = 1; i <= 240; i++) { const a = lerp(a0, a1, i / 240), q = pt(X, a); l += Math.hypot(q[1] - p[1], q[2] - p[2]); T.push([l, a]); p = q; } memo.set(k, T); return T; };
  const L = (X, up) => way(X, up)[240][0], ang = (X, up, d) => { const T = way(X, up); let i = 1; while (i < 240 && T[i][0] < d) i++; return lerp(T[i - 1][1], T[i][1], clamp((d - T[i - 1][0]) / (T[i][0] - T[i - 1][0] || 1), 0, 1)); };

  // ---- a plate on that surface: cells of a grid (stations X, ways round) that keep(i, j) wants, from t0 to t1 metres off the skin (negative: under it; t1 may change along X)
  const quad = (T, a, b, c, d) => T.push(...a, ...b, ...c, ...a, ...c, ...d);
  function plate(Xs, n, angle, keep, t0, t1) { const O = [], I = [], T = [], has = (i, j) => i >= 0 && j >= 0 && i < Xs.length - 1 && j < n && keep(i, j);
    for (const X of Xs) { const o = [], q = []; for (let j = 0; j <= n; j++) { const a = angle(X, j), p = pt(X, a), m = nor(X, a); o.push(off(p, m, typeof t1 === "function" ? t1(X) : t1)); q.push(off(p, m, t0)); } O.push(o); I.push(q); }
    for (let i = 0; i < Xs.length - 1; i++) for (let j = 0; j < n; j++) { if (!has(i, j)) continue; const C = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], N = [[i, j - 1], [i + 1, j], [i, j + 1], [i - 1, j]], o = C.map(([k, m]) => O[k][m]), q = C.map(([k, m]) => I[k][m]);
      quad(T, ...o); quad(T, q[3], q[2], q[1], q[0]); for (let k = 0; k < 4; k++) if (!has(...N[k])) { const m = (k + 1) % 4; quad(T, o[m], o[k], q[k], q[m]); } }
    return solid(outward(T), 30); }

  // ===== the two halves: an edge frame on the skin (along the joint, behind the nose cap, in front of the firewall), the sheet just under the skin, and ribs inside it
  const GJ = 0.002, WJ = 0.046, WA = 0.052, WN = 0.026, OZ = 0.21, OX = FW - 0.12;   // the frame's widths: at the joint, at the rear, behind the nose cap; the outlet's half width and front edge (just behind the nose strut)
  const cowlX = [FX, FX + WN, ...SX.filter((x) => x > FX + WN + 0.02 && x < FW - WA - 0.02), FW - WA, FW - 0.004];
  const rows = (n) => (up) => (X, j) => ang(X, up, j === 0 ? GJ : j === n ? L(X, up) - GJ : lerp(WJ, L(X, up) - WJ, (j - 1) / (n - 2)));
  const last = cowlX.length - 2, U = 24, edge = (n, i, j) => i === 0 || i === last || j === 0 || j === n - 1, ribX = [0.36, 0.68].map((k) => lerp(FX, FW, k));
  const ribs = (up, n) => ribX.map((X) => plate([X - 0.012, X + 0.012], n, rows(n)(up), () => true, -0.026, -0.015));
  const sheet = (Xs, n, angle, keep) => plate(Xs, n, angle, keep, -0.015, -0.009), some = cowlX.filter((_, i) => i < 1 || i > last || i % 2 === 0);   // the half's own skin, on every second station
  detail("cowl_upper", "cowling_baffling", [[merge([plate(cowlX, U, rows(U)(true), (i, j) => edge(U, i, j), -0.01, 0.005), sheet(some, 16, rows(16)(true), () => true), ...ribs(true, 12)]), M.plate]], { system: "structure", explode: [0, 0.45, 0], look: [0.75, 0.75, 1] });
  // the lower half leaves the outlet open at its rear edge
  const W = 0.03, lowX = [FX, FX + WN, ...SX.filter((x) => x > FX + WN + 0.02 && x < OX - W - 0.02), OX - W, OX, FW - WA, FW - 0.004], lowW = (X, j) => { const l = L(X, false), m = l / 2, D = [GJ, WJ, ...steps(WJ, m - OZ - W, 9).slice(1), m - OZ, m - OZ / 3, m + OZ / 3, m + OZ, m + OZ + W, ...steps(m + OZ + W, l - WJ, 9).slice(1), l - GJ]; return ang(X, false, D[j]); };
  const J = 25, inO = (j) => j >= 11 && j <= 13, iO = lowX.indexOf(OX), lowKeep = (i, j) => (i >= iO && inO(j) ? false : i === 0 || j === 0 || j === J - 1 || i === lowX.length - 2 || (i === iO - 1 && j >= 10 && j <= 14) || (i >= iO && (j === 10 || j === 14)));
  const lowS = [...lowX.slice(0, iO - 1), OX, FW - 0.004], lowA = (X, j) => { const l = L(X, false), m = l / 2; return ang(X, false, j < 6 ? lerp(GJ, m - OZ, j / 5) : j === 6 ? m : lerp(m + OZ, l - GJ, (j - 7) / 5)); };
  detail("cowl_lower", "cowling_baffling", [[merge([plate(lowX, J, lowW, lowKeep, -0.01, 0.005), sheet(lowS, 12, lowA, (i, j) => i < lowS.length - 2 || j < 5 || j > 6), ...ribs(false, 12)]), M.plate]], { system: "structure", explode: [0.1, -0.4, 0], look: [0.7, -0.55, 1] });

  // ===== the outlet for the cooling air: the opening at the bottom rear edge; its front edge is turned down, so the mouth looks to the rear, and its sides run out to the skin
  const oz = (X, d) => ang(X, false, L(X, false) / 2 + d), oX = [OX, ...steps(OX, FW - 0.004, 3).slice(1)], oJ = [-1, -0.94, -0.5, 0, 0.5, 0.94, 1];
  const lipX = [OX - 0.022, OX, OX + 0.005, FW - 0.004], lip = plate(lipX, 6, (X, j) => oz(X, oJ[j] * OZ), (i, j) => i < 2 || j === 0 || j === 5, -0.03, (X) => (X < OX ? 0.006 : lerp(0.026, 0.007, clamp((X - OX - 0.005) / (FW - OX - 0.005), 0, 1))));
  detail("cooling_air_outlet", "cowling_baffling", [[plate(oX, 6, (X, j) => oz(X, oJ[j] * OZ), () => true, -0.03, 0.002), M.dark], [lip, M.metal]], { system: "induction", explode: [-0.3, -0.22, 0], look: [-0.45, -0.7, -0.8] });

  // ===== the breather's outlet: the last piece of the tube that comes from the crankcase, down in front of the firewall and out through the outlet; its end is cut on the slant
  { const x = mx(FW - 0.075), z = -0.06, y0 = sectionAt(FW - 0.075).bot, R = 0.0125, path = [[x + 0.1, y0 + 0.27, z], [x + 0.03, y0 + 0.23, z], [x, y0 + 0.15, z], [x - 0.004, y0 + 0.04, z], [x - 0.012, y0 - 0.055, z]];
    const smooth = new THREE.CatmullRomCurve3(path.map((p) => V(...p))).getPoints(16).map((p) => [p.x, p.y, p.z]), end = smooth[smooth.length - 1];
    const ring = (r, dy, slant) => Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * 2 * Math.PI, c = Math.cos(a) * r; return [end[0] + c, end[1] + dy + slant * c, end[2] + Math.sin(a) * r]; });
    const mouth = solid(outward(ringSoup([ring(R, 0.004, 0), ring(R, -0.012, 0.9), ring(R * 0.74, -0.012, 0.9), ring(R * 0.74, 0.004, 0)], true, true)), 40), dark = solid(outward(ringSoup([ring(R * 0.73, -0.004, 0.9), ring(R * 0.73, 0.004, 0.9)])), 40);
    detail("breather_tube", "cowling_baffling", [[merge([sweep(smooth, [R, R], [0, 0, 1], 14), mouth]), M.metal], [dark, M.dark]], { system: "oil", explode: [-0.12, -0.3, 0], look: [0.4, -0.55, -1] }); }

  // ===== the two openings for the cooling air: a rounded lip round each dark opening the model draws on the cowl's face
  { const P = find("air_inlets").geometry.attributes.position, face = boxOf("cowling_baffling_mesh").max.x + 0.004, right = []; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - face) < 1e-4 && P.getZ(i) > 0.05 && P.getY(i) > HUB - 0.12) right.push([P.getY(i), P.getZ(i)]);
    const c = [0, 1].map((k) => (Math.min(...right.map((p) => p[k])) + Math.max(...right.map((p) => p[k]))) / 2), rim = [...new Map(right.map((p) => [p.map((v) => v.toFixed(4)).join(), p])).values()].filter((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) > 0.02).sort((p, q) => Math.atan2(p[0] - c[0], p[1] - c[1]) - Math.atan2(q[0] - c[0], q[1] - c[1]));
    const prof = [[0.012, -0.012], [0.0105, 0.003], [0.004, 0.0085], [-0.003, 0.004], [-0.005, -0.012], [-0.007, -0.055], [-0.004, -0.055], [0, -0.012]];   // [out from the rim, ahead of the face]
    const lipOf = (s) => { const R = rim.map(([y, z]) => { const dy = y - c[0], dz = z - c[1], l = Math.hypot(dy, dz); return prof.map(([o, x]) => [face + x, y + (dy / l) * o, (z + (dz / l) * o) * s]); }); return solid(outward(ringSoup([...R, R[0]], false, false)), 50); };
    detail("cooling_air_inlet", "cowling_baffling", [[both(lipOf), M.metal]], { system: "induction", explode: [0.3, 0, 0], look: [1, 0.15, 0.55] }); }

  // ===== quarter-turn fasteners along the joint of the halves and along the rear edge: a flat head with a slot, in a ring
  { const at3 = (g, X, a, lift) => { const p = pt(X, a), n = nor(X, a), x = V(1, 0, 0), z = new THREE.Vector3().crossVectors(x, n).normalize(), x1 = new THREE.Vector3().crossVectors(n, z); return g.clone().applyMatrix4(new THREE.Matrix4().makeBasis(x1, n, z).setPosition(...off(p, n, lift))); };
    const head = lathe([[0.0118, -0.001], [0.0102, 0.0019], [0.0078, 0.0008], [0, 0.001]], 12, "y"), slot = at(new THREE.PlaneGeometry(0.0136, 0.0023), 0, 0.0014, 0, -Math.PI / 2, 0, 0.8), row = (s) => { const spots = [], side = (X, a) => spots.push([X, s > 0 ? a : Math.PI - a]);
      for (let X = FW - 0.034 - STEP; X > FX + 0.05; X -= STEP) side(X, ang(X, true, 0.032));
      const X = FW - 0.034, l = L(X, true) / 2, m = L(X, false) / 2; for (let d = 0.032; d < l - 0.05; d += STEP) side(X, ang(X, true, d)); for (let d = 0.14; d < m - OZ - 0.05; d += STEP) side(X, ang(X, false, d)); return [head, slot].map((g, i) => [merge(spots.map(([X, a]) => at3(g, X, a, 0.005))), i ? M.dark : M.metal]); };
    pair("cowl_fastener", ["cowling_baffling", "cowling_baffling"], row, { system: "structure", explode: [0, 0.05, 0.1], look: [0.3, 0.45, 1] }); }   // two rows, so that each side comes off to its own side

  // ===== the little door over the oil filler: on the right of the cowl's top, above the engine's rear
  { const X0 = mx(0) - (EX - 0.27), half = [0.078, 0.062], mid = (X) => { let d = 0; while (d < L(X, true) / 2 && pt(X, ang(X, true, d))[2] > 0.29) d += 0.004; return d; }, d0 = mid(X0), sf = (u, v) => [X0 - u, ang(X0 - u, true, d0 + v)];
    const outline = (g) => Array.from({ length: 28 }, (_, k) => { const a = (k / 28) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), q = 2 / 6; return [Math.sign(c) * Math.abs(c) ** q * (half[0] + g), Math.sign(s) * Math.abs(s) ** q * (half[1] + g)]; });
    const lid = (g, t0, t1) => { const R = (k, t) => outline(g).map(([u, v]) => { const [X, a] = sf(u * k, v * k); return off(pt(X, a), nor(X, a), t); }); return solid(outward(ringSoup([R(0.02, t0), R(0.55, t0), R(1, t0), R(1, t1), R(0.55, t1), R(0.02, t1)])), 30); };
    const on = (u, v, lift) => { const [X, a] = sf(u, v); return off(pt(X, a), nor(X, a), lift); };
    const hinge = sweep(steps(-0.055, 0.055, 4).map((u) => on(u, half[1] + 0.001, 0.0055)), [0.0042, 0.0042], [0, 1, 0], 8), latch = (() => { const [X, a] = sf(0, -half[1] + 0.02), p = pt(X, a), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), nor(X, a)); return lathe([[0.0135, 0.002], [0.012, 0.005], [0.0095, 0.005], [0.0085, 0.0065], [0, 0.0065]], 16, "y").applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q).setPosition(...p)); })();
    detail("oil_access_door", "cowling_baffling", [[lid(0, -0.004, 0.005), M.plate], [lid(0.0045, -0.006, 0.0022), M.dark], [merge([hinge, latch]), M.metal]], { system: "structure", explode: [0, 0.22, 0.16] }); }

  // ===== the propeller's end: the spinner's back plate with its rim and the flange inside the spinner's edge, and the screws that hold the spinner on that flange; the painted ends of the blades
  { const S = boxOf("spinner_mesh"), x = S.min.x, r = (S.max.z - S.min.z) / 2, y = (S.max.y + S.min.y) / 2, h = 0.072;
    const back = lathe([[h, 0.001], [h, -0.007], [r * 0.6, -0.007], [r * 0.68, -0.015], [r * 0.9, -0.015], [r + 0.001, -0.008], [r + 0.0035, -0.003], [r + 0.0035, 0.003], [r - 0.003, 0.003], [r - 0.003, 0.02], [r - 0.006, 0.02], [r - 0.006, 0.001], [h, 0.001]], 32, "x", 25).translate(x, y, 0);
    const screw = lathe([[0.0026, -0.004], [0.0026, 0], [0.0056, 0], [0.0038, 0.0026], [0, 0.0032]], 8, "y"), screws = Array.from({ length: 10 }, (_, k) => { const a = ((k + 0.5) / 10) * 2 * Math.PI; return at(screw, x + 0.012, y + Math.cos(a) * (r - 0.0006), Math.sin(a) * (r - 0.0006), a, 0, 0); });
    detail("spinner_bulkhead", "spinner", [[merge([back, ...screws]), M.metal]], { system: "prop", explode: [-0.05, 0.36, 0], look: [-0.5, 1, 0.7] }); }
  adopt("propeller_tip", "propeller", ["propeller_tips"], { system: "prop", explode: [0.25, 0, 0], always: true, look: [1, 0.35, 0.6] });

  // ===== the strip along the foot of the windshield: one leg on the cowl's deck, one on the glass, its ends run back along the sides towards the glass' rear corners
  { const G = find("windshield_mesh").geometry.attributes.position, key = (i) => [G.getX(i), G.getY(i), G.getZ(i)].map((v) => Math.round(v * 2000)).join(), E = new Map(), at3 = new Map(); for (let i = 0; i < G.count; i += 3) for (let k = 0; k < 3; k++) { const a = key(i + k), b = key(i + ((k + 1) % 3)), e = a < b ? a + "|" + b : b + "|" + a; at3.set(a, [G.getX(i + k), G.getY(i + k), G.getZ(i + k)]); if (a !== b) E.set(e, (E.get(e) || 0) + 1); }
    const rear = mx(WS1[0]) + 0.004, next = new Map(); for (const [e, n] of E) if (n === 1) { const [a, b] = e.split("|"); if (at3.get(a)[0] < rear && at3.get(b)[0] < rear) continue; for (const [p, q] of [[a, b], [b, a]]) (next.get(p) || next.set(p, []).get(p)).push(q); }
    let c = [...next.keys()].filter((k) => next.get(k).length === 1).sort((a, b) => at3.get(b)[2] - at3.get(a)[2])[0], was = null; const chain = []; while (c) { chain.push(at3.get(c)); const n = next.get(c).find((k) => k !== was); was = c; c = n; }
    const curve = new THREE.CatmullRomCurve3(chain.map((p) => V(...p)), false, "centripetal"), N = 44, pts = curve.getSpacedPoints(120).slice(18, 103), P = steps(0, pts.length - 1, N).map((k) => pts[Math.round(k)]);
    const inv = (p) => { const X = mx(0) - p.x, s = sectionAt(X), a = p.y >= s.wy ? Math.asin(clamp((p.y - s.wy) / (s.top - s.wy), 0, 1) ** (s.et / 2)) : 0; return [X, p.z >= 0 ? a : Math.PI - a]; };
    // a step of w metres on the skin from (X, a), square to the strip: dir 1 on to the glass, -1 off it; the slope is taken on that side only (the deck and the glass meet at an angle)
    const step = (X, a, t, w, dir) => { const e = 0.01, p = pt(X, a), f = [-1, 1].map((q) => sub(pt(X + q * e, a), p).multiplyScalar(q / e)), u = sub(pt(X, a + 0.02), pt(X, a - 0.02)).multiplyScalar(1 / 0.04);
      const cand = f.map((g, i) => { const n = new THREE.Vector3().crossVectors(g, u).normalize(), m = new THREE.Vector3().crossVectors(n, t).normalize(); if (m.x * -1 + m.y * 1 < 0) m.negate(); m.multiplyScalar(dir * w); const gg = g.dot(g), uu = u.dot(u), gu = g.dot(u), mg = m.dot(g), mu = m.dot(u), D = gg * uu - gu * gu; return [(mg * uu - mu * gu) / D, (mu * gg - mg * gu) / D, i]; });
      const r = cand.find(([dx, , i]) => (i ? dx >= 0 : dx <= 0)) || cand[0]; return [X + r[0], a + r[1]]; };
    const rings = P.map((p, i) => { const t = P[Math.min(N, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), [X, a] = inv(p), k = clamp(Math.min(i, N - i) / 3, 0, 1) ** 0.5, [Xa, aa] = step(X, a, t, 0.034 * k + 0.002, -1), [Xc, ac] = step(X, a, t, 0.02 * k + 0.002, 1), nA = nor(Xa, aa, 0.01, 0), nC = nor(Xc, ac, 0, 0.01), nP = nA.clone().add(nC).normalize(), A = pt(Xa, aa), C = pt(Xc, ac), B = [p.x, p.y, p.z];
      return { mid: [lerp(A[0], B[0], 0.45), lerp(A[1], B[1], 0.45), lerp(A[2], B[2], 0.45)], n: nA, r: [off(A, nA, -0.004), off(A, nA, 0.0035), off(B, nP, 0.0085), off(C, nC, 0.0035), off(C, nC, -0.004), off(B, nP, -0.004)] }; });
    const rivet = lathe([[0.005, 0], [0.0035, 0.0022], [0, 0.003]], 8, "y"), heads = rings.filter((_, i) => i % 3 === 2 && i < N - 1).map(({ mid, n }) => rivet.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n)).setPosition(...off(mid, n, 0.0055))));
    detail("windshield_retainer", "windshield", [[solid(outward(ringSoup(rings.map((q) => q.r))), 25), M.plate], [merge(heads), M.metal]], { system: "cabin", explode: [0.2, 0.15, 0], look: [0.9, 0.7, 0.8] }); }

  // ===================== the doors and the windows. The three window meshes are the model's own (always drawn, as before): both sides of a pair are one mesh, so they come out together to the right, as the two doors do
  adopt("door_window", "cabin_door", ["door_windows"], { system: "cabin", explode: [0, 0, 0.3], always: true, look: [-0.62, 0.12, 1] });   // from behind the strut
  adopt("rear_side_window", "fuselage", ["cabin_windows"], { system: "cabin", explode: [0, 0, 0.35], always: true, look: [-0.35, 0.15, 1] });
  adopt("rear_window", "fuselage", ["rear_window_glass"], { system: "cabin", explode: [-0.25, 0.3, 0], always: true, look: [-1, 0.75, 0.55] });
  // the strip down the middle of the rear window (information manual, figure 1-1, from above): it is joined to the body's own skin, so it costs no drawing of its own and stays behind when the glass comes out
  { const w = 0.03, skin = find("fuselage_mesh"), rings = steps(RSW[1] - 0.095, RWX[1] - 0.035, 6).map((X) => { const S = sectionAt(X), y = (z) => S.wy + (S.top - S.wy) * (1 - (z / S.hw) ** S.et) ** (1 / S.et);
      return [[-w, -0.012], [-w, 0.003], [0, 0.005], [w, 0.003], [w, -0.012]].map(([z, k]) => [S.x, y(Math.abs(z)) + k, z]); });
    skin.geometry = merge([skin.geometry, solid(outward(ringSoup(rings)), 40)]); }

  // ---- small shapes on the side of the body: x forward and u up from a point of the skin (data X, height H, side s), drawn flat and laid on the skin there
  const DOORS = ["cabin_door", "cabin_door"], rr = (w, h, r, n = 3) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => steps(0, 1, n).map((k) => { const g = (q + k) * HP; return [a * (w / 2 - r) + r * Math.cos(g), b * (h / 2 - r) + r * Math.sin(g)]; }));
  const slab = (pts, t0, t1, s, x = 0, u = 0, cut = 0) => solid(outward(ringSoup([[t0, 0], [t1 - cut, 0], ...(cut ? [[t1, cut]] : [])].map(([t, c]) => pts.map(([p, q]) => { const l = Math.hypot(p, q) || 1, k = (l - c) / l; return [x + p * k, t, -s * (u + q * k)]; })))), 35);
  const stud = at(new THREE.ConeGeometry(0.0044, 0.0022, 8, 1, true), 0, 0.001, 0), studs = (pts, t, s) => pts.map(([x, u]) => at(stud, x, t, -s * u)), upright = (r, h, x, t, u, s, n = 10) => at(cyl(r, r, h, n), x, t, -s * u, HP, 0, 0);

  // ===== the door's hinges: an upper and a lower one on its front edge, one leaf screwed to the body, one to the door, the knuckles between them on one pin
  const hingeD = (s) => { const W = 0.074, w = W / 3, y = 0.006, each = (f) => merge([SILL - 0.075, lerp(DOOR[2], DOOR[3], 0.17)].map((H) => onBody(merge(f()), DOOR[0], H, s)));
    return [[each(() => [1, -1].map((k) => slab(rr(0.046, W, 0.008, 2), -0.003, 0.0028, s, k * 0.029))), M.plate], [each(() => [...studs([-1, 1].flatMap((k) => [-1, 1].flatMap((q) => [[k * 0.022, q * 0.025], [k * 0.041, q * 0.025]])), 0.0028, s),
      ...[-1, 0, 1].flatMap((k) => [upright(0.0068, w - 0.0025, 0, y, k * w, s, 8), at(box(0.012, 0.0042, w - 0.0035), (k ? 1 : -1) * 0.007, 0.0033, -s * k * w)]), upright(0.0033, W + 0.012, 0, y, 0, s, 6), upright(0.0055, 0.004, 0, y, W / 2 + 0.006, s, 8)]), M.metal]]; };
  pair("door_hinge", DOORS, hingeD, { system: "cabin", explode: [0.1, 0, 0.2], look: [0.75, 0.25, 1] });

  // ===== the outside handle: just below the window's sill, near the door's rear edge (information manual, figures 1-1 and 6-4). A lever that lies flush in its recess, held at its
  // rear end; in front of it the pocket for the fingers that take its front edge
  const handleD = (s) => { const X = DOOR[1] - 0.2, H = SILL - 0.068, sect = (x, h, y0, y1) => rr(1, 1, 0.3, 2).map(([a, b]) => [x, lerp(y0, y1, b + 0.5), -s * a * h]);
    const lever = solid(outward(ringSoup([sect(-0.076, 0.026, 0.001, 0.006), sect(-0.07, 0.033, 0.001, 0.009), sect(0.02, 0.036, 0.001, 0.0095), sect(0.054, 0.039, 0.003, 0.0115), sect(0.064, 0.04, 0.0065, 0.0125), sect(0.067, 0.036, 0.008, 0.0115)])), 40);
    const frame = (w, h, r, b, x) => { const O = rr(w, h, r), I = rr(w - 2 * b, h - 2 * b, Math.max(0.003, r - b)), ring = (P, t) => P.map(([p, q]) => [x + p, t, -s * q]); return solid(outward(ringSoup([ring(O, -0.003), ring(O, 0.003), ring(I, 0.003), ring(I, -0.003), ring(O, -0.003)], false, false)), 35); };
    const put = (g) => onBody(g, X, H, s); return [[put(merge([lever, frame(0.186, 0.056, 0.01, 0.005, 0.006), upright(0.0045, 0.044, -0.071, 0.0045, 0, s, 10)])), M.metal], [put(slab(rr(0.178, 0.048, 0.007), -0.002, 0.0012, s, 0.006)), M.dark]]; };
  pair("door_handle_exterior", DOORS, handleD, { system: "cabin", explode: [0, 0, 0.2], look: [0.25, 0.3, 1] });

  // ===== the stop that ends the door's opening: on the inside, between the front door post and the door's front edge: a bracket with a clevis pin on the post, an arm with its end bent back, a guide on the door and a spring on the arm
  const stopD = (s) => { const H = lerp(DOOR[2], SILL, 0.5), X = DOOR[0], z = (dx, t) => [mx(X + dx), H, s * (Math.abs(skinP(X + dx, H, s)[2]) - t)], bar = (a, b, h, t) => { const p = z(a[0], a[1]), q = z(b[0], b[1]), l = Math.hypot(p[0] - q[0], p[2] - q[2]); return at(box(l, h, t), (p[0] + q[0]) / 2, H, (p[2] + q[2]) / 2, 0, Math.atan2(-(q[2] - p[2]), q[0] - p[0]), 0); };
    const P = [[-0.05, 0.05], [0.045, 0.047], [0.2, 0.047], [0.212, 0.056], [0.2, 0.066], [0.182, 0.064]], arm = P.slice(1).map((q, i) => bar(P[i], q, 0.02, 0.0035)), pin = z(-0.05, 0.05), lug = (k) => at(box(0.028, 0.003, 0.037), pin[0], H + k * 0.014, pin[2] + s * 0.0095);
    const post = at(box(0.034, 0.05, 0.004), pin[0], H, s * (Math.abs(pin[2]) + 0.0285)), g0 = z(0.075, 0.03), g1 = z(0.075, 0.047), guide = [at(box(0.026, 0.058, 0.004), g0[0], H, g0[2] + s * 0.0085), ...[1, -1].map((k) => at(box(0.026, 0.004, 0.036), g1[0], H + k * 0.0145, g1[2] + s * 0.006)), at(box(0.026, 0.033, 0.004), g1[0], H, g1[2] - s * 0.012)];
    const coil = Array.from({ length: 43 }, (_, i) => { const a = (i / 7) * 2 * Math.PI, c = z(0.1 + (i / 42) * 0.085, 0.047); return [c[0], H + 0.0155 * Math.cos(a), c[2] + 0.0085 * Math.sin(a)]; });
    return [[merge([...arm, lug(1), lug(-1), post, ...guide, at(cyl(0.004, 0.004, 0.042, 10), pin[0], H, pin[2]), at(cyl(0.0068, 0.0068, 0.004, 10), pin[0], H + 0.021, pin[2])]), M.metal], [sweep(coil, [0.0016, 0.0016], [0, 0, 1], 4), M.dark]]; };
  pair("door_stop", DOORS, stopD, { system: "cabin", internal: true, explode: [0, 0.1, -0.25], look: [-0.35, 0.33, -1] });

  // ===== the door's seal: a rubber strip all round the door's edge: a bulb in the gap between the door and its frame (a line from outside) and a flat lip behind the door's edge, seen when it comes out
  const sealD = (s) => { const R = 0.03, [x0, x1, h0, h1] = DOOR, c = (x, h, q) => steps(0, 1, 3).map((k) => { const g = (q + k) * HP; return [x + R * Math.cos(g), h + R * Math.sin(g)]; });
    const way = [...c(x1 - R, h1 - R, 0), ...c(x0 + R, h1 - R, 1), ...steps(h1 - R, h0 + R, 9).slice(1, -1).map((h) => [x0, h]), ...c(x0 + R, h0 + R, 2), ...c(x1 - R, h0 + R, 3), ...steps(h0 + R, h1 - R, 9).slice(1, -1).map((h) => [x1, h])], n = way.length;
    const rings = way.map(([X, H], i) => { const a = skinP(...way[(i + n - 1) % n], s), b = skinP(...way[(i + 1) % n], s), p = skinP(X, H, s), m = V(...skinN(X, H, s)), t = sub(b, a).normalize(), w = new THREE.Vector3().crossVectors(t, m).normalize();
      return [[-0.026, -0.016], [-0.026, -0.0125], [-0.0085, -0.011], [-0.0075, 0.0015], [0, 0.0052], [0.0075, 0.0015], [0.0085, -0.011], [0.004, -0.016]].map(([q, k]) => [0, 1, 2].map((j) => p[j] - s * w.getComponent(j) * q + m.getComponent(j) * k)); });
    return solid(outward(ringSoup([...rings, rings[0]], false, false)), 50); };
  pair("door_seal", DOORS, (s) => [[sealD(s), M.rubber]], { system: "cabin", explode: [0, 0, 0.28], look: [-0.62, 0.12, 1] });

  // ===== the baggage door on the left side: a panel that lies on the skin and carries the paint's two lines across it, two short hinges on its front edge. It hangs on the body (the compartment inside is drawn only in the X-ray)
  const BD = d("baggage_door.box"), bL = -1; { const [x0, x1, h0, h1] = BD, G = 0.004, R = 0.035, a0 = x0 + G, a1 = x1 - G, b0 = h0 + G, b1 = h1 - G, P = find("side_stripe").geometry.attributes.position, S = new Map();
    for (let i = 0; i < P.count; i++) if (P.getZ(i) < 0) { const X = Math.round((mx(0) - P.getX(i)) * 1e4) / 1e4, e = S.get(X) || S.set(X, [9, -9]).get(X); e[0] = Math.min(e[0], P.getY(i)); e[1] = Math.max(e[1], P.getY(i)); }
    const SK = [...S.keys()].sort((p, q) => p - q), line = (X, k) => { const i = Math.max(1, SK.findIndex((x) => x >= X)); return lerp(S.get(SK[i - 1])[k], S.get(SK[i])[k], (X - SK[i - 1]) / (SK[i] - SK[i - 1])); };
    const arc = [0, 0.12, 0.4, 1].map((k) => k * R), Xs = [...arc.map((k) => a0 + k), ...steps(a0 + R, a1 - R, 4).slice(1, -1), ...arc.map((k) => a1 - k).reverse()], bite = (X) => { const e = R - Math.min(X - a0, a1 - X); return e > 0 ? R - Math.sqrt(Math.max(0, R * R - e * e)) : 0; };
    const col = Xs.map((X) => { const lo = b0 + bite(X), hi = b1 - bite(X), m0 = line(X, 0), m1 = line(X, 1); return [lo, lerp(lo, m0, 0.5), m0, lerp(m0, m1, 0.5), m1, ...steps(m1, hi, 6).slice(1)]; }), J = col[0].length - 1, zone = (j) => (j < 2 ? 0 : j < 4 ? 1 : 2);
    const on = (i, j, t) => off(skinP(Xs[i], col[i][j], bL), V(...skinN(Xs[i], col[i][j], bL)), t), T = [[], [], []], t1 = 0.006, t0 = -0.012;
    for (let i = 0; i < Xs.length - 1; i++) for (let j = 0; j < J; j++) { const C = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], o = C.map(([p, q]) => on(p, q, t1)), u = C.map(([p, q]) => on(p, q, t0)), O = T[zone(j)]; quad(O, o[0], o[3], o[2], o[1]); quad(T[2], u[0], u[1], u[2], u[3]);   // the inner face (u) carries no paint lines
      for (const [k, edge] of [[0, i === 0], [1, j === J - 1], [2, i === Xs.length - 2], [3, j === 0]]) if (edge) { const m = (k + 1) % 4; quad(O, o[k], o[m], u[m], u[k]); } }
    const zones = solids(T, 35), M3 = [M.stripe2, M.stripe, M.plate], knuckle = [0.2, 0.82].flatMap((k) => [-1, 0, 1].map((q) => upright(0.0062, 0.021, 0, 0.0055, q * 0.023, bL, 10)).concat(upright(0.003, 0.078, 0, 0.0055, 0, bL, 6)).map((g) => onBody(g, x0 - 0.001, lerp(h0, h1, k), bL)));
    detail("baggage_door", "fuselage", [...zones.map((g, i) => [g, M3[i]]), [merge(knuckle), M.metal]], { system: "cabin", explode: [0, 0, -0.32], look: [-0.25, 0.2, -1] }); }

  // ===== its latch: near the rear edge, a little below the middle (the same two figures): a turning handle with two wings on a round base, the key's slot in its middle. It is on the door and goes with it
  { const put = (g) => onBody(g, BD[1] - 0.088, lerp(BD[3], BD[2], 0.64), bL, 0.0055), wing = (k) => slab(rr(0.036, 0.0165, 0.005), 0.003, 0.0085, bL, k * 0.029, 0, 0.0015);
    detail("baggage_door_latch", "baggage_door", [[put(merge([lathe([[0.0245, -0.001], [0.0245, 0.0025], [0.0225, 0.004], [0, 0.004]], 24, "y"), wing(1), wing(-1), lathe([[0.0155, 0.002], [0.0155, 0.0105], [0.0135, 0.0125], [0, 0.0125]], 20, "y")])), M.metal], [put(merge([slab(rr(0.0022, 0.0125, 0.001, 1), 0.0126, 0.0131, bL), slab(rr(0.005, 0.005, 0.0024, 2), 0.0126, 0.0131, bL)])), M.dark]], { system: "cabin", explode: [0, 0, -0.18], look: [0.2, 0.35, -1] }); }

  // ===== the two communication antennas on the cabin's top: the model's own mesh, put where the 172S has them: level with the rear edge of the doors (the arm in the equipment list, section 6) and out near the
  // edges of the roof, one on each side (figure 1-1): a small rounded base, longer to the rear, and a thin whip that leans to the rear
  { const X = DOOR[1] - 0.1, h = d("antenna.com_height"), com = (s) => { const z = s * (ZR - 0.085); let u = 0.5; for (let i = 0; i < 6; i++) u += (wingPt(z, u, 1)[0] - mx(X)) / (wingPt(z, 0)[0] - wingPt(z, 1)[0]); const b = wingPt(z, u, 1), foot = (y, k) => steps(0, 1, 16).slice(1).map((q) => { const g = q * 2 * Math.PI, c = Math.cos(g); return [b[0] + (c > 0 ? 0.042 : 0.07) * c * k, b[1] + y, z + 0.033 * Math.sin(g) * k]; });
      return merge([solid(outward(ringSoup([foot(-0.014, 1), foot(0.003, 1), foot(0.013, 0.84), foot(0.02, 0.5)])), 50), sweep([[b[0] + 0.012, b[1] + 0.012, z], [b[0] - 0.012, b[1] + 0.036, z], [b[0] - 0.95 * h, b[1] + h, z]], (k) => [lerp(0.0062, 0.0026, k), lerp(0.0062, 0.0026, k)], [0, 0, 1], 8)]); };
    find("antennas_top").geometry = both(com); adopt("com_antenna", "wing_skin", ["antennas_top"], { system: "electrical", explode: [-0.05, 0.25, 0], always: true, look: [-0.35, 0.45, 1] }); }
}
