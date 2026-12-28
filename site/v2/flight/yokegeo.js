// The control wheel's shape and the places of the switches on its grips, for whoever draws it (parts3d.js) and whoever lays the
// controls out (layout.js frame()). Pure maths, no three.js. Every size is an estimate row of data/c172s-training-values.json, measured
// on the photograph of the panel (172S NAV III information manual, Figure 7-2, p.7-13) against the PFD's frame; ck.yoke_size is the scale.
//   wheelOf(P) → {
//     path      the right half's body as stations { p, a, b }: from the top of the grip down to the corner (CORNER) and along the bar into
//               the housing (metres from the shaft's axis: x right, y up, z towards the pilot; a, b = half the section across and along z)
//     web       the body round the padded centre, widening down into the bar: [half its width, y] from the top
//     plate     { w, h, y } the oval plate on the padded centre (blank)
//     housing   { top, low, bottom, wTop, wLow, wBottom, back, front }: the padded centre's outline and depth
//     cap       the flat top of a grip: { c, r, u, n, w, h } (centre, its right, up and outward axes, its size); mirror x for the left one
//     hook      the finger rest under the cap: { c, r } (centre and radii)
//     box       [x0, x1, y0, y1] of the whole wheel
//     key(id)   a switch on a grip: { p, n, up, right, w, h } from the shaft's axis, or null when it is not on a grip }
const D2R = Math.PI / 180;
export const CORNER = 5;   // the station of ck.yoke_body where the grip meets the bar

export function wheelOf(P) {
  const v = (id) => P.v(id), [W] = v("ck.yoke_size"), k = W / 0.3;   // the outline was measured on a wheel 0.3 m wide
  const path = v("ck.yoke_body").map(([x, y, z, a, b]) => ({ p: [x * k, y * k, z * k], a: a * k, b: b * k }));
  const [top, low, bottom, wTop, wLow, wBottom, back, front] = v("ck.yoke_housing").map((q) => q * k);
  const web = v("ck.yoke_web").map((q) => q.map((x) => x * k)), [pw, ph, py] = v("ck.yoke_plate").map((q) => q * k);
  const [cw, ch, tilt, lean] = v("ck.yoke_cap"), ct = Math.cos(tilt * D2R), st = Math.sin(tilt * D2R), cl = Math.cos(lean * D2R), sl = Math.sin(lean * D2R), end = path[0];
  // the cap: its outward axis is raised by `tilt` from the pilot's direction, and it leans inwards with the grip by `lean`
  const n = [0, st, ct], r = [cl, sl * ct, -sl * st], u = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]];
  const cap = { c: end.p, r, u, n, w: cw * k, h: ch * k };
  const [hx, hy, hz, hr] = v("ck.yoke_hook"), hook = { c: [hx * k, hy * k, hz * k], r: hr * k };
  const box = [-W / 2, W / 2, Math.min(bottom, ...path.map((q) => q.p[1] - q.a)), Math.max(top, end.p[1] + (ch * k) / 2)];
  const keys = v("ck.yoke_keys");
  function key(id) {
    const q = keys[id]; if (!q) return null;
    if (q[0] === "B") return { p: [q[1] * k, q[2] * k, hook.c[2]], n: [0, -1, 0], up: [0, 0, 1], right: [1, 0, 0], w: q[3] * k, h: q[4] * k };   // under the wheel, looking down (the chart light's knob)
    const [side, x, y, w, h, up] = q, m = side === "L" ? -1 : 1, f = (a) => [a[0] * m, a[1], a[2]];
    // on the cap at (x outwards, y up), or past its upper or lower edge on a face turned by `up` degrees from the cap's
    const e = up * D2R, ce = Math.cos(e), se = Math.sin(e), kn = [0, 1, 2].map((i) => cap.n[i] * ce + cap.u[i] * se), ku = [0, 1, 2].map((i) => cap.u[i] * ce - cap.n[i] * se);
    const y0 = Math.max(-ch / 2, Math.min(ch / 2, y)), p = [0, 1, 2].map((i) => cap.c[i] + (cap.r[i] * x + cap.u[i] * y0 + ku[i] * (y - y0)) * k);
    const right = m < 0 ? [cap.r[0], -cap.r[1], -cap.r[2]] : cap.r;
    return { p: f(p), n: f(kn), up: f(ku), right, w: w * k, h: h * k };
  }
  return { k, path, web, plate: { w: pw, h: ph, y: py }, housing: { top, low, bottom, wTop, wLow, wBottom, back, front }, cap, hook, box, key };
}
