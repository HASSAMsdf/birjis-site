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
import { flyFrame, flyGeom, handZones, project, FLY_TOP, MIN, SIZES } from "../../site/v2/flight/flyframe.js";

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

// ---- play: the flight over the whole screen (docs/cockpit-restore-contract.md §5)
const FULL = [[844, 390], [932, 430], [740, 360], [667, 375], [1180, 820], [1024, 768], [1440, 900], [1280, 720], [1920, 1080]];
const UP = [[820, 1180], [700, 900], [768, 1024], [500, 800], [600, 640], [390, 844]];   // a desktop's narrow window (a phone or a tablet shows the turn screen)
const INSET = [{}, { t: 0, r: 47, b: 34, l: 47 }, { l: 47, b: 21 }, { r: 34, b: 34 }, { t: 24, b: 20 }];   // none, a notch on both sides, on one, a tablet's bars
const SIDES = ["left", "right"], SIZE = Object.keys(SIZES), inB = (b, x, y) => b.x + b.w / 2 > x && b.y + b.h / 2 > y;
function judgePlay(w, h, edge, lens = true) {
  const e = { t: 0, r: 0, b: 0, l: 0, ...edge }, base = flyFrame({ w, h, play: true, edge, lens, geom });
  // what else stands on the screen (playhud.js): three buttons in each upper corner and the objective's line between them
  const top = [{ x: e.l + 8, y: e.t + 8, w: 144, h: 44 }, { x: w - e.r - 152, y: e.t + 8, w: 144, h: 44 }, { x: w / 2 - 150, y: e.t, w: 300, h: 40 }];
  for (const yokeSide of SIDES) for (const size of SIZE) {
    const f = flyFrame({ w, h, play: true, edge, yokeSide, size, lens, geom }), z = f.zones, n = `${w}x${h} ${JSON.stringify(edge)} ${yokeSide} ${size} ${f.cls}${lens ? "" : " (no lens)"}`;
    assert.deepEqual(Object.keys(z).sort(), NAMES.slice().sort(), n);
    for (const [k, b] of Object.entries(z)) {
      const at = `${n}: ${k} ${JSON.stringify(b)}`;
      assert.ok(b.x >= e.l + 8 - 0.51 && b.x + b.w <= w - e.r - 8 + 0.51 && b.y + b.h <= h - e.b - 8 + 0.51, `${at} is off the edge and the notch`);
      if (!SHOWN.has(k)) assert.ok(b.w >= MIN && b.h >= MIN, at);
      assert.ok(b.y >= f.glare, `${at} is under the windshield (${f.glare.toFixed(0)})`);
      for (const d of ["pfd", "mfd"]) assert.ok(!over(b, f[d]), `${at} covers the ${d} ${JSON.stringify(f[d])}`);
      for (const t of top) assert.ok(!over(b, t), `${at} is under the corners' buttons or the objective`);
      for (const [j, c] of Object.entries(z)) if (j > k) assert.ok(!over(b, c), `${n}: ${k} and ${j} overlap`);
    }
    const L = yokeSide === "left", out = (b) => (L ? w - b.x - b.w : b.x), mid = (b) => b.x + b.w / 2;
    // the yoke in its lower corner, «ثبّت» and «الخليط» over it and no wider than it
    assert.ok(L ? mid(z.yoke) < w / 2 : mid(z.yoke) > w / 2, n); assert.ok(inB(z.yoke, 0, h / 2), n);
    for (const k of ["lock", "more"]) assert.ok(z[k].y + z[k].h <= z.yoke.y && z[k].x >= z.yoke.x && z[k].x + z[k].w <= z.yoke.x + z.yoke.w, `${n}: ${k} over the pad`);
    // the levers in the other one, from the edge inwards; the throttle is the widest; the brakes in one row under them, the left one on the left
    assert.ok(out(z.throttle) < out(z.flaps) && out(z.flaps) < out(z.trim), `${n}: throttle, flaps, trim`);
    assert.ok(L ? mid(z.throttle) > w / 2 : mid(z.throttle) < w / 2, n); assert.ok(z.throttle.w > z.flaps.w && z.throttle.w > z.trim.w, `${n}: ${z.throttle.w} ${z.flaps.w} ${z.trim.w}`);
    assert.ok(z.brakeL.y >= Math.max(z.throttle.y + z.throttle.h, z.flapsDn.y + z.flapsDn.h, z.trimUp.y + z.trimUp.h) && z.brakeL.y === z.brakes.y && z.brakes.y === z.brakeR.y, `${n}: the brakes' row`);
    assert.ok(z.brakeL.x < z.brakes.x && z.brakes.x < z.brakeR.x, n);
    // the rudder: low in the middle, under the displays, at most 380 px
    const r = z.rudder, foot = Math.max(f.pfd.y + f.pfd.h, f.mfd.x < w ? f.mfd.y + f.mfd.h : 0);
    assert.ok(r.y >= foot && r.w <= 380 && r.w >= 150 && Math.abs(mid(r) - (e.l + w - e.r) / 2) <= 1, `${n}: the rudder ${JSON.stringify(r)}`);
    assert.ok(Math.min(z.yoke.w, z.yoke.h) >= 96, `${n}: the pad ${z.yoke.w}x${z.yoke.h}`);
    // one camera, whatever the side and the size; the same boxes from the frame alone (controls.js)
    for (const k of ["pitch", "yaw", "fov", "shift", "horizon", "glare"]) assert.equal(f[k], base[k], `${n}: ${k}`);
    assert.deepEqual(handZones(base, yokeSide, size), z, n);
  }
  return base;
}

test("play: at every screen, with a notch and without, both sides and all sizes: the pad, the levers, the brakes and the rudder in their places, nothing covered, 44 px", () => {
  for (const edge of INSET) for (const [w, h] of [...FULL, ...UP]) judgePlay(w, h, edge);
  for (const [w, h] of [...FULL, ...UP]) judgePlay(w, h, {}, false);   // the first frame, before the lens is known
});

test("play: between the named screens too", () => {
  for (let w = 640; w <= 1960; w += 88) for (let h = 344; h <= 1240; h += 64) judgePlay(w, h, INSET[(w + h) % INSET.length]);
  for (let w = 390; w < 640; w += 31) for (let h = 660; h <= 1000; h += 57) judgePlay(w, h, {});
});

test("play: the picture keeps the runway and the displays: on a phone on its side the PFD is as wide as it was with the page's bar", () => {
  const f = (w, h, edge = {}) => flyFrame({ w, h, play: true, edge, lens: true, geom });
  for (const edge of INSET) for (const [w, h] of FULL) {
    const a = f(w, h, edge), n = `${w}x${h} ${JSON.stringify(edge)}`;
    assert.ok(a.horizon >= 20 + (edge.t || 0) && a.horizon <= h / 3 + 1 && a.glare - a.horizon >= 40, `${n}: the horizon ${a.horizon.toFixed(0)}, the glareshield ${a.glare.toFixed(0)}`);
    assert.ok(a.mfdWhole && a.pfd.x >= 0 && a.pfd.y >= a.glare && a.mfd.y + a.mfd.h <= h && Math.abs(a.pfd.y - a.mfd.y) < 1, `${n}: both displays whole and level`);
  }
  for (const [w, h, least] of [[844, 390, 165], [932, 430, 185], [740, 360, 148], [667, 375, 125], [1180, 820, 280], [1024, 768, 230], [1440, 900, 345], [1280, 720, 270], [1920, 1080, 420]]) assert.ok(f(w, h).pfd.w >= least, `${w}x${h}: the PFD is ${f(w, h).pfd.w.toFixed(0)} px`);
});

test("play: «حجم الأزرار»: small, normal, large grow in turn as far as the screen has the room, and never shrink", () => {
  for (const edge of INSET) for (const [w, h] of [...FULL, ...UP]) {
    const [a, b, c] = ["small", "normal", "large"].map((size) => flyFrame({ w, h, play: true, edge, size, lens: true, geom }).zones), n = `${w}x${h} ${JSON.stringify(edge)}`;
    const area = (q) => q.w * q.h;
    for (const k of ["yoke", "throttle", "flapsUp", "trimUp", "brakes"]) assert.ok(area(a[k]) <= area(b[k]) && area(b[k]) <= area(c[k]) + 60, `${n}: ${k} ${[a, b, c].map((q) => `${q[k].w}x${q[k].h}`)}`);   // + 60: the edges are rounded
    assert.ok(area(a.yoke) < area(b.yoke), `${n}: small is smaller`);
    if (!edge.r && !edge.l && Math.min(w, h) >= 380) assert.ok(area(c.yoke) > 1.1 * area(b.yoke) && c.throttle.h > b.throttle.h, `${n}: large is larger`);
  }
  const f = flyFrame({ w: 844, h: 390, play: true, lens: true, geom });
  assert.deepEqual(flyFrame({ w: 844, h: 390, play: true, size: "huge", edge: { l: "x", b: -5 }, yokeSide: "up", lens: true, geom }).zones, f.zones, "an unknown size, side or inset is the default");
});

test("without play the frame knows nothing of it: the same numbers as before play came (e083b84 and after)", () => {
  const f = flyFrame({ w: 844, h: 390, top: 0, lens: true, hand: "left", geom }), g = flyFrame({ w: 1180, h: 820, top: 0, lens: true, hand: "left", geom }), r = (b) => [b.x, b.y, b.w, b.h].map(Math.round);
  assert.ok(!("play" in f) && !("room" in f));
  assert.deepEqual(["yoke", "brakes", "throttle", "flapsUp", "trimDn", "rudder"].map((k) => r(f.zones[k])), [[8, 226, 144, 156], [56, 130, 48, 44], [791, 130, 45, 204], [741, 130, 46, 56], [692, 130, 45, 56], [692, 338, 144, 44]]);
  assert.deepEqual([r(f.pfd), r(g.pfd), r(g.zones.yoke), r(g.zones.rudder)], [[158, 257, 196, 127], [192, 546, 295, 195], [8, 636, 176, 176], [400, 768, 380, 44]]);
});

test("play in the rig: three.js puts the displays where the controls were placed for", (t) => {
  const mk = (w, h) => createCameraRig(new THREE.PerspectiveCamera(55, w / h, 0.01, 100), L, { viewport: { w, h }, reducedMotion: true, preset: "eye" });
  if (!mk(844, 390).setPlay) return t.skip("camera.js has no setPlay yet (the core's file)");
  for (const [w, h] of [[844, 390], [1180, 820]]) {
    const cam = new THREE.PerspectiveCamera(55, w / h, 0.01, 100), rig = createCameraRig(cam, L, { viewport: { w, h }, reducedMotion: true, preset: "eye" }), edge = { l: 47, r: 47, b: 21 };
    rig.setView("fly", { top: 0 }); rig.lens(new THREE.PerspectiveCamera(55, w / h, 0.5, 1e4), true); const before = rig.pose();
    rig.setPlay(true, edge);
    assert.deepEqual(rig.fly.zones, flyFrame({ w, h, play: true, edge, lens: true, geom }).zones);
    for (const p of [...geom.pfd, ...geom.mfd]) { const v = new THREE.Vector3(...p).project(cam), b = project(rig.fly, w, h, p); assert.ok(Math.hypot(((v.x + 1) / 2) * w - b[0], ((1 - v.y) / 2) * h - b[1]) < 0.01, `${w}x${h}`); }
    rig.setPlay(false);
    for (const k of ["yaw", "pitch", "fov", "shift"]) assert.ok(Math.abs(rig.pose()[k] - before[k]) < 1e-12, `back: ${k}`);
  }
});
