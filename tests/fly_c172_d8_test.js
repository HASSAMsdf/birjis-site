// D8: the Cessna 172's companions in the Fly tab, in the real page (dist/site), Arabic and English:
//   missions   «اهبط بالطيارات الثلاث» (allac) keeps the airliners' progress exactly; a Cessna landing fills «اهبط بالسيسنا» (c7land)
//   texts      the setup form's scenario cards and help, the in-flight «?» panel and the engine-failure message are the Cessna's (no
//              gear, spoilers, reverse, autothrottle), English in English; the 737's stay as they were
//   ATC        VFR-style lines (takeoff clearance, the pattern at «the usual pattern altitude» with no number, cleared to land,
//              maintain VFR, the engine-stop answer), no cleared altitude, no flight level / ILS / «the autopilot flares»
//   over-G     161 s.ev.overG: OVER G and a red G row on the HUD, the coach's line with the verified limit in its caption, evLog once
//   AP speed   below its airspeed the autopilot cannot hold the altitude (161 vsCap): the FMA's vertical mode amber, the coach asks for power
//   app speed  «slow» / «fast» on the approach against the verified range speed.approach_flaps30 (KIAS), not the airliners' KCAS rule
//   card       the landing card's touchdown zone for the Cessna (from the glide path's aim point, the ideal in words: no 150 / 900 m)
//   bounce     a Cessna bounce is one landing: the first touch's point, the worst sink rate, the fewest stars; a touch later is a new
//              landing; the 737 keeps 168's rule (every touch on its own)
//   sound      a piston voice that follows s.rpm[0] (engine-cycle and firing frequencies), the stall horn from c7FlyHorn; none for the 737
// usage: node tests/fly_c172_d8_test.js     (after ./build.sh && python3 tools/mksite.py && node tools/pages/legacy_split.mjs)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname), SITE = ROOT + '/dist/site';
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.js': 'application/javascript', '.woff2': 'font/woff2' };
const fails = []; let n = 0; const ok = (c, what) => { n++; if (!c) { fails.push(what); console.log('FAIL', what); } };
const AR = /[؀-ۿ]/, BAD = /flight level|three five zero|thousand|ILS|flare|autopilot/i;
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(res => srv.listen(0, '127.0.0.1', res)); const URL = `http://127.0.0.1:${srv.address().port}/`;
  // the autoplay switch lets the AudioContext run without a trusted click, so the sound graph's values move
  const b = require('./lib/all_aircraft.cjs')(await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }));   // with the hidden airliners too
  async function open(lang, init) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push('page error: ' + String(e).slice(0, 200))); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await pg.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await pg.route('**/api/auth/me', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":{"email":"student","name":"","paidUntil":0,"active":false,"admin":false,"google":false,"password":true},"config":{}}' }));   // a signed-in student (the sign-in screen stays away; no address needed)
    if (init) await pg.addInitScript(init);
    await pg.goto(URL + '?flat=1', { waitUntil: 'load' });   // the app's own flight of the Cessna: behind this flag since the 3D cockpit took its tab
    await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"&&typeof c7Fly==="function"', null, { timeout: 60000 }); await pg.waitForTimeout(1200);
    if (lang === 'en') { await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(900); }
    return { pg, errs, close: () => ctx.close() };
  }
  const fly = async (pg, ac, scn, extra) => { await pg.evaluate(`setTab("fly"); FLY.opts.ac="${ac}"; FLY.opts.scn="${scn}"; FLY.opts.hints=false; ${extra || ''} document.querySelector("#flyGo").click()`);
    await pg.waitForFunction(ac => FLY.on === true && FLY.key === ac && !!FLY.s, ac, { timeout: 30000 }); await pg.waitForTimeout(800); };
  const stop = async pg => { await pg.evaluate('flyStop()'); await pg.waitForTimeout(400); };
  const vis = (pg, sel) => pg.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent || getComputedStyle(e).position === 'fixed').map(e => e.textContent.trim().replace(/\s+/g, ' ')), sel);

  // ---- 1. missions (Arabic page): two airliners landed before; the Cessna's landing leaves «الثلاث» at 2/3, the 747's completes it ----
  { const P = await open('ar', () => { try { localStorage.setItem('birjis-xp', JSON.stringify({ f: 0, l: 0, aw: { 'landac:a380': 1, 'landac:b737': 1 } })); } catch (e) {} }), pg = P.pg;
    const ms = () => pg.evaluate(() => { const m = {}; lvMissions().forEach(x => { m[x.m.id] = [x.p, x.m.goal, x.done]; }); return { allac: m.allac, c7land: m.c7land, keys: Object.keys(lvLoad().aw).filter(k => /^(landac|c7land):/.test(k)) }; });
    const def = await pg.evaluate(() => { const a = LV_MS.find(m => m.id === 'allac'), c = LV_MS.find(m => m.id === 'c7land'); return { a: a && [a.ar, a.goal, a.pre], c: c && [c.ar, c.en, c.goal, c.pre] }; });
    ok(def.a && def.a[0] === 'اهبط بالطيارات الثلاث' && def.a[1] === 3 && def.a[2] === 'landac:', `missions: «الثلاث» is as it was (${JSON.stringify(def.a)})`);
    ok(def.c && def.c[0] === 'اهبط بالسيسنا' && def.c[1] === 'Land the Cessna' && def.c[3] === 'c7land:', `missions: «اهبط بالسيسنا» / "Land the Cessna" exists, counting c7land: (${JSON.stringify(def.c)})`);
    const m0 = await ms();
    await fly(pg, 'c172', 'approach'); await pg.evaluate('FLY.score={sink:120,off:1,td:300,ias:60,pitch:2,st:3,onRwy:true}; flyScore(FLY.score,false)'); await pg.waitForTimeout(200); const m1 = await ms(); await stop(pg);
    await fly(pg, 'b747', 'approach'); await pg.evaluate('FLY.score={sink:120,off:1,td:300,ias:140,pitch:2,st:3,onRwy:true}; flyScore(FLY.score,false)'); await pg.waitForTimeout(200); const m2 = await ms(); await stop(pg);
    ok(JSON.stringify(m0.allac) === '[2,3,false]' && JSON.stringify(m1.allac) === JSON.stringify(m0.allac), `missions: a Cessna landing leaves «الثلاث» unchanged (${JSON.stringify(m0.allac)} → ${JSON.stringify(m1.allac)})`);
    ok(!m1.keys.includes('landac:c172') && m1.keys.some(k => /^c7land:c172/.test(k)) && JSON.stringify(m1.c7land) === '[1,1,true]', `missions: the Cessna's landing marks c7land:, not landac: (${m1.keys.join(' ')}; c7land ${JSON.stringify(m1.c7land)})`);
    ok(JSON.stringify(m2.allac) === '[3,3,true]', `missions: the third airliner still completes «الثلاث» (${JSON.stringify(m2.allac)})`);
    ok(!P.errs.length, `missions: no page errors (${P.errs.join(' | ')})`); await P.close(); }

  for (const lang of ['ar', 'en']) {
    const P = await open(lang), pg = P.pg, L = `[${lang}]`;
    // ---- 2. the setup form and the help (the Cessna chip, then back to the 737) ----
    await pg.evaluate('setAc("a380")'); await pg.waitForTimeout(500);
    await pg.evaluate('FLY.opts.ac="b737"; flySaveOpts(); setTab("fly")'); await pg.waitForTimeout(700); await pg.evaluate('document.querySelector(".fhelpd").open=true'); await pg.waitForTimeout(150);
    const airScn = await vis(pg, '.flysetup [data-fo="scn"] small'), airHelp = await vis(pg, '.flysetup .fhelpd li'), airNm = await vis(pg, '.flysetup [data-fo="scn"] b'), airSum = await vis(pg, '#flySum span');
    await pg.evaluate('document.querySelector(\'[data-fo="ac"][data-fv="c172"]\').click()'); await pg.waitForTimeout(500);
    const c7Scn = await vis(pg, '.flysetup [data-fo="scn"] small'), c7Help = await vis(pg, '.flysetup .fhelpd li'), c7Nm = await vis(pg, '.flysetup [data-fo="scn"] b'), c7Sum = await pg.evaluate(() => { const e = document.querySelector('#flySum'); return e ? e.textContent : ''; }), c7Opt = await pg.evaluate('FLY.opts.scn');
    await pg.evaluate('document.querySelector(\'[data-fo="ac"][data-fv="b737"]\').click()'); await pg.waitForTimeout(500);
    const backScn = await vis(pg, '.flysetup [data-fo="scn"] small'), backHelp = await vis(pg, '.flysetup .fhelpd li'), backNm = await vis(pg, '.flysetup [data-fo="scn"] b'), backSum = await vis(pg, '#flySum span');
    const SN = await pg.evaluate(i => [C7F_SN.approach[i], C7F_SN.engineout[i]], lang === 'ar' ? 0 : 1);
    ok(SN.every(n => c7Nm.includes(n)) && !c7Nm.some(t => /ILS/.test(t)) && JSON.stringify(backNm) === JSON.stringify(airNm) && !airNm.some(t => SN.includes(t)) && !backSum.some(t => SN.includes(t)),
      `${L} setup: the Cessna's scenario names are its own (${c7Nm.join(' | ')}); the 737's names are as they were (${airNm.join(' | ')})`);
    { const P0 = await pg.evaluate(() => { const o = FLY.opts.scn; FLY.opts.scn = 'approach'; FLY.opts.ac = 'c172'; const c = flySumHTML(); FLY.opts.ac = 'b737'; const a = flySumHTML(); FLY.opts.scn = o; return { c, a }; });
      ok(P0.c.includes('>' + (await pg.evaluate('C7F_SN.approach[0]')) + '<') && P0.a.includes('>' + (await pg.evaluate('esc(FPH_SCN.approach.ar)')) + '<'), `${L} setup: the start bar names the Cessna's approach, the 737's its own (${c7Opt}; ${c7Sum.slice(0, 80)})`); }
    ok(c7Scn.length >= 4 && JSON.stringify(c7Scn) !== JSON.stringify(airScn) && !c7Scn.some(t => /spoiler|reverse|عكس الدفع|السبويلر|ارفع العجلات|retract the gear/i.test(t)), `${L} setup: the Cessna's scenario cards are its own (${c7Scn.slice(0, 2).join(' | ')})`);
    ok(c7Help.some(t => /fixed landing gear|العجلات ثابتة/.test(t)) && JSON.stringify(c7Help) !== JSON.stringify(airHelp), `${L} setup: the help names what the Cessna has not`);
    ok(JSON.stringify(backScn) === JSON.stringify(airScn) && JSON.stringify(backHelp) === JSON.stringify(airHelp), `${L} setup: back on the 737, its cards and help are as they were`);
    if (lang === 'en') { const leak = [...c7Scn, ...c7Help].filter(t => AR.test(t)); ok(!leak.length, `${L} setup: no Arabic in the Cessna's cards and help (${leak.join(' | ')})`); }

    // ---- 3. the in-flight «?» panel and the engine-failure message ----
    await pg.evaluate('document.querySelector(\'[data-fo="ac"][data-fv="c172"]\').click()'); await pg.waitForTimeout(300);
    await fly(pg, 'c172', 'engineout', 'FLY.opts.atc=true;');
    const ttl7 = await pg.evaluate('document.getElementById("fTtl").textContent');
    ok(ttl7.indexOf(SN[1]) === 0 && (lang === 'ar' || !AR.test(ttl7)), `${L} in flight: the title names the Cessna's scenario («${ttl7}»)`);
    await pg.evaluate('flyAction("help")'); await pg.waitForTimeout(400); const c7Fly = await vis(pg, '#fHelp li'); await pg.evaluate('flyAction("help")'); await pg.waitForTimeout(150);
    const H = await pg.evaluate(i => [C7F_HELP.none[i], C7F_HELP.keys[i]], lang === 'ar' ? 0 : 1);
    ok(c7Fly.includes(H[0]) && c7Fly.includes(H[1]) && !c7Fly.some(t => /(^|[\s·])[GXR]\s/.test(t)) && (lang === 'ar' || !c7Fly.some(t => AR.test(t))), `${L} in flight: the «?» panel is the Cessna's (its keys without G, X, R)${lang === 'en' ? ', in English' : ''} (${c7Fly.slice(-3).join(' | ')})`);
    const ef = await pg.evaluate(() => { const s = FLY.s; FLY.paused = true; s.parkBrake = false; FLY.brake = false; fphSetLever(s, 1); const sp = fphSpeeds(s); let t = 0;
      while (t < 120 && !s.failDone) { FLY.stick.y = fphInfo(s).ias > sp.vr ? 0.6 : 0; flyStepFor(1 / 30); t += 1 / 30; } flyStepFor(0.3);
      return { failDone: !!s.failDone, eng: s.eng[0], msgVar: FLY.msg, log: FAC.log.map(x => [x.en, x.ex.ar, x.ex.en]), done: Object.keys(FAC.done).filter(k => FAC.done[k]), altCl: FAC.altCl, want: C7F_B.efMsg }; });
    await pg.waitForTimeout(500); const fMsg = await pg.evaluate('document.getElementById("fMsg").textContent');
    ok(ef.failDone && ef.eng === false, `${L} engine-out: the scenario's failure stops the Cessna's engine`);
    ok(lang === 'ar' ? fMsg === ef.want[0] : fMsg === ef.want[1], `${L} engine-out: the message is the single engine's («${fMsg}»)`);
    ok(ef.log.some(l => l[0] === 'Birjis one, roger engine failure. Land at your discretion.') && ef.done.includes('c7ef'), `${L} ATC: the controller answers the engine stop`);
    await pg.evaluate('FLY.paused=false'); await stop(pg);
    await fly(pg, 'b737', 'engineout', 'FLY.opts.atc=true;');
    const ttlA = await pg.evaluate('document.getElementById("fTtl").textContent'), ttlA0 = await pg.evaluate(en => en ? ilT(FPH_SCN.engineout.ar) : FPH_SCN.engineout.ar, lang === 'en');
    ok(ttlA.indexOf(ttlA0) === 0 && ttlA.indexOf(SN[1]) < 0, `${L} in flight: the 737's title is as it was («${ttlA}»)`);
    const efA = await pg.evaluate(() => { const s = FLY.s; FLY.paused = true; s.parkBrake = false; FLY.brake = false; fphSetLever(s, 1); const sp = fphSpeeds(s); let t = 0;
      while (t < 150 && !s.failDone) { FLY.stick.y = fphInfo(s).ias > sp.vr ? 0.6 : 0; flyStepFor(1 / 30); t += 1 / 30; } return { failDone: !!s.failDone, msg: FLY.msg, eo: FAC.log.map(x => x.en) }; });
    ok(efA.failDone && efA.msg === 'فشل محرك! ثبّت الاتجاه بالدفّة' && efA.eo.includes('Birjis one, engine failure. Say your intentions.'), `${L} engine-out: the 737's message and controller are as they were («${efA.msg}»)`);
    await pg.evaluate('FLY.paused=false'); await stop(pg);

    // ---- 4. the controller: each scenario's line, the pattern after liftoff, no altitude, no airliner phrases; the 737's unchanged ----
    const atc = {};
    for (const scn of ['takeoff', 'approach', 'cruise']) {
      await fly(pg, 'c172', scn, 'FLY.opts.atc=true;');
      atc[scn] = await pg.evaluate(scn => { const s = FLY.s; FLY.paused = true; flyStepFor(0.5);
        if (scn === 'takeoff') { s.parkBrake = false; FLY.brake = false; fphSetLever(s, 1); const sp = fphSpeeds(s); let t = 0;
          while (t < 120 && !FAC.done.air) { FLY.stick.y = fphInfo(s).ias > sp.vr ? 0.5 : 0; flyStepFor(1 / 15); t += 1 / 15; if (!s.ground && s.last.agl > 30 && s.last.agl < 300) s.p.y += 130; } }   /* lifted off: past 400 ft at once (the line is under test, not the piloting) */
        const el = document.getElementById('faAtc'), X = el && el.querySelector('.faatcX').textContent;
        return { log: FAC.log.map(x => [x.en, x.ex.ar, x.ex.en, x.expect ? x.expect.ar : '', x.expect ? x.expect.en : '']), altCl: FAC.altCl, X }; }, scn);
      await pg.evaluate('FLY.paused=false'); await stop(pg);
    }
    ok(atc.takeoff.log[0] && atc.takeoff.log[0][0] === 'Birjis one, runway three six, cleared for takeoff.', `${L} ATC: takeoff clearance first (${atc.takeoff.log.map(l => l[0]).join(' / ')})`);
    ok(atc.takeoff.log.some(l => l[0] === 'Birjis one, climb to pattern altitude, make left traffic runway three six.' && /ارتفاع الدورة المعتاد/.test(l[1]) && /usual pattern altitude/.test(l[2]) && !/\d/.test(l[1].replace(/المدرج 36|runway 36/g, '')) && !/\d/.test(l[2].replace(/runway 36/g, ''))), `${L} ATC: after liftoff, the pattern at «ارتفاع الدورة المعتاد» with no altitude number`);
    ok(atc.approach.log[0] && atc.approach.log[0][0] === 'Birjis one, runway three six, cleared to land.', `${L} ATC: on final, cleared to land`);
    ok(atc.cruise.log[0] && atc.cruise.log[0][0] === 'Birjis one, radar contact. Maintain VFR.', `${L} ATC: in the cruise, maintain VFR`);
    const all = [...atc.takeoff.log, ...atc.approach.log, ...atc.cruise.log, ...ef.log];
    ok(!all.some(l => BAD.test(l.join(' '))), `${L} ATC: no flight level, thousand, ILS, flare or autopilot in the Cessna's lines (${all.filter(l => BAD.test(l.join(' '))).map(l => l[0]).join(' / ')})`);
    ok([atc.takeoff, atc.approach, atc.cruise].every(a => a.altCl === null) && ef.altCl === null, `${L} ATC: no cleared altitude, so no altitude prompt`);
    if (lang === 'en') ok(![atc.takeoff.X, atc.approach.X, atc.cruise.X].some(t => !t || AR.test(t)) && !all.some(l => AR.test(l[2] + l[4])), `${L} ATC: the strip's explanation is English (${atc.cruise.X})`);
    await fly(pg, 'b737', 'cruise', 'FLY.opts.atc=true;');
    const atcA = await pg.evaluate(() => { FLY.paused = true; flyStepFor(0.5); return { log: FAC.log.map(x => x.en), altCl: FAC.altCl }; });
    ok(atcA.log[0] === 'Birjis one, maintain flight level three five zero. Radar contact.' && atcA.altCl === 35000, `${L} ATC: the 737's cruise is as it was (${atcA.log[0]}, ${atcA.altCl})`);
    await pg.evaluate('FLY.paused=false'); await stop(pg);

    // ---- 5. over-G: real with lowered limits; the HUD (drawn at a time in the warnings' lit phase), the coach, evLog ----
    await fly(pg, 'c172', 'cruise');
    const og = await pg.evaluate(() => { const s = FLY.s, A = s.A, lim = A.lim, r = {}; FLY.paused = true; FLY.evLog = []; let ft = null;
      const f0 = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t) { if (ft) ft.push([String(t), String(this.fillStyle)]); return f0.apply(this, arguments); };
      const hud = () => { ft = []; flyHud(fphInfo(s), 500); const f = ft; ft = null; const gi = f.findIndex(x => x[0] === 'G'); return { over: f.filter(x => x[0] === 'OVER G').length, gCol: gi >= 0 && f[gi + 1] ? f[gi + 1][1] : '' }; };
      r.off = hud();
      A.lim = Object.assign({}, lim, { nzPos: 0.5, nzPosFlaps: 0.5 }); flyStepFor(0.25); r.real = !!s.ev.overG; flyEvents(); flyEvents(); A.lim = lim; r.log1 = FLY.evLog.filter(x => x === 'over-g').length;
      r.on = hud(); r.red = FH.red;
      const ov = () => bobFlightCands(s, fphInfo(s)).filter(x => x.k === 'overg').map(x => [x.t, x.c || '', x.p]); r.up = ov(); const nz0 = s.last.nz, fl0 = s.flaps;
      s.flaps = 1; r.dn = ov(); s.last.nz = -1.2; r.negFl = ov(); s.flaps = 0; r.neg = ov(); s.last.nz = nz0; s.flaps = fl0;
      r.facts = [c7Fact('load.normal_pos_flaps_up'), c7Fact('load.normal_pos_flaps_down'), c7Fact('load.normal_neg_flaps_up')];
      s.ev.overG = false; flyEvents(); r.after = ov().length; r.offAgain = hud(); s.ev.overG = true; flyEvents(); r.log2 = FLY.evLog.filter(x => x === 'over-g').length; s.ev.overG = false; flyEvents();
      r.tr = [C7F_B.overg, C7F_B.overg_up, C7F_B.overg_dn, C7F_B.overg_neg].map(p => p ? ilT(p[0]) : '');
      CanvasRenderingContext2D.prototype.fillText = f0; FLY.paused = false; return r; });
    await stop(pg);
    ok(og.real && og.log1 === 1, `${L} over-G: past the limit 161 sets s.ev.overG, and evLog gets "over-g" once (${og.log1})`);
    ok(og.on.over > 0 && og.on.gCol === og.red && og.off.over === 0 && og.off.gCol !== og.red && og.offAgain.over === 0, `${L} over-G: OVER G and a red G row on the HUD only while it lasts`);
    ok(og.up.length === 1 && og.up[0][2] === 3 && og.facts[0] && og.up[0][1].includes(og.facts[0]) && og.dn[0] && og.facts[1] && og.dn[0][1].includes(og.facts[1]) && og.neg[0] && og.facts[2] && og.neg[0][1].includes(og.facts[2]) && og.negFl[0] && og.negFl[0][1] === '' && og.after === 0,
      `${L} over-G: the coach's line, its caption the verified limit that applies (${og.up[0] && og.up[0][1]} / ${og.dn[0] && og.dn[0][1]} / ${og.neg[0] && og.neg[0][1]})`);
    ok(og.log2 === 2, `${L} over-G: a new excursion logs again (${og.log2})`);
    if (lang === 'en') ok(og.tr.every(t => t && !AR.test(t)), `${L} over-G: the coach's lines translate to English (${og.tr[0]})`);
    await fly(pg, 'b737', 'cruise');
    const ogA = await pg.evaluate(() => { const s = FLY.s, r = { lim: !!s.A.lim }; FLY.paused = true; FLY.evLog = []; s.ev.overG = true; flyEvents(); r.cand = bobFlightCands(s, fphInfo(s)).filter(x => x.k === 'overg').length; r.log = FLY.evLog.length; s.ev.overG = false; FLY.paused = false; return r; });
    ok(!ogA.lim && ogA.cand === 0 && ogA.log === 0, `${L} over-G: nothing for the 737`);
    await stop(pg);

    // ---- 5b. the autopilot below its speed (161 vsCap, no auto-thrust): the FMA's vertical mode amber on the HUD and the panel, the coach asks for power; back with power ----
    await fly(pg, 'c172', 'cruise');
    const sl = await pg.evaluate(() => { const s = FLY.s; FLY.paused = true;
      const fma = view => { flySetView(view); const t = [], f0 = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (x) { t.push([String(x), String(this.fillStyle)]); return f0.apply(this, arguments); };
        try { for (const id in FD.cv) FD.cv[id].t = -1e9; flyHud(fphInfo(s), performance.now() + 1e5); } finally { CanvasRenderingContext2D.prototype.fillText = f0; } return t.filter(x => x[0] === 'ALT').map(x => x[1]).join(); };
      const st = () => { const i = fphInfo(s); return { slow: c7FlyApSlow(s, i), cand: bobFlightCands(s, i).filter(c => c.k === 'apslow').length, chase: fma('chase'), cockpit: fma('cockpit') }; };
      const r = { a: st() }; fphSetLever(s, 0); let t = 0; while (t < 240 && !c7FlyApSlow(s, fphInfo(s))) { flyStepFor(0.5); t += 0.5; } flyStepFor(3); r.b = st();
      fphSetLever(s, 1); t = 0; while (t < 120 && c7FlyApSlow(s, fphInfo(s))) { flyStepFor(0.5); t += 0.5; } flyStepFor(2); r.c = st();
      r.col = { amb: FH.amb, yel: C7GC.yel, grn: FH.grn, ggrn: C7GC.grn }; r.tr = ilT(C7F_B.apslow[0]); FLY.paused = false; return r; });
    await stop(pg);
    ok(!sl.a.slow && sl.a.chase === sl.col.grn && sl.a.cockpit === sl.col.ggrn && sl.b.slow && sl.b.cand === 1 && sl.b.chase === sl.col.amb && sl.b.cockpit === sl.col.yel && !sl.c.slow && sl.c.cand === 0 && sl.c.chase === sl.col.grn,
      `${L} autopilot below its speed: ALT amber on the HUD and the panel with the coach's line, green again with power (${JSON.stringify([sl.a, sl.b, sl.c])})`);
    if (lang === 'en') ok(sl.tr && !AR.test(sl.tr), `${L} autopilot below its speed: the coach's line in English (${sl.tr})`);

    // ---- 5c. the approach speed: «slow» / «fast» against the verified range (speed.approach_flaps30) in KIAS, its text in the caption; inside the range, neither ----
    await fly(pg, 'c172', 'approach');
    const as = await pg.evaluate(() => { FLY.paused = true; const s = FLY.s, i = fphInfo(s), R = String(C7D.facts['speed.approach_flaps30'].value).split(/[–-]/).map(Number), f = c7Fact('speed.approach_flaps30');
      const at = k => bobFlightCands(s, Object.assign({}, i, { ias: fphCas(s, k), agl: 800 })).filter(c => c.k === 'slow' || c.k === 'fast').map(c => [c.k, c.c || '']);
      const r = { R, f, lo1: at(R[0] - 1), lo: at(R[0]), mid: at((R[0] + R[1]) / 2), hi: at(R[1]), hi1: at(R[1] + 1), tr: ['slow', 'fast', 'slowC', 'fastC'].map(k => ilT(C7F_B[k][0])) }; FLY.paused = false; return r; });
    await stop(pg);
    ok(as.R.length === 2 && as.lo1.length === 1 && as.lo1[0][0] === 'slow' && as.lo1[0][1].includes(as.f) && !as.lo.length && !as.mid.length && !as.hi.length && as.hi1.length === 1 && as.hi1[0][0] === 'fast' && as.hi1[0][1].includes(as.f),
      `${L} approach speed: «slow» below ${as.f}, «fast» above it, neither inside (${JSON.stringify([as.lo1, as.lo, as.mid, as.hi, as.hi1].map(x => x.map(y => y[0]).join()))})`);
    if (lang === 'en') ok(as.tr.every(t => t && !AR.test(t)), `${L} approach speed: the coach's lines in English (${as.tr[2]})`);

    // ---- 5d. the landing card: the touchdown-zone stars from the glide path's aim point (no star off for a light aircraft's short touchdown), the ideal in words with no number; the 737's as before ----
    const card = async ac => { await fly(pg, ac, 'approach');
      const r = await pg.evaluate(() => { FLY.paused = true; const st = {}, T = -FPH_RWY.tdz;
        for (const td of [-20, 60, 141, 2 * T, 2 * T + 100]) { FLY.score = null; flyScoreTouch({ sink: 137, pitch: 3, bank: 0, ias: 60, x: 0.5, z: -td, t: 1, hdg: 0, onRwy: td >= 0 }); st[td] = FLY.score.st; }
        FLY.score = null; flyScoreTouch({ sink: 137, pitch: 3, bank: 0, ias: 60, x: 0.5, z: -141, t: 1, hdg: 0, onRwy: true }); flyScore(FLY.score, false); return { st, T }; });
      await pg.waitForTimeout(500); r.li = (await vis(pg, '#fScore li'))[2] || ''; await pg.evaluate('FLY.paused=false'); await stop(pg); return r; };
    const c7c = await card('c172'), b7c = await card('b737'), T = c7c.T;
    ok(c7c.st[60] === 3 && c7c.st[141] === 3 && c7c.st[2 * T] === 3 && c7c.st[2 * T + 100] === 2 && c7c.st[-20] === 1 && /141/.test(c7c.li) && !/150|900/.test(c7c.li) && (lang === 'ar' ? /نقطة التصويب/.test(c7c.li) : /aiming point/.test(c7c.li) && !AR.test(c7c.li)),
      `${L} landing card: the Cessna's touchdown zone (stars ${JSON.stringify(c7c.st)}; «${c7c.li}»)`);
    ok(b7c.st[60] === 2 && b7c.st[141] === 2 && /150/.test(b7c.li) && /900/.test(b7c.li), `${L} landing card: the 737's as it was (stars ${JSON.stringify(b7c.st)}; «${b7c.li}»)`);

    // ---- 5e. a bounce (a hard touch, then a soft one 0.7 s later, as flown in the app): one landing for the Cessna, every touch on its own for the 737 ----
    const bounce = async ac => { await fly(pg, ac, 'approach');
      const r = await pg.evaluate(() => { FLY.paused = true; FLY.score = null; const T = (sink, td, t) => { flyScoreTouch({ sink, pitch: 3, bank: 0, ias: 50, x: 0, z: -td, t, hdg: 0, onRwy: true }); const sc = FLY.score; return { sink: Math.round(sc.sink), td: Math.round(sc.td), st: sc.st }; };
        const a = T(539, 141, 100), b = T(57, 160, 100.7), c = T(120, 150, 140); FLY.paused = false; return { a, b, c }; });
      await stop(pg); return r; };
    const c7b = await bounce('c172'), b7b = await bounce('b737');
    ok(c7b.a.sink === 539 && c7b.b.sink === 539 && c7b.b.td === 141 && c7b.b.st === c7b.a.st && c7b.a.st < 3 && c7b.c.sink === 120 && c7b.c.td === 150,
      `${L} bounce: the Cessna's card keeps the first touch's point and the worst sink rate, a touch 40 s later is a new landing (${JSON.stringify(c7b)})`);
    ok(b7b.b.sink === 57 && b7b.b.td === 160 && b7b.c.sink === 120, `${L} bounce: the 737 grades every touch on its own, as before (${JSON.stringify(b7b)})`);

    // ---- 6. sound (Arabic page only: language-independent): the piston voice follows the RPM, the horn the stall-warning margin ----
    if (lang === 'ar') {
      await pg.evaluate('ffSndToggle(true)'); await fly(pg, 'c172', 'cruise');
      const step = (sec, fn) => pg.evaluate(([sec, fn]) => { const s = FLY.s; FLY.paused = true; if (fn) (new Function('s', fn))(s); if (sec) flyStepFor(sec); ffS.acc = 0.05; ffSndUpdate(fphInfo(s), s, 0.05); }, [sec, fn]);
      const rd = () => pg.evaluate(() => { const P = ffS.p7, s = FLY.s; if (!P) return null; const v = a => a.value;
        return { state: ffS.ctx.state, rpm: s.rpm[0], cyl: P.cyl, bl: P.bl, o: v(P.o.frequency), mo: v(P.mo.frequency), hg: v(P.hg.gain), ng: v(P.ng.gain), pg: v(P.pg.gain), hn: v(P.hn.gain), hz: v(P.ho.frequency), lfo: P.hl ? v(P.hl.frequency) : 0, H: C7_HORN, horn: c7FlyHorn(s, fphInfo(s)) }; });
      await step(2, 'fphSetLever(s,1)'); await pg.waitForTimeout(600); const full = await rd();
      await step(8, 'fphSetLever(s,0.25)'); await pg.waitForTimeout(600); const low = await rd();
      await step(0, 's.ev.stall=true'); await pg.waitForTimeout(400); const horn = await rd();
      await step(0, 's.ev.stall=false'); await pg.waitForTimeout(400); const hornOff = await rd();
      await step(6, 's.eng[0]=false'); await pg.waitForTimeout(600); const off = await rd();
      await pg.evaluate('FLY.paused=false'); await stop(pg);
      const near = (a, b) => Math.abs(a - b) < Math.max(0.05, b * 0.01);
      ok(full && full.state === 'running' && full.cyl > 0 && full.bl > 0, `sound: the Cessna's piston voice is built (${JSON.stringify(full && { state: full.state, cyl: full.cyl, bl: full.bl })})`);
      ok(full && low && near(full.o, full.rpm / 120) && near(low.o, low.rpm / 120) && near(full.mo, full.rpm / 60 * full.cyl / 2) && near(low.mo, low.rpm / 60 * low.cyl / 2) && low.rpm < full.rpm - 300 && low.hg < full.hg,
        `sound: the engine-cycle and firing frequencies follow the RPM (${full && Math.round(full.rpm)} rpm → ${full && full.o.toFixed(2)} / ${full && full.mo.toFixed(2)} Hz; ${low && Math.round(low.rpm)} rpm → ${low && low.o.toFixed(2)} / ${low && low.mo.toFixed(2)} Hz)`);
      ok(horn && horn.horn && horn.hn > 0.1 && hornOff && !hornOff.horn && hornOff.hn < 0.01, `sound: the stall horn follows c7FlyHorn (${horn && horn.hn.toFixed(2)} → ${hornOff && hornOff.hn.toFixed(2)})`);
      ok(horn && horn.hz >= horn.H.f - 1 && horn.hz <= horn.H.f * 1.05 + 1 && Math.abs(horn.hz - 202.3) > 50 && horn.lfo === horn.H.lfo,
        `sound: the stall horn has its own reed voice, not the airliners' configuration horn (${horn && horn.hz.toFixed(1)} Hz, flutter ${horn && horn.lfo} Hz)`);
      ok(off && off.hg < 0.01 && off.ng < 0.01, `sound: the firing stops with the engine (${off && off.hg.toFixed(3)} / ${off && off.ng.toFixed(3)}; windmilling ${off && Math.round(off.rpm)} rpm, swish ${off && off.pg.toFixed(3)})`);
      await fly(pg, 'b737', 'cruise'); const a = await pg.evaluate(() => ({ p7: ffS.p7, ctx: !!ffS.ctx, nodes: ffS.nodes })); await stop(pg);
      ok(a.ctx && a.p7 === null, `sound: none of it for the 737 (p7 ${a.p7}, ${a.nodes} nodes)`);
      await pg.evaluate('ffSndToggle(false)');
    }
    ok(!P.errs.length, `${L} no page errors (${P.errs.join(' | ')})`); await P.close();
  }
  await b.close(); srv.close();
  console.log(fails.length ? `FLY C172 D8 FAILED: ${fails.length} of ${n}` : `FLY C172 D8 OK: ${n} checks`); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
