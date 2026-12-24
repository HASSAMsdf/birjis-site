// The motion scenes without a browser (tools/SPEC.md): every picture depends on p alone (seek anywhere, back and forth), no NaN reaches the
// canvas, every word drawn in English has a pair, and each lesson block points to a scene of its own kind with steps inside 0..1.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
import { SCENES } from "../site/v2/motion/scenes/index.js";
import { scenePacks } from "../tools/motion/pack.mjs"; import * as draw from "../site/v2/motion/draw.js"; import * as kit from "../site/v2/motion/kit.js";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), THREE = createRequire(import.meta.url)("three"), AR = /[\u0600-\u06ff]/;
const C = { bg: "#09090B", panel: "#111114", ink: "#FAFAFA", muted: "#A1A1AA", line: "#27272A", accent: "#FFB23E", power: "#F0705F", caution: "#E0A642", fuel: "#5FA4EA", hyd: "#52C28A", ctrl: "#5FA4EA", sys: "#3CC4C6", struct: "#8A8F98" };
const FACTS = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, "content/facts/c172s.json"), "utf8")).map((f) => [f.key, `${f.value} ${f.unit || ""}`]));
// a canvas that writes down what is done to it
function pad() { const ops = [], text = [], st = { font: "14px x", globalAlpha: 1 }; const g = new Proxy(st, { get(o, k) { if (k in o) return o[k]; if (k === "measureText") return (t) => ({ width: String(t).length * 7, actualBoundingBoxAscent: 9, actualBoundingBoxDescent: 3 });
    if (k === "canvas") return { width: 700, height: 700 }; if (k === "createLinearGradient" || k === "createRadialGradient") return () => ({ addColorStop() {} });
    return (...a) => { for (const v of a) if (typeof v === "number" && !Number.isFinite(v)) throw new Error(`${String(k)}(${a})`); if (k === "fillText" || k === "strokeText") text.push(String(a[0])); ops.push([k, ...a.map((v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : String(v)))].join(" ")); }; },
  set(o, k, v) { if (typeof v === "number" && !Number.isFinite(v)) throw new Error(`${String(k)} = ${v}`); o[k] = v; ops.push(`${String(k)}=${v}`); return true; } }); return { g, ops, text }; }
const env = (s, lang, at) => ({ lang, dpr: 1, reduced: false, t: (a) => (lang === "en" ? (s.labels && s.labels[a]) || a : a), fact: (k) => FACTS[k] || "", at });
const PS = [0, 0.03, 0.11, 0.2, 0.29, 0.37, 0.45, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9, 0.97, 1], SIZES = [[358, 358], [724, 452], [300, 300]];
const built = {};
function picture(s, p, W, H, lang) {
  const k = pad();
  if (!s.three) s.draw(k.g, W, H, p, C, env(s, lang));
  else if (s.three === "aircraft") { if (s.rect) s.rect(W, H); /* the app asks for the 3D part of the stage first (186r) */ k.ops.push(JSON.stringify(s.view(p, C))); if (s.over) s.over(k.g, W, H, p, C, env(s, lang, () => [W * 0.4, H * 0.3])); }
  else { const o = built[s.id] || (built[s.id] = s.build(THREE)), v = s.pose(o, p); o.root.updateMatrixWorld(true); for (const n of [...v.pos, ...v.target, v.fov]) assert.ok(Number.isFinite(n)); o.root.traverse((m) => k.ops.push(m.visible + m.matrixWorld.elements.map((x) => x.toFixed(6)).join()));
    if (s.over) s.over(k.g, W, H, p, C, env(s, lang, (id) => { assert.ok(o.at[id], `${s.id}: no mark ${id}`); return [W * 0.4, H * 0.3]; })); }
  return k;
}
for (const s of Object.values(SCENES)) {
  test(`${s.id}: the same p gives the same picture, whatever came before`, () => { for (const [W, H] of SIZES) { const first = PS.map((p) => picture(s, p, W, H, "ar").ops.join("\n")); for (let i = PS.length - 1; i >= 0; i--) assert.equal(picture(s, PS[i], W, H, "ar").ops.join("\n"), first[i], `p ${PS[i]} at ${W}x${H}`); assert.ok(new Set(first).size > 6, "the picture moves"); } });
  test(`${s.id}: labels in both languages`, () => { const seen = new Set(); for (const p of PS) { for (const t of picture(s, p, 724, 452, "en").text) assert.ok(!AR.test(t), `Arabic in the English picture: ${t}`); for (const t of picture(s, p, 724, 452, "ar").text) seen.add(t); } assert.ok([...seen].some((t) => AR.test(t)), "Arabic labels are drawn"); for (const [a, e] of Object.entries(s.labels)) assert.ok(AR.test(a) && !AR.test(e), a); });
}
// the pages do not run the scene files but their packed texts (tools/motion/pack.mjs): a helper written after the scene's end was lost there once, and two lessons had no picture
const PACKED = {}, packs = await scenePacks("G"); for (const t of Object.values(packs)) new Function("G", t)({ draw, kit, add: (s) => { PACKED[s.id] = s; } });
test("the packed scenes draw what their files draw", () => { const bad = []; for (const s of Object.values(SCENES)) { const q = PACKED[s.id]; if (!q) { bad.push(`${s.id}: not packed`); continue; }
  try { for (const p of PS) { const a = picture(s, p, 724, 452, "ar").ops.join("\n"); delete built[s.id]; const b = picture(q, p, 724, 452, "ar").ops.join("\n"); delete built[s.id]; if (a !== b) { bad.push(`${s.id}: another picture at ${p}`); break; } } } catch (e) { bad.push(`${s.id}: ${e.message}`); } }
  assert.deepEqual(bad, []); });
test("lesson blocks: a scene of the same kind, steps in order", () => { let n = 0; for (const t of ["engineer", "pilot"]) for (const f of fs.readdirSync(path.join(ROOT, "content/c172/lessons", t))) for (const b of JSON.parse(fs.readFileSync(path.join(ROOT, "content/c172/lessons", t, f), "utf8")).body.filter((x) => x.type === "motion")) { n++; const s = SCENES[b.scene]; assert.ok(s, `${f}: ${b.scene}`); assert.equal(s.kind, b.kind, f); assert.equal(b.steps[0].at, 0, f); b.steps.reduce((a, x) => { assert.ok(x.at > a && x.at < 1, `${f}: ${x.at}`); return x.at; }, -1); } assert.equal(n, Object.keys(SCENES).length, "every scene is used once"); });
