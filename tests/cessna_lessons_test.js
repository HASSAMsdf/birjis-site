// The library lessons already rewritten with the Cessna 172 as their example ("done" in content/legacy/lesson-class.json; the owner, prompt 5):
// each opens in Arabic and in English at phone width; no airliner in anything it shows or draws, no Arabic letter left in English; at the ends
// of every slider, with every switch and every example button, no reading is NaN, undefined or infinite and the drawing does not throw; as it
// opens and after each example button no text of the drawing is cut by its edge or runs over another text; an aircraft drawn in it is the
// Cessna even when another one is chosen; its «show on the aircraft» button names Cessna parts that exist and opens the first of them.
// usage: node tests/cessna_lessons_test.js [book:i,…]     (after npm run build && node tools/pages/review_book.mjs; ids: these lessons, finished or not)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname), D = path.join(ROOT, 'dist/claude'), C = JSON.parse(fs.readFileSync(ROOT + '/content/legacy/lesson-class.json', 'utf8')).lessons;
const IDS = process.argv[2] ? process.argv[2].split(',') : Object.keys(C).filter((k) => C[k].done), JET = 'A380|\\b747\\b|\\b737\\b|Airbus|Boeing|بوينغ|بوينج|إيرباص|ايرباص';
let ok = 0; const bad = [], warn = []; const check = (c, m) => { if (c) ok++; else { bad.push(m); console.log('  FAIL', m); } };
(async () => {
  const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p === '/') p = '/index.html'; const f = path.join(D, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': /\.js$/.test(f) ? 'text/javascript' : 'text/html; charset=utf-8' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o)); const b = await chromium.launch();
  await Promise.all(['ar', 'en'].map(async (lang) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), pg = await c.newPage(); let errs = [];
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errs.push(m.text().slice(0, 200)); });
    await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction('typeof setTab==="function"&&typeof bwClose==="function"&&typeof LESSONS==="object"'); await pg.waitForTimeout(700);
    await pg.evaluate((l) => { try { if (BW.open) bwClose(); } catch (e) {} if (IL.lang !== l) ilSetLang(l); setTab('learn'); LRN.play = false; }, lang); await pg.waitForTimeout(400);
    // the texts of the drawing with their boxes on the screen of the canvas, and which aircraft is drawn
    await pg.evaluate(() => { window.__tx = null; window.__ces = 0; window.__pl = 0; const P = CanvasRenderingContext2D.prototype, f0 = P.fillText;
      P.fillText = function (s, x, y) { if (window.__tx && this.canvas === LRN.cv) { const m = this.measureText(s), t = this.getTransform(), k = Math.hypot(t.a, t.b) || 1, X = t.a * x + t.c * y + t.e, Y = t.b * x + t.d * y + t.f;
        window.__tx.push({ s: String(s).replace(/[\u2066-\u2069]/g, ''), rot: Math.abs(t.b) > 1e-6, l: X - m.actualBoundingBoxLeft * k, r: X + m.actualBoundingBoxRight * k, t: Y - m.actualBoundingBoxAscent * k, b: Y + m.actualBoundingBoxDescent * k, k }); } return f0.apply(this, arguments); };
      const l0 = lplane, c0 = lcessna; lplane = function () { window.__pl++; return l0.apply(this, arguments); }; lcessna = function () { window.__ces++; return c0.apply(this, arguments); }; });
    for (const id of IDS) { const [k, i] = id.split(':'), at = `${id} ${lang}`; errs = []; await pg.evaluate(([k, i]) => lrnOpen(k, +i, false), [k, i]); await pg.waitForTimeout(260);
      // the canvas has taken the size of this lesson (on a busy computer that can be later than the pause above)
      const fit = () => pg.waitForFunction(() => { const v = LRN.cv; return v && v.clientWidth && Math.abs(v.height - v.clientHeight * v.width / v.clientWidth) < 3; }, null, { timeout: 8000 }).then(() => true, () => false); check(await fit(), `${at}: the drawing never took its size`);
      const r = await pg.evaluate(([jet, en]) => { const l = lrnCur(), J = new RegExp(jet), art = document.querySelector('#lArt'), out = { nan: [], cut: [], over: [], jet: [], thr: [], ces: true, parts: null };
        const cv = LRN.cv, dpr = cv.width / cv.clientWidth, W = cv.clientWidth, H = cv.clientHeight, g = cv.getContext('2d');
        const draw = (tag, layout) => { window.__tx = []; window.__pl = window.__ces = 0; const st = LRN.st; try { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (l.step) for (let n = 0; n < 3; n++) { st.t += 0.03; l.step(st, 0.03, W, H); } l.draw(g, W, H, st, LRN.C); } catch (e) { out.thr.push(tag + ': ' + e); } const T = window.__tx; window.__tx = null;
          T.forEach((t) => { if (J.test(t.s)) out.jet.push(t.s); if (/NaN|undefined|Infinity/.test(t.s)) out.nan.push(tag + ' drawing: ' + t.s); });
          if (window.__pl && window.__ces < window.__pl) out.ces = false; const m = 2 * dpr;
          if (layout) { T.forEach((t) => { if (t.s.trim() && (t.l < -m || t.t < -m || t.r > cv.width + m || t.b > cv.height + m)) out.cut.push(tag + ': ' + t.s); });
            for (let a = 0; a < T.length; a++) for (let c = a + 1; c < T.length; c++) { const p = T[a], q = T[c]; if (p.rot || q.rot || !p.s.trim() || !q.s.trim() || p.s === q.s) continue; const w = Math.min(p.r, q.r) - Math.max(p.l, q.l), h = Math.min(p.b, q.b) - Math.max(p.t, q.t); if (w > 3 * dpr && h > 3 * dpr) out.over.push(`${tag}: «${p.s}» × «${q.s}»`); } } };
        const read = (tag) => { const s = l.ro(LRN.st).map((x) => x.join('=')).join(' ; '); if (/NaN|undefined|Infinity|∞/.test(s)) out.nan.push(tag + ': ' + s.slice(0, 160)); };
        const set = (o, key) => { Object.assign(LRN.st, o); if (l.onSet) l.onSet(LRN.st, key); if (l.calc) l.calc(LRN.st); };
        out.text = [...art.querySelectorAll('*')].filter((e) => !e.children.length && e.offsetParent).map((e) => e.textContent).filter((s) => J.test(s) || (en && /[ء-ي]/.test(s))).map((s) => s.trim().slice(0, 80));
        const all = JSON.stringify([l.ar, l.en, l.alt, l.intro, l.note, l.quiz, l.eq, l.ref, (l.ctl || []).map((x) => x.ar), (l.pre || []).map((x) => x.ar), (l.tog || []).map((x) => x.ar), l.show && l.show.ar]); if (J.test(all)) out.jet.push('text: ' + all.match(J)[0]);
        read('open'); draw('open', true); const S0 = {}; (l.ctl || []).forEach((c) => (S0[c.k] = LRN.st[c.k])); (l.tog || []).forEach((t) => (S0[t.k] = LRN.st[t.k]));
        const tg = l.tog || []; for (let m = 0; m < Math.min(4, 1 << tg.length); m++) { const o = {}; tg.forEach((t, n) => (o[t.k] = !!(S0[t.k] ^ ((m >> n) & 1)))); (l.ctl || []).forEach((c) => [c.min, c.max].forEach((v) => { set(Object.assign({}, S0, o, { [c.k]: v }), c.k); read(c.k + '=' + v); draw(c.k + '=' + v); })); }
        (l.pre || []).forEach((p) => { set(S0, 'pre'); set(p.set, 'pre'); read(p.ar); draw(p.ar, true); }); set(S0, 'pre');
        const a0 = S.ac; try { S.ac = 'a380'; draw('another aircraft'); } finally { S.ac = a0; }
        if (l.show && l.show.c7) out.parts = l.show.c7.filter((p) => { const x = PARTS['c7_' + p]; return !x || x.only !== 'c172'; }); else if (l.show && !l._c7) out.parts = ['no show.c7'];
        lrnRecalc(); return out; }, [JET, lang === 'en']);
      check(!r.text.length, `${at}: another aircraft or Arabic left in the page: ${r.text.slice(0, 3).join(' | ')}`); check(!r.jet.length, `${at}: another aircraft in the lesson: ${r.jet.slice(0, 3).join(' | ')}`);
      check(!r.nan.length, `${at}: a reading is not a number: ${r.nan.slice(0, 2).join(' | ')}`); check(!r.thr.length, `${at}: the drawing throws: ${r.thr.slice(0, 2).join(' | ')}`); check(!r.cut.length, `${at}: cut text: ${r.cut.slice(0, 4).join(' | ')}`); check(!r.over.length, `${at}: text over text: ${r.over.slice(0, 4).join(' | ')}`);
      check(r.ces, `${at}: draws an aircraft that is not the Cessna`); check(!r.parts || !r.parts.length, `${at}: show button: ${r.parts}`);
      if (lang === 'ar' && await pg.$('#lArt [data-show]')) { await pg.evaluate(() => document.querySelector('#lArt [data-show]').click()); await pg.waitForTimeout(250); const s = await pg.evaluate(() => { const l = lrnCur(), o = { tab: S.tab, sel: S.sel, want: 'c7_' + ((l.show.c7 || [])[0]) }; return o; }); check(s.tab === 'parts' && s.sel === s.want, `${at}: the show button opened ${s.tab}/${s.sel}, not ${s.want}`); await pg.evaluate(() => setTab('learn')); await pg.waitForTimeout(150); }
      check(!errs.length, `${at}: console: ${errs.slice(0, 2).join(' | ')}`); }
    await c.close(); }));
  await b.close(); srv.close(); if (bad.length) { console.log(`CESSNA LESSONS FAILED: ${bad.length} of ${ok + bad.length}`); process.exit(1); } console.log(`CESSNA LESSONS OK: ${IDS.length} lessons, ${ok} checks`);
})().catch((e) => { console.error(e); process.exit(1); });
