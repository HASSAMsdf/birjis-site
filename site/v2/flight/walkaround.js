// The preflight walk-around on the free flight screen (Phase 6, M7; decision ق166; docs/flight-contract.md «Phase 6, lane B
// part 2»): the walker stands at each area of sim/walkaround.js in the IM's order (extcam.setWalk: the chase mode's eye on foot),
// each inspection point is a 44 px button over the exterior model (exterior.js anchor + modelToWorld, projected by walk_view.js),
// and a tap opens a small card: what to check and what is seen there (paid words: GET /api/cockpit/1 → modes.flight_walk), the
// card's drawing (a fuel sample, the oil dipstick), «سليم» / «فيه مشكلة» and, for a planted item, its action (remove the cover,
// untie, pull the chocks, drain until clear, add oil, clear the opening). The covers are seen on the model: a red cover with its
// streamer on the pitot tube, two chocks at the nose wheel, the ropes from the tie-down rings to the ground (three.js, children of
// the exterior's posed root). Arabic text is HTML over the scene, never in it.
//
//   const wui = createWalkUI({ P, stage, walk, extcam, ext: () => exterior | null, texts: () => modes.flight_walk | null,
//                              onEvent(ev), onEnd() })
//   wui.open(areaIndex = first area not done) / wui.close() / wui.isOpen / wui.area (index) / wui.setArea(i)
//   wui.frame(view, kin, vp)   once a frame after extcam.update (markers placed, the props shown as the walk's items are)
//   wui.syncProps(ext, t)      the props only (the walk closed, the exterior seen from the chase or tower camera)
//   wui.openCard(pointId) / wui.closeCard() / wui.card → the open card's point id or null
//   wui.dispose()
import * as THREE from "three";
import { AREAS, POINTS, ITEMS, ACTS } from "../../../sim/walkaround.js";
import { project, spread, samplerSVG, dipstickSVG, MIN_PX } from "./walk_view.js";

const AREA_AR = { cabin: "المقصورة", tail: "الذيل", wing_r: "الجناح الأيمن", nose: "مقدمة الطائرة", wing_l: "الجناح الأيسر" };
const AR = {
  title: "جولة الفحص الخارجي", prev: "المنطقة السابقة", next: "المنطقة التالية", end: "إنهاء الجولة", ok: "سليم", issue: "فيه مشكلة",
  close: "إغلاق البطاقة", noText: "نص هذه البطاقة غير متاح الآن.", markedOk: "علّمتها: سليمة.", markedIssue: "علّمتها: فيها مشكلة.",
  done: "تم.", checked: "فُحصت", of: "من", points: "نقاط هذه المنطقة",
};
const D2R = Math.PI / 180;
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
// UI: the props' look (sizes in metres on the model, colours)
const COVER_RED = 0xc8262b, CHOCK = 0xe2b31f, ROPE = 0xd9c08a, RING = 0x3a3f44;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const nf = new Intl.NumberFormat("en-US");

export function createWalkUI(o = {}) {
  const { P, stage, walk, extcam } = o;
  if (!P || !stage || !walk || !extcam) throw new Error("walkaround: createWalkUI({ P, stage, walk, extcam, ext, texts })");
  const getExt = typeof o.ext === "function" ? o.ext : () => null;
  const getTexts = typeof o.texts === "function" ? o.texts : () => null;
  const [DIST, EYE_H] = P.v("cam.walk_m");
  const [OIL_OK, OIL_LOW] = P.v("game.walk.oil_qt");
  const OIL_MIN = P.v("oil.min_qt"), OIL_MAX = P.v("oil.sump_qt");

  // ---- the overlay
  const el = document.createElement("div");
  el.className = "fl-walk"; el.dir = "rtl"; el.lang = "ar"; el.hidden = true;
  el.setAttribute("role", "region"); el.setAttribute("aria-label", AR.title);
  el.innerHTML = `<div class="fl-walk-layer" dir="ltr"><svg class="fl-walk-lines" aria-hidden="true"></svg><div class="fl-walk-pts" role="group" aria-label="${AR.points}"></div></div>
<div class="fl-walk-bar"><button type="button" class="fl-ib" data-wprev aria-label="${AR.prev}"><span class="dir-icon" aria-hidden="true">←</span></button>
<p class="fl-walk-area" aria-live="polite"><span data-warea></span> <bdi dir="ltr" data-wnum></bdi></p>
<button type="button" class="fl-ib" data-wnext aria-label="${AR.next}"><span class="dir-icon" aria-hidden="true">→</span></button>
<p class="fl-walk-prog" data-wprog></p><button type="button" class="btn ghost fl-walk-end" data-wend>${AR.end}</button></div>
<section class="fl-walk-card" role="dialog" aria-labelledby="flWalkT" hidden><div class="fl-walk-head"><h3 id="flWalkT" tabindex="-1"></h3><button type="button" class="fl-ib" data-wclose aria-label="${AR.close}">×</button></div>
<p class="fl-walk-check" data-wcheck></p><div class="fl-walk-seen" data-wseen></div><p class="fl-walk-why" data-wwhy hidden></p>
<p class="fl-walk-st" data-wst role="status"></p><div class="fl-walk-acts" data-wacts></div></section>`;
  stage.append(el);
  const ptsEl = el.querySelector(".fl-walk-pts"), linesEl = el.querySelector(".fl-walk-lines"), bar = el.querySelector(".fl-walk-bar"), card = el.querySelector(".fl-walk-card");
  const off = [];
  const on = (t, ev, fn) => { t.addEventListener(ev, fn); off.push(() => t.removeEventListener(ev, fn)); };

  let open = false, area = 0, cardId = null, why = null, lastFocus = null;
  const btns = new Map(), seenAt = new Map();   // seenAt: each marker's anchor on the screen in the last frame, a share of the stage's width
  for (const [i, p] of POINTS.entries()) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "fl-walk-pt"; b.dataset.pt = p.id; b.hidden = true; b.lang = "ar";
    b.setAttribute("aria-label", p.name_ar); b.title = p.name_ar;
    b.innerHTML = `<bdi dir="ltr">${nf.format(i + 1)}</bdi>`;
    on(b, "click", (e) => { e.stopPropagation(); openCard(p.id); });
    ptsEl.append(b); btns.set(p.id, b);
  }
  const lines = new Map();
  for (const p of POINTS) { const l = document.createElementNS("http://www.w3.org/2000/svg", "line"); l.setAttribute("class", "fl-walk-ln"); linesEl.append(l); lines.set(p.id, l); }
  const inArea = (i) => POINTS.filter((p) => p.area === AREAS[i].id);

  // ---- the walker's places: the area's anchors' centre on the model, in the world each update
  let anc = null, ancExt = null;
  function anchorsOf(ext) {
    if (ancExt === ext && anc) return anc;
    anc = new Map(); ancExt = ext;
    for (const p of POINTS) { const a = ext ? ext.anchor(p.at) : null; if (a) anc.set(p.id, a); }
    return anc;
  }
  function areaCentre(i) {
    const ext = getExt(), A = anchorsOf(ext), ps = inArea(i).map((p) => A.get(p.id)).filter(Boolean);
    if (!ps.length) return null;
    return [0, 1, 2].map((k) => ps.reduce((s, a) => s + a[k], 0) / ps.length);
  }
  function setArea(i, o2 = {}) {
    area = Math.max(0, Math.min(AREAS.length - 1, i | 0));
    const a = AREAS[area], c = areaCentre(area);
    if (c) extcam.setWalk({ key: a.id, target: (kin) => { const ext = getExt(); return ext ? ext.modelToWorld(kin, c) : kin.pos_w; }, az: a.az * D2R, dist: DIST, eyeH: EYE_H }, o2);
    closeCard();
    paintBar();
  }

  // ---- the bar
  function paintBar() {
    el.querySelector("[data-warea]").textContent = AREA_AR[AREAS[area].id] || AREAS[area].id;
    el.querySelector("[data-wnum]").textContent = `${nf.format(area + 1)}/${nf.format(AREAS.length)}`;
    const st = walk.state();
    el.querySelector("[data-wprog]").innerHTML = `${AR.checked} <bdi dir="ltr">${nf.format(st.marked)}</bdi> ${AR.of} <bdi dir="ltr">${nf.format(st.total)}</bdi>`;
    el.querySelector("[data-wprev]").disabled = area === 0;
    el.querySelector("[data-wnext]").disabled = area === AREAS.length - 1;
    for (const p of POINTS) { const b = btns.get(p.id), m = (st.points.find((x) => x.id === p.id) || {}).mark; b.dataset.mark = m || ""; }
  }
  on(el.querySelector("[data-wprev]"), "click", () => setArea(area - 1));
  on(el.querySelector("[data-wnext]"), "click", () => setArea(area + 1));
  on(el.querySelector("[data-wend]"), "click", () => { if (typeof o.onEnd === "function") o.onEnd(); else close(); });

  // ---- the card
  // what the walker sees at a point: the covers first; a defect under a cover only once the cover is off
  function visibleItems(pid) {
    const here = POINTS.find((p) => p.id === pid).items.filter((i) => walk.present(i));
    const covers = here.filter((i) => ITEMS[i].kind === "cover");
    return covers.length ? covers : here;
  }
  function paintCard() {
    if (!cardId) return;
    const p = POINTS.find((x) => x.id === cardId), T = getTexts(), tp = T && T.points && T.points[p.id], ti = (i) => T && T.items && T.items[i];
    card.querySelector("#flWalkT").textContent = p.name_ar;
    const check = card.querySelector("[data-wcheck]");
    check.textContent = (tp && tp.walk_check_ar) || AR.noText;
    const vis = visibleItems(p.id);
    const seenWords = vis.length ? vis.map((i) => (ti(i) && ti(i).walk_seen_ar) || "").filter(Boolean).join(" ") : (tp && tp.walk_ok_ar) || "";
    let draw = "";
    if (p.show === "sampler") draw = samplerSVG({ water: vis.includes("fuel_water") });
    else if (p.show === "dipstick") draw = dipstickSVG({ qt: vis.includes("oil_low") ? OIL_LOW : OIL_OK, min: OIL_MIN, max: OIL_MAX });
    card.querySelector("[data-wseen]").innerHTML = `${draw}${seenWords ? `<p>${esc(seenWords)}</p>` : ""}`;
    const w = card.querySelector("[data-wwhy]");
    const wt = why && ti(why) && ti(why).walk_why_ar;
    w.hidden = !wt; w.textContent = wt || "";
    const mark = (walk.state().points.find((x) => x.id === p.id) || {}).mark;
    const acts = vis.map((i) => `<button type="button" class="btn fl-walk-act" data-wact="${esc(i)}">${esc(ACTS[ITEMS[i].act][0])}</button>`).join("");
    card.querySelector("[data-wacts]").innerHTML = `${acts}<button type="button" class="btn ghost" data-wv="ok" aria-pressed="${mark === "ok"}">${AR.ok}</button><button type="button" class="btn ghost" data-wv="issue" aria-pressed="${mark === "issue"}">${AR.issue}</button>`;
    card.querySelector("[data-wst]").textContent = mark === "ok" ? AR.markedOk : mark === "issue" ? AR.markedIssue : "";
  }
  // the reason that answers a press is read whole above the answers, also where the card scrolls (a phone on its side)
  function showWhy() {
    if (card.querySelector("[data-wwhy]").hidden) return;
    const st = card.querySelector("[data-wst]"), last = st.textContent ? st : card.querySelector("[data-wwhy]");
    card.scrollTop += Math.max(0, last.getBoundingClientRect().bottom + 4 - card.querySelector("[data-wacts]").getBoundingClientRect().top);
  }
  function openCard(pid) {
    if (!POINTS.some((p) => p.id === pid)) return false;
    const ai = AREAS.findIndex((a) => a.id === POINTS.find((p) => p.id === pid).area);
    if (ai !== area) setArea(ai);
    lastFocus = btns.get(pid);
    cardId = pid; why = null;
    for (const [id, b] of btns) b.setAttribute("aria-expanded", String(id === pid));
    // the card on the side of the stage away from the point it speaks of (ق202): the part stays in sight beside its card
    const at = seenAt.get(pid);
    card.dataset.side = isNum(at) && at > 0.5 ? "end" : "start";   // the page is right to left: its start side is the right
    card.hidden = false;
    paintCard();
    card.scrollTop = 0;
    try { card.querySelector("#flWalkT").focus({ preventScroll: true }); } catch {}
    return true;
  }
  function closeCard() {
    if (!cardId) return;
    cardId = null; why = null; card.hidden = true;
    for (const b of btns.values()) b.setAttribute("aria-expanded", "false");
    if (lastFocus && !lastFocus.hidden) { try { lastFocus.focus({ preventScroll: true }); } catch {} }
  }
  const tell = (ev) => { if (ev && typeof o.onEvent === "function") o.onEvent(ev); };
  on(card, "click", (e) => {
    const v = e.target.closest("[data-wv]"), a = e.target.closest("[data-wact]"), c = e.target.closest("[data-wclose]");
    if (c) return closeCard();
    if (v && cardId) { tell(walk.mark(cardId, v.dataset.wv)); paintCard(); paintBar(); }
    if (a && cardId) { const ev = walk.act(cardId, a.dataset.wact); if (ev) { why = ev.item; tell(ev); } paintCard(); paintBar(); showWhy(); }
  });
  on(el, "keydown", (e) => { if (e.key === "Escape" && cardId) { e.stopPropagation(); closeCard(); } });

  // ---- the props: the covers seen on the model, children of the exterior's posed root
  let props = null;
  const own = [];
  const G = (g) => (own.push(g), g), Mt = (c, side) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0, side: side || THREE.FrontSide }); own.push(m); return m; };
  function rope(a, b, r, mat) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const m = new THREE.Mesh(G(new THREE.CylinderGeometry(r, r, len, 6)), mat);
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  }
  function buildProps(ext) {
    dropProps();
    const A = anchorsOf(ext), g = new THREE.Group(); g.name = "walk-props";
    const parts = {};
    // the pitot cover: a sleeve over the tube's end, its streamer hanging from it (turning a little in the wind)
    const pt = A.get("pitot");
    if (pt) {
      const cov = new THREE.Group(), red = Mt(COVER_RED), redS = Mt(COVER_RED, THREE.DoubleSide);
      const sl = new THREE.Mesh(G(new THREE.CylinderGeometry(0.024, 0.024, 0.17, 12).rotateZ(Math.PI / 2)), red); sl.position.set(pt[0] - 0.06, pt[1], pt[2]);
      const pivot = new THREE.Group(); pivot.position.set(pt[0] - 0.11, pt[1] - 0.02, pt[2]);
      const st = new THREE.Mesh(G(new THREE.PlaneGeometry(0.05, 0.46)), redS); st.position.y = -0.23; pivot.add(st);
      cov.add(sl, pivot); cov.userData.pivot = pivot; g.add(cov); parts.pitot_cover = cov;
    }
    // the chocks: two wedges against the nose tyre, ahead and behind
    const nf2 = ext.anchor({ node: "nose_wheel_tire", pick: "front" }), nb = ext.anchor({ node: "nose_wheel_tire", pick: "back" });
    if (nf2 && nb) {
      const ch = new THREE.Group(), mat = Mt(CHOCK), sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.lineTo(0.17, 0); sh.lineTo(0.17, 0.05); sh.lineTo(0.06, 0.1); sh.lineTo(0, 0.1); sh.closePath();
      const geo = G(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15));
      const f = new THREE.Mesh(geo, mat); f.position.set(nf2[0] + 0.17 + 0.01, 0, nf2[2]); f.rotation.y = Math.PI;   // the slope faces the tyre
      const b = new THREE.Mesh(geo, mat); b.position.set(nb[0] - 0.17 - 0.01, 0, nb[2]);
      ch.add(f, b); g.add(ch); parts.chocks = ch;
    }
    // the tie-downs: a rope from each ring to an anchor on the ground, a little outboard
    const ropeMat = Mt(ROPE), ringMat = Mt(RING);
    const tie = (pid, item, out) => {
      const a = A.get(pid); if (!a) return;
      const t = new THREE.Group(), gnd = [a[0] + out[0], 0.01, a[2] + out[2]];
      t.add(rope([a[0], a[1] - 0.02, a[2]], gnd, 0.009, ropeMat));
      const ring = new THREE.Mesh(G(new THREE.TorusGeometry(0.06, 0.012, 6, 16).rotateX(Math.PI / 2)), ringMat); ring.position.set(gnd[0], 0.012, gnd[2]);
      t.add(ring); g.add(t); parts[item] = t;
    };
    tie("right_tiedown", "tiedown_r", [0.15, 0, 0.35]); tie("left_tiedown", "tiedown_l", [0.15, 0, -0.35]); tie("tail_tiedown", "tiedown_tail", [-0.2, 0, 0]);
    ext.root.add(g);
    props = { ext, g, parts };
  }
  function dropProps() {
    if (props) { if (props.g.parent) props.g.parent.remove(props.g); props = null; }
    for (const x of own.splice(0)) x.dispose();
  }
  function syncProps(ext, t = 0) {
    if (!ext) return;
    const any = walk.items().some((i) => ITEMS[i].kind === "cover");
    if (!props && !any) return;
    if (!props || props.ext !== ext) buildProps(ext);
    for (const [item, obj] of Object.entries(props.parts)) obj.visible = walk.present(item);
    const cov = props.parts.pitot_cover;
    if (cov && cov.visible) { const pv = cov.userData.pivot; pv.rotation.z = 0.18 * Math.sin(t * 2.1); pv.rotation.x = 0.12 * Math.sin(t * 1.3 + 0.7); }
  }

  // ---- once a frame: the markers of this area on the screen, spread apart, out of the card and the bar
  const box = (e) => { if (!e || e.hidden) return null; const r = e.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
  function frame(view, kin, vp) {
    const ext = getExt();
    syncProps(ext, kin && kin.t);
    if (!open || !ext || !view || !kin) return;
    const A = anchorsOf(ext), list = [], cb = box(card);
    const M = MIN_PX / 2, under = (s) => !!cb && s.x > cb.x - M && s.x < cb.x + cb.w + M && s.y > cb.y - M && s.y < cb.y + cb.h + M;   // the card and a marker's half around it
    seenAt.clear();
    for (const p of POINTS) {
      const b = btns.get(p.id), a = A.get(p.id);
      if (p.area !== AREAS[area].id || !a) { b.hidden = true; lines.get(p.id).setAttribute("visibility", "hidden"); continue; }
      const s = project(view, vp, ext.modelToWorld(kin, a));
      if (s.front) seenAt.set(p.id, s.x / Math.max(1, vp.w));
      // a point behind the open card, or so near its edge that its marker would be pushed aside, waits for the card to close (ق202):
      // pushed out, they stood in a column at the card's edge; the card's own point keeps its marker, with its line
      if (!s.front || (p.id !== cardId && under(s))) { b.hidden = true; lines.get(p.id).setAttribute("visibility", "hidden"); continue; }
      list.push({ id: p.id, x: s.x, y: s.y });
    }
    const placed = spread(list, { min: MIN_PX, w: vp.w, h: vp.h, pad: MIN_PX / 2 + 4, avoid: [box(bar), cb].filter(Boolean) });
    for (const m of placed) {
      const b = btns.get(m.id), l = lines.get(m.id);
      b.hidden = false;
      b.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px)`;
      if (m.moved) { l.setAttribute("x1", m.ax.toFixed(1)); l.setAttribute("y1", m.ay.toFixed(1)); l.setAttribute("x2", m.x.toFixed(1)); l.setAttribute("y2", m.y.toFixed(1)); l.setAttribute("visibility", "visible"); }
      else l.setAttribute("visibility", "hidden");
    }
  }

  function openWalk(i) {
    open = true; el.hidden = false;
    const st = walk.state(), first = st.areas.findIndex((a) => !a.done);
    setArea(Number.isInteger(i) ? i : first < 0 ? 0 : first);
    paintBar();
  }
  function close() {
    if (!open) return;
    closeCard();
    open = false; el.hidden = true;
    for (const b of btns.values()) b.hidden = true;
    extcam.setWalk(null);
  }
  return {
    el, open: openWalk, close, setArea, frame, syncProps, openCard, closeCard, refresh() { paintBar(); paintCard(); },
    get isOpen() { return open; }, get area() { return area; }, get card() { return cardId; },
    dispose() { close(); dropProps(); for (const f of off.splice(0)) f(); el.remove(); },
  };
}
