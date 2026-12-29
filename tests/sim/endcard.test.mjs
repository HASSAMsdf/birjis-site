// node --test tests/sim/endcard.test.mjs : site/v2/flight/endcard.js (docs/cockpit-restore-contract.md §6, ق264), the card at the end
// of a flight. The landings come from sim/landing.js itself, so what the card reads is what the core writes. «بأمان» only on a landing
// that was safe; every reason of an unsafe one with its measured value and its limit; the buttons and what each carries; the runway
// from above; the logbook's line; numbers in <bdi dir="ltr">; every text with its English (i18n_d.js beside i18n_words.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createLandingWatch, FT_PER_M } from "../../sim/landing.js";
import { crashInfo } from "../../site/v2/flight/freeflight.js";
import { missionName, debriefHTML } from "../../site/v2/flight/mission_view.js";
import { createTranslator, pairsOf } from "../../site/v2/flight/i18n.js";
import { WORDS } from "../../site/v2/flight/i18n_words.js";
import { WORDS as WORDS_D } from "../../site/v2/flight/i18n_d.js";
import { endHTML, landingRows, runwayOf, runwaySVG, bestSinkOf, savedHTML, clockHTML, ADVICE_AR, NOTE_AR } from "../../site/v2/flight/endcard.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const P = makeParams(J("data/c172s-training-values.json")), WORLD = J("data/world.json"), MISSIONS = J("data/missions.json");
const LIM = P.v("limit.sink_fps"), CENTER = P.v("game.landing.center_ft"), [Z0, Z1] = P.v("acs.touchdown_ft"), AIM = WORLD.standards.markings.aiming_start_ft.v;
const rw = WORLD.airports[0].runways[0].ids.at(-1), AP = WORLD.airports[0].ident;

/** the landing the core's own watch gives for a touch `past` ft from the aiming point, `cl` ft from the line, at `sink` ft/s */
function land({ sink = 2, cl = 3, past = 100, off = false, also = [], touches = 1 } = {}) {
  const w = createLandingWatch({ P, world: WORLD, t: 0, onGround: true });
  const td = (t, s) => ({ kind: "touchdown", t, sink_fps: s, rwy: off ? null : rw, airport: off ? null : AP, x_from_thr_m: off ? null : (AIM + past) / FT_PER_M, cl_dev_m: off ? null : cl / FT_PER_M });
  w.update({ t: 10, onGround: false, gs_kt: 60, events: [{ kind: "liftoff", t: 10 }] });
  w.update({ t: 410, onGround: true, gs_kt: 50, events: [td(410, sink)] });
  for (let i = 1; i < touches; i++) { w.update({ t: 410 + i, onGround: false, gs_kt: 45, events: [{ kind: "liftoff", t: 410 + i }] }); w.update({ t: 410.5 + i, onGround: true, gs_kt: 45, events: [td(410.5 + i, sink / 2)] }); }
  if (also.length) w.update({ t: 420, onGround: true, gs_kt: 30, events: also.map((kind) => ({ kind, t: 420 })) });
  for (let t = 430; t < 470; t++) { const L = w.update({ t, onGround: true, gs_kt: 0, events: [] }); if (L) return L; }
  return assert.fail("no landing");
}
const TIMES = { air_s: 400, air_h: 400 / 3600, hobbs_h: 0.2, landings: 2 }, SAVED = { entry: {}, summary: { ok: true }, log: { ok: true } };
const card = (o) => endHTML({ times: TIMES, saved: SAVED, runway: runwayOf(WORLD, o.landing), ...o });
const bare = (h) => h.replace(/<svg[^]*?<\/svg>/g, "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ");
const ends = (h) => [.../<footer[^]*<\/footer>/.exec(h)[0].matchAll(/data-end="(\w+)"/g)].map((m) => m[1]);
const h2 = (h) => bare(/<h2[^]*?<\/h2>/.exec(h)[0]);
const st = (h) => Object.fromEntries([...h.matchAll(/data-ev="(\w+)" data-st="(\w+)"/g)].map((m) => [m[1], m[2]]));
const crash = crashInfo({ cause: "terrain", sink_fps: 22 });

test("a safe landing: its title, the flight's times, three judged rows with words and numbers, the buttons", () => {
  const L = land(); assert.equal(L.safe, true);
  const h = card({ kind: "free", landing: L });
  assert.equal(h2(h), "هبطت بأمان");
  assert.match(h, /data-kind="free"/);
  assert.match(h, /id="flEndT" tabindex="-1"/);
  assert.ok(h.includes(`المدرج <bdi dir="ltr">${rw}</bdi>`));
  assert.deepEqual(st(h), { sink: "ok", center: "ok", zone: "ok" });
  const t = bare(h);
  for (const w of ["وقت الطيران6:40 دقيقة", "وقت المحرك12:00 دقيقة", "مرات الهبوط2", "ناعمة", "على الخط", "بالمكان المطلوب", "120 ft/min (2 ft/s)", `وحد اللعبة ${Math.round(LIM * 60)} ft/min`, "3 ft (0.9 m)", `والمطلوب ضمن ${CENTER} ft`, "100 ft (30 m) بعد نقطة التصويب", `والمطلوب حتى ${Z1} ft`, "كُتبت الرحلة في دفتر الطيار.", NOTE_AR]) assert.ok(t.includes(w), `${w}\n${t}`);
  assert.deepEqual(ends(h), ["on", "runway", "log", "cockpit"]);
  assert.match(h, /<svg class="fl-rw"/);
  assert.equal((h.match(/class="btn"/g) || []).length, 1, "one first button");
});

test("a safe landing with something to better says so, each in its row, and stays safe", () => {
  const L = land({ sink: LIM - 0.5, cl: CENTER + 6, past: Z1 + 200, touches: 2 }), h = card({ kind: "free", landing: L }), t = bare(h);
  assert.equal(h2(h), "هبطت بأمان");
  assert.deepEqual(st(h), { sink: "note", center: "note", zone: "note" });
  for (const w of ["قوية، ضمن الحد", "بعيد عن الخط", "طويل، بعد المكان المطلوب", "الهبوط ضمن حدوده، وباقي شي تحسّنه: اللمسة كانت قوية، نزلت بعيداً عن خط الوسط، لمست بعد المكان المطلوب.", "عدد اللمسات 2"]) assert.ok(t.includes(w), w);
  assert.ok(!t.includes("عاشت"));
  const s = card({ kind: "free", landing: land({ past: -80 }) });
  assert.equal(st(s).zone, "note");
  assert.ok(bare(s).includes("قصير، قبل نقطة التصويب") && bare(s).includes(`80 ft (24 m) قبل نقطة التصويب، والمطلوب بعدها وحتى ${Z1} ft`));
  // the side is said only when the core tells it
  assert.ok(bare(card({ kind: "free", landing: { ...L, cl_side: null } })).includes("عن الخط، والمطلوب"));
  for (const [side, w] of [["left", "يسار الخط"], ["right", "يمين الخط"]]) { const x = card({ kind: "free", landing: { ...L, cl_side: side } }); assert.ok(bare(x).includes(w) && !bare(x).includes("لا الجهة"), side); }
});

test("an unsafe landing: a plain title, every reason a sentence with its measured value and its limit, what to do next time", () => {
  const cases = [
    [land({ sink: LIM + 1 }), "hard", "هبوط قاسٍ", [`${Math.round((LIM + 1) * 60)} ft/min`, `${Math.round((LIM + 1) * 10) / 10} ft/s`, `وحد اللعبة ${Math.round(LIM * 60)} ft/min (${LIM} ft/s)`]],
    [land({ off: true }), "off_runway", "نزلت خارج المدرج", ["خارج المدرج", "المطلوب: تنزل العجلات على المدرج نفسه"]],
    [{ ...land({ also: ["runway_excursion"] }), exc_kt: 31 }, "excursion", "طلعت من المدرج بعد اللمس", ["31 kt", "المطلوب: تبقى على المدرج"]],
    [{ ...land({ also: ["tail_strike"] }), tail_deg: 14.2 }, "tail_strike", "ضرب الذيل بالمدرج", ["14.2°", "المطلوب: لا يلمس الذيل المدرج"]],
  ];
  for (const [L, why, title, words] of cases) {
    assert.deepEqual([L.safe, L.why[0]], [false, why]);
    for (const kind of ["unsafe", "free"]) {   // a «free» whose landing is not safe is not believed
      const h = card({ kind, landing: L, canGoOn: true });
      assert.equal(h2(h), title); assert.match(h, /data-kind="unsafe"/);
      const li = bare(new RegExp(`<li data-why="${why}">[^]*?</li>`).exec(h)[0]);
      for (const w of words) assert.ok(li.includes(w), `${why}: ${w} | ${li}`);
      assert.ok(h.includes(`<strong>المرة الجاية:</strong> ${ADVICE_AR[why]}`));
      assert.deepEqual(ends(h), ["again", "on", "log", "cockpit"]);
      assert.deepEqual(ends(card({ kind, landing: L })), ["again", "log", "cockpit"], "«كمّل الطيران» only when the core says so");
    }
  }
  // two reasons, two sentences, the first one's title; the row of the sink is not said twice; off the runway there is nothing to judge
  const two = card({ kind: "unsafe", landing: land({ sink: LIM + 2, also: ["runway_excursion"] }) });
  assert.deepEqual([...two.matchAll(/data-why="(\w+)"/g)].map((m) => m[1]), ["hard", "excursion"]);
  assert.deepEqual(st(two), { center: "ok", zone: "ok" });
  const off = card({ kind: "unsafe", landing: cases[1][0] });
  assert.ok(!off.includes("data-ev=") && !off.includes("<figure"));
  // no speed, no angle told: the sentence without them, not «undefined»
  for (const k of ["runway_excursion", "tail_strike"]) assert.ok(!/undefined|NaN|null/.test(card({ kind: "unsafe", landing: land({ also: [k] }) })), k);
});

test("a crash: what happened, its number, the mission it belongs to, the buttons", () => {
  const nm = missionName(P, MISSIONS.missions.find((m) => m.id === "m4_pattern"))[2];
  const h = card({ kind: "crash", landing: null, cause: crash.cause, detail: crash.detail, name: nm, saved: null });
  assert.equal(h2(h), "تحطّمت الطائرة");
  assert.ok(bare(/<p[^>]*data-cause>[^]*?<\/p>/.exec(h)[0]) === crash.cause && /data-detail>[^]*<bdi/.test(h));
  assert.ok(bare(h).includes(`المهمة: ${nm}`) && !h.includes("fl-db-log") && !h.includes("data-ev="));
  assert.deepEqual(ends(h), ["again", "log", "cockpit"]);
  assert.match(h, /data-end="again" data-again>حاول مرة ثانية/);
  assert.deepEqual(ends(card({ kind: "crash", cause: "x", canGoOn: true })), ["again", "on", "log", "cockpit"]);
  assert.ok(bare(card({ kind: "crash" })).includes("تحطّمت الطائرة"), "no cause told");
});

test("«بأمان» is never on a card that is not safe", () => {
  const safe = land(), bad = [land({ sink: LIM + 1 }), land({ off: true }), land({ also: ["runway_excursion"] }), land({ also: ["tail_strike"] })];
  const cards = [
    ...["free", "unsafe"].flatMap((kind) => bad.map((landing) => card({ kind, landing, canGoOn: true, best: 9 }))),
    card({ kind: "free", landing: null }), endHTML({}), endHTML(), card({ kind: "free", landing: {} }), card({ kind: "free", landing: { ...safe, safe: undefined } }),
    card({ kind: "free", landing: { ...safe, safe: "yes" } }), card({ kind: "free", landing: { ...safe, why: ["hard"] } }), card({ kind: "unsafe", landing: safe }),
    card({ kind: "crash", landing: safe, cause: crash.cause, detail: crash.detail }), card({ kind: "?", landing: safe }),
    ...MISSIONS.missions.flatMap((def) => ["self", "result"].map((step) => debriefHTML({ def, step, P, result: { points: 100, grade: "S", aids: 0, criteria: [] } }))),
  ];
  assert.ok(cards.length > 30);
  const said = (h) => h.replace(/<svg[^]*?<\/svg>/g, "").replace(/<[^>]*>/g, "|");   // the texts apart: «اللمس|المدرج» is not «سالم»
  cards.forEach((h, i) => assert.ok(!/أمان|آمن|سالم/.test(said(h)), `card ${i}: ${bare(h).slice(0, 80)}`));
  assert.ok(/بأمان/.test(said(card({ kind: "free", landing: safe }))), "the probe finds it where it is");
  // and written in one place of the code
  const code = fs.readFileSync(`${ROOT}site/v2/flight/endcard.js`, "utf8").replace(/^\/\/.*$/gm, "");
  assert.equal(code.split("بأمان").length - 1, 1);
  // a landing with nothing to say it was safe is not called an accident either
  assert.equal(h2(card({ kind: "free", landing: null })), "انتهت الرحلة");
});

test("the runway from above: the point where the wheels came down, on its side, the zone, the aiming point, the runway's own width", () => {
  const L = land({ cl: 20, past: 200 }), R = runwayOf(WORLD, L);
  assert.deepEqual(R, { width_ft: WORLD.airports[0].runways[0].wid_ft, aim_ft: AIM });
  assert.equal(runwayOf(WORLD, { airport: "?", rwy: rw }), null); assert.equal(runwayOf(null, L), null);
  const at = (l, r = R) => { const m = /<g class="t"[^>]*><circle cx="([\d.]+)" cy="([\d.]+)"/.exec(runwaySVG(l, r)); return [Number(m[1]), Number(m[2])]; };
  const zone = (l) => { const m = /y="([\d.]+)" width="76" height="([\d.]+)" class="z"/.exec(runwaySVG(l, R)); return [Number(m[1]), Number(m[1]) + Number(m[2])]; };
  const [xr, y] = at({ ...L, cl_side: "right" }), [xl] = at({ ...L, cl_side: "left" });
  assert.ok(Math.abs(xr - 64 - (20 / (R.width_ft / 2)) * 38) < 0.1 && Math.abs(xr + xl - 128) < 0.1, `${xl} ${xr}: to the runway's scale, mirrored`);
  assert.ok(y > zone(L)[0] && y < zone(L)[1], "in the zone");
  const long = land({ past: Z1 + 300 }), short = land({ past: Z0 - 300 });
  assert.ok(at(long)[1] < zone(long)[0] && at(short)[1] > zone(short)[1], "past it is higher up, short of it lower");
  for (const l of [L, long, short, land({ past: 4000 }), land({ past: -900 }), land({ cl: 500 })]) for (const r of [R, null]) {
    const s = runwaySVG(l, r), [x, yy] = at(l, r);
    assert.ok(!/NaN|undefined|Infinity/.test(s) && x >= 26 && x <= 102 && yy >= 0 && yy <= 216, `${x} ${yy}`);
  }
  assert.equal(runwaySVG(land({ off: true }), null), "");
});

test("the logbook's line and the softest touch it knows", () => {
  assert.equal(savedHTML(null), "");
  assert.match(savedHTML(SAVED), /كُتبت الرحلة في دفتر الطيار\./);
  assert.match(savedHTML({ ...SAVED, entry: { stamp: true } }), /مختومة/);
  assert.match(savedHTML({ ok: true, stamp: true }), /مختومة/);
  assert.match(savedHTML({ summary: { ok: false, why: "storage" }, log: { ok: false, why: "storage" } }), /fl-log-warn">تعذّر حفظ الرحلة[^<]*ممتلئ أو محجوب/);
  assert.match(savedHTML({ summary: { ok: false, why: "storage" }, log: { ok: true } }), /كُتبت الرحلة/);
  assert.match(savedHTML({ ok: false }), /fl-log-warn">تعذّر حفظ/);
  const book = { entries: [{ criteria: [{ id: "touchdown_sink", val: 3 }, { id: "x", val: 1 }] }, { crashed: true, criteria: [{ id: "touchdown_sink", val: 0.5 }] }, {}], legacy: [{ id: "old_best_landing", sink_fpm: 150 }] };
  assert.equal(bestSinkOf(book), 2.5); assert.equal(bestSinkOf({ ...book, legacy: [] }), 3);
  assert.equal(bestSinkOf({}), null); assert.equal(bestSinkOf(null), null);
  const L = land({ sink: 2 });
  assert.ok(bare(card({ kind: "free", landing: L, best: 2.5 })).includes("أنعم من أحسن لمسة محفوظة بدفترك (150 ft/min)"));
  assert.ok(bare(card({ kind: "free", landing: L, best: 1.5 })).includes("أنعم لمسة محفوظة بدفترك: 90 ft/min"));
  assert.ok(!card({ kind: "free", landing: L }).includes("بدفترك"));
});

test("times, missing numbers, escaping, figures", () => {
  assert.equal(bare(clockHTML(0)), "0:00 دقيقة"); assert.equal(bare(clockHTML(3599)), "59:59 دقيقة"); assert.equal(bare(clockHTML(3960)), "1:06 ساعة");
  assert.equal(clockHTML(null), "—"); assert.equal(clockHTML(-1), "—"); assert.equal(clockHTML(NaN), "—");
  assert.deepEqual(landingRows(null).map((r) => [r.st, r.word]), Array(3).fill(["none", "ما انقاس"]));
  assert.ok(!card({ kind: "free", landing: land(), times: null }).includes("مرات الهبوط"));
  const x = card({ kind: "crash", cause: '<img src=x onerror="a">', detail: ["<b>", { ltr: "<i>" }], name: "<u>" });
  assert.ok(!/<img|<b>|<i>|<u>/.test(x));
  const all = [card({ kind: "free", landing: land(), best: 1 }), card({ kind: "unsafe", landing: land({ sink: LIM + 1 }) }), x];
  for (const h of all) {
    assert.ok(!/[٠-٩]/.test(h));
    // a number the reader sees is inside <bdi> (the drawing's own figures and the attributes aside)
    assert.ok(!/[0-9]/.test(h.replace(/<svg[^]*?<\/svg>/g, "").replace(/<bdi[^]*?<\/bdi>/g, "").replace(/<[^>]*>/g, "")), "a bare number");
    assert.equal((h.match(/<button/g) || []).length, (h.match(/type="button"/g) || []).length);
  }
});

test("every text of the cards has its English; the two word tables do not contradict each other", () => {
  const LET = /[\u0620-\u065f\u066e-\u06d3]/;
  for (const [k, v] of Object.entries(WORDS_D)) { assert.ok(v && !LET.test(v), k); if (k in WORDS) assert.equal(v, WORDS[k], k); assert.deepEqual((v.match(/\{\d/g) || []).sort(), (k.match(/\{\d/g) || []).sort(), k); }
  const tr = pairsOf(createTranslator({ ...WORDS, ...WORDS_D }), { MISSIONS, WORLD, P });
  const c = (id, o = {}) => ({ id, pass: true, deducted: 0, rule_id: "ok", verified: true, measured: null, limit: null, coach: false, ...o });
  const L2 = land({ sink: LIM - 0.5, cl: CENTER + 6, past: Z1 + 200, touches: 2 }), all = Object.keys(ADVICE_AR);
  const deb = (criteria, o = {}) => debriefHTML({ def: MISSIONS.missions[4], step: "result", self: "ok", P, saved: { ok: true, stamp: true }, next: MISSIONS.missions[5], result: { points: 80, grade: "B", aids: 1, criteria, ...o } });
  const cards = [
    card({ kind: "free", landing: land(), best: 9 }), card({ kind: "free", landing: L2, best: 1, saved: { ok: false } }), card({ kind: "free", landing: { ...L2, cl_side: "left" }, times: { air_s: 4000 } }), card({ kind: "free", landing: { ...land({ past: -80 }), cl_side: "right" } }),
    card({ kind: "free", landing: null }), card({ kind: "unsafe", landing: { ...land({ sink: LIM + 1, also: ["runway_excursion", "tail_strike"] }), exc_kt: 20, tail_deg: 14 }, canGoOn: true }),
    ...all.map((k) => card({ kind: "unsafe", landing: { ...land(), safe: false, why: [k] } })), card({ kind: "unsafe", landing: land({ off: true }) }),
    card({ kind: "crash", cause: crash.cause, detail: crash.detail, name: MISSIONS.missions[4].title_ar }), card({ kind: "crash" }),
    debriefHTML({ def: MISSIONS.missions[4], step: "self", P }), debriefHTML({ def: MISSIONS.missions.find((m) => m.id === "m9_full"), step: "self", P }),
    deb([c("pattern_alt", { pass: false, deducted: 10, rule_id: "leg_missed" }), c("touchdown_sink", { pass: false, rule_id: "hard_landing", verified: false, measured: 9, limit: LIM }), c("excursion", { pass: false, rule_id: "limit_event", measured: 30 }), c("tail_strike", { pass: false, rule_id: "limit_event", measured: 14 }), c("goaround_vy", { rule_id: "not_judged" }), c("overspeed", { limit: 163 })]),
    deb([c("takeoff_vy", { measured: 75, limit: [69, 84] })]), deb([c("excursion")]), deb([c("excursion")], { aids: 0 }), deb([c("excursion", { coach: true })]),
  ];
  const miss = new Set();
  for (const h of cards) for (const s of h.replace(/<svg[^]*?<\/svg>/g, "").replace(/<\/?bdi[^>]*>/g, "").split(/<[^>]*>/).map((x) => x.replace(/\s+/g, " ").trim())) if (LET.test(s)) { const e = tr.t(s); if (e == null || LET.test(e)) miss.add(s); }
  assert.deepEqual([...miss], []);
});
