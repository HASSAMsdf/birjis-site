// The 3D cockpit's moving parts (cockpit3d.js instances them and moves them by sys.sw / sys.out): the shapes of the knobs, breakers,
// switches, levers and caps, the control wheels and the pedals, and the still pieces that stand round them (collars, frames, brackets).
// The wheel and the pedal also have boxes (yokeParts, pedalParts): what a tap picks and what hides another control; they cover the
// drawn shape. The looks come from the photograph of the panel (172S NAV III information manual, Figure 7-2) and Figure 7-1 (the
// pedals); the sizes are rows of data/c172s-training-values.json, passed in, and the bevels and ribs here are drawing only.
// `hi` = the drawing's detail: true on a computer or a tablet, false on a phone (fewer sides, no fine ribs).
import * as THREE from "three";
import { GB, SB, prim, lin, M, T, S, RX, RZ, mul, basisM, D2R, softPoly } from "./geo3d.js";
import { isToggle } from "./toggles.js";
import { handlePivot } from "./layout.js";
import { CORNER } from "./yokegeo.js";

const TAU = 2 * Math.PI, grey = (k) => [k, k, k];
const PAINT = { wheel: "#1a1b1d", pad: "#45464a", cap: "#26272a", chrome: "#aeb2b8", black: "#101113", line: "#dfe0dc", bezel: "#141518", steel: "#6f737a", bar: "#3d4046", pedal: "#4b4e54", rib: "#7d8188",
  tip: "#ecece8", red: "#a81d17", redDark: "#6d110e", redTop: "#c2382f", paddle: "#d3d4d0", rubber: "#16171a", mic: "#17181a", grille: "#8f9296", cord: "#131417", handle: "#dcdcd7" };
const C = Object.fromEntries(Object.entries(PAINT).map(([k, h]) => [k, lin(h)]));

// a knurled side: every second point of the ring stands in by `d`
const knurl = (d, rings) => (j, i) => (rings.includes(i) && j % 2 ? 1 - d : 1);
const sphere = (r, z, n = 8, a0 = -Math.PI / 2) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((Math.PI / 2 - a0) * i) / n; return [Math.max(0, Math.cos(a) * r), z + Math.sin(a) * r]; });

// unit kinds: knob (z 0..1, r 0.5, fine knurl), wheel (axis x, r 0.5, ribbed), breaker (z −0.5..0.5, its white collar below 0), shaft (r 0.5, z 0..1),
// box, lamp disc, throttle and mixture (r 0.5, z 0..1), paddle (x ±0.5, y ±0.5, z 0..1), mic (x, y ±0.5, z 0..1); the bat handle in metres
export const KIND_GEO = {
  knob: (hi = true) => { const n = hi ? 32 : 16, b = new SB(); b.lathe([[0.485, 0], [0.485, 0.78], [0.45, 0.92], [0.4, 0.985], [0, 1]], (i, j) => grey(i === 4 ? 0.9 : i >= 2 ? 1 : j % 2 ? 0.62 : 1), { seg: n, crease: 200, ripple: knurl(0.055, [0, 1]) }); return b.geometry(); },
  wheel: (hi = true) => {
    // the trim wheel: a narrow rim with raised finger ribs across it and flat sides (Figure 7-2, item 28)
    const ribs = 22, per = hi ? 4 : 2, n = ribs * per, b = new SB(), rib = (j) => (hi ? [1, 1, 0.94, 0.94][j % 4] : j % 2 ? 0.94 : 1);
    b.lathe([[0.0, -0.5], [0.36, -0.5], [0.4, -0.34], [0.465, -0.34], [0.5, -0.2], [0.5, 0.2], [0.465, 0.34], [0.4, 0.34], [0.36, 0.5], [0.0, 0.5]],
      (i, j) => grey(i > 2 && i < 7 ? (rib(j) < 1 ? 0.45 : 1) : 0.6), { seg: n, crease: 40, ripple: (j, i) => (i > 2 && i < 7 ? rib(j) : 1) });
    const g = b.geometry(); g.rotateY(Math.PI / 2); return g;
  },
  breaker: (hi = true) => { const b = new SB(), n = hi ? 14 : 8; b.lathe([[0.4, -0.5], [0.4, 0]], grey(0.92), { seg: n }); b.lathe([[0.4, 0], [0.5, 0.02], [0.5, 0.36], [0.42, 0.48], [0.34, 0.5], [0, 0.45]], (i) => grey(i > 3 ? 0.11 : i === 3 ? 0.2 : 0.07), { seg: n, crease: 60 }); return b.geometry(); },
  shaft: (hi = true) => new SB().lathe([[0.5, 0], [0.5, 1]], grey(1), { seg: hi ? 18 : 10 }).geometry(),
  mark: () => prim(new THREE.BoxGeometry(1, 1, 1)),
  lamp: () => new THREE.CircleGeometry(0.5, 20),
  // the bat handle of a small switch, from its ball joint at z = 0 (metres; L long, D its end)
  toggle: (hi = true, [L, D]) => { const b = new SB(), r = D / 2, z = L - r; b.lathe([[0.0021, 0], [0.0021, L * 0.3], [r * 0.78, z - r * 0.7], ...sphere(r, z, hi ? 6 : 4, -0.7)], (i) => (i >= 2 ? C.tip : C.chrome), { seg: hi ? 20 : 14, crease: 200 }); return b.geometry(); },
  // the throttle: a smooth round knob on a neck; the mixture: a red knob with raised points round its rim and the lock button in its end
  throttle: (hi = true) => new SB().lathe([[0.2, 0], [0.2, 0.2], [0.3, 0.3], [0.43, 0.4], [0.49, 0.5], [0.5, 0.6], [0.495, 0.76], [0.455, 0.88], [0.37, 0.95], [0.2, 0.99], [0, 1]], grey(1), { seg: hi ? 32 : 22, crease: 200 }).geometry(),
  mixture: (hi = true) => {
    const pts = 14, per = hi ? 4 : 2, b = new SB(), wave = (j) => (hi ? [1, 0.985, 0.94, 0.985][j % 4] : j % 2 ? 0.95 : 1), n = pts * per;
    b.lathe([[0.18, 0], [0.18, 0.22], [0.42, 0.28], [0.5, 0.36], [0.5, 0.62], [0.45, 0.7], [0.37, 0.72]], (i, j) => (i < 2 ? C.black : i > 1 && i < 5 && wave(j) < 0.96 ? C.redDark : C.red), { seg: n, crease: 50, ripple: (j, i) => (i > 1 && i < 6 ? wave(j) : 1) });
    b.lathe([[0.37, 0.72], [0.31, 0.66], [0.31, 0.72]], C.redDark, { seg: n / per * 2 }); b.lathe([[0.31, 0.66], [0.31, 0.93], [0.27, 1], [0, 1]], (i) => (i > 1 ? C.redTop : C.red), { seg: hi ? 28 : 14, crease: 60 });
    return b.geometry();
  },
  // the flap switch's paddle: a flat plate that widens towards the pilot, its edge rounded
  paddle: (hi = true) => { const b = new SB(), q = softPoly([[-0.34, 0], [0.34, 0], [0.5, 1], [-0.5, 1]], [0.02, 0.02, 0.14, 0.14], hi ? 4 : 2); b.at(RX(Math.PI / 2), (g) => g.layers(q, [{ z: -0.5, in: 0.05 }, { z: -0.32, in: 0 }, { z: 0.32, in: 0 }, { z: 0.5, in: 0.05 }], C.paddle)); return b.geometry(); },
  // the hand microphone: a tapered case, its grille below and its name plate dark (Figure 7-2, item 23)
  mic: (hi = true) => {
    const b = new SB(), q = softPoly([[-0.3, -0.5], [0.3, -0.5], [0.5, 0.36], [0.42, 0.5], [-0.42, 0.5], [-0.5, 0.36]], 0.09, hi ? 3 : 1);
    b.layers(q, [{ z: 0, in: 0.05 }, { z: 0.12, in: 0 }, { z: 0.72, in: 0 }, { z: 0.93, in: 0.05 }, { z: 1, in: 0.14 }], C.mic);
    b.at(T(0, 0, 1), (g) => g.quad([-0.16, -0.42, 0.012], [0.16, -0.42, 0.012], [0.23, 0.02, 0.012], [-0.23, 0.02, 0.012], C.grille)); for (const x of [-0.12, 0.12]) b.at(T(x, 0.4, 1), (g) => g.lathe([[0.03, 0], [0.03, 0.02], [0, 0.025]], C.chrome, { seg: 8 }));
    return b.geometry();
  },
};
// a face with bevelled edges and a height that changes along y: the painted keys (flat) and the rockers (a shallow valley, its two halves flat);
// x, y ±0.5, z 0..1, uv 0..1 over the face (the instanced uvRect picks the painted rect), the sides sample just inside the face's edge
function faceGeometry(ys, zs, bx, bz) {
  const gb = new GB({ uv: true }), e = 0.05, uv = (x, y) => [Math.min(1 - e, Math.max(e, x + 0.5)), Math.min(1 - e, Math.max(e, y + 0.5))], full = (x, y) => [x + 0.5, y + 0.5], q = (a, b, c, d, k, f) => gb.quad(a, b, c, d, grey(k), [a, b, c, d].map((p) => f(p[0], p[1])));
  for (let i = 0; i < ys.length - 1; i++) {
    const y0 = ys[i], y1 = ys[i + 1], z0 = zs[i], z1 = zs[i + 1], x = 0.5 - bx, edge = i === 0 || i === ys.length - 2;
    q([-x, y0, z0], [x, y0, z0], [x, y1, z1], [-x, y1, z1], edge ? 0.85 : 1, full);
    for (const s of [1, -1]) { const A = [s * x, y0, z0], B = [s * 0.5, y0, z0 - bz], D = [s * 0.5, y1, z1 - bz], E = [s * x, y1, z1], F = [s * 0.5, y0, 0], H = [s * 0.5, y1, 0]; if (s > 0) { q(A, B, D, E, 0.85, uv); q(B, F, H, D, 0.6, uv); } else { q(E, D, B, A, 0.85, uv); q(D, H, F, B, 0.6, uv); } }
  }
  const n = ys.length - 1, X = 0.5 - bx, end = (y, z, s) => { const p = [[-0.5, y, 0], [0.5, y, 0], [0.5, y, z - bz], [X, y, z], [-X, y, z], [-0.5, y, z - bz]]; gb.poly(s < 0 ? p : p.reverse(), grey(0.6), p.map((v) => uv(v[0], v[1]))); };
  end(ys[0], zs[0], -1); end(ys[n], zs[n], 1);
  return gb.geometry();
}
export const capGeometry = () => faceGeometry([-0.5, -0.45, 0.45, 0.5], [0.84, 1, 1, 0.84], 0.035, 0.16);
export const ROCK = { end: 1, mid: 0.55, y: 0.46 };   // a rocker's face: its height at the ends and in the middle, where the end's edge starts
export const rockerGeometry = () => faceGeometry([-0.5, -ROCK.y, 0, ROCK.y, 0.5], [0.88, ROCK.end, ROCK.mid, ROCK.end, 0.88], 0.04, 0.1);

// ---- the control wheel (yokegeo.js wheelOf): x right, y up, z towards the pilot, from the shaft's axis
const AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const mir = (s) => (p) => [p[0] * s, p[1], p[2]];
// the cap's frame on one side: its axes as columns, right-handed on both sides
const capM = (w, s) => { const f = mir(s), c = f(w.cap.c), n = f(w.cap.n), u = f(w.cap.u), r = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]]; return basisM({ p: c, right: r, up: u, n }); };
const rowM = (w, s) => mul(capM(w, s), T(0, w.cap.h / 2 - 0.0012 * w.k, 0), RX(-45 * D2R), T(0, 0.0058 * w.k, -0.0072 * w.k)), rowSize = (w) => [w.cap.w - 0.001 * w.k, 0.0128 * w.k, 0.0146 * w.k];   // behind the cap's upper edge, where the thumb and the finger switches sit
const lipPath = (w) => { const { c, r } = w.hook, e = w.path[0].p, m = w.path[1].p, q = (x, y, a) => ({ p: [x, y, c[2]], a, b: a * 0.92 }); return [q(e[0] - r * 0.15, e[1] - r * 0.1, r), q(c[0] + r * 0.12, c[1] + r * 0.3, r * 0.98), q(c[0] - r * 0.05, c[1] - r * 0.35, r * 0.82), q((c[0] + m[0]) / 2, m[1] - r * 0.35, r * 0.72), q(m[0] + r * 0.2, m[1] - r * 0.7, r * 0.6)]; };
// the bar's sections from the right corner to the housing: { x, top, bot, z, b, in } (the grip's foot stands in the first ones)
function barRows(w) {
  const e = w.path[CORNER], k = w.k, X = e.p[0] + e.a, at = (x, up, dn, i) => ({ x, top: e.p[1] + e.a * up, bot: e.p[1] - e.a * dn, z: e.p[2], b: e.b, in: i * k });
  return [at(X, 0.55, 0.45, 0.003), at(X - 0.0011 * k, 0.6, 0.56, 0.0012), at(X - 0.0042 * k, 0.6, 0.72, 0), ...w.path.slice(CORNER + 1).map((q) => ({ x: q.p[0], top: q.p[1] + q.a, bot: q.p[1] - q.a, z: q.p[2], b: q.b, in: 0 }))];
}
// the points of a curve through the stations, `n` for each step between them
const smooth = (pts, n) => { const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))], out = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n; out.push([0, 1].map((k) => { const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); })); } out.push(pts.at(-1)); return out; };
export function yokeGeometry(w, hi = true) {
  const b = new SB(), k = w.k, H = w.housing, q = hi ? 3 : 1;
  for (const s of [1, -1]) {
    const f = mir(s);
    b.tube(w.path.slice(0, CORNER + 1).map((q2, i) => ({ ...q2, p: f(q2.p), e: i < 3 ? 2.3 : i < 5 ? 2.5 : 3 })), C.wheel, { seg: hi ? 14 : 8, steps: hi ? 3 : 2, caps: [false, false] });
    // the head of the grip: it widens to the flat cap that looks at the pilot, a rim round the cap
    const cw = w.cap.w, ch = w.cap.h, o = softPoly([[-cw / 2, -ch / 2], [cw / 2, -ch / 2], [cw / 2, ch / 2], [-cw / 2, ch / 2]], 0.0045 * k, hi ? 4 : 2);
    b.at(capM(w, s), (g) => {
      g.layers(o, [{ z: -0.026 * k, in: 0.0045 * k }, { z: -0.014 * k, in: 0.0015 * k }, { z: -0.004 * k, in: -0.0008 * k }, { z: -0.001 * k, in: -0.0004 * k }, { z: 0, in: 0.0012 * k }], C.wheel, { caps: [false, false] });
      g.layers(o, [{ z: 0, in: 0.0012 * k }, { z: -0.0008 * k, in: 0.0018 * k }], C.black, { caps: [false, false] });
      g.layers(o, [{ z: -0.0008 * k, in: 0.0018 * k }, { z: 0.0006 * k, in: 0.0024 * k }], C.cap, { caps: [false, true] });
    });
    b.at(rowM(w, s), (g) => g.rbox(...rowSize(w), 0.003 * k, C.wheel, hi ? 2 : 1));
    // the finger rest under the cap: a lip that leaves the head on the inner side and comes back to the grip
    b.tube(lipPath(w).map((p) => ({ ...p, p: f(p.p) })), C.wheel, { seg: hi ? 12 : 8, steps: hi ? 4 : 2, caps: [false, false] });
  }
  // the bar: a flat blade from corner to corner, its lower edge a shallow bow, its outer corners short and firm
  const half = barRows(w), right = half.slice().reverse(), rows = [...half.map((r) => ({ ...r, x: -r.x })), ...right], cut = (r) => softPoly([[r.bot, r.z - r.b], [r.top, r.z - r.b], [r.top, r.z + r.b], [r.bot, r.z + r.b]], 0.0042 * k, hi ? 3 : 1)(r.in).map(([y, z]) => [r.x, y, z]);
  const pole = (r) => { const c = [r.x, (r.top + r.bot) / 2, r.z]; return cut(r).map(() => c); };
  b.grid(rows.map(cut), C.wheel); b.grid([pole(rows[0]), cut(rows[0])], C.wheel); b.grid([cut(rows.at(-1)), pole(rows.at(-1))], C.wheel);
  // the body round the padded centre, widening down into the bar
  const web = (hi ? smooth(w.web, 3) : w.web).slice().reverse(), z0 = H.back + 0.003 * k, z1 = H.front - 0.01 * k, slab = ([x, y]) => softPoly([[z0, -x], [z1, -x], [z1, x], [z0, x]], 0.005 * k, hi ? 3 : 1)(0).map(([z, u]) => [u, y, z]);
  b.grid(web.map(slab), C.wheel); { const t = web.at(-1); b.grid([slab(t), slab(t).map(() => [0, t[1], (z0 + z1) / 2])], C.wheel); }
  // the padded centre: a bevelled body, a rim, a groove and the raised pad
  const L = softPoly([[-H.wBottom / 2, H.bottom], [H.wBottom / 2, H.bottom], [H.wLow / 2, H.low], [H.wTop / 2, H.top], [-H.wTop / 2, H.top], [-H.wLow / 2, H.low]], [0.005, 0.005, 0.012, 0.008, 0.008, 0.012].map((r) => r * k), q);
  const F = H.front, d = (x) => x * k;
  b.layers(L, [{ z: H.back, in: d(0.009) }, { z: H.back + d(0.004), in: d(0.0035) }, { z: H.back + d(0.014), in: d(0.0006) }, { z: F - d(0.005), in: 0 }, { z: F - d(0.0012), in: d(0.0004) }, { z: F, in: d(0.0014) }, { z: F - d(0.0002), in: d(0.0026) }, { z: F - d(0.0022), in: d(0.0032) }], C.wheel, { caps: [true, false] });
  // the pad stands in the rim with soft edges, dark where it meets it
  b.layers(L, [{ z: F - d(0.0022), in: d(0.0032) }, { z: F + d(0.0006), in: d(0.0042) }, { z: F + d(0.0022), in: d(0.0066) }, { z: F + d(0.003), in: d(0.0115) }, { z: F + d(0.0034), in: d(0.018) }], (i) => (i ? C.pad : C.black), { caps: [false, true] });
  // the oval plate on the pad: a bright rim round a dark face, nothing written on it
  b.at(mul(T(0, w.plate.y, F + d(0.0036)), S(w.plate.w, w.plate.h, 1)), (g) => { g.lathe([[0.5, d(-0.003)], [0.5, d(0.0004)], [0.485, d(0.0011)], [0.455, d(0.0012)], [0.435, d(0.0005)]], C.chrome, { seg: hi ? 36 : 18, crease: 60 }); g.lathe([[0.435, d(0.0005)], [0.25, d(0.0009)], [0, d(0.001)]], C.bar, { seg: hi ? 36 : 18 }); });
  // the boss the shaft enters
  b.at(T(0, 0, H.back), (g) => g.lathe([[0.0155 * k, -0.014 * k], [0.0175 * k, -0.012 * k], [0.0185 * k, 0.004 * k]], C.black, { seg: hi ? 22 : 12, crease: 200 }));
  return b.geometry();
}
// the boxes of the wheel for a tap and for what it hides (the space between the grips stays open)
function beamPart(a, b, t, tz = t) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), z = d.map((x) => x / L);
  let x = Math.abs(z[2]) < 0.9 ? [z[1], -z[0], 0] : [1, 0, 0]; const lx = Math.hypot(...x); x = x.map((q) => q / lx);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return { c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], s: [t, tz, L], ax: [x, y, z] };
}
export function yokeParts(w) {
  const H = w.housing, k = w.k, out = [{ c: [0, (H.top + H.bottom) / 2, (H.back - 0.014 * k + H.front + 0.004 * k) / 2], s: [Math.max(H.wTop, H.wLow), H.top - H.bottom, H.front - H.back + 0.018 * k], ax: AX }];
  const at = (i) => w.path[Math.min(w.path.length - 1, i)], spans = [[0, 2], [2, 4], [4, 5], [5, 7], [7, w.path.length - 1]];
  // the body round the padded centre: down to where it flares, and its feet on the bar
  { const e = w.web, z0 = H.back + 0.003 * k, z1 = H.front - 0.01 * k, box = (x0, x1, y0, y1) => out.push({ c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], s: [x1 - x0, y1 - y0, z1 - z0], ax: AX }), f = e[e.length - 3]; box(-f[0], f[0], f[1], e[0][1]); for (const s of [1, -1]) { const a = s * f[0] * 0.8, c = s * e.at(-1)[0]; box(Math.min(a, c), Math.max(a, c), e.at(-1)[1], f[1]); } }
  for (const s of [1, -1]) {
    const f = mir(s), m = capM(w, s), e = m.elements, u = [e[4], e[5], e[6]], n = [e[8], e[9], e[10]], r = [e[0], e[1], e[2]];
    for (const [i, j] of spans) {
      const list = w.path.slice(i, j + 1), a = at(i).p, b = at(j).p, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      // the straight box from the first to the last station, wide enough for the bend and the thickest section between them
      let lo = Infinity, hi = -Infinity; for (const q of list) { const o = (q.p[0] - a[0]) * nx[0] + (q.p[1] - a[1]) * nx[1]; lo = Math.min(lo, o - q.a); hi = Math.max(hi, o + q.a); }
      const mid = (lo + hi) / 2, B = beamPart(f([a[0] + nx[0] * mid, a[1] + nx[1] * mid, a[2]]), f([b[0] + nx[0] * mid, b[1] + nx[1] * mid, b[2]]), hi - lo + 0.001 * k, 2 * Math.max(...list.map((q) => q.b)) + 0.004 * k); B.s[2] += (i >= 4 && i < 7 ? 0.014 : 0.006) * k; out.push(B);
    }
    const c = f(w.cap.c), z0 = -0.027 * k, z1 = 0.001 * k; out.push({ c: c.map((x, i) => x + (n[i] * (z0 + z1)) / 2), s: [w.cap.w + 0.002 * k, w.cap.h + 0.002 * k, z1 - z0], ax: [r, u, n] });
    const m2 = rowM(w, s).elements, col = (i) => [m2[i], m2[i + 1], m2[i + 2]]; out.push({ c: col(12), s: rowSize(w), ax: [col(0), col(4), col(8)] });
    const lip = lipPath(w), lo = [0, 1, 2].map((i) => Math.min(...lip.map((p) => p.p[i] - (i < 2 ? p.a : p.b)))), hi = [0, 1, 2].map((i) => Math.max(...lip.map((p) => p.p[i] + (i < 2 ? p.a : p.b))));
    out.push({ c: f(lo.map((x, i) => (x + hi[i]) / 2)), s: lo.map((x, i) => hi[i] - x + 0.001 * k), ax: AX });
  }
  return out;
}
// the ribbed hose from the panel to the wheel, along z 0..1 (metres across), hanging a little
export function cordGeometry(d, hi = true) {
  const ribs = hi ? 26 : 12, seg = hi ? 8 : 6, rows = [];
  for (let i = 0; i <= ribs * 2; i++) { const t = i / (ribs * 2), r = (d / 2) * (i % 2 ? 1 : 0.78), y = -0.028 * Math.sin(Math.PI * t); rows.push(Array.from({ length: seg }, (_, j) => { const a = (TAU * j) / seg; return [Math.cos(a) * r, y + Math.sin(a) * r, t]; })); }
  return new SB().grid(rows, (i) => (i % 2 ? C.cord : C.black)).geometry();
}

// ---- a pedal: hinge at the plate's bottom (x right, y up the plate, z towards the pilot); its arm to the rudder bar is a shaft of its own.
// The plate is narrower in the middle, as the drawing of the rudder system shows it (Figure 7-1); ribs across its face
export function pedalParts(w, h) { return [{ c: [0, h / 2 - 0.003, -0.001], s: [w, h + 0.008, 0.02], ax: AX, pick: true }]; }   // with the hinge tube under the plate
export function pedalGeometry(w, h, hi = true) {
  const b = new SB(), q = softPoly([[-w * 0.46, 0], [w * 0.46, 0], [w * 0.4, h * 0.48], [w * 0.5, h * 0.94], [w * 0.36, h], [-w * 0.36, h], [-w * 0.5, h * 0.94], [-w * 0.4, h * 0.48]], [0.008, 0.008, 0.05, 0.01, 0.012, 0.012, 0.01, 0.05], hi ? 4 : 2);
  b.layers(q, [{ z: -0.005, in: 0.003 }, { z: -0.003, in: 0 }, { z: 0.002, in: 0 }, { z: 0.0045, in: 0.0025 }], C.pedal);
  const half = (y) => w * (y < h * 0.48 ? 0.46 - 0.06 * (y / (h * 0.48)) : 0.4 + 0.1 * ((y - h * 0.48) / (h * 0.46)));
  for (const f of [0.14, 0.29, 0.44, 0.59, 0.74, 0.88]) b.at(T(0, h * f, 0.0055), (g) => g.rbox(2 * half(h * f) - 0.012, 0.0065, 0.0055, 0.0018, C.rib, 1));
  b.at(mul(T(-w * 0.42, 0.001, -0.004), new THREE.Matrix4().makeRotationY(Math.PI / 2)), (g) => g.lathe([[0, 0], [0.0065, 0], [0.0065, w * 0.84], [0, w * 0.84]], C.steel, { seg: hi ? 12 : 7 }));   // the hinge tube
  return b.geometry();
}

// ---- the fuel selector's handle: a long light pointer with a short tail over its hub (unit: the dial's width; it points up)
export function selectorGeometry(hi = true) {
  const b = new SB(), q = softPoly([[-0.14, -0.3], [0.14, -0.3], [0.17, 0], [0.09, 0.4], [0, 0.5], [-0.09, 0.4], [-0.17, 0]], [0.06, 0.06, 0.12, 0.05, 0.02, 0.05, 0.12], hi ? 4 : 2);
  b.lathe([[0.24, 0], [0.24, 0.07], [0.2, 0.1], [0.12, 0.12], [0.12, 0.26]], C.black, { seg: hi ? 24 : 12 });
  b.layers(q, [{ z: 0.24, in: 0.03 }, { z: 0.28, in: 0 }, { z: 0.42, in: 0 }, { z: 0.5, in: 0.035 }], C.handle); b.at(T(0, 0, 0.5), (g) => g.lathe([[0.1, -0.02], [0.1, 0.04], [0.06, 0.07], [0, 0.07]], C.handle, { seg: hi ? 18 : 10 }));
  b.at(T(0, 0.34, 0.505), (g) => g.quad([-0.018, -0.08, 0], [0.018, -0.08, 0], [0.018, 0.1, 0], [-0.018, 0.1, 0], C.black));
  return b.geometry();
}
// ---- the magneto switch's barrel and its key (metres; w: the element's width; the bow's flat side runs with the mark it points at)
export function keyGeometry(w, hi = true) {
  const b = new SB(), r = w * 0.27, bow = w * 0.27;
  b.lathe([[r, 0], [r, 0.0045], [r * 0.88, 0.006], [r * 0.3, 0.0055], [0, 0.0055]], (i) => (i > 2 ? C.steel : C.chrome), { seg: hi ? 28 : 14 });
  b.at(mul(T(0, 0, 0.006), RX(Math.PI / 2), new THREE.Matrix4().makeRotationY(Math.PI / 2)), (g) => {   // the blade and the bow, drawn in the y-z plane and 2.4 mm thick
    const t = 0.0012, o = softPoly([[-0.0032, 0], [0.0032, 0], [0.0032, 0.008], [bow, 0.011], [bow, 0.024], [-bow, 0.024], [-bow, 0.011], [-0.0032, 0.008]], [0, 0, 0.002, 0.006, 0.006, 0.006, 0.006, 0.002], hi ? 4 : 2);
    g.layers(o, [{ z: -t, in: 0.0006 }, { z: -t * 0.5, in: 0 }, { z: t * 0.5, in: 0 }, { z: t, in: 0.0006 }], C.chrome);
    for (const s of [1, -1]) g.at(mul(T(0, 0.0195, s * (t + 0.0001)), s < 0 ? RX(Math.PI) : M()), (h) => h.lathe([[0.0022, 0], [0, 0]], C.black, { seg: 12 }));
  });
  return b.geometry();
}

// ---- the still pieces round the controls, one mesh: collars, frames, rings, the rudder bars, the microphone's bracket and cord
// size: { collar, lock, knob, toggle, bar } = ck.yoke_collar, ck.friction_lock, ck.push_knob, ck.toggle, ck.pedal_arm
export function fixedGeometry({ L, rows, size, hi }) {
  const b = new SB(), sg = hi ? 26 : 14, on = (c, fn) => { const f = L.frame(c); if (f) b.at(basisM(f), (g) => fn(g, f)); };
  const ring = (g, r0, r1, z, col) => g.lathe([[r1, z], [r0, z]], col, { seg: 30 });   // a thin bright line: its corners would show at once
  const frameRing = (g, w, h, t, z, r, col) => { const o = softPoly([[-w / 2 - t, -h / 2 - t], [w / 2 + t, -h / 2 - t], [w / 2 + t, h / 2 + t], [-w / 2 - t, h / 2 + t]], r, hi ? 3 : 1); g.layers(o, [{ z: 0, in: 0 }, { z: z * 0.7, in: 0 }, { z, in: t * 0.3 }, { z, in: t }, { z: 0, in: t }], col, { caps: [false, false] }); };
  for (const c of rows) {
    if (!c.at || L.mountOf(c)) continue; const a = c.art || "";
    if (isToggle(c)) on(c, (g) => { const r = size.toggle[2] / 2; g.lathe([[r, 0], [r, 0.0014], [r * 0.86, 0.0024], [r * 0.56, 0.0024], [r * 0.5, 0.0006], [0, 0.0006]], (i) => (i > 3 ? C.black : C.chrome), { seg: hi ? 24 : 18 }); });
    else if (a.startsWith("rocker")) on(c, (g, f) => frameRing(g, f.w, f.h, 0.0019, 0.0022, 0.002, C.bezel));
    else if (a === "breaker" && hi) on(c, (g, f) => g.lathe([[f.w * 0.47, 0], [f.w * 0.47, 0.0008], [f.w * 0.4, 0.0014], [f.w * 0.36, 0.0014]], C.bezel, { seg: 10 }));
    else if (a.startsWith("pullknob") && c.positions && c.positions.push_pull) on(c, (g) => {
      const red = a === "pullknob_red", D = size.knob[red ? 2 : 0], R = D * 0.55;
      g.lathe([[R, 0], [R, 0.0024], [R * 0.95, 0.0034], [R * 0.86, 0.0034], [R * 0.76, 0.0008], [0.002, 0.0008]], (i) => (i > 3 ? C.black : C.bezel), { seg: hi ? 36 : 26 }); ring(g, R * 0.885, R * 0.925, 0.0036, C.line);
      const [cd, ch] = size.lock;
      if (!red) g.lathe([[cd / 2, 0], [cd / 2, ch * 0.8], [cd * 0.45, ch], [cd * 0.3, ch], [cd * 0.28, ch * 0.7]], (i, j) => (i < 2 && j % 2 ? C.steel : C.chrome), { seg: hi ? 48 : 32, crease: 50, ripple: knurl(0.045, [0, 1]) });   // the friction lock: a round knurled knob at the throttle's base (IM 7-28)
      else g.lathe([[cd * 0.4, 0], [cd * 0.4, ch * 0.5], [cd * 0.3, ch * 0.7], [cd * 0.24, ch * 0.7]], C.black, { seg: sg });
    });
    else if (a.startsWith("pull")) on(c, (g, f) => { const h = a === "pullhandle", r = h ? 0.0062 : Math.min(f.w, f.h) * 0.56; g.at(T(h ? handlePivot(f.w, f.h) : 0, 0, 0), (q) => q.lathe([[r, 0], [r, 0.001], [r * 0.9, 0.0018], [r * 0.7, 0.0018], [r * 0.62, 0.0004]], C.bezel, { seg: hi ? 22 : 12 })); });
    else if (a === "key_switch") on(c, (g, f) => { const r = f.w * 0.37; g.lathe([[r, 0], [r, 0.002], [r * 0.92, 0.0036], [r * 0.76, 0.0036], [r * 0.74, 0.0004]], C.chrome, { seg: hi ? 36 : 18 }); });
    else if (a === "flap_lever") on(c, (g, f) => { for (const s of [-1, 1]) g.at(T(s * f.w * 0.36, 0, 0.0009), (q) => q.rbox(f.w * 0.26, f.h * 0.98, 0.0022, 0.0009, C.bezel, 1)); });
    else if (a === "trim_wheel") on(c, (g, f) => { for (const s of [-1, 1]) g.at(T(s * f.w * 0.49, 0, 0.0008), (q) => q.rbox(f.w * 0.1, f.h * 1.0, 0.003, 0.0009, C.bezel, 1)); });
    else if (a === "fuel_selector") on(c, (g, f) => g.lathe([[f.w * 0.5, 0], [f.w * 0.5, 0.0012], [f.w * 0.47, 0.002], [f.w * 0.44, 0.0008]], C.bezel, { seg: hi ? 40 : 20 }));
    else if (a === "outlet" || a === "jack") on(c, (g, f) => { const r = f.w * 0.5; g.lathe([[r, 0], [r, 0.0014], [r * 0.9, 0.0024], [r * 0.7, 0.0024], [r * 0.66, 0.0004]], a === "jack" ? C.chrome : C.bezel, { seg: hi ? 24 : 12 }); });
    else if (a === "mic") on(c, (g, f) => micStand(g, f, hi));
  }
  // the ring each wheel's shaft comes out of, and the rudder bar of each pair of pedals (Figure 7-1: the pedals stand on arms from it)
  for (let k = 0; k < 2; k++) {
    const y = L.yoke(k), p = L.pedals(k), [cd, ch] = size.collar; if (!y) continue; const r = cd / 2;
    b.at(T(y.root[0], y.root[1], 0), (g) => g.lathe([[r, 0], [r, ch * 0.45], [r * 0.9, ch * 0.8], [r * 0.66, ch], [r * 0.5, ch]], C.black, { seg: hi ? 32 : 16, crease: 60 }));
    if (p) b.at(mul(T(p.left[0] - p.w * 0.45, size.bar[0], p.left[2] - size.bar[1]), new THREE.Matrix4().makeRotationY(Math.PI / 2)), (g) => g.lathe([[0, 0], [size.bar[2] / 2, 0], [size.bar[2] / 2, p.right[0] - p.left[0] + p.w * 0.9], [0, p.right[0] - p.left[0] + p.w * 0.9]], C.bar, { seg: hi ? 16 : 9 }));
  }
  return b.geometry();
}
// the microphone's bracket and its curled cord (Figure 7-2: from the foot of the microphone the cord goes down thin, coils in a loop to the
// right and climbs beside the pedestal to its plug); x and y in heights of the microphone, off its middle
function micStand(g, f, hi) {
  const w = f.w, h = f.h, R = Math.max(0.0026, h * 0.042), z = R * 1.6;
  g.at(T(0, h * -0.2, 0.0012), (q) => q.rbox(w * 1.12, h * 0.2, 0.0024, 0.001, C.black, 1));
  for (const s of [-1, 1]) g.at(T(s * w * 0.54, h * -0.2, 0.005), (q) => q.rbox(0.002, h * 0.2, 0.0085, 0.0008, C.black, 1));
  g.at(mul(T(h * 0.24, h * 0.5, -0.006), new THREE.Matrix4().makeRotationY(Math.PI / 2)), (q) => q.lathe([[0.0044, 0], [0.0044, h * 0.12], [0.0032, h * 0.15], [0, h * 0.15]], C.black, { seg: 12, crease: 60 }));
  const way = [[0, -0.48, z * 0.7], [-0.03, -0.84, z], [-0.2, -1.12, z], [-0.02, -1.34, z * 1.15], [0.22, -1.42, z * 1.3], [0.43, -1.24, z * 1.2], [0.5, -0.8, z], [0.47, -0.12, z * 0.6], [0.41, 0.22, 0], [0.38, 0.5, -0.006]];
  const line = new THREE.CatmullRomCurve3(way.map((p) => new THREE.Vector3(p[0] * h, p[1] * h, p[2]))), turns = hi ? 30 : 14, per = hi ? 6 : 4, n = turns * per, t0 = 0.24, t1 = 0.8, fr = line.computeFrenetFrames(n), path = [];
  for (let i = 0; i <= n; i++) { const t = i / n, p = line.getPointAt(t), k = Math.max(0, Math.min(1, Math.min(t - t0, t1 - t) / 0.04)), a = TAU * turns * t; p.addScaledVector(fr.normals[i], Math.cos(a) * R * k).addScaledVector(fr.binormals[i], Math.sin(a) * R * k); path.push(p); }
  const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), n, Math.max(0.0011, R * 0.36), hi ? 4 : 3), nn = tube.toNonIndexed(), P = nn.attributes.position, N = nn.attributes.normal; tube.dispose();
  for (let i = 0; i < P.count; i++) { g.P.push(P.getX(i), P.getY(i), P.getZ(i)); g.N.push(N.getX(i), N.getY(i), N.getZ(i)); g.C.push(...C.cord); } nn.dispose();
}

export const partMatrix = (p) => { const m = M().makeBasis(new THREE.Vector3(...p.ax[0]), new THREE.Vector3(...p.ax[1]), new THREE.Vector3(...p.ax[2])); m.setPosition(p.c[0], p.c[1], p.c[2]); return m; };
export const posOnly = (g) => { const n = new THREE.BufferGeometry(); n.setAttribute("position", (g.index ? g.toNonIndexed() : g).attributes.position.clone()); return n; };
