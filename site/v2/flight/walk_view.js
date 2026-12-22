// The walk-around's screen arithmetic and drawings (Phase 6, M7; decision ق166): pure, no DOM, no three.js, no JSON import, no
// clock, no randomness (tests/sim/walkaround.test.mjs). site/v2/flight/walkaround.js puts what these return on the page.
//
//   project(view, vp, p) → { x, y, front }   a world point p on the screen of view = { eye, quat, fov } (extcam's view: the
//        camera at eye with three.js's quaternion [x, y, z, w], looking along its −z, fov the vertical field of view in degrees)
//        and vp = { w, h } CSS px; front = in front of the eye
//   spread(list, { min, w, h, pad, avoid, iters }) → [{ id, x, y, ax, ay, moved }]   markers at their anchors (ax, ay), pushed
//        apart until no two centres are closer than min px, kept inside [pad, w − pad] × [pad, h − pad] and out of the avoid
//        boxes ([{ x, y, w, h }]: the card, the bar); moved = more than LEADER_PX from the anchor (draw a leader line)
//   samplerSVG({ water }) → SVG text   a fuel sample in its cup, with a bubble of water at the bottom when water
//   dipstickSVG({ qt, min, max }) → SVG text   the dipstick wet to qt, ticks every quart to max, the MIN and MAX marks (Latin)

export const MIN_PX = 48;        // UI: marker centres at least this far apart (a 44 px marker and a gap)
export const LEADER_PX = 6;      // UI: a marker moved further than this from its anchor gets a leader line
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// v rotated by the inverse of the unit quaternion q = [x, y, z, w]
function unrotate(q, v) {
  const x = -q[0], y = -q[1], z = -q[2], w = q[3];
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}

export function project(view, vp, p) {
  if (!view || !Array.isArray(view.eye) || !Array.isArray(view.quat) || !isNum(view.fov)) throw new Error("walk_view: project(view = { eye, quat, fov }, vp, p)");
  const w = Math.max(1, vp.w), h = Math.max(1, vp.h);
  const c = unrotate(view.quat, [p[0] - view.eye[0], p[1] - view.eye[1], p[2] - view.eye[2]]);
  const front = c[2] < -1e-3;
  const f = 1 / Math.tan((view.fov * Math.PI) / 360), d = front ? -c[2] : 1e-3;
  const nx = (c[0] * f) / (w / h) / d, ny = (c[1] * f) / d;
  return { x: ((nx + 1) / 2) * w, y: ((1 - ny) / 2) * h, front };
}

function outOf(m, b, r) {
  // push the centre m out of box b grown by r, along the shortest way out
  const x0 = b.x - r, x1 = b.x + b.w + r, y0 = b.y - r, y1 = b.y + b.h + r;
  if (m.x <= x0 || m.x >= x1 || m.y <= y0 || m.y >= y1) return;
  const d = [[m.x - x0, -1, 0], [x1 - m.x, 1, 0], [m.y - y0, 0, -1], [y1 - m.y, 0, 1]].sort((a, b2) => a[0] - b2[0])[0];
  m.x += d[1] * d[0]; m.y += d[2] * d[0];
}

export function spread(list, o = {}) {
  const min = isNum(o.min) ? o.min : MIN_PX, W = isNum(o.w) ? o.w : 1e9, H = isNum(o.h) ? o.h : 1e9, pad = isNum(o.pad) ? o.pad : min / 2;
  const avoid = Array.isArray(o.avoid) ? o.avoid.filter((b) => b && isNum(b.x) && isNum(b.y) && isNum(b.w) && isNum(b.h)) : [];
  const iters = isNum(o.iters) ? o.iters : 80;
  const keep = (m) => { for (const b of avoid) outOf(m, b, min / 2); m.x = clamp(m.x, pad, Math.max(pad, W - pad)); m.y = clamp(m.y, pad, Math.max(pad, H - pad)); };
  const ms = list.map((a) => ({ id: a.id, ax: a.x, ay: a.y, x: a.x, y: a.y }));
  ms.forEach(keep);
  for (let it = 0; it < iters; it++) {
    let moved = false;
    for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
      const a = ms[i], b = ms[j];
      let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= min - 1e-6) continue;
      if (d < 1e-6) { const ang = (j * 2.399963) % (2 * Math.PI); dx = Math.cos(ang); dy = Math.sin(ang); d = 1; }   // coincident: the golden angle
      const push = (min - Math.min(d, min)) / 2 + 0.01, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      moved = true;
    }
    ms.forEach(keep);
    if (!moved) break;
  }
  return ms.map((m) => ({ ...m, moved: Math.hypot(m.x - m.ax, m.y - m.ay) > LEADER_PX }));
}

// ---- the card's drawings (original, plain shapes; the numbers are the caller's, Latin, left to right: direction="ltr" too, an SVG
// takes no notice of dir and in the card's RTL its labels were anchored at their right end, over the stick and past the edge)
const fmt = (v) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(v);
export function samplerSVG({ water = false } = {}) {
  // a clear cup: the fuel to two thirds, a drop of water sitting at the bottom when there is water (it is heavier than fuel)
  const drop = water ? '<ellipse cx="40" cy="83" rx="17" ry="7" fill="#d8eef7" stroke="#6b8fa3" stroke-width="1.5"/><ellipse cx="34" cy="81" rx="4" ry="1.6" fill="#ffffff" opacity="0.8"/>' : "";
  return `<svg class="fl-walk-svg" viewBox="0 0 80 100" width="80" height="100" role="img" aria-hidden="true" dir="ltr" direction="ltr"><path d="M14 18 L66 18 L60 92 L20 92 Z" fill="#f4f6f8" stroke="#5c6b77" stroke-width="2"/><path d="M17 40 L63 40 L60 90 L20 90 Z" fill="#9ec9e6" opacity="0.85"/>${drop}<path d="M12 18 L68 18" stroke="#5c6b77" stroke-width="3" stroke-linecap="round"/></svg>`;
}
export function dipstickSVG({ qt, min, max } = {}) {
  if (![qt, min, max].every(isNum) || max <= 0) throw new Error("walk_view: dipstickSVG({ qt, min, max }) takes numbers");
  const top = 10, bot = 110, y = (q) => bot - (clamp(q, 0, max) / max) * (bot - top);
  let ticks = "";
  for (let q = 1; q <= max; q++) ticks += `<path d="M34 ${y(q).toFixed(1)} H${q === min || q === max ? 50 : 44}" stroke="#3b4650" stroke-width="${q === min || q === max ? 2 : 1}"/>`;
  const label = (q, t) => `<text x="54" y="${(y(q) + 4).toFixed(1)}" font-size="11" font-family="IBM Plex Mono, monospace" fill="#2a333b">${t} ${fmt(q)}</text>`;
  return `<svg class="fl-walk-svg" viewBox="0 0 120 120" width="120" height="120" role="img" aria-hidden="true" dir="ltr" direction="ltr"><rect x="30" y="${top - 4}" width="6" height="${bot - top + 8}" rx="2" fill="#c9cfd4" stroke="#5c6b77"/><rect x="30" y="${y(qt).toFixed(1)}" width="6" height="${(bot + 4 - y(qt)).toFixed(1)}" fill="#a8741a"/>${ticks}${label(max, "MAX")}${label(min, "MIN")}<text x="4" y="${(y(qt) + 4).toFixed(1)}" font-size="11" font-family="IBM Plex Mono, monospace" fill="#a8741a">${fmt(qt)}</text></svg>`;
}
