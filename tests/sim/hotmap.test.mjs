// node --test tests/sim/ : where a lesson's hotspots are in this cockpit (site/v2/flight/hotmap.js; docs/cockpit-unify-contract.md §2).
// Every hotspot of content/c172/cockpit.json leads somewhere in both variants; the parts of the displays are checked against what the
// displays draw: createDisplays() runs on recording canvases, and each reading's words must be written inside its region and no other
// gauge's; the views that show them hold them at a size a finger and an eye find.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { makeParams } from "../../sim/params.js";
import { createDisplays } from "../../site/v2/flight/displays.js";
import { createLayout } from "../../site/v2/flight/layout.js";
import { createCameraRig } from "../../site/v2/flight/camera.js";
import { project } from "../../site/v2/flight/flyframe.js";
import { CHECK_WANTS } from "../../site/v2/flight/modes.js";
import { resolveHot, spotItems, spotFrames, aimPoints, aimAt, SCREEN_W, SCREEN_H } from "../../site/v2/flight/hotmap.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const CT = J("data/cockpit-controls.json"), HOTS = J("content/c172/cockpit.json").hotspots, AV = J("data/avionics.json");
const VARIANTS = ["2017-2022", "2023+"];
const byId = new Map(CT.controls.map((c) => [c.id, c]));
const hot = (id, variant) => resolveHot(id, { variant, controls: CT });

test("every hotspot of the lessons leads to a control of the variant or to a part of a display, inside it", () => {
  assert.equal(HOTS.length, 83);
  for (const variant of VARIANTS) for (const h of HOTS) {
    const r = hot(h.id, variant), n = `${h.id} ${variant}`;
    assert.ok(r.ids.length + r.regions.length > 0, `${n}: leads nowhere`);
    for (const id of r.ids) { const c = byId.get(id); assert.ok(c && (!c.variant || c.variant === variant), `${n}: ${id} is not in this variant`); }
    for (const q of r.regions) {
      assert.ok(q.display === "pfd" || q.display === "mfd", n);
      assert.ok(q.x >= 0 && q.y >= 0 && q.w > 0 && q.h > 0 && q.x + q.w <= 1 && q.y + q.h <= 1, `${n}: ${JSON.stringify(q)} is inside the display`);
    }
    // a hotspot that has controls of its own keeps exactly them, without a note
    const own = CT.controls.filter((c) => c.hotspot === h.id && (!c.variant || c.variant === variant)).map((c) => c.id);
    if (own.length) { assert.deepEqual(r.ids, own, n); assert.equal(r.note_ar + r.note_en, "", n); }
    // a thing of the classic panel says so, in both languages, in one line and with no aircraft number of its own
    if (h.panel === "classic") assert.ok(r.note_ar && r.note_en, `${n}: no note`);
    assert.equal(!!r.note_ar, !!r.note_en, n);
    assert.ok(!/[؀-ۿ]/.test(r.note_en) && !/\n/.test(r.note_ar + r.note_en) && !/[*«»]/.test(r.note_ar), n);
    for (const d of (r.note_ar + r.note_en).match(/\d+/g) || []) assert.ok(["2017", "2022", "2023"].includes(d), `${n}: the number ${d}`);
  }
});

test("a control's own id works too; the hotspot of the same name wins; an unknown id gives nothing", () => {
  assert.deepEqual(hot("fuel_pump", "2023+").ids, ["fuel_pump"]);
  assert.deepEqual(hot("cb_bus1_flaps", "2023+").ids, ["cb_bus1_flaps"]);
  assert.deepEqual(hot("sb_asi", "2023+").ids, [], "a control of the other variant");
  assert.deepEqual(hot("sb_asi", "2017-2022").ids, ["sb_asi"]);
  assert.equal(hot("mfd", "2023+").ids.length, CT.controls.filter((c) => c.hotspot === "mfd").length);
  for (const id of ["nothing", "constructor", "", undefined]) assert.deepEqual(hot(id, "2023+"), { ids: [], regions: [], note_ar: "", note_en: "" });
});

test("the standby set of the other variant leads to this one's, and says so; the vacuum gauge is only where there is vacuum", () => {
  assert.deepEqual(hot("standby_2017_2022", "2023+").ids, hot("standby_gi275", "2023+").ids);
  assert.deepEqual(hot("standby_gi275", "2017-2022").ids, hot("standby_2017_2022", "2017-2022").ids);
  assert.ok(hot("standby_gi275", "2017-2022").note_ar && hot("standby_2017_2022", "2023+").note_ar);
  assert.equal(hot("ammeter_vacuum", "2017-2022").regions.length, 2);
  assert.equal(hot("ammeter_vacuum", "2023+").regions.length, 1);
  assert.notEqual(hot("ammeter_vacuum", "2023+").note_ar, hot("ammeter_vacuum", "2017-2022").note_ar);
  assert.equal(AV.softkeys.pfd.top[9].label, "TMR/REF", "clock: softkey_10 is the timer's key");
  // the time is on the PFD's lower edge, in the aircraft too (IM 172S NAV III p.7-62), where it is GPS time; here it is the simulator's clock
  const clock = hot("clock_oat_voltmeter");
  assert.match(clock.note_ar, /الوقت أسفل شاشة PFD.*ساعة المحاكي[^.]*GPS/); assert.match(clock.note_en, /time are on the lower edge of the PFD.*simulator's clock[^.]*GPS time/);
});

// ---------------------------------------------------------------------------------------------------- what the displays draw
// a canvas that keeps every word with its place on the picture: translations are followed, a layer brings its words with it
function recorder(w, h) {
  const log = [], stack = []; let ox = 0, oy = 0;
  const t = {
    font: "", measureText(s) { const m = /(\d+)px/.exec(this.font || ""); return { width: String(s).length * (m ? +m[1] : 10) * 0.6 }; },
    createLinearGradient: () => ({ addColorStop() {} }),
    save() { stack.push([ox, oy]); }, restore() { [ox, oy] = stack.pop() || [0, 0]; }, translate(x, y) { ox += x; oy += y; },
    setTransform() { ox = oy = 0; },
    fillText(s, x, y) { log.push({ s: String(s), x: x + ox, y: y + oy }); },
    drawImage(cv, x, y) { for (const e of (cv && cv.log) || []) log.push({ s: e.s, x: e.x + x + ox, y: e.y + y + oy }); },
  };
  const ctx = new Proxy(t, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return { width: w, height: h, getContext: () => ctx, log };
}
const view = (variant) => ({
  t: 3725, variant, power: { pfd: true, mfd: true, gi275: true, adc: true, ahrs: true },
  air: { ias_kt: 95, tas_kt: 97, gs_kt: 97, alt_ft: 2340, vs_fpm: 700, pitch_deg: 3, roll_deg: 0, hdg_deg: 123, trk_deg: 123, slip: 0, oat_c: 17 },
  sb: { ias_kt: 95, alt_ft: 2340 }, nav: { baro_inhg: 29.87 }, ap: { hdg_bug_deg: 90, alt_sel_ft: 3000 },
  radio: { com_active: [121.8, 118.5], com_stby: [119.1, 120.2], nav_active: [110.5, 113.9], nav_stby: [111.7, 116.4] },
  eng: { rpm: 2310, oilP: 71, oilT_f: 181, ff_gph: 9.1, egt_f: 1402, cht_f: 333, hobbs_h: 1234.5 }, fuel: { l_gal: 21.3, r_gal: 19.6 },
  elec: { mainV: 28.1, essV: 27.9, battA: 1.4, stbyA: 0.3 }, vac_inhg: 5.2, annun: ["LOW VOLTS", "LOW FUEL L"], map: { x_m: 0, z_m: 0, hdg_deg: 123 }, units: { altStep: 20 },
});
test("each region holds the words of its reading, and no other gauge's label", () => {
  const LABELS = { tach: ["RPM", "2310"], oil_temp_press: ["OIL PRES PSI", "OIL TEMP °F", "71", "181"], egt: ["EGT °F", "1402"], fuel_qty_l_r: ["FUEL QTY GAL", "L 21.3", "19.6 R"] };
  const gauges = ["RPM", "FFLOW GPH", "OIL PRES PSI", "OIL TEMP °F", "CHT °F", "EGT °F", "VAC IN HG", "FUEL QTY GAL", "M BUS VOLTS", "E BUS VOLTS", "M BATT AMPS", "S BATT AMPS", "ENG HRS"];
  for (const variant of VARIANTS) {
    const nv = variant === "2023+", D = createDisplays({ P, variant, canvas: recorder });
    for (const n of ["pfd", "mfd"]) D.draw(n, view(variant), 0);
    const inside = (q, words) => { for (const w of words) assert.ok(D[q.display].log.some((e) => e.s === w && e.x >= q.x * SCREEN_W && e.x <= (q.x + q.w) * SCREEN_W && e.y >= q.y * SCREEN_H && e.y <= (q.y + q.h) * SCREEN_H),
      `${variant}: "${w}" is not in ${JSON.stringify(q)}: ${JSON.stringify(D[q.display].log.filter((e) => e.s === w))}`); };
    const only = (q, words) => { for (const g of gauges) if (!words.includes(g)) assert.ok(!D.mfd.log.some((e) => e.s === g && e.x < 235 && e.y >= q.y * SCREEN_H && e.y <= (q.y + q.h) * SCREEN_H), `${variant}: "${g}" is in ${JSON.stringify(q)} too`); };
    const reg = (id, i = 0) => hot(id, variant).regions[i];
    for (const [id, words] of Object.entries(LABELS)) { inside(reg(id), words); only(reg(id), words); }
    const amps = ["M BATT AMPS", "S BATT AMPS", "+1.4"], volts = ["M BUS VOLTS", "E BUS VOLTS", "28.1", "27.9"];
    inside(reg("ammeter_vacuum"), amps); only(reg("ammeter_vacuum"), amps);
    if (!nv) { inside(reg("ammeter_vacuum", 1), ["VAC IN HG", "5.2"]); only(reg("ammeter_vacuum", 1), ["VAC IN HG"]); }
    else assert.ok(!D.mfd.log.some((e) => e.s === "VAC IN HG"), "no vacuum bar in 2023+");
    inside(reg("clock_oat_voltmeter"), ["OAT", "17°C"]); inside(reg("clock_oat_voltmeter", 1), ["TIME", "01:02:05"]); inside(reg("clock_oat_voltmeter", 2), volts); only(reg("clock_oat_voltmeter", 2), volts);
    for (const id of ["airspeed_tape", "asi"]) inside(reg(id), ["TAS", "97KT", "100"]);
    for (const id of ["altitude_tape", "altimeter"]) inside(reg(id), ["29.87IN", "2300"]);
    inside(reg("vsi"), ["1", "2", "700"]);
    for (const id of ["hsi", "heading_indicator"]) inside(reg(id), ["123°"]);
    for (const id of ["attitude", "ai"]) inside(reg(id), ["10", "20"]);
    inside(reg("annunciators"), ["LOW VOLTS", "LOW FUEL L"]);
    inside(reg("radio_stack"), ["NAV1", "NAV2", "110.50"]); inside(reg("radio_stack", 1), ["COM1", "COM2", "121.800"]);
    // the most alerts that can wait together still lie in the region
    const all = P.v("annun.list").filter((a) => a !== "HIGH VOLTS"); D.pfd.log.length = 0; D.draw("pfd", { ...view(variant), annun: all }, 0); inside(reg("annunciators"), all);
  }
});

// ---------------------------------------------------------------------------------------------------- the views
const LAY = Object.fromEntries(VARIANTS.map((variant) => [variant, createLayout(P, CT, { variant })]));
const STAGES = [[390, 640], [360, 600], [844, 390], [1180, 700], [1440, 800]];
const frames = (ids, [w, h], variant = "2023+") => spotFrames(spotItems(ids, LAY[variant]), { w: 0.75 * w, h: 0.75 * h });
test("every hotspot has its views: each thing is in one view, with an outline, on every stage", () => {
  for (const variant of VARIANTS) for (const st of STAGES) for (const h of HOTS) {
    const items = spotItems([h.id], LAY[variant]), fr = spotFrames(items, { w: 0.75 * st[0], h: 0.75 * st[1] }), n = `${h.id} ${variant} ${st}`;
    assert.ok(fr.length >= 1 && fr.length <= 4, `${n}: ${fr.length} views`);
    assert.equal(fr.reduce((a, f) => a + f.items.length, 0), items.length, n);
    for (const f of fr) {
      assert.ok(f.ids.length && f.ids.every((id) => LAY[variant].byId.has(id)), n);
      assert.ok(f.outlines.length && f.outlines.every((o) => o.hot === h.id && o.pts.length >= 4 && o.pts.flat().every(Number.isFinite)), n);
      assert.equal(new Set(f.items.map((i) => i.wheel)).size, 1, `${n}: a wheel's key and the panel are not in one view`);
    }
  }
});
test("near things share a view, far ones on a small stage do not; the order is the lesson's", () => {
  assert.equal(frames(["throttle", "mixture"], [390, 640]).length, 1);
  const phone = frames(["airspeed_tape", "tach"], [390, 640]);
  assert.deepEqual(phone.map((f) => f.hots), [["airspeed_tape"], ["tach"]]);
  assert.deepEqual(phone.map((f) => f.ids), [["pfd"], ["eis"]]);
  assert.equal(frames(["airspeed_tape", "tach"], [1440, 800]).length, 1, "a desktop shows both displays at once");
  assert.equal(frames(["attitude", "airspeed_tape", "altitude_tape", "hsi"], [390, 640]).length, 1, "one display, one view");
  // the round airspeed dial: the tape first, then the standby instrument, which stands 5 cm under the PFD (IM 172S NAV III Figure 7-2 item
  // 39; it stood at the far right until the layout of that figure): one view, on a phone too
  assert.deepEqual(frames(["asi"], [390, 640], "2017-2022").map((f) => f.ids), [["pfd", "sb_asi"]]);
  // a softkey under the PFD would be 13 px wide in the view of the whole display on a phone: it has its own; a big stage shows both
  assert.deepEqual(frames(["clock_oat_voltmeter"], [360, 600]).map((f) => f.ids), [["pfd"], ["softkey_10"], ["eis"]]);
  assert.deepEqual(frames(["clock_oat_voltmeter"], [1440, 800]).map((f) => f.ids), [["pfd", "softkey_10", "eis"]]);
  // a row of keys is one outline, two rows of things are two: the switches of the electrical plate, and their breakers under it
  assert.equal(frames(["audio_panel"], [390, 640])[0].outlines.length, 1);
  assert.equal(frames(["light_switches_breakers"], [390, 640]).flatMap((f) => f.outlines).length, 2);
  // the wheel: the wheel alone, not its keys one by one
  const wheel = frames(["control_wheel"], [390, 640]);
  assert.deepEqual([wheel.length, wheel[0].ids, wheel[0].outlines.length], [1, ["yoke"], 1]);
});
test("the camera shows them: every outline in its room under the line and beside the card, and big enough to see", () => {
  for (const variant of VARIANTS) for (const [w, h] of STAGES) {
    const cam = new THREE.PerspectiveCamera(50, w / h, 0.01, 100), rig = createCameraRig(cam, LAY[variant], { viewport: { w, h }, reducedMotion: true });
    const x0 = h > w ? 0.125 * w : Math.min(356, 0.42 * w), x1 = 0.875 * w, y0 = 130, y1 = (h > w ? 0.62 : 0.875) * h;
    for (const h0 of HOTS) for (const f of spotFrames(spotItems([h0.id], LAY[variant]), { w: x1 - x0, h: y1 - y0 })) {
      const n = `${h0.id} ${variant} ${w}x${h}`;
      assert.ok(rig.focus(f.ids, { points: aimPoints(f, { w, h, x0, x1, y0, y1 }, LAY[variant]), open: true }), n);
      assert.equal(rig.focusIds, null, "its neighbours keep their buttons");
      for (const o of f.outlines) {
        const p = o.pts.map((v) => project(rig.pose(), w, h, v)), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
        const b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(Math.round);
        assert.ok(b[0] >= x0 - 12 && b[2] <= x1 + 12 && b[1] >= y0 - 12 && b[3] <= y1 + 12, `${n}: ${o.hot} at ${b}, wanted in ${[x0, y0, x1, y1].map(Math.round)}`);
        assert.ok(Math.max(b[2] - b[0], b[3] - b[1]) >= 14, `${n}: ${o.hot} is ${b[2] - b[0]}x${b[3] - b[1]} px`);
      }
    }
  }
});

// review eyes9: the preset of an element's area left the parking brake in a corner and cut the flap lever
test("aimAt: the elements of every checklist step, a knob pulled out as well, whole in the stage and big enough to press", () => {
  const steps = CHECK_WANTS.filter((x) => x.hs);   // the list's hotspots (modes.test.mjs holds them to the subscriber file)
  assert.ok(steps.length > 10);
  // the stage beside or over the open drawer: 390x844, the app's frame on it, 1440x900, 1180x820, a phone on its side
  for (const [w, h] of [[390, 414], [390, 306], [1100, 841], [840, 761], [634, 337]]) for (const variant of VARIANTS) for (const { hs, ids: only } of steps) {
    const L = LAY[variant], ids = CT.controls.filter((c) => c.hotspot === hs && L.inVariant(c) && (!only || only.includes(c.id))).map((c) => c.id), n = `${w}x${h} ${variant} ${hs}`;
    const rig = createCameraRig(new THREE.PerspectiveCamera(55, w / h, 0.01, 100), L, { viewport: { w, h }, reducedMotion: true }), a = aimAt(ids, L, rig.viewport);
    assert.deepEqual(a.ids, ids, n);
    assert.ok(rig.focus(a.ids, { points: a.points, open: true }), n);
    for (const c of ids.map((x) => L.byId.get(x))) {
      const pts = L.corners(c), far = L.travel(c), nrm = L.frame(c).n;
      const p = pts.concat(far ? pts.map((q) => q.map((x, i) => x + nrm[i] * far)) : []).map((q) => project(rig.pose(), w, h, q));
      assert.ok(p.every((q) => q && q[0] >= 4 && q[1] >= 4 && q[0] <= w - 4 && q[1] <= h - 4), `${n}: ${c.id} at ${p.map((q) => q && q.map(Math.round))} is whole in the stage`);
      const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
      assert.ok(Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) >= 20, `${n}: ${c.id} is too small`);
    }
  }
  assert.equal(aimAt([], LAY["2023+"], { w: 390, h: 414 }), null);
  assert.equal(aimAt(["sb_asi", "nothing"], LAY["2023+"], { w: 390, h: 414 }), null, "a control of the other variant");
});
