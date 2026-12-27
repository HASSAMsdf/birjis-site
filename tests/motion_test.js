// The lessons' motions in a browser (tools/SPEC.md): six lessons, one of each kind, looked at closely in the app, on a phone (Arabic, touch) and on a desktop (English,
// mouse), with reduced motion, and in the lessons copy (no 3D there); then every lesson with a motion opened once (sweep, odd ones on the phone, even ones on the desktop) and
// every name of every flat scene (labels). Needs npm run build and node tools/pages/review_book.mjs. MOTION_PART=phone|desk|calm|copy|labels|view|sweepa|sweepb runs one part.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '../dist/claude'), IDS = ['E051', 'E058', 'E074', 'P030', 'P063', 'P055'], AR = /[\u0600-\u06ff]/, SCENE = { E051: 'flaps_extend', E058: 'wheel_explode', E074: 'fuel_flow', P030: 'pfd_tour', P063: 'traffic_pattern', P055: 'wind_triangle' };
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('FAIL', m); } };
const st = (pg) => pg.evaluate(() => document.querySelector('#lArt figure[data-motion]')._mo.state());
const pic = (pg) => pg.evaluate(() => { const c = document.querySelector('#lArt figure[data-motion] canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0, lit = 0; for (let i = 0; i < d.length; i += 4) { h = (h * 31 + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7) | 0; if (d[i] + d[i + 1] + d[i + 2] > 150) lit++; } return { h, lit: lit / (d.length / 4) }; });
const set = (pg, p) => pg.evaluate((v) => { const m = document.querySelector('#lArt figure[data-motion]')._mo; m.pause(); m.seek(v); }, p);
async function open(b, o, lang) {
  const c = await b.newContext(o), pg = await c.newPage(); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(String(e).slice(0, 300))); pg.on('console', (m) => { if (m.type() === 'error') pg.errs.push(m.text().slice(0, 300)); });
  await pg.goto(o.base + '/index.html'); await pg.waitForFunction('typeof setTab==="function"&&typeof bwClose==="function"', null, { timeout: 60000 });
  await pg.evaluate((l) => { try { if (BW.open) bwClose(); } catch (e) {} if (IL.lang !== l) ilSetLang(l); }, lang); return pg;
}
async function lesson(pg, id) {
  const t0 = Date.now(); await pg.evaluate((i) => c7OpenLesson(i), id); await pg.waitForFunction((i) => { const f = document.querySelector('#lArt figure[data-motion]'); return f && f._mo && f.dataset.motion === i; }, SCENE[id], { timeout: 30000 }).catch(() => ok(false, id + ': its motion does not open'));
  await pg.evaluate(() => document.querySelector('#lArt figure[data-motion] .mo-stage').scrollIntoView({ block: 'center' }));
  await pg.waitForFunction(() => { const f = document.querySelector('#lArt figure[data-motion]'); return f._mo.state().frames > 0 && f.querySelector('.mo-msg').hidden; }, null, { timeout: 60000 }).catch(() => ok(false, id + ': no picture')); return Date.now() - t0;
}
// the words a scene writes on its stage, at p
const words = (pg, p) => pg.evaluate((v) => { const f = document.querySelector('#lArt figure[data-motion]'), g = f.querySelector('canvas').getContext('2d'), out = [], o = g.fillText; g.fillText = function (t) { out.push(String(t).replace(/[\u2066\u2069]/g, '')); return o.apply(this, arguments); }; try { f._mo.pause(); f._mo.seek(v == null ? f._mo.state().p : v); } finally { delete g.fillText; } return out; }, p);
async function common(pg, id, tag, lang) {
  const w = `${id} ${tag}`; { const at = [0, 0.25, 0.5, 0.75, 1], up = [], dn = []; for (const p of at) { await set(pg, p); up.push(await pic(pg)); } for (const p of [...at].reverse()) { await set(pg, p); dn.unshift(await pic(pg)); } ok(up.every((a, i) => a.h === dn[i].h && a.lit > 0.004), `${w}: the same five pictures forwards and backwards`); } await set(pg, 0.37); const a = await pic(pg); await set(pg, 0.93); const z = await pic(pg); await set(pg, 0.37); const a2 = await pic(pg);
  ok(a.h === a2.h, `${w}: back to the same place, the same picture`); ok(a.h !== z.h, `${w}: the picture changes along the slider`); ok(a.lit > 0.004 && z.lit > 0.004, `${w}: something is drawn (${a.lit.toFixed(4)})`);
  const d = await pg.evaluate(() => { const f = document.querySelector('#lArt figure[data-motion]'), r = (e) => e.getBoundingClientRect(), on = [...f.querySelectorAll('.mo-steps li.on')]; return { side: document.documentElement.scrollWidth - innerWidth, small: [...f.querySelectorAll('.mo-bar button')].filter((b) => r(b).height < 44 || r(b).width < 44).map((b) => `${b.dataset.k || b.className} ${r(b).width.toFixed(1)}×${r(b).height.toFixed(1)}`), nums: [...f.querySelectorAll('.mo-nums button')].filter((b) => r(b).height < 24 || r(b).width < 24).map((b) => `${b.textContent} ${r(b).width.toFixed(1)}×${r(b).height.toFixed(1)}`), on: on.length, shown: [...f.querySelectorAll('.mo-steps li')].filter((l) => getComputedStyle(l).visibility === 'visible').length, text: f.textContent, img: f.querySelector('canvas').getAttribute('aria-label'), val: f.querySelector('.mo-range').getAttribute('aria-valuetext') }; });
  ok(d.side <= 0, `${w}: no sideways scroll (${d.side})`); ok(!d.small.length && !d.nums.length, `${w}: buttons big enough for a finger ${[...d.small, ...d.nums].join(', ')}`); ok(d.on === 1 && d.shown === 1, `${w}: one step's text at a time (${d.on}/${d.shown})`); ok(!!d.img && !!d.val, `${w}: names for a screen reader`);
  ok(lang === 'en' ? !AR.test(d.text) : AR.test(d.text), `${w}: texts in ${lang}`); ok(!/\{\{|undefined|NaN/.test(d.text), `${w}: no loose marks in the text`);
}
const ALL = ['engineer', 'pilot'].flatMap((t) => { const d = path.join(__dirname, '../content/c172/lessons', t); return fs.readdirSync(d).sort().map((f) => { const m = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')).body.find((x) => x.type === 'motion'); return m ? [f.slice(0, -5), m.scene, m.steps.length] : null; }).filter(Boolean); });
async function sweep(b, o, lang, odd) {
  const pg = await open(b, o, lang), mine = ALL.filter((x, i) => i % 2 === odd); let slow = 0, sl = '';
  for (const [id, scene, steps] of mine) { SCENE[id] = scene; await lesson(pg, id); const w = `${id} ${scene} ${lang}`, h = []; for (const p of [0, 0.5, 1]) { await set(pg, p); h.push(await pic(pg)); } const s = await st(pg); if (s.ms > slow) { slow = s.ms; sl = id; }
    ok(h.every((x) => x.lit > 0.004), `${w}: something is drawn ${h.map((x) => x.lit.toFixed(4))}`); ok(new Set(h.map((x) => x.h)).size > 1, `${w}: the picture moves`);
    const d = await pg.evaluate(() => { const f = document.querySelector('#lArt figure[data-motion]'); return { n: f.querySelectorAll('.mo-steps li').length, on: f.querySelectorAll('.mo-steps li.on').length, text: f.textContent, side: document.documentElement.scrollWidth - innerWidth }; });
    ok(d.n === steps && d.on === 1 && d.side <= 0, `${w}: ${d.n} steps of ${steps}, ${d.on} lit, sideways ${d.side}`); ok((lang === 'en' ? !AR.test(d.text) : AR.test(d.text)) && !/\{\{|undefined|NaN/.test(d.text), `${w}: its words`); if (pg.errs.length) { ok(false, `${w}: ${pg.errs.join(' | ')}`); pg.errs = []; } }
  console.log(`  ${mine.length} lessons ${lang}, the slowest picture ${slow.toFixed(1)} ms (${sl})`); await pg.context().close();
}
const parts = {
  async phone(b, base) {
    const pg = await open(b, { base, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, 'ar');
    for (const id of IDS) { const ms = await lesson(pg, id); await common(pg, id, '390 ar', 'ar'); const s = await st(pg); console.log(`  ${id}: first picture ${ms} ms, ${s.ms.toFixed(1)} ms a picture`);
      await pg.locator('#lArt .mo-nums button').nth(2).tap(); const q = await st(pg); ok(q.step === 2 && !q.run, `${id}: a tap on step 3 goes there and stays`);
      if (id === 'E051') for (const [k, deg] of [[1, '10'], [2, '20'], [3, '30']]) { await pg.locator('#lArt .mo-nums button').nth(k).tap(); const t = await words(pg, null); ok(t.some((x) => new RegExp('^' + deg + '\\s*°').test(x)), `E051: step ${k + 1} stands at ${deg}° (${t.join(' / ')})`); } }
    ok(!pg.errs.length, 'phone: no errors ' + pg.errs.join(' | ')); await pg.context().close();
  },
  async desk(b, base) {
    const pg = await open(b, { base, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, 'en');
    for (const id of IDS) { await lesson(pg, id); await common(pg, id, '1280 en', 'en'); }
    await lesson(pg, 'P055'); await pg.waitForFunction(() => document.querySelector('#lArt figure[data-motion]')._mo.state().run, null, { timeout: 8000 }).catch(() => ok(false, 'in sight for the first time: it plays by itself')); await set(pg, 0); const F = pg.locator('#lArt figure[data-motion]'), rng = F.locator('.mo-range'), play = F.locator('.mo-play');
    await play.click(); await pg.waitForTimeout(1200); const r1 = await st(pg); ok(r1.run && r1.p > 0.01, 'play: the motion runs ' + JSON.stringify(r1)); await play.click(); const r2 = await st(pg); await pg.waitForTimeout(500); const r3 = await st(pg); ok(!r3.run && r3.p === r2.p && r3.frames === r2.frames, 'pause: it stands still and draws nothing');
    const bx = await rng.boundingBox();   // read after the clicks: a click may scroll the page
    await pg.mouse.move(bx.x + bx.width * 0.2, bx.y + bx.height / 2); await pg.mouse.down(); await pg.mouse.move(bx.x + bx.width * 0.7, bx.y + bx.height / 2, { steps: 8 }); const m1 = await st(pg); await pg.mouse.move(bx.x + bx.width * 0.4, bx.y + bx.height / 2, { steps: 6 }); const m2 = await st(pg); await pg.mouse.up(); ok(Math.abs(m1.p - 0.7) < 0.06 && Math.abs(m2.p - 0.4) < 0.06, `drag forwards and back follows the hand (${m1.p}, ${m2.p})`);
    await rng.focus(); await pg.keyboard.press('ArrowRight'); const k1 = await st(pg); await pg.keyboard.press('ArrowLeft'); const k2 = await st(pg); ok(k1.p > m2.p && Math.abs(k2.p - m2.p) < 0.002, 'arrow keys move it both ways'); await pg.keyboard.press('PageUp'); ok((await st(pg)).step === k2.step + 1, 'PageUp: the next step');
    await F.locator('.mo-again').click(); ok((await st(pg)).p === 0, 'restart: back to the start'); await play.click(); await pg.evaluate(() => scrollTo(0, 0)); await pg.waitForTimeout(400); const h1 = await st(pg); await pg.waitForTimeout(500); const h2 = await st(pg); ok(h1.frames === h2.frames, 'out of sight: no drawing');
    await lesson(pg, 'P063'); ok((await pg.evaluate(() => document.querySelectorAll('figure[data-motion]').length)) === 1, 'another lesson: one motion on the page'); ok(!pg.errs.length, 'desktop: no errors ' + pg.errs.join(' | ')); await pg.context().close();
  },
  async calm(b, base) {
    const pg = await open(b, { base, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce' }, 'ar');
    for (const id of ['E058', 'E074']) { await lesson(pg, id); await pg.waitForTimeout(700); const a = await st(pg); ok(!a.run && a.p === 0, `${id} reduced motion: nothing starts by itself`); const pl = pg.locator('#lArt .mo-play'); ok((await pl.textContent()).includes('الخطوة'), `${id} reduced motion: the button goes to the next step`); await pl.tap(); const c = await st(pg); await pg.waitForTimeout(400); const e = await st(pg); ok(c.step === 1 && !c.run && e.frames === c.frames, `${id} reduced motion: one still picture a step`); }
    ok(!pg.errs.length, 'reduced motion: no errors ' + pg.errs.join(' | ')); await pg.context().close();
  },
  // every lesson that has a motion, opened in the app: its own scene, drawn, moving along the slider, its steps in the page's language, no error
  sweepa: (b, base) => sweep(b, { base, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, 'ar', 0),
  sweepb: (b, base) => sweep(b, { base, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, 'en', 1),
  // every name the flat scenes write, with the page's own font, at the stage sizes of a phone upright, a phone on its side and a desktop:
  // inside the stage, and no name on another (the numbers of the two tapes run under their windows by design)
  async labels(b) {
    const R = path.join(__dirname, '..'), js = require(R + '/node_modules/esbuild').buildSync({ stdin: { contents: 'export { SCENES } from "./index.js";', resolveDir: R + '/site/v2/motion/scenes' }, bundle: true, format: 'iife', globalName: 'SC', write: false }).outputFiles[0].text;
    const face = (w) => ['arabic', 'latin'].map((k) => `@font-face{font-family:"IBM Plex Sans Arabic";font-weight:${w};unicode-range:${k === 'arabic' ? 'U+0600-06FF' : 'U+0000-00FF'};src:url(data:font/woff2;base64,${fs.readFileSync(`${R}/node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-${k}-${w}-normal.woff2`).toString('base64')})}`).join('');
    const pg = await b.newPage(); await pg.setContent(`<style>${[500, 600, 700].map(face).join('')}</style><canvas></canvas>`); await pg.addScriptTag({ content: js });
    const FACT = Object.fromEntries([R + '/content/facts/c172s.json', ...fs.readdirSync(R + '/content/facts.d').map((f) => R + '/content/facts.d/' + f)].flatMap((f) => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return Array.isArray(j) ? j : j.facts || []; }).map((f) => [f.key, `${f.value} ${f.unit || ''}`.trim()]));
    const out = await pg.evaluate(async (FACT) => {
      for (const w of [500, 600, 700]) for (const t of ['ابج', 'abc']) await document.fonts.load(w + ' 14px "IBM Plex Sans Arabic"', t);
      const C = { bg: '#0b0d10', ink: '#eee', muted: '#999', accent: '#ffb03a', power: '#e55', caution: '#fa0', hyd: '#39c', fuel: '#fa0', ctrl: '#48f', elec: '#fd0', sys: '#3cc', struct: '#889', line: '#333', panel: '#111' }, cv = document.querySelector('canvas'), g = cv.getContext('2d'), bad = new Set(), orig = g.fillText.bind(g); let box = [], seen = 0;
      g.fillText = (t, x, y) => { const m = g.measureText(t), T = g.getTransform(); if (T.b === 0 && g.globalAlpha > 0.5) { seen++; box.push([t.replace(/[\u2066\u2069]/g, ''), T.a * (x - m.actualBoundingBoxLeft) + T.e, T.d * (y - m.actualBoundingBoxAscent) + T.f, T.a * (x + m.actualBoundingBoxRight) + T.e, T.d * (y + m.actualBoundingBoxDescent) + T.f]); } orig(t, x, y); };
      for (const sc of Object.values(SC.SCENES).filter((x) => !x.three)) for (const lang of ['ar', 'en']) for (const [W, H] of [[340, 340], [673, 421], [600, 223], [760, 428]]) for (let i = 0; i <= 30; i++) { box = []; cv.width = W; cv.height = H; sc.draw(g, W, H, i / 30, C, { t: (a) => (lang === 'en' ? sc.labels[a] || a : a), fact: (k) => FACT[k] || '', lang, dpr: 1, reduced: false });
        box.forEach((A, a) => { if (A[1] < -1 || A[2] < -1 || A[3] > W + 1 || A[4] > H + 1) bad.add(`${sc.id} ${lang} ${W}x${H}: «${A[0]}» leaves the stage`); box.slice(a + 1).forEach((B) => { if (/^\d+$/.test(A[0]) && /^\d+$/.test(B[0])) return; if (Math.min(A[3], B[3]) - Math.max(A[1], B[1]) > 2 && Math.min(A[4], B[4]) - Math.max(A[2], B[2]) > 2) bad.add(`${sc.id} ${lang} ${W}x${H}: «${A[0]}» on «${B[0]}»`); }); }); }
      return { bad: [...bad], seen }; }, FACT);
    ok(out.seen > 5000 && !out.bad.length, `names: none cut, none on another (${out.seen} written) ${out.bad.slice(0, 6).join('; ')}`); await pg.close();
  },
  // the motion's picture does not follow what the student does in the 3D view, the view comes back at its own size, and with no 3D the steps still move
  async view(b, base) {
    const pg = await open(b, { base, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, 'ar');
    await lesson(pg, 'E051'); await set(pg, 0.6); const a = await pic(pg); const cut = await pg.evaluate(() => { if (typeof c7xCut !== 'function') return false; c7xCut(true); return true; }); await set(pg, 0.2); await set(pg, 0.6); const c = await pic(pg); ok(cut && a.h === c.h, 'E051: the same picture with the 3D view cut open');
    await pg.evaluate(() => { c7xCut(false); }); await set(pg, 0.6); ok((await pic(pg)).h === a.h, 'E051: and closed again');
    const size = await pg.evaluate(async () => { setTab('spec'); await new Promise((r) => setTimeout(r, 900)); const q = document.querySelector('#gl canvas, canvas#gl') || [...document.querySelectorAll('canvas')].find((e) => e.getContext('webgl2') || e.getContext('webgl')), r = q.getBoundingClientRect(); return { bw: q.width, bh: q.height, w: r.width, h: r.height }; });
    ok(size.w > 100 && Math.abs(size.bw / size.bh - size.w / size.h) < 0.03, 'the 3D view has its own shape again after a motion used it ' + JSON.stringify(size)); ok(!pg.errs.length, 'view: no errors ' + pg.errs.join(' | ')); await pg.context().close();
    const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }), p2 = await c2.newPage(), errs = []; p2.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); await p2.goto(`${base}/lessons.html#E058`); await p2.waitForSelector('[data-v="E058"] figure[data-motion]', { timeout: 20000 }); await p2.waitForTimeout(500);
    const d = await p2.evaluate(() => { const f = document.querySelector('[data-v="E058"] figure[data-motion]'), at = () => [...f.querySelectorAll('.mo-steps li')].findIndex((l) => l.classList.contains('on')), a0 = at(); f.querySelector('.mo-play').click(); const a1 = at(); f.querySelector('.mo-play').click(); return { a0, a1, a2: at(), flat: f.classList.contains('flat') }; });
    ok(d.flat && d.a0 === 0 && d.a1 === 1 && d.a2 === 2, 'no 3D on the page: the button walks through the steps ' + JSON.stringify(d)); ok(!errs.length, 'no 3D: no errors ' + errs.join(' | ')); await c2.close();
  },
  async copy(b, base) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }), pg = await c.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    for (const [id, run] of [['P055', true], ['E058', false]]) { await pg.goto(`${base}/lessons.html#${id}`); await pg.waitForSelector(`[data-v="${id}"] figure[data-motion]`, { timeout: 20000 }); const d = await pg.evaluate(async (i) => { const f = document.querySelector(`[data-v="${i}"] figure[data-motion]`); f.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 500)); f._mo.pause(); f._mo.seek(0.6); return { fr: f._mo.state().frames, msg: f.querySelector('.mo-msg').hidden ? '' : f.querySelector('.mo-msg').textContent, steps: f.querySelectorAll('.mo-steps li').length }; }, id); ok(run ? d.fr > 0 && !d.msg : d.msg.includes('داخل التطبيق'), `lessons copy ${id}: ${JSON.stringify(d)}`); ok(d.steps >= 3, `lessons copy ${id}: its steps are there`); }
    ok(!errs.length, 'lessons copy: no errors ' + errs.join(' | ')); await c.close();
  },
};
(async () => {
  const s = http.createServer((q, r) => { const f = path.join(DIR, q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': /\.js$/.test(f) ? 'text/javascript' : 'text/html; charset=utf-8' }); fs.createReadStream(f).pipe(r); }); await new Promise((r) => s.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), base = `http://127.0.0.1:${s.address().port}`;
  for (const k of (process.env.MOTION_PART || 'phone,desk,calm,copy,labels,view,sweepa,sweepb').split(',')) try { await parts[k](b, base); } catch (e) { ok(false, `${k}: ${String(e.stack || e).slice(0, 500)}`); }
  await b.close(); s.close(); console.log(bad.length ? `MOTION FAILED: ${bad.length} of ${n}` : `MOTION OK: ${n} checks`); process.exit(bad.length ? 1 : 0);
})();
