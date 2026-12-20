// node --test tests/sim/ : the controls' texts against the source documents, which are NOT in the repository (copyright: read for
// facts only). Review of B1+B2 found a 7-word run copied from the IM (dim_flood) and a CRG citation on the wrong page (cws).
// Give the plain-text sources to run it; without them the tests are skipped:
//   BIRJIS_SRC_TEXTS=/path/crg.txt,/path/nav3.txt   the documents' text (7-word runs must not be shared with them)
//   BIRJIS_CRG_PAGES=/path/pages                     the CRG one page per file, pNNN.txt by PDF page
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const ROWS = J("data/cockpit-controls.json").controls;
const AV = J("data/avionics.json");
const TEXTS = (process.env.BIRJIS_SRC_TEXTS || "").split(",").map((s) => s.trim()).filter((p) => p && fs.existsSync(p));
const PAGES = process.env.BIRJIS_CRG_PAGES && fs.existsSync(process.env.BIRJIS_CRG_PAGES) ? process.env.BIRJIS_CRG_PAGES : null;
const N = 7;
const words = (t) => String(t).toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) || [];

test("no 7-word run of a control text or an avionics note is shared with the source documents", { skip: TEXTS.length ? false : "BIRJIS_SRC_TEXTS not given" }, () => {
  const grams = new Set();
  for (const p of TEXTS) { const w = words(fs.readFileSync(p, "utf8")); for (let i = 0; i + N <= w.length; i++) grams.add(w.slice(i, i + N).join(" ")); }
  const texts = [];
  for (const c of ROWS) for (const f of ["fn_en", "confirm_why", "name_en", "note_en"]) if (c[f]) texts.push([`${c.id}.${f}`, c[f]]);
  const walk = (o, path) => {
    if (path.startsWith(".sources")) return;   // the documents' own titles (citations)
    if (Array.isArray(o)) o.forEach((v, i) => walk(v, `${path}[${i}]`));
    else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`);
    else if (typeof o === "string" && o.split(/\s+/).length >= N) texts.push([`avionics${path}`, o]);
  };
  walk(AV, "");
  const hits = [];
  for (const [where, t] of texts) { const w = words(t); for (let i = 0; i + N <= w.length; i++) { const g = w.slice(i, i + N).join(" "); if (grams.has(g)) hits.push(`${where}: "${g}"`); } }
  assert.deepEqual(hits, [], hits.slice(0, 10).join("\n"));
});

test("a control's CRG citation is on a page that names it (its upper-case label)", { skip: PAGES ? false : "BIRJIS_CRG_PAGES not given" }, () => {
  const page = (n) => { const p = `${PAGES}/p${String(n).padStart(3, "0")}.txt`; return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : ""; };
  const bad = [];
  let checked = 0;
  for (const c of ROWS) {
    // the CRG parts of its src ("IM ... ; CRG ... p.19 (PDF 37); p.20 (PDF 38)": a part without a name continues the last document)
    let doc = null; const crg = [];
    for (const seg of String(c.src || "").split(";")) { const t = seg.trim(); if (/^CRG\b/.test(t)) doc = "CRG"; else if (/^(IM|Supplement|Not in)\b/.test(t)) doc = "IM"; if (doc === "CRG") crg.push(t); }
    const pdfs = [...crg.join(";").matchAll(/PDF (\d+)(?:-(\d+))?/g)].flatMap((m) => { const a = +m[1], b = m[2] ? +m[2] : a; return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
    const toks = (c.name_en.match(/\b[A-Z][A-Z0-9/]{2,}\b/g) || []).filter((t) => !["MFD", "PFD", "KEY", "THE"].includes(t));
    if (!pdfs.length || !toks.length) continue;
    checked++;
    const txt = pdfs.map(page).join("\n");
    if (!toks.some((t) => txt.includes(t))) bad.push(`${c.id}: ${toks.join("|")} not on PDF ${pdfs.join(",")}`);
  }
  assert.ok(checked > 40, `checked ${checked}`);
  assert.deepEqual(bad, []);
});

// review of B6-A: the softkey lit rule (decision ق61) cited the grey-with-black-letters label on printed p106 (the AUX VIDEO page);
// the HIDE MAP sentence is on printed p107. The rule's first CRG page must hold that sentence (printed page + 18 = PDF page).
test("the softkey lit rule's CRG page (the grey label with black characters) is the page that says so", { skip: PAGES ? false : "BIRJIS_CRG_PAGES not given" }, () => {
  const lit = AV.softkey_levels.rules.lit;
  const m = /CRG p(\d+)/.exec(lit.src);
  assert.ok(m, `no CRG page in ${lit.src}`);
  const pdf = Number(m[1]) + 18, f = `${PAGES}/p${String(pdf).padStart(3, "0")}.txt`;
  const txt = fs.existsSync(f) ? fs.readFileSync(f, "utf8").replace(/\s+/g, " ") : "";
  assert.ok(/grey with black characters/i.test(txt), `CRG printed p${m[1]} (PDF ${pdf}) does not describe the grey label`);
  assert.ok(new RegExp(`\\bp${m[1]}\\b`).test(lit.why), `the why names the same page (${lit.why.slice(0, 90)})`);
});
