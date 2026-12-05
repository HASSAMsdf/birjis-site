#!/usr/bin/env node
// Prints what a GLB costs (size, triangles, meshes, materials, textures) and which of the 100 part ids of content/catalog/parts.json it
// has as named nodes (also accepts <id>_l / <id>_r and the extras.part_id custom property). usage: node tools/3d/inspect.mjs model.glb
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions"; import { MeshoptDecoder } from "meshoptimizer";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), file = process.argv[2];
if (!file || !fs.existsSync(file)) { console.error("usage: node tools/3d/inspect.mjs model.glb"); process.exit(1); }
await MeshoptDecoder.ready; const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder }).read(file), root = doc.getRoot(); let tris = 0;
for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { const i = p.getIndices(), pos = p.getAttribute("POSITION"); tris += Math.round((i ? i.getCount() : pos.getCount()) / 3); }
const names = new Set(); for (const n of root.listNodes()) { names.add(n.getName()); const x = n.getExtras(); if (x && x.part_id) names.add(String(x.part_id)); }
const ids = JSON.parse(fs.readFileSync(path.join(ROOT, "content/catalog/parts.json"))).parts.map((p) => p.id);
const have = ids.filter((id) => names.has(id) || names.has(id + "_l") || names.has(id + "_r"));
console.log(`${path.basename(file)}: ${(fs.statSync(file).size / 1048576).toFixed(2)} MB · triangles ${tris} · meshes ${root.listMeshes().length} · materials ${root.listMaterials().length} · textures ${root.listTextures().length} · nodes ${root.listNodes().length}`);
console.log(`named teaching parts: ${have.length}/100${have.length < 100 ? " · missing: " + ids.filter((id) => !have.includes(id)).join(", ") : ""}`);
