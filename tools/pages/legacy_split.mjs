#!/usr/bin/env node
// Takes the PAID text of the airliner library (274 lessons, sections 2 and 3) out of the website's page (dist/site/index.html)
// and puts it in build/paid/legacy.json, which only the content function serves to entitled users. The first lesson of every
// book stays free in the page. The Claude copy (dist/aircraft-atlas.html) is not touched.
//   hand-written lessons: the values of intro / note / quiz / eq / ref become null in the page (found with acorn, matched by title);
//   data books (dlRegisterBook): the deflated lessons array keeps only lesson 0; the full array goes to the paid file.
// The runtime side is src/js/186f-x_legacy_paid.js (fetches /api/legacy/... when an entitled user opens a lesson).
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import http from "node:http"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
import * as acorn from "acorn";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), SITE = path.join(ROOT, "dist/site"), PAGE = path.join(SITE, "index.html");
const { chromium } = createRequire(import.meta.url)("playwright");
let html = fs.readFileSync(PAGE, "utf8");
if (html.includes('name="birjis-legacy"')) { console.log("legacy split: already done"); process.exit(0); }

// 1) read the real values from the running page (they are JSON data; the page builds some of them)
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(SITE, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((o) => srv.listen(0, "127.0.0.1", o));
const b = await chromium.launch(); const pg = await b.newPage(); await pg.route("**/api/**", (r) => r.fulfill({ status: 404, body: "{}" }));
await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction("typeof LESSONS==='object'&&typeof dlrArr==='function'", null, { timeout: 60000 });
const RT = await pg.evaluate(() => { const out = { hand: [], books: {} };
  for (const bk of Object.keys(LESSONS)) { if (LBOOK[bk] && LBOOK[bk].dl) out.books[bk] = { arr: dlrArr(bk), n: LESSONS[bk].length };
    else LESSONS[bk].forEach((L, i) => out.hand.push({ b: bk, i, ar: L.ar, en: L.en, f: { intro: L.intro ?? null, note: L.note ?? null, quiz: L.quiz ?? null, eq: L.eq ?? null, ref: L.ref ?? null } })); }
  return out; });
await b.close(); srv.close();

// 2) find the literals in the page's script and blank the paid values
const sStart = html.lastIndexOf("<script>") + "<script>".length, sEnd = html.indexOf("</script>", sStart), code = html.slice(sStart, sEnd);
const ast = acorn.parse(code, { ecmaVersion: "latest", sourceType: "script", allowHashBang: true });
const str = (n) => (n && n.type === "Literal" && typeof n.value === "string" ? n.value : n && n.type === "TemplateLiteral" && !n.expressions.length ? n.quasis[0].value.cooked : null);
const prop = (o, k) => o.properties.find((p) => p.type === "Property" && !p.computed && ((p.key.type === "Identifier" && p.key.name === k) || (p.key.type === "Literal" && p.key.value === k)));
const byTitle = new Map(RT.hand.map((h) => [h.ar + "|" + h.en, h]));
const edits = [], seen = new Set(), books = {};
(function walk(n) {
  if (!n || typeof n.type !== "string") return;
  if (n.type === "ObjectExpression" && prop(n, "ar") && prop(n, "intro")) {
    const h = byTitle.get(str(prop(n, "ar").value) + "|" + str(prop(n, "en")?.value));
    if (h && h.i > 0 && !seen.has(h.b + ":" + h.i)) { seen.add(h.b + ":" + h.i); for (const k of ["intro", "note", "quiz", "eq", "ref"]) { const p = prop(n, k); if (p) edits.push([p.value.start, p.value.end, "null"]); } }
  }
  if (n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "dlRegisterBook" && n.arguments[0]?.type === "ObjectExpression") {
    const o = n.arguments[0], id = str(prop(o, "id")?.value), rt = RT.books[id];
    if (id && rt) { const free = JSON.stringify(rt.arr.slice(0, 1)), z = zlib.deflateRawSync(Buffer.from(free, "utf8"), { level: 9 }).toString("base64");
      const pz = prop(o, "z"), pn = prop(o, "zn"), pr = prop(o, "raw");
      if (pz) edits.push([pz.value.start, pz.value.end, JSON.stringify(z)]); if (pn) edits.push([pn.value.start, pn.value.end, String(Buffer.byteLength(free))]); if (pr) edits.push([pr.value.start, pr.value.end, JSON.stringify(free)]);
      books[id] = JSON.stringify(rt.arr); }
  }
  for (const k in n) { const v = n[k]; if (k === "parent") continue; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object" && typeof v.type === "string") walk(v); }
})(ast);
const paidHand = RT.hand.filter((h) => h.i > 0), missing = paidHand.filter((h) => !seen.has(h.b + ":" + h.i));
const missingBooks = Object.keys(RT.books).filter((k) => !books[k]);
if (missing.length || missingBooks.length) { console.error(`legacy split FAILED: ${missing.length} hand-written lessons not found as literals (${missing.slice(0, 5).map((h) => h.b + ":" + h.i).join(", ")}), books not found: ${missingBooks.join(", ")}`); process.exit(1); }
edits.sort((a, c) => c[0] - a[0]); let out = code; for (const [s, e, r] of edits) out = out.slice(0, s) + r + out.slice(e);
acorn.parse(out, { ecmaVersion: "latest", sourceType: "script" });   // still valid JavaScript
html = html.slice(0, sStart) + out + html.slice(sEnd);
html = html.replace("<head>", '<head>\n<meta name="birjis-legacy" content="split">');
fs.writeFileSync(PAGE, html);
// 3) the paid file (bundled into the content function by tools/pages/paid.mjs)
const hand = Object.fromEntries(paidHand.map((h) => [h.b + ":" + h.i, h.f]));
fs.mkdirSync(path.join(ROOT, "build/paid"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "build/paid/legacy.json"), JSON.stringify({ sections: [2, 3], hand, books, probes: paidHand.slice(0, 40).map((h) => (Array.isArray(h.f.intro) ? h.f.intro.find((x) => typeof x === "string" && x.length > 60) : null)).filter(Boolean).map((s) => s.replace(/<[^>]+>/g, "").slice(10, 70)) }));
const bookLessons = Object.values(RT.books).reduce((a, x) => a + x.n - 1, 0);
console.log(`legacy split: ${paidHand.length} hand-written + ${bookLessons} data-book lessons moved to the server (${edits.length} edits); ${Object.keys(LESSONS_COUNT(RT)).length} books keep lesson 1 free; page ${Math.round(code.length / 1024)} KB → ${Math.round(out.length / 1024)} KB`);
function LESSONS_COUNT(rt) { const o = {}; rt.hand.forEach((h) => (o[h.b] = 1)); Object.keys(rt.books).forEach((k) => (o[k] = 1)); return o; }
