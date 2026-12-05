// node tests/fly_phys_test.js [--update] — the flight simulator's physics, headless (no browser): tests/lib/fly_phys.cjs loads the real
// physics files of src/js (manifest order) in a node vm with three r128 and flies scripted scenarios at the app's 60 Hz step.
//  1. determinism: two fresh vms fly the same 12 runs and give the same bits
//  2. the airliners are unchanged: A380, 737 and 747 × takeoff, approach, cruise and engine-out, 60 s each, one row of state every 1 s
//     (position, velocity, attitude quaternion, mass, fuel and tanks, flaps, gear, spoilers, lever, brakes, N1 / engine / fuel flow per
//     engine, autopilot modes and targets, alpha, flight path, load factor, height, sideslip, warnings, the engine failure), compared
//     EXACTLY with tests/fly_phys_snapshots.json: every double is written with full precision (JSON's shortest round-trip form; -0, NaN
//     and ±Infinity as strings), so equal text = equal bits, an epsilon of 0. A Cessna change gated by flags the airliner entries do not set
//     keeps this green; a change that moves an airliner by one bit fails it, naming the run, the second and the field.
//  3. the Cessna 172 data (src/js/161b-x_fly_c172.gen.js, tools/legacy/c172_gen.mjs --target flight), once it is in the manifest: every
//     aircraft-keyed object of the flight code is a table with a c172 entry or a site a later phase-D commit handles (a new one fails);
//     the airliner entries are the same with and without it; FPH_AC.c172 is complete; no 737 fallback (fuel, ceiling); every number of
//     the c172 entries is a v of FPH_PROV.c172 and every v is in its table; the values the HUD, coach or spec rows may DISPLAY trace to
//     verified facts only (B1); kinds and inputs are well formed; shared values equal the airliner values they name; the solved CLmax
//     gives the stall table's KCAS in fphSpeeds; the c172 is still refused by flyStart (until D7).
//  4. the propeller branch and the flags (D4), set by FPH_AC.c172 only: static full-throttle RPM inside the verified engine.static_rpm band,
//     fuel flow = bsfc × shaft power from both wing tanks, no reverse, fixed gear, no auto-thrust, no alpha floor, a stopped engine windmills.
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

// ---- 3. the Cessna 172 data (tools/legacy/c172_gen.mjs --target flight → src/js/161b-x_fly_c172.gen.js), once it is in the manifest.
// It only ADDS entries (the c172 stays behind the flyStart refusal until D7): the airliner snapshots above already run with it loaded.
const C7F = "js/161b-x_fly_c172.gen.js";
if (H.manifest().includes(C7F)) {
  const TABLES = ["FPH_AC", "FPH_FUEL", "FPH_M0", "FPH_CEIL", "FD_FAMILY", "FE_PAR"], AIR = ["a380", "b737", "b747"];
  // every `{a380:` object of the flight code (Bobby 103, ATC 111, decks/gate/trips 115-140, simulator 161-169): a table that gets a c172
  // entry here, or a site a later commit of phase D handles. A new aircraft-keyed table makes this fail until it is listed.
  const SITES = { "115:FD_FAMILY": "table", "123:FE_FAM": "partial: a380 only, the family fallback after FD_FAMILY (which has c172)", "123:FE_PAR": "table",
    "124:P": "inline: fuel-truck spot of the gate refuelling (gate hidden for the c172 in phase 1, D7)", "126:hwF": "inline: jet bridge (gate, D7)", "126:hw": "inline: jet bridge / tug (gate, D7)",
    "161:FPH_AC": "table", "161:FPH_FUEL": "table", "161:FPH_M0": "table", "161:FPH_CEIL": "table", "165:n": "inline: setup summary names (fly tab, D7)" };
  const FLIGHT_SRC = H.manifest().filter((f) => /^js\/(103|111|11[5-9]|12\d|13\d|140|16[1-9])[a-z]?-/.test(f)), found = {};
  for (const f of FLIGHT_SRC) { const src = fs.readFileSync(path.join(H.ROOT, "src", f), "utf8"), num = f.slice(3, 6);
    for (const m of src.matchAll(/([A-Za-z_$][\w$]*)?\s*=?\s*\{\s*a380\s*:/g)) found[`${num}:${m[1] || "?"}`] = true; }
  const unknown = Object.keys(found).filter((k) => !SITES[k]), gone = Object.keys(SITES).filter((k) => !found[k]);
  ok(!unknown.length && !gone.length, `every aircraft-keyed object of the flight code is a c172 table or a listed later site (${Object.keys(SITES).length}) ${[...unknown.map((k) => "new " + k), ...gone.map((k) => "gone " + k)].join(", ")}`);
  ok(JSON.stringify(Object.entries(SITES).filter(([, v]) => v === "table").map(([k]) => k.split(":")[1]).sort()) === JSON.stringify(TABLES.slice().sort()), `the tables are the generator's FLIGHT_TABLES (${TABLES.join(", ")})`);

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
  const DISPLAY = /^FPH_AC\.c172\.(mass|flaps|vfe|Vmo|spd\..+|lim\..+|gal\..+|eng\..+|scn\.approach\.ias|scn\.engineout\.ias)$/;
  const badShow = Object.keys(PR).filter((k) => PR[k].show).map((k) => [k, basis(k)]).filter(([, b]) => b.length).map(([k, b]) => `${k} ← ${b.slice(0, 2).join(", ")}`);
  const unmarked = Object.keys(PR).filter((k) => DISPLAY.test(k) !== !!PR[k].show);
  ok(!badShow.length && !unmarked.length && Object.keys(PR).filter((k) => PR[k].show).length >= 40, `every value the HUD / coach / spec rows may display for the c172 (${Object.keys(PR).filter((k) => PR[k].show).length}) traces to verified facts only; no needs_review, shared, model or solved value is marked to show ${[...badShow, ...unmarked.map((k) => "mark " + k)].slice(0, 4).join(" | ")}`);
  const KINDS = ["formula", "solve", "sourced", "shared"], badKind = Object.keys(PR).filter((k) => !KINDS.includes(PR[k].kind) || !Array.isArray(PR[k].in) || !PR[k].f || (PR[k].kind === "solve" && !PR[k].to)
    || PR[k].in.some((i) => !/^(fact|prov|shared|code|model|unit):/.test(i) || (i.startsWith("fact:") && !facts.has(i.slice(5)))) || (PR[k].kind === "sourced" && !PR[k].in.some((i) => i.startsWith("fact:") && facts.get(i.slice(5)).status === "needs_review")));
  ok(!badKind.length, `FPH_PROV.c172: each entry is formula / solve / sourced / shared with its inputs (existing facts, entries, airliner values, code, model, units) and formula text; solve says what it reproduces; sourced rests on a needs_review fact ${badKind.slice(0, 4).join(", ")}`);
  // shared values are the airliner values they name, read now
  const shBad = Object.keys(PR).filter((k) => PR[k].kind === "shared" && PR[k].in.length === 1 && PR[k].in[0].startsWith("shared:") && JSON.stringify(get(PR[k].in[0].slice(7))) !== JSON.stringify(PR[k].v));
  ok(!shBad.length && Object.keys(PR).some((k) => PR[k].in[0] === "shared:FE_PAR.b737"), `shared c172 values equal the airliner values they name (FPH_AC.b737.fin, …, FE_PAR.b737) ${shBad.join(", ")}`);

  // the solved stall: fphSpeeds gives the IM stall table's KCAS at the maximum weight per detent (flaps up, 10°, 30°)
  { const s = P.fphNew("c172", {}), want = ["0", "10", null, "30"].map((a) => (a === null ? null : facts.get(`speed.vs_kcas_flaps${a}`).value)), got = [0, 1, 2, 3].map((i) => P.fphSpeeds(s, i).vs1g);
    ok(Math.abs(s.mass - AC.mass) < 1e-9 && s.fuel === Math.min(P.FPH_FUEL.c172.std, 0.25 * s.mass) && want.every((v, i) => v === null || Math.abs(got[i] - v) < 1e-9),
      `fphNew("c172"): ${s.mass.toFixed(1)} kg with the c172's standard fuel; 1 g stall (fphSpeeds) = the stall table's KCAS: ${got.map((v) => v.toFixed(2)).join(" / ")} kt`); }
  // still refused: the fly tab does not start the c172 until D7 (A6 refusal in 186j)
  ok(/flyStart=function\(\)\{ if\(FLY\.opts&&FLY\.opts\.ac==="c172"\)\{ refuse\(\); return; \}/.test(fs.readFileSync(path.join(H.ROOT, "src/js/186j-x_c172_ac.js"), "utf8")), "the c172 stays behind the flyStart refusal (186j, until D7 makes it flyable)");

  // ---- 4. the propeller branch and the flags (D4): set only by FPH_AC.c172, so the airliners above stay bit-identical
  const FLAGS = ["prop", "noReverse", "fixedGear", "athr", "autoland", "alphaFloor"], Q = H.load(), C = Q.FPH_AC.c172, fv = (k) => facts.get(k).value;
  ok(AIR.every((k) => FLAGS.every((f) => Q.FPH_AC[k][f] === undefined)) && C.prop && C.noReverse === true && C.fixedGear === true && C.athr === false && C.autoland === false && C.alphaFloor === false,
    `the physics flags (${FLAGS.join(", ")}) are set by the c172 entry only; no airliner entry has one`);
  const rwy = () => { const s = Q.fphNew("c172", { pos: [0, C.hm - 0.12, 40], hdg: 0, flaps: C.takeoffFlaps }); s.parkBrake = true; return s; };
  const tick = (s, sec, pilot) => { for (let k = 0, N = Math.round(sec * 60); k < N; k++) { if (pilot) pilot(s, k / 60); H.appTick(Q, s); Q.fphUpdate(s, 1 / 60); } return s; };
  // static full-throttle RPM: parking brake set, throttle full for 30 s (the throttle spools as the jets' n1 does)
  { const s = tick(rwy(), 30, (s) => Q.fphSetLever(s, 1)), band = String(fv("engine.static_rpm")).split(/[–-]/).map(Number), r = s.rpm[0];
    ok(r >= band[0] && r <= band[1] && s.pw[0] > 0 && Math.abs(s.ff[0] - s.pw[0] * C.prop.bsfc) < 1e-15 && s.ground && Math.abs(s.p.z - 40) < 2,
      `static full-throttle RPM ${r.toFixed(1)} is inside the verified engine.static_rpm ${band.join("–")} (parking brake set); shaft power ${(s.pw[0] / 1000).toFixed(1)} kW, thrust ${s.pT[0].toFixed(0)} N, fuel flow = bsfc × power`);
    tick(s, 20, (s) => Q.fphSetLever(s, 0));
    console.log(`info idle RPM standing still ${s.rpm[0].toFixed(1)} (engine.idle_rpm ${fv("engine.idle_rpm")}, ${facts.get("engine.idle_rpm").status}: the m0 solve target)`); }
  // the flags at work
  { const s = rwy(); Q.fphSetLever(s, -1); const lev = s.lever; Q.fphSetGear(s, false); const g = Q.fphNew("c172", { pos: [0, 300, 0], ias: 90, gear: 0 });
    ok(lev === 0 && s.gearT === 1 && g.gear === 1 && g.gearT === 1, "noReverse: the lever stops at 0 on the ground (no reverse); fixedGear: gear up does nothing and a start with gear 0 has the gear down"); }
  { const s = Q.fphNew("c172", { pos: [0, 600, 0], ias: 90, n1: 0.6 }); Object.assign(s.ap, { on: true, athr: true, spd: 120, alt: 2000, vert: "ALT", lat: "HDG", hdg: 0 }); tick(s, 5);
    const lv = s.lever; s.ap.on = false; s.protect = true; tick(s, 12, (s) => { s.inp.p = 1; Q.fphSetLever(s, 0); });
    ok(lv === 0.6 && s.lever === 0 && !s.ev.floor, `athr:false: the autopilot leaves the throttle alone with A/THR on (lever ${lv}); alphaFloor:false: full back stick at idle neither sets ALPHA FLOOR nor moves the throttle`); }
  // a stopped engine: no power, no fuel, the propeller windmills (RPM from the airspeed) and gives no thrust: the glide polar holds its drag
  { const s = Q.fphNew("c172", { pos: [0, 900, 0], ias: 68, n1: 0.5 }); s.eng[0] = false; tick(s, 3);
    ok(s.pw[0] === 0 && s.ff[0] === 0 && s.pT[0] === 0 && s.rpm[0] > 0 && s.n1[0] < 0.5, `a stopped engine: shaft power 0, fuel flow 0, thrust 0 (the windmilling drag is in CD0), windmilling RPM ${s.rpm[0].toFixed(0)}`); }
  // fuel: the centre-line engine draws from both wing tanks alike; fphInfo gives the RPM (for the c172 only)
  { const s = tick(rwy(), 20, (s) => Q.fphSetLever(s, 1)), b = H.load().fphNew("b737", {});
    ok(s.fuelUsed > 0 && s.tank[0] === s.tank[2] && s.tank[1] === 0 && Q.fphInfo(s).rpm.length === 1 && !("rpm" in Q.fphInfo(b)), `the one engine on the centre line burns ${(s.fuelUsed * 1000).toFixed(0)} g from both wing tanks alike (no centre tank); fphInfo(s).rpm for the c172, none for an airliner`); }
}

console.log(fails ? `FLY PHYS FAILED: ${fails} of ${n}` : `FLY PHYS OK: ${n} checks (${((Date.now() - t0) / 1000).toFixed(1)} s)`); process.exit(fails ? 1 : 0);
