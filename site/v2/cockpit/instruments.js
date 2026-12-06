// SVG drawing helpers for the Birjis cockpit. Original drawings made for Birjis (not traced from any manual or photo; no logos).
// Every moving part is its own <g> moved with transform attributes (needle, card, tape, ball…).
const NS = "http://www.w3.org/2000/svg";
export function el(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v); if (parent) parent.append(e); return e; }
export const g = (attrs, parent) => el("g", attrs, parent);
export function text(s, x, y, attrs = {}, parent) { const t = el("text", { x, y, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#e8e8ea", "font-size": 14, "font-family": "IBM Plex Mono, monospace", ...attrs }, parent); t.textContent = s; return t; }
const P = (cx, cy, r, deg) => { const a = ((deg - 90) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
export function arc(cx, cy, r, d0, d1, attrs, parent) { const [x0, y0] = P(cx, cy, r, d0), [x1, y1] = P(cx, cy, r, d1); return el("path", { d: `M${x0} ${y0} A${r} ${r} 0 ${d1 - d0 > 180 ? 1 : 0} 1 ${x1} ${y1}`, fill: "none", ...attrs }, parent); }
export function ticks(cx, cy, r0, r1, d0, d1, n, attrs, parent) { for (let i = 0; i <= n; i++) { const d = d0 + ((d1 - d0) * i) / n, [a, b] = P(cx, cy, r0, d), [c, e] = P(cx, cy, r1, d); el("line", { x1: a, y1: b, x2: c, y2: e, stroke: "#e8e8ea", "stroke-width": 1.5, ...attrs }, parent); } }
export function bezelRound(cx, cy, r, parent) { const k = g({}, parent); el("circle", { cx, cy, r: r + 7, fill: "#1b1d21", stroke: "#3a3d44", "stroke-width": 2 }, k); el("circle", { cx, cy, r, fill: "#0c0d0f" }, k); return k; }
export function needle(cx, cy, len, w = 4, color = "#f5f5f5", parent) { const k = g({ class: "mv" }, parent); el("path", { d: `M${cx - w / 2} ${cy + 10} L${cx} ${cy - len} L${cx + w / 2} ${cy + 10} Z`, fill: color }, k); el("circle", { cx, cy, r: 5, fill: "#2b2e33" }, k); return k; }
export const rot = (node, deg, cx, cy) => node.setAttribute("transform", `rotate(${deg} ${cx} ${cy})`);

// ---- airspeed indicator (classic): arcs come from the facts file (white, green, yellow, red line)
export function asiDial(cx, cy, r, arcs, parent) {
  const k = bezelRound(cx, cy, r, parent), A = (v) => -150 + ((Math.min(200, Math.max(40, v)) - 40) / 160) * 300;
  const band = ([a, b], color, rr, w) => arc(cx, cy, rr, A(a), A(b), { stroke: color, "stroke-width": w }, k);
  if (arcs.white) band(arcs.white, "#f2f2f2", r - 14, 5); if (arcs.green) band(arcs.green, "#2fa86a", r - 8, 6); if (arcs.yellow) band(arcs.yellow, "#e6b33a", r - 8, 6);
  if (arcs.red) { const [a, b] = P(cx, cy, r - 2, A(arcs.red)), [c, d] = P(cx, cy, r - 16, A(arcs.red)); el("line", { x1: a, y1: b, x2: c, y2: d, stroke: "#e0453a", "stroke-width": 4 }, k); }
  ticks(cx, cy, r - 2, r - 9, -150, 150, 16, {}, k); for (const v of [40, 80, 120, 160, 200]) { const [x, y] = P(cx, cy, r - 26, A(v)); text(String(v), x, y, { "font-size": 11 }, k); }
  text("KNOTS", cx, cy + r * 0.38, { "font-size": 9, fill: "#a1a1aa" }, k);
  const n = needle(cx, cy, r - 12, 4, "#f5f5f5", k); return { node: k, set: (v) => rot(n, A(v), cx, cy) };
}
// ---- attitude indicator (classic) and the PFD attitude share this
export function attitude(cx, cy, r, parent, { square = false, w = 0, h = 0 } = {}) {
  const k = g({}, parent), id = "clip" + Math.random().toString(36).slice(2, 8);
  const cp = el("clipPath", { id }, el("defs", {}, k)); square ? el("rect", { x: cx - w / 2, y: cy - h / 2, width: w, height: h }, cp) : el("circle", { cx, cy, r }, cp);
  const clip = g({ "clip-path": `url(#${id})` }, k), ball = g({ class: "mv" }, clip), S = square ? Math.max(w, h) * 2 : r * 3;
  el("rect", { x: cx - S, y: cy - S, width: 2 * S, height: S, fill: "#2f78c4" }, ball); el("rect", { x: cx - S, y: cy, width: 2 * S, height: S, fill: "#7a4c22" }, ball); el("line", { x1: cx - S, y1: cy, x2: cx + S, y2: cy, stroke: "#fff", "stroke-width": 2 }, ball);
  const ppd = square ? h / 40 : r / 25;   // pixels per degree of pitch
  for (const p of [-20, -10, -5, 5, 10, 20]) { const y = cy - p * ppd, len = Math.abs(p) % 10 ? 18 : 36; el("line", { x1: cx - len, y1: y, x2: cx + len, y2: y, stroke: "#fff", "stroke-width": 1.5 }, ball); if (!(Math.abs(p) % 10)) { text(String(Math.abs(p)), cx - len - 14, y, { "font-size": 11 }, ball); } }
  // fixed aircraft symbol and roll scale
  const sym = g({}, k); el("path", { d: `M${cx - 60} ${cy} h40 l10 10 l10 -10 h40`, stroke: "#ffcc33", "stroke-width": 5, fill: "none", "stroke-linejoin": "round" }, sym); el("circle", { cx, cy, r: 3, fill: "#ffcc33" }, sym);
  const rr = square ? h / 2 - 12 : r - 6; arc(cx, cy, rr, -60, 60, { stroke: "#fff", "stroke-width": 1.5 }, k); for (const d of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { const [a, b] = P(cx, cy, rr, d), [c, e] = P(cx, cy, rr - (d % 30 ? 7 : 12), d); el("line", { x1: a, y1: b, x2: c, y2: e, stroke: "#fff", "stroke-width": 1.5 }, k); }
  const ptr = g({ class: "mv" }, k); el("path", { d: `M${cx} ${cy - rr + 2} l-8 14 h16 z`, fill: "#fff" }, ptr);
  const slip = el("rect", { x: cx - 8, y: cy - rr + 18, width: 16, height: 5, fill: "#fff", class: "mv" }, ptr);
  return { node: k, set: (pitch, roll, slipK = 0) => { ball.setAttribute("transform", `rotate(${-roll} ${cx} ${cy}) translate(0 ${pitch * ppd})`); ptr.setAttribute("transform", `rotate(${-roll} ${cx} ${cy})`); slip.setAttribute("x", cx - 8 + slipK * 14); } };
}
// ---- altimeter (three pointers)
export function altimeter(cx, cy, r, parent) {
  const k = bezelRound(cx, cy, r, parent); ticks(cx, cy, r - 2, r - 10, 0, 360 - 36, 9, {}, k); ticks(cx, cy, r - 2, r - 6, 0, 360 - 7.2, 49, { "stroke-width": 1 }, k);
  for (let i = 0; i < 10; i++) { const [x, y] = P(cx, cy, r - 22, i * 36); text(String(i), x, y, { "font-size": 14 }, k); }
  el("rect", { x: cx + r * 0.28, y: cy - 8, width: 30, height: 16, fill: "#000", stroke: "#555" }, k); const kw = text("29.92", cx + r * 0.28 + 15, cy, { "font-size": 8 }, k);
  const n3 = needle(cx, cy, r - 6, 1.6, "#ddd", k), n2 = needle(cx, cy, r * 0.5, 7, "#ddd", k), n1 = needle(cx, cy, r - 14, 4, "#fff", k);
  return { node: k, kollsman: kw, set: (ft) => { rot(n1, ((ft % 1000) / 1000) * 360, cx, cy); rot(n2, ((ft % 10000) / 10000) * 360, cx, cy); rot(n3, ((ft % 100000) / 100000) * 360, cx, cy); } };
}
// ---- turn coordinator: the small airplane banks with the turn rate; the standard-rate marks show the standard rate turn
export function turnCoordinator(cx, cy, r, parent) {
  const k = bezelRound(cx, cy, r, parent), M = 20;   // degrees of symbol bank at the standard-rate mark
  for (const d of [90, 270, 90 + M, 270 - M]) { const [a, b] = P(cx, cy, r - 4, d), [c, e] = P(cx, cy, r - 18, d); el("line", { x1: a, y1: b, x2: c, y2: e, stroke: "#fff", "stroke-width": 3 }, k); }   // level and standard-rate marks
  text("L", cx - r * 0.62, cy + r * 0.32, { "font-size": 12 }, k); text("R", cx + r * 0.62, cy + r * 0.32, { "font-size": 12 }, k);
  const plane = g({ class: "mv" }, k); el("path", { d: `M${cx - r * 0.7} ${cy} h${r * 0.55} l${r * 0.15} -8 l${r * 0.15} 8 h${r * 0.55}`, stroke: "#fff", "stroke-width": 4, fill: "none" }, plane); el("circle", { cx, cy, r: 7, fill: "#fff" }, plane);
  el("path", { d: `M${cx - 40} ${cy + r * 0.5} q40 14 80 0`, stroke: "#555", "stroke-width": 16, fill: "none", "stroke-linecap": "round" }, k);
  const ball = el("circle", { cx, cy: cy + r * 0.55, r: 6, fill: "#111", stroke: "#999", class: "mv" }, k);
  return { node: k, set: (rateDegS, std, slip = 0) => { rot(plane, Math.max(-35, Math.min(35, (rateDegS / std) * M)), cx, cy); ball.setAttribute("cx", cx + Math.max(-30, Math.min(30, slip * 30))); } };
}
// ---- heading indicator / compass card
export function headingCard(cx, cy, r, parent, { rose = true } = {}) {
  const k = rose ? bezelRound(cx, cy, r, parent) : g({}, parent), card = g({ class: "mv" }, k);
  for (let d = 0; d < 360; d += 5) { const big = d % 30 === 0, [a, b] = P(cx, cy, r - 2, d), [c, e] = P(cx, cy, r - (big ? 12 : d % 10 ? 5 : 8), d); el("line", { x1: a, y1: b, x2: c, y2: e, stroke: "#eee", "stroke-width": big ? 2 : 1 }, card);
    if (big) { const [x, y] = P(cx, cy, r - 24, d); const t = text({ 0: "N", 90: "E", 180: "S", 270: "W" }[d] || String(d / 10), x, y, { "font-size": 13, transform: `rotate(${d} ${x} ${y})` }, card); } }
  el("path", { d: `M${cx} ${cy - r * 0.45} l-6 30 h12 z M${cx - r * 0.35} ${cy} h${r * 0.7} M${cx - 14} ${cy + r * 0.3} h28`, stroke: "#ffb23e", "stroke-width": 3, fill: "#ffb23e" }, k);
  el("path", { d: `M${cx} ${cy - r + 1} l-6 -9 h12 z`, fill: "#ffb23e" }, k);
  return { node: k, set: (hdg) => rot(card, -hdg, cx, cy) };
}
// ---- vertical speed indicator (classic): -2000..+2000 ft/min
export function vsiDial(cx, cy, r, parent) {
  const k = bezelRound(cx, cy, r, parent), A = (v) => 270 + (Math.max(-2000, Math.min(2000, v)) / 2000) * 170;
  ticks(cx, cy, r - 2, r - 10, 100, 440, 8, {}, k); for (const v of [-2000, -1000, 0, 1000, 2000]) { const [x, y] = P(cx, cy, r - 24, A(v)); text(String(Math.abs(v) / 100), x, y, { "font-size": 12 }, k); }
  text("UP", cx - r * 0.2, cy - r * 0.38, { "font-size": 9, fill: "#a1a1aa" }, k); text("DOWN", cx - r * 0.2, cy + r * 0.38, { "font-size": 9, fill: "#a1a1aa" }, k);
  const n = needle(cx, cy, r - 10, 4, "#fff", k); return { node: k, set: (v) => rot(n, A(v), cx, cy) };
}
// ---- generic round gauge with one needle (tach, ammeter, suction, fuel…)
export function gauge(cx, cy, r, { min, max, d0 = -130, d1 = 130, label, bands = [], marks = [] }, parent) {
  const k = bezelRound(cx, cy, r, parent), A = (v) => d0 + ((Math.max(min, Math.min(max, v)) - min) / (max - min)) * (d1 - d0);
  for (const [a, b, c] of bands) arc(cx, cy, r - 8, A(a), A(b), { stroke: c, "stroke-width": 6 }, k);
  for (const m of marks) { const [a, b] = P(cx, cy, r - 2, A(m.v)), [c, d] = P(cx, cy, r - 16, A(m.v)); el("line", { x1: a, y1: b, x2: c, y2: d, stroke: m.c || "#e0453a", "stroke-width": 3 }, k); }
  ticks(cx, cy, r - 2, r - 8, d0, d1, 10, { "stroke-width": 1 }, k); if (label) text(label, cx, cy + r * 0.45, { "font-size": Math.max(8, r / 6), fill: "#c8c8cc" }, k);
  const n = needle(cx, cy, r - 8, 3, "#fff", k); return { node: k, set: (v) => rot(n, A(v), cx, cy) };
}
export function knob(cx, cy, r, parent, { color = "#2b2e33", ring = "#5a5f68" } = {}) { const k = g({}, parent); el("circle", { cx, cy, r, fill: color, stroke: ring, "stroke-width": 2 }, k); el("circle", { cx, cy, r: r * 0.55, fill: "#1a1c20", stroke: ring }, k); return k; }
export function key(x, y, w, h, label, parent, { fill = "#202328", color = "#e8e8ea", size = 10 } = {}) { const k = g({}, parent); el("rect", { x, y, width: w, height: h, rx: 4, fill, stroke: "#3d4148" }, k); if (label) text(label, x + w / 2, y + h / 2 + 1, { "font-size": size, fill: color }, k); return k; }
export function rocker(x, y, w, h, label, parent, { red = false } = {}) { const k = g({ class: "sw" }, parent); el("rect", { x, y, width: w, height: h, rx: 5, fill: red ? "#8a1f1a" : "#202328", stroke: "#4a4e55" }, k); el("rect", { x: x + 3, y: y + 3, width: w - 6, height: h / 2 - 3, rx: 3, fill: red ? "#b8322c" : "#3a3e45", class: "flip" }, k); if (label) text(label, x + w / 2, y + h + 12, { "font-size": 9, fill: "#c8c8cc" }, k); return k; }
