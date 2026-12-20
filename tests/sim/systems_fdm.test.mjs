// node --test tests/sim/ : the systems side of the flight model (step F9, decisions ق96–ق98): the constants written once,
// the propeller's thrust and torque for the FDM, the autotrim (env.ap_trim), the ELT's impact switch once per crash and the
// engine stopped by a crash (env.crash_cause). docs/flight-contract.md «Phase 4, lane 1 (systems hook, calibration)».
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { KT, RHO0 } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

test("ق98: the knot and the sea-level density are written once (sim/atmosphere.js), not again in the systems, engine, page or judge", () => {
  assert.equal(KT, 1852 / 3600);
  assert.ok(Math.abs(RHO0 - 1.225) < 1e-7, `RHO0 ${RHO0}`);
  const files = ["sim/systems.js", "sim/engine.js", "site/v2/flight/modes.js", "site/v2/flight/main.js", "tools/flight/controls_expect.mjs", "tools/flight/controls_check.mjs"];
  for (const f of files) {
    const src = fs.readFileSync(ROOT + f, "utf8").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
    assert.doesNotMatch(src, /0\.514444|\b1\.225\b|KT_MS\s*=|RHO0\s*=/, `${f}: a constant of sim/atmosphere.js written again`);
  }
});
