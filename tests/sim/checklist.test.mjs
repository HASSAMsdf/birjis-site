// node --test tests/sim/ : sim/checklist.js, the game's checklist runner (Phase 6, M1; decisions ق151 and ق152).
// Synthetic lists over a fake state, then the real lists over the real systems through a cold start (the scripted
// flight of tests/sim/lib/cold_flight.mjs to the taxi). No paid text is read: the runner only sees ids.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createChecklist, runnerIssues } from "../../sim/checklist.js";
import { createColdFlight, flightData } from "./lib/cold_flight.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const D = flightData();
const P = makeParams(D.values);
const STRUCT = J("data/checklists.json");
const DWELL = P.v("score.chk_dwell_s"), ORDER = P.v("score.chk_order_dwell_s");

// a synthetic structure: one normal list (manual m1, auto a..e, d repeats a's expect), one emergency list
const SYN = {
  phases: { one: ["L1"], two: ["L2"] },
  list_acs: { L1: "acs.start_checklist", L2: "acs.taxi_checklist", E1: "acs.emergency_checklist" },
  groups: [
    { id: "normal", lists: [
      { id: "L1", items: [
        { id: "m1", controls: [] },
        { id: "a", controls: [], expect: { sw: "x", is: "ON" } },
        { id: "b", controls: [], expect: { sw: "y", is: "ON" } },
        { id: "m2", controls: [] },
        { id: "c", controls: [], expect: { sw: "z", is: "ON" } },
        { id: "d", controls: [], expect: { sw: "x", is: "ON" } },
        { id: "e", controls: [], expect: { out: "q", is: true } },
      ] },
      { id: "L2", items: [{ id: "f", controls: [], expect: { sw: "x", is: "OFF" } }, { id: "g", controls: [], variant: "2023+", expect: { sw: "y", is: "OFF" } }] },
    ] },
    { id: "emergency", emergency: true, lists: [{ id: "E1", items: [{ id: "h", controls: [], expect: { sw: "w", is: "ON" } }] }] },
  ],
};
const H = 1 / 30;
// run the runner for s seconds over the state st (a function of the runner's time, or an object); returns the events
function run(ck, st, s) {
  const ev = [];
  const n = Math.round(s / H);
  for (let i = 0; i < n; i++) { const o = typeof st === "function" ? st(ck.t) : st; ev.push(...ck.update({ sw: o.sw || {}, out: o.out || {} }, H)); }
  return ev;
}
const kinds = (ev, k) => ev.filter((e) => e.kind === k);
const ids = (ev, k) => kinds(ev, k).map((e) => e.item);

test("sim/checklist.js is pure: it imports only sim/checklists.js, and uses no DOM, three.js, JSON, time or Math.random", () => {
  const code = fs.readFileSync(ROOT + "sim/checklist.js", "utf8");
  const imp = [...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]);
  assert.deepEqual(imp, ["./checklists.js"]);
  assert.match(code, /import \{ evalExpect \} from "\.\/checklists\.js"/, "the MFD's judge, reused");
  for (const bad of ["Math.random", "Date.now", "performance.", "document.", "window.", "THREE", "require(", "fetch(", "JSON."]) assert.ok(!code.includes(bad), bad);
  assert.throws(() => createChecklist({ P }), /needs the structure/);
  assert.throws(() => createChecklist({ structure: SYN }), /needs the params/);
});

test("the structure's phases and list_acs: every normal list is in a phase, every list has an acs.* row of the values file", () => {
  assert.deepEqual(runnerIssues(STRUCT, P), []);
  assert.deepEqual(runnerIssues(SYN, P), []);
  const bad = JSON.parse(JSON.stringify(SYN));
  bad.phases.one = ["L1", "nope"]; bad.phases.two = []; bad.list_acs.E1 = "acs.no_such_row"; delete bad.list_acs.L2; bad.phases.em = ["E1"];
  const iss = runnerIssues(bad, P);
  for (const m of [/phases\.one: unknown list nope/, /phases\.two: no lists/, /list_acs\.E1: acs\.no_such_row/, /list_acs: no acs\.\* row for L2/, /emergency list E1 opens by name/, /the list L2 is in no phase/]) {
    assert.ok(iss.some((s) => m.test(s)), `${m}: ${iss.join("; ")}`);
  }
  // the vocabulary the missions use (lane A part 2): the pattern's legs open the before-landing list
  for (const p of ["before_start", "start", "after_start", "taxi", "runup", "takeoff", "climb", "downwind", "base", "after_landing", "securing"]) assert.ok(STRUCT.phases[p], p);
  for (const g of STRUCT.groups) for (const l of g.lists) assert.ok(P.entry(STRUCT.list_acs[l.id]).verified, `${l.id}: graded by a verified acs row`);
});

test("auto items tick after the dwell, in order; manual items do not hold the cursor; current is the first item not done", () => {
  const ck = createChecklist({ structure: SYN, P });
  assert.deepEqual(kinds(ck.phase("one"), "list_open").map((e) => e.list), ["L1"]);
  let s = ck.state("L1");
  assert.equal(s.cursor, "a"); assert.equal(s.current, "m1");
  // x ON for just under the dwell: nothing; at the dwell: a ticks
  let ev = run(ck, { sw: { x: "OFF" } }, 0.5);
  ev = run(ck, { sw: { x: "ON" } }, DWELL - 2 * H);
  assert.deepEqual(ids(ev, "item_done"), []);
  ev = run(ck, { sw: { x: "ON" } }, 3 * H);
  assert.deepEqual(ids(ev, "item_done"), ["a"]);
  assert.equal(kinds(ev, "item_done")[0].by, "auto");
  s = ck.state("L1");
  assert.equal(s.cursor, "b"); assert.equal(s.current, "m1", "the manual m1 still waits for the player, and does not block b");
  // y and z both set: b and c tick together, in order (the cascade); d repeats a's expect, x is still ON: it needs a fresh set
  ev = run(ck, { sw: { x: "ON", y: "ON", z: "ON" } }, DWELL + 2 * H);
  assert.deepEqual(ids(ev, "item_done"), ["b", "c", "d"], "d is the cursor and holds: in order it ticks (only out of order needs a fresh set)");
  assert.equal(ck.state("L1").cursor, "e");
  ev = run(ck, { sw: { x: "ON", y: "ON", z: "ON" }, out: { q: true } }, DWELL + 2 * H);
  assert.deepEqual(ids(ev, "item_done"), ["e"]);
  assert.deepEqual(kinds(ev, "list_done"), [], "m1 and m2 are not ticked yet");
  // the manual items: the player's taps (one from the MFD's ENT), then the list is done, once
  ev = [...ck.tick("m1"), ...ck.tick("m2", "mfd")];
  assert.deepEqual(kinds(ev, "item_done").map((e) => [e.item, e.by]), [["m1", "hand"], ["m2", "mfd"]]);
  assert.equal(kinds(ev, "list_done").length, 1);
  assert.equal(ck.state("L1").done, true);
  assert.deepEqual(run(ck, { sw: {} }, 1), [], "a done list makes no more events");
  const c = kinds(ck.close("L1"), "list_closed")[0];
  assert.deepEqual([c.missed, c.unchecked, c.unknown, c.unconfirmed, c.skipped, c.out_of_order], [[], [], [], [], [], []]);
});

test("a brief state passes the dwell when the next item then holds (the mixture at cut-off while the engine cranks)", () => {
  const ck = createChecklist({ structure: SYN, P });
  ck.phase("one");
  // a flicks ON for 0.2 s, then OFF; b is not yet ON: nothing
  let ev = run(ck, { sw: { x: "ON" } }, 0.2);
  ev.push(...run(ck, { sw: { x: "OFF" } }, 2));
  assert.deepEqual(ids(ev, "item_done"), []);
  // y ON and held: a was seen while it was the cursor, so a ticks, then b
  ev = run(ck, { sw: { x: "OFF", y: "ON" } }, DWELL + 2 * H);
  assert.deepEqual(ids(ev, "item_done"), ["a", "b"]);
  // never seen: a brief state that came before the list opened does not count
  const ck2 = createChecklist({ structure: SYN, P });
  ck2.phase("one");
  ev = run(ck2, { sw: { x: "OFF", y: "ON" } }, 3);
  assert.deepEqual(ids(ev, "item_done"), []);
});

test("out of order: an item the player set while an earlier one waits ticks after the longer dwell, flagged; state true since the open does not", () => {
  const ck = createChecklist({ structure: SYN, P });
  ck.phase("one");
  // z OFF at the open (so a later ON is the player's), then ON while a (x) waits; c is not the cursor
  let ev = run(ck, { sw: { z: "OFF" } }, 0.5);
  ev = run(ck, { sw: { z: "ON" } }, ORDER - 3 * H);
  assert.deepEqual(kinds(ev, "out_of_order"), [], "not before the order dwell");
  ev = run(ck, { sw: { z: "ON" } }, 4 * H);
  assert.deepEqual(kinds(ev, "out_of_order").map((e) => [e.item, e.expected]), [["c", "a"]]);
  assert.deepEqual(kinds(ev, "item_done").map((e) => [e.item, e.ooo]), [["c", true]]);
  // e's out is true from the open (never false): it waits for the cursor, it is not out of order
  const ck2 = createChecklist({ structure: SYN, P });
  ck2.phase("one");
  ev = run(ck2, { out: { q: true } }, ORDER + 2);
  assert.deepEqual(ev.filter((e) => e.kind !== "list_open"), []);
  // a repeated expect (d = a) is not judged out of order before a is done, and after a only on a fresh set
  const ck3 = createChecklist({ structure: SYN, P });
  ck3.phase("one");
  run(ck3, { sw: { x: "OFF" } }, 0.5);
  ev = run(ck3, { sw: { x: "ON" } }, ORDER + 1);
  assert.deepEqual(ids(ev, "item_done"), ["a"], "x ON ticks a in order; d, waiting behind b, is the same switch: not out of order");
  ev = run(ck3, { sw: { x: "OFF" } }, 0.5);
  ev.push(...run(ck3, { sw: { x: "ON" } }, ORDER + 2 * H));
  assert.deepEqual(kinds(ev, "out_of_order").map((e) => [e.item, e.expected]), [["d", "b"]], "set again after a: the player's own d");
  // the close: b missed (false), c unchecked (z never set, but true at the close? no: z is unset, so it cannot be told)
  const c = kinds(ck3.close("L1"), "list_closed")[0];
  assert.deepEqual(c.missed, []);
  assert.deepEqual(c.unknown, ["b", "c", "e"], "y, z and q were never in the state: the judge cannot tell, no deduction");
  assert.deepEqual(c.out_of_order, ["d"]);
  assert.deepEqual(c.unconfirmed, ["m1", "m2"]);
});

test("the close: missed (false then), unchecked (true but never reached), unknown, unconfirmed, skipped", () => {
  const ck = createChecklist({ structure: SYN, P });
  ck.phase("one");
  run(ck, { sw: { x: "ON" } }, DWELL + 2 * H);                    // a ticks
  // b is never set (false); c and d hold true behind it, from the open of their judgement; e cannot be told (no q)
  run(ck, { sw: { x: "ON", y: "OFF", z: "ON" } }, 2);
  let ev = ck.skip("m1");
  assert.deepEqual(ids(ev, "item_skipped"), ["m1"]);
  ev = ck.phase("two");
  const c = kinds(ev, "list_closed")[0];
  assert.equal(c.list, "L1");
  assert.deepEqual(c.missed, ["b"]);
  assert.deepEqual(c.unchecked, ["c", "d"], "true at the close: a note, not a miss");
  assert.deepEqual(c.unknown, ["e"]);
  assert.deepEqual(c.unconfirmed, ["m2"]);
  assert.deepEqual(c.skipped, ["m1"]);
  assert.deepEqual(kinds(ev, "list_open").map((e) => e.list), ["L2"]);
  assert.deepEqual(ck.openLists(), ["L2"]);
  assert.equal(ck.closed().length, 1);
  // a skipped auto item is missed even when its state is right
  const ck2 = createChecklist({ structure: SYN, P });
  ck2.phase("one");
  run(ck2, { sw: { x: "ON" } }, 0.2);
  ck2.skip("a");
  assert.equal(ck2.state("L1").cursor, "b");
  const c2 = kinds(ck2.close("L1"), "list_closed")[0];
  assert.ok(c2.missed.includes("a") && c2.skipped.includes("a"));
});

test("a final list (structure.final_lists, the securing): a ticked item whose expect turns false is undone and waits again; the close judges the state then (review A-2)", () => {
  const FIN = { ...JSON.parse(JSON.stringify(SYN)), final_lists: ["L2"] };
  assert.deepEqual(runnerIssues(FIN, P), []);
  assert.ok(runnerIssues({ ...FIN, final_lists: ["nope"] }, P).some((s) => /final_lists: unknown list nope/.test(s)));
  assert.deepEqual(STRUCT.final_lists, ["securing"]);
  for (const [st, undone] of [[FIN, true], [SYN, false]]) {
    const ck = createChecklist({ structure: st, P, variant: "2017-2022" });
    ck.phase("two");
    run(ck, { sw: { x: "ON" } }, 0.2);
    run(ck, { sw: { x: "OFF" } }, DWELL + 2 * H);                 // f set: ticks, the list is done
    assert.ok(ck.state("L2").done);
    const ev = run(ck, { sw: { x: "ON" } }, 0.5);                    // set back: undone in a final list only
    assert.deepEqual(ids(ev, "item_undone"), undone ? ["f"] : []);
    assert.equal(ck.state("L2").items[0].done, !undone);
    assert.equal(ck.state("L2").cursor, undone ? "f" : null);
    const c = kinds(ck.close("L2"), "list_closed")[0];
    assert.deepEqual(c.missed, undone ? ["f"] : []);
  }
  // set again after the undo: ticks again, nothing missed
  const ck = createChecklist({ structure: FIN, P, variant: "2017-2022" });
  ck.phase("two");
  run(ck, { sw: { x: "ON" } }, 0.2);
  run(ck, { sw: { x: "OFF" } }, DWELL + 2 * H);
  run(ck, { sw: { x: "ON" } }, 0.5);
  const ev = run(ck, { sw: { x: "OFF" } }, DWELL + 2 * H);
  assert.deepEqual(ids(ev, "item_done"), ["f"]);
  assert.deepEqual(kinds(ev, "list_done").map((e) => e.list), ["L2"]);
  assert.deepEqual(kinds(ck.close("L2"), "list_closed")[0].missed, []);
});

test("an item already right when its list opened (nobody set it) is preset, not ticked: it lets the cursor on, waits for the pilot's tick, and is a note at the close (review A-4)", () => {
  const ck = createChecklist({ structure: SYN, P });
  ck.phase("one");
  // x and y ON from the open (cold and dark: the switch was never touched); z set by the player
  let ev = run(ck, { sw: { x: "ON", y: "ON", z: "OFF" } }, DWELL + 2 * H);
  assert.deepEqual(ids(ev, "item_preset"), ["a", "b"]);
  assert.deepEqual(ids(ev, "item_done"), [], "nothing is credited for a state nobody set");
  let s = ck.state("L1");
  assert.equal(s.cursor, "c", "the preset items do not hold the cursor");
  assert.deepEqual(s.items.filter((i) => i.preset).map((i) => i.id), ["a", "b"]);
  ev = run(ck, { sw: { x: "ON", y: "ON", z: "ON" }, out: { q: true } }, DWELL + 2 * H);
  assert.deepEqual(ids(ev, "item_done"), ["c", "e"]);
  assert.deepEqual(ids(ev, "item_preset"), ["d"], "d repeats a's expect: x is still the untouched ON");
  ck.tick("m1"); ck.tick("m2");
  assert.equal(ck.state("L1").done, false, "a preset item waits for the pilot");
  // the pilot's tick confirms a preset item; the rest stay notes at the close, never a miss
  assert.deepEqual(kinds(ck.tick("a"), "item_done").map((e) => [e.item, e.by]), [["a", "hand"]]);
  // in a list that is not final a preset item is not judged again (like a done one)
  run(ck, { sw: { x: "OFF", y: "OFF", z: "ON" }, out: { q: true } }, 1);
  const c = kinds(ck.close("L1"), "list_closed")[0];
  assert.deepEqual([c.missed, c.unchecked, c.preset, c.out_of_order], [[], [], ["b", "d"], []]);
  // a final list: a preset item turned wrong waits again, and set by the pilot it ticks
  const fin = createChecklist({ structure: { ...JSON.parse(JSON.stringify(SYN)), final_lists: ["L2"] }, P, variant: "2017-2022" });
  fin.phase("two");
  assert.deepEqual(ids(run(fin, { sw: { x: "OFF" } }, DWELL + 2 * H), "item_preset"), ["f"]);
  run(fin, { sw: { x: "ON" } }, 0.5);
  assert.equal(fin.state("L2").items[0].preset, false);
  assert.equal(fin.state("L2").cursor, "f");
  ev = run(fin, { sw: { x: "OFF" } }, DWELL + 2 * H);
  assert.deepEqual(ids(ev, "item_done"), ["f"]);
  assert.deepEqual(kinds(ev, "list_done").map((e) => e.list), ["L2"]);
});

test("tick: refused for an auto item whose expect is false, and on a closed list; taken when it holds or cannot be told", () => {
  const ck = createChecklist({ structure: SYN, P });
  assert.equal(ck.tick("a")[0].why, "closed");
  ck.phase("one");
  run(ck, { sw: { x: "OFF" } }, 0.2);
  assert.deepEqual(ck.tick("a").map((e) => [e.kind, e.why]), [["tick_refused", "not_yet"]]);
  assert.equal(ck.tick("e")[0].kind, "item_done", "q is not in the state: the player's word is taken");
  run(ck, { sw: { x: "ON" } }, 0.1);
  assert.deepEqual(ck.tick("a").map((e) => [e.item, e.by]), [["a", "hand"]]);
  assert.deepEqual(ck.tick("a"), [], "already done");
  assert.throws(() => ck.tick("nope"), /unknown item/);
  assert.throws(() => ck.open("nope"), /unknown list/);
});

test("phases close their lists; an emergency list opened by name stays open across phases; a list opened again starts afresh", () => {
  const ck = createChecklist({ structure: SYN, P });
  ck.phase("one");
  assert.deepEqual(kinds(ck.open("E1"), "list_open").map((e) => e.list), ["E1"]);
  // w was OFF when E1 opened, then set: done (an item right since its list opened is only preset, review A-4)
  run(ck, { sw: { w: "OFF" } }, H);
  run(ck, { sw: { x: "ON", w: "ON" } }, DWELL + 2 * H);
  let ev = ck.phase("two");
  assert.deepEqual(kinds(ev, "list_closed").map((e) => e.list), ["L1"]);
  assert.deepEqual(ck.openLists(), ["E1", "L2"]);
  assert.equal(ck.state("E1").done, true);
  ev = ck.phase([]);
  assert.deepEqual(ck.openLists(), ["E1"]);
  ck.close("E1");
  ck.phase("one");
  assert.equal(ck.state("L1").items.find((i) => i.id === "a").done, false, "afresh");
  assert.equal(ck.closed().length, 3);
  // a list of the other variant's items only shows the variant's
  const v = createChecklist({ structure: SYN, P, variant: "2017-2022" });
  assert.deepEqual(v.state("L2").items.map((i) => i.id), ["f"]);
  const w = createChecklist({ structure: SYN, P, variant: "2023+" });
  assert.deepEqual(w.state("L2").items.map((i) => i.id), ["f", "g"]);
});

test("serialize / restore mid-list gives the same events as running on; same inputs, same outputs", () => {
  const st = (t) => ({ sw: { x: t > 0.5 ? "ON" : "OFF", y: t > 2.3 ? "ON" : "OFF", z: t > 1.1 ? "ON" : "OFF" }, out: { q: t > 14 } });
  const a = createChecklist({ structure: SYN, P });
  const evA = [...a.phase("one"), ...run(a, st, 1.7)];
  const snap = a.serialize();
  evA.push(...run(a, st, 20));
  const b = createChecklist({ structure: SYN, P });
  b.restore(JSON.parse(JSON.stringify(snap)));
  const evB = run(b, st, 20);
  assert.deepEqual(evB, evA.slice(evA.length - evB.length));
  assert.deepEqual(b.serialize(), a.serialize());
  const c = createChecklist({ structure: SYN, P });
  const evC = [...c.phase("one"), ...run(c, st, 21.7)];
  assert.deepEqual(evC, evA);
  assert.throws(() => b.restore({}), /bad state/);
});

test("the real lists over the real systems: the cold start ticks the before-start, start and after-start items", () => {
  const f = createColdFlight({ P, values: D.values, data: D.data, seed: 1 });
  const ck = createChecklist({ structure: STRUCT, P, controls: D.data.controls, variant: "2017-2022" });
  const ev = [...ck.phase(["before_start", "start"])];
  // the after-start list opens as the engine fires (as the mission's after_start phase does), the start one stays to its end
  let running = false, after = false;
  for (let i = 0; i < 120 * 60 && f.phase !== "taxi_out"; i++) {
    f.step();
    if (!running && f.sys.out.eng.running) { ev.push(...ck.phase(["start", "after_start"])); running = true; }
    if (!after && f.phase === "chocks") { ev.push(...ck.phase(["after_start", "taxi"])); after = true; }
    if (f.n % 4 === 0) ev.push(...ck.update({ sw: f.sys.sw, out: f.sys.out }, 4 / 120));
  }
  assert.equal(f.phase, "taxi_out");
  const closed = Object.fromEntries(kinds(ev, "list_closed").map((e) => [e.list, e]));
  assert.deepEqual(Object.keys(closed), ["before_start", "start"]);
  for (const c of Object.values(closed)) {
    assert.deepEqual([c.missed, c.unchecked, c.unknown, c.out_of_order], [[], [], [], []], c.list);
  }
  // cold and dark: the items already right when the lists opened (nobody set them) are preset, not ticked (review A-4)
  assert.deepEqual(closed.before_start.preset, ["bs_brakes", "bs_cb", "bs_elec", "bs_avn", "bs_selector", "bs_shutoff"]);
  assert.deepEqual(closed.start.preset, ["st_mix_cut"]);
  assert.deepEqual(kinds(ev, "item_preset").map((e) => e.item), [...closed.before_start.preset, ...closed.start.preset]);
  // the start's order as the script flies it: the mixture at cut-off for only 0.3 s of cranking still counts (ق151)
  const order = kinds(ev, "item_done").filter((e) => e.list === "start").map((e) => e.item);
  assert.deepEqual(order, ["st_beacon", "st_master", "st_pump", "st_mix_cut2", "st_pump_off", "st_ignition", "st_mix_rich", "st_oil"]);
  // the manual items wait for the player and never count against them
  assert.deepEqual(closed.start.unconfirmed, ["st_throttle", "st_prime", "st_prop"]);
  assert.ok(closed.before_start.unconfirmed.length > 0);
  // after the start: the avionics, the nav lights and the flaps are seen; the altimeters are a look (manual)
  for (let i = 0; i < 120 * 3; i++) { f.step(); if (f.n % 4 === 0) ev.push(...ck.update({ sw: f.sys.sw, out: f.sys.out }, 4 / 120)); }
  const as = ck.state("after_start");
  assert.deepEqual(as.items.filter((i) => !i.done).map((i) => i.id), ["as_flaps", "as_altimeters"]);
  assert.deepEqual(as.items.filter((i) => i.preset).map((i) => i.id), ["as_flaps"], "the flaps were up since the cold start");
  ck.tick("as_altimeters");
  assert.equal(ck.state("after_start").done, false, "a preset item waits for the pilot's confirmation");
  assert.deepEqual(kinds(ck.tick("as_flaps"), "list_done").map((e) => e.list), ["after_start"]);
  assert.equal(ck.state("after_start").done, true);
  // the 2017-2022 run-up has the vacuum item, the 2023+ one does not
  assert.ok(ck.state("runup").items.some((i) => i.id === "ru_vacuum"));
  const n = createChecklist({ structure: STRUCT, P, controls: D.data.controls, variant: "2023+" });
  assert.ok(!n.state("runup").items.some((i) => i.id === "ru_vacuum"));
});
