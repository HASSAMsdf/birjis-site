#!/usr/bin/env node
// Generates the Cessna 172 files of the legacy app (src/js/*.gen.js, listed in src/manifest.txt). build.sh stays cat-only: it
// concatenates them into the ONE classic <script> of dist/aircraft-atlas.html, which feeds every copy (dist/site, dist/app,
// dist/review). The files are committed, so re-run this after editing what a target is built from:
//   node tools/legacy/c172_gen.mjs                  writes every target
//   node tools/legacy/c172_gen.mjs --target model   writes one target
//   node tools/legacy/c172_gen.mjs --check          rebuilds in memory and fails if a committed file differs (check.sh)
// Targets:
//   model  src/js/186g-x_c172_model.gen.js  from site/v2/viewer/model.js (the /c172/ viewer's own model, unchanged): C7M =
//          {buildC172, SYS, CYL} as an IIFE on the app's global three r128. "three" resolves to that global ({} when three.js
//          did not load: the file then only defines C7M, so the no-3D path still boots), and three's BufferGeometryUtils to a merge of
//          the non-indexed position + normal geometries that model.js merge() hands over (r128's global build has none).
//   data   src/js/186h-x_c172_data.gen.js   C7D, the PUBLIC Cessna data (no lesson body, no part card text), and C7R, the namespace
//          of site/v2/render.mjs (esc, factText, inline, block, DISCLAIMER, lessonParts, LESSON_PARTS, lessonBody, safeNext) as an IIFE: the same renderer the
//          /c172/ pages use, for the lesson bodies and part cards the app gets per copy (website: /api/lesson/1 and /api/part/1; the
//          private review copy: review_book.mjs; the public link: never). Built from content/catalog/*.json, content/c172/parts/*.json
//          (function_ar, camera, explode only), content/facts + facts.d, content/sources.json, site/v2/viewer/model.js (built here on
//          three r128 for the 2D views) and site/v2/render.mjs. C7D fields (arrays keep the page small):
//            parts    [id, name_ar, name_en, ata, group, internal, schematic, function_ar, [camera pos, camera target], explode],
//                     catalog order; function_ar with every {{fact:key}} written out as render.mjs factText does (verified facts only)
//            groups   {A: group_title_ar, …}      modules {E1: module_title_ar, …}
//            lessons  [id, track, module, title_ar, title_en, free], catalog order (engineer then pilot); free = the first lesson of
//                     each module (paid.mjs freeLessonIds, the server's own rule)
//            sources  {id: {title, url, license}} (as site-data.js publishes them)
//            facts    {key: {value, unit, status, source_id}} (facts + facts.d, as paid.mjs loadFacts merges them)
//            specs    [label_ar, value, source, fact key, label_en]: the spec tab, from VERIFIED facts only (value = factText)
//            diagrams the lesson diagram ids that exist as files (site/v2/diagrams, none today). The asset base differs per copy: the
//                     website serves them under its hashed /v2/<hash>/ (build.mjs), the Claude copies have no files, so they render
//                     with an empty diagrams set and show render.mjs's «مخطط قيد الإعداد» placeholder, never a broken <img>
//            views    the 2D drawings for the no-3D path and the thumbnails (views("c172"), which cannot build the model without
//                     three.js): plan {w,h,r} (nose up, right wing right) and side {w,h,gy,r} (nose left, ground at gy), the same
//                     400×400 / 400×176 frames as the airliners' planView/sideView. r = [id, "ext"|"int", "x,y x,y …", …] per part
//            hotspots {id: name_ar}: the cockpit hotspots' names (content/c172/cockpit.json, public: the cockpit bundle has them too), so
//                     a lesson's «اعرض في القمرة» link names the instruments it lights (render.mjs ctx.hotspotName), not their ids
//                     (its whole subtree), parts biggest first: one outline per piece (shapes(): the two tanks, the three fairings and each
//                     cable run apart, a bent run cut into straighter lengths, overlapping solids joined), largest first
//          No glossary: content/glossary.json is not published on the website (no file, page or bundle of dist/site holds it), so the
//          lesson's terms come with the lesson (content.mjs already returns them; the review payload carries them in C5).
//   cockpit src/js/186i-x_c172_ck.gen.js  BIRJIS_CK172 = {mount(host, opts)}: the /c172/cockpit/ page's own cockpit (site/v2/cockpit/
//          embed.js mountCockpit, with instruments.js and content/c172/cockpit.json) for the app's Cockpit tab (186k-x_c172_cockpit.js).
//          mount attaches an open shadow root to host (the app's .card, .tabs and .hs rules would break the panel in the light DOM) and
//          puts site/v2/base.css in it (minified, :root → :host, plus :host{display:block}), then a <div class="cockpit-app" dir="rtl"
//          lang="ar"> (the cockpit is Arabic, also in the app's English mode; the panel inside stays dir="ltr"), and returns
//          mountCockpit's handle (its unmount() also empties the shadow root). The cockpit code is evaluated on the first mount, not
//          when the page's script loads: a browser that cannot run it loses the Cessna cockpit only (the glue then says so in one line).
//          No fetch( and no /api/ in it: the texts of check, sim and fail (paid, content/c172/cockpit-modes.json) come through
//          opts.loadModes, which the glue gives per copy; none of their sentences may be in this file (checked here and in the test).
// Every output is built with esbuild target es2018 (the app's one script parses at ES2018 today; ?. ?? and catch{} are lowered, so
// older phones keep the whole app), charset utf8 (Arabic stays readable for the leak probes) and is checked here, and again in
// tests/c172_gen_test.mjs, for strings that would break the page or leak: </script, <script, <!--, a line starting -->, import(,
// the review copy's markers and a paid field used as an object key.
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { factText } from "../../site/v2/render.mjs";
import { loadFacts, freeLessonIds } from "../pages/paid.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));

// three -> the page's global r128; BufferGeometryUtils -> a merge that r128 can run (both are virtual modules, no files)
const THREE_GLOBAL = 'module.exports=(typeof THREE!=="undefined"&&THREE)||{};';
const BGU_R128 = `import * as THREE from "three";
export function mergeGeometries(gs) { let n = 0;
  for (const g of gs) { if (g.index || Object.keys(g.attributes).some((k) => k !== "position" && k !== "normal")) throw new Error("C7M merge: non-indexed position + normal only"); n += g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.BufferAttribute(P, 3)); m.setAttribute("normal", new THREE.BufferAttribute(N, 3)); return m; }`;
const r128 = { name: "c7-r128", setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: "three", namespace: "c7shim" }));
  b.onResolve({ filter: /\/BufferGeometryUtils\.js$/ }, () => ({ path: "bgu", namespace: "c7shim" }));
  b.onLoad({ filter: /^three$/, namespace: "c7shim" }, () => ({ contents: THREE_GLOBAL, loader: "js" }));
  b.onLoad({ filter: /^bgu$/, namespace: "c7shim" }, () => ({ contents: BGU_R128, loader: "js", resolveDir: ROOT })); } };

// one IIFE named <globalName> from an ESM entry (contents), with the shared settings; returns the minified code
async function iife(globalName, contents, plugins = []) {
  const r = await esbuild.build({ stdin: { contents, resolveDir: ROOT, sourcefile: globalName + "-entry.js", loader: "js" }, absWorkingDir: ROOT,
    bundle: true, write: false, format: "iife", globalName, minify: true, target: ["es2018"], charset: "utf8", legalComments: "none", plugins, logLevel: "silent" });
  return r.outputFiles[0].text;
}
const header = (target, from, what) => `/* ---------- Cessna 172: ${what} (GENERATED, do not edit) ----------\n   Made by tools/legacy/c172_gen.mjs --target ${target} from ${from}. After editing that, run: node tools/legacy/c172_gen.mjs\n   (check.sh runs it with --check; tests/c172_gen_test.mjs checks the result). */\n`;

const modelCode = async () => header("model", "site/v2/viewer/model.js", "the v2 model on the app's three r128 (prefix C7M)")
  + await iife("C7M", 'export { buildC172, SYS, CYL } from "./site/v2/viewer/model.js";', [r128]);

// ---------- data: C7D (public) + C7R (render.mjs)
// the spec tab: [fact key, label_ar, label_en]; every key must be a VERIFIED fact (else the generator fails), labels hold no number
export const SPEC_ROWS = [
  ["engine.model", "المحرك", "Engine"], ["engine.power", "قدرة المحرك", "Engine power"], ["engine.power_rpm", "دورات المحرك عند القدرة القصوى", "Engine speed at rated power"],
  ["engine.cylinders", "عدد الأسطوانات", "Cylinders"], ["engine.displacement", "سعة الأسطوانات", "Displacement"],
  ["prop.blades", "عدد شفرات المروحة", "Propeller blades"], ["prop.diameter", "قطر المروحة", "Propeller diameter"],
  ["fuel.total", "سعة الوقود الكلية", "Total fuel capacity"], ["fuel.usable", "الوقود القابل للاستعمال", "Usable fuel"], ["oil.total", "سعة الزيت الكلية", "Total oil capacity"],
  ["weight.max_takeoff_landing", "الوزن الأقصى للإقلاع والهبوط", "Maximum takeoff and landing weight"], ["weight.ramp", "الوزن الأقصى على الأرض", "Maximum ramp weight"],
  ["loading.wing", "حمل الجناح", "Wing loading"], ["loading.power", "حمل القدرة", "Power loading"],
  ["speed.vne", "السرعة التي لا تُتجاوز أبداً (VNE)", "Never-exceed speed (VNE)"], ["speed.vno", "أقصى سرعة إنشائية للطيران العادي (VNO)", "Maximum structural cruising speed (VNO)"],
  ["speed.va_2550", "سرعة المناورة بالوزن الأقصى (VA)", "Maneuvering speed at maximum weight (VA)"],
  ["speed.vx_sl", "أفضل زاوية صعود عند مستوى سطح البحر (VX)", "Best angle of climb at sea level (VX)"], ["speed.vy_sl", "أفضل معدل صعود عند مستوى سطح البحر (VY)", "Best rate of climb at sea level (VY)"],
  ["speed.best_glide", "أفضل سرعة انزلاق", "Best glide speed"], ["wind.max_demo_xwind", "أقصى ريح جانبية مُثبتة", "Maximum demonstrated crosswind"],
  ["load.normal_pos_flaps_up", "معامل الحمل الموجب الأقصى، الفئة العادية (القلّابات مرفوعة)", "Positive load limit, normal category (flaps up)"],
  ["load.normal_neg_flaps_up", "معامل الحمل السالب الأقصى، الفئة العادية (القلّابات مرفوعة)", "Negative load limit, normal category (flaps up)"],
  ["flaps.settings", "درجات القلّابات", "Flap settings"], ["elec.system", "النظام الكهربائي", "Electrical system"]];
// the model, built here on three r128 by the very C7M code the app runs: every part's vertices in world space (its whole subtree)
async function modelPoints() {
  const ctx = { console }; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "node_modules/three/build/three.min.js"), "utf8"), ctx);
  vm.runInContext(await modelCode(), ctx);
  // per part: its pieces, each the triangles (x,y,z ×3, world space) of one connected run of a mesh (triangles that share a vertex
  // position): merged geometries keep their separate solids apart (the two fuel tanks, the four cable runs, the three fairings)
  return vm.runInContext(`(() => { const M = C7M.buildC172(); M.root.updateMatrixWorld(true); const v = new THREE.Vector3(), out = {};
    for (const [id, g] of Object.entries(M.parts)) { const pieces = []; g.traverse((m) => { if (!m.isMesh) return;
      const p = m.geometry.attributes.position, ix = m.geometry.index, nt = ix ? ix.count : p.count, at = (t) => (ix ? ix.getX(t) : t);
      const up = Array.from({ length: p.count }, (_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) up[a] = b; };
      const seen = new Map(); for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 1e4) + "," + Math.round(p.getY(i) * 1e4) + "," + Math.round(p.getZ(i) * 1e4); if (seen.has(k)) join(i, seen.get(k)); else seen.set(k, i); }
      for (let t = 0; t + 2 < nt; t += 3) { join(at(t), at(t + 1)); join(at(t + 1), at(t + 2)); }
      const W = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); W.push(v.x, v.y, v.z); }
      const by = new Map(); for (let t = 0; t + 2 < nt; t += 3) { const r = find(at(t)); let a = by.get(r); if (!a) by.set(r, (a = [])); for (let j = 0; j < 3; j++) { const i = at(t + j) * 3; a.push(W[i], W[i + 1], W[i + 2]); } }
      for (const a of by.values()) pieces.push(a); });
      out[id] = { pieces, internal: !!g.userData.internal }; }
    return JSON.stringify(out); })()`, ctx);
}
const f1 = (n) => Math.round(n * 10) / 10;
// convex hull (monotone chain) of 2D points, then fewer points: the corner that changes the outline least goes, while it changes it by
// under 2 square units or there are more than 14 corners
function outline(pts) {
  const seen = new Set(), p = [];
  for (const [x, y] of pts) { const k = f1(x) + "," + f1(y); if (!seen.has(k)) { seen.add(k); p.push([f1(x), f1(y)]); } }
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (list) => { const h = []; for (const q of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  let h = p.length < 3 ? p : half(p).concat(half(p.slice().reverse()));
  if (h.length < 3) { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs, x0 + 1), y0 = Math.min(...ys), y1 = Math.max(...ys, y0 + 1); h = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  const area = (i) => { const a = h[(i + h.length - 1) % h.length], b = h[i], c = h[(i + 1) % h.length]; return Math.abs(cross(a, b, c)) / 2; };
  while (h.length > 3) { let k = 0, m = Infinity; for (let i = 0; i < h.length; i++) { const a = area(i); if (a < m) { m = a; k = i; } } if (m >= 2 && h.length <= 14) break; h.splice(k, 1); }
  const sz = h.reduce((s, q, i) => s + cross([0, 0], q, h[(i + 1) % h.length]), 0) / 2;
  return { pts: h.map((q) => f1(q[0]) + "," + f1(q[1])).join(" "), area: Math.abs(sz), h };
}
// a part's outlines in one view, from its pieces (each a list of 2D triangles): a piece whose outline holds much more empty area than
// the piece covers (a bent cable run) is cut in two across its longer side, again while that holds (6 times at most); then two outlines
// become one while their joint outline adds little area (overlapping solids, small parts side by side), the pair that adds least first
function shapes(pieces) {
  const tri = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2, cover = (T) => T.reduce((s, t) => s + tri(...t), 0);
  const box = (P) => P.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [Infinity, Infinity, -Infinity, -Infinity]);
  const cut = (T, d) => { const P = T.flat(), o = outline(P);
    if (d < 6 && T.length > 1 && o.area - cover(T) > 150) { const [x0, y0, x1, y1] = box(P), ax = x1 - x0 >= y1 - y0 ? 0 : 1, mid = ax ? (y0 + y1) / 2 : (x0 + x1) / 2;
      const A = T.filter((t) => (t[0][ax] + t[1][ax] + t[2][ax]) / 3 < mid), B = T.filter((t) => (t[0][ax] + t[1][ax] + t[2][ax]) / 3 >= mid);
      if (A.length && B.length) return cut(A, d + 1).concat(cut(B, d + 1)); }
    return [{ o, b: box(P) }]; };
  const L = pieces.flatMap((T) => cut(T, 0));
  for (;;) { let best = null;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j];
      if (Math.max(a.b[0], b.b[0]) - Math.min(a.b[2], b.b[2]) > 20 || Math.max(a.b[1], b.b[1]) - Math.min(a.b[3], b.b[3]) > 20) continue;
      const P = a.o.h.concat(b.o.h), o = outline(P), add = o.area - a.o.area - b.o.area;
      if (o.area <= 1.15 * (a.o.area + b.o.area) + 20 && (!best || add < best.add)) best = { i, j, add, m: { o, b: box(P) } }; }
    if (!best) break; L.splice(best.j, 1); L.splice(best.i, 1, best.m); }
  return L.map((x) => x.o).sort((a, b) => b.area - a.area);
}
function views(geo, PCAT) {
  let X0 = Infinity, X1 = -Infinity, Y1 = -Infinity, Z0 = Infinity, Z1 = -Infinity;
  for (const { pieces } of Object.values(geo)) for (const p of pieces) for (let i = 0; i < p.length; i += 3) { X0 = Math.min(X0, p[i]); X1 = Math.max(X1, p[i]); Y1 = Math.max(Y1, p[i + 1]); Z0 = Math.min(Z0, p[i + 2]); Z1 = Math.max(Z1, p[i + 2]); }
  const L = X1 - X0, span = Z1 - Z0, sp = Math.min(372 / span, 340 / L), py0 = (400 - L * sp) / 2, ss = Math.min(372 / L, 138 / Y1), sx0 = (400 - L * ss) / 2, gy = 152;
  const toPlan = (p, i) => [200 + p[i + 2] * sp, py0 + (X1 - p[i]) * sp], toSide = (p, i) => [sx0 + (X1 - p[i]) * ss, gy - p[i + 1] * ss];
  const tris = (p, f) => { const T = []; for (let i = 0; i < p.length; i += 9) T.push([f(p, i), f(p, i + 3), f(p, i + 6)]); return T; };
  const plan = [], side = [];
  for (const c of PCAT) { const g = geo[c.id]; if (!g || !g.pieces.length) throw new Error(`data: part ${c.id} not built by the model`);
    const layer = g.internal ? "int" : "ext", po = shapes(g.pieces.map((p) => tris(p, toPlan))), so = shapes(g.pieces.map((p) => tris(p, toSide)));
    plan.push([[c.id, layer, ...po.map((o) => o.pts)], po.reduce((s, o) => s + o.area, 0)]); side.push([[c.id, layer, ...so.map((o) => o.pts)], so.reduce((s, o) => s + o.area, 0)]); }
  const order = (a) => a.sort((x, y) => y[1] - x[1] || (x[0][0] < y[0][0] ? -1 : 1)).map((x) => x[0]);
  return { plan: { w: 400, h: 400, r: order(plan) }, side: { w: 400, h: 176, gy, r: order(side) } };
}
async function dataCode() {
  const PC = rd("content/catalog/parts.json").parts, CAT = [...rd("content/catalog/engineer.json"), ...rd("content/catalog/pilot.json")], free = freeLessonIds();
  const FL = loadFacts(), FACTS = Object.fromEntries(FL.map((f) => [f.key, { value: f.value, unit: f.unit, status: f.status, source_id: f.source_id }]));
  const SRC = rd("content/sources.json"), SOURCES = Object.fromEntries(SRC.map((s) => [s.id, { title: s.title, url: s.url, license: s.license }]));
  const card = (id) => { const f = `content/c172/parts/${id}.json`; if (!fs.existsSync(path.join(ROOT, f))) throw new Error(`data: ${f} missing`); return rd(f); };
  const resolve = (t, where) => String(t || "").replace(/\{\{fact:([a-z0-9_.]+)\}\}/g, (_, k) => { const f = FACTS[k];
    if (!f || f.status !== "verified") throw new Error(`data: ${where} uses {{fact:${k}}}, which is ${f ? f.status : "not a fact"}: only verified facts are written into the public data`); return factText(f); });
  const geo = JSON.parse(await modelPoints());
  const parts = PC.map((c) => { const P = card(c.id), cam = P.camera || {}; if (!geo[c.id]) throw new Error(`data: part ${c.id} not built by the model`);
    return [c.id, c.name_ar, c.name_en, c.ata, c.group, geo[c.id].internal, !!c.schematic, resolve(P.function_ar, `parts/${c.id}.json function_ar`), [cam.pos || [], cam.target || []], P.explode || [0, 0, 0]]; });
  const specs = SPEC_ROWS.map(([k, ar, en]) => { const f = FL.find((x) => x.key === k);
    if (!f || f.status !== "verified") throw new Error(`data: spec row ${k} is ${f ? f.status : "not a fact"}: the spec tab shows verified facts only`);
    if (/\d/.test(ar + en)) throw new Error(`data: spec label of ${k} holds a number`);
    const S = SOURCES[f.source_id]; if (!S) throw new Error(`data: spec row ${k}: unknown source ${f.source_id}`);
    return [ar, factText(FACTS[k]), f.loc ? `${S.title}، ${f.loc}` : S.title, k, en]; });
  const C7D = { parts, groups: Object.fromEntries(PC.map((c) => [c.group, c.group_title_ar])), lessons: CAT.map((c) => [c.id, c.track, c.module, c.title_ar, c.title_en, free.has(c.id)]),
    modules: Object.fromEntries(CAT.map((c) => [c.module, c.module_title_ar])), sources: SOURCES, facts: FACTS, specs,
    diagrams: fs.existsSync(path.join(ROOT, "site/v2/diagrams")) ? fs.readdirSync(path.join(ROOT, "site/v2/diagrams")).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)).sort() : [],
    views: views(geo, PC), hotspots: Object.fromEntries(rd("content/c172/cockpit.json").hotspots.map((h) => [h.id, h.name_ar])) };
  // JSON is a JS literal once U+2028/2029 are escaped (an ES2018 string may not hold them); "<" too, so no markup can form in the page
  const json = JSON.stringify(C7D).replace(/[\u2028\u2029<]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
  return header("data", "content/catalog, content/c172/parts (function, camera, explode), content/facts(.d), content/sources.json, site/v2/viewer/model.js and site/v2/render.mjs", "public data (C7D) and the v2 renderer (C7R)")
    + `var C7D=${json};\n` + await iife("C7R", 'export * from "./site/v2/render.mjs";');
}

// ---------- cockpit: BIRJIS_CK172 (the v2 cockpit in a shadow root)
// base.css for the shadow root: minified; its one :root block (the tokens) becomes :host, and the host is a block in the cockpit's font
async function cockpitCss() {
  const raw = fs.readFileSync(path.join(ROOT, "site/v2/base.css"), "utf8"), min = (await esbuild.transform(raw, { loader: "css", minify: true, charset: "utf8", legalComments: "none" })).code.trim();
  if ((min.match(/:root\b/g) || []).length !== 1 || !min.includes(":root{")) throw new Error("cockpit: site/v2/base.css must have exactly one :root{…} block (it becomes :host)");
  return min.replace(":root{", ":host{") + ":host{display:block;font:15px/1.75 var(--font);color:var(--ink)}";
}
// the sentences of the paid mode texts (the same cut as tests/security_test.mjs's cockpit probes): none may be in the bundle
export function cockpitModeSentences() {
  const f = path.join(ROOT, "content/c172/cockpit-modes.json"); if (!fs.existsSync(f)) return [];
  const M = rd("content/c172/cockpit-modes.json"), pub = fs.readFileSync(path.join(ROOT, "content/c172/cockpit.json"), "utf8");
  const all = [...(M.checklist || []).flatMap((x) => [x.step_ar, x.phase_ar]), M.sim_intro_ar, M.sim_realign_ar, M.fail_intro_ar, ...Object.values(M.failures || {}).map((x) => x && x.effect_ar)];
  return all.flatMap((t) => String(t || "").replace(/\{\{[^}]+\}\}/g, "").split(/[.\n؛:]/)).map((s) => s.trim()).filter((s) => s.length > 15 && !pub.includes(s));
}
const CK_ENTRY = `import { mountCockpit } from "./site/v2/cockpit/embed.js";
import CSS from "c7ck:css";
export function mount(host, opts) {
  const sr = host.shadowRoot || host.attachShadow({ mode: "open" });
  while (sr.firstChild) sr.removeChild(sr.firstChild);
  const st = document.createElement("style"), app = document.createElement("div");
  st.textContent = CSS; app.className = "cockpit-app"; app.setAttribute("dir", "rtl"); app.setAttribute("lang", "ar");
  sr.appendChild(st); sr.appendChild(app);
  const h = mountCockpit(app, opts || {}), un = h.unmount;
  h.unmount = () => { un(); while (sr.firstChild) sr.removeChild(sr.firstChild); };
  h.root = app;
  return h;
}`;
async function cockpitCode() {
  const css = await cockpitCss();
  const plug = { name: "c7-ck", setup(b) { b.onResolve({ filter: /^c7ck:css$/ }, () => ({ path: "css", namespace: "c7ck" }));
    b.onLoad({ filter: /^css$/, namespace: "c7ck" }, () => ({ contents: `export default ${JSON.stringify(css)};`, loader: "js" })); } };
  const inner = (await iife("C7CK", CK_ENTRY, [plug])).trim();
  if (!inner.startsWith("var C7CK=")) throw new Error("cockpit: unexpected bundle shape");
  // evaluated on the first mount only (lazy): nothing of the cockpit runs while the page's one script loads
  return header("cockpit", "site/v2/cockpit/embed.js (instruments.js, content/c172/cockpit.json) and site/v2/base.css", "the v2 cockpit in a shadow root (BIRJIS_CK172)")
    + `var BIRJIS_CK172=function(){var M=null;function L(){if(!M){${inner}\nM=C7CK}return M}return{mount:function(h,o){return L().mount(h,o)}}}();\n`;
}
// the cockpit bundle makes no request and holds no paid mode text: the glue (186k) gives it the texts per copy
const cockpitCheck = (code) => { const s = cockpitModeSentences().filter((x) => code.includes(x));
  return [...(/\bfetch\s*\(/.test(code) ? ["fetch( (the cockpit bundle makes no request: opts.loadModes does)"] : []), ...(code.includes("/api/") ? ["/api/ (no server path in the cockpit bundle)"] : []),
    ...(s.length ? [`a paid cockpit-mode sentence («${s[0].slice(0, 30)}…», ${s.length} in all)`] : [])]; };

export const TARGETS = {
  model: { file: "src/js/186g-x_c172_model.gen.js", build: modelCode },
  data: { file: "src/js/186h-x_c172_data.gen.js", build: dataCode },
  cockpit: { file: "src/js/186i-x_c172_ck.gen.js", build: cockpitCode, check: cockpitCheck },
};

// what must never be in a generated file (the same list, written out again, is in tests/c172_gen_test.mjs)
const PAID_KEY = /(?<![.\w$])(["']?)(?:objectives_ar|choices_ar|explain_ar|description_ar|location_ar|inspection_ar|pilot_notes_ar|phase_ar|step_ar|sim_intro_ar|sim_realign_ar|fail_intro_ar|effect_ar)\1\s*:|BIRJIS_C172_REVIEW/;
export const FORBIDDEN = [[/<\/?script/i, "<script or </script (ends the page's script)"], [/<!--/, "<!-- (HTML comment in a classic script)"], [/^\s*-->/m, "a line starting --> (HTML comment)"],
  [/\bimport\s*\(/, "import( (the page is one classic script)"], [/نسخة المراجعة/, "the review copy's name"], [/href="atlas\.html"|index\.html#E|#part-/, "a review-copy link"], [PAID_KEY, "a paid field as an object key, or the review payload"]];
export function problems(code) { return FORBIDDEN.filter(([re]) => re.test(code)).map(([, what]) => what); }

export async function generate(name) {
  const t = TARGETS[name]; if (!t) throw new Error(`unknown target ${name} (${Object.keys(TARGETS).join(", ")})`);
  const code = await t.build(), bad = [...problems(code), ...(t.check ? t.check(code) : [])]; if (bad.length) throw new Error(`${t.file}: ${bad.join("; ")}`);
  return code.endsWith("\n") ? code : code + "\n";
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = process.argv.slice(2), check = a.includes("--check"), ti = a.indexOf("--target"), names = ti >= 0 ? [a[ti + 1]] : Object.keys(TARGETS);
  let stale = 0;
  for (const name of names) {
    const t = TARGETS[name]; if (!t) { console.error(`c172_gen: unknown target ${name} (${Object.keys(TARGETS).join(", ")})`); process.exit(2); }
    const code = await generate(name), file = path.join(ROOT, t.file), now = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    if (check) { if (now !== code) { stale++; console.error(`c172_gen --check: ${t.file} is ${now == null ? "missing" : "out of date"}; run node tools/legacy/c172_gen.mjs`); } }
    else { fs.writeFileSync(file, code); console.log(`c172_gen: ${t.file} ${Math.round(Buffer.byteLength(code) / 102.4) / 10} KB${now === code ? " (unchanged)" : ""}`); }
  }
  if (check) console.log(stale ? `c172_gen --check FAILED: ${stale}` : `c172_gen --check OK: ${names.join(", ")}`);
  process.exit(stale ? 1 : 0);
}
