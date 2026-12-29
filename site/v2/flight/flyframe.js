// The frame of the flight view (docs/cockpit-unify-contract.md §6): one answer to two questions that must agree, for a stage of any
// size. Where does the pilot look, so that the runway shows over the glareshield and the displays are whole under it; and where do the
// touch controls lie, so that none of them covers a display or the runway. camera.js takes the camera from it (rig.setView("fly")) and
// controls.js the controls' boxes, so the two can never disagree. Pure: no DOM, no three.js (Node: tests/sim/flyframe.test.mjs).
//
//   flyGeom(layout)                                → the points of the cockpit it frames: { eye, pfd, mfd, keys, base }
//   flyFrame({ w, h, top, hand, lens, bare, geom })      → { cls, tight, pos, yaw, pitch, fov, shift, horizon, glare, pfd, mfd, mfdWhole, zones }
//     w, h    the stage in CSS px; top = the px the page's bar covers at its top; hand "right" | "left" (the yoke pad's side)
//     lens    the page's cameras take a shifted lens (rig.lens() in camera.js). The pilot sits left of the middle, so the picture
//             must go right to hold both displays. Turning the head there shows the panel askew, as if the aircraft were banked; a
//             shifted lens (what an architect's camera does) moves the picture and keeps the panel level. Without it: the head turns
//     cls     which of the four arrangements (below); tight = the upright one on a low stage: the page hides the controls there while
//             its drawer is what takes the room (controls.js setCrowded)
//     pos, yaw, pitch, fov, shift   the camera in the cockpit frame, as three.js has them (radians; fov = the vertical one, degrees);
//             shift = the px the lens moves the picture's middle, + to the right
//     horizon, glare         px from the top: the level horizon, and the lowest point of the windshield's lower edge (what is under it is panel)
//     pfd, mfd               { x, y, w, h } of the two screens as this camera shows them
//     zones   { name: { x, y, w, h } } of every control: yoke, lock, more, brakeL, brakes, brakeR, rudder, throttle, flapsUp, flaps,
//             flapsDn, trimDn, trim, trimUp
//   handZones(frame, hand, size)                   → its zones for that hand (the camera is the same for both; size: play only)
//   flyFrame({ w, h, play: true, edge: { t, r, b, l }, yokeSide, size, lens, geom })   → the same, for the flight played over the whole
//             screen (docs/cockpit-restore-contract.md §5; below «Play»): no bar; edge = the page's safe-area insets in px (0 without);
//             yokeSide "left" (the default) | "right"; size "small" | "normal" | "large" of the pad and the levers. Also in it: play,
//             edge, room (what the camera leaves the controls: handZones needs no more to place them for another side or size)
//   project(cam, w, h, p)                          → [x, y] px of a cockpit point
//
// The camera stays in the pilot's seat: it only turns and zooms, so the displays and the runway keep the proportion the real cockpit
// gives them: from the eye a display is about half as wide as the way from the horizon down to its foot. That is why a phone on its
// side cannot have a wide PFD and a runway at once. On a phone the head leans LEAN forward and down, as a pilot reads a display.
//
// The four arrangements (which = classOf):
//   side     a phone on its side: the displays go down to the stage's foot, the controls stand left and right of them
//   wide     a tablet on its side, a desktop: the controls in the two lower corners, the rudder strip under the displays
//   band     an upright tablet: both displays, and all the controls in one band under them
//   upright  an upright phone: the PFD alone, the levers in a column beside it, the pad in the corner under it. A stage too low for two
//            columns of controls (a small phone, or the drawer open): the PFD moves right and the levers stand side by side left of it
// The controls' sides swap with the hand; the left brake stays left. On the low upright stage the free side is the left one with either
// hand, so there the left hand has boxes of its own (frame.left): the pad and the throttle swap corners, the other levers stay.
//
// Play. The stage is the whole screen, top 0, no bar. One arrangement of the controls at every size: a column in each lower corner and
// the rudder between them, in a row of its own under the displays, whose foot stands higher for it (also on a phone on its side).
//   the yoke's column   «ثبّت» and «الخليط» side by side, the pad under them
//   the levers' column  the trim, the flaps and, outermost and widest, the throttle; the brakes in one row under them
// Lying down (side, wide) the columns stand left and right of the displays, under the windshield's edge; upright (a desktop's narrow
// window; a phone or a tablet shows the turn screen there) under them, and where the rudder has no room between them it takes the
// stage's foot alone. The camera is the same for both sides and all sizes: the displays leave the large size its room where the
// screen has it, and what it lacks the size gives up, never a target's 44 px. The top stays free: the corners' buttons and the
// objective's line (playhud.js).

import { glareSurface } from "./glare.js";

const D2R = Math.PI / 180;
// UI constants (px, metres, parts; not aircraft numbers)
export const FLY_TOP = 56;     // the page's bar over the stage (contract §5), unless the caller measured it
export const MIN = 44;         // a touch target
const EDGE = 8, GAP = 6;       // from the stage's edge, between two controls
const PAD_MIN = 96;            // the yoke pad's smallest side
const COLUMN = 2 * MIN + 8 + PAD_MIN;   // what the controls of a phone on its side need under the windshield: the yoke pad under its two rows of buttons
const LEAN = [0, -0.04, -0.1]; // the lean of a pilot who reads the display on a small screen: 4 cm down, 10 cm forward
const SMALL = 520;             // a stage with a side under this is a phone's: the lean
const SHORT = 480;             // a stage lower than this is a phone on its side
const SKY = { side: 26, wide: 0.13, band: 0.13, upright: 34 };   // the sky over the horizon under the bar: px, or a part of the stage under the bar
const HORIZON_MAX = { side: 0.27, wide: 1 / 3, band: 1 / 3, upright: 1 / 3 };   // the lowest horizon where the width decides the size, a part of the stage

// play (px, parts)
export const SIZES = { small: 0.85, normal: 1, large: 1.2 };   // the setting «حجم الأزرار»
const LEV_W = 3 * MIN + 12, LEV_H = 3 * MIN;   // the least of the levers: 44 px each, the throttle 4 px wider, 4 px between; two buttons and what is between them
const RUD_W = 380, RUD_MIN = 160;              // the rudder: its width, and what it wants between the two columns
const PAD = { side: [0.4, 120, 156], wide: [0.2, 140, 160], band: [0.2, 140, 160], upright: [0.3, PAD_MIN, 140] };   // the pad: a part of the stage's shorter side, at least, at most

/** The points the frame is built on, from layout.js: the eye, the corners of both screens, the foot of their key rows, the
 *  edge of the glareshield the pilot sees the outside over (glare.js). */
export function flyGeom(layout) {
  const four = (id) => layout.corners(layout.byId.get(id)).slice(0, 4);
  const pfd = four("pfd"), mfd = four("mfd"), c = layout.cabin;
  const keys = [...layout.byId.values()].filter((r) => /^(pfd|mfd)_softkey_/.test(r.id)).flatMap((r) => layout.corners(r).slice(0, 2));
  // in the flat middle only: towards the walls the hood and the windshield's foot fall away (5 px at the pilot's side on a 900 px stage), which
  // shows more outside, not less, and the nose stands there
  const G = glareSurface(c), n = 9, flat = c.hood.half / 4, base = Array.from({ length: n }, (_, i) => G.edge(-flat + (2 * flat * i) / (n - 1), layout.eye));
  return { eye: layout.eye.slice(), pfd, mfd, keys, base };
}

/** A cockpit point on the stage ([x, y] px from its top left corner), for a camera { pos, yaw, pitch, fov, shift }. */
export function project(cam, w, h, p) {
  const f = h / 2 / Math.tan((cam.fov * D2R) / 2);
  const dx = p[0] - cam.pos[0], dy = p[1] - cam.pos[1], dz = p[2] - cam.pos[2];
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const x = cy * dx - sy * dz, z1 = sy * dx + cy * dz, y = cp * dy + sp * z1, z = -sp * dy + cp * z1;
  if (z > -1e-6) return null;
  return [w / 2 + (cam.shift || 0) + (f * x) / -z, h / 2 - (f * y) / -z];
}
const boxOf = (cam, w, h, pts) => {
  const q = pts.map((p) => project(cam, w, h, p)).filter(Boolean), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
function bisect(fn, lo, hi, n = 44) { const up = fn(hi) > fn(lo); for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (fn(m) > 0 === up) hi = m; else lo = m; } return (lo + hi) / 2; }

// The camera that puts the horizon `hy` px and the displays' foot `foot` px from the top, their middle at `cx`.
// Unknown: the pitch, the zoom and the shift (or the yaw). The horizon gives the zoom for a pitch, the shift follows the middle, the
// pitch the foot.
function aim(pos, w, h, hy, foot, cx, wide, low, lens) {
  const camAt = (p) => {
    const fov = (2 * Math.atan((h / 2) / ((h / 2 - hy) / Math.tan(p)))) / D2R;
    const cam = { pos, yaw: 0, pitch: -p, fov, shift: 0 };
    if (lens) { const b = boxOf(cam, w, h, wide); cam.shift = cx - b.x - b.w / 2; return cam; }
    cam.yaw = bisect((yaw) => { const b = boxOf({ ...cam, yaw }, w, h, wide); return b.x + b.w / 2 - cx; }, -0.9, 0.9, 30);
    return cam;
  };
  const p = bisect((q) => { const b = boxOf(camAt(q), w, h, low); return b.y + b.h - foot; }, 0.02, 0.75);
  return camAt(p);
}

const classOf = (w, h) => (h < SHORT && w >= 560 ? "side" : w < 620 ? "upright" : w >= h ? "wide" : "band");

/** The camera and the controls' boxes for a stage of w × h px. */
export function flyFrame({ w, h, top = FLY_TOP, hand = "right", lens = false, bare = false, play = false, edge = null, yokeSide = "left", size = "normal", geom }) {
  if (play) return playFrame({ w, h, edge, yokeSide, size, lens, geom });
  const list = w >= 620 && h >= SHORT ? ["wide", "band"] : [classOf(w, h)];   // both could hold a near-square stage: the bigger PFD wins
  const all = list.map((cls) => build(cls, w, h, top, geom, lens, bare));
  const best = all.reduce((a, b) => (b.pfd.w > a.pfd.w + 1 ? b : a));
  return { ...best, zones: handZones(best, hand) };
}
/** The controls' boxes of a frame for a hand: "left" mirrors them (or has its own, frame.left), and the left brake stays left. In play
 *  hand = the yoke's side, and size the setting «حجم الأزرار». */
export function handZones(frame, hand, size = frame.size) {
  if (frame.play) return playZones(frame, hand, size);
  if (hand === "left" && frame.left) return Object.fromEntries(Object.entries(frame.left).map(([k, b]) => [k, { ...b }]));
  const z = Object.fromEntries(Object.entries(frame.zones).map(([k, b]) => [k, hand === "left" ? { ...b, x: frame.w - b.x - b.w } : { ...b }]));
  if (hand === "left") [z.brakeL, z.brakeR] = [z.brakeR, z.brakeL];
  return z;
}

const glareOf = (cam, w, h, geom) => Math.max(...geom.base.map((p) => project(cam, w, h, p)).filter((q) => q && q[0] >= 0 && q[0] <= w).map((q) => q[1]));
const horizonOf = (cam, h) => h / 2 - (h / 2 / Math.tan((cam.fov * D2R) / 2)) * Math.tan(-cam.pitch);
// The camera of a frame: the horizon at `sky0` and the displays' foot at `foot`, where they are then no wider than `span`. Else the
// width decides: the same foot with a lower horizon, down to `low`; then the whole picture moves up. lack(cam) = the px the
// controls miss under the windshield: the picture goes up by them too
function fitted({ pos, w, h, sky0, foot, cx, frameOf, low, lens, span, hyMax, lack = () => 0, tries = 1 }) {
  let cam = aim(pos, w, h, sky0, foot, cx, frameOf, low, lens);
  let b = boxOf(cam, w, h, frameOf);
  if (b.w > span) {
    const at = (hy, ft) => { cam = aim(pos, w, h, hy, ft, cx, frameOf, low, lens); b = boxOf(cam, w, h, frameOf); return b.w - span; };
    const fit = (max) => { if (at(max, foot) > 0) at(max, bisect((ft) => at(max, ft), max + 40, foot, 24)); else at(bisect((hy) => at(hy, foot), sky0, max, 24), foot); };
    fit(Math.max(sky0 + 1, hyMax));
    for (let i = 0; i < tries; i++) { const l = lack(cam); if (!(l > 0)) break; fit(Math.max(sky0 + 1, horizonOf(cam, h) - l - 4)); }
  }
  return { cam, b };
}
function build(cls, w, h, top, geom, lens, bare) {
  const small = Math.min(w, h) < SMALL, pos = geom.eye.map((v, i) => v + (small ? LEAN[i] : 0));
  const both = cls !== "upright", frameOf = both ? [...geom.pfd, ...geom.mfd] : geom.pfd;
  // what the displays' foot is: the key rows too where there is room for them, else the screens (a phone: the keys work from the cards)
  const low = cls === "wide" || cls === "band" ? [...frameOf, ...geom.keys] : frameOf;
  const sky = SKY[cls], sky0 = top + (sky < 1 ? sky * (h - top) : sky);
  const pad = cls === "upright" ? clamp(Math.min(0.28 * w, 0.19 * h), PAD_MIN, 124) : cls === "side" ? 0 : clamp(0.22 * Math.min(w, h), 140, 176);
  const foot = cls === "side" ? h - 6 : cls === "wide" ? h - 2 * EDGE - MIN : h - pad - EDGE - 2 * GAP;
  // the px left and right of the displays that the controls need
  const side = cls === "side" ? EDGE + GAP + 144 : cls === "wide" ? 2 * EDGE + pad : cls === "band" ? EDGE : EDGE + GAP + 52;
  const span = w - 2 * side, cx = w / 2;
  // a small phone on its side: the controls want COLUMN px under the windshield, so the picture goes up by what they lack
  let { cam, b } = fitted({ pos, w, h, sky0, foot, cx, frameOf, low, lens, span, hyMax: h * HORIZON_MAX[cls], lack: (c) => (cls === "side" ? glareOf(c, w, h, geom) + GAP + COLUMN - (h - EDGE) : 0) });
  let pfd = boxOf(cam, w, h, geom.pfd), mfd = boxOf(cam, w, h, geom.mfd);
  // an upright stage too low for the trim, «lock», «more» and the pad one over the other
  const low1 = () => !both && h - EDGE - glareOf(cam, w, h, geom) < pad + 2 * GAP + 5 * MIN + 5;   // + 1: the boxes are rounded to whole px
  let tight = low1();
  // a strip of the MFD at the picture's edge, under the buttons: the picture moves right until it is out;
  // bare: they stepped aside (the drawer is open), so the PFD stays in the middle (review SCR-4)
  for (let i = 0; !bare && i < 2 && (tight || (!both && mfd.x < w)); i++) {
    const room = tight ? EDGE + 3 * MIN + 8 + GAP - pfd.x : 0;   // and on a low stage until the three columns stand left of the PFD
    cam = aim(pos, w, h, horizonOf(cam, h), foot, w / 2 + Math.min(w - (tight ? 2 : side) - pfd.x - pfd.w, Math.max(w - mfd.x + 2, room)), frameOf, low, lens);
    pfd = boxOf(cam, w, h, geom.pfd); mfd = boxOf(cam, w, h, geom.mfd);
    if (tight || !low1()) break;   // a turned head (no lens) lifts the panel's edge a little: it may be tight only now
    tight = true;
  }
  const horizon = horizonOf(cam, h);
  const glare = glareOf(cam, w, h, geom);
  const at = { w, h, pad, pfd, mfd, glare: glare + GAP, left: b.x, right: w - b.x - b.w };
  return { cls, tight, w, h, ...cam, horizon, glare, pfd, mfd, mfdWhole: mfd.x >= 0 && mfd.x + mfd.w <= w, zones: round((tight ? LOW : ZONES[cls])(at)), ...(tight && { left: round(LOW(at, true)) }) };
}
const R = Math.round;   // the edges are rounded, not the sizes: two boxes that touch still touch
const round = (z) => Object.fromEntries(Object.entries(z).map(([k, [x, y, w, h]]) => [k, { x: R(x), y: R(y), w: R(x + w) - R(x), h: R(y + h) - R(y) }]));

// one lever's column: a button, its value or its strip, a button
const column = (names, x, y, w, h, btn) => ({ [names[0]]: [x, y, w, btn], [names[1]]: [x, y + btn, w, h - 2 * btn], [names[2]]: [x, y + h - btn, w, btn] });
const FLAPS = ["flapsUp", "flaps", "flapsDn"], TRIM = ["trimDn", "trim", "trimUp"];
// n boxes side by side
const row = (names, x, y, w, h, g = 0) => { const c = (w - g * (names.length - 1)) / names.length; return Object.fromEntries(names.map((n, i) => [n, [x + i * (c + g), y, c, h]])); };

// the boxes for the right hand: the pad at the right, the levers at the left (flyFrame mirrors them)
const ZONES = {
  side({ w, h, glare, left, right }) {
    const lw = Math.min(left - EDGE - GAP, 176), rw = Math.min(right - EDGE - GAP, 176), y1 = h - EDGE;
    const tall = Math.min(y1 - glare, 252), y0 = y1 - tall, lev = tall - MIN - 4;
    const c = (lw - 8) / 3, rx = w - EDGE - rw, btn = clamp(0.3 * lev, MIN, 56);
    return { throttle: [EDGE, y0, c, lev], ...column(FLAPS, EDGE + c + 4, y0, c, lev, btn), ...column(TRIM, EDGE + 2 * c + 8, y0, c, lev, btn), rudder: [EDGE, y1 - MIN, lw, MIN],
      ...row(["brakeL", "brakes", "brakeR"], rx, y0, rw, MIN), ...row(["lock", "more"], rx, y0 + MIN + 4, rw, MIN, 4), yoke: [rx, y0 + 2 * MIN + 8, rw, tall - 2 * MIN - 8] };
  },
  wide({ w, h, pad, glare, left, right }) {
    const y1 = h - EDGE, rx = w - EDGE - pad, c = (pad - 8) / 3, ry = y1 - pad - GAP - 2 * MIN - 4, btn = clamp(0.3 * pad, MIN, 52);
    const rl = Math.max(EDGE + pad + EDGE, left), rr = Math.min(w - 2 * EDGE - pad, w - right), rud = Math.min(rr - rl, 380);
    // over the pad: «lock» and «more» one above the other at the stage's edge, so they leave the standby instrument beside the MFD free (the pad itself lies on part of it: it is almost clear);
    // a stage without that height has them side by side
    const half = (pad - 4) / 2, tall = ry - MIN - 4 >= glare, hx = rx + half + 4;
    return { throttle: [EDGE, y1 - pad, c, pad], ...column(FLAPS, EDGE + c + 4, y1 - pad, c, pad, btn), ...column(TRIM, EDGE + 2 * c + 8, y1 - pad, c, pad, btn), rudder: [(rl + rr - rud) / 2, y1 - MIN, rud, MIN],
      ...row(["brakeL", "brakes", "brakeR"], rx, tall ? ry - MIN - 4 : ry, pad, MIN),
      ...(tall ? { more: [hx, ry, half, MIN], lock: [hx, ry + MIN + 4, half, MIN] } : row(["lock", "more"], rx, ry + MIN + 4, pad, MIN, 4)), yoke: [rx, y1 - pad, pad, pad] };
  },
  band({ w, h, pad }) {
    const y1 = h - EDGE, y0 = y1 - pad, c = 52, rx = w - EDGE - pad, bx = rx - GAP - 56, lx = EDGE + 3 * c + 8 + 2 * GAP, mid = bx - 2 * GAP - lx, mw = Math.min(mid, 380), mx = lx + (mid - mw) / 2, btn = clamp(0.3 * pad, MIN, 52);
    return { throttle: [EDGE, y0, c, pad], ...column(FLAPS, EDGE + c + 4, y0, c, pad, btn), ...column(TRIM, EDGE + 2 * c + 8, y0, c, pad, btn), rudder: [mx, y1 - MIN, mw, MIN],
      ...row(["brakeL", "brakes", "brakeR"], mx, y1 - 2 * MIN - GAP, mw, MIN), lock: [bx, y1 - 2 * MIN - 4, 56, MIN], more: [bx, y1 - MIN, 56, MIN], yoke: [rx, y0, pad, pad] };
  },
  upright({ w, h, pad, glare }) {
    const c = 52, y1 = h - EDGE, room = y1 - glare, px = w - EDGE - pad, rx = w - EDGE - c, mx = EDGE + c + GAP, mw = px - GAP - mx;
    const col = clamp(room - pad - 2 * GAP - 2 * MIN - 4, 3 * MIN, 148), thr = clamp(room - col - GAP, 120, 210), ly = y1 - pad - GAP - 2 * MIN - 4;
    return { throttle: [EDGE, y1 - thr, c, thr], ...column(FLAPS, EDGE, y1 - thr - GAP - col, c, col, MIN), rudder: [mx, y1 - MIN, mw, MIN], ...row(["brakeL", "brakes", "brakeR"], mx, y1 - 2 * MIN - GAP, mw, MIN),
      ...column(TRIM, rx, ly - GAP - col, c, col, MIN), lock: [rx, ly, c, MIN], more: [rx, ly + MIN + 4, c, MIN], yoke: [px, y1 - pad, pad, pad] };
  },
};
// the low upright stage: three columns left of the PFD, and at the stage's foot the pad in its corner beside the rudder and the brakes.
// Right hand: the throttle, the flaps and the trim, «lock» and «more» beside the pad. Left hand: the flaps, the trim, «lock» over
// «more», and the throttle in the right corner, under the display
function LOW({ w, h, pad, pfd, glare }, left = false) {
  const y1 = h - EDGE, py = y1 - pad, col = Math.max(3 * MIN, py - GAP - glare), y0 = py - GAP - col, c = clamp((pfd.x - GAP - EDGE - 8) / 3, MIN, 52), cx = (i) => EDGE + i * (c + 4);
  const rows = (x, rw) => ({ rudder: [x, y1 - MIN, rw, MIN], ...row(["brakeL", "brakes", "brakeR"], x, y1 - 2 * MIN - GAP, rw, MIN) });
  if (left) {
    const ty = pfd.y + pfd.h + GAP, tx = w - EDGE - 52, mx = EDGE + pad + GAP;
    return { yoke: [EDGE, py, pad, pad], ...column(FLAPS, cx(0), y0, c, col, MIN), ...column(TRIM, cx(1), y0, c, col, MIN), lock: [cx(2), y0 + col - 2 * MIN - 4, c, MIN], more: [cx(2), y0 + col - MIN, c, MIN],
      throttle: [tx, ty, 52, y1 - ty], ...rows(mx, tx - GAP - mx) };
  }
  const px = w - EDGE - pad, bx = px - GAP - c;
  return { throttle: [cx(0), y0, c, col], ...column(FLAPS, cx(1), y0, c, col, MIN), ...column(TRIM, cx(2), y0, c, col, MIN), ...rows(EDGE, bx - GAP - EDGE),
    lock: [bx, y1 - 2 * MIN - GAP, c, MIN], more: [bx, y1 - MIN, c, MIN], yoke: [px, py, pad, pad] };
}

// ---- play: the whole screen
const inset = (e) => { const o = {}; for (const k of ["t", "r", "b", "l"]) o[k] = Math.max(0, Number(e && e[k]) || 0); return o; };
function playFrame({ w, h, edge, yokeSide, size, lens, geom }) {
  const e = inset(edge), list = w < h ? [w < 620 ? "upright" : "band"] : h < SHORT ? ["side"] : w < 1.2 * h && w >= 620 ? ["wide", "band"] : ["wide"];
  const best = list.map((cls) => playBuild(cls, w, h, e, geom, lens)).reduce((a, b) => (b.pfd.w > a.pfd.w + 1 ? b : a));
  const f = { ...best, size: SIZES[size] ? size : "normal" };
  return { ...f, zones: playZones(f, yokeSide, f.size) };
}
function playBuild(cls, w, h, e, geom, lens) {
  const short = Math.min(w, h), pos = geom.eye.map((v, i) => v + (short < SMALL ? LEAN[i] : 0));
  const both = cls !== "upright", beside = cls === "side" || cls === "wide", frameOf = both ? [...geom.pfd, ...geom.mfd] : geom.pfd;
  const low = cls === "wide" || cls === "band" ? [...frameOf, ...geom.keys] : frameOf;
  const L = e.l + EDGE, R = w - e.r - EDGE, B = h - e.b - EDGE, ry = B - MIN, cx = (L + R) / 2;
  const [part, least, most] = PAD[cls], pad = clamp(part * short, least, most), wide = Math.max(LEV_W, SIZES.large * pad);
  const need = MIN + GAP + LEV_H;   // the least height of a column: the levers over the brakes
  // upright the two columns lie under the displays; the rudder between them, or, where they leave it too little, under them
  const between = R - L - 2 * wide - 4 * GAP >= RUD_MIN, foot2 = between ? B : ry - GAP, high = Math.max(need, wide + GAP + MIN);
  const foot = beside ? ry - (cls === "side" ? GAP : EDGE) : foot2 - high - 2 * GAP;
  const side = beside ? GAP + (cls === "side" ? LEV_W : wide) : 0;   // the px each column keeps beside the displays
  const sky = SKY[cls], sky0 = e.t + (sky < 1 ? sky * (h - e.t) : sky);
  const { cam, b } = fitted({ pos, w, h, sky0, foot, cx, frameOf, low, lens, span: R - L - 2 * side, hyMax: h * HORIZON_MAX[cls], tries: 3, lack: (c) => (beside ? glareOf(c, w, h, geom) + GAP + need - B : 0) });
  const pfd = boxOf(cam, w, h, geom.pfd), mfd = boxOf(cam, w, h, geom.mfd), glare = glareOf(cam, w, h, geom);
  const room = { L, R, B, pad, y: beside ? glare + GAP : foot2 - high, b: beside ? B : foot2, w: beside ? Math.min(b.x - L, R - b.x - b.w) - GAP : wide, between: beside || between };
  return { cls, tight: false, play: true, w, h, ...cam, horizon: horizonOf(cam, h), glare, pfd, mfd, mfdWhole: mfd.x >= 0 && mfd.x + mfd.w <= w, edge: e, room };
}
// the boxes in play, for the yoke's side and the size
function playZones(f, yokeSide, size) {
  const { L, R, B, pad, y, b, w: most, between } = f.room, k = SIZES[size] || 1, left = yokeSide !== "right", all = b - y;
  const rh = clamp(Math.min(MIN * k, all - GAP - 1.15 * pad * k), MIN, 52);   // the rows of buttons: a little higher in the large size, where the levers leave it
  const lw = clamp(1.05 * pad * k, LEV_W, most), lh = clamp(1.15 * pad * k, LEV_H, all - GAP - rh), pw = clamp(pad * k, PAD_MIN, Math.min(most, R - L - lw - GAP)), ph = Math.min(pw, all - GAP - rh);
  const px = left ? L : R - pw, lx = left ? R - lw : L, ly = b - rh - GAP - lh, btn = clamp(0.3 * lh, MIN, 56);
  const c = Math.max(MIN, 0.3 * (lw - 8)), tw = lw - 8 - 2 * c;   // from the edge inwards: the throttle, the flaps, the trim
  const at = (x, n) => (left ? lx + lw - x - n : lx + x);         // x px from the outer edge, n wide
  const mid = (L + R) / 2, half = between ? Math.min(mid - (left ? px + pw : lx + lw), (left ? lx : px) - mid) - 2 * GAP : (R - L) / 2, rw = Math.min(RUD_W * Math.min(1, k), 2 * half);
  return round({ throttle: [at(0, tw), ly, tw, lh], ...column(FLAPS, at(tw + 4, c), ly, c, lh, btn), ...column(TRIM, at(tw + c + 8, c), ly, c, lh, btn), ...row(["brakeL", "brakes", "brakeR"], lx, b - rh, lw, rh),
    rudder: [mid - rw / 2, B - MIN, rw, MIN], ...row(left ? ["lock", "more"] : ["more", "lock"], px, b - ph - GAP - rh, pw, rh, 4), yoke: [px, b - ph, pw, ph] });
}
