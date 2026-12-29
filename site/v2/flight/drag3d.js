// The hand on the controls of the 3D cockpit: press on a control in the scene and drag it, with a mouse or a finger.
//
// The first part is pure (Node reads it: tests/sim/drag3d.test.mjs): what a drag of so many pixels means for each kind of control.
//   grabKind(c)            "wheel" | "pedals" | "pull" | "latch" | "lever" | "rim" | "knob" | null, from the row of data/cockpit-controls.json
//   mover(kind, c, G, v)   → (dx, dy) → the control's value after a drag of dx, dy px from where the hand took hold; v = its value then,
//                          G = where its travel lies on the screen (cockpit3d.js grip()). The part follows the finger, but never faster than
//                          a hand can steer it: a small knob far away gets a longer stroke than it has on the screen (the *_PX below).
//     wheel   → [pitch, roll]: down = pull, up = push, sideways = turn, as the touch pad's (controls.js padDeflect)
//     pedals  → [rudder, left brake, right brake]: a pedal pushed up on the screen goes forward; taken by its upper edge it is its toe brake
//     pull    → a push-pull knob along its own shaft (throttle, mixture, cabin heat and air)
//     latch   → a handle with two places (alternate static, fuel shutoff, parking brake): it changes over at half its way
//     lever   → the flap lever, to the nearest of its positions
//     rim     → the trim wheel: its near side goes with the finger (up = forward = nose down)
//   knobTurn(G)            → { to(dx, dy) } → whole clicks so far: up and down (12 px a click, as before), or round the knob once the finger circles it
// createGrab(o) is the browser part: which control a press takes, the pointers (capture, cancel, a second finger, leaving the window),
// one write a frame, and the spring that brings the wheel and the pedals back when they are let go, as the touch pad's does.
// The keyboard and the screen readers keep the sheets: nothing here is announced.
import { padDeflect, springTo } from "./controls.js";

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const num = (x, d = 0) => (Number.isFinite(Number(x)) ? Number(x) : d);

// UI, in CSS px
export const GRAB_PX = 10;       // a press that moves this far is a drag, not a tap (hits.js DRAG_PX)
export const CLICK_PX = 12;      // a knob's click, up or down
const PULL_PX = [96, 160];       // the shortest and the longest stroke of a push-pull knob from in to out (close up its knob comes at the eye)
const DETENT_PX = 24;            // the shortest way from one flap position to the next
const RIM_PX = 150;              // the least for 1.0 of trim (half its travel)
const WHEEL_PX = [70, 200];      // full deflection of the wheel: 0.45 of its width on the screen, within these
const PEDAL_PX = [56, 130];      // full rudder: the pedal's height on the screen, within these
const TOE = 0.6, TOE_PX = 64;    // the part of a pedal above this is its toe brake, when the pedal is drawn this high at least and its foot is in sight too
const NEAR_PX = 10;              // a finger beside a control still takes it
const REST = 0.004;              // a spring this near the middle is there

export function grabKind(c) {
  if (!c) return null;
  const p = c.positions;
  if (c.art === "yoke") return "wheel";
  if (c.art === "pedals") return "pedals";
  if (c.art === "flap_lever") return "lever";
  if (c.art === "trim_wheel") return "rim";
  if (String(c.art).startsWith("pull")) return Array.isArray(p) ? (p.length === 2 ? "latch" : null) : "pull";
  return c.type === "knob" && p && (p.encoder || p.min !== undefined) ? "knob" : null;
}

// how far the drag went along the way from a to b on the screen, and that way's length (seen end-on, it is a drag down). A shaft that
// leans on the screen (`lean`) is pulled along itself or straight down alike: the way counted lies halfway between the two
function along(G, least, lean, most = Infinity) {
  const x = G.b[0] - G.a[0], y = G.b[1] - G.a[1], n = Math.hypot(x, y), span = Math.min(most, Math.max(least, n)); let u = n < 8 ? [0, 1] : [x / n, y / n];
  if (lean && Math.abs(u[1]) > 0.3) { const v = u[1] + Math.sign(u[1]), k = Math.hypot(u[0], v); u = [u[0] / k, v / k]; }
  return (dx, dy) => (dx * u[0] + dy * u[1]) / span;
}
const near = (list, v) => Math.max(0, list.findIndex((q) => q === v || String(q) === String(v)));

export function mover(kind, c, G, v) {
  const p = c.positions;
  if (kind === "wheel") { const full = clamp(G.span * 0.45, ...WHEEL_PX); return (dx, dy) => padDeflect(v, dx, dy, full); }
  if (kind === "pedals") {
    const full = clamp(G.h, ...PEDAL_PX), toe = G.h >= TOE_PX && G.t > TOE && G.heel;
    return (dx, dy) => { const f = clamp(-dy / full, -1, 1); return toe ? [0, G.side < 0 ? Math.max(0, f) : 0, G.side > 0 ? Math.max(0, f) : 0] : [G.side * f, 0, 0]; };
  }
  if (kind === "pull") { const s = along(G, PULL_PX[0], true, PULL_PX[1]), out = (p.push_pull ? -1 : 1) * (p.max - p.min); return (dx, dy) => Math.round(clamp(num(v) + s(dx, dy) * out, p.min, p.max) * 1000) / 1000; }
  if (kind === "latch") { const s = along(G, PULL_PX[0], true, PULL_PX[1]), i = near(p, v); return (dx, dy) => p[i + s(dx, dy) > 0.5 ? 1 : 0]; }
  if (kind === "lever") { const n = p.length - 1, s = along(G, DETENT_PX * n), i = near(p, v); return (dx, dy) => p[clamp(Math.round(i + s(dx, dy) * n), 0, n)]; }
  if (kind === "rim") { const s = along(G, RIM_PX); return (dx, dy) => Math.round(clamp(num(v) + s(dx, dy), p.min, p.max) * 1000) / 1000; }
  return null;
}

export function knobTurn(G) {
  const c = G.c, d0 = G.from, step = (G.clickDeg || 15) * (Math.PI / 180);
  let last = null, sweep = 0, round = false, r0 = Infinity, r1 = 0, box = [0, 0, 0, 0];
  return {
    get round() { return round; },
    to(dx, dy) {
      const x = d0[0] + dx - c[0], y = d0[1] + dy - c[1], r = Math.hypot(x, y), a = Math.atan2(y, x);   // y down: clockwise is +
      box = [Math.min(box[0], dx), Math.max(box[1], dx), Math.min(box[2], dy), Math.max(box[3], dy)];
      if (r > 6) { if (last !== null) { let q = a - last; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; sweep += q; } last = a; }
      r0 = Math.min(r0, r); r1 = Math.max(r1, r);
      // a circle: a third of a turn swept, at about one distance, and not along a line past the knob
      if (!round && Math.abs(sweep) > 2.1 && r0 > 8 && r1 < 2.2 * r0 && Math.min(box[1] - box[0], box[3] - box[2]) > 0.4 * r0) round = true;
      return Math.trunc(round ? sweep / step : -dy / CLICK_PX);
    },
  };
}

// ---------------------------------------------------------------- browser part
/** createGrab({ byId, pick(x, y) → id, grip(id, x, y) → G, carrier(id) → id, can() → bool, get(id), set(id, v), hand(id, v), turn(id, n),
 *    onStart(id, e), cursor(name), capture(e), local(e) → [x, y], tau, win }) →
 *    { down(ids | null, e) → taken, hover(ids | null, x, y), tick(dt), cancel(), held() }
 *  carrier: what a key without a travel of its own rides on (the switches on the wheel's grips: the hand that holds them holds the wheel).
 *  hand: the wheel and the pedals, over their rest; zeros = let go. x, y are CSS px of the scene. */
export function createGrab(o) {
  const { byId, win = window } = o, holds = new Map();   // pointerId → { id, kind, key, x0, y0, x, y, on, ... }
  const left = { yoke: null, pedals: null };             // what the springs still have to take back
  const sent = {}, ZERO = { wheel: [0, 0], pedals: [0, 0, 0] };
  let hov = null, cur = "";
  const kindOf = (id) => grabKind(byId.get(id));
  const cursor = (n) => { if (n !== cur) { cur = n; o.cursor(n); } };

  // which control this press takes: what is drawn under the finger, whichever button lies over it (the button of the trim wheel lay over
  // the throttle's knob on a phone on its side); else the one the button stands for; on the wheel, the pedals or a shared button, what
  // is drawn near
  function at(ids, x, y) {
    const from = (q) => { const id = q && (kindOf(q) ? q : o.carrier(q)); return id && kindOf(id) ? id : null; };
    const q0 = o.pick(x, y), here = from(q0);
    if (here) return here;
    if (ids && ids.length === 1) { const k = kindOf(ids[0]); if (k && k !== "wheel" && k !== "pedals") return ids[0]; }
    if (q0) return null;   // something without a travel is drawn right there
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, q = o.pick(x + NEAR_PX * Math.cos(a), y + NEAR_PX * Math.sin(a)), id = from(q);
      if (id && (!ids || ids.includes(q))) return id;
    }
    return null;
  }

  function down(ids, e) {
    if ((e.pointerType === "mouse" && e.button > 0) || !o.can()) return false;
    const [x, y] = o.local(e), id = at(ids, x, y);
    if (!id) return false;
    drop(e.pointerId);
    if (!holds.size) listen(true);
    holds.set(e.pointerId, { id, kind: kindOf(id), key: id, x0: x, y0: y, x, y, on: false });
    return true;
  }
  function take(p, e) {
    const G = o.grip(p.id, p.x0, p.y0), c = byId.get(p.id);
    if (p.kind === "pedals" && G) p.key = `${p.id}${G.side}`;
    if (!G || [...holds.values()].some((q) => q !== p && q.on && q.key === p.key)) return false;   // another finger has it already
    { const x = p.x - p.x0, y = p.y - p.y0, k = GRAB_PX / Math.hypot(x, y); p.on = true; p.bx = p.x0 + x * k; p.by = p.y0 + y * k; }   // the travel counts from where the press became a drag, however far the first sample jumped
    if (p.kind === "knob") { p.turn = knobTurn({ ...G, from: [p.x0, p.y0] }); p.bx = p.x0; p.by = p.y0; p.done = 0; }
    else if (p.kind === "wheel") { p.to = mover("wheel", c, G, left.yoke || ZERO.wheel); left.yoke = null; }
    else p.to = mover(p.kind, c, G, p.kind === "pedals" ? null : o.get(p.id));
    o.capture(e); o.onStart(p.id, e); cursor("grabbing");
    return true;
  }
  // the hand's new place reaches the control: at most once a frame, and once more when it lets go
  function apply(p) {
    p.fresh = false;
    if (p.kind === "knob") { const n = p.turn.to(p.x - p.bx, p.y - p.by); if (n !== p.done) { o.turn(p.id, n - p.done); p.done = n; } return; }
    p.v = p.to(p.x - p.bx, p.y - p.by);
    if (p.kind === "wheel" || p.kind === "pedals") { p.moved = true; return; }
    if (String(o.get(p.id)) !== String(p.v)) o.set(p.id, p.v);
  }
  // what all the hands and the springs hold together, over the rest
  function sum(kind) {
    const a = (kind === "wheel" ? left.yoke : left.pedals) || ZERO[kind], v = a.slice();
    for (const p of holds.values()) if (p.on && p.kind === kind && p.v) p.v.forEach((x, i) => { v[i] += x; });
    return v.map((x) => clamp(x, -1, 1));
  }
  const idOf = (kind) => (kind === "wheel" ? "yoke" : "pedals");
  function write(kind) { const v = sum(kind), s = v.join(); if (sent[kind] !== s) { sent[kind] = s; o.hand(idOf(kind), v); } }

  function end(id) {
    const p = holds.get(id);
    if (!p) return;
    if (p.on && p.fresh) apply(p);
    holds.delete(id);
    if (p.on && p.v && (p.kind === "wheel" || p.kind === "pedals")) {
      const k = idOf(p.kind), was = left[k] || ZERO[p.kind];
      left[k] = p.v.map((x, i) => clamp(x + was[i], -1, 1)); write(p.kind);
    }
    if (!holds.size) { listen(false); cursor(""); }
  }
  const drop = (id) => { if (holds.has(id)) end(id); };
  const move = (e) => {
    const p = holds.get(e.pointerId);
    if (!p) return;
    [p.x, p.y] = o.local(e);
    if (!p.on) { if (Math.hypot(p.x - p.x0, p.y - p.y0) <= GRAB_PX) return; if (!take(p, e)) { holds.delete(e.pointerId); if (!holds.size) listen(false); return; } }
    p.fresh = true;
    if (p.kind === "knob") apply(p);   // its clicks are counted from every sample: a fast circle must not lose its way between two frames
  };
  const up = (e) => { const p = holds.get(e.pointerId); if (p && p.on) { if (e.type === "pointerup") { [p.x, p.y] = o.local(e); p.fresh = true; } } drop(e.pointerId); };
  const all = () => { for (const id of [...holds.keys()]) end(id); };
  const hidden = () => { if (win.document.hidden) all(); };
  // on the window, first in line: the button under the finger may go (the scene lays its buttons out again as the wheel moves)
  function listen(on) {
    const f = on ? "addEventListener" : "removeEventListener";
    win[f]("pointermove", move, true); win[f]("pointerup", up, true); win[f]("pointercancel", up, true); win[f]("blur", all);
    win.document[f]("visibilitychange", hidden);
  }

  return {
    down,
    get active() { return holds.size > 0; },
    hover(ids, x, y) { hov = { ids, x, y }; },
    leave() { hov = null; if (!holds.size) cursor(""); },
    tick(dt) {
      if (holds.size && !o.can()) all();
      if (hov && !holds.size) { cursor(o.can() && at(hov.ids, hov.x, hov.y) ? "grab" : ""); hov = null; }
      for (const p of holds.values()) if (p.on && p.fresh) apply(p);
      for (const kind of ["wheel", "pedals"]) {
        const k = idOf(kind), held = [...holds.values()].some((p) => p.on && p.kind === kind);
        if (left[k] && !(kind === "wheel" && held)) { left[k] = left[k].map((x) => springTo(x, dt, o.tau)); if (left[k].every((x) => Math.abs(x) < REST)) left[k] = null; }
        if (held || left[k] || (sent[kind] && sent[kind] !== ZERO[kind].join())) write(kind);
      }
    },
    /** everything is let go at once (another place, another panel, the page closes) */
    cancel() { all(); hov = null; for (const kind of ["wheel", "pedals"]) { left[idOf(kind)] = null; if (sent[kind] && sent[kind] !== ZERO[kind].join()) write(kind); sent[kind] = ""; } },
    held: () => [...holds.values()].filter((p) => p.on).map((p) => p.id),
  };
}
