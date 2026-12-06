#!/usr/bin/env python3
"""Writes .claude/skills/authoring-lessons/reference/pack.md: everything a lesson/part author needs in one compact file
(facts, sources, glossary, parts, cockpit ids, diagrams), so authors do not read the whole brief. Re-run after editing content/."""
import json, re, pathlib, glob
R = pathlib.Path(__file__).resolve().parents[2]
J = lambda p: json.loads((R / p).read_text(encoding="utf-8"))
facts = J("content/facts/c172s.json") + [x for f in sorted(glob.glob(str(R / "content/facts.d/*.json"))) for x in json.load(open(f, encoding="utf-8"))]
gl = J("content/glossary.json") + [x for f in sorted(glob.glob(str(R / "content/glossary.d/*.json"))) for x in json.load(open(f, encoding="utf-8"))]
seen = set(); gl = [g for g in gl if not (g["id"] in seen or seen.add(g["id"]))]
B = (R / "docs/BRIEF.md").read_text(encoding="utf-8")
ck = re.search(r"<appendix_D_cockpit>\n(.*?)\n</appendix_D_cockpit>", B, re.S).group(1)
nr = re.search(r"<needs_review_seed>\n(.*?)\n</needs_review_seed>", B, re.S).group(1)
out = ["# حزمة الكاتب (مولَّدة: python3 tools/content/author_pack.py) — لا تقرأ docs/BRIEF.md كاملاً، كل ما تحتاجه هنا", "",
 "## الحقائق: `{{fact:key}}` يُعرض «القيمة الوحدة». الحالة: v=verified، p=prior_research (اذكرها بحذر)، n=needs_review (أضف needs_review بالدرس)", ""]
for f in facts: out.append(f"- `{f['key']}` = {f['value']} {f['unit']} [{f['source_id']}{(' ' + f['loc']) if f['loc'] else ''}] {dict(verified='v', prior_research='p', needs_review='n')[f['status']]}{(' — ' + f['note']) if f['note'] else ''}")
out += ["", "## المصادر (id | ترخيص | عنوان). us-gov = يجوز الترجمة والتكييف؛ facts = حقائق فقط بكلماتك", ""]
for s in J("content/sources.json"): out.append(f"- `{s['id']}` | {'us-gov' if s['license'].startswith('us-gov') else 'facts'} | {s['title']}")
out += ["", "## المصطلحات (id | عربي | English)", ""] + [f"- `{g['id']}` | {g['ar']} | {g['en']}" for g in gl]
out += ["", "## القطع (id | عربي) — من content/catalog/parts.json", ""] + [f"- `{p['id']}` {p['name_ar']}" for p in J("content/catalog/parts.json")["parts"]]
out += ["", "## نقاط القمرة (الملحق D، استخدم المعرفات الإنجليزية الصغيرة فقط)", "", ck, "", "## المخططات (diagram)", "", ", ".join(d["id"] for d in J("content/diagrams.json")),
 "", "## needs_review_seed (لا تُعرض كحقائق مؤكدة)", "", nr, "",
 "## قواعد ثابتة من البرومبت", "- إخلاء كل درس يعرضه الموقع (disclaimer:true).", "- لا شعارات، لا أرقام قطع P/N، لا نسخ حرفي من Cessna/Garmin/Lycoming، لا قوائم فحص منسوخة.",
 "- لوائح FAA نموذج مرجعي؛ السلطة المحلية (مثل سلطة الطيران المدني العراقية) قد تختلف.", "- لا تذكر اعتماد 172S للدوران اللولبي المقصود.", "- G1000: اكتب «G1000 NXi-style» عند وصف الواجهة؛ Garmin وG1000 علامتان تجاريتان."]
(R / ".claude/skills/authoring-lessons/reference/pack.md").write_text("\n".join(out) + "\n", encoding="utf-8")
print(len(out), "lines")
