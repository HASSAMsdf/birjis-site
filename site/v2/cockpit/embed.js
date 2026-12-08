// Birjis interactive Cessna 172S cockpit: an original SVG panel (G1000 NXi-style, 2017–2022 or 2023+, and a classic six-pack).
// The panel is never mirrored (dir=ltr) — only cards and text are RTL. Every hotspot is <g role="button" tabindex="0" aria-label>.
// Modes: explore (free) · «أين الجهاز؟» quiz · checklist (our own words, refer to the POH) · simple simulation (no physics) · failures.
// Hotspot texts come from content/c172/cockpit.json; airspeed arcs, the suction band, the RPM redline and the standard rate from the
// verified facts (opts.facts), with no typed fallback.
//
// mountCockpit(root, opts) draws the whole cockpit inside `root` (an element: #cockpit on /c172/cockpit/, or the .cockpit-app div inside
// the app's shadow root) and returns a handle {unmount, setPaid, setMode, highlight, setModesData, setTheme, getState, setState, spots, S, paid}.
// getState() / setState(st): what the user has on screen (mode, checklist step, quiz, open card, lit hotspots, sliders and failures, zoom),
// so a host that mounts the cockpit again (the app's language switch, 186k) puts it back; panel and variant go to the new mount's opts.
// opts: paid (bool) · panel ("nxi"|"classic") · variant ("2017-2022"|"2023+", else the saved choice) · highlight (ids, array or "a,b":
//       lit, the first one's card open, panned to on a zoomed panel and scrolled into view when the cockpit opens)
//       facts ({key:{value,unit,status}}, verified values only are shown) · lockHTML(mode) (the box shown for a paid mode while !paid) · storage ({get(k),set(k,v)})
//       theme ("light"|"dark": the tokens of .cockpit-app[data-theme], base.css)
//       loadModes() → Promise<the paid texts of check, sim and fail (content/c172/cockpit-modes.json) | null>: asked once, only while paid
//       noTextsHTML(mode) (the box shown in a paid mode when those texts are not available in this copy)
//       note (false: no «لوحة أصلية… دليل POH» line under the cockpit, where the host page writes its own: the app's .ck7foot, 186k)
//       lang ("en": the app's English mode, 186k: its own words in English, each hotspot's and mode's text from its *_en sibling
//       (desc_en, checklist_steps_en, phase_en, step_en, sim_intro_en, …); a text without English yet stays Arabic, marked lang="ar"
//       dir="rtl". Anything else: Arabic, as on /c172/cockpit/) · onArabic(on) (English: called when the cockpit starts or stops showing
//       a text in Arabic, so the host says «Arabic only for now» only then)
// This file carries no paid text: the checklist steps and the simulation and failure explanations come only from loadModes/setModesData.
// The animation loop runs only while a moving mode is open, the root is in the document and the page is visible; unmount() stops it for good
// and empties the root.
import CK from "../../../content/c172/cockpit.json" with { type: "json" };
import { el, g, text, asiDial, attitude, altimeter, turnCoordinator, headingCard, vsiDial, gauge, knob, key, rocker } from "./instruments.js";

const HS = Object.fromEntries(CK.hotspots.map((h) => [h.id, h]));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// localStorage can be missing or throw (a Claude artifact with blocked storage, a private window): every read and write is guarded
const safeStorage = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const DEFAULT_LOCK_EN = () => `<div class="locked"><div class="lk" aria-hidden="true">🔒</div><h3>This mode is for Cessna 172 section subscribers</h3><p class="muted">Explore is free for everyone. The quiz, checklist, simulation and failures are part of the yearly subscription.</p><a class="btn" href="/account/?buy=1">Subscribe or redeem a code</a></div>`;
const DEFAULT_LOCK = () => `<div class="locked"><div class="lk" aria-hidden="true">🔒</div><h3>هذا الوضع للمشتركين في قسم سيسنا 172</h3><p class="muted">الاستكشاف مجاني للجميع. الاختبار وقائمة الفحص والمحاكاة والأعطال ضمن الاشتراك السنوي.</p><a class="btn" href="/account/?buy=1">اشترك أو فعّل كوداً</a></div>`;
const THEMES = ["light", "dark"];

export function mountCockpit(root, opts = {}) {
  // English (opts.lang "en"): t(ar, en) picks the words; pick(o, k) the content text k of o or its English sibling (k with _ar → _en, else
  // k + "_en"), [text, true] when it has none yet (the Arabic, marked by the caller: AR); every view reports whether it shows Arabic
  const EN = opts.lang === "en", t = (ar, en) => (EN ? en : ar), AR = ' lang="ar" dir="rtl"';
  const enKey = (k) => (/_ar$/.test(k) ? k.slice(0, -3) + "_en" : k + "_en"), ARL = /\p{Script=Arabic}/u;   // (no \u06xx escape: the app bundle keeps Arabic as UTF-8, c172_gen_test)
  const pick = (o, k) => { const v = o?.[k]; if (!EN || v == null) return [v, false]; const e = o[enKey(k)];
    if (Array.isArray(v)) return v.some((x) => ARL.test(x)) ? (Array.isArray(e) && e.length === v.length && e.every((x) => typeof x === "string" && x.trim()) ? [e, false] : [v, true]) : [v, false];
    return ARL.test(String(v)) ? (typeof e === "string" && e.trim() ? [e, false] : [v, true]) : [v, false]; };
  const ARS = { card: false, mode: false, eff: false }; let arWas;
  const arSet = (k, on) => { ARS[k] = !!on; const now = EN && (ARS.card || ARS.mode || ARS.eff); if (now !== arWas) { arWas = now; try { opts.onArabic?.(now); } catch {} } };
  const store = opts.storage || safeStorage, lockHTML = typeof opts.lockHTML === "function" ? opts.lockHTML : EN ? DEFAULT_LOCK_EN : DEFAULT_LOCK;
  // the facts map (content/facts + facts.d, as tools/pages/paid.mjs merges them): only a VERIFIED value is ever drawn or written out
  const FA = opts.facts || {}, F = Object.fromEntries(Object.entries(FA).filter(([, f]) => f && f.status === "verified"));
  const range = (k) => String(F[k]?.value ?? "").split("–").map(Number);
  const ARCS = { white: range("speed.arc_white"), green: range("speed.arc_green"), yellow: range("speed.arc_yellow"), red: Number(F["speed.redline"]?.value) };
  // the dial bands and marks come from verified facts only, never a number typed here: a missing fact draws no band, no mark, no turn
  // trend. There is no fact for the tachometer's green arc, so the tach and the EIS RPM dial show the redline mark alone.
  const num = (k) => { const v = Number(F[k]?.value); return Number.isFinite(v) && v > 0 ? v : null; };
  const span = (k) => { const r = range(k); return r.length === 2 && r.every(Number.isFinite) && r[0] < r[1] ? r : null; };
  const STD = num("phak.standard_rate"), RED = num("engine.tach_redline"), VAC = span("vac.normal"), VAC_MID = VAC ? (VAC[0] + VAC[1]) / 2 : 0;
  const rpmMarks = RED ? [{ v: RED }] : [], turnOf = (rate) => (STD ? rate / STD : 0);
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // {{fact:key}} → «value unit»; a fact still under review shows «قيد التحقق» and no number; an unknown key «؟» (validate:content refuses it).
  // en: an English text (the English mode's), whose held fact reads "being checked" and whose worded value is its English (value_en, unit_en)
  const factTxt = (s, en) => esc(s).replace(/\{\{fact:([a-z0-9_.]+)\}\}/g, (_, k) => { const f = F[k]; if (f) { const v = en && f.value_en != null ? f.value_en : f.value, u = en && f.unit_en != null ? f.unit_en : f.unit;
    return `<bdi class="fact">${esc(v)}${u ? (/^°|^%/.test(u) ? "" : " ") + esc(u) : ""}</bdi>`; }
    return FA[k] ? (en ? `<span class="nr" data-k="${esc(k)}" title="This value is being checked against a published source">being checked</span>` : `<span class="nr" data-k="${esc(k)}" title="هذه القيمة قيد التحقق من مصدر منشور">قيد التحقق</span>`) : "؟"; });
  // a content text in the language on screen: [html of its English, or of its Arabic, the attributes that mark an Arabic one]
  const ptx = (o, k) => { const [v, a] = pick(o, k); return [factTxt(v, EN && !a), a ? AR : "", a]; };
  const ids = (h) => (Array.isArray(h) ? h : String(h || "").split(",")).map((x) => String(x).trim()).filter(Boolean);
  let PAID = !!opts.paid, dead = false, MODES;
  const noTexts = typeof opts.noTextsHTML === "function" ? opts.noTextsHTML : () => `<div class="callout warn" style="margin-top:0"><strong class="ct">${t("نصوص هذا الوضع للمشتركين", "This mode's texts are for subscribers")}</strong>${t("تصل من الخادم بعد التحقق من اشتراك قسم سيسنا 172، ولم تصل الآن.", "They come from the server once the Cessna 172 section subscription is checked, and have not arrived now.")}${typeof opts.loadModes === "function" ? ` <button class="btn ghost" data-ckretry>${t("أعد المحاولة", "Try again")}</button>` : ""}</div>`;
  let panel = opts.panel === "classic" ? "classic" : "nxi", variant = ["2017-2022", "2023+"].includes(opts.variant) ? opts.variant : store.get("birjis-ck-var") || "2023+", modeName = "explore", HL = ids(opts.highlight);
  if (!["2017-2022", "2023+"].includes(variant)) variant = "2023+";
  const setTheme = (t) => { if (THEMES.includes(t)) root.setAttribute("data-theme", t); else root.removeAttribute("data-theme"); };
  setTheme(opts.theme);
  root.innerHTML = `<div class="ck-top toolbar">
  <div class="tabs" role="tablist" aria-label="${t("اللوحة", "Panel")}"><button role="tab" data-p="nxi">G1000 NXi-style</button><button role="tab" data-p="classic">${t("كلاسيكية", "Classic")}</button></div>
  <label class="ck-var">${t("النسخة", "Version")} <select id="ckVar"><option value="2017-2022">${t("2017–2022 (احتياطي ميكانيكي)", "2017–2022 (mechanical standby)")}</option><option value="2023+">${t("2023+ (GI 275، بلا فاكيوم)", "2023+ (GI 275, no vacuum)")}</option></select></label></div>
  <div class="tabs ck-modes" role="tablist" aria-label="${t("الوضع", "Mode")}"><button role="tab" data-m="explore">${t("استكشاف", "Explore")}</button><button role="tab" data-m="quiz">${t("أين الجهاز؟", "Where is it?")}</button><button role="tab" data-m="check">${t("قائمة الفحص", "Checklist")}</button><button role="tab" data-m="sim">${t("محاكاة", "Simulation")}</button><button role="tab" data-m="fail">${t("أعطال", "Failures")}</button></div>
  <div class="ck-stage"><div class="ck-svgwrap" dir="ltr"></div><div class="ck-zoom"><button data-z="in" aria-label="${t("تكبير", "Zoom in")}">＋</button><button data-z="out" aria-label="${t("تصغير", "Zoom out")}">－</button><button data-z="0" aria-label="${t("إعادة الحجم", "Reset zoom")}">⤢</button></div></div>
  <div class="ck-side"><div id="ckMode"></div><div id="ckCard" class="card" hidden aria-live="polite"></div></div>
  <details class="mod"><summary>${t("كل نقاط اللوحة (قائمة نصية)", "Every point of the panel (text list)")}</summary><ul class="items" id="ckList"></ul></details>
  ${opts.note === false ? "" : `<p class="muted" style="font-size:13px">${t("لوحة أصلية مرسومة لبيرجس للتعليم فقط، وليست صورة جهاز حقيقي. استخدم دائماً دليل POH لطائرتك وقائمة فحصها.", "An original panel drawn for Birjis for learning only, not a picture of a real unit. Always use your aircraft's POH and its checklist.")}</p>`}`;
  const wrap = root.querySelector(".ck-svgwrap"), cardBox = root.querySelector("#ckCard"), modeBox = root.querySelector("#ckMode");
  root.querySelector("#ckVar").value = variant;
  let svg, inst = {}, spots = {}, vb = [0, 0, 1600, 900], FRAMES = {}, BOX = {};   // FRAMES: a display (PFD, MFD, audio panel) → the devices drawn inside its frame; BOX: what each hotspot draws

  function hot(id, parent, draw) {   // a hotspot: role=button, focusable, 44px-ish targets drawn bigger than the art when small
    const h = HS[id]; if (!h) { const k = g({}, parent); draw(k); return k; }
    const k = g({ class: "hs", "data-id": id, role: "button", tabindex: 0, "aria-label": EN ? h.name_en : `${h.name_ar} (${h.name_en})` }, parent); draw(k);
    spots[id] = k; return k;
  }
  function build() {
    wrap.innerHTML = ""; spots = {}; inst = {};
    svg = el("svg", { viewBox: vb.join(" "), class: "ck-svg", role: "img", "aria-label": panel === "nxi" ? t("لوحة سيسنا 172S بأسلوب G1000 NXi", "Cessna 172S panel in the G1000 NXi style") : t("لوحة سيسنا 172 الكلاسيكية", "Classic Cessna 172 panel") }, wrap);
    el("rect", { x: 0, y: 0, width: 1600, height: 900, fill: "#55595f" }, svg); el("rect", { x: 0, y: 0, width: 1600, height: 66, fill: "#1a1b1e" }, svg);
    el("rect", { x: 0, y: 545, width: 1600, height: 355, fill: "#4a4e54" }, svg);
    const hits = g({ class: "ck-hits" }, svg);   // the gap-filling tap areas: under every drawing (tapAreas)
    hot("magnetic_compass", svg, (k) => { el("rect", { x: 768, y: 6, width: 64, height: 50, rx: 8, fill: "#111" }, k); text("N 3 6", 800, 31, { "font-size": 13 }, k); });
    if (panel === "nxi") nxi(); else classic();
    lower();
    for (const [id, k] of Object.entries(spots)) { k.addEventListener("click", () => tap(id)); k.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(id); } }); }
    try { tapAreas(hits); } catch {}
    if (matchMedia("(max-width: 720px)").matches && vb[2] === 1600) vb = [0, 60, 860, 483.75];   // phones start zoomed in (drag to pan, pinch to zoom)
    svg.setAttribute("viewBox", vb.join(" "));
    list(); highlight(HL.filter((x) => spots[x])); zoomInit(); failLook();
  }
  // ---- tap areas. A hotspot takes a tap on its own drawing (the browser hits no clipped-away pixel), so a device drawn above another
  // (the tapes on the attitude, a knob on the PFD bezel) wins there by itself. Two kinds of invisible rects add to that, both measured
  // from what is DRAWN (getBBox ignores clip-path: the attitude ball and the tapes are cut to their clip, a stroke adds half its width):
  // - the gaps inside a hotspot (between its two gauges, its switches) take a tap from one rect per cluster of its drawing, all in ONE
  //   layer under every drawing (`hits`), largest first: a smaller device's rect lies above a bigger one, and none covers a drawing;
  // - a device smaller than 52 panel units (≥ 24 CSS px at the phone's starting zoom) also gets a rect of up to 52×52 in its own group,
  //   cut back so it never reaches a neighbour: only a hotspot that holds it whole (the PFD bezel under its knobs) lies beneath it.
  const MIN_TAP = 52, JOIN = MIN_TAP / 2;
  const area = (b) => (b[2] - b[0]) * (b[3] - b[1]);
  const uni = (a, b) => (!a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  const cut = (a, b) => { const r = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; return r[0] < r[2] && r[1] < r[3] ? r : null; };
  const holds = (a, b) => a[0] <= b[0] && a[1] <= b[1] && a[2] >= b[2] && a[3] >= b[3];
  const gap = (a, b) => Math.max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3]);
  function clipBox(id) { const c = svg.querySelector(`clipPath[id="${id}"]`), s = c && c.firstElementChild, n = (k) => Number(s.getAttribute(k)) || 0; if (!s) return null;
    if (s.tagName === "circle") return [n("cx") - n("r"), n("cy") - n("r"), n("cx") + n("r"), n("cy") + n("r")];
    return s.tagName === "rect" ? [n("x"), n("y"), n("x") + n("width"), n("y") + n("height")] : null; }
  // [x0, y0, x1, y1] of what a node draws, in its parent's user space (its clip-path and its own transform applied)
  function drawn(n) {
    const tag = n.tagName; if (tag === "defs" || tag === "clipPath") return null;
    let b = null;
    if (tag === "g") for (const c of n.children) b = uni(b, drawn(c));
    else { let r = null; try { r = n.getBBox(); } catch {} if (r && (r.width || r.height)) { const s = n.getAttribute("stroke"), w = s && s !== "none" ? (Number(n.getAttribute("stroke-width")) || 1) / 2 : 0; b = [r.x - w, r.y - w, r.x + r.width + w, r.y + r.height + w]; } }
    const cp = /url\(#([^)]+)\)/.exec(n.getAttribute("clip-path") || ""), c = cp && clipBox(cp[1]); if (b && c) b = cut(b, c);
    const t = n.transform && n.transform.baseVal; if (b && t && t.numberOfItems) { const m = t.consolidate().matrix, P = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
      b = [Math.min(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[0])), Math.max(...P.map((p) => p[1]))]; }
    return b;
  }
  // a hotspot's drawing as clusters: pieces less than JOIN apart are one (two far yokes are two, a row of switches one)
  function pieces(k) { const P = [...k.children].map(drawn).filter(Boolean);
    for (let joined = true; joined; ) { joined = false; for (let i = 0; i < P.length && !joined; i++) for (let j = i + 1; j < P.length; j++) if (gap(P[i], P[j]) < JOIN) { P[i] = uni(P[i], P[j]); P.splice(j, 1); joined = true; break; } }
    return P; }
  function tapAreas(hits) {
    const PC = Object.fromEntries(Object.entries(spots).map(([id, k]) => [id, pieces(k)])), rect = (b, attrs) => el("rect", { x: b[0], y: b[1], width: b[2] - b[0], height: b[3] - b[1], fill: "transparent", ...attrs });
    // a display drawn as one frame (a rect of at least 85% of its area: the PFD, the MFD, the audio panel) and the devices inside it:
    // the quiz takes a tap on the attitude, a tape or a bezel key as a tap on the PFD it asked for
    const B = Object.fromEntries(Object.entries(PC).map(([id, P]) => [id, P.reduce(uni, null)])); FRAMES = {}; BOX = B;
    for (const [id, k] of Object.entries(spots)) { const f = B[id] && [...k.children].filter((c) => c.tagName === "rect").map(drawn).find((x) => x && area(x) >= 0.85 * area(B[id]));
      const inner = f ? Object.keys(spots).filter((o) => o !== id && B[o] && holds(f, B[o])) : []; if (inner.length) FRAMES[id] = new Set(inner); }
    const under = [];
    for (const [id, k] of Object.entries(spots)) { const P = PC[id]; if (!P.length) continue; const b = B[id];
      if (b[2] - b[0] < MIN_TAP || b[3] - b[1] < MIN_TAP) {   // a small device: up to 52×52 in its own group, short of every neighbour
        const gx = Math.max(0, MIN_TAP - (b[2] - b[0])) / 2, gy = Math.max(0, MIN_TAP - (b[3] - b[1])) / 2; let r = [b[0] - gx, b[1] - gy, b[2] + gx, b[3] + gy];
        for (const [o, Q] of Object.entries(PC)) if (o !== id) for (const c of Q) { if (holds(c, b) || cut(c, b) || !cut(c, r)) continue;
          const opts = [c[0] >= b[2] && [r[0], r[1], Math.min(r[2], c[0]), r[3]], c[2] <= b[0] && [Math.max(r[0], c[2]), r[1], r[2], r[3]], c[1] >= b[3] && [r[0], r[1], r[2], Math.min(r[3], c[1])], c[3] <= b[1] && [r[0], Math.max(r[1], c[3]), r[2], r[3]]].filter(Boolean);
          r = opts.sort((x, y) => area(y) - area(x))[0] || r; }
        k.prepend(rect(r, { "data-pad": "" }));
      }
      for (const p of P) under.push([id, p]);
    }
    under.sort((a, b) => area(b[1]) - area(a[1])).forEach(([id, p]) => hits.append(rect(p, { "data-hit": id, cursor: "pointer" })));
    hits.addEventListener("click", (e) => { const id = e.target.getAttribute && e.target.getAttribute("data-hit"); if (id && spots[id]) tap(id); });
  }
  function nxi() {
    hot("aoa_indicator", svg, (k) => { el("rect", { x: 720, y: 10, width: 30, height: 46, rx: 5, fill: "#111" }, k); for (const [y, c] of [[16, "#e0453a"], [27, "#e6b33a"], [38, "#2fa86a"]]) el("path", { d: `M727 ${y} l8 6 l8 -6`, stroke: c, "stroke-width": 3, fill: "none" }, k); });
    // PFD
    hot("pfd", svg, (k) => { el("rect", { x: 30, y: 80, width: 610, height: 455, rx: 16, fill: "#24262a", stroke: "#3a3d44", "stroke-width": 3 }, k); el("rect", { x: 95, y: 108, width: 480, height: 360, fill: "#000" }, k); });
    const scr = g({}, svg);
    hot("attitude", scr, (k) => (inst.pfdAtt = attitude(335, 270, 0, k, { square: true, w: 480, h: 360 })));
    hot("airspeed_tape", scr, (k) => (inst.tapeIas = tape(110, 140, 70, 260, k, { ppu: 4, arcs: true })));
    hot("altitude_tape", scr, (k) => (inst.tapeAlt = tape(490, 140, 76, 260, k, { ppu: 0.6, step: 20, label: 100, top: 13000 })));
    inst.vsBar = g({}, scr); el("rect", { x: 568, y: 160, width: 7, height: 220, fill: "#111" }, inst.vsBar); inst.vsPtr = el("rect", { x: 566, y: 268, width: 11, height: 4, fill: "#fff", class: "mv" }, inst.vsBar);
    hot("hsi", scr, (k) => { el("circle", { cx: 335, cy: 400, r: 66, fill: "rgba(27,29,33,.92)" }, k); inst.pfdHsi = headingCard(335, 400, 62, k, { rose: false }); });
    el("rect", { x: 95, y: 468, width: 480, height: 0, fill: "#000" }, scr);
    inst.pfdTurn = el("path", { d: "M335 330 h0", stroke: "#ff3bd4", "stroke-width": 5, class: "mv" }, scr);
    hot("pfd_softkeys", svg, (k) => { for (let i = 0; i < 12; i++) key(100 + i * 39.5, 490, 34, 18, "", k); });
    for (const [id, x, y] of [["nav_vol_id", 62, 130], ["nav_ff_transfer", 62, 180], ["nav_knob", 62, 240]]) hot(id, svg, (k) => (id.endsWith("transfer") ? key(x - 20, y - 10, 40, 20, "↔", k, { size: 13 }) : knob(x, y, id === "nav_knob" ? 22 : 16, k)));
    for (const [id, x, y, lab] of [["com_vol_sq", 608, 130], ["com_ff_transfer", 608, 180, "↔"], ["com_knob", 608, 240], ["crs_baro", 608, 305], ["joystick", 608, 360], ["direct_to", 590, 408, "D→"], ["menu", 626, 408, "MENU"], ["fpl", 590, 432, "FPL"], ["proc", 626, 432, "PROC"], ["clr", 590, 456, "CLR"], ["ent", 626, 456, "ENT"], ["fms_knob", 608, 500]])
      hot(id, svg, (k) => (lab ? key(x - 17, y - 10, 34, 20, lab, k, { size: 8 }) : knob(x, y, ["com_knob", "fms_knob", "crs_baro"].includes(id) ? 20 : 15, k)));
    // audio panel with the red DISPLAY BACKUP button
    hot("audio_panel", svg, (k) => { el("rect", { x: 650, y: 80, width: 100, height: 455, rx: 10, fill: "#202226", stroke: "#3a3d44", "stroke-width": 2 }, k); for (let i = 0; i < 9; i++) key(662, 100 + i * 38, 76, 26, ["COM1", "COM2", "NAV1", "NAV2", "MKR", "DME", "PA", "SPKR", "PILOT"][i], k, { size: 9 }); });
    hot("display_backup", svg, (k) => key(662, 470, 76, 40, "DISPLAY BACKUP", k, { fill: "#8a1f1a", size: 8 }));
    // MFD with the engine strip (EIS) and the AFCS keys on its bezel
    hot("mfd", svg, (k) => { el("rect", { x: 760, y: 80, width: 610, height: 455, rx: 16, fill: "#24262a", stroke: "#3a3d44", "stroke-width": 3 }, k); inst.mfdScr = el("rect", { x: 820, y: 108, width: 480, height: 360, fill: "#0b1626" }, k);
      inst.mfdMap = g({}, k); for (let i = 0; i < 6; i++) el("path", { d: `M${950 + i * 50} 120 q40 160 -20 340`, stroke: "#163a2a", "stroke-width": 26, fill: "none" }, inst.mfdMap); el("path", { d: "M1120 280 l12 -30 l12 30 l-12 -8 z", fill: "#fff" }, inst.mfdMap); });
    hot("eis_strip", svg, (k) => (inst.eis = eis(822, 110, k)));
    hot("hdg_knob", svg, (k) => knob(792, 130, 15, k)); hot("alt_knob", svg, (k) => knob(792, 470, 18, k));
    hot("afcs_keys", svg, (k) => { ["AP", "FD", "NAV", "ALT", "VS", "FLC", "HDG", "APR", "VNV", "UP", "DN"].forEach((t, i) => key(774 + (i % 2) * 0, 165 + i * 25, 36, 20, t, k, { size: 8 })); });
    // standby: three mechanical instruments (2017–2022) or one GI 275 (2023+)
    if (variant === "2017-2022") hot("standby_2017_2022", svg, (k) => { inst.sbAsi = asiDial(1460, 145, 52, ARCS, k); inst.sbAi = attitude(1460, 290, 52, k); inst.sbAlt = altimeter(1460, 440, 52, k); });
    else hot("standby_gi275", svg, (k) => { el("rect", { x: 1392, y: 190, width: 136, height: 136, rx: 18, fill: "#1b1d21", stroke: "#3a3d44", "stroke-width": 3 }, k); inst.sbAi = attitude(1460, 258, 0, k, { square: true, w: 112, h: 112 }); text("STBY", 1460, 340, { "font-size": 10, fill: "#a1a1aa" }, k); });
  }
  function classic() {
    hot("annunciators", svg, (k) => { el("rect", { x: 240, y: 76, width: 330, height: 26, rx: 4, fill: "#101114" }, k); inst.ann = {}; [["OIL PRESS", 290], ["L VAC", 380], ["VAC R", 450], ["VOLTS", 525]].forEach(([t, x]) => (inst.ann[t] = text(t, x, 89, { "font-size": 11, fill: "#333" }, k))); });
    hot("clock_oat_voltmeter", svg, (k) => { el("circle", { cx: 100, cy: 160, r: 46, fill: "#0c0d0f", stroke: "#3a3d44", "stroke-width": 6 }, k); text("12:00", 100, 160, { "font-size": 13 }, k); });
    hot("ammeter_vacuum", svg, (k) => (inst.vac = gauge(100, 420, 46, { min: 0, max: 10, bands: VAC ? [[VAC[0], VAC[1], "#2fa86a"]] : [], label: "SUCTION" }, k)));
    hot("asi", svg, (k) => (inst.asi = asiDial(250, 200, 72, ARCS, k))); hot("ai", svg, (k) => (inst.ai = attitude(420, 200, 72, k))); hot("altimeter", svg, (k) => (inst.alt = altimeter(590, 200, 72, k)));
    hot("turn_coordinator", svg, (k) => (inst.tc = turnCoordinator(250, 390, 72, k))); hot("heading_indicator", svg, (k) => (inst.hi = headingCard(420, 390, 72, k))); hot("vsi", svg, (k) => (inst.vsi = vsiDial(590, 390, 72, k)));
    hot("tach", svg, (k) => (inst.tach = gauge(760, 300, 62, { min: 0, max: 3500, label: "RPM ×100", marks: rpmMarks }, k)));
    hot("radio_stack", svg, (k) => { for (let i = 0; i < 4; i++) { el("rect", { x: 880, y: 90 + i * 100, width: 300, height: 82, rx: 6, fill: "#151619", stroke: "#3a3d44" }, k); el("rect", { x: 900, y: 108 + i * 100, width: 150, height: 30, fill: "#2b0d0d" }, k); text(["COM/NAV", "COM/NAV", "XPDR", "AUDIO"][i], 1110, 123 + i * 100, { "font-size": 11, fill: "#9aa" }, k); } });
    hot("fuel_qty_l_r", svg, (k) => { gauge(1280, 140, 42, { min: 0, max: 1, label: "FUEL L", bands: [[0, 0.1, "#c0392b"]] }, k).set(0.8); gauge(1400, 140, 42, { min: 0, max: 1, label: "FUEL R", bands: [[0, 0.1, "#c0392b"]] }, k).set(0.75); });
    hot("oil_temp_press", svg, (k) => { gauge(1280, 270, 42, { min: 0, max: 1, label: "OIL T", bands: [[0.25, 0.8, "#2fa86a"]] }, k).set(0.55); gauge(1400, 270, 42, { min: 0, max: 1, label: "OIL P", bands: [[0.35, 0.75, "#2fa86a"]] }, k).set(0.6); });
    hot("egt", svg, (k) => gauge(1280, 400, 42, { min: 0, max: 1, label: "EGT" }, k).set(0.5));
    hot("elt_remote", svg, (k) => key(1450, 380, 70, 34, "ELT", k, { size: 10 }));
  }
  function lower() {
    const L = svg;
    hot("master_switch", L, (k) => { rocker(70, 600, 34, 60, "ALT", k, { red: true }); rocker(108, 600, 34, 60, "BAT", k, { red: true }); });
    if (panel === "nxi") { hot("stby_batt_switch", L, (k) => { rocker(170, 600, 34, 60, "STBY BATT", k); el("circle", { cx: 187, cy: 588, r: 6, fill: "#2a5e3a", class: "lamp" }, k); });
      hot("avionics_switch", L, (k) => { rocker(230, 600, 30, 60, "BUS1", k); rocker(264, 600, 30, 60, "BUS2", k); });
      hot("electrical_switches", L, (k) => ["BCN", "LAND", "TAXI", "NAV", "STRB", "PITOT"].forEach((t, i) => rocker(330 + i * 40, 600, 32, 60, t, k)));
      hot("dimming_panel", L, (k) => [0, 1, 2, 3].forEach((i) => knob(620 + i * 38, 625, 13, k)));
      hot("hour_meter", L, (k) => key(220, 700, 60, 26, "00000", k, { size: 10 }));
      hot("power_outlet_12v_10a", L, (k) => el("circle", { cx: 330, cy: 712, r: 14, fill: "#111", stroke: "#888" }, k));
      hot("aux_audio_jack", L, (k) => el("circle", { cx: 380, cy: 712, r: 9, fill: "#111", stroke: "#888" }, k));
      hot("chart_light_dimmer", L, (k) => knob(430, 712, 13, k));
      hot("alt_static_valve", L, (k) => key(470, 700, 50, 24, "ALT STAT", k, { size: 8 }));
      hot("cabin_heat", L, (k) => key(560, 700, 50, 24, "HEAT", k, { fill: "#6b1d18", size: 9 })); hot("cabin_air", L, (k) => key(620, 700, 50, 24, "AIR", k, { fill: "#1d3f6b", size: 9 }));
      hot("elt_remote", L, (k) => key(690, 700, 50, 24, "ELT", k, { size: 9 }));
      hot("cb_ess_bus", L, (k) => cbRow(70, 800, 4, "ESS", k)); hot("cb_avn_bus1", L, (k) => cbRow(190, 800, 4, "AVN1", k)); hot("cb_avn_bus2", L, (k) => cbRow(310, 800, 4, "AVN2", k));
      hot("cb_bus1", L, (k) => cbRow(430, 800, 5, "BUS1", k)); hot("cb_bus2", L, (k) => cbRow(570, 800, 5, "BUS2", k)); hot("cb_xfeed", L, (k) => cbRow(710, 800, 2, "XFEED", k));
      hot("ga_button", L, (k) => key(745, 610, 30, 20, "GA", k, { size: 9 }));
      hot("ap_trim_disconnect", L, (k) => key(1210, 850, 40, 20, "AP/TRIM", k, { fill: "#8a1f1a", size: 7 })); hot("mic_switch", L, (k) => key(1260, 850, 30, 20, "PTT", k, { size: 8 }));
      hot("hand_mic", L, (k) => el("rect", { x: 1500, y: 640, width: 40, height: 70, rx: 12, fill: "#151619", stroke: "#666" }, k));
    } else {
      hot("light_switches_breakers", L, (k) => { ["BCN", "LAND", "TAXI", "NAV", "STRB"].forEach((t, i) => rocker(170 + i * 40, 600, 32, 60, t, k)); cbRow(70, 800, 10, "BREAKERS", k); });
      hot("pitot_heat", L, (k) => rocker(380, 600, 32, 60, "PITOT", k));
      hot("dimmers", L, (k) => [0, 1, 2, 3].forEach((i) => knob(470 + i * 36, 625, 12, k)));
      hot("alt_static", L, (k) => key(760, 720, 50, 22, "ALT STAT", k, { size: 7 }));
      hot("cabin_heat_air", L, (k) => { key(560, 700, 50, 24, "HEAT", k, { fill: "#6b1d18", size: 9 }); key(620, 700, 50, 24, "AIR", k, { fill: "#1d3f6b", size: 9 }); });
    }
    hot("ignition_switch", L, (k) => { knob(110, 715, 26, k, { color: "#1a1c20" }); text("OFF R L BOTH START", 110, 752, { "font-size": 7, fill: "#ccc" }, k); });
    hot("throttle", L, (k) => { el("rect", { x: 795, y: 620, width: 14, height: 70, fill: "#888" }, k); el("circle", { cx: 802, cy: 615, r: 20, fill: "#111", stroke: "#555", "stroke-width": 2 }, k); });
    hot("mixture", L, (k) => { el("rect", { x: 863, y: 620, width: 12, height: 70, fill: "#888" }, k); el("circle", { cx: 869, cy: 615, r: 17, fill: "#b8322c", stroke: "#701", "stroke-width": 2 }, k); });
    hot("flap_lever_indicator", L, (k) => { el("rect", { x: 940, y: 600, width: 40, height: 100, rx: 6, fill: "#1a1c20" }, k); ["0", "10", "20", "FULL"].forEach((t, i) => text(t, 1000, 612 + i * 26, { "font-size": 9 }, k)); inst.flap = el("rect", { x: 946, y: 606, width: 28, height: 14, rx: 3, fill: "#ddd", class: "mv" }, k); });
    hot("parking_brake", L, (k) => key(700, 760, 60, 24, "PARK BRK", k, { size: 8 }));
    hot("fuel_shutoff_valve", L, (k) => { el("rect", { x: 820, y: 770, width: 30, height: 40, rx: 4, fill: "#b8322c" }, k); text("FUEL", 835, 790, { "font-size": 7 }, k); });
    hot("trim_wheel_indicator", L, (k) => { el("rect", { x: 900, y: 740, width: 26, height: 110, rx: 10, fill: "#1a1c20" }, k); for (let i = 0; i < 9; i++) el("line", { x1: 902, y1: 748 + i * 12, x2: 924, y2: 748 + i * 12, stroke: "#555" }, k); });
    hot("fuel_selector", L, (k) => { el("circle", { cx: 835, cy: 862, r: 30, fill: "#2b2e33", stroke: "#666", "stroke-width": 2 }, k); text("BOTH", 835, 835, { "font-size": 8 }, k); text("L", 800, 865, { "font-size": 9 }, k); text("R", 870, 865, { "font-size": 9 }, k); inst.sel = el("rect", { x: 830, y: 838, width: 10, height: 30, fill: "#ddd", class: "mv" }, k); });
    hot("control_wheel", L, (k) => { for (const cx of [340, 1260]) el("path", { d: `M${cx - 120} 900 q0 -70 50 -78 h140 q50 8 50 78`, stroke: "#151619", "stroke-width": 22, fill: "none", "stroke-linecap": "round" }, k); });
  }
  const cbRow = (x, y, n, label, k) => { for (let i = 0; i < n; i++) { el("circle", { cx: x + 12 + i * 26, cy: y, r: 9, fill: "#111", stroke: "#888" }, k); } text(label, x + (n * 26) / 2, y + 22, { "font-size": 8, fill: "#ccc" }, k); };
  function tape(x, y, w, h, parent, { ppu, step = 10, label = 20, arcs = false, top: topV }) {
    const k = g({}, parent), id = "tc" + Math.random().toString(36).slice(2, 7), cp = el("clipPath", { id }, el("defs", {}, k)); el("rect", { x, y, width: w, height: h }, cp);
    el("rect", { x, y, width: w, height: h, fill: "rgba(0,0,0,.55)" }, k); const inner = g({ "clip-path": `url(#${id})` }, k), mv = g({ class: "mv" }, inner), mid = y + h / 2;
    if (arcs) for (const [[a, b], c] of [[ARCS.white, "#fff"], [ARCS.green, "#2fa86a"], [ARCS.yellow, "#e6b33a"]]) if (!isNaN(a)) el("rect", { x: x + w - 6, y: mid - b * ppu, width: 5, height: (b - a) * ppu, fill: c }, mv);
    const top = topV || (arcs ? 220 : 20000); for (let v = 0; v <= top; v += step) { const yy = mid - v * ppu; el("line", { x1: x + w - 16, y1: yy, x2: x + w - 6, y2: yy, stroke: "#fff" }, mv); if (v % label === 0) text(String(v), x + w / 2 - 6, yy, { "font-size": 13 }, mv); }
    el("rect", { x: x - 2, y: mid - 15, width: w + 4, height: 30, fill: "#000", stroke: "#fff" }, k); const read = text("0", x + w / 2, mid, { "font-size": 16 }, k);
    return { set: (v) => { mv.setAttribute("transform", `translate(0 ${v * ppu})`); read.textContent = String(Math.round(v)); } };
  }
  function eis(x, y, k) { el("rect", { x, y, width: 110, height: 356, fill: "#111" }, k); const rpm = gauge(x + 55, y + 55, 42, { min: 0, max: 3000, marks: rpmMarks }, k);
    const rt = text("0", x + 55, y + 112, { "font-size": 15 }, k); text("RPM", x + 55, y + 128, { "font-size": 9, fill: "#aaa" }, k);
    ["FFLOW GPH", "OIL PSI", "OIL °F", "FUEL QTY GAL", "EGT / CHT", "BUS VOLTS M/E", "BATT AMPS M/S"].forEach((t, i) => { text(t, x + 55, y + 150 + i * 29, { "font-size": 8, fill: "#aaa" }, k); el("rect", { x: x + 12, y: y + 158 + i * 29, width: 86, height: 5, fill: "#2fa86a", opacity: 0.8 }, k); });
    return { set: (v) => { rpm.set(v); rt.textContent = String(Math.round(v / 10) * 10); } }; }

  // ---- cards, list, highlight
  // a tap answers the quiz only while one runs (QZ, paid); under the locked quiz it opens the card, as in explore
  function tap(id) { if (modeName === "quiz" && PAID && QZ) return quizAnswer(id); showCard(id); }
  let cardId = null;   // the hotspot whose card is open (getState)
  function showCard(id) { const h = HS[id]; if (!h) return; Object.values(spots).forEach((s) => s.classList.remove("sel")); spots[id]?.classList.add("sel");
    cardBox.hidden = false; cardId = id;
    // English: the English name, description and checklist steps (an Arabic one marked; the English steps are whole sentences, so they
    // follow one another as sentences, never joined by commas: «…press ENT., Set the fuel…»); the reviewers' claims (needs_review, never
    // translated) as how many points are checked
    if (EN) { const [d, da, dA] = ptx(h, "desc_ar"), [cs, cA] = pick(h, "checklist_steps"), n = h.needs_review?.length || 0;
      cardBox.innerHTML = `<h3 style="margin-top:0">${esc(h.name_en)}</h3><p${da}>${d}</p>
    ${cs?.length ? `<p class="muted">In the checklist: ${cA ? `<span${AR}>${cs.map(esc).join("، ")}</span>` : cs.map((x) => esc(/[.!?]$/.test(String(x).trim()) ? String(x).trim() : String(x).trim() + ".")).join(" ")}</p>` : ""}${n ? `<p class="chip draft">Being checked: ${n === 1 ? "one point of this card" : n + " points of this card"} against published sources</p>` : ""}`;
      arSet("card", dA || (cs?.length && cA)); return; }
    cardBox.innerHTML = `<h3 style="margin-top:0">${esc(h.name_ar)}</h3><p class="muted" dir="ltr" style="text-align:end">${esc(h.name_en)}</p><p>${factTxt(h.desc_ar)}</p>
    ${h.checklist_steps?.length ? `<p class="muted">في قائمة الفحص: ${h.checklist_steps.map(esc).join("، ")}</p>` : ""}${h.needs_review?.length ? `<p class="chip draft">قيد التحقق: ${h.needs_review.map((n) => esc(n.claim_ar)).join(" · ")}</p>` : ""}`; }
  function list() { const ul = root.querySelector("#ckList"); ul.innerHTML = Object.keys(spots).filter((id) => HS[id]).map((id) => EN ? `<li><a href="#" data-id="${id}"><span class="t">${esc(HS[id].name_en)}</span></a></li>` : `<li><a href="#" data-id="${id}"><span class="t">${esc(HS[id].name_ar)}</span><small class="muted" dir="ltr">${esc(HS[id].name_en)}</small></a></li>`).join("");
    ul.onclick = (e) => { const a = e.target.closest("[data-id]"); if (!a) return; e.preventDefault(); tap(a.dataset.id); spots[a.dataset.id]?.focus(); }; }
  function highlight(ids) { Object.values(spots).forEach((s) => s.classList.remove("hl")); ids.forEach((i) => spots[i]?.classList.add("hl")); if (ids[0]) { centre(ids[0]); showCard(ids[0]); } }
  // a zoomed-in panel (the phone's start) pans to put this hotspot in its middle, kept inside the panel: a lesson link, a deep link or a
  // checklist step never lights a device out of sight
  function centre(id) { if (!svg || !spots[id] || vb[2] >= 1600) return; let b = BOX[id]; if (!b) { try { const r = spots[id].getBBox(); b = [r.x, r.y, r.x + r.width, r.y + r.height]; } catch { return; } }
    vb[0] = Math.min(1600 - vb[2], Math.max(0, (b[0] + b[2] - vb[2]) / 2)); vb[1] = Math.min(900 - vb[3], Math.max(0, (b[1] + b[3] - vb[3]) / 2)); svg.setAttribute("viewBox", vb.map((v) => v.toFixed(1)).join(" ")); }
  // the page scrolls the first lit hotspot (else the cockpit) to the middle of the window, once the layout is in place
  function reveal() { const id = HL.find((x) => spots[x]); requestAnimationFrame(() => setTimeout(() => { if (dead || !root.isConnected) return; try { (spots[id] || root).scrollIntoView({ block: "center", inline: "nearest" }); } catch {} }, 60)); }

  // ---- zoom and pan (pinch on phones, wheel/drag on desktop)
  function zoomInit() { const ptrs = new Map(); let last = null;
    const apply = () => svg.setAttribute("viewBox", vb.map((v) => v.toFixed(1)).join(" "));
    const zoom = (f, cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2) => { const w = Math.min(1600, Math.max(300, vb[2] * f)), h = (w * 900) / 1600; vb = [cx - ((cx - vb[0]) * w) / vb[2], cy - ((cy - vb[1]) * h) / vb[3], w, h]; clamp(); apply(); };
    const clamp = () => { vb[0] = Math.min(1600 - vb[2], Math.max(0, vb[0])); vb[1] = Math.min(900 - vb[3], Math.max(0, vb[1])); };
    const toSvg = (e) => { const r = svg.getBoundingClientRect(); return [vb[0] + ((e.clientX - r.left) / r.width) * vb[2], vb[1] + ((e.clientY - r.top) / r.height) * vb[3]]; };
    svg.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey && vb[2] === 1600) return; e.preventDefault(); const [x, y] = toSvg(e); zoom(e.deltaY > 0 ? 1.15 : 0.87, x, y); }, { passive: false });
    svg.addEventListener("pointerdown", (e) => { ptrs.set(e.pointerId, e); last = null; });
    svg.addEventListener("pointermove", (e) => { if (!ptrs.has(e.pointerId)) return; const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, e);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (last) zoom(last / d, ...toSvg({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 })); last = d; }
      else if (ptrs.size === 1 && vb[2] < 1600) { const r = svg.getBoundingClientRect(); vb[0] -= ((e.clientX - prev.clientX) / r.width) * vb[2]; vb[1] -= ((e.clientY - prev.clientY) / r.height) * vb[3]; clamp(); apply(); } });
    const up = (e) => { ptrs.delete(e.pointerId); last = null; }; svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
    root.querySelector(".ck-zoom").onclick = (e) => { const z = e.target.closest("button")?.dataset.z; if (z === "in") zoom(0.75); else if (z === "out") zoom(1.33); else if (z === "0") { vb = [0, 0, 1600, 900]; apply(); } }; }

  // ---- simulation state (no physics: the sliders set what the instruments show)
  const S = { ias: 90, alt: 3000, pitch: 2, roll: 0, hdg: 90, vs: 0, rpm: 2300, vsShown: 0, hiDrift: 0, alt_static: false, vac: false, backup: false, t: 0, pulse: 0 };
  // DISPLAY BACKUP pressed: the MFD goes dark (drawn again by build(): a panel change, a restored state)
  function failLook() { if (S.backup) { inst.mfdScr?.setAttribute("fill", "#000"); inst.mfdMap?.setAttribute("visibility", "hidden"); } }
  // the loop: `want` = a moving mode is open; a frame is drawn only while the root is in the document and the page is visible
  let raf = 0, lastT = 0, want = false;
  function step(t) { const dt = Math.min(0.1, (t - (lastT || t)) / 1000); lastT = t; S.t += dt;
    const tau = 2.5; S.vsShown += (S.vs + S.pulse - S.vsShown) * (1 - Math.exp(-dt / tau)); S.pulse *= Math.exp(-dt / 1.2);   // VSI lag: steady reading after a few seconds
    const v = Math.max(30, S.ias) * 0.5144, rate = ((9.81 * Math.tan((S.roll * Math.PI) / 180)) / v) * (180 / Math.PI);   // turn rate from bank and speed
    S.hdg = (S.hdg + rate * dt + 360) % 360; S.alt = Math.max(0, S.alt + (S.vs / 60) * dt); S.hiDrift += dt * (RM ? 0.02 : 0.08) * (S.vac ? 6 : 1);   // drift exaggerated for the demonstration
    const altErr = S.alt_static ? 40 : 0, iasErr = S.alt_static ? 4 : 0, vacT = S.vac ? Math.min(1, S.t % 1000 / 20) : 0;
    const ias = S.ias + iasErr, alt = S.alt + altErr, aiRoll = S.vac ? S.roll * (1 - vacT) + 25 * vacT : S.roll, aiPitch = S.vac ? S.pitch * (1 - vacT) - 6 * vacT : S.pitch;
    inst.asi?.set(ias); inst.sbAsi?.set(ias); inst.tapeIas?.set(ias); inst.alt?.set(alt); inst.sbAlt?.set(alt); inst.tapeAlt?.set(alt);
    inst.ai?.set(aiPitch, aiRoll); inst.pfdAtt?.set(S.pitch, S.roll); inst.sbAi?.set(S.pitch, S.roll);
    inst.tc?.set(turnOf(rate), 1); inst.hi?.set(S.hdg + S.hiDrift); inst.pfdHsi?.set(S.hdg); inst.vsi?.set(S.vsShown); inst.vsPtr?.setAttribute("y", 268 - Math.max(-110, Math.min(110, S.vsShown / 2000 * 110)));
    inst.pfdTurn?.setAttribute("d", `M335 330 h${Math.max(-90, Math.min(90, turnOf(rate) * 40))}`); inst.tach?.set(S.rpm); inst.eis?.set(S.rpm); inst.vac?.set(S.vac ? Math.max(0, VAC_MID - S.t % 1000 / 3) : VAC_MID);
    if (inst.ann) for (const t of ["L VAC", "VAC R"]) inst.ann[t].setAttribute("fill", S.vac ? "#e6b33a" : "#333");
    const out = root.querySelector("#simOut"); if (out) out.innerHTML = EN ? `Turn rate ${rate.toFixed(1)}°/s ${STD && Math.abs(Math.abs(rate) - STD) < 0.3 ? '<span class="chip ok">Standard-rate turn</span>' : ""} · VSI shows ${Math.round(S.vsShown)} ft/min (actual ${S.vs} ft/min; it lags a little) · heading indicator drift ${S.hiDrift.toFixed(1)}°`
      : `معدل الانعطاف <bdi>${rate.toFixed(1)}°/s</bdi> ${STD && Math.abs(Math.abs(rate) - STD) < 0.3 ? '<span class="chip ok">انعطاف بالمعدل القياسي</span>' : ""} · <bdi>VSI</bdi> يُظهر <bdi>${Math.round(S.vsShown)}</bdi> من <bdi>${S.vs}</bdi> <bdi>ft/min</bdi> (يتأخر قليلاً) · انحراف مؤشر الاتجاه <bdi>${S.hiDrift.toFixed(1)}°</bdi>`; }
  function frame(t) { raf = 0;
    if (dead || !want) return;
    if (!root.isConnected) { want = false; lastT = 0; detach(); return; }   // the cockpit left the page without unmount(): stop for good
    if (document.hidden) { lastT = 0; return; }   // a hidden page draws nothing; onVisible starts the loop again
    step(t); raf = requestAnimationFrame(frame); }
  const stopLoop = () => { want = false; if (raf) cancelAnimationFrame(raf); raf = 0; lastT = 0; };
  const runLoop = () => { want = true; if (!raf && !dead) raf = requestAnimationFrame(frame); };
  const onVisible = () => { if (dead) return; if (!root.isConnected) return detach(); if (!document.hidden && want && !raf) raf = requestAnimationFrame(frame); };
  const detach = () => document.removeEventListener("visibilitychange", onVisible);
  document.addEventListener("visibilitychange", onVisible);

  // ---- modes
  // stepNext / quizNext: a restored checklist step or quiz (setState), taken by the next checkStart / quizStart (vbNext: the restored
  // zoom, put back after that step is shown, which pans to its device); chkAt: the step on screen
  let stepNext = 0, quizNext = null, vbNext = null, chkAt = -1;
  const setVb = (v) => { vb = [Math.min(1600 - v[2], Math.max(0, v[0])), Math.min(900 - v[3], Math.max(0, v[1])), v[2], v[3]]; svg.setAttribute("viewBox", vb.map((x) => x.toFixed(1)).join(" ")); };
  function setMode(m) { if (dead) return; modeName = m; root.querySelectorAll("[data-m]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.m === m))); stopLoop(); Object.values(spots).forEach((s) => s.classList.remove("ok", "no", "step"));
    arSet("eff", false); arSet("mode", false); chkAt = -1; if (m !== "check") { stepNext = 0; vbNext = null; } if (m !== "quiz") quizNext = null;
    if (m !== "explore" && !PAID) { modeBox.innerHTML = lockHTML(m); return; }
    if (m === "explore") { modeBox.innerHTML = `<p class="muted">${t("اضغط أي جهاز أو مفتاح لتعرف ما هو وماذا يفعل الطيار به. كبّر باصبعين على الهاتف.", "Tap any instrument or switch to learn what it is and what the pilot does with it. Pinch with two fingers to zoom on a phone.")}</p>`; runLoop(); }
    if (m === "quiz") quizStart();
    if (m === "check") checkStart();
    if (m === "sim" || m === "fail") simUI(m); }
  // «أين الجهاز؟»
  let QZ = null;
  function quizStart() { if (quizNext) { QZ = quizNext; quizNext = null; return quizAsk(); }
    const ids = Object.keys(spots).filter((i) => HS[i]).sort(() => Math.random() - 0.5).slice(0, 10); QZ = { ids, i: 0, score: 0 }; quizAsk(); }
  function quizAsk() { if (dead || modeName !== "quiz") return;
    if (QZ.i >= QZ.ids.length) { modeBox.innerHTML = EN ? `<h3>Score: ${QZ.score} of ${QZ.ids.length}</h3><button class="btn" id="qzAgain">Again</button>` : `<h3>النتيجة: <bdi>${QZ.score}</bdi> من <bdi>${QZ.ids.length}</bdi></h3><button class="btn" id="qzAgain">مرة ثانية</button>`; root.querySelector("#qzAgain").onclick = quizStart;
      if (QZ.score >= 9) try { const p = JSON.parse(store.get("birjis-v2-progress") || "null") || { lessons: {}, parts: [], badges: [], days: [] }; if (!p.badges.includes("cockpit_master")) { p.badges.push("cockpit_master"); store.set("birjis-v2-progress", JSON.stringify(p)); } } catch {}
      return; }
    const id = QZ.ids[QZ.i]; modeBox.innerHTML = EN ? `<p class="muted">Question ${QZ.i + 1} of ${QZ.ids.length} · points ${QZ.score}</p><h3>Where is the ${esc(HS[id].name_en)}?</h3><p id="qzFb" aria-live="assertive"></p>` : `<p class="muted">السؤال <bdi>${QZ.i + 1}</bdi> من <bdi>${QZ.ids.length}</bdi> · النقاط <bdi>${QZ.score}</bdi></p><h3>أين: ${esc(HS[id].name_ar)}؟</h3><p class="muted" dir="ltr" style="text-align:end">${esc(HS[id].name_en)}</p><p id="qzFb" aria-live="assertive"></p>`; }
  function quizAnswer(id) { const need = QZ.ids[QZ.i], ok = id === need || !!(FRAMES[need] && FRAMES[need].has(id)), fb = root.querySelector("#qzFb"); if (!fb || !spots[need]) return; spots[need].classList.add("ok"); if (!ok) spots[id]?.classList.add("no");
    if (ok) QZ.score++; fb.textContent = ok ? t("صحيح!", "Correct!") : EN ? `Not this one. The one asked for is lit in green: ${HS[need].name_en}` : `ليس هذا. المطلوب مضاء بالأخضر: ${HS[need].name_ar}`; QZ.i++; setTimeout(() => { if (dead) return; Object.values(spots).forEach((s) => s.classList.remove("ok", "no")); quizAsk(); }, ok ? 700 : 1800); }
  // the paid texts of check, sim and fail (content/c172/cockpit-modes.json, GET /api/cockpit/1): the mode code stays here, the words do not.
  // MODES: undefined = not asked yet · "loading" · null = not available here · the object once it arrived (opts.loadModes or setModesData)
  const texts = () => { if (MODES && typeof MODES === "object") return MODES; if (MODES === undefined && PAID && typeof opts.loadModes === "function") loadModes(); return null; };
  const waitBox = (m) => (MODES === "loading" ? `<p class="muted" id="ckWait">${t("جارٍ تحميل نصوص هذا الوضع…", "Loading this mode's texts…")}</p>` : noTexts(m));
  function checkStart() { const T = texts(); if (!T) { modeBox.innerHTML = waitBox("check"); return; }
    const STEPS = T.checklist.filter((s) => (s.panels || []).includes(panel)).map((s) => [(s.hotspots || {})[panel] || "", ...(EN ? [pick(s, "phase_ar"), ptx(s, "step_ar")] : [s.phase_ar, s.step_ar])]); if (!STEPS.length) { modeBox.innerHTML = noTexts("check"); return; }
    let i = Math.min(STEPS.length - 1, stepNext); stepNext = 0;
    const show = () => { chkAt = i; Object.values(spots).forEach((s) => s.classList.remove("step")); const [id, phase, t] = STEPS[i]; if (id && spots[id]) { spots[id].classList.add("step"); centre(id); if (id === "flap_lever_indicator") inst.flap?.setAttribute("y", 606); spots[id].querySelectorAll(".sw").forEach((s) => s.classList.add("on")); }
      if (EN) { const [[ph, phA], [st, sa, sA]] = [phase, t]; arSet("mode", phA || sA);
        modeBox.innerHTML = `<p class="callout warn" style="margin-top:0"><strong class="ct">For learning only</strong>Always use your aircraft's actual POH checklist. These steps are in our own words, to understand the logic.</p><p class="muted">${phA ? `<span${AR}>${esc(ph)}</span>` : esc(ph)} · step ${i + 1} of ${STEPS.length}</p><p style="font-size:18px"${sa}>${st}</p><div class="toolbar"><button class="btn ghost" id="ckPrev" ${i ? "" : "disabled"}>Previous</button><button class="btn" id="ckNext">${i < STEPS.length - 1 ? "Next" : "From the start"}</button></div>`; }
      else modeBox.innerHTML = `<p class="callout warn" style="margin-top:0"><strong class="ct">للتعليم فقط</strong>استخدم دائماً قائمة POH الفعلية لطائرتك. هذه الخطوات بكلماتنا لفهم المنطق.</p><p class="muted">${esc(phase)} · الخطوة <bdi>${i + 1}</bdi> من <bdi>${STEPS.length}</bdi></p><p style="font-size:18px">${factTxt(t)}</p><div class="toolbar"><button class="btn ghost" id="ckPrev" ${i ? "" : "disabled"}>السابق</button><button class="btn" id="ckNext">${i < STEPS.length - 1 ? "التالي" : "من البداية"}</button></div>`;
      root.querySelector("#ckPrev").onclick = () => { i = Math.max(0, i - 1); show(); }; root.querySelector("#ckNext").onclick = () => { i = (i + 1) % STEPS.length; show(); }; }; show();
    if (vbNext) { setVb(vbNext); vbNext = null; } }
  // sim and fail: the sliders and failure buttons work without the texts; the explanations come with them
  const effect = (f) => { const T = texts(), x = T && T.failures ? T.failures[f] : null; if (!x) return ""; if (!EN) return factTxt(x.effect_ar);
    const [h, a, A] = ptx(x, "effect_ar"); arSet("eff", A); return A ? `<span${a}>${h}</span>` : h; };
  function simUI(m) { runLoop(); const T = texts();
    // English: the intro and the realign line from their *_en (an Arabic one marked), the sliders and buttons in English
    const it = (k) => { if (!EN) return [factTxt(T[k]), ""]; const [h, a, A] = ptx(T, k); if (A) arSet("mode", true); return [h, a]; };
    const sl = (k, label, min, max, step = 1) => `<label class="field">${label} <output id="o_${k}">${S[k]}</output><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${S[k]}"></label>`;
    const ip = (k) => { const [h, a] = it(k); return `<p class="muted"${a}>${h}</p>`; }, ism = (k) => { const [h, a] = it(k); return ` <small class="muted"${a}>${h}</small>`; };
    modeBox.innerHTML = m === "sim" ? `${T ? ip("sim_intro_ar") : waitBox(m)}
      <div class="sims">${sl("ias", t("السرعة IAS (kt)", "Airspeed IAS (kt)"), 0, 170)}${sl("alt", t("الارتفاع (ft)", "Altitude (ft)"), 0, 12000, 50)}${sl("pitch", t("الميل الطولي °", "Pitch °"), -20, 20)}${sl("roll", t("الميلان °", "Bank °"), -45, 45)}${sl("vs", t("معدل الصعود (ft/min)", "Vertical speed (ft/min)"), -1500, 1500, 50)}${sl("rpm", "RPM", 0, 2800, 10)}</div>
      <p id="simOut" class="muted"></p>${panel === "classic" ? `<button class="btn ghost" id="realign">${t("اضبط مؤشر الاتجاه على البوصلة", "Set the heading indicator to the compass")}</button>${T ? ism("sim_realign_ar") : ""}` : ""}`
      : `${T ? ip("fail_intro_ar") : waitBox(m)}<div class="toolbar"><button class="btn ghost" data-f="alt_static" aria-pressed="${S.alt_static}">${t("مصدر الضغط الساكن البديل", "Alternate static source")}</button>${panel === "classic" ? `<button class="btn ghost" data-f="vac" aria-pressed="${S.vac}">${t("فشل الفاكيوم", "Vacuum failure")}</button>` : `<button class="btn ghost" data-f="backup" aria-pressed="${S.backup}">${t("زر DISPLAY BACKUP", "DISPLAY BACKUP button")}</button>`}</div><p id="failOut"></p><p id="simOut" class="muted"></p>`;
    modeBox.querySelectorAll("input[type=range]").forEach((r) => r.addEventListener("input", () => { S[r.dataset.k] = Number(r.value); modeBox.querySelector("#o_" + r.dataset.k).textContent = r.value; }));
    modeBox.querySelector("#realign")?.addEventListener("click", () => (S.hiDrift = 0));
    modeBox.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => { const f = b.dataset.f; S[f] = !S[f]; b.setAttribute("aria-pressed", String(S[f])); const o = modeBox.querySelector("#failOut");
      if (f === "alt_static") { if (S[f]) S.pulse = 500; }
      if (f === "vac") S.t = 0;
      if (f === "backup") { inst.mfdScr?.setAttribute("fill", S[f] ? "#000" : "#0b1626"); inst.mfdMap?.setAttribute("visibility", S[f] ? "hidden" : "visible"); }
      if (S[f]) failLast = f; o.innerHTML = S[f] ? effect(f) : ""; if (!S[f]) arSet("eff", false); }));
    // the failures box drawn again with a failure still on (a restored state, a panel change, the texts arriving): its explanation is back
    if (m === "fail") { const on = ["alt_static", panel === "classic" ? "vac" : "backup"].filter((f) => S[f]), f = on.includes(failLast) ? failLast : on[0], o = modeBox.querySelector("#failOut");
      if (f && o) o.innerHTML = effect(f); } }
  let failLast = "";   // the failure turned on last: its explanation is the one shown
  // the texts arrive (or turn out to be unavailable): an open check, sim or fail mode is drawn again with them
  function loadModes() { MODES = "loading"; Promise.resolve().then(() => opts.loadModes()).then((d) => d, () => null).then((d) => { if (!dead && MODES === "loading") setModesData(d); }); }
  function setModesData(d) { if (dead) return; MODES = d && typeof d === "object" && Array.isArray(d.checklist) ? d : null; if (["check", "sim", "fail"].includes(modeName)) setMode(modeName); }
  modeBox.addEventListener("click", (e) => { if (e.target.closest("[data-ckretry]")) { if (MODES === null) MODES = undefined; setMode(modeName); } });

  root.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => { panel = b.dataset.p; root.querySelectorAll("[data-p]").forEach((x) => x.setAttribute("aria-selected", String(x === b))); root.querySelector(".ck-var").hidden = panel !== "nxi"; build(); setMode(modeName); }));
  root.querySelector("#ckVar").addEventListener("change", (e) => { variant = e.target.value; store.set("birjis-ck-var", variant); build(); setMode(modeName); });
  // a mode tab the user clicks: its box (the lock, the question, the steps) sits under the panel, below the fold on a desktop screen where
  // the panel fills the first screen, so it is scrolled into view, only as far as needed (block "nearest"); setMode() from code does not scroll
  root.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { setMode(b.dataset.m);
    requestAnimationFrame(() => { if (dead || !root.isConnected) return; try { modeBox.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch {} }); }));
  root.querySelector(`[data-p="${panel}"]`).setAttribute("aria-selected", "true"); root.querySelector(`[data-p="${panel === "nxi" ? "classic" : "nxi"}"]`).setAttribute("aria-selected", "false"); root.querySelector(".ck-var").hidden = panel !== "nxi";
  build(); setMode("explore"); if (PAID && typeof opts.loadModes === "function") loadModes();
  if (HL.some((x) => spots[x])) reveal();   // opened with hotspots lit (a lesson link, the app's deep link): they are in view

  return {
    spots: () => Object.keys(spots), S, setMode, setTheme,
    get paid() { return PAID; }, get mode() { return modeName; }, get panel() { return panel; }, get arabic() { return !!arWas; },
    // a sign-in or a payment after the mount: the open mode is drawn again (lock box or the mode itself)
    setPaid(p) { if (dead) return; const was = PAID; PAID = !!p; if (PAID && !was && MODES === null) MODES = undefined;   // a new subscriber asks again
      if (PAID && MODES === undefined && typeof opts.loadModes === "function") loadModes(); if (was !== PAID) setMode(modeName); },
    highlight(h) { if (dead) return; HL = ids(h); highlight(HL.filter((x) => spots[x])); },
    setModesData,
    // what is on screen, for a host that mounts the cockpit again (186k's language switch): pass panel and variant to the new mount's opts,
    // the rest to its setState
    getState() { return { panel, variant, mode: modeName, step: chkAt >= 0 ? chkAt : stepNext, quiz: modeName === "quiz" && QZ ? { ids: QZ.ids.slice(), i: QZ.i, score: QZ.score } : null,
      card: cardBox.hidden ? null : cardId, hl: HL.slice(), sim: { ...S }, fail: failLast, vb: vb.slice() }; },
    // puts back a getState() of another mount: the sliders and failures, the lit hotspots, the mode with its checklist step or quiz, the
    // open card and the zoom. It does not scroll the page (a mount with opts.highlight does) and asks the server for nothing new.
    setState(st) { if (dead || !st || typeof st !== "object") return;
      if (st.sim && typeof st.sim === "object") for (const k of Object.keys(S)) if (typeof st.sim[k] === typeof S[k] && (typeof S[k] !== "number" || Number.isFinite(st.sim[k]))) S[k] = st.sim[k];
      failLook(); if (["alt_static", "vac", "backup"].includes(st.fail)) failLast = st.fail;
      if (Array.isArray(st.hl)) { HL = ids(st.hl); Object.values(spots).forEach((s) => s.classList.remove("hl")); HL.forEach((i) => spots[i]?.classList.add("hl")); }
      const m = ["explore", "quiz", "check", "sim", "fail"].includes(st.mode) ? st.mode : "explore", q = st.quiz, whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
      // (kept by setMode for their own mode, so a checklist whose texts are still on the way opens on that step when they arrive)
      stepNext = m === "check" && whole(st.step, 1e4) ? st.step : 0;
      quizNext = m === "quiz" && q && Array.isArray(q.ids) && q.ids.length && q.ids.every((x) => HS[x] && spots[x]) && whole(q.i, q.ids.length) && whole(q.score, q.i) ? { ids: q.ids.slice(), i: q.i, score: q.score } : null;
      setMode(m);
      if (st.card && HS[st.card] && spots[st.card]) showCard(st.card);
      if (svg && Array.isArray(st.vb) && st.vb.length === 4 && st.vb.every(Number.isFinite) && st.vb[2] >= 300 && st.vb[2] <= 1600 && st.vb[3] > 0) {
        setVb(st.vb); if (m === "check" && chkAt < 0) vbNext = st.vb.slice(); } },
    unmount() { if (dead) return; stopLoop(); dead = true; detach(); root.innerHTML = ""; root.removeAttribute("data-theme"); },
  };
}
