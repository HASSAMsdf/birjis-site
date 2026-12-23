// Small drawing helpers for the motion scenes (tools/SPEC.md). Everything is a pure function of its arguments: no clock, no random.
export const PI2 = Math.PI * 2, D2R = Math.PI / 180;
export const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
// how far p is through the stretch a..b of the run, eased (0 before a, 1 after b)
export const seg = (p, a, b) => ease((p - a) / (b - a));
export const segLin = (p, a, b) => cl((p - a) / (b - a), 0, 1);

const rgb = (c) => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c).trim());
  if (m) { const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]; return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); }
  const q = String(c).match(/[\d.]+/g); return q && q.length >= 3 ? q.slice(0, 3).map(Number) : [136, 136, 136]; };
export const alpha = (c, a) => `rgba(${rgb(c).join(",")},${a})`;
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`; };

const FA = '"IBM Plex Sans Arabic","Segoe UI",Tahoma,sans-serif', FM = '"IBM Plex Mono",ui-monospace,Consolas,monospace';
const AR = /[\u0600-\u06FF]/;
// a label. o: s size (11 at least), c colour, w weight, a align (canvas x: left | center | right), mono, bg a ground behind it, mw most width
// (the text shrinks to it, never under 11 px), dry true only measures. Latin inside an Arabic label keeps its own direction. Returns the box [x, y, w, h].
export function label(g, t, x, y, o = {}) {
  t = String(t); const ar = AR.test(t), a = o.a || "center"; let s = Math.max(11, o.s || 13);
  const font = (z) => `${o.w || 500} ${z}px ${o.mono ? FM : FA}`;
  g.save(); g.font = font(s); g.direction = ar ? "rtl" : "ltr"; g.textAlign = a; g.textBaseline = "middle";
  const shown = ar ? t.replace(/[A-Za-z0-9][A-Za-z0-9 .,:/%°+\-–−]*/g, (m) => { const e = m.replace(/\s+$/, ""); return "\u2066" + e + "\u2069" + m.slice(e.length); }) : t;
  let w = g.measureText(shown).width; if (o.mw && w > o.mw) { s = Math.max(11, s * o.mw / w); g.font = font(s); w = g.measureText(shown).width; }
  const h = s * 1.5, x0 = a === "center" ? x - w / 2 : a === "right" ? x - w : x;
  if (o.dry) { g.restore(); return [x0 - 5, y - h / 2, w + 10, h]; }   // only its box
  if (o.bg) { g.fillStyle = o.bg; rr(g, x0 - 5, y - h / 2, w + 10, h, 5); g.fill(); }
  g.fillStyle = o.c || "#888"; g.fillText(shown, x, y + s * 0.04); g.restore();
  return [x0 - 5, y - h / 2, w + 10, h];
}
export function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export function line(g, pts, c, w = 2, o = {}) { if (pts.length < 2) return; g.save(); g.strokeStyle = c; g.lineWidth = w; g.lineCap = o.cap || "round"; g.lineJoin = "round"; if (o.dash) { g.setLineDash(o.dash); g.lineDashOffset = o.off || 0; }
  g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); if (o.close) g.closePath(); g.stroke(); g.restore(); }
export function arrow(g, x1, y1, x2, y2, c, w = 2.5, hd = 9) { const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return; hd = Math.min(hd, L * 0.6);
  g.save(); g.strokeStyle = c; g.fillStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * hd * 0.7, y2 - Math.sin(a) * hd * 0.7); g.stroke();
  g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - hd * Math.cos(a - 0.42), y2 - hd * Math.sin(a - 0.42)); g.lineTo(x2 - hd * Math.cos(a + 0.42), y2 - hd * Math.sin(a + 0.42)); g.closePath(); g.fill(); g.restore(); }
// a path of points as lengths: at(u) gives the point and heading at the share u (0..1) of its length, part(u0, u1) the points between
export function path(pts) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const T = L[L.length - 1] || 1;
  const at = (u) => { const d = cl(u, 0, 1) * T; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const k = (d - L[i - 1]) / ((L[i] - L[i - 1]) || 1), a = pts[i - 1], b = pts[i]; return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  const part = (u0, u1) => { if (u1 <= u0) return []; const s = at(u0), e = at(u1), out = [[s.x, s.y]]; for (let i = 1; i < pts.length - 1; i++) if (L[i] > u0 * T && L[i] < u1 * T) out.push(pts[i]); out.push([e.x, e.y]); return out; };
  return { len: T, at, part, u: (i) => L[i] / T };
}
// labels that must not cover one another: place(box) says whether this [x, y, w, h] is free, and keeps it
export function boxes(W, H) { const used = []; return (b, keep = true) => { const hit = b[0] < 0 || b[1] < 0 || b[0] + b[2] > W || b[1] + b[3] > H || used.some((q) => b[0] < q[0] + q[2] && q[0] < b[0] + b[2] && b[1] < q[1] + q[3] && q[1] < b[1] + b[3]); if (!hit && keep) used.push(b); return !hit; }; }
// a soft curve through the points (Catmull-Rom), n points to a stretch
export function curve(pts, n = 8) { const out = [], P = (i) => pts[cl(i, 0, pts.length - 1)]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } out.push(pts[pts.length - 1]); return out; }
// a high-wing aeroplane seen from above, nose along the heading a (canvas angle), s: half the span in px
export function plane(g, x, y, a, s, c, edge) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.beginPath();
  for (const [i, q] of [[0.78, 0], [0.7, 0.1], [0.3, 0.13], [0.27, 1], [0, 1], [-0.06, 0.13], [-0.72, 0.05], [-0.74, 0.36], [-0.94, 0.36], [-0.94, 0], [-0.94, -0.36], [-0.74, -0.36], [-0.72, -0.05], [-0.06, -0.13], [0, -1], [0.27, -1], [0.3, -0.13], [0.7, -0.1]].entries()) i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]);
  g.closePath(); g.fillStyle = c; g.fill(); if (edge) { g.lineWidth = 1.5 / s; g.strokeStyle = edge; g.stroke(); } g.restore(); }
