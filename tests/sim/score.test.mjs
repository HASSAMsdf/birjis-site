// node --test tests/sim/ : sim/score.js, the game's grading (Phase 6, M2; decisions ق150, ق153, ق154).
// Synthetic sample streams for each kind of criterion, then a real flown pattern (the scripted cold-and-dark flight of
// tests/sim/lib/cold_flight.mjs with the checklist runner): flown clean it grades S or A; flown 200 ft high (a world copy
// whose pattern altitude is 200 ft higher, the mission still asking for the real one) it loses the pattern altitude
// criterion with the height it flew; and the same stream with the acs row unverified never deducts.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createScorer, sampleOf, gradeOf, scoreIssues, CRITERIA, criterionRows } from "../../sim/score.js";
import { createChecklist } from "../../sim/checklist.js";
import { createColdFlight, flightData } from "./lib/cold_flight.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const D = flightData();
const P = makeParams(D.values);
const STRUCT = JSON.parse(fs.readFileSync(ROOT + "data/checklists.json", "utf8"));
const APT = D.data.world.airports[0];
const AIM_FT = D.data.world.standards.markings.aiming_start_ft.v;
const GRACE = P.v("score.grace_s"), CAPTURE = P.v("score.capture_s"), W_BAND = P.v("score.w_band");
// the values with one acs row marked unverified (what a row read nowhere would be)
function unverified(id) {
  const v = JSON.parse(JSON.stringify(D.values));
  v.values.find((r) => r.id === id).verified = false;
  return makeParams(v);
}
// the values with these rows marked verified (what reading them in a source would make them)
function verifiedRows(ids) {
  const v = JSON.parse(JSON.stringify(D.values));
  for (const id of ids) v.values.find((r) => r.id === id).verified = true;
  return makeParams(v);
}
// a level sample at msl ft and kias, in the air
const S0 = { kias: 85, msl_ft: 1600, agl_ft: 1000, alt_ft: 1600, vs_fpm: 0, gs_kt: 85, hdg: 90, trk: 90, roll: 0, pitch: 2, onGround: false, x: 0, z: 0, flaps: 0, rpm: 2300, cht: 300, oilT: 180, oilP: 60, running: true, brake: 0, park: false };
const H = 0.1;
function feed(sc, from, to, f) { for (let t = from; t < to - 1e-9; t += H) sc.sample({ ...S0, ...f(t), t: Math.round(t * 1000) / 1000 }); }
const crit = (r, id) => r.criteria.find((c) => c.id === id);

test("sim/score.js is pure: no imports, no DOM, three.js, JSON, time or Math.random", () => {
  const code = fs.readFileSync(ROOT + "sim/score.js", "utf8");
  assert.equal([...code.matchAll(/^import /gm)].length, 0, "no imports: the values come in as P");
  for (const bad of ["Math.random", "Date.now", "performance.", "document.", "window.", "THREE", "require(", "fetch(", "JSON."]) assert.ok(!code.includes(bad), bad);
  assert.throws(() => createScorer({ criteria: ["pattern_alt"] }), /needs the params/);
  assert.throws(() => createScorer({ P, criteria: [] }), /needs the criteria/);
  assert.throws(() => createScorer({ P, criteria: ["no_such"] }), /unknown criterion/);
});

test("the catalogue: every row it names is in the values file, every acs row is verified, tolerances have their shape", () => {
  assert.deepEqual(scoreIssues(P), []);
  for (const [id, d] of Object.entries(CRITERIA)) {
    assert.equal(P.entry(d.acs).verified, true, `${id}: ${d.acs}`);
    assert.match(P.entry(d.acs).source, /^FAA-S-ACS-6C/, id);
  }
  // a broken catalogue is reported (the shape check bites)
  const v = JSON.parse(JSON.stringify(D.values));
  v.values.find((r) => r.id === "acs.pattern_alt_ft").value = 100;
  assert.ok(scoreIssues(makeParams(v)).some((s) => /pattern_alt: acs\.pattern_alt_ft is not a \[low, high\]/.test(s)));
});

test("a criterion deducts only when its acs row and every row that decides it are verified (review A-3)", () => {
  // every criterion of the catalogue: its result's verified flag is its rows' together, the rows named
  const all = createScorer({ P, criteria: Object.keys(CRITERIA) }).result().criteria;
  for (const c of all) {
    const rows = criterionRows(CRITERIA[c.id], {});
    assert.ok(rows.includes(CRITERIA[c.id].acs), c.id);
    const bad = rows.filter((k) => P.entry(k).verified !== true);
    assert.equal(c.verified, !bad.length, `${c.id}: ${bad.join()}`);
    assert.deepEqual(c.unverified || [], bad, c.id);
  }
  // today: the four criteria the review names are coach notes, by their game rows
  const unv = Object.fromEntries(all.filter((c) => !c.verified).map((c) => [c.id, c.unverified]));
  assert.deepEqual(unv, {
    pattern_spd: ["game.pattern.downwind_kias"], touchdown_sink: ["limit.sink_fps"],
    brake_check: ["score.brake_check_s", "score.brake_min", "score.taxi_moving_kt"],
    runup_check: ["game.mission.runup_rpm_tol", "game.mission.mag_check_s"],
  });
  // each failed: no point lost; the same failures with those rows verified (read in a source) deduct their weights
  const fail = (p) => {
    const sc = createScorer({ P: p, criteria: ["pattern_spd", "touchdown_sink", "brake_check", "runup_check"], ctx: {} });
    sc.phase(["downwind", "taxi"]);
    feed(sc, 0, 40, (t) => ({ kias: 100, onGround: t >= 30, gs_kt: t >= 30 ? 3 : 100 }));
    feed(sc, 40, 40 + p.v("score.brake_check_s") + 2, () => ({ onGround: true, gs_kt: 3 }));
    sc.phase("final");
    sc.event({ t: 60, kind: "touchdown", sink_fps: p.v("limit.sink_fps") + 1, x_from_thr_m: 300, rwy: "27" });
    sc.measure("runup_check", 0);
    return sc.result();
  };
  const a = fail(P), b = fail(verifiedRows(["game.pattern.downwind_kias", "limit.sink_fps", "score.brake_check_s", "score.brake_min", "score.taxi_moving_kt", "game.mission.runup_rpm_tol", "game.mission.mag_check_s"]));
  for (const id of ["pattern_spd", "touchdown_sink", "brake_check", "runup_check"]) {
    assert.deepEqual([crit(a, id).pass, crit(a, id).deducted, crit(a, id).coach], [false, 0, true], id);
    assert.ok(crit(b, id).pass === false && crit(b, id).deducted > 0 && crit(b, id).verified, id);
  }
  assert.equal(a.points, 100);
  // a mission that names its own pattern speed (ctx.pattern_kias) is judged on the acs row alone
  assert.equal(createScorer({ P, criteria: ["pattern_spd"], ctx: { pattern_kias: 80 } }).result().criteria[0].verified, true);
});

test("band: judged once captured; a stretch outside longer than the grace deducts the weight, a shorter one is a note", () => {
  const mk = (p = P) => { const sc = createScorer({ P: p, criteria: ["pattern_alt"], ctx: { tpa_ft: 1600 } }); sc.phase("downwind"); return sc; };
  // climbing into the band: not judged before the capture
  let sc = mk();
  feed(sc, 0, 10, (t) => ({ msl_ft: 1300 + 25 * t }));          // 1300 → 1550: inside from t = 8
  feed(sc, 10, 60, () => ({ msl_ft: 1610 }));
  let c = crit(sc.result(), "pattern_alt");
  assert.deepEqual([c.pass, c.rule_id, c.deducted, c.out_s], [true, "ok", 0, 0]);
  assert.deepEqual(c.limit, [1500, 1700]);
  // never inside: judged after score.capture_s from the phase's start
  sc = mk();
  feed(sc, 0, CAPTURE - 1, () => ({ msl_ft: 1400 }));
  c = crit(sc.result(), "pattern_alt");
  assert.equal(c.rule_id, "not_judged", "inside the capture time nothing is judged");
  assert.equal(c.pass, null);
  feed(sc, CAPTURE - 1, CAPTURE + GRACE + 2, () => ({ msl_ft: 1400 }));
  c = crit(sc.result(), "pattern_alt");
  assert.deepEqual([c.pass, c.rule_id, c.deducted, c.measured], [false, "out_of_band", W_BAND, 1400]);
  // a brief excursion (shorter than the grace) is a coach note; a long one deducts once, measured is its worst value
  sc = mk();
  feed(sc, 0, 5, () => ({ msl_ft: 1600 }));
  feed(sc, 5, 5 + GRACE - 0.5, () => ({ msl_ft: 1720 }));
  feed(sc, 5 + GRACE - 0.5, 30, () => ({ msl_ft: 1600 }));
  c = crit(sc.result(), "pattern_alt");
  assert.deepEqual([c.pass, c.rule_id, c.deducted, c.coach, c.measured], [true, "brief_out", 0, true, 1720]);
  feed(sc, 30, 45, (t) => ({ msl_ft: t < 40 ? 1760 : 1790 }));
  feed(sc, 45, 60, () => ({ msl_ft: 1600 }));
  feed(sc, 60, 70, () => ({ msl_ft: 1480 }));                    // still outside at the last sample (69.9): 2.5 + 15 + 9.9 s out
  c = crit(sc.result(), "pattern_alt");
  assert.deepEqual([c.pass, c.rule_id, c.deducted, c.measured, c.out_s], [false, "out_of_band", W_BAND, 1790, 27.4]);
  assert.equal(sc.result().points, 100 - W_BAND, "one criterion, its weight once");
  // outside its phase nothing is judged
  sc = createScorer({ P, criteria: ["pattern_alt"], ctx: { tpa_ft: 1600 } });
  sc.phase("base");
  feed(sc, 0, 60, () => ({ msl_ft: 1200 }));
  assert.equal(crit(sc.result(), "pattern_alt").rule_id, "not_judged");
});

test("an unverified acs row never deducts: the criterion fails as a coach note, the grade keeps its points", () => {
  const Pu = unverified("acs.pattern_alt_ft");
  const sc = createScorer({ P: Pu, criteria: ["pattern_alt", "pattern_spd"], ctx: { tpa_ft: 1600 } });
  sc.phase("downwind");
  feed(sc, 0, 60, () => ({ msl_ft: 1800, kias: 80 }));
  const r = sc.result();
  const c = crit(r, "pattern_alt");
  assert.deepEqual([c.pass, c.rule_id, c.verified, c.deducted, c.coach, c.measured], [false, "out_of_band", false, 0, true, 1800]);
  assert.deepEqual([crit(r, "pattern_spd").verified, crit(r, "pattern_spd").unverified], [false, ["game.pattern.downwind_kias"]], "its centre is a game value");
  assert.equal(r.points, 100);
  assert.equal(r.grade, "S");
});

test("targets: Vy by altitude, the approach band by the flaps, an angle wraps through north, a target changed in flight", () => {
  let sc = createScorer({ P, criteria: ["takeoff_vy"] });
  sc.phase("climb");
  feed(sc, 0, 30, () => ({ msl_ft: 5000, kias: (P.v("spd.vy_sl") + P.v("spd.vy_10000")) / 2 }));
  let c = crit(sc.result(), "takeoff_vy");
  const vy5 = (P.v("spd.vy_sl") + P.v("spd.vy_10000")) / 2;
  assert.deepEqual(c.limit, [vy5 + P.v("acs.takeoff_vy_kt")[0], vy5 + P.v("acs.takeoff_vy_kt")[1]]);
  // on the ground the climb is not judged (air criteria)
  sc = createScorer({ P, criteria: ["takeoff_vy"] });
  sc.phase("climb");
  feed(sc, 0, 30, () => ({ onGround: true, kias: 30 }));
  assert.equal(crit(sc.result(), "takeoff_vy").rule_id, "not_judged");
  // the approach: full flaps → spd.approach_flaps_full widened by the acs row; below score.approach_floor_agl_ft not judged
  sc = createScorer({ P, criteria: ["approach_spd"] });
  sc.phase("final");
  const full = P.v("spd.approach_flaps_full"), tol = P.v("acs.approach_spd_kt");
  feed(sc, 0, 30, () => ({ flaps: P.v("flaps.max_deg"), kias: full[1] + tol[1] - 1, agl_ft: 400 }));
  feed(sc, 30, 40, () => ({ flaps: P.v("flaps.max_deg"), kias: 40, agl_ft: P.v("score.approach_floor_agl_ft") - 5 }));
  c = crit(sc.result(), "approach_spd");
  assert.deepEqual([c.pass, c.rule_id], [true, "ok"], "the flare's speed under the floor is not judged");
  assert.deepEqual(c.limit, [full[0] + tol[0], full[1] + tol[1]]);
  // heading 355 against 005 is 10° off, inside ±15; then a new leg's heading
  sc = createScorer({ P, criteria: ["nav_hdg"], ctx: { hdg_deg: 5 } });
  sc.phase("cruise");
  feed(sc, 0, 30, () => ({ hdg: 355 }));
  assert.equal(crit(sc.result(), "nav_hdg").pass, true);
  sc.target("hdg_deg", 90);
  feed(sc, 30, 60, () => ({ hdg: 355 }));
  c = crit(sc.result(), "nav_hdg");
  assert.deepEqual([c.pass, c.measured, c.limit], [false, 355, [75, 105]]);
  // no target: not judged (the mission did not give one)
  sc = createScorer({ P, criteria: ["nav_alt"] });
  sc.phase("cruise");
  feed(sc, 0, 30, () => ({}));
  assert.equal(crit(sc.result(), "nav_alt").rule_id, "not_judged");
});

test("limits: the engine's red lines with the grace; the low oil pressure only once the engine has run its rise time", () => {
  const sc = createScorer({ P, criteria: ["eng_rpm", "eng_oil_p_lo"] });
  const rise = P.v("engine.oil_press_rise_s")[1], red = P.v("oil.press_red_low")[1];
  feed(sc, 0, rise - 1, () => ({ oilP: 0 }));                   // just started: no pressure yet, not judged
  feed(sc, rise - 1, rise + 20, () => ({ oilP: 60, rpm: P.v("engine.rpm_max") + 50 }));
  let r = sc.result();
  assert.deepEqual([crit(r, "eng_rpm").pass, crit(r, "eng_rpm").rule_id, crit(r, "eng_rpm").measured], [false, "over_limit", P.v("engine.rpm_max") + 50]);
  assert.equal(crit(r, "eng_rpm").deducted, P.v("score.w_eng_limit"));
  assert.equal(crit(r, "eng_oil_p_lo").pass, true);
  feed(sc, rise + 20, rise + 30, () => ({ oilP: red - 5 }));
  r = sc.result();
  assert.deepEqual([crit(r, "eng_oil_p_lo").pass, crit(r, "eng_oil_p_lo").measured, crit(r, "eng_oil_p_lo").limit], [false, red - 5, red]);
  // a stopped engine is not judged on its oil pressure
  const s2 = createScorer({ P, criteria: ["eng_oil_p_lo"] });
  feed(s2, 0, 200, () => ({ oilP: 0, running: false }));
  assert.equal(crit(s2.result(), "eng_oil_p_lo").rule_id, "not_judged");
});

test("events: the flight model's limit events deduct in their phases; a crash takes every point", () => {
  const sc = createScorer({ P, criteria: ["overspeed", "flap_overspeed", "excursion", "taxi_excursion", "tail_strike", "stall", "crash"] });
  sc.phase("cruise");
  sc.event({ t: 10, kind: "overspeed", kias: 170 });
  sc.event({ t: 11, kind: "overspeed", kias: 175 });
  sc.event({ t: 12, kind: "runway_excursion", gs_kt: 20 });        // not in a landing or taxi phase: not this mission's to judge
  let r = sc.result();
  assert.deepEqual([crit(r, "overspeed").pass, crit(r, "overspeed").rule_id, crit(r, "overspeed").measured, crit(r, "overspeed").limit], [false, "limit_event", 175, P.v("spd.vne")]);
  assert.equal(crit(r, "overspeed").deducted, P.v("score.w_overspeed"), "once per criterion");
  assert.deepEqual([crit(r, "excursion").pass, crit(r, "taxi_excursion").pass], [true, true]);
  sc.phase("taxi_in");
  sc.event({ t: 20, kind: "runway_excursion", gs_kt: 8 });
  r = sc.result();
  assert.deepEqual([crit(r, "taxi_excursion").pass, crit(r, "taxi_excursion").acs_id, crit(r, "excursion").pass], [false, "acs.taxi_control", true]);
  assert.equal(r.points, 100 - P.v("score.w_overspeed") - P.v("score.w_excursion"));
  sc.event({ t: 30, kind: "crash", cause: "terrain", sink_fps: 20 });
  r = sc.result();
  assert.deepEqual([crit(r, "crash").rule_id, crit(r, "crash").measured, r.points, r.grade], ["crash", "terrain", 0, "C"]);
});

test("a stall in the landing's flare over the runway (under score.stall_flare_agl_ft) is the touchdown, not an inadvertent stall: a note; higher up or in another phase it deducts (review A-5)", () => {
  const FL = P.v("score.stall_flare_agl_ft");
  assert.equal(P.entry("score.stall_flare_agl_ft").verified, false, "a game value: it only softens the judgement");
  const one = (phase, agl) => {
    const sc = createScorer({ P, criteria: ["approach_spd", "touchdown_zone", "touchdown_sink", "tail_strike", "excursion", "stall"] });
    sc.phase(phase);
    feed(sc, 0, 1, () => ({ agl_ft: agl, kias: 50 }));
    sc.event({ t: 1, kind: "stall", side: "both" });
    return sc.result();
  };
  for (const ph of ["final", "landing", "glide"]) {
    const r = one(ph, FL - 2), c = crit(r, "stall");
    assert.deepEqual([c.pass, c.deducted, c.rule_id, c.coach, r.points], [true, 0, "flare_stall", true, 100], ph);
  }
  const hi = crit(one("final", FL + 50), "stall");
  assert.deepEqual([hi.pass, hi.deducted, hi.rule_id], [false, P.v("score.w_stall"), "limit_event"], "a stall on the approach");
  const cr = crit(one("cruise", 2), "stall");
  assert.equal(cr.deducted, P.v("score.w_stall"), "low but not landing");
});

test("the touchdown: the sink rate's bands (smooth, firm note, hard), the zone past the aim point, off the runway", () => {
  const L = P.v("limit.sink_fps"), frac = P.v("score.sink_smooth_frac");
  const td = (sink, xm, rwy = "27") => ({ t: 1, kind: "touchdown", wheel: "main_l", sink_fps: sink, x_from_thr_m: xm, rwy, airport: "X" });
  const one = (e, aim = AIM_FT) => { const sc = createScorer({ P, criteria: ["touchdown_sink", "touchdown_zone"], ctx: { aim_ft: aim } }); sc.phase("final"); sc.event(e); return sc.result(); };
  let r = one(td(frac * L * 0.5, (AIM_FT + 100) * 0.3048));
  assert.deepEqual([crit(r, "touchdown_sink").rule_id, crit(r, "touchdown_zone").rule_id, crit(r, "touchdown_zone").measured], ["ok", "ok", 100]);
  r = one(td((frac + 0.1) * L, (AIM_FT + 100) * 0.3048));
  assert.deepEqual([crit(r, "touchdown_sink").pass, crit(r, "touchdown_sink").rule_id, crit(r, "touchdown_sink").coach, crit(r, "touchdown_sink").deducted], [true, "firm_landing", true, 0]);
  r = one(td(L + 1, (AIM_FT + 100) * 0.3048));
  assert.deepEqual([crit(r, "touchdown_sink").pass, crit(r, "touchdown_sink").rule_id, crit(r, "touchdown_sink").measured, crit(r, "touchdown_sink").limit], [false, "hard_landing", r1(L + 1), L]);
  // limit.sink_fps is not verified (computed from AC 23-19A, ق154): a coach note, no deduction (review A-3)
  assert.deepEqual([crit(r, "touchdown_sink").deducted, crit(r, "touchdown_sink").coach, crit(r, "touchdown_sink").unverified], [0, true, ["limit.sink_fps"]]);
  const [lo, hi] = P.v("acs.touchdown_ft");
  r = one(td(1, (AIM_FT + lo - 50) * 0.3048));
  assert.equal(crit(r, "touchdown_zone").rule_id, "td_short");
  r = one(td(1, (AIM_FT + hi + 50) * 0.3048));
  assert.deepEqual([crit(r, "touchdown_zone").rule_id, crit(r, "touchdown_zone").deducted], ["td_long", P.v("score.w_touchdown")]);
  r = one(td(1, null, null));
  assert.equal(crit(r, "touchdown_zone").rule_id, "td_off_runway");
  r = one(td(1, 300), null);
  assert.equal(crit(r, "touchdown_zone").rule_id, "not_judged", "no aim point given by the mission");
});
const r1 = (x) => Math.round(x * 10) / 10;

test("the ground: the brake check within its window, the hold-short line, the roll-out heading and the arrival time", () => {
  const mk = () => { const sc = createScorer({ P, criteria: ["brake_check", "hold_short", "steep_rollout", "nav_eta"], ctx: { entry_hdg: 355 } }); sc.phase("taxi"); return sc; };
  let sc = mk();
  feed(sc, 0, 2, () => ({ onGround: true, gs_kt: 0, park: true, brake: 1 }));      // the parking brake is not the check
  feed(sc, 2, 5, () => ({ onGround: true, gs_kt: 3 }));
  feed(sc, 5, 6, () => ({ onGround: true, gs_kt: 3, brake: 0.5 }));
  let c = crit(sc.result(), "brake_check");
  assert.deepEqual([c.pass, c.rule_id, c.measured], [true, "ok", 3]);
  sc = mk();
  feed(sc, 0, P.v("score.brake_check_s") + 3, () => ({ onGround: true, gs_kt: 3 }));
  c = crit(sc.result(), "brake_check");
  // the window and the pedal travel are game values: a coach note (review A-3)
  assert.deepEqual([c.pass, c.rule_id, c.deducted, c.coach], [false, "brake_late", 0, true]);
  sc.measure("hold_short", 6);
  sc.measure("steep_rollout", 8);                                        // 13° right of 355
  sc.measure("nav_eta", -4);
  const r = sc.result();
  assert.deepEqual([crit(r, "hold_short").pass, crit(r, "hold_short").rule_id, crit(r, "hold_short").deducted], [false, "past_hold_line", P.v("score.w_hold_short")]);
  assert.deepEqual([crit(r, "steep_rollout").pass, crit(r, "steep_rollout").limit], [false, [345, 5]]);
  assert.equal(crit(r, "nav_eta").pass, true);
  assert.throws(() => sc.measure("brake_check", 1), /not a measure criterion/);
});

test("checklists: missed items and items out of order deduct up to the cap; manual items and unchecked ones only coach", () => {
  const sc = createScorer({ P, criteria: ["chk.*"], listAcs: STRUCT.list_acs });
  const closed = (list, o) => ({ kind: "list_closed", list, t: 1, missed: [], unchecked: [], unknown: [], unconfirmed: [], skipped: [], out_of_order: [], ...o });
  sc.event(closed("taxi", { unconfirmed: ["tx_brakes"], unchecked: ["tx_light"] }));
  sc.event(closed("runup", { missed: ["ru_mags"], out_of_order: ["ru_strobe"] }));
  sc.event(closed("securing", { missed: ["se_park", "se_throttle", "se_elec", "se_avn", "se_mixture", "se_ignition"] }));
  const r = sc.result();
  const item = P.v("score.w_chk_item"), order = P.v("score.w_chk_order"), cap = P.v("score.w_chk_cap");
  assert.deepEqual([crit(r, "chk.taxi").pass, crit(r, "chk.taxi").rule_id, crit(r, "chk.taxi").deducted, crit(r, "chk.taxi").coach], [true, "chk_unconfirmed", 0, true]);
  assert.deepEqual([crit(r, "chk.runup").rule_id, crit(r, "chk.runup").deducted, crit(r, "chk.runup").acs_id], ["chk_missed", item + order, "acs.before_takeoff_checklist"]);
  assert.deepEqual([crit(r, "chk.securing").measured, crit(r, "chk.securing").deducted], [6, Math.min(cap, 6 * item)]);
  assert.equal(r.points, 100 - (item + order) - Math.min(cap, 6 * item));
  // a named list only: the others are not this mission's
  const s2 = createScorer({ P, criteria: ["chk.runup"], listAcs: STRUCT.list_acs });
  s2.event(closed("taxi", { missed: ["tx_light"] }));
  assert.deepEqual(s2.result().criteria.map((c) => [c.id, c.rule_id]), [["chk.runup", "not_judged"]]);
});

test("grades: S needs every point and no aid, then A, B, C at score.grade_min", () => {
  const [s, a, b] = P.v("score.grade_min");
  assert.equal(gradeOf(s, 0, P), "S");
  assert.equal(gradeOf(s, 1, P), "A", "an aid used: at best A");
  assert.equal(gradeOf(a, 0, P), "A");
  assert.equal(gradeOf(a - 1, 0, P), "B");
  assert.equal(gradeOf(b, 0, P), "B");
  assert.equal(gradeOf(b - 1, 0, P), "C");
  const sc = createScorer({ P, criteria: ["pattern_alt"], ctx: { tpa_ft: 1600 } });
  assert.equal(sc.result({ aids: 2 }).grade, "A");
});

test("live(): a stretch outside shows before it deducts; result() changes nothing; serialize / restore; same inputs, same result", () => {
  const f = (t) => ({ msl_ft: t < 10 ? 1600 : t < 20 ? 1730 : 1600, kias: 85 });
  const mk = () => { const sc = createScorer({ P, criteria: ["pattern_alt", "pattern_spd"], ctx: { tpa_ft: 1600 } }); sc.phase("downwind"); return sc; };
  const a = mk();
  feed(a, 0, 11, f);
  const lv = a.live();
  assert.deepEqual(lv.map((x) => [x.id, x.failed]), [["pattern_alt", false]]);
  assert.ok(lv[0].out_s > 0 && lv[0].out_s < GRACE && lv[0].dev === 30);
  const snap = a.serialize();
  const mid = a.result();
  feed(a, 11, 40, f);
  const b = mk();
  b.restore(JSON.parse(JSON.stringify(snap)));
  assert.deepEqual(b.result(), mid, "result() left the state as it was");
  feed(b, 11, 40, f);
  assert.deepEqual(b.result(), a.result());
  assert.deepEqual(b.serialize(), a.serialize());
  const c = mk();
  feed(c, 0, 40, f);
  assert.deepEqual(c.result(), a.result());
  assert.equal(crit(a.result(), "pattern_alt").rule_id, "out_of_band");
  assert.throws(() => createScorer({ P, criteria: ["pattern_spd"] }).restore(snap), /not a criterion of this mission/);
});

// ---- the real flown pattern: the cold flight with the checklist runner, its phases mapped to the mission's
const PATTERN = ["takeoff_vy", "pattern_alt", "pattern_spd", "approach_spd", "touchdown_zone", "touchdown_sink", "tail_strike", "excursion", "taxi_excursion",
  "overspeed", "flap_overspeed", "over_g", "stall", "crash", "eng_rpm", "eng_cht", "eng_oil_t", "eng_oil_p_hi", "eng_oil_p_lo", "brake_check", "chk.*"];
// the checklist runner's phases and the scorer's, for each phase of the script (tests/sim/lib/cold_flight.mjs)
const CK = { before_start: ["before_start", "start"], start: ["before_start", "start"], chocks: ["after_start", "taxi"], taxi_out: ["after_start", "taxi"], runup: ["runup"],
  lineup: ["runup", "takeoff"], takeoff: ["takeoff"], crosswind: ["climb"], downwind: ["downwind"], base: ["base"], final: [], rollout: [], taxi_clear: ["after_landing"], shutdown: ["securing"], done: [] };
const SC = { before_start: ["before_start"], start: ["start"], chocks: ["taxi"], taxi_out: ["taxi"], runup: ["runup"], lineup: ["takeoff"], takeoff: ["takeoff"],
  crosswind: ["crosswind"], downwind: ["downwind"], base: ["base"], final: ["final"], rollout: ["landing"], taxi_clear: ["taxi_in"], shutdown: ["securing"], done: [] };
// fly it; every call the scorer gets is recorded, so the same stream can be replayed into another scorer
function flyPattern({ tpaAdd = 0, until = "done" } = {}) {
  const world = JSON.parse(JSON.stringify(D.data.world));
  world.airports[0].tpa_ft += tpaAdd;
  const f = createColdFlight({ P, values: D.values, data: { ...D.data, world }, seed: 1 });
  const ck = createChecklist({ structure: STRUCT, P, controls: D.data.controls, variant: "2017-2022" });
  const thrX = APT.runways[0].ends.find((e) => e.id === "27").thr[0];
  const rec = [], ckEv = [];
  let lc = null, ls = null, evi = 0;
  const call = (k, a) => rec.push([k, JSON.parse(JSON.stringify(a))]);
  const each = (fl) => {
    const e = fl.fdm.env();
    let c = CK[fl.phase] || [], s = SC[fl.phase] || [];
    if (fl.phase === "takeoff" && !e.onGround && e.agl_ft > 50) { c = ["climb"]; s = ["climb"]; }
    // the downwind is flown level until abeam the threshold; from there the descent (a phase of its own for the scorer)
    if (fl.phase === "downwind" && e.x_m >= thrX) s = ["approach"];
    // the script leaves the landing light and the strobes on to the shutdown; the after-landing list wants them off
    if (fl.phase === "taxi_clear" && fl.fdm.t - fl.report().phases.at(-1).t > 2) { fl.sys.set("lights.land", "OFF"); fl.sys.set("lights.strobe", "OFF"); }
    if (c.join() !== lc) { lc = c.join(); for (const x of ck.phase(c)) { ckEv.push(x); call("event", x); } }
    if (s.join() !== ls) { ls = s.join(); call("phase", s); }
    const ev = fl.report().events;
    for (; evi < ev.length; evi++) if (ev[evi].src === "fdm") call("event", ev[evi]);
    if (fl.n % 4 === 0) {
      for (const x of ck.update({ sw: fl.sys.sw, out: fl.sys.out }, 4 / 120)) { ckEv.push(x); call("event", x); }
      call("sample", sampleOf(fl.loop.env, fl.sys, P));
    }
  };
  if (until === "done") f.run(each);
  else while (f.phase !== until) { f.step(); each(f); }
  for (const x of ck.phase([])) { ckEv.push(x); call("event", x); }
  return { rec, ckEv, report: f.report() };
}
function replay(rec, p = P) {
  const sc = createScorer({ P: p, criteria: PATTERN, ctx: { tpa_ft: APT.tpa_ft, aim_ft: AIM_FT }, listAcs: STRUCT.list_acs });
  for (const [k, a] of rec) sc[k](a);
  return sc;
}

test("a real flown pattern, clean: grade S or A, every flight criterion judged and passed, the checklists closed", () => {
  const { rec, ckEv, report } = flyPattern();
  const r = replay(rec).result({ aids: 0 });
  assert.ok(["S", "A"].includes(r.grade), `grade ${r.grade}, ${r.points} points: ${JSON.stringify(r.criteria.filter((c) => c.deducted))}`);
  for (const id of ["takeoff_vy", "pattern_alt", "pattern_spd", "approach_spd", "touchdown_zone", "touchdown_sink", "eng_rpm", "eng_oil_p_lo", "brake_check"]) {
    const c = crit(r, id);
    assert.equal(c.pass, true, `${id}: ${JSON.stringify(c)}`);
    assert.ok(c.n > 0, `${id} judged`);
    assert.equal(c.verified, criterionRows(CRITERIA[id], {}).every((k) => P.entry(k).verified === true), id);
  }
  // what the script flew, as the scorer saw it: the pattern altitude within ±100 ft of world.json's, the touchdown past the
  // aim point (tests/sim/loop.test.mjs: 300 m past the threshold), the sink of its touchdown event
  const pa = crit(r, "pattern_alt");
  assert.ok(Math.abs(pa.measured - APT.tpa_ft) <= 100, `pattern altitude ${pa.measured}`);
  assert.deepEqual(pa.limit, [APT.tpa_ft - 100, APT.tpa_ft + 100]);
  const tdEv = report.events.find((e) => e.kind === "touchdown");
  assert.equal(crit(r, "touchdown_sink").measured, r1(tdEv.sink_fps));
  assert.equal(crit(r, "touchdown_zone").measured, r1(tdEv.x_from_thr_m / 0.3048 - AIM_FT));
  // every list of the flight was closed and graded; no auto item was missed
  const lists = kinds(ckEv, "list_closed").map((e) => e.list);
  assert.deepEqual(lists, ["before_start", "start", "after_start", "taxi", "runup", "takeoff", "climb", "before_landing", "after_landing", "securing"]);
  for (const l of lists) assert.equal(crit(r, "chk." + l).deducted, 0, l);
  for (const e of kinds(ckEv, "list_closed")) assert.deepEqual(e.missed, [], e.list);
  // no limit event in a clean flight
  for (const id of ["overspeed", "flap_overspeed", "over_g", "stall", "crash", "tail_strike", "excursion", "taxi_excursion"]) assert.equal(crit(r, id).pass, true, id);
});
const kinds = (ev, k) => ev.filter((e) => e.kind === k);

test("the pattern flown 200 ft high loses the pattern altitude with the height it flew; unverified, the same stream deducts nothing", () => {
  const { rec } = flyPattern({ tpaAdd: 200, until: "final" });
  const r = replay(rec).result();
  const c = crit(r, "pattern_alt");
  assert.deepEqual([c.pass, c.rule_id, c.deducted, c.verified], [false, "out_of_band", W_BAND, true]);
  assert.ok(Math.abs(c.measured - (APT.tpa_ft + 200)) <= 30, `measured ${c.measured}`);
  assert.deepEqual(c.limit, [APT.tpa_ft - 100, APT.tpa_ft + 100]);
  assert.ok(c.out_s > GRACE);
  assert.equal(crit(r, "pattern_spd").pass, true, "the speed was flown right");
  assert.equal(r.points, 100 - W_BAND);
  // the same stream, the row unverified: still measured and failed, but a coach note
  const u = replay(rec, unverified("acs.pattern_alt_ft")).result();
  const cu = crit(u, "pattern_alt");
  assert.deepEqual([cu.pass, cu.measured, cu.deducted, cu.coach, cu.verified], [false, c.measured, 0, true, false]);
  assert.equal(u.points, 100);
});
