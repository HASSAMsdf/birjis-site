// node tests/sim/index.mjs : site/v2/flight/perf.js, the flight screen's frame budget (Phase 5, W10; docs/flight-model-plan.md
// §4 «Performance»): the stage clock, the medians and 95th percentiles of the last frames (and the sim scaled to a 60 fps
// frame's two steps), and the adaptive pixel ratio: down to 1 after 2 s of frames over 22 ms, back up after frames that keep up
// with a 60 Hz screen, the wait doubled when it fell again soon after a rise, nothing with a cap of 1.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  STAGES, quantile, createStageClock, createFrameStats, createDprGovernor, DPR_CAP, DPR_FLOOR, DPR_OVER_MS, DPR_OVER_S, DPR_UP_MS,
  DPR_UP_S, DPR_UP_MAX_S, DPR_WIN_S, STEPS_60, PERF_FRAMES,
} from "../../site/v2/flight/perf.js";

const SRC = fs.readFileSync(fileURLToPath(new URL("../../site/v2/flight/perf.js", import.meta.url)), "utf8");

test("perf.js is pure: no import, no DOM, no clock, no randomness", () => {
  const code = SRC.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
  assert.doesNotMatch(code, /^\s*import\b/m);
  for (const bad of ["Math.random", "Date.now", "performance.", "document", "window", "requestAnimationFrame"]) assert.ok(!code.includes(bad), bad);
  assert.deepEqual(STAGES, ["input", "sim", "news", "modes", "camera", "displays", "hits", "sound", "render", "html"]);
  assert.equal(STEPS_60, 2);
  // the plan's budget (§4): cap 1.5, down to 1.0 after 2 s over 22 ms
  assert.deepEqual([DPR_CAP, DPR_FLOOR, DPR_OVER_MS, DPR_OVER_S], [1.5, 1, 22, 2]);
});

test("quantile: linear between ranks, empty → 0, non-numbers ignored", () => {
  assert.equal(quantile([], 0.5), 0);
  assert.equal(quantile([3], 0.95), 3);
  assert.equal(quantile([4, 1, 3, 2], 0.5), 2.5);
  assert.equal(quantile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], 0.95), 20);
  assert.equal(quantile([1, NaN, null, 3], 1), 3);
});

test("the stage clock: laps add up to the frame, the stages not reached are 0", () => {
  let t = 100;
  const c = createStageClock(() => t);
  c.start();
  t += 0.5; assert.equal(c.lap("input"), 0.5);
  t += 2; c.lap("sim");
  t += 1; c.lap("displays");
  t += 0.25; c.lap("sim");   // a stage met twice in one frame adds up
  t += 4; c.lap("render");
  assert.equal(c.stages.sim, 2.25);
  assert.equal(c.stages.modes, 0);
  assert.equal(c.total(), 7.75);
  assert.equal(STAGES.reduce((a, s) => a + c.stages[s], 0), 7.75);
  c.start();
  assert.equal(c.stages.sim, 0, "a new frame starts from zero");
  assert.throws(() => createStageClock(null));
});

test("the frame stats: p50/p95 per stage, sim+displays as run and as a 60 fps frame (2 steps), only the last frames", () => {
  const S = createFrameStats({ size: 100 });
  for (let i = 0; i < 100; i++) {
    // 8 steps a frame (a slow SwiftShader frame): the sim 0.4 ms a step, the displays 1 ms, one frame in 20 a 5 ms display
    S.add({ stages: { sim: 3.2, displays: i % 20 === 0 ? 5 : 1, render: 10 + (i % 10) }, steps: 8, interval: 150, calls: 33, triangles: 83000, dpr: 1, rendered: true });
  }
  const s = S.summary();
  assert.equal(s.n, 100);
  assert.equal(s.p50.sim, 3.2);
  assert.equal(s.p50.displays, 1);
  assert.ok(s.p95.displays > 1 && s.p95.displays <= 5);
  assert.equal(s.max.displays, 5);
  assert.ok(Math.abs(s.simDisplays.p50 - 4.2) < 1e-12);
  assert.ok(Math.abs(s.sim2Displays.p50 - (0.8 + 1)) < 1e-12, "the sim scaled to two steps");
  assert.ok(Math.abs(s.p50.frame - (3.2 + 1 + 14.5)) < 1e-12, "the frame is the sum of its stages");
  assert.equal(s.calls.max, 33);
  assert.equal(s.triangles.last, 83000);
  assert.equal(s.steps.max, 8);
  assert.equal(s.interval.p50, 150);
  // only the last `size` frames; frames without a step are left out of the 60 fps estimate
  for (let i = 0; i < 100; i++) S.add({ stages: { sim: 0.1, displays: 0 }, steps: 0, rendered: false });
  const z = S.summary();
  assert.equal(z.n, 100);
  assert.equal(z.p95.sim, 0.1);
  assert.equal(z.sim2Displays.n, 0);
  assert.equal(z.rendered, 0);
  S.reset();
  assert.equal(S.summary().n, 0);
  assert.equal(createFrameStats().summary().n, 0);
  assert.equal(PERF_FRAMES, 240);
});

// feed a governor `s` seconds of frames of `ms` each
const feed = (g, ms, s) => { let d = g.dpr; for (let t = 0; t < s; t += ms / 1000) d = g.update(ms, ms / 1000); return d; };

test("the adaptive pixel ratio: 1.5 → 1.0 after 2 s over 22 ms, not before; a few long frames do not drop it", () => {
  const g = createDprGovernor({ cap: 1.5 });
  assert.equal(g.dpr, 1.5);
  assert.equal(feed(g, 16.7, 10), 1.5, "60 fps: stays");
  assert.equal(feed(g, 30, 1.5), 1.5, "1.5 s of 33 fps: not yet");
  assert.equal(feed(g, 30, 1), 1, "past 2 s: down to the floor");
  assert.equal(g.state().drops, 1);
  // a hitch: 10 long frames among 60 fps ones never drops it (the median)
  const h = createDprGovernor({ cap: 1.5 });
  for (let i = 0; i < 600; i++) h.update(i % 12 === 0 ? 120 : 16.7);
  assert.equal(h.dpr, 1.5);
  // frames just at 22 ms stay; just over drop
  assert.equal(feed(createDprGovernor({ cap: 1.5 }), DPR_OVER_MS, 5), 1.5);
  assert.equal(feed(createDprGovernor({ cap: 1.5 }), DPR_OVER_MS + 0.5, 5), 1);
});

test("the adaptive pixel ratio: back up after frames that keep up, with a wait that doubles when it falls again", () => {
  const g = createDprGovernor({ cap: 1.5 });
  feed(g, 40, 3);
  assert.equal(g.dpr, 1);
  assert.equal(feed(g, 20, 10), 1, "45–55 fps at the floor: no rise (not ≤ 18 ms)");
  assert.equal(feed(g, 16.7, DPR_UP_S - 0.5), 1, "not before the wait");
  assert.equal(feed(g, 16.7, 1), 1.5, "after the wait at 60 fps: back to the cap");
  assert.equal(g.state().rises, 1);
  // it falls again right away: the next wait is twice as long
  feed(g, 40, 3);
  assert.equal(g.dpr, 1);
  assert.equal(g.state().upS, DPR_UP_S * 2);
  assert.equal(feed(g, 16.7, DPR_UP_S + 1), 1, "the first wait is not enough any more");
  assert.equal(feed(g, 16.7, DPR_UP_S), 1.5, "the doubled wait is");
  // the wait never grows past the maximum
  for (let i = 0; i < 12; i++) { feed(g, 16.7, g.state().upS + 0.6); assert.equal(g.dpr, 1.5); feed(g, 40, 3); assert.equal(g.dpr, 1); }
  assert.equal(g.state().upS, DPR_UP_MAX_S);
  // a drop long after a rise keeps the wait
  const k = createDprGovernor({ cap: 2 });
  feed(k, 40, 3); feed(k, 16.7, DPR_UP_S + 1);
  assert.equal(k.dpr, 2);
  feed(k, 16.7, 60); feed(k, 40, 3);
  assert.equal(k.dpr, 1);
  assert.equal(k.state().upS, DPR_UP_S);
  assert.ok(DPR_UP_MS > 1000 / 60 && DPR_UP_MS < DPR_OVER_MS);
  assert.ok(DPR_WIN_S > 0 && DPR_WIN_S < DPR_OVER_S);
});

test("the adaptive pixel ratio: a cap of 1 (a 1x screen, quality low) changes nothing; reset; bad input ignored", () => {
  const g = createDprGovernor({ cap: 1 });
  assert.equal(feed(g, 100, 10), 1);
  assert.equal(g.state().drops, 0);
  const h = createDprGovernor({ cap: 1.25 });
  assert.equal(h.update(NaN), 1.25);
  assert.equal(h.update(-5), 1.25);
  feed(h, 40, 3);
  assert.equal(h.dpr, 1);
  h.reset(1.5);
  assert.equal(h.dpr, 1.5);
  assert.equal(h.state().drops, 0);
  assert.throws(() => createDprGovernor({ overMs: "x" }));
});
