// node --test tests/sim/ : three missions flown to their debrief in Node by the page's own test pilot (Phase 7, ق195): the strongest
// crosswind (m5d), the engine failure with its list and the landing ahead (m6), the alternator's failure handled in the circuit (m7).
// The flights and the judge are those of the browser test (tests/flight_missions_fly_test.js flies them all in the page): every
// measured value of the debrief is found again from the flight model's own track. About half a minute.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { flyMission, nodePage, ROOT } from "../lib/node_page.mjs";
import { createInputModel } from "../../site/v2/flight/controls.js";
import { MAX_STEPS, STEP } from "../../sim/loop.js";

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

// R-MP-1 (ق215): the page's own controls (createInputModel with its default auto-rudder) between the pilot and the aircraft, and
// nobody ever touches the rudder strip: the pilot's rudder is dropped, his toe brakes go through the pedals' sheet. In calm wind the
// roll must stay on the runway: before the fix the trimmed flight's rudder (0.059 right) stayed on the nose wheel after touchdown
// and the aircraft went onto the grass at 45 kt.
test("m5a with nobody on the rudder: the trimmed flight's rudder does not steer the roll, the aircraft stays on the runway (R-MP-1)", async (t) => {
  const N = nodePage(), { loop, sim } = N, hand = [0, 0, 0], put = sim.input, step = sim.step, end = N.world.airports[0].runways[0].ends.find((e) => e.id === "27");
  const m = createInputModel({ P: N.P, controls: JSON.parse(readFileSync(ROOT + "data/cockpit-controls.json", "utf8")), settings: { autoRudder: true } });
  const apply = (sets) => { for (const [id, v] of sets) loop.sys.set(id, v); };
  const roll = { first: null, last: null, off: 0 };
  sim.input = (o) => { const { pedals, ...rest } = o; if (pedals) { hand[1] = pedals[1]; hand[2] = pedals[2]; apply(m.hand("pedals", hand, loop.sys.sw)); } return put(rest); };
  sim.step = (n) => {
    const e = loop.env, dt = n * STEP;
    apply(m.tick(dt, { sw: loop.sys.sw, onGround: e.onGround !== false, slip: loop.ad ? loop.ad.slip : 0, flightDt: Math.min(dt, MAX_STEPS * STEP) }).sets);
    if (roll.first === null) roll.first = loop.sys.sw["ctl.pedals"][0];
    const r = step(n), s = sim.state();
    if (s.onGround) { roll.last = loop.sys.sw["ctl.pedals"][0]; roll.off = Math.max(roll.off, Math.abs(s.z_m - end.thr[1])); }
    return r;
  };
  const r = await flyMission("m5a_xwind", { start: "final" }, { maxS: 600, page: N });
  t.diagnostic(JSON.stringify({ rest: roll.first, last: roll.last, off_m: roll.off, points: r.state.result && r.state.result.points }));
  assert.ok(Math.abs(roll.first) > 0.03, `the trimmed flight holds a rudder: ${roll.first}`);
  assert.deepEqual(r.S.events.filter((e) => e.kind === "runway_excursion"), [], "no wheel on the grass");
  assert.equal(roll.last, 0, "the pedals are in the middle at the end of the roll");
  assert.equal(r.state.result.criteria.find((c) => c.id === "excursion").pass, true);
});
