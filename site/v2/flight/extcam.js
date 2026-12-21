// The outside cameras of the flight screen (Phase 5, W8; docs/flight-contract.md «Phase 5, lane 2»; decision ق136): a
// chase camera behind and above the aircraft (its heading followed with a lag, the horizon kept level, look around by drag)
// and a tower camera (a fixed eye at the nearest airport: the tower cab of data/world.json, else above the tallest roof)
// that looks at the aircraft and zooms with the distance; between them and the cockpit a 0.5 s eased move (a cut under
// prefers-reduced-motion). The cockpit eye and its presets stay in camera.js (createCameraRig): this module only takes
// the cockpit camera's pose in the world (world_frame.cameraPose) to move from or to it.
// Pure: no three.js, no DOM, no JSON import, no clock, no randomness (tests/sim/extcam.test.mjs). Quaternions [x, y, z, w]
// in three.js's order (a camera looks along its −z, +y up); world frame W: x east, y up, z south.
//
//   const cam = createExtCam(P, { world, heightAt, reducedMotion, mode })
//        world = data/world.json (the airports and their structures); heightAt(x, z) → ground m MSL (sim/ground.js
//        ground.height); mode = "cockpit" (default) | "chase" | "tower"
//   cam.setMode(name, { instant }) → true if known       cam.cycle() → the next mode (cockpit → chase → tower → cockpit)
//   cam.look(dxPx, dyPx) → true when it turned (chase only: the page sends the cockpit's drags to rig.look)
//   cam.resetLook({ instant })
//   cam.update(dt, { kin, cockpitPose, viewport }) → view
//        kin = fdm.kin(); cockpitPose = { eye, quat, fov } (cameraPose of the rig's camera, and its fov);
//        viewport = { w, h } CSS px
//   view = { mode, eye, quat, fov, near, drawCockpit, showExterior, tween (0..1, or null when still), airport (tower) }
//        drawCockpit: draw the cockpit layer over the world (renderLayered) — only when fully in the cockpit
//        showExterior: show exterior.js's aircraft (not in the cockpit, nor while the eye is inside the airframe)
//   cam.mode, cam.towerEye(kin) → { eye, airport, from: "tower" | "roof" | "field" }, cam.state() / cam.setState(s)
//   cam.setWalk(w | null, { instant }) → true   the walk-around's eye (Phase 6, M7; ق166): while set, the chase mode stands a
//        walker at w.dist metres from w.target(kin) (a world point, called every update), on the side w.az (radians from the
//        nose, clockwise seen from above), w.eyeH metres above the ground there, looking at the target; the drag turns the
//        walker around the target as it turns the chase camera. A new w (another key) moves there like a mode change; null =
//        the chase camera again. cam.walk → the key in use, or null
//
// Helpers (exported for the tests): lookAtQuat(eye, target, up?), slerp(a, b, t), ease(p), wrapAngle(a), chaseEye(...),
// towerFov(P, dist, aspect).

import { qToMat } from "../../../sim/vec.js";
import { FT } from "../../../sim/atmosphere.js";

export const MODES = ["cockpit", "chase", "tower"];
// UI constants: the move between modes (the same 0.5 s and cubic ease as camera.js), the drag (degrees of orbit per CSS
// px), the orbit's limits, how fast a released look stays (none: it stays until reset), where the chase camera looks
// (this far above the CG), the eye inside the airframe (closer than this to the CG: hide the outside model), a teleport
// (a jump larger than this in one update, or a long pause, snaps the lag), and the near planes
export const TWEEN_S = 0.5;
const DRAG_DEG_PX = 0.3;
const ORBIT_PITCH = [-25, 60];        // degrees added to the chase camera's own elevation (down, up)
const AIM_UP_M = 0.6;
const INSIDE_M = 2.5;
const JUMP_M = 300, LONG_DT_S = 1;
const NEAR = { chase: 0.25, tower: 1, cockpit: null };
const RESET_TAU_S = 0.18;             // a look reset glides back this fast (a cut under reduced motion)

const D2R = Math.PI / 180;
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ease = (p) => { const x = clamp(p, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// a camera at eye looking at target, up kept toward `up` (the horizon level): three.js's lookAt for a camera
export function lookAtQuat(eye, target, up = [0, 1, 0]) {
  const z = norm(sub(eye, target));
  let x = cross(up, z);
  if (len(x) < 1e-9) x = cross([0, 0, 1], z);   // looking straight up or down: any right will do
  x = norm(x);
  const y = cross(z, x);
  // rows of the rotation with columns x, y, z → quaternion (Shepperd)
  const m00 = x[0], m01 = y[0], m02 = z[0], m10 = x[1], m11 = y[1], m12 = z[1], m20 = x[2], m21 = y[2], m22 = z[2];
  const tr = m00 + m11 + m22;
  let q;
  if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s]; }
  else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); q = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); q = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]; }
  else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); q = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s]; }
  return q[3] < 0 ? q.map((v) => -v) : q;
}
export function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], bb = b;
  if (d < 0) { d = -d; bb = b.map((v) => -v); }
  if (d > 0.9995) { const r = a.map((v, i) => v + (bb[i] - v) * t), l = Math.hypot(...r); return r.map((v) => v / l); }
  const th = Math.acos(clamp(d, -1, 1)), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
  return a.map((v, i) => wa * v + wb * bb[i]);
}
// where a camera looks (its −z) as a world direction
export const quatForward = (q) => { const [x, y, z, w] = q; return [-(2 * (x * z + w * y)), -(2 * (y * z - w * x)), -(1 - 2 * (x * x + y * y))]; };

// the aircraft's heading in W (radians clockwise from north) from fdm.kin(): the body's x axis on the level; null when the
// nose points (nearly) straight up or down
export function headingOf(kin) {
  const R = Array.isArray(kin.R_bn) ? kin.R_bn : qToMat(kin.q);
  const n = R[0][0], e = R[1][0];
  return Math.hypot(n, e) < 0.1 ? null : Math.atan2(e, n);
}
// the chase eye: dist behind and h above the target along the heading psi, turned by the look (yaw, pitch; radians)
export function chaseEye(target, psi, dist, h, yaw = 0, pitch = 0) {
  const az = psi + yaw, el = clamp(Math.atan2(h, dist) + pitch, -80 * D2R, 85 * D2R), D = Math.hypot(dist, h);
  return [target[0] - Math.sin(az) * Math.cos(el) * D, target[1] + Math.sin(el) * D, target[2] + Math.cos(az) * Math.cos(el) * D];
}
// the tower camera's vertical field of view: the wing span fills cam.tower_frame of the screen's shorter side, held to
// cam.tower_fov_deg
export function towerFov(P, dist, aspect = 1) {
  const span = P.v("wing.span"), frame = P.v("cam.tower_frame"), [lo, hi] = P.v("cam.tower_fov_deg");
  const ang = 2 * Math.atan(span / (2 * frame * Math.max(1, dist)));
  const v = aspect >= 1 ? ang : 2 * Math.atan(Math.tan(ang / 2) / aspect);
  return clamp(v / D2R, lo, hi);
}

export function createExtCam(P, opts = {}) {
  if (!P || typeof P.v !== "function") throw new Error("extcam: createExtCam(P) needs sim/params.js");
  const W = opts.world;
  if (!W || !Array.isArray(W.airports)) throw new Error("extcam: createExtCam(P, { world }) needs data/world.json");
  const heightAt = typeof opts.heightAt === "function" ? opts.heightAt : null;
  const reduced = !!opts.reducedMotion;
  const [CH_D, CH_H] = P.v("cam.chase_m"), CH_TAU = P.v("cam.chase_tau_s"), CH_FOV = P.v("cam.chase_fov_deg"), ROOF = P.v("cam.roof_eye_m"), MIN_AGL = P.v("cam.min_agl_m");
  let mode = MODES.includes(opts.mode) ? opts.mode : "cockpit";
  let tw = null;           // { from: { eye, quat, fov }, fromMode, p }
  let last = null;         // the last view (the start of the next move)
  let psiS = null, lastCg = null;
  let lookYaw = 0, lookPitch = 0, resetting = false;
  let walk = null;         // { key, target(kin), az, dist, eyeH }

  const aptElev = (a) => (heightAt ? heightAt(a.pos[0], a.pos[1]) : a.elev_ft * FT);
  function towerEye(kin) {
    const p = kin.pos_w;
    let best = null, bd = Infinity;
    for (const a of W.airports) { const d = Math.hypot(a.pos[0] - p[0], a.pos[1] - p[2]); if (d < bd) { bd = d; best = a; } }
    const st = best.structures || [], tower = st.find((s) => s.kind === "tower" && isNum(s.eye_h_m));
    const el = best.elev_ft * FT;
    if (tower) return { eye: [tower.pos[0], el + tower.eye_h_m, tower.pos[1]], airport: best.ident, from: "tower" };
    const tall = st.filter((s) => Array.isArray(s.size_m) && Array.isArray(s.pos)).sort((a, b) => b.size_m[2] - a.size_m[2])[0];
    if (tall) return { eye: [tall.pos[0], el + tall.size_m[2] + ROOF, tall.pos[1]], airport: best.ident, from: "roof" };
    return { eye: [best.pos[0], aptElev(best) + ROOF, best.pos[1]], airport: best.ident, from: "field" };
  }

  function setMode(name, o = {}) {
    if (!MODES.includes(name)) return false;
    if (name === mode && !tw) return true;
    if (last && !o.instant && !reduced) tw = { from: { eye: last.eye.slice(), quat: last.quat.slice(), fov: last.fov }, fromMode: last.mode, p: 0 };
    else tw = null;
    mode = name;
    if (name !== "chase") resetLook({ instant: true });
    return true;
  }
  function setWalk(w, o = {}) {
    if (w && (typeof w.target !== "function" || !isNum(w.az) || !isNum(w.dist) || !isNum(w.eyeH))) throw new Error("extcam: setWalk({ key, target(kin), az, dist, eyeH })");
    const key = w ? String(w.key ?? "") : null;
    if ((walk ? walk.key : null) === key) { if (w) Object.assign(walk, { target: w.target, az: w.az, dist: w.dist, eyeH: w.eyeH }); return true; }   // the same place: no move
    if (last && !o.instant && !reduced) tw = { from: { eye: last.eye.slice(), quat: last.quat.slice(), fov: last.fov }, fromMode: last.mode, p: 0 };
    walk = w ? { key, target: w.target, az: w.az, dist: w.dist, eyeH: w.eyeH } : null;
    resetLook({ instant: true });
    return true;
  }
  function cycle() { const m = MODES[(MODES.indexOf(mode) + 1) % MODES.length]; setMode(m); return m; }
  function look(dx, dy) {
    if (mode !== "chase" || !isNum(dx) || !isNum(dy)) return false;
    resetting = false;
    lookYaw = wrapAngle(lookYaw - dx * DRAG_DEG_PX * D2R);   // the scene follows the finger
    lookPitch = clamp(lookPitch + dy * DRAG_DEG_PX * D2R, ORBIT_PITCH[0] * D2R, ORBIT_PITCH[1] * D2R);
    return true;
  }
  function resetLook(o = {}) {
    if (o.instant || reduced) { lookYaw = 0; lookPitch = 0; resetting = false; }
    else resetting = true;
  }

  function target(m, kin, cockpitPose, aspect) {
    if (m === "cockpit") {
      if (!cockpitPose) throw new Error("extcam: update needs cockpitPose ({ eye, quat, fov }) for the cockpit");
      return { eye: cockpitPose.eye.slice(), quat: cockpitPose.quat.slice(), fov: isNum(cockpitPose.fov) ? cockpitPose.fov : CH_FOV };
    }
    const cg = kin.pos_w;
    if (m === "chase" && walk) {
      // the walker: a heading from the target (north = −z, east = +x), turned by the look; the eye at a standing height
      const tgt = walk.target(kin), az = (psiS ?? 0) + walk.az + lookYaw, D = walk.dist;
      const eye = [tgt[0] + Math.sin(az) * D, 0, tgt[2] - Math.cos(az) * D];
      const g = heightAt ? heightAt(eye[0], eye[2]) : tgt[1] - walk.eyeH;
      eye[1] = g + walk.eyeH + Math.tan(clamp(lookPitch, ORBIT_PITCH[0] * D2R, ORBIT_PITCH[1] * D2R)) * D;
      return { eye, quat: lookAtQuat(eye, tgt), fov: CH_FOV };
    }
    if (m === "chase") {
      const tgt = [cg[0], cg[1] + AIM_UP_M, cg[2]];
      const eye = chaseEye(tgt, psiS, CH_D, CH_H, lookYaw, lookPitch);
      if (heightAt) { const g = heightAt(eye[0], eye[2]) + MIN_AGL; if (eye[1] < g) eye[1] = g; }
      return { eye, quat: lookAtQuat(eye, tgt), fov: CH_FOV };
    }
    const t = towerEye(kin), d = len(sub(cg, t.eye));
    return { eye: t.eye, quat: lookAtQuat(t.eye, cg), fov: towerFov(P, d, aspect), airport: t.airport };
  }

  function update(dt, o = {}) {
    const kin = o.kin;
    if (!kin || !Array.isArray(kin.pos_w)) throw new Error("extcam: update(dt, { kin }) needs fdm.kin()");
    dt = isNum(dt) ? Math.max(0, dt) : 0;
    const vp = o.viewport || { w: 16, h: 9 }, aspect = vp.w > 0 && vp.h > 0 ? vp.w / vp.h : 16 / 9;
    // the chase lag: the heading followed with the time constant cam.chase_tau_s (snapped on a jump or a long pause)
    const psi = headingOf(kin), cg = kin.pos_w;
    const snap = psiS == null || !lastCg || len(sub(cg, lastCg)) > JUMP_M || dt > LONG_DT_S;
    if (psi != null) psiS = snap ? psi : wrapAngle(psiS + wrapAngle(psi - psiS) * (1 - Math.exp(-dt / CH_TAU)));
    if (psiS == null) psiS = 0;
    lastCg = cg.slice();
    if (resetting) { const k = 1 - Math.exp(-dt / RESET_TAU_S); lookYaw -= lookYaw * k; lookPitch -= lookPitch * k; if (Math.abs(lookYaw) < 1e-3 && Math.abs(lookPitch) < 1e-3) { lookYaw = lookPitch = 0; resetting = false; } }
    const to = target(mode, kin, o.cockpitPose, aspect);
    let v = to, tween = null;
    if (tw) {
      tw.p = Math.min(1, tw.p + dt / TWEEN_S);
      if (tw.p > 1 - 1e-9) tw.p = 1;   // numerical: n frames of TWEEN_S/n end the move
      const e = ease(tw.p);
      v = { ...to, eye: lerp3(tw.from.eye, to.eye, e), quat: slerp(tw.from.quat, to.quat, e), fov: tw.from.fov + (to.fov - tw.from.fov) * e };
      tween = tw.p;
      if (tw.p >= 1) tw = null;
    }
    const inside = len(sub(v.eye, cg)) < INSIDE_M;
    const still = !tw;
    const view = {
      mode, eye: v.eye, quat: v.quat, fov: v.fov, near: NEAR[mode], tween: still ? null : tween,
      drawCockpit: mode === "cockpit" && still,
      showExterior: !(mode === "cockpit" && still) && !inside,
      airport: to.airport || null,
    };
    last = view;
    return view;
  }

  return {
    get mode() { return mode; },
    setMode, cycle, look, resetLook, update, towerEye, setWalk,
    get walk() { return walk ? walk.key : null; },
    lookAngles() { return { yaw: lookYaw, pitch: lookPitch }; },
    state() { return { mode, lookYaw, lookPitch }; },
    setState(s = {}) { if (MODES.includes(s.mode)) { mode = s.mode; tw = null; } if (isNum(s.lookYaw)) lookYaw = s.lookYaw; if (isNum(s.lookPitch)) lookPitch = s.lookPitch; },
  };
}
