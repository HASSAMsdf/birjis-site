// The flight controls over the live cockpit (docs/flight-model-plan.md §4 «Controls», decisions ق126 and ق127): touch first,
// with the keyboard, the mouse and an optional gamepad. Every output is an ordinary sys.set on the cockpit's own controls
// (data/cockpit-controls.json: yoke, pedals, throttle, mixture, flaps, trim, parking_brake), so the 3D yoke, pedals and levers
// move exactly as when those controls are tapped, and the flight model reads them through sys.out.ctl (ق67).
//
// The overlay (HTML over the scene, dir="ltr" like the stage; Arabic words in their own rtl spans; logical CSS in flight.css
// «Flight controls»): small, see-through, in the lower corners and along the lower edge, and never over a display or the runway
// ahead (docs/cockpit-unify-contract.md §6). WHERE each control lies is computed, not written in CSS: flyframe.js gives a box to every
// control for the stage's size, from the same frame that aims the pilot's camera —
//   the yoke pad under one thumb (relative drag, 2 axes, springs to the centre), with the hold lock «ثبّت» and «الخليط» over it
//   («الخليط» = a sheet with the mixture and the parking brake, opened in the dock, .fl-dock, ق57);
//   the levers under the other thumb: the throttle (relative vertical drag), the flaps up/down one detent of flaps.positions, the
//   trim wheel strip (vertical drag, nose-down / nose-up buttons that repeat while held);
//   the rudder strip low in the middle (on a phone on its side under the levers, where the displays leave room), relative drag,
//   springs to the centre; the brakes «يسار», «فرامل» (both), «يمين», on the ground only.
// The hand setting mirrors it all (settings.hand). A flight played over the whole screen has boxes of its own (flyframe.js «Play»,
// docs/cockpit-restore-contract.md §5): setPlay(true, the safe-area insets) lays the same controls there, the yoke under the thumb of
// settings.yokeSide, as big as settings.btnSize; setPlay(false) puts them back. How solid they are is settings.btnAlpha: --fc-alpha on
// the overlay's root, which its boxes' background (--cbg) is made of. One button of the page's bar hides or shows it: setShown(on), kept in
// settings.overlay; the keyboard and a gamepad fly on with it hidden. While the page's drawer leaves the stage too low for it
// (flyframe.js tight) it steps aside and comes back by itself: setCrowded(on). What is off the screen holds nothing, the lock neither.
// A second finger: a browser makes a click of a touch only when it is the only one, so with the yoke held no other button of the page
// answered. secondTap() gives such a tap its click, on every button of the page: the overlay's, the bar's, the panel's, a sheet's.
// Keyboard (event.code, so it works with an Arabic layout too): arrows / WASD yoke (up = push), Z X or , . rudder, B brakes
// (held), Shift+B parking brake, PageUp/PageDown or F3/F2 throttle, F5 flaps up, F6 one up, F7 one down, F8 full, Home / End trim
// nose down / nose up, P pause and C camera (the page's callbacks). Keys are ignored with Ctrl/Alt/Meta, and while the focus is in
// a text field, a select, a slider or a pad that handles its own arrows.
// Gamepad (navigator.getGamepads, standard mapping, settings.gamepad; settings.pads[id] remaps the axes): left stick yoke, right
// stick X rudder and Y throttle (a rate), LT / RT toe brakes, LB / RB flaps one detent up / down, d-pad up / down trim nose down /
// up, Start pause, Y camera.
// Assists (settings): the yoke's sensitivity curve (input.yoke_expo) and the auto-rudder (input.auto_rudder_*: the ball centred in
// the air; off on the ground, and it lets go while the player holds the rudder).
//
// PURE PART (Node: tests/sim/controls_input.test.mjs): the input model createInputModel(), which turns pointer drags, buttons, keys,
// a gamepad snapshot and the frame's time into the list of sys.set calls [[id, value], ...], and its helpers (curve, springTo,
// keyAxis, padDeflect, dragTo, detentNext, repeatDue, autoRudder, keyAction, readGamepad, placement). No DOM, no time of its own.
// BROWSER PART: createControls(opts) (the overlay, the listeners, the frame's tick).

import { createLayout } from "./layout.js";
import { flyFrame, flyGeom, handZones } from "./flyframe.js";

export const CTL = Object.freeze({ yoke: "yoke", pedals: "pedals", throttle: "throttle", mixture: "mixture", flaps: "flaps", trim: "trim", park: "parking_brake" });
// UI / method constants (not aircraft numbers; the rates and the curves are input.* rows)
export const OUT_EPS = 0.002;         // a command is written again only when it moved this much (one sys.set ≈ 70 µs with the avionics)
export const SNAP = 0.002;            // a spring this close to the centre is the centre (exactly 0)
export const PAD_FULL = 0.45;         // UI: the yoke pad's drag for full deflection, as a part of the pad's size
export const RUD_FULL = 0.5;          // UI: the rudder strip's drag for full rudder, as a part of the strip's length
export const THR_SPAN = 1;            // UI: one throttle strip's height of drag = the whole throttle travel
export const TRIM_SPAN = 1;           // UI: one trim strip's height of drag = half the trim travel (−1..1)
export const REPEAT_DELAY_MS = 400;   // UI: a held trim button first steps, then runs at input.trim_key_rate after this long
export const PILOT_RUDDER_DEAD = 0.02;  // the player's own rudder above this: the auto-rudder lets go
export const GP_DEAD = 0.12;          // UI: a gamepad stick's dead zone (worn sticks rest off zero)
export const MIX_STEP = 0.05;         // UI: the mixture sheet's − / + step
export const SLIDER_STEP = 0.05;      // UI: an arrow key on the focused throttle slider
const PAD_CLEAR = 0.29;               // UI: the yoke pad is this much of the other controls' background (flight.css: 18 % beside 62 %)
export const SENS = ["low", "normal", "high"];

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const num = (x, d = 0) => (Number.isFinite(Number(x)) ? Number(x) : d);
const sgn0 = (x) => (Math.abs(x) < SNAP ? 0 : x);

/** The sensitivity curve: (1−e)·x + e·x³ (odd, monotonic for 0 ≤ e ≤ 1, ±1 stays ±1). */
export const curve = (x, e) => { const v = clamp(num(x), -1, 1), k = clamp(num(e), 0, 1); return (1 - k) * v + k * v * v * v; };
/** The curve's e for a sensitivity setting, from input.yoke_expo [low, normal, high]. */
export function sensExpo(P, sens) { const a = P.v("input.yoke_expo"); const i = SENS.indexOf(sens); return num(a[i < 0 ? 1 : i], 0); }
/** A released spring: v·e^(−dt/τ), exactly 0 within SNAP (τ ≤ 0: at once). */
export function springTo(v, dt, tau) { if (!(tau > 0)) return 0; return sgn0(v * Math.exp(-Math.max(0, dt) / tau)); }
/** An axis driven by a held key: toward dir (−1/+1) at `rate` per second, a reversal passing the centre at once; dir 0 = the
 *  spring back to the centre. */
export function keyAxis(v, dir, dt, rate, tau) {
  if (!dir) return springTo(v, dt, tau);
  const from = Math.sign(v) === -Math.sign(dir) ? 0 : v;
  return clamp(from + dir * rate * Math.max(0, dt), -1, 1);
}
/** The yoke pad's deflection after a drag of (dx, dy) px from `base` [pitch, roll]: screen down = pull (+ pitch), right = right
 *  roll (+); full deflection over `fullPx`. */
export function padDeflect(base, dx, dy, fullPx) {
  const f = fullPx > 0 ? fullPx : 1;
  return [clamp(num(base[0]) + num(dy) / f, -1, 1), clamp(num(base[1]) + num(dx) / f, -1, 1)];
}
/** A relative drag on a strip: base + d px over `spanPx` × perSpan, clamped. */
export const dragTo = (base, dPx, spanPx, perSpan, lo, hi) => clamp(num(base) + (num(dPx) / (spanPx > 0 ? spanPx : 1)) * perSpan, lo, hi);
/** The next detent from `cur` in the direction dir (−1 up, +1 down) through the lever's positions; "up" / "full" = the ends. */
export function detentNext(positions, cur, dir) {
  const ps = positions.map(Number).sort((a, b) => a - b), c = num(cur);
  if (dir === "up") return ps[0];
  if (dir === "full") return ps[ps.length - 1];
  if (dir > 0) return ps.find((p) => p > c + 1e-9) ?? ps[ps.length - 1];
  return [...ps].reverse().find((p) => p < c - 1e-9) ?? ps[0];
}
/** How long a held trim button has run at the key rate: the time held beyond the repeat delay (s). */
export const repeatDue = (heldMs, delayMs = REPEAT_DELAY_MS) => Math.max(0, num(heldMs) - delayMs) / 1000;
/** The auto-rudder: a PI on the slip ball (widths, + right: «step on the ball» = + right rudder) in the air. st = { on, i };
 *  `pilot` = the player's own rudder (it lets go above PILOT_RUDDER_DEAD); `cur` = the rudder the systems hold now (taken over
 *  without a jump when the assist starts, e.g. a trimmed air start); k = [kp, ki] (input.auto_rudder_k), max = its authority
 *  (input.auto_rudder_max). → { out, st } */
export function autoRudder(st, { slip, onGround, pilot = 0, dt, cur = 0, enabled = true }, k, max) {
  if (!enabled || onGround || Math.abs(pilot) > PILOT_RUDDER_DEAD) return { out: 0, st: { on: false, i: 0 } };
  const s = num(slip);
  let i = st && st.on ? num(st.i) : clamp(num(cur) - pilot, -max, max);
  const raw = k[0] * s + i;
  // anti-windup: integrate unless saturated and the slip pushes further out
  if (!(Math.abs(raw) >= max && Math.sign(raw) === Math.sign(s))) i = clamp(i + k[1] * s * Math.max(0, dt), -max, max);
  return { out: clamp(k[0] * s + i, -max, max), st: { on: true, i } };
}
/** Where the zones sit in the overlay's ltr frame: start = left. The right hand: the yoke at the end (right), the levers at the
 *  start. The toe brakes stay where the pedals are (left brake on the left). */
export const placement = (hand) => (hand === "left" ? { yoke: "start", levers: "end" } : { yoke: "end", levers: "start" });

// the keyboard (event.code): [kind, arg]
const KEYS = {
  ArrowUp: ["pitch", -1], KeyW: ["pitch", -1], ArrowDown: ["pitch", 1], KeyS: ["pitch", 1],
  ArrowLeft: ["roll", -1], KeyA: ["roll", -1], ArrowRight: ["roll", 1], KeyD: ["roll", 1],
  KeyZ: ["rudder", -1], Comma: ["rudder", -1], KeyX: ["rudder", 1], Period: ["rudder", 1],
  KeyB: ["brakes", 0], PageUp: ["throttle", 1], F3: ["throttle", 1], PageDown: ["throttle", -1], F2: ["throttle", -1],
  F5: ["flaps", "up"], F6: ["flaps", -1], F7: ["flaps", 1], F8: ["flaps", "full"],
  Home: ["trim", -1], End: ["trim", 1], KeyP: ["pause", 0], KeyC: ["camera", 0],
};
export const KEY_CODES = Object.freeze(Object.keys(KEYS));
const HOLD_KINDS = ["pitch", "roll", "rudder", "throttle", "trim", "brakes"];   // the keys that act while held
/** keyAction(code, mods) → { kind, arg } or null: what a key does. Shift+B = the parking brake; Ctrl/Alt/Meta = nothing (the
 *  browser's own shortcuts). */
export function keyAction(code, mods = {}) {
  if (mods.ctrl || mods.alt || mods.meta) return null;
  const a = KEYS[code];
  if (!a) return null;
  if (code === "KeyB" && mods.shift) return { kind: "park", arg: 0 };
  return { kind: a[0], arg: a[1] };
}

// the gamepad, standard mapping (w3c Gamepad «standard»); a per-device map moves the four axes
export const GP_STD = Object.freeze({ pitch: 1, roll: 0, rudder: 2, throttle: 3 });
const GP_BTN = { brakeL: 6, brakeR: 7, flapsUp: 4, flapsDn: 5, trimDn: 12, trimUp: 13, pause: 9, camera: 3 };
const dz = (x, d) => { const v = num(x); const a = Math.abs(v); return a <= d ? 0 : Math.sign(v) * Math.min(1, (a - d) / (1 - d)); };
/** readGamepad(gp, map, dead) → { pitch, roll, rudder, thr (−1..1, + = open: a rate), brakeL, brakeR, btn: {flapsUp, ...} }:
 *  one snapshot of a pad (null → null). Stick forward = push (− pitch). */
export function readGamepad(gp, map = null, dead = GP_DEAD) {
  if (!gp || !gp.axes) return null;
  const m = { ...GP_STD, ...(map || {}) };
  const ax = (i) => (Number.isInteger(i) && i >= 0 ? dz(gp.axes[i], dead) : 0);
  const b = (i) => { const x = gp.buttons && gp.buttons[i]; return x ? (typeof x === "object" ? num(x.value, x.pressed ? 1 : 0) : num(x)) : 0; };
  const btn = {};
  for (const [k, i] of Object.entries(GP_BTN)) btn[k] = b(i) > 0.5;
  return { pitch: ax(m.pitch), roll: ax(m.roll), rudder: ax(m.rudder), thr: -ax(m.throttle), brakeL: clamp(b(GP_BTN.brakeL), 0, 1), brakeR: clamp(b(GP_BTN.brakeR), 0, 1), btn };
}

/** The ids and travels the model drives, from data/cockpit-controls.json (throws when one is missing: the data and the
 *  controls must agree). */
export function controlTravel(controls) {
  const rows = Array.isArray(controls) ? controls : controls.controls;
  const by = new Map(rows.map((c) => [c.id, c]));
  const need = (id) => { const c = by.get(id); if (!c) throw new Error(`controls: no control "${id}" in cockpit-controls.json`); return c; };
  const thr = need(CTL.throttle), mix = need(CTL.mixture), trim = need(CTL.trim), flaps = need(CTL.flaps), park = need(CTL.park);
  need(CTL.yoke); need(CTL.pedals);
  return {
    key: { yoke: need(CTL.yoke).state_key, pedals: need(CTL.pedals).state_key, throttle: thr.state_key, mixture: mix.state_key, trim: trim.state_key, flaps: flaps.state_key, park: park.state_key },
    thr: [thr.positions.min, thr.positions.max], mix: [mix.positions.min, mix.positions.max, mix.positions.step],
    trim: [trim.positions.min, trim.positions.max, trim.positions.step], flaps: flaps.positions.slice(), park: park.positions.slice(),
  };
}

/** createInputModel({ P, controls, settings }) → the input model: every method returns the sys.set calls to make, [[id, v], ...].
 *  `sw` = sys.sw now (the throttle, trim, flaps and parking brake are moved from where they are). */
export function createInputModel({ P, controls, settings = {} }) {
  const T = controlTravel(controls);
  const R = {
    yokeRate: P.v("input.yoke_key_rate"), rudRate: P.v("input.rudder_key_rate"), tau: P.v("input.spring_tau_s"),
    thrRate: P.v("input.throttle_key_rate"), trimRate: P.v("input.trim_key_rate"), arK: P.v("input.auto_rudder_k"), arMax: P.v("input.auto_rudder_max"),
  };
  let S = { ...settings };
  let expo = sensExpo(P, S.yokeSens);
  const st = {
    pad: [0, 0], padOn: false, padBase: [0, 0], lock: false,
    keyAx: [0, 0], keys: new Set(), taps: new Set(),   // the pitch / roll the keys hold; the holding keys down now; the tap keys down now
    rud: 0, rudOn: false, rudBase: 0, keyRud: 0,
    brk: { l: false, r: false, both: false, key: false },
    thr: null, trim: null,                       // an active drag: { base, target }
    trimHeld: { dir: 0, ms: 0 },
    gp: null, gpPrev: {},
    ar: { on: false, i: 0 }, auto: 0, onGround: true,
    // what the cockpit's own sheet holds (ق191): the yoke [pitch, roll] and the pedals [rudder, left brake, right brake], as the
    // finger is on its pad; zeros = let go. They add to the rest like the overlay's own pad, without its curve
    hand: { yoke: [0, 0], pedals: [0, 0, 0] },
    // what was written last: the resting command at first, so the model writes only when the player (or the auto-rudder) moves
    // a control; a yoke or rudder set by someone else (a cockpit sheet, the hook's trim) stays until then
    out: { yoke: [0, 0], pedals: [0, 0, 0] },
    // the rest (review F6): where the yoke and the rudder go back to when the player lets go. 0 at first; a yoke or rudder set by
    // someone else while the player holds nothing (the hook's trim: the aileron and rudder of the trimmed flight; a cockpit
    // sheet) becomes the rest, and the pad, the keys, the stick and the strip add to it; on the wheels the rudder's goes to 0 (ق215)
    rest: [0, 0], rudRest: 0,
  };
  const yokeCmd = () => {
    const g = st.gp || { pitch: 0, roll: 0 };
    const p = clamp(st.pad[0] + st.keyAx[0] + g.pitch, -1, 1), r = clamp(st.pad[1] + st.keyAx[1] + g.roll, -1, 1);
    return [clamp(st.rest[0] + sgn0((S.invertPitch ? -1 : 1) * curve(p, expo) + st.hand.yoke[0]), -1, 1), clamp(st.rest[1] + sgn0(curve(r, expo) + st.hand.yoke[1]), -1, 1)];
  };
  const pilotRudder = () => clamp(st.rud + st.keyRud + (st.gp ? st.gp.rudder : 0) + st.hand.pedals[0], -1, 1);
  const brakes = () => {
    const g = st.gp || { brakeL: 0, brakeR: 0 }, all = st.brk.both || st.brk.key;
    return [Math.max(all || st.brk.l ? 1 : 0, g.brakeL, st.hand.pedals[1]), Math.max(all || st.brk.r ? 1 : 0, g.brakeR, st.hand.pedals[2])];
  };
  const pedalsCmd = () => { const [l, r] = brakes(); const d = pilotRudder() + st.auto; return [clamp(st.rudRest + sgn0(d), -1, 1), l, r]; };
  // moved: past OUT_EPS, or onto / off the rest exactly (a spring ends exactly at its rest)
  const moved = (a, b, rest) => !b || a.some((x, i) => Math.abs(x - b[i]) > OUT_EPS || (x === rest[i]) !== (b[i] === rest[i]));
  const pedRest = () => [st.rudRest, 0, 0];
  function flush() {
    const sets = [];
    const y = yokeCmd(), p = pedalsCmd();
    if (moved(y, st.out.yoke, st.rest)) { st.out.yoke = y; sets.push([CTL.yoke, y]); }
    if (moved(p, st.out.pedals, pedRest())) { st.out.pedals = p; sets.push([CTL.pedals, p]); }
    return sets;
  }
  // a yoke / rudder that someone else set while the player holds nothing of it becomes the rest (review F6), written by nobody
  const yokeIdle = () => !st.padOn && !st.lock && st.pad[0] === 0 && st.pad[1] === 0 && st.keyAx[0] === 0 && st.keyAx[1] === 0 && !st.hand.yoke[0] && !st.hand.yoke[1] && !(st.gp && (st.gp.pitch || st.gp.roll));
  const rudIdle = () => !st.rudOn && st.rud === 0 && st.keyRud === 0 && !st.hand.pedals[0] && !(st.gp && st.gp.rudder);
  function adopt(sw) {
    if (!sw) return;
    const y = sw[T.key.yoke], pd = sw[T.key.pedals];
    if (Array.isArray(y) && yokeIdle()) {
      const v = [clamp(num(y[0]), -1, 1), clamp(num(y[1]), -1, 1)];
      if (moved(v, st.out.yoke, st.rest)) { st.rest = v; st.out.yoke = v.slice(); }
    }
    if (Array.isArray(pd) && rudIdle()) {
      const v = clamp(num(pd[0]), -1, 1);
      if (moved([v], [st.out.pedals[0]], [st.rudRest])) { st.rudRest = v; st.ar = { on: false, i: 0 }; st.auto = 0; st.out.pedals = [v, st.out.pedals[1], st.out.pedals[2]]; }
    }
  }
  const swNum = (sw, k, d = 0) => num(sw && sw[T.key[k]], d);
  const trimStep = (sw, dir) => [CTL.trim, clamp(swNum(sw, "trim") + dir * T.trim[2], T.trim[0], T.trim[1])];
  const flapsTo = (sw, dir) => [CTL.flaps, detentNext(T.flaps, swNum(sw, "flaps"), dir)];
  const parkToggle = (sw) => [CTL.park, sw && sw[T.key.park] === T.park[1] ? T.park[0] : T.park[1]];

  const model = {
    travel: T, rates: R,
    setSettings(s) { S = { ...s }; expo = sensExpo(P, S.yokeSens); return flush(); },
    get settings() { return { ...S }; },
    /** a drag on a zone: zone "yoke" | "rudder" | "throttle" | "trim"; phase "start" | "move" | "end"; dx, dy px from the press;
     *  size = the zone's length in px (the pad's side, the strip's length or height). */
    pointer(zone, phase, { dx = 0, dy = 0, size = 1 } = {}, sw = null) {
      if (phase === "start" && (zone === "yoke" || zone === "rudder")) adopt(sw);
      if (zone === "yoke") {
        if (phase === "start") { st.padOn = true; st.padBase = st.pad.slice(); }
        else if (phase === "move" && st.padOn) st.pad = padDeflect(st.padBase, dx, dy, size * PAD_FULL);
        else if (phase === "end") st.padOn = false;
        return flush();
      }
      if (zone === "rudder") {
        if (phase === "start") { st.rudOn = true; st.rudBase = st.rud; }
        else if (phase === "move" && st.rudOn) st.rud = dragTo(st.rudBase, dx, size * RUD_FULL, 1, -1, 1);
        else if (phase === "end") st.rudOn = false;
        return flush();
      }
      if (zone === "throttle") {
        if (phase === "start") { st.thr = { base: swNum(sw, "throttle", T.thr[0]) }; return []; }
        if (phase === "end") { st.thr = null; return []; }
        if (!st.thr) return [];
        return [[CTL.throttle, dragTo(st.thr.base, -dy, size, THR_SPAN * (T.thr[1] - T.thr[0]), T.thr[0], T.thr[1])]];
      }
      if (zone === "trim") {
        if (phase === "start") { st.trim = { base: swNum(sw, "trim") }; return []; }
        if (phase === "end") { st.trim = null; return []; }
        if (!st.trim) return [];
        return [[CTL.trim, dragTo(st.trim.base, dy, size, TRIM_SPAN, T.trim[0], T.trim[1])]];   // down = nose up (+)
      }
      return [];
    },
    /** a held or tapped button: brakeL / brakeR / brakes (both) / trimDn / trimUp (hold), flapsUp / flapsDn / park (a tap) */
    button(name, down, sw = null) {
      if (name === "brakeL") st.brk.l = !!down;
      else if (name === "brakeR") st.brk.r = !!down;
      else if (name === "brakes") st.brk.both = !!down;
      else if (name === "trimDn" || name === "trimUp") {
        const dir = name === "trimUp" ? 1 : -1;
        if (down) { st.trimHeld = { dir, ms: 0 }; return [trimStep(sw, dir)]; }   // a tap: one step of the wheel (ctl.trim step)
        if (st.trimHeld.dir === dir) st.trimHeld = { dir: 0, ms: 0 };
        return [];
      } else if (name === "flapsUp" || name === "flapsDn") return down ? [flapsTo(sw, name === "flapsUp" ? -1 : 1)] : [];
      else if (name === "park") return down ? [parkToggle(sw)] : [];
      return flush();
    },
    /** the cockpit's sheet holds the yoke ([pitch, roll]) or the pedals ([rudder, left, right brake]); zeros let go (ق191): the
     *  yoke and the rudder go back to the rest of the trimmed flight, not to 0; a rudder held stops the auto-rudder and a brake
     *  held stays under its writes. → sets, or null for a control the sheets do not hold through here */
    hand(id, v, sw = null) {
      const k = id === CTL.yoke ? "yoke" : id === CTL.pedals ? "pedals" : null;
      if (!k || !Array.isArray(v)) return null;
      adopt(sw);
      st.hand[k] = st.hand[k].map((_, i) => (k === "pedals" && i > 0 ? clamp(num(v[i]), 0, 1) : clamp(num(v[i]), -1, 1)));
      return flush();
    },
    /** the hold lock: the pad keeps its deflection when released (on), or springs back (off) */
    lock(on) { st.lock = !!on; return flush(); },
    get locked() { return st.lock; },
    /** a key went down / up (event.code); → { sets, action, handled } (action = "pause" | "camera" on its key's press). A key that
     *  holds something (the yoke, rudder, throttle, trim, brakes) acts in tick() while held; a tap (flaps, parking brake, pause,
     *  camera) acts once per press, never on the key's auto-repeat. */
    key(code, down, mods = {}, sw = null) {
      const none = { sets: [], action: null, handled: false };
      if (!down) {
        const had = st.keys.delete(code) | st.taps.delete(code);
        if (!had) return none;
        st.brk.key = st.keys.has("KeyB");
        return { sets: flush(), action: null, handled: true };
      }
      const a = keyAction(code, mods);
      if (!a) return none;
      if (st.keys.has(code) || st.taps.has(code)) return { sets: [], action: null, handled: true };   // the key's auto-repeat
      if (a.kind === "pitch" || a.kind === "roll" || a.kind === "rudder") adopt(sw);
      if (HOLD_KINDS.includes(a.kind)) {
        st.keys.add(code);
        st.brk.key = st.keys.has("KeyB");
        return { sets: flush(), action: null, handled: true };
      }
      st.taps.add(code);
      if (a.kind === "park") return { sets: [parkToggle(sw)], action: null, handled: true };
      if (a.kind === "flaps") return { sets: [flapsTo(sw, a.arg)], action: null, handled: true };
      return { sets: [], action: a.kind, handled: true };   // pause, camera: the page's
    },
    /** every key let go (a blur, the page hidden): the springs take over */
    releaseAll() {
      st.keys.clear(); st.taps.clear(); st.brk = { l: false, r: false, both: false, key: false }; st.padOn = false; st.rudOn = false;
      st.thr = null; st.trim = null; st.trimHeld = { dir: 0, ms: 0 };
      return flush();
    },
    /** the yoke, the rudder and the brakes at their rest at once, the lock off: a new start («أعد» too), or the controls gone from the
     *  screen where no tick() runs the springs. keepLock: a locked pad stays as the player left it (another view of the cockpit) */
    reset({ keepLock = false } = {}) {
      model.releaseAll();
      if (!(keepLock && st.lock)) { st.lock = false; st.pad = [0, 0]; }
      st.keyAx = [0, 0]; st.rud = 0; st.keyRud = 0; st.gp = null;
      st.hand = { yoke: [0, 0], pedals: [0, 0, 0] };
      return flush();
    },
    /** the frame (before the fixed steps): dt s; air = { onGround, slip } (the air data's ball); gp = readGamepad() or null; sw =
     *  sys.sw. Springs, held keys and buttons, the gamepad and the auto-rudder → { sets, action, acted } (action: a gamepad's
     *  pause / camera press, or null; acted: the pad was used this frame, a stick past its dead zone, a trigger or a button). dt 0 (the page while the flight is paused, review F2): the springs, the key ramps, the throttle
     *  and trim rates and the auto-rudder's integrator all hold, and nothing is written; a gamepad's press still acts. */
    tick(dt, { sw = null, onGround = true, slip = 0, gp = null, flightDt = null } = {}) {
      const h = Math.max(0, num(dt));
      // the auto-rudder closes a loop on the flight's own ball, so its integrator takes the time the flight takes this frame: on a slow
      // page the steps are capped (sim/loop.js MAX_STEPS), and the frame's whole time made it swing without end at 4 frames/s (ق191)
      const hf = flightDt === null ? h : Math.min(h, Math.max(0, num(flightDt)));
      const sets = [];
      adopt(sw);
      const held = (k) => [...st.keys].some((c) => { const a = KEYS[c]; return a && a[0] === k[0] && a[1] === k[1]; });
      const dir = (kind) => (held([kind, 1]) ? 1 : 0) - (held([kind, -1]) ? 1 : 0);
      // on the wheels the pedals turn the nose wheel, so nobody's foot on them is the middle: the trimmed flight's rudder springs away
      // (it steered the roll off the runway, ق215); what the player holds stays, and with dt 0 (paused) nothing moves
      if (onGround && h > 0) st.rudRest = springTo(st.rudRest, h, R.tau);
      // the yoke: the pad springs unless held or locked; the keys ramp / spring
      if (!st.padOn && !st.lock) st.pad = [springTo(st.pad[0], h, R.tau), springTo(st.pad[1], h, R.tau)];
      st.keyAx = [keyAxis(st.keyAx[0], dir("pitch"), h, R.yokeRate, R.tau), keyAxis(st.keyAx[1], dir("roll"), h, R.yokeRate, R.tau)];
      if (!st.rudOn) st.rud = springTo(st.rud, h, R.tau);
      st.keyRud = keyAxis(st.keyRud, dir("rudder"), h, R.rudRate, R.tau);
      // the gamepad: axes as they are, buttons on their press
      st.gp = gp && S.gamepad !== false ? gp : null;
      const was = st.gpPrev; st.gpPrev = st.gp ? { ...st.gp.btn } : {};
      const edge = (b) => st.gp && st.gp.btn[b] && !was[b];
      let thrRate = dir("throttle") + (st.gp ? st.gp.thr : 0);
      if (st.thr) thrRate = 0;   // a drag owns the throttle
      // a rate moves nothing in a frame without time (dt 0: the page's frames while the flight is paused, review F2)
      if (thrRate && h > 0) sets.push([CTL.throttle, clamp(swNum(sw, "throttle") + clamp(thrRate, -1, 1) * R.thrRate * h, T.thr[0], T.thr[1])]);
      // the trim: Home / End, a held button past its delay, the d-pad
      if (st.trimHeld.dir) st.trimHeld.ms += h * 1000;
      const trimDir = clamp(dir("trim") + (st.trimHeld.dir && repeatDue(st.trimHeld.ms) > 0 ? st.trimHeld.dir : 0) + (st.gp ? (st.gp.btn.trimUp ? 1 : 0) - (st.gp.btn.trimDn ? 1 : 0) : 0), -1, 1);
      if (trimDir && !st.trim && h > 0) sets.push([CTL.trim, clamp(swNum(sw, "trim") + trimDir * R.trimRate * h, T.trim[0], T.trim[1])]);
      if (edge("flapsUp")) sets.push(flapsTo(sw, -1));
      if (edge("flapsDn")) sets.push(flapsTo(sw, 1));
      // the auto-rudder (settings.autoRudder): in the air, the player's rudder above it
      st.onGround = !!onGround;
      const curRud = (Array.isArray(sw && sw[T.key.pedals]) ? num(sw[T.key.pedals][0]) : 0) - st.rudRest;   // the part beyond the rest
      const ar = autoRudder(st.ar, { slip, onGround, pilot: pilotRudder(), dt: hf, cur: curRud, enabled: S.autoRudder !== false }, R.arK, R.arMax);
      st.ar = ar.st; st.auto = ar.out;
      sets.push(...flush());
      // the player acted on the pad this frame: a stick past its dead zone, a trigger or a button (the page's quiet start, ق162)
      const g = st.gp, acted = !!g && (["pitch", "roll", "rudder", "thr", "brakeL", "brakeR"].some((k) => num(g[k]) !== 0) || Object.values(g.btn || {}).some(Boolean));
      return { sets, action: edge("pause") ? "pause" : edge("camera") ? "camera" : null, acted };
    },
    /** what the model holds now (for the overlay and the tests) */
    state() {
      return { yoke: yokeCmd(), pad: st.pad.slice(), keys: [...st.keys, ...st.taps], lock: st.lock, rudder: pedalsCmd()[0], pilotRudder: pilotRudder(), auto: st.auto,
        brakes: brakes(), onGround: st.onGround, dragging: { yoke: st.padOn, rudder: st.rudOn, throttle: !!st.thr, trim: !!st.trim }, gamepad: !!st.gp };
    },
  };
  return model;
}

// ---------------------------------------------------------------- browser part
const AR = {
  group: "أدوات الطيران",
  yoke: "المقود", yokeHelp: "اسحب للأعلى لدفع المقود (المقدمة لتحت) وللأسفل لسحبه (المقدمة لفوق)، ولليمين واليسار للميلان. يرجع للوسط حين تتركه، إلا إذا ثبّته.",
  lock: "ثبّت", lockAria: "ثبّت المقود حيث تتركه",
  thr: "الخانق", thrHelp: "اسحب للأعلى لفتح الخانق وللأسفل لإغلاقه",
  trim: "الموازنة", trimDn: "المقدمة لتحت", trimUp: "المقدمة لفوق", trimAria: "عجلة الموازنة: اسحب للأسفل لرفع المقدمة",
  flaps: "القلابات", flapsUp: "ارفع القلابات درجة", flapsDn: "أنزل القلابات درجة",
  brakes: "فرامل", brakesAria: "الفرامل بالقدمين الاثنتين (اضغط مطوّلاً)", brakeL: "يسار", brakeR: "يمين", brakeLAria: "الفرامل اليسرى (اضغط مطوّلاً)", brakeRAria: "الفرامل اليمنى (اضغط مطوّلاً)",
  rudder: "الدفة", rudderAria: "الدفة: اسحب يميناً ويساراً، ترجع للوسط حين تتركها",
  more: "الخليط", moreAria: "الخليط وفرامل الوقوف",
  sheetT: "الخليط وفرامل الوقوف", mix: "الخليط", mixLean: "قطع", mixRich: "غني", mixLess: "أفقر", mixMore: "أغنى",
  park: "فرامل الوقوف", parkSet: "مشدودة", parkOff: "محرّرة", close: "أغلق",
};
const pct = (x) => `${Math.round(clamp(num(x), 0, 1) * 100)}%`;

/** secondTap(win) → off(). A tap of one finger while another is on the screen gets the click the browser does not make: a touch that
 *  goes down and up on the same button, and shared the screen with another touch meanwhile, clicks it. Everything that listens to a
 *  click then works with the yoke held. A click the browser makes of that touch after all is dropped (never twice). */
export function secondTap(win) {
  const touches = new Map(), MS = 500;   // UI: how close a browser's own click follows its touch
  let last = null;   // the click made here: { b, t }
  const inside = (b, e) => { const r = b.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
  const down = (e) => {
    if (e.pointerType !== "touch") return;
    if (e.isPrimary) touches.clear();   // the first finger down: whatever was left here is gone
    for (const t of touches.values()) t.shared = true;
    touches.set(e.pointerId, { b: e.target && e.target.closest ? e.target.closest("button, a[href]") : null, shared: touches.size > 0 });
  };
  const up = (e) => {   // after the button's own handlers (the bubble): a button that holds has let go
    const t = touches.get(e.pointerId);
    touches.delete(e.pointerId);
    if (!t || e.type !== "pointerup" || !t.shared || !t.b || !t.b.isConnected || t.b.disabled || !inside(t.b, e)) return;
    last = { b: t.b, t: e.timeStamp };
    t.b.dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true, view: win, detail: 1, clientX: e.clientX, clientY: e.clientY }));
  };
  const own = (e) => { if (e.isTrusted && last && last.b.contains(e.target) && e.detail > 0 && e.timeStamp - last.t < MS) { e.preventDefault(); e.stopImmediatePropagation(); last = null; } };
  win.addEventListener("pointerdown", down, true); win.addEventListener("click", own, true);
  for (const t of ["pointerup", "pointercancel"]) win.addEventListener(t, up);
  return () => { win.removeEventListener("pointerdown", down, true); win.removeEventListener("click", own, true); for (const t of ["pointerup", "pointercancel"]) win.removeEventListener(t, up); };
}

/** createControls(opts) → the flight controls on the page.
 *  opts = { root (the stage: position relative), dock (where the mixture sheet opens: .fl-dock; default root), P, controls (the
 *  cockpit-controls.json object), sys: () => the systems in use, settings (a createSettings store, or a plain settings object),
 *  set(id, v) (default sys().set; the page passes its input("set", ...) so that its cards follow), onPause(), onCamera(),
 *  onSheet(open) (the page closes its card when the sheet opens), onTuck(tucked) (they stepped aside or came back), onActed() (a frame the gamepad was used: the page's quiet
 *  start ends, review B-2), rig (createCameraRig: the controls lie where rig.fly puts them, beside the displays its camera shows;
 *  without it they are placed for the stage's size alone), keyTarget (window), gamepads (() => navigator.getGamepads()) }
 *  → { el, model, tick(dt, air), enable(on), enabled, setShown(on) (kept in settings.overlay), shown, setCrowded(on) (the page's drawer is
 *      open: hidden while the stage is too low for them), tucked, setPlay(on, edge) (the whole screen: edge = its safe-area insets { t, r, b, l }
 *      in px; again when they change), play, reset() (a new start), setSettings(s), openSheet(), closeSheet(), zones(), boxes(), state(),
 *      hand(id, v), destroy() } */
export function createControls(opts) {
  const { root, P, controls } = opts;
  const dock = opts.dock || root;
  const sysOf = typeof opts.sys === "function" ? opts.sys : () => opts.sys;
  const store = opts.settings && typeof opts.settings.get === "function" ? opts.settings : null;
  let S = store ? store.get() : { ...(opts.settings || {}) };
  const model = createInputModel({ P, controls, settings: S });
  const T = model.travel;
  const setFn = typeof opts.set === "function" ? opts.set : (id, v) => sysOf().set(id, v);
  const apply = (sets) => { for (const [id, v] of sets) try { setFn(id, v); } catch {} if (sets.length) render(); };
  const swNow = () => { try { return sysOf().sw; } catch { return null; } };
  const outNow = () => { try { return sysOf().out; } catch { return null; } };
  const off = [];
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); off.push(() => el.removeEventListener(type, fn, o)); };
  let enabled = true, alive = true;

  // ---- the overlay
  const el = document.createElement("div");
  el.className = "fl-ctl fl-ui";
  el.setAttribute("dir", "ltr");
  el.setAttribute("role", "group");
  el.setAttribute("aria-label", AR.group);
  el.dataset.ground = "";
  const ar = (t) => `<span dir="rtl" lang="ar">${t}</span>`;
  const chev = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d === "up" ? "M5 15l7-7 7 7" : "M5 9l7 7 7-7"}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  // data-box = the control's name in flyframe.js zones; the class names of the three groups stay (yoke, levers, rudrow)
  const btn = (box, cls, attr, label, inner) => `<button type="button" class="fl-ctl-btn ${cls}" data-box="${box}" ${attr} aria-label="${label}">${inner}</button>`;
  el.innerHTML = `<div class="fl-ctl-body">
<div class="fl-ctl-pad fl-ctl-yoke" data-box="yoke" data-zone="yoke" tabindex="0" role="group" aria-label="${AR.yoke}" aria-describedby="flctl-yh"><span class="fl-ctl-cross" aria-hidden="true"></span><span class="fl-ctl-knob" aria-hidden="true"></span><span class="fl-ctl-cap">${ar(AR.yoke)}</span></div>
<p class="fl-ctl-sr" id="flctl-yh" dir="rtl" lang="ar">${AR.yokeHelp}</p>
${btn("lock", "fl-ctl-lock fl-ctl-yoke", 'data-act="lock" aria-pressed="false"', AR.lockAria, ar(AR.lock))}
${btn("more", "fl-ctl-yoke", 'data-act="more" aria-haspopup="dialog" aria-expanded="false"', AR.moreAria, ar(AR.more))}
<div class="fl-ctl-thr fl-ctl-levers" data-box="throttle" data-zone="throttle" tabindex="0" role="slider" aria-orientation="vertical" aria-label="${AR.thr}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="0%" title="${AR.thrHelp}"><span class="fl-ctl-fill" aria-hidden="true"></span><span class="fl-ctl-cap">${ar(AR.thr)}<bdi dir="ltr" data-v="thr">0%</bdi></span></div>
${btn("flapsUp", "fl-ctl-levers fl-ctl-top", 'data-act="flapsUp"', AR.flapsUp, chev("up"))}
<span class="fl-ctl-flaps fl-ctl-levers" data-box="flaps" aria-live="off">${ar(AR.flaps)}<bdi dir="ltr" data-v="flaps">0°</bdi></span>
${btn("flapsDn", "fl-ctl-levers fl-ctl-foot", 'data-act="flapsDn"', AR.flapsDn, chev("down"))}
${btn("trimDn", "fl-ctl-levers fl-ctl-top", 'data-hold="trimDn"', AR.trimDn, chev("up"))}
<div class="fl-ctl-trim fl-ctl-levers" data-box="trim" data-zone="trim" tabindex="0" role="slider" aria-orientation="vertical" aria-label="${AR.trimAria}" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0"><span class="fl-ctl-mark" aria-hidden="true"></span><span class="fl-ctl-cap">${ar(AR.trim)}</span></div>
${btn("trimUp", "fl-ctl-levers fl-ctl-foot", 'data-hold="trimUp"', AR.trimUp, chev("down"))}
<div class="fl-ctl-rud fl-ctl-rudrow" data-box="rudder" data-zone="rudder" tabindex="0" role="slider" aria-label="${AR.rudderAria}" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0"><span class="fl-ctl-knob" aria-hidden="true"></span><span class="fl-ctl-cap">${ar(AR.rudder)}</span></div>
${btn("brakeL", "fl-ctl-brk fl-ctl-rudrow fl-ctl-first", 'data-hold="brakeL"', AR.brakeLAria, ar(AR.brakeL))}
${btn("brakes", "fl-ctl-brk fl-ctl-rudrow fl-ctl-mid", 'data-hold="brakes"', AR.brakesAria, ar(AR.brakes))}
${btn("brakeR", "fl-ctl-brk fl-ctl-rudrow fl-ctl-last", 'data-hold="brakeR"', AR.brakeRAria, ar(AR.brakeR))}
</div>`;
  root.append(el);
  const $ = (s) => el.querySelector(s);
  const body = $(".fl-ctl-body");
  const padEl = $("[data-zone=yoke]"), padKnob = padEl.querySelector(".fl-ctl-knob");
  const thrEl = $("[data-zone=throttle]"), thrFill = thrEl.querySelector(".fl-ctl-fill");
  const trimEl = $("[data-zone=trim]"), trimMark = trimEl.querySelector(".fl-ctl-mark");
  const rudEl = $("[data-zone=rudder]"), rudKnob = rudEl.querySelector(".fl-ctl-knob");
  const lockBtn = $("[data-act=lock]"), moreBtn = $("[data-act=more]");

  // ---- where each control lies: the flight view's frame (flyframe.js), again whenever the stage, the bar or the hand changes
  let geom = null, placed = null, placedHand = "", placedSize = "";
  let play = null;   // the whole screen: its insets { t, r, b, l }; null = the page with its bar
  const mine = { key: "", f: null };   // the frame made here, where the camera has none (or none for play)
  function frameNow() {
    const f = opts.rig && opts.rig.fly;
    if (f && !!f.play === !!play) return f;
    const w = root.clientWidth, h = root.clientHeight, key = `${w}x${h}|${play ? [play.t, play.r, play.b, play.l] : ""}`;
    if (mine.key !== key) { mine.key = key; mine.f = w > 0 && h > 0 ? flyFrame({ w, h, ...(play && { play: true, edge: play, lens: true }), geom: geom || (geom = flyGeom(createLayout(P, controls))) }) : null; }
    return mine.f;
  }
  function place() {
    const f = frameNow(), hand = f && f.play ? (S.yokeSide === "right" ? "right" : "left") : S.hand === "left" ? "left" : "right", size = (f && f.play && S.btnSize) || "normal";
    if (!f || (f === placed && hand === placedHand && size === placedSize)) return;
    placed = f; placedHand = hand; placedSize = size;
    const pl = placement(hand);
    el.dataset.hand = hand; el.dataset.yoke = pl.yoke; el.dataset.levers = pl.levers; el.dataset.cls = f.cls;
    if (f.play) el.dataset.play = ""; else delete el.dataset.play;
    const z = handZones(f, hand, size);
    for (const b of el.querySelectorAll("[data-box]")) {
      const r = z[b.dataset.box];
      b.style.insetInlineStart = `${r.x}px`; b.style.insetBlockStart = `${r.y}px`; b.style.inlineSize = `${r.w}px`; b.style.blockSize = `${r.h}px`;
    }
    // the knob's way from the pad's middle
    padEl.style.setProperty("--tx", `${z.yoke.w / 2 - 24}px`); padEl.style.setProperty("--ty", `${z.yoke.h / 2 - 24}px`);
    rudEl.style.setProperty("--tx", `${z.rudder.w / 2 - 18}px`);
    tuck();
  }
  // how solid the boxes are over the view (settings.btnAlpha; without it the stylesheet's own 62 %); the yoke's pad stays almost clear, by the same measure
  function solid() {
    const a = S.btnAlpha, p = (x) => `${Math.round(x * 1000) / 10}%`;
    if (!(a > 0 && a <= 1)) return;
    el.style.setProperty("--fc-alpha", p(a));
    el.style.setProperty("--cbg", "color-mix(in srgb,var(--panel) var(--fc-alpha),transparent)");
    padEl.style.background = `color-mix(in srgb,var(--panel) ${p(a * PAD_CLEAR)},transparent)`;
  }
  solid();
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => place()) : null;
  if (ro) ro.observe(root);
  if (opts.rig && opts.rig.onChange) off.push(opts.rig.onChange(() => place()));

  off.push(secondTap(window));

  // ---- drags on the zones: each zone follows its own pointer (two thumbs at once)
  const zoneSize = (z, elz) => (z === "rudder" ? elz.clientWidth : z === "yoke" ? Math.min(elz.clientWidth, elz.clientHeight) : elz.clientHeight);
  for (const zel of [padEl, thrEl, trimEl, rudEl]) {
    const z = zel.dataset.zone;
    let ptr = null, x0 = 0, y0 = 0;
    on(zel, "pointerdown", (e) => {
      if (!enabled || (e.pointerType === "mouse" && e.button > 0) || ptr != null) return;
      e.preventDefault();
      ptr = e.pointerId; x0 = e.clientX; y0 = e.clientY;
      try { zel.setPointerCapture(ptr); } catch {}
      zel.dataset.on = "";
      apply(model.pointer(z, "start", { size: zoneSize(z, zel) }, swNow()));
    });
    on(zel, "pointermove", (e) => { if (e.pointerId === ptr) apply(model.pointer(z, "move", { dx: e.clientX - x0, dy: e.clientY - y0, size: zoneSize(z, zel) }, swNow())); });
    const end = (e) => { if (e.pointerId !== ptr) return; ptr = null; delete zel.dataset.on; apply(model.pointer(z, "end", {}, swNow())); };
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) on(zel, t, end);
  }
  // the sliders' own arrow keys while focused (kept from the global keys): the throttle steps, the trim strip is the wheel's
  // buttons, the rudder strip the rudder keys; the yoke pad takes the global arrows (they are the yoke's)
  const own = (e) => { e.preventDefault(); e.stopPropagation(); };
  on(thrEl, "keydown", (e) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (!d || !enabled) return;
    own(e);
    const sw = swNow(); apply([[CTL.throttle, clamp(num(sw && sw[T.key.throttle]) + d * SLIDER_STEP, T.thr[0], T.thr[1])]]);
  });
  const viaKey = (elz, map, fn) => {
    on(elz, "keydown", (e) => { const k = map[e.key]; if (!k || !enabled) return; own(e); if (!e.repeat) fn(k, true); });
    on(elz, "keyup", (e) => { const k = map[e.key]; if (!k) return; own(e); fn(k, false); });
  };
  viaKey(trimEl, { ArrowUp: "trimDn", ArrowDown: "trimUp" }, (k, d) => apply(model.button(k, d, swNow())));
  viaKey(rudEl, { ArrowLeft: "Comma", ArrowRight: "Period" }, (k, d) => apply(model.key(k, d, {}, swNow()).sets));

  // ---- buttons: taps (flaps, lock, more) and holds (brakes, trim)
  on(el, "click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b || !el.contains(b)) return;
    const a = b.dataset.act;
    if (!enabled) return;
    if (a === "lock") apply(model.lock(!model.locked));
    else if (a === "flapsUp" || a === "flapsDn") apply(model.button(a, true, swNow()));
    else if (a === "more") { if (sheet) closeSheet(); else openSheet(); }
  });
  for (const b of el.querySelectorAll("[data-hold]")) {
    const name = b.dataset.hold;
    let down = false, at = -1e9;
    const press = () => { if (down || !enabled) return; down = true; at = performance.now(); b.dataset.down = ""; apply(model.button(name, true, swNow())); };
    const lift = () => { if (!down) return; down = false; at = performance.now(); delete b.dataset.down; apply(model.button(name, false, swNow())); };
    on(b, "pointerdown", (e) => { if (e.pointerType === "mouse" && e.button > 0) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} press(); });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) on(b, t, lift);
    on(b, "keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); press(); } });
    on(b, "keyup", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); lift(); } });
    on(b, "blur", lift);
    on(b, "click", () => { if (performance.now() - at > 300) { press(); lift(); } });   // a screen reader's activation: a short press
    on(b, "contextmenu", (e) => e.preventDefault());   // a long press is a hold, not the menu
    off.push(lift);
  }

  // ---- the keyboard
  const keyTarget = opts.keyTarget || window;
  const skip = (e) => {
    const t = e.target;
    if (!t || !t.closest) return false;
    // a text field, a select or a range, ui.js's pads and sheets, this sheet and the settings form: their own keys
    return !!t.closest("input, select, textarea, [contenteditable=''], [contenteditable=true], .fl-pad, .fl-sheet, .fl-ctl-sheet, .fl-set");
  };
  on(keyTarget, "keydown", (e) => {
    if (!enabled || !alive || skip(e)) return;
    const r = model.key(e.code, true, { shift: e.shiftKey, ctrl: e.ctrlKey, alt: e.altKey, meta: e.metaKey }, swNow());
    if (!r.handled) return;
    e.preventDefault();
    apply(r.sets);
    if (r.action === "pause" && opts.onPause) opts.onPause();
    if (r.action === "camera" && opts.onCamera) opts.onCamera();
  });
  on(keyTarget, "keyup", (e) => { if (!alive) return; const r = model.key(e.code, false, { shift: e.shiftKey }, swNow()); if (r.handled) apply(r.sets); });
  const letGo = () => apply(model.releaseAll());
  on(window, "blur", letGo);
  on(document, "visibilitychange", () => { if (document.hidden) letGo(); });

  // ---- the mixture and parking brake sheet, in the dock (never over the overlay, ق57)
  let sheet = null;
  function openSheet() {
    if (sheet || !alive) return;
    sheet = document.createElement("div");
    sheet.className = "fl-ctl-sheet fl-ui";
    sheet.setAttribute("dir", "rtl"); sheet.setAttribute("lang", "ar");
    sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", AR.sheetT);
    sheet.innerHTML = `<div class="fl-ctl-sheet-head"><h3 class="fl-ctl-sheet-t">${AR.sheetT}</h3><button type="button" class="fl-x" data-close aria-label="${AR.close}">×</button></div>
<div class="fl-ctl-mixrow"><span class="fl-ctl-k">${AR.mix} <bdi dir="ltr" data-v="mix">0%</bdi></span>
<div class="fl-ctl-mixctl" dir="ltr"><button type="button" class="fl-ctl-btn" data-mix="-1" aria-label="${AR.mixLess}">−</button><span class="fl-ctl-end" dir="rtl" lang="ar">${AR.mixLean}</span><input type="range" class="fl-ctl-range" min="${T.mix[0]}" max="${T.mix[1]}" step="${T.mix[2] || 0.01}" aria-label="${AR.mix}" dir="ltr"><span class="fl-ctl-end" dir="rtl" lang="ar">${AR.mixRich}</span><button type="button" class="fl-ctl-btn" data-mix="1" aria-label="${AR.mixMore}">+</button></div></div>
<button type="button" class="fl-ctl-btn fl-ctl-park" data-park aria-pressed="false">${AR.park}: <span data-v="park"></span></button>`;
    dock.append(sheet);
    const range = sheet.querySelector("input[type=range]");
    range.value = String(num(swNow() && swNow()[T.key.mixture]));
    range.addEventListener("input", () => apply([[CTL.mixture, Number(range.value)]]));
    sheet.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) { closeSheet(); return; }
      const m = e.target.closest("[data-mix]");
      if (m) { const sw = swNow(); apply([[CTL.mixture, clamp(num(sw && sw[T.key.mixture]) + Number(m.dataset.mix) * MIX_STEP, T.mix[0], T.mix[1])]]); return; }
      if (e.target.closest("[data-park]")) apply(model.button("park", true, swNow()));
    });
    sheet.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); closeSheet(); } });
    moreBtn.setAttribute("aria-expanded", "true");
    sig.sheet = "";
    render();
    try { range.focus({ preventScroll: true }); } catch {}
    if (opts.onSheet) try { opts.onSheet(true); } catch {}
  }
  function closeSheet() {
    if (!sheet) return;
    sheet.remove(); sheet = null;
    moreBtn.setAttribute("aria-expanded", "false");
    try { moreBtn.focus({ preventScroll: true }); } catch {}
    if (opts.onSheet) try { opts.onSheet(false); } catch {}
  }

  // ---- what the overlay shows: from sys.sw / sys.out (any input moves it: a cockpit tap, the hook), DOM writes only on change
  const sig = {};
  const put = (k, v, f) => { if (sig[k] !== v) { sig[k] = v; f(v); } };
  function render() {
    const sw = swNow(), out = outNow() || {};
    if (!sw) return;
    const ms = model.state();
    const yk = Array.isArray(sw[T.key.yoke]) ? sw[T.key.yoke] : [0, 0];
    const pd = Array.isArray(sw[T.key.pedals]) ? sw[T.key.pedals] : [0, 0, 0];
    // the knob shows the yoke as the systems hold it (pitch + = pulled = down on the pad, unless inverted)
    const pk = S.invertPitch ? -1 : 1;
    put("pad", `${(num(yk[1]) * 50).toFixed(1)},${(pk * num(yk[0]) * 50).toFixed(1)}`, () => { padKnob.style.setProperty("--x", num(yk[1]).toFixed(3)); padKnob.style.setProperty("--y", (pk * num(yk[0])).toFixed(3)); });
    put("rud", num(pd[0]).toFixed(3), (v) => { rudKnob.style.setProperty("--x", v); rudEl.setAttribute("aria-valuenow", String(Math.round(Number(v) * 100))); });
    const thr = num(sw[T.key.throttle]);
    put("thr", thr.toFixed(3), () => { thrFill.style.setProperty("--v", thr.toFixed(3)); const p = pct(thr); thrEl.setAttribute("aria-valuenow", String(Math.round(thr * 100))); thrEl.setAttribute("aria-valuetext", p); $("[data-v=thr]").textContent = p; });
    const tr = num(sw[T.key.trim]);
    put("trim", tr.toFixed(3), () => { trimMark.style.setProperty("--v", tr.toFixed(3)); trimEl.setAttribute("aria-valuenow", String(Math.round(tr * 100))); });
    const fl = num(sw[T.key.flaps]), fd = Number.isFinite(out.flaps_deg) ? Math.round(out.flaps_deg) : fl;
    put("flaps", `${fl}/${fd}`, () => { $("[data-v=flaps]").textContent = fd === fl ? `${fl}°` : `${fd}° → ${fl}°`; });
    put("lock", String(ms.lock), (v) => lockBtn.setAttribute("aria-pressed", v));
    put("ground", String(ms.onGround), (v) => { if (v === "true") el.dataset.ground = ""; else delete el.dataset.ground; });
    put("brk", `${pd[1] > 0 ? 1 : 0}${pd[2] > 0 ? 1 : 0}`, () => { el.dataset.brakes = `${num(pd[1]) > 0 ? "L" : ""}${num(pd[2]) > 0 ? "R" : ""}`; });
    if (sheet) {
      const mix = num(sw[T.key.mixture]), park = sw[T.key.park] === T.park[1];
      put("sheet", `${mix.toFixed(3)}/${park}`, () => {
        sheet.querySelector("[data-v=mix]").textContent = pct((mix - T.mix[0]) / ((T.mix[1] - T.mix[0]) || 1));
        const r = sheet.querySelector("input[type=range]"); if (document.activeElement !== r) r.value = String(mix);
        const pb = sheet.querySelector("[data-park]"); pb.setAttribute("aria-pressed", String(park));
        sheet.querySelector("[data-v=park]").textContent = park ? AR.parkSet : AR.parkOff;
      });
    }
  }

  // ---- show / hide (settings.overlay), step aside (the drawer), enable (the flight screen)
  // off the screen nothing is held, and the lock is off: in flight the springs take the yoke back, elsewhere (no tick) it goes at once
  const drop = () => { closeSheet(); model.lock(false); apply(enabled ? model.releaseAll() : model.reset()); };
  let shown = true, crowded = false, tucked = false, bare = false;   // bare: the play screen's own button hid them for now (nothing is kept)
  function show(v) {
    shown = !!v;
    body.hidden = !shown || tucked || bare;
    if (!shown) drop();
  }
  function tuck() {
    const v = crowded && !!placed && !!placed.tight;
    if (v === tucked) return;
    tucked = v; body.hidden = !shown || tucked || bare;
    if (tucked) drop();
    if (opts.onTuck) opts.onTuck(tucked);
  }
  place();
  /** the bar's button: shows or hides every control, and the choice is kept (settings.overlay) */
  function setShown(v) { if (!!v !== shown) show(v); if (store && (store.get().overlay !== false) !== shown) store.set({ overlay: shown }); }
  function setSettings(s) {
    S = { ...S, ...s };
    place(); solid();
    apply(model.setSettings(S));
    if (s && "overlay" in s && (s.overlay !== false) !== shown) show(s.overlay !== false);
  }
  show(S.overlay !== false);
  const unsub = store ? store.onChange((s) => setSettings(s)) : null;

  const pads = typeof opts.gamepads === "function" ? opts.gamepads : () => { try { return navigator.getGamepads ? navigator.getGamepads() : []; } catch { return []; } };
  function gamepad() {
    if (S.gamepad === false) return null;
    let list = [];
    try { list = Array.from(pads() || []); } catch { list = []; }
    const gp = list.find((g) => g && g.connected !== false && g.axes && g.axes.length >= 2);
    return gp ? readGamepad(gp, (S.pads || {})[gp.id] || null) : null;
  }

  const api = {
    el, model,
    /** the frame, before the fixed steps: air = { onGround, slip } (loop.env.onGround, loop.ad.slip) */
    tick(dt, air = {}) {
      if (!alive || !enabled) return [];
      place();   // the camera's frame may have changed (the drawer, the bar, a turned phone)
      // the keyboard and a gamepad fly with the touch overlay hidden too
      const { sets, action, acted } = model.tick(dt, { sw: swNow(), onGround: air.onGround !== false, slip: num(air.slip), gp: gamepad(), flightDt: air.flightDt ?? null });
      apply(sets);
      if (acted && opts.onActed) opts.onActed();
      if (action === "pause" && opts.onPause) opts.onPause();
      if (action === "camera" && opts.onCamera) opts.onCamera();
      render();
      return sets;
    },
    enable(v) { enabled = !!v; el.hidden = !enabled; if (!enabled) { closeSheet(); apply(model.reset({ keepLock: true })); } },
    get enabled() { return enabled; },
    setShown, show: setShown,
    get shown() { return shown; },
    setCrowded(v) { crowded = !!v; place(); tuck(); },
    get tucked() { return tucked; },
    /** hidden and shown again by the play screen, for this flight only */
    setBare(v) { bare = !!v; body.hidden = !shown || tucked || bare; if (bare) { drop(); closeSheet(); } },
    /** the flight over the whole screen (on), with the safe-area insets of the screen in px; or the page with its bar. The camera's rig is
     *  told too, where it can be (rig.setPlay): the controls and the picture are one frame */
    setPlay(v, edge = null) {
      const e = edge || {}, n = (x) => Math.max(0, num(x));
      play = v ? { t: n(e.t), r: n(e.r), b: n(e.b), l: n(e.l) } : null;
      if (opts.rig && opts.rig.setPlay) opts.rig.setPlay(!!play, play);
      place();
    },
    get play() { return !!play; },
    /** a new start (and «أعد»): nothing held, nothing locked, the sheet closed */
    reset() { closeSheet(); apply(model.reset()); render(); },
    setSettings,
    openSheet, closeSheet,
    get sheet() { return sheet; },
    /** the overlay's controls' boxes in the root's CSS px: [{ zone, x, y, w, h }] (empty while hidden) */
    zones() {
      const R0 = root.getBoundingClientRect();
      return [...el.querySelectorAll("[data-box]")].filter((x) => x.getClientRects().length).map((x) => { const r = x.getBoundingClientRect(); return { zone: x.dataset.box, x: r.left - R0.left, y: r.top - R0.top, w: r.width, h: r.height }; });
    },
    /** the frame's own boxes of the controls for this hand ({ name: { x, y, w, h } }, flyframe.js), the brakes too while they do not
     *  show; none while the controls are hidden: what else lies on the stage keeps clear of these (place.js) */
    boxes() { place(); return shown && !tucked && !bare && placed ? handZones(placed, placedHand, placedSize) : {}; },
    state: () => model.state(),
    /** the yoke or the pedals held on the cockpit's own sheet (ق191); false for any other control (the page sets it itself) */
    hand(id, v) { const sets = model.hand(id, v, swNow()); if (!sets) return false; apply(sets); return true; },
    destroy() {
      alive = false;
      try { apply(model.releaseAll()); } catch {}
      closeSheet();
      if (unsub) unsub();
      if (ro) ro.disconnect();
      for (const f of off) try { f(); } catch {}
      el.remove();
    },
  };
  render();
  return api;
}
