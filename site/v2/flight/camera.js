// Camera presets for the live cockpit (docs/flight-contract.md, "Interaction"): eye, the presets of the controls data (panel, pfd,
// switches, pedestal, fuel) and the derived near view "yoke" (layout.js). A 0.5 s ease between presets (a cut under
// prefers-reduced-motion), and a head look by drag around the camera point.
//
//   const rig = createCameraRig(camera, layout, { viewport: { w, h }, preset: "eye", reducedMotion, cockpit })
//   cockpit (optional) = createCockpit(): the presets that look at the panel hide the yokes (cockpit.setYokesHidden), "eye" and
//            "yoke" show them; its highlights() also choose the part of a split preset (below) when the caller names none
//   rig.setPreset(name, { instant, part, show })  → true if the name is known. part = which part of a split preset; show = ids
//                                      the view must hold (the part holding most of them); else the lit elements, else the part
//                                      already shown, else the first
//   rig.views()                        → [{ name, part, parts, axis, path, of, ids }] the views the bar offers at this viewport: one
//                                      per preset, or one per part of a split preset (path = the cuts that made the part, e.g.
//                                      [["x", 0], ["y", 1]] = the left half's lower part; "x": 0 left, 1 right; "y": 0 top,
//                                      1 bottom; axis = the first cut's; ids = the part's elements, null when the preset is whole)
//   rig.look(dxPx, dyPx)               turns the head (the scene follows the finger), within the preset's limits
//   rig.resetLook({ instant })
//   rig.update(dt)                     → true while the camera moves (tween or a fresh look/resize)
//   rig.zoom(k)                        the picture k times larger (1 to ZOOM_MAX in all) in the view on show, as a pinch or the wheel does it;
//                                      a new view starts at 1. rig.zoomed = how much now
//   rig.onChange(cb)                   cb({ preset, part, phase: "start" | "end" | "look" | "resize" }); returns an unsubscribe
//   rig.setViewport(w, h)              CSS px of the canvas; sets camera.aspect and refits the presets (and may split or join them)
//   rig.focus(ids, { instant, frame, points, open }) frames those elements, or the ids of `frame`, or the points of the cockpit frame
//                                      in `points` (a temporary preset named "focus"; a group sheet's zoom, a lesson's hotspots in
//                                      spot.js, the test hook); focusIds are `ids` either way, and null with `open`;
//                                      the wheels show only when a wheel or a key on one is among them (zoomSets below splits a
//                                      sheet's elements so that a zoom never mixes the two)
//   rig.focusIds                       → the ids that preset frames while it is the current one, else null (main.js then lays out
//                                      the hit buttons of those elements only, decision ق53)
//   rig.setBare(bool)                  the touch controls stepped aside: the flight view leaves them no room
//   rig.setView("fly" | "explore", { top, instant })   what the pilot's eye is for: "fly" = the runway over the glareshield and the
//                                      displays whole between the touch controls (flyframe.js, for the stage's size; top = the px
//                                      the page's bar covers); "explore" (the default) = the seat looking at the panel. Only the
//                                      preset "eye" differs; a change while it is shown is a move like any other
//   rig.setPlay(on, { t, r, b, l })    the flight over the whole screen (docs/cockpit-restore-contract.md §5): no bar, and the px of the
//                                      screen's safe area; the flight view is then flyframe.js's «Play» (controls.js setPlay calls it)
//   rig.lens(worldCamera, on)          every frame in flight, after world.update(): gives the world's camera the same shifted lens as
//                                      the cockpit's (flyframe.js), so the outside stays where the windshield shows it; on = false
//                                      while an outside camera draws (extcam's view.drawCockpit). Until the first call the flight
//                                      view turns the head instead
//   rig.view, rig.top, rig.fly         → the view; the px the bar covers; the frame of the flight view at this viewport (flyFrame())
//   rig.viewport                       → { w, h }, the CSS px it was given last
//   rig.preset, rig.part, rig.presets, rig.dispose()
//   rig.pose(end)                      → { pos, yaw, pitch, fov, shift, look } now; end = true: where the move under way ends
//
// The camera lives in the cockpit frame (layout.js): add it to cockpit.group, or keep the group at the scene origin.
// Presets come from layout.presets(): "eye" = the left seat looking at the PFD; a fit preset frames ALL its elements' corners seen
// from the eye's side, at the viewport's aspect (a phone held upright backs off until the whole width fits). A fit preset that,
// fitted whole, would put its controls closer than a 44 px tap target (the preset's `spacing`, layout.js) is split into parts
// (any aspect, up to MAX_PARTS): the part with the fewest px per metre is cut in two between its designated groups, along the axis that
// limits its fit (else the other one), at the cut that gives the halves the most px per metre, until every part brings the spacing
// to 44 px, or MAX_PARTS, or a cut no longer helps (it gains under 5 %). A preset
// with elements on the glareshield is first cut between them and the panel's face. Tween time, margins and MAX_PARTS are UI constants.

import * as THREE from "three";
import { flyFrame, flyGeom, FLY_TOP } from "./flyframe.js";

const D2R = Math.PI / 180;
const ZOOM_MAX = 4;   // UI: the most a pinch enlarges a view of the cockpit
const TWEEN_S = 0.5;
const MIN_PX = 44;   // a tap target (hits.js MIN_TARGET): the spacing a fit must give a preset's controls
// The views the student knows by their two halves («يسار» and «يمين», as in the reference of 28/12): cut left and right at every size, whatever
// their spacing; a small screen may cut a half further, below HALF_PX between its controls (from there to MIN_PX the nearest ones share
// a button that opens them side by side, hits.js)
const HALVES = new Set(["panel", "mfd", "switches"]), HALF_PX = 34;
const MAX_PARTS = 4;   // UI: at most this many parts of one preset in the bar
const GAIN = 1.05;     // UI: a cut must bring its part at least 5 % more px per metre
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const PART_AR = { x: ["اليسار", "اليمين"], y: ["الأعلى", "الأسفل"] };
const MID_AR = { x: "الوسط", y: "الوسط" };
// the words of a part of a split view from its cuts (camera.js views().path: [["x", 0], ["y", 1]] = the left half's lower part):
// each axis's cuts narrow an interval of the whole; its middle says left / middle / right (top / middle / bottom)
export function partWords(path, axis, part) {
  const cuts = Array.isArray(path) && path.length ? path : axis ? [[axis, part]] : [];
  const iv = { x: [0, 1], y: [0, 1] }, used = [];
  for (const [ax, side] of cuts) {
    if (!iv[ax]) continue;
    const [a, b] = iv[ax], m = (a + b) / 2;
    iv[ax] = side ? [m, b] : [a, m];
    if (!used.includes(ax)) used.push(ax);
  }
  const word = (ax) => { const m = (iv[ax][0] + iv[ax][1]) / 2; return m < 1 / 3 ? PART_AR[ax][0] : m > 2 / 3 ? PART_AR[ax][1] : MID_AR[ax]; };
  const w = ["x", "y"].filter((ax) => used.includes(ax)).map(word);
  return w.length ? w.join(" ") : String((part | 0) + 1);
}

// The zooms of a group sheet (pure, decision ق56): its elements split into what one frame can show. The keys on each wheel
// (layout.mountOf) are one zoom per wheel, framed on their own with the wheel shown around them (the whole wheel would make them
// small); when the wheel is among the elements it keeps its button there too (`ids`), under its keys. Every other element is one
// zoom, framed with the wheels hidden, so that a panel element is never framed through a wheel. A part of a wheel in no group: a zoom of its own.
// -> [{ ids, frame, wheel: copy | null }] (ids = the elements that get buttons, frame = those the camera frames), the panel's first,
// then the wheels in order.
export function zoomSets(ids, layout) {
  const rows = [...new Set(ids || [])].map((id) => layout.byId.get(id)).filter((c) => c && layout.inVariant(c));
  const hasYoke = rows.some((c) => c.art === "yoke");
  // a wheel brings the keys of its groups; a part of it with no group (the chart light's knob under the hub) comes only when it is asked for,
  // and then in a zoom of its own: in the keys' frame it would make them smaller than a tap target on a phone
  const keys = hasYoke ? [...layout.byId.values()].filter((c) => layout.inVariant(c) && layout.mountOf(c) && c.group) : [];
  for (const c of rows) if (layout.mountOf(c) && !keys.includes(c)) keys.push(c);
  const rest = rows.filter((c) => c.art !== "yoke" && !layout.mountOf(c));
  const wheels = new Map(), alone = [];
  for (const c of keys) { const k = layout.mountOf(c).yoke; if (!c.group) alone.push([k, c.id]); else { if (!wheels.has(k)) wheels.set(k, []); wheels.get(k).push(c.id); } }
  const out = rest.length ? [{ ids: rest.map((c) => c.id), frame: rest.map((c) => c.id), wheel: null }] : [];
  for (const k of [...wheels.keys()].sort((a, b) => a - b)) out.push({ ids: hasYoke ? [...wheels.get(k), "yoke"] : wheels.get(k).slice(), frame: wheels.get(k), wheel: k });
  for (const [k, id] of alone) out.push({ ids: hasYoke ? [id, "yoke"] : [id], frame: [id], wheel: k });
  return out;
}

export function createCameraRig(camera, layout, opts = {}) {
  if (!camera || !layout) throw new Error("camera: camera and layout are required");
  camera.rotation.order = "YXZ";
  let presets = layout.presets();
  const listeners = new Set();
  let vw = (opts.viewport && opts.viewport.w) || 1280, vh = (opts.viewport && opts.viewport.h) || 800;
  const mq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  const reduced = () => (opts.reducedMotion !== undefined ? !!opts.reducedMotion : !!(mq && mq.matches));

  let view = "explore", top = FLY_TOP, lensOn = false;   // the pilot's eye: what it is for, and the page's bar over the stage (setView)
  let name = null, base = null, lookY = 0, lookP = 0, tw = null, fresh = false;
  const cur = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, fov: camera.fov, shift: 0 };

  const emit = (phase) => { for (const cb of [...listeners]) { try { cb({ preset: name, part: base ? base.part : 0, phase }); } catch (e) { setTimeout(() => { throw e; }); } } };
  const anglesOf = (f) => ({ yaw: Math.atan2(-f.x, -f.z), pitch: Math.asin(Math.max(-1, Math.min(1, f.y))) });

  // the basis of a fit preset: f = the view direction, r = screen right, u = screen up
  function basisOf(pr) {
    const f = new THREE.Vector3(...pr.dir).negate().normalize();
    const up0 = Math.abs(f.y) > 0.95 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const r = new THREE.Vector3().crossVectors(f, up0).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    return { f, r, u };
  }
  const lens = (pr) => { const aspect = vw / vh, fov = aspect < 1 ? pr.fov[1] : pr.fov[0], tanV = Math.tan((fov * D2R) / 2); return { fov, tanV, tanH: tanV * aspect, mg: 1 - (pr.margin || 0.06) }; };
  // the target and distance at which every point fits (|x| ≤ (D + depth)·tan, with the margin)
  function fitTo(points, pr, B, L) {
    const pts = points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p)));
    const target = new THREE.Vector3(...pr.target);
    const ranges = (t) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const p of pts) { const q = p.clone().sub(t); const x = q.dot(B.r), y = q.dot(B.u); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [a, b, c, d]; };
    for (let i = 0; i < 2; i++) { const [a, b, c, d] = ranges(target); target.addScaledVector(B.r, (a + b) / 2).addScaledVector(B.u, (c + d) / 2); }
    let D = 0.1;   // no nearer than this (m); the halves of the trim switch on the wheel are 13 mm apart, which is 44 px from here on the lowest stage
    for (const p of pts) { const q = p.clone().sub(target), x = q.dot(B.r), y = q.dot(B.u), z = q.dot(B.f); D = Math.max(D, Math.abs(x) / (L.tanH * L.mg) - z, Math.abs(y) / (L.tanV * L.mg) - z); }
    const [a, b, c, d] = ranges(target);
    return { target, D, pxm: vh / 2 / (D * L.tanV), wide: (b - a) / L.tanH >= (d - c) / L.tanV };
  }
  // the parts of a fit preset at this viewport: [{ ids, pts, axis, path, pxm }] (one = not split); cached per preset, variant and
  // viewport. pxm = px per metre of the part's fit. A preset without `els` is never split ("focus": each zoom has its own points).
  const partCache = new Map();
  function partsOf(pr) {
    if (!pr || pr.type !== "fit") return [{ ids: null, pts: null, axis: null, path: null }];
    if (!Array.isArray(pr.els)) return [{ ids: pr.ids || null, pts: pr.points, axis: null, path: null }];
    const key = `${pr.name}|${layout.variant}|${vw}x${vh}`;
    if (partCache.has(key)) return partCache.get(key);
    let out = [{ ids: pr.ids || null, pts: pr.points, axis: null, path: null }];
    const els = pr.els;
    const sp = pr.spacing;
    if (els.length > 1 && sp > 0) {
      const B = basisOf(pr), L = lens(pr), whole = fitTo(pr.points, pr, B, L);
      const halves = HALVES.has(pr.name), least = halves ? HALF_PX : MIN_PX;
      if (halves || whole.pxm * sp < MIN_PX) {
        // each element's centre on the screen axes: x left to right, y top to bottom
        const P = els.map((e) => ({ e, v: e.pts.map((p) => new THREE.Vector3(...p)) }));
        for (const q of P) { const c = q.v.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / q.v.length); q.x = c.dot(B.r); q.y = -c.dot(B.u); }
        const fitOf = (list) => fitTo(list.flatMap((q) => q.v), pr, B, L);
        // the cuts of a part along an axis: between two elements that do not stand at the same place, and never through a designated
        // group (its members read as one: a frame on the panel, one sheet; the breakers: each of their two plates) or the two halves of one switch (one card), unless the part
        // is that group alone
        const groupOf = (q) => { const c = layout.byId.get(q.e.id) || {}; return c.group ? c.group + (layout.plateOf(c) ?? "") : c.hotspot || null; };
        function cutsOf(list, axis) {
          const s = list.slice().sort((a, b) => a[axis] - b[axis]), one = list.every((q) => groupOf(q) && groupOf(q) === groupOf(list[0])), out = [];
          for (let i = 1; i < s.length; i++) {
            if (s[i][axis] - s[i - 1][axis] < 1e-6) continue;
            if (!one) { const left = new Set(s.slice(0, i).map(groupOf)); left.delete(null); if (s.slice(i).some((q) => left.has(groupOf(q)))) continue; }
            const A = fitOf(s.slice(0, i)), Z = fitOf(s.slice(i)); out.push({ axis, s, i, A, Z, m: Math.min(A.pxm, Z.pxm) });
          }
          return out;
        }
        const top1 = (list) => list.reduce((a, b) => (!a || b.m > a.m ? b : a), null);
        // the cut that helps most, along the axis that limits the fit or else the other one; a part that is as tall as it is wide gains
        // nothing from one cut, so with room for two (deep) the first may be the one whose halves gain when they are cut across
        function cutOf(part, deep) {
          const axes = part.fit.wide ? ["x", "y"] : ["y", "x"], enough = (c) => c && c.m >= part.fit.pxm * GAIN;
          for (const ax of axes) { const c = top1(cutsOf(part.list, ax)); if (enough(c)) return c; }
          if (!deep) return null;
          return top1(axes.flatMap((ax) => cutsOf(part.list, ax)).map((c) => {
            const half = (list, fit) => Math.max(fit.pxm, (top1(cutsOf(list, c.axis === "x" ? "y" : "x")) || { m: 0 }).m);
            return { ...c, m: Math.min(half(c.s.slice(0, c.i), c.A), half(c.s.slice(c.i), c.Z)) };
          }).filter(enough));
        }
        // what stands on the glareshield is nearer and higher than the panel's face: a part with both that is too small to tap is cut between the two first
        const split = (part, a, b, axis) => [[a, 0], [b, 1]].map(([list, k]) => ({ list, fit: fitOf(list), path: [...part.path, [axis, k]] }));
        const stand = (part) => { const t = part.list.filter((q) => q.e.stands), f = part.list.filter((q) => !q.e.stands); return t.length && f.length && part.fit.pxm * sp < least ? split(part, t, f, "y") : [part]; };
        // the halves meet at the widest empty strip between them, the same one at every size
        const side = (q) => { const xs = q.v.map((p) => p.dot(B.r)); return [Math.min(...xs), Math.max(...xs)]; };
        const gap = (c) => Math.min(...c.s.slice(c.i).map((q) => side(q)[0])) - Math.max(...c.s.slice(0, c.i).map((q) => side(q)[1]));
        const all = { list: P, fit: whole, path: [] }, mid = halves ? cutsOf(P, "x").reduce((a, c) => (!a || gap(c) > gap(a) ? c : a), null) : null;
        const parts = (mid ? split(all, mid.s.slice(0, mid.i), mid.s.slice(mid.i), "x") : [all]).flatMap(stand);
        while (parts.length < MAX_PARTS) {
          const need = parts.filter((p) => p.fit.pxm * sp < least && p.list.length > 1);
          if (!need.length) break;
          const worst = need.reduce((a, b) => (b.fit.pxm < a.fit.pxm ? b : a));
          const best = cutOf(worst, parts.length + 1 < MAX_PARTS);
          if (!best) break;
          parts.splice(parts.indexOf(worst), 1,
            { list: best.s.slice(0, best.i), fit: best.A, path: [...worst.path, [best.axis, 0]] },
            { list: best.s.slice(best.i), fit: best.Z, path: [...worst.path, [best.axis, 1]] });
        }
        if (parts.length > 1) out = parts.map((p) => ({ ids: p.list.map((q) => q.e.id), pts: p.list.flatMap((q) => (p.list.length > 1 ? q.e.pts : [...q.e.pts, ...(q.e.hang || [])])), axis: p.path[0][0], path: p.path.map((c) => c.slice()), pxm: p.fit.pxm, near: p.fit.pxm * sp }));
      }
    }
    if (partCache.size > 64) partCache.clear();
    partCache.set(key, out);
    return out;
  }

  // the frame of the flight view at this viewport (the geometry is the layout's: it changes with nothing but the data)
  let geom = null, flyCache = null, bare = false, play = null;   // bare: the touch controls stepped aside, nothing to leave room for; play: the whole screen, its insets
  function fly() {
    const key = `${vw}x${vh}|${top}|${lensOn}|${bare}|${play ? [play.t, play.r, play.b, play.l] : ""}`;
    if (!flyCache || flyCache.key !== key) flyCache = { key, f: flyFrame({ w: vw, h: vh, top, lens: lensOn, bare, ...(play && { play: true, edge: play }), geom: geom || (geom = flyGeom(layout)) }) };
    return flyCache.f;
  }

  // the pose of a preset (and part) at the current aspect: { pos, yaw, pitch, fov, pr, part }
  function poseOf(pr, part = 0) {
    const L = lens(pr);
    if (pr.type === "eye" && view === "fly") {
      const f = fly();
      return { pos: new THREE.Vector3(...f.pos), yaw: f.yaw, pitch: f.pitch, fov: f.fov, shift: f.shift, pr, part: 0 };
    }
    if (pr.type === "eye") {
      const pos = new THREE.Vector3(...pr.pos), f = new THREE.Vector3(...pr.target).sub(pos).normalize();
      return { pos, ...anglesOf(f), fov: L.fov, pr, part: 0 };
    }
    const parts = partsOf(pr), k = Math.max(0, Math.min(parts.length - 1, part | 0));
    const B = basisOf(pr), pts = parts[k].pts || pr.points;
    let { target, D } = fitTo(pts, pr, B, L), pos = target.clone().addScaledVector(B.f, -D);
    // a tall narrow stage backs off until the whole width fits: under the roof it takes a wider lens instead of going up through it
    const roof = layout.cabin && layout.cabin.wsTop ? layout.cabin.wsTop[1] - 0.05 : Infinity;
    while (pos.y > roof && L.fov < 90) {
      const k0 = L.tanH / L.tanV; L.fov += 2; L.tanV = Math.tan((L.fov * D2R) / 2); L.tanH = L.tanV * k0;
      ({ target, D } = fitTo(pts, pr, B, L)); pos = target.clone().addScaledVector(B.f, -D);
    }
    return { pos, ...anglesOf(B.f), fov: L.fov, pr, part: k };
  }
  const clampLook = () => {
    const pr = base && base.pr; if (!pr) return;
    lookY = Math.max(pr.yaw[0] * D2R, Math.min(pr.yaw[1] * D2R, lookY));
    lookP = Math.max(pr.pitch[0] * D2R, Math.min(pr.pitch[1] * D2R, lookP));
    const p = base.pitch + lookP, lim = 85 * D2R; if (p > lim) lookP = lim - base.pitch; if (p < -lim) lookP = -lim - base.pitch;
  };
  // the picture's middle moved by px to the right (three.js: the window of a bigger picture, moved the other way)
  function shiftOf(cam, px) {
    const v = cam.view && cam.view.enabled ? cam.view : null;
    if (v ? v.offsetX === -px && v.fullWidth === vw && v.fullHeight === vh : !px) return;
    if (px) cam.setViewOffset(vw, vh, -px, 0, vw, vh); else cam.clearViewOffset();
  }
  function worldLens(worldCam, on = true) {
    if (!lensOn) { lensOn = true; if (base && base.shift !== undefined) { base = poseOf(base.pr, base.part); startTo(true); emit("resize"); } }
    if (worldCam) shiftOf(worldCam, on ? cur.shift : 0);
  }
  function apply() {
    camera.position.copy(cur.pos); camera.rotation.set(cur.pitch, cur.yaw, 0, "YXZ");
    if (camera.fov !== cur.fov || camera.aspect !== vw / vh) { camera.fov = cur.fov; camera.aspect = vw / vh; camera.updateProjectionMatrix(); }
    shiftOf(camera, cur.shift);
    camera.updateMatrixWorld();
  }
  let mag = 1;   // the student's own zoom of this view: a narrower lens from the same place
  const narrow = (f) => (mag === 1 ? f : (2 * Math.atan(Math.tan((f * D2R) / 2) / mag)) / D2R);
  const goal = () => ({ pos: base.pos.clone(), yaw: base.yaw + lookY, pitch: base.pitch + lookP, fov: narrow(base.fov), shift: base.shift || 0 });
  function startTo(instant) {
    const g = goal();
    if (instant || reduced() || !name) { tw = null; cur.pos.copy(g.pos); cur.yaw = g.yaw; cur.pitch = g.pitch; cur.fov = g.fov; cur.shift = g.shift; apply(); fresh = true; return; }
    tw = { t: 0, from: { pos: cur.pos.clone(), yaw: cur.yaw, pitch: cur.pitch, fov: cur.fov, shift: cur.shift }, to: g };
  }

  // which part of a split preset to show: o.part, else the one holding most of o.show (or of the lit elements), else the one shown
  function pickPart(n, pr, o) {
    const parts = partsOf(pr);
    if (parts.length < 2) return 0;
    if (Number.isInteger(o.part) && o.part >= 0 && o.part < parts.length) return o.part;
    let want = Array.isArray(o.show) ? o.show : null;
    if (!want && opts.cockpit && typeof opts.cockpit.highlights === "function") {
      try { const h = opts.cockpit.highlights(); want = [...(h.step || []), ...(h.ok || []), ...(h.select || [])]; } catch { want = null; }
    }
    if (want && want.length) {
      const score = parts.map((p) => want.filter((id) => p.ids && p.ids.includes(id)).length), top = Math.max(...score);
      if (top > 0) return score.indexOf(top);
    }
    return n === name && base ? Math.min(base.part, parts.length - 1) : 0;
  }
  function setPreset(n, o = {}) {
    if (n !== "focus") presets = { ...layout.presets(), focus: presets.focus };   // the layout's variant may have changed
    const pr = presets[n]; if (!pr) return false;
    const part = pickPart(n, pr, o);
    const had = name !== null; name = n; base = poseOf(pr, part); lookY = 0; lookP = 0; mag = 1;
    if (opts.cockpit && typeof opts.cockpit.setYokesHidden === "function") opts.cockpit.setYokesHidden(!!pr.hideYokes);
    startTo(o.instant || !had); emit("start"); if (!tw) emit("end");
    return true;
  }
  // the touch controls stepped aside (true) or came back: the flight view leaves them room or not
  function setBare(v) {
    if (!!v === bare) return;
    bare = !!v; setViewport(vw, vh);
  }
  function setPlay(on, e = null) {
    const to = on ? { t: 0, r: 0, b: 0, l: 0, ...e } : null;
    if (JSON.stringify(to) === JSON.stringify(play)) return;
    play = to; setViewport(vw, vh);
  }
  function setView(v, o = {}) {
    const to = v === "fly" ? "fly" : "explore", t = o.top >= 0 ? o.top : top;
    if (to === view && t === top) return;
    view = to; top = t; mag = 1;
    if (!base || base.pr.type !== "eye") return;
    base = poseOf(base.pr, base.part); lookY = 0; lookP = 0;
    startTo(!!o.instant); emit("start"); if (!tw) emit("end");
  }
  function look(dx, dy) {
    if (!base || tw) return;
    const k = ((cur.fov * D2R) / vh);
    lookY += num(dx) * k; lookP += num(dy) * k; clampLook();
    const g = goal(); cur.yaw = g.yaw; cur.pitch = g.pitch; apply(); fresh = true; emit("look");
  }
  const num = (x) => (Number.isFinite(x) ? x : 0);
  function zoom(k) {
    const to = Math.max(1, Math.min(ZOOM_MAX, mag * (k > 0 && Number.isFinite(k) ? k : 1)));
    if (!base || tw || to === mag) return false;
    mag = to; const g = goal(); cur.fov = g.fov; apply(); fresh = true; emit("look");
    return true;
  }
  function resetLook(o = {}) { lookY = 0; lookP = 0; if (base) { startTo(o.instant); if (!tw) emit("look"); } }
  function update(dt = 1 / 60) {
    if (tw) {
      tw.t = Math.min(1, tw.t + num(dt) / TWEEN_S);
      const e = ease(tw.t), a = tw.from, b = tw.to;
      cur.pos.lerpVectors(a.pos, b.pos, e); cur.yaw = a.yaw + wrap(b.yaw - a.yaw) * e; cur.pitch = a.pitch + (b.pitch - a.pitch) * e; cur.fov = a.fov + (b.fov - a.fov) * e; cur.shift = tw.t >= 1 ? b.shift : a.shift + (b.shift - a.shift) * e;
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
    base = poseOf(base.pr, base.part); clampLook();
    if (tw) tw.to = goal(); else { const g = goal(); cur.pos.copy(g.pos); cur.yaw = g.yaw; cur.pitch = g.pitch; cur.fov = g.fov; cur.shift = g.shift; apply(); fresh = true; }
    emit("resize");
  }
  // a temporary preset framing some elements (seen from the eye's side, the way the other presets are)
  function focus(ids, o = {}) {
    const rows = (ids || []).map((id) => layout.byId.get(id)).filter((c) => c && layout.inVariant(c));
    const framed = Array.isArray(o.frame) ? o.frame.map((id) => layout.byId.get(id)).filter((c) => c && layout.inVariant(c)) : rows;
    if (!rows.length || !framed.length) return false;
    const pts = Array.isArray(o.points) && o.points.length ? o.points.map((p) => p.slice()) : framed.flatMap((c) => Array.from({ length: layout.copies(c) }, (_, i) => layout.corners(c, i))).flat();
    if (framed.length === 1) pts.push(...layout.hang(framed[0]));
    const cen = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
    const eye = layout.eye, nrm = framed.map((c) => layout.frame(c).n).reduce((a, n) => [a[0] + n[0], a[1] + n[1], a[2] + n[2]], [0, 0, 0]);
    const toEye = new THREE.Vector3(eye[0] - cen[0], eye[1] - cen[1], eye[2] - cen[2]).normalize(), nv = new THREE.Vector3(...nrm).normalize();
    const dir = toEye.multiplyScalar(0.65).add(nv.multiplyScalar(0.35)).normalize();
    // the wheels show only for a wheel's keys (or the wheel itself): any other element is framed with them hidden (zoomSets)
    const onWheel = rows.some((c) => c.art === "yoke" || layout.mountOf(c));
    presets.focus = { name: "focus", type: "fit", hideYokes: !onWheel, target: cen, dir: dir.toArray(), points: pts, ids: rows.map((c) => c.id), open: !!o.open, fov: [40, 40], yaw: [-45, 45], pitch: [-40, 40], margin: 0.25 };
    return setPreset("focus", o);
  }

  if (opts.viewport) { camera.aspect = vw / vh; camera.updateProjectionMatrix(); }
  setPreset(opts.preset && presets[opts.preset] ? opts.preset : "eye", { instant: true });

  function views() {
    const out = [];
    for (const [k, pr] of Object.entries(presets)) {
      if (k === "focus") continue;
      const parts = partsOf(pr);
      parts.forEach((p, i) => out.push({ name: k, part: i, parts: parts.length, axis: p.axis, path: p.path ? p.path.map((c) => c.slice()) : null, of: pr.of || null, ids: parts.length > 1 ? p.ids.slice() : null, near: p.near }));
    }
    return out;
  }

  return {
    get preset() { return name; },
    get focusIds() { return name === "focus" && presets.focus && !presets.focus.open ? presets.focus.ids.slice() : null; },
    get part() { return base ? base.part : 0; },
    get presets() { return Object.keys(presets).filter((k) => k !== "focus"); },
    views,
    get moving() { return !!tw; },
    get view() { return view; }, get top() { return top; }, get viewport() { return { w: vw, h: vh }; },
    get fly() { return fly(); },
    setPreset, setView, setPlay, setBare, lens: worldLens, look, zoom, get zoomed() { return mag; }, resetLook, update, setViewport, focus,
    pose(end) { const c = end && tw ? tw.to : cur; return { pos: c.pos.toArray(), yaw: c.yaw, pitch: c.pitch, fov: c.fov, shift: c.shift, look: [lookY, lookP] }; },
    onChange(cb) { listeners.add(cb); return () => listeners.delete(cb); },
    dispose() { listeners.clear(); tw = null; },
  };
}
