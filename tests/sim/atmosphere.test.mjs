// node --test tests/sim/ : sim/atmosphere.js, the standard atmosphere, a nonstandard day and the air-data relations.
// The reference numbers are the ones read in this session: the "Properties of standard atmosphere" table of the PHAK
// (FAA-H-8083-25B, Figure 4-3, p.4-3), its lapse-rate sentences (p.4-3), its density-altitude example (p.4-5) and its TAS
// rule of thumb (ch.8 p.8-9). The rest are consequences of the physics the module claims (hydrostatic balance, inverses).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as A from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);

// PHAK Figure 4-3: altitude (ft), pressure ("Hg), temperature (°C), as printed
const PHAK_4_3 = [
  [0, 29.92, 15.0], [1000, 28.86, 13.0], [2000, 27.82, 11.0], [3000, 26.82, 9.1], [4000, 25.84, 7.1], [5000, 24.89, 5.1],
  [6000, 23.98, 3.1], [7000, 23.09, 1.1], [8000, 22.22, -0.9], [9000, 21.38, -2.8], [10000, 20.57, -4.8], [11000, 19.79, -6.8],
  [12000, 19.02, -8.8], [13000, 18.29, -10.8], [14000, 17.57, -12.7], [15000, 16.88, -14.7], [16000, 16.21, -16.7],
  [17000, 15.56, -18.7], [18000, 14.94, -20.7], [19000, 14.33, -22.6], [20000, 13.74, -24.6],
];

test("the module is pure: no imports, no DOM, no time, no randomness", () => {
  const code = fs.readFileSync(ROOT + "sim/atmosphere.js", "utf8");
  assert.ok(!/^\s*import\s/m.test(code), "no import");
  for (const bad of ["Math.random", "Date.now", "document.", "window.", "THREE", "require(", "fetch("]) assert.ok(!code.includes(bad), bad);
});

test("constants: the ISA definitions and the ones derived from them", () => {
  assert.equal(A.T0, 288.15); assert.equal(A.P0, 101325); assert.equal(A.L_TROP, 0.0065); assert.equal(A.G0, 9.80665);
  assert.equal(A.T0_C, 15); assert.equal(A.C_K, 273.15);
  near(A.EXP_P, A.G0 / (A.R_AIR * A.L_TROP), 1e-5, "EXP_P = g0/(R·L) to six figures");
  assert.equal(A.EXP_P - 1, 4.25588, "the density exponent the old modes.js wrote is EXP_P − 1 exactly");
  near(A.RHO0, 1.225, 1e-7, "sea-level density");
  near(A.A0, 340.294, 1e-3, "sea-level speed of sound");
  near(A.STD_INHG * A.INHG_PA, A.P0, 1e-9, "29.92126 inHg is P0");
  near(A.KT, 0.514444, 1e-6, "knot"); assert.equal(A.FT, 0.3048); assert.equal(A.LB, 0.45359237);
});

test("PHAK Figure 4-3: pressure and temperature at every printed altitude, sea level to 20 000 ft", () => {
  // The table is printed to 0.01 "Hg and 0.1 °C, and some rows are cut rather than rounded (20 000 ft: 13.74 where the
  // formula gives 13.750), so the pressure check allows one unit of the last printed digit.
  for (const [ft, inhg, c] of PHAK_4_3) {
    near(A.pressureAt(ft * A.FT) / A.INHG_PA, inhg, 0.0102, `pressure at ${ft} ft`);
    near(A.isaTempC(ft), c, 0.0505, `temperature at ${ft} ft`);
    const a = A.air(ft * A.FT);
    near(a.p / A.INHG_PA, inhg, 0.0102, `air() pressure at ${ft} ft`);
    near(a.oat_c, c, 0.0505, `air() temperature at ${ft} ft`);
    near(a.palt_ft, ft, 1e-9, `standard day: pressure altitude = height at ${ft} ft`);
  }
});

test("PHAK p.4-3: about 2 °C and about 1 \"Hg per 1000 ft, up to 10 000 ft", () => {
  for (let ft = 0; ft < 10000; ft += 1000) {
    near(A.isaTempC(ft) - A.isaTempC(ft + 1000), 2, 0.05, `lapse ${ft}`);
    const dp = (A.pressureAt(ft * A.FT) - A.pressureAt((ft + 1000) * A.FT)) / A.INHG_PA;
    assert.ok(dp > 0.75 && dp < 1.1, `pressure drop ${ft}-${ft + 1000}: ${dp}`);
  }
});

test("the old modes.js helpers, the same bits", () => {
  const oldT = (altFt) => 15 - 0.0065 * Math.min(11000, Math.max(-500, (Number(altFt) || 0) * 0.3048));
  const oldS = (altFt) => Math.pow((oldT(altFt) + 273.15) / 288.15, 4.25588);
  for (const ft of [-3000, -1640.42, -100, 0, 1, 512.7, 1000, 4321.5, 8000, 12000, 36089.24, 40000, "x", null, undefined]) {
    assert.equal(A.isaTempC(ft), oldT(ft), `isaTempC(${ft})`);
    assert.equal(A.isaSigma(ft), oldS(ft), `isaSigma(${ft})`);
  }
  near(A.isaSigma(5000), A.air(5000 * A.FT).sigma, 1e-6, "isaSigma is the standard-day density ratio");
});

test("pressureAt and paltOf are inverses, clamped to the model's range", () => {
  for (const h of [-500, -200, 0, 300, 1500, 3048, 6000, 11000]) near(A.paltOf(A.pressureAt(h)), h, 1e-7, `h ${h}`);
  assert.equal(A.pressureAt(20000), A.pressureAt(A.H_TROP));
  assert.equal(A.pressureAt(-9000), A.pressureAt(A.H_MIN));
  near(A.pressureAt(A.H_TROP) / (A.T0 - A.L_TROP * A.H_TROP), A.pressureAt(A.H_TROP) / 216.65, 1e-12, "216.65 K at the tropopause");
  assert.equal(A.paltOf(0), A.H_TROP); assert.equal(A.paltOf(1e9), A.H_MIN);
});

test("hydrostatic: dp/dh = −ρ·g0 on a standard day, with an altimeter setting, and with an ISA deviation", () => {
  const days = [{}, { qnh_inhg: 30.42, ref_m: 200 }, { qnh_hpa: 990, isa_dev_c: 25 }, { qnh_inhg: 29.5, ref_m: 600, isa_dev_c: -20 }];
  for (const wx of days) {
    for (const h of [0, 250, 900, 2400, 5000]) {
      const d = 0.5, a = A.air(h, wx);
      const dpdh = (A.air(h + d, wx).p - A.air(h - d, wx).p) / (2 * d);
      near(dpdh / (-a.rho * A.G0), 1, 2e-6, `${JSON.stringify(wx)} h ${h}`);
      near(a.p / (a.rho * A.R_AIR * a.T), 1, 1e-12, "ideal gas");
    }
  }
});

test("QNH: the altimeter set to it reads the station elevation at the station, on any day", () => {
  for (const [elevFt, qnh, dev] of [[0, 29.92126, 0], [1200, 30.42, 0], [1200, 29.42, 15], [5355, 30.1, -10], [-50, 31.0, 30]]) {
    const a = A.air(elevFt * A.FT, { qnh_inhg: qnh, ref_m: elevFt * A.FT, isa_dev_c: dev });
    near(A.indicatedAlt(a.palt_ft, qnh), elevFt, 1e-6, `elev ${elevFt} qnh ${qnh} dev ${dev}`);
    near(a.palt_ft, A.pressureAlt(elevFt, qnh), 1e-6, "air() and pressureAlt agree at the station");
    near(a.isa_dev_c, dev, 0, "dev"); near(a.oat_c, A.isaTempC(a.palt_ft) + dev, 1e-9, "OAT = ISA + dev at the pressure altitude");
  }
  // a higher setting is a higher pressure: the pressure altitude is below the elevation (about 1000 ft per "Hg)
  const lo = A.pressureAlt(1000, 30.92), hi = A.pressureAlt(1000, 28.92);
  assert.ok(lo < 1000 && hi > 1000);
  near(1000 - lo, 1000 * (30.92 - 29.92126), 120, "about 1000 ft per \"Hg"); near(hi - 1000, 1000 * (29.92126 - 28.92), 120, "about 1000 ft per \"Hg");
  // in hPa and in inHg the same day
  near(A.air(300, { qnh_hpa: 1020, ref_m: 100 }).p, A.air(300, { qnh_inhg: 1020 * A.HPA_PA / A.INHG_PA, ref_m: 100 }).p, 1e-9, "hPa = inHg");
});

test("indicatedAlt and pressureAlt are inverses; the standard setting reads the pressure altitude", () => {
  for (const pa of [-300, 0, 1500, 4500.5, 9000, 14000]) {
    near(A.indicatedAlt(pa, A.STD_INHG), pa, 1e-9, `std ${pa}`);
    for (const b of [28.5, 29.92, 30.6]) near(A.pressureAlt(A.indicatedAlt(pa, b), b), pa, 1e-7, `${pa} ${b}`);
  }
  assert.equal(A.indicatedAlt(1234, 0), 1234); assert.equal(A.indicatedAlt(1234, "x"), 1234);
  assert.equal(A.pressureAlt(800, null), 800); assert.equal(A.pressureAlt("y", 29.92), A.pressureAlt(0, 29.92));
});

test("a warm column is taller: above the station the altimeter under-reads on a hot day and over-reads on a cold one", () => {
  const wx = (dev) => ({ qnh_inhg: 30.0, ref_m: 300, isa_dev_c: dev });
  const hot = A.air(3300, wx(20)), std = A.air(3300, wx(0)), cold = A.air(3300, wx(-20));
  assert.ok(hot.palt_m < std.palt_m && std.palt_m < cold.palt_m);
  // the rule of the column: ΔH_true ≈ ΔH_pressure · T/T_isa (here 3000 m and about ±7 %)
  const dPa = (x) => x.palt_m - A.air(300, wx(0)).palt_m;
  near(3000 / dPa(hot), 1 + 20 / (A.T0 - A.L_TROP * (hot.palt_m + A.air(300, wx(20)).palt_m) / 2), 2e-3, "hot");
  near(3000 / dPa(cold), 1 - 20 / (A.T0 - A.L_TROP * (cold.palt_m + A.air(300, wx(-20)).palt_m) / 2), 2e-3, "cold");
});

test("an OAT at the station gives the same day as the ISA deviation it implies", () => {
  const ref = 1500 * A.FT;
  const a = A.air(ref, { qnh_inhg: 30.12, ref_m: ref, oat_ref_c: 31 });
  near(a.oat_c, 31, 1e-9, "the station OAT");
  const b = A.air(2500, { qnh_inhg: 30.12, ref_m: ref, isa_dev_c: a.isa_dev_c });
  const c = A.air(2500, { qnh_inhg: 30.12, ref_m: ref, oat_ref_c: 31 });
  assert.deepEqual(c, b);
});

test("density altitude: the standard-day height with the same density; PHAK p.4-5 example (dry air)", () => {
  for (const h of [0, 1000, 3000]) near(A.air(h).dalt_ft, h / A.FT, 1e-6, `standard day ${h}`);
  for (const dev of [-15, 10, 30]) {
    const a = A.air(1500, { isa_dev_c: dev });
    near(A.air(a.dalt_ft * A.FT).rho, a.rho, 1e-9, `dev ${dev}`);
    assert.ok(dev > 0 ? a.dalt_ft > a.palt_ft : a.dalt_ft < a.palt_ft);
  }
  // PHAK p.4-5: 22.22 "Hg station pressure (8000 ft), 80 °F and dew point 75 °F give 11 564 ft; "with no humidity, the
  // density altitude would be almost 500 feet lower". The model is dry air: it must land about 500 ft under 11 564.
  const palt = A.paltOf(22.22 * A.INHG_PA);
  const oat = (80 - 32) * 5 / 9;
  const setting = A.STD_INHG * Math.pow((1 - palt / A.FT / 145442.16) / (1 - 8000 / 145442.16), A.EXP_P);  // reads 8000 ft there
  const a = A.air(8000 * A.FT, { qnh_inhg: setting, ref_m: 8000 * A.FT, oat_ref_c: oat });
  near(a.p / A.INHG_PA, 22.22, 1e-6, "station pressure"); near(a.oat_c, oat, 1e-9, "80 °F");
  const below = 11564 - a.dalt_ft;
  assert.ok(below > 400 && below < 650, `dry density altitude ${a.dalt_ft.toFixed(0)} ft, ${below.toFixed(0)} ft under 11 564`);
  near(A.densityAltFt(a.sigma), a.dalt_ft, 0, "densityAltFt");
});

test("air data: CAS = TAS at sea level on a standard day; the inverses; the incompressible limit", () => {
  const sl = A.air(0);
  for (const v of [1, 30, 60, 90]) near(A.casFromTas(v, sl), v, 1e-9, `sea level ${v}`);
  for (const [h, wx] of [[0, {}], [2438.4, {}], [1500, { isa_dev_c: 25, qnh_inhg: 29.6 }], [3500, { isa_dev_c: -15 }]]) {
    const a = A.air(h, wx);
    for (const tas of [5, 40, 65, 85]) {
      const cas = A.casFromTas(tas, a);
      near(A.tasFromCas(cas, a), tas, 1e-9, `inverse h ${h} tas ${tas}`);
      near(cas, A.casFromQc(A.qcFromTas(tas, a)), 0, "casFromTas = casFromQc ∘ qcFromTas");
      // qc = ½ρV²·(1 + M²/4 + M⁴/40 + …): the isentropic series
      const M = tas / a.a, q = 0.5 * a.rho * tas * tas;
      near(A.qcFromTas(tas, a) / q, 1 + M * M / 4 + M ** 4 / 40, 1e-6, `series h ${h} tas ${tas}`);
      near(cas / (tas * Math.sqrt(a.sigma)), 1, 6e-3, "CAS ≈ EAS = TAS·√σ at these speeds");
    }
  }
  assert.equal(A.casFromTas(-40, sl), A.casFromTas(40, sl), "the pitot reads the same either way (no sign)");
  assert.equal(A.casFromQc(0), 0); assert.equal(A.casFromQc(-5), 0); assert.equal(A.tasFromCas(0, sl), 0); assert.equal(A.tasFromCas(-3, sl), 0);
});

test("PHAK p.8-9: TAS is about CAS plus 2 % per 1000 ft (a rule of thumb, within 4 %)", () => {
  for (const ft of [2000, 4000, 6000, 8000, 10000]) {
    const a = A.air(ft * A.FT), cas = 100 * A.KT;
    const tas = A.tasFromCas(cas, a), rule = cas * (1 + 0.02 * ft / 1000);
    assert.ok(tas > cas, `TAS above CAS at ${ft}`);
    near(tas / rule, 1, 0.04, `rule of thumb at ${ft} ft`);
  }
});

test("no NaN or Infinity anywhere in or out of range, and results are fresh objects", () => {
  const hs = [-5000, -500, 0, 11000, 20000, 1e6, NaN, "x", null, undefined, Infinity];
  const wxs = [undefined, null, {}, { qnh_inhg: 0 }, { qnh_inhg: -3, qnh_hpa: "q" }, { isa_dev_c: 500 }, { isa_dev_c: -500 },
    { oat_ref_c: -300, ref_m: 1e5 }, { qnh_hpa: 1100, ref_m: -400, isa_dev_c: 40 }, { qnh_inhg: 27, ref_m: 3000, isa_dev_c: -50 }];
  for (const h of hs) for (const wx of wxs) {
    const a = A.air(h, wx);
    for (const [k, v] of Object.entries(a)) assert.ok(Number.isFinite(v), `air(${h}, ${JSON.stringify(wx)}).${k} = ${v}`);
    assert.ok(a.palt_m >= A.H_MIN && a.palt_m <= A.H_TROP, "pressure altitude clamped");
    assert.ok(a.T > 0 && a.rho > 0 && a.p > 0);
    for (const v of [0, 50, -50]) assert.ok(Number.isFinite(A.casFromTas(v, a)) && Number.isFinite(A.tasFromCas(Math.abs(v), a)));
  }
  assert.notEqual(A.air(100), A.air(100)); assert.deepEqual(A.air(100), A.air(100));
  const wx = { qnh_inhg: 30, ref_m: 10, isa_dev_c: 5 }, copy = JSON.stringify(wx);
  A.air(500, wx); assert.equal(JSON.stringify(wx), copy, "inputs are never changed");
});
