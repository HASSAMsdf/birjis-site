// node --test tests/sim/ : step B2, the avionics wired into sim/systems.js (docs/flight-contract.md, Phase 3b; decision 33).
// createSystems(P, { avionics, world }) makes one sim/avionics.js createAvionics: every routed input reaches it, its power is
// per unit from the buses and the named breakers (IM 7-46), and sys.out.radio/ap/nav/lamps are views of its out.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems, FAILURES, AV_FAILURES, PUSH } from "../../sim/systems.js";
import { softkeyLabel, stateOf, stateText } from "../../site/v2/flight/ui.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const C = J("data/cockpit-controls.json");
const AV = J("data/avionics.json");
const W = J("data/world.json");
const ROWS = C.controls;
const byId = new Map(ROWS.map((c) => [c.id, c]));
const HOME_APT = W.airports[0];
const HOME = HOME_APT.parking[0];
const CHK = { groups: [{ name: "NORMAL", lists: [{ name: "BEFORE TAKEOFF", items: ["Doors", "Flaps"] }] }] };
// parked at the home ramp (ISA-like numbers; only the systems read rho/oat), and in the air 15 km east of the field at 3000 ft
const PARKED = { tas_ms: 0, rho: 1.204, oat_c: 14, onGround: true, alt_ft: HOME_APT.elev_ft, hdg_deg: HOME.hdg, vs_fpm: 0, pitch_deg: 0, roll_deg: 0, x_m: HOME.pos[0], z_m: HOME.pos[1] };
const FLIGHT = { tas_ms: 110 * 0.514444, rho: 1.12, oat_c: 10, onGround: false, alt_ft: 3000, hdg_deg: 270, trk_deg: 270, gs_kt: 110, vs_fpm: 0, pitch_deg: 2, roll_deg: 0, x_m: 15000, z_m: 0 };
const UNITS = ["pfd", "mfd", "com1", "com2", "nav1", "nav2", "xpdr", "audio", "ap", "adc", "ahrs", "dme", "gps"];
const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const make = (o = {}) => createSystems(P, { controls: C, variant: "2017-2022", seed: 1, start: "cold", avionics: AV, world: W, checklists: CHK, ...o });
function run(sys, s, env = PARKED, dt = 1 / 60) {
  for (let i = 0; i < Math.round(s / dt); i++) sys.step(dt, env);
  return sys.out;
}
const live = (o = {}) => { const s = make({ start: "running", env: PARKED, ...o }); run(s, 0.5); return s; };
const inAir = () => { const s = make({ start: "air", env: FLIGHT }); run(s, 0.5, FLIGHT); return s; };
const press = (s, id) => { s.press(id); s.release(id); };
const labels = (s, u) => s.out.av[u].softkeys.map((k) => k.label);
const skId = (u, n) => (u === "pfd" ? `softkey_${n}` : `mfd_softkey_${n}`);
function pressLabel(s, u, label) {
  const i = labels(s, u).indexOf(label);
  assert.ok(i >= 0, `${u}: no softkey ${label} in [${labels(s, u).join("|")}]`);
  press(s, skId(u, i + 1));
}
const sig = (s) => { const { sounds, events, t, ...r } = s.av.out; return JSON.stringify(r); };
// what the crew can see of each unit (its display, its radio, its code, ...): true while it works
const unitOn = {
  pfd: (o) => o.av.pfd.phase !== "off", mfd: (o) => o.av.mfd.phase !== "off",
  com1: (o) => o.av.radio.com1.powered, com2: (o) => o.av.radio.com2.powered,
  nav1: (o) => o.av.radio.nav1.powered, nav2: (o) => o.av.radio.nav2.powered,
  xpdr: (o) => o.av.xpdr.mode !== "OFF", audio: (o) => o.av.audio.powered,
  ap: (o) => o.av.ap.unavailable_why !== "power", dme: (o) => !!(o.av.nav.dme && o.av.nav.dme.powered), gps: (o) => o.av.nav.gps != null,
  adc: (o) => o.pwr.adc, ahrs: (o) => o.av.ap.unavailable_why !== "attitude",
};
// the identifier entry of a direct-to window: small knob = letter, large knob = next position
function typeIdent(s, pre, ident) {
  [...ident].forEach((ch, i) => { if (i) s.turn(pre + "outer", 1); s.turn(pre + "inner", ALPHA.indexOf(ch) + 1); });
}
function cdiTo(s, env, src) {
  for (let i = 0; i < 3 && s.out.av.pfd.cdi.source !== src; i++) pressLabel(s, "pfd", "CDI");
  run(s, 0.2, env);
  assert.equal(s.out.av.nav.cdi.source, src);
}
// record every call the systems make into the avionics
function spy(s) {
  const calls = [];
  const a = s.av;
  const orig = a.input;
  a.input = (...x) => { calls.push(x); return orig.apply(a, x); };
  return calls;
}

test("createSystems with opts.avionics makes one avionics; out.av is its out and radio/ap/nav/disp/lamps are views of it", () => {
  const s = live();
  assert.ok(s.av, "sys.av");
  assert.equal(s.out.av, s.av.out);
  for (const [k, x] of Object.entries(s.av.out.ap)) assert.equal(s.out.ap[k], x, `ap.${k}`);
  // the PFD status box's names (displays.js drawAfcs): the armed modes and the altitude ALT holds
  assert.equal(s.out.ap.alt_ref_ft, null, "no ALT, no held altitude");
  press(s, "afcs_alt");
  assert.equal(s.out.ap.vmode, "ALT");
  assert.ok(Number.isFinite(s.out.ap.alt_ref_ft) && s.out.ap.alt_ref_ft === s.av.out.ap.alt_ref, "ALT: the held altitude");
  assert.equal(s.out.ap.armed_v, s.av.out.ap.vert.armed.join(" ") || null);
  assert.equal(s.out.ap.armed_l, s.av.out.ap.lat.armed || null);
  for (const k of ["com_active", "com_stby", "nav_active", "nav_stby", "com_vol", "nav_vol", "mic"]) assert.equal(s.out.radio[k], s.av.out.radio[k], k);
  assert.equal(typeof s.out.radio.tx, "boolean", "tx stays a boolean for the page");
  assert.equal(s.out.nav.baro_inhg, s.av.out.nav.baro_inhg);
  assert.equal(s.out.nav.crs_deg, s.av.out.nav.crs_deg ?? null);
  assert.equal(s.out.disp.reversion, s.av.out.reversion);
  for (const [id, on] of Object.entries(s.av.out.lamps)) assert.equal(s.out.lamps[id], on, `lamp ${id}`);
  assert.deepEqual(Object.keys(s.out.pwr).filter((k) => UNITS.includes(k)).sort(), [...UNITS].sort(), "a pwr entry per unit");
  // the page's softkey words read the avionics' labels
  assert.equal(softkeyLabel(8, s, "pfd"), "XPDR");
  assert.equal(softkeyLabel(1, s, "pfd"), null, "a blank softkey has no name");
  assert.equal(softkeyLabel(3, s, "mfd"), "MAP");
  // the systems alone keep their simple logic
  const bare = createSystems(P, { controls: C, variant: "2017-2022", seed: 1, start: "running" });
  assert.equal(bare.av, null);
  assert.equal(bare.out.av, undefined);
  assert.throws(() => createSystems(P, { controls: C, avionics: AV }), /world/);
});

test("every routed state key of every control reaches the avionics and changes what they show (blank or disabled softkeys counted)", () => {
  const route = (k) => make().av.route(k);
  const routed = ROWS.filter((c) => c.state_key && route(c.state_key));
  assert.ok(routed.length >= 99, `${routed.length} routed rows`);
  const dto = (id) => (s) => press(s, id);                    // a direct-to window: the FMS knobs, ENT and CLR act in it
  const PREP = {
    "fms.outer": dto("direct_to"), "fms.inner": dto("direct_to"), "fms.ent": dto("direct_to"), "fms.clr": dto("direct_to"),
    "mfd.clr": dto("mfd_direct_to"), "mfd.ent": dto("mfd_direct_to"),
    "ap.key_up": (s) => press(s, "afcs_fd"), "ap.key_dn": (s) => press(s, "afcs_fd"),
    "ap.key_nav": (s, env) => cdiTo(s, env, "NAV2"),          // NAV2 is on the VOR/DME, NAV1 on the ILS of runway 27
    "ap.key_apr": (s, env) => cdiTo(s, env, "NAV1"),
    "ap.key_bc": (s, env) => cdiTo(s, env, "NAV1"),
    "ap.key_vnv": (s, env) => {                               // a flight plan with a designated altitude (CRG p20)
      const n = s.av.gdu.nav;
      n.fpl.insert(0, "XKAMR", { pos: [env.x_m, env.z_m] });
      n.fpl.setAlt(0, env.alt_ft - 500, "AT");
      n.fpl.directTo("XKAMR", [env.x_m, env.z_m]);
      run(s, 0.1, env);
    },
    "audio.play": (s, env) => {                               // a message heard on COM1 (the MIC radio) is recorded (CRG p17)
      s.step(0.1, { ...env, radioMessages: [{ mhz: s.out.av.radio.com1.active, t: 1, text: "XSDR TOWER RADIO CHECK" }] });
      run(s, 8, env);
      assert.ok(s.out.av.audio.recorder.length >= 1, "a block recorded");
    },
  };
  const blank = [];
  for (const [name, env, fresh] of [["flight", FLIGHT, inAir], ["parked", PARKED, live]]) {
    for (const c of routed) {
      const k = c.state_key;
      const pos = c.positions;
      const soft = /softkey_(\d+)$/.exec(k);
      const s = fresh();
      if (soft) {
        // at the top level: a named, enabled key acts; a blank or disabled one does nothing (that is the real unit)
        const u = k.startsWith("pfd.") ? "pfd" : "mfd";
        const n = Number(soft[1]);
        const calls = spy(s);
        const key = s.out.av[u].softkeys[n - 1];
        const b0 = sig(s);
        press(s, c.id);
        assert.ok(calls.some((x) => x[1] === k && x[0] === "press"), `${name} ${c.id}: reached`);
        if (key.label && key.enabled) assert.notEqual(sig(s), b0, `${name} ${c.id} (${key.label}): acted`);
        else { assert.equal(sig(s), b0, `${name} ${c.id} (blank): nothing`); blank.push(`${name} ${c.id}`); }
        // named and enabled at the top level, it acted above; else at a level where it has a name (PFD: the transponder
        // code row; MFD: the map, the engine pages)
        const paths = u === "pfd" ? [["XPDR", "CODE", "4"]] : [["MAP"], ["ENGINE", "LEAN"], ["ENGINE", "SYSTEM"]];
        let acted = !!(key.label && key.enabled);
        for (const path of acted ? [] : paths) {
          const t = fresh();
          for (const l of path) pressLabel(t, u, l);
          const kk = t.out.av[u].softkeys[n - 1];
          if (!(kk.label && kk.enabled)) continue;
          const b1 = sig(t);
          press(t, c.id);
          assert.notEqual(sig(t), b1, `${name} ${c.id} (${kk.label} at ${path.join(">")}): acted`);
          acted = true;
          break;
        }
        if (!acted) assert.equal(key.label, "", `${c.id}: no level of ours names it, so it is blank`);
        continue;
      }
      if (PREP[k]) PREP[k](s, env);
      const calls = spy(s);
      s.drainEvents();
      const b0 = sig(s);
      const seen = [];
      if (c.type === "momentary" && c.value !== undefined && !c.counter) {
        s.set(k, c.value === "COM1" ? "COM2" : "COM1");
        const b = sig(s);
        press(s, c.id);
        seen.push(sig(s) !== b);
      } else if (c.counter) {
        s.press(c.id); seen.push(sig(s) !== b0);
        s.release(c.id); seen.push(sig(s) !== b0);
      } else if (c.type === "toggle") {
        s.set(k, pos.find((p) => p !== s.sw[k]));
        seen.push(sig(s) !== b0);
      } else if (c.type === "rotary") {
        s.set(k, "NOSE UP"); seen.push(sig(s) !== b0);
        s.release(k);
      } else if (pos && pos.encoder) {
        s.turn(c.id, 1); seen.push(sig(s) !== b0);
        if (pos.push) { const b = sig(s); s.press(c.id); s.release(c.id); seen.push(sig(s) !== b); }
        if (pos.stick) { const b = sig(s); s.move(c.id, [1, 0]); seen.push(sig(s) !== b); }
      } else if (pos && typeof pos.min === "number") {
        s.turn(c.id, -2); seen.push(sig(s) !== b0);
        if (pos.push) { const b = sig(s); s.press(c.id); s.release(c.id); seen.push(sig(s) !== b); }
      } else assert.fail(`${c.id}: no input kind`);
      assert.ok(calls.some((x) => x[1] === k), `${name} ${c.id}: ${k} reached the avionics`);
      run(s, 0.1, env);
      const ev = s.drainEvents().filter((e) => e.av || e.kind === "sound");
      assert.ok(seen.some(Boolean) || ev.length > 0, `${name} ${c.id} (${k}): the avionics show a change or say something`);
    }
  }
  // the blank softkeys counted: none at a named position of data/avionics.json's top rows
  for (const b of blank) assert.match(b, /softkey/);
});

test("every input kind reaches the avionics: set, press/release (keys and knob pushes), turn (with clicks), move", () => {
  const s = live();
  const calls = spy(s);
  s.turn("com_inner", 3);
  s.press("com_inner"); s.release("com_inner");
  s.set("aud_nav1", "ON");
  s.press("aud_com2");
  s.turn("com_vol", -1);
  s.press("mfd_joystick"); s.move("mfd_joystick", [2, -1]); s.release("mfd_joystick");
  s.set("met_trim_a", "NOSE DN"); s.release("met_trim_a");
  const has = (kind, key, arg) => calls.some((x) => x[0] === kind && x[1] === key && (arg === undefined || JSON.stringify(x[2]) === JSON.stringify(arg)));
  assert.ok(has("turn", "radio.com_inner", 3), "turn with its clicks");
  assert.ok(has("press", "radio.com_inner") && has("release", "radio.com_inner"), "knob push and its release");
  assert.ok(has("set", "audio.nav1", "ON"), "a toggle's position");
  assert.ok(has("set", "audio.mic", "COM2"), "a select key's value");
  assert.ok(has("set", "radio.com_vol"), "a continuous knob's new value");
  assert.ok(has("move", "mfd.joystick", [2, -1]), "the joystick pan");
  assert.ok(has("set", "ap.met_l", "NOSE DN") && has("release", "ap.met_l") && has("set", "ap.met_l", "OFF"), "a spring position and its return");
  // not routed: the systems keep them (breakers, ELT, the standby altimeters)
  const n = calls.length;
  s.set("cb_ess_pfd", "OUT"); s.set("elt", "ON"); s.turn("sb_alt_baro", 2);
  assert.equal(calls.length, n, "breakers, ELT and the standby baro are the systems' own");
  assert.equal(s.out.nav.sb_baro_inhg, P.v("sys.baro_default_inhg") + 2 * P.v("sys.baro_step_inhg"));
  // a joystick only: move() refuses any other control
  assert.throws(() => s.move("com_inner", [1, 0]), /joystick/);
  // the pan moved the MFD map pointer
  const t = live();
  press(t, "mfd_joystick");
  const p0 = JSON.stringify(t.out.av.mfd.map.pointer);
  t.move("mfd_joystick", [3, 0]);
  assert.notEqual(JSON.stringify(t.out.av.mfd.map.pointer), p0, "the pointer moved");
});

test("power per unit: each avionics breaker OUT drops its unit(s), the display goes dark and the radio stops; IN gives them back", () => {
  const cbs = ROWS.filter((c) => c.group === "breakers" && (c.loads || []).some((l) => UNITS.includes(l)));
  assert.equal(cbs.length, 14, "ESS 4, AVN 1 4, AVN 2 6 avionics breakers (IM 7-46)");
  for (const cb of cbs) {
    const s = live();
    for (const u of UNITS) assert.equal(s.out.pwr[u], true, `${u} on before ${cb.id}`);
    s.set(cb.id, "OUT");
    run(s, 0.3);
    for (const u of cb.loads.filter((l) => UNITS.includes(l))) {
      const other = ROWS.some((r) => r !== cb && r.group === "breakers" && (r.loads || []).includes(u));
      assert.equal(s.out.pwr[u], other, `${cb.id} OUT: ${u} ${other ? "keeps its other feed" : "off"}`);
      assert.equal(!!unitOn[u](s.out), other, `${cb.id} OUT: what the crew sees of ${u}`);
    }
    for (const u of UNITS.filter((x) => !cb.loads.includes(x))) assert.equal(s.out.pwr[u], true, `${cb.id} OUT: ${u} untouched`);
    s.set(cb.id, "IN");
    run(s, P.v("av.gdu_boot_s") + 0.5);
    for (const u of UNITS) assert.equal(!!unitOn[u](s.out), true, `${cb.id} IN: ${u} back`);
  }
  // the displays: dark is a unit that is off; the PFD shows the engine strip when the MFD is gone (reversion)
  const s = live();
  s.set("cb_avn2_mfd", "OUT"); run(s, 0.2);
  assert.equal(s.out.av.mfd.phase, "off");
  assert.equal(s.out.disp.reversion, true);
  assert.equal(s.out.av.mfd.softkeys.every((k) => k.label === ""), true, "no softkey labels on a dark MFD");
  // the radio stops: COM1 out = no tuning, no transmit
  const r = live();
  r.set("cb_ess_comm1", "OUT"); run(r, 0.2);
  const st0 = r.out.av.radio.com1.stby;
  r.turn("com_inner", 2);
  assert.equal(r.out.av.radio.com1.stby, st0, "COM1 without power does not tune");
  r.press("ptt"); run(r, 0.2);
  assert.equal(r.out.radio.tx, false, "and does not transmit");
  r.release("ptt");
});

test("dual feeds: the PFD, ADC/AHRS and NAV1/GPS work while either ESS or AVN 1 feeds them (the GPS also from AVN 2 NAV 2)", () => {
  for (const [ess, avn1, units] of [["cb_ess_pfd", "cb_avn1_pfd", ["pfd"]], ["cb_ess_adc_ahrs", "cb_avn1_adc_ahrs", ["adc", "ahrs"]], ["cb_ess_nav1_eng", "cb_avn1_nav1_eng", ["nav1"]]]) {
    const s = live();
    s.set(ess, "OUT"); run(s, 0.2);
    for (const u of units) assert.equal(s.out.pwr[u], true, `${ess} OUT: ${u} on AVN 1`);
    s.set(ess, "IN"); s.set(avn1, "OUT"); run(s, 0.2);
    for (const u of units) assert.equal(s.out.pwr[u], true, `${avn1} OUT: ${u} on ESS`);
    s.set(ess, "OUT"); run(s, 0.2);
    for (const u of units) { assert.equal(s.out.pwr[u], false, `both OUT: ${u} off`); assert.equal(!!unitOn[u](s.out), false, `both OUT: ${u} not seen`); }
  }
  // the GPS has three feeds: NAV1/ENG on ESS and AVN 1, NAV 2 on AVN 2
  const g = live();
  g.set("cb_ess_nav1_eng", "OUT"); g.set("cb_avn1_nav1_eng", "OUT"); run(g, 0.2);
  assert.equal(g.out.pwr.gps, true, "GPS kept by AVN 2 NAV 2");
  g.set("cb_avn2_nav2", "OUT"); run(g, 0.2);
  assert.equal(g.out.pwr.gps, false);
  assert.equal(g.out.av.nav.gps, null, "no GPS position");
  // MASTER (BAT) alone: ESS lives, so the PFD, ADC/AHRS, NAV1/GPS and COM1 work; the AVN 2 units and the DME do not
  const b = make();
  b.set("master_bat", "ON"); run(b, 0.2);
  const pw = b.out.pwr;
  assert.deepEqual(UNITS.filter((u) => pw[u]).sort(), ["adc", "ahrs", "com1", "gps", "nav1", "pfd"].sort());
  run(b, P.v("av.gdu_boot_s") + 0.2);
  assert.equal(b.out.av.pfd.phase, "run", "the PFD boots on ESS");
  assert.equal(b.out.av.mfd.phase, "off");
  assert.equal(b.out.disp.reversion, true, "the PFD carries the engine display");
});

test("AVN BUS 1 / AVN BUS 2 switches: AVN 2 carries the MFD, transponder, NAV2/COM2, audio and autopilot; AVN 1 the DME", () => {
  const s = live();
  s.set("avn_bus2", "OFF"); run(s, 0.2);
  for (const u of ["mfd", "xpdr", "nav2", "com2", "audio", "ap"]) { assert.equal(s.out.pwr[u], false, `AVN 2 OFF: ${u}`); assert.equal(!!unitOn[u](s.out), false, `AVN 2 OFF: ${u} not seen`); }
  for (const u of ["pfd", "com1", "nav1", "adc", "ahrs", "dme", "gps"]) assert.equal(s.out.pwr[u], true, `AVN 2 OFF: ${u} stays`);
  assert.equal(s.out.av.audio.failsafe, true, "the audio panel off: COM1 straight to the pilot's headset (fail-safe)");
  assert.equal(s.out.av.audio.monitor.com1, true);
  assert.equal(s.out.disp.reversion, true);
  assert.ok(s.out.av.pfd.alerts.list.some((x) => x.text === "XPDR1 FAIL"), "the PFD says the transponder is gone (CRG p132)");
  s.set("avn_bus2", "ON"); run(s, 0.2);
  assert.equal(s.out.av.mfd.phase, "boot", "the MFD boots");
  run(s, P.v("av.gdu_boot_s"));
  assert.equal(s.out.av.mfd.phase, "powerup", "and asks for ENT on its power-up page");
  press(s, "mfd_ent");
  assert.equal(s.out.av.mfd.phase, "run");
  s.set("avn_bus1", "OFF"); run(s, 0.2);
  assert.equal(s.out.pwr.dme, false, "AVN 1 OFF: the DME");
  assert.equal(unitOn.dme(s.out), false, "the DME shows no distance");
  for (const u of ["pfd", "adc", "ahrs", "nav1", "gps", "com1", "mfd"]) assert.equal(s.out.pwr[u], true, `AVN 1 OFF: ${u} on ESS / AVN 2`);
  assert.equal(s.out.av.pfd.phase, "run", "the PFD does not even blink (its ESS feed)");
});

test("a COM frequency tuned with the COM knobs and swapped with the transfer key; the inner push moves the tuning box to COM2", () => {
  const s = live();
  const R = () => s.out.av.radio;
  assert.equal(R().tune.com, "COM1");
  const a0 = R().com1.active;
  const s0 = R().com1.stby;
  s.turn("com_outer", 1);
  s.turn("com_inner", 2);
  const want = Math.round((s0 + 1 + (2 * P.v("sys.com_step_khz")) / 1000) * 1000) / 1000;
  assert.ok(Math.abs(R().com1.stby - want) < 1e-9, `${R().com1.stby} = ${want}`);
  assert.equal(s.out.radio.com_stby, R().com1.stby, "sys.out.radio is a view");
  press(s, "com_ff");
  assert.equal(R().com1.active, want, "the transfer key swaps");
  assert.equal(R().com1.stby, a0);
  assert.equal(s.out.radio.com_active, want);
  press(s, "mfd_com_ff");
  assert.equal(R().com1.active, a0, "the MFD's transfer key is the same key");
  // the inner knob's push: the tuning box to COM2, which the knobs now tune
  const c2 = R().com2.stby;
  press(s, "com_inner");
  assert.equal(R().tune.com, "COM2");
  assert.equal(s.sw["radio.com_inner" + PUSH], 1, "the push is counted");
  s.turn("mfd_com_inner", 1);
  assert.ok(Math.abs(R().com2.stby - (c2 + P.v("sys.com_step_khz") / 1000)) < 1e-9, "COM2 tuned from the MFD bezel");
  assert.equal(R().com1.active, a0, "COM1 untouched");
  // the volume knob follows the boxed radio: COM2's volume now
  const v2 = R().com2.vol;
  s.turn("com_vol", -2);
  assert.ok(Math.abs(R().com2.vol - (v2 - 2 * 0.05)) < 1e-9, `COM2 volume ${R().com2.vol}`);
  assert.equal(s.sw["radio.com_vol"], R().com2.vol, "the knob's position is the radio's volume");
});

test("XPDR code entry with the PFD softkeys (XPDR, CODE, digits) and the mode keys", () => {
  const s = live();
  assert.equal(s.out.av.xpdr.code, String(AV.xpdr.initial.code));
  pressLabel(s, "pfd", "XPDR");
  assert.equal(s.out.av.pfd.level, "XPDR");
  pressLabel(s, "pfd", "CODE");
  for (const d of "4521") pressLabel(s, "pfd", d);
  assert.equal(s.out.av.xpdr.code, "4521");
  pressLabel(s, "pfd", "BACK");
  pressLabel(s, "pfd", "ALT");
  assert.equal(s.out.av.xpdr.mode, "ALT");
  assert.equal(s.out.av.xpdr.reply, true);
  pressLabel(s, "pfd", "IDENT");
  assert.ok(s.out.av.xpdr.ident_s > 0, "IDENT");
  // the transponder breaker out: the mode shows OFF and the code is kept
  s.set("cb_avn2_xpndr", "OUT"); run(s, 0.2);
  assert.equal(s.out.av.xpdr.mode, "OFF");
  assert.equal(s.out.av.xpdr.code, "4521");
});

test("AP on, HDG mode and ALT mode with the AFCS keys; the HDG knob and its sync; the AP's current; MET disconnects", () => {
  const s = inAir();
  const ap = () => s.out.av.ap;
  const a0 = s.out.elec.loadA;
  press(s, "afcs_ap");
  assert.equal(ap().on, true);
  assert.equal(s.out.ap.on, true, "sys.out.ap is the AFCS's");
  assert.equal(s.out.lamps.afcs_ap, true);
  run(s, 0.2, FLIGHT);
  assert.ok(Math.abs(s.out.elec.loadA - a0 - P.v("sys.load_ap_a")) < 0.05, `the AP draws its current: ${a0} -> ${s.out.elec.loadA}`);
  press(s, "afcs_hdg_mode");
  assert.equal(ap().lat.active, "HDG");
  assert.equal(s.out.lamps.afcs_hdg_mode, true);
  const h0 = ap().hdg_bug;
  s.turn("hdg", 10);
  assert.equal(ap().hdg_bug, ((h0 + 9) % 360) + 1);
  assert.equal(s.out.av.pfd.hdgBox, true, "the PFD shows the selected heading box");
  press(s, "hdg");
  assert.equal(ap().hdg_bug, FLIGHT.hdg_deg, "push = sync to the heading");
  press(s, "afcs_alt");
  assert.equal(ap().vert.active, "ALT");
  assert.equal(ap().alt_ref, Math.round(FLIGHT.alt_ft / 10) * 10);
  assert.equal(s.out.lamps.afcs_alt, true);
  // both MET halves nose up: the trim wheel moves and the AP disconnects (CRG p117)
  s.drainEvents();
  const t0 = s.out.trim;
  s.set("met_trim_a", "NOSE UP"); s.set("met_trim_b", "NOSE UP");
  run(s, 1, FLIGHT);
  assert.ok(s.out.trim > t0, `trim ${t0} -> ${s.out.trim}`);
  assert.equal(ap().on, false);
  const ev = s.drainEvents();
  assert.ok(ev.some((e) => e.kind === "ap" && e.on === false && e.why === "met" && e.av), JSON.stringify(ev.filter((e) => e.av).slice(0, 4)));
  s.release("met_trim_a"); s.release("met_trim_b"); run(s, 0.2, FLIGHT);
  const t1 = s.out.trim;
  run(s, 0.5, FLIGHT);
  assert.equal(s.out.trim, t1, "released: the trim stops");
  // the AP breaker out: AP unavailable, the AP key does nothing
  s.set("cb_avn2_autopilot", "OUT"); run(s, 0.2, FLIGHT);
  press(s, "afcs_ap");
  assert.equal(ap().on, false);
  assert.equal(ap().unavailable_why, "power");
});

test("failures reach the avionics: PFD/MFD by power, the radio and AFCS ones by name", () => {
  for (const f of Object.keys(AV_FAILURES)) assert.ok(FAILURES.includes(f), f);
  const s = live();
  s.fail("pfd"); run(s, 0.2);
  assert.equal(s.out.av.pfd.phase, "off");
  assert.equal(s.out.av.reversion, true, "the MFD takes the PFD's place");
  s.fail("pfd", false); s.fail("mfd"); run(s, 0.2);
  assert.equal(s.out.av.mfd.phase, "off");
  s.fail("com1_tune");
  assert.equal(s.out.av.radio.com1.fail, true);
  assert.equal(s.out.av.radio.com1.active, P.v("av.com_emergency_mhz"), "CRG p109: 121.500 when the tuning fails");
  s.fail("afcs_pitch"); run(s, 0.1);
  assert.ok(s.out.av.ap.alerts.some((a) => a.id === "PTCH"));
  assert.equal(s.out.fail.afcs_pitch, true);
  s.fail("afcs_pitch", false); run(s, 0.1);
  assert.ok(!s.out.av.ap.alerts.some((a) => a.id === "PTCH"));
});

test("the avionics' events and sounds reach sys.out.events (once each) and the audio keys' positions follow the panel", () => {
  const s = make();
  s.set("master_bat", "ON"); s.set("avn_bus1", "ON"); s.set("avn_bus2", "ON");
  run(s, P.v("afcs.pft_s") + 1);
  const ev = s.drainEvents();
  assert.ok(ev.some((e) => e.kind === "pft" && e.av), "the AFCS preflight test");
  const done = ev.filter((e) => e.kind === "sound" && e.sound === "pft_done");
  assert.equal(done.length, 1, "its sound, once");
  // without power an audio key moves freely; with power its position is what the panel keeps
  const c = make();
  c.set("aud_nav1", "ON");
  assert.equal(c.sw["audio.nav1"], "ON", "a key moves without power");
  assert.equal(c.out.av.audio.sel.nav1, false, "and the panel did nothing");
  c.set("master_bat", "ON"); c.set("avn_bus2", "ON"); run(c, 0.1);
  assert.equal(c.sw["audio.nav1"], "OFF", "with power the key shows the panel");
  c.set("aud_nav1", "ON");
  assert.equal(c.out.av.audio.sel.nav1, true);
  assert.equal(c.out.lamps.aud_nav1, true);
  c.press("aud_com2");
  assert.equal(c.sw["audio.mic"], "COM2");
  assert.equal(c.out.lamps.aud_com2, true);
  assert.equal(c.out.radio.mic, "COM2");
});

// COM1's active frequency to mhz: standby by the knobs (large = MHz, small = 25 kHz steps), then the swap key
function tuneCom1(s, mhz) {
  const r = () => s.out.av.radio.com1;
  s.turn("com_outer", Math.floor(mhz) - Math.floor(r().stby));
  for (let i = 0; i < 80 && Math.abs(r().stby - mhz) > 1e-6; i++) s.turn("com_inner", 1);
  assert.ok(Math.abs(r().stby - mhz) < 1e-6, `COM1 standby ${r().stby} reached ${mhz}`);
  press(s, "com_ff"); run(s, 0.2);
  assert.ok(Math.abs(r().active - mhz) < 1e-6, `COM1 active ${r().active}`);
}

test("the ELT switched ON: heard (one sound) only on a COM tuned to the emergency frequency, its lamp lit from the WARN breaker", () => {
  const s = live();
  const emerg = P.v("av.com_emergency_mhz");
  s.drainEvents();
  assert.equal(s.out.av.audio.elt.heard, false);
  assert.ok(!s.out.lamps.elt, "AUTO: lamp dark");
  // ON, COM1 on another frequency: transmitting (lamp) but not heard
  s.set("elt", "ON"); run(s, 0.3);
  assert.notEqual(s.out.av.radio.com1.active, emerg);
  assert.equal(s.out.av.audio.elt.heard, false, "not heard off the emergency frequency");
  assert.equal(s.out.lamps.elt, true, "ON: the annunciator in the rocker lights");
  assert.equal(s.drainEvents().filter((e) => e.kind === "sound" && e.sound === "elt").length, 0);
  // COM1 to 121.5: heard on COM1, one sound event that starts it
  tuneCom1(s, emerg); run(s, 0.3);
  assert.equal(s.out.av.audio.elt.heard, true);
  assert.equal(s.out.av.audio.elt.com, "COM1");
  let snd = s.drainEvents().filter((e) => e.kind === "sound" && e.sound === "elt");
  assert.equal(snd.length, 1, "one sound event");
  assert.equal(snd[0].on, true);
  // the WARN breaker out: still transmitting (its own battery) and heard, the lamp dark
  s.set("cb_xfeed_warn", "OUT"); run(s, 0.2);
  assert.ok(!s.out.lamps.elt, "WARN OUT: no lamp");
  assert.equal(s.out.av.audio.elt.heard, true, "the ELT has its own battery");
  s.set("cb_xfeed_warn", "IN"); run(s, 0.2);
  assert.equal(s.out.lamps.elt, true);
  // RESET (springs to AUTO): stops; one sound event that stops it
  s.set("elt", "RESET"); s.release("elt"); run(s, 0.3);
  assert.equal(s.sw["elt.mode"], "AUTO");
  assert.equal(s.out.av.audio.elt.heard, false);
  assert.ok(!s.out.lamps.elt);
  snd = s.drainEvents().filter((e) => e.kind === "sound" && e.sound === "elt");
  assert.equal(snd.length, 1); assert.equal(snd[0].on, false);
  // and without any aircraft power: the lamp is dark, the switch still works
  const c = make();
  c.set("elt", "ON"); run(c, 0.2);
  assert.ok(!c.out.lamps.elt, "no bus power: no lamp");
});

test("serialize/restore round trip with the avionics; a state without o.av (before B2) still restores", () => {
  const script = (s, env) => {
    s.turn("com_outer", 2); press(s, "com_ff");
    pressLabel(s, "pfd", "XPDR"); pressLabel(s, "pfd", "CODE"); for (const d of "1234") pressLabel(s, "pfd", d);
    press(s, "afcs_fd"); press(s, "afcs_hdg_mode"); s.turn("hdg", 25); s.turn("baro", 3);
    run(s, 1, env);
  };
  const a = inAir();
  script(a, FLIGHT);
  const snap = JSON.parse(JSON.stringify(a.serialize()));
  assert.ok(snap.av && snap.av.v === 2, "o.av in the snapshot");
  const b = make({ start: "air", env: FLIGHT });
  b.restore(snap);
  assert.equal(JSON.stringify(b.serialize()), JSON.stringify(a.serialize()), "restored = saved");
  for (const s of [a, b]) { press(s, "afcs_alt"); s.turn("com_inner", -3); run(s, 2, FLIGHT); }
  assert.equal(JSON.stringify(b.serialize()), JSON.stringify(a.serialize()), "and continues exactly");
  assert.equal(b.out.av.xpdr.code, "1234");
  // the other panel variant keeps it too (the page's variant switch)
  const v = make({ variant: "2023+" });
  v.restore(a.serialize());
  assert.equal(v.out.av.xpdr.code, "1234");
  // a state saved before step B2 (no o.av): radio 1's pair is kept; the units run when a display had power
  const old = createSystems(P, { controls: C, variant: "2017-2022", seed: 1, start: "running" });
  old.step(0.1);
  old.turn("com_outer", 3); old.turn("nav_inner", 2);
  const o = old.serialize();
  assert.equal(o.av, undefined);
  const n = make();
  n.restore(JSON.parse(JSON.stringify(o)));
  assert.equal(n.out.av.radio.com1.stby, old.out.radio.com_stby);
  assert.equal(n.out.av.radio.nav1.stby, old.out.radio.nav_stby);
  assert.equal(n.out.av.radio.com1.active, old.out.radio.com_active);
  run(n, 0.2);
  assert.equal(n.out.av.pfd.phase, "run", "no reboot after the restore");
  assert.equal(n.out.pwr.mfd, true);
});

test("determinism: the same inputs and steps give the same state and the same events", () => {
  const go = () => {
    const s = make({ seed: 7 });
    const log = [];
    s.set("master_bat", "ON"); s.set("master_alt", "ON"); s.set("avn_bus1", "ON"); s.set("avn_bus2", "ON");
    run(s, 4);
    press(s, "mfd_ent"); s.turn("com_inner", 5); press(s, "com_ff"); s.turn("hdg", -40); press(s, "afcs_fd");
    log.push(...s.drainEvents());
    run(s, 6);
    pressLabel(s, "pfd", "XPDR"); pressLabel(s, "pfd", "STBY");
    run(s, 1);
    log.push(...s.drainEvents());
    return JSON.stringify([s.serialize(), log, s.out.lamps, s.out.radio, s.out.ap]);
  };
  assert.equal(go(), go());
});

// review of B1+B2: a knob on a display bezel is read by that display unit (decision ق37). With the PFD failed the MFD bezel's
// HDG / ALT SEL / BARO / COM knobs work and their cards say so; the PFD bezel's twins do nothing and their cards say «الكهرباء مقطوعة».
test("bezel knobs follow their own display unit: one display failed, its bezel is dead, the other bezel works (and the cards say so)", () => {
  const NO_PWR = "الكهرباء مقطوعة";
  // [the PFD bezel's row, the MFD bezel's row, clicks, what changes]
  const EFFECT = [
    ["pfd_hdg", "hdg", 5, (o) => o.av.ap.hdg_bug],
    ["pfd_alt_sel", "alt_sel", 3, (o) => o.av.ap.alt_sel],
    ["pfd_alt_sel_outer", "alt_sel_outer", 2, (o) => o.av.ap.alt_sel],
    ["baro", "mfd_baro", 4, (o) => o.av.nav.baro_inhg],
    ["com_inner", "mfd_com_inner", 3, (o) => o.av.radio.com1.stby],
    ["com_outer", "mfd_com_outer", 1, (o) => o.av.radio.com1.stby],
  ];
  // every encoder twin pair across the two bezels is checked (crs: its card only, the course is the GPS's here)
  const twins = ROWS.filter((c) => c.twin && (c.unit === "pfd" || c.unit === "mfd") && c.positions && c.positions.encoder);
  for (const c of twins) {
    const pair = [c.id, c.twin];
    assert.ok(EFFECT.some(([a, b]) => pair.includes(a) && pair.includes(b)) || pair.includes("crs") || /fms_|joystick/.test(c.id), `twin ${c.id}/${c.twin} not checked`);
  }
  const unitOf = (id) => byId.get(id).unit;
  for (const failed of ["pfd", "mfd"]) {
    const s = live();
    s.fail(failed, true); run(s, 0.3);
    assert.equal(s.out.pwr[failed], false);
    for (const [a, b, n, get] of EFFECT) {
      const [deadId, liveId] = unitOf(a) === failed ? [a, b] : [b, a];
      const v0 = get(s.out);
      s.turn(deadId, n); run(s, 0.05);
      assert.deepEqual(get(s.out), v0, `${failed} failed: ${deadId} (its bezel) does nothing`);
      assert.ok(stateText(stateOf(byId.get(deadId), s)).includes(NO_PWR), `${deadId}: its card says no power`);
      s.turn(liveId, n); run(s, 0.05);
      assert.notDeepEqual(get(s.out), v0, `${failed} failed: ${liveId} (the other bezel) works`);
      assert.ok(!stateText(stateOf(byId.get(liveId), s)).includes(NO_PWR), `${liveId}: its card does not say no power`);
    }
    for (const id of ["crs", "mfd_crs", "pfd_hdg", "hdg"]) {
      const dead = unitOf(id) === failed;
      assert.equal(stateText(stateOf(byId.get(id), s)).includes(NO_PWR), dead, `${id} card with the ${failed} failed`);
    }
    // the dead bezel's swap key and push do nothing either
    const ffDead = failed === "pfd" ? "com_ff" : "mfd_com_ff";
    const r0 = JSON.stringify([s.out.av.radio.com1.active, s.out.av.radio.com1.stby]);
    press(s, ffDead); run(s, 0.05);
    assert.equal(JSON.stringify([s.out.av.radio.com1.active, s.out.av.radio.com1.stby]), r0, `${ffDead}: dead bezel`);
  }
  // both displays on: either bezel works
  const s = live();
  const h0 = s.out.av.ap.hdg_bug;
  s.turn("pfd_hdg", 1); s.turn("hdg", 1); run(s, 0.05);
  assert.equal(s.out.av.ap.hdg_bug, ((h0 + 1) % 360) + 1);
});

// review of B1+B2: the transmitter's current came from nowhere while the standby battery fed ESS (the main-bus load was zeroed).
// COM1 is on ESS (IM 7-46): its TX current is drawn from whatever feeds ESS; COM2's from AVN 2 (the main bus).
test("TX current where the radio is fed: COM1 from the standby battery when it feeds ESS, COM2 from the main bus", () => {
  const tx = P.v("sys.load_tx_a");
  const s = make();
  s.set("stby_batt", "ARM"); s.set("master_bat", "ON"); run(s, 1);
  s.set("master_bat", "OFF"); run(s, 1);
  assert.equal(s.out.elec.stbyFeeding, true, "the standby battery feeds ESS");
  assert.equal(s.out.pwr.com1, true, "COM1 on ESS");
  const a0 = s.out.elec.stbyA;
  s.press("ptt"); run(s, 0.3);
  assert.equal(s.out.radio.tx, true); assert.equal(s.out.radio.tx_com, "COM1");
  assert.ok(Math.abs(s.out.elec.stbyA - (a0 - tx)) < 1e-6, `the standby battery gives the TX current: ${a0} -> ${s.out.elec.stbyA}`);
  s.release("ptt"); run(s, 0.3);
  assert.ok(Math.abs(s.out.elec.stbyA - a0) < 1e-6);
  // on the main bus: COM1 and COM2 both add the TX current to the load
  const m = live();
  const l0 = m.out.elec.loadA;
  for (const mic of ["aud_com1", "aud_com2"]) {
    press(m, mic); run(m, 0.2);
    m.press("ptt"); run(m, 0.3);
    assert.equal(m.out.radio.tx_com, mic === "aud_com1" ? "COM1" : "COM2");
    assert.ok(Math.abs(m.out.elec.loadA - l0 - tx) < 0.05, `${mic}: ${l0} -> ${m.out.elec.loadA}`);
    m.release("ptt"); run(m, 0.3);
    assert.ok(Math.abs(m.out.elec.loadA - l0) < 0.05);
  }
});

// review of B1+B2 (finding 9): the tests above pass a checklist fixture, so nothing noticed that the page itself passes none.
// Step B6-A: the page builds the file from the public structure (data/checklists.json) and the subscriber's texts
// (sim/checklists.js buildChecklists) and hands it over in env.checklists. Without texts (a free explorer, or texts not loaded)
// there is no file and CHKLIST is disabled (CRG p104); with them it is enabled and opens the page.
test("MFD CHKLIST as the page runs it: no file without texts (disabled), the built file through env.checklists (enabled)", async () => {
  const { buildChecklists } = await import("../../sim/checklists.js");
  const st = J("data/checklists.json");
  // stub texts made from the ids (the real lines are paid and stay out of the tests)
  const tx = { groups: {}, lists: {}, lines: {} };
  for (const g of st.groups) { tx.groups[g.id] = { chk_grp_en: g.id }; for (const l of g.lists) { tx.lists[l.id] = { chk_list_en: l.id }; for (const it of l.items) tx.lines[it.id] = { chk_line_en: it.id, chk_act_en: "x" }; } }
  assert.equal(buildChecklists(st, null), null, "no texts: no file");
  const s = make({ checklists: undefined, start: "running" }); run(s, 1);
  let k = s.out.av.mfd.softkeys.find((x) => x.label === "CHKLIST");
  assert.ok(k, "the MFD top row has CHKLIST");
  assert.equal(k.enabled, false, "no file: CHKLIST disabled");
  assert.equal(s.out.av.mfd.chklist.available, false);
  const env = { ...PARKED, checklists: buildChecklists(st, tx, { variant: "2017-2022", P }) };
  run(s, 0.2, env);
  k = s.out.av.mfd.softkeys.find((x) => x.label === "CHKLIST");
  assert.equal(k.enabled, true, "with the file: CHKLIST enabled");
  press(s, `mfd_softkey_${s.out.av.mfd.softkeys.indexOf(k) + 1}`); run(s, 0.2, env);
  assert.equal(s.out.av.mfd.page.id, "checklist");
  assert.deepEqual(s.out.av.mfd.chklist.groups.map((g) => g.id), ["normal", "emergency"]);
  const main = fs.readFileSync(ROOT + "site/v2/flight/main.js", "utf8");
  assert.match(main, /data\/checklists\.json/, "main.js imports the structure");
  assert.match(main, /buildChecklists\(/, "main.js builds the file");
  // F14 (ق116): the page's arrays go to the loop, which puts them in the env of every step (tests/sim/loop.test.mjs)
  assert.match(main, /ARR\.checklists\s*=/, "main.js keeps it in the page's arrays");
  assert.match(main, /loop\.setArrays\(ARR\)/, "main.js hands them to the loop (env.checklists of every step)");
  assert.match(main, /createLoop\(\{[^}]*arrays: ARR/, "the loop starts with them");
});
