// Radio calls (Phase 6, M8; decisions ق167, ق168): sim/radio_calls.js (the spoken values by AIM chapter 4, the fields' stations, the
// taxi route, the calls of a field, the calls made with the real radios of sim/radios.js deciding what is heard), the page's card
// (site/v2/flight/radio_view.js), the value rows, and the paid words' coverage (content/c172/cockpit-modes.json flight_radio: read
// here for its keys, slots and rules only; no paid text is copied into this file).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  CALLS, CALL_IDS, REPLIES, REPLY_IDS, SLOTS, CALLSIGN, LOG_N, spellDigits, spellFreq, spellLetters, spellRunway, spellWind, spellCallsign,
  fieldOf, runwayInUse, stationsOf, taxiRoute, placeOf, callsAt, slotsOf, callSlots, replySlots, slotsArOf, callSlotsAr, replySlotsAr, fill, slotsIn, createRadioCalls,
} from "../../sim/radio_calls.js";
import { radioCardHTML, radioLogHTML, sayText, WHY_AR } from "../../site/v2/flight/radio_view.js";
import { createRadios } from "../../sim/radios.js";
import { createNav } from "../../sim/nav.js";
import { makeParams } from "../../sim/params.js";
import { homeEnd } from "../../site/v2/flight/freeflight.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const VALUES = J("data/c172s-training-values.json"), WORLD = J("data/world.json"), AVIONICS = J("data/avionics.json");
const P = makeParams(VALUES);
const AR = /[\u0600-\u06FF]/;
const [SDR, NKL, JBL] = ["XSDR", "XNKL", "XJBL"].map((id) => WORLD.airports.find((a) => a.ident === id));
const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'\\])\/\/.*$/gm, "$1");
const ON = { com1: true, com2: true, nav1: true, nav2: true, audio: true, dme: true, pfd: true, mfd: true };

test("the spoken values: digits one by one, niner, «point» in a frequency, the phonetic alphabet, runways, wind, the call sign (AIM 4-2-4, 4-2-7, 4-2-8, 4-2-10, 4-2-11)", () => {
  assert.equal(spellDigits("0129"), "zero one two niner");
  assert.equal(spellFreq(121.85), "one two one point eight five");
  assert.equal(spellFreq(118.5), "one one eight point five");
  assert.equal(spellFreq(122.725), "one two two point seven two five");
  assert.equal(spellRunway("09"), "zero niner"); assert.equal(spellRunway("27"), "two seven"); assert.equal(spellRunway("18L"), "one eight left");
  assert.equal(spellLetters("A3"), "Alfa three"); assert.equal(spellLetters("XBJ"), "X-ray Bravo Juliett");
  assert.equal(spellWind(null, 0), "calm"); assert.equal(spellWind(270, 0.2), "calm"); assert.equal(spellWind(268, 10), "two seven zero at one zero"); assert.equal(spellWind(4, 7), "three six zero at seven");
  assert.equal(spellCallsign(), `${CALLSIGN.type} X-ray Bravo Juliett`);
  for (const bad of [() => spellDigits("1a"), () => spellRunway("A"), () => spellLetters("A-1"), () => spellFreq("x")]) assert.throws(bad);
  // every frequency, runway end and taxiway of the world is spoken without a digit
  for (const a of WORLD.airports) {
    for (const f of a.freqs) assert.ok(!/\d/.test(spellFreq(f.mhz)) && / point /.test(spellFreq(f.mhz)), `${a.ident} ${f.type}`);
    for (const r of a.runways) for (const e of r.ends) assert.ok(!/\d/.test(spellRunway(e.id)), `${a.ident} ${e.id}`);
    for (const t of a.taxiways) assert.ok(!/\d/.test(spellLetters(t.id)), `${a.ident} ${t.id}`);
  }
});

test("the fields: the nearest airport, its stations (a tower open or closed, the CTAF, a unicom), the runway in use, the taxi route, where the aircraft is", () => {
  assert.equal(fieldOf(WORLD, -60, 215).ident, "XSDR"); assert.equal(fieldOf(WORLD, NKL.pos[0] + 500, NKL.pos[1]).ident, "XNKL"); assert.equal(fieldOf(WORLD, JBL.pos[0], JBL.pos[1] - 900).ident, "XJBL");
  const so = stationsOf(SDR), sc = stationsOf(SDR, { towerOpen: false }), sn = stationsOf(NKL), sj = stationsOf(JBL);
  const f = (a, t) => a.freqs.find((x) => x.type === t).mhz;
  assert.deepEqual([so.kind, so.gnd.mhz, so.twr.mhz, so.ctaf, so.unicom], ["towered", f(SDR, "GND"), f(SDR, "TWR"), null, null]);
  assert.deepEqual([so.gnd.name_en, so.twr.name_en], ["Sidra Ground", "Sidra Tower"]);
  // AIM 4-1-9: a closed tower → self-announce on the CTAF; the game's CTAF of the training field is its tower frequency (ق168)
  assert.deepEqual([sc.kind, sc.ctaf.mhz, sc.ctaf.name_en, sc.gnd, sc.twr, sc.unicom], ["ctaf", f(SDR, "TWR"), "Sidra traffic", null, null, null]);
  assert.deepEqual([sn.kind, sn.ctaf.mhz, sn.ctaf.name_en, sn.unicom.mhz, sn.unicom.name_en], ["ctaf", f(NKL, "CTAF"), "Nakheel traffic", f(NKL, "CTAF"), "Nakheel unicom"]);
  assert.deepEqual([sj.ctaf.mhz, sj.ctaf.name_en], [f(JBL, "CTAF"), "Jabal traffic"]);
  for (const s of [so.gnd, so.twr, sc.ctaf, sn.ctaf, sn.unicom]) assert.ok(AR.test(s.name_ar), s.name_en);
  // the runway in use: the free flight's rule (its ILS end, else its first)
  assert.equal(runwayInUse(WORLD, SDR), homeEnd(WORLD).rwy);
  assert.equal(runwayInUse(WORLD, NKL), NKL.runways[0].ends[0].id);
  // the taxi route: from the taxiway that touches the ramp to the hold-short taxiway of that end, each one touching the next
  for (const a of WORLD.airports) for (const e of a.runways.flatMap((r) => r.ends)) {
    const r = taxiRoute(a, e.id), hs = a.hold_short.find((h) => h.rwy === e.id) || a.hold_short.find((h) => h.rwy.split("/").includes(e.id));
    assert.ok(r.length >= 1 && r[r.length - 1] === hs.twy && r.every((id) => a.taxiways.some((t) => t.id === id)), `${a.ident} ${e.id}: ${r.join(" ")}`);
  }
  assert.deepEqual(taxiRoute(SDR, "27"), ["A2", "A", "A3"]); assert.deepEqual(taxiRoute(SDR, "09"), ["A2", "A", "A1"]);
  // where: a parking spot is on the ramp, a hold-short point is «holding», a threshold on the runway, the parallel taxiway a taxiway
  assert.equal(placeOf(SDR, SDR.parking[0].pos[0], SDR.parking[0].pos[1]), "ramp");
  for (const h of SDR.hold_short) assert.equal(placeOf(SDR, h.pos[0], h.pos[1]), "hold");
  for (const e of SDR.runways[0].ends) assert.equal(placeOf(SDR, e.thr[0], e.thr[1]), "runway");
  assert.equal(placeOf(SDR, 300, 120), "taxiway"); assert.equal(placeOf(SDR, 3000, 3000), "away");
});

test("the calls of a field, their slots and answers; the words filled (AIM 4-1-9: the airport's name first and last on the CTAF)", () => {
  assert.deepEqual(callsAt({ apt: SDR }), ["taxi_req", "ready", "crosswind", "downwind", "base", "final", "clear_rwy"]);
  assert.deepEqual(callsAt({ apt: SDR, towerOpen: false }), ["ctaf_taxi", "ctaf_depart", "ctaf_downwind", "ctaf_base", "ctaf_final", "ctaf_clear"]);
  assert.deepEqual(callsAt({ apt: NKL }), ["ctaf_taxi", "unicom_req", "ctaf_depart", "ctaf_downwind", "ctaf_base", "ctaf_final", "ctaf_clear"]);
  assert.equal(CALL_IDS.length, 14); assert.equal(REPLY_IDS.length, 7);
  for (const [id, c] of Object.entries(CALLS)) {
    assert.ok(c.slots.every((k) => SLOTS.includes(k)) && (c.reply === null || REPLIES[c.reply]), id);
    assert.ok(AR.test(c.name_ar) && !AR.test(c.name_en), id);
    assert.equal(c.kind === "ctaf", ["ctaf", "unicom"].includes(c.to), id);
  }
  for (const [id, r] of Object.entries(REPLIES)) assert.ok(r.slots.every((k) => SLOTS.includes(k)), id);
  // every reply answers a call, every self-announce goes unanswered
  assert.deepEqual([...new Set(Object.values(CALLS).map((c) => c.reply).filter(Boolean))].sort(), REPLY_IDS.slice().sort());
  assert.ok(Object.entries(CALLS).filter(([, c]) => c.to === "ctaf").every(([, c]) => c.reply === null));
  // the slots at the parking spot of the training field
  const b = slotsOf({ world: WORLD, apt: SDR, x_m: SDR.parking[0].pos[0], z_m: SDR.parking[0].pos[1] });
  assert.deepEqual(callSlots("taxi_req", b), { station: "Sidra Ground", callsign: spellCallsign(), loc: "Main ramp" });
  assert.deepEqual(replySlots("taxi_clr", b), { callsign: spellCallsign(), station: "Sidra Ground", rwy: "two seven", route: "Alfa two, Alfa, Alfa three" });
  assert.deepEqual(replySlots("contact_gnd", b), { callsign: spellCallsign(), gnd_freq: "one two one point eight five" });
  const ar = slotsArOf(b, SDR, "ramp");
  assert.deepEqual(callSlotsAr("taxi_req", ar), { station: "أرضية السدرة", callsign: "Cessna XBJ", loc: "في ساحة الوقوف" });
  assert.deepEqual(replySlotsAr("taxi_clr", ar), { callsign: "Cessna XBJ", station: "أرضية السدرة", rwy: "27", route: "A2، A، A3" });
  assert.equal(replySlotsAr("contact_gnd", ar).gnd_freq, "121.85");
  // at the hold-short line: «holding short runway two seven at Alfa three»
  const h = SDR.hold_short.find((x) => x.rwy === "27"), bh = slotsOf({ world: WORLD, apt: SDR, x_m: h.pos[0], z_m: h.pos[1] });
  assert.equal(callSlots("ctaf_taxi", bh).loc, "holding short runway two seven at Alfa three");
  assert.equal(callSlots("clear_rwy", bh).twy, "Alfa three");
  // fill: every slot replaced; an unknown slot or a missing value throws
  assert.equal(fill("{field} traffic, {callsign}, {field}.", { field: "Nakheel", callsign: "C" }), "Nakheel traffic, C, Nakheel.");
  assert.throws(() => fill("{nope}", {}), /unknown slot/); assert.throws(() => fill("{rwy}", {}), /no value/);
  assert.deepEqual(slotsIn("{b} {a} {b}"), ["a", "b"]);
});

// the radios as the page has them: COM1 on act/stby, the audio panel on; the page's frame: the call's update, the replies into the
// radios' env, the heard list back
function rig({ com1 = [118.5, 121.85], at = SDR.hold_short.find((x) => x.rwy === "27").pos, towerOpen = true, pwr = ON } = {}) {
  const nav = createNav(WORLD, AVIONICS.av_nav);
  const radios = createRadios(P, { data: AVIONICS, world: WORLD, nav, init: { com1 } });
  const rc = createRadioCalls({ world: WORLD, P });
  const env = { x_m: at[0], z_m: at[1], alt_ft: SDR.elev_ft, gs_kt: 0, trk_deg: 0 };
  rc.setContext({ x_m: at[0], z_m: at[1], onGround: true, towerOpen });
  const R = { t: 0, radios, rc, ptt: false, pwr, o: radios.step(0.05, { ...env, radioMessages: [] }, pwr, null), heard: [] };
  R.step = (s, dt = 0.05) => {
    for (let i = 0; i < Math.round(s / dt); i++) {
      rc.heard(R.o.audio.heard, R.t);
      rc.update(R.t, { ptt: R.ptt, tx: R.o.radio.tx, com: R.o.radio.com1 });
      const msgs = rc.messages(R.t, (d) => `reply ${d.id} ${d.n}`);
      R.t += dt;
      R.o = radios.step(dt, { ...env, radioMessages: msgs }, R.pwr, null);
      for (const h of R.o.audio.heard) R.heard.push(h.text);
    }
    return R;
  };
  R.press = () => { radios.input("press", "radio.ptt"); R.ptt = true; return R; };
  R.release = () => { radios.input("release", "radio.ptt"); R.ptt = false; return R; };
  return R;
}

test("a call heard: the real PTT on the tower's frequency, the reply after game.radio.reply_s on the same frequency, heard on the COM", () => {
  const R = rig(); R.rc.select("ready");
  R.press().step(1.6);
  assert.equal(R.o.radio.tx.on, true); assert.equal(R.o.radio.tx.mhz, 118.5);
  R.release().step(0.1);
  const ev = R.rc.events();
  const call = ev.find((e) => e.kind === "radio_call");
  assert.deepEqual([call.id, call.heard, call.why, call.mhz, call.to], ["ready", true, "ok", 118.5, "twr"]);
  assert.ok(Math.abs(call.dur_s - 1.6) < 0.11, `held ${call.dur_s} s`);
  const due = R.rc.state().due[0];
  assert.deepEqual([due.id, due.call, due.mhz], ["takeoff_clr", "ready", 118.5]);
  assert.ok(Math.abs(due.t - (call.t + P.v("game.radio.reply_s"))) < 1e-9);
  R.step(P.v("game.radio.reply_s") + 3);
  const ev2 = R.rc.events(), h = ev2.find((e) => e.kind === "radio_heard");
  assert.ok(h && h.id === "takeoff_clr" && h.com === "COM1", JSON.stringify(ev2));
  assert.ok(R.heard.some((t) => t === `reply takeoff_clr ${due.n}`), "the radios carried the reply's words on COM1");
  const log = R.rc.log();
  assert.deepEqual(log.map((e) => [e.dir, e.id, e.heard, e.why]), [["tx", "ready", true, "ok"], ["rx", "takeoff_clr", true, "ok"]]);
  assert.deepEqual(log[1].slots, { callsign: spellCallsign(), rwy: "two seven" });
  assert.equal(R.rc.state().due.length, 0, "the reply leaves the list once played");
  assert.equal(R.rc.suggest(), "crosswind", "next: the pattern's first leg");
});

test("a call not heard: the wrong frequency, no power, a short press, no call chosen; a reply the COM is not tuned to", () => {
  // the ground's frequency while calling the tower: transmitted, not heard, no reply
  let R = rig({ com1: [121.85, 118.5] }); R.rc.select("ready");
  R.press().step(1.5).release().step(P.v("game.radio.reply_s") + 3);
  let c = R.rc.events().find((e) => e.kind === "radio_call");
  assert.deepEqual([c.heard, c.why, c.mhz], [false, "wrong_freq", 121.85]);
  assert.equal(R.rc.state().due.length, 0); assert.equal(R.heard.length, 0);
  // no power: the PTT held, nothing transmitted
  R = rig({ pwr: { ...ON, com1: false, com2: false, audio: false } }); R.rc.select("ready");
  R.press().step(1.5);
  assert.equal(R.o.radio.tx.on, false);
  R.release().step(0.1);
  c = R.rc.events().find((e) => e.kind === "radio_call");
  assert.deepEqual([c.heard, c.why], [false, "no_power"]);
  // a press shorter than game.radio.ptt_min_s
  R = rig(); R.rc.select("ready");
  R.press().step(Math.max(0.05, P.v("game.radio.ptt_min_s") - 0.3)).release().step(0.1);
  assert.equal(R.rc.events().find((e) => e.kind === "radio_call").why, "short");
  // a tap: the key down for one frame, released before the radios transmitted: «short», not «no_tx»
  R = rig(); R.rc.select("ready");
  R.rc.update(R.t, { ptt: true, tx: { on: false }, com: { powered: true } }); R.rc.update(R.t + 1 / 60, { ptt: false, tx: { on: false }, com: { powered: true } });
  assert.deepEqual(R.rc.events().filter((e) => e.kind === "radio_call").map((e) => [e.why, e.heard]), [["short", false]]);
  // no call chosen: a click on the frequency
  R = rig(); R.press().step(1.5).release().step(0.1);
  assert.equal(R.rc.events().find((e) => e.kind === "radio_call").why, "no_call");
  // heard, then the COM swapped to the ground before the answer: the reply goes out unheard (radio_missed)
  R = rig(); R.rc.select("ready");
  R.press().step(1.5).release().step(0.1);
  R.radios.input("press", "radio.com_swap"); R.radios.input("release", "radio.com_swap");
  R.step(P.v("game.radio.reply_s") + 6);
  const ev = R.rc.events();
  assert.ok(ev.some((e) => e.kind === "radio_missed" && e.id === "takeoff_clr") && !ev.some((e) => e.kind === "radio_heard"), JSON.stringify(ev));
  assert.equal(R.rc.log().find((e) => e.dir === "rx").why, "not_heard");
});

test("the CTAF: a self-announce heard by nobody in particular gets no answer; the unicom answers; the closed tower's CTAF", () => {
  const at = NKL.hold_short[0].pos, ctaf = NKL.freqs.find((f) => f.type === "CTAF").mhz;
  let R = rig({ com1: [ctaf, 121.5], at });
  assert.deepEqual(R.rc.info().calls, callsAt({ apt: NKL }));
  R.rc.select("ctaf_taxi"); R.press().step(1.5).release().step(P.v("game.radio.reply_s") + 3);
  let ev = R.rc.events();
  assert.ok(ev.find((e) => e.kind === "radio_call").heard && !ev.some((e) => e.kind === "radio_heard") && !R.rc.state().due.length);
  R.rc.select("unicom_req"); R.press().step(2).release().step(P.v("game.radio.reply_s") + 4);
  ev = R.rc.events();
  assert.ok(ev.some((e) => e.kind === "radio_heard" && e.id === "unicom_adv"), JSON.stringify(ev));
  assert.equal(R.rc.log().find((e) => e.id === "unicom_adv").slots.wind, "calm");
  assert.equal(R.rc.suggest(), "ctaf_depart", "after the unicom (in place of the taxi call): departing");
  // the training field with its tower closed: the self-announce on the tower's frequency
  R = rig({ towerOpen: false });
  assert.equal(R.rc.info().kind, "ctaf");
  R.rc.select("ctaf_depart"); R.press().step(1.5).release().step(0.2);
  const c = R.rc.events().find((e) => e.kind === "radio_call");
  assert.deepEqual([c.heard, c.mhz, c.to], [true, 118.5, "ctaf"]);
  // a call of another field's kind is refused there
  R.rc.setContext({ x_m: 0, z_m: 0, onGround: true, towerOpen: true });
  assert.equal(R.rc.selected, null, "the CTAF call dropped when the tower opens");
});

test("the next call: the pattern's order, a ground call on the ground and an air call in the air; serialize and restore", () => {
  const rc = createRadioCalls({ world: WORLD, P });
  rc.setContext({ x_m: -60, z_m: 215, onGround: true });
  assert.equal(rc.suggest(), "taxi_req");
  rc.setContext({ x_m: 2000, z_m: 0, onGround: false });
  assert.equal(rc.suggest(), "crosswind", "airborne without a call yet: the first leg");
  const R = rig(); R.rc.select("ready"); R.press().step(1.5).release().step(0.1);
  R.rc.select("final"); R.press().step(1.5).release().step(0.1);
  assert.equal(R.rc.suggest(), "clear_rwy", "after final, on the ground: clear of the runway");
  const s = R.rc.serialize(), rc2 = createRadioCalls({ world: WORLD, P });
  assert.equal(rc2.restore(s), true);
  assert.deepEqual(rc2.log(), R.rc.log()); assert.equal(rc2.state().last, "final"); assert.deepEqual(rc2.state().due.map((d) => d.id), R.rc.state().due.map((d) => d.id));
  assert.equal(rc2.restore({ v: 9 }), false);
  assert.ok(R.rc.log().length <= LOG_N);
  assert.throws(() => R.rc.select("nope"), /unknown call/);
});

test("the value rows: game.radio.reply_s and game.radio.ptt_min_s are game values", () => {
  for (const id of ["game.radio.reply_s", "game.radio.ptt_min_s"]) {
    const r = VALUES.values.find((x) => x.id === id);
    assert.ok(r && r.source === "قيمة لعبة" && r.verified === false && r.unit === "s" && r.value > 0, id);
  }
  assert.ok(P.v("game.radio.ptt_min_s") < P.v("av.ptt_stuck_s"), "a call fits before the stuck-mic time");
});

test("the paid words: every call and reply has its English radio phrase, its Arabic meaning with the same slots, and why (keys only checked here)", () => {
  const M = J("content/c172/cockpit-modes.json"), FR = M.flight_radio;
  assert.ok(FR && FR.sources.some((s) => s.id === "AIM"), "flight_radio with its source");
  for (const [kind, ids, def] of [["calls", CALL_IDS, CALLS], ["replies", REPLY_IDS, REPLIES]]) {
    assert.deepEqual(Object.keys(FR[kind]).sort(), ids.slice().sort(), kind);
    for (const id of ids) {
      const T = FR[kind][id];
      for (const k of ["radio_tx_en", "radio_tx_ar", "radio_why_ar", "radio_why_en"]) assert.ok(typeof T[k] === "string" && T[k].length > 8, `${id}.${k}`);
      assert.ok(!AR.test(T.radio_tx_en) && !AR.test(T.radio_why_en) && AR.test(T.radio_tx_ar) && AR.test(T.radio_why_ar), `${id}: Arabic only in _ar`);
      for (const k of ["radio_tx_en", "radio_tx_ar", "radio_why_ar", "radio_why_en"]) assert.ok(!/\d/.test(T[k]), `${id}.${k}: no number (frequencies, runways, call signs are slots)`);
      assert.deepEqual(slotsIn(T.radio_tx_en), def[id].slots.slice().sort(), `${id}: the English uses exactly the slots`);
      assert.deepEqual(slotsIn(T.radio_tx_ar), def[id].slots.slice().sort(), `${id}: the Arabic uses the same slots`);
      assert.deepEqual(slotsIn(T.radio_why_ar).concat(slotsIn(T.radio_why_en)), [], `${id}: no slot in why`);
    }
  }
  // AIM 4-1-9: a self-announce starts and ends with the airport's name
  for (const id of CALL_IDS.filter((i) => CALLS[i].kind === "ctaf")) { const t = FR.calls[id].radio_tx_en; assert.ok(t.startsWith("{field}") && /\{field\}\.$/.test(t), id); }
  // every call filled at the fields, with real slots: no place left
  for (const [apt, towerOpen] of [[SDR, true], [SDR, false], [NKL, true], [JBL, true]]) {
    const b = slotsOf({ world: WORLD, apt, towerOpen });
    for (const id of callsAt({ apt, towerOpen })) {
      const en = fill(FR.calls[id].radio_tx_en, callSlots(id, b)); assert.ok(!/[{}]/.test(en) && !/\d/.test(en), `${apt.ident} ${id}`);
      const r = CALLS[id].reply; if (r) assert.ok(!/[{}]/.test(fill(FR.replies[r].radio_tx_en, replySlots(r, b))), `${apt.ident} ${r}`);
    }
  }
  assert.equal(FR.radio_intro_ar && AR.test(FR.radio_intro_ar) && typeof FR.radio_intro_en === "string" && !AR.test(FR.radio_intro_en), true);
  // served by GET /api/cockpit/1 only: the paid bundle's line, the leak tripwire's fields
  assert.match(fs.readFileSync(ROOT + "tools/pages/paid.mjs", "utf8"), /if \(ck\.flight_radio\) o\.flight_radio = ck\.flight_radio;/);
  const leak = fs.readFileSync(ROOT + "tests/lib/leak.cjs", "utf8");
  for (const k of ["radio_intro_ar", "radio_tx_ar", "radio_why_ar"]) assert.ok(leak.includes(`"${k}"`), `leak.cjs lists ${k}`);
  // the public code reads the fields only (t.radio_tx_en), never writes one as a key
  const TRIP = /(?<![.\w$])(["']?)(?:radio_(?:intro|tx|why)_(?:ar|en))\1\s*:/;
  for (const f of ["sim/radio_calls.js", "site/v2/flight/radio_view.js", "site/v2/flight/main.js"]) assert.ok(!TRIP.test(strip(fs.readFileSync(ROOT + f, "utf8"))), `${f}: no paid key written`);
});

test("the card: the field and the station, the COM's state, the calls with the next one, the phrase (ltr, English) and its meaning, the log", () => {
  const texts = { calls: {}, replies: {} };
  for (const id of CALL_IDS) texts.calls[id] = { radio_tx_en: CALLS[id].slots.map((k) => `<${k}> {${k}}`).join(" "), radio_tx_ar: CALLS[id].slots.map((k) => `قيمة {${k}}`).join(" "), radio_why_ar: "سبب تجريبي", radio_why_en: "Placeholder why" };
  for (const id of REPLY_IDS) texts.replies[id] = { radio_tx_en: REPLIES[id].slots.map((k) => `{${k}}`).join(" "), radio_tx_ar: REPLIES[id].slots.map((k) => `قيمة {${k}}`).join(" "), radio_why_ar: "سبب تجريبي", radio_why_en: "Placeholder why" };
  const R = rig(); R.rc.select("ready");
  const info = R.rc.info(), slots = R.rc.slotsOf("ready");
  const html = radioCardHTML({ info, texts, sel: "ready", next: "ready", slots, com: { name: "COM1", act: 118.5, powered: true }, towerOpen: true, result: "wrong_freq" });
  assert.match(html, /<p class="fl-radio-say" dir="ltr" lang="en">&lt;station&gt; Sidra Tower &lt;callsign&gt; Cessna X-ray Bravo Juliett &lt;rwy&gt; two seven<\/p>/, "the English escaped, filled");
  assert.match(html, /قيمة برج السدرة قيمة <bdi dir="ltr">Cessna XBJ<\/bdi> قيمة <bdi dir="ltr">27<\/bdi>/, "the Arabic with its Latin values isolated");
  assert.match(html, /data-rcom="ok"/); assert.match(html, /data-rcall="ready" aria-pressed="true" data-next=""/); assert.match(html, /data-rtower aria-pressed="true"/);
  assert.ok(html.includes(WHY_AR.wrong_freq)); assert.match(html, /<bdi dir="ltr">118\.50<\/bdi>/);
  assert.match(radioCardHTML({ info, texts, sel: "ready", slots, com: { name: "COM1", act: 121.85, powered: true } }), /data-rcom="other"/);
  assert.match(radioCardHTML({ info, texts, sel: "ready", slots, com: { name: "COM1", act: 118.5, powered: false } }), /data-rcom="off"/);
  assert.ok(radioCardHTML({ info, texts: null, sel: "ready", slots }).includes("نص هذا النداء غير متاح الآن."), "no paid words: the notice");
  assert.equal(sayText(texts, "call", "ready", slots).en, "<station> Sidra Tower <callsign> Cessna X-ray Bravo Juliett <rwy> two seven");
  // the log: newest first, the reply's words in ltr, a missed one says why
  R.press().step(1.5).release().step(P.v("game.radio.reply_s") + 3);
  const log = radioLogHTML(R.rc.log(), texts);
  assert.ok(log.indexOf('data-dir="rx"') < log.indexOf('data-dir="tx"'), "newest first");
  assert.match(log, /<span class="fl-radio-li-en" dir="ltr" lang="en">Cessna X-ray Bravo Juliett two seven<\/span>/);
  assert.match(radioLogHTML([]), /data-empty/);
  // logical CSS only for the card
  const css = fs.readFileSync(ROOT + "site/v2/flight/flight.css", "utf8").split("\n").filter((l) => /\.fl-radio/.test(l)).join("\n");
  assert.ok(css.length > 200 && !/(?:^|[\s;{])(?:left|right|margin-left|margin-right|padding-left|padding-right|text-align:\s*(?:left|right))\s*:/.test(css), "logical properties only");
  assert.ok(/\.fl-radio-ptt\{[^}]*min-block-size:\s*(4[4-9]|[5-9]\d)px/.test(css) && /\.fl-radio-call\{[^}]*min-block-size:\s*(4[4-9]|[5-9]\d)px/.test(css), "44 px targets");
});

test("purity: sim/radio_calls.js imports only sim/radios.js; radio_view.js only sim/radio_calls.js; no clock, randomness, DOM or three", () => {
  const src = strip(fs.readFileSync(ROOT + "sim/radio_calls.js", "utf8")), view = strip(fs.readFileSync(ROOT + "site/v2/flight/radio_view.js", "utf8"));
  assert.deepEqual([...src.matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]), ["./radios.js"]);
  assert.deepEqual([...view.matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]), ["../../../sim/radio_calls.js"]);
  for (const s of [src, view]) assert.ok(!/Date\.now|Math\.random|performance\.now|document\.|window\.|from "three"|THREE\./.test(s));   // "three" alone is a digit's word
});
