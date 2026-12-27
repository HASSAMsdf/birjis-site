// The small parts of the fuel injection: the inside of the fuel/air control unit, the flow divider, the injector lines, the nozzles, the fuel flow sensor (docs/PARTS-3D-HOWTO.md). forms.js holds the drawing tools; points are given from the middle of the engine.
// The bodies they stand in are in fuel.js, whose numbers these must follow. What each one looks like and in what order they lie: the powerplant handbook, chapter 2, figures 2-30 to 2-38 (pp. 2-21 to 2-24) and 2-45 (p. 2-28);
// the flow sensor: the airframe handbook, chapter 14, figures 14-80 and 14-81, and its place on this aircraft the NAV III manual, pp. 7-31, 7-36 and the weight table of section 6.
// A thickness, a number of holes or the length of a stem below is a choice of the picture, not a dimension of the aircraft.
import { forms } from "./forms.js";
import { UNIT, DIVY } from "./fuel.js";
export function servo(K) {
  const { M, rad, lerp, at, box, CYL, EY, detail, sweep, solid, outward, ringSoup, add, unit, along, turn, bolt, pipe, bar, rr, Y, Z, slab, E } = forms(K);
  const AMBER = K.sys("fuel"), UPX = [1, 0, 0], RT = [0, 0, 1], LT = [0, 0, -1], UP = [0, 1, 0], DN = [0, -1, 0];
  const F = [0.05, -0.27, 0], f = (x, y, z) => add(F, [x, y, z]);   // the middle of the control unit: its bore fore and aft (radius 0.0285, x -0.05 to 0.05), the air enters in front; the regulator on its right, the metering block on its left
  // the cloth of a round screen about its own y axis, from h0 to h1: small dark squares just off its surface
  const cloth = (r, h0, h1, rows, n, k = 0.6) => { const T = [], dh = (h1 - h0) / rows, da = (2 * Math.PI) / n; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = i * da, h = h0 + (j + 0.5) * dh, v = (g, u) => [r * Math.cos(g), u, r * Math.sin(g)], p = (da * k) / 2, q = (dh * k) / 2, A = v(a - p, h - q), B = v(a - p, h + q), C = v(a + p, h + q), D = v(a + p, h - q); T.push(...A, ...B, ...C, ...A, ...C, ...D); }
    return solid(T, 20); };
  // a coiled spring about its own y axis: from radius r0 at h0 to radius r1 at h1, its wire three-sided
  const coil = (r0, r1, h0, h1, turns, w, k = 8) => sweep(Array.from({ length: turns * k + 1 }, (_, i) => { const g = (i / k) * 2 * Math.PI, t = i / (turns * k), r = lerp(r0, r1, t); return [r * Math.cos(g), lerp(h0, h1, t), r * Math.sin(g)]; }), [w, w], [0, 1, 0], 3);
  // a flat dark mark, seen from both sides: the hole of a screw in a diaphragm, a port in a valve
  const spot = (p, d, r, t, n = 6) => turn([[0, -t], [r, -t], [r, t], [0, t]], p, d, n);
  // a round sheet with one fold in it, so that its middle can move: r0 the hole in its middle, ra to rb the fold, r1 the clamped edge, h its height, e the fold's height, t half its thickness
  const sheet = (r0, ra, rb, r1, h, e, t) => { const rm = (ra + rb) / 2; return [[r0, h - t], [ra, h - t], [rm, h + e - t], [rb, h - t], [r1, h - t], [r1, h + t], [rb - t, h + t], [rm, h + e + t], [ra + t, h + t], [r0, h + t]]; };

  // ===== in the bore, from the front: the venturi, a sleeve that reaches from the mouth back to the throttle and narrows the bore, with the slot at its throat where the low pressure is taken; the impact tubes, one from each side and one from below as in the photo of figure 2-32, which come through
  // the sleeve and lean against the air that comes in, their ends cut across so that the holes face it; behind the sleeve the throttle plate. All three are taken out through the mouth, one after another
  { const one = (g) => { const er = [0, Math.sin(rad(g)), Math.cos(rad(g))], et = [0, Math.cos(rad(g)), -Math.sin(rad(g))], q = (x, r) => add(f(x, 0, 0), er, r), tip = q(0.0415, 0.0112), root = q(0.027, 0.026), d = unit(add(tip, root, -1)), e = unit([-(er[1] * d[1] + er[2] * d[2]), er[1] * d[0], er[2] * d[0]]), n = 10;
      // a ring of the tube: its radius, how far behind its end; at the end the cut stands across the bore, not across the tube
      const loop = (r, back, cut = true) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, o = e.map((v, k) => (v * Math.cos(a) + et[k] * Math.sin(a)) * r); return add(add(tip, o), d, -back - (cut ? o[0] / d[0] : 0)); }), L = Math.hypot(...add(tip, root, -1));
      return [solid(outward(ringSoup([loop(0.0023, L, false), loop(0.0023, 0), loop(0.0017, 0), loop(0.0017, 0.0035)], true, false)), 40), turn([[0, 0], [0.0018, 0], [0.0018, 0.0004], [0, 0.0004]], add(tip, d, -0.0062), d, 8)]; }, L = [0, 180, 270].map(one);
    detail("servo_impact_tubes", "fuel_air_control_unit", [[E(L.map((l) => l[0])), M.metal], [E(L.map((l) => l[1])), M.dark]], { system: "fuel", internal: true, explode: [0.2, 0, 0], look: [1, 0.35, 0.55] }); }
  { const sleeve = turn([[0.0277, 0.0494], [0.0268, 0.0494], [0.0254, 0.039], [0.0231, 0.0265], [0.0221, 0.0192], [0.0221, 0.0168], [0.0232, 0.0085], [0.0263, -0.0055], [0.0277, -0.0055], [0.0277, 0.0494]], F, UPX, 24, 30);
    const slot = turn([[0.022, 0.0171], [0.022, 0.0189], [0.0225, 0.018], [0.022, 0.0171]], F, UPX, 24);
    detail("servo_venturi", "fuel_air_control_unit", [[E(sleeve), M.metal], [E(slot), M.dark]], { system: "fuel", internal: true, explode: [0.14, 0, 0], look: [1, 0.35, 0.6] }); }
  { const p = f(UNIT.TX, 0, 0), g = rad(14), n = [Math.cos(g), 0, Math.sin(g)], screws = [-1, 1].map((s) => turn([[0.0032, 0.0012], [0.0032, 0.0046], [0.0022, 0.0054], [0, 0.0054]], add(p, [0, 0.0115 * s, 0]), n, 10));   // nearly closed, as the engine idles. Of the shaft only what lies across the bore: the rest is in the unit's wall and under it, with the lever (fuel.js)
    detail("throttle_plate", "fuel_air_control_unit", [[E([turn([[0, -0.0011], [0.0273, -0.0011], [0.0273, 0.0011], [0, 0.0011]], p, n, 28), screws]), M.metal], [E(bar(add(p, [0, 0.0281, 0]), add(p, [0, -0.0281, 0]), 0.0037, 12, [1, 0, 0.01])), M.dark]], { system: "fuel", internal: true, explode: [0.09, 0, 0], look: [1, 0.35, 0.75] }); }

  // ===== in the round regulator on the right, along one axis from the bore outward: the ball valve on its seat, the fuel diaphragm, the air diaphragm with the light spring that holds the valve a little open at idle.
  // The cover comes off to the right and they follow it one after another
  { const ballV = turn([[0, 0.0306], [0.0019, 0.0311], [0.0032, 0.0324], [0.0036, 0.0341], [0.0032, 0.0358], [0.002, 0.0369], [0.002, 0.0374], [0.0042, 0.0377], [0.0042, 0.0385], [0.0017, 0.0385], [0.0017, 0.0462], [0, 0.0462]], F, RT, 12), nut = turn([[0.0017, 0.0434], [0.0036, 0.0434], [0.0036, 0.045], [0.0017, 0.045]], F, RT, 6);
    const seat = turn([[0.0023, 0.0292], [0.0104, 0.0292], [0.0104, 0.0308], [0.0122, 0.0308], [0.0122, 0.0326], [0.0058, 0.0326], [0.0033, 0.0322], [0.0023, 0.0311], [0.0023, 0.0292]], F, RT, 18);
    detail("servo_ball_valve", "fuel_air_control_unit", [[E([ballV, nut]), M.metal], [E(seat), M.dark]], { system: "fuel", internal: true, explode: [0, 0, 0.07], look: [1, 0.3, 0.25] }); }   // looked at from the side: from the front its seat and collar would hide the ball
  const HOLES = (z) => [0, 1, 2, 3, 4].map((i) => { const g = rad(22.5 + 72 * i); return spot(f(0.0315 * Math.cos(g), 0.0315 * Math.sin(g), z), RT, 0.0021, 0.0007, 6); });   // where the five screws of the drum go through (fuel.js)
  { const P = turn(sheet(0.0148, 0.0168, 0.0232, 0.0342, 0.0404, -0.0024, 0.0005), F, RT, 18), plate = turn([[0.0019, 0.0387], [0.0165, 0.0387], [0.0165, 0.042], [0.0056, 0.042], [0.0056, 0.0431], [0.0019, 0.0431]], F, RT, 14);
    detail("servo_fuel_diaphragm", "fuel_air_control_unit", [[E(P), M.tip], [E(plate), M.metal], [E(HOLES(0.0404)), M.dark]], { system: "fuel", internal: true, explode: [0, 0, 0.11], look: [0.75, 0.5, 1] }); }
  { const P = turn(sheet(0.019, 0.0212, 0.027, 0.0342, 0.0468, 0.0018, 0.0005), F, RT, 18), plate = turn([[0.0019, 0.0455], [0.0209, 0.0455], [0.0209, 0.048], [0.0046, 0.048], [0.0046, 0.0494], [0, 0.0494]], F, RT, 16);
    detail("servo_air_diaphragm", "fuel_air_control_unit", [[E(P), M.rubber], [E([plate, along(coil(0.0078, 0.0078, 0.0486, 0.0608, 2.5, 0.0008), F, RT)]), M.metal]], { system: "fuel", internal: true, explode: [0, 0, 0.16], look: [0.75, 0.5, 1] }); }

  // ===== in the metering block on the left: the mixture valve, a plate that turns with its spindle and lever and covers more or less of the way to the jet above it, with the spring that presses it up and the bushing that seals the
  // spindle, drawn out downward (the idle valve comes into the same bore from the top: its lever and its link to the throttle's shaft are in fuel.js); and the inlet screen, a long closed finger behind the fitting where the fuel comes in
  // (figure 2-47 has that fitting and the screen parallel to the spindles; here they lie along the bore, because the line of fuel.js comes from behind)
  { const c = f(UNIT.MX, 0, UNIT.MZ), edge = Array.from({ length: 22 }, (_, i) => { const g = (i / 22) * 360, r = g < 25 || g > 170 ? 0.0102 : lerp(0.0052, 0.0096, (g - 25) / 145); return [c[0] + r * Math.cos(rad(g + 150)), c[2] + r * Math.sin(rad(g + 150))]; });
    detail("servo_mixture_valve", "fuel_air_control_unit", [[E([slab(Y, edge, c[1] - 0.0014, c[1] - 0.0036), turn([[0.0062, 0.0036], [0.0062, 0.0062], [0.0034, 0.0062], [0.0034, 0.0384], [0, 0.0384]], c, DN, 12), along(coil(0.0084, 0.0084, 0.0045, 0.0172, 3, 0.0009), c, DN)]), M.metal],
      [E(turn([[0.0034, 0.018], [0.0102, 0.018], [0.0102, 0.0203], [0.0108, 0.0215], [0.0102, 0.0227], [0.0102, 0.0255], [0.0034, 0.0255]], c, DN, 14)), M.dark]], { system: "fuel", internal: true, explode: [0, -0.1, 0], look: [0.55, 0.5, -1] }); }
  { const p = f(-0.034, 0.0068, -0.0478), one = turn([[0.0034, 0.003], [0.0034, 0], [0.0062, 0], [0.0062, 0.0036], [0.0046, 0.0042], [0.0046, 0.0385], [0.0036, 0.0405], [0.0012, 0.0445], [0, 0.0448]], p, UPX, 14);
    detail("servo_inlet_screen", "fuel_air_control_unit", [[E(one), M.metal], [E([along(cloth(0.00472, 0.0052, 0.0378, 12, 14, 0.66), p, UPX), turn([[0, 0.0022], [0.0036, 0.0022], [0.0036, 0.0026], [0, 0.0026]], p, UPX, 8)]), M.dark]], { system: "fuel", internal: true, explode: [-0.1, 0, 0], look: [-0.6, 0.5, -1] }); }

  // ===== the flow divider on top of the engine: under its cover the diaphragm, clamped round its edge, with the spring that pushes it down; under the middle of it the valve that slides in the body. The fuel comes up through the inside of
  // the valve and leaves by the groove round it, level with the four outlets. The cover comes off upward, then the diaphragm, then the valve
  const D = [0, DIVY, 0];
  { const P = turn(sheet(0.0072, 0.0115, 0.0175, 0.0252, 0.0117, 0.0016, 0.0004), D, UP, 20), plate = turn([[0, 0.0106], [0.0085, 0.0106], [0.0085, 0.0128], [0.0036, 0.0128], [0.0036, 0.0138], [0, 0.0138]], D, UP, 12);
    detail("divider_diaphragm", "fuel_distribution_valve", [[E(P), M.tip], [E([plate, along(coil(0.0066, 0.0052, 0.0133, 0.0182, 2.5, 0.0006), D, UP)]), M.metal]], { system: "fuel", internal: true, explode: [0, 0.15, 0], look: [0.7, 0.6, 1] }); }
  { const v = turn([[0.003, -0.0052], [0.003, -0.0078], [0.0056, -0.0078], [0.0056, -0.0016], [0.004, -0.0008], [0.004, 0.0034], [0.0056, 0.0042], [0.0056, 0.0078], [0.008, 0.0084], [0.008, 0.0102], [0, 0.0102]], D, UP, 18, 30), bore = turn([[0, -0.0055], [0.0032, -0.0055], [0.0032, -0.005], [0, -0.005]], D, UP, 10);
    const out = [45, 135, 225, 315].map((g) => spot(add(D, [0.0039 * Math.cos(rad(g)), 0.0013, 0.0039 * Math.sin(rad(g))]), [Math.cos(rad(g)), 0, Math.sin(rad(g))], 0.0012, 0.0004, 6));
    detail("divider_plunger", "fuel_distribution_valve", [[E(v), M.metal], [E([bore, out]), M.dark]], { system: "fuel", internal: true, explode: [0, 0.09, 0], look: [0.8, 0.25, 1] }); }

  // ===== from the flow divider a thin line to each nozzle: over the edge of the case, above the cylinders, down behind the upper plug and into the nozzle's cone, a nut at each end
  const DY = D[1] + 0.0015, DIV = (g, r) => [r * Math.cos(rad(g)), DY, r * Math.sin(rad(g))], OUT = [40, 140, 220, 320];   // as in fuel.js: the height of the fittings, a point round the divider, its four outlets
  const ND = [-Math.SQRT1_2, Math.SQRT1_2, 0], NT = 0.0265, NZ = CYL.map(([x, s]) => [[x - 0.0661, 0.0661, 0.313 * s], s]), NP = (p, l) => add(p, ND, l);   // the nozzles: the way out of the head, their length above the thread, their places
  { const L = NZ.map(([n, s]) => { const g = OUT[(s > 0 ? 0 : 2) + ((n[0] > 0) === (s > 0) ? 0 : 1)]; return { g, n, pts: [DIV(g, 0.0325), DIV(g, 0.046), [n[0] * 0.5, DY - 0.001, 0.115 * s], [n[0] * 0.85, 1.503 - EY, 0.205 * s], ...[[0.0165, 0.023, 0.252], [0.0165, 0.011, 0.283], [0.0145, 0, 0.302], [0.006, 0, 0.3125], [-0.003, 0, 0.313]].map(([l, u, z]) => add(NP([n[0], n[1], z * s], NT + l), [0, u, 0]))] }; });
    detail("injector_line", "fuel_distribution_valve", [[E(L.map((l) => pipe(l.pts, 0.0024, 13, 4))), AMBER], [E(L.map(({ g, n }) => [bolt(DIV(g, 0.0322), DIV(g, 1).map((v, i) => (i === 1 ? 0 : v)), 0.0052, 0.0075), bolt(NP(n, NT - 0.0055), ND, 0.0052, 0.0085)])), M.metal]], { system: "fuel", internal: true, explode: [0, 0.16, 0], look: [0.45, 0.8, 0.9] }); }

  // ===== in each nozzle: the screen inside the shroud, which keeps dirt out of the holes where the nozzle takes in air, and the calibrated insert in its upper end, through whose hole the fuel must pass
  { const one = ([p]) => [turn([[0.0061, 0.0047], [0.0067, 0.0047], [0.0067, 0.0162], [0.0061, 0.0162], [0.0061, 0.0047]], p, ND, 10), along(cloth(0.0068, 0.005, 0.0158, 3, 10, 0.62), p, ND)], L = NZ.map(one);
    detail("nozzle_air_screen", "fuel_injection_nozzle", [[E(L.map((l) => l[0])), M.metal], [E(L.map((l) => l[1])), M.dark]], { system: "fuel", internal: true, explode: [-0.07, 0.07, 0], look: [-0.2, 0.6, 1] }); }
  { const one = ([p]) => [turn([[0, 0.0135], [0.0019, 0.0135], [0.0019, 0.0175], [0.003, 0.0184], [0.003, 0.0234], [0.0014, 0.0234], [0.0009, 0.0222]], p, ND, 9), turn([[0.0011, 0.0221], [0.0011, 0.0224], [0, 0.0224]], p, ND, 6)], L = NZ.map(one);
    detail("nozzle_restrictor", "fuel_injection_nozzle", [[E(L.map((l) => l[0])), M.metal], [E(L.map((l) => l[1])), M.dark]], { system: "fuel", internal: true, explode: [-0.12, 0.12, 0], look: [-0.5, 0.75, 0.9] }); }

  // ===== the fuel flow sensor of the aircraft with the screens: a small body in the line from the control unit to the flow divider, on its way up between the two cylinders of the left side; the little turbine is in its round middle,
  // the pickup and its wires under the black cover on the outside
  { const S = [0.0645, 0.045, -0.1528], s = (x, y, z) => add(S, [x, y, z]), body = turn([[0, -0.0125], [0.0155, -0.0125], [0.0168, -0.0112], [0.0168, 0.0078], [0, 0.0078]], S, LT, 14), ends = [-1, 1].map((k) => [turn([[0.0092, 0.012], [0.0092, 0.0235], [0.0082, 0.0245], [0.0062, 0.0245]], S, [0, k, 0], 12), bolt(s(0, 0.0245 * k, 0), [0, k, 0], 0.0072, 0.0085)]);
    const ears = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [turn([[0, -0.0062], [0.0046, -0.0062], [0.0046, 0.011], [0, 0.011]], s(0.0148 * a, 0.0122 * b, 0), LT, 8), bolt(s(0.0148 * a, 0.0122 * b, -0.011), LT, 0.0034, 0.0026)]);
    const cap = slab(Z, rr(S[0], S[1], 0.0118, 0.0105, 0.0035), S[2] - 0.0078, S[2] - 0.0152), wires = [[-1, 0, 1].map((k) => pipe([s(0.0035 * k, -0.009, -0.0118), s(0.0035 * k, -0.0165, -0.0122), s(0.0032 * k, -0.0265, -0.0135), s(0.0028 * k, -0.036, -0.0135)], 0.0011, 3, 4)), at(box(0.0112, 0.0125, 0.0058), ...s(0, -0.0405, -0.0135))];
    detail("fuel_flow_sensor", "fuel_distribution_valve", [[E([body, ends, ears]), M.metal], [E([cap, wires]), M.rubber]], { system: "fuel", internal: true, explode: [0, 0.16, -0.05], look: [-0.45, 0.45, -1] }); }
}
