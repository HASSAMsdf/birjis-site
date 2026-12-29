// node --test tests/sim/ : what stands on the glareshield (site/v2/flight/glaretop.js, compass3d.js): the magnetic compass and, left of it, the
// angle of attack indicator.
//   - the compass is where its arm in the equipment list puts it, over the panel's middle, standing on glareSurface(); its sizes are the site's model's
//   - from the pilot's seat it hides neither the runway's centre line nor the horizon, and the cowling's edge stays in sight over it
//   - its hit button, highlight and near view are where it is drawn; its light is with it
//   - the card is a drum whose middle shows the heading under the fixed line; the words over the scene step aside for it
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createLayout } from "../../site/v2/flight/layout.js";
import { glareSurface } from "../../site/v2/flight/glare.js";
import { COMPASS_ATLAS } from "../../site/v2/flight/glaretop.js";
import { flyFrame, flyGeom, handZones } from "../../site/v2/flight/flyframe.js";
import { stripRoom, standOf, besideStand } from "../../site/v2/flight/place.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url)), J = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8")), D = 180 / Math.PI;
const P = makeParams(J("data/c172s-training-values.json")), CONTROLS = J("data/cockpit-controls.json"), L = createLayout(P, CONTROLS, { variant: "2023+" }), G = L.onGlare, C = L.cabin, EYE = P.v("ck.eye");
const corners = (q) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [q.x + (i & 1 ? 0.5 : -0.5) * q.w, q.y + (i & 2 ? 0.5 * q.h : -0.5 * q.h - q.low), q.z - (i & 4 ? q.d : 0)]);

test("the compass stands on the glareshield over the panel's middle, at its arm in the equipment list, as big as in the site's model", () => {
  const c = G.compass, mid = c.z - c.d / 2, S = glareSurface(C);
  assert.equal(c.x, 0);
  const main = P.v("gear.nose_x") + P.v("gear.wheelbase") - P.v("panel.x"), byMain = main + (P.v("compass.arm_in") - P.v("gear.main_arm_in")) * 0.0254;
  assert.ok(Math.abs(mid - byMain) < 0.003, `from the main wheels' arm it comes to the same place: ${mid.toFixed(4)} and ${byMain.toFixed(4)}`);
  assert.ok(mid < C.glareLip && mid > C.wsBase[0], "between the lip and the windshield");
  for (const q of [G.compass, G.aoa]) { const t = (q.z - q.d / 2 - C.glareLip) / (C.wsBase[0] - C.glareLip); if (Math.abs(S.z(q.x, t) - (q.z - q.d / 2)) < 1e-6) assert.ok(Math.abs(q.base - S.y(q.x, t)) < 1e-4, "its foot is on glareSurface()"); 
    for (const [x, y, z] of corners(q)) { let a = 0; for (let k = 0; k <= 200; k++) if (Math.abs(S.z(x, k / 200) - z) < Math.abs(S.z(x, a) - z)) a = k / 200; if (z === q.z) assert.ok(y > S.y(x, a) - 0.001, "its front does not sink into the glareshield"); } }
  assert.ok(G.aoa.x + G.aoa.w / 2 < c.x - c.w / 2, "the angle of attack indicator is left of it");
  const src = fs.readFileSync(ROOT + "site/v2/viewer/parts/panel.js", "utf8"), m = src.match(/w = ([\d.]+), h = ([\d.]+), d = ([\d.]+), P = .*?ww = ([\d.]+), wh = ([\d.]+)/), hold = src.match(/holder = slab\(round\(0, -[\d.]+, ([\d.]+), ([\d.]+)/);
  assert.deepEqual(m.slice(1, 4).map(Number), P.v("ck.compass_size")); assert.deepEqual(m.slice(4, 6).map(Number), P.v("ck.compass_window")); assert.deepEqual(hold.slice(1, 3).map(Number), P.v("ck.compass_card").slice(0, 2));
});

test("from the pilot's seat it hides neither the runway's centre line nor the horizon", () => {
  // the head where it is, and leaning as far as a pilot leans over the instruments
  for (const [dx, dy, dz] of [[0, 0, 0], [0.12, 0, 0], [-0.1, 0, 0], [0, -0.06, 0], [0.1, -0.06, -0.15], [0, 0.05, 0.1]]) {
    const e = [EYE[0] + dx, EYE[1] + dy, EYE[2] + dz], pts = [G.compass, G.aoa].flatMap(corners);
    const up = Math.max(...pts.map((p) => Math.atan2(p[1] - e[1], Math.hypot(p[0] - e[0], p[2] - e[2])) * D)), az = Math.min(...pts.map((p) => Math.atan2(p[0] - e[0], e[2] - p[2]) * D));
    assert.ok(up < 0, `the horizon stays free over it: its top ${up.toFixed(1)}°`);
    // lined up, the centre line runs from under the nose (0.25 m to the right of the pilot) to the horizon straight ahead: 18 m out it is less than 2° aside
    assert.ok(az > 3, `the centre line stays free beside it: its left edge ${az.toFixed(1)}° to the right`);
  }
  const top = Math.max(...corners(G.compass).map((p) => Math.atan2(p[1] - EYE[1], Math.hypot(p[0] - EYE[0], p[2] - EYE[2])) * D));
  assert.ok(top < -4, `from ck.eye, upright in the seat, its top is well under the horizon: ${top.toFixed(1)}°`);
});

const built = await createRequire(import.meta.url)("esbuild").build({ stdin: { contents: 'export * as THREE from "three"; export { createCockpit } from "./site/v2/flight/cockpit3d.js"; export { createCameraRig } from "./site/v2/flight/camera.js";', resolveDir: ROOT, loader: "js" },
  bundle: true, write: false, format: "esm", logLevel: "silent", alias: { three: ROOT + "node_modules/three-v2/build/three.module.js" } });
const { THREE, createCockpit, createCameraRig } = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
test("its button, its frame, its near view and its light are where it is drawn; the card's middle is under the line", () => {
  const cp = createCockpit({ P, controls: CONTROLS, variant: "2023+" }), cam = new THREE.PerspectiveCamera(55, 1.6, 0.01, 100), rig = createCameraRig(cam, cp.layout, { viewport: { w: 1440, h: 900 }, preset: "eye", cockpit: cp, reducedMotion: true });
  const mesh = cp.group.getObjectByName("screen-compass"), aoa = cp.group.getObjectByName("screen-aoa"), box = (m) => { m.updateMatrixWorld(true); return new THREE.Box3().setFromObject(m); };
  for (const [id, m] of [["magnetic_compass", mesh], ["aoa", aoa]]) {
    const c = box(m).getCenter(new THREE.Vector3()), f = cp.layout.frame(cp.layout.byId.get(id));
    assert.ok(Math.abs(c.x - f.p[0]) < 0.002 && Math.abs(c.y - f.p[1]) < 0.012 && f.p[2] < c.z, `${id}: drawn inside its frame`);
    assert.ok(rig.focus([id], { instant: true })); rig.update(1); cam.updateMatrixWorld();
    const r = cp.screenRects(cam, 1440, 900).find((q) => q.id === id); assert.ok(r.visible && r.x >= 0 && r.y >= 0 && r.x + r.w <= 1440 && r.y + r.h <= 900 && r.h > 200, `${id}: its near view shows all of it`);
    const q = c.clone().project(cam); assert.equal(cp.pick(q.x, q.y, cam), id);
  }
  cp.setHighlight(["magnetic_compass"], "select"); const h = box(cp.group.getObjectByName("highlight-select")), b = box(mesh); assert.ok(h.containsBox(new THREE.Box3(new THREE.Vector3(b.min.x, b.min.y, h.min.z), new THREE.Vector3(b.max.x, b.max.y, h.max.z))), "the frame goes round it");
  const lamp = cp.group.getObjectByName("compass-light").position; assert.ok(lamp.distanceTo(new THREE.Vector3(G.compass.x, G.compass.y, G.compass.z)) < 0.06, "its lamp is with it");
  // the drum: its nearest line to the pilot is the middle of the unrolled card, and it turns away evenly to both sides
  const pos = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv, n = mesh.geometry.attributes.normal; let best = 0;
  for (let i = 0; i < pos.count; i++) { if (uv.getY(i) > 1 - COMPASS_ATLAS.card / COMPASS_ATLAS.h - 1e-6) { assert.ok(Math.abs(Math.asin(n.getX(i)) * D - (uv.getX(i) - 0.5) * 2 * COMPASS_ATLAS.half) < 1e-3); if (pos.getZ(i) > pos.getZ(best)) best = i; } }
  assert.ok(Math.abs(uv.getX(best) - 0.5) < 1e-6 && Math.abs(pos.getX(best)) < 1e-6 && pos.getZ(best) < G.compass.z);
  // the preset «panel» comes in its two halves at every size; the two that stand on the glareshield are in the left one, a part of their own
  // where the half is too small to tap whole (a phone on its side)
  for (const [w, h, own] of [[1440, 850, false], [1024, 718, false], [390, 660, false], [844, 338, true]]) {
    rig.setViewport(w, h); const vs = rig.views().filter((v) => v.name === "panel"), n = `${w}x${h}`, has = vs.filter((v) => v.ids.includes("magnetic_compass") || v.ids.includes("aoa"));
    assert.ok(vs.length > 1, n); assert.equal(has.length, 1, n); assert.ok(has[0].ids.includes("aoa") && has[0].ids.includes("magnetic_compass") && has[0].path[0].join() === "x,0", n);
    if (own) assert.deepEqual(has[0].ids.slice().sort(), ["aoa", "magnetic_compass"], n);
  }
  cp.dispose();
});

test("the words over the scene stand beside it on a wide stage, and keep their width where there is too little of it", () => {
  const geom = flyGeom(L);
  for (const [w, h] of [[1180, 643], [1440, 743], [1440, 844]]) for (const hand of ["right", "left"]) {
    const f = flyFrame({ w, h, top: 0, lens: true, geom }), s = stripRoom(f, handZones(f, hand)), b = standOf(f, G), q = besideStand(s, b), n = `${w}x${h} ${hand} ${JSON.stringify([s, b, q])}`;
    assert.ok(b.y < f.glare && b.y + b.h > f.glare && b.x > w * 0.3 && b.x + b.w < w * 0.8, "it stands on the glareshield's edge as the pilot sees it " + n); assert.ok(q.w >= 300 && (q.x + q.w <= b.x + 1e-9 || q.x >= b.x + b.w - 1e-9), "beside it " + n);
  }
  assert.deepEqual(besideStand({ x: 100, w: 400 }, { x: 250, y: 0, w: 40, h: 40 }), { x: 100, w: 400 }, "too narrow on both sides");
  assert.deepEqual(besideStand({ x: 0, w: 390 }, { x: 420, y: 0, w: 40, h: 40 }), { x: 0, w: 390 }, "not in the strip at all");
});
