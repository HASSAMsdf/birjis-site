// Opening /c172/flight/ for the browser tests (CommonJS; docs/cockpit-unify-contract.md): the page alone (?solo=1, without it the
// standalone page goes to the app) and a route of the page's own window.__ck.show({ view, start, mission, screen, hl }).
//   SOLO                  the page's path
//   PAID_ME               /api/auth/me of a student whose code opens section 1
//   go(pg, route)         show the route and wait until its scene is up (pg: a Playwright page or frame)
//   reveal(pg, sel, press) an element of the drawer («اللوحة») brought in sight as a student does it: a real press on the bar's
//                         button when the drawer is closed, then scrolled to. press(selector): the test's own click or tap (else click)
//   cold(pg, view)        the aircraft cold and dark on the ramp, everything off («explore» unless said): what the cockpit's own
//                         tests start from; the first opening is the runway with the engine running
//   mode(pg, m)           a mode of the cockpit as a student opens it: tab «القمرة», the drawer, one of its five modes (explore, quiz, check, sim, fail)
const SOLO = '/c172/flight/?solo=1';
const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
async function go(pg, route) {
  await pg.evaluate((r) => { window.__ck.show(r); }, route);
  await pg.waitForFunction((r) => { const s = window.__ck.state(); return window.__flight.ready && s.ready && (!r.view || s.view === r.view) && (!r.start || s.start === r.start) && (!r.mission || s.mission === r.mission); }, route, { timeout: 60000 });
}
async function reveal(pg, sel, press) {
  const s = await pg.evaluate((q) => { const e = document.querySelector(q), d = e && e.closest('.fl-panel'); return { there: !!e, drawer: !!d, shut: !!d && d.hidden }; }, sel);
  if (s.shut) {
    if (press) await press('[data-panel]'); else await pg.click('[data-panel]');
    await pg.waitForFunction(() => !document.querySelector('.fl-panel').hidden, null, { timeout: 10000 });
  }
  if (s.drawer) await pg.evaluate((q) => document.querySelector(q).scrollIntoView({ block: 'center' }), sel);
  return s.there;
}
async function mode(pg, m) {
  const st = await pg.evaluate(() => window.__ck.state());
  if (st.play) await go(pg, { view: 'explore' }); else if (st.tab !== 'cockpit') { await pg.click('[data-tab="cockpit"]'); await pg.waitForFunction(() => window.__ck.state().tab === 'cockpit', null, { timeout: 20000 }); }
  // an open card lies over the open drawer: closed first, as a student does it to come back to the drawer
  await pg.evaluate(() => { for (const b of document.querySelectorAll('.fl-dock [data-close]')) if (b.offsetParent) b.click(); });
  await reveal(pg, '.fl-modebox');
  await pg.click(`.fl-mtabs [data-m="${m}"]`);
  await pg.waitForFunction((v) => window.__ck.state().view === v, m === 'check' ? 'check' : 'explore', { timeout: 20000 });
}
const cold = (pg, view = 'explore') => go(pg, { view, start: 'ramp_cold' });
module.exports = { SOLO, PAID_ME, go, cold, reveal, mode };
