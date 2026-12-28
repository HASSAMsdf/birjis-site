// Leak tripwires shared by tests/security_test.mjs, tests/review_book_test.js and tests/c172_gen_test.mjs (not a test by itself).
// A public copy (dist/site, dist/app, dist/aircraft-atlas.html) and a generated src/js file must never hold the private review
// payload's name (BIRJIS_C172_REVIEW) nor a paid field as an object key: JSON "description_ar": or JS description_ar:. Reading a
// field (L.description_ar) is renderer code and is allowed. The probes must also see inside what a plain-text search cannot:
//   - every compressed payload {z:"<base64 raw deflate>", n|zn:<byte count>} (the page's ILDATA, dlRegisterBook, the review payload)
//     is opened, and a payload inside a payload too;
//   - \uXXXX escapes are decoded (esbuild's default ASCII output hides Arabic that way).
const zlib = require("zlib");
// lesson bodies (objectives, quiz choices and explanations), the detailed part card (description, location, inspection, pilot notes) and the
// cockpit's subscriber modes (content/c172/cockpit-modes.json: checklist phases and steps, simulation and failure explanations), and the
// English sibling of each (objectives_en …, CLAUDE.md: a *_en field is paid exactly where its Arabic is)
const PAID_AR = ["objectives_ar", "choices_ar", "explain_ar", "description_ar", "location_ar", "inspection_ar", "pilot_notes_ar",
  // the flight walk-around's cards (cockpit-modes.json flight_walk, Phase 6 M7); public code reads them only as t.walk_check_ar
  "walk_intro_ar", "walk_check_ar", "walk_ok_ar", "walk_seen_ar", "walk_why_ar",
  // the flight radio calls' phrases and explanations (cockpit-modes.json flight_radio, Phase 6 M8); public code reads them only as T.radio_tx_en
  "radio_intro_ar", "radio_tx_ar", "radio_why_ar",
  "phase_ar", "step_ar", "sim_intro_ar", "sim_realign_ar", "fail_intro_ar", "effect_ar",
  // the MFD checklists' texts (content/c172/cockpit-modes.json mfd_checklists, step B6-A); public code reads them only as t.chk_line_en
  "chk_poh_ar", "chk_grp_ar", "chk_list_ar", "chk_line_ar", "chk_act_ar",
  // the flight game's texts (cockpit-modes.json flight_game, Phase 6): mission briefings and tips, coach lines, debrief tips; the fg_
  // prefix keeps them unlike any public identifier (a bare tip_en is inside wing.tip_end_y of the generated model)
  "fg_brief_ar", "fg_tip_ar", "fg_line_ar"];
const PAID_FIELDS = [...PAID_AR, ...PAID_AR.map((k) => k.replace(/_ar$/, "_en"))];
const TRIP = new RegExp(`BIRJIS_C172_REVIEW|(?<![.\\w$])(["']?)(?:${PAID_FIELDS.join("|")})\\1\\s*:`);
const unescapeJs = (t) => t.replace(/\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})/g, (m, a, b) => { const c = parseInt(a || b, 16); return c <= 0x10ffff ? String.fromCodePoint(c) : m; });
// every z:"<base64>" with an n: or zn: byte count next to it (before or after, as {n:1,z:"…"} and {z:"…",zn:1} both occur)
function payloads(txt) {
  const out = [], re = /(?<![\w$])(["']?)z\1\s*:\s*(["'])([A-Za-z0-9+/=]{16,})\2/g; let m;
  while ((m = re.exec(txt))) {
    const near = txt.slice(Math.max(0, m.index - 200), m.index) + " " + txt.slice(m.index + m[0].length, m.index + m[0].length + 200);
    const nm = /(?<![\w$])(["']?)z?n\1\s*:\s*(\d+)/.exec(near); if (!nm) continue;
    const p = { at: m.index, n: +nm[2] };
    try { const buf = zlib.inflateRawSync(Buffer.from(m[3], "base64"), { maxOutputLength: 64 << 20 }); p.bytes = buf.length; p.text = buf.toString("utf8"); } catch (e) { p.error = String(e.message || e).slice(0, 80); }
    out.push(p); }
  return out;
}
// the text as the probes should see it: the file, its \u escapes decoded, and every payload opened (to depth 3), as separate parts
function expandParts(txt, depth = 3, stats = { opened: 0, failed: 0 }) {
  const parts = [txt]; if (/\\u[0-9a-fA-F{]/.test(txt)) parts.push(unescapeJs(txt));
  if (depth > 0) for (const p of payloads(txt)) { if (p.error) { stats.failed++; continue; } stats.opened++; parts.push(...expandParts(p.text, depth - 1, stats)); }
  return parts;
}
const expand = (txt, stats) => expandParts(txt, 3, stats).join("\n");
// the tripwire hits in a text as it is (hitsIn) or with its payloads opened and escapes decoded (tripHits): a snippet each, [] when clean
const hitsIn = (t) => [...t.matchAll(new RegExp(TRIP.source, "g"))].map((m) => t.slice(Math.max(0, m.index - 30), m.index + m[0].length + 10).replace(/\s+/g, " "));
const tripHits = (txt, stats) => expandParts(txt, 3, stats).flatMap(hitsIn);
// many probes over big texts at once (thousands of sentences over the 8 MB page): a rolling hash of each probe's first W characters is
// looked up at every position of each text, and a match is then compared in full. Returns [[probe index, text index], ...], each probe once
// per text; a probe shorter than W is never found (callers keep probes of W characters or more).
function probeHits(texts, probes, W = 30) {
  const B = 131, map = new Map(), out = []; let BW = 1; for (let i = 0; i < W - 1; i++) BW = Math.imul(BW, B) >>> 0;
  const h0 = (s) => { let h = 0; for (let i = 0; i < W; i++) h = (Math.imul(h, B) + s.charCodeAt(i)) >>> 0; return h; };
  probes.forEach((p, i) => { if (typeof p !== "string" || p.length < W) return; const h = h0(p); if (!map.has(h)) map.set(h, []); map.get(h).push(i); });
  texts.forEach((t, ti) => { if (typeof t !== "string" || t.length < W) return; const seen = new Set(); let h = h0(t);
    for (let i = 0; ; i++) { const c = map.get(h); if (c) for (const pi of c) if (!seen.has(pi) && t.startsWith(probes[pi], i)) { seen.add(pi); out.push([pi, ti]); }
      if (i + W >= t.length) break; h = (Math.imul((h - Math.imul(t.charCodeAt(i), BW)) >>> 0, B) + t.charCodeAt(i + W)) >>> 0; } });
  return out;
}
// a coded weather report (METAR, TAF: capitals, figures and signs only, with a wind or a period group) or a coded line of the Chart Supplement's sample airport (with its TPA) stands in a lesson as the FAA's handbook prints it: a
// public example, not a text of ours, and the lesson's motion shows the same line. It is no trace of a leak
const coded = (s) => !/[a-z\u0600-\u06ff]/.test(s) && /\b\d{5}(G\d{2,3})?KT\b|\b\d{4}\/\d{4}\b|\bTPA—\d/.test(s);
module.exports = { coded, PAID_FIELDS, TRIP, payloads, expandParts, expand, hitsIn, tripHits, unescapeJs, probeHits };
