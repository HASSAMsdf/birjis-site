// node --test tests/sim/ : the pure parts of site/v2/flight/ui.js (state in words, the card's HTML, {{fact:key}}, which big control
// the sheet gives each element), against the real sim/systems.js. No DOM.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";
import { esc, factTxt, sheetKind, stateOf, stateHTML, stateText, cardHTML, softkeyLabel, posWord, springs } from "../../site/v2/flight/ui.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const read = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const P = makeParams(read("data/c172s-training-values.json"));
const CONTROLS = read("data/cockpit-controls.json");
const ROWS = CONTROLS.controls;
const C = Object.fromEntries(ROWS.map((c) => [c.id, c]));
const HS = Object.fromEntries(read("content/c172/cockpit.json").hotspots.map((h) => [h.id, h]));
const FACTS = Object.fromEntries(read("content/facts/c172s.json").map((f) => [f.key, { value: f.value, unit: f.unit, status: f.status }]));
const make = (variant = "2017-2022") => createSystems(P, { controls: CONTROLS, variant, seed: 1, start: "cold" });
const parts = (id, sys) => stateOf(C[id], sys);
const has = (ps, ar, latin) => ps.some((p) => p.ar === ar && (latin === undefined || p.latin === latin));

test("esc escapes the five HTML characters", () => {
  assert.equal(esc(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  assert.equal(esc(null), "");
});

test("factTxt: a verified fact shows value and unit, a fact under review «قيد التحقق», an unknown key «؟», text escaped", () => {
  const F = { "a.b": { value: 25, unit: "A", status: "verified" }, "d.e": { value: 30, unit: "°", status: "verified" }, "r.v": { value: 1, unit: "x", status: "needs_review" } };
  assert.equal(factTxt("I {{fact:a.b}} <x>", F), 'I <bdi class="fact">25 A</bdi> &lt;x&gt;');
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
  assert.ok(has(parts("beacon", sys), "لا كهرباء على الناقل"));
  sys.set("master_bat", "ON");
  sys.step(0.1);
  assert.ok(!has(parts("beacon", sys), "لا كهرباء على الناقل"));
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
  assert.deepEqual(parts("com_vol", sys), [{ ar: "مضبوط على", latin: `${Math.round(C.com_vol.default * 100)}%` }]);
});

test("encoders show the value they drive, and say when they have no power", () => {
  const sys = make();
  const baro = parts("baro", sys);
  assert.ok(has(baro, "ضبط الضغط", `${P.v("sys.baro_default_inhg").toFixed(2)} inHg`));
  assert.ok(has(baro, "لا كهرباء: لا يستجيب الآن"), "the PFD is off in a cold aircraft");
  const [comA, comS] = P.v("sys.com_default_mhz");
  const com = parts("com_outer", sys);
  assert.ok(has(com, "الفعّال", `COM ${comA.toFixed(3)}`));
  assert.ok(has(com, "الاحتياطي", comS.toFixed(3)));
  assert.ok(!has(parts("sb_alt_baro", sys), "لا كهرباء: لا يستجيب الآن"), "the mechanical standby altimeter needs no power");
  sys.set("master_bat", "ON");
  sys.set("avn_bus1", "ON");
  sys.step(0.1);
  sys.turn("com_outer", 1);
  assert.ok(has(parts("com_outer", sys), "الاحتياطي", (comS + 1).toFixed(3)));
  assert.ok(!has(parts("com_outer", sys), "لا كهرباء: لا يستجيب الآن"));
  assert.ok(has(parts("hdg", sys), "مؤشر الاتجاه"));
  assert.ok(has(parts("fms_outer", sys), "عدد النقرات", "0"), "an encoder that drives nothing yet shows its clicks");
});

test("lever with detents: the lever and the flaps now; yoke and pedals per axis", () => {
  const sys = make();
  assert.deepEqual(parts("flaps", sys).slice(0, 2), [{ ar: "الذراع على", latin: "0°" }, { ar: "القلابات الآن", latin: "0°" }]);
  sys.set("flaps", 10);
  assert.ok(has(parts("flaps", sys), "الذراع على", "10°"));
  assert.ok(has(parts("flaps", sys), "لا كهرباء: القلابات لا تتحرك"));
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
  assert.ok(has(parts("pfd", sys), "مطفأة: لا كهرباء"));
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
  assert.match(html, /<h3 class="fl-card-t">المفتاح الرئيسي: البطارية \(BAT\)<\/h3>/);
  assert.match(html, /<p class="fl-en" dir="ltr" lang="en">MASTER switch, BAT side<\/p>/);
  assert.match(html, /مطفأ <bdi dir="ltr">OFF<\/bdi>/);
  assert.match(html, /<details class="fl-read" open><summary>اقرأ عنه: المفتاح الرئيسي \(ALT\/BAT\)<\/summary>/, "no fn_ar: the description opens by itself");
  assert.doesNotMatch(html, /data-control/);
  const withFn = cardHTML({ ...C.master_bat, fn_ar: "يصل البطارية <b>" }, { hotspot: HS.master_switch, sys, facts: FACTS, control: true });
  assert.match(withFn, /ماذا يفعل:<\/span> يصل البطارية &lt;b&gt;/);
  assert.match(withFn, /<details class="fl-read"><summary>/);
  assert.match(withFn, /data-control/);
  // a fact token in a hotspot text is replaced by its verified value (embed.js factTxt), never shown raw
  const lowVolts = cardHTML(C.cb_alt_field, { hotspot: HS.cb_ess_bus, sys, facts: FACTS });
  assert.doesNotMatch(lowVolts, /\{\{fact:/);
  const withTok = Object.values(HS).find((h) => /\{\{fact:/.test(h.desc_ar));
  const anyCtl = ROWS.find((c) => c.hotspot === withTok.id) || C.master_bat;
  assert.doesNotMatch(cardHTML(anyCtl, { hotspot: withTok, sys, facts: FACTS }), /\{\{fact:/);
  const evil = cardHTML({ id: "x", type: "toggle", positions: ["OFF", "ON"], state_key: "elec.bat", default: "OFF", name_ar: `<img src=x onerror=1>`, name_en: `"><script>`, note_ar: "<i>" }, { sys });
  assert.doesNotMatch(evil, /<img|<script|<i>/);
  assert.equal(cardHTML(C.pedals, { hotspot: null, sys }).includes("fl-read"), false, "no hotspot: no «اقرأ عنه»");
});
