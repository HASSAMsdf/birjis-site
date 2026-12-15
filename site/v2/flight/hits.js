// Transparent HTML tap targets over the live 3D cockpit (docs/flight-contract.md, "Interaction").
//
// createHits(layer, { controls, onActivate(id, ev), onGroup(groupId, ids, ev), ... }) -> { layout(rects), destroy(), buttons() }
//   layer     an element laid exactly over the canvas. It gets pointer-events:none and dir="ltr" (the cockpit is never mirrored);
//             every target is a <button> inside it with pointer-events:auto.
//   controls  data/cockpit-controls.json (the whole object: its "groups" names label the group targets) or its controls array.
//   layout(rects) takes cockpit.screenRects(camera, cssW, cssH) = [{ id, x, y, w, h, visible }] in CSS px of the layer, and puts one
//             button per visible element (displays too, so explore and the quiz can tap an instrument). Call it only when the camera
//             or the viewport changes. Buttons are reused between layouts, so a focused button keeps its focus.
//   Optional extras (all may be left out): onDown(id, ev) / onUp(id, ev) on a pointer press of a one-element target (to hold PTT or
//   START from the scene); onHover(id | null, ev) when the mouse or the keyboard focus enters or leaves a one-element target (to light
//   its emissive: the contract lights the element itself, never an overlay); onDrag(id, { dx, dy, phase: "start"|"move"|"end" }, ev)
//   for a knob ("a vertical drag on a knob turns it"): with onDrag a press on a knob target does not bubble, so the head look does
//   not start from a knob. Without it every pointer event bubbles to the layer's ancestors (the camera rig can listen there).
//   A press that moves more than DRAG_PX before it is released is a drag, not a tap: it activates nothing.
//
// planTargets(rects, controls, min = 44, view) -> [{ kind: "one"|"group", ids, x, y, w, h, z, group?, whole? }]  (pure, no DOM)
//   - every element's target is its projected rect grown around its centre to at least min x min;
//   - elements of one "group" whose targets overlap, or whose centres are less than min apart, are merged (repeatedly, so a chain
//     merges whole) into ONE group target that covers them; `whole` is true when it holds every visible member of the group;
//   - elements without a group keep their own target even where it overlaps another: the list is sorted largest first, and `z`
//     (0 = bottom) stacks a smaller target above a bigger one, so the smaller element wins its own area;
//   - hidden elements (visible false, or wholly outside `view` = { w, h }) get none; with `view` a target is moved inside it.
// No three.js here: the cockpit owns the projection.

export const MIN_TARGET = 44;
export const DRAG_PX = 10;

const finite = (r) => r && [r.x, r.y, r.w, r.h].every(Number.isFinite) && r.w >= 0 && r.h >= 0;
const area = (b) => b.w * b.h;
const cx = (b) => b.x + b.w / 2;
const cy = (b) => b.y + b.h / 2;
const union = (a, b) => {
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function controlRows(controls) {
  if (Array.isArray(controls)) return controls;
  return controls && Array.isArray(controls.controls) ? controls.controls : [];
}
export function groupNames(controls) {
  return (controls && !Array.isArray(controls) && controls.groups) || {};
}

// a target grown around the centre of rect r to at least min x min
export function grow(r, min = MIN_TARGET) {
  const w = Math.max(r.w, min), h = Math.max(r.h, min);
  return { x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h };
}
// keeps box b inside the view (moved, not shrunk, while it fits; cut to the view when it is bigger, never below min)
function fit(b, view, min) {
  if (!view) return b;
  const axis = (p, s, lim) => {
    if (s <= lim) return [Math.min(Math.max(p, 0), lim - s), s];
    const p0 = Math.max(p, 0), p1 = Math.min(p + s, lim);
    return p1 - p0 >= Math.min(min, lim) ? [p0, p1 - p0] : [Math.min(Math.max(p, 0), lim - Math.min(min, lim)), Math.min(min, lim)];
  };
  const [x, w] = axis(b.x, b.w, view.w), [y, h] = axis(b.y, b.h, view.h);
  return { x, y, w, h };
}
// at least a sliver of the element is on screen (min(4 px, its size) in each direction)
function onScreen(r, view) {
  if (!view) return true;
  const w = Math.min(r.x + r.w, view.w) - Math.max(r.x, 0), h = Math.min(r.y + r.h, view.h) - Math.max(r.y, 0);
  return w >= 0 && h >= 0 && w >= Math.min(4, r.w) && h >= Math.min(4, r.h);
}
// two targets that cannot both be tapped: they overlap, or their centres are closer than min
export function conflict(a, b, min = MIN_TARGET) {
  return overlaps(a, b) || Math.hypot(cx(a) - cx(b), cy(a) - cy(b)) < min;
}

export function planTargets(rects, controls, min = MIN_TARGET, view = null) {
  const byId = new Map(controlRows(controls).map((c) => [c.id, c]));
  const v = view && view.w > 0 && view.h > 0 ? view : null;
  const items = [];
  (Array.isArray(rects) ? rects : []).forEach((r, order) => {
    if (!r || r.id == null || r.visible === false || !finite(r) || !onScreen(r, v)) return;
    const c = byId.get(r.id);
    items.push({ id: r.id, group: (c && c.group) || null, box: fit(grow(r, min), v, min), order });
  });
  const out = [];
  const byGroup = new Map();
  for (const it of items) {
    if (!it.group) { out.push({ kind: "one", ids: [it.id], ...it.box, order: it.order }); continue; }
    if (!byGroup.has(it.group)) byGroup.set(it.group, []);
    byGroup.get(it.group).push(it);
  }
  for (const [group, list] of byGroup) {
    const cl = list.map((it) => ({ members: [it], box: it.box }));
    for (let merged = true; merged; ) {
      merged = false;
      outer: for (let i = 0; i < cl.length; i++) {
        for (let j = i + 1; j < cl.length; j++) {
          if (!conflict(cl[i].box, cl[j].box, min)) continue;
          cl[i].members.push(...cl[j].members);
          cl[i].box = union(cl[i].box, cl[j].box);
          cl.splice(j, 1);
          merged = true;
          break outer;
        }
      }
    }
    const visible = new Set(list.map((it) => it.id)).size;
    for (const k of cl) {
      const ids = [...new Set(k.members.sort((a, b) => a.order - b.order).map((m) => m.id))];
      const order = k.members[0].order;
      if (k.members.length === 1) out.push({ kind: "one", ids, ...k.box, order });
      else out.push({ kind: "group", ids, group, whole: ids.length === visible, ...fit(k.box, v, min), order });
    }
  }
  out.sort((a, b) => area(b) - area(a) || a.order - b.order);
  return out.map((t, z) => { const { order, ...rest } = t; return { ...rest, z }; });
}

// ---------------------------------------------------------------- DOM part (browser only)
const CSS = `:where(.fl-hits){position:absolute;inset:0;pointer-events:none;overflow:hidden}
:where(.fl-hit){position:absolute;inset-inline-start:0;inset-block-start:0;margin:0;padding:0;border:0;border-radius:10px;background:transparent;color:transparent;pointer-events:auto;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
:where(.fl-hit):focus{outline:none}
:where(.fl-hit):focus-visible{outline:3px solid var(--accent,#FFB23E);outline-offset:2px}`;
function ensureCss() {
  if (typeof document === "undefined" || document.getElementById("fl-hits-css")) return;
  const s = document.createElement("style");
  s.id = "fl-hits-css";
  s.textContent = CSS;
  document.head.append(s);
}

export function createHits(layer, opts = {}) {
  if (!layer) throw new Error("hits: a layer element is required");
  const { controls, onActivate, onGroup, onDown, onUp, onHover, onDrag } = opts;
  const min = Number.isFinite(opts.min) ? opts.min : MIN_TARGET;
  const byId = new Map(controlRows(controls).map((c) => [c.id, c]));
  const GROUPS = groupNames(controls);
  ensureCss();
  layer.classList.add("fl-hits");
  layer.setAttribute("dir", "ltr");
  layer.style.pointerEvents = "none";
  const recs = new Map();   // key -> { el, t, label }
  let dead = false;

  const nameOf = (id) => (byId.get(id) && byId.get(id).name_ar) || String(id);
  function labelOf(t) {
    if (t.kind === "one") return nameOf(t.ids[0]);
    const g = GROUPS[t.group] || String(t.group);
    return t.whole ? g : `${g}: ${t.ids.map(nameOf).join("، ")}`;
  }
  const isKnob = (t) => t.kind === "one" && byId.get(t.ids[0]) && byId.get(t.ids[0]).type === "knob";

  function make(rec) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "fl-hit";
    let ptr = null, dragged = false;
    const t = () => rec.t;
    const single = () => (t().kind === "one" ? t().ids[0] : null);
    const knobDrag = () => !!onDrag && isKnob(t());
    b.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button > 0) return;
      ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, dragging: false };
      dragged = false;
      if (knobDrag()) { e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch {} }
      const id = single();
      if (id != null && onDown) onDown(id, e);
    });
    b.addEventListener("pointermove", (e) => {
      if (!ptr || e.pointerId !== ptr.id) return;
      if (!ptr.moved && Math.hypot(e.clientX - ptr.x0, e.clientY - ptr.y0) > DRAG_PX) ptr.moved = true;
      if (ptr.moved && knobDrag()) {
        e.stopPropagation();
        onDrag(single(), { dx: e.clientX - ptr.lx, dy: e.clientY - ptr.ly, phase: ptr.dragging ? "move" : "start" }, e);
        ptr.dragging = true;
        ptr.lx = e.clientX; ptr.ly = e.clientY;
      }
    });
    const end = (e) => {
      if (!ptr || e.pointerId !== ptr.id) return;
      const p = ptr;
      ptr = null;
      dragged = p.moved;
      const id = single();
      if (p.dragging) { e.stopPropagation(); onDrag(id, { dx: 0, dy: 0, phase: "end" }, e); }
      if (id != null && onUp) onUp(id, e);
    };
    b.addEventListener("pointerup", end);
    b.addEventListener("pointercancel", (e) => { end(e); dragged = false; });   // no click follows a cancelled press
    b.addEventListener("click", (e) => {
      if (dragged) { dragged = false; return; }   // the end of a drag (head look or knob turn), not a tap
      const cur = t();
      if (cur.kind === "one") { if (onActivate) onActivate(cur.ids[0], e); }
      else if (onGroup) onGroup(cur.group, cur.ids.slice(), e);
    });
    const hover = (on) => (e) => { const id = single(); if (id != null && onHover && (e.type === "focus" || e.type === "blur" || e.pointerType === "mouse")) onHover(on ? id : null, e); };
    b.addEventListener("pointerenter", hover(true));
    b.addEventListener("pointerleave", hover(false));
    b.addEventListener("focus", hover(true));
    b.addEventListener("blur", hover(false));
    return b;
  }

  function place(rec) {
    const { el, t } = rec;
    el.dataset.kind = t.kind;
    el.dataset.ids = t.ids.join(" ");
    if (t.group) el.dataset.group = t.group; else delete el.dataset.group;
    if (el.getAttribute("aria-label") !== rec.label) el.setAttribute("aria-label", rec.label);
    const s = el.style;
    s.transform = `translate(${t.x.toFixed(1)}px,${t.y.toFixed(1)}px)`;
    s.width = `${t.w.toFixed(1)}px`;
    s.height = `${t.h.toFixed(1)}px`;
    s.zIndex = String(t.z + 1);
  }

  function layout(rects) {
    if (dead) return [];
    const vw = layer.clientWidth, vh = layer.clientHeight;
    const plan = planTargets(rects, controls, min, vw > 0 && vh > 0 ? { w: vw, h: vh } : null);
    const seen = new Map(), keep = new Set();
    for (const t of plan) {
      const base = `${t.kind}:${t.ids.join(",")}`, n = (seen.get(base) || 0) + 1;   // an element drawn twice (also_at) keeps two buttons
      seen.set(base, n);
      const key = `${base}#${n}`;
      keep.add(key);
      let rec = recs.get(key);
      if (!rec) { rec = { t, label: "" }; rec.el = make(rec); recs.set(key, rec); layer.append(rec.el); }
      rec.t = t;
      rec.label = labelOf(t);
      place(rec);
    }
    for (const [key, rec] of recs) if (!keep.has(key)) { rec.el.remove(); recs.delete(key); }
    // keyboard order = reading order of the panel (rows top to bottom, left to right), unless a button here holds the focus
    if (typeof document !== "undefined" && !layer.contains(document.activeElement)) {
      const want = [...recs.values()].sort((a, b) => Math.round(cy(a.t) / 40) - Math.round(cy(b.t) / 40) || cx(a.t) - cx(b.t)).map((r) => r.el);
      const now = [...layer.children].filter((c) => c.classList.contains("fl-hit"));
      if (want.some((el, i) => now[i] !== el)) for (const el of want) layer.append(el);
    }
    return plan;
  }

  return {
    layout,
    buttons: () => [...recs.values()].map((r) => ({ kind: r.t.kind, ids: r.t.ids.slice(), group: r.t.group || null, whole: r.t.whole, label: r.label, x: r.t.x, y: r.t.y, w: r.t.w, h: r.t.h, z: r.t.z, el: r.el })),
    destroy() {
      if (dead) return;
      dead = true;
      for (const r of recs.values()) r.el.remove();
      recs.clear();
    },
  };
}
