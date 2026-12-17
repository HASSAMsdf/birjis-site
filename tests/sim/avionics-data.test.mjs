// node --test tests/sim/ : the shape of data/avionics.json (softkey rows, actions, equipment, pages, menus, routes).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const AV = JSON.parse(fs.readFileSync(ROOT + "data/avionics.json", "utf8"));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const CONTROLS = JSON.parse(fs.readFileSync(ROOT + "data/cockpit-controls.json", "utf8"));

const DISPLAYS = ["pfd", "mfd"];
const INSTALLED = new Set(AV.equipment.installed.map((e) => e.id));
const ABSENT = new Set(AV.equipment.not_installed.map((e) => e.id));
const rowsOf = (d) => Object.entries(AV.softkeys[d]);
const each = (fn) => { for (const d of DISPLAYS) for (const [lv, row] of rowsOf(d)) row.forEach((e, i) => fn(e, `${d}.${lv}.${i + 1}`, d, lv)); };

// every action id the file uses: softkeys, alternate labels, on_enter, menus
function usedActions() {
  const used = new Map();
  const add = (a, where) => { if (a != null) used.set(a, where); };
  each((e, w) => { add(e.action, w); for (const alt of e.label_alt || []) add(alt.action, w + " label_alt"); });
  for (const d of DISPLAYS) for (const [lv, m] of Object.entries(AV.softkey_levels[d])) add(m.on_enter, `softkey_levels.${d}.${lv}`);
  for (const [ctx, m] of Object.entries(AV.menus)) for (const it of m.items || []) add(it.action, "menus." + ctx);
  return used;
}

test("notice, sources and top-level sections", () => {
  assert.equal(AV.notice, "بيانات واجهة للتدريب مكتوبة بكلماتنا من دليل الرجوع السريع؛ ليست بديلاً عن الدليل");
  for (const s of ["CRG", "IM"]) assert.match(AV.sources[s].url, /^https:\/\//, s);
  for (const k of ["equipment", "actions", "softkey_levels", "softkeys", "pages", "windows", "menus", "map", "timer_refs", "xpdr", "av_nav", "routes"]) {
    assert.ok(AV[k] && typeof AV[k] === "object", "missing section " + k);
  }
});

test("every softkey row has exactly 12 entries with label, action, src and confirmed", () => {
  for (const d of DISPLAYS) {
    assert.ok(rowsOf(d).length > 0, d);
    for (const [lv, row] of rowsOf(d)) assert.equal(row.length, 12, `${d}.${lv} has ${row.length} entries`);
  }
  each((e, w) => {
    assert.equal(typeof e.label, "string", w);
    assert.ok(e.action === null || (typeof e.action === "string" && e.action.length > 0), w + " action");
    assert.equal(e.label === "", e.action === null, w + ": a blank key has no action and a key with an action has a label");
    assert.ok(typeof e.src === "string" && e.src.length > 0, w + " src");
    assert.equal(typeof e.confirmed, "boolean", w + " confirmed");
    if (!e.confirmed) assert.ok(e.why, w + ": confirmed:false needs a why");
  });
});

test("the required levels exist; no synthetic vision level", () => {
  for (const lv of ["top", "INSET", "PFD", "WIND", "HSI_FRMT", "ALT_UNIT", "XPDR", "CODE"]) assert.ok(AV.softkeys.pfd[lv], "pfd." + lv);
  for (const lv of ["top", "ENGINE", "LEAN", "SYSTEM", "GAL_REM", "MAP", "CHKLIST"]) assert.ok(AV.softkeys.mfd[lv], "mfd." + lv);
  assert.equal(AV.softkeys.pfd.SYN_VIS, undefined);
});

test("every action id is listed in actions, and every listed action is used", () => {
  const used = usedActions();
  for (const [a, where] of used) assert.ok(a in AV.actions, `${where}: action ${a} not listed in actions`);
  for (const a of Object.keys(AV.actions)) {
    assert.ok(used.has(a), `actions.${a} is listed but never used`);
    assert.ok(typeof AV.actions[a] === "string" && AV.actions[a].length > 0, a);
  }
});

test("every goto, then and parent target exists on the same display", () => {
  each((e, w, d) => {
    if (e.action && e.action.startsWith("goto:")) assert.ok(AV.softkeys[d][e.action.slice(5)], `${w}: ${e.action} has no row`);
    if (e.then) assert.ok(AV.softkeys[d][e.then], `${w}: then ${e.then} has no row`);
  });
  for (const d of DISPLAYS) {
    const levels = AV.softkey_levels[d];
    for (const lv of Object.keys(AV.softkeys[d])) assert.ok(levels[lv], `softkey_levels.${d}.${lv} missing`);
    for (const [lv, m] of Object.entries(levels)) {
      assert.ok(AV.softkeys[d][lv], `softkey_levels.${d}.${lv} has no row`);
      assert.ok(m.parent === null || m.parent === "@page" || AV.softkeys[d][m.parent], `${d}.${lv}: parent ${m.parent}`);
      if (m.parent === "@page") assert.equal(d, "mfd", "@page is an MFD parent");
      // a row with BACK must have somewhere to go back to
      if (AV.softkeys[d][lv].some((e) => e.action === "back")) assert.ok(m.parent !== null, `${d}.${lv} has BACK but no parent`);
    }
  }
});

test("no label for equipment that is not installed; needs names known equipment", () => {
  each((e, w) => {
    if (e.needs) {
      assert.ok(INSTALLED.has(e.needs) || ABSENT.has(e.needs), `${w}: unknown equipment ${e.needs}`);
      if (ABSENT.has(e.needs)) {
        assert.equal(e.label, "", `${w}: ${e.needs} is not installed but the key is labelled ${e.label}`);
        assert.equal(e.action, null, `${w}: ${e.needs} is not installed but the key has an action`);
        assert.ok(e.if_installed, `${w}: say which key would be there`);
      } else {
        assert.notEqual(e.label, "", `${w}: ${e.needs} is installed, the key must have a label`);
      }
    }
    if (e.if_installed) assert.ok(ABSENT.has(e.needs), `${w}: if_installed without a missing option`);
    for (const s of (e.cycle && e.cycle.skipped) || []) assert.ok(ABSENT.has(s.needs), `${w}: skipped ${s.state} must be not installed`);
    if (e.cycle) {
      assert.ok(Array.isArray(e.cycle.states) && e.cycle.states.length >= 2, w + " cycle states");
      if (e.cycle.labels) assert.equal(e.cycle.labels.length, e.cycle.states.length, w + " cycle labels");
    }
  });
  for (const [ctx, m] of Object.entries(AV.menus)) for (const it of m.items || []) {
    if (it.needs) assert.ok(INSTALLED.has(it.needs), `menus.${ctx} ${it.label}: needs ${it.needs} not installed`);
  }
  // decision 24 lists exactly these as not installed
  for (const id of ["adf", "datalink_weather", "stormscope", "svt", "taws_b", "charts", "telephone", "com3"]) assert.ok(ABSENT.has(id), id);
  for (const id of ["pfd", "mfd", "audio_panel", "nav_com_1", "nav_com_2", "xpdr_mode_s", "tis", "dme", "afcs", "gps", "mfd_checklist"]) assert.ok(INSTALLED.has(id), id);
  for (const id of INSTALLED) assert.ok(!ABSENT.has(id), id + " both installed and not installed");
});

test("labels with a value read the aircraft number from the training values", () => {
  let n = 0;
  each((e, w) => {
    if (!e.value) { assert.ok(!e.label.includes("%v"), w); return; }
    n++;
    assert.ok(P.has(e.value.id), `${w}: ${e.value.id} not in c172s-training-values.json`);
    const v = P.v(e.value.id) * (e.value.times || 1);
    assert.ok(Number.isFinite(v) && v > 0, w);
    assert.match(e.label.replace("%v", String(v)), /^\d+(\.\d+)? GAL$/, w);
    assert.ok(v <= P.v("fuel.usable"), `${w}: preset above usable fuel`);
  });
  assert.ok(n >= 2, "the two GAL REM preset keys");
  for (const r of AV.timer_refs.refs) assert.ok(P.has(r.speed), `timer_refs ${r.id}: ${r.speed}`);
  assert.ok(P.has(AV.pages.mfd.eis.gal_rem.max.id));
});

test("MFD pages: groups in order, each page row exists, sources marked", () => {
  const g = AV.pages.mfd.groups.map((x) => x.id);
  assert.deepEqual(g, ["MAP", "WPT", "AUX", "NRST"]);
  const all = [...AV.pages.mfd.groups.flatMap((x) => x.pages), AV.pages.mfd.checklist_page, ...AV.pages.mfd.fpl_key.pages, AV.pages.mfd.power_up];
  const ids = new Set();
  for (const p of all) {
    assert.ok(!ids.has(p.id), "duplicate page " + p.id);
    ids.add(p.id);
    assert.ok(AV.softkeys.mfd[p.softkeys], `page ${p.id}: softkey row ${p.softkeys} missing`);
    assert.ok(p.src && typeof p.confirmed === "boolean", p.id);
    if (!p.confirmed) assert.ok(p.why, p.id + " why");
    if (p.needs) assert.ok(INSTALLED.has(p.needs), p.id);
  }
  assert.ok(ids.has(AV.pages.mfd.default_page));
  for (const [lv, m] of Object.entries(AV.softkey_levels.mfd)) if (m.page) assert.ok(ids.has(m.page), `${lv}: page ${m.page}`);
  // weather datalink, lightning detector and satellite audio pages are not there
  for (const p of all) assert.doesNotMatch(p.label, /WEATHER|STORMSCOPE|XM/, p.id);
});

test("windows, menus and constants carry src and confirmed", () => {
  for (const d of ["pfd", "mfd"]) for (const [id, w] of Object.entries(AV.windows[d])) {
    assert.ok(w.src && typeof w.confirmed === "boolean", `windows.${d}.${id}`);
    if (w.menu) assert.ok(AV.menus[w.menu], `windows.${d}.${id}: menu ${w.menu}`);
  }
  for (const id of ["dto", "fpl", "proc", "nrst", "tmr", "alerts", "dme_info", "dme_tune"]) assert.ok(AV.windows.pfd[id], "window " + id);
  for (const [ctx, m] of Object.entries(AV.menus)) {
    if (ctx === "rules") continue;
    assert.ok(m.items.length > 0, ctx);
    for (const it of m.items) {
      assert.ok(it.label && it.src && typeof it.confirmed === "boolean", `menus.${ctx} ${it.label}`);
      if (!it.confirmed) assert.ok(it.why, `menus.${ctx} ${it.label} why`);
    }
  }
  for (const [k, c] of Object.entries(AV.av_nav)) {
    assert.ok(c.src && typeof c.confirmed === "boolean", "av_nav." + k);
    if ("value" in c) assert.ok(Number.isFinite(c.value) && c.value > 0 && c.p_id, "av_nav." + k + " value and p_id");
    if (!c.confirmed) assert.ok(c.why, "av_nav." + k + " why");
  }
  for (const k of ["cdi_fs_enr_nm", "cdi_fs_term_nm", "cdi_fs_apr_nm", "vor_dev_deg_per_dot", "loc_dev_deg_full", "gs_dev_deg_full", "marker_cone_deg", "vor_range_nm", "ils_range_nm"]) {
    assert.ok(Number.isFinite(AV.av_nav[k] && AV.av_nav[k].value), "av_nav." + k);
  }
  const r = AV.map.ranges_nm.value;
  for (let i = 1; i < r.length; i++) assert.ok(r[i] > r[i - 1], "ranges ascending");
  assert.ok(r.includes(AV.map.default_range_nm.mfd) && r.includes(AV.map.default_range_nm.inset));
  assert.deepEqual(AV.map.declutter.levels.map((l) => l.level), [0, 1, 2, 3]);
  assert.deepEqual(AV.timer_refs.minimums.modes, ["OFF", "BARO", "TEMP COMP"]);
  assert.deepEqual(AV.xpdr.modes.map((m) => m.id), ["STBY", "ON", "ALT", "GND"]);
  assert.match(AV.xpdr.vfr_code.value, /^[0-7]{4}$/);
});

test("routes: forwarded keys exist in cockpit-controls; the ELT is not forwarded", () => {
  const keys = new Set(CONTROLS.controls.map((c) => c.state_key));
  const R = AV.routes;
  assert.ok(!R.forward_prefixes.some((p) => p.startsWith("elt")), "elt is not forwarded");
  for (const p of ["fms.", "pfd.", "mfd.", "radio.", "audio.", "ap.", "xpdr."]) assert.ok(R.forward_prefixes.includes(p), p);
  for (const k of ["nav.baro", "nav.crs", "disp.backup"]) assert.ok(R.forward_keys.includes(k), k);
  for (const k of R.pfd_bezel.keys) assert.ok(keys.has(k), "pfd bezel key not in cockpit-controls: " + k);
  for (const k of Object.values(R.pfd_bezel.knobs)) assert.ok(keys.has(k), k);
  for (const k of Object.values(R.mfd_bezel_planned.shared_knobs)) assert.ok(keys.has(k), "shared MFD knob maps to unknown key " + k);
  for (const k of R.mfd_bezel_planned.keys) assert.ok(keys.has(k), "MFD bezel key not in cockpit-controls: " + k);
  for (let i = 1; i <= 12; i++) {
    assert.ok(keys.has("pfd.softkey_" + i), "pfd.softkey_" + i);
    assert.ok(R.mfd_bezel_planned.keys.includes("mfd.softkey_" + i), "mfd.softkey_" + i);
  }
  const fwd = (k) => R.forward_prefixes.some((p) => k.startsWith(p)) || R.forward_keys.includes(k);
  for (const k of [...R.pfd_bezel.keys, ...R.mfd_bezel_planned.keys, ...Object.values(R.mfd_bezel_planned.shared_knobs)]) assert.ok(fwd(k), "not forwarded: " + k);
});
