// node --test tests/sim/ : data/cockpit-controls.json as tools/flight/mk_controls.mjs writes it (docs/flight-contract.md,
// Phase 3b; docs/flight-decisions.md ق31): every row explains its real job (fn_ar, fn_en, src), none is "simplified", every
// {{v:id}} token names a row of data/c172s-training-values.json, and the file is the generator's output (--check).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const FILE = ROOT + "data/cockpit-controls.json";
const C = JSON.parse(fs.readFileSync(FILE, "utf8"));
const ROWS = C.controls;
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const GEN = ROOT + "tools/flight/mk_controls.mjs";
const TEXTS = ["fn_ar", "fn_en", "confirm_why", "confirm_why_ar", "note_ar"];

test("173 rows, unique ids, every operable row has a state key", () => {
  assert.equal(ROWS.length, 173);
  assert.equal(new Set(ROWS.map((c) => c.id)).size, ROWS.length, "unique ids");
  for (const c of ROWS) if (c.type !== "display") assert.ok(c.state_key, `${c.id}: no state key`);
});

test("the breaker row stays on the lower panel, left of the pedestal (else it would be drawn on the pedestal face)", () => {
  const pu0 = P.v("ck.pedestal_u")[0];
  for (const c of ROWS) if (c.art === "breaker") assert.ok(c.at[0] + c.at[2] / 2 < pu0, `${c.id} at x ${c.at[0]}`);
});

test("every row's hotspot is a hotspot of content/c172/cockpit.json (its card's «اقرأ عنه»)", () => {
  const HS = new Set(JSON.parse(fs.readFileSync(ROOT + "content/c172/cockpit.json", "utf8")).hotspots.map((h) => h.id));
  for (const c of ROWS) if (c.hotspot != null) assert.ok(HS.has(c.hotspot), `${c.id}: ${c.hotspot}`);
  assert.equal(ROWS.find((c) => c.id === "mfd_softkey_1").hotspot, "mfd", "the MFD softkeys point at the MFD (no hotspot of their own)");
});

test("every row has fn_ar, fn_en and src; confirmed is a boolean and confirmed:false says why", () => {
  for (const c of ROWS) {
    for (const k of ["fn_ar", "fn_en", "src"]) assert.ok(typeof c[k] === "string" && c[k].trim().length > 8, `${c.id}: ${k}`);
    assert.match(c.fn_ar, /[\u0600-\u06FF]/, `${c.id}: fn_ar is Arabic`);
    assert.doesNotMatch(c.fn_en, /[\u0600-\u06FF]/, `${c.id}: fn_en has no Arabic letter`);
    assert.equal(typeof c.confirmed, "boolean", `${c.id}: confirmed`);
    if (c.confirmed === false) assert.ok(typeof c.confirm_why === "string" && c.confirm_why.length > 8, `${c.id}: confirm_why`);
    // the reason in plain Arabic for the owner's table (decision ق70): only on the rows that need confirmation
    if (c.confirmed === false) assert.match(c.confirm_why_ar || "", /^[^]{20,}$/u, `${c.id}: confirm_why_ar`);
    if (c.confirmed === false) assert.match(c.confirm_why_ar, /[\u0600-\u06FF]/, `${c.id}: confirm_why_ar is Arabic`);
    else assert.equal(c.confirm_why_ar, undefined, `${c.id}: confirm_why_ar on a confirmed row`);
  }
});

test("no row is \"simplified\": no simplified key and no text says so", () => {
  for (const c of ROWS) {
    assert.equal("simplified" in c, false, `${c.id}: simplified key`);
    for (const k of [...TEXTS, "name_ar", "name_en"]) if (c[k]) assert.doesNotMatch(c[k], /simplified|مبسّط|مبسط/i, `${c.id}.${k}`);
  }
  assert.doesNotMatch(JSON.stringify(C), /"simplified"/);
});

// step L1c: «الـ» joined to a Latin word shows as «ال» (the tatweel of IBM Plex Sans Arabic is a tenth of an em: «الMFD»,
// «PFDال» on the cards and in the controls table); the rows say «شاشة PFD», «شاشة MFD», as the picture boards' curators did
test("no Arabic text of a row joins «الـ» to a Latin word", () => {
  for (const c of ROWS) for (const k of ["name_ar", "fn_ar", "confirm_why_ar", "note_ar"]) {
    if (typeof c[k] === "string") assert.doesNotMatch(c[k], /\u0627\u0644\u0640+\s*[A-Za-z]/, `${c.id}.${k}: ${c[k].slice(0, 60)}`);
  }
  for (const [g, t] of Object.entries(C.groups || {})) assert.doesNotMatch(String(t), /\u0627\u0644\u0640+\s*[A-Za-z]/, `group ${g}`);
});

test("every {{v:id}} / {{v:id[i]}} token resolves to a value of the training values file", () => {
  let n = 0;
  for (const c of ROWS) {
    for (const k of TEXTS) {
      for (const m of String(c[k] || "").matchAll(/\{\{v:([^}\[]+)(?:\[(\d+)\])?\}\}/g)) {
        n++;
        assert.ok(P.has(m[1]), `${c.id}.${k}: unknown value ${m[1]}`);
        const val = P.v(m[1]);
        if (m[2] !== undefined) assert.ok(Array.isArray(val) && val[+m[2]] !== undefined, `${c.id}.${k}: ${m[1]}[${m[2]}]`);
        else assert.ok(typeof val === "number" || typeof val === "string", `${c.id}.${k}: ${m[1]} is not a single value`);
      }
      assert.doesNotMatch(String(c[k] || ""), /\{\{(?!v:)/, `${c.id}.${k}: only {{v:...}} tokens`);
    }
  }
  assert.ok(n >= 10, `${n} tokens`);
});

test("the 30 named breakers: bus, label, loads and their own state key; the rows of the strip cover them", () => {
  const cbs = ROWS.filter((c) => c.group === "breakers");
  assert.equal(cbs.length, 30);
  assert.equal(new Set(cbs.map((c) => c.state_key)).size, 30);
  for (const c of cbs) {
    assert.match(c.state_key, /^cb\./, c.id);
    assert.deepEqual(c.positions, ["IN", "OUT"], c.id);
    assert.equal(c.default, "IN", c.id);
    assert.ok(c.label && Array.isArray(c.loads) && c.loads.length, c.id);
    const row = C.cb_rows.find((r) => r.bus === c.bus);
    assert.ok(row && c.at[0] >= row.from_x && c.at[0] <= row.to_x, `${c.id} inside its bus row`);
  }
  assert.ok(ROWS.find((c) => c.id === "cb_alt_field").state_key === "cb.alt_field", "ALT FIELD keeps its key (saved states)");
});

test("ق208: a text on a card never says «مقترح»; what no manual describes says so in plain words, and its row says why", () => {
  for (const c of ROWS) {
    assert.doesNotMatch(c.fn_ar + (c.note_ar || ""), /مقترح|الموثّق/, `${c.id}: a word of our own notes on the card`);
    assert.doesNotMatch(c.fn_en, /\b[Pp]roposed\b/, c.id);
    assert.equal(/في هذه المحاكاة \(الدليل لا (يصفه|يذكره)\)/.test(c.fn_ar), /In this simulation \((the manual does not describe it|not in the manual)\)/.test(c.fn_en), `${c.id}: Arabic and English say the same`);
    if (c.fn_ar.startsWith("في هذه المحاكاة (")) assert.equal(c.confirmed, false, `${c.id}: no manual describes it, so it needs confirming`);
    if (c.fn_ar.includes("في هذه المحاكاة (")) assert.ok(c.confirm_why, `${c.id}: confirm_why`);
  }
  assert.equal(ROWS.filter((c) => c.fn_ar.includes("في هذه المحاكاة (")).length, 15);
});

test("ق208: a control and its twin on the other bezel say the same about their source", () => {
  const by = new Map(ROWS.map((c) => [c.id, c])), bad = [];
  for (const c of ROWS) if (c.twin && (c.confirmed !== by.get(c.twin).confirmed || !!c.confirm_why !== !!by.get(c.twin).confirm_why)) bad.push(`${c.id} / ${c.twin}`);
  assert.deepEqual(bad, []);
});

test("springs, legacy values and the dimmer's automatic end name real positions", () => {
  for (const c of ROWS) {
    if (c.momentary_to) for (const [from, to] of Object.entries(c.momentary_to)) assert.ok(c.positions.includes(from) && c.positions.includes(to), `${c.id}: ${from} -> ${to}`);
    if (c.legacy) for (const to of Object.values(c.legacy)) assert.ok(c.positions.includes(to), `${c.id}: legacy -> ${to}`);
  }
  const elt = ROWS.find((c) => c.id === "elt");
  assert.deepEqual(elt.positions, ["ON", "AUTO", "RESET"]);
  assert.equal(elt.default, "AUTO");
  assert.equal(elt.legacy.ARM, "AUTO", "a saved ARM loads as AUTO");
  const dim = ROWS.find((c) => c.id === "dim_displays");
  assert.equal(dim.auto_at, dim.positions.min, "fully counter-clockwise = automatic");
});

test("the generator: --check passes on the committed file and fails on a changed one", () => {
  const ok = spawnSync(process.execPath, [GEN, "--check"], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr + ok.stdout);
  assert.match(ok.stdout, /up to date \(173 controls\)/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mkctl-"));
  try {
    const copy = path.join(dir, "c.json");
    fs.writeFileSync(copy, fs.readFileSync(FILE, "utf8").replace('"id":"master_bat"', '"id":"master_bat_x"'));
    const bad = spawnSync(process.execPath, [GEN, "--check", "--out=" + copy], { encoding: "utf8" });
    assert.equal(bad.status, 1, "a changed file fails");
    assert.match(bad.stderr, /is not what tools\/flight\/mk_controls\.mjs writes/);
    const fresh = spawnSync(process.execPath, [GEN, "--out=" + copy], { encoding: "utf8" });
    assert.equal(fresh.status, 0, fresh.stderr);
    assert.equal(fs.readFileSync(copy, "utf8"), fs.readFileSync(FILE, "utf8"), "the generator writes exactly the committed file");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a softkey's confirm_why names each unconfirmed label with its own reason from data/avionics.json (the checklist keys included)", () => {
  const AV = JSON.parse(fs.readFileSync(ROOT + "data/avionics.json", "utf8"));
  let seen = 0;
  for (const [side, pre] of [["pfd", "softkey_"], ["mfd", "mfd_softkey_"]]) for (let i = 0; i < 12; i++) {
    const c = ROWS.find((x) => x.id === pre + (i + 1));
    for (const [lvl, row] of Object.entries(AV.softkeys[side])) {
      const k = row[i];
      if (!k || !k.label || k.confirmed !== false) continue;
      seen++;
      assert.ok(c.confirm_why && c.confirm_why.includes(`${k.label} (${lvl})`), `${c.id}: ${k.label} (${lvl}) is not named`);
      assert.ok(k.why && c.confirm_why.includes(k.why), `${c.id}: the reason of ${k.label} (${lvl}) is missing`);
    }
  }
  assert.ok(seen > 40, "unconfirmed labels exist");
  const chk = ROWS.find((x) => x.id === "mfd_softkey_6");
  assert.match(chk.confirm_why, /CHECK \(CHKLIST\): the p149 drawing has 11 boxes/);
  assert.doesNotMatch(chk.confirm_why, /Not drawn in the CRG, so/, "the checklist row is drawn (CRG p149): no blanket wording");
});
