// Cessna 172S live cockpit: what the PFD draws from the avionics (sim/avionics.js av.out, handed over as view.av):
// the top bar (radios, navigation status), the AFCS status box and flight director, the HSI (360 or ARC) with its
// source, course, deviation, bearing pointers and side windows, the boxes around the tapes (selected altitude, baro,
// minimums, markers, glideslope), the V-speed bugs, the lower-right windows with the FMS cursor, menus and
// confirmations, the inset map over data/world.json, the transponder box, and the unusual-attitude declutter.
// Original drawings in a G1000-like style made for Birjis (docs/flight-contract.md, Phase 3b; decisions ق39-ق41).
// Canvas text is Latin only. Numbers here are pixels and colours; aircraft numbers come from P or from av.out.
//
//   avView(view)          view.av when present, else an av-like object built from the old fields (radio, ap, nav)
//                         so the PFD keeps working without the avionics (sim/systems.js without opts.avionics)
//   extLayout(L)          adds the rects of the PFD windows and boxes to a layout of displays.js
//   pfdSig(A, now)        what the avionics part of the PFD depends on (for the redraw signature)
//   draw*(ctx, L, V, A, ...)   the parts, called by displays.js drawPfd in its order

import {
  C, D2R, TAU, SOFT, clamp, num, isNum, wrap, sdiff, hdg3, blink, text, box, seg, poly, polar, radial, arcStroke,
  dblArrow, planeShape, redX, panel as panel0, field, restore, setFont, softkeysBlink,
} from "./draw2d.js";

// The windows' panels are a little translucent over the PFD's attitude; drawWindowSet(..., solid) backs them in solid
// black for the MFD, where map labels would read through (UI only)
let SOLID = false;
const SOLID_FILL = "#080a0d";
function panel(ctx, x, y, w, h, title, titleColor) {
  if (SOLID) box(ctx, x, y, w, h, SOLID_FILL, null, 0, 3);
  panel0(ctx, x, y, w, h, title, titleColor);
}

const TOP_H = 58, ROW1 = 15, ROW2 = 44;
const M_PER_FT = 0.3048, M_PER_NM = 1852;
const ROW = 20;   // UI: line height of the windows

// ---------------------------------------------------------------------------------------------------- the data
const BLANK12 = () => Array.from({ length: 12 }, () => ({ label: "", on: false, enabled: false }));
// the av-like object of a view: view.av, or the old fields when the systems run without the avionics
export function avView(view) {
  if (view && view.av && view.av.pfd) return { live: true, ...view.av };
  const r = (view && view.radio) || {}, ap = (view && view.ap) || {}, n = (view && view.nav) || {};
  const at = (x, i) => (Array.isArray(x) ? x[i] : i === 0 ? x : undefined);
  const mic = r.mic === "COM2" ? 1 : 0;
  const rad = (k, i) => ({ active: at(r[k + "_active"], i) ?? (i ? r[k + "2_active"] : undefined), stby: at(r[k + "_stby"], i) ?? (i ? r[k + "2_stby"] : undefined), powered: true });
  const com = [rad("com", 0), rad("com", 1)].map((c, i) => ({ ...c, mic: i === mic, tx: !!r.tx && i === mic }));
  const crs = isNum(n.crs_deg) ? n.crs_deg : null;
  const fd = !!(ap.fd || ap.on);
  const ref = ap.vmode === "VS" && isNum(ap.vs_fpm) ? `${Math.round(ap.vs_fpm)}FPM` : ap.vmode === "ALT" && isNum(num(ap.alt_ref_ft, NaN)) ? `${Math.round(ap.alt_ref_ft)}FT` : "";
  return {
    live: false, ua: false, reversion: !!(view && view.reversion),
    pfd: {
      phase: "run", softkeys: BLANK12(), window: null, menu: null, confirm: null, notice: null,
      inset: { on: false, shown: false }, hsi: "360", brg1: { src: "off" }, brg2: { src: "off" },
      wind: { on: false }, dmeWin: { on: false }, altMeters: false, baro: { text: isNum(n.baro_inhg) ? n.baro_inhg.toFixed(2) + "IN" : "--.--IN", shown: true },
      cdi: { source: "NAV1", label: "VOR1" }, obs: { on: false, susp: false }, minimums: { mode: "OFF", shown: false },
      refs: {}, alerts: { list: [], softkeyLabel: "" }, markers: null, hdgBox: true, crsBox: true, legacyBoxes: true,
      xpdrBox: { shown: false }, oat: { shown: true }, time: { shown: true, t_s: isNum(view && view.t) ? Math.floor(view.t) : null }, vdi: { shown: false }, trafficAnn: { shown: false, on: false },
      afcs: { ap: ap.on ? "AP" : "", ap_color: ap.on ? "green" : null, lat_active: fd ? ap.lmode || "ROL" : "", lat_armed: fd && ap.armed_l ? String(ap.armed_l) : "",
        vert_active: fd ? ap.vmode || "PIT" : "", vert_ref: fd ? ref : "", vert_armed: fd && ap.armed_v ? String(ap.armed_v) : "", alerts: [], shown: true },
      fd: { on: fd, pitch_deg: ap.cmd_pitch_deg, roll_deg: ap.cmd_roll_deg, shown: fd },
      altSel: { ft: num(ap.alt_sel_ft, NaN), shown: isNum(ap.alt_sel_ft), alert: { flash: false } },
      hdgBug: { deg: ap.hdg_bug_deg }, vnvTarget: { ft: null, shown: false }, obsCrs: null,
    },
    mfd: { softkeys: BLANK12(), map: {}, fpl: { legs: [] }, traffic: [] },
    radio: { nav1: { ...rad("nav", 0) }, nav2: { ...rad("nav", 1) }, com1: com[0], com2: com[1], tune: { nav: "NAV1", com: "COM1" } },
    xpdr: null, ap: { lat: {}, vert: {}, alert: null },
    nav: { cdi: { source: "NAV1", label: "VOR1", valid: crs !== null, crs, dev_dots: isNum(n.cdi_dots) ? n.cdi_dots : 0, toFrom: null }, gps: null },
  };
}

export const gpsLite = (A) => (A.nav && A.nav.gps ? { ...A.nav.gps, events: null } : null);
// the parts of av.out that the PFD drawing reads (with the MFD's map orientation, plan and traffic for the inset)
export function pfdSig(A) {
  const p = A.pfd || {};
  const fpl = A.mfd && A.mfd.fpl ? A.mfd.fpl.legs : null;
  return JSON.stringify([A.live, A.ua, A.reversion, p, A.radio, A.xpdr, A.nav && A.nav.cdi, gpsLite(A), A.ap && A.ap.lat, A.ap && A.ap.vert, A.ap && A.ap.alert,
    p.inset && p.inset.shown && A.mfd ? [fpl, A.mfd.map && A.mfd.map.up_deg, A.mfd.map && A.mfd.map.orient, A.mfd.traffic] : null]);
}
// the signature of one physical display's avionics part: the PFD picture (full) or only the MFD's top bar, with the
// unit's own softkeys, and the blink phase while something on it blinks
export function unitSig(A, unit, now, full) {
  const u = A[unit] || {};
  const base = full ? pfdSig(A) : JSON.stringify([A.radio, A.nav && A.nav.cdi && A.nav.cdi.source, gpsLite(A)]);
  const s = `${u.phase}|${base}|${JSON.stringify(u.softkeys || null)}`;
  return blinks(A, unit, full) ? s + "|" + (blink(now) ? 1 : 0) : s;
}
// a display unit starting (sim/avionics.js phase "boot", av.gdu_boot_s): our own plain start screen, no maker's picture
export function drawBoot(ctx, name) {
  ctx.fillStyle = C.black; ctx.fillRect(0, 0, 1024, 768);
  box(ctx, 312, 300, 400, 140, null, C.dim, 2, 6);
  text(ctx, name, 512, 344, 34, C.white, "center");
  text(ctx, "INITIALIZING", 512, 398, 20, C.grey, "center");
}
// something on this display blinks now (its drawing then follows the blink phase): the unit's own softkeys, and on
// the PFD picture (full: the PFD, or the MFD in reversion) the AFCS modes and the selected-altitude alert. The normal
// MFD page blinks nothing else, so a PFD alert does not repaint it.
export function blinks(A, unit = "pfd", full = true) {
  const p = A.pfd || {}, ap = A.ap || {};
  if (softkeysBlink(A[unit] && A[unit].softkeys)) return true;
  return !!full && (!!(ap.lat && ap.lat.flash) || !!(ap.vert && ap.vert.flash) || !!(ap.alert && ap.alert.flash)
    || !!(p.altSel && p.altSel.alert && p.altSel.alert.flash));
}

// ---------------------------------------------------------------------------------------------------- layout
export function extLayout(L) {
  const { cx, hsi, asi, alt, rev } = L, r = hsi.r;
  const lx = cx - r - 134, rx = cx + r + 6, colW = 128;
  const winX = rev ? 803 : 770, winW = 1020 - winX;
  return {
    ...L,
    win: { x: winX, y: 512, w: winW, h: 184 },
    // the lower edge, right: the transponder and the time side by side, from the photograph (IM 172S NAV III Figure 7-2; p. 7-62: "along
    // the lower edge of the PFD")
    xpdr: { x: 716, y: 700, w: 176, h: 30 }, time: { x: 894, y: 700, w: 126, h: 30 },
    // the inset map: lower left; in reversion (engine strip on the left) it takes the lower-right window place and an
    // open window covers it (decision ق40)
    inset: rev ? { x: winX, y: 512, w: winW, h: 184 } : { x: 6, y: 512, w: 244, h: 178 },
    oat: rev ? { x: asi.x, y: asi.y + asi.h + 30, w: asi.w, h: 28 } : { x: L.x0 + 8, y: 696, w: 132, h: 30 },
    hdgBox: { x: cx - r - 132, y: hsi.cy - r + 30, w: 114, h: 28 }, crsBox: { x: cx + r + 18, y: hsi.cy - r + 30, w: 114, h: 28 },
    wind: { x: lx, y: 558, w: colW, h: 46 }, dme: { x: lx, y: 608, w: colW, h: 48 },
    brg1: { x: lx, y: 660, w: colW, h: 70 }, brg2: { x: rx, y: 626, w: colW, h: 70 },   // brg2 stands over the transponder's bar
    mins: { x: alt.x - 104, y: alt.y + alt.h - 34, w: 100, h: 32 },
    gs: { x: alt.x - 24, y: L.cy - 84, w: 18, h: 168 },
    mkr: { x: alt.x - 46, y: alt.y + 4, w: 36, h: 30 },
    vnv: { x: alt.x, y: TOP_H + 3, w: alt.w, h: 26 },
    tfc: { x: asi.x + asi.w + 14, y: TOP_H + 38, w: 96, h: 24 },
    arc: { cx: hsi.cx, cy: hsi.cy + 96, R: 192 },
  };
}

// ---------------------------------------------------------------------------------------------------- top bar
export function freqTxt(v, dec) {
  if (typeof v === "number" && Number.isFinite(v)) return (v >= 1000 ? v / 1000 : v).toFixed(dec);
  if (typeof v === "string" && v) return v;
  return dec === 3 ? "---.---" : "---.--";
}
export function textW(ctx, s, px) { setFont(ctx, px, 700); return ctx.measureText ? ctx.measureText(String(s)).width : String(s).length * px * 0.58; }
// an identifier being typed (CRG p36: the small knob opens a blank entry): the letters so far in cyan and an outline
// box at the character the knob changes, unlike the filled cursor of a field that is only selected (PFD and MFD)
export function editField(ctx, s, x, y, px, charPos) {
  const t = String(s || "_"), pre = textW(ctx, t.slice(0, charPos), px), cw = Math.max(px * 0.6, textW(ctx, t.charAt(charPos) || "_", px));
  text(ctx, t, x, y, px, C.cyan);
  if (isNum(charPos)) box(ctx, x + pre - 2, y - px / 2 - 3, cw + 4, px + 6, null, C.cyan, 2, 2);
}
function arrowRight(ctx, x, y, w, color) {
  seg(ctx, x, y, x + w - 6, y, color, 2.5);
  poly(ctx, [x + w, y, x + w - 9, y - 6, x + w - 9, y + 6], color, null);
}
export function drawTopBar(ctx, V, A) {
  const R = A.radio || {}, tune = R.tune || {}, cdiSrc = A.nav && A.nav.cdi ? A.nav.cdi.source : null;
  for (let i = 0; i < 2; i++) {
    const y = i ? ROW2 : ROW1, k = i ? "2" : "1";
    // NAV: standby (in the cyan tuning box when the NAV knobs tune this radio), active (green when it is the CDI source), ident
    const nv = R["nav" + k] || {};
    text(ctx, "NAV" + k, 8, y, 15, C.white);
    if (nv.powered === false) redX(ctx, 60, y - 11, 200, 22);
    else {
      if (tune.nav === "NAV" + k) box(ctx, 60, y - 12, 88, 24, null, C.cyan, 1.5, 2);
      text(ctx, freqTxt(nv.stby, 2), 144, y, 20, C.white, "right");
      dblArrow(ctx, 162, y);
      text(ctx, freqTxt(nv.active, 2), 180, y, 20, cdiSrc === "NAV" + k ? C.green : C.white);
      if (nv.ident && nv.inRange !== false) text(ctx, String(nv.ident), 256, y, 15, cdiSrc === "NAV" + k ? C.green : C.white, "left", 700, 42);
    }
    // COM: active (green for the radio of the microphone), standby in the tuning box, the radio's name, TX / RX
    const cm = R["com" + k] || {};
    const micCol = cm.mic ? C.green : C.white;
    text(ctx, "COM" + k, 1016, y, 15, micCol, "right");
    if (cm.powered === false) { redX(ctx, 776, y - 11, 196, 22); continue; }
    if (tune.com === "COM" + k) box(ctx, 878, y - 12, 88, 24, null, C.cyan, 1.5, 2);
    text(ctx, freqTxt(cm.active, 3), 850, y, 20, micCol, "right");
    dblArrow(ctx, 864, y);
    text(ctx, freqTxt(cm.stby, 3), 962, y, 20, C.white, "right");
    if (cm.tx) { box(ctx, 734, y - 10, 34, 20, C.green, null, 0, 3); text(ctx, "TX", 751, y + 1, 14, C.black, "center"); }
    else if (cm.rx) { box(ctx, 734, y - 10, 34, 20, null, C.green, 1.5, 3); text(ctx, "RX", 751, y + 1, 14, C.green, "center"); }
  }
  // the navigation status line (CRG p1 top bar): the active leg, then DIS / DTK / TRK; without a leg GS and TRK
  const g = A.nav && A.nav.gps;
  const mid = 512;
  if (g && g.active) {
    const from = g.from ? String(g.from) : g.from_label ? String(g.from_label) : "", to = String(g.active);
    const isDto = !g.from;
    const wf = from ? textW(ctx, from, 18) : 0, wt = textW(ctx, to, 18), wa = 34, wd = isDto ? textW(ctx, "D", 18) + 12 : 0;
    let x = mid - (wf + wa + wt + wd + (from ? 8 : 0)) / 2;
    if (isDto) { text(ctx, "D", x, ROW1, 18, C.magenta); arrowRight(ctx, x + 14, ROW1, 14, C.magenta); x += wd; }
    else { text(ctx, from, x, ROW1, 18, C.magenta); x += wf + 8; }
    if (!isDto) { arrowRight(ctx, x, ROW1, wa - 6, C.magenta); x += wa; }
    text(ctx, to, x, ROW1, 18, C.magenta);
    const dis = isNum(g.dis_nm) ? (g.dis_nm < 10 ? g.dis_nm.toFixed(1) : String(Math.round(g.dis_nm))) + "NM" : "--.-NM";
    const dtk = isNum(g.dtk) ? hdg3(g.dtk) + "°" : "---°";
    text(ctx, "DIS", 318, ROW2, 14, C.white); text(ctx, dis, 350, ROW2, 17, C.magenta);
    text(ctx, "DTK", 444, ROW2, 14, C.white); text(ctx, dtk, 478, ROW2, 17, C.magenta);
    text(ctx, "TRK", 566, ROW2, 14, C.white); text(ctx, hdg3(V.trk) + "°", 600, ROW2, 17, C.magenta);
  } else {
    text(ctx, "GS", 318, ROW1, 15, C.white); text(ctx, Math.round(Math.max(0, V.gs)) + "KT", 346, ROW1, 18, C.magenta);
    text(ctx, "TRK", 466, ROW1, 15, C.white); text(ctx, hdg3(V.trk) + "°", 504, ROW1, 18, C.magenta);
  }
}

// ---------------------------------------------------------------------------------------------------- AFCS and FD
// The AFCS status box (CRG p19-22): lateral armed (white) and active (green) on the left, AP in the middle, vertical
// active (green) with its reference and armed (white) on the right. A mode that changed by itself blinks (inverted);
// AP after a disconnect blinks yellow, or red after an abnormal one (sim/afcs.js out.ap.alert). The AFCS's own alerts
// (PFT, PTCH, ROLL, PTRM, AFCS, the mistrims) are shown in the box too (digest of IM 7 / CRG): ours sit in its middle
// section beside AP, in their colours (decision ق39).
function modeText(ctx, s, x, y, px, col, flash, now, align = "center") {
  if (!s) return 0;
  const w = textW(ctx, s, px);
  if (flash && blink(now)) {
    const x0 = align === "left" ? x - 5 : x - w / 2 - 5;
    box(ctx, x0, y - px / 2 - 3, w + 10, px + 6, col, null, 0, 2); text(ctx, s, x, y, px, C.black, align);
  } else text(ctx, s, x, y, px, col, align);
  return w;
}
const AFCS_COL = { green: C.green, yellow: C.yellow, red: C.red, white: C.white };
export function drawAfcsBar(ctx, L, A, now) {
  const f = A.pfd.afcs;
  if (!f || f.shown === false) return;
  const ap = A.ap || {}, y = TOP_H + 18, cx = L.cx;
  // lateral section (cx-230 .. cx-76)
  modeText(ctx, f.lat_armed, cx - 196, y, 18, C.white, false, now);
  modeText(ctx, f.lat_active, cx - 120, y, 21, C.green, !!(ap.lat && ap.lat.flash), now);
  // middle section (cx-76 .. cx+75): AP, then the AFCS alerts
  const mid = [];
  if (f.ap) mid.push({ s: f.ap, px: 21, col: AFCS_COL[f.ap_color] || C.green, flash: !!(ap.alert && ap.alert.flash) });
  for (const a of Array.isArray(f.alerts) ? f.alerts : []) mid.push({ s: a.id, px: 16, col: AFCS_COL[a.color] || C.white, flash: false });
  if (mid.length) {
    const ws = mid.map((m) => textW(ctx, m.s, m.px)), gap = 10, tot = ws.reduce((a, b) => a + b, 0) + gap * (mid.length - 1);
    const k = Math.min(1, 140 / tot);   // squeeze rather than spill out of the section
    let x = cx - (tot * k) / 2;
    mid.forEach((m, i) => { modeText(ctx, m.s, x, y, m.px * (k < 1 ? Math.max(0.75, k) : 1), m.col, m.flash, now, "left"); x += (ws[i] + gap) * k; });
  }
  // vertical section (cx+75 .. cx+230): active, its reference, armed; the reference and armed share what is left
  let x = cx + 84;
  x += modeText(ctx, f.vert_active, x, y, 21, C.green, !!(ap.vert && ap.vert.flash), now, "left") + 8;
  const right = cx + 226, room = right - x;
  const wr = f.vert_ref ? textW(ctx, f.vert_ref, 17) : 0, wa = f.vert_armed ? textW(ctx, f.vert_armed, 17) : 0;
  const k = wr + wa + (wr && wa ? 8 : 0) > room ? room / (wr + wa + 8) : 1;
  if (f.vert_ref) text(ctx, f.vert_ref, x, y, 17, C.white, "left", 700, Math.max(20, wr * k));
  if (f.vert_armed) text(ctx, f.vert_armed, right, y, 17, C.white, "right", 700, Math.max(20, wa * k));
}
export function drawFdAv(ctx, L, V, A) {
  const fd = A.pfd.fd;
  if (!fd || !fd.shown) return;
  const dp = isNum(fd.pitch_deg) ? fd.pitch_deg - V.pitch : 0, dr = isNum(fd.roll_deg) ? fd.roll_deg - V.roll : 0;
  ctx.save(); ctx.translate(L.cx, L.cy - clamp(dp, -20, 20) * L.ppd); ctx.rotate(clamp(dr, -45, 45) * D2R);
  poly(ctx, [-96, 30, 0, -4, 96, 30, 86, 36, 0, 8, -86, 36], C.magenta, "#000", 1.5);
  restore(ctx);
}
// unusual attitude (CRG p110): red chevrons in the pitch scale point back to the horizon (ours: at 40/50° up, -30/-40° down)
export function drawUaChevrons(ctx, L, V, A) {
  if (!A.ua) return;
  const { cx, cy, ppd } = L;
  ctx.save(); ctx.beginPath(); ctx.rect(L.ladder[0] - 40, L.ladder[1], L.ladder[2] + 80, L.ladder[3]); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-V.roll * D2R); ctx.translate(0, V.pitch * ppd);
  const up = V.pitch > 0;
  for (const p of up ? [40, 50] : [-30, -40]) {
    const y = -p * ppd, d = up ? 1 : -1;   // the chevron's tip points towards the horizon
    poly(ctx, [-44, y - 14 * d, 0, y + 16 * d, 44, y - 14 * d, 44, y - 4 * d, 0, y + 26 * d, -44, y - 4 * d], C.red, "#000", 1);
  }
  restore(ctx);
}

// ---------------------------------------------------------------------------------------------------- HSI
// colours of the course pointer and its source label (CRG p1): GPS magenta, VOR/LOC green
const srcCol = (src) => (src === "GPS" ? C.magenta : C.green);
function cdiOf(A) {
  const c = (A.nav && A.nav.cdi) || {};
  const p = A.pfd;
  // the course shown: the source's course; GPS without a leg or OBS keeps the OBS course (the pointer stays on the
  // ramp as before, without a deviation bar: decision ق41)
  let crs = isNum(c.crs) ? c.crs : null, kept = false;
  if (crs === null && c.source === "GPS" && p.obs && isNum(p.obs.crs)) { crs = p.obs.crs || 360; kept = true; }
  return { ...c, crsShown: crs, kept };
}
function cdiParts(ctx, r, cdi, col) {
  // in a frame rotated to the course, centred on the CDI: two dots each side, the deviation bar, the pointer, TO/FROM
  ctx.strokeStyle = C.white; ctx.lineWidth = 2;
  for (const dx of [-0.5, -0.25, 0.25, 0.5]) { ctx.beginPath(); ctx.arc(dx * r, 0, 5, 0, TAU); ctx.stroke(); }
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = "butt"; ctx.beginPath();
  ctx.moveTo(0, -0.44 * r); ctx.lineTo(0, -r + 30); ctx.moveTo(0, 0.44 * r); ctx.lineTo(0, r - 12);
  if (!cdi.kept && isNum(cdi.dev_dots)) { const dev = clamp(cdi.dev_dots, -2.5, 2.5) * 0.25 * r; ctx.moveTo(dev, -0.38 * r); ctx.lineTo(dev, 0.38 * r); }
  ctx.stroke();
  poly(ctx, [0, -r + 9, -12, -r + 32, 12, -r + 32], col, null);
  if (cdi.toFrom === "TO") poly(ctx, [0, -0.3 * r - 14, -7, -0.3 * r + 7, 7, -0.3 * r + 7], C.white, "#000", 1);
  else if (cdi.toFrom === "FROM") poly(ctx, [0, 0.3 * r + 14, -7, 0.3 * r - 7, 7, 0.3 * r - 7], C.white, "#000", 1);
}
// bearing pointers (CRG p143): BRG1 a single cyan line, BRG2 a double one, through the centre towards the station
function brgPointer(ctx, r, two) {
  ctx.strokeStyle = C.cyan; ctx.lineWidth = 2.5; ctx.beginPath();
  for (const dx of two ? [-4, 4] : [0]) { ctx.moveTo(dx, -r + 26); ctx.lineTo(dx, -0.3 * r); ctx.moveTo(dx, 0.3 * r); ctx.lineTo(dx, r - 6); }
  ctx.stroke();
  poly(ctx, two ? [0, -r + 8, -11, -r + 26, 11, -r + 26] : [0, -r + 10, -9, -r + 26, 9, -r + 26], null, C.cyan, 2.5);
}
const brgOk = (b) => b && b.src && b.src !== "off" && b.valid && isNum(b.brg_deg);
function hsiLabels(ctx, cx, cy, r, A, cdi) {
  const col = srcCol(cdi.source);
  text(ctx, cdi.label || cdi.source || "", cx - 0.36 * r, cy - 0.33 * r, 17, col, "center");
  if (cdi.source === "GPS" && cdi.scale) text(ctx, String(cdi.scale), cx + 0.36 * r, cy - 0.33 * r, 17, C.magenta, "center");
  const o = A.pfd.obs || {};
  if (o.susp) text(ctx, "SUSP", cx + 0.4 * r, cy + 0.36 * r, 16, C.white, "center");
  else if (o.on) text(ctx, "OBS", cx + 0.4 * r, cy + 0.36 * r, 16, C.white, "center");
  if (cdi.source !== "GPS" && cdi.valid === false) text(ctx, "NO SIG", cx - 0.38 * r, cy + 0.36 * r, 14, C.amber, "center");
}
export function drawHsiAv(ctx, L, V, A, rose, now) {
  const H = L.hsi, p = A.pfd, cdi = cdiOf(A), bug = num(p.hdgBug && p.hdgBug.deg, num(V.ap.hdg_bug_deg, NaN));
  const showHdgBox = !A.ua && (p.legacyBoxes || p.hdgBox), showCrsBox = !A.ua && (p.legacyBoxes || p.crsBox);
  const boxes = () => {
    if (showHdgBox) { const b = L.hdgBox; box(ctx, b.x, b.y, b.w, b.h, C.black, C.dim, 1.5); text(ctx, "HDG", b.x + 6, b.y + 14, 15, C.white); text(ctx, isNum(bug) ? hdg3(bug) + "°" : "---°", b.x + b.w - 6, b.y + 14, 20, C.cyan, "right"); }
    if (showCrsBox) { const b = L.crsBox; box(ctx, b.x, b.y, b.w, b.h, C.black, C.dim, 1.5); text(ctx, "CRS", b.x + 6, b.y + 14, 15, C.white); text(ctx, cdi.crsShown !== null && !cdi.kept ? hdg3(cdi.crsShown) + "°" : "---°", b.x + b.w - 6, b.y + 14, 20, srcCol(cdi.source), "right"); }
  };
  if (!V.ahrsOk) {   // IM 3-20: red X over the HSI; the selected heading and course stay (pilot settings)
    const { cx, cy, r } = H;
    ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, TAU); ctx.fillStyle = C.black; ctx.fill();
    redX(ctx, cx - r, cy - r, 2 * r, 2 * r);
    box(ctx, cx - 36, cy - r - 48, 72, 30, C.black, C.white, 1.5); text(ctx, "---°", cx + 2, cy - r - 32, 24, C.white, "center");
    boxes();
    return;
  }
  if (String(p.hsi).toUpperCase() === "ARC") drawArc(ctx, L, V, A, cdi, bug);
  else draw360(ctx, L, V, A, cdi, bug, rose);
  boxes();
}
function draw360(ctx, L, V, A, cdi, bug, rose) {
  const { cx, cy, r } = L.hsi, hdg = V.hdg, p = A.pfd;
  ctx.beginPath(); ctx.arc(cx, cy, r + 2, 0, TAU); ctx.fillStyle = "rgba(18,20,24,0.9)"; ctx.fill();
  for (const d of [45, 135, 225, 315]) radial(ctx, cx, cy, r + 4, r + 14, d, C.white, 2);
  for (const d of [-18, -9, 9, 18]) radial(ctx, cx, cy, r + 6, r + 18, d, C.white, 2);   // turn rate: half and standard rate over 6 s
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-hdg * D2R); ctx.drawImage(rose, -rose.width / 2, -rose.height / 2); restore(ctx);
  for (const [k, two] of [["brg1", false], ["brg2", true]]) {
    const b = p[k];
    if (!brgOk(b)) continue;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(sdiff(b.brg_deg, hdg) * D2R); brgPointer(ctx, r, two); restore(ctx);
  }
  if (cdi.crsShown !== null) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(sdiff(cdi.crsShown, hdg) * D2R); cdiParts(ctx, r, cdi, srcCol(cdi.source)); restore(ctx); }
  if (isNum(bug)) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(sdiff(bug, hdg) * D2R);
    poly(ctx, [-11, -r - 1, 11, -r - 1, 11, -r + 10, 5, -r + 10, 0, -r + 4, -5, -r + 10, -11, -r + 10], C.cyan, "#000", 1);
    restore(ctx);
  }
  const trend = V.turn * 6;   // heading in 6 s
  if (Math.abs(trend) > 0.3) {
    const a = clamp(trend, -26, 26) * D2R;
    ctx.beginPath(); ctx.arc(cx, cy, r + 12, -Math.PI / 2, -Math.PI / 2 + a, a < 0); ctx.strokeStyle = C.magenta; ctx.lineWidth = 5; ctx.stroke();
  }
  poly(ctx, [cx, cy - r + 3, cx - 9, cy - r - 9, cx + 9, cy - r - 9], C.white, "#000", 1);  // lubber
  planeShape(ctx, cx, cy, 0, 0.95);
  hsiLabels(ctx, cx, cy, r, A, cdi);
  box(ctx, cx - 36, cy - r - 48, 72, 30, C.black, C.white, 1.5);
  text(ctx, hdg3(hdg) + "°", cx + 2, cy - r - 32, 24, C.white, "center");
}
// ARC HSI (CRG p143 HSI FRMT): a 120° arc of the compass over the aircraft at the bottom (our drawing: decision ق41)
function drawArc(ctx, L, V, A, cdi, bug) {
  const { cx, cy, R } = L.arc, hdg = V.hdg, p = A.pfd, SPAN = 60;
  ctx.save(); ctx.beginPath(); ctx.rect(cx - 280, cy - R - 60, 560, SOFT.y - (cy - R - 60)); ctx.clip();
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R + 2, (-90 - SPAN - 4) * D2R, (-90 + SPAN + 4) * D2R); ctx.closePath(); ctx.fillStyle = "rgba(18,20,24,0.85)"; ctx.fill();
  arcStroke(ctx, cx, cy, R, -SPAN - 4, SPAN + 4, C.white, 2);
  for (let d = Math.ceil((hdg - SPAN) / 5) * 5; d <= hdg + SPAN; d += 5) {
    const a = sdiff(d, hdg), w = wrap(d);
    radial(ctx, cx, cy, R - (w % 10 === 0 ? 14 : 8), R, a, C.white, w % 10 === 0 ? 2 : 1.5);
    if (w % 30 === 0) { const [x, y] = polar(cx, cy, R - 30, a); text(ctx, ({ 0: "N", 90: "E", 180: "S", 270: "W" })[w] || String(w / 10), x, y, w % 90 === 0 ? 22 : 19, C.white, "center"); }
  }
  for (const [k, two] of [["brg1", false], ["brg2", true]]) {
    const b = p[k];
    if (!brgOk(b)) continue;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(sdiff(b.brg_deg, hdg) * D2R); brgPointer(ctx, R, two); restore(ctx);
  }
  // the course pointer and the CDI turn about the aircraft (the arc's centre), as in the 360 format; the lower half
  // falls under the softkeys
  if (cdi.crsShown !== null) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(sdiff(cdi.crsShown, hdg) * D2R); cdiParts(ctx, R, cdi, srcCol(cdi.source)); restore(ctx); }
  if (isNum(bug)) {
    const a = clamp(sdiff(bug, hdg), -SPAN - 3, SPAN + 3);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a * D2R);
    poly(ctx, [-11, -R - 1, 11, -R - 1, 11, -R + 10, 5, -R + 10, 0, -R + 4, -5, -R + 10, -11, -R + 10], C.cyan, "#000", 1);
    restore(ctx);
  }
  poly(ctx, [cx, cy - R + 3, cx - 9, cy - R - 9, cx + 9, cy - R - 9], C.white, "#000", 1);
  planeShape(ctx, cx, cy - 6, 0, 0.7);
  text(ctx, cdi.label || cdi.source || "", cx - 0.3 * R, cy - 0.22 * R, 17, srcCol(cdi.source), "center");
  if (cdi.source === "GPS" && cdi.scale) text(ctx, String(cdi.scale), cx + 0.3 * R, cy - 0.22 * R, 17, C.magenta, "center");
  const o = p.obs || {};
  if (o.susp || o.on) text(ctx, o.susp ? "SUSP" : "OBS", cx + 0.3 * R, cy - 0.08 * R, 16, C.white, "center");
  restore(ctx);
  box(ctx, cx - 36, cy - R - 48, 72, 30, C.black, C.white, 1.5);
  text(ctx, hdg3(hdg) + "°", cx + 2, cy - R - 32, 24, C.white, "center");
}

// the side windows of the HSI: wind (PFD > WIND, options 1-3), DME (PFD > DME), BRG1 / BRG2 information
export function drawHsiSide(ctx, L, V, A) {
  const p = A.pfd;
  if (A.ua) return;                                   // CRG p110: removed in unusual attitudes
  const w = p.wind || {};
  if (w.on) {
    const b = L.wind;
    box(ctx, b.x, b.y, b.w, b.h, C.win, C.dim, 1.5, 2);
    if (!w.shown || !isNum(w.dir) || !isNum(w.kt)) text(ctx, "NO WIND DATA", b.x + b.w / 2, b.y + b.h / 2, 14, C.white, "center", 700, b.w - 8);
    else if (w.opt === 1) {
      const hd = num(w.head_kt), xw = num(w.cross_kt);
      const ax = b.x + 18, ay = b.y + b.h / 2;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(hd >= 0 ? Math.PI : 0); poly(ctx, [0, -14, -7, -2, -2, -2, -2, 14, 2, 14, 2, -2, 7, -2], C.white, null); restore(ctx);
      text(ctx, String(Math.round(Math.abs(hd))), ax + 14, ay, 17, C.white);
      const bx = b.x + 76;
      ctx.save(); ctx.translate(bx, ay); ctx.rotate(xw >= 0 ? -Math.PI / 2 : Math.PI / 2); poly(ctx, [0, -14, -7, -2, -2, -2, -2, 14, 2, 14, 2, -2, 7, -2], C.white, null); restore(ctx);
      text(ctx, String(Math.round(Math.abs(xw))), bx + 14, ay, 17, C.white);
    } else {
      const ax = b.x + 22, ay = b.y + b.h / 2;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate((w.dir + 180 - V.hdg) * D2R); poly(ctx, [0, -16, -8, -2, -2, -2, -2, 16, 2, 16, 2, -2, 8, -2], C.white, null); restore(ctx);
      if (w.opt === 3) { text(ctx, hdg3(w.dir) + "°", b.x + 46, ay - 10, 16, C.white); text(ctx, Math.round(w.kt) + "KT", b.x + 46, ay + 11, 16, C.white); }
      else text(ctx, Math.round(w.kt) + "KT", b.x + 46, ay, 17, C.white);
    }
  }
  const d = p.dmeWin || {};
  if (d.on) {
    const b = L.dme;
    box(ctx, b.x, b.y, b.w, b.h, C.win, C.dim, 1.5, 2);
    text(ctx, "DME", b.x + 6, b.y + 12, 14, C.white); text(ctx, String(d.src || "NAV1"), b.x + b.w - 6, b.y + 12, 14, C.green, "right");
    text(ctx, d.shown && isNum(d.mhz) ? d.mhz.toFixed(2) : "---.--", b.x + 6, b.y + 34, 16, C.green);
    text(ctx, d.shown && isNum(d.nm) && d.ident ? (d.nm < 100 ? d.nm.toFixed(1) : String(Math.round(d.nm))) + "NM" : "--.-NM", b.x + b.w - 6, b.y + 34, 16, C.white, "right");
  }
  for (const [k, two] of [["brg1", false], ["brg2", true]]) {
    const g = p[k];
    if (!g || !g.src || g.src === "off") continue;
    const b = L[k], src = g.src === "gps" ? "GPS" : g.src.toUpperCase();
    box(ctx, b.x, b.y, b.w, b.h, C.win, C.dim, 1.5, 2);
    text(ctx, g.valid && isNum(g.dist_nm) ? (g.dist_nm < 100 ? g.dist_nm.toFixed(1) : String(Math.round(g.dist_nm))) + "NM" : "--.-NM", b.x + 8, b.y + 13, 16, C.white, "left", 700, b.w - 56);
    text(ctx, g.ident ? String(g.ident) : "----", b.x + 8, b.y + 35, 16, C.cyan, "left", 700, b.w - 50);
    text(ctx, src, b.x + 8, b.y + 57, 15, C.cyan);
    // the pointer's own symbol (single or double line) under its name
    const sx = b.x + b.w - 22, top = b.y + 26, bot = b.y + b.h - 6;
    ctx.strokeStyle = C.cyan; ctx.lineWidth = 2; ctx.beginPath();
    for (const dx of two ? [-3, 3] : [0]) { ctx.moveTo(sx + dx, bot); ctx.lineTo(sx + dx, top + 12); }
    ctx.stroke(); poly(ctx, [sx, top, sx - 7, top + 12, sx + 7, top + 12], null, C.cyan, 2);
    text(ctx, k.toUpperCase(), b.x + b.w - 6, b.y + 13, 13, C.cyan, "right");
  }
}

// ---------------------------------------------------------------------------------------------------- tapes and boxes
// V-speed references (TMR/REF, CRG p2): a cyan bug with its letter beside the airspeed tape, while ON
const REF_TAG = [["glide", "G"], ["vr", "R"], ["vx", "X"], ["vy", "Y"]];
export function drawSpeedRefs(ctx, T, ias, A, ppk) {
  const refs = A.pfd.refs || {}, cy = T.y + T.h / 2;
  for (const [id, tag] of REF_TAG) {
    const r = refs[id];
    if (!r || !r.on || !isNum(r.kt)) continue;
    const y = cy - (r.kt - ias) * ppk;
    if (y < T.y + 6 || y > T.y + T.h - 6) continue;
    const x = T.x + T.w + 1;
    poly(ctx, [x, y, x + 7, y - 9, x + 24, y - 9, x + 24, y + 9, x + 7, y + 9], C.cyan, "#000", 1);
    text(ctx, tag, x + 15, y + 1, 14, C.black, "center");
  }
}
// ALT UNIT METERS (CRG p143): the selected altitude in metres in a box at the top of the tape, the altitude in metres
// in a box under the readout. The tape leaves both bands free (displays.js drawAltTape top / gap) so no tape number
// hides half under them.
export function altMetresBoxes(L, A, V) {
  const p = A.pfd || {}, alt = L.alt, sel = p.altSel || {};
  if (!p.altMeters) return { sel: null, cur: null };
  return {
    sel: sel.shown !== false && isNum(sel.ft) ? { x: alt.x, y: alt.y + 2, w: alt.w, h: 22 } : null,
    cur: V.adcOk ? { x: alt.x + 4, y: L.cy + 38, w: alt.w - 4, h: 24 } : null,
  };
}
// selected altitude box (with the altitude alerter's blinking), baro box (IN / HPA / STD BARO), meters, minimums,
// marker beacons, glideslope / glidepath indicator, VNV target, the TRAFFIC annunciation
export function drawAltBoxes(ctx, L, V, A, now) {
  const p = A.pfd, alt = L.alt;
  const sel = p.altSel || {}, mb = altMetresBoxes(L, A, V);
  if (sel.shown !== false && isNum(sel.ft)) {
    const al = sel.alert || {}, lit = al.flash && blink(now);
    const inv = lit && al.why !== "deviation", col = lit && al.why === "deviation" ? C.yellow : C.cyan;
    box(ctx, alt.x, alt.y - 30, alt.w, 28, inv ? C.cyan : C.black, C.dim, 1.5);
    const c = inv ? C.black : col;
    poly(ctx, [alt.x + 6, alt.y - 26, alt.x + 15, alt.y - 26, alt.x + 15, alt.y - 19, alt.x + 11, alt.y - 16, alt.x + 15, alt.y - 13, alt.x + 15, alt.y - 6, alt.x + 6, alt.y - 6], c, null);
    text(ctx, String(Math.round(sel.ft)), alt.x + alt.w - 6, alt.y - 15, 20, c, "right");
    if (mb.sel) { const r = mb.sel; box(ctx, r.x, r.y, r.w, r.h, C.black, C.dim, 1); text(ctx, Math.round(sel.ft * M_PER_FT) + "M", r.x + r.w - 6, r.y + r.h / 2, 16, C.cyan, "right"); }
  }
  const b = p.baro || {};
  if (b.shown !== false) { box(ctx, alt.x, alt.y + alt.h + 2, alt.w, 26, C.black, C.dim, 1.5); text(ctx, b.text || "--.--IN", alt.x + alt.w / 2, alt.y + alt.h + 15, 18, C.cyan, "center", 700, alt.w - 6); }
  if (mb.cur) {   // the altitude in metres under the readout (CRG p143 ALT UNIT > METERS)
    const r = mb.cur;
    box(ctx, r.x, r.y, r.w, r.h, C.black, C.white, 1.5);
    text(ctx, Math.round(V.alt * M_PER_FT) + "M", r.x + r.w, r.y + r.h / 2, 17, C.white, "right");
  }
  const m = p.minimums || {};
  if (m.shown && m.mode !== "OFF") {
    const r = L.mins, ft = m.mode === "TEMP COMP" && isNum(m.comp_ft) ? m.comp_ft : m.alt_ft;
    const col = m.below ? C.yellow : C.cyan;
    box(ctx, r.x, r.y, r.w, r.h, C.black, C.dim, 1.5);
    text(ctx, m.mode === "TEMP COMP" ? "TEMP" : "BARO", r.x + 5, r.y + 9, 12, C.white); text(ctx, "MIN", r.x + 5, r.y + 23, 12, C.white);
    text(ctx, isNum(ft) ? Math.round(ft) + "FT" : "----FT", r.x + r.w - 5, r.y + r.h / 2, 18, col, "right", 700, 60);
    if (V.adcOk && isNum(ft)) {   // the minimums bug on the tape
      const y = alt.y + alt.h / 2 - (ft - V.alt) * 0.6, top = mb.sel ? mb.sel.y + mb.sel.h : alt.y;
      if (y > top + 4 && y < alt.y + alt.h - 4) { seg(ctx, alt.x, y, alt.x + 22, y, col, 3); seg(ctx, alt.x + 1.5, y, alt.x + 1.5, y + (ft > V.alt ? 12 : -12), col, 3); }
    }
  }
  if (p.markers) {   // marker beacons: O cyan, M amber, I white (the receiver's own colours)
    const k = String(p.markers).charAt(0).toUpperCase(), r = L.mkr, col = k === "O" ? C.cyan : k === "M" ? C.amber : C.white;
    box(ctx, r.x, r.y, r.w, r.h, col, "#000", 1.5, 3); text(ctx, k, r.x + r.w / 2, r.y + r.h / 2 + 1, 20, C.black, "center");
  }
  const cdi = (A.nav && A.nav.cdi) || {};
  if (p.vdi && p.vdi.shown && isNum(cdi.gs_dots)) {   // glideslope (green, LOC) or glidepath (magenta, GPS), 2 dots each way
    const r = L.gs, col = cdi.source === "GPS" ? C.magenta : C.green, mid = r.y + r.h / 2, k = r.h / 2 / 2.5;
    box(ctx, r.x, r.y, r.w, r.h, "rgba(0,0,0,0.55)", C.dim, 1, 2);
    for (const d of [-2, -1, 1, 2]) { ctx.beginPath(); ctx.arc(r.x + r.w / 2, mid + d * k, 4, 0, TAU); ctx.strokeStyle = C.white; ctx.lineWidth = 1.5; ctx.stroke(); }
    seg(ctx, r.x + 2, mid, r.x + r.w - 2, mid, C.white, 2);
    const y = mid + clamp(cdi.gs_dots, -2.5, 2.5) * k;
    poly(ctx, [r.x + r.w / 2, y - 9, r.x + r.w / 2 + 7, y, r.x + r.w / 2, y + 9, r.x + r.w / 2 - 7, y], col, "#000", 1);
    text(ctx, cdi.source === "GPS" ? "GP" : "G", r.x + r.w / 2, r.y - 10, 14, col, "center");
  }
  const vt = p.vnvTarget || {};
  if (vt.shown && isNum(vt.ft)) { const r = L.vnv; box(ctx, r.x, r.y, r.w, r.h, C.black, C.dim, 1); text(ctx, Math.round(vt.ft) + "FT", r.x + r.w - 6, r.y + r.h / 2, 18, C.magenta, "right"); }
  const tf = p.trafficAnn || {};
  if (tf.shown && tf.on) { const r = L.tfc; box(ctx, r.x, r.y, r.w, r.h, C.yellow, null, 0, 2); text(ctx, "TRAFFIC", r.x + r.w / 2, r.y + r.h / 2 + 1, 16, C.black, "center"); }
}

// ---------------------------------------------------------------------------------------------------- transponder box
// code (green while replying modes ON/ALT, white in STBY/GND), mode, R while replying, IDENT while it runs (CRG p15,
// p146). Softkey entry: the digits so far in cyan with dashes; FMS entry: the pair under the knob boxed in cyan.
export function drawXpdrBox(ctx, L, A) {
  const x = A.xpdr, p = A.pfd;
  if (!x || !p.xpdrBox || p.xpdrBox.shown === false) return;
  const r = L.xpdr, y = r.y + r.h / 2;
  box(ctx, r.x, r.y, r.w, r.h, C.black, C.dim, 1.5);
  text(ctx, "XPDR", r.x + 6, y, 13, C.white);
  if (x.mode === "OFF") { redX(ctx, r.x + 46, r.y + 3, r.w - 52, r.h - 6); return; }
  const reply = x.mode === "ON" || x.mode === "ALT";
  const cx = r.x + 50;
  if (isNum(x.entryPair)) {   // FMS knob entry: all four digits, the pair under the knob boxed
    const s = (String(x.entry || x.code || "") + "----").slice(0, 4);
    box(ctx, cx - 4 + x.entryPair * 28, r.y + 3, 30, r.h - 6, null, C.cyan, 1.5, 2);
    for (let i = 0; i < 4; i++) text(ctx, s[i], cx + i * 14, y, 20, C.cyan);
  } else if (typeof x.entry === "string") {   // softkey entry: typed digits cyan, the rest dashes
    const s = (x.entry + "----").slice(0, 4);
    for (let i = 0; i < 4; i++) text(ctx, s[i], cx + i * 14, y, 20, i < x.entry.length ? C.cyan : C.grey);
  } else text(ctx, String(x.code || "----"), cx, y, 20, reply ? C.green : C.white);
  const ident = num(x.ident_s) > 0;
  text(ctx, ident ? "IDNT" : String(x.mode || ""), cx + 66, y, 17, ident ? C.green : reply ? C.green : C.white, "left", 700, 54);
  if (x.reply) { box(ctx, r.x + r.w - 26, r.y + 5, 20, r.h - 10, null, C.white, 1.5, 2); text(ctx, "R", r.x + r.w - 16, y + 1, 15, C.white, "center"); }
}

// the time (IM 172S NAV III p. 7-62; it leaves the screen in an unusual attitude, CRG p110): here the simulator's own clock, the seconds
// since the flight began, the same as the MFD's DEPARTURE TIME. The aircraft shows GPS time: the word is TIME, not a time zone's
export function drawTimeBox(ctx, L, A) {
  const t = A.pfd.time;
  if (!t || !t.shown) return;
  const r = L.time, y = r.y + r.h / 2;
  box(ctx, r.x, r.y, r.w, r.h, C.black, C.dim, 1.5);
  text(ctx, "TIME", r.x + 6, y, 13, C.white);
  text(ctx, isNum(t.t_s) ? hms(t.t_s).join(":") : "--:--:--", r.x + r.w - 6, y, 18, C.white, "right");
}

// ---------------------------------------------------------------------------------------------------- lower-right windows
export const hms = (s) => { const t = Math.max(0, Math.floor(num(s))); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), q = t % 60; return [h, m, q].map((v) => String(v).padStart(2, "0")); };
export const nm = (v) => (isNum(v) ? (v < 10 ? v.toFixed(1) : String(Math.round(v))) + "NM" : "--.-NM");
export const deg = (v) => (isNum(v) ? hdg3(v) + "°" : "---°");
export const LEVEL_COL = { warning: C.red, caution: C.yellow, advisory: C.white };
const NOTICE = {
  wpt_not_found: (n) => `${n.ident || "WAYPOINT"} NOT FOUND`, no_gps: () => "NO GPS POSITION", not_available: () => "NOT AVAILABLE",
  not_supported: () => "NOT AVAILABLE", no_procedure: (n) => `NO PROCEDURE${n.apt ? " " + n.apt : ""}`, no_airway: (n) => `NO AIRWAY AT ${n.ident || ""}`,
  no_pointer: () => "NO MAP POINTER", usr_unsupported: () => "NOT AVAILABLE", in_use: (n) => `${n.ident || "WPT"} IN USE`,
  no_card: () => "NO DATA CARD", no_emergency_list: () => "NO EMERGENCY LIST",
};
export const noticeText = (n) => (n && n.code ? (NOTICE[n.code] ? NOTICE[n.code](n) : String(n.code).toUpperCase().replace(/_/g, " ")) : "");
// a list in a window: rows of [text, colour, cursor?, right text?], scrolled so the row `focus` is in view
export function listRows(ctx, b, y0, rows, focus, px = 16) {
  const max = Math.max(1, Math.floor((b.y + b.h - 6 - y0) / ROW));
  const first = clamp(focus - Math.floor(max / 2), 0, Math.max(0, rows.length - max));
  rows.slice(first, first + max).forEach((r, i) => {
    const y = y0 + i * ROW + ROW / 2;
    field(ctx, r[0], b.x + 10, y, px, r[1] || C.white, "left", !!r[2], r[3] ? b.w - 90 : b.w - 20);
    if (r[3]) text(ctx, r[3], b.x + b.w - 10, y, px, r[4] || C.white, "right", 700, 84);
  });
  if (first > 0) poly(ctx, [b.x + b.w - 12, y0 - 2, b.x + b.w - 18, y0 + 6, b.x + b.w - 6, y0 + 6], C.white, null);
  if (first + max < rows.length) { const y = b.y + b.h - 6; poly(ctx, [b.x + b.w - 12, y, b.x + b.w - 18, y - 8, b.x + b.w - 6, y - 8], C.white, null); }
}
function winDto(ctx, b, w, on) {
  panel(ctx, b.x, b.y, b.w, b.h, "DIRECT TO");
  const cur = (f) => on && w.field === f, x = b.x + 10, xr = b.x + b.w - 10;
  let y = b.y + 38;
  const id = w.ident || "_____";
  field(ctx, id, x, y, 20, C.cyan, "left", cur("ident") && !w.editing);
  if (w.editing && isNum(w.charPos)) {   // the letter under the small knob
    const pre = textW(ctx, id.slice(0, w.charPos), 20), cw = Math.max(12, textW(ctx, id.charAt(w.charPos) || "_", 20));
    box(ctx, x + pre - 2, y - 13, cw + 4, 26, null, C.cyan, 2, 2);
  }
  y += 24; text(ctx, w.found ? String(w.name || "") : id ? "NOT FOUND" : "", x, y, 14, w.found ? C.white : C.amber, "left", 700, b.w - 20);
  y += 24; text(ctx, "ALT", x, y, 14, C.white); field(ctx, isNum(w.alt_ft) ? Math.round(w.alt_ft) + "FT" : "_____FT", x + 96, y, 16, C.cyan, "right", cur("alt"));
  if (w.isApt) field(ctx, String(w.ref || "MSL"), x + 104, y, 16, C.cyan, "left", cur("ref"));
  y += 22; text(ctx, "OFFSET", x, y, 14, C.white); field(ctx, isNum(w.offset_nm) ? w.offset_nm.toFixed(1) + "NM" : "0.0NM", xr, y, 16, C.cyan, "right", cur("off"));
  y += 22; text(ctx, "CRS", x, y, 14, C.white); field(ctx, deg(w.crs_deg), xr, y, 16, C.cyan, "right", cur("crs"));
  y += 26; field(ctx, "ACTIVATE?", b.x + b.w / 2, y, 17, C.white, "center", cur("act"));
}
function winFpl(ctx, b, w, on) {
  const ap = w.approach;
  panel(ctx, b.x, b.y, b.w, b.h, "ACTIVE FLIGHT PLAN");
  const legs = Array.isArray(w.legs) ? w.legs : [], c = w.cursor || {};
  text(ctx, "DTK", b.x + 130, b.y + 33, 12, C.white, "right"); text(ctx, "DIS", b.x + 180, b.y + 33, 12, C.white, "right"); text(ctx, "ALT", b.x + b.w - 8, b.y + 33, 12, C.white, "right");
  const rows = legs.map((L) => ({ L }));
  if (w.ins && isNum(c.row)) rows.splice(c.row, 0, { ins: w.ins });
  if (!rows.length) rows.push({ empty: true });
  const y0 = b.y + 42, max = Math.floor((b.h - 46) / ROW), foc = isNum(c.row) ? c.row : Math.max(0, num(w.active, 0));
  const first = clamp(foc - Math.floor(max / 2), 0, Math.max(0, rows.length - max));
  rows.slice(first, first + max).forEach((r, i) => {
    const y = y0 + i * ROW + ROW / 2, k = first + i;
    if (r.ins) {   // a new waypoint being entered: the letters and the character box, then the identifier to confirm
      if (r.ins.stage === "ident") editField(ctx, r.ins.text, b.x + 22, y, 16, r.ins.charPos);
      else { field(ctx, String(r.ins.text || ""), b.x + 22, y, 16, C.cyan, "left", true, 90); text(ctx, "ENT TO INSERT", b.x + b.w - 8, y, 11, C.grey, "right"); }
      return;
    }
    if (r.empty) { field(ctx, "_____", b.x + 22, y, 16, C.cyan, "left", on); return; }
    const L = r.L, act = !!L.active, col = act ? C.magenta : C.white;
    if (act) poly(ctx, [b.x + 6, y - 6, b.x + 16, y, b.x + 6, y + 6], C.magenta, null);
    if (L.seg === "apr" && k > 0 && rows[k - 1].L && rows[k - 1].L.seg !== "apr") seg(ctx, b.x + 4, y - ROW / 2, b.x + b.w - 4, y - ROW / 2, C.dim, 1);
    field(ctx, String(L.ident) + (L.hold ? " H" : ""), b.x + 22, y, 16, col, "left", on && c.row === k && c.col !== "alt", 74);
    text(ctx, isNum(L.dtk) ? hdg3(L.dtk) + "°" : "", b.x + 130, y, 15, col, "right");
    text(ctx, isNum(L.dis_nm) ? (L.dis_nm < 100 ? L.dis_nm.toFixed(1) : String(Math.round(L.dis_nm))) : "", b.x + 180, y, 15, col, "right");
    const a = isNum(L.alt_ft) ? String(Math.round(L.alt_ft)) : "_____";
    field(ctx, a, b.x + b.w - 8, y, 15, L.designated ? C.cyan : C.white, "right", on && c.row === k && c.col === "alt", 58);
  });
  if (ap) text(ctx, String(ap.name || "APPROACH") + " " + String(ap.apt || ""), b.x + 10, b.y + 33, 12, C.white, "left", 700, 90);
  if (w.pick && Array.isArray(w.pick.items)) {   // the waypoint list of the small knob (FPL / NRST / RECENT / USER)
    const pb = { x: b.x + 12, y: b.y + 30, w: b.w - 24, h: b.h - 36 };
    panel(ctx, pb.x, pb.y, pb.w, pb.h, "WAYPOINTS");
    listRows(ctx, pb, pb.y + 26, w.pick.items.map((it, i) => [String(it.ident), C.white, i === w.pick.sel, String(it.src || ""), C.dim]), num(w.pick.sel));
  }
}
function winProc(ctx, b, w, on) {
  panel(ctx, b.x, b.y, b.w, b.h, "PROCEDURES");
  const x = b.x + 10;
  let y = b.y + 34;
  const head = [w.apt, w.apr, w.trans].filter(Boolean).map(String);
  if (head.length && w.stage !== "menu") { text(ctx, head.join(" "), x, y, 14, C.white, "left", 700, b.w - 20); y += 20; }
  const list = Array.isArray(w.list) ? w.list : [];
  const name = (it) => (typeof it === "string" ? it : it && (it.name || it.ident)) || "";
  if (w.stage === "menu" || w.stage === "apt" || w.stage === "apr" || w.stage === "trans") {
    const lab = { apt: "AIRPORT", apr: "APPROACH", trans: "TRANSITION" }[w.stage];
    if (lab) { text(ctx, lab, x, y, 12, C.dim); y += 14; }
    listRows(ctx, b, y, list.map((it, i) => [name(it), w.enabled && w.enabled[i] === false ? C.dim : C.white, on && i === w.sel]), num(w.sel), 15);
    return;
  }
  if (w.stage === "mins" || w.stage === "min_alt" || w.stage === "min_temp") {
    text(ctx, "MINIMUMS", x, y + 8, 14, C.white); field(ctx, String(w.mins || "OFF"), b.x + b.w - 10, y + 8, 16, C.cyan, "right", on && w.stage === "mins");
    if (w.mins && w.mins !== "OFF") { y += 24; text(ctx, "ALT", x, y + 8, 14, C.white); field(ctx, isNum(w.min_alt) ? Math.round(w.min_alt) + "FT" : "----FT", b.x + b.w - 10, y + 8, 16, C.cyan, "right", on && w.stage === "min_alt"); }
    if (w.mins === "TEMP COMP") { y += 24; text(ctx, "TEMP", x, y + 8, 14, C.white); field(ctx, isNum(w.min_temp) ? Math.round(w.min_temp) + "°C" : "--°C", b.x + b.w - 10, y + 8, 16, C.cyan, "right", on && w.stage === "min_temp"); }
    return;
  }
  if (w.stage === "load") { field(ctx, String(w.load || "LOAD?"), b.x + b.w / 2, y + 30, 18, C.white, "center", on); return; }
  if (w.stage === "missed") { text(ctx, "ACTIVATE MISSED", b.x + b.w / 2, y + 20, 15, C.white, "center"); field(ctx, "APPROACH?", b.x + b.w / 2, y + 44, 17, C.white, "center", on); }
}
function winNrst(ctx, b, w, on) {
  panel(ctx, b.x, b.y, b.w, b.h, "NEAREST AIRPORTS");
  const apts = Array.isArray(w.airports) ? w.airports : [], rows = Array.isArray(w.rows) ? w.rows : [];
  if (!apts.length) { text(ctx, "NO GPS POSITION", b.x + b.w / 2, b.y + 70, 15, C.amber, "center"); return; }
  const lines = [];
  let focus = 0;
  for (const a of apts) {
    lines.push([String(a.ident), C.white, false, `${deg(a.brg_deg)} ${nm(a.dist_nm)}`]);
    rows.forEach((r, i) => { if (r.ident !== a.ident) return; if (i === w.sel) focus = lines.length; lines.push([`  ${r.type || "COM"}`, C.white, false, isNum(r.mhz) ? r.mhz.toFixed(3) : "", on && i === w.sel ? null : C.cyan]); });
  }
  // the cursor sits on the frequency (CRG p17): drawn as the cyan box on the right-hand text
  const max = Math.max(1, Math.floor((b.h - 32) / ROW)), first = clamp(focus - Math.floor(max / 2), 0, Math.max(0, lines.length - max));
  lines.slice(first, first + max).forEach((r, i) => {
    const y = b.y + 30 + i * ROW + ROW / 2;
    text(ctx, r[0], b.x + 10, y, 15, r[1], "left", 700, 96);
    if (r[3]) field(ctx, r[3], b.x + b.w - 10, y, 15, r[4] || C.white, "right", first + i === focus && on && r[4] === null, 120);
  });
}
function winTmr(ctx, b, w, on, A) {
  panel(ctx, b.x, b.y, b.w, b.h, "TIMER/REFERENCES");
  const T = A.pfd.timer || {}, refs = A.pfd.refs || {}, M = A.pfd.minimums || {}, f = on ? w.field : null, x = b.x + 10, xr = b.x + b.w - 10;
  let y = b.y + 36;
  const [h, m, s] = hms(T.val_s);
  text(ctx, "TIMER", x, y, 13, C.white);
  const tx = b.x + 64;
  field(ctx, h, tx, y, 17, C.cyan, "left", f === "t_h"); text(ctx, ":", tx + 26, y, 17, C.cyan);
  field(ctx, m, tx + 34, y, 17, C.cyan, "left", f === "t_m"); text(ctx, ":", tx + 60, y, 17, C.cyan);
  field(ctx, s, tx + 68, y, 17, C.cyan, "left", f === "t_s");
  field(ctx, String(T.dir || "UP"), xr, y, 15, C.cyan, "right", f === "dir");
  y += 19; field(ctx, String(T.cmd || "START?"), xr, y, 15, C.cyan, "right", f === "run");
  if (T.expired) text(ctx, "EXPIRED", x, y, 13, C.amber);
  y += 20;
  for (const [id, tag] of [["glide", "GLIDE"], ["vr", "Vr"], ["vx", "Vx"], ["vy", "Vy"]]) {
    const r = refs[id];
    if (!r) continue;
    text(ctx, tag, x, y, 15, C.white);
    field(ctx, Math.round(r.kt) + "KT" + (r.changed ? "*" : ""), b.x + 150, y, 16, C.cyan, "right", f === id);
    field(ctx, r.on ? "ON" : "OFF", xr, y, 16, C.cyan, "right", f === id + "_on");
    y += 19;
  }
  y += 1; text(ctx, "MINIMUMS", x, y, 14, C.white); field(ctx, String(M.mode || "OFF"), xr, y, 15, C.cyan, "right", f === "min_mode");
  if (M.mode && M.mode !== "OFF") {
    y += 19; field(ctx, isNum(M.alt_ft) ? Math.round(M.alt_ft) + "FT" : "----FT", b.x + 130, y, 16, C.cyan, "right", f === "min_alt");
    if (M.mode === "TEMP COMP") field(ctx, (isNum(M.temp_c) ? Math.round(M.temp_c) : "--") + "°C", xr, y, 16, C.cyan, "right", f === "min_temp");
  }
}
function winAlerts(ctx, b, w, A) {
  panel(ctx, b.x, b.y, b.w, b.h, "ALERTS");
  const list = (A.pfd.alerts && A.pfd.alerts.list) || [];
  if (!list.length) { text(ctx, "NO ALERTS", b.x + b.w / 2, b.y + 60, 15, C.white, "center"); return; }
  // newest first; an alert not acknowledged yet is drawn inverted in its level's colour (ours, decision ق39)
  const max = Math.floor((b.h - 32) / ROW), first = clamp(num(w.scroll), 0, Math.max(0, list.length - max));
  list.slice(first, first + max).forEach((a, i) => {
    const y = b.y + 30 + i * ROW + ROW / 2, col = LEVEL_COL[a.level] || C.white, s = a.detail ? `${a.text} ${a.detail}` : String(a.text);
    if (!a.ack) { box(ctx, b.x + 6, y - 9, b.w - 12, 18, col, null, 0, 2); text(ctx, s, b.x + 10, y + 1, 14, a.level === "warning" ? C.white : C.black, "left", 700, b.w - 20); }
    else text(ctx, s, b.x + 10, y + 1, 14, col, "left", 700, b.w - 20);
  });
  if (first > 0 || first + max < list.length) text(ctx, `${first + 1}-${Math.min(list.length, first + max)}/${list.length}`, b.x + b.w - 8, b.y + 13, 11, C.dim, "right");
}
function winDme(ctx, b, w, on) {
  panel(ctx, b.x, b.y, b.w, 76, "DME TUNING");
  text(ctx, "DME", b.x + 10, b.y + 48, 15, C.white);
  field(ctx, String(w.sel || "NAV1"), b.x + b.w - 10, b.y + 48, 17, C.green, "right", on);
}
function winHold(ctx, b, w, on) {
  panel(ctx, b.x, b.y, b.w, b.h, w.ppos ? "HOLD AT P.POS" : "HOLD AT WAYPOINT");
  const f = on ? w.field : null, x = b.x + 10, xr = b.x + b.w - 10;
  const rows = [["COURSE", deg(w.crs), "crs"], ["", String(w.dir || "INBOUND"), "dir"], ["TURN", w.turn === "L" ? "LEFT" : "RIGHT", "turn"], ["LEG", String(w.mode || "TIME"), "mode"],
    ["LENGTH", isNum(w.len) ? (w.mode === "DIST" ? w.len + "NM" : w.len + "MIN") : "--", "len"]];
  rows.forEach(([l, v, k], i) => { const y = b.y + 36 + i * 22; text(ctx, l, x, y, 14, C.white); field(ctx, v, xr, y, 16, C.cyan, "right", f === k); });
  field(ctx, String(w.load || "LOAD?"), b.x + b.w / 2, b.y + 36 + 5 * 22 + 4, 17, C.white, "center", f === "load");
}
function winAirway(ctx, b, w, on) {
  panel(ctx, b.x, b.y, b.w, b.h, "LOAD AIRWAY");
  text(ctx, "ENTRY " + String(w.entry || ""), b.x + 10, b.y + 34, 14, C.white);
  if (w.stage === "airway") listRows(ctx, b, b.y + 46, (w.airways || []).map((a, i) => [String(a), C.white, on && i === w.sel]), num(w.sel));
  else { text(ctx, String((w.airways || [])[w.sel] || ""), b.x + b.w - 10, b.y + 34, 14, C.cyan, "right"); listRows(ctx, b, b.y + 46, (w.exits || []).map((a, i) => ["EXIT " + a, C.white, on && i === w.exit]), num(w.exit)); }
}
function winTcomp(ctx, b, w, on) {
  panel(ctx, b.x, b.y, b.w, 100, "TEMP COMP");
  text(ctx, "DEST TEMP", b.x + 10, b.y + 46, 14, C.white); field(ctx, (isNum(w.temp_c) ? Math.round(w.temp_c) : "--") + "°C", b.x + b.w - 10, b.y + 46, 16, C.cyan, "right", on);
  text(ctx, "COMP", b.x + 10, b.y + 74, 14, C.white); text(ctx, w.on ? "ON" : "OFF", b.x + b.w - 10, b.y + 74, 16, C.cyan, "right");
}
// mark(item): an optional right-hand text for an item (the MFD map setup shows which choices are on, step B4)
function winMenu(ctx, b, m, mark) {
  const items = Array.isArray(m.items) ? m.items : [];
  const h = items.length ? Math.min(b.h, 34 + items.length * ROW + 6) : 70, mb = { x: b.x, y: b.y, w: b.w, h };
  panel(ctx, mb.x, mb.y, mb.w, mb.h, "PAGE MENU");
  if (!items.length) { text(ctx, "NO OPTIONS", mb.x + mb.w / 2, mb.y + 46, 15, C.white, "center"); return; }
  text(ctx, "OPTIONS", mb.x + 10, mb.y + 32, 11, C.dim);
  listRows(ctx, mb, mb.y + 38, items.map((it, i) => { const r = mark ? mark(it) : null; return [String(it.label), C.white, i === m.sel, r || "", C.cyan]; }), num(m.sel), 15);
}
function winConfirm(ctx, b, c) {
  const h = 92, y = b.y + Math.max(0, (b.h - h) / 2);
  box(ctx, b.x + 6, y, b.w - 12, h, SOLID ? SOLID_FILL : C.win, C.white, 2, 3);
  text(ctx, String(c.prompt || ""), b.x + b.w / 2, y + 26, 15, C.white, "center", 700, b.w - 24);
  field(ctx, "OK", b.x + b.w / 2 - 44, y + 64, 18, C.white, "center", c.sel === "OK");
  field(ctx, "CANCEL", b.x + b.w / 2 + 40, y + 64, 18, C.white, "center", c.sel === "CANCEL");
}
const WIN = { dto: winDto, fpl: winFpl, proc: winProc, nrst: winNrst, alerts: (ctx, b, w, on, A) => winAlerts(ctx, b, w, A), tmr: winTmr, dme_tune: winDme, hold: winHold, airway: winAirway, tcomp: winTcomp };
export function drawWindows(ctx, L, A) {
  if (A.ua) return;                                   // CRG p110
  drawWindowSet(ctx, L.win, A.pfd, A);
}
// the window, menu, confirmation and notice of one display unit (U = av.out.pfd or av.out.mfd) in the box b; the MFD
// draws its pop-up windows (direct-to, procedures, hold, airway, temperature compensation) with the same pieces (step B4)
export function drawWindowSet(ctx, b, U, A, mark, solid = false) {
  SOLID = !!solid;
  try {
    const w = U.window;
    if (w && WIN[w.kind]) WIN[w.kind](ctx, b, w, w.cursorOn !== false, A);
    else if (w) panel(ctx, b.x, b.y, b.w, 60, String(w.kind || "").toUpperCase());
    if (U.menu) winMenu(ctx, b, U.menu, mark);
    if (U.confirm) winConfirm(ctx, b, U.confirm);
    const n = noticeText(U.notice);
    if (n) { const y = b.y + b.h - 26; box(ctx, b.x + 6, y, b.w - 12, 22, C.black, C.amber, 1.5, 2); text(ctx, n, b.x + b.w / 2, y + 11, 14, C.amber, "center", 700, b.w - 20); }
  } finally { SOLID = false; }
}

// ---------------------------------------------------------------------------------------------------- map labels
// The labels of a map (the MFD maps and the PFD inset) are written whole inside the map box R and clear of the map's
// own texts (keep: orientation, north pointer, range box, DCLTR, the pointer's box, the range ring's label, the page
// group indicator). A label beside its symbol goes right of it, else left, else the same a line lower or higher, and
// takes a place clear of the labels already written when there is one; with no place inside the box clear of keep it
// is left out (decision ق49). keep and the labels are rects { x, y, w, h }.
export const rectsHit = (r, k) => r.x < k.x + k.w && k.x < r.x + r.w && r.y < k.y + k.h && k.y < r.y + r.h;
export function labelPlacer(ctx, R, keep = []) {
  const hard = keep.filter(Boolean), soft = [];
  const fits = (r) => r.x >= R.x + 2 && r.x + r.w <= R.x + R.w - 2 && r.y >= R.y + 1 && r.y + r.h <= R.y + R.h - 1 && !hard.some((k) => rectsHit(r, k));
  const pick = (cs) => cs.find((c) => fits(c.r) && !soft.some((k) => rectsHit(c.r, k))) || cs.find((c) => fits(c.r)) || null;
  const wOf = (s, px, maxW) => (maxW > 0 ? Math.min(maxW, textW(ctx, s, px)) : textW(ctx, s, px));
  // lines [{ s, dy, px, col, maxW }]: the labels of one feature, as one block (they stay together), beside its symbol
  // at (x, y) and dx away from it; dy is each line's middle from y
  function side(x, y, dx, lines) {
    const ls = lines.filter((l) => l && l.s);
    if (!ls.length || x < R.x || x > R.x + R.w || y < R.y - 14 || y > R.y + R.h + 14) return null;   // symbol off the map: no label
    const w = Math.max(...ls.map((l) => wOf(l.s, l.px, l.maxW))), top = Math.min(...ls.map((l) => l.dy - l.px / 2 - 1));
    const h = Math.max(...ls.map((l) => l.dy + l.px / 2 + 1)) - top, cs = [];
    for (const sy of [0, h + 4, -(h + 4)]) for (const right of [true, false]) cs.push({ right, sy, r: { x: right ? x + dx : x - dx - w, y: y + top + sy, w, h } });
    const c = pick(cs);
    if (!c) return null;
    soft.push(c.r);
    for (const l of ls) text(ctx, l.s, c.right ? x + dx : x - dx, y + l.dy + c.sy, l.px, l.col, c.right ? "left" : "right", 700, l.maxW || 0);
    return c.r;
  }
  // a centred label (a hill's name, an airway's ident): moved sideways to stay whole inside, else a line lower or higher
  function centre(s, x, y, px, col, maxW = 0) {
    if (!s) return null;
    const w = wOf(s, px, maxW), h = px + 2, cx = clamp(x, R.x + 2 + w / 2, R.x + R.w - 2 - w / 2);
    const c = pick([0, h + 2, -(h + 2)].map((sy) => ({ sy, r: { x: cx - w / 2, y: y + sy - h / 2, w, h } })));
    if (!c) return null;
    soft.push(c.r);
    text(ctx, s, cx, y + c.sy, px, col, "center", 700, maxW);
    return c.r;
  }
  return { side, centre };
}

// ---------------------------------------------------------------------------------------------------- inset map
// The PFD inset map (INSET softkey; CRG p141): data/world.json around the aircraft, heading-up (or the MFD map's
// orientation), its range on the joystick. TOPO shades the hills, TERRAIN colours them against our altitude
// (av.terrain_bands_ft, CRG p82), TRAFFIC shows the TIS targets, DCLTR removes in steps (1: hill names, 2: airways and
// intersections, 3: everything but the flight plan and the runways), the joystick pointer with its bearing and
// distance. Without a GPS position: only the message, no hazards (CRG p109).
export function drawInset(ctx, L, V, A, world, terrainBands) {
  const p = A.pfd, I = p.inset || {};
  if (!I.shown) return;
  const b = L.inset;
  ctx.save();
  box(ctx, b.x, b.y, b.w, b.h, C.map, C.winEdge, 1.5, 2);
  ctx.beginPath(); ctx.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); ctx.clip();
  const range = Math.max(0.1, num(I.range_nm, 5)), ppm = (b.h / 2 - 6) / (range * M_PER_NM);
  const mx = b.x + b.w / 2, my = b.y + b.h / 2 + 8;
  const own = [num(V.map && V.map.x_m), num(V.map && V.map.z_m)];
  const ptr = I.pan && I.pointer ? [num(I.pointer.x_m), num(I.pointer.z_m)] : null;
  const up = A.mfd && A.mfd.map && isNum(A.mfd.map.up_deg) ? A.mfd.map.up_deg : V.hdg;
  const ca = Math.cos(-up * D2R), sa = Math.sin(-up * D2R);
  let ctr = own;
  const scr = (x, z, c = ctr) => { const e = (x - c[0]) * ppm, s = (z - c[1]) * ppm; return [mx + e * ca - s * sa, my + e * sa + s * ca]; };
  if (ptr) { const [px, py] = scr(ptr[0], ptr[1]); if (px < b.x + 8 || px > b.x + b.w - 8 || py < b.y + 8 || py > b.y + b.h - 8) ctr = ptr; }
  if (!I.gpsPos) { restore(ctx); text(ctx, "NO GPS POSITION", b.x + b.w / 2, b.y + b.h / 2, 15, C.amber, "center"); text(ctx, rangeLabel(range), b.x + b.w - 6, b.y + b.h - 12, 13, C.white, "right"); return; }
  const W = world || {}, dc = num(I.dcltr, 0), haz = I.hazardsShown !== false, alt = V.alt;
  // the inset's own texts, drawn last, keep the labels away (orientation top right, range box lower right, DCLTR lower
  // left, the pointer's box top left)
  const upTxt = A.mfd && A.mfd.map && A.mfd.map.orient ? { north_up: "NORTH UP", trk_up: "TRK UP", dtk_up: "DTK UP", hdg_up: "HDG UP" }[A.mfd.map.orient] || "HDG UP" : "HDG UP";
  const upW = textW(ctx, upTxt, 11), dcTxt = dc > 0 ? `DCLTR-${dc}` : "";
  const LP = labelPlacer(ctx, b, [
    { x: b.x + b.w - 8 - upW, y: b.y + 5, w: upW + 4, h: 16 },
    { x: b.x + b.w - 58, y: b.y + b.h - 24, w: 56, h: 22 },
    dcTxt ? { x: b.x + 4, y: b.y + b.h - 22, w: textW(ctx, dcTxt, 11) + 4, h: 18 } : null,
    ptr ? { x: b.x + 2, y: b.y + 2, w: 120, h: 24 } : null,
  ]);
  const hills = (W.terrain && W.terrain.hills) || [], base = num(W.terrain && W.terrain.base_ft, 0);
  // the hills of data/world.json (a cosine bump: h_ft at the centre, nothing at r_m): TOPO shades them; TERRAIN fills the
  // part of each hill higher than our altitude less the first band in red, less the second in yellow (the flat ground
  // around the airports is not coloured: decision ق40)
  const within = (h, T) => { const f = 2 * (T - base) / num(h.h_ft, 1) - 1; return f <= -1 ? 1 : f >= 1 ? 0 : Math.acos(f) / Math.PI; };
  if ((I.topo || (I.terrain && haz)) && dc < 3) for (const h of hills) {
    const [x, y] = scr(h.x, h.z), r = num(h.r_m) * ppm;
    if (r < 2 || x + r < b.x || x - r > b.x + b.w || y + r < b.y || y - r > b.y + b.h) continue;
    if (I.topo) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = "rgba(122,96,58,0.5)"; ctx.fill(); }
    if (I.terrain && haz && Array.isArray(terrainBands)) {
      for (const [T, col] of [[alt - terrainBands[1], "rgba(255,210,31,0.6)"], [alt - terrainBands[0], "rgba(255,52,52,0.65)"]]) {
        const k = within(h, T);
        if (k > 0) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, TAU); ctx.fillStyle = col; ctx.fill(); }
      }
    }
    if (dc < 1 && h.name_en && r > 14) LP.centre(String(h.name_en), x, y, 11, "#d9c7a3", 2 * r);
  }
  if (dc < 2) for (const a of W.airways || []) {
    const pts = (a.fixes || []).map((id) => posOf(W, id)).filter(Boolean);
    if (pts.length < 2) continue;
    ctx.beginPath(); pts.forEach((q, i) => { const [x, y] = scr(q[0], q[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.strokeStyle = "rgba(160,170,185,0.6)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  for (const a of W.airports || []) for (const rw of a.runways || []) {
    if (!Array.isArray(rw.a) || !Array.isArray(rw.b)) continue;
    const [x1, y1] = scr(rw.a[0], rw.a[1]), [x2, y2] = scr(rw.b[0], rw.b[1]);
    seg(ctx, x1, y1, x2, y2, C.runway, Math.max(3, num(rw.width_m, 23) * ppm));
  }
  // a waypoint of the flight plan is named once, by the plan's label (as on the MFD map)
  const legs = (A.mfd && A.mfd.fpl && A.mfd.fpl.legs) || [], route = new Set(legs.map((L) => L.ident));
  if (dc < 3) {
    for (const a of W.airports || []) {
      const [x, y] = scr(a.pos[0], a.pos[1]);
      ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.strokeStyle = C.cyan; ctx.lineWidth = 2; ctx.stroke();
      if (!route.has(a.ident)) LP.side(x, y, 9, [{ s: String(a.ident), dy: -9, px: 12, col: C.white }]);
    }
    for (const n of W.navaids || []) {
      if (n.type === "ILS") continue;
      const [x, y] = scr(n.pos[0], n.pos[1]);
      const hx = []; for (let k = 0; k < 6; k++) { const t = (k * 60 + 30) * D2R; hx.push(x + 7 * Math.cos(t), y + 7 * Math.sin(t)); }
      poly(ctx, hx, null, C.cyan, 1.5); ctx.beginPath(); ctx.arc(x, y, 1.6, 0, TAU); ctx.fillStyle = C.cyan; ctx.fill();
      if (!route.has(n.ident)) LP.side(x, y, 10, [{ s: String(n.ident), dy: -9, px: 12, col: C.cyan }]);
    }
    if (dc < 2) for (const n of W.intersections || []) {
      const [x, y] = scr(n.pos[0], n.pos[1]);
      poly(ctx, [x, y - 5, x - 5, y + 4, x + 5, y + 4], null, C.white, 1.2);
      if (range <= 15 && !route.has(n.ident)) LP.side(x, y, 7, [{ s: String(n.ident), dy: -7, px: 10, col: C.grey }]);
    }
  }
  // the flight plan: legs white, the active leg magenta (a direct-to not in the plan from where it started)
  const lp = legs.map((L) => (Array.isArray(L.pos) ? L.pos : posOf(W, L.ident)));
  for (let i = 1; i < legs.length; i++) {
    if (!lp[i - 1] || !lp[i]) continue;
    const [x1, y1] = scr(lp[i - 1][0], lp[i - 1][1]), [x2, y2] = scr(lp[i][0], lp[i][1]);
    seg(ctx, x1, y1, x2, y2, legs[i].active ? C.magenta : C.white, legs[i].active ? 3.5 : 2);
  }
  const g = A.nav && A.nav.gps;
  if (g && g.active && Array.isArray(g.active_pos) && Array.isArray(g.from_pos) && !g.from) {
    const [x1, y1] = scr(g.from_pos[0], g.from_pos[1]), [x2, y2] = scr(g.active_pos[0], g.active_pos[1]);
    seg(ctx, x1, y1, x2, y2, C.magenta, 3.5);
  }
  legs.forEach((L, i) => { if (!lp[i] || dc >= 3 && !L.active) return; const [x, y] = scr(lp[i][0], lp[i][1]); LP.side(x, y, 6, [{ s: String(L.ident), dy: 10, px: 11, col: L.active ? C.magenta : C.white }]); });
  if (I.traffic && I.traffic !== "off" && haz) for (const t of (A.mfd && A.mfd.traffic) || []) {   // TIS targets around us
    if (!isNum(t.brg_deg) || !isNum(t.dist_nm)) continue;
    const d = t.dist_nm * M_PER_NM, q = [own[0] + d * Math.sin(t.brg_deg * D2R), own[1] - d * Math.cos(t.brg_deg * D2R)];
    const [x, y] = scr(q[0], q[1]), col = t.ta ? C.yellow : C.white;
    if (t.ta) { ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fillStyle = col; ctx.fill(); } else poly(ctx, [x, y - 7, x + 6, y, x, y + 7, x - 6, y], null, col, 1.5);
    if (isNum(t.rel_alt_ft)) { const h = Math.round(t.rel_alt_ft / 100); text(ctx, (h >= 0 ? "+" : "-") + String(Math.abs(h)).padStart(2, "0"), x, y + (h >= 0 ? -13 : 13), 11, col, "center"); }
  }
  const [ax, ay] = scr(own[0], own[1]);
  planeShape(ctx, ax, ay, sdiff(V.hdg, up), 0.42);
  if (ptr) {   // the joystick's map pointer with its bearing and distance from us
    const [px, py] = scr(ptr[0], ptr[1]);
    seg(ctx, px - 8, py, px + 8, py, C.white, 2); seg(ctx, px, py - 8, px, py + 8, C.white, 2);
    box(ctx, b.x + 4, b.y + 4, 116, 20, "rgba(0,0,0,0.8)", C.dim, 1);
    text(ctx, `${deg(I.pointer.brg_deg)} ${nm(I.pointer.dist_nm)}`, b.x + 8, b.y + 14, 13, C.white, "left", 700, 108);
  }
  restore(ctx);
  // orientation, range, declutter level
  text(ctx, upTxt, b.x + b.w - 6, b.y + 13, 11, C.white, "right");
  box(ctx, b.x + b.w - 56, b.y + b.h - 22, 52, 18, "rgba(0,0,0,0.8)", C.dim, 1);
  text(ctx, rangeLabel(range), b.x + b.w - 30, b.y + b.h - 13, 13, C.white, "center");
  if (dcTxt) text(ctx, dcTxt, b.x + 6, b.y + b.h - 13, 11, C.white);
}
export const rangeLabel = (r) => (r < 1 ? String(r).replace(/^0/, "") : String(r)) + "NM";
const posCache = new WeakMap();
export function posOf(W, ident) {
  let m = posCache.get(W);
  if (!m) {
    m = new Map();
    for (const a of W.airports || []) { m.set(a.ident, a.pos); for (const rw of a.runways || []) for (const e of rw.ends || []) if (Array.isArray(e.thr)) m.set("RW" + e.id, e.thr); }
    for (const n of W.navaids || []) m.set(n.ident, n.pos);
    for (const n of W.intersections || []) m.set(n.ident, n.pos);
    for (const n of W.user_waypoints || []) m.set(n.ident, n.pos);
    posCache.set(W, m);
  }
  return m.get(ident) || null;
}
