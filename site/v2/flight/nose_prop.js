// How the propeller looks from the seat at a speed (nose3d.js draws it). Pure maths, no three.js.
// The eye keeps what it saw for a moment (MEMORY, a UI constant: about a twelfth of a second); a blade that turns through an angle in that time is seen
// smeared over it. Standing: the blades themselves. Starting: a fan that widens. Turning fast enough for each blade to cover half a turn (two blades:
// 60 / (2 × MEMORY) = 375 RPM): the same all round, a still haze whose strength alone follows the speed, so nothing can flicker on any screen.
import { propStep } from "./world_ext.js";
export const MEMORY = 0.08;
const SOLID = 0.12;   // rad: under this the smear is no wider than a blade, and the blades are drawn as they are
const IDLE = 400, FAST = 2700, GAIN = [2.4, 1.5];   // the haze a little stronger at low speed than at high (real contrast alone, 5 %, is lost on a screen)
export const propTurn = (ang, rpm, dt) => propStep(ang, rpm, dt);
export function propLook(rpm, dt = 0, still = false) {
  const w = (Math.max(0, rpm) * 2 * Math.PI) / 60;
  if (!(w > 0)) return { disc: false, smear: 0, gain: GAIN[0] };
  // a page that draws slowly remembers longer (two of its own frames), else the fan would jump from picture to picture
  const smear = still ? Math.PI : Math.min(Math.PI, w * Math.max(MEMORY, 2 * Math.min(dt, 0.25)));
  const k = Math.min(1, Math.max(0, (rpm - IDLE) / (FAST - IDLE)));
  return { disc: smear >= SOLID, smear, gain: GAIN[0] + (GAIN[1] - GAIN[0]) * (still ? 0.5 : k) };
}
