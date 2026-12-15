// The fine detail of the Cessna's painted skin without one more triangle: panel joints, rivet rows, the cowl's fasteners, the inspection
// plates under the wing and the beaded skins of the control surfaces. All of it is painted in code on a canvas once at load (no image
// file) as one colour map and one normal map. The model has no texture coordinates (model.js stays plain position + normal for the
// app's older three.js), so they are laid out here from the rest pose: the body is unrolled round its own middle line, the wing is seen
// from above and from below, the tailplane from above, the fin from the side; left and right share one picture. The rows sit where the
// structure of the model really is: every rib, spar, frame and stringer of the X-ray view is projected through the same layout.
import * as THREE from "three";
import TV from "../../../data/c172s-training-values.json";

const d = (id) => TV.values.find((v) => v.id === id).value;
// how each painted part is laid out; a painted mesh that is not listed here stays plain
const KIND = { fuselage: "tube", cabin_door: "tube", cowling_baffling: "tube", wing_skin: "wing", horizontal_stabilizer: "stab", vertical_stabilizer: "fin",
  aileron: "bead", wing_flaps: "bead", elevator: "bead", elevator_trim_tab: "bead", rudder: "beadY" };
const PLAIN = /^antennas_/, GAP = 0.06, INK = "22,28,38";

/** lays out texture coordinates on every mesh of `root` that wears one of `mats`, paints the two maps and puts them on the materials.
 *  size: the side of the sheet in pixels; relief: also the normal map (the grooves and rivet heads catch the light); marks: false lays out
 *  the texture coordinates only (the baked shade, shade.js, needs them) and paints nothing: the trial's outside is plain, as the trial has it */
export function skinDetail(root, parts, mats, { size = 1024, relief = true, anisotropy = 1, marks = true } = {}) {
  const t0 = performance.now();
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), toRoot = (o) => new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), v = new THREE.Vector3();
  const points = (o) => { const g = o.geometry, a = g.attributes.position, m = toRoot(o), n = g.index ? g.index.count : a.count, out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, g.index ? g.index.getX(i) : i).applyMatrix4(m); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; } return out; };
  const meshes = []; root.traverse((o) => { if (!o.isMesh || !mats.includes(o.material)) return; let p = o; while (p && !p.userData.part_id) p = p.parent;
    meshes.push({ o, kind: PLAIN.test(o.name) ? "" : KIND[p?.userData.part_id] || "", pts: points(o) }); });
  const box = (kinds) => { const b = new THREE.Box3(); for (const m of meshes) if (kinds.includes(m.kind)) for (let i = 0; i < m.pts.length; i += 3) b.expandByPoint(v.set(m.pts[i], m.pts[i + 1], m.pts[i + 2])); return b; };
  const ownBox = (m) => { const b = new THREE.Box3(); for (let i = 0; i < m.pts.length; i += 3) b.expandByPoint(v.set(m.pts[i], m.pts[i + 1], m.pts[i + 2])); return b; };

  // ---- the body's middle line: half way between its lowest and highest painted point, station by station
  const TB = box(["tube"]), STEP = 0.2, NBIN = Math.max(2, Math.ceil((TB.max.x - TB.min.x) / STEP) + 1), lo = new Array(NBIN).fill(Infinity), hi = new Array(NBIN).fill(-Infinity);
  for (const m of meshes) if (m.kind === "tube") for (let i = 0; i < m.pts.length; i += 3) { const k = Math.round((m.pts[i] - TB.min.x) / STEP); lo[k] = Math.min(lo[k], m.pts[i + 1]); hi[k] = Math.max(hi[k], m.pts[i + 1]); }
  const mid = lo.map((l, k) => (l + hi[k]) / 2); for (let k = 0; k < NBIN; k++) if (!Number.isFinite(mid[k])) mid[k] = mid.find(Number.isFinite) ?? 0;
  const midY = (x) => { const t = Math.min(NBIN - 1.001, Math.max(0, (x - TB.min.x) / STEP)), k = Math.floor(t); return mid[k] + (mid[k + 1] - mid[k]) * (t - k); };
  const HT = Math.PI * 0.5;   // the unrolled half body is as tall on the sheet as half a round body one metre wide

  // ---- the sheet: islands in metres, packed in rows; `s` pixels per metre
  const WB = box(["wing"]), SB = box(["stab"]), FB = box(["fin"]), beads = meshes.filter((m) => m.kind === "bead" || m.kind === "beadY");
  for (const m of beads) { const b = ownBox(m), y = m.kind === "beadY"; m.x1 = b.max.x; m.s0 = y ? b.min.y : Math.max(0, Math.min(Math.abs(b.min.z), Math.abs(b.max.z)) * (b.min.z * b.max.z < 0 ? 0 : 1)); m.span = y ? b.max.y - b.min.y : Math.max(Math.abs(b.min.z), Math.abs(b.max.z)) - m.s0; m.chord = b.max.x - b.min.x; }
  const PITCH = d("skin.bead_pitch"), beadW = Math.max(0.5, ...beads.map((m) => m.span)) + 2 * PITCH, beadH = Math.max(0.3, ...beads.map((m) => m.chord)) + GAP;
  const I = {}, row = (y, items) => { let x = GAP, h = 0; for (const [k, w, hh] of items) { I[k] = { x, y, w, h: hh }; x += w + GAP; h = Math.max(h, hh); } return [x, y + h + GAP]; };
  let W = 0, Y = GAP; for (const items of [[["tube", TB.max.x - TB.min.x, HT]], [["wingT", WB.max.z, WB.max.x - WB.min.x], ["stab", SB.max.z, SB.max.x - SB.min.x]], [["wingB", WB.max.z, WB.max.x - WB.min.x], ["plain", 0.4, 0.4]],
    [["fin", FB.max.x - FB.min.x, FB.max.y - FB.min.y], ["bead", beadW, beadH]]]) { const [w, y] = row(Y, items); W = Math.max(W, w); Y = y; }
  const L = Math.max(W, Y), s = size / L, PLAINUV = [I.plain.x + 0.2, I.plain.y + 0.2];
  // a point of the model on the sheet (metres), by layout
  const put = { tube: (x, y, z) => [I.tube.x + x - TB.min.x, I.tube.y + (Math.atan2(y - midY(x), Math.max(Math.abs(z), 1e-6)) / Math.PI + 0.5) * HT],
    wingT: (x, y, z) => [I.wingT.x + Math.abs(z), I.wingT.y + WB.max.x - x], wingB: (x, y, z) => [I.wingB.x + Math.abs(z), I.wingB.y + WB.max.x - x],
    stab: (x, y, z) => [I.stab.x + Math.abs(z), I.stab.y + SB.max.x - x], fin: (x, y) => [I.fin.x + x - FB.min.x, I.fin.y + FB.max.y - y] };

  // ---- texture coordinates, triangle by triangle (a triangle lies whole in one island)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (const m of meshes) { const P = m.pts, uv = new Float32Array((P.length / 3) * 2);
    for (let i = 0; i < P.length; i += 9) { a.set(P[i], P[i + 1], P[i + 2]); b.set(P[i + 3], P[i + 4], P[i + 5]); c.set(P[i + 6], P[i + 7], P[i + 8]); n.subVectors(b, a).cross(v.subVectors(c, a)).normalize();
      let f = null;
      if (m.kind === "tube") f = Math.abs(n.x) > 0.85 ? null : put.tube;   // a face that looks along the body (the cowl's front, the tail's end) has no width on the unrolled sheet
      else if (m.kind === "wing") f = n.y >= 0 ? put.wingT : put.wingB;
      else if (m.kind === "stab" || m.kind === "fin") f = put[m.kind];
      else if (m.kind === "bead" || m.kind === "beadY") f = (x, y, z) => [I.bead.x + PITCH + (m.kind === "beadY" ? y : Math.abs(z)) - Math.floor(m.s0 / PITCH) * PITCH, I.bead.y + Math.min(beadH - GAP, m.x1 - x)];
      [a, b, c].forEach((p, k) => { const q = f ? f(p.x, p.y, p.z) : PLAINUV, j = (i / 3 + k) * 2; uv[j] = q[0] / L; uv[j + 1] = 1 - q[1] / L; }); }
    if (m.o.geometry.index) m.o.geometry = m.o.geometry.toNonIndexed(); m.o.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); }
  if (!marks) return { map: null, normalMap: null, meshes: meshes.map((m) => m.o), ms: Math.round(performance.now() - t0), sheet: { L, s, islands: I }, dispose() {} };

  // ---- the structure under the skin, read from the model's own X-ray parts: each connected piece of a part, as points of the model
  function pieces(obj) { const out = []; obj?.traverse((o) => { if (!o.isMesh) return; const P = points(o), ids = new Map(), par = [], pt = [], ix = new Int32Array(P.length / 3);
      const find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
      for (let i = 0; i < ix.length; i++) { const k = Math.round(P[i * 3] * 2000) + "," + Math.round(P[i * 3 + 1] * 2000) + "," + Math.round(P[i * 3 + 2] * 2000); let j = ids.get(k); if (j === undefined) { j = pt.length; ids.set(k, j); par.push(j); pt.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); } ix[i] = j; }
      for (let i = 0; i < ix.length; i += 3) { const r = find(ix[i]); par[find(ix[i + 1])] = r; par[find(ix[i + 2])] = r; }
      const G = new Map(); pt.forEach((p, j) => { const r = find(j); if (!G.has(r)) G.set(r, []); G.get(r).push(p); }); out.push(...G.values()); }); return out; }
  const mean = (A, k) => A.reduce((t, p) => t + p[k], 0) / A.length, uniq = (A, e = 0.03) => A.sort((p, q) => p - q).filter((x, i, S) => !i || x - S[i - 1] > e);
  // a piece that runs along the sheet's U, as a line of the sheet: the mean V of its points, step by step
  function trace(piece, f, step = 0.25) { const Q = piece.map((p) => f(p[0], p[1], p[2])), u0 = Math.min(...Q.map((q) => q[0])), u1 = Math.max(...Q.map((q) => q[0])), N = Math.max(1, Math.round((u1 - u0) / step)), S = Array.from({ length: N + 1 }, () => [0, 0]);
    for (const q of Q) { const k = Math.round(((q[0] - u0) / (u1 - u0 || 1)) * N); S[k][0] += q[1]; S[k][1]++; } return S.map((t, k) => (t[1] ? [u0 + ((u1 - u0) * k) / N, t[0] / t[1]] : null)).filter(Boolean); }
  // a line stretched to both ends of its island
  const reach = (pts, isl) => { const p0 = pts[0], p1 = pts[1], q1 = pts[pts.length - 1], q0 = pts[pts.length - 2], at = (p, q, u) => [u, p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0] || 1)]; return [at(p0, p1, isl.x), ...pts, at(q0, q1, isl.x + isl.w)]; };
  // the leading and trailing edge of a flat surface, by strips: edges(meshes of a kind, strip axis, chord axis) -> [{at, min, max}]
  function edges(kind, sa, ca, step = 0.12) { const B = new Map(); for (const m of meshes) if (m.kind === kind) for (let i = 0; i < m.pts.length; i += 3) { const k = Math.round(Math.abs(m.pts[i + sa]) / step), e = B.get(k) || B.set(k, { at: k * step, min: Infinity, max: -Infinity }).get(k), x = m.pts[i + ca]; e.min = Math.min(e.min, x); e.max = Math.max(e.max, x); }
    return [...B.values()].sort((p, q) => p.at - q.at); }

  // ---- the two canvases: colour (white, darker along the lines: it multiplies the paint's own colour) and height (mid grey is the skin)
  const mk = () => { const cv = document.createElement("canvas"); cv.width = cv.height = size; return cv; };
  const CC = mk(), CH = relief ? mk() : null, cx = CC.getContext("2d"), hx = CH && CH.getContext("2d", { willReadFrequently: true });
  cx.fillStyle = "#fff"; cx.fillRect(0, 0, size, size); if (hx) { hx.fillStyle = "rgb(128,128,128)"; hx.fillRect(0, 0, size, size); }
  for (const x of [cx, hx]) if (x) { x.lineCap = "butt"; x.lineJoin = "round"; }
  const path = (x, pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0] * s, p[1] * s) : x.moveTo(p[0] * s, p[1] * s))); };
  const clip = (isl, f) => { for (const x of [cx, hx]) if (x) { x.save(); x.beginPath(); x.rect(isl.x * s, isl.y * s, isl.w * s, isl.h * s); x.clip(); } f(); for (const x of [cx, hx]) if (x) x.restore(); };
  // a joint between two skin panels: a fine dark line with a little grime beside it, and a groove
  function seam(pts) { path(cx, pts); cx.strokeStyle = `rgba(${INK},0.05)`; cx.lineWidth = 0.03 * s; cx.stroke(); cx.strokeStyle = `rgba(${INK},0.5)`; cx.lineWidth = Math.max(1, 0.0045 * s); cx.stroke();
    if (hx) { path(hx, pts); hx.strokeStyle = "rgb(58,58,58)"; hx.lineWidth = Math.max(1.3, 0.006 * s); hx.stroke(); } }
  // dots along a line, `off` metres to its side
  function along(pts, pitch, off, dot) { let carry = pitch / 2; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], len = Math.hypot(x1 - x0, y1 - y0); if (!len) continue; const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
      let t = carry; for (; t <= len; t += pitch) dot((x0 + ux * t - uy * off) * s, (y0 + uy * t + ux * off) * s, ux, uy); carry = t - len; } }
  const RV = Math.max(0.75, 0.0042 * s), RP = d("skin.rivet_pitch");
  // a row of rivets: small raised heads, a shade darker than the paint
  function rivets(pts, off = 0) { cx.fillStyle = `rgba(${INK},0.3)`; if (hx) hx.fillStyle = "rgb(200,200,200)";
    along(pts, RP, off, (x, y) => { cx.beginPath(); cx.arc(x, y, RV, 0, 6.2832); cx.fill(); if (hx) { hx.beginPath(); hx.arc(x, y, RV * 1.15, 0, 6.2832); hx.fill(); } }); }
  // a row of slotted quarter-turn fasteners (the cowl): a ring and a slot, slightly sunk
  function fasteners(pts, pitch, off = 0) { const r = Math.max(1.6, 0.011 * s);
    along(pts, pitch, off, (x, y, ux, uy) => { cx.beginPath(); cx.arc(x, y, r, 0, 6.2832); cx.fillStyle = `rgba(${INK},0.1)`; cx.fill(); cx.strokeStyle = `rgba(${INK},0.55)`; cx.lineWidth = Math.max(0.8, 0.002 * s); cx.stroke();
      cx.beginPath(); cx.moveTo(x - (ux + uy) * r * 0.6, y - (uy - ux) * r * 0.6); cx.lineTo(x + (ux + uy) * r * 0.6, y + (uy - ux) * r * 0.6); cx.stroke();
      if (hx) { hx.beginPath(); hx.arc(x, y, r, 0, 6.2832); hx.fillStyle = "rgb(150,150,150)"; hx.fill(); hx.strokeStyle = "rgb(70,70,70)"; hx.lineWidth = Math.max(1, 0.003 * s); hx.stroke(); } }); }
  // a round inspection plate: its joint and the screws round it
  function plate(u, w, r) { const ring = Array.from({ length: 25 }, (_, k) => [u + Math.cos((k / 24) * 6.2832) * r, w + Math.sin((k / 24) * 6.2832) * r]); seam(ring);
    cx.fillStyle = `rgba(${INK},0.4)`; if (hx) hx.fillStyle = "rgb(205,205,205)"; for (let k = 0; k < 8; k++) { const x = (u + Math.cos((k / 8) * 6.2832 + 0.39) * r * 0.82) * s, y = (w + Math.sin((k / 8) * 6.2832 + 0.39) * r * 0.82) * s;
      cx.beginPath(); cx.arc(x, y, RV * 1.2, 0, 6.2832); cx.fill(); if (hx) { hx.beginPath(); hx.arc(x, y, RV * 1.3, 0, 6.2832); hx.fill(); } } }
  const double = (pts) => { seam(pts); rivets(pts, 0.014); rivets(pts, -0.014); };
  const vline = (isl, u) => [[u, isl.y], [u, isl.y + isl.h]], hline = (isl, w) => [[isl.x, w], [isl.x + isl.w, w]];

  // ---- the body: a joint and two rows at every frame of the tail cone, one row half way between frames, a row along every stringer,
  // and the cowl's two halves with their fasteners along the joint and round its rear edge
  clip(I.tube, () => { const T = I.tube, U = (x) => T.x + x - TB.min.x;
    const frames = uniq(pieces(parts.tailcone_bulkhead).map((p) => mean(p, 0))), str = pieces(parts.stringer), sx = str.length ? [Math.min(...str.map((p) => Math.min(...p.map((q) => q[0])))), Math.max(...str.map((p) => Math.max(...p.map((q) => q[0]))))] : null;
    for (const x of frames) double(vline(T, U(x)));
    const ends = sx ? [sx[0], ...frames, sx[1]] : frames; for (let i = 1; i < ends.length; i++) if (ends[i] - ends[i - 1] > 0.3) rivets(vline(T, U((ends[i] + ends[i - 1]) / 2)));
    str.map((p) => trace(p, put.tube, 0.4)).filter((l) => l.length > 1).sort((p, q) => p[0][1] - q[0][1]).forEach((l, i) => { if (i % 3 === 1) seam(l); rivets(l, i % 3 === 1 ? 0.014 : 0); });
    // the cowl: the model already draws the joint of its two halves and the joint with the body as fine dark strips (model.js); the fasteners follow them
    const pitch = d("cowl.fastener_pitch"), span = (p, k) => Math.max(...p.map((q) => q[k])) - Math.min(...p.map((q) => q[k]));
    const seams = pieces(root.getObjectByName("air_inlets")), side = seams.find((p) => span(p, 0) > 0.3 && span(p, 1) < 0.3 && mean(p, 2) > 0), ring = seams.find((p) => span(p, 0) < 0.1 && span(p, 1) > 0.5);
    const joint = side && trace(side, put.tube, 0.1); if (joint && joint.length > 1) fasteners(joint, pitch, 0.032);
    if (ring) { const u = U(mean(ring, 0)) + 0.034, w = joint ? joint[0][1] : T.y + T.h / 2; fasteners([[u, w - 0.07], [u, T.y + 0.1]], pitch); fasteners([[u, w + 0.09], [u, T.y + T.h - 0.05]], pitch); } });

  // ---- the wing, above and below: a row at every rib (a joint at every third), a joint and two rows along each spar; below, the inspection plates
  const ribs = uniq(pieces(parts.wing_rib).map((p) => Math.abs(mean(p, 2)))), ribStep = ribs.length > 1 ? (ribs[ribs.length - 1] - ribs[0]) / (ribs.length - 1) : 0.4;
  for (const k of ["wingT", "wingB"]) clip(I[k], () => { const T = I[k];
    ribs.forEach((z, i) => { const l = vline(T, T.x + z); if (i % 3 === 0) double(l); else rivets(l); });
    const spars = ["front_spar", "rear_spar"].map((id) => pieces(parts[id]).filter((p) => mean(p, 2) > 0).map((p) => reach(trace(p, put[k], 0.5), T))[0]).filter((l) => l && l.length > 2);
    spars.forEach(double);
    if (k === "wingB" && spars.length === 2) { const r = d("wing.inspection_plate_diameter") / 2, at = (l, u) => { const j = l.findIndex((p) => p[0] >= u), p = l[Math.max(0, j - 1)], q = l[Math.max(1, j)]; return p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0] || 1); };
      for (let i = 1; i + 1 < ribs.length; i += 2) { const u = T.x + (ribs[i] + ribs[i + 1]) / 2, w0 = at(spars[0], u), w1 = at(spars[1], u); plate(u, w0 + (w1 - w0) * 0.62, r); } } });

  // ---- the tailplane and the fin: ribs at the wing's own spacing, two lines at a share of the chord (no X-ray part to read them from).
  // Their edges are straight, so a line is drawn straight through two of the strips, away from the rounded tip and the root
  const chordLine = (E, f, P) => { const x = (e) => e.max - (e.max - e.min) * f, p = E[Math.round((E.length - 1) * 0.2)], q = E[Math.round((E.length - 1) * 0.8)], at = (t) => x(p) + ((x(q) - x(p)) * (t - p.at)) / (q.at - p.at || 1);
    return [E[0].at, E[E.length - 1].at].map((t) => P(t, at(t))); };
  clip(I.stab, () => { const T = I.stab, E = edges("stab", 2, 0).filter((e) => e.at > 0.1 && e.max - e.min > 0.2);
    for (let z = ribStep * 0.45; z < T.w - 0.05; z += ribStep) rivets(vline(T, T.x + z));
    if (E.length > 2) [0.22, 0.86].forEach((f, i) => { const l = reach(chordLine(E, f, (z, x) => [T.x + z, T.y + SB.max.x - x]), T); if (i) rivets(l); else double(l); }); });
  clip(I.fin, () => { const T = I.fin, E0 = edges("fin", 1, 0), top = E0.length ? E0[E0.length - 1].at : 0, half = E0.filter((e) => e.at > top - (FB.max.y - FB.min.y) * 0.45).map((e) => e.max - e.min).sort((p, q) => p - q), ch = half[half.length >> 1] || 0;
    const E = E0.filter((e) => e.max - e.min < ch * 1.7 && e.max - e.min > ch * 0.5);   // above the dorsal fillet, below the rounded tip
    for (let y = FB.max.y - ribStep * 0.5; y > FB.min.y; y -= ribStep) rivets(hline(T, T.y + FB.max.y - y));
    if (E.length > 2) [0.25, 0.85].forEach((f, i) => { const l = chordLine(E, f, (y, x) => [T.x + x - FB.min.x, T.y + FB.max.y - y]); if (i) rivets(l); else double(l); }); });

  // ---- the control surfaces: beaded skin, the beads run along the chord
  clip(I.bead, () => { const T = I.bead, w = PITCH * 0.42;
    for (let u = T.x + PITCH / 2; u < T.x + T.w; u += PITCH) { const x0 = (u - w / 2) * s, x1 = (u + w / 2) * s;
      const g = cx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, `rgba(${INK},0.16)`); g.addColorStop(0.35, `rgba(${INK},0)`); g.addColorStop(0.75, `rgba(${INK},0)`); g.addColorStop(1, `rgba(${INK},0.1)`); cx.fillStyle = g; cx.fillRect(x0, T.y * s, x1 - x0, T.h * s);
      if (hx) { const k = hx.createLinearGradient(x0, 0, x1, 0); k.addColorStop(0, "rgb(128,128,128)"); k.addColorStop(0.5, "rgb(236,236,236)"); k.addColorStop(1, "rgb(128,128,128)"); hx.fillStyle = k; hx.fillRect(x0, T.y * s, x1 - x0, T.h * s); } } });

  // ---- the normal map from the height canvas (the canvas' y runs down, the map's green runs up)
  let normalMap = null;
  if (hx) { const src = hx.getImageData(0, 0, size, size).data, out = new ImageData(size, size), o = out.data, K = (4.2 * s) / 277 / 255, H = (x, y) => src[((y < 0 ? 0 : y >= size ? size - 1 : y) * size + (x < 0 ? 0 : x >= size ? size - 1 : x)) * 4];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const gx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1)) * 0.25 * K, gy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1)) * 0.25 * K;
      const l = 1 / Math.hypot(gx, gy, 1), j = (y * size + x) * 4; o[j] = (-gx * l * 0.5 + 0.5) * 255; o[j + 1] = (gy * l * 0.5 + 0.5) * 255; o[j + 2] = (l * 0.5 + 0.5) * 255; o[j + 3] = 255; }
    hx.putImageData(out, 0, 0); normalMap = new THREE.CanvasTexture(CH); normalMap.anisotropy = anisotropy; }
  const map = new THREE.CanvasTexture(CC); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = anisotropy;
  for (const m of mats) { m.map = map; if (normalMap) { m.normalMap = normalMap; m.normalScale.set(0.7, 0.7); if (m.isMeshPhysicalMaterial) { m.clearcoatNormalMap = normalMap; m.clearcoatNormalScale.set(0.45, 0.45); } } m.needsUpdate = true; }
  return { map, normalMap, meshes: meshes.map((m) => m.o), ms: Math.round(performance.now() - t0), sheet: { L, s, islands: I }, dispose() { map.dispose(); normalMap?.dispose(); CC.width = CC.height = 0; if (CH) CH.width = CH.height = 0; } };
}
