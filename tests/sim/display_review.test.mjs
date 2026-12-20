// node --test tests/sim/ : the review of steps B3 and B4 (the PFD and MFD drawings). Each test is a finding that the
// earlier tests let through: it drives the real controls of sim/systems.js + sim/avionics.js and draws with
// site/v2/flight/displays.js on a fake canvas that records EVERY call with its arguments and the styles in force, so
// "the picture did not change" is "the same calls were made" (a pixel-free check). The page area of the MFD is drawn on
// its own (mfd_av.js createMfdPainter) when the engine strip, which follows time, must stay out of the comparison.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const CT = J("data/cockpit-controls.json");
const AV = J("data/avionics.json");
const W = J("data/world.json");
const HOME_APT = W.airports[0], HOME = HOME_APT.parking[0];
const PARKED = { tas_ms: 0, rho: 1.204, oat_c: 14, onGround: true, alt_ft: HOME_APT.elev_ft, hdg_deg: HOME.hdg, vs_fpm: 0, pitch_deg: 0, roll_deg: 0, x_m: HOME.pos[0], z_m: HOME.pos[1] };
const FLIGHT = { tas_ms: 110 * 0.514444, rho: 1.12, oat_c: 10, onGround: false, alt_ft: 3000, hdg_deg: 270, trk_deg: 270, gs_kt: 110, vs_fpm: 0, pitch_deg: 2, roll_deg: 0, x_m: 15000, z_m: 0 };

const make = (o = {}) => createSystems(P, { controls: CT, variant: "2017-2022", seed: 1, start: "cold", avionics: AV, world: W, ...o });
function run(sys, s, env = PARKED, dt = 1 / 60) { for (let i = 0; i < Math.round(s / dt); i++) sys.step(dt, env); return sys.out; }
const AVIONICS_ON = ["master_bat", "master_alt", "avn_bus1", "avn_bus2"];
const press = (s, id, env = PARKED) => { s.press(id); s.release(id); run(s, 0.1, env); };
function softKey(s, unit, label, env = PARKED) {
  const ls = s.out.av[unit].softkeys.map((k) => k.label), i = ls.indexOf(label);
  assert.ok(i >= 0, `${unit}: no softkey ${label} in [${ls.join("|")}]`);
  press(s, unit === "pfd" ? `softkey_${i + 1}` : `mfd_softkey_${i + 1}`, env);
}
const pfdKey = (s, label, env) => softKey(s, "pfd", label, env);

// ---------------------------------------------------------------------------------------------------- transponder
test("transponder: the avionics switched on in the air (cold aircraft, FLIGHT) start in ALT and reply; again after the bus is cycled", () => {
  const s = make({ env: FLIGHT });
  run(s, 1, FLIGHT);
  for (const id of AVIONICS_ON) s.set(id, "ON");
  run(s, P.v("av.gdu_boot_s") + 1, FLIGHT);
  assert.equal(s.out.av.xpdr.mode, "ALT", "powered in the air: no lift-off to wait for");
  assert.equal(s.out.av.xpdr.reply, true);
  // the pilot picks GND in the air (it stays), then the avionics bus is cycled: powered again in the air, ALT
  pfdKey(s, "XPDR", FLIGHT); pfdKey(s, "GND", FLIGHT); run(s, 1, FLIGHT);
  assert.equal(s.out.av.xpdr.mode, "GND");
  s.set("avn_bus1", "OFF"); s.set("avn_bus2", "OFF"); run(s, 1, FLIGHT);
  s.set("avn_bus1", "ON"); s.set("avn_bus2", "ON"); run(s, 1, FLIGHT);
  assert.equal(s.out.av.xpdr.mode, "ALT");
  assert.equal(s.out.av.xpdr.reply, true);
});
