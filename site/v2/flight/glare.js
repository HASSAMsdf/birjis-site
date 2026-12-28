// The shape of the cabin round the panel as pure maths (no three.js): the padded glareshield, the windshield's lower edge behind it,
// and the lines the walls and the headliner follow. Everyone who draws on it, looks over it or lays controls out against it reads it
// here (cabin3d.js draws it, mats3d.js lights it, nose3d.js stands the compass on it, flyframe.js finds where the view starts over it).
// Sizes: data/c172s-training-values.json ck.* (measured in the manual's figures 6-6 and 7-2, all estimates).
//   cabinRows(v)          → the fields layout.js adds to `cabin`
//   glareSurface(cabin)   → { y(x, t), z(x, t), edge(x, eye), rim(s), foot(x) }   x: metres from the cockpit's middle, −half … half;
//                           t: 0 at the lip over the panel … 1 at the windshield's lower edge.  edge = the point of the hood (or of the
//                           windshield's foot) over which that eye sees the outside at x.  rim(s), s −1 … 1: the lip's outline from the
//                           left end over the shoulders to the right end, { x, y, nx, ny } (n points out of the hood).  foot(x): the
//                           windshield's lower edge as [z, y]
//   lerpRow(rows, z)      → a [[z, value], …] row read at z
const { abs, max, min, sqrt, sign } = Math;
const mix = (a, b, t) => a + (b - a) * t;
export const lerpRow = (r, z) => { let i = 1; while (i < r.length - 1 && z > r[i][0]) i++; const t = min(1, max(0, (z - r[i - 1][0]) / (r[i][0] - r[i - 1][0]))); return mix(r[i - 1][1], r[i][1], t); };

export function cabinRows(v) {
  const [lipY, roll, half, drop, endY] = v("ck.hood"), [footBack, footDrop] = v("ck.windshield_foot"), [dz0, dz1, dy0, dy1] = v("ck.door"), w = v("ck.door_window"), q = v("ck.rear_window"), b = v("ck.back_window"), r = v("ck.rear_seat");
  return {
    hood: { lipY, roll, half, drop, endY, footBack, footDrop }, wsSide: v("ck.windshield_side"), roof: v("ck.headliner"), half: v("ck.cabin_half"), floor: v("ck.floor_rise"),
    door: { z0: dz0, z1: dz1, y0: dy0, y1: dy1 }, doorWin: { z0: w[0], z0t: w[1], z1: w[2], y0: w[3], y1: w[4], r: w[5] }, rearWin: { z0: q[0], z1: q[1], y0: q[2], y1: q[3] },
    back: { z0: b[0], y0: b[1], z1: b[2], y1: b[3] }, rearSeat: { z: r[0], w: r[1], cushionY: r[2], backY: r[3] },
    visor: v("ck.sun_visor"), overhead: v("ck.overhead"), vent: v("ck.upper_vent"), defroster: v("ck.defroster"), handle: v("ck.door_handle"), reel: v("ck.belt_reel"),
  };
}

// the shoulders: a superellipse, nearly flat in the middle and steep at the ends (the exponents follow the outline in the photograph)
export const RIM = { p: 3.2, q: 2.4 };
export function glareSurface(c) {
  const h = c.hood, a = h.half, [bz, by] = c.wsBase, yEnd = h.lipY - h.drop;
  const top = (x) => yEnd + h.drop * (1 - min(1, abs(x) / a) ** RIM.p) ** (1 / RIM.q);
  const foot = (x) => { const w = min(1, abs(x) / c.halfW); return [bz + h.footBack * (1 - sqrt(max(0, 1 - w ** 2.2))), by - h.footDrop * w ** 6]; };   // [z, y]
  const y = (x, t) => mix(top(x), foot(x)[1], 1 - (1 - t) ** 1.7), z = (x, t) => mix(c.glareLip, foot(x)[0], t);
  // the outline by length: over the top along x (closer together where it turns down), then the straight ends
  const S = 0.8, rimAt = (s) => { const k = min(1, abs(s) / S), x = a * (1 - (1 - k) ** 1.9) * sign(s); return abs(s) <= S ? [x, top(x)] : [a * sign(s), mix(yEnd, h.endY, (abs(s) - S) / (1 - S))]; };
  function rim(s) {
    const e = 1e-3, p = rimAt(s), q0 = rimAt(max(-1, s - e)), q1 = rimAt(min(1, s + e)), dx = q1[0] - q0[0], dy = q1[1] - q0[1], l = Math.hypot(dx, dy) || 1;
    return { x: p[0], y: p[1], nx: -dy / l, ny: dx / l };
  }
  function edge(x, eye, n = 12) {
    let best = null, k = -Infinity;
    for (let i = 0; i <= n; i++) { const p = [x, y(x, i / n), z(x, i / n)], e = (p[1] - eye[1]) / Math.hypot(p[0] - eye[0], p[2] - eye[2]); if (e > k) { k = e; best = p; } }
    return best;
  }
  return { y, z, edge, rim, foot };
}
