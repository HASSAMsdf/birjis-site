// Small vector, matrix and quaternion helpers for the flight model (Node + browser). No three.js in sim/.
// Pure: no imports, no DOM, no time, no randomness, no state. Every function returns a new array and never changes its inputs
// (docs/flight-contract.md, «Phase 4: flight model», sim/vec.js).
// - vectors: plain arrays [x, y, z]; 3×3 matrices: arrays of 3 rows; quaternions [w, x, y, z] (Hamilton product).
// - the attitude quaternion q rotates body axes B (FRD: x forward, y right, z down) to NED: v_ned = q ⊗ v_b ⊗ q*.
// - the world frame W of the contract is x east, y up, z south: W = [e, −d, −n], NED = [−z, x, −y].

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
/** a + b·s */
export const madd = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
/** the unit vector along a; the zero vector gives [0, 0, 0] (never NaN) */
export function unit(a) {
  const n = norm(a);
  return n > 0 ? [a[0] / n, a[1] / n, a[2] / n] : [0, 0, 0];
}

// ---- 3×3 matrices (arrays of rows) ----
export const mulMV = (M, v) => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];
/** Mᵀ·v */
export const mulMtV = (M, v) => [
  M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2],
  M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2],
  M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2],
];
export function mulMM(A, B) {
  const r = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
  return r;
}
export const transpose = (M) => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]];
/** the inverse by cofactors; a singular matrix throws (an inertia tensor never is) */
export function inv3(M) {
  const [[a, b, c], [d, e, f], [g, h, i]] = M;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  if (!(Math.abs(det) > 0) || !Number.isFinite(det)) throw new Error("vec.inv3: singular matrix");
  const k = 1 / det;
  return [
    [A * k, -(b * i - c * h) * k, (b * f - c * e) * k],
    [B * k, (a * i - c * g) * k, -(a * f - c * d) * k],
    [C * k, -(a * h - b * g) * k, (a * e - b * d) * k],
  ];
}

// ---- quaternions [w, x, y, z] ----
export function qMul(a, b) {
  return [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ];
}
/** q / |q|; the zero quaternion (or a non-finite one) gives the identity */
export function qNorm(q) {
  const n = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  return n > 0 && Number.isFinite(n) ? [q[0] / n, q[1] / n, q[2] / n, q[3] / n] : [1, 0, 0, 0];
}
/** R_bn of a unit quaternion: v_ned = R_bn·v_b */
export function qToMat(q) {
  const [w, x, y, z] = q;
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ];
}
/** body → NED */
export const qRot = (q, v) => mulMV(qToMat(q), v);
/** NED → body */
export const qRotInv = (q, v) => mulMtV(qToMat(q), v);
/** ZYX Euler angles (heading psi clockwise from north, pitch theta nose up, roll phi right wing down) → q (B → NED) */
export function qFromEuler(psi, theta, phi) {
  const cy = Math.cos(psi / 2), sy = Math.sin(psi / 2);
  const cp = Math.cos(theta / 2), sp = Math.sin(theta / 2);
  const cr = Math.cos(phi / 2), sr = Math.sin(phi / 2);
  return [
    cy * cp * cr + sy * sp * sr,
    cy * cp * sr - sy * sp * cr,
    cy * sp * cr + sy * cp * sr,
    sy * cp * cr - cy * sp * sr,
  ];
}
/** q → [psi, theta, phi]: psi in [0, 2π), theta in [−π/2, π/2], phi in (−π, π] */
export function qToEuler(q) {
  const [w, x, y, z] = q;
  const phi = Math.atan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y));
  const s = 2 * (w * y - z * x);
  const theta = Math.asin(s > 1 ? 1 : s < -1 ? -1 : s);
  let psi = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));
  if (psi < 0) psi += 2 * Math.PI;
  if (psi >= 2 * Math.PI) psi -= 2 * Math.PI;
  return [psi, theta, phi];
}
/** dq/dt = ½ q ⊗ [0, w_b] for body rates w_b (rad/s) */
export function qDeriv(q, w) {
  const [a, b, c, d] = q;
  return [
    0.5 * (-b * w[0] - c * w[1] - d * w[2]),
    0.5 * (a * w[0] + c * w[2] - d * w[1]),
    0.5 * (a * w[1] - b * w[2] + d * w[0]),
    0.5 * (a * w[2] + b * w[1] - c * w[0]),
  ];
}

// ---- NED ↔ world W (x east, y up, z south) ----
export const nedToWorld = (v) => [v[1], -v[2], -v[0]];
export const worldToNed = (v) => [-v[2], v[0], -v[1]];
