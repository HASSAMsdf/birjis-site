// sim/assist.js — the coach of the missions (Phase 6, lane A part 2, M4; decision ق159). Pure: no DOM, no three.js, no
// time of day, no randomness, no file reading; the values come in through P (sim/params.js), the checklists' structure
// and the mission's view of the frame come in as arguments. Same input, same lines.
//
// The coach warns BEFORE a deduction: a band criterion drifting toward its tolerance's edge (sim/score.js edges(): the
// sample's distance from the middle, past game.coach.edge_frac of half the band), a criterion already outside while its
// grace runs (live()), a checklist item left behind (the runner's out_of_order event: the player did a later item), the
// flaps out near their limit speed (spd.vfe_10 / spd.vfe_full less game.coach.margin_kt), the speed near Vne, the stall
// horn in the air (above game.coach.quiet_agl_ft, not in the landing), an emergency list opened by a failure. With the
// aids at "all" it also reminds of the checklist item waiting (wrong for game.coach.item_wait_s): a hint, counted as an
// aid (ق150: an S needs none). At most one line in game.coach.min_gap_s; the same line (same cause) not again within
// game.coach.repeat_s, and never twice while its cause lasts. The line's rule is the key of its text: the paid texts
// live in content/c172/cockpit-modes.json flight_game.coach[rule] { fg_line_ar, fg_line_en }; this file holds none.
//
// createAssist({ P, level = "all", structure = null }) -> assist
//   update(view) -> lines   view = assistView(P, mission, snap, events): { t, phase, over, onGround, agl_ft, kias,
//                           flaps_deg, current, lists (the open checklists), edges, live, events, shown? }; shown false = the
//                           page hides the coach's line: no line, the item's waiting clock held. Each line { src: "assist", kind: "coach", rule, cls: "warn" |
//                           "hint", t, cause, criterion?, side?, list?, item?, target?, aid }; aid = a hint (the driver
//                           counts it: mission.aid("hint"))
//   takeMe(current)         «خذني إليه»: the control id of the item the pilot is on (current = mission.current()), or null
//                           (aids "none", or an item without a control)
//   level                   "all" | "some" (warnings only) | "none" (no line, no «خذني إليه»)
//   serialize() / restore(o)
// Exports beside it: COACH_RULES (every rule id, the text keys), LEVELS, quantityOf(criterionId), assistView(...),
// controlOf(structure, list, item), assistIssues(P) (tests).
import { CRITERIA, sampleOf } from "./score.js";

const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
function clone(o) {
  if (Array.isArray(o)) return o.map(clone);
  if (isObj(o)) { const r = {}; for (const k of Object.keys(o)) r[k] = clone(o[k]); return r; }
  return o;
}

export const LEVELS = ["all", "some", "none"];
// the rules in their order of priority (the first is said first when several are due in the same frame)
export const COACH_RULES = [
  "emergency", "stall_horn", "vne_near", "flap_speed",
  "speed_hi", "speed_lo", "alt_hi", "alt_lo", "hdg_hi", "hdg_lo", "bank_hi", "bank_lo", "eng_hi", "eng_lo", "power_lo", "agl_lo",
  "item_forgotten", "item_waiting",
];
const HINTS = new Set(["item_waiting"]);
const QUIET_PHASES = new Set(["landing", "rollout", "taxi_in", "shutdown", "secure", "done"]);
const ROWS = ["game.coach.min_gap_s", "game.coach.edge_frac", "game.coach.item_wait_s", "game.coach.margin_kt", "game.coach.quiet_agl_ft",
  "game.coach.repeat_s", "spd.vfe_10", "spd.vfe_full", "spd.vne", "flaps.positions"];

// what a criterion judges, as the coach says it: speed, altitude, heading, bank, an engine limit, power, height
export function quantityOf(id) {
  if (/^eng_/.test(id)) return "eng";
  if (id === "power_on_stall") return "power";
  if (id === "slow_stall_agl") return "agl";
  if (/_spd$|_vy$|_vx$|^best_glide$/.test(id)) return "speed";
  if (/_alt$/.test(id)) return "alt";
  if (/_hdg$/.test(id)) return "hdg";
  if (/_bank(_max)?$/.test(id)) return "bank";
  return null;
}
// the side of a criterion's deviation: a max limit is high, a min limit low, a band by the sign of the deviation
function sideOf(id, dev) {
  const k = CRITERIA[id] && CRITERIA[id].kind;
  if (k === "max") return "hi";
  if (k === "min") return "lo";
  return dev > 0 ? "hi" : "lo";
}

// the item's first control (the checklists' structure: groups[].lists[].items[].controls)
export function controlOf(structure, list, item) {
  for (const g of (structure && structure.groups) || []) for (const l of g.lists || []) {
    if (l.id !== list) continue;
    const it = (l.items || []).find((x) => x.id === item);
    return it && it.controls && it.controls.length ? it.controls[0] : null;
  }
  return null;
}

// the coach's view of one frame, from the mission (sim/mission.js) and the snapshot it was updated with
export function assistView(P, mission, snap, events = []) {
  const env = (snap && snap.env) || {}, sys = (snap && snap.sys) || {};
  const s = sampleOf(env, sys, P);
  return {
    t: env.t, phase: mission.phase, over: mission.over, onGround: !!env.onGround, agl_ft: env.agl_ft, kias: s.kias, flaps_deg: s.flaps,
    current: mission.current(), lists: mission.checklist.openLists(), edges: mission.edges(), live: mission.live(), events,
  };
}

export function createAssist({ P, level = "all", structure = null } = {}) {
  if (!P || typeof P.v !== "function") throw new Error("assist: needs the params");
  if (!LEVELS.includes(level)) throw new Error(`assist: unknown aid level ${level}`);
  const LEVEL = level;
  const V = (k) => P.v(k);
  const GAP = V("game.coach.min_gap_s"), EDGE = V("game.coach.edge_frac"), WAIT = V("game.coach.item_wait_s"), MARGIN = V("game.coach.margin_kt");
  const QUIET = V("game.coach.quiet_agl_ft"), REPEAT = V("game.coach.repeat_s");
  const F10 = V("flaps.positions")[1];

  // last: the time of the last line; said: key → its time; on: the keys said whose cause still lasts; pend: the lines of
  // an event not yet said (a gap); horn: the stall horn's state (from its events); wait: the item waiting and since when
  let S = { t: null, last: null, said: {}, on: {}, pend: [], horn: false, wait: null, n: 0 };

  function due(v) {
    const c = [];
    const add = (rule, o) => c.push({ rule, cls: HINTS.has(rule) ? "hint" : "warn", ...o });
    const air = !v.onGround;
    for (const e of v.events || []) {
      if (e.kind === "stall_horn") S.horn = !!e.on;
      if (e.kind === "failure_fired" && e.opens) S.pend.push({ rule: "emergency", cause: "failure", list: e.opens, key: `emergency:${e.opens}`, t0: v.t });
      if (e.kind === "out_of_order") S.pend.push({ rule: "item_forgotten", cause: "out_of_order", list: e.list, item: e.expected, target: controlOf(structure, e.list, e.expected), key: `forgot:${e.list}/${e.expected}`, t0: v.t });
    }
    // an event's line waits for the gap, while it still holds (a forgotten item not done since), at most repeat_s
    const cur = v.current;
    const open = (l) => !Array.isArray(v.lists) || v.lists.includes(l);
    S.pend = S.pend.filter((p) => v.t - p.t0 <= REPEAT && open(p.list) && (p.rule !== "item_forgotten" || !cur || cur.list !== p.list || cur.item === p.item));
    for (const p of S.pend) add(p.rule, { cause: p.cause, list: p.list, item: p.item, target: p.target, key: p.key });
    if (S.horn && air && Number(v.agl_ft) >= QUIET && !QUIET_PHASES.has(v.phase)) add("stall_horn", { cause: "horn", key: "stall_horn" });
    const kias = Number(v.kias);
    if (air && Number.isFinite(kias)) {
      if (kias >= V("spd.vne") - MARGIN) add("vne_near", { cause: "speed", key: "vne_near" });
      const fl = Number(v.flaps_deg) || 0;
      if (fl > 0.5 && kias >= (fl > F10 + 0.5 ? V("spd.vfe_full") : V("spd.vfe_10")) - MARGIN) add("flap_speed", { cause: "speed", key: "flap_speed" });
    }
    // outside a band or a limit, its grace running (not yet deducted); then near a band's edge, still inside
    for (const l of v.live || []) {
      const q = quantityOf(l.id);
      if (!q || l.failed) continue;
      const side = sideOf(l.id, l.dev);
      if (COACH_RULES.includes(`${q}_${side}`)) add(`${q}_${side}`, { cause: "out", criterion: l.id, side, key: `out:${l.id}:${side}` });
    }
    for (const e of v.edges || []) {
      const q = quantityOf(e.id);
      if (!q || !e.inside || !(e.frac >= EDGE)) continue;
      const side = sideOf(e.id, e.dev);
      if (COACH_RULES.includes(`${q}_${side}`)) add(`${q}_${side}`, { cause: "edge", criterion: e.id, side, key: `edge:${e.id}:${side}` });
    }
    // the item waiting: wrong since it became the pilot's item, for item_wait_s
    const wk = cur && cur.auto ? `${cur.list}/${cur.item}` : null;
    if (!wk || !S.wait || S.wait.key !== wk) S.wait = wk ? { key: wk, t0: v.t } : null;
    if (S.wait && cur.now === false && v.t - S.wait.t0 >= WAIT - 1e-9) add("item_waiting", { cause: "waiting", list: cur.list, item: cur.item, target: cur.control || null, key: `wait:${wk}` });
    if (S.wait && cur.now !== false) S.wait.t0 = v.t;
    return c;
  }

  function update(v) {
    if (!isObj(v) || !Number.isFinite(v.t)) throw new Error("assist: update needs a view with its time (assistView)");
    const dt = S.t === null ? 0 : Math.max(0, v.t - S.t);
    S.t = v.t;
    if (LEVEL === "none" || v.over) return [];
    // the page hides the coach's line (shown: false, the walk-around's or the radio's card over the stage): nothing is said, so no
    // hint is counted for a line the player could not see, and the item's waiting clock holds (review P6C-2); the causes still
    // lasting and the events' lines (for repeat_s) are said once the line shows again
    const hidden = v.shown === false;
    if (hidden && S.wait) S.wait.t0 += dt;
    const c = due(v).filter((x) => LEVEL === "all" || x.cls === "warn");
    // the causes that ended can be said again (after repeat_s)
    const keys = new Set(c.map((x) => x.key));
    for (const k of Object.keys(S.on)) if (!keys.has(k)) delete S.on[k];
    if (hidden) return [];
    if (S.last !== null && v.t - S.last < GAP - 1e-9) return [];
    c.sort((a, b) => COACH_RULES.indexOf(a.rule) - COACH_RULES.indexOf(b.rule));
    const pick = c.find((x) => !S.on[x.key] && !(S.said[x.key] !== undefined && v.t - S.said[x.key] < REPEAT - 1e-9));
    if (!pick) return [];
    S.last = v.t; S.said[pick.key] = v.t; S.on[pick.key] = true; S.n++;
    S.pend = S.pend.filter((p) => p.key !== pick.key);
    const line = { src: "assist", kind: "coach", rule: pick.rule, cls: pick.cls, t: v.t, cause: pick.cause, aid: pick.cls === "hint" };
    for (const k of ["criterion", "side", "list", "item", "target"]) if (pick[k] !== undefined) line[k] = pick[k];
    return [line];
  }

  return {
    update,
    takeMe: (cur) => (LEVEL === "none" || !cur ? null : cur.control || null),
    get level() { return LEVEL; },
    get count() { return S.n; },
    serialize: () => ({ v: 1, level: LEVEL, S: clone(S) }),
    restore(o) {
      if (!isObj(o) || o.v !== 1 || o.level !== LEVEL || !isObj(o.S)) throw new Error("assist: bad state");
      S = clone(o.S);
    },
  };
}

// the rows the coach reads exist; every band / min / max criterion has a quantity the coach can say (tests)
export function assistIssues(P) {
  const out = [];
  const has = (k) => { try { P.v(k); return true; } catch { return false; } };
  for (const k of ROWS) if (!has(k)) out.push(`missing ${k}`);
  for (const [id, d] of Object.entries(CRITERIA)) {
    if (!["band", "min", "max"].includes(d.kind)) continue;
    const q = quantityOf(id);
    if (!q) { out.push(`no quantity for ${id}`); continue; }
    const sides = d.kind === "band" ? ["hi", "lo"] : [d.kind === "max" ? "hi" : "lo"];
    for (const s of sides) if (!COACH_RULES.includes(`${q}_${s}`)) out.push(`no rule ${q}_${s} for ${id}`);
  }
  return out;
}
