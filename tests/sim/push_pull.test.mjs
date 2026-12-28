// node --test tests/sim/ : the push-pull elements of the 3D cockpit (site/v2/flight/cockpit3d.js: throttle, mixture, cabin heat and air,
// alternate static, fuel shutoff, parking brake) are tapped where they are DRAWN. Each knob stands off its hole by its travel; its hit
// area (screenRects → hits.js), pick() and the place its card keeps clear of used to stay at the hole (review of the one cockpit, eyes3).
// The real module, bundled as the site bundles it (three = three r187); no renderer, no picture.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { planTargets } from "../../site/v2/flight/hits.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const built = await esbuild.build({
  stdin: { contents: 'export * as THREE from "three"; export { createCockpit } from "./site/v2/flight/cockpit3d.js"; export { createCameraRig } from "./site/v2/flight/camera.js"; export { makeParams } from "./sim/params.js";', resolveDir: ROOT },
  bundle: true, write: false, format: "esm", logLevel: "silent", alias: { three: path.join(ROOT, "node_modules/three-v2/build/three.module.js") },
});
const { THREE, createCockpit, createCameraRig, makeParams } = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const P = makeParams(J("data/c172s-training-values.json")), CONTROLS = J("data/cockpit-controls.json");
const ROWS = CONTROLS.controls, PULLS = ROWS.filter((c) => String(c.art).startsWith("pull"));
// the stage of an upright phone with the drawer closed and open, of a phone on its side, of a tablet and of a desktop
const SIZES = [[390, 640], [390, 330], [844, 340], [1180, 700], [1440, 820]];
// its two ends, and the middle of a lever
const statesOf = (c) => (Array.isArray(c.positions) ? c.positions : [c.positions.min, (c.positions.min + c.positions.max) / 2, c.positions.max]);

function scene(w, h, variant = "2023+") {
  const cp = createCockpit({ P, controls: CONTROLS, variant, quality: "low" }), camera = new THREE.PerspectiveCamera(55, w / h, 0.01, 100);
  const rig = createCameraRig(camera, cp.layout, { viewport: { w, h }, reducedMotion: true, cockpit: cp });
  const sw = {}; for (const c of ROWS) if (c.state_key != null && !(c.state_key in sw)) sw[c.state_key] = c.default;
  const px = (v) => { const q = v.clone().project(camera); return [((q.x + 1) / 2) * w, ((1 - q.y) / 2) * h]; };
  // the drawn cap: a unit geometry (w × h × 1, standing on z = 0) under its instance matrix
  const cap = (id) => { const m = new THREE.Matrix4().fromArray(cp.parts(id).find((p) => p.role === "pull" || p.role === "pullRound").m), at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m);
    return { face: at(0, 0, 1), corners: [-0.5, 0.5].flatMap((x) => [-0.5, 0.5].flatMap((y) => [0, 1].map((z) => at(x, y, z)))) }; };
  return { cp, camera, rig, sw, px, cap };
}

test("the seven push-pull elements are the ones with a pulled cap", () => {
  assert.deepEqual(PULLS.map((c) => c.id).sort(), ["alt_static", "cabin_air", "cabin_heat", "fuel_shutoff", "mixture", "parking_brake", "throttle"]);
});

test("a push-pull knob is hit where it is drawn, at each of its positions, from its own view: pick(), its rect and its button", () => {
  const bad = [];
  for (const [w, h] of SIZES) {
    const { cp, camera, rig, sw, px, cap } = scene(w, h);
    for (const c of PULLS) for (const x of statesOf(c)) {
      cp.update({ ...sw, [c.state_key]: x }, null, { dt: 0 });
      rig.focus([c.id], { instant: true, open: true, points: cap(c.id).corners.map((v) => v.toArray()).concat(cp.layout.corners(c)) });
      const at = `${w}x${h} ${c.id} ${x}`, k = cap(c.id), [fx, fy] = px(k.face), id = cp.pick((fx / w) * 2 - 1, 1 - (fy / h) * 2, camera);
      if (id !== c.id) bad.push(`${at}: the middle of the knob picks ${id}`);
      const r = cp.screenRects(camera, w, h).find((q) => q.id === c.id);
      if (!r || !r.visible) { bad.push(`${at}: no rect`); continue; }
      for (const v of k.corners) { const [a, b] = px(v); if (a < r.x - 1 || a > r.x + r.w + 1 || b < r.y - 1 || b > r.y + r.h + 1) { bad.push(`${at}: the knob at ${a.toFixed()},${b.toFixed()} is outside its rect ${[r.x, r.y, r.w, r.h].map(Math.round)}`); break; } }
    }
    cp.dispose();
  }
  assert.deepEqual(bad, []);
});

test("at every preset the button over the middle of a push-pull knob is its own, or lists it", () => {
  const bad = []; let seen = 0;
  for (const [w, h] of SIZES) for (const variant of ["2017-2022", "2023+"]) {
    const { cp, camera, rig, sw, px, cap } = scene(w, h, variant);
    for (const name of [...new Set(PULLS.map((c) => c.camera)), "eye"]) for (const { part } of rig.views().filter((q) => q.name === name)) for (const end of [0, 1]) {
      rig.setPreset(name, { instant: true, part });
      cp.update({ ...sw, ...Object.fromEntries(PULLS.map((c) => { const s = statesOf(c); return [c.state_key, end ? s[s.length - 1] : s[0]]; })) }, null, { dt: 0 });
      const rects = cp.screenRects(camera, w, h), T = planTargets(rects, CONTROLS, 44, { w, h });
      for (const c of PULLS) {
        const r = rects.find((q) => q.id === c.id), [x, y] = px(cap(c.id).face);
        if (!r || !r.visible || x < 0 || y < 0 || x > w || y > h) continue;
        seen++;
        const top = T.filter((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h).sort((a, b) => b.z - a.z)[0];
        if (!top || !top.ids.includes(c.id)) bad.push(`${w}x${h} ${variant} ${name}.${part} ${c.id} ${end ? "last" : "first"} position: ${top ? top.ids.join("+") : "nothing"}`);
      }
    }
    cp.dispose();
  }
  assert.ok(seen > 40, `${seen} knobs in sight`);
  assert.deepEqual(bad, []);
});

test("the card keeps clear of the whole travel of a push-pull knob, wherever the knob stands (screenRects().reach), and only of its own", () => {
  const { cp, camera, rig, sw, px, cap } = scene(390, 640), bad = [];
  for (const c of PULLS) for (const x of statesOf(c)) {
    cp.update({ ...sw, [c.state_key]: x }, null, { dt: 0 });
    rig.setPreset(c.camera, { instant: true, part: rig.views().find((v) => v.name === c.camera && (!v.ids || v.ids.includes(c.id))).part });
    const r = cp.screenRects(camera, 390, 640).find((q) => q.id === c.id);
    for (const y of statesOf(c)) {
      cp.update({ ...sw, [c.state_key]: y }, null, { dt: 0 });
      for (const v of cap(c.id).corners) { const [a, b] = px(v), q = r.reach || r; if (a < q.x - 1 || a > q.x + q.w + 1 || b < q.y - 1 || b > q.y + q.h + 1) { bad.push(`${c.id} at ${x}, moved to ${y}`); break; } }
    }
  }
  assert.deepEqual(bad, []);
  assert.deepEqual(cp.screenRects(camera, 390, 640).filter((r) => r.reach).map((r) => r.id).sort(), PULLS.map((c) => c.id).sort(), "no other element has a travel");
});
