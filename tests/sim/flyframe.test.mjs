// node --test tests/sim/ : the frame of the flight view without a browser (site/v2/flight/flyframe.js; docs/cockpit-unify-contract.md §6),
// over a sweep of stages: the camera shows the runway over the glareshield and the displays whole, and no touch control covers a
// display, the windshield or another control; both hands; and the rig's camera (camera.js setView("fly")) is the one the controls were
// placed for. three.js is used for its maths only.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { makeParams } from "../../sim/params.js";
import { createLayout } from "../../site/v2/flight/layout.js";
import { createCameraRig } from "../../site/v2/flight/camera.js";
import { flyFrame, flyGeom, handZones, project, FLY_TOP, MIN } from "../../site/v2/flight/flyframe.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const L = createLayout(P, J("data/cockpit-controls.json"), { variant: "2023+" }), geom = flyGeom(L);
const NAMES = ["yoke", "lock", "more", "brakeL", "brakes", "brakeR", "rudder", "throttle", "flapsUp", "flaps", "flapsDn", "trimDn", "trim", "trimUp"];
const SHOWN = new Set(["flaps"]);   // a value, not a target
const over = (a, b) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;
// the frames of the contract, then the sweep: phones upright and on their side, with a drawer open, tablets both ways, desktops
const PHONE = [[390, 640], [390, 700], [360, 600]], SIDE = [[844, 390], [740, 360]], IPAD = [[1180, 700], [885, 700]], DESK = [[1440, 800], [1080, 800]];
const sweep = [];
for (let w = 344; w < 620; w += 23) for (let h = 540; h <= 960; h += 35) sweep.push([w, h]);
for (let w = 590; w <= 960; w += 37) for (let h = 344; h < 480; h += 17) sweep.push([w, h]);
for (let w = 620; w <= 1920; w += 65) for (let h = 520; h <= 1200; h += 68) sweep.push([w, h]);

test("the page's frames: the runway over the glareshield, the PFD whole and as big as the cockpit allows, the MFD whole too on a stage lying down", () => {
  for (const lens of [true, false]) for (const [w, h] of [...PHONE, ...SIDE, ...IPAD, ...DESK]) {
    const f = flyFrame({ w, h, lens, geom }), n = `${w}x${h}${lens ? "" : " (no lens)"}`;
    assert.ok(f.horizon > FLY_TOP + 20 && f.horizon <= h / 3 + 1, `${n}: the horizon ${f.horizon.toFixed(0)} px is under the bar and in the upper third`);
    assert.ok(f.glare - f.horizon >= 45, `${n}: ${(f.glare - f.horizon).toFixed(0)} px of ground ahead over the glareshield`);
    assert.ok(f.pfd.x >= 0 && f.pfd.x + f.pfd.w <= w && f.pfd.y >= f.glare && f.pfd.y + f.pfd.h <= h, `${n}: the PFD is whole`);
    if (w > h) assert.ok(f.mfdWhole && f.mfd.y + f.mfd.h <= h, `${n}: the MFD is whole`);
    if (lens) assert.ok(Math.abs(f.pfd.y - f.mfd.y) < 1, `${n}: the panel is level (the two displays at one height)`);
  }
  const wide = (w, h) => flyFrame({ w, h, lens: true, geom }).pfd.w;
  assert.ok(wide(390, 640) >= 230, `an upright phone's PFD: ${wide(390, 640).toFixed(0)} px`);
  assert.ok(wide(1180, 700) >= 240 && wide(1440, 800) >= 280, "a tablet's and a desktop's");
  // a phone on its side: the cockpit gives no more with a runway in the picture (flyframe.js); the number is kept so that a change shows
  assert.ok(wide(844, 390) >= 165, `a phone on its side: ${wide(844, 390).toFixed(0)} px`);
});

// the stages inside the app, which keeps about 139 px of an upright phone for its own bars, under the page's bar in one row: phones of
// 390x844, 390x664, 375x667, 360x640, 375x553 and 360x568; then on their side (667x375, 740x360, 844x390 and its drawer);
// a tablet and a desktop
const APP = [[390, 646], [390, 466], [375, 469], [360, 442], [375, 355], [360, 370], [667, 324], [740, 309], [844, 339], [633, 339], [1180, 643], [885, 643], [1440, 743], [1100, 743]];

test("no control covers a display, the windshield or another control, every target is at least 44 px, on every stage and with both hands", () => {
  // under a bar that covers the stage's top, and under one that is a row of its own (top 0: the stage is then that much lower)
  const all = [...PHONE, ...SIDE, ...IPAD, ...DESK, ...sweep].flatMap(([w, h]) => [[w, h, FLY_TOP], [w, h - FLY_TOP, 0]]);
  all.push(...APP.map(([w, h]) => [w, h, 0]));
  for (const lens of [true, false]) judge(all, lens);
});

test("low stages too, down to 320 px high: with the lens (the page always has it) the same holds between the named sizes", () => {
  const all = [];
  for (let w = 320; w < 560; w += 13) for (let h = 320; h < 520; h += 11) all.push([w, h, 0]);
  judge(all, true);
  for (const [w, h] of [[390, 466], [390, 646], [844, 339], [1180, 643]]) assert.ok(!flyFrame({ w, h, top: 0, lens: true, geom }).tight, `${w}x${h} keeps the controls round the displays`);
  // «tight» is what makes the controls step aside while the page's drawer is open (controls.js setCrowded): every upright phone's stage over it, a small phone's beside it
  for (const [w, h] of [[390, 336], [390, 235], [375, 173], [360, 222], [500, 324], [555, 309]]) assert.ok(flyFrame({ w, h, top: 0, lens: true, geom }).tight, `${w}x${h} over the drawer is too small for them`);
});

function judge(all, lens) {
  for (const [w, h, top] of all) for (const hand of ["right", "left"]) {
    const f = flyFrame({ w, h, top, hand, lens, geom }), n = `${w}x${h} top ${top} ${hand} ${f.cls}${f.tight ? " tight" : ""}${lens ? "" : " (no lens)"}`, z = Object.entries(f.zones);
    assert.deepEqual(z.map(([k]) => k).sort(), NAMES.slice().sort(), n);
    for (const [k, b] of z) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h, `${n}: ${k} is on the stage ${JSON.stringify(b)}`);
      if (!SHOWN.has(k)) assert.ok(b.w >= MIN && b.h >= MIN, `${n}: ${k} is ${b.w}x${b.h}`);
      assert.ok(b.y >= f.glare, `${n}: ${k} at ${b.y} is under the windshield's edge (${f.glare.toFixed(0)})`);
      assert.ok(!over(b, f.pfd), `${n}: ${k} covers the PFD ${JSON.stringify([b, f.pfd])}`);
      assert.ok(!over(b, f.mfd), `${n}: ${k} covers the MFD ${JSON.stringify([b, f.mfd])}`);
      for (const [j, c] of z) if (j > k) assert.ok(!over(b, c), `${n}: ${k} and ${j} overlap`);
    }
    assert.ok(Math.min(f.zones.yoke.w, f.zones.yoke.h) >= (h - top < 296 ? 85 : 96), `${n}: the pad ${f.zones.yoke.w}x${f.zones.yoke.h}`);
    // the thumbs: the pad on the hand's side, the throttle on the other
    const mid = (b) => b.x + b.w / 2 > w / 2;
    assert.equal(mid(f.zones.yoke), hand === "right", n); assert.equal(mid(f.zones.throttle), hand !== "right", n);
    assert.ok(f.zones.brakeL.x < f.zones.brakes.x && f.zones.brakes.x < f.zones.brakeR.x, `${n}: the left brake is on the left`);
  }
}

test("the camera is the same for both hands, and handZones mirrors twice to where it was", () => {
  const f = flyFrame({ w: 1180, h: 700, lens: true, geom }), g = flyFrame({ w: 1180, h: 700, lens: true, hand: "left", geom });
  for (const k of ["pitch", "yaw", "fov", "shift"]) assert.equal(f[k], g[k], k);
  assert.deepEqual(handZones(g, "left"), f.zones);
});

test("the rig's flight view is that frame: three.js puts the displays where the controls were placed for", () => {
  for (const lens of [true, false]) for (const [w, h] of [[390, 640], [844, 390], [1180, 700], [820, 1000]]) {
    const cam = new THREE.PerspectiveCamera(55, w / h, 0.01, 100), world = new THREE.PerspectiveCamera(55, w / h, 0.5, 1e4);
    const rig = createCameraRig(cam, L, { viewport: { w, h }, reducedMotion: true, preset: "eye" });
    const seat = rig.pose();
    rig.setView("fly"); if (lens) rig.lens(world, true);
    assert.equal(rig.view, "fly");
    const f = rig.fly, at = (p) => { const v = new THREE.Vector3(...p).project(cam); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]; };
    for (const p of [...geom.pfd, ...geom.mfd]) { const a = at(p), b = project(f, w, h, p); assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01, `${w}x${h} lens ${lens}: ${a} / ${b}`); }
    if (lens) {   // the world's camera takes the same shift: a far point straight ahead falls on the same px in both
      world.position.copy(cam.position); world.quaternion.copy(cam.quaternion); world.fov = cam.fov; world.updateProjectionMatrix(); world.updateMatrixWorld();
      const far = new THREE.Vector3(0, 0, -5000), a = far.clone().project(cam), b = far.clone().project(world);
      assert.ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9, "the outside lines up with the windshield");
      rig.lens(world, false); assert.ok(!(world.view && world.view.enabled), "an outside camera has the plain lens");
    }
    // the head stays in the seat, a drag still turns it, and «استكشاف» gives the old frame back exactly
    assert.ok(Math.hypot(...f.pos.map((v, i) => v - L.eye[i])) <= 0.11, "within the seat");
    const y0 = rig.pose().yaw; rig.look(60, 0); assert.ok(rig.pose().yaw > y0 + 0.02, "free look"); rig.resetLook();
    rig.setView("explore");
    const back = rig.pose();
    for (const k of ["yaw", "pitch", "fov", "shift"]) assert.ok(Math.abs(back[k] - seat[k]) < 1e-12, k);
    assert.ok(!(cam.view && cam.view.enabled));
  }
});

test("a view of the panel is framed as before in flight, and the bar's height moves the horizon down with it", () => {
  const [w, h] = [1180, 700], mk = () => createCameraRig(new THREE.PerspectiveCamera(55, w / h, 0.01, 100), L, { viewport: { w, h }, reducedMotion: true, preset: "pfd" });
  const a = mk(), b = mk(); b.setView("fly"); b.lens(null);
  assert.deepEqual(a.pose(), b.pose(), "the preset pfd is the same in both views");
  assert.ok(flyFrame({ w, h, top: 96, lens: true, geom }).horizon > flyFrame({ w, h, top: 48, lens: true, geom }).horizon + 30);
});

test("the controls stepped aside (the drawer open on a low upright stage): the PFD stands in the middle, as big as with them", () => {
  for (const [w, h] of [[360, 225], [375, 176], [390, 237]]) {
    const f = flyFrame({ w, h, top: 0, lens: true, bare: true, geom }), g = flyFrame({ w, h, top: 0, lens: true, geom }), mid = f.pfd.x + f.pfd.w / 2;
    assert.ok(Math.abs(mid - w / 2) < 0.1 * w, `${w}x${h}: the PFD's middle at ${mid.toFixed(0)}`);
    assert.ok(f.pfd.w > 0.95 * g.pfd.w && f.glare < f.pfd.y && f.horizon < f.glare, `${w}x${h}: its size and the runway stay`);
  }
});
