// node --test tests/sim/ : every load a breaker row names (data/cockpit-controls.json `loads`) is read by something the crew
// can see or hear (review of steps B1+B2: NAV 1 ENG did not stop the engine data, the E/M volt readings did not follow their
// sense lines, and six WARN loads had no consumer). Each load has a probe; pulling every breaker that carries it must change
// the probe. A load without any modelled consumer is named in NO_CONSUMER with the reason, so a new load cannot be forgotten.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { lightLevels } from "../../site/v2/flight/lights.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const C = J("data/cockpit-controls.json");
const AV = J("data/avionics.json");
const W = J("data/world.json");
const CB_ROWS = C.controls.filter((c) => c.group === "breakers" && Array.isArray(c.loads));
const HOME_APT = W.airports[0];
const HOME = HOME_APT.parking[0];
const PARKED = { tas_ms: 0, rho: 1.204, oat_c: 14, onGround: true, alt_ft: HOME_APT.elev_ft, hdg_deg: HOME.hdg, vs_fpm: 0, pitch_deg: 0, roll_deg: 0, x_m: HOME.pos[0], z_m: HOME.pos[1] };
const FLIGHT = { tas_ms: 110 * 0.514444, rho: 1.12, oat_c: 10, onGround: false, alt_ft: 3000, hdg_deg: 270, trk_deg: 270, gs_kt: 110, vs_fpm: 0, pitch_deg: 2, roll_deg: 0, x_m: 15000, z_m: 0 };

const make = (o = {}) => createSystems(P, { controls: C, variant: "2017-2022", seed: 1, start: "cold", avionics: AV, world: W, ...o });
function run(s, sec, env = PARKED, dt = 1 / 60) { for (let i = 0; i < Math.round(sec / dt); i++) s.step(dt, env); return s.out; }
const press = (s, id) => { s.press(id); s.release(id); };
const live = () => { const s = make({ start: "running", env: PARKED }); run(s, 0.5); return s; };
const air = () => { const s = make({ start: "air", env: FLIGHT }); run(s, 0.5, FLIGHT); return s; };
const sounds = (s, kind) => s.drainEvents().filter((e) => e.kind === "sound" && e.sound === kind && e.on).length;
const lit = (s) => lightLevels(s.sw, s.out);

// load -> { make, setup?, env?, probe(s) }: probe returns what the crew sees or hears (compared before and after)
const PROBE = {
  pfd: { probe: (s) => s.out.av.pfd.phase }, mfd: { probe: (s) => s.out.av.mfd.phase },
  com1: { probe: (s) => s.out.av.radio.com1.powered }, com2: { probe: (s) => s.out.av.radio.com2.powered },
  nav1: { probe: (s) => s.out.av.radio.nav1.powered }, nav2: { probe: (s) => s.out.av.radio.nav2.powered },
  xpdr: { probe: (s) => s.out.av.xpdr.mode }, audio: { probe: (s) => s.out.av.audio.powered },
  ap: { probe: (s) => s.out.av.ap.unavailable_why }, ahrs: { probe: (s) => s.out.av.ap.unavailable_why },
  dme: { probe: (s) => !!(s.out.av.nav.dme && s.out.av.nav.dme.powered) }, gps: { probe: (s) => s.out.av.nav.gps != null },
  // air data lost: the AFCS's altitude hold drops to pitch hold (CRG p19)
  adc: { make: air, env: FLIGHT, setup: (s) => { press(s, "afcs_fd"); press(s, "afcs_alt"); }, probe: (s) => s.out.ap.vmode },
  // the engine unit: the EIS strip's data (red X without it) and the annunciations from its sensors
  eng: { probe: (s) => [s.out.eis.valid, s.out.av.mfd.engine.valid] },
  ess_volts: { probe: (s) => s.out.eis.essV > 20 }, main_volts: { probe: (s) => s.out.eis.mainV > 20 },
  stby_ind_lts: { setup: (s) => s.set("dim_flood", 1), probe: (s) => lit(s).stby },
  panel_lts: { setup: (s) => { s.set("dim_panel", 1); s.set("dim_pedestal", 1); }, probe: (s) => [lit(s).panel, lit(s).ped] },
  map_lts: { setup: (s) => { s.set("nav_lights", "ON"); s.set("chart_light", 1); }, probe: (s) => lit(s).chart },
  // with the main battery off the standby battery feeds ESS through its breaker
  stby_batt: { setup: (s) => { s.set("stby_batt", "ARM"); s.set("master_bat", "OFF"); s.set("master_alt", "OFF"); }, probe: (s) => s.out.elec.stbyFeeding },
  fuel_pump: { setup: (s) => s.set("fuel_pump", "ON"), probe: (s) => s.out.pwr.fuelPump },
  beacon: { setup: (s) => s.set("beacon", "ON"), probe: (s) => s.out.pwr.lights.beacon },
  land: { setup: (s) => s.set("land", "ON"), probe: (s) => s.out.pwr.lights.land },
  taxi: { setup: (s) => s.set("taxi", "ON"), probe: (s) => s.out.pwr.lights.taxi },
  nav_lts: { setup: (s) => s.set("nav_lights", "ON"), probe: (s) => s.out.pwr.lights.nav },
  strobe: { setup: (s) => s.set("strobe", "ON"), probe: (s) => s.out.pwr.lights.strobe },
  pitot_heat: { setup: (s) => s.set("pitot_heat", "ON"), probe: (s) => s.out.pwr.pitotHeat },
  flaps: { probe: (s) => s.out.pwr.flapsMotor },
  outlet: { setup: (s) => s.set("outlet_12v", "PLUGGED"), probe: (s) => Math.round(s.out.elec.loadA * 10) },
  avn1: { probe: (s) => s.out.elec.avn1V > 20 }, avn2: { probe: (s) => s.out.elec.avn2V > 20 },
  alt_field: { probe: (s) => s.out.elec.altOnline },
  // the pitch trim servo (AUTOPILOT breaker): the manual electric trim moves the trim
  trim: { probe: (s) => { const t0 = s.out.trim; s.set("met_trim_a", "NOSE UP"); s.set("met_trim_b", "NOSE UP"); run(s, 0.5); s.set("met_trim_a", "OFF"); s.set("met_trim_b", "OFF"); return s.out.trim > t0; } },
  hobbs: { probe: (s) => { const h0 = s.out.eng.hobbs_h; run(s, 36); return s.out.eng.hobbs_h > h0; } },
  starter: { make: () => { const s = make(); s.set("master_bat", "ON"); run(s, 0.2); return s; },
    probe: (s) => { s.set("ignition", "START"); run(s, 0.3); const c = !!s.out.eng.cranking; s.set("ignition", "OFF"); run(s, 0.3); return c; } },
  // WARN: the PITCH TRIM annunciation and the autopilot disconnect horn (Supplement 3 p.S3-6, S3-11)
  ap_warn: { make: air, env: FLIGHT, probe: (s) => {
    const [force, delay] = P.v("sys.pitch_trim_annun");
    s.drainEvents(); press(s, "afcs_ap"); run(s, delay + 0.5, { ...FLIGHT, ap_elev: force + 0.1 });
    const pt = s.out.annun.includes("PITCH TRIM");
    press(s, "ap_disc"); run(s, 0.3, FLIGHT);
    return [pt, sounds(s, "ap_disconnect")];
  } },
  elt_warn: { setup: (s) => s.set("elt", "ON"), probe: (s) => !!s.out.lamps.elt },
  // the standby battery controller: its main-bus sense (lost: it connects the battery to ESS) and its power (charging)
  main_sense: { setup: (s) => s.set("stby_batt", "ARM"), probe: (s) => s.out.elec.stbyFeeding },
  stby_batt_ctl: { setup: (s) => s.set("stby_batt", "ARM"), probe: (s) => s.out.elec.stbyA >= 0 },
};
// loads with no modelled consumer, and why
const NO_CONSUMER = {
  stall_warn: "the stall warning horn is pneumatic (IM 7-62): nothing electrical of it is modelled",
  pfd_fans: "the display cooling fans: no equipment temperature is modelled",
  cabin_lts: "the cabin lights are in the overhead console, which is not in our cockpit",
};

test("every breaker load has a probe or a reason (no load is forgotten)", () => {
  const loads = new Set(CB_ROWS.flatMap((c) => c.loads));
  for (const l of loads) assert.ok(PROBE[l] || NO_CONSUMER[l], `load ${l}: no consumer probe and no reason`);
  for (const l of [...Object.keys(PROBE), ...Object.keys(NO_CONSUMER)]) assert.ok(loads.has(l), `${l} is not a load of any breaker`);
});

for (const [load, spec] of Object.entries(PROBE)) {
  test(`breaker load ${load}: pulling every breaker that carries it changes what the crew sees`, () => {
    const env = spec.env || PARKED;
    const s = (spec.make || live)();
    if (spec.setup) spec.setup(s);
    run(s, 0.5, env);
    const before = spec.probe(s);
    const cbs = CB_ROWS.filter((c) => c.loads.includes(load));
    for (const c of cbs) s.set(c.id, "OUT");
    run(s, 0.5, env);
    const after = spec.probe(s);
    assert.notDeepEqual(after, before, `${load} (${cbs.map((c) => c.id).join(", ")} OUT): ${JSON.stringify(before)} -> ${JSON.stringify(after)}`);
  });
}

test("NAV 1 ENG (both feeds) out: the engine unit stops; no engine data, no fuel counted, no sensor annunciations; back IN: all back", () => {
  const s = make({ start: "running", env: PARKED, fuel_gal: [2, 2] });
  run(s, P.v("annun.low_fuel_delay_s") + 2);
  assert.equal(s.out.eis.valid, true);
  assert.ok(s.out.annun.includes("LOW FUEL L"), "low fuel with the engine unit");
  assert.equal(s.out.av.mfd.engine.valid, true);
  const rem0 = s.out.av.mfd.engine.galRem;
  s.set("cb_ess_nav1_eng", "OUT");
  run(s, 1);
  assert.equal(s.out.eis.valid, true, "one feed is enough");
  s.set("cb_avn1_nav1_eng", "OUT");
  run(s, 1);
  const rem1 = s.out.av.mfd.engine.galRem;
  assert.equal(s.out.eis.valid, false, "both out: no engine data");
  assert.equal(s.out.pwr.eng, false);
  assert.equal(s.out.av.mfd.engine.valid, false);
  assert.equal(s.out.av.mfd.engine.egt_cyl, null, "no cylinder temperatures");
  for (const n of ["LOW FUEL L", "LOW FUEL R", "OIL PRESSURE", "LOW VACUUM"]) assert.ok(!s.out.annun.includes(n), `${n} needs the engine unit`);
  run(s, 30);
  assert.equal(s.out.av.mfd.engine.galRem, rem1, "the fuel totalizer counts nothing without fuel flow data");
  assert.ok(rem1 < rem0 || rem1 === rem0);
  assert.equal(s.out.eng.running, true, "the engine itself runs on");
  s.set("cb_avn1_nav1_eng", "IN");
  run(s, 1);
  assert.equal(s.out.eis.valid, true);
  assert.ok(s.out.annun.includes("LOW FUEL L"));
});

test("the bus volt readings follow their sense lines: E at NAV 1 ENG on ESS, M at WARN (IM 7-49)", () => {
  const s = live();
  const e0 = s.out.eis, el = s.out.elec;
  assert.ok(Math.abs(e0.mainV - el.mainV) < 1e-9 && Math.abs(e0.essV - el.essV) < 1e-9, "both read their bus");
  s.set("cb_ess_nav1_eng", "OUT"); run(s, 0.2);
  assert.equal(s.out.eis.essV, 0, "E reads 0 with its sense breaker out");
  assert.ok(s.out.eis.mainV > 20 && s.out.eis.valid, "M still read, the engine unit still on (its AVN 1 feed)");
  assert.ok(s.out.elec.essV > 20, "the bus itself is live");
  s.set("cb_ess_nav1_eng", "IN"); s.set("cb_xfeed_warn", "OUT"); run(s, 0.2);
  assert.equal(s.out.eis.mainV, 0, "M reads 0 with WARN out");
  assert.ok(s.out.eis.essV > 20);
});

test("WARN out with the standby battery armed: the controller loses its main-bus sense and its power (inferred, ق35)", () => {
  const s = make({ start: "running", env: PARKED });
  s.set("stby_batt", "ARM");
  run(s, 2);
  assert.equal(s.out.elec.stbyFeeding, false);
  assert.ok(!s.out.annun.includes("STBY BAT"));
  s.set("cb_xfeed_warn", "OUT"); run(s, 1);
  assert.equal(s.out.elec.stbyFeeding, true, "it reads the main bus as lost and feeds ESS");
  assert.ok(s.out.annun.includes("STBY BAT"));
  assert.ok(s.out.elec.stbyA < 0, "the standby battery discharges");
  s.set("stby_batt", "OFF"); run(s, 1);
  assert.equal(s.out.elec.stbyFeeding, false, "OFF disconnects it");
  s.set("stby_batt", "ARM"); s.set("cb_xfeed_warn", "IN"); run(s, 2);
  assert.equal(s.out.elec.stbyFeeding, false, "WARN back: the main bus feeds ESS again");
});

// review of B1+B2 (finding 12): a load fed from two breakers is an inference (ق25), so those rows cannot read as confirmed;
// and a row that carries the GPS must say so and cite where the IM puts a GPS receiver in each integrated avionics unit
test("a load fed by more than one breaker: every such row is confirmed:false with its reason; GPS rows say GPS and cite IM 7-63", () => {
  const rowsOf = new Map();
  for (const c of CB_ROWS) for (const l of c.loads) rowsOf.set(l, [...(rowsOf.get(l) || []), c]);
  const shared = new Set();
  for (const [, rows] of rowsOf) if (rows.length > 1) for (const c of rows) shared.add(c);
  assert.ok(shared.size >= 7, "the PFD, ADC/AHRS, NAV1 ENG twins and NAV 2 share loads");
  for (const c of shared) {
    assert.equal(c.confirmed, false, `${c.id} shares a load and must not read as confirmed`);
    assert.ok(typeof c.confirm_why === "string" && c.confirm_why.length > 40, `${c.id} says what is assumed`);
  }
  for (const c of CB_ROWS.filter((r) => r.loads.includes("gps"))) {
    assert.match(c.fn_en, /GPS/, `${c.id} fn_en names the GPS`);
    assert.match(c.fn_ar, /GPS/, `${c.id} fn_ar names the GPS`);
    assert.match(c.src, /p\.7-63 \(PDF 257\)/, `${c.id} cites IM 7-63`);
  }
});

test("NAV 2 out alone keeps the GPS (the other unit's receiver), loses NAV2; all three GPS breakers out lose it (ق25)", () => {
  const s = air();
  assert.ok(s.out.av.nav.gps != null && s.out.av.radio.nav2.powered);
  s.set("cb_avn2_nav2", "OUT"); run(s, 0.5, FLIGHT);
  assert.equal(s.out.av.radio.nav2.powered, false);
  assert.ok(s.out.av.nav.gps != null, "GPS stays on unit 1");
  s.set("cb_ess_nav1_eng", "OUT"); s.set("cb_avn1_nav1_eng", "OUT"); run(s, 0.5, FLIGHT);
  assert.equal(s.out.av.nav.gps, null, "no receiver left");
});
