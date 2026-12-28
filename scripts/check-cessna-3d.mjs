#!/usr/bin/env node
// npm run check:cessna3d — the Cessna 172 viewer (/c172/), part by part, in the pre-installed Chromium (software GL), on a phone and a desktop size:
//  - every one of the 100 catalog parts: chosen in the «قطعة» list its card opens with its own name and link, and a real mouse click on the
//    part in the picture opens the same card. The point to click comes from the viewer's own picking (__v3d.pickAt), looked for as a reader
//    would: the picture as it is, then the inside view, then (engine parts) the engine lab, each from the standard views and 24 directions.
//    Two parts are groups without a shape of their own (the wing and the engine: their parts answer the clicks) and can only be chosen in the list;
//  - the 7 paints, the 3 environments, explode, inside view, airflow, play, engine lab, reset, the alternative text list, the link ?parts=wing;
//  - what the review of the branch found and the fixes must keep: a part shown alone and everything back, a system whose parts are mounted in the
//    engine, a lit part that follows the inside view, reset after «play», and, with motion on (no reduced-motion setting): one picture a display
//    frame, a lesson link whose inside part is not the first, the engine's moving parts back at rest after the lab, the picture back after the
//    browser drops the graphics context; and what the second review found: a part asked for outside the part shown alone or the engine lab shows,
//    a system's colour stays on its own parts, the shadow on the ground stays the aircraft's, the context lost while taken apart or in the lab;
//    and what the third review found: the part that holds the part shown alone shows whole, the engine's place through the lab and the
//    exploded view, a label made as the lab closes; and the fourth look: the part chosen follows the lab, the engine lifted in the lab, no shape
//    of the holding part beside a part shown alone, a lesson link taken apart framed where the parts end up (motion on);
//  - renderer.info (draw calls, triangles, geometries, textures) before and after, the pixel-ratio ceiling (1.5 phone, 2 desktop),
//    the loop asleep when nothing changes, and the console (any error or warning fails; the two known ones of the automated browser are listed).
// The long part (a real click on every part) is shared out between 3 copies of this script (CHECK3D_JOBS, --slice=k/n), each with a browser of its own.
// --only=phone, --only=desktop or --only=rest runs one of its three parts (they can run beside each other). Writes docs/cessna-3d-check.json. SITE_DIR=<dir> checks another build. The failure state and the 2D drawing are checked by tests/no3d_test.js.
import { spawn } from "node:child_process"; import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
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
      const x = Math.round(r.left + ((m.x + 1) / 2) * r.width), y = Math.round(r.top + ((1 - m.y) / 2) * r.height);   // whole pixels: a click lands on one, and a thin strip can be one pixel wide
      if (x < r.left + 4 || x > r.right - 4 || y < r.top + 4 || y > r.bottom - 4 || y < 4 || y > innerHeight - 4) continue;
      out.push([Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)), x, y]); } });
  out.sort((p, q) => p[0] - q[0]); for (const [, x, y] of out.slice(0, 400)) if (document.elementFromPoint(x, y) === c && v.pickAt(x, y) === id) return { x, y }; return null; };

const ONLY = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7), REST = !ONLY || ONLY === "rest", SLICE = (process.argv.find((a) => a.startsWith("--slice=")) || "").slice(8).split("/").map(Number), JOBS = SLICE[1] ? 1 : Math.max(1, Number(process.env.CHECK3D_JOBS) || 3);
for (const [name, opt, cap] of [["phone", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, reducedMotion: "reduce" }, 1.5], ["desktop", { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2.5, reducedMotion: "reduce" }, 2]].filter((x) => !ONLY || x[0] === ONLY)) {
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
  for (let i = 0; i < 12 && (i < 3 || (await ev(() => __v3d.state().awake))); i++) await settle(500);   // it sleeps about 2.6 s after the last picture here
  ok(!(await ev(() => __v3d.state().awake)), `${name}: the loop is asleep when nothing changes`);
  // the alternative text list: the 100 parts, each a link to its page
  const links = await ev(() => [...document.querySelectorAll('details.mod a[href^="/c172/parts/"]')].map((a) => a.getAttribute("href")));
  ok(CAT.every((p) => links.includes(`/c172/parts/${p.id}/`)) && links.length >= CAT.length, `${name}: the alternative text list holds the ${CAT.length} parts (${links.length} links)`);
  ok((await ev(() => __v3d.nodes().length)) === CAT.length, `${name}: ${CAT.length} named part nodes`);

  // the 100 parts
  const info = await ev(() => Object.fromEntries(Object.entries(__v3d.parts).map(([id, g]) => [id, { own: (() => { let n = 0; g.traverse((o) => { if (!o.isMesh || o.userData.fx) return; let q = o; while (q && !(q.userData && q.userData.part_id)) q = q.parent; if (q === g) n++; }); return n; })(), engine: !!__v3d.parts.engine_io360.getObjectById(g.id), seen: !!g.userData.seen, internal: !!g.userData.internal }])));
  const xrayOn = () => ev(() => !!document.querySelector('#v3d [data-a="xray"][aria-pressed="true"]')), xray = (on) => ev((on) => { if (!!document.querySelector('#v3d [data-a="xray"][aria-pressed="true"]') !== on) __v3d.setMode("xray", on); }, on);
  // the camera on 24 directions round what it looks at (8 round, at three heights), at the distance it has
  const orbit = (k, near = Infinity) => ev(([k, near]) => { const v = __v3d, c = v.controls, cam = v.camera, d = Math.min(near ?? Infinity, cam.position.distanceTo(c.target)), az = ((k % 8) * Math.PI) / 4 + 0.3, el = [0.35, -0.25, 1.05][Math.floor(k / 8)];
    cam.position.set(c.target.x + d * Math.cos(el) * Math.cos(az), c.target.y + d * Math.sin(el), c.target.z + d * Math.cos(el) * Math.sin(az)); c.update(); v.stats(); }, [k, near]);
  // a picture drawn with the camera where the last change put it: the point is then looked for with the same camera the click will meet (with a
  // fixed wait instead, a busy machine sometimes looked with the camera of the picture before, and the result differed from run to run)
  const drawn = () => ev(() => { __v3d.controls.update(); __v3d.stats(); });
  const look = async (id, views) => { await drawn(); let pt = await ev(pointFor, id); for (const w of views) { if (pt) break; await ev((w) => __v3d.view(w), w); await drawn(); pt = await ev(pointFor, id); }
    if (!pt) { if (HID.has(id) && views.length) return null; if (views.length) { await ev((id) => { __v3d.select(id); __v3d.select(null); }, id); await drawn(); } for (let k = 0; k < 24 && !pt; k++) { await orbit(k); pt = await ev(pointFor, id); }
      // a small part is drawn when it is big enough on the screen: on a phone a reader pinches closer first, to 5 or 4 m from what the camera looks at
      if (!pt && views.length) await ev((id) => { __v3d.select(id); __v3d.select(null); }, id); for (const near of [5, 4]) for (let k = 0; views.length && k < 24 && !pt; k++) { await orbit(k, near); pt = await ev(pointFor, id); } } return pt; };
  // a part that sits inside another body or behind a cover has no free point in the picture of the whole aircraft: the reader opens it from the list and shows it
  // alone («اعزلها»), and there a click on it must answer. So does a part the model marks as internal, once the orbits found no point. A part that is seen from outside gets no such help
  const HID = new Set(CAT.filter((p) => ["CABIN", "COWL", "PANEL", "TEARDOWN"].includes(p.show)).map((p) => p.id)), solo = async (id) => { await xray(false); await set("pick", id); await settle(60); await ev(() => document.querySelector('#v3d .vcard [data-c="iso"]').click()); await settle(60); await drawn(); let pt = await ev(pointFor, id); for (let k = 0; k < 24 && !pt; k++) { await orbit(k); pt = await ev(pointFor, id); } return pt; };
  const noShape = [], noClick = [], how = { normal: [], xray: [], lab: [], alone: [] }; let listed = 0, clicked = 0;
  for (const p of JOBS > 1 ? [] : SLICE[1] ? CAT.filter((_, i) => i % SLICE[1] === SLICE[0] - 1) : CAT) {
    await xray(false); await set("pick", p.id); await settle(120); let c = await cardOf();
    if (ok(c && c.title === p.name_ar && c.link.includes(`/parts/${p.id}/`), `${name}: «${p.id}» chosen in the list opens its card (${JSON.stringify(c)})`)) listed++;
    await pg.click("#v3d .vcard .x"); ok((await cardOf()) === null, `${name}: «${p.id}» card closes`);
    if (!info[p.id].own) { noShape.push(p.id); continue; }
    // a real click on the part in the picture: as the list left it (the inside view is on if the part is hidden inside), then the inside view, then the engine lab
    if (info[p.id].seen) await xray(false);   // the seats and the control wheels show through the windows: they are clicked in the picture as the page opens it, not in the inside view the list opened
    let mode = (await xrayOn()) ? "xray" : "normal", pt = await look(p.id, ["general", "side", "front", "top"]);
    if (!pt && mode === "normal") { await xray(true); mode = "xray"; await ev((id) => { __v3d.select(id); __v3d.select(null); }, p.id); await settle(120); pt = await look(p.id, ["general", "side", "front", "top"]); }
    if (!pt && info[p.id].engine) { await xray(false); await ev(() => __v3d.lab(true)); await settle(300); mode = "lab"; pt = await look(p.id, []); }
    if (!pt && (HID.has(p.id) || info[p.id].internal)) { if (mode === "lab") { await ev(() => __v3d.lab(false)); await settle(300); } mode = "alone"; pt = await solo(p.id); }
    if (pt) { await pg.mouse.click(pt.x, pt.y); await settle(80); c = await cardOf();
      // in the lab the parts keep moving: between finding the point and the click another one can come in front of it. A reader clicks again, and so does this (with a point looked for afresh)
      for (let again = 0; mode === "lab" && again < 4 && !(c && c.link.includes(`/parts/${p.id}/`)); again++) { await ev(() => __v3d.select(null)); pt = await look(p.id, []); if (!pt) break; await pg.mouse.click(pt.x, pt.y); await settle(80); c = await cardOf(); }
      if (ok(c && c.title === p.name_ar && c.link.includes(`/parts/${p.id}/`), `${name}: a click on «${p.id}» in the picture (${mode}) opens its card (${JSON.stringify(c)})`)) { clicked++; how[mode].push(p.id); } }
    else noClick.push(p.id);
    if (mode === "alone") await ev(() => document.querySelector('#v3d .vcard [data-c="iso"]')?.click()); await ev(() => __v3d.select(null)); if (mode === "lab") { await ev(() => __v3d.lab(false)); await settle(300); }
  }
  if (SLICE[1]) { console.log("SLICE " + JSON.stringify({ listed, clicked, how, noShape, noClick, noise, checks })); await b.close(); srv.close(); process.exit(0); }
  if (JOBS > 1) {
    const at = (id) => CAT.findIndex((p) => p.id === id), lots = await Promise.all(Array.from({ length: JOBS }, (_, k) => new Promise((done) => { let out = ""; const c = spawn(process.execPath, [fileURLToPath(import.meta.url), `--only=${name}`, `--slice=${k + 1}/${JOBS}`], { stdio: ["ignore", "pipe", "inherit"] }); c.stdout.on("data", (d) => (out += d)); c.on("close", () => done(out)); })));
    for (const [k, out] of lots.entries()) { for (const l of out.split("\n")) if (l.startsWith("FAIL ")) { bad++; console.log(l); }
      const m = out.match(/^SLICE (.*)$/m); if (!ok(m, `${name}: share ${k + 1} of ${JOBS} of the clicks ran to its end`)) continue; const x = JSON.parse(m[1]);
      listed += x.listed; clicked += x.clicked; checks += x.checks; noise.push(...x.noise); noShape.push(...x.noShape); noClick.push(...x.noClick); for (const h in how) how[h].push(...x.how[h]); }
    for (const l of [noShape, noClick, ...Object.values(how)]) l.sort((p, q) => at(p) - at(q)); }
  R.parts = { total: CAT.length, cardFromList: listed, cardFromClick: clicked, clickedInNormalView: how.normal.length, clickedInInsideView: how.xray.length, clickedInEngineLab: how.lab, clickedWhenShownAlone: how.alone, groupWithoutShape: noShape, noFreePoint: noClick };
  ok(listed === CAT.length, `${name}: all ${CAT.length} cards open from the list (${listed})`);
  ok(noClick.length === 0 && clicked === CAT.length - noShape.length, `${name}: every part with a shape has a point to click in the picture (${clicked} of ${CAT.length - noShape.length}; without one: ${noClick.join(", ") || "none"})`);
  ok(noShape.join() === "wing,engine_io360", `${name}: the only parts without a shape of their own are the wing and the engine groups, whose parts answer the clicks (${noShape.join(", ")})`);
  await xray(false); await press("reset"); await settle(400);

  // the 7 paints: each one changes the body colour, and the fourth... every one is a different colour
  const paintNow = () => ev(() => { const o = {}; __v3d.scene.traverse((m) => { if (m.isMesh && m.material && ["paint", "stripe", "stripe2"].includes(m.material.name)) o[m.material.name] = m.material.color.getHexString(); }); return o.paint + "/" + o.stripe + "/" + o.stripe2; });
  const paints = []; const nPaint = await ev(() => document.querySelector('#v3d select[data-s="paint"]').options.length);
  for (let i = 0; i < nPaint; i++) { await set("paint", String(i)); await settle(150); paints.push(await paintNow()); }
  R.paints = paints; ok(nPaint === 7 && new Set(paints.map((x) => x.split("/")[0])).size === 7, `${name}: 7 paints, 7 different body colours (${paints.join(" ")})`); await set("paint", "0"); await settle(150);
  // the 4 environments: each has its own background and its own reflection map; the page opens on the pale one
  const env0 = await ev(() => document.querySelector('#v3d select[data-s="env"]').value), envs = {}; for (const e of ["studio", "hangar", "sky", "light"]) { await set("env", e); await settle(300); envs[e] = await ev(() => ({ bg: __v3d.scene.background && __v3d.scene.background.uuid, env: __v3d.scene.environment && __v3d.scene.environment.uuid, calls: __v3d.stats().calls })); }
  R.environments = Object.fromEntries(Object.entries(envs).map(([k, v]) => [k, { drawCalls: v.calls }]));
  ok(new Set(Object.values(envs).map((v) => v.env)).size === 4 && Object.values(envs).every((v) => v.env && v.bg) && new Set(Object.values(envs).map((v) => v.bg)).size === 4 && env0 === "light", `${name}: 4 environments, each with its own background and reflection map; it opens on the pale one (${env0})`); await settle(200);

  // explode: the parts move out and come back
  const where = () => ev(() => { const V = __v3d.camera.position.constructor; return Object.fromEntries(Object.entries(__v3d.parts).map(([id, g]) => { const w = g.getWorldPosition(new V()); return [id, [w.x, w.y, w.z]]; })); });
  const far = (a, c) => Object.keys(a).filter((k) => Math.hypot(a[k][0] - c[k][0], a[k][1] - c[k][1], a[k][2] - c[k][2]) > 0.02).length;
  const at0 = await where(); await press("explode"); await settle(900); const at1 = await where(); R.exploded = { moved: far(at0, at1), stats: await ev(() => __v3d.stats()) };
  ok(R.exploded.moved >= 60, `${name}: explode moves the parts (${R.exploded.moved} of ${CAT.length} moved)`); await press("explode"); await settle(900);
  ok(far(at0, await where()) === 0, `${name}: after explode every part is back in its place`);
  // inside view, airflow, play, engine lab
  const insideShown = () => ev(() => Object.values(__v3d.parts).filter((g) => { if (!g.userData.internal || g.userData.detail) return false; for (let q = g; q; q = q.parent) if (!q.visible) return false; return true; }).length);
  const in0 = await insideShown(); await press("xray"); const in1 = await insideShown(); R.xray = { insidePartsShown: in1, stats: await ev(() => __v3d.stats()) }; await press("xray");
  const nInside = await ev(() => Object.values(__v3d.parts).filter((g) => g.userData.internal && !g.userData.detail).length);   // the small parts (userData.detail) are drawn only when the camera is near them
  ok(in1 === nInside && (await insideShown()) === in0, `${name}: the inside view shows the ${in1} inside parts and hides them again (${in0} seen through the windows)`);
  for (const a of ["flow", "play"]) { await press(a); await settle(500); ok((await ev((a) => document.querySelector(`#v3d [data-a="${a}"]`).getAttribute("aria-pressed"), a)) === "true" && (await ev(() => __v3d.state().awake)), `${name}: «${a}» is on and the picture is moving`); await press(a); }
  await press("lab"); await settle(700); R.lab = { stats: await ev(() => __v3d.stats()) }; ok((await ev(() => document.querySelector('#v3d .vbar [data-a="lab"]').getAttribute("aria-pressed"))) === "true", `${name}: the engine lab opens`);
  await press("reset"); await settle(900);
  // what the review found (fixed since): each of these failed on the code before the fixes
  const shownIds = () => ev(() => Object.entries(__v3d.parts).filter(([, g]) => { if (g.userData.detail) return false; for (let q = g; q; q = q.parent) if (!q.visible) return false; return true; }).map(([id]) => id).sort().join());
  const rest0 = await shownIds(); await set("pick", "rudder"); await settle(150); await pg.click('#v3d .vcard [data-c="iso"]'); await settle(150); const alone = await shownIds();
  await pg.click('#v3d .vcard [data-c="iso"]'); await settle(150); await pg.click("#v3d .vcard .x"); await settle(150);
  const own = await ev((L) => L.split(",").every((id) => { for (let q = __v3d.parts[id]; q; q = q.parent) if (q === __v3d.parts.rudder) return true; return false; }), alone);
  ok(alone.split(",").includes("rudder") && own && (await shownIds()) === rest0, `${name}: «اعزلها» shows the rudder alone, with what is mounted on it (${alone.slice(0, 80)}) and «أظهر الكل» brings back every part that showed before`);
  await set("system", "oil"); await settle(300); const oil = await ev(() => { const all = Object.values(__v3d.parts).filter((g) => g.userData.system === "oil" && !g.userData.detail /* the small ones come with the camera, see chooseSmall */); return [all.filter((g) => { for (let q = g; q; q = q.parent) if (!q.visible) return false; return true; }).length, all.length]; }); await set("system", ""); await settle(200);
  ok(oil[1] > 0 && oil[0] === oil[1], `${name}: the oil system shows its ${oil[1]} parts, all mounted in the engine (${oil[0]} show)`);
  const litBody = () => ev(() => { let m = null; __v3d.parts.fuselage.traverse((o) => { if (!m && o.isMesh && o.material.name === "paint") m = o.material; }); return m && { opacity: m.opacity, amber: m.color.r > 0.6 && m.color.g < 0.4 && m.color.b < 0.05 && m.emissive.r > 0.6 && m.emissive.b < 0.05 }; });
  await set("pick", "fuselage"); await settle(150); const l0 = await litBody(); await press("xray"); const l1 = await litBody(); await press("xray"); const l2 = await litBody(); await pg.click("#v3d .vcard .x"); await settle(150);
  ok(l0 && l0.amber && l0.opacity === 1 && l1.amber && l1.opacity < 0.5 && l2.amber && l2.opacity === 1, `${name}: the chosen fuselage keeps its light and turns see-through with the inside view, and back (${JSON.stringify([l0, l1, l2])})`);
  // an inside part that is chosen can be seen: everything round it fades, a click on it is a click on it, and all comes back when the card closes
  const solidity = () => ev(() => { const f = (id) => { let lo = 9, hi = 0; __v3d.parts[id].traverse((o) => { if (!o.isMesh || o.userData.fx) return; let q = o; while (q && !(q.userData && q.userData.part_id)) q = q.parent; if (q !== __v3d.parts[id]) return; lo = Math.min(lo, o.material.opacity); hi = Math.max(hi, o.material.opacity); }); return [lo, hi]; }; const l = __v3d.scene.getObjectByName("fuel_lines"); return { pump: f("oil_pump"), case: f("crankcase"), paint: f("fuselage")[0], line: l ? l.material.opacity : 1 }; });
  const v0 = await solidity(); await set("pick", "oil_pump"); await settle(1200); const v1 = await solidity(), vp = await ev(pointFor, "oil_pump"); if (vp) { await pg.mouse.click(vp.x, vp.y); await settle(250); } const vc = await cardOf(); await pg.click("#v3d .vcard .x"); await settle(300); const v2 = await solidity(); await press("reset"); await settle(700);
  ok(v1.pump[0] >= 0.5 && v1.case[1] < 0.5 && v1.paint < 0.5 && v1.line < 0.5 && vp && vc && vc.link.includes("oil_pump") && v2.case[0] === v0.case[0] && v2.line === 1, `${name}: the oil pump chosen is solid and takes the click while everything round it fades, and comes back after (${JSON.stringify([v0, v1, v2])}; ${vc && vc.link})`);
  const surfaces = () => ev(() => { const o = []; __v3d.scene.traverse((x) => { if (/^(aileron_[rl]|wing_flaps_[rl])$/.test(x.name)) o.push(x.rotation.z); }); o.push(__v3d.parts.elevator.rotation.z, __v3d.parts.rudder.rotation.y); return o; });
  await press("play"); await settle(600); const sf1 = await surfaces(); await set("system", "fuel"); await press("reset"); await settle(700); const sf2 = await surfaces(), menus = await ev(() => ["system", "view", "tour", "pick"].map((k) => document.querySelector(`#v3d select[data-s="${k}"]`).value).join("|"));
  ok(sf1.some((x) => Math.abs(x) > 0.005) && sf2.every((x) => x === 0) && menus === "|general||", `${name}: reset after «play» and a system: the control surfaces are at neutral and the menus show what is on (${menus})`);
  // the propeller stops where the model has it (it used to stop anywhere, and the shadow on the ground, made before, was of another angle)
  const propAt = () => ev(() => { let g = null; __v3d.scene.traverse((o) => { if (o.name === "propeller_blades") g = o.parent; }); return g.rotation.x; });
  const pr0 = await propAt(); await press("play"); await settle(600); const pr1 = await propAt(); await press("play"); const pr2 = await propAt(); await press("play"); await settle(300); await press("reset"); await settle(700); const pr3 = await propAt();
  ok(pr0 === 0 && pr1 > 0.1 && pr2 === 0 && pr3 === 0, `${name}: the propeller turns with «play» (${pr1.toFixed(2)}) and stands as it opened when it is stopped and after reset (${pr0}, ${pr2}, ${pr3})`);
  // what the second review found (fixed since): each of these failed on the code before those fixes
  const seen = (id) => ev((id) => { for (let q = __v3d.parts[id]; q; q = q.parent) if (!q.visible) return false; return true; }, id), isoText = () => ev(() => document.querySelector('#v3d .vcard [data-c="iso"]')?.textContent);
  await set("pick", "rudder"); await settle(150); await pg.click('#v3d .vcard [data-c="iso"]'); await settle(150); await set("pick", "battery"); await settle(200);
  const pb = [await seen("battery"), await seen("wing"), await isoText()]; await press("lab"); await settle(300); await set("pick", "battery"); await settle(300);
  const lb = [await seen("battery"), await ev(() => document.querySelector('#v3d [data-a="lab"]').getAttribute("aria-pressed"))]; await press("reset"); await settle(700);
  ok(pb.join() === "true,true,اعزلها" && lb.join() === "true,false", `${name}: a part chosen in the list outside the part shown alone, or outside the engine in the lab, shows (alone: ${pb}; lab: ${lb})`);
  const sysLit = (id) => ev((id) => { const g = __v3d.parts[id]; let n = 0; g.traverse((o) => { let q = o; while (q && !(q.userData && q.userData.part_id)) q = q.parent; if (o.isMesh && q === g && o.material.emissiveIntensity === 0.35) n++; }); return n; }, id);
  await set("system", "structure"); await settle(200); const sl = [await sysLit("wing_skin"), await sysLit("aileron"), await sysLit("wing_flaps")]; await press("lab"); await settle(300); await set("system", "engine"); await settle(200);
  const el = [await sysLit("cylinder_assembly"), await sysLit("oil_filter"), await sysLit("magnetos")]; await press("reset"); await settle(700);
  ok(sl[0] > 0 && !sl[1] && !sl[2] && el[0] > 0 && !el[1] && !el[2], `${name}: a system's colour lights its own parts only, not other systems' parts mounted in them (structure: wing skin, aileron, flaps ${sl}; engine in the lab: cylinders, oil filter, magnetos ${el})`);
  const shadowSum = () => ev(() => { const v = __v3d, t = v.shade.shadowTarget, buf = new Uint8Array(t.width * t.height * 4); v.renderer.readRenderTargetPixels(t, 0, 0, t.width, t.height, buf); let s = 0; for (const x of buf) s += x; return +(s / (t.width * t.height)).toFixed(2); });
  const sh0 = await shadowSum(); await press("lab"); await settle(300); await press("explode"); await settle(300); await press("explode"); await settle(300); await press("lab"); await settle(300); const sh1 = await shadowSum();
  await set("pick", "fuselage"); await settle(150); await pg.click('#v3d .vcard [data-c="iso"]'); await settle(150); await press("explode"); await settle(300); await press("explode"); await settle(300); await pg.click('#v3d .vcard [data-c="iso"]'); await settle(150); const sh2 = await shadowSum(); await press("reset"); await settle(700);
  ok(sh0 > 1 && Math.abs(sh1 - sh0) <= sh0 * 0.003 && Math.abs(sh2 - sh0) <= sh0 * 0.003, `${name}: the shadow on the ground stays the whole aircraft's after the parts are taken apart and back in the engine lab, or while one part is shown alone (${sh0} / ${sh1} / ${sh2})`);
  // and what the third review found
  await set("pick", "aileron"); await settle(150); await pg.click('#v3d .vcard [data-c="iso"]'); await settle(150); await set("pick", "wing"); await settle(200);
  const hw = [await seen("wing_skin"), await seen("wingtip"), await seen("wing_flaps"), await seen("fuselage"), await isoText()]; await press("reset"); await settle(700);
  ok(hw.join() === "true,true,true,false,أظهر الكل", `${name}: an aileron shown alone, then «الجناح» from the list: the whole wing shows alone (skin, tip, flaps, body, button: ${hw})`);
  const engAt = () => ev(() => { const g = __v3d.parts.engine_io360, b = g.userData.base.clone().addScaledVector(g.userData.ex, document.querySelector('#v3d [data-a="explode"]').getAttribute("aria-pressed") === "true" ? 1 : 0); return [+g.position.distanceTo(b).toFixed(3), g.scale.x]; });
  await press("explode"); await press("lab"); await press("explode"); const ej1 = await ev(() => __v3d.parts.engine_io360.position.toArray().map((x) => +x.toFixed(2)).join()); await press("explode"); await set("pick", "fuel_tank"); await settle(300); const ej2 = await engAt(); await press("reset"); await settle(700);
  ok(ej1 === "0,1.2,0" && ej2.join() === "0,1", `${name}: taken apart, the engine lab keeps the engine in its place when the aircraft is put together and apart again, and closing it puts the engine where the taken-apart aircraft has it (${ej1}; ${ej2})`);
  await press("lab"); await ev(() => { location.hash = "#parts=magnetos,aileron"; }); await settle(900);
  const lk = await ev(() => { const v = __v3d, V = v.camera.position.constructor, top = ({ center: q, size: z }) => [q[0], q[1] + z[1] / 2, q[2]]; /* the name stands over the part (docs/UI-FAULTS.md) */ v.stats(); const c = new V(...top(v.box(v.parts.magnetos))).project(v.camera), r = v.renderer.domElement.getBoundingClientRect(), m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(document.querySelector("#v3d .vlabel").style.transform);
    return m ? Math.round(Math.hypot(+m[1] - ((c.x + 1) / 2) * r.width, +m[2] - ((1 - c.y) / 2) * r.height)) : -1; });
  await ev(() => history.replaceState(null, "", location.pathname + "#viewer")); await press("reset"); await settle(700);
  ok(lk >= 0 && lk < 40, `${name}: in the engine lab, a same-page link «magnetos, aileron» closes the lab and the label sits on the magnetos (${lk} px from them)`);
  // and what the fourth look found: the part chosen follows the lab opening and closing, the engine lifted in the lab, no shape of the holding part beside a part shown alone
  const offOf = (id) => ev((id) => { const v = __v3d, V = v.camera.position.constructor, top = ({ center: q, size: z }) => [q[0], q[1] + z[1] / 2, q[2]]; /* the name stands over the part (docs/UI-FAULTS.md) */ v.stats(); const c = new V(...top(v.box(v.parts[id]))).project(v.camera), r = v.renderer.domElement.getBoundingClientRect(), m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(document.querySelector("#v3d .vlabel").style.transform);
    return m ? Math.round(Math.hypot(+m[1] - ((c.x + 1) / 2) * r.width, +m[2] - ((1 - c.y) / 2) * r.height)) : -1; }, id);
  await set("pick", "crankcase"); await settle(400); const fo = [await offOf("crankcase")]; await press("lab"); await settle(300); fo.push(await offOf("crankcase")); await press("lab"); await settle(300); fo.push(await offOf("crankcase"));
  await set("pick", "wing"); await settle(200); await press("lab"); await settle(200); const wl = await ev(() => { const l = document.querySelector("#v3d .vlabel"); return [!document.querySelector("#v3d .vcard").hidden, getComputedStyle(l).display !== "none" && l.textContent.includes("الجناح")]; }); await press("reset"); await settle(700);
  ok(fo.every((d) => d >= 0 && d < 40) && wl.join() === "false,false", `${name}: the crankcase chosen, the engine lab opened and closed: its label stays on it (${fo} px); the wing chosen, then the lab: its card and label go with it (${wl})`);
  // a part of several pieces apart (the grips of both control wheels, the bolts of both wings): the name stands on the piece the camera went to, never between them
  const pc = []; for (const id of ["control_wheel_grip", "wing_attach_bolt", "gear_leg_bolt"]) { await set("pick", id); await settle(400); pc.push(await ev((id) => { const v = __v3d, g = v.parts[id]; v.stats(); g.updateWorldMatrix(true, false); const c = g.userData.at.clone().applyMatrix4(g.matrixWorld).project(v.camera), r = v.renderer.domElement.getBoundingClientRect(), l = document.querySelector("#v3d .vlabel"), m = /translate\(([-\d.]+)px/.exec(l.style.transform);
    return m && getComputedStyle(l).display !== "none" ? Math.round(Math.abs(+m[1] - ((c.x + 1) / 2) * r.width)) : -1; }, id)); }
  await press("reset"); await settle(700); ok(pc.every((d) => d >= 0 && d < 30), `${name}: a part of several pieces has its name on the piece in view (${pc} px beside it)`);
  const engPos = () => ev(() => __v3d.parts.engine_io360.position.toArray().map((x) => +x.toFixed(2)));
  await press("lab"); await set("pick", "engine_io360"); await settle(300); await pg.click('#v3d .vcard [data-c="lift"]'); await settle(300); const lf1 = await engPos(); await pg.click('#v3d .vcard [data-c="lift"]'); await settle(300); const lf2 = await engPos(); await press("reset"); await settle(700);
  const lfd = Math.hypot(lf1[0], lf1[1] - 1.2, lf1[2]);
  ok(lfd > 0.05 && lfd < 1.5 && lf2.join() === "0,1.2,0", `${name}: «فكّ القطعة» on the engine in the lab lifts it from the lab's place and puts it back there (${lf1} then ${lf2})`);
  // the cut view (the picture boards): what sits on the skin goes with the skin where the plane takes it away. The beacon on the fin stayed as an orange dot
  // in the air at 80 %, the tail light, the antennas and the seams beside it. A mesh named for a skin piece, drawn wholly on the removed side, must be clipped
  await press("cut"); const SKIN = ["beacon", "tail_light", "nav_light_l", "nav_light_r", "strobes", "landing_lights", "antennas_body", "elt_whip", "gps_antenna", "fuselage_seams", "door_seams", "air_inlets", "stall_warning_inlet"], cutOut = [];
  for (const at of [20, 50, 80]) { await ev((at) => { const e = document.querySelector("#v3d .vcut"); e.value = String(at); e.dispatchEvent(new Event("input", { bubbles: true })); }, at); await settle(200);
    cutOut.push(await ev(([at, SKIN]) => { const V = __v3d, W = V.camera.position.constructor, w = new W(), out = { at, seen: 0, left: [] }; let plane = null;
      V.scene.traverse((o) => { if (!plane && o.isMesh && o.material.clippingPlanes && o.material.clippingPlanes.length) plane = o.material.clippingPlanes[0]; }); if (!plane) return { at, noPlane: true };
      const drawn = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }; V.scene.updateMatrixWorld(true);
      V.scene.traverse((o) => { if (!o.isMesh || !SKIN.includes(o.name) || !drawn(o)) return; out.seen++; if ((o.material.clippingPlanes || []).includes(plane)) return;
        const p = o.geometry.attributes.position; let most = -Infinity; for (let i = 0; i < p.count; i++) most = Math.max(most, plane.distanceToPoint(w.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)));
        if (most < 0) out.left.push(o.name); });
      return out; }, [at, SKIN])); }
  await press("cut"); await settle(200); R.cut = cutOut;
  ok(cutOut.every((c) => !c.noPlane && c.seen >= 10 && c.left.length === 0), `${name}: the cut view at 20/50/80 % takes the lights, antennas and seams on the skin with the skin (${cutOut.map((c) => `${c.at}%: ${c.seen} seen, left ${c.left.join("/") || "none"}`).join("; ")})`);
  // the standard views frame the whole aircraft between the stage's edges and the tool bar (the picture boards: on a phone the side view cut off the nose and
  // the tail, the top view the wing tips): every drawn vertex of the aircraft, projected, lies inside the stage and above the bar
  const frames = [];
  for (const vw of ["general", "front", "side", "top"]) { await set("view", vw); await settle(300);
    frames.push(await ev((vw) => { const V = __v3d, cam = V.camera, cr = V.renderer.domElement.getBoundingClientRect(), bar = document.querySelector("#v3d .vbar").getBoundingClientRect(), w = new cam.position.constructor();
      let root = V.parts.fuselage; while (root.parent && root.parent !== V.scene) root = root.parent; V.scene.updateMatrixWorld(true); cam.updateMatrixWorld(true);
      const drawn = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }; const b = [Infinity, -Infinity, Infinity, -Infinity];
      root.traverse((o) => { if (!o.isMesh || o.userData.fx || !drawn(o)) return; const p = o.geometry.attributes.position, st = Math.max(1, Math.floor(p.count / 400));
        for (let i = 0; i < p.count; i += st) { w.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(cam); const x = cr.left + ((w.x + 1) / 2) * cr.width, y = cr.top + ((1 - w.y) / 2) * cr.height;
          b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); } });
      const out = [Math.round(cr.left - b[0]), Math.round(b[1] - cr.right), Math.round(cr.top - b[2]), Math.round(b[3] - bar.top)];   // how far past the left, right, top edge and the bar top (≤ 0 is inside)
      return { view: vw, out, ok: out.every((d) => d <= 1) }; }, vw)); }
  await press("reset"); await settle(700); R.framing = frames;
  ok(frames.every((f) => f.ok), `${name}: the general, front, side and top views show the whole aircraft inside the stage and above the tool bar (px past left/right/top/bar: ${frames.map((f) => `${f.view} ${f.out.join("/")}`).join("; ")})`);
  const strays = await ev(async () => { const v = __v3d, P = v.parts, w = (ms) => new Promise((o) => setTimeout(o, ms)), out = [], iso = () => document.querySelector('#v3d .vcard [data-c="iso"]');
    const partOf = (o) => { for (let x = o; x; x = x.parent) if (x.userData.part_id) return x.userData.twin ? P[x.userData.part_id] : x; return null; }, under = (a, g) => { for (let x = a; x; x = x.parent) if (x === g) return true; return false; };
    const drawn = (o) => { if (!o.layers.isEnabled(0)) return false; for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
    for (const id of Object.keys(P)) { v.select(id); await w(20); iso().click(); await w(20); const s = new Set(); v.scene.traverse((o) => { if (!o.isMesh || !drawn(o)) return; const own = partOf(o); if (own && own.userData.part_id !== id && !under(own, P[id])) s.add(id + ":" + own.userData.part_id); }); out.push(...s); iso()?.click(); v.select(null); await w(10); }
    let off = 0; v.scene.traverse((o) => { if (o.isMesh && !o.layers.isEnabled(0)) off++; }); if (off) out.push(off + " shapes left off the drawn layer"); return out; });
  await press("reset"); await settle(700);
  ok(strays.length === 0, `${name}: none of the ${CAT.length} parts shown alone has a shape of another part drawn beside it, and all are drawn again after (${strays.slice(0, 6).join(", ")})`);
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
if (REST) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" }), pg = await ctx.newPage(), errs = []; pg.on("pageerror", (e) => errs.push(e.message));
  await pg.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  await pg.goto(base + "/c172/?parts=wing#viewer"); await pg.waitForFunction("window.__v3d", null, { timeout: 90000 }); await pg.waitForTimeout(700);
  const c = await pg.evaluate(() => { const c = document.querySelector("#v3d .vcard"); return c.hidden ? null : c.querySelector("a.btn").getAttribute("href"); });
  report.deepLink = { url: "/c172/?parts=wing", card: c }; ok(c && c.includes("/parts/wing/") && !errs.length, `the link ?parts=wing opens the wing's card (${c}; ${errs.join(" | ")})`); await ctx.close(); }
// the graphics context taken away on a phone (the picture boards: the browser's white picture with a broken-image face and nothing said): the canvas is
// hidden, a line in Arabic says what happened and a button loads the page again; when the context comes back the picture is there again by itself
if (REST) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, reducedMotion: "reduce" }), pg = await ctx.newPage(), errs = []; pg.on("pageerror", (e) => errs.push(e.message));
  await pg.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  await pg.goto(base + "/c172/#viewer"); await pg.waitForFunction("window.__v3d", null, { timeout: 90000 }); await pg.waitForTimeout(1200);
  const lostUI = () => pg.evaluate(() => { const box = document.querySelector("#v3d .vlost"), c = __v3d.renderer.domElement, s = document.querySelector("#v3d .vstage").getBoundingClientRect(), btn = box && box.querySelector("button");
    const r = box && !box.hidden ? box.getBoundingClientRect() : null, br = btn && r ? btn.getBoundingClientRect() : null;
    return { shown: !!r, text: box ? box.textContent.trim() : "", canvas: getComputedStyle(c).visibility, covers: !!r && Math.abs(r.width - s.width) < 1 && Math.abs(r.height - s.height) < 1, button: br ? [Math.round(br.width), Math.round(br.height), btn.textContent] : null, top: r ? document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2)?.closest(".vlost") === box : false }; });
  const l0 = await lostUI(); await pg.evaluate(() => { window.__lc = __v3d.renderer.getContext().getExtension("WEBGL_lose_context"); __lc.loseContext(); }); await pg.waitForTimeout(400); const l1 = await lostUI();
  await pg.evaluate(() => __lc.restoreContext()); await pg.waitForTimeout(900); const l2 = await lostUI();
  report.lost = { before: l0, lost: l1, back: l2 };
  ok(!l0.shown && l0.canvas === "visible" && l1.shown && l1.covers && l1.top && l1.canvas === "hidden" && /المتصفح/.test(l1.text) && l1.button && l1.button[0] >= 44 && l1.button[1] >= 44 && /أعد/.test(l1.button[2]) && !l2.shown && l2.canvas === "visible" && !errs.length,
    `phone: the graphics context taken away hides the canvas behind a line in Arabic and a «أعد» button of 44 px or more, gone again when the context is back (${JSON.stringify({ l0: [l0.shown, l0.canvas], l1: [l1.shown, l1.covers, l1.top, l1.canvas, l1.button], l2: [l2.shown, l2.canvas] })}; ${errs.join(" | ")})`);
  await ctx.close(); }
// motion on (every context above asks for reduced motion, which hid these from the checks until the review)
if (REST) { const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }), pg = await ctx.newPage(), noise = []; pg.on("pageerror", (e) => noise.push("pageerror: " + e.message)); pg.on("console", (m) => { if (/error|warning/.test(m.type()) && !KNOWN.some((k) => k.test(m.text()))) noise.push(m.type() + ": " + m.text().slice(0, 200)); });
  await pg.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  // counts, for each display frame, how many times each callback asked for by requestAnimationFrame ran
  await pg.addInitScript(() => { const R = window.requestAnimationFrame.bind(window), a = (window.__raf = { ticks: [], t: -1 }); window.requestAnimationFrame = (f) => R((t) => { if (a.t !== t) { a.t = t; a.ticks.push({}); if (a.ticks.length > 600) a.ticks.shift(); } const o = a.ticks[a.ticks.length - 1], k = f.name || "anon"; o[k] = (o[k] || 0) + 1; return f(t); }); });
  const ev = (f, a) => pg.evaluate(f, a), settle = (ms) => pg.waitForTimeout(ms), press = (a) => ev((a) => document.querySelector(`#v3d .vbar [data-a="${a}"]`).click(), a);
  await pg.goto(base + "/c172/#viewer"); await pg.waitForFunction("window.__v3d", null, { timeout: 90000 }); await settle(2000);   // the opening turn is on: the loop is awake
  const loop = await ev(() => { const T = __raf.ticks.slice(-30); let most = 0; for (const x of T) for (const n of Object.values(x)) most = Math.max(most, n); return { frames: T.length, most, awake: __v3d.state().awake }; });
  ok(loop.awake && loop.frames >= 5 && loop.most === 1, `motion on: while the picture turns, each display frame runs the draw loop once (${JSON.stringify(loop)})`);
  await ev(() => { location.hash = "#parts=seats_rails,magnetos"; }); await settle(1300);
  const link = await ev(() => { const g = __v3d.parts.magnetos; for (let q = g; q; q = q.parent) if (!q.visible) return false; return !document.querySelector("#v3d .vcard").hidden; });
  ok(link, "motion on: a lesson link whose second part is inside the engine opens the inside view (the magnetos show, the card is open)");
  const pose = () => ev(() => { const P = __v3d.parts, o = [P.crankshaft.rotation.x, P.camshaft.rotation.x]; for (const id of ["piston_rings", "connecting_rod"]) P[id].children.forEach((m) => o.push(m.position.z, m.rotation.y)); return o.map((x) => x.toFixed(5)).join(); });
  const p0 = await pose(); await press("lab"); await settle(1500); const p1 = await pose(); await press("lab"); await settle(1200); const p2 = await pose();
  ok(p1 !== p0 && p2 === p0, "motion on: the engine's moving parts turn in the lab and are back as built when it closes");
  // what the fourth look found, with motion on: a lesson link that opens taken apart frames the parts where they end up, the label on the first; and the
  // engine lifted in the lab while the lab closes ends in its place in the aircraft
  await ev(() => { location.hash = "#parts=engine_io360,propeller&mode=explode"; }); await settle(1600);
  const xl = await ev(() => { const v = __v3d, V = v.camera.position.constructor; v.stats(); const at = (id) => new V(...v.box(v.parts[id]).center).project(v.camera), r = v.renderer.domElement.getBoundingClientRect(), c = at("engine_io360"), m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(document.querySelector("#v3d .vlabel").style.transform), inView = (p) => Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1;
    return { off: m ? Math.round(Math.hypot(+m[1] - ((c.x + 1) / 2) * r.width, +m[2] - ((1 - c.y) / 2) * r.height)) : -1, engine: inView(c), prop: inView(at("propeller")) }; });
  await ev(() => history.replaceState(null, "", location.pathname + "#viewer")); await press("reset"); await settle(1500);
  ok(xl.off >= 0 && xl.off < 40 && xl.engine && xl.prop, `motion on: a lesson link «engine, propeller» taken apart: once apart, the label sits on the engine and both are in the picture (${JSON.stringify(xl)})`);
  await press("lab"); await settle(1500); await ev(() => { const e = document.querySelector('#v3d select[data-s="pick"]'); e.value = "engine_io360"; e.dispatchEvent(new Event("change", { bubbles: true })); }); await settle(1500);
  await ev(() => document.querySelector('#v3d .vcard [data-c="lift"]').click()); await settle(120); await press("lab"); await settle(1500);
  const lh = await ev(() => { const g = __v3d.parts.engine_io360; return +g.position.distanceTo(g.userData.base).toFixed(3); }); await press("reset"); await settle(1500);
  ok(lh === 0, `motion on: the engine lifted in the lab, and the lab closed during the lift: the engine ends in its place in the aircraft (${lh} m from it)`);
  await press("reset"); await pg.waitForFunction("!__v3d.shade.ao || !__v3d.shade.ao.pending", null, { timeout: 120000 }); await settle(9000);   // the opening turn has ended: the picture stands still
  // the picture, small (32 x 20): drawn and copied in the same task. Compared with a little room: the camera's easing may still move it by less than a pixel
  const thumb = () => ev(() => { const v = __v3d; v.stats(); const c = document.createElement("canvas"); c.width = 32; c.height = 20; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(v.renderer.domElement, 0, 0, 32, 20); return [...x.getImageData(0, 0, 32, 20).data]; });
  const before = await thumb(), env0 = await ev(() => __v3d.scene.environment.uuid);
  await ev(() => { window.__lc = __v3d.renderer.getContext().getExtension("WEBGL_lose_context"); window.__lc.loseContext(); }); await settle(500); await ev(() => window.__lc.restoreContext()); await settle(800);
  await pg.waitForFunction("!__v3d.shade.ao || !__v3d.shade.ao.pending", null, { timeout: 120000 }); await settle(1500);
  const back = await ev((env0) => ({ lost: __v3d.renderer.getContext().isContextLost(), newEnv: __v3d.scene.environment.uuid !== env0, frames: __v3d.renderer.info.render.frame }), env0);   // frames: pictures drawn since the context came back, with nobody touching the page
  const after = await thumb(), worst = Math.max(...before.map((x, i) => Math.abs(x - after[i])));
  ok(!back.lost && back.newEnv && back.frames > 0 && worst <= 10, `motion on: after the graphics context is taken away and given back, the viewer draws by itself and the picture is the same as before (${JSON.stringify(back)}, largest difference ${worst} of 255)`);
  // the same, taken apart (the baked shade stays off on separated parts) and in the engine lab (the shadow on the ground is the aircraft's once it closes)
  const lose = async (bake) => { await ev(() => __lc.loseContext()); await settle(500); await ev(() => __lc.restoreContext()); await settle(800); if (bake) await pg.waitForFunction("!__v3d.shade.ao || !__v3d.shade.ao.pending", null, { timeout: 120000 }); };   // the bake waits while the lab is open
  const aoK = () => ev(() => { const k = new Set(); __v3d.scene.traverse((m) => { if (m.isMesh && m.material.aoMap) k.add(m.material.aoMapIntensity); }); return [...k].join(); });
  const shadowSum = () => ev(() => { const v = __v3d, t = v.shade.shadowTarget, buf = new Uint8Array(t.width * t.height * 4); v.renderer.readRenderTargetPixels(t, 0, 0, t.width, t.height, buf); let s = 0; for (const x of buf) s += x; return +(s / (t.width * t.height)).toFixed(2); });
  await press("explode"); await settle(1000); await lose(true); const ao1 = await aoK(); await press("explode"); await settle(1000); const ao2 = await aoK();
  const sh0 = await shadowSum(); await press("lab"); await settle(1200); await lose(false); await press("lab"); await settle(1200); const sh1 = await shadowSum();
  ok(ao1 === "0" && ao2 === "1" && sh0 > 1 && Math.abs(sh1 - sh0) <= sh0 * 0.003, `motion on: the context lost while taken apart keeps the baked shade off the separated parts (${ao1}, back together ${ao2}), and lost in the engine lab leaves the aircraft's shadow on the ground (${sh0} / ${sh1})`);
  ok(noise.length === 0, `motion on: no console error or warning (${noise.slice(0, 4).join(" | ")})`); await ctx.close(); }
const OUT = path.join(ROOT, "docs/cessna-3d-check.json"); if (ONLY) { const old = JSON.parse(fs.readFileSync(OUT, "utf8")); report.sizes = { ...old.sizes, ...report.sizes }; for (const k of Object.keys(old)) if (report[k] == null) report[k] = old[k]; }
fs.writeFileSync(OUT, JSON.stringify({ generated_by: "npm run check:cessna3d", note: "software GL in an automated browser: these are counts, not speed on a real phone", ...report }, null, 1) + "\n");
await b.close(); srv.close(); console.log(bad ? `check:cessna3d FAILED (${bad} of ${checks})` : `check:cessna3d OK: ${checks} checks`); process.exit(bad ? 1 : 0);
