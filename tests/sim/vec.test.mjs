// node --test tests/sim/ : sim/vec.js, the vector / matrix / quaternion helpers of the flight model (contract «sim/vec.js»).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as V from "../../sim/vec.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const nearV = (a, b, tol, msg) => a.forEach((x, i) => near(x, b[i], tol, `${msg}[${i}]`));
const D = Math.PI / 180;

test("the module is pure: no imports, no DOM, no time, no randomness", () => {
  const code = fs.readFileSync(ROOT + "sim/vec.js", "utf8");
  assert.ok(!/^\s*import\s/m.test(code), "no import");
  for (const bad of ["Math.random", "Date.now", "document.", "window.", "THREE", "require(", "fetch("]) assert.ok(!code.includes(bad), bad);
});

test("vector arithmetic returns new arrays and leaves its inputs alone", () => {
  const a = [1, 2, 3], b = [4, -5, 6];
  const keep = JSON.stringify([a, b]);
  assert.deepEqual(V.add(a, b), [5, -3, 9]);
  assert.deepEqual(V.sub(a, b), [-3, 7, -3]);
  assert.deepEqual(V.scale(a, 2), [2, 4, 6]);
  assert.deepEqual(V.madd(a, b, 2), [9, -8, 15]);
  assert.equal(V.dot(a, b), 12);
  assert.deepEqual(V.cross([1, 0, 0], [0, 1, 0]), [0, 0, 1], "x × y = z (right-handed)");
  assert.deepEqual(V.cross(a, b), [27, 6, -13]);
  near(V.norm([3, 4, 12]), 13, 1e-15, "norm");
  nearV(V.unit([0, 3, 4]), [0, 0.6, 0.8], 1e-15, "unit");
  assert.deepEqual(V.unit([0, 0, 0]), [0, 0, 0], "the zero vector stays zero (no NaN)");
  assert.equal(JSON.stringify([a, b]), keep, "inputs unchanged");
  assert.notEqual(V.add(a, [0, 0, 0]), a, "a fresh array");
});

test("3×3 matrices: products, transpose, inverse", () => {
  const M = [[2, -1, 0.5], [0.3, 4, -2], [1, 0.2, 3]];
  const I3 = V.mulMM(M, V.inv3(M));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) near(I3[i][j], i === j ? 1 : 0, 1e-14, `M·M⁻¹ ${i}${j}`);
  const v = [0.7, -1.1, 2.3];
  nearV(V.mulMtV(M, v), V.mulMV(V.transpose(M), v), 1e-15, "Mᵀv");
  assert.throws(() => V.inv3([[1, 2, 3], [2, 4, 6], [0, 0, 1]]), /singular/);
});

test("quaternions: Euler round trip, the matrix is a rotation, qRot/qRotInv are inverses", () => {
  for (const [psi, th, ph] of [[0, 0, 0], [30, 10, -20], [359, -45, 170], [180, 80, 5], [91, -5, -179]]) {
    const q = V.qFromEuler(psi * D, th * D, ph * D);
    near(Math.hypot(...q), 1, 1e-15, "unit quaternion");
    const [p2, t2, r2] = V.qToEuler(q);
    near(p2, (psi % 360) * D, 1e-12, `psi ${psi}`); near(t2, th * D, 1e-12, `theta ${th}`); near(r2, ph * D, 1e-12, `phi ${ph}`);
    const R = V.qToMat(q);
    const RtR = V.mulMM(V.transpose(R), R);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) near(RtR[i][j], i === j ? 1 : 0, 1e-14, "orthonormal");
    const v = [1.5, -0.2, 3];
    nearV(V.qRotInv(q, V.qRot(q, v)), v, 1e-14, "round trip");
    // the same rotation as the product of the three elementary ones (ZYX)
    const qz = [Math.cos(psi * D / 2), 0, 0, Math.sin(psi * D / 2)], qy = [Math.cos(th * D / 2), 0, Math.sin(th * D / 2), 0], qx = [Math.cos(ph * D / 2), Math.sin(ph * D / 2), 0, 0];
    nearV(V.qMul(V.qMul(qz, qy), qx), q, 1e-15, "q = qz ⊗ qy ⊗ qx");
  }
  assert.deepEqual(V.qNorm([0, 0, 0, 0]), [1, 0, 0, 0], "a zero quaternion becomes the identity");
  nearV(V.qNorm([2, 0, 0, 0]), [1, 0, 0, 0], 0, "qNorm");
});

test("frames: heading 90° points the nose east, pitch up points it up, roll right drops the right wing", () => {
  nearV(V.qRot(V.qFromEuler(90 * D, 0, 0), [1, 0, 0]), [0, 1, 0], 1e-15, "nose east (NED)");
  nearV(V.qRot(V.qFromEuler(0, 30 * D, 0), [1, 0, 0]), [Math.cos(30 * D), 0, -Math.sin(30 * D)], 1e-15, "nose up = −down");
  nearV(V.qRot(V.qFromEuler(0, 0, 30 * D), [0, 1, 0]), [0, Math.cos(30 * D), Math.sin(30 * D)], 1e-15, "right wing down");
  assert.deepEqual(V.nedToWorld([1, 2, 3]), [2, -3, -1], "W = [e, −d, −n]");
  assert.deepEqual(V.worldToNed([2, -3, -1]), [1, 2, 3], "NED = [−z, x, −y]");
});

test("qDeriv is ½ q ⊗ [0, w] and matches a small rotation", () => {
  const q = V.qFromEuler(0.4, 0.2, -0.3), w = [0.3, -0.2, 0.5], h = 1e-6;
  const dq = V.qDeriv(q, w);
  const ang = V.norm(w) * h, ax = V.unit(w);
  const step = V.qMul(q, [Math.cos(ang / 2), ...V.scale(ax, Math.sin(ang / 2))]);
  for (let i = 0; i < 4; i++) near((step[i] - q[i]) / h, dq[i], 1e-6, `dq/dt[${i}]`);
});
