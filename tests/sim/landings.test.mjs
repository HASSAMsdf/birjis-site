// node --test tests/sim/ : landings (Phase 5, lane 1, L1a; decisions ق119–ق122, ق124). A student who flares the way the
// handbook teaches (FAA-H-8083-3C ch. 9: round out from 10–20 ft, touch down on the mains near the stall at idle, hold
// the back pressure) must not crash or strike the tail, at every CG and temperature; a really hard landing must still
// crash. The landings are the calibrator's own (tools/flight/fdm_calibrate.mjs landing(): the IM's short-field approach,
// 61 KIAS, flaps 30, 3°, the trim's power to 50 ft then idle, the test pilot's flare), and the drops are set straight
// into the fdm over flat ground. Deterministic, no browser, about 5 s.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readJson, lab, landing, FLAT, H } from "../../tools/flight/fdm_calibrate.mjs";
import { createFdm } from "../../sim/fdm.js";
import { KT, FT, DEG } from "../../sim/atmosphere.js";

const L = lab(readJson()), P = L.P;
const SINK = P.v("limit.sink_fps"), CRASH_SINK = P.v("limit.sink_crash_fps");
const LOADS = { FWD: L.FWD, MID: L.MID, AFT: L.AFT };
const TEMPS = [0, 20, 40];
const others = (r) => r.events.filter((k) => !["touchdown", "stall_horn"].includes(k));
const fmt = (r) => `${r.wheel} ${r.td_kias.toFixed(1)} KIAS, ${r.td_sink_fps.toFixed(2)} ft/s, ${r.td_pitch_deg.toFixed(2)}°, max ${r.pitch_max_deg.toFixed(2)}°`;

// a clean landing: stopped without a crash, on the mains first, under the gear's design sink, no tail strike, no stall,
// no hard landing; and nothing else happened but the touchdown (and the horn, which the handbook's touchdown sounds)
function clean(r, tag) {
  assert.ok(r.ok, `${tag}: stopped without a crash (${r.crashed && r.crashed.cause})`);
  assert.match(r.wheel, /^main_/, `${tag}: on the mains first (${r.wheel})`);
  assert.ok(r.td_sink_fps < SINK, `${tag}: sink ${r.td_sink_fps.toFixed(2)} ft/s under limit.sink_fps`);
  assert.ok(!r.tail_touched, `${tag}: no tail strike`);
  assert.deepEqual(others(r), [], `${tag}: no other event`);
}

// ---------------------------------------------------------------- the handbook's landing
for (const start_ft of [50, 300]) {
  test(`a stabilised approach from ${start_ft} ft at the handbook's speeds: FWD, MID and AFT CG at 0, 20 and 40 °C, a clean landing`, (t) => {
    for (const [n, load] of Object.entries(LOADS)) for (const tc of TEMPS) {
      const r = landing(L, tc, { load, start_ft });
      t.diagnostic(`${start_ft} ft ${n} ${tc} °C: ${fmt(r)}, roll ${r.roll_ft.toFixed(0)} ft`);
      clean(r, `${start_ft} ft ${n} ${tc} °C`);
      // near the stall, as the handbook says (Vso flaps 30 = 40 KIAS at 2550 lb), and nose up on the mains
      assert.ok(r.td_kias > 41 && r.td_kias < 48, `${n} ${tc}: touchdown ${r.td_kias.toFixed(1)} KIAS`);
      assert.ok(r.td_pitch_deg > 2 && r.td_pitch_deg < 7, `${n} ${tc}: pitch ${r.td_pitch_deg.toFixed(2)}°`);
    }
  });
}

// The yoke back over 2–4 s (the pilot's τ). From 20 ft (the top of the handbook's 10–20 ft round-out) with the IM's
// short-field roll (heavy braking, flaps up, the wheel full back after a second); from 15 ft, a lower round-out that
// touches a little faster (46–51 KIAS), with the IM's normal-landing roll (lower the nose wheel gently, minimum braking).
const normalRoll = (c) => { c.elevator = 0; c.flaps_deg = 30; };
test("a normal flare, the yoke coming back over 2, 3 and 4 s, from 20 and 15 ft: a clean landing at every CG", (t) => {
  for (const [flare_ft, extra] of [[20, {}], [15, { brake: 0.3, post: normalRoll }]]) for (const tau_s of [2, 3, 4]) for (const [n, load] of Object.entries(LOADS)) {
    const r = landing(L, 20, { load, flare_ft, tau_s, ...extra });
    t.diagnostic(`flare ${flare_ft} ft τ ${tau_s} s ${n}: ${fmt(r)}`);
    clean(r, `flare ${flare_ft} τ ${tau_s} ${n}`);
  }
});

// MISS (ق124): after the 15-ft round-out at the aft CG the touchdown is 46–49 KIAS, and the short-field roll's full-back
// wheel (a second after the touchdown) lifts the nose to the tail-strike attitude while the wing still lifts: a scrape
// about 2 s after the touchdown, slower than limit.sink_fps, never a crash.
test("MISS (ق124): a 15-ft round-out at the aft CG then the short-field roll's full-back wheel: a tail scrape, not a crash", (t) => {
  const r = landing(L, 20, { load: L.AFT, flare_ft: 15, tau_s: 2 });
  const td = r.event_list.find((e) => e.kind === "touchdown"), ts = r.event_list.filter((e) => e.kind === "tail_strike");
  t.diagnostic(`flare 15 τ 2 AFT 20 °C: ${fmt(r)}; tail ${ts.map((e) => `+${(e.t - td.t).toFixed(2)} s ${e.pitch_deg.toFixed(2)}°/${e.sink_fps.toFixed(2)} ft/s`).join(" ")}`);
  assert.ok(r.ok && !r.crashed);
  assert.match(r.wheel, /^main_/);
  assert.ok(ts.length >= 1, "the tail touches (the recorded miss)");
  for (const e of ts) {
    assert.ok(e.t - td.t > 1.5, "after the full-back pull, not in the flare");
    assert.ok(e.sink_fps < SINK && e.pitch_deg > 8.5 && e.pitch_deg < 9.2, `${e.pitch_deg.toFixed(2)}° ${e.sink_fps.toFixed(2)} ft/s`);
  }
});

// A late round-out from 10 ft (τ 2 s), the nose lowered after it (the IM's normal landing: lower the nose wheel gently,
// the minimum braking), over the whole grid of CG and temperature (review F1: three hand-picked cells, asserted «near
// 6 ft/s», hid a nose-first touchdown and a hard landing). Never a crash or a tail strike, never anything but the touchdown,
// the horn and a hard landing; the touchdowns' sink, and which cells touch nose first or hard, are the recorded envelope
// (MISS, ق124), asserted at today's values so a change shows. (With the short-field technique's full-back wheel and heavy
// braking after such a fast touchdown, about 54 KIAS, the tail touches: see notes in ق124.)
const LATE = { sink_fps: [2.7, 9.2], nose: ["AFT 0"], hard: ["FWD 40"] };
test("a late round-out from 10 ft at every CG and temperature: no crash, no tail strike; the recorded envelope of firm, hard and nose-first touchdowns (MISS, ق124)", (t) => {
  const nose = [], hard = [], sinks = [];
  for (const [n, load] of Object.entries(LOADS)) for (const tc of TEMPS) {
    const r = landing(L, tc, { load, flare_ft: 10, tau_s: 2, brake: 0.3, post: normalRoll });
    const tag = `${n} ${tc}`;
    t.diagnostic(`late ${tag} °C: ${fmt(r)}${r.events.includes("hard_landing") ? ", hard landing" : ""}`);
    assert.ok(r.ok && !r.crashed, `${tag}: no crash (${r.crashed && r.crashed.cause})`);
    assert.ok(!r.tail_touched, `${tag}: no tail strike`);
    assert.ok(r.td_sink_fps < CRASH_SINK, `${tag}: ${r.td_sink_fps.toFixed(2)} ft/s under limit.sink_crash_fps`);
    assert.deepEqual(others(r).filter((k) => k !== "hard_landing"), [], `${tag}: no other event`);
    if (!/^main_/.test(r.wheel)) nose.push(tag);
    if (r.events.includes("hard_landing")) hard.push(tag);
    sinks.push(r.td_sink_fps);
  }
  const lo = Math.min(...sinks), hi = Math.max(...sinks);
  t.diagnostic(`late round-out: ${lo.toFixed(2)}–${hi.toFixed(2)} ft/s; nose first ${nose.join(", ") || "none"}; hard ${hard.join(", ") || "none"}`);
  assert.ok(lo >= LATE.sink_fps[0] && hi <= LATE.sink_fps[1], `the sink ${lo.toFixed(2)}–${hi.toFixed(2)} ft/s (recorded ${LATE.sink_fps.join("–")})`);
  assert.deepEqual(nose, LATE.nose, "the nose-first cells (recorded)");
  assert.deepEqual(hard, LATE.hard, "the hard-landing cells (recorded)");
});

// ---------------------------------------------------------------- the abrupt pull (a recorded miss, ق124)
// Full back the moment the mains touch. The aircraft touches at 43–46 KIAS, above the stall: the wing still has lift to
// spare and the elevator (strong enough to stall the aircraft in the air, as the IM's spin entry needs) rotates it about
// the mains to the tail-strike attitude in about 0.3 s. That is a tail strike (a scrape, inspected after the flight),
// not a crash: the tail comes down slower than limit.sink_fps. Asserted at today's values, so a change shows here.
test("MISS (ق124): full back at the touchdown with the IM's brakes and flaps up: a tail strike under the crash speed, never a crash", (t) => {
  for (const [n, load] of Object.entries(LOADS)) for (const tc of TEMPS) {
    const r = landing(L, tc, { load, post: (c) => { c.elevator = 1; } });
    const ts = r.event_list.filter((e) => e.kind === "tail_strike");
    t.diagnostic(`abrupt ${n} ${tc} °C: ${fmt(r)}; tail ${ts.map((e) => `${e.pitch_deg.toFixed(2)}°/${e.sink_fps.toFixed(2)} ft/s`).join(" ")}`);
    assert.ok(!r.crashed, `${n} ${tc}: no crash`);
    assert.ok(ts.length >= 1, `${n} ${tc}: the tail touches (the recorded miss)`);
    for (const e of ts) {
      assert.ok(e.sink_fps < SINK, `${n} ${tc}: the tail under limit.sink_fps (${e.sink_fps.toFixed(2)})`);
      assert.ok(e.pitch_deg > 8.5 && e.pitch_deg < 10, `${n} ${tc}: at the tail-strike attitude (${e.pitch_deg.toFixed(2)}°)`);
    }
  }
});

test("MISS (ق124): full back at the touchdown and held with flaps 30 and no brakes: a balloon and a stall; a wingtip crash at the aft CG at 20 and 40 °C", (t) => {
  const crashes = [];
  for (const [n, load] of Object.entries(LOADS)) for (const tc of TEMPS) {
    const r = landing(L, tc, { load, brake: 0, tmax_s: 40, post: (c) => { c.elevator = 1; c.flaps_deg = 30; } });
    t.diagnostic(`held ${n} ${tc} °C: max ${r.pitch_max_deg.toFixed(2)}°, crash ${r.crashed ? r.crashed.cause : "none"}, ${others(r).join(",")}`);
    assert.ok(r.events.includes("tail_strike") && r.events.includes("stall"), `${n} ${tc}: tail strike and stall`);
    if (r.crashed) crashes.push(`${n} ${tc} ${r.crashed.cause}`);
  }
  assert.deepEqual(crashes, ["AFT 20 wingtip", "AFT 40 wingtip"]);
});

// ---------------------------------------------------------------- really hard landings still crash
// The aircraft set straight into the fdm over flat ground: wheels up_m above their touch, at a pitch, a speed and a sink,
// flaps 30, idle, the elevator neutral.
function drop({ load, up_m, pitch_deg, kt, sink_fps }) {
  const f = createFdm(P, { af: L.AF, ground: FLAT });
  f.setState({ x_m: 0, z_m: 0, hdg_deg: 90, onGround: true, load });
  const h0 = f.env().msl_ft * FT, th = pitch_deg * DEG, V = kt * KT, w = sink_fps * FT;
  f.setState({ msl_m: h0 + up_m, pitch_deg, roll_deg: 0, v_b: [V * Math.cos(th) - w * Math.sin(th), 0, V * Math.sin(th) + w * Math.cos(th)] });
  const ev = [];
  for (let i = 0; i < 120 * 5 && !f.crashed; i++) {
    f.step(H, { ctl: { flaps_deg: 30, elevator: 0 }, eng: { thrust_n: 0, torque_nm: 0, rpm: 0 } });
    ev.push(...f.events());
  }
  return { crashed: f.crashed, ev };
}

test("a really hard landing crashes: a stall 10 and 15 ft over the runway (a flat drop), and a dive onto the nose wheel", (t) => {
  for (const [n, load] of [["FWD", L.FWD], ["AFT", L.AFT]]) {
    for (const up_ft of [10, 15]) {
      const r = drop({ load, up_m: up_ft * FT, pitch_deg: 8, kt: 35, sink_fps: 0 });
      const td = r.ev.find((e) => e.kind === "touchdown");
      t.diagnostic(`stall ${up_ft} ft ${n}: ${r.crashed && r.crashed.cause}, the first wheel at ${td ? td.sink_fps.toFixed(1) : "?"} ft/s`);
      assert.ok(r.crashed, `stall ${up_ft} ft ${n}: crashes`);
      assert.ok(td && td.sink_fps > CRASH_SINK, `stall ${up_ft} ft ${n}: faster than limit.sink_crash_fps`);
    }
    const r = drop({ load, up_m: 0.3, pitch_deg: -6, kt: 70, sink_fps: 17 });
    const td = r.ev.find((e) => e.kind === "touchdown");
    t.diagnostic(`nose-first ${n}: ${r.crashed && r.crashed.cause}, ${td ? td.wheel : "?"} at ${td ? td.sink_fps.toFixed(1) : "?"} ft/s`);
    assert.ok(r.crashed, `nose-first ${n}: crashes`);
  }
});

// MISS (ق124): a nose-first touchdown at 11–14 ft/s (−4° to −6°, 65–70 kt) is a hard landing only: the nose strut takes
// 17.5–23.4 kN against gear.collapse_n 25 kN (game values), and the wheel's sink is under limit.sink_crash_fps (15).
test("MISS (ق124): a nose-first touchdown at 12–14 ft/s is a hard landing, not a crash (game thresholds)", (t) => {
  for (const [n, load] of [["FWD", L.FWD], ["AFT", L.AFT]]) {
    const r = drop({ load, up_m: 0.3, pitch_deg: -6, kt: 70, sink_fps: 14 });
    const td = r.ev.find((e) => e.kind === "touchdown");
    t.diagnostic(`nose-first 14 ft/s ${n}: ${td.wheel} at ${td.sink_fps.toFixed(1)} ft/s, crash ${r.crashed ? r.crashed.cause : "none"}`);
    assert.equal(td.wheel, "nose");
    assert.ok(r.ev.some((e) => e.kind === "hard_landing"));
    assert.equal(r.crashed, null);
  }
});
