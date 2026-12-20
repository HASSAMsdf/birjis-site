// node --test tests/sim/ : sim/engine.js calibrated against the published numbers.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createEngine } from "../../sim/engine.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const E = createEngine(P);
const HP_W = 745.7;
const KT = 0.514444;

// ISA (physical constants) for the cruise-table altitudes.
function isa(altFt) {
  const h = altFt * 0.3048;
  const T = 288.15 - 0.0065 * h;
  const p = 101325 * Math.pow(T / 288.15, 5.25588);
  return { rho: p / (287.053 * T), oat_c: T - 273.15 };
}

// Throttle that gives this RPM (steady), with these settings.
function throttleFor(rpm, o) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 50; i++) {
    const mid = 0.5 * (lo + hi);
    if (E.steadyRpm({ ...o, throttle: mid }) < rpm) lo = mid; else hi = mid;
  }
  return 0.5 * (lo + hi);
}

// At a fixed RPM and airspeed the propeller power is fixed; this finds the throttle that makes
// the engine deliver it with mixture lever l (brake power grows with throttle).
function matchAt(rpm, tas, rho, l) {
  const need = E.propPower(rpm, tas, rho) / HP_W;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 50; i++) {
    const mid = 0.5 * (lo + hi);
    if (E.perf({ rpm, throttle: mid, mixture: l, rho, tas_ms: tas }).power_hp < need) lo = mid; else hi = mid;
  }
  const th = 0.5 * (lo + hi);
  return { th, ...E.perf({ rpm, throttle: th, mixture: l, rho, tas_ms: tas }) };
}

// Recommended lean: 50 F rich of peak EGT at this RPM and airspeed.
function recommendedLean(rpm, tas, rho) {
  let pk = null;
  for (let l = 0.2; l <= 1.0001; l += 0.002) {
    const a = matchAt(rpm, tas, rho, l);
    if (a.th < 1 - 1e-6 && a.egt_f != null && (!pk || a.egt_f > pk.egt_f)) pk = { ...a, l };
  }
  assert.ok(pk, "a peak EGT exists");
  let lo = pk.l;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = 0.5 * (lo + hi);
    if (matchAt(rpm, tas, rho, mid).egt_f > pk.egt_f - P.v("eng.rec_lean_rop_f")) lo = mid; else hi = mid;
  }
  return { peak: pk, rec: matchAt(rpm, tas, rho, 0.5 * (lo + hi)) };
}

test("rated power at engine.rpm_max, full throttle, sea level, best-power mixture", () => {
  let best = 0;
  for (let l = 0.3; l <= 1.0001; l += 0.005) {
    best = Math.max(best, E.perf({ rpm: P.v("engine.rpm_max"), throttle: 1, mixture: l, rho: 1.225 }).power_hp);
  }
  assert.ok(Math.abs(best - P.v("engine.power")) < 0.01 * P.v("engine.power"), `best ${best}`);
});

test("static RPM: leaned for max RPM inside engine.static_rpm, never at engine.rpm_max", () => {
  const [lo, hi] = P.v("engine.static_rpm");
  let best = 0;
  for (let l = 0.2; l <= 1.0001; l += 0.005) {
    const r = E.steadyRpm({ throttle: 1, mixture: l, rho: 1.225, tas_ms: 0 });
    assert.ok(r < P.v("engine.rpm_max"), `mixture ${l.toFixed(3)}: ${r}`);
    best = Math.max(best, r);
  }
  assert.ok(best >= lo && best <= hi, `static ${best.toFixed(0)} in [${lo}, ${hi}]`);
  const rich = E.steadyRpm({ throttle: 1, mixture: 1, rho: 1.225, tas_ms: 0 });
  assert.ok(rich >= lo && rich <= hi, `full rich static ${rich.toFixed(0)} in [${lo}, ${hi}]`);
  assert.ok(rich <= best, "leaning for max RPM never lowers the static RPM");
});

test("idle RPM near engine.idle_rpm (throttle closed, full rich)", () => {
  const idle = E.steadyRpm({ throttle: 0, mixture: 1, rho: 1.225, tas_ms: 0 });
  assert.ok(Math.abs(idle - P.v("engine.idle_rpm")) <= 100, `idle ${idle.toFixed(0)}`);
});

test("magneto check at engine.runup_rpm: drops within limits, a rough magneto exceeds them", () => {
  const o = { mixture: 1, rho: 1.225, tas_ms: 0 };
  const th = throttleFor(P.v("engine.runup_rpm"), o);
  const both = E.steadyRpm({ ...o, throttle: th, mags: "BOTH" });
  assert.ok(Math.abs(both - P.v("engine.runup_rpm")) < 1);
  const dropL = both - E.steadyRpm({ ...o, throttle: th, mags: "L" });
  const dropR = both - E.steadyRpm({ ...o, throttle: th, mags: "R" });
  assert.ok(dropL > 0 && dropR > 0, "a single magneto always drops a little");
  assert.ok(dropL <= P.v("engine.mag_drop_max") && dropR <= P.v("engine.mag_drop_max"), `drops ${dropL} ${dropR}`);
  assert.ok(Math.abs(dropL - dropR) <= P.v("engine.mag_diff_max"));
  const roughL = both - E.steadyRpm({ ...o, throttle: th, mags: "L", roughL: true });
  const roughR = both - E.steadyRpm({ ...o, throttle: th, mags: "R", roughR: true });
  assert.ok(roughL > P.v("engine.mag_drop_max"), `rough L drop ${roughL}`);
  assert.ok(roughR > P.v("engine.mag_drop_max"), `rough R drop ${roughR}`);
  assert.ok(roughL - dropR > P.v("engine.mag_diff_max"));
  assert.equal(E.steadyRpm({ ...o, throttle: th, mags: "OFF" }), 0, "mags OFF: no power");
});

test("cruise table: propeller power within 10% of %MCP x engine.power, fuel flow at recommended lean within 10%", () => {
  const P180 = P.v("engine.power");
  for (const [alt, rpm, pct, ktas, gph] of P.v("perf.cruise_table")) {
    const { rho } = isa(alt);
    const tas = ktas * KT;
    const pAbs = E.propPower(rpm, tas, rho) / HP_W;
    const target = (pct / 100) * P180;
    assert.ok(Math.abs(pAbs / target - 1) <= 0.10, `${alt} ft ${rpm}: ${pAbs.toFixed(1)} hp vs ${target.toFixed(1)}`);
    const { peak, rec } = recommendedLean(rpm, tas, rho);
    assert.ok(Math.abs(rec.ff_gph / gph - 1) <= 0.10, `${alt} ft ${rpm}: ${rec.ff_gph.toFixed(2)} gph vs ${gph}`);
    assert.ok(Math.abs(peak.egt_f - P.v("eng.rec_lean_rop_f") - rec.egt_f) < 1, "eng.rec_lean_rop_f rich of peak");
    const mine = E.recommendedLean(rpm, rho, tas);
    assert.ok(Math.abs(mine.ff_gph / rec.ff_gph - 1) < 0.01, "E.recommendedLean agrees");
    const [eLo, eHi] = P.v("egt.gauge");
    assert.ok(rec.egt_f > eLo && rec.egt_f < eHi, `EGT ${rec.egt_f.toFixed(0)} on the gauge`);
  }
});

test("propThrust: consistent with the absorbed power (T V = eta P), positive static, drag when stopped", () => {
  const rho = 1.225;
  for (const [rpm, kt] of [[2400, 90], [2500, 110], [2600, 120], [2200, 70]]) {
    const V = kt * KT;
    const T = E.propThrust(rpm, V, rho);
    const Pw = E.propPower(rpm, V, rho);
    const eta = E.propEfficiency(E.advanceRatio(rpm, V));
    assert.ok(T > 0 && eta > 0.5 && eta < 0.9, `eta ${eta}`);
    assert.ok(Math.abs(T * V - eta * Pw) < 1e-6 * Pw, "T V = eta P");
  }
  const T0 = E.propThrust(2350, 0, rho);
  assert.ok(T0 > 0 && Number.isFinite(T0));
  assert.ok(E.propThrust(0, 30, rho) < 0, "a stopped propeller in the wind is drag");
  assert.equal(E.propThrust(0, 0, rho), 0);
  assert.ok(E.propThrust(2350, 0, rho * 0.8) < T0, "less thrust in thinner air");
});

test("propThrust past zero thrust (F10, ق99, ق100): a continuous branch with the same slope, the stopped drag = eng.prop_ct_stop", () => {
  const rho = 1.225, D = E.D, Jz = E.Jz;
  const [ct0, ct1, ct2, ct3 = 0] = P.v("eng.prop_ct"), cs = P.v("eng.prop_ct_stop");
  const ctW = (J) => ct0 + J * (ct1 + J * (ct2 + J * ct3));
  assert.ok(Jz > 0.8 && Jz < 1.5, `Jz ${Jz}`);
  assert.ok(Math.abs(ctW(Jz)) < 1e-12, "Jz is the working curve's zero");
  for (let J = 0; J < Jz - 1e-3; J += 0.01) assert.ok(ctW(J) > 0, `the first positive zero: Ct(${J}) = ${ctW(J)}`);
  // value and slope continuous at Jz; the working curve unchanged below it
  const d = 1e-6;
  assert.ok(Math.abs(E.ct(Jz + d)) < 1e-5 && Math.abs(E.ct(Jz - d)) < 1e-5);
  const sL = (E.ct(Jz - d) - E.ct(Jz - 2 * d)) / d, sR = (E.ct(Jz + 2 * d) - E.ct(Jz + d)) / d;
  assert.ok(Math.abs(sL - sR) < 1e-4, `slopes ${sL} ${sR}`);
  assert.equal(E.ct(0.5), ctW(0.5));
  // propThrust = rho n^2 D^4 ct(J) on both sides (the cubic term too), and the stopped propeller's drag is rho cs V^2 D^2
  for (const [rpm, kt] of [[2400, 90], [2300, 0], [2350, 30], [1200, 70], [600, 68], [450, 80], [300, 90]]) {
    const V = kt * KT, n = rpm / 60;
    assert.ok(Math.abs(E.propThrust(rpm, V, rho) - rho * n * n * D ** 4 * E.ct(V / (n * D))) < 1e-9 * Math.max(1, Math.abs(E.propThrust(rpm, V, rho))));
  }
  const V = 35;
  assert.ok(Math.abs(E.propThrust(0, V, rho) - rho * cs * V * V * D * D) < 1e-9);
  assert.equal(E.propThrust(0, 0, rho), 0);
  // a windmilling propeller (n > 0, J past the dip) drags more than a stopped one
  const TW = E.propThrust(430, V, rho);
  assert.ok(TW < E.propThrust(0, V, rho), `windmill ${TW}, stopped ${E.propThrust(0, V, rho)}`);
  // finite everywhere, monotone in V at a fixed RPM past Jz
  let last = Infinity;
  for (let v = Jz * 7 * D + 0.1; v < 80; v += 2) { const T = E.propThrust(420, v, rho); assert.ok(Number.isFinite(T) && T < last); last = T; }
  // the method on the quadratic of F9 (eng.prop_ct = [0.1, −0.0026, −0.0974] before the calibration): the branch drags less
  // than the working quadratic carried past its zero, and eng.prop_ct_stop = its J^2 term gives back the single quadratic
  // (the method before ق99)
  const F9 = [0.1, -0.0026, -0.0974];
  const rowsF9 = (stop) => JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")
    .replace(/("id": "eng\.prop_ct", "value": )\[[^\]]*\]/, `$1${JSON.stringify(F9)}`)
    .replace(/("id": "eng\.prop_ct_stop", "value": )[^,]+/, `$1${stop}`));
  const E9 = createEngine(makeParams(rowsF9(cs)));
  const nW = 430 / 60, TW9 = E9.propThrust(430, V, rho);
  const Told = rho * (F9[0] * nW * nW * D ** 4 + F9[1] * nW * V * D ** 3 + F9[2] * V * V * D * D);
  assert.ok(TW9 < E9.propThrust(0, V, rho) && TW9 > Told, `F9 windmill ${TW9}, stopped ${E9.propThrust(0, V, rho)}, single quadratic ${Told}`);
  const E2 = createEngine(makeParams(rowsF9(F9[2])));
  for (const J of [0.3, 1, 2, 3.5]) assert.ok(Math.abs(E2.ct(J) - (F9[0] + F9[1] * J + F9[2] * J * J)) < 1e-12);
});

test("fuel flow in fuel.flow_green at idle, run-up and every cruise row at recommended lean", () => {
  const [ffLo, ffMax] = P.v("fuel.flow_green");
  const inG = (ff, what) => assert.ok(ff > ffLo && ff <= ffMax, `${what}: ff ${ff}`);
  const idle = E.steadyRpm({ throttle: 0, mixture: 1, rho: 1.225 });
  inG(E.perf({ rpm: idle, throttle: 0, mixture: 1 }).ff_gph, "idle");
  const th = throttleFor(P.v("engine.runup_rpm"), { mixture: 1, rho: 1.225 });
  inG(E.perf({ rpm: P.v("engine.runup_rpm"), throttle: th, mixture: 1 }).ff_gph, "run-up");
  for (const [alt, rpm, , ktas] of P.v("perf.cruise_table")) {
    const { rho } = isa(alt);
    inG(recommendedLean(rpm, ktas * KT, rho).rec.ff_gph, `${alt} ft ${rpm}`);
  }
  // Full throttle: leaning lowers the flow, full rich is the most (about 14.6 GPH, above the arc: the IM gives no full-power
  // flow, so it is an open question in TODO-VERIFY.md, section «لعبة الطيران وقمرة سيسنا الحيّة»).
  const rpmR = E.steadyRpm({ throttle: 1, mixture: 1, rho: 1.225 });
  const rich = E.perf({ rpm: rpmR, throttle: 1, mixture: 1 }).ff_gph;
  const rpmL = E.steadyRpm({ throttle: 1, mixture: 0.8, rho: 1.225 });
  assert.ok(E.perf({ rpm: rpmL, throttle: 1, mixture: 0.8 }).ff_gph < rich);
});

// At the recommended lean (the mixture the cruise table assumes) EGT is on its gauge (egt.gauge: no printed limit); at a richer
// lever (0.8) the engine is cooler: its EGT is below the recommended-lean one (and may sit under the gauge's low end).
test("settled cruise: oil, CHT, oil pressure and fuel flow in their green ranges, EGT on its gauge; dynamics stay put", () => {
  for (const [alt, rpmT, , ktas] of P.v("perf.cruise_table").filter((r, i) => i % 4 === 0)) {
    const { rho, oat_c } = isa(alt);
    const tas = ktas * KT;
    const settled = (mixture) => {
      const th = throttleFor(rpmT, { mixture, rho, tas_ms: tas });
      const st = E.createState({ hobbs_h: 0 });
      E.settle(st, { throttle: th, mixture, rho, tas_ms: tas, oat_c });
      return { st, th };
    };
    const inG = (x, id, m) => assert.ok(x >= P.v(id)[0] && x <= P.v(id)[1], `${id}: ${x.toFixed(1)} at ${alt} ft ${rpmT}, mixture ${m}`);
    const lean = E.recommendedLean(rpmT, rho, tas).mixture;
    const egt = {};
    for (const mixture of [lean, 0.8]) {
      const { st, th } = settled(mixture);
      inG(st.oilT_f, "oil.temp_green", mixture);
      inG(st.cht_f, "cht.green", mixture);
      inG(st.oilP, "oil.press_green", mixture);
      inG(st.ff_gph, "fuel.flow_green", mixture);
      egt[mixture === lean ? "lean" : "rich"] = st.egt_f;
      if (mixture === lean) inG(st.egt_f, "egt.gauge", mixture);
      const rpm0 = st.rpm;
      const inp = { throttle: th, mixture, mags: "BOTH", starter: 0, supply: true, tas_ms: tas, rho, oat_c };
      for (let i = 0; i < 60 * 120; i++) E.step(st, inp, 1 / 120);
      assert.ok(st.running && Math.abs(st.rpm - rpm0) < 0.01 * rpm0, `rpm ${st.rpm} vs ${rpm0}`);
      assert.ok(Math.abs(st.hobbs_h - 60 / 3600) < 1e-6, "hobbs counts running time");
    }
    assert.ok(egt.rich < egt.lean, `richer is cooler at ${alt} ft ${rpmT}: ${egt.rich.toFixed(0)} vs ${egt.lean.toFixed(0)}`);
  }
});

test("15 minutes at full power on the ground: oil temperature and CHT below their limits", () => {
  const st = E.createState({ oat_f: 59 });
  E.settle(st, { throttle: 0.1, mixture: 1, oat_c: 15 });
  const inp = { throttle: 1, mixture: 1, mags: "BOTH", starter: 0, supply: true, tas_ms: 0, rho: 1.225, oat_c: 15 };
  for (let i = 0; i < 15 * 60 * 20; i++) E.step(st, inp, 1 / 20);
  assert.ok(st.running && st.rpm > P.v("engine.static_rpm")[0] - 100, `rpm ${st.rpm}`);
  assert.ok(st.oilT_f >= P.v("oil.temp_green")[0], `oil warmed up: ${st.oilT_f}`);
  assert.ok(st.oilT_f <= P.v("oil.temp_max"), `oil ${st.oilT_f}`);
  assert.ok(st.cht_f <= P.v("cht.green")[1], `cht ${st.cht_f}`);
  assert.ok(st.oilP <= P.v("oil.press_max"));
});
