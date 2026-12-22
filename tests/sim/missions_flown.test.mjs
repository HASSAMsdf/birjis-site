// node --test tests/sim/ : three missions flown to their debrief in Node by the page's own test pilot (Phase 7, ق195): the strongest
// crosswind (m5d), the engine failure with its list and the landing ahead (m6), the alternator's failure handled in the circuit (m7).
// The flights and the judge are those of the browser test (tests/flight_missions_fly_test.js flies them all in the page): every
// measured value of the debrief is found again from the flight model's own track. About half a minute.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { flyMission, ROOT } from "../lib/node_page.mjs";

const require = createRequire(import.meta.url);
const PLANS = require("../lib/mission_plans.cjs"), { judge } = require("../lib/mission_judge.cjs"), MISSIONS = require(ROOT + "data/missions.json");

for (const key of ["m5d_xwind", "m6_efato", "m7_electrical"]) {
  test(`${key} flown from its start to its debrief: grade S without a mistake, every measured value the flight model's own`, async (t) => {
    const flight = PLANS.find((p) => p.key === key), r = await flyMission(flight.id, flight.plan, { maxS: 600 }), sys = r.page.loop.sys;
    const { checks, nums } = judge({ flight, def: MISSIONS.missions.find((m) => m.id === flight.id), events: r.events, S: r.S, end: { sw: sys.sw, mainV: sys.out.elec.mainV, annun: sys.out.annun }, P: r.page.P, world: r.page.world });
    assert.ok(checks.length > 8);
    for (const [ok, m] of checks) assert.ok(ok, m);
    t.diagnostic(JSON.stringify(nums));
  });
}
