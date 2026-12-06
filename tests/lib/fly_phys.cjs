// tests/lib/fly_phys.cjs — the flight physics of the legacy app, headless (no browser, no DOM): the REAL files of src/js that the
// physics needs, in src/manifest.txt order, in a node vm with node_modules/three (r128, the page's own three.min.js). Used by
// tests/fly_phys_test.js; any later test of the simulator can use it the same way.
//
//   const H = require("./lib/fly_phys.cjs");
//   const P = H.load();                    // a fresh vm with the physics files; P.FPH_AC, P.fphScenario, … (any top-level name, read live)
//   const r = H.run(P, "b737", "takeoff"); // 60 s at the app's fixed 60 Hz step, a sample every 1 s: {key, scn, s, rows}
//   H.encode(r.rows)                       // the snapshot text of the rows (exact: see encode)
//
// What a run does, tick by tick (1/60 s, as flyFrame in 168-p8f~per-frame.js):
//   1. the scripted pilot of the scenario (KEY_PILOTS[key][scn] when the aircraft has its own, else PILOTS[scn]) sets the stick,
//      rudder, lever, flaps, gear and autopilot through the same fields and setters the overlay uses (fphSetLever, fphSetFlaps,
//      fphSetGear, s.inp, s.ap: see flyAction in 166-p8f~overlay.js);
//   2. appTick: the two lines of flyInputs (168:10,13) that change the physics state: the brakes follow the parking brake, and the
//      scenario's engine failure (s.failAt) happens when the IAS reaches it, or (failAt.agl, the c172's) when the aircraft, airborne,
//      climbs through that height (m);
//   3. fphUpdate(s, 1/60) (161-p8p.js), which sub-steps at 90 Hz.
// Turbulence is off in every scenario (o.turb unset), so nothing calls Math.random and a run is deterministic.
//
// load(opts) options:
//   files   the src/js files to run, in this order (default: physFiles(), the manifest lines matching PHYS_FILES); relative to the root,
//           or absolute (an older copy of a file, e.g. from git show)
//   three   false = run without three.js (only the top level then works: the files must not throw while loading)
//   stubs   extra globals for the vm (e.g. a localStorage stub when a test also loads a UI file)
'use strict';
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "../..");

// the files of the physics: 161-p8p.js (FPH_AC, the model, the scenarios, the fuel) and the generated Cessna 172 flight data that
// tools/legacy/c172_gen.mjs --target flight writes right after it (161b-x_fly_c172.gen.js, once it is in the manifest)
const PHYS_FILES = [/^js\/161-p8p\.js$/, /^js\/161b-x_fly_c172\.gen\.js$/];
const manifest = (root = ROOT) => fs.readFileSync(path.join(root, "src/manifest.txt"), "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
const physFiles = (root = ROOT) => manifest(root).filter((f) => PHYS_FILES.some((re) => re.test(f))).map((f) => "src/" + f);

function load(opts = {}) {
  const root = opts.root || ROOT, files = opts.files || physFiles(root);
  const ctx = { console, ...(opts.stubs || {}) }; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
  if (opts.three !== false) vm.runInContext(fs.readFileSync(path.join(root, "node_modules/three/build/three.min.js"), "utf8"), ctx, { filename: "three.min.js" });
  for (const f of files) vm.runInContext(fs.readFileSync(path.isAbsolute(f) ? f : path.join(root, f), "utf8"), ctx, { filename: f });
  // top-level const/let/function names of the scripts are not properties of the vm's global object: read them by name
  const cache = new Map();
  const meta = { __ctx: ctx, files };
  const P = new Proxy({}, { get(_, k) { if (typeof k !== "string") return undefined; if (k in meta) return meta[k]; if (!cache.has(k)) cache.set(k, vm.runInContext(`typeof ${k}==="undefined"?undefined:${k}`, ctx)); return cache.get(k); },
    has(_, k) { return typeof k === "string" && vm.runInContext(`typeof ${k}!=="undefined"`, ctx); } });
  return P;
}
const evalIn = (P, code) => vm.runInContext(code, P.__ctx);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// the two lines of flyInputs (168-p8f~per-frame.js:10,13) that change the physics state
function appTick(P, s) {
  if (s.parkBrake) s.brake = 1;
  if (s.failAt && !s.failDone && (s.failAt.agl !== undefined ? !s.ground && s.last.agl >= s.failAt.agl : P.fphInfo(s).ias >= s.failAt.ias)) { s.eng[s.failAt.eng] = false; s.failDone = true; }
}
// rudder that holds runway heading 000 and the centre line (an engine failure yaws the aircraft); inp.y > 0 yaws right
const rudderHold = (P, s, i) => clamp(-P.fphAng(i.hdg) * 0.5 - s.p.x * 0.02, -1, 1);
// takeoff: brakes off after 1 s, full thrust, at VR a firm pull (70 % stick) until the wheels leave, then towards 10° pitch, gear up
// above 50 ft
function takeoffPilot(P, s, t) {
  const i = P.fphInfo(s), vr = P.fphSpeeds(s).vr;
  if (t >= 1) { s.parkBrake = false; s.brake = 0; P.fphSetLever(s, 1); }
  s.inp.p = s.ground ? (i.ias >= vr ? 0.7 : 0) : clamp((10 - i.pitch) * 0.08, -0.3, 0.6); s.inp.r = 0; s.inp.y = rudderHold(P, s, i);
  if (!s.ground && i.agl > 50 && s.gearT > 0.5) P.fphSetGear(s, false);
}
// actions with the overlay's semantics (flyAction, 166-p8f~overlay.js:166-172)
const ACT = {
  appr: (P, s) => { s.ap.appr = !s.ap.appr; if (!s.ap.appr) { s.ap.lat = "HDG"; s.ap.vert = "ALT"; } },
  hdg: (P, s, d) => { s.ap.on = true; s.ap.hdg = (s.ap.hdg + d * 10 + 360) % 360; s.ap.lat = "HDG"; s.ap.appr = false; },
  alt: (P, s, d, step = 1000) => { s.ap.on = true; s.ap.alt = P.fphApAlt(s, s.ap.alt + d * step).v; s.ap.vert = "ALT"; s.ap.appr = false; },   // step 1000 = with Shift, 100 without
  spd: (P, s, d) => { s.ap.on = true; s.ap.spd = Math.max(110, Math.min(380, s.ap.spd + d * 5)); s.ap.athr = true; },
};
// a pilot that runs a timetable of actions [time s, fn] once each
const timetable = (list) => { const done = new Set(); return (P, s, t) => { list.forEach(([at, fn], k) => { if (t >= at && !done.has(k)) { done.add(k); fn(P, s); } }); }; };
const PILOTS = {
  takeoff: () => takeoffPilot,
  engineout: () => takeoffPilot,
  // the scenario starts on autopilot with auto-thrust at 2000 ft: arm APPR (localizer and glide slope), then flaps and gear in steps
  approach: () => timetable([[0, (P, s) => ACT.appr(P, s)], [5, (P, s) => P.fphSetFlaps(s, 2)], [15, (P, s) => P.fphSetGear(s, true)],
    [25, (P, s) => P.fphSetFlaps(s, 3)], [35, (P, s) => P.fphSetFlaps(s, s.A.apprFlaps)]]),
  // the scenario starts on autopilot in level flight: turn 30° right, climb 1000 ft, then 10 kt faster
  cruise: () => timetable([[10, (P, s) => { for (let k = 0; k < 3; k++) ACT.hdg(P, s, 1); }], [25, (P, s) => ACT.alt(P, s, 1)], [45, (P, s) => { ACT.spd(P, s, 1); ACT.spd(P, s, 1); }]]),
};

// the Cessna 172's own pilots (its scenarios start differently: 161-p8p.js fphScenarioOwn). Gains and times are the test pilot's, not
// the aircraft's; the speeds come from the aircraft (fphSpeeds: vr = 1.2 × the 1 g stall speed, v2 = its Vy; A.vcas.efUp / efDn; scn.approach.n1).
const pitchTo = (i, th) => clamp((th - i.pitch) * 0.08, -0.3, 0.6);
// takeoff: brakes off after 1 s, full throttle, at VR a firm pull until the wheels leave, then the climb speed v2 held by pitch (at
// least 5° below 50 ft, so it does not settle back), flaps up above 200 ft; fixed gear
function c172Climb(P, s, t) {
  const i = P.fphInfo(s), sp = P.fphSpeeds(s);
  if (t >= 1) { s.parkBrake = false; s.brake = 0; P.fphSetLever(s, 1); }
  s.inp.p = s.ground ? (i.ias >= sp.vr ? 0.7 : 0) : pitchTo(i, clamp(7 + 0.8 * (i.ias - sp.v2), i.agl < 50 ? 5 : 0, 12)); s.inp.r = 0; s.inp.y = rudderHold(P, s, i);
  if (!s.ground && i.agl > 200 && s.flapsT > 0) P.fphSetFlaps(s, 0);
}
// engine failure after takeoff: until it comes, the takeoff; then throttle closed, the engine-failure glide speed for the flaps it has
// (A.vcas.efDn with flaps down, efUp with flaps up) held by pitch, a flare below 20 ft, straight ahead, brakes on the ground
function c172EngineOut(P, s, t) {
  if (!s.failDone) return c172Climb(P, s, t);
  const i = P.fphInfo(s); P.fphSetLever(s, 0); s.inp.r = 0; s.inp.y = rudderHold(P, s, i);
  if (s.ground) { s.inp.p = 0; s.brake = 1; return; }
  s.inp.p = pitchTo(i, i.agl < 20 ? 5 : clamp(-3 + 0.8 * (i.ias - (s.flapsT > 0 ? s.A.vcas.efDn : s.A.vcas.efUp)), -10, 8));
}
const KEY_PILOTS = { c172: {
  takeoff: () => c172Climb,
  engineout: () => c172EngineOut,
  // the scenario starts on the glide path on autopilot without auto-thrust, flaps full: arm APPR, and the throttle holds vref from the
  // scenario's own setting
  approach: () => { const tt = timetable([[0, (P, s) => ACT.appr(P, s)]]);
    return (P, s, t) => { tt(P, s, t); P.fphSetLever(s, clamp(s.A.scn.approach.n1 + 0.04 * (P.fphSpeeds(s).vref - P.fphInfo(s).ias), 0, 1)); }; },
  // the scenario starts on autopilot in level flight: turn 30° right, then climb 300 ft (three steps without Shift) at full throttle
  cruise: () => timetable([[10, (P, s) => { for (let k = 0; k < 3; k++) ACT.hdg(P, s, 1); }], [25, (P, s) => { for (let k = 0; k < 3; k++) ACT.alt(P, s, 1, 100); P.fphSetLever(s, 1); }]]),
} };

// one sample of the state: every field the physics integrates or decides, engine arrays whole
const FIELDS = ["t", "p[x,y,z]", "v[x,y,z]", "q[x,y,z,w]", "mass", "fuel", "tank[L,C,R]", "fuelUsed", "zfm", "flaps", "flapsT", "gear", "gearT", "spoil", "lever", "brake", "parkBrake", "ground", "mains",
  "n1[]", "eng[]", "ff[]", "flame[]", "ap[on,athr,lat,vert,appr,alt,hdg,spd,vs]", "last[alpha,gamma,nz,agl,beta]", "ev[stall,floor,overspeed,flapWarn,gearWarn,tail,ceiling,crash]", "failDone", "prevIas"];
const b = (x) => (x ? 1 : 0);
function sample(s, t) {
  const ap = s.ap, L = s.last, E = s.ev;
  return [t, [s.p.x, s.p.y, s.p.z], [s.v.x, s.v.y, s.v.z], [s.q.x, s.q.y, s.q.z, s.q.w], s.mass, s.fuel, s.tank.slice(), s.fuelUsed, s.zfm, s.flaps, s.flapsT, s.gear, s.gearT, s.spoil, s.lever, s.brake, b(s.parkBrake), b(s.ground), b(s.mains),
    s.n1.slice(), s.eng.map(b), s.ff.slice(), s.flame.slice(), [b(ap.on), b(ap.athr), ap.lat, ap.vert, b(ap.appr), ap.alt, ap.hdg, ap.spd, ap.vs], [L.alpha, L.gamma, L.nz, L.agl, L.beta],
    [b(E.stall), b(E.floor), b(E.overspeed), b(E.flapWarn), b(E.gearWarn), b(E.tail), b(E.ceiling), E.crash || 0], b(s.failDone), s.prevIas];
}

// run one scenario: sec seconds at 60 Hz, a row every `every` seconds (row 0 = the start state)
function run(P, key, scn, opts = {}) {
  const sec = opts.sec || 60, every = opts.every || 1, HZ = 60, own = KEY_PILOTS[key] && KEY_PILOTS[key][scn],
    pilot = opts.pilot || (own ? own() : PILOTS[scn] ? PILOTS[scn]() : () => {});
  const s = P.fphScenario(key, scn, opts.o || {}), rows = [sample(s, 0)], N = Math.round(sec * HZ), K = Math.round(every * HZ);
  for (let k = 1; k <= N; k++) { pilot(P, s, (k - 1) / HZ); appTick(P, s); P.fphUpdate(s, 1 / HZ); if (k % K === 0) rows.push(sample(s, k / HZ)); }
  return { key, scn, s, rows };
}

// exact text of a value: JSON writes every finite double as its shortest round-trip form (parsing it back gives the same bits), so
// comparing the texts is comparing the bits. JSON cannot hold -0, NaN or ±Infinity: those become the strings "-0", "NaN", "Infinity",
// "-Infinity", so they are compared exactly too (an epsilon of 0).
const exact = (v) => (typeof v === "number" ? (Object.is(v, -0) ? "-0" : Number.isFinite(v) ? v : String(v)) : Array.isArray(v) ? v.map(exact) : v);
const encodeRow = (row) => JSON.stringify(exact(row));
const encode = (rows) => rows.map(encodeRow);

// ---- coverage runs of the airliners (tests/fly_phys_cover.json): the paths of 161-p8p.js the 12 snapshot runs never reach, flown
// longer: the landing rollout with reverse thrust, brakes and spoilers; a dive past Mmo / Vmo; the slow flight into the alpha floor and
// then the unprotected stall; a flameout on an empty tank; the gate (engines started, brakes off, a taxi with rudder); an offset approach
// in a crosswind. Every tick is hashed (sha1 of its sample row), and a row is kept every 10 s.
const crypto = require("crypto");
// the gate scenario needs the layout's gate pose (126-x_fly_gate, not loaded here): the same stub in every tree
const GATE_STUB = "function fkGatePose(key,L){ const A=FPH_AC[key]; return {pos:[30-A.cgX*0.1,A.hm-0.12,-500],hdg:270}; }";
const COVER_PILOTS = {
  // the approach pilot, then on the ground: autopilot off, full reverse, brakes and spoilers, rudder on the centre line
  rollout: () => { const tt = PILOTS.approach(); return (P, s, t) => { tt(P, s, t); if (s.ground && t > 40) { s.ap.on = false; P.fphSetLever(s, -1); s.brake = 1; s.spoilT = 1; s.inp.y = rudderHold(P, s, P.fphInfo(s)); } }; },
  // autopilot turns, a climb and a 1500 fpm descent; then by hand at full thrust 8° nose down past Mmo / Vmo; then a full pull with a
  // roll, the protection off after 160 s and the thrust at idle
  dive: () => { const tt = timetable([[10, (P, s) => { s.ap.hdg = 120; }], [25, (P, s) => { s.ap.alt += 2000; }], [50, (P, s) => { s.ap.vert = "VS"; s.ap.vs = -1500; }], [80, (P, s) => { s.ap.on = false; s.ap.athr = false; }]]);
    return (P, s, t) => { tt(P, s, t); const i = P.fphInfo(s);
      if (t >= 80 && t < 130) { P.fphSetLever(s, 1); s.inp.p = clamp((-8 - i.pitch) * 0.1, -0.5, 0.5); }
      if (t >= 130) { s.protect = t < 160; P.fphSetLever(s, t < 160 ? 0.3 : 0); s.inp.p = 1; s.inp.r = 0.3; } }; },
  // the approach by hand at idle: a full pull with the protection on (alpha floor) for 40 s, then off with a little thrust and a roll
  slow: () => (P, s, t) => { s.ap.on = false; s.ap.athr = false; s.protect = t < 40; P.fphSetLever(s, t < 40 ? 0 : 0.2); s.inp.p = 1; s.inp.r = t > 50 ? 0.5 : 0; },
  // the cruise scenario's autopilot timetable (PILOTS.cruise) on 40 kg of fuel: the engines flame out
  lowfuel: () => PILOTS.cruise(),
  // the gate: engines on and brakes off at 2 s, then 30 % thrust and the rudder swinging
  gate: () => (P, s, t) => { if (t >= 2 && !s.__on) { s.__on = true; s.eng.fill(true); s.parkBrake = false; s.brake = 0; } if (t >= 2) { P.fphSetLever(s, 0.3); s.inp.y = Math.sin(t / 7); } },
};
// [key, scenario, seconds, pilot, scenario options, setup]: setup "lowfuel" sets the fuel to 40 kg (zero-fuel mass kept), "wind" an 8 m/s
// crosswind with a 4 m/s headwind
const COVER_RUNS = ["a380", "b737", "b747"].flatMap((k) => [[k, "approach", 300, "rollout", {}], [k, "cruise", 200, "dive", {}], [k, "approach", 90, "slow", {}],
  [k, "cruise", 120, "lowfuel", {}, "lowfuel"], [k, "gate", 80, "gate", { L: {} }], [k, "approach", 200, "rollout", { offset: 300 }, "wind"]]);
const coverName = (r) => `${r[0]}/${r[1]}/${r[3]}${r[5] ? "+" + r[5] : ""}`;
// one coverage run in P (a vm made by load(), with GATE_STUB evaluated): {rows (every 10 s), digest (every tick), hit (what it reached)}
function cover(P, r) {
  const [key, scn, sec, pil, o, setup] = r, HZ = 60, N = sec * HZ, pilot = COVER_PILOTS[pil]();
  const s = P.fphScenario(key, scn, JSON.parse(JSON.stringify(o)));
  if (setup === "lowfuel") { P.fphFuelSet(s, 40); s.zfm = s.mass - s.fuel; }
  if (setup === "wind") s.wind.set(8, 0, -4);
  const h = crypto.createHash("sha1"), rows = [encodeRow(sample(s, 0))], hit = { reverse: 0, spoilers: 0, brakes: 0, mach: 0, overspeed: 0, floor: 0, stall: 0, flameout: 0, taxi: 0, touch: 0 };
  h.update(rows[0]);
  for (let k = 1; k <= N; k++) { pilot(P, s, (k - 1) / HZ); appTick(P, s); P.fphUpdate(s, 1 / HZ); const row = encodeRow(sample(s, k / HZ)); h.update(row); if (k % (10 * HZ) === 0) rows.push(row);
    const i = P.fphInfo(s); hit.reverse += s.ground && s.lever < 0 && s.n1[0] > 0.05; hit.spoilers += s.ground && s.spoil > 0.5; hit.brakes += s.ground && s.brake > 0.5 && i.gs > 5; hit.mach += i.mach > s.A.Mmo;
    hit.overspeed += !!s.ev.overspeed; hit.floor += !!s.ev.floor; hit.stall += !!s.ev.stall && !s.protect; hit.flameout += s.flame.some((f) => f); hit.taxi += !!s.taxi && i.gs > 2; hit.touch += !!s.ev.touch; }
  return { rows, digest: h.digest("hex"), hit };
}

module.exports = { ROOT, PHYS_FILES, manifest, physFiles, load, evalIn, run, sample, FIELDS, PILOTS, KEY_PILOTS, ACT, appTick, encode, encodeRow, exact, GATE_STUB, COVER_PILOTS, COVER_RUNS, coverName, cover };
