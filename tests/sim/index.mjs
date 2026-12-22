// The Node suite of the live cockpit's pure modules: every *.test.mjs in this folder.
//
// `node tests/sim/index.mjs` (check.sh; also `cd tests/sim && node index.mjs`) runs the files in parallel child processes
// (node:test's run(), one process per file, cores − 1 at a time, or BIRJIS_SIM_JOBS) and prints one TAP report with the usual totals; the exit
// code is 1 when any test fails. The tests are pure and deterministic and none shares a file with another, so the order
// does not matter; the time does: one after the other the suite takes over 2 minutes since the F10 calibration and the
// F12 autopilot tests (decision ق112).
//
// Under `node --test tests/sim/` (Node 22 takes a directory argument as a module path: package.json "main" points here)
// this file is itself a test child, so it loads the files one after the other in its own process, as before.
// `node --test tests/sim/*.test.mjs` is the same parallel run through Node's own runner.
import fs from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";

const dir = new URL("./", import.meta.url);
const files = fs.readdirSync(dir).filter((n) => n.endsWith(".test.mjs")).sort();

if (process.env.NODE_TEST_CONTEXT || process.env.BIRJIS_SIM_SERIAL) {
  for (const f of files) await import(new URL(f, dir));
} else {
  const { run } = await import("node:test");
  const { tap } = await import("node:test/reporters");
  const stream = run({
    files: files.map((f) => fileURLToPath(new URL(f, dir))),
    concurrency: Number(process.env.BIRJIS_SIM_JOBS) || Math.max(1, os.availableParallelism() - 1),   // CHECK_JOBS=3 ./check.sh sets 1: the suite is one step among others
  });
  stream.on("test:fail", (ev) => {
    if (!ev.todo && !ev.skip) process.exitCode = 1;
  });
  stream.compose(tap).pipe(process.stdout);
}
