#!/usr/bin/env node
// The English of the library lessons rewritten since the dictionary packer was lost (the owner's prompt 5): merged into the built page's
// dictionary (const ILDATA), so that tools/pages/legacy_split.mjs takes it out of the public page with the paid lesson it belongs to.
//   content/legacy/lessons-en.d/<book>.json: {"lessons": {"<book>:<i>": {"en": [[ar, en], ...], "pat": [["… {0} …", "… {0} …"], ...], "old": [ar, ...]}}}
//     en: whole texts (a paragraph, a note, a choice, a label, a canvas text) · pat: texts with a changing part · old: the lesson's
//     earlier Arabic texts, whose English leaves the dictionary (unless the page still uses that Arabic); written by --old, never by hand
// Usage (build.sh runs it): node tools/legacy/lessons_en.mjs <page.html>
//        node tools/legacy/lessons_en.mjs --check   the finished lessons ("done" in lesson-class.json) have English for every text, and every
//                                                   pair is of a text the page still has (after a build and npm run legacy:extract)
//        node tools/legacy/lessons_en.mjs --old     writes the "old" lists: the texts of a rewritten lesson before the rewriting (commit BASE)
//                                                   that the built page no longer has
import fs from "node:fs"; import { execFileSync } from "node:child_process"; import path from "node:path"; import zlib from "node:zlib"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), rd = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const I18N = fs.readFileSync(path.join(ROOT, "src/js/138-x_fly_gate~i18n.js"), "utf8");
const { ilH, ilC } = new Function(I18N.match(/function ilH\(s\)\{[\s\S]*?\n\}/)[0] + "\n" + I18N.match(/function ilC\(s,html\)\{[\s\S]*?\n\}/)[0] + "\nreturn { ilH, ilC };")();   // the page's own hash
const DIR = "content/legacy/lessons-en.d", FILES = fs.readdirSync(path.join(ROOT, DIR)).filter((f) => f.endsWith(".json")).sort(), BASE = "e9c1ac6";
const T = Object.assign({}, ...FILES.map((f) => rd(DIR + "/" + f).lessons)), RX = /const ILDATA=\{n:(\d+),z:"([A-Za-z0-9+/=]+)"\}/, AR = /[ء-ي]/;
const open = (html) => { const m = RX.exec(html); if (!m) throw new Error("const ILDATA not found in the page"); return { m, D: JSON.parse(zlib.inflateRawSync(Buffer.from(m[2], "base64")).toString("utf8")) }; };
// the page writes « " » inside a script string as \" : compare with the script's own spelling
const inPage = (html, s) => html.includes(s) || html.includes(s.replace(/"/g, '\\"'));
// a whole text of the page: a script string of its own, not the beginning of a longer one (an old paragraph that a rewritten one only extends has gone)
const whole = (html, s) => ['"' + s + '"', '"' + s.replace(/"/g, '\\"') + '"', "'" + s + "'", "`" + s + "`", ">" + s + "<"].some((x) => html.includes(x));
const strs = (o, a = []) => { if (typeof o === "string") a.push(o); else if (Array.isArray(o)) o.forEach((x) => strs(x, a)); else if (o && typeof o === "object") Object.values(o).forEach((x) => strs(x, a)); return a; };
if (process.argv[2] === "--old") {
  const html = fs.readFileSync(path.join(ROOT, "dist/aircraft-atlas.html"), "utf8"), was = Object.fromEntries(JSON.parse(execFileSync("git", ["-C", ROOT, "show", BASE + ":content/legacy/lessons.json"], { maxBuffer: 1 << 26, encoding: "utf8" })).hand.map((h) => [h.b + ":" + h.i, h.f]));
  for (const f of FILES) { const j = rd(DIR + "/" + f); for (const [id, L] of Object.entries(j.lessons)) { const o = strs(was[id]).filter((s) => AR.test(s) && !whole(html, s)); delete L.old; if (o.length) L.old = o; } fs.writeFileSync(path.join(ROOT, DIR, f), JSON.stringify(j, null, 1) + "\n"); }
  console.log("old texts written for " + Object.keys(T).length + " lessons"); process.exit(0);
}
if (process.argv[2] === "--check") {
  const html = fs.readFileSync(path.join(ROOT, "dist/aircraft-atlas.html"), "utf8"), { D } = open(html), C = rd("content/legacy/lesson-class.json").lessons, bad = [];
  for (const h of rd("content/legacy/lessons.json").hand) { const id = h.b + ":" + h.i; if (!C[id]?.done) continue;
    if (!T[id]) bad.push(`${id}: finished, but not in ${DIR}`);
    for (const s of strs(h.f)) if (AR.test(s) && h.f.ref !== s && D.d[ilH(ilC(s))] == null) bad.push(`${id}: no English for «${s.slice(0, 70)}»`); }
  for (const [id, L] of Object.entries(T)) { for (const [ar, en] of L.en || []) { if (!inPage(html, ar)) bad.push(`${id}: the page no longer has «${ar.slice(0, 70)}»`); if (AR.test(en)) bad.push(`${id}: Arabic letters in the English of «${ar.slice(0, 50)}»`); }
    for (const [ar, en] of L.pat || []) if (String(ar.match(/\{\d\}/g)?.sort()) !== String(en.match(/\{\d\}/g)?.sort())) bad.push(`${id}: the places of «${ar}» and its English differ`); }
  if (bad.length) { console.error("lessons_en FAILED:\n  " + bad.slice(0, 40).join("\n  ")); process.exit(1); }
  console.log(`library lessons' English OK: ${Object.keys(T).length} rewritten lessons`); process.exit(0);
}
const file = process.argv[2]; let html = fs.readFileSync(file, "utf8"); const { m, D } = open(html); let add = 0, gone = 0;
for (const L of Object.values(T)) for (const o of L.old || []) for (const s of [o, ...o.split(/(?<=[.!?؟:])\s+/)]) { const k = ilH(ilC(s)); if (k in D.d && !(s === o ? whole : inPage)(html, s)) { delete D.d[k]; gone++; } }
for (const L of Object.values(T)) { for (const [ar, en] of L.en || []) { D.d[ilH(ilC(ar))] = en; add++; } for (const p of L.pat || []) { D.p = (D.p || []).filter((q) => q[0] !== p[0]); D.p.unshift(p); add++; } }
const j = JSON.stringify(D), z = zlib.deflateRawSync(Buffer.from(j, "utf8"), { level: 9 }).toString("base64");
html = html.slice(0, m.index) + `const ILDATA={n:${Buffer.byteLength(j)},z:"${z}"}` + html.slice(m.index + m[0].length);
fs.writeFileSync(file, html); console.log(`library lessons' English: ${add} texts of ${Object.keys(T).length} rewritten lessons, ${gone} older ones out`);
