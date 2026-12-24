// The small parts of the instrument panel and the controls (docs/PARTS-3D-HOWTO.md). Each shape is written in the aircraft's own axes (metres, +X forward, +Y up, +Z right) at its place on the
// drawn aircraft; K is the kit of site/v2/viewer/model.js (addDetails).
// Where things are: figure 7-2 of the NAV III information manual (p. 7-13, a photograph of the panel) and the words of section 7 beside it; the figure decides the knobs of the display units, the
// two columns of the audio panel and the side of the trim pointer. The keys of the autopilot, which that airplane did not have on the display's frame, come from data/cockpit-controls.json. How far
// a knob stands out or how thick a plate is drawn is a choice of the picture, not a dimension of the aircraft.
export function panel(K) {
  const { THREE, V, M, HP, rad, detail, adopt, find, merge, at, box, cyl, lathe, sweep, solid, outward, ringSoup, panelX, PB, PT, FLOOR, TOP, mx } = K;

  // ---- drawing on the panel: x to the right (the aircraft's +Z), y up (its height), z out of the panel towards the pilot, from the face of the plate
  const XF = panelX - 0.0435, face = (g, x = XF) => g.applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)).setPosition(x, 0, 0));
  const rect = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
  const round = (x, y, w, h, r, n = 2) => [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([a, b, q]) => Array.from({ length: n + 1 }, (_, i) => { const g = (q + i / n) * HP; return [x + a * (w / 2 - r) + r * Math.cos(g), y + b * (h / 2 - r) + r * Math.sin(g)]; }));
  const ring = (x, y, r, n = 16) => Array.from({ length: n }, (_, i) => { const g = (i / n) * 2 * Math.PI; return [x + r * Math.cos(g), y + r * Math.sin(g)]; });
  // a flat plate with openings: its face at z1 and its edges down to z0 (nothing behind: that side is never seen). z0 = z1: the face alone, for what a screen shows
  const slab = (pts, z1, z0 = z1, holes = []) => { const T = [], v = (p) => new THREE.Vector2(...p), ccw = (q) => (THREE.ShapeUtils.isClockWise(q.map(v)) ? q.slice().reverse() : q), O = ccw(pts), H = holes.map((h) => ccw(h).reverse()), all = [O, ...H].flat();
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(O.map(v), H.map((h) => h.map(v)))) T.push(...all[a], z1, ...all[b], z1, ...all[c], z1);
    if (z0 !== z1) for (const q of [O, ...H]) q.forEach((p, i) => { const n = q[(i + 1) % q.length]; T.push(...p, z1, ...p, z0, ...n, z0, ...p, z1, ...n, z0, ...n, z1); });
    return solid(T, 40); };
  const turned = (x, y, prof, n = 10, crease = 40) => at(lathe(prof, n, "z", crease), x, y, 0), knob = (x, y, r, z0, z1, n = 10) => turned(x, y, [[r, z0], [r, z1 - 0.0015], [r * 0.86, z1], [0, z1]], n), key = (x, y, w, h, z0, z1) => slab(rect(x, y, w, h), z1, z0);
  const line = (a, b, w, z) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(-(b[1] - a[1]) / l) * w / 2, ((b[0] - a[0]) / l) * w / 2]; return slab([[a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]], z); };
  const arc = (x, y, r, w, g0, g1, n, z) => { const T = []; for (let i = 0; i < n; i++) { const p = (k, q) => { const g = rad(g0 + ((g1 - g0) * k) / n); return [x + q * Math.cos(g), y + q * Math.sin(g), z]; }, a = p(i, r - w / 2), b = p(i + 1, r - w / 2), c = p(i + 1, r + w / 2), e = p(i, r + w / 2); T.push(...a, ...e, ...c, ...a, ...c, ...b); } return solid(g1 > g0 ? T.map((_, i) => T[i - (i % 9) + [0, 1, 2, 6, 7, 8, 3, 4, 5][i % 9]]) : T, 40); };

  // ---- the display screens of model.js: one mesh of three boxes, the primary display, the multifunction display and the standby instrument between them. The manual has the audio panel in
  // that place and the standby instrument below it (p. 7-10, 7-11), so the third box is moved down here; the other two stay as they are
  const base = find("g1000_displays_gi275_mesh").geometry, bp = base.attributes.position, boxOf = (k) => { const b = new THREE.Box3(), v = V(0, 0, 0); for (let i = 36 * k; i < 36 * (k + 1); i++) b.expandByPoint(v.fromBufferAttribute(bp, i)); return b; };
  if (bp.count !== 108) throw new Error("parts: the display screens of model.js have changed, look at panel.js again");
  const mid = (b) => b.getCenter(V(0, 0, 0)), SP = boxOf(0), SM = boxOf(1), S0 = boxOf(2), YD = mid(SP).y, W = SP.max.z - SP.min.z + 0.016, Q = W / 610, HD = 455 * Q, BOT = YD - HD / 2, AU = (SP.max.z + SM.min.z) / 2;   // Q: metres for one unit of the cockpit page's drawing; HD: the height of a unit's frame
  const SBY = [0.003, BOT - 0.0515];   // the standby instrument, across and up
  for (let i = 72; i < 108; i++) { bp.setY(i, bp.getY(i) + SBY[1] - mid(S0).y); bp.setZ(i, bp.getZ(i) + SBY[0] - mid(S0).z); } base.computeBoundingBox(); base.computeBoundingSphere();
  const E = SP.min.x - XF;   // how far the face of the base screens is behind (+) the face of the plate

  // ===== the instrument panel: the plain box of model.js with its face plates before it, in sections, each with its screws and the openings of the units that sit in it
  { const L = -0.414, R = 0.414, T = PT - 0.011, B = PB - 0.05, s1 = -0.0755, s2 = 0.0085, s3 = 0.103, y1 = BOT - 0.0065, g = 0.0032, zb = panelX - 0.03 - XF, C = 0.022;
    const open = (b) => rect(mid(b).z, YD, W - 0.007, HD - 0.007), seat = (p, h) => slab(p, 0, -zb, h);
    const sections = [seat([[L, y1], [s1, y1], [s1, T], [L + C * 1.6, T], [L, T - C]], [open(SP)]), seat([[L, y1 - g], [L, B + C], [L + C, B], [s1, B], [s1, y1 - g]], []),
      seat([[s1 + g, T], [s1 + g, B], [s3, B], [s3, y1 - g], [s2, y1 - g], [s2, T]], [rect(AU, YD, 0.034, HD - 0.007), ring(...SBY, 0.0355)]),
      seat([[s2 + g, T], [s2 + g, y1], [R, y1], [R, T - C], [R - C * 1.6, T]], [open(SM)]), seat([[s3 + g, y1 - g], [s3 + g, B], [R - C, B], [R, B + C], [R, y1 - g]], [])];
    const screws = [[L + 0.009, y1 + 0.009], [L + 0.012, T - 0.04], [-0.33, T - 0.0065], [-0.15, T - 0.0065], [L + 0.009, y1 - 0.012], [L + 0.022, B + 0.012], [s1 - 0.009, B + 0.009], [s1 - 0.009, y1 - 0.012], [s1 + 0.012, B + 0.009], [s3 - 0.009, B + 0.009], [s1 + 0.012, y1 - 0.012], [s3 - 0.009, y1 - 0.012],
      [0.08, T - 0.0065], [0.26, T - 0.0065], [R - 0.012, T - 0.04], [R - 0.009, y1 + 0.009], [R - 0.009, y1 - 0.012], [R - 0.022, B + 0.012], [s3 + 0.012, B + 0.009], [s3 + 0.012, y1 - 0.012]].map(([x, y]) => turned(x, y, [[0.0042, 0], [0.003, 0.002], [0, 0.002]], 6));
    const body = find("panel_body"); body.geometry = merge([body.geometry, at(box(0.01, PB - B + 0.002, R - L - 2 * C), panelX - 0.025, (PB + B) / 2 - 0.001, 0), face(merge([...sections, ...screws]))]); body.material = M.interior; find("fuselage").add(body); }
  adopt("instrument_panel", "fuselage", ["panel_body"], { system: "instruments", internal: true, seen: true, always: true, explode: [-0.3, 0, 0], look: [-1, 0.45, 0] });   // seen, always: the box was drawn in every view before; internal, like the seats: choosing it turns the skin to glass, or the roof would stand before it

  // ===== the glareshield: the deck model.js draws from the foot of the windshield back over the panel. It is a shape of the body there; it goes with the panel
  find("instrument_panel").add(find("glareshield")); adopt("glareshield", "instrument_panel", ["glareshield"], { system: "instruments", seen: true, always: true, explode: [-0.28, 0.14, 0], look: [1, 0.95, 0.45] });   // looked at from outside, through the windshield

  // ===== the two display units. The same frame for both: a round-cornered bezel standing on the plate round the base screen, twelve keys in a row under the screen, knobs down both sides, and the screen's own
  // face a millimetre before the base screen. u, v: the units of the cockpit page's drawing, from the middle of the frame
  const RED = M.control_red || (M.control_red = new THREE.MeshStandardMaterial({ color: 0xb3161b, roughness: 0.45, metalness: 0, name: "control_red" }));   // a material of its own: red says which control it is (the mixture knob, the display backup button), and the model's other reds are a glowing lamp and a pale coral
  const Zb = 0.007, unit = (zc) => { const U = (u, v) => [zc + u * Q, YD - v * Q], SW = 240 * Q, SH = 180 * Q, sy = YD + 19.5 * Q, zs = 0.001 - E, frame = slab(round(zc, YD, W, HD, 0.008, 2), Zb, 0, [rect(zc, sy, 2 * SW, 2 * SH)]);
    const keys = [], one = (u, v, d = 30, n = 10) => keys.push(knob(...U(u, v), (d * Q) / 2, Zb, Zb + 0.0085, n)), two = (u, v, d = 40) => { const [x, y] = U(u, v); keys.push(turned(x, y, [[(d * Q) / 2, Zb], [(d * Q) / 2, Zb + 0.0075], [d * Q * 0.29, Zb + 0.0085], [d * Q * 0.27, Zb + 0.015], [0, Zb + 0.015]], 9)); }, press = (u, v, w = 34, h = 20) => keys.push(key(...U(u, v), w * Q, h * Q, Zb, Zb + 0.0022));
    for (let i = 0; i < 12; i++) press((i - 5.5) * 39.5, 191.5, 34, 18);
    one(273, -177.5); press(273, -127.5); two(273, -67.5); two(273, -2.5); one(273, 52.5); for (const v of [100.5, 124.5, 148.5]) for (const u of [255, 291]) press(u, v, 30, 19); two(273, 192.5);
    const left = () => { one(-273, -177.5); press(-273, -133, 26, 16); two(-273, -82); one(-273, -14, 38, 12); two(-273, 192.5); };   // volume, transfer, tuning, heading, altitude
    const lay = (n) => zs + n * 0.0006, P = (x, y) => [zc + x * SW, sy + y * SH];   // on the screen: x, y from -1 to 1; lay: one thin sheet over another
    return { keys, press, left, frame, lay, P, SW, SH, zc, sy, bar: (x, y, w, h, n = 1) => slab(rect(...P(x, y), w * SW, h * SH), lay(n)), poly: (p, n = 1) => slab(p.map((q) => P(...q)), lay(n)), ln: (a, b, w = 0.0011, n = 3) => line(P(...a), P(...b), w, lay(n)) }; };
  const KNOB = M.dark, out = (ms) => ms.map(([g, m]) => [face(merge(g)), m]);

  // ---- the primary flight display: sky and ground meeting at the horizon, the airplane's mark, the bank scale, the two tapes and the round heading card under them
  { const u = unit(mid(SP).z), { ln, bar, poly, P, lay } = u; u.left();
    const hy = 0.16, [hx, hh] = P(0, -0.52), R = 0.03, tape = (x, k) => [bar(x, 0.17, 0.2, 1.12, 2), ...[-2, -1, 0, 1, 2].map((i) => ln([x + 0.1 * k, 0.17 + i * 0.22], [x + 0.045 * k, 0.17 + i * 0.22], 0.001, 3))], T1 = tape(-0.62, 1), T2 = tape(0.62, -1);
    detail("pfd_screen", "g1000_displays_gi275", out([[[u.frame], M.panel], [u.keys, KNOB], [[bar(0, (0.88 + hy) / 2, 2, 0.88 - hy, 1)], M.sys_electrical], [[bar(0, (hy - 0.86) / 2, 2, hy + 0.86, 1)], M.sys_oil],
      [[bar(0, 0.94, 2, 0.12, 1), bar(0, -0.93, 2, 0.14, 1), T1[0], T2[0], slab(ring(hx, hh, R + 0.0035, 16), lay(2))], M.screen],
      [[...T1.slice(1), ...T2.slice(1), ln([-1, hy], [1, hy], 0.0008, 1.5), ...[0.16, 0.32].flatMap((k) => [ln([-0.1, hy + k], [0.1, hy + k], 0.0007), ln([-0.07, hy - k / 1.4], [0.07, hy - k / 1.4], 0.0007)]), arc(...P(0, 0.1), 0.054, 0.0009, 40, 140, 6, lay(3)),
        poly([[0, hy], [-0.2, hy - 0.12], [-0.09, hy - 0.11]], 4), poly([[0, hy], [0.09, hy - 0.11], [0.2, hy - 0.12]], 4), arc(hx, hh, R, 0.001, 0, 360, 16, lay(3)), ln([0, -0.52 + 0.3], [0, -0.52 - 0.3], 0.0012), ...[0, 60, 120, 180, 240, 300].map((g) => { const c = Math.cos(rad(g + 30)), q = Math.sin(rad(g + 30)); return line([hx + c * R, hh + q * R], [hx + c * R * 0.82, hh + q * R * 0.82], 0.0009, lay(3)); }), poly([[-0.05, -0.2], [0.05, -0.2], [0, -0.25]], 4)], M.plate]]),
      { system: "instruments", internal: true, seen: true, explode: [-0.24, 0.12, 0], look: [-1, 0.3, 0] }); }

  // ---- the multifunction display: the engine strip down its left edge, the moving map with a lake, a river, a route and the airplane. Between the heading and the altitude knob its left side carries the keys of the autopilot, two by two
  { const u = unit(mid(SM).z), { ln, bar, poly, P, lay } = u; u.left(); for (let i = 0; i < 6; i++) for (const k of [-291, -255]) u.press(k, 38 + i * 21.5, 30, 17);
    const ex = -0.78, gauge = (y) => [ln([ex - 0.17, y], [ex + 0.17, y], 0.0007), poly([[ex + 0.03, y + 0.02], [ex + 0.08, y + 0.09], [ex - 0.02, y + 0.09]], 4)], [ax, ay] = P(ex, 0.62), leg = [[-0.32, -0.7], [-0.02, -0.28], [0.18, 0.1], [0.7, 0.62]], plane = (x, y) => [ln([x, y + 0.09], [x, y - 0.09], 0.0017, 4), ln([x - 0.075, y + 0.01], [x + 0.075, y + 0.01], 0.0017, 4), ln([x - 0.032, y - 0.075], [x + 0.032, y - 0.075], 0.0012, 4)];
    detail("mfd_screen", "g1000_displays_gi275", out([[[u.frame], M.panel], [u.keys, KNOB], [[bar(0, 0, 2, 2, 0)], M.screen],
      [[poly([[-0.42, 0.62], [-0.2, 0.74], [0.02, 0.66], [0.06, 0.48], [-0.12, 0.36], [-0.36, 0.42]], 1), ln([-0.02, 0.42], [0.3, 0.3], 0.0022, 1), ln([0.29, 0.31], [0.52, -0.1], 0.0022, 1), ln([0.51, -0.08], [0.98, -0.42], 0.0022, 1)], M.sys_electrical],
      [[arc(ax, ay, 0.0165, 0.0026, 215, 60, 8, lay(3)), ...[0.16, -0.06, -0.28, -0.5].map((y) => bar(ex, y - 0.012, 0.22, 0.03, 2))], M.sys_instruments],
      [[bar(-0.56, 0, 0.012, 2, 2), ln([ex, 0.6], [ex + 0.09, 0.72], 0.0011, 4), ...[0.16, -0.06, -0.28, -0.5].flatMap(gauge), ...leg.slice(1).map((q, i) => ln(leg[i], q, 0.0013, 2)), arc(...P(0.18, 0.1), 0.05, 0.0007, 0, 360, 20, lay(2)), ...plane(0.18, 0.1)], M.plate]]),
      { system: "instruments", internal: true, seen: true, explode: [-0.24, 0.12, 0], look: [-1, 0.3, 0] }); }

  // ===== the standby attitude indicator: a square flange with a round opening over the base screen, its horizon, the bank scale round it and one knob at the bottom centre
  { const [x, y] = SBY, z = 0.006, r = 0.0335, zs = 0.001 - E, half = (k) => slab(Array.from({ length: 11 }, (_, i) => { const g = rad((k > 0 ? 0 : 180) + i * 18); return [x + r * Math.cos(g), y + r * Math.sin(g)]; }), zs), kx = x, ky = y - 0.0375;
    detail("standby_indicator", "g1000_displays_gi275", out([[[slab(round(x, y, 0.082, 0.082, 0.012, 3), z, 0, [ring(x, y, r, 20)]), turned(x, y, [[r + 0.0035, z], [r + 0.0025, z + 0.003], [r + 0.0003, z + 0.003], [r + 0.0003, zs]], 20)], M.panel],
      [[...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => turned(x + a * 0.0335, y + b * 0.0335, [[0.0032, z], [0.0024, z + 0.0014], [0, z + 0.0014]], 8)), knob(kx, ky, 0.0065, z, z + 0.011, 12)], KNOB], [[half(1)], M.sys_electrical], [[half(-1)], M.sys_oil],
      [[line([x - r, y], [x + r, y], 0.001, zs + 0.0005), ...[0.009, 0.018].flatMap((k) => [1, -1].map((q) => line([x - 0.013 + k * 0.3, y + q * k], [x + 0.013 - k * 0.3, y + q * k], 0.0008, zs + 0.0006))), ...[-60, -30, 0, 30, 60].map((g) => { const c = Math.sin(rad(g)), q = Math.cos(rad(g)); return line([x + c * r, y + q * r], [x + c * r * 0.86, y + q * r * 0.86], 0.0011, zs + 0.0006); }),
        line([x - 0.022, y - 0.0005], [x - 0.008, y - 0.0005], 0.002, zs + 0.0014), line([x + 0.008, y - 0.0005], [x + 0.022, y - 0.0005], 0.002, zs + 0.0014), slab(ring(x, y, 0.0016, 8), zs + 0.0014)], M.plate]]), { system: "instruments", internal: true, explode: [-0.2, 0.02, 0], look: [-1, 0.3, 0.15] }); }

  // ===== the audio panel: a tall narrow unit between the two displays, two columns of keys, each with its small lamp, a knob under them and the red display backup button at its foot
  { const wA = 84 * Q, sp = Array.from({ length: 11 }, (_, i) => [-1, 1].filter((k) => !(i === 8 && k > 0)).map((k) => [AU + k * 19 * Q, YD - (-200 + i * 31) * Q])).flat();
    detail("audio_panel", "instrument_panel", out([[[slab(round(AU, YD, wA, HD, 0.004, 2), Zb, 0)], M.panel], [[...sp.map(([x, y]) => key(x, y, 31 * Q, 17 * Q, Zb, Zb + 0.0024)), knob(AU, YD - 160 * Q, 16 * Q, Zb, Zb + 0.0125, 14)], KNOB],
      [sp.map(([x, y]) => slab([[x - 0.0019, y + 0.0052], [x + 0.0019, y + 0.0052], [x, y + 0.0078]], Zb + 0.0004)), M.plate], [[knob(AU, YD - 203 * Q, 16.5 * Q, Zb, Zb + 0.005, 14)], RED]]), { system: "instruments", internal: true, explode: [-0.2, 0.05, 0], look: [-1, 0.3, 0.2] }); }

  // ===== the engine controls, on the lower centre of the panel above the pedestal: the throttle on the left, the mixture next to it on the right. Both are drawn pulled out, as the airplane is parked
  const YC = BOT - 0.121, SHAFT = (x, len) => turned(x, YC, [[0.0125, 0], [0.0125, 0.0035], [0.0095, 0.0045], [0.0095, 0.0075], [0.0045, 0.0075], [0.0045, len]], 12);
  { const x = -0.0125, teeth = Array.from({ length: 32 }, (_, i) => { const g = (i / 32) * 2 * Math.PI, r = i % 2 ? 0.0147 : 0.0162; return [x + r * Math.cos(g), YC + r * Math.sin(g)]; });
    detail("throttle_control", "instrument_panel", out([[[SHAFT(x, 0.068)], M.metal], [[slab(teeth, 0.021, 0.009), slab(ring(x, YC, 0.0105, 14), 0.0225, 0.021)], KNOB],
      [[turned(x, YC, [[0.0065, 0.0565], [0.0085, 0.061], [0.0175, 0.066], [0.0205, 0.0715], [0.0205, 0.0765], [0.0185, 0.0815], [0.012, 0.0845], [0, 0.0855]], 18, 60)], M.rubber]]), { system: "engine", internal: true, explode: [-0.2, 0, -0.03], look: [-1, 0.45, 0.75] }); }
  { const x = 0.0375, n = 9, r = 0.0165, z0 = 0.066, z1 = 0.0805, nub = (g) => { const c = Math.cos(g), q = Math.sin(g), t = [-q, c], at0 = (d, w, z) => [x + c * d + t[0] * w, YC + q * d + t[1] * w, z], w = 0.0034, m = (z0 + z1) / 2, tip = at0(r + 0.0036, 0, m), a = at0(r - 0.0012, -w, z0 + 0.001), b = at0(r - 0.0012, w, z0 + 0.001), d = at0(r - 0.0012, w, z1 - 0.001), e = at0(r - 0.0012, -w, z1 - 0.001); return solid([a, b, tip, b, d, tip, d, e, tip, e, a, tip].flat(), 20); };
    detail("mixture_control", "instrument_panel", out([[[SHAFT(x, 0.066), turned(x, YC, Array.from({ length: 15 }, (_, i) => [i % 2 ? 0.0056 : 0.0046, 0.012 + i * 0.0029]), 8), turned(x, YC, [[0.0065, z1], [0.0065, z1 + 0.0055], [0.0055, z1 + 0.0065], [0, z1 + 0.0065]], 12)], M.metal],
      [[turned(x, YC, [[0.0065, z0 - 0.006], [0.0085, z0 - 0.0035], [r - 0.0015, z0], [r, z0 + 0.0015], [r, z1 - 0.0015], [r - 0.0015, z1], [0, z1]], 18), ...Array.from({ length: n }, (_, i) => nub((i / n) * 2 * Math.PI))], RED]]), { system: "engine", internal: true, explode: [-0.2, 0, 0.03], look: [-1, 0.45, 0.75] }); }

  // ===== the center pedestal: from the lower edge of the centre panel down to the floor, its sloping face cut for the trim wheel of model.js (which stands out of it), and to the left of that the slot of the trim position pointer, with its marks.
  // The fuel selector of model.js stands on the plate at its foot
  { const yb = PB - 0.05, hw = 0.064, side = [[panelX - 0.032, yb], [0.8, yb - 0.018], [0.6295, 0.845], [0.606, 0.72], [0.602, FLOOR + 0.002], [panelX - 0.02, FLOOR + 0.002], [panelX - 0.02, yb]], inset = (k) => side.map(([x, y], i) => [x + (i > 0 && i < 5 ? k : 0), y - (i > 0 && i < 4 ? k * 0.4 : 0)]);
    const shell = solid(outward(ringSoup([[-hw, 0.008], [-hw + 0.007, 0], [hw - 0.007, 0], [hw, 0.008]].map(([z, k]) => inset(k).map(([x, y]) => [x, y, z])))), 25);
    const cheeks = [-1, 1].map((k) => { const g = slab(inset(0.008), 0), m = k > 0 ? new THREE.Matrix4().makeTranslation(0, 0, hw) : new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -hw); return k > 0 ? g.applyMatrix4(m) : slab(inset(0.008).map(([x, y]) => [-x, y]), 0).applyMatrix4(m); });
    // on the sloping face: across (to the right), up the slope, out of the face
    const a = V(0.6295, 0.845, 0), up = V(0.8, yb - 0.018, 0).sub(a), len = up.length(); up.normalize(); const nrm = V(0, 0, 1).cross(up), on = (g) => g.applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 0, 1), up, nrm).setPosition(a)), wc = V(0.71, 0.88, 0).sub(a).dot(up), w2 = 0.064;
    const slot = rect(0, wc, 0.03, 2 * w2), pin = rect(-0.0315, wc, 0.007, 0.07), corner = (x, y) => turned(x, y, [[0.0042, 0.003], [0.003, 0.0048], [0, 0.0048]], 6);
    const cover = slab(round(0, len / 2, 2 * hw - 0.018, len - 0.012, 0.008, 2), 0.003, 0, [slot, pin]), marks = [-0.03, -0.015, 0, 0.015, 0.03].map((d, i) => slab(rect(-0.0415, wc + d, i === 2 ? 0.009 : 0.006, 0.0014), 0.0034));
    const foot = merge([box(0.15, 0.004, 0.13).translate(0.535, FLOOR + 0.001, 0)]);
    detail("center_pedestal", "instrument_panel", [[merge([shell, ...cheeks, on(merge([cover, ...[-1, 1].flatMap((k) => [0.014, len - 0.014].map((y) => corner(k * 0.049, y)))])), foot]), M.interior],
      [on(merge([slab(rect(0, wc, 0.034, 2 * w2 + 0.004), 0.0008), slab(rect(-0.0315, wc, 0.011, 0.074), 0.0008)])), M.panel], [on(merge([...marks, slab([[-0.0285, wc + 0.004 - 0.0025], [-0.0345, wc + 0.004], [-0.0285, wc + 0.004 + 0.0025]], 0.0036)])), M.plate]], { system: "structure", internal: true, explode: [-0.3, 0, 0], look: [-1, 0.85, 0] }); }   // looked at from between the two front seats

  // ===== the magnetic compass: behind the lower middle of the windshield, just above the glareshield (its arm in the equipment list is a little behind that of the displays), held by a bracket from the glass. The case is full of
  // liquid; its window shows the edge of a turning card behind a fixed vertical line; the compensating screws are under the window and the deviation card hangs below
  { const X = 0.928, Y = 1.602, w = 0.066, h = 0.056, d = 0.05, P = new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)).setPosition(X - d / 2, Y, 0), put = (g) => g.applyMatrix4(P), wy = 0.006, ww = 0.045, wh = 0.03;
    const front = slab(round(0, 0, w, h, 0.013, 3), 0, -0.006, [round(0, wy, ww, wh, 0.006, 2)]), O = round(0, 0, w, h, 0.013, 3), hull = solid(outward(ringSoup([[1, -0.005], [1, -d * 0.62], [0.88, -d * 0.86], [0.6, -d]].map(([k, z]) => O.map(([x, y]) => [x * k, y * k, z])), false)), 50), back = slab(rect(0, 0, w - 0.004, h - 0.004), -0.0165);
    const R = 0.026, zc = -0.0305, N = 8, card = [], tick = []; for (let i = 0; i < N; i++) { const p = (k, y) => { const g = rad(-58 + (116 * k) / N); return [R * Math.sin(g), y, zc + R * Math.cos(g)]; }, y0 = wy - 0.013, y1 = wy + 0.011; card.push(...p(i, y0), ...p(i + 1, y0), ...p(i + 1, y1), ...p(i, y0), ...p(i + 1, y1), ...p(i, y1)); }
    for (let i = -5; i <= 5; i++) { const g = rad(i * 10 + 4), long = i % 3 === 0, t = 0.022, q = (dg, y) => [(R + 0.0004) * Math.sin(g + dg), y, zc + (R + 0.0004) * Math.cos(g + dg)], y1 = wy + 0.0105, y0 = y1 - (long ? 0.0115 : 0.0065); tick.push(...q(-t, y0), ...q(t, y0), ...q(t, y1), ...q(-t, y0), ...q(t, y1), ...q(-t, y1)); }
    const holder = slab(round(0, -0.0455, 0.062, 0.026, 0.003, 1), -0.004, -0.0065, []), paper = slab(rect(0, -0.0455, 0.055, 0.02), -0.0034), rows = [-0.0395, -0.0455, -0.0515].map((y) => slab(rect(0, y, 0.049, 0.0011), -0.003)), post = slab(rect(0, -0.0305, 0.014, 0.012), -0.0045, -0.0075);
    const glass = V(0.971, 1.6447, 0), gn = V(-0.595, -0.804, 0), arm = sweep([[X + 0.004, Y + 0.022, 0], [X + 0.014, Y + 0.031, 0], glass.clone().addScaledVector(gn, 0.004).toArray()], [0.009, 0.0035], [0, 0, 1], 8), foot = at(cyl(0.017, 0.017, 0.004, 14), 0, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), gn)).setPosition(glass.clone().addScaledVector(gn, 0.002)));
    detail("magnetic_compass", "windshield", [[merge([put(merge([front, hull, back, holder, post])), arm, foot]), M.panel], [put(solid(card, 60)), M.interior], [put(merge([solid(tick, 60), paper])), M.plate], [put(merge(rows)), M.interior],
      [put(slab(rect(0, wy, 0.0016, wh), -0.0025)), M.sys_oil], [put(merge([-1, 1].map((k) => turned(k * 0.011, -0.0185, [[0.0034, 0], [0.0034, 0.0016], [0, 0.0016]], 10)))), M.metal]], { system: "instruments", internal: true, seen: true, explode: [-0.2, 0, 0], look: [-1, 0.2, 0.35] }); }
}
