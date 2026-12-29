// The game's own map (docs/cockpit-restore-contract.md §5): a small moving map of the training world (data/world.json, all of it invented:
// «خريطة اللعبة، ليست للملاحة»), north up, the aircraft in its middle. Not the cockpit's display: that one is mfd_av.js. Looks: play.css.
//
//   createMapView({ root, world, P, onClose }) → { el, open(), close(), toggle(), isOpen, place(room), update(state), resize(w, h), zoom(±1), destroy() }
//     root      the stage (positioned, the whole frame); world = data/world.json; P = sim/params.js (the circuit's width: sys.teleport_downwind)
//     onClose() the card was closed from inside it (its button, Escape), so that the page's own button follows; not called for close()
//   place({ edge: { t, r, b, l }, aim, keep, soft })   where it may lie; a key left out keeps its value. aim = px from the left where the runway's
//               far end stands (playhud.js aimX): the card ends before it. keep = boxes it never covers (the yoke's pad, the throttle, the
//               displays, the read-outs of the outside views: playhud.js boxes().read), soft = boxes it leaves free where that gives it room (over the pad: «ثبّت», «الخليط»)
//   update({ x_m, z_m, hdg_deg, trk_deg, route, pattern })   call it every frame: it draws about five times a second, and only when something moved
//     route     the way in order: [x, z] | { pos, ident, active } | { fix } | { apt } | "XNAJM" (an avionics leg, a mission's own route); null = none
//     pattern   the circuit of the runway in use: { apt, rwy } or its corners [[x, z] × 4]; null = none
//
// PURE PART (Node: tests/sim/map_view.test.mjs): mapBox (where the card lies), project (metres → px), zoomed, scaleBar, patternRect,
// routePoints, runwayShape, planePoints, mapPlan (everything drawn, as a list, the labels already clear of each other). World frame: x east,
// z south, metres; headings clockwise from north. The numbers here are the drawing's own; the world's are read.

import { esc } from "./ui.js";
import { BTN, EDGE, GAP } from "./playhud.js";

const NM = 1852, D2R = Math.PI / 180;
export const NOTICE = "خريطة اللعبة، ليست للملاحة";
// UI constants (px, ms, parts)
export const ACROSS_NM = [1, 2, 4, 8, 16, 32, 64, 96];   // what the card's width shows, step by step
export const ACROSS_0 = 2;                                // the first opening: the airport and its circuit
export const DRAW_MS = 200, DPR_MAX = 2;
const SHORT = 480, NARROW = 700, WIDE = [240, 0.22, 340], AIM = 0.26, CLEAR = 12, MIN_W = 130, MIN_H = 140;
const FIX_NM = 40;   // farther out than this only the route's own points show: the rest would lie on the airports' names
const BARS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50];

/** Where the card lies on a stage of w × h px: under the left corner's buttons, ending before the runway; on a phone in the left third at most.
 *  Where a control it may not cover stands so high there that little is left over it (the throttle, for a left-handed student), beside that */
export function mapBox({ w, h, edge = null, aim = null, keep = [], soft = [] }) {
  const e = { t: 0, r: 0, b: 0, l: 0, ...(edge || {}) }, y = e.t + EDGE + BTN + GAP, small = h < SHORT || w < NARROW, foot = h - e.b - EDGE;
  const from = (x) => {
    const beside = keep.filter((r) => r && r.x >= x + MIN_W + GAP && r.y < y + MIN_H && r.y + r.h > y).map((r) => r.x - GAP);   // what stands to its right
    const right = Math.min(...beside, (aim == null ? AIM * w : aim) - CLEAR, small ? w / 3 : x + Math.min(WIDE[2], Math.max(WIDE[0], WIDE[1] * w)));
    const cw = Math.floor(Math.max(MIN_W, right - x));
    const over = (list) => list.filter((r) => r && r.x < x + cw && r.x + r.w > x && r.y > y).sort((p, q) => p.y - q.y)[0] || null, low = (r) => Math.min(foot, r ? r.y - GAP : foot);
    let top = over([...keep, ...soft]); if (low(top) - y < MIN_H) top = over(keep);
    return { x, y, w: cw, h: Math.round(Math.max(BTN, Math.min(low(top) - y, cw * (small ? 1.05 : 1)))), small, top };
  };
  const { top, ...a } = from(e.l + EDGE); if (a.h >= Math.min(MIN_H, a.w) || !top) return a;
  const { top: _, ...b } = from(top.x + top.w + GAP);
  return b.h * b.w > a.h * a.w && b.x + b.w <= (small ? w / 3 : w / 2) ? b : a;
}

/** Metres of the world → px of the card, the point (cx, cz) in the middle, `across` nautical miles over its width */
export function project({ w, h, cx, cz, across }) {
  const k = w / (across * NM);
  return { k, at: (x, z) => [w / 2 + (x - cx) * k, h / 2 + (z - cz) * k] };
}
export const zoomed = (i, d) => Math.min(ACROSS_NM.length - 1, Math.max(0, i - d));   // + = nearer
/** The longest round distance that fits in `max` px at k px per metre */
export function scaleBar(k, max) {
  const nm = [...BARS].reverse().find((n) => n * NM * k <= max) || BARS[0];
  return { nm, px: nm * NM * k, label: `${nm} NM` };
}

const end = (world, apt, rwy) => { const a = (world.airports || []).find((x) => x.ident === apt); for (const r of (a && a.runways) || []) for (const e of r.ends || []) if (e.id === String(rwy)) return { a, r, e }; return null; };
/** The circuit's corners in the order they are flown: before the threshold, past the far end, then the downwind leg. As wide as the game's own
 *  downwind start (P sys.teleport_downwind), and as long again before and past the runway: the base turn at 45° from the threshold */
export function patternRect(world, P, { apt, rwy } = {}) {
  const R = end(world, apt, rwy); if (!R) return null;
  const off = P.v("sys.teleport_downwind")[0], d = [Math.sin(R.e.hdg * D2R), -Math.cos(R.e.hdg * D2R)];
  const s = (R.e.traffic || "L") === "L" ? [d[1], -d[0]] : [-d[1], d[0]];   // left of the way flown (x east, z south), as sim/hook.js has it
  const far = [R.r.a, R.r.b].reduce((p, q) => (Math.hypot(q[0] - R.e.thr[0], q[1] - R.e.thr[1]) > Math.hypot(p[0] - R.e.thr[0], p[1] - R.e.thr[1]) ? q : p));
  const A = [R.e.thr[0] - d[0] * off, R.e.thr[1] - d[1] * off], B = [far[0] + d[0] * off, far[1] + d[1] * off];
  return [A, B, [B[0] + s[0] * off, B[1] + s[1] * off], [A[0] + s[0] * off, A[1] + s[1] * off]];
}
/** The route's points with their places; one the world does not know is left out */
export function routePoints(route, world) {
  const find = (id) => { for (const l of [world.airports, world.navaids, world.intersections, world.user_waypoints]) { const q = (l || []).find((x) => x.ident === id); if (q) return q.pos; } return null; };
  return (route || []).map((q) => {
    const xy = Array.isArray(q) ? q : null, id = typeof q === "string" ? q : xy ? null : q && (q.ident || q.fix || q.apt) || null;
    const pos = xy || (q && Array.isArray(q.pos) ? q.pos : find(id));
    return pos && Number.isFinite(pos[0]) && Number.isFinite(pos[1]) ? { ident: id, x: pos[0], z: pos[1], active: !!(q && q.active) } : null;
  }).filter(Boolean);
}
/** A runway to scale, but never thinner than 2 px nor shorter than 12 (a far airport is still a runway's line in its own direction) */
export function runwayShape(r, at, k) {
  const [x1, y1] = at(...r.a), [x2, y2] = at(...r.b), l = Math.hypot(x2 - x1, y2 - y1) || 1, f = Math.max(1, 12 / l), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return { x1: mx + (x1 - mx) * f, y1: my + (y1 - my) * f, x2: mx + (x2 - mx) * f, y2: my + (y2 - my) * f, w: Math.max(2, r.width_m * k), l: l * f };
}
/** The aircraft: a triangle that points along its heading, with a notch behind (x right, y down) */
export function planePoints(x, y, hdg, s = 9) {
  const a = hdg * D2R, c = Math.cos(a), n = Math.sin(a);
  return [[0, -s], [0.72 * s, 0.8 * s], [0, 0.42 * s], [-0.72 * s, 0.8 * s]].map(([u, v]) => [x + u * c - v * n, y + u * n + v * c]);
}

const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const about = (s, px, mono) => s.length * px * (mono ? 0.6 : 0.5);   // a text's width without a canvas
/** Everything the map draws, in drawing order: [{ k: "hill" | "leg" | "pat" | "rwy" | "apt" | "nav" | "fix" | "text" | "track" | "plane" | "bar" | "north", … }].
 *  taken = boxes with no label under them (the zoom buttons); measure(text, px, mono) → px */
export function mapPlan({ world, P, w, h, across = ACROSS_NM[ACROSS_0], ac = null, route = null, pattern = null, lang = "ar", taken = [], measure = about }) {
  const home = (world.airports && world.airports[0] && world.airports[0].pos) || [0, 0], here = !!ac && Number.isFinite(ac.x_m) && Number.isFinite(ac.z_m);
  const { k, at } = project({ w, h, cx: here ? ac.x_m : home[0], cz: here ? ac.z_m : home[1], across });
  const near = (x, y, r = 0) => x > -r && x < w + r && y > -r && y < h + r, name = (o) => (lang === "en" ? o.name_en : o.name_ar) || "";
  const out = [], full = taken.map((b) => ({ ...b }));
  // a label beside its thing: right, left, over, under; the first place that is free and whole; none = no label
  const tag = (x, y, hx, hy, lines, must = false) => {
    const L = lines.filter((l) => l.s), lw = Math.max(...L.map((l) => measure(l.s, l.px, l.mono))), lh = L.reduce((a, l) => a + l.px * 1.3, 0), g = 5;
    const spots = [[x + hx + g, y - lh / 2], [x - hx - g - lw, y - lh / 2], [x - lw / 2, y - hy - g - lh], [x - lw / 2, y + hy + g]].map(([bx, by]) => ({ x: bx, y: by, w: lw, h: lh }));
    const b = spots.find((q) => q.x >= 2 && q.y >= 2 && q.x + q.w <= w - 2 && q.y + q.h <= h - 2 && !full.some((f) => hits(f, q)));
    if (!b) return must && L.length > 1 ? tag(x, y, hx, hy, L.slice(0, 1)) : false;
    full.push(b);
    let y0 = b.y; const mid = b.x + lw / 2;
    for (const l of L) { out.push({ k: "text", x: mid, y: y0 + l.px * 0.65, ...l }); y0 += l.px * 1.3; }
    return true;
  };

  const hills = ((world.terrain && world.terrain.hills) || []).map((q) => { const [x, y] = at(q.x, q.z); return { q, x, y, r: q.r_m * k }; }).filter((o) => near(o.x, o.y, o.r));
  for (const o of hills) for (const f of [1, 0.62, 0.3]) out.push({ k: "hill", x: o.x, y: o.y, r: o.r * f });
  const pat = Array.isArray(pattern) ? pattern : pattern ? patternRect(world, P, pattern) : null;
  if (pat && pat.length > 2) out.push({ k: "pat", pts: pat.map((p) => at(p[0], p[1])) });
  const pts = routePoints(route, world).map((q) => { const [x, y] = at(q.x, q.z); return { ...q, x, y }; });
  for (let i = 1; i < pts.length; i++) out.push({ k: "leg", pts: [[pts[i - 1].x, pts[i - 1].y], [pts[i].x, pts[i].y]], active: pts[i].active });

  // the aircraft's own place, the scale and north keep free of labels
  const bar = scaleBar(k, w * 0.3), foot = h - 10;
  full.push({ x: 4, y: h - 28, w: Math.max(bar.px, measure(bar.label, 11, true)) + 8, h: 26 }, { x: 2, y: 2, w: 22, h: 32 });
  if (here) full.push({ x: w / 2 - 12, y: h / 2 - 12, w: 24, h: 24 });
  const words = [], onRoute = new Set(pts.map((q) => q.ident).filter(Boolean));
  for (const a of world.airports || []) {
    const [x, y] = at(...a.pos); if (!near(x, y, 60)) continue;
    let hx = 6, hy = 6, long = 0;
    for (const r of a.runways || []) {
      const s = runwayShape(r, at, k); out.push({ k: "rwy", id: r.id, ...s });
      hx = Math.max(hx, Math.abs(s.x2 - s.x1) / 2); hy = Math.max(hy, Math.abs(s.y2 - s.y1) / 2); long = Math.max(long, s.l);
      if (s.l >= 40) for (const [e, q, f] of [[r.ends && r.ends[0], [s.x1, s.y1], [s.x2, s.y2]], [r.ends && r.ends[1], [s.x2, s.y2], [s.x1, s.y1]]]) {
        if (!e) continue; const ux = (q[0] - f[0]) / s.l, uy = (q[1] - f[1]) / s.l, tx = q[0] + ux * 11, ty = q[1] + uy * 11;
        if (near(tx, ty, -6)) { out.push({ k: "text", x: tx, y: ty, s: e.id, px: 11, mono: true, tone: "ink" }); full.push({ x: tx - 8, y: ty - 7, w: 16, h: 14 }); }
      }
      full.push({ x: Math.min(s.x1, s.x2) - 2, y: Math.min(s.y1, s.y2) - 2, w: Math.abs(s.x2 - s.x1) + 4, h: Math.abs(s.y2 - s.y1) + 4 });
    }
    if (long < 26) out.push({ k: "apt", x, y, id: a.ident });
    words.push([onRoute.has(a.ident) ? 0 : 1, () => tag(x, y, hx, hy, [{ s: a.ident, px: 12, mono: true, bold: true, tone: "ink" }, { s: name(a), px: 11, tone: "soft" }], true)]);
  }
  for (const n of world.navaids || []) {
    if (n.type === "ILS") continue;   // it stands on its runway, and it is a needle, not a place to fly to
    const [x, y] = at(...n.pos); if (!near(x, y)) continue;
    out.push({ k: "nav", x, y, id: n.ident, dme: !!n.dme }); full.push({ x: x - 7, y: y - 7, w: 14, h: 14 });
    words.push([onRoute.has(n.ident) ? 0 : 2, () => tag(x, y, 7, 7, [{ s: n.ident, px: 12, mono: true, bold: true, tone: "nav" }])]);
  }
  for (const f of [...(world.intersections || []), ...(world.user_waypoints || [])]) {
    const [x, y] = at(...f.pos); if (!near(x, y) || (across > FIX_NM && !onRoute.has(f.ident))) continue;
    out.push({ k: "fix", x, y, id: f.ident }); full.push({ x: x - 5, y: y - 5, w: 10, h: 10 });
    words.push([onRoute.has(f.ident) ? 0 : 3, () => tag(x, y, 5, 5, [{ s: f.ident, px: 11, mono: true, tone: "soft" }])]);
  }
  for (const o of hills) if (o.r > 20) words.push([4, () => tag(o.x, o.y, 0, 0, [{ s: name(o.q), px: 11, tone: "hill" }])]);
  words.sort((a, b) => a[0] - b[0]).forEach(([, put]) => put());

  out.push({ k: "north", x: 13, y: 18 }, { k: "bar", x: 8, y: foot, px: bar.px, label: bar.label, nm: bar.nm });
  if (here) {
    const hd = ac.hdg_deg || 0, t = (Number.isFinite(ac.trk_deg) ? ac.trk_deg : hd) * D2R, x = w / 2, y = h / 2;
    out.push({ k: "track", pts: [[x + Math.sin(t) * 12, y - Math.cos(t) * 12], [x + Math.sin(t) * 34, y - Math.cos(t) * 34]] }, { k: "plane", pts: planePoints(x, y, hd) });
  }
  return out;
}

// ---- the painter: one 2D context, the page's colours
function paint(ctx, ops, C) {
  const path = (pts, shut) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (shut) ctx.closePath(); };
  const line = (pts, col, w, dash = [], shut = false) => { path(pts, shut); ctx.setLineDash(dash); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); ctx.setLineDash([]); };
  ctx.lineJoin = ctx.lineCap = "round"; ctx.textBaseline = "middle"; ctx.textAlign = "center";
  for (const o of ops) {
    if (o.k === "hill") { ctx.globalAlpha = 0.09; ctx.fillStyle = C.warn; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    else if (o.k === "pat") {
      ctx.globalAlpha = 0.8; line(o.pts, C.ink, 1.5, [5, 5], true);
      const [, , c, d] = o.pts, l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1, u = [(d[0] - c[0]) / l, (d[1] - c[1]) / l], m = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];   // the way round, on the downwind leg
      if (l > 40) line([[m[0] - u[0] * 4 - u[1] * 4, m[1] - u[1] * 4 + u[0] * 4], m, [m[0] - u[0] * 4 + u[1] * 4, m[1] - u[1] * 4 - u[0] * 4]], C.ink, 1.5);
      ctx.globalAlpha = 1;
    } else if (o.k === "leg") line(o.pts, C.sys, o.active ? 3.5 : 2);
    else if (o.k === "rwy") { ctx.lineCap = "butt"; line([[o.x1, o.y1], [o.x2, o.y2]], C.ink, o.w); ctx.lineCap = "round"; }
    else if (o.k === "apt") { ctx.beginPath(); ctx.arc(o.x, o.y, 9, 0, 7); ctx.lineWidth = 1.5; ctx.strokeStyle = C.soft; ctx.stroke(); }
    else if (o.k === "nav") {
      line(Array.from({ length: 6 }, (_, i) => [o.x + 6.5 * Math.cos((i * Math.PI) / 3), o.y + 6.5 * Math.sin((i * Math.PI) / 3)]), C.info, 1.6, [], true);
      ctx.fillStyle = C.info; ctx.beginPath(); ctx.arc(o.x, o.y, 1.6, 0, 7); ctx.fill();
    } else if (o.k === "fix") line([[o.x, o.y - 4.5], [o.x + 4.5, o.y + 3.5], [o.x - 4.5, o.y + 3.5]], C.soft, 1.4, [], true);
    else if (o.k === "text") {
      ctx.font = `${o.bold ? 600 : 400} ${o.px}px ${o.mono ? C.mono : C.font}`; ctx.direction = /[\u0620-\u06d3]/.test(o.s) ? "rtl" : "ltr";
      ctx.lineWidth = 3; ctx.strokeStyle = C.panel; ctx.strokeText(o.s, o.x, o.y);
      ctx.fillStyle = { ink: C.ink, soft: C.soft, nav: C.info, hill: C.warn }[o.tone] || C.ink; ctx.fillText(o.s, o.x, o.y);
    } else if (o.k === "track") line(o.pts, C.accent, 2);
    else if (o.k === "plane") { path(o.pts, true); ctx.lineWidth = 3; ctx.strokeStyle = C.panel; ctx.stroke(); ctx.fillStyle = C.accent; ctx.fill(); }
    else if (o.k === "north") {
      line([[o.x, o.y + 1], [o.x, o.y - 10]], C.soft, 1.5); line([[o.x - 3, o.y - 7], [o.x, o.y - 11], [o.x + 3, o.y - 7]], C.soft, 1.5);
      ctx.font = `600 11px ${C.mono}`; ctx.direction = "ltr"; ctx.fillStyle = C.soft; ctx.fillText("N", o.x, o.y + 9);
    } else if (o.k === "bar") {
      line([[o.x, o.y - 4], [o.x, o.y], [o.x + o.px, o.y], [o.x + o.px, o.y - 4]], C.panel, 4); line([[o.x, o.y - 4], [o.x, o.y], [o.x + o.px, o.y], [o.x + o.px, o.y - 4]], C.ink, 1.5);
      ctx.font = `400 11px ${C.mono}`; ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.lineWidth = 3; ctx.strokeStyle = C.panel; ctx.strokeText(o.label, o.x, o.y - 12); ctx.fillStyle = C.ink; ctx.fillText(o.label, o.x, o.y - 12); ctx.textAlign = "center";
    }
  }
}

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
export const mapHTML = `<div class="fl-map-head"><h2>الخريطة</h2><button type="button" data-map-close aria-label="إغلاق الخريطة" title="إغلاق الخريطة (M)">${svg("M6 6l12 12M18 6L6 18")}</button></div>
<div class="fl-map-view" dir="ltr"><canvas role="img" aria-label="${esc(NOTICE)}"></canvas><div class="fl-map-zoom"><button type="button" data-zoom="1" aria-label="تقريب الخريطة" title="تقريب الخريطة">${svg("M12 5v14M5 12h14")}</button><button type="button" data-zoom="-1" aria-label="إبعاد الخريطة" title="إبعاد الخريطة">${svg("M5 12h14")}</button></div></div>
<p class="fl-map-note">${NOTICE}</p>`;

export function createMapView({ root, world, P, onClose = () => {} } = {}) {
  const doc = root.ownerDocument, win = doc.defaultView, el = doc.createElement("section");
  el.className = "fl-map"; el.hidden = true;
  for (const [k, v] of [["dir", "rtl"], ["lang", "ar"], ["aria-label", "الخريطة"]]) el.setAttribute(k, v);
  el.innerHTML = mapHTML; root.append(el);
  const cv = el.querySelector("canvas"), view = el.querySelector(".fl-map-view"), ctx = cv.getContext("2d"), zooms = [...el.querySelectorAll("[data-zoom]")];
  const room = { edge: null, aim: null, keep: [], soft: [] }, st = { ac: null, route: null, pattern: null };
  let isOpen = false, dead = false, step = ACROSS_0, size = null, box = null, dim = [0, 0], C = null, theme = null, sig = "", last = -1e9;
  const now = () => win.performance.now();

  const measure = (s, px, mono) => { ctx.font = `600 ${px}px ${mono ? C.mono : C.font}`; return ctx.measureText(s).width; };
  function colours() {
    const s = win.getComputedStyle(el), v = (n) => s.getPropertyValue(n).trim();
    C = { ink: v("--ink"), soft: v("--muted"), panel: v("--panel"), accent: v("--accent"), info: v("--info"), sys: v("--sys"), warn: v("--warn"), font: v("--font") || "sans-serif", mono: v("--mono") || "monospace" };
  }
  function lay() {
    if (!isOpen || dead) return;
    const [w, h] = size || [root.clientWidth, root.clientHeight]; if (!w || !h) return;
    const b = mapBox({ w, h, ...room }), was = box; box = b;
    if (was && was.x === b.x && was.y === b.y && was.w === b.w && was.h === b.h) return;
    el.style.left = `${b.x}px`; el.style.top = `${b.y}px`; el.style.width = `${b.w}px`; el.style.height = `${b.h}px`; el.toggleAttribute("data-small", b.small);
    // the canvas in device px, its own size read once per placing
    const cw = view.clientWidth, ch = view.clientHeight, r = Math.min(DPR_MAX, win.devicePixelRatio || 1);
    dim = [cw, ch]; cv.width = Math.round(cw * r); cv.height = Math.round(ch * r); ctx.setTransform(r, 0, 0, r, 0, 0); sig = "";
  }
  function draw(force = false) {
    if (!isOpen || dead || !dim[0]) return;
    last = now();
    const t = doc.documentElement.dataset.theme || ""; if (!C || t !== theme) { theme = t; colours(); sig = ""; }
    const [w, h] = dim, k = w / (ACROSS_NM[step] * NM), a = st.ac, q = (x) => Math.round(x * k * 2), lang = el.getAttribute("lang") === "en" ? "en" : "ar";
    const s = JSON.stringify([step, lang, a && [q(a.x_m), q(a.z_m), Math.round(a.hdg_deg || 0), Math.round(a.trk_deg ?? -1)], st.route, st.pattern]);
    if (s === sig && !force) return; sig = s;
    ctx.clearRect(0, 0, w, h);
    paint(ctx, mapPlan({ world, P, w, h, across: ACROSS_NM[step], ac: a, route: st.route, pattern: st.pattern, lang, measure, taken: [box.small ? { x: w - 38, y: 0, w: 38, h: 2 * BTN - 6 } : { x: w - 6 - BTN, y: 0, w: BTN + 6, h: 2 * BTN + 14 }] }), C);
  }
  function open() {
    if (dead || isOpen) return;
    isOpen = true; el.hidden = false; box = null; C = null; lay(); draw(true);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => draw(true));   // the first opening may come before the page's font
  }
  function close(inside = false) { if (!isOpen) return; isOpen = false; el.hidden = true; if (inside === true) onClose(); }
  function zoom(d) { step = zoomed(step, d); for (const b of zooms) b.disabled = zoomed(step, Number(b.dataset.zoom)) === step; draw(true); }

  el.addEventListener("pointerdown", (e) => e.stopPropagation());   // a tap on the map is not a look round the scene
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    const z = e.target.closest("[data-zoom]"); if (z) zoom(Number(z.dataset.zoom)); else if (e.target.closest("[data-map-close]")) close(true);
  });
  el.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); } });
  zoom(0);

  return {
    el, open, zoom, close: () => close(), toggle() { if (isOpen) close(); else open(); return isOpen; },
    get isOpen() { return isOpen; },
    get box() { return isOpen && box ? { x: box.x, y: box.y, w: box.w, h: box.h } : null; },
    get across_nm() { return ACROSS_NM[step]; },
    place(o = {}) { for (const k in room) if (k in o) room[k] = o[k] || (k === "keep" || k === "soft" ? [] : null); lay(); draw(); },
    update(o = {}) {
      if ("x_m" in o) st.ac = { x_m: o.x_m, z_m: o.z_m, hdg_deg: o.hdg_deg, trk_deg: o.trk_deg };
      if ("route" in o) st.route = o.route; if ("pattern" in o) st.pattern = o.pattern;
      if (isOpen && now() - last >= DRAW_MS) draw();
    },
    resize(w, h) { size = w > 0 && h > 0 ? [w, h] : null; lay(); draw(); },
    destroy() { if (dead) return; dead = true; isOpen = false; el.remove(); },
  };
}
