#!/usr/bin/env node
// npm run review:queue — writes docs/REVIEW-QUEUE.md: every needs_review item of the lessons, parts, cockpit and facts, grouped by file,
// for a qualified maintenance engineer or pilot to check. Nothing is published as "reviewed" until a human changes status.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const ls = (d) => (fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith(".json")).sort() : []);
const out = ["# REVIEW-QUEUE — ما يحتاج مراجعة بشرية", "", "مولَّد بـ`npm run review:queue`. كل بند هنا ادعاء أو رقم لم يُتحقق منه بمصدر منشور. المراجع (مهندس صيانة أو طيار مؤهل) يصحح الملف ويغيّر `status` إلى `reviewed` ويكتب اسمه في `reviewed_by`.", ""];
let total = 0; const sec = (title, rows) => { if (!rows.length) return; out.push(`## ${title}`, ""); rows.forEach((r) => out.push(r)); out.push(""); };
for (const t of ["engineer", "pilot"]) { const rows = []; for (const f of ls(`content/c172/lessons/${t}`)) { const L = rd(`content/c172/lessons/${t}/${f}`); if (!L.needs_review.length) continue;
  rows.push(`### ${L.id} — ${L.title_ar} (${L.status})`); L.needs_review.forEach((n) => { rows.push(`- [ ] ${n.claim_ar} — *${n.reason}*`); total++; }); }
  sec(t === "engineer" ? "دروس المهندس" : "دروس الطيار", rows); }
{ const rows = []; for (const f of ls("content/c172/parts")) { const P = rd(`content/c172/parts/${f}`); if (!P.needs_review.length) continue; rows.push(`### ${P.id} — ${P.name_ar}`); P.needs_review.forEach((n) => { rows.push(`- [ ] ${n.claim_ar} — *${n.reason}*`); total++; }); } sec("القطع", rows); }
{ const rows = []; if (fs.existsSync(path.join(ROOT, "content/c172/cockpit.json"))) for (const h of rd("content/c172/cockpit.json").hotspots) h.needs_review.forEach((n) => { rows.push(`- [ ] **${h.id}** (${h.name_ar}): ${n.claim_ar} — *${n.reason}*`); total++; }); sec("القمرة", rows); }
{ const rows = []; const F = [...rd("content/facts/c172s.json"), ...ls("content/facts.d").flatMap((f) => rd(`content/facts.d/${f}`))];
  F.filter((x) => x.status !== "verified").forEach((x) => { rows.push(`- [ ] \`${x.key}\` = ${x.value} ${x.unit} (${x.status}, ${x.source_id}${x.loc ? " " + x.loc : ""})${x.note ? " — " + x.note : ""}`); total++; }); sec("الحقائق غير المؤكدة", rows); }
out.splice(3, 0, `**المجموع: ${total} بنداً.**`, "");
fs.writeFileSync(path.join(ROOT, "docs/REVIEW-QUEUE.md"), out.join("\n") + "\n"); console.log(`review queue: ${total} items → docs/REVIEW-QUEUE.md`);
