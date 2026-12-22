// The flights of tests/flight_missions_fly_test.js (Phase 7, decision ق195): every mission of data/missions.json that flies, from its
// own start to its debrief with the test pilot of page_pilot.cjs, and one deliberately bad flight where it is cheap. The same plans fly
// in Node (tests/lib/node_page.mjs flyMission), in seconds.
// { key, id, plan (page_pilot.cjs), grade, points, fails: { criterion: rule }, seen (what the flight shows) }
// The points of a bad flight are 100 less the criterion's own weight rows (score.w_*), written here as the rows to take away.
const L = (id, plan, o = {}) => ({ key: o.key || id, id, plan, grade: o.grade || 'S', take: o.take || [], fails: o.fails || {}, bad: !!o.bad });
module.exports = [
  L('m1_start', { start: 'before_start', afterStart: 'hold', careful: true }),
  L('m2_taxi_runup', { start: 'ramp_running', careful: true, lineupStop: true }),
  L('m3_takeoff', { start: 'takeoff', careful: true, straight: true }),
  L('m4_pattern', { start: 'takeoff', careful: true }),
  L('m5a_xwind', { start: 'final', xwind: true }),
  L('m5b_xwind', { start: 'final', xwind: true, aim_m: 310 }),
  L('m5c_xwind', { start: 'final', xwind: true, aim_m: 330 }),
  L('m5d_xwind', { start: 'final', xwind: true, aim_m: 350 }),
  L('m6_efato', { start: 'takeoff', careful: true, glide: true, emergency: 'list' }),
  L('m7_electrical', { start: 'downwind', emergency: 'list' }),
  L('m8_trip', { start: 'hold_lineup', trip: true }),
  L('m9_full', { start: 'preflight', afterStart: 'careful', careful: true, taxiIn: true }),
  // the bad ones: one thing done wrong each, the other criteria as before
  L('m2_taxi_runup', { start: 'ramp_running', careful: true, skipRunup: true }, { key: 'm2_no_runup', bad: true, grade: 'A', take: ['score.w_hold_short'], fails: { hold_short: 'past_hold_line', runup_check: 'runup_missed' } }),
  L('m3_takeoff', { start: 'takeoff', careful: true, straight: true, short: { vy_kt: 18 } }, { key: 'm3_fast_climb', bad: true, grade: 'A', take: ['score.w_band'], fails: { takeoff_vy: 'out_of_band' } }),
  L('m5d_xwind', { start: 'final' }, { key: 'm5d_no_crab', bad: true, grade: 'C', take: ['score.w_touchdown', 'score.w_excursion'], fails: { touchdown_zone: 'td_off_runway', excursion: 'limit_event' } }),
  L('m6_efato', { start: 'takeoff', careful: true, glide: true, short: { glide_kt: 25 } }, { key: 'm6_fast_glide', bad: true, grade: 'B', take: ['score.w_band', 'score.w_chk_item*4'], fails: { best_glide: 'out_of_band', 'chk.em_fail_after_to': 'chk_missed' } }),
  L('m7_electrical', { start: 'downwind' }, { key: 'm7_ignored', bad: true, grade: 'A', take: ['score.w_chk_item*4'], fails: { 'chk.em_low_volts': 'chk_missed' } }),
];
