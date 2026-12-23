// P030: a tour of the primary flight display while it moves: the attitude, the speed tape, the altitude tape with the vertical speed,
// the heading and course, and at the end a display that has lost its source. Our own simple drawing in the colours of the real one; time runs fast.
import { cl, seg, lerp, D2R, PI2, alpha, label, line, rr } from "../kit.js";
const bump = (p, a, b, c, d) => seg(p, a, b) * (1 - seg(p, c, d));
// the flight of the demonstration, worked out once so that the heading follows the bank and the height follows the climb
const N = 600, F = { ias: [], alt: [], hdg: [], bank: [], pitch: [], vs: [], trend: [] };
{ let h = 0, a = 0; const bk = (p) => -18 * bump(p, 0.17, 0.2, 0.24, 0.28) + 16 * bump(p, 0.69, 0.72, 0.8, 0.84), vs = (p) => bump(p, 0.5, 0.54, 0.6, 0.65), ias = (p) => lerp(88, 108, seg(p, 0.34, 0.47)) - 14 * seg(p, 0.5, 0.6) + 8 * seg(p, 0.65, 0.72);
  const H = [], A = []; for (let i = 0; i <= N; i++) { H.push(h); A.push(a); h += bk(i / N); a += vs(i / N); } const hEnd = H[Math.round(N * 0.85)], aEnd = A[Math.round(N * 0.67)];
  for (let i = 0; i <= N; i++) { const p = i / N, h1 = H[Math.round(N * 0.3)]; F.bank.push(bk(p)); F.vs.push(vs(p) * 700); F.alt.push(2500 + 500 * A[i] / aEnd); F.hdg.push(p < 0.3 ? 360 + 30 * (H[i] / -h1) : 330 + 60 * (H[i] - h1) / (hEnd - h1)); F.ias.push(ias(p)); F.trend.push((ias(Math.min(1, p + 0.012)) - ias(p)) * 7); F.pitch.push(2 + 6 * bump(p, 0.12, 0.15, 0.17, 0.2) + 5.5 * vs(p)); } }
const V = (k, p) => { const x = cl(p, 0, 1) * N, i = Math.min(N - 1, Math.floor(x)); return lerp(F[k][i], F[k][i + 1], x - i); };
const SKY = "#2F6FB5", GND = "#7A5230", MAG = "#E05CE0", CYAN = "#4FD8E8", WHT = "#F4F6F8", BLK = "#0B0C0E", GRN = "#3FBF5F", YEL = "#F2D13C", RED = "#E8483C";
export default {
  id: "pfd_tour", kind: "cockpit", dur: 26,
  labels: { "الموقف": "Attitude", "السرعة": "Airspeed", "الارتفاع": "Altitude", "الاتجاه": "Heading", "سهم الاتجاه": "Trend vector", "المختار": "Selected" },
  facts: ["speed.arc_white", "speed.arc_green", "speed.arc_yellow", "speed.redline"],
  draw(g, W, H, p, C, env) {
    const z = Math.min(W / 358, H / 340), s = Math.min(W, H * 1.5), x0 = (W - s) / 2, hz = H * 0.36, cx = x0 + s / 2, tw = s * 0.17, th = H * 0.56, ty = H * 0.08, fs = cl(13 * z, 11, 19), pit = V("pitch", p), bank = V("bank", p), ppd = H * 0.013;
    const mono = (t, x, y, o = {}) => label(g, t, x, y, { s: fs, c: WHT, mono: true, w: 600, ...o });
    g.save(); g.beginPath(); g.rect(x0, 0, s, H); g.clip();
    // the attitude across the whole display
    g.save(); g.translate(cx, hz); g.rotate(-bank * D2R); g.translate(0, pit * ppd); g.fillStyle = SKY; g.fillRect(-s * 1.5, -H * 2, s * 3, H * 2); g.fillStyle = GND; g.fillRect(-s * 1.5, 0, s * 3, H * 2); line(g, [[-s * 1.5, 0], [s * 1.5, 0]], WHT, 2);
    for (let d = -20; d <= 20; d += 5) if (d && pit - d < 9 && d - pit < 13) { const w = d % 10 ? s * 0.045 : s * 0.09; line(g, [[-w, -d * ppd], [w, -d * ppd]], WHT, 1.6); if (d % 10 === 0) for (const k of [-1, 1]) label(g, String(Math.abs(d)), k * (w + 13 * z), -d * ppd, { s: Math.max(11, fs - 2), c: WHT, mono: true }); }
    g.restore();
    // the bank scale, its pointer and the slip mark under it
    const R = H * 0.27; g.save(); g.translate(cx, hz); g.beginPath(); g.arc(0, 0, R, (-90 - 60) * D2R, (-90 + 60) * D2R); g.strokeStyle = WHT; g.lineWidth = 1.6; g.stroke(); for (const a of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) { const q = (a - 90) * D2R, l = a % 30 ? 5 : 9; line(g, [[Math.cos(q) * R, Math.sin(q) * R], [Math.cos(q) * (R + l * z), Math.sin(q) * (R + l * z)]], WHT, 1.6); }
    g.fillStyle = WHT; g.beginPath(); g.moveTo(0, -R); g.lineTo(-6 * z, -R - 10 * z); g.lineTo(6 * z, -R - 10 * z); g.fill(); g.rotate(-bank * D2R); g.beginPath(); g.moveTo(0, -R + 1); g.lineTo(-7 * z, -R + 11 * z); g.lineTo(7 * z, -R + 11 * z); g.fill(); g.fillRect(-7 * z + 9 * z * bump(p, 0.17, 0.185, 0.2, 0.225), -R + 13 * z, 14 * z, 3.5 * z); g.restore();
    // the aircraft symbol: it never moves
    g.fillStyle = YEL; g.strokeStyle = BLK; g.lineWidth = 1; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(cx, hz); g.lineTo(cx + k * s * 0.12, hz + 15 * z); g.lineTo(cx + k * s * 0.055, hz + 15 * z); g.closePath(); g.fill(); g.stroke(); g.fillRect(cx + k * s * 0.17 - s * 0.022, hz - 2.5 * z, s * 0.044, 5 * z); }
    // a tape: value under a fixed box, marks that move behind it
    const cyT = ty + th / 2, tape = (x, v, step, per, lab, marks) => { g.save(); g.beginPath(); g.rect(x, ty, tw, th); g.clip(); g.fillStyle = "rgba(12,14,18,.62)"; g.fillRect(x, ty, tw, th); const Y = (q) => cyT - (q - v) * per; marks(Y); const L = lab.left; for (let q = Math.ceil((v - th / 2 / per) / step) * step; q <= v + th / 2 / per; q += step) { if (q < 0) continue; const y = Y(q); line(g, L ? [[x + tw - 12 * z, y], [x + tw - 5 * z, y]] : [[x + 2, y], [x + 9 * z, y]], WHT, 1.5); if (Math.round(q / lab.every) * lab.every === q) label(g, String(q), L ? x + tw - 15 * z : x + 12 * z, y, { s: Math.max(11, fs - 1.5), c: WHT, mono: true, a: L ? "right" : "left" }); } g.restore(); };
    const num = (k) => String(env.fact(k)).match(/\d+(\.\d+)?/g) || [], ias = V("ias", p), alt = V("alt", p), kx = x0 + s * 0.03, ax = x0 + s * 0.745, pk = th / 58, pa = th / 520;
    const lost = p >= 0.88;
    tape(kx, ias, 10, pk, { left: true, every: 20 }, (Y) => { const band = (k, c, w, dx = 0) => { const n = num(k); if (n.length > 1) { g.fillStyle = c; g.fillRect(kx + tw - 4 * z - dx, Y(+n[1]), w, Y(+n[0]) - Y(+n[1])); } }; band("speed.arc_green", GRN, 4 * z); band("speed.arc_yellow", YEL, 4 * z); band("speed.arc_white", WHT, 2.4 * z, 3 * z); const r = num("speed.redline"); if (r.length) { g.fillStyle = RED; g.fillRect(kx + tw - 6 * z, Y(+r[0]) - 3, 6 * z, 5); } });
    const tr = V("trend", p) * 0.5; if (Math.abs(tr) > 0.6) line(g, [[kx + tw + 2.5 * z, cyT], [kx + tw + 2.5 * z, cyT - tr * pk]], MAG, 4 * z, { cap: "butt" });
    tape(ax, alt, 100, pa, { every: 200 }, () => {}); const ta = V("vs", p) / 10 * pa; if (ta > 2) line(g, [[ax - 1.5 * z, cyT], [ax - 1.5 * z, cyT - ta]], MAG, 3.4 * z, { cap: "butt" });   // where the height will be in a few seconds
    const box = (x, w, t, c = WHT) => { g.fillStyle = BLK; g.strokeStyle = WHT; g.lineWidth = 1.4; g.beginPath(); g.rect(x, cyT - 11 * z, w, 22 * z); g.fill(); g.stroke(); mono(t, x + w / 2, cyT, { s: fs + 1.5, c }); };
    box(kx, tw - 6 * z, String(Math.round(ias))); box(ax + 9 * z, tw - 9 * z, String(Math.round(alt / 20) * 20));
    // the selected altitude: a box over the tape and a mark on it; the pressure setting is under the tape
    g.fillStyle = BLK; g.fillRect(ax, ty + th + 1, tw, 17 * z); mono("BARO", ax + tw / 2, ty + th + 9.5 * z, { c: CYAN, s: Math.max(11, fs - 1.5) });
    const SEL = 3000, sy = cl(cyT - (SEL - alt) * pa, ty, ty + th); g.fillStyle = BLK; g.fillRect(ax, ty - 20 * z, tw, 19 * z); mono(String(SEL), ax + tw / 2, ty - 10 * z, { c: CYAN }); g.fillStyle = CYAN; g.beginPath(); g.moveTo(ax, sy - 8 * z); g.lineTo(ax + 6 * z, sy - 8 * z); g.lineTo(ax + 6 * z, sy - 3 * z); g.lineTo(ax + 2, sy); g.lineTo(ax + 6 * z, sy + 3 * z); g.lineTo(ax + 6 * z, sy + 8 * z); g.lineTo(ax, sy + 8 * z); g.closePath(); g.fill();
    // the vertical speed: a pointer beside the altitude tape
    const vx = ax + tw + 2 * z, vw = s * 0.045, vs = V("vs", p), vy = cyT - vs / 2000 * th * 0.42; g.fillStyle = "rgba(12,14,18,.62)"; g.fillRect(vx, ty + th * 0.08, vw, th * 0.84); for (const q of [-2000, -1000, 1000, 2000]) line(g, [[vx, cyT - q / 2000 * th * 0.42], [vx + 6 * z, cyT - q / 2000 * th * 0.42]], WHT, 1.4); g.fillStyle = WHT; g.beginPath(); g.moveTo(vx, vy); g.lineTo(vx + vw, vy - 6 * z); g.lineTo(vx + vw, vy + 6 * z); g.fill();
    // the horizontal situation indicator
    const r = H * 0.215, hy = H - r - 5, hdg = ((V("hdg", p) % 360) + 360) % 360, BUG = 30; g.beginPath(); g.arc(cx, hy, r, 0, PI2); g.fillStyle = "rgba(12,14,18,.72)"; g.fill(); g.save(); g.translate(cx, hy); g.rotate(-hdg * D2R);
    for (let a = 0; a < 360; a += 10) { g.save(); g.rotate(a * D2R); line(g, [[0, -r + 1], [0, -r + (a % 30 ? 5 : 9) * z]], WHT, 1.4); if (a % 30 === 0) label(g, { 0: "N", 90: "E", 180: "S", 270: "W" }[a] || String(a / 10), 0, -r + 17 * z, { s: Math.max(11, fs - 1), c: WHT, mono: true }); g.restore(); }
    g.save(); g.rotate(BUG * D2R); g.fillStyle = CYAN; g.beginPath(); g.moveTo(-8 * z, -r - 5 * z); g.lineTo(-3 * z, -r - 5 * z); g.lineTo(0, -r); g.lineTo(3 * z, -r - 5 * z); g.lineTo(8 * z, -r - 5 * z); g.lineTo(8 * z, -r + 3 * z); g.lineTo(-8 * z, -r + 3 * z); g.fill();
    const cdi = r * 0.32 * (1 - seg(p, 0.7, 0.84)); line(g, [[0, -r * 0.62], [0, -r * 0.36]], MAG, 3.2 * z); g.fillStyle = MAG; g.beginPath(); g.moveTo(0, -r * 0.74); g.lineTo(-5 * z, -r * 0.58); g.lineTo(5 * z, -r * 0.58); g.fill(); line(g, [[cdi, -r * 0.3], [cdi, r * 0.3]], MAG, 3.2 * z); line(g, [[0, r * 0.36], [0, r * 0.62]], MAG, 3.2 * z); for (const k of [-2, -1, 1, 2]) { g.beginPath(); g.arc(k * r * 0.18, 0, 1.8 * z, 0, PI2); g.strokeStyle = WHT; g.lineWidth = 1.1; g.stroke(); } g.restore(); g.restore();
    g.fillStyle = WHT; g.beginPath(); g.moveTo(cx, hy - 7 * z); g.lineTo(cx + 6 * z, hy + 5 * z); g.lineTo(cx, hy + 2 * z); g.lineTo(cx - 6 * z, hy + 5 * z); g.fill(); g.fillStyle = BLK; g.strokeStyle = WHT; g.lineWidth = 1.3; g.beginPath(); g.rect(cx - 21 * z, hy - r - 19 * z, 42 * z, 18 * z); g.fill(); g.stroke(); mono(String(Math.round(hdg) % 360 || 360).padStart(3, "0") + "°", cx, hy - r - 10 * z);
    // a lost source: the tape goes, a red cross stands in its place
    if (lost) { g.fillStyle = BLK; g.fillRect(kx, ty, tw, th); line(g, [[kx + 3, ty + 3], [kx + tw - 3, ty + th - 3]], RED, 4 * z); line(g, [[kx + tw - 3, ty + 3], [kx + 3, ty + th - 3]], RED, 4 * z); }
    // the tour: the rest of the display is dimmed, the part spoken of keeps its light and gets its name
    const Z = [[0.12, 0.31, "الموقف", [cx - s * 0.27, hz - R - 14 * z, s * 0.54, R + H * 0.13]], [0.31, 0.49, "السرعة", [kx - 3, ty - 4, tw + 10 * z, th + 8]], [0.49, 0.67, "الارتفاع", [ax - 4, ty - 23 * z, tw + vw + 8 * z, th + 27 * z]], [0.67, 0.87, "الاتجاه", [cx - r - 10 * z, hy - r - 23 * z, 2 * r + 20 * z, 2 * r + 23 * z]], [0.87, 2, "السرعة", [kx - 3, ty - 4, tw + 10 * z, th + 8]]];
    const now = Z.find((q) => p >= q[0] && p < q[1]); if (now) { const on = Math.min(seg(p, now[0], now[0] + 0.025), now[1] > 1 ? 1 : 1 - seg(p, now[1] - 0.02, now[1])), [bx, by, bw, bh] = now[3]; g.fillStyle = `rgba(5,6,8,${0.62 * on})`; g.beginPath(); g.rect(x0, 0, s, H); rr0(g, bx, by, bw, bh, 8); g.fill("evenodd"); rr(g, bx, by, bw, bh, 8); g.lineWidth = 2.2; g.strokeStyle = alpha(C.accent, on); g.stroke();
      if (on > 0.5) { const left = bx < cx - s * 0.3, right = bx > cx + s * 0.1, o = { s: fs + 2, w: 700, c: C.accent, bg: "rgba(8,9,11,.9)" }; if (left) label(g, env.t(now[2]), bx + bw + 10, by + 16 * z, { ...o, a: "left" }); else if (right) label(g, env.t(now[2]), bx - 10, by + 16 * z, { ...o, a: "right" }); else if (now[2] === "الموقف") label(g, env.t(now[2]), cx, by + bh + 14 * z, o); else label(g, env.t(now[2]), cx, by - 13 * z, o);
        if (now[2] === "السرعة" && !lost && tr > 4) label(g, env.t("سهم الاتجاه"), bx + bw + 10, cyT - tr * pk * 0.5, { s: fs, w: 600, c: MAG, a: "left", bg: "rgba(8,9,11,.9)" }); if (now[2] === "الارتفاع") label(g, env.t("المختار"), bx - 10, ty - 10 * z < 8 ? 10 : by + 16 * z + fs * 2, { s: fs, w: 600, c: CYAN, a: "right", bg: "rgba(8,9,11,.9)" }); } }
    g.restore();
  },
};
function rr0(g, x, y, w, h, r) { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
