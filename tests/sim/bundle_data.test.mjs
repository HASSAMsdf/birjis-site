// node --test tests/sim/ : the data the flight page is built with (tools/pages/flight_data.mjs, decision ق207) is data/*.json without
// the source notes, and nothing the simulator or the page reads is among what was left out:
//   - slim() takes away the listed fields only: every other field, value and order is the file's own, and the input stays whole
//   - the simulator runs on data whose dropped fields report every read (tests/sim/lib/data_guard.mjs): both panel versions, every
//     control moved, the units stepped, the checklists and every mission made; no read
//   - no line of sim/ or site/v2/flight names a dropped field that no other object of the code has
// The whole Node suite can run on the guarded data too (the command is in data_guard.mjs); the page's own tests run on the real bundle.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { DROP, slim } from "../../tools/pages/flight_data.mjs";
import { guard, codeFrame } from "./lib/data_guard.mjs";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { createMission } from "../../sim/mission.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const text = (f) => fs.readFileSync(ROOT + f, "utf8"), J = (f) => JSON.parse(text(f));
const [VAL, CTL, AVI] = Object.keys(DROP);

test("ق207: only the listed notes are left out; the rest of each file is as it is, in its order", () => {
  for (const rel of Object.keys(DROP)) {
    const d = DROP[rel], full = J(rel), out = slim(rel, full), gone = new Map();
    assert.deepEqual(full, J(rel), `${rel}: the input is not touched`);
    (function same(a, b, at, isTop, isRow) {
      if (Array.isArray(a)) { assert.ok(Array.isArray(b) && a.length === b.length, `${at}: length`); a.forEach((x, i) => same(x, b[i], `${at}[${i}]`, false, d.rows && at === `${rel}.${d.rows[0]}`)); return; }
      if (!a || typeof a !== "object") { assert.ok(Object.is(a, b), `${at}: ${a} became ${b}`); return; }
      const may = (k) => (isTop && d.top.includes(k)) || (isRow && d.rows[1].includes(k)) || (d.deep ? d.deep.test(k) : false);
      const keep = Object.keys(a).filter((k) => !may(k)); for (const k of Object.keys(a)) if (may(k)) gone.set(k, (gone.get(k) || 0) + 1);
      assert.deepEqual(Object.keys(b), keep, `${at}: its keys, in order`);
      for (const k of keep) same(a[k], b[k], `${at}.${k}`, false, false);
    })(full, out, rel, true, false);
    for (const k of [...d.top, ...(d.rows ? d.rows[1] : [])]) assert.ok(gone.get(k) > 0, `${rel}: «${k}» is in the list and in no row (take it off the list)`);
    const a = JSON.stringify(full).length, b = JSON.stringify(out).length;
    assert.ok(b < 0.75 * a, `${rel}: ${a} characters became ${b}`);
  }
});

test("ق207: the simulator reads no field that the page's data no longer has", () => {
  const reads = [], on = (at, stack) => { const f = codeFrame(stack); if (f) reads.push(`${at} by ${f}`); };
  const values = guard(VAL, J(VAL), on), controls = guard(CTL, J(CTL), on), avionics = guard(AVI, J(AVI), on);
  // the guard does its work: a read of a dropped field in the test is seen, and is not taken for the simulator's
  const seen = []; void guard(VAL, J(VAL), (at, stack) => seen.push([at, codeFrame(stack)])).values[0].source; assert.equal(seen.length, 1); assert.equal(seen[0][1], null);
  assert.ok(codeFrame("Error\n    at get source (file:///x/tests/sim/lib/data_guard.mjs:9:9)\n    at v (file:///x/sim/params.js:60:9)"));
  const P = makeParams(values), world = J("data/world.json"), missions = J("data/missions.json"), structure = J("data/checklists.json");
  let moved = 0;
  for (const variant of ["2017-2022", "2023+"]) {
    const sys = createSystems(P, { controls, variant, seed: 1, start: "running", avionics, world });
    const run = (n) => { for (let i = 0; i < n; i++) sys.step(1 / 20); };
    run(40);
    for (const c of controls.controls) {
      if (c.variant && c.variant !== variant) continue;
      if (c.type === "momentary") { sys.press(c.id); run(2); sys.release(c.id); } else if (c.positions && c.positions.encoder) { sys.turn(c.id, 1); sys.turn(c.id, -1); if (c.positions.push) { sys.press(c.id); sys.release(c.id); } }
      else if (Array.isArray(c.positions)) { for (const p of c.positions) { sys.set(c.id, p); run(1); } sys.set(c.id, c.default); } else if (c.type !== "display") sys.set(c.id, c.default);
      run(2); moved++;
    }
    for (const m of missions.missions) createMission({ P, missions, structure, world, controls: controls.controls, variant, id: m.id, seed: 1, attempt: 1, aids: "none" }).setup();
  }
  assert.ok(moved > 300, `${moved} controls moved`);
  assert.deepEqual([...new Set(reads)], []);
});

test("ق207: no line of the simulator or the page names a dropped field", () => {
  // the names other objects of the code use too (a run-time event's src and why, a source on the navigation bus, the pilot's own
  // confirm window): for those the guarded runs above are the proof
  const shared = new Set(["src", "source", "sources", "why", "note", "about", "frame", "confirmed", "condition"]);
  const names = ["confirm_why", "confirm_why_ar", "fn_en", "sourceUrl", "after_group_why", "close_why", "fields_why", "order_why", "fms_why"];
  for (const rel of Object.keys(DROP)) for (const k of [...DROP[rel].top, ...(DROP[rel].rows ? DROP[rel].rows[1] : [])]) assert.ok(shared.has(k) || names.includes(k), `${k} (${rel}) has no check here`);
  const files = ["sim", "site/v2/flight"].flatMap((d) => fs.readdirSync(ROOT + d).filter((f) => f.endsWith(".js")).map((f) => `${d}/${f}`));
  assert.ok(files.length > 50);
  const bad = [];
  for (const f of files) text(f).split("\n").forEach((l, i) => { const code = l.replace(/\/\/.*$/, ""); for (const n of names) if (new RegExp(`\\b${n}\\b`).test(code)) bad.push(`${f}:${i + 1} ${n}`); });
  assert.deepEqual(bad, []);
});
