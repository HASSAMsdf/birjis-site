// node --test tests/sim/ : the camera views of the live cockpit without a browser (site/v2/flight/layout.js presets() and
// camera.js createCameraRig): the derived near view of the wheels, and a preset split into parts (up to four, any aspect) only where
// fitting it whole puts its controls closer than a 44 px tap target. three.js is used for its maths only (no renderer).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { makeParams } from "../../sim/params.js";
import { createLayout } from "../../site/v2/flight/layout.js";
import { createCameraRig } from "../../site/v2/flight/camera.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const CONTROLS = J("data/cockpit-controls.json");
const rigAt = (L, w, h, o = {}) => createCameraRig(new THREE.PerspectiveCamera(55, w / h, 0.01, 100), L, { viewport: { w, h }, reducedMotion: true, ...o });
// the stage of the test sizes (the window minus the bar and the modes panel), a small phone (360x800) and a big screen
const PORTRAIT = [390, 497], LANDSCAPE = [844, 250], DESKTOP = [1280, 560], SMALL = [360, 413], BIG = [1580, 1080];
const MAX_PARTS = 4;
// where a part lies: the mean of its path's cuts on each axis (0 = left/top, 1 = right/bottom), for the order checks
const posOf = (path, ax) => { let lo = 0, hi = 1; for (const [a, k] of path) if (a === ax) { const m = (lo + hi) / 2; if (k) lo = m; else hi = m; } return (lo + hi) / 2; };

test("the yoke view: derived from the eye's own elements (the wheels, the keys on them, the chart light under the pilot's), it shows the yokes", () => {
  for (const variant of ["2023+", "2017-2022"]) {
    const pr = createLayout(P, CONTROLS, { variant }).presets();
    assert.ok(pr.yoke, variant);
    assert.equal(pr.yoke.of, "eye");
    for (const id of ["yoke", "ap_disc", "ptt", "chart_light", "met_trim_a", "met_trim_b", "ptt_left", "cws"]) assert.ok(pr.yoke.ids.includes(id), `${variant}: ${id}`);
    // the hand microphone hangs on the pedestal (IM 172S NAV III Figure 7-2 item 18): it is in the pedestal's view
    assert.ok(!pr.yoke.ids.includes("hand_mic") && pr.fuel.ids.includes("hand_mic"), `${variant}: hand_mic`);
    assert.ok(!pr.yoke.ids.includes("pedals"), "the pedals stay out (they are on the floor)");
    assert.equal(pr.yoke.hideYokes, false);
    for (const k of Object.keys(CONTROLS.cameras).filter((k) => k !== "eye")) {
      assert.equal(pr[k].type, "fit", k);
      assert.equal(pr[k].hideYokes, true, k);
      assert.ok(pr[k].spacing >= 0 && pr[k].els.length === pr[k].ids.length, k);
    }
  }
});

// The keys on the grips lean back to the pilot's face; the view of the wheels does not lean with them, else a tall narrow stage puts
// its camera above the cabin (a picture of the roof from outside).
test("the view of the wheels is taken from inside the cabin at every size", () => {
  const L = createLayout(P, CONTROLS, { variant: "2023+" }), roof = L.cabin.wsTop[1];
  for (const [w, h] of [SMALL, PORTRAIT, LANDSCAPE, DESKTOP, BIG, [390, 785], [820, 1120]]) {
    const rig = rigAt(L, w, h); rig.setPreset("yoke", { instant: true });
    assert.ok(rig.pose(true).pos[1] < roof, `${w}x${h}: the camera stands at ${rig.pose(true).pos[1].toFixed(2)} m, the roof is at ${roof.toFixed(2)} m`);
  }
});

// IM 172S NAV III, Supplement 3 p.S3-6 and Figure 7-2 item 6: the A/P DISC / TRIM INT switch is on the pilot's (left) wheel, and only there
test("the autopilot's disconnect switch is on the pilot's wheel with the trim halves and CWS, on none of them and not over the hub", () => {
  const L = createLayout(P, CONTROLS, { variant: "2023+" }), byId = new Map(CONTROLS.controls.map((c) => [c.id, c])), d = byId.get("ap_disc"), f = L.frame(d), hub = P.v("ck.yoke_hub"), at = L.yoke(0).hub;
  assert.equal(L.mountOf(d).yoke, 0); assert.equal(d.group, "wheel_left"); assert.ok(!d.also_at, "one switch, no copy on the right wheel");
  for (const id of ["met_trim_a", "met_trim_b", "cws", "ptt_left"]) assert.equal(L.mountOf(byId.get(id)).yoke, 0, id);
  // seen from the pilot's side: the switches' faces are turned and lean with the grip, so two of them are apart when a line along an
  // edge of one of them separates their corners (they used to stand upright side by side)
  const corners = (q) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [0, 1].map((x) => q.p[x] + (q.right ? i * q.right[x] * q.w + j * q.up[x] * q.h : [i * q.w, j * q.h][x]) / 2));
  const apart = (a, b) => { const A = corners(a), B = corners(b); return [A, B].some((Q) => [0, 1].some((k) => { const n = [Q[k][1] - Q[k + 1][1], Q[k + 1][0] - Q[k][0]], on = (R) => R.map((p) => p[0] * n[0] + p[1] * n[1]), x = on(A), y = on(B); return Math.min(...x) >= Math.max(...y) - 1e-12 || Math.min(...y) >= Math.max(...x) - 1e-12; })); };
  for (const c of CONTROLS.controls) if (c !== d && (L.mountOf(c) || {}).yoke === 0) assert.ok(apart(f, L.frame(c)), `it lies over ${c.id}`);
  assert.ok(apart(f, { p: at, w: hub[0], h: hub[1] }), "it lies over the hub");
});

test("every row of this variant is in the preset of its camera (the 173 rows of step B1: MFD bezel, breakers, wheel keys; the MFD view of B5)", () => {
  for (const variant of ["2023+", "2017-2022"]) {
    const L = createLayout(P, CONTROLS, { variant }), pr = L.presets();
    for (const c of CONTROLS.controls) {
      if (!L.inVariant(c) || !c.camera || c.camera === "eye") continue;
      assert.ok(pr[c.camera] && pr[c.camera].ids.includes(c.id), `${variant}: ${c.id} in ${c.camera}`);
    }
    // the MFD, its bezel, its softkeys and the HDG / ALT SEL / AFCS column have their own view since step B5 (decision ق54)
    for (const id of ["mfd", "mfd_menu", "mfd_softkey_12", "mfd_fms_inner", "mfd_joystick", "alt_sel_outer", "afcs_bc", "hdg"]) assert.ok(pr.mfd.ids.includes(id), `${variant}: ${id} at the MFD`);
    for (const id of ["aud_play", "aud_com1_rx", "aud_coplt", "display_backup"]) assert.ok(pr.panel.ids.includes(id), `${variant}: ${id} on the panel`);
    for (const id of ["pfd_hdg", "pfd_alt_sel", "pfd_alt_sel_outer"]) assert.ok(pr.pfd.ids.includes(id), `${variant}: ${id} at the PFD`);
    assert.equal(CONTROLS.controls.filter((c) => c.art === "breaker" && pr.breakers.ids.includes(c.id)).length, 30, `${variant}: the 30 breakers`);
    // the breakers have a view of their own since they stand in rows under the switch panel (Figure 7-2 items 31-38), with the magneto
    // switch beside them and the parking brake under them; the bar offers the views in the data's order
    for (const id of ["ignition", "parking_brake"]) assert.ok(pr.breakers.ids.includes(id) && !pr.switches.ids.includes(id), `${variant}: ${id}`);
    assert.deepEqual(Object.keys(pr), [...Object.keys(CONTROLS.cameras), "yoke", "selector"], `${variant}: the order of the views`);
    assert.deepEqual(pr.selector.ids.slice().sort(), ["fuel_selector", "fuel_shutoff"], `${variant}: the fuel selector's own view`);
  }
});

// the views known by their halves (ق265): left and right at every size, the same cut everywhere; the rest is whole on a big screen
const HALVES = ["panel", "mfd", "switches"];
test("a preset is split only where it must be, into at most four parts that share nothing, in order", () => {
  for (const variant of ["2023+", "2017-2022"]) {
    const L = createLayout(P, CONTROLS, { variant }), pr = L.presets();
    const big = rigAt(L, ...BIG).views();
    assert.ok(big.every((v) => (HALVES.includes(v.name) ? v.parts === 2 && v.axis === "x" : v.parts === 1)), `${variant}: a big screen splits the three views in their halves and nothing else`);
    const half = (vs, name) => vs.filter((v) => v.name === name && v.path[0][1] === 0).flatMap((v) => v.ids).sort();
    assert.ok(["aud_com1", "display_backup", "aoa", "magnetic_compass"].every((id) => half(big, "panel").includes(id)) && ["elt", "hour_meter"].every((id) => !half(big, "panel").includes(id)), `${variant}: the audio panel left, the ELT right`);
    assert.ok(["hdg", "alt_sel", "afcs_ap"].every((id) => half(big, "mfd").includes(id)) && ["mfd", "mfd_menu", "mfd_softkey_1"].every((id) => !half(big, "mfd").includes(id)), `${variant}: the autopilot's keys left, the display right`);
    assert.ok(["master_alt", "stby_batt", "avn_bus1", "dim_panel"].every((id) => half(big, "switches").includes(id)) && ["fuel_pump", "beacon", "pitot_heat"].every((id) => !half(big, "switches").includes(id)), `${variant}: the electrical switches left, the lights right`);
    for (const [w, h] of [PORTRAIT, LANDSCAPE, DESKTOP, SMALL]) {
      const rig = rigAt(L, w, h), vs = rig.views();
      for (const name of HALVES) assert.deepEqual(half(vs, name), half(big, name), `${variant} ${w}x${h} ${name}: the same halves at every size`);
      assert.ok(vs.filter((v) => v.name === "eye").every((v) => v.parts === 1), `${w}x${h}: the eye's view stays whole`);
      // the view "fuel" is the whole pedestal now (trim wheel to fuel selector, Figure 7-2 items 15-20), so a small stage may cut it once
      assert.ok(vs.filter((v) => v.name === "fuel").every((v) => v.parts <= 2 && (v.parts === 1 || v.axis === "y")), `${w}x${h}: the pedestal is whole or cut once, across`);
      for (const name of [...new Set(vs.filter((v) => v.parts > 1).map((v) => v.name))]) {
        const parts = vs.filter((v) => v.name === name), tag = `${variant} ${w}x${h} ${name}`;
        assert.ok(parts.length >= 2 && parts.length <= MAX_PARTS, `${tag}: ${parts.length} parts`);
        // together the preset's elements, none in two parts, and each part's path a distinct leaf of the cuts
        const all = parts.flatMap((v) => v.ids);
        assert.equal(all.length, new Set(all).size, `${tag}: an element in two parts`);
        assert.deepEqual(all.slice().sort(), pr[name].ids.slice().sort(), `${tag}: the parts hold the preset`);
        const keys = parts.map((v) => v.path.map((c) => c.join("")).join(""));
        assert.equal(new Set(keys).size, parts.length, tag);
        assert.ok(parts.every((v) => v.axis === v.path[0][0]), tag);
        const sorted = parts.slice().sort((a, b) => posOf(a.path, "x") - posOf(b.path, "x"));
        // no cut goes through a group of controls or between the two halves of one switch (camera.js cutsOf)
        const partOf = new Map(parts.flatMap((v) => v.ids.map((id) => [id, v.part]))), holds = new Map(parts.map((v) => [v.part, v.ids.length]));
        // (the breakers are one group on two plates, left and right of the wheel's column: Figure 7-2 item 42; a cut may go between the plates)
        const own = (c) => (c.group === "breakers" ? `breakers ${/^(bus|xfeed)/.test(c.bus) ? "left" : "right"}` : c.group || c.hotspot);
        for (const g of new Set(CONTROLS.controls.map(own).filter(Boolean))) {
          const at = [...new Set(CONTROLS.controls.filter((c) => own(c) === g && partOf.has(c.id)).map((c) => partOf.get(c.id)))];
          assert.ok(at.length < 2, `${tag}: ${g} is cut between the parts ${at} (${at.map((k) => holds.get(k))})`);
        }
        const xs = sorted.map((v) => { rig.setPreset(name, { part: v.part, instant: true }); return rig.pose().pos; });
        if (parts.every((v) => v.path.every((c) => c[0] === "x"))) for (let i = 1; i < xs.length; i++) assert.ok(xs[i - 1][0] < xs[i][0] + 1e-9, `${tag}: the parts go left to right`);
      }
    }
  }
  // the review of the near groups: the switch panel on a 360x800 phone is split (in more than two: two halves cannot bring
  // MASTER ALT and BAT, the halves of one rocker 18 mm apart, near enough to 44 px)
  const L = createLayout(P, CONTROLS, { variant: "2023+" });
  const sw = rigAt(L, ...SMALL).views().filter((v) => v.name === "switches");
  assert.ok(sw.length > 2, `the switch panel at 360x413: ${sw.length} parts`);
  // the breakers' own view shows each of them big enough to read and press on a phone held upright: one plate a part
  const cb = rigAt(L, ...PORTRAIT).views().filter((v) => v.name === "breakers"), plates = cb.filter((v) => v.ids.some((id) => id.startsWith("cb_")));
  assert.deepEqual(plates.map((v) => v.ids.filter((id) => id.startsWith("cb_")).length), [14, 16], "the left plate, then the right one");
  const at = (id) => sw.findIndex((v) => v.ids.includes(id));
  assert.ok(at("master_bat") >= 0 && at("pitot_heat") > at("master_bat"), "MASTER BAT is above PITOT HEAT");
});

test("which part: an explicit one, else the one holding the ids asked for (or lit), else the one shown", () => {
  const L = createLayout(P, CONTROLS, { variant: "2023+" });
  const lit = { step: [], ok: [], select: [] };
  const rig = rigAt(L, ...PORTRAIT, { cockpit: { highlights: () => lit } });
  const sw = rig.views().filter((v) => v.name === "switches"), partOf = (id) => sw.find((v) => v.ids.includes(id)).part;
  assert.ok(sw.length > 1 && partOf("pitot_heat") !== partOf("master_bat"), "the setup: PITOT HEAT and MASTER BAT are on different parts");
  rig.setPreset("switches", { show: ["pitot_heat"], instant: true });
  assert.equal(rig.part, partOf("pitot_heat"));
  rig.setPreset("switches", { show: ["master_bat"], instant: true });
  assert.equal(rig.part, partOf("master_bat"));
  lit.step = ["dim_panel"];
  rig.setPreset("switches", { instant: true });
  assert.equal(rig.part, partOf("dim_panel"), "the checklist's lit element chooses");
  lit.step = [];
  const other = partOf("dim_panel") === 0 ? 1 : 0;
  rig.setPreset("eye", { instant: true });
  rig.setPreset("switches", { instant: true, part: other });
  rig.setPreset("switches", { instant: true });
  assert.equal(rig.part, other, "the part already shown stays");
  rig.setViewport(...BIG);
  assert.equal(rig.part, 0, "a big screen has one part");
});

test("fit presets frame all their elements at the viewport's aspect (no zoom past them on a phone)", () => {
  const L = createLayout(P, CONTROLS, { variant: "2023+" }), pr = L.presets();
  for (const [w, h] of [PORTRAIT, LANDSCAPE, DESKTOP, SMALL, BIG]) {
    const cam = new THREE.PerspectiveCamera(55, w / h, 0.01, 100), rig = createCameraRig(cam, L, { viewport: { w, h }, reducedMotion: true });
    for (const v of rig.views()) {
      if (v.name === "eye") continue;
      rig.setPreset(v.name, { part: v.part, instant: true });
      rig.update(0);
      cam.updateMatrixWorld(true);
      assert.ok(cam.position.distanceTo(new THREE.Vector3(...rig.pose().pos)) < 1e-9 && cam.position.length() > 0.1, `${w}x${h} ${v.name}: the camera is at the pose`);
      const want = v.parts > 1 ? L.presets()[v.name].els.filter((e) => v.ids.includes(e.id)).flatMap((e) => e.pts) : pr[v.name].points;
      const out = want.map((p) => new THREE.Vector3(...p).project(cam)).filter((q) => Math.abs(q.x) > 1.0001 || Math.abs(q.y) > 1.0001 || q.z > 1);
      assert.equal(out.length, 0, `${w}x${h} ${v.name}: ${out.length} corners out of the view`);
    }
  }
});

test("a split view's parts are named by their place in the whole: left / middle / right, top / middle / bottom", async () => {
  const { partWords } = await import("../../site/v2/flight/camera.js");
  assert.equal(partWords([["x", 0]]), "اليسار");
  assert.equal(partWords([["x", 1]]), "اليمين");
  assert.equal(partWords([["y", 0]]), "الأعلى");
  assert.equal(partWords([["x", 0], ["y", 1]]), "اليسار الأسفل");
  assert.equal(partWords([["x", 1], ["x", 0]]), "الوسط", "the right half's left part of three columns");
  assert.equal(partWords([["x", 1], ["x", 1]]), "اليمين");
  // every split view at every size: its parts' words, numbered where two read the same, never just a number
  for (const variant of ["2023+", "2017-2022"]) {
    const L = createLayout(P, CONTROLS, { variant });
    for (const [w, h] of [PORTRAIT, LANDSCAPE, DESKTOP, SMALL]) {
      const vs = rigAt(L, w, h).views().filter((v) => v.parts > 1);
      for (const v of vs) assert.ok(/[\u0600-\u06FF]/.test(partWords(v.path, v.axis, v.part)), `${variant} ${w}x${h} ${v.name}/${v.part}: ${partWords(v.path, v.axis, v.part)}`);
    }
  }
});

test("a second zoom frames its own elements (the parts cache of the focus view is per set of elements)", () => {
  const L = createLayout(P, CONTROLS, { variant: "2023+" });
  const [w, h] = SMALL, cam = new THREE.PerspectiveCamera(55, w / h, 0.01, 100), rig = createCameraRig(cam, L, { viewport: { w, h }, reducedMotion: true });
  const inView = (ids) => ids.every((id) => { cam.updateMatrixWorld(); const v = new THREE.Vector3(...L.frame(L.byId.get(id)).p).project(cam); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1; });
  const A = ["afcs_ap", "afcs_hdg_mode", "aud_com1", "mfd_softkey_1"], B = ["met_trim_a", "met_trim_b", "ptt_left", "cws"];
  rig.focus(A, { instant: true }); rig.update(0.016);
  const pa = rig.pose().pos;
  assert.ok(inView(A), "the first zoom frames its elements");
  rig.focus(B, { instant: true }); rig.update(0.016);
  assert.notDeepEqual(rig.pose().pos, pa, "the second zoom moves the camera");
  assert.ok(inView(B), "and frames the wheel keys");
  assert.deepEqual(rig.focusIds, B);
  rig.setPreset("eye", { instant: true });
  assert.equal(rig.focusIds, null, "no focus ids once a view of the bar is chosen");
});

test("a zoom never mixes a wheel with the panel behind it (decision ق56): one zoom per wheel's keys, the panel's with the wheels hidden", async () => {
  const { zoomSets } = await import("../../site/v2/flight/camera.js");
  for (const variant of ["2023+", "2017-2022"]) {
    const L = createLayout(P, CONTROLS, { variant });
    // a wheel brings the keys of its groups; the chart light's knob under the pilot's hub has none and comes when it is asked for (below)
    const keysOn = (k) => CONTROLS.controls.filter((c) => L.inVariant(c) && L.mountOf(c) && L.mountOf(c).yoke === k && c.group).map((c) => c.id);
    assert.deepEqual(CONTROLS.controls.filter((c) => L.inVariant(c) && L.mountOf(c) && !c.group).map((c) => c.id), ["chart_light"]);
    assert.deepEqual(zoomSets(["chart_light"], L), [{ ids: ["chart_light"], frame: ["chart_light"], wheel: 0 }]);
    // asked for with the wheel it has a zoom of its own: in the keys' frame they were under 44 px on a 360x800 phone (flight_cockpit_test)
    assert.deepEqual(zoomSets(["yoke", "chart_light"], L).map((x) => [x.wheel, x.frame.includes("chart_light"), x.ids.includes("yoke")]), [[0, false, true], [1, false, true], [0, true, true]]);
    assert.deepEqual(zoomSets(["chart_light", "met_trim_a"], L).map((x) => x.frame), [["met_trim_a"], ["chart_light"]]);
    assert.ok(keysOn(0).length >= 5 && keysOn(1).length >= 1, `${variant}: the wheel keys ${keysOn(0)} / ${keysOn(1)}`);
    // the cluster a tap on the wheel gave at 360x800 in the review: the wheel, panel elements behind it and the keys
    const panel = ["hour_meter", "cb_avn1_pfd", "outlet_12v", "cb_ess_stby_batt", "aux_jack", "avn_bus2", "avn_bus1"].filter((id) => L.byId.get(id) && L.inVariant(L.byId.get(id)));
    const z = zoomSets(["yoke", ...panel, "ptt"], L);
    assert.deepEqual(z.map((x) => x.wheel), [null, 0, 1], `${variant}: the panel, then each wheel`);
    assert.deepEqual(z[0].ids, panel, `${variant}: the panel's zoom holds the panel elements only`);
    assert.deepEqual(z[1].frame.slice().sort(), keysOn(0).slice().sort(), `${variant}: a wheel brings all its keys`);
    assert.deepEqual(z[2].frame.slice().sort(), keysOn(1).slice().sort());
    assert.ok(z.every((x) => !x.frame.includes("yoke")), "the whole wheel is never framed (its keys would be small)");
    assert.ok(z[1].ids.includes("yoke") && z[2].ids.includes("yoke") && !z[0].ids.includes("yoke"), "the wheel keeps its button at its keys' zooms");
    assert.deepEqual(zoomSets(["met_trim_a", "met_trim_b"], L), [{ ids: ["met_trim_a", "met_trim_b"], frame: ["met_trim_a", "met_trim_b"], wheel: 0 }], "keys alone: their wheel only");
    assert.deepEqual(zoomSets(["afcs_ap", "aud_com1"], L), [{ ids: ["afcs_ap", "aud_com1"], frame: ["afcs_ap", "aud_com1"], wheel: null }], "panel elements alone: one zoom");
    // each zoom at the phone sizes: the wheels hidden for the panel, shown for the keys; the camera in front of the wheel, every key
    // in view and its centre at least 44 px from the others
    for (const [w, h] of [SMALL, PORTRAIT, LANDSCAPE, DESKTOP]) {
      let hidden = null;
      const cam = new THREE.PerspectiveCamera(55, w / h, 0.01, 100);
      const rig = createCameraRig(cam, L, { viewport: { w, h }, reducedMotion: true, cockpit: { setYokesHidden: (on) => { hidden = on; }, highlights: () => ({}) } });
      rig.focus(z[0].ids, { instant: true }); rig.update(0);
      assert.equal(hidden, true, `${variant} ${w}x${h}: the panel's zoom hides the wheels`);
      for (const k of [1, 2]) {
        rig.focus(z[k].ids, { instant: true, frame: z[k].frame }); rig.update(0); cam.updateMatrixWorld(true);
        assert.equal(hidden, false, `${variant} ${w}x${h}: a wheel's zoom shows it`);
        assert.deepEqual(rig.focusIds, z[k].ids, "the buttons: the keys and the wheel");
        const hub = L.yoke(z[k].wheel).hub;
        assert.ok(cam.position.z > hub[2], `${variant} ${w}x${h} wheel ${z[k].wheel}: the camera is in front of the wheel (${cam.position.z.toFixed(3)} vs ${hub[2].toFixed(3)})`);
        // the thumb's switches look up from the head of the grip (cockpit-real, the photograph), so the camera comes over them: what counts is that it stands before their faces
        for (const id of z[k].frame) { const f = L.frame(L.byId.get(id)), off = [0, 1, 2].reduce((a, i) => a + (cam.position.getComponent(i) - f.p[i]) * f.n[i], 0); assert.ok(off > 0.03, `${variant} ${w}x${h}: the camera is ${off.toFixed(3)} m before the face of ${id}`); }
        const px = z[k].frame.map((id) => { const v = new THREE.Vector3(...L.frame(L.byId.get(id)).p).project(cam); return { id, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, ok: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1 }; });
        for (const p of px) assert.ok(p.ok, `${variant} ${w}x${h}: ${p.id} in view`);
        for (let i = 0; i < px.length; i++) for (let j = i + 1; j < px.length; j++) {
          const d = Math.hypot(px[i].x - px[j].x, px[i].y - px[j].y);
          assert.ok(d >= 44, `${variant} ${w}x${h}: ${px[i].id} and ${px[j].id} ${d.toFixed(1)} px apart`);
        }
      }
    }
  }
});

test("the zoom of a view: a narrower lens from the same place, never wider than the view, never past the limit, and a new view starts without it", () => {
  const rig = rigAt(createLayout(P, CONTROLS, { variant: "2023+" }), ...DESKTOP);
  rig.setPreset("eye"); const p0 = rig.pose(), seen = []; rig.onChange((e) => seen.push(e));
  assert.equal(rig.zoom(0.5), false); assert.equal(rig.zoom(NaN), false); assert.equal(rig.pose().fov, p0.fov);
  assert.equal(rig.zoom(2), true); const p1 = rig.pose();
  assert.ok(Math.abs(Math.tan((p0.fov * Math.PI) / 360) / Math.tan((p1.fov * Math.PI) / 360) - 2) < 1e-6);
  assert.deepEqual(p1.pos, p0.pos); assert.deepEqual([p1.yaw, p1.pitch], [p0.yaw, p0.pitch]); assert.ok(seen.length);
  rig.look(20, 0); assert.equal(rig.pose().fov, p1.fov);
  for (let i = 0; i < 20; i++) rig.zoom(1.5);
  assert.equal(rig.zoomed, 4); rig.setPreset("yoke"); assert.equal(rig.zoomed, 1);
});
