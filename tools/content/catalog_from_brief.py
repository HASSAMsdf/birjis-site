#!/usr/bin/env python3
"""Copies appendices A, B and C and the <sources> block of docs/BRIEF.md, verbatim, into content/catalog/*.json and content/sources.json.
The catalogs are the fixed contract (ids, titles, order): scripts/validate-content.mjs re-parses BRIEF.md and fails on any difference.
usage: python3 tools/content/catalog_from_brief.py [--check]"""
import json, re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
B = (ROOT / "docs/BRIEF.md").read_text(encoding="utf-8")
def block(tag):
    m = re.search(rf"<{tag}>\n(.*?)\n</{tag}>", B, re.S); assert m, tag; return m.group(1).splitlines()

def lessons(tag, track):
    out, mod, mod_ar = [], None, None
    for ln in block(tag):
        m = re.match(r"الوحدة ([EP]\d+): (.*)", ln)
        if m: mod, mod_ar = m.group(1), m.group(2); continue
        m = re.match(r"([EP]\d{3}) \| (.*?) \| (.*?) \| (.*)$", ln)
        if m:
            out.append({"id": m.group(1), "track": track, "module": mod, "module_title_ar": mod_ar, "order": len(out) + 1,
                        "title_en": m.group(2), "title_ar": m.group(3), "sources_hint": m.group(4)})
    return out

def parts():
    out, grp, grp_ar = [], None, None
    for ln in block("appendix_C_parts"):
        m = re.match(r"([A-M])\. (.*)", ln)
        if m: grp, grp_ar = m.group(1), m.group(2); continue
        m = re.match(r"(\d{3}) \| ([a-z0-9_]+) \| (.*?) \| (.*?) \| (.*?)(?: \| (.*))?$", ln)
        if m:
            note = (m.group(6) or "").strip()
            out.append({"no": int(m.group(1)), "id": m.group(2), "group": grp, "group_title_ar": grp_ar, "name_en": m.group(3), "name_ar": m.group(4),
                        "ata": m.group(5), "note": note, "verify": note == "verify", "schematic": note == "تخطيطي داخلي"})
        elif ln.startswith("البدائل"): alts = ln
    return out, alts

def sources():
    out, lic = [], None
    for ln in block("sources"):
        if ln.startswith("us-gov:"): lic = "us-gov-public-domain"; continue
        if ln.startswith("facts-only"): lic = "copyrighted-facts-only"; continue
        if not lic or "|" not in ln: continue
        cells = [c.strip() for c in ln.split("|")]
        sid, prior = cells[0].rstrip("†"), cells[0].endswith("†")
        url = next((c for c in cells[1:] if c.startswith("http")), "")
        extra = re.search(r"\((نسخة أخرى.*?)\)", ln)
        url = url.split(" (")[0]
        title = cells[1] if len(cells) > 2 else sid
        if title.startswith("http"): title = sid
        out.append({"id": sid, "title": title, "publisher": publisher(sid, lic), "url": url, "license": lic,
                    "notes": "; ".join(x for x in ["prior_research: verify the link is live" if prior else "", extra.group(1) if extra else ""] if x)})
    return out

def publisher(sid, lic):
    if lic.startswith("us-gov"): return "FAA / eCFR (U.S. Government)"
    for k, v in {"IM": "Cessna Aircraft Company", "NAV3-IM": "Cessna Aircraft Company", "IPC": "Lycoming", "SI": "Lycoming", "SL": "Lycoming", "CRG": "Garmin", "NXI-PG": "Garmin",
                 "GMM": "Garmin", "CAP": "Civil Air Patrol", "TXT": "Textron Aviation", "AVWEB": "AVweb", "TAR": "NZ CAA", "CASA": "CASA Australia", "TC-": "Transport Canada",
                 "SSL": "UK CAA", "DPE": "FAA / Garmin", "ATA": "Wikipedia", "W172": "Wikipedia", "ALECSO": "ALECSO / ACAO"}.items():
        if sid.startswith(k): return v
    return ""

eng, pil = lessons("appendix_A_engineer_lessons", "engineer"), lessons("appendix_B_pilot_lessons", "pilot")
prt, alts = parts(); src = sources()
assert len(eng) == 100 and len(pil) == 100 and len(prt) == 100, (len(eng), len(pil), len(prt))
outs = {"content/catalog/engineer.json": eng, "content/catalog/pilot.json": pil,
        "content/catalog/parts.json": {"parts": prt, "alternates_ar": alts}, "content/sources.json": src}
if "--check" in sys.argv:
    bad = [p for p, v in outs.items() if p != "content/sources.json" and json.loads((ROOT / p).read_text(encoding="utf-8")) != v]
    print("catalogs match BRIEF.md" if not bad else f"catalog differs from BRIEF.md: {bad}"); sys.exit(1 if bad else 0)
for p, v in outs.items():
    f = ROOT / p; f.parent.mkdir(parents=True, exist_ok=True)
    if p == "content/sources.json" and f.exists(): continue   # sources are edited by hand after the first copy
    f.write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"engineer={len(eng)} pilot={len(pil)} parts={len(prt)} sources={len(src)}")
