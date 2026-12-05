// node tests/fly_phys_test.js [--update] — the flight simulator's physics, headless (no browser): tests/lib/fly_phys.cjs loads the real
// physics files of src/js (manifest order) in a node vm with three r128 and flies scripted scenarios at the app's 60 Hz step.
//  1. determinism: two fresh vms fly the same 12 runs and give the same bits
//  2. the airliners are unchanged: A380, 737 and 747 × takeoff, approach, cruise and engine-out, 60 s each, one row of state every 1 s
//     (position, velocity, attitude quaternion, mass, fuel and tanks, flaps, gear, spoilers, lever, brakes, N1 / engine / fuel flow per
//     engine, autopilot modes and targets, alpha, flight path, load factor, height, sideslip, warnings, the engine failure), compared
//     EXACTLY with tests/fly_phys_snapshots.json: every double is written with full precision (JSON's shortest round-trip form; -0, NaN
//     and ±Infinity as strings), so equal text = equal bits, an epsilon of 0. A Cessna change gated by flags the airliner entries do not set
//     keeps this green; a change that moves an airliner by one bit fails it, naming the run, the second and the field.
// --update rewrites the snapshots from today's code: only for an intended airliner change, said so in the commit message.
'use strict';
const fs = require("fs"), path = require("path");
const H = require("./lib/fly_phys.cjs");
const SNAP = path.join(H.ROOT, "tests/fly_phys_snapshots.json"), FORMAT = "birjis-fly-phys/1";
const AIRLINERS = ["a380", "b737", "b747"], SCENARIOS = ["takeoff", "approach", "cruise", "engineout"], SEC = 60, EVERY = 1;
let fails = 0, n = 0; const ok = (c, what) => { n++; if (!c) { fails++; console.log("FAIL", what); } else console.log("ok  ", what); };

// the 12 airliner runs in a fresh vm: {"a380/takeoff": [row text, …], …}
function flyAll() { const P = H.load(), out = {}; for (const k of AIRLINERS) for (const sc of SCENARIOS) out[`${k}/${sc}`] = H.encode(H.run(P, k, sc, { sec: SEC, every: EVERY }).rows); return out; }
// the first field that differs between two row texts, by its FIELDS name
function firstDiff(a, b) { const A = JSON.parse(a), B = JSON.parse(b);
  for (let i = 0; i < Math.max(A.length, B.length); i++) if (JSON.stringify(A[i]) !== JSON.stringify(B[i])) return `${H.FIELDS[i] || "#" + i}: ${JSON.stringify(A[i])} ≠ ${JSON.stringify(B[i])}`; return "same"; }
function compare(got, want) { const bad = [];
  for (const id of new Set([...Object.keys(want), ...Object.keys(got)])) { const g = got[id], w = want[id];
    if (!g || !w) { bad.push(`${id}: ${g ? "not in the snapshots" : "not flown"}`); continue; }
    if (g.length !== w.length) { bad.push(`${id}: ${g.length} rows, snapshot ${w.length}`); continue; }
    const r = g.findIndex((x, i) => x !== w[i]); if (r >= 0) bad.push(`${id} at ${r * EVERY} s: ${firstDiff(g[r], w[r])}`); }
  return bad; }
// one row per line, so a diff of the file shows the seconds that moved
const write = (runs) => fs.writeFileSync(SNAP, `{"format":${JSON.stringify(FORMAT)},"hz":60,"sec":${SEC},"every":${EVERY},"pilots":"tests/lib/fly_phys.cjs PILOTS","fields":${JSON.stringify(H.FIELDS)},"runs":{\n`
  + Object.entries(runs).map(([id, rows]) => `${JSON.stringify(id)}:[\n${rows.join(",\n")}\n]`).join(",\n") + "\n}}\n");

const t0 = Date.now(), A = flyAll(), B = flyAll();
ok(H.physFiles().length >= 1 && H.physFiles()[0] === "src/js/161-p8p.js", `the physics files, in manifest order: ${H.physFiles().join(", ")}`);
{ const d = compare(A, B); ok(!d.length, `deterministic: two fresh vms fly the same ${Object.keys(A).length} runs bit for bit ${d.slice(0, 3).join(" | ")}`); }
if (process.argv.includes("--update")) { write(A); console.log(`wrote ${path.relative(H.ROOT, SNAP)} (${Math.round(fs.statSync(SNAP).size / 1024)} KB)`); }
const S = fs.existsSync(SNAP) ? JSON.parse(fs.readFileSync(SNAP, "utf8")) : null;
ok(S && S.format === FORMAT && S.hz === 60 && S.sec === SEC && S.every === EVERY && JSON.stringify(S.fields) === JSON.stringify(H.FIELDS), `${path.relative(H.ROOT, SNAP)}: format ${FORMAT}, 60 Hz, ${SEC} s, a row every ${EVERY} s, the harness's fields`);
if (S) { const want = Object.fromEntries(Object.entries(S.runs).map(([id, rows]) => [id, rows.map(H.encodeRow)]));
  ok(Object.keys(want).length === 12 && Object.values(want).every((r) => r.length === SEC / EVERY + 1), `the snapshots hold the 12 airliner runs (${AIRLINERS.join("/")} × ${SCENARIOS.join("/")}), ${SEC / EVERY + 1} rows each`);
  const d = compare(A, want); ok(!d.length, `the airliners fly bit-identically to the snapshots (12 runs × ${SEC / EVERY + 1} rows) ${d.slice(0, 4).join(" | ")}`); }
// the runs are real flights, so the snapshots cover the code paths that matter: each takeoff leaves the ground, each engine-out
// scenario loses its engine, each approach captures the localizer and the glide slope, each cruise turns and climbs on autopilot
{ const P = H.load(), sane = [];
  for (const k of AIRLINERS) { const to = H.run(P, k, "takeoff"), eo = H.run(P, k, "engineout"), ap = H.run(P, k, "approach"), cr = H.run(P, k, "cruise"), I = (r) => P.fphInfo(r.s);
    if (to.s.ground || I(to).agl < 20 || to.s.ev.crash) sane.push(`${k} takeoff: airborne ${!to.s.ground}, ${Math.round(I(to).agl)} ft`);
    if (!eo.s.failDone || eo.s.eng.filter((e) => !e).length !== 1 || eo.s.ground || eo.s.ev.crash) sane.push(`${k} engine-out: failed ${eo.s.failDone}, airborne ${!eo.s.ground}`);
    if (ap.s.ap.lat !== "LOC" || ap.s.ap.vert !== "GS" || ap.s.ap.athr !== true || I(ap).alt > 1900 || ap.s.ev.crash) sane.push(`${k} approach: ${ap.s.ap.lat}/${ap.s.ap.vert}, ${Math.round(I(ap).alt)} ft`);
    if (Math.abs(P.fphAng(I(cr).hdg - 120)) > 6 || I(cr).alt < 35500 || cr.s.ap.alt !== 36000) sane.push(`${k} cruise: heading ${Math.round(I(cr).hdg)}, ${Math.round(I(cr).alt)} ft`); }
  ok(!sane.length, `the runs are real flights: takeoffs airborne, one engine failed in each engine-out, approaches on LOC/GS with auto-thrust, cruises turned and climbing ${sane.join(" | ")}`); }

console.log(fails ? `FLY PHYS FAILED: ${fails} of ${n}` : `FLY PHYS OK: ${n} checks (${((Date.now() - t0) / 1000).toFixed(1)} s)`); process.exit(fails ? 1 : 0);
