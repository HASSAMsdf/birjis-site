// node --test tests/sim/ : four small parts of the site's 3D model that only make sense if they fit the parts they work with (site/v2/viewer/parts/valvetrain.js, gear.js, cables.js).
//   - the rotator cap sits on the exhaust valve alone, ends as high as the tip of the intake valve, and goes with its valve through the whole turn of the camshaft
//   - the metering pin stays inside the hole of the orifice while the piston moves, and the ring round it only grows narrower as the strut is pushed in
//   - a chain lies over the sprocket of each control column, and a cable begins at each of its four ends: nothing hangs in the air
//   - a return spring reaches from each rudder bar to the wall ahead
// Lengths in metres. The numbers here are how exactly the drawing has to fit, not values of the aircraft.
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const built = await esbuild.build({
  stdin: { contents: 'export * as THREE from "three"; export { buildC172 } from "./site/v2/viewer/model.js"; export { CORE } from "./site/v2/viewer/parts/engine.js";', resolveDir: ROOT, loader: "js" },
  absWorkingDir: ROOT, bundle: true, write: false, format: "esm", platform: "node", alias: { three: `${ROOT}node_modules/three-v2/build/three.module.js` }, logLevel: "error",
});
const { THREE, buildC172, CORE } = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].contents).toString("base64")}`);
const M = buildC172(), P = M.parts; M.root.updateMatrixWorld(true);
const meshes = (id) => { const r = []; M.root.traverse((o) => { if (o.isMesh && o.userData.part === id) r.push(o); }); assert.ok(r.length, `${id} is drawn`); return r; };
// every corner of a part's triangles, where it stands now
const pts = (id) => meshes(id).flatMap((o) => { const a = o.geometry.attributes.position; return Array.from({ length: a.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld)); });
const span = (v, f) => v.reduce(([a, b], p) => [Math.min(a, f(p)), Math.max(b, f(p))], [Infinity, -Infinity]);

test("the rotator cap: on the exhaust valve alone, as high as the intake valve's tip, and it goes with its valve", () => {
  const cap = pts("valve_rotator_cap"), ex = pts("exhaust_valve"), inl = pts("intake_valve"), z = (p) => p.z, mid = (v) => { const [a, b] = span(v, (p) => p.x); return (a + b) / 2; };
  assert.ok(Math.abs(mid(cap) - mid(ex)) < 1e-4, "it is over the exhaust valve"); assert.ok(Math.abs(mid(cap) - mid(inl)) > 2 * CORE.VALVE.i.r, "and not over the intake valve");
  assert.ok(span(ex, z)[1] < span(cap, z)[1] - 0.001 && span(ex, z)[1] > span(cap, z)[0] + 0.002, "the stem's tip is inside the cap");
  const at = (id) => new THREE.Vector3().setFromMatrixPosition(meshes(id)[0].matrixWorld), cam = P.camshaft, a0 = cam.rotation.x, c0 = at("valve_rotator_cap"), v0 = at("exhaust_valve"); let most = 0, shut = [0, 0];   // shut: how far out the cap and the intake valve's tip stand while their valves are closed
  for (let k = 0; k < 24; k++) { cam.rotation.x = a0 + (k / 24) * 2 * Math.PI; M.root.updateMatrixWorld(true); const c = at("valve_rotator_cap").sub(c0), v = at("exhaust_valve").sub(v0); assert.ok(c.distanceTo(v) < 1e-6, `at ${k * 15} degrees the cap is where its valve is`); most = Math.max(most, v.length()); shut = shut.map((q, i) => Math.max(q, span(pts(i ? "intake_valve" : "valve_rotator_cap"), z)[1])); }
  cam.rotation.x = a0; M.root.updateMatrixWorld(true); assert.ok(most > 0.005, "and the valve did open");
  assert.ok(Math.abs(shut[0] - shut[1]) < 1e-4, "with both valves closed its face is level with the intake valve's tip, so both rockers stand alike");
});

test("the metering pin: inside the hole of the orifice at every height of the piston, and the ring round it only grows narrower", () => {
  // the strut's axis, from the middle of the pin's foot to the middle of its tip (it is taken out along it, but that way is rounded). S: a point's height on the axis, Rr: its distance from it
  const pin = pts("strut_metering_pin"), out = new THREE.Vector3(...P.strut_metering_pin.userData.explode).normalize(), endOf = (k) => { const m = Math.max(...pin.map((p) => k * p.dot(out))), e = pin.filter((p) => m - k * p.dot(out) < 4e-4); return new THREE.Box3().setFromPoints(e).getCenter(new THREE.Vector3()); };
  const foot = endOf(-1), up = endOf(1).sub(foot).normalize(), S = (p) => p.dot(up), Rr = (p) => p.clone().sub(foot).projectOnPlane(up).length();
  const near = pts("strut_orifice"), hole = Math.min(...near.map(Rr)), [s0, s1] = span(near.filter((p) => Rr(p) < hole + 2e-4), S), prof = pin.map((p) => [S(p), Rr(p)]).sort((a, b) => a[0] - b[0]);
  const shaft = prof.filter(([, r]) => r > hole * 0.3 && r < hole * 1.2), thick = (s) => { const up1 = shaft.filter(([q]) => q >= s - 1e-6), low = shaft.filter(([q]) => q <= s + 1e-6); assert.ok(up1.length && low.length, "the pin reaches through the hole"); const a = low.at(-1), b = up1[0]; return b[0] - a[0] < 1e-6 ? Math.max(a[1], b[1]) : a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]); };
  let last = 0; for (let u = 0; u <= 0.0321; u += 0.004) { const r = Math.max(thick(s0 - u), thick(s1 - u)); assert.ok(r < hole - 1e-4, `piston ${Math.round(u * 1000)} mm up: ${(r * 1000).toFixed(2)} mm in a hole of ${(hole * 1000).toFixed(2)} mm`); assert.ok(r >= last - 1e-6, "the pin is thicker towards its foot"); last = r; }
  let g = P.strut_metering_pin; while (g && g !== P.nose_strut_piston) g = g.parent; assert.ok(g, "it is mounted on the piston, so it moves with it");
});

test("the chain lies on the sprocket at each control column, and a cable begins at each of its four ends", () => {
  const ch = pts("control_column_chain"), sp = pts("column_sprocket"), cable = pts("control_cable");
  for (const s of [-1, 1]) { const c = ch.filter((p) => p.z * s > 0), w = sp.filter((p) => p.z * s > 0), [z0, z1] = span(w, (p) => p.z), [y0, y1] = span(w, (p) => p.y), [x0, x1] = span(c, (p) => p.x), zc = (z0 + z1) / 2, low = span(c, (p) => p.y)[0];
    assert.ok(Math.abs(span(c, (p) => p.z)[0] + span(c, (p) => p.z)[1] - 2 * zc) < 5e-4 && span(c, (p) => p.y)[1] > y1 - 0.003 && low < y0, "the chain goes over the wheel and hangs down on both sides");
    for (const k of [-1, 1]) { const end = c.filter((p) => (p.z - zc) * k > 0 && p.y < low + 1e-4), m = end.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(end.length); assert.ok(m.x > x0 && m.x < x1);
      assert.ok(cable.some((p) => p.distanceTo(m) < 0.006), `side ${s}, end ${k}: a cable begins in the fitting`); } }
});

test("a return spring reaches from each rudder bar to the wall ahead", () => {
  const all = pts("pedal_return_spring"), bars = pts("rudder_bar"), axes = [...new Set(bars.filter((p) => Math.abs(p.z) > 0.404).map((p) => p.x.toFixed(4)))].map(Number), [b0, b1] = [Math.min(...axes), Math.max(...axes)];
  const zs = span(all, (p) => p.z), half = (zs[0] + zs[1]) / 2, two = [all.filter((p) => p.z < half), all.filter((p) => p.z > half)]; assert.ok(zs[1] < 0, "on the left, at the pilot's feet");
  for (const v of two) { const [x0, x1] = span(v, (p) => p.x); assert.ok(x0 < b1 && x0 > b0 - 0.02, "its arm stands on a bar"); assert.ok(x1 > b1 + 0.03, "and its other end is ahead of both bars"); }
  assert.ok(Math.abs(span(two[0], (p) => p.x)[1] - span(two[1], (p) => p.x)[1]) < 1e-3, "both on the same wall"); assert.notEqual(span(two[0], (p) => p.x)[0].toFixed(3), span(two[1], (p) => p.x)[0].toFixed(3), "one spring for each bar");
});
