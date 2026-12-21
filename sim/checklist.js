// sim/checklist.js: the game's checklist runner (Phase 6, docs/flight-contract.md «Phase 6 / lane A»). Pure: no DOM, no
// three.js, no JSON import, no clock, no randomness; the structure, the values and the controls are passed in.
//
// It runs the lists of data/checklists.json (the public structure: ids only) over the systems' state as the flight goes,
// with the judge the MFD checklist already has (sim/checklists.js evalExpect, reused here, not forked). Two kinds of item:
//   auto    an item with an expect: the runner ticks it itself once its expect has held for score.chk_dwell_s while it
//           is the list's next auto item (its cursor). Several items already true tick one after the other at once. A
//           cursor item seen true only briefly (the mixture at cut-off while the engine cranks, 0.3 s here) ticks when
//           the next item then holds for the dwell: the pilot did it and moved on. An item right since the list opened
//           (never seen otherwise: nobody set it) is not ticked but preset (item_preset): it lets the cursor go on, and it
//           is done only when the pilot confirms it (tick); at the close an unconfirmed preset item is a note (preset),
//           not a miss; in a final list a preset item that turns wrong waits again (review A-4).
//   manual  an item without an expect (a look, a brief, a callout): only the player ticks it (tick(id)); it never
//           deducts (decision ق152). The MFD CHECKLIST page keeps the real unit's manual behaviour (CRG pp. 104-105):
//           the page may pass its ENT checks of manual items here as tick(id, "mfd"), nothing more.
// An auto item that is not the cursor but that the player set (its expect was false since the list opened, then held
// true for score.chk_order_dwell_s) is done out of order: it ticks, flagged, with an out_of_order event naming the item
// the list expected (so one forgotten item is one miss, not a block of misses behind it). Items with the same expect
// as an earlier item (the start list's second mixture cut-off) wait until that one is done and are then judged afresh.
//
// createChecklist({ structure, P, controls, variant }) -> runner
//   phase(name | [names])   the lists of structure.phases[name] open (via "phase"); the phase lists that are not in the new
//                           phase close. Lists opened by name stay open (emergencies).
//   open(listId) / close(listId)   by name; a closed list opened again starts afresh
//   update(sys, dt)         sys = { sw, out } (the systems' state); the runner's clock moves by dt
//   tick(itemId, by)        a manual item (or an auto one whose expect is not false at the last update): done by "hand"
//   skip(itemId)            the player passes an item; a skipped auto item counts as missed
//   state(listId)           { id, open, done, cursor, current, items: [{ id, auto, done, by, t, ooo, skipped, preset, now }] }
//   openLists() / closed() / serialize() / restore(o)
// Every method that changes something returns the events it caused, each { kind, list, t, ... }:
//   list_open, item_done { item, by, ooo }, item_preset { item }, item_undone { item }, out_of_order { item, expected },
//   item_skipped { item }, tick_refused { item, why }, list_done, list_closed { missed, unchecked, unknown, unconfirmed,
//   skipped, out_of_order, preset }.
//   At the close, an auto item not done is missed when its expect is false then (or it was skipped): the state is wrong;
//   unchecked when its expect is true then (the list never got there, but the state is right: a note, no deduction);
//   unknown when the judge cannot tell (no deduction). unconfirmed = manual items not ticked (no deduction).
//   structure.final_lists (the securing): the lists whose state is the aircraft's last; there a ticked auto item whose
//   expect turns false is undone (item_undone { item }) and waits again, so the close judges the state then.
// runnerIssues(structure, P) -> problems of phases / list_acs as strings (tests).
import { evalExpect } from "./checklists.js";

const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
const forVariant = (o, variant) => !o.variant || !variant || o.variant === variant;
// a canonical key of an expect (same condition, same key), without JSON
function keyOf(c) {
  if (Array.isArray(c)) return "[" + c.map(keyOf).join(",") + "]";
  if (isObj(c)) return "{" + Object.keys(c).sort().map((k) => k + ":" + keyOf(c[k])).join(",") + "}";
  return typeof c + ":" + String(c);
}
function clone(o) {
  if (Array.isArray(o)) return o.map(clone);
  if (isObj(o)) { const r = {}; for (const k of Object.keys(o)) r[k] = clone(o[k]); return r; }
  return o;
}
const r3 = (x) => Math.round(x * 1000) / 1000;

export function createChecklist({ structure, P, controls = null, variant = null } = {}) {
  if (!isObj(structure) || !Array.isArray(structure.groups)) throw new Error("checklist: needs the structure (data/checklists.json)");
  if (!P || typeof P.v !== "function") throw new Error("checklist: needs the params");
  const DWELL = P.v("score.chk_dwell_s"), ORDER_DWELL = P.v("score.chk_order_dwell_s");
  const PHASES = isObj(structure.phases) ? structure.phases : {};
  // the lists whose state is the aircraft's last (the securing): a ticked item whose expect turns false again is undone
  // (item_undone) and waits again, so the close judges the state then (review A-2)
  const FINAL = new Set(Array.isArray(structure.final_lists) ? structure.final_lists : []);
  // the lists of this panel variant: { id, group, emergency, items: [{ id, auto, expect, key, idx }] }
  const LISTS = {};
  const ITEM_LIST = {};
  for (const g of structure.groups) {
    if (!forVariant(g, variant)) continue;
    for (const l of g.lists || []) {
      if (!forVariant(l, variant)) continue;
      const items = (l.items || []).filter((it) => forVariant(it, variant)).map((it, idx) => ({ id: it.id, auto: isObj(it.expect), expect: it.expect || null, key: it.expect ? keyOf(it.expect) : null, idx }));
      LISTS[l.id] = { id: l.id, group: g.id, emergency: !!g.emergency, items };
      for (const it of items) ITEM_LIST[it.id] = l.id;
    }
  }
  const ctx = { P, controls };

  // state: plain data (serialize). open: listId -> { via, t0, done, items: itemId -> item state }
  let S = { t: 0, open: {}, order: [], closed: [] };
  // moved: the item's expect was seen not true (false, or not to be told) since the list opened: the pilot set it then.
  // preset: the cursor reached it and it held the dwell, but it was right since the list opened (nobody set it): it no
  // longer holds the cursor, but it is not done until the pilot confirms it (tick) (review A-4)
  const newItem = () => ({ done: false, by: null, t: null, ooo: false, skipped: false, trueFor: 0, fresh: false, seen: false, last: null, moved: false, preset: false });
  const passed = (s) => s.done || s.skipped || s.preset;

  function listOf(id) { const L = LISTS[id]; if (!L) throw new Error(`checklist: unknown list ${id}`); return L; }
  function open(id, via = "open") {
    const L = listOf(id);
    if (S.open[id]) { if (via === "open") S.open[id].via = "open"; return []; }
    const items = {};
    for (const it of L.items) items[it.id] = newItem();
    S.open[id] = { via, t0: S.t, done: false, items };
    S.order.push(id);
    return [{ kind: "list_open", list: id, t: r3(S.t) }];
  }
  function summaryOf(id) {
    const L = LISTS[id], O = S.open[id];
    const res = { list: id, missed: [], unchecked: [], unknown: [], unconfirmed: [], skipped: [], out_of_order: [], preset: [] };
    for (const it of L.items) {
      const s = O.items[it.id];
      if (s.skipped) res.skipped.push(it.id);
      if (s.ooo) res.out_of_order.push(it.id);
      if (s.done) continue;
      if (!it.auto) { if (!s.skipped) res.unconfirmed.push(it.id); continue; }
      if (s.skipped) res.missed.push(it.id);
      else if (s.preset) res.preset.push(it.id);
      else if (s.last === false) res.missed.push(it.id);
      else if (s.last === true) res.unchecked.push(it.id);
      else res.unknown.push(it.id);
    }
    return res;
  }
  function close(id) {
    listOf(id);
    if (!S.open[id]) return [];
    const ev = { kind: "list_closed", t: r3(S.t), ...summaryOf(id) };
    S.closed.push({ ...clone(ev), t0: r3(S.open[id].t0) });
    delete S.open[id];
    S.order = S.order.filter((x) => x !== id);
    return [ev];
  }
  function phase(names) {
    const want = new Set();
    for (const n of Array.isArray(names) ? names : [names]) for (const l of PHASES[n] || []) if (LISTS[l]) want.add(l);
    const ev = [];
    for (const id of S.order.slice()) if (S.open[id].via === "phase" && !want.has(id)) ev.push(...close(id));
    for (const id of want) ev.push(...open(id, "phase"));
    return ev;
  }

  const cursorOf = (L, O) => L.items.find((it) => it.auto && !passed(O.items[it.id])) || null;
  const currentOf = (L, O) => L.items.find((it) => !O.items[it.id].done && !O.items[it.id].skipped) || null;
  // the earlier items with the same expect are done (or passed): only then is a repeated item judged on its own
  const armed = (L, O, it) => L.items.every((o) => o.idx >= it.idx || o.key !== it.key || passed(O.items[o.id]));
  function latch(L, O, it, by, ooo) {
    const s = O.items[it.id];
    // the cursor's own tick of an item nobody set: preset, not done (review A-4)
    if (by === "auto" && !ooo && !s.moved) {
      s.preset = true; s.t = r3(S.t);
      for (const o of L.items) if (o.idx > it.idx && o.key === it.key) O.items[o.id].fresh = false;
      return { kind: "item_preset", list: L.id, item: it.id, t: r3(S.t) };
    }
    s.done = true; s.preset = false; s.by = by; s.t = r3(S.t); s.ooo = !!ooo;
    // a later item with the same expect must see the player set it again
    for (const o of L.items) if (o.idx > it.idx && o.key === it.key) O.items[o.id].fresh = false;
    return { kind: "item_done", list: L.id, item: it.id, by, ooo: !!ooo, t: r3(S.t) };
  }
  function listDone(L, O) {
    if (O.done || !L.items.every((it) => O.items[it.id].done || O.items[it.id].skipped)) return [];
    O.done = true;
    return [{ kind: "list_done", list: L.id, t: r3(S.t) }];
  }

  function update(sys, dt) {
    const h = Number(dt) > 0 ? Number(dt) : 0;
    S.t += h;
    const ev = [];
    for (const id of S.order) {
      const L = LISTS[id], O = S.open[id], fin = FINAL.has(id);
      if (O.done && !fin) continue;
      for (const it of L.items) {
        const s = O.items[it.id];
        // a preset item, like a done one, was right when the list got to it; only a final list keeps judging it
        if (!it.auto || s.skipped || (s.preset && !fin)) continue;
        if (s.done) {
          if (!fin) continue;
          const r = evalExpect(it.expect, sys, ctx);
          if (r !== false) continue;
          Object.assign(s, newItem(), { last: false, fresh: true });
          O.done = false;
          ev.push({ kind: "item_undone", list: id, item: it.id, t: r3(S.t) });
          continue;
        }
        const r = evalExpect(it.expect, sys, ctx);
        s.last = r;
        if (r === true) s.trueFor += h; else s.trueFor = 0;
        if (r === false) s.fresh = true;
        if (r !== true) s.moved = true;
        // in a final list a preset item turned wrong waits again (the cursor comes back to it)
        if (r === false && s.preset) { s.preset = false; s.seen = false; }
      }
      // in order: the cursor ticks once its expect has held for the dwell; the next ones follow if they already hold. A
      // cursor seen true (at an update while it was the cursor) ticks when the next auto item holds for the dwell
      for (let c = cursorOf(L, O); c; c = cursorOf(L, O)) {
        const s = O.items[c.id];
        if (s.last === true) s.seen = true;
        if (s.last === true && s.trueFor >= DWELL - 1e-9) { ev.push(latch(L, O, c, "auto", false)); continue; }
        const n = s.seen ? L.items.find((it) => it.auto && it.idx > c.idx && !passed(O.items[it.id])) : null;
        if (n && O.items[n.id].last === true && O.items[n.id].trueFor >= DWELL - 1e-9 && armed(L, O, n)) { ev.push(latch(L, O, c, "auto", false)); continue; }
        break;
      }
      // out of order: an item the player set (false since the list opened, then true) while an earlier one waits
      const cur = cursorOf(L, O);
      if (cur) {
        for (const it of L.items) {
          if (!it.auto || it.idx <= cur.idx) continue;
          const s = O.items[it.id];
          if (passed(s) || !s.fresh || s.last !== true || s.trueFor < ORDER_DWELL - 1e-9 || !armed(L, O, it)) continue;
          ev.push({ kind: "out_of_order", list: id, item: it.id, expected: cur.id, t: r3(S.t) });
          ev.push(latch(L, O, it, "auto", true));
        }
      }
      ev.push(...listDone(L, O));
    }
    return ev;
  }

  function where(itemId) {
    const id = ITEM_LIST[itemId];
    if (!id) throw new Error(`checklist: unknown item ${itemId}`);
    return { L: LISTS[id], O: S.open[id] || null, it: LISTS[id].items.find((x) => x.id === itemId) };
  }
  function tick(itemId, by = "hand") {
    const { L, O, it } = where(itemId);
    if (!O) return [{ kind: "tick_refused", list: L.id, item: itemId, why: "closed", t: r3(S.t) }];
    const s = O.items[itemId];
    if (s.done) return [];
    // an auto item is the trainer's to see: a tap is taken while its expect is not false (true, or cannot be told)
    if (it.auto && s.last === false) return [{ kind: "tick_refused", list: L.id, item: itemId, why: "not_yet", t: r3(S.t) }];
    s.skipped = false;
    return [latch(L, O, it, by, false), ...listDone(L, O)];
  }
  function skip(itemId) {
    const { L, O } = where(itemId);
    if (!O || O.items[itemId].done || O.items[itemId].skipped) return [];
    O.items[itemId].skipped = true;
    return [{ kind: "item_skipped", list: L.id, item: itemId, t: r3(S.t) }, ...listDone(L, O)];
  }
  function state(id) {
    const L = listOf(id), O = S.open[id];
    if (!O) return { id, open: false, done: false, cursor: null, current: null, items: L.items.map((it) => ({ id: it.id, auto: it.auto, done: false, by: null, t: null, ooo: false, skipped: false, preset: false, now: null })) };
    const c = cursorOf(L, O), cur = currentOf(L, O);
    return {
      id, open: true, done: O.done, cursor: c ? c.id : null, current: cur ? cur.id : null,
      items: L.items.map((it) => { const s = O.items[it.id]; return { id: it.id, auto: it.auto, done: s.done, by: s.by, t: s.t, ooo: s.ooo, skipped: s.skipped, preset: !!s.preset, now: it.auto ? s.last : null }; }),
    };
  }
  return {
    phase, open: (id) => open(id, "open"), close, update, tick, skip, state,
    openLists: () => S.order.slice(),
    closed: () => clone(S.closed),
    lists: () => Object.keys(LISTS),
    listOfItem: (itemId) => ITEM_LIST[itemId] || null,
    phases: () => clone(PHASES),
    get t() { return S.t; },
    serialize: () => clone(S),
    restore(o) { if (!isObj(o) || !isObj(o.open) || !Array.isArray(o.order)) throw new Error("checklist: bad state"); S = clone(o); },
  };
}

// phases / list_acs of the structure: every phase names lists that exist; every normal list is in a phase; every list has
// an acs.* row (P given: one the values file has)
export function runnerIssues(structure, P = null) {
  const out = [];
  if (!isObj(structure) || !Array.isArray(structure.groups)) return ["structure: no groups"];
  const lists = structure.groups.flatMap((g) => (g.lists || []).map((l) => ({ id: l.id, emergency: !!g.emergency })));
  const ids = new Set(lists.map((l) => l.id));
  const ph = structure.phases, acs = structure.list_acs;
  if (!isObj(ph)) out.push("phases: missing");
  if (!isObj(acs)) out.push("list_acs: missing");
  const inPhase = new Set();
  for (const [name, ls] of Object.entries(isObj(ph) ? ph : {})) {
    if (!/^[a-z_]+$/.test(name)) out.push(`phases: bad name ${name}`);
    if (!Array.isArray(ls) || !ls.length) { out.push(`phases.${name}: no lists`); continue; }
    for (const l of ls) { if (!ids.has(l)) out.push(`phases.${name}: unknown list ${l}`); inPhase.add(l); }
  }
  for (const l of lists) {
    if (!l.emergency && !inPhase.has(l.id)) out.push(`phases: the list ${l.id} is in no phase`);
    if (l.emergency && inPhase.has(l.id)) out.push(`phases: the emergency list ${l.id} opens by name, not by phase`);
    const a = isObj(acs) ? acs[l.id] : undefined;
    if (typeof a !== "string" || !a.startsWith("acs.")) out.push(`list_acs: no acs.* row for ${l.id}`);
    else if (P && !P.has(a)) out.push(`list_acs.${l.id}: ${a} is not a row of the values file`);
  }
  for (const k of Object.keys(isObj(acs) ? acs : {})) if (!ids.has(k)) out.push(`list_acs: unknown list ${k}`);
  const fin = structure.final_lists;
  if (fin !== undefined && !Array.isArray(fin)) out.push("final_lists: not a list");
  for (const l of Array.isArray(fin) ? fin : []) if (!ids.has(l)) out.push(`final_lists: unknown list ${l}`);
  return out;
}
