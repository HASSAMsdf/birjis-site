// Where a control's card goes while the drawer is closed (docs/cockpit-unify-contract.md §5): over the half of the scene away from
// the control, never over it. Pure (Node: tests/sim/place.test.mjs).
//
//   floatBox({ w, h, rect }) → { x, y, w, h, at }     the card's room on a stage of w × h CSS px, from its top left corner (physical:
//        the stage is never mirrored); rect = the control as the camera shows it { x, y, w, h }, null = none (a list, a sheet of the
//        flight controls). at = "top" | "bottom": the edge of the room the card holds on to (it is as tall as its words, at most h)
//   latinParts(text) → parts      Arabic text with Latin names and numbers in it, as the toasts take it: strings and { ltr }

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

export function latinParts(text) {
  return String(text ?? "").split(/([A-Za-z0-9](?:[A-Za-z0-9 .,/&+:%-]*[A-Za-z0-9%])?)/).map((t, i) => (i % 2 ? { ltr: t } : t)).filter((p) => p !== "");
}
