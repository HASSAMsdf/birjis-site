// node --test tests/sim/ : the calibrated flight model against the targets of docs/flight-model-plan.md §3 (rows 1–23),
// each with the plan's tolerance (F10, ق99–ق104). The steady points use sim/trim.js, the dynamic ones the test pilot
// (tests/sim/lib/pilot.mjs) through the measurements of tools/flight/fdm_calibrate.mjs, so the calibrator and this file
// measure the same way. A target the model does not meet is not loosened: its measured value is asserted with a tight
// bound (MISS below), and the gap and its reason are in docs/flight-decisions.md (ق103) and TODO-VERIFY.md (F10).
// Rows 17 (derivative signs), 21 (ground effect) and 23 (limit and crash events), and the parts of row 20 that do not
// depend on the calibrated values (600 s parked, the pedal turn radius), are asserted with the plan's checks in
// aero.test.mjs, gear.test.mjs and fdm.test.mjs on the same values file; the last test here makes sure they are there.
//
// Fitted and measured (review R5). The calibrator solves its 7 values so that some rows hold by construction: their
// tests are labelled «[fitted: stage N]» and only catch a drift (together with the --check test below), they are not an
// independent check of the model. Those are row 1 (the stall per flap, stage 1), row 3 (the horn, stage 5), row 5 (the
// climb at 74 KIAS, stage 2+3), row 10 (best glide, stage 2+3), row 11's mean (stage 2+3; each cruise row is measured),
// row 16's trim travel (need ÷ 0.8, stage 6; the neutral point is measured) and row 20's differential-brake turn (a bound
// of stage 4). Every other row measures the calibrated model: 2, 4, 6–9, 12, 13 and 14 (nothing fitted to them since
// reviews R4 and R1), 15, 18 (flown by the test pilot from wings level), 19, 20's parking brake and 22.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { trim } from "../../sim/trim.js";
import { createFdm } from "../../sim/fdm.js";
import { FT, KT, DEG, G0, RHO0, isaTempC } from "../../sim/atmosphere.js";
import { createPilot } from "./lib/pilot.mjs";
import {
  ROOT, H, DEEP, lab, readJson, stallKcas, hornMargin, climb, vyVx, glide, cruiseErrors, vmax, takeoff, landing,
  diffBrakeDeg, trimExtremes, landingErrors, solveN, stage4, FREE, ctRise, calibrate,
} from "../../tools/flight/fdm_calibrate.mjs";

const L = lab(readJson());
const { P } = L;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const rel = (a, b) => a / b - 1;
const AWAY = { x_m: 0, z_m: 0 };
const mkAir = (o = {}) => createFdm(P, { af: L.AF, ground: DEEP, ...o });

// the measured values of the targets the model misses (F10, ق103): asserted within MISS_TOL so a change shows; each is
// a gap written in TODO-VERIFY.md
const MISS = {
  bank60_stall_kcas: [78.11, 75.52, 71.48],          // row 2, 60° of bank, flaps 0/10/30 (IM 75/72/68)
  vy_sl_kias: 82.78,                                 // row 6 (IM 74)
  roc_table_mean_abs_pct: 9.31, roc_table_max_abs_pct: 27.76,  // row 7 (plan: mean ≤ 7 %, each ±12 %)
  ceiling_ft: 15933,                                 // row 9 (IM 14 000)
  to_acc_pct: [-13.9, -11.7, -9.6, -7.5, -5.3],      // row 13: the distance to 51 KIAS against the IM's roll, 0..40 °C
                                                     // (measured since review R4: the monotone Ct, ق100)
  to_liftoff_kias: [56.7, 56.1, 55.6, 55.1, 54.7],   // row 13, 0..40 °C (IM 51; 61.3 before the incidence of ق119)
  ldg_roll_ft: [455, 469, 483, 497, 514],            // row 14, 0..40 °C (IM 545..625): since review R1 gear.mu_brake is
                                                     // bounded by the landings through the CG range, not by this roll
  ldg_total_ft: [1053, 1088, 1123, 1159, 1192],      // row 14 (IM 1290..1415; 937..1058 before the handbook flare, ق122;
                                                     // 433..505 / 1063..1184 before the damped flare of review F2)
};
const MISS_TOL = { kt: 0.4, rel: 0.015, ft: 300, pct: 0.5 };

// ---------------------------------------------------------------- rows 1–3: the stall and the horn
test("rows 1–3: the stall KCAS per flap (±1.5 kt) [fitted: stage 1], in 30/45/60° of bank (±2 kt), the horn 5–10 kt above it [fitted: stage 5]", (t) => {
  const out = [];
  for (const [i, fl] of [0, 10, 30].entries()) {
    const vs = stallKcas(L, fl);
    near(vs, P.v(`stall.vs_kcas_flaps${fl}`), 1.5, `row 1, flaps ${fl}`);
    const hm = hornMargin(L, fl, vs);
    const [lo, hi] = P.v("stall.warning_margin");
    assert.ok(hm >= lo && hm <= hi, `row 3, flaps ${fl}: the horn ${hm} kt above the stall`);
    const row = P.v("stall.table_fwd_cg").find((r) => r[0] === fl);
    const banks = [30, 45, 60].map((b, k) => { const v = stallKcas(L, fl, b); return { b, v, im: row[k + 2][1] }; });
    for (const { b, v, im } of banks.slice(0, 2)) near(v, im, 2, `row 2, flaps ${fl}, ${b}° bank`);
    near(banks[2].v, MISS.bank60_stall_kcas[i], MISS_TOL.kt, `row 2 MISS, flaps ${fl}, 60° bank (IM ${banks[2].im})`);
    out.push({ fl, vs: +vs.toFixed(2), horn: +hm.toFixed(2), banks: banks.map((x) => [x.b, +x.v.toFixed(2), x.im]) });
  }
  t.diagnostic(JSON.stringify(out));
});

// ---------------------------------------------------------------- row 4: a stall and its recovery
test("row 4: a wings-level stall at 1 kt/s, recovered at the break (nose down, full power): the height lost ≤ stall.alt_loss_max", (t) => {
  const f = mkAir();
  const vs = P.v("stall.vs_kcas_flaps0");
  const r = trim(P, f, { kcas: 1.3 * vs, alt_ft: 3000, load: L.FWD, power: { throttle: 0, mixture: 1 }, ...AWAY }, { engine: L.E });
  assert.ok(r.ok, r.why);
  const eng = (th) => { const e = f.env(); const rpm = L.E.steadyRpm({ throttle: th, mixture: 1, rho: e.rho, tas_ms: e.tas_ms }); return { thrust_n: L.E.propThrust(rpm, e.tas_ms, e.rho), torque_nm: L.E.propTorque(rpm, e.tas_ms, e.rho), rpm }; };
  const pilot = createPilot({ kcas: 1.3 * vs, hdg_deg: f.env().hdg_deg, ff: r.ctl });
  let brk = null, hMin = Infinity, tRec = 0;
  const ctl = { ...r.ctl };
  for (let i = 0; i < 120 * 120 && !f.crashed; i++) {
    if (!brk) pilot.set({ kcas: 1.3 * vs - f.t });                  // 1 kt/s
    const out = pilot.step(H, f);
    Object.assign(ctl, out);
    f.step(H, { ctl, eng: eng(brk ? 1 : 0) });
    for (const e of f.events()) if (e.kind === "stall" && !brk) { brk = { t: f.t, h: f.env().msl_ft, kcas: f.sens().kcas }; pilot.set({ kcas: 1.3 * vs }); }
    if (brk) {
      hMin = Math.min(hMin, f.env().msl_ft);
      if (f.env().vs_fpm > 0 && f.t - brk.t > 2) { tRec = f.t - brk.t; break; }
    }
  }
  assert.ok(brk, "it stalled");
  const loss = brk.h - hMin;
  assert.ok(loss <= P.v("stall.alt_loss_max"), `lost ${loss} ft`);
  t.diagnostic(`stall at ${brk.kcas.toFixed(1)} KCAS, ${loss.toFixed(0)} ft lost, climbing again after ${tRec.toFixed(1)} s`);
});

// ---------------------------------------------------------------- rows 5–9: the climb
test("rows 5, 6: the Vy climb at sea level (730 fpm ±3 %) [fitted: stage 2+3], Vy and Vx at sea level and 10 000 ft (±4 / ±5 kt)", (t) => {
  const roc = climb(L, P.v("spd.vy_sl"), 0).vs_fpm;
  const im = P.v("perf.time_to_climb")[0][2];
  assert.ok(Math.abs(rel(roc, im)) <= 0.03, `row 5: ${roc} fpm vs ${im}`);
  const sl = vyVx(L, 0), hi = vyVx(L, 10000);
  near(sl.vy_kias, MISS.vy_sl_kias, MISS_TOL.kt, `row 6 MISS: Vy at sea level (IM ${P.v("spd.vy_sl")})`);
  near(hi.vy_kias, P.v("spd.vy_10000"), 4, "row 6: Vy at 10 000 ft");
  near(sl.vx_kias, P.v("spd.vx_sl"), 5, "row 6: Vx at sea level");
  near(hi.vx_kias, P.v("spd.vx_10000"), 5, "row 6: Vx at 10 000 ft");
  // the best-rate curve is flat: 74 KIAS gives within 4 % of the best rate
  assert.ok(roc > 0.96 * sl.roc_fpm, `${roc} of ${sl.roc_fpm}`);
  t.diagnostic(`ROC ${roc.toFixed(0)} fpm at 74 KIAS; SL Vy ${sl.vy_kias.toFixed(1)} (${sl.roc_fpm.toFixed(0)} fpm) Vx ${sl.vx_kias.toFixed(1)}; 10 000 ft Vy ${hi.vy_kias.toFixed(1)} Vx ${hi.vx_kias.toFixed(1)}`);
});

test("rows 7–9: every perf.max_roc_table cell, the time and fuel to 4000/8000 ft, the service ceiling", (t) => {
  const errs = [];
  for (const [alt, kias, ...rocs] of P.v("perf.max_roc_table")) {
    [-20, 0, 20, 40].forEach((T, i) => { if (rocs[i] != null) errs.push(100 * rel(climb(L, kias, alt, T - isaTempC(alt)).vs_fpm, rocs[i])); });
  }
  const meanAbs = errs.reduce((s, e) => s + Math.abs(e), 0) / errs.length, maxAbs = Math.max(...errs.map(Math.abs));
  near(meanAbs, MISS.roc_table_mean_abs_pct, MISS_TOL.pct, "row 7 MISS: the mean error (plan ≤ 7 %)");
  near(maxAbs, MISS.roc_table_max_abs_pct, MISS_TOL.pct, "row 7 MISS: the largest error (plan ±12 %)");
  const inside = errs.filter((e) => Math.abs(e) <= 12).length;
  // row 8: integrate the climb at the table's speeds, standard day
  let tmin = 0, gal = 0; const got = {}; const step = 250;
  for (let h = 0; h < 8000; h += step) {
    const r = climb(L, h + step / 2 < 7500 ? 73 : 72, h + step / 2);
    const dt = step / r.vs_fpm;
    tmin += dt; gal += (L.E.perf({ rpm: r.eng.rpm, throttle: 1, mixture: r.mixture }).ff_gph * dt) / 60;
    if (h + step === 4000 || h + step === 8000) got[h + step] = [tmin, gal];
  }
  for (const alt of [4000, 8000]) {
    const row = P.v("perf.time_to_climb").find((r) => r[0] === alt);
    assert.ok(Math.abs(rel(got[alt][0], row[3])) <= 0.15, `row 8: ${got[alt][0]} min to ${alt} ft vs ${row[3]}`);
    assert.ok(Math.abs(rel(got[alt][1], row[4])) <= 0.2, `row 8: ${got[alt][1]} gal to ${alt} ft vs ${row[4]}`);
  }
  // row 9: where the best climb falls to 100 fpm (standard day, 72 KIAS, leaned for the most RPM)
  let lo = 10000, hi = 22000;
  for (let i = 0; i < 12; i++) { const m = 0.5 * (lo + hi); const r = climb(L, 72, m); if (r.ok && r.vs_fpm > 100) lo = m; else hi = m; }
  near(lo, MISS.ceiling_ft, MISS_TOL.ft, `row 9 MISS: the 100 fpm height (IM ${P.v("perf.ceiling")} ft ±1000)`);
  t.diagnostic(`ROC table: mean |error| ${meanAbs.toFixed(2)} %, max ${maxAbs.toFixed(1)} %, ${inside} of ${errs.length} cells within ±12 %; ` +
    `to 4000 ft ${got[4000].map((x) => x.toFixed(2))}, to 8000 ft ${got[8000].map((x) => x.toFixed(2))} (min, gal); 100 fpm at ${lo.toFixed(0)} ft`);
});

// ---------------------------------------------------------------- rows 10–12: glide, cruise, top speed
test("rows 10–12: best glide 68 KIAS (±3) and 1.5 NM per 1000 ft (±10 %) [fitted: stage 2+3]; every cruise row (±3 kt) [the mean fitted: stage 2+3]; the top speed 126 kt (±5)", (t) => {
  const g = glide(L);
  near(g.kias, P.v("spd.best_glide"), 3, "row 10: best glide KIAS");
  assert.ok(Math.abs(rel(g.nm_per_1000ft, P.v("glide.nm_per_1000ft"))) <= 0.1, `row 10: ${g.nm_per_1000ft} NM per 1000 ft`);
  const cr = cruiseErrors(L);
  assert.ok(cr.every((e) => Math.abs(e) <= 3), `row 11: ${cr.map((e) => e.toFixed(2))}`);
  const vm = vmax(L);
  near(vm.ktas, P.v("spd.max_sl"), 5, `row 12: the top speed (${vm.limit})`);
  t.diagnostic(`glide ${g.kias.toFixed(1)} KIAS, ${g.nm_per_1000ft.toFixed(3)} NM/1000 ft; cruise errors ${cr.map((e) => e.toFixed(1)).join(" ")} kt; top speed ${vm.ktas.toFixed(1)} KTAS at ${vm.rpm.toFixed(0)} RPM (${vm.limit})`);
});

// ---------------------------------------------------------------- rows 13–14: short field
test("rows 13, 14: the short-field takeoff and landing at 0..40 °C (plan: roll ±10 %, total ±15 %; the takeoff meets it since ق119, its liftoff IAS and the landing are MISS)", (t) => {
  const to = P.v("perf.short_to_sl"), ldg = P.v("perf.short_ldg_sl");
  const lines = [];
  to.forEach(([T, roll, total], i) => {
    const r = takeoff(L, T);
    assert.ok(!r.crashed && !r.tail_touched && r.total_ft, `${T} °C: ${r.events}`);
    // the thrust's part: the distance to the IM's liftoff IAS on the ground (fitted until review R4, measured since)
    near(100 * rel(r.acc_ft, roll), MISS.to_acc_pct[i], MISS_TOL.pct, `row 13 MISS: ${r.acc_ft} ft to 51 KIAS at ${T} °C vs the IM's roll ${roll} (%)`);
    assert.ok(Math.abs(rel(r.roll_ft, roll)) <= 0.10, `row 13: the roll at ${T} °C, ${r.roll_ft} ft (IM ${roll} ±10 %)`);
    assert.ok(Math.abs(rel(r.total_ft, total)) <= 0.15, `row 13: to 50 ft at ${T} °C, ${r.total_ft} ft (IM ${total} ±15 %)`);
    near(r.lo_kias, MISS.to_liftoff_kias[i], MISS_TOL.kt, `row 13 MISS: the liftoff KIAS at ${T} °C (IM ${P.v("spd.short_liftoff")})`);
    const l = landing(L, T);
    assert.ok(l.ok && !l.crashed && !l.tail_touched, `${T} °C landing: ${l.why || l.events}`);
    near(l.roll_ft, MISS.ldg_roll_ft[i], MISS.ldg_roll_ft[i] * MISS_TOL.rel, `row 14 MISS: the landing roll at ${T} °C (IM ${ldg[i][1]})`);
    near(l.total_ft, MISS.ldg_total_ft[i], MISS.ldg_total_ft[i] * MISS_TOL.rel, `row 14 MISS: from 50 ft at ${T} °C (IM ${ldg[i][2]})`);
    lines.push(`${T} °C: TO ${r.acc_ft.toFixed(0)}/${r.roll_ft.toFixed(0)}/${r.total_ft.toFixed(0)} ft (lift-off ${r.lo_kias.toFixed(1)} KIAS); LDG ${l.roll_ft.toFixed(0)}/${l.total_ft.toFixed(0)} ft (touchdown ${l.td_kias.toFixed(1)} KIAS)`);
  });
  t.diagnostic(lines.join("; "));
});

// review R1: the IM's maximum-braking technique (full brakes, flaps up, yoke full back) at every CG of the envelope
test("the short-field landing with the IM's technique stops without a crash or a tail strike at the forward, middle and aft CG, 0..40 °C (review R1)", (t) => {
  const lines = [];
  for (const [name, load] of [["forward", L.FWD], ["middle", L.MID], ["aft", L.AFT]]) {
    const runs = [0, 10, 20, 30, 40].map((T) => ({ T, r: landing(L, T, { load }) }));
    for (const { T, r } of runs) assert.ok(r.ok && !r.crashed && !r.tail_touched, `${name} CG, ${T} °C: ${r.crashed ? r.crashed.cause : r.events}`);
    lines.push(`${name}: roll ${runs.map(({ r }) => r.roll_ft.toFixed(0)).join("/")} ft, touchdown ${runs[2].r.td_kias.toFixed(1)} KIAS`);
  }
  t.diagnostic(`gear.mu_brake ${P.v("gear.mu_brake")}; ${lines.join("; ")}`);
});

// review R4: below J 0.3 only the takeoff acceleration shaped the free cubic, and it grew a hump (Ct up 28 % from J 0 to
// 0.24, the static thrust down to 1800 N): the curve is now flat at J 0 and never rises
test("eng.prop_ct: flat at J = 0 and never rising on [0, Jz]; the static thrust and figure of merit printed (review R4)", (t) => {
  const k = P.v("eng.prop_ct"), E = L.E;
  assert.equal(k[1], 0, "b1: the slope at J = 0");
  assert.equal(ctRise(k, E.Jz), 0, `Ct rises ${(100 * ctRise(k, E.Jz)).toFixed(1)} % above its static value`);
  const rho = RHO0, rpm = E.steadyRpm({ throttle: 1, mixture: 1, rho, tas_ms: 0 });
  const T0 = E.propThrust(rpm, 0, rho), P0 = E.propPower(rpm, 0, rho), fm = T0 ** 1.5 / Math.sqrt(2 * rho * Math.PI * (E.D / 2) ** 2) / P0;
  const at = (kt) => { const V = kt * KT, n = E.steadyRpm({ throttle: 1, mixture: 1, rho, tas_ms: V }); return E.propThrust(n, V, rho); };
  t.diagnostic(`static ${T0.toFixed(0)} N at ${rpm.toFixed(0)} RPM (figure of merit ${fm.toFixed(3)}); full throttle at 20/40/51/74 kt: ${[20, 40, 51, 74].map((kt) => at(kt).toFixed(0)).join("/")} N`);
});

// review R3: fdm.events() empties the queue, so the runs must keep every event they drain; a list read after the loop is
// always empty and tail_touched (rows 13, 19) would test nothing
test("takeoff() and landing() return every event of their run, and tail_touched reads that list (review R3)", () => {
  const a = takeoff(L, 15), b = landing(L, 15);
  assert.ok(a.events.includes("liftoff"), `takeoff events: ${a.events}`);
  assert.ok(b.events.includes("touchdown"), `landing events: ${b.events}`);
  for (const r of [a, b]) assert.equal(r.tail_touched, r.events.includes("tail_strike"));
  // a run that does touch its tail says so: the aft-CG landing with the yoke snapped full back early (the method's
  // law with no wait: full back 0.5 s after the touchdown at about 53 KIAS)
  const c = landing(L, 15, { load: L.AFT, elevWait_s: 0 });
  assert.ok(c.events.includes("tail_strike") && c.tail_touched, `aft CG, early full back: ${c.events}`);
});

// review R2: a crash freezes the aircraft, so its ground speed falls to 0; that is not a stop, and the calibration must
// never read it as a roll nor write a value its solver did not converge to
test("a crashed landing is not a stop; the landing errors, Newton and stage 4 fail loudly or stay bounded (review R2)", (t) => {
  // (since ق120 the tail breaks only when it hits faster than limit.sink_fps: this slow-braking roll still rotates onto its
  // tail, and a limit of 1 ft/s makes that touch the crash this test needs)
  const low = lab(readJson(), { "gear.mu_brake": 0.2, "limit.sink_fps": 1 });
  const l = landing(low, 20);
  assert.ok(l.crashed && !l.ok && l.roll_ft === null && l.total_ft === null, JSON.stringify({ ok: l.ok, roll: l.roll_ft, crashed: l.crashed }));
  assert.throws(() => landingErrors(low), /crash/);
  assert.throws(() => solveN(([x]) => [x * x + 1], [1], [1e-3], () => {}, "no root", [1e-3]), /did not converge/);
  // stage 4 from a start far below: one bisection inside its bounds, the file's value again
  const json = readJson(), cur = Object.fromEntries(FREE.map((id) => [id, json.values.find((r) => r.id === id).value]));
  const got = stage4(json, { ...cur, "gear.mu_brake": 0.2 }, () => {})["gear.mu_brake"];
  assert.equal(got, cur["gear.mu_brake"]);
  t.diagnostic(`mu 0.2: the landing crashes (${l.crashed.cause}) and gives no roll; stage 4 started from 0.2 → ${got}`);
});

// ---------------------------------------------------------------- row 15: dynamic modes
function halfCycles(samples, t0) {
  const done = [];
  let cur = null;
  for (const [t, x] of samples) {
    if (t < t0 || x === 0) continue;
    const sg = Math.sign(x);
    if (!cur || sg !== cur.sg) { if (cur) done.push(cur); cur = { sg, t, x }; } else if (Math.abs(x) > Math.abs(cur.x)) { cur.t = t; cur.x = x; }
  }
  return done;
}
const SPIRAL_T2_MIN_S = 20;   // ق104: a divergent spiral may double its bank no faster than this
test("row 15: short period, phugoid, dutch roll, roll mode and spiral (ق104)", (t) => {
  const tg = { kias: 90, alt_ft: 4000, ...AWAY };
  const run = (sec, ctlAt) => {
    const f = mkAir();
    const r = trim(P, f, tg, { engine: L.E });
    assert.ok(r.ok, r.why);
    const out = [];
    for (let i = 0; i < sec * 120; i++) { const tt = f.t; f.step(H, { ctl: { ...r.ctl, ...ctlAt(tt, r.ctl) }, eng: r.eng }); out.push([f.t, f.sens(), f.env()]); }
    return { r, out };
  };
  // short period and phugoid: 0.1 of elevator for 1 s
  const pp = run(90, (tt) => (tt < 1 ? { elevator: 0.1 } : {}));
  const qMax = Math.max(...pp.out.map(([, s]) => Math.abs(s.w_b[1])));
  const q2 = Math.max(...pp.out.filter(([tt]) => tt > 2.95 && tt < 3.05).map(([, s]) => Math.abs(s.w_b[1])));
  assert.ok(q2 < 0.1 * qMax, `short period: ${q2} of ${qMax} 2 s after the pulse`);
  const v0 = pp.out[0][2].kcas;
  const hc = halfCycles(pp.out.map(([tt, , e]) => [tt, e.kcas - v0]), 2);
  for (let k = 1; k < hc.length; k++) assert.ok(Math.abs(hc[k].x) <= Math.abs(hc[k - 1].x) * 1.001, `phugoid half-cycle ${k} grew`);
  const last = hc.length - 1 - ((hc.length - 1) % 2);
  const period = (2 * (hc[last].t - hc[0].t)) / last, pRef = (Math.PI * Math.SQRT2 * pp.r.ktas * KT) / G0;
  assert.ok(Math.abs(rel(period, pRef)) <= 0.3, `phugoid period ${period} vs π√2·V/g ${pRef}`);
  // dutch roll: a rudder pulse, then hands off; the yaw rate's amplitude ratio per cycle
  const dr = run(15, (tt) => (tt < 0.5 ? { rudder: pp.r.ctl.rudder + 0.2 } : {}));
  const hr = halfCycles(dr.out.map(([tt, s]) => [tt, s.w_b[2]]), 0.6);
  assert.ok(hr.length >= 5, `${hr.length} dutch-roll half-cycles`);
  const ratio = Math.abs(hr[4].x / hr[2].x), drPeriod = hr[4].t - hr[2].t;
  assert.ok(ratio < 0.7, `dutch roll ratio per cycle ${ratio}`);
  // roll mode: a step of aileron; the time to 63 % of the roll rate it settles at
  const rm = run(4, () => ({ aileron: pp.r.ctl.aileron + 0.2 }));
  const ps = rm.out.map(([tt, s]) => [tt, s.w_b[0]]), pSS = ps.filter(([tt]) => tt > 2.5 && tt < 3.5).reduce((a, p) => a + p[1], 0) / ps.filter(([tt]) => tt > 2.5 && tt < 3.5).length;
  const tau = ps.find(([, p]) => p >= 0.632 * pSS)[0];
  assert.ok(pSS > 0 && tau < 1, `roll mode τ ${tau} s`);
  // spiral: a small aileron pulse, then hands off; a line through ln|φ| from 20 to 80 s
  const sp = run(80, (tt) => (tt < 1 ? { aileron: pp.r.ctl.aileron + 0.02 } : {}));
  const pts = sp.out.filter(([tt], i) => tt >= 20 && i % 120 === 119).map(([tt, , e]) => [tt, Math.log(Math.abs(e.roll_deg))]);
  const n = pts.length, mt = pts.reduce((a, p) => a + p[0], 0) / n, ml = pts.reduce((a, p) => a + p[1], 0) / n;
  const k = pts.reduce((a, p) => a + (p[0] - mt) * (p[1] - ml), 0) / pts.reduce((a, p) => a + (p[0] - mt) ** 2, 0);
  const t2 = Math.LN2 / Math.abs(k);
  assert.ok(k <= 0 || t2 >= SPIRAL_T2_MIN_S, `spiral: time to double ${t2} s`);
  t.diagnostic(`short period q ${(q2 / qMax).toFixed(3)} of its peak at 2 s; phugoid ${period.toFixed(1)} s (π√2·V/g ${pRef.toFixed(1)} s); ` +
    `dutch roll ratio ${ratio.toFixed(2)} per ${drPeriod.toFixed(2)} s; roll τ ${tau.toFixed(2)} s; spiral ${k > 0 ? "doubles" : "halves"} in ${t2.toFixed(1)} s`);
});

// ---------------------------------------------------------------- row 16: static margin and trim range
test("row 16: the neutral point ≥ 3 % MAC aft of cg.aft_in; hands-off trims from 1.2·Vs30 (forward CG) to Vne (aft CG) inside the trim travel [fitted: stage 6]", (t) => {
  // the classic flight-test way: the elevator angle to trim against CL (power off, so the slipstream does not change with
  // the speed) at two CGs; the CG where its slope would vanish. The slope is not quite linear in the CG here, so the point
  // is approximate (about 58 in from the pair 40/47.3 in since ق121): the margin asserted is far below it
  const el = P.v("surf.elevator_deg"), deg = (e) => (e >= 0 ? e * el[0] : e * el[1]);
  const slope = (cg) => {
    // (a real loading: the front and rear seats forward of 44 in, the rear seat and baggage aft of it; ق121: the old
    // pair needed −105 lb in the front seats at 47.3 in, which the mass model clipped to 0, so it flew another CG)
    const load = cg < 44 ? L.loadingFor(2400, cg, "f", "r") : L.loadingFor(2400, cg, "r", "b");
    const pts = [75, 95].map((kias) => { const r = trim(P, L.f, { kias, alt_ft: 3000, load, power: { throttle: 0, mixture: 1 }, free: "gamma", handsOff: false }, { engine: L.E }); assert.ok(r.ok, r.why); return [r.CL, deg(r.ctl.elevator)]; });
    return (pts[1][1] - pts[0][1]) / (pts[1][0] - pts[0][0]);
  };
  const c1 = 40, c2 = P.v("cg.aft_in"), s1 = slope(c1), s2 = slope(c2);
  const np = c1 - (s1 * (c2 - c1)) / (s2 - s1);
  const margin = ((np - c2) * 0.0254) / L.AF.wing.mac;
  assert.ok(s1 > 0 && s2 > 0 && margin >= 0.03, `neutral point ${np} in, ${(100 * margin).toFixed(1)} % MAC aft of ${c2}`);
  const ex = trimExtremes(L), [dn, up] = P.v("fdm.trim_elev_deg");
  assert.ok(ex.ok && ex.noseUp_deg <= up && ex.noseDown_deg <= dn, JSON.stringify({ up: ex.noseUp_deg, dn: ex.noseDown_deg }));
  // review F4: the trim tests' −400 fpm descent is a nose-down corner at both flap limits (flaps 30 at 2000 ft, where it
  // trims), and at 3000 ft it is a margin past full throttle, not "far beyond" it; the idle corner sets the nose-down end
  const vfeF = P.v("spd.vfe_full"), f30 = ex.cases.filter((c) => c.kias === vfeF && c.flaps_deg === 30);
  const d400 = f30.find((c) => c.vs_fpm === -400), idle = f30.find((c) => c.power && c.power.throttle === 0);
  assert.ok(d400 && d400.ok && d400.alt_ft === 2000, `the flaps-30 −400 fpm descent is a trimmed case: ${JSON.stringify(d400)}`);
  assert.ok(ex.cases.some((c) => c.flaps_deg === 10 && c.vs_fpm === -400 && c.ok), "the flaps-10 −400 fpm descent too");
  assert.equal(ex.noseDown_deg, -idle.deg, "the nose-down end is the flaps-30 idle corner");
  const hi = trim(P, L.f, { kias: vfeF, flaps_deg: 30, load: L.AFT, vs_fpm: -400, alt_ft: 3000, handsOff: false }, { engine: L.E });
  const m = /([0-9]+) RPM needed, full throttle gives ([0-9]+)/.exec(hi.why || "");
  assert.ok(hi.ok || (m && +m[1] - +m[2] < 0.01 * +m[2]), `at 3000 ft within 1 % of full throttle: ${hi.why}`);
  const st = P.v("stall.vs_kcas_flaps30");
  for (const tg of [{ kcas: 1.2 * st, flaps_deg: 30, load: L.FWD }, { kias: P.v("spd.vne"), load: L.AFT }]) {
    const r = trim(P, L.f, { alt_ft: 3000, power: { throttle: 0, mixture: 1 }, ...tg }, { engine: L.E });
    assert.ok(r.ok && Math.abs(r.ctl.trim) < 1, `hands off ${JSON.stringify(tg.kcas ?? tg.kias)}: ${r.why} ${r.ctl && r.ctl.trim}`);
  }
  t.diagnostic(`neutral point ${np.toFixed(1)} in (${(100 * margin).toFixed(1)} % MAC aft of ${c2} in); trim needs: nose up ${ex.noseUp_deg.toFixed(2)}° of ${up}, nose down ${ex.noseDown_deg.toFixed(2)}° of ${dn}`);
});

// ---------------------------------------------------------------- row 18: the standard-rate turn
test("row 18: a 360° standard-rate turn at 90 KIAS flown by the test pilot from wings level: bank atan(ωV/g) ±1°, n = 1/cos φ ±0.02, ball centred, height ±50 ft", (t) => {
  const f = mkAir();
  const w = P.v("turn.standard_rate_dps") * DEG;
  const lvl = trim(P, f, { kias: 90, alt_ft: 3000, ...AWAY }, { engine: L.E });
  const phi = Math.atan((w * lvl.ktas * KT) / G0) / DEG;
  // the power for the turn: the banked trim's (the test pilot flies the three primary controls only; review R5)
  const turnEng = trim(P, f, { kias: 90, alt_ft: 3000, bank_deg: phi, ...AWAY }, { engine: L.E }).eng;
  const r = trim(P, f, { kias: 90, alt_ft: 3000, ...AWAY }, { engine: L.E });   // back to wings level
  assert.ok(lvl.ok && r.ok, r.why);
  // the pilot: hold the speed, bank to φ for a heading always 90° ahead, the ball by rudder; the level trim as feed-forward
  const pilot = createPilot({ kcas: f.sens().kcas, bank_max_deg: phi, ff: { elevator: r.ctl.elevator, aileron: r.ctl.aileron, rudder: r.ctl.rudder } });
  const e0 = f.env();
  let turned = 0, last = e0.hdg_deg, dAlt = 0, nErr = 0, ball = 0, bank = 0, t0 = null, from = 0, ctlMax = 0;
  for (let i = 0; i < 200 * 120; i++) {
    pilot.set({ hdg_deg: (f.env().hdg_deg + 90) % 360 });
    const c = pilot.step(H, f);
    f.step(H, { ctl: { ...r.ctl, ...c }, eng: turnEng });
    const e = f.env(), s = f.sens();
    turned += ((e.hdg_deg - last + 540) % 360) - 180; last = e.hdg_deg;
    dAlt = Math.max(dAlt, Math.abs(e.msl_ft - e0.msl_ft));
    if (t0 === null && Math.abs(e.roll_deg - phi) < 0.5) { t0 = f.t; from = turned; }   // rolled in
    if (t0 === null) continue;
    nErr = Math.max(nErr, Math.abs(s.nz - 1 / Math.cos(e.roll_deg * DEG)));
    bank = Math.max(bank, Math.abs(e.roll_deg - phi));
    if (f.t > t0 + 5) ball = Math.max(ball, Math.abs(s.f_b[1]));                          // after the roll-in
    ctlMax = Math.max(ctlMax, Math.abs(c.rudder - r.ctl.rudder), Math.abs(c.aileron - r.ctl.aileron));
    if (turned - from >= 360) break;
  }
  assert.ok(t0 !== null && turned - from >= 360, `rolled in at ${t0} s, turned ${turned - from}°`);
  const rate = (turned - from) / (f.t - t0);
  near(Math.atan((rate * DEG * r.ktas * KT) / G0) / DEG, phi, 1, "the bank of the measured rate");
  assert.ok(bank < 1 && nErr < 0.02 && ball < 0.1 && dAlt < 50, JSON.stringify({ bank, nErr, ball, dAlt }));
  assert.ok(ctlMax > 0.005, `the pilot moved the aileron or rudder away from the level trim (${ctlMax})`);
  t.diagnostic(`${phi.toFixed(1)}° of bank (held ±${bank.toFixed(2)}°): ${rate.toFixed(3)} °/s, 360° in ${(f.t - t0).toFixed(1)} s after a ${t0.toFixed(1)} s roll-in, n error ${nErr.toFixed(4)}, lateral ${ball.toFixed(3)} m/s², height ±${dAlt.toFixed(1)} ft`);
});

// ---------------------------------------------------------------- row 19: crosswind (a gap: the test pilot, ق103)
test("row 19: 15 kt of crosswind, takeoff and wing-low landing: measured (MISS, ق103)", (t) => {
  const kt = P.v("wind.max_demo_xwind");
  const wind = { dir_deg: 0, kt, gust_kt: 0, turb: 0 };   // from the left of runway 09
  const a = takeoff(L, 15, { wind, aileron: (k) => -0.8 * Math.max(0.15, 1 - k / 55) });
  const b = landing(L, 15, { wind, start_ft: 300, wingLow: -0.8 });
  assert.ok(!a.crashed && !b.crashed && !a.tail_touched && !b.tail_touched, `${a.events} ${b.events}`);
  // the plan's ±3 m and ≤ 90 % of travel are not met by this pilot: its measured values, so a change shows
  near(a.off_max_m, 6.55, 0.5, "takeoff: off the centreline (plan ±3 m)");
  near(b.off_max_m, 15.70, 1, "landing: off the centreline (plan ±3 m; 13.76 before the damped flare of review F2)");
  // the takeoff's rudder is inside the plan's 90 % since ق119 (at its stop before: the faster liftoff kept the wheels down
  // longer in the crosswind)
  near(a.ctl_max.rudder, 0.746, 0.02, "takeoff: the rudder's largest use (plan ≤ 0.9)");
  t.diagnostic(`takeoff: ${a.off_max_m.toFixed(1)} m off, controls ${JSON.stringify(a.ctl_max)}; landing: ${b.off_max_m.toFixed(1)} m off, controls ${JSON.stringify(b.ctl_max)}`);
});

// ---------------------------------------------------------------- row 20: ground (the calibrated parts)
test("row 20: the parking brake holds engine.runup_rpm for 30 s (< 5 cm); differential braking reaches gear.steer_brake_max_deg in the full aircraft [fitted: stage 4]", (t) => {
  const W = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
  const ap = W.airports.find((x) => x.ident === "XSDR");
  const f = createFdm(P, { af: L.AF, ground: { at: () => ({ h_m: ap.elev_ft * FT, n_w: [0, 1, 0], surf: "paved", area: null }), height: () => ap.elev_ft * FT } });
  f.setState({ x_m: 0, z_m: 0, hdg_deg: 90, onGround: true });
  for (let i = 0; i < 240; i++) f.step(H, { ctl: { park: true } });
  const p0 = f.kin().pos_w, rho = f.env().rho, rpm = P.v("engine.runup_rpm");
  const eng = { thrust_n: L.E.propThrust(rpm, 0, rho), torque_nm: L.E.propTorque(rpm, 0, rho), rpm };
  for (let i = 0; i < 30 * 120; i++) f.step(H, { ctl: { park: true, elevator: 1 }, eng });
  const p1 = f.kin().pos_w, moved = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
  assert.ok(moved < 0.05 && f.events().length === 0, `moved ${moved} m`);
  const deg = diffBrakeDeg(L), max = P.v("gear.steer_brake_max_deg");
  assert.ok(deg >= max - 0.5 && deg <= max + 1e-9, `${deg}°`);
  t.diagnostic(`run-up: moved ${(moved * 100).toFixed(2)} cm in 30 s; differential braking: ${deg.toFixed(2)}°`);
});

// ---------------------------------------------------------------- row 22: determinism over 10 minutes
test("row 22: 10 minutes of turbulent flight twice give the same JSON; a restore at 300 s the same end; another seed differs", (t) => {
  const go = (seed, split, sec = 600) => {
    const mk = () => mkAir({ seed });
    let f = mk();
    const r = trim(P, f, { kias: 95, alt_ft: 4000, ...AWAY }, { engine: L.E });
    f.wind.set({ dir_deg: 240, kt: 12, gust_kt: 8, turb: 2 });
    const pilot = createPilot({ kcas: r.kcas, hdg_deg: 90, ff: r.ctl });
    const fly = (sec) => { for (let i = 0; i < sec * 120; i++) f.step(H, { ctl: { ...r.ctl, ...pilot.step(H, f) }, eng: r.eng }); };
    if (split == null) { fly(sec); return JSON.stringify(f.serialize()); }
    fly(split);
    const mid = JSON.parse(JSON.stringify({ f: f.serialize() }));
    f = mkAir({ seed: 999 });
    f.restore(mid.f);
    fly(600 - split);
    return JSON.stringify(f.serialize());
  };
  const a = go(7), b = go(7);
  assert.equal(b, a);
  assert.notEqual(go(8, null, 60), go(7, null, 60), "another seed, another flight");
  const c = go(7, 300);
  // the pilot's integrators are not in the fdm's state: the restored run continues with the same pilot object, so its
  // end is the same bits
  assert.equal(c, a);
  t.diagnostic(`${a.length} bytes of state after 600 s, identical twice and after a restore at 300 s`);
});

// ---------------------------------------------------------------- review R7: the constants of sim/atmosphere.js (ق98)
test("the calibrator and this file write no unit or ISA constant of sim/atmosphere.js again (review R7, ق98)", () => {
  for (const f of ["tools/flight/fdm_calibrate.mjs", "tests/sim/fdm_calibration.test.mjs"]) {
    const src = fs.readFileSync(ROOT + f, "utf8").split("\n").filter((l) => !/^\s*\/\//.test(l) && !/doesNotMatch/.test(l)).join("\n");
    assert.doesNotMatch(src, /6076|0\.0065|0\.514444|\b1\.225\b|\b1852\b|\b0\.3048\b/, `${f}: a constant of sim/atmosphere.js written again`);
  }
});

// ---------------------------------------------------------------- review R6: the calibrated rows stay calibrated
test("fdm_calibrate --check passes: the 7 calibrated rows are what the calibrator writes today (review R6)", (t) => {
  const t0 = performance.now();
  const r = spawnSync(process.execPath, [ROOT + "tools/flight/fdm_calibrate.mjs", "--check"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  for (const id of FREE) assert.match(r.stdout, new RegExp(`^${id.replace(".", "\\.")} `, "m"), id);
  assert.doesNotMatch(r.stdout, /\(changed\)/);
  t.diagnostic(`--check in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
});

test("a calibration from a perturbed start writes the file's digits: no valley left to stop in (review R6)", (t) => {
  const json = readJson();
  const file = Object.fromEntries(FREE.map((id) => [id, json.values.find((r) => r.id === id).value]));
  // the reviewer's two starts (cd0 0.0212; a Ct with a slope at J = 0) plus a low horn, e and clmax, and the wing as
  // drawn (no added incidence, as before ق119)
  const start = { "fdm.cd0_body": 0.0212, "eng.prop_ct": [0.0708, 0.1704, -0.396, 0.1547], "fdm.horn_alpha_deg": 12,
    "fdm.e_oswald": 0.72, "fdm.clmax_flaps": [1.55, 1.9, 2.2, 2.5], "fdm.wing_incidence_add_deg": 0 };
  for (const r of json.values) if (r.id in start) r.value = start[r.id];
  const t0 = performance.now();
  assert.deepEqual(calibrate(json), file);
  t.diagnostic(`reproduced in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
});

// ---------------------------------------------------------------- review R5: what is fitted is said, row 18 is flown
test("the fitted rows' tests say [fitted: stage N], and row 18 is flown by the test pilot (review R5)", () => {
  const src = fs.readFileSync(ROOT + "tests/sim/fdm_calibration.test.mjs", "utf8");
  const title = (start) => { const m = src.match(new RegExp(`^test\\("(${start}[^"]*)"`, "m")); assert.ok(m, start); return m[1]; };
  for (const [start, stages] of [["rows 1–3", ["stage 1", "stage 5"]], ["rows 5, 6", ["stage 2\\+3"]], ["rows 10–12", ["stage 2\\+3"]],
    ["row 16", ["stage 6"]], ["row 20", ["stage 4"]]]) {
    for (const st of stages) assert.match(title(start), new RegExp(`\\[(the mean )?fitted: ${st}\\]`), start);
  }
  const body18 = src.slice(src.indexOf('test("row 18'), src.indexOf('test("row 19'));
  assert.match(body18, /createPilot\(/, "row 18 flies the test pilot");
  assert.doesNotMatch(body18, /ctl: r\.ctl, eng: r\.eng/, "row 18 does not hold the banked trim's controls");
});

// ---------------------------------------------------------------- the rows asserted elsewhere
test("rows 17, 20, 21, 23: their plan checks are in aero.test.mjs, gear.test.mjs and fdm.test.mjs (same values file)", () => {
  const has = (file, title) => assert.ok(fs.readFileSync(ROOT + "tests/sim/" + file, "utf8").includes(title), `${file}: «${title}»`);
  has("aero.test.mjs", "derivative signs by finite differences (plan §3 test 17)");
  has("aero.test.mjs", "ground effect on the aircraft: the wing's induced drag at the same wing lift, against the table");
  has("gear.test.mjs", "full pedal: the nose wheel at gear.steer_pedal_deg and a turn radius of wheelbase / tan(angle) ±10 %");
  has("fdm.test.mjs", "parked 600 s with the parking brake SET: drift under 1 mm, no jitter, no events");
  for (const title of ["events: overspeed past Vne", "events: over_g past the IM limit", "events: flying into the ground crashes (terrain)",
    "drops: 0.3 m settles with a normal touchdown, 0.6 m is a hard landing", "crashes by attitude: propeller strike, tail strike"]) {
    has(title.startsWith("events") ? "fdm.test.mjs" : "gear.test.mjs", title);
  }
});
