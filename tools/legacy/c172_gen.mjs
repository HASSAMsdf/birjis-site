#!/usr/bin/env node
// Generates the Cessna 172 files of the legacy app (src/js/*.gen.js, listed in src/manifest.txt). build.sh stays cat-only: it
// concatenates them into the ONE classic <script> of dist/aircraft-atlas.html, which feeds every copy (dist/site, dist/app,
// dist/review). The files are committed, so re-run this after editing what a target is built from:
//   node tools/legacy/c172_gen.mjs                  writes every target
//   node tools/legacy/c172_gen.mjs --target model   writes one target
//   node tools/legacy/c172_gen.mjs --check          rebuilds in memory and fails if a committed file differs (check.sh)
// Targets:
//   model  src/js/186g-x_c172_model.gen.js  from site/v2/viewer/model.js (the /c172/ viewer's own model, unchanged): C7M =
//          {buildC172, chooseSmall, SYS, CYL} as an IIFE on the app's global three r128. "three" resolves to that global ({} when three.js
//          did not load: the file then only defines C7M, so the no-3D path still boots), and three's BufferGeometryUtils to a merge of
//          the non-indexed position + normal geometries that model.js merge() hands over (r128's global build has none).
//          data/c172s-training-values.json comes in as model.js's own rows only (viewerValues below), so a flight row leaves it as is.
//   data   src/js/186h-x_c172_data.gen.js   C7D, the PUBLIC Cessna data (no lesson body, no part card text), and C7R, the namespace
//          of site/v2/render.mjs (esc, factText, inline, block, DISCLAIMER, lessonParts, LESSON_PARTS, lessonBody, safeNext) as an IIFE: the same renderer the
//          /c172/ pages use, for the lesson bodies and part cards the app gets per copy (website: /api/lesson/1 and /api/part/1; the
//          private review copy: review_book.mjs; the public link: never). Built from content/catalog/*.json, content/c172/parts/*.json
//          (function_ar, camera, explode, place_approx only), content/facts + facts.d, content/sources.json, site/v2/viewer/model.js (built here on
//          three r128 for the 2D views), site/v2/viewer/tours.js and site/v2/render.mjs. C7D fields (arrays keep the page small):
//            parts    [id, name_ar, name_en, ata, group, internal, schematic, function_ar, [camera pos, camera target], explode, function_en, place_approx],
//                     catalog order; function_ar with every {{fact:key}} written out as render.mjs factText does (verified facts only);
//                     function_en the card's English of it, written out the same way ("" while the card has none): public as function_ar is;
//                     place_approx: the card's mark «الموقع تقريبي» (true or false), public so that the free part of the card shows it too
//            groups   {A: group_title_ar, …}      modules {E1: module_title_ar, …}
//            lessons  [id, track, module, title_ar, title_en, free], catalog order (engineer then pilot); free = the first lesson of
//                     each module (paid.mjs freeLessonIds, the server's own rule)
//            sources  {id: {title, url, license, title_en?}} (as site-data.js publishes them; title_en where the title is Arabic)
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
//            hotspots_en {id: name_en}: the same in English, for the app's English mode
//            tours    the /c172/ viewer's guided tours (site/v2/viewer/tours.js, unchanged) for the app's viewer (186p-x_c172_3dx.js):
//                     [id, lesson, title_ar, title_en, "flow"|"lab"|"", [[mode, [part ids], text_ar, text_en], …]], the English of
//                     TOUR_EN below; every part and lesson must be in the catalog, a mode normal, lab or system:<one of model.js SYS>,
//                     and no step text may hold a digit (numbers live in the lessons as {{fact:}})
//                     (its whole subtree), parts biggest first: one outline per piece (shapes(): the two tanks, the three fairings and each
//                     cable run apart, a bent run cut into straighter lengths, overlapping solids joined), largest first
//          No glossary: content/glossary.json is not published on the website (no file, page or bundle of dist/site holds it), so the
//          lesson's terms come with the lesson (content.mjs already returns them; the review payload carries them in C5).
//   motion src/js/186q-x_c172_motion.gen.js  C7MO: the lessons' motion player and its scenes (site/v2/motion/, tools/SPEC.md)
//   cockpit src/js/186i-x_c172_ck.gen.js  BIRJIS_CK172 = {mount(host, opts)}: the /c172/cockpit/ page's own cockpit (site/v2/cockpit/
//          embed.js mountCockpit, with instruments.js and content/c172/cockpit.json) for the app's Cockpit tab (186k-x_c172_cockpit.js).
//          mount attaches an open shadow root to host (the app's .card, .tabs and .hs rules would break the panel in the light DOM) and
//          puts site/v2/base.css in it (minified, :root → :host, plus :host{display:block}), then a <div class="cockpit-app" dir="rtl"
//          lang="ar"> (the cockpit is Arabic, also in the app's English mode; the panel inside stays dir="ltr"), and returns
//          mountCockpit's handle (its unmount() also empties the shadow root). The cockpit code is evaluated on the first mount, not
//          when the page's script loads: a browser that cannot run it loses the Cessna cockpit only (the glue then says so in one line).
//          No fetch( and no /api/ in it: the texts of check, sim and fail (paid, content/c172/cockpit-modes.json) come through
//          opts.loadModes, which the glue gives per copy; none of their sentences may be in this file (checked here and in the test).
//   flight src/js/161b-x_fly_c172.gen.js  (right after 161-p8p.js) the Cessna 172 entry of every aircraft-keyed table of the flight
//          simulator: FPH_AC.c172 (prop: the piston engine and fixed-pitch propeller of fphProp, calibrated on the IM cruise row and
//          the sea-level climb; spd, lim, gal, eng, asi and scn for the later phase-D commits), FPH_FUEL.c172,
//          FPH_M0.c172, FPH_CEIL.c172, FD_FAMILY.c172 and FE_PAR.c172, plus FPH_PROV.c172, where EVERY number of the file lives:
//          {"<table path>" | "@<intermediate>": {kind, in, f, v, to?, show?}} (AMENDMENTS B1). kind is one of
//            formula  a written formula of VERIFIED facts and math/unit constants (and of other formula entries; see flightCode)
//            solve    computed so the simulator reproduces a published figure (verified, or needs_review read on its source: a calibration
//                     target, PLAN 3.4.1 F?), the shared simulator's behaviour or the drawn model (to: what it reproduces)
//            sourced  a fact read on its source page for the simulator (the D1 record docs/factcheck/flight-facts.md, or SOURCED_ELSEWHERE below), or a written
//                     formula that uses one (so a formula entry rests on verified facts only)
//            shared   the value the simulator already uses for an airliner (in names it: shared:FPH_AC.b737.fin, …), or that airliner
//                     table's entries at its detents of the c172's own flap angles, or the value a piece of shared code gives
//          in lists the inputs: fact:<key>, prov:<entry>, shared:<airliner table path>, code:<what in 161-p8p.js>,
//          model:<part id> (content/c172/model-nodes.json), unit:<name>. show:true marks a value the HUD, the coach or a spec row may
//          DISPLAY: it must be a formula of VERIFIED facts only (no needs_review, shared, model or code input, at any depth) and every
//          number in it must be written in one of those facts as it is (no unit conversion or midpoint), else this generator fails. A missing fact, a fact of the wrong status, or an input that disagrees with another (stall-table KIAS vs
//          the arc lows, the power-loading cross-check, the tanks) also fails it, with the reason. The file's own code holds no number:
//          it copies each v into its table (tests/c172_gen_test.mjs proves every numeric literal sits in a v of FPH_PROV).
//          The airliner values it reads (shared, and the simulator's own constants) come from the real 161-p8p.js and
//          123-x_fly_deck~fe.js, run here in a vm.
// Every output is built with esbuild target es2018 (the app's one script parses at ES2018 today; ?. ?? and catch{} are lowered, so
// older phones keep the whole app), charset utf8 (Arabic stays readable for the leak probes) and is checked here, and again in
// tests/c172_gen_test.mjs, for strings that would break the page or leak: </script, <script, <!--, a line starting -->, import(,
// the review copy's markers and a paid field used as an object key.
import { createHash } from "node:crypto";
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
import { CORE as MO_CORE, scenePacks } from "../motion/pack.mjs";
import * as esbuild from "esbuild";
import { factText } from "../../site/v2/render.mjs";
import { loadFacts, freeLessonIds, factOut } from "../pages/paid.mjs";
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

// ---------- the viewer's training values (here for 186g, and in tools/pages/build.mjs for the /c172/ viewer bundle)
// site/v2/viewer/model.js and detail.js import the whole data/c172s-training-values.json, but each one reads only the rows it names,
// always as d("id") with a literal id. The flight game keeps adding rows to that file (sys., eng., ck., av., afcs., ...): bundled whole,
// each new row changed 186g (and failed --check) with no change to the model. This plugin gives each viewer module { values: [its rows] },
// the rows it names in d("id") calls, unchanged (all fields, file order): no number and no behaviour of the viewer changes, and a row
// no viewer module names changes neither 186g nor the viewer bundle. Rule for a viewer module that imports the file: it defines
// const d = (id) => ... and calls it only with a literal id (else this plugin stops the build: a computed id would not be served);
// every named id must exist. Other importers (site/v2/flight, the sim tests) get the whole file as before.
export const TV_FILE = "data/c172s-training-values.json";
const VIEWER_DIR = "site/v2/viewer/";
// the rows of the training values that the viewer module `rel` (a path under site/v2/viewer/) names
export function viewerRows(rel, root = ROOT) {
  const src = fs.readFileSync(path.join(root, rel), "utf8"), all = JSON.parse(fs.readFileSync(path.join(root, TV_FILE), "utf8")).values;
  if (!/\bconst d = \(id\) =>/.test(src)) throw new Error(`${rel}: a viewer module reads ${TV_FILE} through const d = (id) => ... and d("id") calls (viewerValues in tools/legacy/c172_gen.mjs)`);
  const calls = [...src.matchAll(/(?<![\w$.])d\(/g)].length, named = [...src.matchAll(/(?<![\w$.])d\(\s*"([^"\\]+)"\s*\)/g)].map((m) => m[1]);
  if (calls !== named.length) throw new Error(`${rel}: ${calls - named.length} d() call(s) without a literal id; the viewer's subset of ${TV_FILE} serves only the ids named as d("id")`);
  const want = new Set(named), have = new Set(all.map((r) => r.id)), missing = [...want].filter((id) => !have.has(id));
  if (missing.length) throw new Error(`${rel}: no row ${missing.join(", ")} in ${TV_FILE}`);
  return all.filter((r) => want.has(r.id));
}
export function viewerValues(root = ROOT) {
  const file = path.join(root, TV_FILE);
  return { name: "c7-viewer-values", setup(b) {
    b.onResolve({ filter: /c172s-training-values\.json$/ }, (a) => {
      const rel = a.importer ? path.relative(root, a.importer).split(path.sep).join("/") : "";
      if (!rel.startsWith(VIEWER_DIR) || path.resolve(a.resolveDir, a.path) !== file) return undefined;
      return { path: rel, namespace: "c7-viewer-values" };   // one module per viewer module: its own rows
    });
    b.onLoad({ filter: /.*/, namespace: "c7-viewer-values" }, (a) => ({ loader: "json", contents: JSON.stringify({ values: viewerRows(a.path, root) }),
      watchFiles: [file, path.join(root, a.path)] }));
  } };
}

// one IIFE named <globalName> from an ESM entry (contents), with the shared settings; returns the minified code
async function iife(globalName, contents, plugins = []) {
  const r = await esbuild.build({ stdin: { contents, resolveDir: ROOT, sourcefile: globalName + "-entry.js", loader: "js" }, absWorkingDir: ROOT,
    bundle: true, write: false, format: "iife", globalName, minify: true, target: ["es2018"], charset: "utf8", legalComments: "none", plugins, logLevel: "silent" });
  return r.outputFiles[0].text;
}
const header = (target, from, what) => `/* ---------- Cessna 172: ${what} (GENERATED, do not edit) ----------\n   Made by tools/legacy/c172_gen.mjs --target ${target} from ${from}. After editing that, run: node tools/legacy/c172_gen.mjs\n   (check.sh runs it with --check; tests/c172_gen_test.mjs checks the result). */\n`;

// the outlines of the aircraft (site/v2/motion/air172.js, made below from the 3D model) are already in the app's data: the bundle reads C7D.views instead of a second copy
const airFromData = { name: "c7-air", setup(b) { b.onLoad({ filter: /site[\\/]v2[\\/]motion[\\/]air172\.js$/ }, () => ({ loader: "js", contents: 'export const VIEWS=(typeof C7D!=="undefined"&&C7D.views)||null;' })); } };
const airCode = async () => { const V = views(JSON.parse(await modelPoints()), rd("content/catalog/parts.json").parts);
  return header("air", "the v2 model", "the aircraft's outlines from the side (nose to the left, ground line gy) and from above (nose up) for the lessons' motions (site/v2/motion/draw.js)") + "export const VIEWS=" + JSON.stringify(V) + ";\n"; };
// the lessons' motion player and its scenes (tools/SPEC.md): C7MO = {mount, mountAll, sweep, SCENES}. A 3D scene gets the app's own THREE (r128) as an argument
// They are kept in the page as texts: the player and the drawing kit (C7MO_SRC) and one text a scene (C7MO_SC, a line each). 186r starts the first at the first
// lesson that has a motion, and a scene when its lesson opens: hundreds of scenes are never parsed at once (tools/motion/pack.mjs)
const lit = (t) => JSON.stringify(t).replace(/[\u2028\u2029]/g, (c) => "\\u" + c.charCodeAt(0).toString(16));
const motionCode = async () => header("motion", "site/v2/motion (player.js, kit.js, scenes/)", "the lessons' motion player (C7MO) and its scenes, as texts that 186r starts when a lesson needs them")
  + "var C7MO_SRC=" + lit(await iife("C7MO", MO_CORE, [viewerValues(), airFromData])) + ";\nvar C7MO_SC={\n" + Object.entries(await scenePacks("C7MO")).map(([i, t]) => `"${i}":${lit(t)}`).join(",\n") + "\n};\n";
const modelCode = async () => header("model", "site/v2/viewer/model.js", "the v2 model on the app's three r128 (prefix C7M)")
  + await iife("C7M", 'export { buildC172, chooseSmall, SYS, CYL } from "./site/v2/viewer/model.js"; export { CORE, pose, GEARS } from "./site/v2/viewer/parts/engine.js"; export { makeLook } from "./site/v2/viewer/look.js";', [r128, viewerValues()]);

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
// the guided tours' English (C7D.tours), in our own words, step by step as site/v2/viewer/tours.js writes the Arabic
export const TOUR_EN = {
  walkaround: { title: "Pre-flight walkaround", steps: [
    "Start at the pilot's door: check the documents and the keys, and that the master switch is off before you walk around the aircraft.",
    "The left wing from behind: check the flaps, the aileron and their hinges, and move the aileron to see that it moves freely.",
    "Check the fuel quantity by eye and close the cap firmly, then take a sample from every drain point and check its colour, water and dirt.",
    "The pitot tube under the left wing must be clean with no cover on it, and the stall warning inlet on the leading edge undamaged.",
    "The tail: check both stabilizers, the elevator, the rudder and the trim tab, and look for cracks or missing fasteners.",
    "The nose: the propeller free of nicks and cracks, the spinner secure and the air inlets clear, then check the oil with the dipstick.",
    "The wheels: the tyres' pressure and condition, the nose gear strut's extension, and no leak from the brakes."] },
  fuel: { title: "The fuel's journey from the tank to the nozzle", steps: [
    "The fuel is kept in two tanks inside the wings, and the vent line lets air in to take the place of the fuel used.",
    "The fuel flows down by gravity to the tank selector (left, right or both), then to a small reservoir tank under the floor.",
    "The shutoff valve opens and closes the whole flow, and the strainer at the firewall catches water and dirt before the pumps.",
    "The auxiliary electric pump helps at start, and the mechanical pump the engine drives feeds it while it runs.",
    "The control unit meters the fuel by the air, the throttle and the mixture, and the manifold shares it evenly, one nozzle per cylinder."] },
  cables: { title: "From the control wheel to the surface: the control cables", steps: [
    "It all starts at the pilot's hands and feet: the control wheel for the ailerons and the elevator, the pedals for the rudder.",
    "Steel cables carry the movement over pulleys that change its direction, and turnbuckles set their tension.",
    "In the wing, the bellcrank turns the cable's pull into the aileron's movement: one goes up and the other down.",
    "In the tail, the cables move the elevator and the rudder, and the trim tab takes the load off the pilot's hand."] },
  electrical: { title: "The electrical system", steps: [
    "The battery is the source of power before the engine starts, the master switch connects it to the system, and the avionics switch protects the sensitive equipment.",
    "Once the engine runs, the alternator makes the power and charges the battery, and its control unit regulates the voltage.",
    "The distribution unit connects the sources to the buses and the circuit breakers, and the external power receptacle lets the systems run on the ground.",
    "The buses feed the displays, the radio, the lights and the pitot heat, and every load is protected by a circuit breaker."] },
  engine: { title: "Inside the IO-360 engine", steps: [
    "Four horizontally opposed cylinders around the crankcase: each opposite pair balances the other.",
    "The piston slides in the cylinder, and the connecting rod turns its straight motion into the turning of the crankshaft, which turns the propeller.",
    "The camshaft turns at half the crankshaft's speed and opens the intake and exhaust valves at their time.",
    "Two independent magnetos send the spark through the harness to two spark plugs in each cylinder: doubled for safety.",
    "The pump draws the oil from the sump through the screen, and it passes the filter to reach the bearings and the cylinder walls, then returns."] },
};
// site/v2/viewer/tours.js (an ES module in a package without "type": "module") read as data: esbuild turns it into CommonJS
export async function loadTours() {
  const src = fs.readFileSync(path.join(ROOT, "site/v2/viewer/tours.js"), "utf8"), m = { exports: {} };
  vm.runInNewContext((await esbuild.transform(src, { loader: "js", format: "cjs" })).code, { module: m, exports: m.exports });
  return JSON.parse(JSON.stringify(m.exports.TOURS));
}
const TOUR_SYS = ["structure", "cabin", "tail", "controls", "gear", "engine", "oil", "fuel", "induction", "ignition", "prop", "electrical", "instruments"];   // model.js SYS
async function toursData(PC, CAT) {
  const T = await loadTours(), pid = new Set(PC.map((c) => c.id)), lid = new Set(CAT.map((c) => c.id)), bad = [];
  const extra = Object.keys(TOUR_EN).filter((k) => !T.some((t) => t.id === k)); if (extra.length) bad.push(`TOUR_EN has no tour ${extra.join(", ")}`);
  const rows = T.map((t) => { const E = TOUR_EN[t.id];
    if (!E || !E.title || !Array.isArray(E.steps) || E.steps.length !== t.steps.length) { bad.push(`tour ${t.id}: TOUR_EN needs a title and ${t.steps.length} steps`); return null; }
    if (!lid.has(t.lesson)) bad.push(`tour ${t.id}: lesson ${t.lesson} is not in the catalog`);
    return [t.id, t.lesson, t.title, E.title, t.flow ? "flow" : t.lab ? "lab" : "", t.steps.map((st, i) => {
      const m = /^system:(.+)$/.exec(st.mode); if (st.mode !== "normal" && st.mode !== "lab" && !(m && TOUR_SYS.includes(m[1]))) bad.push(`tour ${t.id} step ${i + 1}: mode ${st.mode}`);
      st.parts.filter((p) => !pid.has(p)).forEach((p) => bad.push(`tour ${t.id} step ${i + 1}: part ${p} is not in the catalog`));
      if (!st.parts.length) bad.push(`tour ${t.id} step ${i + 1}: no part`);
      if (/\d/.test(st.text + E.steps[i])) bad.push(`tour ${t.id} step ${i + 1}: a digit in the step text`);
      if (!E.steps[i] || /[\u0600-\u06FF]/.test(E.steps[i] + E.title)) bad.push(`tour ${t.id} step ${i + 1}: the English is empty or holds Arabic`);
      return [st.mode, st.parts, st.text, E.steps[i]]; })]; });
  if (bad.length) throw new Error(`data: ${bad.join("; ")}`);
  return rows;
}
// later parts (no over 100) that the 2D drawing always shows, by themselves and not in the outline of the part they are mounted on: the nose wheel's
// fairing was an outline of wheel_fairing before it became a part; within the fork's outline it hid the strut, the wheel and the sampler drain from a tap
const LONE = ["nose_wheel_fairing"];
// the model, built here on three r128 by the very C7M code the app runs: every part's vertices in world space (its whole subtree)
async function modelPoints() {
  const ctx = { console }; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "node_modules/three/build/three.min.js"), "utf8"), ctx);
  vm.runInContext(await modelCode(), ctx);
  // per part: its pieces, each the triangles (x,y,z ×3, world space) of one connected run of a mesh (triangles that share a vertex
  // position): merged geometries keep their separate solids apart (the two fuel tanks, the four cable runs, the three fairings)
  return vm.runInContext(`(() => { const M = C7M.buildC172(); M.root.updateMatrixWorld(true); const v = new THREE.Vector3(), out = {};
    const LONE = ${JSON.stringify(LONE)}, own = (o, fn, out) => { fn(o); for (const c of o.children) { const u = c.userData || {}; if (!LONE.includes(u.part_id) && !(out && u.internal && u.detail !== undefined)) own(c, fn, out); } };   // a part's outline: with the small parts mounted on it, but for LONE and, on a part of the outside, the small parts hidden inside it (the drive inside the wing is no part of the flap's shape)
    for (const [id, g] of Object.entries(M.parts)) { const pieces = []; own(g, (m) => { if (!m.isMesh) return;
      const p = m.geometry.attributes.position, ix = m.geometry.index, nt = ix ? ix.count : p.count, at = (t) => (ix ? ix.getX(t) : t);
      const up = Array.from({ length: p.count }, (_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) up[a] = b; };
      const seen = new Map(); for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 1e4) + "," + Math.round(p.getY(i) * 1e4) + "," + Math.round(p.getZ(i) * 1e4); if (seen.has(k)) join(i, seen.get(k)); else seen.set(k, i); }
      for (let t = 0; t + 2 < nt; t += 3) { join(at(t), at(t + 1)); join(at(t + 1), at(t + 2)); }
      const W = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); W.push(v.x, v.y, v.z); }
      const by = new Map(); for (let t = 0; t + 2 < nt; t += 3) { const r = find(at(t)); let a = by.get(r); if (!a) by.set(r, (a = [])); for (let j = 0; j < 3; j++) { const i = at(t + j) * 3; a.push(W[i], W[i + 1], W[i + 2]); } }
      for (const a of by.values()) pieces.push(a); }, !g.userData.internal);
      const kids = []; g.traverse((o) => { if (o !== g && o.userData && o.userData.part_id) kids.push(o.userData.part_id); });
      out[id] = { pieces, internal: !!g.userData.internal, kids }; }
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
  // every pair that may become one is worked out once and kept; the pair that adds least goes first, and of equals the one that stands first in the list (n: an outline's place in it; a joined one takes the earlier place)
  let L = pieces.flatMap((T) => cut(T, 0)), pairs = []; L.forEach((x, n) => { x.n = n; });
  const pair = (a, b) => { if (Math.max(a.b[0], b.b[0]) - Math.min(a.b[2], b.b[2]) > 20 || Math.max(a.b[1], b.b[1]) - Math.min(a.b[3], b.b[3]) > 20) return;
    const P = a.o.h.concat(b.o.h), o = outline(P), S = a.o.area + b.o.area; if (o.area <= 1.15 * S + 20) pairs.push({ a, b, add: o.area - a.o.area - b.o.area, m: { o, b: box(P), n: a.n } }); };
  for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) pair(L[i], L[k]);
  while (pairs.length) { const { a, b, m } = pairs.reduce((q, r) => (r.add < q.add || (r.add === q.add && (r.a.n < q.a.n || (r.a.n === q.a.n && r.b.n < q.b.n))) ? r : q));
    pairs = pairs.filter((r) => r.a !== a && r.a !== b && r.b !== a && r.b !== b); L = L.filter((x) => x !== b).map((x) => (x === a ? m : x)); for (const x of L) if (x !== m) x.n < m.n ? pair(x, m) : pair(m, x); }
  return L.map((x) => x.o).sort((a, b) => b.area - a.area);
}
// shapes() is slow and depends on its input alone, so its answers are kept between runs in node_modules/.cache, under a name made from the input and from the functions' own text; without that folder it only takes longer
const KEEP = path.join(ROOT, "node_modules/.cache/birjis-outlines"), KEY = shapes.toString() + outline.toString() + f1.toString();
function kept(pieces) { const f = path.join(KEEP, createHash("sha1").update(KEY).update(JSON.stringify(pieces)).digest("hex") + ".json"); try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { /* not worked out yet */ }
  const r = shapes(pieces); try { fs.mkdirSync(KEEP, { recursive: true }); fs.writeFileSync(f + "." + process.pid, JSON.stringify(r)); fs.renameSync(f + "." + process.pid, f); } catch { /* no such folder here */ } return r; }
function views(geo, PCAT) {
  let X0 = Infinity, X1 = -Infinity, Y1 = -Infinity, Z0 = Infinity, Z1 = -Infinity;
  for (const { pieces } of Object.values(geo)) for (const p of pieces) for (let i = 0; i < p.length; i += 3) { X0 = Math.min(X0, p[i]); X1 = Math.max(X1, p[i]); Y1 = Math.max(Y1, p[i + 1]); Z0 = Math.min(Z0, p[i + 2]); Z1 = Math.max(Z1, p[i + 2]); }
  const L = X1 - X0, span = Z1 - Z0, sp = Math.min(372 / span, 340 / L), py0 = (400 - L * sp) / 2, ss = Math.min(372 / L, 138 / Y1), sx0 = (400 - L * ss) / 2, gy = 152;
  const toPlan = (p, i) => [200 + p[i + 2] * sp, py0 + (X1 - p[i]) * sp], toSide = (p, i) => [sx0 + (X1 - p[i]) * ss, gy - p[i + 1] * ss];
  const tris = (p, f) => { const T = []; for (let i = 0; i < p.length; i += 9) T.push([f(p, i), f(p, i + 3), f(p, i + 6)]); return T; };
  const plan = [], side = [], small = [[], []], O = {};
  for (const c of PCAT) { const g = geo[c.id]; if (!g || !g.pieces.length) throw new Error(`data: part ${c.id} not built by the model`);
    O[c.id] = [toPlan, toSide].map((f) => kept(g.pieces.map((p) => tris(p, f)))); }
  // a part's outline that is exactly an outline of a part inside it (the spinner on the propeller) is drawn by that part only, as long as
  // the outer part keeps an outline of its own
  const key = (o) => o.pts.split(" ").sort().join(" ");   // the same corners, whichever comes first
  // (or lies inside it, 1 unit of play: the spinner that has its own small bulkhead is a little longer than the one the propeller holds;
  // only for the numbered hundred, whose outlines are always drawn)
  const big = new Set(PCAT.filter((c) => c.no <= 100).map((c) => c.id));
  const within = (o, k) => { const H = k.h, s = Math.sign(H.reduce((t, q, i) => { const n = H[(i + 1) % H.length]; return t + q[0] * n[1] - q[1] * n[0]; }, 0)) || 1;
    return o.h.every((p) => H.every((q, i) => { const n = H[(i + 1) % H.length], ex = n[0] - q[0], ey = n[1] - q[1]; return s * (ex * (p[1] - q[1]) - ey * (p[0] - q[0])) >= -(Math.hypot(ex, ey) || 1); })); };
  const own = (id, v) => { const kids = (geo[id].kids || []).filter((k) => O[k]), inner = new Set(kids.flatMap((k) => O[k][v].map(key))), wide = big.has(id) ? kids.filter((k) => big.has(k)).flatMap((k) => O[k][v]) : [];
    const keep = O[id][v].filter((o) => !inner.has(key(o)) && !wide.some((k) => within(o, k))); return keep.length ? keep : O[id][v]; };
  // the small parts (no over 100) are a list of their own, [id, outlines…]: the drawing shows one only when it is chosen, so that its regions stay big enough for a finger
  for (const c of PCAT) { if (c.no > 100 && !LONE.includes(c.id)) { [0, 1].forEach((v) => small[v].push([c.id, ...own(c.id, v).map((o) => o.pts)])); continue; }
    const layer = geo[c.id].internal ? "int" : "ext", po = own(c.id, 0), so = own(c.id, 1);
    plan.push([[c.id, layer, ...po.map((o) => o.pts)], po.reduce((s, o) => s + o.area, 0)]); side.push([[c.id, layer, ...so.map((o) => o.pts)], so.reduce((s, o) => s + o.area, 0)]); }
  // largest first; the nose strut always stands behind its shimmy damper, which is about as big as it: the later one wins a tap between two
  // small outlines, and the damper has free ground on its outer side while the strut has the fork's pad on the other
  const order = (a) => { const R = a.sort((x, y) => y[1] - x[1] || (x[0][0] < y[0][0] ? -1 : 1)).map((x) => x[0]), i = R.findIndex((r) => r[0] === "nose_gear_strut"), j = R.findIndex((r) => r[0] === "shimmy_damper");
    if (i >= 0 && j > i) R.splice(j, 0, R.splice(i, 1)[0]); return R; };
  return { plan: { w: 400, h: 400, r: order(plan), s: small[0] }, side: { w: 400, h: 176, gy, r: order(side), s: small[1] } };
}
async function dataCode() {
  const PC = rd("content/catalog/parts.json").parts, CAT = [...rd("content/catalog/engineer.json"), ...rd("content/catalog/pilot.json")], free = freeLessonIds();
  const FL = loadFacts(), FACTS = Object.fromEntries(FL.map((f) => [f.key, factOut(f)]));
  const SRC = rd("content/sources.json"), SOURCES = Object.fromEntries(SRC.map((s) => [s.id, { title: s.title, url: s.url, license: s.license, ...(s.title_en ? { title_en: s.title_en } : {}) }]));
  const card = (id) => { const f = `content/c172/parts/${id}.json`; if (!fs.existsSync(path.join(ROOT, f))) throw new Error(`data: ${f} missing`); return rd(f); };
  const resolve = (t, where) => String(t || "").replace(/\{\{fact:([a-z0-9_.]+)\}\}/g, (_, k) => { const f = FACTS[k];
    if (!f || f.status !== "verified") throw new Error(`data: ${where} uses {{fact:${k}}}, which is ${f ? f.status : "not a fact"}: only verified facts are written into the public data`); return factText(f); });
  const geo = JSON.parse(await modelPoints());
  const parts = PC.map((c) => { const P = card(c.id), cam = P.camera || {}; if (!geo[c.id]) throw new Error(`data: part ${c.id} not built by the model`);
    return [c.id, c.name_ar, c.name_en, c.ata, c.group, geo[c.id].internal, !!c.schematic, resolve(P.function_ar, `parts/${c.id}.json function_ar`), [cam.pos || [], cam.target || []], P.explode || [0, 0, 0],
      resolve(P.function_en, `parts/${c.id}.json function_en`), !!P.place_approx]; });
  const specs = SPEC_ROWS.map(([k, ar, en]) => { const f = FL.find((x) => x.key === k);
    if (!f || f.status !== "verified") throw new Error(`data: spec row ${k} is ${f ? f.status : "not a fact"}: the spec tab shows verified facts only`);
    if (/\d/.test(ar + en)) throw new Error(`data: spec label of ${k} holds a number`);
    const S = SOURCES[f.source_id]; if (!S) throw new Error(`data: spec row ${k}: unknown source ${f.source_id}`);
    return [ar, factText(FACTS[k]), f.loc ? `${S.title}، ${f.loc}` : S.title, k, en]; });
  const C7D = { parts, groups: Object.fromEntries(PC.map((c) => [c.group, c.group_title_ar])), lessons: CAT.map((c) => [c.id, c.track, c.module, c.title_ar, c.title_en, free.has(c.id)]),
    modules: Object.fromEntries(CAT.map((c) => [c.module, c.module_title_ar])), sources: SOURCES, facts: FACTS, specs,
    diagrams: fs.existsSync(path.join(ROOT, "site/v2/diagrams")) ? fs.readdirSync(path.join(ROOT, "site/v2/diagrams")).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)).sort() : [],
    views: views(geo, PC), hotspots: Object.fromEntries(rd("content/c172/cockpit.json").hotspots.map((h) => [h.id, h.name_ar])), tours: await toursData(PC, CAT),
    hotspots_en: Object.fromEntries(rd("content/c172/cockpit.json").hotspots.map((h) => [h.id, h.name_en])) };
  // JSON is a JS literal once U+2028/2029 are escaped (an ES2018 string may not hold them); "<" too, so no markup can form in the page
  const json = JSON.stringify(C7D).replace(/[\u2028\u2029<]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
  return header("data", "content/catalog, content/c172/parts (function and its English, camera, explode, place_approx), content/facts(.d), content/sources.json, site/v2/viewer/model.js, site/v2/viewer/tours.js and site/v2/render.mjs", "public data (C7D) and the v2 renderer (C7R)")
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
  // the Arabic and its English (*_en, CLAUDE.md): both paid, neither may be in the public bundle
  const all = [...(M.checklist || []).flatMap((x) => [x.step_ar, x.phase_ar, x.step_en, x.phase_en]), M.sim_intro_ar, M.sim_realign_ar, M.fail_intro_ar, M.sim_intro_en, M.sim_realign_en, M.fail_intro_en,
    ...Object.values(M.failures || {}).flatMap((x) => (x ? [x.effect_ar, x.effect_en] : []))];
  return all.flatMap((t) => String(t || "").replace(/\{\{[^}]+\}\}/g, "").split(/[.\n؛:]/)).map((s) => s.trim()).filter((s) => s.length > 15 && !pub.includes(s));
}
const CK_ENTRY = `import { mountCockpit } from "./site/v2/cockpit/embed.js";
import CSS from "c7ck:css";
export function mount(host, opts) {
  const sr = host.shadowRoot || host.attachShadow({ mode: "open" });
  while (sr.firstChild) sr.removeChild(sr.firstChild);
  const st = document.createElement("style"), app = document.createElement("div");
  const en = !!opts && opts.lang === "en";   // the app's English mode (186k): the cockpit's words and texts in English (embed.js)
  st.textContent = CSS; app.className = "cockpit-app"; app.setAttribute("dir", en ? "ltr" : "rtl"); app.setAttribute("lang", en ? "en" : "ar");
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

// ---------- flight: the Cessna 172 entries of the simulator's aircraft-keyed tables, every number with its provenance (B1)
// the aircraft-keyed tables of the flight code that get a c172 entry (tests/fly_phys_test.js checks this list against the code)
export const FLIGHT_TABLES = ["FPH_AC", "FPH_FUEL", "FPH_M0", "FPH_CEIL", "FD_FAMILY", "FE_PAR"];
// facts outside the D1 record whose value the D1 research read on the source page. While needs_review, each is accepted only with a
// row in the D1 record's "## Proposals that already exist" table (docs/factcheck/flight-facts.md: where it was read) and with its own
// loc and note no longer marking it unread ("verify", «من الذاكرة»); a mention elsewhere in the report is not enough
const SOURCED_ELSEWHERE = {
  "pattern.altitude_typical": "AIM 4-3-3 Traffic Patterns (propeller-driven aircraft)",
  "glide.nm_per_1000ft": "IM Figure 3-1 Maximum Glide, p. 3-14 (a graph, read off it)" };
// the number-free installer of the flight file: copies each FPH_PROV.c172 value, then FIXED, into its table when the table exists
const installCode = (FIXED) => `(function(P,FIXED){
  var out={};
  function put(p,v){ var k=p.split("."), last=k.pop(), o=out; k.forEach(function(n){ o=o[n]=o[n]||{}; }); o[last]=v; }
  Object.keys(P).forEach(function(p){ if(!p.startsWith("@")) put(p,JSON.parse(JSON.stringify(P[p].v))); });
  Object.keys(FIXED).forEach(function(p){ put(p,FIXED[p]); });
  ${FLIGHT_TABLES.map((t) => `if(typeof ${t}!=="undefined") ${t}.c172=out.${t}.c172;`).join("\n  ")}
})(FPH_PROV.c172,${JSON.stringify(FIXED)});`;
// the simulator with the c172 entries made so far: three.js (the page's r128), 161-p8p.js and the installer in a vm. roll(etaS, u) flies the
// takeoff scenario with that static efficiency and the IM short-field technique (full throttle against the brakes until the throttle is
// at 0.999, brakes off, rudder on the centre line, a full pull from u KIAS) and gives [ground roll ft, liftoff KIAS], or null
function flightSim(P, FIXED) {
  const ctx = { console }; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "node_modules/three/build/three.min.js"), "utf8"), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "src/js/161-p8p.js"), "utf8"), ctx, { filename: "161-p8p.js" });
  ctx.FPH_PROV = { c172: P };
  vm.runInContext(`${installCode(FIXED)}
function c7roll(eS,u){ FPH_AC.c172.prop.etaS=eS; const s=fphScenario("c172","takeoff"); let z0=null;
  for(let k=1;k<=60*120;k++){ const i=fphInfo(s); fphSetLever(s,1);
    if(s.parkBrake){ s.brake=1; if(s.n1[0]>=0.999){ s.parkBrake=false; s.brake=0; z0=s.p.z; } }
    s.inp.p=s.ground&&z0!==null&&fphKias(s,i.ias)>=u?1:0; s.inp.r=0; s.inp.y=Math.max(-1,Math.min(1,-fphAng(i.hdg)*0.5-s.p.x*0.02));
    const g=s.ground; fphUpdate(s,1/60); if(g&&!s.ground&&z0!==null) return [(z0-s.p.z)/FPH_FT,fphKias(s,fphInfo(s).ias)]; }
  return null; }`, ctx);
  const roll = vm.runInContext("c7roll", ctx);
  return { roll: (eS, u) => roll(eS, u) };
}
// unit definitions (exact, by definition; none is an aircraft number): international pound and inch, US gallon, mechanical horsepower
const UNIT = { LB: 0.45359237, IN: 0.0254, GAL_L: 3.785411784, NM: 1852 };
// what the flight code itself uses, read from the real files in a vm: the airliner entries (shared values), the simulator's constants,
// its ISA atmosphere, the ceiling an aircraft without its own gets, and the induced-drag law of fphStep
function appShared() {
  const ctx = { console, localStorage: { getItem: () => null, setItem() {} } }; ctx.window = ctx; vm.createContext(ctx);
  const man = fs.readFileSync(path.join(ROOT, "src/manifest.txt"), "utf8").split("\n").map((l) => l.trim()).filter((l) => /^js\/(123-x_fly_deck~fe|161-p8p)\.js$/.test(l));
  if (man.length !== 2) throw new Error("flight: src/manifest.txt must list js/123-x_fly_deck~fe.js and js/161-p8p.js");
  for (const f of man) vm.runInContext(fs.readFileSync(path.join(ROOT, "src", f), "utf8"), ctx, { filename: f });
  const J = (code) => JSON.parse(vm.runInContext(`JSON.stringify(${code})`, ctx));
  const step = vm.runInContext("fphStep.toString()", ctx), m = /A\.k\*\(1-([0-9.]+)\*ge\)\*Math\.pow\(CL-([0-9.]+),2\)/.exec(step);
  if (!m) throw new Error("flight: the induced-drag term of fphStep (161-p8p.js) changed: CD0/k must be solved again for its new form");
  return { AC: J("FPH_AC"), FE: J("FE_PAR"), G: J("FPH_G"), KT: J("FPH_KT"), FT: J("FPH_FT"), RWY: J("FPH_RWY"), ceil0: J('fphCeilFt({A:{},key:"-"})'),
    dens: (h) => J(`fphAtm(${JSON.stringify(h)}).dens`), rho: (h) => J(`fphAtm(${JSON.stringify(h)}).rho`), rho0: J("fphAtm(0).rho"), cl0ffs: +m[2] };
}
async function flightCode() {
  const FL = loadFacts(), FM = Object.fromEntries(FL.map((f) => [f.key, f])), FLIGHT = new Set();   // FLIGHT: the keys of the D1 record, below
  const SRC = new Set(rd("content/sources.json").map((s) => s.id)), REPORT = fs.readFileSync(path.join(ROOT, "docs/factcheck/flight-facts.md"), "utf8");
  const A = appShared(), FT = A.FT, KT = A.KT, G0 = A.G, RHO0 = A.rho0, HP_W = 550 * FT * UNIT.LB * G0;   // 1 hp = 550 ft·lbf/s
  const P = {}, fx = (k) => { const f = FM[k]; if (!f) throw new Error(`flight: fact ${k} is missing (B1: the generator fails, the c172 stays behind the flyStart refusal)`); return f; };
  // the D1 record (docs/factcheck/flight-facts.md, its "## New keys" table) lists every flight fact read on its source page. Each must
  // still be a fact (all are verified since 2026-12-24, in content/facts/c172s.json), and the airspeed calibration rows used are exactly the
  // listed ones: a deleted row would otherwise change the indication table, the solves and the throttles without a word
  const EXIST = /\n## Proposals that already exist[^\n]*\n([\s\S]*?)\n## /.exec(REPORT), D1 = /\n## New keys[^\n]*\n([\s\S]*?)\n## /.exec(REPORT), D1KEYS = D1 ? [...D1[1].matchAll(/^\| `([a-z0-9_.]+)` \|/gm)].map((m) => m[1]) : [];
  if (!D1KEYS.length) throw new Error("flight: docs/factcheck/flight-facts.md has no \"## New keys\" table of keys");
  { const gone = D1KEYS.filter((k) => !FM[k]), asiF = FL.filter((f) => /^asi\.kcas_flaps/.test(f.key)).map((f) => f.key), asiR = D1KEYS.filter((k) => /^asi\.kcas_flaps/.test(k)); D1KEYS.forEach((k) => FLIGHT.add(k));
    if (gone.length) throw new Error(`flight: ${gone.join(", ")}: listed in docs/factcheck/flight-facts.md (read on the source page in D1) but no longer a fact`);
    if (asiF.length !== asiR.length || asiF.some((k) => !asiR.includes(k))) throw new Error(`flight: the airspeed calibration rows (asi.kcas_flaps*) are not exactly the ${asiR.length} the D1 record lists`); }
  // a fact as an input: "verified" (a displayed value may use it), "review" (needs_review, read on its source: sourced input or solve
  // target; a fact verified since is fine too)
  const fact = (k, use) => { const f = fx(k);
    if (use === "verified" && f.status !== "verified") throw new Error(`flight: ${k} is ${f.status}; this value needs a verified fact`);
    if (use === "review" && f.status !== "verified") {
      if (f.status !== "needs_review") throw new Error(`flight: ${k} is ${f.status}`);
      if (!SRC.has(f.source_id)) throw new Error(`flight: ${k}: source ${f.source_id} is not in content/sources.json`);
      if (!FLIGHT.has(k)) {
        if (!SOURCED_ELSEWHERE[k]) throw new Error(`flight: ${k} is needs_review, not in the D1 record and not in SOURCED_ELSEWHERE (B1 sourced: no source read for it is on record)`);
        if (!EXIST || !new RegExp("^\\| `" + k.replace(/\./g, "\\.") + "` \\|[^|\n]*\\|[^|\n]*\\|\\s*[^|\\s][^|\n]*\\|", "m").test(EXIST[1])) throw new Error(`flight: ${k} has no row (with the page read) in the "Proposals that already exist" table of docs/factcheck/flight-facts.md (B1 sourced)`);
        if (/verify/i.test(f.loc || "") || /من الذاكرة/.test(f.note || "")) throw new Error(`flight: ${k}: its own loc or note still marks it unread ("verify" / «من الذاكرة»); correct the record to the page read (B1 sourced)`); } }
    return f.value; };
  const num = (k, use) => { const v = fact(k, use); if (typeof v !== "number") throw new Error(`flight: ${k} must be a number, it is ${JSON.stringify(v)}`); return v; };
  const range = (k, use) => { const m = /^\s*(-?[0-9.]+)\s*[–-]\s*(-?[0-9.]+)\s*$/.exec(String(fact(k, use))); if (!m) throw new Error(`flight: ${k} must be a range a–b`); return [+m[1], +m[2]]; };
  const ftin = (k, use) => { const m = /^(\d+)'-(\d+)"$/.exec(String(fact(k, use))); if (!m) throw new Error(`flight: ${k} must be feet-inches like 36'-1"`); return +m[1] * 12 + +m[2]; };
  const F = (k) => "fact:" + k, R = (k) => "prov:" + k, SH = (p) => "shared:" + p;
  // one entry; v must be finite numbers (or arrays/objects of them, or strings for labels)
  const put = (key, kind, inputs, f, v, extra = {}) => {
    if (P[key]) throw new Error(`flight: ${key} twice`);
    const bad = (x) => (typeof x === "number" ? !Number.isFinite(x) : Array.isArray(x) ? x.some(bad) : x && typeof x === "object" ? Object.values(x).some(bad) : typeof x !== "string");
    if (bad(v)) throw new Error(`flight: ${key} = ${JSON.stringify(v)} is not finite`);
    for (const i of inputs) if (i.startsWith("prov:") && !P[i.slice(5)]) throw new Error(`flight: ${key} uses ${i} before it exists`);
    P[key] = { kind, in: inputs, f, v, ...extra }; return v; };
  const at = (k) => P[k].v;
  const lerp = (xs, ys, x) => { let i = 0; while (i < xs.length - 2 && x > xs[i + 1]) i++; const t = (x - xs[i]) / (xs[i + 1] - xs[i]); return ys[i] + (ys[i + 1] - ys[i]) * t; };
  const AC = "FPH_AC.c172.", B737 = A.AC.b737;

  // the strings and flags (no number): the name, the flight-deck family D9 draws ("ga"), and the flags D4/D5 read (fixed gear, no
  // reverse, no auto-thrust, no autoland flare, no alpha floor; the approach scenario without auto-thrust); freePull (F9): with the
  // protection off a full pull reaches the stall line and the limit loads warn instead of stopping the stick (161 fphStep)
  const FIXED = { "FPH_AC.c172.name": "Cessna 172S", "FD_FAMILY.c172": "ga", "FPH_AC.c172.fixedGear": true, "FPH_AC.c172.noReverse": true, "FPH_AC.c172.athr": false, "FPH_AC.c172.autoland": false,
    "FPH_AC.c172.alphaFloor": false, "FPH_AC.c172.scn.approach.athr": false, "FPH_AC.c172.freePull": true };

  // ---- weight, wing
  const Wlb = num("weight.max_takeoff_landing", "verified"), WL = num("loading.wing", "verified"), PWR = num("engine.power", "verified");
  if (Math.abs(Wlb / PWR - num("loading.power", "verified")) / num("loading.power", "verified") > 0.01) throw new Error("flight: weight / power disagrees with loading.power by more than 1 %");
  const mass = put(AC + "mass", "formula", [F("weight.max_takeoff_landing"), "unit:LB"], "maximum takeoff and landing weight, lb × 0.45359237 (kg); not shown: a display writes the fact itself (weight.max_takeoff_landing, factText)", Wlb * UNIT.LB);
  const S = put(AC + "S", "formula", [F("weight.max_takeoff_landing"), F("loading.wing"), "code:FPH_FT"], "wing area = weight / wing loading (sq ft) × FPH_FT² (m²); cross-checked: weight / power = loading.power within 1 %", Wlb / WL * FT * FT);
  const b = put(AC + "b", "sourced", [F("dim.wingspan"), "unit:IN"], "wing span, feet-inches → inches × 0.0254 (m)", ftin("dim.wingspan", "review") * UNIT.IN);
  const AR = put("@AR", "sourced", [R(AC + "b"), R(AC + "S")], "aspect ratio = span² / area", b * b / S);
  put(AC + "CLa", "sourced", [R("@AR")], "lift slope per radian of a straight finite wing (Helmbold): 2π·AR / (2 + √(AR² + 4))", 2 * Math.PI * AR / (2 + Math.sqrt(AR * AR + 4)));
  const CLa = at(AC + "CLa");

  // ---- flaps (4 detents) and their limits
  const angles = [0, ...String(fact("flaps.settings", "verified")).match(/\d+/g).map(Number)];
  if (angles.length !== 4 || angles[3] !== num("flaps.max", "verified") || angles.slice(1).some((a) => num(`flaps.setting_${a}`, "verified") !== a)) throw new Error("flight: flaps.settings must be three detents (each a flaps.setting_<angle> fact) ending at flaps.max");
  put(AC + "flaps", "formula", [F("flaps.settings"), F("flaps.max")], "detent labels: up (0°) and the three flaps.settings angles", angles.map(String), { show: true });
  const vne = num("speed.vne", "verified");
  put(AC + "Vmo", "formula", [F("speed.vne")], "the never-exceed speed takes the Vmo role (overspeed, the red tape), KIAS", vne, { show: true });
  put(AC + "vfe", "formula", [F("speed.vne"), F("speed.vfe_10"), F("speed.vfe_10_30")], "flap limit speed per detent, KIAS: up = Vne; 10° = speed.vfe_10; 20° and 30° = speed.vfe_10_30", [vne, num("speed.vfe_10", "verified"), num("speed.vfe_10_30", "verified"), num("speed.vfe_10_30", "verified")], { show: true });
  const tf = range("flaps.takeoff_normal", "review")[1];
  if (angles.indexOf(tf) < 0) throw new Error("flight: the upper end of flaps.takeoff_normal is not a detent");
  put(AC + "takeoffFlaps", "sourced", [F("flaps.takeoff_normal"), R(AC + "flaps")], "takeoff detent: the upper end of the normal takeoff range (the IM's short-field setting too)", angles.indexOf(tf));
  put(AC + "apprFlaps", "formula", [F("flaps.max"), R(AC + "flaps")], "approach detent: full flaps, as speed.approach_flaps30", angles.indexOf(num("flaps.max", "verified")));

  // ---- airspeed calibration (IM Fig. 5-1): KIAS → KCAS per flap angle; the simulator flies in CAS (its IAS is EAS ≈ CAS down low)
  const asi = {};
  for (const f of FL) { const m = /^asi\.kcas_flaps(\d+)_(\d+)$/.exec(f.key); if (m) (asi[m[1]] = asi[m[1]] || []).push([+m[2], num(f.key, "review")]); }
  for (const a of ["0", "10", "30"]) { if (!asi[a] || asi[a].length < 2) throw new Error(`flight: the airspeed calibration (asi.kcas_flaps${a}_*) is missing`); asi[a].sort((x, y) => x[0] - y[0]); }
  put(AC + "asi", "sourced", FL.filter((f) => /^asi\.kcas_flaps/.test(f.key)).map((f) => F(f.key)), "airspeed calibration per flap angle: [KIAS, KCAS] rows (normal static source)", asi);
  const cas = (kias, a) => { const t = asi[a]; if (kias < t[0][0] || kias > t[t.length - 1][0]) throw new Error(`flight: ${kias} KIAS is outside the flaps ${a} calibration`); return lerp(t.map((r) => r[0]), t.map((r) => r[1]), kias); };

  // ---- lift: CLmax per detent from the stall table, CL0 from the 737's law
  const arcG = range("speed.arc_green", "verified"), arcW = range("speed.arc_white", "verified");
  if (num("speed.vs_kias_flaps0", "review") !== arcG[0] || num("speed.vs_kias_flaps30", "review") !== arcW[0]) throw new Error("flight: the stall table's KIAS (flaps up / 30°) are not the green / white arc lows");
  const clmax = (vkt) => 2 * mass * G0 / (RHO0 * S * (vkt * KT) ** 2), C = [0, 10, 30].map((a) => clmax(num(`speed.vs_kcas_flaps${a}`, "review")));
  const CLmax = put(AC + "CLmax", "solve", [F("speed.vs_kcas_flaps0"), F("speed.vs_kcas_flaps10"), F("speed.vs_kcas_flaps30"), F("speed.vs_kias_flaps0"), F("speed.vs_kias_flaps10"), F("speed.vs_kias_flaps30"),
    F("speed.arc_green"), F("speed.arc_white"), R(AC + "mass"), R(AC + "S"), R(AC + "flaps"), "code:fphSpeeds (ρ0 = fphAtm(0).rho, FPH_G, FPH_KT)"],
    "CLmax = 2·m·g / (ρ0·S·Vs²) with Vs the IM stall table's KCAS at 2550 lb per flap angle (20° linear between 10° and 30°); their KIAS are the green / white arc lows",
    [C[0], C[1], lerp([10, 30], [C[1], C[2]], 20), C[2]], { to: "fphSpeeds(s).vs1g at the maximum weight = the stall table's KCAS, whose KIAS are the verified arc lows (flaps up, 30°)" });
  const bl = B737.flaps.map(Number), bAs0 = (B737.CLmax[0] - B737.CL0[0]) / B737.CLa, bR = bl.map((_, i) => (i ? (B737.CL0[i] - B737.CL0[0]) / (B737.CLmax[i] - B737.CLmax[0]) : 0));
  const cl00 = CLmax[0] - CLa * bAs0;
  put(AC + "CL0", "solve", [SH("FPH_AC.b737.CL0"), SH("FPH_AC.b737.CLmax"), SH("FPH_AC.b737.CLa"), SH("FPH_AC.b737.flaps"), R(AC + "CLmax"), R(AC + "CLa")],
    "lift at zero alpha per detent, by the 737's law: clean stall alpha = the 737's (CLmax−CL0)/CLa; a flap adds the share of its CLmax gain that the 737's flap of the same angle adds to CL0 (linear in its labels' degrees)",
    angles.map((a, i) => (i ? cl00 + lerp(bl.slice(1), bR.slice(1), Math.max(a, bl[1])) * (CLmax[i] - CLmax[0]) : cl00)),
    { to: "the shared simulator's stall angle of attack: the 737's clean (CLmax − CL0)/CLa, around which fphStep's stall and alpha-protection margins are set, and the 737's split of a flap's lift gain between CL0 and the stall angle" });

  // ---- the airspeed indication: per flap angle, the calibration rows with the stall table's (KIAS, KCAS) pair in front. The pair
  // replaces any calibration row at or below its KIAS: the IM gives the stall speed in both, and its calibration figure starts above
  // the stall (flaps up, 10°) or, at 30°, gives another KCAS for 40 KIAS than the stall table does. fphKias / fphCas (161-p8p.js)
  // interpolate it, mixing two angles' tables by the flap angle (below the stall pair the reading runs straight to 0, as lin does here);
  // the simulator flies in KCAS, a display shows KIAS
  const cal = {};
  for (const a of ["0", "10", "30"]) { const vk = num(`speed.vs_kias_flaps${a}`, "review"), vc = num(`speed.vs_kcas_flaps${a}`, "review");
    cal[a] = [[vk, vc], ...asi[a].filter((r) => r[0] > vk)];
    if (cal[a].some((r, i) => i && !(r[0] > cal[a][i - 1][0] && r[1] > cal[a][i - 1][1]))) throw new Error(`flight: the flaps ${a} indication table (calibration + stall pair) is not increasing`); }
  put(AC + "cal", "sourced", [R(AC + "asi"), ...["0", "10", "30"].flatMap((a) => [F(`speed.vs_kias_flaps${a}`), F(`speed.vs_kcas_flaps${a}`)])],
    "indication table per flap angle: [KIAS, KCAS] rows = the stall table's pair, then the calibration rows above its KIAS (normal static source)", cal);
  const lin = (T, x, i, j) => { if (x < T[0][i]) return x > 0 ? T[0][j] * x / T[0][i] : 0; let n = 0; while (n < T.length - 2 && x > T[n + 1][i]) n++; const p = T[n], q = T[n + 1]; return p[j] + (q[j] - p[j]) * (x - p[i]) / (q[i] - p[i]); };
  const kcasOf = (kias, a) => { if (!cal[a]) throw new Error(`flight: no indication table for flaps ${a}`); return lin(cal[a], kias, 0, 1); };

  // ---- drag: the engine-off polar of the IM glide (best-glide speed and glide ratio) in fphStep's form CD0 + k·(CL − c)²
  const vbg = num("speed.best_glide", "verified"), LD = num("glide.nm_per_1000ft", "review") * UNIT.NM / (1000 * FT), clmd = clmax(cas(vbg, "0")), c = A.cl0ffs;
  const k = 1 / (2 * LD * (clmd - c));
  put(AC + "k", "solve", [F("speed.best_glide"), F("glide.nm_per_1000ft"), R(AC + "asi"), R(AC + "mass"), R(AC + "S"), "code:fphStep induced drag k·(CL−c)², c", "unit:NM"],
    "with CLbg = 2·m·g/(ρ0·S·V²) at the best-glide KIAS in CAS (calibration) and L/D = glide ratio (NM per 1000 ft): k = 1 / (2·L/D·(CLbg − c))", k, { to: "the drag polar's best L/D at the best-glide speed, engine off" });
  put(AC + "CD0", "solve", [R(AC + "k"), F("speed.best_glide"), F("glide.nm_per_1000ft")], "CD0 = k·(CLbg² − c²), so (CD/CL) is least at CLbg; it holds the windmilling propeller and the fixed gear (engine-off glide)", k * (clmd * clmd - c * c), { to: "the best-glide speed and glide ratio, engine off" });
  // flap drag: the airliner whose detents are at the c172's own flap angles (the 747: 10°, 20°, 30°), its value at each, none interpolated
  const B747 = A.AC.b747, b7l = B747.flaps.map(Number);
  if (angles.some((a) => b7l.indexOf(a) < 0)) throw new Error("flight: the 747's flap labels no longer include every c172 flap angle (dCDf is its value at the same angle)");
  put(AC + "dCDf", "shared", [SH("FPH_AC.b747.dCDf"), SH("FPH_AC.b747.flaps"), R(AC + "flaps")], "flap drag per detent: the 747's flap drag coefficient at its detent of the same flap angle (0°, 10°, 20°, 30°)", angles.map((a) => B747.dCDf[b7l.indexOf(a)]));
  put(AC + "dCDg", "formula", [], "no gear drag term: the gear is fixed, its drag is inside CD0", 0);
  put(AC + "dCDs", "formula", [], "no spoilers", 0);

  // ---- engine and propeller: FPH_AC.c172.prop drives the propeller branch of fphStep (fphProp in 161-p8p.js); Tmax/sfc stay for the
  // shared code that reads them (the ground-yaw normaliser, the fly-deck engine page)
  const Pw = put(AC + "prop.P", "formula", [F("engine.power"), "unit:hp"], "rated power, BHP × 550 ft·lbf/s (W)", PWR * HP_W);
  put(AC + "prop.rpm", "formula", [F("engine.power_rpm")], "RPM at rated power", num("engine.power_rpm", "verified"));
  const D = put(AC + "prop.D", "formula", [F("prop.diameter"), "unit:IN"], "propeller diameter, in × 0.0254 (m)", num("prop.diameter", "verified") * UNIT.IN);
  put(AC + "prop.blades", "formula", [F("prop.blades")], "blades", num("prop.blades", "verified"));
  put(AC + "prop.rpmStatic", "formula", [F("engine.static_rpm")], "full-throttle RPM standing still (the propeller model's target)", range("engine.static_rpm", "verified"));
  put(AC + "prop.rpmIdle", "sourced", [F("engine.idle_rpm")], "approximate idle RPM (a descriptive figure, not a limit)", num("engine.idle_rpm", "review"));
  put(AC + "prop.eta", "sourced", [F("phak.prop_efficiency_range")], "propeller efficiency range (general, PHAK), as fractions", range("phak.prop_efficiency_range", "review").map((x) => x / 100));
  put(AC + "prop.lapse", "formula", [], "full-throttle power = P × σ^lapse, σ = fphAtm density ratio: power in proportion to air density (normally aspirated)", 1);
  const Tst = put(AC + "prop.Tstatic", "formula", [R(AC + "prop.P"), R(AC + "prop.D"), "code:fphAtm(0).rho"], "ideal static thrust (momentum theory, figure of merit 1): (2·ρ0·πD²/4·P²)^(1/3), an upper bound", Math.cbrt(2 * RHO0 * Math.PI * D * D / 4 * Pw * Pw));
  const avg = put("@avgas", "sourced", [F("fuel.avgas_lb_per_gal"), "unit:LB"], "avgas, lb per US gallon × 0.45359237 (kg/gal)", num("fuel.avgas_lb_per_gal", "review") * UNIT.LB);
  // the IM cruise row the fuel flow and the propeller are calibrated on: its altitude and RPM are in its key (checked against its note)
  const CR = "perf.cruise_8000_2700_", crm = /^perf\.cruise_(\d+)_(\d+)_$/.exec(CR), calt = +crm[1], crpm = +crm[2], cnote = String(fx(CR + "gph").note || "");
  if (!cnote.includes(calt + " ft") || !cnote.includes(crpm + " RPM")) throw new Error("flight: the cruise row's altitude or RPM is not in its fact's note");
  const gph = num(CR + "gph", "review"), pct = num(CR + "pct_bhp", "review") / 100, ktas = num(CR + "ktas", "review");
  const bsfc = put(AC + "prop.bsfc", "solve", [F("perf.cruise_8000_2700_gph"), F("perf.cruise_8000_2700_pct_bhp"), R("@avgas"), R(AC + "prop.P")], "fuel per energy (kg/J) = the cruise row's fuel flow (gal/h × kg/gal / 3600) ÷ its power (% × P); the propeller branch burns bsfc × shaft power", gph * avg / 3600 / (pct * Pw), { to: "the IM cruise table's fuel flow at its power" });
  put(AC + "galKg", "sourced", [F("fuel.avgas_lb_per_gal"), "unit:LB"], "kg per US gallon of avgas, for the HUD's fuel quantity in gallons (kg ÷ galKg; a quantity, never a flow figure)", avg);
  put(AC + "Tmax", "formula", [R(AC + "prop.Tstatic")], "the jet law's maximum thrust: the static-thrust bound. The propeller branch does not use it; shared code reads it (the ground-yaw normaliser, which a centre-line engine leaves at zero; the fly-deck engine page)", Tst);
  put(AC + "sfc", "solve", [R(AC + "prop.bsfc"), R(AC + "prop.P"), R(AC + "Tmax")], "the jet law's fuel per thrust (kg/N/s) = bsfc × P / Tmax (the propeller branch burns bsfc × shaft power instead; kept for shared code that reads sfc)", bsfc * Pw / Tst, { to: "the piston fuel flow at full power" });
  fact("engine.model", "verified");
  put(AC + "n", "formula", [F("engine.model")], "one engine (engine.model names one)", 1);
  put(AC + "ey", "formula", [R(AC + "n")], "the one engine on the centre line (no lateral offset: no asymmetric yaw, both wing tanks feed it)", [0]);
  put(AC + "eng.bhp", "formula", [F("engine.power")], "rated power, BHP", PWR, { show: true });
  put(AC + "eng.rpm", "formula", [F("engine.power_rpm")], "RPM at rated power", num("engine.power_rpm", "verified"), { show: true });
  put(AC + "eng.redline", "formula", [F("engine.tach_redline")], "tachometer red line, RPM", num("engine.tach_redline", "verified"), { show: true });
  put(AC + "eng.flash", "formula", [F("engine.tach_flash_above")], "the RPM readout flashes above this", num("engine.tach_flash_above", "verified"), { show: true });
  put(AC + "eng.rpmStatic", "formula", [F("engine.static_rpm")], "static full-throttle RPM band", range("engine.static_rpm", "verified"), { show: true });

  // ---- the propeller branch (fphProp): a normally aspirated engine on a fixed-pitch propeller
  //  m = m0 + (1 − m0)·throttle, the manifold fraction (0 when the engine is stopped). The propeller absorbs Cp0·(1 − (J/Jz)²)·ρ·n³·D⁵
  //  (J = V/(n·D)) and the engine gives power ∝ RPM, so RPM² = rpmS²·m·σ^(lapse−1) + (60·V/(D·Jz))²; shaft power = P·RPM/rpm·σ^lapse·m.
  //  Thrust: the actuator disc with the profile efficiency etaP (etaP·power = T·w, T = 2ρ·Ad·(w − V)·w, w solved in closed form). The
  //  glide polar (CD0, k) holds the windmilling propeller, so shaft power takes dCDwm·q·S of drag back off (all of it once the power is at
  //  least that drag × V; none with the engine stopped, which keeps the IM glide). The fuel flow is bsfc × shaft power.
  const lapse = at(AC + "prop.lapse"), rpmR = at(AC + "prop.rpm"), sr = at(AC + "prop.rpmStatic"), CD0v = at(AC + "CD0"), Wn = mass * G0;
  const rpmS = put(AC + "prop.rpmS", "formula", [R(AC + "prop.rpmStatic")], "full-throttle RPM standing still: the middle of the static RPM band", (sr[0] + sr[1]) / 2);
  const m0 = put(AC + "prop.m0", "solve", [R(AC + "prop.rpmIdle"), R(AC + "prop.rpmS")], "manifold fraction at idle throttle = (idle RPM / static RPM)²: standing still, the propeller then turns at the idle RPM", (at(AC + "prop.rpmIdle") / rpmS) ** 2, { to: "the idle RPM standing still (engine.idle_rpm)" });
  const Ad = put(AC + "prop.Ad", "formula", [R(AC + "prop.D")], "propeller disc area πD²/4 (m²)", Math.PI * D * D / 4);
  const sgC = A.dens(calt * FT), rhoC = A.rho(calt * FT), VC = ktas * KT, pwC = pct * Pw;
  const mC = put("@cruise_m", "solve", [F(CR + "pct_bhp"), F(CR + "gph"), R(AC + "prop.P"), R(AC + "prop.rpm"), R(AC + "prop.lapse"), "code:fphAtm density ratio"],
    "manifold fraction of the cruise row: its power ÷ (P × its RPM / rpm × σ^lapse at its altitude); altitude and RPM from the row's key", pct / ((crpm / rpmR) * sgC ** lapse), { to: "the cruise row's power at its RPM and altitude" });
  const nwC2 = crpm * crpm - rpmS * rpmS * mC * sgC ** (lapse - 1);
  if (!(mC > 0 && mC <= 1 && nwC2 > 0)) throw new Error(`flight: the cruise row needs a manifold fraction of ${mC} and leaves ${nwC2} for the windmilling RPM²: the engine law cannot reproduce it`);
  const Jz = put(AC + "prop.Jz", "solve", [F(CR + "ktas"), F(CR + "gph"), R("@cruise_m"), R(AC + "prop.rpmS"), R(AC + "prop.D"), "code:fphAtm density ratio"],
    "advance ratio where the propeller absorbs no power: from RPM² = rpmS²·m·σ^(lapse−1) + (60·V/(D·Jz))² at the cruise row (its RPM, true airspeed, altitude and manifold fraction)", 60 * VC / (D * Math.sqrt(nwC2)), { to: "the cruise row's RPM at its true airspeed and power" });
  const momT = (pe, V, rho) => { if (!(pe > 0)) return 0; const K = pe / (2 * rho * Ad), bb = V * V * V / 27, a = bb + K / 2, r = Math.sqrt(K * (K / 4 + bb)); return pe / (V / 3 + Math.cbrt(a + r) + Math.cbrt(bb * bb / (a + r))); };
  const polar = (q, CL) => q * S * (CD0v + k * (CL - c) ** 2);
  // two conditions, two unknowns (etaP, dCDwm): level flight at the cruise row (its TAS and power), and the sea-level rate of climb at Vy
  // (full throttle, flaps up, the maximum weight); the windmilling drag is all off at both powers (checked below)
  const qC = 0.5 * rhoC * VC * VC, DC = polar(qC, Wn / (qC * S));
  const VY = cas(num("speed.vy_sl", "verified"), "0") * KT, sgY = num("perf.roc_sl", "review") * FT / 60 / VY, qY = 0.5 * RHO0 * VY * VY;
  const DY = polar(qY, Wn * Math.sqrt(1 - sgY * sgY) / (qY * S)) + Wn * sgY, pwY = Pw * Math.sqrt(rpmS * rpmS + (60 * VY / (D * Jz)) ** 2) / rpmR;
  const wmOf = (e) => (DC - momT(e * pwC, VC, rhoC)) / (qC * S), res = (e) => momT(e * pwY, VY, RHO0) + wmOf(e) * qY * S - DY;
  let lo = 0, hi = 1; if (!(res(lo) < 0 && res(hi) > 0)) throw new Error("flight: no propeller profile efficiency in (0, 1) gives both the cruise row and perf.roc_sl");
  for (let i = 0; i < 100; i++) { const mid = (lo + hi) / 2; if (res(mid) > 0) hi = mid; else lo = mid; }
  const etaP = (lo + hi) / 2, dCDwm = wmOf(etaP), eR = at(AC + "prop.eta"), effC = momT(etaP * pwC, VC, rhoC) * VC / pwC, effY = momT(etaP * pwY, VY, RHO0) * VY / pwY;
  if (!(dCDwm > 0 && dCDwm < CD0v)) throw new Error(`flight: the solved windmilling drag ${dCDwm} is not inside (0, CD0)`);
  if ([effC, effY].some((e) => !(e >= eR[0] && e <= eR[1]))) throw new Error(`flight: the solved propeller efficiency (cruise ${effC}, climb ${effY}) is outside phak.prop_efficiency_range`);
  if (pwC < dCDwm * qC * S * VC || pwY < dCDwm * qY * S * VY) throw new Error("flight: the windmilling drag is not all off at the cruise and climb powers (the solve assumes it)");
  const SOLVE_IN = [F(CR + "ktas"), F(CR + "pct_bhp"), F("perf.roc_sl"), F("speed.vy_sl"), R(AC + "asi"), R(AC + "prop.Jz"), R(AC + "prop.Ad"), R(AC + "CD0"), R(AC + "k"), R(AC + "mass"), R(AC + "S"), F("phak.prop_efficiency_range"), "code:fphAtm", "code:fphStep drag CD0 + k·(CL−c)²"];
  const SOLVE_TO = "level flight at the cruise row's TAS and power, and perf.roc_sl at Vy (KIAS → KCAS, sea level, full throttle, flaps up, 2550 lb); the propeller's T·V/power then lies inside phak.prop_efficiency_range at both";
  put(AC + "prop.etaP", "solve", SOLVE_IN, "actuator-disc profile efficiency: the root in (0, 1) of the climb balance once dCDwm is taken from the cruise balance", etaP, { to: SOLVE_TO });
  put(AC + "prop.dCDwm", "solve", [...SOLVE_IN, R(AC + "prop.etaP")], "drag coefficient of the windmilling propeller inside CD0: (cruise drag − cruise thrust) / (q·S) at the row", dCDwm, { to: SOLVE_TO });
  // below the advance ratio of the Vy climb point the profile efficiency falls linearly to etaS·etaP standing still (fphProp): a fixed-pitch
  // blade works far from its design angle at low speed. From that point up the factor is 1, so the climb and cruise balances above hold
  const Jb = put(AC + "prop.Jb", "solve", [F("speed.vy_sl"), R(AC + "asi"), R(AC + "prop.rpmS"), R(AC + "prop.Jz"), R(AC + "prop.D")],
    "advance ratio J = 60·V/(RPM·D) at the Vy climb point (sea level, full throttle, flaps up; RPM by the engine law): the static blend of fphProp ends there",
    60 * VY / (Math.sqrt(rpmS * rpmS + (60 * VY / (D * Jz)) ** 2) * D), { to: "perf.roc_sl at Vy as the etaP solve has it (the blend factor is 1 from the climb point up)" });

  // ---- geometry: the drawn model (content/c172/model-nodes.json, the C7M boxes) placed as 186j places it, and the CG range
  const GEO = rd("content/c172/model-nodes.json").geometry, box = (id) => { const g = GEO[id]; if (!g) throw new Error(`flight: model part ${id} missing from content/c172/model-nodes.json`); return g; };
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity; for (const g of Object.values(GEO)) { x0 = Math.min(x0, g.center[0] - g.size[0] / 2); x1 = Math.max(x1, g.center[0] + g.size[0] / 2); y0 = Math.min(y0, g.center[1] - g.size[1] / 2); }
  const cw = box("cowling_baffling"), fu = box("fuselage"), mw = box("main_wheel_tire"), nw = box("nose_wheel_tire");
  // the seats as a whole: the rails and the three seats, each a part of its own
  const SEATS = ["seats_rails", "pilot_seat", "front_passenger_seat", "rear_seat"], span = (i, k) => SEATS.map(box).map((g) => g.center[i] + (k * g.size[i]) / 2), se = { center: [], size: [] };
  for (const i of [0, 1, 2]) { const a = Math.min(...span(i, -1)), b = Math.max(...span(i, 1)); se.center.push((a + b) / 2); se.size.push(b - a); }
  // the datum is the LOWER front face of the firewall: on the drawing the cowling's joint line is stepped, its lower part (where the nose
  // strut meets the fuselage) ahead of the upper one, so the cowling box's aft face is not the datum. The model's data file gives it
  const dx = rd("data/c172s-training-values.json").values.find((v) => v.id === "cg.datum_x");
  if (!dx || typeof dx.value !== "number" || !(x1 - dx.value < cw.center[0] + cw.size[0] / 2 && x1 - dx.value > nw.center[0] - 0.6)) throw new Error("flight: cg.datum_x (data/c172s-training-values.json) is missing or not between the cowling's front and the nose wheel");
  const fw = x1 - dx.value, cgIn = (num("cg.range_fwd_mtow", "review") + num("cg.range_aft", "review")) / 2;
  const xcg = put("@xcg", "solve", ["model:(all parts: the model's front)", "model:(data/c172s-training-values.json cg.datum_x, measured on the drawing, not verified)", F("cg.range_fwd_mtow"), F("cg.range_aft"), F("cg.datum"), "unit:IN"], "CG along the model (+x forward): the datum (the lower front face of the firewall, cg.datum_x behind the model's front) minus the middle of the CG range at the maximum weight (in aft of the datum)", fw - cgIn * UNIT.IN, { to: "the drawn model" });
  const MD = ["model:fuselage", "model:main_wheel_tire", "model:nose_wheel_tire", "model:seats_rails", "model:(all parts: the box 186j centres)"];
  put(AC + "hm", "solve", [MD[0], MD[4]], "CG height above the ground (wheels down): the fuselage box's centre above the model's lowest point", fu.center[1] - y0, { to: "the drawn model" });
  put(AC + "hb", "solve", [MD[0], MD[4]], "belly height: the fuselage box's bottom above the lowest point", fu.center[1] - fu.size[1] / 2 - y0, { to: "the drawn model" });
  put(AC + "dm", "solve", [MD[1], R("@xcg")], "main axle behind the CG (m)", xcg - mw.center[0], { to: "the drawn model" });
  put(AC + "dn", "solve", [MD[2], R("@xcg")], "nose axle ahead of the CG (m)", nw.center[0] - xcg, { to: "the drawn model" });
  put(AC + "cgX", "solve", [MD[4], R("@xcg")], "CG station from the nose (the model's front)", x1 - xcg, { to: "the drawn model" });
  // the eye's height (D10, the seat view draws the cowling, wings and struts): halfway between the top of the instrument panel and the
  // cabin roof under the wing, so the pilot looks over the glare shield and the cowling; the seats box's top was below the cowling's top
  const dp = box("g1000_displays_gi275"), wk = box("wing_skin"), eyeY = (dp.center[1] + dp.size[1] / 2 + wk.center[1] - wk.size[1] / 2) / 2;
  if (!(eyeY > cw.center[1] + cw.size[1] / 2 && eyeY > dp.center[1] + dp.size[1] / 2 && eyeY < wk.center[1] - wk.size[1] / 2)) throw new Error("flight: the eye is not above the panel and the cowling and under the wing");
  put(AC + "eye", "solve", [...SEATS.map((id) => "model:" + id), "model:g1000_displays_gi275", "model:wing_skin", MD[4]], "pilot eye [right, up, back] in the app's model frame (nose at −L/2): the left front seat (left quarter, front half of the box round the rails and the three seats), halfway up between the top of the instrument panel (the displays box) and the cabin roof under the wing (the wing skin's bottom)",
    [se.center[2] - se.size[2] / 4, eyeY - y0, (x0 + x1) / 2 - (se.center[0] + se.size[0] / 4)], { to: "the drawn model: over the glare shield and the cowling, under the wing (the seat view, 186o)" });
  for (const f of ["thTail", "qmax", "pmax", "rmax", "fin"]) put(AC + f, "shared", [SH("FPH_AC.b737." + f)], { thTail: "tail-strike pitch (deg)", qmax: "pitch-rate limit (rad/s)", pmax: "roll-rate limit (rad/s)", rmax: "ground yaw-rate limit (rad/s)", fin: "yaw stiffness (the c172 has no asymmetric thrust)" }[f] + ", as the 737", B737[f]);

  // ---- speeds, limits and fuel the HUD, the coach and the panel may show (verified facts only)
  const SPD = { vx: "speed.vx_sl", vy: "speed.vy_sl", vxHi: "speed.vx_10000", vyHi: "speed.vy_10000", glide: "speed.best_glide", shortApp: "speed.short_approach", balked: "speed.balked_landing",
    efNoFlap: "speed.engine_fail_after_to_noflap", efFlaps: "speed.engine_fail_after_to_flaps", shortTo: "speed.short_takeoff_50ft", prec: "speed.precautionary", va: "speed.va_2550", vno: "speed.vno", vne: "speed.vne" };
  for (const [n, k2] of Object.entries(SPD)) { const v = num(k2, "verified"); put(AC + "spd." + n, "formula", [F(k2)], k2 + ", KIAS", v, { show: true }); }
  const RNG = { app: "speed.approach_flaps30", appNoFlap: "speed.approach_noflap", climb: "speed.climb_normal", arcWhite: "speed.arc_white", arcGreen: "speed.arc_green", arcYellow: "speed.arc_yellow" };
  for (const [n, k2] of Object.entries(RNG)) { const v = range(k2, "verified"); put(AC + "spd." + n, "formula", [F(k2)], k2 + ", KIAS [low, high]", v, { show: true }); }
  const app = range("speed.approach_flaps30", "verified");
  put(AC + "spd.vref", "formula", [F("speed.approach_flaps30")], "approach reference: the middle of the flaps-30 approach speeds, KIAS (an internal target, not shown: no fact states it; a display shows the range spd.app)", (app[0] + app[1]) / 2);
  // the same speeds in the simulator's airspeed (KCAS through the indication table; never displayed: a display shows the KIAS above):
  // fphSpeeds gives v2 = Vy (the climb speed to hold after takeoff) and vref = the approach reference, plus vy, vx and glide; efUp / efDn =
  // the engine-failure-after-takeoff glide speeds of the IM, flaps up (the flaps-up table) and flaps down (at the takeoff flaps, the
  // configuration the engine-out scenario flies in), for its pilot and coach: the one for the flaps the aircraft has
  const tfa = angles[at(AC + "takeoffFlaps")], vc = { v2: kcasOf(at(AC + "spd.vy"), "0"), vref: kcasOf(at(AC + "spd.vref"), String(angles[at(AC + "apprFlaps")])), vy: kcasOf(at(AC + "spd.vy"), "0"),
    vx: kcasOf(at(AC + "spd.vx"), "0"), glide: kcasOf(at(AC + "spd.glide"), "0"), efUp: kcasOf(at(AC + "spd.efNoFlap"), "0"), efDn: kcasOf(at(AC + "spd.efFlaps"), String(tfa)) };
  put(AC + "vcas", "sourced", [R(AC + "spd.vy"), R(AC + "spd.vref"), R(AC + "spd.vx"), R(AC + "spd.glide"), R(AC + "spd.efNoFlap"), R(AC + "spd.efFlaps"), R(AC + "takeoffFlaps"), R(AC + "apprFlaps"), R(AC + "cal")],
    "speeds in KCAS (the simulator's airspeed) through the indication table: v2 and vy = Vy (flaps up), vref = the approach reference (approach flaps), vx, glide (flaps up), efUp = the engine-failure-after-takeoff glide speed with flaps up (flaps-up table), efDn = the same with flaps down (at the takeoff flaps)", vc);
  const LIM = { nzPos: "load.normal_pos_flaps_up", nzNeg: "load.normal_neg_flaps_up", nzPosFlaps: "load.normal_pos_flaps_down", xwind: "wind.max_demo_xwind", esp: "esp.low_speed_protection" };
  for (const [n, k2] of Object.entries(LIM)) { const v = num(k2, "verified"); put(AC + "lim." + n, "formula", [F(k2)], `${k2} (${FM[k2].unit})`, v, { show: true }); }
  const GAL = { total: "fuel.total", usable: "fuel.usable", perTank: "fuel.per_tank", usablePerTank: "fuel.usable_per_tank", reducedPerTank: "fuel.reduced_usable_per_tank" };
  for (const [n, k2] of Object.entries(GAL)) { const v = num(k2, "verified"); put(AC + "gal." + n, "formula", [F(k2)], k2 + ", US gal", v, { show: true }); }

  // ---- fuel (kg; FPH_FUEL) and start masses (FPH_M0)
  if (num("fuel.per_tank", "verified") * 2 !== num("fuel.total", "verified")) throw new Error("flight: two wing tanks of fuel.per_tank must make fuel.total");
  put("FPH_FUEL.c172.max", "sourced", [F("fuel.usable"), R("@avgas")], "usable fuel, gal × kg/gal", num("fuel.usable", "verified") * avg);
  put("FPH_FUEL.c172.std", "sourced", [F("fuel.reduced_usable_per_tank"), R("@avgas")], "standard load: both tanks at the reduced (tab) fill, 2 × gal × kg/gal", 2 * num("fuel.reduced_usable_per_tank", "verified") * avg);
  put("FPH_FUEL.c172.flow", "sourced", [F("perf.cruise_8000_2700_gph"), R("@avgas")], "cruise burn (kg/h): the IM cruise row's gal/h × kg/gal", gph * avg);
  put("FPH_FUEL.c172.mtow", "formula", [R(AC + "mass")], "planning limit of the takeoff mass: the maximum takeoff weight (kg)", mass);
  put("FPH_FUEL.c172.cen", "formula", [F("fuel.per_tank"), F("fuel.total")], "no centre tank: two wing tanks of fuel.per_tank make fuel.total", 0);
  for (const s of ["gate", "takeoff", "engineout", "approach", "cruise"]) put("FPH_M0.c172." + s, "formula", [R(AC + "mass")], "start mass: the maximum takeoff and landing weight (kg)", mass);
  const svc = FM["perf.service_ceiling"];
  if (svc && svc.status === "verified") put("FPH_CEIL.c172", "formula", [F("perf.service_ceiling")], "service ceiling (ft)", num("perf.service_ceiling", "verified"));
  else put("FPH_CEIL.c172", "shared", ["code:fphCeilFt (an aircraft without a ceiling of its own)"], "no c172 ceiling until perf.service_ceiling (needs_review, unused) is verified (B1): the ceiling the shared fphCeilFt gives an aircraft without its own; this generator switches to that fact once it is verified", A.ceil0);
  put("FE_PAR.c172", "shared", [SH("FE_PAR.b737")], "turbine start constants of the 737 (the c172 has no turbine start: no gate scenario in phase 1, RPM not N1); filled so no lookup falls back silently", A.FE.b737);

  // ---- scenario rows (for D5's scenario table): positions in the simulator's world (runway 36, FPH_RWY)
  const pat = put("@pattern_ft", "sourced", [F("pattern.altitude_typical")], "usual pattern height (ft AGL); scenario text names it without the number", num("pattern.altitude_typical", "review"));
  put(AC + "scn.takeoff.flaps", "sourced", [R(AC + "takeoffFlaps")], "takeoff detent", at(AC + "takeoffFlaps"));
  put(AC + "scn.approach.alt", "sourced", [R("@pattern_ft")], "approach start height: the pattern height (ft)", pat);
  put(AC + "scn.approach.z", "sourced", [R("@pattern_ft"), SH("FPH_RWY.gs"), SH("FPH_RWY.tdz")], "start on the glide path: z = height / tan(glide slope) + touchdown point (m south of the threshold)", pat * FT / Math.tan(A.RWY.gs * Math.PI / 180) + A.RWY.tdz);
  put(AC + "scn.approach.ias", "formula", [R(AC + "spd.vref")], "approach speed, KIAS (internal, not shown: the coach shows the range spd.app)", at(AC + "spd.vref"));
  put(AC + "scn.approach.flaps", "formula", [R(AC + "apprFlaps")], "approach detent", at(AC + "apprFlaps"));
  put(AC + "scn.cruise.alt", "sourced", [F("perf.cruise_8000_2700_gph")], "cruise altitude: the IM cruise row the fuel flow comes from (ft, in the key and the note)", calt);
  put(AC + "scn.cruise.ktas", "sourced", [F("perf.cruise_8000_2700_ktas")], "that row's true airspeed (a calibration target, not shown)", ktas);
  put(AC + "scn.cruise.pct", "sourced", [F("perf.cruise_8000_2700_pct_bhp")], "that row's power, fraction of the rated power", pct);
  put(AC + "scn.cruise.v", "sourced", [R(AC + "scn.cruise.ktas"), R(AC + "scn.cruise.alt"), "code:fphAtm density ratio"], "start speed in the simulator's IAS (EAS): KTAS × √σ(altitude)", ktas * Math.sqrt(A.dens(calt * FT)));
  put(AC + "scn.engineout.flaps", "sourced", [R(AC + "takeoffFlaps")], "takeoff detent (the engine fails after a normal takeoff)", at(AC + "takeoffFlaps"));
  put(AC + "scn.engineout.eng", "formula", [R(AC + "n")], "the engine that fails: the one engine", 0);
  put(AC + "scn.engineout.ias", "formula", [F("speed.engine_fail_after_to_noflap"), F("speed.engine_fail_after_to_flaps")], "speeds after an engine failure on takeoff [flaps up, flaps down], KIAS (coach)", [num("speed.engine_fail_after_to_noflap", "verified"), num("speed.engine_fail_after_to_flaps", "verified")], { show: true });
  // what the scenarios start with, in the simulator's units: airspeed (KCAS), position, throttle (n1, the manifold fraction's share
  // between idle and full) and the engine failure's trigger (a height: an airspeed trigger near the liftoff speed came on the ground or
  // in ground effect)
  put(AC + "scn.approach.cas", "sourced", [R(AC + "vcas")], "approach start airspeed: the approach reference in KCAS", vc.vref);
  put(AC + "scn.approach.x", "formula", [], "start on the extended centre line (no lateral offset, m): on the localizer and the glide path", 0);
  put(AC + "scn.cruise.n1", "solve", [R("@cruise_m"), R(AC + "prop.m0")], "cruise throttle: the cruise row's manifold fraction as (m − m0)/(1 − m0)", (mC - m0) / (1 - m0), { to: "the cruise row's power and RPM at its altitude and true airspeed (level flight, by the propeller solve)" });
  put(AC + "scn.engineout.agl", "sourced", [R(AC + "b"), "code:fphStep ground effect exp(−h/(0.25·b))"], "the engine fails when the aircraft, airborne after the takeoff, climbs through one wingspan above the runway (m): out of ground effect (fphStep's ground-effect term is under 2 % there), in the initial climb", b);

  // ---- the static efficiency etaS, flown in the simulator itself (161-p8p.js with the entries so far, in a vm): the takeoff scenario (its
  //  flaps are the IM short-field flaps) with the IM short-field technique: full throttle against the brakes until the engine is at full
  //  power, brakes off, then a full pull at the airspeed that makes the liftoff speed.short_liftoff_2550 (regula falsi on that airspeed,
  //  around the last one found when that brackets it); etaS so that the ground roll is perf.to_ground_roll (regula falsi on etaS), kept to
  //  3 decimals
  const LOK = num("speed.short_liftoff_2550", "review"), ROLL = num("perf.to_ground_roll", "review"), simA = flightSim(P, FIXED);
  if (at(AC + "flaps")[at(AC + "scn.takeoff.flaps")] !== "10" || !/قلابات 10°/.test(String(fx("speed.short_liftoff_2550").note || ""))) throw new Error("flight: the takeoff scenario's flaps are not the short-field flaps of speed.short_liftoff_2550 (10°)");
  const falsi = (f, a, b, tol, what, fa = f(a), fb = f(b)) => { let side = 0;
    if (!(fa.e < 0 && fb.e > 0)) throw new Error(`flight: ${what}: no root between ${a} and ${b}`);
    for (let i = 0; i < 40; i++) { const m = (a * fb.e - b * fa.e) / (fb.e - fa.e), fm = f(m); if (Math.abs(fm.e) <= tol) return { x: m, ...fm };
      if (fm.e < 0) { a = m; fa = fm; if (side === -1) fb = { ...fb, e: fb.e / 2 }; side = -1; } else { b = m; fb = fm; if (side === 1) fa = { ...fa, e: fa.e / 2 }; side = 1; } }
    throw new Error(`flight: ${what}: did not converge`); };
  let uLast = null;
  const rollAt = (eS) => { const g = (u) => { const r = simA.roll(eS, u); if (!r) throw new Error("flight: the short-field takeoff did not lift off"); return { e: r[1] - LOK, roll: r[0] }; }, what = `the pull airspeed for a liftoff at ${LOK} KIAS`;
    let r = null; if (uLast !== null) { const a = uLast - 1.5, b = uLast + 1.5, fa = g(a), fb = fa.e < 0 ? g(b) : null; if (fb && fb.e > 0) r = falsi(g, a, b, 0.1, what, fa, fb); }
    if (!r) r = falsi(g, LOK - 20, LOK, 0.1, what); uLast = r.x; return r.roll; };
  const eS0 = falsi((eS) => ({ e: rollAt(eS) - ROLL }), 1, 0.2, 1, "the static efficiency for perf.to_ground_roll").x;
  const etaS = put(AC + "prop.etaS", "solve", [F("perf.to_ground_roll"), F("speed.short_liftoff_2550"), R(AC + "prop.Jb"), R(AC + "prop.etaP"), R(AC + "scn.takeoff.flaps"), R(AC + "cal"), "code:161-p8p.js (fphScenario takeoff, fphUpdate, fphKias) flown in a vm"],
    "profile efficiency standing still, as a fraction of etaP (fphProp blends it to 1 at Jb): the root of ground roll(etaS) = perf.to_ground_roll, flown with the IM short-field technique, to 3 decimals", Math.round(eS0 * 1000) / 1000,
    { to: "perf.to_ground_roll with the IM short-field technique (flaps 10°, full throttle before brake release, liftoff at speed.short_liftoff_2550)" });
  if (!(etaS > 0 && etaS < 1)) throw new Error(`flight: the static efficiency ${etaS} is not inside (0, 1)`);
  const effOf = (V, rpm) => { const J = 60 * V / (rpm * D); return etaP * (J < Jb ? etaS + (1 - etaS) * J / Jb : 1); };
  { const ap = at(AC + "apprFlaps"), sgA = A.dens(pat * FT), rhoA = A.rho(pat * FT), VA = vc.vref * KT / Math.sqrt(sgA), gs = A.RWY.gs * Math.PI / 180, qA = 0.5 * rhoA * VA * VA;
    const DA = qA * S * (CD0v + k * (Wn * Math.cos(gs) / (qA * S) - c) ** 2 + at(AC + "dCDf")[ap]) - Wn * Math.sin(gs), wmA = dCDwm * qA * S;
    const thr = (m) => { const rpm = Math.sqrt(rpmS * rpmS * m * sgA ** (lapse - 1) + (60 * VA / (D * Jz)) ** 2), pw = Pw * rpm / rpmR * sgA ** lapse * m; return momT(effOf(VA, rpm) * pw, VA, rhoA) + (pw >= wmA * VA ? 1 : pw / (wmA * VA)) * wmA; };
    if (!(thr(m0) < DA && thr(1) > DA)) throw new Error("flight: the approach glide path needs a throttle outside idle..full");
    let a = m0, b2 = 1; for (let i = 0; i < 100; i++) { const mid = (a + b2) / 2; if (thr(mid) > DA) b2 = mid; else a = mid; }
    put(AC + "scn.approach.n1", "solve", [R(AC + "scn.approach.cas"), R("@pattern_ft"), SH("FPH_RWY.gs"), R(AC + "dCDf"), R(AC + "apprFlaps"), R(AC + "CD0"), R(AC + "k"), R(AC + "prop.etaP"), R(AC + "prop.Jb"), R(AC + "prop.etaS"), R(AC + "prop.dCDwm"), R(AC + "prop.Jz"), R(AC + "prop.m0"), R(AC + "mass"), R(AC + "S"), "code:fphProp, fphStep drag, fphAtm"],
      "approach throttle: thrust = drag − W·sin(glide slope) at the start airspeed, height and flaps (bisection on the manifold fraction m, then (m − m0)/(1 − m0))", ((a + b2) / 2 - m0) / (1 - m0), { to: "a steady descent on the glide slope at the approach reference, flaps 30, from the pattern height" }); }

  // ---- checks: kinds, display rule (verified facts only, at any depth), every table has its entry
  const nums = (x) => (typeof x === "number" ? [x] : Array.isArray(x) ? x.flatMap(nums) : x && typeof x === "object" ? Object.values(x).flatMap(nums) : []);
  const factNums = (v) => (typeof v === "number" ? [v] : (String(v).match(/-?\d+(?:\.\d+)?/g) || []).map(Number));
  const KINDS = new Set(["formula", "solve", "sourced", "shared"]), leaves = (key, seen = new Set()) => { if (seen.has(key)) return []; seen.add(key);
    return P[key].in.flatMap((i) => (i.startsWith("prov:") ? [...(P[i.slice(5)].kind === "formula" ? [] : [`${i} (${P[i.slice(5)].kind})`]), ...leaves(i.slice(5), seen)] : [i])); };
  // B1's kinds, enforced on every entry:
  //  formula  inputs are verified facts, units, the simulator's unit and atmosphere constants (code:) and other formula entries only
  //  sourced  rests, directly or through other entries, on a fact read on its source for the simulator (the D1 record or SOURCED_ELSEWHERE;
  //           while it is needs_review, fact(k, "review") checks that); a formula of it is sourced too
  //  shared   v is the named airliner value itself (one shared: input, deep-equal); or it picks that airliner table's entries at its
  //           detents of the c172's own flap angles (shared:<table>, shared:<its flaps>, prov:FPH_AC.c172.flaps), none interpolated;
  //           or it is the value a piece of shared code gives (one code: input, read from 161-p8p.js here)
  //  solve    says what it reproduces (to); its targets may be verified facts or needs_review facts read on their source
  const reviewed = (key, seen = new Set()) => { if (seen.has(key)) return false; seen.add(key);
    return P[key].in.some((i) => (i.startsWith("fact:") && (FLIGHT.has(i.slice(5)) || SOURCED_ELSEWHERE[i.slice(5)])) || (i.startsWith("prov:") && reviewed(i.slice(5), seen))); };
  const shv = (p) => p.split(".").reduce((o, n) => (o == null ? undefined : o[n]), { FPH_AC: A.AC, FE_PAR: A.FE, FPH_RWY: A.RWY });
  const sharedOk = (e) => { const sh = e.in.filter((i) => i.startsWith("shared:")).map((i) => i.slice(7)), co = e.in.filter((i) => i.startsWith("code:"));
    if (sh.length === 1 && e.in.length === 1) return JSON.stringify(shv(sh[0])) === JSON.stringify(e.v);
    if (sh.length === 0 && co.length === 1 && e.in.length === 1) return true;
    if (sh.length === 2 && e.in.length === 3 && e.in[2] === R(AC + "flaps") && Array.isArray(e.v)) { const tab = shv(sh[0]), lab = (shv(sh[1]) || []).map(Number), fl = at(AC + "flaps").map(Number);
      return Array.isArray(tab) && e.v.length === fl.length && fl.every((a, i) => lab.indexOf(a) >= 0 && e.v[i] === tab[lab.indexOf(a)]); }
    return false; };
  for (const [key, e] of Object.entries(P)) {
    for (const i of e.in) if (i.startsWith("fact:") && !FM[i.slice(5)]) throw new Error(`flight: ${key} names fact ${i.slice(5)}, which does not exist`);
    if (!KINDS.has(e.kind)) throw new Error(`flight: ${key}: unknown kind ${e.kind}`);
    if (e.kind === "solve" && !e.to) throw new Error(`flight: ${key}: a solve entry says what it reproduces (to)`);
    if (e.kind === "formula") { const bad = e.in.filter((i) => !(i.startsWith("unit:") || i.startsWith("code:") || (i.startsWith("fact:") && FM[i.slice(5)].status === "verified") || (i.startsWith("prov:") && P[i.slice(5)].kind === "formula")));
      if (bad.length) throw new Error(`flight: ${key} is a formula but rests on ${bad.map((i) => (i.startsWith("prov:") ? `${i} (${P[i.slice(5)].kind})` : i.startsWith("fact:") ? `${i} (${FM[i.slice(5)].status})` : i)).join(", ")} (B1 formula: verified facts and math/unit constants only)`); }
    if (e.kind === "sourced" && !reviewed(key)) throw new Error(`flight: ${key} is sourced but rests on no fact of the D1 record (B1 sourced)`);
    if (e.kind === "shared" && !sharedOk(e)) throw new Error(`flight: ${key} is shared but its value is not the named airliner value (B1 shared: name the value it copies)`);
    if (e.show) { const L = leaves(key), bad = L.filter((i) => !(i.startsWith("fact:") && FM[i.slice(5)].status === "verified") && !i.startsWith("unit:"));
      if (e.kind !== "formula" || bad.length) throw new Error(`flight: ${key} is shown but rests on ${e.kind !== "formula" ? e.kind : bad.join(", ")} (B1: shown numbers come from verified facts only)`);
      // and each number it holds is written in one of those facts as it is: no conversion, midpoint or other derived number is shown
      const stated = new Set(L.filter((i) => i.startsWith("fact:")).flatMap((i) => factNums(FM[i.slice(5)].value))), not = nums(e.v).filter((x) => !stated.has(x));
      if (not.length) throw new Error(`flight: ${key} is shown but ${not.join(", ")} is not a number its facts state (B1: a shown number is a verified fact's own value)`); } }
  for (const t of FLIGHT_TABLES) if (![...Object.keys(P), ...Object.keys(FIXED)].some((k) => k === t + ".c172" || k.startsWith(t + ".c172."))) throw new Error(`flight: no entry for ${t}.c172`);

  // the file: FPH_PROV (all numbers) + a number-free installer (copies each v, then FIXED, into its table)
  const json = JSON.stringify({ c172: P }).replace(/[\u2028\u2029<]/g, (ch) => "\\u" + ch.charCodeAt(0).toString(16).padStart(4, "0"));
  const inst = (await esbuild.transform(installCode(FIXED), { loader: "js", target: ["es2018"], charset: "utf8", minifyWhitespace: true, legalComments: "none" })).code.trim();
  return header("flight", "content/facts + facts.d (verified facts; needs_review ones only as sourced inputs or solve targets), content/c172/model-nodes.json, and the airliner values of 161-p8p.js / 123-x_fly_deck~fe.js", "the c172 entries of the flight simulator's aircraft-keyed tables, with FPH_PROV")
    + "/* Numbers live ONLY in FPH_PROV.c172 (kind formula / solve / sourced / shared, inputs, formula text, value v; show:true = may be displayed: verified facts only).\n   The installer copies each v into its table when the table exists (161-p8p.js and the fly-deck files load before this one). */\n"
    + `var FPH_PROV=${json};\n${inst}\n`;
}

export const TARGETS = {
  model: { file: "src/js/186g-x_c172_model.gen.js", build: modelCode },
  data: { file: "src/js/186h-x_c172_data.gen.js", build: dataCode },
  cockpit: { file: "src/js/186i-x_c172_ck.gen.js", build: cockpitCode, check: cockpitCheck },
  air: { file: "site/v2/motion/air172.js", build: airCode, module: true /* read by site/v2, not a piece of the app's page */ },
  motion: { file: "src/js/186q-x_c172_motion.gen.js", build: motionCode },
  flight: { file: "src/js/161b-x_fly_c172.gen.js", build: flightCode },
};

// what must never be in a generated file (the same list, written out again, is in tests/c172_gen_test.mjs): a paid field or its English
// sibling (*_en, CLAUDE.md) as an object key
const PAID_KEY = /(?<![.\w$])(["']?)(?:objectives|choices|explain|description|location|inspection|pilot_notes|phase|step|sim_intro|sim_realign|fail_intro|effect)_(?:ar|en)\1\s*:|BIRJIS_C172_REVIEW/;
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
