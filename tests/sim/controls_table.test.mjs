// node --test tests/sim/ : step B6 (decision ق70), the owner's table of every cockpit control, docs/cockpit-controls-table.md,
// written by tools/flight/controls_table.mjs from data/cockpit-controls.json and docs/controls-check.json. Fails when the file is
// stale, when a control is missing from it or listed twice, and when a confirmed:false row is not in «أزرار تحتاج تأكيد».
// The same script writes three blocks of the owner's final report, docs/flight-report.md, between <!-- gen:... --> markers.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { buildTable, fillReport, sourceAr, bdiLatin, OUT_FILE, REPORT_FILE, REACT_AR, reactKinds } from "../../tools/flight/controls_table.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const C = JSON.parse(fs.readFileSync(ROOT + "data/cockpit-controls.json", "utf8")).controls;
const CK = JSON.parse(fs.readFileSync(ROOT + "docs/controls-check.json", "utf8")).controls;
const FL = JSON.parse(fs.readFileSync(ROOT + "docs/controls-air-check.json", "utf8")).controls;
const { text, counts } = buildTable();

test("docs/cockpit-controls-table.md is up to date (node tools/flight/controls_table.mjs)", () => {
  assert.equal(fs.readFileSync(ROOT + OUT_FILE, "utf8"), text);
});

test("one row per control, grouped by area, and the counts at the top come from the data and the check", () => {
  const [main, unc] = text.split("\n## أزرار تحتاج تأكيد\n");
  const rowsOf = (part) => part.split("\n").filter((l) => /^\| /.test(l) && !/^\| (الاسم|البند) \|/.test(l) && !/^\|---/.test(l));
  const body = main.slice(main.indexOf("\n## ", main.indexOf("## الأعداد") + 5));
  const rows = rowsOf(body);
  assert.equal(rows.length, C.length, "one table row per control");
  for (const c of C) assert.equal(rows.filter((l) => l.includes(`<bdi>${c.name_en.replace(/&/g, "&amp;")}</bdi>`)).length >= 1, true, `${c.id} is in the table`);
  const op = C.filter((c) => c.type !== "display");
  assert.deepEqual(counts, {
    total: C.length, operable: op.length, cockpit: op.filter((c) => CK[c.id].cockpit.ok).length, air: op.filter((c) => CK[c.id].air.ok).length, flight: op.filter((c) => FL[c.id].ok).length,
    confirm: C.filter((c) => c.confirmed === false).length, partly: C.filter((c) => c.confirmed !== false && c.confirm_why).length,
  });
  assert.match(text, new RegExp(`\\| كل العناصر \\| ${C.length} `));
  assert.match(text, /عمود «يشتغل بالطيران؟» من صفحة الطيران نفسها/, "the note says the flight column comes from the flight page");
  assert.match(text, /ولم يُجرَّب على هاتف حقيقي/, "and what was not run");
  assert.doesNotMatch(text, /بعد مراحل الطيران/, "no promise is left of a check still to come");
  assert.match(text, new RegExp(`\\| يشتغل على صفحة الطيران والطائرة تطير \\| ${counts.flight} من ${op.length} \\|`));
  assert.match(text, /للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة/);
  // ق208: a documented function with an assumed detail says so under the name, one mark for each such row
  assert.equal(main.split("<br>تفصيل مفترض |").length - 1, C.filter((c) => c.confirmed !== false && c.confirm_why).length);
  // «أزرار تحتاج تأكيد»: every confirmed:false row, with its Arabic reason
  const ur = rowsOf(unc);
  assert.equal(ur.length, counts.confirm);
  for (const c of C.filter((c) => c.confirmed === false)) assert.ok(ur.some((l) => l.includes(`<bdi>${c.name_en}</bdi>`)), `${c.id} in the confirmation list`);
  for (const l of ur) assert.match(l.split(" | ")[1], /[\u0600-\u06FF]{3}/, "the reason is in Arabic");
});

// ---- the final report, docs/flight-report.md: its counts, table and «أزرار تحتاج تأكيد» are written by the same script ----
const REPORT = fs.readFileSync(ROOT + REPORT_FILE, "utf8");
const blockOf = (s, id) => s.split(`<!-- gen:${id} -->`)[1].split(`<!-- /gen:${id} -->`)[0];
const cellsOf = (l) => l.replace(/\\\|/g, "").split("|").slice(1, -1).map((x) => x.trim());
const dataRows = (b) => b.split("\n").filter((l) => /^\| /.test(l) && !/^\| (الاسم|البند) \|/.test(l));

test("docs/flight-report.md: its three generated blocks are up to date (node tools/flight/controls_table.mjs)", () => {
  assert.equal(fillReport(REPORT), REPORT);
  // an edit by hand inside any block, and a lost or doubled marker, are seen
  for (const id of ["controls-counts", "controls-table", "controls-confirm"]) {
    const row = dataRows(blockOf(REPORT, id))[0], bad = REPORT.replace(blockOf(REPORT, id), () => blockOf(REPORT, id).replace(row, () => row + " x"));
    assert.notEqual(bad, REPORT, `${id}: the block was changed`);
    assert.equal(fillReport(bad), REPORT, `${id}: the script puts the row back`);
    assert.throws(() => fillReport(REPORT.replace(`<!-- gen:${id} -->`, "")), undefined, `${id}: a lost marker`);
    assert.throws(() => fillReport(REPORT + `\n<!-- gen:${id} -->\n`), undefined, `${id}: a second marker`);
  }
});

test("docs/flight-report.md: every control is in its table, every confirmed:false control in «أزرار تحتاج تأكيد» with its function and reason", () => {
  const en = (c) => `<bdi>${c.name_en.replace(/&/g, "&amp;")}</bdi>`;
  const rows = dataRows(blockOf(REPORT, "controls-table")), conf = dataRows(blockOf(REPORT, "controls-confirm"));
  assert.equal(rows.length, C.length, "one row per control");
  for (const l of rows) assert.equal(cellsOf(l).length, 5, l.slice(0, 120));
  for (const c of C) assert.ok(rows.some((l) => l.includes(en(c))), `${c.id} is in the report`);
  assert.equal(conf.length, counts.confirm, "one row per confirmed:false control");
  for (const c of C.filter((c) => c.confirmed === false)) assert.ok(conf.some((l) => l.includes(en(c))), `${c.id} in the report's list`);
  for (const l of conf) {
    const cells = cellsOf(l);
    assert.equal(cells.length, 3, l.slice(0, 120));
    for (const x of cells.slice(1)) assert.match(x, /[\u0600-\u06FF]{3}/, `the function and the reason in Arabic: ${l.slice(0, 120)}`);
  }
  assert.doesNotMatch(REPORT, /\{\{|%v/, "no raw token");
  assert.match(REPORT, /للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة/);
});

test("docs/controls-air-check.json: every operable control was operated on the flight page in flight, on every panel it is on by its own row, and works (ق194)", () => {
  const op = C.filter((c) => c.type !== "display");
  assert.deepEqual(Object.keys(FL).sort(), op.map((c) => c.id).sort(), "the operable rows, each once (run node tests/flight_controls_air_test.js --write)");
  for (const c of op) {
    const r = FL[c.id], old = r.variants.some((v) => /^2017-2022 1280x800/.test(v)), neu = r.variants.some((v) => /^2023\+/.test(v));
    assert.ok(c.variant === "2023+" ? neu && !old : old, `${c.id}: operated on ${r.variants}`);
    assert.ok(r.ok && !r.why, `${c.id}: ${r.why}`);
    assert.ok(r.how.length > 10, `${c.id}: how`);
  }
  // one of every cluster of the panel by touch at the phone's size, and on the 2023+ panel
  const cl = (c) => `${c.camera}/${c.group || "-"}`, all = new Set(op.map(cl));
  for (const re of [/touch/, /^2023\+/]) assert.deepEqual([...new Set(op.filter((c) => FL[c.id].variants.some((v) => re.test(v))).map(cl))].sort(), [...all].sort(), String(re));
  // the controls that act on the aircraft were judged by what it did
  for (const id of ["throttle", "mixture", "ignition", "fuel_selector", "fuel_shutoff", "flaps", "trim", "met_trim_a", "met_trim_b", "yoke", "pedals", "parking_brake", "afcs_ap", "afcs_fd", "afcs_hdg_mode", "afcs_alt",
    "afcs_vs", "afcs_flc", "afcs_nav", "afcs_apr", "afcs_bc", "afcs_vnv", "afcs_up", "afcs_dn", "hdg", "alt_sel", "crs", "ap_disc", "cws", "ga", "pitot_heat", "alt_static", "master_bat", "master_alt", "avn_bus1", "avn_bus2",
    "cb_ess_pfd", "cb_avn1_pfd", "cb_avn2_mfd", "cb_avn2_autopilot", "nav_lights", "beacon", "strobe", "land", "taxi"]) assert.ok((FL[id].aircraft || []).length, `${id}: the aircraft's reaction`);
});

test("the flight column says what was seen, not that the aircraft responds to everything (ق217, AIR-3); and how a slider was moved (AIR-4)", () => {
  const seen = new Set(Object.values(FL).flatMap((r) => r.aircraft || []));
  assert.deepEqual([...seen].filter((t) => !REACT_AR[t]), [], "every sentence of the flight test has its words here");
  assert.deepEqual(Object.keys(REACT_AR).filter((t) => !seen.has(t)), [], "and none is left over");
  const OWN = "والطائرة نفسها تستجيب", rowOf = (id) => text.split("\n").find((l) => l.startsWith("| ") && l.split(" | ").length === 5 && l.split(" | ")[0].includes(`<bdi>${C.find((c) => c.id === id).name_en.replace(/&/g, "&amp;")}</bdi>`));
  // nothing the aircraft does: an electric load, a dark screen, a lamp, a reading, a tank, a lever that moves nothing
  const NOT = ["pitot_heat", "alt_static", "afcs_fd", "cb_bus1_flaps", "avn_bus1", "avn_bus2", "stby_batt", "cb_ess_pfd", "cb_avn1_pfd", "cb_avn2_mfd", "cb_bus1_avn1", "cb_bus2_avn2", "master_alt", "master_bat", "fuel_selector", "nav_lights", "beacon", "strobe", "land", "taxi"];
  for (const id of NOT) { const l = rowOf(id); assert.ok(l, id); assert.ok(!l.includes(OWN), `${id}: ${l}`); assert.match(l, /نعم، .*وأثره: /, id); }
  for (const id of ["throttle", "yoke", "flaps", "afcs_ap", "ap_disc", "pedals", "parking_brake"]) assert.ok(rowOf(id).includes(`${OWN}: `), id);
  const react = Object.keys(FL).filter((id) => FL[id].aircraft), own = react.filter((id) => reactKinds(FL[id]).includes("aircraft"));
  assert.deepEqual(react.filter((id) => !own.includes(id)).sort(), NOT.slice().sort());
  assert.equal(text.split("\n").filter((l) => /^\| /.test(l) && l.includes(OWN)).length, own.length, "one row for each");
  assert.ok(text.includes(`و${react.length} فُحص ما يحدث بعدها بثوانٍ: ${own.length} منها تستجيب لها الطائرة نفسها`), "the note counts only those");
  assert.match(text, /المنزلقات .* تُسحب من مقبضها إلى طرفيها/);
});

test("no raw token and no stray pipe; English sits inside <bdi>", () => {
  assert.doesNotMatch(text, /\{\{/, "every {{v:...}} token resolved");
  assert.doesNotMatch(text, /؟<\/bdi>|>؟</, "no unknown value");
  for (const l of text.split("\n").filter((l) => /^\| /.test(l))) {
    const cells = l.replace(/\\\|/g, "").split("|").slice(1, -1);
    assert.ok(cells.length === 2 || cells.length === 5, `cells: ${l.slice(0, 120)}`);
  }
  // outside <bdi> and code, no Latin word is left in the Arabic text (the counts table and the headings included)
  const bare = text.split("\n").filter((l) => !/^>/.test(l)).join("\n").replace(/<bdi>.*?<\/bdi>/g, "").replace(/`[^`]*`/g, "").replace(/<br>|\*\*/g, "");
  assert.doesNotMatch(bare, /[A-Za-z]{2,}/, (bare.match(/.{0,30}[A-Za-z]{2,}.{0,30}/) || [""])[0]);
});

test("sources read as documents and printed pages", () => {
  assert.equal(sourceAr("IM 172S NAV III r3 p.7-46 (PDF 240); p.7-10 (PDF 204); CRG 190-00384-13B p.113 (PDF 131)"),
    "دليل معلومات <bdi>172S NAV III</bdi>: ص <bdi>7-46</bdi>، <bdi>7-10</bdi>؛ دليل الطيار المختصر (<bdi>CRG 190-00384-13B</bdi>): ص <bdi>113</bdi>");
  assert.equal(sourceAr("IM 172S NAV III r3 p.7-15 to 7-19 (PDF 209-213)"), "دليل معلومات <bdi>172S NAV III</bdi>: ص <bdi>7-15</bdi> إلى <bdi>7-19</bdi>");
  assert.equal(sourceAr("CRG 190-00384-13B p.19 (PDF 37); IM 172S NAV III r3 Supplement 3 p.S3-11 (PDF 323) (REV mode, other autopilot)"),
    "دليل الطيار المختصر (<bdi>CRG 190-00384-13B</bdi>): ص <bdi>19</bdi>؛ دليل المعلومات، الملحق 3: ص <bdi>S3-11</bdi> (وضع <bdi>REV</bdi>، لطيار آلي آخر)");
  assert.equal(sourceAr("Not in sources"), "ليس في مصادرنا");
  assert.doesNotMatch(text, /PDF \d/, "the PDF page numbers are left out");
  assert.equal(bdiLatin("مفتاح AP DISC على مقود الطيار (CWS)."), "مفتاح <bdi>AP DISC</bdi> على مقود الطيار (<bdi>CWS</bdi>).");
});
