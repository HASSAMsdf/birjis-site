#!/usr/bin/env node
// npm run check:3d — opens /c172/ in Chromium (software GL), starts the viewer and prints for the Cessna model: three.js revision,
// draw calls and triangles (normal, X-ray, exploded, engine lab), named part nodes vs content/catalog/parts.json, and the size of the
// 3D JavaScript. Writes content/c172/model-nodes.json (used by validate:content to check every part's mesh_nodes).
// Targets (BRIEF hard_constraints D): <= 300k triangles and <= 200 draw calls on phones.
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");   // Playwright comes from the test environment (as in tests/*.js)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), SITE = path.join(ROOT, "dist/site");
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(SITE, p); if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((o) => srv.listen(0, "127.0.0.1", o));
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }); let bad = 0;
for (const [w, h, name] of [[390, 844, "phone"], [1440, 900, "desktop"]]) {
  const pg = await b.newPage({ viewport: { width: w, height: h }, ...(name === "phone" ? { hasTouch: true, isMobile: true } : {}) }); const errs = [];
  pg.on("pageerror", (e) => errs.push(String(e))); await pg.route("**/api/**", (r) => r.fulfill({ status: 404, body: "{}" }));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/c172/#viewer`); await pg.waitForFunction("window.__v3d", null, { timeout: 60000 }); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => { const o = { level: __v3d.level, three: __v3d.three, normal: __v3d.stats() }; __v3d.setMode("xray", true); o.xray = __v3d.stats(); o.geo = Object.fromEntries(Object.entries(__v3d.parts).map(([id, g]) => [id, __v3d.box(g)]));
    __v3d.setMode("xray", false); __v3d.explode(true); o.nodes = __v3d.nodes(); return o; });
  await pg.waitForTimeout(900); r.exploded = await pg.evaluate(() => __v3d.stats()); await pg.evaluate(() => __v3d.lab(true)); await pg.waitForTimeout(900); r.lab = await pg.evaluate(() => __v3d.stats());
  const max = Math.max(...["normal", "xray", "exploded", "lab"].map((k) => r[k].calls)), tri = Math.max(...["normal", "xray", "exploded", "lab"].map((k) => r[k].triangles));
  console.log(`${name}: three r${r.three}, quality ${r.level}; draw calls normal ${r.normal.calls} / xray ${r.xray.calls} / exploded ${r.exploded.calls} / lab ${r.lab.calls}; triangles max ${tri}; geometries ${r.xray.geometries}`);
  if (max > 200 || tri > 300000) { bad++; console.log(`FAIL ${name}: over budget (calls ${max}, triangles ${tri})`); }
  if (errs.length) { bad++; console.log("FAIL page errors", errs.slice(0, 3)); }
  if (name === "phone") {
    const cat = JSON.parse(fs.readFileSync(path.join(ROOT, "content/catalog/parts.json"))).parts.map((p) => p.id), have = new Set(r.nodes);
    const missing = cat.filter((id) => !have.has(id)); console.log(`named part nodes: ${r.nodes.length}; catalog parts missing from the model: ${missing.length ? missing.join(", ") : "none"}`); if (missing.length) bad++;
    fs.writeFileSync(path.join(ROOT, "content/c172/model-nodes.json"), JSON.stringify({ generated_by: "npm run check:3d", model: "procedural (site/v2/viewer/model.js)", nodes: r.nodes.sort(), geometry: r.geo }, null, 1) + "\n");
  }
  await pg.close();
}
const js = fs.readdirSync(SITE + "/v2").flatMap((h) => { const d = path.join(SITE, "v2", h); const walk = (x) => fs.readdirSync(x, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(x, e.name)) : [path.join(x, e.name)])); return walk(d); }).filter((f) => f.endsWith(".js"));
const kb = (f) => Math.round(fs.statSync(f).size / 1024); console.log("3D JavaScript (minified, before gzip): " + js.filter((f) => /viewer|chunk/.test(f)).map((f) => `${path.basename(f)} ${kb(f)} KB`).join(", "));
await b.close(); srv.close(); console.log(bad ? `check:3d FAILED (${bad})` : "check:3d OK"); process.exit(bad ? 1 : 0);
