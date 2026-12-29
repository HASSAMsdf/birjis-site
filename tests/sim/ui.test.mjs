// node --test tests/sim/ : the pure parts of site/v2/flight/ui.js (state in words, the card's HTML, {{fact:key}}, which big control
// the sheet gives each element), against the real sim/systems.js. No DOM.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { esc, bidi, factTxt, factHTML, sheetKind, stateOf, stateHTML, stateText, cardHTML, softkeyLabel, softkeyNumber, softkeyScreen, posWord, springs, pushOf, pushInfo, isStick, stickMap, needsPower, setAvionics, softkeyAction, tileable, tileLegend, TILE_MIN, zoomList, NO_PWR, NO_PWR_UNIT, NO_PWR_TURN } from "../../site/v2/flight/ui.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const read = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const P = makeParams(read("data/c172s-training-values.json"));
const CONTROLS = read("data/cockpit-controls.json");
const ROWS = CONTROLS.controls;
const C = Object.fromEntries(ROWS.map((c) => [c.id, c]));
const HS = Object.fromEntries(read("content/c172/cockpit.json").hotspots.map((h) => [h.id, h]));
const FACTS = Object.fromEntries(read("content/facts/c172s.json").map((f) => [f.key, { value: f.value, unit: f.unit, status: f.status }]));
const make = (variant = "2017-2022") => createSystems(P, { controls: CONTROLS, variant, seed: 1, start: "cold" });
// the systems with the avionics (as the page runs them), powered up: BAT, ALT, both AVN buses, the boot, ENT on the MFD
const AV = read("data/avionics.json"), WORLD = read("data/world.json");
function poweredAv(variant = "2023+") {
  const s = createSystems(P, { controls: CONTROLS, variant, seed: 1, start: "cold", avionics: AV, world: WORLD });
  for (const id of ["master_bat", "master_alt", "avn_bus1", "avn_bus2"]) s.set(id, "ON");
  for (let i = 0; i < 120 * 40; i++) s.step(1 / 120);
  s.press("mfd_ent"); s.release("mfd_ent");
  for (let i = 0; i < 12; i++) s.step(1 / 120);
  return s;
}
const push = (s, id) => { s.press(id); s.release(id); s.step(1 / 120); };
const parts = (id, sys) => stateOf(C[id], sys);
const has = (ps, ar, latin) => ps.some((p) => p.ar === ar && (latin === undefined || p.latin === latin));
// «لا يستجيب الآن: الكهرباء مقطوعة» (no unit named) or «… مقطوعة عن» + the unit (step L1c: not «لا كهرباء», read «لاكهرباء»)
const noPwr = (ps) => ps.some((p) => p.ar === NO_PWR || p.ar === NO_PWR_UNIT);

test("esc escapes the five HTML characters", () => {
  assert.equal(esc(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  assert.equal(esc(null), "");
});

test("bidi: each Latin run of an Arabic text in its own <bdi>, with the brackets that enclose it whole, short ones never split; escaped (step L1c)", () => {
  assert.equal(bidi("قواطع ناقل الإلكترونيات 2 (AVN BUS 2)"), 'قواطع ناقل الإلكترونيات 2 <bdi class="fl-nw">(AVN BUS 2)</bdi>', "the bracket after a Latin run at the end stays with it");
  assert.equal(bidi("أين: زر فصل الطيار الآلي والتريم (A/P TRIM DISC)؟"), 'أين: زر فصل الطيار الآلي والتريم <bdi class="fl-nw">(A/P TRIM DISC)</bdi>؟');
  assert.equal(bidi("زر AP/TRIM DISC المضغوط"), 'زر <bdi class="fl-nw">AP/TRIM DISC</bdi> المضغوط');
  assert.equal(bidi("(قبل) X و(Y"), '(قبل) <bdi class="fl-nw">X</bdi> و(<bdi class="fl-nw">Y</bdi>', "only brackets that enclose a Latin run whole go in");
  const long = "Cabin power outlet and auxiliary audio jack";
  assert.equal(bidi(`نص ${long}`), `نص <bdi>${long}</bdi>`, "a long run may wrap");
  assert.equal(bidi('<img src="x"> ب'), '&lt;<bdi class="fl-nw">img src</bdi>=&quot;<bdi class="fl-nw">x</bdi>&quot;&gt; ب');
  assert.equal(bidi("نص عربي فقط 12"), "نص عربي فقط 12");
  assert.equal(bidi(null), "");
});

test("factTxt: a verified fact shows value and unit, a fact under review «قيد التحقق», an unknown key «؟», text escaped", () => {
  const F = { "a.b": { value: 25, unit: "A", status: "verified" }, "d.e": { value: 30, unit: "°", status: "verified" }, "r.v": { value: 1, unit: "x", status: "needs_review" } };
  assert.equal(factTxt("أ {{fact:a.b}} <س>", F), 'أ <bdi class="fact">25 A</bdi> &lt;س&gt;');
  assert.equal(factTxt("{{fact:d.e}}", F), '<bdi class="fact">30°</bdi>');
  assert.match(factTxt("{{fact:r.v}}", F), /قيد التحقق/);
  assert.doesNotMatch(factTxt("{{fact:r.v}}", F), /\b1\b/);
  assert.equal(factTxt("{{fact:no.such}}", F), "؟");
});

test("every operable element gets a real big control in the sheet; displays only a state line", () => {
  const want = { master_bat: "positions", ignition: "positions", stby_batt: "positions", fuel_selector: "positions", throttle: "slider", mixture: "slider",
    trim: "slider", com_vol: "slider", baro: "encoder", hdg: "encoder", fms_inner: "encoder", flaps: "detents", yoke: "pad", pedals: "pad",
    softkey_1: "press", aud_com1: "press", ptt: "press", afcs_ap: "press", pfd: "display", eis: "display" };
  for (const [id, k] of Object.entries(want)) assert.equal(sheetKind(C[id]), k, id);
  for (const c of ROWS) if (c.type !== "display") assert.notEqual(sheetKind(c), "display", `${c.id} has no control`);
  assert.deepEqual(springs(C.ignition), ["START"]);
  assert.deepEqual(springs(C.stby_batt), ["TEST"]);
  assert.deepEqual(springs(C.elt), ["RESET"]);
});

test("toggle: Arabic word and Latin position, live", () => {
  const sys = make();
  assert.deepEqual(parts("master_bat", sys), [{ ar: "مطفأ", latin: "OFF" }]);
  sys.set("master_bat", "ON");
  assert.deepEqual(parts("master_bat", sys), [{ ar: "مشغّل", latin: "ON" }]);
  assert.ok(has(parts("fuel_shutoff", sys), "مفتوح", "ON"));
  assert.ok(has(parts("cb_alt_field", sys), "مدفوع: الدائرة موصولة", "IN"));
  assert.ok(has(parts("parking_brake", sys), "مشدودة", "SET"));
  assert.equal(posWord(C.fuel_selector, "BOTH"), "الخزانان");
});

test("a switched load that is ON without power says so", () => {
  const sys = make();
  sys.set("beacon", "ON");
  assert.ok(has(parts("beacon", sys), "مشغّل", "ON"));
  assert.ok(has(parts("beacon", sys), "الكهرباء مقطوعة عن الناقل"));
  sys.set("master_bat", "ON");
  sys.step(0.1);
  assert.ok(!has(parts("beacon", sys), "الكهرباء مقطوعة عن الناقل"));
});

test("rotary with a spring: START then release goes back to BOTH", () => {
  const sys = make();
  assert.ok(has(parts("ignition", sys), "مطفأ", "OFF"));
  sys.set("ignition", "START");
  assert.ok(has(parts("ignition", sys), "تدوير المحرك", "START"));
  sys.release("ignition");
  assert.ok(has(parts("ignition", sys), "المغنيطان", "BOTH"));
});

test("knobs: throttle and mixture in words and percent, trim signed", () => {
  const sys = make();
  assert.deepEqual(parts("throttle", sys), [{ ar: "مسحوب كله: خمول", latin: "0%" }]);
  sys.set("throttle", 0.45);
  assert.deepEqual(parts("throttle", sys), [{ ar: "مفتوح", latin: "45%" }]);
  assert.deepEqual(parts("mixture", sys), [{ ar: "مسحوب كله: قطع الوقود", latin: "IDLE CUTOFF" }]);
  sys.set("mixture", 1);
  assert.deepEqual(parts("mixture", sys), [{ ar: "مدفوع كله: غني كاملاً", latin: "FULL RICH" }]);
  sys.set("trim", 0.2);
  assert.deepEqual(parts("trim", sys), [{ ar: "المقدمة لفوق", latin: "+20%" }]);
  sys.set("trim", -0.5);
  assert.deepEqual(parts("trim", sys), [{ ar: "المقدمة لتحت", latin: "-50%" }]);
  // a radio's volume knob is a radio's knob: cold, its display (the PFD) has no power (decision ق50)
  assert.deepEqual(parts("com_vol", sys), [{ ar: "مضبوط على", latin: `${Math.round(C.com_vol.default * 100)}%` }, { ar: NO_PWR_UNIT, latin: "PFD" }]);
});

test("encoders show the value they drive, and say when they have no power", () => {
  const sys = make();
  const baro = parts("baro", sys);
  assert.ok(has(baro, "ضبط الضغط", `${P.v("sys.baro_default_inhg").toFixed(2)} inHg`));
  assert.ok(noPwr(baro), "the PFD is off in a cold aircraft");
  const [comA, comS] = P.v("sys.com_default_mhz");
  const com = parts("com_outer", sys);
  assert.ok(has(com, "الفعّال", `COM ${comA.toFixed(3)}`));
  assert.ok(has(com, "الاحتياطي", comS.toFixed(3)));
  assert.ok(!noPwr(parts("sb_alt_baro", sys)), "the mechanical standby altimeter needs no power");
  sys.set("master_bat", "ON");
  sys.set("avn_bus1", "ON");
  sys.step(0.1);
  sys.turn("com_outer", 1);
  assert.ok(has(parts("com_outer", sys), "الاحتياطي", (comS + 1).toFixed(3)));
  assert.ok(!noPwr(parts("com_outer", sys)));
  assert.ok(has(parts("hdg", sys), "مؤشر الاتجاه"));
  assert.ok(has(parts("fms_outer", sys), "عدد النقرات", "0"), "an encoder that drives nothing yet shows its clicks");
});

test("lever with detents: the lever and the flaps now; yoke and pedals per axis", () => {
  const sys = make();
  assert.deepEqual(parts("flaps", sys).slice(0, 2), [{ ar: "الذراع على", latin: "0°" }, { ar: "القلابات الآن", latin: "0°" }]);
  sys.set("flaps", 10);
  assert.ok(has(parts("flaps", sys), "الذراع على", "10°"));
  assert.ok(has(parts("flaps", sys), "القلابات لا تتحرك: الكهرباء مقطوعة عن محركها"));
  sys.set("yoke", [0.25, -0.5]);
  assert.deepEqual(parts("yoke", sys), [{ ar: "الميل الطولي", latin: "+25%" }, { ar: "الميلان", latin: "-50%" }]);
  sys.set("pedals", [0.1, 1, 0]);
  assert.deepEqual(parts("pedals", sys), [{ ar: "الدفّة", latin: "+10%" }, { ar: "الفرامل اليسرى", latin: "100%" }, { ar: "الفرامل اليمنى", latin: "0%" }]);
});

test("momentary keys: «اضغط», the softkey's dynamic label, the audio COM keys and the keys' driven state", () => {
  const sys = make();
  const sk = parts("softkey_3", sys);
  assert.ok(has(sk, "اضغط"));
  assert.ok(has(sk, "مفتاح شاشة", "3"));
  const fake = { sw: {}, out: { avionics: { softkeys: { pfd: ["", "", "XPDR"] } } } };
  assert.equal(softkeyLabel(3, fake), "XPDR");
  assert.equal(softkeyLabel(1, fake), null);
  assert.ok(has(stateOf(C.softkey_3, fake), "اسمه على الشاشة الآن", "XPDR"));
  assert.ok(has(parts("aud_com1", sys), "مختار للإرسال", "COM1"));
  assert.ok(has(parts("aud_com2", sys), "اضغطه لاختياره للإرسال", "COM2"));
  sys.press("aud_com2");
  assert.ok(has(parts("aud_com2", sys), "مختار للإرسال", "COM2"));
  assert.ok(has(parts("afcs_ap", sys), "الطيار الآلي لا يعمل"));
  assert.ok(has(parts("ptt", sys), "لا يرسل"));
});

test("displays: power in words, the hour meter reading", () => {
  const sys = make();
  assert.ok(has(parts("pfd", sys), "مطفأة: الكهرباء مقطوعة"));
  sys.set("master_bat", "ON");
  sys.step(0.1);
  assert.ok(has(parts("pfd", sys), "تعمل"));
  assert.ok(has(parts("hour_meter", sys), "القراءة", `${P.v("sys.hobbs_start_h").toFixed(1)} h`));
  assert.deepEqual(parts("magnetic_compass", sys), []);
});

test("no state, card or sheet text ever says «مبسّط»", () => {
  for (const variant of ["2017-2022", "2023+"]) {
    const sys = make(variant);
    for (const c of ROWS) {
      const html = cardHTML(c, { hotspot: HS[c.hotspot] || null, sys, facts: FACTS, control: true });
      assert.doesNotMatch(html, /مبسّط|مبسط/, c.id);
      assert.doesNotMatch(stateText(stateOf(c, sys)), /مبسّط|مبسط/, c.id);
    }
  }
});

test("stateHTML puts Latin inside <bdi dir=ltr> and escapes", () => {
  assert.equal(stateHTML([{ ar: "أ<", latin: "ON" }, { ar: "ب", latin: "" }]), 'أ&lt; <bdi dir="ltr">ON</bdi> · ب');
  assert.equal(stateText([{ ar: "أ", latin: "ON" }, { ar: "ب", latin: "" }]), "أ ON، ب");
});

test("card: names (English dir=ltr), live state, fn_ar first when present, «اقرأ عنه» with facts, every text escaped", () => {
  const sys = make();
  const { fn_ar, ...noFn } = C.master_bat;
  assert.ok(fn_ar, "every row of the file has fn_ar");
  const html = cardHTML(noFn, { hotspot: HS.master_switch, sys, facts: FACTS });
  assert.match(html, /<h3 class="fl-card-t">المفتاح الرئيسي: البطارية <bdi class="fl-nw">\(BAT\)<\/bdi><\/h3>/, "a Latin name in its own <bdi>, with its brackets");
  assert.match(html, /<p class="fl-en" dir="ltr" lang="en">MASTER switch, BAT side<\/p>/);
  assert.match(html, /مطفأ <bdi dir="ltr">OFF<\/bdi>/);
  assert.match(html, /<details class="fl-read" open><summary><span>اقرأ عنه: المفتاح الرئيسي <bdi class="fl-nw">\(ALT\/BAT\)<\/bdi><\/span><\/summary>/, "no fn_ar: the description opens by itself; one span, as the summary is a flex box");
  assert.doesNotMatch(html, /data-control/);
  const withFn = cardHTML({ ...C.master_bat, fn_ar: "يصل البطارية <ب>" }, { hotspot: HS.master_switch, sys, facts: FACTS, control: true });
  assert.match(withFn, /ماذا يفعل:<\/span> يصل البطارية &lt;ب&gt;/);
  assert.match(withFn, /<details class="fl-read"><summary>/);
  assert.match(withFn, /data-control/);
  // its class is its own: .fl-ctl is the flight controls' overlay (controls.js), which made the button absolute and click-through (L1c)
  assert.doesNotMatch(withFn, /class="[^"]*\bfl-ctl\b/);
  // a fact token in a hotspot text is replaced by its verified value (embed.js factTxt), never shown raw
  const lowVolts = cardHTML(C.cb_alt_field, { hotspot: HS.cb_ess_bus, sys, facts: FACTS });
  assert.doesNotMatch(lowVolts, /\{\{fact:/);
  const withTok = Object.values(HS).find((h) => /\{\{fact:/.test(h.desc_ar));
  const anyCtl = ROWS.find((c) => c.hotspot === withTok.id) || C.master_bat;
  assert.doesNotMatch(cardHTML(anyCtl, { hotspot: withTok, sys, facts: FACTS }), /\{\{fact:/);
  const evil = cardHTML({ id: "x", type: "toggle", positions: ["OFF", "ON"], state_key: "elec.bat", default: "OFF", name_ar: `<img src=x onerror=1>`, name_en: `"><script>`, note_ar: "<i>" }, { sys });
  assert.doesNotMatch(evil, /<img|<script|<i>/);
  assert.equal(cardHTML(C.pedals, { hotspot: null, sys }).includes("fl-read"), false, "no hotspot: no «اقرأ عنه»");
  // «اقرأ عنه» always names what it opens, also when the hotspot's name is the card's own (the PTT, the fuel selector: a bare
  // «اقرأ عنه» before step L1c)
  for (const c of ROWS) {
    const h = HS[c.hotspot];
    if (!h || !h.name_ar) continue;
    const sum = /<summary><span>(.*?)<\/span><\/summary>/.exec(cardHTML(c, { hotspot: h, sys, facts: FACTS }));
    assert.ok(sum && sum[1].startsWith("اقرأ عنه: ") && sum[1].length > "اقرأ عنه: ".length, `${c.id}: ${sum && sum[1]}`);
  }
});

// ---- step B1: the {{v:id}} tokens of the controls file and the rows added with it
const V_TOK = /\{\{v:([^}\[]+)(?:\[(\d+)\])?\}\}/g;
test("{{v:id}}: value and unit inside <bdi dir=ltr> in Western digits; the unit once when the text names it or a list follows", () => {
  assert.equal(factTxt("أ {{v:av.com_emergency_mhz}} ب", {}, P), `أ <bdi class="fact" dir="ltr">${P.v("av.com_emergency_mhz")} MHz</bdi> ب`);
  assert.equal(factTxt("({{v:afcs.alt_sel_outer_ft}} قدم)", {}, P), '(<bdi class="fact" dir="ltr">1,000</bdi> قدم)', "the text names the unit: value only");
  assert.equal(factTxt("{{v:flaps.positions[1]}} و{{v:flaps.positions[2]}} درجة، {{v:flaps.positions[3]}}", {}, P),
    `<bdi class="fact" dir="ltr">${P.v("flaps.positions")[1]}</bdi> و<bdi class="fact" dir="ltr">${P.v("flaps.positions")[2]}</bdi> درجة، <bdi class="fact" dir="ltr">${P.v("flaps.positions")[3]}°</bdi>`);
  assert.equal(factTxt("{{v:av.knob_box_s}} s", {}, P), `<bdi class="fact" dir="ltr">${P.v("av.knob_box_s")}</bdi> s`);
  assert.equal(factTxt("{{v:av.knob_box_s}} since", {}, P), `<bdi class="fact" dir="ltr">${P.v("av.knob_box_s")} s</bdi> since`, "a Latin word that only starts like the unit is not the unit");
  // factHTML (cards, sheets, modes): the same, and each Latin run of the text in its own <bdi> (step L1c)
  assert.equal(factHTML("{{v:av.knob_box_s}} since", {}, P), `<bdi class="fact" dir="ltr">${P.v("av.knob_box_s")} s</bdi> <bdi class="fl-nw">since</bdi>`);
  assert.equal(factHTML("مقبض الـPFD ({{v:afcs.alt_sel_outer_ft}} قدم) <ب>", {}, P), 'مقبض الـ<bdi class="fl-nw">PFD</bdi> (<bdi class="fact" dir="ltr">1,000</bdi> قدم) &lt;ب&gt;');
  assert.equal(factHTML("أ {{v:av.com_emergency_mhz}} ب", {}, P), factTxt("أ {{v:av.com_emergency_mhz}} ب", {}, P), "Arabic only: the two agree");
  // the raw values file works as well as P; no values, an unknown id or an array without index: «؟», never the raw token
  assert.equal(factTxt("{{v:av.com_emergency_mhz}}", {}, read("data/c172s-training-values.json")), factTxt("{{v:av.com_emergency_mhz}}", {}, P));
  assert.equal(factTxt("{{v:av.com_emergency_mhz}}", {}), "؟");
  assert.equal(factTxt("{{v:no.such}} {{v:flaps.positions}} {{v:flaps.positions[99]}}", {}, P), "؟ ؟ ؟");
  assert.equal(factTxt("<ب>{{v:elec.outlet_v}}</ب>", {}, P), '&lt;ب&gt;<bdi class="fact" dir="ltr">12 V</bdi>&lt;/ب&gt;');
});

test("every card with the values shows each {{v:id}} as its number in a <bdi>, never a raw token or «؟»", () => {
  const sys = make();
  let n = 0;
  for (const c of ROWS) {
    const html = cardHTML(c, { hotspot: HS[c.hotspot] || null, sys, facts: FACTS, values: P });
    assert.doesNotMatch(html, /\{\{v:/, c.id);
    for (const k of ["fn_ar", "note_ar"]) for (const m of String(c[k] || "").matchAll(V_TOK)) {
      const x = m[2] === undefined ? P.v(m[1]) : P.v(m[1])[Number(m[2])];
      const shown = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(x);
      assert.match(html, new RegExp(`<bdi class="fact" dir="ltr">${shown.replace(/[.]/g, "\\.")}( [^<]+|°)?</bdi>`), `${c.id}.${k}: ${m[0]}`);
      n++;
    }
    if (/\{\{v:/.test(c.fn_ar || "")) assert.doesNotMatch(html.split('class="fl-fn"')[1].split("</p>")[0], /؟/, `${c.id}: a token did not resolve`);
  }
  assert.ok(n >= 10, `tokens checked: ${n}`);
  const noVals = cardHTML(C.com_ff, { sys });
  assert.doesNotMatch(noVals, /\{\{v:/, "no values: never the raw token");
});

test("the rows added in step B1: words for their positions, MFD softkeys, power they need, the dimmer's automatic end", () => {
  const sys = make();
  assert.equal(posWord(C.elt, "AUTO"), "تلقائي: يرسل إذا اصطدمت الطائرة");
  assert.ok(has(parts("elt", sys), "تلقائي: يرسل إذا اصطدمت الطائرة", "AUTO"), "the ELT starts on AUTO");
  for (const id of ["met_trim_a", "met_trim_b"]) {
    assert.equal(sheetKind(C[id]), "positions", id);
    assert.deepEqual(springs(C[id]).sort(), ["NOSE DN", "NOSE UP"], id);
    assert.ok(has(parts(id, sys), "متروك في الوسط", "OFF"), id);
    assert.ok(posWord(C[id], "NOSE UP") && posWord(C[id], "NOSE DN"), id);
  }
  for (const id of ["cws", "ptt_left", "aud_play", "afcs_bc", "mfd_menu", "mfd_softkey_4"]) assert.equal(sheetKind(C[id]), "press", id);
  assert.equal(softkeyNumber(C.mfd_softkey_4), 4);
  assert.equal(softkeyScreen(C.mfd_softkey_4), "mfd");
  assert.equal(softkeyScreen(C.softkey_4), "pfd");
  assert.ok(has(parts("mfd_softkey_4", sys), "مفتاح شاشة", "MFD 4"));
  const fake = { sw: {}, out: { avionics: { softkeys: { pfd: ["", "", "", "PFD"], mfd: ["", "", "", "TERRAIN"] } } } };
  assert.equal(softkeyLabel(4, fake, "mfd"), "TERRAIN");
  assert.ok(has(stateOf(C.mfd_softkey_4, fake), "اسمه على الشاشة الآن", "TERRAIN"));
  assert.ok(has(stateOf(C.softkey_4, fake), "اسمه على الشاشة الآن", "PFD"));
  // cold and dark: the MFD keys, the left PTT, CWS and the PLAY key have no power to act
  for (const id of ["mfd_menu", "mfd_softkey_4", "ptt_left", "cws", "aud_play", "afcs_bc", "alt_sel_outer"]) assert.ok(noPwr(parts(id, sys)), id);
  sys.set("master_bat", "ON"); sys.set("avn_bus1", "ON"); sys.set("avn_bus2", "ON"); sys.step(0.1);
  for (const id of ["mfd_menu", "ptt_left", "aud_play", "cws"]) assert.ok(!noPwr(parts(id, sys)), id);
  // the display dimmer at its automatic end, then turned up
  assert.ok(has(parts("dim_displays", sys), "على أوله: الشاشات تضبط إضاءتها بنفسها", "OFF"));
  sys.set("dim_displays", 0.5);
  assert.ok(has(parts("dim_displays", sys), "مضبوط على", "50%"));
  // the new breakers speak like the old ones
  sys.set("cb_avn2_mfd", "OUT");
  assert.ok(has(parts("cb_avn2_mfd", sys), "مسحوب: الدائرة مفصولة", "OUT"));
});

test("knob pushes: every knob with positions.push says what its push does, in Arabic with its Latin legend, and its live state", () => {
  const s = poweredAv();
  const knobs = ROWS.filter((c) => pushOf(c));
  assert.ok(knobs.length >= 15, `${knobs.length} knobs with a push`);
  for (const c of knobs) {
    const p = pushInfo(c, s);
    assert.ok(p && p.kind === pushOf(c) && /[\u0600-\u06FF]/.test(p.ar) && !/[\u0600-\u06FF]/.test(p.latin), `${c.id}: ${JSON.stringify(p)}`);
    assert.ok(p.latin, `${c.id}: a Latin legend`);
  }
  assert.equal(pushInfo(C.throttle, s), null, "no push, no push button");
  // PAN on the MFD joystick: off, on after a push, off after another
  assert.equal(pushInfo(C.mfd_joystick, s).on, false);
  push(s, "mfd_joystick");
  assert.equal(pushInfo(C.mfd_joystick, s).on, true);
  assert.ok(has(stateOf(C.mfd_joystick, s), "تحريك الخريطة مفعّل", "PAN"));
  push(s, "mfd_joystick");
  assert.equal(pushInfo(C.mfd_joystick, s).on, false);
  assert.ok(has(stateOf(C.mfd_joystick, s), "تحريك الخريطة مطفأ", "PAN"), "said when it is off too: the state line keeps its length");
  // the PFD joystick moves the inset map: with the inset off its push says so
  const pj = pushInfo(C.joystick, s);
  assert.ok(pj.on === false && /INSET/.test(pj.hint), JSON.stringify(pj));
  // squelch and ident name the boxed radio and follow it
  const sq0 = pushInfo(C.com_vol, s);
  assert.ok(sq0.on === false && /SQ COM1/.test(sq0.latin), JSON.stringify(sq0));
  push(s, "com_vol");
  assert.equal(pushInfo(C.com_vol, s).on, true, "squelch off after a push");
  const id0 = pushInfo(C.nav_vol, s);
  assert.ok(id0.on === false && /ID NAV1/.test(id0.latin), JSON.stringify(id0));
  push(s, "nav_vol");
  assert.equal(pushInfo(C.nav_vol, s).on, true);
  // the tune box moves COM1 -> COM2 on the inner COM knob's push
  assert.ok(/COM1/.test(pushInfo(C.com_inner, s).hint));
  push(s, "com_inner");
  assert.ok(/COM2/.test(pushInfo(C.com_inner, s).hint), pushInfo(C.com_inner, s).hint);
  assert.ok(/SQ COM2/.test(pushInfo(C.com_vol, s).latin), "the squelch push now names COM2");
  // HDG and CRS: sync, with what they sync to
  for (const id of ["pfd_hdg", "hdg", "crs", "mfd_crs"]) { const p = pushInfo(C[id], s); assert.ok(p.kind === "sync" && p.latin === "SYNC" && p.hint, id); }
});

test("the map joystick: range in NM, PAN, and a pan move only while PAN is on", () => {
  const s = poweredAv();
  assert.ok(isStick(C.mfd_joystick) && isStick(C.joystick) && !isStick(C.fms_inner));
  const m0 = stickMap(C.mfd_joystick, s);
  assert.ok(m0 && Number.isFinite(m0.range_nm) && m0.pan === false && m0.on === true, JSON.stringify(m0));
  assert.ok(has(stateOf(C.mfd_joystick, s), "مدى الخريطة", `${m0.range_nm} NM`));
  s.turn("mfd_joystick", 1); s.step(1 / 120);
  assert.ok(stickMap(C.mfd_joystick, s).range_nm > m0.range_nm, "turned: a bigger range");
  s.turn("mfd_joystick", -1); s.step(1 / 120);
  const p0 = JSON.stringify(stickMap(C.mfd_joystick, s).pointer);
  s.move("mfd_joystick", [2, 0]); s.step(1 / 120);
  assert.equal(JSON.stringify(stickMap(C.mfd_joystick, s).pointer), p0, "no PAN: the move does nothing");
  push(s, "mfd_joystick");
  const a = stickMap(C.mfd_joystick, s).pointer;
  s.move("mfd_joystick", [2, 0]); s.step(1 / 120);
  const b = stickMap(C.mfd_joystick, s).pointer;
  assert.ok(a && b && JSON.stringify(a) !== JSON.stringify(b), `PAN: the pointer moves ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
  // the PFD's joystick: its inset map is off by default
  const pm = stickMap(C.joystick, s);
  assert.ok(pm && pm.on === false && has(stateOf(C.joystick, s), "الخريطة الصغيرة مطفأة"), JSON.stringify(pm));
});

// the merge of the two tracks: the joystick's sheet (B5) follows the page rules of the display review (ق47, ق48)
test("the MFD joystick's sheet says what the joystick does on the page shown: the traffic ring pair, no map, no pointer", () => {
  const s = poweredAv();
  const G = AV.pages.mfd.groups;
  const goto = (id) => {
    s.press("mfd_clr"); for (let i = 0; i < 120 * (P.v("av.clr_hold_s") + 0.1); i++) s.step(1 / 120); s.release("mfd_clr"); s.step(1 / 120);
    const gi = G.findIndex((g) => g.pages.some((p) => p.id === id)), pi = G[gi].pages.findIndex((p) => p.id === id);
    if (gi) { s.turn("mfd_fms_outer", gi); s.step(1 / 120); }
    const at = G[gi].pages.findIndex((p) => p.id === s.out.av.mfd.page.id);
    if (pi !== at) { s.turn("mfd_fms_inner", pi - at); s.step(1 / 120); }
    assert.equal(s.out.av.mfd.page.id, id);
  };
  // the navigation map: the range, a push shows the pointer
  goto("nav_map");
  let m = stickMap(C.mfd_joystick, s);
  assert.ok(m.turns && m.pans && !m.rings_nm && has(stateOf(C.mfd_joystick, s), "مدى الخريطة", `${m.range_nm} NM`), JSON.stringify(m));
  assert.equal(pushInfo(C.mfd_joystick, s).hint, "");
  // the traffic map: the readout is the ring pair the joystick steps, and it follows a turn (the map range stays)
  goto("traffic_map");
  const r0 = s.out.av.mfd.map.range_nm;
  m = stickMap(C.mfd_joystick, s);
  assert.ok(m.turns && !m.pans && Array.isArray(m.rings_nm), JSON.stringify(m));
  assert.ok(has(stateOf(C.mfd_joystick, s), "حلقتا صفحة الحركة الجوية", `${m.rings_nm[0]}/${m.rings_nm[1]} NM`));
  s.turn("mfd_joystick", 1); s.step(1 / 120);
  const m1 = stickMap(C.mfd_joystick, s);
  assert.ok(m1.rings_nm[1] > m.rings_nm[1] && s.out.av.mfd.map.range_nm === r0, `${JSON.stringify(m.rings_nm)} -> ${JSON.stringify(m1.rings_nm)}`);
  assert.ok(has(stateOf(C.mfd_joystick, s), "حلقتا صفحة الحركة الجوية", `${m1.rings_nm[0]}/${m1.rings_nm[1]} NM`));
  // no pointer on the traffic page: the push button says where it works, and a push does nothing
  assert.ok(/هذه الصفحة بلا مؤشر/.test(pushInfo(C.mfd_joystick, s).hint), pushInfo(C.mfd_joystick, s).hint);
  push(s, "mfd_joystick");
  assert.equal(stickMap(C.mfd_joystick, s).pan, false);
  // a page without a map (AUX GPS status): turning and pushing do nothing, and the sheet says so instead of a range
  goto("gps_status");
  m = stickMap(C.mfd_joystick, s);
  assert.ok(!m.turns && !m.pans, JSON.stringify(m));
  const st = stateOf(C.mfd_joystick, s);
  assert.ok(has(st, "هذه الصفحة بلا خريطة: الدوران والضغط لا يغيّران شيئاً هنا") && !st.some((p) => p.ar === "مدى الخريطة"), JSON.stringify(st));
  assert.ok(/هذه الصفحة بلا مؤشر/.test(pushInfo(C.mfd_joystick, s).hint));
  // the PFD's joystick has no page rule: unchanged
  const pm = stickMap(C.joystick, s);
  assert.ok(pm.turns && pm.pans && !pm.rings_nm, JSON.stringify(pm));
});

test("power per unit: a radio's knobs follow the radio their tune box is on, a mic key its COM, the transponder's softkeys the XPDR", () => {
  setAvionics(AV);
  const s = poweredAv();
  const NO = NO_PWR_UNIT, TURN = NO_PWR_TURN;
  const off = (id) => stateOf(C[id], s).find((p) => p.ar === NO || p.ar === TURN || p.ar === NO_PWR) || null;
  for (const id of ["com_outer", "com_inner", "com_vol", "com_ff", "nav_outer", "nav_inner", "nav_vol", "nav_ff", "ptt", "ptt_left", "hand_mic", "softkey_10"]) {
    if (!C[id]) continue;
    assert.equal(off(id), null, `${id} is powered`);
  }
  // COM2 pulled: COM1 (boxed) still answers; box COM2: the COM knobs say COM2 has no power, the inner one that its push still works
  s.set("cb_avn2_comm2", "OUT"); s.step(1 / 60);
  assert.equal(off("com_outer"), null, "the box is on COM1");
  push(s, "com_inner");
  assert.equal(s.out.radio.tune.com, "COM2");
  assert.deepEqual(off("com_outer"), { ar: NO, latin: "COM2" });
  assert.deepEqual(off("com_vol"), { ar: NO, latin: "COM2" }, "its volume and squelch too");
  assert.deepEqual(off("mfd_com_outer"), { ar: NO, latin: "COM2" }, "the same knob on the MFD");
  assert.deepEqual(off("com_inner"), { ar: TURN, latin: "COM2" });
  assert.equal(needsPower(C.com_inner, s.out).turnOnly, true);
  assert.equal(off("nav_outer"), null, "NAV1 is not COM2");
  push(s, "com_inner"); s.set("cb_avn2_comm2", "IN"); s.step(1 / 60);
  // NAV2 pulled with the box on NAV2
  s.set("cb_avn2_nav2", "OUT"); s.step(1 / 60);
  push(s, "nav_inner");
  assert.equal(s.out.radio.tune.nav, "NAV2");
  assert.deepEqual(off("nav_outer"), { ar: NO, latin: "NAV2" });
  push(s, "nav_inner"); s.set("cb_avn2_nav2", "IN"); s.step(1 / 60);
  assert.equal(off("nav_outer"), null);
  // the mic keys follow the COM selected for transmit: COM1 pulled, MIC on COM1, then COM2
  s.set("cb_ess_comm1", "OUT"); s.step(1 / 60);
  assert.equal(s.out.radio.mic, "COM1");
  for (const id of ["ptt", "ptt_left", "hand_mic"]) assert.deepEqual(off(id), { ar: NO, latin: "COM1" }, id);
  s.set("aud_com2", "COM2"); s.step(1 / 60);
  assert.equal(s.out.radio.mic, "COM2");
  for (const id of ["ptt", "ptt_left", "hand_mic"]) assert.equal(off(id), null, `${id} on COM2`);
  s.set("cb_ess_comm1", "IN"); s.step(1 / 60);
  // the transponder's softkeys: XPDR pulled; the top-level softkeys that are not the transponder's still answer
  s.set("cb_avn2_xpndr", "OUT"); s.step(1 / 60);
  assert.equal(s.out.av.pfd.level, "top");
  const top = [];
  for (let n = 1; n <= 12; n++) { const a = softkeyAction(C[`softkey_${n}`], s.out); top.push(a); if (a && a.startsWith("xpdr:")) assert.deepEqual(off(`softkey_${n}`), { ar: NO, latin: "XPDR" }, `softkey ${n} ${a}`); else assert.equal(off(`softkey_${n}`), null, `softkey ${n} ${a}`); }
  const xi = top.findIndex((a) => a === "goto:XPDR");
  assert.ok(xi >= 0, top.join(","));
  push(s, `softkey_${xi + 1}`);
  assert.equal(s.out.av.pfd.level, "XPDR");
  let xp = 0;
  for (let n = 1; n <= 12; n++) { const a = softkeyAction(C[`softkey_${n}`], s.out); if (a && a.startsWith("xpdr:")) { xp++; assert.deepEqual(off(`softkey_${n}`), { ar: NO, latin: "XPDR" }, `XPDR level softkey ${n} ${a}`); } }
  assert.ok(xp >= 5, `${xp} transponder keys at the XPDR level`);
  s.set("cb_avn2_xpndr", "IN"); s.step(1 / 60);
  for (let n = 1; n <= 12; n++) assert.equal(off(`softkey_${n}`), null, `softkey ${n} powered`);
  // the PFD off: its bezel says PFD
  s.set("cb_ess_pfd", "OUT"); s.set("cb_avn1_pfd", "OUT"); s.step(1 / 60);
  assert.deepEqual(off("softkey_3"), { ar: NO, latin: "PFD" });
  assert.deepEqual(off("com_outer"), { ar: NO, latin: "PFD" });
  assert.equal(off("mfd_com_outer"), null, "the MFD's COM knobs still tune");
  setAvionics(null);
});

test("power of the AFCS keys and CWS (decision ق55): the card says «الكهرباء مقطوعة» exactly when a press does nothing for want of power (sim/afcs.js)", () => {
  setAvionics(AV);
  const NO = NO_PWR_UNIT;
  const ids = ["afcs_ap", "afcs_fd", "afcs_hdg_mode", "afcs_alt", "afcs_vs", "afcs_flc", "afcs_nav", "afcs_apr", "afcs_bc", "afcs_vnv", "afcs_up", "afcs_dn", "ga", "cws"].filter((id) => C[id]);
  assert.ok(ids.length >= 13, ids.join(","));
  const apOf = (s) => { const a = s.out.av.ap; return JSON.stringify({ on: a.on, fd: a.fd, lat: a.lat, vert: a.vert }); };
  const offOf = (s, id) => stateOf(C[id], s).find((p) => p.ar === NO || p.ar === NO_PWR) || null;
  // the keys whose press always changes the AFCS when it has the power (the others need a FD, a nav source or a VNV plan)
  const sure = new Set(["afcs_ap", "afcs_fd", "afcs_hdg_mode", "afcs_alt", "afcs_vs", "afcs_flc", "ga", "cws"]);
  const base = poweredAv(), cold = base.serialize();
  const fresh = (setup) => { const s = base; s.restore(cold); s.step(1 / 120); setup(s); for (let i = 0; i < 12; i++) s.step(1 / 120); return s; };
  const cases = [
    { name: "all powered", setup: () => {}, unit: () => "" },
    { name: "AUTO PILOT breaker out, both displays on", setup: (s) => s.set("cb_avn2_autopilot", "OUT"), unit: (id) => (id === "afcs_ap" ? "AUTO PILOT" : "") },
    { name: "both displays out (AP power on)", setup: (s) => { for (const b of ["cb_ess_pfd", "cb_avn1_pfd", "cb_avn2_mfd"]) s.set(b, "OUT"); }, unit: () => "PFD MFD" },
    { name: "only the PFD on", setup: (s) => s.set("cb_avn2_mfd", "OUT"), unit: () => "" },
    { name: "ADC/AHRS out", setup: (s) => { for (const b of ["cb_ess_adc_ahrs", "cb_avn1_adc_ahrs"]) s.set(b, "OUT"); }, unit: () => "AHRS" },
  ];
  for (const cs of cases) {
    for (const id of ids) {
      const s = fresh(cs.setup);
      assert.equal(s.out.pwr.ap, cs.name.startsWith("AUTO PILOT") ? false : true, `${cs.name}: AP power`);
      const want = cs.unit(id), off = offOf(s, id);
      if (want) assert.deepEqual(off, { ar: NO, latin: want }, `${cs.name}: ${id} says no power (${want})`);
      else assert.equal(off, null, `${cs.name}: ${id} says nothing about power`);
      const before = apOf(s);
      s.press(id); s.step(1 / 120); s.release(id); s.step(1 / 120);
      const after = apOf(s);
      if (want) assert.equal(after, before, `${cs.name}: ${id} without power does nothing`);
      else if (sure.has(id)) assert.notEqual(after, before, `${cs.name}: ${id} with power acts (${before} -> ${after})`);
    }
  }
  // the air data alone (a fake out: the two units share their breakers): the vertical modes need it, the lateral ones do not
  const out = { av: {}, pwr: { pfd: true, mfd: true, ahrs: true, adc: false, ap: true } };
  for (const id of ["afcs_alt", "afcs_vs", "afcs_flc", "afcs_vnv"]) assert.deepEqual(needsPower(C[id], out), { on: false, unit: "ADC" }, id);
  for (const id of ["afcs_ap", "afcs_fd", "afcs_hdg_mode", "afcs_nav", "cws"]) assert.equal(needsPower(C[id], out).on, true, id);
  // without the avionics: the systems' own rule (AP power alone)
  assert.deepEqual(needsPower(C.afcs_fd, { pwr: { pfd: true, mfd: true, ap: false } }), { on: false, unit: "AUTO PILOT" });
  assert.equal(needsPower(C.afcs_fd, { pwr: { pfd: false, mfd: false, ap: true } }).on, true);
  setAvionics(null);
});

test("tiles (decision ق53): the keys and the two-way switches without a spring are tiles; their legend is the Latin one of the key", () => {
  assert.equal(TILE_MIN, 4);
  const T = ROWS.filter((c) => tileable(c)).map((c) => c.id);
  for (const c of ROWS.filter((c) => c.art === "breaker")) assert.ok(T.includes(c.id), `${c.id}: a breaker is a tile`);
  for (const id of ["aud_com1", "aud_com2_rx", "afcs_ap", "afcs_hdg_mode", "softkey_1", "mfd_softkey_12", "com_ff", "ptt", "cws"]) assert.ok(T.includes(id), `${id}: a key is a tile`);
  // a spring position (START, TEST, the MET halves), more than two positions, a knob, a lever: their own section
  for (const id of ["met_trim_a", "met_trim_b", "ignition", "stby_batt", "com_outer", "com_vol", "throttle", "yoke", "fuel_selector"]) assert.ok(!T.includes(id), `${id}: not a tile`);
  const s = poweredAv("2023+");
  assert.equal(tileLegend(C.cb_avn2_xpndr, s), C.cb_avn2_xpndr.label, "a breaker: its label");
  assert.equal(tileLegend(C.aud_com2, s), "COM2", "a mic key: its radio");
  const sk = tileLegend(C.softkey_11, s);
  assert.equal(sk, softkeyLabel(11, s, "pfd"), "a softkey: its live label");
  assert.ok(/^[\x20-\x7E⇄]+$/.test(tileLegend(C.afcs_ap, s)), `an AFCS key: a Latin legend (${tileLegend(C.afcs_ap, s)})`);
  // never the English name as a legend (step L1c: «Cabin power outlet», «Auxiliary audio jack» stood there in bold): the key's
  // printed legend, its twin's on the other bezel, or nothing (the tile then leads with the Arabic name)
  for (const id of T) assert.notEqual(tileLegend(C[id], s), C[id].name_en, `${id}: the English name as a legend`);
  assert.equal(tileLegend(C.mfd_menu, s), tileLegend(C.menu, s), "an MFD key: its PFD twin's legend");
  assert.equal(tileLegend(C.mfd_menu, s), "MENU");
  assert.equal(tileLegend(C.outlet_12v, s), "", "no legend on the real outlet");
});

test("a sheet's zoom buttons (decision ق56): one function, or one button per frame with the ids it shows", () => {
  const f = () => {}, g = () => {};
  assert.deepEqual(zoomList({}), []);
  assert.deepEqual(zoomList({ zoom: f }), [{ label: "كبّر المنطقة", ids: null, fn: f }]);
  assert.deepEqual(zoomList({ zoom: f, zoomLabel: "x" })[0].label, "x");
  const z = zoomList({ zoom: [{ label: "كبّر المنطقة", ids: ["a", "b"], fn: f }, { label: "كبّر مفاتيح مقود الطيار", ids: ["ptt_left"], fn: g }, { label: "no fn" }] });
  assert.equal(z.length, 2, "an entry without a function is dropped");
  assert.deepEqual(z.map((x) => x.ids), [["a", "b"], ["ptt_left"]]);
  assert.equal(z[1].fn, g);
});


// step L1c: «لا» + space + «ك» reads as one word in IBM Plex Sans Arabic (the kaf's stroke closes the gap: «لاكهرباء»). None in
// the texts the flight page shows: its modules (comments aside) and every Arabic text of the controls data
test("no «لا ك» in the flight page's texts (read «لاكهرباء»)", () => {
  const LAK = /\u0644\u0627\s+\u0643/;
  for (const f of ["ui.js", "modes.js", "main.js", "chk_panel.js", "controls.js", "settings.js"]) {
    const src = fs.readFileSync(ROOT + "site/v2/flight/" + f, "utf8").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
    const m = LAK.exec(src);
    assert.equal(m, null, `${f}: …${m ? src.slice(Math.max(0, m.index - 30), m.index + 20) : ""}…`);
  }
  for (const c of ROWS) for (const k of ["name_ar", "fn_ar", "confirm_why_ar", "note_ar"]) if (typeof c[k] === "string") assert.doesNotMatch(c[k], LAK, `${c.id}.${k}`);
});
