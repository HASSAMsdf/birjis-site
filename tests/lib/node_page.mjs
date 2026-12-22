// The page's test pilot in Node (Phase 7, decision ق195): tests/lib/page_pilot.cjs flies through window.__sim and window.__flight;
// here a stand-in of both over the same sim/hook.js rig the page builds (site/v2/flight/main.js), so every mission is flown in
// seconds and the browser test (tests/flight_missions_fly_test.js) repeats the same script on the page's own loop.
//
// nodePage({ missions, checklists }?) → { hook, sim, F, P, world }: sim and F have the members the script uses.
// flyMission(id, plan, { seed, attempt, aids, maxS, leave }) → { hook, events (the mission's), S (the script's), state, page }
//   the mission's own start, then the script to the mission's end; leave: [items] (none by default): the walk round the aircraft is done as the test
//   does on the page's cards (every point, each thing put right but those in leave, then aboard) and puts the installs back.
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createLoop } from "../../sim/loop.js";
import { createSimHook } from "../../sim/hook.js";
import { createSystems } from "../../sim/systems.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirdata } from "../../sim/airdata.js";
import { createAutopilot } from "../../sim/autopilot.js";
import { createGround } from "../../sim/ground.js";
import { createNav } from "../../sim/nav.js";
import * as pilotLib from "../sim/lib/pilot.mjs";

const require = createRequire(import.meta.url);
const PP = require("./page_pilot.cjs");
export const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));

export function nodePage({ missions = J("data/missions.json"), checklists = J("data/checklists.json"), variant = "2017-2022" } = {}) {
  const P = makeParams(J("data/c172s-training-values.json")), world = J("data/world.json"), controls = J("data/cockpit-controls.json"), avionics = J("data/avionics.json");
  const pk = world.airports[0].parking[0];
  const makeSys = (start, env) => createSystems(P, { controls, variant, seed: 1, start, env, avionics, world });
  const fdm = createFdm(P, { ground: createGround(world, createNav(world)), world, state: { x_m: pk.pos[0], z_m: pk.pos[1], hdg_deg: pk.hdg, onGround: true } });
  fdm.setChocks(true);
  const loop = createLoop({ P, sys: makeSys("cold"), fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
  const hook = createSimHook({ P, loop, world, makeSys, missions, checklists });
  hook.pause();
  const sim = { state: () => hook.state(), input: (o) => hook.input(o), step: (n) => hook.step(n), events: () => hook.events() };
  const F = { P, get sys() { return loop.sys; }, get env() { return loop.env; }, set: (id, v) => loop.sys.set(id, v), mission: { state: () => hook.mission.state(), current: () => (hook.mission.active ? hook.mission.current() : null) } };
  return { hook, loop, sim, F, P, world };
}

export async function flyMission(id, plan, { seed = 1, attempt = 1, aids = "none", maxS = 2400, leave = [], tick = null, page = null } = {}) {
  const N = page || nodePage(), { hook } = N;
  hook.mission.start(id, { seed, attempt, aids });
  const C = await PP.config(ROOT, { track: true, ...plan });
  const events = [], drain = () => { events.push(...hook.mission.events()); };
  const w0 = globalThis.window;
  globalThis.window = { __pilotLib: pilotLib, __flight: N.F, __sim: N.sim };
  try {
    PP.script(C);
    const M = globalThis.window.__mpilot;
    const t0 = hook.state().t;
    let r = { done: false };
    while (!r.done && hook.state().t - t0 < maxS) {
      r = M.run(300);
      drain();
      if (tick) tick(hook, r);
      if (r.phase === "walk") {
        for (const p of hook.mission.state().walk.points) for (const e of hook.mission.walk(p)) if (e.kind === "walk_seen") for (const it of e.items) if (!leave.includes(it)) hook.mission.fix(it);
        hook.mission.board();
        M.go("before_start");
      }
      if (r.phase === "install") { for (const it of ["chocks", "pitot_cover"]) hook.mission.install(it); M.go("wait"); }
    }
    drain();
    return { hook, events, S: M.S, state: hook.mission.state(), end: hook.state(), page: N, C };
  } finally { globalThis.window = w0; }
}
