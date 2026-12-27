// The small parts of the flight controls and the fuel handles in the cabin (docs/PARTS-3D-HOWTO.md). Each shape is written in the aircraft's own axes (metres, +X forward, +Y up, +Z right) at its place on the
// drawn aircraft; K is the kit of site/v2/viewer/model.js (addDetails).
// Where things are: figure 7-2 of the NAV III information manual (p. 7-13, a photograph of the panel and the wheels), figure S3-1 of its autopilot supplement (p. S3-8: the plate on the wheel's left horn), figure 7-1
// (p. 7-7: the column, the rudder bars) and the fuel schematic of the 172S manual (p. 7-27B: the knob works the shutoff valve through a mechanical linkage). How thick a tube or how big a button is drawn is a
// choice of the picture, not a dimension of the aircraft.
export function controls(K) {
  const { THREE, V, M, HP, rad, lerp, detail, find, merge, at, box, cyl, lathe, sweep, tube, solid, outward, ringSoup, wingPt, sectionAt, halfAt, mx, DOOR, panelX, PY, FLOOR, pedX, both } = K;
  const RED = M.control_red || (M.control_red = new THREE.MeshStandardMaterial({ color: 0xb3161b, roughness: 0.45, metalness: 0, name: "control_red" }));   // the red of the mixture knob (panel.js)
  const frame = (o, ex, ey, ez) => new THREE.Matrix4().makeBasis(V(...ex), V(...ey), V(...ez)).setPosition(...o), put = (g, m) => g.clone().applyMatrix4(m);
  // a flat plate in its own x, y with its face at z1 and its edges down to z0; a turned shape about z; a ring of points (n) between an ellipse (e 2) and a box (e large)
  const rect = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
  const slab = (pts, z1, z0 = z1) => { const T = [], v = (p) => new THREE.Vector2(...p), P = THREE.ShapeUtils.isClockWise(pts.map(v)) ? pts.slice().reverse() : pts;
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(P.map(v), [])) T.push(...P[a], z1, ...P[b], z1, ...P[c], z1);
    if (z0 !== z1) P.forEach((p, i) => { const n = P[(i + 1) % P.length]; T.push(...p, z1, ...p, z0, ...n, z0, ...p, z1, ...n, z0, ...n, z1); });
    return solid(T, 40); };
  const turned = (x, y, prof, n = 12, crease = 40) => at(lathe(prof, n, "z", crease), x, y, 0);
  const line = (a, b, w, z) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(-(b[1] - a[1]) / l) * w / 2, ((b[0] - a[0]) / l) * w / 2]; return slab([[a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]], z); };
  const sup = (n, a, b, e) => Array.from({ length: n }, (_, i) => { const g = ((i + 0.5) / n) * 2 * Math.PI, c = Math.cos(g), s = Math.sin(g); return [Math.sign(c) * Math.abs(c) ** (2 / e) * a, Math.sign(s) * Math.abs(s) ** (2 / e) * b]; });
  const swap = (id, g) => { const me = find(id + "_mesh"); me.geometry = g; me.updateMatrixWorld(true); return g; };

  // ===== the two control wheels: the base shape of model.js (half a ring) becomes the wheel of the photograph: a low crossbar, two horns that lean in, each with a head whose flat top faces the pilot, and a deep
  // centre with a raised pad. u: to the right from the middle of the wheel, v: up from its lowest edge, w: forward
  const XW = panelX - 0.2, YB = PY - 0.18, VS = 0.076, YS = YB + VS, ZW = 0.27, HX = 0.1, HV = 0.143, TILT = rad(38), YAW = rad(14);
  const pt = (zc) => (u, v, w = 0) => [XW + w, YB + v, zc + u];
  // the flat top of a horn (s 1 right, -1 left): its own x to the right along the plate, y forward along it, z out of it (towards the pilot and up)
  const top = (zc, s) => frame(pt(zc)(HX * s, HV, 0), [0, 0, 1], [Math.cos(TILT), Math.sin(TILT), 0], [-Math.sin(TILT), Math.cos(TILT), 0]).multiply(new THREE.Matrix4().makeRotationZ(s * YAW));
  const wheel = (zc) => { const p = pt(zc);
    const half = [[0.046, 0.0178, 0, 0.0125, 0.0142], [0.088, 0.0188, 0, 0.0128, 0.0138], [0.114, 0.0238, 0, 0.0138, 0.0136], [0.1262, 0.037, 0, 0.015, 0.0132], [0.1255, 0.055, -0.001, 0.014, 0.0114], [0.1195, 0.083, -0.003, 0.0144, 0.0112], [0.1125, 0.111, -0.004, 0.0135, 0.0108]];   // the last three: the core inside the grip (control_wheel_grip, cables.js)
    const U = [...half.slice().reverse().map(([u, ...r]) => [-u, ...r]), [0, 0.0175, 0, 0.0125, 0.0145], ...half], bar = sweep(U.map(([u, v, w]) => p(u, v, w)), (t) => { const q = U[Math.round(t * (U.length - 1))]; return [q[3], q[4]]; }, [1, 0, 0], 10);
    const heads = [-1, 1].map((s) => { const T = top(zc, s), n = 12, rim = (k, z) => sup(n, 0.0142 * k, 0.0205 * k, 5).map(([x, y]) => V(x, y, z).applyMatrix4(T).toArray());
      const low = (u, v, w, a, b, sl) => { const R = sup(n, b, a, 2.6); return R.map(([x, y]) => p(u * s + x, v + (y / a) * sl, w + y)); };   // a level cut through the horn: a fore and aft, b across; sl: how much higher its front is
      return solid(outward(ringSoup([low(0.1125, 0.106, -0.004, 0.0148, 0.0122, 0), low(0.1038, 0.1185, 0, 0.0195, 0.0196, 0.006), rim(1.06, -0.009), rim(1.06, -0.0015), rim(0.97, 0)], false, true)), 42); });
    const O = [[0.0215, 0.1265], [0.0265, 0.121], [0.0335, 0.046], [0.0335, 0.031], [0.0205, 0.004]], out = [...O, ...O.slice().reverse().map(([u, v]) => [-u, v])], ring = (k, w, d = 0) => out.map(([u, v]) => p(u * k + Math.sign(u) * d, 0.066 + (v - 0.066) * k + 0, w));   // the core of the hub: its cover and its pad are a part of their own (control_wheel_hub, cables.js)
    const hub = solid(outward(ringSoup([ring(0.91, -0.0195), ring(0.94, -0.017, 0.003), ring(0.94, 0.006, 0.007), ring(0.81, 0.024, 0.005), ring(0.42, 0.029)])), 38);
    const sock = at(lathe([[0.02, 0.028], [0.02, 0.041], [0.0085, 0.041], [0.0085, panelX + 0.01 - XW]], 10), XW, YS, zc);   // the hub's socket and a thin core, so the wheel hangs on the panel also where its column, a small part, is not drawn
    return merge([bar, ...heads, hub, sock]); };
  const WG = swap("control_wheel", merge([wheel(-ZW), wheel(ZW)]));

  // ===== the control column: the tube from the hub through a collar on the panel to its joint behind it; the hole on top is where the control lock goes in
  { const XP = panelX - 0.0435, xe = panelX + 0.15, one = (s) => at(lathe([[0.0148, XW + 0.036], [0.0148, xe], [0.0062, xe], [0.0062, XW + 0.036]], 14), 0, YS, ZW * s);
    const collar = (s) => at(lathe([[0.0149, XP - 0.03], [0.0205, XP - 0.03], [0.0215, XP - 0.0285], [0.0215, XP - 0.007], [0.0285, XP - 0.005], [0.0285, XP]], 16), 0, YS, ZW * s), drum = (s) => at(lathe([[0.0148, xe - 0.03], [0.0265, xe - 0.03], [0.0265, xe - 0.012], [0.0148, xe - 0.012]], 16), 0, YS, ZW * s);
    const hole = (s) => at(cyl(0.0034, 0.0034, 0.0012, 10), XP - 0.018, YS + 0.0215, ZW * s);
    detail("control_column", "control_wheel", [[both(one), M.metal], [both((s) => merge([collar(s), drum(s)])), M.interior], [hole(-1), M.rubber]], { system: "controls", internal: true, seen: true, explode: [0, -0.24, 0], look: [-0.5, 0.7, -0.5] }); }

  // ===== the electric trim switch: two halves side by side at the pilot's end of the flat top of the left horn, each a curved rocker with grip lines, moved forward or aft
  const TL = top(-ZW, -1);
  { const w = 0.0108, r = 0.0085, yc = -0.0098, half = (x) => { const N = 9, prof = Array.from({ length: N + 1 }, (_, i) => { const g = rad(152 - (124 * i) / N), q = r + (i % 2 ? 0.0007 : 0); return [yc + q * Math.cos(g), q * Math.sin(g) - 0.0038]; });
      const T = [], P = (k, i) => [x + (k * w) / 2, prof[i][0], prof[i][1]]; for (let i = 0; i < N; i++) { T.push(...P(-1, i), ...P(1, i + 1), ...P(-1, i + 1), ...P(-1, i), ...P(1, i), ...P(1, i + 1)); for (const k of [-1, 1]) { const a = P(k, i), b = P(k, i + 1), c = [x + (k * w) / 2, yc, -0.001]; T.push(...(k > 0 ? [a, c, b] : [a, b, c]).flat()); } }
      return solid(outward(T), 20); };
    detail("electric_trim_switch", "control_wheel", [[put(merge([half(-0.0059), half(0.0059)]), TL), M.interior]], { system: "controls", internal: true, explode: [-0.08, 0.12, 0], look: [-1, 0.75, 0.25] }); }
  // ===== the autopilot disconnect button: on the same flat top, ahead of the trim switch
  { const y = 0.0082; detail("ap_disconnect", "control_wheel", [[put(turned(0, y, [[0.0074, 0], [0.0074, 0.0014], [0.0062, 0.0024], [0.0052, 0.0024], [0.0052, 0.001]], 16), TL), M.metal], [put(turned(0, y, [[0.0047, 0.0005], [0.0047, 0.0068], [0.0038, 0.0078], [0, 0.0081]], 16), TL), RED]], { system: "instruments", internal: true, explode: [-0.08, 0.12, 0], look: [-1, 0.75, 0.25] }); }
  // ===== the push-to-talk switches: on the panel side of the head, under the first finger: the left horn of the pilot's wheel, the right horn of the other one
  { const nose = (y, z) => { const a = WG.attributes.position.array; let b = [-9]; for (let i = 0; i < a.length; i += 9) { const Y = [a[i + 1], a[i + 4], a[i + 7]], Z = [a[i + 2], a[i + 5], a[i + 8]], d = (Y[1] - Y[0]) * (Z[2] - Z[0]) - (Y[2] - Y[0]) * (Z[1] - Z[0]); if (Math.abs(d) < 1e-12) continue;
        const p = ((y - Y[0]) * (Z[2] - Z[0]) - (Y[2] - Y[0]) * (z - Z[0])) / d, q = ((Y[1] - Y[0]) * (z - Z[0]) - (y - Y[0]) * (Z[1] - Z[0])) / d; if (p < 0 || q < 0 || p + q > 1) continue; const x = a[i] + p * (a[i + 3] - a[i]) + q * (a[i + 6] - a[i]); if (x > b[0]) { const n = V(a[i + 3] - a[i], a[i + 4] - a[i + 1], a[i + 5] - a[i + 2]).cross(V(a[i + 6] - a[i], a[i + 7] - a[i + 1], a[i + 8] - a[i + 2])).normalize(); b = [x, n]; } } return b; };   // the front of the wheel at this height and place across, and the way it faces
    const seat = (s) => { const y = YB + 0.131, z = (ZW + 0.1) * s, [x, n] = nose(y, z), e = V(0, 0, 1).cross(n).normalize().negate(), r = e.clone().cross(n); return new THREE.Matrix4().makeBasis(r, e, n).setPosition(x, y, z); };
    detail("ptt_switch", "control_wheel", [[both((s) => put(turned(0, 0, [[0.0078, -0.004], [0.0078, 0.0012], [0.0066, 0.0022], [0.0056, 0.0022], [0.0056, 0]], 16), seat(s))), M.metal], [both((s) => put(turned(0, 0, [[0.0051, 0], [0.0051, 0.0052], [0.0042, 0.0062], [0, 0.0066]], 16), seat(s))), M.rubber]], { system: "electrical", internal: true, explode: [0.09, 0.03, 0], look: [0.32, 0.3, -0.9] }); }
  // ===== the map light: on the lower face of the pilot's wheel, a small lamp that shines down and, on the right arm, the knurled knob of its dimmer
  { const down = (u, v) => frame(pt(-ZW)(u, v, 0), [0, 0, 1], [-1, 0, 0], [0, -1, 0]), L = down(0, 0.0035), D = down(0.08, 0.0055), teeth = Array.from({ length: 28 }, (_, i) => { const g = (i / 28) * 2 * Math.PI, r = i % 2 ? 0.0063 : 0.0071; return [r * Math.cos(g), r * Math.sin(g)]; });
    detail("map_light", "control_wheel", [[merge([put(turned(0, 0, [[0.0125, -0.004], [0.0125, 0.0045], [0.0112, 0.0085], [0.0092, 0.0085], [0.0092, 0.0045]], 18), L), put(turned(0, 0, [[0.0088, -0.004], [0.0088, 0.0018], [0.004, 0.0018], [0.004, 0.004]], 14), D)]), M.metal], [put(turned(0, 0, [[0.0092, 0.0048], [0.006, 0.0068], [0, 0.0076]], 16, 60), L), M.light_white], [put(slab(teeth, 0.0125, 0.0035), D), M.rubber]],
      { system: "electrical", internal: true, explode: [0, -0.14, 0], look: [-0.9, -1, 0.35] }); }

  // ===== the rudder pedals: the four blocks of model.js become pedals on their arms, the two left ones on one bar and the two right ones on the other, so the pairs move together. The upper half is the brake
  const ZP = [[-0.36, 0, 1], [-0.18, 1, 1], [0.18, 0, 0], [0.36, 1, 0]], BY = 0.712, BX = [pedX - 0.008, pedX + 0.032], pad = (y0, y1, w0, w1, c) => { const n = 4, side = (k) => { const S = [[k * w0, y0]]; for (let i = 0; i <= n; i++) { const g = (i / n) * HP; S.push([k * (w1 - c + c * Math.cos(g)), y1 - c + c * Math.sin(g)]); } return S; }; return [...side(1), ...side(-1).reverse()]; };
  const face = (z) => frame([pedX - 0.056, 0.72, z], [0, 0, 1], [0.097, 0.9953, 0], [-0.9953, 0.097, 0]);   // on a pedal: x to the right, y up along it, z towards the pilot
  swap("rudder_pedals", merge([...ZP.map(([z, b]) => { const F = face(z), hinge = V(0, 0.072, -0.012).applyMatrix4(F).toArray();
    return merge([put(slab(pad(0, 0.064, 0.036, 0.039, 0.006), 0, -0.007), F), put(slab(pad(0, 0.064, 0.036, 0.039, 0.006).map(([x, y]) => [-x, y]), 0.007, 0), F.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI))),
      sweep([[BX[b], BY, z], [lerp(BX[b], hinge[0], 0.35), BY + 0.022, z], [hinge[0] + 0.012, hinge[1] - 0.02, z], hinge], [0.0085, 0.013], [1, 0, 0], 8), at(cyl(0.0075, 0.0075, 0.062, 10), ...hinge, HP, 0, 0)]); })]));   // the two bars under them and the face of each pedal are parts of their own (rudder_bar, pedal_pad, cables.js)
  { const plate = [], tread = [], link = []; for (const [z, , pilot] of ZP) { const F = face(z), O = pad(0.07, 0.166, 0.039, 0.0385, 0.016);
      plate.push(put(slab(O, 0.0015, -0.0055), F), put(slab(O.map(([x, y]) => [-x, y]), 0.0055, 0), F.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI))), ...[-0.034, 0.034].map((x) => put(box(0.004, 0.05, 0.012).translate(x, 0.093, -0.0095), F)));
      tread.push(...[0.084, 0.1, 0.116, 0.132, 0.148].map((y) => put(slab(rect(0, y, y > 0.14 ? 0.05 : 0.06, 0.007), 0.0045, 0.0015), F)));
      if (pilot) link.push(put(box(0.012, 0.05, 0.005).translate(0, 0.178, -0.0035), F), at(cyl(0.0055, 0.0055, 0.018, 8), ...V(0, 0.2, -0.0035).applyMatrix4(F).toArray(), HP, 0, 0), sweep([V(0, 0.2, -0.0035).applyMatrix4(F).toArray(), [pedX - 0.045, 0.93, z]], [0.0045, 0.0045], [0, 0, 1], 8)); }
    detail("toe_brake", "rudder_pedals", [[merge([...plate, ...link]), M.metal], [merge(tread), M.rubber]], { system: "gear", internal: true, explode: [-0.16, 0.1, 0], look: [-1, 0.75, -0.55] }); }

  // ===== the fuel selector: the block of model.js becomes a valve body with a port on each side, one behind and the stem on top; the handle stands on its placard, on the floor at the foot of the pedestal
  const S0 = [0.55, FLOOR + 0.03, 0], S = (x, y, z) => [S0[0] + x, S0[1] + y, S0[2] + z], nut = (r, h) => cyl(r, r, h, 6);
  swap("fuel_selector_valve", merge([at(cyl(0.031, 0.031, 0.026, 18), ...S(0, -0.002, 0)), at(cyl(0.035, 0.035, 0.005, 18), ...S(0, 0.0135, 0)), ...[0, 1, 2, 3].map((i) => at(nut(0.0052, 0.004), ...S(0.027 * Math.cos(rad(45 + 90 * i)), 0.018, 0.027 * Math.sin(rad(45 + 90 * i))))),
    ...[1, -1].flatMap((k) => [at(nut(0.0115, 0.013), ...S(0, -0.003, 0.0365 * k), HP, 0, 0), at(cyl(0.0068, 0.0068, 0.01, 10), ...S(0, -0.003, 0.046 * k), HP, 0, 0)]), at(nut(0.0115, 0.013), ...S(-0.0365, -0.003, 0), 0, 0, HP), at(cyl(0.0068, 0.0068, 0.01, 10), ...S(-0.046, -0.003, 0), 0, 0, HP), at(cyl(0.0065, 0.0065, 0.012, 10), ...S(0, 0.022, 0))]));
  // the lines of model.js came down through the air of the cabin and in at the top of the valve, that is through the handle. In the fuel schematic (figure 7-6, NAV III manual p. 7-40) they come in at its two sides, so here they go
  // down inside the wall just ahead of the door and under the floor to the two side ports; from the port behind they go on as before. Where the real lines run in the wall is not in a public source (needs_review of the handle's card)
  { const fl = find("fuel_lines"), old = fl.userData.flowPath, xw = mx(DOOR[0]) + 0.035, wall = (y) => halfAt(sectionAt(mx(xw)), y) - 0.034;
    const down = (s) => [wingPt(1.4 * s, 0.45), [0.5, 1.8, 0.46 * s], ...[1.6, 1.25, 0.85].map((y) => [xw, y, wall(y) * s]), [xw - 0.01, FLOOR - 0.02, (wall(FLOOR) - 0.03) * s], [0.555, FLOOR - 0.035, 0.24 * s], [0.55, FLOOR - 0.03, 0.105 * s], S(0, -0.003, 0.05 * s)], on = [S(-0.05, -0.003, 0), ...old.slice(3)];
    fl.geometry = merge([tube(down(-1), 0.011, 48), tube(down(1), 0.011, 48), tube(on, 0.011, 64)]); fl.userData.flowPath = [...down(-1), ...on]; fl.updateMatrixWorld(true); }
  { const F = frame(S(-0.012, 0.029, 0), [0, 0, 1], [Math.cos(rad(5)), Math.sin(rad(5)), 0], [-Math.sin(rad(5)), Math.cos(rad(5)), 0]), c = 0.006, yh = 0.012, Z = 0.003, wh = 0.0585, hh = 0.0575, hf = 0.0655;   // on the placard: x to the right, y forward, z up out of it
    const O = [[-wh + c, -hh], [wh - c, -hh], [wh, -hh + c], [wh, hf], [-wh, hf], [-wh, -hh + c]], loop = (P, w = 0.0016) => P.slice(1).map((q, i) => line(P[i], q, w, Z + 0.0005));
    const mark = [...loop([[-0.008, yh + 0.024], [-0.0105, yh + 0.036], [0.0105, yh + 0.036], [0.008, yh + 0.024]]), ...[1, -1].flatMap((k) => loop([[k * 0.016, yh + 0.008], [k * 0.042, yh + 0.0055], [k * 0.042, yh - 0.0095], [k * 0.016, yh - 0.012]]))];
    const rows = [...[0, 1].flatMap((i) => [-0.026, 0.026].map((x) => line([x - 0.0085 + i * 0.0015, yh + 0.0345 - i * 0.0045], [x + 0.0085 - i * 0.0015, yh + 0.0345 - i * 0.0045], 0.0011, Z + 0.0005))), ...[1, -1].flatMap((k) => [0, 1, 2].map((i) => line([k * 0.051 - 0.0045, yh + 0.005 - i * 0.0048], [k * 0.051 + 0.0045, yh + 0.005 - i * 0.0048], 0.0011, Z + 0.0005))),
      line([-0.012, -0.033], [0.012, -0.033], 0.0013, Z + 0.0005), line([-0.016, -0.0385], [0.016, -0.0385], 0.0013, Z + 0.0005)];
    // the handle points forward, to the position that feeds from both tanks: a long tapering arm, a short broad tail and the round boss over the stem
    const arm = [[-0.0085, -0.026], [0.0085, -0.026], [0.0105, -0.006], [0.0095, 0.012], [0.0052, 0.04], [0, 0.045], [-0.0052, 0.04], [-0.0095, 0.012], [-0.0105, -0.006]].map(([x, y]) => [x, y + yh]), rib = [[-0.0022, -0.022], [0.0022, -0.022], [0.0022, 0.036], [-0.0022, 0.036]].map(([x, y]) => [x, y + yh]);
    detail("fuel_selector_handle", "fuel_selector_valve", [[merge([put(slab(O, Z, -0.0085), F), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => put(turned(a * (wh - 0.0075), b * (hh - 0.0075), [[0.0034, Z], [0.0026, Z + 0.0014], [0, Z + 0.0014]], 8), F))), put(turned(0, yh, [[0.0125, Z], [0.0125, Z + 0.004], [0.0085, Z + 0.006]], 16), F)]), M.panel],
      [put(merge([slab(arm, Z + 0.0135, Z + 0.0055), slab(rib, Z + 0.0165, Z + 0.0135), turned(0, yh, [[0.0112, Z + 0.0055], [0.0112, Z + 0.0165], [0.0088, Z + 0.0195], [0, Z + 0.0205]], 16)]), F), M.plate], [put(merge([...mark, ...rows]), F), M.liner]], { system: "fuel", internal: true, explode: [0, 0.22, 0], look: [-0.85, 1.4, 0] }); }

  // ===== the fuel shutoff: the drum of model.js becomes a valve in the line with the lever its linkage moves; its knob is on the lower right of the pedestal, above the selector, drawn pushed in: the valve is open
  const Q0 = [K.fwS.x - 0.12, FLOOR - 0.03, 0.06], Q = (x, y, z) => [Q0[0] + x, Q0[1] + y, Q0[2] + z];
  swap("fuel_shutoff_valve", merge([at(lathe([[0, -0.018], [0.0135, -0.018], [0.0185, -0.009], [0.0185, 0.009], [0.0135, 0.018], [0, 0.018]], 16), ...Q(0, 0, 0)), ...[1, -1].flatMap((k) => [at(nut(0.0145, 0.012), ...Q(0.023 * k, 0, 0), 0, 0, HP), at(cyl(0.0085, 0.0085, 0.009, 10), ...Q(0.033 * k, 0, 0), 0, 0, HP)]),
    at(cyl(0.0095, 0.0095, 0.012, 10), ...Q(0, 0.021, 0)), at(cyl(0.0045, 0.0045, 0.014, 8), ...Q(0, 0.03, 0)), at(box(0.036, 0.0035, 0.01), ...Q(-0.0125, 0.0345, 0)), at(cyl(0.0035, 0.0035, 0.009, 8), ...Q(-0.026, 0.037, 0)), at(nut(0.0068, 0.004), ...Q(0, 0.0385, 0))]));
  { const a = V(0.606, 0.72, 0), b = V(0.6295, 0.845, 0), t = b.clone().sub(a).normalize(), n = V(-t.y, t.x, 0), o = a.clone().lerp(b, 0.66).addScaledVector(n, 0.0005), F = new THREE.Matrix4().makeBasis(V(0, 0, 1), t, n).setPosition(o.x, o.y, 0), x = 0.037;   // on the lower face of the pedestal of panel.js: x to the right, y up, z out of it
    const E = (y, z) => V(x, y, z).applyMatrix4(F).toArray(), sheath = sweep([E(0, -0.004), E(0, -0.022), E(-0.004, -0.038), E(-0.014, -0.052), E(-0.03, -0.06)], [0.0042, 0.0042], [0, 0, 1], 8);
    detail("fuel_shutoff_knob", "fuel_shutoff_valve", [[merge([put(turned(x, 0, [[0.0145, 0], [0.0145, 0.0022], [0.0125, 0.0042], [0.0075, 0.0042], [0.0075, 0.0062], [0.0048, 0.0062], [0.0048, 0.0095]], 18), F), sheath]), M.metal], [put(turned(x, 0, [[0.0055, 0.0085], [0.0095, 0.0105], [0.0122, 0.0145], [0.0122, 0.0185], [0.0102, 0.0225], [0.006, 0.0245], [0, 0.0249]], 18, 60), F), RED],
      [put(merge([slab(rect(x, -0.0245, 0.032, 0.0028), 0.0005), slab(rect(x - 0.003, -0.0305, 0.026, 0.0028), 0.0005)]), F), M.plate]], { system: "fuel", internal: true, explode: [-0.16, 0.03, 0], look: [-1, 0.55, 0.6] }); }
}
