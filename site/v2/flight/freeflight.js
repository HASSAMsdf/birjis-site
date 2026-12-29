// The free flight screen's pure parts (Phase 5, W7; docs/flight-contract.md «Phase 5, core (free flight)»; decisions
// ق138–ق149): the start choices, the words of the screen (the state chip, the touchdown and other flight-model toasts, the
// crash screen's cause) and the render blend of the two last states. No DOM, no three.js, no JSON import, no clock, no
// randomness: tests/sim/freeflight.test.mjs runs it in Node, and site/v2/flight/main.js draws what it returns.
//
//   freeStarts(world, P) → [{ id, teleport, sys, park, thr, air, title, note }]   the seven starts of the home airport (its
//        runway end with an ILS, else its first end): ramp cold and dark, ramp with the engine running, the hold-short
//        line, lined up, 3 NM final, downwind, cruise at sys.air_start's altitude. teleport = a sim/hook.js teleport name;
//        sys = the systems' start for a fresh systems object ("cold" | "running"; the hook's trim makes the "air" start of
//        an air teleport itself); park = the parking brake after the teleport (null: as the teleport leaves it, SET on the
//        ground); thr = the throttle of a running start on the ground (ق162): "ground" = the systems' running start's own
//        (the middle of engine.ground_rpm, the IM's 800–1000 RPM for ground operations), the parking brake holding it;
//        "idle" = closed, as the teleport leaves it (lined up with the brakes released: it stands still at the threshold);
//        null in the air and on a cold start; title / note = text parts (below)
//   startById(starts, id), hashOf(id) → "#fly-<id>", idOfHash(hash) → id | null
//   applyStart({ hook, loop, makeSys, onSys }, start) → hook.state()   a start (and «أعد»): below
//   nightLights(sys, time, level) → bool   dusk or night with the buses alive and every panel dimmer still at zero: turned up to level
//   parts: an array of Arabic strings and { ltr: text } (a Latin run, a number: one <bdi dir="ltr">); partsHTML(parts, esc)
//        → escaped HTML; partsText(parts) → plain text
//   stateParts({ crashed, held, paused, onGround, park }) → the state chip's parts ([] = no chip: held on the ground, where nothing needs saying)
//   fdmToast(ev, hard) → parts | null      a flight-model event as a toast (touchdown with its sink rate in ft/min,
//        tail_strike, runway_excursion, bounds, over_g); hard = a hard_landing event came with the touchdown
//   crashInfo(ev | crashed) → { title, cause, detail: parts | null }      the crash screen's words for a cause of sim/fdm.js
//        and sim/gear.js (terrain, gear_collapse, structural, prop_strike, belly, wingtip, nose_over)
//   blendKin(prev, cur, alpha) → kin       fdm.kin()-shaped: pos_w and t interpolated, q by normalised lerp on the short
//        arc, R_bn from it (sim/vec.js qToMat); prev null or alpha ≥ 1 → cur (loop.prevKin / loop.alpha)
//   FPM_PER_FPS                            60 (a unit conversion)

import { qToMat } from "../../../sim/vec.js";

export const FPM_PER_FPS = 60;
// the hook's final teleport is 3 NM out (sim/hook.js final_3nm_XX): the number in its name, shown in the start's title
const FINAL_NM = 3;
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const L = (t) => ({ ltr: String(t) });

// the runway end the starts use: the home airport's end with an ILS (the precision end), else its first end
export function homeEnd(world) {
  const apt = (world && world.airports && world.airports[0]) || null;
  if (!apt) throw new Error("freeflight: the world has no airport");
  const ends = (apt.runways || []).flatMap((r) => (r.ends || []).map((e) => e.id));
  if (!ends.length) throw new Error("freeflight: the home airport has no runway");
  const ils = (world.navaids || []).find((n) => n.apt === apt.ident && n.gs && ends.includes(n.rwy));
  return { apt, rwy: ils ? ils.rwy : ends[0] };
}

export function freeStarts(world, P) {
  const { rwy } = homeEnd(world);
  const cruiseFt = P && typeof P.v === "function" ? P.v("sys.air_start")[0] : null;
  const s = (id, teleport, sys, title, note, o = {}) => ({ id, teleport, sys, park: o.park || null, thr: o.thr || null, air: !!o.air, title, note });
  return [
    s("ramp_cold", "ramp", "cold", ["الساحة، والطائرة باردة ومطفأة"], ["شغّلها بنفسك من القمرة مفتاحاً مفتاحاً، ثم تاكسي إلى المدرج."]),
    s("ramp_run", "ramp", "running", ["الساحة، والمحرك يعمل"], ["فرامل الوقوف مشدودة: أطلقها من «الخليط» أو بـ", L("Shift+B"), " ثم تاكسي."], { thr: "ground" }),
    s("hold", `hold_${rwy}`, "running", ["خط الانتظار قبل المدرج ", L(rwy)], ["المحرك يعمل وفرامل الوقوف مشدودة، والطائرة خلف الخط."], { thr: "ground" }),
    s("lineup", `rwy_${rwy}`, "running", ["على المدرج ", L(rwy), "، جاهزة للإقلاع"], ["على المحور عند العتبة، والفرامل محرّرة: زد الخانق وانطلق."], { park: "OFF", thr: "idle" }),
    s("final", `final_${FINAL_NM}nm_${rwy}`, "cold", ["اقتراب نهائي على بعد ", L(FINAL_NM), " أميال بحرية من المدرج ", L(rwy)], ["على مسار الانزلاق، والقلابات منزلة كاملة."], { air: true }),
    s("downwind", `downwind_${rwy}`, "cold", ["ضلع الريح الخلفية للمدرج ", L(rwy)], ["على ارتفاع الدورة بمحاذاة العتبة، بلا قلابات."], { air: true }),
    s("cruise", "cruise_3000", "cold", ["طيران مستوٍ على ارتفاع ", L(cruiseFt), " قدم"], ["فوق المطار متجهاً مع المدرج، والطائرة متوازنة."], { air: true }),
  ];
}
export const startById = (starts, id) => starts.find((x) => x.id === id) || null;

// What the page does for a start choice and for «أعد» (the same start again, without a page reload): fresh systems of that
// start (a clean aircraft: no failure, switch or fuel of the last flight is kept), the teleport (an air one trims there and
// hands the page its "air" systems through the hook's onSys), the chocks out (the cockpit screen keeps them in; in flight they
// would hold the aircraft at the ramp), the parking brake as the start wants it, and the last flight's news drained.
//   ctx = { hook, loop, makeSys(start, env), onSys(sys) }  → hook.state()
export const GROUND_ENV = Object.freeze({ onGround: true, tas_ms: 0 });   // a running start on the ground: standing, no wind
export function applyStart(ctx, st) {
  const { hook, loop, makeSys, onSys } = ctx || {};
  if (!hook || !loop || typeof makeSys !== "function") throw new Error("freeflight: applyStart({ hook, loop, makeSys }, start)");
  if (!st || !st.teleport) throw new Error("freeflight: applyStart needs a start of freeStarts()");
  const sys = makeSys(st.sys, st.sys === "running" ? { ...GROUND_ENV } : undefined);
  const thrRun = sys.sw["eng.throttle"];   // a running start's throttle: the middle of engine.ground_rpm (sim/systems.js)
  loop.setSys(sys);
  if (onSys) onSys(sys);
  hook.teleport(st.teleport);
  loop.setChocks(false);
  if (st.park) loop.sys.set("ctl.park", st.park);
  // the ground teleport closes the throttle (standing still, review F5 of Phase 4); with the parking brake holding the aircraft,
  // a running start keeps the systems' ground RPM: at idle the alternator gives less than the loads and LOW VOLTS lights (IM)
  if (st.thr === "ground" && st.sys === "running" && !st.air && Number.isFinite(thrRun)) loop.sys.set("eng.throttle", thrRun);
  loop.events();
  return hook.state();
}
// a flight that begins at dusk or at night has its panel lit, as a pilot would leave it (ق245): the three dimmers of the panel's own
// lights, only while all of them are at zero (a dimmer that was moved stays as it is) and only on a live bus (a cold aircraft stays
// dark: its lights are the pilot's to turn on). The AVIONICS dimmer keeps its automatic end.
const PANEL_DIMS = ["dim.panel", "dim.pedestal", "dim.flood"];
export function nightLights(sys, time, level) {
  if (!sys || (time !== "dusk" && time !== "night") || !(level > 0)) return false;
  const E = sys.out && sys.out.elec;
  if (!E || !(E.mainV > 0) || PANEL_DIMS.some((k) => Number(sys.sw[k]) > 0)) return false;
  for (const k of PANEL_DIMS) sys.set(k, level);
  return true;
}
export const hashOf = (id) => `#fly-${id}`;
export function idOfHash(hash) {
  const m = /^#fly-([a-z_0-9]+)$/.exec(String(hash || ""));
  return m ? m[1] : null;
}

export function partsHTML(parts, esc) {
  return (parts || []).map((p) => (p && typeof p === "object" ? `<bdi dir="ltr">${esc(p.ltr)}</bdi>` : esc(p))).join("");
}
export const partsText = (parts) => (parts || []).map((p) => (p && typeof p === "object" ? p.ltr : p)).join("");

export function stateParts(o = {}) {
  if (o.crashed) return ["تحطّمت الطائرة"];
  if (o.held) return o.onGround ? [] : ["الطائرة ثابتة في الجو. اضغط «كمّل الطيران»"];
  if (o.paused) return ["متوقّف مؤقتاً"];
  if (o.onGround) return o.park ? ["على الأرض · فرامل الوقوف مشدودة"] : ["على الأرض"];
  return ["في الجو"];
}

const fpm = (fps) => Math.round(Math.max(0, Number(fps) || 0) * FPM_PER_FPS);
export function fdmToast(ev, hard = false) {
  if (!ev || typeof ev !== "object") return null;
  switch (ev.kind) {
    case "touchdown": return [hard ? "هبوط قاسٍ · " : "لامست العجلات الأرض · ", "معدل النزول ", L(fpm(ev.sink_fps)), " قدماً في الدقيقة"];
    case "tail_strike": return ["لمس الذيل الأرض (زاوية الأنف ", L(`${(Number(ev.pitch_deg) || 0).toFixed(1)}°`), ")"];
    case "runway_excursion": return ["خرجت العجلات عن المدرج إلى العشب"];
    case "bounds": return ["وصلت حدّ الخريطة: ارجع نحو المطار"];
    case "over_g": return ["تجاوزت حدّ حمل الجاذبية (", L(`${(Number(ev.nz) || 0).toFixed(1)} g`), ")"];
    default: return null;
  }
}

// the causes of sim/gear.js (terrain, gear_collapse, a contact's crash) and sim/fdm.js (structural)
const CAUSE_AR = {
  terrain: "اصطدمت الطائرة بالأرض: نزلت على عجلة بسرعة أكبر مما تتحمّله.",
  gear_collapse: "انهارت عجلة هبوط تحت حمل أكبر مما تتحمّله.",
  structural: "ضرر في هيكل الطائرة: حمل أكبر من حدّها، أو ارتطم الذيل بالأرض بقوة.",
  prop_strike: "ضربت المروحة الأرض.",
  belly: "ارتطم بطن الطائرة بالأرض.",
  wingtip: "لمس طرف الجناح الأرض.",
  nose_over: "انقلبت الطائرة على مقدّمتها.",
};
export const CRASH_CAUSES = Object.keys(CAUSE_AR);
export function crashInfo(c) {
  const cause = c && typeof c === "object" ? String(c.cause || "") : "";
  const detail = c && isNum(c.sink_fps) ? ["معدل النزول عند الارتطام ", L(fpm(c.sink_fps)), " قدماً في الدقيقة."]
    : c && isNum(c.nz) ? ["حمل الجاذبية ", L(`${c.nz.toFixed(1)} g`), "."] : null;
  return { title: "تحطّمت الطائرة", cause: CAUSE_AR[cause] || "توقّفت الرحلة: تحطّمت الطائرة.", detail, known: cause in CAUSE_AR };
}

export function blendKin(prev, cur, alpha) {
  if (!cur) return cur;
  if (!prev || !isNum(alpha) || alpha >= 1) return cur;
  const a = Math.max(0, alpha), b = 1 - a;
  const p = prev.pos_w, c = cur.pos_w;
  const pos_w = [p[0] * b + c[0] * a, p[1] * b + c[1] * a, p[2] * b + c[2] * a];
  let q0 = prev.q;
  const q1 = cur.q;
  if (q0[0] * q1[0] + q0[1] * q1[1] + q0[2] * q1[2] + q0[3] * q1[3] < 0) q0 = q0.map((v) => -v);   // the short arc
  const q = [0, 1, 2, 3].map((i) => q0[i] * b + q1[i] * a);
  const n = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  for (let i = 0; i < 4; i++) q[i] /= n;
  return { ...cur, t: prev.t * b + cur.t * a, pos_w, q, R_bn: qToMat(q), agl_m: isNum(prev.agl_m) && isNum(cur.agl_m) ? prev.agl_m * b + cur.agl_m * a : cur.agl_m };
}
