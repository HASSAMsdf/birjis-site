// Navigation over the fictional world of data/world.json (Node + browser): flat-earth geometry in
// nautical miles, VOR / localizer / glideslope / marker / DME receivers, the GPS flight plan with
// leg guidance, procedures (approach, vectors to final, missed approach), nearest lists and VNAV.
// Contract: the "sim/nav.js" section of docs/flight-contract.md (Phase 3b).
// Pure: no DOM, no three.js, no JSON import, no Math.random, no Date.now. The caller passes the
// parsed world.json and the receiver constants; the only state is the flight plan and its guidance
// (serialize()/restore() give it as plain JSON), and the same inputs always give the same outputs.
//
// const nav = createNav(worldJson, navCfg)
//   navCfg = the av_nav block of data/avionics.json: { cdi_fs_enr_nm, ... } or { av_nav: {...} } or rows
//   [{ id: "av_nav.cdi_fs_enr_nm", value }, ...]. A missing name takes NAV_DEFAULTS below: those defaults
//   exist only so that the module and its tests run alone; the game passes the data file's values.
//
// Frames and signs (all functions):
// - World frame metres: x east, z south. Positions: [x, z], { x, z } or { x_m, z_m } (an alt_ft field
//   in the object is used when no altitude argument is given). Headings and bearings: degrees true
//   (= magnetic, magvar 0), clockwise from north, in [0, 360).
// - Lateral deviation: dots > 0 = the course is to the RIGHT (needle right, "fly right"); xtk_nm > 0 =
//   the aircraft is RIGHT of the course. Vertical: gs_dots / gp dots > 0 = the path is ABOVE the
//   aircraft (diamond up, "fly up"). Dots are clamped to +-cdi_dots_full (the HSI shows two dots a side).
//
// Behaviour taken from the sources (cited) and the closest logical behaviour where they say nothing
// (marked "not stated"):
// - OBS mode holds the TO waypoint and flies the selected course to/from it; sequencing stops (CRG p1).
// - Direct-to: identifier, optional course to the waypoint, optional VNAV altitude and offset (CRG p23-24);
//   cancel = resume the flight plan on the closest leg (CRG p24). A direct-to to a waypoint of the plan
//   keeps the plan and sequences on after it (not stated).
// - Insert puts the new waypoint before the highlighted one (CRG p37); Activate Leg (CRG p25); Invert
//   (CRG p41): procedures are removed from the inverted plan (not stated).
// - Approach: LOAD adds it to the plan, ACTIVATE activates its first leg (CRG p49-50); VECTORS makes
//   the final course the active leg (CRG p49-50); ACTIVATE MISSED APPROACH (CRG p50).
// - At the missed approach point the GPS suspends (SUSP) and keeps guiding along the extended final
//   course; un-suspending flies the missed approach (IM 4-44/4-45). At the missed approach holding
//   fix it suspends again and guides on the inbound course only (IM 4-42/4-43).
// - ILS: within about 0.5 nm of the final course the HSI source may switch from GPS to NAV1 (IM 4-44):
//   gps().ils_capture says when that condition holds; the avionics owns the switch.
// - VNAV uses designated altitudes only; approach altitudes are designated automatically outside the
//   FAF (CRG p25-26); the path is computed with ground speed and distance (CRG p26); "Vertical track"
//   one minute before top of descent (CRG voice alerts) = event "tod_1min".
// - Not stated: the CDI full scale of each phase (navCfg), TERM within term_radius_nm of the departure
//   or destination airport, APR from apr_faf_nm before the FAF (instant switch, no ramp), turn
//   anticipation from a standard-rate turn, the nearest-airport "best runway" = the longest one, the
//   radio horizon (d nm = 1.23 * sqrt(h ft), physics) and marker reception inside a cone.

const NM = 1852;
const FT = 0.3048;
const FT_PER_NM = NM / FT;
const D2R = Math.PI / 180;
const HORIZON_K = 1.23;     // radio horizon, nm per sqrt(ft) (4/3-earth approximation: physics, not the aircraft)
const VTF_EXT_NM = 10;      // drawing length of the vectors-to-final leg before the FAF (geometry only)
const HOLD_EXT_NM = 5;      // same for the inbound course of a hold
const TA_MAX_DEG = 120;     // turn anticipation is computed for course changes up to this

// Defaults for the receiver/display constants (data/avionics.json "av_nav" wins). Not in the CRG or IM.
export const NAV_DEFAULTS = Object.freeze({
  cdi_fs_enr_nm: 2.0,       // GPS CDI full scale, en route
  cdi_fs_term_nm: 1.0,      // terminal
  cdi_fs_apr_nm: 0.3,       // approach
  vor_dev_deg_per_dot: 5,   // VOR: degrees per dot
  loc_dev_deg_full: 2.5,    // localizer: degrees at full scale
  gs_dev_deg_full: 0.7,     // glideslope / glidepath: degrees at full scale
  marker_cone_deg: 40,      // marker beacon: half angle of the reception cone above the beacon
  vor_range_nm: 40,         // used when a VOR has no range_nm in world.json
  ils_range_nm: 18,         // used when an ILS has no range_nm in world.json
  // optional names in the same block (same rule):
  cdi_dots_full: 2,         // dots each side of the HSI deviation scale
  term_radius_nm: 30,       // TERM within this of the departure or destination airport
  apr_faf_nm: 2,            // APR from this distance before the final approach fix
  ils_capture_nm: 0.5,      // IM 4-44 "approximately 0.5 nm"
  vnav_fpa_deg: 3,          // VNAV descent path angle
  seq_turn_rate_dps: 3,     // turn anticipation: turn rate assumed for fly-by waypoints
});

// ------------------------------------------------------------------------------------------------ helpers
const wrap360 = (a) => ((a % 360) + 360) % 360;
const wrap180 = (a) => { const w = wrap360(a); return w > 180 ? w - 360 : w; };
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const deep = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const unit = (h) => [Math.sin(h * D2R), -Math.cos(h * D2R)];
const distM = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function bearing(a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  if (dx === 0 && dz === 0) return 0;
  return wrap360(Math.atan2(dx, -dz) / D2R);
}
const along = (p, h, m) => { const u = unit(h); return [p[0] + u[0] * m, p[1] + u[1] * m]; };
function deepFreeze(o) {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

function xz(p) {
  if (Array.isArray(p) && isNum(p[0]) && isNum(p[1])) return [p[0], p[1]];
  if (p && typeof p === "object") {
    if (isNum(p.x) && isNum(p.z)) return [p.x, p.z];
    if (isNum(p.x_m) && isNum(p.z_m)) return [p.x_m, p.z_m];
    if (Array.isArray(p.pos)) return xz(p.pos);
  }
  throw new Error(`nav: not a position: ${JSON.stringify(p)}`);
}
function altOf(p, alt) {
  if (isNum(alt)) return alt;
  if (p && typeof p === "object" && !Array.isArray(p)) {
    if (isNum(p.alt_ft)) return p.alt_ft;
    if (isNum(p.alt)) return p.alt;
  }
  return null;
}

function normCfg(c) {
  const o = {};
  const take = (k, v) => {
    const key = String(k).startsWith("av_nav.") ? String(k).slice(7) : String(k);
    const val = v && typeof v === "object" && !Array.isArray(v) && "value" in v ? v.value : v;
    if (isNum(val)) o[key] = val;
  };
  const rows = (arr) => { for (const r of arr) if (r && typeof r.id === "string") take(r.id, r.value); };
  if (Array.isArray(c)) rows(c);
  else if (c && typeof c === "object") {
    const src = c.av_nav !== undefined ? c.av_nav : c;
    if (Array.isArray(src)) rows(src);
    else if (src && typeof src === "object") for (const [k, v] of Object.entries(src)) take(k, v);
  }
  const cfg = { ...NAV_DEFAULTS };
  for (const k of Object.keys(NAV_DEFAULTS)) if (isNum(o[k]) && o[k] > 0) cfg[k] = o[k];
  return Object.freeze(cfg);
}

// Lat/lon of the fictional frame: 1 nm = 1 minute of arc on both axes.
function fmtDM(minutes, posH, negH, degDigits) {
  const h = minutes < 0 ? negH : posH;
  const a = Math.abs(minutes);
  let d = Math.floor(a / 60);
  let m = Math.round((a - d * 60) * 100) / 100;
  if (m >= 60) { d += 1; m = 0; }
  return `${h}${String(d).padStart(degDigits, "0")}°${m.toFixed(2).padStart(5, "0")}'`;
}

const RWY_RE = /^RW(\d{2}[LCR]?)$/;

// ------------------------------------------------------------------------------------------------ world checks
function checkWorld(W) {
  const errs = [];
  const seen = new Map();
  const add = (ident, what) => {
    if (typeof ident !== "string" || !ident) { errs.push(`${what}: no ident`); return; }
    if (seen.has(ident)) errs.push(`ident ${ident} used twice (${seen.get(ident)}, ${what})`);
    seen.set(ident, what);
  };
  if (!Array.isArray(W.airports)) errs.push("airports missing");
  if (!Array.isArray(W.navaids)) errs.push("navaids missing");
  if (!Array.isArray(W.intersections)) errs.push("intersections missing");
  for (const a of W.airports || []) {
    add(a.ident, "airport");
    try { xz(a.pos); } catch { errs.push(`${a.ident}: pos`); }
    for (const r of a.runways || []) for (const e of r.ends || []) { try { xz(e.thr); } catch { errs.push(`${a.ident} ${e.id}: thr`); } }
  }
  for (const n of W.navaids || []) {
    add(n.ident, "navaid");
    if (!["VOR", "VOR/DME", "ILS"].includes(n.type)) errs.push(`${n.ident}: navaid type ${n.type} not supported`);
    if (!isNum(n.mhz)) errs.push(`${n.ident}: mhz`);
  }
  for (const i of W.intersections || []) add(i.ident, "intersection");
  for (const u of W.user_waypoints || []) add(u.ident, "user waypoint");
  return { errs, seen };
}

// ================================================================================================== createNav
export function createNav(world, navCfg) {
  if (!world || typeof world !== "object") throw new Error("nav: createNav(world) needs the parsed data/world.json");
  const W = deepFreeze(deep(world));
  const cfg = normCfg(navCfg);
  const FULL = cfg.cdi_dots_full;
  const { errs } = checkWorld(W);

  // ---- index ----
  const idx = new Map();
  const aptBy = new Map();
  for (const a of W.airports) {
    aptBy.set(a.ident, a);
    idx.set(a.ident, { ident: a.ident, kind: "apt", pos: xz(a.pos), name_en: a.name_en, name_ar: a.name_ar, elev_ft: a.elev_ft, ref: a });
  }
  for (const n of W.navaids) {
    idx.set(n.ident, {
      ident: n.ident, kind: n.type === "ILS" ? "ils" : "vor", type: n.type, pos: xz(n.pos), mhz: n.mhz,
      name_en: n.name_en, name_ar: n.name_ar, elev_ft: n.elev_ft, ref: n,
    });
  }
  for (const i of W.intersections) idx.set(i.ident, { ident: i.ident, kind: "int", pos: xz(i.pos), ref: i });
  for (const u of W.user_waypoints || []) idx.set(u.ident, { ident: u.ident, kind: "usr", pos: xz(u.pos), ref: u });

  function runwayEnd(aptIdent, rwy) {
    const a = aptBy.get(String(aptIdent || "").toUpperCase());
    if (!a) return null;
    const id = String(rwy).replace(/^RW/, "");
    for (const r of a.runways || []) {
      const i = (r.ends || []).findIndex((e) => e.id === id);
      if (i >= 0) {
        const e = r.ends[i];
        return { ident: "RW" + e.id, kind: "rwy", apt: a.ident, id: e.id, pos: xz(e.thr), hdg: e.hdg, elev_ft: isNum(e.elev_ft) ? e.elev_ft : a.elev_ft, len_ft: r.len_ft, wid_ft: r.wid_ft, ref: e };
      }
    }
    return null;
  }

  function find(ident, aptCtx) {
    if (typeof ident !== "string") return null;
    const id = ident.trim().toUpperCase();
    const m = RWY_RE.exec(id);
    if (m) {
      if (aptCtx) return runwayEnd(aptCtx, m[1]);
      const hits = W.airports.map((a) => runwayEnd(a.ident, m[1])).filter(Boolean);
      return hits.length === 1 ? hits[0] : null;
    }
    return idx.get(id) || null;
  }
  const resolve = (fix, apt) => find(fix, apt);

  // procedures: every fix must resolve (fail loudly on a broken world)
  for (const a of W.airports) {
    const pr = a.procedures || {};
    for (const k of ["approaches", "departures", "arrivals"]) if (!Array.isArray(pr[k])) errs.push(`${a.ident}: procedures.${k} must be an array`);
    for (const ap of pr.approaches || []) {
      const all = [...(ap.legs || []), ...(ap.missed || []), ...((ap.transitions || []).flatMap((t) => t.legs || []))];
      for (const l of all) if (!resolve(l.fix, a.ident)) errs.push(`${a.ident} ${ap.name}: fix ${l.fix} unknown`);
      const core = (ap.legs || []).map((l) => l.fix);
      if (!core.includes(ap.faf)) errs.push(`${a.ident} ${ap.name}: FAF ${ap.faf} not in legs`);
      if (!core.includes(ap.map)) errs.push(`${a.ident} ${ap.name}: MAP ${ap.map} not in legs`);
      if (!isNum(ap.final_crs)) errs.push(`${a.ident} ${ap.name}: final_crs`);
      if (ap.hold && (!ap.missed || !ap.missed.length || ap.missed[ap.missed.length - 1].fix !== ap.hold.fix)) errs.push(`${a.ident} ${ap.name}: hold fix must be the last missed approach fix`);
      if (ap.nav) { const n = idx.get(ap.nav); if (!n || n.kind !== "ils") errs.push(`${a.ident} ${ap.name}: nav ${ap.nav} is not an ILS`); }
    }
  }
  if (errs.length) throw new Error("nav: world.json: " + errs.join("; "));

  // ---------------------------------------------------------------------------------------------- geometry
  function toPos(a) {
    if (typeof a === "string") { const f = find(a); if (!f) throw new Error(`nav: unknown ident ${a}`); return f.pos; }
    return xz(a);
  }
  function brgDist(a, b) {
    const A = toPos(a);
    const B = toPos(b);
    return { brg_deg: bearing(A, B), dist_nm: distM(A, B) / NM };
  }
  function latlon(x, z) {
    const p = isNum(x) && isNum(z) ? [x, z] : xz(x);
    const latMin = -p[1] / NM;
    const lonMin = p[0] / NM;
    return { lat: latMin / 60 || 0, lon: lonMin / 60 || 0, text: `${fmtDM(latMin, "N", "S", 2)} ${fmtDM(lonMin, "E", "W", 3)}` };
  }
  const fromLatLon = (lat, lon) => ({ x: lon * 60 * NM, z: -lat * 60 * NM });

  // Terrain elevation (ft MSL): world.terrain is the data, this is the one implementation.
  const TER = W.terrain || {};
  function terrainAt(x, z) {
    const p = isNum(x) && isNum(z) ? [x, z] : xz(x);
    let e = isNum(TER.base_ft) ? TER.base_ft : 0;
    for (const h of TER.hills || []) {
      const d = Math.hypot(p[0] - h.x, p[1] - h.z);
      if (d < h.r_m) e += h.h_ft * 0.5 * (1 + Math.cos(Math.PI * d / h.r_m));
    }
    const blend = isNum(TER.blend_m) ? TER.blend_m : 0;
    for (const a of W.airports) {
      const r = isNum(a.flat_r_m) ? a.flat_r_m : 0;
      const d = distM(p, xz(a.pos));
      if (d <= r) return a.elev_ft;
      if (blend > 0 && d < r + blend) {
        const t = (d - r) / blend;
        const w = t * t * (3 - 2 * t);
        e = a.elev_ft * (1 - w) + e * w;
      }
    }
    return e;
  }

  // ---------------------------------------------------------------------------------------------- lists
  function approachesOf(aptIdent) {
    const a = aptBy.get(String(aptIdent || "").toUpperCase());
    if (!a) return [];
    return (a.procedures.approaches || []).map((ap) => ({
      name: ap.name, type: ap.type, rwy: ap.rwy, nav: ap.nav || null, final_crs: ap.final_crs, faf: ap.faf, map: ap.map,
      minimums: ap.minimums || null, minimums_ft: isNum(ap.minimums_ft) ? ap.minimums_ft : null,
      transitions: (ap.transitions || []).map((t) => t.name),
    }));
  }
  const departuresOf = (aptIdent) => deep((aptBy.get(String(aptIdent || "").toUpperCase()) || { procedures: {} }).procedures.departures || []);
  const arrivalsOf = (aptIdent) => deep((aptBy.get(String(aptIdent || "").toUpperCase()) || { procedures: {} }).procedures.arrivals || []);

  function bestRunway(a) {
    let best = null;
    for (const r of a.runways || []) if (!best || r.len_ft > best.len_ft || (r.len_ft === best.len_ft && r.id < best.id)) best = r;
    return best ? { id: best.id, len_ft: best.len_ft, wid_ft: best.wid_ft, surface: best.surface || null } : null;
  }
  function bestApproach(a) {
    const types = (a.procedures.approaches || []).map((x) => x.type);
    return types.includes("ILS") ? "ILS" : types.includes("RNAV") ? "RNAV" : types[0] || "VFR";
  }
  const FREQ_ORDER = ["ATIS", "AWOS", "GND", "TWR", "CTAF", "APP"];
  function nearest(kind, pos, n) {
    const p = xz(pos);
    const k = String(kind || "").toLowerCase();
    const lim = isNum(n) && n >= 0 ? Math.floor(n) : Infinity;
    const geo = (q) => ({ brg_deg: bearing(p, q), dist_nm: distM(p, q) / NM });
    const byDist = (a, b) => a.dist_nm - b.dist_nm || (a.ident < b.ident ? -1 : a.ident > b.ident ? 1 : 0);
    let list;
    if (k === "apt" || k === "airport" || k === "airports") {
      list = W.airports.map((a) => ({
        ident: a.ident, kind: "apt", name_ar: a.name_ar, name_en: a.name_en, pos: xz(a.pos), ...geo(xz(a.pos)),
        elev_ft: a.elev_ft, rwy: bestRunway(a), apr: bestApproach(a), towered: !!a.towered, freqs: deep(a.freqs || []),
      })).sort(byDist);
    } else if (k === "vor") {
      list = W.navaids.filter((x) => x.type !== "ILS").map((x) => ({
        ident: x.ident, kind: "vor", type: x.type, name_en: x.name_en, name_ar: x.name_ar, mhz: x.mhz, pos: xz(x.pos), ...geo(xz(x.pos)),
      })).sort(byDist);
    } else if (k === "int" || k === "intersection" || k === "intersections") {
      list = W.intersections.map((x) => ({ ident: x.ident, kind: "int", pos: xz(x.pos), ...geo(xz(x.pos)) })).sort(byDist);
    } else if (k === "freq" || k === "frequency" || k === "frequencies") {
      list = [];
      for (const a of W.airports) {
        const g = geo(xz(a.pos));
        for (const f of a.freqs || []) list.push({ ident: a.ident, apt: a.ident, type: f.type, mhz: f.mhz, name_en: f.name_en || "", name_ar: f.name_ar || "", ...g });
      }
      list.sort((a, b) => byDist(a, b) || FREQ_ORDER.indexOf(a.type) - FREQ_ORDER.indexOf(b.type) || a.mhz - b.mhz);
    } else throw new Error(`nav: nearest kind "${kind}" (apt, vor, int, freq)`);
    return list.slice(0, lim);
  }

  // ---------------------------------------------------------------------------------------------- receivers
  function station(navaid, kinds) {
    const st = typeof navaid === "string" ? (idx.get(navaid.toUpperCase()) || {}).ref : navaid && navaid.ref ? navaid.ref : navaid;
    if (!st || !st.type || !kinds.includes(st.type === "ILS" ? "ils" : "vor")) return null;
    return st;
  }
  // Reception: within the station's service range and above the radio horizon (height above the station).
  function heard(st, p, alt, rangeNm, from) {
    const d = distM(xz(from || st.pos), p) / NM;
    if (d > rangeNm) return false;
    if (alt == null) return true;
    const hAc = Math.max(0, alt - (isNum(st.elev_ft) ? st.elev_ft : 0));
    const hSt = isNum(st.ant_ft) ? st.ant_ft : 0;
    return d <= HORIZON_K * (Math.sqrt(hAc) + Math.sqrt(hSt));
  }
  function slantNm(fromPos, elevFt, p, alt) {
    const h = distM(fromPos, p) / NM;
    if (alt == null) return h;
    return Math.hypot(h, (alt - elevFt) / FT_PER_NM);
  }

  function vorDev(radial, obs) {
    const o = wrap360(obs);
    const diff = wrap180(radial - o);
    let toFrom;
    let dev;
    if (Math.abs(diff) <= 90) { toFrom = "FROM"; dev = -diff; } else { toFrom = "TO"; dev = wrap180(radial - (o + 180)); }
    return { toFrom, dev_deg: dev, dots: clamp(dev / cfg.vor_dev_deg_per_dot, -FULL, FULL) };
  }
  function vor(navaid, pos, alt, obs) {
    const st = station(navaid, ["vor"]);
    if (!st) return null;
    const p = xz(pos);
    const a = altOf(pos, alt);
    const sp = xz(st.pos);
    const range = isNum(st.range_nm) ? st.range_nm : cfg.vor_range_nm;
    const inRange = heard(st, p, a, range);
    const radial = bearing(sp, p);
    const dme = st.dme && inRange ? slantNm(xz(st.dme_pos || st.pos), st.elev_ft || 0, p, a) : null;
    const res = {
      ident: st.ident, type: st.type, mhz: st.mhz, inRange, radial_from: radial, bearing_to: wrap360(radial + 180),
      dist_nm: distM(sp, p) / NM, dme_nm: dme, obs: null, toFrom: null, dev_deg: null, dots: null,
      dev_dots: (o) => (inRange && isNum(o) ? vorDev(radial, o).dots : null),
      to_from: (o) => (inRange && isNum(o) ? vorDev(radial, o).toFrom : null),
    };
    if (inRange && isNum(obs)) Object.assign(res, { obs: wrap360(obs) }, vorDev(radial, obs));
    return res;
  }

  function markerAt(pos, alt) {
    const p = xz(pos);
    const a = altOf(pos, alt);
    if (a == null) return null;
    const k = Math.tan(cfg.marker_cone_deg * D2R);
    let best = null;
    let bestD = Infinity;
    for (const n of W.navaids) {
      for (const m of n.markers || []) {
        const mp = xz(m.pos);
        const h = (a - terrainAt(mp[0], mp[1])) * FT;
        const d = distM(mp, p);
        if (h > 0 && d <= h * k && d < bestD) { best = m.type; bestD = d; }
      }
    }
    return best;
  }

  function loc(ils, pos, alt) {
    const st = station(ils, ["ils"]);
    if (!st) return null;
    const p = xz(pos);
    const a = altOf(pos, alt);
    const sp = xz(st.pos);
    const u = unit(st.crs);
    const r = unit(st.crs + 90);
    const v = [p[0] - sp[0], p[1] - sp[1]];
    const behind = -(v[0] * u[0] + v[1] * u[1]);           // > 0 on the approach (front course) side
    const lat = v[0] * r[0] + v[1] * r[1];                 // > 0 right of the inbound course
    const front = behind > 0;
    const ang = Math.atan2(lat, Math.abs(behind)) / D2R;   // lateral angle seen from the antenna
    const range = isNum(st.range_nm) ? st.range_nm : cfg.ils_range_nm;
    const sector = isNum(st.sector_deg) ? st.sector_deg : 35;
    const inRange = Math.abs(ang) <= sector && heard(st, p, a, range);
    const dev = -ang;
    const out = {
      ident: st.ident, mhz: st.mhz, crs: st.crs, inRange, back: inRange && !front,
      dev_deg: inRange ? dev : null, dev_dots: inRange ? clamp(dev * FULL / cfg.loc_dev_deg_full, -FULL, FULL) : null,
      gs_dev_deg: null, gs_dots: null, gsValid: false, markers: markerAt(p, a), dme: null, dist_thr_nm: null,
    };
    const rw = runwayEnd(st.apt, st.rwy);
    if (rw) out.dist_thr_nm = Math.max(0, (rw.pos[0] - p[0]) * u[0] + (rw.pos[1] - p[1]) * u[1]) / NM;
    const g = st.gs;
    if (g && a != null && inRange && front) {
      const gp = xz(g.gpi);
      const dG = (gp[0] - p[0]) * u[0] + (gp[1] - p[1]) * u[1];   // m to the glide path origin, along the course
      const gRange = isNum(g.range_nm) ? g.range_nm : 10;
      const gSector = isNum(g.sector_deg) ? g.sector_deg : 8;
      const cov = Array.isArray(g.cover_frac) ? g.cover_frac : [0, 1.75];
      if (dG > 0) {
        const angV = Math.atan2(a - g.elev_ft, dG / FT) / D2R;
        const ok = dG / NM <= gRange && Math.abs(ang) <= gSector && angV >= cov[0] * g.angle_deg && angV <= cov[1] * g.angle_deg;
        if (ok) {
          out.gsValid = true;
          out.gs_dev_deg = g.angle_deg - angV;
          out.gs_dots = clamp(out.gs_dev_deg * FULL / cfg.gs_dev_deg_full, -FULL, FULL);
        }
      }
    }
    if (st.dme && inRange) out.dme = slantNm(xz(st.dme_pos || st.pos), st.elev_ft || 0, p, a);
    return out;
  }

  function dme(navaid, pos, gs, trk, alt) {
    const st = station(navaid, ["vor", "ils"]);
    if (!st || !st.dme) return { ident: st ? st.ident : null, inRange: false, nm: null, gs_kt: null, min: null };
    const p = xz(pos);
    const a = altOf(pos, alt);
    const dp = xz(st.dme_pos || st.pos);
    const range = isNum(st.range_nm) ? st.range_nm : st.type === "ILS" ? cfg.ils_range_nm : cfg.vor_range_nm;
    if (!heard(st, p, a, range, dp)) return { ident: st.ident, inRange: false, nm: null, gs_kt: null, min: null };
    const nm = slantNm(dp, st.elev_ft || 0, p, a);
    const v = isNum(gs) ? Math.max(0, gs) : 0;
    const closure = isNum(trk) ? v * Math.cos((trk - bearing(p, dp)) * D2R) : v;
    return { ident: st.ident, inRange: true, nm, gs_kt: Math.abs(closure), min: closure > 0.5 ? (nm / closure) * 60 : null };
  }

  // The station a NAV receiver tuned to mhz hears (the nearest one in range), or null.
  function byFreq(mhz, pos, alt) {
    if (!isNum(mhz)) return null;
    const p = xz(pos);
    const a = altOf(pos, alt);
    let best = null;
    let bestD = Infinity;
    for (const st of W.navaids) {
      if (Math.abs(st.mhz - mhz) > 0.0005) continue;
      const range = isNum(st.range_nm) ? st.range_nm : st.type === "ILS" ? cfg.ils_range_nm : cfg.vor_range_nm;
      const d = distM(xz(st.pos), p);
      if (heard(st, p, a, range) && d < bestD) { best = st; bestD = d; }
    }
    return best ? idx.get(best.ident) : null;
  }
  // One NAV receiver: what the HSI needs for a tuned frequency and the selected course.
  function receiver(mhz, pos, alt, obs) {
    const st = byFreq(mhz, pos, alt);
    if (!st) return { kind: null, ident: null, inRange: false };
    if (st.kind === "ils") {
      const l = loc(st.ident, pos, alt);
      if (!l.inRange) return { kind: null, ident: null, inRange: false };
      return { kind: "LOC", ...l };
    }
    const r = vor(st.ident, pos, alt, obs);
    return { kind: "VOR", ...r };
  }

  // ---------------------------------------------------------------------------------------------- flight plan state
  const fresh = () => ({
    t: 0, wpts: [], active: -1, legFrom: null, legFromLabel: null, legCrs: null, dto: null,
    obs: false, obsCrs: 0, susp: false, suspWhy: null, apr: null, arrived: false, lastPos: null,
    scale: null, ilsCap: false, todPrev: null, todTgt: null, pend: [],
  });
  let S = fresh();
  const ev = (kind, extra) => { S.pend.push({ t: Math.round(S.t * 1000) / 1000, kind, ...(extra || {}) }); };
  const isNav = (i) => i >= 0 && i < S.wpts.length && !S.wpts[i].skip;
  function prevNav(i) { for (let j = i - 1; j >= 0; j--) if (isNav(j)) return j; return -1; }
  function nextNav(i) { for (let j = i + 1; j < S.wpts.length; j++) if (isNav(j)) return j; return -1; }
  const firstSeg = (seg) => S.wpts.findIndex((w) => w.seg === seg && !w.skip);
  const presentPos = (pos) => (pos != null ? xz(pos) : S.lastPos ? [...S.lastPos] : null);

  function mkWpt(f, extra) {
    return {
      ident: f.ident, kind: f.kind, pos: [...f.pos], seg: "enr", type: "TF", crs: null,
      alt_ft: null, alt_rule: null, desig: false, fly: "by", faf: false, map: false, hold: null, skip: false, apt: f.apt || null,
      ...(extra || {}),
    };
  }

  // The plan's own leg into waypoint i (from the previous navigable waypoint).
  function planLeg(i) {
    const to = S.wpts[i];
    const pi = prevNav(i);
    const from = pi >= 0 ? S.wpts[pi].pos : null;
    let crs = null;
    if ((to.type === "CF" || to.type === "VTF") && isNum(to.crs)) crs = to.crs;
    else if (from && distM(from, to.pos) > 1) crs = bearing(from, to.pos);
    return { from, fromIdent: pi >= 0 ? S.wpts[pi].ident : null, crs };
  }
  // The leg being flown now: { toIdent, toPos, fromPos, fromIdent, crs, wpt, idx }.
  function curLeg(p) {
    if (S.dto && !S.dto.inPlan) {
      const d = S.dto;
      return { toIdent: d.ident, toPos: d.pos, fromPos: d.from, fromIdent: null, fromLabel: "D->", crs: d.crs, wpt: null, idx: -1 };
    }
    if (!isNav(S.active)) return null;
    const w = S.wpts[S.active];
    let from;
    let fromIdent = null;
    let crs;
    if (S.legFrom) { from = S.legFrom; fromIdent = S.legFromLabel; crs = isNum(S.legCrs) ? S.legCrs : bearing(from, w.pos); }
    else {
      const L = planLeg(S.active);
      from = L.from; fromIdent = L.fromIdent; crs = L.crs;
      if (!from) {
        if (!p) return null;
        S.legFrom = [...p]; S.legCrs = bearing(p, w.pos);
        from = S.legFrom; crs = S.legCrs;
      }
      if (crs == null) crs = bearing(from, w.pos);
    }
    return { toIdent: w.ident, toPos: w.pos, fromPos: from, fromIdent, fromLabel: S.legFromLabel, crs, wpt: w, idx: S.active };
  }
  function geom(p, toPos, crs) {
    const u = unit(crs);
    const r = unit(crs + 90);
    const v = [p[0] - toPos[0], p[1] - toPos[1]];
    return { rem_nm: -(v[0] * u[0] + v[1] * u[1]) / NM, xtk_nm: (v[0] * r[0] + v[1] * r[1]) / NM };
  }
  function turnAnticipation(gs, dHdg) {
    if (!(gs > 0)) return 0;
    const rNm = gs / (3600 * cfg.seq_turn_rate_dps * D2R);
    return rNm * Math.tan((Math.min(Math.abs(dHdg), TA_MAX_DEG) / 2) * D2R);
  }

  function clearLegOverride() { S.legFrom = null; S.legFromLabel = null; S.legCrs = null; }
  function resetGuidance() { S.susp = false; S.suspWhy = null; S.arrived = false; S.todPrev = null; S.todTgt = null; }

  function enterHold(w) {
    const h = w.hold;
    S.susp = true;
    S.suspWhy = "hold";
    S.legCrs = wrap360(h.inbound_crs);
    S.legFrom = along(w.pos, h.inbound_crs + 180, HOLD_EXT_NM * NM);
    S.legFromLabel = "HOLD";
    ev("susp", { why: "hold", ident: w.ident });
  }

  function sequence(p, gs) {
    for (let guard = 0; guard < 8; guard++) {
      const L = curLeg(p);
      if (!L || S.obs || S.susp) return;
      const g = geom(p, L.toPos, L.crs);
      if (!L.wpt) {                                    // off-plan direct-to: no sequencing after it
        if (g.rem_nm <= 0 && !S.arrived) { S.arrived = true; ev("arrive", { ident: L.toIdent }); }
        return;
      }
      const w = L.wpt;
      if (w.map) {
        if (g.rem_nm <= 0) { S.susp = true; S.suspWhy = "map"; ev("susp", { why: "map", ident: w.ident }); }
        return;
      }
      if (w.hold) {
        if (g.rem_nm <= 0) enterHold(w);
        return;
      }
      const nx = nextNav(S.active);
      if (nx < 0) {
        if (g.rem_nm <= 0 && !S.arrived) { S.arrived = true; ev("arrive", { ident: w.ident }); }
        return;
      }
      const nCrs = planLeg(nx).crs;
      const ta = w.fly === "over" || nCrs == null ? 0 : turnAnticipation(gs, wrap180(nCrs - L.crs));
      if (g.rem_nm > ta) return;
      S.active = nx;
      clearLegOverride();
      if (S.dto) S.dto = null;
      S.arrived = false;
      ev("seq", { from: w.ident, to: S.wpts[nx].ident, idx: nx });
    }
  }

  // ---------------------------------------------------------------------------------------------- flight plan API
  function activeIdent() { return isNav(S.active) ? S.wpts[S.active] : null; }

  function insert(i, ident, opts = {}) {
    const f = find(ident, opts.apt);
    if (!f) return false;
    const n = S.wpts.length;
    const at = clamp(Math.trunc(isNum(i) ? i : n), 0, n);
    const procStart = S.wpts.findIndex((w) => w.seg !== "enr");
    const seg = procStart < 0 || at <= procStart ? "enr" : S.wpts[at - 1].seg;
    const w = mkWpt(f, { seg });
    if (isNum(opts.alt_ft)) { w.alt_ft = opts.alt_ft; w.alt_rule = opts.alt_rule || "AT"; w.desig = true; }
    const wasEmpty = !S.wpts.some((x) => !x.skip);
    S.wpts.splice(at, 0, w);
    if (wasEmpty) {
      S.active = at;
      clearLegOverride();
      const pp = presentPos(opts.pos);
      if (pp) { S.legFrom = pp; S.legCrs = bearing(pp, w.pos); }
      resetGuidance();
    } else if (S.active >= 0) {
      if (at < S.active) S.active++;
      else if (at === S.active && !S.legFrom) { /* the new waypoint becomes the TO of the active leg */ }
      else if (at === S.active && S.legFrom) S.active++;   // a direct/explicit leg keeps its TO
    }
    // a plan whose first waypoint is the departure airport flies the leg from it
    if (S.active === 0 && S.wpts[0].kind === "apt" && nextNav(0) >= 0 && !S.dto) { S.active = nextNav(0); clearLegOverride(); }
    return true;
  }

  function remove(i) {
    if (!(i >= 0 && i < S.wpts.length)) return false;
    const wasActive = i === S.active;
    const w = S.wpts[i];
    S.wpts.splice(i, 1);
    if (S.dto && S.dto.inPlan && wasActive) S.dto = null;
    if (!S.wpts.some((x) => !x.skip)) { S.active = -1; clearLegOverride(); S.apr = null; return true; }
    if (w.seg !== "enr" && !S.wpts.some((x) => x.seg !== "enr")) { unskipDest(); S.apr = null; }
    if (S.active > i) S.active--;
    else if (wasActive) {
      let a = i < S.wpts.length ? i : S.wpts.length - 1;
      if (!isNav(a)) a = nextNav(a) >= 0 ? nextNav(a) : prevNav(a);
      S.active = a;
      clearLegOverride();
      if (prevNav(a) < 0) { const pp = presentPos(); if (pp) { S.legFrom = pp; S.legCrs = bearing(pp, S.wpts[a].pos); } }
      resetGuidance();
    }
    return true;
  }

  function activateLeg(i, pos) {
    if (!isNav(i)) return false;
    S.dto = null;
    S.active = i;
    clearLegOverride();
    if (prevNav(i) < 0) { const pp = presentPos(pos); if (pp) { S.legFrom = pp; S.legCrs = bearing(pp, S.wpts[i].pos); } }
    resetGuidance();
    ev("leg", { idx: i, ident: S.wpts[i].ident });
    return true;
  }

  function unskipDest() { for (const w of S.wpts) w.skip = false; }

  function invert() {
    const enr = S.wpts.filter((w) => w.seg === "enr").map((w) => ({ ...w, skip: false })).reverse();
    S.wpts = enr;
    S.apr = null;
    S.dto = null;
    S.obs = false;
    clearLegOverride();
    resetGuidance();
    S.ilsCap = false;
    if (!enr.length) S.active = -1;
    else if (enr.length === 1) { S.active = 0; const pp = presentPos(); if (pp) { S.legFrom = pp; S.legCrs = bearing(pp, enr[0].pos); } }
    else S.active = 1;
    ev("invert");
    return true;
  }

  function clear() {
    const keepDto = S.dto && !S.dto.inPlan ? S.dto : null;
    S.wpts = [];
    S.active = -1;
    S.apr = null;
    S.dto = keepDto;
    S.obs = false;
    S.ilsCap = false;
    clearLegOverride();
    resetGuidance();
    ev("fpl_clear");
    return true;
  }

  function load(idents, opts = {}) {
    clear();
    let ok = true;
    for (const id of idents || []) ok = insert(S.wpts.length, id, { pos: opts.pos }) && ok;
    if (S.wpts.length >= 2) { S.active = 1; clearLegOverride(); resetGuidance(); }
    return ok;
  }

  function directTo(ident, pos, crs, opts = {}) {
    const pp = presentPos(pos);
    if (!pp) throw new Error("nav: directTo needs the present position");
    const id = String(ident || "").toUpperCase();
    let i = -1;
    for (let j = Math.max(0, S.active); j < S.wpts.length; j++) if (isNav(j) && S.wpts[j].ident === id) { i = j; break; }
    if (i < 0) for (let j = 0; j < S.wpts.length; j++) if (isNav(j) && S.wpts[j].ident === id) { i = j; break; }
    const target = i >= 0 ? S.wpts[i] : find(id, opts.apt);
    if (!target) return false;
    const c = isNum(crs) ? wrap360(crs) : null;
    const tp = target.pos;
    const from = c == null ? pp : along(tp, c + 180, Math.max(distM(pp, tp), NM));
    const legCrs = c == null ? bearing(pp, tp) : c;
    const vn = { alt_ft: isNum(opts.alt_ft) ? opts.alt_ft : null, offset_nm: isNum(opts.offset_nm) ? opts.offset_nm : 0 };
    if (i >= 0) {
      S.active = i;
      S.legFrom = from;
      S.legFromLabel = "D->";
      S.legCrs = legCrs;
      S.dto = { ident: target.ident, inPlan: true, crs: legCrs, ...vn };
    } else {
      S.dto = { ident: target.ident, kind: target.kind, pos: [...tp], from, crs: legCrs, inPlan: false, ...vn };
    }
    S.obs = false;
    resetGuidance();
    ev("dto", { ident: target.ident, inPlan: i >= 0 });
    return true;
  }

  function segDistM(p, a, b) {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const L2 = dx * dx + dz * dz;
    const t = L2 > 0 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2, 0, 1) : 0;
    return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dz));
  }
  function cancelDirect(pos) {
    if (!S.dto) return false;
    S.dto = null;
    clearLegOverride();
    resetGuidance();
    const pp = presentPos(pos);
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < S.wpts.length; i++) {
      if (!isNav(i) || S.wpts[i].seg === "mis") continue;
      const pi = prevNav(i);
      if (pi < 0) continue;
      const d = pp ? segDistM(pp, S.wpts[pi].pos, S.wpts[i].pos) : 0;
      if (d < bestD - 1e-6) { bestD = d; best = i; }
    }
    if (best >= 0) S.active = best;
    else if (!isNav(S.active)) S.active = -1;
    else if (pp) { S.legFrom = pp; S.legCrs = bearing(pp, S.wpts[S.active].pos); }
    ev("dto_cancel");
    return true;
  }

  function findApproach(aptIdent, name) {
    const a = aptBy.get(String(aptIdent || "").toUpperCase());
    if (!a) return null;
    const ap = (a.procedures.approaches || []).find((x) => x.name.toUpperCase() === String(name || "").toUpperCase());
    return ap ? { a, ap } : null;
  }
  function removeProc() {
    const activeW = isNav(S.active) ? S.wpts[S.active] : null;
    S.wpts = S.wpts.filter((w) => w.seg === "enr");
    unskipDest();
    S.apr = null;
    S.ilsCap = false;
    const k = activeW ? S.wpts.indexOf(activeW) : -1;
    return { activeW, k };
  }

  function loadApproach(aptIdent, name, transition, opts = {}) {
    const hit = findApproach(aptIdent, name);
    if (!hit) return false;
    const { a, ap } = hit;
    const trName = transition == null ? null : String(transition).toUpperCase();
    const tr = trName ? (ap.transitions || []).find((t) => t.name.toUpperCase() === trName) : null;
    if (trName && !tr) return false;
    const vtf = !!(opts.vtf || (tr && tr.vtf));
    let legs;
    if (vtf) {
      const k = ap.legs.findIndex((l) => l.fix === ap.faf);
      legs = ap.legs.slice(k).map((l, j) => (j === 0 ? { ...l, type: "VTF", crs: ap.final_crs } : l));
    } else {
      const tl = tr ? (tr.legs || []).filter((l, j, arr) => !(j === arr.length - 1 && l.fix === ap.legs[0].fix)) : [];
      legs = [...tl, ...ap.legs.map((l, j) => (j === 0 && tl.length ? { ...l, type: "TF" } : l))];
    }
    const fafAt = legs.findIndex((l) => l.fix === ap.faf);
    const mk = (l, seg, j) => {
      const f = resolve(l.fix, a.ident);
      const isMap = seg === "apr" && l.fix === ap.map;
      const alt = isNum(l.alt_ft) ? l.alt_ft : null;
      return mkWpt(f, {
        seg, type: l.type || "TF", crs: isNum(l.crs) ? l.crs : null, alt_ft: alt, alt_rule: alt == null ? null : l.alt_rule || "AT",
        desig: seg === "apr" && alt != null && j <= fafAt, faf: seg === "apr" && l.fix === ap.faf, map: isMap,
        fly: isMap ? "over" : "by", apt: a.ident,
      });
    };
    const aprW = legs.map((l, j) => mk(l, "apr", j));
    const misW = (ap.missed || []).map((l, j) => mk(l, "mis", j));
    if (ap.hold && misW.length) { const h = misW[misW.length - 1]; h.hold = deep(ap.hold); h.fly = "over"; }

    const { activeW } = removeProc();
    const enr = S.wpts;
    const lastEnr = enr.length ? enr[enr.length - 1] : null;
    if (lastEnr && lastEnr.kind === "apt" && lastEnr.ident === a.ident) lastEnr.skip = true;
    S.wpts = [...enr, ...aprW, ...misW];
    // an en-route waypoint equal to the first approach fix would make a zero-length leg: fly the approach one
    const pv = prevNav(enr.length);
    if (pv >= 0 && S.wpts[pv].ident === S.wpts[enr.length].ident) S.wpts[pv].skip = true;
    const k = activeW ? S.wpts.indexOf(activeW) : -1;
    if (k >= 0 && isNav(k)) S.active = k;                       // still flying the same en-route leg
    else if (activeW) {                                          // was flying to the destination or the old approach:
      S.active = enr.length;                                     // the leg now goes to the first approach waypoint
      if (S.dto && S.dto.inPlan) S.dto = null;
      clearLegOverride();
      if (prevNav(S.active) < 0) { const pp = presentPos(opts.pos); if (pp) { S.legFrom = pp; S.legCrs = bearing(pp, S.wpts[S.active].pos); } }
      resetGuidance();
    } else S.active = -1;                                        // nothing was active: loaded, not navigated
    const rw = runwayEnd(a.ident, ap.rwy);
    S.apr = {
      apt: a.ident, name: ap.name, type: ap.type, rwy: ap.rwy, trans: vtf ? "VECTORS" : tr ? tr.name : null, vtf,
      final_crs: ap.final_crs, nav: ap.nav || null, nav_mhz: ap.nav ? idx.get(ap.nav).mhz : null, faf: ap.faf, map: ap.map,
      minimums: ap.minimums || null, minimums_ft: isNum(ap.minimums_ft) ? ap.minimums_ft : null, gp: ap.gp ? deep(ap.gp) : null,
      thr: rw ? rw.pos : null, elev_ft: rw ? rw.elev_ft : a.elev_ft, hold: ap.hold ? deep(ap.hold) : null,
    };
    S.ilsCap = false;
    // CRG p17: loading or activating an approach enters its NAV frequency (auto-tune: the avionics reads nav_mhz)
    ev("apr_load", { apt: a.ident, name: ap.name, trans: S.apr.trans, nav_mhz: S.apr.nav_mhz, final_crs: ap.final_crs });
    if (opts.activate) { if (vtf) activateVtf(); else activateApproach(opts.pos); }
    return true;
  }

  function activateApproach(pos) {
    if (!S.apr) return false;
    if (S.apr.vtf) return activateVtf();
    const i = firstSeg("apr");
    if (i < 0) return false;
    S.dto = null;
    S.obs = false;
    S.active = i;
    clearLegOverride();
    const pp = presentPos(pos);
    if (pp) { S.legFrom = pp; S.legFromLabel = null; S.legCrs = bearing(pp, S.wpts[i].pos); }
    resetGuidance();
    S.ilsCap = false;
    ev("apr_act", { ident: S.wpts[i].ident });
    return true;
  }

  function activateVtf() {
    if (!S.apr) return false;
    const i = S.wpts.findIndex((w) => w.faf && w.seg === "apr" && !w.skip);
    if (i < 0) return false;
    const fc = S.apr.final_crs;
    S.dto = null;
    S.obs = false;
    S.active = i;
    S.legCrs = wrap360(fc);
    S.legFrom = along(S.wpts[i].pos, fc + 180, VTF_EXT_NM * NM);
    S.legFromLabel = "VTF";
    resetGuidance();
    S.ilsCap = false;
    ev("vtf", { ident: S.wpts[i].ident });
    return true;
  }

  function activateMissed() {
    if (!S.apr) return false;
    const i = firstSeg("mis");
    if (i < 0) return false;
    S.dto = null;
    S.obs = false;
    S.active = i;
    clearLegOverride();
    resetGuidance();
    ev("missed", { ident: S.wpts[i].ident });
    return true;
  }

  function removeApproach() {
    if (!S.apr) return false;
    const { activeW, k } = removeProc();
    if (k >= 0) S.active = k;
    else {
      if (S.dto && S.dto.inPlan) S.dto = null;
      clearLegOverride();
      resetGuidance();
      S.active = S.wpts.length ? S.wpts.length - 1 : -1;
      if (activeW && S.active >= 0 && prevNav(S.active) < 0) { const pp = presentPos(); if (pp) { S.legFrom = pp; S.legCrs = bearing(pp, S.wpts[S.active].pos); } }
    }
    ev("apr_remove");
    return true;
  }

  function setAlt(i, altFt, rule) {
    const w = S.wpts[i];
    if (!w) return false;
    if (altFt == null) { w.alt_ft = null; w.alt_rule = null; w.desig = false; return true; }
    if (!isNum(altFt)) return false;
    w.alt_ft = altFt;
    w.alt_rule = rule || "AT";
    w.desig = true;
    return true;
  }
  function designate(i, on) {
    const w = S.wpts[i];
    if (!w || w.alt_ft == null) return false;
    w.desig = !!on;
    return true;
  }

  function setObs(on, crs) {
    if (on) {
      S.obs = true;
      if (isNum(crs)) S.obsCrs = wrap360(crs);
      else { const L = curLeg(S.lastPos); S.obsCrs = L ? Math.round(wrap360(L.crs)) % 360 : 0; }
    } else S.obs = false;
    ev("obs", { on: S.obs, crs: S.obsCrs });
    return S.obs;
  }
  const setObsCrs = (crs) => { if (isNum(crs)) S.obsCrs = wrap360(crs); return S.obsCrs; };
  function setSusp(on) {
    if (on) { if (!S.susp) { S.susp = true; S.suspWhy = "pilot"; ev("susp", { why: "pilot" }); } return true; }
    if (!S.susp) return false;
    if (S.suspWhy === "map") return activateMissed();
    S.susp = false;
    S.suspWhy = null;
    ev("unsusp");
    return true;
  }

  // ---------------------------------------------------------------------------------------------- guidance
  function legsView() {
    let cum = 0;
    return S.wpts.map((w, i) => {
      const pi = w.skip ? -1 : prevNav(i);
      const len = pi >= 0 ? distM(S.wpts[pi].pos, w.pos) / NM : null;
      const L = pi >= 0 ? planLeg(i) : null;
      if (len) cum += len;
      return {
        i, ident: w.ident, kind: w.kind, pos: [...w.pos], seg: w.seg, type: w.type, alt_ft: w.alt_ft, alt_rule: w.alt_rule,
        designated: w.desig, dtk: L ? L.crs : null, dis_nm: len, cum_nm: pi >= 0 ? cum : w.skip ? null : 0,
        active: i === S.active && !(S.dto && !S.dto.inPlan), skip: w.skip, faf: w.faf, map: w.map, hold: w.hold ? deep(w.hold) : null,
      };
    });
  }

  function airportsInPlan() {
    const navW = S.wpts.filter((w) => !w.skip || w.kind === "apt");
    const first = navW.length && navW[0].kind === "apt" ? aptBy.get(navW[0].ident) : null;
    let dest = S.apr ? aptBy.get(S.apr.apt) : null;
    if (!dest) { const enrApts = S.wpts.filter((w) => w.seg === "enr" && w.kind === "apt"); if (enrApts.length > 1 || (enrApts.length === 1 && enrApts[0] !== navW[0])) dest = aptBy.get(enrApts[enrApts.length - 1].ident); }
    if (S.dto && !S.dto.inPlan && S.dto.kind === "apt") dest = aptBy.get(S.dto.ident);
    return { dep: first, dest };
  }
  function scaleFor(p, L, g) {
    const w = L ? L.wpt : null;
    if (w && S.apr && w.seg === "apr" && !(S.dto && !S.dto.inPlan)) {
      if (w.map || (w.faf && g && g.rem_nm <= cfg.apr_faf_nm)) return "APR";
      return "TERM";
    }
    if (w && w.seg === "mis") return "TERM";
    const { dep, dest } = airportsInPlan();
    const near = (a) => a && distM(p, xz(a.pos)) / NM <= cfg.term_radius_nm;
    return near(dep) || near(dest) ? "TERM" : "ENR";
  }
  const fsOf = (s) => (s === "APR" ? cfg.cdi_fs_apr_nm : s === "TERM" ? cfg.cdi_fs_term_nm : cfg.cdi_fs_enr_nm);

  // Designated altitudes ahead (descent targets), with the along-route distance to each.
  function vnavList(p) {
    const out = [];
    const L = curLeg(p);
    if (!L) return out;
    const rem = Math.max(0, geom(p, L.toPos, L.crs).rem_nm);
    const dto = S.dto;
    if (dto && !dto.inPlan) {
      if (isNum(dto.alt_ft)) out.push({ ident: dto.ident, alt_ft: dto.alt_ft, dist_nm: Math.max(0, rem - dto.offset_nm) });
      return out;
    }
    let acc = rem;
    let prevPos = null;
    for (let i = S.active; i >= 0 && i < S.wpts.length; i = nextNav(i)) {
      const w = S.wpts[i];
      if (prevPos) acc += distM(prevPos, w.pos) / NM;
      if (w.seg === "mis") break;
      if (i === S.active && dto && dto.inPlan && isNum(dto.alt_ft)) out.push({ ident: w.ident, alt_ft: dto.alt_ft, dist_nm: Math.max(0, acc - dto.offset_nm) });
      else if (w.desig && isNum(w.alt_ft)) out.push({ ident: w.ident, alt_ft: w.alt_ft, dist_nm: acc });
      if (w.faf || w.map) break;
      prevPos = w.pos;
    }
    return out;
  }
  function vnavCalc(p, a, gs) {
    const fpa = cfg.vnav_fpa_deg;
    const t = Math.tan(fpa * D2R);
    const blank = { status: "none", target: null, fpa_deg: fpa, vs_tgt_fpm: null, vs_req_fpm: null, tod_nm: null, tod_s: null, vdev_ft: null };
    const list = vnavList(p);
    if (!list.length || a == null) return { ...blank, target: list[0] ? { ...list[0] } : null };
    const tgt = list.find((c) => c.alt_ft < a - 10);
    if (!tgt) return { ...blank, status: "level", target: { ...list[0] } };
    const v = isNum(gs) && gs > 0 ? gs : 0;
    const descNm = (a - tgt.alt_ft) / (t * FT_PER_NM);
    const todNm = tgt.dist_nm - descNm;
    return {
      status: todNm > 0 ? "before_tod" : "descent",
      target: { ...tgt },
      fpa_deg: fpa,
      vs_tgt_fpm: v > 0 ? -(v * FT_PER_NM / 60) * t : null,
      vs_req_fpm: v > 0 && tgt.dist_nm > 1e-3 ? -(a - tgt.alt_ft) / ((tgt.dist_nm / v) * 60) : null,
      tod_nm: todNm,
      tod_s: todNm > 0 ? (v > 1 ? (todNm / v) * 3600 : null) : 0,
      vdev_ft: todNm <= 0 ? a - (tgt.alt_ft + tgt.dist_nm * FT_PER_NM * t) : null,
    };
  }
  function vnav(pos, alt, gs) {
    const p = xz(pos);
    return vnavCalc(p, altOf(pos, alt), gs);
  }

  function gps(pos, gs, trk, alt, dt) {
    const p = xz(pos);
    const a = altOf(pos, alt);
    const v = isNum(gs) ? Math.max(0, gs) : 0;
    S.t += isNum(dt) && dt > 0 ? dt : 0;
    S.lastPos = [p[0], p[1]];
    sequence(p, v);
    const L = curLeg(p);
    const base = {
      active: null, from: null, leg: -1, dto: !!S.dto, dto_ident: S.dto ? S.dto.ident : null,
      dtk: null, brg: null, dis_nm: null, ete_s: null, xtk_nm: null, toFrom: null,
      cdi_scale: "ENR", fs_nm: cfg.cdi_fs_enr_nm, dev_dots: null,
      obs: S.obs, obs_crs: S.obsCrs, suspended: S.susp, susp_why: S.suspWhy, hold: null, arrived: S.arrived,
      approach: null, ils_capture: false, gp: null, vnav: vnavCalc(p, a, v), events: [],
    };
    if (!L) {
      base.cdi_scale = scaleFor(p, null, null);
      base.fs_nm = fsOf(base.cdi_scale);
      if (S.scale !== base.cdi_scale) { if (S.scale != null) ev("scale", { scale: base.cdi_scale }); S.scale = base.cdi_scale; }
      base.events = S.pend.splice(0);
      return base;
    }
    const crs = S.obs ? S.obsCrs : L.crs;
    const g = geom(p, L.toPos, crs);
    const scale = scaleFor(p, L, g);
    if (S.scale !== scale) { if (S.scale != null) ev("scale", { scale }); S.scale = scale; }
    const fs = fsOf(scale);
    const w = L.wpt;
    const out = base;
    out.active = { ident: L.toIdent, kind: w ? w.kind : S.dto.kind, pos: [...L.toPos], alt_ft: w ? w.alt_ft : null, idx: L.idx };
    out.from = { ident: L.fromIdent, pos: L.fromPos ? [...L.fromPos] : null, label: L.fromLabel || null };
    out.leg = L.idx;
    out.dtk = wrap360(crs);
    out.brg = bearing(p, L.toPos);
    out.dis_nm = distM(p, L.toPos) / NM;
    out.ete_s = v > 1 ? (out.dis_nm / v) * 3600 : null;
    out.xtk_nm = g.xtk_nm;
    out.toFrom = g.rem_nm > 0 ? "TO" : "FROM";
    out.cdi_scale = scale;
    out.fs_nm = fs;
    out.dev_dots = clamp((-g.xtk_nm / fs) * FULL, -FULL, FULL);
    out.suspended = S.susp;
    out.susp_why = S.suspWhy;
    out.arrived = S.arrived;
    if (S.suspWhy === "hold" && w && w.hold) out.hold = { fix: w.ident, ...deep(w.hold) };

    if (S.apr) {
      const ap = S.apr;
      const aprAct = !!(w && w.seg === "apr" && !(S.dto && !S.dto.inPlan));
      const misAct = !!(w && w.seg === "mis");
      out.approach = {
        apt: ap.apt, name: ap.name, type: ap.type, rwy: ap.rwy, trans: ap.trans, vtf: ap.vtf, active: aprAct || misAct, missed: misAct,
        final_crs: ap.final_crs, nav: ap.nav, nav_mhz: ap.nav_mhz, faf: ap.faf, map: ap.map, minimums: ap.minimums,
        minimums_ft: ap.minimums_ft,
      };
      const mapW = S.wpts.find((x) => x.map && x.seg === "apr");
      if (aprAct && mapW && (w.faf || w.map)) {
        const fg = geom(p, mapW.pos, ap.final_crs);
        // ILS CDI capture condition (IM 4-44): an ILS/LOC approach, inbound on the final segment, near the final course
        if (ap.nav && fg.rem_nm > 0 && Math.abs(fg.xtk_nm) <= cfg.ils_capture_nm) {
          out.ils_capture = true;
          if (!S.ilsCap) { S.ilsCap = true; ev("ils_capture", { nav: ap.nav }); }
        }
        // RNAV glidepath (shown in the APR phase)
        if (ap.gp && ap.thr && scale === "APR" && a != null) {
          const u = unit(ap.final_crs);
          const tch = isNum(ap.gp.tch_ft) ? ap.gp.tch_ft : 0;
          const gpi = along(ap.thr, ap.final_crs, (tch / Math.tan(ap.gp.angle_deg * D2R)) * FT);
          const dG = (gpi[0] - p[0]) * u[0] + (gpi[1] - p[1]) * u[1];
          if (dG > 0) {
            const angV = Math.atan2(a - ap.elev_ft, dG / FT) / D2R;
            const dev = ap.gp.angle_deg - angV;
            out.gp = {
              valid: true, dev_deg: dev, dots: clamp((dev * FULL) / cfg.gs_dev_deg_full, -FULL, FULL),
              dev_ft: a - (ap.elev_ft + (dG / FT) * Math.tan(ap.gp.angle_deg * D2R)),
            };
          } else out.gp = { valid: false, dev_deg: null, dots: null, dev_ft: null };
        }
      }
    }
    // "Vertical track": one minute before the top of descent (CRG voice alerts)
    const vn = out.vnav;
    const tgtKey = vn.target ? `${vn.target.ident}@${vn.target.alt_ft}` : null;
    if (tgtKey !== S.todTgt) { S.todTgt = tgtKey; S.todPrev = null; }
    if (vn.status === "before_tod" && isNum(vn.tod_s)) {
      if (S.todPrev != null && S.todPrev > 60 && vn.tod_s <= 60) ev("tod_1min", { ident: vn.target.ident });
      S.todPrev = vn.tod_s;
    }
    out.events = S.pend.splice(0);
    return out;
  }

  // ---------------------------------------------------------------------------------------------- state
  function serialize() { return deep(S); }
  function restore(o) {
    if (!o || !Array.isArray(o.wpts)) throw new Error("nav: restore() needs an object from serialize()");
    S = { ...fresh(), ...deep(o) };
  }

  const fpl = {
    get legs() { return legsView(); },
    get length() { return S.wpts.length; },
    get active() { return S.active; },
    get activeWpt() { const w = activeIdent(); return w ? deep(w) : null; },
    get approach() { return S.apr ? deep(S.apr) : null; },
    get dto() { return S.dto ? deep(S.dto) : null; },
    get obs() { return { on: S.obs, crs: S.obsCrs }; },
    get suspended() { return S.susp; },
    insert, remove, activateLeg, invert, directTo, cancelDirect, loadApproach, activateApproach, activateVtf,
    activateMissed, removeApproach, clear, load, setAlt, designate, setObs, setObsCrs, setSusp,
    serialize, restore,
  };

  return {
    world: W,
    cfg,
    airports: W.airports,
    navaids: W.navaids,
    intersections: W.intersections,
    magvar_deg: isNum(W.magvar_deg) ? W.magvar_deg : 0,
    brgDist, latlon, fromLatLon, find, runwayEnd, nearest, terrainAt,
    approaches: approachesOf, departures: departuresOf, arrivals: arrivalsOf,
    vor, loc, dme, marker: markerAt, byFreq, receiver,
    fpl, gps, vnav,
    serialize, restore,
  };
}
