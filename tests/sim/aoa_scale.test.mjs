// node --test tests/sim/ : the AoA indicator's scale (airdata.aoa_deg) against the model's own stall and stall-warning
// horn (review F7). The fdm's wing incidence (ق119, fdm.wing_incidence_add_deg) lowered the body angle of attack at the
// stall and at the horn by about 2.7°, and the scale [-2, 16] was not moved: the amber chevron no longer lit at the horn
// and the red one no longer lit at the flaps-30 stall. The rule the scale is chosen by (ق88, correction F7), at every flap
// setting (0, 10, 20, 30) and the forward, middle and aft CG, wings level at 3000 ft and idle (sim/trim.js):
//   at the horn's onset the amber chevron is lit and the red one is not; at the stall the red chevron is lit; at 1.3 Vs
//   (the approach) the amber chevron is not lit, idle or full power.
// The chevrons' thresholds are read from site/v2/flight/displays.js (AOA_SEG), the indication from sim/airdata.js. About 1 s.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { readJson, lab } from "../../tools/flight/fdm_calibrate.mjs";
import { trim } from "../../sim/trim.js";
import { createAirdata } from "../../sim/airdata.js";
import { DEG, KT } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const L = lab(readJson()), P = L.P;
const src = fs.readFileSync(ROOT + "site/v2/flight/displays.js", "utf8");
const lit = (col) => {
  const m = src.match(new RegExp(`\\{ at: ([\\d.]+), col: C\\.${col},`));
  assert.ok(m, `displays.js AOA_SEG has the ${col} chevron`);
  return +m[1];
};
const AMBER = lit("amber"), RED = lit("red");
const ad = createAirdata(P);
// the indication the panel shows for a body angle of attack, through airdata's own step (well above aoa_min_kt)
const ind = (alpha_deg) => ad.step(1 / 120, { alpha_rad: alpha_deg * DEG, kcas: 60, tas_ms: 60 * KT, qc_pa: 600, p_pa: 89874, T_k: 282, oat_c: 9, f_b: [0, 0, -9.80665] },
  { alt_static: false, flaps_deg: 0, fail: {} }).aoa;
const T = (kcas, flaps_deg, load, throttle = 0) => trim(P, L.f, { kcas, alt_ft: 3000, flaps_deg, load, power: { throttle, mixture: 1 }, handsOff: false }, { engine: L.E });
const edge = (bad, lo, hi) => { for (let i = 0; i < 20; i++) { const m = 0.5 * (lo + hi); if (bad(m)) lo = m; else hi = m; } return hi; };

test("the AoA chevrons: amber (not red) at the horn's onset, red at the stall, not amber at 1.3 Vs; every flap setting and CG (review F7)", (t) => {
  assert.ok(AMBER > 0.5 && RED > AMBER && RED < 1, `thresholds ${AMBER} ${RED}`);
  const lines = [];
  let hornLo = 1, hornHi = 0, stallLo = 1, apprHi = 0;
  for (const [n, load] of [["FWD", L.FWD], ["MID", L.MID], ["AFT", L.AFT]]) for (const fl of [0, 10, 20, 30]) {
    const vs = edge((k) => { const r = T(k, fl, load); return !r.ok || r.stalled.l || r.stalled.r; }, 25, 110);
    const vh = edge((k) => { const r = T(k, fl, load); return !r.ok || r.horn; }, vs, vs + 30);
    const s = T(vs, fl, load), h = T(vh, fl, load), a0 = T(1.3 * vs, fl, load), a1 = T(1.3 * vs, fl, load, 1);
    assert.ok(s.ok && h.ok && a0.ok && a1.ok, `${n} flaps ${fl}: trimmed`);
    const iS = ind(s.alpha_deg), iH = ind(h.alpha_deg), iA = Math.max(ind(a0.alpha_deg), ind(a1.alpha_deg));
    const tag = `${n} flaps ${fl}`;
    assert.ok(iH >= AMBER && iH < RED, `${tag}: the horn at ${h.alpha_deg.toFixed(2)}° shows ${iH.toFixed(3)} (amber ${AMBER}, red ${RED})`);
    assert.ok(iS >= RED, `${tag}: the stall at ${s.alpha_deg.toFixed(2)}° shows ${iS.toFixed(3)} (red ${RED})`);
    assert.ok(iA < AMBER, `${tag}: 1.3 Vs shows ${iA.toFixed(3)} (amber ${AMBER})`);
    hornLo = Math.min(hornLo, iH); hornHi = Math.max(hornHi, iH); stallLo = Math.min(stallLo, iS); apprHi = Math.max(apprHi, iA);
    lines.push(`${tag}: stall ${s.alpha_deg.toFixed(2)}° ${iS.toFixed(2)}, horn ${h.alpha_deg.toFixed(2)}° ${iH.toFixed(2)}, 1.3 Vs ${iA.toFixed(2)}`);
  }
  t.diagnostic(`airdata.aoa_deg ${JSON.stringify(P.v("airdata.aoa_deg"))}: the horn ${hornLo.toFixed(3)}–${hornHi.toFixed(3)}, the stall from ${stallLo.toFixed(3)}, 1.3 Vs up to ${apprHi.toFixed(3)}; ${lines.join("; ")}`);
});
