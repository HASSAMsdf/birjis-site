// NAV/COM radios, the GMA 1347 audio panel and its digital clearance recorder, for the Cessna 172S
// G1000 trainer (Node + browser). Contract: docs/flight-contract.md, Phase 3b.
// Pure: no DOM, no three.js, no JSON import, no Math.random, no Date.now. The same inputs always give
// the same outputs; serialize()/restore() carry the whole state as plain JSON. Every number about the
// aircraft and its avionics is read with P.v(id) from data/c172s-training-values.json (sys.* = bands,
// steps and power-up frequencies of Phase 3; av.* = the radio and audio behaviour of Phase 3b).
//
// const radios = createRadios(P, { data, world, nav, init })
//   data  data/avionics.json (optional; equipment.installed decides whether a DME is fitted)
//   world data/world.json (optional; gives the COM2/NAV2 power-up frequencies, and a nav when none is passed)
//   nav   the sim/nav.js instance of the avionics (stations, marker beacons, DME)
//   init  optional power-up frequencies in MHz: { com1:[act, stby], com2, nav1, nav2 }
// radios.input(kind, key, arg) -> true when the key belongs to the radios or the audio panel
//   kind "press" | "release" | "turn" (arg = clicks) | "set" (arg = value) | "fail" (key = failure name, arg = on)
// radios.step(dt, env, pwr, gduOut) -> out
//   env    { x_m, z_m, alt_ft, gs_kt, trk_deg, radioMessages: [{ mhz, text, t, dur_s? }], eltTransmitting }
//   pwr    { com1, com2, nav1, nav2, audio, dme, pfd, mfd } (a missing radio/audio entry falls back to pwr.radios)
//   gduOut the sim/avionics.js GDU out: { requests: [{ n, kind: "radio_freq"|"radio_box"|"com_load", radio: "nav1"|..., field:
//          "active"|"standby"|"auto", mhz }], radioTuneRequest, comLoadRequest, nav: { cdi: { source }, dme: { src } } };
//          also accepted: cdi: "GPS"|"NAV1"|"NAV2", dmeSource: "NAV1"|"NAV2", dualDisplayFail: boolean
// radios.out = { radio, audio, dme, markers, lamps, sounds, events } (see writeOut below)
//   sounds/events = the one-shot happenings since the previous step() (inputs included).
//
// State keys (the routes of data/avionics.json forward every "radio." and "audio." key):
//   radio.com_outer / radio.nav_outer   turn: MHz of the standby frequency in the tuning box
//   radio.com_inner / radio.nav_inner   turn: kHz; press: tuning box COM1 <-> COM2 / NAV1 <-> NAV2
//   radio.com_swap / radio.nav_swap     press: transfer standby <-> active; COM held av.com_hold_121_s: 121.500 active
//   radio.com_vol / radio.nav_vol       turn or set: volume of the boxed radio; press: squelch off / Morse ident on
//   radio.com_sq / radio.nav_id         press: the same as those pushes, for a separate key if one is added
//   radio.ptt, radio.ptt_hand, radio.ptt_*   press/release (or set true/false): transmit on the MIC radio
//   radio.dme_src                       set "NAV1"/"NAV2" (press: the other one): the NAV radio the DME follows
//   audio.mic (set "COM1"/"COM2"), audio.com1_mic, audio.com2_mic: transmit + receive selection
//   audio.com1, audio.com2 (receive only), audio.nav1, audio.nav2, audio.dme, audio.spkr, audio.pilot,
//   audio.coplt, audio.pa: press toggles, set ON/OFF (the receive lamp of the COM MIC radio stays lit: it is heard);
//   audio.mkr = MKR/MUTE; audio.play = PLAY;
//   audio.aux (set "PLUGGED"/"EMPTY") = the AUX AUDIO IN music jack.
// Failures (input("fail", name, on)): "com1_tune", "com2_tune" (CRG p109).
//
// From the sources:
// - Outer knob = MHz, inner = kHz, inner push moves the light-blue tuning box, transfer key puts the
//   standby frequency into the active field (CRG p16); COM1 MIC / COM2 MIC select transmit and receive,
//   COM1 / COM2 receive only (CRG p16); NAV1, NAV2, DME keys select or deselect their audio, any
//   combination (CRG p16); NRST + ENT puts a frequency in the COM standby, MFD pages load the tuning box,
//   approach loading tunes NAV active or standby depending on the CDI (CRG p17); CDI softkey moves the
//   NAV tuning box (CRG p1).
// - Only the audio of the COM MIC radio is recorded; PLAY = latest block then normal audio, PLAY during
//   play = the block before, MKR/MUTE stops play (CRG p17).
// - Intercom isolation table (CRG p18), cabin speaker muted while a PTT is pressed and alerts always on
//   the speaker (CRG p18), PA: no COM selected, active COM white, PA lamp flashes about once a second
//   while the PTT is held (CRG p18; written for other models, so confirmed:false for the 172S).
// - 121.500 MHz loaded into the active field of a COM with a tuning failure, and into the pilot's
//   headset with both displays failed (CRG p109); a stuck PTT gives "COM1 PTT"/"COM2 PTT" (CRG p129).
// - Music of the AUX AUDIO IN jack is muted during radio traffic and by crew isolation (IM 7-68).
// Not stated (closest logical behaviour, listed in the report as confirmed:false):
// - The transfer key swaps (old active -> standby); holding the COM transfer key loads 121.500.
// - The inner knob wraps inside its MHz (no carry), the outer knob inside the band (sys.* rows).
// - VOL knobs: turn = volume of the boxed radio, push = COM squelch off (hiss) / NAV Morse ident on.
// - MKR/MUTE: press = marker audio on/off; a press while a marker tone sounds mutes it until the next
//   beacon; the O/M/I lights show whenever the audio panel (which holds the receiver) has power.
// - Recorder size and block rules (av.rec_*), message length without a given duration (av.msg_dur_s),
//   Morse ident repeat (av.ident_period_s), stuck-mic time (av.ptt_stuck_s) and that it stops the
//   transmitter, PA ON keeps the previous MIC radio heard (receive), the audio panel fail-safe
//   (unpowered: pilot headset and mic on COM1 only), NAV auto-tune into the active field unless that
//   NAV feeds the CDI, the DME audio at the volume of the NAV radio it follows.
// - The game instructor sits in the copilot seat: PILOT isolation = the instructor's voice is not
//   heard while the radios still are (out.audio.instructorHeard).

import { createNav } from "./nav.js";

const MAX_LOG = 128;          // sounds/events kept when nobody steps
export const FREQ_TOL_KHZ = 2;   // frequency match tolerance (numerical rounding of MHz values; also sim/radio_calls.js)

const MORSE = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---",
  K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-",
  U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.",
};
export const morseOf = (ident) => String(ident || "").toUpperCase().split("").map((c) => MORSE[c] || "").filter(Boolean).join(" ");

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
const mod = (a, n) => ((a % n) + n) % n;
const deep = (o) => JSON.parse(JSON.stringify(o));
const kHz = (mhz) => Math.round(Number(mhz) * 1000);
const onOff = (v) => v === true || v === 1 || v === "ON" || v === "on" || v === "PLUGGED" || v === "SET" || v === "PRESS";
const NAMES_COM = ["COM1", "COM2"];
const NAMES_NAV = ["NAV1", "NAV2"];

export function createRadios(P, opts = {}) {
  const v = (id) => P.v(id);
  const data = opts.data || null;
  const world = opts.world || (opts.nav && opts.nav.world) || null;
  const nav = opts.nav || (world ? createNav(world, data && data.av_nav) : null);
  const installed = new Set(((data && data.equipment && data.equipment.installed) || [{ id: "dme" }]).map((e) => e.id));
  const hasDme = installed.has("dme");

  // ---- numbers ----
  const comRange = v("sys.com_range_mhz").map(kHz);
  const navRange = v("sys.nav_range_mhz").map(kHz);
  const comStep = v("sys.com_step_khz");
  const navStep = v("sys.nav_step_khz");
  const emerg = kHz(v("av.com_emergency_mhz"));
  const hold121 = v("av.com_hold_121_s");
  const stuckS = v("av.ptt_stuck_s");
  const recBlocks = v("av.rec_blocks");
  const recTotal = v("av.rec_total_s");
  const [sPerChar, msgMin, msgMax] = v("av.msg_dur_s");
  const identPeriod = v("av.ident_period_s");
  const volStep = v("av.vol_step");
  const paFlash = v("av.pa_flash_s");
  const comVol0 = v("av.com_vol_default");
  const navVol0 = v("av.nav_vol_default");

  // ---- power-up frequencies ----
  const init = opts.init || {};
  const pair = (p, dflt) => (Array.isArray(p) && isNum(p[0]) && isNum(p[1]) ? [kHz(p[0]), kHz(p[1])] : dflt);
  const home = world && Array.isArray(world.airports) ? world.airports[0] : null;
  const homeFreq = (type, i) => {
    const fr = (home && home.freqs) || [];
    const f = fr.find((x) => x.type === type) || fr[i];
    return f && isNum(f.mhz) ? kHz(f.mhz) : null;
  };
  const vors = world && Array.isArray(world.navaids) ? world.navaids.filter((n) => /^VOR/.test(n.type)) : [];
  const com1 = pair(init.com1, v("sys.com_default_mhz").map(kHz));
  const nav1 = pair(init.nav1, v("sys.nav_default_mhz").map(kHz));
  const com2d = [homeFreq("GND", 1), homeFreq("APP", 3)];
  const nav2d = [vors[0] ? kHz(vors[0].mhz) : null, vors[1] ? kHz(vors[1].mhz) : null];
  const com2 = pair(init.com2, com2d[0] && com2d[1] ? com2d : [com1[1], com1[0]]);
  const nav2 = pair(init.nav2, nav2d[0] && nav2d[1] ? nav2d : [nav1[1], nav1[0]]);

  const fresh = () => ({
    t: 0,
    com: [
      { act: com1[0], stby: com1[1], vol: comVol0, sq: false, fail: false },
      { act: com2[0], stby: com2[1], vol: comVol0, sq: false, fail: false },
    ],
    nav: [
      { act: nav1[0], stby: nav1[1], vol: navVol0, id: false },
      { act: nav2[0], stby: nav2[1], vol: navVol0, id: false },
    ],
    box: { com: 0, nav: 0 },
    cdi: null,
    dmeSrc: 0,
    audio: { mic: 0, pa: false, rx: [false, false], nav: [false, false], dme: false, mkr: false, spkr: false, pilot: false, coplt: false, aux: false },
    ptt: {},           // held PTT keys
    pttT: 0, stuck: false, tx: null, paTalk: false, paT: 0,
    swap: null,        // { com, t, done } while the COM transfer key is held
    rx: [],            // receptions in progress { key, khz, text, end, dur }
    seen: [],          // message keys already started (while the game still lists them)
    rec: [],           // recorder blocks, oldest first { mhz, text, dur_s }
    play: null,        // { idx, left, mhz, text, dur_s }
    mkr: { cur: null, muted: false },
    identNext: [null, null, null],   // NAV1, NAV2, DME: next ident time
    elt: false, hiss: [false, false], tone: null,
    dual: false,
    reqSeen: { tune: null },
    msgs: [],
    pw: {},
    pos: null,         // last position { x, z, alt, gs, trk }
    d: { rxCom: [false, false], heard: [], st: [null, null], dme: null, eltCom: null },   // derived by the last step
  });
  let S = fresh();
  const sounds = [];
  const events = [];
  const push = (arr, o) => { arr.push({ t: Math.round(S.t * 1000) / 1000, ...o }); if (arr.length > MAX_LOG) arr.splice(0, arr.length - MAX_LOG); };
  const snd = (kind, o) => push(sounds, { kind, ...o });
  const evt = (kind, o) => push(events, { kind, ...o });

  // ---- power ----
  const pw = (name) => {
    const p = S.pw || {};
    if (p[name] !== undefined) return !!p[name];
    if (["com1", "com2", "nav1", "nav2", "audio", "dme"].includes(name)) return !!p.radios;
    return false;
  };
  const comOn = (n) => pw(n === 0 ? "com1" : "com2");
  const navOn = (n) => pw(n === 0 ? "nav1" : "nav2");
  const audioOn = () => pw("audio");
  const dispOn = () => pw("pfd") || pw("mfd");

  // ---- frequency helpers ----
  function freqTurn(f, clicks, range, stepK, outer) {
    let mhz = Math.floor(f / 1000);
    let khz = f - mhz * 1000;
    const lo = Math.floor(range[0] / 1000);
    const hi = Math.floor(range[1] / 1000);
    if (outer) mhz = lo + mod(mhz - lo + clicks, hi - lo + 1);
    else khz = mod(Math.round(khz / stepK) + clicks, Math.round(1000 / stepK)) * stepK;
    return clamp(mhz * 1000 + khz, range[0], range[1]);
  }
  const fmtCom = (k) => (k / 1000).toFixed(3);
  const fmtNav = (k) => (k / 1000).toFixed(2);
  const sameF = (a, b) => Math.abs(a - b) <= FREQ_TOL_KHZ;

  // ---- audio routing ----
  const micCom = () => (audioOn() ? (S.audio.pa ? null : S.audio.mic) : 0);
  // The COM radios the pilot hears (selected on the audio panel, or COM1 by the fail-safe).
  function comHeard(n) {
    if (!comOn(n)) return false;
    if (!audioOn()) return n === 0;
    return S.audio.mic === n || S.audio.rx[n];
  }
  const isoMode = () => (S.audio.pilot ? (S.audio.coplt ? "CREW" : "PILOT") : S.audio.coplt ? "COPILOT" : "ALL");

  // ---- inputs ----
  const pttHeld = () => Object.keys(S.ptt).some((k) => S.ptt[k]);

  function tuneBox(kind, clicks, outer) {
    if (!dispOn()) return;
    if (kind === "com") {
      const n = S.box.com;
      if (!comOn(n) || S.com[n].fail) return;
      S.com[n].stby = freqTurn(S.com[n].stby, clicks, comRange, comStep, outer);
    } else {
      const n = S.box.nav;
      if (!navOn(n)) return;
      S.nav[n].stby = freqTurn(S.nav[n].stby, clicks, navRange, navStep, outer);
    }
  }
  function swap(kind) {
    if (!dispOn()) return false;
    if (kind === "com") {
      const c = S.com[S.box.com];
      if (!comOn(S.box.com) || c.fail) return false;
      [c.act, c.stby] = [c.stby, c.act];
      evt("tune", { radio: NAMES_COM[S.box.com], act: c.act / 1000 });
    } else {
      const r = S.nav[S.box.nav];
      if (!navOn(S.box.nav)) return false;
      [r.act, r.stby] = [r.stby, r.act];
      S.identNext[S.box.nav] = null;
      evt("tune", { radio: NAMES_NAV[S.box.nav], act: r.act / 1000 });
    }
    return true;
  }
  function setVol(kind, value, clicks) {
    if (!dispOn()) return;
    const r = kind === "com" ? S.com[S.box.com] : S.nav[S.box.nav];
    if (!(kind === "com" ? comOn(S.box.com) : navOn(S.box.nav))) return;
    const x = clicks != null ? r.vol + clicks * volStep : Number(value);
    if (isNum(x)) r.vol = Math.round(clamp(x, 0, 1) * 1000) / 1000;
  }
  function toggleSq() {
    const n = S.box.com;
    if (!dispOn() || !comOn(n)) return;
    S.com[n].sq = !S.com[n].sq;
    evt("squelch", { radio: NAMES_COM[n], off: S.com[n].sq });
  }
  function toggleId() {
    const n = S.box.nav;
    if (!dispOn() || !navOn(n)) return;
    S.nav[n].id = !S.nav[n].id;
    S.identNext[n] = null;
    evt("ident_filter", { radio: NAMES_NAV[n], on: S.nav[n].id });
  }
  function selectMic(n) {
    if (!audioOn() || (n !== 0 && n !== 1)) return;
    S.audio.mic = n;
    if (S.audio.pa) { S.audio.pa = false; evt("pa", { on: false }); }
    evt("mic", { mic: NAMES_COM[n] });
  }
  function mkrPress() {
    if (!audioOn()) return;
    if (S.play) { stopPlay("mkr"); return; }                          // CRG p17
    if (S.mkr.cur && S.audio.mkr && !S.mkr.muted) { S.mkr.muted = true; evt("marker_mute", { which: S.mkr.cur }); return; }
    S.audio.mkr = !S.audio.mkr;
    evt("audio_key", { key: "mkr", on: S.audio.mkr });
  }
  function startPlay(idx) {
    const n = S.rec.length;
    if (idx >= n) { if (S.play) stopPlay("end"); return; }
    const b = S.rec[n - 1 - idx];
    S.play = { idx, left: b.dur_s, mhz: b.mhz, text: b.text, dur_s: b.dur_s };
    snd("playback", { on: true, block: idx, of: n, mhz: b.mhz, text: b.text, dur_s: b.dur_s });
    evt("playback", { block: idx });
  }
  function stopPlay(why) {
    if (!S.play) return;
    S.play = null;
    snd("playback", { on: false, why });
  }
  function playPress() {
    if (!audioOn() || !S.rec.length) return;
    if (S.play) startPlay(S.play.idx + 1); else startPlay(0);
  }
  function toggleKey(name, val) {
    if (!audioOn()) return;
    const cur = name === "nav1" ? S.audio.nav[0] : name === "nav2" ? S.audio.nav[1] : name === "com1" ? S.audio.rx[0]
      : name === "com2" ? S.audio.rx[1] : S.audio[name];
    const nv = val === undefined ? !cur : onOff(val);
    if (name === "nav1") S.audio.nav[0] = nv;
    else if (name === "nav2") S.audio.nav[1] = nv;
    else if (name === "com1") S.audio.rx[0] = nv;
    else if (name === "com2") S.audio.rx[1] = nv;
    else S.audio[name] = nv;
    if (name === "nav1" || name === "nav2" || name === "dme") S.identNext[name === "nav1" ? 0 : name === "nav2" ? 1 : 2] = null;
    if (nv !== cur) evt("audio_key", { key: name, on: nv });
  }
  function setPa(on) {
    if (!audioOn() || S.audio.pa === on) return;
    S.audio.pa = on;
    evt("pa", { on });
  }

  // input() refreshes out at once (without draining sounds/events: step() does), so a key shows its effect before the
  // next step; the composed avionics (sim/avionics.js createAvionics) reads out right after each input.
  function input(kind, key, arg) {
    const r = inputRaw(kind, key, arg);
    writeOut(false);
    return r;
  }
  function inputRaw(kind, key, arg) {
    const k = String(key || "");
    const press = kind === "press";
    const set = kind === "set";
    if (kind === "fail") {
      const m = /^com([12])_tune$/.exec(k);
      if (!m) return false;
      const n = Number(m[1]) - 1;
      const on = arg === undefined ? true : !!arg;
      if (on && !S.com[n].fail) {
        S.com[n].fail = true;
        S.com[n].act = emerg;                                          // CRG p109
        evt("com_tune_fail", { radio: NAMES_COM[n] });
      } else if (!on) S.com[n].fail = false;
      return true;
    }
    if (k.startsWith("radio.ptt")) {
      if (press || (set && onOff(arg))) S.ptt[k] = true;
      else if (kind === "release" || set) { delete S.ptt[k]; if (!pttHeld()) { S.pttT = 0; if (S.stuck) { S.stuck = false; S.msgs = S.msgs.filter((m) => !/ PTT$/.test(m)); } } }
      return true;
    }
    switch (k) {
      case "radio.com_outer": if (kind === "turn") tuneBox("com", Math.trunc(Number(arg) || 0), true); return true;
      case "radio.com_inner":
        if (kind === "turn") tuneBox("com", Math.trunc(Number(arg) || 0), false);
        else if (press && dispOn()) S.box.com = 1 - S.box.com;
        return true;
      case "radio.nav_outer": if (kind === "turn") tuneBox("nav", Math.trunc(Number(arg) || 0), true); return true;
      case "radio.nav_inner":
        if (kind === "turn") tuneBox("nav", Math.trunc(Number(arg) || 0), false);
        else if (press && dispOn()) S.box.nav = 1 - S.box.nav;
        return true;
      case "radio.com_swap":
        if (press) { if (swap("com")) S.swap = { com: S.box.com, t: 0, done: false }; }
        else if (kind === "release") S.swap = null;
        return true;
      case "radio.nav_swap": if (press) swap("nav"); return true;
      case "radio.com_vol":
        if (kind === "turn") setVol("com", null, Number(arg) || 0);
        else if (set) setVol("com", arg);
        else if (press) toggleSq();
        return true;
      case "radio.nav_vol":
        if (kind === "turn") setVol("nav", null, Number(arg) || 0);
        else if (set) setVol("nav", arg);
        else if (press) toggleId();
        return true;
      case "radio.com_sq": if (press) toggleSq(); return true;
      case "radio.nav_id": if (press) toggleId(); return true;
      case "radio.dme_src":
        if (!hasDme) return false;
        if (dispOn()) {
          if (set) S.dmeSrc = arg === "NAV2" || arg === 1 ? 1 : 0;
          else if (press) S.dmeSrc = 1 - S.dmeSrc;
          S.identNext[2] = null;
        }
        return true;
      case "audio.mic":
        if (set || press) {
          if (arg === "COM1" || arg === 0) selectMic(0);
          else if (arg === "COM2" || arg === 1) selectMic(1);
          else if (press && arg === undefined) selectMic(1 - S.audio.mic);
        }
        return true;
      case "audio.com1_mic": if (press) selectMic(0); return true;
      case "audio.com2_mic": if (press) selectMic(1); return true;
      case "audio.com1": case "audio.com2": case "audio.nav1": case "audio.nav2": case "audio.spkr":
      case "audio.pilot": case "audio.coplt":
        if (press) toggleKey(k.slice(6)); else if (set) toggleKey(k.slice(6), arg);
        return true;
      case "audio.dme":
        if (!hasDme) return false;
        if (press) toggleKey("dme"); else if (set) toggleKey("dme", arg);
        return true;
      case "audio.mkr":
        // a "set" from a toggle row counts as a press when it differs from our state (see out.lamps)
        if (press || (set && onOff(arg) !== S.audio.mkr) || (set && (S.play || (S.mkr.cur && S.audio.mkr && !S.mkr.muted)))) mkrPress();
        return true;
      case "audio.pa":
        if (press) setPa(!S.audio.pa); else if (set) setPa(onOff(arg));
        return true;
      case "audio.play": if (press) playPress(); return true;
      case "audio.aux": if (set) S.audio.aux = onOff(arg); else if (press) S.audio.aux = !S.audio.aux; return true;
      default: return false;
    }
  }

  // ---- GDU requests ----
  const reqKey = (r) => (r && r.n !== undefined ? `#${r.kind}${r.n}` : r && r.seq !== undefined ? `#${r.seq}` : JSON.stringify(r));
  function applyTune(r) {
    if (!r || !isNum(Number(r.mhz))) return;
    const f = kHz(r.mhz);
    const name = String(r.radio || "").toUpperCase();
    if (name === "COM1" || name === "COM2" || name === "COM") {
      const n = name === "COM" ? S.box.com : name === "COM1" ? 0 : 1;
      if (!comOn(n) || S.com[n].fail || f < comRange[0] || f > comRange[1]) return;
      const c = S.com[n];
      if (r.field === "active") { if (c.act !== f) { c.stby = c.act; c.act = f; } } else c.stby = f;
      evt("autotune", { radio: NAMES_COM[n], mhz: f / 1000, field: r.field === "active" ? "active" : "stby" });
    } else if (name === "NAV1" || name === "NAV2" || name === "NAV") {
      const n = name === "NAV" ? S.box.nav : name === "NAV1" ? 0 : 1;
      if (!navOn(n) || f < navRange[0] || f > navRange[1]) return;
      const r2 = S.nav[n];
      // CRG p17: active or standby "depending on CDI selection": standby when that NAV feeds the CDI.
      const field = r.field === "auto" || r.field == null ? (S.cdi === NAMES_NAV[n] ? "stby" : "active") : r.field;
      if (field === "active") { if (r2.act !== f) { r2.stby = r2.act; r2.act = f; S.identNext[n] = null; } } else r2.stby = f;
      evt("autotune", { radio: NAMES_NAV[n], mhz: f / 1000, field });
    }
  }
  function gduRequests(g) {
    if (!g) { S.reqSeen.tune = null; return; }
    const cdi = typeof g.cdi === "string" ? g.cdi : g.cdi && g.cdi.source ? g.cdi.source : g.nav && g.nav.cdi ? g.nav.cdi.source : null;
    if (typeof cdi === "string" && cdi !== S.cdi) {
      if (cdi === "NAV1" || cdi === "NAV2") S.box.nav = cdi === "NAV1" ? 0 : 1;   // CRG p1
      S.cdi = cdi;
    }
    const dsrc = g.dmeSource || (g.nav && g.nav.dme && g.nav.dme.src) || null;
    if (hasDme && (dsrc === "NAV1" || dsrc === "NAV2")) {
      const n = dsrc === "NAV1" ? 0 : 1;
      if (n !== S.dmeSrc) { S.dmeSrc = n; S.identNext[2] = null; }
    }
    // Every request of this GDU step (sim/avionics.js out.requests, each with its sequence number n), else the two
    // "last request" fields. The same list seen again (no GDU step in between) is not applied twice.
    const pick = (r) => r && (r.kind === "radio_freq" || r.kind === "radio_box" || r.kind === "com_load" || r.kind === undefined);
    const list = Array.isArray(g.requests) ? g.requests.filter(pick)
      : [].concat(g.radioTuneRequest || [], g.comLoadRequest ? [].concat(g.comLoadRequest).map((r) => ({ kind: "com_load", ...r })) : []);
    const key = list.length ? list.map(reqKey).join("|") : null;
    if (key !== S.reqSeen.tune) {
      for (const r of list) {
        if (r.kind === "radio_box") moveBox(r.radio);
        else if (r.kind === "com_load") applyTune({ ...r, radio: r.radio ? r.radio : r.target === "mic" ? NAMES_COM[S.audio.mic] : "COM", field: "stby" });
        else applyTune(r);
      }
    }
    S.reqSeen.tune = key;
  }
  function moveBox(radio) {
    const name = String(radio || "").toUpperCase();
    if (!dispOn()) return;
    if (name === "NAV1" || name === "NAV2") S.box.nav = name === "NAV1" ? 0 : 1;
    if (name === "COM1" || name === "COM2") S.box.com = name === "COM1" ? 0 : 1;
  }

  // ---- step ----
  function msgDur(m) {
    if (isNum(m.dur_s) && m.dur_s > 0) return m.dur_s;
    return clamp(String(m.text || "").length * sPerChar, msgMin, msgMax);
  }

  function step(dt, env = {}, pwr = {}, gduOut = null) {
    const h = Math.max(0, Number(dt) || 0);
    S.t += h;
    S.pw = { ...(pwr || {}) };
    for (const k of Object.keys(S.pw)) if (typeof S.pw[k] !== "boolean") S.pw[k] = !!S.pw[k];
    const e = env || {};
    const havePos = isNum(e.x_m) && isNum(e.z_m);
    S.pos = havePos ? { x: e.x_m, z: e.z_m, alt: isNum(e.alt_ft) ? e.alt_ft : null, gs: isNum(e.gs_kt) ? e.gs_kt : 0, trk: isNum(e.trk_deg) ? e.trk_deg : null } : null;

    gduRequests(gduOut);

    // dual display failure (CRG p109): 121.500 active on COM1 (the pilot headset; which COM is not stated)
    const dual = gduOut && gduOut.dualDisplayFail !== undefined ? !!gduOut.dualDisplayFail
      : S.pw.pfd === false && S.pw.mfd === false && comOn(0);
    if (dual && !S.dual && comOn(0)) { S.com[0].act = emerg; evt("dual_display_121", {}); }
    S.dual = dual;

    // COM transfer held: 121.500 into the active field
    if (S.swap && !S.swap.done) {
      S.swap.t += h;
      if (S.swap.t >= hold121 - 1e-9) {
        const c = S.com[S.swap.com];
        if (comOn(S.swap.com) && !c.fail) { c.act = emerg; evt("tune", { radio: NAMES_COM[S.swap.com], act: emerg / 1000, emergency: true }); }
        S.swap.done = true;
      }
    }

    // transmit
    const held = pttHeld();
    if (held) S.pttT += h;
    const mc = micCom();
    if (held && !S.stuck && S.pttT >= stuckS - 1e-9) {
      S.stuck = true;
      const nm = `${NAMES_COM[mc == null ? S.audio.mic : mc]} PTT`;
      if (!S.msgs.includes(nm)) S.msgs.push(nm);
      evt("ptt_stuck", { radio: nm.slice(0, 4) });                   // CRG p129
    }
    const txNow = held && !S.stuck && mc != null && comOn(mc) ? mc : null;
    if (txNow !== (S.tx ? S.tx.com : null)) {
      if (S.tx) { snd("tx", { on: false, com: NAMES_COM[S.tx.com] }); evt("tx", { on: false, com: NAMES_COM[S.tx.com] }); }
      S.tx = txNow == null ? null : { com: txNow, mhz: S.com[txNow].act / 1000 };
      if (S.tx) { snd("tx", { on: true, com: NAMES_COM[txNow], mhz: S.tx.mhz }); evt("tx", { on: true, com: NAMES_COM[txNow], mhz: S.tx.mhz }); }
    } else if (S.tx) S.tx.mhz = S.com[S.tx.com].act / 1000;
    const paTalk = held && audioOn() && S.audio.pa;
    if (paTalk && !S.paTalk) S.paT = 0;
    if (paTalk) S.paT += h;
    if (paTalk !== S.paTalk) snd("pa_voice", { on: paTalk });
    S.paTalk = paTalk;

    // receptions
    const rxNow = (khz, n) => comOn(n) && sameF(S.com[n].act, khz) && !(S.tx && S.tx.com === n);
    const listed = Array.isArray(e.radioMessages) ? e.radioMessages : [];
    const present = [];
    for (const m of listed) {
      if (!m || !isNum(Number(m.mhz))) continue;
      const khz = kHz(m.mhz);
      const key = `${khz}|${m.t}|${m.text}`;
      present.push(key);
      if (S.seen.includes(key)) continue;
      const dur = msgDur(m);
      const r = { key, khz, text: String(m.text || ""), end: S.t + dur, dur };
      S.rx.push(r);
      const coms = [0, 1].filter((n) => rxNow(khz, n));
      const heardBy = coms.filter((n) => comHeard(n));
      if (audioOn() && coms.includes(S.audio.mic)) {                      // CRG p17: only the COM MIC audio is recorded
        S.rec.push({ mhz: khz / 1000, text: r.text, dur_s: dur });
        while (S.rec.length > recBlocks || (S.rec.length > 1 && S.rec.reduce((a, b) => a + b.dur_s, 0) > recTotal)) S.rec.shift();
      }
      if (coms.length) {
        snd("rx", {
          mhz: khz / 1000, text: r.text, dur_s: dur, coms: coms.map((n) => NAMES_COM[n]), heard: heardBy.length > 0,
          vol: heardBy.length ? Math.max(...heardBy.map((n) => S.com[n].vol)) : 0,
        });
      }
    }
    S.seen = S.seen.filter((k) => present.includes(k)).concat(present.filter((k) => !S.seen.includes(k)));
    S.rx = S.rx.filter((r) => r.end > S.t + 1e-9);
    const rxCom = [false, false];
    const heard = [];
    for (const r of S.rx) {
      for (const n of [0, 1]) {
        if (!rxNow(r.khz, n)) continue;
        rxCom[n] = true;
        if (comHeard(n)) heard.push({ com: NAMES_COM[n], mhz: r.khz / 1000, text: r.text, vol: S.com[n].vol, left_s: Math.round((r.end - S.t) * 1000) / 1000 });
      }
    }

    // ELT on 121.500 (decision 28): heard on a COM tuned to it
    let eltCom = null;
    if (e.eltTransmitting) {
      for (const n of [0, 1]) {
        if (!rxNow(emerg, n)) continue;
        rxCom[n] = true;
        if (eltCom == null && comHeard(n)) eltCom = n;
      }
    }
    const eltOn = eltCom != null;
    if (eltOn !== S.elt) snd("elt", { on: eltOn, com: eltOn ? NAMES_COM[eltCom] : null, vol: eltOn ? S.com[eltCom].vol : 0 });
    S.elt = eltOn;

    // squelch off: background hiss on the heard COMs
    for (const n of [0, 1]) {
      const on = S.com[n].sq && comHeard(n) && !(S.tx && S.tx.com === n);
      if (on !== S.hiss[n]) snd("hiss", { on, com: NAMES_COM[n], vol: S.com[n].vol });
      S.hiss[n] = on;
    }

    // playback
    if (S.play) {
      if (!audioOn()) stopPlay("power");
      else { S.play.left -= h; if (S.play.left <= 1e-9) stopPlay("end"); }
    }

    // marker beacons (receiver in the audio panel)
    const mk = audioOn() && nav && S.pos && S.pos.alt != null ? nav.marker([S.pos.x, S.pos.z], S.pos.alt) : null;
    if (mk !== S.mkr.cur) {
      S.mkr.muted = false;
      if (mk) {
        snd("marker", { which: mk, heard: S.audio.mkr, vol: 1 });
        evt("marker", { which: mk });
      }
      S.mkr.cur = mk;
    }
    const tone = mk && S.audio.mkr && !S.mkr.muted ? mk : null;
    if (tone !== S.tone && !tone && S.tone) snd("marker", { which: null, heard: false, vol: 0 });
    S.tone = tone;

    // stations, idents, DME
    const st = [0, 1].map((n) => (navOn(n) && nav && S.pos ? nav.receiver(S.nav[n].act / 1000, [S.pos.x, S.pos.z], S.pos.alt) : null));
    for (const n of [0, 1]) {
      const s = st[n];
      const ok = !!(s && s.inRange && audioOn() && S.audio.nav[n] && S.nav[n].id);
      if (!ok) { S.identNext[n] = null; continue; }
      if (S.identNext[n] == null || S.t >= S.identNext[n] - 1e-9) {
        snd("ident", { radio: NAMES_NAV[n], ident: s.ident, morse: morseOf(s.ident), vol: S.nav[n].vol });
        S.identNext[n] = S.t + identPeriod;
      }
    }
    let dmeOut = null;
    if (hasDme) {
      const src = S.dmeSrc;
      const on = pw("dme");
      const mhz = S.nav[src].act / 1000;
      let r = null;
      if (on && nav && S.pos) {
        const station = nav.byFreq(mhz, [S.pos.x, S.pos.z], S.pos.alt);
        if (station) r = nav.dme(station.ident, [S.pos.x, S.pos.z], S.pos.gs, S.pos.trk, S.pos.alt);
      }
      const inRange = !!(r && r.inRange);
      dmeOut = {
        powered: on, src: NAMES_NAV[src], mhz, ident: inRange ? r.ident : null, inRange,
        nm: inRange ? r.nm : null, gs_kt: inRange ? r.gs_kt : null, min: inRange ? r.min : null,
      };
      const ok = inRange && audioOn() && S.audio.dme;
      if (!ok) S.identNext[2] = null;
      else if (S.identNext[2] == null || S.t >= S.identNext[2] - 1e-9) {
        snd("ident", { radio: "DME", ident: r.ident, morse: morseOf(r.ident), vol: S.nav[src].vol });
        S.identNext[2] = S.t + identPeriod;
      }
    }

    S.d = {
      rxCom, heard, eltCom, dme: dmeOut,
      st: st.map((x) => (x && x.inRange ? { ident: x.ident, kind: x.kind, inRange: true } : null)),
    };
    writeOut();
    return out;
  }

  // ---- out ----
  const out = { sounds: [], events: [] };
  function writeOut(drain = true) {
    const { rxCom, heard, st, eltCom } = S.d;
    const dmeOut = S.d.dme;
    const A = audioOn();
    const mc = micCom();
    const spkrOn = A && S.audio.spkr;
    const radioActive = heard.length > 0 || !!S.tx || eltCom != null;
    const iso = A ? isoMode() : "ALL";
    const com = (n) => ({
      act: S.com[n].act / 1000, active: S.com[n].act / 1000, stby: S.com[n].stby / 1000, act_text: fmtCom(S.com[n].act), stby_text: fmtCom(S.com[n].stby),
      vol: S.com[n].vol, sq: S.com[n].sq, powered: comOn(n), fail: S.com[n].fail, box: S.box.com === n,
      mic: mc === n, rx: rxCom[n], tx: !!(S.tx && S.tx.com === n), heard: comHeard(n),
    });
    const navr = (n) => ({
      act: S.nav[n].act / 1000, active: S.nav[n].act / 1000, stby: S.nav[n].stby / 1000, act_text: fmtNav(S.nav[n].act), stby_text: fmtNav(S.nav[n].stby),
      vol: S.nav[n].vol, id: S.nav[n].id, powered: navOn(n), box: S.box.nav === n,
      ident: st[n] && st[n].inRange ? st[n].ident : null, kind: st[n] && st[n].inRange ? st[n].kind : null, inRange: !!(st[n] && st[n].inRange),
    });
    const bc = S.com[S.box.com];
    const bn = S.nav[S.box.nav];
    out.radio = {
      com1: com(0), com2: com(1), nav1: navr(0), nav2: navr(1),
      tune: { com: NAMES_COM[S.box.com], nav: NAMES_NAV[S.box.nav] },
      rx: { com1: rxCom[0], com2: rxCom[1] },
      tx: S.tx ? { on: true, com: NAMES_COM[S.tx.com], mhz: S.tx.mhz } : { on: false, com: null, mhz: null },
      pa_talk: S.paTalk, msgs: S.msgs.slice(), dual121: S.dual,
      // views of the Phase 3 single-radio fields (the boxed radios), for the existing displays
      com_active: bc.act / 1000, com_stby: bc.stby / 1000, nav_active: bn.act / 1000, nav_stby: bn.stby / 1000,
      mic: mc == null ? null : NAMES_COM[mc], com_vol: bc.vol, nav_vol: bn.vol,
    };
    const lvl = (on, x) => (on ? x : 0);
    const flashOn = S.paTalk ? Math.floor(S.paT / (paFlash / 2)) % 2 === 0 : true;
    const keys = {
      com1_mic: A && mc === 0, com2_mic: A && mc === 1, com1: A && (S.audio.rx[0] || mc === 0), com2: A && (S.audio.rx[1] || mc === 1),
      nav1: A && S.audio.nav[0], nav2: A && S.audio.nav[1], dme: A && hasDme && S.audio.dme, mkr: A && S.audio.mkr,
      pa: A && S.audio.pa && flashOn, spkr: A && S.audio.spkr, pilot: A && S.audio.pilot, coplt: A && S.audio.coplt,
      play: A && !!S.play,
    };
    out.audio = {
      powered: A, failsafe: !A, mic: mc == null ? null : NAMES_COM[mc], pa: A && S.audio.pa, pa_talk: S.paTalk,
      monitor: {
        com1: comHeard(0), com2: comHeard(1), nav1: A && S.audio.nav[0], nav2: A && S.audio.nav[1],
        dme: A && hasDme && S.audio.dme, mkr: A && S.audio.mkr,
      },
      levels: {
        com1: lvl(comHeard(0), S.com[0].vol), com2: lvl(comHeard(1), S.com[1].vol),
        nav1: lvl(A && S.audio.nav[0] && navOn(0), S.nav[0].vol), nav2: lvl(A && S.audio.nav[1] && navOn(1), S.nav[1].vol),
        dme: lvl(A && hasDme && S.audio.dme && pw("dme"), S.nav[S.dmeSrc].vol),
      },
      spkr: { on: spkrOn, muted: spkrOn && pttHeld(), alerts_always: true },
      iso, pilotHears: {
        radios: true, pilot: true, copilot: iso === "ALL" || iso === "CREW", passengers: iso === "ALL" || iso === "COPILOT",
        music: iso === "ALL" || iso === "COPILOT",
      },
      instructorHeard: iso === "ALL" || iso === "CREW",
      music: A && S.audio.aux && (iso === "ALL" || iso === "COPILOT") && !radioActive,
      play: S.play ? { on: true, block: S.play.idx, of: S.rec.length, mhz: S.play.mhz, text: S.play.text, left_s: S.play.left } : { on: false, block: null, of: S.rec.length },
      recorder: S.rec.map((b) => ({ ...b })),
      ident: {
        nav1: S.identNext[0] != null && st[0] ? { ident: st[0].ident, morse: morseOf(st[0].ident) } : null,
        nav2: S.identNext[1] != null && st[1] ? { ident: st[1].ident, morse: morseOf(st[1].ident) } : null,
        dme: S.identNext[2] != null && dmeOut && dmeOut.ident ? { ident: dmeOut.ident, morse: morseOf(dmeOut.ident) } : null,
      },
      heard: heard.map((x) => ({ ...x })),
      elt: { heard: eltCom != null, com: eltCom != null ? NAMES_COM[eltCom] : null, vol: eltCom != null ? S.com[eltCom].vol : 0 },
      hiss: { com1: S.hiss[0] ? S.com[0].vol : 0, com2: S.hiss[1] ? S.com[1].vol : 0 },
      markerTone: S.tone,
      keys,
      // what the panel keeps selected, with or without power (sim/systems.js shows its key positions from it)
      sel: {
        mic: NAMES_COM[S.audio.mic] || null, com1: S.audio.rx[0], com2: S.audio.rx[1], nav1: S.audio.nav[0], nav2: S.audio.nav[1],
        dme: S.audio.dme, mkr: S.audio.mkr, pa: S.audio.pa, spkr: S.audio.spkr, pilot: S.audio.pilot, coplt: S.audio.coplt,
      },
    };
    out.dme = dmeOut;
    out.markers = A ? S.mkr.cur : null;
    out.lamps = {};
    const ids = { aud_com1: keys.com1_mic, aud_com2: keys.com2_mic, aud_com1_rx: keys.com1, aud_com2_rx: keys.com2, aud_nav1: keys.nav1, aud_nav2: keys.nav2,
      aud_dme: keys.dme, aud_mkr: keys.mkr, aud_pa: keys.pa, aud_spkr: keys.spkr, aud_pilot: keys.pilot, aud_coplt: keys.coplt, aud_play: keys.play };
    for (const [id, on] of Object.entries(ids)) if (on) out.lamps[id] = true;
    out.sounds = drain ? sounds.splice(0) : sounds.slice();
    out.events = drain ? events.splice(0) : events.slice();
    out.t = S.t;
  }

  function serialize() { return deep(S); }
  function restore(o) {
    if (!o || !Array.isArray(o.com) || !Array.isArray(o.nav)) throw new Error("radios: restore() needs an object from serialize()");
    S = { ...fresh(), ...deep(o) };
    sounds.length = 0;
    events.length = 0;
    writeOut();
  }

  writeOut();
  return {
    input, step, serialize, restore,
    get out() { return out; },
    nav,
  };
}
