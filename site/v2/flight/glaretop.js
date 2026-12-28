// What stands on top of the glareshield over the panel's middle: the magnetic compass and, left of it, the angle of attack indicator.
// Pure maths, no three.js: layout.js takes their frames from here (hit buttons, highlight, camera), compass3d.js draws them.
//   glareTop(P, cabin, size) → { compass: Place, aoa: Place }   cabin: layout.js `cabin`; size(id) → [w, h] of the flat drawing in metres
//   Place = { x, y, z, w, h, d, low, base }   metres, cockpit frame: the middle of its front face (z = that face), its size (d = depth, forward);
//           low = how far what hangs under it reaches below its lower edge (the compass's deviation card); base = the glareshield's top under it
// Where along the aircraft: the compass's arm in the equipment list (compass.arm_in, inches aft of the datum), put into the cockpit frame with the
// nose wheel, whose arm and place are both known. Its sizes are those of the site's own model (viewer/parts/panel.js), so both show the same one.
import { glareSurface } from "./glare.js";
const IN = 0.0254;
// the compass canvas (compass3d.js puts it on the drum and on the paper under it): the card unrolled, `half` degrees each way of the heading, `card` px high;
// below it the deviation card's paper [x0, y0, x1, y1]
export const COMPASS_ATLAS = Object.freeze({ w: 384, h: 272, card: 184, half: 80, paper: [2, 187, 242, 271] });
export function glareTop(P, cabin, size) {
  const G = glareSurface(cabin), topAt = (x, z) => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const t = (a + b) / 2; if (G.z(x, t) > z) a = t; else b = t; } return G.y(x, (a + b) / 2); };
  const mid = P.v("gear.nose_x") + (P.v("compass.arm_in") - P.v("gear.nose_arm_in")) * IN - P.v("panel.x");
  const [w, h, d] = P.v("ck.compass_size"), [, cardH, gap] = P.v("ck.compass_card"), front = mid + d / 2, foot = topAt(0, front);
  const low = gap + cardH, y = foot + 0.006 + low + h / 2;
  const [side, ad] = P.v("ck.aoa_stand"), [aw, ah] = size("aoa"), ax = -(w / 2 + side + aw / 2), ab = topAt(ax, front);
  return { compass: { x: 0, y, z: front, w, h, d, low, base: topAt(0, mid) }, aoa: { x: ax, y: ab + 0.004 + ah / 2, z: front, w: aw, h: ah, d: ad, low: 0, base: topAt(ax, front - ad / 2) } };
}
