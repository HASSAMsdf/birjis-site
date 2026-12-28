// Operating the live cockpit of /c172/flight/ the way a player does (CommonJS; shared by tests/flight_cockpit_test.js and
// tests/flight_controls_air_test.js): the views of the bar, an element's hit button at the views of its camera, a real tap on
// it, the chooser and the tiles of a group's sheet. Every function takes the Playwright page first; nothing here calls a
// control of the page by code (window.__flight is only read: hits(), rects(), views(), state(), sys.sw).
const { reveal } = require('./ck_page.cjs');
const kindOf = (c) => {   // the rule of ui.js sheetKind
  const p = c.positions;
  if (c.type === 'momentary') return 'press';
  if ((c.type === 'toggle' || c.type === 'rotary') && Array.isArray(p)) return 'positions';
  if (c.type === 'knob' && p && !Array.isArray(p)) return p.encoder ? 'encoder' : 'slider';
  if (c.type === 'lever' && Array.isArray(p)) return 'detents';
  if (c.type === 'lever' && p && Array.isArray(p.axes)) return 'pad';
  return 'display';
};
// an element whose only steady position is its rest position (every other one springs back)
const springOnly = (c) => kindOf(c) === 'positions' && !!c.momentary_to && c.positions.filter((p) => !(p in c.momentary_to)).length === 1;
const sw = (pg, key) => pg.evaluate((k) => { const v = window.__flight.sys.sw[k]; return v === undefined ? null : JSON.parse(JSON.stringify(v)); }, key);
const st = (pg) => pg.evaluate('window.__flight.state()');
async function closeAll(pg) {
  for (let i = 0; i < 4; i++) { const s = await st(pg); if (!s.sheet && !s.card) return; await pg.keyboard.press('Escape'); await pg.waitForTimeout(60); }
}
// the views of the bar: [{ preset, part, parts, of, label }] (a preset split on a narrow screen has one button per part)
const views = (pg) => pg.evaluate(() => { const meta = window.__flight.views(); return [...document.querySelectorAll('.fl-presets [data-preset]')].map((e) => {
  const m = meta.find((v) => v.name === e.dataset.preset && v.part === +e.dataset.part) || {}; return { preset: e.dataset.preset, part: +e.dataset.part, parts: m.parts || 1, of: m.of || null, label: e.textContent.trim() }; }); });
const viewName = (v) => v.preset + (v.parts > 1 ? `-${v.part}` : '');
// how long the page may take to answer: beside other heavy runs on the same cores (their processes go first) a page once stood still for
// over 5 s and the wait ended the whole run. What is waited for stays the same; speed is judged by flight_perf_test alone
const BUSY = 30000;
async function view(pg, v) {
  await reveal(pg, '.fl-presets');   // the views are in the drawer: opened as a student does it
  const sel = `.fl-presets [data-preset="${v.preset}"][data-part="${v.part}"]`;
  // a control's card or sheet lies over the open drawer: shut first, as a student does to come back to the views
  if (await pg.evaluate((q) => { const e = document.querySelector(q); if (!e) return false; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && !!h.closest('.fl-dock'); }, sel)) await closeAll(pg);
  await pg.click(sel);
  await pg.waitForFunction((v) => window.__flight.rig.preset === v.preset && window.__flight.rig.part === v.part && !window.__flight.rig.moving, v, { timeout: BUSY });
  await pg.waitForTimeout(80);   // one frame: the hit buttons follow the camera
}
// the views where element c is looked for: its camera's own (every part), then the views derived from it ("yoke" of "eye")
const viewsOf = async (pg, c) => { const vs = await views(pg); return [...vs.filter((v) => v.preset === c.camera), ...vs.filter((v) => v.of && v.of === c.camera)]; };
// a point of the hit button of `id` that no other button covers: [{ x, y, kind, ids }] (one per button, the clickable ones)
// The element's own projected centre comes first when a button that holds it is there (a user taps on the element; an ad hoc
// cluster's sheet then lists it first), else a point of the button.
const targets = (pg, id) => pg.evaluate((id) => {
  window.__flight.hits();   // lays the buttons out for the current camera
  const out = [], L = document.querySelector('.fl-hitlayer').getBoundingClientRect();
  const own = window.__flight.rects().filter((r) => r.id === id && r.visible).map((r) => ({ x: Math.round(L.left + r.x + r.w / 2), y: Math.round(L.top + r.y + r.h / 2) }));
  for (const el of document.querySelectorAll('.fl-hit')) {
    if (!el.dataset.ids.split(' ').includes(id)) continue;
    const r = el.getBoundingClientRect();
    const fr = [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9];
    let pt = own.find((p) => p.x >= 1 && p.y >= 1 && p.x <= innerWidth - 1 && p.y <= innerHeight - 1 && document.elementFromPoint(p.x, p.y) === el) || null;
    const atOwn = !!pt;
    if (!pt) for (const fy of fr) { for (const fx of fr) { const x = Math.round(r.left + r.width * fx), y = Math.round(r.top + r.height * fy); if (x < 1 || y < 1 || x > innerWidth - 1 || y > innerHeight - 1) continue; if (document.elementFromPoint(x, y) === el) { pt = { x, y }; break; } } if (pt) break; }
    if (pt) out.push({ ...pt, own: atOwn, kind: el.dataset.kind, group: el.dataset.group || '', ids: el.dataset.ids.split(' '), w: r.width, h: r.height });
  }
  return out;
}, id);
// a hit button of c at one of its views, as a user finds it (no __flight.focus): { x, y, own, kind, ids, view } or null: its own
// button at the first view that has one, else a group button tapped at the element's own centre (own), else any group button.
// one: only a one-element button; prefer: look at every view for a one-element button first
async function findTarget(pg, c, opt = {}) {
  let own = null, any = null;
  for (const v of await viewsOf(pg, c)) {
    await view(pg, v);
    const t = await targets(pg, c.id);
    const one = t.find((x) => x.kind === 'one');
    if (one) return { ...one, view: v };
    if (opt.one || !t.length) continue;
    const at = t.find((x) => x.own);
    if (at && !own) { own = { ...at, view: v }; if (!opt.prefer) break; }
    if (!any) any = { ...t[0], view: v };
  }
  const best = own || any;
  if (best) await view(pg, best.view);
  return best;
}
// after a tap on a group target: a big ad hoc group opens a chooser first (one choice per element, a designated group as one
// choice); pick the one that holds c, like a user. Returns true when there was a chooser.
async function throughChooser(pg, c) {
  if (!(await pg.locator('.fl-sheet .fl-pick').count())) return false;
  let loc = pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"] .fl-pick`);
  if (!(await loc.count()) && c.group) loc = pg.locator(`.fl-sheet .fl-sec[data-id="group:${c.group}"] .fl-pick`);
  if (!(await loc.count())) return true;
  await loc.first().scrollIntoViewIfNeeded(); await loc.first().click(); await pg.waitForTimeout(80);
  return true;
}
const tap = async (pg, o, p) => { if (o.touch) await pg.touchscreen.tap(p.x, p.y); else await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(60); };
// the tile of c in the open sheet (decision ق53), or null
const tileOf = async (pg, c) => { const l = pg.locator(`.fl-sheet .fl-tile[data-id="${c.id}"]`); return (await l.count()) ? l.first() : null; };

module.exports = { kindOf, springOnly, sw, st, closeAll, views, viewName, view, viewsOf, targets, findTarget, throughChooser, tap, tileOf, BUSY };
