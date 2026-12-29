// Transparent HTML tap targets over the live 3D cockpit (docs/flight-contract.md, "Interaction").
//
// createHits(layer, { controls, onActivate(id, ev), onGroup(groupId, ids, ev), ... }) -> { layout(rects), destroy(), buttons() }
//   onGroup gets the designated group's id, or "near" for an ad hoc group (see planTargets)
//   layer     an element laid exactly over the canvas. It gets pointer-events:none and dir="ltr" (the cockpit is never mirrored);
//             every target is a <button> inside it with pointer-events:auto.
//   controls  data/cockpit-controls.json (the whole object: its "groups" names label the group targets) or its controls array.
//   layout(rects) takes cockpit.screenRects(camera, cssW, cssH) = [{ id, x, y, w, h, visible, aim? }] in CSS px of the layer (aim: the
//             point a finger aims at, where it is not the rect's middle: the knob at the end of a pulled shaft), and puts one
//             button per visible element (displays too, so explore and the quiz can tap an instrument). Call it only when the camera
//             or the viewport changes. Buttons are reused between layouts, so a focused button keeps its focus.
//   Optional extras (all may be left out): onDown(id, ev) / onUp(id, ev) on a pointer press of a one-element target (to hold PTT or
//   START from the scene); onHover(id | null, ev) when the mouse or the keyboard focus enters or leaves a one-element target (to light
//   its emissive: the contract lights the element itself, never an overlay); onGrab(ids, ev) → bool is asked at a
//   pointer press: true = a drag from here moves one of these controls (drag3d.js takes the pointer from the window), so the press does
//   not bubble and the head look does not start from it. Without it every pointer event bubbles to the layer's ancestors.
//   A press that moves more than DRAG_PX before it is released is a drag, not a tap: it activates nothing; onSlide(id | null, ev) is
//   told the moment it becomes one, so a pending long press can be dropped.
//
// planTargets(rects, controls, min = 44, view, clear = CLEAR_MIN) -> [{ kind: "one"|"group", ids, x, y, w, h, boxes, z, group?, whole?,
//   groups?, home? }] (pure)
//   - every element's box is its projected rect grown around its centre to at least min x min (moved inside `view`);
//   - elements of one "group" whose boxes overlap, or whose centres are less than min apart, are merged (repeatedly, so a chain
//     merges whole) into ONE box: the members' rects grown by the fingertip (min/4) and then to min x min; `whole` is true when it
//     holds every visible member. Every other element keeps its own box. That box is the element's "home";
//   - the fingertip: a box "reaches" a point that it covers or that lies within min/4 (11 px) of it (`reaches`). A tap up to 11 px
//     off an element's centre must still reach that element (two halves of a split rocker, centres 29 px apart, would steal each
//     other's slightly-off taps; two 44 px buttons side by side, centres 44 px apart, do not);
//   - stacking (`z`, 0 = bottom): a box sits above every box that reaches one of its own members' centres; where two boxes reach
//     each other's (a cycle), the bigger one goes below (a knob on a display, a key on the wheel stay above them);
//   - folding (review of B5, decision ق58): a box whose part that no box above it covers holds no clear x clear square (24 px, the
//     WCAG 2.2 minimum target; `clear` 0 turns it off) joins the box above that covers most of it: that box grows over its place and
//     its elements become that box's own (its home). Repeated until every box keeps such a square, so no button is a sliver;
//   - listing, local only: a box also lists every element below it whose centre it reaches (an element whose home it shadows).
//     Nothing is merged or chained beyond that, so a crowded row lists each key's neighbours, never the whole row. A box that lists
//     elements of another group (or of none) is an ad hoc group target: group "near", `home` = its own elements, `groups` = the
//     designated groups it lists whole (they name it), the rest named one by one. So a tap at (or within 11 px of) the visual
//     centre of any element lands on that element's own button or on a button that lists it, never on a neighbour's alone;
//   - x, y, w, h = the target's box; `boxes` = [that box with its z] (one button each); `z` = the box's stacking; `home` = the
//     elements whose home this box is (ids = home, then what it lists);
//   - hidden elements (visible false, or wholly outside `view` = { w, h }) get none.
// Generic: it reads only the rects and each row's "group". No three.js here: the cockpit owns the projection.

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
// two targets that cannot both be tapped: they overlap, or their centres are closer than min (the merge rule inside a group)
export function conflict(a, b, min = MIN_TARGET) {
  return overlaps(a, b) || Math.hypot(cx(a) - cx(b), cy(a) - cy(b)) < min;
}
const contains = (b, p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
// distance from point p to box b (0 inside)
export const distToBox = (b, p) => Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h));
// Does box b take a tap meant for point p? It does when it covers p, or when p lies within the fingertip (min/4) of it: a tap up to
// min/4 off an element's centre still has to reach that element, so a box that comes that close to a centre is stacked under it
// or lists it (planTargets).
export const fingerOf = (min = MIN_TARGET) => min / 4;
export const reaches = (b, p, min = MIN_TARGET) => contains(b, p) || distToBox(b, p) < fingerOf(min);

// the clear part a target keeps at least (CSS px): the smallest target size of WCAG 2.2 (2.5.8, AA). The box itself stays at least
// min x min; where neighbours above it cover more than that allows, it is folded into them (planTargets, decision ق58)
export const CLEAR_MIN = 24;
const interArea = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
// does box a hold an s x s square that none of the boxes `over` overlaps? A free square can slide left and up until its edges meet
// a's edges or the right / bottom edges of the boxes over it, so those edges are the only places to try
export function holdsSquare(a, over, s) {
  if (a.w < s - 1e-9 || a.h < s - 1e-9) return false;
  const xs = [a.x, ...over.map((b) => b.x + b.w)].filter((x) => x >= a.x - 1e-9 && x + s <= a.x + a.w + 1e-9);
  const ys = [a.y, ...over.map((b) => b.y + b.h)].filter((y) => y >= a.y - 1e-9 && y + s <= a.y + a.h + 1e-9);
  for (const x of xs) for (const y of ys) { const q = { x, y, w: s, h: s }; if (!over.some((b) => overlaps(b, q))) return true; }
  return false;
}

// In a zoom made for some elements (main.js, decision ق259) two that stand far enough apart for two buttons share the space between
// them: keys that lie turned on a wheel's horn have upright boxes that overlap however near the camera comes. Their rects end half
// way between the two centres, on the axis where these are further apart, when that is at least min; the point to aim at stays.
export function spread(rects, min = MIN_TARGET) {
  const out = (rects || []).map((r) => (finite(r) && r.visible !== false ? { ...r, aim: r.aim || [cx(r), cy(r)] } : r));
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = out[i], b = out[j];
    if (!a.aim || !b.aim || !finite(a) || !finite(b) || a.visible === false || b.visible === false || !overlaps(a, b)) continue;
    const dx = b.aim[0] - a.aim[0], dy = b.aim[1] - a.aim[1], k = Math.abs(dx) >= Math.abs(dy) ? 0 : 1, d = k ? dy : dx;
    const e = 0.25;   // px left free on each side of the middle: two that only touch would still count as one over the other by a rounding
    if (Math.abs(d) < min + 2 * e) continue;
    const mid = (a.aim[k] + b.aim[k]) / 2, [lo, hi] = d > 0 ? [a, b] : [b, a], p = k ? "y" : "x", s = k ? "h" : "w";
    lo[s] = Math.min(lo[s], mid - e - lo[p]); const end = hi[p] + hi[s]; hi[p] = Math.max(hi[p], mid + e); hi[s] = end - hi[p];
  }
  return out;
}
export function planTargets(rects, controls, min = MIN_TARGET, view = null, clear = CLEAR_MIN) {
  const byId = new Map(controlRows(controls).map((c) => [c.id, c]));
  const v = view && view.w > 0 && view.h > 0 ? view : null;
  const f = fingerOf(min);
  const items = [];
  (Array.isArray(rects) ? rects : []).forEach((r, order) => {
    if (!r || r.id == null || r.visible === false || !finite(r) || !onScreen(r, v)) return;
    const c = byId.get(r.id);
    items.push({ id: r.id, group: (c && c.group) || null, r, box: fit(grow(r, min), v, min), c: r.aim ? { x: r.aim[0], y: r.aim[1] } : { x: r.x + r.w / 2, y: r.y + r.h / 2 }, order });
  });
  const visibleOf = new Map();   // designated group -> its visible element ids
  for (const it of items) if (it.group) { if (!visibleOf.has(it.group)) visibleOf.set(it.group, new Set()); visibleOf.get(it.group).add(it.id); }
  // 1. homes: inside each designated group, merge on conflict (a chain merges whole) into one box; every other element alone
  const cls = [];   // clusters: { members, box, order }
  const byGroup = new Map();
  for (const it of items) {
    if (!it.group) { cls.push({ members: [it], box: it.box, order: it.order }); continue; }
    if (!byGroup.has(it.group)) byGroup.set(it.group, []);
    byGroup.get(it.group).push(it);
  }
  for (const list of byGroup.values()) {
    const cl = list.map((it) => ({ members: [it], box: it.box, order: it.order }));
    for (let merged = true; merged; ) {
      merged = false;
      outer: for (let i = 0; i < cl.length; i++) {
        for (let j = i + 1; j < cl.length; j++) {
          if (!conflict(cl[i].box, cl[j].box, min)) continue;
          cl[i].members.push(...cl[j].members);
          cl[i].box = fit(union(cl[i].box, cl[j].box), v, min);
          cl[i].order = Math.min(cl[i].order, cl[j].order);
          cl.splice(j, 1);
          merged = true;
          break outer;
        }
      }
    }
    for (const k of cl) if (k.members.length > 1) {   // the merged box: the members' rects and a fingertip round them
      const u = k.members.map((m) => m.r).reduce((a, b) => union(a, b));
      k.box = fit(grow({ x: u.x - f, y: u.y - f, w: u.w + 2 * f, h: u.h + 2 * f }, min), v, min);
    }
    cls.push(...cl);
  }
  // 2. stacking: a box must sit above every box that reaches (covers, or comes within the fingertip of) one of its members' centres
  const n = cls.length;
  const near = (b, p) => reaches(b, p, min);
  const must = cls.map(() => new Set());   // must[i] = the boxes i has to be above (bottom-up: place a box once those are placed,
                                           // the biggest first; on a cycle the biggest that is left)
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && cls[i].members.some((m) => near(cls[j].box, m.c))) must[i].add(j);
  const z = new Array(n).fill(-1), left = new Set(cls.map((_, i) => i));
  const bigger = (a, b) => area(cls[a].box) > area(cls[b].box) || (area(cls[a].box) === area(cls[b].box) && cls[a].order < cls[b].order);
  for (let k = 0; k < n; k++) {
    let pick = -1;
    for (const i of left) if ([...must[i]].every((j) => !left.has(j)) && (pick < 0 || bigger(i, pick))) pick = i;
    if (pick < 0) for (const i of left) if (pick < 0 || bigger(i, pick)) pick = i;
    z[pick] = k; left.delete(pick);
  }
  // 2b. folding (review of B5, decision ق58): a box whose part that no box above it covers holds no clear x clear square (a
  // sliver, or nothing) is no button to aim at. It joins the box above that covers most of it, which grows over its place, so its
  // elements keep every tap they had (that box sits above everything it sat above). Bottom-up, again until nothing changes (a box
  // that grew may now cover another one).
  const clr = Math.min(clear, min), alive = cls.map(() => true);
  for (let changed = true; changed; ) {
    changed = false;
    const order = cls.map((_, i) => i).filter((i) => alive[i]).sort((a, b) => z[a] - z[b]);
    for (const i of order) {
      if (!alive[i]) continue;
      const A = cls[i].box, above = order.filter((j) => alive[j] && z[j] > z[i] && overlaps(cls[j].box, A));
      if (!above.length || holdsSquare(A, above.map((j) => cls[j].box), clr)) continue;
      let to = above[0];
      for (const j of above) if (interArea(cls[j].box, A) > interArea(cls[to].box, A)) to = j;
      cls[to].members.push(...cls[i].members);
      cls[to].box = fit(union(cls[to].box, A), v, min);
      cls[to].order = Math.min(cls[to].order, cls[i].order);
      alive[i] = false; changed = true;
    }
  }
  const kept = cls.map((_, i) => i).filter((i) => alive[i]).sort((a, b) => z[a] - z[b]);
  const K = kept.map((i) => cls[i]), Z = kept.map((_, r) => r);   // z renumbered 0..n-1, the same order
  // 3. listing: a box lists every element below it whose centre it reaches
  const out = K.map((k, i) => {
    const own = k.members.slice().sort((a, b) => a.order - b.order);
    const ownIds = new Set(own.map((m) => m.id));
    const extra = [];
    for (let j = 0; j < K.length; j++) {
      if (j === i || Z[j] > Z[i]) continue;
      for (const m of K[j].members) if (!ownIds.has(m.id) && !extra.some((e) => e.id === m.id) && near(k.box, m.c)) extra.push(m);
    }
    extra.sort((a, b) => a.order - b.order);
    const members = [...own, ...extra];
    const ids = [...new Set(members.map((m) => m.id))];
    const b = { ...k.box, z: Z[i] };
    const base = { x: b.x, y: b.y, w: b.w, h: b.h, boxes: [b], z: Z[i], home: [...ownIds] };
    if (ids.length === 1) return { kind: "one", ids, ...base };
    const gs = [...new Set(members.map((m) => m.group))];
    if (gs.length === 1 && gs[0]) return { kind: "group", ids, group: gs[0], whole: ids.length === visibleOf.get(gs[0]).size, ...base };
    const has = new Set(ids);
    const groups = gs.filter((g) => g && visibleOf.get(g).size > 1 && [...visibleOf.get(g)].every((id) => has.has(id)));
    return { kind: "group", ids, group: "near", whole: false, groups, ...base };
  });
  return out.sort((a, b) => a.z - b.z);
}

// The accessible name of a target (pure): an element's Arabic name; a designated group's name (with its members when it is not
// whole); an ad hoc "near" group: the designated groups it holds whole by their names, the other elements by theirs.
export function targetLabel(t, byId, GROUPS = {}) {
  const nameOf = (id) => (byId.get(id) && byId.get(id).name_ar) || String(id);
  if (t.kind === "one") return nameOf(t.ids[0]);
  if (t.group === "near") {
    const whole = (t.groups || []).filter((g) => GROUPS[g]);
    const inWhole = new Set(t.ids.filter((id) => byId.get(id) && whole.includes(byId.get(id).group)));
    return [...whole.map((g) => GROUPS[g]), ...t.ids.filter((id) => !inWhole.has(id)).map(nameOf)].join("، ");
  }
  const g = GROUPS[t.group] || String(t.group);
  return t.whole ? g : `${g}: ${t.ids.map(nameOf).join("، ")}`;
}

// The elements an ad hoc ("near") target's sheet lists (pure, decision ق53): at most `cap` of its ids, nearest the point `at` first
// (each element's distance = the nearest of its visible rects' centres; ties and ids with no rect keep their order). A tap at an
// element's centre lists it first, so any element is two taps away. -> { shown, more } (more = how many were left out)
export const NEAR_CAP = 8;
export function nearestFirst(ids, rects, at = null, cap = NEAR_CAP) {
  const d = new Map();
  if (at) for (const r of rects || []) if (r.visible && ids.includes(r.id)) d.set(r.id, Math.min(d.get(r.id) ?? Infinity, Math.hypot(r.x + r.w / 2 - at.x, r.y + r.h / 2 - at.y)));
  const shown = ids.map((id, i) => ({ id, i, d: d.get(id) ?? Infinity })).sort((p, q) => p.d - q.d || p.i - q.i).slice(0, cap).map((x) => x.id);
  return { shown, more: ids.length - shown.length };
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
  const { controls, onActivate, onGroup, onDown, onUp, onHover, onGrab, onSlide } = opts;
  const min = Number.isFinite(opts.min) ? opts.min : MIN_TARGET;
  const byId = new Map(controlRows(controls).map((c) => [c.id, c]));
  const GROUPS = groupNames(controls);
  ensureCss();
  layer.classList.add("fl-hits");
  layer.setAttribute("dir", "ltr");
  layer.style.pointerEvents = "none";
  const recs = new Map();   // key -> { el, t, label }
  let dead = false;

  const labelOf = (t) => targetLabel(t, byId, GROUPS);

  function make(rec) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "fl-hit";
    let ptr = null, dragged = false;
    const t = () => rec.t;
    const single = () => (t().kind === "one" ? t().ids[0] : null);
    b.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button > 0) return;
      ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, id0: single() };
      dragged = false;
      if (onGrab && onGrab(t().ids.slice(), e)) e.stopPropagation();   // a hand on a control, not on the empty scene
      const id = single();
      if (id != null && onDown) onDown(id, e);
      // the press ends where the finger lifts, not only over this button: a held key's button leaves the mouse when what carries it
      // moves (CWS and the yoke pulled) or the pointer slides off it, and the key stayed down (ق193)
      for (const ev of ["pointerup", "pointercancel"]) window.addEventListener(ev, lift, true);
    });
    b.addEventListener("pointermove", (e) => {
      if (!ptr || e.pointerId !== ptr.id) return;
      if (!ptr.moved && Math.hypot(e.clientX - ptr.x0, e.clientY - ptr.y0) > DRAG_PX) { ptr.moved = true; if (onSlide) onSlide(single(), e); }
    });
    const end = (e) => {
      if (!ptr || e.pointerId !== ptr.id) return;
      const p = ptr;
      ptr = null;
      for (const ev of ["pointerup", "pointercancel"]) window.removeEventListener(ev, lift, true);
      dragged = p.moved;
      if (p.id0 != null && onUp) onUp(p.id0, e);   // the element pressed: the button may stand for a group by now
    };
    const lift = (e) => { if (!b.contains(e.target)) end(e); };
    b.addEventListener("pointerup", end);
    b.addEventListener("pointercancel", (e) => { end(e); dragged = false; });   // no click follows a cancelled press
    b.addEventListener("click", (e) => {
      if (dragged) { dragged = false; if (e.detail) return; }   // the end of a drag (the head's look, or a control moved), not a tap; a key's click (detail 0) is never that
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
    const { el, t } = rec, b = rec.box || t;
    el.dataset.kind = t.kind;
    el.dataset.ids = t.ids.join(" ");
    el.dataset.home = (t.home || t.ids).join(" ");
    if (t.group) el.dataset.group = t.group; else delete el.dataset.group;
    if (el.getAttribute("aria-label") !== rec.label) el.setAttribute("aria-label", rec.label);
    if (rec.part) { el.tabIndex = -1; el.setAttribute("aria-hidden", "true"); } else { el.removeAttribute("tabindex"); el.removeAttribute("aria-hidden"); }
    const s = el.style;
    s.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`;
    s.width = `${b.w.toFixed(1)}px`;
    s.height = `${b.h.toFixed(1)}px`;
    s.zIndex = String((Number.isFinite(b.z) ? b.z : t.z) + 1);
  }

  function layout(rects) {
    if (dead) return [];
    const vw = layer.clientWidth, vh = layer.clientHeight;
    const plan = planTargets(rects, controls, min, vw > 0 && vh > 0 ? { w: vw, h: vh } : null);
    const seen = new Map(), keep = new Set();
    for (const t of plan) {
      const base = `${t.kind}:${t.ids.join(",")}`, n = (seen.get(base) || 0) + 1;   // an element drawn twice (also_at) keeps two buttons
      seen.set(base, n);
      const boxes = Array.isArray(t.boxes) && t.boxes.length ? t.boxes : [t];
      boxes.forEach((box, part) => {   // one button per box of the target; the first one is the one the keyboard reaches
        const key = `${base}#${n}/${part}`;
        keep.add(key);
        let rec = recs.get(key);
        if (!rec) { rec = { t, label: "" }; rec.el = make(rec); recs.set(key, rec); layer.append(rec.el); }
        rec.t = t; rec.box = box; rec.part = part;
        rec.label = labelOf(t);
        place(rec);
      });
    }
    for (const [key, rec] of recs) if (!keep.has(key)) { rec.el.remove(); recs.delete(key); }
    // keyboard order = reading order of the panel (rows top to bottom, left to right), unless a button here holds the focus
    if (typeof document !== "undefined" && !layer.contains(document.activeElement)) {
      const want = [...recs.values()].sort((a, b) => Math.round(cy(a.box || a.t) / 40) - Math.round(cy(b.box || b.t) / 40) || cx(a.box || a.t) - cx(b.box || b.t)).map((r) => r.el);
      const now = [...layer.children].filter((c) => c.classList.contains("fl-hit"));
      if (want.some((el, i) => now[i] !== el)) for (const el of want) layer.append(el);
    }
    return plan;
  }

  return {
    layout,
    // one entry per button (one per target: planTargets gives each target one box; part > 0 would be a pointer-only extra box)
    buttons: () => [...recs.values()].map((r) => { const b = r.box || r.t; return { kind: r.t.kind, ids: r.t.ids.slice(), home: (r.t.home || r.t.ids).slice(), group: r.t.group || null, whole: r.t.whole, groups: (r.t.groups || []).slice(), label: r.label, x: b.x, y: b.y, w: b.w, h: b.h, part: r.part || 0, z: r.t.z, el: r.el }; }),
    destroy() {
      if (dead) return;
      dead = true;
      for (const r of recs.values()) r.el.remove();
      recs.clear();
    },
  };
}
