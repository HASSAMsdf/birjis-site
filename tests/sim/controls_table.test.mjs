// node --test tests/sim/ : step B6 (decision ق70), the owner's table of every cockpit control, docs/cockpit-controls-table.md,
// written by tools/flight/controls_table.mjs from data/cockpit-controls.json and docs/controls-check.json. Fails when the file is
// stale, when a control is missing from it or listed twice, and when a confirmed:false row is not in «أزرار تحتاج تأكيد».
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { buildTable, sourceAr, bdiLatin, OUT_FILE } from "../../tools/flight/controls_table.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const C = JSON.parse(fs.readFileSync(ROOT + "data/cockpit-controls.json", "utf8")).controls;
const CK = JSON.parse(fs.readFileSync(ROOT + "docs/controls-check.json", "utf8")).controls;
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
    total: C.length, operable: op.length, cockpit: op.filter((c) => CK[c.id].cockpit.ok).length, air: op.filter((c) => CK[c.id].air.ok).length,
    confirm: C.filter((c) => c.confirmed === false).length, partly: C.filter((c) => c.confirmed !== false && c.confirm_why).length,
  });
  assert.match(text, new RegExp(`\\| كل العناصر \\| ${C.length} `));
  assert.match(text, /صفحة الطيران نفسها بعد مراحل الطيران/, "the note that the flight column is confirmed again after the flight phases");
  assert.match(text, /للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة/);
  // «أزرار تحتاج تأكيد»: every confirmed:false row, with its Arabic reason
  const ur = rowsOf(unc);
  assert.equal(ur.length, counts.confirm);
  for (const c of C.filter((c) => c.confirmed === false)) assert.ok(ur.some((l) => l.includes(`<bdi>${c.name_en}</bdi>`)), `${c.id} in the confirmation list`);
  for (const l of ur) assert.match(l.split(" | ")[1], /[\u0600-\u06FF]{3}/, "the reason is in Arabic");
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
