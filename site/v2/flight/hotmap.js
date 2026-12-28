// Where a lesson's hotspot is in this cockpit (docs/cockpit-unify-contract.md §2, §6). Pure: no DOM, no three.js.
// The lessons name the hotspots of content/c172/cockpit.json (`hl=a,b`). Most are controls of data/cockpit-controls.json (their row's
// `hotspot`); some are parts of a display's picture, and 19 are the round dials of the classic panel, which this cockpit does not have:
// they lead to where it shows the same reading, and a line says so.
//
//   resolveHot(id, { variant, controls, panel? }) → { ids, regions, note_ar, note_en }
//     id        a hotspot id, or a control id. Unknown: nothing in both lists
//     variant   "2017-2022" | "2023+": a control of the other one is never named; controls = the rows of data/cockpit-controls.json
//     panel     the panel the lesson names; an id says by itself which one it belongs to, so it changes nothing here
//     regions   [{ display: "pfd" | "mfd", x, y, w, h }], parts of the display's picture (0..1 from its top left corner)
//   spotItems(ids, layout) → [{ hot, id | region, wheel, pts, frame }]: what to show of them, with its corners in the cockpit frame
//   spotFrames(items, { w, h }) → [{ hots, items, outlines, ids, points, span }]: the views that show them one after the other, as few
//     as a room of w × h px can show with every one of them big enough to see. ids = the controls whose cards tell about it, points = what the
//     camera fits, span = how many metres of the panel to show at least, so that a small key is seen in its place
//   aimPoints(frame, { w, h, x0, x1, y0, y1 }, layout) → the points for camera.js focus() that put the frame in that room of the stage
//   aimAt(ids, layout, { w, h }) → { ids, points } for focus(): those controls whole on the stage in one view, a push-pull knob pulled out or
//     in, with the panel round them (a checklist's step, modes.js); of controls that have different views, those of the first one's. null:
//     none of them is in this cockpit
//
// A region is where site/v2/flight/displays.js and pfd_av.js draw it (px of the 1024 × 768 picture, the PFD without the engine strip,
// the MFD's strip on its ENGINE page); tests/sim/hotmap.test.mjs draws the displays and finds each reading inside its region.

export const SCREEN_W = 1024, SCREEN_H = 768;
const PFD = {
  attitude: [334, 104, 356, 350],
  speed: [150, 114, 124, 400],                            // the tape, its V-speed bugs and the TAS box
  altitude: [736, 86, 104, 426],                          // the selected altitude, the tape, the altimeter setting
  vsi: [832, 146, 62, 308],
  hsi: [374, 442, 276, 292],                              // the heading box and the rose
  slip: [480, 126, 64, 36],                               // the bar under the bank pointer
  turnRate: [452, 472, 120, 42],                          // the magenta line over the rose: the heading in six seconds
  annun: [886, 90, 136, 214],
  oat: [6, 694, 136, 34],
  navFreq: [2, 2, 296, 54],
  comFreq: [726, 2, 296, 54],
  xpdr: [714, 698, 180, 34],
  time: [892, 698, 130, 34],
};
// the engine strip: the bars are 48 px apart; without the vacuum bar (2023+) what is under it moves up by one
const STRIP_X = 6, STRIP_W = 224;
const row = (y, h) => [STRIP_X, y, STRIP_W, h];
const MFD = {
  rpm: () => row(68, 160), oil: () => row(276, 96), egt: () => row(420, 48), vacuum: (nv) => (nv ? null : row(468, 48)),
  fuel: (nv) => row(nv ? 474 : 522, 68), volts: (nv) => row(nv ? 546 : 594, 50), amps: (nv) => row(nv ? 594 : 642, 50),
};

const DIAL = ["باللوحة الكلاسيكية هذا عدّاد مدوّر، وبهذه القمرة القراءة نفسها هنا.", "On the classic panel this is a round gauge; this cockpit shows the same reading here."];
const SWITCH = ["شكله ومكانه باللوحة الكلاسيكية قد يختلفان، وهذا هو بهذه القمرة.", "On the classic panel its look and place may differ; this is the one in this cockpit."];
// what has no control of its own in the data. standby = the instrument of the standby set that shows the same (2017-2022 only: from 2023
// on one electronic unit shows the three)
const MAP = {
  attitude: { pfd: ["attitude"] }, airspeed_tape: { pfd: ["speed"] }, altitude_tape: { pfd: ["altitude"] }, hsi: { pfd: ["hsi"] },
  asi: { pfd: ["speed"], standby: ["sb_asi"], note: DIAL },
  ai: { pfd: ["attitude"], standby: ["sb_ai"], note: DIAL },
  altimeter: { pfd: ["altitude"], standby: ["sb_alt", "sb_alt_baro"], note: DIAL },
  turn_coordinator: { pfd: ["turnRate", "slip"], note: [
    "لا يوجد منسق انعطاف بهذه القمرة: معدل الانعطاف خط بنفسجي فوق البوصلة، والانزلاق هو العلامة الصغيرة تحت مؤشر الميل.",
    "This cockpit has no turn coordinator: the rate of turn is the magenta line above the compass, and slip is the small mark under the bank pointer."] },
  heading_indicator: { pfd: ["hsi"], note: DIAL },
  vsi: { pfd: ["vsi"], note: DIAL },
  ammeter_vacuum: { mfd: ["amps", "vacuum"], note: DIAL, note23: [
    "طائرات 2023 وما بعدها بلا نظام فاكيوم، فهنا تيار البطارية فقط.", "Aircraft from 2023 on have no vacuum system, so only the battery current shows here."] },
  clock_oat_voltmeter: { pfd: ["oat", "time"], mfd: ["volts"], ids: ["softkey_10"], note: [
    "الحرارة والوقت أسفل شاشة PFD، والفولت بشريط المحرك على شاشة MFD. الوقت هنا ساعة المحاكي من بداية الطيران، وبالطائرة هو من وقت GPS. المؤقت يفتحه مفتاح TMR/REF.",
    "Temperature and time are on the lower edge of the PFD, volts in the engine strip of the MFD. The time here is the simulator's clock from the start of the flight; in the aircraft it is based on GPS time. The TMR/REF key opens the timer."] },
  annunciators: { pfd: ["annun"], note: [
    "باللوحة الكلاسيكية هذه أضواء صغيرة، وبهذه القمرة تُكتب التنبيهات هنا عند حدوثها.", "On the classic panel these are small lights; this cockpit writes the alerts here when they occur."] },
  tach: { mfd: ["rpm"], note: DIAL }, oil_temp_press: { mfd: ["oil"], note: DIAL }, fuel_qty_l_r: { mfd: ["fuel"], note: DIAL }, egt: { mfd: ["egt"], note: DIAL },
  light_switches_breakers: { ids: ["beacon", "land", "taxi", "nav_lights", "strobe", "cb_bus1_bcn_lt", "cb_bus1_land_lt", "cb_bus2_nav_lts", "cb_bus2_taxi_lt", "cb_bus2_strobe_lts"], note: [
    "باللوحة الكلاسيكية المفتاح وقاطعه قطعة واحدة، وبهذه القمرة المفاتيح على لوحة والقواطع على لوحة تحتها.", "On the classic panel a switch and its breaker are one piece; in this cockpit the switches are on one plate and the breakers on another under it."] },
  pitot_heat: { ids: ["pitot_heat"], note: SWITCH }, alt_static: { ids: ["alt_static"], note: SWITCH },
  dimmers: { ids: ["dim_displays", "dim_panel", "dim_pedestal", "dim_flood"], note: [
    "أسماء بعض المقابض باللوحة الكلاسيكية تختلف، وهذه مقابض الإضاءة بهذه القمرة.", "Some of the knobs have other names on the classic panel; these are the lighting knobs of this cockpit."] },
  cabin_heat_air: { ids: ["cabin_heat", "cabin_air"], note: SWITCH },
  radio_stack: { pfd: ["navFreq", "comFreq", "xpdr"], hots: ["audio_panel", "nav_vol_id", "nav_ff_transfer", "nav_knob", "com_vol_sq", "com_ff_transfer", "com_knob"], note: [
    "باللوحة الكلاسيكية أجهزة الراديو مجموعة واحدة بالوسط. بهذه القمرة الترددات وكود الترانسبوندر على الشاشة، ومقابضها حولها، ومفاتيح الصوت بين الشاشتين.",
    "On the classic panel the radios are one stack in the middle. In this cockpit the frequencies and the transponder code are on the display, their knobs around it, and the audio keys between the displays."] },
};
// a standby set the open variant does not have: the other one's
const STANDBY = {
  standby_2017_2022: { variant: "2017-2022", other: "standby_gi275", note: [
    "هذه الأجهزة بطائرات 2017–2022. بالنسخة المفتوحة الآن مكانها جهاز إلكتروني واحد.", "Aircraft of 2017–2022 have these instruments. In the version open now one electronic unit takes their place."] },
  standby_gi275: { variant: "2023+", other: "standby_2017_2022", note: [
    "هذا الجهاز بطائرات 2023 وما بعدها. بالنسخة المفتوحة الآن مكانه ثلاثة أجهزة ميكانيكية.", "Aircraft from 2023 on have this unit. In the version open now three mechanical instruments take its place."] },
};

const rowsOf = (controls) => (Array.isArray(controls) ? controls : (controls && controls.controls) || []);
const region = (display, r) => ({ display, x: r[0] / SCREEN_W, y: r[1] / SCREEN_H, w: r[2] / SCREEN_W, h: r[3] / SCREEN_H });

export function resolveHot(id, { variant = "2017-2022", controls } = {}) {
  const nv = variant === "2023+", rows = rowsOf(controls).filter((c) => !c.variant || c.variant === variant);
  const has = (i) => rows.some((c) => c.id === i), of = (h) => rows.filter((c) => c.hotspot === h).map((c) => c.id);
  const out = { ids: [], regions: [], note_ar: "", note_en: "" }, say = (n) => { if (n) [out.note_ar, out.note_en] = n; };
  const m = Object.hasOwn(MAP, id) ? MAP[id] : null;
  if (m) {
    out.regions = [...(m.pfd || []).map((k) => region("pfd", PFD[k])), ...(m.mfd || []).map((k) => MFD[k](nv)).filter(Boolean).map((r) => region("mfd", r))];
    out.ids = [...new Set([...(m.ids || []).filter(has), ...(m.hots || []).flatMap(of), ...(m.standby ? (nv ? of("standby_gi275") : m.standby.filter(has)) : [])])];
    say((nv && m.note23) || m.note);
    return out;
  }
  const sb = Object.hasOwn(STANDBY, id) && STANDBY[id].variant !== variant ? STANDBY[id] : null;
  if (sb) { out.ids = of(sb.other); say(sb.note); return out; }
  out.ids = of(id);
  if (!out.ids.length && has(id)) out.ids = [id];
  return out;
}

// ---------------------------------------------------------------------------------------------------- what to show of them
const NEAR_M = 0.08;      // UI: one frame holds the parts of a hotspot that lie this near each other
const TOUCH_M = 0.025;    // UI: one outline goes round the parts that lie this near each other
const UNIT_M = { audio_panel: 0.06 };   // UI: a unit whose keys stand in blocks, with keys between them that the simulator does not have: still one outline
const SEEN_PX = 24;       // UI: a lit thing is at least this big when a frame takes in a second hotspot
const LOST_PX = 16;       // UI: a key smaller than this beside a whole display has a view of its own (a softkey is 12 mm wide)
const READ_PX_M = 1000;   // UI: and a display's reading at this many px per metre (a display 240 px wide)
const FILL = 0.75;        // the part of the stage a frame fills (camera.js focus, its margin)
const SPAN_M = [0.12, 0.34], STRIP_SPAN_M = 0.14;   // UI: how much of the panel shows around a control; around a gauge of the engine strip

// the corner points [bottom left, bottom right, top right, top left] of a part of a display, on the display in the cockpit
function regionCorners(layout, r) {
  const [bl, br, tr, tl] = layout.corners(layout.byId.get(r.display));
  const at = (x, y) => tl.map((v, i) => v + x * (tr[i] - v) + y * (bl[i] - v));
  return [at(r.x, r.y + r.h), at(r.x + r.w, r.y + r.h), at(r.x + r.w, r.y), at(r.x, r.y)];
}
/** hot = the id asked for; pts = the corners of the thing; frame = what the camera shows with it (the PFD whole for a part of it); card = the control whose card tells about it; wheel = the control wheel it is on (0, 1) or null. */
export function spotItems(ids, layout) {
  const out = [], taken = new Set(), four = (id, copy = 0) => layout.corners(layout.byId.get(id), copy).slice(0, 4);
  const strip = layout.byId.has("eis") ? "eis" : "mfd";
  for (const hot of new Set(ids || [])) {
    const r = resolveHot(hot, { variant: layout.variant, controls: [...layout.byId.values()] });
    for (const q of r.regions) { const mfd = q.display === "mfd", pts = regionCorners(layout, q); out.push({ hot, region: q, card: mfd ? strip : "pfd", wheel: null, pts, frame: mfd ? pts : four("pfd") }); }
    const wheel = r.ids.includes("yoke");   // the wheel itself: its keys need no outline of their own
    for (const id of r.ids) {
      const c = layout.byId.get(id), on = layout.mountOf(c);
      if (taken.has(id) || (wheel && on)) continue;
      taken.add(id);
      const pts = four(id);
      out.push({ hot, id, card: id, wheel: id === "yoke" ? 0 : on ? on.yoke : null, pts, frame: pts });
    }
  }
  return out;
}

const boxOf = (list) => { const p = list.flat(); return { lo: [0, 1, 2].map((i) => Math.min(...p.map((q) => q[i]))), hi: [0, 1, 2].map((i) => Math.max(...p.map((q) => q[i]))) }; };
const gapOf = (a, b) => Math.hypot(...[0, 1, 2].map((i) => Math.max(0, a.lo[i] - b.hi[i], b.lo[i] - a.hi[i])));
// the panel's faces look at the pilot at several angles: a box is as wide as its x, as high as its y and z together
const wide = (b) => b.hi[0] - b.lo[0], high = (b) => Math.hypot(b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]);
// items joined while one lies within `m` of another of its group, in the order given
function near(items, m, pts) {
  const groups = [];
  for (const it of items) {
    const b = boxOf([pts(it)]), hit = groups.filter((g) => g.wheel === it.wheel && g.items.some((q) => gapOf(boxOf([pts(q)]), b) <= m));
    if (!hit.length) { groups.push({ wheel: it.wheel, items: [it] }); continue; }
    for (const g of hit.slice(1)) { hit[0].items.push(...g.items); groups.splice(groups.indexOf(g), 1); }
    hit[0].items.push(it);
  }
  return groups;
}
export function spotFrames(items, { w, h }) {
  const scale = (list) => { const b = boxOf(list.map((i) => i.frame)); return Math.min(w / Math.max(1e-3, wide(b)), h / Math.max(1e-3, high(b))); };
  const size = (i) => { const b = boxOf([i.pts]); return Math.max(wide(b), high(b)); };
  // is it seen at k px per metre
  const seen = (i, k) => size(i) * k >= SEEN_PX && (!i.region || k >= READ_PX_M);
  const groups = [...new Set(items.map((i) => i.hot))].flatMap((hot) => near(items.filter((i) => i.hot === hot), NEAR_M, (i) => i.frame)).flatMap((g) => {
    const k = scale(g.items), lost = g.items.some((i) => i.region) ? g.items.filter((i) => !i.region && size(i) * k < LOST_PX) : [];
    return lost.length ? [{ wheel: g.wheel, items: g.items.filter((i) => !lost.includes(i)) }, ...near(lost, NEAR_M, (i) => i.frame)] : [g];
  });
  const frames = [];
  for (const g of groups) {
    const s = scale(g.items);
    const into = frames.find((f) => f.wheel === g.wheel && ((k) => [...f.items, ...g.items].every((i) => seen(i, k) || k >= 0.999 * (f.items.includes(i) ? f.scale : s)))(scale([...f.items, ...g.items])));
    if (into) { into.items.push(...g.items); into.scale = scale(into.items); } else frames.push({ wheel: g.wheel, items: g.items.slice(), scale: s });
  }
  return frames.map((f) => {
    const hots = [...new Set(f.items.map((i) => i.hot))];
    // a part of a display has its own outline, controls that touch share one
    const outlines = hots.flatMap((hot) => { const own = f.items.filter((i) => i.hot === hot); return [...own.filter((i) => i.region).map((i) => [i]), ...near(own.filter((i) => !i.region), UNIT_M[hot] || TOUCH_M, (i) => i.pts).map((g) => g.items)]; })
      .map((list) => ({ hot: list[0].hot, region: !!list[0].region, pts: list.flatMap((i) => i.pts) }));
    // the smallest control lit says how much of the panel may show around it
    const least = Math.min(...f.items.filter((i) => !i.region).map(size));
    const span = Number.isFinite(least) ? Math.min(SPAN_M[1], Math.max(SPAN_M[0], (Math.min(w, h) * least) / (SEEN_PX + 6))) : STRIP_SPAN_M;
    return { hots, items: f.items, outlines, ids: [...new Set(f.items.map((i) => i.card))], points: f.items.flatMap((i) => i.frame), span };
  });
}

// camera.js focus() fits its points into the middle 75 % of the stage. The frame should lie in the room { x0, x1, y0, y1 } instead (px of
// the stage: under the page's bar and the spot's own line, beside or above a card): a box of FILL × the stage is laid so that the
// frame falls there. The room itself lies within that middle.
export function aimPoints(frame, { w, h, x0, x1, y0, y1 }, layout) {
  const up = layout.frame(layout.byId.get(frame.ids[0])).up, b = boxOf([frame.points]), c = b.lo.map((v, i) => (v + b.hi[i]) / 2);
  const W = Math.max(wide(b), frame.span), H = Math.max(high(b), Math.min(frame.span, (frame.span * (y1 - y0)) / (x1 - x0)));
  const s = 0.96 * Math.min((x1 - x0) / W, (y1 - y0) / H);   // px per metre, a little less: what stands off the panel is nearer
  const down = (h / 2 - (y0 + y1) / 2) / s, back = (w / 2 - (x0 + x1) / 2) / s, hh = (FILL * h) / 2 / s, hw = (FILL * w) / 2 / s;
  const at = (dx, du) => [c[0] + dx, c[1] + du * up[1], c[2] + du * up[2]];
  return [...frame.points, at(back, hh - down), at(back, -hh - down), at(back - hw, -down), at(back + hw, -down)];
}

const CAP_M = 0.02;   // UI: a pulled-out knob's own depth, as its tap box has it (cockpit3d.js)
const TAP_PX = 44;    // UI: and the narrow side of the smallest of them fills a tap target, where the panel shown round it is not too little
export function aimAt(ids, layout, { w, h }) {
  const all = (ids || []).map((id) => layout.byId.get(id)).filter((c) => c && c.at && layout.inVariant(c)), rows = all.filter((c) => c.camera === all[0].camera);
  if (!rows.length) return null;
  const points = [], sides = [], room = { w, h, x0: ((1 - FILL) / 2) * w, x1: ((1 + FILL) / 2) * w, y0: ((1 - FILL) / 2) * h, y1: ((1 + FILL) / 2) * h };
  for (const c of rows) for (let k = 0; k < layout.copies(c); k++) {
    const face = layout.corners(c, k).slice(0, 4), f = layout.frame(c, k), far = layout.travel(c);
    points.push(...face); sides.push(Math.min(f.w, f.h));
    if (far) points.push(...face.map((p) => p.map((v, i) => v + f.n[i] * (far + CAP_M))));
  }
  const span = Math.min(SPAN_M[1], Math.max(SPAN_M[0], (FILL * Math.min(w, h) * Math.min(...sides)) / TAP_PX));
  return { ids: rows.map((c) => c.id), points: aimPoints({ ids: rows.map((c) => c.id), points, span }, room, layout) };
}
