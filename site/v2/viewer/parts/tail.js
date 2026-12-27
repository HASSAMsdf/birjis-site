// The small parts of the tail (docs/PARTS-3D-HOWTO.md). Each shape is written in the aircraft's own axes (metres, +X forward, +Y up, +Z right) at its place on the
// drawn aircraft; K is the kit of site/v2/viewer/model.js (addDetails).
// Where things are: the information manual's three-view (Figure 1-1), its control-system drawings (Figure 7-1) and the airframe text of its Section 7. How thick a
// bracket, a rod or a plate is drawn is a choice of the picture, not a dimension of the aircraft.
//
// Five of these parts are shapes the model already draws inside a bigger one (the dorsal fin, the two caps, the two horns). They are taken out of that mesh and
// become parts in the same place, so nothing is drawn twice: that is why they are `always` drawn. model.js itself, and the aircraft without small stay as they were.
export function tail(K) {
  const { THREE, M, detail, adopt, both, foil, solid, ringSoup, outward, merge, cyl, box, sweep, lathe, at, lerp, HP, mx, parts, htSt, vSt, nacaT, find,
    HTY, HTS, HTE, EH, HORN, EIN, TT, TC, FTOP, RH0, RH1, RT0, RT1, RBOT, hingeX, rudTE, beaconX, TOP, BOT, TAILX } = K;
  const GAP = 0.006, FINTOP = 2.2, FINLOW = 1.9, STRIPE = [1.92, 2.08];   // the gap, the fin's last two stations and the rudder's band, as model.js draws them

  find("rudder_hinge").name = "rudder_hinge_line";   // model.js calls the rudder's turned group so; the name belongs to the part now

  // ---- the shapes inside the model's own meshes
  // a mesh gets another geometry, given in the aircraft's axes
  const reshape = (me, geo) => { me.updateWorldMatrix(true, false); me.geometry.dispose(); me.geometry = geo.applyMatrix4(me.matrixWorld.clone().invert()); };
  const inPlace = (me) => { me.updateWorldMatrix(true, false); return (me.geometry.index ? me.geometry.toNonIndexed() : me.geometry.clone()).applyMatrix4(me.matrixWorld); };
  // the triangles of a geometry, sorted by pick(their corners, their number) into two geometries [picked, left]
  function part2(g, pick) { const P = g.attributes.position.array, N = g.attributes.normal.array, out = [[[], []], [[], []]];
    for (let o = 0; o < P.length; o += 9) { const k = pick([0, 3, 6].map((i) => [P[o + i], P[o + i + 1], P[o + i + 2]]), o / 9) ? 0 : 1; for (let i = 0; i < 9; i++) { out[k][0].push(P[o + i]); out[k][1].push(N[o + i]); } }
    return out.map(([p, n]) => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3)); q.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n), 3)); return q; }); }
  // the numbers of the triangles that hang together, edge to edge, with the mesh's foremost one (the dorsal touches the fin's blade at one corner only)
  function foremost(g) { const up = [], edge = new Map(); let x0 = -Infinity, first = 0; const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    part2(g, (C, i) => { up[i] = i; const k = C.map((p) => { if (p[0] > x0) { x0 = p[0]; first = i; } return p.map((v) => Math.round(v * 4000)).join(); });
      for (let a = 0; a < 3; a++) { const e = [k[a], k[(a + 1) % 3]].sort().join("|"); if (k[a] === k[(a + 1) % 3]) continue; if (edge.has(e)) up[root(i)] = root(edge.get(e)); else edge.set(e, i); } });
    return new Set(up.map((_, i) => (root(i) === root(first) ? i : -1))); }
  // a flat shape [[x, y]…] in the plane across z, from z0 to z1
  const slab = (pts, z0, z1) => solid(outward(ringSoup([z0, z1].map((z) => pts.map(([x, y]) => [x, y, z])))), 30);
  const arc = (x, y, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [x + r * Math.cos(a), y + r * Math.sin(a)]; });

  // ---- the fin: the long low dorsal ahead of it, and the cap that closes its top and carries the beacon
  const fin = find("vertical_stabilizer_mesh"), whole = inPlace(fin), low = foremost(whole), [dorsal, blade] = part2(whole, (_, i) => low.has(i));
  // the horn of the rudder reaches forward over the fin's rear upper corner, which is cut off on a slope under it (the side view of Figure 1-1): the horn starts
  // at the hinge line at NOTCH, is REACH ahead of it from the fin's top up, and the cap ends ahead of it (as far as the beacon on the cap leaves room)
  const REACH = 0.115, NOTCH = 2.131, hornX = (h) => hingeX(h) - REACH * Math.min(1, Math.max(0, (h - NOTCH) / (FINTOP - NOTCH)));
  // the fin's blade from its last station but one up is drawn again with that corner off. The two rods in the same mesh (all their corners at the height ROD) go:
  // the NAV antenna is a part of its own below, on the fin's cap
  const at2 = (y) => Math.abs(y - FINLOW) < 1e-3 || y > FINTOP - 1e-3, ROD = 2.05, [, body] = part2(blade, (C) => (C.every((p) => at2(p[1])) && C.some((p) => p[1] > FINTOP - 1e-3)) || C.every((p) => Math.abs(p[1] - ROD) < 0.01));
  reshape(fin, merge([body, foil([FINLOW, NOTCH, FINTOP].map((h) => vSt(h, (le, c) => ({ c1: (hornX(h) - GAP - le) / c }))), { capA: false })]));
  detail("dorsal_fin", "vertical_stabilizer", [[dorsal, M.paint]], { system: "tail", explode: [0.12, 0.3, 0], look: [-0.3, 0.45, 1], always: true });
  const cap = foil([[0, 0, 1.07], [0.012, 0, 1.07], [0.0125, 0, 1], [0.05, 0.004, 1], [0.078, 0.022, 0.97], [0.093, 0.052, 0.86], [0.1, 0.1, 0.62]].map(([dh, back, k]) => vSt(FINTOP + dh, (le, c, h) => { const x0 = le + back, c2 = c - back; return { p: [mx(x0), h, 0], c: c2, t: 0.09 * k, c1: (hornX(h) - GAP - x0) / c2 }; })));
  detail("fin_tip", "vertical_stabilizer", [[merge([cap, at(lathe([[0.012, -0.045], [0.026, -0.018], [0.037, -0.004], [0.037, 0], [0, 0]], 16, "y"), beaconX, FTOP + 0.001, 0)]), M.paint]], { system: "tail", explode: [0.35, 0, 0], look: [0.45, 0.4, 1], always: true });

  // ---- what stands on the cap (Figure 1-1; the lighting and the antenna text of Section 7)
  // the beacon: the model's own mesh, given the shape of its lens: an upright dome with ribs round it, on the cap's collar
  const lens = find("beacon"), lensY = FTOP + 0.001, lensH = new THREE.Box3().setFromObject(lens, true).max.y - lensY, ribs = [0.026, 0.0195, 0.013].flatMap((y) => [[0.0288, y + 0.0045], [0.0268, y + 0.0015]]);
  reshape(lens, at(lathe([[0, lensH], [0.011, lensH - 0.0018], [0.0195, lensH - 0.0068], [0.0255, lensH - 0.0155], [0.0286, lensH - 0.028], ...ribs, [0.0288, 0.0095], [0.0288, 0.006], [0.0335, 0.0055], [0.0335, -0.002]], 16, "y"), beaconX, lensY, 0));
  adopt("beacon_light", "vertical_stabilizer", ["beacon"], { system: "electrical", explode: [0, 0.42, 0], look: [0.5, 0.35, 1], always: true });
  // the NAV antenna: a V of two level rods, one from a small block on each side of the cap below the beacon, swept back and outwards. How far the tips reach is
  // read off the top view as a share of the tailplane's half span (0.258 out, 0.235 back). The blocks stand wholly on the cap, clear of the horn that moves behind it
  const navY = FINTOP + 0.032, navX = mx(hornX(navY) - GAP) + 0.05, capHalf = (x, h) => { const s = vSt(h, () => ({})); return nacaT((s.p[0] - x) / s.c, s.t) * s.c; }, zN = capHalf(navX, navY), oval = (r, z0, z1) => at(lathe([[0, z0], [r, z0], [r, z1 - 0.003], [r - 0.003, z1], [0, z1]], 18, "z"), 0, 0, 0, 0, 0, 0, 2.5, 1, 1);
  const navRod = (s) => { const a = [navX - 0.012, navY, zN + 0.006], b = [navX - 0.235 * HTS, navY - 0.012, 0.258 * HTS], on = (k) => [0, 1, 2].map((i) => lerp(a[i], b[i], k) * (i === 2 ? s : 1)); return { rod: sweep([0.05, 0.6, 0.992, 1].map(on), (k) => Array(2).fill([0.0052, 0.0044, 0.0036, 0.0018][Math.round(k * 3)]), [0, 1, 0], 8), hold: merge([at(oval(0.015, -0.004, 0.011), navX, navY, zN * s, s < 0 ? Math.PI : 0, 0, 0), sweep([on(0), on(0.075), on(0.095)], (k) => (k < 0.9 ? [0.0095, 0.0095] : [0.0062, 0.0062]), [0, 1, 0], 10)]) }; };
  const nav = [1, -1].map(navRod);
  detail("nav_antenna", "vertical_stabilizer", [[merge(nav.map((q) => q.hold)), M.dark], [merge(nav.map((q) => q.rod)), M.metal]], { system: "instruments", explode: [0, 0.25, 0], look: [-0.45, 1, 0.8] });

  // ---- hinges: a fork on the moving surface, the fixed surface's lug between its two arms, one bolt through them; it sits in an opening of the surface's
  // leading edge. Drawn about the hinge line: x forward, y across the thickness, z along the line; r: half the surface's thickness there
  const DEEP = 0.05, EYE = 0.014;
  const fork = (r) => { const w = r * 0.72, arm = (z) => slab([[-DEEP + 0.004, -w], ...arc(0, 0, EYE, -HP * 0.8, HP * 0.8, 6), [-DEEP + 0.004, w]], z - 0.0025, z + 0.0025);
    return [merge([arm(-0.014), arm(0.014), at(box(0.005, 1.75 * w, 0.046), -DEEP + 0.0025, 0, 0), slab([[GAP + 0.012, 0.02], ...arc(0, 0, EYE - 0.001, HP * 1.2, HP * 2.8, 6), [GAP + 0.012, -0.02]], -0.005, 0.005)]), merge([...[-0.0085, 0.0085].map((z) => at(cyl(0.0125, 0.0125, 0.006, 14), 0, 0, z, HP, 0, 0)), at(cyl(0.006, 0.006, 0.0334, 10), 0, 0, 0, HP, 0, 0)])]; };   // the bushes, and the hole as it is seen from outside: the bolts are parts of their own (empennage.js)

  // ---- the elevator: two hinges on each half, beside the trim tab and beside the horn (the marks on the hinge line of Figure 1-1)
  // The surface is drawn again as strips that share their corners (nose, middle, rear), so that the nose can stop at each hinge and no seam shows
  // between them; the faces inside, where two strips meet, are left out: seam(x, y, z) says which corners lie on such a joint
  const strips = (st, zs, at0, at1, on = () => true, nose = false, n = 4) => { const runs = []; for (let i = 0; i < zs.length - 1; i++) { if (!on((zs[i] + zs[i + 1]) / 2)) continue; if (i && runs.length && runs[runs.length - 1].at(-1) === zs[i]) runs[runs.length - 1].push(zs[i + 1]); else runs.push([zs[i], zs[i + 1]]); }
    return runs.map((run) => foil(run.map((z) => st(z, at0, at1)), { nose, n })); };
  const joined = (list, seam) => part2(merge(list), (C) => seam(...[0, 1, 2].map((k) => (C[0][k] + C[1][k] + C[2][k]) / 3), C))[1], onX = (C, x) => C.every((p) => Math.abs(p[0] - x(p[1])) < 1e-5);
  const eZ = [TT[1] + 0.04, HORN - 0.042], NW = 0.026, half = (z) => { const s = htSt(z, 1, () => ({})); return nacaT((s.p[0] - EH) / s.c, s.t) * s.c; };
  const halfElevator = (side) => { const T0 = TT[0] - 0.005, T1 = TT[1] + 0.005, st = (z, x0, x1) => htSt(z, side, (xle, c) => ({ c0: (xle - x0) / c, c1: x1 === HTE ? 1 : (xle - x1) / c })), zs = [EIN, T0, T1, ...eZ.flatMap((z) => [z - NW, z + NW]), HORN + 0.006], cut = HTE + TC + 0.004;
    const solidAt = (z) => eZ.every((h) => Math.abs(z - h) > NW), tabAt = (z) => side > 0 && z > T0 && z < T1;
    return joined([...strips(st, zs, EH, EH - DEEP, solidAt, true, 5), ...strips(st, zs, EH - DEEP, cut, () => true, false, 6), ...strips(st, zs, cut, HTE, (z) => !tabAt(z), false, 3)],
      (x, y, z, C) => (onX(C, () => EH - DEEP) && solidAt(Math.abs(z))) || (onX(C, () => cut) && !tabAt(Math.abs(z)))); };
  reshape(find("elevator_mesh"), both(halfElevator));
  const eFork = eZ.map((z) => fork(half(z))), eAll = (k) => both((s) => merge(eZ.map((z, i) => at(eFork[i][k], EH, HTY, z * s))));
  detail("elevator_hinge", "elevator", [[eAll(0), M.metal], [eAll(1), M.dark]], { system: "controls", explode: [0.0, 0.2, 0], look: [-0.35, 1, 0.45] });
  // the horn: the elevator's tip runs forward past the hinge line, behind the fixed tip of the stabilizer; both round off at the outer end
  const FRONT = EH + 0.15, thin = (z) => Math.sqrt(1 - 0.78 * Math.min(1, Math.max(0, (z - (HTS - 0.055)) / 0.055)) ** 2), bend = (z, r) => r * (1 - Math.sqrt(1 - Math.min(1, Math.max(0, (z - (HTS - r)) / r)) ** 2));
  const tips = [HTS - 0.1, HTS - 0.055, HTS - 0.028, HTS - 0.01, HTS];
  const horn = (side) => foil([HORN + 0.008, ...tips].map((z) => htSt(z, side, (xle, c) => { const c2 = c - bend(z, 0.05); return { c: c2, t: 0.09 * thin(z), c0: (xle - FRONT) / c2 }; })), { nose: true });
  detail("elevator_horn_balance", "elevator", [[both(horn), M.paint]], { system: "tail", explode: [-0.3, 0, 0], look: [-0.55, 1, 0.5], always: true });
  const tip = (side) => foil([HORN + 0.002, ...tips].map((z) => htSt(z, side, (xle, c) => { const b = bend(z, 0.1), c2 = c - b; return { p: [xle - b, HTY, z * side], c: c2, t: 0.09 * thin(z), c1: (xle - b - FRONT - GAP) / c2 }; })));
  detail("stabilizer_tip", "horizontal_stabilizer", [[both(tip), M.paint]], { system: "tail", explode: [0.3, 0, 0], look: [0.6, 0.9, 0.6], always: true });

  // ---- the trim tab: the long hinge along its front edge, and the rod from the actuator in the stabilizer to the arm under the tab (it comes out of the
  // stabilizer close to the hinge line, so its end stays by the skin when the elevator moves)
  const TX = HTE + TC + 0.002, tabTop = (z) => { const s = htSt(z, 1, () => ({})); return nacaT((s.p[0] - TX) / s.c, s.t) * s.c; };
  const n = 12, kn = (TT[1] - TT[0]) / n, along = (z, x, y) => [x, HTY + tabTop(z) + y, z], a0 = TT[0] + 0.004, a1 = TT[1] - 0.004;
  const leaf = (x) => sweep([along(a0, x, 0.0008 + (x - TX) * 0.075), along(a1, x, 0.0008 + (x - TX) * 0.075)], [0.0085, 0.0012], [1, 0, 0], 4);
  detail("trim_tab_hinge", "elevator_trim_tab", [[merge([leaf(TX + 0.011), leaf(TX - 0.011), sweep([along(TT[0] - 0.006, TX, 0.002), along(TT[1] + 0.006, TX, 0.002)], [0.0022, 0.0022], [1, 0, 0], 8),
    ...Array.from({ length: n }, (_, i) => { const z = TT[0] + (i + 0.5) * kn; return at(cyl(0.0046, 0.0046, kn - 0.004, 10), ...along(z, TX, 0.002), HP, 0, 0); })]), M.metal]], { system: "controls", explode: [0, 0.18, 0], look: [-0.45, 0.9, 0.35] });
  const rz = TT[0] + 0.05, sk = (x) => { const s = htSt(rz, 1, () => ({})); return HTY - nacaT((s.p[0] - x) / s.c, s.t) * s.c; }, r0 = [EH + 0.04, sk(EH + 0.04) + 0.001, rz], r1 = [HTE + TC - 0.018, HTY - 0.066, rz], on = (k) => [0, 1, 2].map((i) => lerp(r0[i], r1[i], k));
  const armTop = sk(r1[0]) + 0.002, armP = [[r1[0] + 0.012, armTop], ...arc(r1[0], r1[1], 0.012, 0, -2 * HP, 6), [r1[0] - 0.03, armTop]];
  detail("trim_tab_pushrod", "elevator_trim_tab", [[merge([sweep([on(0), on(0.96)], [0.0058, 0.0058], [0, 1, 0], 10), sweep([on(0.13), on(0.27)], [0.0085, 0.0085], [0, 1, 0], 10), sweep([on(0.27), on(0.3)], [0.0078, 0.0078], [0, 1, 0], 6), sweep([on(0.86), on(0.95)], [0.0088, 0.0088], [0, 1, 0], 10),
    slab(armP, rz - 0.003, rz + 0.003), ...[-1, 1].map((s) => slab([[r1[0] + 0.03, r1[1] + 0.009], ...arc(r1[0], r1[1], 0.011, HP, 3 * HP, 6).reverse(), [r1[0] + 0.03, r1[1] - 0.007]].reverse(), rz + s * 0.0065 - 0.0018, rz + s * 0.0065 + 0.0018)),
    at(cyl(0.005, 0.005, 0.026, 8), ...r1, HP, 0, 0), at(cyl(0.009, 0.009, 0.005, 6), r1[0], r1[1], rz + 0.013, HP, 0, 0)]), M.metal]], { system: "controls", explode: [-0.04, -0.28, 0], look: [-0.45, -0.7, 0.75] });

  // ---- the rudder: three hinges on the swept line (low, middle, high), the horn at the top, the fixed tab at the foot of its trailing edge
  const rH = [1.03, 1.62, NOTCH - 0.026], inBay = (h) => rH.some((b) => h > b - 0.05 && h < b + 0.026), rHalf = (h) => { const s = vSt(h, () => ({})); return nacaT((s.p[0] - mx(hingeX(h))) / s.c, s.t) * s.c; };
  const IN = DEEP + 0.012, top = [[FTOP - 0.02, 0.98], [FTOP - 0.006, 0.86], [FTOP + 0.0005, 0.62]], round = (h) => { const e = top.find(([y]) => Math.abs(y - h) < 1e-6); return e ? e[1] : 1; };   // the top edge is rounded off like the caps beside it
  const rst = (h, d0, d1) => vSt(h, (le, c) => ({ t: 0.09 * round(h), c0: (hingeX(h) - le + d0) / c, c1: d1 ? (hingeX(h) - le + d1) / c : 1 })), hs = [RBOT, 0.86, RT0[1], ...rH.flatMap((b) => [b - 0.05, b + 0.026]), 1.35, 1.7, ...STRIPE, RT1[1], FINTOP, 2.25, ...top.map(([y]) => y)].sort((a, b) => a - b).filter((h, i, a) => !i || h - a[i - 1] > 1e-6);
  const blue = (h) => h > STRIPE[0] && h < STRIPE[1], nosed = (h) => !inBay(h) && h < NOTCH;
  // the tail light's lamp looks back out of the upper end of the trailing edge: the rudder's skin swells round it (the teardrop in the side view of Figure 1-1)
  const lampO = inPlace(find("tail_light")), lampY = (() => { lampO.computeBoundingBox(); return (lampO.boundingBox.min.y + lampO.boundingBox.max.y) / 2; })(), lampR = 0.0195, lampX = mx(rudTE(lampY + lampR)) + 0.003;   // lampR: the lamp's flange, which stands clear behind the swept edge all round
  const swell = sweep([0.14, 0.124, 0.092, 0.054, 0.02, 0].map((x) => [lampX + x, lampY, 0]), (k) => [[0.004, 0.003], [0.0155, 0.009], [0.0235, 0.0145], [0.0275, 0.0185], [0.0285, 0.0208], [0.0285, 0.0208]][Math.round(k * 5)], [0, 1, 0], 16);
  const rud = (on) => joined([...strips(rst, hs, 0, IN, (h) => on(h) && nosed(h), true, 5), ...strips(rst, hs, IN, 0, on)], (x, y, z, C) => nosed(y) && onX(C, (h) => mx(hingeX(h) + IN)));
  reshape(find("rudder_mesh"), merge([rud((h) => !blue(h)), swell])); reshape(find("rudder_stripe"), rud(blue));
  const line = new THREE.Vector3(mx(RH1[0]) - mx(RH0[0]), RH1[1] - RH0[1], 0).normalize(), fwd = new THREE.Vector3(line.y, -line.x, 0);
  const onLine = (g, h) => g.clone().applyMatrix4(new THREE.Matrix4().makeBasis(fwd, new THREE.Vector3().crossVectors(line, fwd), line).setPosition(mx(hingeX(h)), h, 0));
  K.tailHinges = { eZ, rH, onLine };   // where the hinges are, for their bolts (empennage.js)
  const rFork = rH.map((h) => fork(rHalf(h))), rAll = (k) => merge(rH.map((h, i) => onLine(rFork[i][k], h)));
  detail("rudder_hinge", "rudder", [[rAll(0), M.metal], [rAll(1), M.dark]], { system: "controls", explode: [0.05, 0, 0.25], look: [-0.25, 0.25, 1] });
  const rHorn = foil([[NOTCH, 0], [FINTOP, 0], [2.25, 0], ...top.map(([y], i) => [y, [0.003, 0.014, 0.032][i]])].map(([y, back]) => vSt(y, (le, c, h) => ({ t: 0.09 * round(h), c0: (hornX(h) + back - le) / c, c1: (hingeX(h) + IN - le) / c }))), { nose: true });
  detail("rudder_horn_balance", "rudder", [[rHorn, M.paint]], { system: "tail", explode: [0.05, 0.3, 0], look: [-0.35, 0.3, 1], always: true });
  // the tab: a flat plate behind the lower end of the trailing edge, its front edge riveted between two strips on the rudder's skin
  const lamp = (TOP(TAILX) + BOT(TAILX)) / 2 + 0.022, hT = lamp + 0.19, hB = lamp + 0.012, xT = rudTE(hT), edge = (h, d) => [mx(rudTE(h) - d), h];
  const plate = slab([edge(hT, 0.012), [mx(xT + 0.006), hT - 0.004], [mx(xT + 0.012), hB + 0.012], [mx(xT + 0.002), hB + 0.002], edge(hB, 0.012), edge(RT0[1], 0.012)], -0.0016, 0.0016);
  const strip = (s) => merge([[hT - 0.004, RT0[1]], [RT0[1], hB + 0.004]].map(([a, b]) => slab([edge(a, -0.004), edge(a, 0.03), edge(b, 0.03), edge(b, -0.004)], s * 0.0065 - 0.0012, s * 0.0065 + 0.0012)));
  const rivets = merge([0.12, 0.38, 0.62, 0.86].flatMap((k) => [-1, 1].map((s) => { const h = lerp(hT, hB, k); return at(cyl(0.0045, 0.0045, 0.0025, 8), mx(rudTE(h) - 0.014), h, s * 0.0085, HP, 0, 0); })));
  detail("rudder_fixed_tab", "rudder", [[merge([plate, both(strip)]), M.plate], [rivets, M.metal]], { system: "controls", explode: [-0.25, 0, 0], look: [-0.45, 0.15, 1] });

  // ---- the tail's navigation light: the model's own mesh, given the shape of a lamp: the clear dome behind the trailing edge, its flange, and the socket that sits in the rudder
  reshape(find("tail_light"), at(lathe([[0, -0.0211], [0.0068, -0.02], [0.0122, -0.0167], [0.0157, -0.0115], [0.0171, -0.0062], [0.0171, -0.0035], [lampR, -0.003], [lampR, 0.0012], [0.0135, 0.0017], [0.0135, 0.02], [0.0095, 0.021], [0.0095, 0.034], [0, 0.034]], 18, "x"), lampX, lampY, 0));
  adopt("tail_light", "rudder", ["tail_light"], { system: "electrical", explode: [-0.22, 0, 0], look: [-1, 0.3, 0.75], always: true });

  // ---- the static wicks: thin rods behind the outer trailing edge of each half of the elevator, each held by a small clip riveted over the edge. How many there
  // are and where along the edge is not written in a public source: two on each half is the picture's choice (the card says so); inboard of the horn, which comes off by itself
  const wick = (z) => { const st = htSt(Math.abs(z), 1, () => ({})), skin = (x) => nacaT((st.p[0] - x) / st.c, st.t) * st.c, L = 0.03, g = Math.atan2(skin(HTE + L), L), x1 = HTE - 0.012, put = (geo, x) => at(geo, x, HTY, z);
    // the clip: a leaf on each skin with two rivets, and the bridge behind the edge that carries the rod's ferrule
    const leaf = (q) => at(merge([at(box(L, 0.0014, 0.017), L / 2, 0.0012, 0), ...[0.3, 0.75].map((k) => at(cyl(0.0022, 0.003, 0.0018, 8), L * k, 0.0026, 0))]), HTE, HTY, z, q < 0 ? Math.PI : 0, 0, q * g);
    return [merge([leaf(1), leaf(-1), put(box(0.014, 0.0038, 0.013), HTE - 0.006), put(lathe([[0, 0.006], [0.0042, 0.005], [0.0042, -0.016], [0.0032, -0.019], [0, -0.019]], 10, "x"), x1)]),
      put(lathe([[0.0027, 0], [0.0025, -0.1], [0.0036, -0.106], [0.0042, -0.122], [0.0012, -0.128], [0, -0.128]], 8, "x"), x1 - 0.016)]; };
  const wicks = [1, -1].flatMap((s) => [HORN - 0.39, HORN - 0.06].map((z) => wick(z * s)));
  detail("tail_static_wicks", "elevator", [[merge(wicks.map((w) => w[0])), M.metal], [merge(wicks.map((w) => w[1])), M.dark]], { system: "electrical", explode: [-0.2, 0, 0], look: [-0.6, 0.55, 0.8] });
}
