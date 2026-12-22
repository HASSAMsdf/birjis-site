// What a mission asks for, phase by phase, and where it ends (Phase 7, ق197): the same gates sim/mission.js waits for, said to the
// player. Before it the words of a phase were only its name, so after mission 2's run-up nothing said that the mission waits for the
// aircraft lined up on the runway, and mission 8 never named its route, its altitude or where the descent begins.
// Public UI labels (no paid text), pure: no DOM. Every number is a row of the values file or the mission's own data.
import { esc } from "./ui.js";

const NF0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const ltr = (s) => `<bdi dir="ltr">${esc(s)}</bdi>`;
const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const ft = (x) => NF0.format(x) + " ft";

// the words of the side the circuit turns to (ctx.traffic, the runway's own field in the world: sim/mission.js trafficOf), ق216
const SIDE = { L: ["يساراً", "left", "اليسار"], R: ["يميناً", "right", "اليمين"] };
/** The debrief's words for a criterion whose leg the flight passed over (sim/score.js rule leg_missed) */
export const LEG_MISSED_AR = "لم تطر هذا الجزء كما تطلبه المهمة";

const facts = ({ def, P, ctx = {} }) => {
  const dep = def.dep || {}, arr = def.arr || dep, lo = P.v("acs.pattern_alt_ft")[0];
  return {
    dep: String(dep.rwy || arr.rwy || ""), arr: String(arr.rwy || dep.rwy || ""), apt: String(arr.apt || ""),
    top: isNum(ctx.tpa_ft) ? ft(ctx.tpa_ft + lo) : "", tpa: isNum(ctx.tpa_ft) ? ft(ctx.tpa_ft) : "", crz: isNum(ctx.cruise_ft) ? ft(ctx.cruise_ft) : "",
    slow: `${P.v("game.mission.slow_kt")} kt`, vr: `${span(P.v("spd.rotate"))} kt`, glide: `${P.v("spd.best_glide")} kt`, down: `${P.v("game.mission.descent_nm")} NM`,
    fixes: (def.route || []).map((l) => l.fix || l.apt), side: SIDE[ctx.traffic] || null,
  };
};
const span = (v) => (Array.isArray(v) ? `${v[0]}–${v[v.length - 1]}` : String(v));

/** goalOf({ def, P, ctx, phase, phases }) → [Arabic HTML, English] of what ends this phase (null: its checklist says it all).
 *  phases = the runner's list now (a failure replaces its rest); ctx = { tpa_ft, cruise_ft, traffic: "L" | "R" } of the mission. */
export function goalOf({ def, P, ctx = {}, phase, phases = null }) {
  if (!def || !phase) return null;
  const F = facts({ def, P, ctx }), list = phases || (def.phases || []).map((p) => (typeof p === "string" ? p : p.id));
  const last = list[list.indexOf(phase) + 1] === "done", next = list[list.indexOf(phase) + 1];
  const to = F.side ? [` ${F.side[0]}`, ` ${F.side[1]}`] : ["", ""];   // « يساراً», " left"
  const end = (g) => (last ? [`${g[0]}: هنا تنتهي المهمة`, `${g[1]}: the mission ends here`] : g);
  switch (phase) {
    case "preflight": return ["دُر حول الطائرة كلها، ثم اصعد إليها", "Walk all the way round the aircraft, then climb aboard"];
    case "before_taxi": return last ? end(["أكمل قائمة ما بعد التشغيل", "Complete the after-start list"]) : ["أكمل القائمة، ثم افتح فرامل الوقوف وتحرّك", "Complete the list, then release the parking brake and taxi"];
    case "taxi": return [`تحرّك إلى خط الانتظار قبل المدرج ${ltr(F.dep)} وقف قبله`, `Taxi to the hold-short line of runway ${F.dep} and stop before it`];
    case "runup": return [`أكمل فحص المحرك، ثم افتح فرامل الوقوف وتحرّك إلى المدرج ${ltr(F.dep)}`, `Complete the run-up, then release the parking brake and taxi onto runway ${F.dep}`];
    case "before_takeoff": return last ? end([`اصطف على المدرج ${ltr(F.dep)} وقف`, `Line up on runway ${F.dep} and stop`]) : [`اصطف على المدرج ${ltr(F.dep)}، ثم ادفع الخانق كاملاً`, `Line up on runway ${F.dep}, then full throttle`];
    case "takeoff": return [`ارفع الأنف عند ${ltr(F.vr)} واصعد`, `Raise the nose at ${F.vr} and climb`];
    case "climb":
      if (last) return end([`اصعد بسرعة ${ltr("Vy")} إلى ${ltr(F.top)}`, `Climb at Vy to ${F.top}`]);
      if (next === "cruise") return [`اصعد إلى ${ltr(F.crz)} نحو ${ltr(F.fixes[0] || "")}`, `Climb to ${F.crz} toward ${F.fixes[0] || ""}`];
      if (next === "crosswind") return [`اصعد بسرعة ${ltr("Vy")}، ثم انعطف${to[0]} إلى الضلع العرضي`, `Climb at Vy, then turn${to[1]} onto the crosswind leg`];
      return [`اصعد بسرعة ${ltr("Vy")}`, "Climb at Vy"];
    case "crosswind": return [`انعطف${to[0]} إلى ضلع الريح الخلفية على ارتفاع الدورة ${ltr(F.tpa)}`, `Turn${to[1]} onto the downwind leg at the pattern altitude, ${F.tpa}`];
    case "downwind": return [`حاذِ نقطة الهبوط، ثم انزل وانعطف${to[0]} إلى الضلع القاعدي`, `Pass abeam the touchdown point, then descend and turn${to[1]} onto the base leg`];
    case "base": return [`انعطف${to[0]} إلى الاقتراب النهائي للمدرج ${ltr(F.arr)}`, `Turn${to[1]} onto the final approach of runway ${F.arr}`];
    case "approach": return [`اهبط على المدرج ${ltr(F.arr)}`, `Land on runway ${F.arr}`];
    case "go_around": return [`اصعد بسرعة ${ltr("Vy")}، ثم دُر${to[0]} وعد إلى الاقتراب النهائي للمدرج ${ltr(F.arr)}`, `Climb at Vy, then turn${to[1]} and fly round to the final approach of runway ${F.arr}`];
    case "landing": case "rollout": return end([`أبطئ على الأرض إلى أقل من ${ltr(F.slow)}`, `Slow down on the ground below ${F.slow}`]);
    case "taxi_in": return ["عد إلى الموقف، وقف، وثبّت فرامل الوقوف", "Taxi back to the ramp, stop and set the parking brake"];
    case "shutdown": return ["أطفئ المحرك والبطارية بالقائمة", "Shut the engine and the battery down with the list"];
    case "secure": return end(["أعد حاجز العجلات وغطاء أنبوب البيتو", "Put the chocks and the pitot tube cover back"]);
    case "cruise": return [`ابقَ على ${ltr(F.crz)}: إلى ${ltr(F.fixes.join(" → "))}، وانزل على بُعد ${ltr(F.down)} من ${ltr(F.apt)}`, `Hold ${F.crz}: to ${F.fixes.join(" → ")}, and descend ${F.down} from ${F.apt}`];
    case "descent": return [`انزل إلى ${ltr(F.apt)} واصطف مع المدرج ${ltr(F.arr)}`, `Descend to ${F.apt} and line up with runway ${F.arr}`];
    case "glide": return [`انزلق بسرعة ${ltr(F.glide)} واهبط أمامك`, `Glide at ${F.glide} and land ahead`];
    default: return null;
  }
}
/** The phase whose end is the mission's end (a planned failure's own list replaces the rest). */
export function lastPhase(def) {
  const f = (def.failures || []).find((x) => Array.isArray(x.then)), l = f ? f.then : (def.phases || []).map((p) => (typeof p === "string" ? p : p.id));
  return l.length > 1 && l[l.length - 1] === "done" ? l[l.length - 2] : null;
}
const row = (ar, enT, html, enV = "") => `<div><dt data-en="${esc(enT)}">${ar}</dt><dd${enV ? ` data-en="${esc(enV)}"` : ""}>${html}</dd></div>`;
/** planHTML({ def, P, ctx }) → the briefing's rows: the route with its altitude and its descent (a trip), the side and
 *  the altitude of a circuit, and where the mission ends */
export function planHTML({ def, P, ctx = {} }) {
  const F = facts({ def, P, ctx }), last = lastPhase(def), out = [];
  if (F.fixes.length) {
    out.push(row("المسار", "Route", ltr(`${def.dep.apt} ${F.dep} → ${F.fixes.join(" → ")} ${F.arr}`)));
    if (F.crz) out.push(row("ارتفاع الطيران", "Cruise altitude", `${ltr(F.crz)}، والنزول على بُعد ${ltr(F.down)} من ${ltr(F.apt)}`, `${F.crz}, descend ${F.down} from ${F.apt}`));
  }
  if (F.side && F.tpa && (def.phases || []).includes("downwind")) out.push(row("الدورة", "Circuit", `كل الانعطافات إلى ${F.side[2]}، على ارتفاع ${ltr(F.tpa)}`, `All turns to the ${F.side[1]}, at ${F.tpa}`));
  const E = {
    preflight: ["حين تصعد إلى الطائرة بعد الجولة", "When you climb aboard after the walk-around"],
    before_taxi: ["حين تكتمل قائمة ما بعد التشغيل", "When the after-start list is complete"],
    before_takeoff: [`بعد فحص المحرك، حين تصطف على المدرج ${ltr(F.dep)} وتقف`, `After the run-up, when you are lined up on runway ${F.dep} and stopped`],
    climb: [`حين تبلغ ${ltr(F.top)}`, `When you reach ${F.top}`],
    rollout: [`بعد الهبوط، حين تبطئ إلى أقل من ${ltr(F.slow)}`, `After the landing, when you slow down below ${F.slow}`],
    secure: ["حين تؤمّن الطائرة في موقفها وتعيد الحاجز والغطاء", "When the aircraft is secured on the ramp, the chocks and the cover back on"],
  }[last];
  if (E) out.push(row("تنتهي المهمة", "The mission ends", E[0], E[1]));
  return out.join("");
}
