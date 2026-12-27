// E205: one spark plug at a time in a head cut in half. The nose of the insulator must stay between two temperatures while the power goes from idle to take-off: a nose of the usual length does, a long one passes the upper limit, a short one stays under the lower limit and soots.
// Then the length of the thread: too short leaves the electrodes in the hole, too long puts thread and electrodes in the chamber, in the way of the piston.
// Built from the profiles of the plug of the aircraft (site/v2/viewer/parts/ignition.js), in millimetres. The rising curves and the two bands follow AC 43.13-1B Figure 8-2; how much longer or shorter a nose or a thread is, is our example.
import { seg, lerp, cl, alpha, tags, label, line, tick, cross, disc } from "../draw.js";
const N = ["أنف العازل", "جسم الشمعة", "رأس الأسطوانة", "حرارة الأنف", "المكبس", "طويل", "متوسط", "قصير", "اشتعال مسبق", "اتساخ", "خمول", "إقلاع", "داخل الثقب", "طول مناسب", "في الغرفة"], EN = "Insulator nose,Plug shell,Cylinder head,Nose temperature,Piston,Long,Medium,Short,Preignition,Fouling,Idle,Take-off,Inside the hole,The right reach,In the chamber".split(",");
const IN = [0, 0.34, 0.53, 0.71, 0.86, 2], KIND = [[-9, 22], [-1, 22], [-15, 22], [-6, 13.5], [-9, 31]], hot = (k, u) => [0.2, 0.3, 0.13][k] + [0.6, 0.9, 0.42][k] * u ** 1.5, now = (p) => IN.findIndex((t, i) => p < IN[i + 1]);
// the power at each moment: one run up for the medium and the long nose, and back to idle with the short one
const pow = (p) => (p < 0.34 ? 0.35 * (1 - seg(p, 0.13, 0.16)) + seg(p, 0.18, 0.28) : p < 0.53 ? seg(p, 0.4, 0.49) * 0.85 : 0.8 * (1 - seg(p, 0.59, 0.66)));
export default {
  id: "nose_and_reach", kind: "model", dur: 26, three: "prop", labels: Object.fromEntries(N.map((k, i) => [k, EN[i]])), facts: [],
  rect: (W, H) => (W / H > 1.35 ? [0, 0, W * 0.6, H] : [0, 0, W, H * 0.64]),
  build(THREE) {
    const root = new THREE.Group(), at = {}, P = Math.PI, mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2, side: 2, ...o }); root.scale.setScalar(0.05);
    const steel = mat(0x47525d), alu = mat(0x2b353d), cu = mat(0xb05a28), core = mat(0x7a4a28), amb = mat(0xf0a030, { emissive: 0x8a5510 });
    // half of a turned body, and the two cut faces that look at us
    const half = (g, q, m) => { const v = q.map((a) => new THREE.Vector2(...a)), l = [new THREE.LatheGeometry([...v, v[0]].flatMap((a) => [a, a]), 40, P / 2, P), ...[1, -1].map((s) => new THREE.ShapeGeometry(new THREE.Shape(q.map(([r, w]) => new THREE.Vector2(r * s, w)))))]; return l.map((geo) => { const o = new THREE.Mesh(geo, m); g.add(o); return o; }); };
    const teeth = (L) => Array.from({ length: Math.round(L / 0.75) }, (_, i) => [i % 2 ? 5.5 : 6.2, -i * 0.75 - 0.4]);
    half(root, [...teeth(22), [6.2, -22], [40, -22], [40, 0], [6.2, 0]], alu);
    const plugs = KIND.map(([S, L], k) => {
      const g = new THREE.Group(), e = -L; root.add(g); half(g, [[4.5, e], [5.9, e], ...teeth(L).reverse(), [6.2, 1.9], [10.8, 1.9], [10.8, 3.2], [11.8, 3.2], [11.8, 13.7], [8.6, 13.7], [8.6, 27.5], [6.8, 27.5], [6.8, 11.5], [5.3, 9.5], [5.3, S], [4.4, S - 1]], steel); half(g, [[7, 0], [11.2, 0], [11.2, 1.9], [7, 1.9]], cu);
      half(g, [[0, e - 1.6], [1.7, e - 1.6], [1.7, e + 0.4], [1.2, e + 0.8], [1.2, 12], [3.4, 12], [3.4, 14], [0, 14]], core); for (const s of [1, -1]) { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[5.1, e + 1], [5, e - 1.6], [4.2, e - 2.8], [2.3, e - 3]].map(([r, w]) => new THREE.Vector3(r * s, w, 0))), 16, 0.75, 10), core); g.add(o); }
      const m = mat(0xffffff, { vertexColors: true }), T = half(g, [[1.3, e + 0.4], [2.2, e + 0.4], [3, lerp(e, S, 0.6)], [3.5, S - 1.4], [4.3, S - 0.8], [5.2, S], [5.2, 9.5], [6.6, 11.5], [6.6, 25.8], [4.6, 25.8], [4.6, 12.5], [1.3, 12.5], [1.3, S]], m).map(({ geometry: q }) => { const a = q.attributes.position, c = new THREE.BufferAttribute(new Float32Array(a.count * 3).fill(1), 3); q.setAttribute("color", c); return { a, c }; });
      const path = [1, -1].map((s) => new THREE.CatmullRomCurve3([[2.2, e + 1.5], [2.9, lerp(e, S, 0.6)], [4, S], [6.6, Math.min(S + 1, -2)], [16, Math.min(S + 3, -3)]].map(([r, w]) => new THREE.Vector3(r * s, w, 0.6)))); return { g, T, S, e, path };
    });
    const balls = Array.from({ length: 24 }, (_, i) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), amb); root.add(o); return o; }), piston = new THREE.Group(); root.add(piston); half(piston, [[0, 0], [40, 0], [40, -16], [0, -16]], steel);
    Object.entries({ nose: [2.6, -17, 0], shell: [8, 8, 0], head: [17, -14, 0], pis: [14, -4, 0] }).forEach(([k, q]) => { at[k] = new THREE.Group(); at[k].position.set(...q); (k === "pis" ? piston : root).add(at[k]); }); return { root, at, plugs, balls, piston };
  },
  pose(o, p) {
    const k = now(p), T = k < 3 ? hot(k, pow(p)) : 0.4; o.plugs.forEach(({ g }, i) => { g.visible = i === k || (i === k - 1 && p < IN[k] + 0.025); g.position.y = i === k ? (i ? 62 * (1 - seg(p, IN[k] + 0.015, IN[k] + 0.05)) : 0) : 62 * seg(p, IN[k] - 0.005, IN[k] + 0.025); });
    // the nose: glowing above the upper limit, black under the lower one
    const { T: skins, S, e, path } = o.plugs[k], over = seg(T, 0.75, 1), soot = k === 2 ? seg(p, 0.62, 0.69) : 0; skins.forEach(({ a, c }) => { for (let i = 0; i < a.count; i++) { const f = cl((S - a.getY(i)) / (S - e), 0, 1), h = f * T * 0.8, z = over * f, b = 1 - 0.94 * soot * (f > 0); c.setXYZ(i, 0.9 * b, (0.86 - 0.4 * h - 0.4 * z) * b, (0.78 - 0.6 * h - 0.15 * z) * b); } c.needsUpdate = true; });
    o.balls.forEach((b, i) => { const n = i >> 1, w = (n / 12 + p * 9) % 1; b.visible = k < 3 && p > IN[k] + 0.055 * !!k; b.position.copy(path[i % 2].getPoint(w)); b.scale.setScalar((0.35 + T) * Math.min(1, 6 * w, 6 * (1 - w)) + 1e-4); });
    o.piston.position.y = -56 + 21.2 * seg(p, 0.92, 0.965);
    const a = seg(p, 0.1, 0.16), z = seg(p, 0.7, 0.76), h = lerp(lerp(70, 36, a), 66, z) * 1.87, y = lerp(lerp(-1, -12, a), -14, z); return { pos: [0.2 * h * 0.05, (y + 0.12 * h) * 0.05, h * 0.05], target: [0, y * 0.05, 0], fov: 30 };
  },
  over(g, W, H, p, C, env) {
    const w = W / H > 1.35, k = now(p), T = tags(g, W, H, C, env), n = (key, i, a, d, c) => T(N[i], ...env.at(key), { at: a, d, lead: true, ...(c && { c, w: 700 }) }), X = w ? W * 0.6 : 0, y0 = w ? 0 : H * 0.64, b = W - X, s = Math.max(11, T.fs - 1); g.fillStyle = C.panel; g.fillRect(...T.keep([X, y0, b, H - y0]));
    const L = X + 14, R = W - s * 4.8, t = y0 + s * 1.7, B = H - s * 1.9, x = (u) => lerp(L, R, u), y = (v) => lerp(B, t, v / 1.1), say = (i, q, v, c, a = "center", f = 500) => label(g, env.t(N[i]), q, v, { s, c, a, w: f });
    g.globalAlpha = 1 - seg(p, 0.7, 0.72);
    if (p < 0.72) {
      g.fillStyle = alpha(C.power, 0.2); g.fillRect(L, t, R - L, y(0.95) - t); g.fillStyle = alpha(C.caution, 0.2); g.fillRect(L, y(0.2), R - L, B - y(0.2)); say(8, lerp(L, R, 0.36), (t + y(0.95)) / 2 + 1, C.power); say(9, lerp(L, R, 0.7), (B + y(0.2)) / 2, C.caution); line(g, [[L, t], [L, B], [R, B]], C.muted, 1.5); say(3, L, y0 + s * 0.9, C.muted, "left"); say(10, L, H - s * 0.8, C.muted, "left"); say(11, R, H - s * 0.8, C.muted, "right");
      [0, 1, 2].forEach((i) => { if (i > k) return; const far = i === k && i < 2 ? Math.max(0.02, pow(p)) : 1, q = [], c = i === k ? C.accent : C.muted; for (let u = 0; u <= far + 1e-6; u += far / 24) if (hot(i, u) < 1.1) q.push([x(u), y(hot(i, u))]); if (p > IN[i] + 0.05) { line(g, q, c, i === k ? 2.5 : 1.5); say([6, 5, 7][i], R + 8, y([0.78, 1.03, 0.53][i]), c, "left", i === k ? 700 : 500); } });
      if (p > IN[k] + 0.05 && k < 3) { const v = hot(k, pow(p)); disc(g, x(pow(p)), y(v), 5.5, v > 0.95 ? C.power : v < 0.2 ? C.caution : C.ink); }
    }
    // the length of the thread against the thickness of the head
    if (p > 0.72) { g.globalAlpha = seg(p, 0.72, 0.76); const m = (b * 0.6) / 31, a = X + 34; [[3, 12], [0, 13], [4, 14]].forEach(([i, j], r) => { if (r > 1 && p < 0.88) return; const v = y0 + (H - y0) * (0.14 + 0.3 * r), c = r === 1 ? C.hyd : r ? C.power : C.accent; g.fillStyle = alpha(c, 0.75); g.fillRect(a, v - 5, KIND[i][1] * m, 10); (r === 1 ? tick : cross)(g, X + 17, v, 7, C, c); say(j, a, v + s * 1.4, C.ink, "left"); }); for (const q of [a, a + 22 * m]) line(g, [[q, y0 + 6], [q, H - 6]], C.muted, 1.2); }
    g.globalAlpha = 1; if (p < 0.11) { n("nose", 0, "l", 40); n("shell", 1, "r", 26); n("head", 2, "b", 26); } else if (k === 4 && p > 0.96) n("pis", 4, "r", 10, C.power); else if (k < 3 && p > IN[k] + 0.07) n("nose", 0, "l", 40, k === 1 && p > 0.48 ? C.power : C.ink);
  },
};
