// node --test tests/sim/ : the «slower than real time» notice (Phase 6, lane B, decision ق161; site/v2/flight/perf.js
// createSlowWatch). sim/loop.js steps at most MAX_STEPS = 8 fixed steps of 1/120 s a frame (ق143), so a frame slower than
// 66.7 ms leaves the flight behind real time; the watch says so once the flight time over the last game.slow_s seconds is under
// game.slow_ratio of the real time, and takes it back when the window is at or over it again.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { STEP, MAX_STEPS, MAX_FRAME } from "../../sim/loop.js";
import { createSlowWatch } from "../../site/v2/flight/perf.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const DATA = JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8"));
const P = makeParams(DATA);
const RATIO = P.v("game.slow_ratio"), HOLD = P.v("game.slow_s");

test("the notice's two rows are game values", () => {
  for (const id of ["game.slow_ratio", "game.slow_s"]) {
    const r = P.entry(id);
    assert.equal(r.source, "قيمة لعبة", id); assert.equal(r.sourceUrl, "", id); assert.equal(r.verified, false, id);
    assert.match(r.condition, /[؀-ۿ]/, `${id}: condition in Arabic`);
  }
  assert.ok(RATIO > 0 && RATIO < 1 && HOLD > 0);
});

// a frame of `ms` real milliseconds: the flight time the loop gives it (sim/loop.js: at most MAX_STEPS steps, a frame over
// MAX_FRAME dropped to it)
const simOf = (ms) => Math.min(MAX_STEPS, Math.floor(Math.min(ms / 1000, MAX_FRAME) / STEP + 1e-9)) * STEP;

test("frames of 100 ms (10 a second): the flight runs at 2/3 of real time and the notice comes after the window", () => {
  const w = createSlowWatch({ ratio: RATIO, holdS: HOLD });
  let t = 0, shownAt = null, r;
  for (let i = 0; i < 60; i++) { r = w.update(simOf(100), 0.1); t += 0.1; if (r.slow && shownAt === null) shownAt = t; }
  assert.ok(Math.abs(r.ratio - (8 * STEP) / 0.1) < 1e-6, `ratio ${r.ratio.toFixed(3)} = 8 steps of 1/120 s in 0.1 s`);
  assert.ok(shownAt !== null && shownAt >= HOLD - 1e-9 && shownAt <= HOLD + 0.1 + 1e-9, `shown after ${shownAt} s (window ${HOLD} s)`);
});

test("frames of 50 ms (20 a second) and 16.7 ms (60): the flight keeps real time, no notice", () => {
  for (const ms of [50, 1000 / 60]) {
    const w = createSlowWatch({ ratio: RATIO, holdS: HOLD });
    // the loop keeps the remainder between frames (sim/loop.js advance: the same accumulator, the same caps)
    let acc = 0, any = false;
    for (let i = 0; i < 300; i++) {
      acc += Math.min(ms / 1000, MAX_FRAME);
      let n = 0;
      while (acc >= STEP && n < MAX_STEPS) { acc -= STEP; n++; }
      if (n === MAX_STEPS) acc = Math.min(acc, STEP);
      any = w.update(n * STEP, ms / 1000).slow || any;
    }
    assert.equal(any, false, `${ms.toFixed(1)} ms frames: never slow`);
  }
});

test("one long hitch (a garbage collection, a chunk build) does not show it; a steady slow device does; recovery hides it", () => {
  const w = createSlowWatch({ ratio: RATIO, holdS: HOLD });
  for (let i = 0; i < 120; i++) w.update(simOf(1000 / 60), 1 / 60);
  assert.equal(w.update(simOf(300), 0.3).slow, false, "a single 300 ms frame inside a window of good ones");
  for (let i = 0; i < 25; i++) w.update(simOf(100), 0.1);
  assert.equal(w.slow, true, "2.5 s of 100 ms frames");
  let hiddenAfter = null;
  for (let i = 1; i <= 300; i++) { if (!w.update(simOf(1000 / 60), 1 / 60).slow) { hiddenAfter = i / 60; break; } }
  assert.ok(hiddenAfter !== null && hiddenAfter <= HOLD + 1e-9, `hidden ${hiddenAfter?.toFixed(2)} s after the frames got fast again`);
});

test("reset (pause, hidden page, restart) empties the window; bad input is ignored", () => {
  const w = createSlowWatch({ ratio: RATIO, holdS: HOLD });
  for (let i = 0; i < 30; i++) w.update(simOf(100), 0.1);
  assert.equal(w.slow, true);
  w.reset();
  assert.equal(w.slow, false);
  assert.equal(w.update(simOf(100), 0.1).slow, false, "one slow frame after the reset: the window is not full");
  assert.equal(w.update(NaN, 0.1).slow, false); assert.equal(w.update(0.1, 0).slow, false); assert.equal(w.update(-1, 0.1).slow, false);
});
