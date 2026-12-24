// The state of the expansions (stages 9 to 11), counted from the files and never typed by hand: docs/C172-EXPANSION-PROGRESS.md.
// usage: node tools/expansion_status.mjs [--check]     (writes the page; --check fails when it is not up to date)
// A row of docs/C172-EXPANSION-*.md is  todo → catalog (named in content/catalog/expansion.json) → written (its file is there, a lesson with
// its motion, a part with a shape on the model) → checked (named in "checked": an independent reviewer passed it) ; "blocked": {id: reason}.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8"), js = (p) => JSON.parse(rd(p));
const X = js("content/catalog/expansion.json"), REL = new Set([...X.lessons, ...X.parts]), CHK = new Set(X.checked || []), BLK = X.blocked || {}, OUT = "docs/C172-EXPANSION-PROGRESS.md";
const nodes = rd("content/c172/model-nodes.json"), read = (p) => { try { return js(p); } catch { return null; } };
const written = (r) => { if (r.kind === "part") return !!read(`content/c172/parts/${r.id}.json`) && nodes.includes(`"${r.id}"`);
  const L = read(`content/c172/lessons/${r.id[0] === "E" ? "engineer" : "pilot"}/${r.id}.json`); return !!L && (L.body || []).some((b) => b.type === "motion"); };
const state = (r) => (BLK[r.id] ? "blocked" : !REL.has(r.id) ? "todo" : !written(r) ? "catalog" : !CHK.has(r.id) ? "written" : "checked");
const AR = { todo: "باقي", catalog: "بالكتالوج", written: "مكتوب", checked: "مفحوص", blocked: "متوقف" }, K = Object.keys(AR);
const files = fs.readdirSync(path.join(ROOT, "docs")).filter((f) => /^C172-EXPANSION-\d.*\.md$/.test(f)).sort(), seen = new Set();
let out = "", tot = { lesson: {}, part: {} };
for (const f of files) { const t = rd(`docs/${f}`); let unit = "", rows = [], kind = "";
  for (const ln of t.split("\n")) { if (/^<expansion_\w+>$/.test(ln)) kind = ln.includes("parts") ? "part" : "lesson"; else if (/^<\/expansion_\w+>$/.test(ln)) kind = ""; if (!kind) continue;
    const h = ln.match(kind === "part" ? /^([A-Z]{1,2}\. .*)/ : /^الوحدة ([EP]\d+: .*)/); if (h) { unit = h[1]; continue; }
    const c = ln.split(" | "); if (c.length < 4) continue; const id = kind === "part" ? c[1] : c[0]; if (seen.has(id)) throw new Error(`${f}: ${id} is there twice`); seen.add(id); rows.push({ id, kind, unit }); }
  const units = [...new Set(rows.map((r) => r.unit))]; for (const r of rows) { r.s = state(r); tot[r.kind][r.s] = (tot[r.kind][r.s] || 0) + 1; }
  out += `\n## ${f}\n\n| الوحدة | العدد | ${K.map((k) => AR[k]).join(" | ")} |\n|---|---|${K.map(() => "---|").join("")}\n` + units.map((u) => { const l = rows.filter((r) => r.unit === u); return `| ${u} | ${l.length} | ${K.map((k) => l.filter((r) => r.s === k).length || "").join(" | ")} |`; }).join("\n") + "\n"; }
for (const id of [...REL, ...CHK, ...Object.keys(BLK)]) if (!seen.has(id)) throw new Error(`expansion.json: ${id} has no row in docs/C172-EXPANSION-*.md`);
const line = (k) => { const o = tot[k], n = Object.values(o).reduce((a, b) => a + b, 0); return `${n}: ${K.filter((s) => o[s]).map((s) => `${AR[s]} ${o[s]}`).join("، ")}`; };
const blk = Object.entries(BLK).map(([id, why]) => `- \`${id}\`: ${why}`).join("\n");
const page = `# وين وصلت التوسعة (المراحل 9 إلى 11)

**آخر دفعة:** ${X.last || "لا شيء"} **الدفعة التالية:** ${X.next || "لا شيء"}

> صفحة مولَّدة: \`node tools/expansion_status.mjs\`. القوائم مسودة Claude لأن ملفات المالك ما وصلت؛ إذا وصلت تمشي هي، واللي انكتب يبقى برقمه.
> «مكتوب» يعني الدرس موجود ويا حركته، أو القطعة موجودة ويا شكلها على المجسّم. «مفحوص» يعني مراجع مستقل مرّ عليها.

- الدروس ${line("lesson")}
- القطع ${line("part")}
${out}${blk ? `\n## المتوقف وسببه\n\n${blk}\n` : ""}`;
if (process.argv.includes("--check")) { if (!fs.existsSync(path.join(ROOT, OUT)) || rd(OUT) !== page) { console.log(`${OUT} is not up to date: run node tools/expansion_status.mjs`); process.exit(1); } console.log("expansion status up to date"); }
else { fs.writeFileSync(path.join(ROOT, OUT), page); console.log(`lessons ${line("lesson")}\nparts ${line("part")}`); }
