// The mission screens of the flight game as HTML (Phase 6, core 1; docs/flight-contract.md «Phase 6, core (mission screens)»,
// decisions ق170–ق176): the ladder of missions, the briefing, the play screen's top bar and side panel, the coach's bubble, the
// debrief. Pure: no DOM, no clock, no storage; main.js puts the strings in the page. Node tests import it (tests/sim/mission_view.test.mjs).
//
// The words here are public UI labels (headings, buttons, the names of the phases and of the criteria, the rules' wording around
// numbers). Every number comes from the values file through P (sim/params.js) or from the mission's own result; numbers, units,
// grades and identifiers are Latin inside <bdi dir="ltr">. The texts a player reads during a mission (the briefing's goal, the
// coach's lines, the debrief's tip, the checklist lines) are paid: they come in `texts` (GET /api/cockpit/1 → modes.flight_game and
// modes.mfd_checklists) and are only read here, never written; without them a placeholder line says so. The page has no English
// mode: an English twin rides in data-en (and title on icon-only buttons), as SLOW_TXT does in main.js.
import { CRITERIA, criterionRows } from "../../../sim/score.js";
import { resolveRef } from "../../../sim/mission.js";
import { esc, bidi, LOCK_SVG, WARN_SVG, HINT_SVG } from "./ui.js";
import { planHTML } from "./mission_goal.js";
import { cardHTML, savedHTML, MARK, ADVICE_AR } from "./endcard.js";

const NF = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const NF0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const NF2 = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const isNum = (x) => typeof x === "number" && Number.isFinite(x);
export const ltr = (s) => `<bdi dir="ltr">${esc(s)}</bdi>`;
const en = (s) => ` data-en="${esc(s)}"`;
const fmtN = (x) => (isNum(x) ? NF.format(x) : String(x));
const span = (x) => (Array.isArray(x) && x.length === 2 && x.every(isNum) ? `${fmtN(x[0])}–${fmtN(x[1])}` : isNum(x) ? fmtN(x) : null);

// ---- the words
export const PHASE_AR = {
  preflight: "الفحص الخارجي", before_start: "قبل التشغيل", start: "التشغيل", before_taxi: "قبل التحرك", taxi: "التاكسي",
  runup: "فحص المحرك", before_takeoff: "قبل الإقلاع", takeoff: "الإقلاع", climb: "الصعود", crosswind: "الضلع العرضي",
  downwind: "الضلع الموازي", base: "الضلع الأساسي", approach: "الاقتراب", go_around: "الإلغاء والصعود", landing: "الهبوط",
  rollout: "الجري على المدرج", taxi_in: "الرجوع للموقف", shutdown: "الإطفاء", secure: "التأمين", cruise: "الطيران المستوي",
  descent: "النزول", glide: "الانزلاق بلا محرك", done: "النهاية",
};
/** The full flight's list of its stages (tabs.js): the owner's names (2026-12-29); the three legs of the circuit keep the course's beside
 *  them, which the lessons, the briefing and the coach say (ق266) */
export const STAGE_AR = { ...PHASE_AR, crosswind: "الضلع المتعامد (العرضي)", downwind: "ضلع مع الريح (الموازي)", base: "الضلع القاعدي (الأساسي)" };
export const PHASE_EN = {
  preflight: "Preflight inspection", before_start: "Before engine start", start: "Engine start", before_taxi: "Before moving", taxi: "Taxi",
  runup: "Run-up", before_takeoff: "Before takeoff", takeoff: "Takeoff", climb: "Climb", crosswind: "Crosswind leg", downwind: "Downwind leg",
  base: "Base leg", approach: "Final approach", go_around: "Go-around", landing: "Landing", rollout: "Rollout", taxi_in: "Taxi to the ramp",
  shutdown: "Shutdown", secure: "Securing", cruise: "Cruise", descent: "Descent", glide: "Power-off glide", done: "The end",
};
// the checklists' names when the subscriber's texts (mfd_checklists.lists) are not here: the phase words, public UI labels
export const LIST_AR = {
  preflight_cabin: "الفحص الخارجي: المقصورة", before_start: "قبل تشغيل المحرك", start: "تشغيل المحرك", after_start: "بعد التشغيل", taxi: "التاكسي",
  runup: "فحص المحرك", takeoff: "الإقلاع", climb: "الصعود", cruise: "الطيران المستوي", descent: "النزول", before_landing: "قبل الهبوط",
  after_landing: "بعد الهبوط", securing: "تأمين الطائرة",
};
export const listName = (texts, id) => {
  const t = texts && texts.lists && texts.lists[id];
  if (t && typeof t.chk_list_ar === "string" && t.chk_list_ar) return bidi(t.chk_list_ar);
  return esc(LIST_AR[id] || (/^em_/.test(id) ? "قائمة طوارئ" : id));
};
// [Arabic, English] of each criterion the missions name (sim/score.js CRITERIA ids)
export const CRIT = {
  preflight_defect: ["العطل المزروع: وجدته وأصلحته", "The planted defect found and put right"],
  preflight_covers: ["الأغطية والمرابط وحواجز العجلات", "Covers, tie-downs and chocks removed"],
  brake_check: ["فحص الفرامل عند أول حركة", "Brake check as the aircraft starts to move"],
  taxi_excursion: ["البقاء على الممرات في التاكسي", "Staying on the pavement while taxiing"],
  hold_short: ["الوقوف قبل خط الانتظار", "Holding short of the hold line"],
  runup_check: ["فحص المغناطيسين", "The magneto check"],
  takeoff_vy: ["سرعة الصعود بعد الإقلاع", "Climb speed after takeoff"],
  pattern_alt: ["ارتفاع الدورة", "Pattern altitude"],
  pattern_spd: ["سرعة الدورة", "Pattern speed"],
  approach_spd: ["سرعة الاقتراب", "Approach speed"],
  goaround_vy: ["سرعة الصعود في الإلغاء", "Go-around climb speed"],
  best_glide: ["سرعة أفضل انزلاق", "Best glide speed"],
  touchdown_zone: ["نقطة الملامسة", "Touchdown point"],
  touchdown_sink: ["معدل النزول عند الملامسة", "Sink rate at touchdown"],
  tail_strike: ["ضرب الذيل بالمدرج", "Tail strike"],
  excursion: ["البقاء على المدرج", "Staying on the runway"],
  nav_alt: ["الارتفاع في الطريق", "Altitude en route"],
  nav_hdg: ["الاتجاه في الطريق", "Heading en route"],
  nav_route: ["البعد عن المسار", "Distance off the route"],
  nav_eta: ["الوقت إلى نقاط الطريق", "Time to the checkpoints"],
  overspeed: ["السرعة القصوى", "Never-exceed speed"],
  flap_overspeed: ["سرعة القلابات", "Flap speed"],
  over_g: ["حمل الجاذبية", "Load factor"],
  stall: ["الانهيار", "Stall"],
  crash: ["التحطّم", "Crash"],
  eng_rpm: ["دورات المحرك", "Engine RPM"],
  eng_cht: ["حرارة رؤوس الأسطوانات", "Cylinder head temperature"],
  eng_oil_t: ["حرارة الزيت", "Oil temperature"],
  eng_oil_p_hi: ["ضغط الزيت (الحد الأعلى)", "Oil pressure (high limit)"],
  eng_oil_p_lo: ["ضغط الزيت (الحد الأدنى)", "Oil pressure (low limit)"],
};
export const critName = (id, texts) => (String(id).startsWith("chk.") ? `قائمة الفحص: ${listName(texts, id.slice(4))}` : esc((CRIT[id] || [id])[0]));
const critEn = (id) => (String(id).startsWith("chk.") ? `Checklist ${id.slice(4)}` : (CRIT[id] || [id, id])[1]);
// what a criterion's rule_id (sim/score.js result) means
export const RULE_AR = {
  ok: "ضمن الحد", not_judged: "لم يُقَس في هذه الرحلة", out_of_band: "خرج عن المدى أطول من المسموح", brief_out: "خرج قليلاً ثم عاد في وقته",
  over_limit: "تجاوز الحد", under_limit: "أقل من الحد", limit_event: "وقع التجاوز", crash: "تحطّمت الطائرة", hard_landing: "هبوط قاسٍ",
  firm_landing: "لمسة قوية، ضمن الحد", td_short: "لامست قبل نقطة التصويب", td_long: "لامست بعد المكان المطلوب", td_off_runway: "لامست خارج المدرج",
  brake_late: "فحص الفرامل لم يتم في وقته", past_hold_line: "تجاوزت خط الانتظار", chk_missed: "بنود فاتتك", chk_order: "بنود بغير ترتيبها",
  chk_unconfirmed: "بنود لم تؤكدها", flare_stall: "انهيار عند التسوية فوق المدرج", defect_missed: "العطل لم يُكتشف أو لم يُصلح",
  covers_left: "بقي غطاء أو مربط", runup_missed: "لم يُفحص كل مغناطيس وحده",
};
export const LEVEL_AR = {
  all: ["كاملة", "تنبيهات المدرّب وتذكيره بالبند المنتظر، و«خذني إليه»", "Full: warnings, reminders and «take me there»"],
  some: ["بعضها", "تنبيهات المدرّب و«خذني إليه»، بلا تذكير بالبنود", "Some: warnings and «take me there», no reminders"],
  none: ["بلا مساعدة", "لا مدرّب ولا «خذني إليه»", "None: no coach, no «take me there»"],
};
export const TIME_AR = { day: ["نهار", "Day"], dusk: ["غسق", "Dusk"], night: ["ليل", "Night"] };
export const SYS_AR = { cold: ["الطائرة باردة ومطفأة", "Cold and dark"], running: ["المحرك يعمل", "Engine running"], air: ["في الجو", "In the air"] };
// the self-assessment of the debrief (ق174): three answers, before the grade is shown
export const SELF = [["good", "طرت جيداً", "I flew well"], ["ok", "مقبول، فيه أخطاء", "Fair, some mistakes"], ["hard", "كان صعباً", "It was hard"]];
export const GRADE_AR = { S: "ممتاز بلا مساعدة", A: "ممتاز", B: "جيد", C: "يحتاج تمريناً" };

/** The crosswind a mission is flown in (its own wind row), kt; null for a mission without one */
export function windOf(P, m) {
  if (!P || !m || !m.weather || !m.weather.wind) return null;
  try { const k = resolveRef(P, m.weather.wind.kt); return isNum(k) ? k : null; } catch { return null; }
}
/** [Arabic HTML, English text, Arabic text] of a mission's name (ق203, ق266): the four crosswind missions share one title, so each says its
 *  level, the letter of its id (m5a = 1) */
export function missionName(P, m) {
  const t = String((m && m.title_ar) || ""), e = String((m && m.title_en) || ""), l = /^m\d+([a-z])_/.exec(String((m && m.id) || ""));
  if (!l) return [esc(t), e, t];
  const n = String(l[1].charCodeAt(0) - 96);
  return [`${esc(t)} (المستوى ${ltr(n)})`, `${e} (level ${n})`, `${t} (المستوى ${n})`];
}

/** The start place of a mission, from its teleport name (sim/hook.js teleport; the numbers are the name's own). */
export function placeOf(tp) {
  let m;
  if (!tp) return ["", ""];
  if (tp === "ramp") return ["الموقف في المطار التدريبي", "The ramp of the training airport"];
  if ((m = /^rwy_(\w+)$/.exec(tp))) return [`على المدرج ${ltr(m[1])} جاهزاً للإقلاع`, `Lined up on runway ${m[1]}`];
  if ((m = /^hold_(\w+)$/.exec(tp))) return [`عند خط الانتظار قبل المدرج ${ltr(m[1])}`, `Holding short of runway ${m[1]}`];
  if ((m = /^final_(\d+)nm_(\w+)$/.exec(tp))) return [`على خط الاقتراب، ${ltr(m[1] + " NM")} قبل المدرج ${ltr(m[2])}`, `On final for runway ${m[2]}, ${m[1]} NM out`];
  if ((m = /^downwind_(\w+)$/.exec(tp))) return [`على الضلع الخلفي من دورة المدرج ${ltr(m[1])}`, `On the downwind leg of runway ${m[1]}`];
  if ((m = /^cruise_(\d+)$/.exec(tp))) return [`في الجو على ${ltr(m[1] + " ft")}`, `In the air at ${m[1]} ft`];
  return [ltr(tp), tp];
}

// ---- the rules of the criteria (the briefing), from the values file
const unitOf = (P, row) => (row && P.has(row) ? String(P.entry(row).unit || "") : "");
const verifiedRows = (P, id, ctx) => {
  const d = CRITERIA[id];
  if (!d) return true;
  return criterionRows(d, ctx || {}).every((k) => P.has(k) && P.entry(k).verified === true);
};
const tol = (P, row) => {
  const v = P.v(row), u = unitOf(P, row);
  if (!Array.isArray(v)) return ltr(`${fmtN(v)} ${u}`.trim());
  const [lo, hi] = v;
  return ltr(-lo === hi ? `±${fmtN(hi)} ${u}` : `+${fmtN(hi)} / ${fmtN(lo)} ${u}`);
};
const row = (P, k, i) => { const v = P.v(k), x = i === undefined ? v : v[i]; return ltr(`${fmtN(x)} ${unitOf(P, k)}`.trim()); };
/** ruleHTML(id, P, ctx) → the rule of one criterion in Arabic, its numbers from the rows (ctx: tpa_ft, cruise_ft of the mission) */
export function ruleHTML(id, P, ctx = {}) {
  if (String(id).startsWith("chk.")) return id === "chk.*" ? "كل قوائم الفحص التي تفتحها المراحل: بنودها كلها وبترتيبها" : "بنود القائمة كلها وبترتيبها؛ البنود اليدوية لا تُخصم";
  const d = CRITERIA[id];
  if (!d) return "";
  switch (id) {
    case "takeoff_vy": case "goaround_vy": return `السرعة ${ltr("Vy")} (${row(P, "spd.vy_sl")} عند مستوى البحر) بفرق ${tol(P, d.acs)}`;
    case "pattern_alt": return isNum(ctx.tpa_ft) ? `ارتفاع الدورة ${ltr(NF0.format(ctx.tpa_ft) + " ft")} بفرق ${tol(P, d.acs)}` : `ارتفاع الدورة بفرق ${tol(P, d.acs)}`;
    case "pattern_spd": return `سرعة الضلع الموازي ${row(P, "game.pattern.downwind_kias")} بفرق ${tol(P, d.acs)}`;
    case "approach_spd": return `سرعة الاقتراب في الدليل (${ltr(span(P.v("spd.approach_flaps_full")) + " " + unitOf(P, "spd.approach_flaps_full"))} بالقلابات كاملة) بفرق ${tol(P, d.acs)}`;
    case "best_glide": return `سرعة أفضل انزلاق ${row(P, "spd.best_glide")} بفرق ${tol(P, d.acs)}`;
    case "nav_alt": return isNum(ctx.cruise_ft) ? `ارتفاع الطريق ${ltr(NF0.format(ctx.cruise_ft) + " ft")} بفرق ${tol(P, d.acs)}` : `ارتفاع الطريق بفرق ${tol(P, d.acs)}`;
    case "nav_hdg": return `اتجاه كل ضلع بفرق ${tol(P, d.acs)}`;
    case "nav_route": return `ابقَ ضمن ${row(P, d.acs)} من المسار`;
    case "nav_eta": return `صل كل نقطة خلال ${row(P, d.acs)} من الوقت المقدّر`;
    case "touchdown_zone": { const [lo, hi] = P.v(d.acs); return `الملامسة من نقطة التصويب إلى ${ltr(`${fmtN(hi - lo)} ${unitOf(P, d.acs)}`)} بعدها`; }
    case "touchdown_sink": return `معدل النزول عند الملامسة دون ${row(P, "limit.sink_fps")}`;
    case "brake_check": return `اضغط الفرامل خلال ${row(P, "score.brake_check_s")} من أول حركة`;
    case "hold_short": return "لا يتجاوز أي جزء من الطائرة خط الانتظار";
    case "runup_check": return `كل مغناطيس وحده عند ${row(P, "engine.runup_rpm")}`;
    case "preflight_defect": return "اعثر على العطل المزروع في الجولة وأصلحه قبل الركوب";
    case "preflight_covers": return "انزع كل غطاء ومربط وحاجز قبل الركوب";
    case "tail_strike": return "لا يلمس الذيل المدرج";
    case "excursion": return "لا تخرج عن المدرج";
    case "taxi_excursion": return "لا تخرج عن الممرات والمدرج";
    case "overspeed": return `لا تتجاوز ${row(P, "spd.vne")}`;
    default: return "";
  }
}
/** The criteria a briefing names (ق172): the mission's own first three (the limits set "@limits" told apart in one line). */
export function mainCriteria(def, n = 3) {
  const own = (def && def.criteria ? def.criteria : []).filter((c) => typeof c === "string" && !c.startsWith("@"));
  return { ids: own.slice(0, n), more: Math.max(0, own.length - n), limits: !!(def && def.criteria && def.criteria.includes("@limits")) };
}

// ---- the ladder (ق171)
/** ladderHTML({ missions, P, summary, isOpen }) → the ladder of graded missions: the number, the title, a line under it, the best
 *  grade and the attempts (the logbook's summary), a lock with the mission it waits for */
export function ladderHTML({ missions, P, summary = null, isOpen = () => true }) {
  const list = (missions.missions || []).filter((m) => m.graded !== false);
  const byId = new Map(list.map((m) => [m.id, m]));
  const rows = list.map((m) => {
    const s = summary && summary.missions && summary.missions[m.id];
    const open = isOpen(m.id);
    const wind = windOf(P, m);
    const sub = isNum(wind) ? (wind > 0 ? `ريح جانبية ${ltr(NF0.format(wind) + " kt")}` : "بلا ريح جانبية") : `${esc((SYS_AR[m.start && m.start.sys] || [""])[0])}${m.start && m.start.teleport ? " · " + placeOf(m.start.teleport)[0] : ""}`;
    const grade = s && s.best ? `<span class="fl-log-g fl-log-g-${s.best.toLowerCase()}" aria-label="أفضل درجة ${esc(s.best)}">${ltr(s.best)}</span>` : `<span class="fl-log-g fl-log-g-none" aria-label="بلا درجة بعد">—</span>`;
    const tries = s && s.n ? `<span class="fl-mis-n">${ltr(NF0.format(s.n))} ${s.n === 1 ? "محاولة" : "محاولات"}</span>` : "";
    const after = m.unlock && byId.get(m.unlock.after);
    const lock = open ? "" : `<span class="fl-mis-lock"><span class="fl-lk" aria-hidden="true">${LOCK_SVG}</span> بعد «${after ? missionName(P, after)[0] : esc(m.unlock.after)}» بدرجة ${ltr(m.unlock.min_grade || "C")} أو أعلى</span>`;
    const inner = `<span class="fl-mis-num">${ltr(String(m.n))}</span><span class="fl-mis-txt"><span class="fl-mis-t"${en(missionName(P, m)[1])}>${missionName(P, m)[0]}</span><span class="fl-mis-s">${sub}</span>${lock}</span><span class="fl-mis-g">${grade}${tries}</span>`;
    return `<li>${open ? `<a class="fl-mis" href="#mission-${esc(m.id)}" data-mission="${esc(m.id)}">${inner}</a>` : `<div class="fl-mis" data-mission="${esc(m.id)}" aria-disabled="true">${inner}</div>`}</li>`;
  });
  return `<section class="fl-ladder" aria-labelledby="flLadT"><h2 id="flLadT"${en("Missions")}>المهمات</h2><p class="muted">كل مهمة تُفتح بعد سابقتها بدرجة <bdi dir="ltr">C</bdi> أو أعلى. الدرجة من <bdi dir="ltr">100</bdi> نقطة: <bdi dir="ltr">S</bdi> ثم <bdi dir="ltr">A</bdi> ثم <bdi dir="ltr">B</bdi> ثم <bdi dir="ltr">C</bdi>.</p><ol class="fl-mis-list">${rows.join("")}</ol></section>`;
}

// ---- the briefing (ق172)
/** the criteria not listed, counted as Arabic counts: one, two (the dual), 3 to 10 (the plural), 11 and more (the singular) */
export const moreWords = (n) => n === 1 ? "ومعيار آخر يظهر" : n === 2 ? "ومعياران آخران يظهران" : n <= 10 ? `و${ltr(String(n))} معايير أخرى تظهر` : `و${ltr(String(n))} معياراً آخر يظهر`;
/** briefHTML({ def, P, texts, setup, qnh_inhg, time, aids, paid, ctx }) → the briefing: the goal (paid, or a placeholder), the
 *  weather (the mission's wind from setup(), the field's QNH, the time of day of the settings), the start, the three criteria with
 *  their rules, the aid levels, «ابدأ». texts = modes.flight_game, mfd = modes.mfd_checklists (the lists' names) */
export function briefHTML({ def, P, texts = null, mfd = null, setup = null, qnh_inhg = null, time = "day", aids = "all", ctx = {}, attempt = 1 }) {
  const fg = texts && texts.missions && texts.missions[def.id];
  const goal = fg && typeof fg.fg_brief_ar === "string" && fg.fg_brief_ar
    ? `<p class="fl-br-goal"${en(typeof fg.fg_brief_en === "string" ? fg.fg_brief_en : "")}>${bidi(fg.fg_brief_ar)}</p>`
    : `<p class="fl-br-goal fl-br-wait" data-placeholder>نص الإيجاز لم يصل من الخادم بعد. المعايير والطقس أدناه كاملة، ويمكنك البدء.</p>`;
  const w = setup && setup.wind;
  const wind = w && isNum(w.kt) && w.kt > 0 ? `من ${ltr(String(Math.round(w.dir_deg) % 360 || 360).padStart(3, "0") + "°")} بسرعة ${ltr(NF0.format(w.kt) + " kt")}` : "هادئة";
  const qnh = isNum(qnh_inhg) ? ltr(NF2.format(qnh_inhg) + " inHg") : "—";
  const [tAr, tEn] = TIME_AR[time] || TIME_AR.day;
  const st = def.start || {}, [pl] = placeOf(st.teleport), [sy] = SYS_AR[st.sys] || [""];
  const mc = mainCriteria(def);
  const crit = mc.ids.map((id) => {
    const note = verifiedRows(P, id, ctx) ? "" : ' <span class="chip warn" title="Not deducted: its limit is under review" data-en="Note only">ملاحظة فقط</span>';
    const r = ruleHTML(id, P, ctx);
    return `<li data-crit="${esc(id)}"><strong${en(critEn(id))}>${critName(id, mfd)}</strong>${note}${r ? `<span class="fl-br-rule">${r}</span>` : ""}</li>`;
  }).join("");
  const extra = (mc.more ? `<li class="fl-br-more">${moreWords(mc.more)} في التقييم.</li>` : "")
    + (mc.limits ? `<li class="fl-br-more">وحدود الطائرة والمحرك طوال المهمة: السرعة القصوى، سرعة القلابات، حمل الجاذبية، الانهيار، المحرك.</li>` : "");
  const levels = ((def.aids && def.aids.levels) || ["all", "some", "none"]).map((k) => `<label class="fl-br-lv"><input type="radio" name="aids" value="${esc(k)}"${k === aids ? " checked" : ""}> <span><strong${en((LEVEL_AR[k] || [k, k, k])[2])}>${esc((LEVEL_AR[k] || [k])[0])}</strong>: ${esc((LEVEL_AR[k] || ["", ""])[1])}</span></label>`).join("");
  return `<section class="fl-brief" aria-labelledby="flBrT">
<p class="fl-br-k"><span${en("Mission")}>المهمة</span> ${ltr(String(def.n))}${attempt > 1 ? ` · <span${en("Attempt")}>المحاولة</span> ${ltr(String(attempt))}` : ""}</p>
<h2 id="flBrT"${en(def.title_en)}>${esc(def.title_ar)}</h2>
<h3${en("Goal")}>الهدف</h3>${goal}
<h3${en("Weather and start")}>الطقس والبداية</h3>
<dl class="fl-br-wx"><div><dt${en("Wind")}>الريح</dt><dd>${wind}</dd></div><div><dt${en("Altimeter")}>الضغط <span class="fl-log-note">(${ltr("QNH")})</span></dt><dd>${qnh}</dd></div><div><dt${en("Time of day")}>الوقت</dt><dd${en(tEn)}>${esc(tAr)}</dd></div><div><dt${en("Start")}>البداية</dt><dd>${esc(sy)}${pl ? "، " + pl : ""}</dd></div>${planHTML({ def, P, ctx })}</dl>
<h3${en("How you are graded")}>كيف تُقيَّم</h3><ul class="fl-br-crit">${crit}${extra}</ul>
<fieldset class="fl-br-aids"><legend${en("Aids")}>المساعدة</legend>${levels}<p class="fl-log-note">الدرجة ${ltr("S")} تحتاج مهمة بلا تذكير ولا «خذني إليه».</p></fieldset>
<div class="fl-br-btns"><button type="button" class="btn" data-go${en("Start")}>ابدأ</button><a class="btn ghost" href="#missions" data-nav${en("All missions")}>كل المهمات</a></div>
</section>`;
}

// ---- the play screen (ق173)
/** itemHTML(cur, { texts, byId, fmt }) → the text of the checklist item the pilot is on: the subscriber's line (and its action),
 *  else the name of its control (public), else its id */
export function itemHTML(cur, { texts = null, byId = null, fmt = bidi } = {}) {
  if (!cur || !cur.item) return "";
  const L = texts && texts.lines && texts.lines[cur.item];
  if (L && typeof L.chk_line_ar === "string" && L.chk_line_ar) return `${fmt(L.chk_line_ar)}${typeof L.chk_act_ar === "string" && L.chk_act_ar ? `: <span class="fl-chk-a">${fmt(L.chk_act_ar)}</span>` : ""}`;
  const c = byId && cur.control && byId.get(cur.control);
  return c && c.name_ar ? bidi(c.name_ar) : ltr(cur.item);
}
/** topHTML({ phase, itemHtml, walk }) → the play screen's one line: the phase, then the item (or the walk-around's progress) */
export function topHTML({ phase, itemHtml = "", walk = null }) {
  const ph = `<span class="fl-mt-ph"${en(PHASE_EN[phase] || phase || "")}>${esc(PHASE_AR[phase] || phase || "")}</span>`;
  const what = walk ? `<span class="fl-mt-it">الجولة: ${ltr(`${walk.marked}/${walk.total}`)} نقطة</span>` : itemHtml ? `<span class="fl-mt-it">${itemHtml}</span>` : "";
  return `${ph}${what ? `<span class="fl-mt-c">: </span>${what}` : ""}`;
}
/** coachHTML(line, texts) → the coach's line: the subscriber's words for its rule, else a placeholder */
export function coachHTML(line, texts = null) {
  if (!line) return "";
  const t = texts && texts.coach && texts.coach[line.rule];
  const words = t && typeof t.fg_line_ar === "string" && t.fg_line_ar ? bidi(t.fg_line_ar) : `<span data-placeholder>${line.cls === "hint" ? "تذكير" : "تنبيه"} من المدرّب (نصّه لم يصل من الخادم)</span>`;
  const enW = t && typeof t.fg_line_en === "string" ? t.fg_line_en : "";
  return `<span class="fl-co-k" aria-hidden="true">${line.cls === "hint" ? HINT_SVG : WARN_SVG}</span><span class="fl-co-t"${en(enW)}>${words}</span>`;
}
/** progressHTML(state) → the mission's phases as a short line: «المرحلة 3 من 9» and a bar */
export function progressHTML(st) {
  if (!st || !Array.isArray(st.phases) || !st.phases.length) return "";
  const list = st.phases.filter((p) => p !== "done"), i = Math.max(0, list.indexOf(st.phase));
  const n = st.phase === "done" ? list.length : i + 1;
  return `<p class="fl-mp-prog"><span>المرحلة ${ltr(`${n}/${list.length}`)}</span>: <strong${en(PHASE_EN[st.phase] || "")}>${esc(PHASE_AR[st.phase] || st.phase || "")}</strong></p><progress class="fl-mp-bar" max="${list.length}" value="${n}" aria-hidden="true"></progress>`;
}

// ---- the debrief (ق174, ق264)
const LIMITS_HINT = new Set(["overspeed", "flap_overspeed", "over_g", "stall", "crash", "eng_rpm", "eng_cht", "eng_oil_t", "eng_oil_p_hi", "eng_oil_p_lo"]);
// «اللي تحسّنه المرة الجاية»: one sentence for each criterion the missions name, ours and public (no number: the row beside it has the
// measured value and the limit; the subscriber's tip comes beside it). The heaviest first: two criteria that cost the same are told apart
// by this order. "chk" = any checklist, its name goes with it. A key «id.rule» is the same criterion failed that way
export const IMPROVE_AR = {
  crash: "راقب السرعة ومعدل النزول قريباً من الأرض، وإذا لم يثبت الاقتراب ألغِ الهبوط واصعد.",
  stall: "أول ما تسمع تحذير الانهيار أنزل الأنف حتى يسكت التحذير، وبعدها عدّل الجناحين وزد القدرة.",
  over_g: "حرّك المقود بهدوء، خصوصاً والسرعة عالية: السحب القوي هو الذي يرفع الحمل.",
  overspeed: "في النزول قلّل القدرة وارفع الأنف بهدوء قبل أن تقترب السرعة من الخط الأحمر.",
  touchdown_sink: ADVICE_AR.hard,
  excursion: ADVICE_AR.excursion,
  tail_strike: ADVICE_AR.tail_strike,
  preflight_defect: "امشِ الجولة بالترتيب، وانظر حالة كل نقطة قبل أن تعلّم عليها.",
  hold_short: "خفّف قبل خط الانتظار بمسافة، وتوقف والطائرة كلها خلفه.",
  taxi_excursion: "امشِ أبطأ في التاكسي، وأبقِ عجلة الأنف على خط الوسط، وخفّف قبل كل انعطاف.",
  flap_overspeed: "انظر السرعة قبل أن تنزل القلابات: لازم تكون ضمن حد الدرجة التي تختارها.",
  touchdown_zone: "اختر نقطة التصويب من بعيد وأبقها ثابتة في الزجاج حتى التسوية.",
  "touchdown_zone.td_short": "إذا رأيت نقطة التصويب تصعد في الزجاج فأنت نازل قبلها: زد القدرة قليلاً وأبقها ثابتة.",
  "touchdown_zone.td_long": "إذا رأيت نقطة التصويب تنزل في الزجاج فستتجاوزها: قلّل القدرة قليلاً، وإذا بقيت عالياً ألغِ الهبوط.",
  approach_spd: "ثبّت سرعة الاقتراب من بدايته، بتعديلات صغيرة للأنف والقدرة معاً.",
  best_glide: "إذا سكت المحرك أنزل الأنف فوراً وثبّت سرعة الانزلاق، وبعدها اختر مكان الهبوط.",
  takeoff_vy: "بعد الإقلاع ثبّت الأنف على وضع الصعود، وانتظر السرعة تستقر، ثم اضبط التريم.",
  goaround_vy: "عند الإلغاء: القدرة كاملة أولاً، ثم الأنف على وضع الصعود، ثم القلابات بالتدريج.",
  pattern_alt: "ثبّت ارتفاع الدورة قبل أن تنشغل بشيء ثانٍ، وراجع عدّاد الارتفاع كل قليل.",
  pattern_spd: "اضبط القدرة أول ما تستوي في الضلع الموازي، واتركها تستقر قبل أن تعدّلها ثانية.",
  nav_route: "قارن مكانك بالمسار كل قليل، وعدّل اتجاهك على الريح من بداية الضلع.",
  nav_alt: "ثبّت الارتفاع ثم اضبط التريم، وراجع عدّاد الارتفاع مع كل نظرة على الشاشة.",
  nav_hdg: "صحّح الاتجاه بميلان خفيف أول ما يبدأ ينحرف.",
  nav_eta: "سجّل وقتك عند كل نقطة، واحسب وقت النقطة التالية من سرعتك الأرضية.",
  preflight_covers: "لف لفة أخيرة حول الطائرة قبل أن تركب، وتأكد أن الأغطية والمرابط والحواجز كلها مرفوعة.",
  runup_check: "افحص كل مغناطيس وحده، وارجع إلى BOTH بينهما، وانظر هبوط الدورات في كل مرة.",
  brake_check: "أول ما تتحرك الطائرة اضغط الفرامل بخفة وتأكد أنها تمسك، ثم أكمل.",
  chk: "افتح القائمة أول ما تبدأ مرحلتها، وامشِ عليها بنداً بنداً، ولا تنتقل قبل آخر بند.",
  "chk.chk_order": "امشِ على القائمة من أولها بترتيبها، حتى لو عرفت البنود غيباً.",
  eng_rpm: "انتبه لعدّاد الدورات في النزول، وقلّل الخانق قبل أن تصل الخط الأحمر.",
  eng_cht: "إذا صعدت حرارة الأسطوانات زد السرعة حتى يبرّدها الهواء، وأغنِ الخليط.",
  eng_oil_t: "إذا صعدت حرارة الزيت قلّل القدرة وزد السرعة حتى يبرد المحرك.",
  eng_oil_p_lo: "راقب ضغط الزيت بعد التشغيل: إذا لم يصعد أطفئ المحرك وابحث عن السبب.",
  eng_oil_p_hi: "اترك المحرك يسخن على دورات هادئة قبل القدرة العالية: الزيت البارد يرفع الضغط.",
};
// what went past the aircraft's or the runway's limits is said before the grade: «خلصت المهمة» alone would sound like a good landing
const HARM_AR = { crash: "تحطّمت الطائرة", touchdown_sink: "هبوط قاسٍ", excursion: "خرجت العجلات من المدرج", tail_strike: "ضرب الذيل بالمدرج" };
const LEG_AR = "طر الدورة بكل أضلاعها ومراحلها، حتى ينقاس هذا المعيار أيضاً.";   // leg_missed (ق216): the flight passed it over
const ORDER = Object.keys(IMPROVE_AR), base = (id) => (String(id).startsWith("chk.") ? "chk" : id);
const adviceOf = (c) => (c.rule_id === "leg_missed" ? LEG_AR : IMPROVE_AR[`${base(c.id)}.${c.rule_id}`] || IMPROVE_AR[base(c.id)] || "");
// how much of what is allowed a passed criterion used (1 = at its limit); null = it has no figure to say it with
function usedOf(c) {
  const l = c.limit, ms = (Array.isArray(c.measured) ? c.measured : [c.measured]).filter(isNum), k = (CRITERIA[c.id] || {}).kind;
  if (!ms.length) return null;
  if (Array.isArray(l) && l.length === 2 && l.every(isNum) && l[1] > l[0]) { const mid = (l[0] + l[1]) / 2; return Math.max(...ms.map((x) => Math.abs(x - mid))) / ((l[1] - l[0]) / 2); }
  return isNum(l) && l > 0 && (k === "max" || k === "sink" || k === "brake" || (k === "measure" && CRITERIA[c.id].max)) ? Math.max(...ms.map(Math.abs)) / l : null;
}
/** improveOf(result) -> { id, st: "failed" | "note" | "near" | "clean", c }: what to better next time: the criterion not met that did
 *  the most harm (HARM_AR, though its row may cost nothing yet), then the one that cost the most, else one met with a remark, else the one met nearest its limit; "clean" when none of them says anything */
export function improveOf(result) {
  const judged = ((result && result.criteria) || []).filter((c) => c.rule_id !== "not_judged" && adviceOf(c));
  const rank = (c) => { const i = ORDER.indexOf(base(c.id)); return i < 0 ? ORDER.length : i; };
  const failed = judged.filter((c) => c.pass === false).sort((a, b) => (HARM_AR[b.id] ? 1 : 0) - (HARM_AR[a.id] ? 1 : 0) || (b.deducted || 0) - (a.deducted || 0) || rank(a) - rank(b));
  if (failed.length) return { id: failed[0].id, st: "failed", c: failed[0] };
  const note = judged.filter((c) => c.coach).sort((a, b) => rank(a) - rank(b));
  if (note.length) return { id: note[0].id, st: "note", c: note[0] };
  const near = judged.map((c) => [c, LIMITS_HINT.has(c.id) ? null : usedOf(c)]).filter(([, u]) => u != null).sort((a, b) => b[1] - a[1]);
  return near.length ? { id: near[0][0].id, st: "near", c: near[0][0] } : { id: null, st: "clean", c: null };
}
function improveHTML(r, mfd) {
  const x = improveOf(r);
  const say = x.st === "failed" ? `${critName(x.id, mfd)}. ` : x.st === "note" ? `كل المعايير نجحت، وبقيت ملاحظة على «${critName(x.id, mfd)}». ` : x.st === "near" ? `كل المعايير نجحت، وأقربها إلى الحد «${critName(x.id, mfd)}». ` : "";
  return `<p class="fl-db-better" data-improve="${esc(x.id || "")}"><strong>اللي تحسّنه المرة الجاية:</strong> ${say}${x.c ? bidi(adviceOf(x.c)) : r.aids > 0 ? "كل المعايير نجحت: جرّبها مرة بلا مساعدة." : "كل المعايير نجحت: ثبّت هذا المستوى وانتقل إلى ما بعدها."}</p>`;
}
function measuredHTML(c, P) {
  const id = c.id;
  if (id === "preflight_defect") return c.measured === 1 ? "أُصلح" : c.measured === 0 ? "لم يُصلح" : "—";
  if (id === "preflight_covers") return isNum(c.measured) ? `${ltr(NF0.format(c.measured))} بقي` : "—";
  if (id === "runup_check") return isNum(c.measured) ? `${ltr(`${NF0.format(c.measured)}/2`)}` : "—";
  if (id.startsWith("chk.")) return isNum(c.measured) ? `${ltr(NF0.format(c.measured))} فاتك` : "—";
  if (id === "crash") return c.measured ? ltr(String(c.measured)) : "—";
  const d = CRITERIA[id] || {};
  if (d.kind === "event" && !d.limit) {   // no limit beside it, so the row says itself what the number is (a stall has none: R-MP-5)
    const v = span(c.measured), n = (row) => ltr(`${v} ${unitOf(P, row)}`);
    if (v == null) return "—";
    return id === "excursion" || id === "taxi_excursion" ? `السرعة ${n("limit.excursion_kt")} حين خرجت العجلات إلى العشب` : id === "tail_strike" ? `زاوية الأنف ${ltr(`${v}°`)}`
      : id === "flap_overspeed" ? n("spd.vfe_10") : id === "over_g" ? n("load.pos_flaps_up") : "—";
  }
  const u = d.kind === "band" || d.kind === "touchdown" ? unitOf(P, d.acs) : d.kind === "sink" ? unitOf(P, "limit.sink_fps") : d.kind === "brake" ? unitOf(P, "score.brake_check_s")
    : (d.kind === "max" || d.kind === "min") ? unitOf(P, Array.isArray(d.limit) ? d.limit[0] : d.limit) : d.kind === "event" && d.limit ? unitOf(P, d.limit)
    : id === "hold_short" ? "ft" : id === "nav_route" || id === "nav_eta" ? unitOf(P, d.acs) : "";
  const m = span(c.measured), l = span(c.limit);
  return `${m != null ? ltr(`${m} ${u}`.trim()) : "—"}${l != null ? ` <span class="fl-db-lim">(الحد ${ltr(`${l} ${u}`.trim())})</span>` : ""}`;
}
const FULL_ID = "m9_full";   // its card has a title of its own
/** debriefHTML({ def, result, step, self, texts, P, saved, next, mfd }) → the debrief, in the end card's shell (endcard.js): «خلصت المهمة»
 *  and its name; first «كيف كان طيرانك؟», then the grade, what to better next time (beside the subscriber's tip), each criterion a row
 *  (passed or not in a mark and a word, measured, limit, the points it cost, «ملاحظة فقط» when its row is not verified), the logbook.
 *  saved: logbook.js record()'s answer or { ok, stamp, text? }. The buttons at the foot: data-db-next (only with `next`), -again, -log, -leave */
export function debriefHTML({ def, result, step = "self", self = null, texts = null, P, saved = null, next = null, mfd = null }) {
  const [nmAr, nmEn] = missionName(P, def), nx = next ? missionName(P, next) : null, full = def.id === FULL_ID;
  const shell = { kind: "mission", id: "flDbT", mark: MARK.ok, title: `<span${en(full ? "Full flight complete" : "Mission complete")}>${full ? "خلصت الرحلة الكاملة" : "خلصت المهمة"}</span> <span class="fl-end-nm"${en(nmEn)}>${nmAr}</span>` };
  const out = `<button type="button" class="btn ghost fl-wayout" data-wayout${en("Back")}>رجوع</button>`;   // the bar's way out, under this dialog (flight.css shows it where the bar has one)
  if (step === "self") {
    return cardHTML({ ...shell, note: false, body: `<p id="flDbD" class="fl-end-lead"${en("Before the grade: how did you fly?")}>قبل الدرجة: كيف كان طيرانك برأيك؟</p>`,
      foot: `<div class="fl-db-self" role="group" aria-labelledby="flDbD">${SELF.map(([k, ar, e]) => `<button type="button" class="btn ghost" data-self="${k}"${en(e)}>${esc(ar)}</button>`).join("")}</div>${out}` });
  }
  const r = result || { points: null, grade: null, criteria: [] }, all = r.criteria || [];
  const judged = all.filter((c) => c.rule_id !== "not_judged"), left = all.filter((c) => c.rule_id === "not_judged");
  const quiet = judged.filter((c) => LIMITS_HINT.has(c.id) && c.pass !== false && !c.coach);
  const shown = judged.filter((c) => !quiet.includes(c)).sort((a, b) => (a.pass === false ? 0 : a.coach ? 1 : 2) - (b.pass === false ? 0 : b.coach ? 1 : 2));
  const rowOf = (c) => {
    const cls = c.pass === false ? "bad" : c.coach ? "note" : "ok";
    const ded = c.deducted > 0 ? `<span class="fl-db-ded">${ltr("-" + NF0.format(c.deducted))}</span>` : c.pass === false && !c.verified ? '<span class="chip warn" title="Not deducted: its limit is under review" data-en="Note only">ملاحظة فقط</span>' : "";
    const got = measuredHTML(c, P).replace(/^— (?=<span)/, ""), num = got !== "—";   // nothing measured: its limit alone, or nothing
    const need = cls === "ok" || c.limit != null && num ? "" : ruleHTML(c.id, P);   // no figure for its limit: what was asked for, in words
    return `<li class="fl-db-c" data-crit="${esc(c.id)}" data-st="${cls}"><span class="fl-db-i">${MARK[cls]}</span><span class="fl-db-n"${en(critEn(c.id))}>${critName(c.id, mfd)}</span><span class="fl-db-p"><span>${{ bad: "ما نجح", note: "نجح، مع ملاحظة", ok: "نجح" }[cls]}</span>${ded}</span><span class="fl-db-x">${num ? `<span class="fl-db-m">${got}</span> · ` : ""}<span class="fl-db-r">${esc(RULE_AR[c.rule_id] || c.rule_id)}</span>${need ? `<span class="fl-db-need"> · المطلوب: ${need}</span>` : ""}</span></li>`;
  };
  const more = (sum, rows) => `<details class="fl-db-more"><summary><span>${sum}</span></summary><ul class="fl-db-list">${rows}</ul></details>`;
  const rows = shown.map(rowOf).join("");
  const fg = texts && texts.missions && texts.missions[def.id];
  const tip = fg && typeof fg.fg_tip_ar === "string" && fg.fg_tip_ar ? `<p class="fl-db-tip"${en(typeof fg.fg_tip_en === "string" ? fg.fg_tip_en : "")}><strong>نصيحة:</strong> ${bidi(fg.fg_tip_ar)}</p>`
    : `<p class="fl-db-tip" data-placeholder><strong>نصيحة:</strong> نص النصيحة لم يصل من الخادم بعد.</p>`;
  const selfW = (SELF.find((x) => x[0] === self) || [null, ""])[1];
  const g = r.grade || "—", harm = judged.filter((c) => c.pass === false && HARM_AR[c.id]).map((c) => HARM_AR[c.id]), passed = judged.filter((c) => c.pass !== false).length;
  const body = `${harm.length ? `<p class="fl-end-warn">${WARN_SVG}<span>الرحلة ما كانت كلها ضمن الحدود: ${harm.join("، ")}.</span></p>` : ""}
<div class="fl-db-top"><span class="fl-db-g fl-log-g fl-log-g-${esc(String(g).toLowerCase())}" aria-label="الدرجة ${esc(g)}">${ltr(g)}</span><div><p class="fl-db-pts">${isNum(r.points) ? `${ltr(`${NF0.format(r.points)}/100`)} نقطة` : ""}${GRADE_AR[g] ? ` · ${esc(GRADE_AR[g])}` : ""}</p>${judged.length ? `<p>المعايير: نجح ${ltr(String(passed))} من ${ltr(String(judged.length))}</p>` : ""}${selfW ? `<p class="fl-log-note">قيّمت طيرانك: ${esc(selfW)}</p>` : ""}${r.aids ? `<p class="fl-log-note">استعملت المساعدة ${ltr(NF0.format(r.aids))} ${r.aids === 1 ? "مرة" : "مرات"}.</p>` : ""}</div></div>
<div class="fl-db-2">${judged.length ? improveHTML(r, mfd) : ""}${tip}</div>
<ul class="fl-db-list">${rows || (judged.length ? "" : '<li class="fl-db-c" data-st="ok"><span class="fl-db-n">لم يُقَس شيء في هذه الرحلة.</span></li>')}</ul>${quiet.length ? more(`حدود الطائرة والمحرك: لم تتجاوز أياً منها (${ltr(String(quiet.length))}).`, quiet.map(rowOf).join("")) : ""}${left.length ? more(`${ltr(String(left.length))} ${left.length === 1 ? "معيار لم يُقَس" : "معايير لم تُقَس"} في هذه الرحلة.`, left.map((c) => `<li class="fl-db-c" data-crit="${esc(c.id)}" data-st="none"><span class="fl-db-i">${MARK.none}</span><span class="fl-db-n"${en(critEn(c.id))}>${critName(c.id, mfd)}</span></li>`).join("")) : ""}
${savedHTML(saved)}`;
  const foot = `${next ? `<button type="button" class="btn" data-db-next="${esc(next.id)}"${en("Next: " + nx[1])}><span>المهمة التالية <span class="fl-end-nx">${nx[0]}</span></span></button>` : ""}<button type="button" class="btn${next ? " ghost" : ""}" data-db-again${en("Again")}>أعد المهمة</button><button type="button" class="btn ghost" data-db-log${en("Logbook")}>دفتر الطيار</button><button type="button" class="btn ghost" data-db-leave${en("All missions")}>كل المهمات</button>${out}`;
  return cardHTML({ ...shell, ...(harm.length ? { tone: "warn", mark: MARK.note } : {}), body, foot });
}
