// P284: the same trip on two bands that share one x. Above: the airplane flies left to friends who wait while the ceiling comes down. Below: the decision, a ball on ground that is level at the start and slopes toward the goal.
// The same small push that sends the ball back early does nothing near the goal. Then the trip again with a gate on the level part, set before takeoff: the ceiling is under the written line there, the push works, the airplane goes to the alternate.
import { cl, seg, lerp, alpha, mix, z1, tags, side, ground, land, run, house, person, hangar, cloud, sun, line, arrow, disc, box, poly, tick, cross, fade, curve, path } from "../draw.js";
const PF = [[0, 0.86], [0.06, 0.79], [0.13, 0.745], [0.3, 0.46], [0.45, 0.32], [0.6, 0.25]];
const at1 = (T, p) => { let i = 0; while (i < T.length - 2 && p > T[i + 1][0]) i++; const [a, u] = T[i], [b, v] = T[i + 1]; return lerp(u, v, cl((p - a) / (b - a), 0, 1)); };
export default {
  id: "slope_to_goal", kind: "flight", dur: 26,
  labels: { "قرارك": "Your decision", "دفعة صغيرة تكفي": "A small push is enough", "الدفعة نفسها لا تكفي": "The same push is not enough", "الهدف": "The goal", "البديل": "Alternate", "ترى الفتحة وحدها": "You see only the gap", "البوابة": "The gate", "أدنى سقف": "Lowest ceiling", "سأتصل حين أصل": "I'll call when I arrive" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const z = z1(W, H), T = tags(g, W, H, C, env), gy = H * 0.61, L = Math.min(W * 0.22, H * 0.34), two = p > 0.625, GX = 0.56 * W, AX = 0.71 * W, cut = seg(p, 0.605, 0.625) * (1 - seg(p, 0.625, 0.645)), cr = H * 0.35;
    const go = seg(p, 0.755, 0.845), turn = seg(p, 0.9, 0.93), home = seg(p, 0.915, 0.985), ce = two ? seg(p, 0.76, 0.86) : seg(p, 0.17, 0.52);
    let x, y, f = 1, pit = 0; const R = path(curve([[0.86 * W, gy - ground(L)], [0.76 * W, H * 0.43], [0.67 * W, cr], [GX, cr]])), B = path(curve([[GX, cr], [GX - 0.03 * W, H * 0.375], [GX, H * 0.41], [0.63 * W, H * 0.48], [AX, gy - ground(L)]]));
    if (two) { const q = home > 0 ? B.at(home) : R.at(go); x = q.x; y = q.y; f = lerp(1, -1, turn); pit = go > 0.02 && go < 0.7 ? 7 : 0; } else { x = at1(PF, p) * W; y = lerp(cr, H * 0.41, seg(p, 0.33, 0.55)); }
    // the sky over the trip
    const sk = mix(C.bg, C.ctrl, lerp(0.38, 0.2, ce)); g.fillStyle = sk; g.fillRect(0, 0, W, gy); if (ce < 0.9) fade(g, 1 - ce, () => sun(g, W * 0.24, H * 0.13, 10 * z, C));
    poly(g, curve([[0.12, 0], [0.17, 0.07], [0.22, 0.135], [0.27, 0.1], [0.33, 0.12], [0.4, 0.06], [0.5, 0]].map(([a, b]) => [a * W, gy - b * H])), mix(C.bg, C.hyd, 0.36), alpha(C.hyd, 0.5));
    land(g, 0, gy, W, H * 0.05, C); run(g, W * 0.835, gy, W * 0.17, C, 4 * z); run(g, W * 0.625, gy, W * 0.135, C, 4 * z); run(g, 0, gy, W * 0.12, C, 4 * z); hangar(g, W * 0.603, gy, 22 * z, 17 * z, C); house(g, W * 0.115, gy, 19 * z, C);
    const calm = p > 0.965; for (const i of [0, 1]) person(g, W * (0.03 + i * 0.045), gy, (30 - 6 * i) * z, C, { reach: [W * (0.03 + i * 0.045) + 10 * z, gy - (calm ? 14 : 25 + 3 * Math.sin(p * 150 + i)) * z] });
    // the ceiling: puffs that come down, lower toward the goal; one gap
    const see = two ? 0 : seg(p, 0.325, 0.36) * (1 - seg(p, 0.47, 0.5)); const cc = mix(sk, mix(C.bg, C.ink, lerp(0.62, 0.33, ce)), 1 - 0.72 * see), PU = [[0, 0, 0.2], [1, 0.1, 0.19], [2, 0.39, 0.2], [3, 0.5, 0.18], [4, 0.6, 0.13], [5, 0.245, 0.2]].map(([i, u, w]) => { const ww = w * W * (1 + 0.3 * ce); return [u * W, H * lerp(0.13, 0.315 - 0.075 * u + (i % 2) * 0.014, ce) - 0.19 * ww, ww]; }), dk = seg(ce, 0.35, 0.7);
    if (dk > 0) poly(g, [[0, 0], ...curve([[0.72 * W, 0], [0.7 * W, 0.05 * H], [0.665 * W, 0.08 * H], [0.675 * W, 0.14 * H], [0.63 * W, PU[4][1] + 8 * z]]), [0, PU[0][1] + 8 * z]], mix(sk, cc, dk)); PU.forEach(([X, Y, w], i) => { if (i < 5 || (two ? ce : p - 0.47) > (two ? 0.5 : 0)) cloud(g, X, i < 5 ? Y : lerp(-w * 0.3, Y, two ? seg(ce, 0.5, 0.9) : seg(p, 0.47, 0.54)), w, C, { c: cc }); });
    // the ground of the decision
    const top = H * 0.68, S = (X) => top + H * 0.075 + H * 0.2 * Math.max(0, (GX - 0.03 * W - X) / (0.44 * W)) ** 1.8, pts = []; for (let i = 0; i <= 40; i++) pts.push([W * i / 40, Math.min(H * 0.97, S(W * i / 40))]);
    box(g, 0, H * 0.66, W, H * 0.34, 0, C.panel); poly(g, [...pts, [W, H], [0, H]], mix(C.panel, C.struct, 0.32), null); line(g, pts, C.struct, 2.6 * z);
    const rb = 10 * z, p1 = seg(p, 0.06, 0.1) * (1 - seg(p, 0.135, 0.165)), p4 = p > 0.5 && p < 0.605 ? Math.abs(Math.sin((p - 0.5) * 95)) * seg(p, 0.5, 0.52) : 0; const bx = two ? Math.max(x, GX) : x + p1 * W * 0.09 + p4 * 5 * z, by = Math.min(H * 0.97, S(bx)) - rb - 1.3 * z;
    const gx0 = W * 0.035; disc(g, gx0, Math.min(H * 0.97, S(gx0)) - 7 * z, 7 * z, null, C.accent, 2); disc(g, gx0, Math.min(H * 0.97, S(gx0)) - 7 * z, 2.6 * z, C.accent);
    disc(g, bx, by, rb, C.accent, C.ink, 1.6); const pu = Math.max(p1, seg(p, 0.495, 0.51) * (1 - seg(p, 0.6, 0.61)), seg(p, 0.885, 0.9) * (1 - seg(p, 0.96, 0.98))); if (pu > 0) fade(g, pu, () => arrow(g, bx - rb - 34 * z, by, bx - rb - 3 * z, by, C.ctrl, 5 * z, 11 * z));
    // the gate, set before the flight
    const ga = two ? seg(p, 0.66, 0.69) : 0, ly = H * 0.2; if (ga > 0) { line(g, [[GX, H * 0.09], [GX, gy]], alpha(C.hyd, 0.8 * ga), 2 * z, { dash: [5 * z, 5 * z] }); const s = seg(p, 0.66, 0.7), Y = S(GX - rb * 1.4); box(g, GX - rb * 1.9, Y - 34 * z * s, 6 * z, 34 * z * s, 2, C.hyd); const la = seg(p, 0.7, 0.73); if (la > 0) { line(g, [[GX - 0.13 * W * la, ly], [GX + 0.13 * W * la, ly]], C.hyd, 3 * z); T("أدنى سقف", GX + 0.14 * W, ly, { at: "r", d: 2, c: C.hyd, w: 700 }); } T("البوابة", GX - rb * 1.6, Y - 34 * z, { at: "lt", d: 5, c: C.hyd, w: 700 }); if (p > 0.85 && p < 0.985) cross(g, GX, ly, 8.5 * z, C, C.caution); }
    // what the pilot looks at: the one gap
    if (see > 0) { const hx = W * 0.245, hy = H * 0.17; fade(g, see, () => { poly(g, [[x - L * 0.05, y - L * 0.08], [hx - 17 * z, hy], [hx + 17 * z, hy]], alpha(C.accent, 0.22)); disc(g, hx, hy, 17 * z, alpha(C.accent, 0.25), C.accent, 2); }); T("ترى الفتحة وحدها", hx, hy - 17 * z, { at: "t", d: 5, c: C.accent, w: 700 }); }
    if (home > 0.02) line(g, B.part(0, home), C.accent, 2.6 * z); g.save(); g.translate(x, y); g.scale(Math.abs(f) < 0.12 ? 0.12 : f, 1); side(g, 0, 0, L, pit, C, { prop: !two || p > 0.745 }); g.restore();
    T.keep([x - L * 0.4, y - L * 0.2, L, L * 0.4]);
    if (p < 0.045 || (p > 0.17 && p < 0.31)) T("قرارك", bx, by - rb, { at: "tr", d: 4, c: C.accent, w: 700 }); if (p1 > 0.5) T("دفعة صغيرة تكفي", bx, by - rb, { at: "tl", d: 4, c: C.ctrl, w: 700 }); if (!two && p > 0.51) T("الدفعة نفسها لا تكفي", bx, H * 0.67, { at: "b", d: 3, c: C.caution, w: 700 });
    if (p < 0.31) T("الهدف", gx0, Math.min(H * 0.97, S(gx0)) - 14 * z, { at: "tr", d: 4, c: C.accent, w: 700 }); if ((p > 0.17 && p < 0.46) || home > 0.7) T("البديل", AX, home ? gy + 6 * z : gy, { at: home ? "b" : "t", d: 4, c: C.sys, w: 700 });
    if (home >= 1) tick(g, AX + L * 0.2, gy - L * 0.52, 9 * z, C); if (two && p < 0.75 && p > 0.7) T("سأتصل حين أصل", W * 0.05, gy - 32 * z, { at: "tr", d: 3, c: C.sys, w: 700 });
    if (cut > 0) { g.fillStyle = alpha(C.bg, cut); g.fillRect(0, 0, W, H); }
  },
};
