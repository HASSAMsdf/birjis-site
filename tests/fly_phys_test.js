// node tests/fly_phys_test.js [--update] — the flight simulator's physics, headless (no browser): tests/lib/fly_phys.cjs loads the real
// physics files of src/js (manifest order) in a node vm with three r128 and flies scripted scenarios at the app's 60 Hz step.
//  1. determinism: two fresh vms fly the same 12 runs and give the same bits
//  2. the airliners are unchanged: A380, 737 and 747 × takeoff, approach, cruise and engine-out, 60 s each, one row of state every 1 s
//     (position, velocity, attitude quaternion, mass, fuel and tanks, flaps, gear, spoilers, lever, brakes, N1 / engine / fuel flow per
//     engine, autopilot modes and targets, alpha, flight path, load factor, height, sideslip, warnings, the engine failure), compared
//     EXACTLY with tests/fly_phys_snapshots.json: every double is written with full precision (JSON's shortest round-trip form; -0, NaN
//     and ±Infinity as strings), so equal text = equal bits, an epsilon of 0. A Cessna change gated by flags the airliner entries do not set
//     keeps this green; a change that moves an airliner by one bit fails it, naming the run, the second and the field.
//  2b. the airliners' coverage runs (tests/lib/fly_phys.cjs COVER_RUNS: 18 runs, 6 per airliner, 3 to 5 minutes each), compared EXACTLY
//     with tests/fly_phys_cover.json (every tick by its sha1, a row every 10 s): the paths the 60 s snapshots never reach, i.e. the landing
//     rollout with reverse thrust, brakes and spoilers, a dive past Mmo / Vmo, the alpha floor and the unprotected stall, a flameout on an
//     empty tank, the gate and a taxi (a stub gate pose), an offset approach in a crosswind; and each run reaches the paths it is for.
//  3. the Cessna 172 data (src/js/161b-x_fly_c172.gen.js, tools/legacy/c172_gen.mjs --target flight), once it is in the manifest: every
//     aircraft-keyed object of the flight code is a table with a c172 entry or a site a later phase-D commit handles (a new one fails);
//     the airliner entries are the same with and without it; FPH_AC.c172 is complete; no 737 fallback (fuel, ceiling); every number of
//     the c172 entries is a v of FPH_PROV.c172 and every v is in its table; the values the HUD, coach or spec rows may DISPLAY trace to
//     verified facts only (B1); kinds and inputs are well formed; shared values equal the airliner values they name; the solved CLmax
//     gives the stall table's KCAS in fphSpeeds; the D7 display gates exist (186m) and flyStart no longer refuses the c172 (186j).
//  4. the propeller branch and the flags (D4), set by FPH_AC.c172 only: static full-throttle RPM inside the verified engine.static_rpm band
//     (a consistency check of the engine law),
//     fuel flow = bsfc × shaft power from both wing tanks, no reverse, fixed gear, no auto-thrust, no alpha floor, a stopped engine windmills.
//  5. the Cessna 172 scenarios (D5), flown by its own pilots (tests/lib/fly_phys.cjs KEY_PILOTS) and stored bit-exactly in
//     tests/fly_phys_c172.json: the takeoff starts on the runway (the gate is sanitised to it: no pushback, no taxi, no cargo) and lifts off
//     inside the runway and climbs; the engine-out stops engine 0 in the air at its height; the approach starts on the localizer and the
//     glide path, couples, and never has auto-thrust; the cruise turns and climbs; the speeds come from the verified V-speeds through the
//     indication table; with the protection on the limit load factors bound the command and set the over-g warning; with it off
//     (F9, FPH_AC.c172.freePull) a full pull reaches the stall line (V/Vs)², so the limit load is passed, and over-g warns, above the
//     verified manoeuvring speed (at speed.vno) and not at 1.5·Vs or at speed.va_2550.
//  6. calibration (D11), flown in a fresh vm: the 1 g stall (level deceleration at idle, protection off) per detent in KIAS (fphKias)
//     within ±3 kt of the verified arc lows (green: flaps up, white: full flaps); full-throttle static RPM inside the verified band (a
//     consistency check: prop.rpmS is the band's middle by construction); the
//     best glide (engine stopped, a 2 kt sweep) at the verified speed.best_glide and its glide ratio ±10 % of glide.nm_per_1000ft; Vy
//     climb ±10 % of perf.roc_sl; cruise ±10 % of the 8000 ft row's KTAS; the ground roll ±15 % of perf.to_ground_roll flown with the IM
//     short-field technique (flaps 10°, full throttle before brake release, a full pull at the airspeed found by bisection that lifts off at
//     speed.short_liftoff_2550). These targets are enforced whatever the fact's status: a needs_review fact read on its source is a
//     calibration target (B1), never a displayed number.
// --update rewrites the airliner snapshots from today's code: only for an intended airliner change, said so in the commit message.
// --update-c172 rewrites the c172 snapshots: for an intended c172 physics or scenario change, said so in the commit message.
// --update-cover rewrites the airliner coverage runs from today's code: only for an intended airliner change, as --update.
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
const write = (runs, file = SNAP, pilots = "PILOTS") => fs.writeFileSync(file, `{"format":${JSON.stringify(FORMAT)},"hz":60,"sec":${SEC},"every":${EVERY},"pilots":"tests/lib/fly_phys.cjs ${pilots}","fields":${JSON.stringify(H.FIELDS)},"runs":{\n`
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

// ---- 2b. the coverage runs: the airliner paths the 60 s snapshots do not reach, longer, every tick hashed. tests/fly_phys_cover.json was
// written from 023e549's 161-p8p.js (before phase D) and is the same bits with today's files
{ const COVER = path.join(H.ROOT, "tests/fly_phys_cover.json"), CF = "birjis-fly-cover/1", P = H.load(), got = {}; H.evalIn(P, H.GATE_STUB);
  for (const r of H.COVER_RUNS) got[H.coverName(r)] = H.cover(P, r);
  if (process.argv.includes("--update-cover")) { fs.writeFileSync(COVER, `{"format":${JSON.stringify(CF)},"hz":60,"every":10,"pilots":"tests/lib/fly_phys.cjs COVER_PILOTS, COVER_RUNS (gate: GATE_STUB)","fields":${JSON.stringify(H.FIELDS)},"runs":{\n`
      + H.COVER_RUNS.map((r) => { const id = H.coverName(r), c = got[id]; return `${JSON.stringify(id)}:{"sec":${r[2]},"digest":${JSON.stringify(c.digest)},"rows":[\n${c.rows.join(",\n")}\n]}`; }).join(",\n") + "\n}}\n");
    console.log(`wrote ${path.relative(H.ROOT, COVER)} (${Math.round(fs.statSync(COVER).size / 1024)} KB)`); }
  const CV = fs.existsSync(COVER) ? JSON.parse(fs.readFileSync(COVER, "utf8")) : null;
  ok(CV && CV.format === CF && CV.hz === 60 && CV.every === 10 && JSON.stringify(CV.fields) === JSON.stringify(H.FIELDS) && Object.keys(CV.runs).length === H.COVER_RUNS.length && H.COVER_RUNS.length === 18,
    `${path.relative(H.ROOT, COVER)}: format ${CF}, the ${H.COVER_RUNS.length} coverage runs, a row every 10 s and a digest of every tick`);
  if (CV) { const bad = [];
    for (const r of H.COVER_RUNS) { const id = H.coverName(r), c = got[id], w = CV.runs[id]; if (!w || w.sec !== r[2]) { bad.push(`${id}: not in the file (or another length)`); continue; }
      const wr = w.rows.map(H.encodeRow), k = c.rows.findIndex((x, i) => x !== wr[i]);
      if (c.rows.length !== wr.length) bad.push(`${id}: ${c.rows.length} rows, the file ${wr.length}`); else if (k >= 0) bad.push(`${id} at ${k * 10} s: ${firstDiff(c.rows[k], wr[k])}`);
      else if (c.digest !== w.digest) bad.push(`${id}: a tick between the 10 s rows differs (sha1 ${c.digest.slice(0, 12)} ≠ ${w.digest.slice(0, 12)})`); }
    ok(!bad.length, `the airliners' coverage runs are bit-identical to the file, every tick: ${H.COVER_RUNS.length} runs, ${H.COVER_RUNS.reduce((a, r) => a + r[2] * 60, 0)} ticks ${bad.slice(0, 4).join(" | ")}`); }
  const need = { rollout: ["touch", "reverse", "spoilers", "brakes"], dive: ["mach", "overspeed"], slow: ["floor", "stall"], lowfuel: ["flameout"], gate: ["taxi"] };
  const miss = H.COVER_RUNS.flatMap((r) => need[r[3]].filter((f) => !(got[H.coverName(r)].hit[f] > 0)).map((f) => `${H.coverName(r)}: no ${f}`));
  ok(!miss.length, `each coverage run reaches its paths: the rollouts touch down and use reverse thrust, spoilers and brakes; the dives pass Mmo and set the overspeed warning; the slow flights hold the alpha floor, then stall unprotected; 40 kg of fuel flames out; the gate taxis ${miss.join(" | ")}`); }

// ---- 3. the Cessna 172 data (tools/legacy/c172_gen.mjs --target flight → src/js/161b-x_fly_c172.gen.js), once it is in the manifest.
// It only ADDS entries (the c172 flies through its own gated branches, D6/D7): the airliner snapshots above already run with it loaded.
const C7F = "js/161b-x_fly_c172.gen.js";
if (H.manifest().includes(C7F)) {
  const TABLES = ["FPH_AC", "FPH_FUEL", "FPH_M0", "FPH_CEIL", "FD_FAMILY", "FE_PAR"], AIR = ["a380", "b737", "b747"];
  // every `{a380:` object of the flight code (Bobby 103, ATC 111, decks/gate/trips 115-140, simulator 161-169, the Cessna's flight
  // scene and fly-tab gates 186m, its panel 186n, its seat view 186o): a table that gets a c172
  // entry here, or a site a later commit of phase D handles. A new aircraft-keyed table makes this fail until it is listed.
  const SITES = { "115:FD_FAMILY": "table", "123:FE_FAM": "partial: a380 only, the family fallback after FD_FAMILY (which has c172)", "123:FE_PAR": "table",
    "124:P": "inline: fuel-truck spot of the gate refuelling (gate hidden for the c172 in phase 1, D7)", "126:hwF": "inline: jet bridge (gate, D7)", "126:hw": "inline: jet bridge / tug (gate, D7)",
    "161:FPH_AC": "table", "161:FPH_FUEL": "table", "161:FPH_M0": "table", "161:FPH_CEIL": "table", "165:n": "inline: setup summary names (fly tab): the c172 has its entry (D7)" };
  const FLIGHT_SRC = H.manifest().filter((f) => /^js\/(103|111|11[5-9]|12\d|13\d|140|16[1-9]|186[m-o])[a-z]?-/.test(f)), found = {};
  for (const f of FLIGHT_SRC) { const src = fs.readFileSync(path.join(H.ROOT, "src", f), "utf8"), num = f.slice(3, 6);
    for (const m of src.matchAll(/([A-Za-z_$][\w$]*)?\s*=?\s*\{\s*a380\s*:/g)) found[`${num}:${m[1] || "?"}`] = true; }
  const unknown = Object.keys(found).filter((k) => !SITES[k]), gone = Object.keys(SITES).filter((k) => !found[k]);
  ok(!unknown.length && !gone.length, `every aircraft-keyed object of the flight code is a c172 table or a listed later site (${Object.keys(SITES).length}) ${[...unknown.map((k) => "new " + k), ...gone.map((k) => "gone " + k)].join(", ")}`);
  ok(JSON.stringify(Object.entries(SITES).filter(([, v]) => v === "table").map(([k]) => k.split(":")[1]).sort()) === JSON.stringify(TABLES.slice().sort()), `the tables are the generator's FLIGHT_TABLES (${TABLES.join(", ")})`);
  // and every comparison of the aircraft name in the same files (key === "a380" ternaries pick an airliner value without a table):
  // file:expression → count, each with what the c172 gets there. A new one, or another count, fails until it is classified here
  const NAME_SITES = { '125:fl.key==="a380"': [1, "the A380's wider window frame and rain on its glass: the c172 never reaches the frame drawing (186o: its own frame and side wall, fgCockpitFrame / fgCockpitSide wrapped for c7Fly(), D10), its rain is the other airliners'"],
    '126:key==="b737"': [2, "tug size and nose-wheel radius at the gate: the c172 would get the large tug (gate, D7: the c172 gate starts on the runway)"],
    '126:key!=="b737"': [1, "jet-bridge cargo door 'big' flag (gate, D7)"], '134:ffS.key==="b747"': [1, "the 747's autopilot chime: none for the c172 (sound family, D8/D9)"],
    '161:key==="a380"': [6, "the airliners' scenario starts (gate, approach, cruise, takeoff masses and speeds): fphScenario's airliner branch, never the c172's (A.scn → fphScenarioOwn)"],
    '161:key==="b747"': [6, "as above"], '168:FLY.key==="a380"': [1, "wing camera height over the body (168 flyCamera \"wing\"): the airliners' 2.4 m base plus this; the c172 never reaches it (the B.c7 branch puts the camera at its own eye height FPH_AC.c172.eye, under the high wing, D6)"],
    '168:FLY.key==="b747"': [1, "as above"],
    '186:k==="c172"': [1, "c7Key, the one aircraft-name test of the Cessna's fly-tab and flight gates (186m): every c172 branch there asks c7Key(FLY.key), c7Key(FLY.opts.ac) or c7Key(s.key)"] };
  { const got = {}; for (const f of FLIGHT_SRC.filter((f) => !f.endsWith(".gen.js"))) { const src = fs.readFileSync(path.join(H.ROOT, "src", f), "utf8"), num = f.slice(3, 6);
      for (const m of src.matchAll(/([\w$.]*\bkey|\bk|\bac)\s*[!=]==?\s*"(a380|b737|b747|c172)"|"(a380|b737|b747|c172)"\s*[!=]==?\s*([\w$.]*key)\b/g)) { const t = `${num}:${m[0].replace(/\s+/g, "")}`; got[t] = (got[t] || 0) + 1; } }
    const diff = [...new Set([...Object.keys(got), ...Object.keys(NAME_SITES)])].filter((t) => (got[t] || 0) !== (NAME_SITES[t] ? NAME_SITES[t][0] : 0)).map((t) => `${t} ×${got[t] || 0} (listed ×${NAME_SITES[t] ? NAME_SITES[t][0] : 0})`);
    ok(!diff.length, `every aircraft-name comparison of the flight code is a listed site (${Object.keys(NAME_SITES).length} kinds, ${Object.values(NAME_SITES).reduce((a, v) => a + v[0], 0)} places) ${diff.join(", ")}`); }
  // D7 display checklist: the sites that draw or speak numbers in a flight, and where the c172 is gated (186m, c7Key; verified facts
  // only, in KIAS, through c7Fact/factText where a fact states the number). 103:73 the coach's "hold above sp.v2" (KCAS) → 186m
  // bobFlightAdvice wrapper (the speed.vy_sl / speed.approach_flaps30 facts); 103:24 "engfail" (an engine side, "continue the takeoff")
  // and 103:65 "roll" (spoilers and reverse) → 186m bobFlightCands wrapper (the c172's own lines; gup/fdl/fdr/tail/gearw/gdn dropped),
  // and 168 flyInputs' failure message (flyEngFailMsg) → 186m flyEngFailMsg wrapper; 103 briefings and the overrun comment → 186m bobFlightBrief /
  // bobFlightScore wrappers; 163:63 the R / REF bugs and the compact HUD → 186m flyHud wrapper (c7FlyHud: KIAS tape with the arc facts,
  // no R / REF bug, RPM, gallons); 118:21 / 119:20 the PFD tapes, 124:25/45/66-67 the fuel page and plan, 116:10 boe → the airliner deck
  // never draws in a c172 flight: FD_FAMILY.c172 = "ga" and 186n hands that family's fdDraw / fdLay to the Cessna's own panel (D9: KIAS
  // tape with the verified arc facts, RPM, gallons; boe false), c7FlyHud calls fdDraw in the cockpit view, and 186m puts FD.ok back after
  // the flight (a Cessna panel that switched itself off on an error leaves the airliners' deck as it was). The static RPM and the
  // coach's full-flaps line are tested above; the gates' presence below.

  // the table files in manifest order (115, 123, 161, 161b), with and without the generated file
  const TF = /^js\/(115-x_fly_deck|123-x_fly_deck~fe|161-p8p|161b-x_fly_c172\.gen)\.js$/, stubs = { localStorage: { getItem: () => null, setItem() {} } };
  const files = H.manifest().filter((f) => TF.test(f)).map((f) => "src/" + f), P = H.load({ files, stubs }), P0 = H.load({ files: files.filter((f) => !f.endsWith(C7F)), stubs });
  const air = (Q, t) => JSON.stringify(AIR.map((k) => Q[t][k]));
  ok(TABLES.every((t) => P[t] && [...AIR, "c172"].every((k) => P[t][k] !== undefined)), `every aircraft-keyed flight table has a c172 entry next to a380/b737/b747: ${TABLES.map((t) => `${t}:${Object.keys(P[t] || {}).join("/")}`).join(" ")}`);
  ok(TABLES.every((t) => air(P, t) === air(P0, t)), "the airliner entries of those tables are the same with and without the generated file (it only adds c172)");
  const AC = P.FPH_AC.c172, B = P.FPH_AC.b737, nF = AC.flaps.length, OMIT = ["ceil", "Mmo"];   // ceil: FPH_CEIL.c172; Mmo unset: no Mach terms
  const miss = Object.keys(B).filter((k) => !OMIT.includes(k) && AC[k] === undefined), lens = ["CL0", "CLmax", "dCDf", "vfe"].filter((k) => AC[k].length !== nF);
  ok(!miss.length && !lens.length && AC.ey.length === AC.n && AC.Mmo === undefined && nF === 4, `FPH_AC.c172 has every field of the airliner entries but ${OMIT.join(", ")}; per-detent arrays have ${nF} entries, ey has n ${[...miss, ...lens].join(", ")}`);
  ok(P.fphFuelCfg("c172") === P.FPH_FUEL.c172 && P.fphCeilFt({ A: AC, key: "c172" }) === P.FPH_CEIL.c172 && P.FPH_CEIL.c172 === P.fphCeilFt({ A: {}, key: "-" }),
    `no 737 fallback: fphFuelCfg and fphCeilFt read the c172's own entries; the ceiling is the shared one an aircraft without its own gets (${P.FPH_CEIL.c172} ft, B1: none of its own until perf.service_ceiling is verified)`);

  // FPH_PROV: every number of the entries is a v of it, and every v is in its table
  const PR = P.FPH_PROV.c172, get = (p) => { const [t, ...rest] = p.split("."); return rest.reduce((o, k) => (o == null ? undefined : o[k]), P[t]); };
  const notIn = Object.keys(PR).filter((p) => !p.startsWith("@") && JSON.stringify(get(p)) !== JSON.stringify(PR[p].v));
  const leaves = [], walk = (v, p) => { if (Array.isArray(v) || (v && typeof v === "object")) return Object.entries(v).forEach(([k, x]) => walk(x, `${p}.${k}`)); leaves.push([p, v]); };
  for (const t of TABLES) walk(P[t].c172, `${t}.c172`);
  const covered = (p) => { for (let q = p; q.includes("."); q = q.slice(0, q.lastIndexOf("."))) if (PR[q]) return true; return false; };
  const stray = leaves.filter(([p, v]) => typeof v === "number" && !covered(p)).map(([p]) => p);
  ok(!notIn.length && !stray.length, `every c172 table value equals its FPH_PROV.c172 v (${Object.keys(PR).length} entries) and every number in the entries has one ${[...notIn, ...stray].slice(0, 5).join(", ")}`);

  // B1 display rule, checked again here from the facts files: a value the HUD / coach / spec rows may show is a formula of VERIFIED facts
  // (at any depth); the displayable paths are exactly the show:true ones
  const facts = new Map(); const addF = (list) => { for (const f of list) if (!facts.has(f.key)) facts.set(f.key, f); };
  addF(JSON.parse(fs.readFileSync(path.join(H.ROOT, "content/facts/c172s.json"), "utf8")));
  for (const f of fs.readdirSync(path.join(H.ROOT, "content/facts.d")).filter((x) => x.endsWith(".json")).sort()) addF(JSON.parse(fs.readFileSync(path.join(H.ROOT, "content/facts.d", f), "utf8")));
  const basis = (k, seen = new Set()) => { if (seen.has(k)) return []; seen.add(k); const e = PR[k]; if (!e) return [`prov:${k} (missing)`];
    return [...(e.kind === "formula" ? [] : [`${k} (${e.kind})`]), ...e.in.flatMap((i) => i.startsWith("prov:") ? basis(i.slice(5), seen) : i.startsWith("unit:") ? [] : i.startsWith("fact:") && facts.get(i.slice(5)) && facts.get(i.slice(5)).status === "verified" ? [] : [i])]; };
  // (the mass in kg, a conversion, and the approach reference, a midpoint of a range, are internal: no fact states those numbers)
  const DISPLAY = /^FPH_AC\.c172\.(flaps|vfe|Vmo|spd\.(?!vref$).+|lim\..+|gal\..+|eng\..+|scn\.engineout\.ias)$/;
  const numsOf = (x) => (typeof x === "number" ? [x] : Array.isArray(x) ? x.flatMap(numsOf) : x && typeof x === "object" ? Object.values(x).flatMap(numsOf) : []);
  const stated = (k) => { const out = new Set(), go = (q, seen) => { if (seen.has(q)) return; seen.add(q); for (const i of PR[q].in) if (i.startsWith("prov:")) go(i.slice(5), seen); else if (i.startsWith("fact:")) { const v = facts.get(i.slice(5)).value; (typeof v === "number" ? [v] : (String(v).match(/-?\d+(?:\.\d+)?/g) || []).map(Number)).forEach((x) => out.add(x)); } }; go(k, new Set()); return out; };
  const badShow = Object.keys(PR).filter((k) => PR[k].show).map((k) => [k, [...basis(k), ...numsOf(PR[k].v).filter((x) => !stated(k).has(x)).map((x) => `${x} is not a number its facts state`)]]).filter(([, b]) => b.length).map(([k, b]) => `${k} ← ${b.slice(0, 2).join(", ")}`);
  const unmarked = Object.keys(PR).filter((k) => DISPLAY.test(k) !== !!PR[k].show);
  ok(!badShow.length && !unmarked.length && Object.keys(PR).filter((k) => PR[k].show).length >= 39, `every value the HUD / coach / spec rows may display for the c172 (${Object.keys(PR).filter((k) => PR[k].show).length}) traces to verified facts only and holds only numbers those facts state as they are; no needs_review, shared, model, solved, converted or midpoint value is marked to show ${[...badShow, ...unmarked.map((k) => "mark " + k)].slice(0, 4).join(" | ")}`);
  // B1's kinds: formula = verified facts, units, code constants and other formulas only; sourced = rests (at any depth) on a needs_review
  // fact; solve says what it reproduces
  const review = (k, seen = new Set()) => { if (seen.has(k)) return false; seen.add(k); return PR[k].in.some((i) => (i.startsWith("fact:") && facts.get(i.slice(5)).status === "needs_review") || (i.startsWith("prov:") && PR[i.slice(5)] && review(i.slice(5), seen))); };
  const KINDS = ["formula", "solve", "sourced", "shared"], badKind = Object.keys(PR).filter((k) => !KINDS.includes(PR[k].kind) || !Array.isArray(PR[k].in) || !PR[k].f || (PR[k].kind === "solve" && !PR[k].to)
    || PR[k].in.some((i) => !/^(fact|prov|shared|code|model|unit):/.test(i) || (i.startsWith("fact:") && !facts.has(i.slice(5))) || (i.startsWith("prov:") && !PR[i.slice(5)])) || (PR[k].kind === "sourced" && !review(k))
    || (PR[k].kind === "formula" && PR[k].in.some((i) => !(i.startsWith("unit:") || i.startsWith("code:") || (i.startsWith("fact:") && facts.get(i.slice(5)).status === "verified") || (i.startsWith("prov:") && PR[i.slice(5)].kind === "formula")))));
  ok(!badKind.length, `FPH_PROV.c172: each entry is formula / solve / sourced / shared with its inputs (existing facts, entries, airliner values, code, model, units) and formula text; a formula rests on verified facts, units and other formulas only; sourced rests on a needs_review fact at some depth; solve says what it reproduces ${badKind.slice(0, 4).join(", ")}`);
  // shared values are the airliner values they name, read now: the value itself, or that table's entries at its detents of the c172's flap
  // angles (none interpolated), or (the ceiling) the value the shared code gives
  const shOk = (e) => { const sh = e.in.filter((i) => i.startsWith("shared:")).map((i) => i.slice(7));
    if (sh.length === 1 && e.in.length === 1) return JSON.stringify(get(sh[0])) === JSON.stringify(e.v);
    if (sh.length === 2 && e.in.length === 3 && e.in[2] === "prov:FPH_AC.c172.flaps") { const t = get(sh[0]), lab = get(sh[1]).map(Number); return AC.flaps.map(Number).every((a, i) => lab.indexOf(a) >= 0 && e.v[i] === t[lab.indexOf(a)]) && e.v.length === nF; }
    return e.in.length === 1 && e.in[0].startsWith("code:"); };
  const shBad = Object.keys(PR).filter((k) => PR[k].kind === "shared" && !shOk(PR[k]));
  ok(!shBad.length && Object.keys(PR).some((k) => PR[k].in[0] === "shared:FE_PAR.b737") && P.FPH_CEIL.c172 === P.fphCeilFt({ A: {}, key: "-" }), `every shared c172 value is the airliner value it names (FPH_AC.b737.fin, …, FE_PAR.b737; dCDf = the 747's at its detents of the same flap angles; the ceiling the shared code gives) ${shBad.join(", ")}`);

  // the solved stall: fphSpeeds gives the IM stall table's KCAS at the maximum weight per detent (flaps up, 10°, 30°)
  { const s = P.fphNew("c172", {}), want = ["0", "10", null, "30"].map((a) => (a === null ? null : facts.get(`speed.vs_kcas_flaps${a}`).value)), got = [0, 1, 2, 3].map((i) => P.fphSpeeds(s, i).vs1g);
    ok(Math.abs(s.mass - AC.mass) < 1e-9 && s.fuel === Math.min(P.FPH_FUEL.c172.std, 0.25 * s.mass) && want.every((v, i) => v === null || Math.abs(got[i] - v) < 1e-9),
      `fphNew("c172"): ${s.mass.toFixed(1)} kg with the c172's standard fuel; 1 g stall (fphSpeeds) = the stall table's KCAS: ${got.map((v) => v.toFixed(2)).join(" / ")} kt`); }
  // the D7 display gates are in place (186m): every checklist site above has its c172 wrapper, and the airliner deck never draws in a
  // c172 flight (D9: the "ga" family goes to 186n's panel; 186m saves FD.ok at flyStart and restores it at flyStop)
  { const m = fs.readFileSync(path.join(H.ROOT, "src/js/186m-x_fly_c172.js"), "utf8"), ga = fs.readFileSync(path.join(H.ROOT, "src/js/186n-x_fly_c172_ga.js"), "utf8"), need = ["bobFlightCands", "bobFlightAdvice", "bobFlightBrief", "bobFlightScore", "flyHud", "flyDom", "feFuelState", "flyEngFailMsg"];
    const miss = need.filter((f) => !new RegExp(`\\n\\s*${f}=function\\(`).test(m)), drop = (m.match(/const C7F_DROP=\[([^\]]*)\]/) || [, ""])[1];
    const deck = /C7F\.fd=FD\.ok;\s*FD\.ok=true;/.test(m) && /FD\.ok=C7F\.fd;/.test(m) && /fdDraw\(g,W,H,info,ts\)\)\{\s*c7FlyWarn\(/.test(m)
      && /\bfdDraw=function\(g,W,H,info,ts\)\{\s*return fdFam\(\)==="ga"\?c7GaDraw\(/.test(ga) && /\bfdLay=function\(W,H\)\{\s*return fdFam\(\)==="ga"\?c7GaLay\(/.test(ga)
      && !/\b(fdPfd[AB]|fdNd|fdEwd|fdSd|fdRenderAll|fdMakeBg|fdPlaceDom|fdThrust|fdLevDyn|fdStripDyn)\(/.test(ga) && /boe:false/.test(ga) && P.FD_FAMILY.c172 === "ga";
    ok(!miss.length && deck && ["gup", "fdl", "fdr", "tail", "gearw", "gdn"].every((k) => drop.includes(`"${k}"`)),
      `the c172's display gates (186m, 186n): ${need.join(", ")} wrapped, the "ga" family's deck is the Cessna's panel (no airliner display, boe false, FD.ok restored after the flight), the coach's gear / engine-side / tail lines dropped ${miss.join(", ")}`); }
  // D10, the seat view (186o): the second pass and the Cessna's window frame are gated on c7Fly() (and the pass on the cockpit view); the
  // airliners keep 125's frame and their single pass
  { const so = fs.readFileSync(path.join(H.ROOT, "src/js/186o-x_fly_c172_seat.js"), "utf8");
    ok(/if\(C7S\.off\|\|!c7Fly\(\)\|\|FLY\.view!=="cockpit"/.test(so) && /\bflyHud=function\(info,ts\)\{ if\(c7Fly\(\)\)/.test(so) && /\bflyCockpitHide=function\(\)\{[^}]*if\(c7Fly\(\)\)/.test(so)
      && /\bfgCockpitFrame=function\(W,H,port,a380,hid\)\{ return c7Fly\(\)\?/.test(so) && /\bfgCockpitSide=function\(W,H,port,a380,hid\)\{ return c7Fly\(\)\?/.test(so) && /cc\.c7!==c7/.test(so),
      "the c172's seat view (186o): the second pass, the seat layers and the window frame and side wall are gated on c7Fly(); the frame cache follows the aircraft"); }
  // flyable since D7: the A6 refusal is gone from 186j (no flyStart / flyStartSoft wrapper there refuses the c172; its texts stay, unused).
  // Since the trial outside became its own file, 186j wraps both once more, but only to wait for that file: each wrapper hands every
  // other call to the original, and its one other path starts the same flight once c7ShellLoad() settles (c172_app_test flies it)
  { const j = fs.readFileSync(path.join(H.ROOT, "src/js/186j-x_c172_ac.js"), "utf8"), all = fs.readdirSync(path.join(H.ROOT, "src/js")).map((f) => fs.readFileSync(path.join(H.ROOT, "src/js", f), "utf8")).join("\n");
    const wraps = j.match(/\bflyStart(Soft)?=function\(\)\{[^\n]*/g) || [];
    const waitOnly = wraps.length === 2 && /\bflyStart=function\(\)\{ if\(wait\(\)\)\{[^}]*c7ShellLoad\(\)\.then\(\(\)=>\{ if\(!FLY\.on\) flyStart\.apply\(null,a\); \}\); return; \} return oS\.apply\(this,arguments\); \};/.test(j)
      && /\bflyStartSoft=function\(\)\{ if\(!wait\(\)[^\n]*return oSS\.apply\(this,arguments\);/.test(j) && /c7ShellLoad\(\)\.then\(\(\)=>\{ if\(!FLY\.starting\) return; FLY\.starting=false; flyStartSoft\.apply\(null,a\); \}\);/.test(j)
      && /wait=\(\)=>c7ShellPending\(\)&&FLY\.opts&&FLY\.opts\.ac==="c172"/.test(j);
    ok((!wraps.length || waitOnly) && !/refuse\(\)/.test(j) && !/C7A_TXT\.fly[NX]\b/.test(all) && /flyN:\[/.test(j) && /flyX:\[/.test(j),
      `the c172 is no longer refused by flyStart (186j: ${wraps.length ? "its two wrappers only wait for the trial outside's file, then start the flight" : "no wrapper"}; the A6 texts flyN / flyX kept with their English, shown nowhere)`); }

  // ---- 4. the propeller branch and the flags (D4): set only by FPH_AC.c172, so the airliners above stay bit-identical
  const FLAGS = ["prop", "noReverse", "fixedGear", "athr", "autoland", "alphaFloor"], Q = H.load(), C = Q.FPH_AC.c172, fv = (k) => facts.get(k).value;
  ok(AIR.every((k) => FLAGS.every((f) => Q.FPH_AC[k][f] === undefined)) && C.prop && C.noReverse === true && C.fixedGear === true && C.athr === false && C.autoland === false && C.alphaFloor === false,
    `the physics flags (${FLAGS.join(", ")}) are set by the c172 entry only; no airliner entry has one`);
  const rwy = () => { const s = Q.fphNew("c172", { pos: [0, C.hm - 0.12, 40], hdg: 0, flaps: C.takeoffFlaps }); s.parkBrake = true; return s; };
  const tick = (s, sec, pilot) => { for (let k = 0, N = Math.round(sec * 60); k < N; k++) { if (pilot) pilot(s, k / 60); H.appTick(Q, s); Q.fphUpdate(s, 1 / 60); } return s; };
  // static full-throttle RPM: parking brake set, throttle full for 30 s (the throttle spools as the jets' n1 does)
  { const s = tick(rwy(), 30, (s) => Q.fphSetLever(s, 1)), band = String(fv("engine.static_rpm")).split(/[–-]/).map(Number), r = s.rpm[0];
    ok(r >= band[0] && r <= band[1] && s.pw[0] > 0 && Math.abs(s.ff[0] - s.pw[0] * C.prop.bsfc) < 1e-15 && s.ground && Math.abs(s.p.z - 40) < 2,
      `static full-throttle RPM ${r.toFixed(1)} is inside the verified engine.static_rpm ${band.join("–")} (parking brake set; a consistency check of the engine law: rpmS is the band's middle by construction); shaft power ${(s.pw[0] / 1000).toFixed(1)} kW, thrust ${s.pT[0].toFixed(0)} N, fuel flow = bsfc × power`);
    tick(s, 20, (s) => Q.fphSetLever(s, 0));
    console.log(`info idle RPM standing still ${s.rpm[0].toFixed(1)} (engine.idle_rpm ${fv("engine.idle_rpm")}, ${facts.get("engine.idle_rpm").status}: the m0 solve target)`); }
  // the flags at work
  { const s = rwy(); Q.fphSetLever(s, -1); const lev = s.lever; Q.fphSetGear(s, false); const g = Q.fphNew("c172", { pos: [0, 300, 0], ias: 90, gear: 0 });
    ok(lev === 0 && s.gearT === 1 && g.gear === 1 && g.gearT === 1, "noReverse: the lever stops at 0 on the ground (no reverse); fixedGear: gear up does nothing and a start with gear 0 has the gear down"); }
  { const s = Q.fphNew("c172", { pos: [0, 600, 0], ias: 90, n1: 0.6 }); Object.assign(s.ap, { on: true, athr: true, spd: 120, alt: 2000, vert: "ALT", lat: "HDG", hdg: 0 }); tick(s, 5);
    const lv = s.lever; s.ap.on = false; s.protect = true; tick(s, 12, (s) => { s.inp.p = 1; Q.fphSetLever(s, 0); });
    ok(lv === 0.6 && s.lever === 0 && !s.ev.floor, `athr:false: the autopilot leaves the throttle alone with A/THR on (lever ${lv}); alphaFloor:false: full back stick at idle neither sets ALPHA FLOOR nor moves the throttle`); }
  // athr:false and the autopilot's climb (D7, 161 fphAutopilot vsCap): nothing holds the speed, so the climb rate it asks for is limited by
  // the airspeed (in full at sp.v2 = Vy and above, none at sp.vr, a descent below it). Asked for 3000 ft more at the cruise throttle, or
  // 2000 ft more on the approach at its low throttle, the c172 never stalls and stays above its 1 g stall (it used to zoom to a stall).
  // The airliners' snapshots above are unchanged (vsCap = Infinity with auto-thrust)
  { const ap = (scn, dAlt) => { const s = Q.fphScenario("c172", scn); s.ap.alt += dAlt; let st = 0, low = 1e9; tick(s, 180, (s) => { if (s.ev.stall) st++; const sp = Q.fphSpeeds(s); low = Math.min(low, Q.fphInfo(s).ias / sp.vs1g); }); return { st, low, alt: Q.fphInfo(s).alt }; };
    const c = ap("cruise", 3000), a = ap("approach", 2000);
    ok(!c.st && !a.st && c.low > 1.1 && a.low > 1.1 && c.alt > Q.FPH_AC.c172.scn.cruise.alt + 1000, `c172 autopilot climbs without auto-thrust: cruise +3000 ft reaches ${c.alt.toFixed(0)} ft, approach +2000 ft at its throttle trades height for speed; stall ticks ${c.st} / ${a.st}, lowest IAS ${c.low.toFixed(2)} / ${a.low.toFixed(2)} × the 1 g stall`); }
  // a stopped engine: no power, no fuel, the propeller windmills (RPM from the airspeed) and gives no thrust: the glide polar holds its drag
  { const s = Q.fphNew("c172", { pos: [0, 900, 0], ias: 68, n1: 0.5 }); s.eng[0] = false; tick(s, 3);
    ok(s.pw[0] === 0 && s.ff[0] === 0 && s.pT[0] === 0 && s.rpm[0] > 0 && s.n1[0] < 0.5, `a stopped engine: shaft power 0, fuel flow 0, thrust 0 (the windmilling drag is in CD0), windmilling RPM ${s.rpm[0].toFixed(0)}`); }
  // fuel: the centre-line engine draws from both wing tanks alike; fphInfo gives the RPM (for the c172 only)
  { const s = tick(rwy(), 20, (s) => Q.fphSetLever(s, 1)), b = H.load().fphNew("b737", {});
    ok(s.fuelUsed > 0 && s.tank[0] === s.tank[2] && s.tank[1] === 0 && Q.fphInfo(s).rpm.length === 1 && !("rpm" in Q.fphInfo(b)), `the one engine on the centre line burns ${(s.fuelUsed * 1000).toFixed(0)} g from both wing tanks alike (no centre tank); fphInfo(s).rpm for the c172, none for an airliner`); }

  // ---- 5. the c172 scenarios (D5), flown by KEY_PILOTS.c172 and stored bit-exactly next to the airliner snapshots
  const C172_SNAP = path.join(H.ROOT, "tests/fly_phys_c172.json"), flyC = () => { const R = H.load(), out = {}; for (const sc of SCENARIOS) out[`c172/${sc}`] = H.encode(H.run(R, "c172", sc, { sec: SEC, every: EVERY }).rows); return out; };
  const CA = flyC(), CB = flyC();
  { const d = compare(CA, CB); ok(!d.length, `c172 deterministic: two fresh vms fly its ${SCENARIOS.length} scenarios bit for bit ${d.slice(0, 3).join(" | ")}`); }
  if (process.argv.includes("--update-c172")) { write(CA, C172_SNAP, "KEY_PILOTS.c172"); console.log(`wrote ${path.relative(H.ROOT, C172_SNAP)} (${Math.round(fs.statSync(C172_SNAP).size / 1024)} KB)`); }
  const CS = fs.existsSync(C172_SNAP) ? JSON.parse(fs.readFileSync(C172_SNAP, "utf8")) : null;
  ok(CS && CS.format === FORMAT && CS.hz === 60 && CS.sec === SEC && CS.every === EVERY && JSON.stringify(CS.fields) === JSON.stringify(H.FIELDS) && Object.keys(CS.runs).length === SCENARIOS.length,
    `${path.relative(H.ROOT, C172_SNAP)}: the ${SCENARIOS.length} c172 runs in the airliner snapshots' format`);
  if (CS) { const d = compare(CA, Object.fromEntries(Object.entries(CS.runs).map(([id, rows]) => [id, rows.map(H.encodeRow)])));
    ok(!d.length, `the c172 flies bit-identically to its snapshots (${SCENARIOS.length} runs × ${SEC / EVERY + 1} rows; a c172 change rewrites them with --update-c172) ${d.slice(0, 4).join(" | ")}`); }

  // the scenarios themselves, tick by tick
  const R = H.load(), RC = R.FPH_AC.c172, I = (s) => R.fphInfo(s), N = SEC * 60;
  const fly = (sc, each) => { const s = R.fphScenario("c172", sc), pilot = H.KEY_PILOTS.c172[sc] ? H.KEY_PILOTS.c172[sc]() : () => {};
    for (let k = 1; k <= N; k++) { pilot(R, s, (k - 1) / 60); const pre = { ground: s.ground, agl: s.last.agl, failDone: s.failDone }; H.appTick(R, s); R.fphUpdate(s, 1 / 60); if (each) each(s, k / 60, pre); } return s; };
  // takeoff: from the runway threshold, parking brake set, engine running, takeoff flaps; lifts off inside the runway and climbs
  { let lift = null, back = 0, low = 1e9; const s0 = R.fphScenario("c172", "takeoff"), y0 = s0.p.y;
    const s = fly("takeoff", (s, t, pre) => { if (pre.ground && !s.ground && !lift) lift = { t, z: s.p.z, ias: I(s).ias }; if (lift && !pre.ground && s.ground) back++; if (t > SEC - 20) low = Math.min(low, s.v.y); });
    const roll = lift ? (s0.p.z - lift.z) / R.FPH_FT : NaN;
    ok(s0.scn === "takeoff" && s0.ground && s0.parkBrake && s0.eng.every(Boolean) && s0.flapsT === RC.scn.takeoff.flaps && s0.p.z === 40 && Math.abs(y0 - (RC.hm - 0.12)) < 1e-12 && !s0.taxi && !s0.failAt,
      `c172 takeoff starts on the runway threshold: parking brake set, engine running, takeoff flaps ${RC.flaps[RC.scn.takeoff.flaps]}, no gate, taxi or engine failure`);
    ok(lift && lift.z > -R.FPH_RWY.len && !back && !s.ground && I(s).agl > 200 && low > 0 && !s.ev.crash && !s.ev.stall && s.flapsT === 0,
      `c172 takeoff lifts off inside the runway (${lift ? Math.round(roll) : "-"} ft of ground roll at ${lift ? lift.ias.toFixed(1) : "-"} KCAS, runway ${Math.round(R.FPH_RWY.len / R.FPH_FT)} ft), never touches again and climbs: ${Math.round(I(s).agl)} ft AGL at ${SEC} s, climbing the whole last 20 s, flaps up`); }
  // the gate: the c172 has no gate row, so the gate (and any unknown name) starts as the takeoff does, with no pushback, taxi or cargo
  { const g = R.fphScenario("c172", "gate", { L: {} }), t = R.fphScenario("c172", "takeoff");
    ok(g.scn === "takeoff" && H.encodeRow(H.sample(g, 0)) === H.encodeRow(H.sample(t, 0)) && !g.taxi && g.eng.every(Boolean) && R.fphScenario("c172", "no-such").scn === "takeoff",
      "c172 gate → takeoff: the same start state bit for bit (no gate pose, pushback, taxi or engines off); an unknown scenario name does the same"); }
  // engine-out: the takeoff, then engine 0 stops when the aircraft, airborne, climbs through scn.engineout.agl (one wingspan)
  { let at = null; const s = fly("engineout", (s, t, pre) => { if (!pre.failDone && s.failDone) at = { t, ground: pre.ground, agl: pre.agl }; });
    ok(at && !at.ground && at.agl >= RC.scn.engineout.agl && at.agl < RC.scn.engineout.agl + 0.5 && RC.scn.engineout.agl === RC.b && s.eng[0] === false && s.pw[0] === 0 && s.ff[0] === 0 && s.pT[0] === 0 && s.failAt.eng === RC.scn.engineout.eng,
      `c172 engine-out stops the engine in the air: at ${at ? at.t.toFixed(2) : "-"} s, ${at ? (at.agl / R.FPH_FT).toFixed(1) : "-"} ft AGL (one wingspan, ${(RC.b / R.FPH_FT).toFixed(1)} ft); then shaft power, fuel flow and thrust 0`);
    console.log(`info c172 engine-out: the pilot glides straight ahead and lands on the runway (${s.ground ? "stopped" : "airborne"}, touchdown ${s.ev.touch ? Math.round(s.ev.touch.sink) + " fpm, on the runway " + s.ev.touch.onRwy : "-"}, crash ${s.ev.crash}); RPM ${s.rpm[0].toFixed(0)}`); }
  // approach: on the localizer and the glide path from the first tick, at vref, approach flaps, ALT/HDG; arming APPR couples at once;
  // auto-thrust never on (athr:false in the row and the flag), the throttle stays the pilot's
  { const s0 = R.fphScenario("c172", "approach"), il = R.fphIls(s0); let athr = 0, lat = null, n = 0, ias = [1e9, -1e9];
    const s = fly("approach", (s, t) => { if (s.ap.athr) athr++; if (!lat && s.ap.lat === "LOC" && s.ap.vert === "GS") lat = t; if (t > 10) { ias[0] = Math.min(ias[0], I(s).ias); ias[1] = Math.max(ias[1], I(s).ias); } n++; });
    ok(s0.ap.athr === false && RC.scn.approach.athr === false && Math.abs(il.loc) < 0.05 && Math.abs(il.gs) < 0.05 && Math.abs(I(s0).ias - RC.vcas.vref) < 1e-9 && s0.flaps === RC.apprFlaps && s0.ap.on && s0.ap.vert === "ALT",
      `c172 approach starts on profile: localizer ${il.loc.toFixed(3)}°, glide slope ${il.gs.toFixed(3)}°, at vref ${RC.vcas.vref} KCAS (${R.fphKias(s0, RC.vcas.vref).toFixed(1)} KIAS), flaps ${RC.flaps[RC.apprFlaps]}, autopilot ALT/HDG, no auto-thrust`);
    ok(!athr && lat !== null && lat < 1 && s.ap.lat === "LOC" && s.ap.vert === "GS" && Math.abs(R.fphIls(s).gs) < 0.2 && Math.abs(R.fphIls(s).loc) < 0.2 && ias[0] > RC.vcas.vref - 3 && ias[1] < RC.vcas.vref + 3 && !s.ev.crash && I(s).alt < RC.scn.approach.alt - 200,
      `c172 approach couples LOC/GS at ${lat === null ? "-" : lat.toFixed(2)} s and stays on it (${R.fphIls(s).loc.toFixed(2)}° / ${R.fphIls(s).gs.toFixed(2)}° at ${SEC} s, ${Math.round(I(s).alt)} ft); auto-thrust off in all ${n} ticks; the pilot's throttle holds ${ias[0].toFixed(1)}–${ias[1].toFixed(1)} KCAS`); }
  // cruise: the cruise row's altitude and throttle, autopilot on without auto-thrust; turns 30° right and climbs 300 ft at full throttle
  { const s0 = R.fphScenario("c172", "cruise"), s = fly("cruise");
    ok(Math.abs(I(s0).alt - RC.scn.cruise.alt) < 1e-6 && s0.ap.athr === false && s0.n1[0] === RC.scn.cruise.n1 && Math.abs(R.fphAng(I(s).hdg - 120)) < 3 && Math.abs(I(s).alt - (RC.scn.cruise.alt + 300)) < 60 && s.ap.alt === RC.scn.cruise.alt + 300 && !s.ap.athr && !s.ev.stall && !s.ev.overG,
      `c172 cruise starts at ${RC.scn.cruise.alt} ft on autopilot, no auto-thrust; turns to ${Math.round(I(s).hdg)} and climbs to ${Math.round(I(s).alt)} ft (target ${s.ap.alt}) at ${I(s).ias.toFixed(1)} KCAS, no stall`); }
  // speeds: fphSpeeds' v2 / vref / vy / vx / glide are A.vcas, the verified KIAS figures (A.spd) in KCAS through the indication table; fphKias
  // gives them back and fphCas inverts it; an airliner (no A.cal) passes through unchanged
  { const s = R.fphNew("c172", {}), sp = R.fphSpeeds(s), ang = RC.flaps.map(Number), d = (a) => ang.indexOf(a);
    const pairs = [["v2", "vy", 0], ["vref", "vref", RC.apprFlaps], ["vy", "vy", 0], ["vx", "vx", 0], ["glide", "glide", 0], ["efUp", "efNoFlap", 0], ["efDn", "efFlaps", RC.takeoffFlaps]];
    const bad = pairs.filter(([v, k, f]) => Math.abs(R.fphKias(s, RC.vcas[v], f) - RC.spd[k]) > 1e-9 || (!v.startsWith("ef") && sp[v] !== RC.vcas[v]) || Math.abs(R.fphCas(s, RC.spd[k], f) - RC.vcas[v]) > 1e-9);
    const b = H.load().fphNew("b737", {});
    ok(!bad.length && d(0) === 0 && R.fphKias(b, 150, 2) === 150 && R.fphCas(b, 150, 2) === 150 && sp.vr === sp.vs1g * 1.2,
      `c172 speeds from the verified V-speeds: ${pairs.map(([v, k, f]) => `${v} ${RC.vcas[v]} KCAS = ${RC.spd[k]} KIAS (flaps ${RC.flaps[f]})`).join(", ")}; airliners have no indication table ${bad.map((x) => x[0]).join(", ")}`); }
  // the indication a display shows (fphKias) and its reverse (fphCas), at every detent and half-way between: 0 reads 0 (standing still the
  // ASI shows nothing), never negative, strictly increasing from 0 to past Vne; at a table's own angle (up, 10°, 30°) fphCas inverts fphKias
  // exactly, between two angles' tables (the mix of two readings is not the mix of their inverses) within half a knot
  { const s = R.fphNew("c172", {}), top = RC.Vmo + 10, bad = [], tab = RC.flaps.map(Number).map((a, i) => (RC.cal[String(a)] ? i : -1)).filter((i) => i >= 0); let rtMix = 0;
    for (let f = 0; f <= RC.flaps.length - 1; f += 0.5) { let pk = -1, pc = -1, rt = 0;
      if (R.fphKias(s, 0, f) !== 0 || R.fphCas(s, 0, f) !== 0) bad.push(`flaps ${f}: 0 reads ${R.fphKias(s, 0, f)} KIAS / ${R.fphCas(s, 0, f)} KCAS`);
      for (let v = 0.25; v <= top; v += 0.25) { const k = R.fphKias(s, v, f), c = R.fphCas(s, v, f);
        if (!(k > pk && c > pc && k > 0 && c > 0)) { bad.push(`flaps ${f}: not increasing or not positive at ${v} kt`); break; } pk = k; pc = c; rt = Math.max(rt, Math.abs(R.fphCas(s, k, f) - v)); }
      if (tab.includes(f) ? rt > 1e-9 : rt > 0.5) bad.push(`flaps ${f}: fphCas(fphKias(x)) is off by ${rt.toFixed(3)} kt`); if (!tab.includes(f)) rtMix = Math.max(rtMix, rt); }
    // the speed warnings compare indicated airspeed with the KIAS limits (Vne in the Vmo role, the flap limit + 5 kt as for the airliners)
    const warn = (kias, f) => { const t = R.fphNew("c172", { pos: [0, 1500, 0], ias: R.fphCas(t0, kias, f), flaps: f, n1: 0.6 }); R.fphUpdate(t, 1 / 60); return t.ev; }, t0 = R.fphNew("c172", {});
    const lim = [[RC.Vmo, 0, "overspeed"], ...[1, 2, 3].map((f) => [RC.vfe[f] + 5, f, "flapWarn"])];
    for (const [v, f, ev] of lim) if (warn(v - 0.5, f)[ev] || !warn(v + 0.5, f)[ev]) bad.push(`${ev} at flaps ${RC.flaps[f]} does not come on between ${v - 0.5} and ${v + 0.5} KIAS`);
    ok(!bad.length && tab.length === 3, `c172 indication (fphKias / fphCas, A.cal): 0 KCAS reads 0 KIAS at every detent and half detent, never negative, strictly increasing to ${top} kt; exact inverses at the tables' angles (${tab.map((i) => RC.flaps[i]).join(", ")}), within ${rtMix.toFixed(2)} kt between them; the overspeed and flap-limit warnings come on at the KIAS limits (Vne ${RC.Vmo}, flap limit + 5 kt), not at those KCAS ${bad.slice(0, 3).join(" | ")}`); }
  // the limit load factors (verified load facts): with the protection on, the stick's load-factor command is bounded by them (flaps up /
  // any flaps / negative), and the over-g warning is set exactly when the load factor in the air is beyond them. The protected law
  // does not reach them by stick (info), so fresh vms lower them to show the bound (a full pull peaks lower than with the real limits,
  // under the test limit) and the warning (a limit under 1 g: on in level flight)
  const pull = (Rx, ias, flaps, prot, tick) => { const s = Rx.fphNew("c172", { pos: [0, 1500, 0], ias, n1: 1, flaps }); s.protect = prot; let mx = -9, og = 0, bad = 0; const L = Rx.FPH_AC.c172.lim;
    for (let k = 0; k < 360; k++) { s.inp.p = k < 240 ? 1 : 0; Rx.fphUpdate(s, 1 / 60); mx = Math.max(mx, s.last.nz); if (s.ev.overG) og++; if (!!s.ev.overG !== (!s.ground && (s.last.nz > (s.flaps > 0 ? L.nzPosFlaps : L.nzPos) || s.last.nz < L.nzNeg))) bad++; if (tick) tick(s); } return { mx, og, bad }; };
  { const real = pull(R, 100, 0, true), realF = pull(R, 85, RC.apprFlaps, true), Rl = H.load(), Ll = Rl.FPH_AC.c172.lim; Ll.nzPos = 1.15; Ll.nzPosFlaps = 1.1; const lo = pull(Rl, 100, 0, true), loF = pull(Rl, 85, RC.apprFlaps, true);
    const Rw = H.load(); Object.assign(Rw.FPH_AC.c172.lim, { nzPos: 0.95, nzPosFlaps: 0.95 }); const w = pull(Rw, 100, 0, true);
    const src = fs.readFileSync(path.join(H.ROOT, "src/js/161-p8p.js"), "utf8");
    ok(["nzPos", "nzNeg", "nzPosFlaps"].every((k) => PR["FPH_AC.c172.lim." + k].show && PR["FPH_AC.c172.lim." + k].in.every((i) => facts.get(i.slice(5)).status === "verified"))
      && /nzCmd=A\.lim\?fphClamp\(nzBase\+pit,A\.lim\.nzNeg,fp\?Infinity:s\.flaps>0\?A\.lim\.nzPosFlaps:A\.lim\.nzPos\)/.test(src) && ![real, realF, lo, loF, w].some((r) => r.bad) && lo.mx <= 1.15 && loF.mx <= 1.1 && lo.mx < real.mx - 0.2 && loF.mx < realF.mx - 0.2 && !real.og && w.og > 0,
      `c172 limit loads from verified facts (${RC.lim.nzPos} / ${RC.lim.nzPosFlaps} with flaps / ${RC.lim.nzNeg} g) bound the stick's command with the protection on (test limits 1.15 / 1.10 g: a full pull peaks at ${lo.mx.toFixed(2)} / ${loF.mx.toFixed(2)} g instead of ${real.mx.toFixed(2)} / ${realF.mx.toFixed(2)}); ev.overG = beyond them in the air, every tick (a 0.95 g test limit: on for ${w.og} ticks)`);
    console.log(`info c172 full pull at 100 KCAS, protection on, real limits: ${real.mx.toFixed(2)} g, over-g ${real.og ? "on" : "never"} (the shared pitch law: stick adds up to 1 g to the path-holding load factor, alpha lags by the path rate / 1.5)`); }
  // F9, the c172's pitch authority with the protection off (FPH_AC.c172.freePull, a flag no airliner has; 161 fphStep: the pull grows
  // to the load factor of the clamp's alpha, the commanded path rate is fed forward, the limit loads are not a stop). A full pull from
  // level flight (4 s) reaches the stall line (V/Vs)², the aerodynamic most, to within 12 %, so the verified limit load is reachable
  // exactly where the V-n diagram puts it: at 1.5·Vs the wing's most is (1.5)² = 2.25 g, under the 3.8 g limit (no over-g); at the
  // verified manoeuvring speed (speed.va_2550, KIAS → KCAS) a full pull stays within the limit, its meaning; at the verified top of
  // the green arc (speed.vno) the pull passes lim.nzPos and sets ev.overG. Protected, the same pull at speed.vno never passes the limit.
  { const vs = R.fphSpeeds(R.fphNew("c172", {}), 0).vs1g, kc = (k) => R.fphCas(R.fphNew("c172", {}), Number(fv(k)), 0), va = kc("speed.va_2550"), vno = kc("speed.vno");
    const p15 = pull(R, 1.5 * vs, 0, false), pva = pull(R, va, 0, false), pno = pull(R, vno, 0, false), pnoP = pull(R, vno, 0, true), L = RC.lim, line = (v) => (v / vs) * (v / vs);
    const vsts = [["speed.va_2550", va], ["speed.vno", vno]].every(([k]) => facts.get(k).status === "verified");
    ok(vsts && RC.freePull === true && AIR.every((k) => R.FPH_AC[k].freePull === undefined) && ![p15, pva, pno, pnoP].some((r) => r.bad)
      && p15.mx >= 0.88 * line(1.5 * vs) && p15.mx <= line(1.5 * vs) * 1.02 && !p15.og && pva.mx <= L.nzPos && pva.mx >= 0.88 * Math.min(L.nzPos, line(va)) && !pva.og
      && pno.mx > L.nzPos && pno.og > 0 && pnoP.mx <= L.nzPos && !pnoP.og,
      `F9 c172 full pull, protection off (freePull; the airliners have none): at 1.5·Vs (${(1.5 * vs).toFixed(1)} KCAS) ${p15.mx.toFixed(2)} g of the stall line ${line(1.5 * vs).toFixed(2)}, no over-g; at speed.va_2550 (${va.toFixed(1)} KCAS) ${pva.mx.toFixed(2)} g, within the ${L.nzPos} g limit; at speed.vno (${vno.toFixed(1)} KCAS) ${pno.mx.toFixed(2)} g, over-g on for ${pno.og} ticks; protected at speed.vno ${pnoP.mx.toFixed(2)} g, no over-g`); }
  // the flaps of the 3D model: the flap fraction is the detent over the last detent (4 detents for the c172, 5 for the airliners: /4 as before)
  ok(/set\("flaps",s\.flaps\/\(A\.flaps\.length-1\)\)/.test(fs.readFileSync(path.join(H.ROOT, "src/js/168-p8f~per-frame.js"), "utf8")) && AIR.every((k) => R.FPH_AC[k].flaps.length === 5) && RC.flaps.length === 4,
    "the 3D flaps follow the detent over the last detent (168 flyAircraft): full flaps = 1 for the c172's 4 detents, the airliners' 5 unchanged (/4)");
  // the coach's full-flaps line (103 bobFlightCands "ffull") asks for the aircraft's last detent (A.flaps.length − 1 − 0.1; the airliners'
  // 4 − 0.1 is the same double as their old 3.9), so the c172 at 30° (index 3) is not told to lower full flaps for the whole approach.
  // Reviewed and kept, index ≥ 2 = 20° or 30° on the c172 (a landing flap): 161 fphFlare (s.flaps < 2: no flare assist), 103 "flare"
  // (s.flaps >= 2), 163 the REF bug and the FIFTY/TWENTY/TEN callouts (s.flaps >= 2); 103 "f2"/"f3" (< 1.9, [1.9, 2.9)) say "the second
  // detent" / "another step", true for the c172 too (its approach starts at full flaps)
  { const B = H.load({ files: [...H.physFiles(), "src/js/103-p9q~bobby-in-the-flight-simulator.js"] });
    const ff = (key, fl) => { const s = B.fphScenario(key, "approach"); s.flaps = fl; s.p.z = 5000; s.gear = 1; return B.bobFlightCands(s, B.fphInfo(s)).some((c) => c.k === "ffull"); };
    ok(!ff("c172", 3) && ff("c172", 2) && AIR.every((k) => !ff(k, 4) && !ff(k, 3.9) && ff(k, 3.89) && B.FPH_AC[k].flaps.length - 1 - 0.1 === 3.9),
      "the coach's full-flaps line asks for the aircraft's last detent: not at the c172's 30° (index 3), yes at 20°; the airliners as before (none at 4 or 3.9, yes at 3.89)"); }

  // ---- 6. calibration (D11): what the c172 flies against the facts, enforced for every target fact that exists (verified, or needs_review
  // read on its source: a calibration target, not a displayed number)
  { const K = H.load(), KC = K.FPH_AC.c172, KI = (s) => K.fphInfo(s), FT = K.FPH_FT, lo = (k) => Number(String(fv(k)).split(/[–-]/)[0]);
    const dev = (got, want) => `${got >= want ? "+" : ""}${(100 * (got - want) / want).toFixed(1)} %`;
    const target = (key, got, tol, what) => { const f = facts.get(key), want = f ? Number(f.value) : NaN;
      ok(f && Number.isFinite(got) && Math.abs(got - want) <= tol * want, `calibration: ${what} ${Number.isFinite(got) ? got.toFixed(1) : got} within ±${tol * 100} % of ${key} ${want} ${f ? f.unit + ", " + f.status : "(no such fact)"} (${dev(got, want)})`); };
    const speedHold = (s, tgt, st) => { const i = KI(s), d = (i.ias - st.prev) * 60; st.prev = i.ias; s.inp.p = Math.max(-0.5, Math.min(0.5, 0.04 * (i.ias - tgt) + 0.15 * d)); };
    // the 1 g stall per detent: level at 1.35 × the stall speed, idle, altitude held by pitch, until alpha passes the stall alpha
    const stall = (f) => { const vs = K.fphSpeeds(K.fphNew("c172", {}), f).vs1g, s = K.fphNew("c172", { pos: [0, 3000 * FT, 0], ias: vs * 1.35, flaps: f, n1: 0 }); s.protect = false; K.fphSetLever(s, 0);
      const y0 = s.p.y, as = (K.fphLerpArr(KC.CLmax, f) - K.fphLerpArr(KC.CL0, f)) / KC.CLa;
      for (let k = 0; k < 60 * 90; k++) { s.inp.p = Math.max(-1, Math.min(1, -s.v.y * 0.25 - (s.p.y - y0) * 0.02)); K.fphUpdate(s, 1 / 60); if (s.last.alpha > as) return { kias: K.fphKias(s, KI(s).ias, f), nz: s.last.nz, dh: (s.p.y - y0) / FT }; } return null; };
    const st = [0, 1, 2, 3].map(stall), arcs = [["speed.arc_green", 0], ["speed.arc_white", KC.flaps.length - 1]];
    ok(arcs.every(([k, f]) => st[f] && Math.abs(st[f].kias - lo(k)) <= 3 && Math.abs(st[f].nz - 1) < 0.02 && Math.abs(st[f].dh) < 20),
      `calibration: the 1 g stall flown (level deceleration at idle) is ${arcs.map(([k, f]) => `${st[f] ? st[f].kias.toFixed(1) : "-"} KIAS at flaps ${KC.flaps[f]} (${k} low ${lo(k)})`).join(", ")}: within ±3 kt, at ${st.map((r) => r ? r.nz.toFixed(3) : "-").join(" / ")} g`);
    console.log(`info calibration: the 1 g stall at flaps 10 / 20 is ${st[1].kias.toFixed(1)} / ${st[2].kias.toFixed(1)} KIAS (speed.vs_kias_flaps10 ${fv("speed.vs_kias_flaps10")}, ${facts.get("speed.vs_kias_flaps10").status}; no figure for 20)`);
    // static RPM: parking brake, full throttle for 30 s. A consistency check, not a calibration: prop.rpmS is the middle of the band by
    // construction, so this shows that the engine law and the throttle state reach it in the scenario
    { const s = K.fphScenario("c172", "takeoff"); for (let k = 0; k < 60 * 30; k++) { K.fphSetLever(s, 1); H.appTick(K, s); K.fphUpdate(s, 1 / 60); } const band = String(fv("engine.static_rpm")).split(/[–-]/).map(Number);
      ok(s.rpm[0] >= band[0] && s.rpm[0] <= band[1], `consistency: full-throttle static RPM in the takeoff scenario ${s.rpm[0].toFixed(1)} inside the verified engine.static_rpm ${band.join("–")} (prop.rpmS is its middle by construction)`); }
    // best glide: engine stopped, flaps up, a KIAS held by pitch; the glide ratio after 45 s, over 45 s, for every 2 kt around speed.best_glide
    { const vbg = Number(fv("speed.best_glide")), sweep = [];
      for (let kt = vbg - 10; kt <= vbg + 10; kt += 2) { const s = K.fphNew("c172", { pos: [0, 6000 * FT, 0], ias: K.fphCas(K.fphNew("c172", {}), kt, 0), flaps: 0, n1: 0 }), tgt = K.fphCas(s, kt, 0), h = { prev: KI(s).ias }; let a = null;
        s.eng[0] = false; s.protect = false; K.fphSetLever(s, 0);
        for (let k = 0; k < 60 * 90; k++) { speedHold(s, tgt, h); K.fphUpdate(s, 1 / 60); if (k === 60 * 45 - 1) a = { x: s.p.x, z: s.p.z, y: s.p.y }; }
        sweep.push([kt, Math.hypot(s.p.x - a.x, s.p.z - a.z) / (a.y - s.p.y)]); }
      const best = sweep.reduce((a, b) => (b[1] > a[1] ? b : a));
      ok(Math.abs(best[0] - vbg) <= 2 && sweep[0][1] < best[1] && sweep[sweep.length - 1][1] < best[1], `calibration: the best glide (engine stopped, flaps up, a 2 kt sweep ${sweep[0][0]}–${sweep[sweep.length - 1][0]} KIAS) is at ${best[0]} KIAS, glide ratio ${best[1].toFixed(2)}: the verified speed.best_glide ${vbg} KIAS ±2 kt`);
      target("glide.nm_per_1000ft", best[1] * 1000 * FT / 1852, 0.10, "best glide distance, NM per 1000 ft"); }
    // Vy climb: flaps up, full throttle, Vy (A.vcas.vy) held by pitch from 200 ft; the climb rate over 30 s after 20 s
    { const s = K.fphNew("c172", { pos: [0, KC.hm + 200 * FT, 0], ias: KC.vcas.vy, flaps: 0, n1: 1 }), h = { prev: KI(s).ias }; let y1 = 0; K.fphSetLever(s, 1);
      for (let k = 0; k < 60 * 50; k++) { speedHold(s, KC.vcas.vy, h); K.fphUpdate(s, 1 / 60); if (k === 60 * 20 - 1) y1 = s.p.y; }
      target("perf.roc_sl", (s.p.y - y1) / FT * 2, 0.10, `Vy climb (${KC.spd.vy} KIAS, full throttle, ${Math.round(y1 / FT)}–${Math.round(s.p.y / FT)} ft), ft/min`); }
    // cruise: the cruise scenario (the 8000 ft row's throttle) on autopilot for 150 s; KTAS over the last 30 s
    { const s = K.fphScenario("c172", "cruise"); let tas = 0, n = 0; for (let k = 0; k < 60 * 150; k++) { H.appTick(K, s); K.fphUpdate(s, 1 / 60); if (k >= 60 * 120) { tas += KI(s).tas; n++; } }
      target("perf.cruise_8000_2700_ktas", tas / n, 0.10, `cruise at ${KC.scn.cruise.alt} ft with the row's throttle (${s.rpm[0].toFixed(0)} RPM, ${(s.ff[0] * 3600 / KC.galKg).toFixed(1)} gal/h), KTAS`); }
    // ground roll, the IM short-field technique: the takeoff scenario (its flaps are the short-field 10°), full throttle against the brakes
    // until the throttle is at 0.999, brakes off, rudder on the centre line, a full pull from u KIAS; u by bisection so the liftoff is
    // speed.short_liftoff_2550 (a later pull lifts off faster)
    { const LOK = Number(fv("speed.short_liftoff_2550")), fly = (u) => { const s = K.fphScenario("c172", "takeoff"); let z0 = null;
        for (let k = 1; k <= 60 * 120; k++) { const i = KI(s); K.fphSetLever(s, 1);
          if (s.parkBrake && s.n1[0] >= 0.999) { s.parkBrake = false; s.brake = 0; z0 = s.p.z; }
          s.inp.p = s.ground && z0 !== null && K.fphKias(s, i.ias) >= u ? 1 : 0; s.inp.r = 0; s.inp.y = Math.max(-1, Math.min(1, -K.fphAng(i.hdg) * 0.5 - s.p.x * 0.02));
          H.appTick(K, s); const g = s.ground; K.fphUpdate(s, 1 / 60); if (g && !s.ground && z0 !== null) return { roll: (z0 - s.p.z) / FT, lo: K.fphKias(s, KI(s).ias), u }; }
        return { roll: NaN, lo: NaN, u }; };
      let a = LOK - 20, b = LOK, r = null; for (let i = 0; i < 10; i++) { const m = (a + b) / 2; r = fly(m); if (r.lo > LOK) b = m; else a = m; }
      ok(KC.flaps[KC.scn.takeoff.flaps] === "10" && Math.abs(r.lo - LOK) <= 0.5, `calibration: the short-field takeoff (flaps ${KC.flaps[KC.scn.takeoff.flaps]}°, a full pull from ${r.u.toFixed(2)} KIAS) lifts off at ${r.lo.toFixed(2)} KIAS: speed.short_liftoff_2550 ${LOK} ±0.5 kt`);
      target("perf.to_ground_roll", r.roll, 0.15, "short-field ground roll (IM technique, liftoff at speed.short_liftoff_2550), ft"); }
    // for information: the takeoff scenario's own pilot (brakes off at 1 s, rotation at fphSpeeds' vr = 1.2 × the 1 g stall speed)
    { const s = K.fphScenario("c172", "takeoff"), z0 = s.p.z, pilot = H.KEY_PILOTS.c172.takeoff(); let roll = NaN;
      for (let k = 1; k <= 60 * 40 && Number.isNaN(roll); k++) { pilot(K, s, (k - 1) / 60); H.appTick(K, s); const g = s.ground; K.fphUpdate(s, 1 / 60); if (g && !s.ground && k > 60) roll = (z0 - s.p.z) / FT; }
      console.log(`info calibration: the takeoff scenario's pilot (brakes off and full throttle at 1 s, rotation at 1.2 vs) rolls ${roll.toFixed(0)} ft (${dev(roll, Number(fv("perf.to_ground_roll")))} of perf.to_ground_roll; not the IM technique)`); }
  }
}

console.log(fails ? `FLY PHYS FAILED: ${fails} of ${n}` : `FLY PHYS OK: ${n} checks (${((Date.now() - t0) / 1000).toFixed(1)} s)`); process.exit(fails ? 1 : 0);
