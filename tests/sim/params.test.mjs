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

test("game rows (sys.*, eng.*, ck.*) are marked as game values", () => {
  const game = JSON_DATA.values.filter((r) => ["sys.", "eng.", "ck."].some((p) => r.id.startsWith(p)));
  assert.ok(game.length > 50, "the systems/engine rows are there");
  assert.ok(game.some((r) => r.id.startsWith("ck.")), "the cockpit (ck.) rows are checked too");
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
