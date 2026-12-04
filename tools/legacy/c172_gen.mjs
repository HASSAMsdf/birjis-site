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
// Every output is built with esbuild target es2018 (the app's one script parses at ES2018 today; ?. ?? and catch{} are lowered, so
// older phones keep the whole app), charset utf8 (Arabic stays readable for the leak probes) and is checked here, and again in
// tests/c172_gen_test.mjs, for strings that would break the page or leak: </script, <script, <!--, a line starting -->, import(,
// the review copy's markers and a paid field used as an object key.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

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

export const TARGETS = {
  model: { file: "src/js/186g-x_c172_model.gen.js",
    build: async () => header("model", "site/v2/viewer/model.js", "the v2 model on the app's three r128 (prefix C7M)")
      + await iife("C7M", 'export { buildC172, SYS, CYL } from "./site/v2/viewer/model.js";', [r128]) },
};

// what must never be in a generated file (the same list, written out again, is in tests/c172_gen_test.mjs)
const PAID_KEY = /(?<![.\w$])(["']?)(?:objectives_ar|choices_ar|explain_ar|description_ar|location_ar|inspection_ar|pilot_notes_ar)\1\s*:|BIRJIS_C172_REVIEW/;
export const FORBIDDEN = [[/<\/?script/i, "<script or </script (ends the page's script)"], [/<!--/, "<!-- (HTML comment in a classic script)"], [/^\s*-->/m, "a line starting --> (HTML comment)"],
  [/\bimport\s*\(/, "import( (the page is one classic script)"], [/نسخة المراجعة/, "the review copy's name"], [/href="atlas\.html"|index\.html#E|#part-/, "a review-copy link"], [PAID_KEY, "a paid field as an object key, or the review payload"]];
export function problems(code) { return FORBIDDEN.filter(([re]) => re.test(code)).map(([, what]) => what); }

export async function generate(name) {
  const t = TARGETS[name]; if (!t) throw new Error(`unknown target ${name} (${Object.keys(TARGETS).join(", ")})`);
  const code = await t.build(), bad = problems(code); if (bad.length) throw new Error(`${t.file}: ${bad.join("; ")}`);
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
