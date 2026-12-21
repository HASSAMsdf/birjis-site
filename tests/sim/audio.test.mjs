// node --test tests/sim/ : site/v2/flight/audio.js (Phase 5, W9, decision ق137): what each voice of the flight screen should
// do, from the systems' outputs, the loop's air data and the frame's events. The engine's tone at its firing frequency
// (rpm/30 for four cylinders, the blade rate of the two-blade propeller), louder with power; the starter's whine; the
// wind with TAS²; the wheels' rumble on the ground only; the tyres' chirp from the fdm's touchdown, scaled by the sink rate
// up to limit.sink_fps; the flap motor; the stall horn; the avionics (the marker tones and codes of AIM TBL 1-1-9 keyed at
// the Instrument Flying Handbook's rates, the Morse idents at the AIM 1-1-7 tones, the autopilot disconnect tone and its
// duration on the page's clock, the ELT sweep); a cold flight
// through sim/loop.js heard from start to shutdown; the real systems' ident and disconnect events; purity; the audio rows.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { soundParams, audioConsts, engineF0, morsePattern, markerPattern, markerKey, MIX, VOICES } from "../../site/v2/flight/audio.js";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { createLoop } from "../../sim/loop.js";
import { createSimHook } from "../../sim/hook.js";
import { createFdm } from "../../sim/fdm.js";
import { createAirdata } from "../../sim/airdata.js";
import { createAutopilot } from "../../sim/autopilot.js";
import { createGround } from "../../sim/ground.js";
import { createNav } from "../../sim/nav.js";
import { morseOf } from "../../sim/radios.js";
import { createColdFlight, flightData } from "./lib/cold_flight.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const VALUES = J("data/c172s-training-values.json");
const P = makeParams(VALUES);
const K = audioConsts(P);
const KT = 1852 / 3600;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const deepFreeze = (o) => { if (o && typeof o === "object") { Object.freeze(o); for (const v of Object.values(o)) deepFreeze(v); } return o; };
// a running engine at a given rpm and power, nothing else on
const outOf = (o = {}) => ({ eng: { running: true, cranking: false, rpm: 2300, power_hp: 130, ...(o.eng || {}) }, pwr: { starter: false, flapsMotor: false, ...(o.pwr || {}) }, flapsMoving: !!o.flapsMoving, av: { audio: { powered: true, markerTone: null, elt: { heard: false, com: null, vol: 0 }, ...(o.audio || {}) } } });
const envOf = (o = {}) => ({ t: 10, tas_ms: 50, gs_kt: 97, onGround: false, crashed: false, horn: false, ...o });

test("the engine's tone sits at the firing frequency: rpm/60 × cylinders/2 = rpm/30, the blade rate of the two-blade prop", () => {
  assert.equal(K.cyl, 4); assert.equal(K.blades, 2);
  for (const rpm of [0, 600, 800, 1500, 2400, 2700]) {
    near(engineF0(rpm, K), rpm / 30, 1e-12, `f0 at ${rpm} rpm`);
    near(engineF0(rpm, K), (rpm / 60) * K.blades, 1e-12, `blade passing at ${rpm} rpm`);
    near(soundParams(outOf({ eng: { rpm } }), envOf(), [], null, K).engine.f0, rpm / 30, 1e-12, `params f0 at ${rpm}`);
  }
  assert.equal(engineF0(-5, K), 0);
  // louder and rougher with power, a third as loud turning without firing, silent stopped
  const at = (eng) => soundParams(outOf({ eng }), envOf(), [], null, K).engine;
  const idle = at({ rpm: 700, power_hp: 0 }), full = at({ rpm: 2700, power_hp: K.ratedHp }), over = at({ rpm: 2700, power_hp: 2 * K.ratedHp });
  near(idle.gain, K.mix.engine * K.engGain[0], 1e-12, "no power");
  near(full.gain, K.mix.engine * K.engGain[1], 1e-12, "rated power");
  assert.deepEqual(over, { ...full, f0: over.f0, noiseLp: over.noiseLp }, "power held at its rating");
  assert.ok(full.noiseGain > idle.noiseGain && full.noiseLp > idle.noiseLp, "the roughness grows with power and rpm");
  near(full.noiseLp, (2700 / 30) * K.lpX, 1e-9, "the noise filter follows the firing frequency");
  near(at({ running: false, rpm: 1200, power_hp: 0 }).gain, idle.gain / 3, 1e-12, "windmilling");
  assert.equal(at({ running: false, rpm: 0, power_hp: 0 }).gain, 0, "stopped");
  assert.equal(at({ running: false, rpm: 0, power_hp: 0 }).noiseGain, 0, "stopped: no noise");
  assert.deepEqual(full.harm, P.v("audio.engine_harm"));
});

test("the starter whines while it turns, rising to its free-running speed; the flap motor while the flaps move; the stall horn", () => {
  const p0 = soundParams(outOf({ eng: { running: false, cranking: true, rpm: 0, power_hp: 0 }, pwr: { starter: true } }), envOf({ onGround: true, gs_kt: 0, tas_ms: 0 }), [], null, K);
  near(p0.starter.gain, K.mix.starter, 1e-12, "on"); near(p0.starter.f, K.starterHz[0], 1e-12, "standing engine");
  const p1 = soundParams(outOf({ eng: { running: false, cranking: true, rpm: K.starterFree * 2, power_hp: 0 }, pwr: { starter: true } }), envOf(), [], null, K);
  near(p1.starter.f, K.starterHz[1], 1e-12, "free-running (and no higher)");
  assert.equal(soundParams(outOf(), envOf(), [], null, K).starter.gain, 0, "off");
  assert.equal(soundParams(outOf({ flapsMoving: true }), envOf(), [], null, K).flap.gain, K.mix.flap);
  assert.equal(soundParams(outOf({ pwr: { flapsMotor: true } }), envOf(), [], null, K).flap.gain, K.mix.flap);
  assert.equal(soundParams(outOf(), envOf(), [], null, K).flap.gain, 0);
  const h = soundParams(outOf(), envOf({ horn: true }), [], null, K).horn;
  assert.deepEqual(h, { gain: K.mix.horn, f: P.v("audio.horn_hz") });
  // pneumatic: it sounds with the avionics and the engine off
  assert.equal(soundParams(outOf({ eng: { running: false, rpm: 0, power_hp: 0 }, audio: { powered: false } }), envOf({ horn: true }), [], null, K).horn.gain, K.mix.horn);
  assert.equal(soundParams(outOf(), envOf(), [], null, K).horn.gain, 0);
});

test("the wind grows with TAS² up to its ceiling; the wheels rumble with the ground speed, on the ground only", () => {
  const [wRef, wMax] = K.wind;
  const w = (tas) => soundParams(outOf(), envOf({ tas_ms: tas }), [], null, K).wind.gain;
  assert.equal(w(0), 0);
  near(w(wRef / 2) / w(wRef / 4), 4, 1e-9, "twice the speed, four times the gain");
  near(w(wRef), K.mix.wind * wMax, 1e-12, "the ceiling at its speed");
  near(w(2 * wRef), K.mix.wind * wMax, 1e-12, "and no higher");
  // tas_kt when tas_ms is missing
  near(soundParams(outOf(), envOf({ tas_ms: undefined, tas_kt: 60 }), [], null, K).wind.gain, w(60 * KT), 1e-12, "tas_kt");
  const [rRef, rMax] = K.rumble;
  const r = (gs, onGround, crashed = false) => soundParams(outOf(), envOf({ gs_kt: gs, onGround, crashed }), [], null, K).rumble.gain;
  assert.equal(r(0, true), 0, "standing still");
  near(r(rRef / 2, true), K.mix.rumble * rMax / 2, 1e-12, "half way");
  near(r(3 * rRef, true), K.mix.rumble * rMax, 1e-12, "the ceiling");
  assert.equal(r(60, false), 0, "in the air");
  assert.equal(r(60, true, true), 0, "after a crash");
});

test("the tyres' chirp: one per frame from the fdm's touchdown, scaled by the sink rate up to limit.sink_fps", () => {
  const td = (sink, wheel = "main_l") => ({ t: 10, kind: "touchdown", src: "fdm", wheel, sink_fps: sink });
  const chirps = (evs) => soundParams(outOf(), envOf({ onGround: true }), evs, null, K).triggers.filter((x) => x.voice === "chirp");
  const lim = P.v("limit.sink_fps");
  assert.equal(K.sinkRef, lim);
  const soft = chirps([td(lim / 4)]), hard = chirps([td(lim)]), harder = chirps([td(3 * lim)]);
  assert.equal(soft.length, 1);
  near(soft[0].gain, K.mix.chirp / 4, 1e-12, "a quarter of the limit");
  near(hard[0].gain, K.mix.chirp, 1e-12, "at the limit");
  near(harder[0].gain, K.mix.chirp, 1e-12, "held at the limit");
  near(hard[0].dur, K.chirpS, 1e-12, "longest at the limit");
  assert.ok(soft[0].dur < hard[0].dur);
  assert.equal(chirps([td(0)]).length, 0, "a wheel set down without sink: no chirp");
  assert.equal(chirps([td(1, "nose"), td(lim / 2), { t: 10, kind: "liftoff", src: "fdm" }]).length, 1, "wheels touching in one frame: one chirp");
  near(chirps([td(1, "nose"), td(lim / 2)])[0].gain, K.mix.chirp / 2, 1e-12, "the hardest wheel");
  assert.equal(chirps([]).length, 0);
});

test("the marker beacons: AIM TBL 1-1-9's codes, keyed while the audio panel lets the tone through", () => {
  const mk = (tone, powered = true) => soundParams(outOf({ audio: { markerTone: tone, powered } }), envOf(), [], null, K).marker;
  for (const [i, c] of ["O", "M", "I"].entries()) {
    const m = mk(c);
    assert.equal(m.gain, K.mix.avionics, c); assert.equal(m.f, P.v("audio.marker_hz")[i], c); assert.equal(m.code, P.v("audio.marker_codes")[i], c);
  }
  assert.equal(mk(null).gain, 0, "no marker (or MKR off or muted: radios.js holds the tone back)");
  assert.equal(mk("O", false).gain, 0, "the audio panel unpowered");
  assert.equal(mk("X").gain, 0, "an unknown letter");
  // OM dashes, MM dot dash, IM dots (AIM TBL 1-1-9), with any [dot, dash, gap] lengths
  const [dot, dash, gap] = [1, 3, 1.5];
  assert.deepEqual(markerPattern(P.v("audio.marker_codes")[0], [dot, dash, gap]), [[dash, gap], [dash, gap], [dash, gap]]);
  assert.deepEqual(markerPattern(P.v("audio.marker_codes")[1], [dot, dash, gap]), [[dot, gap], [dash, gap], [dot, gap], [dash, gap]]);
  assert.deepEqual(markerPattern(P.v("audio.marker_codes")[2], [dot, dash, gap]), [[dot, gap], [dot, gap], [dot, gap], [dot, gap]]);
  assert.deepEqual(markerPattern("• −×−", [1, 3, 1]), [[1, 1], [3, 1], [3, 1]], "the AIM page's own signs (the × is not a sign)");
});

test("the marker keying at the Instrument Flying Handbook's rates (FAA-H-8083-15B p. 9-40): OM 2 dashes a second, MM 95 dot-dash pairs a minute, IM 6 dots a second", () => {
  // review F2: the rates are the handbook's (verified); only the dot : dash : gap split inside each period is a game value
  const row = P.entry("audio.marker_rate");
  assert.deepEqual(row.value, [120, 95, 360]);
  assert.equal(row.unit, "1/min");
  assert.equal(row.verified, true);
  assert.match(row.source, /FAA-H-8083-15B/); assert.match(row.source, /9-40/);
  assert.equal(row.sourceUrl, "https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/FAA-H-8083-15B.pdf");
  const split = P.entry("audio.marker_key_split");
  assert.equal(split.verified, false); assert.equal(split.source, "قيمة لعبة");
  const [sd, sD, sg] = split.value;
  // what the handbook counts in each marker's code: OM "---" three dashes, MM ".-.-" two dot-dash pairs, IM "...." four dots
  const counted = [3, 2, 4];
  for (const [i, c] of ["O", "M", "I"].entries()) {
    const m = soundParams(outOf({ audio: { markerTone: c } }), envOf(), [], null, K).marker;
    const pat = markerPattern(m.code, m.key), period = pat.reduce((s, [a, b]) => s + a + b, 0);
    near((counted[i] / period) * 60, row.value[i], 1e-9, `${c}: per minute`);
    // the split: a dash sD/sd dots long, the gap after each sign sg/sd of a dot
    near(m.key[1] / m.key[0], sD / sd, 1e-12, `${c}: dash / dot`); near(m.key[2] / m.key[0], sg / sd, 1e-12, `${c}: gap / dot`);
    // repeated with no extra gap: the rate holds across the repeats (audio.js keyAhead lays the pattern end to end)
    assert.ok(pat.every(([a, b]) => a > 0 && b > 0), `${c}: every sign keyed and followed by its gap`);
  }
  // markerKey: the shortest repeating group of the code takes 60/perMin s, shared out as the split
  const close = (a, b, msg) => a.forEach((x, k) => near(x, b[k], 1e-12, `${msg}[${k}]`));
  close(markerKey("---", 120, [1, 3, 1]), [0.125, 0.375, 0.125], "OM: dash + gap = 0.5 s");
  close(markerKey(".-.-", 95, [1, 3, 1]), [1, 3, 1].map((x) => (x * 60) / 95 / 6), "MM: dot + gap + dash + gap = 60/95 s");
  close(markerKey("....", 360, [1, 3, 1]), [1 / 12, 0.25, 1 / 12], "IM: dot + gap = 1/6 s");
  close(markerKey("• −•−", 95, [1, 3, 1]), markerKey(".-.-", 95, [1, 3, 1]), "the AIM page's own signs");
  close(markerKey("-..", 60, [1, 3, 1]), [1 / 8, 3 / 8, 1 / 8], "no repeat inside: the whole code (4 + 2 + 2 units) is the group");
  assert.deepEqual(markerKey("", 95, [1, 3, 1]), [0, 0, 0]); assert.deepEqual(markerKey("---", 0, [1, 3, 1]), [0, 0, 0]);
  assert.equal(soundParams(outOf(), envOf(), [], null, K).marker.key, null, "no marker: no keying");
  // the old game timings missed these rates by +25 % (OM), +9 % (MM) and −7 % (IM): 0.08, 0.3, 0.1 s
  const old = [0.08, 0.3, 0.1], codes = P.v("audio.marker_codes");
  const oldRate = codes.map((c, i) => (counted[i] / markerPattern(c, old).reduce((s, [a, b]) => s + a + b, 0)) * 60);
  assert.ok(oldRate.every((r, i) => Math.abs(r / row.value[i] - 1) > 0.05), `the old timings were off (${oldRate.map((r) => r.toFixed(1))})`);
});

test("Morse idents: dot 1, dash 3, 1 between signs, 3 between letters (PARIS = 43 units without the word gap); the tones of AIM 1-1-7", () => {
  const u = 0.1;
  const pat = morsePattern(morseOf("PARIS"), u);
  near(pat.reduce((s, [a, b]) => s + a + b, 0), 43 * u, 1e-9, "PARIS");
  near(morsePattern(".- / .-", u).reduce((s, [a, b]) => s + a + b, 0), (5 + 7 + 5) * u, 1e-9, "a word gap");
  assert.deepEqual(morsePattern(morseOf("IXSD"), 1).map(([a]) => a), [1, 1, 3, 1, 1, 3, 1, 1, 1, 3, 1, 1]);
  assert.deepEqual(morsePattern("", 1), []);
  // a sound event from the radios (the shape sim/systems.js re-emits): one trigger, at the station's tone and volume
  const ev = (radio, vol) => ({ t: 10, kind: "sound", src: "sys", sound: "ident", radio, ident: "IXSD", morse: morseOf("IXSD"), vol });
  const tr = soundParams(outOf(), envOf(), [ev("NAV1", 0.5), ev("DME", 0.8)], null, K).triggers;
  assert.deepEqual(tr.map((x) => [x.voice, x.f, x.radio]), [["ident", 1020, "NAV1"], ["ident", 1350, "DME"]]);
  near(tr[0].gain, K.mix.avionics * 0.5, 1e-12, "the NAV volume");
  near(tr[0].unit_s, 1.2 / P.v("audio.morse_wpm"), 1e-12, "the Morse unit");
  assert.deepEqual(P.v("audio.ident_hz"), [1020, 1350]);
});

test("the autopilot disconnect tone: on from its event for afcs.disc_tone_s, or until its off event; carried in params.state", () => {
  const disc = P.v("afcs.disc_tone_s");
  let prev = null;
  const at = (t, evs = []) => (prev = soundParams(outOf(), envOf({ t }), evs, prev, K));
  assert.equal(at(1).apDisc.gain, 0);
  assert.equal(at(2, [{ t: 2, kind: "sound", src: "sys", sound: "ap_disconnect", on: true, abnormal: false, why: "ap_key", dur_s: disc }]).apDisc.gain, K.mix.avionics);
  assert.equal(at(2 + disc / 2).apDisc.gain, K.mix.avionics, "still on");
  assert.equal(at(2 + disc + 0.01).apDisc.gain, 0, "its duration over, even without the off event");
  // the abnormal disconnect: on until the off event
  at(5, [{ t: 5, kind: "sound", src: "sys", sound: "ap_disconnect", on: true, abnormal: true, dur_s: null }]);
  assert.equal(at(50).apDisc.gain, K.mix.avionics, "abnormal: still on");
  assert.equal(at(51, [{ t: 51, kind: "sound", src: "sys", sound: "ap_disconnect", on: false }]).apDisc.gain, 0, "the off event");
  assert.deepEqual(prev.state, { apDisc: false, apDiscLeft: null });
  assert.equal(at(52).apDisc.f, P.v("audio.ap_disc_hz"));
});

test("the disconnect tone is timed on the page's clock (env.t), from the frame its event arrives: the event's own t (the systems' clock) is not used", () => {
  // review F1: hook.airStart() makes new systems whose clock starts again at 0 while the loop's clock (env.t) runs on, and a
  // restore can take env.t back; the tone must still last afcs.disc_tone_s
  const disc = P.v("afcs.disc_tone_s");
  const on = (t) => ({ t, kind: "sound", src: "sys", sound: "ap_disconnect", on: true, abnormal: false, why: "ap_key", dur_s: disc });
  const heard = (frames) => { let prev = null; return frames.map(([t, evs]) => (prev = soundParams(outOf(), envOf({ t }), evs || [], prev, K)).apDisc.gain > 0); };
  // the systems' clock far behind the loop's (an air start after 120 s on the ramp): the tone is heard, for its duration
  assert.deepEqual(heard([[122, [on(7)]], [122 + disc / 2], [122 + disc - 0.01], [122 + disc + 0.01]]), [true, true, true, false], "systems' clock behind");
  // the systems' clock ahead (just after an air start): it ends after its duration, not at e.t + dur_s
  assert.deepEqual(heard([[2, [on(7)]], [2 + disc / 2], [2 + disc + 0.01], [7 + disc - 0.01]]), [true, true, false, false], "systems' clock ahead");
  // the page's clock taken back while it sounds (a restore): it still ends after its duration
  assert.deepEqual(heard([[100, [on(100)]], [100 + disc / 2], [0], [disc / 2 - 0.01], [disc / 2 + 0.01], [50]]), [true, true, true, true, false, false], "clock taken back");
  // the state carried to the next frame is plain JSON
  const p = soundParams(outOf(), envOf({ t: 3 }), [on(0)], null, K);
  assert.deepEqual(JSON.parse(JSON.stringify(p.state)), p.state);
});

test("the disconnect tone through sim/loop.js and sim/hook.js: an air start after time on the ramp, then the AP key twice", () => {
  // the page's rig (tests/sim/hook.test.mjs, docs/flight-contract.md «audio.js»): the events drained once a frame and the
  // sound parameters made from sys.out, loop.env and fdm.sens().horn
  const CONTROLS = J("data/cockpit-controls.json"), AV = J("data/avionics.json"), W = J("data/world.json"), PK = W.airports[0].parking[0];
  const ground = createGround(W, createNav(W));
  const makeSys = (start, env) => createSystems(P, { controls: CONTROLS, variant: "2017-2022", seed: 1, start, env, avionics: AV, world: W });
  for (const ramp_s of [0.01, 10]) {
    const fdm = createFdm(P, { ground, world: W, state: { x_m: PK.pos[0], z_m: PK.pos[1], hdg_deg: PK.hdg, onGround: true } });
    fdm.setChocks(true);
    const loop = createLoop({ P, sys: makeSys("cold"), fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
    const hook = createSimHook({ P, loop, world: W, makeSys, onSys: () => {} });
    hook.pause(); hook.step(Math.round(ramp_s * 120)); loop.events();
    assert.ok(hook.airStart().ok, "air start");
    let prev = null, onFrames = 0, evT = null;
    const frames = (n) => {
      for (let i = 0; i < n; i++) {
        hook.step(2);
        const evs = loop.events();
        for (const e of evs) if (e.kind === "sound" && e.sound === "ap_disconnect" && e.on) evT = [e.t, loop.env.t];
        prev = soundParams(loop.sys.out, { ...loop.env, horn: fdm.sens().horn }, evs, prev, K);
        if (prev.apDisc.gain > 0) onFrames++;
      }
    };
    frames(60);
    loop.sys.press("ap.key_ap"); loop.sys.release("ap.key_ap");
    frames(60);
    assert.equal(loop.sys.out.av.ap.on, true, "the AP engaged");
    onFrames = 0;
    loop.sys.press("ap.key_ap"); loop.sys.release("ap.key_ap");
    frames(60 * 4);
    assert.ok(evT && Math.abs(evT[0] - evT[1]) > 1, `the two clocks differ here (${evT})`);
    near(onFrames / 60, P.v("afcs.disc_tone_s"), 0.05, `the tone heard (s) after ${ramp_s} s on the ramp`);
  }
});

test("the ELT heard on a COM: a downward sweep at that COM's volume", () => {
  const e = soundParams(outOf({ audio: { elt: { heard: true, com: "COM1", vol: 0.6 } } }), envOf(), [], null, K).elt;
  near(e.gain, K.mix.avionics * 0.6, 1e-12, "the COM volume");
  const [hi, lo, per] = e.sweep;
  assert.ok(hi > lo && per > 0, "downward (AIM 6-2-4)");
  assert.equal(soundParams(outOf(), envOf(), [], null, K).elt.gain, 0, "not heard");
});

test("pure and deterministic: no inputs changed, the same answer twice; missing inputs are silence", () => {
  const out = deepFreeze(outOf({ flapsMoving: true, audio: { markerTone: "M" } }));
  const env = deepFreeze(envOf({ horn: true, onGround: true, gs_kt: 20 }));
  const evs = deepFreeze([{ t: 10, kind: "touchdown", src: "fdm", sink_fps: 3 }, { t: 10, kind: "sound", src: "sys", sound: "ident", radio: "NAV2", morse: ".-", vol: 1 }]);
  const a = soundParams(out, env, evs, null, K), b = soundParams(out, env, evs, null, K);
  assert.deepEqual(a, b);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a, "plain JSON");
  const z = soundParams({}, {}, [], null, K);
  for (const v of ["engine", "starter", "wind", "rumble", "flap", "horn", "apDisc", "marker", "elt"]) assert.equal(z[v].gain, 0, `${v} silent`);
  assert.deepEqual(z.triggers, []);
  assert.throws(() => soundParams({}, {}, [], null), /audioConsts/);
  const code = fs.readFileSync(ROOT + "site/v2/flight/audio.js", "utf8");
  assert.equal([...code.matchAll(/^import /gm)].length, 0, "audio.js imports nothing");
  assert.doesNotMatch(code, /Math\.random|Date\.now|performance\.now|\.json["']|from "three"/, "no randomness, clock, JSON or three");
  assert.doesNotMatch(code, /\.(mp3|ogg|wav|m4a|flac|aac)\b/i, "no recorded sound files");
  assert.deepEqual(MIX, ["engine", "starter", "wind", "rumble", "chirp", "flap", "horn", "avionics"]);
  assert.ok(VOICES.includes("engine") && VOICES.includes("elt"));
});

test("the real systems: the NAV ident and the autopilot disconnect events come through as sounds", () => {
  const env = { tas_ms: 110 * KT, rho: 1.12, oat_c: 10, onGround: false, alt_ft: 3000, hdg_deg: 270, trk_deg: 270, gs_kt: 110, vs_fpm: 0, pitch_deg: 2, roll_deg: 0, x_m: 15000, z_m: 0 };
  const s = createSystems(P, { controls: J("data/cockpit-controls.json"), variant: "2017-2022", seed: 1, start: "air", env, avionics: J("data/avionics.json"), world: J("data/world.json") });
  let prev = null, t = 0;
  const heard = { ident: [], ap: [] };
  const run = (sec) => {
    for (let i = 0; i < Math.round(sec * 60); i++) {
      s.step(1 / 60, env); t += 1 / 60;
      const evs = s.drainEvents().map((e) => ({ ...e, src: "sys" }));
      prev = soundParams(s.out, { ...env, t, horn: false }, evs, prev, K);
      for (const x of prev.triggers) if (x.voice === "ident") heard.ident.push(x);
      heard.ap.push(prev.apDisc.gain > 0);
    }
  };
  run(1);
  s.set("audio.nav1", "ON"); s.press("radio.nav_vol"); s.release("radio.nav_vol");
  run(12);
  assert.ok(heard.ident.length >= 2, `the ident every av.ident_period_s (${heard.ident.length})`);
  assert.equal(heard.ident[0].f, 1020); assert.equal(heard.ident[0].morse, morseOf("IXSD"));
  s.press("ap.key_ap"); s.release("ap.key_ap");
  run(0.5);
  heard.ap = [];
  s.press("ap.key_ap"); s.release("ap.key_ap");
  run(P.v("afcs.disc_tone_s") + 1);
  const on = heard.ap.filter(Boolean).length / 60;
  near(on, P.v("afcs.disc_tone_s"), 0.05, "the disconnect tone's length (s)");
});

test("a cold flight heard through sim/loop.js: start, taxi, takeoff, flaps, touchdown, shutdown", () => {
  const D = flightData();
  const f = createColdFlight({ P, values: D.values, data: D.data, seed: 1 });
  const drain = f.loop.events.bind(f.loop);
  let frame = [];
  f.loop.events = (src) => { const ev = drain(src); frame.push(...ev); return ev; };   // tee the events the script drains
  let prev = null;
  const seen = { quietBefore: true, starter: 0, f0Bad: 0, taxiRumble: 0, airRumble: 0, airWind: 0, flap: 0, flapBad: 0, chirps: [], touchdowns: [], horn: 0, hornBad: 0, markerOk: 0, markerBad: 0, started: false };
  f.run((fl) => {
    const out = fl.sys.out, env = { ...fl.loop.env, horn: fl.fdm.sens().horn };
    const p = soundParams(out, env, frame, prev, K);
    for (const e of frame) if (e.kind === "touchdown") seen.touchdowns.push(e);
    frame = []; prev = p;
    const e = out.eng;
    if (!seen.started && (e.rpm > 0 || out.pwr.starter)) seen.started = true;
    if (!seen.started && (p.engine.gain > 0 || p.rumble.gain > 0 || p.wind.gain > 0)) seen.quietBefore = false;
    if (out.pwr.starter) { if (p.starter.gain > 0) seen.starter++; }
    if (Math.abs(p.engine.f0 - e.rpm / 30) > 1e-9) seen.f0Bad++;
    if (env.onGround && env.gs_kt > 5 && p.rumble.gain > 0) seen.taxiRumble++;
    if (!env.onGround && p.rumble.gain > 0) seen.airRumble++;
    if (!env.onGround && env.tas_ms > 30 && p.wind.gain > 0) seen.airWind++;
    if (out.flapsMoving) { if (p.flap.gain > 0) seen.flap++; else seen.flapBad++; }
    if (env.horn) { if (p.horn.gain > 0) seen.horn++; else seen.hornBad++; }
    const tone = out.av && out.av.audio && out.av.audio.markerTone;
    if (tone) { if (p.marker.gain > 0 && p.marker.f === P.v("audio.marker_hz")["OMI".indexOf(tone)]) seen.markerOk++; else seen.markerBad++; }
    for (const x of p.triggers) if (x.voice === "chirp") seen.chirps.push(x);
  });
  assert.ok(seen.quietBefore, "cold and dark: no engine, wind or rumble before the start");
  assert.ok(seen.starter > 0, "the starter heard while it turns");
  assert.equal(seen.f0Bad, 0, "the engine's tone at rpm/30 at every step");
  assert.ok(seen.taxiRumble > 60 * 10, `the wheels rumble on the taxi and the takeoff roll (${seen.taxiRumble} steps)`);
  assert.equal(seen.airRumble, 0, "no rumble in the air");
  assert.ok(seen.airWind > 120 * 60, "the wind in the air");
  assert.ok(seen.flap > 0 && seen.flapBad === 0, "the flap motor while the flaps move");
  assert.equal(seen.hornBad, 0, "the horn whenever the fdm's horn sounds");
  assert.equal(seen.markerBad, 0, "the marker tone at its letter's frequency");
  assert.equal(seen.touchdowns.length, 1, "one touchdown");
  assert.equal(seen.chirps.length, 1, "one chirp");
  near(seen.chirps[0].gain, K.mix.chirp * Math.min(1, seen.touchdowns[0].sink_fps / P.v("limit.sink_fps")), 1e-12, "the chirp scaled by the sink rate");
  assert.equal(prev.engine.gain, 0, "the engine silent after the shutdown");
  assert.equal(prev.rumble.gain, 0, "standing still");
});

test("the audio rows: in the block after the last annun. row, game values unverified, the AIM's two rows and the handbook's marker rates verified on faa.gov", () => {
  const ids = VALUES.values.map((r) => r.id);
  const lastAnnun = ids.reduce((k, id, i) => (id.startsWith("annun.") ? i : k), -1);
  let end = lastAnnun + 1;
  while (end < ids.length && /^(world|render|cam|audio|ext)\./.test(ids[end])) end++;
  assert.equal(ids[lastAnnun + 1], "world.vis_km");
  const audio = VALUES.values.filter((r) => r.id.startsWith("audio."));
  assert.ok(audio.length >= 18);
  for (const r of audio) {
    const i = ids.indexOf(r.id);
    assert.ok(i > lastAnnun && i < end, `${r.id} in the block`);
    for (const k of ["id", "value", "unit", "condition", "source", "verified"]) assert.ok(k in r, `${r.id}.${k}`);
    assert.match(r.condition, /[\u0600-\u06FF]/, `${r.id}: an Arabic condition`);
    if (r.verified) {
      assert.match(r.sourceUrl, /^https:\/\/www\.faa\.gov\//, `${r.id}: a verified row read on faa.gov`);
      assert.ok(["audio.ident_hz", "audio.marker_codes", "audio.marker_rate"].includes(r.id), `${r.id}: only the rows read on faa.gov are verified`);
    } else assert.ok(["قيمة لعبة", "تقدير"].includes(r.source), `${r.id}: ${r.source}`);
  }
  assert.equal(P.entry("audio.marker_hz").verified, false, "the marker tones are not in the AIM");
  // every row audioConsts reads exists (P.v throws on an unknown id)
  assert.equal(Object.keys(K.mix).length, MIX.length);
});
