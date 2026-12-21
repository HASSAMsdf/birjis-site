// node --test tests/sim/ : site/v2/flight/world_frame.js (Phase 5, W3, decision ق128): the cockpit camera as a camera of
// the world. Cockpit axes → W for level north, east and pitched attitudes; cockpit points through the structural frame and
// the CG to W against sim/vec.js; R_bn and q agree; matrix ↔ quaternion round trips (every branch of Shepperd's method);
// cameraPose's eye and view direction.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { cockpitToStruct, cockpitToWorld, cockpitAxesToWorld, quatToMat, matToQuat, cameraPose } from "../../site/v2/flight/world_frame.js";
import { makeParams } from "../../sim/params.js";
import { qFromEuler, qToMat, qRot, nedToWorld } from "../../sim/vec.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const D2R = Math.PI / 180;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const nearV = (a, b, tol, msg) => a.forEach((v, i) => near(v, b[i], tol, `${msg}[${i}]`));
const mv = (M, v) => M.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const kinOf = (psi, theta, phi, pos = [1200, 640, -350], cg = [1.05, 0.01, -0.9]) => ({ pos_w: pos, q: qFromEuler(psi * D2R, theta * D2R, phi * D2R), cg_s: cg });

test("cockpit axes in the world: level north looks north (−z), east looks east (+x), nose up looks up; right and up follow", () => {
  const N = cockpitAxesToWorld(kinOf(0, 0, 0));
  nearV(mv(N, [0, 0, -1]), [0, 0, -1], 1e-12, "forward, north"); nearV(mv(N, [1, 0, 0]), [1, 0, 0], 1e-12, "right, east"); nearV(mv(N, [0, 1, 0]), [0, 1, 0], 1e-12, "up");
  const E = cockpitAxesToWorld(kinOf(90, 0, 0));
  nearV(mv(E, [0, 0, -1]), [1, 0, 0], 1e-12, "heading 090: forward east"); nearV(mv(E, [1, 0, 0]), [0, 0, 1], 1e-12, "heading 090: right south");
  const S = cockpitAxesToWorld(kinOf(180, 0, 0));
  nearV(mv(S, [0, 0, -1]), [0, 0, 1], 1e-12, "heading 180: forward south");
  const U = cockpitAxesToWorld(kinOf(0, 10, 0));
  nearV(mv(U, [0, 0, -1]), [0, Math.sin(10 * D2R), -Math.cos(10 * D2R)], 1e-12, "10° nose up");
  const R = cockpitAxesToWorld(kinOf(0, 0, 30));
  nearV(mv(R, [1, 0, 0]), [Math.cos(30 * D2R), -Math.sin(30 * D2R), 0], 1e-12, "30° right bank: the right wing down");
  // a rotation: orthonormal, determinant +1
  for (const M of [N, E, U, R, cockpitAxesToWorld(kinOf(237, -12, 41))]) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) near(M.reduce((s, r) => s + r[i] * r[j], 0), i === j ? 1 : 0, 1e-12, "orthonormal");
    const d = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    near(d, 1, 1e-12, "det");
  }
});

test("cockpit points: through the structural frame and the CG to the world, as sim/vec.js rotates them; R_bn and q agree", () => {
  const c = [-0.3, 0.95, 0.6];   // the left seat's eye, about
  const s = cockpitToStruct(P, c);
  nearV(s, [P.v("cg.datum_x") - (P.v("panel.x") + c[2]), c[0], -(P.v("cabin.floor_h") + c[1])], 1e-12, "S");
  for (const [psi, th, ph] of [[0, 0, 0], [90, 0, 0], [237, -12, 41], [359, 25, -60]]) {
    const kin = kinOf(psi, th, ph);
    const r = s.map((v, i) => v - kin.cg_s[i]);
    const want = nedToWorld(qRot(kin.q, r)).map((v, i) => v + kin.pos_w[i]);
    nearV(cockpitToWorld(P, kin, c), want, 1e-9, `attitude ${psi}/${th}/${ph}`);
    nearV(cockpitToWorld(P, { pos_w: kin.pos_w, R_bn: qToMat(kin.q), cg_s: kin.cg_s }, c), want, 1e-9, "R_bn");
  }
  // level north: 1 m aft in the cockpit is 1 m south; 1 m up is 1 m up; 1 m right is 1 m east
  const k0 = kinOf(0, 0, 0), p0 = cockpitToWorld(P, k0, c);
  nearV(cockpitToWorld(P, k0, [c[0], c[1], c[2] + 1]), [p0[0], p0[1], p0[2] + 1], 1e-9, "aft → south");
  nearV(cockpitToWorld(P, k0, [c[0], c[1] + 1, c[2]]), [p0[0], p0[1] + 1, p0[2]], 1e-9, "up → up");
  nearV(cockpitToWorld(P, k0, [c[0] + 1, c[1], c[2]]), [p0[0] + 1, p0[1], p0[2]], 1e-9, "right → east");
  assert.throws(() => cockpitToWorld(P, { pos_w: [0, 0, 0], cg_s: [0, 0, 0] }, c), /R_bn or q/);
  assert.throws(() => cockpitToStruct(P, [0, 1]), /cockpit point/);
});

test("quaternions: matToQuat ∘ quatToMat is the identity (up to sign) through every branch; three.js's [x, y, z, w] order", () => {
  const s = Math.SQRT1_2;
  const qs = [[0, 0, 0, 1], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [s, 0, 0, s], [0, s, 0, s], [0.1, -0.7, 0.2, 0.5], [0.6, 0.6, -0.3, 0.1], [-0.2, 0.1, 0.9, -0.1]];
  for (const q0 of qs) {
    const n = Math.hypot(...q0), q = q0.map((v) => v / n);
    const back = matToQuat(quatToMat(q));
    const sign = Math.sign(back[3] * q[3] + back[0] * q[0] + back[1] * q[1] + back[2] * q[2]) || 1;
    nearV(back.map((v) => v * sign), q, 1e-12, `q ${q0}`);
    near(Math.hypot(...back), 1, 1e-12, "unit");
  }
  // [0, 0, sin 45°, cos 45°] turns 90° about +y: −z (forward) → −x
  nearV(mv(quatToMat([0, s, 0, s]), [0, 0, -1]), [-1, 0, 0], 1e-12, "about +y");
});

test("cameraPose: the eye is the camera's cockpit point in the world; the view (camera −z) follows the attitude and the head", () => {
  const cam = [-0.3, 0.95, 0.6];
  for (const [psi, th, ph] of [[0, 0, 0], [90, 5, 0], [271, -3, 20]]) {
    const kin = kinOf(psi, th, ph);
    const pose = cameraPose(P, kin, cam, [0, 0, 0, 1]);
    nearV(pose.eye, cockpitToWorld(P, kin, cam), 1e-12, "eye");
    nearV(mv(quatToMat(pose.quat), [0, 0, -1]), mv(cockpitAxesToWorld(kin), [0, 0, -1]), 1e-12, "looks where the nose points");
  }
  // the head 20° up (about the camera's x) at heading 090: the view rises 20° towards the east
  const up = [Math.sin(10 * D2R), 0, 0, Math.cos(10 * D2R)];
  const v = mv(quatToMat(cameraPose(P, kinOf(90, 0, 0), cam, up).quat), [0, 0, -1]);
  nearV(v, [Math.cos(20 * D2R), Math.sin(20 * D2R), 0], 1e-12, "head up, heading 090");
  // the head 30° left (about the camera's y) at heading 000: the view turns to 330
  const left = [0, Math.sin(15 * D2R), 0, Math.cos(15 * D2R)];
  const w = mv(quatToMat(cameraPose(P, kinOf(0, 0, 0), cam, left).quat), [0, 0, -1]);
  nearV(w, [-Math.sin(30 * D2R), 0, -Math.cos(30 * D2R)], 1e-12, "head left");
});
