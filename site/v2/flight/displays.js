// Cessna 172S live cockpit: the two screens and the small instruments, drawn with canvas 2D
// (docs/flight-contract.md, "The view snapshot"). Original drawings in a G1000-like style made for Birjis: no logo,
// no picture of a real unit, no code, table or shape from any simulator. Every number ABOUT THE AIRCRAFT comes from
// data/c172s-training-values.json through P (sim/params.js, P.v(id)); the numbers written in this file are pixels,
// colours, scale paddings and refresh rates (UI constants). Canvas text is Latin only (instrument digits and letters);
// Arabic lives in the HTML over the scene.
//
//   const d = createDisplays({ P, variant: "2017-2022" | "2023+", airport })
//   d.pfd, d.mfd   1024×768 canvases (the 4:3 of the panel screens, 480×360 panel units)
//   d.gi275        512×512, the 2023+ electronic standby: a round face inside the square, black corners
//   d.standby      768×256 ATLAS of the three 2017–2022 mechanical dials: airspeed | attitude | altimeter, each a
//                  256×256 cell. STANDBY_ATLAS (also d.standbyAtlas) gives the cells in pixels and as three.js UVs
//                  [u0, v0, u1, v1] for the default flipY = true; the three meshes share one CanvasTexture.
//   d.compass      256×200, the magnetic compass card seen through its window (the card reads reversed, as in the aircraft)
//   d.aoa          128×196, the AoA chevrons
//   d.tick(nowMs, view) → { pfd, mfd, gi275, standby, compass, aoa }: true for each canvas redrawn in this call, so the
//                  caller sets texture.needsUpdate only for those. PFD at most 30 times a second, MFD at most 10, never
//                  both in one call; the GI 275 and the mechanical dials at most 30, compass and AoA at most 15; a display
//                  whose inputs did not change is not redrawn. The GI 275 is drawn only for "2023+", the mechanical
//                  dials only for "2017-2022" (view.variant wins over the option).
//   d.draw(name, view, nowMs) → ms   draws one display now, ignoring the rates (tests, screenshots, benchmarks)
//   d.invalidate()  forget the signatures and static layers (next tick redraws everything due)
//   d.stats()       { pfd: { count, avgMs, maxMs }, ... } draw times measured with performance.now(); d.resetStats()
//   d.dispose()
//
// Screens: an unpowered screen is black. The PFD shows the engine strip (EIS) on its left when view.reversion is on or
// the MFD has no power (IM 7-9: engine start, MFD failure, DISPLAY BACKUP); the MFD shows the same reversionary
// PFD + EIS when view.reversion is on or the PFD has no power. The GI 275 is lit when power.gi275 or power.gi275Battery
// (its own battery; a BATT mark shows then). The mechanical dials need no power.
//
// view.map.airport (or the airport option): metres in the world frame (x east, z south), headings clockwise from north:
//   { runways: [ { ids: ["09", "27"], x_m, z_m, hdg_deg, length_m, width_m } | { ids, a: [x, z], b: [x, z], width_m } ],
//     taxiways: [ { points: [[x, z], ...], width_m } ], ramps: [ { points: [[x, z], ...] } | { x_m, z_m, w_m, h_m } ] }
// hdg_deg is the heading of the first id (its threshold is at the start). Without an airport a placeholder runway
// 09/27, 75 ft wide (decision 11), is drawn at the origin; its length on the map is a drawing placeholder.
// Optional view fields read when present: ap.cmd_pitch_deg / ap.cmd_roll_deg (flight director bars; without them the
// bars sit on the aircraft symbol), ap.armed_l / ap.armed_v, ap.alt_ref_ft (the ALT hold reference), nav.cdi_dots,
// map.range_nm, power.aoa, radio.com2_active / com2_stby / nav2_active / nav2_stby (or arrays in com_active ...).

const FAM = 'Arial, "Liberation Sans", Helvetica, sans-serif';
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const C = {
  white: "#ffffff", grey: "#c3c7cd", dim: "#5d636c", line: "#3b4048", black: "#000000",
  cyan: "#25d7ff", green: "#3ce35a", magenta: "#ff4dff", amber: "#ffc21a", red: "#ff3434", yellow: "#ffd21f",
  orange: "#ff8a1c", tape: "rgba(30,34,42,0.66)", eis: "#0c0f13", map: "#0b1317", runway: "#a9aeb5",
  taxi: "#5d636b", ramp: "#3a4047", sky0: "#1a4ba3", sky1: "#3b84e3", gnd0: "#8b5b2c", gnd1: "#553618",
};
export const DISPLAY_SIZES = Object.freeze({ pfd: [1024, 768], mfd: [1024, 768], gi275: [512, 512], standby: [768, 256], compass: [256, 200], aoa: [128, 196] });
export const STANDBY_ATLAS = Object.freeze({
  width: 768, height: 256,
  asi: Object.freeze({ x: 0, y: 0, w: 256, h: 256, uv: [0, 0, 1 / 3, 1] }),
  ai: Object.freeze({ x: 256, y: 0, w: 256, h: 256, uv: [1 / 3, 0, 2 / 3, 1] }),
  alt: Object.freeze({ x: 512, y: 0, w: 256, h: 256, uv: [2 / 3, 0, 1, 1] }),
});
const NAMES = ["pfd", "mfd", "gi275", "standby", "compass", "aoa"];
const PERIOD = { pfd: 1000 / 30, mfd: 100, gi275: 1000 / 30, standby: 1000 / 30, compass: 1000 / 15, aoa: 1000 / 15 };
const SLACK = 8;   // ms of frame jitter tolerated; the long-run rate never exceeds 1000 / PERIOD
const TOP_H = 58, ROW1 = 15, ROW2 = 44, SOFT_Y = 736, EIS_W = 235, EIS_H = SOFT_Y - TOP_H;
const BX = 14, BW = 207;   // EIS bar gauges: left edge and width
// Display class of the annunciations (annun.list in the data file holds only the names): warnings red, the rest amber.
// The split follows the IM wording of warnings (low volts, oil pressure) and cautions (low fuel, standby battery,
// low vacuum); HIGH VOLTS and PITCH TRIM are drawn red too. A data row "annun.red" (array of names) would replace it.
const ANN_RED = ["OIL PRESSURE", "LOW VOLTS", "HIGH VOLTS", "PITCH TRIM"];
// Placeholder airport when none is given: runway 09/27 at the origin, 75 ft = 22.86 m wide (decision 11).
// The length is only how long the placeholder is drawn (not an aircraft number, not the game airport).
const PLACEHOLDER_AIRPORT = Object.freeze({ placeholder: true, runways: [{ ids: ["09", "27"], x_m: 0, z_m: 0, hdg_deg: 90, length_m: 900, width_m: 22.86 }], taxiways: [], ramps: [] });

// ---------------------------------------------------------------------------------------------------- small helpers
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const num = (v, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const wrap = (d) => ((d % 360) + 360) % 360;
const sdiff = (a, b) => { const d = wrap(a - b); return d > 180 ? d - 360 : d; };
const hdg3 = (d) => { const r = Math.round(wrap(d)) % 360; return String(r === 0 ? 360 : r).padStart(3, "0"); };
const q = (v, s) => Math.round(num(v) / s);
const nowMs = () => (typeof performance !== "undefined" && performance.now ? performance.now() : 0);

function makeCanvas(w, h) {
  if (typeof document !== "undefined" && typeof document.createElement === "function") {
    const c = document.createElement("canvas"); c.width = w; c.height = h; return c;
  }
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  throw new Error("displays.js: no canvas in this environment");
}
function setFont(ctx, px, weight) { const f = `${weight} ${px}px ${FAM}`; if (ctx.__font !== f) { ctx.font = f; ctx.__font = f; } }
function restore(ctx) { ctx.restore(); ctx.__font = ""; }   // restore() also brings back the font: forget the cache
function text(ctx, s, x, y, px, color, align = "left", weight = 700, maxW = 0) {
  setFont(ctx, px, weight); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  if (maxW > 0) ctx.fillText(s, x, y, maxW); else ctx.fillText(s, x, y);
}
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); if (r > 0 && typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
function box(ctx, x, y, w, h, fill, stroke, lw = 1.5, r = 0) {
  rrect(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function seg(ctx, x1, y1, x2, y2, color, w) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); }
function poly(ctx, pts, fill, stroke, lw = 1.5) {
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke(); }
}
function polar(cx, cy, r, deg) { const a = (deg - 90) * D2R; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }   // deg clockwise from up
function radial(ctx, cx, cy, r0, r1, deg, color, w) { const [a, b] = polar(cx, cy, r0, deg), [c, d] = polar(cx, cy, r1, deg); seg(ctx, a, b, c, d, color, w); }
function arcStroke(ctx, cx, cy, r, d0, d1, color, w) {
  if (!(d1 > d0)) return;
  ctx.beginPath(); ctx.arc(cx, cy, r, (d0 - 90) * D2R, (d1 - 90) * D2R); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
}
function needle(ctx, cx, cy, deg, len, w, tail, color) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(deg * D2R);
  poly(ctx, [-w / 2, tail, w / 2, tail, w * 0.3, -len + w, 0, -len, -w * 0.3, -len + w], color, "#000", 1);
  restore(ctx);
}
function dblArrow(ctx, cx, y) {
  ctx.beginPath(); ctx.moveTo(cx - 11, y); ctx.lineTo(cx + 11, y);
  ctx.moveTo(cx - 6, y - 4); ctx.lineTo(cx - 11, y); ctx.lineTo(cx - 6, y + 4);
  ctx.moveTo(cx + 6, y - 4); ctx.lineTo(cx + 11, y); ctx.lineTo(cx + 6, y + 4);
  ctx.strokeStyle = C.white; ctx.lineWidth = 1.6; ctx.stroke();
}
// the small white airplane (HSI centre, map): nose up, unit ≈ 60 px tall at s = 1
function planeShape(ctx, x, y, deg, s, fill = C.white) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(deg * D2R); ctx.scale(s, s);
  poly(ctx, [0, -30, 4, -24, 4, -8, 30, 2, 30, 8, 4, 4, 4, 18, 12, 24, 12, 29, 0, 27, -12, 29, -12, 24, -4, 18, -4, 4, -30, 8, -30, 2, -4, -8, -4, -24], fill, "#000", 1.5 / s);
  restore(ctx);
}

// ---------------------------------------------------------------------------------------------------- parameters
function tachFromRows(rows, alt) {   // engine.tach_green rows [alt, lo, hi], linear between rows, clamped at the ends
  const a = num(alt);
  if (a <= rows[0][0]) return [rows[0][1], rows[0][2]];
  for (let i = 1; i < rows.length; i++) {
    if (a <= rows[i][0]) { const p = rows[i - 1], n = rows[i], f = (a - p[0]) / (n[0] - p[0]); return [p[1] + f * (n[1] - p[1]), p[2] + f * (n[2] - p[2])]; }
  }
  const l = rows[rows.length - 1]; return [l[1], l[2]];
}
function readParams(P) {
  if (!P || typeof P.v !== "function") throw new Error("createDisplays: P (sim/params.js) is required");
  const v = (id) => P.v(id), has = (id) => (typeof P.has === "function" ? P.has(id) : false);
  const tachRows = v("engine.tach_green");
  const K = {
    white: v("arc.white"), green: v("arc.green"), yellow: v("arc.yellow"), redLow: v("arc.red_low"), vne: v("spd.vne"),
    rpmMax: v("engine.rpm_max"), rpmRed: v("engine.rpm_red_display"),
    ff: v("fuel.flow_green"), oilPRed: v("oil.press_red_low"), oilPGreen: v("oil.press_green"), oilPMax: v("oil.press_max"),
    oilTGreen: v("oil.temp_green"), oilTMax: v("oil.temp_max"), cht: v("cht.green"), egt: v("egt.gauge"), vac: v("vac.green"),
    tank: v("fuel.per_tank"), unusableTank: v("fuel.unusable") / 2, lowFuel: v("annun.low_fuel_gal"), lowVolts: v("elec.low_volts"),
    annunOrder: v("annun.list"),
  };
  K.annunRed = new Set(has("annun.red") ? v("annun.red") : ANN_RED);
  K.tachGreen = typeof P.tachGreen === "function" ? (alt) => P.tachGreen(alt) : (alt) => tachFromRows(tachRows, alt);
  K.tapeMin = K.redLow[0];                                   // the speed tape starts where the low red band starts
  K.rpmScale = Math.ceil((K.rpmRed + 100) / 500) * 500;      // RPM dial end: the next 500 above the red digits (UI)
  return K;
}

// ---------------------------------------------------------------------------------------------------- the view
function normView(view, defVariant) {
  const a = view.air || {}, p = view.power || {}, sb = view.sb || {};
  const hdg = num(a.hdg_deg);
  return {
    t: num(view.t, NaN),
    variant: view.variant === "2023+" || view.variant === "2017-2022" ? view.variant : defVariant,
    pfdOn: !!p.pfd, mfdOn: !!p.mfd, giOn: !!(p.gi275 || p.gi275Battery), giBatt: !p.gi275 && !!p.gi275Battery,
    aoaOn: p.aoa !== undefined ? !!p.aoa : !!(p.pfd || p.mfd), rev: !!view.reversion,
    ias: num(a.ias_kt), tas: num(a.tas_kt), gs: num(a.gs_kt), alt: num(a.alt_ft), vs: num(a.vs_fpm),
    pitch: num(a.pitch_deg), roll: num(a.roll_deg), hdg, trk: num(a.trk_deg, hdg), slip: num(a.slip), turn: num(a.turn_dps),
    aoa: clamp(num(a.aoa), 0, 1), oat: typeof a.oat_c === "number" && Number.isFinite(a.oat_c) ? a.oat_c : null,
    sb: { ias: num(sb.ias_kt, num(a.ias_kt)), alt: num(sb.alt_ft, num(a.alt_ft)), pitch: num(sb.pitch_deg, num(a.pitch_deg)), roll: num(sb.roll_deg, num(a.roll_deg)), aiFlag: !!sb.aiFlag },
    nav: view.nav || {}, ap: view.ap || {}, radio: view.radio || {}, eng: view.eng || {}, fuel: view.fuel || {}, elec: view.elec || {},
    // what the engine indication reads (sim/systems.js out.eis): no data without the engine unit; the bus volts as sensed
    eisOk: !(view.eis && view.eis.valid === false),
    // the air data computer and the attitude/heading unit (both ADC/AHRS breakers out: IM 3-19/3-20 red X on the PFD)
    adcOk: p.adc !== false, ahrsOk: p.ahrs !== false,
    eisV: { mainV: num(view.eis && view.eis.mainV, num(view.elec && view.elec.mainV)), essV: num(view.eis && view.eis.essV, num(view.elec && view.elec.essV)) },
    vac: num(view.vac_inhg), annun: Array.isArray(view.annun) ? view.annun : [], map: view.map || {},
    altStep: Math.max(1, num(view.units && view.units.altStep, 20)),
  };
}
// COM / NAV pairs: [[active, stby] of radio 1, [active, stby] of radio 2]. Accepts scalars (radio 1 only), arrays, or
// the optional com2_* / nav2_* fields.
function radioPairs(r, kind) {
  const a = r[kind + "_active"], s = r[kind + "_stby"];
  const at = (x, i) => (Array.isArray(x) ? x[i] : i === 0 ? x : undefined);
  return [[at(a, 0), at(s, 0)], [at(a, 1) ?? r[kind + "2_active"], at(s, 1) ?? r[kind + "2_stby"]]];
}
function freq(v, dec) {   // MHz (118.3) or kHz (118300) numbers, or a ready string
  if (typeof v === "number" && Number.isFinite(v)) return (v >= 1000 ? v / 1000 : v).toFixed(dec);
  if (typeof v === "string" && v) return v;
  return dec === 3 ? "---.---" : "---.--";
}

// ---------------------------------------------------------------------------------------------------- PFD layout
function pfdLayout(rev) {
  const x0 = rev ? EIS_W : 0, cx = rev ? 545 : 512, cy = 300;
  const asi = { x: cx + (rev ? -290 : -356), y: cy - 180, w: 90, h: 360 };
  const alt = { x: cx + (rev ? 196 : 230), y: cy - 180, w: 92, h: 360 };
  const vsi = { x: alt.x + alt.w, y: cy - 150, w: 50, h: 300 };
  const annX = vsi.x + vsi.w + 6;
  return { rev, x0, cx, cy, ppd: 7, roll: 172, ladder: [cx - 150, cy - 152, 300, 280], asi, alt, vsi,
    ann: { x: annX, y: TOP_H + 34, w: 1020 - annX }, hsi: { cx, cy: 614, r: 120 } };
}
const LAY = { norm: pfdLayout(false), rev: pfdLayout(true) };

function paintTopStatic(ctx) {
  ctx.fillStyle = C.black; ctx.fillRect(0, 0, 1024, TOP_H);
  ctx.fillStyle = C.line; ctx.fillRect(0, TOP_H - 2, 1024, 2); ctx.fillRect(300, 5, 1.5, TOP_H - 12); ctx.fillRect(723, 5, 1.5, TOP_H - 12);
  text(ctx, "NAV1", 8, ROW1, 15, C.white); text(ctx, "NAV2", 8, ROW2, 15, C.white);
  box(ctx, 60, 3, 88, 24, null, C.cyan, 1.5, 2);       // the NAV knobs tune NAV1 standby
  box(ctx, 878, 3, 88, 24, null, C.cyan, 1.5, 2);      // the COM knobs tune COM1 standby
  dblArrow(ctx, 162, ROW1); dblArrow(ctx, 162, ROW2); dblArrow(ctx, 864, ROW1); dblArrow(ctx, 864, ROW2);
  text(ctx, "GS", 318, ROW1, 15, C.white); text(ctx, "TRK", 466, ROW1, 15, C.white);
}
function paintSoftStatic(ctx) {
  ctx.fillStyle = C.black; ctx.fillRect(0, SOFT_Y, 1024, 768 - SOFT_Y);
  ctx.fillStyle = C.line; ctx.fillRect(0, SOFT_Y, 1024, 2);
  for (let i = 1; i < 12; i++) ctx.fillRect(Math.round((i * 1024) / 12), SOFT_Y + 6, 1.5, 768 - SOFT_Y - 10);   // 12 unnamed softkeys (decision 8)
}
function paintRollScale(ctx, cx, cy, R) {
  arcStroke(ctx, cx, cy, R, -60, 60, C.white, 2);
  for (const d of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) radial(ctx, cx, cy, R, R + (Math.abs(d) % 30 === 0 ? 18 : 10), d, C.white, 2);
  poly(ctx, [cx, cy - R - 1, cx - 10, cy - R - 16, cx + 10, cy - R - 16], C.white, null);
}
function paintVsiStatic(ctx, Vs, cy) {
  const { x, y, w, h } = Vs, k = 140 / 2000;
  poly(ctx, [x, y + 20, x + 12, y, x + w, y, x + w, y + h, x + 12, y + h, x, y + h - 20], C.tape, null);
  for (let v = -2000; v <= 2000; v += 500) {
    const yy = cy - v * k, major = v % 1000 === 0;
    seg(ctx, x + 3, yy, x + 3 + (v === 0 ? 18 : major ? 13 : 8), yy, C.white, 2);
    if (major && v) text(ctx, String(Math.abs(v) / 1000), x + 22, yy, 17, C.white);
  }
}
function paintHsiStatic(ctx, H) {
  const { cx, cy, r } = H;
  ctx.beginPath(); ctx.arc(cx, cy, r + 2, 0, TAU); ctx.fillStyle = "rgba(18,20,24,0.9)"; ctx.fill();
  for (const d of [45, 135, 225, 315]) radial(ctx, cx, cy, r + 4, r + 14, d, C.white, 2);
  for (const d of [-18, -9, 9, 18]) radial(ctx, cx, cy, r + 6, r + 18, d, C.white, 2);   // turn rate: half and standard rate over 6 s
  poly(ctx, [cx, cy - r + 3, cx - 9, cy - r - 9, cx + 9, cy - r - 9], C.white, "#000", 1);  // lubber
  box(ctx, cx - 36, cy - r - 48, 72, 30, C.black, C.white, 1.5);
  box(ctx, cx - r - 132, cy - r + 30, 114, 28, C.black, C.dim, 1.5); text(ctx, "HDG", cx - r - 126, cy - r + 44, 15, C.white);
  box(ctx, cx + r + 18, cy - r + 30, 114, 28, C.black, C.dim, 1.5); text(ctx, "CRS", cx + r + 24, cy - r + 44, 15, C.white);
}
function paintPfdStatic(ctx, L) {
  paintTopStatic(ctx); paintSoftStatic(ctx);
  const { cx, cy, asi, alt } = L;
  ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(cx - 230, TOP_H + 2, 460, 30);           // AP / FD mode strip
  ctx.fillStyle = C.line; ctx.fillRect(cx - 76, TOP_H + 6, 1.5, 22); ctx.fillRect(cx + 75, TOP_H + 6, 1.5, 22);
  ctx.fillStyle = C.tape; ctx.fillRect(asi.x, asi.y, asi.w, asi.h); ctx.fillRect(alt.x, alt.y, alt.w, alt.h);
  box(ctx, asi.x, asi.y + asi.h + 2, asi.w, 26, C.black, C.dim, 1.5); text(ctx, "TAS", asi.x + 5, asi.y + asi.h + 15, 13, C.white);
  box(ctx, alt.x, alt.y - 30, alt.w, 28, C.black, C.dim, 1.5);
  box(ctx, alt.x, alt.y + alt.h + 2, alt.w, 26, C.black, C.dim, 1.5);
  paintVsiStatic(ctx, L.vsi, cy);
  paintRollScale(ctx, cx, cy, L.roll);
  paintHsiStatic(ctx, L.hsi);
  box(ctx, L.x0 + 8, 696, 132, 30, C.black, C.dim, 1.5); text(ctx, "OAT", L.x0 + 15, 711, 15, C.white);
}
function paintRose(ctx, r) {
  const c = r + 2;
  for (let d = 0; d < 360; d += 5) radial(ctx, c, c, r - (d % 10 === 0 ? 14 : 8), r, d, C.white, d % 10 === 0 ? 2 : 1.5);
  const card = { 0: "N", 90: "E", 180: "S", 270: "W" };
  for (let d = 0; d < 360; d += 30) {
    ctx.save(); ctx.translate(c, c); ctx.rotate(d * D2R);
    text(ctx, card[d] || String(d / 10), 0, -r + 30, d % 90 === 0 ? 23 : 19, C.white, "center");
    restore(ctx);
  }
}

// ---------------------------------------------------------------------------------------------------- engine strip
function eisLayout(K, variant) {
  const bars = []; let y = 172;
  const bar = (key, label, lo, hi, bands, digits, alarm) => { bars.push({ key, label, lo, hi, bands, digits, alarm, y }); y += 48; };
  const ffHi = Math.ceil((K.ff[1] * 1.5) / 5) * 5;
  bar("ff", "FFLOW GPH", 0, ffHi, [[K.ff[0], K.ff[1], C.green]], 1, null);
  const opHi = Math.ceil((K.oilPMax * 1.04) / 10) * 10;
  bar("oilP", "OIL PRES PSI", 0, opHi, [[K.oilPRed[0], K.oilPRed[1], C.red], [K.oilPGreen[0], K.oilPGreen[1], C.green], [K.oilPMax, opHi, C.red]], 0,
    (v) => v <= K.oilPRed[1] || v >= K.oilPMax);
  const ots = K.oilTGreen[1] - K.oilTGreen[0], otHi = Math.ceil((K.oilTMax + 0.05 * ots) / 10) * 10;
  bar("oilT", "OIL TEMP °F", Math.floor((K.oilTGreen[0] - 0.25 * ots) / 10) * 10, otHi, [[K.oilTGreen[0], K.oilTGreen[1], C.green], [K.oilTMax, otHi, C.red]], 0, (v) => v >= K.oilTMax);
  const chs = K.cht[1] - K.cht[0], chHi = Math.ceil((K.cht[1] + 0.05 * chs) / 10) * 10;
  bar("cht", "CHT °F", Math.floor((K.cht[0] - 0.25 * chs) / 10) * 10, chHi, [[K.cht[0], K.cht[1], C.green], [K.cht[1], chHi, C.red]], 0, (v) => v >= K.cht[1]);
  bar("egt", "EGT °F", K.egt[0], K.egt[1], [], 0, null);
  if (variant !== "2023+") { const vs = K.vac[1] - K.vac[0]; bar("vac", "VAC IN HG", K.vac[0] - 1.5 * vs, K.vac[1] + 1.5 * vs, [[K.vac[0], K.vac[1], C.green]], 1, null); }
  const fuelY = y + 4, elecY = fuelY + 74;
  return { bars, fuelY, elecY, hrsY: elecY + 4 * 24 + 6, dial: { cx: 117, cy: 92, r: 66 } };
}
const barX = (lo, hi, v) => BX + (clamp(v, lo, hi) - lo) / (hi - lo) * BW;
function paintEis(ctx, G, K) {   // EIS_W × EIS_H, origin at the top of the strip
  ctx.fillStyle = C.eis; ctx.fillRect(0, 0, EIS_W, EIS_H);
  ctx.fillStyle = C.line; ctx.fillRect(EIS_W - 2, 0, 2, EIS_H);
  const { cx, cy, r } = G.dial, A = (v) => -120 + (clamp(v, 0, K.rpmScale) / K.rpmScale) * 240;
  arcStroke(ctx, cx, cy, r, -120, 120, C.grey, 2);
  for (let v = 0; v <= K.rpmScale; v += 500) radial(ctx, cx, cy, r - (v % 1000 ? 6 : 11), r, A(v), C.white, 2);
  arcStroke(ctx, cx, cy, r, A(K.rpmMax), 120, C.red, 8);
  radial(ctx, cx, cy, r - 14, r + 6, A(K.rpmMax), C.red, 3);
  text(ctx, "RPM", cx, cy + 60, 15, C.grey, "center");
  for (const b of G.bars) {
    text(ctx, b.label, BX, b.y + 10, 14, C.grey);
    ctx.fillStyle = "#3a3f47"; ctx.fillRect(BX, b.y + 30, BW, 8);
    for (const [lo, hi, col] of b.bands) { const x0 = barX(b.lo, b.hi, lo), x1 = barX(b.lo, b.hi, hi); ctx.fillStyle = col; ctx.fillRect(x0, b.y + 30, Math.max(2, x1 - x0), 8); }
    ctx.fillStyle = C.white; ctx.fillRect(BX, b.y + 27, 1.5, 14); ctx.fillRect(BX + BW - 1.5, b.y + 27, 1.5, 14);
  }
  const fy = G.fuelY;
  text(ctx, "FUEL QTY GAL", BX, fy + 10, 14, C.grey);
  ctx.fillStyle = "#3a3f47"; ctx.fillRect(BX, fy + 28, BW, 8);
  ctx.fillStyle = C.red; ctx.fillRect(BX, fy + 28, Math.max(2, barX(0, K.tank, K.unusableTank) - BX), 8);
  ctx.fillStyle = C.white; for (let i = 0; i <= 4; i++) ctx.fillRect(BX + (i * BW) / 4 - (i === 4 ? 1.5 : 0), fy + 25, 1.5, 14);
  const ey = G.elecY;
  ctx.fillStyle = C.line; ctx.fillRect(BX, ey - 4, BW, 1.5);
  ["M BUS VOLTS", "E BUS VOLTS", "M BATT AMPS", "S BATT AMPS"].forEach((s, i) => text(ctx, s, BX, ey + 12 + i * 24, 14, C.grey));
  text(ctx, "ENG HRS", BX, G.hrsY + 12, 14, C.grey);
}
function eisValue(V, key) {
  const e = V.eng;
  return key === "ff" ? num(e.ff_gph) : key === "oilP" ? num(e.oilP) : key === "oilT" ? num(e.oilT_f) : key === "cht" ? num(e.cht_f) : key === "egt" ? num(e.egt_f) : V.vac;
}
// a red X over a value whose data is invalid (the G1000's way of showing it)
function redX(ctx, x, y, w, h) { seg(ctx, x, y, x + w, y + h, C.red, 3); seg(ctx, x, y + h, x + w, y, C.red, 3); }
function drawEisDyn(ctx, V, G, K, now) {   // origin at the top of the strip
  if (!V.eisOk) {   // no engine unit: every gauge of the strip crossed out, no pointer and no number
    const { cx, cy, r } = G.dial;
    redX(ctx, cx - r, cy - r, 2 * r, 2 * r);
    for (const b of G.bars) redX(ctx, BX, b.y + 2, BW, 40);
    redX(ctx, BX, G.fuelY + 2, BW, 58);
    redX(ctx, BX, G.elecY, BW, 4 * 24 - 4);
    redX(ctx, BX + BW - 60, G.hrsY, 60, 18);
    return;
  }
  const e = V.eng, rpm = Math.max(0, num(e.rpm));
  const { cx, cy, r } = G.dial, A = (v) => -120 + (clamp(v, 0, K.rpmScale) / K.rpmScale) * 240;
  const [glo, ghi] = K.tachGreen(V.alt);
  arcStroke(ctx, cx, cy, r, A(glo), A(ghi), C.green, 8);
  needle(ctx, cx, cy, A(rpm), r - 3, 8, 8, C.white);
  ctx.beginPath(); ctx.arc(cx, cy, 6, 0, TAU); ctx.fillStyle = "#30343b"; ctx.fill();
  const rs = String(Math.round(rpm / 10) * 10);
  if (rpm >= K.rpmRed) {
    if (Math.floor(now / 400) % 2) { box(ctx, cx - 44, cy + 17, 88, 30, C.red); text(ctx, rs, cx, cy + 32, 28, C.white, "center"); }
    else text(ctx, rs, cx, cy + 32, 28, C.red, "center");
  } else text(ctx, rs, cx, cy + 32, 28, C.white, "center");
  for (const b of G.bars) {
    const v = eisValue(V, b.key), x = barX(b.lo, b.hi, v);
    poly(ctx, [x, b.y + 30, x - 7, b.y + 18, x + 7, b.y + 18], C.white, "#000", 1);
    text(ctx, v.toFixed(b.digits), BX + BW, b.y + 10, 18, b.alarm && b.alarm(v) ? C.red : C.white, "right");
  }
  const fy = G.fuelY, f = V.fuel, L = Math.max(0, num(f.l_gal)), R = Math.max(0, num(f.r_gal));
  const xl = barX(0, K.tank, L), xr = barX(0, K.tank, R);
  poly(ctx, [xl, fy + 28, xl - 7, fy + 17, xl + 7, fy + 17], C.white, "#000", 1);
  poly(ctx, [xr, fy + 36, xr - 7, fy + 47, xr + 7, fy + 47], C.white, "#000", 1);
  const fc = (g) => (g <= K.unusableTank ? C.red : g < K.lowFuel ? C.amber : C.white);
  text(ctx, "L " + L.toFixed(1), BX, fy + 57, 17, fc(L)); text(ctx, R.toFixed(1) + " R", BX + BW, fy + 57, 17, fc(R), "right");
  const el = V.elec, ey = G.elecY, sgn = (a) => (a >= 0.05 ? "+" : "") + a.toFixed(1);
  const mv = V.eisV.mainV, ev = V.eisV.essV;
  text(ctx, mv.toFixed(1), BX + BW, ey + 12, 18, mv < K.lowVolts ? C.red : C.white, "right");
  text(ctx, ev.toFixed(1), BX + BW, ey + 36, 18, ev < K.lowVolts ? C.red : C.white, "right");
  text(ctx, sgn(num(el.battA)), BX + BW, ey + 60, 18, C.white, "right");
  text(ctx, sgn(num(el.stbyA)), BX + BW, ey + 84, 18, C.white, "right");
  text(ctx, num(e.hobbs_h).toFixed(1), BX + BW, G.hrsY + 12, 18, C.white, "right");
}

// ---------------------------------------------------------------------------------------------------- shared flight parts
const gradCache = new WeakMap();
function grads(ctx, span) {   // sky and ground gradients in the rotated attitude frame (reused: user-space coordinates)
  const key = "g" + span; let g = gradCache.get(ctx);
  if (!g) { g = {}; gradCache.set(ctx, g); }
  if (!g[key]) {
    const s = ctx.createLinearGradient(0, -span, 0, 0); s.addColorStop(0, C.sky0); s.addColorStop(1, C.sky1);
    const d = ctx.createLinearGradient(0, 0, 0, span); d.addColorStop(0, C.gnd0); d.addColorStop(1, C.gnd1);
    g[key] = { s, d };
  }
  return g[key];
}
// attitude background and pitch ladder. clip(ctx) builds the screen clip path.
function drawAttitude(ctx, clip, cx, cy, pitch, roll, ppd, ladder, lw, labelPx, span) {
  const g = grads(ctx, span);
  ctx.save(); clip(ctx); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-roll * D2R); ctx.translate(0, clamp(pitch, -90, 90) * ppd);
  ctx.fillStyle = g.s; ctx.fillRect(-1600, -3200, 3200, 3200);
  ctx.fillStyle = g.d; ctx.fillRect(-1600, 0, 3200, 3200);
  ctx.fillStyle = C.white; ctx.fillRect(-1600, -1, 3200, 2);
  restore(ctx);
  ctx.save(); ctx.beginPath(); ctx.rect(ladder[0], ladder[1], ladder[2], ladder[3]); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-roll * D2R); ctx.translate(0, pitch * ppd);
  const span2 = ladder[3] / ppd;
  ctx.beginPath();
  for (let p = Math.ceil((pitch - span2) / 2.5) * 2.5; p <= pitch + span2; p += 2.5) {
    if (Math.abs(p) < 0.01 || Math.abs(p) > 90) continue;
    const y = -p * ppd, w = (p % 10 === 0 ? 1 : p % 5 === 0 ? 0.5 : 0.22) * lw;
    ctx.moveTo(-w, y); ctx.lineTo(w, y);
  }
  ctx.strokeStyle = C.white; ctx.lineWidth = 2; ctx.stroke();
  for (let p = Math.ceil((pitch - span2) / 10) * 10; p <= pitch + span2; p += 10) {
    if (!p || Math.abs(p) > 90) continue;
    const y = -p * ppd, s = String(Math.abs(p));
    text(ctx, s, -lw - labelPx, y, labelPx, C.white, "center"); text(ctx, s, lw + labelPx, y, labelPx, C.white, "center");
  }
  restore(ctx);
}
function drawRollPointer(ctx, cx, cy, R, roll, slip, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-roll * D2R);
  poly(ctx, [0, -R + 1, -10 * s, -R + 16 * s, 10 * s, -R + 16 * s], C.white, "#000", 1);
  const o = clamp(slip, -1.5, 1.5) * 16 * s, y0 = -R + 19 * s, y1 = y0 + 6 * s;
  poly(ctx, [o - 11 * s, y0, o + 11 * s, y0, o + 13 * s, y1, o - 13 * s, y1], C.white, "#000", 1);
  restore(ctx);
}
function drawAcSymbol(ctx, cx, cy, s) {   // single-cue symbol, yellow, with the two horizon marks
  poly(ctx, [cx, cy, cx - 84 * s, cy + 30 * s, cx - 36 * s, cy + 30 * s, cx, cy + 13 * s, cx + 36 * s, cy + 30 * s, cx + 84 * s, cy + 30 * s], C.yellow, "#000", 2);
  box(ctx, cx - 152 * s, cy - 3.5 * s, 32 * s, 7 * s, C.yellow, "#000", 1.5);
  box(ctx, cx + 120 * s, cy - 3.5 * s, 32 * s, 7 * s, C.yellow, "#000", 1.5);
}
function drawFdBars(ctx, cx, cy, V, ppd) {
  const a = V.ap;
  const dp = typeof a.cmd_pitch_deg === "number" ? a.cmd_pitch_deg - V.pitch : 0;
  const dr = typeof a.cmd_roll_deg === "number" ? a.cmd_roll_deg - V.roll : 0;
  ctx.save(); ctx.translate(cx, cy - clamp(dp, -20, 20) * ppd); ctx.rotate(clamp(dr, -45, 45) * D2R);
  poly(ctx, [-96, 30, 0, -4, 96, 30, 86, 36, 0, 8, -86, 36], C.magenta, "#000", 1.5);
  restore(ctx);
}
// speed tape: T = {x, y, w, h}; o = { ppk (px per knot), s (scale of the readout and labels) }
function drawSpeedTape(ctx, T, ias, K, o) {
  const s = o.s, cy = T.y + T.h / 2, yOf = (v) => cy - (v - ias) * o.ppk, half = T.h / 2 / o.ppk;
  const vTop = ias + half, vBot = ias - half, right = T.x + T.w;
  ctx.save(); ctx.beginPath(); ctx.rect(T.x, T.y, T.w, T.h); ctx.clip();
  const band = (lo, hi, x, w, col) => {
    const a = Math.max(lo, vBot - 1), b = Math.min(hi, vTop + 1); if (b <= a) return;
    ctx.fillStyle = col; ctx.fillRect(x, yOf(b), w, yOf(a) - yOf(b));
  };
  const bw = 9 * s, bx = right - bw;
  band(K.redLow[0], K.redLow[1], bx, bw, C.red);
  band(K.green[0], K.green[1], bx, bw, C.green);
  band(K.yellow[0], K.yellow[1], bx, bw, C.yellow);
  band(K.white[0], K.white[1], bx - 6 * s, 5 * s, C.white);
  if (vTop > K.vne) {   // red and white blocks from the red line up
    const top = Math.max(T.y, yOf(vTop + 1)), bot = Math.min(T.y + T.h, yOf(K.vne));
    ctx.fillStyle = C.red; ctx.fillRect(bx, top, bw, bot - top);
    ctx.fillStyle = C.white; for (let y = bot - 12 * s; y > top - 12 * s; y -= 16 * s) ctx.fillRect(bx, y, bw, 7 * s);
    ctx.fillStyle = C.red; ctx.fillRect(bx - 10 * s, yOf(K.vne) - 1.5 * s, bw + 10 * s, 3 * s);
  }
  const tx = bx - 8 * s;
  ctx.beginPath();
  for (let v = Math.max(K.tapeMin, Math.ceil(vBot / 5) * 5); v <= vTop; v += 5) { const y = yOf(v); ctx.moveTo(tx - (v % 10 ? 8 : 15) * s, y); ctx.lineTo(tx, y); }
  ctx.strokeStyle = C.white; ctx.lineWidth = 2 * s; ctx.stroke();
  for (let v = Math.max(K.tapeMin, Math.ceil(vBot / 10) * 10); v <= vTop; v += 10) text(ctx, String(v), tx - 20 * s, yOf(v), 22 * s, C.white, "right");
  restore(ctx);
  // readout: black box pointing at the attitude, the last digit rolls
  const x0 = T.x + 3 * s, xd = right - 27 * s, xe = right - 4 * s, xp = right + 9 * s, h1 = 21 * s, h2 = 33 * s;
  poly(ctx, [x0, cy - h1, xd, cy - h1, xd, cy - h2, xe, cy - h2, xe, cy - 10 * s, xp, cy, xe, cy + 10 * s, xe, cy + h2, xd, cy + h2, xd, cy + h1, x0, cy + h1], C.black, C.white, 1.5);
  if (ias < K.tapeMin) { text(ctx, "---", (x0 + xe) / 2, cy, 26 * s, C.white, "center"); return; }
  const v = Math.max(0, ias), whole = Math.floor(v), frac = v - whole, unit = whole % 10, col = v >= K.vne ? C.red : C.white;
  if (whole >= 10) text(ctx, String(Math.floor(whole / 10)), xd - 1, cy, 30 * s, col, "right");
  ctx.save(); ctx.beginPath(); ctx.rect(xd, cy - h2 + 1, xe - xd, 2 * h2 - 2); ctx.clip();
  for (let k = -1; k <= 2; k++) text(ctx, String((unit + k + 10) % 10), (xd + xe) / 2, cy + (frac - k) * 27 * s, 30 * s, col, "center");
  restore(ctx);
}
// altitude tape: o = { ppf (px per foot), s, step (the rolling digits step, view.units.altStep) }
function drawAltTape(ctx, T, alt, sel, o) {
  const s = o.s, cy = T.y + T.h / 2, yOf = (a) => cy - (a - alt) * o.ppf, half = T.h / 2 / o.ppf;
  ctx.save(); ctx.beginPath(); ctx.rect(T.x, T.y, T.w, T.h); ctx.clip();
  ctx.beginPath();
  for (let a = Math.ceil((alt - half) / 20) * 20; a <= alt + half; a += 20) { const y = yOf(a); ctx.moveTo(T.x, y); ctx.lineTo(T.x + (a % 100 ? 8 : 15) * s, y); }
  ctx.strokeStyle = C.white; ctx.lineWidth = 2 * s; ctx.stroke();
  for (let a = Math.ceil((alt - half) / 100) * 100; a <= alt + half; a += 100) text(ctx, String(a), T.x + 20 * s, yOf(a), 21 * s, C.white);
  if (typeof sel === "number" && Number.isFinite(sel)) {
    const y = clamp(yOf(sel), T.y + 10, T.y + T.h - 10);
    poly(ctx, [T.x, y - 13 * s, T.x + 11 * s, y - 13 * s, T.x + 11 * s, y - 5 * s, T.x + 5 * s, y, T.x + 11 * s, y + 5 * s, T.x + 11 * s, y + 13 * s, T.x, y + 13 * s], C.cyan, null);
  }
  restore(ctx);
  const xp = T.x - 9 * s, xa = T.x + 4 * s, xd = T.x + T.w - 38 * s, xe = T.x + T.w + 4 * s, h1 = 21 * s, h2 = 33 * s;
  poly(ctx, [xp, cy, xa, cy - 10 * s, xa, cy - h1, xd, cy - h1, xd, cy - h2, xe, cy - h2, xe, cy + h2, xd, cy + h2, xd, cy + h1, xa, cy + h1, xa, cy + 10 * s], C.black, C.white, 1.5);
  const step = o.step;
  if (alt < 0) { text(ctx, String(Math.round(alt / step) * step), (xa + xe) / 2, cy, 24 * s, C.white, "center"); return; }
  if (alt >= 100) text(ctx, String(Math.floor(alt / 100)), xd - 1, cy, 28 * s, C.white, "right");
  const base = Math.floor(alt / step) * step, frac = (alt - base) / step;
  ctx.save(); ctx.beginPath(); ctx.rect(xd, cy - h2 + 1, xe - xd, 2 * h2 - 2); ctx.clip();
  for (let k = -1; k <= 2; k++) {
    const val = base + k * step; if (val < 0) continue;
    text(ctx, String(val % 100).padStart(2, "0"), (xd + xe) / 2, cy + (frac - k) * 24 * s, 22 * s, C.white, "center");
  }
  restore(ctx);
}

// ---------------------------------------------------------------------------------------------------- PFD dynamic parts
function drawVsi(ctx, L, V) {
  const { x, w } = L.vsi, cy = L.cy, k = 140 / 2000, a = V.ap;
  if ((a.on || a.fd) && a.vmode === "VS" && typeof a.vs_fpm === "number") {
    const y = cy - clamp(a.vs_fpm, -2000, 2000) * k;
    poly(ctx, [x + 1, y - 9, x + 9, y - 9, x + 9, y - 4, x + 5, y, x + 9, y + 4, x + 9, y + 9, x + 1, y + 9], C.cyan, null);
    box(ctx, x, L.vsi.y - 26, w + 2, 22, C.black, C.dim, 1); text(ctx, String(Math.round(a.vs_fpm)), x + w / 2 + 1, L.vsi.y - 15, 15, C.cyan, "center");
  }
  const y = cy - clamp(V.vs, -2150, 2150) * k;
  poly(ctx, [x + 2, y, x + 13, y - 12, x + w + 5, y - 12, x + w + 5, y + 12, x + 13, y + 12], C.black, C.white, 1.5);
  if (Math.abs(V.vs) >= 100) text(ctx, String(Math.round(Math.abs(V.vs) / 50) * 50), x + 13 + (w - 8) / 2, y, 15, C.white, "center");
}
function drawHsi(ctx, H, V, rose) {
  const { cx, cy, r } = H, hdg = V.hdg;
  if (!V.ahrsOk) {   // IM 3-20: red X over the HSI; the selected heading and course stay (pilot settings)
    ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, TAU); ctx.fillStyle = C.black; ctx.fill();
    redX(ctx, cx - r, cy - r, 2 * r, 2 * r);
    text(ctx, "---°", cx + 2, cy - r - 32, 24, C.white, "center");
    const b = num(V.ap.hdg_bug_deg, NaN), c = num(V.nav.crs_deg, NaN);
    text(ctx, Number.isFinite(b) ? hdg3(b) + "°" : "---°", cx - r - 26, cy - r + 44, 20, C.cyan, "right");
    text(ctx, Number.isFinite(c) ? hdg3(c) + "°" : "---°", cx + r + 126, cy - r + 44, 20, C.green, "right");
    return;
  }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-hdg * D2R); ctx.drawImage(rose, -rose.width / 2, -rose.height / 2); restore(ctx);
  const crs = num(V.nav.crs_deg, NaN);
  if (Number.isFinite(crs)) {   // course pointer (NAV1, green) with the deviation bar and dots
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(sdiff(crs, hdg) * D2R);
    ctx.strokeStyle = C.white; ctx.lineWidth = 2;
    for (const dx of [-0.5, -0.25, 0.25, 0.5]) { ctx.beginPath(); ctx.arc(dx * r, 0, 5, 0, TAU); ctx.stroke(); }
    const dev = clamp(num(V.nav.cdi_dots), -2.5, 2.5) * 0.25 * r;
    ctx.strokeStyle = C.green; ctx.lineWidth = 6; ctx.lineCap = "butt"; ctx.beginPath();
    ctx.moveTo(0, -0.44 * r); ctx.lineTo(0, -r + 30); ctx.moveTo(0, 0.44 * r); ctx.lineTo(0, r - 12); ctx.moveTo(dev, -0.38 * r); ctx.lineTo(dev, 0.38 * r);
    ctx.stroke();
    poly(ctx, [0, -r + 9, -12, -r + 32, 12, -r + 32], C.green, null);
    restore(ctx);
  }
  const bug = num(V.ap.hdg_bug_deg, NaN);
  if (Number.isFinite(bug)) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(sdiff(bug, hdg) * D2R);
    poly(ctx, [-11, -r - 1, 11, -r - 1, 11, -r + 10, 5, -r + 10, 0, -r + 4, -5, -r + 10, -11, -r + 10], C.cyan, "#000", 1);
    restore(ctx);
  }
  const trend = V.turn * 6;   // heading in 6 s
  if (Math.abs(trend) > 0.3) {
    const a = clamp(trend, -26, 26) * D2R;
    ctx.beginPath(); ctx.arc(cx, cy, r + 12, -Math.PI / 2, -Math.PI / 2 + a, a < 0); ctx.strokeStyle = C.magenta; ctx.lineWidth = 5; ctx.stroke();
    if (Math.abs(trend) > 26) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      poly(ctx, [Math.sign(trend) * 10, -r - 12, 0, -r - 20, 0, -r - 4], C.magenta, null);
      restore(ctx);
    }
  }
  planeShape(ctx, cx, cy, 0, 0.95);
  text(ctx, hdg3(hdg) + "°", cx + 2, cy - r - 32, 24, C.white, "center");
  text(ctx, Number.isFinite(bug) ? hdg3(bug) + "°" : "---°", cx - r - 26, cy - r + 44, 20, C.cyan, "right");
  text(ctx, Number.isFinite(crs) ? hdg3(crs) + "°" : "---°", cx + r + 126, cy - r + 44, 20, C.green, "right");
}
function drawTopDyn(ctx, V) {
  const r = V.radio, nav = radioPairs(r, "nav"), com = radioPairs(r, "com"), mic = r.mic === "COM2" ? 1 : 0;
  for (let i = 0; i < 2; i++) {
    const y = i ? ROW2 : ROW1;
    text(ctx, freq(nav[i][1], 2), 144, y, 20, C.white, "right");
    text(ctx, freq(nav[i][0], 2), 180, y, 20, i === 0 ? C.green : C.white);
    text(ctx, freq(com[i][0], 3), 850, y, 20, i === mic ? C.green : C.white, "right");
    text(ctx, freq(com[i][1], 3), 962, y, 20, C.white, "right");
    text(ctx, i ? "COM2" : "COM1", 1016, y, 15, i === mic ? C.green : C.white, "right");
  }
  if (r.tx) { const y = mic ? ROW2 : ROW1; box(ctx, 734, y - 10, 34, 20, C.green, null, 0, 3); text(ctx, "TX", 751, y + 1, 14, C.black, "center"); }
  text(ctx, Math.round(Math.max(0, V.gs)) + "KT", 346, ROW1, 18, C.magenta);
  text(ctx, hdg3(V.trk) + "°", 504, ROW1, 18, C.magenta);
}
function drawAfcs(ctx, L, V) {
  const a = V.ap, y = TOP_H + 18, cx = L.cx;
  if (!(a.on || a.fd)) return;
  text(ctx, a.lmode || "ROL", cx - 120, y, 21, C.green, "center");
  if (a.armed_l) text(ctx, String(a.armed_l), cx - 200, y, 18, C.white, "center");
  if (a.on) text(ctx, "AP", cx, y, 21, C.green, "center");
  const vm = a.vmode || "PIT";
  text(ctx, vm, cx + 104, y, 21, C.green, "center");
  let ref = "";
  if (vm === "VS" && typeof a.vs_fpm === "number") ref = (a.vs_fpm > 0 ? "+" : "") + Math.round(a.vs_fpm) + "FPM";
  else if (vm === "ALT") { const h = num(a.alt_ref_ft, num(a.alt_sel_ft, NaN)); if (Number.isFinite(h)) ref = Math.round(h) + "FT"; }
  if (ref) text(ctx, ref, cx + 134, y, 18, C.white, "left", 700, 92);
  else if (a.armed_v) text(ctx, String(a.armed_v), cx + 180, y, 18, C.white, "center");
}
function drawAnnun(ctx, L, V, K) {
  const act = V.annun.map(String);
  if (!act.length) return;
  const ord = (n) => { const i = K.annunOrder.indexOf(n); return i < 0 ? 99 : i; };
  act.sort((a, b) => (K.annunRed.has(b) - K.annunRed.has(a)) || ord(a) - ord(b));
  const A = L.ann, h = act.length * 25 + 8;
  box(ctx, A.x, A.y, A.w, h, C.black, C.dim, 1.5);
  act.forEach((n, i) => text(ctx, n, A.x + 6, A.y + 17 + i * 25, 16, K.annunRed.has(n) ? C.red : C.amber, "left", 700, A.w - 12));
}

// ---------------------------------------------------------------------------------------------------- the factory
/**
 * @param {{ P: { v(id: string): any, has?(id: string): boolean, tachGreen?(altFt: number): number[] }, variant?: string, airport?: object }} opts
 */
export function createDisplays({ P, variant = "2017-2022", airport = null } = {}) {
  const K = readParams(P);
  const defVariant = variant === "2023+" ? "2023+" : "2017-2022";
  const cv = {}, cx2 = {};
  for (const n of NAMES) { cv[n] = makeCanvas(DISPLAY_SIZES[n][0], DISPLAY_SIZES[n][1]); cx2[n] = cv[n].getContext("2d"); }
  let cache = new Map();
  const layer = (key, w, h, paint) => {
    let c = cache.get(key);
    if (!c) { c = makeCanvas(w, h); const g = c.getContext("2d"); paint(g); cache.set(key, c); }
    return c;
  };
  const eisLay = { "2017-2022": eisLayout(K, "2017-2022"), "2023+": eisLayout(K, "2023+") };
  const eisLayer = (vr) => layer("eis" + vr, EIS_W, EIS_H, (g) => paintEis(g, eisLay[vr], K));
  const pfdLayer = (rev) => layer(rev ? "pfd-rev" : "pfd", 1024, 768, (g) => paintPfdStatic(g, rev ? LAY.rev : LAY.norm));
  const roseLayer = () => layer("rose", 244, 244, (g) => paintRose(g, 120));
  const aptIds = new WeakMap(); let aptN = 0;
  const aptId = (o) => { if (!o || typeof o !== "object") return 0; let i = aptIds.get(o); if (!i) { i = ++aptN; aptIds.set(o, i); } return i; };
  let sig = {}, next = {}, lastBig = "", flagSince = null;
  const stat = {}; const resetStats = () => { for (const n of NAMES) stat[n] = { count: 0, sum: 0, max: 0 }; }; resetStats();

  // ------------------------------------------------ PFD (also the reversionary MFD)
  function drawPfd(ctx, V, rev, now) {
    const L = rev ? LAY.rev : LAY.norm;
    if (V.ahrsOk) drawAttitude(ctx, (g) => { g.beginPath(); g.rect(L.x0, TOP_H, 1024 - L.x0, SOFT_Y - TOP_H); }, L.cx, L.cy, V.pitch, V.roll, L.ppd, L.ladder, 60, 18, 700);
    else { ctx.fillStyle = C.black; ctx.fillRect(L.x0, TOP_H, 1024 - L.x0, SOFT_Y - TOP_H); }
    ctx.drawImage(pfdLayer(rev), 0, 0);
    if (rev) {
      ctx.drawImage(eisLayer(V.variant), 0, TOP_H);
      ctx.save(); ctx.translate(0, TOP_H); drawEisDyn(ctx, V, eisLay[V.variant], K, now); restore(ctx);
    }
    if (V.ahrsOk) {
      drawRollPointer(ctx, L.cx, L.cy, L.roll, V.roll, V.slip, 1);
      if (V.ap.fd || V.ap.on) drawFdBars(ctx, L.cx, L.cy, V, L.ppd);
      drawAcSymbol(ctx, L.cx, L.cy, 1);
    } else {   // IM 3-20: red X over the attitude indicator (between the tapes, down to the HSI)
      const x0 = L.asi.x + L.asi.w + 12, x1 = L.alt.x - 12, y0 = TOP_H + 40, y1 = L.hsi.cy - L.hsi.r - 60;
      redX(ctx, x0, y0, x1 - x0, y1 - y0);
    }
    if (V.adcOk) {
      drawSpeedTape(ctx, L.asi, V.ias, K, { ppk: 6, s: 1 });
      drawAltTape(ctx, L.alt, V.alt, num(V.ap.alt_sel_ft, NaN), { ppf: 0.6, s: 1, step: V.altStep });
      drawVsi(ctx, L, V);
    } else {   // IM 3-19: red X over the airspeed and altitude indicators (and the vertical speed, from the same computer)
      for (const T of [L.asi, L.alt, L.vsi]) { box(ctx, T.x, T.y, T.w, T.h, C.black, C.dim, 1); redX(ctx, T.x, T.y, T.w, T.h); }
    }
    drawHsi(ctx, L.hsi, V, roseLayer());
    drawTopDyn(ctx, V);
    drawAfcs(ctx, L, V);
    drawAnnun(ctx, L, V, K);
    const { asi, alt } = L, sel = num(V.ap.alt_sel_ft, NaN), baro = num(V.nav.baro_inhg, NaN);
    text(ctx, V.adcOk ? Math.round(Math.max(0, V.tas)) + "KT" : "---KT", asi.x + asi.w - 5, asi.y + asi.h + 15, 18, C.white, "right");
    if (Number.isFinite(sel)) {
      poly(ctx, [alt.x + 6, alt.y - 26, alt.x + 15, alt.y - 26, alt.x + 15, alt.y - 19, alt.x + 11, alt.y - 16, alt.x + 15, alt.y - 13, alt.x + 15, alt.y - 6, alt.x + 6, alt.y - 6], C.cyan, null);
      text(ctx, String(Math.round(sel)), alt.x + alt.w - 6, alt.y - 15, 20, C.cyan, "right");
    }
    text(ctx, Number.isFinite(baro) ? baro.toFixed(2) + "IN" : "--.--IN", alt.x + alt.w / 2, alt.y + alt.h + 15, 18, C.cyan, "center");
    text(ctx, V.oat === null || !V.adcOk ? "--°C" : Math.round(V.oat) + "°C", L.x0 + 132, 711, 18, C.white, "right");
  }

  // ------------------------------------------------ MFD: engine strip + north-up airport map
  const MAP = { x: EIS_W, y: TOP_H + 26, w: 1024 - EIS_W, h: SOFT_Y - TOP_H - 26 };
  const mfdLayer = (vr) => layer("mfd" + vr, 1024, 768, (g) => {
    paintTopStatic(g); paintSoftStatic(g);
    g.drawImage(eisLayer(vr), 0, TOP_H);
    g.fillStyle = "#23272e"; g.fillRect(EIS_W, TOP_H, 1024 - EIS_W, 26);
    text(g, "MAP - NAVIGATION MAP", EIS_W + (1024 - EIS_W) / 2, TOP_H + 13, 16, C.white, "center");
    g.fillStyle = C.map; g.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
    text(g, "NORTH UP", 1016, MAP.y + 16, 15, C.white, "right");
  });
  const ringNm = (V) => num(V.map.range_nm, 0) || (V.gs < 35 ? 0.25 : V.gs < 80 ? 0.5 : 1);
  function drawMap(ctx, V) {
    const apt = (V.map.airport && typeof V.map.airport === "object" ? V.map.airport : null) || airport || PLACEHOLDER_AIRPORT;
    const nm = ringNm(V), ringPx = 200, ppm = ringPx / (nm * 1852);
    const mcx = MAP.x + MAP.w / 2, mcy = MAP.y + MAP.h / 2 + 20, ax = num(V.map.x_m), az = num(V.map.z_m);
    const sx = (x) => mcx + (x - ax) * ppm, sy = (z) => mcy + (z - az) * ppm;
    ctx.save(); ctx.beginPath(); ctx.rect(MAP.x, MAP.y, MAP.w, MAP.h); ctx.clip();
    for (const rp of apt.ramps || []) {
      if (Array.isArray(rp.points) && rp.points.length > 2) poly(ctx, rp.points.flatMap(([x, z]) => [sx(x), sy(z)]), C.ramp, null);
      else if (typeof rp.w_m === "number") { ctx.fillStyle = C.ramp; ctx.fillRect(sx(num(rp.x_m) - rp.w_m / 2), sy(num(rp.z_m) - num(rp.h_m) / 2), rp.w_m * ppm, num(rp.h_m) * ppm); }
    }
    for (const tw of apt.taxiways || []) {
      if (!Array.isArray(tw.points) || tw.points.length < 2) continue;
      ctx.beginPath(); tw.points.forEach(([x, z], i) => (i ? ctx.lineTo(sx(x), sy(z)) : ctx.moveTo(sx(x), sy(z))));
      ctx.strokeStyle = C.taxi; ctx.lineWidth = Math.max(2, num(tw.width_m, 10) * ppm); ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
    }
    for (const rw of apt.runways || []) {
      let x, z, h, len;
      if (Array.isArray(rw.a) && Array.isArray(rw.b)) { x = (rw.a[0] + rw.b[0]) / 2; z = (rw.a[1] + rw.b[1]) / 2; h = Math.atan2(rw.b[0] - rw.a[0], -(rw.b[1] - rw.a[1])) / D2R; len = Math.hypot(rw.b[0] - rw.a[0], rw.b[1] - rw.a[1]); }
      else { x = num(rw.x_m); z = num(rw.z_m); h = num(rw.hdg_deg, 90); len = num(rw.length_m, 900); }
      const dx = Math.sin(h * D2R), dz = -Math.cos(h * D2R), hw = Math.max(1.6, (num(rw.width_m, 22.86) * ppm) / 2), hl = (len / 2) * ppm;
      const X = sx(x), Z = sy(z);
      poly(ctx, [X - dx * hl - dz * hw, Z - dz * hl + dx * hw, X + dx * hl - dz * hw, Z + dz * hl + dx * hw, X + dx * hl + dz * hw, Z + dz * hl - dx * hw, X - dx * hl + dz * hw, Z - dz * hl - dx * hw], C.runway, null);
      if (hw > 4) { ctx.setLineDash([10, 8]); seg(ctx, X - dx * (hl - 6), Z - dz * (hl - 6), X + dx * (hl - 6), Z + dz * (hl - 6), "#f4f4f4", 1.5); ctx.setLineDash([]); }
      const ids = Array.isArray(rw.ids) ? rw.ids : [];
      if (ids[0]) text(ctx, String(ids[0]), X - dx * (hl + 18), Z - dz * (hl + 18), 17, C.white, "center");
      if (ids[1]) text(ctx, String(ids[1]), X + dx * (hl + 18), Z + dz * (hl + 18), 17, C.white, "center");
    }
    ctx.setLineDash([9, 7]); ctx.beginPath(); ctx.arc(mcx, mcy, ringPx, 0, TAU); ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);
    const lab = (nm < 1 ? String(nm).replace(/^0/, "") : String(nm)) + "NM";
    const [lx, ly] = polar(mcx, mcy, ringPx, 45);
    box(ctx, lx + 4, ly - 26, 66, 24, "rgba(0,0,0,0.75)", C.dim, 1); text(ctx, lab, lx + 37, ly - 14, 16, C.white, "center");
    planeShape(ctx, mcx, mcy, num(V.map.hdg_deg, V.hdg), 0.7);
    restore(ctx);
    box(ctx, 1024 - 84, SOFT_Y - 34, 76, 26, C.black, C.dim, 1); text(ctx, lab, 1024 - 46, SOFT_Y - 21, 16, C.white, "center");
  }
  function drawMfd(ctx, V, now) {
    ctx.drawImage(mfdLayer(V.variant), 0, 0);
    drawTopDyn(ctx, V);
    ctx.save(); ctx.translate(0, TOP_H); drawEisDyn(ctx, V, eisLay[V.variant], K, now); restore(ctx);
    drawMap(ctx, V);
  }

  // ------------------------------------------------ GI 275 (2023+): attitude with speed and altitude tapes around it
  const GI = { c: 256, R: 246, spd: { x: 42, y: 146, w: 88, h: 220 }, alt: { x: 384, y: 146, w: 86, h: 220 } };
  const giLayer = () => layer("gi", 512, 512, (g) => {
    g.beginPath(); g.rect(0, 0, 512, 512); g.arc(GI.c, GI.c, GI.R, 0, TAU, true); g.fillStyle = C.black; g.fill();
    g.beginPath(); g.arc(GI.c, GI.c, GI.R, 0, TAU); g.strokeStyle = "#30343b"; g.lineWidth = 4; g.stroke();
    g.fillStyle = C.tape; g.fillRect(GI.spd.x, GI.spd.y, GI.spd.w, GI.spd.h); g.fillRect(GI.alt.x, GI.alt.y, GI.alt.w, GI.alt.h);
    paintRollScale(g, GI.c, GI.c, 150);
    box(g, GI.c - 46, 24, 92, 34, C.black, C.white, 1.5);
    box(g, GI.c - 66, 446, 132, 30, C.black, C.dim, 1.5);
  });
  function drawGi(ctx, V) {
    const s = V.sb, c = GI.c;
    ctx.fillStyle = C.black; ctx.fillRect(0, 0, 512, 512);
    drawAttitude(ctx, (g) => { g.beginPath(); g.arc(c, c, GI.R, 0, TAU); }, c, c, s.pitch, s.roll, 5.2, [c - 92, c - 112, 184, 210], 40, 15, 420);
    ctx.drawImage(giLayer(), 0, 0);
    drawRollPointer(ctx, c, c, 150, s.roll, V.slip, 0.8);
    drawAcSymbol(ctx, c, c, 0.55);
    drawSpeedTape(ctx, GI.spd, s.ias, K, { ppk: 3.6, s: 0.82 });
    drawAltTape(ctx, GI.alt, s.alt, NaN, { ppf: 0.36, s: 0.82, step: V.altStep });
    text(ctx, hdg3(V.hdg) + "°", c + 2, 42, 26, C.white, "center");
    const b = num(V.nav.gi275_baro_inhg, NaN), g = V.nav.gi275 || {};
    text(ctx, !Number.isFinite(b) ? "--.--IN" : g.unit === "HPA" && Number.isFinite(g.hpa) ? g.hpa + "HPA" : b.toFixed(2) + "IN", c, 462, 21, C.cyan, "center");
    if (V.giBatt) {   // running on its own battery
      box(ctx, 96, 410, 40, 20, null, C.amber, 2, 2); ctx.fillStyle = C.amber; ctx.fillRect(136, 416, 4, 8); ctx.fillRect(100, 414, 22, 12);
      text(ctx, "BATT", 116, 444, 16, C.amber, "center");
    }
    if (g.menu && Array.isArray(g.menu.items)) {   // the knob's menu (sim/systems.js GI275_MENU): the highlighted item boxed in cyan
      const items = g.menu.items, w = 260, rh = 40, h = 64 + items.length * rh, x = c - w / 2, y = c - h / 2;
      box(ctx, x, y, w, h, "rgba(0,0,0,0.88)", C.white, 2, 4);
      text(ctx, "MENU", c, y + 22, 18, C.white, "center");
      items.forEach((it, i) => {
        const yy = y + 48 + i * rh, on = i === g.menu.item;
        if (on) box(ctx, x + 14, yy - 2, w - 28, rh - 6, null, C.cyan, 2, 3);
        text(ctx, it === "BARO UNITS" ? `BARO UNITS  ${g.unit === "HPA" ? "HPA" : "IN"}` : it, c, yy + rh / 2 - 5, 18, on ? C.cyan : C.white, "center");
      });
      if (Number.isFinite(g.batt_pct)) text(ctx, `BATT ${g.batt_pct}%`, c, y + h - 10, 15, C.grey, "center");
    }
  }

  // ------------------------------------------------ mechanical standby dials (2017-2022), one atlas
  const ASI_A = (v) => -150 + ((clamp(v, 40, 200) - 40) / 160) * 300;   // dial scale 40..200 kt over 300° (UI, as the flat cockpit)
  const sbLayer = () => layer("sb", 768, 256, (g) => {
    g.fillStyle = "#0a0b0d"; g.fillRect(0, 0, 768, 256);
    for (const x of [128, 384, 640]) {
      g.beginPath(); g.arc(x, 128, 124, 0, TAU); g.fillStyle = "#1c1e22"; g.fill();
      g.beginPath(); g.arc(x, 128, 117, 0, TAU); g.fillStyle = "#101114"; g.fill();
    }
    let cx = 128;   // airspeed
    arcStroke(g, cx, 128, 89, ASI_A(K.white[0]), ASI_A(K.white[1]), C.white, 5);
    arcStroke(g, cx, 128, 98, ASI_A(K.green[0]), ASI_A(K.green[1]), "#2fb457", 7);
    arcStroke(g, cx, 128, 98, ASI_A(K.yellow[0]), ASI_A(K.yellow[1]), "#e3b52c", 7);
    radial(g, cx, 128, 84, 114, ASI_A(K.vne), C.red, 4);
    for (let v = 40; v <= 200; v += 10) radial(g, cx, 128, v % 20 ? 106 : 101, 114, ASI_A(v), C.white, v % 20 ? 1.5 : 2.5);
    for (let v = 40; v <= 200; v += 20) { const [x, y] = polar(cx, 128, 70, ASI_A(v)); text(g, String(v), x, y, 17, C.white, "center"); }
    text(g, "KNOTS", cx, 128 + 40, 13, C.grey, "center", 400);
    cx = 640;   // altimeter
    for (let i = 0; i < 50; i++) radial(g, cx, 128, i % 5 ? 107 : 99, 114, i * 7.2, C.white, i % 5 ? 1.5 : 2.5);
    for (let i = 0; i < 10; i++) { const [x, y] = polar(cx, 128, 84, i * 36); text(g, String(i), x, y, 22, C.white, "center"); }
    box(g, cx + 36, 115, 58, 26, C.black, "#6a7078", 1.5);
    text(g, "ALT", cx, 128 - 40, 13, C.grey, "center", 400);
    g.beginPath(); g.arc(384, 128, 101, 0, TAU); g.fillStyle = "#000"; g.fill();
  });
  const aiCaseLayer = () => layer("aicase", 256, 256, (g) => {
    const c = 128;
    g.beginPath(); g.rect(0, 0, 256, 256); g.arc(c, c, 100, 0, TAU, true); g.fillStyle = "#16181c"; g.fill("evenodd");
    g.beginPath(); g.arc(c, c, 120, 0, TAU); g.arc(c, c, 256, 0, TAU, true); g.fillStyle = "#0a0b0d"; g.fill("evenodd");
    g.beginPath(); g.arc(c, c, 120, 0, TAU); g.strokeStyle = "#2a2d33"; g.lineWidth = 5; g.stroke();
    for (const d of [-90, -60, -30, -20, -10, 10, 20, 30, 60, 90]) radial(g, c, c, 101, Math.abs(d) % 30 === 0 ? 117 : 110, d, C.white, 2.5);
    poly(g, [c, c - 101, c - 8, c - 116, c + 8, c - 116], C.white, null);
    g.lineCap = "round"; seg(g, c - 68, c, c - 26, c, C.orange, 6); seg(g, c + 26, c, c + 68, c, C.orange, 6);
    g.beginPath(); g.moveTo(c - 26, c); g.lineTo(c - 13, c + 13); g.lineTo(c, c + 2); g.lineTo(c + 13, c + 13); g.lineTo(c + 26, c); g.strokeStyle = C.orange; g.lineWidth = 5; g.stroke();
    g.beginPath(); g.arc(c, c, 4.5, 0, TAU); g.fillStyle = C.orange; g.fill();
    g.lineCap = "butt";
  });
  function drawStandby(ctx, V, now) {
    const s = V.sb, tsec = Number.isFinite(V.t) ? V.t : now / 1000;
    ctx.drawImage(sbLayer(), 0, 0);
    let pitch = s.pitch, roll = s.roll;
    if (s.aiFlag) {   // the vacuum gyro winds down: the horizon wanders more and more (deterministic in time)
      if (flagSince === null) flagSince = tsec;
      const k = clamp((tsec - flagSince) / 8, 0, 1);
      roll += k * (38 * Math.sin(0.23 * tsec) + 22 * Math.sin(0.61 * tsec + 1));
      pitch += k * (11 * Math.sin(0.37 * tsec + 2));
    } else flagSince = null;
    const c = 384, ppd = 3.3;
    ctx.save(); ctx.beginPath(); ctx.arc(c, 128, 101, 0, TAU); ctx.clip();
    ctx.translate(c, 128); ctx.rotate(-roll * D2R); ctx.translate(0, clamp(pitch, -60, 60) * ppd);
    ctx.fillStyle = "#3a8de0"; ctx.fillRect(-300, -600, 600, 600); ctx.fillStyle = "#8a5a2c"; ctx.fillRect(-300, 0, 600, 600);
    ctx.fillStyle = C.white; ctx.fillRect(-300, -1.5, 600, 3);
    ctx.beginPath();
    for (const p of [-20, -15, -10, -5, 5, 10, 15, 20]) { const w = p % 10 ? 13 : 27; ctx.moveTo(-w, -p * ppd); ctx.lineTo(w, -p * ppd); }
    ctx.strokeStyle = C.white; ctx.lineWidth = 2; ctx.stroke();
    ctx.translate(0, -clamp(pitch, -60, 60) * ppd);   // the bank pointer sits on the rotating dial, not on the pitch ball
    poly(ctx, [0, -98, -8, -84, 8, -84], C.orange, null);
    restore(ctx);
    ctx.drawImage(aiCaseLayer(), 256, 0);
    if (s.aiFlag) {   // red/white low-vacuum flag; it reads "GYRO" (IM 7-60)
      ctx.save(); ctx.translate(c - 58, 128 - 54); ctx.rotate(-0.35);
      ctx.fillStyle = C.red; ctx.fillRect(-30, -11, 60, 22); ctx.fillStyle = C.white; for (let x = -26; x < 30; x += 14) ctx.fillRect(x, -11, 6, 22);
      box(ctx, -21, -8, 42, 16, C.red, null); text(ctx, "GYRO", 0, 0.5, 12, C.white, "center");
      restore(ctx);
    }
    needle(ctx, 128, 128, ASI_A(s.ias), 106, 9, 18, C.white);
    ctx.beginPath(); ctx.arc(128, 128, 8, 0, TAU); ctx.fillStyle = "#2b2e33"; ctx.fill();
    const a = s.alt, m = (v, d) => ((v % d) + d) % d;
    text(ctx, num(V.nav.sb_baro_inhg, 29.92).toFixed(2), 640 + 65, 128.5, 17, C.white, "center");
    needle(ctx, 640, 128, (m(a, 100000) / 100000) * 360, 112, 3, 10, "#d8d8d8");
    needle(ctx, 640, 128, (m(a, 10000) / 10000) * 360, 62, 11, 14, C.white);
    needle(ctx, 640, 128, (m(a, 1000) / 1000) * 360, 104, 6, 18, C.white);
    ctx.beginPath(); ctx.arc(640, 128, 8, 0, TAU); ctx.fillStyle = "#2b2e33"; ctx.fill();
  }

  // ------------------------------------------------ magnetic compass card and AoA
  const compassLayer = () => layer("compass", 256, 200, (g) => {
    g.fillStyle = "#0a0b0d"; g.fillRect(0, 0, 256, 200);
    box(g, 6, 8, 244, 184, "#1b1d21", "#2c2f35", 3, 18);
    box(g, 24, 42, 208, 116, "#000", "#3a3d44", 2, 10);
  });
  function drawCompass(ctx, V) {
    ctx.drawImage(compassLayer(), 0, 0);
    const hdg = V.hdg, R = 118, cx = 128;
    ctx.save(); rrect(ctx, 26, 44, 204, 112, 9); ctx.clip();
    ctx.fillStyle = "#16171a"; ctx.fillRect(26, 44, 204, 112);
    const card = { 0: "N", 90: "E", 180: "S", 270: "W" };
    ctx.beginPath();
    for (let d = Math.floor((hdg - 80) / 5) * 5; d <= hdg + 80; d += 5) {
      const dd = sdiff(d, hdg); if (Math.abs(dd) > 78) continue;
      const x = cx - R * Math.sin(dd * D2R), w = wrap(d), len = w % 30 === 0 ? 24 : w % 10 === 0 ? 17 : 10;
      ctx.moveTo(x, 50); ctx.lineTo(x, 50 + len);
    }
    ctx.strokeStyle = C.white; ctx.lineWidth = 2; ctx.stroke();
    for (let d = Math.ceil((hdg - 80) / 30) * 30; d <= hdg + 80; d += 30) {
      const dd = sdiff(d, hdg); if (Math.abs(dd) > 75) continue;
      const x = cx - R * Math.sin(dd * D2R), w = wrap(d);
      ctx.save(); ctx.translate(x, 106); ctx.scale(Math.max(0.15, Math.cos(dd * D2R)), 1);
      text(ctx, card[w] || String(w / 10), 0, 0, 30, C.white, "center");
      restore(ctx);
    }
    const sh = ctx.createLinearGradient(26, 0, 230, 0);
    sh.addColorStop(0, "rgba(0,0,0,0.75)"); sh.addColorStop(0.25, "rgba(0,0,0,0)"); sh.addColorStop(0.75, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,0.75)");
    ctx.fillStyle = sh; ctx.fillRect(26, 44, 204, 112);
    restore(ctx);
    seg(ctx, cx, 36, cx, 164, C.orange, 3);   // lubber line
  }
  const AOA_SEG = [   // bottom to top: three green bars, the amber chevron, the red chevron; lit from this aoa (0..1, UI)
    { at: 0.1, col: C.green, pts: [34, 158, 94, 158, 94, 172, 34, 172] },
    { at: 0.3, col: C.green, pts: [34, 136, 94, 136, 94, 150, 34, 150] },
    { at: 0.5, col: C.green, pts: [34, 114, 94, 114, 94, 128, 34, 128] },
    { at: 0.7, col: C.amber, pts: [24, 70, 64, 92, 104, 70, 104, 84, 64, 106, 24, 84] },
    { at: 0.88, col: C.red, pts: [24, 22, 64, 44, 104, 22, 104, 38, 64, 60, 24, 38] },
  ];
  const aoaLayer = () => layer("aoa", 128, 196, (g) => {
    g.fillStyle = "#0a0b0d"; g.fillRect(0, 0, 128, 196);
    box(g, 8, 6, 112, 184, "#15171b", "#2c2f35", 3, 14);
    g.globalAlpha = 0.17; for (const s of AOA_SEG) poly(g, s.pts, s.col, null); g.globalAlpha = 1;
  });
  function drawAoa(ctx, V, now) {
    ctx.drawImage(aoaLayer(), 0, 0);
    if (!V.aoaOn) return;
    for (const s of AOA_SEG) if (V.aoa >= s.at) poly(ctx, s.pts, s.col, null);
  }

  // ------------------------------------------------ signatures (what each drawing depends on, at its resolution)
  const sigAir = (V) => `${q(V.ias, 0.1)},${q(V.alt, 1)},${q(V.vs, 10)},${q(V.pitch, 0.05)},${q(V.roll, 0.05)},${q(V.hdg, 0.1)},${q(V.trk, 1)},${q(V.slip, 0.02)},${q(V.turn, 0.05)},${q(V.tas, 1)},${q(V.gs, 1)},${V.oat === null ? "-" : q(V.oat, 1)}`;
  const sigNav = (V) => { const a = V.ap, n = V.nav, r = V.radio;
    return JSON.stringify([a.on, a.fd, a.lmode, a.vmode, a.hdg_bug_deg, a.alt_sel_ft, a.vs_fpm, a.cmd_pitch_deg, a.cmd_roll_deg, a.armed_l, a.armed_v, a.alt_ref_ft,
      n.baro_inhg, n.crs_deg, n.cdi_dots, r.com_active, r.com_stby, r.nav_active, r.nav_stby, r.com2_active, r.com2_stby, r.nav2_active, r.nav2_stby, r.mic, r.tx, V.annun]); };
  const sigTop = (V) => { const r = V.radio; return JSON.stringify([r.com_active, r.com_stby, r.nav_active, r.nav_stby, r.com2_active, r.com2_stby, r.nav2_active, r.nav2_stby, r.mic, r.tx, q(V.gs, 1), q(V.trk, 1)]); };
  const sigEis = (V, now) => { const e = V.eng, f = V.fuel, el = V.elec, rpm = num(e.rpm);
    if (!V.eisOk) return `${V.variant},X`;
    return `${V.variant},${q(V.eisV.mainV, 0.1)},${q(V.eisV.essV, 0.1)},${q(rpm, 10)},${q(e.ff_gph, 0.1)},${q(e.oilP, 1)},${q(e.oilT_f, 1)},${q(e.cht_f, 1)},${q(e.egt_f, 2)},${q(f.l_gal, 0.1)},${q(f.r_gal, 0.1)},${q(el.mainV, 0.1)},${q(el.essV, 0.1)},${q(el.battA, 0.1)},${q(el.stbyA, 0.1)},${q(V.vac, 0.1)},${q(e.hobbs_h, 0.1)},${q(V.alt, 100)},${rpm >= K.rpmRed ? Math.floor(now / 400) % 2 : "-"}`; };
  const pfdRev = (V) => V.rev || !V.mfdOn, mfdRev = (V) => V.rev || !V.pfdOn;
  const SIG = {
    pfd: (V, now) => (!V.pfdOn ? "off" : `${pfdRev(V)}|${sigAir(V)}|${sigNav(V)}|${q(V.altStep, 1)}|${pfdRev(V) ? sigEis(V, now) : ""}|${V.adcOk}${V.ahrsOk}`),
    mfd: (V, now) => (!V.mfdOn ? "off" : mfdRev(V) ? `R|${sigAir(V)}|${sigNav(V)}|${q(V.altStep, 1)}|${sigEis(V, now)}|${V.adcOk}${V.ahrsOk}`
      : `M|${sigEis(V, now)}|${sigTop(V)}|${q(V.map.x_m, 1)},${q(V.map.z_m, 1)},${q(num(V.map.hdg_deg, V.hdg), 1)},${ringNm(V)},${aptId(V.map.airport)}`),
    gi275: (V) => (!V.giOn ? "off" : `${q(V.sb.ias, 0.1)},${q(V.sb.alt, 1)},${q(V.sb.pitch, 0.05)},${q(V.sb.roll, 0.05)},${q(V.hdg, 0.5)},${q(V.slip, 0.02)},${V.nav.gi275_baro_inhg},${V.giBatt},${q(V.altStep, 1)},${JSON.stringify(V.nav.gi275 || null)}`),
    standby: (V, now) => `${q(V.sb.ias, 0.2)},${q(V.sb.alt, 2)},${q(V.sb.pitch, 0.1)},${q(V.sb.roll, 0.1)},${V.nav.sb_baro_inhg},${V.sb.aiFlag ? q(Number.isFinite(V.t) ? V.t * 1000 : now, 33) : "-"}`,
    compass: (V) => `${q(V.hdg, 0.2)}`,
    aoa: (V) => `${V.aoaOn},${q(V.aoa, 0.02)}`,
  };
  const black = (ctx, n) => { ctx.fillStyle = C.black; ctx.fillRect(0, 0, DISPLAY_SIZES[n][0], DISPLAY_SIZES[n][1]); };
  const PAINT = {
    pfd: (ctx, V, now) => (V.pfdOn ? drawPfd(ctx, V, pfdRev(V), now) : black(ctx, "pfd")),
    mfd: (ctx, V, now) => (!V.mfdOn ? black(ctx, "mfd") : mfdRev(V) ? drawPfd(ctx, V, true, now) : drawMfd(ctx, V, now)),
    gi275: (ctx, V) => (V.giOn ? drawGi(ctx, V) : black(ctx, "gi275")),
    standby: (ctx, V, now) => drawStandby(ctx, V, now),
    compass: (ctx, V) => drawCompass(ctx, V),
    aoa: (ctx, V, now) => drawAoa(ctx, V, now),
  };
  const active = (n, V) => (n === "gi275" ? V.variant === "2023+" : n === "standby" ? V.variant !== "2023+" : true);
  function paint(n, V, now, s) {
    const t0 = nowMs();
    PAINT[n](cx2[n], V, now);
    const dt = nowMs() - t0, st = stat[n];
    st.count++; st.sum += dt; if (dt > st.max) st.max = dt;
    sig[n] = s; next[n] = Math.max(num(next[n]) + PERIOD[n], now + PERIOD[n] - SLACK);
    return dt;
  }

  function tick(now, view) {
    const out = { pfd: false, mfd: false, gi275: false, standby: false, compass: false, aoa: false };
    if (!view || typeof view !== "object") return out;
    now = num(now);
    const V = normView(view, defVariant), want = {};
    for (const n of ["pfd", "mfd"]) if (now >= num(next[n])) { const s = SIG[n](V, now); if (s !== sig[n]) want[n] = s; }
    const hasP = want.pfd !== undefined, hasM = want.mfd !== undefined;
    const big = hasP && hasM ? (lastBig === "pfd" ? "mfd" : "pfd") : hasP ? "pfd" : hasM ? "mfd" : "";
    if (big) { paint(big, V, now, want[big]); lastBig = big; out[big] = true; }
    for (const n of ["gi275", "standby", "compass", "aoa"]) {
      if (!active(n, V) || now < num(next[n])) continue;
      const s = SIG[n](V, now);
      if (s !== sig[n]) { paint(n, V, now, s); out[n] = true; }
    }
    return out;
  }
  function draw(name, view, now = 0) {
    if (!NAMES.includes(name)) throw new Error("displays.draw: unknown display " + name);
    const V = normView(view || {}, defVariant);
    return paint(name, V, num(now), SIG[name](V, num(now)));
  }
  function invalidate() { sig = {}; next = {}; cache = new Map(); }
  function stats() {
    const o = {};
    for (const n of NAMES) { const s = stat[n]; o[n] = { count: s.count, avgMs: s.count ? s.sum / s.count : 0, maxMs: s.max }; }
    return o;
  }
  function dispose() { cache = new Map(); for (const n of NAMES) { cv[n].width = 1; cv[n].height = 1; } }

  return { pfd: cv.pfd, mfd: cv.mfd, gi275: cv.gi275, standby: cv.standby, compass: cv.compass, aoa: cv.aoa,
    standbyAtlas: STANDBY_ATLAS, sizes: DISPLAY_SIZES, tick, draw, invalidate, stats, resetStats, dispose };
}
