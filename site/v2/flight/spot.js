// A lesson's things lit in the cockpit (docs/cockpit-unify-contract.md §2: `hl`, `panel`). The camera goes to them, an amber outline
// goes round each and follows it, one line at the top names them and says what is different from the panel of the lesson, and the
// first one's card opens. More than one view can show (hotmap.js spotFrames): the line steps through them.
//
//   const spot = createSpot({ layout, rig, stage, ui, hits, displays })
//     layout  cockpit.layout; rig  createCameraRig; stage  the element over the canvas (position: relative); ui  createUI
//     hits, displays  taken and not used: the outline reads the camera itself
//     optional: hotspots (default content/c172/cockpit.json), onChange(on) (shown / gone). The line lies under the page's bar: rig.top,
//     which rig.setView(view, { top }) says
//   spot.show(ids, panel) → { ids, note_ar, note_en }   ids = hotspot ids or control ids, as in `hl`; the answer's ids are the controls
//                          (and the displays) that show them, none when nothing of it is in this cockpit: then nothing opens. The
//                          notes are already in the line: the page does not say them again
//   spot.clear()           the outlines and the line go, the camera and the card stay. Also done by a tap on the stage outside what is
//                          lit, by its close button, and when the camera goes to another view
//   spot.on, spot.at       is something lit; which view of how many: [0, 2]
//   spot.rect              { x, y, w, h } px of the stage the card keeps clear of (null: nothing is lit): what is lit, where the camera's
//                          move ends, the line, and the edges they keep to. Not the control the card names: a display is far bigger
//                          than its lit part, and the room beside it may be the wrong side's
//   spot.destroy()
//
// Every word here is a name of the page's own data or a note of hotmap.js. Colours are the page's; the outline is the dark theme's accent
// in both themes, since the cockpit is dark in both.

import { project } from "./flyframe.js";
import { resolveHot, spotItems, spotFrames, aimPoints } from "./hotmap.js";
import { bidi } from "./ui.js";
import CK from "../../../content/c172/cockpit.json";

const CARD_W = 356;      // px: the widest card beside the lit things, with its gaps
const WIDE = 1280;       // px: from here on the line in the middle and a card beside it do not meet
const PAD = 5;           // the outline's distance from a control
const TAP_PX = 10;       // a press that moves more turns the head and clears nothing (hits.js DRAG_PX)

const CSS = `:where(.fl-spot){position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden}
:where(.fl-spot[hidden]){display:none}
:where(.fl-spot svg.fl-spot-o){position:absolute;inset:0;inline-size:100%;block-size:100%;animation:flSpotIn .24s ease-out}
:where(.fl-spot-o path){fill:none;stroke-linejoin:round}
:where(.fl-spot-o .d){stroke:#09090B;stroke-width:7;stroke-opacity:.7}
:where(.fl-spot-o .a){stroke:#FFB23E;stroke-width:3}
:where(.fl-spot-line){position:absolute;right:8px;margin-inline:auto;inline-size:fit-content;max-inline-size:560px;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:8px;padding-block:6px;padding-inline:14px 6px;background:var(--panel);border:1px solid var(--line);border-radius:var(--r);color:var(--ink);font-size:14px;line-height:1.45;pointer-events:auto;letter-spacing:0;user-select:none;-webkit-user-select:none}
:where(.fl-spot-t){margin:0;font-weight:600;min-inline-size:0;overflow-wrap:anywhere}
:where(.fl-spot-n){margin:0;grid-column:1/-1;padding-inline-end:8px;padding-block-end:4px;font-size:13px;color:var(--muted)}
:where(.fl-spot-b){display:flex;align-items:center}
:where(.fl-spot-b bdi){font-size:13px;color:var(--muted);min-inline-size:32px;text-align:center}
:where(.fl-spot-b button){inline-size:44px;block-size:44px;display:grid;place-items:center;padding:0;border:0;border-radius:10px;background:transparent;color:inherit;cursor:pointer}
:where(.fl-spot-b button:active){background:var(--panel2)}
:where(.fl-spot-b button:focus-visible){outline:3px solid var(--accent);outline-offset:-3px}
:where(.fl-spot-b svg){inline-size:20px;block-size:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
@keyframes flSpotIn{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.fl-spot svg.fl-spot-o{animation:none}}`;
const AR = { prev: "السابق", next: "التالي", close: "أغلق", at: "الأماكن" };
const ico = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;

export function createSpot({ layout, rig, stage, ui, hotspots = CK, onChange } = {}) {
  if (!layout || !rig || !stage) throw new Error("spot: layout, rig and stage are required");
  if (!document.getElementById("fl-spot-css")) { const s = document.createElement("style"); s.id = "fl-spot-css"; s.textContent = CSS; document.head.append(s); }
  const names = new Map(((hotspots && hotspots.hotspots) || hotspots || []).map((x) => [x.id, x.name_ar]));
  const nameOf = (id) => names.get(id) || (layout.byId.get(id) || {}).name_ar || "";
  const el = document.createElement("div");
  el.className = "fl-spot"; el.hidden = true; el.dir = "ltr";
  // the arrows are those of an Arabic line: the previous on the right
  el.innerHTML = `<svg class="fl-spot-o" aria-hidden="true" focusable="false"></svg><div class="fl-spot-line" dir="rtl" lang="ar" role="group" aria-label="مكانه بالقمرة">
<p class="fl-spot-t" role="status" aria-live="polite"></p><div class="fl-spot-b"><span class="fl-spot-s" style="display:contents"><button type="button" data-spot="prev" aria-label="${AR.prev}">${ico("M9 5l7 7-7 7")}</button><bdi dir="ltr" aria-label="${AR.at}"></bdi><button type="button" data-spot="next" aria-label="${AR.next}">${ico("M15 5l-7 7 7 7")}</button></span><button type="button" data-spot="close" aria-label="${AR.close}">${ico("M6 6l12 12M18 6L6 18")}</button></div><p class="fl-spot-n"></p></div>`;
  stage.append(el);
  const q = (s) => el.querySelector(s), svg = q("svg"), line = q(".fl-spot-line"), steps = q(".fl-spot-s");
  let items = [], frames = [], k = 0, asked = [], mine = false, raf = 0, boxes = [], press = null;

  const size = () => ({ w: stage.clientWidth || 1, h: stage.clientHeight || 1 });
  // the part of the stage for the lit things: under the line (lineH px high), above or beside the card. On a stage lying down a card
  // beside them has the left (place.js: at most 340 px wide), so the line and the frame keep right; an upright one leaves its lower part
  const room = (lineH = 80) => {
    const { w, h } = size(), side = w > h && w < WIDE ? Math.min(CARD_W, 0.42 * w) : 0;
    return { w, h, side, x0: side || 0.125 * w, x1: 0.875 * w, y0: Math.min(rig.top + 8 + lineH + 12, 0.45 * h), y1: (h > w ? 0.62 : 0.875) * h };
  };
  const split = () => { const r = room(); return spotFrames(items, { w: r.x1 - r.x0, h: r.y1 - r.y0 }); };
  // ---- the outlines, where a camera shows their corners: [{ region, p (the corners, px), x, y, w, h }]
  function outlines(cam) {
    const { w, h } = size(), out = [];
    for (const o of (frames[k] && frames[k].outlines) || []) {
      const p = o.pts.map((v) => project(cam, w, h, v));
      if (p.some((v) => !v)) continue;
      if (o.region) { const cx = p.reduce((a, v) => a + v[0], 0) / p.length, cy = p.reduce((a, v) => a + v[1], 0) / p.length; for (const v of p) { v[0] += 3 * Math.sign(v[0] - cx); v[1] += 3 * Math.sign(v[1] - cy); } }
      const xs = p.map((v) => v[0]), ys = p.map((v) => v[1]), pad = o.region ? 0 : PAD;
      out.push({ region: o.region, p, x: Math.min(...xs) - pad, y: Math.min(...ys) - pad, w: Math.max(...xs) - Math.min(...xs) + 2 * pad, h: Math.max(...ys) - Math.min(...ys) + 2 * pad });
    }
    return out;
  }
  function draw() {
    boxes = outlines(rig.pose());
    let d = "";
    for (const b of boxes) {
      const r = Math.min(8, b.w / 2, b.h / 2), n = (v) => v.toFixed(1);
      // a part of a display follows the display's slant; a control gets a round box
      d += b.region ? `M${b.p.map((v) => v.map(n).join(" ")).join("L")}Z`
        : `M${n(b.x + r)} ${n(b.y)}h${n(b.w - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r)}v${n(b.h - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(r)}h${n(2 * r - b.w)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(-r)}v${n(2 * r - b.h)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(-r)}Z`;
    }
    svg.innerHTML = d ? `<path class="d" d="${d}"/><path class="a" d="${d}"/>` : "";
  }
  function follow() {   // while the camera moves
    cancelAnimationFrame(raf);
    const step = () => { if (el.hidden) return; draw(); if (rig.moving) raf = requestAnimationFrame(step); };
    step();
  }

  // ---- one view: the camera, the line, the first one's card
  function go(n, o = {}) {
    k = Math.max(0, Math.min(frames.length - 1, n));
    const f = frames[k];
    const said = [...new Set(f.hots.map((id) => resolveHot(id, { variant: layout.variant, controls: [...layout.byId.values()] }).note_ar).filter(Boolean))];
    q(".fl-spot-t").innerHTML = f.hots.map((id) => bidi(nameOf(id))).filter(Boolean).join("، ");
    q(".fl-spot-n").innerHTML = said.map(bidi).join("<br>"); q(".fl-spot-n").hidden = !said.length;
    steps.style.display = frames.length > 1 ? "contents" : "none";
    q(".fl-spot-b bdi").textContent = `${k + 1} / ${frames.length}`;
    q('[data-spot="prev"]').disabled = k === 0; q('[data-spot="next"]').disabled = k === frames.length - 1;
    line.style.top = `${rig.top + 8}px`; line.style.left = `${room().side || 8}px`;
    el.hidden = false;
    mine = true;
    try { rig.focus(f.ids, { points: aimPoints(f, room(line.offsetHeight), layout), open: true, instant: !!o.instant }); } finally { mine = false; }
    follow();
    if (ui && !o.quiet) try { ui.card(f.ids[0]); } catch { /* the outline and the line say enough */ }
  }
  function show(ids, panel) {
    asked = (Array.isArray(ids) ? ids : [ids]).filter((x) => typeof x === "string" && x);
    items = spotItems(asked, layout);
    if (!items.length) { clear(); return { ids: [], note_ar: "", note_en: "" }; }
    frames = split();
    go(0);
    if (onChange) onChange(true);
    const r = frames[0].hots.map((id) => resolveHot(id, { variant: layout.variant, controls: [...layout.byId.values()], panel })), one = (key) => [...new Set(r.map((x) => x[key]).filter(Boolean))].join(" ");
    return { ids: [...new Set(items.map((i) => i.card))], note_ar: one("note_ar"), note_en: one("note_en") };
  }
  function clear() {
    if (el.hidden) return;
    el.hidden = true; frames = []; items = []; boxes = []; svg.innerHTML = "";
    cancelAnimationFrame(raf);
    if (onChange) onChange(false);
  }

  // ---- what ends it
  const off = rig.onChange((ev) => {
    if (el.hidden) return;
    if (ev.phase === "start" && !mine) { clear(); return; }   // another view was chosen
    if (ev.phase === "resize") { const n = k; frames = split(); go(n, { instant: true, quiet: true }); return; }
    if (ev.phase !== "start") draw();
  });
  line.addEventListener("click", (e) => {
    const b = e.target.closest("[data-spot]"); if (!b) return;
    const what = b.dataset.spot;
    if (what === "close") clear(); else go(k + (what === "next" ? 1 : -1));
  });
  for (const t of ["pointerdown", "pointerup"]) line.addEventListener(t, (e) => e.stopPropagation());   // the line is not the stage: no head look from it
  const inside = (x, y) => boxes.some((b) => x >= b.x - 12 && x <= b.x + b.w + 12 && y >= b.y - 12 && y <= b.y + b.h + 12);
  const down = (e) => { press = line.contains(e.target) ? null : [e.clientX, e.clientY]; };
  const up = (e) => {
    const p = press; press = null;
    if (!p || el.hidden || Math.hypot(e.clientX - p[0], e.clientY - p[1]) > TAP_PX) return;
    const r = stage.getBoundingClientRect();
    if (!inside(e.clientX - r.left, e.clientY - r.top)) clear();
  };
  stage.addEventListener("pointerdown", down, true); stage.addEventListener("pointerup", up, true);

  return {
    show, clear, el,
    get on() { return !el.hidden; },
    get at() { return [k, frames.length]; },
    get boxes() { return boxes.map(({ x, y, w, h }) => ({ x, y, w, h })); },
    get rect() {
      const lit = el.hidden ? [] : outlines(rig.pose(true)); if (!lit.length) return null;
      const { w, h, side } = room(), b = [...lit, { x: line.offsetLeft, y: line.offsetTop, w: line.offsetWidth, h: line.offsetHeight }];
      if (side) b.push({ x: w, y: 0, w: 0, h }); else if (h > w) b.push({ x: 0, y: 0, w, h: 0 });   // the card is at the left; at the foot
      const x = Math.min(...b.map((r) => r.x)), y = Math.min(...b.map((r) => r.y));
      return { x, y, w: Math.max(...b.map((r) => r.x + r.w)) - x, h: Math.max(...b.map((r) => r.y + r.h)) - y };
    },
    destroy() { clear(); off(); stage.removeEventListener("pointerdown", down, true); stage.removeEventListener("pointerup", up, true); el.remove(); },
  };
}
