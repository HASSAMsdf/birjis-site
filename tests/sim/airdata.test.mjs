// node --test tests/sim/ : sim/airdata.js, the pitot-static system and the instruments it feeds (the ADC and the standby
// airspeed and altimeter), the alternate static source, blocked pitot / static failures, the lags, the slip ball, the turn
// rate and the AoA indication (docs/flight-contract.md «sim/airdata.js», ق88).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createAirdata, indicatedAirspeed } from "../../sim/airdata.js";
import * as modes from "../../site/v2/flight/modes.js";
import { air, qcFromTas, casFromQc, tasFromCas, pressureAt, paltOf, FT, KT, FPM, DEG, G0 } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const H = 1 / 120;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);

// the contract's sens object for straight flight at h_m (MSL) and a true airspeed, in the air of wx
function sens(h_m, tas_ms, o = {}) {
  const a = air(h_m, o.wx || {});
  const qc = qcFromTas(tas_ms, a);
  return {
    t: o.t || 0, p_pa: a.p, T_k: a.T, rho: a.rho, oat_c: a.oat_c, palt_ft: a.palt_ft, msl_ft: h_m / FT, agl_ft: h_m / FT,
    tas_ms, alpha_rad: (o.alpha_deg || 0) * DEG, beta_rad: 0, qc_pa: qc, kcas: casFromQc(qc) / KT,
    vs_ms: o.vs_ms || 0, gs_ms: tas_ms, trk_deg: 0, hdg_deg: 0, pitch_deg: o.pitch_deg || 0, roll_deg: o.roll_deg || 0,
    w_b: o.w_b || [0, 0, 0], f_b: o.f_b || [0, 0, -G0], nz: 1, horn: false, onGround: false, flaps_deg: o.flaps || 0,
  };
}
const OUT = (o = {}) => ({ alt_static: !!o.alt, flaps_deg: o.flaps || 0, fail: { pitot_blocked: !!o.pitot, pitot_drain_blocked: !!o.drain, static_blocked: !!o.stat } });
// fly: h(t) in m and tas(t) in m/s for sec seconds from t0, returns the last AirData
function fly(ad, t0, sec, hOf, tasOf, out, o = {}) {
  let r = null;
  const n = Math.round(sec / H);
  for (let i = 1; i <= n; i++) {
    const t = t0 + i * H;
    const hh = hOf(t), h2 = hOf(t + 1e-3);
    r = ad.step(H, sens(hh, tasOf(t), { ...o, t, vs_ms: (h2 - hh) / 1e-3 }), typeof out === "function" ? out(t) : out);
    if (o.each) o.each(r, t);
  }
  return r;
}

test("the module is pure and imports only the atmosphere; modes.js re-exports the same indicatedAirspeed", () => {
  const code = fs.readFileSync(ROOT + "sim/airdata.js", "utf8");
  for (const bad of ["Math.random", "Date.now", "document.", "window.", "THREE", "require(", "fetch(", ".json"]) assert.ok(!code.includes(bad), bad);
  const imports = [...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["./atmosphere.js"]);
  assert.equal(modes.indicatedAirspeed, indicatedAirspeed);
  assert.throws(() => createAirdata(null), /params/);
  assert.throws(() => createAirdata(P).step(H, {}, {}), /p_pa/);
  // the function's old behaviour, unchanged
  assert.equal(indicatedAirspeed(P, 90, { pitotBlocked: true }), 0);
  assert.equal(indicatedAirspeed(null, 73), 73);
  assert.equal(indicatedAirspeed(P, 0), 0);
  near(indicatedAirspeed(P, 97), 100, 1e-9, "cal_flaps0 row [100, 97]");
  near(indicatedAirspeed(P, 95, { altStatic: true }), 100, 1e-9, "alt_static_flaps0 row [100, 95]");
});

test("IAS / CAS / TAS round trips at altitude, in standard and non-standard air", () => {
  for (const [hft, dev, tasKt, flaps] of [[0, 0, 100, 0], [5000, 10, 110, 0], [8000, -15, 120, 0], [12000, 20, 95, 0], [3000, 0, 70, 10], [2000, 5, 60, 30]]) {
    const ad = createAirdata(P);
    const wx = { isa_dev_c: dev };
    const s = sens(hft * FT, tasKt * KT, { wx, flaps });
    let r;
    for (let i = 0; i < 120; i++) r = ad.step(H, s, OUT({ flaps }));
    const tag = `${hft} ft ISA${dev >= 0 ? "+" : ""}${dev} ${tasKt} kt`;
    near(r.adc.kcas, s.kcas, 1e-6, `${tag}: KCAS`);
    near(r.adc.tas_kt, tasKt, 1e-6, `${tag}: TAS`);
    near(r.adc.ias_kt, P.kiasFromKcas(s.kcas, flaps), 1e-9, `${tag}: IAS`);
    near(P.kcasFromKias(r.adc.ias_kt, flaps), s.kcas, 1e-6, `${tag}: KCAS from IAS`);
    near(r.adc.palt_ft, s.palt_ft, 1e-6, `${tag}: pressure altitude`);
    near(r.adc.oat_c, s.oat_c, 1e-12, `${tag}: OAT`);
    assert.equal(r.adc.vs_fpm, 0, `${tag}: VS`);
    assert.deepEqual(r.sb, { ias_kt: r.adc.ias_kt, palt_ft: r.adc.palt_ft }, `${tag}: standby`);
    // TAS above CAS at altitude, the same at sea level on a standard day
    if (hft > 0) assert.ok(r.adc.tas_kt > r.adc.kcas, tag);
  }
  // at rest: 0, not the tables' constant offset
  const r = createAirdata(P).step(H, sens(200, 0), OUT());
  assert.equal(r.adc.ias_kt, 0); assert.equal(r.adc.kcas, 0); assert.equal(r.adc.tas_kt, 0);
});

test("pitot blocked with the drain open reads 0; with the drain blocked too it climbs like an altimeter", () => {
  const ad = createAirdata(P);
  const s = sens(3000 * FT, 90 * KT);
  assert.ok(ad.step(H, s, OUT()).adc.ias_kt > 80);
  const z = fly(ad, 0, 5, () => 3000 * FT, () => 90 * KT, OUT({ pitot: true }));
  assert.ok(z.adc.ias_kt < 1e-6 && z.adc.kcas < 1e-6 && z.adc.tas_kt < 1e-6, `${z.adc.ias_kt} ${z.adc.kcas} ${z.adc.tas_kt}`);
  assert.equal(createAirdata(P).step(H, s, OUT({ pitot: true })).adc.ias_kt, 0);
  // the ram inlet and the drain hole blocked at 3000 ft, 90 kt TAS: the pitot pressure is trapped
  const b = createAirdata(P);
  fly(b, 0, 2, () => 3000 * FT, () => 90 * KT, OUT());
  const ias0 = b.get().adc.ias_kt;
  const pt = s.p_pa + s.qc_pa;
  fly(b, 2, 2, () => 3000 * FT, () => 90 * KT, OUT({ drain: true }));
  near(b.get().adc.ias_kt, ias0, 1e-6, "level: no change at the moment of the block");
  // climb at 1000 ft/min for 2 min at the same TAS: the true CAS falls, the indicated airspeed rises
  let prev = b.get().adc.ias_kt, rising = true;
  const climb = (t) => (3000 + (1000 / 60) * (t - 4)) * FT;
  const r = fly(b, 4, 120, climb, () => 90 * KT, OUT({ drain: true }), { each: (x) => { if (x.adc.ias_kt < prev) rising = false; prev = x.adc.ias_kt; } });
  assert.ok(rising, "the IAS rises all through the climb");
  const top = sens(5000 * FT, 90 * KT);
  assert.ok(top.kcas < s.kcas, "the real CAS fell");
  assert.ok(r.adc.ias_kt > ias0 + 10, `${r.adc.ias_kt} vs ${ias0}`);
  // level at 5000 ft, the lag settled: the IAS of (the trapped pressure − the static there); 3000 → 5000 ft is 6.5 kPa, several
  // times the dynamic pressure of 90 kt, so it reads far above any real speed
  near(s.p_pa - top.p_pa, 6504, 1, "3000 → 5000 ft of static pressure (Pa), the number the comment and the contract give");
  assert.ok(s.p_pa - top.p_pa > 5 * s.qc_pa, "several times the impact pressure of 90 kt");
  const lv = fly(b, 124, 3, () => 5000 * FT, () => 90 * KT, OUT({ drain: true }));
  near(lv.adc.ias_kt, P.kiasFromKcas(casFromQc(pt - top.p_pa) / KT, 0), 1e-6, "IAS of the trapped pressure minus the static");
  // even stopped in the air (tas 0) it is the altitude that drives it, and back at 3000 ft it reads as at the block
  const d = fly(b, 127, 5, () => 3000 * FT, () => 0, OUT({ drain: true }));
  near(d.adc.ias_kt, ias0, 1e-3, "back down");
  // the failure cleared: the real airspeed again
  const c = fly(b, 132, 3, () => 3000 * FT, () => 90 * KT, OUT());
  near(c.adc.ias_kt, ias0, 1e-6, "cleared");
});

test("the ram inlet blocked first (the line bled to static, IAS 0), then the drain too: the static pressure is trapped, not p + qc (review B3)", () => {
  const ad = createAirdata(P);
  fly(ad, 0, 2, () => 3000 * FT, () => 90 * KT, OUT());
  assert.ok(ad.get().adc.ias_kt > 80);
  fly(ad, 2, 5, () => 3000 * FT, () => 90 * KT, OUT({ pitot: true }));
  assert.ok(ad.get().adc.ias_kt < 1e-6, "the drain bled the line: 0");
  // the drain blocks as well: the line keeps the pressure it had (the static at 3000 ft), level flight still reads 0
  const lv = fly(ad, 7, 3, () => 3000 * FT, () => 90 * KT, OUT({ pitot: true, drain: true }));
  assert.ok(lv.adc.ias_kt < 1e-6 && lv.adc.kcas < 1e-6, `level after the second block: IAS ${lv.adc.ias_kt}, KCAS ${lv.adc.kcas}`);
  // climbing 1000 ft at the same TAS: the trapped static of 3000 ft minus the static at 4000 ft, an airspeed from nothing
  const climb = (t) => (3000 + (1000 / 60) * (t - 10)) * FT;
  fly(ad, 10, 60, climb, () => 90 * KT, OUT({ pitot: true, drain: true }));
  const r = fly(ad, 70, 3, () => 4000 * FT, () => 90 * KT, OUT({ pitot: true, drain: true }));
  const dp = sens(3000 * FT, 0).p_pa - sens(4000 * FT, 0).p_pa;
  near(r.adc.kcas, casFromQc(dp) / KT, 1e-6, "KCAS of (the static at 3000 ft − the static at 4000 ft)");
  // the other order (the drain flag first, then the ram flag) and both at once from a healthy line: the line held p + qc,
  // that stays trapped
  const b = createAirdata(P);
  fly(b, 0, 2, () => 3000 * FT, () => 90 * KT, OUT());
  const i0 = b.get().adc.ias_kt;
  fly(b, 2, 2, () => 3000 * FT, () => 90 * KT, OUT({ drain: true }));
  near(fly(b, 4, 3, () => 3000 * FT, () => 90 * KT, OUT({ drain: true, pitot: true })).adc.ias_kt, i0, 1e-6, "drain first: still the airspeed of the block");
  const c = createAirdata(P);
  fly(c, 0, 2, () => 3000 * FT, () => 90 * KT, OUT());
  near(fly(c, 2, 3, () => 3000 * FT, () => 90 * KT, OUT({ drain: true, pitot: true })).adc.ias_kt, i0, 1e-6, "both at once: the airspeed of the block");
  // the drain clears while the ram stays blocked: bled to static again, 0
  assert.ok(fly(ad, 73, 5, () => 4000 * FT, () => 90 * KT, OUT({ pitot: true })).adc.ias_kt < 1e-6, "drain cleared: 0 again (25 lag constants)");
  // the state carries whether the line was bled (a restore between the two blocks traps the same pressure)
  const d = createAirdata(P);
  fly(d, 0, 2, () => 3000 * FT, () => 90 * KT, OUT({ pitot: true }));
  const e = createAirdata(P);
  e.restore(JSON.parse(JSON.stringify(d.serialize())));
  const sd = fly(d, 2, 1, () => 3000 * FT, () => 90 * KT, OUT({ pitot: true, drain: true }));
  assert.deepEqual(fly(e, 2, 1, () => 3000 * FT, () => 90 * KT, OUT({ pitot: true, drain: true })), sd);
  assert.ok(sd.adc.ias_kt < 1e-6, "restored between the blocks: 0");
});

test("static ports blocked: the altimeter freezes, the VS goes to 0, the IAS reads low in a climb; ALT STATIC AIR restores them", () => {
  const ad = createAirdata(P);
  const climb = (t) => (4000 + (800 / 60) * t) * FT;
  fly(ad, 0, 10, climb, () => 80 * KT, OUT());
  const frozen = ad.get().adc.palt_ft;
  const r = fly(ad, 10, 60, climb, () => 80 * KT, OUT({ stat: true }));
  near(r.adc.palt_ft, paltOf(pressureAt(climb(10 + H))) / FT, 1e-6, "frozen at the first step with the block");
  assert.ok(Math.abs(frozen - r.adc.palt_ft) < 5, "it was showing that altitude (lag)");
  assert.ok(Math.abs(r.adc.vs_fpm) < 1e-6, `VS ${r.adc.vs_fpm}`);
  const real = fly(createAirdata(P), 0, 1, () => climb(70), () => 80 * KT, OUT());
  assert.ok(r.adc.ias_kt < real.adc.ias_kt - 2, `IAS ${r.adc.ias_kt} vs ${real.adc.ias_kt}`);
  // the alternate static source: the cabin, within asi.alt_static_alt_max_ft of the real pressure altitude, and the VS back
  const a = fly(ad, 70, 15, climb, () => 80 * KT, OUT({ stat: true, alt: true }));
  const truth = climb(85) / FT;
  assert.ok(a.adc.palt_ft > truth - P.v("asi.alt_static_alt_max_ft") - 5 && a.adc.palt_ft < truth + P.v("asi.alt_static_alt_max_ft"), `${a.adc.palt_ft} vs ${truth}`);
  near(a.adc.vs_fpm, 800, 5, "VS on the alternate source");
});

test("alternate static: the published table points, and the differences inside the IM's limits", () => {
  const maxKt = P.v("asi.alt_static_max_kt"), maxFt = P.v("asi.alt_static_alt_max_ft");
  let worstKt = 0, worstFt = 0, n = 0;
  for (const [flaps, id, idN] of [[0, "asi.alt_static_flaps0", "asi.cal_flaps0"], [10, "asi.alt_static_flaps10", "asi.cal_flaps10"], [30, "asi.alt_static_flaps30", "asi.cal_flaps30"]]) {
    for (const [alt, rowsId] of [[true, id], [false, idN]]) {
      for (const [kias, kcas] of P.v(rowsId)) {
        const s = sens(0, tasFromCas(kcas * KT, air(0)), { flaps });
        near(s.kcas, kcas, 1e-9, "sens");
        const r = createAirdata(P).step(H, s, OUT({ alt, flaps }));
        near(r.adc.ias_kt, kias, 1e-6, `${rowsId} [${kias}, ${kcas}]`);
        if (alt) {
          const nrm = createAirdata(P).step(H, s, OUT({ flaps }));
          worstKt = Math.max(worstKt, Math.abs(r.adc.ias_kt - nrm.adc.ias_kt));
          worstFt = Math.max(worstFt, r.adc.palt_ft - nrm.adc.palt_ft);
          assert.ok(r.adc.palt_ft > nrm.adc.palt_ft, "the cabin is below the outside pressure: the altimeter reads high");
        }
        n++;
      }
    }
  }
  assert.ok(n > 40);
  assert.ok(worstKt <= maxKt, `IAS difference ${worstKt} kt`);
  assert.ok(worstFt > 0 && worstFt <= maxFt, `altimeter difference ${worstFt} ft`);
});

test("the lags: the VS is a first-order lag of airdata.vs_tau_s, the altitude trails a steady climb by rate × airdata.alt_tau_s", () => {
  const tau = P.v("airdata.vs_tau_s"), tauA = P.v("airdata.alt_tau_s"), tauI = P.v("airdata.ias_tau_s");
  const ad = createAirdata(P);
  const h0 = 5000 * FT;
  fly(ad, 0, 2, () => h0, () => 100 * KT, OUT());
  const climb = (t) => (t <= 2 ? h0 : h0 + 1000 * FPM * (t - 2));
  const at = (sec) => fly(ad, ad.serialize().t, sec, climb, () => 100 * KT, OUT());
  near(at(tau).adc.vs_fpm / 1000, 1 - Math.exp(-1), 0.005, "63 % after one time constant");
  near(at(2 * tau).adc.vs_fpm / 1000, 1 - Math.exp(-3), 0.005, "95 % after three");
  const r = at(10);
  near(r.adc.vs_fpm, 1000, 0.5, "settled");
  // the discrete first-order lag of a ramp trails by rate·h / (e^(h/τ) − 1) ≈ rate·(τ − h/2)
  near(climb(ad.serialize().t) / FT - r.adc.palt_ft, ((1000 / 60) * H) / Math.expm1(H / tauA), 0.01, "altitude lag");
  // a step in airspeed: 63 % after airdata.ias_tau_s
  const b = createAirdata(P);
  fly(b, 0, 1, () => h0, () => 80 * KT, OUT());
  const i0 = b.get().adc.ias_kt;
  const i1 = createAirdata(P).step(H, sens(h0, 100 * KT), OUT()).adc.ias_kt;
  const x = fly(b, 1, tauI, () => h0, () => 100 * KT, OUT());
  near((x.adc.ias_kt - i0) / (i1 - i0), 1 - Math.exp(-1), 0.005, "IAS lag");
});

test("the slip ball: right wing low at rest → right; a skid to the right → left; coordinated → centred", () => {
  const k = P.v("airdata.ball_k");
  const ad = createAirdata(P);
  const phi = 5 * DEG;
  let r = ad.step(H, sens(200, 0, { roll_deg: 5, f_b: [0, -G0 * Math.sin(phi), -G0 * Math.cos(phi)] }), OUT());
  assert.ok(r.slip > 0);
  near(r.slip, k * Math.sin(phi), 1e-12, "offset");
  r = ad.step(H, sens(500, 50, { f_b: [0, 0.05 * G0, -G0] }), OUT());
  near(r.slip, -0.05 * k, 1e-12, "skid right: ball left");
  r = ad.step(H, sens(500, 50, { roll_deg: 30, f_b: [0, 0, -G0 / Math.cos(30 * DEG)] }), OUT());
  assert.equal(r.slip, 0);
});

test("turn rate from the body rates and the attitude; AoA indication from airdata.aoa_deg", () => {
  const ad = createAirdata(P);
  const psid = 3 * DEG, ph = 25 * DEG, th = 4 * DEG;
  const w_b = [-psid * Math.sin(th), psid * Math.sin(ph) * Math.cos(th), psid * Math.cos(ph) * Math.cos(th)];
  near(ad.step(H, sens(900, 50, { roll_deg: 25, pitch_deg: 4, w_b }), OUT()).turn_dps, 3, 1e-12, "standard rate in a bank");
  near(ad.step(H, sens(900, 50, { roll_deg: -25, pitch_deg: 4, w_b: [-w_b[0], w_b[1], -w_b[2]] }), OUT()).turn_dps, -3, 1e-12, "left");
  assert.equal(ad.step(H, sens(900, 50, { pitch_deg: 90, w_b: [0, 0, 1] }), OUT()).turn_dps, 0);
  const [a0, a1] = P.v("airdata.aoa_deg");
  const aoa = (deg) => ad.step(H, sens(900, 50, { alpha_deg: deg }), OUT()).aoa;
  near(aoa(a0), 0, 1e-12, "start"); near(aoa(a1), 1, 1e-12, "end"); near(aoa((a0 + a1) / 2), 0.5, 1e-12, "middle");
  assert.equal(aoa(a0 - 10), 0); assert.equal(aoa(a1 + 20), 1);
  // below airdata.aoa_min_kt of true calibrated airspeed the indication is dark, whatever the angle (review F3: parked, the
  // angle of a velocity of ~1e-5 m/s is noise); the pitot's reading does not matter (a blocked pitot reads 0 KIAS)
  const kMin = P.v("airdata.aoa_min_kt");
  const slow = (kcas, deg, out = OUT()) => { const sn = sens(900, 50, { alpha_deg: deg }); return ad.step(H, { ...sn, kcas }, out).aoa; };
  for (const deg of [-177, 11.5, 90, 107]) assert.equal(slow(kMin - 1e-9, deg), 0, `${deg}° below ${kMin} KCAS`);
  near(slow(kMin, 7), (7 - a0) / (a1 - a0), 1e-12, "at the minimum");
  near(slow(97, 7, OUT({ pitot: true })), (7 - a0) / (a1 - a0), 1e-12, "a blocked pitot leaves the AoA");
});

test("serialize mid-way with a failure trapping pressure, restore: the continuation is bit-identical; reset starts afresh", () => {
  const climb = (t) => (2000 + 15 * t) * FT;
  const out = (t) => OUT({ drain: t > 3, stat: t > 5, alt: t > 9 });
  const a = createAirdata(P);
  fly(a, 0, 6, climb, (t) => (70 + t) * KT, out);
  const snap = JSON.parse(JSON.stringify(a.serialize()));
  assert.ok(snap.pt_trap > 0 && snap.ps_trap > 0);
  const seq1 = [];
  fly(a, 6, 6, climb, (t) => (70 + t) * KT, out, { each: (r) => seq1.push(r) });
  const b = createAirdata(P);
  b.restore(snap);
  assert.equal(b.get(), null);
  const seq2 = [];
  fly(b, 6, 6, climb, (t) => (70 + t) * KT, out, { each: (r) => seq2.push(r) });
  assert.deepEqual(seq2, seq1);
  assert.deepEqual(b.serialize(), a.serialize());
  assert.throws(() => b.restore({ ...snap, v: 2 }), /version/);
  // reset: the next step starts every lag at its new value (a teleport shows the new altitude at once)
  b.reset();
  assert.deepEqual(b.serialize(), createAirdata(P).serialize());
  const r = b.step(H, sens(9000 * FT, 100 * KT), OUT());
  near(r.adc.palt_ft, 9000, 1e-6, "no lag after reset");
  assert.equal(r.adc.vs_fpm, 0);
});
