// Placeholder paid texts for the flight page's browser tests (Phase 6): the same keys and slots as the paid mode texts that
// GET /api/cockpit/1 serves (content/c172/cockpit-modes.json mfd_checklists, flight_game, flight_walk, flight_radio), with words
// of no meaning in place of the real ones (the real texts never go into a test, a picture for others or a page bundle). The ids
// come from the public files: data/checklists.json, data/missions.json, sim/walkaround.js, sim/radio_calls.js.
//   placeholderModes(ROOT) → Promise<{ mfd_checklists, flight_game, flight_walk, flight_radio }>
//   PAID_ME, VISITOR: the /api/auth/me answers of a subscriber (section 1 live) and of a visitor
const path = require('path'), fs = require('fs'), url = require('url');

const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
const VISITOR = { user: null, config: {} };
const COACH_RULES = ['emergency', 'stall_horn', 'vne_near', 'flap_speed', 'speed_hi', 'speed_lo', 'alt_hi', 'alt_lo', 'hdg_hi', 'hdg_lo', 'bank_hi', 'bank_lo', 'eng_hi', 'eng_lo', 'power_lo', 'agl_lo', 'item_forgotten', 'item_waiting'];

async function placeholderModes(ROOT) {
  const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const imp = (f) => import(url.pathToFileURL(path.join(ROOT, f)).href);
  const st = J('data/checklists.json'), MISSIONS = J('data/missions.json');
  const mfd = { chk_poh_en: 'Placeholder notice', chk_poh_ar: 'تنبيه تجريبي', groups: {}, lists: {}, lines: {} };
  for (const g of st.groups) {
    mfd.groups[g.id] = { chk_grp_en: g.id, chk_grp_ar: 'مجموعة تجريبية' };
    for (const l of g.lists) {
      mfd.lists[l.id] = { chk_list_en: l.id.replace(/_/g, ' '), chk_list_ar: `قائمة تجريبية ${l.id}` };
      for (const it of l.items) mfd.lines[it.id] = { chk_line_en: it.id.replace(/_/g, ' '), chk_line_ar: 'بند تجريبي', chk_act_en: 'check', chk_act_ar: 'افحص' };
    }
  }
  const fg = { note: 'placeholder', missions: {}, coach: {} };
  for (const m of MISSIONS.missions) fg.missions[m.id] = { fg_brief_ar: 'هدف تجريبي للمهمة', fg_brief_en: 'Placeholder goal', fg_tip_ar: 'نصيحة تجريبية', fg_tip_en: 'Placeholder tip' };
  for (const r of COACH_RULES) fg.coach[r] = { fg_line_ar: `سطر مدرّب تجريبي ${r}`, fg_line_en: `Placeholder line ${r}` };
  const { POINTS, ITEM_IDS } = await imp('sim/walkaround.js');
  const walk = { walk_intro_ar: 'مقدمة تجريبية', walk_intro_en: 'Placeholder intro', points: {}, items: {} };
  for (const p of POINTS) walk.points[p.id] = { walk_check_ar: `فحص تجريبي ${p.id}`, walk_check_en: `Placeholder check ${p.id}`, walk_ok_ar: 'حالة تجريبية سليمة', walk_ok_en: 'Placeholder fine' };
  for (const i of ITEM_IDS) walk.items[i] = { walk_seen_ar: `مشهد تجريبي ${i}`, walk_seen_en: `Placeholder seen ${i}`, walk_why_ar: `سبب تجريبي ${i}`, walk_why_en: `Placeholder why ${i}` };
  const { CALLS, REPLIES, CALL_IDS, REPLY_IDS } = await imp('sim/radio_calls.js');
  const ph = (pre, id, slots) => `${pre} ${id} ${slots.map((s) => `{${s}}`).join(' | ')}`;
  const radio = { radio_intro_ar: 'مقدمة تجريبية', radio_intro_en: 'Placeholder intro', calls: {}, replies: {} };
  for (const id of CALL_IDS) radio.calls[id] = { radio_tx_en: ph('Test call', id, CALLS[id].slots), radio_tx_ar: ph('نداء تجريبي', id, CALLS[id].slots), radio_why_ar: `سبب تجريبي ${id}`, radio_why_en: `Placeholder why ${id}` };
  for (const id of REPLY_IDS) radio.replies[id] = { radio_tx_en: ph('Test reply', id, REPLIES[id].slots), radio_tx_ar: ph('رد تجريبي', id, REPLIES[id].slots), radio_why_ar: `سبب تجريبي ${id}`, radio_why_en: `Placeholder why ${id}` };
  return { mfd_checklists: mfd, flight_game: fg, flight_walk: walk, flight_radio: radio };
}

module.exports = { placeholderModes, PAID_ME, VISITOR, COACH_RULES };
