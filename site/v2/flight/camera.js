// Camera presets for the live cockpit (docs/flight-contract.md, "Interaction"): eye, panel, pfd, switches, pedestal, fuel.
// A 0.5 s ease between presets (a cut under prefers-reduced-motion), and a head look by drag around the camera point.
//
//   const rig = createCameraRig(camera, layout, { viewport: { w, h }, preset: "eye", reducedMotion, cockpit })
//   cockpit (optional) = createCockpit(): the presets that look at the panel hide the yokes (cockpit.setYokesHidden), "eye" shows them
//   rig.setPreset(name, { instant })   → true if the name is known
//   rig.look(dxPx, dyPx)               turns the head (the scene follows the finger), within the preset's limits
//   rig.resetLook({ instant })
//   rig.update(dt)                     → true while the camera moves (tween or a fresh look/resize)
//   rig.onChange(cb)                   cb({ preset, phase: "start" | "end" | "look" | "resize" }); returns an unsubscribe function
//   rig.setViewport(w, h)              CSS px of the canvas; sets camera.aspect and refits the presets
//   rig.focus(ids, { instant })        frames those elements (a temporary preset named "focus")
//   rig.preset, rig.presets, rig.pose(), rig.dispose()
//
// The camera lives in the cockpit frame (layout.js): add it to cockpit.group, or keep the group at the scene origin.
// Presets come from layout.presets(): "eye" = the left seat looking at the PFD, the rest fit their elements' corners seen from
// the eye's side; where that would make the panel smaller than minPx CSS px per panel unit (a phone held upright) the view
// zooms in on the preset's focus elements and the head look pans across the rest. Tween time and margins are UI constants.

import * as THREE from "three";

const D2R = Math.PI / 180;
const TWEEN_S = 0.5;
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createCameraRig(camera, layout, opts = {}) {
  if (!camera || !layout) throw new Error("camera: camera and layout are required");
  camera.rotation.order = "YXZ";
  let presets = layout.presets();
  const s = layout.s;
  const listeners = new Set();
  let vw = (opts.viewport && opts.viewport.w) || 1280, vh = (opts.viewport && opts.viewport.h) || 800;
  const mq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  const reduced = () => (opts.reducedMotion !== undefined ? !!opts.reducedMotion : !!(mq && mq.matches));

  let name = null, base = null, lookY = 0, lookP = 0, tw = null, fresh = false;
  const cur = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, fov: camera.fov };

  const emit = (phase) => { for (const cb of [...listeners]) { try { cb({ preset: name, phase }); } catch (e) { setTimeout(() => { throw e; }); } } };
  const anglesOf = (f) => ({ yaw: Math.atan2(-f.x, -f.z), pitch: Math.asin(Math.max(-1, Math.min(1, f.y))) });

  // the pose of a preset at the current aspect: { pos, yaw, pitch, fov, pr }
  function poseOf(pr) {
    const aspect = vw / vh, fov = aspect < 1 ? pr.fov[1] : pr.fov[0];
    if (pr.type === "eye") {
      const pos = new THREE.Vector3(...pr.pos), f = new THREE.Vector3(...pr.target).sub(pos).normalize();
      return { pos, ...anglesOf(f), fov, pr };
    }
    const tanV = Math.tan((fov * D2R) / 2), tanH = tanV * aspect, mg = 1 - (pr.margin || 0.06);
    const f = new THREE.Vector3(...pr.dir).negate().normalize();
    const up0 = Math.abs(f.y) > 0.95 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const r = new THREE.Vector3().crossVectors(f, up0).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    const pts = pr.points.map((p) => new THREE.Vector3(...p));
    const target = new THREE.Vector3(...pr.target);
    const ranges = (list, t) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const p of list) { const q = p.clone().sub(t); const x = q.dot(r), y = q.dot(u); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [a, b, c, d]; };
    for (let i = 0; i < 2; i++) { const [a, b, c, d] = ranges(pts, target); target.addScaledVector(r, (a + b) / 2).addScaledVector(u, (c + d) / 2); }
    // the distance at which every point fits (|x| ≤ (D + depth)·tan, with the margin)
    const fitD = (list, t) => { let D = 0.12; for (const p of list) { const q = p.clone().sub(t), x = q.dot(r), y = q.dot(u), z = q.dot(f); D = Math.max(D, Math.abs(x) / (tanH * mg) - z, Math.abs(y) / (tanV * mg) - z); } return D; };
    let D = fitD(pts, target);
    // readability: when a panel unit would be smaller than minPx CSS px, come closer, centred on the focus elements (all of
    // them still in view, and the view kept inside the preset's box); the head look pans across the rest
    const px = (vh / 2 / (D * tanV)) * s;
    if (pr.minPx && px < pr.minPx && pr.focus && pr.focus.length) {
      const fp = pr.focus.map((p) => new THREE.Vector3(...p)), [fa, fb, fc, fd] = ranges(fp, target);
      const ft = target.clone().addScaledVector(r, (fa + fb) / 2).addScaledVector(u, (fc + fd) / 2);
      const D2 = Math.min(D, Math.max(0.12, (vh / 2) * s / (pr.minPx * tanV), fitD(fp, ft)));
      const [a, b, c, d] = ranges(pts, target);
      const hx = D2 * tanH * mg, hy = D2 * tanV * mg, cl = (x, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, x)));
      const fx = cl((fa + fb) / 2, a + hx, b - hx), fy = cl((fc + fd) / 2, c + hy, d - hy);
      target.addScaledVector(r, fx).addScaledVector(u, fy); D = D2;
    }
    const pos = target.clone().addScaledVector(f, -D);
    return { pos, ...anglesOf(f), fov, pr };
  }
  const clampLook = () => {
    const pr = base && base.pr; if (!pr) return;
    lookY = Math.max(pr.yaw[0] * D2R, Math.min(pr.yaw[1] * D2R, lookY));
    lookP = Math.max(pr.pitch[0] * D2R, Math.min(pr.pitch[1] * D2R, lookP));
    const p = base.pitch + lookP, lim = 85 * D2R; if (p > lim) lookP = lim - base.pitch; if (p < -lim) lookP = -lim - base.pitch;
  };
  function apply() {
    camera.position.copy(cur.pos); camera.rotation.set(cur.pitch, cur.yaw, 0, "YXZ");
    if (camera.fov !== cur.fov || camera.aspect !== vw / vh) { camera.fov = cur.fov; camera.aspect = vw / vh; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }
  const goal = () => ({ pos: base.pos.clone(), yaw: base.yaw + lookY, pitch: base.pitch + lookP, fov: base.fov });
  function startTo(instant) {
    const g = goal();
    if (instant || reduced() || !name) { tw = null; cur.pos.copy(g.pos); cur.yaw = g.yaw; cur.pitch = g.pitch; cur.fov = g.fov; apply(); fresh = true; return; }
    tw = { t: 0, from: { pos: cur.pos.clone(), yaw: cur.yaw, pitch: cur.pitch, fov: cur.fov }, to: g };
  }

  function setPreset(n, o = {}) {
    if (n !== "focus") presets = { ...layout.presets(), focus: presets.focus };   // the layout's variant may have changed
    const pr = presets[n]; if (!pr) return false;
    const had = name !== null; name = n; base = poseOf(pr); lookY = 0; lookP = 0;
    if (opts.cockpit && typeof opts.cockpit.setYokesHidden === "function") opts.cockpit.setYokesHidden(!!pr.hideYokes);
    startTo(o.instant || !had); emit("start"); if (!tw) emit("end");
    return true;
  }
  function look(dx, dy) {
    if (!base || tw) return;
    const k = ((cur.fov * D2R) / vh);
    lookY += num(dx) * k; lookP += num(dy) * k; clampLook();
    const g = goal(); cur.yaw = g.yaw; cur.pitch = g.pitch; apply(); fresh = true; emit("look");
  }
  const num = (x) => (Number.isFinite(x) ? x : 0);
  function resetLook(o = {}) { lookY = 0; lookP = 0; if (base) { startTo(o.instant); if (!tw) emit("look"); } }
  function update(dt = 1 / 60) {
    if (tw) {
      tw.t = Math.min(1, tw.t + num(dt) / TWEEN_S);
      const e = ease(tw.t), a = tw.from, b = tw.to;
      cur.pos.lerpVectors(a.pos, b.pos, e); cur.yaw = a.yaw + wrap(b.yaw - a.yaw) * e; cur.pitch = a.pitch + (b.pitch - a.pitch) * e; cur.fov = a.fov + (b.fov - a.fov) * e;
      apply();
      if (tw.t >= 1) { tw = null; emit("end"); }
      return true;
    }
    if (fresh) { fresh = false; return true; }
    return false;
  }
  function setViewport(w, h) {
    if (!(w > 0 && h > 0)) return;
    vw = w; vh = h; camera.aspect = w / h; camera.updateProjectionMatrix();
    if (!base) return;
    base = poseOf(base.pr); clampLook();
    if (tw) tw.to = goal(); else { const g = goal(); cur.pos.copy(g.pos); cur.yaw = g.yaw; cur.pitch = g.pitch; cur.fov = g.fov; apply(); fresh = true; }
    emit("resize");
  }
  // a temporary preset framing some elements (seen from the eye's side, the way the other presets are)
  function focus(ids, o = {}) {
    const rows = (ids || []).map((id) => layout.byId.get(id)).filter((c) => c && layout.inVariant(c));
    if (!rows.length) return false;
    const pts = rows.flatMap((c) => Array.from({ length: layout.copies(c) }, (_, i) => layout.corners(c, i))).flat();
    const cen = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
    const eye = layout.eye, nrm = rows.map((c) => layout.frame(c).n).reduce((a, n) => [a[0] + n[0], a[1] + n[1], a[2] + n[2]], [0, 0, 0]);
    const toEye = new THREE.Vector3(eye[0] - cen[0], eye[1] - cen[1], eye[2] - cen[2]).normalize(), nv = new THREE.Vector3(...nrm).normalize();
    const dir = toEye.multiplyScalar(0.65).add(nv.multiplyScalar(0.35)).normalize();
    presets.focus = { name: "focus", type: "fit", hideYokes: !rows.some((c) => c.camera === "eye"), target: cen, dir: dir.toArray(), points: pts, focus: pts, ids: rows.map((c) => c.id), fov: [40, 40], minPx: 1.2, yaw: [-45, 45], pitch: [-40, 40], margin: 0.25 };
    return setPreset("focus", o);
  }

  if (opts.viewport) { camera.aspect = vw / vh; camera.updateProjectionMatrix(); }
  setPreset(opts.preset && presets[opts.preset] ? opts.preset : "eye", { instant: true });

  return {
    get preset() { return name; },
    get presets() { return Object.keys(presets).filter((k) => k !== "focus"); },
    get moving() { return !!tw; },
    setPreset, look, resetLook, update, setViewport, focus,
    pose: () => ({ pos: cur.pos.toArray(), yaw: cur.yaw, pitch: cur.pitch, fov: cur.fov, look: [lookY, lookP] }),
    onChange(cb) { listeners.add(cb); return () => listeners.delete(cb); },
    dispose() { listeners.clear(); tw = null; },
  };
}
