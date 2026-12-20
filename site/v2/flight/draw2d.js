// Cessna 172S live cockpit: the canvas-2D drawing kit shared by the screens (displays.js: the PFD and the small
// instruments; the MFD pages of step B4 import the same pieces). Original drawings in a G1000-like style made for Birjis:
// no logo, no picture of a real unit, no code from any simulator. Numbers here are pixels, colours and blink rates (UI
// constants); canvas text is Latin only (instrument digits and letters), Arabic lives in the HTML over the scene.
//
//   C, FAM                    the colours and the font family of the screens
//   makeCanvas(w, h, make?)   a canvas (DOM, else OffscreenCanvas, else make(w, h): tests pass a recording fake)
//   text, box, seg, poly, ... the primitives (see each)
//   SOFT                      the softkey strip of a 1024×768 screen: { y, h, n, w } (12 keys under the screen)
//   drawSoftkeys(ctx, keys, now)   the 12 labels of av.out.pfd.softkeys / av.out.mfd.softkeys ({ label, on, enabled }):
//                             blank = nothing, on = inverted, disabled = grey, and the ALERTS key (its label WARNING,
//                             CAUTION or ADVISORY while an alert of that level is not acknowledged) blinking
//   blink(now, period?)       true in the lit half of a blink (deterministic in now)

export const FAM = 'Arial, "Liberation Sans", Helvetica, sans-serif';
export const D2R = Math.PI / 180, TAU = Math.PI * 2;
export const C = {
  white: "#ffffff", grey: "#c3c7cd", dim: "#5d636c", line: "#3b4048", black: "#000000",
  cyan: "#25d7ff", green: "#3ce35a", magenta: "#ff4dff", amber: "#ffc21a", red: "#ff3434", yellow: "#ffd21f",
  orange: "#ff8a1c", tape: "rgba(30,34,42,0.66)", eis: "#0c0f13", map: "#0b1317", runway: "#a9aeb5",
  taxi: "#5d636b", ramp: "#3a4047", sky0: "#1a4ba3", sky1: "#3b84e3", gnd0: "#8b5b2c", gnd1: "#553618",
  win: "rgba(8,10,13,0.94)", winEdge: "#8a9099", sel: "#25d7ff",
};
export const SOFT = Object.freeze({ y: 736, h: 32, n: 12, w: 1024 / 12 });
export const BLINK_MS = 500;   // UI: half period of every blinking item (ALERTS key, AFCS modes, cursor)

// ---------------------------------------------------------------------------------------------------- small helpers
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const num = (v, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
export const isNum = (v) => typeof v === "number" && Number.isFinite(v);
export const wrap = (d) => ((d % 360) + 360) % 360;
export const sdiff = (a, b) => { const d = wrap(a - b); return d > 180 ? d - 360 : d; };
export const hdg3 = (d) => { const r = Math.round(wrap(d)) % 360; return String(r === 0 ? 360 : r).padStart(3, "0"); };
export const blink = (now, period = BLINK_MS) => Math.floor(num(now) / period) % 2 === 0;

export function makeCanvas(w, h, make) {
  if (typeof make === "function") return make(w, h);
  if (typeof document !== "undefined" && typeof document.createElement === "function") {
    const c = document.createElement("canvas"); c.width = w; c.height = h; return c;
  }
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  throw new Error("draw2d: no canvas in this environment (pass a canvas factory)");
}
export function setFont(ctx, px, weight) { const f = `${weight} ${px}px ${FAM}`; if (ctx.__font !== f) { ctx.font = f; ctx.__font = f; } }
export function restore(ctx) { ctx.restore(); ctx.__font = ""; }   // restore() also brings back the font: forget the cache
export function text(ctx, s, x, y, px, color, align = "left", weight = 700, maxW = 0) {
  setFont(ctx, px, weight); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  if (maxW > 0) ctx.fillText(s, x, y, maxW); else ctx.fillText(s, x, y);
}
export function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); if (r > 0 && typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
export function box(ctx, x, y, w, h, fill, stroke, lw = 1.5, r = 0) {
  rrect(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
export function seg(ctx, x1, y1, x2, y2, color, w) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); }
export function poly(ctx, pts, fill, stroke, lw = 1.5) {
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke(); }
}
export function polar(cx, cy, r, deg) { const a = (deg - 90) * D2R; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }   // deg clockwise from up
export function radial(ctx, cx, cy, r0, r1, deg, color, w) { const [a, b] = polar(cx, cy, r0, deg), [c, d] = polar(cx, cy, r1, deg); seg(ctx, a, b, c, d, color, w); }
export function arcStroke(ctx, cx, cy, r, d0, d1, color, w) {
  if (!(d1 > d0)) return;
  ctx.beginPath(); ctx.arc(cx, cy, r, (d0 - 90) * D2R, (d1 - 90) * D2R); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
}
export function needle(ctx, cx, cy, deg, len, w, tail, color) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(deg * D2R);
  poly(ctx, [-w / 2, tail, w / 2, tail, w * 0.3, -len + w, 0, -len, -w * 0.3, -len + w], color, "#000", 1);
  restore(ctx);
}
export function dblArrow(ctx, cx, y, color = C.white) {
  ctx.beginPath(); ctx.moveTo(cx - 11, y); ctx.lineTo(cx + 11, y);
  ctx.moveTo(cx - 6, y - 4); ctx.lineTo(cx - 11, y); ctx.lineTo(cx - 6, y + 4);
  ctx.moveTo(cx + 6, y - 4); ctx.lineTo(cx + 11, y); ctx.lineTo(cx + 6, y + 4);
  ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
}
// the small white airplane (HSI centre, maps): nose up, unit ≈ 60 px tall at s = 1
export function planeShape(ctx, x, y, deg, s, fill = C.white) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(deg * D2R); ctx.scale(s, s);
  poly(ctx, [0, -30, 4, -24, 4, -8, 30, 2, 30, 8, 4, 4, 4, 18, 12, 24, 12, 29, 0, 27, -12, 29, -12, 24, -4, 18, -4, 4, -30, 8, -30, 2, -4, -8, -4, -24], fill, "#000", 1.5 / s);
  restore(ctx);
}
// a red X over a value whose data is invalid (the G1000's way of showing it)
export function redX(ctx, x, y, w, h) { seg(ctx, x, y, x + w, y + h, C.red, 3); seg(ctx, x, y + h, x + w, y, C.red, 3); }
// a window of the screen: dark fill, thin grey edge, its title on a darker band (Latin)
export function panel(ctx, x, y, w, h, title, titleColor = C.white) {
  box(ctx, x, y, w, h, C.win, C.winEdge, 1.5, 3);
  if (title) {
    ctx.fillStyle = "#1d2229"; ctx.fillRect(x + 1.5, y + 1.5, w - 3, 22);
    text(ctx, title, x + w / 2, y + 13, 15, titleColor, "center", 700, w - 10);
  }
}
// one field of a window: the FMS cursor on it = cyan box with the text inverted (black on cyan)
export function field(ctx, s, x, y, px, color, align, cursor, maxW = 0) {
  if (!cursor) { text(ctx, s, x, y, px, color, align, 700, maxW); return; }
  setFont(ctx, px, 700);
  const w = Math.min(maxW > 0 ? maxW : 1e9, ctx.measureText ? ctx.measureText(String(s)).width : String(s).length * px * 0.6) + 8;
  const x0 = align === "right" ? x - w + 4 : align === "center" ? x - w / 2 : x - 4;
  box(ctx, x0, y - px / 2 - 3, w, px + 6, C.sel, null, 0, 2);
  text(ctx, s, x, y, px, C.black, align, 700, maxW);
}

// ---------------------------------------------------------------------------------------------------- softkeys
// The ALERTS key (key 12) reads WARNING / CAUTION / ADVISORY while an alert of that level waits for its acknowledgement
// (sim/avionics.js alertsView). It blinks in the colour of the level: lit = filled with the colour, the label black
// (white on red); dark = the label in the colour. The colours and the blinking are ours (decision ق39).
const ALERT_KEY = { WARNING: [C.red, C.white], CAUTION: [C.yellow, C.black], ADVISORY: [C.white, C.black] };
export function softkeyStyle(k, now) {
  const label = k && typeof k.label === "string" ? k.label : "";
  if (!label) return null;
  const a = ALERT_KEY[label];
  if (a) return blink(now) ? { label, bg: a[0], fg: a[1], blink: true } : { label, bg: null, fg: a[0], blink: true };
  if (k.on) return { label, bg: C.grey, fg: C.black, blink: false };
  return { label, bg: null, fg: k.enabled === false ? C.dim : C.white, blink: false };
}
export function paintSoftStatic(ctx) {
  ctx.fillStyle = C.black; ctx.fillRect(0, SOFT.y, 1024, 768 - SOFT.y);
  ctx.fillStyle = C.line; ctx.fillRect(0, SOFT.y, 1024, 2);
  for (let i = 1; i < SOFT.n; i++) ctx.fillRect(Math.round(i * SOFT.w), SOFT.y + 6, 1.5, 768 - SOFT.y - 10);   // where the 12 keys are
}
export function drawSoftkeys(ctx, keys, now) {
  if (!Array.isArray(keys)) return;
  for (let i = 0; i < SOFT.n; i++) {
    const s = softkeyStyle(keys[i], now);
    if (!s) continue;
    const x = i * SOFT.w, cx = x + SOFT.w / 2, cy = SOFT.y + SOFT.h / 2 + 1;
    if (s.bg) box(ctx, x + 4, SOFT.y + 5, SOFT.w - 8, SOFT.h - 8, s.bg, null, 0, 2);
    text(ctx, s.label, cx, cy, 15, s.fg, "center", 700, SOFT.w - 12);
  }
}
// true when a softkey row has something blinking (the drawing then depends on the blink phase)
export const softkeysBlink = (keys) => Array.isArray(keys) && keys.some((k) => k && ALERT_KEY[k.label]);
