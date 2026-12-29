// Where a control's card goes while the drawer is closed (docs/cockpit-unify-contract.md §5): over the half of the scene away from
// the control, never over it. Pure (Node: tests/sim/place.test.mjs).
//
//   floatBox({ w, h, rect }) → { x, y, w, h, at }     the card's room on a stage of w × h CSS px, from its top left corner (physical:
//        the stage is never mirrored); rect = the control as the camera shows it { x, y, w, h }, null = none (a list, a sheet of the
//        flight controls). at = "top" | "bottom": the edge of the room the card holds on to (it is as tall as its words, at most h)
//   In «طيران» the words over the scene and the mixture's sheet have a room of their own, from the frame of the flight view (flyframe.js:
//   f = rig.fly, boxes = controls.boxes()), so that the runway, the displays and the brakes stay free:
//   stripRoom(f, boxes) → { x, y, w, h }   the panel between the windshield's edge and the displays, between the controls beside it
//   standOf(f, onGlare) → { x, y, w, h }   where the compass and the indicator beside it stand in that strip (glaretop.js, as this frame shows them)
//   besideStand(s, box) → { x, w }   the part of the strip beside them for the words: the wider one, or all of it where even that is too narrow to read in
//   heldWords(w, b) → { a, b } | null   the margins that keep a card of the words beside them in a held view (b = their box on a stage w wide)
//   sheetRoom(f, boxes) → { x, y, w, h, at, room }   the mixture's sheet: in that strip on the side of «الخليط», or where the strip is
//        too low for it over the levers beside the displays. room = the sheet's shape (flight.css [data-room]): "row" (its words beside the slider), "col"
//        (over it), "stack" (the slider on a line of its own); "lean" = no words at the slider's ends, "snug" = the bare height
//   footSpot({ w, h, bw, bh, rects }) → dx   «ارجع إلى المقعد» (bw × bh) at the foot of the stage: how far from its middle, so that it covers
//        the least of the controls the view was opened for (rects = where the camera shows them)
//   latinParts(text) → parts      Arabic text with Latin names and numbers in it, as the toasts take it: strings and { ltr }

import { project } from "./flyframe.js";

const GAP = 8;        // UI: from the stage's edges and from the control
const CARD_W = 340, CARD_W_UP = 440;   // UI: the widest card beside a control (a wide stage), above or below it (an upright one)
const MIN_W = 220, MIN_H = 132;        // UI: a room smaller than this shows too little of a card: the next one is tried

export function floatBox({ w, h, rect = null }) {
  const land = w > h, r = rect || { x: land ? 0 : w / 2, y: h, w: 0, h: 0 };
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  const cw = Math.min(CARD_W, w / 2 - 1.5 * GAP), full = Math.min(CARD_W_UP, w - 2 * GAP);
  // the four rooms round the control: beside it over the stage's whole height, above and below it over the stage's width
  const room = {
    right: () => { const x0 = Math.max(r.x + r.w + GAP, 0), bw = Math.min(cw, w - GAP - x0); return { x: w - GAP - bw, y: GAP, w: bw, h: h - 2 * GAP, at: "top" }; },
    left: () => { const bw = Math.min(cw, r.x - 2 * GAP); return { x: GAP, y: GAP, w: bw, h: h - 2 * GAP, at: "top" }; },
    below: () => { const y0 = Math.max(r.y + r.h + GAP, h / 2); return { x: (w - full) / 2, y: y0, w: full, h: h - GAP - y0, at: "bottom" }; },
    above: () => ({ x: (w - full) / 2, y: GAP, w: full, h: Math.min(r.y - 2 * GAP, h / 2 - GAP), at: "top" }),
  };
  const sides = cx < w / 2 ? ["right", "left"] : ["left", "right"], ends = cy < h / 2 ? ["below", "above"] : ["above", "below"];
  const order = land ? [...sides, ...ends] : [...ends, ...sides];
  const all = order.map((k) => ({ side: k, ...room[k]() }));
  const ok = all.find((b) => b.w >= MIN_W && b.h >= MIN_H);
  if (ok) return ok;
  // a control that fills the stage (a display zoomed in): the half away from its middle, over its edge
  return land ? { side: sides[0], x: sides[0] === "right" ? w - GAP - cw : GAP, y: GAP, w: cw, h: h - 2 * GAP, at: "top" }
    : { side: ends[0], x: (w - full) / 2, y: ends[0] === "below" ? h * 0.55 : GAP, w: full, h: h * 0.45 - GAP, at: ends[0] === "below" ? "bottom" : "top" };
}

export function stripRoom(f, boxes = {}) {
  const y = f.glare, foot = Math.min(f.pfd.y, f.mfd.x < f.w ? f.mfd.y : Infinity);
  let a = 0, b = f.w;
  for (const z of Object.values(boxes)) if (z.y < foot && z.y + z.h > y) { if (z.x + z.w / 2 < f.w / 2) a = Math.max(a, z.x + z.w); else b = Math.min(b, z.x); }
  return { x: a, y, w: b - a, h: foot - y };
}
export function standOf(f, onGlare) {
  const pts = Object.values(onGlare).flatMap((q) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => project(f, f.w, f.h, [q.x + (i & 1 ? 0.5 : -0.5) * q.w, q.y + (i & 2 ? 0.5 * q.h : -0.5 * q.h - q.low), q.z - (i & 4 ? q.d : 0)]))).filter(Boolean);
  const X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]), x = Math.min(...X), y = Math.min(...Y);
  return pts.length ? { x, y, w: Math.max(...X) - x, h: Math.max(...Y) - y } : null;
}
const WORDS_W = 300;   // UI: the words over the scene need this much to be read without being cut into many lines
export function besideStand(s, b, need = WORDS_W) {
  if (!b || b.x >= s.x + s.w || b.x + b.w <= s.x) return { x: s.x, w: s.w };
  const left = b.x - s.x, right = s.x + s.w - b.x - b.w;
  return Math.max(left, right) < need ? { x: s.x, w: s.w } : left >= right ? { x: s.x, w: left } : { x: b.x + b.w, w: right };
}
// the card in the middle of the stage's top (flight.css .fl-mstack) moves aside as little as clears them; null where it is clear of
// them already, or where neither side of them holds it whole (an upright phone: there it stands above them)
const WORDS_MAX = 460;   // UI: the widest the words get (flight.css .fl-mstack max-inline-size)
export function heldWords(w, b) {
  const W = WORDS_MAX + 2 * GAP, x0 = (w - W) / 2;
  if (!b || b.x >= x0 + W || b.x + b.w <= x0) return null;
  const q = besideStand({ x: 0, w }, b, W);
  if (q.w === w) return null;
  const x = q.x ? q.x : q.w - W;
  return { a: x + GAP, b: w - x - W + GAP };
}
const SHEET_H = { row: 94, col: 116, stack: 164 }, EASY = 28;   // UI: the sheet's bare height in each shape, and what its usual spaces add
const KEEP = ["yoke", "rudder", "brakeL", "brakes", "brakeR"];   // what the sheet never covers: at the moment the parking brake is let go the feet are on the brakes
export function sheetRoom(f, boxes = {}) {
  const s = stripRoom(f, boxes), right = !boxes.more || boxes.more.x + boxes.more.w / 2 > f.w / 2;
  const shape = (w) => (w >= 320 ? "row" : w >= 196 ? "col" : "stack");
  const fit = (r, dx) => {   // r = a room, dx = the space kept at its sides
    const w = Math.min(CARD_W, r.w - 2 * dx), k = shape(w), m = Math.max(0, Math.min(GAP, (r.h - SHEET_H[k]) / 2)), h = r.h - 2 * m;
    return { x: right ? r.x + r.w - dx - w : r.x + dx, y: r.y + m, w, h, at: "top", room: k + (w < 250 ? " lean" : "") + (h < SHEET_H[k] + EASY ? " snug" : ""), ok: w >= 130 && h >= SHEET_H[k] };
  };
  const strip = fit(s, 6);
  if (strip.ok) return strip;
  // beside the displays, down to what must stay free there
  const beside = [[0, f.pfd.x], [f.mfd.x < f.w ? f.mfd.x + f.mfd.w : f.w, f.w]].map(([x0, x1]) => {
    const under = KEEP.map((k) => boxes[k]).filter((z) => z && z.x < x1 - 6 && z.x + z.w > x0 + 6), y1 = Math.min(f.h, ...under.map((z) => z.y));
    return { x: x0 + 2, y: f.glare, w: x1 - x0 - 4, h: Math.max(0, y1 - f.glare) };
  });
  const best = beside[0].w * beside[0].h >= beside[1].w * beside[1].h ? beside[0] : beside[1], easy = fit(best, 6);
  return easy.ok ? easy : fit(best, 1);   // a few px short of a shape: it takes the space kept at its sides
}

export function footSpot({ w, h, bw, bh, rects = [] }) {
  const d = Math.max(0, (w - bw) / 2 - GAP), y = h - GAP - bh;
  const covers = (dx) => { const x = (w - bw) / 2 + dx; let a = 0; for (const r of rects) { const s = r.w * r.h; if (s > 0) a += (Math.max(0, Math.min(x + bw, r.x + r.w) - Math.max(x, r.x)) * Math.max(0, Math.min(y + bh, r.y + r.h) - Math.max(y, r.y))) / s; } return a; };
  let best = 0, least = covers(0);
  for (const dx of [d / 2, -d / 2, d, -d]) { const c = covers(dx); if (c < least - 0.02) { best = dx; least = c; } }   // the middle, unless another place covers clearly less
  return best;
}

export function latinParts(text) {
  return String(text ?? "").split(/([A-Za-z0-9](?:[A-Za-z0-9 .,/&+:%-]*[A-Za-z0-9%])?)/).map((t, i) => (i % 2 ? { ltr: t } : t)).filter((p) => p !== "");
}
