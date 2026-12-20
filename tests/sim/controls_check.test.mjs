// node --test tests/sim/ : step B6 (decision ق69), every cockpit control operated through sim/systems.js and judged against
// its function by tools/flight/controls_check.mjs (the same judge as the browser test, tools/flight/controls_expect.mjs).
// Fails when a row is not ok in the cockpit or in the air, when docs/controls-check.json is stale, and when the judge
// would pass a control that does nothing (it must not be a rubber stamp).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createSystems } from "../../sim/systems.js";
import { loadCtx, checkAll, render, OUT_FILE } from "../../tools/flight/controls_check.mjs";
import { snap, judge } from "../../tools/flight/controls_expect.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const ctx = loadCtx();
const res = checkAll(ctx);

test("every one of the controls is checked, in both states, in its variants", () => {
  assert.equal(Object.keys(res).length, ctx.rows.length);
  for (const row of ctx.rows) {
    const r = res[row.id];
    assert.ok(r, row.id);
    assert.deepEqual(r.variants, row.variant ? [row.variant] : ["2017-2022", "2023+"], row.id);
    assert.equal(r.operable, row.type !== "display", row.id);
    if (row.type === "display") assert.ok(r.why, `${row.id}: a display row says why it is not operated`);
  }
});

test("every control does its job on the ground (power on, engine running) and in the air", () => {
  const bad = Object.entries(res).filter(([, r]) => !r.cockpit.ok || !r.air.ok).map(([id, r]) => `${id}: ${r.cockpit.ok ? "" : `cockpit ${r.cockpit.how}`} ${r.air.ok ? "" : `air ${r.air.how}`}`);
  assert.deepEqual(bad, []);
});

test("docs/controls-check.json is up to date (node tools/flight/controls_check.mjs)", () => {
  assert.equal(fs.readFileSync(ROOT + OUT_FILE, "utf8"), render(res));
});

test("the judge fails a control that does nothing or the wrong thing", () => {
  const env = ctx.ENVS.air;
  const s = createSystems(ctx.P, { controls: ctx.C, variant: "2023+", seed: 1, start: "air", env, avionics: ctx.AV, world: ctx.W });
  for (let i = 0; i < 30; i++) s.step(1 / 60, env);
  const row = (id) => ctx.rows.find((r) => r.id === id);
  const A = snap(s, env);
  const fake = (mut) => { const B = JSON.parse(JSON.stringify(A)); mut(B); return B; };
  // the throttle pushed in but the rpm does not move
  assert.equal(judge(row("throttle"), A, fake((B) => { B.sw["eng.throttle"] += 0.1; }), ctx).ok, false);
  // a breaker pulled but its load still fed
  assert.equal(judge(row("cb_ess_comm1"), A, fake((B) => { B.sw["cb.ess_comm1"] = "OUT"; }), ctx).ok, false);
  // the COM outer knob turned but the standby frequency stays
  assert.equal(judge(row("com_outer"), A, fake((B) => { B.sw["radio.com_outer"] = (B.sw["radio.com_outer"] || 0) + 1; }), ctx).ok, false);
  // the talk switch held but nothing transmits
  assert.equal(judge(row("ptt"), A, fake((B) => { B.held["radio.ptt"] = true; B.sw["radio.ptt"] = (Number(B.sw["radio.ptt"]) || 0) + 1; }), ctx).ok, false);
  // the landing light switched on but not drawing current
  assert.equal(judge(row("land"), A, fake((B) => { B.sw["lights.land"] = "ON"; }), ctx).ok, false);
  // the HDG knob turned two clicks but the bug moved one
  assert.equal(judge(row("hdg"), A, fake((B) => { B.sw["ap.hdg_bug"] = (B.sw["ap.hdg_bug"] || 0) + 2; B.out.av.ap.hdg_bug = A.out.av.ap.hdg_bug + 1; }), ctx).ok, false);
});

// the review of step B6-B: rules that let a control pass while it did nothing, or judged the wrong thing
const STEP = 1 / 60;
const runFor = (s, sec, env) => { for (let i = 0; i < Math.round(sec / STEP); i++) s.step(STEP, env); };
const rowOf = (id) => ctx.rows.find((r) => r.id === id);
function sysIn(state, variant = "2023+", o = {}) {
  const env = o.env || ctx.ENVS[state];
  const s = createSystems(ctx.P, { controls: ctx.C, variant, seed: 1, start: state === "air" ? "air" : "running", env, avionics: ctx.AV, world: ctx.W, ...(o.fuel_gal ? { fuel_gal: o.fuel_gal } : {}) });
  runFor(s, 0.5, env);
  return { s, env };
}
const fakeOf = (A, mut) => { const B = JSON.parse(JSON.stringify(A)); mut(B); return B; };

test("review B6-B R1: a lean or rich mixture move must change the fuel flow that way", () => {
  for (const state of ["cockpit", "air"]) {
    const { s, env } = sysIn(state);
    const A = snap(s, env);
    s.turn("mixture", -10); runFor(s, 1.5, env);
    const B = snap(s, env);
    assert.equal(judge(rowOf("mixture"), A, B, ctx).ok, true, `${state}: the real lean move`);
    assert.equal(judge(rowOf("mixture"), A, B, ctx).effect, true);
    // the lever moved lean, the fuel flow stayed (a mixture that works only at cut-off)
    assert.equal(judge(rowOf("mixture"), A, fakeOf(A, (X) => { X.sw["eng.mixture"] = B.sw["eng.mixture"]; }), ctx).ok, false, `${state}: lean without a fuel-flow change`);
    // the lever moved rich, the fuel flow went down
    assert.equal(judge(rowOf("mixture"), B, fakeOf(B, (X) => { X.sw["eng.mixture"] = A.sw["eng.mixture"]; X.out.eng.ff_gph = B.out.eng.ff_gph - 0.5; }), ctx).ok, false, `${state}: rich with less fuel`);
  }
  // full rich already: a push further does not move the lever, and nothing changes
  const { s, env } = sysIn("cockpit");
  const A = snap(s, env);
  s.turn("mixture", 5); runFor(s, 0.5, env);
  const r = judge(rowOf("mixture"), A, snap(s, env), ctx);
  assert.deepEqual([r.ok, r.effect], [true, false], r.how);
});
