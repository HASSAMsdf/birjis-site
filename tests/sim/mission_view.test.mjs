// node tests/sim/index.mjs : site/v2/flight/mission_view.js (Phase 6, core 1; decisions ق170–ق176): the ladder's locks and best
// grades, the briefing with and without the subscriber's texts (placeholder words here, never the real ones), its numbers from the
// values file in <bdi dir="ltr">, the top bar, the coach's line, the debrief's two steps and its criteria, escaping; the module
// writes no paid key (it only reads them).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { makeParams } from "../../sim/params.js";
import { unlocked, createMission, trafficOf } from "../../sim/mission.js";
import { ladderHTML, briefHTML, topHTML, coachHTML, progressHTML, debriefHTML, itemHTML, ruleHTML, mainCriteria, moreWords, listName, missionName, placeOf, SELF, PHASE_AR, PHASE_EN, RULE_AR, IMPROVE_AR, improveOf } from "../../site/v2/flight/mission_view.js";
import { goalOf, lastPhase, LEG_MISSED_AR } from "../../site/v2/flight/mission_goal.js";
import { CRITERIA } from "../../sim/score.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (p) => JSON.parse(fs.readFileSync(ROOT + p, "utf8"));
const VALUES = J("data/c172s-training-values.json"), MISSIONS = J("data/missions.json"), WORLD = J("data/world.json"), CHECKLISTS = J("data/checklists.json");
const P = makeParams(VALUES);
const def = (id) => MISSIONS.missions.find((m) => m.id === id);
// placeholder paid texts: the real keys, words of no meaning
const TEXTS = { missions: { m0_walkaround: { fg_brief_ar: "هدف تجريبي <b>", fg_brief_en: "Placeholder goal", fg_tip_ar: "نصيحة تجريبية", fg_tip_en: "Placeholder tip" } }, coach: { item_waiting: { fg_line_ar: "سطر تجريبي", fg_line_en: "Placeholder line" } } };
const MFD = { lists: { before_start: { chk_list_ar: "قائمة تجريبية", chk_list_en: "Placeholder list" } }, lines: { seats: { chk_line_ar: "بند تجريبي", chk_act_ar: "افحص" } } };
const bdis = (h) => [...h.matchAll(/<bdi([^>]*)>([^<]*)<\/bdi>/g)].map((m) => ({ attr: m[1], text: m[2] }));
const arDigits = /[\u0660-\u0669\u06F0-\u06F9]/;

test("the ladder: every graded mission, the first open on an empty logbook, a lock naming the one before, the best grade", () => {
  const graded = MISSIONS.missions.filter((m) => m.graded !== false);
  const empty = ladderHTML({ missions: MISSIONS, P, summary: null, isOpen: (id) => unlocked(MISSIONS, id, {}) });
  assert.equal((empty.match(/class="fl-mis"/g) || []).length, graded.length);
  assert.equal((empty.match(/<a class="fl-mis"/g) || []).length, 1);
  assert.match(empty, /<a class="fl-mis" href="#mission-m0_walkaround"/);
  assert.match(empty, /aria-disabled="true"/);
  assert.match(empty, /بعد «الفحص الخارجي» بدرجة <bdi dir="ltr">C<\/bdi>/);
  assert.ok(!empty.includes("free"), "free flight is not on the ladder");
  const grades = { m0_walkaround: "B" };
  const sum = { missions: { m0_walkaround: { best: "B", n: 2 } } };
  const one = ladderHTML({ missions: MISSIONS, P, summary: sum, isOpen: (id) => unlocked(MISSIONS, id, grades) });
  assert.equal((one.match(/<a class="fl-mis"/g) || []).length, 2);
  assert.match(one, /fl-log-g-b" aria-label="أفضل درجة B"><bdi dir="ltr">B<\/bdi>/);
  assert.match(one, /<bdi dir="ltr">2<\/bdi> محاولات/);
  // the crosswind missions say their wind from the values file
  const kt = P.v("game.mission.xwind_kt");
  assert.ok(one.includes(`ريح جانبية <bdi dir="ltr">${kt[1]} kt</bdi>`), "m5b's wind");
  // the first of them has no crosswind (0 kt in the values file): it says so, not «ريح جانبية 0 kt»
  assert.equal(kt[0], 0, "game.mission.xwind_kt starts at 0");
  assert.ok(one.includes("بلا ريح جانبية") && !one.includes(`ريح جانبية <bdi dir="ltr">0 kt</bdi>`), "m5a: no crosswind");
  assert.ok(!arDigits.test(one), "Latin digits only");
});

test("the crosswind missions share one title: where it stands alone the wind goes with it (ق203)", () => {
  const x = MISSIONS.missions.filter((m) => m.weather && m.weather.wind), kt = P.v("game.mission.xwind_kt");
  assert.equal(x.length, 4);
  assert.equal(new Set(x.map((m) => m.title_ar)).size, 1, "one title");
  for (const k of [0, 1, 2]) assert.equal(new Set(x.map((m) => missionName(P, m)[k])).size, 4, "four names: " + ["HTML", "English", "Arabic"][k]);
  assert.ok(missionName(P, x[1])[0].endsWith(`<bdi dir="ltr">${kt[1]} kt</bdi>`) && missionName(P, x[1])[2].endsWith(`${kt[1]} kt`) && missionName(P, x[1])[1].endsWith(`${kt[1]} kt`));
  assert.ok(/بلا ريح/.test(missionName(P, x[0])[0]) && !/0 kt/.test(missionName(P, x[0])[0]));
  assert.deepEqual(missionName(P, def("m3_takeoff")), [def("m3_takeoff").title_ar, def("m3_takeoff").title_en, def("m3_takeoff").title_ar]);
  // the debrief of the first of them: its own name and the next one's are not the same words
  const h = debriefHTML({ def: x[0], result: { points: 90, grade: "B", criteria: [] }, step: "result", P, next: x[1] });
  const heading = /<h2[^>]*>([^]*?)<\/h2>/.exec(h)[1], next = /data-db-next[^>]*>([^]*?)<\/button>/.exec(h)[1];
  assert.ok(next.includes(`<bdi dir="ltr">${kt[1]} kt</bdi>`), next);
  const name = (x) => /class="fl-end-n[mx]"[^>]*>([^]*?)<\/span>/.exec(x)[1];
  assert.ok(name(heading) && name(next) && name(heading) !== name(next), `${heading} | ${next}`);
  assert.match(h, new RegExp(`data-en="Next: [^"]*, ${kt[1]} kt"`));
  // the ladder's lock names the one before with its wind
  const lad = ladderHTML({ missions: MISSIONS, P, summary: null, isOpen: (id) => id === "m0_walkaround" });
  assert.ok(lad.includes(`بعد «${x[1].title_ar} <bdi dir="ltr">${kt[1]} kt</bdi>»`));
});

test("the briefing: the subscriber's goal or a placeholder, the weather, three criteria with their rows' numbers, the aids", () => {
  const d = def("m3_takeoff");
  const setup = createMission({ P, missions: MISSIONS, structure: CHECKLISTS, world: WORLD, id: d.id }).setup();
  const h = briefHTML({ def: d, P, texts: null, setup, qnh_inhg: 29.92, time: "night", aids: "some", ctx: {}, attempt: 3 });
  assert.match(h, /data-placeholder/);
  assert.match(h, /<bdi dir="ltr">29\.92 inHg<\/bdi>/);
  assert.match(h, /data-en="Night">ليل/);
  assert.match(h, /الريح<\/dt><dd>هادئة/);
  assert.match(h, /<bdi dir="ltr">3<\/bdi>/);   // the attempt
  const mc = mainCriteria(d);
  assert.deepEqual(mc.ids, ["takeoff_vy", "excursion", "chk.takeoff"]);
  for (const id of mc.ids) assert.ok(h.includes(`data-crit="${id}"`), id);
  const vy = P.v("spd.vy_sl"), tol = P.v("acs.takeoff_vy_kt");
  assert.ok(h.includes(`<bdi dir="ltr">${vy} ${P.entry("spd.vy_sl").unit}</bdi>`), "Vy from the values file");
  assert.ok(h.includes(`+${tol[1]} / ${tol[0]} ${P.entry("acs.takeoff_vy_kt").unit}`), "the tolerance from the ACS row");
  assert.match(h, /وحدود الطائرة والمحرك/);   // "@limits"
  assert.match(h, /<input type="radio" name="aids" value="some" checked>/);
  assert.equal((h.match(/name="aids"/g) || []).length, 3);
  assert.match(h, /data-go/);
  assert.match(h, /href="#missions" data-nav/);
  for (const b of bdis(h)) assert.equal(b.attr, ' dir="ltr"', b.text);
  assert.ok(!arDigits.test(h));
  // the subscriber's goal, escaped; a crosswind mission's wind from its rows
  const w = def("m5c_xwind"), su = createMission({ P, missions: MISSIONS, structure: CHECKLISTS, world: WORLD, id: w.id }).setup();
  const h2 = briefHTML({ def: def("m0_walkaround"), P, texts: TEXTS, setup: null, qnh_inhg: 29.92 });
  assert.match(h2, /هدف تجريبي &lt;<bdi class="fl-nw">b<\/bdi>&gt;/);   // escaped (the Latin run in its own bdi)
  assert.ok(!h2.includes("<b>"));
  assert.match(h2, /data-en="Placeholder goal"/);
  const h3 = briefHTML({ def: w, P, setup: su, qnh_inhg: 29.92 });
  assert.ok(h3.includes(`<bdi dir="ltr">${P.v("game.mission.xwind_kt")[2]} kt</bdi>`), "m5c's wind speed");
  // a wind from the north is 360 on every report, never 000 (000 is calm)
  for (const [deg, txt] of [[0, "360°"], [360, "360°"], [359.7, "360°"], [5, "005°"], [90, "090°"]]) {
    const hw = briefHTML({ def: w, P, setup: { ...su, wind: { ...su.wind, dir_deg: deg, kt: 10 } }, qnh_inhg: 29.92 });
    assert.ok(hw.includes(`<bdi dir="ltr">${txt}</bdi>`) && !hw.includes(">000°"), `the wind from ${deg}: ${txt}`);
  }
});

// ق197: the gates of sim/mission.js said to the player. The gate's own phase list decides what must have words: a phase no
// checklist ends (its missions.json ck is empty, or the run-up's line-up) needs a line, and every briefing says where it ends
test("the goals: every phase that no checklist ends says what ends it; a briefing says where the mission ends, and a trip its route, altitude and descent (ق197)", () => {
  const plain = (h) => h.replace(/<[^>]*>/g, "");
  for (const m of MISSIONS.missions.filter((x) => x.phases && x.phases.length)) {
    const ctx = { tpa_ft: 1600, ...(m.cruise_ft ? { cruise_ft: P.v("game.mission.cruise_ft") } : {}) };
    const f = (m.failures || []).find((x) => x.then), ids = m.phases.map((x) => (typeof x === "string" ? x : x.id));
    for (const list of f ? [ids, ids.concat(f.then)] : [ids]) for (const phase of list) {
      const g = goalOf({ def: m, P, ctx, phase, phases: list });
      if (["before_start", "start", "done"].includes(phase)) { assert.equal(g, null, `${m.id} ${phase}: its list says it`); continue; }
      assert.ok(g && plain(g[0]).length > 5 && g[1].length > 5, `${m.id} ${phase} has a goal`);
      assert.ok(!/undefined|NaN|<bdi dir="ltr"><\/bdi>/.test(g[0] + g[1]), `${m.id} ${phase}: ${g[0]}`);
      assert.ok(!/\d/.test(g[0].replace(/<bdi dir="ltr">[^<]*<\/bdi>/g, "")), `${m.id} ${phase}: a number outside <bdi>`);
      assert.ok(!/[\u0600-\u06ff]/.test(g[1]), `${m.id} ${phase}: Arabic in the English`);
      if (list[list.indexOf(phase) + 1] === "done") assert.match(g[1], phase === "preflight" ? /aboard/ : /the mission ends here/, `${m.id} ${phase}`);
    }
    const h = briefHTML({ def: m, P, setup: null, qnh_inhg: 29.92, ctx });
    assert.match(h, /data-en="The mission ends">تنتهي المهمة<\/dt>/, `${m.id}: the briefing says where it ends`);
    assert.ok(lastPhase(m), m.id);
    for (const b of bdis(h)) assert.equal(b.attr, ' dir="ltr"', b.text);
  }
  // mission 2 waits for the aircraft lined up on its runway and stopped (the gate before_takeoff → done), after the run-up
  const m2 = def("m2_taxi_runup");
  assert.match(goalOf({ def: m2, P, phase: "before_takeoff", phases: ["before_taxi", "taxi", "runup", "before_takeoff", "done"] })[1], /Line up on runway 27 and stop/);
  assert.match(briefHTML({ def: m2, P }), /lined up on runway 27 and stopped/);
  // the trip: its fixes, its altitude and where the descent begins, all from the data
  const m8 = def("m8_trip"), h8 = briefHTML({ def: m8, P, ctx: { cruise_ft: P.v("game.mission.cruise_ft") } });
  assert.ok(h8.includes('<bdi dir="ltr">XSDR 09 → XKAMR → XNKL 05</bdi>'), h8);
  for (const x of [P.v("game.mission.cruise_ft").toLocaleString("en-US") + " ft", P.v("game.mission.descent_nm") + " NM"]) assert.ok(h8.includes(`<bdi dir="ltr">${x}</bdi>`), x);
  assert.ok(!briefHTML({ def: def("m4_pattern"), P }).includes('data-en="Route"'));
});

// R-MP-6: the bar and the goal lines called two legs of the circuit by names the course and the mission's own briefing never use
test("the circuit's downwind and base legs have the course's names (the glossary's) in the bar, the goals and the rules (R-MP-6)", () => {
  const G = J("content/glossary.d/P063.json"), rows = Array.isArray(G) ? G : G.terms || G.entries, ar = (id) => rows.find((x) => x.id === id).ar;
  const dw = ar("downwind_leg"), bs = ar("base_leg"), m4 = def("m4_pattern"), plain = (h) => h.replace(/<[^>]*>/g, "");
  assert.deepEqual([PHASE_AR.downwind, PHASE_AR.base], [dw, bs]);
  const goal = (phase) => plain(goalOf({ def: m4, P, ctx: { tpa_ft: 1600 }, phase })[0]);
  assert.ok(goal("crosswind").includes(dw), goal("crosswind"));
  assert.ok(goal("downwind").includes(bs), goal("downwind"));
  assert.ok(ruleHTML("pattern_spd", P, {}).includes(dw), ruleHTML("pattern_spd", P, {}));
  const all = MISSIONS.missions.filter((x) => x.phases && x.phases.length).map((m) => briefHTML({ def: m, P, setup: null, qnh_inhg: 29.92, ctx: { tpa_ft: 1600, cruise_ft: 4500 } }) + m.phases.map((p) => (goalOf({ def: m, P, ctx: { tpa_ft: 1600, cruise_ft: 4500 }, phase: typeof p === "string" ? p : p.id }) || [""])[0]).join("")).join("") + Object.values(PHASE_AR).join("");
  for (const old of ["الريح الخلفية", "الضلع القاعدي"]) assert.ok(!all.includes(old), `«${old}» is not a name of the course`);
});

// R-MP-4 (ق216): the exact words of every mission's every phase and of its briefing's rows, their numbers read here from the values
// file and the world, never through mission_goal.js: a wrong row, a wrong runway or the opposite instruction fails. The legs' names are
// the ones the bar shows for the phases (PHASE_AR, PHASE_EN), so a goal and its phase cannot name one leg two ways
test("the goals, word for word: every phase of every mission says its own instruction with its own numbers, and the briefing's rows too (R-MP-4)", () => {
  const plain = (h) => h.replace(/<bdi dir="ltr">([^<]*)<\/bdi>/g, "$1"), raw = (id) => VALUES.values.find((r) => r.id === id).value;
  const ft = (x) => x.toLocaleString("en-US") + " ft", low = (s) => s[0].toLowerCase() + s.slice(1);
  const ID = (p) => (typeof p === "string" ? p : p.id), apt = (id) => WORLD.airports.find((a) => a.ident === id);
  const CW = PHASE_AR.crosswind, DW = PHASE_AR.downwind, BS = PHASE_AR.base, E = Object.fromEntries(["crosswind", "downwind", "base"].map((k) => [k, low(PHASE_EN[k])]));
  const slow = raw("game.mission.slow_kt"), vr = raw("spd.rotate"), glide = raw("spd.best_glide"), down = raw("game.mission.descent_nm"), crz = ft(raw("game.mission.cruise_ft"));
  const ENDS = (g) => [`${g[0]}: هنا تنتهي المهمة`, `${g[1]}: the mission ends here`];
  assert.equal(WORLD.airports.every((a) => a.runways.every((r) => r.ends.every((e) => e.traffic === "L"))), true, "every circuit of the world turns left: the words below say so");
  // the lines, by the runways and the airport they name
  const lines = (dep, arr, ap) => {
    const tpa = ft(apt(ap).tpa_ft), top = ft(apt(ap).tpa_ft + raw("acs.pattern_alt_ft")[0]);
    return {
      preflight: ["دُر حول الطائرة كلها، ثم اصعد إليها", "Walk all the way round the aircraft, then climb aboard"],
      before_taxi: ["أكمل القائمة، ثم افتح فرامل الوقوف وتحرّك", "Complete the list, then release the parking brake and taxi"],
      after_start_end: ENDS(["أكمل قائمة ما بعد التشغيل", "Complete the after-start list"]),
      taxi: [`تحرّك إلى خط الانتظار قبل المدرج ${dep} وقف قبله`, `Taxi to the hold-short line of runway ${dep} and stop before it`],
      runup: [`أكمل فحص المحرك، ثم افتح فرامل الوقوف وتحرّك إلى المدرج ${dep}`, `Complete the run-up, then release the parking brake and taxi onto runway ${dep}`],
      before_takeoff: [`اصطف على المدرج ${dep}، ثم ادفع الخانق كاملاً`, `Line up on runway ${dep}, then full throttle`],
      lineup_end: ENDS([`اصطف على المدرج ${dep} وقف`, `Line up on runway ${dep} and stop`]),
      takeoff: [`ارفع الأنف عند ${vr} kt واصعد`, `Raise the nose at ${vr} kt and climb`],
      climb: ["اصعد بسرعة Vy", "Climb at Vy"],
      climb_end: ENDS([`اصعد بسرعة Vy إلى ${top}`, `Climb at Vy to ${top}`]),
      climb_circuit: [`اصعد بسرعة Vy، ثم انعطف يساراً إلى ${CW}`, `Climb at Vy, then turn left onto the ${E.crosswind}`],
      climb_trip: [`اصعد إلى ${crz} نحو XKAMR`, `Climb to ${crz} toward XKAMR`],
      crosswind: [`انعطف يساراً إلى ${DW} على ارتفاع الدورة ${tpa}`, `Turn left onto the ${E.downwind} at the pattern altitude, ${tpa}`],
      downwind: [`حاذِ نقطة الهبوط، ثم انزل وانعطف يساراً إلى ${BS}`, `Pass abeam the touchdown point, then descend and turn left onto the ${E.base}`],
      base: [`انعطف يساراً إلى الاقتراب النهائي للمدرج ${arr}`, `Turn left onto the final approach of runway ${arr}`],
      approach: [`اهبط على المدرج ${arr}`, `Land on runway ${arr}`],
      go_around: [`اصعد بسرعة Vy، ثم دُر يساراً وعد إلى الاقتراب النهائي للمدرج ${arr}`, `Climb at Vy, then turn left and fly round to the final approach of runway ${arr}`],
      landing: [`أبطئ على الأرض إلى أقل من ${slow} kt`, `Slow down on the ground below ${slow} kt`],
      rollout_end: ENDS([`أبطئ على الأرض إلى أقل من ${slow} kt`, `Slow down on the ground below ${slow} kt`]),
      taxi_in: ["عد إلى الموقف، وقف، وثبّت فرامل الوقوف", "Taxi back to the ramp, stop and set the parking brake"],
      shutdown: ["أطفئ المحرك والبطارية بالقائمة", "Shut the engine and the battery down with the list"],
      secure: ENDS(["أعد حاجز العجلات وغطاء أنبوب البيتو", "Put the chocks and the pitot tube cover back"]),
      cruise: [`ابقَ على ${crz}: إلى XKAMR → ${ap}، وانزل على بُعد ${down} NM من ${ap}`, `Hold ${crz}: to XKAMR → ${ap}, and descend ${down} NM from ${ap}`],
      descent: [`انزل إلى ${ap} واصطف مع المدرج ${arr}`, `Descend to ${ap} and line up with runway ${arr}`],
      glide: [`انزلق بسرعة ${glide} kt واهبط أمامك`, `Glide at ${glide} kt and land ahead`],
      ends: {
        preflight: ["حين تصعد إلى الطائرة بعد الجولة", "When you climb aboard after the walk-around"],
        before_taxi: ["حين تكتمل قائمة ما بعد التشغيل", "When the after-start list is complete"],
        before_takeoff: [`بعد فحص المحرك، حين تصطف على المدرج ${dep} وتقف`, `After the run-up, when you are lined up on runway ${dep} and stopped`],
        climb: [`حين تبلغ ${top}`, `When you reach ${top}`],
        rollout: [`بعد الهبوط، حين تبطئ إلى أقل من ${slow} kt`, `After the landing, when you slow down below ${slow} kt`],
        secure: ["حين تؤمّن الطائرة في موقفها وتعيد الحاجز والغطاء", "When the aircraft is secured on the ramp, the chocks and the cover back on"],
      },
      circuit: [`كل الانعطافات إلى اليسار، على ارتفاع ${tpa}`, `All turns to the left, at ${tpa}`],
    };
  };
  const L = lines("27", "27", "XSDR"), T8 = lines("09", "05", "XNKL"), LAND = { approach: L.approach, go_around: L.go_around, landing: L.landing, rollout: L.rollout_end };
  const UP = { before_takeoff: L.before_takeoff, takeoff: L.takeoff }, ROUND = { crosswind: L.crosswind, downwind: L.downwind, base: L.base };
  // mission → [each phase's line, the row of its end, a circuit row?]; null: the phase's checklist says it all
  const WANT = {
    m0_walkaround: [{ preflight: L.preflight }, "preflight"],
    m1_start: [{ before_start: null, start: null, before_taxi: L.after_start_end }, "before_taxi"],
    m2_taxi_runup: [{ before_taxi: L.before_taxi, taxi: L.taxi, runup: L.runup, before_takeoff: L.lineup_end }, "before_takeoff"],
    m3_takeoff: [{ ...UP, climb: L.climb_end }, "climb"],
    m4_pattern: [{ ...UP, climb: L.climb_circuit, ...ROUND, ...LAND }, "rollout", true],
    ...Object.fromEntries(["a", "b", "c", "d"].map((k) => [`m5${k}_xwind`, [LAND, "rollout"]])),
    m6_efato: [{ ...UP, climb: L.climb, glide: L.glide, landing: L.landing, rollout: L.rollout_end }, "rollout"],
    m7_electrical: [{ downwind: L.downwind, base: L.base, ...LAND }, "rollout", true],
    m8_trip: [{ before_takeoff: T8.before_takeoff, takeoff: T8.takeoff, climb: T8.climb_trip, cruise: T8.cruise, descent: T8.descent, approach: T8.approach, go_around: T8.go_around, landing: T8.landing, rollout: T8.rollout_end }, "rollout"],
    m9_full: [{ preflight: L.preflight, before_start: null, start: null, before_taxi: L.before_taxi, taxi: L.taxi, runup: L.runup, ...UP, climb: L.climb_circuit, ...ROUND, approach: L.approach, go_around: L.go_around, landing: L.landing, rollout: L.landing, taxi_in: L.taxi_in, shutdown: L.shutdown, secure: L.secure }, "secure", true],
  };
  assert.deepEqual(Object.keys(WANT), MISSIONS.missions.filter((m) => m.graded !== false).map((m) => m.id), "every graded mission");
  for (const [id, [say, last, circuit]] of Object.entries(WANT)) {
    const m = def(id), a = apt((m.arr || m.dep).apt), ctx = { tpa_ft: a.tpa_ft, traffic: trafficOf(WORLD, m), ...(m.cruise_ft ? { cruise_ft: raw("game.mission.cruise_ft") } : {}) };
    const f = (m.failures || []).find((x) => x.then), phases = m.phases.map(ID).concat(f ? f.then : []).filter((p) => p !== "done");
    assert.deepEqual(Object.keys(say).filter((p) => p !== "go_around"), phases, `${id}: every phase has its words here`);
    for (const [phase, words] of Object.entries(say)) {
      const g = goalOf({ def: m, P, ctx, phase, phases: phase === "climb" && f ? m.phases.map(ID) : [...phases, "done"] });
      assert.deepEqual(g && [plain(g[0]), g[1]], words, `${id} ${phase}`);
    }
    const h = plain(briefHTML({ def: m, P, ctx })), row = (en) => { const x = new RegExp(`<dt data-en="${en}">[^<]*</dt><dd data-en="([^"]*)">([^<]*)</dd>`).exec(h); return x && [x[2], x[1]]; };
    assert.deepEqual(row("The mission ends"), (id === "m8_trip" ? T8 : L).ends[last], `${id}: where it ends`);
    assert.deepEqual(row("Circuit"), circuit ? L.circuit : null, `${id}: the circuit's row`);
    assert.deepEqual(row("Cruise altitude"), id === "m8_trip" ? [`${crz}، والنزول على بُعد ${down} NM من XNKL`, `${crz}, descend ${down} NM from XNKL`] : null, `${id}: the trip's altitude and descent`);
  }
  // a right-hand circuit says right; without the world's field nothing is said of the side
  const R = (traffic) => ["climb", "crosswind", "downwind", "base", "go_around"].map((phase) => goalOf({ def: def("m4_pattern"), P, ctx: { tpa_ft: 1600, traffic }, phase }));
  for (const g of R("R")) assert.ok(/ يميناً /.test(g[0]) && / right /.test(` ${g[1]} `) && !/يسار|left/.test(g.join()), g.join());
  for (const g of R(null)) assert.ok(!/يمين|يسار|left|right|undefined|null| {2}/.test(g.join()), g.join());
  const w2 = JSON.parse(JSON.stringify(WORLD)); w2.airports[0].runways[0].ends.find((e) => e.id === "27").traffic = "R";
  assert.deepEqual([trafficOf(WORLD, def("m4_pattern")), trafficOf(w2, def("m4_pattern")), trafficOf(WORLD, { id: "free" })], ["L", "R", null]);
  // the debrief has words for a leg passed over (sim/score.js leg_missed): main.js gives them to the rules' table
  assert.ok(RULE_AR.leg_missed || (LEG_MISSED_AR.length > 10 && /RULE_AR\.leg_missed = LEG_MISSED_AR;/.test(fs.readFileSync(ROOT + "site/v2/flight/main.js", "utf8"))), "leg_missed has Arabic words");
});

test("the rules: every criterion a briefing can name has its numbers from the rows, no free number", () => {
  const ids = new Set();
  for (const m of MISSIONS.missions) for (const c of m.criteria || []) if (!String(c).startsWith("@")) ids.add(c);
  for (const id of ids) {
    const r = ruleHTML(id, P, { tpa_ft: 1000, cruise_ft: 4500 });
    assert.ok(typeof r === "string", id);
    // every number in the rule is inside a <bdi dir="ltr">
    const outside = r.replace(/<bdi dir="ltr">[^<]*<\/bdi>/g, "");
    assert.ok(!/\d/.test(outside), `${id}: a number outside <bdi>: ${outside}`);
  }
  assert.equal(ruleHTML("touchdown_sink", P), `معدل النزول عند الملامسة دون <bdi dir="ltr">${P.v("limit.sink_fps")} ${P.entry("limit.sink_fps").unit}</bdi>`);
  assert.equal(ruleHTML("brake_check", P), `اضغط الفرامل خلال <bdi dir="ltr">${P.v("score.brake_check_s")} ${P.entry("score.brake_check_s").unit}</bdi> من أول حركة`);
});

test("the top bar, the item, the coach, the progress", () => {
  const t = topHTML({ phase: "before_start", itemHtml: "x", take: true, paused: true });
  assert.match(t, new RegExp(PHASE_AR.before_start));
  assert.match(t, new RegExp(`data-en="${PHASE_EN.before_start}"`));
  assert.match(t, /data-take/);
  assert.match(t, /متوقف/);
  assert.ok(!topHTML({ phase: "taxi", take: false }).includes("data-take"));
  assert.match(topHTML({ phase: "preflight", walk: { marked: 3, total: 17 } }), /<bdi dir="ltr">3\/17<\/bdi>/);
  // the item: the subscriber's line, else the control's public name, else its id
  const byId = new Map([["seats_ctl", { name_ar: "المقاعد" }]]);
  assert.match(itemHTML({ item: "seats", control: "seats_ctl" }, { texts: MFD, byId }), /بند تجريبي: <span class="fl-chk-a">افحص<\/span>/);
  assert.equal(itemHTML({ item: "zz", control: "seats_ctl" }, { texts: MFD, byId }), "المقاعد");
  assert.equal(itemHTML({ item: "zz_1", control: null }, {}), '<bdi dir="ltr">zz_1</bdi>');
  assert.equal(itemHTML(null), "");
  assert.match(coachHTML({ rule: "item_waiting", cls: "hint" }, TEXTS), /سطر تجريبي/);
  assert.match(coachHTML({ rule: "stall_horn", cls: "warn" }, TEXTS), /data-placeholder>تنبيه من المدرّب/);
  assert.equal(coachHTML(null, TEXTS), "");
  assert.equal(listName(MFD, "before_start"), "قائمة تجريبية");
  assert.equal(listName(null, "before_start"), "قبل تشغيل المحرك");
  const pr = progressHTML({ phase: "taxi", phases: ["before_taxi", "taxi", "runup", "done"] });
  assert.match(pr, /<bdi dir="ltr">2\/3<\/bdi>/);
  assert.match(pr, /<progress class="fl-mp-bar" max="3" value="2"/);
  assert.equal(placeOf("rwy_27")[1], "Lined up on runway 27");
});

test("the debrief: the self-assessment first, then the grade, the criteria sorted, the tip, the logbook line", () => {
  const d = def("m3_takeoff");
  const s1 = debriefHTML({ def: d, result: null, step: "self", P });
  assert.equal((s1.match(/data-self="/g) || []).length, SELF.length);
  assert.ok(!s1.includes("fl-db-g"), "no grade before the answer");
  const result = { points: 82, grade: "B", aids: 1, criteria: [
    { id: "excursion", pass: true, deducted: 0, rule_id: "ok", verified: true, measured: 0, limit: null },
    { id: "takeoff_vy", pass: false, deducted: 10, rule_id: "out_of_band", verified: true, measured: 81.2, limit: [69, 84] },
    { id: "overspeed", pass: true, deducted: 0, rule_id: "ok", verified: true, measured: 90, limit: 163 },
    { id: "chk.takeoff", pass: true, deducted: 0, rule_id: "ok", verified: true, coach: "order", measured: 0 },
    { id: "tail_strike", rule_id: "not_judged" },
  ] };
  const h = debriefHTML({ def: d, result, step: "result", self: "ok", texts: { missions: { m3_takeoff: { fg_tip_ar: "نصيحة <i>" } } }, P, saved: { ok: true, stamp: false }, next: def("m4_pattern") });
  const order = [...h.matchAll(/data-crit="([^"]+)" data-st="(\w+)"/g)].map((m) => `${m[1]}:${m[2]}`);
  assert.deepEqual(order, ["takeoff_vy:bad", "chk.takeoff:note", "excursion:ok", "overspeed:ok", "tail_strike:none"]);   // failed → notes → ok; a quiet limit and what was not judged folded, each still a row
  const open = h.replace(/<details[^]*?<\/details>/g, "");
  assert.ok(!open.includes('data-crit="overspeed"') && !open.includes('data-crit="tail_strike"'), "folded");
  // passed or not in words beside the mark, the measured value beside its limit
  const rowOf = (id) => new RegExp(`<li class="fl-db-c" data-crit="${id}"[^]*?</li>`).exec(h)[0];
  assert.match(rowOf("takeoff_vy"), /<svg[^]*<span>ما نجح<\/span>[^]*<bdi dir="ltr">81\.2 kt<\/bdi>[^]*\(الحد <bdi dir="ltr">69–84 kt<\/bdi>\)/);
  assert.match(rowOf("excursion"), /<svg[^]*<span>نجح<\/span>/);
  assert.match(rowOf("chk.takeoff"), /<span>نجح، مع ملاحظة<\/span>/);
  assert.match(h, /المعايير: نجح <bdi dir="ltr">3<\/bdi> من <bdi dir="ltr">4<\/bdi>/);
  // the sentence of the next time is the failed one's, beside the tip and before the rows
  assert.ok(h.includes(`data-improve="takeoff_vy"`) && h.includes(IMPROVE_AR.takeoff_vy));
  assert.ok(h.indexOf("data-improve") < h.indexOf("fl-db-tip") && h.indexOf("fl-db-tip") < h.indexOf("data-crit"));
  assert.ok(!h.includes("fl-end-warn"), "nothing past the aircraft's limits");
  assert.match(h, /<bdi dir="ltr">-10<\/bdi>/);
  assert.match(h, /<bdi dir="ltr">82\/100<\/bdi> نقطة/);
  assert.match(h, /fl-log-g-b/);
  assert.match(h, /نصيحة &lt;<bdi class="fl-nw">i<\/bdi>&gt;/);
  assert.ok(!h.includes("<i>"));
  assert.match(h, /قيّمت طيرانك: مقبول/);
  assert.match(h, /كُتبت الرحلة في دفتر الطيار/);
  assert.match(h, /data-db-next="m4_pattern"/);
  assert.match(h, /data-db-again/);
  assert.match(h, /لم تتجاوز أياً منها \(<bdi dir="ltr">1<\/bdi>\)/);
  assert.match(h, /<bdi dir="ltr">1<\/bdi> معيار لم يُقَس/);
  assert.ok(!arDigits.test(h));
  // the title and the buttons (main.js reads the attributes); the foot is after the body that scrolls
  assert.match(h, /<h2 id="flDbT" tabindex="-1"><span[^>]*>خلصت المهمة<\/span> <span class="fl-end-nm"/);
  const foot = (x) => [.../<footer[^]*<\/footer>/.exec(x)[0].matchAll(/<button[^>]*?(data-(?:db-\w+|self|wayout))/g)].map((m) => m[1]);
  assert.deepEqual(foot(h), ["data-db-next", "data-db-again", "data-db-log", "data-db-leave", "data-wayout"]);
  assert.deepEqual(foot(s1), [...SELF.map(() => "data-self"), "data-wayout"]);
  assert.match(s1, /خلصت المهمة/);
  // no next mission: no such button; the full flight's own title; the tip's placeholder; a failed save says so
  const h2 = debriefHTML({ def: def("m9_full"), result, step: "result", P, saved: { ok: false }, next: null });
  assert.deepEqual(foot(h2), ["data-db-again", "data-db-log", "data-db-leave", "data-wayout"]);
  assert.match(h2, />خلصت الرحلة الكاملة</);
  assert.match(h2, /fl-db-tip" data-placeholder/);
  assert.match(h2, /تعذّر حفظ الرحلة/);
});

// R-MP-5: a limit event's row used to show a bare number («48.1» for leaving the runway: the ground speed, read as a distance)
test("the debrief's rows: every limit event says what its number is, with its unit (R-MP-5)", () => {
  const events = Object.entries(CRITERIA).filter(([, d]) => d.kind === "event" && d.rule !== "crash").map(([id]) => id);
  const row = (id, c) => debriefHTML({ def: def("m3_takeoff"), step: "result", P, result: { points: 75, grade: "B", criteria: [{ id, deducted: 25, verified: true, limit: null, ...c }] } }).match(/<span class="fl-db-m">(.*?)<\/span> · <span class="fl-db-r">/)?.[1];
  assert.ok(events.includes("excursion") && events.includes("taxi_excursion") && events.length >= 7, events.join());
  for (const id of events) {
    const h = row(id, { pass: false, rule_id: "limit_event", measured: 48.1 });
    if (id === "stall") { assert.equal(h, undefined, "a stall is an event with no number (its measure is 1)"); continue; }
    assert.match(h, /<bdi dir="ltr">48\.1(°| [^<\d]+)<\/bdi>/, `${id}: a number without its unit: ${h}`);
    // nothing happened: its row has no number, not even a dash
    assert.equal(row(id, { pass: true, rule_id: "ok", measured: null }), undefined, `${id}: nothing happened, nothing measured`);
  }
  for (const id of ["excursion", "taxi_excursion"]) assert.equal(row(id, { pass: false, rule_id: "limit_event", measured: 48.1 }), `السرعة <bdi dir="ltr">48.1 ${P.entry("limit.excursion_kt").unit}</bdi> حين خرجت العجلات إلى العشب`);
});

// «اللي تحسّنه المرة الجاية» (the restored card, brief part 4): ours and public, so no number and no word of the paid tips
test("what to better next time: a sentence for every criterion the missions name, without a number", () => {
  const C = MISSIONS.criteria_sets || {}, ids = new Set();
  for (const m of MISSIONS.missions) for (const c of m.criteria || []) for (const id of c.startsWith("@") ? C[c.slice(1)] || assert.fail(c) : [c]) ids.add(id.startsWith("chk.") ? "chk" : id);
  assert.ok(ids.size >= 25, `${ids.size}`);
  for (const id of ids) assert.ok(IMPROVE_AR[id], `${id}: no sentence`);
  for (const [k, t] of Object.entries(IMPROVE_AR)) {
    assert.ok(!/[0-9٠-٩]/.test(t) && t.endsWith(".") && t.length < 130, `${k}: ${t}`);
    const [id, rule] = k.split(".");
    assert.ok(id === "chk" || CRITERIA[id], `${k}: no such criterion`);
    assert.ok(!rule || RULE_AR[rule], `${k}: no such rule`);
  }
});

test("what to better next time: the harm first, then the dearest, else the remark, else the nearest to its limit", () => {
  const c = (id, o = {}) => ({ id, pass: true, deducted: 0, rule_id: "ok", verified: true, measured: null, limit: null, coach: false, ...o });
  const of = (...criteria) => { const x = improveOf({ criteria }); return `${x.st}:${x.id}`; };
  assert.equal(of(c("pattern_alt", { pass: false, deducted: 5 }), c("approach_spd", { pass: false, deducted: 10 })), "failed:approach_spd");
  assert.equal(of(c("pattern_alt", { pass: false, deducted: 10 }), c("touchdown_sink", { pass: false, verified: false })), "failed:touchdown_sink", "a hard landing is said first, though its row costs nothing yet");
  assert.equal(of(c("pattern_spd", { pass: false, deducted: 5 }), c("takeoff_vy", { pass: false, deducted: 5 })), "failed:takeoff_vy", "the same cost: the table's order");
  assert.equal(of(c("takeoff_vy", { measured: 76, limit: [69, 84] }), c("chk.takeoff", { coach: true })), "note:chk.takeoff");
  assert.equal(of(c("takeoff_vy", { measured: 76, limit: [69, 84] }), c("pattern_alt", { measured: 1080, limit: [900, 1100] }), c("eng_rpm", { measured: 2699, limit: 2700 })), "near:pattern_alt", "the engine's own limits are not the pilot's to better");
  assert.equal(of(c("excursion"), c("goaround_vy", { rule_id: "not_judged", pass: null })), "clean:null");
  assert.equal(of(), "clean:null");
  const say = (criteria, o = {}) => /data-improve[^>]*>([^]*?)<\/p>/.exec(debriefHTML({ def: def("m4_pattern"), step: "result", P, result: { points: 90, grade: "A", aids: 0, criteria, ...o } }))[1].replace(/<[^>]*>/g, "");
  assert.ok(say([c("touchdown_zone", { pass: false, rule_id: "td_long", deducted: 10 })]).endsWith(IMPROVE_AR["touchdown_zone.td_long"]));
  assert.ok(say([c("touchdown_zone", { pass: false, rule_id: "td_short", deducted: 10 })]).endsWith(IMPROVE_AR["touchdown_zone.td_short"]));
  assert.ok(say([c("excursion")]).includes("كل المعايير نجحت") && say([c("excursion")]) !== say([c("excursion")], { aids: 1 }));
  // passed over: the advice is to fly the leg, not how to fly it better
  assert.ok(!say([c("pattern_alt", { pass: false, rule_id: "leg_missed", deducted: 5 })]).includes(IMPROVE_AR.pattern_alt));
});

test("a mission that went past the aircraft's or the runway's limits says so before the grade, and never «بأمان»", () => {
  const c = (id, o = {}) => ({ id, pass: true, deducted: 0, rule_id: "ok", verified: true, measured: null, limit: null, coach: false, ...o });
  const card = (criteria) => debriefHTML({ def: def("m4_pattern"), step: "result", self: "good", P, result: { points: 75, grade: "B", aids: 0, criteria } });
  for (const [id, word] of [["touchdown_sink", "هبوط قاسٍ"], ["excursion", "خرجت العجلات من المدرج"], ["tail_strike", "ضرب الذيل بالمدرج"], ["crash", "تحطّمت الطائرة"]]) {
    const h = card([c(id, { pass: false, rule_id: "limit_event", measured: id === "crash" ? null : 12 })]);
    assert.ok(new RegExp(`fl-end-warn">[^]*${word}[^]*fl-db-top`).test(h), `${id}: said first`);
    assert.ok(h.includes('data-tone="warn"') && !h.includes("بأمان"), id);
  }
  const good = card([c("touchdown_sink", { measured: 2.4, limit: 8.6 }), c("excursion")]);
  assert.ok(!good.includes("fl-end-warn") && !good.includes("data-tone"));
});

test("the mission screens' code reads paid fields and never writes one (the leak tripwire of tests/lib/leak.cjs)", () => {
  const { TRIP } = createRequire(import.meta.url)("../lib/leak.cjs");
  for (const f of ["site/v2/flight/mission_view.js", "site/v2/flight/endcard.js", "site/v2/flight/main.js", "site/v2/flight/chk_panel.js"]) {
    const code = fs.readFileSync(ROOT + f, "utf8");
    assert.ok(!TRIP.test(code), `${f}: ${(code.match(TRIP) || [])[0]}`);
    assert.ok(/\.fg_brief_ar|\.chk_line_ar/.test(code) || f !== "site/v2/flight/mission_view.js", "it reads them");
  }
});

// the security test's probes of lane B's paid words (tests/security_test.mjs: every sentence of four words or more of
// cockpit-modes.json flight_walk and flight_radio, cut at its punctuation and slots), looked for in the mission screens' code
// before any build: a public UI phrase of ours must not say one of them (the start places «… للمدرج N» did, review of core 1)
test("the mission screens' code says no sentence of the paid walk-around or radio words", () => {
  const M = J("content/c172/cockpit-modes.json"), words = (x) => x.split(/\s+/).length, G = M.flight_game || {};
  const cut = (t, ar) => String(t).split(ar ? /[.\n؛:،]/ : /[.\n;:,]/).map((x) => x.trim()).filter((x) => x.length > (ar ? 15 : 25) && words(x) >= 4);
  const probes = [];
  const W = M.flight_walk || {}, R = M.flight_radio || {};
  for (const o of [W, ...Object.values(W.points || {}), ...Object.values(W.items || {})]) for (const [k, v] of Object.entries(o)) if (/^walk_.*_(ar|en)$/.test(k) && typeof v === "string") probes.push(...cut(v, k.endsWith("_ar")));
  for (const o of [R, ...Object.values(R.calls || {}), ...Object.values(R.replies || {})]) for (const [k, v] of Object.entries(o)) if (/^radio_.*_(ar|en)$/.test(k) && typeof v === "string") probes.push(...cut(v.replace(/\{\w+\}/g, " "), k.endsWith("_ar")));
  assert.ok(probes.length >= 140, `${probes.length} probes`);
  // and the subscriber's tips: what we say for nothing about a criterion must not say one
  const tips = Object.values(G.missions || {}).flatMap((o) => [...cut(o.fg_tip_ar || "", true), ...cut(o.fg_tip_en || "", false)]);
  assert.ok(tips.length >= 10, `${tips.length} tips`);
  for (const f of ["mission_view.js", "endcard.js", "i18n_d.js"]) { const code = fs.readFileSync(`${ROOT}site/v2/flight/${f}`, "utf8"); assert.equal(tips.filter((t) => code.includes(t)).length, 0, `${f}: a paid tip`); }
  for (const f of ["site/v2/flight/mission_view.js", "site/v2/flight/endcard.js", "site/v2/flight/main.js", "site/v2/flight/chk_panel.js"]) {
    const code = fs.readFileSync(ROOT + f, "utf8"), hits = probes.filter((p) => code.includes(p));
    assert.equal(hits.length, 0, `${f}: ${hits.length} paid sentence(s) of ${hits.map((h) => h.length).join(", ")} characters`);
  }
  // the places still read as places, with their numbers in <bdi>
  for (const tp of ["final_2nm_27", "downwind_27"]) { const [ar, en] = placeOf(tp); assert.match(ar, /<bdi[^>]*>27<\/bdi>/); assert.match(en, /27/); }
});

test("the criteria not listed are counted as Arabic counts: one, two, 3 to 10, 11 and more", () => {
  const w = (n) => moreWords(n).replace(/<[^>]*>/g, "");
  assert.deepEqual([1, 2, 3, 10, 11].map(w), ["ومعيار آخر يظهر", "ومعياران آخران يظهران", "و3 معايير أخرى تظهر", "و10 معايير أخرى تظهر", "و11 معياراً آخر يظهر"]);
});
