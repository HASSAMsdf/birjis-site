#!/usr/bin/env node
// LOCAL tool (needs Playwright): reads the airliner library's lessons from the running app page and writes content/legacy/lessons.json
// ({b, i, ar, en, f:{intro,note,quiz,eq,ref}} for every hand-written lesson), and the detail of the airliner sub-parts (PARTS with a
// parent: sum, comps, fast, insp, as the page holds them once it has started) to content/legacy/parts.json. Run it again only if those
// lessons or sub-parts change in src/js (legacy_split.mjs fails and says so when the page's sub-part text no longer matches the file):
//   ./build.sh && python3 tools/mksite.py && node tools/pages/legacy_extract.mjs
// The build (tools/pages/legacy_split.mjs) then needs no browser: Netlify's build image has none.
// The Cessna 172 books (c7e/c7p, section 1) are skipped: they are not the airliner library (tools/pages/legacy_c7.mjs).
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
import { c7KeysIn } from "./legacy_c7.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), SITE = path.join(ROOT, "dist/site");
const { chromium } = createRequire(import.meta.url)("playwright");
if (fs.readFileSync(path.join(SITE, "index.html"), "utf8").includes('<head>\n<meta name="birjis-legacy" content="split">')) { console.error("dist/site/index.html is already split: rebuild it first"); process.exit(1); }
// 1) read the real values from the running page (they are JSON data; the page builds some of them)
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(SITE, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((o) => srv.listen(0, "127.0.0.1", o));
const b = await chromium.launch(); const pg = await b.newPage(); await pg.route("**/api/**", (r) => r.fulfill({ status: 404, body: "{}" }));
const THREE_JS = path.join(ROOT, "node_modules/three/build/three.min.js");   // the page's three.js (r128) from the package, not the network
if (fs.existsSync(THREE_JS)) await pg.route("**/three.min.js", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: fs.readFileSync(THREE_JS) }));
await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction("typeof LESSONS==='object'&&typeof dlrArr==='function'", null, { timeout: 60000 });
const RT = await pg.evaluate(() => { const lib = Object.keys(LESSONS).filter((k) => !(/^c7/.test(k) || (LBOOK[k] && LBOOK[k].ac === "c172")));   // = isC7Book (legacy_c7.mjs)
  const out = { hand: [], books: {}, titles: Object.fromEntries(lib.map((k) => [k, { ar: (LBOOK[k] || {}).ar || k, en: (LBOOK[k] || {}).en || "" }])) };
  for (const bk of lib) { if (LBOOK[bk] && LBOOK[bk].dl) out.books[bk] = { arr: dlrArr(bk), n: LESSONS[bk].length };
    else LESSONS[bk].forEach((L, i) => out.hand.push({ b: bk, i, ar: L.ar, en: L.en, f: { intro: L.intro ?? null, note: L.note ?? null, quiz: L.quiz ?? null, eq: L.eq ?? null, ref: L.ref ?? null } })); }
  return out; });
// the airliner sub-parts (a parent, not the Cessna's): their paid detail, the same for every airliner (an aircraft-specific card text,
// AC_OVR, only exists for main parts); `only` and `parent` say where each one shows
const PT = await pg.evaluate(() => { const o = {}; for (const id of Object.keys(PARTS).sort()) { const p = PARTS[id]; if (!p.parent || p.only === "c172") continue;
  o[id] = { parent: p.parent, only: p.only || null, sum: p.sum, comps: p.comps, fast: p.fast, insp: p.insp }; } return o; });
await b.close(); srv.close();

const c7 = c7KeysIn({ titles: RT.titles, hand: RT.hand, books: RT.books });
if (c7.length) { console.error(`legacy extract FAILED: Cessna 172 books in the airliner library (${c7.join(", ")}); nothing written`); process.exit(1); }
fs.mkdirSync(path.join(ROOT, "content/legacy"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "content/legacy/lessons.json"), JSON.stringify({ note: "Text of the airliner library (sections 2 and 3), extracted from the app by tools/pages/legacy_extract.mjs. Served only by the content function; never published.", sections: [2, 3], titles: RT.titles, hand: RT.hand, books: Object.keys(RT.books) }) + "\n");
const badPart = Object.keys(PT).filter((id) => typeof PT[id].sum !== "string" || !PT[id].sum || !["comps", "fast", "insp"].every((k) => Array.isArray(PT[id][k])) || /^c7_/.test(id));
if (badPart.length || Object.keys(PT).length < 150) { console.error(`legacy extract FAILED: ${Object.keys(PT).length} sub-parts, unexpected ones: ${badPart.slice(0, 5).join(" ")}; content/legacy/parts.json not written`); process.exit(1); }
fs.writeFileSync(path.join(ROOT, "content/legacy/parts.json"), JSON.stringify({ note: "Detail of the airliner sub-parts (sections 2 and 3: 737 = 2, A380/747 = 3), extracted from the app by tools/pages/legacy_extract.mjs. Served only by the content function; never published.", parts: PT }) + "\n");
console.log(`legacy extract: ${RT.hand.length} hand-written lessons, ${Object.keys(RT.books).length} data books, ${Object.keys(PT).length} sub-parts`);
