// Cessna 172S live cockpit: the two screens and the small instruments, drawn with canvas 2D
// (docs/flight-contract.md, "The view snapshot"). Original drawings in a G1000-like style made for Birjis: no logo,
// no picture of a real unit, no code, table or shape from any simulator. Every number ABOUT THE AIRCRAFT comes from
// data/c172s-training-values.json through P (sim/params.js, P.v(id)); the numbers written in this file are pixels,
// colours, scale paddings and refresh rates (UI constants). Canvas text is Latin only (instrument digits and letters);
// Arabic lives in the HTML over the scene.
//
//   const d = createDisplays({ P, variant: "2017-2022" | "2023+", airport, world?, canvas? })
//                  world: data/world.json (the PFD inset map); canvas(w, h): a canvas factory (Node tests pass a recording fake)
//   d.pfd, d.mfd   1024×768 canvases (the 4:3 of the panel screens, 480×360 panel units)
//   d.gi275        512×512, the 2023+ electronic standby: a round face inside the square, black corners
//   d.standby      768×256 ATLAS of the three 2017–2022 mechanical dials: airspeed | attitude | altimeter, each a
//                  256×256 cell. STANDBY_ATLAS (also d.standbyAtlas) gives the cells in pixels and as three.js UVs
//                  [u0, v0, u1, v1] for the default flipY = true; the three meshes share one CanvasTexture.
//   d.compass      384×272, the magnetic compass: the card unrolled (it reads reversed, as in the aircraft) and the deviation card (COMPASS_ATLAS)
//   d.aoa          128×196, the AoA chevrons
//   d.tick(nowMs, view) → { pfd, mfd, gi275, standby, compass, aoa }: true for each canvas redrawn in this call, so the
//                  caller sets texture.needsUpdate only for those. PFD at most 15 times a second, MFD at most 10, never
//                  both in one call; the GI 275, the mechanical dials, the compass and the AoA at most 15; a display
//                  whose inputs did not change is not redrawn. The GI 275 is drawn only for "2023+", the mechanical
//                  dials only for "2017-2022" (view.variant wins over the option).
//                  When both screens are due in one call, the one furthest behind goes first, a late PFD counting three
//                  times as much as a late MFD (SHARE; decision ق160), so on a slow frame rate the PFD still gets about two
//                  turns for each of the MFD's (attitude and heading move as smoothly as the frame rate allows).
//   d.poke(first?)  an input on a screen's bezel ("pfd" or "mfd" first, the other after): the next tick redraws a poked
//                  screen whose drawing changed whatever its period (still one of the two in a call), so a key or a knob
//                  is answered on the next frame; a poked screen whose drawing did not change is left to its period. A
//                  screen that won a call by a poke yields the next call to the other screen when that one wants a paint,
//                  so inputs every frame on one bezel never freeze the other (review B-1). pokeFirst(control) names the
//                  screen to poke first for a control of cockpit-controls.json
//   d.draw(name, view, nowMs) → ms   draws one display now, ignoring the rates (tests, screenshots, benchmarks)
//   d.invalidate()  forget the signatures and static layers (next tick redraws everything due)
//   d.stats()       { pfd: { count, avgMs, maxMs, poked }, ... } draw times measured with performance.now() (poked: paints
//                  answering a poke); d.resetStats()
//   d.dispose()
//
// Screens: an unpowered screen is black. The PFD shows the engine strip (EIS) on its left when view.reversion is on,
// the MFD has no power, or the avionics put it there (view.av.pfd.eis: engine start; IM 7-9: engine start, MFD
// failure, DISPLAY BACKUP); the MFD shows the same reversionary PFD + EIS when view.reversion is on or the PFD has no
// power. The GI 275 is lit when power.gi275 or power.gi275Battery (its own battery; a BATT mark shows then). The
// mechanical dials need no power.
//
// view.av (sim/avionics.js out, Phase 3b step B3): what the PFD draws of the avionics is in pfd_av.js (the top bar's
// radios and status line, the AFCS box and FD, the HSI in 360 or ARC format with its source, bearing pointers and side
// windows, the boxes around the tapes, the V-speed bugs, the windows with the FMS cursor, menus and confirmations, the
// inset map, the transponder box, the unusual-attitude declutter), the 12 softkey labels of each screen in draw2d.js.
// A unit in its "boot" phase shows our start screen, an "off" one is black. Without view.av the PFD draws the same parts
// from the old fields below (pfd_av.js avView).
//
// view.map.airport (or the airport option): metres in the world frame (x east, z south), headings clockwise from north:
//   { runways: [ { ids: ["09", "27"], x_m, z_m, hdg_deg, length_m, width_m } | { ids, a: [x, z], b: [x, z], width_m } ],
//     taxiways: [ { points: [[x, z], ...], width_m } ], ramps: [ { points: [[x, z], ...] } | { x_m, z_m, w_m, h_m } ] }
// hdg_deg is the heading of the first id (its threshold is at the start). Without an airport a placeholder runway
// 09/27, 75 ft wide (decision 11), is drawn at the origin; its length on the map is a drawing placeholder.
// Optional view fields read when present: ap.cmd_pitch_deg / ap.cmd_roll_deg (flight director bars; without them the
// bars sit on the aircraft symbol), ap.armed_l / ap.armed_v, ap.alt_ref_ft (the ALT hold reference), nav.cdi_dots,
// map.range_nm, power.aoa, radio.com2_active / com2_stby / nav2_active / nav2_stby (or arrays in com_active ...).

import { COMPASS_ATLAS } from "./glaretop.js";
import {
  C, D2R, TAU, clamp, num, isNum, wrap, sdiff, hdg3, text, rrect, box, seg, poly, polar, radial, arcStroke, needle, planeShape, redX,
  restore, makeCanvas, paintSoftStatic, drawSoftkeys, field,
} from "./draw2d.js";
import {
  avView, extLayout, drawTopBar, drawAfcsBar, drawFdAv, drawUaChevrons, drawHsiAv, drawHsiSide, drawSpeedRefs,
  drawAltBoxes, altMetresBoxes, drawXpdrBox, drawTimeBox, drawWindows, drawInset, unitSig, drawBoot,
} from "./pfd_av.js";
import { createMfdPainter } from "./mfd_av.js";

export const DISPLAY_SIZES = Object.freeze({ pfd: [1024, 768], mfd: [1024, 768], gi275: [512, 512], standby: [768, 256], compass: [COMPASS_ATLAS.w, COMPASS_ATLAS.h], aoa: [128, 196] });
export const STANDBY_ATLAS = Object.freeze({
  width: 768, height: 256,
  asi: Object.freeze({ x: 0, y: 0, w: 256, h: 256, uv: [0, 0, 1 / 3, 1] }),
  ai: Object.freeze({ x: 256, y: 0, w: 256, h: 256, uv: [1 / 3, 0, 2 / 3, 1] }),
  alt: Object.freeze({ x: 512, y: 0, w: 256, h: 256, uv: [2 / 3, 0, 1, 1] }),
});
const NAMES = ["pfd", "mfd", "gi275", "standby", "compass", "aoa"];
const PERIOD = { pfd: 1000 / 15, mfd: 100, gi275: 1000 / 15, standby: 1000 / 15, compass: 1000 / 15, aoa: 1000 / 15 };
const SHARE = { pfd: 1, mfd: 3 };   // how long each of the two big screens may be late, when both are due: the attitude first
const CATCH = 0.5;   // a paint late by up to half a period is made up for by the next one, so frames that do not divide the period
// (25, 30, 50 a second) still give the full rate; the long-run rate never exceeds 1000 / PERIOD
const TOP_H = 58, SOFT_Y = 736, EIS_W = 235, EIS_H = SOFT_Y - TOP_H;
const BX = 14, BW = 207;   // EIS bar gauges: left edge and width
// Display class of the annunciations (annun.list in the data file holds only the names): warnings red, the rest amber.
// The split follows the IM wording of warnings (low volts, oil pressure) and cautions (low fuel, standby battery,
// low vacuum); HIGH VOLTS and PITCH TRIM are drawn red too. A data row "annun.red" (array of names) would replace it.
const ANN_RED = ["OIL PRESSURE", "LOW VOLTS", "HIGH VOLTS", "PITCH TRIM"];
// Placeholder airport when none is given: runway 09/27 at the origin, 75 ft = 22.86 m wide (decision 11).
// The length is only how long the placeholder is drawn (not an aircraft number, not the game airport).
const PLACEHOLDER_AIRPORT = Object.freeze({ placeholder: true, runways: [{ ids: ["09", "27"], x_m: 0, z_m: 0, hdg_deg: 90, length_m: 900, width_m: 22.86 }], taxiways: [], ramps: [] });
// a one-airport world for the MFD map when no data/world.json is given (the airport option, else the placeholder)
function worldFromAirport(apt) {
  const a = apt && typeof apt === "object" ? apt : PLACEHOLDER_AIRPORT;
  const runways = (a.runways || []).map((rw) => {
    if (Array.isArray(rw.a) && Array.isArray(rw.b)) return { ...rw };
    const h = num(rw.hdg_deg, 90), L = num(rw.length_m, 900) / 2, dx = Math.sin(h * D2R) * L, dz = -Math.cos(h * D2R) * L;
    return { ids: rw.ids, width_m: rw.width_m, hdg: h, a: [num(rw.x_m) - dx, num(rw.z_m) - dz], b: [num(rw.x_m) + dx, num(rw.z_m) + dz] };
  });
  const ramps = (a.ramps || []).map((r) => (Array.isArray(r.points) ? r : typeof r.w_m === "number"
    ? { points: [[num(r.x_m) - r.w_m / 2, num(r.z_m) - num(r.h_m) / 2], [num(r.x_m) + r.w_m / 2, num(r.z_m) - num(r.h_m) / 2], [num(r.x_m) + r.w_m / 2, num(r.z_m) + num(r.h_m) / 2], [num(r.x_m) - r.w_m / 2, num(r.z_m) + num(r.h_m) / 2]] } : null)).filter(Boolean);
  return { airports: [{ ident: String(a.ident || ""), pos: Array.isArray(a.pos) ? a.pos : [0, 0], elev_ft: num(a.elev_ft), runways, taxiways: a.taxiways || [], ramps, freqs: [] }], navaids: [], intersections: [], airways: [] };
}

// ---------------------------------------------------------------------------------------------------- small helpers
const q = (v, s) => Math.round(num(v) / s);
const nowMs = () => (typeof performance !== "undefined" && performance.now ? performance.now() : 0);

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
    // the LEAN page's CHT bars (IM 7-33: 100 to 500 °F, red line at the top of cht.green)
    chtLean: has("cht.lean_scale") ? v("cht.lean_scale") : v("cht.green"), cyl: v("av.eis_cylinders"),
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
    // the avionics (sim/avionics.js out: softkeys, windows, radios, AFCS box, HSI source, ...), or the same names made
    // from the fields above when the systems run without the avionics (pfd_av.js avView)
    A: avView(view),
  };
}
// ---------------------------------------------------------------------------------------------------- PFD layout
function pfdLayout(rev) {
  const x0 = rev ? EIS_W : 0, cx = rev ? 545 : 512, cy = 300;
  const asi = { x: cx + (rev ? -290 : -356), y: cy - 180, w: 90, h: 360 };
  const alt = { x: cx + (rev ? 196 : 230), y: cy - 180, w: 92, h: 360 };
  const vsi = { x: alt.x + alt.w, y: cy - 150, w: 50, h: 300 };
  const annX = vsi.x + vsi.w + 6;
  return extLayout({ rev, x0, cx, cy, ppd: 7, roll: 172, ladder: [cx - 150, cy - 152, 300, 280], asi, alt, vsi,
    ann: { x: annX, y: TOP_H + 34, w: 1020 - annX }, hsi: { cx, cy: 614, r: 120 } });
}
const LAY = { norm: pfdLayout(false), rev: pfdLayout(true) };

// the top bar's frame: its labels, frequencies, tuning boxes and status line are drawn each time from the avionics
// (pfd_av.js drawTopBar), the radios' boxes move with the knobs
function paintTopStatic(ctx) {
  ctx.fillStyle = C.black; ctx.fillRect(0, 0, 1024, TOP_H);
  ctx.fillStyle = C.line; ctx.fillRect(0, TOP_H - 2, 1024, 2); ctx.fillRect(300, 5, 1.5, TOP_H - 12); ctx.fillRect(723, 5, 1.5, TOP_H - 12);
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
function paintPfdStatic(ctx, L) {
  paintTopStatic(ctx); paintSoftStatic(ctx);
  const { cx, cy, asi, alt } = L;
  ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(cx - 230, TOP_H + 2, 460, 30);           // AP / FD mode strip
  ctx.fillStyle = C.line; ctx.fillRect(cx - 76, TOP_H + 6, 1.5, 22); ctx.fillRect(cx + 75, TOP_H + 6, 1.5, 22);
  ctx.fillStyle = C.tape; ctx.fillRect(asi.x, asi.y, asi.w, asi.h); ctx.fillRect(alt.x, alt.y, alt.w, alt.h);
  box(ctx, asi.x, asi.y + asi.h + 2, asi.w, 26, C.black, C.dim, 1.5); text(ctx, "TAS", asi.x + 5, asi.y + asi.h + 15, 13, C.white);
  paintVsiStatic(ctx, L.vsi, cy);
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
// The LEAN and SYSTEM pages (IM 7-29, 7-33; CRG p7-10): the RPM dial on top and the fuel, electrical and hours blocks
// where the 2017-2022 ENGINE page has them (on both variants); in between the fuel flow bar and the EGT / CHT columns
// of every cylinder (LEAN), or the numbers of the ENGINE page's bars with the fuel used and remaining (SYSTEM).
// Pixels only (our layout, decision ق45).
function eisPageLayout(G0, G) {
  return { ...G, bars: G.bars, fuelY: G0.fuelY, elecY: G0.elecY, hrsY: G0.hrsY,
    ffBar: G.bars[0], egtY: 228, dpY: 247, egtTop: 260, egtBot: 334, numY: 348, chtTop: 362, chtBot: 426, chtY: 444, sysY: 182, sysRow: 24 };
}
function paintEisBar(ctx, b) {
  text(ctx, b.label, BX, b.y + 10, 14, C.grey);
  ctx.fillStyle = "#3a3f47"; ctx.fillRect(BX, b.y + 30, BW, 8);
  for (const [lo, hi, col] of b.bands) { const x0 = barX(b.lo, b.hi, lo), x1 = barX(b.lo, b.hi, hi); ctx.fillStyle = col; ctx.fillRect(x0, b.y + 30, Math.max(2, x1 - x0), 8); }
  ctx.fillStyle = C.white; ctx.fillRect(BX, b.y + 27, 1.5, 14); ctx.fillRect(BX + BW - 1.5, b.y + 27, 1.5, 14);
}
const cylX = (n, i) => BX + (BW / n) * (i + 0.5);
function paintEis(ctx, G, K, page = "ENGINE") {   // EIS_W × EIS_H, origin at the top of the strip
  ctx.fillStyle = C.eis; ctx.fillRect(0, 0, EIS_W, EIS_H);
  ctx.fillStyle = C.line; ctx.fillRect(EIS_W - 2, 0, 2, EIS_H);
  const { cx, cy, r } = G.dial, A = (v) => -120 + (clamp(v, 0, K.rpmScale) / K.rpmScale) * 240;
  arcStroke(ctx, cx, cy, r, -120, 120, C.grey, 2);
  for (let v = 0; v <= K.rpmScale; v += 500) radial(ctx, cx, cy, r - (v % 1000 ? 6 : 11), r, A(v), C.white, 2);
  arcStroke(ctx, cx, cy, r, A(K.rpmMax), 120, C.red, 8);
  radial(ctx, cx, cy, r - 14, r + 6, A(K.rpmMax), C.red, 3);
  text(ctx, "RPM", cx, cy + 60, 15, C.grey, "center");
  if (page === "LEAN") {
    paintEisBar(ctx, G.ffBar);
    const n = K.cyl;
    for (let i = 0; i < n; i++) {   // the column of each cylinder, EGT above, CHT below, the red line of CHT on top
      const x = cylX(n, i);
      ctx.fillStyle = "#1c2026"; ctx.fillRect(x - 12, G.egtTop, 24, G.egtBot - G.egtTop); ctx.fillRect(x - 12, G.chtTop, 24, G.chtBot - G.chtTop);
    }
    const yr = G.chtBot - (G.chtBot - G.chtTop) * (clamp(K.cht[1], K.chtLean[0], K.chtLean[1]) - K.chtLean[0]) / (K.chtLean[1] - K.chtLean[0]);
    ctx.fillStyle = C.red; ctx.fillRect(BX, yr - 1, BW, 2.5);
    ctx.fillStyle = C.line; ctx.fillRect(BX, G.egtBot + 1, BW, 1); ctx.fillRect(BX, G.chtBot + 1, BW, 1);
  } else if (page === "SYSTEM") {
    G.bars.forEach((b, i) => text(ctx, b.label, BX, G.sysY + i * G.sysRow, 14, C.grey));
    const y = G.sysY + G.bars.length * G.sysRow + 8;
    ctx.fillStyle = C.line; ctx.fillRect(BX, y - 14, BW, 1.5);
    text(ctx, "GAL USED", BX, y, 14, C.grey); text(ctx, "GAL REM", BX, y + G.sysRow, 14, C.grey);
  } else for (const b of G.bars) paintEisBar(ctx, b);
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
function drawEisDyn(ctx, V, G, K, now, E = null) {   // origin at the top of the strip; E: the unit's engine view (av)
  if (!V.eisOk) {   // no engine unit: every gauge of the strip crossed out, no pointer and no number
    eisRedX(ctx, G);
    for (const b of G.bars) redX(ctx, BX, b.y + 2, BW, 40);
    return;
  }
  drawEisCommon(ctx, V, G, K, now);
  for (const b of G.bars) {
    const v = eisValue(V, b.key), x = barX(b.lo, b.hi, v);
    // the EGT pointer carries the number of the hottest cylinder (IM 7-33)
    if (b.key === "egt" && E && isNum(E.hotEgt)) {
      // under the label (its letters end near b.y + 15), the tip on the bar
      poly(ctx, [x - 9, b.y + 17, x + 9, b.y + 17, x, b.y + 34], C.white, "#000", 1);
      text(ctx, String(E.hotEgt + 1), x, b.y + 23, 10, C.black, "center");
    } else poly(ctx, [x, b.y + 30, x - 7, b.y + 18, x + 7, b.y + 18], C.white, "#000", 1);
    text(ctx, v.toFixed(b.digits), BX + BW, b.y + 10, 18, b.alarm && b.alarm(v) ? C.red : C.white, "right");
  }
}
function eisRedX(ctx, G) {   // the dial and the fuel, electrical and hours blocks crossed out
  const { cx, cy, r } = G.dial;
  redX(ctx, cx - r, cy - r, 2 * r, 2 * r);
  redX(ctx, BX, G.fuelY + 2, BW, 58);
  redX(ctx, BX, G.elecY, BW, 4 * 24 - 4);
  redX(ctx, BX + BW - 60, G.hrsY, 60, 18);
}
// the parts every page has: RPM, fuel quantity, bus volts and battery amps, engine hours
function drawEisCommon(ctx, V, G, K, now) {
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
// LEAN (IM 7-33, 4-34; CRG p7-8): fuel flow, and per cylinder an EGT column and a CHT column. The hottest EGT and the
// hottest CHT in cyan, the cylinder chosen with CYL SLCT boxed in cyan, the numbers of the cylinder shown (chosen, else
// the hottest; the peaked one with ASSIST), the peak as a hollow block on its column and DPEAK under the EGT number
// (ASSIST), CHT legend and number red at the red line. A cylinder without data gets a red X.
function drawLeanDyn(ctx, V, G, K, now, E) {
  if (!V.eisOk || !E || E.valid === false) { eisRedX(ctx, G); redX(ctx, BX, G.ffBar.y + 2, BW, 40); redX(ctx, BX, G.egtY - 10, BW, G.chtY - G.egtY + 20); return; }
  drawEisCommon(ctx, V, G, K, now);
  const b = G.ffBar, ff = eisValue(V, "ff"), fx = barX(b.lo, b.hi, ff);
  poly(ctx, [fx, b.y + 30, fx - 7, b.y + 18, fx + 7, b.y + 18], C.white, "#000", 1);
  text(ctx, ff.toFixed(b.digits), BX + BW, b.y + 10, 18, C.white, "right");
  const egt = Array.isArray(E.egt_cyl) ? E.egt_cyl : [], cht = Array.isArray(E.cht_cyl) ? E.cht_cyl : [], n = K.cyl;
  const as = E.assist || {}, shown = isNum(E.cylShown) ? E.cylShown : null, red = K.cht[1];
  const yE = (v) => G.egtBot - (G.egtBot - G.egtTop) * (clamp(v, K.egt[0], K.egt[1]) - K.egt[0]) / (K.egt[1] - K.egt[0]);
  const yC = (v) => G.chtBot - (G.chtBot - G.chtTop) * (clamp(v, K.chtLean[0], K.chtLean[1]) - K.chtLean[0]) / (K.chtLean[1] - K.chtLean[0]);
  for (let i = 0; i < n; i++) {
    const x = cylX(n, i);
    if (isNum(egt[i])) { const y = yE(egt[i]); ctx.fillStyle = i === E.hotEgt ? C.cyan : C.white; ctx.fillRect(x - 9, y, 18, G.egtBot - y); }
    else redX(ctx, x - 12, G.egtTop, 24, G.egtBot - G.egtTop);
    if (as.on && as.peakCyl === i && isNum(as.peak_f)) { const y = yE(as.peak_f); box(ctx, x - 12, y - 4, 24, 8, "#000", C.white, 2); }
    if (isNum(cht[i])) { const y = yC(cht[i]); ctx.fillStyle = cht[i] >= red ? C.red : i === E.hotCht ? C.cyan : C.white; ctx.fillRect(x - 9, y, 18, G.chtBot - y); }
    else redX(ctx, x - 12, G.chtTop, 24, G.chtBot - G.chtTop);
    const sel = isNum(E.cylSel) && E.cylSel === i;
    if (sel) box(ctx, x - 11, G.numY - 10, 22, 20, null, C.cyan, 2, 2);
    text(ctx, String(i + 1), x, G.numY, 15, sel || i === shown ? C.cyan : C.white, "center");
  }
  const ev = shown !== null ? egt[shown] : null, cv = shown !== null ? cht[shown] : null, hot = isNum(cv) && cv >= red;
  text(ctx, "EGT °F", BX, G.egtY, 14, C.grey); text(ctx, isNum(ev) ? String(Math.round(ev)) : "----", BX + BW, G.egtY, 18, C.white, "right");
  if (as.on) { text(ctx, "DPEAK °F", BX, G.dpY, 13, C.grey); text(ctx, isNum(as.dpeak_f) ? (as.dpeak_f > 0 ? "+" : "") + Math.round(as.dpeak_f) : "----", BX + BW, G.dpY, 16, C.cyan, "right"); }
  text(ctx, "CHT °F", BX, G.chtY, 14, hot ? C.red : C.grey); text(ctx, isNum(cv) ? String(Math.round(cv)) : "---", BX + BW, G.chtY, 18, hot ? C.red : C.white, "right");
}
// SYSTEM (IM 7-29; CRG p10): the numbers of the ENGINE page's bars, the fuel used and the fuel remaining (GAL REM: set
// with its softkeys, the number in the cyan box while they show)
function drawSystemDyn(ctx, V, G, K, now, E, galRemEdit) {
  if (!V.eisOk || !E || E.valid === false) { eisRedX(ctx, G); redX(ctx, BX + BW - 80, G.sysY - 10, 80, (G.bars.length + 3) * G.sysRow); return; }
  drawEisCommon(ctx, V, G, K, now);
  G.bars.forEach((b, i) => { const v = eisValue(V, b.key); text(ctx, v.toFixed(b.digits), BX + BW, G.sysY + i * G.sysRow, 18, b.alarm && b.alarm(v) ? C.red : C.white, "right"); });
  const y = G.sysY + G.bars.length * G.sysRow + 8;
  text(ctx, isNum(E.galUsed) ? E.galUsed.toFixed(1) : "--.-", BX + BW, y, 18, C.white, "right");
  field(ctx, isNum(E.galRem) ? E.galRem.toFixed(1) : "--.-", BX + BW, y + G.sysRow, 18, C.cyan, "right", !!galRemEdit);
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
// the PFD's scale turns with the horizon, its pointer and slip mark stay with the airplane symbol (NAV III manual 2005, p. 7-16): roll 0 below
function drawRollScale(ctx, cx, cy, R, roll) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(-roll * D2R); paintRollScale(ctx, 0, 0, R); restore(ctx); }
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
// altitude tape: o = { ppf (px per foot), s, step (the rolling digits step, view.units.altStep), top (px at the top of
// the tape kept for the selected altitude's metres box), gap ([y0, y1]: the band of the altitude's metres box, where no
// tape number is written) }
function drawAltTape(ctx, T, alt, sel, o) {
  const s = o.s, cy = T.y + T.h / 2, yOf = (a) => cy - (a - alt) * o.ppf, half = T.h / 2 / o.ppf;
  const top = T.y + num(o.top), nh = 11 * s, gap = o.gap;
  ctx.save(); ctx.beginPath(); ctx.rect(T.x, top, T.w, T.y + T.h - top); ctx.clip();
  ctx.beginPath();
  for (let a = Math.ceil((alt - half) / 20) * 20; a <= alt + half; a += 20) { const y = yOf(a); ctx.moveTo(T.x, y); ctx.lineTo(T.x + (a % 100 ? 8 : 15) * s, y); }
  ctx.strokeStyle = C.white; ctx.lineWidth = 2 * s; ctx.stroke();
  for (let a = Math.ceil((alt - half) / 100) * 100; a <= alt + half; a += 100) {
    const y = yOf(a);
    if (o.top && y - nh < top) continue;                         // would hide half under the selected-altitude metres
    if (gap && y + nh > gap[0] && y - nh < gap[1]) continue;     // under the altitude's metres box
    text(ctx, String(a), T.x + 20 * s, y, 21 * s, C.white);
  }
  if (typeof sel === "number" && Number.isFinite(sel)) {
    const y = clamp(yOf(sel), top + 10, T.y + T.h - 10);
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
// the screen a bezel input pokes first (main.js pokeScreens, d.poke): the MFD's own keys and knobs the MFD; every other
// control the PFD, and so do the heading, selected altitude, course and baro knobs of either bezel, which set what the
// PFD shows (review B-1)
const PFD_KNOBS = /^(mfd_)?(hdg|alt_sel|alt_sel_outer|crs|baro)$/;
export function pokeFirst(c) {
  return c && /^mfd/.test(c.group || "") && !PFD_KNOBS.test(c.id || "") ? "mfd" : "pfd";
}

export function createDisplays({ P, variant = "2017-2022", airport = null, world = null, canvas = null } = {}) {
  const K = readParams(P);
  const defVariant = variant === "2023+" ? "2023+" : "2017-2022";
  // the inset map's terrain colours: red within the first height of our altitude, yellow within the second (CRG p82)
  const terrainBands = typeof P.has === "function" && P.has("av.terrain_bands_ft") ? P.v("av.terrain_bands_ft") : null;
  const cv = {}, cx2 = {};
  for (const n of NAMES) { cv[n] = makeCanvas(DISPLAY_SIZES[n][0], DISPLAY_SIZES[n][1], canvas); cx2[n] = cv[n].getContext("2d"); }
  let cache = new Map();
  const layer = (key, w, h, paint) => {
    let c = cache.get(key);
    if (!c) { c = makeCanvas(w, h, canvas); const g = c.getContext("2d"); paint(g); cache.set(key, c); }
    return c;
  };
  const eisLay = { "2017-2022": eisLayout(K, "2017-2022"), "2023+": eisLayout(K, "2023+") };
  const eisPgLay = { "2017-2022": eisPageLayout(eisLay["2017-2022"], eisLay["2017-2022"]), "2023+": eisPageLayout(eisLay["2017-2022"], eisLay["2023+"]) };
  const eisLayer = (vr, pg = "ENGINE") => layer("eis" + vr + pg, EIS_W, EIS_H, (g) => paintEis(g, pg === "ENGINE" ? eisLay[vr] : eisPgLay[vr], K, pg));
  // the engine view of a display unit (sim/avionics.js engineView: page, cylinders, lean assist, fuel used / remaining):
  // the MFD's own, the PFD's while it shows the strip (reversion, engine start)
  const engOf = (V, unit) => (!V.A.live ? null : unit === "mfd" ? V.A.mfd && V.A.mfd.engine : (V.A.pfd && V.A.pfd.eis) || (V.A.mfd && V.A.mfd.engine)) || null;
  const eisPg = (E) => (E && (E.page === "LEAN" || E.page === "SYSTEM") ? E.page : "ENGINE");
  // the strip at the top of the page area (origin already moved down by TOP_H)
  function drawEisPage(ctx, V, unit, now) {
    const E = engOf(V, unit), pg = eisPg(E), vr = V.variant;
    ctx.drawImage(eisLayer(vr, pg), 0, 0);
    if (pg === "LEAN") drawLeanDyn(ctx, V, eisPgLay[vr], K, now, E);
    else if (pg === "SYSTEM") drawSystemDyn(ctx, V, eisPgLay[vr], K, now, E, (V.A[unit] || {}).level === "GAL_REM");
    else drawEisDyn(ctx, V, eisLay[vr], K, now, E);
  }
  const engSig = (V, unit) => {
    const E = engOf(V, unit);
    if (!E) return "-";
    const a = E.assist || {}, c = (x, s) => (Array.isArray(x) ? x.map((v) => (isNum(v) ? q(v, s) : "x")).join(":") : "-");
    return `${E.page},${E.valid},${E.cylSel},${E.cylShown},${E.hotEgt},${E.hotCht},${c(E.egt_cyl, 2)},${c(E.cht_cyl, 1)},${a.on},${a.peakCyl},${q(a.peak_f, 2)},${q(a.dpeak_f, 1)},${q(E.galRem, 0.1)},${q(E.galUsed, 0.1)},${(V.A[unit] || {}).level === "GAL_REM"}`;
  };
  // the MFD page area: page title, group indicator, maps and pages, windows (mfd_av.js); without data/world.json the
  // map shows the airport option (or the placeholder runway) the way the old map did
  const mfdPainter = createMfdPainter({ world: world || worldFromAirport(airport), terrainBands });
  const pfdLayer = (rev) => layer(rev ? "pfd-rev" : "pfd", 1024, 768, (g) => paintPfdStatic(g, rev ? LAY.rev : LAY.norm));
  const roseLayer = () => layer("rose", 244, 244, (g) => paintRose(g, 120));
  let sig = {}, next = {}, flagSince = null, poked = [], pokeWon = "";
  const stat = {}; const resetStats = () => { for (const n of NAMES) stat[n] = { count: 0, sum: 0, max: 0, poked: 0 }; }; resetStats();

  // ------------------------------------------------ PFD (also the reversionary MFD)
  // unit: the physical display drawn ("pfd" or "mfd" in reversion): its own softkeys (sim/avionics.js softkeysOf)
  function drawPfd(ctx, V, rev, now, unit = "pfd") {
    const L = rev ? LAY.rev : LAY.norm, A = V.A, p = A.pfd;
    if (V.ahrsOk) drawAttitude(ctx, (g) => { g.beginPath(); g.rect(L.x0, TOP_H, 1024 - L.x0, SOFT_Y - TOP_H); }, L.cx, L.cy, V.pitch, V.roll, L.ppd, L.ladder, 60, 18, 700);
    else { ctx.fillStyle = C.black; ctx.fillRect(L.x0, TOP_H, 1024 - L.x0, SOFT_Y - TOP_H); }
    ctx.drawImage(pfdLayer(rev), 0, 0);
    if (rev) { ctx.save(); ctx.translate(0, TOP_H); drawEisPage(ctx, V, unit, now); restore(ctx); }
    if (V.ahrsOk) {
      drawUaChevrons(ctx, L, V, A);
      drawRollScale(ctx, L.cx, L.cy, L.roll, V.roll); drawRollPointer(ctx, L.cx, L.cy, L.roll, 0, V.slip, 1);
      drawFdAv(ctx, L, V, A);
      drawAcSymbol(ctx, L.cx, L.cy, 1);
    } else {   // IM 3-20: red X over the attitude indicator (between the tapes, down to the HSI)
      const x0 = L.asi.x + L.asi.w + 12, x1 = L.alt.x - 12, y0 = TOP_H + 40, y1 = L.hsi.cy - L.hsi.r - 60;
      redX(ctx, x0, y0, x1 - x0, y1 - y0);
    }
    const sel = p.altSel && p.altSel.shown !== false ? num(p.altSel.ft, NaN) : NaN;
    if (V.adcOk) {
      drawSpeedTape(ctx, L.asi, V.ias, K, { ppk: 6, s: 1 });
      drawSpeedRefs(ctx, L.asi, V.ias, A, 6);
      const mb = altMetresBoxes(L, A, V);   // ALT UNIT METERS: the tape keeps its numbers out of the metres boxes
      drawAltTape(ctx, L.alt, V.alt, sel, { ppf: 0.6, s: 1, step: V.altStep, top: mb.sel ? mb.sel.y + mb.sel.h - L.alt.y : 0, gap: mb.cur ? [mb.cur.y, mb.cur.y + mb.cur.h] : null });
      drawVsi(ctx, L, V);
    } else {   // IM 3-19: red X over the airspeed and altitude indicators (and the vertical speed, from the same computer)
      for (const T of [L.asi, L.alt, L.vsi]) { box(ctx, T.x, T.y, T.w, T.h, C.black, C.dim, 1); redX(ctx, T.x, T.y, T.w, T.h); }
    }
    drawHsiAv(ctx, L, V, A, roseLayer(), now);
    drawHsiSide(ctx, L, V, A);
    drawTopBar(ctx, V, A);
    drawAfcsBar(ctx, L, A, now);
    drawAnnun(ctx, L, V, K);
    const { asi } = L;
    text(ctx, V.adcOk ? Math.round(Math.max(0, V.tas)) + "KT" : "---KT", asi.x + asi.w - 5, asi.y + asi.h + 15, 18, C.white, "right");
    drawAltBoxes(ctx, L, V, A, now);
    if (!p.oat || p.oat.shown !== false) {   // CRG p110: the OAT box leaves the screen in an unusual attitude
      const o = L.oat;
      box(ctx, o.x, o.y, o.w, o.h, C.black, C.dim, 1.5); text(ctx, "OAT", o.x + 6, o.y + o.h / 2, 14, C.white);
      text(ctx, V.oat === null || !V.adcOk ? "--°C" : Math.round(V.oat) + "°C", o.x + o.w - 6, o.y + o.h / 2, 18, C.white, "right");
    }
    // in reversion the inset sits in the window place: an open window, menu or confirmation covers it whole (ق40),
    // so the map does not show through the windows' translucent panels
    if (!(rev && !A.ua && (p.window || p.menu || p.confirm))) drawInset(ctx, L, V, A, world, terrainBands);
    drawWindows(ctx, L, A);
    drawXpdrBox(ctx, L, A); drawTimeBox(ctx, L, A);
    drawSoftkeys(ctx, (A[unit] || p).softkeys, now);
  }

  // ------------------------------------------------ MFD: engine strip + the page of the avionics (mfd_av.js)
  const mfdLayer = (vr, pg) => layer("mfd" + vr + pg, 1024, 768, (g) => {
    paintTopStatic(g); paintSoftStatic(g);
    g.drawImage(eisLayer(vr, pg), 0, TOP_H);
  });
  function drawMfd(ctx, V, now) {
    ctx.drawImage(mfdLayer(V.variant, eisPg(engOf(V, "mfd"))), 0, 0);
    drawTopBar(ctx, V, V.A);
    ctx.save(); ctx.translate(0, TOP_H); drawEisPage(ctx, V, "mfd", now); restore(ctx);
    mfdPainter.draw(ctx, V, now);
    drawSoftkeys(ctx, V.A.mfd && V.A.mfd.softkeys, now);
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
  // the deviation card under it: the headings every 30° and room for what to steer. The readings are written for each aircraft after its compass is
  // swung, so they are left blank here
  const compassLayer = () => layer("compass", 384, 272, (g) => {
    const [x0, y0, x1, y1] = COMPASS_ATLAS.paper, w = x1 - x0, h = (y1 - y0) / 4;
    g.fillStyle = "#0b0b0c"; g.fillRect(0, 0, 384, 272); g.fillStyle = "#e9e6da"; g.fillRect(x0, y0, w, y1 - y0);
    [["N", "30", "60", "E", "120", "150"], ["S", "210", "240", "W", "300", "330"]].forEach((row, k) => {
      text(g, "FOR", x0 + 24, y0 + h * (2 * k + 0.55), 13, "#1c1c1c", "center"); text(g, "STEER", x0 + 24, y0 + h * (2 * k + 1.5), 13, "#1c1c1c", "center");
      row.forEach((t, i) => text(g, t, x0 + 64 + i * 32, y0 + h * (2 * k + 0.55), 15, "#1c1c1c", "center"));
    });
    for (let i = 1; i < 4; i++) seg(g, x0, y0 + h * i, x1, y0 + h * i, "#8b887e", 1);
    for (let i = 0; i < 6; i++) seg(g, x0 + 48 + i * 32, y0, x0 + 48 + i * 32, y1, "#8b887e", 1);
  });
  function drawCompass(ctx, V) {
    ctx.drawImage(compassLayer(), 0, 0);
    const { w: W, card: H, half } = COMPASS_ATLAS, hdg = V.hdg, cx = W / 2, k = cx / half, name = { 0: "N", 90: "E", 180: "S", 270: "W" };
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.fillStyle = "#121315"; ctx.fillRect(0, 0, W, H);
    ctx.beginPath();
    for (let d = Math.floor((hdg - half) / 5) * 5; d <= hdg + half + 5; d += 5) {
      const x = cx - k * (d - hdg), w = wrap(d), len = w % 30 === 0 ? 40 : w % 10 === 0 ? 34 : 20;
      ctx.moveTo(x, H - 18); ctx.lineTo(x, H - 18 - len);
    }
    ctx.strokeStyle = C.white; ctx.lineWidth = 3; ctx.stroke();
    for (let d = Math.floor((hdg - half) / 30) * 30; d <= hdg + half + 30; d += 30) { const w = wrap(d); text(ctx, name[w] || String(w / 10), cx - k * (d - hdg), 76, name[w] ? 58 : 48, C.white, "center"); }
    restore(ctx);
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
  // the PFD shows the engine strip in reversion, without the MFD, and while the avionics put it there (engine start, IM 7-9)
  const pfdRev = (V) => V.rev || !V.mfdOn || !!(V.A.live && V.A.pfd.eis), mfdRev = (V) => V.rev || !V.pfdOn;
  // a display whose avionics unit is off or still starting (sim/avionics.js unitView: off, boot)
  const dark = (V, u) => V.A.live && V.A[u] && V.A[u].phase === "off", booting = (V, u) => V.A.live && V.A[u] && V.A[u].phase === "boot";
  const insetSig = (V) => (V.A.pfd.inset && V.A.pfd.inset.shown ? `${q(V.map.x_m, 2)},${q(V.map.z_m, 2)}` : "");
  const SIG = {
    pfd: (V, now) => (!V.pfdOn || dark(V, "pfd") ? "off" : booting(V, "pfd") ? "boot" : `${pfdRev(V)}|${sigAir(V)}|${sigNav(V)}|${q(V.altStep, 1)}|${pfdRev(V) ? sigEis(V, now) + engSig(V, "pfd") : ""}|${V.adcOk}${V.ahrsOk}|${unitSig(V.A, "pfd", now, true)}|${insetSig(V)}`),
    mfd: (V, now) => (!V.mfdOn || dark(V, "mfd") ? "off" : booting(V, "mfd") ? "boot" : mfdRev(V) ? `R|${sigAir(V)}|${sigNav(V)}|${q(V.altStep, 1)}|${sigEis(V, now)}${engSig(V, "mfd")}|${V.adcOk}${V.ahrsOk}|${unitSig(V.A, "mfd", now, true)}|${insetSig(V)}`
      : `M|${sigEis(V, now)}${engSig(V, "mfd")}|${sigTop(V)}|${unitSig(V.A, "mfd", now, false)}|${mfdPainter.sig(V)}`),
    gi275: (V) => (!V.giOn ? "off" : `${q(V.sb.ias, 0.1)},${q(V.sb.alt, 1)},${q(V.sb.pitch, 0.05)},${q(V.sb.roll, 0.05)},${q(V.hdg, 0.5)},${q(V.slip, 0.02)},${V.nav.gi275_baro_inhg},${V.giBatt},${q(V.altStep, 1)},${JSON.stringify(V.nav.gi275 || null)}`),
    standby: (V, now) => `${q(V.sb.ias, 0.2)},${q(V.sb.alt, 2)},${q(V.sb.pitch, 0.1)},${q(V.sb.roll, 0.1)},${V.nav.sb_baro_inhg},${V.sb.aiFlag ? q(Number.isFinite(V.t) ? V.t * 1000 : now, 33) : "-"}`,
    compass: (V) => `${q(V.hdg, 0.2)}`,
    aoa: (V) => `${V.aoaOn},${q(V.aoa, 0.02)}`,
  };
  const black = (ctx, n) => { ctx.fillStyle = C.black; ctx.fillRect(0, 0, DISPLAY_SIZES[n][0], DISPLAY_SIZES[n][1]); };
  const PAINT = {
    pfd: (ctx, V, now) => (!V.pfdOn || dark(V, "pfd") ? black(ctx, "pfd") : booting(V, "pfd") ? drawBoot(ctx, "PFD") : drawPfd(ctx, V, pfdRev(V), now, "pfd")),
    mfd: (ctx, V, now) => (!V.mfdOn || dark(V, "mfd") ? black(ctx, "mfd") : booting(V, "mfd") ? drawBoot(ctx, "MFD") : mfdRev(V) ? drawPfd(ctx, V, true, now, "mfd") : drawMfd(ctx, V, now)),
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
    sig[n] = s; next[n] = Math.max(num(next[n]) + PERIOD[n], now + PERIOD[n] * CATCH);
    return dt;
  }

  function tick(now, view) {
    const out = { pfd: false, mfd: false, gi275: false, standby: false, compass: false, aoa: false };
    if (!view || typeof view !== "object") return out;
    now = num(now);
    const V = normView(view, defVariant), want = {};
    for (const n of ["pfd", "mfd"]) {
      const p = poked.includes(n);
      if (!p && now < num(next[n])) continue;
      const s = SIG[n](V, now);
      if (s !== sig[n]) want[n] = s;
      else if (p) poked = poked.filter((x) => x !== n);   // the input did not change this screen: back to its period
    }
    // one of the two big screens a call: a poked one first, else the one furthest behind for its share (ق160). A screen
    // that won the last call by a poke does not win the next one while the other wants a paint (due, or poked, with a
    // change): an input every frame on one bezel then alternates the two screens instead of freezing the other (review B-1)
    const late = (n) => (now - num(next[n])) / SHARE[n];
    const other = (n) => (n === "pfd" ? "mfd" : "pfd");
    let first = poked.find((n) => want[n] !== undefined);
    if (first && first === pokeWon && want[other(first)] !== undefined) first = other(first);
    const big = first || (want.pfd !== undefined && want.mfd !== undefined ? (late("pfd") >= late("mfd") ? "pfd" : "mfd")
      : want.pfd !== undefined ? "pfd" : want.mfd !== undefined ? "mfd" : "");
    pokeWon = "";
    if (big) {
      paint(big, V, now, want[big]); out[big] = true;
      if (poked.includes(big)) { stat[big].poked++; poked = poked.filter((x) => x !== big); pokeWon = big; }
    }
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
  function poke(first) {
    poked = first === "mfd" ? ["mfd", "pfd"] : ["pfd", "mfd"];
  }
  function stats() {
    const o = {};
    for (const n of NAMES) { const s = stat[n]; o[n] = { count: s.count, avgMs: s.count ? s.sum / s.count : 0, maxMs: s.max, poked: s.poked }; }
    return o;
  }
  function dispose() { cache = new Map(); for (const n of NAMES) { cv[n].width = 1; cv[n].height = 1; } }

  return { pfd: cv.pfd, mfd: cv.mfd, gi275: cv.gi275, standby: cv.standby, compass: cv.compass, aoa: cv.aoa,
    standbyAtlas: STANDBY_ATLAS, sizes: DISPLAY_SIZES, tick, poke, draw, invalidate, stats, resetStats, dispose };
}
