// Meyslon's three AI tiers in the real page (dist/site): (a) Claude inside the page is mocked as window.claude, (b) the site's server
// is mocked by intercepting /api/ask, (c) the offline answers run for real on the site's content. No network, no key, no cost.
// It checks that a failing tier hands over to the next one, that an answer is never empty, that the mode line tells which tier
// answered, the links under an answer, the lesson tutor and the camera (manual part picker without a/b), in Arabic and English.
// usage: node tests/ai_test.js        (after ./build.sh && python3 tools/mksite.py)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname), SITE = ROOT + '/dist/site', three = fs.readFileSync(ROOT + '/node_modules/three/build/three.min.js');
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.js': 'application/javascript', '.woff2': 'font/woff2' };
const fails = []; let n = 0; const ok = (c, what) => { n++; if (!c) { fails.push(what); console.log('FAIL', what); } };
const LEG = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'build/paid/legacy.json'), 'utf8'));   // the library's texts as the build keeps them for the server
// a 2x2 PNG for the camera
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR4nGP4z8Dwn4GBgYEBAB7mA/1tE/aCAAAAAElFTkSuQmCC', 'base64');
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const URL = `http://127.0.0.1:${srv.address().port}/`;
  const b = require('./lib/all_aircraft.cjs')(await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }));   // with the hidden airliners too

  // one page per setup: A = behaviour of window.claude ("none" = not in Claude), B = behaviour of /api/ask
  async function open(A, B, o = {}) {
    const ctx = await b.newContext({ viewport: { width: o.w || 400, height: 820 } }), pg = await ctx.newPage(), errs = [], hits = [];
    pg.on('pageerror', e => errs.push('page error: ' + String(e).slice(0, 200)));
    pg.on('console', m => { if (m.type() === 'error' && !(o.allow404 && /Failed to load resource/.test(m.text()))) errs.push('console: ' + m.text().slice(0, 200)); });
    await pg.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await pg.route('**/api/auth/me', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":{"email":"t@example.com","name":"","paidUntil":0,"active":false,"admin":false,"google":false,"password":true,"ent":{"2":{"live":true,"forever":true,"expires_at":"9999-12-31T00:00:00.000Z"}}},"config":{}}' }));   // a signed-in student with a code for the 737 section: the library's lessons open (none is free), their texts from the server
    await pg.route('**/api/legacy/lesson/**', r => { const m = r.request().url().match(/lesson\/([a-z0-9]+)\/(\d+)/), L = LEG.hand[m[1] + ':' + m[2]]; return r.fulfill({ status: L ? 200 : 404, contentType: 'application/json', body: JSON.stringify({ lesson: L, en: (LEG.en || {})[m[1] + ':' + m[2]] || {} }) }); });
    await pg.route('**/api/ask', async r => { const body = JSON.parse(r.request().postData() || '{}'); hits.push(body);
      if (B === 'ok') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ text: body.image ? 'هذه عجلة الأنف.\nPART: gear_nose' : 'جواب الخادم: الجناح يولّد الرفع.' }) });
      if (B === '429') return r.fulfill({ status: 429, contentType: 'application/json', body: '{"error":"rate_limited"}' });
      if (B === '404') return r.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' });
      if (B === 'down') return r.abort('failed');
      return r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"not_configured"}' }); });
    if (o.c7) await pg.addInitScript(() => { window.BIRJIS_C172 = { full: true }; });   // review mode: every Cessna lesson is "inline" and open
    if (A !== 'none') await pg.addInitScript(mode => {
      const sm = async (prompt, opts) => { window.__aCalls = (window.__aCalls || 0) + 1; window.__aLast = prompt;
        if (mode === 'ok') { const t = (opts && opts.images && opts.images.length) ? 'هذه عجلة الأنف.\nPART: gear_nose' : 'جواب Claude داخل الصفحة: الرفع قوة عمودية على تيار الهواء.'; if (opts && opts.onText) opts.onText({ text: t }); return { text: t }; }
        const e = new Error(mode); e.code = mode; throw e; };
      sm.limits = async () => ({ images: true });
      window.claude = { use: async () => sm };
    }, A);
    await pg.goto(URL, { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"&&typeof aiAsk==="function"', null, { timeout: 90000 }); await pg.waitForTimeout(800);
    if (o.c7) await pg.evaluate((fx) => { C7_INLINE.lessons = fx; }, require('./lib/c7fixture.cjs')(o.c7));   // the review copy's Cessna lessons (a fixture from content/, tests only)
    if (o.en) { await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(700); }
    return { ctx, pg, errs, hits };
  }
  const ask = async (pg, q) => { await pg.evaluate('setTab("ask")'); await pg.waitForTimeout(250); await pg.fill('#chIn', q); await pg.click('#chSend');
    await pg.waitForFunction('!CHAT.busy', null, { timeout: 15000 });
    return pg.evaluate(() => { const m = CHAT.msgs[CHAT.msgs.length - 1], el = document.querySelector('[data-aimode]');
      return { text: m.text, links: (m.links || []).map(l => l.go), mode: el && el.dataset.tier, line: el && el.textContent, shown: document.querySelectorAll('#chMsgs [data-aigo]').length }; }); };
  const done = async (S, tag) => { S.errs.forEach(e => { fails.push(`${tag}: ${e}`); console.log("FAIL", tag, e); }); n++; await S.ctx.close(); };

  // 1. inside Claude: tier a answers
  let S = await open('ok', 'ok'); let r = await ask(S.pg, 'ما وظيفة الرادوم؟');
  ok(/داخل الصفحة/.test(r.text) && r.mode === 'a', '1 tier a answers: ' + JSON.stringify(r)); ok(S.hits.length === 0, '1 the server is not called when tier a answers');
  ok(r.links.length > 0 && r.shown > 0, '1 links from the site under an AI answer ' + JSON.stringify(r.links)); await done(S, '1');
  // 2. Claude's limit reached: the site's server answers
  S = await open('rate_limited', 'ok'); r = await ask(S.pg, 'ما وظيفة الجناح؟');
  ok(/جواب الخادم/.test(r.text) && r.mode === 'b', '2 rate_limited -> tier b: ' + JSON.stringify(r)); ok(/حد الاستخدام/.test(r.line), '2 the mode line says why: ' + r.line);
  ok(S.hits.length === 1 && S.hits[0].kind === 'chat' && S.hits[0].prompt.includes('ما وظيفة الجناح؟'), '2 the request carries the prompt');
  r = await ask(S.pg, 'وماذا عن الذيل؟'); ok(r.mode === 'b' && S.hits.length === 2, '2 next question goes straight to b (a is resting)'); await done(S, '2');
  // 3. not granted + server busy: offline answer with links
  S = await open('not_granted', '429', { allow404: true }); r = await ask(S.pg, 'ما وظيفة الرادوم؟');   // the browser itself logs a refused request (429/404): not a script error
  ok(r.mode === 'c' && r.text.length > 40 && r.links[0] === 'part:radome', '3 offline answer about the radome: ' + JSON.stringify(r));
  ok(/مشغول/.test(r.line), '3 mode line: ' + r.line); await done(S, '3');
  // 4. a plain website without the function deployed (404): offline, and the server is not asked again
  S = await open('none', '404', { allow404: true }); r = await ask(S.pg, 'كيف أفحص ضغط الإطارات؟');
  ok(r.mode === 'c' && r.links[0] === 'amm:tire', '4 the AMM tyre card: ' + JSON.stringify(r));
  r = await ask(S.pg, 'ما معنى الرفع؟'); ok(S.hits.length === 1, '4 the missing server is asked only once'); ok(r.text.length > 20 && r.mode === 'c', '4 second answer: ' + JSON.stringify(r));
  // the links really open the place they name
  await S.pg.evaluate('aiGo("part:radome")'); await S.pg.waitForTimeout(400); ok(await S.pg.evaluate('S.tab==="parts"&&S.sel==="radome"'), '4 link opens the part');
  await S.pg.evaluate('aiGo("amm:tire")'); await S.pg.waitForTimeout(300); ok(await S.pg.evaluate('S.tab==="amm"&&AMMS.task==="tire"'), '4 link opens the AMM card');
  await S.pg.evaluate('aiGo("gloss:Lift")'); await S.pg.waitForTimeout(300); ok(await S.pg.evaluate('S.tab==="gloss"&&document.querySelectorAll("#gList .gt").length>0'), '4 link opens the glossary');
  const L = await S.pg.evaluate('Object.keys(LESSONS).find(b=>LESSONS[b].length>3)'); await S.pg.evaluate(`aiGo("lesson:${L}:2")`); await S.pg.waitForTimeout(500);
  ok(await S.pg.evaluate(`S.tab==="learn"&&LRN.book==="${L}"&&LRN.i===2`), '4 link opens the lesson');
  // search quality on a few questions (offline engine)
  const Q = await S.pg.evaluate(() => [['ما وظيفة الرادوم؟', 'part:radome'], ['شنو هو الرفع', 'gloss:Lift'], ['كيف أفحص ضغط الإطارات', 'amm:tire'], ['ما وظيفة جهاز الهبوط الأمامي', 'part:gear_nose'], ['ما هي عجلة الأنف', 'part:wheel_well_nose'], ['what is drag', 'gloss:Drag']]
    .map(([q, want]) => { const a = aiLocalAnswer(q); return { q, want, got: a.links.map(l => l.go).slice(0, 3), text: a.text.slice(0, 90) }; }));
  Q.forEach(x => ok(x.got.includes(x.want), `search "${x.q}": wanted ${x.want} in the top 3, got ${x.got.join(' ')}`));
  const none = await S.pg.evaluate('aiLocalAnswer("ققققق ززززز")'); ok(/لم أجد/.test(none.text) && none.links.some(l => /^lsearch:/.test(l.go)), '4 nothing found -> a clear sentence and search buttons');
  await done(S, '4');
  // 5. network failure on the server: offline
  S = await open('none', 'down', { allow404: true }); r = await ask(S.pg, 'ما وظيفة الجناح؟'); ok(r.mode === 'c' && r.text.length > 20, '5 network down -> offline: ' + JSON.stringify(r)); await done(S, '5');
  // 6. the lesson tutor offline: every button gives a non-empty answer
  S = await open('none', '404', { allow404: true }); await S.pg.evaluate('setTab("learn")'); await S.pg.waitForFunction('!!document.getElementById("lTut")', null, { timeout: 30000 }); await S.pg.waitForTimeout(300);
  ok(await S.pg.evaluate('!document.getElementById("lTut").hidden'), '6 the tutor is shown outside Claude too');
  for (const k of ['simple', 'reading', 'example', 'experiment', 'quiz', 'pitfalls']) {
    await S.pg.evaluate(`tutAsk("${k}")`); await S.pg.waitForFunction('!TUT.busy', null, { timeout: 10000 });
    const t = await S.pg.evaluate('(TUT.h[tutKey()]||[]).slice(-1)[0]'); ok(t && t.text && t.text.length > 15, `6 tutor "${k}": ${t && t.text && t.text.slice(0, 60)}`);
  }
  await S.pg.evaluate('tutFree("ما معنى هذا الدرس؟")'); await S.pg.waitForFunction('!TUT.busy', null, { timeout: 10000 });
  ok((await S.pg.evaluate('(TUT.h[tutKey()]||[]).slice(-1)[0].text')).length > 15, '6 tutor free question');
  ok(await S.pg.evaluate('document.querySelector("#lTut [data-aimode]").dataset.tier==="c"'), '6 tutor mode line = offline'); await done(S, '6');
  // 6b. Meyslon in a Cessna lesson (186l): its lab (186k1-186k5) has sliders, so «اقترح تجربة» suggests an experiment with them; no
  // «اشرح القراءات الآن» chip for now; «مثال من الواقع» asks for an example from the Cessna 172 (not the A380, 747 or 737) and every
  // question says the lesson is the Cessna's; offline answers stay useful
  S = await open('ok', '404', { allow404: true, c7: ['E001'] }); await S.pg.evaluate('setTab("learn")'); await S.pg.waitForTimeout(500);
  await S.pg.evaluate('lrnOpen("c7e",0,false)'); await S.pg.waitForTimeout(700);
  const chips = () => S.pg.evaluate('[...document.querySelectorAll("#lTut [data-tut]")].map((b)=>b.dataset.tut).join()');
  ok(await S.pg.evaluate('LRN.book==="c7e"&&!!document.querySelector("#lArt .c7l .lbody")&&!document.getElementById("lTut").hidden'), '6b the Cessna lesson E001 shows its text and the tutor');
  let ch = await chips(); ok(ch === 'simple,example,experiment,quiz,pitfalls', '6b the Cessna lesson has «اقترح تجربة» for its lab, no «اشرح القراءات الآن»: ' + ch);
  const tutTx = () => S.pg.evaluate('[(document.querySelector("#lTut .tuth small")||{}).textContent||"",(document.querySelector("#tMsgs > p.status")||{}).textContent||""]');
  let tx = await tutTx(); ok(/يعرف هذا الدرس/.test(tx[0]) && !/تضبطها|منزلق/.test(tx[0]) && /أي درس أنت فيه\.$/.test(tx[1].trim()) && !/ضبطتها/.test(tx[1]), '6b the tutor box of a Cessna lesson speaks of no values the student sets: ' + tx.join(' | '));
  await S.pg.evaluate('window.__aLast=""; tutAsk("example")'); await S.pg.waitForFunction('!TUT.busy', null, { timeout: 10000 });
  const pr = await S.pg.evaluate('window.__aLast||""');
  ok(/سيسنا 172/.test(pr.split('المطلوب الآن:')[1] || '') && !/A380 أو 747 أو 737/.test(pr) && /طائرة سيسنا 172 أو صيانتها/.test(pr), '6b «مثال من الواقع» asks for a Cessna 172 example: ' + (pr.split('المطلوب الآن:')[1] || '').slice(0, 120));
  ok(/وتُختم بسؤال قصير\. /.test(pr) && !/بالمنزلقات/.test(pr), '6b the prompt of a Cessna lesson does not ask Meyslon to end with a slider experiment');
  await S.pg.evaluate('window.__aLast=""; tutAsk("simple")'); await S.pg.waitForFunction('!TUT.busy', null, { timeout: 10000 });
  ok(/سيسنا 172/.test((await S.pg.evaluate('window.__aLast||""')).split('المطلوب الآن:')[1] || ''), '6b every question to the tutor says the lesson is the Cessna 172\'s');
  const n0 = await S.pg.evaluate('(TUT.h[tutKey()]||[]).length'); await S.pg.evaluate('tutAsk("reading")'); await S.pg.waitForTimeout(300);
  ok((await S.pg.evaluate('(TUT.h[tutKey()]||[]).length')) === n0, '6b «اشرح القراءات الآن» does nothing in a Cessna lesson');
  const ex = await S.pg.evaluate(() => { const l = lrnCur(), a = aiTutorLocal('experiment') || {}; return { n: (l.ctl || []).length, c0: ((l.ctl || [])[0] || {}).ar || '', t: a.text || '' }; });
  ok(ex.n > 0 && ex.t.includes(ex.c0) && !/ليس فيه منزلقات/.test(ex.t), '6b offline «اقترح تجربة» in a Cessna lesson names the lab\'s own slider: ' + ex.t.slice(0, 90));
  await S.pg.evaluate('window.__aLast=""; tutAsk("experiment")'); await S.pg.waitForFunction('!TUT.busy', null, { timeout: 10000 });
  { const p = await S.pg.evaluate('window.__aLast||""'); ok(p.includes('عناصر التحكم الآن: ' + ex.c0) && /سيسنا 172/.test(p.split('المطلوب الآن:')[1] || ''), '6b «اقترح تجربة» sends the lab\'s sliders and says the lesson is the Cessna\'s: ' + (p.split('عناصر التحكم الآن:')[1] || '').slice(0, 60)); }
  const off = await S.pg.evaluate(() => ['simple', 'example', 'quiz', 'pitfalls'].map((k) => [k, (aiTutorLocal(k) || {}).text || '']));
  off.forEach(([k, t]) => ok(t.length > 15 && !/منزلق/.test(t), `6b offline tutor "${k}" in a Cessna lesson: ${t.slice(0, 70)}`));
  await S.pg.evaluate('lrnOpen("itf",0,false)'); await S.pg.waitForTimeout(500); ch = await chips();
  ok(ch === 'simple,reading,example,experiment,quiz,pitfalls', '6b a library lesson keeps all six chips: ' + ch);
  tx = await tutTx(); ok(/يرى القيم التي تضبطها الآن/.test(tx[0]), '6b a library lesson\'s tutor still sees the values the student sets: ' + tx[0]);
  await S.pg.evaluate('window.__aLast=""; tutAsk("example")'); await S.pg.waitForFunction('!TUT.busy', null, { timeout: 10000 });
  const pl = await S.pg.evaluate('window.__aLast||""');
  ok(/A380 أو 747 أو 737/.test(pl), '6b a library lesson keeps its airliner example');
  ok(/بتجربة بسيطة يجرّبها الطالب بالمنزلقات/.test(pl), '6b a library lesson\'s prompt keeps its slider experiment'); await done(S, '6b');
  // 7. the camera: no tier that sees pictures -> manual picker; with the server -> the picture goes to it
  S = await open('none', '404', { allow404: true }); await S.pg.evaluate('setTab("cam")'); await S.pg.waitForTimeout(500);
  // the server may exist until it is tried: the photo is sent, the 404 hands over, the picker appears with a clear sentence
  await S.pg.setInputFiles('#camPick', { name: 'p.png', mimeType: 'image/png', buffer: PNG }); await S.pg.waitForFunction('!CAM.busy&&CAM.msgs.length>1', null, { timeout: 15000 });
  ok(await S.pg.evaluate('!document.getElementById("camMan").hidden&&/يحتاج Claude/.test(CAM.msgs.slice(-1)[0].text)'), '7 no AI for the photo -> manual picker and a clear sentence');
  await S.pg.selectOption('#camSel', 'gear_nose'); await S.pg.waitForTimeout(300);
  ok(await S.pg.evaluate('CAM.part==="gear_nose"&&!document.getElementById("camOpen").hidden&&CAM.msgs.slice(-1)[0].text.length>40'), '7 picking a part explains it and offers the 3D view');
  await done(S, '7');
  S = await open('none', '404', { allow404: true }); await S.pg.evaluate('AI.bDown=Date.now()+60000; setTab("cam")'); await S.pg.waitForTimeout(500);
  ok(await S.pg.evaluate('!document.getElementById("camMan").hidden'), '7a picker shown at once when no tier can see pictures'); await done(S, '7a');
  S = await open('none', 'ok'); await S.pg.evaluate('setTab("cam")'); await S.pg.waitForTimeout(500);
  ok(await S.pg.evaluate('document.getElementById("camMan").hidden'), '7b picker hidden when the server can see pictures');
  await S.pg.setInputFiles('#camPick', { name: 'p.png', mimeType: 'image/png', buffer: PNG }); await S.pg.waitForFunction('CAM.msgs.length>1&&!CAM.busy', null, { timeout: 15000 });
  ok(S.hits.length === 1 && S.hits[0].kind === 'camera' && S.hits[0].image && /^image\/jpeg$/.test(S.hits[0].image.media_type) && S.hits[0].image.data.length > 50, '7b the photo is sent to the server as JPEG');
  ok(await S.pg.evaluate('CAM.part==="gear_nose"'), '7b the answer opens the part'); await done(S, '7b');
  // 8. English site, offline: the answer and the mode line are in English
  S = await open('none', '404', { en: true, allow404: true, w: 1280 }); r = await ask(S.pg, 'What is lift?');
  ok(r.mode === 'c' && !/[ء-ي]/.test(r.text) && /lift/i.test(r.text), '8 English offline answer: ' + JSON.stringify(r.text.slice(0, 120)));
  ok(/^Mode: offline/.test(r.line), '8 English mode line: ' + r.line); await done(S, '8');
  // 9. the Claude artifact copy (no meta tag): the server tier is never tried
  S = await open('none', 'ok'); await S.pg.evaluate('document.querySelector(\'meta[name="birjis-ai"]\').remove()'); r = await ask(S.pg, 'ما وظيفة الجناح؟');
  ok(S.hits.length === 0 && r.mode === 'c', '9 no meta tag -> no server call'); await done(S, '9');
  // 10. Meyslon in a Cessna flight (186m), offline: the coach's lines for the c172 talk of no gear, spoilers, reverse, V2 or an engine
  // side; the single engine's failure after takeoff says to land straight ahead (the engine-failure speeds), a stop in the air says to
  // hold the best glide speed and pick a field; every number in a line is a number a verified fact states; the question to the AI
  // describes the Cessna in KIAS with its verified speeds; in English every line is English (as in a Cessna flight, S.ac = c172);
  // the 737's lines are unchanged
  S = await open('none', '404', { allow404: true });
  await S.pg.evaluate('setAc("c172")'); await S.pg.waitForTimeout(1500);
  const BF = await S.pg.evaluate(() => {
    const keep = { key: FLY.key, s: FLY.s }, F = C7D.facts, nums = new Set(), fact = (k) => c7Fact(k);
    Object.keys(F).forEach((k) => { if (F[k].status === 'verified') (String(F[k].value).match(/\d+(?:\.\d+)?/g) || []).forEach((n) => nums.add(n)); });
    const at = (key, scn, set) => { const s = fphScenario(key, scn); FLY.key = key; FLY.s = s; if (set) set(s); const info = fphInfo(s); return { s, info, c: bobFlightCands(s, info), adv: bobFlightAdvice(s, info) }; };
    const st = {
      ground: at('c172', 'takeoff'),
      climb: at('c172', 'cruise', (s) => { s.scn = 'takeoff'; }),
      efTo: at('c172', 'engineout', (s) => { s.failDone = true; s.eng[0] = false; }),
      glide: at('c172', 'cruise', (s) => { s.eng[0] = false; }),
      stall0: at('c172', 'cruise', (s) => { s.eng[0] = false; s.ev.stall = true; }),
      roll: at('c172', 'approach', (s) => { s.ground = true; s.ev.touch = { sink: 100 }; }),
      app: at('c172', 'approach'),
    };
    const all = [].concat(...Object.values(st).map((r) => r.c.map((x) => [x.k, x.t, x.c || '']).concat([['adv', r.adv, '']])));
    const pr = (key, scn) => { const s = fphScenario(key, scn); FLY.key = key; FLY.s = s; return bobFlightPrompt(s, fphInfo(s), ''); };
    const p7 = pr('c172', 'approach'), p737 = pr('b737', 'approach');
    const b737 = at('b737', 'engineout', (s) => { s.failDone = true; s.eng[s.failAt.eng] = false; }).c.find((x) => x.k === 'engfail');
    FLY.key = keep.key; FLY.s = keep.s;
    const k = (r, n) => r.c.find((x) => x.k === n) || {};
    return { all, nums: [...nums], keys: Object.fromEntries(Object.entries(st).map(([n, r]) => [n, r.c.map((x) => x.k)])),
      efTo: k(st.efTo, 'engfail'), glide: k(st.glide, 'glide'), glide2: k(st.glide, 'glide2'), stall0: k(st.stall0, 'stall'), roll: k(st.roll, 'roll'), climbAdv: st.climb.adv,
      f: { nf: fact('speed.engine_fail_after_to_noflap'), wf: fact('speed.engine_fail_after_to_flaps'), bg: fact('speed.best_glide'), vy: fact('speed.vy_sl'), ap: fact('speed.approach_flaps30') },
      p7, p737, b737: b737 && b737.t };
  });
  const bad = BF.all.filter((x) => /العجلات|السبويلر|عكس الدفع|V2|سرعة الأمان|الأيسر|الأيمن|ارفع العجلات/.test(x[1] + ' ' + x[2]));
  ok(BF.all.length > 8 && !bad.length, `10 the c172 coach talks of no gear, spoilers, reverse, V2 or engine side (${BF.all.length} lines) ${bad.map((x) => x[0]).join(' ')}`);
  const strayN = BF.all.map((x) => [x[0], ((x[1] + ' ' + x[2]).match(/\d+(?:\.\d+)?/g) || []).filter((n) => !BF.nums.includes(n))]).filter((x) => x[1].length);
  ok(!strayN.length, '10 every number in a c172 coach line is one a verified fact states ' + JSON.stringify(strayN));
  ok(/اهبط أمامك/.test(BF.efTo.t || '') && BF.f.nf && BF.f.wf && (BF.efTo.c || '').includes(BF.f.nf) && (BF.efTo.c || '').includes(BF.f.wf), '10 the engine failure after takeoff: land straight ahead, the engine-failure speeds in the caption: ' + BF.efTo.c);
  ok(/أفضل انزلاق/.test(BF.glide.t || '') && /حقلاً/.test(BF.glide.t || '') && BF.f.bg && (BF.glide.c || '').includes(BF.f.bg) && BF.glide.p === 3 && BF.glide2.p === 2 && !BF.keys.glide.includes('engfail'), '10 the engine stopped in the air: best glide and a field, speed.best_glide in the caption, a reminder after: ' + BF.glide.c);
  ok(BF.stall0.t && !/زد الدفع/.test(BF.stall0.t) && /أنزل الأنف/.test(BF.stall0.t), '10 with the engine stopped the stall alert asks for the nose only: ' + BF.stall0.t);
  ok(BF.roll.t && !/السبويلر|عكس/.test(BF.roll.t + (BF.roll.c || '')), '10 the landing roll: no spoilers or reverse: ' + BF.roll.t);
  ok(BF.f.vy && BF.climbAdv.includes(BF.f.vy), '10 the climb advice gives speed.vy_sl in KIAS: ' + BF.climbAdv);
  ok(BF.keys.ground.length > 0 && !BF.keys.ground.some((x) => ['gup', 'gdn', 'gearw', 'fdl', 'fdr', 'tail'].includes(x)), '10 the dropped airliner lines stay dropped: ' + BF.keys.ground.join(' '));
  ok(BF.p7.includes(BF.f.vy) && BF.p7.includes(BF.f.ap) && BF.p7.includes(BF.f.bg) && /عجلاتها ثابتة/.test(BF.p7) && /السرعة المؤشرة \d+ عقدة/.test(BF.p7) && !/سرعة الرفع|سرعة الاقتراب المرجعية|العجلات (منزلة|مرفوعة)/.test(BF.p7), '10 the AI question of a Cessna flight: its verified speeds, KIAS, fixed gear, no KCAS references');
  ok(/سرعة الرفع/.test(BF.p737) && /العجلات (منزلة|مرفوعة)/.test(BF.p737) && !/عجلاتها ثابتة/.test(BF.p737), '10 the 737\'s AI question is unchanged');
  ok(/^فشل المحرك (الأيسر|الأيمن)! ثبّت الاتجاه بالدفّة وأكمل الإقلاع\.$/.test(BF.b737 || ''), '10 the 737\'s engine-failure line is unchanged: ' + BF.b737);
  await S.pg.evaluate('ilSetLang("en")'); await S.pg.waitForTimeout(700);
  const leakEn = await S.pg.evaluate((all) => { const u = new Set(); all.forEach((x) => { [x[1], x[2]].forEach((t) => { if (t && /[ء-ي]/.test(ilT(t))) u.add(t.slice(0, 40)); }); }); return [...u]; }, BF.all);
  ok(!leakEn.length, '10 in English every c172 coach line and caption is English ' + leakEn.join(' | '));
  await done(S, '10');

  await b.close(); srv.close();
  console.log(fails.length ? `AI TIERS FAILED: ${fails.length} of ${n}` : `AI TIERS OK: ${n} checks`); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
