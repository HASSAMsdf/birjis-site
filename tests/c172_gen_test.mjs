// node tests/c172_gen_test.mjs — the generated Cessna 172 files of the legacy app (tools/legacy/c172_gen.mjs → src/js/*.gen.js), run by
// check.sh after the build. No browser:
//  1. fresh: every committed .gen.js equals a new build of its target, and every .gen.js in src/js has a target
//  2. each is listed once in src/manifest.txt, before 190 (the boot), and dist/aircraft-atlas.html holds it as it is now
//  3. each parses as a classic script at ES2018 (acorn), and so does the final <script> of dist/aircraft-atlas.html that holds them (and
//     of dist/site/index.html when built): one newer construct (?. ?? catch{}) in it would stop the WHOLE app (A380, 747, 737) on
//     older phones
//  4. no forbidden strings: <script, </script, <!--, a line starting -->, import(, the review copy's markers (its name, href="atlas.html",
//     index.html#E, #part-), the private review payload's name and a paid field as an object key (tests/lib/leak.cjs, the decoder
//     included); a file that does not render paid content (all but READS_PAID) holds no paid field name at all
//  5. a vm WITHOUT three.js (it did not load: the no-3D path, 190-p4s~start.js): every generated file runs, in manifest order, no throw
//  6. a vm with node_modules/three (r128, the app's): C7M.buildC172() gives 100 parts, 117 meshes and 28,214 triangles, and every part's
//     box and explode equal content/c172/model-nodes.json (measured by check:3d in the /c172/ viewer on three r187)
//  7. C7D (the public data, --target data) holds only what it may: its fields, no paid field name anywhere; the catalog, source and
//     group texts exactly as in content/; every number that is not geometry (camera, explode, the 2D views) is a facts-map entry
//     (a spec value or a written-out {{fact:key}} in a part's function, both from VERIFIED facts); the tours = tours.js with their
//     English; the free lessons = the server's
//  8. C7R (the same file) renders exactly as the ESM site/v2/render.mjs: lessonBody, inline and factText give the same HTML for three
//     lessons; with the Claude copies' context (no diagram files) a lesson has no <img>
//  9. the cockpit (--target cockpit, BIRJIS_CK172): makes no request (no fetch(, no /api/), holds none of the paid mode sentences of
//     content/c172/cockpit-modes.json (the field names only as reads, READS_PAID), keeps Arabic as UTF-8, carries base.css with :host
//     in place of :root, and runs nothing at load: BIRJIS_CK172.mount exists, the cockpit code is evaluated on the first mount only
// 10. the flight data (--target flight, 161b-x_fly_c172.gen.js, AMENDMENTS B1): every numeric literal of the file sits inside a v of
//     FPH_PROV.c172 (the installer code holds none); each entry is formula / solve / sourced / shared with inputs and formula text; with
//     161-p8p.js run first (no three.js) the installer puts the c172 entries in place, each equal to its v (tests/fly_phys_test.js checks
//     the tables, the display rule and the physics with the real files); on a copy of the files it reads, each broken input (a deleted
//     or downgraded fact, a fact without its D1 record) makes the generator throw with its reason (B1: no silent fallback)
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath, pathToFileURL } from "node:url"; import { createRequire } from "node:module";
import { TARGETS, generate, SPEC_ROWS, TOUR_EN, loadTours, cockpitModeSentences } from "../tools/legacy/c172_gen.mjs";
import { lessonBody, inline, factText, PLACE_APPROX, PLACE_APPROX_WHY } from "../site/v2/render.mjs";
import { loadFacts, loadGlossary, freeLessonIds } from "../tools/pages/paid.mjs";
import LEAK from "./lib/leak.cjs";
const require = createRequire(import.meta.url), acorn = require("acorn"), CNT = require("./lib/counts.cjs");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let fails = 0, n = 0; const ok = (c, what) => { n++; if (!c) { fails++; console.log("FAIL", what); } else console.log("ok  ", what); };
const PAID_FIELDS = LEAK.PAID_FIELDS;   // the paid fields and their English siblings (tests/lib/leak.cjs; *_ar's last six and *_en's: content/c172/cockpit-modes.json)
// generated files that render paid content (they read L.objectives_ar…, never hold a value): the data file carries C7R (render.mjs),
// the cockpit file reads the mode texts it is given (s.step_ar, T.sim_intro_ar, x.effect_ar…). A paid field as an object key stays
// forbidden in them too (4), C7D itself, the data, is checked for paid field names in 7, and the cockpit for the mode sentences in 9.
const READS_PAID = new Set(["src/js/186h-x_c172_data.gen.js", "src/js/186i-x_c172_ck.gen.js"]);
const FORBID = [[/<script/i, "<script"], [/<\/script/i, "</script"], [/<!--/, "<!--"], [/^\s*-->/m, "a line starting -->"], [/\bimport\s*\(/, "import("],
  [/نسخة المراجعة/, "«نسخة المراجعة»"], [/href="atlas\.html"/, 'href="atlas.html"'], [/index\.html#E/, "index.html#E"], [/#part-/, "#part-"]];
const es2018 = (code) => { try { acorn.parse(code, { ecmaVersion: 2018, sourceType: "script" }); return ""; } catch (e) { return e.message; } };

// ---- 1, 2: fresh, listed, in the page
const man = fs.readFileSync(path.join(ROOT, "src/manifest.txt"), "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
const OTHER = ["src/js/000-visible~lessons.gen.js"];   // written and checked by tools/legacy/lesson_class.mjs (the first step of check.sh)
const onDisk = fs.readdirSync(path.join(ROOT, "src/js")).filter((f) => f.endsWith(".gen.js")).map((f) => "src/js/" + f).filter((f) => !OTHER.includes(f)).sort();
const files = Object.values(TARGETS).filter((t) => !t.module).map((t) => t.file).sort();
ok(JSON.stringify(onDisk) === JSON.stringify(files), `every src/js/*.gen.js but the lesson classes' has a generator target, and every target's file exists (${files.join(", ")})`);
const PAGE = path.join(ROOT, "dist/aircraft-atlas.html"), html = fs.existsSync(PAGE) ? fs.readFileSync(PAGE, "utf8") : "";
const code = {};
for (const [name, t] of Object.entries(TARGETS)) {
  const f = t.file, now = fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), "utf8") : ""; code[f] = now;
  ok(now && now === (await generate(name)), `${f}: fresh (equals a new build of --target ${name}; else run node tools/legacy/c172_gen.mjs)`);
  if (t.module) continue;   // a module of site/v2 (the outlines the motions draw): no piece of the page
  const at = man.indexOf(f.replace(/^src\//, ""));
  ok(at >= 0 && man.lastIndexOf(f.replace(/^src\//, "")) === at && at < man.indexOf("js/190-p4s~start.js"), `${f}: listed once in src/manifest.txt, before the boot (190)`);
  ok(html.includes(now), `${f}: dist/aircraft-atlas.html holds it as it is now (else run ./build.sh)`);
  // ---- 3, 4: classic ES2018, forbidden strings
  const perr = es2018(now); ok(!perr, `${f}: parses as a classic script at ES2018 ${perr}`);
  const bad = FORBID.filter(([re]) => re.test(now)).map(([, w]) => w), trips = LEAK.tripHits(now), names = READS_PAID.has(f) ? [] : PAID_FIELDS.filter((p) => now.includes(p));
  ok(!bad.length && !trips.length && !names.length, `${f}: no forbidden string (</script <script <!-- --> import( review markers, review payload, paid field) ${[...bad, ...trips, ...names].join(" | ")}`);
}
// ---- 3: the page's one script, generated files included
const lastScript = (h) => { const s = h.lastIndexOf("<script>") + 8, e = h.indexOf("</script>", s); return s >= 8 && e > s ? h.slice(s, e) : ""; };
{ const main = lastScript(html), perr = main ? es2018(main) : "no script";
  ok(!perr, `dist/aircraft-atlas.html: its final <script> (${Math.round(main.length / 1024)} KB) parses as a classic script at ES2018 ${perr}`);
  const SITE = path.join(ROOT, "dist/site/index.html");   // the website's copy of it (legacy_split rewrote literals in it), when built
  if (fs.existsSync(SITE)) { const sm = lastScript(fs.readFileSync(SITE, "utf8")), serr = sm ? es2018(sm) : "no script"; ok(!serr, `dist/site/index.html: its final <script> parses at ES2018 too ${serr}`); }
  ok(html.length > 0 && Buffer.byteLength(html) < 12e6, `dist/aircraft-atlas.html is ${(Buffer.byteLength(html) / 1e6).toFixed(2)} MB (< 12 MB)`); }

// ---- 3: the motions wait in the page as texts: the player (C7MO_SRC) and one a scene (C7MO_SC); the scripts inside are held to the same rules
{ const f = TARGETS.motion.file, ctx = vm.createContext({ console }); vm.runInContext(code[f], ctx); const src = vm.runInContext("typeof C7MO_SRC==='string'?C7MO_SRC:''", ctx), SC = JSON.parse(vm.runInContext("JSON.stringify(C7MO_SC)", ctx)), ids = Object.keys(SC);
  const wrong = [["the player", src], ...Object.entries(SC)].map(([n, t]) => { const perr = t ? es2018(t) : "no text", bad = [...FORBID.filter(([re]) => re.test(t)).map(([, w]) => w), ...LEAK.tripHits(t), ...PAID_FIELDS.filter((p) => t.includes(p))]; return perr || bad.length ? `${n}: ${perr} ${bad.join(" | ")}` : ""; }).filter(Boolean);
  ok(!wrong.length, `${f}: the ${ids.length + 1} scripts inside its texts parse at ES2018 and hold no forbidden string ${wrong.slice(0, 4).join("; ")}`);
  vm.runInContext(src, ctx); ok(vm.runInContext("typeof C7MO==='object'&&typeof C7MO.mountAll==='function'&&Object.keys(C7MO.SCENES).length===0", ctx), `${f}: the player starts without any scene`);
  for (const i of ids) vm.runInContext(SC[i], ctx); const got = JSON.parse(vm.runInContext("JSON.stringify(Object.entries(C7MO.SCENES).filter(([i,s])=>s.id===i&&typeof (s.draw||s.over||s.view||s.pose)==='function').map(([i])=>i))", ctx));
  ok(ids.length > 5 && got.length === ids.length, `${f}: each text adds its own scene (${got.length} of ${ids.length})`); }

// ---- 5: no three.js at all
const ordered = man.filter((m) => files.includes("src/" + m)).map((m) => "src/" + m);
{ const ctx = vm.createContext({ console }); let err = "";
  try { for (const f of ordered) vm.runInContext(code[f], ctx, { filename: f }); } catch (e) { err = String(e).slice(0, 200); }
  ok(!err && vm.runInContext("typeof C7M==='object'&&typeof C7M.buildC172==='function'&&typeof THREE==='undefined'", ctx), `without three.js every generated file runs (the no-3D path still boots) ${err}`); }

// ---- 6: the app's three r128 builds the same model as the /c172/ viewer
{ const ctx = { console }; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "node_modules/three/build/three.min.js"), "utf8"), ctx);
  for (const f of ordered) vm.runInContext(code[f], ctx, { filename: f });
  const r = vm.runInContext(`(() => { const M = C7M.buildC172(); M.root.updateMatrixWorld(true); let meshes = 0, tris = 0; M.root.traverse((o) => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    const v = new THREE.Vector3(), r2 = (x) => [x.x, x.y, x.z].map((k) => Math.round(k * 100) / 100), geo = {};
    for (const [id, g] of Object.entries(M.parts)) { const b = new THREE.Box3(); (function own(m) { if (m !== g && m.userData.detail !== undefined) return;   /* a small part that hangs on it is a part of its own (main.js ownBox) */ if (m.isMesh) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); } m.children.forEach(own); })(g);
      geo[id] = { center: r2(b.getCenter(new THREE.Vector3())), size: r2(b.getSize(new THREE.Vector3())), explode: g.userData.explode }; }
    const base = (() => { const Q = C7M.buildC172({ detail: false }); let m = 0, t = 0; Q.root.traverse((o) => { if (o.isMesh) { m++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return [Object.keys(Q.parts).length, m, t]; })();
    const heavy = Object.entries(M.parts).filter(([, g]) => g.userData.detail !== undefined).filter(([, g]) => { let t = 0; for (const o of g.children) if (o.isMesh) t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; return t > 1500 || t < 1 || !(g.userData.explode || []).some((x) => Math.abs(x) > 0.02) || !(g.userData.focus && g.userData.focus.every(Number.isFinite)); }).map(([id]) => id);
    return JSON.stringify({ base, heavy, rev: THREE.REVISION, parts: Object.keys(M.parts).length, meshes, tris, geo, sys: Object.keys(C7M.SYS).length, cyl: C7M.CYL.length }); })()`, ctx);
  const R = JSON.parse(r);
  ok(R.rev === "128" && R.parts === CNT.PARTS && R.sys === 13 && R.cyl === 4, `three r${R.rev}: C7M.buildC172() gives ${R.parts} parts (the catalog has ${CNT.PARTS}), ${R.meshes} meshes, ${R.tris} triangles, SYS ${R.sys}, CYL ${R.cyl}`);
  { const { POINTS } = await import(pathToFileURL(path.join(ROOT, "sim/walkaround.js")).href); ctx.PTS = JSON.stringify(POINTS);   // a part that moves on the model must not leave its point of the flight page's walk-around behind
    const lost = JSON.parse(vm.runInContext(`(() => { const Q = C7M.buildC172({ detail: false }), v = new THREE.Vector3(), out = []; Q.root.updateMatrixWorld(true); for (const p of JSON.parse(PTS)) { const a = Object.values(p).find((x) => x && x.node); let node = null, c = 0; Q.root.traverse((o) => { if (!node && o.name === a.node) node = o; }); const b = a.box; if (node) node.traverse((m) => { const q = m.isMesh && m.geometry.attributes.position; for (let i = 0; q && i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld); if (!b || (v.x >= b[0][0] && v.y >= b[0][1] && v.z >= b[0][2] && v.x <= b[1][0] && v.y <= b[1][1] && v.z <= b[1][2])) c++; } }); if (!c) out.push(p.id); } return JSON.stringify(out); })()`, ctx));
    ok(POINTS.length === 25 && !lost.length, `each of the ${POINTS.length} walk-around points of the flight page finds its place on the model ${lost.join(" ")}`); }
  ok(R.base.join() === "100,140,39223", `without the small parts (site/v2/viewer/parts/; the flight page's outside view) it is the aircraft it always was: ${R.base.join(" / ")} (100 parts / 140 meshes / 39,223 triangles)`);
  ok(R.heavy.length === 0, `no small part is heavier than 1,500 triangles, and each has a take-apart move and a close-up: ${R.heavy.join(", ") || "none"}`);
  const J = JSON.parse(fs.readFileSync(path.join(ROOT, "content/c172/model-nodes.json"), "utf8")).geometry, diff = [];
  for (const id of new Set([...Object.keys(J), ...Object.keys(R.geo)])) { const a = R.geo[id], b = J[id];
    if (!a || !b) { diff.push(id + (a ? " not in model-nodes.json" : " not built")); continue; }
    if (["center", "size"].some((k) => a[k].some((x, i) => Math.abs(x - b[k][i]) > 0.011)) || JSON.stringify(a.explode) !== JSON.stringify(b.explode)) diff.push(id); }
  ok(Object.keys(J).length === CNT.PARTS && !diff.length, `on r128 every part's box (0.01 m) and explode equal content/c172/model-nodes.json, the /c172/ viewer on r187 (else run npm run check:3d) ${diff.slice(0, 5).join(", ")}`); }

// ---- 7, 8: the data file (C7D + C7R), when that target exists
const DATA = TARGETS.data && TARGETS.data.file;
if (DATA) {
  const ctx = vm.createContext({ console }); vm.runInContext(code[DATA], ctx, { filename: DATA });
  const D = JSON.parse(vm.runInContext("JSON.stringify(C7D)", ctx)), C7R = vm.runInContext("C7R", ctx);
  const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8")), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const PC = rd("content/catalog/parts.json").parts, CAT = [...rd("content/catalog/engineer.json"), ...rd("content/catalog/pilot.json")], SRC = rd("content/sources.json");
  const FL = loadFacts(), FM = Object.fromEntries(FL.map((f) => [f.key, f])), free = freeLessonIds();
  // fields, and no paid field name in the data at all (as a key or anywhere in its text)
  const KEYS = ["parts", "groups", "lessons", "modules", "sources", "facts", "specs", "diagrams", "views", "hotspots", "tours", "hotspots_en"], json = JSON.stringify(D);
  ok(same(Object.keys(D), KEYS), `C7D has exactly its public fields (${Object.keys(D).join(", ")})`);
  const paidIn = [...PAID_FIELDS, "summary_ar", "materials_ar", "fasteners_ar", "claim_ar", "q_ar", "a_ar", "summary_en", "materials_en", "fasteners_en", "q_en", "a_en"].filter((k) => new RegExp("\\b" + k + "\\b").test(json)) /* a whole name: a fact called …_a_end is not the field a_en */, FIELDS = new Set([...KEYS, "value", "unit", "value_en", "unit_en", "status", "source_id", "title", "title_en", "url", "license", "plan", "side", "w", "h", "gy", "r", "s"]), odd = [];
  const keysOf = (v, p) => { if (Array.isArray(v)) return v.forEach((x) => keysOf(x, p)); if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { if (!/^(facts|sources|groups|modules|hotspots|hotspots_en)$/.test(p) && !FIELDS.has(k)) odd.push(k); keysOf(x, k); } };
  keysOf(D, ""); ok(!paidIn.length && !odd.length && !LEAK.hitsIn(json).length, `C7D holds no paid field name and no field but its own (${[...paidIn, ...odd].slice(0, 6).join(", ")})`);
  // the texts exactly as content/ has them (the catalog is the fixed contract; these may hold the digits of a title such as «172»)
  ok(D.parts.length === CNT.PARTS && D.parts.every((r, i) => same(r.slice(0, 5), [PC[i].id, PC[i].name_ar, PC[i].name_en, PC[i].ata, PC[i].group]) && r[6] === !!PC[i].schematic && typeof r[5] === "boolean"),
    "C7D.parts: every part in catalog order, id / names / ATA / group / schematic as content/catalog/parts.json, internal from the model");
  ok(same(D.groups, Object.fromEntries(PC.map((c) => [c.group, c.group_title_ar]))) && same(D.modules, Object.fromEntries(CAT.map((c) => [c.module, c.module_title_ar]))), "C7D.groups and C7D.modules = the catalog's titles");
  ok(D.lessons.length === CNT.LESSONS && D.lessons.every((r, i) => same(r, [CAT[i].id, CAT[i].track, CAT[i].module, CAT[i].title_ar, CAT[i].title_en, free.has(CAT[i].id)])),
    "C7D.lessons: every catalog row (id, track, module, titles) in catalog order");
  ok(D.lessons.filter((r) => r[5]).length === free.size && free.size === 0, `C7D.lessons: free = the server's own rule, no lesson without a code (${free.size})`);
  { const H = rd("content/c172/cockpit.json").hotspots; ok(same(D.hotspots, Object.fromEntries(H.map((h) => [h.id, h.name_ar]))) && Object.keys(D.hotspots).length === H.length, `C7D.hotspots = the cockpit hotspots' Arabic names (${Object.keys(D.hotspots).length})`);
    ok(same(D.hotspots_en, Object.fromEntries(H.map((h) => [h.id, h.name_en]))), `C7D.hotspots_en = their English names (${Object.keys(D.hotspots_en).length})`); }
  ok(same(D.sources, Object.fromEntries(SRC.map((s) => [s.id, { title: s.title, url: s.url, license: s.license, ...(s.title_en ? { title_en: s.title_en } : {}) }]))) && SRC.filter((s) => /[\u0600-\u06FF]/.test(s.title)).every((s) => s.title_en && !/[\u0600-\u06FF]/.test(s.title_en)),
    "C7D.sources = content/sources.json (title, url, license), as site-data.js publishes them; every Arabic title has its English (title_en) for the app's English mode");
  ok(same(D.facts, Object.fromEntries(FL.map((f) => [f.key, { value: f.value, unit: f.unit, ...(f.value_en != null ? { value_en: f.value_en } : {}), ...(f.unit_en != null ? { unit_en: f.unit_en } : {}), status: f.status, source_id: f.source_id }]))),
    `C7D.facts = content/facts + facts.d (${Object.keys(D.facts).length}: value, unit, their English where a fact has it, status, source)`);
  // every number that is not geometry is a facts-map entry: a JSON number only in the geometry or the facts map; a digit in a text only
  // in the catalog/source texts above, or written out from a verified fact (spec values, {{fact:key}} in a function)
  const stray = [], GEOM = /^(views|parts\.\d+\.(8|9)|facts)(\.|$)/, VERBATIM = /^(parts\.\d+\.[0-4]|groups|modules|lessons\.\d+\.[0-4]|sources|diagrams|specs\.\d+\.[23]|hotspots|hotspots_en|tours\.\d+\.([1-3]|5\.\d+\.1))(\.|$)/;   /* a tour's lesson id, titles («IO-360») and catalog part ids */
  const walk = (v, p) => { if (GEOM.test(p)) return; if (Array.isArray(v)) return v.forEach((x, i) => walk(x, p ? `${p}.${i}` : String(i))); if (v && typeof v === "object") return Object.entries(v).forEach(([k, x]) => walk(x, p ? `${p}.${k}` : k));
    if (typeof v === "number") stray.push(`${p}=${v}`); else if (typeof v === "string" && /\d/.test(v) && !VERBATIM.test(p) && !/^parts\.\d+\.(7|10)$|^specs\.\d+\.1$/.test(p)) stray.push(`${p}=«${v.slice(0, 40)}»`); };
  walk(D, ""); ok(!stray.length, `C7D: no number outside the geometry, the facts map and the catalog texts ${stray.slice(0, 4).join(" | ")}`);
  const fnBad = D.parts.filter((r) => { const P = rd(`content/c172/parts/${r[0]}.json`), src = String(P.function_ar || ""), keys = [...src.matchAll(/\{\{fact:([a-z0-9_.]+)\}\}/g)].map((m) => m[1]);
    return /\d/.test(src.replace(/\{\{fact:[^}]+\}\}/g, "")) || keys.some((k) => !FM[k] || FM[k].status !== "verified") || r[7] !== src.replace(/\{\{fact:([a-z0-9_.]+)\}\}/g, (_, k) => factText(FM[k])); }).map((r) => r[0]);
  ok(!fnBad.length, `C7D.parts: each function = the part card's function_ar, its numbers only {{fact:key}} of verified facts, written out as factText ${fnBad.slice(0, 5).join(", ")}`);
  // its English (public, as function_ar is): the card's function_en written out the same way, "" while the card has none, never Arabic
  const fnEn = D.parts.filter((r) => { const P = rd(`content/c172/parts/${r[0]}.json`), src = String(P.function_en || "");
    return r.length !== 12 || /[\u0600-\u06FF]/.test(r[10]) || r[10] !== src.replace(/\{\{fact:([a-z0-9_.]+)\}\}/g, (_, k) => factText(FM[k])); }).map((r) => r[0]);
  ok(!fnEn.length, `C7D.parts: each row has the card's function_en written out as factText ("" without one; ${D.parts.filter((r) => r[10]).length} have it) ${fnEn.slice(0, 5).join(", ")}`);
  // the mark «الموقع تقريبي»: the card's own flag in every row, at least one card has it, and the app says it in the website's words
  { const apx = D.parts.filter((r) => { const P = rd(`content/c172/parts/${r[0]}.json`); return typeof r[11] !== "boolean" || r[11] !== (P.place_approx === true); }).map((r) => r[0]), n = D.parts.filter((r) => r[11]).length, J = fs.readFileSync(path.join(ROOT, "src/js/186j-x_c172_ac.js"), "utf8");
    ok(!apx.length && n > 0 && J.includes(`apx:["${PLACE_APPROX}",`) && J.includes(`apxW:["${PLACE_APPROX_WHY}",`), `C7D.parts: place_approx as the part card has it (${n} parts are marked), and the app's mark has the website's words ${apx.slice(0, 5).join(", ")}`); }
  const camBad = D.parts.filter((r) => { const P = rd(`content/c172/parts/${r[0]}.json`); return !same(r[8], [P.camera.pos, P.camera.target]) || !same(r[9], P.explode); }).map((r) => r[0]);
  ok(!camBad.length, `C7D.parts: camera and explode = the part card's (numbers only) ${camBad.slice(0, 5).join(", ")}`);
  const specBad = D.specs.filter((r, i) => { const f = FM[r[3]], S = f && SRC.find((s) => s.id === f.source_id);
    return !f || f.status !== "verified" || r[3] !== SPEC_ROWS[i][0] || r[1] !== factText(f) || /\d/.test(r[0] + r[4]) || r[2] !== (f.loc ? `${S.title}، ${f.loc}` : S.title); }).map((r) => r[3]);
  ok(D.specs.length === SPEC_ROWS.length && D.specs.length >= 20 && !specBad.length, `C7D.specs: ${D.specs.length} rows, each a VERIFIED fact written out as factText with its source, labels without numbers ${specBad.join(", ")}`);
  // the 2D views: every part once in each, on its layer, inside the frame (the numbered hundred and the nose wheel's fairing are always drawn: c172_gen LONE; the others are a list of their own)
  for (const v of ["plan", "side"]) { const V = D.views[v], ids = V.r.map((r) => r[0]), inF = V.r.every((r) => r.slice(2).every((s) => s.split(" ").length >= 3 && s.split(" ").every((q) => { const [x, y] = q.split(",").map(Number); return x >= 0 && x <= V.w && y >= 0 && y <= V.h; })));
    const big = PC.filter((c) => c.no <= 100 || c.id === "nose_wheel_fairing").length, sm = (V.s || []).map((r) => r[0]), smF = (V.s || []).every((r) => r.length > 1 && r.slice(1).every((s) => s.split(" ").length >= 3 && s.split(" ").every((q) => { const [x, y] = q.split(",").map(Number); return x >= 0 && x <= V.w && y >= 0 && y <= V.h; })));
    ok(sm.length === CNT.PARTS - big && new Set([...ids, ...sm]).size === CNT.PARTS && smF, `C7D.views.${v}: the ${sm.length} small parts in a list of their own, each with its outlines inside the frame`);
    ok(ids.length === big && new Set(ids).size === big && V.r.every((r) => r[1] === (D.parts.find((p) => p[0] === r[0])[5] ? "int" : "ext")) && inF, `C7D.views.${v}: the ${ids.length} parts once each, on their layer (ext/int), each outline inside the ${V.w}×${V.h} frame`); }
  // the guided tours: site/v2/viewer/tours.js as it is, each with its English (TOUR_EN), its parts and lesson in the catalog, a known
  // mode, no digit in a step text and no Arabic in the English
  { const T = await loadTours(), pid = new Set(PC.map((c) => c.id)), lid = new Set(CAT.map((c) => c.id)), AR = /[\u0600-\u06FF]/;
    const want = T.map((t) => [t.id, t.lesson, t.title, TOUR_EN[t.id].title, t.flow ? "flow" : t.lab ? "lab" : "", t.steps.map((st, i) => [st.mode, st.parts, st.text, TOUR_EN[t.id].steps[i]])]);
    const tBad = D.tours.filter((t) => !lid.has(t[1]) || !t[3] || AR.test(t[3]) || !t[5].length || t[5].some((st) => !/^(normal|lab|system:[a-z]+)$/.test(st[0]) || !st[1].length || st[1].some((p) => !pid.has(p)) || /\d/.test(st[2] + st[3]) || !st[3] || AR.test(st[3]))).map((t) => t[0]);
    ok(same(D.tours, want) && D.tours.length === 5 && !tBad.length, `C7D.tours = site/v2/viewer/tours.js with TOUR_EN (${D.tours.length} tours, ${D.tours.reduce((a, t) => a + t[5].length, 0)} steps): catalog parts and lessons, known modes, English for every text, no digit in a step ${tBad.join(", ")}`); }
  // 8: C7R = render.mjs
  const PCN = Object.fromEntries(PC.map((p) => [p.id, p.name_ar])), GL = Object.fromEntries(loadGlossary().map((g) => [g.id, g]));
  const ctxOf = (diagrams, asset) => ({ facts: FM, glossary: GL, sources: D.sources, diagrams, asset, partName: (p) => PCN[p] });
  for (const id of ["E001", "P010", "P076"]) { const t = id[0] === "E" ? "engineer" : "pilot", L = rd(`content/c172/lessons/${t}/${id}.json`);
    const site = ctxOf(new Set(L.body.filter((b) => b.type === "diagram").map((b) => b.diagram)), "/v2/0123456789/"), claude = ctxOf(new Set(), "");
    const a = lessonBody(L, site), b = C7R.lessonBody(L, site), c = C7R.lessonBody(L, claude);
    ok(a === b && a.length > 2000 && c === lessonBody(L, claude) && !/<img/.test(c) && (!/"diagram"/.test(JSON.stringify(L.body)) || /<img/.test(a)), `C7R.lessonBody(${id}) = render.mjs lessonBody (${a.length} chars); with the Claude copies' context no <img>`); }
  // lessonParts: the app shows every piece but the quiz (it draws its own button quiz); lessonBody is the pieces joined, in LESSON_PARTS order
  { const L = rd("content/c172/lessons/engineer/E002.json"), cx = ctxOf(new Set(), ""), P = C7R.lessonParts(L, cx), K = Array.from(C7R.LESSON_PARTS || []);
    ok(K.join() === "objectives,body,terms,quiz,review,sources,disclaimer" && K.map((k) => P[k]).join("\n") === lessonBody(L, cx) && /<fieldset/.test(P.quiz) && K.filter((k) => k !== "quiz").every((k) => !/<fieldset|quizf/.test(P[k])) && /disclaimer/.test(P.disclaimer),
      "C7R.lessonParts(E002): seven pieces in LESSON_PARTS order, joined = lessonBody; only the quiz piece holds the v2 quiz form"); }
  const texts = D.parts.slice(0, 20).map((r) => r[7]).concat(["{{fact:speed.vne}} و{{fact:load.normal_neg_flaps_up}} و{{fact:speed.rotate_normal}} و{{fact:no.such}}"]);
  ok(texts.every((t) => C7R.inline(t, FM) === inline(t, FM)) && Object.values(FM).every((f) => C7R.factText(f) === factText(f)), "C7R.inline and C7R.factText = render.mjs (a verified, a negative, a needs_review and a missing fact)");
  // a year (a unitless whole number 1900–2100: nxi.since, cockpit.aoa_since, …) keeps its four digits («2017», it read «2,017»); every
  // other number keeps its grouping («2,700 RPM», a unitless count, a decimal)
  { const yrs = Object.entries(FM).filter(([, f]) => !f.unit && Number.isInteger(f.value) && f.value >= 1900 && f.value <= 2100), out = yrs.map(([k, f]) => [k, factText(f), C7R.factText(f)]);
    const other = [[{ value: 2700, unit: "RPM" }, "2,700 RPM"], [{ value: 18000, unit: "ft MSL" }, "18,000 ft MSL"], [{ value: 4, unit: "" }, "4"], [{ value: 12500, unit: "" }, "12,500"], [{ value: 1013.2, unit: "hPa" }, "1,013.2 hPa"], [{ value: -2, unit: "°" }, "−2°"], [{ value: "2019 أو 2020", unit: "" }, "2019 أو 2020"]];
    ok(yrs.length >= 5 && ["nxi.since", "cockpit.aoa_since", "cockpit.gi275_after", "cockpit.light_switch_since", "audio.newer_style_approx"].every((k) => FM[k] && yrs.some(([y]) => y === k)) && out.every(([, a, b]) => /^(19|20|21)\d\d$/.test(a) && a === b) && other.every(([f, w]) => factText(f) === w && C7R.factText(f) === w),
      `factText: the ${yrs.length} year facts keep their four digits (${out.map(([k, a]) => k + "=" + a).join(", ")}); other numbers keep their grouping`);
    const e1 = C7R.lessonBody(rd("content/c172/lessons/engineer/E001.json"), ctxOf(new Set(), ""));
    ok(/data-k="nxi\.since"[^>]*>2017<\/bdi>/.test(e1) && yrs.every(([k]) => !new RegExp(`data-k="${k.replace(/\./g, "\\.")}"[^>]*>\\d,\\d{3}<`).test(e1)), "E001 shows the year nxi.since as «2017», not «2,017»"); }
  // a fact whose value is words (esp.introduced «2019 أو 2020», cited by P034's English) reads its value_en in an English text, its Arabic
  // value in an Arabic one; the app's data carries value_en (an English sentence printed «since 2019 أو 2020» once the fact is verified)
  { const f = { value: "2019 أو 2020", unit: "", value_en: "2019 or 2020", status: "verified", source_id: "CAP172S" }, F1 = { "esp.introduced": f }, t = "since {{fact:esp.introduced}}";
    const en = [inline(t, F1, true), C7R.inline(t, F1, true)], ar = [inline(t, F1), C7R.inline(t, F1)];
    ok(en.every((h) => />2019 or 2020<\/bdi>/.test(h) && !/[؀-ۿ]/.test(h)) && ar.every((h) => />2019 أو 2020<\/bdi>/.test(h)) && FM["esp.introduced"]?.value_en === "2019 or 2020" && C7R.factText({ value: 3, unit: "قدم", unit_en: "ft" }, true) === "3 ft",
      `factText in English: a worded value reads its value_en (render.mjs and C7R), Arabic keeps the value, the app's facts carry it ${JSON.stringify([en[0], ar[0]])}`); }
}

// ---- 9: the cockpit file (BIRJIS_CK172), when that target exists
const CKF = TARGETS.cockpit && TARGETS.cockpit.file;
if (CKF) {
  const c = code[CKF], sent = cockpitModeSentences(), inC = sent.filter((x) => c.includes(x));
  ok(sent.length >= 25 && !inC.length, `${CKF}: none of the ${sent.length} paid mode sentences of content/c172/cockpit-modes.json ${inC.slice(0, 2).join(" | ")}`);
  ok(!/\bfetch\s*\(/.test(c) && !c.includes("/api/") && !/XMLHttpRequest|sendBeacon/.test(c), `${CKF}: makes no request (no fetch(, no /api/, no XMLHttpRequest)`);
  const css = (c.match(/:host\{--bg:/g) || []).length;
  ok(css === 1 && !/:root\b/.test(c) && c.includes(":host{display:block;") && c.includes(".cockpit-app[data-theme=light]") && c.includes("استكشاف") && !/\\u06[0-9a-f]{2}/i.test(c),
    `${CKF}: base.css inside with :host for :root (no :root left), the light theme tokens, Arabic kept as UTF-8 (no \\u06xx escapes)`);
  const ctx = vm.createContext({ console }); vm.runInContext(c, ctx, { filename: CKF });
  ok(vm.runInContext("typeof BIRJIS_CK172==='object'&&typeof BIRJIS_CK172.mount==='function'&&typeof C7CK==='undefined'&&typeof mountCockpit==='undefined'", ctx), `${CKF}: defines BIRJIS_CK172.mount only, and evaluates the cockpit on the first mount (nothing else at load)`);
}

// ---- 10: the flight file (FPH_PROV), when that target exists
const FLF = TARGETS.flight && TARGETS.flight.file;
if (FLF) {
  const c = code[FLF], ast = acorn.parse(c, { ecmaVersion: 2018, sourceType: "script", ranges: true });
  // the value node of each entry's v inside `var FPH_PROV={c172:{…}}`, then every numeric literal must lie in one of them
  const decl = ast.body.find((s) => s.type === "VariableDeclaration" && s.declarations[0].id.name === "FPH_PROV"), key = (p) => p.key.name || p.key.value;
  const c172 = decl && decl.declarations[0].init.properties.find((p) => key(p) === "c172"), vs = [];
  if (c172) for (const e of c172.value.properties) for (const p of e.value.properties) if (key(p) === "v") vs.push(p.value.range);
  const lits = [], walk = (nd) => { if (!nd || typeof nd.type !== "string") return; if (nd.type === "Literal" && (typeof nd.value === "number" || typeof nd.value === "bigint")) lits.push(nd);
    for (const k of Object.keys(nd)) { const v = nd[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === "string") walk(v); } };
  walk(ast);
  const outside = lits.filter((l) => !vs.some(([a, b]) => l.range[0] >= a && l.range[1] <= b));
  ok(c172 && vs.length >= 50 && lits.length >= vs.length && !outside.length, `${FLF}: all ${lits.length} numeric literals are inside the v of an FPH_PROV.c172 entry (${vs.length}); none in the code (B1) ${outside.slice(0, 3).map((l) => c.slice(l.range[0] - 30, l.range[1] + 5)).join(" | ")}`);
  const ctx = vm.createContext({ console }); vm.runInContext(fs.readFileSync(path.join(ROOT, "src/js/161-p8p.js"), "utf8"), ctx); vm.runInContext(c, ctx, { filename: FLF });
  const R = JSON.parse(vm.runInContext("JSON.stringify({P:FPH_PROV.c172,AC:FPH_AC.c172,FU:FPH_FUEL.c172,M0:FPH_M0.c172,CE:FPH_CEIL.c172,three:typeof THREE})", ctx)), T = { FPH_AC: R.AC, FPH_FUEL: R.FU, FPH_M0: R.M0, FPH_CEIL: R.CE };
  const KINDS = ["formula", "solve", "sourced", "shared"], FM = Object.fromEntries(loadFacts().map((f) => [f.key, f]));
  const badE = Object.entries(R.P).filter(([, e]) => !KINDS.includes(e.kind) || !Array.isArray(e.in) || !(typeof e.f === "string" && e.f.length > 3) || !("v" in e) || (e.kind === "solve" && !e.to)
    || e.in.some((i) => !/^(fact|prov|shared|code|model|unit):/.test(i) || (i.startsWith("fact:") && !FM[i.slice(5)]) || (i.startsWith("prov:") && !R.P[i.slice(5)]))).map(([k]) => k);
  ok(!badE.length, `${FLF}: each FPH_PROV.c172 entry has a kind (formula / solve / sourced / shared), its inputs (existing facts and entries), formula text and v; solve entries say what they reproduce ${badE.slice(0, 4).join(", ")}`);
  const val = (p) => { const [t, , ...rest] = p.split("."); return rest.reduce((o, k) => (o == null ? undefined : o[k]), T[t]); };
  const wrong = Object.keys(R.P).filter((p) => /^FPH_(AC|FUEL|M0)\.c172\.|^FPH_CEIL\.c172$/.test(p)).filter((p) => JSON.stringify(p === "FPH_CEIL.c172" ? R.CE : val(p)) !== JSON.stringify(R.P[p].v));
  ok(R.three === "undefined" && R.AC.name && R.AC.flaps.length === 4 && !wrong.length, `${FLF}: after 161-p8p.js, without three.js, the installer puts FPH_AC/FPH_FUEL/FPH_M0/FPH_CEIL.c172 in place, each value its v ${wrong.slice(0, 4).join(", ")}`);

  // B1: a missing or wrong input makes the generator FAIL (no silent fallback). A copy of exactly the files --target flight reads, in a
  // temporary directory, changed one way at a time; each change must throw with its reason, and the unchanged copy builds the same file
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "c7gen-")), READS = ["tools/legacy/c172_gen.mjs", "tools/pages/paid.mjs", "tools/motion/pack.mjs", "site/v2/motion", "netlify/lib/paid_summary.mjs", "site/v2/render.mjs",
    "content/facts", "content/facts.d", "content/sources.json", "content/c172/model-nodes.json", "data/c172s-training-values.json", "docs/factcheck/flight-facts.md", "src/manifest.txt", "src/js/161-p8p.js", "src/js/123-x_fly_deck~fe.js"];
  try {
    for (const f of READS) fs.cpSync(path.join(ROOT, f), path.join(TMP, f), { recursive: true });
    fs.symlinkSync(path.join(ROOT, "node_modules"), path.join(TMP, "node_modules"));
    const G = await import(pathToFileURL(path.join(TMP, "tools/legacy/c172_gen.mjs")).href), J = (f) => JSON.parse(fs.readFileSync(path.join(TMP, f), "utf8"));
    const same = (await G.generate("flight")) === code[FLF];
    // [what, file, change of its text, the reason the error must give]
    const json = (f, fn) => [f, () => { const a = J(f); fn(a); return JSON.stringify(a, null, 1); }];
    const D1 = "docs/factcheck/flight-facts.md", noRow = (k) => fs.readFileSync(path.join(ROOT, D1), "utf8").replace(new RegExp("^\\| `" + k.replace(/\./g, "\\.") + "` \\|.*\\n", "m"), "");
    const back = (k) => [...json("content/facts/c172s.json", (a) => { a.find((x) => x.key === k).status = "needs_review"; }), k];   // the third: the key whose row goes from the report as well
    const MUT = [
      ["a calibration row deleted (asi.kcas_flaps10_40)", ...json("content/facts/c172s.json", (a) => a.splice(a.findIndex((x) => x.key === "asi.kcas_flaps10_40"), 1)), /asi\.kcas_flaps10_40: listed in docs\/factcheck\/flight-facts\.md .*no longer a fact/],
      ["a sourced input deleted (dim.wingspan)", ...json("content/facts/c172s.json", (a) => a.splice(a.findIndex((x) => x.key === "dim.wingspan"), 1)), /dim\.wingspan: listed in .*no longer a fact/],
      ["a verified input deleted (speed.best_glide)", ...json("content/facts/c172s.json", (a) => a.splice(a.findIndex((x) => x.key === "speed.best_glide"), 1)), /fact speed\.best_glide is missing/],
      ["a verified input downgraded (speed.vne → needs_review)", ...json("content/facts/c172s.json", (a) => { a.find((x) => x.key === "speed.vne").status = "needs_review"; }), /speed\.vne is needs_review; this value needs a verified fact/],
      ["an outside sourced key whose own note says it was typed from memory again (glide.nm_per_1000ft)", ...json("content/facts/c172s.json", (a) => { const e = a.find((x) => x.key === "glide.nm_per_1000ft"); e.status = "needs_review"; e.note += "؛ من الذاكرة"; }), /glide\.nm_per_1000ft: its own loc or note still marks it unread/],
      ["an outside sourced key back to needs_review, without its row in the D1 «already exist» table (pattern.altitude_typical)", ...back("pattern.altitude_typical"), /pattern\.altitude_typical has no row \(with the page read\)/],
      ["a flight fact back to needs_review, without its D1 record (perf.roc_sl's row removed from the report)", ...back("perf.roc_sl"), /perf\.roc_sl is needs_review, not in the D1 record/],
    ];
    const res = [];
    for (const M of MUT) { const [what, f, change] = M, why = M[M.length - 1], row = M.length > 4 && M[3], keep = fs.readFileSync(path.join(TMP, f), "utf8"), rep = fs.readFileSync(path.join(TMP, D1), "utf8"); fs.writeFileSync(path.join(TMP, f), change()); if (row) fs.writeFileSync(path.join(TMP, D1), noRow(row));
      let err = null; try { await G.generate("flight"); } catch (e) { err = e.message; } fs.writeFileSync(path.join(TMP, f), keep); fs.writeFileSync(path.join(TMP, D1), rep);
      if (!err || !why.test(err)) res.push(`${what}: ${err ? "wrong reason: " + err.slice(0, 120) : "no error (silent change)"}`); }
    ok(same && !res.length, `${FLF}: the generator fails with its reason on each of ${MUT.length} broken inputs (${MUT.map((m) => m[0]).join("; ")}); the unchanged copy builds the committed file ${same ? "" : "(the copy built a different file)"} ${res.join(" | ")}`);
  } finally { fs.rmSync(TMP, { recursive: true, force: true }); }
}

console.log(fails ? `C172 GEN FAILED: ${fails} of ${n}` : `C172 GEN OK: ${n} checks`); process.exit(fails ? 1 : 0);
