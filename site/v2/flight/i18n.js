// The cockpit in English (contract §2, `lang`): the page's code goes on writing Arabic, and this module puts the English in its place
// on the page while the app is in English, and the very same Arabic back when it is not. No other file asks which language is on.
//   createTranslator()          pure, no DOM (Node tests): t(text) → the English, or null when some of it has none
//       .add(ar, en)            one pair more: the first one of an Arabic text stays
//       .learn(json)            the pairs of any data: x_ar beside x_en, or x beside x_en, texts and lists. The subscriber's texts come
//                               this way, from the same gated answer that brings the Arabic (main.js modesOnce); none is written here
//   pairsOf(tr, data)           the pairs of the public data (the controls, the hotspots, the missions, the field, the walk-around …)
//   createI18n({ roots, data }) the page: lang() / lang("en" | "ar"); attach(el) one root more (the scene, once it is there; a
//                               root the page has removed is let go); learn(json)
// How the page is read: a text is a run of text nodes with the <bdi> between them (a number, a Latin name), because the sentence is
// the unit, not the node. The <bdi> stay the page's own nodes: they move with the English order, and code that writes into one goes on
// working. New and changed nodes come through one MutationObserver, before the frame is drawn; what never holds Arabic is skipped.
// A text with no English stays as it is, lang="ar" dir="rtl", and the drawer says so in one line while one is on the screen.
import { WORDS } from "./i18n_words.js";
import { factHTML, controlsList, hotspotList } from "./ui.js";
import { resolveHot } from "./hotmap.js";
import { missionName } from "./mission_view.js";
import { AREAS, POINTS, ACTS } from "../../../sim/walkaround.js";
import { CALLS } from "../../../sim/radio_calls.js";

const LET = /[\u0620-\u065f\u066e-\u06d3]/;               // an Arabic letter or its vowel
const NEED = /[\u060c\u061b\u061f\u0620-\u06d3\u066a«»]/;   // a letter, or a mark that Latin writes otherwise
const MARKS = { "،": ",", "؛": ";", "؟": "?", "٪": "%", "«": "“", "»": "”" };
const marks = (s) => s.replace(/[،؛؟٪«»]/g, (c) => MARKS[c]);
const tidy = (s) => String(s).replace(/[\u200e\u200f\u061c\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim();
const LONG = 8;           // a text of more pieces than this is read once from end to end (row), not cut in every way (parts)
const CACHE_MAX = 4000;   // texts remembered: the state lines of 173 controls and the numbers of a flight, then it starts again

export function createTranslator(words = WORDS) {
  const exact = new Map(), forms = [], cache = new Map();
  const END = /[.؟!?]$/, bare = (x) => x.replace(END, "");
  const put = (k, v) => { if (!exact.has(k)) exact.set(k, v); if (END.test(k) && !exact.has(bare(k))) exact.set(bare(k), bare(v)); };   // «….» inside a longer text: the cut takes its mark
  for (let [key, en] of Object.entries(words)) {
    if (!/\{\d#?\}/.test(key)) { put(tidy(key), en); continue; }
    if (END.test(key) && typeof en === "string") { key = bare(key); en = bare(en); }   // find() puts the mark back
    const holes = [], bits = [];
    const re = key.split(/(\{\d#?\})/).map((x) => {
      const h = /^\{(\d)(#?)\}$/.exec(x);
      if (!h) { if (x.trim()) bits.push(x); return x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
      holes.push(Number(h[1]));
      return h[2] ? "([^\\u0620-\\u06d3]+?)" : "(.+?)";
    }).join("");
    forms.push({ re: new RegExp(`^${re}$`), bit: bits.sort((a, b) => b.length - a.length)[0] || "", holes, en, weight: bits.join("").length });
  }
  forms.sort((a, b) => b.weight - a.weight || b.holes.length - a.holes.length);   // the most words first: «اصعد بسرعة …، ثم انعطف …» before «اصعد بسرعة …»
  const fill = (en, args) => (typeof en === "function" ? en(...args) : en.replace(/\{(\d)\}/g, (_, i) => args[i - 1] ?? ""));
  function form(s) {
    for (const f of forms) {
      if (!s.includes(f.bit)) continue;
      const m = f.re.exec(s);
      if (!m) continue;
      const args = []; let ok = true;
      for (let i = 0; i < f.holes.length; i++) { const x = t(m[i + 1]); if (x == null) { ok = false; break; } args[f.holes[i] - 1] = x; }
      if (ok) return fill(f.en, args);
    }
    return null;
  }
  // a text the dictionary has not as a whole: its parts, each with an English of its own
  const CUTS = [" · ", ". ", "؟ ", "! ", "؛ ", ": ", "، ", " — "];
  function parts(s) {
    for (const c of CUTS) {
      for (let i = s.indexOf(c); i > 0; i = s.indexOf(c, i + 1)) {
        const b = t(s.slice(i + c.length)); if (b == null) continue;
        const a = t(s.slice(0, i)); if (a != null) return a + marks(c) + (c === "، " ? b.replace(/^The /, "the ") : b);
      }
    }
    return null;
  }
  // a long row of names («…، …، …»: a group's button on a phone tells sixty): from the left, the most words that have an English of their
  // own, up to ROW pieces at a time (a name may have a «،» in it). Each piece is asked for a few times only: parts() tries every pair of
  // halves of every half, and a row of sixty names stopped the page
  const ROW = 5;
  function row(s) {
    const cut = s.split(/(؛ |، | · |\. |؟ |! | — )/), n = (cut.length + 1) / 2, to = (i, k) => cut.slice(2 * i, 2 * k - 1).join("");
    const rest = new Array(n + 1); rest[n] = "";
    for (let i = n - 1; i >= 0; i--) {
      rest[i] = null;
      for (const say of [(x) => exact.get(x), t]) {
        for (let k = Math.min(n, i + ROW); k > i && rest[i] == null; k--) {
          if (rest[k] == null) continue;
          const a = say(to(i, k)); if (a == null) continue;
          const c = k < n ? cut[2 * k - 1] : "";
          rest[i] = a + marks(c) + (c === "، " ? rest[k].replace(/^The /, "the ") : rest[k]);
        }
      }
    }
    return rest[0];
  }
  function find(s) {
    if (!LET.test(s)) return marks(s);
    const x = exact.get(s); if (x != null) return x;
    if (s.split(/[؛،·.؟!—] /, LONG + 1).length > LONG) return row(s);
    const f = form(s); if (f != null) return f;
    const end = /^(.*[^.:،؛؟!…\s])\s*([.:،؛؟!…]+)$/.exec(s);   // «…:», «….»: the same words with a mark after them
    if (end) { const e = t(end[1]); if (e != null) return e + marks(end[2]); }
    const p = parts(s); if (p != null) return p;
    let a = 0, b = s.length;                                 // Latin, numbers or marks before and after the Arabic
    while (!LET.test(s[a])) a++;
    while (!LET.test(s[b - 1])) b--;
    for (const [i, j] of [[a, s.length], [0, b], [a, b]]) if (i || j < s.length) { const e = t(s.slice(i, j)); if (e != null) return marks(s.slice(0, i)) + e + marks(s.slice(j)); }
    return null;
  }
  function t(text) {
    const s = tidy(text);
    let r = cache.get(s);
    if (r === undefined) { r = find(s); if (cache.size >= CACHE_MAX) cache.clear(); cache.set(s, r); }
    return r;
  }
  const add = (ar, en) => { const k = tidy(ar), v = tidy(en); if (LET.test(k) && v && !LET.test(v) && !exact.has(k)) { put(k, v); cache.clear(); } };
  // plain(text, en): a data text as the page shows it (its {{fact:…}} and {{v:…}} filled in), in Arabic or in English
  function learn(o, plain = (x) => x) {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) { for (const x of o) learn(x, plain); return; }
    for (const [k, v] of Object.entries(o)) {
      if (/_en$/.test(k)) continue;
      const e = o[k.endsWith("_ar") ? k.slice(0, -3) + "_en" : k + "_en"];
      if (typeof v === "string") { if (typeof e === "string") add(plain(v), plain(e, true)); }
      else if (Array.isArray(v) && Array.isArray(e)) v.forEach((x, i) => (typeof x === "string" ? typeof e[i] === "string" && add(plain(x), plain(e[i], true)) : learn(x, plain)));
      else learn(v, plain);
    }
  }
  return { t, add, learn };
}

const UNESC = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const strip = (html) => html.replace(/<[^>]*>/g, "").replace(/&(?:amp|lt|gt|quot|#39);/g, (x) => UNESC[x]);
/** plainOf(FACTS, P) → (a data text, en) => the words the page shows: the same factHTML of ui.js without its tags; in English a fact
 *  that has words in it («2019 أو 2020») gives its value_en, unit_en, and one without a source yet the English of its «قيد التحقق» */
export function plainOf(facts, P) {
  const F = facts || {};
  const E = new Proxy({}, { get: (_, k) => { const f = F[k]; return f && { ...f, value: f.value_en ?? f.value, unit: f.unit_en ?? f.unit }; } });
  const nr = (html) => html.replace(/>قيد التحقق</g, `>${WORDS["قيد التحقق"]}<`);
  return (s, en) => (/\{\{/.test(s) ? strip(en ? nr(factHTML(s, E, P || null)) : factHTML(s, F, P || null)) : s);
}

/** The pairs the public data hold: data = { CONTROLS, CK, MISSIONS, WORLD, FACTS, P } (what main.js already has) */
export function pairsOf(tr, { CONTROLS, CK, MISSIONS, WORLD, FACTS, P } = {}) {
  const plain = plainOf(FACTS, P), rows = controlsList(CONTROLS), hots = hotspotList(CK);
  for (const k of Object.keys(FACTS || {})) if (FACTS[k].value_en != null || FACTS[k].unit_en != null) tr.add(plain(`{{fact:${k}}}`), plain(`{{fact:${k}}}`, true));
  tr.learn(rows, plain);
  const short = (s) => String(s || "").replace(/\s*\([^)]*\)\s*$/, "");   // a tile's name leaves out the legend it shows already
  for (const c of rows) tr.add(short(c.name_ar), short(c.name_en));
  tr.learn(hots, plain);
  for (const h of hots) for (const variant of ["2017-2022", "2023+"]) { const r = resolveHot(h.id, { variant, controls: CONTROLS }); if (r.note_ar) tr.add(r.note_ar, r.note_en); }
  tr.learn(MISSIONS, plain);
  if (P) for (const m of (MISSIONS && MISSIONS.missions) || []) { const [, en, ar] = missionName(P, m); tr.add(ar, en); }
  // the field's names are in capitals, as a chart writes them; in a sentence they are names
  const name = (s) => s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase());
  (function names(o) { if (!o || typeof o !== "object") return; if (typeof o.name_ar === "string" && typeof o.name_en === "string") tr.add(o.name_ar, name(o.name_en)); for (const v of Object.values(o)) names(v); })(WORLD);
  tr.learn([AREAS, POINTS, CALLS], plain);
  for (const a of Object.values(ACTS)) if (Array.isArray(a)) tr.add(a[0], a[1]);
  return tr;
}

// ---- the page
const ATTRS = ["aria-label", "title", "placeholder", "aria-valuetext", "alt"];
const SKIP = new Set(["SCRIPT", "STYLE", "CANVAS", "TEXTAREA", "INPUT", "svg"]);   // no text of ours inside (their own labels are read)
// words that are not ours to turn (the student's own name, the test page's figures), and the Arabic beside an English that says the same
const LEAVE = ".fl-perf,.fl-log-who,.fl-radio-ar";
const NOTE = "Some texts are in Arabic only for now.";
// What the page's own sheet cannot say for both directions. Hidden in English: the second line that gives the English of an Arabic
// name (the same words twice). The rest: a distance measured from the right edge, a side of the screen, an arrow drawn for Arabic.
const CSS = `
.fl-app[lang="en"] :is(.fl-en,.fl-qz-en,.fl-radio-ar,.fl-pick small[lang="en"]){display:none}
[dir="ltr"][lang="en"] .dir-icon{transform:none}
[lang="en"] :is([data-spot="prev"],[data-spot="next"]) svg{transform:scaleX(-1)}
.fl-app[lang="en"] .fl-set input:is([type="checkbox"],[type="radio"]){flex:none}
.fl-app[lang="en"]:not([data-drawer="open"]) > .fl-dock{inset-inline:auto var(--dx,0)}
.fl-app[lang="en"] .fl-mstack{inset-inline:var(--words-b,8px) var(--words-a,8px)}
.fl-walk[lang="en"] .fl-walk-card{inset-inline:auto 8px}
@media (orientation:landscape){.fl-stage:has(> .fl-walk[lang="en"]:not([hidden])) > .fl-mstack{inset-inline:8px 360px}
.fl-stage:has(> .fl-walk[lang="en"]:not([hidden]) .fl-walk-card[data-side="end"]:not([hidden])) > .fl-mstack{inset-inline:360px 8px}}
.fl-walk[lang="en"] .fl-walk-card[data-side="end"]{inset-inline:8px auto}
@media (orientation:landscape) and (prefers-reduced-motion:no-preference){.fl-app[lang="en"][data-drawer="open"] > .fl-panel{animation-name:fl-drawer-in-en}}
@keyframes fl-drawer-in-en{from{transform:translateX(-100%)}to{transform:none}}`;

export function createI18n({ roots = [], data = {}, doc = document } = {}) {
  const tr = createTranslator();
  let on = false, ready = false, mo = null, lineTimer = 0;
  const held = new Set(roots.filter(Boolean));
  const TXT = new WeakMap();    // text node → { ar, en }: what the page wrote, what stands there now
  const ATT = new WeakMap();    // element → { name: { ar, en } }
  const FLIP = new WeakMap();   // element → [dir, lang] before the English
  const ORD = new WeakMap();    // parent → [{ run, made }]: the runs whose nodes moved, and the text nodes made for them
  const only = new Set();       // the elements whose text has no English

  const arOf = (n) => { const r = TXT.get(n); return r && n.data === r.en ? r.ar : n.data; };
  const setText = (n, ar, en) => { TXT.set(n, { ar, en }); if (n.data === en) return; if (LET.test(n.data)) lines.add(n.parentNode); n.data = en; };
  // Chromium keeps the order it gave the other texts of a line while the line had Arabic (a «: » between two English words stood as
  // « :»): after the words of a line are written, its other texts are written anew. Emptied first, else Chromium does not look at them
  const lines = new Set(), INLINE = new Set(["SPAN", "BDI", "STRONG", "B", "EM", "SMALL", "A"]);
  function reorder() {
    const done = new Set();
    for (let el of lines) for (; el && !done.has(el); el = INLINE.has(el.tagName) ? el.parentElement : null) {
      done.add(el);
      for (const n of el.childNodes) if (n.nodeType === 3 && n.data.trim() && !LET.test(n.data) && !(TXT.get(n) || {}).en) { const x = n.data; n.data = ""; n.data = x; }
    }
    lines.clear();
  }
  // a run's <bdi> and «قيد التحقق»: nodes of the page that keep their place in the sentence
  const isAtom = (n) => n.nodeType === 1 && (n.tagName === "BDI" || n.classList.contains("nr"));
  const atomAr = (n) => (n.firstChild && n.firstChild.nodeType === 3 && n.childNodes.length === 1 ? arOf(n.firstChild) : n.textContent);

  // the nodes of `list` side by side, in this order, before `ref`
  const place = (P, list, ref) => { for (let i = list.length - 1; i >= 0; i--) { if (list[i].parentNode !== P || list[i].nextSibling !== ref) P.insertBefore(list[i], ref); ref = list[i]; } };
  function undo(P) {   // the order the page gave its nodes
    const recs = ORD.get(P); if (!recs) return;
    ORD.delete(P);
    for (const r of recs) {
      const now = r.now.filter((n) => n.parentNode === P);
      if (now.length) {
        const ref = now[now.length - 1].nextSibling;
        place(P, r.run.filter((n) => n.parentNode === P || r.out.has(n)), ref);
      }
      for (const n of r.made) if (n.parentNode === P) n.remove();
    }
  }
  // where each atom stands in the English: after the one before it if it can, else wherever it is; null = the English has it not
  function layout(en, atoms) {
    const used = [], at = [];
    let from = 0;
    const word = /[A-Za-z0-9]/;
    const free = (a, b) => used.every(([x, y]) => b <= x || a >= y);
    const look = (w, start) => { for (let i = en.indexOf(w, start); i >= 0; i = en.indexOf(w, i + 1)) { const j = i + w.length;
      if (free(i, j) && !(word.test(w[0]) && word.test(en[i - 1] || "")) && !(word.test(w[w.length - 1]) && word.test(en[j] || ""))) return i; } return -1; };
    for (const a of atoms) {
      const w = a.en; let i = w ? look(w, from) : -1;
      if (i < 0 && w) i = look(w, 0);
      if (i < 0) continue;
      used.push([i, i + w.length]); at.push([i, a]); from = i + w.length;
    }
    at.sort((x, y) => x[0] - y[0]);
    const seq = []; let p = 0;
    for (const [i, a] of at) { seq.push(en.slice(p, i), a.node); p = i + a.en.length; }
    seq.push(en.slice(p));
    return seq;   // text, node, text, node, …, text
  }
  function run(P, nodes) {
    const texts = nodes.filter((n) => n.nodeType === 3), ars = new Map(texts.map((n) => [n, arOf(n)]));
    const atoms = nodes.filter((n) => n.nodeType === 1).map((node) => { const ar = tidy(atomAr(node)); return { node, ar, en: tr.t(ar) ?? ar }; });
    const raw = nodes.map((n) => (n.nodeType === 3 ? ars.get(n) : atomAr(n))).join("");
    const en = tr.t(raw);
    if (en == null) {   // not as one sentence: each piece between the <bdi> by itself, all of them or none
      const each = texts.map((n) => { const s = ars.get(n), e = tr.t(s); return e == null ? null : /^\s*/.exec(s)[0] + e + (s.trim() ? /\s*$/.exec(s)[0] : ""); });
      if (each.some((e) => e == null)) { for (const n of texts) if (n.data !== ars.get(n)) n.data = ars.get(n); keepArabic(P); return; }
      texts.forEach((n, i) => setText(n, ars.get(n), each[i]));
      return;
    }
    const seq = layout(en, atoms);
    seq[0] = /^\s*/.exec(raw)[0] + seq[0]; seq[seq.length - 1] += raw.trim() ? /\s*$/.exec(raw)[0] : "";
    // the usual case: the same <bdi> in the same order, with a text node wherever the English needs one
    const gaps = [[]]; for (const n of nodes) n.nodeType === 3 ? gaps[gaps.length - 1].push(n) : gaps.push([]);
    const same = seq.length === atoms.length * 2 + 1 && atoms.every((a, i) => seq[i * 2 + 1] === a.node);
    if (same && gaps.every((g, i) => g.length || !seq[i * 2])) { gaps.forEach((g, i) => g.forEach((n, k) => setText(n, ars.get(n), k ? "" : seq[i * 2]))); return; }
    const pool = [...texts], made = [], now = [];
    for (const x of seq) {
      if (typeof x !== "string") { now.push(x); continue; }
      if (!x) continue;
      let n = pool.shift();
      if (n) setText(n, ars.get(n), x); else { n = doc.createTextNode(x); made.push(n); }
      now.push(n);
    }
    for (const n of pool) { setText(n, ars.get(n), ""); now.push(n); }
    const ref = nodes[nodes.length - 1].nextSibling, out = new Set(nodes.filter((n) => !now.includes(n)));
    place(P, now, ref);
    for (const n of out) n.remove();
    if (!now.length) return;
    const recs = ORD.get(P) || []; recs.push({ run: nodes, now, made, out }); ORD.set(P, recs);
  }
  function keepArabic(P) {
    if (!FLIP.has(P)) FLIP.set(P, [P.getAttribute("dir"), P.getAttribute("lang")]);
    P.setAttribute("dir", "rtl"); P.setAttribute("lang", "ar"); P.setAttribute("data-only-ar", ""); only.add(P);
  }
  const back = (el) => {   // the element's own dir and lang
    const f = FLIP.get(el); if (!f) return;
    FLIP.delete(el);
    for (const [k, v] of [["dir", f[0]], ["lang", f[1]]]) if (v == null) el.removeAttribute(k); else el.setAttribute(k, v);
    if (only.delete(el)) el.removeAttribute("data-only-ar");
  };
  function texts(P) {
    undo(P);
    if (only.has(P)) { back(P); flip(P); }
    const runs = []; let cur = [], has = false;
    for (let n = P.firstChild; ; n = n.nextSibling) {
      const text = n && n.nodeType === 3;
      if (text || (n && isAtom(n))) { cur.push(n); has = has || (text ? NEED.test(arOf(n)) : LET.test(atomAr(n))); continue; }
      if (has) runs.push(cur);
      cur = []; has = false;
      if (!n) break;
    }
    for (const r of runs) run(P, r);
  }
  function attrs(el) {
    let rec = ATT.get(el);
    for (const k of ATTRS) {
      const v = el.getAttribute(k); if (v == null) continue;
      const r = rec && rec[k];
      if (r && r.en === v) continue;             // ours: nothing new
      if (!NEED.test(v)) continue;
      const e = tr.t(v); if (e == null) continue;   // a label with no English: the reader reads it in Arabic
      if (!rec) ATT.set(el, rec = {});
      rec[k] = { ar: v, en: e }; el.setAttribute(k, e);
    }
  }
  function flip(el) {
    if (el.getAttribute("dir") !== "rtl" || el.hasAttribute("data-only-ar")) return;
    FLIP.set(el, ["rtl", el.getAttribute("lang")]);
    el.setAttribute("dir", "ltr"); if (el.getAttribute("lang") === "ar") el.setAttribute("lang", "en");
  }
  function each(top, fn) {
    if (top.nodeType !== 1 || top.closest(LEAVE)) return;
    const w = doc.createTreeWalker(top, 1, { acceptNode: (n) => (n.matches(LEAVE) ? 2 : 1) });   // 1: elements; 2: neither it nor what is in it
    const all = [top]; while (w.nextNode()) all.push(w.currentNode);
    for (const el of all) fn(el);
  }
  const english = (top) => { each(top, (el) => { flip(el); attrs(el); if (!SKIP.has(el.tagName) && el.firstChild && !(el.ownerSVGElement)) texts(el); }); if (lines.size) reorder(); };
  const arabic = (top) => each(top, (el) => {
    undo(el);
    for (const n of el.childNodes) { const r = n.nodeType === 3 && TXT.get(n); if (r) { if (n.data === r.en) n.data = r.ar; TXT.delete(n); } }
    const a = ATT.get(el); if (a) { for (const [k, r] of Object.entries(a)) if (el.getAttribute(k) === r.en) el.setAttribute(k, r.ar); ATT.delete(el); }
    back(el);
  });

  // «Some texts are in Arabic only for now.» in the drawer, under its notice, while one is on the screen
  function line() {
    lineTimer = 0;
    for (const el of only) if (!el.isConnected) only.delete(el);
    const seen = on && [...only].some((el) => el.getClientRects().length > 0);
    for (const root of held) {
      const panel = root.querySelector(".fl-panel"), old = root.querySelector("[data-ar-only-line]");
      if (old && !seen) old.remove();
      if (seen && !old && panel) { const p = doc.createElement("p"); p.className = "fl-small"; p.setAttribute("data-ar-only-line", ""); p.textContent = NOTE; panel.append(p); }
    }
    if (mo) mo.takeRecords();
  }
  const lineSoon = () => { if (!lineTimer) lineTimer = setTimeout(line, 250); };   // not on every frame: it reads the page's layout

  function changed(list) {
    const P = new Set(), E = new Set(), A = new Set();
    for (const m of list) {
      const el = m.target;
      if (m.type === "attributes") { A.add(el); continue; }
      if (m.type === "characterData") { if (el.parentNode) P.add(el.parentNode); continue; }
      P.add(el);
      for (const n of m.addedNodes) if (n.nodeType === 1) E.add(n);
    }
    if (on) {
      for (const el of E) if (el.isConnected) english(el);
      for (const el of P) {
        const at = el.nodeType === 1 && isAtom(el) ? el.parentNode : el;   // a number inside a sentence: the sentence
        if (at && at.nodeType === 1 && at.isConnected && !SKIP.has(at.tagName) && !at.ownerSVGElement && !at.closest(LEAVE)) texts(at);
      }
      for (const el of A) attrs(el);
      if (lines.size) reorder();
      if (only.size) lineSoon();
    } else for (const el of E) if (el.isConnected) arabic(el);   // a card the page kept aside while it was in English
    mo.takeRecords();   // our own writes
  }
  const WATCH = { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: [...ATTRS, "hidden", "data-drawer"] };
  // a scene the page has closed is no root any more (its canvas and its 173 controls would stay in memory)
  const drop = () => { for (const r of held) if (!r.isConnected) held.delete(r); };
  function lang(l) {
    if (l !== "en" && l !== "ar") return on ? "en" : "ar";
    if ((l === "en") === on) return l;
    on = l === "en"; drop();
    if (on && !ready) {
      ready = true; pairsOf(tr, data);
      const st = doc.createElement("style"); st.setAttribute("data-fl-i18n", ""); st.textContent = CSS; doc.head.append(st);
      mo = new MutationObserver(changed);
    }
    for (const r of held) { on ? english(r) : arabic(r); mo.observe(r, on ? WATCH : { childList: true, subtree: true }); }
    if (!on) only.clear();
    line();
    return l;
  }
  return {
    lang,
    learn(json) { tr.learn(json, plainOf(data.FACTS, data.P)); if (on) { for (const r of held) english(r); mo.takeRecords(); line(); } },
    attach(el) { drop(); if (!el || held.has(el)) return; held.add(el); if (on) english(el); if (mo) { mo.observe(el, on ? WATCH : { childList: true, subtree: true }); mo.takeRecords(); } if (on) line(); },
  };
}
