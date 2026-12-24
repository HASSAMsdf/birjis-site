// E148: four intake strokes of the same length. The dots of air that got in are emptied into four jars: open throttle at sea level, half-closed throttle, hot air, altitude.
import { cl, seg, lerp, alpha, mix, split, z1, tags, cylinder, line, box, disc, arrow, fade } from "../draw.js";
const N = [26, 11, 23, 19], M = (v, q) => ((v % q) + q) % q;
export default {
  id: "same_stroke", kind: "diagram", dur: 24,
  labels: { "الخانق": "Throttle", "الشوط نفسه": "Same stroke", "سطح البحر": "Sea level", "الحرارة": "Heat", "الارتفاع": "Altitude", "الامتلاء التام": "Completely full", "هواء ساخن": "Hot air", "هواء خفيف": "Thin air", "نصف مغلق": "Half closed" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const [A, B] = split(W, H, 0.6), z = z1(W, H), T = tags(g, W, H, C, env), i = Math.min(3, (p * 4) | 0), q = p * 4 - i, wide = B[0] > 0;
    const down = seg(q, 0.04, 0.46), go = seg(q, 0.5, 0.78), s = Math.min((A[3] - 24) / 3.02, A[2] / 3.4), x = A[0] + A[2] * 0.56, y = A[1] + A[3] / 2 + 10 + s * 1.01, top = y - s * 1.98, c = cylinder(g, x, y, s, 180 * down, C, { inl: down > 0.02 && down < 0.98 ? 1 : 0, fill: mix(C.bg, i === 2 ? C.accent : C.ctrl, 0.25) });
    // the pipe from the outside to the intake valve, with the round plate of the throttle in it
    const py = top - s * 0.32, h = s * 0.36, x0 = A[0] + 8, x1 = x - s * 0.23, plate = i === 1 ? 0.42 : 1, tx = lerp(x0, x1, 0.52), dc = i === 2 ? C.accent : C.ctrl, wall = C.struct;
    g.fillStyle = alpha(dc, 0.1); g.fillRect(x0, py - h / 2, x1 - x0, h); g.fillRect(x1 - h / 2, py - h / 2, h, h + s * 0.14); line(g, [[x0, py - h / 2], [x1 + h / 2, py - h / 2], [x1 + h / 2, top - 2]], wall, 3); line(g, [[x0, py + h / 2], [x1 - h / 2, py + h / 2], [x1 - h / 2, top - 2]], wall, 3);
    const th = lerp(1.32, 0.12, plate); line(g, [[tx - Math.cos(th) * h * 0.46, py - Math.sin(th) * h * 0.46], [tx + Math.cos(th) * h * 0.46, py + Math.sin(th) * h * 0.46]], C.ink, 4 * z); disc(g, tx, py, 3.4 * z, C.ink);
    // the outside air in the pipe: as thick as it is there
    const n = [22, 22, 18, 14][i], r = 2.7 * z, L = x1 - x0, run = down * L * 0.7; for (let k = 0; k < n; k++) { const u = M(k * 0.618 * L + run, L), after = u > L * 0.55 && i === 1 && k % 3; if (after) continue; disc(g, x0 + u, py + (M(k * 0.37, 1) - 0.5) * h * 0.72, r, dc); }
    // what is in the cylinder, then on its way to its jar
    const by = B[1] + (wide ? B[3] * 0.25 : 24), bh = B[3] - (wide ? B[3] * 0.5 : 50), gp = B[2] / 4, bw = Math.min(gp * 0.7, 74 * z), J = (j) => B[0] + gp * (j + 0.5), col = 5, dy = (bh - 8) / 6, room = c.py - s * 0.28 - top;
    const jar = (j, k) => [J(j) - bw / 2 + bw * ((k % col) + 0.5) / col, by + bh - 6 - dy * (((k / col) | 0) + 0.4)], R = Math.min(r * 1.25, dy * 0.42, bw * 0.09);
    for (let j = 0; j < 4; j++) { box(g, J(j) - bw / 2 - 3, by, bw + 6, bh, 5, mix(C.bg, C.panel, 0.7), j === i ? C.accent : C.muted, j === i ? 2.2 : 1.3); const col1 = j === 2 ? C.accent : C.ctrl; if (j < i) for (let k = 0; k < N[j]; k++) disc(g, ...jar(j, k), R, col1); }
    line(g, [[J(0) - bw / 2 - 6, by + 4], [J(3) + bw / 2 + 6, by + 4]], C.ink, 1.4, { dash: [5, 4] });
    const got = Math.round(N[i] * down); for (let k = 0; k < got; k++) { const a = [x - c.bw * 0.82 + M(k * 0.618, 1) * c.bw * 1.64, top + s * 0.1 + M(k * 0.381 + 0.13, 1) * Math.max(4, room - s * 0.14)], b = jar(i, k), t = cl(go * 1.5 - 0.5 * k / N[i], 0, 1), e = t * t * (3 - 2 * t); disc(g, lerp(a[0], b[0], e), lerp(a[1], b[1], e) - Math.sin(e * Math.PI) * 18 * z * (wide ? 1 : 0), lerp(r, R, e), dc); }
    // the length of the stroke, always the same bracket
    const sx = x + c.bw + s * 0.34, yT = y - s * 0.36 - Math.sqrt((s * 1.25) ** 2) - s * 0.24, yB = yT + s * 0.72; line(g, [[sx - 7, yT], [sx + 7, yT]], C.ink, 2); line(g, [[sx - 7, yB], [sx + 7, yB]], C.ink, 2); arrow(g, sx, yT + 3, sx, yB, C.ink, 2, 8);
    T.keep([x - s * 0.7, top - s * 0.5, s * 1.4, s * 2.4]); T.keep([x0, py - h / 2, L, h]); T("الشوط نفسه", sx, (yT + yB) / 2, { at: "r", d: 9, mw: A[0] + A[2] - sx - 15 });
    T(i === 1 ? "نصف مغلق" : "الخانق", tx, py + h / 2, { at: "b", d: 6, c: i === 1 ? C.accent : C.muted }); if (i > 1) T(i === 2 ? "هواء ساخن" : "هواء خفيف", x0 + 30 * z, py - h / 2, { at: "t", d: 6, c: dc });
    ["سطح البحر", "الخانق", "الحرارة", "الارتفاع"].forEach((t, j) => T(t, J(j), by + bh, { at: "b", d: 5, c: j === i ? C.accent : C.muted, mw: gp }));
    T("الامتلاء التام", J(3) - gp * 0.2, by + 4, { at: "t", d: 5, c: C.ink });
  },
};
