// GFC 700 automatic flight control system of the Cessna 172S G1000 trainer: mode logic (keys, armed and
// active modes, captures, reversions, disconnects, alerts) and the flight director commands. Contract:
// docs/flight-contract.md, Phase 3b. The servo law that moves the aircraft is Phase 4 (sim/autopilot.js
// reads out.ap.cmd_pitch_deg / cmd_roll_deg while out.ap.on).
// Pure: no DOM, no three.js, no JSON import, no Math.random, no Date.now; serialize()/restore() carry the
// whole state as plain JSON. Every number about the autopilot is read with P.v(id) (afcs.* rows, and the
// sys.ap_* rows of Phase 3 for the steps and ranges they already define).
//
// const afcs = createAfcs(P, { data, start })
//   start "air" | "running": the preflight test (PFT) counts as already passed when the power comes on.
// afcs.input(kind, key, arg) -> true when the key belongs to the AFCS
//   kind "press" | "release" | "turn" (arg = clicks) | "set" (arg = value) | "fail" (key = failure, arg = on)
// afcs.step(dt, env, pwr, navOut) -> out
//   env    { alt_ft, ias_kt, tas_kt, gs_kt, vs_fpm, hdg_deg, trk_deg, pitch_deg, roll_deg, onGround,
//            ap_elev, ap_ail (servo effort -1..1 while engaged, + = nose up / right wing down), ahrsValid, adcValid }
//   pwr    { ap, pfd, mfd, ahrs, adc } (ahrs/adc fall back to pfd when absent)
//   navOut what the G1000 navigation gives (all optional):
//          cdi  { source "GPS"|"NAV1"|"NAV2", dev_dots, crs, kind, gs_dots, gsValid }
//          nav1, nav2  sim/nav.js receiver() results ({ kind "VOR"|"LOC", inRange, dots|dev_dots, obs|crs, gsValid,
//                      gs_dots, gs_dev_deg, gs_dev_ft?, gs_dist_nm?, dist_thr_nm, gs_angle_deg? })
//          gps  sim/nav.js gps() result ({ active, dtk, dev_dots, approach, gp, ils_capture, vnav })
//          vnav sim/nav.js vnav() result (else gps.vnav)
// afcs.out = { ap, lamps, sounds, events, t } (see writeOut)
//
// State keys: ap.key_ap, ap.key_fd, ap.key_hdg_mode (ap.key_hdg), ap.key_nav, ap.key_apr, ap.key_bc, ap.key_alt, ap.key_vs,
// ap.key_flc, ap.key_vnv, ap.key_up / ap.key_dn (ap.key_nose_up / ap.key_nose_dn), ap.key_ga (ap.ga),
// ap.disc (AP DISC / TRIM INT), ap.cws (press/release), ap.hdg_bug (turn, push = sync, set), ap.alt_sel (turn = inner, set),
// ap.alt_sel_outer / ap.alt_sel_inner (turn), ap.met (set "UP"|"DN"|"OFF", press arg "UP"|"DN", release),
// ap.met_up / ap.met_dn (both halves), ap.met_l / ap.met_r (one half: set "UP"|"DN"|"OFF", or the cockpit row's
// "NOSE UP"|"NOSE DN"|"OFF").
// Failures: input("fail", "pitch"|"roll"|"trim"|"system"|"pft", on).
//
// From the sources (CRG = G1000 Cockpit Reference Guide for the Cessna Nav III, 190-00384-13 Rev. B):
// - First press of FD/AP/ALT/VS/VNV/NAV/APR/HDG/GA with the FD off activates the FD in the listed modes; NAV/APR
//   need a valid VOR/LOC signal or an active GPS course, VNV a valid VNV flight plan (CRG p19-20).
// - Vertical modes PIT, ALTS, ALT, VS, FLC, VPTH, ALTV, GS, GP, GA; ALTS armed automatically in PIT, VS, FLC and GA,
//   and under VPTH when the selected altitude comes first, else ALTV (CRG p21).
// - Lateral modes ROL (hold bank or roll wings level), HDG, GPS/VOR/LOC (NAV key, LOC: no glideslope), GPS + GP,
//   VAPP, LOC + GS (APR key), BC (BC key: a valid LOC needed, reverse sensing, no glideslope), GA (CRG p19, p22).
// - CWS button: with the FD off its press turns the FD on in ROL/PIT (CRG p19). GA switch: disengages the AP, constant pitch, wings level (CRG p21-22);
//   on the ground TO/TO (CRG p19); GA starts the missed approach (CRG p50).
// - Sensor loss (other than attitude) reverts that axis to its default mode; attitude loss disengages the AP (CRG p19).
// - AP DISC held: AP off, trim and servo power removed while held, visual and aural alerting (CRG p113);
//   out.ap.trim_interrupt is true while it is held and the AP has power (nothing to remove without it).
// - Alerts PTCH, ROLL, PTRM (MET stuck or trim failure), AFCS (AP and MET unavailable, FD may remain), ELE/AIL
//   mistrim, PFT with an aural alert on completion (CRG p117-118).
// Not stated (closest logical behaviour; confirmed:false in the report): every number (afcs.* rows), the FD laws,
// key-press toggles back to the default mode, the FD key ignored while the AP is engaged, ALT SEL 1000/100 ft,
// UP/DN steps and hold repeat, FLC UP = slower, HDG push = sync, MET with the AP engaged disconnects it (as the
// KAP 140 of IM S3-11), one MET half held -> PTRM (as IM S3-23), flashing times, ALT SEL changed during ALTS -> PIT,
// AP engaged in TO -> ROL/PIT, no altitude capture on the ground, the AFCS keys need a powered display and the FD
// needs attitude; CWS held with the AP engaged releases the servos (out.ap.cws) and its release re-syncs the references
// of the active modes to the aircraft (pitch, bank in ROL, VS, speed in FLC, altitude in ALT) as the GFC 700 usually does;
// the BC steering law (the front course reversed).

const MAX_LOG = 128;
const D2R = Math.PI / 180;
const FPM_PER_KT = 6076.12 / 60;   // unit conversion: 1 kt = 101.27 ft/min

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const deep = (o) => JSON.parse(JSON.stringify(o));
const num = (...xs) => { for (const x of xs) if (isNum(x)) return x; return null; };
const LAT_NAV = ["GPS", "VOR", "LOC", "VAPP", "BC"];
const AIR_VERT = ["ALT", "ALTS", "ALTV", "VS", "FLC", "VPTH"];

export function createAfcs(P, opts = {}) {
  const v = (id) => P.v(id);
  const bankMax = v("afcs.bank_max_deg");
  const rolLevel = v("afcs.rol_level_deg");
  const hdgGain = v("afcs.hdg_gain");
  const [navKdot, navMax] = v("afcs.nav_intercept");
  const navCap = v("afcs.nav_cap_dots");
  const gsCap = v("afcs.gs_cap_dots");
  const [pLo, pHi] = v("afcs.pitch_limits_deg");
  const pitchStep = v("sys.ap_pitch_step_deg");
  const vsStep = v("sys.ap_vs_step_fpm");
  const vsMax = v("sys.ap_vs_max_fpm");
  const altStep = v("sys.ap_alt_step_ft");
  const selInner = v("sys.ap_alt_sel_step_ft");
  const selOuter = v("afcs.alt_sel_outer_ft");
  const [selLo, selHi] = v("sys.ap_alt_sel_range_ft");
  const flcStep = v("afcs.flc_step_kt");
  const [flcLo, flcHi] = v("afcs.flc_range_kt");
  const lead = v("afcs.alts_lead_s");
  const altsMin = v("afcs.alts_min_ft");
  const doneFt = v("afcs.alt_done_ft");
  const doneFpm = v("afcs.alt_done_fpm");
  const altVsMax = v("afcs.alt_hold_vs_max_fpm");
  const pathGain = v("afcs.path_gain_per_min");
  const pathDeg = v("afcs.path_default_deg");
  const vpthCap = v("afcs.vpth_cap_ft");
  const [flcKp, flcKd, flcTau] = v("afcs.flc_gains");
  const [toPitch, gaPitch] = v("afcs.toga_pitch_deg");
  const [ratePitch, rateRoll] = v("afcs.cmd_rate_dps");
  const flashS = v("afcs.flash_s");
  const pftS = v("afcs.pft_s");
  const discTone = v("afcs.disc_tone_s");
  const discFlash = v("afcs.disc_flash_s");
  const metStuckS = v("afcs.met_stuck_s");
  const mistrimFrac = v("afcs.mistrim_frac");
  const mistrimS = v("afcs.mistrim_s");
  const [rep0, rep1] = v("afcs.updn_repeat_s");
  const skipPft = opts.start === "air" || opts.start === "running";

  const fresh = () => ({
    t: 0,
    on: false, fd: false,
    lat: null, latArmed: null, latKey: null, latSrc: null,
    vert: null, vnvArmed: false, gsArmed: false, gpArmed: false,
    ref: { hdg: 360, altSel: 0, alt: 0, vs: 0, flc: null, pitch: 0, roll: 0, capVs: 0, capTgt: null },
    cmd: { pitch: null, roll: null },
    flash: { lat: 0, vert: 0 },
    disc: null,                 // { abnormal, why, tone: s left | null (until acknowledged), flash: s left | null }
    pft: "off", pftT: 0, apPw: false, powered: false,
    fail: { pitch: false, roll: false, trim: false, system: false, pft: false },
    held: { disc: false, up: null, dn: null, cws: false },
    met: { l: null, r: null, t: 0, stuck: false, cmd: 0 },
    mis: { ele: 0, ail: 0, eleDir: 0, ailDir: 0 },
    ias: null, iasRate: 0,
    nav: null, env: null,
    pw: { ap: false, keys: false, ahrs: false, adc: false },
    missedSeq: 0,
  });
  let S = fresh();
  const sounds = [];
  const events = [];
  const push = (arr, o) => { arr.push({ t: Math.round(S.t * 1000) / 1000, ...o }); if (arr.length > MAX_LOG) arr.splice(0, arr.length - MAX_LOG); };
  const snd = (kind, o) => push(sounds, { kind, ...o });
  const evt = (kind, o) => push(events, { kind, ...o });

  // ---- availability ----
  const keysOn = () => S.pw.keys;
  const fdAvail = () => S.pw.keys && S.pw.ahrs;
  const adcOk = () => S.pw.adc;
  const trimInterrupt = () => S.held.disc;
  const apBlock = () => {
    if (!S.pw.ahrs) return "attitude";
    if (!S.pw.keys) return "display";
    if (!S.pw.ap) return "power";
    if (S.fail.pitch) return "pitch";
    if (S.fail.roll) return "roll";
    if (S.fail.system) return "system";
    if (S.pft !== "pass") return "pft";
    if (S.held.disc) return "disc";
    return null;
  };
  const metAvail = () => S.pw.ap && S.pft === "pass" && !S.fail.system && !S.fail.trim && !trimInterrupt();

  // ---- the aircraft as last seen ----
  const E = () => S.env || {};
  const curAlt = () => num(E().alt_ft) ?? 0;
  const curVs = () => num(E().vs_fpm) ?? 0;
  const curIas = () => num(E().ias_kt) ?? 0;
  const curPitch = () => num(E().pitch_deg) ?? 0;
  const curRoll = () => num(E().roll_deg) ?? 0;
  const curHdg = () => num(E().hdg_deg) ?? 0;
  const onGround = () => !!E().onGround;

  // ---- mode changes ----
  function setLat(m, why, flash) {
    const from = S.lat;
    S.lat = m;
    if (m === "ROL") { const r = curRoll(); S.ref.roll = Math.abs(r) < rolLevel ? 0 : clamp(r, -bankMax, bankMax); }
    if (!LAT_NAV.includes(m) && !S.latArmed) { S.latKey = null; S.latSrc = null; }
    if (flash) S.flash.lat = flashS;
    else if (from !== m) S.flash.lat = 0;
    if (from !== m) evt("mode", { axis: "lat", from, to: m, why: why || "key" });
  }
  function setVert(m, why, flash) {
    const from = S.vert;
    S.vert = m;
    if (m === "PIT") S.ref.pitch = clamp(curPitch(), pLo, pHi);
    if (flash) S.flash.vert = flashS;
    else if (from !== m) S.flash.vert = 0;
    if (from !== m) evt("mode", { axis: "vert", from, to: m, why: why || "key" });
  }
  function fdOn(lat = "ROL", vert = "PIT") {
    S.fd = true;
    S.cmd = { pitch: curPitch(), roll: curRoll() };
    S.latArmed = null; S.latKey = null; S.latSrc = null;
    S.vnvArmed = false; S.gsArmed = false; S.gpArmed = false;
    setLat(lat); setVert(vert);
    evt("fd", { on: true });
  }
  function fdOff(why) {
    if (!S.fd) return;
    S.fd = false;
    S.lat = null; S.vert = null; S.latArmed = null; S.latKey = null; S.latSrc = null;
    S.vnvArmed = false; S.gsArmed = false; S.gpArmed = false;
    S.cmd = { pitch: null, roll: null };
    S.flash = { lat: 0, vert: 0 };
    evt("fd", { on: false, why: why || "key" });
  }
  const ensureFd = () => { if (!S.fd) fdOn(); };

  function disconnect(abnormal, why) {
    if (!S.on) return;
    S.on = false;
    S.held.up = null; S.held.dn = null;
    S.disc = { abnormal, why, tone: abnormal ? null : discTone, flash: abnormal ? null : discFlash };
    snd("ap_disconnect", { on: true, abnormal, why, dur_s: abnormal ? null : discTone });
    evt("ap", { on: false, why, abnormal });
  }
  function silence() {
    if (S.disc && (S.disc.tone == null || S.disc.tone > 0)) snd("ap_disconnect", { on: false });
    S.disc = null;
  }

  // ---- keys ----
  function apKey() {
    if (!keysOn()) return;
    if (S.on) { disconnect(false, "ap_key"); return; }
    const b = apBlock();
    if (b) { evt("ap_refused", { why: b }); return; }
    if (S.disc) silence();
    if (!S.fd) fdOn();
    if (S.lat === "TO" || S.vert === "TO") { setLat("ROL"); setVert("PIT"); }
    S.on = true;
    evt("ap", { on: true });
  }
  function fdKey() {
    if (!keysOn() || S.on) return;
    if (S.fd) fdOff("key"); else if (fdAvail()) fdOn();
  }
  function hdgKey() {
    if (!fdAvail()) return;
    if (S.fd && S.lat === "HDG") { setLat("ROL"); return; }
    ensureFd();
    setLat("HDG");
  }
  function navKey(key) {
    if (!fdAvail()) return;
    const n = S.nav || snap(null);
    if (S.fd && S.latKey === key && (LAT_NAV.includes(S.lat) || S.latArmed)) {      // second press: cancel
      S.latArmed = null; S.gsArmed = false; S.gpArmed = false;
      if (LAT_NAV.includes(S.lat)) setLat("ROL"); else { S.latKey = null; S.latSrc = null; }
      if (S.vert === "GS" || S.vert === "GP") setVert("PIT");
      return;
    }
    let mode = null;
    let ilsViaGps = false;
    if (key === "BC") {                                                // CRG p19: a valid LOC signal on the selected receiver
      if (n.src === "GPS" || n.kind !== "LOC" || !n.valid) return;
      mode = "BC";
    } else if (n.src === "GPS") {
      if (key === "APR" && n.gps.apr && n.gps.apr.ils) ilsViaGps = true;
      else if (!n.gps.valid) return;
      mode = "GPS";
    } else if (n.kind === "LOC" && n.valid) mode = "LOC";
    else if (n.kind === "VOR" && n.valid) mode = key === "APR" ? "VAPP" : "VOR";
    if (!mode) return;
    ensureFd();
    S.gsArmed = false; S.gpArmed = false;
    S.latKey = key;
    S.latSrc = n.src;
    if (S.vert === "GS" || S.vert === "GP") setVert("PIT");
    if (ilsViaGps) {
      // GPS keeps steering (if it already does); LOC and GS arm for the switch of the CDI to the localizer
      S.latArmed = "LOC";
      S.gsArmed = true;
      if (S.lat !== "GPS" && n.gps.valid && Math.abs(n.gps.dots) <= navCap) setLat("GPS", "capture", true);
      return;
    }
    const dots = mode === "GPS" ? n.gps.dots : n.dots;
    if (S.lat === mode) S.latArmed = null;
    else if (Math.abs(dots) <= navCap) { S.latArmed = null; setLat(mode, "capture", true); } else S.latArmed = mode;
    if (key === "APR" && mode === "LOC") S.gsArmed = true;
    if (key === "APR" && mode === "GPS" && n.gps.apr && n.gps.apr.gp) S.gpArmed = true;
  }
  function vertKey(m) {
    if (!fdAvail() || !adcOk()) return;
    if (S.fd && S.vert === m) { setVert("PIT"); return; }
    ensureFd();
    if (m === "ALT") S.ref.alt = Math.round(curAlt() / altStep) * altStep;
    if (m === "VS") S.ref.vs = clamp(Math.round(curVs() / vsStep) * vsStep, -vsMax, vsMax);
    if (m === "FLC") S.ref.flc = clamp(Math.round(curIas() / flcStep) * flcStep, flcLo, flcHi);
    setVert(m);
  }
  function vnvKey() {
    if (!fdAvail() || !adcOk()) return;
    if (S.fd && (S.vnvArmed || S.vert === "VPTH")) {
      S.vnvArmed = false;
      if (S.vert === "VPTH" || S.vert === "ALTV") setVert("PIT");
      return;
    }
    const vn = (S.nav || snap(null)).vnav;
    if (!vn || vn.status === "none") return;                         // CRG p20: valid VNV flight plan needed
    ensureFd();
    S.vnvArmed = true;
  }
  function upDn(sgn) {
    if (!S.fd || !keysOn()) return;
    switch (S.vert) {
      case "PIT": S.ref.pitch = clamp(Math.round((S.ref.pitch + sgn * pitchStep) * 1000) / 1000, pLo, pHi); break;
      case "VS": S.ref.vs = clamp(S.ref.vs + sgn * vsStep, -vsMax, vsMax); break;
      case "FLC": S.ref.flc = clamp((S.ref.flc ?? curIas()) - sgn * flcStep, flcLo, flcHi); break;   // nose up = slower
      case "ALT": S.ref.alt += sgn * altStep; break;
      default: return;
    }
    evt("ref", { vert: S.vert, sgn });
  }
  function gaKey() {
    if (!fdAvail()) return;
    if (S.on) disconnect(false, "ga");
    if (!S.fd) fdOn(onGround() ? "TO" : "GA", onGround() ? "TO" : "GA");
    S.latArmed = null; S.vnvArmed = false; S.gsArmed = false; S.gpArmed = false;
    if (onGround()) { setLat("TO"); setVert("TO"); return; }
    setLat("GA"); setVert("GA");
    S.missedSeq += 1;
    evt("missed_approach", { seq: S.missedSeq });                    // CRG p50
  }
  // CWS (CRG p19 for the FD activation; the rest is the usual GFC 700 behaviour, confirmed:false in the controls file)
  function cwsPress() {
    S.held.cws = true;
    if (!S.fd && fdAvail()) fdOn();
    if (S.on) evt("cws", { on: true });
  }
  function cwsRelease() {
    if (!S.held.cws) return;
    S.held.cws = false;
    if (S.on) evt("cws", { on: false });
    if (!S.fd) return;
    if (S.lat === "ROL") setLat("ROL", "cws");
    switch (S.vert) {
      case "PIT": S.ref.pitch = clamp(curPitch(), pLo, pHi); break;
      case "VS": S.ref.vs = clamp(Math.round(curVs() / vsStep) * vsStep, -vsMax, vsMax); break;
      case "FLC": S.ref.flc = clamp(Math.round(curIas() / flcStep) * flcStep, flcLo, flcHi); break;
      case "ALT": S.ref.alt = Math.round(curAlt() / altStep) * altStep; break;
      default: break;
    }
    evt("ref", { vert: S.vert, cws: true });
  }
  function discPress() {
    S.held.disc = true;
    if (S.on) { disconnect(false, "disc"); return; }
    if (S.disc) silence();                                           // acknowledges an abnormal disconnect
  }
  function setAltSel(x) {
    if (!isNum(x)) return;
    const old = S.ref.altSel;
    S.ref.altSel = clamp(Math.round(x), selLo, selHi);
    if (S.ref.altSel !== old && S.fd && S.vert === "ALTS") setVert("PIT", "alt_sel");
  }
  const metDir = (a) => (a === "UP" || a === "up" || a === "NOSE UP" || a === 1 ? "UP"
    : a === "DN" || a === "dn" || a === "DOWN" || a === "NOSE DN" || a === "NOSE DOWN" || a === -1 ? "DN" : null);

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
    const release = kind === "release";
    if (kind === "fail") {
      if (!Object.prototype.hasOwnProperty.call(S.fail, k)) return false;
      const on = arg === undefined ? true : !!arg;
      if (S.fail[k] !== on) { S.fail[k] = on; evt("fail", { what: k, on }); }
      if (k === "pft" && on && S.pft === "pass") S.pft = "fail";
      return true;
    }
    switch (k) {
      case "ap.key_ap": if (press) apKey(); return true;
      case "ap.key_fd": if (press) fdKey(); return true;
      case "ap.key_hdg_mode": case "ap.key_hdg": if (press) hdgKey(); return true;
      case "ap.key_nav": if (press) navKey("NAV"); return true;
      case "ap.key_apr": if (press) navKey("APR"); return true;
      case "ap.key_bc": if (press) navKey("BC"); return true;
      case "ap.cws":
        if (press || (kind === "set" && arg && arg !== "OFF")) cwsPress();
        else if (release || kind === "set") cwsRelease();
        return true;
      case "ap.key_alt": if (press) vertKey("ALT"); return true;
      case "ap.key_vs": if (press) vertKey("VS"); return true;
      case "ap.key_flc": if (press) vertKey("FLC"); return true;
      case "ap.key_vnv": if (press) vnvKey(); return true;
      case "ap.key_up": case "ap.key_nose_up": case "ap.key_dn": case "ap.key_nose_dn": {
        const up = k.endsWith("up");
        const slot = up ? "up" : "dn";
        if (press) { upDn(up ? 1 : -1); S.held[slot] = { t: 0, next: rep0 }; } else if (release) S.held[slot] = null;
        return true;
      }
      case "ap.key_ga": case "ap.ga": if (press) gaKey(); return true;
      case "ap.disc":
        if (press || (kind === "set" && arg)) discPress();
        else if (release || kind === "set") S.held.disc = false;
        return true;
      case "ap.hdg_bug":
        if (!keysOn()) return true;
        if (kind === "turn") S.ref.hdg = 1 + ((((S.ref.hdg - 1 + Math.trunc(Number(arg) || 0)) % 360) + 360) % 360);
        else if (press) S.ref.hdg = 1 + ((((Math.round(curHdg()) - 1) % 360) + 360) % 360);   // push = sync
        else if (kind === "set" && isNum(Number(arg))) S.ref.hdg = 1 + ((((Math.round(Number(arg)) - 1) % 360) + 360) % 360);
        return true;
      case "ap.alt_sel": case "ap.alt_sel_inner": case "ap.alt_sel_outer":
        if (!keysOn()) return true;
        if (kind === "turn") setAltSel(S.ref.altSel + Math.trunc(Number(arg) || 0) * (k === "ap.alt_sel_outer" ? selOuter : selInner));
        else if (kind === "set") setAltSel(Number(arg));
        return true;
      case "ap.met": case "ap.met_up": case "ap.met_dn": {
        let d = k === "ap.met_up" ? "UP" : k === "ap.met_dn" ? "DN" : metDir(arg);
        if (release || (kind === "set" && !metDir(arg))) d = null;
        if (press || release || kind === "set") { S.met.l = d; S.met.r = d; }
        return true;
      }
      case "ap.met_l": case "ap.met_r": {
        const side = k === "ap.met_l" ? "l" : "r";
        if (kind === "set" || press) S.met[side] = metDir(arg); else if (release) S.met[side] = null;
        return true;
      }
      default: return false;
    }
  }

  // ---- navigation snapshot (what the modes need from navOut) ----
  function snap(no) {
    const o = no || {};
    const cdi = o.cdi || {};
    const src = cdi.source === "NAV1" || cdi.source === "NAV2" ? cdi.source : "GPS";
    const g = o.gps || null;
    const ga = g && g.approach ? g.approach : null;
    const gps = {
      valid: !!(g && g.active && isNum(g.dtk) && isNum(g.dev_dots)),
      crs: g ? num(g.dtk) : null,
      dots: g ? num(g.dev_dots) ?? 0 : 0,
      apr: ga ? { active: !!ga.active, missed: !!ga.missed, ils: ga.type === "ILS" || ga.type === "LOC" || !!ga.nav, gp: ga.type === "RNAV" || !!(g.gp && g.gp.valid) } : null,
      gp: g && g.gp && g.gp.valid && isNum(g.gp.dots) ? { dots: g.gp.dots, devFt: num(g.gp.dev_ft), angle: num(g.gp.angle_deg, ga && ga.gp_angle_deg) } : null,
      ilsCapture: !!(g && g.ils_capture),
    };
    let kind = null;
    let valid = false;
    let crs = null;
    let dots = null;
    let gs = null;
    if (src === "GPS") {
      kind = "GPS"; valid = gps.valid; crs = gps.crs; dots = gps.dots;
    } else {
      const r = o[src.toLowerCase()] || {};
      kind = r.kind === "VOR" || r.kind === "LOC" ? r.kind : cdi.kind === "VOR" || cdi.kind === "LOC" ? cdi.kind : null;
      dots = num(r.dots, typeof r.dev_dots === "number" ? r.dev_dots : null, cdi.dev_dots);
      crs = kind === "LOC" ? num(r.crs, cdi.crs) : num(r.obs, cdi.crs, cdi.obs);
      valid = !!kind && r.inRange !== false && isNum(dots) && isNum(crs);
      if (kind === "LOC") {
        const gv = r.gsValid !== undefined ? !!r.gsValid : !!cdi.gsValid;
        const gd = num(r.gs_dots, cdi.gs_dots);
        const dist = num(r.gs_dist_nm, r.dist_thr_nm, typeof r.dme === "number" ? r.dme : null);
        const devDeg = num(r.gs_dev_deg);
        let devFt = num(r.gs_dev_ft);
        if (devFt == null && devDeg != null && dist != null) devFt = -Math.tan(devDeg * D2R) * dist * 6076.12;
        gs = gv && isNum(gd) ? { dots: gd, devFt, angle: num(r.gs_angle_deg) } : null;
      }
    }
    const vn = o.vnav || (g && g.vnav) || null;
    return {
      src, kind, valid, crs, dots: dots ?? 0, gs, gps,
      vnav: vn ? { status: vn.status || "none", tgt: vn.target && isNum(vn.target.alt_ft) ? vn.target.alt_ft : null, vdev: num(vn.vdev_ft), vsTgt: num(vn.vs_tgt_fpm), fpa: num(vn.fpa_deg) } : null,
    };
  }

  // ---- step ----
  function step(dt, env = {}, pwr = {}, navOut = null) {
    const h = Math.max(0, Number(dt) || 0);
    S.t += h;
    const e = env || {};
    const p = pwr || {};
    S.env = {
      alt_ft: num(e.alt_ft), ias_kt: num(e.ias_kt), tas_kt: num(e.tas_kt), gs_kt: num(e.gs_kt), vs_fpm: num(e.vs_fpm),
      hdg_deg: num(e.hdg_deg), trk_deg: num(e.trk_deg), pitch_deg: num(e.pitch_deg), roll_deg: num(e.roll_deg), onGround: !!e.onGround,
    };
    const disp = !!(p.pfd || p.mfd);
    S.pw = {
      ap: !!p.ap,
      keys: disp,
      ahrs: (p.ahrs !== undefined ? !!p.ahrs : !!p.pfd || !!p.mfd) && e.ahrsValid !== false,
      adc: (p.adc !== undefined ? !!p.adc : !!p.pfd || !!p.mfd) && e.adcValid !== false,
    };
    S.nav = snap(navOut);

    // preflight test on power-up (CRG p118)
    if (S.pw.ap && !S.apPw) {
      if (skipPft && !S.powered) S.pft = S.fail.pft ? "fail" : "pass";
      else { S.pft = "running"; S.pftT = 0; }
      S.powered = true;
    } else if (!S.pw.ap) S.pft = "off";
    S.apPw = S.pw.ap;
    if (S.pft === "running") {
      S.pftT += h;
      if (S.pftT >= pftS - 1e-9) { S.pft = S.fail.pft ? "fail" : "pass"; snd("pft_done", { pass: S.pft === "pass" }); evt("pft", { pass: S.pft === "pass" }); }
    }

    // airspeed trend (FLC)
    const ias = curIas();
    if (S.ias == null || h <= 0) S.iasRate = S.iasRate || 0;
    else S.iasRate += ((ias - S.ias) / h - S.iasRate) * Math.min(1, h / flcTau);
    S.ias = ias;

    // losses: attitude -> AP off and FD off (abnormal); AP power or AFCS failure -> AP off (abnormal)
    if (S.on) {
      const b = apBlock();
      if (b && b !== "disc") disconnect(true, b);
    }
    if (S.fd && !fdAvail()) fdOff(S.pw.ahrs ? "display" : "attitude");
    if (S.disc) {
      if (S.disc.tone != null && S.disc.tone > 0) { S.disc.tone -= h; if (S.disc.tone <= 1e-9) { S.disc.tone = 0; snd("ap_disconnect", { on: false }); } }
      if (S.disc.flash != null && S.disc.flash > 0) S.disc.flash = Math.max(0, S.disc.flash - h);
      if (S.disc.tone === 0 && S.disc.flash === 0) S.disc = null;
    }

    if (S.fd) modeLogic(h);
    S.flash.lat = Math.max(0, S.flash.lat - h);
    S.flash.vert = Math.max(0, S.flash.vert - h);

    // NOSE UP / NOSE DN held
    for (const [slot, sgn] of [["up", 1], ["dn", -1]]) {
      const hd = S.held[slot];
      if (!hd) continue;
      hd.t += h;
      while (hd.t >= hd.next - 1e-9) { upDn(sgn); hd.next += rep1; }
    }

    // manual electric trim
    const m = S.met;
    const both = m.l && m.l === m.r ? m.l : null;
    const oneHalf = (m.l || m.r) && !both;
    m.t = oneHalf ? m.t + h : 0;
    if (oneHalf && !m.stuck && m.t >= metStuckS - 1e-9) { m.stuck = true; evt("alert", { id: "PTRM", on: true, why: "met" }); }
    if (!m.l && !m.r && m.stuck) { m.stuck = false; evt("alert", { id: "PTRM", on: false, why: "met" }); }
    const cmd = both && metAvail() && !m.stuck ? (both === "UP" ? 1 : -1) : 0;
    if (cmd && S.on) disconnect(false, "met");
    if (cmd !== m.cmd) evt("trim", { cmd });
    m.cmd = cmd;

    // mistrim: sustained servo effort while engaged
    for (const [ax, key] of [["ele", "ap_elev"], ["ail", "ap_ail"]]) {
      const x = num(e[key]) ?? 0;
      const dir = S.on && Math.abs(x) >= mistrimFrac ? Math.sign(x) : 0;
      const dk = ax + "Dir";
      if (dir && dir === S.mis[dk]) S.mis[ax] += h; else S.mis[ax] = dir ? h : 0;
      S.mis[dk] = dir;
    }

    fdCommands(h);
    writeOut();
    return out;
  }

  function modeLogic() {
    const n = S.nav;
    const alt = curAlt();
    const vs = curVs();
    // sensor loss (CRG p19): air data -> PIT; navigation -> ROL
    if (!adcOk()) {
      if (AIR_VERT.includes(S.vert)) setVert("PIT", "sensor", true);
      S.vnvArmed = false;
    }
    if (S.latKey) {
      const viaGps = S.latSrc === "GPS" && S.latArmed === "LOC";
      if (n.src !== S.latSrc) {
        if (viaGps && n.kind === "LOC") S.latSrc = n.src;                  // automatic CDI switch to the localizer
        else {                                                              // CDI source changed: revert
          S.latArmed = null; S.gsArmed = false; S.gpArmed = false;
          if (LAT_NAV.includes(S.lat)) setLat("ROL", "source", true); else { S.latKey = null; S.latSrc = null; }
          if (S.vert === "GS" || S.vert === "GP") setVert("PIT", "source", true);
        }
      }
    }
    if (LAT_NAV.includes(S.lat)) {
      const ok = S.lat === "GPS" ? n.gps.valid : n.valid && n.src === S.latSrc && (S.lat !== "BC" || n.kind === "LOC");
      if (!ok) {
        S.latArmed = null; S.gsArmed = false; S.gpArmed = false;
        setLat("ROL", "signal", true);
        if (S.vert === "GS" || S.vert === "GP") setVert("PIT", "signal", true);
      }
    }
    // lateral capture
    if (S.latArmed) {
      const m = S.latArmed;
      const ok = m === "GPS" ? n.gps.valid : n.valid && n.src === S.latSrc && (m === "LOC" || m === "BC" ? n.kind === "LOC" : n.kind === "VOR");
      const dots = m === "GPS" ? n.gps.dots : n.dots;
      if (ok && Math.abs(dots) <= navCap) { S.latArmed = null; setLat(m, "capture", true); }
    }
    // glideslope / glidepath (armed only with their lateral mode active or armed)
    if (S.gsArmed && S.lat !== "LOC" && S.latArmed !== "LOC") S.gsArmed = false;
    if (S.gpArmed && S.lat !== "GPS" && S.latArmed !== "GPS") S.gpArmed = false;
    if (S.vert === "GS" && !(S.lat === "LOC" && n.gs)) setVert("PIT", "signal", true);
    if (S.vert === "GP" && !(S.lat === "GPS" && n.gps.gp)) setVert("PIT", "signal", true);
    if (S.gsArmed && S.lat === "LOC" && n.gs && Math.abs(n.gs.dots) <= gsCap) { S.gsArmed = false; S.vnvArmed = false; setVert("GS", "capture", true); }
    if (S.gpArmed && S.lat === "GPS" && n.gps.gp && Math.abs(n.gps.gp.dots) <= gsCap) { S.gpArmed = false; S.vnvArmed = false; setVert("GP", "capture", true); }
    // vertical path
    const vn = n.vnav;
    if ((S.vnvArmed || S.vert === "VPTH") && (!vn || vn.status === "none")) {
      S.vnvArmed = false;
      if (S.vert === "VPTH" || S.vert === "ALTV") setVert("PIT", "vnav", true);
    }
    if (S.vert === "VPTH" && vn && (vn.status !== "descent" || vn.vdev == null)) setVert("PIT", "vnav", true);
    if (S.vnvArmed && adcOk() && S.vert !== "VPTH" && !["GS", "GP", "TO", "ALTS", "ALTV"].includes(S.vert) && vn && vn.status === "descent"
      && isNum(vn.vdev) && Math.abs(vn.vdev) <= vpthCap && S.ref.altSel < alt - altsMin) setVert("VPTH", "capture", true);
    // altitude capture: ALTS (selected) or ALTV (VNV target); not on the ground
    if (adcOk() && !onGround()) {
      const armed = armedList();
      for (const which of ["ALTS", "ALTV"]) {
        if (!armed.includes(which)) continue;
        const tgt = which === "ALTS" ? S.ref.altSel : vn && vn.tgt;
        if (!isNum(tgt)) continue;
        const err = tgt - alt;
        const band = Math.max(altsMin, Math.abs(vs) * lead / 60);
        if ((err * vs > 0 || Math.abs(err) <= altsMin) && Math.abs(err) <= band) {
          S.ref.capVs = Math.max(Math.abs(vs), altVsMax);
          S.ref.capTgt = tgt;
          setVert(which, "capture", true);
          break;
        }
      }
      if ((S.vert === "ALTS" || S.vert === "ALTV") && isNum(S.ref.capTgt) && Math.abs(S.ref.capTgt - alt) <= doneFt && Math.abs(vs) <= doneFpm) {
        S.ref.alt = S.ref.capTgt;
        setVert("ALT", "capture", true);
      }
    }
  }

  // Armed vertical modes (CRG p21 footnotes), in the order the PFD shows them.
  function armedList() {
    const a = [];
    if (!S.fd) return a;
    const vn = S.nav && S.nav.vnav;
    const tgtFirst = vn && isNum(vn.tgt) && vn.tgt > S.ref.altSel;          // VNV target reached before the selected altitude
    if (["PIT", "VS", "FLC", "GA"].includes(S.vert)) a.push("ALTS");
    if (S.vert === "VPTH") a.push(tgtFirst ? "ALTV" : "ALTS");
    if (S.vnvArmed && S.vert !== "VPTH") a.push("VPTH");
    if (S.gsArmed) a.push("GS");
    if (S.gpArmed) a.push("GP");
    return a;
  }

  // ---- flight director ----
  function fdCommands(h) {
    if (!S.fd) { S.cmd = { pitch: null, roll: null }; return; }
    const e = E();
    const n = S.nav;
    const hdg = curHdg();
    const gsKt = num(e.gs_kt, e.tas_kt, e.ias_kt) ?? 0;
    const trk = isNum(e.trk_deg) && gsKt > 1 ? e.trk_deg : hdg;
    let roll = 0;
    switch (S.lat) {
      case "ROL": roll = S.ref.roll; break;
      case "HDG": roll = wrap180(S.ref.hdg - hdg) * hdgGain; break;
      case "GPS": case "VOR": case "LOC": case "VAPP": {
        const crs = S.lat === "GPS" ? n.gps.crs : n.crs;
        const dots = S.lat === "GPS" ? n.gps.dots : n.dots;
        if (isNum(crs)) roll = wrap180(crs + clamp(dots * navKdot, -navMax, navMax) - trk) * hdgGain;
        break;
      }
      case "BC":                                                           // the back course: front course + 180, needle reversed
        if (isNum(n.crs)) roll = wrap180(n.crs + 180 - clamp(n.dots * navKdot, -navMax, navMax) - trk) * hdgGain;
        break;
      default: roll = 0;                                                  // TO, GA: wings level
    }
    roll = clamp(roll, -bankMax, bankMax);

    const pitch = curPitch();
    const vKt = num(e.tas_kt, e.ias_kt) ?? 0;
    const vFpm = vKt * FPM_PER_KT;
    const air = !e.onGround && vFpm > 1;
    const gamma = air ? Math.atan2(curVs(), vFpm) / D2R : 0;
    const fromVs = (vsT) => (air ? pitch - gamma + Math.atan2(vsT, vFpm) / D2R : pitch);
    const pathVs = (angle, devFt) => {
      const base = -(gsKt * FPM_PER_KT) * Math.tan((isNum(angle) ? angle : pathDeg) * D2R);
      return clamp(base - pathGain * (isNum(devFt) ? devFt : 0), -vsMax, vsMax);
    };
    const alt = curAlt();
    let tp;
    switch (S.vert) {
      case "PIT": tp = S.ref.pitch; break;
      case "VS": tp = fromVs(S.ref.vs); break;
      case "ALT": tp = fromVs(clamp((S.ref.alt - alt) * 60 / lead, -altVsMax, altVsMax)); break;
      case "ALTS": case "ALTV": {
        const lim = Math.max(S.ref.capVs || 0, altVsMax);
        tp = fromVs(clamp(((S.ref.capTgt ?? alt) - alt) * 60 / lead, -lim, lim));
        break;
      }
      case "FLC": {
        tp = pitch + flcKp * (curIas() - (S.ref.flc ?? curIas())) + flcKd * S.iasRate;
        const dir = Math.abs(S.ref.altSel - alt) > altsMin ? Math.sign(S.ref.altSel - alt) : 0;
        const level = pitch - gamma;                                       // never climb or descend away from ALT SEL
        if ((dir > 0 && tp < level) || (dir < 0 && tp > level)) tp = level;
        break;
      }
      case "GS": tp = fromVs(pathVs(n.gs && n.gs.angle, n.gs && n.gs.devFt)); break;
      case "GP": tp = fromVs(pathVs(n.gps.gp && n.gps.gp.angle, n.gps.gp && n.gps.gp.devFt)); break;
      case "VPTH": {
        const vn = n.vnav;
        const vt = vn && isNum(vn.vsTgt) ? clamp(vn.vsTgt - pathGain * (vn.vdev ?? 0), -vsMax, vsMax) : pathVs(vn && vn.fpa, vn && vn.vdev);
        tp = fromVs(vt);
        break;
      }
      case "TO": tp = toPitch; break;
      case "GA": tp = gaPitch; break;
      default: tp = pitch;
    }
    tp = clamp(tp, pLo, pHi);
    const c = S.cmd;
    const toward = (cur, tgt, rate) => (cur == null ? tgt : cur + clamp(tgt - cur, -rate * h, rate * h));
    if (S.held.cws && S.on) { S.cmd = { pitch: clamp(pitch, pLo, pHi), roll: clamp(curRoll(), -bankMax, bankMax) }; return; }   // the pilot flies
    S.cmd = { pitch: toward(c.pitch, tp, ratePitch), roll: toward(c.roll, roll, rateRoll) };
  }

  // ---- out ----
  const out = { sounds: [], events: [] };
  function writeOut(drain = true) {
    const fd = S.fd;
    const armed = armedList();
    const alerts = [];
    if (S.pft === "running") alerts.push({ id: "PFT", color: "white" });
    if (S.pft === "fail") alerts.push({ id: "PFT", color: "red" });
    if (S.fail.pitch) alerts.push({ id: "PTCH", color: "red" });
    if (S.fail.roll) alerts.push({ id: "ROLL", color: "red" });
    if (S.fail.trim || S.met.stuck) alerts.push({ id: "PTRM", color: "red" });
    if (S.fail.system) alerts.push({ id: "AFCS", color: "red" });
    if (S.mis.ele >= mistrimS - 1e-9) alerts.push({ id: S.mis.eleDir > 0 ? "ELE UP" : "ELE DN", color: "yellow" });
    if (S.mis.ail >= mistrimS - 1e-9) alerts.push({ id: S.mis.ailDir > 0 ? "AIL R" : "AIL L", color: "yellow" });
    const refText = !fd ? "" : S.vert === "ALT" ? `${S.ref.alt}FT` : S.vert === "VS" ? `${S.ref.vs}FPM` : S.vert === "FLC" ? `${S.ref.flc}KT` : "";
    const disc = S.disc ? { abnormal: S.disc.abnormal, why: S.disc.why, tone: S.disc.tone == null || S.disc.tone > 0, flash: S.disc.flash == null || S.disc.flash > 0 } : null;
    out.ap = {
      on: S.on, fd,
      lat: { active: fd ? S.lat : null, armed: fd ? S.latArmed : null, flash: fd && S.flash.lat > 0 },
      vert: { active: fd ? S.vert : null, armed: armed, ref: refText, flash: fd && S.flash.vert > 0 },
      hdg_bug: S.ref.hdg, alt_sel: S.ref.altSel,
      vs_ref: S.ref.vs, flc_ref: S.ref.flc, pitch_ref: S.ref.pitch, alt_ref: S.ref.alt, roll_ref: S.ref.roll,
      cmd_pitch_deg: fd ? S.cmd.pitch : null, cmd_roll_deg: fd ? S.cmd.roll : null,
      alert: disc, alerts,
      box: {
        ap: S.on ? "AP" : disc ? "AP" : "", ap_color: S.on ? "green" : disc ? (disc.abnormal ? "red" : "yellow") : null,
        lat_active: fd ? S.lat : "", lat_armed: fd && S.latArmed ? S.latArmed : "",
        vert_active: fd ? S.vert : "", vert_ref: refText, vert_armed: armed.join(" "),
      },
      pft: S.pft, available: !apBlock(), unavailable_why: apBlock(), fd_available: fdAvail(),
      trim_cmd: S.met.cmd, trim_interrupt: trimInterrupt() && S.pw.ap,   // nothing to interrupt without AP power
      cws: S.on && S.held.cws,                                           // servos released while the pilot flies
      met: { l: S.met.l, r: S.met.r, stuck: S.met.stuck, available: metAvail() },
      nav_key: S.latKey, nav_src: S.latSrc, missed_seq: S.missedSeq,
      // views of the Phase 3 fields (sim/systems.js)
      lmode: fd ? S.lat : "ROL", vmode: fd ? S.vert : "PIT", hdg_bug_deg: S.ref.hdg, alt_sel_ft: S.ref.altSel, vs_fpm: S.ref.vs,
      alt_hold_ft: S.ref.alt, pitch_ref_deg: S.ref.pitch,
    };
    out.lamps = {};
    const lit = {
      afcs_ap: S.on, afcs_fd: fd, afcs_hdg_mode: fd && S.lat === "HDG",
      afcs_nav: fd && S.latKey === "NAV", afcs_apr: fd && S.latKey === "APR", afcs_bc: fd && S.latKey === "BC",
      afcs_alt: fd && S.vert === "ALT", afcs_vs: fd && S.vert === "VS", afcs_flc: fd && S.vert === "FLC",
      afcs_vnv: fd && (S.vnvArmed || S.vert === "VPTH"),
    };
    for (const [id, on] of Object.entries(lit)) if (on) out.lamps[id] = true;
    out.sounds = drain ? sounds.splice(0) : sounds.slice();
    out.events = drain ? events.splice(0) : events.slice();
    out.t = S.t;
  }

  function serialize() { return deep(S); }
  function restore(o) {
    if (!o || !o.ref || !o.fail) throw new Error("afcs: restore() needs an object from serialize()");
    S = { ...fresh(), ...deep(o) };
    sounds.length = 0;
    events.length = 0;
    writeOut();
  }

  writeOut();
  return {
    input, step, serialize, restore,
    get out() { return out; },
  };
}
