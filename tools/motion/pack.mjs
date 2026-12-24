// The lessons' motions as texts for a page: one core (player.js, kit.js, draw.js) and one text a scene, so that a page starts only the scenes
// of the lesson that is open, and a copy can keep a module's scenes beside its words. Used by tools/legacy/c172_gen.mjs (186q) and
// tools/pages/review_book.mjs (lessons.html). The core makes a global with {SCENES, add, draw, kit, …}; a scene's text calls <global>.add(scene).
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import * as esbuild from "esbuild";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), DIR = path.join(ROOT, "site/v2/motion/scenes");
/** the scenes that scenes/index.js lists (tools/motion/index.mjs), in its order: a scene file that is not listed yet stays out */
export const sceneIds = () => [...fs.readFileSync(path.join(DIR, "index.js"), "utf8").matchAll(/^import (\w+) from "\.\/\1\.js";$/gm)].map((m) => m[1]);
const IMP = /^import\s*\{([^}]*)\}\s*from\s*"\.\.\/(draw|kit)\.js";?[ \t]*$/gm, DEF = /^export default /gm;
/** one scene as a script (what the file writes after its scene is kept: the scene is returned at the very end); a scene file has only `import { … } from "../draw.js"` or "../kit.js" and one `export default {…}` (docs/MOTIONS-HOWTO.md) */
export async function sceneCode(id, global) {
  const src = fs.readFileSync(path.join(DIR, `${id}.js`), "utf8"), n = (src.match(DEF) || []).length;
  const body = src.replace(IMP, (_, names, mod) => `const {${names.replace(/\s+as\s+/g, ":")}} = mo$.${mod};`).replace(DEF, "const mo$s = ");
  if (n !== 1 || /^(import|export)\b/m.test(body)) throw new Error(`motion scene ${id}: it needs one «export default» at the start of a line, and imports only from ../draw.js or ../kit.js`);
  return (await esbuild.transform(`${global}.add(((mo$) => {\n${body}\nreturn mo$s;\n})(${global}));`, { minify: true, target: "es2018", charset: "utf8", loader: "js", sourcefile: `${id}.js` })).code.trim();
}
/** {id: text} of all scenes (or of `ids`) */
export const scenePacks = async (global, ids = sceneIds()) => Object.fromEntries(await Promise.all(ids.map(async (i) => [i, await sceneCode(i, global)])));
/** the lines of an entry that makes the core */
export const CORE = 'export * as draw from "./site/v2/motion/draw.js"; export * as kit from "./site/v2/motion/kit.js"; export { mount, mountAll, sweep } from "./site/v2/motion/player.js"; export const SCENES = {}; export const add = (s) => { SCENES[s.id] = s; };';
/** {module: [scene ids]} by the lessons that show them; `lessons` {id: lesson}. A scene that two modules show is in both */
export const scenesByModule = (lessons) => { const by = {}; for (const L of Object.values(lessons)) for (const b of L.body || []) if (b.type === "motion") (by[L.module] ||= new Set()).add(b.scene); return Object.fromEntries(Object.entries(by).map(([m, s]) => [m, [...s].sort()])); };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const P = await scenePacks("C7MO"), z = Object.entries(P).map(([i, t]) => [i, Buffer.byteLength(t)]).sort((a, b) => b[1] - a[1]);
  console.log(`${z.length} scenes, ${Math.round(z.reduce((a, [, n]) => a + n, 0) / 1024)} KB; the largest: ${z.slice(0, 5).map(([i, n]) => `${i} ${n}`).join(", ")}`); }
