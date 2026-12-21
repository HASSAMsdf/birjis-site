// The flight screen's frame budget (Phase 5, W10; docs/flight-model-plan.md §4 «Performance»; docs/flight-contract.md
// «Phase 5, core (free flight)»): the time of each stage of a frame, their medians and 95th percentiles over the last
// frames, and the adaptive pixel ratio. Pure: no DOM, three.js, JSON import, clock or randomness (the page passes the
// times); tested in Node by tests/sim/perf.test.mjs.
//
// STAGES                       the frame's stages in the order of docs/flight-design.md «ترتيب التحديث في الإطار»
// createStageClock(now)        clock.start() → t; clock.lap(stage) → ms since the last lap (or the start); clock.at (the
//                              time of the last lap); clock.stages (a plain object stage → ms for this frame, the stages
//                              not reached are 0); clock.total()
// createFrameStats({ size })   stats.add({ stages, steps, interval, calls, triangles, dpr, rendered }) keeps the last `size`
//                              frames; stats.summary() → { n, p50, p95, max, simDisplays, sim2Displays, calls, triangles,
//                              steps, interval, dpr } (p50/p95/max per stage and for "frame", the whole JS of the frame);
//                              stats.reset()
// quantile(values, q)          the q-quantile (0..1) of a list of numbers, linear between the two nearest ranks
// hudLines(summary, extra)     the ?perf=1 HUD's lines (Latin, fixed width): p50/p95 ms of sim, displays, render and the
//                              frame's JS, the frame interval, draw calls, triangles, the pixel ratio and its cap
// createDprGovernor({ cap, floor, overMs, overS, upMs, upS, maxUpS })   the adaptive pixel ratio:
//   gov.update(intervalMs, dtS) → the pixel ratio to draw at (feed only the frames that were drawn); gov.dpr, gov.state(),
//   gov.reset(cap?). The frame time is the median frame interval of the last `winS` seconds (a hitch, a chunk build or a
//   garbage collection, is not a slow device). Down to `floor` once that median has stayed above `overMs` for `overS`
//   seconds; back to `cap` once it has stayed at or under `upMs` for `upS` seconds; each drop that comes within
//   `upS + overS` of a rise doubles `upS` (up to `maxUpS`): the hysteresis that keeps a device near the line from switching
//   every few seconds. With cap ≤ floor it never changes anything.
// createSlowWatch({ ratio, holdS, winS })   the «slower than real time» notice (Phase 6, decision ق161): watch.update(simS,
//   realS) with each frame's flight time (fixed steps × STEP) and its real time (the frame interval, not capped) → { slow,
//   ratio }: ratio = flight time / real time over the last `winS` seconds of real time (SLOW_WIN_S, like the pixel ratio's
//   median window); slow once that ratio has stayed under `ratio` for `holdS` seconds of real time without a break (one
//   hitch is not a slow device), false again as soon as it is at or over `ratio`; watch.reset() forgets everything (a
//   pause, a hidden page, a restart: those seconds are not a slow device).
//
// The numbers below are the plan's budget (§4) and UI method constants, not aircraft or game numbers.

export const STAGES = ["input", "sim", "news", "modes", "camera", "displays", "hits", "sound", "render", "html"];
export const PERF_FRAMES = 240;       // method: the frames kept for the medians and percentiles (4 s at 60 fps)
export const DPR_CAP = 1.5;           // plan §4: the pixel ratio is never above this in flight
export const DPR_FLOOR = 1;           // plan §4: and drops to this
export const DPR_OVER_MS = 22;        // plan §4: … when the frames take longer than this (a 45 fps frame) …
export const DPR_OVER_S = 2;          // plan §4: … for this long
export const DPR_UP_MS = 18;          // method: back up when the frames keep up with a 60 Hz screen (16.7 ms + a margin) …
export const DPR_UP_S = 4;            // method: … for this long (the first time) …
export const DPR_UP_MAX_S = 64;       // method: … and at most this long after drops that followed a rise
export const DPR_WIN_S = 0.5;        // method: the frame time is the median interval over this long
export const STEPS_60 = 2;            // a 60 fps frame's fixed steps (1/60 s at sim/loop.js STEP = 1/120 s)
export const SLOW_WIN_S = 0.5;        // method: the slow-motion notice reads the flight's pace over this much real time

const isNum = (x) => typeof x === "number" && Number.isFinite(x);

export function quantile(values, q) {
  const a = values.filter(isNum).sort((x, y) => x - y);
  if (!a.length) return 0;
  const r = Math.min(1, Math.max(0, q)) * (a.length - 1), i = Math.floor(r), f = r - i;
  return i + 1 < a.length ? a[i] + (a[i + 1] - a[i]) * f : a[i];
}

export function createStageClock(now) {
  if (typeof now !== "function") throw new Error("perf: createStageClock(now) needs a clock");
  let t0 = 0, t = 0, stages = {};
  return {
    start() { stages = {}; for (const s of STAGES) stages[s] = 0; t0 = t = now(); return t0; },
    lap(stage) { const n = now(), d = n - t; t = n; stages[stage] = (stages[stage] || 0) + d; return d; },
    get stages() { return stages; },
    get t0() { return t0; },
    get at() { return t; },
    total() { return t - t0; },
  };
}

export function createFrameStats({ size = PERF_FRAMES } = {}) {
  let F = [];
  function add(f) {
    const stages = {};
    for (const s of STAGES) stages[s] = isNum(f && f.stages && f.stages[s]) ? f.stages[s] : 0;
    const frame = STAGES.reduce((a, s) => a + stages[s], 0);
    const steps = isNum(f && f.steps) ? f.steps : 0;
    F.push({ stages, frame, steps, interval: isNum(f && f.interval) ? f.interval : null, calls: isNum(f && f.calls) ? f.calls : null,
      triangles: isNum(f && f.triangles) ? f.triangles : null, dpr: isNum(f && f.dpr) ? f.dpr : null, rendered: !!(f && f.rendered) });
    if (F.length > size) F.splice(0, F.length - size);
  }
  const pick = (k) => F.map((f) => f[k]).filter(isNum);
  function summary() {
    const p50 = {}, p95 = {}, max = {};
    for (const s of [...STAGES, "frame"]) {
      const v = s === "frame" ? pick("frame") : F.map((f) => f.stages[s]);
      p50[s] = quantile(v, 0.5); p95[s] = quantile(v, 0.95); max[s] = v.length ? Math.max(...v) : 0;
    }
    // the JS a frame spends on the flight model and the displays: as it ran, and as a 60 fps frame would run it (the sim
    // stage scaled to STEPS_60 fixed steps: a slow frame steps up to sim/loop.js MAX_STEPS times)
    const sd = F.map((f) => f.stages.sim + f.stages.displays);
    const sd2 = F.filter((f) => f.steps > 0).map((f) => (f.stages.sim * STEPS_60) / f.steps + f.stages.displays);
    const last = F.length ? F[F.length - 1] : null, drawn = F.filter((f) => f.rendered);
    return {
      n: F.length, p50, p95, max,
      simDisplays: { p50: quantile(sd, 0.5), p95: quantile(sd, 0.95), max: sd.length ? Math.max(...sd) : 0 },
      sim2Displays: { p50: quantile(sd2, 0.5), p95: quantile(sd2, 0.95), max: sd2.length ? Math.max(...sd2) : 0, n: sd2.length },
      steps: { p50: quantile(pick("steps"), 0.5), max: F.length ? Math.max(...pick("steps")) : 0 },
      interval: { p50: quantile(pick("interval"), 0.5), p95: quantile(pick("interval"), 0.95) },
      calls: { last: last ? last.calls : null, max: drawn.length ? Math.max(...drawn.map((f) => f.calls).filter(isNum)) : null },
      triangles: { last: last ? last.triangles : null, max: drawn.length ? Math.max(...drawn.map((f) => f.triangles).filter(isNum)) : null },
      dpr: last ? last.dpr : null, rendered: drawn.length,
    };
  }
  return { add, summary, reset() { F = []; }, get size() { return F.length; } };
}

export function createDprGovernor(o = {}) {
  const cfg = { cap: DPR_CAP, floor: DPR_FLOOR, overMs: DPR_OVER_MS, overS: DPR_OVER_S, upMs: DPR_UP_MS, upS: DPR_UP_S, maxUpS: DPR_UP_MAX_S, winS: DPR_WIN_S, ...o };
  for (const k of Object.keys(cfg)) if (!isNum(cfg[k]) || cfg[k] < 0) throw new Error(`perf: createDprGovernor ${k} must be a number ≥ 0`);
  let dpr, win, t, upS, lastRise, drops, rises, overT, goodT;
  function reset(cap) {
    if (isNum(cap) && cap > 0) cfg.cap = cap;
    dpr = Math.max(cfg.floor, cfg.cap); win = []; t = 0; upS = cfg.upS; lastRise = -Infinity; drops = 0; rises = 0; overT = 0; goodT = 0;
  }
  reset();
  function update(intervalMs, dtS) {
    if (cfg.cap <= cfg.floor || !isNum(intervalMs) || !(intervalMs > 0)) return dpr;
    const dt = isNum(dtS) && dtS > 0 ? dtS : intervalMs / 1000;
    t += dt;
    win.push({ t, ms: intervalMs });
    while (win.length > 1 && win[0].t <= t - cfg.winS) win.shift();
    const ms = quantile(win.map((x) => x.ms), 0.5);
    overT = ms > cfg.overMs ? overT + dt : 0;
    goodT = ms <= cfg.upMs ? goodT + dt : 0;
    if (dpr > cfg.floor && overT >= cfg.overS - 1e-9) {
      if (t - lastRise <= upS + cfg.overS) upS = Math.min(cfg.maxUpS, upS * 2);
      dpr = cfg.floor; drops++; win = []; overT = 0; goodT = 0;
    } else if (dpr < cfg.cap && goodT >= upS - 1e-9) {
      dpr = cfg.cap; rises++; lastRise = t; win = []; overT = 0; goodT = 0;
    }
    return dpr;
  }
  return {
    update, reset,
    get dpr() { return dpr; },
    state: () => ({ dpr, cap: cfg.cap, floor: cfg.floor, upS, drops, rises, t, overS: overT, goodS: goodT }),
  };
}

const f1 = (x) => (isNum(x) ? x.toFixed(1) : "-");
const pad = (t, n) => (t.length >= n ? t : " ".repeat(n - t.length) + t);
export function hudLines(sum, extra = {}) {
  const row = (name, s) => `${(name + "      ").slice(0, 7)}${pad(f1(sum.p50[s]), 6)}${pad(f1(sum.p95[s]), 6)}`;
  const k = (x) => (isNum(x) ? (x >= 1000 ? `${(x / 1000).toFixed(1)}k` : String(Math.round(x))) : "-");
  const iv = sum.interval || {};
  return [
    `ms        p50   p95`,
    row("sim", "sim"), row("disp", "displays"), row("render", "render"), row("frame", "frame"),
    `sim+disp ${pad(f1(sum.simDisplays.p95), 5)} (2 steps ${f1(sum.sim2Displays.p95)})`,
    `interval ${pad(f1(iv.p50), 5)} (${isNum(iv.p50) && iv.p50 > 0 ? Math.round(1000 / iv.p50) : "-"} fps)`,
    `steps ${k(sum.steps.p50)}  calls ${k(sum.calls.last)}  tris ${k(sum.triangles.last)}`,
    `dpr ${f1(extra.dpr)} (cap ${f1(extra.cap)})${extra.cam ? `  ${extra.cam}` : ""}`,
  ];
}

export function createSlowWatch({ ratio = 0.9, holdS = 2, winS = SLOW_WIN_S } = {}) {
  let win = [], sim = 0, real = 0, below = 0, slow = false;
  function reset() { win = []; sim = 0; real = 0; below = 0; slow = false; }
  function update(simS, realS) {
    if (!(isNum(realS) && realS > 0) || !isNum(simS) || simS < 0) return { slow, ratio: real > 0 ? sim / real : 1 };
    win.push([simS, realS]); sim += simS; real += realS;
    while (win.length > 1 && real - win[0][1] >= winS) { const [a, b] = win.shift(); sim -= a; real -= b; }
    const r = real > 0 ? sim / real : 1;
    below = r < ratio ? below + realS : 0;
    slow = below >= holdS - 1e-9;
    return { slow, ratio: r };
  }
  return { update, reset, get slow() { return slow; } };
}
