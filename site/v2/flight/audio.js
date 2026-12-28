// The sounds of the flight screen (Phase 5, W9; docs/flight-contract.md «Phase 5, lane 2»; decision ق137), all made in
// code: oscillators and noise from a seeded generator, no recorded sound file. Two halves:
//
//  (1) pure (Node-testable, tests/sim/audio.test.mjs): what each voice should do now
//   audioConsts(P) → K                       the audio.* rows and the few aircraft rows the voices read
//   engineF0(rpm, K) → Hz                    the firing frequency rpm/60 · cylinders/2 (= the blade passing rate
//                                            rpm/60 · blades for this four-cylinder, two-blade aircraft: rpm/30)
//   soundParams(out, env, events, prev, K) → params
//        out = sys.out; env = loop.env plus { horn: fdm.sens().horn }; events = loop.events() of this frame (fdm and
//        sys, drained once by the page and shared with the toasts); prev = the last params (state carried: the autopilot
//        tone); K = audioConsts(P) (once)
//   params = { t, engine: { gain, f0, harm, noiseGain, noiseLp }, starter: { gain, f }, wind: { gain, lp },
//              rumble: { gain, lp }, flap: { gain, f }, horn: { gain, f }, apDisc: { gain, f },
//              marker: { gain, f, code, key }, elt: { gain, sweep: [hi, lo, period_s] },
//              triggers: [{ voice: "chirp", gain, dur } | { voice: "ident", f, morse, gain, unit_s }],
//              state: { apDisc, apDiscLeft } }
//        the autopilot tone's duration counts down on env.t from the frame its event arrives (apDiscLeft, s): the event's
//        own t is the systems' clock, which starts again at 0 with each new systems object (hook.airStart(), trim())
//        while env.t runs on; a clock taken back (a restore) counts as no time
//   morsePattern(morse, unit_s) → [[on_s, off_s], ...]    morse = sim/radios.js morseOf() (".- -.." : letters by spaces)
//   markerPattern(code, key) → [[on_s, off_s], ...]       one repeat of a marker's keying (AIM TBL 1-1-9's codes)
//   markerKey(code, perMin, split) → [dot, dash, gap] s   the lengths that key `code` at the Instrument Flying Handbook's
//                                                          rate (audio.marker_rate) with the game's split (audio.marker_key_split)
//
//  (2) the page's WebAudio graph
//   const audio = createAudio({ P, volume, muted, ctx?, only? })   ctx: an AudioContext or OfflineAudioContext (made on
//        unlock() when absent); only: voice names to build (the offline check builds "engine" alone)
//   audio.unlock()            call from the first user gesture (attachUnlock(target) listens for one); resumes the context
//   audio.update(params)      sets every voice's targets (smoothed) and plays the triggers; schedules the keyed tones ahead
//                             (false and nothing built before unlock(): the context is made inside the first gesture)
//   audio.setVolume(0..1), audio.mute(bool)   the page keeps both in its settings (lane 1's settings.js); audio.js only
//                             takes the values
//   audio.setPaused(bool)     the sim paused: the voices fall silent (the context keeps running)
//   audio.state() → { ctxState, unlocked, volume, muted, paused, voices }
//   audio.dispose()
//   The context suspends while the page is hidden (visibilitychange) and resumes when it shows again.

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d = 0) => (isNum(v) ? v : d);
const KT = 1852 / 3600;
// UI / method constants: below this the engine is still; the voices' smoothing (s) toward their targets; how far ahead
// the keyed tones are scheduled; the order of audio.mix
const ENGINE_MIN_RPM = 20;
const SMOOTH_S = 0.06;
const AHEAD_S = 0.35;
const NOT_FIRING_K = 1 / 3;   // a turning engine that does not fire (cranking, windmilling, running down): its share of the sound
const CHIRP_MIN = 0.02;       // a touchdown softer than this share of limit.sink_fps makes no chirp
const WIND_LP_MIN_HZ = 150, WIND_LP_MAX_K = 1.5;   // the wind's filter: its floor, and how far past audio.wind's own it opens
const RUMBLE_LP_HZ = [80, 6];  // the rumble's filter: Hz standing, plus Hz per knot (up to twice audio.rumble's speed)
const ENGINE_LP_MIN_HZ = 60;   // the engine noise filter's floor
const DEFAULT_VOLUME = 0.8;   // the master volume when the page gives none (its settings normally do)
const SILENT = 1e-4;   // a gain under this (−80 dB) is silence: the aircraft settling on its wheels moves at micrometres a second
const aud = (g) => (g < SILENT ? 0 : g);
export const MIX = ["engine", "starter", "wind", "rumble", "chirp", "flap", "horn", "avionics"];
export const VOICES = ["engine", "starter", "wind", "rumble", "flap", "horn", "apDisc", "marker", "ident", "elt", "chirp"];

export function audioConsts(P) {
  const mix = P.v("audio.mix"), M = {};
  MIX.forEach((k, i) => { M[k] = mix[i]; });
  return {
    cyl: P.v("av.eis_cylinders"), blades: P.v("prop.blades"), ratedHp: P.v("engine.power"), starterFree: P.v("eng.starter_free_rpm"),
    harm: P.v("audio.engine_harm"), engGain: P.v("audio.engine_gain"), engNoise: P.v("audio.engine_noise"), lpX: P.v("audio.engine_lp_x"),
    starterHz: P.v("audio.starter_hz"), wind: P.v("audio.wind"), rumble: P.v("audio.rumble"), chirpS: P.v("audio.chirp_s"), sinkRef: P.v("limit.sink_fps"),
    flapHz: P.v("audio.flap_hz"), hornHz: P.v("audio.horn_hz"), apDiscHz: P.v("audio.ap_disc_hz"), discS: P.v("afcs.disc_tone_s"),
    markerHz: P.v("audio.marker_hz"), markerCodes: P.v("audio.marker_codes"),
    markerKeys: P.v("audio.marker_codes").map((c, i) => markerKey(c, P.v("audio.marker_rate")[i], P.v("audio.marker_key_split"))),
    identHz: P.v("audio.ident_hz"), morseWpm: P.v("audio.morse_wpm"), eltSweep: P.v("audio.elt_sweep"), mix: M,
  };
}

export const engineF0 = (rpm, K) => (Math.max(0, num(rpm)) / 60) * (K.cyl / 2);

// one repeat of a marker's keying: AIM TBL 1-1-9 writes the codes with dots (•, .) and dashes (−, -); key = [dot, dash, gap]
export function markerPattern(code, key) {
  const [dot, dash, gap] = key, out = [];
  for (const ch of String(code || "")) {
    if (ch === "." || ch === "•") out.push([dot, gap]);
    else if (ch === "-" || ch === "−" || ch === "–") out.push([dash, gap]);
  }
  return out;
}
// The keying of a marker at its rate (FAA-H-8083-15B p. 9-40, audio.marker_rate): OM dashes 2 a second, MM dot-dash
// pairs 95 a minute, IM dots 6 a second. What the handbook counts is the code's shortest repeating group ("-", ".-", ".");
// one group, each sign followed by its gap, lasts 60/perMin s, shared out as split = [dot, dash, gap] (a game value).
export function markerKey(code, perMin, split) {
  const signs = [...String(code || "")].filter((ch) => ".•-−–".includes(ch)).map((ch) => (ch === "." || ch === "•" ? "." : "-"));
  let n = signs.length;
  for (let p = 1; p <= signs.length; p++) if (signs.length % p === 0 && signs.every((c, i) => c === signs[i % p])) { n = p; break; }
  const [d, D, g] = split, units = signs.slice(0, n).reduce((s, c) => s + (c === "." ? d : D) + g, 0);
  if (!(units > 0) || !(perMin > 0)) return [0, 0, 0];
  const u = 60 / perMin / units;
  return [d * u, D * u, g * u];
}
// Morse at unit_s per unit (PARIS: dot 1, dash 3, between signs 1, between letters 3, between words 7)
export function morsePattern(morse, unit_s) {
  const out = [], s = String(morse || "").trim();
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch !== "." && ch !== "-") continue;
    // what lies between this sign and the next: nothing (1 unit), a space (3, the next letter), "/" or two spaces (7, a word)
    let j = i + 1;
    while (j < s.length && s[j] !== "." && s[j] !== "-") j++;
    const between = s.slice(i + 1, j);
    const gap = j >= s.length ? 0 : between === "" ? 1 : /\/| {2}/.test(between) ? 7 : 3;
    out.push([(ch === "." ? 1 : 3) * unit_s, gap * unit_s]);
  }
  return out;
}

const MARKERS = { O: 0, M: 1, I: 2 };

export function soundParams(out = {}, env = {}, events = [], prev = null, K) {
  if (!K) throw new Error("audio: soundParams needs K = audioConsts(P)");
  const t = num(env.t, prev ? prev.t : 0);
  const eng = out.eng || {}, pw = out.pwr || {}, av = (out.av && out.av.audio) || {}, M = K.mix;
  const rpm = Math.max(0, num(eng.rpm));
  // engine: the tone at the firing frequency with its harmonics, louder and rougher with power; a turning engine that
  // does not fire (cranking, windmilling, running down) only a third as loud
  const pf = clamp(num(eng.power_hp) / K.ratedHp, 0, 1), turning = rpm > ENGINE_MIN_RPM;
  const firing = !!eng.running;
  const f0 = engineF0(rpm, K);
  const eGain = turning ? M.engine * (K.engGain[0] + (K.engGain[1] - K.engGain[0]) * pf) * (firing ? 1 : NOT_FIRING_K) : 0;
  const nGain = turning ? M.engine * (K.engNoise[0] + (K.engNoise[1] - K.engNoise[0]) * pf) * (firing ? 1 : NOT_FIRING_K) : 0;
  const engine = { gain: eGain, f0, harm: K.harm, noiseGain: nGain, noiseLp: Math.max(ENGINE_LP_MIN_HZ, f0 * K.lpX) };
  // starter: whines while it turns, rising with the engine's speed toward its free-running speed
  const starterOn = !!(pw.starter || eng.cranking);
  const starter = { gain: starterOn ? M.starter : 0, f: K.starterHz[0] + (K.starterHz[1] - K.starterHz[0]) * clamp(rpm / K.starterFree, 0, 1) };
  // wind: grows with TAS² up to its ceiling; brighter with speed
  const tas = Math.max(0, num(env.tas_ms, num(env.tas_kt) * KT)), [wRef, wMax, wLp] = K.wind;
  // the still aircraft of the cockpit's «explore» view (env.held, sim/loop.js hold): the engine and the cockpit's own sounds go
  // on, but no air moves and no wheel turns: no wind, no rumble, no stall horn and no marker heard
  const still = !!env.held;
  const wind = { gain: still ? 0 : aud(M.wind * wMax * Math.min(1, (tas / wRef) ** 2)), lp: Math.max(WIND_LP_MIN_HZ, wLp * Math.min(WIND_LP_MAX_K, tas / wRef)) };
  // rumble: the wheels on the ground, with the ground speed
  const gs = Math.max(0, num(env.gs_kt)), [rRef, rMax] = K.rumble, onGround = !!env.onGround && !env.crashed;
  const rumble = { gain: onGround && !still ? aud(M.rumble * rMax * Math.min(1, gs / rRef)) : 0, lp: RUMBLE_LP_HZ[0] + RUMBLE_LP_HZ[1] * Math.min(gs, 2 * rRef) };
  // flap motor while the flaps move
  const flapOn = !!(out.flapsMoving || pw.flapsMotor);
  const flap = { gain: flapOn ? M.flap : 0, f: K.flapHz };
  // the stall horn (pneumatic: no power needed)
  const horn = { gain: env.horn && !still ? M.horn : 0, f: K.hornHz };
  // avionics: the marker tone (the audio panel's MKR selection and mute are in markerTone already)
  const mk = av.powered === false || still ? null : av.markerTone;
  const mi = mk != null && mk in MARKERS ? MARKERS[mk] : -1;
  const marker = { gain: mi >= 0 ? M.avionics : 0, f: mi >= 0 ? K.markerHz[mi] : 0, code: mi >= 0 ? K.markerCodes[mi] : null, key: mi >= 0 ? K.markerKeys[mi] : null };
  // the ELT heard on a COM tuned to it: a downward sweep, at that COM's volume
  const eltA = av.elt || {};
  const elt = { gain: eltA.heard ? M.avionics * clamp(num(eltA.vol, 1), 0, 1) : 0, sweep: K.eltSweep };
  // the autopilot disconnect tone: on from its event until its off event (or afcs.disc_tone_s, the normal disconnect),
  // counted on this clock (env.t): the time since the last frame, none when the clock went back
  let apOn = prev ? !!prev.state.apDisc : false, apLeft = prev ? prev.state.apDiscLeft : null;
  if (apLeft != null) apLeft -= prev && isNum(prev.t) ? Math.max(0, t - prev.t) : 0;
  const triggers = [];
  let sink = -1;
  for (const e of events || []) {
    if (!e) continue;
    if (e.kind === "sound" && e.sound === "ap_disconnect") {
      if (e.on) { apOn = true; apLeft = isNum(e.dur_s) ? e.dur_s : null; } else { apOn = false; apLeft = null; }
    } else if (e.kind === "sound" && e.sound === "ident" && e.morse) {
      const dme = String(e.radio || "").toUpperCase() === "DME";
      triggers.push({ voice: "ident", f: K.identHz[dme ? 1 : 0], morse: e.morse, gain: M.avionics * clamp(num(e.vol, 1), 0, 1), unit_s: 1.2 / K.morseWpm, radio: e.radio || null });
    } else if (e.kind === "touchdown") sink = Math.max(sink, num(e.sink_fps));
  }
  // the tyres' chirp: one per frame (the wheels that touch in the same frame make one sound), louder and longer with the
  // sink rate, full at the landing-gear limit (limit.sink_fps)
  const k = clamp(sink / K.sinkRef, 0, 1);
  if (k > CHIRP_MIN) triggers.push({ voice: "chirp", gain: M.chirp * k, dur: K.chirpS * (0.6 + 0.4 * k), sink_fps: sink });
  if (apOn && apLeft != null && apLeft < 0) { apOn = false; apLeft = null; }
  const apDisc = { gain: apOn ? M.avionics : 0, f: K.apDiscHz };
  return { t, engine, starter, wind, rumble, flap, horn, apDisc, marker, elt, triggers, state: { apDisc: apOn, apDiscLeft: apLeft } };
}

// ------------------------------------------------------------------------------------------------ the WebAudio graph
// white noise from a linear congruential generator (Numerical Recipes' constants): the same buffer every time
function noiseBuffer(ctx, seconds = 2, seed = 12345) {
  const n = Math.max(1, Math.round(ctx.sampleRate * seconds)), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  let s = seed >>> 0;
  for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = (s / 4294967296) * 2 - 1; }
  return buf;
}

export function createAudio(opts = {}) {
  const P = opts.P;
  if (!P || typeof P.v !== "function") throw new Error("audio: createAudio({ P }) needs sim/params.js");
  const K = audioConsts(P);
  const only = Array.isArray(opts.only) ? new Set(opts.only) : null, want = (v) => !only || only.has(v);
  let ctx = opts.ctx || null, ownCtx = !opts.ctx, unlocked = !!opts.ctx, paused = false;
  let volume = clamp(num(opts.volume, DEFAULT_VOLUME), 0, 1), muted = !!opts.muted;
  let G = null;   // the graph, built with the context
  const listeners = [];
  const on = (tgt, ev, fn, o) => { tgt.addEventListener(ev, fn, o); listeners.push([tgt, ev, fn, o]); };

  function masterGain() { return paused || muted ? 0 : volume; }
  function build() {
    if (G) return G;
    if (!ctx) {
      const AC = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;
      if (!AC) return null;
      ctx = new AC({ latencyHint: "interactive" });
      ownCtx = true;
    }
    const now = ctx.currentTime, noise = noiseBuffer(ctx);
    const master = ctx.createGain(); master.gain.value = masterGain(); master.connect(ctx.destination);
    const gain = (to = master) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(to); return g; };
    const osc = (type, f, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(now); return o; };
    const noiseSrc = (to) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(now); return s; };
    const filt = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
    // the filters' types and Q, the oscillators' wave shapes and starting frequencies below are each voice's timbre:
    // method constants chosen by ear, not aircraft numbers (the frequencies the voices follow come from soundParams)
    const v = {}, sources = [];
    if (want("engine")) {
      const g = gain(), o = ctx.createOscillator();
      const h = K.harm, re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1);
      h.forEach((a, i) => { im[i + 1] = a; });
      o.setPeriodicWave(ctx.createPeriodicWave(re, im, { disableNormalization: false })); o.frequency.value = 30; o.connect(g); o.start(now);
      const ng = gain(), lp = filt("lowpass", 200, 0.7, ng); sources.push(o, noiseSrc(lp));
      v.engine = { g, o, ng, lp };
    }
    if (want("starter")) { const g = gain(), bp = filt("bandpass", 400, 4, g), o = osc("sawtooth", K.starterHz[0], bp); sources.push(o); v.starter = { g, o, bp }; }
    if (want("wind")) { const g = gain(), lp = filt("lowpass", 800, 0.5, g), hp = filt("highpass", 120, 0.5, lp); sources.push(noiseSrc(hp)); v.wind = { g, lp }; }
    if (want("rumble")) { const g = gain(), lp = filt("lowpass", 120, 1.2, g); sources.push(noiseSrc(lp)); v.rumble = { g, lp }; }
    if (want("flap")) { const g = gain(), lp = filt("lowpass", 1200, 1, g), o = osc("square", K.flapHz, lp); sources.push(o); v.flap = { g, o }; }
    if (want("horn")) { const g = gain(), bp = filt("bandpass", K.hornHz, 6, g), o = osc("sawtooth", K.hornHz, bp); sources.push(o); v.horn = { g, o, bp }; }
    if (want("apDisc")) { const g = gain(), o = osc("sine", K.apDiscHz, g); sources.push(o); v.apDisc = { g, o }; }
    // keyed tones: a gain switched by scheduled events
    if (want("marker")) { const g = gain(), o = osc("sine", K.markerHz[0], g); sources.push(o); v.marker = { g, o, until: 0, code: null }; }
    if (want("ident")) { const g = gain(), o = osc("sine", K.identHz[0], g); sources.push(o); v.ident = { g, o, busyUntil: 0 }; }
    if (want("elt")) { const g = gain(), o = osc("sine", K.eltSweep[0], g); sources.push(o); v.elt = { g, o, until: 0 }; }
    if (want("chirp")) { const g = gain(), bp = filt("bandpass", 1800, 3, g); sources.push(noiseSrc(bp)); v.chirp = { g, bp }; }
    G = { master, v, sources };
    return G;
  }
  if (opts.ctx) build();

  const set = (param, value, now) => { param.setTargetAtTime(value, now, SMOOTH_S); };
  function keyAhead(vc, pattern, now, gain, until) {
    // lay the on/off pattern after `until` (the end of what is already scheduled) up to now + AHEAD_S
    const total = pattern.reduce((s, p) => s + p[0] + p[1], 0);
    if (!(total > 0)) return until;
    let t = Math.max(until, now);
    while (t < now + AHEAD_S) {
      for (const [a, b] of pattern) { vc.g.gain.setValueAtTime(gain, t); vc.g.gain.setValueAtTime(0, t + a); t += a + b; }
    }
    return t;
  }

  function update(p) {
    // no context before the first gesture: a browser keeps one made earlier suspended (and warns about it)
    if (!ctx && !unlocked) return false;
    const g = build();
    if (!g || !p) return false;
    const now = ctx.currentTime, V = g.v;
    if (V.engine) {
      set(V.engine.o.frequency, Math.max(1, p.engine.f0), now); set(V.engine.g.gain, p.engine.gain, now);
      set(V.engine.ng.gain, p.engine.noiseGain, now); set(V.engine.lp.frequency, p.engine.noiseLp, now);
    }
    if (V.starter) { set(V.starter.g.gain, p.starter.gain, now); set(V.starter.o.frequency, p.starter.f, now); set(V.starter.bp.frequency, p.starter.f * 2, now); }
    if (V.wind) { set(V.wind.g.gain, p.wind.gain, now); set(V.wind.lp.frequency, p.wind.lp, now); }
    if (V.rumble) { set(V.rumble.g.gain, p.rumble.gain, now); set(V.rumble.lp.frequency, p.rumble.lp, now); }
    if (V.flap) set(V.flap.g.gain, p.flap.gain, now);
    if (V.horn) set(V.horn.g.gain, p.horn.gain, now);
    if (V.apDisc) set(V.apDisc.g.gain, p.apDisc.gain, now);
    if (V.marker) {
      const m = V.marker;
      if (p.marker.gain > 0 && p.marker.code) {
        if (m.code !== p.marker.code) { m.g.gain.cancelScheduledValues(now); m.g.gain.setValueAtTime(0, now); m.until = now; m.code = p.marker.code; m.o.frequency.setValueAtTime(p.marker.f, now); }
        m.until = keyAhead(m, markerPattern(p.marker.code, p.marker.key), now, p.marker.gain, m.until);
      } else if (m.code) { m.g.gain.cancelScheduledValues(now); m.g.gain.setValueAtTime(0, now); m.code = null; m.until = 0; }
    }
    if (V.elt) {
      const e = V.elt, [hi, lo, per] = p.elt.sweep;
      if (p.elt.gain > 0) {
        if (!e.on) { e.on = true; e.until = now; set(e.g.gain, p.elt.gain, now); }
        else set(e.g.gain, p.elt.gain, now);
        // downward sweeps from hi to lo, one after another (AIM 6-2-4: a downward swept tone)
        let t = Math.max(e.until, now);
        while (t < now + AHEAD_S) { e.o.frequency.setValueAtTime(hi, t); e.o.frequency.linearRampToValueAtTime(lo, t + per); t += per; }
        e.until = t;
      } else if (e.on) { e.on = false; set(e.g.gain, 0, now); e.o.frequency.cancelScheduledValues(now); e.until = 0; }
    }
    for (const tr of p.triggers || []) {
      if (tr.voice === "ident" && V.ident) {
        const id = V.ident, t0 = Math.max(now, id.busyUntil);
        id.o.frequency.setValueAtTime(tr.f, t0);
        let t = t0;
        for (const [a, b] of morsePattern(tr.morse, tr.unit_s)) { id.g.gain.setValueAtTime(tr.gain, t); id.g.gain.setValueAtTime(0, t + a); t += a + b; }
        id.busyUntil = t + 3 * tr.unit_s;
      } else if (tr.voice === "chirp" && V.chirp) {
        const c = V.chirp.g.gain;
        c.cancelScheduledValues(now); c.setValueAtTime(0, now); c.linearRampToValueAtTime(tr.gain, now + 0.01); c.exponentialRampToValueAtTime(0.0001, now + tr.dur); c.setValueAtTime(0, now + tr.dur + 0.01);
      }
    }
    return true;
  }

  function applyMaster() { if (G) G.master.gain.setTargetAtTime(masterGain(), ctx.currentTime, 0.03); }
  function unlock() {
    const g = build();
    if (!g) return Promise.resolve(false);
    unlocked = true;
    if (ctx.state === "suspended" && typeof ctx.resume === "function" && !(typeof document !== "undefined" && document.hidden)) return ctx.resume().then(() => true, () => false);
    return Promise.resolve(true);
  }
  function attachUnlock(target = typeof document !== "undefined" ? document : null) {
    if (!target) return;
    const go = () => { unlock(); for (const ev of ["pointerdown", "keydown", "touchend"]) target.removeEventListener(ev, go, true); };
    for (const ev of ["pointerdown", "keydown", "touchend"]) on(target, ev, go, true);
  }
  if (typeof document !== "undefined" && !opts.ctx) {
    on(document, "visibilitychange", () => {
      if (!ctx || !ownCtx) return;
      if (document.hidden) { if (ctx.state === "running") ctx.suspend(); }
      else if (unlocked && ctx.state === "suspended") ctx.resume();
    });
  }

  return {
    update, unlock, attachUnlock,
    setVolume(v) { volume = clamp(num(v, volume), 0, 1); applyMaster(); },
    mute(m = true) { muted = !!m; applyMaster(); },
    setPaused(b) { paused = !!b; applyMaster(); },
    get context() { return ctx; },
    get consts() { return K; },
    state() { return { ctxState: ctx ? ctx.state : "none", unlocked, volume, muted, paused, voices: G ? Object.keys(G.v) : [] }; },
    dispose() {
      for (const [tgt, ev, fn, o] of listeners.splice(0)) tgt.removeEventListener(ev, fn, o);
      if (G) { for (const s of G.sources) { try { s.stop(); } catch { /* already stopped */ } s.disconnect(); } G.master.disconnect(); G = null; }
      if (ctx && ownCtx && typeof ctx.close === "function") ctx.close();
      ctx = null;
    },
  };
}
