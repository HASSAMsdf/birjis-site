// node --test tests/sim/ : the aircraft as the pilot sees it from the seat (site/v2/flight/nose3d.js, nose_prop.js, nose_data.js).
//   - nose_data.js is what the site's own 3D model gives today (tools/flight/mk_nose.mjs --check), so every view shows the same aircraft
//   - the cowling's height against the pilot's eye: it shows over the windshield's lower edge, and the horizon and the runway stay
//     visible over it on the ground
//   - the wing is over the pilot's head, its strut goes down and in to the body, the main wheel stands outside the side window
//   - the flaps go down, the ailerons go against each other the right way
//   - the propeller: standing blades at 0 RPM, a widening fan, an even haze that cannot flicker; reduced motion
//   - nothing asks for a new picture while nothing moves (the held views sleep), and an even haze is not a reason to draw either
//   - the budget: two draw calls, few triangles
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { qFromEuler } from "../../sim/vec.js";
import { MEMORY, propLook } from "../../site/v2/flight/nose_prop.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url)), D2R = Math.PI / 180;
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const built = await createRequire(import.meta.url)("esbuild").build({ stdin: { contents: 'export * from "./site/v2/flight/nose3d.js"; export { NOSE } from "./site/v2/flight/nose_data.js"; export { TIMES } from "./site/v2/flight/world.js";', resolveDir: ROOT, loader: "js" },
  bundle: true, format: "esm", platform: "neutral", write: false, logLevel: "error", alias: { three: ROOT + "node_modules/three-v2/build/three.module.js" } });
const { createNose, unpack, NOSE, TIMES } = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const kin = (psi = 0, th = 0, ph = 0) => ({ pos_w: [0, 0, 0], q: qFromEuler(psi * D2R, th * D2R, ph * D2R), cg_s: [1, 0, 0] });
const out = (rpm = 0, flaps_deg = 0, aileron = 0) => ({ eng: { rpm }, flaps_deg, ctl: { aileron } });
const D = unpack(), EYE = P.v("ck.eye"), FLOOR = P.v("cabin.floor_h"), paint = (k) => NOSE.paint.findIndex((p) => p && p[0] === k), BONE = Object.fromEntries(NOSE.bones.map((k, i) => [k, i]));
const V = (i) => [D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2]];
// how far under (−) or over (+) the level horizon a point lies, seen from the eye, in degrees
const up = (p) => Math.atan2(p[1] - EYE[1], Math.hypot(p[0] - EYE[0], p[2] - EYE[2])) / D2R;
const fixed = [...D.bone.keys()].filter((i) => D.bone[i] === BONE.fixed);
const WS = [-P.v("panel.x") + P.v("windshield.base")[0], P.v("windshield.base")[1] - FLOOR];   // the windshield's lower edge: z, y

test("nose_data.js is what the site's 3D model gives", () => {
  assert.match(execFileSync("node", [ROOT + "tools/flight/mk_nose.mjs", "--check"], { encoding: "utf8" }), /as the model gives/);
});

test("the file unpacks to a sound mesh: unit normals, open air 0 … 1, the mirrored half", () => {
  const n = D.air.length, two = NOSE.runs.reduce((s, r) => s + r[2] * r[3], 0);
  assert.equal(D.pos.length, n * 3); assert.equal(D.index.length, (NOSE.tris + two) * 3); assert.ok(n < 65536);
  for (let i = 0; i < n; i++) { assert.ok(Math.abs(Math.hypot(D.nor[i * 3], D.nor[i * 3 + 1], D.nor[i * 3 + 2]) - 1) < 1e-6); assert.ok(D.air[i] > 0 && D.air[i] <= 1); assert.ok(D.bone[i] >= 0 && D.bone[i] < NOSE.bones.length); }
  assert.ok(D.index.every((i) => i < n));
  // a triangle's front (counter-clockwise) and its normals agree, mirrored or not
  let bad = 0;
  for (let t = 0; t < D.index.length; t += 3) { const [a, b, c] = [V(D.index[t]), V(D.index[t + 1]), V(D.index[t + 2])], u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = [0, 1, 2].map((k) => D.nor[D.index[t] * 3 + k] + D.nor[D.index[t + 1] * 3 + k] + D.nor[D.index[t + 2] * 3 + k]); if (f[0] * m[0] + f[1] * m[1] + f[2] * m[2] < 0) bad++; }
  assert.ok(bad <= D.index.length / 3 * 0.01, `${bad} triangles look the other way`);
  const side = (s) => fixed.filter((i) => D.pos[i * 3] * s > 1.5).length; assert.equal(side(1) > 50, true); assert.ok(side(-1) >= side(1), "the left wing has what the right one has (and the pitot tube)");
});

test("the cowling against the eye: over the windshield's lower edge, under the horizon, the runway in sight over it", () => {
  const cowl = fixed.filter((i) => { const p = V(i); return p[2] < WS[0] && Math.abs(p[0]) < 0.7 && p[1] < EYE[1]; });
  assert.ok(cowl.length > 60);
  const top = Math.max(...cowl.map((i) => up(V(i)))), edge = up([EYE[0], WS[1], WS[0]]);
  assert.ok(Math.abs(edge - -9.9) < 0.3, `the windshield's lower edge ${edge.toFixed(2)}°`);
  assert.ok(top > edge + 3 && top < -4.5, `the cowling's highest line ${top.toFixed(2)}°, over the edge at ${edge.toFixed(2)}° and under the horizon`);
  // standing level on the ground: the first metre of runway in sight over the cowling
  const h = EYE[1] + FLOOR, from = h / Math.tan(-top * D2R);
  assert.ok(from > 12 && from < 25, `the runway is seen from ${from.toFixed(1)} m on (eye ${h.toFixed(2)} m over the ground)`);
  // straight ahead of the pilot (not over the middle of the aircraft) no more is hidden than that
  const ahead = Math.max(...cowl.filter((i) => Math.abs(V(i)[0] - EYE[0]) < 0.12).map((i) => up(V(i)))); assert.ok(ahead <= top + 1e-9);
  // the propeller's tips reach over the horizon, its middle stays behind the cowling
  assert.ok(up([0, NOSE.hinge.prop[1] + P.v("prop.diameter") / 2, NOSE.hinge.prop[2]]) > 10); assert.ok(up(NOSE.hinge.prop.slice(0, 3)) < top);
  // the pieces of the stripes and paints are the model's: white paint first, the blades' own metal and their warning tips
  for (const k of ["paint", "prop", "tip", "rubber"]) assert.ok(paint(k) >= 0, k);
});

test("a high wing: over the head, its strut down and in to the body, the main wheel under the side window", () => {
  const wing = fixed.map(V).filter((p) => p[0] > 1.5 && p[1] > 1.1), wingLow = Math.min(...wing.map((p) => p[1]));
  assert.ok(wingLow + FLOOR > 1.7 && wingLow > EYE[1], `the wing's lowest point ${(wingLow + FLOOR).toFixed(2)} m over the ground, over the pilot's eye`);
  for (const id of ["strut.top", "strut.bottom"]) { const [x, y, h] = P.v(id), p = [y, h - FLOOR, x - P.v("panel.x")], d = Math.min(...fixed.map((i) => Math.hypot(...V(i).map((v, k) => v - p[k])))); assert.ok(d < 0.16, `${id}: something of the aircraft ${d.toFixed(2)} m from it`); }
  const low = fixed.map(V).filter((p) => p[0] > 0.9 && p[1] < 0.2); assert.ok(low.length > 40, "the wheel in its fairing outside the right window, below the sill");
  const x = low.map((p) => p[0]); assert.ok(Math.abs((Math.min(...x) + Math.max(...x)) / 2 - P.v("gear.track") / 2) < 0.35, "at the main wheels' track");
});

const nose = () => createNose({ P, quality: "high" });
const at = (N, bone, i) => { const e = N.group.children[0].material.uniforms.uBone.value[BONE[bone]].elements, p = V(i); return [0, 1, 2].map((r) => e[r] * p[0] + e[4 + r] * p[1] + e[8 + r] * p[2] + e[12 + r]); };
const tail = (bone) => [...D.bone.keys()].filter((i) => D.bone[i] === BONE[bone]).reduce((a, b) => (V(b)[2] > V(a)[2] ? b : a));   // its trailing edge
test("the flaps go down with the real angle; right aileron up and left down in a right turn", () => {
  const N = nose();
  N.update({ dt: 0.02, kin: kin(), out: out(0, 0, 0) });
  const f = tail("flap_r"), l = tail("flap_l"), ar = tail("ail_r"), al = tail("ail_l"), y0 = V(f)[1];
  assert.ok(Math.abs(at(N, "flap_r", f)[1] - y0) < 1e-6);
  assert.equal(N.update({ dt: 0.02, kin: kin(), out: out(0, 30, 1) }), true);
  const drop = y0 - at(N, "flap_r", f)[1], lever = Math.hypot(V(f)[1] - NOSE.hinge.flap_r[1], V(f)[2] - NOSE.hinge.flap_r[2]);
  assert.ok(drop > 0.35 * lever && drop < 0.75 * lever, `the flap's edge ${drop.toFixed(3)} m down`); assert.ok(Math.abs(at(N, "flap_l", l)[1] - at(N, "flap_r", f)[1]) < 0.002, "both the same");
  assert.ok(at(N, "ail_r", ar)[1] > V(ar)[1] + 0.02, "the right aileron up"); assert.ok(at(N, "ail_l", al)[1] < V(al)[1] - 0.01, "the left one down");
  N.dispose();
});

test("the propeller: blades at 0 RPM, a fan, then an even haze; reduced motion never shows a moving fan", () => {
  assert.deepEqual(propLook(0, 1 / 60).disc, false);
  const even = 60 / (2 * MEMORY); assert.equal(Math.round(even), 375);
  assert.ok(propLook(120, 1 / 60).smear < Math.PI && propLook(120, 1 / 60).disc);
  for (const rpm of [380, 600, 700, 1000, 2400, 2700]) for (const dt of [0, 1 / 240, 1 / 60, 1 / 10]) assert.equal(propLook(rpm, dt).smear, Math.PI, `${rpm} RPM: the same all round, on any screen`);
  for (let rpm = 5, last = 0; rpm < 400; rpm += 5) { const s = propLook(rpm, 1 / 60).smear; assert.ok(s >= last); last = s; }
  assert.ok(propLook(700, 0).gain > propLook(2400, 0).gain, "a little stronger at idle than at full speed");
  for (const rpm of [1, 60, 300, 2400]) assert.equal(propLook(rpm, 1 / 60, true).smear, Math.PI);
  assert.equal(propLook(60, 0, true).gain, propLook(2400, 0, true).gain);
  assert.equal(propLook(0, 0, true).disc, false, "the standing blades stand with reduced motion too");
});

test("nothing moves, nothing is drawn: a cold cockpit and a steady engine let the held views sleep", () => {
  const N = nose(), up60 = (o, k = kin()) => N.update({ dt: 1 / 60, kin: k, out: o });
  assert.equal(up60(out(0)), true, "the first picture"); assert.equal(N.stats().disc, false); assert.equal(N.stats().drawCalls, 1);
  for (let i = 0; i < 5; i++) assert.equal(up60(out(0)), false, "cold: sleeps");
  assert.equal(up60(out(120)), true); assert.equal(up60(out(120)), true, "a fan turns"); assert.equal(N.stats().drawCalls, 2);
  assert.equal(N.update({ dt: 0, kin: kin(), out: out(120) }), false, "paused: it stands");
  up60(out(2400)); assert.equal(up60(out(2400)), false, "an even haze needs no new picture"); assert.equal(up60(out(2405)), false);
  assert.equal(up60(out(2400), kin(0, 2, 0)), true, "the light turns with the aircraft"); assert.equal(up60(out(2400), kin(0, 2, 0)), false);
  assert.equal(up60(out(0), kin(0, 2, 0)), true, "it stops: the blades again"); assert.equal(N.stats().disc, false); assert.equal(up60(out(0), kin(0, 2, 0)), false);
  N.setTime("night"); assert.equal(up60(out(0), kin(0, 2, 0)), true); N.setQuality("low"); assert.equal(up60(out(0), kin(0, 2, 0)), true); assert.equal(up60(out(0), kin(0, 2, 0)), false);
  N.dispose();
  const R = createNose({ P, quality: "low", reducedMotion: true }); R.update({ dt: 1 / 60, kin: kin(), out: out(60) });
  assert.equal(R.update({ dt: 1 / 60, kin: kin(), out: out(200) }), false, "reduced motion: the haze stands still");
  const shade = (n) => n.group.getObjectByName("own-propeller-blur").material.uniforms.uShade.value;
  assert.equal(shade(R).y, 0, "reduced motion: no turning shade on it"); R.dispose();
  const M = nose(), run = (rpm, n = 30) => { const a = shade(M).x; for (let i = 0; i < n; i++) M.update({ dt: 1 / 60, kin: kin(), out: out(rpm) }); return a - shade(M).x; };
  M.update({ dt: 1 / 60, kin: kin(), out: out(700) }); const slow = run(700), fast = run(2600, 20);
  assert.ok(shade(M).y > 0 && slow > 0 && fast > slow, `the shades go round clockwise, faster with the RPM: ${slow.toFixed(2)}, ${fast.toFixed(2)} rad`); M.dispose();
});

test("a new time of day turns the sun on an aircraft that stands still too", () => {
  const u = (n) => n.group.children[0].material.uniforms.uSunCk.value.toArray(), sheen = (n) => n.group.getObjectByName("own-propeller-blur").material.uniforms.uSheen.value.toArray();
  const N = nose(), k = { kin: kin(), out: out(0) };
  N.setTime("day"); N.update(k); const day = u(N);
  N.setTime("dusk"); N.update({ out: out(0) }); assert.equal(N.update(k), true); assert.equal(N.update(k), false);
  const M = nose(); M.setTime("dusk"); M.update(k);
  assert.deepEqual(u(N), u(M)); assert.deepEqual(sheen(N), sheen(M)); assert.notDeepEqual(u(N), day);
  N.dispose(); M.dispose();
});

test("the light is the outside's own (world.js TIMES); the budget: two draw calls, few triangles, one small file", () => {
  const N = nose(), U = N.group.children[0].material.uniforms;
  for (const t of Object.keys(TIMES)) { N.setTime(t); N.update({ kin: kin(), out: out(0) }); assert.equal(U.uZen.value.getHexString(), TIMES[t].zenith.replace("#", "").toLowerCase()); }
  let draws = 0; N.group.traverse((o) => { if (o.isMesh) draws++; });
  assert.equal(draws, 2); assert.ok(D.index.length / 3 < 3500, `${D.index.length / 3} triangles`);
  assert.ok(fs.statSync(ROOT + "site/v2/flight/nose_data.js").size < 28000);
  N.dispose();
});
