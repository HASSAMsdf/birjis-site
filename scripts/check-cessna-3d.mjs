#!/usr/bin/env node
// npm run check:cessna3d — the Cessna 172 viewer (/c172/), part by part, in the pre-installed Chromium (software GL), on a phone and a desktop size:
//  - every one of the 100 catalog parts: chosen in the «قطعة» list its card opens with its own name and link, and a real mouse click on the
//    part in the picture opens the same card. The point to click comes from the viewer's own picking (__v3d.pickAt), looked for as a reader
//    would: the picture as it is, then the inside view, then (engine parts) the engine lab, each from the standard views and 24 directions.
//    One part is a group without a shape of its own (the engine: its parts answer the clicks) and can only be chosen in the list;
//  - the 7 paints, the 3 environments, explode, inside view, airflow, play, engine lab, reset, the alternative text list, the link ?parts=wing;
//  - renderer.info (draw calls, triangles, geometries, textures) before and after, the pixel-ratio ceiling (1.5 phone, 2 desktop),
//    the loop asleep when nothing changes, and the console (any error or warning fails; the two known ones of the automated browser are listed).
// Writes docs/cessna-3d-check.json. SITE_DIR=<dir> checks another build. The failure state and the 2D drawing are checked by tests/no3d_test.js.
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), SITE = process.env.SITE_DIR || path.join(ROOT, "dist/site");
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(SITE, p); if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((o) => srv.listen(0, "127.0.0.1", o)); const base = `http://127.0.0.1:${srv.address().port}`;
const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, "content/catalog/parts.json"), "utf8")).parts;
// console lines that are not the page's: the automated browser reads the canvas back itself (no graphics card), and this script answers /api/ with 404
const KNOWN = [/GPU stall due to ReadPixels/, /Failed to load resource: the server responded with a status of 404/];
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let bad = 0, checks = 0; const report = { three: null, sizes: {} };
const ok = (cond, what) => { checks++; if (!cond) { bad++; console.log("FAIL " + what); } return !!cond; };

// in the page: a point of the picture where the viewer's own picking answers this part (triangle centres of the part's own meshes, nearest the middle first)
const pointFor = (id) => { const v = window.__v3d, g = v.parts[id], cam = v.camera, V = cam.position.constructor, c = v.renderer.domElement, r = c.getBoundingClientRect(), out = []; g.updateWorldMatrix(true, true);
  g.traverse((o) => { if (!o.isMesh || o.userData.fx) return; let p = o; while (p && !(p.userData && p.userData.part_id)) p = p.parent; if (p !== g) return;   // a mesh of a part inside this one answers for that part
    const P = o.geometry.attributes.position, I = o.geometry.index, n = (I ? I.count : P.count) / 3, st = Math.max(1, Math.floor(n / 160)), a = new V(), q = new V(), w = new V();
    for (let t = 0; t < n; t += st) { const i = t * 3, ix = (k) => (I ? I.getX(i + k) : i + k); a.fromBufferAttribute(P, ix(0)); q.fromBufferAttribute(P, ix(1)); w.fromBufferAttribute(P, ix(2));
      const m = a.add(q).add(w).multiplyScalar(1 / 3).applyMatrix4(o.matrixWorld).project(cam); if (m.z < -1 || m.z > 1) continue;
      const x = r.left + ((m.x + 1) / 2) * r.width, y = r.top + ((1 - m.y) / 2) * r.height; if (x < r.left + 4 || x > r.right - 4 || y < r.top + 4 || y > r.bottom - 4 || y < 4 || y > innerHeight - 4) continue;
      out.push([Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)), x, y]); } });
  out.sort((p, q) => p[0] - q[0]); for (const [, x, y] of out.slice(0, 400)) if (document.elementFromPoint(x, y) === c && v.pickAt(x, y) === id) return { x, y }; return null; };

for (const [name, opt, cap] of [["phone", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, reducedMotion: "reduce" }, 1.5], ["desktop", { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2.5, reducedMotion: "reduce" }, 2]]) {
  const ctx = await b.newContext(opt), pg = await ctx.newPage(), noise = []; const R = (report.sizes[name] = { viewport: `${opt.viewport.width}x${opt.viewport.height}` });
  pg.on("pageerror", (e) => noise.push("pageerror: " + e.message)); pg.on("console", (m) => { if (/error|warning/.test(m.type()) && !KNOWN.some((k) => k.test(m.text()))) noise.push(m.type() + ": " + m.text().slice(0, 200)); });
  await pg.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  const ev = (f, a) => pg.evaluate(f, a), settle = (ms = 250) => pg.waitForTimeout(ms), set = (s, v) => ev(([s, v]) => { const e = document.querySelector(`#v3d select[data-s="${s}"]`); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }, [s, v]);
  const cardOf = () => ev(() => { const c = document.querySelector("#v3d .vcard"); return c.hidden ? null : { title: c.querySelector("h3").textContent, link: c.querySelector("a.btn").getAttribute("href") }; });
  const press = async (a) => { await pg.click(`#v3d .vbar [data-a="${a}"]`); await settle(350); };
  await pg.goto(base + "/c172/#viewer"); await pg.waitForFunction("window.__v3d", null, { timeout: 90000 }); await pg.waitForFunction("!__v3d.shade.ao || !__v3d.shade.ao.pending", null, { timeout: 120000 }); await settle(1200);
  report.three = await ev(() => __v3d.three); R.level = await ev(() => __v3d.level);
  const st0 = await ev(() => __v3d.state()); R.before = await ev(() => __v3d.stats()); R.pixelRatio = st0.pixelRatio; R.ceiling = st0.ceiling;
  ok(st0.pixelRatio <= cap && st0.ceiling <= cap, `${name}: the pixel ratio stays under ${cap} on a screen of ${opt.deviceScaleFactor} (ratio ${st0.pixelRatio}, ceiling ${st0.ceiling})`);
  ok(R.level === (name === "phone" ? "low" : "high"), `${name}: «تلقائي» starts at ${name === "phone" ? "low" : "high"} (${R.level})`);
  await settle(1500); ok(!(await ev(() => __v3d.state().awake)), `${name}: the loop is asleep when nothing changes`);
  // the alternative text list: the 100 parts, each a link to its page
  const links = await ev(() => [...document.querySelectorAll('details.mod a[href^="/c172/parts/"]')].map((a) => a.getAttribute("href")));
  ok(CAT.every((p) => links.includes(`/c172/parts/${p.id}/`)) && links.length >= CAT.length, `${name}: the alternative text list holds the ${CAT.length} parts (${links.length} links)`);
  ok((await ev(() => __v3d.nodes().length)) === CAT.length, `${name}: ${CAT.length} named part nodes`);

  // the 100 parts
  const info = await ev(() => Object.fromEntries(Object.entries(__v3d.parts).map(([id, g]) => [id, { own: (() => { let n = 0; g.traverse((o) => { if (!o.isMesh || o.userData.fx) return; let q = o; while (q && !(q.userData && q.userData.part_id)) q = q.parent; if (q === g) n++; }); return n; })(), engine: !!__v3d.parts.engine_io360.getObjectById(g.id) }])));
  const xrayOn = () => ev(() => !!document.querySelector('#v3d [data-a="xray"][aria-pressed="true"]')), xray = (on) => ev((on) => { if (!!document.querySelector('#v3d [data-a="xray"][aria-pressed="true"]') !== on) __v3d.setMode("xray", on); }, on);
  // the camera on 24 directions round what it looks at (8 round, at three heights), at the distance it has
  const orbit = (k) => ev((k) => { const v = __v3d, c = v.controls, cam = v.camera, d = cam.position.distanceTo(c.target), az = ((k % 8) * Math.PI) / 4 + 0.3, el = [0.35, -0.25, 1.05][Math.floor(k / 8)];
    cam.position.set(c.target.x + d * Math.cos(el) * Math.cos(az), c.target.y + d * Math.sin(el), c.target.z + d * Math.cos(el) * Math.sin(az)); c.update(); v.stats(); }, k);
  // a picture drawn with the camera where the last change put it: the point is then looked for with the same camera the click will meet (with a
  // fixed wait instead, a busy machine sometimes looked with the camera of the picture before, and the result differed from run to run)
  const drawn = () => ev(() => { __v3d.controls.update(); __v3d.stats(); });
  const look = async (id, views) => { await drawn(); let pt = await ev(pointFor, id); for (const w of views) { if (pt) break; await ev((w) => __v3d.view(w), w); await drawn(); pt = await ev(pointFor, id); }
    if (!pt) { if (views.length) { await ev((id) => { __v3d.select(id); __v3d.select(null); }, id); await drawn(); } for (let k = 0; k < 24 && !pt; k++) { await orbit(k); pt = await ev(pointFor, id); } } return pt; };
  const noShape = [], noClick = [], how = { normal: [], xray: [], lab: [] }; let listed = 0, clicked = 0;
  for (const p of CAT) {
    await xray(false); await set("pick", p.id); await settle(120); let c = await cardOf();
    if (ok(c && c.title === p.name_ar && c.link.includes(`/parts/${p.id}/`), `${name}: «${p.id}» chosen in the list opens its card (${JSON.stringify(c)})`)) listed++;
    await pg.click("#v3d .vcard .x"); ok((await cardOf()) === null, `${name}: «${p.id}» card closes`);
    if (!info[p.id].own) { noShape.push(p.id); continue; }
    // a real click on the part in the picture: as the list left it (the inside view is on if the part is hidden inside), then the inside view, then the engine lab
    let mode = (await xrayOn()) ? "xray" : "normal", pt = await look(p.id, ["general", "side", "front", "top"]);
    if (!pt && mode === "normal") { await xray(true); mode = "xray"; await ev((id) => { __v3d.select(id); __v3d.select(null); }, p.id); await settle(120); pt = await look(p.id, ["general", "side", "front", "top"]); }
    if (!pt && info[p.id].engine) { await xray(false); await ev(() => __v3d.lab(true)); await settle(300); mode = "lab"; pt = await look(p.id, []); }
    if (pt) { await pg.mouse.click(pt.x, pt.y); await settle(80); c = await cardOf();
      if (ok(c && c.title === p.name_ar && c.link.includes(`/parts/${p.id}/`), `${name}: a click on «${p.id}» in the picture (${mode}) opens its card (${JSON.stringify(c)})`)) { clicked++; how[mode].push(p.id); } }
    else noClick.push(p.id);
    await ev(() => __v3d.select(null)); if (mode === "lab") { await ev(() => __v3d.lab(false)); await settle(300); }
  }
  R.parts = { total: CAT.length, cardFromList: listed, cardFromClick: clicked, clickedInNormalView: how.normal.length, clickedInInsideView: how.xray.length, clickedInEngineLab: how.lab, groupWithoutShape: noShape, noFreePoint: noClick };
  ok(listed === CAT.length, `${name}: all ${CAT.length} cards open from the list (${listed})`);
  ok(noClick.length === 0 && clicked === CAT.length - noShape.length, `${name}: every part with a shape has a point to click in the picture (${clicked} of ${CAT.length - noShape.length}; without one: ${noClick.join(", ") || "none"})`);
  ok(noShape.join() === "engine_io360", `${name}: the only part without a shape of its own is the engine group (${noShape.join(", ")})`);
  await xray(false); await press("reset"); await settle(400);

  // the 7 paints: each one changes the body colour, and the fourth... every one is a different colour
  const paintNow = () => ev(() => { const o = {}; __v3d.scene.traverse((m) => { if (m.isMesh && m.material && ["paint", "stripe", "stripe2"].includes(m.material.name)) o[m.material.name] = m.material.color.getHexString(); }); return o.paint + "/" + o.stripe + "/" + o.stripe2; });
  const paints = []; const nPaint = await ev(() => document.querySelector('#v3d select[data-s="paint"]').options.length);
  for (let i = 0; i < nPaint; i++) { await set("paint", String(i)); await settle(150); paints.push(await paintNow()); }
  R.paints = paints; ok(nPaint === 7 && new Set(paints.map((x) => x.split("/")[0])).size === 7, `${name}: 7 paints, 7 different body colours (${paints.join(" ")})`); await set("paint", "0"); await settle(150);
  // the 3 environments: each has its own background and its own reflection map
  const envs = {}; for (const e of ["studio", "hangar", "sky"]) { await set("env", e); await settle(300); envs[e] = await ev(() => ({ bg: __v3d.scene.background && __v3d.scene.background.uuid, env: __v3d.scene.environment && __v3d.scene.environment.uuid, calls: __v3d.stats().calls })); }
  R.environments = Object.fromEntries(Object.entries(envs).map(([k, v]) => [k, { drawCalls: v.calls }]));
  ok(new Set(Object.values(envs).map((v) => v.env)).size === 3 && Object.values(envs).every((v) => v.env && v.bg) && new Set(Object.values(envs).map((v) => v.bg)).size === 3, `${name}: 3 environments, each with its own background and reflection map`); await set("env", "studio"); await settle(300);

  // explode: the parts move out and come back
  const where = () => ev(() => { const V = __v3d.camera.position.constructor; return Object.fromEntries(Object.entries(__v3d.parts).map(([id, g]) => { const w = g.getWorldPosition(new V()); return [id, [w.x, w.y, w.z]]; })); });
  const far = (a, c) => Object.keys(a).filter((k) => Math.hypot(a[k][0] - c[k][0], a[k][1] - c[k][1], a[k][2] - c[k][2]) > 0.02).length;
  const at0 = await where(); await press("explode"); await settle(900); const at1 = await where(); R.exploded = { moved: far(at0, at1), stats: await ev(() => __v3d.stats()) };
  ok(R.exploded.moved >= 60, `${name}: explode moves the parts (${R.exploded.moved} of ${CAT.length} moved)`); await press("explode"); await settle(900);
  ok(far(at0, await where()) === 0, `${name}: after explode every part is back in its place`);
  // inside view, airflow, play, engine lab
  const insideShown = () => ev(() => Object.values(__v3d.parts).filter((g) => { if (!g.userData.internal) return false; for (let q = g; q; q = q.parent) if (!q.visible) return false; return true; }).length);
  const in0 = await insideShown(); await press("xray"); const in1 = await insideShown(); R.xray = { insidePartsShown: in1, stats: await ev(() => __v3d.stats()) }; await press("xray");
  const nInside = await ev(() => Object.values(__v3d.parts).filter((g) => g.userData.internal).length);
  ok(in1 === nInside && (await insideShown()) === in0, `${name}: the inside view shows the ${in1} inside parts and hides them again (${in0} seen through the windows)`);
  for (const a of ["flow", "play"]) { await press(a); await settle(500); ok((await ev((a) => document.querySelector(`#v3d [data-a="${a}"]`).getAttribute("aria-pressed"), a)) === "true" && (await ev(() => __v3d.state().awake)), `${name}: «${a}» is on and the picture is moving`); await press(a); }
  await press("lab"); await settle(700); R.lab = { stats: await ev(() => __v3d.stats()) }; ok((await ev(() => document.querySelector('#v3d .vbar [data-a="lab"]').getAttribute("aria-pressed"))) === "true", `${name}: the engine lab opens`);
  await press("reset"); await settle(900);
  // back where it started: the same picture cost, nothing left behind
  R.after = await ev(() => __v3d.stats()); ok(R.after.calls === R.before.calls && R.after.triangles === R.before.triangles, `${name}: after everything the general view costs what it did (before ${JSON.stringify(R.before)}, after ${JSON.stringify(R.after)})`);
  await settle(4500); ok(!(await ev(() => __v3d.state().awake)), `${name}: the loop is asleep again at the end`);
  R.disposed = await ev(() => { __v3d.dispose(); return { ...__v3d.renderer.info.memory, programs: (__v3d.renderer.info.programs || []).length, left: (__v3d.renderer.info.programs || []).map((p) => p.name).join(",") }; });
  ok(R.disposed.geometries === 0 && R.disposed.textures === 0 && R.disposed.programs === 0, `${name}: dispose frees the geometries, textures and programs (${JSON.stringify(R.disposed)})`);
  R.console = noise; ok(noise.length === 0, `${name}: no console error or warning (${noise.slice(0, 4).join(" | ")})`);
  console.log(`${name}: quality ${R.level}, pixel ratio ${R.pixelRatio} (ceiling ${R.ceiling}); cards from the list ${listed}/${CAT.length}, from a click in the picture ${clicked}/${CAT.length} (as it opens ${how.normal.length}, inside view ${how.xray.length}, engine lab ${how.lab.length}); paints ${paints.length}; draw calls and triangles before ${R.before.calls}/${R.before.triangles}, inside view ${R.xray.stats.calls}/${R.xray.stats.triangles}, exploded ${R.exploded.stats.calls}/${R.exploded.stats.triangles}, after ${R.after.calls}/${R.after.triangles}`);
  await ctx.close();
}
// the link ?parts=wing: the wing is chosen and its card is open
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" }), pg = await ctx.newPage(), errs = []; pg.on("pageerror", (e) => errs.push(e.message));
  await pg.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  await pg.goto(base + "/c172/?parts=wing#viewer"); await pg.waitForFunction("window.__v3d", null, { timeout: 90000 }); await pg.waitForTimeout(700);
  const c = await pg.evaluate(() => { const c = document.querySelector("#v3d .vcard"); return c.hidden ? null : c.querySelector("a.btn").getAttribute("href"); });
  report.deepLink = { url: "/c172/?parts=wing", card: c }; ok(c && c.includes("/parts/wing/") && !errs.length, `the link ?parts=wing opens the wing's card (${c}; ${errs.join(" | ")})`); await ctx.close(); }
fs.writeFileSync(path.join(ROOT, "docs/cessna-3d-check.json"), JSON.stringify({ generated_by: "npm run check:cessna3d", note: "software GL in an automated browser: these are counts, not speed on a real phone", ...report }, null, 1) + "\n");
await b.close(); srv.close(); console.log(bad ? `check:cessna3d FAILED (${bad} of ${checks})` : `check:cessna3d OK: ${checks} checks`); process.exit(bad ? 1 : 0);
