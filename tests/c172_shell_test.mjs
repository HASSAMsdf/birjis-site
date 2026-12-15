// The Cessna's outside (site/v2/viewer/c172-shell.bin) read by site/v2/viewer/shell.js: every piece whole and sane, named after model.js's
// meshes and catalog parts, the hinges and landmarks model.js needs, the base64 path the app uses, and nothing from the GLB's names.
// node tests/c172_shell_test.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { decodeShell, shellBytes } from "../site/v2/viewer/shell.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bin = fs.readFileSync(path.join(ROOT, "site/v2/viewer/c172-shell.bin"));
let bad = 0; const fail = (m) => { bad++; console.log("FAIL", m); };
const S = decodeShell(new Uint8Array(bin));
const catalog = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, "content/catalog/parts.json"), "utf8")).parts.map((p) => p.id || p.part_id));
const MATS = new Set(["paint", "stripe", "stripe2", "glass", "metal", "dark", "rubber", "liner", "exhaust", "prop", "tip", "light_red", "light_green", "light_white"]);
let tris = 0;
for (const p of S.pieces) {
  const n = p.position.length / 3; tris += p.index.length / 3;
  if (!catalog.has(p.part)) fail(`${p.name}: part ${p.part} is not in content/catalog/parts.json`);
  if (!MATS.has(p.mat)) fail(`${p.name}: material ${p.mat} is not one of model.js's`);
  if (!p.index.length || p.index.length % 3) fail(`${p.name}: ${p.index.length} indices`);
  for (const i of p.index) if (i >= n) { fail(`${p.name}: index ${i} past ${n} vertices`); break; }
  for (let i = 0; i < p.position.length; i++) if (!Number.isFinite(p.position[i]) || Math.abs(p.position[i]) > 12) { fail(`${p.name}: position ${p.position[i]}`); break; }
  for (let i = 0; i < n; i++) { const l = Math.hypot(p.normal[i * 3], p.normal[i * 3 + 1], p.normal[i * 3 + 2]); if (Math.abs(l - 1) > 1e-3) { fail(`${p.name}: normal length ${l}`); break; } }
}
const names = S.pieces.map((p) => p.name);
if (new Set(names).size !== names.length) fail("two pieces share a name");
for (const nm of ["fuselage_mesh", "cabin_liner", "firewall_face", "cabin_windows", "door_skin", "door_liner", "door_windows", "door_seams", "windshield_mesh", "cowling_baffling_mesh", "air_inlets",
  "wing_skin_r", "wing_skin_l", "wingtip_mesh", "nav_light_r", "nav_light_l", "wing_flaps_r_mesh", "wing_flaps_l_mesh", "aileron_r_mesh", "aileron_l_mesh", "elevator_mesh", "elevator_trim_tab_mesh",
  "rudder_mesh", "vertical_stabilizer_mesh", "horizontal_stabilizer_mesh", "propeller_blades", "propeller_tips", "spinner_mesh", "main_wheel_tire_mesh", "nose_wheel_tire_mesh"]) if (!names.includes(nm)) fail("no piece " + nm);
for (const h of ["wing_flaps_r", "wing_flaps_l", "aileron_r", "aileron_l", "elevator", "rudder", "prop"]) { const v = S.hinges[h]; if (!v || v.p.length !== 3 || Math.abs(Math.hypot(...v.a) - 1) > 1e-3) fail("hinge " + h); }
for (const h of ["wing_flaps_r", "wing_flaps_l", "aileron_r", "aileron_l"]) if (S.hinges[h].a[2] < 0.9) fail(`hinge ${h} does not point right (model.js's sign rule)`);
for (const k of ["firewall_x", "spinner_back_x", "hub", "windshield_base", "door", "lining_rear_x", "htail", "tail_x", "wheels", "sections", "wing", "fin"]) if (S.marks[k] === undefined) fail("no landmark " + k);
// the left and right control surfaces are mirror images about their hinges
for (const id of ["wing_flaps", "aileron"]) { const r = S.pieces.find((p) => p.name === id + "_r_mesh"), l = S.pieces.find((p) => p.name === id + "_l_mesh");
  const zr = Math.max(...r.position.filter((_, i) => i % 3 === 2)), zl = Math.min(...l.position.filter((_, i) => i % 3 === 2)); if (Math.abs(zr + zl) > 0.01) fail(`${id}: right reaches z ${zr}, left ${zl}`); }
// the app's base64 path gives the same bytes
const back = shellBytes(bin.toString("base64")); if (back.length !== bin.length || !back.every((v, i) => v === bin[i])) fail("shellBytes(base64) differs from the file");
// no name or brand from the source model
const head = bin.subarray(8, 8 + bin.readUInt32LE(4)).toString("utf8");
for (const w of ["Cessna", "Skyhawk", "Textron", "Garmin", "Lycoming", "Fuselage", "Wing_L", "NavLight", "trial"]) if (head.includes(w) && !(w === "trial" && head.includes("trial-c172.glb"))) fail("the header carries " + w);
console.log(`c172_shell_test: ${S.pieces.length} pieces, ${tris} triangles, ${bin.length} bytes${bad ? `, ${bad} failures` : ", all good"}`);
process.exit(bad ? 1 : 0);
