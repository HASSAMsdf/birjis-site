// node --test tests/sim/ : the pure parts of site/v2/flight/modes.js (the quiz pool and its FRAMES rule, the checklist steps of a
// panel, the standard-rate and VSI-lag figures from verified facts, the simple turn/climb step). No DOM.
// The paid texts of content/c172/cockpit-modes.json are not read here: the checklist test uses made-up rows with the same field names.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { MODES, QUIZ_N, BADGE_SCORE, quizPool, frameSets, quizOk, pickQuiz, stepsFor, stdRate, lagTau, isaSigma, isaTempC, indicatedAirspeed, turnRate, simAdvance, variantRows } from "../../site/v2/flight/modes.js";
import { makeParams } from "../../sim/params.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const read = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const ROWS = read("data/cockpit-controls.json").controls;
const HOTSPOTS = read("content/c172/cockpit.json").hotspots;
const FACTS = Object.fromEntries(read("content/facts/c172s.json").map((f) => [f.key, { value: f.value, unit: f.unit, status: f.status }]));
const BY = new Map(ROWS.map((c) => [c.id, c]));

test("the five modes, ten questions, badge at nine", () => {
  assert.deepEqual(MODES, ["explore", "quiz", "check", "sim", "fail"]);
  assert.equal(QUIZ_N, 10);
  assert.equal(BADGE_SCORE, 9);
});

test("quiz pool: only hotspots an element of this variant points at; the other variant's standby never asked", () => {
  for (const [v, mine, other] of [["2017-2022", "standby_2017_2022", "standby_gi275"], ["2023+", "standby_gi275", "standby_2017_2022"]]) {
    const pool = quizPool(ROWS, HOTSPOTS, v);
    assert.ok(pool.length >= QUIZ_N, `${v}: ${pool.length}`);
    assert.ok(pool.includes(mine), `${v} asks for ${mine}`);
    assert.ok(!pool.includes(other), `${v} never asks for ${other}`);
    const reach = new Set(variantRows(ROWS, v).map((c) => c.hotspot));
    for (const h of pool) assert.ok(reach.has(h), `${h} reachable in ${v}`);
    for (const h of ["asi", "tach", "radio_stack"]) assert.ok(!pool.includes(h), `classic-panel hotspot ${h} not in the NXi quiz`);
    assert.equal(new Set(pool).size, pool.length);
  }
});

test("FRAMES: an element drawn inside a display's frame answers for that display", () => {
  const F = frameSets(ROWS);
  for (const id of ["softkey_1", "softkey_12", "baro", "com_outer", "fms_inner", "joystick"]) assert.ok(F.pfd.has(id), `${id} in the PFD frame`);
  for (const id of ["eis", "hdg", "afcs_ap", "afcs_dn"]) assert.ok(F.mfd.has(id), `${id} in the MFD frame`);
  for (const id of ["mfd_menu", "mfd_com_outer", "mfd_fms_inner", "alt_sel_outer", "afcs_bc"]) assert.ok(F.mfd.has(id), `${id} in the MFD frame`);
  for (const id of ["pfd_hdg", "pfd_alt_sel", "pfd_alt_sel_outer"]) assert.ok(F.pfd.has(id), `${id} in the PFD frame`);
  assert.ok(quizOk("mfd", "mfd_softkey_5", BY, F) && quizOk("mfd", "mfd_softkey_12", BY, F), "a softkey under the MFD answers «MFD» (its hotspot)");
  assert.ok(!quizOk("pfd_softkeys", "mfd_softkey_5", BY, F), "an MFD softkey does not answer «PFD softkeys»");
  assert.ok(F.audio_panel.has("display_backup"));
  assert.ok(!F.pfd.has("pfd") && !F.mfd.has("mfd"), "a display is not in its own set");
  for (const id of ["master_bat", "throttle", "yoke", "sb_asi"]) assert.ok(!F.pfd.has(id) && !F.mfd.has(id), `${id} outside the frames`);
  assert.ok(quizOk("pfd", "pfd", BY, F));
  assert.ok(quizOk("pfd", "softkey_5", BY, F), "a softkey under the PFD answers «PFD»");
  assert.ok(quizOk("pfd_softkeys", "softkey_5", BY, F));
  assert.ok(!quizOk("pfd_softkeys", "pfd", BY, F), "the PFD does not answer «softkeys»");
  assert.ok(!quizOk("mfd", "softkey_5", BY, F));
  assert.ok(quizOk("master_switch", "master_alt", BY, F) && quizOk("master_switch", "master_bat", BY, F), "both halves of the master switch");
  assert.ok(!quizOk("throttle", "mixture", BY, F));
  assert.ok(!quizOk("pfd", "no_such_element", BY, F));
});

test("pickQuiz: n distinct questions from the pool, repeatable with a seeded random", () => {
  const pool = quizPool(ROWS, HOTSPOTS, "2023+");
  const seeded = (s) => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const a = pickQuiz(pool, QUIZ_N, seeded(7));
  assert.equal(a.length, QUIZ_N);
  assert.equal(new Set(a).size, QUIZ_N);
  for (const h of a) assert.ok(pool.includes(h));
  assert.deepEqual(pickQuiz(pool, QUIZ_N, seeded(7)), a);
  assert.deepEqual(pickQuiz(["x", "y"], QUIZ_N, seeded(1)).sort(), ["x", "y"]);
  assert.equal(pool.length, quizPool(ROWS, HOTSPOTS, "2023+").length, "the pool is not shuffled in place");
});

test("stepsFor: only the steps of one panel, with that panel's hotspot (made-up rows, same field names)", () => {
  const T = { checklist: [
    { panels: ["classic", "nxi"], hotspots: { classic: "a", nxi: "b" }, phase_ar: "م١", step_ar: "خ١" },
    { panels: ["classic"], hotspots: { classic: "c" }, phase_ar: "م٢", step_ar: "خ٢" },
    { panels: ["nxi"], hotspots: {}, phase_ar: "م٣", step_ar: "خ٣" },
    null,
  ] };
  assert.deepEqual(stepsFor(T), [{ hs: "b", phase: "م١", step: "خ١" }, { hs: "", phase: "م٣", step: "خ٣" }]);
  assert.deepEqual(stepsFor(T, "classic").map((s) => s.hs), ["a", "c"]);
  assert.deepEqual(stepsFor(null), []);
  assert.deepEqual(stepsFor({}), []);
});

test("standard rate and VSI lag come from verified facts only", () => {
  assert.equal(stdRate(FACTS), Number(FACTS["phak.standard_rate"].value));
  assert.equal(FACTS["phak.vsi_lag"].status, "verified");
  const [lo, hi] = String(FACTS["phak.vsi_lag"].value).split(/[–-]/).map(Number);
  assert.equal(lagTau(FACTS), (lo + hi) / 2 / 3);
  assert.equal(stdRate({ "phak.standard_rate": { value: 3, unit: "°/s", status: "needs_review" } }), null);
  assert.equal(lagTau({ "phak.vsi_lag": { value: "6–9", unit: "s", status: "needs_review" } }), 0);
  assert.equal(lagTau({ "phak.vsi_lag": { value: "6–9", unit: "min", status: "verified" } }), 0);
  assert.equal(lagTau({}), 0);
  assert.equal(stdRate(null), null);
});

test("turn rate: g·tan(bank)/TAS, symmetric, zero wings-level, slower up high", () => {
  assert.equal(isaSigma(0), 1);
  assert.ok(isaSigma(8000) < 1 && isaSigma(8000) > 0.7);
  const r = turnRate(90, 15, 0);
  assert.ok(Math.abs(r - 3.25) < 0.01, String(r));
  assert.equal(turnRate(90, -15, 0), -r);
  assert.equal(turnRate(90, 0, 0), 0);
  assert.ok(turnRate(90, 15, 8000) < r);
  assert.equal(turnRate(0, 15, 0), turnRate(30, 15, 0), "30 kt floor");
});

test("ISA temperature and density ratio: 15 °C and 1 at sea level, the standard lapse, sigma from the same temperature", () => {
  assert.equal(isaTempC(0), 15);
  assert.ok(Math.abs(isaTempC(1000) - (15 - 1.9812)) < 1e-9);
  assert.ok(Math.abs(isaSigma(5000) - Math.pow((isaTempC(5000) + 273.15) / 288.15, 4.25588)) < 1e-12);
  assert.ok(isaSigma(600) < 1 && isaSigma(600) > 0.98);
});

test("indicatedAirspeed: the published calibration of the static source in use, 0 at a stop and with the pitot blocked", () => {
  const P = makeParams(read("data/c172s-training-values.json"));
  const tab = (id) => P.v(id);
  // a table row read back exactly: KCAS of the row -> its KIAS, for both static sources and the three flap tables
  for (const [id, f, alt] of [["asi.cal_flaps0", 0, false], ["asi.cal_flaps10", 10, false], ["asi.cal_flaps30", 30, false],
    ["asi.alt_static_flaps0", 0, true], ["asi.alt_static_flaps10", 10, true], ["asi.alt_static_flaps30", 30, true]]) {
    for (const [kias, kcas] of tab(id)) {
      const got = indicatedAirspeed(P, kcas, { flapsDeg: f, altStatic: alt });
      assert.ok(Math.abs(got - kias) < 1e-6, `${id} ${kcas} KCAS -> ${got}, want ${kias}`);
      assert.equal(got, P.kiasFromKcas(kcas, f, alt), "the same numbers as P.kiasFromKcas");
    }
  }
  // the alternate static source reads differently at the same calibrated airspeed (its own table)
  assert.notEqual(indicatedAirspeed(P, 105, { altStatic: true }), indicatedAirspeed(P, 105, { altStatic: false }));
  // standing still: 0, never the negative of the tables' low-speed offset
  assert.equal(indicatedAirspeed(P, 0), 0);
  assert.equal(indicatedAirspeed(P, 0, { altStatic: true, flapsDeg: 30 }), 0);
  assert.equal(indicatedAirspeed(P, -5), 0);
  // a blocked pitot: 0 at any speed and with either static source
  assert.equal(indicatedAirspeed(P, 100, { pitotBlocked: true }), 0);
  assert.equal(indicatedAirspeed(P, 100, { pitotBlocked: true, altStatic: true }), 0);
  // without P: the calibrated airspeed as it is
  assert.equal(indicatedAirspeed(null, 88), 88);
  // increasing with the airspeed
  let last = -1;
  for (let k = 0; k <= 170; k += 5) { const i = indicatedAirspeed(P, k, { flapsDeg: 10 }); assert.ok(i >= last, `${k}`); last = i; }
});

test("simAdvance: heading wraps, altitude follows the VS, the VSI reading lags with tau", () => {
  const S = { ias: 90, roll: 15, alt: 3000, vs: 600, hdg: 359, vsShown: 0 };
  simAdvance(S, 10, 2.5);
  assert.ok(Math.abs(S.alt - 3100) < 1e-9);
  assert.ok(S.hdg > 0 && S.hdg < 360);
  assert.ok(Math.abs(S.hdg - ((359 + S.rate * 10) % 360)) < 1e-9);
  const L = { ias: 90, roll: 0, alt: 0, vs: 600, hdg: 0, vsShown: 0 };
  simAdvance(L, 2.5 * 3, 2.5);
  assert.ok(L.vsShown >= 0.95 * 600 && L.vsShown < 600, String(L.vsShown));
  const N = { ias: 90, roll: 0, alt: 0, vs: -500, hdg: 0, vsShown: 0 };
  simAdvance(N, 0.1, 0);
  assert.equal(N.vsShown, -500, "no lag without the fact");
  assert.equal(N.alt, 0, "never below the ground");
  const Z = { ias: 90, roll: 30, alt: 1000, vs: 0, hdg: 10, vsShown: 0 };
  simAdvance(Z, -5, 2.5);
  assert.equal(Z.hdg, 10, "a negative dt does nothing");
});
