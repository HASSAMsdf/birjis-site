// D9: the Cessna 172's panel in the cockpit view of the Fly tab, in the real page (dist/site), Arabic and English, landscape and portrait:
//   family     FD_FAMILY.c172 = "ga": the deck that draws is 186n's panel (FD.ok stays true), never the airliner deck (116:10 boe: no
//              Airbus- or Boeing-style display, no fdboe class, no gear / speedbrake / FCU / MCP buttons, no airliner surface drawn)
//   PFD        the airspeed tape in KIAS (fphKias) with the markings of the verified speed facts only (a marking whose fact is not
//              verified is not drawn), the altitude, the vertical speed, the heading; no airliner term (Mach, N1, EGT, kg, gear)
//   MFD        the engine strip: RPM = s.rpm[0] (to 10), the fuel in each wing tank in US gallons; the map
//   controls   the flap switch's halves move one detent; tapping a screen enlarges it, the back tap closes it; bigger panel, hide / show
//   D7 panels  the takeoff / landing hub shows only the brakes and the parking brake (no gear, speedbrake or reverse tile) and the
//              autopilot panel has no A/THR button and no SPD window, both inside the screen and in the page's language; the 737
//              after the Cessna has them all again
//   after      an error in the panel switches it off (the compact HUD comes back) for that flight; the 737's deck is the airliner deck again
// D10: the view from the Cessna's seat (186o), 1280×800 and 360×800:
//   layers     in the cockpit view the main camera still draws none of the aircraft (layer 0 only); the seat parts are on their own
//              layers (2: wing, strut, cowling…; 3: the gear…; 4: the propeller), the fuselage shell, windshield and doors stay on layer 1
//   pass       the second pass (near plane C7S_NEAR) draws pixels over the world: the cowling ahead, the wing and strut through the door
//              window when looking left; FLY.ren.info counts both passes and stays within the phone draw-call budget of
//              docs/requirements.json; on the governor's lowest tier only layer 2 draws
//   frame      the Cessna's window frame (no centre post) and back to 125's airliner frame for the 737; the chase view puts every
//              drawable back on layer 0 and runs no seat pass
// usage: node tests/fly_c172_d9_test.js [shots-dir]     (after ./build.sh && python3 tools/mksite.py && node tools/pages/legacy_split.mjs)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname), SITE = ROOT + '/dist/site', SHOTS = process.argv[2] || '';
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.js': 'application/javascript', '.woff2': 'font/woff2' };
const fails = []; let n = 0; const ok = (c, what) => { n++; if (!c) { fails.push(what); console.log('FAIL', what); } };
const AR = /[؀-ۿ]/, AIRLINER = /^(MACH|N1|N2|EGT|FF|KG|GEAR|GR|SPD|A\/THR|TO\/GA|SRS|FLX|ECAM|EICAS|V1|VR|V2)$|^M?\.\d\d$/i;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
// the deck's state: which hit zones are showing, the layout's family and boe flag, the classes of the overlay
const STATE = () => { const o = document.getElementById('fly'), L = FD.lay || {}, vis = Object.keys(FD.btn).filter(k => !FD.btn[k].hidden);
  return { view: FLY.view, ok: FD.ok, fam: fdFam(), lfam: L.fam, boe: L.boe, fdk: o.classList.contains('fdk'), fdboe: o.classList.contains('fdboe'), root: FD.root ? !FD.root.hidden : false,
    vis: vis.sort(), labels: vis.map(k => FD.btn[k].getAttribute('aria-label') || FD.btn[k].textContent), cv: Object.keys(FD.cv), enl: FD.enl }; };
// one forced frame of the HUD canvas: every text the panel writes (both surfaces redrawn), and the PFD's marking colours in its tape column
const FRAME = () => { const t = [], f0 = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s) { t.push(String(s)); return f0.apply(this, arguments); };
  try { for (const id in FD.cv) FD.cv[id].t = -1e9; flyHud(fphInfo(FLY.s), performance.now() + 1e5); } finally { CanvasRenderingContext2D.prototype.fillText = f0; }
  const o = FD.cv.c7pfd; let px = null; if (o) { const k = o.c.width / 100, g = o.c.getContext('2d'), d = g.getImageData(Math.floor(15 * k), 0, Math.ceil(3 * k), o.c.height).data; px = { gr: 0, ye: 0, wh: 0, rd: 0 };
    for (let i = 0; i < d.length; i += 4) { const r = d[i], G = d[i + 1], b = d[i + 2]; if (G > 180 && r < 90 && b < 120) px.gr++; else if (r > 230 && G > 190 && b < 60) px.ye++; else if (r > 230 && G < 90 && b < 80) px.rd++; else if (r > 235 && G > 235 && b > 235) px.wh++; } }
  return { t: [...new Set(t)], px }; };
// one frame by hand (D10): the world pass, then flyHud with the seat pass; the GL pixels that the seat pass changed, the draw calls
const SEAT = (q) => { const s = FLY.s, info = fphInfo(s), ren = FLY.ren, gl = ren.getContext(); if (q) { FLY.look.yaw = q.yaw; FLY.look.pitch = q.pitch; FLY.look.snap = false; }
  flyCamera(0.016, info); ren.render(FLY.scene, FLY.cam); const c1 = ren.info.render.calls, W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  const rd = () => { const a = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; }, a = rd();
  flyHud(info, performance.now()); const b = rd(); let diff = 0, all = 0, left = 0;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const i = (y * W + x) * 4; all++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) { diff++; if (x < W / 2) left++; } }
  const hc = document.getElementById('flyHud'), hg = hc.getContext('2d'), al = (fx, fy) => hg.getImageData(Math.floor(hc.width * fx), Math.floor(hc.height * fy), 1, 1).data[3];
  // the nose ahead (the middle sixth of the screen): the pixels the seat pass drew that show through the window frame (the HUD canvas
  // clear there); the cowling's paint, never its inside, the spinner's navy back plate or a stripe seen edge-on
  const hd = hg.getImageData(0, 0, hc.width, hc.height).data, nose = { n: 0, navy: 0, dark: 0 };
  for (let y = 0; y < H; y += 2) for (let x = Math.floor(W * 0.42); x < W * 0.58; x += 2) { const i = (y * W + x) * 4; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) <= 24) continue;
    const hx = Math.min(hc.width - 1, Math.floor((x / W) * hc.width)), hy = Math.min(hc.height - 1, Math.floor(((H - 1 - y) / H) * hc.height)); if (hd[(hy * hc.width + hx) * 4 + 3] >= 40) continue;
    nose.n++; const r = b[i], g = b[i + 1], bl = b[i + 2]; if (bl > r + 45 && bl > g + 25) nose.navy++; else if (Math.max(r, g, bl) < 70) nose.dark++; }
  return { pass1: c1, total: ren.info.render.calls, seat: C7S.n, diff: diff / all, left: left / all, cam: FLY.cam.layers.mask, seatCam: C7S.cam ? C7S.cam.layers.mask : 0, post: al(0.5, 0.19), c7frame: !!(FLY.cockpitFx && FLY.cockpitFx.c7), nose }; };
const NOSE_OK = (s) => s.nose.n > 100 && s.nose.navy + s.nose.dark <= s.nose.n * 0.005;
// D7: the takeoff / landing hub and the autopilot panel, opened and closed again: the visible tiles and buttons, inside the overlay, their text
const HUB = () => { const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); return !e.closest('[hidden]') && r.width > 0 && r.height > 0; };
  const o = document.getElementById('fly').getBoundingClientRect(), inV = e => { const r = e.getBoundingClientRect(); return r.left >= o.left - 1 && r.right <= o.right + 1 && r.top >= o.top - 1 && r.bottom <= o.bottom + 1; };
  flyHub(true); const h = document.getElementById('fHub'), tiles = [...h.querySelectorAll('.fhubTile')].filter(vis).map(e => e.id).sort(), hubIn = vis(h) && inV(h), hubT = h.innerText; flyHub(false);
  flyAction('ap'); const p = document.getElementById('fAp'), apIn = vis(p) && inV(p), apT = p.innerText, V = id => vis(document.getElementById(id));
  const ap = { on: V('fApOn'), athr: V('fAthr'), appr: V('fAppr'), spd: V('fa_spd'), alt: V('fa_alt'), hdg: V('fa_hdg') }; flyAction('ap');
  return { hubB: V('fHubB'), tiles, hubIn, apIn, ap, text: hubT + ' ' + apT, closed: h.hidden && p.hidden }; };
const LAYERS = () => { const by = {}; FLY.B.root.traverse(o => { if (!o.isMesh) return; const id = (o.userData.id || '').replace(/^c7_/, ''); (by[id] = by[id] || new Set()).add(o.layers.mask); });
  const out = {}; for (const k in by) out[k] = [...by[k]].join('/'); return out; };
const BUDGET = +((fs.readFileSync(ROOT + '/docs/requirements.json', 'utf8').match(/draw calls ≤ (\d+)/) || [])[1] || 0);
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(res => srv.listen(0, '127.0.0.1', res)); const URL = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(lang, w, h) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push('page error: ' + String(e).slice(0, 200))); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await pg.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await pg.route('**/api/auth/me', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":{"email":"student","name":"","paidUntil":0,"active":false,"admin":false,"google":false,"password":true},"config":{}}' }));   // a signed-in student (the sign-in screen stays away)
    await pg.goto(URL, { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"&&typeof c7GaDraw==="function"', null, { timeout: 60000, polling: 250 }); await pg.waitForTimeout(1200);
    if (lang === 'en') { await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(900); }
    return { pg, errs, close: () => ctx.close() };
  }
  const fly = async (pg, ac, scn) => { await pg.evaluate(`setTab("fly"); FLY.opts.ac="${ac}"; FLY.opts.scn="${scn}"; FLY.opts.wind="calm"; FLY.opts.hints=false; document.querySelector("#flyGo").click()`);
    // polled with evaluate (a loaded machine can starve the page's own timers and frames)
    let up = false; for (let k = 0; k < 120 && !up; k++) { up = await pg.evaluate(ac => FLY.on === true && FLY.key === ac && !!FLY.s, ac); if (!up) await pg.waitForTimeout(250); }
    if (!up) throw new Error(`the ${ac} flight did not start: ${await pg.evaluate('JSON.stringify({on:FLY.on,key:FLY.key,s:!!FLY.s,tab:S.tab})')}`);
    await pg.waitForTimeout(900);
    if (await pg.evaluate('FLY.view') !== 'cockpit') { await pg.evaluate('flySetView("cockpit")'); await pg.waitForTimeout(700); } await draw(pg); };
  // one HUD frame now (a loaded machine may run the page's own loop at a frame a second): the layout and the hit zones follow the last tap
  const draw = async pg => { await pg.evaluate(() => flyHud(fphInfo(FLY.s), performance.now())); await pg.waitForTimeout(120); };
  const stop = async pg => { await pg.evaluate('flyStop()'); await pg.waitForTimeout(400); };
  const shot = async (pg, name) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const GA = ['a:flapdn', 'a:flapup', 'big', 'd:mfd', 'd:pfd', 'hide'];

  for (const [lang, w, h] of [['ar', 1280, 800], ['en', 1280, 800], ['ar', 360, 800], ['en', 844, 390]]) {
    const L = `${lang} ${w}×${h}:`, P = await open(lang, w, h), pg = P.pg;
    await fly(pg, 'c172', 'takeoff');
    const st = await pg.evaluate(STATE);
    ok(st.view === 'cockpit' && st.ok && st.fam === 'ga' && st.lfam === 'ga' && st.boe === false && !st.fdboe && st.fdk && st.root,
      `${L} the cockpit view draws the "ga" panel (FD.ok ${st.ok}, family ${st.fam}/${st.lfam}, boe ${st.boe}, fdboe ${st.fdboe}, fdk ${st.fdk})`);
    ok(JSON.stringify(st.vis) === JSON.stringify(GA) && st.cv.every(k => /^c7/.test(k)),
      `${L} only the panel's hit zones (${st.vis.join(', ')}) and surfaces (${st.cv.join(', ')}): no airliner display, FCU / MCP, gear or speedbrake`);
    ok(lang !== 'en' || st.labels.every(t => t && !AR.test(t)), `${L} the panel's buttons speak the page's language (${st.labels.join(' | ')})`);
    await shot(pg, `d9_${lang}_${w}x${h}_ground`);
    const hb = await pg.evaluate(HUB);
    ok(hb.hubB && JSON.stringify(hb.tiles) === '["fBrake","fPark"]' && hb.hubIn, `${L} the takeoff / landing hub shows only the brakes and the parking brake, inside the screen (${hb.tiles.join(', ')}; inside ${hb.hubIn})`);
    ok(hb.apIn && hb.ap.on && hb.ap.appr && hb.ap.alt && hb.ap.hdg && !hb.ap.athr && !hb.ap.spd && hb.closed, `${L} the autopilot panel has AP, APPR, ALT and HDG but no A/THR button and no SPD window, inside the screen (${JSON.stringify(hb.ap)})`);
    ok(lang !== 'en' || !AR.test(hb.text), `${L} the hub and the autopilot panel speak the page's language (${(hb.text.match(/[؀-ۿ][؀-ۿ\s]*/g) || []).join(' | ')})`);
    // climb out: brakes off, full throttle, rotate, hold a climb
    await pg.evaluate(() => { const s = FLY.s; s.parkBrake = false; fphSetLever(s, 1); for (let k = 0; k < 60 * 40; k++) { const i = fphInfo(s); FLY.stick.y = s.ground ? (fphKias(s, i.ias) > 55 ? 0.5 : 0) : Math.max(-1, Math.min(1, (700 - i.vs) / 900)); flyStepFor(1 / 60); } FLY.stick.y = 0; FLY.paused = true; });
    const fr = await pg.evaluate(FRAME), num = await pg.evaluate(() => { const s = FLY.s, i = fphInfo(s), M = c7GaMarks(), F = k => { const f = C7D.facts[k]; return f && f.status === 'verified' ? String(f.value).split(/[–-]/).map(Number) : null; };
      return { kias: Math.round(fphKias(s, i.ias)), rpm: String(Math.round(s.rpm[0] / 10) * 10), fuel: `L ${(s.tank[0] / s.A.galKg).toFixed(1)}   R ${(s.tank[2] / s.A.galKg).toFixed(1)}`, ground: s.ground,
        marks: JSON.stringify([M.white, M.green, M.yellow, M.vne, M.rpmRed, M.rpmTop, M.tank]) === JSON.stringify([F('speed.arc_white'), F('speed.arc_green'), F('speed.arc_yellow'), F('speed.vne')[0], F('engine.tach_redline')[0], F('engine.tach_flash_above')[0], F('fuel.per_tank')]) }; });
    ok(!num.ground && fr.t.includes(String(num.kias)) && fr.t.includes('KIAS') && fr.t.includes(num.rpm) && fr.t.includes(num.fuel),
      `${L} in the climb the PFD reads ${num.kias} KIAS, the engine strip ${num.rpm} RPM and "${num.fuel}" US gallons`);
    ok(num.marks && fr.px && fr.px.gr > 0 && fr.px.wh > 0, `${L} the tape's markings are the verified facts' values (white and green showing at ${num.kias} KIAS: ${JSON.stringify(fr.px)})`);
    ok(!fr.t.some(t => AR.test(t) || AIRLINER.test(t)), `${L} no Arabic and no airliner term on the panel's canvas (${fr.t.filter(t => AR.test(t) || AIRLINER.test(t)).join(', ')})`);
    await pg.evaluate('FLY.paused=false'); await draw(pg); await shot(pg, `d9_${lang}_${w}x${h}_climb`);
    // the flap switch, the enlarged screens
    const fl = await pg.evaluate(() => { const a = FLY.s.flapsT; FD.btn['a:flapdn'].click(); const b2 = FLY.s.flapsT; FD.btn['a:flapup'].click(); return [a, b2, FLY.s.flapsT]; });
    ok(fl[1] === fl[0] + 1 && fl[2] === fl[0], `${L} the flap switch's lower half adds a detent, the upper half takes it back (${fl.join(' → ')})`);
    for (const id of ['pfd', 'mfd']) {
      await pg.evaluate(id => FD.btn['d:' + id].click(), id); await draw(pg); const e = await pg.evaluate(STATE); await shot(pg, `d9_${lang}_${w}x${h}_${id}_big`);
      await pg.evaluate(() => FD.btn.close.click()); await draw(pg); const c = await pg.evaluate(STATE);
      ok(e.enl === id && JSON.stringify(e.vis) === JSON.stringify(['close', 'e:' + id]) && c.enl === null && JSON.stringify(c.vis) === JSON.stringify(GA), `${L} tapping the ${id.toUpperCase()} enlarges it, the back tap closes it`);
    }
    if (lang === 'ar' && w === 1280) {
      // a marking whose fact is not verified is not drawn
      const nr = await pg.evaluate(fr0 => { const f = C7D.facts['speed.arc_green'], s0 = f.status; f.status = 'needs_review'; C7G.mk = null; FLY.paused = true; let r;
        try { r = (new Function('return (' + fr0 + ')()'))(); } finally { f.status = s0; C7G.mk = null; FLY.paused = false; } return { px: r.px, back: !!c7GaMarks().green }; }, FRAME.toString());
      ok(nr.px && nr.px.gr === 0 && nr.back, `${L} with speed.arc_green not verified the green band is not drawn (${JSON.stringify(nr.px)}); verified again, it is back`);
      await pg.evaluate(() => FD.btn.big.click()); await draw(pg); const bg = await pg.evaluate(() => [FD.big, FD.lay.ph]); await shot(pg, `d9_${lang}_${w}x${h}_bigpanel`);
      await pg.evaluate(() => FD.btn.big.click()); await draw(pg); const sm = await pg.evaluate(() => [FD.big, FD.lay.ph]);
      ok(bg[0] === true && sm[0] === false && bg[1] > sm[1], `${L} the bigger-panel button (panel ${sm[1]} → ${bg[1]} px)`);
      await pg.evaluate(() => FD.btn.hide.click()); await draw(pg); const hd = await pg.evaluate(STATE); await shot(pg, `d9_${lang}_${w}x${h}_hidden`);
      await pg.evaluate(() => FD.btn.hide.click()); await draw(pg); const sh = await pg.evaluate(STATE);
      ok(!hd.fdk && JSON.stringify(hd.vis) === JSON.stringify(['hide']) && sh.fdk && JSON.stringify(sh.vis) === JSON.stringify(GA), `${L} hide / show the panel`);
      await stop(pg);
      // an approach: the localizer and glide slope on the PFD, the autopilot's modes
      await fly(pg, 'c172', 'approach'); await pg.evaluate('FLY.paused=true'); const ap = await pg.evaluate(FRAME), apS = await pg.evaluate(() => ({ ils: !!FD.ils, ap: FLY.s.ap.on, appr: FLY.s.ap.appr, lat: FLY.s.ap.lat, vert: FLY.s.ap.vert }));
      ok(apS.ils && apS.ap && apS.appr && apS.lat === 'LOC' && apS.vert === 'GS' && ['LOC', 'AP', 'GS'].every(t => ap.t.includes(t)), `${L} on the approach the PFD shows the ILS deviation and the autopilot's modes: the approach mode is armed at the start and follows the glide path (${ap.t.filter(t => /^[A-Z]{2,3}$/.test(t)).join(' ')})`);
      // AMENDMENTS B1: the scenario's selected altitude (the pattern altitude, a fact that waits for review) is on no readout; an ALT press makes it the student's
      const sel = await pg.evaluate(fr0 => { const f = new Function('return (' + fr0 + ')')(), s = FLY.s, e = () => document.getElementById('fa_alt').textContent;
        const a = { hide: !!s.c7altHide, sourced: c7AltSourced('approach') && c7AltSourced('cruise'), fa: e(), box: f().t.includes('----') };
        flyAction('alt+'); const t2 = f().t; return Object.assign(a, { fa2: e(), ap2: String(s.ap.alt), box2: t2.includes(String(s.ap.alt)) && !t2.includes('----') }); }, FRAME.toString());
      ok(sel.hide && sel.sourced && sel.fa === '—' && sel.box && sel.fa2 === sel.ap2 && sel.box2, `${L} the approach's selected altitude (a needs_review fact) shows as dashes in the ALT window and the PFD box, and as the student's value after an ALT press (${JSON.stringify(sel)})`);
      await pg.evaluate('FLY.paused=false'); await draw(pg); await shot(pg, `d9_${lang}_${w}x${h}_approach`); await stop(pg);
      // D10: the seat view (the takeoff scenario on the runway, then looking left, the lowest tier, the chase view)
      await fly(pg, 'c172', 'takeoff'); await pg.evaluate('flyCockpitHide()');
      const ly = await pg.evaluate(LAYERS), fw = await pg.evaluate(SEAT, { yaw: 0, pitch: 0 }); await shot(pg, `d10_${lang}_${w}x${h}_forward`);
      const want = { cowling_baffling: '4', wing_strut: '4', wing: '4', wing_skin: '4', aileron: '4', wing_flaps: '4', spinner: '4', main_wheel_tire: '8', wheel_fairing: '8', propeller: '16', fuselage: '2', windshield: '2', cabin_door: '2' };
      const bad = Object.keys(want).filter(k => ly[k] !== want[k]);
      ok(!bad.length && fw.cam === 1, `${L} seat layers: the main camera draws layer 0 only (mask ${fw.cam}); wing / strut / cowling on 2, gear on 3, propeller on 4, fuselage / windshield / doors stay on 1 ${bad.map(k => `${k}:${ly[k]}`).join(', ')}`);
      ok(fw.seat && fw.seat.calls > 0 && fw.total === fw.pass1 + fw.seat.calls && fw.diff > 0.01, `${L} the seat pass draws the cowling over the world (${fw.seat && fw.seat.calls} draw calls, ${(fw.diff * 100).toFixed(1)} % of the pixels)`);
      ok(NOSE_OK(fw), `${L} the nose ahead shows the cowling's paint: no navy or dark pixel of its inside or the spinner's back (${JSON.stringify(fw.nose)})`);
      ok(BUDGET > 0 && fw.total <= BUDGET, `${L} FLY.ren.info counts both passes, within the phone budget of docs/requirements.json (${fw.pass1} + ${fw.seat && fw.seat.calls} = ${fw.total} ≤ ${BUDGET})`);
      ok(fw.c7frame && fw.post < 40, `${L} the Cessna's window frame: one-piece windshield, no centre post (alpha ${fw.post} at the airliners' post)`);
      const lf = await pg.evaluate(SEAT, { yaw: 1.25, pitch: 0.12 }); await shot(pg, `d10_${lang}_${w}x${h}_left`);
      ok(lf.seat && lf.seat.calls > 0 && lf.left > 0.01 && lf.total <= BUDGET, `${L} looking left the seat pass draws the wing and the strut in the door window (${(lf.left * 100).toFixed(1)} % of the pixels on the left half, ${lf.total} draw calls)`);
      const tz = await pg.evaluate(fn => { const f = new Function('return (' + fn + ')')(), q = FLY.q.tier; FLY.q.tier = 0; try { return f({ yaw: 0, pitch: 0 }); } finally { FLY.q.tier = q; } }, SEAT.toString());
      ok(tz.seat && tz.seat.tier === 0 && tz.seatCam === 4 && tz.seat.calls < fw.seat.calls, `${L} on the governor's lowest tier only layer 2 draws (mask ${tz.seatCam}, ${tz.seat && tz.seat.calls} calls < ${fw.seat.calls})`);
      await pg.evaluate('FLY.look.yaw=0; FLY.look.pitch=0; flySetView("chase")'); await pg.waitForTimeout(200);
      const ch = await pg.evaluate(() => { flyHud(fphInfo(FLY.s), performance.now()); let n = 0, l0 = 0; FLY.B.root.traverse(o => { if (o.isMesh) { n++; if (o.layers.mask === 1) l0++; } }); return { n, l0, seat: C7S.n }; });
      ok(ch.n > 0 && ch.l0 === ch.n && ch.seat === null, `${L} the chase view: every drawable back on layer 0 (${ch.l0}/${ch.n}), no seat pass`);
      await stop(pg);
      // an error in the panel: off for this flight (the compact HUD), FD.ok back after it; the 737's deck is the airliner deck
      await fly(pg, 'c172', 'takeoff');
      const er = await pg.evaluate(() => { const o = c7GaPfd, ce = console.error; c7GaPfd = () => { throw new Error('test'); }; console.error = () => {};
        try { for (const id in FD.cv) FD.cv[id].t = -1e9; flyHud(fphInfo(FLY.s), performance.now() + 2e5); } finally { c7GaPfd = o; console.error = ce; }
        const r = { ok: FD.ok, fdk: document.getElementById('fly').classList.contains('fdk') }; const t = [], f0 = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s) { t.push(String(s)); return f0.apply(this, arguments); };
        try { flyHud(fphInfo(FLY.s), performance.now() + 3e5); } finally { CanvasRenderingContext2D.prototype.fillText = f0; } r.hud = t.includes('KIAS') && !t.includes('ENGINE'); return r; });
      await stop(pg); const after = await pg.evaluate('FD.ok');
      ok(er.ok === false && !er.fdk && er.hud && after === true, `${L} an error in the panel turns it off for that flight (the compact HUD draws), and FD.ok is back after it (${JSON.stringify(er)}, after ${after})`);
      await fly(pg, 'b737', 'takeoff'); const a = await pg.evaluate(STATE), a10 = await pg.evaluate(SEAT, { yaw: 0, pitch: 0 }), ah = await pg.evaluate(HUB); await shot(pg, `d9_${lang}_${w}x${h}_b737`); await stop(pg);
      ok(JSON.stringify(ah.tiles) === '["fBrake","fGear","fPark","fRev","fSpoil"]' && ah.ap.athr && ah.ap.spd, `${L} the 737 after the Cessna: the hub has its gear, speedbrake and reverse tiles again and the autopilot panel its A/THR button and SPD window (${ah.tiles.join(', ')}; ${JSON.stringify(ah.ap)})`);
      ok(a10.seat === null && a10.diff === 0 && a10.total === a10.pass1 && !a10.c7frame && a10.post > 200, `${L} the 737 after the Cessna: one pass (${a10.total} calls), the airliners' frame with its centre post (alpha ${a10.post})`);
      ok(a.ok && a.fam === 'boeing' && a.lfam === 'boeing' && a.boe === true && a.fdboe && a.vis.includes('a:gear') && a.vis.includes('d:nd'), `${L} after the Cessna the 737's deck is the Boeing-style airliner deck (${a.vis.length} zones)`);
    } else {
      if (h > w) {   // D10 in portrait: the seat pass and the budget
        await stop(pg); await fly(pg, 'c172', 'takeoff'); await pg.evaluate('flyCockpitHide()'); const pf = await pg.evaluate(SEAT, { yaw: 0, pitch: 0 }); await shot(pg, `d10_${lang}_${w}x${h}_forward`);
        const pl = await pg.evaluate(SEAT, { yaw: 1.25, pitch: 0.12 }); await shot(pg, `d10_${lang}_${w}x${h}_left`); await pg.evaluate('FLY.look.yaw=0; FLY.look.pitch=0;');
        ok(pf.seat && pf.seat.calls > 0 && pf.diff > 0.01 && pf.total <= BUDGET && pl.total <= BUDGET && pf.c7frame && pf.post < 40, `${L} the seat pass and the Cessna's frame in portrait (${pf.total} draw calls ahead, ${pl.total} looking left (the narrow screen limits the head turn), ≤ ${BUDGET}; ${(pf.diff * 100).toFixed(1)} % of the pixels)`);
        ok(NOSE_OK(pf), `${L} in portrait the nose ahead shows the cowling's paint: no navy or dark pixel (${JSON.stringify(pf.nose)})`);
      }
      await stop(pg);
    }
    ok(!P.errs.length, `${L} no page errors (${P.errs.join(' | ')})`); await P.close();
  }
  await b.close(); srv.close();
  console.log(fails.length ? `FLY C172 D9 FAILED: ${fails.length} of ${n}` : `FLY C172 D9 OK: ${n} checks`); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
