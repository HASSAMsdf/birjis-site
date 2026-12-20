// node --test tests/sim/ : the cockpit's own lights (site/v2/flight/lights.js, what cockpit3d.js draws) follow their dimmers, their
// switches and the breakers that feed them (sim/systems.js out.feed; IM 7-46, 7-55, 7-56). A breaker that feeds a light is checked
// on the light itself, not only on out.feed.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { lightLevels } from "../../site/v2/flight/lights.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const C = J("data/cockpit-controls.json");
const AV = J("data/avionics.json");
const W = J("data/world.json");
const ENV = { tas_ms: 0, rho: 1.225, oat_c: 15, onGround: true, alt_ft: 0 };
const minV = P.v("sys.device_min_v");
const dispAuto = C.controls.find((c) => c.id === "dim_displays").auto_at;
const run = (sys, s) => { for (let i = 0; i < Math.round(s * 120); i++) sys.step(1 / 120, ENV); };
const lv = (sys) => lightLevels(sys.sw, sys.out, { minV, dispAuto });
// running, every dimmer up, the NAV lights on: every light lit
function lit(o = {}) {
  const sys = createSystems(P, { controls: C, variant: "2017-2022", seed: 1, start: "running", avionics: AV, world: W, ...o });
  for (const k of ["dim.panel", "dim.pedestal", "dim.flood", "dim.chart"]) sys.set(k, 1);
  sys.set("lights.nav", "ON");
  run(sys, 0.2);
  return sys;
}

test("every cockpit light is on with its dimmer up and its breaker IN (and the NAV switch ON for the chart light)", () => {
  const L = lv(lit());
  assert.deepEqual({ panel: L.panel, ped: L.ped, stby: L.stby, chart: L.chart }, { panel: 1, ped: 1, stby: 1, chart: 1 });
  assert.equal(L.disp, 1, "the AVIONICS dimmer at its automatic end: the displays at full brightness");
});

test("each lighting breaker darkens its own lights, and only those; IN brings them back", () => {
  const cases = [
    ["cb.bus2_panel_lts", ["panel", "ped"]],          // PANEL LTS: the switch/breaker panels and the pedestal lights
    ["cb.ess_stby_ind_lts", ["stby"]],                // STDBY IND LTS: the standby gauges and the compass
    ["cb.bus2_nav_lts", ["chart"]],                    // NAV LTS: the position lights and the control-wheel map light
  ];
  const sys = lit();
  for (const [key, dark] of cases) {
    const before = lv(sys);
    sys.set(key, "OUT"); run(sys, 0.1);
    const after = lv(sys);
    for (const k of ["panel", "ped", "stby", "chart"]) assert.equal(after[k], dark.includes(k) ? 0 : before[k], `${key} OUT: ${k}`);
    sys.set(key, "IN"); run(sys, 0.1);
    assert.deepEqual(lv(sys), before, `${key} IN again`);
  }
});

test("the chart light works only with the NAV light switch ON (IM 7-56); its rheostat sets it", () => {
  const sys = lit();
  sys.set("lights.nav", "OFF"); run(sys, 0.1);
  assert.equal(lv(sys).chart, 0, "NAV OFF: no chart light");
  sys.set("lights.nav", "ON"); sys.set("dim.chart", 0.4); run(sys, 0.1);
  assert.equal(lv(sys).chart, 0.4);
  sys.set("dim.chart", 0); run(sys, 0.1);
  assert.equal(lv(sys).chart, 0, "rheostat at its end: off");
});

test("the STDBY IND dimmer lights the standby instruments on the essential bus: still lit on the standby battery, dark with ESS dead", () => {
  const sys = lit({ start: "cold" });
  sys.set("elec.stby", "ARM"); sys.set("elec.bat", "ON"); run(sys, 0.2);
  for (const k of ["dim.panel", "dim.pedestal", "dim.flood", "dim.chart"]) sys.set(k, 1);
  run(sys, 0.2);
  assert.equal(lv(sys).stby, 1);
  sys.set("elec.bat", "OFF"); run(sys, 0.5);
  assert.equal(sys.out.elec.stbyFeeding, true, "the standby battery feeds ESS");
  const L = lv(sys);
  assert.equal(L.stby, 1, "the standby instrument lights stay on (ESS)");
  assert.equal(L.panel, 0, "the panel lights (main bus) are dark");
  assert.equal(L.chart, 0, "the chart light (main bus) is dark");
  sys.set("elec.stby", "OFF"); run(sys, 0.5);
  assert.equal(lv(sys).stby, 0, "ESS dead: dark");
});

test("lightLevels without the systems' feeds: the main bus at sys.device_min_v; the AVIONICS dimmer's automatic end", () => {
  const sw = { "dim.panel": 0.5, "dim.pedestal": 0.25, "dim.flood": 1, "dim.chart": 1, "lights.nav": "ON", "dim.displays": 0.6 };
  assert.deepEqual(lightLevels(sw, { elec: { mainV: minV + 1 } }, { minV, dispAuto }), { panel: 0.5, ped: 0.25, stby: 1, chart: 1, disp: 0.6 });
  assert.deepEqual(lightLevels(sw, { elec: { mainV: minV - 1 } }, { minV, dispAuto }), { panel: 0, ped: 0, stby: 0, chart: 0, disp: 0.6 });
  assert.equal(lightLevels({ "dim.displays": dispAuto }, null, { minV, dispAuto }).disp, 1);
  assert.deepEqual(lightLevels(null, null), { panel: 0, ped: 0, stby: 0, chart: 0, disp: 1 });
});
