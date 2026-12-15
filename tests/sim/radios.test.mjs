// sim/radios.js: NAV/COM tuning (parked and in flight), transfer and 121.5 hold, VOL/SQ and VOL/ID pushes, receive and
// transmit, stuck mic, the GMA 1347 keys and lamps, the isolation table, PA, the clearance recorder, marker beacons,
// DME, ELT on 121.5, GDU tuning requests, power gating, failures, determinism.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createNav } from "../../sim/nav.js";
import { createRadios, morseOf } from "../../sim/radios.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const world = J("data/world.json");
const avionics = J("data/avionics.json");
const controls = J("data/cockpit-controls.json");

const ON = { com1: true, com2: true, nav1: true, nav2: true, audio: true, dme: true, pfd: true, mfd: true };
const ils = world.navaids.find((n) => n.type === "ILS");
const vor = world.navaids.find((n) => /^VOR/.test(n.type) && n.dme);
const om = ils.markers.find((m) => m.type === "O");
const mm = ils.markers.find((m) => m.type === "M");
const home = world.airports[0];
const PARK = { x_m: home.pos ? home.pos[0] : 0, z_m: (home.pos ? home.pos[1] : 0) + 200, alt_ft: home.elev_ft, gs_kt: 0, trk_deg: 0 };
const FLY = { x_m: 9000, z_m: 0, alt_ft: 2300, gs_kt: 90, trk_deg: 270 };
const WHERE = [["parked", PARK], ["in flight", FLY]];
const r3 = (x) => Math.round(x * 1000) / 1000;

function mk(extra = {}) {
  const nav = createNav(world, avionics.av_nav);
  const r = createRadios(P, { data: avionics, world, nav, ...extra });
  return r;
}
const run = (r, s, env, pwr = ON, g = null, dt = 0.1) => { const snd = []; const ev = []; let o; for (let i = 0; i < Math.round(s / dt); i++) { o = r.step(dt, env, pwr, g); snd.push(...o.sounds); ev.push(...o.events); } return { o, snd, ev }; };
const press = (r, k, arg) => { assert.equal(r.input("press", k, arg), true, k); r.input("release", k); };

test("every radio.* and audio.* control of the cockpit is accepted", () => {
  const r = mk();
  r.step(0.1, PARK, ON, null);
  const ctl = controls.controls.filter((c) => /^(radio|audio)\./.test(c.state_key));
  assert.ok(ctl.length >= 15);
  for (const c of ctl) {
    const k = c.state_key;
    const kinds = Array.isArray(c.positions) ? ["set", "press"] : c.positions && c.positions.encoder ? ["turn", "press"] : ["set", "turn", "press"];
    for (const kind of kinds) {
      const arg = kind === "turn" ? 1 : kind === "set" ? (Array.isArray(c.positions) ? c.positions[c.positions.length - 1] : 0.5) : undefined;
      assert.equal(r.input(kind, k, arg), true, `${kind} ${k}`);
    }
    r.input("release", k);
  }
  for (const k of ["audio.com1_mic", "audio.com2_mic", "audio.com1", "audio.com2", "audio.play", "audio.coplt", "radio.dme_src", "radio.com_sq", "radio.nav_id"]) assert.equal(r.input("press", k), true, k);
  assert.equal(r.input("press", "radio.no_such"), false);
  assert.equal(r.input("fail", "nav3_tune"), false);
});

test("power-up frequencies: COM1/NAV1 from sys.* rows, COM2/NAV2 from the home airport and the first VORs", () => {
  const o = mk().step(0.1, PARK, ON, null);
  assert.deepEqual([o.radio.com1.act, o.radio.com1.stby], P.v("sys.com_default_mhz"));
  assert.deepEqual([o.radio.nav1.act, o.radio.nav1.stby], P.v("sys.nav_default_mhz"));
  const f = (t) => home.freqs.find((x) => x.type === t).mhz;
  assert.deepEqual([o.radio.com2.act, o.radio.com2.stby], [f("GND"), f("APP")]);
  const vors = world.navaids.filter((n) => /^VOR/.test(n.type));
  assert.deepEqual([o.radio.nav2.act, o.radio.nav2.stby], [vors[0].mhz, vors[1].mhz]);
  assert.equal(o.radio.com1.act_text, P.v("sys.com_default_mhz")[0].toFixed(3));
  const g = mk({ init: { com1: [119.1, 121.5] } }).step(0.1, PARK, ON, null);
  assert.deepEqual([g.radio.com1.act, g.radio.com1.stby], [119.1, 121.5]);
});

for (const [where, env] of WHERE) {
  test(`tuning knobs, tuning box and transfer keys ${where}`, () => {
    const r = mk();
    let o = r.step(0.1, env, ON, null);
    const [cLo, cHi] = P.v("sys.com_range_mhz");
    const [nLo, nHi] = P.v("sys.nav_range_mhz");
    const cs = P.v("sys.com_step_khz") / 1000;
    const ns = P.v("sys.nav_step_khz") / 1000;
    const s0 = o.radio.com1.stby;
    r.input("turn", "radio.com_outer", 1);
    r.input("turn", "radio.com_inner", 2);
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.com1.stby, r3(s0 + 1 + 2 * cs));
    // inner wraps inside its MHz, outer wraps at the band ends
    r.input("turn", "radio.com_inner", -Math.round(((o.radio.com1.stby % 1) + 1e-9) / cs) - 1);
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.com1.stby, r3(Math.floor(s0 + 1) + 1 - cs));
    r.input("turn", "radio.com_outer", Math.ceil(cHi - cLo) + 5);
    o = r.step(0.1, env, ON, null);
    assert.ok(o.radio.com1.stby >= cLo && o.radio.com1.stby <= cHi);
    const before = o.radio.com1;
    press(r, "radio.com_swap");
    o = r.step(0.1, env, ON, null);
    assert.deepEqual([o.radio.com1.act, o.radio.com1.stby], [before.stby, before.act]);
    // inner push moves the tuning box to COM2 (CRG p16)
    press(r, "radio.com_inner");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.tune.com, "COM2");
    assert.equal(o.radio.com2.box, true);
    const c2 = o.radio.com2.stby;
    r.input("turn", "radio.com_inner", 1);
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.com2.stby, r3(Math.floor(c2) + ((Math.round((c2 % 1) * 1000) + 25) % 1000) / 1000));
    press(r, "radio.com_inner");
    assert.equal(r.step(0.1, env, ON, null).radio.tune.com, "COM1");
    // NAV
    const n0 = o.radio.nav1.stby;
    r.input("turn", "radio.nav_outer", -1);
    r.input("turn", "radio.nav_inner", -3);
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.nav1.stby, r3(n0 - 1 - 3 * ns));
    r.input("turn", "radio.nav_inner", Math.round((1 - ((o.radio.nav1.stby + 1e-9) % 1)) / ns));
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.nav1.stby, r3(Math.floor(n0 - 1)), "inner knob wraps inside its MHz");
    r.input("turn", "radio.nav_outer", Math.ceil(nHi - nLo) + 3);
    o = r.step(0.1, env, ON, null);
    assert.ok(o.radio.nav1.stby >= nLo && o.radio.nav1.stby <= nHi);
    const nb = o.radio.nav1;
    press(r, "radio.nav_swap");
    o = r.step(0.1, env, ON, null);
    assert.deepEqual([o.radio.nav1.act, o.radio.nav1.stby], [nb.stby, nb.act]);
    press(r, "radio.nav_inner");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.tune.nav, "NAV2");
    const n2 = o.radio.nav2;
    press(r, "radio.nav_swap");
    o = r.step(0.1, env, ON, null);
    assert.deepEqual([o.radio.nav2.act, o.radio.nav2.stby], [n2.stby, n2.act]);
    assert.equal(o.radio.nav_active, o.radio.nav2.act, "Phase 3 view follows the tuning box");
    // no display: the knobs do nothing; COM1 off: COM1 cannot be tuned
    const keep = o.radio.com1.stby;
    r.step(0.1, env, { ...ON, pfd: false, mfd: false }, null);
    r.input("turn", "radio.com_outer", 1);
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.com1.stby, keep);
    r.step(0.1, env, { ...ON, com1: false }, null);
    r.input("turn", "radio.com_inner", 1);
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.com1.stby, keep);
  });

  test(`COM transfer key held: 121.500 into the active field ${where}`, () => {
    const r = mk();
    r.step(0.1, env, ON, null);
    const a0 = r.out.radio.com1.act;
    r.input("press", "radio.com_swap");
    let { o } = run(r, P.v("av.com_hold_121_s") - 0.3, env);
    assert.notEqual(o.radio.com1.act, P.v("av.com_emergency_mhz"));
    ({ o } = run(r, 0.5, env));
    assert.equal(o.radio.com1.act, P.v("av.com_emergency_mhz"));
    assert.equal(o.radio.com1.stby, a0);
    r.input("release", "radio.com_swap");
    // a short press only swaps
    const s = mk();
    s.step(0.1, env, ON, null);
    press(s, "radio.com_swap");
    ({ o } = run(s, 3, env));
    assert.equal(o.radio.com1.act, P.v("sys.com_default_mhz")[1]);
  });

  test(`VOL/SQ and VOL/ID knobs ${where}`, () => {
    const r = mk();
    let o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.com1.vol, P.v("av.com_vol_default"));
    assert.equal(o.radio.nav1.vol, P.v("av.nav_vol_default"));
    r.input("turn", "radio.com_vol", 2);
    r.input("turn", "radio.nav_vol", -1);
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.com1.vol, r3(P.v("av.com_vol_default") + 2 * P.v("av.vol_step")));
    assert.equal(o.radio.nav1.vol, r3(P.v("av.nav_vol_default") - P.v("av.vol_step")));
    r.input("set", "radio.com_vol", 7);
    r.input("set", "radio.nav_vol", -3);
    o = r.step(0.1, env, ON, null);
    assert.deepEqual([o.radio.com1.vol, o.radio.nav1.vol], [1, 0]);
    r.input("set", "radio.nav_vol", 0.8);
    // COM VOL push: squelch off, hiss on the heard COM
    press(r, "radio.com_vol");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.com1.sq, true);
    assert.ok(o.sounds.some((s) => s.kind === "hiss" && s.on && s.com === "COM1" && s.vol === 1));
    assert.equal(o.audio.hiss.com1, 1);
    press(r, "radio.com_vol");
    o = r.step(0.1, env, ON, null);
    assert.ok(o.sounds.some((s) => s.kind === "hiss" && !s.on));
    // NAV VOL push: Morse ident of the tuned station (with the NAV1 audio key on)
    press(r, "audio.nav1");
    press(r, "radio.nav_vol");
    const { snd } = run(r, P.v("av.ident_period_s") * 2 + 0.5, env);
    const ids = snd.filter((s) => s.kind === "ident" && s.radio === "NAV1");
    const heard = createNav(world, avionics.av_nav).receiver(o.radio.nav1.act, [env.x_m, env.z_m], env.alt_ft, null).inRange;
    assert.equal(heard, env === FLY ? true : heard);
    if (heard) {
      assert.equal(ids.length, 3, "ident at once, then every av.ident_period_s");
      assert.equal(ids[0].ident, ils.ident);
      assert.equal(ids[0].morse, morseOf(ils.ident));
      assert.equal(ids[0].vol, 0.8);
      assert.equal(r.out.audio.ident.nav1.ident, ils.ident);
      press(r, "audio.nav1");
      const off = run(r, P.v("av.ident_period_s") + 0.5, env);
      assert.equal(off.snd.filter((s) => s.kind === "ident").length, 0, "NAV1 audio key off: no ident");
    } else {
      assert.equal(ids.length, 0, "no ident from a station out of range");
    }
    r.input("set", "radio.nav_vol", 0.8);
    const far = run(r, P.v("av.ident_period_s") + 0.5, { x_m: 400000, z_m: 400000, alt_ft: 600, gs_kt: 0, trk_deg: 0 });
    assert.equal(far.snd.filter((s) => s.kind === "ident").length, 0, "no ident from a station out of range");
    assert.equal(morseOf("XDR"), "-..- -.. .-.");
  });

  test(`audio panel keys and lamps ${where}`, () => {
    const r = mk();
    let o = r.step(0.1, env, ON, null);
    assert.equal(o.audio.mic, "COM1");
    assert.equal(o.lamps.aud_com1, true);
    r.input("set", "audio.mic", "COM2");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.audio.mic, "COM2");
    assert.deepEqual([o.lamps.aud_com2, o.lamps.aud_com1 || false], [true, false]);
    assert.deepEqual([o.audio.monitor.com1, o.audio.monitor.com2], [false, true]);
    press(r, "audio.com1");
    o = r.step(0.1, env, ON, null);
    assert.deepEqual([o.audio.monitor.com1, o.lamps.aud_com1_rx], [true, true], "COM1 receive only");
    press(r, "audio.com1_mic");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.audio.mic, "COM1");
    for (const [k, lamp, mon] of [["audio.nav1", "aud_nav1", "nav1"], ["audio.nav2", "aud_nav2", "nav2"], ["audio.dme", "aud_dme", "dme"], ["audio.mkr", "aud_mkr", "mkr"]]) {
      press(r, k);
      o = r.step(0.1, env, ON, null);
      assert.equal(o.lamps[lamp], true, k);
      assert.equal(o.audio.monitor[mon], true, k);
      r.input("set", k, "OFF");
      o = r.step(0.1, env, ON, null);
      assert.equal(o.lamps[lamp], undefined, k);
    }
    for (const [k, lamp] of [["audio.spkr", "aud_spkr"], ["audio.pilot", "aud_pilot"], ["audio.coplt", "aud_coplt"], ["audio.pa", "aud_pa"]]) {
      r.input("set", k, "ON");
      o = r.step(0.1, env, ON, null);
      assert.equal(o.lamps[lamp], true, k);
      press(r, k);
      o = r.step(0.1, env, ON, null);
      assert.equal(o.lamps[lamp], undefined, k);
    }
    r.input("set", "audio.aux", "PLUGGED");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.audio.music, true);
    // audio panel off: fail-safe COM1 on the pilot headset, keys ignored
    r.input("set", "audio.mic", "COM2");
    o = r.step(0.1, env, { ...ON, audio: false }, null);
    assert.equal(o.audio.failsafe, true);
    assert.equal(o.audio.mic, "COM1");
    assert.deepEqual([o.audio.monitor.com1, o.audio.monitor.com2], [true, false]);
    assert.deepEqual(o.lamps, {});
    r.input("set", "audio.mic", "COM1");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.audio.mic, "COM2", "keys pressed without power do nothing");
  });

  test(`receive, transmit, speaker and stuck microphone ${where}`, () => {
    const r = mk();
    r.step(0.1, env, ON, null);
    const c1 = r.out.radio.com1.act;
    const c2 = r.out.radio.com2.act;
    const msgs = [{ mhz: c1, text: "BIRJIS ONE TWO, TAXI VIA ALPHA", t: 1 }, { mhz: c2, text: "TRAFFIC CALL", t: 1, dur_s: 4 }, { mhz: 133.0, text: "OTHER", t: 1 }];
    let o = r.step(0.1, { ...env, radioMessages: msgs }, ON, null);
    const rx = o.sounds.filter((s) => s.kind === "rx");
    assert.equal(rx.length, 2, "the untuned frequency is not received");
    assert.ok(rx.find((s) => s.text.startsWith("BIRJIS")).heard);
    assert.equal(rx.find((s) => s.text === "TRAFFIC CALL").heard, false, "COM2 not selected");
    assert.deepEqual([o.radio.rx.com1, o.radio.rx.com2], [true, true]);
    assert.equal(o.audio.heard.length, 1);
    const dur = Math.min(Math.max(msgs[0].text.length * P.v("av.msg_dur_s")[0], P.v("av.msg_dur_s")[1]), P.v("av.msg_dur_s")[2]);
    ({ o } = run(r, dur + 0.2, { ...env, radioMessages: msgs }));
    assert.equal(o.radio.rx.com1, false, "reception ends after its duration");
    assert.equal(o.radio.rx.com2, true, "the COM2 message lasts its dur_s");
    ({ o } = run(r, 4 - dur, { ...env, radioMessages: msgs }));
    assert.equal(o.radio.rx.com2, false);
    // the same listed message is not received twice
    ({ o } = run(r, 1, { ...env, radioMessages: msgs }));
    assert.equal(o.radio.rx.com1, false);
    // transmit on the MIC COM; the speaker is muted while the PTT is held (CRG p18)
    r.input("set", "audio.spkr", "ON");
    r.input("press", "radio.ptt");
    o = r.step(0.1, env, ON, null);
    assert.deepEqual(o.radio.tx, { on: true, com: "COM1", mhz: c1 });
    assert.equal(o.radio.com1.tx, true);
    assert.equal(o.audio.spkr.muted, true);
    assert.ok(o.sounds.some((s) => s.kind === "tx" && s.on));
    o = r.step(0.1, { ...env, radioMessages: [{ mhz: c1, text: "BLOCKED", t: 9 }] }, ON, null);
    assert.equal(o.radio.rx.com1, false, "no reception on the transmitting COM");
    r.input("release", "radio.ptt");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.tx.on, false);
    assert.equal(o.audio.spkr.muted, false);
    // hand microphone on COM2
    r.input("set", "audio.mic", "COM2");
    r.input("set", "radio.ptt_hand", true);
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.tx.com, "COM2");
    // stuck: message "COM2 PTT" and the transmitter stops (CRG p129)
    ({ o } = run(r, P.v("av.ptt_stuck_s"), env));
    assert.ok(o.radio.msgs.includes("COM2 PTT"));
    assert.equal(o.radio.tx.on, false);
    r.input("set", "radio.ptt_hand", false);
    o = r.step(0.1, env, ON, null);
    assert.deepEqual(o.radio.msgs, []);
    r.input("press", "radio.ptt");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.tx.on, true, "transmits again after release");
    r.input("release", "radio.ptt");
    // COM off: no transmit
    r.input("press", "radio.ptt");
    o = r.step(0.1, env, { ...ON, com2: false }, null);
    assert.equal(o.radio.tx.on, false);
    r.input("release", "radio.ptt");
  });

  test(`PA: no COM selected, PA lamp flashes about once a second while talking ${where}`, () => {
    const r = mk();
    r.step(0.1, env, ON, null);
    press(r, "audio.pa");
    let o = r.step(0.1, env, ON, null);
    assert.equal(o.audio.mic, null);
    assert.equal(o.radio.com1.mic, false);
    assert.equal(o.audio.monitor.com1, true, "the previous MIC COM is still heard");
    r.input("press", "radio.ptt");
    const T = P.v("av.pa_flash_s");
    const lit = [];
    for (let i = 0; i < Math.round((2 * T) / 0.1); i++) { o = r.step(0.1, env, ON, null); lit.push(!!o.lamps.aud_pa); }
    assert.equal(o.radio.tx.on, false, "PA does not transmit");
    assert.equal(o.radio.pa_talk, true);
    assert.ok(lit.includes(true) && lit.includes(false));
    const half = Math.round(T / 2 / 0.1);
    assert.ok(lit.slice(0, half - 1).every(Boolean));
    assert.ok(lit.slice(half, 2 * half - 1).every((x) => !x));
    r.input("release", "radio.ptt");
    press(r, "audio.com2_mic");
    o = r.step(0.1, env, ON, null);
    assert.deepEqual([o.audio.pa, o.audio.mic], [false, "COM2"], "a COM MIC key leaves PA");
  });

  test(`intercom isolation table (CRG p18) ${where}`, () => {
    const r = mk();
    r.step(0.1, env, ON, null);
    const table = [
      [false, false, "ALL", { copilot: true, passengers: true, music: true }],
      [true, false, "PILOT", { copilot: false, passengers: false, music: false }],
      [false, true, "COPILOT", { copilot: false, passengers: true, music: true }],
      [true, true, "CREW", { copilot: true, passengers: false, music: false }],
    ];
    r.input("set", "audio.aux", "PLUGGED");
    for (const [pilot, coplt, iso, hears] of table) {
      r.input("set", "audio.pilot", pilot ? "ON" : "OFF");
      r.input("set", "audio.coplt", coplt ? "ON" : "OFF");
      const o = r.step(0.1, { ...env, radioMessages: [{ mhz: r.out.radio.com1.act, text: `ISO ${iso}`, t: iso }] }, ON, null);
      assert.equal(o.audio.iso, iso);
      assert.equal(o.audio.pilotHears.radios, true, "radios are always heard");
      assert.equal(o.audio.pilotHears.copilot, hears.copilot, iso);
      assert.equal(o.audio.pilotHears.passengers, hears.passengers, iso);
      assert.equal(o.audio.pilotHears.music, hears.music, iso);
      assert.equal(o.audio.instructorHeard, hears.copilot, "the instructor sits in the copilot seat");
      assert.ok(o.sounds.some((s) => s.kind === "rx" && s.heard), `radio heard under ${iso}`);
      assert.equal(o.audio.music, false, "music muted during radio traffic");
      run(r, 30, env);
      assert.equal(r.out.audio.music, hears.music, iso);
    }
  });

  test(`clearance recorder: COM MIC audio only, PLAY latest then previous, MKR/MUTE stops (CRG p17) ${where}`, () => {
    const r = mk();
    r.step(0.1, env, ON, null);
    const c1 = r.out.radio.com1.act;
    const c2 = r.out.radio.com2.act;
    press(r, "audio.com2");
    for (const [i, mhz] of [[1, c1], [2, c2], [3, c1], [4, c1]]) run(r, 3, { ...env, radioMessages: [{ mhz, text: `MSG ${i}`, t: i, dur_s: 2 }] });
    let o = r.step(0.1, env, ON, null);
    assert.deepEqual(o.audio.recorder.map((b) => b.text), ["MSG 1", "MSG 3", "MSG 4"], "COM2 (receive only) not recorded");
    press(r, "audio.play");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.audio.play.text, "MSG 4");
    assert.equal(o.lamps.aud_play, true);
    press(r, "audio.play");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.audio.play.text, "MSG 3", "PLAY during play: the block before");
    press(r, "audio.mkr");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.audio.play.on, false, "MKR/MUTE stops play");
    assert.equal(o.audio.monitor.mkr, false, "and does not toggle the marker audio");
    press(r, "audio.play");
    ({ o } = run(r, 2.2, env));
    assert.equal(o.audio.play.on, false, "the block plays to its end, then normal audio");
    // blocks are trimmed to av.rec_blocks and av.rec_total_s
    const n = P.v("av.rec_blocks");
    for (let i = 0; i < n + 3; i++) r.step(0.1, { ...env, radioMessages: [{ mhz: c1, text: `B${i}`, t: 100 + i, dur_s: 1 }] }, ON, null);
    o = r.step(0.1, env, ON, null);
    assert.equal(o.audio.recorder.length, n);
    assert.equal(o.audio.recorder[n - 1].text, `B${n + 2}`);
    r.step(0.1, { ...env, radioMessages: [{ mhz: c1, text: "LONG", t: 500, dur_s: P.v("av.rec_total_s") - 0.5 }] }, ON, null);
    o = r.step(0.1, env, ON, null);
    assert.ok(o.audio.recorder.reduce((a, b) => a + b.dur_s, 0) <= P.v("av.rec_total_s"));
    assert.equal(o.audio.recorder[o.audio.recorder.length - 1].text, "LONG");
  });

  test(`GDU tuning requests and the CDI tuning box ${where}`, () => {
    const r = mk();
    r.step(0.1, env, ON, null);
    let o = r.step(0.1, env, ON, { radioTuneRequest: { radio: "COM1", mhz: 119.1, field: "active", seq: 1 } });
    assert.equal(o.radio.com1.act, 119.1);
    r.input("turn", "radio.com_outer", 1);
    r.input("press", "radio.com_swap");
    r.input("release", "radio.com_swap");
    o = r.step(0.1, env, ON, { radioTuneRequest: { radio: "COM1", mhz: 119.1, field: "active", seq: 1 } });
    assert.notEqual(o.radio.com1.act, 119.1, "the same request is applied once");
    o = r.step(0.1, env, ON, { comLoadRequest: { mhz: 124.5, seq: 7 } });
    assert.equal(o.radio.com1.stby, 124.5, "NRST/ENT: standby of the boxed COM (CRG p17)");
    r.input("set", "audio.mic", "COM2");
    o = r.step(0.1, env, ON, { comLoadRequest: { mhz: 127.25, target: "mic", seq: 8 } });
    assert.equal(o.radio.com2.stby, 127.25);
    // NAV: active or standby depending on the CDI (CRG p17)
    o = r.step(0.1, env, ON, { cdi: "GPS", radioTuneRequest: { radio: "NAV1", mhz: 111.3, field: "auto", seq: 2 } });
    assert.equal(o.radio.nav1.act, 111.3);
    o = r.step(0.1, env, ON, { cdi: "NAV1", radioTuneRequest: { radio: "NAV1", mhz: 109.9, field: "auto", seq: 3 } });
    assert.equal(o.radio.nav1.stby, 109.9);
    assert.equal(o.radio.nav1.act, 111.3);
    o = r.step(0.1, env, ON, { cdi: "NAV2" });
    assert.equal(o.radio.tune.nav, "NAV2", "the CDI softkey moves the NAV tuning box (CRG p1)");
    o = r.step(0.1, env, ON, { cdi: "NAV2", radioTuneRequest: { radio: "COM1", mhz: 200, seq: 4 } });
    assert.ok(o.radio.com1.act !== 200 && o.radio.com1.stby !== 200, "out of band: ignored");
    // the request list of sim/avionics.js (out.requests, out.nav.cdi, out.nav.dme)
    const gdu = {
      requests: [{ n: 5, kind: "radio_box", radio: "nav1" }, { n: 6, kind: "radio_freq", radio: "nav2", field: "standby", mhz: 116.4 },
        { n: 7, kind: "com_load", radio: "com2", field: "standby", mhz: 121.85 }, { n: 8, kind: "baro", inhg: 29.92 }],
      nav: { cdi: { source: "NAV2" }, dme: { src: "NAV2" } },
    };
    o = r.step(0.1, env, ON, gdu);
    assert.equal(o.radio.tune.nav, "NAV1", "radio_box request");
    assert.equal(o.radio.nav2.stby, 116.4);
    assert.equal(o.radio.com2.stby, 121.85);
    assert.equal(o.dme.src, "NAV2");
    assert.equal(o.radio.nav2.active, o.radio.nav2.act, "active alias read by the GDU (env.radio)");
    r.input("turn", "radio.nav_inner", 1);
    r.input("press", "radio.nav_inner");
    o = r.step(0.1, env, ON, gdu);
    assert.equal(o.radio.tune.nav, "NAV2", "the same request list is not applied twice");
  });

  test(`tuning failure and dual display failure: 121.500 (CRG p109) ${where}`, () => {
    const r = mk();
    r.step(0.1, env, ON, null);
    assert.equal(r.input("fail", "com2_tune", true), true);
    let o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.com2.act, P.v("av.com_emergency_mhz"));
    assert.equal(o.radio.com2.fail, true);
    press(r, "radio.com_inner");
    r.input("turn", "radio.com_inner", 3);
    press(r, "radio.com_swap");
    o = r.step(0.1, env, ON, null);
    assert.equal(o.radio.com2.act, P.v("av.com_emergency_mhz"), "tuning locked");
    const d = mk();
    d.step(0.1, env, ON, null);
    o = d.step(0.1, env, { ...ON, pfd: false, mfd: false }, null);
    assert.equal(o.radio.com1.act, P.v("av.com_emergency_mhz"));
    assert.equal(o.radio.dual121, true);
    assert.equal(o.audio.monitor.com1, true);
  });
}

test("marker beacons: O then M, lights always, tone with MKR on, MKR/MUTE mutes the tone", () => {
  const r = mk();
  const over = (m, alt = 2000) => ({ x_m: m.pos[0], z_m: m.pos[1], alt_ft: alt, gs_kt: 90, trk_deg: 270 });
  let o = r.step(0.1, over(om), ON, null);
  assert.equal(o.markers, "O");
  assert.ok(o.sounds.some((s) => s.kind === "marker" && s.which === "O" && s.heard === false));
  assert.equal(o.audio.markerTone, null, "MKR audio off: light only");
  r.step(0.1, FLY, ON, null);
  press(r, "audio.mkr");
  o = r.step(0.1, over(om), ON, null);
  assert.ok(o.sounds.some((s) => s.kind === "marker" && s.which === "O" && s.heard === true));
  assert.equal(o.audio.markerTone, "O");
  press(r, "audio.mkr");
  o = r.step(0.1, over(om), ON, null);
  assert.equal(o.audio.markerTone, null, "muted");
  assert.equal(o.audio.monitor.mkr, true, "the marker audio stays selected");
  o = r.step(0.1, over(mm, 800), ON, null);
  assert.equal(o.markers, "M");
  assert.equal(o.audio.markerTone, "M", "the next beacon is heard again");
  o = r.step(0.1, PARK, ON, null);
  assert.equal(o.markers, null);
  assert.equal(r.step(0.1, over(om), { ...ON, audio: false }, null).markers, null, "receiver in the audio panel");
});

test("DME: distance, ground speed and time from the NAV radio it follows; DME audio ident", () => {
  const r = mk();
  let o = r.step(0.1, FLY, ON, null);
  assert.equal(o.dme.src, "NAV1");
  assert.equal(o.dme.ident, ils.ident);
  assert.ok(o.dme.inRange);
  const nav = createNav(world, avionics.av_nav);
  const ref = nav.dme(ils.ident, [FLY.x_m, FLY.z_m], FLY.gs_kt, FLY.trk_deg, FLY.alt_ft);
  assert.ok(Math.abs(o.dme.nm - ref.nm) < 1e-9 && Math.abs(o.dme.gs_kt - ref.gs_kt) < 1e-9 && Math.abs(o.dme.min - ref.min) < 1e-9);
  o = r.step(0.1, FLY, ON, { dmeSource: "NAV2" });
  assert.equal(o.dme.src, "NAV2");
  assert.equal(o.dme.ident, vor.ident);
  press(r, "radio.dme_src");
  o = r.step(0.1, FLY, ON, null);
  assert.equal(o.dme.src, "NAV1");
  press(r, "audio.dme");
  const { snd } = run(r, 0.5, FLY);
  const id = snd.find((s) => s.kind === "ident" && s.radio === "DME");
  assert.ok(id && id.ident === ils.ident && id.morse === morseOf(ils.ident));
  o = r.step(0.1, FLY, { ...ON, dme: false }, null);
  assert.equal(o.dme.inRange, false);
  assert.equal(o.dme.powered, false);
});

test("ELT on 121.500: heard on a COM tuned to it", () => {
  const r = mk();
  r.step(0.1, FLY, ON, null);
  let o = r.step(0.1, { ...FLY, eltTransmitting: true }, ON, null);
  assert.equal(o.audio.elt.heard, false);
  r.input("turn", "radio.com_outer", 0);
  r.step(0.1, FLY, ON, { radioTuneRequest: { radio: "COM1", mhz: P.v("av.com_emergency_mhz"), field: "active", seq: 1 } });
  o = r.step(0.1, { ...FLY, eltTransmitting: true }, ON, null);
  assert.equal(o.audio.elt.heard, true);
  assert.ok(o.sounds.some((s) => s.kind === "elt" && s.on && s.com === "COM1"));
  o = r.step(0.1, FLY, ON, null);
  assert.ok(o.sounds.some((s) => s.kind === "elt" && !s.on));
});

test("serialize/restore and determinism", () => {
  const script = (r, from, to) => {
    const outs = [];
    for (let i = from; i < to; i++) {
      if (i === 2) { r.input("turn", "radio.com_inner", 3); press(r, "audio.nav1"); press(r, "radio.nav_vol"); press(r, "audio.mkr"); }
      if (i === 5) r.input("press", "radio.ptt");
      if (i === 9) r.input("release", "radio.ptt");
      if (i === 30) press(r, "audio.play");
      const env = { x_m: 12000 - i * 46, z_m: 0, alt_ft: 2600 - i * 7, gs_kt: 90, trk_deg: 270, radioMessages: i > 10 && i < 40 ? [{ mhz: 120.15, text: "WIND 270 AT 8", t: 11 }] : [] };
      outs.push(JSON.stringify(r.step(0.1, env, ON, null)));
    }
    return outs;
  };
  assert.deepEqual(script(mk(), 0, 80), script(mk(), 0, 80));
  const a = mk();
  script(a, 0, 20);
  const saved = JSON.parse(JSON.stringify(a.serialize()));
  const rest = script(a, 20, 80);
  const b = mk();
  b.restore(saved);
  assert.deepEqual(script(b, 20, 80), rest);
  assert.throws(() => b.restore({}));
});
