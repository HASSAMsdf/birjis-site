// Writes data/cockpit-controls.json (docs/flight-contract.md, Phase 3b): one row per control of the live Cessna 172S
// cockpit, each one doing its real job, in the parked cockpit and in flight (owner addendum, decision 23).
// Usage: node tools/flight/mk_controls.mjs           writes data/cockpit-controls.json
//        node tools/flight/mk_controls.mjs --check   exit 1 when data/cockpit-controls.json differs from what it would write
//        --out=<file>                                 another file instead (tests: --check against a scratch copy)
// Inputs (never its own output):
// - tools/flight/map-verified.json: the checked function texts, in our own words (fn_en, fn_ar, src, confirmed,
//   confirm_why), with the softkey trees, the avionics notes and the review problems they came from. Facts only from
//   the CRG and the IM, no copied sentence (checked by an n-gram comparison with both documents before adoption).
// - data/c172s-training-values.json: numbers inside function texts are {{v:id}} / {{v:id[i]}} tokens of its rows.
// - data/avionics.json: the labels of each softkey on each level.
// - content/c172/cockpit.json: only its hotspot ids (every row's hotspot must be one of them).
// What it adds to the 104 controls of Phase 3 (no "simplified" any more): the MFD bezel (its right-side knobs and keys,
// its 12 softkeys), the PFD HDG and ALT knobs, the outer ALT SEL knobs, the BC key, the audio PLAY and COM receive keys,
// COPLT, the two halves of the manual electric trim switch, CWS and the left wheel PTT; the breakers are the 30 of
// IM 7-46 (Figure 7-7 sheet 2), each with its bus and its loads (ALT FIELD keeps id cb_alt_field).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "../..");
const OUT_ARG = process.argv.find((a) => a.startsWith("--out="));
const OUT = OUT_ARG ? path.resolve(OUT_ARG.slice(6)) : path.join(REPO, "data/cockpit-controls.json");
const CHECK = process.argv.includes("--check");
const MAP = JSON.parse(fs.readFileSync(path.join(HERE, "map-verified.json"), "utf8"));
const VALS = JSON.parse(fs.readFileSync(path.join(REPO, "data/c172s-training-values.json"), "utf8")).values;
const AV = JSON.parse(fs.readFileSync(path.join(REPO, "data/avionics.json"), "utf8"));
const HOTSPOTS = new Set(JSON.parse(fs.readFileSync(path.join(REPO, "content/c172/cockpit.json"), "utf8")).hotspots.map((h) => h.id));
const vById = new Map(VALS.map((r) => [r.id, r]));
const mapById = new Map(MAP.controls.map((c) => [c.id, c]));

// the file's head (kept from Phase 3) and the ids of Phase 3 that must stay (saved states and tests name them; only
// the 23 numbered breakers cb_<bus>_<n> were replaced by the named ones)
const NOTICE = "قيم تدريبية للعبة والتعليم، ليست بيانات تشغيل ولا بديلاً عن دليل الطائرة المعتمد";
const TYPES = { toggle: "قلّاب", momentary: "لحظي", rotary: "دوّار بمواقف", knob: "مقبض مستمر", lever: "ذراع", display: "عرض (جهاز يُقرأ ولا يُحرَّك)" };
// mfd (step B5, decision ق54): the MFD with its bezel, its softkeys and the HDG / ALT SEL / AFCS column left of it, a view of its own
// like the PFD's, so its keys are reachable at every phone size; "panel" keeps the audio panel, the standby instruments and the rest
const CAMERAS = { eye: "عين الطيار", panel: "اللوحة الرئيسية", pfd: "PFD", mfd: "MFD", switches: "لوحة المفاتيح", breakers: "القواطع والإشعال", pedestal: "الخانق والقلابات", fuel: "القاعدة الوسطى والوقود" };
const GROUPS = { pfd_left: "مقابض يسار شاشة PFD", pfd_right: "مقابض ومفاتيح يمين شاشة PFD", softkeys: "المفاتيح الوظيفية أسفل شاشة PFD", audio: "لوحة الصوت", mfd_left: "مقبضا الاتجاه والارتفاع", afcs: "مفاتيح الطيار الآلي", lights: "مفاتيح المضخة والأضواء والبيتوت", dimmers: "لوحة التعتيم", breakers: "القواطع", mfd_right: "مقابض ومفاتيح يمين شاشة MFD", mfd_softkeys: "المفاتيح الوظيفية أسفل شاشة MFD", wheel_left: "مفاتيح مقود الطيار", wheel_right: "مفاتيح المقود الأيمن" };
const PHASE3_IDS = ("magnetic_compass aoa pfd nav_vol nav_ff nav_outer nav_inner com_vol com_ff com_outer com_inner baro crs joystick direct_to menu fpl proc clr ent fms_outer fms_inner " +
  "softkey_1 softkey_2 softkey_3 softkey_4 softkey_5 softkey_6 softkey_7 softkey_8 softkey_9 softkey_10 softkey_11 softkey_12 aud_com1 aud_com2 aud_nav1 aud_nav2 aud_mkr aud_dme aud_pa aud_spkr aud_pilot " +
  "display_backup mfd eis hdg alt_sel afcs_ap afcs_fd afcs_nav afcs_alt afcs_vs afcs_flc afcs_hdg_mode afcs_apr afcs_vnv afcs_up afcs_dn sb_asi sb_ai sb_alt sb_alt_baro gi275 gi275_knob master_alt master_bat " +
  "stby_batt avn_bus1 avn_bus2 fuel_pump beacon land taxi nav_lights strobe pitot_heat dim_displays dim_panel dim_pedestal dim_flood hour_meter outlet_12v aux_jack chart_light alt_static cabin_heat cabin_air elt " +
  "cb_alt_field ignition throttle mixture ga flaps parking_brake fuel_shutoff trim fuel_selector yoke ap_disc ptt hand_mic pedals").split(" ");
// short notes under the function text (note_ar): how the trainer shows it, or a naming remark
const DIM_NOTE = "الاسم والوظيفة من دليل المعلومات (7-55 و7-56)؛ وصف القمرة العام في «اقرأ عنه» يسمّيه باسم أقدم";
const NOTES = {
  aud_com1: "يختار جهاز الاتصال الذي يرسل عليه زر الإرسال (COM1 أو COM2)، وضوؤه يدل على المختار",
  aud_com2: "يختار جهاز الاتصال الذي يرسل عليه زر الإرسال (COM1 أو COM2)، وضوؤه يدل على المختار",
  sb_ai: "يعمل بالفاكيوم في هذه النسخة",
  gi275: "يرسم الأفق وحوله شريطي السرعة والارتفاع، وله بطارية داخلية",
  gi275_knob: "يضبط ضغط الارتفاع في الجهاز الاحتياطي",
  master_alt: "لا يبقى على ON بلا BAT: تشغيله يشغّل BAT معه، وإطفاء BAT يطفئه",
  stby_batt: "TEST يرجع بنابض إلى OFF حين تتركه، ولمبة TEST الخضراء بجانبه",
  fuel_pump: "تُشغَّل لتحضير المحرك قبل التشغيل (مع الخليط غني لثوانٍ ثم تُطفأ)، واحتياطاً إذا تعطلت مضخة المحرك. على لوحة المفاتيح تحت شاشة PFD",
  dim_displays: DIM_NOTE, dim_panel: DIM_NOTE, dim_pedestal: DIM_NOTE, dim_flood: DIM_NOTE,
  outlet_12v: "الضغطة توصل جهازاً لوحياً أو تفصله، فيظهر حمله على الناقل",
  alt_static: "يُسحب للتشغيل: السرعة والارتفاع المعروضان يتغيران حسب جدول المعايرة البديل",
  elt: "ON يرسل إشارة الطوارئ يدوياً، وRESET يرجع بنابض إلى AUTO",
  cb_alt_field: "مسحوب = المولّد لا يشحن، فيظهر LOW VOLTS. في صف X-FEED بجانب WARN، واسمه فوقه",
  ignition: "START يرجع بنابض إلى BOTH حين تتركه",
  mixture: "مسحوب كله = IDLE CUTOFF (لا وقود)، مدفوع كله = FULL RICH",
  flaps: "القلابات كهربائية: لا تتحرك إذا انقطعت الكهرباء عن الناقل",
  fuel_shutoff: "مدفوع كله = ON، مسحوب = OFF",
  trim: "−1 مقدمة لتحت كاملة، +1 مقدمة لفوق كاملة، والإقلاع قرب الصفر",
  yoke: "المقودان مربوطان: يتحركان معاً",
  hand_mic: "زر الإرسال في الميكروفون يعمل مثل PTT",
  pedals: "على الأرضية تحت المقودين: الدفع بالقدم يدير الدفّة وعجلة الأنف على الأرض، والضغط بأعلى القدم يفرمل",
  met_trim_a: "النصفان يرجعان بنابض إلى الوسط حين تتركهما",
  met_trim_b: "النصفان يرجعان بنابض إلى الوسط حين تتركهما",
};

const T = (on = "ON", off = "OFF") => [off, on];
const C = [];
// r(id, ar, en, type, positions, state_key, def, art, at, camera, hotspot, extra)
const r = (id, name_ar, name_en, type, positions, state_key, def, art, at, camera, hotspot, x = {}) => C.push({ id, name_ar, name_en, type, positions, state_key, default: def, art, at, camera, hotspot, ...x });
// fn(id): function text (Arabic, English), its source and whether the source states it (false = closest logical behaviour)
const FN = new Map();
const fn = (id, ar, en, src, confirmed = true, why = "") => FN.set(id, { fn_ar: ar, fn_en: en, src, confirmed, ...(why ? { confirm_why: why } : {}) });
const CRG = "CRG 190-00384-13B", IM = "IM 172S NAV III r3";
// Where things sit: at = [middle u, middle v, width, height], in panel units of ck.scale metres (u right, v down). Every place was
// measured on the photograph of the panel (IM Figure 7-2, PDF 207) at the scale that makes its panel 39.5 in wide at the lower window
// line (IM Figure 6-6, p.6-14, PDF 184): 2.4 units a pixel at 150 dpi, u = 800 + (x - 492) * 2.4, v = (y - 217.5) * 2.4. What the wheels hide
// in the photograph stands in line with what shows beside it. The words round each control are painted by site/v2/flight/layout.js.
const MFD_DX = 732; // the MFD bezel = the PFD bezel moved right (GDU 1040, identical bezels: IM 7-15)

const WHEEL = [355, 1180], WHEEL2 = 1245;   // the wheels' columns leave the panel at these u (ck.yoke_v has their v); 1180 = below the panel's drawing
const onWheel = (du, dv, w, h) => [WHEEL[0] + du, WHEEL[1] + dv, w, h];

// ---- top strip
r("magnetic_compass", "البوصلة المغناطيسية", "Magnetic compass", "display", null, "ind.compass", null, "compass", [800, 31, 64, 50], "panel", "magnetic_compass");
r("aoa", "مؤشر زاوية الهجوم", "Angle of attack indicator", "display", null, "ind.aoa", null, "aoa", [735, 33, 30, 46], "panel", "aoa_indicator");

// ---- PFD and its bezel
r("pfd", "شاشة الطيران الرئيسية (PFD)", "Primary flight display (PFD)", "display", null, "disp.pfd", null, "screen", [355, 243, 432, 324], "pfd", "pfd", { screen: [139, 81, 432, 324], bus: "ess", unit: "pfd" });
r("nav_vol", "مقبض صوت الملاحة وتعريف المحطة", "NAV VOL/ID knob", "knob", { min: 0, max: 1, step: 0.05, push: "ident" }, "radio.nav_vol", 0.5, "knob", [87, 90, 22, 22], "pfd", "nav_vol_id", { group: "pfd_left", unit: "pfd" });
r("nav_ff", "مفتاح تبديل تردد الملاحة", "NAV frequency transfer key", "momentary", ["", "PRESS"], "radio.nav_swap", "", "key", [102, 114, 24, 14], "pfd", "nav_ff_transfer", { group: "pfd_left", unit: "pfd" });
r("nav_outer", "مقبض الملاحة الخارجي (ميغاهيرتز)", "NAV outer knob (MHz)", "knob", { encoder: true }, "radio.nav_outer", 0, "knob_outer", [86, 154, 35, 35], "pfd", "nav_knob", { group: "pfd_left", unit: "pfd" });
r("nav_inner", "مقبض الملاحة الداخلي (كيلوهيرتز)", "NAV inner knob (kHz)", "knob", { encoder: true, push: "tune_box" }, "radio.nav_inner", 0, "knob_inner", [86, 154, 21, 21], "pfd", "nav_knob", { group: "pfd_left", unit: "pfd" });
r("pfd_hdg", "مقبض الاتجاه في شاشة PFD (HDG)", "PFD HDG knob (push SYNC)", "knob", { encoder: true, push: "sync" }, "ap.hdg_bug", 0, "knob", [86, 228, 34, 34], "pfd", "hdg_knob", { group: "pfd_left", unit: "pfd", added: true, twin: "hdg" });
r("pfd_alt_sel_outer", "مقبض الارتفاع المختار في شاشة PFD، الحلقة الكبيرة", "PFD ALT SEL knob, large ring", "knob", { encoder: true }, "ap.alt_sel_outer", 0, "knob_outer", [86, 425, 35, 35], "pfd", "alt_knob", { group: "pfd_left", unit: "pfd", added: true, twin: "alt_sel_outer" });
r("pfd_alt_sel", "مقبض الارتفاع المختار في شاشة PFD، المقبض الصغير", "PFD ALT SEL knob, small knob", "knob", { encoder: true }, "ap.alt_sel", 0, "knob_inner", [86, 425, 21, 21], "pfd", "alt_knob", { group: "pfd_left", unit: "pfd", added: true, twin: "alt_sel" });
// right side of a bezel: the same keys and knobs on the PFD and (moved right) on the MFD
const RIGHT = [
  // [id, ar, en, type, positions, key, def, art, x, y, w, h, hotspot, extra]
  ["com_vol", "مقبض صوت الاتصال وكاتم الضجيج", "COM VOL/SQ knob", "knob", { min: 0, max: 1, step: 0.05, push: "squelch" }, "radio.com_vol", 0.6, "knob", 624, 90, 22, 22, "com_vol_sq"],
  ["com_ff", "مفتاح تبديل تردد الاتصال", "COM frequency transfer key", "momentary", ["", "PRESS"], "radio.com_swap", "", "key", 607, 114, 24, 14, "com_ff_transfer"],
  ["com_outer", "مقبض الاتصال الخارجي (ميغاهيرتز)", "COM outer knob (MHz)", "knob", { encoder: true }, "radio.com_outer", 0, "knob_outer", 625, 154, 35, 35, "com_knob"],
  ["com_inner", "مقبض الاتصال الداخلي (كيلوهيرتز)", "COM inner knob (kHz)", "knob", { encoder: true, push: "tune_box" }, "radio.com_inner", 0, "knob_inner", 625, 154, 21, 21, "com_knob"],
  ["baro", "مقبض ضبط الضغط (BARO)", "BARO knob (outer)", "knob", { encoder: true }, "nav.baro", 0, "knob_outer", 625, 226, 35, 35, "crs_baro"],
  ["crs", "مقبض المسار (CRS)", "CRS knob (inner, push CTR)", "knob", { encoder: true, push: "sync" }, "nav.crs", 0, "knob_inner", 625, 226, 21, 21, "crs_baro"],
  ["joystick", "عصا الخريطة (المدى والتحريك)", "Map joystick (RANGE / PAN)", "knob", { encoder: true, push: "pan", stick: true }, "fms.joystick", 0, "knob", 625, 292, 30, 30, "joystick"],
  ["direct_to", "مفتاح الطيران المباشر", "Direct-to key", "momentary", ["", "PRESS"], "fms.direct_to", "", "key", 610, 340, 23, 15, "direct_to"],
  ["menu", "مفتاح القائمة", "MENU key", "momentary", ["", "PRESS"], "fms.menu", "", "key", 640, 340, 23, 15, "menu"],
  ["fpl", "مفتاح خطة الرحلة", "FPL key", "momentary", ["", "PRESS"], "fms.fpl", "", "key", 610, 363, 23, 15, "fpl"],
  ["proc", "مفتاح الإجراءات", "PROC key", "momentary", ["", "PRESS"], "fms.proc", "", "key", 640, 363, 23, 15, "proc"],
  ["clr", "مفتاح المسح", "CLR key", "momentary", ["", "PRESS"], "fms.clr", "", "key", 610, 386, 23, 15, "clr"],
  ["ent", "مفتاح الإدخال", "ENT key", "momentary", ["", "PRESS"], "fms.ent", "", "key", 640, 386, 23, 15, "ent"],
  ["fms_outer", "مقبض إدارة الرحلة الخارجي", "FMS outer knob", "knob", { encoder: true }, "fms.outer", 0, "knob_outer", 625, 425, 35, 35, "fms_knob"],
  ["fms_inner", "مقبض إدارة الرحلة الداخلي", "FMS inner knob (push CRSR)", "knob", { encoder: true, push: "cursor" }, "fms.inner", 0, "knob_inner", 625, 425, 21, 21, "fms_knob"],
];
// the MFD twins: FMS knobs, keys and joystick act on the MFD (mfd.* keys); the radio, BARO and CRS knobs drive the
// same radios and the same PFD settings as their PFD twins (data/avionics.json routes.shared_knobs), so they share keys
const MFD_KEY = { "fms.joystick": "mfd.joystick", "fms.direct_to": "mfd.direct_to", "fms.menu": "mfd.menu", "fms.fpl": "mfd.fpl", "fms.proc": "mfd.proc", "fms.clr": "mfd.clr", "fms.ent": "mfd.ent", "fms.outer": "mfd.fms_outer", "fms.inner": "mfd.fms_inner" };
for (const [id, ar, en, type, pos, key, def, art, x, y, w, h, hs] of RIGHT)
  r(id, ar, en, type, pos, key, def, art, [x, y, w, h], "pfd", hs, { group: "pfd_right", unit: "pfd" });
for (let i = 0; i < 12; i++) r(`softkey_${i + 1}`, `المفتاح الوظيفي ${i + 1} أسفل شاشة PFD`, `PFD softkey ${i + 1}`, "momentary", ["", "PRESS"], `pfd.softkey_${i + 1}`, "", "key", [164 + i * 34.7, 432, 23, 13], "pfd", "pfd_softkeys", { group: "softkeys", unit: "pfd" });

// ---- audio panel and DISPLAY BACKUP (the radios own every audio.* key: sim/radios.js)
const AUD = [["com1", "COM1", "ميكروفون الاتصال 1", "Audio panel COM1 MIC key"], ["com2", "COM2", "ميكروفون الاتصال 2", "Audio panel COM2 MIC key"], ["nav1", "NAV1", "سماع الملاحة 1"], ["nav2", "NAV2", "سماع الملاحة 2"], ["mkr", "MKR", "منارات الإشارة وكتمها", "Audio panel MKR/MUTE key"], ["dme", "DME", "سماع جهاز قياس المسافة"], ["pa", "PA", "النداء للركاب"], ["spkr", "SPKR", "سمّاعة المقصورة"], ["pilot", "PILOT", "عزل الطيار"]];
// the keys stand in two columns, eleven rows, as on the photograph: COM1 MIC | COM1, COM2 MIC | COM2, COM3 (two rows, not fitted), PA | SPKR, MKR | HI SENS,
// DME | NAV1, ADF | NAV2, AUX, MAN SQ | PLAY, PILOT | COPLT. The keys this trainer has no function for keep their place free
const audAt = (col, row) => [[707, 737][col], [83, 111, 139, 165, 192, 220, 246, 273, 299, 325, 352][row], 23, 15];
const AUD_AT = { com1: [0, 0], com2: [0, 1], pa: [0, 4], spkr: [1, 4], mkr: [0, 5], dme: [0, 6], nav1: [1, 6], nav2: [1, 7], pilot: [0, 10] };
AUD.forEach(([k, lab, ar, en]) => {
  const mic = k === "com1" || k === "com2";
  const nm = mapById.get(`aud_${k}`);
  r(`aud_${k}`, (nm && nm.new_name_ar) || `مفتاح ${lab} في لوحة الصوت (${ar})`, (nm && nm.new_name_en) || en || `Audio panel ${lab} key`, mic ? "momentary" : "toggle", mic ? ["COM1", "COM2"] : T(), mic ? "audio.mic" : `audio.${k}`, mic ? "COM1" : "OFF", "key_lit", audAt(...AUD_AT[k]), "panel", "audio_panel", { group: "audio", unit: "audio", ...(mic ? { value: lab } : {}) });
  if (mic) r(`aud_${k}_rx`, `مفتاح ${lab} للاستماع فقط في لوحة الصوت`, `Audio panel ${lab} receive key`, "toggle", T(), `audio.${k}`, "OFF", "key_lit", audAt(1, AUD_AT[k][1]), "panel", "audio_panel", { group: "audio", unit: "audio", added: true });
  if (k === "pilot") r("aud_coplt", "مفتاح عزل المساعد (COPLT) في لوحة الصوت", "Audio panel COPLT key", "toggle", T(), "audio.coplt", "OFF", "key_lit", audAt(1, 10), "panel", "audio_panel", { group: "audio", unit: "audio", added: true });
});
r("aud_play", "مفتاح إعادة تشغيل الرسائل المسجلة (PLAY) في لوحة الصوت", "Audio panel PLAY key", "momentary", ["", "PRESS"], "audio.play", "", "key_lit", audAt(1, 9), "panel", "audio_panel", { group: "audio", unit: "audio", added: true });
r("display_backup", "زر العرض الاحتياطي (DISPLAY BACKUP)", "DISPLAY BACKUP button", "toggle", T(), "disp.backup", "OFF", "key_red", [720, 435, 24, 20], "panel", "display_backup", { unit: "audio" });

// ---- MFD, engine strip, HDG and ALT knobs, AFCS keys
r("mfd", "الشاشة متعددة الوظائف (MFD)", "Multi-function display (MFD)", "display", null, "disp.mfd", null, "screen", [355 + MFD_DX, 243, 432, 324], "mfd", "mfd", { screen: [139 + MFD_DX, 81, 432, 324], bus: "avn2", unit: "mfd" });
r("eis", "شريط مؤشرات المحرك (EIS)", "Engine indication strip (EIS)", "display", null, "disp.eis", null, "screen_part", [923, 243, 99, 320], "mfd", "eis_strip", { unit: "mfd" });
r("hdg", "مقبض الاتجاه (اضغط للمزامنة)", "HDG knob (push SYNC)", "knob", { encoder: true, push: "sync" }, "ap.hdg_bug", 0, "knob", [86 + MFD_DX, 228, 34, 34], "mfd", "hdg_knob", { group: "mfd_left", unit: "mfd" });
r("alt_sel_outer", "مقبض الارتفاع المختار، الحلقة الكبيرة", "ALT SEL knob, large ring", "knob", { encoder: true }, "ap.alt_sel_outer", 0, "knob_outer", [86 + MFD_DX, 425, 35, 35], "mfd", "alt_knob", { group: "mfd_left", unit: "mfd", added: true });
r("alt_sel", "مقبض الارتفاع المختار، المقبض الصغير", "ALT SEL knob, small knob", "knob", { encoder: true }, "ap.alt_sel", 0, "knob_inner", [86 + MFD_DX, 425, 21, 21], "mfd", "alt_knob", { group: "mfd_left", unit: "mfd" });
// GFC 700 keys (CRG p19-22): the BC key is in the CRG mode table and was missing from the drawing; added after APR.
const AFCS = [["ap", "AP", "تشغيل الطيار الآلي وفصله"], ["fd", "FD", "موجّه الطيران"], ["nav", "NAV", "تتبّع مسار الملاحة"], ["alt", "ALT", "تثبيت الارتفاع"], ["vs", "VS", "تثبيت معدل الصعود"], ["flc", "FLC", "تغيير المستوى بالسرعة"], ["hdg_mode", "HDG", "تتبّع مؤشر الاتجاه"], ["apr", "APR", "الاقتراب"], ["bc", "BC", "الاقتراب بالمسار الخلفي"], ["vnv", "VNV", "الملاحة العمودية"], ["up", "UP", "رفع المقدمة"], ["dn", "DN", "خفض المقدمة"]];
// their places: two columns of six under the HDG knob, in the room the photograph (an aircraft with the older autopilot) leaves there. The order
// inside it is not in the sources (TODO-VERIFY.md)
const AFCS_AT = { ap: [0, 0], fd: [1, 0], hdg_mode: [0, 1], alt: [1, 1], nav: [0, 2], vnv: [1, 2], apr: [0, 3], bc: [1, 3], vs: [0, 4], up: [1, 4], flc: [0, 5], dn: [1, 5] };
AFCS.forEach(([k, lab, ar]) => {
  const nm = mapById.get(`afcs_${k}`);
  r(`afcs_${k}`, (nm && nm.new_name_ar) || `مفتاح ${lab} (${ar})`, (nm && nm.new_name_en) || `AFCS ${lab} key`, "momentary", ["", "PRESS"], `ap.key_${k}`, "", "key", [71 + 30 * AFCS_AT[k][0] + MFD_DX, 275 + 22 * AFCS_AT[k][1], 23, 15], "mfd", "afcs_keys", { group: "afcs", unit: "mfd", ...(k === "bc" ? { added: true } : {}) });
});
// MFD right bezel (+MFD_DX) and softkeys
for (const [id, ar, en, type, pos, key, def, art, x, y, w, h, hs] of RIGHT)
  r(`mfd_${id}`, ar.replace(/\)$/, "") + (ar.endsWith(")") ? ") في شاشة MFD" : " في شاشة MFD"), `MFD ${en}`, type, pos, MFD_KEY[key] || key, def, art, [x + MFD_DX, y, w, h], "mfd", hs, { group: "mfd_right", unit: "mfd", added: true, twin: id });
for (let i = 0; i < 12; i++) r(`mfd_softkey_${i + 1}`, `المفتاح الوظيفي ${i + 1} أسفل شاشة MFD`, `MFD softkey ${i + 1}`, "momentary", ["", "PRESS"], `mfd.softkey_${i + 1}`, "", "key", [164 + MFD_DX + i * 34.7, 432, 23, 13], "mfd", "mfd", { group: "mfd_softkeys", unit: "mfd", added: true });   // content/c172/cockpit.json has no hotspot of their own: the MFD's

// ---- standby instruments: in the centre panel under the audio panel and the MFD (IM 7-11, 7-60; Figure 7-2 items 11, 12, 15). The 2023+ unit's
// place is in no source we may read: it stands on the free part of the right panel, clear of what the manual puts elsewhere (TODO-VERIFY.md)
r("sb_asi", "مؤشر السرعة الاحتياطي", "Standby airspeed indicator", "display", null, "ind.sb_asi", null, "gauge", [705, 570, 136, 136], "panel", "standby_2017_2022", { variant: "2017-2022" });
r("sb_ai", "الأفق الاحتياطي", "Standby attitude indicator", "display", null, "ind.sb_ai", null, "gauge", [886, 570, 136, 136], "panel", "standby_2017_2022", { variant: "2017-2022" });
r("sb_alt", "مقياس الارتفاع الاحتياطي", "Standby altimeter", "display", null, "ind.sb_alt", null, "gauge", [1072, 572, 136, 136], "panel", "standby_2017_2022", { variant: "2017-2022" });
r("sb_alt_baro", "مقبض ضغط مقياس الارتفاع الاحتياطي", "Standby altimeter setting knob", "knob", { encoder: true }, "nav.sb_baro", 0, "knob", [997, 617, 22, 22], "panel", "standby_2017_2022", { variant: "2017-2022" });
r("gi275", "الجهاز الاحتياطي الإلكتروني (أفق وسرعة وارتفاع)", "Electronic standby (attitude, airspeed, altitude)", "display", null, "ind.gi275", null, "screen_small", [1480, 340, 136, 136], "panel", "standby_gi275", { variant: "2023+", screen: [1424, 284, 112, 112] });
r("gi275_knob", "مقبض الجهاز الاحتياطي", "Electronic standby knob", "knob", { encoder: true, push: "menu" }, "nav.gi275_baro", 0, "knob", [1535, 400, 20, 20], "panel", "standby_gi275", { variant: "2023+" });

// ---- the pilot's switch panel left of and under the PFD (IM 7-10, Figure 7-2 items 1-5, 8): STBY BATT at the top, MASTER and AVIONICS under it, the
// dimmers under them, and the electrical switches (bat handles, "ON" is up: IM 7-10) under the PFD's lower left corner
r("master_alt", "المفتاح الرئيسي: المولّد (ALT)", "MASTER switch, ALT side", "toggle", T(), "elec.alt", "OFF", "rocker_red", [-93, 412, 19, 62], "switches", "master_switch");
r("master_bat", "المفتاح الرئيسي: البطارية (BAT)", "MASTER switch, BAT side", "toggle", T(), "elec.bat", "OFF", "rocker_red", [-73, 412, 19, 62], "switches", "master_switch");
r("stby_batt", "مفتاح البطارية الاحتياطية (STBY BATT)", "STBY BATT switch", "toggle", ["ARM", "OFF", "TEST"], "elec.stby", "OFF", "toggle", [-65, 306, 22, 40], "switches", "stby_batt_switch", { momentary_to: { TEST: "OFF" } });
r("avn_bus1", "مفتاح الإلكترونيات، جانب الناقل 1", "AVIONICS switch, BUS 1 side", "toggle", T(), "elec.avn1", "OFF", "rocker_white", [-11, 412, 19, 62], "switches", "avionics_switch");
r("avn_bus2", "مفتاح الإلكترونيات، جانب الناقل 2", "AVIONICS switch, BUS 2 side", "toggle", T(), "elec.avn2", "OFF", "rocker_white", [9, 412, 19, 62], "switches", "avionics_switch");
r("fuel_pump", "مضخة الوقود الإضافية (FUEL PUMP)", "FUEL PUMP switch", "toggle", T(), "fuel.pump", "OFF", "toggle", [44, 600, 22, 40], "switches", null, { group: "lights", added: true });
for (const [i, [k, lab, ar]] of [["beacon", "BEACON", "ضوء المنارة (BEACON)"], ["land", "LAND", "ضوء الهبوط (LAND)"], ["taxi", "TAXI", "ضوء التاكسي (TAXI)"], ["nav", "NAV", "أضواء الملاحة (NAV)"], ["strobe", "STROBE", "أضواء الوميض (STROBE)"], ["pitot_heat", "PITOT HEAT", "تسخين أنبوب البيتوت (PITOT HEAT)"]].entries())
  r(k === "nav" ? "nav_lights" : k, `مفتاح ${ar}`, `${lab} switch`, "toggle", T(), k === "pitot_heat" ? "elec.pitot_heat" : `lights.${k}`, "OFF", "toggle", k === "pitot_heat" ? [84, 600, 22, 40] : [37 + i * 39.5, 526, 22, 40], "switches", "electrical_switches", { group: "lights", label: lab });
// dimmers (IM 7-56): names from the dimming panel; ids and state keys kept so saved states still load
for (const [i, [k, ar, en, def]] of [["displays", "معتّم الإلكترونيات (AVIONICS)", "AVIONICS dimmer", 0], ["panel", "معتّم لوحتي المفاتيح والقواطع (SW/CB PANELS)", "SW/CB PANELS dimmer", 0], ["pedestal", "معتّم القاعدة الوسطى (PEDESTAL)", "PEDESTAL dimmer", 0], ["flood", "معتّم الأجهزة الاحتياطية (STDBY IND)", "STDBY IND dimmer", 0]].entries())
  r(`dim_${k}`, ar, en, "knob", { min: 0, max: 1, step: 0.05 }, `dim.${k}`, def, "knob_small", { panel: [-77, 527, 38, 38], flood: [-14, 527, 38, 38], pedestal: [-71, 603, 38, 38], displays: [-8, 603, 38, 38] }[k], "switches", "dimming_panel", { group: "dimmers", ...(k === "displays" ? { auto_at: 0 } : {}) });

// ---- the right panel (ELT, hour meter), the pedestal (outlet, jack, hand microphone), the centre panel's lower edge (static valve, cabin heat and air)
// and the pilot's wheel (the chart light's rheostat, on its lower side: IM 7-56)
r("hour_meter", "عداد ساعات التشغيل", "Hour meter", "display", null, "eng.hobbs", null, "counter", [1560, 113, 62, 26], "panel", "hour_meter");
r("outlet_12v", "مأخذ الطاقة في المقصورة", "Cabin power outlet", "toggle", ["EMPTY", "PLUGGED"], "elec.outlet", "EMPTY", "outlet", [806, 1281, 40, 40], "fuel", "power_outlet_12v_10a");
r("aux_jack", "مقبس الصوت الإضافي", "Auxiliary audio jack", "toggle", ["EMPTY", "PLUGGED"], "audio.aux", "EMPTY", "jack", [735, 1287, 18, 18], "fuel", "aux_audio_jack", { unit: "audio" });
r("chart_light", "مقاومة ضوء الخرائط", "Chart light rheostat", "knob", { min: 0, max: 1, step: 0.05 }, "dim.chart", 0, "knob_small", [WHEEL[0], WHEEL[1] + 26, 16, 16], "eye", "chart_light_dimmer");
r("alt_static", "صمام مصدر الضغط الساكن البديل (ALT STATIC AIR)", "Alternate static air valve", "toggle", ["OFF", "ON"], "air.alt_static", "OFF", "pullknob", [631, 744, 30, 30], "pedestal", "alt_static_valve");
r("cabin_heat", "مقبض تدفئة المقصورة (CABIN HT)", "CABIN HT knob", "knob", { min: 0, max: 1, step: 0.1 }, "air.cabin_heat", 0, "pullknob", [1323, 740, 34, 34], "pedestal", "cabin_heat");
r("cabin_air", "مقبض هواء المقصورة (CABIN AIR)", "CABIN AIR knob", "knob", { min: 0, max: 1, step: 0.1 }, "air.cabin_air", 0, "pullknob", [1323, 808, 34, 34], "pedestal", "cabin_air");
r("elt", "مفتاح جهاز الطوارئ (تلقائي/تشغيل/إعادة)", "ELT remote switch (AUTO/ON/RESET)", "toggle", ["ON", "AUTO", "RESET"], "elt.mode", "AUTO", "rocker3", [1457, 112, 32, 42], "panel", "elt_remote", { momentary_to: { RESET: "AUTO" }, legacy: { ARM: "AUTO" } });

// ---- circuit breakers: the 30 of IM 7-46 (Figure 7-7 sheet 2) along the lower edge of the pilot's panel, in three rows left and right of the wheel's
// column, a row a bus (Figure 7-2 items 31, 33, 34, 36-38)
const BUS = { ess: ["ESS BUS", "الناقل الأساسي"], avn1: ["AVN BUS 1", "ناقل الإلكترونيات 1"], avn2: ["AVN BUS 2", "ناقل الإلكترونيات 2"], bus1: ["ELEC BUS 1", "الناقل 1"], bus2: ["ELEC BUS 2", "الناقل 2"], xfeed: ["X-FEED BUS", "الناقل المتقاطع"] };
const HS = { ess: "cb_ess_bus", avn1: "cb_avn_bus1", avn2: "cb_avn_bus2", bus1: "cb_bus1", bus2: "cb_bus2", xfeed: "cb_xfeed" };
// [bus, id, label, ar, loads, fed-to (IM 7-46 text), old map id for its checked text]
const CB = [
  ["ess", "cb_ess_pfd", "PFD", "الشاشة الرئيسية", ["pfd"], "the primary flight display", "cb_alt_field"],
  ["ess", "cb_ess_adc_ahrs", "ADC AHRS", "وحدة بيانات الهواء والاتجاه", ["adc", "ahrs"], "the air data computer and the attitude heading reference system", "cb_ess_2"],
  ["ess", "cb_ess_nav1_eng", "NAV 1 ENG", "الملاحة 1 والمحرك", ["nav1", "gps", "eng", "ess_volts"], "navigation 1, the engine/airframe unit and the essential bus voltmeter", "cb_ess_3"],
  ["ess", "cb_ess_comm1", "COMM 1", "جهاز الاتصال 1", ["com1"], "VHF communication 1", "cb_ess_4"],
  ["ess", "cb_ess_stby_ind_lts", "STDBY IND LTS", "إضاءة الأجهزة الاحتياطية", ["stby_ind_lts"], "the standby indicator lights", null],
  ["ess", "cb_ess_stby_batt", "STDBY BATT", "البطارية الاحتياطية", ["stby_batt"], "to and from the standby battery system", null],
  ["avn1", "cb_avn1_pfd", "PFD", "الشاشة الرئيسية", ["pfd", "pfd_fans"], "the primary flight display, the deckskin and PFD cooling fans", "cb_avn1_1"],
  ["avn1", "cb_avn1_adc_ahrs", "ADC AHRS", "وحدة بيانات الهواء والاتجاه", ["adc", "ahrs"], "the air data computer and the attitude heading reference system", "cb_avn1_2"],
  ["avn1", "cb_avn1_nav1_eng", "NAV 1 ENG", "الملاحة 1 والمحرك", ["nav1", "gps", "eng"], "navigation 1 and the engine/airframe unit", "cb_avn1_3"],
  ["avn1", null],   // the fourth place is the weather datalink's (FIS), which this trainer does not have: a plug (panelpaint.js)
  ["avn1", "cb_avn1_adf_dme", "ADF DME", "جهاز قياس المسافة", ["dme"], "the distance measuring equipment (no ADF fitted)", "cb_avn1_4"],
  ["avn2", "cb_avn2_mfd", "MFD", "الشاشة متعددة الوظائف", ["mfd"], "the multi-function display and its fan", "cb_avn2_1"],
  ["avn2", "cb_avn2_xpndr", "XPNDR", "جهاز الإرسال الراداري", ["xpdr"], "the transponder", "cb_avn2_2"],
  ["avn2", "cb_avn2_nav2", "NAV 2", "الملاحة 2", ["nav2", "gps"], "the second integrated avionics unit (navigation 2 and its GPS receiver, GPS 2) and the aft avionics cooling fan", null],
  ["avn2", "cb_avn2_comm2", "COMM 2", "جهاز الاتصال 2", ["com2"], "VHF communication 2", null],
  ["avn2", "cb_avn2_audio", "AUDIO", "لوحة الصوت", ["audio"], "the audio panel", "cb_avn2_3"],
  ["avn2", "cb_avn2_autopilot", "AUTO PILOT", "الطيار الآلي", ["ap", "trim"], "the autopilot system (servos and the electric trim)", "cb_avn2_4"],
  ["bus1", "cb_bus1_fuel_pump", "FUEL PUMP", "مضخة الوقود", ["fuel_pump"], "the auxiliary fuel pump", "cb_bus1_1"],
  ["bus1", "cb_bus1_bcn_lt", "BCN LT", "ضوء المنارة", ["beacon"], "the flashing beacon", "cb_bus1_2"],
  ["bus1", "cb_bus1_land_lt", "LAND LT", "ضوء الهبوط", ["land"], "the landing light", "cb_bus1_3"],
  ["bus1", "cb_bus1_cabin_lts_pwr", "CABIN LTS/PWR", "إضاءة المقصورة ومأخذ الطاقة", ["cabin_lts", "outlet"], "the overhead lights and the {{v:elec.outlet_v}} V cabin power", null],
  ["bus1", "cb_bus1_flaps", "FLAPS", "القلابات", ["flaps"], "the flap motor", "cb_bus1_4"],
  ["bus1", "cb_bus1_avn1", "AVN 1", "ناقل الإلكترونيات 1", ["avn1"], "avionics bus 1 through the AVIONICS switch BUS 1 side", "cb_bus1_5"],
  ["bus2", "cb_bus2_pitot_heat", "PITOT HEAT", "تسخين البيتوت", ["pitot_heat"], "the pitot heat", "cb_bus2_1"],
  ["bus2", "cb_bus2_nav_lts", "NAV LTS", "أضواء الملاحة", ["nav_lts", "map_lts"], "the navigation lights and the control wheel map lights", "cb_bus2_2"],
  ["bus2", "cb_bus2_taxi_lt", "TAXI LT", "ضوء التاكسي", ["taxi"], "the taxi light", "cb_bus2_3"],
  ["bus2", "cb_bus2_strobe_lts", "STROBE LTS", "أضواء الوميض", ["strobe"], "the wing strobe lights", "cb_bus2_4"],
  ["bus2", "cb_bus2_panel_lts", "PANEL LTS", "إضاءة اللوحة", ["panel_lts"], "the panel lights", null],
  ["bus2", "cb_bus2_avn2", "AVN 2", "ناقل الإلكترونيات 2", ["avn2"], "avionics bus 2 through the AVIONICS switch BUS 2 side", "cb_bus2_5"],
  ["xfeed", "cb_alt_field", "ALT FIELD", "مجال المولّد", ["alt_field"], "the alternator field through the ALT master switch", "cb_xfeed_1"],
  ["xfeed", "cb_xfeed_warn", "WARN", "دوائر التحذير", ["stall_warn", "ap_warn", "elt_warn", "main_volts", "hobbs", "starter", "stby_batt_ctl", "main_sense"], "stall warning, autopilot warning, ELT warning, the main bus voltmeter, the hour meter, the starter relay, the standby battery and main bus sensing", "cb_xfeed_2"],
];
// breakers whose effect when pulled is partly assumed: id -> confirm_why (written in our words; the IM gives only the loads)
const TWIN = (what, then) => `Partly: the IM lists ${what} under both the ESS bus and avionics bus 1 but does not say how the two feeds combine. Assumed: either feed alone keeps it working, so ${then} only when both breakers are out.`;
const CB_WHY = {
  cb_ess_pfd: TWIN("the PFD", "the PFD goes dark"),
  cb_avn1_pfd: TWIN("the PFD", "the PFD goes dark") + " Its cooling fans are on this breaker alone.",
  cb_ess_adc_ahrs: TWIN("the air data computer and the attitude/heading unit", "their data are lost"),
  cb_avn1_adc_ahrs: TWIN("the air data computer and the attitude/heading unit", "their data are lost"),
  cb_ess_nav1_eng: TWIN("the first integrated avionics unit (NAV1 with its GPS receiver) and the engine/airframe unit", "NAV1, GPS 1 and the engine data are lost (the engine gauges then show a red X)") + " The E volts sense line is on this breaker alone.",
  cb_avn1_nav1_eng: TWIN("the first integrated avionics unit (NAV1 with its GPS receiver) and the engine/airframe unit", "NAV1, GPS 1 and the engine data are lost (the engine gauges then show a red X)"),
  cb_avn2_nav2: "Partly: each of the two integrated avionics units holds a GPS receiver (IM 7-63), but the IM does not say how the system chooses between them. Assumed: GPS position stays while either unit has power, so pulling this breaker alone loses NAV2 but not the GPS.",
  cb_xfeed_warn: "Partly: the IM lists what WARN feeds, not what each load does without it. Assumed when pulled: the M bus volts read 0 (their sense line is cut), the PITCH TRIM annunciation and the autopilot disconnect horn stop (Supplement 3), the ELT lamp stays dark, the hour meter stops, the starter does not turn, and the standby battery controller, losing its power and its sense of the main bus, stops charging and connects the standby battery to the ESS bus as if the main bus had failed. The stall horn works on air pressure, so nothing of it changes.",
};
// the Arabic text of a breaker without a checked map text, when its label alone does not say what it feeds (each GIA 63 holds a GPS receiver: IM 7-63)
const AR_FN = { cb_avn2_nav2: "قاطع دائرة الملاحة 2 على ناقل الإلكترونيات 2: يحمي ويغذّي وحدة الإلكترونيات الثانية (الملاحة 2 ومستقبل GPS 2) ومروحة تبريد الإلكترونيات الخلفية. يخرج وحده إذا زاد التيار، وسحبه يقطع الكهرباء عنها، ودفعه يعيدها." };
const cbRows = [];
{
  const AT = { xfeed: [55, 722], bus1: [55, 771], bus2: [55, 825], ess: [329, 724], avn1: [329, 774], avn2: [329, 826] }, PITCH = 38.8;   // the first breaker of each row
  let x = 0, prev = null;
  for (const [bus, id, lab, ar, loads, to, old] of CB) {
    if (prev !== bus) x = AT[bus][0];
    if (!id) { x = +(x + PITCH).toFixed(1); continue; }
    if (prev !== bus) cbRows.push({ bus, label: BUS[bus][0], label_ar: BUS[bus][1], from_x: x - 10, to_x: x + 10, y: AT[bus][1] });
    cbRows[cbRows.length - 1].to_x = x + 10;
    r(id, `قاطع ${ar} (${BUS[bus][1]})`, `${lab} breaker (${BUS[bus][0]})`, "toggle", ["IN", "OUT"], id === "cb_alt_field" ? "cb.alt_field" : "cb." + id.slice(3), "IN", "breaker", [x, AT[bus][1], 20, 20], "breakers", HS[bus], { group: "breakers", bus, label: lab, loads });
    const m = old && mapById.get(old);
    const why = CB_WHY[id] || "";
    fn(id,
      m ? m.fn_ar.replace(/،? ?\d+ أمبير/g, "") : AR_FN[id] || `قاطع دائرة ${ar} على ${BUS[bus][1]}: يحمي ${ar} ويغذيه. يخرج وحده إذا زاد التيار، وسحبه يقطع الكهرباء عنه، ودفعه يعيدها.`,
      m ? m.fn_en.replace(/,? ?\d+[- ]amp\b/gi, "") : `Protects and feeds ${to} on the ${BUS[bus][0]}. It pops out on overcurrent; pulling it cuts the power, pushing it back restores it.`,
      (m ? m.src : `${IM} p.7-46 (PDF 240), Figure 7-7 sheet 2`) + (loads.includes("gps") ? "; p.7-63 (PDF 257)" : ""), !why, why);
    x = +(x + PITCH).toFixed(1); prev = bus;
  }
}

// ---- the magneto switch (lower left), throttle, mixture and flap lever (centre panel, lower edge), the parking brake under the pilot's panel, the
// pedestal and its foot, and the wheels. GA: its place is in no source we may read, so it stands by the throttle (TODO-VERIFY.md).
// The wheels' own flat places lie under the panel's drawing: a control inside one is mounted on that wheel (layout.js mountOf)
r("ignition", "مفتاح الإشعال (MAGNETOS)", "MAGNETOS switch", "rotary", ["OFF", "R", "L", "BOTH", "START"], "eng.mags", "OFF", "key_switch", [-45, 771, 48, 48], "breakers", "ignition_switch", { momentary_to: { START: "BOTH" } });
r("throttle", "الخانق (THROTTLE)", "Throttle", "knob", { min: 0, max: 1, step: 0.01, push_pull: true }, "eng.throttle", 0, "pullknob_black", [793, 803, 56, 56], "pedestal", "throttle", { sheet: "slider" });
r("mixture", "الخليط (MIXTURE)", "Mixture", "knob", { min: 0, max: 1, step: 0.01, push_pull: true }, "eng.mixture", 0, "pullknob_red", [902, 804, 54, 54], "pedestal", "mixture", { sheet: "slider" });
r("ga", "مفتاح الدوران (GA)", "GA (go-around) switch", "momentary", ["", "PRESS"], "ap.key_ga", "", "key", [723, 742, 26, 17], "pedestal", "ga_button");
r("flaps", "ذراع القلابات ومؤشرها", "Flap lever and indicator", "lever", [0, 10, 20, 30], "ctl.flaps_cmd", 0, "flap_lever", [1135, 768, 36, 106], "pedestal", "flap_lever_indicator", { sheet: "detents" });
r("parking_brake", "فرامل الوقوف (PARK BRK)", "Parking brake", "toggle", ["OFF", "SET"], "ctl.park", "SET", "pullhandle", [262, 926, 180, 30], "breakers", "parking_brake");
r("fuel_shutoff", "صمام قطع الوقود (FUEL SHUTOFF)", "Fuel shutoff valve", "toggle", ["ON", "OFF"], "fuel.shutoff", "ON", "pullknob_red", [858, 1378, 34, 34], "fuel", "fuel_shutoff_valve");
r("trim", "عجلة موازنة الارتفاع ومؤشرها", "Elevator trim wheel and indicator", "knob", { min: -1, max: 1, step: 0.02 }, "ctl.trim", 0, "trim_wheel", [717, 1059, 30, 290], "fuel", "trim_wheel_indicator", { sheet: "plusminus" });
r("fuel_selector", "منتقي خزان الوقود", "Fuel selector valve", "rotary", ["LEFT", "BOTH", "RIGHT"], "fuel.selector", "BOTH", "fuel_selector", [806, 1503, 110, 110], "fuel", "fuel_selector");
r("yoke", "عجلة القيادة", "Control wheel", "lever", { axes: ["pitch", "roll"], min: -1, max: 1 }, "ctl.yoke", [0, 0], "yoke", [...WHEEL, 240, 78], "eye", "control_wheel", { sheet: "pad", also_at: [WHEEL2, WHEEL[1], 240, 78] });
// left wheel: the two halves of the manual electric trim switch (CRG p117: each half moves separately) and its PTT
r("met_trim_a", "مفتاح الموازنة الكهربائية، النصف الأيسر", "Manual electric trim switch, left half", "rotary", ["NOSE DN", "OFF", "NOSE UP"], "ap.met_l", "OFF", "met_half", onWheel(-82, -15, 16, 22), "eye", "control_wheel", { group: "wheel_left", added: true, momentary_to: { "NOSE DN": "OFF", "NOSE UP": "OFF" }, unit: "ap" });
r("met_trim_b", "مفتاح الموازنة الكهربائية، النصف الأيمن", "Manual electric trim switch, right half", "rotary", ["NOSE DN", "OFF", "NOSE UP"], "ap.met_r", "OFF", "met_half", onWheel(-64, -15, 16, 22), "eye", "control_wheel", { group: "wheel_left", added: true, momentary_to: { "NOSE DN": "OFF", "NOSE UP": "OFF" }, unit: "ap" });
r("ptt_left", "مفتاح الإرسال في مقود الطيار (PTT)", "Pilot wheel push-to-talk switch", "momentary", ["", "PRESS"], "radio.ptt_left", "", "key", onWheel(-104, 13, 24, 18), "eye", "mic_switch", { group: "wheel_left", added: true, unit: "audio" });
r("cws", "زر توجيه المقود (CWS)", "CWS (control wheel steering) button", "momentary", ["", "PRESS"], "ap.cws", "", "key", onWheel(-70, 17, 20, 16), "eye", "control_wheel", { group: "wheel_left", added: true, unit: "ap" });
r("ap_disc", "مفتاح فصل الطيار الآلي وقطع الموازنة", "A/P DISC / TRIM INT switch", "momentary", ["", "PRESS"], "ap.disc", "", "key_red", onWheel(-108, -35, 40, 20), "eye", "ap_trim_disconnect", { group: "wheel_left" });   // the left wheel's left horn (IM Supplement 3 p.S3-6, Figure 7-2 item 6)
r("ptt", "مفتاح الإرسال (PTT)", "Push-to-talk switch", "momentary", ["", "PRESS"], "radio.ptt", "", "key", [WHEEL2 + 15, WHEEL[1] - 1, 30, 20], "eye", "mic_switch", { group: "wheel_right", unit: "audio" });
r("hand_mic", "الميكروفون اليدوي", "Hand microphone", "momentary", ["", "PRESS"], "radio.ptt_hand", "", "mic", [894, 1068, 56, 190], "fuel", "hand_mic", { unit: "audio" });
r("pedals", "الدواسات (الدفّة والفرامل)", "Rudder pedals and toe brakes", "lever", { axes: ["rudder", "brake_left", "brake_right"], min: -1, max: 1 }, "ctl.pedals", [0, 0, 0], "pedals", null, "eye", null, { sheet: "pad", added: true, floor: true });

// ================================================================= function texts
// 1. the checked texts of the map, with their numbers as data tokens
const TOK = {
  com_ff: [["121.500", "{{v:av.com_emergency_mhz}}"], ["about 2 s", "about {{v:av.com_hold_121_s}} s"]],
  hdg: [["نحو 3 ثوانٍ", "نحو {{v:av.knob_box_s}} ثوانٍ"], ["about 3 s", "about {{v:av.knob_box_s}} s"], ["3 seconds", "{{v:av.knob_box_s}} seconds"]],
  hour_meter: [["فوق 20 ", "فوق {{v:hobbs.oil_psi_min}} "], ["above 20 ", "above {{v:hobbs.oil_psi_min}} "]],
  outlet_12v: [["12 فولت في", "{{v:elec.outlet_v}} فولت في"], ["28 فولت", "{{v:elec.normal_volts}} فولت"], ["إلى 12 فولت", "إلى {{v:elec.outlet_v}} فولت"], ["بحد 10 ", "بحد {{v:elec.outlet_max_a}} "]],
  elt: [["121.5 و243.0", "{{v:elt.freqs_mhz[0]}} و{{v:elt.freqs_mhz[1]}}"], ["121.5 and 243.0", "{{v:elt.freqs_mhz[0]}} and {{v:elt.freqs_mhz[1]}}"]],
  flaps: [["10 و20 درجة", "{{v:flaps.positions[1]}} و{{v:flaps.positions[2]}} درجة"], ["نزول 30", "نزول {{v:flaps.positions[3]}}"]],
  pedals: [["نحو 10 درجات", "نحو {{v:gear.steer_pedal_deg}} درجات"], ["وحتى 30", "وحتى {{v:gear.steer_brake_max_deg}}"]],
};
for (const m of MAP.controls) {
  if (/^cb_/.test(m.id) || /^softkey_/.test(m.id)) continue;
  let ar = m.fn_ar, en = m.fn_en;
  for (const [a, b] of TOK[m.id] || []) { if (ar.includes(a)) ar = ar.split(a).join(b); if (en.includes(a)) en = en.split(a).join(b); }
  FN.set(m.id, { fn_ar: ar, fn_en: en, src: m.src, confirmed: !!m.confirmed, ...(m.confirm_why ? { confirm_why: m.confirm_why } : {}) });
}
// English texts with numbers the Arabic replacements above do not reach
const enFix = (id, re, to) => { const f = FN.get(id); if (f) f.fn_en = f.fn_en.replace(re, to); };
enFix("hdg", /\b3 (s|seconds)\b/, "{{v:av.knob_box_s}} $1");
enFix("hour_meter", /\b20 psi\b/, "{{v:hobbs.oil_psi_min}} psi");
enFix("outlet_12v", /^(.*?)\b12\b/, "$1{{v:elec.outlet_v}}"); enFix("outlet_12v", /\b28\b/, "{{v:elec.normal_volts}}"); enFix("outlet_12v", /\b12\b/, "{{v:elec.outlet_v}}"); enFix("outlet_12v", /\b10\b/, "{{v:elec.outlet_max_a}}");
enFix("flaps", /\b10\b/, "{{v:flaps.positions[1]}}"); enFix("flaps", /\b20\b/, "{{v:flaps.positions[2]}}"); enFix("flaps", /\b30\b/, "{{v:flaps.positions[3]}}");
enFix("pedals", /\b10\b/, "{{v:gear.steer_pedal_deg}}"); enFix("pedals", /\b30\b/, "{{v:gear.steer_brake_max_deg}}");
// numbers in the "needs confirmation" notes are data tokens too
const WHY = {
  nav_outer: "Partly: band limits and wrap-around are not in the documents (assumed {{v:sys.nav_range_mhz[0]}} to {{v:sys.nav_range_mhz[1]}} MHz, wrapping).",
  nav_inner: "Partly: channel spacing and wrap are not in the documents (assumed {{v:sys.nav_step_khz}} kHz, wrap inside the MHz).",
  com_outer: "Partly: COM band limits are not in the documents (assumed {{v:sys.com_range_mhz[0]}} to {{v:sys.com_range_mhz[1]}} MHz, wrapping).",
  com_inner: "Partly: channel spacing is not in the documents (assumed {{v:sys.com_step_khz}} kHz).",
  com_ff: "Partly: the swap of the old active and the press-and-hold to {{v:av.com_emergency_mhz}} (about {{v:av.com_hold_121_s}} s) are not documented; the document gives {{v:av.com_emergency_mhz}} only for automatic loading after a failure.",
  joystick: "Partly: documented for the MFD navigation, traffic and flight plan maps only. Assumed: it also sets the PFD inset-map range; a second push ends panning; on an MFD page without a map turning and pushing do nothing, the pointer works only on the pages whose map follows the aircraft, and a page change ends panning; the range ladder and the traffic map's ring pairs other than 2 and 6 NM are not in the documents.",
  fms_inner: "Partly: the push is documented to close Map Setup, Chart Setup and information boxes; that it closes every other page menu the same way is assumed.",
  aud_mkr: "The marker function of this key is not described; only its stopping a playback of the recorder (the PLAY key) is. Assumed: lamp on = marker audio on; press during a tone = mute; lights always shown.",
};
for (const [id, w] of Object.entries(WHY)) { const f = FN.get(id); if (!f) throw new Error("WHY " + id); f.confirm_why = w; }
// ELT positions renamed ARM -> AUTO (IM 7-71)
{ const f = FN.get("elt"); f.fn_ar = f.fn_ar.replace("ARM (تلقائي)", "AUTO (تلقائي)"); f.fn_en = f.fn_en.replace(/\bARM\b/g, "AUTO").replace("AUTO (AUTO)", "AUTO"); }
// the radio ff key: name the long press as the stated idea it is
// 2. new controls
fn("pfd_hdg", "مقبض الاتجاه على حافة شاشة PFD اليسرى: يعمل مثل مقبض الاتجاه في شاشة MFD تماماً (الحافتان متطابقتان): تدويره يحرّك علامة الاتجاه. وفي هذه المحاكاة (الدليل لا يذكره): الضغط عليه يضعها على الاتجاه الحالي.", "HDG knob on the left PFD bezel: the same as the MFD HDG knob (the two bezels are identical): turning moves the heading bug. In this simulation (not in the manual): pushing syncs it to the current heading.", `${IM} p.7-15 (PDF 209); p.7-18 (PDF 212); ${CRG} p.22 (PDF 40)`, true,
  "Partly: the knob push (sync) and the step per detent are not in the documents (see hdg); assumed from common practice.");
fn("alt_sel_outer", "الحلقة الكبيرة لمقبض الارتفاع المختار: كل نقرة تغيّر الارتفاع المختار بخطوة كبيرة ({{v:afcs.alt_sel_outer_ft}} قدم)، والمقبض الصغير بخطوة صغيرة.", "Large ring of the ALT SEL knob: each click changes the selected altitude by a large step ({{v:afcs.alt_sel_outer_ft}} ft); the small knob changes it by a small step.", `${CRG} p.21 (PDF 39) (selected altitude); ${IM} p.7-17 (PDF 211)`, false, "The documents name the ALT SEL knob but not a dual knob or its steps. Assumed the usual dual concentric knob: large ring = thousands, small knob = hundreds.");
fn("pfd_alt_sel_outer", "مثل الحلقة الكبيرة لمقبض الارتفاع في شاشة MFD: تغيّر الارتفاع المختار بخطوة كبيرة ({{v:afcs.alt_sel_outer_ft}} قدم).", "Same as the large ring of the MFD ALT SEL knob: changes the selected altitude by a large step ({{v:afcs.alt_sel_outer_ft}} ft).", `${CRG} p.21 (PDF 39); ${IM} p.7-15 (PDF 209)`, false, "Dual knob and steps not stated (see alt_sel_outer).");
fn("pfd_alt_sel", "مقبض الارتفاع المختار على حافة شاشة PFD: يعمل مثل نظيره في شاشة MFD، يحرّك علامة الارتفاع السماوية ويضبط الرقم أعلى شريط الارتفاع.", "ALT SEL knob on the PFD bezel: the same as its MFD twin, it moves the cyan altitude bug and sets the number above the altitude tape.", `${IM} p.7-15 (PDF 209); p.7-17 (PDF 211)`, true,
  "Partly: the step size of this knob is not in the documents (see alt_sel); assumed.");
fn("afcs_bc", "مفتاح المسار الخلفي: يجعل الطيار الآلي وموجّه الطيران يلتقطان إشارة المحدد (LOC) ويتبعانها في الاقتراب بالمسار الخلفي، فتنعكس الاستجابة لانحراف الإبرة، ولا يُلتقط مسار الانزلاق. يعمل فقط إذا كان جهاز الملاحة المختار على تردد محدد بإشارة صالحة.", "Back course key: the autopilot and flight director capture and track a localizer signal for a back course approach, with the response to the needle reversed and no glideslope. It works only when the selected NAV receiver has a valid LOC signal.", `${CRG} p.19 (PDF 37); p.21 (PDF 39); ${IM} Supplement 3 p.S3-11 (PDF 323) (REV mode, other autopilot)`, true);
fn("aud_play", "مفتاح إعادة التشغيل: يعيد آخر رسالة سجّلها مسجّل الاتصال، والضغط مرة ثانية أثناء الإعادة ينتقل للرسالة التي قبلها، ومفتاح MKR/MUTE يوقف الإعادة.", "PLAY key: plays back the latest block recorded from the COM radio; a press during playback goes to the block before; MKR/MUTE stops the playback.", `${CRG} p.17 (PDF 35)`, true);
fn("met_trim_a", "النصف الأيسر من مفتاح الموازنة الكهربائية على مقود الطيار. الموازنة تتحرك فقط إذا دُفع النصفان معاً للاتجاه نفسه (للأمام = خفض المقدمة، للخلف = رفعها). استعماله يفصل الطيار الآلي، ونصف واحد مضغوط طويلاً يعطي تنبيه PTRM.", "Left half of the manual electric trim switch on the pilot's wheel. The trim moves only when both halves are pushed the same way (forward = nose down, back = nose up). Using it disconnects the autopilot; one half held alone gives the PTRM alert.", `${CRG} p.117 (PDF 135) (MET switch, each half separately); ${IM} Supplement 3 p.S3-5 (PDF 317), p.S3-6 (PDF 318)`, true);
fn("met_trim_b", "النصف الأيمن من مفتاح الموازنة الكهربائية؛ يعمل مع النصف الأيسر فقط، كما في وصفه.", "Right half of the manual electric trim switch; it works only together with the left half, as described there.", `${CRG} p.117 (PDF 135); ${IM} Supplement 3 p.S3-5 (PDF 317)`, true);
fn("aud_com1_rx", "مفتاح الاستماع لجهاز الاتصال 1: يشغّل أو يوقف سماع جهاز الاتصال الأول بدون أن يجعله جهاز الإرسال، فيمكن سماع جهازين معاً. يبقى جهاز الإرسال مسموعاً دائماً.", "COM1 receive key: switches listening to COM1 on or off without making it the transmitter, so two radios can be heard together. The transmitting radio is always heard.", `${CRG} p.16 (PDF 34)`, true);
fn("aud_com2_rx", "مفتاح الاستماع لجهاز الاتصال 2: يشغّل أو يوقف سماع جهاز الاتصال الثاني بدون أن يجعله جهاز الإرسال.", "COM2 receive key: switches listening to COM2 on or off without making it the transmitter.", `${CRG} p.16 (PDF 34)`, true);
fn("aud_coplt", "مفتاح عزل المساعد: مع مفتاح PILOT يحدد من يسمع أجهزة الراديو والموسيقى ومن يسمع الآخر في السماعات، حسب جدول العزل.", "COPLT key: with the PILOT key it sets who hears the radios and the music and who hears whom on the intercom, following the isolation table.", `${CRG} p.18 (PDF 36)`, true);
fn("cws", "زر توجيه المقود: إذا كان موجّه الطيران مطفأ فأول ضغطة تشغّله في وضعي ثبات الميلان والانحدار (ROL و PIT). ما دام مضغوطاً والطيار الآلي يعمل تُفصل المحركات المؤازرة فيطير الطيار باليد، وعند تركه يرجع الطيار الآلي ويثبت الوضع الجديد.", "CWS button: with the flight director off, the first press turns it on in roll hold and pitch hold (ROL, PIT). While it is held with the autopilot on, the servos let go and the pilot flies by hand; on release the autopilot takes over again and holds the new attitude.", `${CRG} p.19 (PDF 37) (flight director activation table)`, false, "The CRG lists the CWS button only in the flight director activation table. Holding it to fly by hand with the autopilot on, and the new references on release, are the usual GFC 700 behaviour, not stated. Its place on the pilot's wheel is assumed.");
fn("ptt_left", "مفتاح الإرسال في مقود الطيار: ما دام مضغوطاً يرسل الطيار على جهاز الاتصال المختار في لوحة الصوت (لكل مقود مفتاح إرسال).", "Push-to-talk switch on the pilot's wheel: while held, the pilot transmits on the COM radio chosen on the audio panel (each wheel has one).", `${IM} p.7-68 (PDF 262)`, true);
const OURS = { ar: "في هذه المحاكاة (الدليل لا يصفه): ", en: "In this simulation (the manual does not describe it): " };
const BEZEL_SRC = `${IM} p.7-15 (PDF 209)`;
for (const [id] of RIGHT) {
  const src = FN.get(id);
  if (!src) continue;
  const shared = !MFD_KEY[C.find((c) => c.id === id).state_key];
  // a twin text that no manual describes keeps saying so first (OURS: the words a player reads on the card, decision ق208)
  const pa = src.fn_ar.startsWith(OURS.ar), pe = src.fn_en.startsWith(OURS.en);
  const ar = pa ? src.fn_ar.slice(OURS.ar.length) : src.fn_ar, en = pe ? src.fn_en.slice(OURS.en.length) : src.fn_en;
  fn(`mfd_${id}`,
    (pa ? OURS.ar : "") + (shared ? "على حافة شاشة MFD اليمنى، ويعمل مثل نظيره في شاشة PFD تماماً: " : "على حافة شاشة MFD اليمنى، ويعمل في صفحات شاشة MFD كما يعمل نظيره في شاشة PFD: ") + ar,
    (pe ? OURS.en + "on" : "On") + (shared ? " the right MFD bezel, the same as its PFD twin: " : " the right MFD bezel, acting on the MFD pages as its PFD twin does on the PFD: ") + en.charAt(0).toLowerCase() + en.slice(1),
    !src.src.startsWith(BEZEL_SRC) ? `${BEZEL_SRC} (identical bezels); ` + src.src
      : src.src.startsWith(BEZEL_SRC + " (") ? `${BEZEL_SRC} (identical bezels; ` + src.src.slice(BEZEL_SRC.length + 2) : `${BEZEL_SRC} (identical bezels)` + src.src.slice(BEZEL_SRC.length),
    src.confirmed, src.confirm_why || "");
}
const SK_GROUPS = new Map(); // softkey id -> [[reason, ["LABEL (level)", ...]], ...] of its unconfirmed labels
const MAIN = { pfd: ["top", "INSET", "PFD", "WIND", "HSI_FRMT", "ALT_UNIT", "XPDR", "CODE"], mfd: ["top", "ENGINE", "LEAN", "SYSTEM", "GAL_REM", "MAP", "CHKLIST"] };
// 3. softkeys: the label above the key says what it does (data/avionics.json softkeys); the card shows the current one
const lvlLabels = (side, i) => { const out = {}; for (const [lvl, row] of Object.entries(AV.softkeys[side])) { const k = row[i]; if (k && k.label) out[lvl] = k.label; } return out; };
for (const [side, pre, n_ar, n_en] of [["pfd", "softkey_", "شاشة PFD", "PFD"], ["mfd", "mfd_softkey_", "شاشة MFD", "MFD"]]) for (let i = 0; i < 12; i++) {
  const id = pre + (i + 1), labels = lvlLabels(side, i), m = side === "pfd" ? mapById.get(id) : null;
  const c = C.find((x) => x.id === id); c.labels = labels;
  const list = [...new Set(Object.values(labels))].join(", ");
  fn(id,
    `المفتاح الوظيفي ${i + 1} أسفل ${n_ar}: وظيفته هي الكلمة المكتوبة فوقه على الشاشة، وتتغير حسب المستوى المفتوح؛ وبطاقته تعرض الكلمة الحالية ووظيفتها. ${list ? "كلماته: " + list + "." : "فارغ في كل المستويات (لا جهاز مركّب له في هذه الطائرة)."}`,
    `${n_en} softkey ${i + 1}: it does what the label above it on the screen says, which changes with the open level; its card shows the current label and its job. ${list ? "Labels: " + list + "." : "Blank on every level (its equipment is not installed in this aircraft)."}`,
    side === "pfd" ? (m ? m.src : `${CRG} p.141-146 (PDF 159-164)`) : `${CRG} p.147-150 (PDF 165-168); ${IM} p.7-15 (PDF 209)`,
    Object.entries(labels).filter(([lvl]) => MAIN[side].includes(lvl)).every(([lvl]) => AV.softkeys[side][lvl][i].confirmed !== false),
    // each unconfirmed label with its own reason from data/avionics.json (labels sharing a reason are listed together);
    // the Arabic text (section 5) is built from the same groups, each reason through SK_WHY_AR
    (() => {
      const byWhy = new Map();
      for (const [lvl, l] of Object.entries(labels)) {
        const k = AV.softkeys[side][lvl][i];
        if (k.confirmed !== false) continue;
        const w = k.why || "not stated in the CRG";
        if (!byWhy.has(w)) byWhy.set(w, []);
        byWhy.get(w).push(`${l} (${lvl})`);
      }
      if (byWhy.size) SK_GROUPS.set(id, [...byWhy]);
      return byWhy.size ? "data/avionics.json marks these labels confirmed:false: " + [...byWhy].map(([w, u]) => `${u.join(", ")}: ${w}`).join("; ") + ". The other labels of this key are stated." : "";
    })());
}
// 4. every row gets its text and its note
for (const c of C) {
  const f = FN.get(c.id);
  if (!f) throw new Error("no function text for " + c.id);
  Object.assign(c, f);
  if (NOTES[c.id]) c.note_ar = NOTES[c.id];
}
for (const id of Object.keys(NOTES)) if (!C.some((c) => c.id === id)) throw new Error("note for an unknown control " + id);
// 5. why a confirmed:false row needs confirmation, in plain Arabic (docs/cockpit-controls-table.md, decision ق70): our own words for
// confirm_why. A twin on the MFD bezel (mfd_*) takes its PFD twin's text; a softkey lists the labels data/avionics.json leaves
// unconfirmed, read from its confirm_why so the two never differ
const TWIN_AR = (what, then) => `جزئياً: دليل المعلومات يذكر ${what} على الناقل الأساسي ESS وعلى ناقل الإلكترونيات 1، لكنه لا يقول كيف تجتمع التغذيتان. افترضنا أن أي تغذية وحدها تكفي، فـ${then} فقط إذا سُحب القاطعان معاً.`;
const WHY_AR = {
  aoa: "لا يذكره دليل المعلومات ولا دليل الطيار المختصر (جهاز من طائرات NXi الأحدث). افترضنا ثلاثة أضواء تتبع زاوية الهجوم من نموذج الطيران كنسبة من زاوية الانهيار (أخضر عادي، أصفر يقترب، أحمر قرب الانهيار)، وكهرباؤه من الناقل الرئيسي.",
  nav_vol: "لا يصفه أي دليل عندنا. افترضنا من الكتابة VOL/ID عليه: تدويره يغيّر صوت جهاز الملاحة، وضغطه يشغّل أو يوقف سماع رمز مورس للمحطة.",
  com_vol: "لا يصفه أي دليل عندنا. افترضنا من الكتابة VOL/SQ عليه: تدويره يغيّر الصوت، وضغطه يطفئ كاتم الضجيج أو يعيده.",
  alt_sel_outer: "الأدلة تسمّي مقبض الارتفاع المختار ALT SEL، لكنها لا تقول إنه مقبض مزدوج ولا تذكر خطواته. افترضنا المقبض المزدوج المعتاد: الحلقة الكبيرة بالألوف والمقبض الصغير بالمئات.",
  pfd_alt_sel_outer: "المقبض المزدوج وخطواته غير مذكورة في الأدلة (كما في الحلقة الكبيرة على حافة شاشة MFD).",
  aud_mkr: "وظيفة منارات الإشارة لهذا المفتاح غير موصوفة؛ الموصوف فقط أن ضغطه يوقف إعادة تشغيل المسجّل (مفتاح PLAY). افترضنا: ضوء المفتاح مشتعل يعني أن صوت المنارات مسموع، والضغط أثناء النغمة يكتمها، وأضواء المنارات تظهر دائماً.",
  aud_pa: "موثّق فقط تحت عنوان لطرازات أخرى (182T و206H)، ولا يقول الدليل إن في 172S نداءً للركاب. وافترضنا أيضاً أن الميكروفون السابق يعود عند الخروج منه.",
  afcs_up: "دليل الطيار المختصر يسمّي أوضاع الطيار الآلي وقيمها المرجعية، لكنه لا يذكر هذا المفتاح ولا مقدار خطوته. افترضنا السلوك المعتاد: كل ضغطة تحرّك القيمة المرجعية للوضع الرأسي النشط باتجاه رفع المقدمة.",
  afcs_dn: "غير مذكور في دليل الطيار المختصر؛ افترضنا مثل مفتاح UP لكن باتجاه خفض المقدمة.",
  gi275: "هذا الجهاز لا يصفه أي من الدليلين (هما أقدم منه). افترضنا جهازاً احتياطياً إلكترونياً يغذّي نفسه، معه بطارية داخلية.",
  gi275_knob: "غير موثّق في مصادرنا. افترضنا: تدويره يضبط الضغط الجوي بالوحدة المختارة، وضغطه يفتح قائمة صغيرة (وحدة الضغط، الرجوع، شحن البطارية) يتنقّل فيها المقبض وتختار منها ضغطة.",
  cb_ess_pfd: TWIN_AR("الشاشة الرئيسية PFD", "تنطفئ الشاشة"),
  cb_avn1_pfd: TWIN_AR("الشاشة الرئيسية PFD", "تنطفئ الشاشة") + " ومراوح تبريدها على هذا القاطع وحده.",
  cb_ess_adc_ahrs: TWIN_AR("حاسوب بيانات الهواء ووحدة الوضع والاتجاه", "تضيع بياناتهما"),
  cb_avn1_adc_ahrs: TWIN_AR("حاسوب بيانات الهواء ووحدة الوضع والاتجاه", "تضيع بياناتهما"),
  cb_ess_nav1_eng: TWIN_AR("وحدة الإلكترونيات الأولى (الملاحة 1 مع مستقبل GPS فيها) ووحدة المحرك والهيكل", "تضيع الملاحة 1 وGPS 1 وبيانات المحرك (وتظهر على عدادات المحرك علامة X حمراء)") + " وخط قياس جهد الناقل E على هذا القاطع وحده.",
  cb_avn1_nav1_eng: TWIN_AR("وحدة الإلكترونيات الأولى (الملاحة 1 مع مستقبل GPS فيها) ووحدة المحرك والهيكل", "تضيع الملاحة 1 وGPS 1 وبيانات المحرك (وتظهر على عدادات المحرك علامة X حمراء)"),
  cb_avn2_nav2: "جزئياً: في كل واحدة من وحدتي الإلكترونيات مستقبل GPS (دليل المعلومات)، لكن الدليل لا يقول كيف يختار النظام بينهما. افترضنا أن موقع GPS يبقى ما دامت إحدى الوحدتين فيها كهرباء، فسحب هذا القاطع وحده يُضيع الملاحة 2 ولا يُضيع موقع GPS.",
  cb_xfeed_warn: "جزئياً: دليل المعلومات يذكر ما يغذّيه قاطع WARN، لا ما يحدث لكل حمل بدونه. افترضنا عند سحبه: جهد الناقل M يقرأ صفراً (انقطع خط قياسه)، ويتوقف تنبيه PITCH TRIM وبوق فصل الطيار الآلي (الملحق 3)، ويبقى ضوء ELT مطفأً، ويتوقف عدّاد الساعات، ولا يدور المشغّل، ومتحكّم البطارية الاحتياطية، لأنه فقد كهرباءه وإحساسه بالناقل الرئيسي، يوقف الشحن ويوصل البطارية الاحتياطية بالناقل ESS كأن الناقل الرئيسي تعطّل. بوق الانهيار يعمل بضغط الهواء فلا يتغيّر فيه شيء.",
  cws: "دليل الطيار المختصر يذكر زر CWS فقط في جدول تشغيل موجّه الطيران. مسكه للطيران باليد والطيار الآلي يعمل، والقيم المرجعية الجديدة عند تركه، هما السلوك المعتاد لنظام GFC 700 وليسا مذكورين. ومكانه على مقود الطيار مفترض أيضاً.",
};
// a softkey: each group of its unconfirmed labels (SK_GROUPS, the same groups as confirm_why) with the Arabic of that reason. Every
// reason data/avionics.json gives an unconfirmed label must be here: a new one throws until it is written
const PRESET_AR = "الدليل يرسم مفتاحين لكميتين جاهزتين (XX GAL) ولا يقول أيهما الأول";
const REV_AR = "وصف المفاتيح في وضع العرض الاحتياطي (reversion) غير مرسوم في دليل الطيار المختصر";
const SK_WHY_AR = {
  "the drawing says where BACK goes from the XPDR row only; from the CODE row we return to the XPDR row": "الرسم يبيّن إلى أين يرجع BACK من صف XPDR فقط؛ من صف CODE جعلناه يرجع إلى صف XPDR",
  "reversion row not drawn in the CRG (softkey_levels.rules.reversion)": "صف المفاتيح في وضع العرض الاحتياطي (reversion) غير مرسوم في دليل الطيار المختصر",
  "the CRG does not say where BACK goes from this row; like LEAN we return to the ENGINE row": "الدليل لا يقول إلى أين يرجع BACK من هذا الصف؛ جعلناه يرجع إلى صف ENGINE كما يرجع من صف LEAN",
  "the CRG does not say where BACK goes from this row; like LEAN we return to the ENGINE row; reversion row not drawn in the CRG (softkey_levels.rules.reversion)": "الدليل لا يقول إلى أين يرجع BACK من هذا الصف؛ جعلناه يرجع إلى صف ENGINE كما يرجع من صف LEAN؛ " + REV_AR,
  "the CRG draws two preset keys (XX GAL) without saying which is which; we put full usable fuel first": PRESET_AR + "؛ وضعنا الوقود الصالح للاستعمال كاملاً أولاً",
  "the CRG draws two preset keys (XX GAL) without saying which is which; we put full usable fuel first; reversion row not drawn in the CRG (softkey_levels.rules.reversion)": PRESET_AR + "؛ وضعنا الوقود الصالح للاستعمال كاملاً أولاً؛ " + REV_AR,
  "second preset key = usable fuel when both tanks are filled to the tabs; order not stated in the CRG": "المفتاح الجاهز الثاني = الوقود الصالح للاستعمال عند ملء الخزانين حتى العلامات (tabs)؛ الترتيب غير مذكور في الدليل",
  "second preset key = usable fuel when both tanks are filled to the tabs; order not stated in the CRG; reversion row not drawn in the CRG (softkey_levels.rules.reversion)": "المفتاح الجاهز الثاني = الوقود الصالح للاستعمال عند ملء الخزانين حتى العلامات (tabs)؛ الترتيب غير مذكور في الدليل؛ " + REV_AR,
  "the p149 drawing has 11 boxes in this row; positions 6, 7, 10 and 11 are our reading of where the labels sit": "رسم صفحة 149 من الدليل فيه 11 مربعاً في هذا الصف والمفاتيح 12؛ المواضع 6 و7 و10 و11 قراءتنا لمكان الكلمات",
  "the p149 drawing has 11 boxes in the checklist row; the position of this label is our reading of it": "رسم صفحة 149 من الدليل فيه 11 مربعاً في صف قوائم الفحص والمفاتيح 12؛ موضع هذه الكلمة قراءتنا للرسم",
  "page row not drawn in the CRG (softkey_levels.rules.page_rows)": "صف مفاتيح هذه الصفحة غير مرسوم في دليل الطيار المختصر",
  "the CRG names this key only inside a datalink procedure; we use it to step through the unit list of this page": "الدليل يذكر هذا المفتاح داخل إجراء لربط البيانات فقط؛ جعلناه يتنقّل في قائمة الوحدات في هذه الصفحة",
  "our trainer has no data card in the bezel slot; the key shows a no-card message (closest logical behaviour)": "مدرّبنا ليس فيه بطاقة بيانات في فتحة الحافة؛ المفتاح يعرض رسالة أن لا بطاقة (أقرب سلوك منطقي)",
  "the CRG says the rightmost softkey acknowledges the power-up page but not its caption; OK is ours": "الدليل يقول إن أقصى مفتاح على اليمين يؤكد صفحة التشغيل ولا يذكر كلمته؛ كلمة OK من عندنا",
};
for (const c of C) {
  if (c.confirmed !== false) continue;
  const sk = /^(?:mfd_)?softkey_\d+$/.test(c.id) && SK_GROUPS.get(c.id);
  const ar = sk ? "ملف data/avionics.json يعلّم كلمات هذا المفتاح التالية غير مؤكدة: " + sk.map(([w, u]) => {
    if (!SK_WHY_AR[w]) throw new Error(`${c.id}: no Arabic for the softkey reason "${w}" (SK_WHY_AR)`);
    return `${u.join("، ")}: ${SK_WHY_AR[w]}`;
  }).join("؛ ") + ". أما بقية كلماته فمذكورة." : WHY_AR[c.id] || WHY_AR[c.id.replace(/^mfd_/, "")];
  if (!ar) throw new Error(c.id + ": confirmed:false needs an Arabic reason (WHY_AR)");
  c.confirm_why_ar = ar;
}
for (const id of Object.keys(WHY_AR)) { const c = C.find((x) => x.id === id); if (!c || c.confirmed !== false) throw new Error(`WHY_AR ${id}: not a confirmed:false row`); }

// drives: the system value an encoder or a key changes (its own state_key holds its position, its click count or its press count)
const DRIVES = { nav_outer: "radio.nav_stby", nav_inner: "radio.nav_stby", nav_ff: "radio.nav_active", com_outer: "radio.com_stby", com_inner: "radio.com_stby", com_ff: "radio.com_active",
  baro: "nav.baro_inhg", crs: "nav.crs_deg", hdg: "ap.hdg_bug_deg", alt_sel: "ap.alt_sel_ft", alt_sel_outer: "ap.alt_sel_ft", sb_alt_baro: "nav.sb_baro_inhg", gi275_knob: "nav.gi275_baro_inhg",
  afcs_ap: "ap.on", afcs_fd: "ap.fd", afcs_alt: "ap.vmode", afcs_vs: "ap.vmode", afcs_hdg_mode: "ap.lmode", afcs_up: "ap.vs_fpm", afcs_dn: "ap.vs_fpm", ap_disc: "ap.on",
  ptt: "radio.tx", ptt_left: "radio.tx", hand_mic: "radio.tx", aud_com1: "audio.mic", aud_com2: "audio.mic", display_backup: "disp.reversion", cb_alt_field: "elec.alt_online",
  met_trim_a: "ctl.trim", met_trim_b: "ctl.trim", cabin_heat: "cabin.temp_c", cabin_air: "cabin.temp_c" };
for (const c of C) { const d = DRIVES[c.id] || (c.twin && DRIVES[c.twin]) || (c.id.startsWith("pfd_") && DRIVES[c.id.slice(4)]); if (d) c.drives = d; }
for (const c of C) if (c.type === "momentary" && !["aud_com1", "aud_com2"].includes(c.id)) { c.positions = ["", "PRESS"]; c.default = 0; c.counter = true; }

// ================================================================= checks
const ids = C.map((c) => c.id); if (new Set(ids).size !== ids.length) throw new Error("duplicate id " + ids.filter((x, i) => ids.indexOf(x) !== i));
for (const id of PHASE3_IDS) if (!ids.includes(id)) throw new Error("dropped " + id);
const tokRe = /\{\{v:([a-z0-9_.]+)(?:\[(\d+)\])?\}\}/g;
for (const c of C) {
  if ("simplified" in c) throw new Error(c.id + " is still simplified");
  if (c.hotspot != null && !HOTSPOTS.has(c.hotspot)) throw new Error(`${c.id}: hotspot ${c.hotspot} is not in content/c172/cockpit.json`);
  for (const k of ["fn_ar", "fn_en", "src"]) if (typeof c[k] !== "string" || !c[k].trim()) throw new Error(`${c.id}: no ${k}`);
  if (typeof c.confirmed !== "boolean") throw new Error(c.id + ": confirmed must be true or false");
  if (!c.confirmed && !c.confirm_why) throw new Error(c.id + ": confirmed:false needs confirm_why");
  for (const t of [c.fn_ar, c.fn_en, c.confirm_why || "", c.confirm_why_ar || "", c.note_ar || ""]) {
    for (const [, id, i] of t.matchAll(tokRe)) { const v = vById.get(id); if (!v) throw new Error(`${c.id}: no data row ${id}`); if (i != null && !(Array.isArray(v.value) && v.value[+i] != null)) throw new Error(`${c.id}: ${id}[${i}]`); }
    if (/simplified|مبسّط|مبسط/i.test(t)) throw new Error(c.id + " still says simplified");
  }
}
const numsLeft = C.filter((c) => /(?<![\w.])\d{2,}(?![\w])/.test((c.fn_ar + " " + c.fn_en).replace(tokRe, "").replace(/\b(19|20)\d\d\b/g, "")) && !/^(softkey|mfd_softkey)_/.test(c.id)).map((c) => c.id + ": " + (c.fn_ar + " | " + c.fn_en).replace(tokRe, "").match(/(?<![\w.])\d{2,}(?![\w])/g).join(","));

const doc = {
  notice: NOTICE,
  about: "سطر لكل عنصر في قمرة سيسنا 172S (لوحة G1000 بشاشتين): اسمه، نوعه، مواقفه، مفتاح حالته في sim/systems.js (المفاتيح fms./pfd./mfd./xpdr./radio./audio./ap. وnav.baro وnav.crs وdisp.backup تمر إلى sim/avionics.js)، شكل رسمه ثلاثي الأبعاد، وضع الكاميرا الذي يُرى منه، والنقطة المقابلة في content/c172/cockpit.json (hotspot). الإحداثيات at = [x المنتصف، y المنتصف، العرض، الارتفاع] بوحدات رسم اللوحة (ck.scale متر للوحدة، x = 800 وسط اللوحة) مقيسة من صورة اللوحة بدليل الطائرة (الشكل 7-2، صفحة 207 من ملف PDF)؛ ومكان المقودين (وما عليهما) بالرسم تحت اللوحة. fn_ar/fn_en = وظيفته الحقيقية بكلماتنا، src = مصدرها، confirmed:false = المصدر لا يذكرها فطُبّقت أقرب وظيفة منطقية (confirm_why، وconfirm_why_ar بالعربي). الأرقام داخل النص رموز {{v:id}} من data/c172s-training-values.json، تُعرض «القيمة الوحدة» (والقيمة وحدها إذا ذكر النص الوحدة بعدها أو تبعها رمز آخر بـ«و»). unit = الجهاز الذي يجب أن تصله الكهرباء ليعمل العنصر، twin = نظيره في الحافة الأخرى، loads = ما يغذيه القاطع. added = لم يكن مرسوماً وأُضيف في مكانه المنطقي، note_ar = ملاحظة قصيرة تحت الوظيفة، drives = ما يحرّكه في المحاكاة، momentary_to = الموقف الذي يرجع إليه بنابض، legacy = قيمة محفوظة قديمة وما تصير إليه عند التحميل، auto_at = موقف المقبض الذي يعني «تلقائي». cb_rows = صفوف القواطع حسب الناقل (للرسم). الملف يكتبه tools/flight/mk_controls.mjs: لا يُعدَّل باليد",
  types: TYPES,
  cameras: CAMERAS,
  groups: GROUPS,
  cb_rows: cbRows,
  controls: C,
};
for (const c of C) if (c.group && !GROUPS[c.group]) throw new Error(`${c.id}: group ${c.group} has no name`);
{ // the breakers stay on the pilot's lower panel: between its bend and its lower edge, left of the pedestal
  const pu0 = vById.get("ck.pedestal_u").value[0], v0 = vById.get("ck.lower_bend").value[0], v1 = vById.get("ck.panel_bottom_v").value;
  for (const c of C) if (c.art === "breaker" && (c.at[0] + c.at[2] / 2 >= pu0 || c.at[1] - c.at[3] / 2 <= v0 || c.at[1] + c.at[3] / 2 >= v1)) throw new Error(`${c.id} at ${c.at} is off the breaker panel`);
}
const line = (o) => "    " + JSON.stringify(o);
const txt = "{\n" + ["notice", "about", "types", "cameras", "groups", "cb_rows"].map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(doc[k])},`).join("\n") + '\n  "controls": [\n' + C.map(line).join(",\n") + "\n  ]\n}\n";
JSON.parse(txt);
const rel = path.relative(REPO, OUT);
if (CHECK) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  if (cur !== txt) { console.error(`${rel} is not what tools/flight/mk_controls.mjs writes: run node tools/flight/mk_controls.mjs`); process.exit(1); }
  console.log(`${rel}: up to date (${C.length} controls)`);
} else {
  fs.writeFileSync(OUT, txt);
  console.log(`${rel}:`, C.length, "controls;", C.filter((c) => c.type !== "display").length, "operable;", C.filter((c) => c.confirmed === false).length, "need confirmation:", C.filter((c) => c.confirmed === false).map((c) => c.id).join(" "));
  console.log("added:", C.filter((c) => c.added).length, "| breakers:", C.filter((c) => c.group === "breakers").length, "| last cb x:", C.filter((c) => c.group === "breakers").at(-1).at[0]);
  if (numsLeft.length) console.log("numbers left in texts (check):\n  " + numsLeft.join("\n  "));
}
