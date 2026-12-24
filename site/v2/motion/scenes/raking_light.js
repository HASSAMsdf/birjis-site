// E174: why the lamp is held low (GEN p. 10-18, AC 43.13-1B p. 5-12). Above, a section through the skin: lamp, beam, reflected beam and eye. Below, what that eye sees of a riveted skin, lit by the same lamp:
// glare from straight above; a faint line when the light is tilted; glare again when the eye drops into the reflected beam; then the lamp turned round the spot (along the crack it vanishes, across it is
// clearest), the line followed to its far end, and the magnifier on that end. No angle is written: the lesson gives it in its text.
import { cl, seg, ease, lerp, alpha, mix, z1, tags, line, poly, disc, box, at, lens, cross, fade, rr, D2R } from "../draw.js";
const { sin, cos, hypot } = Math, WH = "#ffffff", BK = "#000000";
// the crack on the skin (units of the picture), from a rivet to its far end
const CR = [...Array(23).keys()].map((i) => { const u = i / 22; return [-32 + 136 * u, 26 - 62 * u + 3.4 * sin(i * 2.1) * (i % 3 - 1)]; }), CA = Math.atan2(-62, 136);
const torch = (g, x, y, a, k, C) => at(x, y, a, () => { poly(g, [[0, -8 * k], [-9 * k, -8 * k], [-15 * k, -5 * k], [-40 * k, -5 * k], [-40 * k, 5 * k], [-15 * k, 5 * k], [-9 * k, 8 * k], [0, 8 * k]], mix(C.panel, C.ink, 0.45), C.ink, 1.5); line(g, [[-1.5 * k, -6 * k], [-1.5 * k, 6 * k]], C.accent, 3 * k); }, g);
const glow = (g, x, y, r, c, a0, a1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, alpha(c, a0)); q.addColorStop(1, alpha(c, a1)); g.fillStyle = q; };
export default {
  id: "raking_light", kind: "diagram", dur: 26,
  labels: { "مصباح": "Lamp", "شق": "Crack", "ما تراه العين": "What the eye sees", "وهج": "Glare", "الشعاع المنعكس": "Reflected beam", "خط خافت": "A faint line", "على طول الشق": "Along the crack", "عبر الشق": "Across the crack", "طرف الشق": "End of the crack", "عدسة مكبرة": "Magnifier" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const wide = W > H * 1.35, z = z1(W, H), T = tags(g, W, H, C, env), full = ease(seg(p, 0.475, 0.52)), th = lerp(80, 22, ease(seg(p, 0.15, 0.25))) * D2R, tilt = seg(p, 0.15, 0.25);
    const ph = lerp(lerp(80, 60, seg(p, 0.15, 0.22)), 22, ease(seg(p, 0.35, 0.4))) * D2R + ease(seg(p, 0.455, 0.475)) * 34 * D2R, glare = cl(1 - Math.abs(ph - th) / (17 * D2R), 0, 1);
    // ---- the section
    if (full < 1) fade(g, 1 - full, () => {
      const w = wide ? W * 0.47 : W, cx = w / 2, sy = H * (wide ? 0.64 : 0.385), k = Math.min(w / 300, sy / 146), R = 92 * k, metal = mix(C.panel, C.struct, 0.75), hw = 7 * k, b = Math.min(34 * k, 15 * k / sin(th)), r1 = 128 * k;
      poly(g, [[14, sy], [cx - hw, sy], [cx - 1.5 * k, sy + 24 * k], [cx + 1.5 * k, sy + 24 * k], [cx + hw, sy], [w - 14, sy], [w - 14, sy + 30 * k], [14, sy + 30 * k]], metal, C.muted, 1.5);
      const far = (s) => [cx + r1 * cos(th) + s * 24 * k * sin(th), sy - r1 * sin(th) + s * 24 * k * cos(th)]; poly(g, [[cx - b, sy], [cx + b, sy], far(1), far(-1)], alpha(C.accent, 0.13));
      const L = [cx - R * cos(th), sy - R * sin(th)], n = [sin(th) * 7 * k, -cos(th) * 7 * k]; poly(g, [[L[0] + n[0], L[1] + n[1]], [L[0] - n[0], L[1] - n[1]], [cx - b, sy], [cx + b, sy]], alpha(C.accent, 0.36));
      poly(g, [[cx - hw, sy], [cx + hw, sy], [cx + 1.5 * k, sy + 24 * k], [cx - 1.5 * k, sy + 24 * k]], alpha(C.accent, 0.5 * (1 - tilt))); if (tilt > 0) { poly(g, [[cx - hw, sy], [cx + 4 * k, sy + 10 * k], [cx + 1.5 * k, sy + 24 * k], [cx - 1.5 * k, sy + 24 * k]], alpha(BK, 0.85 * tilt)); line(g, [[cx + hw, sy], [cx + 4 * k, sy + 10 * k]], alpha(C.accent, tilt), 2.6 * k); }
      torch(g, ...L, th, k, C); const E = [cx + 112 * k * cos(ph), sy - 112 * k * sin(ph)]; line(g, [E, [cx, sy]], alpha(C.ink, 0.55), 1.3, { dash: [4, 5] });
      at(E[0], E[1], 0, () => { const e = 17 * k; g.beginPath(); g.moveTo(-e, 0); g.quadraticCurveTo(0, -e * 1.15, e, 0); g.quadraticCurveTo(0, e * 1.15, -e, 0); g.closePath(); g.fillStyle = mix(C.panel, WH, 0.85); g.fill(); g.strokeStyle = glare > 0.5 ? C.power : C.ink; g.lineWidth = 2.4; g.stroke(); disc(g, -e * 0.3 * cos(ph), e * 0.3 * sin(ph), e * 0.44, C.ctrl); disc(g, -e * 0.3 * cos(ph), e * 0.3 * sin(ph), e * 0.2, BK); }, g);
      if (full < 0.2) { T.keep([E[0] - 18 * k, E[1] - 13 * k, 36 * k, 26 * k]); T("مصباح", L[0] - 26 * k * cos(th), L[1] - 26 * k * sin(th), { at: tilt < 0.5 ? "l" : "t", d: 14 * k }); if (p > 0.25) T("الشعاع المنعكس", cx + r1 * 0.8 * cos(th), sy - r1 * 0.8 * sin(th), { at: "bt", d: 17 * k, c: C.accent }); if (p < 0.35) T("شق", cx + 6 * k, sy + 15 * k, { at: "r", d: 9 * k }); if (p > 0.4 && p < 0.455) cross(g, E[0] + 27 * k, E[1] - 4 * k, 9 * k, C); }
    });
    // ---- what the eye sees
    const m = 10, B0 = wide ? [W * 0.49, m, W * 0.51 - m, H - 2 * m] : [m, H * 0.52, W - 2 * m, H * 0.48 - m], B = B0.map((v, i) => lerp(v, [m, m, W - 2 * m, H - 2 * m][i], full)), u = Math.min(B[2] / 330, B[3] / lerp(170, 262, full)), ox = B[0] + B[2] / 2, sh = 26 * full, oy = B[1] + B[3] / 2 + sh * u;
    const turn = p < 0.5 ? 0 : p < 0.63 ? CA * ease(seg(p, 0.525, 0.56)) : CA + 90 * D2R * ease(seg(p, 0.63, 0.69)), f = seg(p, 0.755, 0.85), I = lerp(6, 22, f), S = CR[Math.min(22, Math.round(I))], sp = p < 0.755 ? [4, 8] : [lerp(4, S[0], cl(f * 5, 0, 1)), lerp(8, S[1], cl(f * 5, 0, 1))], dx = cos(turn), dy = sin(turn), Q = 84;
    g.save(); rr(g, ...B, 10); g.clip(); g.translate(ox, oy); g.scale(u, u); const X = B[2] / u, Y = B[3] / u; box(g, -X / 2, -Y / 2 - sh, X, Y, 0, mix(C.struct, BK, 0.25)); line(g, [[-X / 2, 62], [X / 2, 62]], alpha(BK, 0.5), 2);
    glow(g, ...sp, Q * 1.5, WH, 0.42 * tilt, 0); g.fillRect(-X / 2, -Y / 2 - sh, X, Y); const lit = (x, y) => cl(1.25 - hypot(x - sp[0], y - sp[1]) / Q, 0, 1);
    for (let x = -264; x < 270; x += 58) { const y = 32, r = 11, l = tilt * (0.25 + 0.75 * lit(x, y)); for (let i = 4; i > 0; i--) disc(g, x + dx * i * 6 * tilt, y + dy * i * 6 * tilt, r * (1 - i * 0.05), alpha(BK, 0.2 * l)); disc(g, x, y, r, mix(C.struct, BK, 0.12), alpha(BK, 0.45), 1.2); disc(g, x - dx * 4.5 * tilt, y - dy * 4.5 * tilt, 4, alpha(WH, 0.25 + 0.55 * l)); }
    // the crack: as clear as the light crosses it
    const vis = tilt * (1 - glare) * Math.abs(sin(turn - CA)) ** 0.8; CR.forEach((c, i) => { if (!i) return; const a = CR[i - 1], v = vis * lit(...c); if (v < 0.03) return; line(g, [[a[0] + dx * 1.7, a[1] + dy * 1.7], [c[0] + dx * 1.7, c[1] + dy * 1.7]], alpha(WH, v * 0.8), 1.5); line(g, [a, c], alpha(BK, v), 1 + 1.7 * v); });
    if (f > 0) line(g, CR.slice(0, Math.round(I) + 1).map((c) => [c[0] + 3, c[1] + 13]), C.accent, 2, { dash: [6, 5] });
    if (glare > 0) { glow(g, 4, 8, 150, WH, glare, 0); g.fillRect(-X / 2, -Y / 2 - sh, X, Y); }
    if (tilt > 0.3) { const q = [sp[0] - dx * 102, sp[1] - dy * 102]; fade(g, tilt * (1 - 0.8 * glare) * (1 - seg(p, 0.89, 0.92)), () => { poly(g, [[q[0] - dy * 7, q[1] + dx * 7], [q[0] + dy * 7, q[1] - dx * 7], [sp[0] + dy * 52, sp[1] - dx * 52], [sp[0] - dy * 52, sp[1] + dx * 52]], alpha(C.accent, 0.16)); torch(g, ...q, turn, 1, C); }); }
    g.restore(); rr(g, ...B, 10); g.strokeStyle = C.muted; g.lineWidth = 1.5; g.stroke();
    const P = (x, y) => [ox + x * u, oy + y * u], E = P(...CR[22]), J = seg(p, 0.89, 0.92);
    if (full < 0.2) T("ما تراه العين", B[0] + B[2] / 2, B[1], { at: "b", d: 6 }); if (glare > 0.6) T("وهج", ...P(4, 8), { at: "c", c: C.power }); if (p > 0.26 && p < 0.35) T("خط خافت", ...P(60, -24), { at: "t", d: 12 * z });
    if (p > 0.56 && p < 0.625) T("على طول الشق", ...P(40, 32), { at: "b", d: 34 * u }); if (p > 0.685 && p < 0.755) T("عبر الشق", ...P(40, 32), { at: "b", d: 34 * u, c: C.hyd }); if (f >= 1 && J < 0.5) T("طرف الشق", ...E, { at: "rt", d: 14 * z, c: C.accent });
    if (J > 0) fade(g, J, () => { const r = 60 * u, y = E[1] - 30 * u, x = E[0] - 22 * u; lens(g, x, y, r, C, () => { box(g, x - r, y - r, 2 * r, 2 * r, 0, mix(C.struct, BK, 0.05)); const a = [], b = []; for (let i = 0; i < 9; i++) { const k = i / 8, w = (1 - k) * 8.5 * u, qx = x - r + k * r * 1.5, qy = y + r * 0.42 - k * r * 0.72 + 5 * u * sin(i * 2.4); a.push([qx, qy - w]); b.unshift([qx, qy + w * 0.6]); } poly(g, [...a, ...b], BK, alpha(BK, 0.6), 1); line(g, b.map((c) => [c[0], c[1] + 1.5 * u]), WH, 2 * u); }); });
    if (J >= 1) T("عدسة مكبرة", E[0] - 22 * u, E[1] - 92 * u, { at: "t", d: 4 });
  },
};
