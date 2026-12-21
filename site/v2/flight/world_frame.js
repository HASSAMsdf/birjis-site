// Where the cockpit camera is in the world (Phase 5, W3; docs/flight-contract.md «Phase 5, lane 2»; decision ق128).
// Pure: no three.js, no DOM, no JSON import; arrays in, arrays out (tests/sim/world_frame.test.mjs).
//
// The cockpit frame (layout.js): +x to the pilot's right, +y up from the cabin floor, +z from the panel face towards the
// pilot (aft), metres. The values file's frame: X aft of the spinner tip, Y right of the centreline, H above the ground of
// the standing aircraft; layout.js puts the panel face at X = panel.x and the floor at H = cabin.floor_h, so
//   X = panel.x + c_z,  Y = c_x,  H = cabin.floor_h + c_y,
// and the structural frame S of the flight model (docs/flight-contract.md «Frames and units») is
//   s = [cg.datum_x − X, Y, −H]   (FRD from the CG datum).  A body vector r_b = s − cg_s (the CG of the current load).
// World W: x east, y up (MSL), z south; NED → W: W = [e, −d, −n]. The flight model's q rotates body → NED.
//
//   cockpitToStruct(P, c) → s                      a cockpit point in S
//   cockpitToWorld(P, kin, c) → [x, y, z]          a cockpit point in W: kin = fdm.kin() ({ pos_w, R_bn | q, cg_s })
//   cockpitAxesToWorld(kin) → 3×3                  the rotation cockpit → W (columns: the cockpit's x, y, z in W)
//   cameraPose(P, kin, camPos, camQuat) → { eye: [x, y, z], quat: [x, y, z, w] }
//       the camera of the cockpit scene (its position and three.js quaternion in the cockpit frame, the cockpit group at
//       the scene origin as main.js keeps it) as a camera of the world (createWorld().update(eye, dt, { quat }))
//   matToQuat(M) → [x, y, z, w]   quatToMat([x, y, z, w]) → M   (three.js's order, M rows)

import { qToMat, nedToWorld } from "../../../sim/vec.js";

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
// cockpit → body (FRD): forward = −c_z, right = c_x, down = −c_y
const B_FROM_C = [[0, 0, -1], [1, 0, 0], [0, -1, 0]];
// NED → W: x = e, y = −d, z = −n
const W_FROM_N = [[0, 1, 0], [0, 0, -1], [-1, 0, 0]];
const mm = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const mv = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];

export function cockpitToStruct(P, c) {
  if (!Array.isArray(c) || c.length !== 3 || !c.every(isNum)) throw new Error("world_frame: a cockpit point is [x, y, z] metres");
  const X = P.v("panel.x") + c[2], H = P.v("cabin.floor_h") + c[1];
  return [P.v("cg.datum_x") - X, c[0], -H];
}

function rbn(kin) {
  if (kin && Array.isArray(kin.R_bn)) return kin.R_bn;
  if (kin && Array.isArray(kin.q)) return qToMat(kin.q);
  throw new Error("world_frame: kin needs R_bn or q (fdm.kin())");
}

export function cockpitToWorld(P, kin, c) {
  if (!kin || !Array.isArray(kin.pos_w) || !Array.isArray(kin.cg_s)) throw new Error("world_frame: kin = fdm.kin() ({ pos_w, R_bn | q, cg_s })");
  const s = cockpitToStruct(P, c), r = [s[0] - kin.cg_s[0], s[1] - kin.cg_s[1], s[2] - kin.cg_s[2]];
  const w = nedToWorld(mv(rbn(kin), r));
  return [kin.pos_w[0] + w[0], kin.pos_w[1] + w[1], kin.pos_w[2] + w[2]];
}

export function cockpitAxesToWorld(kin) {
  return mm(W_FROM_N, mm(rbn(kin), B_FROM_C));
}

export function quatToMat(q) {
  const [x, y, z, w] = q;
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ];
}

// a rotation matrix → a unit quaternion [x, y, z, w] (Shepperd's method: the largest of the four first)
export function matToQuat(M) {
  const t = M[0][0] + M[1][1] + M[2][2];
  let q;
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2;
    q = [(M[2][1] - M[1][2]) / s, (M[0][2] - M[2][0]) / s, (M[1][0] - M[0][1]) / s, 0.25 * s];
  } else if (M[0][0] > M[1][1] && M[0][0] > M[2][2]) {
    const s = Math.sqrt(1 + M[0][0] - M[1][1] - M[2][2]) * 2;
    q = [0.25 * s, (M[0][1] + M[1][0]) / s, (M[0][2] + M[2][0]) / s, (M[2][1] - M[1][2]) / s];
  } else if (M[1][1] > M[2][2]) {
    const s = Math.sqrt(1 + M[1][1] - M[0][0] - M[2][2]) * 2;
    q = [(M[0][1] + M[1][0]) / s, 0.25 * s, (M[1][2] + M[2][1]) / s, (M[0][2] - M[2][0]) / s];
  } else {
    const s = Math.sqrt(1 + M[2][2] - M[0][0] - M[1][1]) * 2;
    q = [(M[0][2] + M[2][0]) / s, (M[1][2] + M[2][1]) / s, 0.25 * s, (M[1][0] - M[0][1]) / s];
  }
  const n = Math.hypot(...q);
  return q.map((v) => v / n);
}

export function cameraPose(P, kin, camPos, camQuat) {
  const M = cockpitAxesToWorld(kin);
  const R = mm(M, quatToMat(Array.isArray(camQuat) ? camQuat : [0, 0, 0, 1]));
  return { eye: cockpitToWorld(P, kin, camPos), quat: matToQuat(R) };
}
