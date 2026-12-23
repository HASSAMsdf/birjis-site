// node tools/motion/put.mjs <file.json>: puts motion blocks into the lesson files. The file holds [{ "id": "E067", "after": 3, "block": {…the motion block…} }, …].
// "after" is the index in body[] of the block it comes after (counted without any motion block). A lesson that has a motion gets the new one in its place;
// the facts that the steps or the scene name are added to facts_used. Nothing else in the lesson changes.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
for (const { id, after, block } of JSON.parse(fs.readFileSync(process.argv[2], "utf8"))) {
  const f = path.join(ROOT, "content/c172/lessons", id[0] === "E" ? "engineer" : "pilot", id + ".json"), src = fs.readFileSync(f, "utf8"), d = JSON.parse(src), old = d.body.length; d.body = d.body.filter((b) => b.type !== "motion");
  if (!Number.isInteger(after) || after < 0 || after >= d.body.length) throw new Error(`${id}: after ${after} (0 to ${d.body.length - 1})`);
  const b = { type: "motion", kind: block.kind, scene: block.scene, caption: block.caption, caption_en: block.caption_en, steps: block.steps }; d.body.splice(after + 1, 0, b);
  const sf = path.join(ROOT, "site/v2/motion/scenes", block.scene + ".js"), sc = fs.existsSync(sf) ? (await import(pathToFileURL(sf))).default.facts || [] : [], keys = [...JSON.stringify(b).matchAll(/\{\{fact:([a-z0-9_.]+)\}\}/g)].map((m) => m[1]); for (const k of [...keys, ...sc]) if (!d.facts_used.includes(k)) d.facts_used.push(k);
  const out = JSON.stringify(d, null, /^\{\n {2}"/.test(src) ? 2 : 1) + (src.endsWith("\n") ? "\n" : ""); fs.writeFileSync(f, out); console.log(`${id}: motion ${block.scene} after block ${after} (${d.body[after].type}), ${d.body.length === old ? "replaced" : "added"}`);
}
