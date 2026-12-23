// E074: the fuel goes from the two wing tanks to the nozzles, unit by unit, in the order of the handbook's fuel system description.
import { cl, seg, segLin, lerp, alpha, mix, label, line, path, rr, PI2 } from "../kit.js";
// unit: [x, y] on the stage (shares), when the fuel reaches it
const U = { sel: [0.5, 0.285, 0.15], res: [0.81, 0.47, 0.3], aux: [0.5, 0.47, 0.43], shut: [0.19, 0.47, 0.53], str: [0.19, 0.74, 0.64], eng: [0.5, 0.74, 0.73], fcu: [0.81, 0.74, 0.8], dis: [0.81, 0.91, 0.87], noz: [0.3, 0.91, 0.93] };
const NAME = { sel: "المنتقي", res: "الخزان الاحتياطي", aux: "المضخة الإضافية", shut: "صمام القطع", str: "المصفاة", eng: "مضخة المحرك", fcu: "وحدة الوقود والهواء", dis: "صمام التوزيع", noz: "الفوهات" };
const ORDER = ["sel", "res", "aux", "shut", "str", "eng", "fcu", "dis", "noz"];
export default {
  id: "fuel_flow", kind: "flow", dur: 20,
  labels: { "الخزان الأيسر": "Left tank", "الخزان الأيمن": "Right tank", "المنتقي": "Selector", "الخزان الاحتياطي": "Reservoir tank", "المضخة الإضافية": "Auxiliary pump", "صمام القطع": "Shutoff valve", "المصفاة": "Strainer", "مضخة المحرك": "Engine pump", "وحدة الوقود والهواء": "Fuel/air unit", "صمام التوزيع": "Distribution valve", "الفوهات": "Nozzles", "الجدار الناري": "Firewall" },
  facts: [],
  draw(g, W, H, p, C, env) {
    const X = (x) => W / 2 + (x - 0.5) * Math.min(W, H * 1.75), Y = (y) => y * H, z = Math.min(W / 358, H / 330), r = cl(17 * z, 14, 26), fs = cl(12.5 * z, 11, 15), c = C.fuel, at = (k) => [X(U[k][0]), Y(U[k][1])];
    // which unit the fuel is at now
    let now = ""; for (const k of ORDER) if (p >= U[k][2] - 0.001) now = k;
    // a pipe: grey until the fuel comes, then filled up to its front, with drops moving along
    const pipe = (pts, a, b) => { line(g, pts, C.line, 5 * z); const u = segLin(p, a, b); if (u <= 0) return; const q = path(pts); line(g, q.part(0, u), alpha(c, 0.55), 5 * z);
      const n = Math.max(1, Math.round(q.len / (26 * z))); for (let i = 0; i < n; i++) { const v = (i / n + (p * 420 * z / q.len)) % 1; if (v > u) continue; const m = q.at(v); g.fillStyle = mix(c, C.ink, 0.45); g.beginPath(); g.arc(m.x, m.y, 2.1 * z, 0, PI2); g.fill(); } };
    // the firewall: what is under it sits in the engine compartment
    const fy = Y(0.632); line(g, [[X(0.02), fy], [X(0.98), fy]], alpha(C.muted, 0.6), 1.3, { dash: [6, 5] });
    // the wings and their tanks
    const tw = X(0.40) - X(0.03), th = Y(0.115), ty = Y(0.03), lvl = 0.86 - 0.1 * p;
    for (const [x0, nm] of [[X(0.03), "الخزان الأيسر"], [X(0.6), "الخزان الأيمن"]]) {
      rr(g, x0, ty, tw, th, 9); g.fillStyle = C.panel; g.fill(); g.save(); g.clip(); g.fillStyle = alpha(c, 0.42); g.fillRect(x0, ty + th * (1 - lvl), tw, th * lvl); g.restore(); rr(g, x0, ty, tw, th, 9); g.lineWidth = p < U.sel[2] ? 2.2 : 1.4; g.strokeStyle = p < U.sel[2] ? C.accent : C.muted; g.stroke();
      label(g, env.t(nm), x0 + tw / 2, ty + th / 2, { s: fs, w: 600, c: C.ink, mw: tw - 10 }); }
    const S = at("sel"); for (const s of [-1, 1]) pipe([[X(0.5 + s * 0.27), ty + th], [X(0.5 + s * 0.27), Y(0.215)], [S[0] + s * r * 0.6, Y(0.215)], [S[0] + s * r * 0.45, S[1] - r * 0.6]], 0.02, U.sel[2]);
    const link = (a, b, mid) => { const A = at(a), B = at(b); pipe([A, ...(mid ? mid(A, B) : []), B], U[a][2] + 0.03, U[b][2]); };
    link("sel", "res", (A, B) => [[B[0], A[1]]]); link("res", "aux"); link("aux", "shut"); link("shut", "str"); link("str", "eng"); link("eng", "fcu"); link("fcu", "dis");
    const D = at("dis"), nx = [0.16, 0.27, 0.38, 0.49].map(X), ny = Y(0.905); pipe([D, [nx[3], D[1]], [nx[0], D[1]]], U.dis[2] + 0.02, U.noz[2]);
    // the units
    for (const k of ORDER) { const [x, y] = at(k), on = p >= U[k][2] - 0.001, me = k === now, e = me ? C.accent : on ? C.ink : C.muted, f = on ? alpha(c, 0.4) : C.panel; g.lineWidth = me ? 2.4 : 1.5; g.strokeStyle = e; g.fillStyle = C.panel;
      const disc = (q = r) => { g.beginPath(); g.arc(x, y, q, 0, PI2); g.fillStyle = C.panel; g.fill(); g.fillStyle = f; g.fill(); g.stroke(); }, box = (w, h) => { rr(g, x - w / 2, y - h / 2, w, h, 5); g.fillStyle = C.panel; g.fill(); g.fillStyle = f; g.fill(); g.stroke(); };
      if (k === "sel") { disc(); line(g, [[x, y + r * 0.35], [x, y - r * 0.62]], e, 3.4 * z); g.beginPath(); g.arc(x, y + r * 0.35, 3 * z, 0, PI2); g.fillStyle = e; g.fill(); }
      else if (k === "res") { rr(g, x - r * 1.25, y - r * 0.8, r * 2.5, r * 1.6, 7); g.fillStyle = C.panel; g.fill(); g.save(); g.clip(); const l = segLin(p, U.res[2], U.res[2] + 0.07); g.fillStyle = alpha(c, 0.5); g.fillRect(x - r * 1.25, y + r * 0.8 - r * 1.6 * l, r * 2.5, r * 1.6 * l); g.restore(); rr(g, x - r * 1.25, y - r * 0.8, r * 2.5, r * 1.6, 7); g.strokeStyle = e; g.stroke(); }
      else if (k === "aux" || k === "eng") { disc(); const a = k === "eng" && on ? p * 60 : 0; g.save(); g.translate(x, y); g.rotate(a); for (let i = 0; i < 4; i++) { g.rotate(PI2 / 4); line(g, [[r * 0.15, 0], [r * 0.68, 0]], e, 2.6 * z); } g.restore(); }
      else if (k === "shut") { box(r * 2, r * 1.5); g.beginPath(); g.moveTo(x - r * 0.7, y - r * 0.45); g.lineTo(x - r * 0.7, y + r * 0.45); g.lineTo(x + r * 0.7, y - r * 0.45); g.lineTo(x + r * 0.7, y + r * 0.45); g.closePath(); g.fillStyle = e; g.fill(); }
      else if (k === "str") { box(r * 1.5, r * 1.8); for (let i = -2; i <= 2; i++) line(g, [[x + i * r * 0.26, y - r * 0.55], [x + i * r * 0.26, y + r * 0.2]], e, 1.1); line(g, [[x - r * 0.75, y + r * 0.42], [x + r * 0.75, y + r * 0.42]], e, 1.4); }
      else if (k === "fcu") { box(r * 2.1, r * 1.6); g.beginPath(); g.ellipse(x, y, r * 0.55, r * 0.55, 0, 0, PI2); g.strokeStyle = e; g.stroke(); line(g, [[x - r * 0.38, y + r * 0.38], [x + r * 0.38, y - r * 0.38]], e, 2.4 * z); }
      else if (k === "dis") disc(r * 0.72);
      else for (const q of nx) { g.beginPath(); g.moveTo(q - 5 * z, ny - 1); g.lineTo(q + 5 * z, ny - 1); g.lineTo(q, ny + 11 * z); g.closePath(); g.fillStyle = on ? c : C.panel; g.fill(); g.strokeStyle = e; g.stroke();
        if (on) for (let i = 0; i < 3; i++) { const v = (p * 26 + i / 3) % 1; g.fillStyle = alpha(c, 1 - v); g.beginPath(); g.arc(q + (i - 1) * 5 * z * v, ny + (12 + v * 12) * z, 1.4 * z, 0, PI2); g.fill(); } }
      const o = { s: fs, w: me ? 700 : 500, c: me ? C.accent : on ? C.ink : C.muted, bg: alpha(C.bg, 0.85), mw: Math.min(W * 0.3, 150) };
      if (k === "sel") label(g, env.t(NAME[k]), x - r - 8, y + 4, { ...o, a: "right" }); else if (k === "dis") { const y1 = y + r * 0.72 + fs * 0.85; if (y1 + fs * 0.8 < H) label(g, env.t(NAME[k]), x, y1, o); else label(g, env.t(NAME[k]), x - r * 0.72 - 9, y + fs * 0.45, { ...o, a: "right" }); }   /* a low stage: beside it, not under it */ else if (k === "noz") label(g, env.t(NAME[k]), (nx[1] + nx[2]) / 2, ny - fs * 1.25, o); else label(g, env.t(NAME[k]), x, y + (k === "str" ? r * 0.9 : r) + fs * 0.85, o); }
    label(g, env.t("الجدار الناري"), X(0.5), fy, { s: Math.max(11, fs - 1), c: C.muted, bg: C.bg });
  },
};
