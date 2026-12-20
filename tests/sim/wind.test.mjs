// node --test tests/sim/ : sim/wind.js, the mean wind and its profile, the seeded Dryden-form turbulence, the 1−cos gusts,
// determinism and serialize/restore (docs/flight-contract.md «sim/wind.js», ق85).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createWind } from "../../sim/wind.js";
import { FT, KT, DEG } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const H = 1 / 120;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

test("the module is pure: no DOM, three.js, JSON import, time or Math.random", () => {
  const code = fs.readFileSync(ROOT + "sim/wind.js", "utf8");
  for (const bad of ["Math.random", "Date.now", "document.", "window.", "THREE", "require(", "fetch(", ".json"]) assert.ok(!code.includes(bad), bad);
  const imports = [...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]).sort();
  assert.deepEqual(imports, ["./atmosphere.js", "./rng.js"]);
});

test("no wind gives exactly [0, 0, 0]; a mean wind blows FROM its direction, through the power-law profile", () => {
  const w = createWind(P, { seed: 7 });
  for (let i = 0; i < 600; i++) w.step(H, { agl_m: 300, tas_ms: 50 });
  assert.deepEqual(w.at({ agl_m: 300, R_bn: I3 }), { w_ned: [0, 0, 0], rot_b: [0, 0, 0] });
  // from the west (270) at 10 kt: the air moves east, at the reference height exactly 10 kt
  w.set({ dir_deg: 270, kt: 10 });
  const ref = P.v("wind.ref_h_m");
  const a = w.at({ agl_m: ref, R_bn: I3 }).w_ned;
  near(a[0], 0, 1e-12, "north"); near(a[1], 10 * KT, 1e-12, "east"); assert.equal(a[2], 0);
  // from the north (360 = 0): the air moves south
  w.set({ dir_deg: 360, kt: 8 });
  const b = w.at({ agl_m: ref, R_bn: I3 }).w_ned;
  near(b[0], -8 * KT, 1e-12, "south"); near(b[1], 0, 1e-12, "east");
  assert.deepEqual(w.mean(ref), { dir_deg: 0, kt: 8 });
  // at or below the ground: no wind
  assert.deepEqual(w.at({ agl_m: 0 }).w_ned, [0, 0, 0]);
  assert.deepEqual(w.at({ agl_m: -3 }).w_ned, [0, 0, 0]);
});

test("profile ratio at two heights: (h2/h1)^wind.profile_exp below wind.bl_top_ft, constant above", () => {
  const w = createWind(P, { seed: 1 });
  w.set({ dir_deg: 200, kt: 12 });
  const e = P.v("wind.profile_exp"), top = P.v("wind.bl_top_ft") * FT;
  const sp = (h) => Math.hypot(...w.at({ agl_m: h }).w_ned);
  near(sp(100) / sp(10), Math.pow(10, e), 1e-12, "100 m vs 10 m");
  near(sp(2) / sp(50), Math.pow(2 / 50, e), 1e-12, "2 m vs 50 m");
  near(sp(top + 500), sp(top), 1e-12, "above the boundary layer");
  near(w.mean(100).kt / w.mean(10).kt, Math.pow(10, e), 1e-12, "mean() follows the same profile");
  // the 1/7 law: about 1.39 times the 10 m wind at 100 m
  near(sp(100) / sp(10), 1.39, 0.01, "1/7 power law");
});

test("zero turbulence is steady: the same air at every step, and the rng is not drawn", () => {
  const w = createWind(P, { seed: 3 });
  w.set({ dir_deg: 120, kt: 15, turb: 0 });
  const first = w.at({ agl_m: 50 });
  const r0 = w.serialize().rng;
  for (let i = 0; i < 12000; i++) {
    w.step(H, { agl_m: 50, tas_ms: 45 });
    assert.deepEqual(w.at({ agl_m: 50 }), first);
  }
  assert.equal(w.serialize().rng, r0);
  // switching turbulence off clears it at once
  w.set({ dir_deg: 120, kt: 15, turb: 2 });
  for (let i = 0; i < 100; i++) w.step(H, { agl_m: 50, tas_ms: 45 });
  assert.notDeepEqual(w.at({ agl_m: 50 }), first);
  w.set({ dir_deg: 120, kt: 15, turb: 0 });
  assert.deepEqual(w.at({ agl_m: 50 }), first);
});

// The standard deviation of each turbulence component over 10 simulated minutes, against the model's σ
function sigmas(seed, level, agl_m, tas_ms, dir = 0) {
  const w = createWind(P, { seed });
  w.set({ dir_deg: dir, kt: 0, turb: level });
  const to = (dir + 180) * DEG, c = Math.cos(to), s = Math.sin(to);
  const sum = [0, 0, 0], sq = [0, 0, 0];
  const n = 600 * 120;
  for (let i = 0; i < n; i++) {
    w.step(H, { agl_m, tas_ms });
    const [N, E, D] = w.at({ agl_m }).w_ned;
    const comp = [N * c + E * s, -N * s + E * c, D];   // back into u (along the wind), v (right of it), w (down)
    for (let k = 0; k < 3; k++) { sum[k] += comp[k]; sq[k] += comp[k] * comp[k]; }
  }
  return sum.map((m, k) => Math.sqrt(sq[k] / n - (m / n) ** 2));
}

test("turbulence: σ of each component within ±15 % of the Dryden-form value over 10 simulated minutes", () => {
  // low altitude, moderate: 500 ft above the ground at 50 m/s
  const h = 500 * FT;
  const w20 = P.v("turb.w20_kt")[1], k = P.v("turb.sigma_w_k"), [c0, c1] = P.v("turb.low_coef"), [, eS] = P.v("turb.low_exp");
  const sw = k * w20 * KT, su = sw / Math.pow(c0 + c1 * 500, eS);
  const want = createWind(P).turbParams(h, 2).s;
  near(want[2], sw, 1e-12, "σ_w = k·W20"); near(want[0], su, 1e-12, "σ_u"); near(want[1], su, 1e-12, "σ_v");
  for (const seed of [11, 12]) {
    const got = sigmas(seed, 2, h, 50, 250);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(got[i] / want[i] - 1) <= 0.15, `seed ${seed} comp ${i}: ${got[i]} vs ${want[i]}`);
  }
  // medium altitude, light: 4000 ft, isotropic turb.sigma_high_fps, three components pooled (the scale is long)
  const hi = createWind(P).turbParams(4000 * FT, 1).s;
  for (const v of hi) near(v, P.v("turb.sigma_high_fps")[0] * FT, 1e-12, "high σ");
  const g = sigmas(21, 1, 4000 * FT, 60);
  const pooled = Math.sqrt((g[0] ** 2 + g[1] ** 2 + g[2] ** 2) / 3);
  assert.ok(Math.abs(pooled / hi[0] - 1) <= 0.15, `high pooled ${pooled} vs ${hi[0]}`);
});

// The turbulence components u, v, w over a seeded run at a fixed height and speed (the σ test above passes for any filter
// coefficient, since x ← a·x + σ√(1 − a²)·n keeps σ² whatever a is: this one checks the time scale)
function series(seed, level, agl_m, tas_ms, sec) {
  const w = createWind(P, { seed });
  w.set({ dir_deg: 0, kt: 0, turb: level });
  const to = 180 * DEG, c = Math.cos(to), s = Math.sin(to);
  const n = Math.round(sec / H), xs = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i++) {
    w.step(H, { agl_m, tas_ms });
    const [N, E, D] = w.at({ agl_m }).w_ned;
    xs[0][i] = N * c + E * s; xs[1][i] = -N * s + E * c; xs[2][i] = D;
  }
  return { xs, l: w.turbParams(agl_m, level).l };
}
const acf = (x, lag) => { let a = 0, b = 0; for (let i = 0; i + lag < x.length; i++) { a += x[i] * x[i]; b += x[i] * x[i + lag]; } return b / a; };

test("turbulence time scale: the step coefficient is exp(−V·h/L) and the correlation at the lag L/V is e⁻¹ (review B2)", () => {
  // 30 simulated minutes each: low altitude (500 ft, moderate, 50 m/s; u and w have different L) and above
  // turb.high_base_ft (4000 ft, light, 60 m/s; L = turb.l_high_ft)
  assert.ok(4000 > P.v("turb.high_base_ft") && 500 < P.v("turb.low_top_ft"));
  for (const [seed, level, hft, V] of [[31, 2, 500, 50], [32, 1, 4000, 60]]) {
    const { xs, l } = series(seed, level, hft * FT, V, 1800);
    for (const k of [0, 2]) {
      const x = xs[k], a = Math.exp((-V * H) / l[k]);
      // the fitted one-step coefficient Σx·x₊₁/Σx² of a first-order Gauss–Markov process: standard error √((1 − a²)/n)
      const se = Math.sqrt((1 - a * a) / x.length);
      near(acf(x, 1), a, 5 * se, `${hft} ft comp ${k}: one-step coefficient`);
      // the correlation time is L/V: at that lag the autocorrelation is e⁻¹ (sampling spread ≈ ±0.06 over 30 minutes)
      near(acf(x, Math.round(l[k] / V / H)), Math.exp(-1), 0.12, `${hft} ft comp ${k}: correlation at L/V = ${(l[k] / V).toFixed(2)} s`);
    }
  }
});

test("turbulence scale and intensity: the low-altitude form, continuous at the top of the low model, blended above", () => {
  const w = createWind(P);
  const top = P.v("turb.low_top_ft"), base = P.v("turb.high_base_ft");
  const lo = w.turbParams(top * FT, 3), mid = w.turbParams(((top + base) / 2) * FT, 3), hi = w.turbParams(base * FT, 3);
  // at 1000 ft the low form is isotropic with L = h (c0 + c1·1000 = 1)
  near(lo.l[0], top * FT, 1e-6, "L_u at the low top"); near(lo.l[2], top * FT, 1e-9, "L_w at the low top");
  near(lo.s[0], lo.s[2], 1e-6, "σ_u = σ_w at the low top");
  for (let i = 0; i < 3; i++) {
    near(mid.s[i], (lo.s[i] + hi.s[i]) / 2, 1e-12, `σ blend ${i}`);
    near(mid.l[i], (lo.l[i] + hi.l[i]) / 2, 1e-9, `L blend ${i}`);
  }
  // L_w = h near the ground, never below turb.h_min_ft
  near(w.turbParams(100 * FT, 1).l[2], 100 * FT, 1e-9, "L_w = h");
  near(w.turbParams(0, 1).l[2], P.v("turb.h_min_ft") * FT, 1e-9, "L_w at the ground");
});

test("same seed = identical sequence; another seed differs", () => {
  const run = (seed) => {
    const w = createWind(P, { seed });
    w.set({ dir_deg: 300, kt: 14, gust_kt: 8, turb: 3 });
    const out = [];
    for (let i = 0; i < 6000; i++) { w.step(H, { agl_m: 30 + i * 0.01, tas_ms: 40 }); if (i % 50 === 0) out.push(w.at({ agl_m: 30 + i * 0.01 }).w_ned); }
    return { out, end: w.serialize() };
  };
  const a = run(5), b = run(5), c = run(6);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.out, c.out);
});

test("the seed domain: the integers 1..2³²−1 give different wind; 0, fractions and larger values fold as sim/rng.js does (review B4, ق89)", () => {
  const run = (seed) => {
    const w = createWind(P, { seed });
    w.set({ dir_deg: 210, kt: 12, gust_kt: 8, turb: 3 });
    for (let i = 0; i < 600; i++) w.step(H, { agl_m: 150, tas_ms: 45 });
    return { seed: w.seed, x: w.serialize().x, w: w.at({ agl_m: 150 }).w_ned };
  };
  // inside the domain every seed is its own sequence, and wind.seed reports it
  const inside = [1, 2, 3, 255, 65537, 2 ** 31, 2 ** 32 - 1].map(run);
  inside.forEach((r, i) => assert.equal(r.seed, [1, 2, 3, 255, 65537, 2 ** 31, 2 ** 32 - 1][i]));
  for (let i = 0; i < inside.length; i++) for (let j = i + 1; j < inside.length; j++) assert.notDeepEqual(inside[i].x, inside[j].x, `seeds ${inside[i].seed} and ${inside[j].seed}`);
  // outside it the seed folds onto the domain, and wind.seed shows the seed in use (what __sim.seed(n) reports back)
  for (const [given, used] of [[0, 1], [-0.5, 2 ** 32 - 1], [1.7, 1], [7.9, 7], [2 ** 32 + 5, 5], [2 ** 32, 1], [-1, 2 ** 32 - 1], [NaN, 1], [undefined, 1]]) {
    const r = run(given);
    assert.equal(r.seed, used, `seed ${given}`);
    assert.deepEqual(r, run(used), `seed ${given} runs as ${used}`);
  }
});

test("serialize mid-way + restore = the same continuation, bit for bit (gusts running, JSON round trip)", () => {
  const drive = (w, n, i0) => { const o = []; for (let i = 0; i < n; i++) { w.step(H, { agl_m: 80, tas_ms: 55 }); o.push(w.at({ agl_m: 80 }).w_ned); } return o; };
  const a = createWind(P, { seed: 99 });
  a.set({ dir_deg: 45, kt: 20, gust_kt: 10, turb: 2 });
  a.gust({ kt: 6, dur_s: 3, dir_deg: 90 });
  drive(a, 3000);
  const snap = JSON.parse(JSON.stringify(a.serialize()));
  assert.equal(snap.v, 1);
  assert.ok(snap.gusts.length > 0 || snap.next_gust_t !== null, "the gust timeline is in the state");
  const restA = drive(a, 3000);
  const b = createWind(P, { seed: 1 });      // another seed: restore carries the rng state
  b.restore(snap);
  const restB = drive(b, 3000);
  assert.deepEqual(restB, restA);
  assert.deepEqual(b.serialize(), a.serialize());
  assert.throws(() => b.restore({ ...snap, v: 2 }), /version/);
});

test("gusts: 1−cos shape, peak = gust_kt at the reference height, timing and direction inside the rows", () => {
  const w = createWind(P, { seed: 42 });
  const ref = P.v("wind.ref_h_m");
  // one scripted gust of 10 kt for 4 s from the north, in calm air
  w.gust({ kt: 10, dur_s: 4, dir_deg: 0 });
  const sp = [];
  for (let i = 0; i < 6 * 120; i++) { w.step(H, { agl_m: ref, tas_ms: 30 }); sp.push(w.at({ agl_m: ref }).w_ned); }
  const peak = sp[2 * 120 - 1];          // τ = 2 s, the middle
  near(peak[0], -10 * KT, 1e-9, "peak from the north"); near(peak[1], 0, 1e-9, "no east part");
  near(sp[120 - 1][0], -10 * KT * 0.5 * (1 - Math.cos(Math.PI / 2)), 1e-9, "τ = 1 s: half the peak");
  assert.deepEqual(sp[5 * 120], [0, 0, 0], "over after 4 s");
  // seeded gusts: count, size, duration and direction over 10 minutes
  const g = createWind(P, { seed: 8 });
  g.set({ dir_deg: 90, kt: 10, gust_kt: 7 });
  const [gapLo, gapHi] = P.v("gust.gap_s"), [dLo, dHi] = P.v("gust.rise_s"), spread = P.v("gust.dir_spread_deg");
  const seen = new Map();
  let maxEx = 0;
  for (let i = 0; i < 600 * 120; i++) {
    g.step(H, { agl_m: ref, tas_ms: 30 });
    for (const x of g.serialize().gusts) seen.set(x.t0, x);
    const v = g.at({ agl_m: ref }).w_ned;
    maxEx = Math.max(maxEx, Math.hypot(v[0], v[1]) - 10 * KT);
  }
  const list = [...seen.values()].sort((a, b) => a.t0 - b.t0);
  assert.ok(list.length >= 600 / gapHi - 1 && list.length <= 600 / gapLo + 1, `gust count ${list.length}`);
  for (let i = 0; i < list.length; i++) {
    const x = list[i];
    assert.equal(x.kt, 7);
    assert.ok(x.dur >= dLo && x.dur <= dHi, `duration ${x.dur}`);
    const off = Math.abs((((x.dir_deg - 90) % 360) + 540) % 360 - 180);
    assert.ok(off <= spread + 1e-9, `direction ${x.dir_deg}`);
    if (i > 0) { const gap = x.t0 - list[i - 1].t0; assert.ok(gap >= gapLo - 1e-9 && gap <= gapHi + 1e-9, `gap ${gap}`); }
  }
  assert.ok(maxEx > 6 * KT && maxEx <= 7 * KT + 1e-9, `the strongest gust adds up to 7 kt: ${maxEx / KT}`);
  // set without gusts: they stop at once
  g.set({ dir_deg: 90, kt: 10 });
  near(Math.hypot(...g.at({ agl_m: ref }).w_ned), 10 * KT, 1e-12, "no gust after set");
});

test("inputs are not changed and every result is a fresh object", () => {
  const w = createWind(P, { seed: 2 });
  w.set({ dir_deg: 10, kt: 5, turb: 1 });
  const sens = Object.freeze({ agl_m: 20, tas_ms: 30 });
  w.step(H, sens);
  const q = Object.freeze({ agl_m: 20, R_bn: I3 });
  const a = w.at(q), b = w.at(q);
  assert.notEqual(a, b); assert.notEqual(a.w_ned, b.w_ned); assert.deepEqual(a, b);
  const s = w.serialize(); s.x[0] = 1e9; s.set.kt = 99;
  assert.notEqual(w.serialize().x[0], 1e9); assert.equal(w.get().kt, 5);
  // the state stays plain JSON: no NaN or Infinity, even with odd inputs
  w.set({ dir_deg: "x", kt: -3, gust_kt: NaN, turb: 9 });
  w.step(H, { agl_m: NaN, tas_ms: Infinity });
  const j = JSON.stringify(w.serialize());
  assert.ok(!/null,|NaN|Infinity/.test(j.replace('"next_gust_t":null', "")), j);
  assert.deepEqual(w.get(), { dir_deg: 10, kt: 0, gust_kt: 0, turb: 3 });
});
