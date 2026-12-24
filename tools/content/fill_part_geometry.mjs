#!/usr/bin/env node
// Fills camera {pos,target} and explode [x,y,z] of content/c172/parts/<id>.json from the 3D model (content/c172/model-nodes.json,
// written by npm run check:3d), and mesh_nodes = [id]. usage: node tools/content/fill_part_geometry.mjs [ids...] (no ids = all files)
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const G = JSON.parse(fs.readFileSync(path.join(ROOT, "content/c172/model-nodes.json"))).geometry || {};
const dir = path.join(ROOT, "content/c172/parts"); const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
let n = 0;
for (const id of ids) { const f = path.join(dir, id + ".json"); if (!fs.existsSync(f) || !G[id]) { console.log("skip", id); continue; }
  const P = JSON.parse(fs.readFileSync(f)), { center: c, size: s, explode } = G[id], d = Math.max(1.2, Math.hypot(...s) * 1.8);
  P.camera = { pos: [Math.round((c[0] + d * 0.55) * 100) / 100, Math.round((c[1] + d * 0.45) * 100) / 100, Math.round((c[2] - d * 0.75) * 100) / 100], target: c };
  if (G[id].camera) P.camera = G[id].camera;   // a small part (site/v2/viewer/parts/): close to one piece of it (model.js closeUp)
  P.explode = explode; P.mesh_nodes = [id]; fs.writeFileSync(f, JSON.stringify(P, null, 1) + "\n"); n++; }
console.log(`filled ${n} part file(s)`);
