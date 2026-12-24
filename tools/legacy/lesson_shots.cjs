// Pictures of the library lessons while they are being rewritten: one board per language of the lab drawings, or the whole article.
// usage (after npm run lessons:quick):  node tools/legacy/lesson_shots.cjs <out folder> <book:i[:key=value…],…> [--page] [--w=1280]
//   itf:3:V=50:fl=false  lesson itf 3 with the slider V at 50 and the switch fl off · --page: the whole article of each lesson instead
//   prints any Arabic left in the English page and any error of the page. The pictures show paid lesson text: never publish them.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
(async () => { const a = process.argv.slice(2), W = +(a.find((x) => x.startsWith('--w=')) || '--w=390').slice(4), page = a.includes('--page'), [out, ids] = a.filter((x) => !x.startsWith('--')), D = path.join(__dirname, '../../dist/claude'), errs = [];
  fs.mkdirSync(out, { recursive: true });
  const s = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p === '/') p = '/index.html'; const f = path.join(D, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': /\.js$/.test(f) ? 'text/javascript' : 'text/html; charset=utf-8' }); fs.createReadStream(f).pipe(r); }); await new Promise((o) => s.listen(0, '127.0.0.1', o));
  const b = await chromium.launch();
  await Promise.all(['ar', 'en'].map(async (lang) => { const m = W < 900, c = await b.newContext({ viewport: { width: W, height: m ? 844 : 800 }, isMobile: m, hasTouch: m, deviceScaleFactor: 1.5 }), pg = await c.newPage(), shots = [];
    pg.on('pageerror', (e) => errs.push(lang + ' ' + String(e).slice(0, 200))); await pg.goto(`http://127.0.0.1:${s.address().port}/`); await pg.waitForFunction('typeof setTab==="function"&&typeof bwClose==="function"'); await pg.waitForTimeout(800);
    await pg.evaluate((l) => { try { if (BW.open) bwClose(); } catch (e) {} if (IL.lang !== l) ilSetLang(l); setTab('learn'); }, lang); await pg.waitForTimeout(400);
    for (const id of ids.split(',')) { const [k, i, ...set] = id.split(':');
      await pg.evaluate(([k, i, set]) => { lrnOpen(k, +i, false); const l = lrnCur(); set.forEach((x) => { const [n, v] = x.split('='); LRN.st[n] = v === 'true' ? true : v === 'false' ? false : +v; if (l.onSet) l.onSet(LRN.st, n); }); if (set.length) lrnRecalc(); }, [k, i, set]); await pg.waitForTimeout(900);
      if (page) await (await pg.$('#lArt')).screenshot({ path: path.join(out, `${id.replace(/[:=]/g, '-')}-${lang}-${W}.png`) }); else shots.push([id, await pg.evaluate(() => LRN.cv.toDataURL())]);
      if (lang === 'en') { const t = await pg.evaluate(() => [...document.querySelectorAll('#lArt *')].filter((e) => !e.children.length && /[ء-ي]/.test(e.textContent) && e.offsetParent).map((e) => e.textContent.trim().slice(0, 90))); if (t.length) console.log(id, 'ARABIC LEFT IN ENGLISH:', JSON.stringify(t)); } }
    if (!page) { const p2 = await c.newPage(); await p2.setContent('<body style="margin:0;background:#333;display:flex;flex-wrap:wrap;gap:8px;font:14px sans-serif;color:#fff">' + shots.map(([n, u]) => `<div>${n}<br><img src="${u}" style="width:${m ? 358 : 700}px"></div>`).join('') + '</body>'); await p2.setViewportSize({ width: m ? 1100 : 1420, height: 400 }); await p2.waitForTimeout(200); await p2.screenshot({ path: path.join(out, `board-${lang}-${W}.png`), fullPage: true }); } }));
  console.log('pictures in', out, '· page errors:', JSON.stringify(errs)); await b.close(); s.close(); })();
