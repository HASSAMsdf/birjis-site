// sim/checklists.js: the MFD electronic checklists (step B6-A, docs/flight-contract.md «Step B6, checklists»). Pure, no DOM.
//
// Two halves, joined only in the subscriber's page:
//   structure  data/checklists.json (public): the groups, lists and items by id, with what each item concerns
//              (controls: ids of data/cockpit-controls.json), when the trainer can see it done (expect, below) and
//              which panel variant has it (variant). It carries no text.
//   texts      content/c172/cockpit-modes.json key mfd_checklists (PAID, served only by GET /api/cockpit/1): for each
//              group, list and item a short Latin line for the display (chk_*_en, G1000 style) and its Arabic sibling
//              (chk_*_ar) for the HTML panel; numbers only as {{v:id}} tokens of data/c172s-training-values.json.
//
// buildChecklists(structure, texts, { variant, P }) -> the checklist "file" sim/avionics.js reads (opts.checklists or
//   env.checklists): { groups: [{ id, name, emergency, lists: [{ id, name, items: [{ id, text, action }] }] }] },
//   Latin text with the tokens replaced by their values; null without texts (the unit then has no checklist file).
// evalExpect(cond, { sw, out }, { P, controls }) -> true / false, or null when it cannot be told (Phase 6 auto-tick
//   and grading read this; nothing ticks itself in this step).
// checklistIssues({ structure, texts, controls, values, outs }) -> the problems as strings (tests/sim/checklists.test.mjs).
//
// expect (a condition):
//   { all: [cond, ...] } | { any: [cond, ...] }
//   { sw: "<state key>", is | in | min | max | at }   sys.sw[key]; "cb.*" (a prefix and *) = every key with that prefix
//   { out: "<dotted path>", is | min | max | has | lacks }   sys.out at that path (has / lacks: an array holds the string)
//   is: a position word ("ON", "SET", "BOTH"), true / false, or "v:<id>[i]"; in: a list of those
//   min / max: "v:<id>" or "v:<id>[i]" (no bare number: every number is a value of the data file)
//   at: "min" | "max" = a knob at the end of its range (within one step of data/cockpit-controls.json positions)

export const TOKEN_RE = /\{\{(v|fact):([A-Za-z0-9_.]+)(?:\[(\d+)\])?\}\}/g;
const VREF_RE = /^v:([A-Za-z0-9_.]+)(?:\[(\d+)\])?$/;
const LEAF_KEYS = ["is", "in", "min", "max", "at", "has", "lacks"];

const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
function valueOf(P, id, i) {
  if (!P || typeof P.has !== "function" || !P.has(id)) return undefined;
  const v = P.v(id);
  if (i == null) return v;
  return Array.isArray(v) ? v[Number(i)] : undefined;
}
const fmt = (x) => (typeof x === "number" ? String(Math.round(x * 1000) / 1000) : String(x));

// a text with its {{v:}} / {{fact:}} tokens as plain values (a list without an index: "a-b"); unknown ones read "---"
export function latin(s, P, facts = null) {
  return String(s == null ? "" : s).replace(TOKEN_RE, (m, kind, id, i) => {
    if (kind === "fact") { const f = facts && facts[id]; return f && f.status === "verified" ? String(f.value) : "---"; }
    const v = valueOf(P, id, i);
    if (Array.isArray(v) && v.every((x) => typeof x === "number" || typeof x === "string")) return v.map(fmt).join("-");
    return typeof v === "number" || typeof v === "string" ? fmt(v) : "---";
  });
}

const forVariant = (o, variant) => !o.variant || !variant || o.variant === variant;
// the texts of one id (groups, lists, lines are maps id -> { chk_*_en, chk_*_ar, ... })
const textOf = (map, id) => (isObj(map) && isObj(map[id]) ? map[id] : null);

export function buildChecklists(structure, texts, opts = {}) {
  const T = isObj(texts) ? texts : null;
  if (!isObj(structure) || !Array.isArray(structure.groups) || !T) return null;
  const { variant = null, P = null, facts = null } = opts;
  const groups = [];
  for (const g of structure.groups) {
    if (!forVariant(g, variant)) continue;
    const gt = textOf(T.groups, g.id);
    const lists = [];
    for (const l of g.lists || []) {
      if (!forVariant(l, variant)) continue;
      const lt = textOf(T.lists, l.id);
      const items = [];
      for (const it of l.items || []) {
        if (!forVariant(it, variant)) continue;
        const t = textOf(T.lines, it.id);
        if (!t || !t.chk_line_en) continue;
        items.push({ id: it.id, text: latin(t.chk_line_en, P, facts).toUpperCase(), action: t.chk_act_en ? latin(t.chk_act_en, P, facts).toUpperCase() : "" });
      }
      if (items.length) lists.push({ id: l.id, name: latin((lt && lt.chk_list_en) || l.id, P, facts).toUpperCase(), items });
    }
    if (lists.length) groups.push({ id: g.id, name: latin((gt && gt.chk_grp_en) || g.id, P, facts).toUpperCase(), emergency: !!g.emergency, lists });
  }
  return groups.length ? { groups } : null;
}

// ---- expect
function refValue(x, P) {
  if (typeof x === "string") { const m = VREF_RE.exec(x); if (m) return valueOf(P, m[1], m[2]); }
  return x;
}
function pathGet(o, path) {
  let v = o;
  for (const k of String(path).split(".")) { if (v == null || typeof v !== "object") return undefined; v = v[k]; }
  return v;
}
function knobRange(controls, key) {
  const c = (controls || []).find((r) => r && r.state_key === key);
  const p = c && isObj(c.positions) ? c.positions : null;
  return p && Number.isFinite(p.min) && Number.isFinite(p.max) ? { min: p.min, max: p.max, step: Number.isFinite(p.step) && p.step > 0 ? p.step : (p.max - p.min) / 100 } : null;
}
function leaf(cond, v, ctx, key) {
  if (v === undefined) return null;
  if ("is" in cond && v !== refValue(cond.is, ctx.P)) return false;
  if ("in" in cond && !(Array.isArray(cond.in) && cond.in.map((x) => refValue(x, ctx.P)).includes(v))) return false;
  if ("min" in cond) { const m = Number(refValue(cond.min, ctx.P)); if (!Number.isFinite(m)) return null; if (!(Number(v) >= m)) return false; }
  if ("max" in cond) { const m = Number(refValue(cond.max, ctx.P)); if (!Number.isFinite(m)) return null; if (!(Number(v) <= m)) return false; }
  if ("at" in cond) {
    const r = knobRange(ctx.controls, key);
    if (!r) return null;
    const x = Number(v);
    if (cond.at === "max" ? !(x >= r.max - r.step / 2) : !(x <= r.min + r.step / 2)) return false;
  }
  if ("has" in cond && !(Array.isArray(v) && v.includes(cond.has))) return false;
  if ("lacks" in cond && !(Array.isArray(v) && !v.includes(cond.lacks))) return false;
  return true;
}
export function evalExpect(cond, sys, ctx = {}) {
  if (!isObj(cond) || !sys) return null;
  const C = { P: ctx.P || null, controls: Array.isArray(ctx.controls) ? ctx.controls : ctx.controls && ctx.controls.controls };
  // all: false as soon as one is false; any: true as soon as one is true; otherwise null if one could not be told
  const many = (list, all) => {
    let unknown = false;
    for (const c of list || []) { const r = evalExpect(c, sys, ctx); if (r === null) unknown = true; else if (r !== all) return r; }
    return unknown ? null : all;
  };
  if (Array.isArray(cond.all)) return many(cond.all, true);
  if (Array.isArray(cond.any)) return many(cond.any, false);
  if (typeof cond.sw === "string") {
    const sw = sys.sw || {};
    if (cond.sw.endsWith(".*")) {
      const pre = cond.sw.slice(0, -1), keys = Object.keys(sw).filter((k) => k.startsWith(pre) && !k.endsWith(".push"));
      if (!keys.length) return null;
      let unknown = false;
      for (const k of keys) { const r = leaf(cond, sw[k], C, k); if (r === false) return false; if (r === null) unknown = true; }
      return unknown ? null : true;
    }
    return leaf(cond, sw[cond.sw], C, cond.sw);
  }
  if (typeof cond.out === "string") return leaf(cond, pathGet(sys.out || {}, cond.out), C, null);
  return null;
}

// ---- validator
const AR_RE = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
// a number written with a unit (names such as AVIONICS BUS 1 or NAV1 keep their digits): every value is a {{v:id}} token
const NUM_UNIT = /(?<![\w.])\d+(?:[.,]\d+)?\s*(?:RPM|KIAS|KTS?|KNOTS?|V|VOLTS?|SEC|S|SECONDS?|DEG|DEGREES?|°|PSI|GAL|GALLONS?|FT|FEET|IN|INCH(?:ES)?|INHG|MIN|MINUTES?|NM|%|عقدة|عقد|فولت|ثانية|ثوان|ثوانٍ|درجة|درجات|قدم|رطل|غالون|دورة|دقيقة|دقائق|بوصة|إنش|ميل)(?![A-Za-z])/i;
const toks = (s) => (String(s || "").match(/\{\{[^}]+\}\}/g) || []).sort().join("|");
// the text fields of each kind: the Latin display text and its Arabic sibling (both ways)
export const TEXT_FIELDS = { groups: [["chk_grp_en", "chk_grp_ar"]], lists: [["chk_list_en", "chk_list_ar"]], lines: [["chk_line_en", "chk_line_ar"], ["chk_act_en", "chk_act_ar"]] };

export function checklistIssues({ structure, texts, controls, values, outs = {} }) {
  const out = [];
  const bad = (m) => out.push(m);
  const C = Array.isArray(controls) ? controls : (controls && controls.controls) || [];
  const ids = new Set(C.map((c) => c.id)), keys = new Set(C.map((c) => c.state_key).filter(Boolean));
  const V = new Map((Array.isArray(values) ? values : (values && values.values) || []).map((r) => [r.id, r]));
  const refOk = (id, i) => { const r = V.get(id); return !!r && (i == null || (Array.isArray(r.value) && r.value[Number(i)] !== undefined)); };
  if (!isObj(structure) || !Array.isArray(structure.groups) || !structure.groups.length) { bad("structure: no groups"); return out; }
  const seen = { groups: new Set(), lists: new Set(), lines: new Set() };
  const variants = new Set(["2017-2022", "2023+"]);
  const condIssues = (cond, where, variant) => {
    if (!isObj(cond)) return bad(`${where}: expect is not an object`);
    if (Array.isArray(cond.all) || Array.isArray(cond.any)) { const l = cond.all || cond.any; if (!l.length) bad(`${where}: empty all/any`); l.forEach((c, i) => condIssues(c, `${where}.${cond.all ? "all" : "any"}[${i}]`, variant)); return; }
    const tests = LEAF_KEYS.filter((k) => k in cond);
    if (!tests.length) bad(`${where}: a condition with no test (${LEAF_KEYS.join("/")})`);
    for (const k of Object.keys(cond)) if (k !== "sw" && k !== "out" && !LEAF_KEYS.includes(k)) bad(`${where}: unknown key ${k}`);
    for (const k of ["is", "min", "max"]) if (k in cond) {
      const x = cond[k];
      if (typeof x === "number") bad(`${where}: ${k} is a bare number (use "v:<id>")`);
      if (typeof x === "string" && x.startsWith("v:")) { const m = VREF_RE.exec(x); if (!m || !refOk(m[1], m[2])) bad(`${where}: ${k} ${x} is not a value of the data file`); }
      if ((k === "min" || k === "max") && !(typeof x === "string" && VREF_RE.test(x))) bad(`${where}: ${k} must be "v:<id>"`);
    }
    if ("in" in cond && (!Array.isArray(cond.in) || cond.in.some((x) => typeof x === "number"))) bad(`${where}: in must list words or "v:<id>"`);
    if ("at" in cond && !["min", "max"].includes(cond.at)) bad(`${where}: at must be min or max`);
    if (typeof cond.sw === "string") {
      if (cond.sw.endsWith(".*")) { const pre = cond.sw.slice(0, -1); if (![...keys].some((k) => k.startsWith(pre))) bad(`${where}: no state key starts with ${pre}`); }
      else if (!keys.has(cond.sw)) bad(`${where}: ${cond.sw} is not a state key of data/cockpit-controls.json`);
      if ("at" in cond && !knobRange(C, cond.sw)) bad(`${where}: at on ${cond.sw}, which is not a knob with a range`);
      if (typeof cond.is === "string" && !cond.is.startsWith("v:") && !cond.sw.endsWith(".*")) {
        const c = C.find((r) => r.state_key === cond.sw);
        if (c && Array.isArray(c.positions) && !c.positions.includes(cond.is)) bad(`${where}: ${cond.is} is not a position of ${c.id} (${c.positions.join("/")})`);
      }
    } else if (typeof cond.out === "string") {
      const vs = variant ? [variant] : Object.keys(outs);
      for (const v of vs) { const o = outs[v]; if (o && pathGet(o, cond.out) === undefined) bad(`${where}: sys.out.${cond.out} does not exist (${v})`); }
      if (("has" in cond || "lacks" in cond)) {
        const word = cond.has || cond.lacks, list = V.get("annun.list");
        if (cond.out === "annun" && list && !list.value.includes(word)) bad(`${where}: ${word} is not an annunciation of annun.list`);
      }
    } else bad(`${where}: a condition needs sw or out`);
  };
  for (const g of structure.groups) {
    if (!g.id || seen.groups.has(g.id)) bad(`group ${g.id}: missing or duplicate id`); seen.groups.add(g.id);
    if (g.variant && !variants.has(g.variant)) bad(`group ${g.id}: unknown variant ${g.variant}`);
    if (!Array.isArray(g.lists) || !g.lists.length) bad(`group ${g.id}: no lists`);
    for (const l of g.lists || []) {
      if (!l.id || seen.lists.has(l.id)) bad(`list ${l.id}: missing or duplicate id`); seen.lists.add(l.id);
      if (l.variant && !variants.has(l.variant)) bad(`list ${l.id}: unknown variant ${l.variant}`);
      if (!Array.isArray(l.items) || !l.items.length) bad(`list ${l.id}: no items`);
      for (const it of l.items || []) {
        const w = `item ${it.id}`;
        if (!it.id || seen.lines.has(it.id)) bad(`${w}: missing or duplicate id`); seen.lines.add(it.id);
        if (it.variant && !variants.has(it.variant)) bad(`${w}: unknown variant ${it.variant}`);
        if (!Array.isArray(it.controls)) bad(`${w}: controls must be a list (empty when it concerns no control)`);
        for (const c of it.controls || []) {
          if (!ids.has(c)) bad(`${w}: unknown control ${c}`);
          const row = C.find((r) => r.id === c), v = it.variant || l.variant || g.variant;
          if (row && row.variant && v && row.variant !== v) bad(`${w}: control ${c} is only in the ${row.variant} panel`);
        }
        if (it.expect !== undefined) condIssues(it.expect, `${w}.expect`, it.variant || l.variant || g.variant);
        for (const k of Object.keys(it)) if (!["id", "controls", "expect", "variant"].includes(k)) bad(`${w}: unknown key ${k} (the structure carries no text)`);
      }
    }
  }
  // the texts: every id of the structure has its texts and every text an id of the structure; Latin and Arabic both ways
  const T = isObj(texts) ? texts : null;
  if (!T) { bad("texts: missing"); return out; }
  for (const k of ["chk_poh_en", "chk_poh_ar"]) if (typeof T[k] !== "string" || !T[k].trim()) bad(`texts: ${k} (the notice that the aircraft's own checklist rules) is missing`);
  // the documents the lists follow: the texts' sources and the structure's name the same ones (the structure adds the CRG, the page
  // it is drawn after). Review of B6-A: the NAV III information manual was missing from both, while lists follow its procedures.
  const sid = (l) => new Set((Array.isArray(l) ? l : []).map((s) => s && s.id).filter(Boolean));
  const ss = sid(structure.sources), ts = sid(T.sources);
  if (!ts.size) bad("texts: no sources");
  for (const id of ts) if (!ss.has(id)) bad(`structure.sources: no ${id} (a source of the texts)`);
  for (const id of ss) if (id !== "CRG" && !ts.has(id)) bad(`texts.sources: no ${id} (a source of the structure)`);
  for (const kind of ["groups", "lists", "lines"]) {
    const map = isObj(T[kind]) ? T[kind] : {};
    for (const id of seen[kind]) if (!isObj(map[id])) bad(`texts.${kind}: no texts for ${id}`);
    for (const id of Object.keys(map)) if (!seen[kind].has(id)) bad(`texts.${kind}.${id}: not in the structure`);
    for (const [id, t] of Object.entries(map)) {
      if (!isObj(t)) continue;
      const allowed = new Set(TEXT_FIELDS[kind].flat());
      for (const k of Object.keys(t)) if (!allowed.has(k)) bad(`texts.${kind}.${id}: unknown field ${k}`);
      TEXT_FIELDS[kind].forEach(([en, ar], fi) => {
        const E = t[en], A = t[ar];
        const required = fi === 0;
        if (!required && E === undefined && A === undefined) return;
        if (typeof E !== "string" || !E.trim()) bad(`texts.${kind}.${id}: no ${en} for its ${ar}`);
        if (typeof A !== "string" || !A.trim()) bad(`texts.${kind}.${id}: no ${ar} for its ${en}`);
        if (typeof E === "string" && (AR_RE.test(E) || /[^\x20-\x7E]/.test(E))) bad(`texts.${kind}.${id}.${en}: the display line must be plain Latin (ASCII)`);
        if (typeof A === "string" && !AR_RE.test(A)) bad(`texts.${kind}.${id}.${ar}: no Arabic letters`);
        if (typeof E === "string" && typeof A === "string" && toks(E) !== toks(A)) bad(`texts.${kind}.${id}: tokens differ between ${en} and ${ar}`);
        for (const s of [E, A]) if (typeof s === "string") {
          for (const m of s.matchAll(/\{\{([^}]*)\}\}/g)) {
            const vm = /^v:([A-Za-z0-9_.]+)(?:\[(\d+)\])?$/.exec(m[1]);
            if (!vm) bad(`texts.${kind}.${id}: token {{${m[1]}}} (only {{v:id}} of data/c172s-training-values.json)`);
            else if (!refOk(vm[1], vm[2])) bad(`texts.${kind}.${id}: {{v:${vm[1]}${vm[2] != null ? `[${vm[2]}]` : ""}}} is not a value of the data file`);
          }
          const bare = s.replace(/\{\{[^}]*\}\}/g, " ").match(NUM_UNIT);
          if (bare) bad(`texts.${kind}.${id}: a number with a unit «${bare[0].trim()}» (use a {{v:id}} token)`);
        }
      });
    }
  }
  return out;
}
