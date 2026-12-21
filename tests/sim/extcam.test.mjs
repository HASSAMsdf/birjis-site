// node --test tests/sim/ : site/v2/flight/extcam.js (Phase 5, W8, decision ق136): the outside cameras' maths. A camera
// quaternion looks where it is told with the horizon level; slerp and the ease; the chase camera behind and above, its
// heading lag (time constant cam.chase_tau_s), the snap on a teleport, never under the ground, the look by drag and its
// reset; the tower camera at the tower cab (or above the tallest roof), aimed at the aircraft, its zoom by distance held
// to cam.tower_fov_deg; the 0.5 s eased move between modes and the cut under reduced motion; when the cockpit layer and the
// outside model are drawn; purity; the cam.* rows.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createExtCam, lookAtQuat, slerp, ease, wrapAngle, quatForward, headingOf, chaseEye, towerFov, TWEEN_S, MODES } from "../../site/v2/flight/extcam.js";
import { makeParams } from "../../sim/params.js";
import { qFromEuler } from "../../sim/vec.js";
import { FT } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const VALUES = JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8"));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const P = makeParams(VALUES);
const D2R = Math.PI / 180;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const nearV = (a, b, tol, msg) => a.forEach((v, i) => near(v, b[i], tol, `${msg}[${i}]`));
const sub = (a, b) => a.map((v, i) => v - b[i]);
const len = (a) => Math.hypot(...a);
const unit = (a) => { const l = len(a); return a.map((v) => v / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// the camera's right (+x) in the world, from its quaternion
const quatRight = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)];
const kinAt = (pos, hdg = 0, pitch = 0, roll = 0) => ({ pos_w: pos, q: qFromEuler(hdg * D2R, pitch * D2R, roll * D2R), cg_s: [1, 0, -0.9] });
const flat = (h) => () => h;
const cockpitPose = (kin) => ({ eye: [kin.pos_w[0], kin.pos_w[1] + 0.4, kin.pos_w[2] - 0.6], quat: lookAtQuat([0, 0, 0], [0, 0, -1]), fov: 60 });

test("lookAtQuat looks at the target with the horizon level; slerp, ease and wrapAngle", () => {
  for (const [eye, tgt] of [[[0, 0, 0], [0, 0, -10]], [[5, 2, 3], [-40, 9, 70]], [[0, 100, 0], [3, 0, 1]], [[1, 1, 1], [1, 50, 1.001]]]) {
    const q = lookAtQuat(eye, tgt);
    near(Math.hypot(...q), 1, 1e-12, "unit quaternion");
    nearV(quatForward(q), unit(sub(tgt, eye)), 1e-9, "looks at the target");
    near(quatRight(q)[1], 0, 1e-9, "right stays level (no roll)");
  }
  nearV(lookAtQuat([0, 0, 0], [0, 0, -1]), [0, 0, 0, 1], 1e-12, "three's default camera");
  const a = lookAtQuat([0, 0, 0], [0, 0, -1]), b = lookAtQuat([0, 0, 0], [10, 0, 0]);
  nearV(slerp(a, b, 0), a, 1e-12, "slerp 0"); nearV(slerp(a, b, 1), b, 1e-12, "slerp 1");
  const m = slerp(a, b, 0.5); near(Math.hypot(...m), 1, 1e-12, "slerp unit");
  nearV(quatForward(m), unit([1, 0, -1]), 1e-9, "halfway between north and east");
  nearV(quatForward(slerp(a, b.map((v) => -v), 0.5)), unit([1, 0, -1]), 1e-9, "the short way round");
  assert.equal(ease(0), 0); assert.equal(ease(1), 1); near(ease(0.5), 0.5, 1e-12, "ease mid"); assert.equal(ease(-1), 0); assert.equal(ease(2), 1);
  for (let p = 0; p < 1; p += 0.05) assert.ok(ease(p + 0.05) >= ease(p), "ease grows");
  near(wrapAngle(3 * Math.PI), Math.PI, 1e-12, "wrap"); near(wrapAngle(-0.5), -0.5, 1e-12, "wrap small");
  // the same move as the cockpit's camera rig
  const CAM = fs.readFileSync(ROOT + "site/v2/flight/camera.js", "utf8");
  assert.ok(CAM.includes("const TWEEN_S = 0.5;") && CAM.includes("const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);"), "camera.js: 0.5 s, cubic in-out");
  assert.equal(TWEEN_S, 0.5);
});

test("headingOf and chaseEye: behind and above along the heading; the look turns it round the target", () => {
  near(headingOf(kinAt([0, 0, 0], 0)), 0, 1e-12, "north"); near(headingOf(kinAt([0, 0, 0], 90)), 90 * D2R, 1e-12, "east"); near(headingOf(kinAt([0, 0, 0], 250, 20, -30)), wrapAngle(250 * D2R), 1e-9, "pitched, banked");
  assert.equal(headingOf(kinAt([0, 0, 0], 40, 89.5)), null, "nose straight up: no heading");
  const [d, h] = P.v("cam.chase_m"), t = [100, 500, -200];
  const n = chaseEye(t, 0, d, h);
  nearV(n, [100, 500 + h, -200 + d], 1e-9, "heading north: south of it and above");
  const e = chaseEye(t, 90 * D2R, d, h);
  nearV(e, [100 - d, 500 + h, -200], 1e-9, "heading east: west of it");
  near(len(sub(chaseEye(t, 1.1, d, h, 2, 0.3), t)), Math.hypot(d, h), 1e-9, "the look keeps the distance");
  const side = chaseEye(t, 0, d, h, 90 * D2R, 0);
  assert.ok(side[0] < t[0] - d * 0.9, "a look of +90°: the left side");
});

test("chase: the heading lag is a first-order lag of cam.chase_tau_s; a teleport snaps; never under the ground", () => {
  const tau = P.v("cam.chase_tau_s"), dt = 1 / 120;
  const cam = createExtCam(P, { world: WORLD, heightAt: flat(0), mode: "chase", reducedMotion: true });
  const at = (k) => { const v = cam.update(dt, { kin: k, viewport: { w: 1280, h: 800 } }); const b = sub(k.pos_w, v.eye); return { v, psi: Math.atan2(b[0], -b[2]) }; };
  const pos = [0, 500, 0];
  at(kinAt(pos, 0));
  let r;
  for (let i = 0; i < Math.round(tau / dt); i++) r = at(kinAt(pos, 90));
  near(r.psi / D2R, 90 * (1 - Math.exp(-1)), 1.0, "one time constant: 63 % of the turn");
  for (let i = 0; i < Math.round(4 * tau / dt); i++) r = at(kinAt(pos, 90));
  near(r.psi / D2R, 90 * (1 - Math.exp(-5)), 1.0, "five time constants");
  // the shorter way round through north
  const c2 = createExtCam(P, { world: WORLD, heightAt: flat(0), mode: "chase", reducedMotion: true });
  c2.update(dt, { kin: kinAt(pos, 350) }); const v2 = c2.update(0.2, { kin: kinAt(pos, 10) });
  const b2 = sub(pos, v2.eye), p2 = wrapAngle(Math.atan2(b2[0], -b2[2])) / D2R;
  assert.ok(p2 > -10 && p2 < 10, `350 → 10 goes through north (${p2.toFixed(1)}°)`);
  // a jump (teleport) snaps to the new heading at once
  const far = [5000, 500, 0];
  r = at(kinAt(far, 200));
  near(wrapAngle(r.psi - 200 * D2R), 0, 1e-9, "teleport: no lag");
  // the eye is aimed at the CG lifted a little, with no roll, and stays above high ground
  const hi = createExtCam(P, { world: WORLD, heightAt: flat(498), mode: "chase", reducedMotion: true });
  const vh = hi.update(dt, { kin: kinAt([0, 500, 0], 0, 0, 30) });
  assert.ok(vh.eye[1] >= 498 + P.v("cam.min_agl_m") - 1e-9, "eye above the ground");
  near(quatRight(vh.quat)[1], 0, 1e-9, "the horizon stays level in a bank");
  assert.equal(vh.fov, P.v("cam.chase_fov_deg")); assert.equal(vh.mode, "chase"); assert.equal(vh.drawCockpit, false); assert.equal(vh.showExterior, true);
});

test("chase look: drag orbits round the aircraft within limits; only in chase; reset (glide, or instant)", () => {
  const kin = kinAt([0, 500, 0], 0);
  const cam = createExtCam(P, { world: WORLD, mode: "chase" });
  const v0 = cam.update(0.01, { kin });
  assert.equal(cam.look(-300, 0), true);
  const v1 = cam.update(0.01, { kin });
  assert.ok(v1.eye[0] < v0.eye[0] - 5, "dragged left: the camera swings to the aircraft's left");
  near(len(sub(v1.eye, [0, 500.6, 0])), len(sub(v0.eye, [0, 500.6, 0])), 1e-6, "same distance");
  cam.look(0, 100000); assert.ok(cam.lookAngles().pitch <= 60 * D2R + 1e-12, "pitch held up");
  cam.look(0, -100000); assert.ok(cam.lookAngles().pitch >= -25 * D2R - 1e-12, "pitch held down");
  cam.resetLook();
  let v; for (let i = 0; i < 120; i++) v = cam.update(1 / 60, { kin });
  near(cam.lookAngles().yaw, 0, 1e-3, "reset glides back"); nearV(v.eye, v0.eye, 0.05, "back behind");
  cam.look(-200, 50); cam.resetLook({ instant: true }); assert.deepEqual(cam.lookAngles(), { yaw: 0, pitch: 0 });
  cam.setMode("tower"); assert.equal(cam.look(-50, 0), false, "no look in the tower view");
  cam.setMode("cockpit"); assert.equal(cam.look(-50, 0), false, "the cockpit's look is camera.js's");
  const rm = createExtCam(P, { world: WORLD, mode: "chase", reducedMotion: true });
  rm.update(0.01, { kin }); rm.look(-100, 0); rm.resetLook(); assert.deepEqual(rm.lookAngles(), { yaw: 0, pitch: 0 }, "reduced motion: reset at once");
});

test("tower: the cab of the nearest airport's tower, aimed at the aircraft, zoomed by distance within cam.tower_fov_deg", () => {
  const X = WORLD.airports.find((a) => a.structures.some((s) => s.kind === "tower"));
  const T = X.structures.find((s) => s.kind === "tower");
  const cam = createExtCam(P, { world: WORLD, mode: "tower", reducedMotion: true });
  const kin = kinAt([1688, 247.4, 0], 270);
  const v = cam.update(0.01, { kin, viewport: { w: 1280, h: 800 } });
  nearV(v.eye, [T.pos[0], X.elev_ft * FT + T.eye_h_m, T.pos[1]], 1e-9, "the tower's eye");
  assert.equal(v.airport, X.ident);
  near(dot(quatForward(v.quat), unit(sub(kin.pos_w, v.eye))), 1, 1e-12, "looks at the CG");
  near(quatRight(v.quat)[1], 0, 1e-9, "level");
  near(v.fov, towerFov(P, len(sub(kin.pos_w, v.eye)), 1280 / 800), 1e-12, "the zoom");
  const [lo, hi] = P.v("cam.tower_fov_deg"), span = P.v("wing.span"), frame = P.v("cam.tower_frame");
  // the span fills cam.tower_frame of the shorter side where the clamp allows
  for (const d of [40, 120, 300]) {
    const f = towerFov(P, d, 1.6);
    if (f > lo && f < hi) near(Math.tan((span / 2) / d) / Math.tan((f * D2R) / 2), frame, 0.01, `frame at ${d} m`);
  }
  assert.equal(towerFov(P, 1e6, 1.6), lo, "far: the narrowest"); assert.equal(towerFov(P, 1, 1.6), hi, "close: the widest");
  const fP = towerFov(P, 150, 390 / 844), fL = towerFov(P, 150, 844 / 390);
  assert.ok(fP > fL, "upright phone: a wider vertical view so the span fits across");
  near(Math.tan((fP * D2R) / 2) * (390 / 844), Math.tan((fL * D2R) / 2), 1e-9, "the same horizontal view");
  // an airfield without a tower: above its tallest roof by cam.roof_eye_m; the nearest airport is chosen
  const N = WORLD.airports.find((a) => !a.structures.some((s) => s.kind === "tower") && a.structures.length);
  const tall = N.structures.slice().sort((a, b) => b.size_m[2] - a.size_m[2])[0];
  const kN = kinAt([N.pos[0] + 900, N.elev_ft * FT + 150, N.pos[1] - 400], 90);
  const te = cam.towerEye(kN);
  assert.equal(te.airport, N.ident); assert.equal(te.from, "roof");
  nearV(te.eye, [tall.pos[0], N.elev_ft * FT + tall.size_m[2] + P.v("cam.roof_eye_m"), tall.pos[1]], 1e-9, "above the tallest roof");
  const vN = cam.update(0.01, { kin: kN, viewport: { w: 844, h: 390 } });
  near(dot(quatForward(vN.quat), unit(sub(kN.pos_w, vN.eye))), 1, 1e-12, "aimed there too");
  assert.equal(vN.drawCockpit, false); assert.equal(vN.showExterior, true); assert.equal(vN.near, 1);
});

test("modes: 0.5 s eased move (from where the camera was), a cut under reduced motion; cockpit layer only when still in it", () => {
  const kin = kinAt([0, 500, 0], 0), vp = { w: 1280, h: 800 };
  const cam = createExtCam(P, { world: WORLD, heightAt: flat(180), mode: "chase" });
  const a = cam.update(1 / 60, { kin, cockpitPose: cockpitPose(kin), viewport: vp });
  assert.equal(cam.setMode("tower"), true); assert.equal(cam.setMode("nowhere"), false);
  const tgt = createExtCam(P, { world: WORLD, mode: "tower", reducedMotion: true }).update(0, { kin, viewport: vp });
  let v = cam.update(0, { kin, viewport: vp });
  nearV(v.eye, a.eye, 1e-9, "starts where it was"); assert.equal(v.tween, 0);
  v = cam.update(TWEEN_S / 2, { kin, viewport: vp });
  nearV(v.eye, a.eye.map((x, i) => x + (tgt.eye[i] - x) * 0.5), 1e-6, "halfway (ease 0.5)"); near(v.tween, 0.5, 1e-12, "tween");
  near(v.fov, a.fov + (tgt.fov - a.fov) * 0.5, 1e-9, "the fov eases too");
  v = cam.update(TWEEN_S / 2, { kin, viewport: vp });
  nearV(v.eye, tgt.eye, 1e-9, "arrived"); assert.equal(v.tween, null);
  // to the cockpit: the outside model shows while the eye flies in, the cockpit layer once it is there
  cam.setMode("cockpit");
  const cp = cockpitPose(kin); let saw = false, hidden = false;
  for (let i = 0; i < 30; i++) { v = cam.update(1 / 60, { kin, cockpitPose: cp, viewport: vp }); if (v.tween != null) { assert.equal(v.drawCockpit, false, "no cockpit layer mid-move"); if (v.showExterior) saw = true; else hidden = true; } }
  assert.ok(saw && hidden, "outside model shown far out, hidden once the eye is inside the airframe");
  nearV(v.eye, cp.eye, 1e-9, "at the cockpit eye"); assert.equal(v.drawCockpit, true); assert.equal(v.showExterior, false); assert.equal(v.fov, 60); assert.equal(v.near, null);
  assert.throws(() => cam.update(0.01, { kin }), /cockpitPose/);
  assert.throws(() => cam.update(0.01, {}), /kin/);
  // reduced motion: the first frame after the change is the new view
  const rm = createExtCam(P, { world: WORLD, mode: "cockpit", reducedMotion: true });
  rm.update(1 / 60, { kin, cockpitPose: cp, viewport: vp }); rm.setMode("chase");
  const c = rm.update(1 / 60, { kin, viewport: vp });
  assert.equal(c.tween, null); assert.equal(c.mode, "chase"); assert.ok(len(sub(c.eye, kin.pos_w)) > 10, "cut straight out");
  // instant without reduced motion too; cycle order
  const ci = createExtCam(P, { world: WORLD });
  assert.deepEqual(MODES, ["cockpit", "chase", "tower"]);
  assert.equal(ci.mode, "cockpit"); assert.equal(ci.cycle(), "chase"); assert.equal(ci.cycle(), "tower"); assert.equal(ci.cycle(), "cockpit");
  ci.setState({ mode: "tower", lookYaw: 0.2 }); assert.deepEqual(ci.state(), { mode: "tower", lookYaw: 0.2, lookPitch: 0 });
});

test("purity: extcam.js imports sim/vec.js and sim/atmosphere.js only; no three, DOM, clock or randomness", () => {
  const src = fs.readFileSync(ROOT + "site/v2/flight/extcam.js", "utf8");
  const imports = [...src.matchAll(/^import .* from "([^"]+)";/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["../../../sim/vec.js", "../../../sim/atmosphere.js"]);
  for (const bad of ["Math.random", "Date.now", "performance.now", "document.", "window.", "THREE", "matchMedia"]) assert.ok(!src.includes(bad), "no " + bad);
  const run = () => { const c = createExtCam(P, { world: WORLD, heightAt: flat(180), mode: "chase" }); const k = kinAt([0, 500, 0], 30, 2, 10); c.update(0.02, { kin: k }); c.look(-40, 10); c.setMode("tower"); return c.update(0.1, { kin: kinAt([10, 501, -40], 33, 2, 12), viewport: { w: 844, h: 390 } }); };
  assert.deepEqual(run(), run(), "deterministic");
});

test("the cam.* rows: game values, in the block of lane 2's rows after the last annun. row", () => {
  const ids = ["cam.chase_m", "cam.chase_tau_s", "cam.chase_fov_deg", "cam.min_agl_m", "cam.tower_fov_deg", "cam.tower_frame", "cam.roof_eye_m"];
  const lines = fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8").split("\n");
  const idOf = (l) => { const m = l.match(/^\s*\{\s*"id":\s*"([^"]+)"/); return m ? m[1] : null; };
  let lastAnnun = -1; lines.forEach((l, i) => { if ((idOf(l) || "").startsWith("annun.")) lastAnnun = i; });
  let end = lastAnnun; while (/^(world|render|cam|audio|ext)\./.test(idOf(lines[end + 1]) || "")) end++;
  for (const id of ids) {
    const i = lines.findIndex((l) => idOf(l) === id);
    assert.ok(i > lastAnnun && i <= end, id + " in the block");
    const r = JSON.parse(lines[i].replace(/,\s*$/, ""));
    assert.equal(r.source, "قيمة لعبة", id); assert.equal(r.verified, false, id);
    assert.ok(/[\u0600-\u06FF]/.test(r.condition), id + " Arabic condition");
  }
  const [lo, hi] = P.v("cam.tower_fov_deg"); assert.ok(lo > 0 && lo < hi && hi < 120);
  assert.ok(P.v("cam.chase_tau_s") > 0 && P.v("cam.tower_frame") > 0 && P.v("cam.tower_frame") < 1);
});
