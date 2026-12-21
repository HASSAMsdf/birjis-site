// Cessna 172S live cockpit: what the MFD draws of the avionics (sim/avionics.js av.out.mfd, handed over as view.av)
// on its page area (right of the engine strip, between the top bar and the softkeys): the page title and the page
// group indicator, the navigation map over data/world.json (range, orientation, pan pointer, declutter, topography and
// terrain shading, airways, the flight plan, the TIS traffic, the vertical profile), the traffic map and terrain
// pages, the waypoint information pages, the auxiliary pages, the nearest pages, the active flight plan and its
// catalog, the power-up and checklist pages, and the MFD's pop-up windows (direct-to, procedures, hold, airway,
// temperature compensation), menus, confirmations and notices.
// Original drawings in a G1000-like style made for Birjis (docs/flight-contract.md, step B4; decisions ق42-ق46).
// Canvas text is Latin only (names in Arabic stay out of the canvas). Numbers written here are pixels and colours;
// everything about the aircraft and the world comes from av.out, data/world.json and the terrain bands of the data file.
//
//   const m = createMfdPainter({ world, terrainBands })
//   m.draw(ctx, V, now)   draws the page area (x 235..1024, y 58..736) of a normal MFD; V = displays.js normView(view)
//   m.sig(V)              what that drawing depends on (part of the MFD redraw signature)
//   MFD_BODY, MFD_PANEL    the rects of the page body and of the right-hand panel (tests and screenshots)

import { C, D2R, clamp, num, isNum, wrap, sdiff, hdg3, text, box, seg, poly, polar, planeShape, panel, field, restore } from "./draw2d.js";
import { drawWindowSet, listRows, hms, nm, deg, noticeText, rangeLabel, posOf, freqTxt, textW, editField, labelPlacer } from "./pfd_av.js";
import { createNav } from "../../../sim/nav.js";

const TOP_H = 58, SOFT_Y = 736, X0 = 235, X1 = 1024, TITLE_H = 26;
const M_PER_NM = 1852;
export const MFD_BODY = Object.freeze({ x: X0, y: TOP_H + TITLE_H, w: X1 - X0, h: SOFT_Y - TOP_H - TITLE_H });
const B = MFD_BODY;
// the right-hand panel of the flight plan, waypoint, nearest and trip pages (the map takes the rest), leaving the
// bottom right corner to the page group indicator
export const MFD_PANEL = Object.freeze({ x: X1 - 8 - 316, y: B.y + 6, w: 316, h: B.h - 60 });
const PNL = MFD_PANEL;
const MAPL = Object.freeze({ x: B.x, y: B.y, w: PNL.x - 6 - B.x, h: B.h });
const WINB = Object.freeze({ x: X1 - 8 - 308, y: B.y + 8, w: 308, h: 300 });    // pop-up windows and menus
const WIN_H = { dto: 200, proc: 300, hold: 176, airway: 260, tcomp: 100, fpl: 300, nrst: 300 };
const NOTICE = Object.freeze({ x: B.x + 96, y: SOFT_Y - 34, w: 420, h: 24 });
const PROFILE_H = 150, CELL = 6, ROW = 22;
// the raster's height memory (ق160): at most ELEV_KEEP cells (a full map is about 17 000), keys packed in one number
const ELEV_KEEP = 60000, ELEV_OFF = 2 ** 20, ELEV_SPAN = 2 ** 21;
const ORIENT = { north_up: "NORTH UP", trk_up: "TRK UP", dtk_up: "DTK UP", hdg_up: "HDG UP" };
// UI colours of the map (ours): the land with TOPO on, the topography steps (every 200 ft above the plain), the terrain
// hazard colours on the map (translucent) and on the terrain page (solid)
const LAND = "#101c14";
const TOPO = ["#1f3122", "#2b3d23", "#3d4527", "#524b2b", "#634f2f", "#735a37", "#84683f"];
const MAP_RED = "rgba(255,52,52,0.72)", MAP_YEL = "rgba(255,210,31,0.66)", PAGE_RED = "#d42b2b", PAGE_YEL = "#d9b41c";
const GROUP_PAGES = new Set(["MAP", "WPT", "AUX", "NRST", "FPL"]);
const q = (v, s) => Math.round(num(v) / s);
const fmtFt = (v) => (isNum(v) ? Math.round(v) + "FT" : "_____FT");
const hhmm = (s) => (isNum(s) ? hms(s).slice(0, 2).join(":") : "--:--");
const hhmmss = (s) => (isNum(s) ? hms(s).join(":") : "--:--:--");
const disTxt = (v) => (isNum(v) ? (v < 100 ? v.toFixed(1) : String(Math.round(v))) : "");

// the map frame: world [x, z] metres (x east, z south) to screen, rotated so that `up` (degrees) points up; the range
// is the radius of the range ring
function frame(R, centre, up, range, my, ringPx) {
  const ppm = (isNum(ringPx) ? ringPx : Math.min(R.w, R.h) / 2 - 18) / (Math.max(0.05, range) * M_PER_NM);
  const mx = R.x + R.w / 2, cy = isNum(my) ? my : R.y + R.h / 2;
  const ca = Math.cos(-up * D2R), sa = Math.sin(-up * D2R);
  const F = { R, ppm, mx, my: cy, up, range, c: [centre[0], centre[1]], ringPx: range * M_PER_NM * ppm };
  F.scr = (x, z) => { const e = (x - F.c[0]) * ppm, s = (z - F.c[1]) * ppm; return [mx + e * ca - s * sa, cy + e * sa + s * ca]; };
  F.world = (X, Y) => { const dx = X - mx, dy = Y - cy; return [F.c[0] + (dx * ca + dy * sa) / ppm, F.c[1] + (-dx * sa + dy * ca) / ppm]; };
  F.inside = (X, Y, m = 0) => X >= R.x - m && X <= R.x + R.w + m && Y >= R.y - m && Y <= R.y + R.h + m;
  return F;
}

export function createMfdPainter({ world = null, terrainBands = null } = {}) {
  const W = world && typeof world === "object" ? world : {};
  let nav = null;
  try { nav = world ? createNav(world, {}) : null; } catch { nav = null; }
  const terrainAt = nav ? (x, z) => nav.terrainAt(x, z) : () => 0;
  const base = num(W.terrain && W.terrain.base_ft, 0), hills = (W.terrain && W.terrain.hills) || [];
  const bands = Array.isArray(terrainBands) && terrainBands.length >= 2 ? terrainBands : null;
  const aptBy = new Map((W.airports || []).map((a) => [a.ident, a]));
  const wpPos = (M, ident) => { const u = (M.users || []).find((x) => x.ident === ident); return u ? u.pos : ident ? posOf(W, ident) : null; };

  // ------------------------------------------------------------------------------------------------ map state
  // the old views without the avionics (sim/systems.js without opts.avionics): a north-up map whose range follows the
  // ground speed, as before step B4
  const autoRange = (V) => num(V.map.range_nm, 0) || (V.gs < 35 ? 0.25 : V.gs < 80 ? 0.5 : 1);
  function mapOf(V) {
    const m = V.A.live && V.A.mfd && V.A.mfd.map;
    if (m && isNum(m.range_nm)) return m;
    return { range_nm: autoRange(V), pan: false, pointer: null, dcltr: 0, topo: false, terrain: false, traffic: false, profile: false, airways: "off", orient: "north_up", up_deg: 0, gpsPos: true, hazardsShown: true };
  }

  // ------------------------------------------------------------------------------------------------ terrain raster
  // Cells of CELL px over the hills of data/world.json (the plain around them is base_ft and is not coloured: decision
  // ق40): TOPO in brown steps by height, the hazard (TERRAIN) red within the first band of our altitude or above it,
  // yellow within the second (av.terrain_bands_ft, CRG p82-83).
  // The height under a cell is read at the cell's centre snapped to a world grid one cell wide and kept between paints
  // (decision ق160): a map that moved less than half a cell reads its cells from memory instead of the terrain model (the
  // costliest part of an MFD paint); the colour stays within half a cell of where it was sampled before.
  let elev = new Map(), elevStep = 0;
  function elevAt(x, z, step) {
    if (step !== elevStep || elev.size > ELEV_KEEP) { elev = new Map(); elevStep = step; }
    const i = Math.round(x / step), j = Math.round(z / step), k = (i + ELEV_OFF) * ELEV_SPAN + (j + ELEV_OFF);
    let e = elev.get(k);
    if (e === undefined) { e = terrainAt(i * step, j * step); elev.set(k, e); }
    return e;
  }
  function raster(ctx, F, topo, haz, alt, solid) {
    if (!topo && !(haz && bands)) return;
    const R = F.R, nx = Math.ceil(R.w / CELL), ny = Math.ceil(R.h / CELL), seen = new Set(), buckets = new Map(), step = CELL / F.ppm;
    const red = solid ? PAGE_RED : MAP_RED, yel = solid ? PAGE_YEL : MAP_YEL;
    for (const h of hills) {
      const [hx, hy] = F.scr(h.x, h.z), r = num(h.r_m) * F.ppm;
      if (r < 1) continue;
      const i0 = Math.max(0, Math.floor((hx - r - R.x) / CELL)), i1 = Math.min(nx - 1, Math.floor((hx + r - R.x) / CELL));
      const j0 = Math.max(0, Math.floor((hy - r - R.y) / CELL)), j1 = Math.min(ny - 1, Math.floor((hy + r - R.y) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * nx + i;
        if (seen.has(k)) continue;
        seen.add(k);
        const X = R.x + i * CELL, Y = R.y + j * CELL, p = F.world(X + CELL / 2, Y + CELL / 2), e = elevAt(p[0], p[1], step);
        if (!(e > base + 1)) continue;
        let col = haz && bands ? (e > alt - bands[0] ? red : e > alt - bands[1] ? yel : null) : null;
        if (!col && topo) col = TOPO[Math.min(TOPO.length - 1, Math.floor((e - base) / 200))];
        if (!col) continue;
        let b = buckets.get(col);
        if (!b) buckets.set(col, (b = []));
        b.push(X, Y);
      }
    }
    for (const [col, pts] of buckets) {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 2) ctx.rect(pts[i], pts[i + 1], CELL, CELL);
      ctx.fillStyle = col; ctx.fill();
    }
  }

  // ------------------------------------------------------------------------------------------------ map pieces
  function airportLayout(ctx, F, a, dc) {
    const pp = F.ppm;
    if (pp * 10 > 1.4) {
      for (const rp of a.ramps || []) if (Array.isArray(rp.points) && rp.points.length > 2) poly(ctx, rp.points.flatMap((p) => F.scr(p[0], p[1])), C.ramp, null);
      for (const tw of a.taxiways || []) {
        if (!Array.isArray(tw.points) || tw.points.length < 2) continue;
        ctx.beginPath(); tw.points.forEach((p, i) => { const [x, y] = F.scr(p[0], p[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        ctx.strokeStyle = C.taxi; ctx.lineWidth = Math.max(1.5, num(tw.width_m, 10) * pp); ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
      }
    }
    for (const rw of a.runways || []) {
      if (!Array.isArray(rw.a) || !Array.isArray(rw.b)) continue;
      const len = Math.hypot(rw.b[0] - rw.a[0], rw.b[1] - rw.a[1]) || 1, dx = (rw.b[0] - rw.a[0]) / len, dz = (rw.b[1] - rw.a[1]) / len;
      const hw = Math.max(1.5 / pp, num(rw.width_m, 23) / 2), nxw = -dz * hw, nzw = dx * hw;
      poly(ctx, [...F.scr(rw.a[0] + nxw, rw.a[1] + nzw), ...F.scr(rw.b[0] + nxw, rw.b[1] + nzw), ...F.scr(rw.b[0] - nxw, rw.b[1] - nzw), ...F.scr(rw.a[0] - nxw, rw.a[1] - nzw)], C.runway, null);
      if (hw * pp > 4) {
        const [x1, y1] = F.scr(rw.a[0] + dx * 30, rw.a[1] + dz * 30), [x2, y2] = F.scr(rw.b[0] - dx * 30, rw.b[1] - dz * 30);
        ctx.setLineDash([10, 8]); seg(ctx, x1, y1, x2, y2, "#f4f4f4", 1.5); ctx.setLineDash([]);
      }
      const ids = Array.isArray(rw.ids) ? rw.ids : [];
      if (len * pp > 90 && dc < 3) {
        const o = 22 / pp;
        if (ids[0]) { const [x, y] = F.scr(rw.a[0] - dx * o, rw.a[1] - dz * o); text(ctx, String(ids[0]), x, y, 15, C.white, "center"); }
        if (ids[1]) { const [x, y] = F.scr(rw.b[0] + dx * o, rw.b[1] + dz * o); text(ctx, String(ids[1]), x, y, 15, C.white, "center"); }
      }
    }
    // taxiway names on the airport (SafeTaxi-like; removed from DCLTR-1, CRG p88-89)
    if (dc < 1 && pp * num(((a.taxiways || [])[0] || {}).width_m, 10) > 3) for (const tw of a.taxiways || []) {
      const p = tw.points || [];
      if (p.length < 2 || !tw.id) continue;
      const k = Math.floor((p.length - 1) / 2), m = [(p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2], [x, y] = F.scr(m[0], m[1]);
      box(ctx, x - 11, y - 8, 22, 16, "#000", C.yellow, 1, 2); text(ctx, String(tw.id), x, y + 1, 11, C.yellow, "center");
    }
  }
  function drawTraffic(ctx, F, own, list, up) {
    for (const t of list || []) {
      if (!isNum(t.brg_deg) || !isNum(t.dist_nm)) continue;
      const d = t.dist_nm * M_PER_NM, [x, y] = F.scr(own[0] + d * Math.sin(t.brg_deg * D2R), own[1] - d * Math.cos(t.brg_deg * D2R));
      if (!F.inside(x, y, 10)) continue;
      const col = t.ta ? C.yellow : C.white;
      if (isNum(t.trk_deg)) { const [ex, ey] = polar(x, y, 18, t.trk_deg - up); seg(ctx, x, y, ex, ey, col, 2); }
      if (t.ta) { ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
      else poly(ctx, [x, y - 8, x + 7, y, x, y + 8, x - 7, y], "#000", col, 1.6);
      if (isNum(t.rel_alt_ft)) {
        const h = Math.round(t.rel_alt_ft / 100);
        text(ctx, (h >= 0 ? "+" : "-") + String(Math.abs(h)).padStart(2, "0"), x, y + (h >= 0 ? -16 : 16), 12, col, "center");
      }
    }
  }
  function nearFeature(F, M, X, Y) {
    let best = null, bd = 16;
    const look = (ident, name, kind, p) => { if (!p) return; const [x, y] = F.scr(p[0], p[1]), d = Math.hypot(x - X, y - Y); if (d < bd) { bd = d; best = { ident, name, kind }; } };
    for (const a of W.airports || []) look(a.ident, a.name_en, "AIRPORT", a.pos);
    for (const n of W.navaids || []) if (n.type !== "ILS") look(n.ident, n.name_en, n.type, n.pos);
    for (const n of W.intersections || []) look(n.ident, "", "INTERSECTION", n.pos);
    for (const u of M.users || []) look(u.ident, "", "USER WPT", u.pos);
    if (best) return best;
    const p = F.world(X, Y);
    for (const h of hills) if (Math.hypot(p[0] - h.x, p[1] - h.z) < num(h.r_m)) return { ident: "", name: String(h.name_en || ""), kind: "TERRAIN" };
    return null;
  }

  // The map in the rect R. o: { centre: [x, z] (else the aircraft), mark: [x, z] (a cyan ring), up, range, solid }
  function drawMap(ctx, R, V, A, map, o = {}) {
    const M = (A.live && A.mfd) || {};
    const own = [num(V.map.x_m), num(V.map.z_m)], range = Math.max(0.05, num(o.range, num(map.range_nm, 10)));
    const up = isNum(o.up) ? o.up : isNum(map.up_deg) ? map.up_deg : 0, dc = num(map.dcltr, 0);
    const gpsOk = map.gpsPos !== false, haz = gpsOk && map.hazardsShown !== false;
    const topoOn = !!map.topo && dc < 3, terrOn = !!map.terrain && haz && dc < 3;
    ctx.save(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip();
    ctx.fillStyle = topoOn ? LAND : C.map; ctx.fillRect(R.x, R.y, R.w, R.h);
    if (!gpsOk && !o.centre) {   // CRG p109: no position, no map
      restore(ctx);
      text(ctx, "NO GPS POSITION", R.x + R.w / 2, R.y + R.h / 2, 20, C.amber, "center");
      rangeBox(ctx, R, range, dc);
      return null;
    }
    const F = frame(R, o.centre || own, up, range);
    // a label's distance from its symbol: past the cyan ring when the feature is the one marked (WPT and NRST pages)
    const clear = (pos, dx) => (o.mark && pos && Math.abs(pos[0] - o.mark[0]) < 1 && Math.abs(pos[1] - o.mark[1]) < 1 ? Math.max(dx, 19) : dx);
    const ptr = !o.centre && map.pan && map.pointer ? [num(map.pointer.x_m), num(map.pointer.z_m)] : null;
    if (ptr) {   // the map follows the pointer once it reaches the edge
      const [px, py] = F.scr(ptr[0], ptr[1]), mg = 36;
      const cx = clamp(px, R.x + mg, R.x + R.w - mg), cy = clamp(py, R.y + mg, R.y + R.h - mg);
      if (cx !== px || cy !== py) { const w = F.world(cx, cy); F.c = [own[0] + ptr[0] - w[0], own[1] + ptr[1] - w[1]]; }
    }
    // the map's own texts, drawn last over everything, and what the page puts over the map (o.keep): the labels keep
    // away from them and inside the map (labelPlacer, decision ق49)
    const pinfo = ptr ? (() => { const [px, py] = F.scr(ptr[0], ptr[1]); return nearFeature(F, M, px, py); })() : null;
    const keep = [...(o.keep || []), ...ownTexts(ctx, R, map, up, range, dc, ptr && map.pointer ? 1 + (pinfo ? 2 : 0) + (nav ? 1 : 0) : 0)];
    let ringLab = null;
    if (gpsOk && o.ring !== false) {
      const [ox, oy] = F.scr(own[0], own[1]), [lx, ly] = polar(ox, oy, F.ringPx, 45);
      if (F.inside(lx, ly, -20)) { ringLab = { lx, ly }; keep.push({ x: lx + 2, y: ly - 22, w: 62, h: 20 }); }
    }
    const LP = labelPlacer(ctx, R, keep);
    raster(ctx, F, topoOn, terrOn, V.alt, false);
    if (topoOn && dc < 1) for (const h of hills) {
      const [x, y] = F.scr(h.x, h.z), r = num(h.r_m) * F.ppm;
      if (r > 26 && F.inside(x, y, -10)) LP.centre(String(h.name_en || ""), x, y, 12, "#d9c7a3", 2 * r);
    }
    // airways (AIRWAYS key: all, low or high; none in DCLTR-2 and -3)
    if (map.airways && map.airways !== "off" && dc < 2) for (const aw of W.airways || []) {
      if ((map.airways === "low" && aw.type !== "LO") || (map.airways === "high" && aw.type !== "HI")) continue;
      const pts = (aw.fixes || []).map((id) => posOf(W, id)).filter(Boolean);
      if (pts.length < 2) continue;
      ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = F.scr(p[0], p[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.strokeStyle = "rgba(150,160,176,0.75)"; ctx.lineWidth = 1.6; ctx.stroke();
      const [x1, y1] = F.scr(pts[0][0], pts[0][1]), [x2, y2] = F.scr(pts[1][0], pts[1][1]);
      const ax = (x1 + x2) / 2, ay = (y1 + y2) / 2 - 9;
      if (dc < 1 && F.inside(ax, ay, -24)) LP.centre(String(aw.ident), ax, ay, 11, C.grey);
    }
    // airports: the layout when it is big enough on the screen, else the symbol; DCLTR-3 keeps only the airports of
    // the route (CRG p88-89)
    const legs = (M.fpl && M.fpl.legs) || [], g = A.nav && A.nav.gps;
    const route = new Set(legs.map((L) => L.ident));
    if (M.fpl && M.fpl.dto) route.add(M.fpl.dto);
    for (const a of W.airports || []) {
      const [x, y] = F.scr(a.pos[0], a.pos[1]);
      const len = Math.max(0, ...(a.runways || []).filter((r) => r.a && r.b).map((r) => Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]))) * F.ppm;
      if (!F.inside(x, y, len + 30)) continue;
      if (len > 26 && (dc < 3 || route.has(a.ident))) airportLayout(ctx, F, a, dc);
      if (dc >= 3) continue;
      if (len < 70) {
        ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fillStyle = "#000"; ctx.fill(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 2; ctx.stroke();
        const rw = (a.runways || [])[0];
        if (rw && isNum(rw.hdg)) { const [ax, ay] = polar(x, y, 6, rw.hdg - up), [bx, by] = polar(x, y, 6, rw.hdg + 180 - up); seg(ctx, ax, ay, bx, by, C.white, 2.5); }
      }
      // the ident and the name as one block; a waypoint of the route: its ident is the plan's label
      const nm1 = dc < 1 && range <= 25 && a.name_en;
      LP.side(x, y, clear(a.pos, 12), [route.has(a.ident) ? null : { s: String(a.ident), dy: -12, px: 13, col: C.white }, nm1 ? { s: String(a.name_en), dy: 4, px: 11, col: C.grey, maxW: 150 } : null]);
    }
    if (dc < 3) for (const n of W.navaids || []) {
      if (n.type === "ILS") continue;
      const [x, y] = F.scr(n.pos[0], n.pos[1]);
      if (!F.inside(x, y, 30)) continue;
      const hx = [];
      for (let k = 0; k < 6; k++) { const t = (k * 60 + 30) * D2R; hx.push(x + 8 * Math.cos(t), y + 8 * Math.sin(t)); }
      poly(ctx, hx, null, C.cyan, 1.6);
      if (/DME/.test(String(n.type))) box(ctx, x - 11, y - 9, 22, 18, null, C.cyan, 1.2);
      ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fillStyle = C.cyan; ctx.fill();
      if (!route.has(n.ident)) LP.side(x, y, clear(n.pos, 14), [{ s: String(n.ident), dy: -12, px: 13, col: C.cyan }]);
    }
    if (dc < 2) {
      for (const n of W.intersections || []) {
        const [x, y] = F.scr(n.pos[0], n.pos[1]);
        if (!F.inside(x, y, 20)) continue;
        poly(ctx, [x, y - 6, x - 6, y + 5, x + 6, y + 5], null, C.white, 1.3);
        if (range <= 25 && !route.has(n.ident)) LP.side(x, y, clear(n.pos, 8), [{ s: String(n.ident), dy: -8, px: 11, col: C.grey }]);
      }
      for (const u of M.users || []) {
        const [x, y] = F.scr(u.pos[0], u.pos[1]);
        if (!F.inside(x, y, 20)) continue;
        box(ctx, x - 5, y - 5, 10, 10, null, C.white, 1.5);
        if (!route.has(u.ident)) LP.side(x, y, clear(u.pos, 9), [{ s: String(u.ident), dy: -9, px: 11, col: C.white }]);
      }
    }
    // the flight plan: legs white, the active leg magenta; a direct-to from where it started (CRG p23-24)
    const lp = legs.map((L) => (Array.isArray(L.pos) ? L.pos : wpPos(M, L.ident)));
    for (let i = 1; i < legs.length; i++) {
      if (!lp[i - 1] || !lp[i]) continue;
      const [x1, y1] = F.scr(lp[i - 1][0], lp[i - 1][1]), [x2, y2] = F.scr(lp[i][0], lp[i][1]);
      seg(ctx, x1, y1, x2, y2, legs[i].active ? C.magenta : C.white, legs[i].active ? 4 : 2.5);
    }
    const dto = g && g.active && Array.isArray(g.active_pos) && Array.isArray(g.from_pos) && !g.from;
    if (dto) { const [x1, y1] = F.scr(g.from_pos[0], g.from_pos[1]), [x2, y2] = F.scr(g.active_pos[0], g.active_pos[1]); seg(ctx, x1, y1, x2, y2, C.magenta, 4); }
    legs.forEach((L, i) => {
      if (!lp[i] || (dc >= 3 && !L.active)) return;
      const [x, y] = F.scr(lp[i][0], lp[i][1]), col = L.active ? C.magenta : C.white;
      if (L.hold) box(ctx, x + 6, y + 6, 26, 10, null, col, 1.5, 5);
      // where the feature's own ident would be (it is left out for the route's waypoints), clear of an airport's name
      LP.side(x, y, clear(lp[i], 12), [{ s: String(L.ident), dy: -12, px: 12, col }]);
    });
    if (dto && !legs.some((L) => L.ident === g.active)) { const [x, y] = F.scr(g.active_pos[0], g.active_pos[1]); LP.side(x, y, clear(g.active_pos, 12), [{ s: String(g.active), dy: -12, px: 12, col: C.magenta }]); }
    if (o.mark) { const [x, y] = F.scr(o.mark[0], o.mark[1]); ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.strokeStyle = C.cyan; ctx.lineWidth = 2.5; ctx.stroke(); }
    if (map.traffic && map.traffic !== "off" && haz) drawTraffic(ctx, F, own, M.traffic, up);
    // the range ring around the aircraft and the aircraft
    if (gpsOk) {
      const [ox, oy] = F.scr(own[0], own[1]);
      if (o.ring !== false) {
        ctx.setLineDash([9, 7]); ctx.beginPath(); ctx.arc(ox, oy, F.ringPx, 0, Math.PI * 2); ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);
        if (ringLab) { const { lx, ly } = ringLab; box(ctx, lx + 2, ly - 22, 62, 20, "rgba(0,0,0,0.78)", C.dim, 1); text(ctx, rangeLabel(range), lx + 33, ly - 12, 14, C.white, "center"); }
      }
      if (F.inside(ox, oy, 20)) planeShape(ctx, ox, oy, sdiff(V.hdg, up), 0.55);
    }
    if (ptr) {
      const [px, py] = F.scr(ptr[0], ptr[1]);
      seg(ctx, px - 11, py, px + 11, py, "#000", 4); seg(ctx, px, py - 11, px, py + 11, "#000", 4);
      seg(ctx, px - 10, py, px + 10, py, C.white, 2); seg(ctx, px, py - 10, px, py + 10, C.white, 2);
    }
    restore(ctx);
    // orientation and a north pointer, range, declutter level, the pointer's information
    text(ctx, ORIENT[map.orient] || "NORTH UP", R.x + R.w - 10, R.y + 14, 14, C.white, "right");
    if (Math.abs(sdiff(up, 0)) > 0.5) {
      const cx = R.x + R.w - 26, cy = R.y + 48, [tx, ty] = polar(cx, cy, 12, -up), [bx, by] = polar(cx, cy, 12, 180 - up);
      seg(ctx, bx, by, tx, ty, C.white, 2); const [nx, ny] = polar(cx, cy, 22, -up); text(ctx, "N", nx, ny, 12, C.white, "center");
    }
    rangeBox(ctx, R, range, dc);
    if (ptr && map.pointer) {
      const lines = [];
      if (pinfo) lines.push([[pinfo.ident, pinfo.name].filter(Boolean).join(" ") || pinfo.kind, C.white], [pinfo.kind, C.grey]);
      lines.push([`${deg(map.pointer.brg_deg)}  ${nm(map.pointer.dist_nm)}`, C.white]);
      if (nav) lines.push([nav.latlon(ptr[0], ptr[1]).text, C.grey]);
      box(ctx, R.x + 8, R.y + 8, 272, 10 + lines.length * 19, "rgba(0,0,0,0.85)", C.winEdge, 1, 2);
      lines.forEach(([s, c], i) => text(ctx, s, R.x + 16, R.y + 18 + i * 19, 14, c, "left", 700, 256));
    }
    return F;
  }
  function rangeBox(ctx, R, range, dc) {
    box(ctx, R.x + 8, R.y + R.h - 32, 72, 24, "rgba(0,0,0,0.85)", C.dim, 1, 2);
    text(ctx, rangeLabel(range), R.x + 44, R.y + R.h - 20, 15, C.white, "center");
    if (dc > 0) text(ctx, `DCLTR-${dc}`, R.x + 88, R.y + R.h - 20, 13, C.white);
  }

  // the vertical profile (PROFILE key, CRG p141): the terrain under the track out to the map range, our altitude and
  // where the vertical speed takes us, and the selected altitude
  function drawProfile(ctx, R, V, A, map) {
    box(ctx, R.x, R.y, R.w, R.h, "#05080a", C.winEdge, 1.5);
    const range = Math.max(0.05, num(map.range_nm, 10)), trk = wrap(num(V.trk, V.hdg));
    text(ctx, `PROFILE  TRK ${hdg3(trk)}°`, R.x + 10, R.y + 13, 13, C.white);
    if (map.gpsPos === false) { text(ctx, "NO GPS POSITION", R.x + R.w / 2, R.y + R.h / 2, 16, C.amber, "center"); return; }
    const N = 96, ux = Math.sin(trk * D2R), uz = -Math.cos(trk * D2R), x0 = num(V.map.x_m), z0 = num(V.map.z_m), el = [];
    for (let i = 0; i <= N; i++) { const d = (range * M_PER_NM * i) / N; el.push(terrainAt(x0 + ux * d, z0 + uz * d)); }
    const as = A.pfd && A.pfd.altSel, sel = as && as.shown !== false && isNum(as.ft) ? as.ft : null;
    const hiV = Math.max(V.alt, sel ?? -Infinity, ...el), loV = Math.min(V.alt, ...el);
    const lo = Math.max(0, Math.floor((loV - 300) / 500) * 500), hi = Math.max(lo + 1000, Math.ceil((hiV + 300) / 500) * 500);
    const gx = R.x + 66, gw = R.w - 66 - 14, gy = R.y + 26, gh = R.h - 26 - 22;
    const X = (i) => gx + (gw * i) / N, Y = (ft) => gy + gh * (1 - (ft - lo) / (hi - lo));
    const step = hi - lo <= 3000 ? 500 : 1000;
    for (let a = Math.ceil(lo / step) * step; a <= hi; a += step) { seg(ctx, gx, Y(a), gx + gw, Y(a), "#262b31", 1); text(ctx, String(a), gx - 6, Y(a), 12, C.grey, "right"); }
    const haz = !!map.terrain && map.hazardsShown !== false && bands, bk = new Map();
    for (let i = 0; i < N; i++) {
      const e = Math.max(el[i], el[i + 1]);
      const col = haz && e > base + 1 ? (e > V.alt - bands[0] ? PAGE_RED : e > V.alt - bands[1] ? PAGE_YEL : "#6b5532") : "#6b5532";
      let b = bk.get(col);
      if (!b) bk.set(col, (b = []));
      b.push(i, e);
    }
    for (const [col, a] of bk) { ctx.beginPath(); for (let k = 0; k < a.length; k += 2) { const yy = Y(a[k + 1]); ctx.rect(X(a[k]), yy, gw / N + 0.6, gy + gh - yy); } ctx.fillStyle = col; ctx.fill(); }
    if (isNum(sel)) { ctx.setLineDash([8, 6]); seg(ctx, gx, Y(sel), gx + gw, Y(sel), C.cyan, 2); ctx.setLineDash([]); text(ctx, String(Math.round(sel)), gx + gw - 4, Y(sel) - 9, 12, C.cyan, "right"); }
    const gs = Math.max(1, num(V.gs)), dAlt = (num(V.vs) * (range / gs)) * 60, yEnd = Y(clamp(V.alt + dAlt, lo, hi));
    seg(ctx, gx, Y(V.alt), gx + gw, yEnd, C.white, 1.5);
    poly(ctx, [gx - 2, Y(V.alt) - 7, gx + 16, Y(V.alt), gx - 2, Y(V.alt) + 7], C.white, "#000", 1);
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      const x = gx + gw * f;
      seg(ctx, x, gy + gh, x, gy + gh + 5, C.grey, 1.5);
      if (f > 0) text(ctx, rangeLabel(Math.round(range * f * 100) / 100), x, gy + gh + 13, 11, C.grey, f === 1 ? "right" : "center");
    }
  }

  // ------------------------------------------------------------------------------------------------ panel helpers
  const sub = (ctx, P, y, s) => { ctx.fillStyle = "#1d2229"; ctx.fillRect(P.x + 1.5, y - 10, P.w - 3, 20); text(ctx, s, P.x + P.w / 2, y, 13, C.grey, "center", 700, P.w - 12); };
  const kv = (ctx, P, y, k, v, vc = C.white, cur = false, px = 16) => { text(ctx, k, P.x + 12, y, 14, C.grey); field(ctx, String(v), P.x + P.w - 12, y, px, vc, "right", cur, P.w - 130); };
  // lines in a panel, scrolled so that the line `focus` shows: { l, r, lc, rc, curL, curR, px, band }
  function lines(ctx, P, y0, L, focus) {
    const max = Math.max(1, Math.floor((P.y + P.h - 8 - y0) / ROW)), first = clamp(focus - Math.floor(max / 2), 0, Math.max(0, L.length - max));
    L.slice(first, first + max).forEach((r, i) => {
      const y = y0 + i * ROW + ROW / 2;
      if (r.band) { sub(ctx, P, y, r.band); return; }
      if (r.l !== undefined) field(ctx, String(r.l), P.x + 12 + num(r.ind), y, r.px || 15, r.lc || C.white, "left", !!r.curL, r.r ? P.w - 140 : P.w - 24);
      if (r.m !== undefined) text(ctx, String(r.m), P.x + 176, y, 13, C.grey, "right");
      if (r.r !== undefined && r.r !== "") field(ctx, String(r.r), P.x + P.w - 12, y, r.px || 15, r.rc || C.white, "right", !!r.curR, 150);
    });
    if (first > 0) poly(ctx, [P.x + P.w - 14, y0 - 4, P.x + P.w - 20, y0 + 4, P.x + P.w - 8, y0 + 4], C.white, null);
    if (first + max < L.length) { const y = P.y + P.h - 6; poly(ctx, [P.x + P.w - 14, y, P.x + P.w - 20, y - 8, P.x + P.w - 8, y - 8], C.white, null); }
  }
  // the identifier being typed with the small knob: the letter under the cursor in a cyan box
  // where drawMap writes its own texts over the map (the end of drawMap and rangeBox), for the labels to keep away:
  // orientation (and the north pointer when north is not up) top right, range box and DCLTR low left, the pointer's
  // box of n lines top left
  function ownTexts(ctx, R, map, up, range, dc, n) {
    const ow = textW(ctx, ORIENT[map.orient] || "NORTH UP", 14), r = [{ x: R.x + R.w - 12 - ow, y: R.y + 4, w: ow + 4, h: 20 }];
    if (Math.abs(sdiff(up, 0)) > 0.5) r.push({ x: R.x + R.w - 52, y: R.y + 22, w: 50, h: 50 });
    r.push({ x: R.x + 6, y: R.y + R.h - 34, w: dc > 0 ? 84 + textW(ctx, `DCLTR-${dc}`, 13) : 76, h: 28 });
    if (n) r.push({ x: R.x + 6, y: R.y + 6, w: 276, h: 14 + n * 19 });
    return r;
  }

  // ------------------------------------------------------------------------------------------------ pages
  function pageNavMap(ctx, V, A, M, pg, map) {
    const prof = !!map.profile && A.live, G = groupBox(ctx, pg, prof ? SOFT_Y - PROFILE_H : SOFT_Y);
    drawMap(ctx, prof ? { x: B.x, y: B.y, w: B.w, h: B.h - PROFILE_H } : B, V, A, map, { keep: G ? [{ x: G.x - 2, y: G.y - 2, w: G.w + 4, h: G.h + 4 }] : [] });
    if (prof) drawProfile(ctx, { x: B.x, y: SOFT_Y - PROFILE_H, w: B.w, h: PROFILE_H }, V, A, map);
  }
  // traffic map (CRG p76-77): heading up, the two range rings of the pair the joystick chose (page.traffic.rings_nm;
  // the scale and the targets follow the outer one), the TIS mode, the range box
  function pageTraffic(ctx, V, A, M, pg, map) {
    const T = pg.traffic || {}, rings = Array.isArray(T.rings_nm) && T.rings_nm.length ? T.rings_nm : [2, 6];
    const R = B, own = [num(V.map.x_m), num(V.map.z_m)], outer = Math.max(...rings);
    ctx.fillStyle = C.map; ctx.fillRect(R.x, R.y, R.w, R.h);
    const F = frame(R, own, V.hdg, outer, R.y + R.h / 2 + 6, 272);
    ctx.save(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip();
    for (const rn of rings) {
      const r = rn * M_PER_NM * F.ppm;
      ctx.beginPath(); ctx.arc(F.mx, F.my, r, 0, Math.PI * 2); ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1.5; ctx.stroke();
      const [lx, ly] = polar(F.mx, F.my, r, 135); text(ctx, rangeLabel(rn), lx - 6, ly + 10, 13, C.white, "right");
    }
    const rO = outer * M_PER_NM * F.ppm;
    for (let d = 0; d < 360; d += 30) {
      const a = d - V.hdg, [x1, y1] = polar(F.mx, F.my, rO, a), [x2, y2] = polar(F.mx, F.my, rO + (d % 90 ? 7 : 12), a);
      seg(ctx, x1, y1, x2, y2, C.white, 2);
      if (!(d % 90)) { const [tx, ty] = polar(F.mx, F.my, rO + 24, a); text(ctx, "NESW"[d / 90], tx, ty, 15, C.white, "center"); }
    }
    if (map.gpsPos !== false && T.tis === "operate" && T.available) drawTraffic(ctx, F, own, M.traffic, V.hdg);
    planeShape(ctx, F.mx, F.my, 0, 0.55);
    restore(ctx);
    const mode = T.tis === "operate" ? "OPERATING" : "STANDBY";
    box(ctx, R.x + 8, R.y + 8, 250, T.tnaMute ? 72 : 52, "rgba(0,0,0,0.85)", C.winEdge, 1, 2);
    text(ctx, "TRAFFIC MODE", R.x + 16, R.y + 20, 13, C.grey); text(ctx, mode, R.x + 250, R.y + 20, 15, T.tis === "operate" ? C.green : C.white, "right");
    if (T.tis === "operate" && !T.available) text(ctx, "TIS NOT AVAILABLE", R.x + 16, R.y + 44, 15, C.amber);
    else text(ctx, "TIS", R.x + 16, R.y + 44, 13, C.grey);
    if (T.tnaMute) text(ctx, "TNA MUTE ON", R.x + 16, R.y + 66, 13, C.white);
    text(ctx, "HDG UP", R.x + R.w - 10, R.y + 14, 14, C.white, "right");
    rangeBox(ctx, R, outer, 0);   // the page's own range (the joystick steps through av.out page.traffic ring pairs)
  }
  // terrain proximity (CRG p82-83): 360° or a 120° arc ahead, red / yellow by the bands, black lower down
  function pageTerrain(ctx, V, A, M, pg, map) {
    const T = pg.terrain || {}, R = B, own = [num(V.map.x_m), num(V.map.z_m)], range = Math.max(0.05, num(map.range_nm, 10));
    const arc = T.view === "arc", up = isNum(map.up_deg) ? map.up_deg : V.hdg;
    ctx.fillStyle = "#000"; ctx.fillRect(R.x, R.y, R.w, R.h);
    if (map.gpsPos === false) { text(ctx, "NO GPS POSITION", R.x + R.w / 2, R.y + R.h / 2, 20, C.amber, "center"); rangeBox(ctx, R, range, 0); return; }
    // ARC: the aircraft low on the page and the widest 120° sector that fits
    const F = arc ? frame(R, own, up, range, R.y + R.h - 64, Math.min(R.h - 96, (R.w / 2 - 24) / Math.sin(num(T.arc_deg, 120) / 2 * D2R))) : frame(R, own, up, range);
    const half = num(T.arc_deg, 120) / 2;
    ctx.save(); ctx.beginPath();
    if (arc) { ctx.moveTo(F.mx, F.my); ctx.arc(F.mx, F.my, F.ringPx + 4, (-90 - half) * D2R, (-90 + half) * D2R); ctx.closePath(); } else ctx.rect(R.x, R.y, R.w, R.h);
    ctx.clip();
    raster(ctx, F, false, true, V.alt, true);
    for (const f of [0.5, 1]) {
      ctx.beginPath(); ctx.arc(F.mx, F.my, F.ringPx * f, 0, Math.PI * 2); ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1.5; ctx.stroke();
      const [lx, ly] = polar(F.mx, F.my, F.ringPx * f, arc ? -half + 8 : 225); text(ctx, rangeLabel(Math.round(range * f * 100) / 100), lx, ly, 13, C.white, "center");
    }
    if (arc) for (const s of [-1, 1]) { const [x, y] = polar(F.mx, F.my, F.ringPx, s * half); seg(ctx, F.mx, F.my, x, y, "rgba(255,255,255,0.4)", 1); }
    restore(ctx);
    planeShape(ctx, F.mx, F.my, sdiff(V.hdg, up), 0.55);
    text(ctx, ORIENT[map.orient] || "HDG UP", R.x + R.w - 10, R.y + 14, 14, C.white, "right");
    text(ctx, arc ? `ARC ${Math.round(2 * half)}°` : "360°", R.x + R.w - 10, R.y + 34, 13, C.grey, "right");
    if (bands) {
      const lx = R.x + 10, ly = R.y + 12;
      box(ctx, lx - 2, ly - 4, 278, 50, "rgba(0,0,0,0.85)", C.winEdge, 1, 2);
      box(ctx, lx + 6, ly + 3, 16, 12, PAGE_RED, null); text(ctx, `ABOVE OR WITHIN ${bands[0]}FT BELOW`, lx + 30, ly + 9, 12, C.white);
      box(ctx, lx + 6, ly + 25, 16, 12, PAGE_YEL, null); text(ctx, `${bands[0]}-${bands[1]}FT BELOW`, lx + 30, ly + 31, 12, C.white);
    }
    rangeBox(ctx, R, range, 0);
  }

  // waypoint information (WPT group): the map around the waypoint on the left, its data on the right
  const INFO_TITLE = { airport_info: "AIRPORT", int_info: "INTERSECTION", vor_info: "VOR", user_wpt: "USER WAYPOINT" };
  function pageInfo(ctx, V, A, M, pg, map) {
    const I = pg.info || {}, P = PNL, users = M.users || [];
    const pos = I.ident ? wpPos(M, I.ident) : null;
    drawMap(ctx, MAPL, V, A, map, { centre: pos, mark: pos });
    panel(ctx, P.x, P.y, P.w, P.h, INFO_TITLE[pg.id] || String(pg.name || ""));
    const cur = M.cursor ? I.cursor || null : null, L = [];
    let focus = 0;
    if (pg.id === "user_wpt") {
      L.push({ band: "USER WAYPOINTS" });
      if (!users.length) L.push({ l: "NONE (NEW KEY ADDS ONE)", lc: C.grey, px: 13 });
      users.forEach((u) => { if (u.ident === I.ident) focus = L.length; L.push({ l: u.ident, lc: u.ident === I.ident ? C.cyan : C.white, curL: !!M.cursor && u.ident === I.ident }); });
    }
    const editing = cur && cur.field === "ident" && cur.text != null;
    if (pg.id !== "user_wpt") L.push({ l: editing ? cur.text : I.ident || "_____", lc: C.cyan, curL: !!cur && cur.field === "ident", px: 19 });
    if (I.ident) {
      if (I.name_en) L.push({ l: String(I.name_en), lc: C.white, px: 14 });
      if (I.kind === "vor" || I.kind === "ils") L.push({ l: "TYPE", lc: C.grey, r: String(((W.navaids || []).find((n) => n.ident === I.ident) || {}).type || "VOR") });
      L.push({ l: "BRG", lc: C.grey, r: deg(I.brg_deg) }, { l: "DIS", lc: C.grey, r: nm(I.dist_nm) });
      if (isNum(I.elev_ft)) L.push({ l: "ELEV", lc: C.grey, r: Math.round(I.elev_ft) + "FT" });
      if (pos && nav) L.push({ l: nav.latlon(pos[0], pos[1]).text, lc: C.white, px: 13 });
      const a = I.kind === "apt" ? aptBy.get(I.ident) : null;
      if (a) {
        L.push({ band: "RUNWAYS" });
        for (const rw of a.runways || []) L.push({ l: `RWY ${rw.id || (rw.ids || []).join("/")}`, r: [isNum(rw.len_ft) && isNum(rw.wid_ft) ? `${rw.len_ft}X${rw.wid_ft}FT` : "", rw.surface || ""].filter(Boolean).join(" ") });
      }
      if (I.kind === "int" && nav && pos) {
        const v = nav.nearest("vor", pos, 1)[0];
        if (v) { L.push({ band: "NEAREST VOR" }); L.push({ l: v.ident, lc: C.cyan, r: `${hdg3(wrap(v.brg_deg + 180))}°  ${nm(v.dist_nm)}` }); }
      }
      const fr = Array.isArray(I.freqs) ? I.freqs : [];
      if (fr.length) {
        L.push({ band: "FREQUENCIES" });
        fr.forEach((f, i) => { const on = !!cur && cur.field === "freq" && cur.sel === i; if (on) focus = L.length; L.push({ l: String(f.type || ""), r: freqTxt(f.mhz, f.nav ? 2 : 3), rc: f.nav ? C.green : C.cyan, curR: on }); });
      }
      const ap = Array.isArray(I.approaches) ? I.approaches : [];
      if (ap.length) { L.push({ band: "APPROACHES" }); for (const s of ap) L.push({ l: String(s) }); }
    }
    lines(ctx, P, P.y + 30, L, focus);
  }

  // nearest pages: the list on the right (the FMS cursor on a frequency or a waypoint), the map with the one chosen
  const NRST_EMPTY = { nrst_airspace: "NO AIRSPACES IN THE DATABASE", nrst_user: "NO USER WAYPOINTS" };
  function pageNrst(ctx, V, A, M, pg, map) {
    const N = pg.nrst || {}, list = Array.isArray(N.list) ? N.list : [], rows = Array.isArray(N.rows) ? N.rows : [], P = PNL;
    const sel = M.cursor && isNum(N.sel) ? N.sel : null, chosen = sel !== null ? rows[sel] : list[0];
    drawMap(ctx, MAPL, V, A, map, { mark: chosen ? wpPos(M, chosen.ident) : null });
    panel(ctx, P.x, P.y, P.w, P.h, String(pg.name || "NEAREST"));
    if (map.gpsPos === false) { text(ctx, "NO GPS POSITION", P.x + P.w / 2, P.y + 70, 16, C.amber, "center"); return; }
    if (!list.length) { text(ctx, NRST_EMPTY[pg.id] || "NONE", P.x + P.w / 2, P.y + 70, 14, C.white, "center", 700, P.w - 20); return; }
    const L = [];
    let k = 0, focus = 0;
    const foc = (on) => { if (on) focus = L.length; return on; };
    if (pg.id === "nrst_airports") {
      for (const a of list) {
        L.push({ l: a.ident, lc: C.cyan, px: 16, m: deg(a.brg_deg), r: nm(a.dist_nm) });
        const rw = a.rwy || {};
        L.push({ l: [rw.id ? `RWY ${rw.id}` : "", isNum(rw.len_ft) ? rw.len_ft + "FT" : "", rw.surface || ""].filter(Boolean).join(" "), lc: C.grey, px: 13, ind: 10, r: a.apr ? String(a.apr) : "", rc: C.grey });
        for (const f of a.freqs || []) { L.push({ l: String(f.type || ""), lc: C.white, ind: 10, r: freqTxt(f.mhz, 3), rc: C.cyan, curR: foc(sel === k) }); k++; }
      }
    } else if (pg.id === "nrst_vor") {
      for (const v of list) { L.push({ l: `${v.ident}  ${v.type || ""}`, lc: C.cyan, m: deg(v.brg_deg), r: nm(v.dist_nm) }); L.push({ l: "", r: freqTxt(v.mhz, 2), rc: C.green, curR: foc(sel === k) }); k++; }
    } else if (pg.id === "nrst_freq") {
      for (const f of list) { L.push({ l: `${f.ident} ${f.type || ""}`, m: nm(f.dist_nm), r: freqTxt(f.mhz, 3), rc: C.cyan, curR: foc(sel === k) }); k++; }
    } else {
      for (const w of list) { L.push({ l: String(w.ident), lc: C.cyan, curL: foc(sel === k), m: deg(w.brg_deg), r: nm(w.dist_nm) }); k++; }
    }
    lines(ctx, P, P.y + 30, L, focus);
  }

  // the active flight plan (FPL key, CRG p25-44): the map on the left, the plan with its cursor on the right
  function pageFpl(ctx, V, A, M, pg, map) {
    drawMap(ctx, MAPL, V, A, map);
    const F = M.fpl || {}, legs = Array.isArray(F.legs) ? F.legs : [], c = M.cursor && F.cursor ? F.cursor : null, P = PNL, g = A.nav && A.nav.gps;
    panel(ctx, P.x, P.y, P.w, P.h, "ACTIVE FLIGHT PLAN");
    let y = P.y + 36;
    const xi = P.x + 26, xd = P.x + 176, xs = P.x + 236, xa = P.x + P.w - 10;
    text(ctx, legs.length ? `${legs[0].ident} / ${legs[legs.length - 1].ident}` : "NO FLIGHT PLAN", P.x + P.w / 2, y, 14, C.white, "center", 700, P.w - 20);
    y += 20;
    if (F.approach) { text(ctx, `${F.approach.name || "APPROACH"} ${F.approach.apt || ""}${F.approach.trans ? " " + F.approach.trans : ""}`, P.x + 12, y, 13, C.white, "left", 700, P.w - 24); y += 18; }
    if (F.tempComp) { text(ctx, `TEMP COMP ${isNum(F.tempComp.temp_c) ? Math.round(F.tempComp.temp_c) : "--"}°C`, P.x + 12, y, 13, C.cyan); y += 18; }
    text(ctx, "DTK", xd, y, 12, C.grey, "right"); text(ctx, "DIS", xs, y, 12, C.grey, "right"); text(ctx, "ALT", xa, y, 12, C.grey, "right");
    y += 18;
    // a direct-to to a waypoint outside the plan: its own row on top, under the column names (ours, decision ق44)
    const dtoRow = F.dto && !legs.some((L) => L.active && L.ident === F.dto);
    if (dtoRow) {
      text(ctx, "D", P.x + 10, y + 1, 15, C.magenta); seg(ctx, P.x + 8, y + 1, P.x + 24, y + 1, C.magenta, 2); poly(ctx, [P.x + 27, y + 1, P.x + 20, y - 4, P.x + 20, y + 6], C.magenta, null);
      text(ctx, String(F.dto), xi + 6, y + 1, 16, C.magenta, "left", 700, 100);
      if (g && g.active === F.dto) { text(ctx, isNum(g.dtk) ? hdg3(g.dtk) + "°" : "", xd, y + 1, 15, C.magenta, "right"); text(ctx, disTxt(g.dis_nm), xs, y + 1, 15, C.magenta, "right"); }
      y += 22; seg(ctx, P.x + 6, y - 10, P.x + P.w - 6, y - 10, C.dim, 1);
    }
    y -= 4;
    const rows = legs.map((L, i) => ({ L, i }));
    if (c && F.ins) rows.splice(c.row, 0, { ins: F.ins });
    if (c && !F.ins && c.row >= legs.length) rows.push({ end: true });
    if (!rows.length) rows.push({ end: true });
    const max = Math.max(1, Math.floor((P.y + P.h - 30 - y) / ROW)), foc = c ? c.row : Math.max(0, num(F.active, 0));
    const first = clamp(foc - Math.floor(max / 2), 0, Math.max(0, rows.length - max));
    rows.slice(first, first + max).forEach((r, j) => {
      const yy = y + j * ROW + ROW / 2;
      if (r.ins) {
        if (r.ins.stage === "ident") editField(ctx, r.ins.text, xi, yy, 16, r.ins.charPos);
        else { field(ctx, String(r.ins.text || ""), xi, yy, 16, C.cyan, "left", true); text(ctx, "ENT TO INSERT", xa, yy, 11, C.grey, "right"); }
        return;
      }
      if (r.end) { field(ctx, "_____", xi, yy, 16, C.cyan, "left", !!c); return; }
      const L = r.L, k = r.i, act = !!L.active, col = act ? C.magenta : C.white;
      if (L.seg === "apr" && k > 0 && legs[k - 1].seg !== "apr") seg(ctx, P.x + 4, yy - ROW / 2, P.x + P.w - 4, yy - ROW / 2, C.dim, 1);
      if (act) poly(ctx, [P.x + 8, yy - 6, P.x + 18, yy, P.x + 8, yy + 6], C.magenta, null);
      field(ctx, String(L.ident) + (L.hold ? " H" : ""), xi, yy, 16, col, "left", !!c && c.row === k && c.col !== "alt", 92);
      text(ctx, isNum(L.dtk) ? hdg3(L.dtk) + "°" : "", xd, yy, 15, col, "right");
      text(ctx, disTxt(L.dis_nm), xs, yy, 15, col, "right");
      const onAlt = !!c && c.row === k && c.col === "alt";
      const tc = F.tempComp && Array.isArray(F.tempComp.alts) ? F.tempComp.alts[k] : null;
      const a = onAlt && isNum(F.altEdit) ? String(Math.round(F.altEdit)) : isNum(tc) ? String(tc) : isNum(L.alt_ft) ? String(Math.round(L.alt_ft)) : "_____";
      field(ctx, a, xa, yy, 15, L.designated || onAlt ? C.cyan : C.white, "right", onAlt, 64);
    });
    const tot = legs.length ? legs[legs.length - 1].cum_nm : null;
    if (isNum(tot)) { text(ctx, "TOTAL", P.x + 12, P.y + P.h - 14, 13, C.grey); text(ctx, nm(tot), xa, P.y + P.h - 14, 14, C.white, "right"); }
    if (c && F.pick && Array.isArray(F.pick.items)) {   // the waypoint list of the small knob (FPL / NRST / RECENT / USER)
      const pb = { x: P.x + 14, y: P.y + 60, w: P.w - 28, h: Math.min(P.h - 80, 34 + F.pick.items.length * 20 + 8) };
      panel(ctx, pb.x, pb.y, pb.w, pb.h, "WAYPOINTS");
      listRows(ctx, pb, pb.y + 28, F.pick.items.map((it, i) => [String(it.ident), C.white, i === F.pick.sel, String(it.src || ""), C.grey]), num(F.pick.sel));
    }
  }
  // the flight plan catalog (CRG p36-42): the stored plans, the one chosen and its waypoints, the editing cursor
  function pageCatalog(ctx, V, A, M, pg) {
    const K = pg.catalog || {}, plans = Array.isArray(K.plans) ? K.plans : [], sel = isNum(K.sel) ? K.sel : null, E = K.edit;
    const L1 = { x: B.x + 8, y: B.y + 6, w: 376, h: B.h - 12 }, R2 = { x: B.x + 392, y: B.y + 6, w: B.w - 400, h: B.h - 60 };
    panel(ctx, L1.x, L1.y, L1.w, L1.h, "FLIGHT PLAN CATALOG");
    const last = plans.reduce((m, p, i) => (p ? i : m), -1), n = Math.min(plans.length, Math.max(last + 2, (sel ?? 0) + 1, 1));
    const used = plans.filter(Boolean).length;
    text(ctx, `${used} STORED  ${Math.max(0, plans.length - used)} EMPTY`, L1.x + 12, L1.y + 36, 13, C.grey);
    const rows = [];
    for (let i = 0; i < n; i++) {
      const p = plans[i];
      rows.push({ l: `${String(i + 1).padStart(2, " ")}  ${p && p.length ? `${p[0]} / ${p[p.length - 1]}` : "EMPTY"}`, lc: p ? C.white : C.dim, curL: !!M.cursor && sel === i && !E, r: p ? `${p.length} WPT` : "", rc: C.grey });
    }
    lines(ctx, L1, L1.y + 50, rows, sel ?? 0);
    const p = sel !== null ? plans[sel] : null;
    panel(ctx, R2.x, R2.y, R2.w, R2.h, E ? `EDIT PLAN ${sel + 1}` : sel !== null ? `PLAN ${sel + 1}` : "PLAN");
    if (!p) { text(ctx, sel === null ? "PUSH FMS TO SELECT" : "EMPTY", R2.x + R2.w / 2, R2.y + 60, 15, C.grey, "center"); return; }
    const L = [];
    let focus = 0;
    p.forEach((id, i) => {
      if (E && E.row === i && E.text != null) { focus = L.length; L.push({ l: E.text, lc: C.cyan, curL: true, r: "INSERT" , rc: C.grey }); }
      const prev = i ? posOf(W, p[i - 1]) : null, here = posOf(W, id), bd = prev && here && nav ? nav.brgDist(prev, here) : null;
      const on = !!E && E.row === i && E.text == null;
      if (on) focus = L.length;
      L.push({ l: String(id), lc: C.white, curL: on, m: bd ? hdg3(bd.brg_deg) + "°" : "", r: bd ? nm(bd.dist_nm) : "" });
    });
    if (E && E.row >= p.length) { focus = L.length; L.push({ l: E.text != null ? E.text : "_____", lc: C.cyan, curL: true }); }
    lines(ctx, R2, R2.y + 32, L, focus);
  }

  // AUX group
  function pageTrip(ctx, V, A, M, pg, map) {
    drawMap(ctx, MAPL, V, A, map);
    const T = pg.trip || {}, P = PNL, cf = M.cursor ? T.cursor : null, man = T.mode === "MANUAL", inp = T.inputs || {};
    panel(ctx, P.x, P.y, P.w, P.h, "TRIP PLANNING");
    let y = P.y + 38;
    kv(ctx, P, y, "PAGE MODE", man ? "MANUAL" : "AUTOMATIC", C.white); y += ROW;
    sub(ctx, P, y, T.sub === "fpl" ? "FLIGHT PLAN LEG" : "WAYPOINTS"); y += ROW;
    if (T.sub === "fpl") {
      const legs = (M.fpl && M.fpl.legs) || [], Lg = legs[num(T.leg)], Lp = legs[num(T.leg) - 1];
      kv(ctx, P, y, "LEG", Lg ? `${Lp ? Lp.ident : "P.POS"} > ${Lg.ident}` : `${num(T.leg) + 1}`, C.cyan, cf === "leg"); y += ROW;
    } else {
      kv(ctx, P, y, "FROM", T.from || "_____", C.cyan, cf === "from"); y += ROW;
      kv(ctx, P, y, "TO", T.to || "_____", C.cyan, cf === "to"); y += ROW;
    }
    sub(ctx, P, y, man ? "INPUT DATA (MANUAL)" : "INPUT DATA (SENSORS)"); y += ROW;
    const ic = man ? C.cyan : C.white;
    kv(ctx, P, y, "GS", isNum(inp.gs) ? Math.round(inp.gs) + "KT" : "---KT", ic, cf === "gs"); y += ROW;
    kv(ctx, P, y, "FUEL FLOW", isNum(inp.ff) ? inp.ff.toFixed(1) + "GPH" : "--.-GPH", ic, cf === "ff"); y += ROW;
    kv(ctx, P, y, "FUEL ON BOARD", isNum(inp.fob) ? inp.fob.toFixed(1) + "GAL" : "--.-GAL", ic, cf === "fob"); y += ROW;
    sub(ctx, P, y, "TRIP DATA"); y += ROW;
    const rows = [["DTK", deg(T.dtk_deg)], ["DIS", nm(T.dis_nm)], ["ETE", hhmm(T.ete_s)], ["ETA", hhmm(T.eta_t)],
      ["FUEL REQ", isNum(T.fuel_req_gal) ? T.fuel_req_gal.toFixed(1) + "GAL" : "--.-GAL"], ["FUEL REM", isNum(T.fuel_rem_gal) ? T.fuel_rem_gal.toFixed(1) + "GAL" : "--.-GAL"],
      ["ENDURANCE", hhmm(T.endur_s)], ["RANGE", nm(T.range_nm)], ["EFFICIENCY", isNum(T.eff_nm_per_gal) ? T.eff_nm_per_gal.toFixed(1) + "NM/GAL" : "--.-NM/GAL"]];
    for (const [k, v] of rows) { if (y > P.y + P.h - 12) break; kv(ctx, P, y, k, v, k === "FUEL REM" && isNum(T.fuel_rem_gal) && T.fuel_rem_gal < 0 ? C.amber : C.white); y += ROW; }
  }
  const FULL = Object.freeze({ x: B.x + 40, y: B.y + 16, w: B.w - 80, h: B.h - 76 });
  function pageUtility(ctx, V, A, M, pg) {
    const U = pg.utility || {}, P = FULL, cf = M.cursor ? U.cursor : null;
    panel(ctx, P.x, P.y, P.w, P.h, "UTILITY");
    let y = P.y + 44;
    sub(ctx, P, y, "TIMERS"); y += 30;
    kv(ctx, P, y, "FLIGHT TIMER", hhmmss(U.flight_s)); y += 28;
    kv(ctx, P, y, "DEPARTURE TIME", hhmmss(U.dep_t)); y += 36;
    sub(ctx, P, y, "TRIP STATISTICS"); y += 30;
    kv(ctx, P, y, "ODOMETER", nm(U.odo_nm)); y += 28;
    kv(ctx, P, y, "TRIP", nm(U.trip_nm)); y += 40;
    field(ctx, "RESET TRIP?", P.x + P.w / 2 - 120, y, 16, C.white, "center", cf === "trip_reset");
    field(ctx, "RESET FLIGHT TIMER?", P.x + P.w / 2 + 110, y, 16, C.white, "center", cf === "flight_reset");
  }
  function pageGps(ctx, V, A, M, pg) {
    const G = pg.gps || {}, P = FULL, ok = G.solution === "3D NAV";
    panel(ctx, P.x, P.y, P.w, P.h, "GPS STATUS");
    let y = P.y + 50;
    kv(ctx, P, y, "SOLUTION", G.solution || "NO POSITION", ok ? C.green : C.amber); y += 32;
    kv(ctx, P, y, "POSITION", G.pos || "---", C.white); y += 32;
    kv(ctx, P, y, "GPS ALTITUDE", isNum(G.alt_ft) ? Math.round(G.alt_ft) + "FT" : "-----FT"); y += 32;
    kv(ctx, P, y, "GROUND SPEED", isNum(G.gs_kt) ? Math.round(G.gs_kt) + "KT" : "---KT"); y += 32;
    kv(ctx, P, y, "TRACK", deg(G.trk_deg)); y += 32;
    kv(ctx, P, y, "CDI SCALE", G.cdi_scale || "---", C.white);
  }
  function pageStatus(ctx, V, A, M, pg) {
    const S = pg.status || {}, P = FULL, lrus = Array.isArray(S.lrus) ? S.lrus : [];
    panel(ctx, P.x, P.y, P.w, P.h, "SYSTEM STATUS");
    const col = { x: P.x, y: P.y, w: P.w / 2 - 10, h: P.h }, y0 = P.y + 44;
    sub(ctx, col, y0, "LRU INFO");
    lrus.forEach((u, i) => {
      const y = y0 + 26 + i * 24;
      field(ctx, u.name, col.x + 14, y, 15, C.white, "left", u.name === S.lru);
      text(ctx, u.ok ? "OK" : "FAIL", col.x + col.w - 12, y, 15, u.ok ? C.green : C.amber, "right");
    });
    const d = { x: P.x + P.w / 2 + 10, y: P.y, w: P.w / 2 - 10, h: P.h };
    sub(ctx, d, y0, `DATABASE  ${S.db === "PFD" ? "PFD1" : "MFD1"}`);
    kv(ctx, d, y0 + 30, "NAVIGATION", "TRAINING WORLD", C.white, false, 14);
    kv(ctx, d, y0 + 56, "COVERAGE", "FICTIONAL", C.white, false, 14);
    kv(ctx, d, y0 + 82, "CHECKLIST FILE", M.chklist && M.chklist.available ? "READY" : "N/A", C.white, false, 14);
  }
  // power-up page (CRG p104, p153): our own words; no maker's picture; ENT or the right-hand softkey goes on
  function pagePowerUp(ctx, V, A, M) {
    const P = { x: B.x + 120, y: B.y + 110, w: B.w - 240, h: 300 };
    panel(ctx, P.x, P.y, P.w, P.h, "POWER-UP");
    text(ctx, "TRAINING AVIONICS", P.x + P.w / 2, P.y + 60, 22, C.white, "center");
    kv(ctx, P, P.y + 110, "NAVIGATION DATA", "TRAINING WORLD (FICTIONAL)", C.white, false, 15);
    kv(ctx, P, P.y + 140, "CHECKLIST FILE", M && M.chklist && M.chklist.available ? "READY" : "N/A", C.white, false, 15);
    text(ctx, "FOR TRAINING ONLY", P.x + P.w / 2, P.y + 190, 15, C.amber, "center");
    text(ctx, "PRESS ENT TO CONTINUE", P.x + P.w / 2, P.y + 250, 17, C.cyan, "center");
  }
  // checklists (CHKLIST, CRG p104-105): without a file (a free explorer, or the subscriber's texts not loaded) NO CHECKLIST FILE; with
  // one the GROUP and CHECKLIST fields (cyan, the cursor box on the field the large knob is on), then the items: a box each (a check mark
  // and green once checked), the line on the left and what to do on the right with dots between; the selected item is white text in a
  // white box (p104 step 5). Bottom left *CHECKLIST NOT FINISHED* in yellow or *Checklist Finished* in green (p105 step 7), bottom right
  // GO TO NEXT CHECKLIST? when the list has a next one (the cursor box once ENT put the cursor there). Layout and dots are ours.
  function pageChecklist(ctx, V, A, M) {
    const K = M.chklist || {}, P = FULL;
    panel(ctx, P.x, P.y, P.w, P.h, "CHECKLIST");
    if (!K.available) {
      text(ctx, "NO CHECKLIST FILE", P.x + P.w / 2, P.y + 90, 20, C.white, "center");
      text(ctx, "CHECKLISTS ARE NOT AVAILABLE", P.x + P.w / 2, P.y + 124, 15, C.grey, "center");
      return;
    }
    const G = (K.groups || [])[num(K.group)] || {}, list = (G.lists || [])[num(K.list)] || "";
    text(ctx, "GROUP", P.x + 14, P.y + 42, 13, C.grey, "left");
    field(ctx, String(G.name || ""), P.x + 120, P.y + 42, 16, C.cyan, "left", K.field === "group", P.w - 140);
    text(ctx, "CHECKLIST", P.x + 14, P.y + 66, 13, C.grey, "left");
    field(ctx, String(list), P.x + 120, P.y + 66, 16, C.cyan, "left", K.field === "list", P.w - 140);
    seg(ctx, P.x + 8, P.y + 80, P.x + P.w - 8, P.y + 80, C.winEdge, 1);
    const items = K.items || [], y0 = P.y + 88, foot = 34, max = Math.max(1, Math.floor((P.y + P.h - foot - y0) / ROW));
    const focus = K.field === "items" ? (K.goNext ? items.length - 1 : num(K.item)) : 0;
    const first = clamp(focus - Math.floor(max / 2), 0, Math.max(0, items.length - max));
    const xb = P.x + 14, xt = P.x + 36, xr = P.x + P.w - 14;
    items.slice(first, first + max).forEach((it, k) => {
      const i = first + k, y = y0 + k * ROW + ROW / 2, col = it.checked ? C.green : C.white;
      box(ctx, xb, y - 6, 12, 12, null, col, 1.5, 1);
      if (it.checked) { seg(ctx, xb + 2, y, xb + 5, y + 4, C.green, 2); seg(ctx, xb + 5, y + 4, xb + 11, y - 5, C.green, 2); }
      const act = String(it.action || ""), aw = act ? textW(ctx, act, 15) : 0, tw = textW(ctx, String(it.text || ""), 15);
      text(ctx, String(it.text || ""), xt, y, 15, col, "left", 700, xr - xt - aw - 24);
      if (act) {
        text(ctx, act, xr, y, 15, col, "right", 700, Math.max(80, xr - xt - tw - 24));
        const dots = Math.floor((xr - aw - 8 - (xt + tw + 8)) / textW(ctx, ".", 15));
        if (dots > 2) text(ctx, ".".repeat(Math.min(dots, 120)), xt + tw + 6, y, 15, C.grey, "left", 700, xr - aw - xt - tw - 12);
      }
      if (K.field === "items" && !K.goNext && i === num(K.item)) box(ctx, xt - 4, y - ROW / 2 + 1, xr - xt + 8, ROW - 2, null, C.white, 1.5, 2);
    });
    if (first > 0) poly(ctx, [xr, y0 - 2, xr - 6, y0 + 6, xr + 6, y0 + 6], C.white, null);
    if (first + max < items.length) { const y = y0 + max * ROW; poly(ctx, [xr, y + 4, xr - 6, y - 4, xr + 6, y - 4], C.white, null); }
    const yf = P.y + P.h - foot / 2;
    text(ctx, K.finished ? "*Checklist Finished*" : "*CHECKLIST NOT FINISHED*", P.x + 14, yf, 15, K.finished ? C.green : C.yellow, "left");
    if (K.hasNext) field(ctx, "GO TO NEXT CHECKLIST?", xr, yf, 15, C.white, "right", !!K.goNext);
  }
  const PAGES = {
    nav_map: pageNavMap, traffic_map: pageTraffic, terrain: pageTerrain,
    airport_info: pageInfo, int_info: pageInfo, vor_info: pageInfo, user_wpt: pageInfo,
    trip_planning: pageTrip, utility: pageUtility, gps_status: pageGps, system_status: pageStatus,
    nrst_airports: pageNrst, nrst_int: pageNrst, nrst_vor: pageNrst, nrst_user: pageNrst, nrst_freq: pageNrst, nrst_airspace: pageNrst,
    fpl_active: pageFpl, fpl_catalog: pageCatalog, power_up: pagePowerUp, checklist: pageChecklist,
  };
  const MAP_PAGES = new Set(["nav_map", "traffic_map", "terrain", "airport_info", "int_info", "vor_info", "user_wpt", "trip_planning", "nrst_airports", "nrst_int", "nrst_vor", "nrst_user", "nrst_freq", "nrst_airspace", "fpl_active"]);

  // ------------------------------------------------------------------------------------------------ frame
  function drawTitle(ctx, pg) {
    ctx.fillStyle = "#23272e"; ctx.fillRect(X0, TOP_H, X1 - X0, TITLE_H);
    const t = GROUP_PAGES.has(pg.group) ? `${pg.group} - ${pg.name}` : String(pg.name || "");
    text(ctx, t, X0 + (X1 - X0) / 2, TOP_H + 13, 16, C.white, "center", 700, X1 - X0 - 20);
  }
  // the page group indicator (lower right; CRG p149 "page group"): the large knob's groups with the one shown in cyan,
  // and one box per page of the group (the small knob's stops) with the page shown filled
  // (groupBox: its place, also the navigation map's keep-out for labels)
  function groupBox(ctx, pg, bottom = SOFT_Y) {
    const pages = Array.isArray(pg.groupPages) ? pg.groupPages : null;
    const groups = pg.group === "FPL" ? ["FPL"] : Array.isArray(pg.groups) && pg.groups.includes(pg.group) ? pg.groups : null;
    if (!pages || !groups) return null;
    const px = 13, gap = 12, ws = groups.map((g) => textW(ctx, g, px)), wl = ws.reduce((a, b) => a + b, 0) + gap * (groups.length - 1);
    const bw = 13, bg = 5, wb = pages.length * bw + (pages.length - 1) * bg, w = Math.max(wl, wb) + 20, h = 42;
    return { x: X1 - 8 - w, y: bottom - 6 - h, w, h, pages, groups, px, gap, ws, bw, bg, wb };
  }
  function drawGroupIndicator(ctx, pg, bottom = SOFT_Y) {
    const G = groupBox(ctx, pg, bottom);
    if (!G) return;
    const { x, y, w, h, pages, groups, px, gap, ws, bw, bg, wb } = G;
    box(ctx, x, y, w, h, "rgba(0,0,0,0.88)", C.winEdge, 1, 3);
    let gx = x + 10, ac = x + w / 2;
    groups.forEach((g, i) => { const on = g === pg.group; text(ctx, g, gx, y + h - 11, px, on ? C.cyan : C.grey); if (on) ac = gx + ws[i] / 2; gx += ws[i] + gap; });
    const bx0 = clamp(ac - wb / 2, x + 6, x + w - 6 - wb);
    pages.forEach((p, i) => { const bx = bx0 + i * (bw + bg), on = i === num(pg.index); box(ctx, bx, y + 7, bw, 9, on ? C.cyan : null, on ? C.cyan : C.grey, 1.2, 1); });
  }
  function mark(map) {
    return (it) => {
      const a = String((it && it.action) || "");
      if (a.startsWith("map:orient:")) return map.orient === a.slice(11) ? "ON" : "";
      if (a === "map:setup:topo") return map.topo ? "ON" : "OFF";
      if (a === "map:setup:terrain") return map.terrain ? "ON" : "OFF";
      if (a === "map:setup:traffic") return map.traffic && map.traffic !== "off" ? "ON" : "OFF";
      return "";
    };
  }
  function drawMfdWindows(ctx, A, M, map) {
    const w = M.window;
    if (w) drawWindowSet(ctx, { ...WINB, h: WIN_H[w.kind] || 240 }, { window: w }, A, null, true);
    if (M.menu || M.confirm) drawWindowSet(ctx, WINB, { menu: M.menu, confirm: M.confirm }, A, mark(map), true);
    const n = noticeText(M.notice);
    if (n) { const b = NOTICE; box(ctx, b.x, b.y, b.w, b.h, C.black, C.amber, 1.5, 2); text(ctx, n, b.x + b.w / 2, b.y + b.h / 2, 15, C.amber, "center", 700, b.w - 16); }
  }

  function draw(ctx, V, now) {
    const A = V.A, M = (A.live && A.mfd) || {};
    const pg = (A.live && M.page) || { id: "nav_map", group: "MAP", name: "NAVIGATION MAP" };
    const map = mapOf(V);
    ctx.save(); ctx.beginPath(); ctx.rect(X0, TOP_H, X1 - X0, SOFT_Y - TOP_H); ctx.clip();
    ctx.fillStyle = C.map; ctx.fillRect(B.x, B.y, B.w, B.h);
    (PAGES[pg.id] || pageNavMap)(ctx, V, A, M, pg, map, now);
    drawTitle(ctx, pg);
    // with the profile view on the navigation map the indicator sits above the profile, not over its far end
    const prof = (PAGES[pg.id] || pageNavMap) === pageNavMap && !!map.profile && A.live;
    drawGroupIndicator(ctx, pg, prof ? SOFT_Y - PROFILE_H : SOFT_Y);
    if (A.live) drawMfdWindows(ctx, A, M, map);
    restore(ctx);
  }
  // what the page area depends on: the avionics' MFD state, and our position at the resolution of the map (a few
  // pixels), heading and altitude when they show (terrain colours, the profile)
  function sig(V) {
    const A = V.A;
    if (!A.live) return `L|${q(V.map.x_m, 2)},${q(V.map.z_m, 2)},${q(V.hdg, 1)},${autoRange(V)}`;
    const M = A.mfd || {}, map = M.map || {}, pg = M.page || {}, mpp = (Math.max(0.05, num(map.range_nm, 10)) * M_PER_NM) / 300;
    const onMap = MAP_PAGES.has(pg.id), hz = !!map.terrain || !!map.profile || pg.id === "terrain";
    const pos = onMap ? `${q(V.map.x_m, mpp * 1.5)},${q(V.map.z_m, mpp * 1.5)},${q(V.hdg, 0.5)}` : "";
    const alt = onMap && hz ? `${q(V.alt, 10)},${q(V.trk, 1)},${q(V.vs, 50)},${q(V.gs, 2)},${JSON.stringify(A.pfd && A.pfd.altSel ? A.pfd.altSel.ft : null)}` : "";
    return JSON.stringify([M.phase, pg, map, M.fpl, M.window, M.menu, M.confirm, M.notice, M.cursor, M.level, pg.id === "checklist" ? M.chklist : null, onMap ? M.traffic : null, M.users]) + `|${pos}|${alt}`;
  }
  return { draw, sig };
}
