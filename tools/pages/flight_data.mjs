// The three big data files of the live cockpit, as its page gets them (finding A16-4, decision ق207). data/*.json carry where every
// number and every function was read (condition, source, sourceUrl, src, why, confirm_why...): the generators, the tests and the
// documents read those notes, the page reads none of them. So the bundle of site/v2/flight takes the same files without them.
//   DROP              file -> the fields left out: top = keys of the file itself, rows = [array, keys of each row], deep = a pattern of
//                     keys at any depth. Nothing else changes: every other field, its value and the order of the rows stay.
//   slim(rel, json)   the file (parsed) as the page gets it; the input is not touched
//   flightData(root)  the esbuild plugin: the imports of these files by a module of site/v2/flight/ (tools/pages/build.mjs)
// A field the page starts to read must leave DROP first: tests/sim/bundle_data.test.mjs runs the simulator on data whose dropped
// fields report every read, and looks for their names in the page's code.
import fs from "node:fs";
import path from "node:path";

export const FLIGHT_DIR = "site/v2/flight/";
export const DROP = {
  "data/c172s-training-values.json": { top: ["about", "frame"], rows: ["values", ["condition", "source", "sourceUrl"]] },
  "data/cockpit-controls.json": { top: ["about"], rows: ["controls", ["src", "confirmed", "confirm_why", "confirm_why_ar", "fn_en"]] },
  "data/avionics.json": { top: ["about", "sources"], deep: /^(src|why|note|confirmed|\w+_(why|note|confirmed))$/ },
};

const without = (o, drop) => Object.fromEntries(Object.entries(o).filter(([k]) => !drop(k)));
const deepWithout = (x, drop) => (Array.isArray(x) ? x.map((y) => deepWithout(y, drop))
  : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([k]) => !drop(k)).map(([k, v]) => [k, deepWithout(v, drop)])) : x);

export function slim(rel, json) {
  const d = DROP[rel];
  if (!d) throw new Error(`flight_data: no rule for ${rel}`);
  let out = without(json, (k) => d.top.includes(k));
  if (d.rows) { const [arr, keys] = d.rows; out = { ...out, [arr]: out[arr].map((r) => without(r, (k) => keys.includes(k))) }; }
  if (d.deep) out = deepWithout(out, (k) => d.deep.test(k));
  return out;
}

export function flightData(root) {
  return { name: "birjis-flight-data", setup(b) {
    b.onResolve({ filter: /\/data\/[\w-]+\.json$/ }, (a) => {
      const from = a.importer ? path.relative(root, a.importer).split(path.sep).join("/") : "", rel = path.relative(root, path.resolve(a.resolveDir, a.path)).split(path.sep).join("/");
      return from.startsWith(FLIGHT_DIR) && DROP[rel] ? { path: rel, namespace: "birjis-flight-data" } : undefined;
    });
    b.onLoad({ filter: /.*/, namespace: "birjis-flight-data" }, (a) => ({ loader: "json", contents: JSON.stringify(slim(a.path, JSON.parse(fs.readFileSync(path.join(root, a.path), "utf8")))),
      watchFiles: [path.join(root, a.path)] }));
  } };
}
