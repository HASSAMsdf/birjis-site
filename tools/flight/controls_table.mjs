#!/usr/bin/env node
// The owner's table of every cockpit control (step B6, decision ق70): docs/cockpit-controls-table.md, in Arabic.
// One row per control of data/cockpit-controls.json, grouped by panel area: its name (Arabic, the English label in <bdi>), its
// function (fn_ar with the {{v:id}} tokens resolved by site/v2/flight/ui.js factTxt, the same text the cockpit card shows), whether
// it works in the cockpit (docs/controls-check.json, written by tools/flight/controls_check.mjs) and in flight (docs/controls-air-
// check.json, written by tests/flight_controls_air_test.js --write: real taps on the flight page while the aircraft flies, decision
// ق194; the 10 display rows, which nobody operates, from the systems check in the air), and its source
// made readable (document and printed page). Then «أزرار تحتاج تأكيد»: every confirmed:false row with confirm_why_ar.
// A row whose main function is in the documents and a detail is not (confirmed with a confirm_why) says «تفصيل مفترض» under its name (ق208).
// The same rows, written by the same functions, also fill three marked blocks of the owner's final report docs/flight-report.md
// (<!-- gen:NAME --> ... <!-- /gen:NAME -->: controls-counts, controls-table, controls-confirm), so the two documents cannot disagree;
// the text around the blocks is written by hand and is left alone.
//   node tools/flight/controls_table.mjs           writes docs/cockpit-controls-table.md and the blocks of docs/flight-report.md
//   node tools/flight/controls_table.mjs --check   fails when one of the two is stale
// Deterministic: no time, the order of the data file inside a fixed order of areas.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { factTxt } from "../../site/v2/flight/ui.js";
import { loadCtx } from "./controls_check.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
export const OUT_FILE = "docs/cockpit-controls-table.md";
export const REPORT_FILE = "docs/flight-report.md";

// the areas of the panel, in reading order: a group of the data (its Arabic name from "groups"), or the rows of a camera that
// belong to no group (named here)
const AREAS = [
  ["cam:pfd", "الشاشة الرئيسية <bdi>PFD</bdi>"], ["pfd_left"], ["pfd_right"], ["softkeys"],
  ["audio"],
  ["cam:mfd", "الشاشة متعددة الوظائف <bdi>MFD</bdi> وشريط المحرك"], ["mfd_left"], ["afcs"], ["mfd_right"], ["mfd_softkeys"],
  ["cam:panel", "اللوحة الرئيسية: العدادات الاحتياطية والبوصلة وزر الشاشة الاحتياطية وجهاز <bdi>ELT</bdi> وعدّاد الساعات"],
  ["cam:switches", "لوحة المفاتيح: البطارية الاحتياطية والمفتاح الرئيسي ومفتاح الإلكترونيات"], ["lights"], ["dimmers"],
  ["cam:breakers", "الإشعال وفرامل الوقوف مع القواطع"], ["breakers"],
  ["cam:pedestal", "الخانق والخليط والقلابات والهواء ومصدر الضغط الساكن البديل"],
  ["cam:fuel", "القاعدة الوسطى: الموازنة والميكروفون والمقابس وصمام القطع ومحدِّد الوقود"],
  ["cam:eye", "المقودان وضوء الخريطة والدواسات"], ["wheel_left"], ["wheel_right"],
];
// why a row is read, not operated (the 10 display rows): in our words, from the check's English "why"
const READ_ONLY_AR = {
  magnetic_compass: "بوصلة مغناطيسية تُقرأ ولا تُشغَّل، ولا تحتاج كهرباء",
  aoa: "أضواء زاوية الهجوم تُقرأ ولا تُشغَّل",
  pfd: "مساحة الشاشة الرئيسية؛ مقابضها ومفاتيحها صفوف مستقلة في هذا الجدول",
  mfd: "مساحة الشاشة متعددة الوظائف؛ مقابضها ومفاتيحها صفوف مستقلة في هذا الجدول",
  eis: "شريط المحرك على يسار الـMFD: قراءات فقط، ومفاتيح صفحاته هي المفاتيح الوظيفية",
  sb_asi: "عداد سرعة احتياطي يعمل بضغط الهواء، يُقرأ فقط",
  sb_ai: "أفق احتياطي يعمل بالفاكيوم، يُقرأ فقط",
  sb_alt: "مقياس ارتفاع احتياطي يُقرأ؛ مقبض ضبطه صف مستقل (sb_alt_baro)",
  gi275: "شاشة الجهاز الاحتياطي الإلكتروني؛ مقبضه صف مستقل (gi275_knob)",
  hour_meter: "عدّاد ساعات يعدّ فقط، لا شيء فيه يُشغَّل",
};
// the notes inside a source, in Arabic (an unknown note stays in English inside <bdi>)
const NOTE_AR = {
  "hotspot aoa_indicator text only": "نص بطاقة الجهاز فقط",
  "bezel knobs control the NAV radios, no detail": "مقابض الحافة تتحكم بأجهزة الملاحة، بلا تفصيل",
  "bezel knobs control the COM radios, no detail": "مقابض الحافة تتحكم بأجهزة الاتصال، بلا تفصيل",
  "NAV audio keys": "مفاتيح سماع الملاحة",
  "selected altitude": "الارتفاع المختار",
  "REV mode, other autopilot": "وضع REV، لطيار آلي آخر",
  "mode table only": "جدول الأوضاع فقط",
  "analogue, other autopilot": "مماثل، لطيار آلي آخر",
  "identical bezels": "الحافتان متطابقتان",
  "identical bezels; bezel knobs control the COM radios, no detail": "الحافتان متطابقتان؛ مقابض الحافة تتحكم بأجهزة الاتصال، بلا تفصيل",
  "the IM and CRG predate it": "الدليلان أقدم منه",
  "MET switch, each half separately": "مفتاح الموازنة الكهربائية، كل نصف وحده",
  "flight director activation table": "جدول تشغيل موجّه الطيران",
};
// what the flight test saw some seconds after a control was used ("aircraft" in docs/controls-air-check.json, by its own words):
// [kind, our words]. Only the kind "aircraft" (its motion or its engine) is told as the aircraft's own reaction; "screen", "lamp",
// "load" (electric), "fuel" and "none" (nothing changes, as it should) are told as what they are (ق217). Words that are not here
// stop the generator
const CAPTURE = "يلتقط الطيار الآلي الارتفاع المختار ويثبت عليه", BUG = "بالضغط تأتي العلامة إلى الاتجاه الحالي، وبالتدوير يتبعها الطيار الآلي في HDG ويستوي عليها";
const LIT = "يُرى مضاءً من الخارج في الليل، ولا يضيء معه ضوء آخر", MFD_OFF = "تنطفئ شاشة MFD وتبقى شاشة PFD", PFD_OFF = "مع سحب قاطع PFD الأساسي تنطفئ شاشة PFD وتبقى شاشة MFD";
export const REACT_AR = {
  "ALT holds the height while the flaps go down (left alone the aircraft balloons)": ["aircraft", "يبقى الارتفاع ثابتاً مع أن القلابات تنزل"],
  "engaged in a small bank: the autopilot levels the wings": ["aircraft", "يستوي الجناحان من ميلان صغير"],
  "APR on the ILS, 120 m to the side: joins the localizer and flies down the glide slope": ["aircraft", "تنضم إلى مسار ILS وتنزل على مسار الانحدار"],
  "BC from the other side, 150 m off: joins and tracks the back course": ["aircraft", "تنضم إلى المسار الخلفي وتتبعه"],
  "DN five times in VS: descends at 500 ft a minute": ["aircraft", "تنزل بالمعدل الذي ضُبط في VS"],
  "the flight director alone shows its bars and does not steer": ["none", "تظهر أشرطة موجّه الطيران فقط، ولا يقود الطائرة"],
  "FLC with full power: climbs at the airspeed it holds": ["aircraft", "تصعد وتثبت على السرعة المختارة"],
  "HDG with the autopilot: turns to the bug and rolls out on it": ["aircraft", "تدور إلى علامة الاتجاه وتستوي عليها"],
  "NAV on the VOR: turns and flies to the station along the course": ["aircraft", "تدور وتطير إلى محطة VOR على المسار"],
  "UP in VS raises the climb a hundred feet a minute a press": ["aircraft", "يزيد معدل الصعود مع كل ضغطة في VS"],
  "VNV with a height on the next waypoint: descends on the profile and levels there": ["aircraft", "تنزل على المسار العمودي وتستوي على ارتفاع النقطة"],
  "VS with UP five times: climbs at 500 ft a minute": ["aircraft", "تصعد بالمعدل الذي ضُبط"],
  "the selected altitude is captured and held": ["aircraft", CAPTURE],
  "pulled: the airspeed and the altimeter read a little high, the aircraft itself does not move": ["none", "تقرأ السرعة والارتفاع أعلى قليلاً، والطائرة نفسها لا تتحرك"],
  "pressed in a turn: the autopilot lets go, the aircraft goes on turning past the bug": ["aircraft", "يترك الطيار الآلي القيادة فتكمل دورانها وتتجاوز العلامة"],
  "off with the essential PFD breaker out: the PFD goes dark, the MFD stays": ["screen", PFD_OFF],
  "OFF: the MFD goes dark, the PFD stays": ["screen", MFD_OFF],
  "OUT: the MFD goes dark, the PFD stays": ["screen", MFD_OFF],
  "on at night: seen lit from outside, and only that light": ["lamp", LIT],
  "on at night: seen lit from outside in front, and only that light": ["lamp", LIT],
  "pulled alone the PFD lives on its second feed; with both out it goes dark": ["screen", "إذا سُحب وحده تبقى شاشة PFD على تغذيتها الثانية، ومع سحب القاطعين تنطفئ"],
  "pulled with the autopilot on: it lets go and the bank stays": ["aircraft", "يترك الطيار الآلي القيادة ويبقى الميلان كما هو"],
  "pulled: the flap lever moves nothing": ["none", "ذراع القلابات لا يحرّك القلابات والقاطع مسحوب"],
  "the course knob pushed sets the course to the station, and NAV flies it": ["aircraft", "بالضغط يصير المسار نحو المحطة، ويطير عليه الطيار الآلي في NAV"],
  "held: the pilot flies by hand, let go the autopilot holds the new attitude (without it the autopilot comes back to the old one)": ["aircraft", "يطير الطيار بيده ما دام الزر ممسوكاً، وعند تركه يثبت الطيار الآلي على الوضع الجديد"],
  "10 degrees: the aircraft balloons and slows": ["aircraft", "ترتفع وتبطئ عند إنزال القلابات"],
  "LEFT: only that tank empties, the engine runs on": ["fuel", "يفرغ الخزان المختار وحده والمحرك يستمر"],
  "RIGHT: only that tank empties, the engine runs on": ["fuel", "يفرغ الخزان المختار وحده والمحرك يستمر"],
  "closed: the engine runs on the fuel left in the line, then stops and the aircraft sinks": ["aircraft", "عند الإغلاق يستمر المحرك على ما بقي في الأنبوب ثم يقف وتنزل"],
  "open again: the windmilling engine starts": ["aircraft", "عند الفتح يعود المحرك"],
  "go-around: the autopilot lets go and the bars ask for the climb; engaged again with full power it flies it": ["aircraft", "يترك الطيار الآلي القيادة وتطلب الأشرطة الصعود، وعند إعادة وصله مع كامل القدرة تصعد"],
  "pushed the bug comes to the heading; turned, the autopilot in HDG follows it and rolls out on it": ["aircraft", BUG],
  "one magneto (L): the engine goes on with a small drop": ["aircraft", "على مغنيط واحد يستمر المحرك مع هبوط قليل في الدورات"],
  "one magneto (R): the engine goes on with a small drop": ["aircraft", "على مغنيط واحد يستمر المحرك مع هبوط قليل في الدورات"],
  "OFF: the engine stops, the aircraft sinks": ["aircraft", "عند الإطفاء يقف المحرك وتنزل"],
  "the alternator half off: the battery feeds the bus and runs down, the panel warns": ["load", "البطارية تغذّي الكهرباء وتفرغ، وتظهر التنبيهات"],
  "both masters off: the MFD goes dark, the autopilot lets go, the PFD lives on the standby battery and the engine runs on its magnetos": ["screen", "مع إطفاء المفتاحين تنطفئ شاشة MFD ويترك الطيار الآلي القيادة، وتبقى شاشة PFD على البطارية الاحتياطية والمحرك على المغنيطين"],
  "both halves NOSE UP for a second: the wheel turns and stops when let go, the aircraft pitches up": ["aircraft", "بالنصفين معاً ترتفع المقدمة، وتقف العجلة عند الترك"],
  "both halves NOSE DN for a second: the wheel turns and stops when let go, the aircraft pitches down": ["aircraft", "بالنصفين معاً تنخفض المقدمة، وتقف العجلة عند الترك"],
  "idle cut-off: the engine stops, the propeller windmills and drags, the aircraft sinks": ["aircraft", "عند القطع يقف المحرك وتنزل"],
  "rich again: the windmilling engine starts": ["aircraft", "عند الإغناء يعود المحرك"],
  "set in the air it changes nothing": ["none", "في الجو لا تغيّر شيئاً"],
  "set while rolling on the runway it brakes the wheels": ["aircraft", "تبطئ على المدرج"],
  "right rudder: the nose yaws right and the ball goes left": ["aircraft", "تنحرف المقدمة مع الدفّة وتخرج كرة الانزلاق"],
  "the toe brake in the air changes nothing": ["none", "فرامل القدم في الجو لا تغيّر شيئاً"],
  "rolling on the runway the left toe brake slows the aircraft and swings it left": ["aircraft", "على المدرج الفرامل اليسرى تبطئها وتديرها يساراً"],
  "both brakes slow it straight ahead": ["aircraft", "والاثنتان تبطئانها على خط مستقيم"],
  "on: its current is on the bus; no ice in this model, so the airspeed does not change": ["load", "يسحب تياره من الكهرباء، ولا جليد في هذا النموذج فلا تتغير السرعة"],
  "then the standby battery off: the PFD goes dark too": ["screen", "بعد إطفاء المفتاحين تنطفئ شاشة PFD أيضاً"],
  "closed: the revolutions and the thrust fall, the aircraft slows and sinks": ["aircraft", "عند إغلاقه تبطئ وتنزل"],
  "full: the revolutions and the thrust rise, the aircraft climbs": ["aircraft", "عند فتحه كاملاً تصعد"],
  "the wheel nose up: the aircraft pitches up and climbs hands off": ["aircraft", "ترتفع المقدمة وتصعد والمقود متروك"],
  "the wheel nose down: the aircraft pitches down and descends hands off": ["aircraft", "تنخفض المقدمة وتنزل والمقود متروك"],
  "pulled the nose rises, turned right the aircraft rolls right": ["aircraft", "بسحبه ترتفع المقدمة، وبتدويره تميل"],
};
// the kinds of what was seen after a control: ["aircraft", ...]; and its words for the row
export const reactKinds = (f) => (f && f.aircraft || []).map((t) => { if (!REACT_AR[t]) throw new Error(`REACT_AR has no words for "${t}"`); return REACT_AR[t][0]; });
const reactAr = (f) => {
  const k = reactKinds(f), say = (own) => [...new Set(f.aircraft.filter((_, i) => (k[i] === "aircraft") === own).map((t) => REACT_AR[t][1]))].join("؛ "), a = say(true), b = say(false);
  return [a && `والطائرة نفسها تستجيب: ${a}`, b && `وأثره: ${b}`].filter(Boolean).map(bdiLatin);
};
const DOCS = [
  [/^CRG 190-00384-13B\s*/, () => "دليل الطيار المختصر (<bdi>CRG 190-00384-13B</bdi>)"],
  [/^IM 172S NAV III r3 Supplement (\d+)\s*/, (m) => `دليل المعلومات، الملحق ${m[1]}`],
  [/^IM 172S NAV III r3\s*/, () => "دليل معلومات <bdi>172S NAV III</bdi>"],
  [/^Supplement (\d+)\s*/, (m) => `دليل المعلومات، الملحق ${m[1]}`],
];

const cell = (s) => String(s).replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
// Latin runs of an Arabic text (escaped HTML, with <bdi> elements already in it) go inside <bdi>
const LATIN = /(?:[0-9]+(?=[A-Za-z]))?[A-Za-z](?:[A-Za-z0-9_.\/+%°'-]|&(?:amp|lt|gt|quot|#39);|[ ,()]+(?=[A-Za-z0-9(])|\)+)*/g;
export function bdiLatin(html) {
  return html.split(/(<bdi\b[^>]*>.*?<\/bdi>)/).map((part, i) => {
    if (i % 2) return part.replace(/^<bdi\b[^>]*>/, "<bdi>");
    return part.replace(LATIN, (m) => {
      let run = m, tail = "";
      while (/[ ,.\/'(-]$/.test(run)) { tail = run.slice(-1) + tail; run = run.slice(0, -1); }
      const open = (run.match(/\(/g) || []).length, close = (run.match(/\)/g) || []).length;
      if (close > open && run.endsWith(")")) { tail = ")" + tail; run = run.slice(0, -1); }
      return run ? `<bdi>${run}</bdi>${tail}` : m;
    });
  }).join("");
}
// "IM 172S NAV III r3 p.7-46 (PDF 240); p.7-10 (PDF 204); CRG 190-00384-13B p.113 (PDF 131)" -> documents with their printed pages
export function sourceAr(src) {
  const s = String(src || "").trim();
  if (/^not in /i.test(s) || /^Not in sources/.test(s)) {
    const note = /\(([^)]*)\)\s*$/.exec(s);
    const base = /^not in IM .* nor CRG/i.test(s) ? "ليس في دليل المعلومات ولا في دليل الطيار المختصر" : "ليس في مصادرنا";
    return base + (note ? ` (${NOTE_AR[note[1]] || `<bdi>${note[1]}</bdi>`})` : "");
  }
  // split at "; " outside parentheses
  const parts = []; let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++; else if (ch === ")") depth--;
    if (ch === ";" && depth === 0) { parts.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  let last = null;
  const docs = [];   // [name, [page or page with notes, ...]] in order, a piece with no document name continues the one before
  for (let p of parts) {
    let name = "";
    for (const [re, f] of DOCS) { const m = re.exec(p); if (m) { name = f(m); p = p.slice(m[0].length); break; } }
    p = p.replace(/\s*\(PDF [^)]*\)/g, "");
    const notes = [];
    p = p.replace(/\s*\(([^)]*)\)/g, (_, n) => { notes.push(NOTE_AR[n] ? bdiLatin(NOTE_AR[n]) : `<bdi>${n}</bdi>`); return ""; });
    p = p.replace(/,\s*Figure ([\d-]+) sheet (\d+)/, (_, f, sh) => { notes.push(`الشكل <bdi>${f}</bdi> الورقة <bdi>${sh}</bdi>`); return ""; });
    p = p.replace(/\s+for 121\.500$/, () => { notes.push("لتردد الطوارئ"); return ""; });
    // "7-15 to 7-19" and "7-68 - 7-69" are ranges of pages; "16-17" stays as printed
    const pages = p.replace(/^p\.\s*/, "").split(/,\s*p\.\s*|,\s*/).map((x) => x.trim()).filter(Boolean)
      .map((x) => x.split(/\s+(?:to|-)\s+/).map((y) => `<bdi>${y.replace(/^p\./, "")}</bdi>`).join(" إلى "));
    const pg = pages.join("، ") + (notes.length ? ` (${notes.join("؛ ")})` : "");
    // the pages of one document stay together, in the order the source first names it
    let d = name ? docs.find((x) => x[0] === name) : last;
    if (!d) { d = [name, []]; docs.push(d); }
    if (pg) d[1].push(pg);
    last = d;
  }
  const out = docs.map(([name, pgs]) => `${name}${name && pgs.length ? ": " : ""}${pgs.length ? "ص " + pgs.join("، ") : ""}`);
  return out.join("؛ ");
}

const FLY_FT = 3000;   // tests/flight_controls_air_test.js: teleport("cruise_3000")
const ONLY = { "2017-2022": "بنسخة 2017–2022 فقط", "2023+": "بنسخة 2023 وما بعدها فقط" };
export function buildTable() {
  const C = J("data/cockpit-controls.json"), V = J("data/c172s-training-values.json"), CK = J("docs/controls-check.json").controls, FL = J("docs/controls-air-check.json").controls;
  const rows = C.controls, G = C.groups || {}, AIR = loadCtx().ENVS.air, NF = new Intl.NumberFormat("en-US");
  const fn = (s) => bdiLatin(factTxt(s, {}, V).replace(/%v (?=GAL)/g, "XX "));   // "%v GAL": a softkey's word with its number open; the CRG draws it XX GAL
  const areaOf = (c) => c.group || "cam:" + c.camera;
  const known = new Set(AREAS.map((a) => a[0]));
  for (const c of rows) {
    if (!known.has(areaOf(c))) throw new Error(`${c.id}: area ${areaOf(c)} is not in AREAS`);
    if (!CK[c.id]) throw new Error(`${c.id}: not in docs/controls-check.json (run node tools/flight/controls_check.mjs)`);
    if (c.type !== "display" && !FL[c.id]) throw new Error(`${c.id}: not in docs/controls-air-check.json (run node tests/flight_controls_air_test.js --write)`);
    if (c.type === "display" && !READ_ONLY_AR[c.id]) throw new Error(`${c.id}: a display row needs READ_ONLY_AR`);
    if (c.confirmed === false && !c.confirm_why_ar) throw new Error(`${c.id}: confirmed:false without confirm_why_ar (tools/flight/mk_controls.mjs)`);
  }
  const op = rows.filter((c) => c.type !== "display");
  const okC = op.filter((c) => CK[c.id].cockpit.ok), okA = op.filter((c) => CK[c.id].air.ok), okF = op.filter((c) => FL[c.id].ok), unc = rows.filter((c) => c.confirmed === false);
  const partly = rows.filter((c) => c.confirmed !== false && c.confirm_why);
  const inV = (v) => rows.filter((c) => !c.variant || c.variant === v).length;
  const L = [];
  L.push("# جدول عناصر قمرة سيسنا <bdi>172S</bdi> (لوحة <bdi>G1000</bdi>)", "");
  L.push("> للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.", ">");
  L.push("> ملف مولَّد: يكتبه <bdi>`node tools/flight/controls_table.mjs`</bdi> من <bdi>`data/cockpit-controls.json`</bdi> و<bdi>`docs/controls-check.json`</bdi>، فلا يُعدَّل باليد.", ">");
  const on = (re) => op.filter((c) => FL[c.id].variants.some((v) => re.test(v))), react = op.filter((c) => FL[c.id].aircraft), own = react.filter((c) => reactKinds(FL[c.id]).includes("aircraft"));
  L.push(`> **عمود «يشتغل بالطيران؟» من صفحة الطيران نفسها** (<bdi>\`tests/flight_controls_air_test.js\`</bdi>، ونتيجته في <bdi>\`docs/controls-air-check.json\`</bdi>): كل عنصر يُشغَّل بضغطة أو سحبة حقيقية في متصفح والطائرة تطير على نموذج الطيران (كل عنصر يبدأ من نفس الحالة: ${NF.format(FLY_FT)} قدم)، ثم يُحكم على أثره بنفس حَكَم فحص القمرة. المنزلقات (الخانق والخليط والموازنة والصوت والإضاءة والهواء) تُسحب من مقبضها إلى طرفيها، ويُضغط معها زرّا − و+. ${on(/^2017/).length} عنصراً على لوحة 2017–2022 و${on(/^2023/).length} على لوحة 2023 وما بعدها، و${on(/touch/).length} منها باللمس على شاشة بمقاس الجوال، و${react.length} فُحص ما يحدث بعدها بثوانٍ: ${own.length} منها تستجيب لها الطائرة نفسها (حركتها أو محركها)، و${react.length - own.length} أثرها شيء آخر مكتوب في صفها (شاشة تنطفئ، ضوء يُرى من الخارج، كهرباء، وقود، أو لا تغيّر شيئاً على حركة الطائرة). المتصفح على حاسبة برسم برمجي، ولم يُجرَّب على هاتف حقيقي.`, "");
  const countRows = ["| البند | العدد |", "|---|---|",
    `| كل العناصر | ${rows.length} (نسخة 2017–2022: ${inV("2017-2022")}، نسخة 2023 وما بعدها: ${inV("2023+")}) |`,
    `| تُشغَّل (زر، مفتاح، مقبض، ذراع، قاطع) | ${op.length} |`,
    `| تُقرأ فقط (عدادات وشاشات، ليست أزراراً) | ${rows.length - op.length} |`,
    `| يشتغل بالقمرة | ${okC.length} من ${op.length} |`,
    `| يشتغل بمنطق الأنظمة بالجو | ${okA.length} من ${op.length} |`,
    `| يشتغل على صفحة الطيران والطائرة تطير | ${okF.length} من ${op.length} |`,
    `| يحتاج تأكيد (<bdi>confirmed: false</bdi>) | ${unc.length} |`];
  L.push("## الأعداد", "", ...countRows, "");
  L.push(`ومعها ${partly.length} عنصراً وظيفتهم الأساسية موثّقة لكن فيها تفصيل مفترض (مثل حدود نطاق التردد أو خطوة النقرة أو ضغطة المقبض): تحت اسم كل واحد منها «تفصيل مفترض»، وما هو مكتوب في البيانات (<bdi>confirm_why</bdi>)، ولا يجعلها «تحتاج تأكيد».`, "");
  L.push("مفتاح <bdi>CHKLIST</bdi> بالـ<bdi>MFD</bdi> وصفحة قائمة الفحص: بلا ملف قوائم (الزائر) المفتاح باهت ولا يعمل كما يقول دليل الطيار المختصر، ولمن قسمه مفتوح بكود يفتح الصفحة. الفحص يحكم الحالتين، ويحكم كل مفتاح في الصفحة ومقبضي <bdi>FMS</bdi> و<bdi>ENT</bdi> و<bdi>CLR</bdi> عليها بملف بديل أسطره أرقام البنود، لا النص المدفوع (ق73).", "");
  const areaTables = (h) => { const L = []; for (const [key, title] of AREAS) {
    const list = rows.filter((c) => areaOf(c) === key);
    if (!list.length) continue;
    L.push(`${h} ${bdiLatin(title || G[key] || key)}`, "");
    L.push("| الاسم | الوظيفة | يشتغل بالقمرة؟ | يشتغل بالطيران؟ | مصدر الوظيفة |", "|---|---|---|---|---|");
    for (const c of list) {
      const k = CK[c.id], ro = c.type === "display";
      const name = `${bdiLatin(factTxt(c.name_ar))}<br><bdi>${factTxt(c.name_en)}</bdi>${c.variant ? `<br>(${ONLY[c.variant]})` : ""}${c.confirmed === false ? "<br>**يحتاج تأكيد**" : c.confirm_why ? "<br>تفصيل مفترض" : ""}`;
      const yes = (r, air) => r.ok ? (ro ? `لا يُشغَّل، ليس زراً: ${bdiLatin(factTxt(READ_ONLY_AR[c.id]))}. يعرض قراءته${air ? " بالجو" : ""}: نعم` : "نعم") : `لا: <bdi>${factTxt(r.how)}</bdi>`;
      // in flight, on the flight page: yes, with what else was tried (touch, the aircraft's own reaction), or no and why
      const f = FL[c.id], more = f ? [f.variants.some((v) => /touch/.test(v)) ? "وباللمس على مقاس الجوال" : "", ...(f.aircraft ? reactAr(f) : [])].filter(Boolean) : [];
      const fly = ro ? yes(k.air, true) : f.ok ? `نعم${more.length ? `، ${more.join("، ")}` : ""}` : `لا: <bdi>${factTxt(f.why)}</bdi>`;
      L.push(`| ${cell(name)} | ${cell(fn(c.fn_ar))} | ${cell(yes(k.cockpit, false))} | ${cell(fly)} | ${cell(sourceAr(c.src))} |`);
    }
    L.push("");
  } return L; };
  L.push(...areaTables("##"));
  const nameOf = (c) => `${bdiLatin(factTxt(c.name_ar))}<br><bdi>${factTxt(c.name_en)}</bdi>`;
  const confirmLead = `${unc.length} عنصراً المصدر لا يذكر وظيفتهم كاملة، فطُبّقت أقرب وظيفة منطقية، وكلها تشتغل بهذه الوظيفة بالقمرة${unc.every((c) => c.type === "display" || FL[c.id].ok) ? " وعلى صفحة الطيران" : ""}.`;
  L.push("## أزرار تحتاج تأكيد", "");
  L.push(`${confirmLead} السبب لكل واحد:`, "");
  L.push("| الاسم | لماذا يحتاج تأكيد |", "|---|---|");
  for (const c of unc) L.push(`| ${cell(nameOf(c))} | ${cell(fn(c.confirm_why_ar))} |`);
  L.push("");
  // the blocks of the final report: the same rows and words; its confirmation list also says the function that was chosen
  const report = {
    "controls-counts": countRows,
    "controls-table": areaTables("###"),
    "controls-confirm": [`${confirmLead} لكل واحد: الوظيفة التي اخترناها، ولماذا تحتاج تأكيداً.`, "",
      "| الاسم | الوظيفة التي اخترناها | لماذا يحتاج تأكيد |", "|---|---|---|",
      ...unc.map((c) => `| ${cell(nameOf(c))} | ${cell(fn(c.fn_ar))} | ${cell(fn(c.confirm_why_ar))} |`)],
  };
  return { text: L.join("\n"), report, counts: { total: rows.length, operable: op.length, cockpit: okC.length, air: okA.length, flight: okF.length, confirm: unc.length, partly: partly.length } };
}

// docs/flight-report.md with its blocks written anew; everything outside the markers stays as it is
export function fillReport(cur, report = buildTable().report) {
  let out = cur;
  for (const [name, lines] of Object.entries(report)) {
    const open = `<!-- gen:${name} -->`, close = `<!-- /gen:${name} -->`, a = out.indexOf(open), b = out.indexOf(close);
    if (a < 0 || b < a || out.indexOf(open, a + 1) >= 0 || out.indexOf(close, b + 1) >= 0) throw new Error(`${REPORT_FILE}: the markers ${open} and ${close} must stand in it once, in this order`);
    out = `${out.slice(0, a + open.length)}\n\n${lines.join("\n").trim()}\n\n${out.slice(b)}`;
  }
  return out;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1]);
if (isMain) {
  const { text, report, counts } = buildTable(), read = (f) => fs.existsSync(ROOT + f) ? fs.readFileSync(ROOT + f, "utf8") : "";
  const files = [[OUT_FILE, text], [REPORT_FILE, fillReport(read(REPORT_FILE), report)]];
  if (process.argv.includes("--check")) {
    const stale = files.filter(([f, t]) => read(f) !== t).map(([f]) => f);
    if (stale.length) { console.error(`${stale.join(" and ")}: stale, run node tools/flight/controls_table.mjs`); process.exit(1); }
    console.log(`${OUT_FILE} and ${REPORT_FILE}: up to date`, JSON.stringify(counts));
  } else {
    for (const [f, t] of files) fs.writeFileSync(ROOT + f, t);
    console.log(`${OUT_FILE} and ${REPORT_FILE}:`, JSON.stringify(counts));
  }
}
