// node --test tests/sim/landing.test.mjs : the end of a flight (sim/landing.js, decision ق264): when the card comes and what it may say.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeParams } from "../../sim/params.js";
import { createLandingWatch, FT_PER_M } from "../../sim/landing.js";

const J = (p) => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), "utf8"));
const P = makeParams(J("data/c172s-training-values.json")), world = J("data/world.json");
const LIM = P.v("limit.sink_fps"), SOFT = LIM * P.v("score.sink_smooth_frac"), STOP = P.v("game.landing.stop_kt"), WAIT = P.v("game.landing.stop_s"), MIN = P.v("game.log_min_air_s");
const AIM = world.standards.markings.aiming_start_ft.v, ZONE = P.v("acs.touchdown_ft"), CENTER = P.v("game.landing.center_ft");
const td = (t, o = {}) => ({ t, kind: "touchdown", wheel: "main_l", sink_fps: SOFT / 2, airport: "XSDR", rwy: "27", x_from_thr_m: (AIM + 100) / FT_PER_M, cl_dev_m: 0.5, ...o });
// a watch and a clock: roll(s, gs, events) runs s seconds at that ground speed, ten frames a second, the events in the first
function rig(o = {}) {
  const W = createLandingWatch({ P, world, ...o }); let t = o.t || 0; const got = [];
  return { W, got, get t() { return t; }, roll(s, gs_kt, onGround = true, events = []) { for (let i = 0; i < Math.round(s * 10); i++) { t += 0.1; const r = W.update({ t, onGround, gs_kt, events: i ? [] : events }); if (r) got.push(r); } } };
}
const flown = (e = {}, o = {}) => { const r = rig(o); r.roll(5, 40, true); r.roll(120, 80, false, [{ t: r.t, kind: "liftoff" }]); r.roll(20, 40, true, [td(r.t, e)]); return r; };

test("no flight, no card: standing, taxiing and stopping on the ground say nothing", () => {
  const r = rig(); r.roll(10, 0); r.roll(20, 12); r.roll(10, 0);
  assert.deepEqual(r.got, []);
});
test("a landing: the card once, a few seconds after it has all but stopped, and not while it still rolls", () => {
  const r = flown(); assert.equal(r.got.length, 0, "still rolling");
  r.roll(WAIT - 0.5, STOP - 1); assert.equal(r.got.length, 0, "too early");
  r.roll(2, STOP + 3); r.roll(WAIT - 0.5, 0); assert.equal(r.got.length, 0, "the wait starts again after it moved");
  r.roll(2, 0); assert.equal(r.got.length, 1);
  const L = r.got[0];
  assert.ok(L.safe && !L.why.length && L.rwy === "27" && L.sink === "soft" && L.center && L.zone === "in" && L.past_ft === 100, JSON.stringify(L));
  assert.ok(Math.abs(L.air_s - 120) < 1);
  r.roll(30, 0); r.roll(20, 12); r.roll(20, 0); assert.equal(r.got.length, 1, "once for one landing, also after a taxi");
});
test("«كمّل الطيران»: another take-off gives another card; a touch and go gives none", () => {
  const r = flown(); r.roll(60, 70, false, [{ t: r.t, kind: "liftoff" }]); assert.equal(r.got.length, 0);
  r.roll(10, 30, true, [td(r.t)]); r.roll(WAIT + 1, 0); assert.equal(r.got.length, 1);
  assert.ok(Math.abs(r.got[0].air_s - 60) < 1, "the air time of its own stretch");
  r.roll(60, 70, false, [{ t: r.t, kind: "liftoff" }]); r.roll(10, 30, true, [td(r.t)]); r.roll(WAIT + 1, 0); assert.equal(r.got.length, 2);
});
test("a hop of a second off the runway is no landing: no card and no points, unless it ended badly; two hops are not one flight", () => {
  const hop = (r, e = {}, s = 1) => { r.roll(s, 50, false, [{ t: r.t, kind: "liftoff" }]); r.roll(10, 40, true, [td(r.t, e)]); };
  const r = rig(); r.roll(5, 40); hop(r); hop(r, {}, 2); r.roll(WAIT + 1, 0); assert.deepEqual(r.got, []);
  hop(r, {}, MIN + 2); r.roll(WAIT + 1, 0); assert.equal(r.got.length, 1); assert.ok(r.got[0].safe && r.got[0].touches === 1);
  const h = rig(); h.roll(5, 40); hop(h, { sink_fps: LIM + 1 }); h.roll(WAIT + 1, 0); assert.deepEqual(h.got.map((L) => L.why), [["hard"]]);
  const o = rig(); o.roll(5, 40); hop(o, { rwy: null }); o.roll(WAIT + 1, 0); assert.deepEqual(o.got.map((L) => L.why), [["off_runway"]]);
});
test("a start in the air counts as a flight", () => {
  const r = rig({ onGround: false, t: 50 }); r.roll(90, 65, false); r.roll(20, 40, true, [td(r.t)]); r.roll(WAIT + 1, 0);
  assert.equal(r.got.length, 1); assert.ok(r.got[0].safe);
});
test("a bounce is one landing: the hardest touch counts, the first one's place", () => {
  const r = flown({ sink_fps: SOFT / 2 });
  r.roll(MIN / 4, 50, false, [{ t: r.t, kind: "liftoff" }]); r.roll(10, 30, true, [td(r.t, { sink_fps: (SOFT + LIM) / 2, x_from_thr_m: 900 })]); r.roll(WAIT + 1, 0);
  const L = r.got[0]; assert.equal(L.touches, 2); assert.equal(L.sink, "firm"); assert.equal(L.past_ft, 100); assert.ok(L.safe);
});
test("never «بأمان»: beside a runway, a hard touch, off the paved ground after it, a tail strike", () => {
  const end = (e, ev = []) => { const r = flown(e); if (ev.length) r.roll(1, 25, true, ev.map((kind) => ({ t: r.t, kind }))); r.roll(WAIT + 1, 0); assert.equal(r.got.length, 1); return r.got[0]; };
  let L = end({ rwy: undefined, airport: undefined, x_from_thr_m: undefined, cl_dev_m: undefined }, ["runway_excursion"]);
  assert.deepEqual([L.safe, L.why, L.center, L.zone], [false, ["off_runway"], null, null]);
  L = end({ sink_fps: LIM + 0.2 }); assert.deepEqual([L.safe, L.why, L.sink], [false, ["hard"], "hard"]);
  L = end({}, ["runway_excursion"]); assert.deepEqual([L.safe, L.why], [false, ["excursion"]]);
  L = end({}, ["tail_strike"]); assert.deepEqual([L.safe, L.why], [false, ["tail_strike"]]);
  L = end({ sink_fps: LIM }); assert.ok(L.safe, "at the limit itself it is firm, not hard");
});
test("the line and the zone are said, not held against a safe landing", () => {
  const end = (e) => { const r = flown(e); r.roll(WAIT + 1, 0); return r.got[0]; };
  let L = end({ x_from_thr_m: (AIM + ZONE[1] + 50) / FT_PER_M }); assert.ok(L.safe && L.zone === "long");
  L = end({ x_from_thr_m: (AIM + ZONE[0] - 50) / FT_PER_M }); assert.ok(L.safe && L.zone === "short" && L.past_ft < 0);
  L = end({ cl_dev_m: -(CENTER + 3) / FT_PER_M }); assert.ok(L.safe && L.center === false && L.cl_ft === CENTER + 3);
});
test("a crash ends the watch: its own screen speaks, and the next flight starts clean", () => {
  const r = flown(); r.roll(1, 20, true, [{ t: r.t, kind: "crash", cause: "nose_over" }]); r.roll(WAIT + 2, 0); assert.equal(r.got.length, 0);
  r.W.reset({ t: r.t, onGround: true }); r.roll(WAIT + 2, 0); assert.equal(r.got.length, 0);
});
test("kept and put back in the middle of the wait", () => {
  const r = flown(); r.roll(1, 0); const k = r.W.serialize(), W = createLandingWatch({ P, world }); W.restore(k);
  assert.deepEqual(W.state(), r.W.state()); assert.ok(W.update({ t: r.t + WAIT, onGround: true, gs_kt: 0, events: [] }));
});
