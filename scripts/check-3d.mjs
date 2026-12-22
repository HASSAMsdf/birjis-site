#!/usr/bin/env node
// npm run check:3d — opens /c172/ in Chromium (software GL), starts the viewer and prints for the Cessna model: three.js revision,
// draw calls and triangles (normal, X-ray, exploded, engine lab), named part nodes vs content/catalog/parts.json, and the size of the
// 3D JavaScript. Writes content/c172/model-nodes.json (used by validate:content to check every part's mesh_nodes).
// Then the app itself (/, the legacy app with the Cessna as its fourth aircraft): setAc("c172") in the app's own viewer, and its draw calls
// and triangles (GL.info: one frame) in the normal, X-ray and exploded views.
// Targets (BRIEF hard_constraints D): <= 300k triangles and <= 200 draw calls on phones.
// The /c172/ viewer has a tighter one for its general view on a phone (the Cessna 3D task, item g): <= 100 draw calls and <= 150k triangles.
// The app draws the Cessna inside the airport scene it shares with the airliners (about 38 draw calls that are not the Cessna's, a few more or
// fewer as the camera turns) and cuts the both-sided meshes in two for its composed explode, so its limits are per view: normal and exploded
// <= 130, X-ray <= 215 (measured 116 / 199-201 / 111; docs/cessna-3d-decisions.md, item g).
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
  console.log(`${name}: three r${r.three}, quality ${r.level}; draw calls normal ${r.normal.calls} / xray ${r.xray.calls} / exploded ${r.exploded.calls} / lab ${r.lab.calls}; triangles normal ${r.normal.triangles}, max ${tri}; geometries ${r.xray.geometries}`);
  if (max > 200 || tri > 300000) { bad++; console.log(`FAIL ${name}: over budget (calls ${max}, triangles ${tri})`); }
  if (name === "phone" && (r.normal.calls > 100 || r.normal.triangles > 150000)) { bad++; console.log(`FAIL phone: the general view is over its budget of 100 draw calls and 150k triangles (calls ${r.normal.calls}, triangles ${r.normal.triangles})`); }
  if (errs.length) { bad++; console.log("FAIL page errors", errs.slice(0, 3)); }
  if (name === "phone") {
    const cat = JSON.parse(fs.readFileSync(path.join(ROOT, "content/catalog/parts.json"))).parts.map((p) => p.id), have = new Set(r.nodes);
    const missing = cat.filter((id) => !have.has(id)); console.log(`named part nodes: ${r.nodes.length}; catalog parts missing from the model: ${missing.length ? missing.join(", ") : "none"}`); if (missing.length) bad++;
    const nodes = path.join(ROOT, "content/c172/model-nodes.json"), tmp = path.join(ROOT, "build/model-nodes.json.tmp");   // one move, so a check that runs beside this one (CHECK_JOBS) never reads half a file
    fs.mkdirSync(path.dirname(tmp), { recursive: true }); fs.writeFileSync(tmp, JSON.stringify({ generated_by: "npm run check:3d", model: "procedural (site/v2/viewer/model.js)", nodes: r.nodes.sort(), geometry: r.geo }, null, 1) + "\n"); fs.renameSync(tmp, nodes);
  }
  await pg.close();
}
// the app: the Cessna 172 picked in the selector's viewer (src/js/186j c7BuildAircraft), with a signed-in student (no sign-in screen)
const ME = JSON.stringify({ user: { email: "student", name: "", paidUntil: 0, active: false, admin: false, google: false, password: true }, config: {} });
for (const [w, h, name] of [[390, 844, "phone"], [1440, 900, "desktop"]]) {
  const pg = await b.newPage({ viewport: { width: w, height: h }, ...(name === "phone" ? { hasTouch: true, isMobile: true } : {}) }); const errs = [];
  pg.on("pageerror", (e) => errs.push(String(e)));
  await pg.route("**/api/**", (r) => r.fulfill(r.request().url().includes("/api/auth/me") ? { status: 200, contentType: "application/json", body: ME } : { status: 404, contentType: "application/json", body: "{}" }));
  try {
    await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction('typeof setTab==="function"&&typeof setAc==="function"&&typeof GL!=="undefined"', null, { timeout: 60000 }); await pg.waitForTimeout(1200);
    if (!(await pg.evaluate("GLOK"))) throw new Error("the app's 3D view did not start");
    await pg.evaluate(() => { setTab("parts"); setAc("c172"); }); await pg.waitForFunction('GL.dbg()&&GL.dbg().key==="c172"', null, { timeout: 60000 }); await pg.waitForTimeout(1500);
    // one frame drawn after a kick: GL.info() is three's renderer.info.render of the last render
    const frame = () => pg.evaluate(() => new Promise((ok) => { GL.kick(); requestAnimationFrame(() => requestAnimationFrame(() => { const i = GL.info() || {}; ok({ calls: i.calls, tris: i.tris, key: GL.dbg() && GL.dbg().key }); })); }));
    const press = (id) => pg.evaluate((id) => document.getElementById(id).click(), id);
    const r = { normal: await frame() };
    await press("bXray"); await pg.waitForTimeout(900); r.xray = await frame(); const xr = await pg.evaluate("S.xray"); await press("bXray"); await pg.waitForTimeout(500);
    await press("bExplode"); await pg.waitForTimeout(1800); r.exploded = await frame(); const ex = await pg.evaluate("S.exT>0.5"); await press("bExplode"); await pg.waitForTimeout(300);
    const ks = ["normal", "xray", "exploded"], max = Math.max(...ks.map((k) => r[k].calls)), tri = Math.max(...ks.map((k) => r[k].tris));
    const q = await pg.evaluate(() => (GL.quality ? GL.quality() : null));   // (R031) the app viewer's quality: «تلقائي» starts at high on a desktop, medium on a phone
    console.log(`app ${name}: Cessna 172 in the app's viewer; draw calls normal ${r.normal.calls} / xray ${r.xray.calls} / exploded ${r.exploded.calls}; triangles normal ${r.normal.tris} / xray ${r.xray.tris} / exploded ${r.exploded.tris}; quality ${q ? `${q.mode} (starts ${q.auto}, now ${q.level}, pixel ratio ${q.pr} of at most ${q.prMax}, shadow map ${q.map})` : "?"}`);
    if (!q || q.mode !== "auto" || q.auto !== (name === "phone" ? "medium" : "high") || q.prMax > (name === "phone" ? 1.5 : 2)) { bad++; console.log(`FAIL app ${name}: quality ${JSON.stringify(q)}`); }
    if (!ks.every((k) => r[k].key === "c172" && r[k].calls > 0 && r[k].tris > 0) || !xr || !ex) { bad++; console.log(`FAIL app ${name}: the Cessna's three views were not all measured (x-ray ${xr}, exploded ${ex}) ${JSON.stringify(r)}`); }
    const LIM = { normal: 130, xray: 215, exploded: 130 }, over = ks.filter((k) => r[k].calls > LIM[k]);
    if (over.length || tri > 300000) { bad++; console.log(`FAIL app ${name}: over budget (${over.map((k) => `${k} ${r[k].calls} of ${LIM[k]} draw calls`).join(", ") || "calls fine"}; triangles ${tri})`); }
  } catch (e) { bad++; console.log(`FAIL app ${name}: ${String(e).slice(0, 300)}`); }
  if (errs.length) { bad++; console.log("FAIL app page errors", errs.slice(0, 3)); }
  await pg.close();
}
const js = fs.readdirSync(SITE + "/v2").flatMap((h) => { const d = path.join(SITE, "v2", h); const walk = (x) => fs.readdirSync(x, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(x, e.name)) : [path.join(x, e.name)])); return walk(d); }).filter((f) => f.endsWith(".js"));
const kb = (f) => Math.round(fs.statSync(f).size / 1024); console.log("3D JavaScript (minified, before gzip): " + js.filter((f) => /viewer|chunk/.test(f)).map((f) => `${path.basename(f)} ${kb(f)} KB`).join(", "));
await b.close(); srv.close(); console.log(bad ? `check:3d FAILED (${bad})` : "check:3d OK"); process.exit(bad ? 1 : 0);
