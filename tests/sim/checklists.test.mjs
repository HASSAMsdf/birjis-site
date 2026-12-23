// node --test tests/sim/ : step B6-A, the MFD checklists (docs/flight-contract.md «Step B6, checklists»).
// 1. The data: data/checklists.json (public structure) and the paid texts (content/c172/cockpit-modes.json mfd_checklists) pass
//    sim/checklists.js checklistIssues: every id, control, state key, sys.out path and {{v:}} token exists, Latin and Arabic both
//    ways; and broken copies are caught. The tests read the texts only to check them: no paid line is written here.
// 2. The page logic of sim/avionics.js on the built file (CRG p104-105): the FMS knobs on GROUP / CHECKLIST / the items, ENT
//    checks and moves on, CLR and UNCHECK remove a check, *Checklist Finished*, GO TO NEXT CHECKLIST?, EXIT, EMERGCY and RETURN,
//    a power loss, both panel variants, and the unit without a file. The display texts used here are stubs made from the ids.
// 3. expect: evalExpect on a live sys. 4. Our own words: no run of six words in a row shared with the G1000 guides on disk
//    (BIRJIS_SRC_TEXTS, skipped without it). 5. The Arabic panel (site/v2/flight/chk_panel.js).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { buildChecklists, evalExpect, checklistIssues, latin } from "../../sim/checklists.js";
import { checklistPanel, panelFor } from "../../site/v2/flight/chk_panel.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const VALUES = J("data/c172s-training-values.json");
const P = makeParams(VALUES);
const CT = J("data/cockpit-controls.json");
const AV = J("data/avionics.json");
const W = J("data/world.json");
const ST = J("data/checklists.json");
const TEXTS = J("content/c172/cockpit-modes.json").mfd_checklists;
const HOME_APT = W.airports[0], HOME = HOME_APT.parking[0];
const PARKED = { tas_ms: 0, rho: 1.204, oat_c: 14, onGround: true, alt_ft: HOME_APT.elev_ft, hdg_deg: HOME.hdg, vs_fpm: 0, pitch_deg: 0, roll_deg: 0, x_m: HOME.pos[0], z_m: HOME.pos[1] };
const clone = (o) => JSON.parse(JSON.stringify(o));
const VARIANTS = ["2017-2022", "2023+"];

// stub display texts made from the ids (the real lines are paid)
function stubTexts(st = ST) {
  const t = { chk_poh_en: "stub", chk_poh_ar: "تجربة", groups: {}, lists: {}, lines: {} };
  for (const g of st.groups) {
    t.groups[g.id] = { chk_grp_en: g.id, chk_grp_ar: "مجموعة " + g.id };
    for (const l of g.lists) {
      t.lists[l.id] = { chk_list_en: l.id, chk_list_ar: "قائمة " + l.id };
      for (const it of l.items) t.lines[it.id] = { chk_line_en: it.id, chk_line_ar: "بند " + it.id, chk_act_en: "x", chk_act_ar: "س" };
    }
  }
  return t;
}
const make = (variant = "2017-2022", o = {}) => createSystems(P, { controls: CT, variant, seed: 1, start: "cold", avionics: AV, world: W, ...o });
function run(s, sec, env, dt = 1 / 60) { for (let i = 0; i < Math.round(sec / dt); i++) s.step(dt, env); return s.out; }
const outsOf = () => Object.fromEntries(VARIANTS.map((v) => { const s = make(v); s.step(0.1, {}); return [v, s.out]; }));

// ---------------------------------------------------------------------------------------------------- 1. the data
test("data/checklists.json + the paid texts pass the validator (ids, controls, state keys, out paths, tokens, both ways)", () => {
  const issues = checklistIssues({ structure: ST, texts: TEXTS, controls: CT, values: VALUES, outs: outsOf() });
  assert.deepEqual(issues, []);
  const normal = ST.groups.find((g) => g.id === "normal"), em = ST.groups.find((g) => g.id === "emergency");
  assert.deepEqual(normal.lists.map((l) => l.id), ["preflight_cabin", "before_start", "start", "after_start", "taxi", "runup", "takeoff", "climb", "cruise", "descent", "before_landing", "after_landing", "securing"]);
  assert.ok(em && em.emergency === true, "the emergency group is flagged");
  for (const id of ["em_fire_start", "em_fail_after_to", "em_fail_flight", "em_low_volts", "em_cabin_fire", "em_descent"]) assert.ok(em.lists.some((l) => l.id === id), id);
  // the structure carries no text, and its about says the aircraft's own checklist rules
  assert.ok(!/chk_(?:line|act|list|grp|poh)_/.test(JSON.stringify(ST.groups)), "no text field in the structure");
  assert.match(ST.about, /POH/);
  assert.ok(TEXTS.chk_poh_en && TEXTS.chk_poh_ar, "the notice that the real POH checklist rules");
  // every item that names a control names a real one; most say when they are done
  const items = ST.groups.flatMap((g) => g.lists.flatMap((l) => l.items));
  assert.ok(items.length >= 150, `${items.length} items`);
  assert.ok(items.filter((it) => it.expect).length >= 80, "expect on the items where it is clear");
});

test("the validator catches broken copies", () => {
  const outs = outsOf();
  const issues = (st, tx) => checklistIssues({ structure: st, texts: tx, controls: CT, values: VALUES, outs });
  const first = (st) => st.groups[0].lists[0].items[0];
  let st = clone(ST); first(st).controls = ["no_such_control"];
  assert.ok(issues(st, TEXTS).some((m) => /unknown control no_such_control/.test(m)));
  st = clone(ST); first(st).expect = { sw: "no.such_key", is: "ON" };
  assert.ok(issues(st, TEXTS).some((m) => /not a state key/.test(m)));
  st = clone(ST); first(st).expect = { out: "eng.no_such", is: true };
  assert.ok(issues(st, TEXTS).some((m) => /sys\.out\.eng\.no_such does not exist/.test(m)));
  st = clone(ST); first(st).expect = { out: "eng.rpm", min: 1800 };
  assert.ok(issues(st, TEXTS).some((m) => /bare number/.test(m)));
  st = clone(ST); first(st).expect = { out: "eng.rpm", min: "v:no.such_value" };
  assert.ok(issues(st, TEXTS).some((m) => /not a value of the data file/.test(m)));
  st = clone(ST); first(st).expect = { sw: "elec.bat", is: "MAYBE" };
  assert.ok(issues(st, TEXTS).some((m) => /MAYBE is not a position/.test(m)));
  st = clone(ST); first(st).expect = { out: "annun", has: "NO SUCH LIGHT" };
  assert.ok(issues(st, TEXTS).some((m) => /not an annunciation/.test(m)));
  st = clone(ST); first(st).text = "x";
  assert.ok(issues(st, TEXTS).some((m) => /carries no text/.test(m)));
  const id = first(ST).id;
  let tx = clone(TEXTS); delete tx.lines[id].chk_line_ar;
  assert.ok(issues(ST, tx).some((m) => m.includes(`texts.lines.${id}: no chk_line_ar`)));
  tx = clone(TEXTS); tx.lines[id].chk_line_en = "SET {{v:no.such}}"; tx.lines[id].chk_line_ar = "اضبط {{v:no.such}}";
  assert.ok(issues(ST, tx).some((m) => /not a value of the data file/.test(m)));
  tx = clone(TEXTS); tx.lines[id].chk_line_en = "SET {{v:engine.ground_rpm[0]}}"; tx.lines[id].chk_line_ar = "اضبط";
  assert.ok(issues(ST, tx).some((m) => /tokens differ/.test(m)));
  tx = clone(TEXTS); tx.lines[id].chk_act_en = "1800 RPM";
  assert.ok(issues(ST, tx).some((m) => /a number with a unit/.test(m)));
  tx = clone(TEXTS); tx.lines[id].chk_line_en = "مرحبا";
  assert.ok(issues(ST, tx).some((m) => /plain Latin/.test(m)));
  tx = clone(TEXTS); tx.lines.not_in_structure = { chk_line_en: "A", chk_line_ar: "ب" };
  assert.ok(issues(ST, tx).some((m) => /not_in_structure: not in the structure/.test(m)));
  tx = clone(TEXTS); delete tx.chk_poh_ar;
  assert.ok(issues(ST, tx).some((m) => /chk_poh_ar/.test(m)));
  tx = clone(TEXTS); tx.sources = tx.sources.filter((s) => s.id !== "NAV3-IM");
  assert.ok(issues(ST, tx).some((m) => /texts\.sources: no NAV3-IM/.test(m)));
  st = clone(ST); st.sources = st.sources.filter((s) => s.id !== "NAV3-IM");
  assert.ok(issues(st, TEXTS).some((m) => /structure\.sources: no NAV3-IM/.test(m)));
});

// review of B6-A (F4): several lists follow procedures of the 172S NAV III information manual step by step (the low-voltage
// procedure of section 3, the standby battery test before starting of section 4), so it is a source of both files beside the two FAA
// handbooks, and the notice the subscriber reads says so (checked by a word, the notice itself is paid and not written here)
test("sources: the lists name the FAA handbooks and the NAV III information manual, in both files and in the notice", () => {
  const SRC = new Set(J("content/sources.json").map((s) => s.id));
  for (const [where, l] of [["data/checklists.json", ST.sources], ["mfd_checklists", TEXTS.sources]]) {
    const got = l.map((s) => s.id);
    for (const id of ["AFH", "PHAK", "NAV3-IM"]) assert.ok(got.includes(id), `${where}: ${id} in [${got.join(", ")}]`);
    for (const id of got) assert.ok(SRC.has(id), `${where}: ${id} is in content/sources.json`);
  }
  assert.ok(/NAV III information manual/.test(TEXTS.chk_poh_en), "the English notice names the information manual");
  assert.ok(/دليل معلومات 172S NAV III/.test(TEXTS.chk_poh_ar), "the Arabic notice names it");
});

// review of B6-A (F5): validate:content allows {{v:id}} tokens only inside mfd_checklists. The flat cockpit (site/v2/cockpit) and the app
// resolve {{fact:}} alone, so a {{v:}} token in an old checklist step would show as raw braces there: the validator must refuse it. A copy
// of the file with one such token goes to a temp dir (BIRJIS_CKM); only the token's error line is read, never a text of the file.
test("validate:content: a {{v:}} token is an error outside mfd_checklists and allowed inside it", () => {
  const M = J("content/c172/cockpit-modes.json"), tok = "{{v:start.stby_test_s}}";
  assert.ok(JSON.stringify(M.mfd_checklists).includes("{{v:"), "mfd_checklists has {{v:}} tokens");
  M.checklist[0].step_ar += ` ${tok}`; M.checklist[0].step_en += ` ${tok}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ckm-")), f = path.join(dir, "cockpit-modes.json");
  try {
    fs.writeFileSync(f, JSON.stringify(M));
    const r = spawnSync(process.execPath, [ROOT + "scripts/validate-content.mjs"], { encoding: "utf8", env: { ...process.env, BIRJIS_CKM: f } });
    const lines = r.stdout.split("\n").filter((l) => /^ERROR /.test(l));
    const tokErr = lines.filter((l) => l.includes("unknown token"));
    assert.equal(r.status, 1, "the broken copy fails");
    // step_ar and step_en of the old step: two errors for the one token, and none for the tokens of mfd_checklists
    assert.deepEqual(tokErr.map((l) => l.replace(/^ERROR /, "")), [1, 2].map(() => `c172/cockpit-modes.json: unknown token ${tok}`), "exactly the token of the old step (Arabic and English), none of mfd_checklists");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("buildChecklists: Latin upper case, tokens as values, per variant; no texts, no file", () => {
  assert.equal(buildChecklists(ST, null), null);
  const b = { };
  for (const v of VARIANTS) b[v] = buildChecklists(ST, stubTexts(), { variant: v, P });
  const lists = (v) => b[v].groups.flatMap((g) => g.lists.map((l) => l.id));
  const items = (v) => b[v].groups.flatMap((g) => g.lists.flatMap((l) => l.items.map((i) => i.id)));
  assert.ok(lists("2017-2022").includes("em_low_vacuum") && !lists("2023+").includes("em_low_vacuum"), "vacuum list only with the vacuum system");
  assert.ok(items("2017-2022").includes("ru_vacuum") && !items("2023+").includes("ru_vacuum"));
  assert.ok(items("2017-2022").includes("df_standby") && !items("2023+").includes("df_standby"));
  assert.ok(items("2023+").includes("df_gi275") && !items("2017-2022").includes("df_gi275"));
  const it = b["2017-2022"].groups[0].lists[0].items[0];
  assert.equal(it.text, it.id.toUpperCase()); assert.equal(it.action, "X");
  // the real texts build too, and every token becomes a number (no "---" left)
  for (const v of VARIANTS) {
    const r = buildChecklists(ST, TEXTS, { variant: v, P });
    assert.equal(r.groups.length, 2);
    const all = r.groups.flatMap((g) => [g.name, ...g.lists.flatMap((l) => [l.name, ...l.items.flatMap((i) => [i.text, i.action])])]);
    assert.ok(all.every((s) => !s.includes("---") && !s.includes("{{")), "every token resolved");
    assert.ok(all.every((s) => /^[\x20-\x7E]*$/.test(s)), "Latin on the display");
  }
  assert.equal(latin("A {{v:engine.ground_rpm}} B", P), `A ${P.v("engine.ground_rpm").join("-")} B`);
  assert.equal(latin("{{v:engine.ground_rpm[1]}}", P), String(P.v("engine.ground_rpm")[1]));
  assert.equal(latin("{{v:no.such}}", P), "---");
});

// ---------------------------------------------------------------------------------------------------- 2. the page logic
function onPage(variant = "2017-2022", texts = stubTexts()) {
  const env = { ...PARKED, checklists: texts ? buildChecklists(ST, texts, { variant, P }) : null };
  const s = make(variant, { env });
  for (const id of ["master_bat", "master_alt", "avn_bus1", "avn_bus2"]) s.set(id, "ON");
  run(s, P.v("av.gdu_boot_s") + 1, env);
  const u = pageOf(s, env);
  u.press("mfd_ent"); run(s, 0.3, env);
  return u;
}
// the other panel, as site/v2/flight/main.js setVariant does it: serialize, a new sys of that variant, restore, then the steps carry
// that variant's checklist file (feedChecklists)
function switchTo(u, variant, texts = stubTexts()) {
  const snap = u.s.serialize();
  const env = { ...PARKED, checklists: buildChecklists(ST, texts, { variant, P }) };
  const s = make(variant, { env });
  s.restore(snap);
  run(s, 0.2, env);
  return pageOf(s, env);
}
function pageOf(s, env) {
  const u = {
    s, env,
    get M() { return s.out.av.mfd; },
    get K() { return s.out.av.mfd.chklist; },
    press(id) { s.press(id); s.release(id); run(s, 0.1, env); },
    turn(id, n) { s.turn(id, n); run(s, 0.1, env); },
    labels() { return s.out.av.mfd.softkeys.map((k) => k.label); },
    soft(label) { const k = s.out.av.mfd.softkeys; const i = k.findIndex((x) => x.label === label); assert.ok(i >= 0, `no ${label} in [${u.labels().join("|")}]`); u.press(`mfd_softkey_${i + 1}`); return k[i]; },
    key(label) { return s.out.av.mfd.softkeys.find((x) => x.label === label); },
  };
  return u;
}
const ids = (u) => u.K.ids;
// from GROUP the large knob goes on to CHECKLIST (p104 step 4), and ENT there puts the cursor on the first item (step 5)
const toItems = (u) => {
  for (let i = 0; i < 3 && u.K.field !== "items"; i++) { if (u.K.field === "group") u.turn("mfd_fms_outer", 1); else u.press("mfd_ent"); }
  assert.equal(u.K.field, "items");
};

test("CHKLIST opens the page on the current item; the large knob moves items -> CHECKLIST -> GROUP and back, the small knob changes the field", () => {
  const u = onPage();
  assert.equal(u.M.page.id, "nav_map");
  assert.equal(u.key("CHKLIST").enabled, true);
  u.soft("CHKLIST");
  assert.equal(u.M.page.id, "checklist");
  assert.deepEqual(u.labels().filter(Boolean), ["ENGINE", "CHECK", "RETURN", "EXIT", "EMERGCY"]);
  assert.equal(u.K.available, true);
  // the cursor starts on the current item (the first item of the first list): checklist_page.cursor_start
  assert.equal(u.K.field, "items", "the cursor starts on the items");
  assert.deepEqual([ids(u).group, ids(u).list, ids(u).item], ["normal", "preflight_cabin", ST.groups[0].lists[0].items[0].id]);
  // large knob back: CHECKLIST, then GROUP; on again: CHECKLIST, the items
  u.turn("mfd_fms_outer", -1); assert.equal(u.K.field, "list");
  u.turn("mfd_fms_outer", -1); assert.equal(u.K.field, "group");
  u.turn("mfd_fms_outer", 1); assert.equal(u.K.field, "list");
  u.turn("mfd_fms_outer", 1); assert.equal(u.K.field, "items"); assert.equal(ids(u).item, ST.groups[0].lists[0].items[0].id);
  u.turn("mfd_fms_outer", -2); assert.equal(u.K.field, "group");
  // small knob on GROUP: the emergency group, and back
  u.turn("mfd_fms_inner", 1); assert.equal(ids(u).group, "emergency"); assert.equal(ids(u).list, "em_fire_start");
  u.turn("mfd_fms_inner", -1); assert.equal(ids(u).group, "normal");
  // ENT accepts the group and the cursor stays on GROUP (checklist_page.ent_group); the large knob goes on to CHECKLIST
  u.press("mfd_ent"); assert.equal(u.K.field, "group");
  u.turn("mfd_fms_outer", 1); assert.equal(u.K.field, "list");
  u.turn("mfd_fms_inner", 5); assert.equal(ids(u).list, "runup");
  u.press("mfd_ent"); assert.equal(u.K.field, "items"); assert.equal(u.K.item, 0);
  // either knob scrolls the items
  u.turn("mfd_fms_inner", 2); assert.equal(u.K.item, 2);
  u.turn("mfd_fms_outer", 1); assert.equal(u.K.item, 3);
  u.turn("mfd_fms_outer", -3); assert.equal(u.K.item, 0);
  u.turn("mfd_fms_outer", -1); assert.equal(u.K.field, "list", "large knob back from the first item: the CHECKLIST field");
  // leaving and opening again: the cursor is back on the current item of the list left (runup, item 0)
  u.soft("EXIT"); assert.equal(u.M.page.id, "nav_map");
  u.soft("CHKLIST"); assert.equal(u.K.field, "items"); assert.equal(ids(u).list, "runup");
  // a turn of several detents is that many steps: from the first item four back are CHECKLIST, GROUP, then two page groups (NRST, AUX)
  u.turn("mfd_fms_outer", -4); assert.equal(u.M.page.group, "AUX");
});

// review of B6-A (F2): the procedures of CRG p104 (steps 1-6) and p105 (emergency, steps 1-4) followed literally, key by key. "Turn the
// large FMS knob to select GROUP" is turning it back until the cursor is on GROUP (the fields sit above the items), and the page must
// never be left on the way; "turn the large knob to select CHECKLIST" after the ENT of step 3 is one turn on.
test("CRG p104 steps 1-6 and p105 steps 1-4, followed literally, open and check the wanted list", () => {
  for (const v of VARIANTS) {
    const u = onPage(v);
    const want = { g: "emergency", l: "em_low_volts" };
    // p104 1) CHKLIST
    u.soft("CHKLIST"); assert.equal(u.M.page.id, "checklist", v);
    // 2) turn the large knob to the GROUP field (back, at most the items above the cursor plus CHECKLIST)
    let turns = 0;
    while (u.K.field !== "group" && turns < 30) { u.turn("mfd_fms_outer", -1); turns++; assert.equal(u.M.page.id, "checklist", `${v} step 2 stays on the page`); }
    assert.equal(u.K.field, "group", `${v} step 2 reaches GROUP`); assert.equal(turns, 2, `${v} two turns from the first item`);
    // 3) the small knob to the group, ENT
    u.turn("mfd_fms_inner", u.K.groups.findIndex((g) => g.id === want.g) - u.K.group); u.press("mfd_ent");
    assert.equal(ids(u).group, want.g); assert.equal(u.K.field, "group", `${v} step 3: ENT keeps the cursor on GROUP`);
    // 4) the large knob to the CHECKLIST field: one turn on
    u.turn("mfd_fms_outer", 1); assert.equal(u.K.field, "list", `${v} step 4 reaches CHECKLIST`);
    // 5) the knob to the list, ENT: the first item in the white box
    const li = u.K.groups[u.K.group].listIds.indexOf(want.l);
    u.turn("mfd_fms_inner", li - u.K.list); u.press("mfd_ent");
    assert.deepEqual([ids(u).list, u.K.field, u.K.item], [want.l, "items", 0], `${v} step 5`);
    // 6) ENT checks the selected item and selects the next; CHECK does the same
    u.press("mfd_ent"); u.soft("CHECK");
    assert.deepEqual(u.K.items.map((x) => x.checked).slice(0, 3), [true, true, false], `${v} step 6`); assert.equal(u.K.item, 2);
    assert.equal(ids(u).list, want.l, `${v} no other list was touched`);
    // p105: EXIT, then 1) CHKLIST 2) EMERGCY 3) the knob to the emergency list, ENT 4) ENT checks
    u.soft("EXIT"); u.soft("CHKLIST"); u.soft("EMERGCY");
    assert.deepEqual([ids(u).group, u.K.field], ["emergency", "list"], `${v} p105 step 2`);
    const fi = u.K.groups[u.K.group].listIds.indexOf("em_fire_flight");
    u.turn("mfd_fms_inner", fi - u.K.list); u.press("mfd_ent");
    assert.deepEqual([ids(u).list, u.K.field, u.K.item], ["em_fire_flight", "items", 0], `${v} p105 step 3`);
    u.press("mfd_ent"); assert.equal(u.K.items[0].checked, true, `${v} p105 step 4`); assert.equal(u.K.item, 1);
  }
});

test("ENT checks the item and selects the next; CLR and UNCHECK remove a check; ENT on a checked item moves on", () => {
  const u = onPage();
  u.soft("CHKLIST"); toItems(u);
  u.press("mfd_ent");
  assert.deepEqual(u.K.items.slice(0, 2).map((x) => x.checked), [true, false]);
  assert.equal(u.K.item, 1);
  assert.equal(u.K.finished, false);
  // CHECK softkey does the same as ENT
  u.soft("CHECK");
  assert.equal(u.K.items[1].checked, true); assert.equal(u.K.item, 2);
  // back on a checked item the softkey reads UNCHECK and removes it
  u.turn("mfd_fms_inner", -1);
  assert.ok(u.key("UNCHECK") && !u.key("CHECK"), "CHECK becomes UNCHECK on a checked item");
  u.soft("UNCHECK");
  assert.equal(u.K.items[1].checked, false); assert.equal(u.K.item, 1, "the cursor stays");
  assert.ok(u.key("CHECK"));
  // CLR removes a check too
  u.turn("mfd_fms_inner", -1); assert.equal(u.K.items[0].checked, true);
  u.press("mfd_clr"); assert.equal(u.K.items[0].checked, false);
  // ENT on a checked item that is not the last: on to the next
  u.press("mfd_ent"); assert.equal(u.K.items[0].checked, true); assert.equal(u.K.item, 1);
  u.turn("mfd_fms_inner", -1); u.press("mfd_ent"); assert.equal(u.K.item, 1); assert.equal(u.K.items[1].checked, false);
});

test("the finished list: *Checklist Finished*, ENT to GO TO NEXT CHECKLIST?, ENT opens the next list; the last list has no next", () => {
  const u = onPage();
  u.soft("CHKLIST"); toItems(u);
  const n = u.K.items.length;
  for (let i = 0; i < n; i++) u.press("mfd_ent");
  assert.equal(u.K.finished, true);
  assert.equal(u.K.item, n - 1, "the cursor stays on the last item");
  assert.equal(u.K.goNext, false);
  assert.equal(u.K.hasNext, true);
  u.press("mfd_ent");
  assert.equal(u.K.goNext, true, "GO TO NEXT CHECKLIST? under the cursor");
  assert.equal(u.K.ids.item, null);
  // CLR backs out to the last item, the small knob forward past it comes back
  u.press("mfd_clr"); assert.equal(u.K.goNext, false); assert.equal(u.K.item, n - 1); assert.equal(u.K.finished, true, "CLR on GO TO NEXT takes no check");
  u.turn("mfd_fms_inner", 1); assert.equal(u.K.goNext, true);
  u.press("mfd_ent");
  assert.equal(u.K.ids.list, "before_start"); assert.equal(u.K.item, 0); assert.equal(u.K.finished, false);
  // the checks of the first list are kept
  u.turn("mfd_fms_outer", -1); u.turn("mfd_fms_inner", -1); u.press("mfd_ent");
  assert.equal(u.K.ids.list, "preflight_cabin"); assert.equal(u.K.finished, true, "its checks are kept");
  // the last list of the group: finished, but no GO TO NEXT
  u.turn("mfd_fms_outer", -1); u.turn("mfd_fms_inner", 20); u.press("mfd_ent");
  assert.equal(u.K.ids.list, "securing");
  const m = u.K.items.length;
  for (let i = 0; i < m + 2; i++) u.press("mfd_ent");
  assert.equal(u.K.finished, true); assert.equal(u.K.hasNext, false); assert.equal(u.K.goNext, false);
  u.turn("mfd_fms_inner", 3); assert.equal(u.K.goNext, false); assert.equal(u.K.item, m - 1);
});

test("EXIT returns to the page before; EMERGCY jumps to the emergency group and RETURN back to the same item", () => {
  const u = onPage();
  u.turn("mfd_fms_outer", 2); // AUX
  const before = u.M.page.id;
  u.soft("CHKLIST");
  assert.equal(u.key("RETURN").enabled, false, "RETURN dim until EMERGCY was used");
  toItems(u);
  u.press("mfd_ent"); u.press("mfd_ent");
  u.soft("EMERGCY");
  assert.equal(u.K.ids.group, "emergency"); assert.equal(u.K.ids.list, "em_fire_start"); assert.equal(u.K.field, "list");
  assert.equal(u.key("RETURN").enabled, true);
  u.turn("mfd_fms_inner", 2); u.press("mfd_ent"); u.press("mfd_ent");
  assert.equal(u.K.items[0].checked, true);
  u.soft("RETURN");
  assert.equal(u.K.ids.group, "normal"); assert.equal(u.K.ids.list, "preflight_cabin"); assert.equal(u.K.item, 2); assert.equal(u.K.field, "items");
  assert.equal(u.K.items.filter((x) => x.checked).length, 2, "the normal list's checks are kept");
  assert.equal(u.key("RETURN").enabled, false);
  u.soft("EXIT");
  assert.equal(u.M.page.id, before, "EXIT: back to the page shown before");
  // the large FMS knob reaches the page too (after NRST), and EXIT from there goes to the default page
  u.turn("mfd_fms_outer", 2); // AUX -> NRST -> CHECKLIST
  assert.equal(u.M.page.id, "checklist");
  // ENGINE on the checklist row opens the engine softkeys (LEAN, SYSTEM) of the engine strip (CRG p149)
  u.soft("ENGINE");
  assert.ok(u.labels().includes("LEAN") && u.labels().includes("SYSTEM"), u.labels().join("|"));
});

test("a power loss of the MFD clears the checks and the place in the lists", () => {
  const u = onPage();
  u.soft("CHKLIST"); toItems(u);
  u.press("mfd_ent"); u.press("mfd_ent");
  assert.equal(u.K.items.filter((x) => x.checked).length, 2);
  u.s.set("avn_bus2", "OFF"); u.s.set("avn_bus1", "OFF"); run(u.s, 1, u.env);
  u.s.set("master_bat", "OFF"); u.s.set("master_alt", "OFF"); run(u.s, 1, u.env);
  for (const id of ["master_bat", "master_alt", "avn_bus1", "avn_bus2"]) u.s.set(id, "ON");
  run(u.s, P.v("av.gdu_boot_s") + 1, u.env);
  u.press("mfd_ent"); run(u.s, 0.3, u.env);
  u.soft("CHKLIST");
  assert.equal(u.K.items.filter((x) => x.checked).length, 0, "no check survives");
  assert.equal(u.K.ids.list, "preflight_cabin");
});

test("both panel variants: the 2023+ lists have no vacuum list and the GI 275 item", () => {
  for (const v of VARIANTS) {
    const u = onPage(v);
    u.soft("CHKLIST");
    u.soft("EMERGCY");
    const em = u.K.groups.find((g) => g.id === "emergency");
    assert.equal(em.listIds.includes("em_low_vacuum"), v === "2017-2022", v);
    const i = em.listIds.indexOf("em_display");
    u.turn("mfd_fms_inner", i); u.press("mfd_ent");
    const items = u.K.items.map((x) => x.id);
    assert.equal(items.includes("df_gi275"), v === "2023+", v);
    assert.equal(items.includes("df_standby"), v === "2017-2022", v);
  }
});

// review of B6-A (F1): the place and the checks are kept by id, so a variant switch (main.js: serialize -> a new sys -> restore, then the
// other panel's file) finds them again in the other panel's lists; a list or an item that panel does not have is dropped, never moved
// onto another one
test("a variant switch keeps the place and the checks by id; what the other panel lacks is dropped, not moved", () => {
  const checkedIds = (u) => u.K.items.filter((x) => x.checked).map((x) => x.id);
  const toList = (u, gid, lid) => {   // from the current item: back to GROUP, the group, on to CHECKLIST, the list, ENT
    while (u.K.field !== "group") u.turn("mfd_fms_outer", -1);
    u.turn("mfd_fms_inner", u.K.groups.findIndex((g) => g.id === gid) - u.K.group); u.press("mfd_ent"); u.turn("mfd_fms_outer", 1);
    u.turn("mfd_fms_inner", u.K.groups[u.K.group].listIds.indexOf(lid) - u.K.list); u.press("mfd_ent");
    assert.deepEqual([u.K.ids.group, u.K.ids.list, u.K.field], [gid, lid, "items"]);
  };
  // 1. runup on 2017-2022 (ru_vacuum is only there): ru_vacuum and ru_engine checked, the cursor on ru_idle
  let u = onPage("2017-2022");
  u.soft("CHKLIST"); toList(u, "normal", "runup");
  const at = (id) => u.K.items.findIndex((x) => x.id === id);
  u.turn("mfd_fms_inner", at("ru_vacuum")); u.press("mfd_ent"); u.press("mfd_ent");
  assert.deepEqual(checkedIds(u), ["ru_vacuum", "ru_engine"]); assert.equal(u.K.ids.item, "ru_idle");
  // a check of the first list, kept through the switch too
  u = switchTo(u, "2023+");
  assert.deepEqual([u.K.ids.group, u.K.ids.list, u.K.ids.item, u.K.field], ["normal", "runup", "ru_idle", "items"], "the same list and item");
  assert.deepEqual(checkedIds(u), ["ru_engine"], "ru_engine still checked (not the item at its old position); ru_vacuum dropped");
  u.press("mfd_ent"); assert.deepEqual(checkedIds(u), ["ru_engine", "ru_idle"]);
  // back to 2017-2022: ru_vacuum's check is gone for good, the others are kept
  u = switchTo(u, "2017-2022");
  assert.deepEqual(checkedIds(u), ["ru_engine", "ru_idle"]); assert.equal(u.K.ids.list, "runup");
  // 2. em_low_vacuum (2017-2022 only), vc_gauge checked, then 2023+: a real list of the emergency group, nothing checked on it, and
  // the knobs, ENT, CLR and CHECK work there
  u = onPage("2017-2022");
  u.soft("CHKLIST"); u.soft("EMERGCY");
  u.turn("mfd_fms_inner", u.K.groups[u.K.group].listIds.indexOf("em_low_vacuum")); u.press("mfd_ent"); u.press("mfd_ent");
  assert.deepEqual(checkedIds(u), ["vc_gauge"]);
  u = switchTo(u, "2023+");
  const em = u.K.groups.find((g) => g.id === "emergency");
  assert.ok(!em.listIds.includes("em_low_vacuum") && em.listIds.includes(u.K.ids.list), `a list of the 2023+ emergency group (${u.K.ids.list})`);
  assert.ok(u.K.items.length > 0 && u.K.item >= 0 && u.K.item < u.K.items.length, `the cursor on one of its items (${u.K.item}/${u.K.items.length})`);
  assert.deepEqual(checkedIds(u), []);
  assert.equal(u.key("CHECK").enabled, true);
  u.press("mfd_ent"); assert.equal(u.K.items[0].checked, true, "ENT checks");
  u.press("mfd_clr"); u.turn("mfd_fms_inner", -1); u.press("mfd_clr"); assert.deepEqual(checkedIds(u), [], "CLR unchecks");
  u.turn("mfd_fms_outer", -1); assert.equal(u.K.field, "list", "the large knob moves on");
  u.turn("mfd_fms_inner", -1); assert.notEqual(u.K.ids.list, null);
  // 3. RETURN's place too: EMERGCY from runup's ru_idle, switch, RETURN comes back to runup's ru_idle on the other panel
  u = onPage("2017-2022");
  u.soft("CHKLIST"); toList(u, "normal", "runup");
  u.turn("mfd_fms_inner", u.K.items.findIndex((x) => x.id === "ru_idle"));
  u.soft("EMERGCY");
  u = switchTo(u, "2023+");
  assert.equal(u.key("RETURN").enabled, true);
  u.soft("RETURN");
  assert.deepEqual([u.K.ids.list, u.K.ids.item], ["runup", "ru_idle"]);
  // 4. em_display's df_standby (2017-2022) checked with df_backup: df_backup kept, df_standby dropped, df_gi275 not checked
  u = onPage("2017-2022");
  u.soft("CHKLIST"); u.soft("EMERGCY");
  u.turn("mfd_fms_inner", u.K.groups[u.K.group].listIds.indexOf("em_display")); u.press("mfd_ent"); u.press("mfd_ent"); u.press("mfd_ent");
  assert.deepEqual(checkedIds(u), ["df_backup", "df_standby"]);
  u = switchTo(u, "2023+");
  assert.deepEqual(checkedIds(u), ["df_backup"]); assert.equal(u.K.ids.list, "em_display");
});

test("no checklist file: CHKLIST dim, the page (large knob) says so, only EXIT works", () => {
  const u = onPage("2017-2022", null);
  assert.equal(u.key("CHKLIST").enabled, false);
  u.soft("CHKLIST");
  assert.equal(u.M.page.id, "nav_map", "a dim key does nothing");
  u.turn("mfd_fms_outer", 4);
  assert.equal(u.M.page.id, "checklist");
  assert.equal(u.K.available, false);
  for (const l of ["CHECK", "EMERGCY", "RETURN"]) assert.equal(u.key(l).enabled, false, l);
  assert.equal(u.key("EXIT").enabled, true);
  u.press("mfd_ent"); u.press("mfd_clr");
  assert.equal(u.M.page.id, "checklist");
  u.soft("EXIT");
  assert.notEqual(u.M.page.id, "checklist");
});

// ---------------------------------------------------------------------------------------------------- 3. expect
test("evalExpect on a live sys: switches, knob ends, breakers, out paths, annunciations, all/any", () => {
  const s = make("2017-2022", { start: "cold" });
  s.step(0.1, PARKED);
  const ctx = { P, controls: CT };
  const item = (id) => ST.groups.flatMap((g) => g.lists.flatMap((l) => l.items)).find((x) => x.id === id);
  const ev = (id) => evalExpect(item(id).expect, s, ctx);
  assert.equal(ev("pc_bat_off"), true);
  assert.equal(ev("pc_bat_on"), false);
  s.set("master_bat", "ON"); s.step(0.1, PARKED);
  assert.equal(ev("pc_bat_on"), true);
  assert.equal(ev("bs_cb"), true, "every breaker in (cb.*)");
  assert.equal(evalExpect({ sw: "eng.mixture", at: "max" }, s, ctx), s.sw["eng.mixture"] >= 0.99);
  s.set("mixture", 0); s.step(0.1, PARKED);
  assert.equal(ev("st_mix_cut"), true, "mixture at cutoff");
  assert.equal(evalExpect({ sw: "eng.mixture", at: "max" }, s, ctx), false);
  s.set("mixture", 1); s.step(0.1, PARKED);
  assert.equal(ev("st_mix_cut"), false);
  assert.equal(ev("ru_mixture"), true, "full rich: at max");
  assert.equal(ev("as_flaps"), true, "flaps up (v:flaps.positions[0])");
  assert.equal(evalExpect({ out: "eng.running", is: true }, s, ctx), false);
  assert.equal(evalExpect({ out: "no.such", is: true }, s, ctx), null, "unknown path: cannot tell");
  assert.equal(evalExpect({ any: [{ sw: "elec.bat", is: "OFF" }, { sw: "elec.bat", is: "ON" }] }, s, ctx), true);
  assert.equal(evalExpect({ all: [{ sw: "elec.bat", is: "ON" }, { out: "no.such", is: 1 }] }, s, ctx), null);
  // a running engine: the after-start items read the engine
  const r = make("2017-2022", { start: "running", env: PARKED });
  run(r, 2, PARKED);
  assert.equal(evalExpect(item("st_ignition").expect, r, ctx), true);
  assert.equal(evalExpect(item("as_annun").expect, r, ctx), true, "no OIL PRESSURE / LOW VOLTS");
  // every expect of the structure evaluates to true / false / null on a live sys, never throws
  for (const g of ST.groups) for (const l of g.lists) for (const it of l.items) if (it.expect) assert.ok([true, false, null].includes(evalExpect(it.expect, r, ctx)), it.id);
});

// ---------------------------------------------------------------------------------------------------- 4. our own words
test("own words: no run of six words in a row shared with the G1000 guides on disk (BIRJIS_SRC_TEXTS)", (t) => {
  const srcs = (process.env.BIRJIS_SRC_TEXTS || "").split(",").filter((p) => p && fs.existsSync(p));
  if (!srcs.length) { t.skip("BIRJIS_SRC_TEXTS not set"); return; }
  const N = 6, words = (s) => String(s).toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) || [];
  const grams = new Set();
  for (const p of srcs) { const w = words(fs.readFileSync(p, "utf8")); for (let i = 0; i + N <= w.length; i++) grams.add(w.slice(i, i + N).join(" ")); }
  const hits = [];
  for (const g of ST.groups) for (const l of g.lists) {
    const w = words(l.items.map((it) => `${TEXTS.lines[it.id].chk_line_en} ${TEXTS.lines[it.id].chk_act_en || ""}`).join(" "));
    for (let i = 0; i + N <= w.length; i++) if (grams.has(w.slice(i, i + N).join(" "))) hits.push(l.id);
  }
  assert.deepEqual(hits, []);
});

// ---------------------------------------------------------------------------------------------------- 5. the Arabic panel
test("chk_panel: a note on the code for a visitor, the Arabic lines with the check marks for an open section", () => {
  const tx = stubTexts();
  const u = onPage("2017-2022", tx);
  const mfd = { id: "mfd" }, sk = (lbl) => ({ id: `mfd_softkey_${u.labels().indexOf(lbl) + 1}` });
  assert.equal(panelFor({ id: "master_bat" }, u.s), false);
  assert.equal(panelFor(mfd, u.s), true);
  assert.equal(panelFor(sk("CHKLIST"), u.s), true);
  assert.equal(panelFor({ id: "mfd_ent" }, u.s), false, "ENT belongs to the panel only on the checklist page");
  const free = checklistPanel(mfd, u.s, { paid: false });
  assert.match(free, /تنفتح بكود قسم سيسنا 172/); assert.match(free, /NO CHECKLIST FILE/);
  assert.match(checklistPanel(mfd, u.s, { paid: true, texts: null, loading: true }), /جارٍ تحميل/);
  u.soft("CHKLIST"); toItems(u);
  u.press("mfd_ent");
  assert.equal(panelFor({ id: "mfd_ent" }, u.s), true);
  const h = checklistPanel({ id: "mfd_ent" }, u.s, { paid: true, texts: tx, facts: {}, values: VALUES });
  assert.match(h, /قائمة <bdi class="fl-nw">preflight_cabin<\/bdi>/, "the Latin part of a name is isolated (ui.js bidi)");
  assert.match(h, /data-done/);
  assert.match(h, /aria-current="true"/);
  assert.equal((h.match(/<li/g) || []).length, u.K.items.length);
  assert.match(h, /تجربة/, "the POH notice");
});
