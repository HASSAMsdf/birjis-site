// A worker thread of tests/sim/loop.test.mjs: one more run of the cold flight (tests/sim/lib/cold_flight.mjs) beside the
// test's own, so the determinism checks cost no extra wall time (ق114).
//   workerData.mode "full"     from the cold aircraft to the shutdown
//   workerData.mode "restore"  waits for a snapshot (the main run's flight.serialize() at mid-way), restores a fresh flight
//                              from it and flies on to the shutdown
// Posts { end } = endOf(flight), or { error } with the message.
import { parentPort, workerData } from "node:worker_threads";
import { createColdFlight, flightData, endOf } from "./cold_flight.mjs";

const D = flightData();
const make = () => createColdFlight({ values: D.values, data: D.data, seed: workerData.seed ?? 1 });
function finish(f) {
  try { f.run(); parentPort.postMessage({ end: endOf(f) }); } catch (err) { parentPort.postMessage({ error: String(err && err.stack || err) }); }
}
if (workerData.mode === "full") finish(make());
else if (workerData.mode === "restore") {
  parentPort.once("message", (snap) => {
    const f = make();
    try { f.restore(snap); } catch (err) { parentPort.postMessage({ error: String(err && err.stack || err) }); return; }
    finish(f);
  });
} else parentPort.postMessage({ error: `unknown mode ${workerData.mode}` });
