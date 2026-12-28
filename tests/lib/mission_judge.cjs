// What a flown mission is judged against in tests/flight_missions_fly_test.js (Phase 7, ق195): the flight model's own state, not the
// score module's output. S.track (page_pilot.cjs plan.track) holds the state after every control tick (4 steps, the instants the
// mission samples its instruments): [t, KIAS, msl, agl, heading, x, z, on ground, flaps, rpm, groundspeed, track]. From it each
// criterion's worst value is found again here, with the rules of docs/flight-contract.md written a second time (the capture, the
// approach floor, the checkpoint's ring), and compared with the debrief's.
// judge({ flight, def, events, S, end, P, world }) → { checks: [[ok, message]], nums }   P = sim/params.js makeParams of the values file
//   end = { sw: { state keys }, mainV, annun }  the systems at the end
const DEG = Math.PI / 180, FT = 0.3048, NM = 1852;
const [T, KIAS, MSL, AGL, HDG, X, Z, GND, FLAPS, , GS] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const r1 = (x) => Math.round(x * 10) / 10;
const TOL = 0.11;      // method: the track is rounded to 0.001, the debrief to 0.1

exports.judge = function judge({ flight, def, events, S, end, P, world }) {
  const checks = [], ok = (c, m) => checks.push([!!c, `${flight.key}: ${m}`]);
  const ms = events.filter((e) => e.src === 'mission'), ph = ms.filter((e) => e.kind === 'phase_change');
  const done = ms.filter((e) => e.kind === 'mission_done'), res = done.length ? done[0].result : null, lb = done.length ? done[0].logbook : null;
  const f0 = (def.failures || []).find((x) => x.then);
  let want = def.phases.map((p) => (typeof p === 'string' ? p : p.id));
  if (f0) want = want.concat(f0.then);
  if (flight.plan.skipRunup) want = want.filter((p) => p !== 'runup');
  ok(!S.crash && done.length === 1 && !ms.some((e) => e.kind === 'mission_failed'), `flown to its debrief: ${done.length} mission_done, crash ${JSON.stringify(S.crash)}`);
  ok(JSON.stringify(ph.map((e) => e.to)) === JSON.stringify(want), `every phase in order: ${ph.map((e) => e.to).join(' → ')}`);
  ok(S.jump < 3, `no teleport: the largest move of one control tick ${Math.round(S.jump * 100) / 100} m`);
  if (!res) return { checks, nums: null };
  // the grade: 100 less the weight rows of what was done wrong
  const lost = flight.take.reduce((n, k) => { const [row, x] = k.split('*'); return n + P.v(row) * (Number(x) || 1); }, 0);
  ok(res.grade === flight.grade && res.points === 100 - lost && res.aids === 0, `grade ${res.grade}, ${res.points} points, ${res.aids} aids (expected ${flight.grade}, ${100 - lost}${lost ? ` = 100 − ${flight.take.join(' − ')}` : ''})`);
  const bad = Object.fromEntries(res.criteria.filter((c) => c.pass === false).map((c) => [c.id, c.rule_id]));
  ok(JSON.stringify(Object.entries(bad).sort()) === JSON.stringify(Object.entries(flight.fails).sort()), `the criteria not met: ${JSON.stringify(bad)}`);

  // ---- the measured values, found again from the flight model's track
  const tk = S.track, at = (p) => { const e = ph.find((x) => x.to === p); return e ? e.t : null; };
  const after = (p) => { const i = ph.findIndex((x) => x.to === p); return i >= 0 && ph[i + 1] ? ph[i + 1].t : Infinity; };
  const crit = (id) => { const c = res.criteria.find((x) => x.id === id); return c && c.measured !== null && c.rule_id !== 'not_judged' ? c : null; };
  const CAP = P.v('score.capture_s'), FLOOR = P.v('score.approach_floor_agl_ft');
  const near = (id, mine, tol = TOL) => { const c = crit(id); if (c) ok(typeof mine === 'number' && Math.abs(c.measured - mine) <= tol, `${id} is the flight model's: ${c.measured} (its track says ${typeof mine === 'number' ? Math.round(mine * 100) / 100 : mine})`); };
  const vy = (s) => P.v('spd.vy_sl') + (P.v('spd.vy_10000') - P.v('spd.vy_sl')) * Math.min(1, Math.max(0, s[MSL] / 10000));
  const apt = world.airports.find((a) => a.ident === ((def.arr || def.dep || {}).apt)), rw = def.arr && def.arr.rwy ? apt.runways.flatMap((r) => r.ends).find((e) => e.id === def.arr.rwy) : null;
  const along = (s) => (s[X] - rw.thr[0]) * Math.sin(rw.hdg * DEG) - (s[Z] - rw.thr[1]) * Math.cos(rw.hdg * DEG);
  const AIM = world.standards.markings.aiming_start_ft.v;
  if (crit('takeoff_vy')) near('takeoff_vy', worstMid(at('climb'), after('climb'), (s) => s[KIAS], vy, P.v('acs.takeoff_vy_kt')));
  // the worst value of a band over a window: judged from the first moment inside it (or CAP seconds), the farthest outside, else the
  // farthest from the target
  function worstMid(from, to, value, mid, tol, use) {
    let cap = false, w = null;
    for (const s of tk) {
      if (s[T] <= from + 1e-6 || s[T] > to + 1e-6 || s[GND] || (use && !use(s))) continue;
      const v = value(s), m = mid(s), [a, b] = Array.isArray(m) ? m : [m, m], lo = a + tol[0], hi = b + tol[1], dev = v < lo ? lo - v : v > hi ? v - hi : 0;
      if (!cap) { if (dev === 0 || s[T] - from >= CAP - 1e-6) cap = true; else continue; }
      const score = dev > 0 ? 1e9 + dev : Math.abs(v - (a + b) / 2);
      if (!w || score > w.score) w = { v, score };
    }
    return w && w.v;
  }
  if (crit('pattern_alt')) {
    const use = (s) => along(s) > AIM * FT;      // level until abeam the aim point: from the far end of the runway back to it
    near('pattern_alt', worstMid(at('downwind'), after('downwind'), (s) => s[MSL], () => apt.tpa_ft, P.v('acs.pattern_alt_ft'), use));
    near('pattern_spd', worstMid(at('downwind'), after('downwind'), (s) => s[KIAS], () => P.v('game.pattern.downwind_kias'), P.v('acs.pattern_spd_kt'), use));
  }
  if (crit('approach_spd')) {
    const up = P.v('spd.approach_flaps_up'), full = P.v('spd.approach_flaps_full'), max = P.v('flaps.max_deg');
    near('approach_spd', worstMid(at('approach'), after('approach'), (s) => s[KIAS], (s) => { const f = Math.min(1, s[FLAPS] / max); return [up[0] + (full[0] - up[0]) * f, up[1] + (full[1] - up[1]) * f]; }, P.v('acs.approach_spd_kt'), (s) => s[AGL] >= FLOOR));
  }
  if (crit('best_glide')) near('best_glide', worstMid(at('glide'), after('glide'), (s) => s[KIAS], () => P.v('spd.best_glide'), P.v('acs.best_glide_kt')));
  const tds = S.events.filter((e) => e.kind === 'touchdown'), td = tds.find((e) => e.t > (at('approach') ?? at('glide') ?? Infinity) || at('approach') === 0) || null;
  if (crit('touchdown_zone')) near('touchdown_zone', td && td.x_from_thr_m / FT - AIM);
  if (crit('touchdown_sink')) near('touchdown_sink', td && td.sink_fps);
  if (crit('hold_short')) {
    // the nose past the line as the debrief says it, less the CG's own place from the track: the nose's few metres ahead of it
    const h = world.airports.find((a) => a.ident === def.dep.apt).hold_short.find((x) => x.id === 'A3' || String(x.rwy) === def.dep.rwy), t1 = after('taxi');
    const s = tk.filter((x) => x[T] <= t1 + 1e-6).pop(), cg = h ? h.pos[1] - s[Z] : NaN, nose = crit('hold_short').measured * FT - cg;
    ok(nose > 0 && nose < 4 && (flight.fails.hold_short ? cg > 0 : cg < 0), `hold_short is the flight model's: ${crit('hold_short').measured} ft, the CG ${r1(cg)} m from the line (its nose ${r1(nose)} m ahead)`);
  }
  if (crit('runup_check')) ok(flight.plan.skipRunup ? !S.samples.runup && crit('runup_check').measured === 0 : S.samples.runup && S.samples.runup.drop_l > 0 && S.samples.runup.drop_r > 0 && crit('runup_check').measured === 2,
    `runup_check ${crit('runup_check').measured}: the engine's own drops ${S.samples.runup ? `${S.samples.runup.drop_l} / ${S.samples.runup.drop_r} RPM at ${S.samples.runup.rpm}` : 'none (no run-up)'}`);
  if (crit('nav_route')) {
    const c0 = at('cruise'), c1 = after('cruise'), leg = tk.filter((s) => s[T] >= c0 - 1e-6 && s[T] <= c1 + 1e-6);
    const from = world.airports.find((a) => a.ident === def.dep.apt).pos, fix = world.intersections.find((x) => x.ident === def.route[0].fix).pos, to = apt.pos;
    const crs = (a, b) => ((Math.atan2(b[0] - a[0], -(b[1] - a[1])) / DEG) + 360) % 360, dist = (s, p) => Math.hypot(s[X] - p[0], s[Z] - p[1]);
    let pass = leg[0]; for (const s of leg) if (dist(s, fix) < dist(pass, fix)) pass = s;
    const xt = (s, a, b) => Math.abs(((s[X] - a[0]) * (b[1] - a[1]) - (s[Z] - a[1]) * (b[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]));
    near('nav_route', Math.max(...leg.map((s) => (s[T] <= pass[T] ? xt(s, from, fix) : xt(s, fix, to)))) / NM);
    const eta = leg[0][T] + dist(leg[0], fix) / (leg[0][GS] * NM / 3600), late = (pass[T] + dist(pass, fix) / (pass[GS] * NM / 3600) - eta) / 60;
    near('nav_eta', late);
    near('nav_alt', worstMid(c0, c1, (s) => s[MSL], () => P.v('game.mission.cruise_ft'), P.v('acs.nav_alt_ft')));
    const out = (s) => dist(s, fix) > P.v('game.mission.checkpoint_nm') * NM, h = (from1, to1, c) => worstMid(from1, to1, (s) => wrap(s[HDG] - c), () => 0, P.v('acs.nav_hdg_deg'), out);
    const c1x = r1(crs(from, fix)), c2x = r1(crs(fix, to)), a1 = h(c0, pass[T], c1x), a2 = h(pass[T], c1, c2x), w = Math.abs(a1) > Math.abs(a2) ? a1 + c1x : a2 + c2x;
    near('nav_hdg', w);
    ok(dist(pass, fix) < P.v('game.mission.checkpoint_nm') * NM, `over ${def.route[0].fix}: the closest ${r1(dist(pass, fix))} m at ${r1(pass[T])} s, ${r1(late)} min after the ETA of the leg's start`);
  }
  // ---- the failures, as the systems have them at the end
  if (def.id === 'm7_electrical') {
    // the times are the flight's clock, which goes on from one mission to the next in the one scene: counted from the mission's own start
    const fired = ms.find((e) => e.kind === 'failure_fired'), at0 = fired && ph[0] ? fired.t - ph[0].t : NaN, h = !!flight.plan.emergency;
    ok(Math.abs(at0 - P.v('game.mission.elec_fail_s')) < 0.1 && end.sw['cb.alt_field'] === (h ? 'IN' : 'OUT'), `the alternator's breaker opened ${r1(at0)} s after the start; at the end it is ${end.sw['cb.alt_field']}`);
    // handled: seen at once on the annunciator, the volts back in the air (at idle on the runway LOW VOLTS lights again, ق162)
    const em = S.samples.em;
    if (h) ok(em && em.seen_t - fired.t < 1 && em.volts >= P.v('elec.min_after_reset') && !em.low && td && em.done_t < td.t, `LOW VOLTS lit ${r1(em.seen_t - fired.t)} s after it, the list done at ${em.done_t} s: ${em.volts} V, LOW VOLTS ${em.low}, before the touchdown at ${td && r1(td.t)} s`);
    else ok(end.mainV < P.v('elec.low_volts') && (end.annun || []).includes('LOW VOLTS'), `ignored: ${r1(end.mainV)} V on the battery, LOW VOLTS on`);
  }
  if (def.id === 'm6_efato') {
    const h = !!flight.plan.emergency;
    ok(h === (Number(end.sw['eng.mixture']) === 0 && end.sw['fuel.shutoff'] === 'OFF' && end.sw['eng.mags'] === 'OFF' && end.sw['elec.bat'] === 'OFF'), `the engine secured ${h}: mixture ${end.sw['eng.mixture']}, shutoff ${end.sw['fuel.shutoff']}, key ${end.sw['eng.mags']}, battery ${end.sw['elec.bat']}`);
  }
  if (crit('excursion') && flight.fails.excursion) ok(S.events.some((e) => e.kind === 'runway_excursion'), 'the flight model says runway_excursion');
  if (!flight.fails.excursion && res.criteria.some((c) => c.id === 'excursion')) ok(!S.events.some((e) => e.kind === 'runway_excursion'), 'the wheels stay on the runway');
  // ---- the logbook's entry: the landings and the time in the air from the flight model's events
  let air = 0, up = tk[0] && !tk[0][GND] ? tk[0][T] : null, lands = 0;
  for (const s of tk) { if (!s[GND] && up === null) up = s[T]; if (s[GND] && up !== null) { const d = s[T] - up; air += d; if (d >= P.v('game.log_min_air_s')) lands++; up = null; } }
  if (up !== null) air += tk[tk.length - 1][T] - up;
  ok(lb && lb.mission === def.id && lb.grade === res.grade && lb.landings === lands && Math.abs(lb.air_s - air) < 1.5 && lb.secured === want.includes('secure') && lb.dep === (def.dep || def.arr).apt && lb.arr === (def.arr || def.dep).apt,
    `the logbook's entry: ${lb && `${lb.dep} → ${lb.arr}, ${lb.landings} landing(s), ${lb.air_s} s in the air`} (the flight model: ${lands}, ${r1(air)} s)${lb && lb.secured ? ', secured' : ''}`);
  const nums = { key: flight.key, id: def.id, grade: res.grade, points: res.points, sim_s: r1(tk[tk.length - 1][T] - tk[0][T]), measured: Object.fromEntries(res.criteria.filter((c) => c.measured !== null && c.rule_id !== 'not_judged').map((c) => [c.id, c.measured])), lost: Object.fromEntries(res.criteria.filter((c) => c.deducted).map((c) => [c.id, -c.deducted])), td: td && { ft: r1(td.x_from_thr_m / FT), sink: r1(td.sink_fps), cl_m: r1(td.cl_dev_m) }, em: S.samples.em || null };
  return { checks, nums };
};
