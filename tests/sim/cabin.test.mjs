// node --test tests/sim/ : the cabin round the pilot (site/v2/flight/glare.js, cabin3d.js, hardware3d.js, mats3d.js), without a browser:
//   - the padded glareshield leaves the runway in sight at least as well as the windshield's lower edge does, and hangs over no control
//   - turning the head there is no hole: every look that does not leave through a window meets a surface
//   - sound meshes, and few triangles: half as many or fewer on "low"
//   - the light: the sun comes from the side it has in the world whatever the heading, the pitch and the bank, one cheap call that asks for a
//     new picture only when it moved; the footwell and the room under the hood are darker than the place by the window; left is as right
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { qFromEuler } from "../../sim/vec.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url)), D2R = Math.PI / 180, J = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const built = await createRequire(import.meta.url)("esbuild").build({ stdin: { contents: `export * from "./site/v2/flight/glare.js"; export * from "./site/v2/flight/mats3d.js"; export { buildCabin } from "./site/v2/flight/cabin3d.js";
  export { buildHardware } from "./site/v2/flight/hardware3d.js"; export { createLayout } from "./site/v2/flight/layout.js"; export { TIMES } from "./site/v2/flight/world.js"; export { Group } from "three";`, resolveDir: ROOT },
  bundle: true, format: "esm", platform: "neutral", write: false, logLevel: "error", alias: { three: ROOT + "node_modules/three-v2/build/three.module.js" } });
const { glareSurface, createMats, bakeSky, cabinSight, buildCabin, buildHardware, createLayout, TIMES, Group } = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const P = makeParams(J("data/c172s-training-values.json")), v = (k) => P.v(k), floor = v("cabin.floor_h"), lead = v("wing.root_le_x") - v("panel.x");
const WING = [v("wing.chord_line_h") - floor, lead, lead + v("wing.chord_root"), v("wing.tip_end_y")];
const layouts = ["2017-2022", "2023+"].map((variant) => createLayout(P, J("data/cockpit-controls.json"), { variant })), L = layouts[0], C = L.cabin, S = glareSurface(C), EYE = L.eye;
const build = (level) => { const mats = createMats({ cabin: C, level, wing: WING }), cab = buildCabin({ L, group: new Group(), G: (g) => g, mats }), hw = buildHardware({ L, G: (g) => g, mats, depth: v("ck.bezel_depth"), housing: { hour_meter: 0.02 }, onPlane: (reg, a, b, z) => { const t = L.toCockpit(a, b, reg); return t.p.map((q, i) => q + t.n[i] * z); } }); return { mats, cab, hw, meshes: [cab.shell, cab.furniture, cab.glass, hw.common, ...Object.values(hw.variants)] }; };
const high = build("high"), low = build("low"), tris = (m) => m.geometry.index.count / 3;

test("the glareshield: the runway shows over it as well as over the windshield's lower edge, everywhere", () => {
  const under = (p) => Math.atan2(EYE[1] - p[1], Math.hypot(p[0] - EYE[0], p[2] - EYE[2])) / D2R;
  for (let i = -20; i <= 20; i++) { const x = (i / 20) * C.hood.half; assert.ok(under(S.edge(x, EYE)) >= under([x, C.wsBase[1], C.wsBase[0]]) - 1e-6, `at x ${x.toFixed(2)}`); }
  // nearly flat in the middle, round shoulders that come down at both ends, over the edge of the panel
  assert.ok(S.y(0, 0) - S.y(C.hood.half / 2, 0) < 0.02 && S.y(0, 0) - S.y(C.hood.half * 0.97, 0) > 0.05); assert.ok(C.glareLip > 0.05);
});

test("the glareshield hangs over no control of the panel, in either variant", () => {
  const low = (x) => S.y(x, 0) - C.hood.roll - 0.04;   // the padding's lower edge at the panel's face (cabin3d.js)
  for (const l of layouts) for (const c of l.rows) {
    if (!c.at || c.mount === "glareshield") continue;
    const q = l.corners(c).slice(0, 4); if (!q.every((p) => Math.abs(p[2]) < 0.03 && p[1] > C.hood.endY)) continue;
    if (/compass|aoa/.test(c.id)) continue;   // they stand at the hood, in front of it
    for (const p of q) assert.ok(p[1] < low(p[0]) + 0.012, `${c.id}: ${p.map((a) => a.toFixed(3))} is behind the padding (${low(p[0]).toFixed(3)})`);
  }
});

test("no hole: every look from the pilot's eye that does not leave through a window meets a surface of the cabin or the panel", () => {
  const T = []; for (const m of [high.cab.shell, high.cab.furniture]) { const p = m.geometry.attributes.position, ix = m.geometry.index; for (let i = 0; i < ix.count; i += 3) T.push([0, 1, 2].map((k) => [p.getX(ix.getX(i + k)), p.getY(ix.getX(i + k)), p.getZ(ix.getX(i + k))])); }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const E = T.map(([a, b, c]) => { const u = sub(b, a), w = sub(c, a), s = sub(EYE, a), q = cross(s, u); return { u, w, s, q, t: dot(w, q) }; });
  const hit = (d) => E.some((e) => { const h = cross(d, e.w), k = dot(e.u, h); if (Math.abs(k) < 1e-12) return false; const a = dot(e.s, h) / k, b = dot(d, e.q) / k; return a >= -1e-6 && b >= -1e-6 && a + b <= 1 + 1e-6 && e.t / k > 1e-4; });
  // the windows alone: the plain boxes that stand for the seats in cabinSight are a little bigger than the rounded seats
  const see = cabinSight({ ...C, seat: { ...C.seat, w: 0, depth: 0 }, rearSeat: { ...C.rearSeat, w: 0 } }, WING), out = (d) => see(...EYE, ...d) > 0, n = 1500, miss = []; let seen = 0;
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963, d = [r * Math.cos(a), y, r * Math.sin(a)];
    const t = -EYE[2] / d[2], at = [EYE[0] + d[0] * t, EYE[1] + d[1] * t]; if (d[2] < 0 && Math.abs(at[0]) < C.hood.half && at[1] < C.hood.lipY) continue;   // the panel and what is under it: cockpit3d.js
    // near a window's edge the plain planes of cabinSight and the real shape differ a little
    if ([[0, 0, 0], [0.09, 0, 0], [-0.09, 0, 0], [0, 0.09, 0], [0, -0.09, 0], [0, 0, 0.09], [0, 0, -0.09]].some((o) => out(d.map((q, k) => q + o[k])))) continue;
    seen++; if (!hit(d)) miss.push(d.map((q) => +q.toFixed(2)));
  }
  assert.ok(seen > 700, `${seen} looks at a surface`); assert.deepEqual(miss, []);
});

test("sound meshes within the budget; half as many triangles or fewer on low", () => {
  for (const q of [high, low]) for (const m of q.meshes) { const { position: p, normal: nr } = m.geometry.attributes;
    for (let i = 0; i < p.count; i++) { assert.ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)), m.name); assert.ok(Math.abs(Math.hypot(nr.getX(i), nr.getY(i), nr.getZ(i)) - 1) < 1e-3, `${m.name}: a normal's length`); } }
  const sum = (q) => q.meshes.reduce((s, m) => s + tris(m), 0), a = sum(high), b = sum(low);
  assert.ok(a < 32000, `high ${a}`); assert.ok(b < 16000 && b <= a / 1.8, `low ${b}`);
  assert.ok(high.cab.furniture.castShadow && !low.mats.lights(new Group()).sun.castShadow);
});

test("the sun over the cabin comes from its side in the world, whatever the aircraft's attitude", () => {
  const { mats } = high, sun = mats.lights(new Group()).sun, [, , el, az] = TIMES.day.sun; mats.setTime("day");
  const from = (psi, th = 0, ph = 0) => { const moved = mats.sun({ q: qFromEuler(psi * D2R, th * D2R, ph * D2R), pos_w: [0, 0, 0] }), d = sun.position.clone().sub(sun.target.position).normalize(); return { moved, d: [d.x, d.y, d.z] }; };
  const near = (a, b) => a.forEach((q, i) => assert.ok(Math.abs(q - b[i]) < 6e-3, `${a.map((x) => x.toFixed(3))} is not ${b.map((x) => x.toFixed(3))}`)), ce = Math.cos(el * D2R), se = Math.sin(el * D2R);
  near(from(az).d, [0, se, -ce]);              // flying at the sun: straight ahead
  near(from(az - 90).d, [ce, se, 0]);          // on the right
  near(from(az, 20).d, [0, Math.sin((el - 20) * D2R), -Math.cos((el - 20) * D2R)]);     // the nose up: it stands lower in the windshield
  near(from(az, 0, 30).d, [-se * Math.sin(30 * D2R), se * Math.cos(30 * D2R), -ce]);    // banked to the right: it goes to the left
  assert.equal(from(40).moved, true); assert.equal(from(40).moved, false); assert.equal(from(40.05).moved, false); assert.equal(from(45).moved, true);
});

test("the light of the sky: dark in the footwell and behind the hood, bright by the window, the same left and right", () => {
  const s = bakeSky(C, WING), [nx, ny, nz] = s.size, at = (x, y, z) => { const q = [x, y, z].map((a, k) => Math.min(s.size[k] - 1, Math.max(0, Math.floor(((a - s.lo[k]) / s.span[k]) * s.size[k])))); return s.data[((q[2] * ny + q[1]) * nx + q[0]) * 4]; };
  const window = at(-0.45, 0.95, 0.7), foot = at(-0.25, 0.1, -0.1), back = at(-0.25, 0.25, 1.35);
  assert.ok(window > 2 * foot, `by the window ${window}, in the footwell ${foot}`); assert.ok(window > 1.5 * back, `behind the seats ${back}`);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) assert.equal(s.data[((k * ny + j) * nx + i) * 4], s.data[((k * ny + j) * nx + nx - 1 - i) * 4]);
});
