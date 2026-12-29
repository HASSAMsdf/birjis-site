// The painted panel of the live Cessna 172S cockpit (layout.js makes one per layout; cockpit3d.js puts it on the faces): metal plates with their
// seams and screws, frames and group titles, the labels in the manual's own words, and the faces of the keys and rockers.
//
// One drawing, two canvases. Everything is drawn once in the panel's own units (u right, v down, layout.js), and each canvas holds several
// windows ("cells") on that drawing: the whole face at about one pixel a unit, and the places with small letters again, at two to three pixels a
// unit. pack() finds the largest density at which a canvas's cells fit its square (2048 px on the high setting, 1024 on the low one).
//   canvas "upper"  the face above the bend: bezels, audio panel, the pilot's switch panel, ELT and hour meter
//   canvas "lower"  the lower panels (magnetos, breakers, throttle, flaps, cabin heat and air), the pedestal, the parking brake, the wheels' keys
// The names stay "upper" and "lower" because the lighting reads them: SW/CB PANELS lights the first, PEDESTAL the second.
//
// Where the words and lines stand was measured on the photograph (IM Figure 7-2, PDF 207; scale: tools/flight/mk_controls.mjs). Words the
// photograph does not show clearly are the manual's names of the same control. Arabic never goes on the panel; no maker's name or badge is drawn.

export const FONT = '"IBM Plex Sans Arabic", Arial, "Liberation Sans", Helvetica, sans-serif';   // its Latin letters; main.js loads weight 600 and repaints
// UI: the keys on the control wheels are drawn this many times their real size, so a finger finds them and their legends read (decision ق52)
export const YOKE_KEY_SCALE = 1.8;

// Colours (UI): satin dark grey metal, near black bezels, white engraving
export const COL = {
  panel: "#4f5257", plate: "#565a5f", low: "#4b4e53", ped: "#484b50", foot: "#303236", out: "#0d0e0f", seam: "#17181a", lite: "rgba(255,255,255,.17)", ink: "#eceeea", dim: "#b9bcbd",
  bezel: "#27292c", bezelEdge: "#3c3f44", key: "#17181b", keyStroke: "#484c53", keyText: "#f0f1ee", red: "#8a1f1a", redFlip: "#b8322c",
  rocker: "#1b1c1f", rockerFlip: "#3a3e45", white: "#d8dad6", whiteFlip: "#f6f7f3", scaleBlue: "#2f62a8", scaleWhite: "#e4e6e1", hole: "#08090a", metal: "#8f949b", dark: "#101113",
};
// the legend on a key's face: [text, size in panel units, its lines when it stands on more than one]; also the legend of its tile in a sheet (ui.js tileLegend)
export const LABELS = {
  nav_ff: ["↔", 9], com_ff: ["↔", 9], direct_to: ["D→", 8], menu: ["MENU", 6.6], fpl: ["FPL", 6.6], proc: ["PROC", 6.6], clr: ["CLR", 6.6], ent: ["ENT", 6.6],
  aud_com1: ["COM1 MIC", 5.6, ["COM1", "MIC"]], aud_com1_rx: ["COM1", 6.6], aud_com2: ["COM2 MIC", 5.6, ["COM2", "MIC"]], aud_com2_rx: ["COM2", 6.6], aud_coplt: ["COPLT", 6.4], aud_play: ["PLAY", 6.6],
  aud_nav1: ["NAV1", 6.6], aud_nav2: ["NAV2", 6.6], aud_mkr: ["MKR MUTE", 5.6, ["MKR", "MUTE"]], aud_dme: ["DME", 6.6], aud_pa: ["PA", 6.6], aud_spkr: ["SPKR", 6.6], aud_pilot: ["PILOT", 6.4],
  display_backup: ["DISPLAY BACKUP", 0], afcs_ap: ["AP", 7], afcs_fd: ["FD", 7], afcs_nav: ["NAV", 6.6], afcs_alt: ["ALT", 6.6], afcs_vs: ["VS", 7], afcs_flc: ["FLC", 6.6],
  afcs_hdg_mode: ["HDG", 6.6], afcs_apr: ["APR", 6.6], afcs_vnv: ["VNV", 6.6], afcs_up: ["UP", 7], afcs_dn: ["DN", 7], afcs_bc: ["BC", 7], ga: ["GA", 9], ap_disc: ["A/P DISC TRIM INT", 6, ["A/P DISC", "TRIM INT"]], ptt: ["PTT", 8],
  ptt_left: ["PTT", 8], cws: ["CWS", 7],
  // no legend on the part itself (the words stand on the panel beside it): for the tiles only
  parking_brake: ["PARKING BRAKE", 0], alt_static: ["ALT STATIC AIR", 0], fuel_shutoff: ["FUEL SHUTOFF", 0], master_alt: ["ALT", 0], master_bat: ["BAT", 0], stby_batt: ["STBY BATT", 0], avn_bus1: ["BUS 1", 0], avn_bus2: ["BUS 2", 0], fuel_pump: ["FUEL PUMP", 0],
};
// a breaker's own label in at most two lines (split at the space nearest the middle)
export function cbLines(t) {
  const s = String(t || "").trim(); if (s.length <= 6 || !s.includes(" ")) return s ? [s] : [];
  let best = -1; for (let i = 0; i < s.length; i++) if (s[i] === " " && (best < 0 || Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2))) best = i;
  return [s.slice(0, best), s.slice(best + 1)];
}

// ---- the words on the panel: [text, u, v, size, align ("c" when absent, "l", "r"), turned (degrees)]
const BEZEL_WORDS = [   // beside the PFD's knobs, u from the bezel's left edge; the MFD's are the same ones
  ["HDG", 36, 202, 9], ["PUSH HDG SYNC", 36, 255.5, 5], ["ALT", 36, 402, 9],
  ["VOL", 588, 107, 5, "r"], ["PUSH", 598, 104.5, 4], ["SQ", 598, 109.5, 4], ["COM", 575, 128.5, 9], ["PUSH 1-2", 575, 181, 5], ["CRS · BARO", 575, 199, 7.6], ["PUSH CRS CTR", 575, 253, 5], ["RANGE", 575, 267, 7.6], ["PUSH PAN", 575, 319, 5],
  ["FMS", 575, 401.5, 8.5], ["PUSH CRSR", 575, 450, 5],
];
const PFD_WORDS = [["NAV", 36, 128.5, 9], ["PUSH 1-2", 36, 181, 5], ["VOL", 17, 107, 5, "r"], ["PUSH", 24, 104.5, 4], ["ID", 24, 109.5, 4]];   // the NAV knobs are controls of this trainer on the PFD only
const WORDS = [
  // the pilot's switch panel (IM 7-10; Figure 7-2 items 1-5, 8)
  ["STBY BATT", -41, 263, 8.6], ["ARM", -65, 283, 7.6], ["OFF", -84, 306, 7.6, "r"], ["TEST", -65, 330, 7.6], ["TEST", -18, 306, 7.6, "l"],
  ["MASTER", -83, 350, 8.6], ["ALT", -93, 361.5, 7.6], ["BAT", -73, 361.5, 7.6], ["ON", -122.5, 392, 7.6],
  ["AVIONICS", -1, 350, 8.6], ["BUS 1", -12, 361.5, 7.2, "c"], ["BUS 2", 13, 361.5, 7.2, "c"], ["ON", -43, 392, 7.6], ["ON", 37, 392, 7.6],
  ["DIMMING", -49, 480, 8.6], ["SW/CB", -77, 491.5, 6.8], ["PANELS", -77, 498.5, 6.8], ["STDBY", -14, 491.5, 6.8], ["IND", -14, 498.5, 6.8], ["PEDESTAL", -71, 573.5, 6.8], ["AVIONICS", -9, 573.5, 6.8],
  ["LIGHTS", 116, 480, 8.6], ["BEACON", 37, 500, 7.2], ["LAND", 76.5, 500, 7.6], ["TAXI", 116, 500, 7.6], ["NAV", 155.5, 500, 7.6], ["STROBE", 195, 500, 7.2],
  ["FUEL", 44, 567, 7.6], ["PUMP", 44, 575, 7.6], ["PITOT", 84, 567, 7.6], ["HEAT", 84, 575, 7.6],
  // the right panel
  ["ON", 1457, 76, 7.4], ...[..."ELT"].map((c, i) => [c, 1423, 104 + i * 9, 7.4]), ...[..."AUTO"].map((c, i) => [c, 1492, 99.5 + i * 9, 7.4]), ["RESET", 1457, 148, 7.4], ["QUARTZ", 1560, 92, 6.4], ["TOTAL HOURS", 1560, 135, 6.4], ["SMOKING PROHIBITED", 1497, 212, 9],
  // the lower panels
  ["MAGNETOS", -45, 716, 8.2],
  ["ALT STATIC AIR", 631, 780, 7.6], ["PULL ON", 631, 789, 7.6],
  ["THROTTLE", 737, 793, 7.6, "r"], ["PUSH", 737, 802, 7.6, "r"], ["OPEN", 737, 811, 7.6, "r"], ["MIXTURE", 957, 793, 7.6, "l"], ["PULL", 957, 802, 7.6, "l"], ["LEAN", 957, 811, 7.6, "l"],
  ["WING FLAPS", 1112, 703, 7.6], ["CABIN", 1280, 737, 7.8, "r"], ["HT", 1280, 746, 7.8, "r"], ["CABIN", 1280, 804, 7.8, "r"], ["AIR", 1280, 813, 7.8, "r"],
  // the pedestal
  ["NOSE", 683, 948, 8.4], ["DOWN", 683, 958, 8.4], ...[..."TAKE OFF"].map((c, i) => [c, 673.5, 1048 + i * 10, 7.6]), ["NOSE", 683, 1194, 8.4], ["UP", 683, 1204, 8.4], ["MIC JACK", 926, 932, 8.4],
  ["AUX", 735, 1254, 8], ["AUDIO IN", 735, 1263, 8], ["POWER OUTLET", 806, 1236, 8.6], ["12V - 10A", 806, 1246, 8.6], ["FUEL SHUTOFF", 862, 1411, 8.4], ["PULL OFF", 862, 1421, 8.4],
  ["FUEL", 906, 1459, 7], ["SELECTOR", 906, 1467, 7], ["BOTH", 806, 1434.5, 8.4],
];
// the placards IM Section 2 asks for, on the faces drawn here; their numbers come from the value rows (P.v)
const placards = (v) => [
  [`MANEUVERING SPEED - ${v("spd.va_2550")} KIAS`, 150, 43, 7.6, "l"],                                                // IM 2-22, item 9: above the PFD, clear of the glareshield's lower left corner
  [v("fuel.usable").toFixed(1) + " GAL.", 806, 1443, 6.2], ["TAKEOFF", 752, 1435, 6.2], ["LANDING", 752, 1443, 6.2], ["ALL FLIGHT", 861, 1435, 6.2], ["ATTITUDES", 861, 1443, 6.2],   // IM 2-21, item 2: at the fuel selector
  ...[[711, "LEFT"], [905, "RIGHT"]].flatMap(([u, side]) => [[side, u, 1485, 8.4], [v("fuel.usable_per_tank").toFixed(1) + " GAL.", u, 1495.5, 6.2], ["LEVEL", u, 1504, 6.2], ["FLIGHT", u, 1512, 6.2], ["ONLY", u, 1520, 6.2]]),
];
// thin white lines: [closed?, points…]
const LINES = [
  [0, [913, 942], [938, 942]], [0, [933, 939], [939, 942], [933, 945]],                                            // the arrow to the microphone's jack, on the pedestal's right side
  [0, [-85, 276], [-85, 268], [2, 268], [2, 276]],                                                                 // STBY BATT bracket
  [1, [-111, 485], [12, 485], [12, 640], [-111, 640]],                                                             // DIMMING frame
  [0, [21, 494], [21, 485], [212, 485], [212, 494]],                                                               // LIGHTS bracket (IM 7-54)
  [0, [-90, 733], [-90, 723], [0, 723], [0, 733]],                                                             // MAGNETOS bracket
];
// raised plates: [corner radius, points, [screws]] (upper: seen above the bend; lower: below it)
export const PLATES = [
  { id: "switches", canvas: "upper", pts: [[-79, 213], [36, 213], [46, 225], [46, 466], [215, 466], [225, 476], [225, 640], [205, 654], [-150, 654], [-159, 351], [-144, 318]],
    parts: [[[-79, 213], [36, 213], [46, 225], [46, 654], [-150, 654], [-159, 351], [-144, 318]], [[46, 466], [215, 466], [225, 476], [225, 640], [205, 654], [46, 654]]],
    screws: [[-68, 226], [30, 228], [-146, 470], [-141, 640], [34, 648], [213, 480], [207, 640]] },
  { id: "cbL", canvas: "lower", pts: [[-122, 694], [265, 694], [277, 706], [277, 850], [265, 862], [-122, 862], [-130, 854], [-130, 702]], screws: [[-119, 705], [-119, 851], [265, 705], [265, 851], [73, 851]] },
  { id: "cbR", canvas: "lower", pts: [[307, 694], [575, 694], [583, 702], [583, 854], [575, 862], [307, 862], [299, 854], [299, 702]], screws: [[571, 706], [571, 850], [440, 853]] },
];
export const PLATE_T = 0.0012, DECAL_T = 0.0004;   // UI (m): how far a plate, and a flat piece of the drawing laid on the face, stand off it

// L: the layout under construction { rows, byId, rect, inVariant, variant(), mountOf, BEZELS, box: { uL, uR, vb, vp, vs, v1, pu0, pu1, outline }, P, flap }
export function createPanelPaint(L) {
  const { rows, byId, rect, BEZELS, box: B, P } = L, v = (id) => P.v(id), D2R = Math.PI / 180;
  const pfdB = BEZELS.find((b) => b.id === "pfd").r, mfdB = BEZELS.find((b) => b.id === "mfd").r, audB = BEZELS.find((b) => b.id === "audio").r, DX = mfdB[0] - pfdB[0];
  const scr = byId.get("pfd")?.screen || [pfdB[0] + 89, pfdB[1] + 21, 432, 324];
  const [bx, by, bw, bh] = pfdB, sx0 = scr[0], sx1 = scr[0] + scr[2], sy1 = scr[1] + scr[3];
  const yokeKeys = rows.filter((c) => L.mountOf(c)), yk = [0, 1].map((i) => yokeKeys.filter((c) => L.mountOf(c).yoke === i)).filter((a) => a.length).map((a) => {
    const rs = a.map((c) => rect(c)); return [Math.min(...rs.map((r) => r[0] - r[2] / 2)) - 5, Math.min(...rs.map((r) => r[1] - r[3] / 2)) - 5, Math.max(...rs.map((r) => r[0] + r[2] / 2)) + 5, Math.max(...rs.map((r) => r[1] + r[3] / 2)) + 5]; });
  const pb = byId.get("parking_brake"), pbr = pb ? rect(pb) : [262, 926, 180, 30];
  // the windows on the drawing: id, canvas, [u0, v0, u1, v1]; k = density against the canvas's other cells; base = the plain one; dx = also the MFD's
  const CELLS = [
    { id: "face", canvas: "upper", r: [B.uL, 0, B.uR, B.vb], base: true },
    { id: "pfdL", canvas: "upper", r: [bx, by, sx0, by + bh] }, { id: "mfdL", canvas: "upper", r: [bx + DX, by, sx0 + DX, by + bh] }, { id: "bezR", canvas: "upper", r: [sx1, by, bx + bw, by + bh], dx: DX },
    { id: "va", canvas: "upper", r: [86, 36, 222, 50] }, { id: "keys", canvas: "upper", r: [sx0, sy1, sx1, by + bh], dx: DX, k: 0.8 }, { id: "audio", canvas: "upper", r: [audB[0], audB[1], audB[0] + audB[2], audB[1] + audB[3]] },
    { id: "sw1", canvas: "upper", r: [-162, 210, 46, 657] }, { id: "sw2", canvas: "upper", r: [46, 463, 228, 657] }, { id: "elt", canvas: "upper", r: [1405, 62, 1624, 224], k: 0.8 },
    { id: "band", canvas: "lower", r: [B.uL, B.vb, B.uR, B.vp], base: true },
    { id: "cbL", canvas: "lower", r: [-132, 692, 279, 864] }, { id: "cbR", canvas: "lower", r: [297, 692, 585, 864] }, { id: "c1", canvas: "lower", r: [586, 696, 992, 862], k: 0.85 }, { id: "c2", canvas: "lower", r: [1074, 694, 1366, 862], k: 0.85 },
    { id: "ped", canvas: "lower", r: [B.pu0, B.vp, B.pu1, B.v1], k: 0.75 }, { id: "brake", canvas: "lower", r: [pbr[0] - pbr[2] / 2 - 2, pbr[1] - pbr[3] / 2 - 2, pbr[0] + pbr[2] / 2 + 2, pbr[1] + pbr[3] / 2 + 2], k: 0.8 },
    ...yk.map((r, i) => ({ id: "wheel" + i, canvas: "lower", r, k: YOKE_KEY_SCALE * 0.8 })),
  ];
  const cellById = new Map(CELLS.map((c) => [c.id, c]));

  // ---- the faces cockpit3d.js draws: { canvas, cell, region, lift (m off the plane), pts: [[u, v]…], sides (draw its edge down to the plane) }
  function rounded(x, y, w, h, r, on = [1, 1, 1, 1], seg = 4) {   // corners: top right, bottom right, bottom left, top left
    const out = [], cs = [[x + w, y, -1, 1, -90], [x + w, y + h, -1, -1, 0], [x, y + h, 1, -1, 90], [x, y, 1, 1, 180]];
    cs.forEach(([cx, cy, dx, dy, a0], i) => { if (!on[i]) { out.push([cx, cy]); return; } for (let j = 0; j <= seg; j++) { const a = (a0 + (90 * j) / seg) * D2R; out.push([cx + dx * r + Math.cos(a) * r, cy + dy * r + Math.sin(a) * r]); } });
    return out;
  }
  const FACES = [{ canvas: "upper", cell: "face", region: "upper", lift: 0, pts: [[B.uL, 0], [B.uR, 0], [B.uR, B.vb], [B.uL, B.vb]] }, { canvas: "lower", cell: "band", region: "band", lift: 0, pts: [[B.uL, B.vb], [B.uR, B.vb], [B.uR, B.vp], [B.uL, B.vp]] },
    { canvas: "lower", cell: "ped", region: "ped", lift: 0, pts: [[B.pu0, B.vp], [B.pu1, B.vp], [B.pu1, B.vs], [B.pu0, B.vs]] }, { canvas: "lower", cell: "ped", region: "foot", lift: 0, pts: [[B.pu0, B.vs], [B.pu1, B.vs], [B.pu1, B.v1], [B.pu0, B.v1]] }];
  const bz = L.bezelDepth, rx = BEZELS[0].rx;
  for (const [dx, left] of [[0, "pfdL"], [DX, "mfdL"]]) FACES.push({ canvas: "upper", cell: left, region: "upper", lift: bz, pts: rounded(bx + dx, by, sx0 - bx, bh, rx, [0, 0, 1, 1]) }, { canvas: "upper", cell: "bezR", region: "upper", lift: bz, pts: rounded(sx1 + dx, by, bx + bw - sx1, bh, rx, [1, 1, 0, 0]) },
    { canvas: "upper", cell: "keys", region: "upper", lift: bz, pts: [[sx0 + dx, sy1], [sx1 + dx, sy1], [sx1 + dx, by + bh], [sx0 + dx, by + bh]] }, { canvas: "upper", cell: "face", region: "upper", lift: bz, pts: [[sx0 + dx, by], [sx1 + dx, by], [sx1 + dx, scr[1]], [sx0 + dx, scr[1]]] });
  FACES.push({ canvas: "upper", cell: "audio", region: "upper", lift: bz, pts: rounded(...audB, BEZELS.find((b) => b.id === "audio").rx) });
  for (const p of PLATES) (p.parts || [p.pts]).forEach((pts, i) => FACES.push({ canvas: p.canvas, cell: p.id === "switches" ? ["sw1", "sw2"][i] : p.id, region: p.canvas === "upper" ? "upper" : "band", lift: PLATE_T, pts }));
  for (const [id, reg] of [["va", "upper"], ["elt", "upper"], ["c1", "band"], ["c2", "band"]]) { const [a, b, c, d] = cellById.get(id).r; FACES.push({ canvas: cellById.get(id).canvas, cell: id, region: reg, lift: DECAL_T, pts: [[a, b], [c, b], [c, d], [a, d]] }); }
  // the edges that show: [points, region, lift]
  const EDGES = [...BEZELS.filter((b) => !b.variant).map((b) => ({ pts: rounded(...b.r, b.rx), region: "upper", lift: bz, bezel: true })), ...PLATES.map((p) => ({ pts: p.pts, region: p.canvas === "upper" ? "upper" : "band", lift: PLATE_T }))];

  const inPoly = (pts, x, y) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) on = !on; } return on; };
  // how far the surface a control stands on is off the plane (bezels are layout.js's own)
  function liftAt(region, u, vv) {
    if (region !== "upper" && region !== "band") return 0;
    let z = 0; for (const f of FACES) if (f.region === region && f.lift < bz && inPoly(f.pts, u, vv)) z = Math.max(z, f.lift); return z;
  }

  // ---- the canvases
  const G = 5;   // px painted round each cell, so mipmaps never mix two cells
  function pack(cells, S) {
    for (let d = S / 420; d > S / 4000; d *= 0.985) {
      const it = cells.map((c) => { const w = c.r[2] - c.r[0], q = c.base ? (S - 2 * G) / w : d * (c.k || 1); return { c, q, w: Math.ceil(w * q) + 2 * G, h: Math.ceil((c.r[3] - c.r[1]) * q) + 2 * G }; }).sort((a, b) => (b.c.base ? 1 : 0) - (a.c.base ? 1 : 0) || b.h - a.h);
      const sky = [[0, 0, S]], out = {}; let ok = true;   // the skyline: [x, y, width]
      for (const p of it) {
        let best = null;
        for (let i = 0; i < sky.length; i++) { let y = 0, left = p.w, j = i; if (sky[i][0] + p.w > S) break; while (left > 0) { y = Math.max(y, sky[j][1]); left -= sky[j][2]; j++; } if (y + p.h <= S && (!best || y < best.y)) best = { x: sky[i][0], y }; }
        if (!best) { ok = false; break; }
        out[p.c.id] = { x: best.x + G, y: best.y + G, q: p.q };
        const x0 = best.x, x1 = x0 + p.w, nw = [];
        for (const [x, y, w] of sky) { if (x + w <= x0 || x >= x1) { nw.push([x, y, w]); continue; } if (x < x0) nw.push([x, y, x0 - x]); if (x + w > x1) nw.push([x1, y, x + w - x1]); }
        nw.push([x0, best.y + p.h, p.w]); nw.sort((a, b) => a[0] - b[0]); sky.length = 0; for (const s of nw) { const t = sky[sky.length - 1]; if (t && t[1] === s[1]) t[2] += s[2]; else sky.push(s); }
      }
      if (ok) return out;
    }
    throw new Error("panelpaint: the cells do not fit");
  }
  function makeCanvas(w, h) {
    if (typeof document !== "undefined" && document.createElement) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
    if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
    return null;
  }
  let S0 = null;   // { Q, upper: { w, h }, lower, at: { cell: { x, y, q } }, upperCanvas, lowerCanvas, version }
  function paint(quality) {
    const S = quality === "low" || (typeof quality === "number" && quality < 1.2) ? 1024 : 2048;
    S0 = { Q: quality, size: S, upper: { w: S, h: S }, lower: { w: S, h: S }, at: { ...pack(CELLS.filter((c) => c.canvas === "upper"), S), ...pack(CELLS.filter((c) => c.canvas === "lower"), S) } };
    const up = makeCanvas(S, S), lo = makeCanvas(S, S);
    if (up && lo) { S0.upperCanvas = up; S0.lowerCanvas = lo; repaint(); }
    return S0;
  }
  const uvAt = (id, u, vv) => { const c = cellById.get(id), a = S0.at[id], uu = c.dx && u > c.r[2] + 1 ? u - c.dx : u; return [(a.x + (Math.min(c.r[2], Math.max(c.r[0], uu)) - c.r[0]) * a.q) / S0.size, 1 - (a.y + (Math.min(c.r[3], Math.max(c.r[1], vv)) - c.r[1]) * a.q) / S0.size]; };
  // the finest cell that holds a control's whole face
  function cellOf(c) {
    const r = rect(c); if (!r) return null; let best = null;
    for (const q of CELLS) for (const dx of q.dx ? [0, q.dx] : [0]) { const [u, w] = [r[0] - dx, r[2] / 2]; if (u - w >= q.r[0] - 0.5 && u + w <= q.r[2] + 0.5 && r[1] - r[3] / 2 >= q.r[1] - 0.5 && r[1] + r[3] / 2 <= q.r[3] + 0.5 && (!best || S0.at[q.id].q > S0.at[best.q.id].q)) best = { q, u, v: r[1], w: r[2], h: r[3] }; }
    return best;
  }
  // UV rect [u0, v0, du, dv] (flipY = true, the three.js default for a canvas texture) of a control's painted face
  function uvRect(c) {
    if (!S0) return null; const p = cellOf(c); if (!p) return null;
    const a = uvAt(p.q.id, p.u - p.w / 2, p.v + p.h / 2), b = uvAt(p.q.id, p.u + p.w / 2, p.v - p.h / 2);
    return { canvas: p.q.canvas, uv: [a[0], a[1], b[0] - a[0], b[1] - a[1]], q: S0.at[p.q.id].q };
  }

  // ---- drawing (panel units)
  let x = null, W = [0, 0, 0, 0];   // the context, and the window being painted (nothing outside it is drawn)
  const vis = (u, vv, r) => u + r > W[0] && u - r < W[2] && vv + r > W[1] && vv - r < W[3];
  function path(pts, close = true) { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (close) x.closePath(); }
  function boxAt(u, vv, w, h, r, fill, stroke, sw = 1) { x.beginPath(); if (x.roundRect) x.roundRect(u, vv, w, h, r); else x.rect(u, vv, w, h); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = sw; x.stroke(); } }
  function circ(u, vv, r, fill, stroke, sw = 1) { x.beginPath(); x.arc(u, vv, r, 0, Math.PI * 2); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = sw; x.stroke(); } }
  function txt(t, u, vv, size, { align = "c", turn = 0, fill = COL.ink, maxW } = {}) {
    if (!vis(u, vv, size * t.length)) return;
    x.save(); x.translate(u, vv); if (turn) x.rotate(turn * D2R);
    x.font = `600 ${size}px ${FONT}`; x.fillStyle = fill; x.textAlign = align === "l" ? "left" : align === "r" ? "right" : "center"; x.textBaseline = "alphabetic";
    const y = size * 0.35; if (maxW) x.fillText(t, 0, y, maxW); else x.fillText(t, 0, y); x.restore();
  }
  // the soft dark round a part that stands on the panel
  function halo(u, vv, r, a = 0.5) { if (!vis(u, vv, r * 1.5)) return; const g = x.createRadialGradient(u, vv, r * 0.7, u, vv, r * 1.4); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.beginPath(); x.arc(u, vv, r * 1.4, 0, Math.PI * 2); x.fill(); }
  function screw(u, vv, r = 5.4) {
    if (!vis(u, vv, r + 3)) return;
    circ(u, vv, r + 1.6, "rgba(0,0,0,.42)"); const g = x.createLinearGradient(u - r, vv - r, u + r, vv + r); g.addColorStop(0, "#8b8f95"); g.addColorStop(1, "#34373b"); circ(u, vv, r, g, "#1c1d1f", 0.6);
    x.strokeStyle = "#1a1b1d"; x.lineWidth = r * 0.3; const a = ((u * 7 + vv * 13) % 90) * D2R, c = Math.cos(a) * r * 0.62, s = Math.sin(a) * r * 0.62; x.beginPath(); x.moveTo(u - c, vv - s); x.lineTo(u + c, vv + s); x.moveTo(u + s, vv - c); x.lineTo(u - s, vv + c); x.stroke();
  }
  // a plate: its fill, a dark seam round it and light on its upper left edge
  function plate(pts, fill, screws = []) {
    path(pts); x.lineWidth = 5; x.strokeStyle = "rgba(0,0,0,.28)"; x.stroke(); if (fill) { x.fillStyle = fill; x.fill(); } x.lineWidth = 1.6; x.strokeStyle = COL.seam; x.stroke();
    x.save(); path(pts); x.clip(); x.translate(1.3, 1.5); path(pts); x.lineWidth = 1.4; x.strokeStyle = COL.lite; x.stroke(); x.restore();
    for (const [u, vv] of screws) screw(u, vv);
  }
  const rectPts = (u0, v0, u1, v1, r = 8) => [[u0 + r, v0], [u1 - r, v0], [u1, v0 + r], [u1, v1 - r], [u1 - r, v1], [u0 + r, v1], [u0, v1 - r], [u0, v0 + r]];
  function arrows(u, vv, w, both) { x.strokeStyle = x.fillStyle = COL.keyText; x.lineWidth = 1.1; x.beginPath(); x.moveTo(u - w, vv); x.lineTo(u + w, vv); x.stroke(); for (const s of both ? [-1, 1] : [1]) { x.beginPath(); x.moveTo(u + s * (w + 1.5), vv); x.lineTo(u + s * (w - 3), vv - 2.7); x.lineTo(u + s * (w - 3), vv + 2.7); x.closePath(); x.fill(); } }
  let noise = null;
  function grain(cell, a) {   // a fine satin grain, in canvas pixels
    if (!noise) { noise = makeCanvas(128, 128); const n = noise.getContext("2d"), im = n.createImageData(128, 128); let s = 7; for (let i = 0; i < im.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const g = (s >> 16) & 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = g; im.data[i + 3] = 11; } n.putImageData(im, 0, 0); }
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = x.createPattern(noise, "repeat"); x.fillRect(a.x - G, a.y - G, (cell.r[2] - cell.r[0]) * a.q + 2 * G, (cell.r[3] - cell.r[1]) * a.q + 2 * G); x.restore();
  }

  const labelOf = (c) => LABELS[c.id] || (c.twin && LABELS[c.twin]) || null;
  // one control's own paint at (u, v), w x h: the face of a key or a rocker, or what the panel shows round a part that stands on it
  function decor(c, u, vv, w, h) {
    const art = c.art || "", lab = labelOf(c), id = c.twin || c.id;
    const cap = (fill, r = 2.5) => {
      boxAt(u - w / 2 - 1.2, vv - h / 2 - 1.2, w + 2.4, h + 2.4, r + 1, "rgba(0,0,0,.55)"); boxAt(u - w / 2, vv - h / 2, w, h, r, fill, COL.keyStroke, 0.8);
      if (lab && lab[1]) {
        if (lab[0] === "↔") return arrows(u, vv, w * 0.27, true);
        if (lab[0] === "D→") { txt("D", u - 1, vv, 9.5, { fill: COL.keyText }); return arrows(u, vv, w * 0.33, false); }
        const two = lab[2];
        if (two) { txt(two[0], u, vv - 2.9, lab[1], { fill: COL.keyText, maxW: w - 2 }); txt(two[1], u, vv + 3, lab[1], { fill: COL.keyText, maxW: w - 2 }); } else txt(lab[0], u, vv, lab[1], { fill: COL.keyText, maxW: w - 2.5 });
      } else if (/softkey_/.test(id)) { x.fillStyle = COL.keyText; x.beginPath(); x.moveTo(u, vv - 2.6); x.lineTo(u + 3, vv + 2); x.lineTo(u - 3, vv + 2); x.closePath(); x.fill(); }
    };
    if (art === "key" || art === "key_lit") return cap(COL.key);
    if (art === "key_red") return cap(COL.red);
    if (art === "pullhandle") return cap("#44484e", 6);   // the grey of the panel (Figure 7-2 item 35); it stands in the shade under it
    if (art.startsWith("rocker")) {
      const fill = art === "rocker_red" ? COL.red : art === "rocker_white" ? COL.white : COL.rocker;
      boxAt(u - w / 2, vv - h / 2, w, h, 2, fill, "rgba(0,0,0,.5)", 0.8);
      const g = x.createLinearGradient(0, vv - h / 2, 0, vv + h / 2); g.addColorStop(0, "rgba(255,255,255,.2)"); g.addColorStop(0.49, "rgba(255,255,255,.03)"); g.addColorStop(0.51, "rgba(0,0,0,.16)"); g.addColorStop(1, "rgba(0,0,0,.02)"); x.fillStyle = g; x.fillRect(u - w / 2, vv - h / 2, w, h);
      return;
    }
    if (art === "met_half") {   // one half of the manual electric trim switch on the wheel: its two ways as chevrons (up = nose down)
      boxAt(u - w / 2 - 1, vv - h / 2 - 1, w + 2, h + 2, 3, "#0c0d0e"); boxAt(u - w / 2, vv - h / 2, w, h, 3, COL.rocker, COL.keyStroke, 0.8); x.fillStyle = COL.rockerFlip; x.fillRect(u - w / 2 + 3, vv - 1, w - 6, 2); x.fillStyle = COL.keyText;
      for (const s of [-1, 1]) { const y0 = vv + s * (h / 2 - 3.5), d = s * -2.5; x.beginPath(); x.moveTo(u - 3.2, y0 - d / 2); x.lineTo(u + 3.2, y0 - d / 2); x.lineTo(u, y0 + d); x.closePath(); x.fill(); }
      return;
    }
    if (art === "toggle") { halo(u, vv, 11); circ(u, vv, 9, "#6d7279", "#1b1c1e", 1); circ(u, vv, 5, COL.hole); if (c.id === "stby_batt") circ(u + TEST_LAMP_DU, vv, 7, COL.dark, COL.metal, 1.4); return; }
    if (art === "knob" || art === "knob_outer" || art === "knob_small") {
      halo(u, vv, w / 2 + 1); circ(u, vv, w / 2 + 0.5, COL.dark);
      if (art === "knob_small" && !L.mountOf(c)) { x.strokeStyle = COL.ink; x.lineWidth = 2; x.beginPath(); x.arc(u, vv, w / 2 + 3.5, -150 * D2R, -30 * D2R); x.stroke(); }
      if (positionsStick(c)) { x.fillStyle = COL.ink; for (let i = 0; i < 4; i++) { const a = i * 90 * D2R, r = w / 2 + 3.4; x.beginPath(); for (const [da, dr] of [[-0.16, 0], [0.16, 0], [0, 3]]) x.lineTo(u + Math.cos(a + da) * (r + dr), vv + Math.sin(a + da) * (r + dr)); x.closePath(); x.fill(); } }
      return;
    }
    if (art === "breaker") {
      halo(u, vv, w / 2 + 1, 0.4); circ(u, vv, w / 2, "#7b8087", "#1c1d1f", 1); circ(u, vv, w / 2 - 3, COL.dark);
      const t = cbLines(c.label); t.forEach((s, i) => txt(s, u, vv - h / 2 - 5.8 - (t.length - 1 - i) * 7.6, 7.4, { maxW: 37.6 })); return;
    }
    if (art.startsWith("pullknob")) { const r = L.collar(c); halo(u, vv, r); circ(u, vv, r, "#2b2d30", "#73787f", 1.6); circ(u, vv, r - 5, "#17181a", "#000", 1); circ(u, vv, w * 0.2, COL.hole); return; }
    if (art === "key_switch") {
      halo(u, vv, w / 2); circ(u, vv, w / 2, "#7f848b", "#1c1d1f", 1.4); circ(u, vv, w * 0.32, "#5b5f66", "#25272a", 1.2);
      const pos = Array.isArray(c.positions) ? c.positions : [], ang = v("ck.ignition_deg"); x.strokeStyle = COL.ink; x.lineWidth = 1.2;
      pos.forEach((t, i) => { const a = (ang[i] - 90) * D2R, r0 = w / 2 + 2.5, r1 = r0 + 4, r = r0 + (i === 0 || i === pos.length - 1 ? 9 : 9.5), al = ang[i] < -20 ? "r" : ang[i] > 20 ? "l" : "c"; x.beginPath(); x.moveTo(u + Math.cos(a) * r0, vv + Math.sin(a) * r0); x.lineTo(u + Math.cos(a) * r1, vv + Math.sin(a) * r1); x.stroke(); txt(String(t), u + Math.cos(a) * r - (al === "l" ? 2 : al === "r" ? -2 : 0), vv + Math.sin(a) * r, 7.2, { align: al }); });
      return;
    }
    if (art === "counter") { boxAt(u - 57, vv - 33, 114, 66, 9, "#232528", "#0f1011", 1.4); boxAt(u - 55.6, vv - 31.4, 112, 64, 8, null, COL.lite, 1); screw(u - 45, vv, 4.6); screw(u + 45, vv, 4.6); boxAt(u - w / 2 - 2, vv - h / 2 - 2, w + 4, h + 4, 2, COL.hole); return; }
    if (art === "outlet") { halo(u, vv, w / 2 + 6); boxAt(u - w / 2 - 6, vv - h / 2 - 6, w + 12, h + 12, 8, "#1b1c1e", "#0b0c0d", 1); circ(u, vv, w / 2, "#26282b", "#5b6067", 1.2); circ(u, vv, w / 2 - 6, COL.hole); return; }
    if (art === "jack") { halo(u, vv, w / 2 + 2); circ(u, vv, w / 2, "#8a8f96", "#1c1d1f", 1); circ(u, vv, 4, COL.hole); return; }
    if (art === "flap_lever") {   // the slot, and the scale plate on its left with the flap positions (Figure 7-2 item 21)
      boxAt(u - w / 2, vv - h / 2, w, h, 3, "#131416", "#000", 1); boxAt(u - 3, vv - h / 2 + 5, 6, h - 10, 3, COL.hole);
      // the scale: blue down to 10 degrees, white from there to FULL, each part with its speed limit (IM 2-21, item 4; Figure 7-2)
      const pos = Array.isArray(c.positions) ? c.positions : [], last = pos.length - 1, x0 = u - 53, top = vv - h / 2, at = (i) => top + L.flap[0] + i * L.flap[1], foot = at(last) + 6;
      boxAt(x0, top, 34, h, 1.5, "#131416", "#111", 1); x.fillStyle = COL.scaleBlue; x.fillRect(x0 + 0.6, top + 0.6, 18, at(1) - top - 0.6);
      x.fillStyle = COL.scaleWhite; x.fillRect(x0 + 0.6, at(1), 18, top + h - 0.6 - at(1)); x.fillRect(x0 + 0.6, foot, 32.8, top + h - 0.6 - foot);
      txt(String(v("spd.vfe_10")), x0 + 11.4, (top + at(1)) / 2, 7.4); txt(String(v("spd.vfe_full")), x0 + 11.4, (at(1) + at(last)) / 2, 7.4, { fill: "#101112" });
      pos.forEach((p, i) => { txt(i === last ? "FULL" : i === 0 ? "UP" : p + "°", x0 + 26.4, at(i), 6.6, { maxW: 14 }); });
      return;
    }
    if (art === "trim_wheel") {   // the wheel's slot, and the pointer's own slot on its left (nose down at the top)
      boxAt(u - w / 2, vv - h / 2, w, h, 5, COL.hole, "#000", 1.4); boxAt(u - w / 2 - 1.5, vv - h / 2 - 1.5, w + 3, h + 3, 6, null, COL.lite, 1);
      const ix = u - w / 2 - TRIM_IND.du, iy = vv + TRIM_IND.dv; boxAt(ix - 2.5, iy - TRIM_IND.half, 5, TRIM_IND.half * 2, 2.5, COL.hole, "#5b6067", 0.9); x.fillStyle = COL.ink; x.fillRect(ix - 7.5, iy - 1, 5, 2); return;
    }
    if (art === "fuel_selector") {
      halo(u, vv, w / 2); circ(u, vv, w / 2, "#1b1c1e", "#6a6f76", 1.6); const ang = v("ck.fuel_selector_deg"); x.strokeStyle = COL.ink; x.lineWidth = 2;
      x.beginPath(); x.arc(u, vv, w / 2 - 5, (ang[0] - 90) * D2R, (ang[ang.length - 1] - 90) * D2R); x.stroke(); for (const d of ang) { const a = (d - 90) * D2R; x.beginPath(); x.moveTo(u + Math.cos(a) * (w / 2 - 11), vv + Math.sin(a) * (w / 2 - 11)); x.lineTo(u + Math.cos(a) * (w / 2 - 1), vv + Math.sin(a) * (w / 2 - 1)); x.stroke(); }
      return;
    }
    if (art === "mic") { boxAt(u - w / 2 - 4, vv + h * 0.1, w + 8, h * 0.3, 3, "#0f1011", "#33363a", 1); halo(u, vv, w * 0.55, 0.35); }   // the hanger clip
  }
  const positionsStick = (c) => !!(c.positions && c.positions.stick);

  // ---- the whole drawing, once for each window on it
  function draw() {
    const o = B.outline, right = o.map(([d, y]) => [800 + d, y]), left = o.slice().reverse().map(([d, y]) => [800 - d, y]), face = [...right, ...left];
    // metal: the face, what lies past its rounded edge, the shade under the hood
    x.fillStyle = COL.out; x.fillRect(W[0], W[1], W[2] - W[0], W[3] - W[1]);
    path(face); x.fillStyle = COL.panel; x.fill(); if (W[3] > B.vb) { x.save(); path(face); x.clip(); x.fillStyle = COL.low; x.fillRect(W[0], B.vb, W[2] - W[0], B.vp - B.vb); x.restore(); }
    if (W[3] > B.vp && W[0] < B.pu1 && W[2] > B.pu0) { x.fillStyle = COL.ped; x.fillRect(B.pu0 - 9, B.vp, B.pu1 - B.pu0 + 18, B.vs - B.vp); x.fillStyle = COL.foot; x.fillRect(B.pu0 - 9, B.vs, B.pu1 - B.pu0 + 18, B.v1 - B.vs + 9); }
    if (W[1] < 90) { const g = x.createLinearGradient(0, 0, 0, 80); g.addColorStop(0, "rgba(0,0,0,.6)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(W[0], 0, W[2] - W[0], 80); }
    if (W[1] < B.vp) { x.save(); path(face); x.clip(); path(face); x.lineWidth = 26; x.strokeStyle = "rgba(0,0,0,.16)"; x.stroke(); x.lineWidth = 9; x.strokeStyle = "rgba(0,0,0,.3)"; x.stroke(); x.restore(); }
    // the seams of the big sections and their screws (Figure 7-2)
    if (W[1] < B.vb) {
      plate(rectPts(612, 480, 1203, 672), COL.plate, [[624, 492], [1191, 492], [624, 660], [1191, 660], [795, 492], [980, 492]]);   // the standby instruments' plate
      plate(rectPts(420, 477, 585, 636), COL.plate, [[432, 489], [573, 489], [432, 624], [573, 624]]);
      for (const [u, w] of [[195, 25], [423, 16], [615, 16], [985, 16], [1167, 20], [1383, 32], [1592, 54], [1755, 138], [1731, 606], [1240, 640], [1700, 330], [-60, 80], [-120, 160]]) screw(u, w, 6);
      for (const c of rows) if (c.art === "gauge" && L.inVariant(c)) { const [u, w, d] = rect(c), q = d * 0.45; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) if (!(c.id === "sb_alt" && a < 0 && b > 0)) screw(u + a * q, w + b * q, 4.4); halo(u, w, d / 2 + 7, 0.55); circ(u, w, d / 2 + 7, COL.bezel); }
    }
    if (W[3] > B.vb && W[1] < B.vp) {
      x.strokeStyle = COL.seam; x.lineWidth = 2; for (const u of [591, 1378]) { path([[u, B.vb], [u, 866]], false); x.stroke(); } path([[-140, 870], [1740, 870]], false); x.stroke(); path([[-140, 871.6], [1740, 871.6]], false); x.strokeStyle = COL.lite; x.lineWidth = 1; x.stroke();
      x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(W[0], 872, W[2] - W[0], B.vp - 872);
      plate(rectPts(1392, 699, 1689, 850, 10), "#383b3f", []); circ(1533, 735, 10, "#232528", "#0f1011", 1.4); x.fillStyle = "#55595f"; x.fillRect(1531, 727, 4, 16);   // the map compartment's door and its latch
      for (const [u, w] of [[606, 706], [606, 852], [692, 852], [848, 706], [1000, 706], [1000, 852], [1062, 780], [1215, 852], [1250, 706]]) screw(u, w, 5);
    }
    for (const p of PLATES) plate(p.pts, COL.plate, p.screws);
    if (W[1] < B.vb) for (const b of BEZELS) if (!b.variant || b.variant === L.variant()) {
      const [u, w, bw2, bh2] = b.r; boxAt(u, w, bw2, bh2, b.rx, COL.bezel, COL.bezelEdge, 2); if (b.id === "pfd" || b.id === "mfd") { const dx = b.id === "mfd" ? DX : 0; boxAt(sx0 + dx - 4, scr[1] - 4, scr[2] + 8, scr[3] + 8, 3, "#0b0c0d", "#3a3d42", 1); for (const [a, c] of [[7, 7], [bw2 - 7, 7], [7, bh2 - 7], [bw2 - 7, bh2 - 7]]) screw(u + a, w + c, 3); }
    }
    if (W[1] < B.vb) for (const c of rows) if (c.screen && L.inVariant(c)) { const [a, b, w, h] = c.screen; x.fillStyle = "#000"; x.fillRect(a, b, w, h); }
    // frames, brackets and words
    x.strokeStyle = COL.ink; x.lineWidth = 1.2; x.lineJoin = "round"; for (const [close, ...pts] of LINES) { path(pts, !!close); x.stroke(); }
    boxAt(-114, 369, 62, 87, 3, "#0f1011", "#2c2f33", 1.2); boxAt(-32, 369, 62, 87, 3, "#0f1011", "#2c2f33", 1.2);   // the frames that hold the MASTER and the AVIONICS pairs
    boxAt(1457 - 27, 112 - 27, 54, 54, 4, "#131416", "#3a3d42", 1.4);
    if (W[2] > audB[0] && W[0] < audB[0] + audB[2] && W[1] < B.vb) {   // the audio panel: the frame round the COM keys, the crew keys' bracket, blank keys where this trainer has no function
      boxAt(694, 71, 56, 107, 3, null, COL.dim, 1); path([[694, 342], [694, 364], [750, 364], [750, 342]], false); x.strokeStyle = COL.dim; x.stroke();
      for (const [u, w] of [[707, 139], [737, 139], [707, 165], [737, 165], [737, 220], [707, 273], [707, 299], [707, 325]]) boxAt(u - 11.5, w - 7.5, 23, 15, 2.5, "#1e2023", "#34373c", 0.8);
      txt("DISPLAY BACKUP", 720, 452, 6);
    }
    for (const u of [445, 523]) circ(u, 774, 8, "#33363a", "#1c1d1f", 1); for (const w of [724, 774, 826]) circ(561, w, 8, "#33363a", "#1c1d1f", 1);   // round plugs: no breaker there
    for (const u of [128, 176]) { halo(u, 600, 15, 0.25); circ(u, 600, 15.5, COL.plate, COL.seam, 1.2); }   // the electrical row's two blank plugs
    if (W[3] > 1300 && W[0] < B.pu1) { plate(rectPts(690, 1318, 826, 1388, 6), "#26282b", []); path([[B.pu0, B.vs], [B.pu1, B.vs]], false); x.strokeStyle = COL.seam; x.lineWidth = 2.4; x.stroke(); for (const [u, w] of [[676, 1444], [944, 1444], [676, 1572], [944, 1572], [944, 912]]) screw(u, w, 5); }
    for (const c of rows) { if (!c.at || !L.inVariant(c) || c.art === "yoke") continue; const r = rect(c); if (vis(r[0], r[1], Math.max(r[2], r[3]) + 14)) decor(c, ...r); }
    for (const [dx, list] of [[0, BEZEL_WORDS], [DX, BEZEL_WORDS], [0, PFD_WORDS]]) for (const [t, u, w, s, align] of list) txt(t, bx + u + dx, w, s, { align });
    for (const [t, u, w, s, align, turn] of [...WORDS, ...placards(v)]) txt(t, u, w, s, { align, turn });
    if (L.variant() === "2023+" && byId.get("gi275")) { const r = rect(byId.get("gi275")); txt("STBY", r[0], r[1] + r[3] / 2 + 10, 9); }
    // the breakers' buses: the name written up the side of its row, and a bracket (IM Figure 7-2 items 31, 33, 34, 36-38; Figure 7-7)
    for (const r of L.cbRows) { const u = r.from_x - 6, y = r.y, y0 = Math.max(y - 31, 698), h = y + 13 - y0; txt(r.label, u - 9, y0 + h / 2, 6.8, { turn: -90, maxW: h }); x.strokeStyle = COL.ink; x.lineWidth = 1; path([[u, y0], [u - 4, y0], [u - 4, y + 13], [u, y + 13]], false); x.stroke(); }
  }
  function repaint() {
    if (!S0 || !S0.upperCanvas) return;
    for (const cv of [S0.upperCanvas, S0.lowerCanvas]) { const c = cv.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = COL.panel; c.fillRect(0, 0, S0.size, S0.size); }
    for (const q of CELLS) {
      const a = S0.at[q.id], [u0, v0, u1, v1] = q.r, g = G / a.q; x = (q.canvas === "upper" ? S0.upperCanvas : S0.lowerCanvas).getContext("2d");
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.rect(a.x - G, a.y - G, (u1 - u0) * a.q + 2 * G, (v1 - v0) * a.q + 2 * G); x.clip(); x.setTransform(a.q, 0, 0, a.q, a.x - u0 * a.q, a.y - v0 * a.q);
      W = [u0 - g, v0 - g, u1 + g, v1 + g]; draw(); grain(q, a); x.restore();
    }
    S0.version = (S0.version || 0) + 1;
  }
  return { paint, repaint, uvRect, uvAt, liftAt, faces: FACES, edges: EDGES, cells: CELLS, get state() { return S0; } };
}
// UI (panel units): the TEST lamp stands this far right of the STBY BATT switch; the trim pointer's
// slot stands du left of the wheel's and dv under its middle, half = half its height (Figure 7-2; the TAKE OFF mark is its middle)
export const TEST_LAMP_DU = 37, TRIM_IND = { du: 19, dv: 21, half: 60 };
