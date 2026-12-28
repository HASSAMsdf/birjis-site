// node --test tests/sim/ : the pure parts of site/v2/flight/modes.js (the quiz pool and its FRAMES rule, the checklist steps of a
// panel, the standard-rate and VSI-lag figures from verified facts, the simple turn/climb step). No DOM.
// The paid texts of content/c172/cockpit-modes.json are not read here: the checklist test uses made-up rows with the same field names.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { MODES, QUIZ_N, BADGE_SCORE, quizPool, frameSets, quizOk, pickQuiz, stepsFor, stdRate, lagTau, isaSigma, isaTempC, indicatedAirspeed, turnRate, simAdvance, variantRows, failList, failIsOn, failToggle, failHints, simHints, simViewOf, FAIL_AR, engineOffHint, CHECK_WANTS, wantsFor, checkRun } from "../../site/v2/flight/modes.js";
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

// ---- step B6 (decision ق72): the five modes on the new data (173 controls, the avionics), both variants, on the real systems
const { createSystems } = await import("../../sim/systems.js");
const CC = await import("../../tools/flight/controls_check.mjs");
const CTX = CC.loadCtx();
const VARIANTS = ["2017-2022", "2023+"];
const sysOf = (variant, start = "running") => {
  const env = CTX.ENVS.cockpit, s = createSystems(CTX.P, { controls: CTX.C, variant, seed: 1, start, env, avionics: CTX.AV, world: CTX.W });
  s.env = env;
  for (let i = 0; i < 30; i++) s.step(1 / 60, env);
  return s;
};
const run = (s, sec = 0.5) => { for (let i = 0; i < Math.round(sec * 60); i++) s.step(1 / 60, s.env); };
const HSID = new Map(HOTSPOTS.map((h) => [h.id, h]));

test("quiz on the new rows: every hotspot an element of the variant points at is in the pool, and each has an element to tap", () => {
  for (const v of VARIANTS) {
    const pool = new Set(quizPool(ROWS, HOTSPOTS, v)), rows = variantRows(ROWS, v), frames = frameSets(rows);
    const want = [...new Set(rows.map((c) => c.hotspot).filter((h) => h && HSID.has(h) && (!Array.isArray(HSID.get(h).variants) || HSID.get(h).variants.includes(v))))];
    assert.deepEqual([...pool].sort(), want.sort(), `${v}: the pool is exactly the hotspots of its rows`);
    for (const h of pool) {
      // the right answer: an element of this variant drawn on the panel (it has a hit button in the 3D cockpit, "at"), or the pad
      const right = rows.filter((c) => quizOk(h, c.id, BY, frames));
      assert.ok(right.some((c) => Array.isArray(c.at)), `${v} ${h}: an element on the panel answers it (${right.map((c) => c.id)})`);
    }
    // the rows added since the flat cockpit (B1, "added") that carry a hotspot are all asked about in some question
    for (const c of rows.filter((c) => c.added && c.hotspot && HSID.has(c.hotspot))) assert.ok(pool.has(c.hotspot), `${v}: ${c.id} (${c.hotspot}) in the pool`);
  }
});

test("checklist on the new rows: every NXi step of the subscriber file has elements in both variants, each drawn on the panel, and one that the systems act on", () => {
  // only the hotspot ids are read from content/c172/cockpit-modes.json (its texts stay there, paid)
  const T = JSON.parse(fs.readFileSync(ROOT + "content/c172/cockpit-modes.json", "utf8"));
  const steps = stepsFor({ checklist: T.checklist.map((s) => ({ panels: s.panels, hotspots: s.hotspots })) }, "nxi");
  assert.ok(steps.length >= 10, `${steps.length} NXi steps`);
  for (const v of VARIANTS) {
    const rows = variantRows(ROWS, v);
    steps.forEach((st, i) => {
      if (!st.hs) return;   // a step with no element (said in words only)
      const els = rows.filter((c) => c.hotspot === st.hs);
      assert.ok(els.length, `${v} step ${i + 1} (${st.hs}): elements to light`);
      for (const c of els) assert.ok(Array.isArray(c.at), `${v} step ${i + 1}: ${c.id} drawn on the panel (lit and tapped in 3D)`);
      // operating one of them changes its state (what ticks the step: the next test)
      const op = els.find((c) => c.type !== "display" && c.state_key);
      if (!op) { assert.ok(els.every((c) => c.type === "display"), `${v} step ${i + 1}: only displays, ticked by «تمّ»`); return; }
      const s = sysOf(v), k = op.state_key, before = JSON.stringify(s.sw[k]);
      const pos = op.positions, other = Array.isArray(pos) ? pos.find((p) => p !== s.sw[k] && !(op.momentary_to && p in op.momentary_to)) : null;
      if (op.type === "momentary") { s.press(op.id); s.release(op.id); }
      else if (other !== null && other !== undefined) s.set(op.id, other);
      else if (pos && pos.encoder) s.turn(op.id, 1);
      else if (pos && typeof pos.min === "number") s.set(op.id, Number(s.sw[k]) === pos.max ? pos.min : pos.max);
      else if (pos && Array.isArray(pos.axes)) s.set(op.id, pos.axes.map(() => 0.5));
      assert.notEqual(JSON.stringify(s.sw[k]), before, `${v} step ${i + 1}: operating ${op.id} changes ${k}`);
    });
  }
});

// review eyes1: a step ticks when its elements stand as it asks, not when they have moved
const stepsOfFile = () => { const T = JSON.parse(fs.readFileSync(ROOT + "content/c172/cockpit-modes.json", "utf8")); return stepsFor({ checklist: T.checklist.map((s) => ({ panels: s.panels, hotspots: s.hotspots })) }, "nxi"); };
const { evalExpect } = await import("../../sim/checklists.js");
const holdsOn = (s) => (want) => evalExpect(want, { sw: s.sw, out: s.out }, { P: CTX.P, controls: ROWS });
// the steps of the list that tick themselves, by number, and the moves that make each true from the state before it
const OWN = [2, 3, 4, 5, 6, 7, 9, 13, 14, 15, 17, 19, 20];

test("checklist: the wanted positions belong to the subscriber file's own steps, name real elements and values, and another list has none", () => {
  const steps = stepsOfFile();
  assert.deepEqual(steps.map((x) => x.hs), CHECK_WANTS.map((x) => x.hs), "the hotspots of the file's steps, in order: a step moved, added or taken away must be read again");
  assert.equal(wantsFor(steps), CHECK_WANTS);
  assert.deepEqual(CHECK_WANTS.flatMap((x, i) => (x.want ? [i + 1] : [])), OWN);
  for (const other of [steps.slice(1), steps.concat(steps[0]), steps.map((x, i) => (i === 5 ? { ...x, hs: "throttle" } : x))]) assert.ok(wantsFor(other).every((x) => !x.want), "another list: every step is the student's own");
  for (const v of VARIANTS) {
    const s = sysOf(v, "cold"), rows = variantRows(ROWS, v);
    CHECK_WANTS.forEach((x, i) => {
      for (const id of x.ids || []) assert.equal(rows.find((c) => c.id === id)?.hotspot, x.hs, `${v} step ${i + 1}: ${id} is of ${x.hs}`);
      if (!x.want) return;
      assert.notEqual(holdsOn(s)(x.want), null, `${v} step ${i + 1}: the systems can tell`);
      const keys = (x.want.all || [x.want]).filter((q) => q.sw && !q.sw.endsWith("*"));
      for (const q of keys) {   // the wanted position is one of its element's, and the element is lit for the step (its hotspot)
        const c = rows.find((r) => r.state_key === q.sw);
        assert.ok(c && c.hotspot === x.hs && (!x.ids || x.ids.includes(c.id)), `${v} step ${i + 1}: ${q.sw} is one of the step's own elements`);
        if (typeof q.is === "string" && !q.is.startsWith("v:")) assert.ok(c.positions.includes(q.is) && !(c.momentary_to && q.is in c.momentary_to), `${v} step ${i + 1}: ${c.id} rests at ${q.is}`);
      }
      if (!x.ids && x.hs !== "cb_ess_bus" && x.hs !== "ignition_switch") assert.deepEqual(keys.map((q) => q.sw).sort(), rows.filter((c) => c.hotspot === x.hs).map((c) => c.state_key).sort(), `${v} step ${i + 1}: every lit element has its wanted position`);
    });
  }
});

test("checklist on the real systems: a wrong move ticks nothing, the wanted one does, and what was right from the start is confirmed", () => {
  for (const v of VARIANTS) {
    const s = sysOf(v, "cold"), R = checkRun(stepsOfFile(), holdsOn(s)), at = (n) => `${v} step ${n}`;
    const go = (n) => { R.open(n - 1); return R.how; }, look = (sec = 0.1) => { run(s, sec); R.look(); return R.how; };
    s.set("parking_brake", "SET"); run(s, 0.1);
    assert.equal(go(1), "hand", at(1)); R.confirm(); assert.ok(R.done.has(0));
    // right as it opened: moved away it waits, back it ticks; left alone it is only confirmed
    assert.equal(go(2), "set", at(2)); assert.equal(look(), "set"); assert.ok(!R.done.has(1), "not ticked by itself");
    s.set("parking_brake", "OFF"); assert.equal(look(), "wait", "the brake released ticks nothing"); assert.ok(!R.done.has(1));
    s.set("parking_brake", "SET"); assert.equal(look(), "done"); assert.ok(R.done.has(1));
    assert.equal(go(3), "set", at(3)); s.set("cb_ess_pfd", "OUT"); assert.equal(look(), "wait", "a breaker pulled out ticks nothing"); s.set("cb_ess_pfd", "IN"); assert.equal(look(), "done");
    assert.equal(go(4), "set", at(4)); s.set("land", "ON"); assert.equal(look(), "wait"); s.set("land", "OFF"); assert.equal(look(), "done");
    assert.equal(go(5), "set", at(5)); s.set("avn_bus1", "ON"); assert.equal(look(), "wait"); s.set("avn_bus1", "OFF"); assert.equal(look(), "done");
    s.set("fuel_selector", "LEFT"); assert.equal(go(6), "wait", at(6)); s.set("fuel_selector", "RIGHT"); assert.equal(look(), "wait", "RIGHT is not BOTH"); s.set("fuel_selector", "BOTH"); assert.equal(look(), "done");
    s.set("fuel_shutoff", "OFF"); assert.equal(go(7), "wait", at(7)); s.set("fuel_shutoff", "ON"); assert.equal(look(), "done");
    assert.equal(go(8), "hand", at(8)); s.set("throttle", 1); assert.equal(look(), "hand", "the throttle wide open ticks nothing"); s.set("throttle", 0.05); R.confirm();
    s.set("mixture", 0.6); assert.equal(go(9), "wait", at(9)); s.set("mixture", 0.4); assert.equal(look(), "wait", "a half-pulled mixture"); s.set("mixture", 0); assert.equal(look(), "done");
    for (const n of [10, 11, 12, 16, 18]) assert.equal(go(n), "hand", at(n));
    assert.equal(go(13), "wait", at(13)); s.set("master_bat", "ON"); assert.equal(look(), "wait", "the battery alone"); s.set("master_alt", "ON"); assert.equal(look(), "done");
    assert.equal(go(14), "wait", at(14)); s.set("land", "ON"); assert.equal(look(), "wait", "another light is not the beacon"); s.set("land", "OFF"); s.set("beacon", "ON"); assert.equal(look(), "done");
    assert.equal(go(15), "wait", at(15)); s.set("ignition", "BOTH"); assert.equal(look(), "wait", "BOTH with the engine stopped");
    s.set("mixture", 1); s.set("throttle", 0.2); s.set("fuel_pump", "ON"); run(s, 4); s.set("fuel_pump", "OFF"); s.set("ignition", "START");
    let t = 0; while (!s.out.eng.running && t < 20) { run(s, 0.25); t += 0.25; } assert.ok(s.out.eng.running, "the engine started"); assert.equal(look(), "wait", "still at START");
    s.set("ignition", "BOTH"); assert.equal(look(), "done", `${at(15)}: the key back at BOTH, the engine running`);
    assert.equal(go(17), "wait", at(17)); s.set("avn_bus1", "ON"); assert.equal(look(), "wait"); s.set("avn_bus2", "ON"); assert.equal(look(), "done");
    s.set("flaps", 10); assert.equal(go(19), "wait", at(19)); s.set("flaps", 20); assert.equal(look(), "wait"); s.set("flaps", 0); assert.equal(look(), "done");
    assert.equal(go(20), "wait", at(20)); s.set("parking_brake", "OFF"); assert.equal(look(), "done");
    // a done step stays done whatever moves later, and says so when it is opened again
    assert.equal(go(2), "done"); s.set("parking_brake", "SET"); assert.equal(look(), "done");
    assert.deepEqual([...R.done].map((i) => i + 1).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 15, 17, 19, 20]);
  }
});

test("failures mode on the real systems: the three switches, the vacuum only in 2017-2022, DISPLAY BACKUP is the reversionary mode", () => {
  assert.deepEqual(failList("2017-2022"), ["alt_static", "vac", "backup"]);
  assert.deepEqual(failList("2023+"), ["alt_static", "backup"]);
  for (const f of ["alt_static", "vac", "backup"]) assert.ok(FAIL_AR[f], f);
  for (const v of VARIANTS) {
    const s = sysOf(v);
    for (const f of failList(v)) assert.equal(failIsOn(s, f), false, `${v} ${f} off at the start`);
    // alternate static: the ALT STATIC AIR control itself (the alt_static row), the instruments on the cabin source
    assert.equal(failToggle(s, "alt_static"), true);
    assert.equal(s.sw["air.alt_static"], "ON");
    assert.equal(s.out.alt_static, true, `${v}: out.alt_static`);
    assert.equal(failToggle(s, "alt_static"), false);
    assert.equal(s.out.alt_static, false);
    // DISPLAY BACKUP: the display_backup row; both screens go to the reversionary PFD with the engine strip
    assert.equal(failToggle(s, "backup"), true);
    run(s, 0.2);
    assert.equal(s.sw["disp.backup"], "ON");
    assert.equal(s.out.disp.reversion, true, `${v}: reversion`);
    assert.equal(s.out.av.pfd.shows, "pfd_eis", `${v}: the PFD shows the engine strip`);
    assert.equal(s.out.av.mfd.shows, "pfd_eis", `${v}: the MFD shows the reversionary PFD`);
    assert.equal(failToggle(s, "backup"), false);
    run(s, 0.2);
    assert.equal(s.out.disp.reversion, false);
    assert.equal(s.out.av.pfd.shows, "pfd");
  }
  // the vacuum (2017-2022): the pump's suction goes, LOW VACUUM comes, and the standby attitude indicator would lose its gyro
  const s = sysOf("2017-2022");
  run(s, 1);
  const vac0 = s.out.vac_inhg;
  assert.ok(vac0 > 3, `running: ${vac0} in.hg`);
  assert.equal(failToggle(s, "vac"), true);
  run(s, 2);
  assert.ok(s.out.vac_inhg < vac0 / 2, `failed: ${s.out.vac_inhg} in.hg`);
  assert.ok(s.out.annun.includes("LOW VACUUM"), JSON.stringify(s.out.annun));
  assert.equal(failToggle(s, "vac"), false);
});

test("failures hints: the vacuum with the engine stopped, DISPLAY BACKUP without power; none while the effect can show", () => {
  const cold = sysOf("2017-2022", "cold"), warm = sysOf("2017-2022");
  failToggle(cold, "vac"); failToggle(warm, "vac");
  assert.equal(failHints(cold, "2017-2022").length, 1, "engine stopped: the vacuum is zero anyway");
  assert.deepEqual(failHints(warm, "2017-2022"), []);
  assert.deepEqual(failHints(cold, "2023+"), [], "2023+: no vacuum failure offered, so no hint about it");
  const c2 = sysOf("2023+", "cold"), w2 = sysOf("2023+");
  failToggle(c2, "backup"); failToggle(w2, "backup"); run(c2, 0.2); run(w2, 0.2);
  assert.equal(c2.out.pwr.pfd, false);
  assert.equal(failHints(c2, "2023+").length, 1, "no power: the button shows nothing yet");
  assert.deepEqual(failHints(w2, "2023+"), []);
});

test("sim and failures: with the screens on and the engine stopped, one line says the red annunciations are expected", () => {
  for (const v of VARIANTS) {
    const cold = sysOf(v, "cold");
    cold.set("master_bat", "ON"); cold.set("avn_bus1", "ON"); cold.set("avn_bus2", "ON"); run(cold, 1);
    assert.ok(cold.out.pwr.pfd && !cold.out.eng.running && cold.out.annun.includes("OIL PRESSURE"), `${v}: ${JSON.stringify(cold.out.annun)}`);
    for (const [name, lines] of [["sim", simHints(cold, v, CTX.P)], ["fail", failHints(cold, v)]]) {
      const h = lines.find((x) => /المحرك متوقف فعلاً/.test(x)) || "";
      assert.ok(/<bdi dir="ltr">[^<]*OIL PRESSURE[^<]*<\/bdi>/.test(h) && /متوقَّع وليس عطلاً/.test(h), `${v} ${name}: «${h}»`);
      const on = cold.out.annun.filter((n) => ENGINE_NAMES.includes(n));
      assert.equal(h.match(/<bdi dir="ltr">([^<]*)<\/bdi>/)[1], on.join(", "), `${v} ${name}: the names on now, in the list's order`);
    }
    const warm = sysOf(v);
    assert.deepEqual(engineOffHint(warm), [], `${v}: the engine running, no line`);
    assert.deepEqual(simHints(warm, v, CTX.P), [], `${v}: the engine running, no sim hint`);
    assert.deepEqual(engineOffHint(sysOf(v, "cold")), [], `${v}: both screens dark, the line about them is the one that shows`);
    // free flight (review F1 of the free-flight core): the displays show the aircraft, so no line says they draw a representative
    // flight; the failures' own hints stay
    assert.deepEqual(simHints(cold, v, CTX.P, { live: true }), [], `${v}: free flight, no «representative flight» line in the sim mode`);
    assert.ok(!failHints(cold, v, { live: true }).some((x) => /المحرك متوقف فعلاً/.test(x)), `${v}: free flight, no «representative flight» line in the failures mode`);
    if (v === "2017-2022") { failToggle(cold, "vac"); assert.equal(failHints(cold, v, { live: true }).length, 1, "free flight: the vacuum failure's own hint stays"); failToggle(cold, "vac"); }
  }
});
const ENGINE_NAMES = ["OIL PRESSURE", "LOW VOLTS", "LOW VACUUM"];

test("simulation: the view the displays get follows the sliders; the hint names the display without power", () => {
  const S = { ias: 110, alt: 4500, pitch: 3, roll: -20, hdg: 270, vs: 500, rpm: 2400, vsShown: 300, rate: -2 };
  for (const v of VARIANTS) {
    const s = sysOf(v), V = simViewOf(S, s.out, CTX.P, "sim");
    assert.ok(Math.abs(V.air.ias_kt - 110) < 1e-6, `${v}: IAS ${V.air.ias_kt}`);
    assert.equal(V.air.alt_ft, 4500); assert.equal(V.air.pitch_deg, 3); assert.equal(V.air.roll_deg, -20); assert.equal(V.air.hdg_deg, 270);
    assert.equal(V.air.vs_fpm, 300, "the VSI shows the lagged value"); assert.equal(V.vs_true_fpm, 500); assert.equal(V.rpm, 2400);
    assert.ok(V.air.tas_kt > 110, "TAS above IAS up high");
    assert.deepEqual(V.sb, { ias_kt: V.air.ias_kt, alt_ft: 4500, pitch_deg: 3, roll_deg: -20 }, "the standby instruments show the same");
    // ALT STATIC AIR on: the published table of the alternate source moves both airspeeds the same way
    s.set("alt_static", "ON");
    const A = simViewOf(S, s.out, CTX.P, "sim");
    assert.ok(A.altStaticApplied && Math.abs(A.air.ias_kt - 110) > 0.1 && A.sb.ias_kt === A.air.ias_kt, `${v}: alternate static ${A.air.ias_kt}`);
    assert.deepEqual(simHints(s, v), [], `${v}: powered, no hint`);
    // one screen dark is no loss: the other shows the reversionary PFD with the engine strip (the rpm)
    s.set("avn_bus2", "OFF"); run(s, 0.2);
    assert.equal(s.out.pwr.mfd, false, `${v}: AVN BUS 2 off, MFD off`);
    assert.equal(s.out.disp.reversion, true, `${v}: the PFD reverts`);
    assert.equal(s.out.av.pfd.shows, "pfd_eis");
    assert.deepEqual(simHints(s, v), [], "the PFD shows it all");
    const cold = sysOf(v, "cold");
    assert.equal(simHints(cold, v, CTX.P).length, 1, "both screens dark");
    assert.equal(/الاحتياطي/.test(simHints(cold, v, CTX.P)[0]), v === "2017-2022", "the mechanical standby dials named only where they exist");
    // review B6-B R9: the standby airspeed and altimeter need no power; the attitude indicator needs the engine's vacuum
    if (v === "2017-2022") {
      const h = simHints(cold, v, CTX.P)[0];
      assert.ok(!(cold.out.vac_inhg >= CTX.P.v("sys.gyro_flag_vac_inhg")), "engine stopped: no vacuum");
      assert.ok(/السرعة والارتفاع الاحتياطيان/.test(h) && /GYRO/.test(h) && !/الثلاثة/.test(h), `engine stopped: the attitude indicator flagged («${h}»)`);
      // the engine running, both screens dark (BAT off takes ALT off, standby battery off): the attitude indicator works on the vacuum
      const warm = sysOf(v);
      warm.set("master_bat", "OFF"); warm.set("stby_batt", "OFF"); run(warm, 0.5);
      assert.ok(warm.out.eng.running && !warm.out.pwr.pfd && !warm.out.pwr.mfd && warm.out.vac_inhg >= CTX.P.v("sys.gyro_flag_vac_inhg"), "engine running, screens dark, vacuum up");
      const hw = simHints(warm, v, CTX.P)[0];
      assert.ok(/بفاكيوم المحرك/.test(hw) && !/GYRO/.test(hw), `engine running: the attitude indicator works («${hw}»)`);
    }
  }
});

