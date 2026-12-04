// The owner's review copy (tools/pages/review_book.mjs → dist/review/), opened from disk (file://) as a Claude artifact would show it, with
// no server: c172.html is the new Cessna 172 viewer (100 named parts) as one page that makes no request to any host and logs no error;
// its links go to this copy's views (index.html#part-…, index.html#E…/P…), not to the site; the lessons' «show on the plane» links in
// index.html open c172.html#parts=… with those parts selected; index.html's start view has the button to it; atlas.html's «Cessna 172»
// button and its section-1 Home card open c172.html (and the card links the lessons), not the old 3D-only dialog.
// Also dist/app, the PUBLIC copy (the app, the viewer, the titles): nothing paid in it, and its buttons and links work.
// Not in check.sh: dist/review is built separately.   usage: node tests/review_book_test.js [--shots DIR]   (after npm run build && node tools/pages/review_book.mjs)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const LEAK = require('./lib/leak.cjs');   // the leak tripwires (PLAN 0.1), shared with security_test and c172_gen_test
const ROOT = path.dirname(__dirname), DIR = ROOT + '/dist/review', THREE = fs.readFileSync(ROOT + '/node_modules/three/build/three.min.js');
const si = process.argv.indexOf('--shots'), SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : '';
const F = (f, hash = '') => pathToFileURL(path.join(DIR, f)).href + hash;
const PCAT = JSON.parse(fs.readFileSync(ROOT + '/content/catalog/parts.json', 'utf8')).parts, NAME = Object.fromEntries(PCAT.map((p) => [p.id, p.name_ar]));
const fails = [], oks = []; const ok = (c, m) => (c ? oks : fails).push(m);
(async () => {
  for (const f of ['index.html', 'c172.html', 'atlas.html']) if (!fs.existsSync(path.join(DIR, f))) { console.log(`FAIL dist/review/${f} missing: run node tools/pages/review_book.mjs`); process.exit(1); }
  // ---- the file itself: a page of its own (a second page of an artifact gets no wrapper), small enough
  const src = fs.readFileSync(DIR + '/c172.html', 'utf8'), size = fs.statSync(DIR + '/c172.html').size;
  ok(/^<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width[^"]*">/.test(src), 'c172.html starts with <!doctype html>, <html lang="ar" dir="rtl">, charset and viewport');
  ok(size < 4e6, `c172.html is ${(size / 1e6).toFixed(2)} MB (artifact limit 16 MB)`);
  const css = src.slice(src.indexOf('<style>'), src.indexOf('</style>')), markup = src.replace(/<script>[\s\S]*?<\/script>/g, '').replace(/<style>[\s\S]*?<\/style>/, '');
  ok(!/@import|url\((?!data:)/i.test(css) && !/<(script|img|iframe)[^>]+src=|<link[^>]+href=/i.test(markup), 'c172.html loads no script, stylesheet, font or image by URL (all inline)');
  ok((src.match(/<\/script>/g) || []).length === 2, 'c172.html has exactly its two inline scripts (data + viewer)');
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(w, h, url, o = {}) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }), pg = await ctx.newPage(), errs = [], net = [];
    pg.on('pageerror', (e) => errs.push('page error: ' + String(e).slice(0, 200)));
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    pg.on('request', (q) => { if (/^https?:/i.test(q.url())) net.push(q.url()); });
    if (o.app) { // atlas.html is the app: three.js r128 from cdnjs and the fonts from Google, answered here (no network); its preview sign-in done once
      await pg.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: THREE }));
      await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
      await pg.addInitScript(() => { try { localStorage.setItem('birjis-preview-user', JSON.stringify({ email: 't@example.com', name: '', paidUntil: 0, active: false, admin: false, google: false, password: false, preview: true })); } catch (e) {} }); }
    await pg.goto(url, { waitUntil: 'load' }); return { ctx, pg, errs, net };
  }
  const ready = (pg) => pg.waitForFunction('window.__v3d&&__v3d.nodes().length', null, { timeout: 90000 });
  const cardTitle = (pg) => pg.evaluate('document.querySelector(".vcard")&&!document.querySelector(".vcard").hidden?document.querySelector(".vcard h3").textContent:""');
  const clean = (S, tag, net = true) => { S.errs.forEach((e) => fails.push(`${tag}: ${e}`)); if (net) ok(!S.net.length, `${tag}: no request to any http(s) host ${[...new Set(S.net)].slice(0, 5).join(' ')}`); };

  // ---- c172.html at a phone and a desktop size: the viewer starts by itself, 100 named parts, right to left, no sideways scroll
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const S = await open(w, h, F('c172.html')), pg = S.pg, T = `c172.html ${w}px`;
    try {
      await ready(pg); await pg.waitForTimeout(2500);
      ok((await pg.evaluate('__v3d.nodes().length')) === 100, `${T}: the viewer reports 100 named part nodes`);
      ok(await pg.evaluate('document.documentElement.dir==="rtl"&&document.documentElement.lang==="ar"&&!!document.querySelector(".vstage canvas")'), `${T}: rtl, Arabic, a canvas`);
      ok(await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), `${T}: no sideways scroll`);
      ok(await pg.evaluate('document.fonts.ready.then(()=>[...document.fonts].some((f)=>f.family.includes("IBM Plex Sans Arabic")&&f.status==="loaded"))'), `${T}: the inline Arabic font loaded`);
      const drawn = await pg.evaluate(() => { window.__v3d.stats(); /* renders now: the WebGL drawing buffer is read in the same task */ const c = document.querySelector('.vstage canvas'), t = document.createElement('canvas'); t.width = 120; t.height = 90; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 120, 90);
        const d = g.getImageData(0, 0, 120, 90).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 300) k++; return k / (d.length / 4); });   // the white plane on the dark studio
      ok(drawn > 0.03, `${T}: the plane is drawn (${(drawn * 100).toFixed(1)}% light pixels)`);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: `${SHOTS}/review-c172-${w}x${h}.png` }); }
      const bar = await pg.evaluate(() => { const b = document.querySelector('.vbar').getBoundingClientRect(); return [...document.querySelectorAll('.vbar > *')].filter((k) => { const r = k.getBoundingClientRect(); return !(r.left >= b.left - 0.5 && r.right <= b.right + 0.5 && r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5 && r.left >= 0 && r.right <= innerWidth && r.width >= 44 && r.height >= 44); }).map((k) => k.title || k.dataset.a); });
      ok(!bar.length, `${T}: every toolbar button (⋯ and fullscreen too) inside the bar and the screen, 44 px or more ${bar.join(', ')}`);
      if (w === 1280) {
        await pg.evaluate('__v3d.select("propeller")'); await pg.waitForTimeout(600);
        const L = await pg.evaluate('({card:[...document.querySelectorAll(".vcard a")].map((a)=>a.getAttribute("href")), cockpit:!!document.querySelector(".vbar .vlink")})');
        ok(L.card.length === 1 && L.card[0] === 'index.html#part-propeller' && !L.cockpit, `${T}: the card links this copy's part view, no Meyslon or cockpit link (they need the site) ${JSON.stringify(L)}`);
        await pg.evaluate('__v3d.select(null); __v3d.tour("fuel")'); await pg.waitForTimeout(800);
        ok(/^index\.html#[EP]\d{3}$/.test(await pg.evaluate('(document.querySelector(".vtour a.btn")||{}).getAttribute?.("href")||""')), `${T}: a guided tour links its lesson in index.html`); await pg.evaluate('__v3d.tour("")');
        await pg.evaluate('location.hash="parts=spinner"'); await pg.waitForTimeout(900); ok((await cardTitle(pg)) === NAME.spinner, `${T}: a new #parts=spinner selects the spinner`);
        await Promise.all([pg.waitForURL((u) => /index\.html#part-spinner$/.test(u.href), { timeout: 15000 }), pg.click('.vcard a.btn')]); await pg.waitForTimeout(600);
        ok(await pg.evaluate('!document.querySelector("main [data-v=\\"part-spinner\\"]").hidden'), `${T}: «البطاقة الكاملة» opens the spinner card in index.html`);
      }
    } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
    clean(S, T); await S.ctx.close();
  }

  // ---- c172.html#parts=… on phones and a desktop: the stage lands 8 px below the sticky header (one or two lines here, and shorter once the
  // inline Arabic font has swapped in), not under it; no part label shows through the card
  for (const [w, h] of [[360, 844], [390, 844], [412, 844], [480, 844], [1280, 800]]) {
    const S = await open(w, h, F('c172.html', '#parts=nose_gear_strut')), pg = S.pg, T = `c172.html#parts=nose_gear_strut ${w}px`;
    try {
      await ready(pg); await pg.evaluate('document.fonts.ready'); await pg.waitForTimeout(1500);
      const d = await pg.evaluate(() => { const h = document.querySelector('.rv-top').getBoundingClientRect().bottom, s = document.querySelector('.v3d').getBoundingClientRect().top, c = document.querySelector('.vcard').getBoundingClientRect();
        const over = [...document.querySelectorAll('.vlabel')].filter((l) => { const r = l.getBoundingClientRect(); return getComputedStyle(l).display !== 'none' && r.width > 0 && r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; }).length;
        return { header: Math.round(h), stage: Math.round(s), y: Math.round(scrollY), end: scrollY >= document.documentElement.scrollHeight - innerHeight - 1, card: !document.querySelector('.vcard').hidden, over }; });
      ok((await cardTitle(pg)) === NAME.nose_gear_strut && d.y > 0 && d.stage >= d.header && (Math.abs(d.stage - d.header - 8) <= 2 || d.end), `${T}: the part is selected and the stage lands 8 px below the header ${JSON.stringify(d)}`);
      ok(d.card && !d.over, `${T}: no part label overlaps the open card ${JSON.stringify(d)}`);
    } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
    clean(S, T); await S.ctx.close(); }

  // ---- index.html: the button on the start view; a lesson's «show on the plane» link opens c172.html with its parts selected
  { const S = await open(1280, 800, F('index.html')), pg = S.pg, T = 'index.html';
    try {
      const btn = await pg.evaluate('[...document.querySelectorAll("[data-v=index] a.btn")].find((a)=>a.getAttribute("href")==="c172.html")?.textContent||""');
      ok(btn === 'افتح المجسّم ثلاثي الأبعاد (100 قطعة)', `${T}: the start view has «${btn}» → c172.html`);
      const L = await pg.evaluate('({site:document.querySelectorAll("a[href^=\\"/c172/?parts\\"]").length, lessons:[...document.querySelectorAll("article[data-v^=E] a.show3d, article[data-v^=P] a.show3d")].map((a)=>a.getAttribute("href")), parts:document.querySelectorAll("article[data-v^=part-] a.show3d[href^=\\"c172.html#parts=\\"]").length})');
      ok(!L.site && L.lessons.length > 50 && L.lessons.every((h) => /^c172\.html#parts=[a-z0-9_,]+(&mode=[a-z]+)?$/.test(h)), `${T}: ${L.lessons.length} lesson links «اعرض على الطائرة» go to c172.html#parts=… (none to the site)`);
      ok(L.parts === 100, `${T}: every part card has «اعرضها على الطائرة» → c172.html#parts=<id> (${L.parts})`);
      const pick = L.lessons.find((h) => h.includes(',')) || L.lessons[0], first = decodeURIComponent(pick.split('#parts=')[1]).split(/[,&]/)[0];
      await Promise.all([pg.waitForURL((u) => u.pathname.endsWith('/c172.html'), { timeout: 15000 }), pg.goto(new URL(pick, pg.url()).href)]); await ready(pg); await pg.waitForTimeout(1200);
      ok((await cardTitle(pg)) === NAME[first], `${T}: ${pick} opens c172.html with «${NAME[first]}» selected`);
    } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
    clean(S, T); await S.ctx.close(); }

  // ---- atlas.html (the app): the Cessna 172 is the fourth aircraft of the selector (no separate button); the section-1 Home card links
  // c172.html and the lessons
  { const S = await open(1280, 800, F('atlas.html'), { app: true }), pg = S.pg, T = 'atlas.html';
    try {
      await pg.waitForFunction('typeof setTab==="function"&&typeof c7Where==="function"&&!!document.querySelector(\'.top .seg [data-ac="c172"]\')', null, { timeout: 30000 }); await pg.waitForTimeout(1200);
      ok(await pg.evaluate('!document.querySelector(\'meta[name="birjis-acct"]\')&&c7Where().hub==="c172.html"&&!document.getElementById("c7Btn")'), `${T}: the review copy names c172.html as the Cessna section, and has no separate Cessna button`);
      await pg.evaluate('setTab("home")'); await pg.waitForTimeout(800);
      const card = await pg.evaluate('[...document.querySelectorAll(".secv2c")][0]?.querySelectorAll("a.btn")?[...document.querySelectorAll(".secv2c")][0].querySelectorAll("a.btn").length&&[...[...document.querySelectorAll(".secv2c")][0].querySelectorAll("a.btn")].map((a)=>a.getAttribute("href")):[]');
      ok(JSON.stringify(card) === '["c172.html","index.html"]', `${T}: section-1 Home card links the full model and the lessons ${JSON.stringify(card)}`);
      // its first button «افتح في التطبيق» picks the Cessna in the app itself (AMENDMENTS 14: this line used to say there is none)
      ok(await pg.evaluate('(b=>!!b&&b.dataset.secac==="c172"&&b.textContent.trim()==="افتح في التطبيق")(document.querySelector(".secv2c .secv2b>*"))'), `${T}: section-1 Home card opens the Cessna in the app first`);
      await pg.click('.secv2c [data-secac="c172"]'); await pg.waitForFunction('S.ac==="c172"&&S.tab==="parts"', null, { timeout: 30000 }).catch(() => {});
      ok(await pg.evaluate('S.ac==="c172"&&S.tab==="parts"&&location.pathname.endsWith("/atlas.html")'), `${T}: «افتح في التطبيق» on the section-1 card picks the Cessna and opens Parts`);
      // the strip is redrawn on every account change ("acct": the preview sign-in, the owner check); its airliner buttons must still work after that
      await pg.evaluate('setTab("home")'); await pg.waitForTimeout(600); await pg.evaluate('acRefresh()'); await pg.evaluate('document.querySelector("[data-secac=b737]").click()'); await pg.waitForTimeout(900);
      ok(await pg.evaluate('document.querySelectorAll(".secv2").length<=1&&S.ac==="b737"&&S.tab==="parts"'), `${T}: after an account change the redrawn section-2 card button still opens the 737 in the viewer`);
      // the 172 button of the selector picks the Cessna inside the app (no other page)
      await pg.click('.top .seg [data-ac="c172"]'); await pg.waitForFunction('S.ac==="c172"&&(!GLOK||(GL.dbg()&&GL.dbg().key==="c172"))', null, { timeout: 30000 }); await pg.waitForTimeout(600);
      ok(await pg.evaluate('location.pathname.endsWith("/atlas.html")&&Object.keys(PARTS).filter(partVisible).length===100&&!document.querySelector(".c7")'), `${T}: the 172 button picks the Cessna inside the app, with its 100 parts`);
      await pg.evaluate('setTab("home")'); await pg.waitForTimeout(600);
      await Promise.all([pg.waitForURL((u) => u.pathname.endsWith('/c172.html'), { timeout: 15000 }), pg.click('.secv2c a.btn[href="c172.html"]')]);
      ok(pg.url().endsWith('/c172.html'), `${T}: the section-1 card's 3D model link opens c172.html`);
      await ready(pg); ok((await pg.evaluate('__v3d.nodes().length')) === 100, `${T} → c172.html: the new viewer with 100 parts`);
    } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
    S.errs.forEach((e) => fails.push(`${T}: ${e}`)); ok(S.net.every((u) => /cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u)), `${T}: only the hosts an artifact allows (cdnjs, Google Fonts)`); await S.ctx.close(); }

  // ---- dist/app: the PUBLIC Claude copy (the owner's shared link): the app, the viewer, the titles. Nothing paid in it: no paragraph or list
  // item of any lesson or part card (every one of them in dist/review/index.html, except a part's function, which the site's viewer shows to
  // everyone), no draft status, no review-copy wording. Served here as the artifact serves it: index.html is a fragment the artifact wraps.
  { const APP = ROOT + '/dist/app', files = ['index.html', 'c172.html', 'lessons.html'];
    if (!files.every((f) => fs.existsSync(path.join(APP, f)))) fails.push('dist/app: index.html, c172.html or lessons.html missing (run node tools/pages/review_book.mjs)');
    else {
      const flat = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
      // render.mjs's own fixed wording is no lesson text: the app carries render.mjs (C7R in src/js/186h-x_c172_data.gen.js), so its string
      // literals are in dist/app, and the review copy prints them in every lesson (the «هذه النقاط تنتظر مراجعة…» line of the review
      // section). An EXACT list, read from render.mjs itself: each text between two tags of each of its string literals and template parts.
      // A paragraph is left out only when it IS one of them (no length or pattern filter, so a real lesson text is never hidden).
      const STATIC = new Set(); { const add = (s) => String(s).split(/<[^>]*>/).map(flat).filter(Boolean).forEach((x) => STATIC.add(x));
        const visit = (n) => { if (!n || typeof n.type !== 'string') return; if (n.type === 'Literal' && typeof n.value === 'string') add(n.value); if (n.type === 'TemplateElement') add(n.value.cooked);
          for (const v of Object.values(n)) { if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v.type === 'string') visit(v); } };
        visit(require('acorn').parse(fs.readFileSync(ROOT + '/site/v2/render.mjs', 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' })); }
      const rv = fs.readFileSync(DIR + '/index.html', 'utf8'), paid = new Set(), fixed = new Set();
      for (const m of rv.matchAll(/<article class="lesson" data-v="((?:E|P|part-)[^"]*)"[^>]*>([\s\S]*?)<\/article>/g)) {
        const body = m[2].replace(/<p class="lead">[\s\S]*?<\/p>/g, (x) => (m[1].startsWith('part-') ? '' : x))   // a part's function is public (the viewer's data)
          .replace(/<p class="disclaimer"[^>]*>[\s\S]*?<\/p>/g, '');   // and so is the educational-use notice
        for (const t of body.matchAll(/<(p|li|h3|td)[^>]*>([\s\S]*?)<\/\1>/g)) { const x = flat(t[2]); if (x.length >= 40) (STATIC.has(x) ? fixed : paid).add(x); } }
      ok(STATIC.size > 20 && [...fixed].every((x) => STATIC.has(x)), `render.mjs's fixed wording left out of the paid texts, exactly: ${STATIC.size} strings read from render.mjs, ${fixed.size} of them in the lessons (${[...fixed].map((x) => '«' + x.slice(0, 30) + '…»').join(' ')})`);
      // searched as tests/lib/leak.cjs expands a file: its text, its \u escapes decoded and every {z,n} raw-deflate payload opened
      const st = { opened: 0, failed: 0 }, app = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(APP, f), 'utf8')])), appText = Object.fromEntries(files.map((f) => [f, LEAK.expandParts(app[f], 3, st).map(flat).join(' \n ')]));
      const leaks = [...paid].filter((x) => files.some((f) => appText[f].includes(x)));
      ok(paid.size > 3000 && !leaks.length && st.opened >= 1 && !st.failed, `dist/app holds no paragraph of the ${paid.size} paid lesson and part-card texts (${st.opened} compressed payloads opened) ${leaks.slice(0, 2).map((x) => x.slice(0, 60)).join(' | ')}`);
      // the tripwire: no private review payload (BIRJIS_C172_REVIEW) and no paid field as an object key, in dist/app nor in the plain Claude copy
      const plain = ROOT + '/dist/aircraft-atlas.html', trips = [...files.map((f) => ['dist/app/' + f, app[f]]), ...(fs.existsSync(plain) ? [['dist/aircraft-atlas.html', fs.readFileSync(plain, 'utf8')]] : [])]
        .flatMap(([f, t]) => LEAK.tripHits(t).map((h) => `${f}: ${h}`));
      ok(fs.existsSync(plain) && !trips.length, `leak tripwire: no BIRJIS_C172_REVIEW and no paid field key (${LEAK.PAID_FIELDS.join(', ')}) in dist/app or dist/aircraft-atlas.html ${trips.slice(0, 3).join(' | ')}`);
      // the markup of the two new pages (their styles hold the site's .badge-draft class, unused), and the app's links
      const markup = (h) => h.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<script>[\s\S]*?<\/script>/g, '');
      const bad = [...['c172.html', 'lessons.html'].filter((f) => /نسخة المراجعة|مسودة|قيد المراجعة|class="badge-draft"|href="index\.html#|href="atlas\.html"/.test(markup(app[f]))),
        ...(/نسخة المراجعة|href="atlas\.html"|index\.html#(?:[EP]\d|part-)/.test(app['index.html']) ? ['index.html'] : [])];
      ok(!bad.length, 'dist/app: no draft status, no review-copy wording, no link to the review copy ' + bad.join(' '));
      ok(app['index.html'].startsWith('<script>window.BIRJIS_C172={hub:"c172.html",lessons:"lessons.html"};</script>\n') && !/^<!doctype/i.test(app['index.html']), 'dist/app/index.html is the app as a fragment (the artifact wraps it), its Cessna section = c172.html + lessons.html');
      const L = app['lessons.html'], nE = (L.match(/<li data-id="E\d{3}">/g) || []).length, nP = (L.match(/<li data-id="P\d{3}">/g) || []).length, nParts = (L.match(/<li data-id="part-[a-z0-9-]+"><a href="c172\.html#parts=/g) || []).length;
      ok(nE === 100 && nP === 100 && nParts === 100, `lessons.html: 100 + 100 lesson titles and 100 parts, each part linking the model (${nE}, ${nP}, ${nParts})`);
      const http = require('http'), T0 = { '.html': 'text/html; charset=utf-8' };
      const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/^\/+/, '') || 'index.html'; if (!files.includes(f)) { r.writeHead(404); return r.end(); }
        let body = app[f]; if (f === 'index.html') body = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>\n' + body + '\n</body></html>';
        r.writeHead(200, { 'content-type': T0['.html'] }); r.end(body); });
      await new Promise((o) => srv.listen(0, '127.0.0.1', o)); const U = `http://127.0.0.1:${srv.address().port}/`, local = (u) => u.startsWith(U);
      const appOk = (S, T) => { S.errs.forEach((e) => fails.push(`${T}: ${e}`)); const ext = S.net.filter((u) => !local(u)); ok(ext.every((u) => /cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u)), `${T}: no host but the artifact's (cdnjs, Google Fonts) ${[...new Set(ext)].slice(0, 3).join(' ')}`); };
      // the app: 737, 747, 172 and A380 open in the viewer; the Cessna card links the model and the titles, and its model link opens c172.html
      { const S = await open(1280, 800, U, { app: true }), pg = S.pg, T = 'public app';
        try {
          await pg.waitForFunction('typeof setTab==="function"&&typeof setAc==="function"&&!!document.querySelector(\'.top .seg [data-ac="c172"]\')', null, { timeout: 30000 }); await pg.waitForTimeout(1200);
          ok(await pg.evaluate('c7Where().hub==="c172.html"&&c7Where().lessons==="lessons.html"'), `${T}: the Cessna section is c172.html and lessons.html`);
          const acs = []; for (const ac of ['b737', 'b747', 'c172', 'a380']) { await pg.evaluate((a) => { setAc(a); setTab('parts'); }, ac); await pg.waitForTimeout(900); acs.push(await pg.evaluate('S.ac')); }
          ok(JSON.stringify(acs) === '["b737","b747","c172","a380"]' && !(await pg.evaluate('!!document.getElementById("c7Btn")')), `${T}: the 737, the 747, the Cessna 172 and the A380 each open in the viewer, no separate Cessna button ${JSON.stringify(acs)}`);
          await pg.evaluate('setTab("home")'); await pg.waitForTimeout(800);
          const card = await pg.evaluate('[...(document.querySelector(".secv2c")||document.body).querySelectorAll("a.btn")].map((a)=>a.getAttribute("href"))');
          ok(JSON.stringify(card) === '["c172.html","lessons.html"]' && await pg.evaluate('!!document.querySelector(".secv2c .secv2b>[data-secac=c172]:first-child")'), `${T}: section-1 Home card opens the Cessna in the app, and links the model and the titles ${JSON.stringify(card)}`);
          await Promise.all([pg.waitForURL((u) => u.pathname.endsWith('/c172.html'), { timeout: 15000 }), pg.click('.secv2c a.btn[href="c172.html"]')]); await ready(pg); await pg.waitForTimeout(1500);
          ok((await pg.evaluate('__v3d.nodes().length')) === 100, `${T}: the section-1 card's model link opens the new viewer with 100 parts`);
          await pg.evaluate('__v3d.select("propeller")'); await pg.waitForTimeout(600);
          const C = await pg.evaluate('({card:[...document.querySelectorAll(".vcard a")].map((a)=>a.getAttribute("href")), cockpit:!!document.querySelector(".vbar .vlink"), nav:[...document.querySelectorAll("main > .toolbar a")].map((a)=>a.getAttribute("href"))})');
          ok(JSON.stringify(C.card) === '["lessons.html#part-propeller"]' && !C.cockpit && JSON.stringify(C.nav) === '["lessons.html","index.html"]', `${T} → c172.html: the card links the titles page, the bar no cockpit, the page the titles and the app ${JSON.stringify(C)}`);
          await pg.evaluate('__v3d.select(null); __v3d.tour("fuel")'); await pg.waitForTimeout(800);
          ok(/^lessons\.html#[EP]\d{3}$/.test(await pg.evaluate('(document.querySelector(".vtour a.btn")||{}).getAttribute?.("href")||""')), `${T} → c172.html: a guided tour links its lesson title`); await pg.evaluate('__v3d.tour(""); __v3d.select("propeller")'); await pg.waitForTimeout(600);
          await Promise.all([pg.waitForURL((u) => /lessons\.html#part-propeller$/.test(u.href), { timeout: 15000 }), pg.click('.vcard a.btn')]); await pg.waitForTimeout(800);
          const H = await pg.evaluate('({tab:document.querySelector(".rv-tabs [aria-selected=true]").dataset.for, hit:(document.querySelector("li.hit")||{}).dataset?.id, shown:!!document.querySelector("li.hit")&&!document.querySelector("li.hit").closest("ul").hidden})');
          ok(H.tab === 'parts' && H.hit === 'part-propeller' && H.shown, `${T} → lessons.html: «البطاقة الكاملة» opens the parts list on the propeller ${JSON.stringify(H)}`);
          await Promise.all([pg.waitForURL((u) => /c172\.html#parts=propeller$/.test(u.href), { timeout: 15000 }), pg.click('li.hit a')]); await ready(pg); await pg.waitForTimeout(1200);
          ok((await cardTitle(pg)) === NAME.propeller, `${T} → c172.html: the part's row on the titles page shows it on the plane`);
          await Promise.all([pg.waitForURL((u) => u.pathname === '/' || u.pathname.endsWith('/index.html'), { timeout: 15000 }), pg.click('main > .toolbar a[href="index.html"]')]);
          await pg.waitForFunction('!!document.querySelector(\'.top .seg [data-ac="c172"]\')', null, { timeout: 30000 }); ok(true, `${T} → c172.html: «رجوع للتطبيق» opens the app again`);
        } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
        appOk(S, T); await S.ctx.close(); }
      // the titles page on a phone: right to left, no sideways scroll, #P010 opens the pilot list on that lesson, the search finds a part
      { const S = await open(390, 844, U + 'lessons.html#P010'), pg = S.pg, T = 'public lessons.html 390px';
        try {
          await pg.waitForTimeout(800);
          const D = await pg.evaluate('({rtl:document.documentElement.dir==="rtl"&&document.documentElement.lang==="ar", wide:document.documentElement.scrollWidth<=innerWidth+1, tab:document.querySelector(".rv-tabs [aria-selected=true]").dataset.for, hit:(document.querySelector("li.hit")||{}).dataset?.id, inView:(()=>{const r=(document.querySelector("li.hit")||document.body).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()})');
          ok(D.rtl && D.wide && D.tab === 'pilot' && D.hit === 'P010' && D.inView, `${T}: rtl, no sideways scroll, #P010 opens the pilot list on P010 ${JSON.stringify(D)}`);
          await pg.fill('#q', NAME.propeller); await pg.waitForTimeout(300);
          ok(await pg.evaluate((n) => [...document.querySelectorAll('li[data-id]')].filter((li) => !li.hidden && !li.closest('ul').hidden).some((li) => li.textContent.includes(n)), NAME.propeller), `${T}: the search finds «${NAME.propeller}»`);
        } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
        appOk(S, T); await S.ctx.close(); }
      srv.close(); } }

  await b.close();
  oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  console.log(fails.length ? `REVIEW BOOK FAILED: ${fails.length}` : `REVIEW BOOK OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
