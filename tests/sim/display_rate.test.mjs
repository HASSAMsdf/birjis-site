// node --test tests/sim/ : the two screens' redraw turns (Phase 6, lane B, decision ق160; docs/flight-design.md «ترتيب
// التحديث في الإطار»: the PFD at most 15 times a second (30 until the owner asked for 10 to 15), the MFD at most 10, never both in one frame, and an input on a
// screen's bezel answered on the next frame). Drives the real sim/systems.js + sim/avionics.js and draws on a fake canvas
// that only counts; the attitude changes every frame (a turning, pitching aircraft), so both screens always want a redraw.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { createDisplays, pokeFirst } from "../../site/v2/flight/displays.js";
import { createMfdPainter } from "../../site/v2/flight/mfd_av.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const CT = J("data/cockpit-controls.json"), AV = J("data/avionics.json"), W = J("data/world.json");
const APT = W.airports[0], HOME = APT.parking[0];
const PARKED = { tas_ms: 0, rho: 1.204, oat_c: 14, onGround: true, alt_ft: APT.elev_ft, hdg_deg: HOME.hdg, vs_fpm: 0, pitch_deg: 0, roll_deg: 0, x_m: HOME.pos[0], z_m: HOME.pos[1] };

const make = () => createSystems(P, { controls: CT, variant: "2017-2022", seed: 1, start: "cold", avionics: AV, world: W, env: PARKED });
function run(sys, s, dt = 1 / 60) { for (let i = 0; i < Math.round(s / dt); i++) sys.step(dt, PARKED); return sys.out; }
function powered() {
  const s = make();
  for (const id of ["master_bat", "master_alt", "avn_bus1", "avn_bus2"]) s.set(id, "ON");
  run(s, P.v("av.gdu_boot_s") + 1);
  s.press("mfd_ent"); s.release("mfd_ent"); run(s, 0.3);
  return s;
}
// a canvas whose context does nothing (the schedule is what is tested, not the pictures)
function nullCanvas(w, h) {
  const t = { fillStyle: "#000", strokeStyle: "#000", font: "", lineWidth: 1, textAlign: "left", measureText: (x) => ({ width: String(x).length * 8 }), createLinearGradient: () => ({ addColorStop() {} }) };
  const ctx = new Proxy(t, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return { width: w, height: h, getContext: () => ctx };
}
// the page's view (main.js view()) in short, with the attitude, heading and position of frame i
function viewOf(s, i = 0) {
  const o = s.out, pw = o.pwr || {}, hdg = (270 + i * 0.7) % 360;
  return {
    t: o.t, variant: "2017-2022", reversion: !!(o.disp && o.disp.reversion),
    power: { pfd: !!pw.pfd, mfd: !!pw.mfd, gi275: false, gi275Battery: false, adc: true, ahrs: true },
    air: { ias_kt: 100 + (i % 7), tas_kt: 104, gs_kt: 104, alt_ft: 3000 + i, vs_fpm: 60, pitch_deg: 2 + Math.sin(i / 9), roll_deg: 15 * Math.sin(i / 23), hdg_deg: hdg, trk_deg: hdg, slip: 0, turn_dps: 1, aoa: 0.2, oat_c: 10 },
    sb: { ias_kt: 100, alt_ft: 3000 + i, pitch_deg: 2, roll_deg: 0 },
    nav: o.nav, ap: o.ap, radio: o.radio, eng: o.eng, fuel: o.fuel, elec: o.elec, eis: o.eis, vac_inhg: o.vac_inhg, annun: o.annun,
    av: o.av, map: { x_m: 15000 - i * 5.5, z_m: 0, hdg_deg: hdg }, units: { altStep: 20 },
  };
}
// tick the displays every `frameMs` for `ms`, the view changing each frame: the paints of each screen and the frames with both
function drive(D, s, frameMs, ms, t0 = 0) {
  const n = { pfd: 0, mfd: 0, both: 0, frames: 0, gapsP: [], gapsM: [] };
  let lastP = null, lastM = null;
  for (let t = t0, i = 0; t <= t0 + ms; t += frameMs, i++) {
    const o = D.tick(t, viewOf(s, i));
    n.frames++;
    if (o.pfd && o.mfd) n.both++;
    if (o.pfd) { n.pfd++; if (lastP !== null) n.gapsP.push(t - lastP); lastP = t; }
    if (o.mfd) { n.mfd++; if (lastM !== null) n.gapsM.push(t - lastM); lastM = t; }
  }
  return n;
}

test("never both screens in one frame; at 60 frames a second the PFD at most 15 redraws a second and the MFD at most 10", () => {
  const s = powered(), D = createDisplays({ P, variant: "2017-2022", world: W, canvas: nullCanvas });
  const n = drive(D, s, 1000 / 60, 6000);
  assert.equal(n.both, 0, "never both in one frame");
  assert.ok(n.pfd <= 15 * 6 + 1 && n.pfd >= 14 * 6, `PFD ${n.pfd} redraws in 6 s (≤ 15 a second, and close to it)`);
  assert.ok(n.mfd <= 10 * 6 + 1 && n.mfd >= 8 * 6, `MFD ${n.mfd} redraws in 6 s (≤ 10 a second, and close to it)`);
});

test("on a slow frame rate the PFD gets the larger share of the turns (attitude and heading as smooth as the frames allow)", () => {
  const s = powered();
  for (const fps of [10, 15, 20]) {
    const D = createDisplays({ P, variant: "2017-2022", world: W, canvas: nullCanvas });
    const n = drive(D, s, 1000 / fps, 6000);
    assert.equal(n.both, 0, `${fps} fps: never both`);
    assert.equal(n.pfd + n.mfd, n.frames, `${fps} fps: one screen every frame (${n.pfd} + ${n.mfd} of ${n.frames})`);
    const ratio = n.pfd / n.mfd;
    // the PFD is capped at 15 a second now: at 20 frames it may take 15 of them, at 10 and 15 it gets two turns for each of the MFD's
    assert.ok(ratio >= (fps === 20 ? 1.3 : 1.9) && ratio <= 3.5, `${fps} fps: PFD ${n.pfd} : MFD ${n.mfd} = ${ratio.toFixed(2)}`);
    assert.ok(Math.max(...n.gapsM) <= 4 * (1000 / fps) + 1, `${fps} fps: the MFD never waits more than 4 frames (${Math.max(...n.gapsM).toFixed(0)} ms)`);
  }
});

test("how old the PFD's picture gets at 15 a second: a third of a tenth of a second on average, never a full tenth at 50 or 60 frames", () => {
  const s = powered();
  for (const [fps, mean, max] of [[60, 36, 90], [50, 38, 90], [30, 40, 110]]) {
    const D = createDisplays({ P, variant: "2017-2022", world: W, canvas: nullCanvas }), dt = 1000 / fps;
    let last = 0, sum = 0, n = 0, worst = 0;
    for (let t = 0, i = 0; t <= 6000; t += dt, i++) {
      if (D.tick(t, viewOf(s, i)).pfd) last = t;
      if (t < 500) continue;
      sum += t - last + dt / 2; n++; worst = Math.max(worst, t - last + dt);   // the age while this frame is on the screen
    }
    // in a 20 degree-a-second roll (a brisk one for this aircraft) the horizon is then behind by under a degree on average, two at worst
    assert.ok(sum / n <= mean && worst <= max, `${fps} fps: the picture is ${(sum / n).toFixed(0)} ms old on average, ${worst.toFixed(0)} ms at worst`);
  }
});

test("a key on the MFD's bezel repaints the MFD on the next frame, whatever its period (no lag on inputs)", () => {
  const s = powered(), D = createDisplays({ P, variant: "2017-2022", world: W, canvas: nullCanvas });
  // 10 frames a second with the attitude moving: the PFD has most of the turns, the MFD paints every few frames
  let t = 0, i = 0;
  for (; t < 3000; t += 100, i++) D.tick(t, viewOf(s, i));
  // find a frame right after an MFD paint (its next turn is frames away), then press an MFD key and poke
  let o;
  do { o = D.tick(t, viewOf(s, i)); t += 100; i++; } while (!o.mfd);
  const page0 = JSON.stringify(s.out.av.mfd.page);
  s.turn("mfd_fms_outer", 1);   // the page group changes now (sim/systems.js commits an input at once)
  assert.notEqual(JSON.stringify(s.out.av.mfd.page), page0, "the input changed the MFD page");
  D.poke("mfd");
  o = D.tick(t, viewOf(s, i)); t += 100; i++;
  assert.equal(o.mfd, true, "the MFD is repainted on the very next frame");
  assert.equal(o.pfd, false, "and only the MFD in that frame");
  assert.equal(D.stats().mfd.poked, 1, "counted as a poked paint");
  // the same without the poke: the MFD waits for its turn behind the PFD
  const D2 = createDisplays({ P, variant: "2017-2022", world: W, canvas: nullCanvas }), s2 = powered();
  let t2 = 0, k = 0;
  for (; t2 < 3000; t2 += 100, k++) D2.tick(t2, viewOf(s2, k));
  do { o = D2.tick(t2, viewOf(s2, k)); t2 += 100; k++; } while (!o.mfd);
  s2.turn("mfd_fms_outer", 1);
  o = D2.tick(t2, viewOf(s2, k));
  assert.equal(o.mfd, false, "without the poke the MFD would have waited (the PFD's turn)");
});

test("a knob turned every frame on one bezel never freezes the other screen: neither goes two periods without a paint, never both in one frame (review B-1)", () => {
  const s = powered();
  const PERIOD = { pfd: 1000 / 15, mfd: 100 };
  for (const who of ["mfd", "pfd"]) {
    const D = createDisplays({ P, variant: "2017-2022", world: W, canvas: nullCanvas });
    const last = { pfd: null, mfd: null }, gap = { pfd: 0, mfd: 0 }, n = { pfd: 0, mfd: 0 };
    let both = 0;
    // 60 frames a second; one input a frame on that bezel for 2 s (a knob turned or the joystick dragged)
    for (let t = 0, i = 0; t <= 3000; t += 1000 / 60, i++) {
      if (t >= 500 && t <= 2500) D.poke(who);
      const o = D.tick(t, viewOf(s, i));
      if (o.pfd && o.mfd) both++;
      for (const k of ["pfd", "mfd"]) {
        // the time since the screen's last paint, at every frame of the drag (a screen never painted again shows too)
        if (t > 500 && t <= 2500 && last[k] !== null) gap[k] = Math.max(gap[k], t - last[k]);
        if (o[k]) { n[k]++; last[k] = t; }
      }
    }
    assert.equal(both, 0, `${who}: never both screens in one frame`);
    for (const k of ["pfd", "mfd"]) assert.ok(gap[k] <= 2 * PERIOD[k] + 1e-6, `${who} poked every frame: the ${k.toUpperCase()}'s longest gap ${gap[k].toFixed(0)} ms > ${(2 * PERIOD[k]).toFixed(0)} ms`);
  }
  // the bezel knobs that set what the PFD shows (heading bug, selected altitude, course, baro) poke the PFD first, from
  // either bezel; the MFD's own keys and knobs poke the MFD first
  const CTL = J("data/cockpit-controls.json");
  const rows = Array.isArray(CTL) ? CTL : CTL.controls;
  const byId = new Map(rows.map((c) => [c.id, c]));
  for (const id of ["hdg", "alt_sel_outer", "alt_sel", "mfd_crs", "mfd_baro"]) assert.equal(pokeFirst(byId.get(id)), "pfd", id);
  for (const id of ["mfd_fms_outer", "mfd_fms_inner", "mfd_joystick", "mfd_ent", "mfd_softkey_3", "mfd_com_inner"]) assert.equal(pokeFirst(byId.get(id)), "mfd", id);
  for (const id of ["softkey_8"]) assert.equal(pokeFirst(byId.get(id)), "pfd", id);
  assert.equal(pokeFirst(undefined), "pfd");
});

test("a poke on a screen whose drawing did not change paints nothing and leaves the screen to its period", () => {
  const s = powered(), D = createDisplays({ P, variant: "2017-2022", world: W, canvas: nullCanvas });
  const v = viewOf(s, 0);
  D.tick(0, v); D.tick(10, v); D.tick(20, v);   // both painted once (one a frame)
  assert.deepEqual([D.stats().pfd.count, D.stats().mfd.count], [1, 1]);
  D.poke("pfd");
  const o = D.tick(30, v);
  assert.equal(o.pfd || o.mfd, false, "the same view: nothing painted");
  assert.equal(D.stats().pfd.poked + D.stats().mfd.poked, 0);
  // the PFD key changes the PFD only: poked PFD first, the MFD's drawing unchanged, so it is not painted
  s.press("softkey_8"); s.release("softkey_8");
  D.poke("pfd");
  const o2 = D.tick(40, viewOf(s, 0)), o3 = D.tick(50, viewOf(s, 0));
  assert.equal(o2.pfd, true, "the PFD answers its key on the next frame");
  assert.equal(o3.mfd, false, "the MFD, unchanged, is not repainted");
});

test("the MFD map's terrain heights are kept between paints: the same map draws the same cells", () => {
  const s = powered();
  const calls = [];
  const rec = (w, h) => {
    const t = { fillStyle: "#000", strokeStyle: "#000", font: "", lineWidth: 1, textAlign: "left", measureText: (x) => ({ width: String(x).length * 8 }), createLinearGradient: () => ({ addColorStop() {} }) };
    const ctx = new Proxy(t, { get: (o, k) => (k in o ? o[k] : (...a) => { if (k === "rect" || k === "fill") calls.push(`${String(k)}(${a.join(",")}) ${o.fillStyle}`); }), set: (o, k, v) => { o[k] = v; return true; } });
    return { width: w, height: h, getContext: () => ctx };
  };
  // the map centred among the hills, 10 NM, TOPO on (the default): the cells of the hills are drawn
  const hill = W.terrain.hills[0];
  const v = { ...viewOf(s, 0), map: { x_m: hill.x, z_m: hill.z, hdg_deg: 0 } };
  v.av = JSON.parse(JSON.stringify(v.av));
  v.av.mfd.map = { ...v.av.mfd.map, range_nm: 10, topo: true, terrain: false };
  const m = createMfdPainter({ world: W, terrainBands: P.v("av.terrain_bands_ft") });
  const V = { ...v, A: { live: true, ...v.av }, alt: 3000, hdg: 0, trk: 0, gs: 0, vs: 0 };
  const ctx = rec(1024, 768).getContext("2d");
  m.draw(ctx, V, 0);
  const first = calls.splice(0);
  ctx.fillStyle = "#000";   // the fake keeps its styles between paints: back to the first paint's
  m.draw(ctx, V, 0);
  const second = calls.splice(0);
  const cells = first.filter((c) => c.startsWith("rect(") && /,6,6\)/.test(c)).length;
  assert.ok(cells > 50, `the hills' cells are drawn (${cells})`);
  assert.deepEqual(second, first, "the second paint from memory draws the same cells in the same colours");
});
