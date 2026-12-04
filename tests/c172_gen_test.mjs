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
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url"; import { createRequire } from "node:module";
import { TARGETS, generate } from "../tools/legacy/c172_gen.mjs";
import LEAK from "./lib/leak.cjs";
const require = createRequire(import.meta.url), acorn = require("acorn");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let fails = 0, n = 0; const ok = (c, what) => { n++; if (!c) { fails++; console.log("FAIL", what); } else console.log("ok  ", what); };
const PAID_FIELDS = ["objectives_ar", "choices_ar", "explain_ar", "description_ar", "location_ar", "inspection_ar", "pilot_notes_ar"];
const READS_PAID = new Set([]);   // generated files that render paid content (they read L.objectives_ar…, never hold a value): none yet
const FORBID = [[/<script/i, "<script"], [/<\/script/i, "</script"], [/<!--/, "<!--"], [/^\s*-->/m, "a line starting -->"], [/\bimport\s*\(/, "import("],
  [/نسخة المراجعة/, "«نسخة المراجعة»"], [/href="atlas\.html"/, 'href="atlas.html"'], [/index\.html#E/, "index.html#E"], [/#part-/, "#part-"]];
const es2018 = (code) => { try { acorn.parse(code, { ecmaVersion: 2018, sourceType: "script" }); return ""; } catch (e) { return e.message; } };

// ---- 1, 2: fresh, listed, in the page
const man = fs.readFileSync(path.join(ROOT, "src/manifest.txt"), "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
const onDisk = fs.readdirSync(path.join(ROOT, "src/js")).filter((f) => f.endsWith(".gen.js")).map((f) => "src/js/" + f).sort();
const files = Object.values(TARGETS).map((t) => t.file).sort();
ok(JSON.stringify(onDisk) === JSON.stringify(files), `every src/js/*.gen.js has a generator target, and every target's file exists (${files.join(", ")})`);
const PAGE = path.join(ROOT, "dist/aircraft-atlas.html"), html = fs.existsSync(PAGE) ? fs.readFileSync(PAGE, "utf8") : "";
const code = {};
for (const [name, t] of Object.entries(TARGETS)) {
  const f = t.file, now = fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), "utf8") : ""; code[f] = now;
  ok(now && now === (await generate(name)), `${f}: fresh (equals a new build of --target ${name}; else run node tools/legacy/c172_gen.mjs)`);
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
    for (const [id, g] of Object.entries(M.parts)) { const b = new THREE.Box3(); g.traverse((m) => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); });
      geo[id] = { center: r2(b.getCenter(new THREE.Vector3())), size: r2(b.getSize(new THREE.Vector3())), explode: g.userData.explode }; }
    return JSON.stringify({ rev: THREE.REVISION, parts: Object.keys(M.parts).length, meshes, tris, geo, sys: Object.keys(C7M.SYS).length, cyl: C7M.CYL.length }); })()`, ctx);
  const R = JSON.parse(r);
  ok(R.rev === "128" && R.parts === 100 && R.meshes === 117 && R.tris === 28214 && R.sys === 13 && R.cyl === 4, `three r${R.rev}: C7M.buildC172() gives ${R.parts} parts, ${R.meshes} meshes, ${R.tris} triangles (100 / 117 / 28,214), SYS ${R.sys}, CYL ${R.cyl}`);
  const J = JSON.parse(fs.readFileSync(path.join(ROOT, "content/c172/model-nodes.json"), "utf8")).geometry, diff = [];
  for (const id of new Set([...Object.keys(J), ...Object.keys(R.geo)])) { const a = R.geo[id], b = J[id];
    if (!a || !b) { diff.push(id + (a ? " not in model-nodes.json" : " not built")); continue; }
    if (["center", "size"].some((k) => a[k].some((x, i) => Math.abs(x - b[k][i]) > 0.011)) || JSON.stringify(a.explode) !== JSON.stringify(b.explode)) diff.push(id); }
  ok(Object.keys(J).length === 100 && !diff.length, `on r128 every part's box (0.01 m) and explode equal content/c172/model-nodes.json, the /c172/ viewer on r187 (else run npm run check:3d) ${diff.slice(0, 5).join(", ")}`); }

console.log(fails ? `C172 GEN FAILED: ${fails} of ${n}` : `C172 GEN OK: ${n} checks`); process.exit(fails ? 1 : 0);
