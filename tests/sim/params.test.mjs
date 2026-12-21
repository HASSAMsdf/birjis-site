// node --test tests/sim/ : sim/params.js and the rows of data/c172s-training-values.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const TEXT = fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8");
const JSON_DATA = JSON.parse(TEXT);
const P = makeParams(JSON_DATA);

test("every row has the fields, ids are unique, one row per line", () => {
  const seen = new Set();
  for (const r of JSON_DATA.values) {
    for (const f of ["id", "value", "unit", "condition", "source", "sourceUrl", "verified"]) {
      assert.ok(f in r, `${r.id}: missing ${f}`);
    }
    assert.ok(!seen.has(r.id), `duplicate id ${r.id}`);
    seen.add(r.id);
  }
  for (const line of TEXT.split("\n")) {
    const n = (line.match(/"id":/g) || []).length;
    assert.ok(n <= 1, `more than one row on a line: ${line.slice(0, 80)}`);
  }
});

// the prefixes whose every row is a game value: the systems, engine and cockpit rows, and the flight model's pure game
// prefixes of Phase 4 (docs/flight-contract.md «The rows», decision ق76), the flight controls' input.* of Phase 5 (ق126),
// and Phase 6's scoring and mission targets score.* and game.* (ق150)
const GAME_PREFIXES = ["sys.", "eng.", "ck.", "fdm.", "mass.", "gust.", "airdata.", "apsv.", "input.", "score.", "game."];

test("game rows (sys.*, eng.*, ck.*, Phase 4's fdm.*, mass.*, gust.*, airdata.*, apsv.*, Phase 5's input.*, Phase 6's score.*, game.*) are marked as game values", () => {
  const game = JSON_DATA.values.filter((r) => GAME_PREFIXES.some((p) => r.id.startsWith(p)));
  assert.ok(game.length > 50, "the systems/engine rows are there");
  for (const p of GAME_PREFIXES) assert.ok(game.some((r) => r.id.startsWith(p)), `the ${p} rows are checked too`);
  for (const r of game) {
    assert.equal(r.source, "قيمة لعبة", r.id);
    assert.equal(r.sourceUrl, "", r.id);
    assert.equal(r.verified, false, r.id);
    assert.match(r.condition, /[؀-ۿ]/, `${r.id}: condition in Arabic`);
  }
});

test("P.v / has / entry; an unknown id throws", () => {
  assert.equal(P.v("engine.rpm_max"), 2700);
  assert.equal(P.has("engine.rpm_max"), true);
  assert.equal(P.has("no.such.id"), false);
  assert.equal(P.entry("engine.rpm_max").id, "engine.rpm_max");
  assert.throws(() => P.v("no.such.id"), /unknown id/);
  assert.ok(P.ids().length === JSON_DATA.values.length);
  assert.throws(() => makeParams({ values: [{ id: "a", value: 1 }, { id: "a", value: 2 }] }), /duplicate/);
});

test("kcasFromKias passes through every published calibration row", () => {
  const sets = [
    ["asi.cal_flaps0", 0, false], ["asi.cal_flaps10", 10, false], ["asi.cal_flaps30", 30, false],
    ["asi.alt_static_flaps0", 0, true], ["asi.alt_static_flaps10", 10, true], ["asi.alt_static_flaps30", 30, true],
  ];
  for (const [id, flaps, alt] of sets) {
    for (const [kias, kcas] of P.v(id)) {
      assert.ok(Math.abs(P.kcasFromKias(kias, flaps, alt) - kcas) < 1e-9, `${id} ${kias}`);
    }
  }
});

test("kiasFromKcas is the inverse of kcasFromKias, and both increase", () => {
  for (const alt of [false, true]) {
    for (const flaps of [0, 5, 10, 20, 30]) {
      let prev = -Infinity;
      for (let kias = 20; kias <= 180; kias += 2.5) {
        const kcas = P.kcasFromKias(kias, flaps, alt);
        assert.ok(kcas > prev, `increasing at ${kias} flaps ${flaps}`);
        prev = kcas;
        assert.ok(Math.abs(P.kiasFromKcas(kcas, flaps, alt) - kias) < 1e-6, `round trip ${kias} flaps ${flaps} alt ${alt}`);
      }
    }
  }
});

test("tachGreen follows engine.tach_green", () => {
  const rows = P.v("engine.tach_green");
  for (const [alt, lo, hi] of rows) assert.deepEqual(P.tachGreen(alt), [lo, hi]);
  const mid = P.tachGreen((rows[0][0] + rows[1][0]) / 2);
  assert.ok(Math.abs(mid[1] - (rows[0][2] + rows[1][2]) / 2) < 1e-9);
  assert.deepEqual(P.tachGreen(-500), [rows[0][1], rows[0][2]]);
  const last = rows[rows.length - 1];
  assert.deepEqual(P.tachGreen(last[0] + 5000), [last[1], last[2]]);
});

test("Phase 4 rows: the CG envelope and loading stations of the IM, and the ground-effect table, read as written", () => {
  const im = (id) => { const r = P.entry(id); assert.equal(r.verified, true, id); assert.match(r.source, /NAV III.*الصفحة \d-\d+/, id); return r.value; };
  // IM 2-8: forward 35.0 at 1950 lb or less, straight line to 41.0 at 2550 lb; aft 47.3 at all weights
  assert.equal(im("cg.fwd_1950_in"), 35);
  assert.equal(im("cg.fwd_2550_in"), 41);
  assert.equal(im("cg.aft_in"), 47.3);
  assert.deepEqual(im("station.bag_a_in"), [82, 108]);
  assert.deepEqual(im("station.bag_b_in"), [108, 142]);
  assert.deepEqual(im("station.bag_max_lb"), [120, 50, 120]);
  assert.equal(im("station.fuel_in"), 48);
  assert.equal(im("station.rear_in"), 74);
  assert.deepEqual(im("station.front_range_in"), [32, 50]);
  assert.equal(im("fuel.lb_per_gal"), 6);
  // IM 2-11, under the flight load factors: "The design load factors are 150% of the above" (F7, ق91)
  assert.equal(im("limit.ultimate_factor"), 1.5);
  // the derived arms are not marked verified, and sit inside what the IM prints
  for (const id of ["cg.empty_in", "station.front_in"]) assert.equal(P.entry(id).verified, false, id);
  const [f0, f1] = P.v("station.front_range_in");
  assert.ok(P.v("station.front_in") > f0 && P.v("station.front_in") < f1);
  assert.ok(P.v("cg.empty_in") > P.v("cg.fwd_1950_in") && P.v("cg.empty_in") < P.v("cg.aft_in"));
  // PHAK ch.5: 1 span 1.4 %, a quarter 23.5 %, a tenth 47.6 %
  const ge = P.entry("ge.reduction_table");
  assert.equal(ge.verified, true);
  assert.deepEqual(ge.value, [[1, 1.4], [0.25, 23.5], [0.1, 47.6]]);
  // the unverified estimates say where to check them
  for (const id of ["surf.elevator_deg", "surf.aileron_deg", "surf.rudder_deg", "surf.trim_tab_deg", "limit.sink_fps", "turb.w20_kt", "wind.ref_h_m", "gear.mu_roll", "inertia.rgyr_ref"]) {
    const r = P.entry(id);
    assert.equal(r.verified, false, id);
    assert.match(r.condition, /للتحقق/, `${id}: the condition names the document to check`);
  }
});

// Phase 6 (ق150): the ACS tolerances the missions grade with. Every acs.* row was read in FAA-S-ACS-6C at the page it names,
// so it is verified and names the page and the task element; the rows stay one block (lane B adds its rows elsewhere)
test("acs.* rows: FAA-S-ACS-6C with a page and a task element, verified, one block", () => {
  const ids = JSON_DATA.values.map((r) => r.id);
  const acs = JSON_DATA.values.filter((r) => r.id.startsWith("acs."));
  assert.ok(acs.length >= 40, "the graded criteria are there");
  const first = ids.indexOf(acs[0].id);
  assert.deepEqual(ids.slice(first, first + acs.length), acs.map((r) => r.id), "the acs.* rows are contiguous");
  for (const r of acs) {
    assert.equal(r.verified, true, r.id);
    assert.match(r.source, /^FAA-S-ACS-6C، .*الصفحة \d+، /, `${r.id}: names the page`);
    assert.match(r.source, /PA\.[IVX]+\.[A-Z]\.S\d+|الأداء غير المرضي|قسم الأداء/, `${r.id}: names the task element`);
    assert.equal(r.sourceUrl, "https://www.faa.gov/training_testing/testing/acs/private_airplane_acs_6.pdf", r.id);
    assert.match(r.condition, /[؀-ۿ]/, `${r.id}: condition in Arabic`);
    const v = r.value;
    assert.ok(v === true || Number.isFinite(v) || (Array.isArray(v) && v.length === 2 && v[0] <= v[1]), `${r.id}: a flag, a number or a [low, high] band`);
  }
  // the numbers as printed (pages 17-52)
  assert.deepEqual(P.v("acs.takeoff_vy_kt"), [-5, 10]);
  assert.deepEqual(P.v("acs.pattern_alt_ft"), [-100, 100]);
  assert.deepEqual(P.v("acs.pattern_spd_kt"), [-10, 10]);
  assert.deepEqual(P.v("acs.approach_spd_kt"), [-5, 10]);
  assert.deepEqual(P.v("acs.touchdown_ft"), [0, 400]);
  assert.deepEqual(P.v("acs.short_touchdown_ft"), [0, 200]);
  assert.deepEqual(P.v("acs.best_glide_kt"), [-10, 10]);
  assert.equal(P.v("acs.nav_route_nm"), 3);
  assert.deepEqual(P.v("acs.nav_alt_ft"), [-200, 200]);
  assert.deepEqual(P.v("acs.nav_hdg_deg"), [-15, 15]);
  assert.equal(P.v("acs.steep_turn_bank_deg"), 45);
  assert.deepEqual(P.v("acs.slow_flight_spd_kt"), [0, 10]);
  assert.equal(P.v("acs.stall_bank_max_deg"), 20);
});

test("score.* rows: grade thresholds fall, weights are positive points, the sink bands sit under limit.sink_fps", () => {
  const [s, a, b] = P.v("score.grade_min");
  assert.ok(s === 100 && s > a && a > b && b > 0);
  for (const id of P.ids().filter((i) => i.startsWith("score.w_"))) {
    assert.ok(P.v(id) > 0, id);
    assert.equal(P.entry(id).unit, "نقطة", id);
  }
  const f = P.v("score.sink_smooth_frac");
  assert.ok(f > 0 && f < 1);
  assert.ok(P.v("limit.sink_fps") < P.v("limit.sink_crash_fps"));
  assert.ok(P.v("game.pattern.downwind_kias") < P.v("spd.vno"), "the pattern target is under Vno");
  assert.ok(P.v("score.chk_order_dwell_s") > P.v("score.chk_dwell_s"));
});
