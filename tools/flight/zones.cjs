// The controls of a flight played over the whole screen, looked at without the cockpit: the real overlay (site/v2/flight/controls.js and
// flight.css) over a grey stage, on which the frame of flyframe.js is drawn (the horizon, the windshield's edge, the two displays, the
// corners' buttons and the objective's line, which other files put there). No build and no server are needed.
//
//   node tools/flight/zones.cjs --out <dir> [--stage 844x390,1180x820,…] [--side left,right] [--size small,normal,large]
//                               [--alpha 0.62] [--inset t,r,b,l] [--form] [--try]
//
//   --form   the settings form too (<dir>/form.png)
//   --try    the controls used where play puts them: the pad drawn, let go, locked; the throttle, a brake held, a flap step, the mixture's
//            sheet, a key; the sizes and the sides changed under way; and setPlay(false): the boxes of the page with its bar again
// It also reads the boxes back from the page: a target under 44 px, two that overlap, or a page error makes it fail.
const fs = require('fs'), path = require('path'), esbuild = require('esbuild');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const F = JSON.stringify(path.join(ROOT, 'site/v2/flight')).slice(1, -1), D = JSON.stringify(path.join(ROOT, 'data')).slice(1, -1);
const ENTRY = `
import { createControls } from "${F}/controls.js"; import { createSettings, settingsForm } from "${F}/settings.js";
import { flyFrame, flyGeom } from "${F}/flyframe.js"; import { createLayout } from "${F}/layout.js"; import { makeParams } from "${F}/../../../sim/params.js";
import V from "${D}/c172s-training-values.json"; import C from "${D}/cockpit-controls.json";
const P = makeParams(V), geom = flyGeom(createLayout(P, C, { variant: "2023+" })), mem = new Map();
window.lay = ({ side, size, alpha, edge }) => {
  document.body.innerHTML = '<div class="fl-app" data-view="fly" style="position:fixed;inset:0"><div class="stage"></div></div>';
  const stage = document.querySelector(".stage"), w = innerWidth, h = innerHeight, f = flyFrame({ w, h, play: true, edge, lens: true, geom });
  const box = (x, y, bw, bh, cls, t) => { const d = document.createElement("i"); d.className = cls; d.textContent = t || ""; d.style.cssText = \`left:\${x}px;top:\${y}px;width:\${bw}px;height:\${bh}px\`; stage.append(d); };
  box(0, 0, w, f.glare, "out"); box(0, f.horizon, w, f.glare - f.horizon, "land");
  box(f.pfd.x, f.pfd.y, f.pfd.w, f.pfd.h, "scr", "PFD"); box(f.mfd.x, f.mfd.y, f.mfd.w, f.mfd.h, "scr", "MFD");
  for (let i = 0; i < 3; i++) { box(edge.l + 8 + 50 * i, edge.t + 8, 44, 44, "cor"); box(w - edge.r - 52 - 50 * i, edge.t + 8, 44, 44, "cor"); }
  box(w / 2 - 150, edge.t + 8, 300, 28, "cor");
  const sys = { sw: {}, out: { flaps_deg: 0 } }, by = Object.fromEntries(C.controls.map((c) => [c.id, c.state_key]));
  Object.assign(sys.sw, { [by.yoke]: [0, 0], [by.pedals]: [0, 0, 0], [by.throttle]: 0.7, [by.mixture]: 1, [by.flaps]: 0, [by.trim]: 0 });
  sys.set = (id, v) => { sys.sw[by[id]] = v; };
  const store = createSettings({ storage: { get: (k) => mem.get(k) ?? null, set: (k, v) => { mem.set(k, v); return true; } } });
  const ctl = createControls({ root: stage, P, controls: C, sys: () => sys, settings: store });
  ctl.setPlay(true, edge); store.set({ yokeSide: side, btnSize: size, btnAlpha: alpha }); ctl.tick(0.016, { onGround: true });
  window.T = { ctl, store, sys, by };
};
window.form = () => { document.body.innerHTML = '<div class="holder"></div>'; settingsForm(document.querySelector(".holder"), window.T.store, { onClose() {} }); };`;
const CSS = `body{margin:0;overflow:hidden}.stage{position:absolute;inset:0;background:#33363b;overflow:hidden;touch-action:none}.stage>i{position:absolute;box-sizing:border-box;font:600 14px sans-serif;display:grid;place-items:center;color:#9aa0a8}
.out{background:#a9c3dd}.land{background:#86936f}.scr{background:#07090c;border:1px solid #6d737c}.cor{border:1px dashed #20252b;border-radius:12px}.holder{padding:12px;max-width:380px}`;
async function tryAll(pg, edge) {
  const bad = [], ok = (v, m) => { if (!v) bad.push(m); };
  const mid = async (z) => { const r = await pg.locator(`[data-box="${z}"]`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2, r]; };
  const sw = (id) => pg.evaluate((id) => window.T.sys.sw[window.T.by[id]], id), tick = (n = 200) => pg.evaluate((n) => { for (let i = 0; i < n; i++) window.T.ctl.tick(0.016, { onGround: true }); }, n);
  const drag = async (z, dx, dy, up = true) => { const [x, y] = await mid(z); await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + dx, y + dy, { steps: 4 }); if (up) await pg.mouse.up(); };
  for (const side of ['left', 'right']) for (const size of ['small', 'normal', 'large']) {
    const at = `${side} ${size}`; await pg.evaluate((o) => window.lay(o), { side, size, alpha: 0.62, edge });
    await drag('yoke', 30, 30, false); const held = await sw('yoke'); ok(held[0] > 0.05 && held[1] > 0.05, `${at}: the pad drawn down and right: ${held}`);
    await pg.mouse.up(); await tick(); ok((await sw('yoke')).every((v) => v === 0), `${at}: the pad springs back`);
    await pg.locator('[data-act="lock"]').click(); await drag('yoke', -30, -30); await tick(); const kept = await sw('yoke'); ok(kept[0] < -0.05 && kept[1] < -0.05, `${at}: «ثبّت» holds: ${kept}`);
    await pg.locator('[data-act="lock"]').click(); await tick(); ok((await sw('yoke')).every((v) => v === 0), `${at}: the lock off`);
    const t0 = await sw('throttle'); await drag('throttle', 0, 40); const t1 = await sw('throttle'); ok(t1 < t0 - 0.1, `${at}: the throttle ${t0} → ${t1}`);
    await drag('rudder', 60, 0, false); ok((await sw('pedals'))[0] > 0.2, `${at}: the rudder`); await pg.mouse.up(); await tick();
    const [bx, by] = await mid('brakeL'); await pg.mouse.move(bx, by); await pg.mouse.down(); const br = await sw('pedals'); await pg.mouse.up(); ok(br[1] === 1 && br[2] === 0 && (await sw('pedals'))[1] === 0, `${at}: the left brake held, then not: ${br}`);
    await pg.locator('[data-act="flapsDn"]').click(); ok((await sw('flaps')) > 0, `${at}: a flap step`);
    await pg.locator('[data-act="more"]').click(); ok(await pg.locator('.fl-ctl-sheet').count() === 1, `${at}: the mixture's sheet`); await pg.keyboard.press('Escape'); ok(await pg.locator('.fl-ctl-sheet').count() === 0, `${at}: it closes`);
    await pg.locator('body').press('KeyW', { delay: 30 }); await pg.keyboard.down('KeyD'); await tick(10); ok((await sw('yoke'))[1] > 0.1, `${at}: the keys`); await pg.keyboard.up('KeyD'); await tick();
  }
  // the settings change under way, and the page's own arrangement comes back
  const box = (z) => pg.evaluate((z) => { const b = window.T.ctl.boxes()[z]; return b && [b.x, b.y, b.w, b.h].join(); }, z);
  await pg.evaluate((o) => window.lay(o), { side: 'left', size: 'normal', alpha: 0.62, edge }); const a = await box('yoke');
  await pg.evaluate(() => window.T.store.set({ yokeSide: 'right' })); ok((await box('yoke')) !== a, 'the side changes at once'); await pg.evaluate(() => window.T.store.set({ yokeSide: 'left', btnSize: 'small' })); ok((await box('yoke')) !== a, 'the size changes at once');
  await pg.evaluate(() => window.T.store.set({ btnAlpha: 0.95 })); ok(await pg.evaluate(() => /95%/.test(window.T.ctl.el.style.getPropertyValue('--fc-alpha')) && /0?\.95/.test(getComputedStyle(document.querySelector('[data-box="rudder"]')).backgroundColor)), 'how solid they are');
  const back = await pg.evaluate(() => { window.T.ctl.setPlay(false); const b = window.T.ctl.boxes(); return { play: window.T.ctl.play, yoke: b.yoke.x, w: innerWidth, css: 'play' in window.T.ctl.el.dataset }; }); ok(!back.play && !back.css && back.yoke > back.w / 2, `play off: the page's arrangement again: ${JSON.stringify(back)}`);
  return bad;
}
(async () => {
  const out = path.resolve(arg('out', '.')); fs.mkdirSync(out, { recursive: true });
  const js = esbuild.buildSync({ stdin: { contents: ENTRY, resolveDir: ROOT, loader: 'js' }, bundle: true, write: false, format: 'iife', logLevel: 'error' }).outputFiles[0].text;
  const css = ['base.css', 'flight/flight.css'].map((f) => fs.readFileSync(path.join(ROOT, 'site/v2', f), 'utf8')).join('\n') + CSS;
  const [t, r, b, l] = arg('inset', '0,0,0,0').split(',').map(Number), edge = { t, r, b, l }, alpha = Number(arg('alpha', 0.62));
  const br = await pw.chromium.launch(), bad = [];
  for (const st of arg('stage', '844x390,1180x820,1440x900').split(',')) {
    const [width, height] = st.split('x').map(Number), pg = await br.newPage({ viewport: { width, height } });
    pg.on('pageerror', (e) => bad.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()); });
    await pg.setContent(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>${css}</style></head><body></body></html>`); await pg.addScriptTag({ content: js });
    for (const side of arg('side', 'left').split(',')) for (const size of arg('size', 'normal').split(',')) {
      const z = await pg.evaluate((o) => { window.lay(o); return window.T.ctl.zones(); }, { side, size, alpha, edge }), at = `${st} ${side} ${size}`;
      if (z.length !== 14) bad.push(`${at}: ${z.length} boxes`);
      for (const a of z) { if (a.zone !== 'flaps' && Math.min(a.w, a.h) < 43.99) bad.push(`${at}: ${a.zone} ${a.w}x${a.h}`); for (const c of z) if (a.zone < c.zone && a.x < c.x + c.w - 0.5 && c.x < a.x + a.w - 0.5 && a.y < c.y + c.h - 0.5 && c.y < a.y + a.h - 0.5) bad.push(`${at}: ${a.zone} over ${c.zone}`); }
      const f = path.join(out, `zones-${st}-${side}-${size}.png`); await pg.screenshot({ path: f }); console.log(f);
    }
    if (process.argv.includes('--try')) for (const m of await tryAll(pg, edge)) bad.push(`${st}: ${m}`);
    if (process.argv.includes('--form')) { await pg.evaluate(() => window.form()); await pg.setViewportSize({ width: 420, height: 900 }); const f = path.join(out, 'form.png'); await pg.screenshot({ path: f }); console.log(f); }
    await pg.close();
  }
  await br.close(); if (bad.length) { console.log(bad.join('\n')); process.exitCode = 1; } else console.log('no control under 44 px, none over another, no page error');
})().catch((e) => { console.log(String(e.stack || e)); process.exit(1); });
