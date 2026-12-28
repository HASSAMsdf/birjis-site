// The Cessna 172 as the fourth aircraft of the app (C7T): setAc("c172") builds its 100 parts from the v2 model, a click on the
// model picks a Cessna part, X-ray shows the internal parts, explode moves them, every tab and dock button keeps the 3D view on, the
// HUD / specs / card name no airliner and print no model-box number, switching back to the airliners works with the same part counts
// and no new WebGL context, the AI links and the offline index follow the family, the no-3D drawing of the Cessna is clickable, and
// every hotspot of its cockpit opens from its own drawing, and the Cessna lessons open in the Lessons tab as the private review copy
// shows them (a fixture built by the test from content/).
// usage: node tests/c172_app_test.js        (after npm run build)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const CNT = require('./lib/counts.cjs');
const ROOT = path.dirname(__dirname), SITE = ROOT + '/dist/site', CK_HITS = require('./lib/ck_hits.cjs');
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'application/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
const AIRLINER_VISIBLE = { a380: 192, b737: 202, b747: 219 };   // visible parts per airliner before the Cessna joined (must not change)
const fails = []; let n = 0; const ok = (c, what) => { n++; if (!c) { fails.push(what); console.log('FAIL', what); } };
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const URL = `http://127.0.0.1:${srv.address().port}/`;
  const b = require('./lib/all_aircraft.cjs')(await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }));   // with the hidden airliners too
  async function page(setup, vp) {
    const ctx = await b.newContext({ viewport: vp || { width: 1280, height: 800 } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push('page error: ' + String(e.stack || e).slice(0, 600)));
    pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
    await pg.route('**/api/**', r => r.request().url().includes('/api/auth/me')
      ? r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":{"email":"student","name":"","paidUntil":0,"active":false,"admin":false,"google":false,"password":true},"config":{}}' })
      : r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
    // every WebGL context the page makes, so switching aircraft can be shown to add none
    await pg.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext, seen = new WeakSet(); window.__glN = 0;
      HTMLCanvasElement.prototype.getContext = function (k, o) { const c = g.call(this, k, o); if (c && /webgl/i.test(k) && !seen.has(this)) { seen.add(this); window.__glN++; } return c; }; });
    if (setup) await setup(pg);
    await pg.goto(URL + '?flat=1', { waitUntil: 'load' });   // the drawn cockpit and the app's old flight: behind this flag (C7_FLAT, src/js/000-visible.js) since the 3D cockpit took their tabs
    await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"', null, { timeout: 30000 }); await pg.waitForTimeout(1200);
    await pg.evaluate('setTab("parts")'); await pg.waitForTimeout(400);
    return { pg, ctx, errs };
  }
  const AIRLINER = /737|A380|BOEING|AIRBUS|747/i;
  // rays from the camera to 27 points of a box (the whole aircraft, or a part's meshes) that a visible hangar mesh cuts (the crane, the
  // lights: the overhead set ignores picking, so its triangles are tested directly)
  const hangarBlocks = (pg, id) => pg.evaluate((id) => { const cs = GL.camState(), t = new THREE.Vector3().fromArray(cs.t), B = GL.dbg(), ap = GL.ap();
    if (!ap || GL.getEnv() !== 'hangar') return -1;
    const cam = new THREE.Vector3(t.x + cs.r * Math.sin(cs.phi) * Math.sin(cs.theta), t.y + cs.r * Math.cos(cs.phi), t.z + cs.r * Math.sin(cs.phi) * Math.cos(cs.theta));
    const bb = new THREE.Box3(); if (id) (B.byId[id] || []).forEach(m => bb.expandByObject(m)); else bb.setFromObject(B.root);
    const meshes = []; ap.group.updateMatrixWorld(true); ap.group.traverse(m => { if (!m.isMesh) return; for (let q = m; q; q = q.parent) if (!q.visible) return; meshes.push(m); });
    const rc = new THREE.Raycaster(); let n = 0;
    for (const x of [0, 0.5, 1]) for (const y of [0.05, 0.5, 1]) for (const z of [0, 0.5, 1]) { const p = new THREE.Vector3(bb.min.x + x * (bb.max.x - bb.min.x), bb.min.y + y * (bb.max.y - bb.min.y), bb.min.z + z * (bb.max.z - bb.min.z)), d = p.clone().sub(cam), L = d.length();
      rc.set(cam, d.normalize()); rc.far = L * 0.98; const hits = []; meshes.forEach(m => THREE.Mesh.prototype.raycast.call(m, rc, hits)); if (hits.length) n++; }
    return n; }, id || null);

  // 1. with 3D
  { const { pg, ctx, errs } = await page();
    ok(await pg.evaluate('GLOK'), '3D is on at start');
    for (const ac of ['b737', 'b747', 'a380']) { await pg.evaluate(`setAc(${JSON.stringify(ac)})`); await pg.waitForTimeout(300);
      ok(await pg.evaluate(`Object.keys(PARTS).filter(partVisible).length`) === AIRLINER_VISIBLE[ac], `${ac}: visible parts unchanged (${AIRLINER_VISIBLE[ac]})`); }
    ok(await pg.evaluate('uiPartsCount()===Object.keys(PARTS).length'), 'Home part count: every part of the aircraft shown (all four here; the Cessna alone, 100: one_aircraft_test.js)');
    let gl0 = await pg.evaluate('window.__glN');
    await pg.evaluate('setAc("c172")'); await pg.waitForTimeout(1500);
    const s = await pg.evaluate(() => { const B = GL.dbg(), ids = Object.keys(PARTS).filter(k => k.startsWith('c7_'));
      return { key: B.key, n: ids.length, byId: ids.filter(k => (B.byId[k] || []).length > 0).length, vis: Object.keys(PARTS).filter(partVisible), gl: GLOK,
        hud: document.getElementById('hud').textContent, geo: GEO.c172, int: ids.filter(k => PARTS[k].int).length }; });
    ok(s.key === 'c172' && s.gl, 'setAc("c172") draws the Cessna with 3D on ' + JSON.stringify([s.key, s.gl]));
    ok(s.n === CNT.PARTS && s.byId === CNT.PARTS, `${CNT.PARTS} c7_* parts, each with meshes (${s.n} / ${s.byId})`);
    ok(s.vis.length === CNT.PARTS && s.vis.every(k => k.startsWith('c7_')), `the Cessna shows only its ${CNT.PARTS} parts (${s.vis.length})`);
    ok(!AIRLINER.test(s.hud) && /CESSNA 172S/.test(s.hud), 'HUD names the Cessna only: ' + s.hud);
    const geoNums = [s.geo.L, s.geo.span, s.geo.H].map(v => [v.toFixed(1), v.toFixed(2), String(Math.round(v))]).flat();
    const hudNums = (s.hud.match(/[\d.,]+/g) || []).map(t => t.replace(/,/g, '')).filter(t => /\d/.test(t) && t !== '172');
    ok(hudNums.every(t => !geoNums.includes(t)) && !/SPAN|LENGTH/.test(s.hud), 'HUD prints no model-box number: ' + JSON.stringify(hudNums));
    ok(await pg.evaluate('(()=>{ const t=document.getElementById("hud").textContent; return [c7Fact("engine.power"),c7Fact("weight.max_takeoff_landing")].every(f=>f&&t.includes(f)); })()'), 'HUD numbers are verified facts');
    // E5: the /c172/ viewer's look: the model's own materials (colour, roughness, metalness, glow), both faces, the glass opaque in its tint, the thin laid-on pieces with a polygon offset
    { const lk = await pg.evaluate(() => { const B = GL.dbg(), M = C7M.buildC172().materials, toLin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        const near = (m, h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b].every((v, i) => Math.abs(toLin(v) - m.color.toArray()[i]) < 2e-3); };
        const one = (id, mk) => B.mats.find(m => m.userData.id === id && m.userData.mk === mk), same = (m, q) => !!m && near(m, q.color.getHex()) && Math.abs(m.roughness - q.roughness) < 1e-6 && Math.abs(m.metalness - q.metalness) < 1e-6;
        const pairs = [['c7_fuselage', 'skin', 'paint'], ['c7_wing_skin', 'wing', 'paint'], ['c7_fuselage', 'stripe', 'stripe2'], ['c7_fuselage', 'acc', 'stripe'], ['c7_windshield', 'glass', 'glass'], ['c7_crankcase', 'c7metal', 'metal'], ['c7_main_wheel_tire', 'c7rubber', 'rubber']];
        const col = pairs.map(([id, mk, n]) => same(one(id, mk), M[n]));
        const S0 = S.livery; S.livery = 'gold'; GL.sync(); const gold = near(one('c7_fuselage', 'skin'), LIVERY.gold.skin) && near(one('c7_fuselage', 'stripe'), LIVERY.gold.stripe) && near(one('c7_fuselage', 'acc'), LIVERY.gold.acc);
        S.livery = S0; GL.sync(); const back = same(one('c7_fuselage', 'skin'), M.paint);
        return { col, gold, back, std: B.mats.every(m => m.type === 'MeshStandardMaterial'), side: B.mats.every(m => m.side === THREE.DoubleSide), glass: B.mats.filter(m => m.userData.mk === 'glass').every(m => m.opacity === 1 && !m.transparent),
          decal: B.mats.filter(m => m.polygonOffset).map(m => m.userData.id + '|' + m.userData.mk).sort().join(' '), off: B.mats.filter(m => m.polygonOffset).every(m => m.polygonOffsetFactor < 0 && m.polygonOffsetUnits < 0),
          glow: B.mats.filter(m => m.emissive.getHex()).map(m => m.userData.id).join(' ') }; });
      ok(lk.col.every(Boolean) && lk.std, 'E5: on the default livery the Cessna wears the /c172/ model\'s own paint, stripes, glass, metal and rubber (plain standard materials) ' + JSON.stringify(lk.col));
      ok(lk.gold && lk.back, 'E5: another livery still paints the Cessna\'s skin and stripes, and the default one gives the model\'s colours back');
      ok(lk.side && lk.glass, 'E5: both faces drawn (the inward-facing stripes and windows show) and the glass opaque in its own tint');
      ok(lk.decal === 'c7_cabin_door|c7dark c7_cowling_baffling|c7dark c7_door_window|glass c7_fuselage|acc c7_fuselage|c7dark c7_fuselage|stripe c7_rudder|acc c7_windshield|glass' && lk.off, 'E5: the stripes, windows, seams and inlets laid on the skin use a polygon offset: ' + lk.decal);
      ok([...new Set(lk.glow.split(' '))].sort().join(' ') === 'c7_beacon_lens c7_beacon_light c7_compass_lamp c7_courtesy_light c7_display_backlight c7_dome_light c7_g1000_displays_gi275 c7_landing_taxi_lights c7_map_light c7_mfd_screen c7_nav_light_lens c7_navigation_lights c7_pfd_screen c7_strobe_lights c7_tail_light c7_tail_light_lens', 'E5: the displays glow, as on /c172/, and so do the lights (tail light, beacon, landing lights, navigation lights, strobes, courtesy and dome lights, the compass lamp and the light behind the glass): ' + lk.glow); }
    // R031: the viewer's quality: three levels; «تلقائي» by default (high on a desktop, medium on a phone), stepping down on a device that
    // cannot keep up; a level picked by hand (#bQual in «المزيد») kept as picked in atlas-q3d; nothing drawn while nothing moves
    { const q0 = await pg.evaluate('GL.quality()');
      ok(q0.mode === 'auto' && q0.auto === 'high' && ['high', 'medium', 'low'].includes(q0.level), 'R031: «تلقائي» by default, starting at the high level on a desktop ' + JSON.stringify(q0));
      // the turning propeller (the Cessna's one ambient animation) is drawn at the low ambient rate; stopped, nothing moves and no frame is drawn
      const idle = await pg.evaluate(async () => { const w = (ms) => new Promise((ok) => setTimeout(ok, ms)); GL.setSpin(false); const c = GL.camState(); GL.setCam(c.theta, c.phi, c.r, c.t); await w(1500);
        const t0 = performance.now(), a0 = GL.info().frame; await w(2000); const amb = (GL.info().frame - a0) / ((performance.now() - t0) / 1000);
        const p = GL.getAnim('c7_propeller'); GL.setAnim('c7_propeller', 0, false); await w(1500);
        const f0 = GL.info().frame; await w(1500); const f1 = GL.info().frame; GL.kick(); await w(500); const f2 = GL.info().frame; GL.setAnim('c7_propeller', p.v, p.play); return { amb: +amb.toFixed(1), f: [f0, f1, f2], p }; });
      ok(idle.p.v > 0 && idle.amb > 0 && idle.amb <= 11.5, 'R031: the idle propeller is drawn at the low ambient rate (about 10 frames a second at most): ' + idle.amb);
      // what is bolted to the propeller (the painted blade tips, the spinner) turns with it, about the same axis, on the aircraft and in the lessons' scenes
      const turn = await pg.evaluate(() => { const B = GL.dbg(), of = (id) => (B.byId[id] || []).filter((m) => !m.userData.child), hub = of('c7_propeller')[0], v = new THREE.Vector3(), box = new THREE.Box3();
        const bad = Object.keys(B.byId).filter((id) => of(id).some((m) => m.userData.turn && (m.userData.turn !== 'c7_propeller' || Math.abs(m.rotation.z - hub.rotation.z) > 1e-6 || m.userData.P.some((x, i) => Math.abs(x - hub.userData.P[i]) > 1e-6))));
        const own = Object.keys(B.byId).filter((id) => of(id).some((m) => m.userData.turn)); hub.updateMatrixWorld(true); const reach = (m) => { m.updateMatrixWorld(true); const p = m.geometry.attributes.position, c = hub.getWorldPosition(new THREE.Vector3()); let best = null; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).sub(c); const r = Math.hypot(v.x, v.y); if (!best || r > best[0]) best = [r, Math.atan2(v.y, v.x)]; } return best; };
        const a = reach(of('c7_propeller').slice().sort((x, y) => reach(y)[0] - reach(x)[0])[0]), t = reach(of('c7_propeller_tip')[0]); let d = Math.abs(a[1] - t[1]) % Math.PI; d = Math.min(d, Math.PI - d); return { bad, own, z: hub.rotation.z, gap: d, r: [a[0], t[0]] }; });
      ok(!turn.bad.length && turn.own.includes('c7_propeller_tip') && turn.own.includes('c7_spinner') && Math.abs(turn.z) > 0.01 && turn.gap < 0.12 && turn.r[1] >= turn.r[0] - 0.02, 'the blade tips and the spinner turn with the propeller ' + JSON.stringify(turn));
      ok(idle.f[0] === idle.f[1] && idle.f[2] > idle.f[1], 'R031: with nothing moving no frame is drawn, and a change draws again ' + JSON.stringify(idle.f));
      const man = await pg.evaluate(async () => { const r = {}, sel = document.getElementById('bQual'), w = (ms) => new Promise((ok) => setTimeout(ok, ms)), cv = document.querySelector('#gl canvas');
        for (const v of ['low', 'medium', 'high', 'auto']) { sel.value = v; sel.dispatchEvent(new Event('change')); await w(600); let st = null; try { st = localStorage.getItem('atlas-q3d'); } catch (e) {}
          r[v] = { q: GL.quality(), st, pr: +(cv.width / cv.clientWidth).toFixed(2), sel: sel.value, f: GL.info().frame, gl: GLOK }; syncDock(); r[v].kept = sel.value; }
        return r; });
      const L = man.low.q, M = man.medium.q, Hq = man.high.q, A = man.auto.q;
      ok(L.mode === 'low' && L.level === 'low' && L.prMax <= 1 && L.map === 512 && !L.soft && man.low.st === 'low' && man.low.kept === 'low', 'R031: «منخفضة» by hand: pixel ratio up to 1, a 512 shadow map, kept ' + JSON.stringify(man.low));
      ok(M.level === 'medium' && M.prMax <= 1.5 && M.map === 1024 && !M.soft && man.medium.st === 'medium', 'R031: «متوسطة» by hand: up to 1.5, plain filtered shadows, a 1024 map ' + JSON.stringify(man.medium));
      ok(Hq.level === 'high' && Hq.prMax <= 2 && Hq.map === 2048 && Hq.soft && man.high.st === 'high', 'R031: «عالية» by hand: up to 2, soft shadows, a 2048 map ' + JSON.stringify(man.high));
      ok(A.mode === 'auto' && A.level === 'high' && man.auto.st === null && man.auto.kept === 'auto', 'R031: «تلقائي» again forgets the level picked by hand ' + JSON.stringify(man.auto));
      ok(Object.values(man).every((x) => x.gl && Math.abs(x.pr - x.q.pr) < 0.02), 'R031: 3D stays on at every level, and the canvas has the level\'s pixel ratio ' + JSON.stringify(Object.values(man).map((x) => [x.pr, x.q.pr])));
      // a device that cannot keep up (each frame held for 60 ms): «تلقائي» lowers the pixel ratio to 0.8, then steps down to medium and to low
      const slow = await pg.evaluate(async () => { const seen = []; let n = 0;
        await new Promise((ok) => { const f = () => { const t = performance.now(); while (performance.now() - t < 60); GL.kick(); const q = GL.quality(); if (seen[seen.length - 1] !== q.level) seen.push(q.level);
          if (++n < 160 && q.level !== 'low') requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
        const q = GL.quality(); GL.quality('auto'); return { seen, n, q, back: GL.quality() }; });
      ok(slow.seen.join() === 'high,medium,low' && slow.q.mode === 'auto' && slow.q.pr <= 0.8 + 1e-9 && slow.back.level === 'high', 'R031: on a slow device «تلقائي» goes down to 0.8, then to medium and low ' + JSON.stringify(slow));
      // the A380, 747 and 737 keep the old «تلقائي»: on the same slow device only the pixel ratio goes down (to 0.8), their level, soft
      // shadows and 2048 map never change by themselves; back on the Cessna, auto is at its own level again
      const slowA = await pg.evaluate(async () => { const w = (ms) => new Promise((ok) => setTimeout(ok, ms)); setAc('b737'); await w(800); const q0 = GL.quality(), seen = [q0.level]; let n = 0;
        await new Promise((ok) => { const f = () => { const t = performance.now(); while (performance.now() - t < 60); GL.kick(); const q = GL.quality(); if (seen[seen.length - 1] !== q.level) seen.push(q.level);
          if (++n < 70) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
        const q = GL.quality(); setAc('c172'); await w(1200); const c = GL.quality(); GL.quality('auto'); return { q0, seen, n, q, c }; });
      ok(slowA.q0.level === 'high' && slowA.seen.join() === 'high' && slowA.q.pr <= 0.8 + 1e-9 && slowA.q.map === 2048 && slowA.q.soft && slowA.c.level === 'high' && slowA.c.mode === 'auto',
        'R031: an airliner on the same slow device keeps the old «تلقائي»: only the pixel ratio goes down; its level, soft shadows and 2048 map stay ' + JSON.stringify(slowA));
      await pg.evaluate('GL.reset()'); await pg.waitForTimeout(600); }
    // a click on the model picks a Cessna part
    await pg.evaluate('GL.reset()'); await pg.waitForTimeout(900);
    ok(await pg.evaluate('GL.getEnv()+document.getElementById("bEnv").value') === 'lightlight' && !(await pg.evaluate('!!GL.ap()')), 'the parts page opens on the pale backdrop, and the hangar is not built before it is chosen');
    await pg.evaluate('GL.setEnv("hangar")'); await pg.waitForTimeout(600);
    ok(await hangarBlocks(pg) === 0, 'hangar view: no hangar mesh (crane, lights) between the camera and the Cessna');
    const pt = await pg.evaluate(() => { const p = GL.project('c7_fuselage'), r = document.getElementById('gl').getBoundingClientRect(); return p && p.ok ? { x: r.left + p.x, y: r.top + p.y } : null; });
    ok(!!pt, 'the fuselage is on screen');
    if (pt) { await pg.mouse.click(pt.x, pt.y); await pg.waitForTimeout(700); const sel = await pg.evaluate('S.sel'); ok(typeof sel === 'string' && sel.startsWith('c7_'), 'a click on the model picks a Cessna part: ' + sel); }
    // the card
    for (const id of ['c7_wing', 'c7_crankcase', 'c7_g1000_displays_gi275']) { await pg.evaluate(`select(${JSON.stringify(id)})`); await pg.waitForTimeout(500);
      const c = await pg.evaluate(() => ({ open: !document.getElementById('card').hidden, t: document.getElementById('card').innerText, fig: !!document.querySelector('#cFig img'), xray: S.xray }));
      ok(c.open && c.fig && !AIRLINER.test(c.t), `${id}: card opens with a drawing and names no airliner`);
      if (id === 'c7_wing') { await pg.waitForTimeout(1200); await pg.waitForFunction('!GL.camState().goalOn', null, { timeout: 15000 }).catch(() => {}); ok(await hangarBlocks(pg, 'c7_wing_skin') === 0, 'the focused wing: no hangar mesh between the camera and it'); }
      ok(c.xray === (id === 'c7_crankcase'), `${id}: X-ray ${c.xray ? 'on' : 'off'} by itself (internal parts only)`); }
    ok(await pg.evaluate('!document.getElementById("c7ArNote")'), 'Arabic Cessna card: no «Arabic only» note');
    { const t = await pg.evaluate('(document.querySelector("#uiCardMeta .c7grp")||{}).textContent'); ok(t === 'المجموعة M · الأجهزة والإلكترونيات والسلامة', 'Arabic group badge keeps its space and order: ' + t); }
    // X-ray shows the internal parts
    await pg.evaluate('clearSel(); S.xray=true; S.xrayAuto=false; syncDock(); GL.sync()'); await pg.waitForTimeout(400);
    const xr = await pg.evaluate(() => { const B = GL.dbg(); return Object.keys(PARTS).filter(k => k.startsWith('c7_') && PARTS[k].int && (B.byId[k] || []).some(m => m.visible && m.material.opacity >= 0.5)).length; });   // the engine group answers through its parts' meshes
    ok(xr === s.int && s.int >= 69, `X-ray shows the ${s.int} internal parts (${xr})`);
    // an inside part that is chosen can be seen from every side: everything round it fades, a tap on it is a tap on it, and all comes back with it
    { const op = () => pg.evaluate(() => { const B = GL.dbg(), f = (id) => { const L = (B.byId[id] || []).filter((m) => m.visible).map((m) => m.material.opacity); return L.length ? [Math.min(...L), Math.max(...L)] : null; }; return { pump: f('c7_oil_pump'), case: f('c7_crankcase'), skin: f('c7_fuselage'), elt: f('c7_elt') }; });
      await pg.evaluate('S.xray=false; syncDock(); select("c7_oil_pump")'); await pg.waitForTimeout(900); await pg.waitForFunction('!GL.camState().goalOn', null, { timeout: 15000 }).catch(() => {}); const a = await op();
      ok(a.pump && a.pump[0] >= 0.5 && a.case && a.case[1] < 0.5 && a.skin && a.skin[1] < 0.5 && !a.elt, 'an inside part chosen (oil pump): it is solid, the crankcase in front of it and the skin fade, what is far from it is not drawn ' + JSON.stringify(a));
      const at = await pg.evaluate(() => { scrollTo(0, 0); const p = GL.project('c7_oil_pump'), r = document.getElementById('gl').getBoundingClientRect(), x = r.left + p.x, y = r.top + p.y, e = document.elementFromPoint(x, y); return { ok: p.ok, x: Math.round(x), y: Math.round(y), on: e && e.tagName }; });
      ok(at.ok && at.on === 'CANVAS', 'the chosen oil pump is on screen, clear of the card ' + JSON.stringify(at)); if (at.ok) { await pg.mouse.click(at.x, at.y); await pg.waitForTimeout(400); const k = await pg.evaluate('S.sel'); ok(k === 'c7_oil_pump', 'a tap on it through the faded parts keeps it chosen: ' + k); }
      await pg.evaluate('clearSel(); S.xray=true; S.xrayAuto=false; syncDock(); GL.sync()'); await pg.waitForTimeout(400); const z = await op();
      ok(z.case && z.case[0] >= 0.5 && z.elt && z.elt[0] >= 0.5, 'nothing chosen: the inside parts are solid again ' + JSON.stringify(z)); }
    // a part with two pieces or more (left and right, four grips): its name stands on the piece the camera went to, whole, inside the picture
    await pg.evaluate('S.xray=false; syncDock()');
    for (const id of ['c7_control_wheel_grip', 'c7_nav_light_lens']) { await pg.evaluate((k) => select(k), id); await pg.waitForTimeout(500); await pg.waitForFunction('!GL.camState().goalOn', null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(150);
      const t = await pg.evaluate((k) => { const g = document.getElementById('gl').getBoundingClientRect(), e = document.getElementById('tag'), r = () => { const q = e.getBoundingClientRect(); return [q.left - g.left, q.right - g.left, q.top - g.top].map(Math.round); }, P = GL.projectPoint(GL.dbg().c7Near[k][0]), o = { hidden: e.hidden, r: r(), p: [P.x, P.y].map(Math.round), W: Math.round(g.width) };
        const f = GL.projectPoint; try { o.edge = [3, g.width - 3].map((x) => { GL.projectPoint = () => ({ x, y: 120, ok: true }); updateTag(); return r(); }); GL.projectPoint = () => ({ x: -40, y: 120, ok: true }); updateTag(); o.off = e.hidden; } finally { GL.projectPoint = f; updateTag(); } return o; }, id);
      ok(!t.hidden && Math.abs((t.r[0] + t.r[1]) / 2 - t.p[0]) <= 3 && t.edge.every((r) => r[0] >= 0 && r[1] <= t.W) && t.off, `the name of ${id} stands on the piece in view, whole even at the edge, and goes away with it ` + JSON.stringify(t)); }
    // the same part taken out, spread apart, or in the engine lab: its name and the camera go where the piece is drawn now; the left one of a pair goes out to the left
    { const rest = async () => { await pg.waitForTimeout(700); await pg.waitForFunction('!GL.camState().goalOn', null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(300); };
      const at = () => pg.evaluate(() => { const B = GL.dbg(), n = B.c7Near[S.sel], g = document.getElementById('gl').getBoundingClientRect(), q = document.getElementById('tag').getBoundingClientRect(), c = [], v = new THREE.Vector3(); B.root.updateMatrixWorld(true);
        (B.byId[S.sel] || []).forEach((m) => { m.geometry.computeBoundingBox(); m.geometry.boundingBox.getCenter(v).applyMatrix4(m.matrixWorld); const P = GL.projectPoint(v); c.push({ x: +v.x.toFixed(2), px: Math.round(P.x) }); });
        const now = B.c7At(S.sel), P = now && GL.projectPoint(now); return { hidden: document.getElementById('tag').hidden, tag: Math.round((q.left + q.right) / 2 - g.left), p: P && [P.x, P.y].map(Math.round), gone: now && +now.distanceTo(n[0]).toFixed(2), W: Math.round(g.width), H: Math.round(g.height), c }; });
      const on = (t) => !t.hidden && t.p && Math.abs(t.tag - t.p[0]) <= 3 && t.p[0] > 0 && t.p[0] < t.W && t.p[1] > 0 && t.p[1] < t.H;
      await pg.evaluate('select("c7_hub_cap")'); await rest(); const i = await at(); await pg.evaluate('document.getElementById("cPull").click()'); await rest(); const o = await at(), X = (t, s) => t.c.map((q) => q.x).find((x) => x * s > 0);
      ok(on(o) && o.gone > 0.3 && X(o, 1) > X(i, 1) + 0.3 && X(o, -1) < X(i, -1) - 0.3, 'the hub cap taken out: its name goes with it, the right one comes off to the right and the left one to the left ' + JSON.stringify({ i, o })); await pg.evaluate('document.getElementById("cPull").click()'); await rest();
      // chosen once with the X-ray off (the part is drawn only by the sync after it): the camera goes close to it at the first tap; taken out, it stays in the picture, and put back too
      { const far = [], out = []; for (const id of ['c7_strobe_flash_tube', 'c7_piston_pin', 'c7_wheel_bearing', 'c7_pitot_mast', 'c7_propeller_hub', 'c7_aileron_skin', 'c7_rudder_hinge']) { await pg.evaluate((k) => { clearSel(); S.xray = false; S.xrayAuto = false; syncDock(); GL.sync(); GL.reset(); }, id); await rest(); await pg.evaluate((k) => select(k), id); await rest(); await rest();
          const c = await pg.evaluate(() => { const q = GL.camState(), n = GL.dbg().c7Near[S.sel]; return { d: +Math.hypot(q.t[0] - n[0].x, q.t[1] - n[0].y, q.t[2] - n[0].z).toFixed(2), r: +q.r.toFixed(2), want: +Math.max(0.5, n[1] * 2.6).toFixed(2) }; }); if (c.d > 0.05 || Math.abs(c.r - c.want) > 0.15) far.push(id + ' ' + JSON.stringify(c));
          for (const w of ['out', 'back']) { await pg.evaluate('document.getElementById("cPull").click()'); await rest(); await rest(); const t = await at(); if (!on(t) || (w === 'out') !== (t.gone > 0.3)) out.push(id + ' ' + w + ' ' + JSON.stringify(t)); } }
        ok(!far.length, 'an inside part chosen for the first time: the camera is close to it at once ' + far.join(' ')); ok(!out.length, 'taken out and put back, a small part stays in the picture with its name ' + out.join(' ')); }
      // the ways out, read from the pieces: every piece goes to its own side with what it is mounted on, and the two cylinders of one side go the same way
      { const r = await pg.evaluate(() => { const B = GL.dbg(), L = B.c.L, v = new THREE.Vector3(), o = {}, p = (id) => (B.byId['c7_' + id] || []).map((m) => { m.geometry.computeBoundingBox(); m.geometry.boundingBox.getCenter(v).applyMatrix4(m.matrixWorld); const u = m.userData, g = u.pg.find((q) => q[0] === u.id); return { x: +v.x.toFixed(2), z: +v.z.toFixed(2), ex: +((u.mirror ? -1 : 1) * u.dir[0] * L).toFixed(2), ey: +(u.dir[1] * L).toFixed(2), pull: +g[1].toFixed(3), py: +g[2].toFixed(3) }; });
          for (const id of ['door_window', 'cabin_door', 'window_hinge', 'wing_strut', 'strut_tube', 'refuel_step', 'compression_ring', 'rod_bolt', 'pitot_line', 'pitot_static', 'fuel_tank', 'fuel_quantity_sender', 'heat_shroud', 'aileron', 'wingtip']) o[id] = p(id); return o; });
        const bad = [], S0 = (id, f) => { const q = r[id].filter(f); if (!q.length) bad.push(id + ': no such piece'); return q; };
        for (const id of ['door_window', 'cabin_door', 'window_hinge', 'wing_strut', 'strut_tube', 'refuel_step', 'fuel_tank', 'fuel_quantity_sender', 'compression_ring']) for (const s of [1, -1]) if (S0(id, (q) => q.x * s > 0.05).some((q) => q.ex * s < 0.1)) bad.push(id + ' side ' + s + ' ' + JSON.stringify(r[id]));
        for (const id of ['cabin_door', 'door_window', 'aileron', 'wingtip', 'compression_ring']) for (const s of [1, -1]) if (S0(id, (q) => q.x * s > 0.05).some((q) => q.pull * s <= 0)) bad.push(id + ' taken out, side ' + s + ' ' + JSON.stringify(r[id]));
        if (new Set(r.pitot_line.map((q) => q.pull + ',' + q.py)).size !== 1 || new Set(r.pitot_line.filter((q) => q.x < -0.7).map((q) => q.ex + ',' + q.ey)).size !== 1) bad.push('pitot_line is torn in two ' + JSON.stringify(r.pitot_line)); const w = r.pitot_static.filter((q) => q.x < -1)[0], y = r.pitot_line.filter((q) => q.x < -1)[0]; if (!w || !y || Math.abs(w.ex - y.ex) > 0.3) bad.push('the pitot line does not go with the pitot ' + JSON.stringify([w, y]));
        if (!(r.heat_shroud.some((q) => q.ey > 0.05) && r.heat_shroud.some((q) => q.ey < -0.05))) bad.push('heat_shroud ' + JSON.stringify(r.heat_shroud));
        ok(!bad.length, 'explode and take out: each piece goes to its own side with what it is mounted on ' + bad.join(' | ')); }
      // every part, against the model: the point its camera and name hang on lies on it as it rests (the hinged ones too), and it is taken out the way /c172/ takes it out (its own offset; up when it has none), the left copy mirrored
      { const r = await pg.evaluate(() => { clearSel(); S.xray = false; syncDock(); GL.sync(); GL.pose(); const B = GL.dbg(), M = C7M.buildC172(), V = (a) => new THREE.Vector3(...a), far = [], way = []; let n = 0, k = 0; B.root.updateMatrixWorld(true);
          for (const id in B.c7Near) { n++; const d = B.c7At(id, true).distanceTo(B.c7Near[id][0]); if (d > (/^c7_(propeller|spinner)_/.test(id) ? 1.2 : 0.02)) far.push(id + ' ' + d.toFixed(2)); }   // what turns with the propeller is anywhere on its circle
          for (const id in M.parts) { const x = M.parts[id].userData.explode, w = x && Math.hypot(...x) > 1e-2 ? V([x[2], x[1], -x[0]]).normalize() : V([0, 1, 0]), l = V([-w.x, w.y, w.z]), P = (B.byId['c7_' + id] || []).filter((m) => m.userData.id === 'c7_' + id); if (!P.length) continue; k++;
            const d = P.map((m) => V(m.userData.pg.find((q) => q[0] === 'c7_' + id).slice(1)).normalize()); if (!d.some((q) => q.angleTo(w) < 0.02 || q.angleTo(l) < 0.02)) way.push(id + ' ' + d[0].toArray().map((q) => q.toFixed(2))); }
          return { n, k, far, way }; });
        ok(r.n > 450 && !r.far.length, `the camera and the name of each of the ${r.n} small parts stand at the part ` + r.far.slice(0, 8).join('; ')); ok(r.k > 600 && !r.way.length, `each of the ${r.k} parts is taken out the way the viewer page takes it out ` + r.way.slice(0, 8).join('; ')); }
      // spread apart with a small part chosen, and put together again: the camera goes with it
      { const out = []; for (const id of ['c7_door_hinge', 'c7_oil_filter_element']) { await pg.evaluate((k) => select(k), id); await rest(); for (const w of ['apart', 'together']) { await pg.evaluate('document.getElementById("bExplode").click()'); await pg.waitForFunction('S.ex === S.exT', null, { timeout: 120000 }); await rest(); const t = await at(); if (!on(t) || (w === 'apart') !== (t.gone > 0.1)) out.push(id + ' ' + w + ' ' + JSON.stringify(t)); } }
        ok(!out.length, 'explode with a small part chosen: it stays in the picture with its name, there and back ' + out.join(' ')); }
      // a lesson's link shows every part it names, the inside ones too when it starts with an outer one, and where they went to when it spreads the aircraft apart
      // (with the page's motion, with reduced motion, and opened from the engine lab)
      { const out = []; for (const [id, how] of [...['E185', 'E225', 'E062', 'E003'].map((q) => [q, '']), ...['E185', 'E186', 'E210', 'E225', 'E064', 'E249', 'E062', 'E090', 'E039', 'E072', 'E089'].map((q) => [q, 'reduced']), ['E132', 'lab'], ['E284', 'lab']]) { await pg.emulateMedia({ reducedMotion: how === 'reduced' ? 'reduce' : 'no-preference' }); const ps = JSON.parse(fs.readFileSync(path.join(__dirname, `../content/c172/lessons/engineer/${id}.json`), 'utf8')).body.concat([]).flatMap(function f(o) { return o && typeof o === 'object' ? (o.type === 'show3d' && o.parts ? [[o.parts, o.mode]] : Object.values(o).flatMap(f)) : []; })[0]; if (!ps) { out.push(id + ': no link'); continue; } const [names, mode] = ps; if (how === 'lab') { await pg.evaluate('clearSel(); c7xLab(true)'); await pg.waitForTimeout(900); }
          await pg.evaluate((q) => { clearSel(); if (S.exT > 0.5) { S.exT = S.ex = 0; syncDock(); } S.xray = S.xrayAuto = false; if (!C7X.lab) { GL.sync(); GL.reset(); } c7ShowParts(q[0], q[1]); }, ps); await pg.waitForTimeout(800); await pg.waitForFunction('S.ex === S.exT', null, { timeout: 120000 }); await rest();
          const t = await pg.evaluate((q) => { const B = GL.dbg(), g = document.getElementById('gl').getBoundingClientRect(), v = new THREE.Vector3(); B.root.updateMatrixWorld(true); return q.filter((k) => !(partGrp('c7_' + k) || ['c7_' + k]).flatMap((i) => B.byId[i] || []).some((m) => { if (!m.visible) return false; m.geometry.computeBoundingBox(); m.geometry.boundingBox.getCenter(v).applyMatrix4(m.matrixWorld); const P = GL.projectPoint(v); return P.x > 0 && P.x < g.width && P.y > 0 && P.y < g.height; })); }, names); if (t.length) out.push(id + ' ' + mode + ' ' + how + ', not in the picture: ' + t.join(',')); }
        await pg.emulateMedia({ reducedMotion: 'no-preference' }); ok(!out.length, 'a lesson link: every part it names is drawn and in the picture ' + out.join(' | '));
        const c = await pg.evaluate(async () => { const o = {}, w = (n) => new Promise((k) => setTimeout(k, n)); clearSel(); S.xray = S.xrayAuto = false; S.exT = S.ex = 0; syncDock(); GL.sync(); c7xCut(true); await w(400); c7ShowParts(['wing', 'oil_pump'], 'focus'); await w(400); o.cut = [C7X.cut, S.xray]; c7xCut(false); c7ShowParts(['wing', 'oil_pump'], 'focus'); o.after = S.xray; clearSel(); o.list = S.c7With; return o; });
        ok(c.cut[0] && !c.cut[1] && c.after && c.list === null, 'a link that names an inside part: the X-ray view opens, but not over the cutaway; its list ends with the card ' + JSON.stringify(c)); await pg.evaluate('clearSel(); S.xray = S.xrayAuto = false; S.exT = S.ex = 0; syncDock(); GL.sync(); GL.reset()'); await rest(); }
      await pg.evaluate('clearSel(); c7xLab(true)'); await pg.waitForTimeout(600); const bad = []; for (const id of ['c7_piston_pin', 'c7_rocker_arm', 'c7_exhaust_valve']) { await pg.evaluate((k) => select(k), id); await rest(); const t = await at(); if (!on(t) || t.gone < 1) bad.push(id + ' ' + JSON.stringify(t)); }
      ok(!bad.length, 'the engine lab: a small part chosen there is in the picture with its name on it ' + bad.join(' ')); await pg.evaluate('select("c7_hub_cap")'); await rest(); const h = await at();
      ok(await pg.evaluate('!C7X.lab') && on(h), 'a part outside the engine closes the lab, and is in the picture ' + JSON.stringify(h)); await pg.evaluate('c7xLab(false)'); await pg.waitForTimeout(600); }
    await pg.evaluate('clearSel(); S.xray=false; syncDock(); GL.sync()');
    // the pieces move in the viewer's own frame: once the explode (S.ex, eased per page frame) reaches its end, wait for two drawn frames (a slow frame, e.g. while
    // shaders recompile, can take longer than a fixed wait)
    const settle = () => pg.evaluate(() => new Promise((ok) => { GL.kick(); const f0 = GL.info().frame, t0 = performance.now();
      const w = () => (GL.info().frame >= f0 + 2 || performance.now() - t0 > 30000 ? ok() : setTimeout(w, 50)); w(); }));
    // explode moves the parts (the engine parts too)
    const pos = () => pg.evaluate(() => { const B = GL.dbg(), o = {}; ['c7_propeller', 'c7_crankcase', 'c7_wing_skin', 'c7_main_wheel_tire'].forEach(k => { const m = B.byId[k][0]; m.updateMatrixWorld(true); const v = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld); o[k] = [v.x, v.y, v.z]; }); return o; });
    const p0 = await pos(); await pg.evaluate('document.getElementById("bExplode").click()'); await pg.waitForTimeout(1800); const p1 = await pos();
    const moved = Object.keys(p0).filter(k => Math.hypot(p1[k][0] - p0[k][0], p1[k][1] - p0[k][1], p1[k][2] - p0[k][2]) > 0.2);
    ok(moved.length === 4, 'explode moves the propeller, the engine, the wing and the wheels: ' + moved.join(' '));
    await pg.evaluate('document.getElementById("bExplode").click()'); await pg.waitForTimeout(1200);
    // (R057, 186j) the explode is composed, not a push from the centre. In the studio (no hangar lift): the fuselage keeps its place, each
    // wing half goes out to its own side, the engine forward with the propeller further ahead, the wheels down, the tail back
    { const cx = () => pg.evaluate(() => { const B = GL.dbg(), o = {}; B.root.updateMatrixWorld(true); const at = (m) => new THREE.Vector3().setFromMatrixPosition(m.matrixWorld).toArray();
        B.byId.c7_wing_skin.forEach(m => { m.geometry.computeBoundingBox(); o[m.geometry.boundingBox.min.x + m.geometry.boundingBox.max.x > 0 ? 'wingR' : 'wingL'] = at(m); });
        ['c7_fuselage', 'c7_crankcase', 'c7_propeller', 'c7_main_wheel_tire', 'c7_nose_wheel_tire', 'c7_horizontal_stabilizer'].forEach(k => { o[k] = at(B.byId[k][0]); }); return o; });
      await pg.evaluate('GL.setEnv("studio")'); await pg.waitForFunction('S.exT===0&&S.ex===0', null, { timeout: 90000 }); await settle(); const a = await cx();   // the explode above closed all the way first
      await pg.evaluate('document.getElementById("bExplode").click()'); await pg.waitForFunction('S.ex===S.exT', null, { timeout: 90000 }); await settle(); const z = await cx();
      const d = {}; Object.keys(a).forEach(k => { d[k] = z[k].map((v, i) => v - a[k][i]); }); const big = (v, i) => Math.abs(v[i]) > 3 * Math.max(...v.filter((_, j) => j !== i).map(Math.abs));
      const r = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.map(x => +x.toFixed(2))]));
      ok(Math.hypot(...d.c7_fuselage) < 1e-6, 'R057: the fuselage keeps its place in the explode');
      ok(d.wingR[0] > 1 && d.wingL[0] < -1 && big(d.wingR, 0) && big(d.wingL, 0), 'R057: each wing half goes out to its own side ' + JSON.stringify([r.wingR, r.wingL]));
      ok(d.c7_crankcase[2] < -0.8 && big(d.c7_crankcase, 2) && d.c7_propeller[2] < d.c7_crankcase[2] - 0.5, 'R057: the engine goes forward, the propeller further ahead ' + JSON.stringify([r.c7_crankcase, r.c7_propeller]));
      ok(d.c7_main_wheel_tire[1] < -0.5 && big(d.c7_main_wheel_tire, 1) && d.c7_nose_wheel_tire[1] < -0.5, 'R057: the wheels go down ' + JSON.stringify([r.c7_main_wheel_tire, r.c7_nose_wheel_tire]));
      ok(d.c7_horizontal_stabilizer[2] > 0.3 && big(d.c7_horizontal_stabilizer, 2), 'R057: the tail goes back ' + JSON.stringify(r.c7_horizontal_stabilizer));
      await pg.evaluate('document.getElementById("bExplode").click()'); await pg.waitForFunction('S.ex===S.exT', null, { timeout: 90000 }); await settle(); const b = await cx();
      ok(Object.keys(a).every(k => a[k].every((v, i) => Math.abs(v - b[k][i]) < 1e-6)), 'R057: closing the explode puts every piece back');
      await pg.evaluate('GL.setEnv("hangar")'); await pg.waitForTimeout(300); }
    // «فكّ القطعة» moves what it names: every Cessna part offering it has meshes that answer for it (a group answers through its
    // parts), and pulling the wing, the engine, the trim tab and a crankcase moves a visible mesh of it by more than 0.1 m
    const pullable = await pg.evaluate(() => { const B = GL.dbg(); return C7_IDS.filter(id => !PARTS[id].parent && !(B.byId[id] || []).some(m => (m.userData.pg || []).some(q => q[0] === id && Math.hypot(q[1], q[2], q[3]) > 0))); });
    ok(pullable.length === 0, 'every Cessna part with «فكّ القطعة» has a mesh it moves: ' + pullable.join(' '));
    for (const id of ['c7_wing', 'c7_engine_io360', 'c7_elevator_trim_tab', 'c7_crankcase']) {
      await pg.evaluate(`clearSel(); select(${JSON.stringify(id)})`); await pg.waitForTimeout(900);
      const at = () => pg.evaluate((id) => { const B = GL.dbg(); return (B.byId[id] || []).filter(m => { for (let q = m; q; q = q.parent) if (!q.visible) return false; return true; }).map(m => { m.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(m.matrixWorld).toArray(); }); }, id);
      const vis = await pg.evaluate('!document.getElementById("cPull").hidden'); const a = await at();
      await pg.evaluate('document.getElementById("cPull").click()'); await pg.waitForTimeout(1500); const z = await at();
      const mv = a.length && z.length === a.length ? Math.max(...a.map((p, i) => Math.hypot(z[i][0] - p[0], z[i][1] - p[1], z[i][2] - p[2]))) : 0;
      ok(vis && mv > 0.1, `${id}: «فكّ القطعة» moves a visible mesh ${mv.toFixed(2)} m (${a.length} meshes)`);
      await pg.evaluate('document.getElementById("cPull").click()'); await pg.waitForTimeout(300); }
    await pg.evaluate('clearSel(); S.xray=false; syncDock(); GL.sync()'); await pg.waitForTimeout(300);
    // the hinged surfaces turn about their own hinge (the left aileron the other way)
    await pg.evaluate('GL.setAnim("c7_aileron", 1, false); GL.kick()'); await pg.waitForTimeout(400);
    const q = await pg.evaluate(() => { const B = GL.dbg(); return B.byId.c7_aileron.map(m => ({ mir: m.userData.mirror, x: +m.quaternion.x.toFixed(3) })); });
    ok(q.length === 2 && q[0].x !== 0 && Math.sign(q[0].x) === -Math.sign(q[1].x) && q[0].mir !== q[1].mir, 'the ailerons turn opposite ways about the lateral axis (one up, one down) ' + JSON.stringify(q));
    await pg.evaluate('GL.setAnim("c7_aileron", ANIM.c7_aileron.v0, false)');
    // the Cessna's own library groups, part of the day and the offline AI index
    const ui = await pg.evaluate(() => ({ grp: uiGrpList().length, ids: uiGrpList().every(g => g.id.startsWith('c7')), pod: uiPartOfDay(), hits: ailSearch('الجنيح').filter(x => x[1].k === 'part').slice(0, 5).map(x => x[1].id) }));
    ok(ui.grp === CNT.GROUPS && ui.ids, `the library browses the ${CNT.GROUPS} Cessna groups`);
    // the offline AI never cites or links a Cessna lesson this copy does not show (production: every one is a draft, «قيد المراجعة»)
    { const ai = await pg.evaluate(() => { const a = aiLocalAnswer('شهادة النوع وتسلسل طرازات 172'); return { hid: c7lHidden().length, idx: AIL.docs.filter((d) => d.k === 'lesson' && /^c7/.test(String(d.id))).length, links: (a.links || []).map((l) => l.go).filter((g) => /^lesson:c7/.test(g)), text: /سيسنا 172: مسار/.test(a.text || '') }; });
      ok(ai.hid === CNT.LESSONS && !ai.idx && !ai.links.length && !ai.text, 'the offline AI index on the Cessna leaves out the lessons this copy does not show ' + JSON.stringify(ai)); }
    { const lib = await pg.evaluate(() => { const r = {}, ac0 = S.ac; for (const ac of ['c172', 'a380']) { setAc(ac); for (const here of [true, false]) { UIP.here = here; UIP.mode = 'browse'; renderTab();
        const tot = +document.querySelector('#uiPB .uiHd em').textContent, sum = [...document.querySelectorAll('#uiPB .uiGh em')].reduce((s, e) => s + +e.textContent, 0); r[ac + (here ? ' here' : ' all')] = [tot, sum]; } }
        UIP.here = true; UIP.mode = 'home'; setAc(ac0); renderTab(); return r; });
      ok(Object.values(lib).every(([t, s]) => t === s && t > 0), 'browse total equals what its groups list, with «على هذه الطائرة» on and off: ' + JSON.stringify(lib)); }
    { const c = await pg.evaluate(() => { UIP.sys = 'ctrl'; const ids = uiIndex().list.filter(r => r.id.startsWith('c7_') && uiPass(r)).map(r => r.id); UIP.sys = ''; return { ids, wrong: C7_IDS.filter(id => (/(^|\/|\s)27($|\/)/.test(PARTS[id].ata) || (PARTS[id].c7g === 'II' && PARTS[id].ata === 'ATA 20')) !== (PARTS[id].sys === 'ctrl')) }; });   // group II, the control linkage: its pins and nuts are standard hardware (ATA 20)
      ok(['c7_elevator', 'c7_rudder', 'c7_elevator_trim_tab', 'c7_control_lock', 'c7_aileron'].every(id => c.ids.includes(id)) && c.wrong.length === 0, 'the flight-controls filter lists every ATA 27 Cessna part (elevator, rudder, trim tab too): ' + JSON.stringify(c.wrong)); }
    // the detailed card never writes out a fact that is not verified (AMENDMENTS B1): «قيد التحقق» in its place, verified ones as they are
    { const h = await pg.evaluate(() => { const held = (k) => ({ ...C7D.facts[k], status: 'needs_review' }), F = { 'engine.power': C7D.facts['engine.power'], 'elt.freq_406': held('elt.freq_406'), 'com.emergency_vhf': held('com.emergency_vhf') };   // held here by the test, whatever their state is today
        const d = document.createElement('div'); d.innerHTML = c7CardHTML({ status: 'published', description_ar: 'القدرة {{fact:engine.power}} والتردد {{fact:elt.freq_406}}', inspection_ar: ['استمع على {{fact:com.emergency_vhf}}'] }, F, 'fetch');
        return { st: [F['engine.power'].status, F['elt.freq_406'].status, F['com.emergency_vhf'].status], t: d.textContent }; });
      ok(h.st.join() === 'verified,needs_review,needs_review' && h.t.includes('180 BHP') && !/406|121\.5/.test(h.t) && (h.t.match(/قيد التحقق/g) || []).length === 2, 'the fetched card writes verified facts only, «قيد التحقق» for the others ' + JSON.stringify(h.t)); }
    // a part too small to see in its card thumbnail (the trim tab, the fuel drains) is ringed there; a large one (the wing) is not
    { const t = await pg.evaluate(() => { const svg = (id) => decodeURIComponent(partThumb('c172', id, bestView('c172', id)).split(',').slice(1).join(','));
        const ring = (id) => (svg(id).match(/<circle class="mk" cx="([\d.]+)" cy="([\d.]+)"/) || []).slice(1).map(Number);
        const V = c7View(bestView('c172', 'c7_elevator_trim_tab')), n = V.rows.find(q => q[0] === 'elevator_trim_tab').slice(2).join(' ').split(/[ ,]/).map(Number);
        const drain = c7View(bestView('c172', 'c7_fuel_sampler_drain')).rows.find(q => q[0] === 'fuel_sampler_drain').length - 2;
        return { tab: ring('c7_elevator_trim_tab'), wing: ring('c7_wing').length, drain: [drain, (svg('c7_fuel_sampler_drain').match(/<circle class="mk"/g) || []).length], tx: [Math.min(...n.filter((v, i) => !(i % 2))), Math.max(...n.filter((v, i) => !(i % 2)))], ty: [Math.min(...n.filter((v, i) => i % 2)), Math.max(...n.filter((v, i) => i % 2))] }; });
      ok(t.tab.length === 2 && t.tab[0] >= t.tx[0] && t.tab[0] <= t.tx[1] && t.tab[1] >= t.ty[0] && t.tab[1] <= t.ty[1] && t.wing === 0 && t.drain[0] > 0 && t.drain[0] === t.drain[1], 'the trim-tab thumbnail rings the tab at its own place, the drains are ringed one by one, the wing thumbnail has no ring ' + JSON.stringify(t)); }
    // a row whose Arabic name ends in Latin text (the engine «… IO-360-L2A») keeps its flags whole after the name: the name is isolated
    { const f = await pg.evaluate(() => { const ix = uiIndex(), on = C7_IDS.filter(id => /172 فقط/.test(uiRow(ix.by[id], null))).length; setAc('a380'); const off = /172 فقط/.test(uiRow(uiIndex().by.c7_wing, null)), air = Object.keys(PARTS).filter(k => PARTS[k].only === 'a380' && partVisible(k)).slice(0, 1).map(k => /A380 فقط/.test(uiRow(uiIndex().by[k], null))); setAc('c172'); return { on, off, air }; });
      ok(f.on === 0 && f.off && f.air.every(Boolean), 'the «172 فقط» flag is left out on the Cessna, kept for a Cessna part seen from an airliner, and an airliner-only flag stays: ' + JSON.stringify(f)); }
    ok(await pg.evaluate(() => { const ix = uiIndex(), h = uiRow(ix.by.c7_engine_io360, null), d = document.createElement('div'); d.innerHTML = h; const b = d.querySelector('.uiRt b > bdi'); return !!b && /IO-360-L2A$/.test(b.textContent); }), 'library row: the part name sits in its own <bdi>');
    ok(String(ui.pod).startsWith('c7_'), 'part of the day is a Cessna part: ' + ui.pod);
    ok(ui.hits.length > 0 && ui.hits.every(h => h.startsWith('c7_')), 'the offline index on the Cessna finds Cessna parts only: ' + ui.hits.join(' '));
    { const ai = await pg.evaluate('[ailDocText({k:"part",id:"c7_wing"},{}), document.getElementById("c7Det")&&C7C_TXT.rev[0]]');   // this build publishes no card: the card and the AI both say «قيد المراجعة»
      ok(ai[0].includes(ai[1]) && !/للمشتركين/.test(ai[0]), 'the offline AI names the card\'s own state (under review here): ' + JSON.stringify(ai[0].split('\n').slice(-1)[0].slice(0, 50))); }
    // every tab and every dock control keeps 3D on
    const tabs = await pg.evaluate('[...new Set([...document.querySelectorAll("[data-tab]")].map(e=>e.dataset.tab))]');
    for (const t of tabs) { if (t === 'fly') continue; await pg.evaluate(`setTab(${JSON.stringify(t)})`); await pg.waitForTimeout(300);
      ok(await pg.evaluate(`GLOK&&S.tab===${JSON.stringify(t)}&&S.ac==="c172"`), `tab ${t} on the Cessna: 3D still on`); }
    await pg.evaluate('setTab("spec")'); await pg.waitForTimeout(200);
    const spec = await pg.evaluate('document.getElementById("tp").innerText'); ok(/IO-360/.test(spec) && !AIRLINER.test(spec), 'specs are the Cessna\'s, with no airliner name');
    // every value and source sits in a <bdi>, so "180 BHP", "−1.52 g" and the manual's title read in their own order inside the RTL table
    const sp = await pg.evaluate(() => [...document.querySelectorAll('table.spec tbody tr')].map(tr => { const v = tr.children[2], s = tr.children[3], b = v.querySelector('bdi'), tn = b && b.firstChild, t = v.textContent;
      let order = true; if (tn && tn.nodeType === 3 && /^[\d−-]/.test(t) && /[A-Za-z]$/.test(t)) { const r = document.createRange(); r.setStart(tn, 0); r.setEnd(tn, 1); const a = r.getBoundingClientRect().left; r.setStart(tn, t.length - 1); r.setEnd(tn, t.length); order = a < r.getBoundingClientRect().left; }
      return { t, bdi: !!b && b.textContent === t && !!s.querySelector('bdi'), order }; }));
    ok(sp.length > 10 && sp.every(r => r.bdi), 'spec tab: every value and source cell is isolated in <bdi>');
    ok(sp.every(r => r.order), 'spec tab: Latin-unit values are drawn number first: ' + JSON.stringify(sp.filter(r => !r.order).map(r => r.t)));
    await pg.evaluate('setTab("mat")'); await pg.waitForTimeout(200); ok(/لا توجد بيانات مواد/.test(await pg.evaluate('document.getElementById("tp").innerText')), 'materials tab says there is no data yet');
    // the Cockpit tab: the Cessna's own cockpit (186k) in a shadow root, never the A380 panel; explore free; a free student's quiz is
    // locked (section 1); its button under the cockpit opens the displays on the model
    await pg.evaluate('setTab("ckpt")'); await pg.waitForTimeout(600);
    const ck = await pg.evaluate(() => { const h = document.querySelector('#tp .ck7host'), sr = h && h.shadowRoot; return { sr: !!sr, hs: sr ? sr.querySelectorAll('.hs').length : 0, airliner: !!document.querySelector('#tp .ck'), note: !!document.querySelector('#tp .c7note'),
      ltr: !!sr && (sr.querySelector('.ck-svgwrap') || {}).getAttribute?.('dir') === 'ltr', theme: sr ? sr.querySelector('.cockpit-app').getAttribute('data-theme') : '', app: uiThemeNow() }; });
    ok(ck.sr && ck.hs >= 60 && !ck.airliner && !ck.note && ck.ltr, `cockpit tab: the Cessna cockpit (${ck.hs} hotspots, panel ltr), never the A380 panel`);
    ok(ck.theme === ck.app, `cockpit tab: the cockpit follows the app's theme (${ck.theme} / ${ck.app})`);
    // the trademark line under it: every Latin run in a <bdi>, and «Ltd.» keeps its period on its own right side (not left of «Garmin»)
    const ft = await pg.evaluate(() => { const p = document.querySelector('#tp .ck7foot .ckfoot'), bs = [...p.querySelectorAll('bdi')], w = bs.find((x) => /Ltd\.$/.test(x.textContent)); let order = false;
      if (w) { const t = w.firstChild, r = document.createRange(); r.setStart(t, t.length - 2); r.setEnd(t, t.length - 1); const d = r.getBoundingClientRect(); r.setStart(t, t.length - 1); r.setEnd(t, t.length); order = r.getBoundingClientRect().left >= d.right - 1; }
      return { bdi: bs.map((x) => x.textContent), loose: [...p.childNodes].filter((n) => n.nodeType === 3 && /[A-Za-z]/.test(n.data)).map((n) => n.data), order }; });
    ok(!ft.loose.length && ft.bdi.length === 6 && ft.order, 'cockpit tab: the trademark line isolates every Latin run in <bdi>, «Garmin Ltd.» reads in order ' + JSON.stringify(ft));
    // one «لوحة أصلية…» line under the cockpit, not two: the cockpit's own note is off (note:false) and the app's line says it all
    // (for learning only, the POH, the trademarks)
    const one = await pg.evaluate(() => { const h = document.querySelector('#tp .ck7host'), all = h.shadowRoot.textContent + document.querySelector('#tp').textContent, f = document.querySelector('#tp .ck7foot').textContent;
      return { n: (all.match(/لوحة أصلية مرسومة لبيرجس/g) || []).length, poh: /للتعليم فقط/.test(f) && /POH/.test(f) && /علامتان تجاريتان/.test(f) }; });
    ok(one.n === 1 && one.poh, 'cockpit tab: one «لوحة أصلية…» line under the cockpit, with the learning-only, POH and trademark words ' + JSON.stringify(one));
    const ckq = await pg.evaluate(() => { const sr = document.querySelector('#tp .ck7host').shadowRoot; sr.querySelector('.hs[data-id]').dispatchEvent(new MouseEvent('click', { bubbles: true })); const card = !sr.querySelector('#ckCard').hidden;
      CK7.m.setMode('quiz'); const l = document.querySelector('#ck7Lock .acLock'); return { card, lock: l ? l.textContent.replace(/\s+/g, ' ') : '', slot: !!sr.querySelector('#ckMode slot[name="lock"]') }; });
    ok(ckq.card && ckq.slot && /سيسنا 172/.test(ckq.lock), `cockpit tab: explore opens a card; the quiz shows the section-1 lock «${ckq.lock.slice(0, 60)}»`);
    // «/» (the search shortcut, 147) typed in a field inside the cockpit's shadow root stays in that field (e.composedPath()[0])
    await pg.evaluate('document.querySelector("#tp .ck7host").shadowRoot.querySelector("#ckVar").focus()'); await pg.keyboard.press('/'); await pg.waitForTimeout(300);
    ok(await pg.evaluate('S.tab==="ckpt"&&!!document.querySelector("#tp .ck7host")&&document.querySelector("#tp .ck7host").shadowRoot.activeElement.id==="ckVar"'), '«/» in a field of the cockpit does not jump to the search');
    await pg.evaluate('document.querySelector("#tp .ck7foot [data-c7part]").click()'); await pg.waitForTimeout(500);
    ok(await pg.evaluate('S.tab==="parts"&&S.sel==="c7_g1000_displays_gi275"&&!document.querySelector(".ck7host")&&CK7.m===null'), 'the button under the cockpit opens the displays on the model (the cockpit is unmounted)');
    await pg.evaluate('setTab("ctl")'); await pg.waitForTimeout(300); ok(await pg.evaluate('!!document.querySelector("#tp .c7note")&&!document.querySelector("#tp .mcLsk")'), 'MCDU tab: the Cessna note');
    await pg.evaluate('setTab("amm")'); await pg.waitForTimeout(300); ok(await pg.evaluate('!!document.querySelector("#tp .c7note")'), 'AMM tab: the airliner-tasks note');
    // flyable since D7 (186m): the setup has a Cessna chip, and a saved {ac:"c172",scn:"gate"} (no gate for it) starts a takeoff
    await pg.evaluate('setTab("fly")'); await pg.waitForTimeout(300); ok(await pg.evaluate('!!document.querySelector(\'#tp [data-fo="ac"][data-fv="c172"]\')&&!document.querySelector("#tp .c7note")'), 'fly tab: the Cessna chip, no «not yet» note');
    await pg.evaluate('FLY.opts.ac="c172"; FLY.opts.scn="gate"; FLY.opts.hints=false; document.getElementById("flyGo").click()'); await pg.waitForTimeout(2500);
    ok(await pg.evaluate('FLY.on&&FLY.key==="c172"&&FLY.s.scn==="takeoff"&&GLOK'), 'a saved c172 gate choice starts a Cessna takeoff');
    await pg.evaluate('flyStop()'); await pg.waitForTimeout(500);
    // the flight draws on its own canvas: one WebGL renderer (FLY.ren, 167), made at the first flight and kept for the next ones. That
    // one is expected; the switch checks below count from here
    const glF = await pg.evaluate('window.__glN'); ok(glF === gl0 + 1 && await pg.evaluate('!!FLY.ren'), `the Cessna flight adds the flight's one renderer (${gl0} -> ${glF})`); gl0 = glF;
    await pg.evaluate('FLY.opts.ac="c172"; FLY.opts.scn="takeoff"; document.getElementById("flyGo").click()'); await pg.waitForTimeout(1500); await pg.evaluate('flyStop()'); await pg.waitForTimeout(400);
    ok(await pg.evaluate('window.__glN') === gl0, `a second Cessna flight reuses the flight's renderer (${gl0} -> ${await pg.evaluate('window.__glN')})`);
    await pg.evaluate('FLY.opts.ac="a380"; setTab("parts")'); await pg.waitForTimeout(400);
    // E4: the Cessna's own airflow: the dock's button is on, the lanes come from the model and move, 3D stays on, hidden in the engine lab
    { ok(await pg.evaluate('!document.getElementById("bFlow").disabled&&!S.flow'), 'E4: the airflow button is on for the Cessna');
      await pg.evaluate('document.getElementById("bFlow").click()'); await pg.waitForTimeout(1200);
      const rd = () => pg.evaluate(() => { const fo = GL.dbg().root.parent.getObjectByName('c7xFlow'); if (!fo) return null; const p = fo.userData.prof, a = Array.from(fo.children[1].geometry.attributes.position.array), L = GEO.c172.L;
        let out = 0; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i]) > p.W.a1 + 1.5 || a[i + 1] < -0.5 || a[i + 1] > GEO.c172.H + 1.5 || Math.abs(a[i + 2]) > L) out++;
        return { GLOK, on: S.flow, vis: fo.visible && fo.children.every(c => c.visible), n: fo.userData.n, a: a.slice(0, 30), fin: a.every(Number.isFinite), out, span: [p.W.a0, p.W.a1], prop: p.pr > 0 }; });
      const frames = (n) => pg.evaluate((n) => new Promise((ok) => { GL.kick(); const f0 = GL.info().frame, t0 = performance.now(); const w = () => (GL.info().frame >= f0 + n || performance.now() - t0 > 30000 ? ok() : setTimeout(w, 50)); w(); }), n);
      const f0 = await rd(); await frames(3); const f1 = await rd();
      ok(f0 && f0.GLOK && f0.on && f0.vis && f0.n > 500 && f0.fin && f0.prop, 'E4: the Cessna\'s airflow is drawn from its own meshes with 3D on ' + JSON.stringify(f0 && { n: f0.n, span: f0.span, GLOK: f0.GLOK }));
      ok(f1 && f1.a.some((v, i) => Math.abs(v - f0.a[i]) > 1e-4), 'E4: the airflow lanes move');
      ok(f0 && f0.out === 0, 'E4: every lane head stays around the Cessna (' + (f0 && f0.out) + ' outside)');
      const lab = await pg.evaluate(async () => { const fr = (n) => new Promise((ok) => { GL.kick(); const f0 = GL.info().frame, t0 = performance.now(); const w = () => (GL.info().frame >= f0 + n || performance.now() - t0 > 30000 ? ok() : setTimeout(w, 50)); w(); });
        c7xLab(true); await fr(2); const fo = GL.dbg().root.parent.getObjectByName('c7xFlow'), v = fo.children.some(c => c.visible); c7xLab(false); await fr(2); return { lab: v, back: fo.children.every(c => c.visible), GLOK }; });
      ok(!lab.lab && lab.back && lab.GLOK, 'E4: the airflow hides in the engine lab and comes back after it ' + JSON.stringify(lab));
      await pg.evaluate('document.getElementById("bFlow").click()'); await pg.waitForTimeout(400);
      ok(await pg.evaluate('!S.flow&&GLOK&&!GL.dbg().root.parent.getObjectByName("c7xFlow").visible'), 'E4: a second press turns the Cessna\'s airflow off'); }
    for (const id of ['bReset', 'bExplode', 'bExplode', 'bXray', 'bXray', 'bPlayAll', 'bPlayAll', 'bFull', 'bFull']) { await pg.evaluate(`document.getElementById(${JSON.stringify(id)}).click()`); await pg.waitForTimeout(350);
      ok(await pg.evaluate('GLOK'), `dock ${id} on the Cessna: 3D still on`); }
    for (const [sel, vals] of [['bView', ['front', 'side', 'top', 'engine', 'three']], ['bEnv', ['sky', 'studio', 'hangar', 'light']], ['bLivery', ['gold', 'classic']]]) {
      for (const v of vals) { await pg.evaluate(`(()=>{ const e=document.getElementById(${JSON.stringify(sel)}); e.value=${JSON.stringify(v)}; e.dispatchEvent(new Event("change",{bubbles:true})); })()`); await pg.waitForTimeout(350);
        ok(await pg.evaluate('GLOK'), `dock ${sel}=${v} on the Cessna: 3D still on`); } }
    // E1 (186p): the engine lab, a button in «المزيد» on the Cessna only. Clicked: the engine alone and enlarged, the crankshaft turned
    // by the lab's angle, the camshaft by half of it, the pistons sliding (the two of a pair out and in together), «المزيد» closed and
    // the box over the view open; its close button gives the whole aircraft back
    await pg.evaluate('GL.reset()'); await pg.waitForTimeout(400);
    ok(await pg.evaluate('!!document.querySelector("#uiMore #c7xRow #bLab")&&document.getElementById("uiMore").classList.contains("c7x")'), 'E1: the engine lab button is a row of «المزيد» on the Cessna');
    const extHid0 = await pg.evaluate('GL.dbg().root.children.filter(m=>m.userData&&m.userData.id&&!m.visible).length');
    await pg.click('#uiMoreBtn'); await pg.waitForTimeout(300); await pg.click('#bLab'); await pg.waitForTimeout(1200);
    const lab = () => pg.evaluate(() => { const B = GL.dbg(), L = B.c7Lab, own = id => (B.byId[id] || []).filter(m => m.parent === B.root), ax = new THREE.Vector3(0, 0, -1), q = new THREE.Quaternion();
      const vis = B.root.children.filter(m => m.visible && m.userData && m.userData.id).map(m => m.userData.id);
      return { on: C7X.lab, gl: GLOK, pressed: document.getElementById('bLab').getAttribute('aria-pressed'), box: !document.getElementById('c7xBox').hidden, more: document.getElementById('uiMore').hidden,
        crank: own('c7_crankshaft')[0].quaternion.angleTo(q.setFromAxisAngle(ax, C7X.a)), cam: own('c7_camshaft')[0].quaternion.angleTo(q.setFromAxisAngle(ax, -C7X.a / 2)),
        tip: ['intake_valve', 'valve_keeper', 'rocker_arm', 'pushrod', 'hydraulic_lifter'].map(id => own('c7_' + id)[0].position.x), one: ['cylinder_barrel', 'cylinder_head', 'cam_lobe', 'idler_gear'].filter(id => own('c7_' + id).some(m => m.visible)).length,
        pis: own('c7_piston_rings').map(m => m.position.x), rods: own('c7_connecting_rod').length, mv: L ? L.mv.size : 0, sc: own('c7_crankcase')[0].scale.x,
        other: vis.filter(id => !L || !L.set.has(id)).length, eng: new Set(vis).size, a: C7X.a }; });
    // the second sample is taken once a piston has moved (every 350 ms, up to 3.5 s): two samples on either side of the end of a stroke sit
    // at the same place, and on a slow host the fixed 350 ms often fell there (0.084 -> 0.088 m), a miss with the pistons sliding
    const l1 = await lab(); let l2;
    for (let i = 0; i < 10; i++) { await pg.waitForTimeout(350); l2 = await lab(); if (l2.pis.some((x, j) => Math.abs(x - l1.pis[j]) > 0.005)) break; }
    ok(l1.on && l1.gl && l1.pressed === 'true' && l1.box && l1.more, 'E1: the lab is on, its button pressed, «المزيد» closed, the box open, 3D on ' + JSON.stringify([l1.on, l1.gl, l1.pressed, l1.box, l1.more]));
    ok(l2.a > l1.a && l1.crank < 1e-3 && l2.crank < 1e-3, `E1: the crankshaft turns by the lab's angle (${l1.a.toFixed(2)} -> ${l2.a.toFixed(2)} rad)`);
    ok(l1.cam < 1e-3 && l2.cam < 1e-3, 'E1: the camshaft turns at half the crank\'s angle, the other way round');
    ok(l2.one === 4, `E1: the cylinder that is taken apart is whole in the lab, with its lobes and the idler gears (${l2.one} of 4)`);
    ok(l1.pis.length === 4 && l1.rods === 4 && l1.mv === 10 && l1.pis.some((x, i) => Math.abs(x - l2.pis[i]) > 0.005), 'E1: four pistons and four rods move, the pistons slide: ' + JSON.stringify([l1.pis, l2.pis].map(a => a.map(x => +x.toFixed(3)))));
    ok(Math.abs(l2.pis[0] + l2.pis[1]) < 2e-3 && Math.abs(l2.pis[2] + l2.pis[3]) < 2e-3, 'E1: the two pistons of a pair move out and in together');
    ok(l2.other === 0 && l2.eng > 20 && l2.sc > 3, `E1: only the engine shows (${l2.eng} parts), enlarged (${l2.sc})`);
    await pg.click('[data-c7x="labx"]'); await pg.waitForTimeout(900);
    const l3 = await pg.evaluate(() => { const B = GL.dbg(); return { on: C7X.lab, gl: GLOK, box: document.getElementById('c7xBox').hidden, hid: B.root.children.filter(m => m.userData && m.userData.c7hid).length,
      off: B.root.children.filter(m => m.userData && m.userData.id && !m.visible).length, sc: B.byId.c7_crankcase[0].scale.x, pressed: document.getElementById('bLab').getAttribute('aria-pressed') }; });
    ok(!l3.on && l3.gl && l3.box && l3.hid === 0 && l3.off === extHid0 && l3.sc === 1 && l3.pressed === 'false', 'E1: «أغلق المختبر» gives the whole aircraft back ' + JSON.stringify(l3));
    await pg.evaluate('c7xLab(true)'); await pg.waitForTimeout(300); await pg.evaluate('setAc("b737")'); await pg.waitForTimeout(400);
    ok(await pg.evaluate('!C7X.lab&&!document.getElementById("c7xRow")&&!document.getElementById("c7xBox")&&!document.getElementById("uiMore").classList.contains("c7x")&&GLOK'), 'E1: the lab ends with the aircraft, and an airliner\'s «المزيد» has no Cessna row');
    await pg.evaluate('setAc("c172")'); await pg.waitForTimeout(800);
    // E2 (186p): the cutaway. Clicked in «المزيد»: the app renderer's local clipping on, one plane on the shell materials only (paint,
    // stripes, glass), the internal parts shown; a click where the near skin was cut away picks the part behind it; the slider moves
    // the plane; its close button, the flight and an airliner leave no clipping anywhere
    const pickAt = async (fr) => { const r = await pg.evaluate(() => { const b = document.getElementById('gl').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }), out = [];
      for (const [fx, fy] of fr) { await pg.evaluate('clearSel()'); await pg.mouse.click(r[0] + r[2] * fx, r[1] + r[3] * fy); await pg.waitForTimeout(400); out.push(await pg.evaluate('S.sel?[S.sel,!!PARTS[S.sel].int]:null')); }
      return out; };
    const SIDE = 'clearSel(); GL.setCam(Math.PI/2,1.35,9,[0,1.1,-0.6])', FR = [[0.45, 0.5], [0.5, 0.55], [0.55, 0.45]];
    await pg.evaluate(SIDE); await pg.waitForTimeout(400); const pk0 = await pickAt(FR);
    ok(pk0.every(h => !h || !h[1]), 'E2: before the cut, a side-view click picks no internal part ' + JSON.stringify(pk0));
    await pg.evaluate(SIDE); await pg.waitForTimeout(300);
    await pg.click('#uiMoreBtn'); await pg.waitForTimeout(300); await pg.click('#bCut'); await pg.waitForTimeout(900);
    const c1 = await pg.evaluate(() => { const B = GL.dbg(), M = B.mats.filter(m => m.clippingPlanes && m.clippingPlanes.length);
      return { cut: C7X.cut, clip: GL.clipOn(), gl: GLOK, n: M.length, shell: M.every(m => m.userData.layer === 'ext' && /^(skin|wing|stripe|acc|glass|c7liner)$/.test(m.userData.mk)), mk: [...new Set(M.map(m => m.userData.mk))].sort(),
        int: B.root.children.filter(m => m.userData && m.userData.layer === 'int' && m.visible).length, box: !document.getElementById('c7xBox').hidden && !!document.getElementById('c7xCutR'), more: document.getElementById('uiMore').hidden, pressed: document.getElementById('bCut').getAttribute('aria-pressed'), k: C7X.plane.constant }; });
    ok(c1.cut && c1.clip && c1.gl && c1.n > 0 && c1.shell && c1.mk.join() === 'acc,c7liner,glass,skin,stripe,wing', 'E2: the cutaway clips the shell materials only (the skin, the stripes, the glass and the cabin lining), with local clipping on ' + JSON.stringify(c1));
    ok(c1.int > 0 && c1.box && c1.more && c1.pressed === 'true', `E2: the internal parts show (${c1.int} meshes), the box with its slider is open, «المزيد» closed`);
    const pk1 = await pickAt(FR);
    ok(pk1.some(h => h && h[1]), 'E2: a click where the near skin is cut away picks an internal part behind it ' + JSON.stringify(pk1));
    await pg.evaluate('select("c7_wing"); clearSel()'); await pg.waitForTimeout(300);
    { const ip = (pk1.find(h => h && h[1]) || [])[0] || 'c7_front_spar'; await pg.evaluate(`select(${JSON.stringify(ip)})`); await pg.waitForTimeout(300);
      ok(await pg.evaluate('C7X.cut&&!!S.sel&&!!PARTS[S.sel].int&&!S.xray&&document.getElementById("bXray").getAttribute("aria-pressed")==="false"'), 'E2: a pick of an internal part through the cut leaves X-ray off (the cut already shows the inside) ' + ip);
      await pg.evaluate('clearSel()'); await pg.waitForTimeout(200); }
    await pg.evaluate(() => { const r = document.getElementById('c7xCutR'); r.value = '20'; r.dispatchEvent(new Event('input', { bubbles: true })); }); await pg.waitForTimeout(300);
    ok(await pg.evaluate('C7X.cut&&C7X.cutV===20&&Math.abs(C7X.plane.constant-(-0.7+0.2*1.6))<1e-9&&GLOK'), 'E2: the slider moves the plane');
    await pg.click('[data-c7x="cutx"]'); await pg.waitForTimeout(600);
    ok(await pg.evaluate('!C7X.cut&&!GL.clipOn()&&GL.dbg().mats.every(m=>!m.clippingPlanes&&!m.hasOwnProperty("onBeforeCompile"))&&GL.dbg().root.children.every(m=>!(m.userData&&m.userData.layer==="int"&&m.visible))&&GLOK'), 'E2: «أغلق المقطع» takes every plane and the tint away, and hides the internal parts again');
    // an internal part picked through the cut stays in sight when the cut closes (X-ray on by itself, as that pick would have turned it
    // on), and a tour after it starts without that automatic X-ray
    await pg.evaluate('c7xCut(true)'); await pg.waitForTimeout(300); await pg.evaluate('select("c7_front_spar"); c7xCut(false)'); await pg.waitForTimeout(400);
    { const xa = await pg.evaluate('[S.xray,!!S.xrayAuto,S.sel]'); await pg.evaluate('c7xTour("walkaround")'); await pg.waitForTimeout(500);
      const xb = await pg.evaluate('[S.xray,!!C7X.tour]'); await pg.evaluate('c7xTourEnd()'); await pg.waitForTimeout(300);
      ok(xa[0] && xa[1] && xa[2] === 'c7_front_spar' && !xb[0] && xb[1], 'E2: closing the cut with an internal part picked turns X-ray on by itself; a tour after it starts without that X-ray ' + JSON.stringify([xa, xb])); }
    await pg.evaluate('c7xCut(true)'); await pg.waitForTimeout(300); await pg.evaluate('c7xLab(true)'); await pg.waitForTimeout(300);
    ok(await pg.evaluate('C7X.lab&&!C7X.cut&&!GL.clipOn()'), 'E2: the lab and the cutaway are one at a time'); await pg.evaluate('c7xLab(false)'); await pg.waitForTimeout(300);
    // the flight borrows the model: the cut ends first, and the flight's own renderer never clips
    await pg.evaluate('c7xCut(true)'); await pg.waitForTimeout(300); await pg.evaluate('window.__c7B=GL.dbg(); setTab("fly")'); await pg.waitForTimeout(300);
    await pg.evaluate('FLY.opts.ac="c172"; FLY.opts.scn="takeoff"; FLY.opts.hints=false; document.getElementById("flyGo").click()'); await pg.waitForTimeout(1500);
    const fl = await pg.evaluate(() => ({ on: FLY.on, cut: C7X.cut, clip: GL.clipOn(), fren: !!FLY.ren && FLY.ren.localClippingEnabled, planes: window.__c7B.mats.filter(m => m.clippingPlanes).length }));
    ok(fl.on && !fl.cut && !fl.clip && fl.fren === false && fl.planes === 0, 'E2: a flight after the cut: no plane on the model, no local clipping in either renderer ' + JSON.stringify(fl));
    await pg.evaluate('flyStop()'); await pg.waitForTimeout(500); await pg.evaluate('FLY.opts.ac="a380"; setTab("parts")'); await pg.waitForTimeout(500);
    ok(await pg.evaluate('GLOK&&!GL.clipOn()&&GL.dbg().key==="c172"'), 'E2: back from the flight, the viewer draws the Cessna with no clipping');
    // an airliner: the cut ends with the Cessna, and no airliner material ever carries a plane
    await pg.evaluate('c7xCut(true)'); await pg.waitForTimeout(300); await pg.evaluate('setAc("a380")'); await pg.waitForTimeout(500);
    ok(await pg.evaluate('!C7X.cut&&!GL.clipOn()&&GL.dbg().mats.every(m=>!m.clippingPlanes)&&window.__c7B.mats.every(m=>!m.clippingPlanes)&&!document.getElementById("bCut")&&GLOK'), 'E2: on the A380 no clipping, no plane on its materials or the Cessna\'s, no cut button');
    await pg.evaluate('delete window.__c7B; setAc("c172")'); await pg.waitForTimeout(800);
    // E3 (186p, C7D.tours from site/v2/viewer/tours.js): the guided tours, a menu in «المزيد». The engine tour: step 1/5 in the lab, its
    // parts lit, next / previous, its lesson link opens the Cessna book at that lesson and ends the tour; a system step keeps the tour's
    // parts of that system solid; the last step's button finishes; the tour ends with the aircraft
    ok(await pg.evaluate('(()=>{ const s=document.querySelector("#uiMore #c7xRow select#c7xTour"); return !!s&&s.options.length===C7D.tours.length+1&&C7D.tours.length===5; })()'), 'E3: the tour menu in «المزيد» lists the five tours');
    await pg.click('#uiMoreBtn'); await pg.waitForTimeout(300); await pg.selectOption('#c7xTour', 'engine'); await pg.waitForTimeout(1200);
    const tst = () => pg.evaluate(() => { const b = document.getElementById('c7xBox'), st = b && b.querySelector('.c7xStep'), g = glState();
      return { tour: C7X.tour, lab: C7X.lab, gl: GLOK, step: st ? st.textContent : '', box: !!b && !b.hidden, more: document.getElementById('uiMore').hidden, grp: g.grp, iso: g.isolate ? [...g.isolate] : null,
        prev: !!(b && b.querySelector('[data-c7x="tprev"]:disabled')), next: (b && b.querySelector('[data-c7x="tnext"]') || {}).textContent, les: (b && b.querySelector('[data-c7lesson]') || { dataset: {} }).dataset.c7lesson,
        txt: (b && b.querySelector('.c7xTour > p') || {}).textContent, lit: g.grp ? g.grp.every(id => (GL.dbg().byId[id] || []).some(m => m.visible)) : false }; });
    const ENG = await pg.evaluate('C7D.tours.find(t=>t[0]==="engine")');
    let t1 = await tst();
    ok(t1.tour && t1.step === '1/5' && t1.lab && t1.gl && t1.box && t1.more && t1.prev && t1.txt === ENG[5][0][2] && t1.les === 'E063', 'E3: the engine tour opens at step 1/5 in the lab, its text and its lesson link shown, «المزيد» closed ' + JSON.stringify([t1.step, t1.lab, t1.les]));
    ok(JSON.stringify(t1.grp) === JSON.stringify(ENG[5][0][1].map(p => 'c7_' + p)) && t1.lit, 'E3: the step\'s parts are lit and shown: ' + JSON.stringify(t1.grp));
    ok(await pg.evaluate('(()=>{ const b=document.getElementById("c7xBox"), l=document.getElementById("c7xLive"); return !b.hasAttribute("aria-live")&&!b.hasAttribute("role")&&!!l&&l.getAttribute("role")==="status"&&!l.closest("#c7xBox")&&l.textContent.indexOf(" · 1/5 · ")>0&&!l.querySelector("button,input,a"); })()'),
      'E3: the box with the buttons and the slider is no live region; a hidden status line beside it says the step (1/5)');
    await pg.click('[data-c7x="tnext"]'); await pg.waitForTimeout(700); let t2 = await tst();
    ok(t2.step === '2/5' && !t2.prev && JSON.stringify(t2.grp) === JSON.stringify(ENG[5][1][1].map(p => 'c7_' + p)) && t2.lab, 'E3: «التالي» goes to step 2/5 and lights its parts');
    await pg.click('[data-c7x="tprev"]'); await pg.waitForTimeout(500); ok((await tst()).step === '1/5', 'E3: «السابق» goes back to step 1/5');
    // the engine-lab button, shown pressed during the tour's lab step, is a toggle: pressed again it turns the lab off (and the tour ends)
    await pg.evaluate('document.getElementById("bLab").click()'); await pg.waitForTimeout(600);
    ok(await pg.evaluate('!C7X.lab&&!C7X.tour&&document.getElementById("bLab").getAttribute("aria-pressed")==="false"&&GLOK'), 'E3: the pressed engine-lab button during the engine tour turns the lab off and ends the tour');
    // a system step: the fuel tour, out of the lab, the tour's fuel parts solid and everything else faded
    await pg.evaluate('c7xTour("fuel")'); await pg.waitForTimeout(900); const tf = await tst();
    const FUEL = await pg.evaluate('[...new Set(C7D.tours.find(t=>t[0]==="fuel")[5].flatMap(s=>s[1]).map(p=>"c7_"+p))].sort()');
    ok(tf.tour && !tf.lab && tf.step === '1/5' && JSON.stringify((tf.iso || []).sort()) === JSON.stringify(FUEL) && tf.lit && tf.gl, 'E3: a system step (fuel) leaves the lab and keeps the tour\'s fuel parts solid ' + JSON.stringify([tf.step, (tf.iso || []).length]));
    { const d = await pg.evaluate('(()=>{ const v=document.getElementById("view").getBoundingClientRect(), b=document.getElementById("c7xBox").getBoundingClientRect(); return [innerWidth,Math.round(b.top-v.top),C7X_SH.dy]; })()');
      ok(d[0] > 640 && d[1] < 60 && d[2] === 0, 'E3 on a wide screen: the box stays at the top of the view and the model is not moved for it ' + JSON.stringify(d)); }
    for (let i = 1; i < 5; i++) { await pg.click('[data-c7x="tnext"]'); await pg.waitForTimeout(250); }
    ok((await tst()).next === 'إنهاء', 'E3: the last step\'s button says «إنهاء»'); await pg.click('[data-c7x="tnext"]'); await pg.waitForTimeout(500);
    ok(await pg.evaluate('!C7X.tour&&document.getElementById("c7xBox").hidden&&document.getElementById("c7xTour").value===""&&GLOK'), 'E3: «إنهاء» ends the tour and empties the menu');
    // the lesson link: the Lessons tab at the tour's lesson (the Cessna book; a title-only frame where this copy has no text)
    await pg.evaluate('c7xTour("engine")'); await pg.waitForTimeout(700); await pg.click('#c7xBox [data-c7lesson]'); await pg.waitForTimeout(1500);
    { const r = await pg.evaluate(() => ({ tab: S.tab, cur: typeof lrnCur === 'function' && lrnCur() ? lrnCur().id : null, tour: C7X.tour, lab: C7X.lab, book: typeof lrnCur === 'function' && lrnCur() ? String(LRN.book) : '' }));
      ok(r.tab === 'learn' && r.cur === 'E063' && !r.tour && !r.lab, 'E3: the engine tour\'s lesson link opens lesson E063 in the Cessna book and ends the tour ' + JSON.stringify(r)); }
    await pg.evaluate('setTab("parts")'); await pg.waitForTimeout(600);
    await pg.evaluate('c7xTour("walkaround")'); await pg.waitForTimeout(400); await pg.evaluate('setAc("b747")'); await pg.waitForTimeout(500);
    ok(await pg.evaluate('!C7X.tour&&!C7X.lab&&!document.getElementById("c7xBox")&&!document.getElementById("c7xTour")&&GLOK'), 'E3: the tour ends with the aircraft, and an airliner has no tour menu');
    await pg.evaluate('setAc("c172")'); await pg.waitForTimeout(800);
    // the AI link to a Cessna part from an airliner switches the aircraft first, and back
    await pg.evaluate('setAc("a380")'); await pg.waitForTimeout(400);
    ok(await pg.evaluate('!document.getElementById("bFlow").disabled'), 'the airflow button is back on the A380');
    ok(await pg.evaluate('ailSearch("الجنيح").every(x=>!String(x[1].id).startsWith("c7_"))'), 'the offline index on an airliner has no Cessna part');
    await pg.evaluate('aiGo("part:c7_wing")'); await pg.waitForTimeout(800); ok(await pg.evaluate('S.ac==="c172"&&S.sel==="c7_wing"&&GLOK'), 'aiGo on a Cessna part switches to the Cessna and opens it');
    // switching back and forth: same counts, no new WebGL context
    for (let i = 0; i < 10; i++) { await pg.evaluate(`setAc(${JSON.stringify(['a380', 'b737', 'b747'][i % 3])})`); await pg.waitForTimeout(150); await pg.evaluate('setAc("c172")'); await pg.waitForTimeout(150); }
    for (const ac of ['a380', 'b737', 'b747']) { await pg.evaluate(`setAc(${JSON.stringify(ac)})`); await pg.waitForTimeout(400);
      const r = await pg.evaluate(() => ({ key: GL.dbg().key, gl: GLOK, vis: Object.keys(PARTS).filter(partVisible).length }));
      ok(r.key === ac && r.gl && r.vis === AIRLINER_VISIBLE[ac], `back to ${ac}: ${JSON.stringify(r)}`); }
    ok(await pg.evaluate('window.__glN') === gl0, `ten Cessna/airliner switches add no WebGL context (${gl0} -> ${await pg.evaluate('window.__glN')})`);
    // the same on the Cockpit tab: each switch leaves exactly one cockpit (the Cessna's or the airliner's), and still no new WebGL context
    await pg.evaluate('setTab("ckpt")'); await pg.waitForTimeout(300); const ckOne = [];
    for (let i = 0; i < 10; i++) for (const ac of ['c172', ['a380', 'b737', 'b747'][i % 3]]) { await pg.evaluate(`setAc(${JSON.stringify(ac)})`); await pg.waitForTimeout(150);
      const r = await pg.evaluate(() => ({ ck7: document.querySelectorAll('.ck7host').length, ck: document.querySelectorAll('#tp .ck').length, m: !!CK7.m, tab: S.tab }));
      if (!(r.tab === 'ckpt' && r.ck7 + r.ck === 1 && (ac === 'c172' ? r.ck7 === 1 && r.m : r.ck === 1 && !r.m))) ckOne.push(ac + ' ' + JSON.stringify(r)); }
    ok(!ckOne.length, 'ten Cessna/airliner switches on the Cockpit tab leave exactly one cockpit each time ' + ckOne.slice(0, 3).join(' '));
    ok(await pg.evaluate('window.__glN') === gl0, `the Cockpit-tab switches add no WebGL context (${gl0} -> ${await pg.evaluate('window.__glN')})`);
    await pg.evaluate('setTab("parts")'); await pg.waitForTimeout(300);
    errs.forEach(e => ok(false, 'with 3D: ' + e)); await ctx.close(); }

  // 2. no 3D (three.js blocked): the Cessna's 2D drawing is clickable, its parts open
  { const { pg, ctx, errs } = await page(pg => pg.route('**/vendor/three-r128.min.js', r => r.abort('failed')), { width: 400, height: 820 });
    ok(await pg.evaluate('!GLOK'), 'no 3D when three.js is blocked');
    await pg.evaluate('setAc("c172")'); await pg.waitForTimeout(500);
    const f = await pg.evaluate(() => ({ n: document.querySelectorAll('#flat .hs[data-id^="c7_"]').length, other: document.querySelectorAll('#flat .hs:not([data-id^="c7_"])').length, hud: document.getElementById('hud').textContent }));
    ok(f.n > 20 && f.other === 0, `the 2D drawing is the Cessna's (${f.n} outlines)`);
    ok(!AIRLINER.test(f.hud), 'no-3D HUD names the Cessna only');
    await pg.evaluate('document.getElementById("glFailOk").click()'); await pg.waitForTimeout(200);   // the "no 3D" card covers the drawing until it is closed
    const box = await pg.evaluate(() => { const e = document.querySelector('#flat .hs[data-id="c7_fuselage"]'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    if (box) { await pg.mouse.click(box.x, box.y); await pg.waitForTimeout(500); }
    const sel = await pg.evaluate('S.sel'); ok(typeof sel === 'string' && sel.startsWith('c7_') && await pg.evaluate('!document.getElementById("card").hidden'), 'a click on the 2D drawing opens a Cessna part: ' + sel);
    await pg.evaluate('S.xray=true; applyFlat()'); ok(await pg.evaluate('document.querySelectorAll("#flat .layer-int .hs").length>0&&document.getElementById("flat").dataset.layer==="int"'), 'the 2D X-ray layer has the internal parts');
    // a part in separate pieces is drawn piece by piece: the cable runs as thin lengths (no delta-wing triangles), the two tanks apart
    // (no hull across the cabin), the nose and main fairings apart; a selected part lights up in all its outlines
    const xr = await pg.evaluate(() => { const P = (id) => [...document.querySelectorAll(`#flat .hs:not(.hit)[data-id="${id}"]`)], A = (e) => { const p = [...e.points]; return Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q.x * r.y - r.x * q.y; }, 0)) / 2; };
      const cabin = new DOMPoint(200, 155); select('c7_fuel_tank'); applyFlat();
      return { cable: P('c7_control_cable').map((e) => Math.round(A(e))), tanks: P('c7_fuel_tank').length, across: P('c7_fuel_tank').some((e) => e.isPointInFill(cabin)), fair: P('c7_wheel_fairing').length, nose: P('c7_nose_wheel_fairing').length,
        sel: P('c7_fuel_tank').every((e) => e.classList.contains('sel')) }; });
    ok(xr.cable.length >= 4 && Math.max(...xr.cable) < 600 && xr.tanks >= 2 && !xr.across && xr.fair === 2 && xr.nose === 1 && xr.sel, '2D X-ray: one outline per piece, no hull across the cabin, the selected part lit in every piece ' + JSON.stringify(xr));
    // small outlines take the tap a few px around them (a transparent stroke under the small outlines, over the rest): every region
    // under 10 px on a side that shows on top somewhere (along its long side) also owns a point 5 px beside it; a real click
    // there opens it (the trim tab, the case in the review); one keyboard stop per part; the hit copies are never focusable
    await pg.evaluate('clearSel(); S.xray=false; applyFlat()'); await pg.waitForTimeout(200);
    const tap = await pg.evaluate(() => { const small = [], miss = [], under = [], own = (x, y, id) => { const t = document.elementFromPoint(x, y), h = t && t.closest('.hs'); return !!h && h.dataset.id === id; };
      document.querySelectorAll('#flat .layer-ext .hs:not(.hit)[data-id^="c7_"]').forEach((e) => { const r = e.getBoundingClientRect(), id = e.dataset.id; if (!r.width && !r.height) return; if (Math.min(r.width, r.height) >= 10) return;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2, wx = r.width >= r.height ? r.width : 0, wy = r.width >= r.height ? 0 : r.height; small.push(id);
        if (![0, -0.2, 0.2, -0.4, 0.4].some((f) => own(cx + f * wx, cy + f * wy, id))) { under.push(id); return; }
        let at = [[r.right + 5, cy], [r.left - 5, cy], [cx, r.bottom + 5], [cx, r.top - 5]].find(([x, y]) => own(x, y, id));
        // a slanted outline (the wing strut) or one in a crowded place (the wheel fairings: the wheels sit under the wing, by the strut's
        // foot and the tank drains, as on the aircraft) has nothing of its own 5 px beside the middles of its box: there the tap is tried
        // 5 px beside the outline itself, out from each edge's middle and from each corner
        if (!at) { const m = e.getScreenCTM(), P = [...e.points].map((q) => [q.x * m.a + q.y * m.c + m.e, q.x * m.b + q.y * m.d + m.f]), gx = P.reduce((s, q) => s + q[0], 0) / P.length, gy = P.reduce((s, q) => s + q[1], 0) / P.length, C = [];
          P.forEach((q, i) => { const n = P[(i + 1) % P.length], mx = (q[0] + n[0]) / 2, my = (q[1] + n[1]) / 2; let nx = n[1] - q[1], ny = q[0] - n[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
            if ((mx - gx) * nx + (my - gy) * ny < 0) { nx = -nx; ny = -ny; } C.push([mx + nx * 5, my + ny * 5]); const dx = q[0] - gx, dy = q[1] - gy, dl = Math.hypot(dx, dy) || 1; C.push([q[0] + dx / dl * 5, q[1] + dy / dl * 5]); });
          at = C.find(([x, y]) => own(x, y, id)); }
        if (!at) miss.push(id); else if (id === 'c7_elevator_trim_tab') window.__tabAt = [at[0] - r.left, at[1] - r.top]; });
      const stops = {}; document.querySelectorAll('#flat .hs[tabindex]').forEach((e) => { stops[e.dataset.id] = (stops[e.dataset.id] || 0) + 1; });
      return { small: small.length, miss, under, tab: window.__tabAt || null, multi: Object.keys(stops).filter((k) => stops[k] > 1), hitFocus: document.querySelectorAll('#flat .hs.hit[tabindex]').length }; });
    // every small region of this phone-size plan is tappable, the parts the review named and the two crowded nose parts included (the
    // propeller seen edge-on, under the spinner, and the nose-gear fork between the strut and the fairing take a tap through their pads)
    const NAMED = ['c7_spinner', 'c7_rudder', 'c7_elevator', 'c7_elevator_trim_tab', 'c7_wing_strut', 'c7_main_wheel_tire', 'c7_main_gear_strut', 'c7_cabin_door', 'c7_wingtip', 'c7_vertical_stabilizer', 'c7_propeller', 'c7_nose_gear_fork', 'c7_nose_wheel_fairing'], left = tap.miss.concat(tap.under);
    ok(tap.small > 20 && !NAMED.some((id) => left.includes(id)) && !left.length && !tap.multi.length && !tap.hitFocus, `2D drawing: the small regions take a tap 5 px beside them (${tap.small} small; still hard here: ${left.join(', ') || 'none'}), one keyboard stop per part ` + JSON.stringify({ miss: tap.miss, under: tap.under, multi: tap.multi }));
    // a real click beside the spinner opens the propeller, beside the nose wheel at the fork's height the fork; the spinner and the
    // nose wheel still open themselves; the pads are invisible: a selected propeller paints its outline, never a pad
    const nose = [];
    for (const [id, side, want] of [['c7_propeller', -1, 'c7_propeller'], ['c7_propeller', 1, 'c7_propeller'], ['c7_nose_gear_fork', -1, 'c7_nose_gear_fork'], ['c7_spinner', 0, 'c7_spinner'], ['c7_nose_wheel_tire', 0, 'c7_nose_wheel_tire']]) {
      await pg.evaluate('clearSel()'); await pg.waitForTimeout(150);
      const at = await pg.evaluate(([i, d]) => { const r = document.querySelector(`#flat .layer-ext .hs:not(.hit)[data-id="${i}"]`).getBoundingClientRect(); return [d < 0 ? r.left - 4 : d > 0 ? r.right + 4 : r.left + r.width / 2, d ? r.top + r.height / 2 : r.top + r.height * 0.3]; }, [id, side]);
      await pg.mouse.click(at[0], at[1]); await pg.waitForTimeout(300); const got = await pg.evaluate('S.sel'); if (got !== want) nose.push(`${id} ${side}: ${got}`); }
    const pad = await pg.evaluate(() => { select('c7_propeller'); applyFlat(); return [...document.querySelectorAll('#flat .hs.pad')].map((e) => { const c = getComputedStyle(e); return { id: e.dataset.id, fill: c.fill, stroke: c.stroke, tab: e.hasAttribute('tabindex') }; }); });
    ok(!nose.length && pad.length === 4 && pad.every((p) => /rgba\(0, 0, 0, 0\)|transparent/.test(p.fill) && p.stroke === 'none' && !p.tab), '2D nose: real clicks open the propeller, the fork, the spinner and the nose wheel; the 4 pads are never painted ' + JSON.stringify({ nose, pad }));
    // the pads take no tap from another small part's own outline: every point inside the nose wheel's tyre, the wheel fairings and the
    // spinner opens what is drawn there, not a pad (the fork's pad used to cover a fifth of the tyre and part of its fairing), on this
    // phone-size plan and at 1280 px
    const padOwn = async () => pg.evaluate(() => { const svg = document.querySelector('#flat svg'), out = {}; document.getElementById('view').scrollIntoView({ block: 'center' });
      for (const id of ['c7_nose_wheel_tire', 'c7_wheel_fairing', 'c7_spinner']) { let tot = 0, pad = 0; svg.querySelectorAll(`.layer-ext .hs:not(.pad):not(.hit)[data-id="${id}"]`).forEach((e) => { const bb = e.getBBox(), pt = svg.createSVGPoint(), m = e.getScreenCTM();
        for (let i = 0; i <= 30; i++) for (let j = 0; j <= 30; j++) { pt.x = bb.x + bb.width * i / 30; pt.y = bb.y + bb.height * j / 30; if (!e.isPointInFill(pt)) continue; tot++;
          const t = document.elementFromPoint(m.a * pt.x + m.c * pt.y + m.e, m.b * pt.x + m.d * pt.y + m.f); if (t && t.classList.contains('pad')) pad++; } }); out[id] = [tot, pad]; }
      return out; });
    { await pg.evaluate('clearSel(); applyFlat()'); const p400 = await padOwn(); await pg.setViewportSize({ width: 1280, height: 800 }); await pg.waitForTimeout(400); await pg.evaluate('applyFlat()'); const p1280 = await padOwn();
      await pg.setViewportSize({ width: 400, height: 820 }); await pg.waitForTimeout(400);
      ok([p400, p1280].every((o) => Object.values(o).every((v) => v[0] > 20 && v[1] === 0)), '2D nose: no pad covers the tyre, the fairings or the spinner (points inside each [total, taken by a pad]) ' + JSON.stringify({ p400, p1280 })); }
    await pg.evaluate('clearSel(); applyFlat()'); await pg.waitForTimeout(150);
    if (tap.tab) { const at = await pg.evaluate((d) => { const r = document.querySelector('#flat .layer-ext .hs:not(.hit)[data-id="c7_elevator_trim_tab"]').getBoundingClientRect(); return [r.left + d[0], r.top + d[1]]; }, tap.tab);
      await pg.mouse.click(at[0], at[1]); await pg.waitForTimeout(400); }
    ok(tap.tab && await pg.evaluate('S.sel') === 'c7_elevator_trim_tab', 'a click 5 px beside the 2D trim tab opens the trim tab: ' + JSON.stringify(tap.tab));
    await pg.evaluate('clearSel()');
    const tabs = await pg.evaluate('[...new Set([...document.querySelectorAll("[data-tab]")].map(e=>e.dataset.tab))]');
    for (const t of tabs) { await pg.evaluate(`setTab(${JSON.stringify(t)})`); await pg.waitForTimeout(200); ok(await pg.evaluate(`S.tab===${JSON.stringify(t)}`), `no-3D tab ${t} on the Cessna opens`); }
    await pg.evaluate('setAc("a380")'); await pg.waitForTimeout(300); ok(await pg.evaluate('document.querySelectorAll("#flat .hs[data-id^=\\"c7_\\"]").length===0'), 'back on the A380 the drawing is the A380\'s');
    errs.forEach(e => ok(false, 'no 3D: ' + e)); await ctx.close(); }

  // 2b. the cockpit's tap areas (tests/lib/ck_hits.cjs): on both NXi variants and the classic panel, at full zoom, every hotspot opens
  // from its own drawing; no other hotspot's invisible rect takes a point of it (the attitude's and the tapes' clipped drawing, the
  // two yokes, the small keys side by side); and a real mouse click on its drawing opens its own card. A tall window keeps the whole
  // panel under the app's bars.
  { const { pg, ctx, errs } = await page(null, { width: 1280, height: 1100 });
    await pg.evaluate('setAc("c172"); setTab("ckpt")'); await pg.waitForFunction('typeof CK7!=="undefined"&&!!CK7.m', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(600);
    for (const [panel, variant] of [['nxi', '2023+'], ['nxi', '2017-2022'], ['classic', '']]) {
      await pg.evaluate(async ([p, v]) => { const sr = document.querySelector('#tp .ck7host').shadowRoot; sr.querySelector(`[data-p="${p}"]`).click(); await new Promise((o) => setTimeout(o, 150));
        if (v) { const s = sr.querySelector('#ckVar'); s.value = v; s.dispatchEvent(new Event('change')); await new Promise((o) => setTimeout(o, 150)); }
        sr.querySelector('[data-z="0"]').click(); sr.querySelector('svg.ck-svg').scrollIntoView({ block: 'end' }); await new Promise((o) => setTimeout(o, 300)); }, [panel, variant]);
      const r = await pg.evaluate(CK_HITS), ids = Object.keys(r);
      const bad = ids.filter((id) => !r[id].own || r[id].stolen > Math.max(1, r[id].n * 0.02)).map((id) => `${id} ${JSON.stringify({ n: r[id].n, own: r[id].own, stolen: r[id].stolen, by: r[id].by })}`);
      ok(ids.length >= 30 && !bad.length, `cockpit ${panel} ${variant}: each of the ${ids.length} hotspots opens from its own drawing, none taken by another's invisible area: ${bad.join('; ')}`);
      const wrong = [], leak = [];
      for (const id of ids) { if (!r[id].pt) continue; await pg.mouse.click(r[id].pt[0], r[id].pt[1]);
        // the card it opens never holds the value of a fact that is not verified ("GDU 1050", "406", a year), its «قيد التحقق:» chip included
        const c = await pg.evaluate(() => { const sr = document.querySelector('#tp .ck7host').shadowRoot, s = sr.querySelector('.hs.sel'), F = C7D.facts, esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const parts = (k) => String(F[k].value).split(/\s*\/\s*|\s*–\s*/).map((x) => x.trim()).filter((x) => x.length >= 3 && /\d/.test(x)), K = Object.keys(F);
          const ver = new Set(K.filter((k) => F[k].status === 'verified').flatMap(parts));   // 121.5 is verified in elt.freqs_im: not a leak
          const t = sr.querySelector('#ckCard').textContent, shows = K.filter((k) => F[k].status !== 'verified').filter((k) => parts(k).filter((x) => !ver.has(x))
            .some((x) => new RegExp(`(?<![\\w.])${esc(x)}(?![\\w.])`).test(t)));
          return { sel: s ? s.dataset.id : null, shows }; });
        if (c.sel !== id) wrong.push(`${id}→${c.sel}`); if (c.shows.length) leak.push(`${id}: ${c.shows.join(' ')}`); }
      ok(!wrong.length, `cockpit ${panel} ${variant}: a real click on each hotspot's drawing opens its own card ${wrong.join(', ')}`);
      ok(!leak.length, `cockpit ${panel} ${variant}: no card shows the value of a fact under review (chip included) ${leak.join('; ')}`);
    }
    errs.forEach(e => ok(false, 'cockpit taps: ' + e)); await ctx.close(); }
  // 2c. the cockpit deep link at 1280×800 (tests/regression.js covers 390 and 1440): the fuel selector, the panel's lowest device, is
  // lit, its card open, and the page scrolls it into view
  { const { pg, ctx, errs } = await page();
    await pg.goto(URL + '?flat=1&ac=c172&tab=ckpt&hl=fuel_selector', { waitUntil: 'load' }); await pg.waitForFunction('typeof CK7!=="undefined"&&!!CK7.m', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1200);
    const dl = await pg.evaluate(() => { const h = document.querySelector('#tp .ck7host'), sr = h && h.shadowRoot, k = sr && sr.querySelector('.hs[data-id="fuel_selector"]'); if (!k) return null; const q = k.getBoundingClientRect(), x = (q.left + q.right) / 2, y = (q.top + q.bottom) / 2;
      return { lit: k.classList.contains('hl'), card: !sr.querySelector('#ckCard').hidden, seen: y > 0 && y < innerHeight && document.elementFromPoint(x, y) === h, y: Math.round(y), sy: Math.round(scrollY) }; });
    ok(!!dl && dl.lit && dl.card && dl.seen, 'cockpit deep link at 1280×800: the fuel selector is lit, its card open, and it is in view: ' + JSON.stringify(dl));
    // a mode tab clicked at 1280×800, where the panel fills the first screen: the mode box under it (here the quiz's section-1 lock)
    // is scrolled into view and not under the app's bars
    for (const m of ['quiz', 'check']) {
      await pg.evaluate(() => scrollTo(0, 0)); await pg.evaluate((m) => document.querySelector('#tp .ck7host').shadowRoot.querySelector(`[data-m="${m}"]`).click(), m); await pg.waitForTimeout(400);
      // (the box stretches to the open card's height in its grid row: the lock, its content, is what must show)
      const mb = await pg.evaluate(() => { const h = document.querySelector('#tp .ck7host'), l = document.querySelector('#ck7Lock .acLock'), b = l ? l.getBoundingClientRect() : { top: -1, bottom: 0, left: 0, right: 0, height: 0 };
        return { top: Math.round(b.top), bottom: Math.round(b.bottom), sy: Math.round(scrollY), lock: !!l, seen: b.height > 0 && b.top >= 0 && b.bottom <= innerHeight + 1 && h.contains(document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2)) }; });   // the lock is slotted light DOM: inside the host
      ok(mb.lock && mb.seen, `cockpit mode tab «${m}» at 1280×800: its box (the lock) is scrolled into view ${JSON.stringify(mb)}`); }
    errs.forEach(e => ok(false, 'cockpit deep link: ' + e)); await ctx.close(); }

  // 3. English: the Cessna's English never changes an airliner's, and the Cessna's own texts are English
  { const { pg, ctx, errs } = await page();
    await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(800);
    // the app's own markup (its tabs, the dock, the menus) reads the same with the Cessna on screen: no text of src/app.html is a Cessna
    // text that takes its own English there (C7_ALT, 186j); the labs' ATA 55 chapter «المثبتات» once made the Fasteners tab «Stabilizers»
    { const app = fs.readFileSync(ROOT + '/src/app.html', 'utf8'), chrome = new Set(), ac0 = await pg.evaluate('S.ac');
      for (const m of app.matchAll(/>([^<>]*[\u0621-\u064A][^<>]*)</g)) chrome.add(m[1].replace(/\s+/g, ' ').trim());
      for (const m of app.matchAll(/(?:aria-label|title|placeholder)="([^"]*[\u0621-\u064A][^"]*)"/g)) chrome.add(m[1].trim());
      await pg.evaluate('setAc("c172")'); await pg.waitForTimeout(1200); await pg.evaluate('ilSetLang("ar"); ilSetLang("en")'); await pg.waitForTimeout(900);
      const hit = await pg.evaluate((c) => c.filter((t) => C7_ALT.has(ilC(t))), [...chrome]), fx = await pg.evaluate('document.getElementById("t-fx").textContent.trim()');
      ok(chrome.size > 80 && !hit.length && fx === 'Fasteners', `the app's own markup keeps its English with the Cessna on screen (${chrome.size} texts; the Fasteners tab reads «${fx}») ${hit.join(' | ')}`);
      await pg.evaluate(`setAc(${JSON.stringify(ac0)})`); await pg.waitForTimeout(600); }
    // the dock is one row inside the view: in English at 1280 px its last two labels go (a 737 and the Cessna alike), in Arabic it
    // keeps all six (as before)
    { const dk = async () => pg.evaluate(async () => { const r = {}; for (const ac of ['b737', 'c172']) { setAc(ac); await new Promise((ok) => setTimeout(ok, 700)); const d = document.querySelector('.view .dock'), v = document.getElementById('view').getBoundingClientRect();
        r[ac] = { fit: d.scrollWidth <= d.clientWidth + 1 && [...d.querySelectorAll('button')].every((b) => { const q = b.getBoundingClientRect(); return q.left >= v.left - 1 && q.right <= v.right + 1; }), cls: d.className,
          lbl: [...d.querySelectorAll('.bl')].filter((e) => e.getBoundingClientRect().width > 2).length }; } return r; });
      const ac0 = await pg.evaluate('S.ac'), en = await dk(); await pg.evaluate('ilSetLang("ar")'); await pg.waitForTimeout(700); const ar = await dk(); await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(700);
      await pg.evaluate(`setAc(${JSON.stringify(ac0)})`); await pg.waitForTimeout(600);
      ok(Object.values(en).every((x) => x.fit && x.lbl >= 4) && Object.values(ar).every((x) => x.fit && x.lbl === 6 && x.cls === 'dock'), 'the dock fits the view at 1280 px: English drops labels from the end, Arabic keeps all six ' + JSON.stringify({ en, ar })); }
    // the dictionary replayed with every registered pair: no pair may replace an existing translation, except two older ones
    // (both from before the Cessna joined the app) and the search box's hint: the older English is 383 px wide and a phone's box has 296
    const OLD = ['المجسّم ثلاثي الأبعاد', 'للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة.', 'ابحث: الاسم بالعربي أو الإنجليزي، أو رقم ATA'];
    const ov = await pg.evaluate(() => { const j = JSON.parse(dlrUnz(ILDATA.z, ILDATA.n)), d = Object.assign({}, j.d || {}), out = [];
      (IL.extra || []).forEach(p => { const h = ilH(ilC(p[0])); if (h in d && d[h] !== p[1]) out.push(p[0]); d[h] = p[1]; });
      setAc('a380'); const air = C7_EN.filter(([ar]) => { const h = ilH(ilC(ar)); return h in d && ilT(ar) !== d[h]; }).map(p => p[0]);
      return { out, air, n: C7_EN.length }; });
    ok(ov.out.every(a => OLD.includes(a)), 'no registered English pair replaces an existing translation: ' + JSON.stringify(ov.out.filter(a => !OLD.includes(a))));
    ok(ov.n > 100 && ov.air.length === 0, `on an airliner, none of the ${ov.n} Cessna pairs changes a translation: ` + JSON.stringify(ov.air));
    const tr = await pg.evaluate(() => { const r = {}; for (const ac of ['a380', 'c172']) { setAc(ac); r[ac] = [ilT('مخروط المروحة'), ilT('دوران المروحة')]; } return r; });
    ok(tr.a380[0] === 'Fan spinner' && tr.a380[1] === 'Fan rotation', 'A380 in English keeps «Fan spinner» and «Fan rotation»: ' + JSON.stringify(tr.a380));
    ok(tr.c172[0] === 'Propeller spinner' && tr.c172[1] === 'Propeller turning', 'the Cessna in English says «Propeller spinner» and «Propeller turning»: ' + JSON.stringify(tr.c172));
    // a Cessna text the dictionary has no entry for as a whole and can only half translate (it knows «انهيار» alone): the Cessna's
    // English on every aircraft, while the whole word keeps the dictionary's
    const half = await pg.evaluate(() => { c7Extra([['انهيار: زززز ججج', 'Stall: test words']]); const r = {}; for (const ac of ['a380', 'c172']) { setAc(ac); r[ac] = [ilT('انهيار: زززز ججج'), ilT('انهيار')]; } return r; });
    ok(half.a380[0] === 'Stall: test words' && half.c172[0] === 'Stall: test words' && half.a380[1] === half.c172[1] && !/[\u0621-\u064A]/.test(half.a380[1]), 'a Cessna text the dictionary only half translates reads in the Cessna\'s English on every aircraft: ' + JSON.stringify(half));
    ok(await pg.evaluate('C7D.parts.every(r=>ilT(r[1])===r[2])'), 'on the Cessna every part name is its catalog English name');
    // the parts library on the Cessna: the browse line and the group titles in English
    await pg.evaluate('setAc("c172"); setTab("parts")'); await pg.waitForTimeout(700);
    const AR = /[\u0600-\u06FF]/;
    const sub = await pg.evaluate('(document.querySelector("#uiPB .uiBt small")||{}).textContent||""'); ok(sub && !AR.test(sub), 'English: the browse line has no Arabic: ' + sub);
    await pg.evaluate('document.querySelector("#uiPB [data-uibrowse]").click()'); await pg.waitForTimeout(600);
    const gt = await pg.evaluate('[...document.querySelectorAll("#uiPB .uiGh b")].map(e=>e.textContent)');
    ok(gt.length === CNT.GROUPS && gt.every(t => t && !AR.test(t)), `English: the ${CNT.GROUPS} Cessna group titles are English: ` + JSON.stringify(gt.filter(t => AR.test(t))));
    await pg.evaluate('document.querySelector("#uiPB [data-uihome]").click()'); await pg.waitForTimeout(300);
    // E1 in English: the lab's button and box
    await pg.evaluate('c7xLab(true)'); await pg.waitForTimeout(500);
    { const t = await pg.evaluate('[document.getElementById("bLab").textContent,document.getElementById("c7xBox").innerText,getComputedStyle(document.getElementById("c7xBox")).direction]');
      ok(t[0] === 'Engine lab' && t[1] && !AR.test(t[1]) && t[2] === 'ltr', 'English: the engine lab button and box are English, left to right: ' + JSON.stringify(t)); }
    await pg.evaluate('c7xLab(false)'); await pg.waitForTimeout(300);
    await pg.evaluate('c7xCut(true)'); await pg.waitForTimeout(500);
    { const t = await pg.evaluate('[document.getElementById("bCut").textContent,document.getElementById("c7xBox").innerText,document.querySelector("#c7xBox .c7xRng").textContent]');
      ok(t[0] === 'Cutaway' && t[1] && !AR.test(t[1]) && t[2] === 'Cut position', 'English: the cutaway button, box and slider name are English: ' + JSON.stringify(t)); }
    await pg.evaluate('c7xCut(false)'); await pg.waitForTimeout(300);
    await pg.evaluate('c7xTour("engine")'); await pg.waitForTimeout(700);
    { const t = await pg.evaluate('[document.getElementById("c7xBox").innerText,getComputedStyle(document.getElementById("c7xBox")).direction,document.querySelector("#c7xTour option[value=\\"engine\\"]").textContent,(document.querySelector("#c7xBox [data-c7lesson]")||{}).textContent]');
      ok(t[0] && !AR.test(t[0]) && /1\/5/.test(t[0]) && t[1] === 'ltr' && t[2] === 'Inside the IO-360 engine' && /^Lesson: /.test(t[3] || ''), 'English: the tour box, its menu entry and its lesson link are English, left to right: ' + JSON.stringify(t)); }
    await pg.evaluate('ilSetLang("ar")'); await pg.waitForTimeout(500);
    ok(await pg.evaluate('/[\\u0600-\\u06FF]/.test(document.querySelector("#c7xBox .c7xTour p").textContent)'), 'the tour box speaks Arabic again after the switch back');
    await pg.evaluate('ilSetLang("en"); c7xTourEnd()'); await pg.waitForTimeout(400);
    // the five Cessna part animations: label and description in English
    for (const id of ['c7_aileron', 'c7_elevator', 'c7_rudder', 'c7_wing_flaps', 'c7_propeller']) { await pg.evaluate(`select(${JSON.stringify(id)})`); await pg.waitForTimeout(500);
      const a = await pg.evaluate('[(document.getElementById("aLbl")||{}).textContent||"",(document.getElementById("aDesc")||{}).textContent||""]');
      ok(a[0] && a[1] && !AR.test(a[0] + a[1]), `English ${id} animation label and description: ` + JSON.stringify(a)); }
    // the free function line stays Arabic: in English the card says so right under it, on a Cessna part only
    // (the propeller has its function_en now: it is set aside while the card is drawn, as fl() below does)
    await pg.evaluate('window.__sumEn=PARTS.c7_propeller.sumEn; PARTS.c7_propeller.sumEn=""; select("c7_propeller")'); await pg.waitForTimeout(500);
    ok(await pg.evaluate('(()=>{ const n=document.getElementById("c7ArNote"); PARTS.c7_propeller.sumEn=window.__sumEn; return !!n&&n.previousElementSibling===document.getElementById("cSum")&&/Arabic only/.test(n.textContent); })()'), 'English Cessna card: «Arabic only for now» under the Arabic function line');
    // that line is its whole Arabic, marked lang="ar" dir="rtl" and kept from the page dictionary, never half English (the battery's read
    // «Main battery: تشغّل بادئ التشغيل, …» left to right), its lines from the right edge; back in Arabic it is the plain text again. (Its function_en is set aside while
    // the card is drawn, so the check holds once the translations land: the dictionary then knows the whole line, the span must still win.)
    const fl = async (id) => { await pg.evaluate((k) => { window.__sumEn = PARTS[k].sumEn; PARTS[k].sumEn = ''; select(k); }, id); await pg.waitForTimeout(500);
      return pg.evaluate((k) => { const s = document.getElementById('cSum'), sp = s.firstElementChild, rg = document.createRange(), cs = getComputedStyle(s); if (sp) rg.selectNodeContents(sp); const rs = sp ? rg.getClientRects() : [], last = rs[rs.length - 1];
        const r = { id: k, want: PARTS[k].sum, t: s.textContent, kids: s.children.length, lang: sp && sp.getAttribute('lang'), dir: sp && getComputedStyle(sp).direction, skip: !!sp && sp.hasAttribute('data-il-skip'),
          note: !!document.getElementById('c7ArNote'), gap: last ? Math.round(s.getBoundingClientRect().right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth) - last.right) : -1 };
        PARTS[k].sumEn = window.__sumEn; return r; }, id); };
    for (const id of ['c7_battery', 'c7_propeller']) { const f = await fl(id);
      ok(f.t === f.want && f.kids === 1 && f.lang === 'ar' && f.dir === 'rtl' && f.skip && f.note && Math.abs(f.gap) < 2, `English ${id} card: the function line without its English is its whole Arabic, marked lang="ar" dir="rtl", from the right edge, the note under it ` + JSON.stringify(f)); }
    await pg.evaluate('ilSetLang("ar")'); await pg.waitForTimeout(600); const fa = await fl('c7_battery');
    ok(fa.t === fa.want && !fa.kids && !fa.note, 'Arabic battery card: the function line is the plain Arabic text, as before, no note ' + JSON.stringify(fa));
    await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(600); await pg.evaluate('select("c7_propeller")'); await pg.waitForTimeout(500);
    // with the detailed card shown (as /api/part/1 or the review copy draw it), the card still says it once
    ok(await pg.evaluate('(()=>{ document.getElementById("c7Det").innerHTML=c7CardHTML({status:"published",description_ar:"وصف"},{},"fetch"); return document.getElementById("card").textContent.split("Arabic only for now").length-1; })()') === 1, 'English Cessna card with its detailed block: «Arabic only for now» once');
    // a translated card (its *_en fields, synthetic here: the file's own English set aside by enStrip, then tests/lib/c7fixture.cjs enFill): the function line (function_en → C7D.parts r[10],
    // the page dictionary) and every section in English (lang="en"), no Arabic, no note; a section without its English stays Arabic, marked
    // lang="ar" dir="rtl", with the note once. The reviewers' claims (needs_review, never translated): in English, how many points are checked.
    { const CF = require('./lib/c7fixture.cjs'), PC = CF.enFill(CF.enStrip(JSON.parse(fs.readFileSync(path.join(ROOT, 'content/c172/parts/propeller.json'), 'utf8')))), FF = CF(['E001']).facts;
      const PCa = JSON.parse(JSON.stringify(PC)); delete PCa.location_en;
      await pg.evaluate(() => { const P = PARTS.c7_propeller, fn = 'Synthetic English function of the propeller.'; c7Extra([[P.sum, fn]], true); P.sumEn = fn; select('c7_propeller'); }); await pg.waitForTimeout(600);
      const cd = await pg.evaluate((o) => { window.__cd = { sum: document.getElementById('cSum').textContent, noteFn: !!document.getElementById('c7ArNote') }; document.getElementById('c7Det').innerHTML = c7CardHTML(o.PC, o.FF, 'fetch'); }, { PC, FF })
        .then(() => pg.waitForTimeout(400)).then(() => pg.evaluate((nrN) => { const box = document.getElementById('c7Det'), cl = box.cloneNode(true); cl.querySelectorAll('[lang=ar]').forEach((e) => e.remove());
          return Object.assign(window.__cd, { en: box.querySelectorAll('div[data-il-skip][lang=en]:not(.c7chips)').length, ar: (cl.textContent.match(/\S*[\u0600-\u06FF]\S*/g) || []).slice(0, 5), note: document.getElementById('card').textContent.split('Arabic only for now').length - 1,
            nr: box.querySelectorAll('[lang=ar][dir=rtl]').length, nrN, nrT: box.textContent, desc: ((box.querySelector('[data-il-skip][lang=en] p') || {}).textContent || '').trim(), dir: getComputedStyle(box.querySelector('[data-il-skip][lang=en]')).direction }); }, (PC.needs_review || []).length));
      Object.assign(cd, await pg.evaluate((o) => { const box = document.getElementById('c7Det'), nr = box.querySelectorAll('[lang=ar][dir=rtl]').length; box.innerHTML = c7CardHTML(o.PCa, o.FF, 'fetch');
        return { note2: document.getElementById('card').textContent.split('Arabic only for now').length - 1, loc: box.querySelectorAll('[data-il-skip][lang=ar][dir=rtl]').length - nr }; }, { PCa, FF }));
      ok(cd.sum === 'Synthetic English function of the propeller.' && !cd.noteFn, 'English card: the function line in its English (function_en), no note under it ' + JSON.stringify([cd.sum, cd.noteFn]));
      ok(cd.en === 4 + (cd.nrN ? 1 : 0) && !cd.ar.length && !cd.note && !cd.nr && (!cd.nrN || cd.nrT.includes(cd.nrN + ' points of this card are still being checked')) && /^Synthetic English/.test(cd.desc) && cd.dir === 'ltr', 'English card (its English given): description, location, inspection and pilot notes in English, left to right, no Arabic, no note ' + JSON.stringify(cd));
      ok(cd.note2 === 1 && cd.loc === 1, 'English card without its location\'s English: that section in Arabic (marked), the note once ' + JSON.stringify([cd.note2, cd.loc]));
      // the headings and the chip rows (related parts, lessons) read left to right in English: the lesson chip «E089 <title>» with its id on
      // the left (it read «… (ATA / 61)E089» right to left), the related chips from the left edge; in Arabic they carry no dir or lang, as before
      const cw = await pg.evaluate((o) => { const box = document.getElementById('c7Det'); box.innerHTML = c7CardHTML(o.PC, o.FF, 'fetch');
        return new Promise((res) => setTimeout(() => { const hs = [...box.querySelectorAll('h3')], ch = [...box.querySelectorAll('.c7chips')], lb = box.querySelector('.c7chips [data-c7lesson]'), b = lb && lb.querySelector('bdi'), r = document.createRange();
          if (lb) { r.setStartAfter(b); r.setEnd(lb, lb.childNodes.length); }
          const rel = box.querySelector('.c7chips .uiRel'), rb = rel && rel.parentElement.getBoundingClientRect(), rr = rel && rel.getBoundingClientRect();
          res({ h: hs.length, hl: hs.every((x) => x.getAttribute('dir') === 'ltr' && x.getAttribute('lang') === 'en' && getComputedStyle(x).direction === 'ltr'), c: ch.length,
            cl: ch.every((x) => x.getAttribute('dir') === 'ltr' && x.getAttribute('lang') === 'en' && getComputedStyle(x).direction === 'ltr'), idLeft: !!(b && b.getBoundingClientRect().right <= r.getBoundingClientRect().left + 1),
            relStart: !!rr && Math.abs(rr.left - rb.left) < 2, chip: lb ? lb.textContent : '', gap: lb ? Math.round(r.getBoundingClientRect().left - b.getBoundingClientRect().right) : -1, ar: ((hs.map((x) => x.textContent).join(' ') + ' ' + ch.map((x) => x.textContent).join(' ')).match(/\S*[؀-ۿ]\S*/g) || []).slice(0, 3) }); }, 300)); }, { PC, FF });
      ok(cw.h >= 5 && cw.hl && cw.c === 2 && cw.cl && cw.idLeft && cw.relStart && /^E089 \S/.test(cw.chip) && !cw.ar.length, 'English card: its headings and chip rows read left to right, the lesson chip «E089 …» with its id on the left ' + JSON.stringify(cw));
      // (and the lesson chip keeps a gap between its id and its title, in both languages: the chip is a flex box, which drops the space)
      ok(cw.gap >= 4, 'English card: the lesson chip «E089 …» has a gap between its id and its title ' + JSON.stringify([cw.chip, cw.gap]));
      const arCard = await pg.evaluate((o) => { ilSetLang('ar'); const h = c7CardHTML(o.PC, o.FF, 'fetch'), box = document.getElementById('c7Det'); box.innerHTML = h;
        const lb = box.querySelector('.c7chips [data-c7lesson]'), b = lb && lb.querySelector('bdi'), r = document.createRange(); if (lb) { r.setStartAfter(b); r.setEnd(lb, lb.childNodes.length); }
        window.__arGap = lb ? Math.round(b.getBoundingClientRect().left - r.getBoundingClientRect().right) : -1; ilSetLang('en'); return h; }, { PC, FF }); await pg.waitForTimeout(600);
      ok(await pg.evaluate('window.__arGap') >= 4, 'Arabic card: the lesson chip keeps a gap between its id and its title ' + await pg.evaluate('window.__arGap'));
      ok(!/ dir="ltr"| lang="en"/.test(arCard) && (arCard.match(/<h3>/g) || []).length >= 5 && arCard.includes('<div class="c7chips">') && arCard.includes('<div class="c7chips" data-il-skip>'), 'Arabic card: its headings and chip rows carry no dir or lang (as before) ' + arCard.slice(0, 120));
      await pg.evaluate(() => { PARTS.c7_propeller.sumEn = ''; }); }
    // the card's group badge and a lock box read in the language's own direction inside the RTL card
    await pg.evaluate('select("c7_propeller")'); await pg.waitForTimeout(600);
    const bd = await pg.evaluate(() => { const i = document.querySelector('#uiCardMeta .c7grp > span'); if (!i) return null; const b = i.querySelector('bdi'), r = document.createRange(); r.selectNodeContents(i.firstChild);
      return { t: i.textContent, dir: getComputedStyle(i).direction, groupLeftOfLetter: r.getBoundingClientRect().right <= b.getBoundingClientRect().left + 1 }; });
    ok(bd && bd.t === 'Group K · Propeller' && bd.dir === 'ltr' && bd.groupLeftOfLetter, 'English group badge reads «Group K · Propeller» left to right: ' + JSON.stringify(bd));
    // the card's English sub-line (#cEn) repeats the translated name above it: hidden in English (the Cessna, the A380's «Fan & spinner»), and
    // shown again for a part whose sub-line differs (it read «Spark plug» over «Spark plug»; ilDup, 138)
    { const cn = async (id) => { await pg.evaluate((i) => select(i), id); await pg.waitForTimeout(500); return pg.evaluate(() => { const t = document.getElementById('cTitle'), e = document.getElementById('cEn'); return [t.textContent, e.textContent, e.getClientRects().length > 0]; }); };
      const sp = await cn('c7_spark_plug'); await pg.evaluate('setAc("a380"); setTab("parts")'); await pg.waitForTimeout(500); const fan0 = await cn('eng_fan'), sl = await cn('slats'), fan1 = await cn('eng_fan');
      await pg.evaluate('setAc("c172"); setTab("parts")'); await pg.waitForTimeout(800);
      ok(sp[0] === 'Spark plug' && !sp[2] && fan0[0] === fan0[1] && !fan0[2] && sl[0] !== sl[1] && sl[2] && !fan1[2], 'English card: the English sub-line is hidden where it repeats the name (Cessna, A380), shown where it differs ' + JSON.stringify([sp, fan0, sl, fan1])); }
    // the English function line and a state line of the card read left to right inside the RTL card: from its left edge, the final period
    // at the end (IL_CSS_EN's unicode-bidi:plaintext on p and .status; c7Note's dir="ltr": the flex row «Sign in to see the detailed card.»
    // started from the right edge)
    { await pg.evaluate('select("c7_oil_filter")'); await pg.waitForTimeout(500);
      await pg.evaluate(() => document.getElementById('c7Det').insertAdjacentHTML('afterbegin', c7Note('in'))); await pg.waitForTimeout(300);
      const ln = await pg.evaluate(() => [document.getElementById('cSum'), document.querySelector('#c7Det .c7st')].map((e) => { if (!e) return null; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), ns = []; let n; while ((n = w.nextNode())) if (n.data.trim()) ns.push(n);
        const a = ns[0], z = ns[ns.length - 1], ai = a.data.search(/\S/), zi = z.data.replace(/\s+$/, '').length - 1, rc = (n, i) => { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); return r.getBoundingClientRect(); };
        const b = e.getBoundingClientRect(), pl = parseFloat(getComputedStyle(e).paddingLeft) || 0, f = rc(a, ai), l = rc(z, zi), p = zi > 0 ? rc(z, zi - 1) : l;
        return { t: e.textContent.trim().slice(0, 40), left: Math.round(f.left - b.left - pl), dot: z.data.trim().slice(-1), dotEnd: l.left >= p.right - 1 }; }));
      ok(ln.every((x) => x && x.left <= 2 && x.dot === '.' && x.dotEnd) && /^A filter/.test(ln[0].t) && /^Sign in/.test(ln[1].t), 'English card: the function line and a state line read left to right from the left edge, the period at the end ' + JSON.stringify(ln));
      await pg.evaluate('select("c7_propeller")'); await pg.waitForTimeout(400); }
    await pg.evaluate('setAc("a380"); setTab("parts")'); await pg.waitForTimeout(500);
    const lk = await pg.evaluate(() => { const id = Object.keys(PARTS).find(k => PARTS[k].parent && partVisible(k)); select(id); const l = document.querySelector('#card .acLock'); return l ? { dir: getComputedStyle(l).direction, t: l.textContent.trim().slice(0, 60) } : { id }; });
    ok(lk.dir === 'ltr', 'English lock box on the card is left to right: ' + JSON.stringify(lk));
    ok(await pg.evaluate('!document.getElementById("c7ArNote")'), 'English airliner card: no Cessna «Arabic only» note');
    await pg.evaluate('setAc("a380"); setTab("parts"); select("eng_fan")'); await pg.waitForTimeout(800);
    const fan = await pg.evaluate('(document.getElementById("aLbl")||{}).textContent||""'); ok(/Fan rotation/.test(fan), 'A380 eng_fan animation label in English: ' + fan);
    // production (every Cessna lesson a draft): the index pills' «قيد المراجعة» tooltip in English too
    await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(500); await pg.evaluate('lrnOpen("c7e",0,false)'); await pg.waitForTimeout(500);
    const rvt = await pg.evaluate(() => { const p = [...document.querySelectorAll('#lIdx [data-rv]')]; return { n: p.length, t: [...new Set(p.map((b) => b.getAttribute('title')))] }; });
    ok(rvt.n === CNT.ENG && rvt.t.join() === 'Under review', 'English: the pills of lessons under review carry the tooltip «Under review» ' + JSON.stringify(rvt));
    errs.forEach(e => ok(false, 'English: ' + e)); await ctx.close(); }

  // 4. the Cessna lessons in the Lessons tab as the owner's private review copy shows them (C3). The test makes the website build a
  // review copy (BIRJIS_C172.full) and hands it a fixture built from content/ (tests/lib/c7fixture.cjs): the text itself is never in
  // src/ or a dist copy. The article: the library's header, star and navigation, module / level / minutes, the draft badge,
  // render.mjs's pieces without its own quiz, then the library quiz (done-marking, spaced review), tutor, note, sources, notice.
  // (the lessons as drawn before they have any English: their own English, written since, is set aside here; the English checks below give
  // each one the English they test, tests/lib/c7fixture.cjs enFill)
  { const FIX = require('./lib/c7fixture.cjs')(['E001', 'E002', 'E023', 'P001', 'P008']); for (const k of Object.keys(FIX.lessons)) FIX.lessons[k] = require('./lib/c7fixture.cjs').enStrip(FIX.lessons[k]);
    const theme = async (pg, t) => pg.evaluate((t) => { document.documentElement.dataset.theme = t; const pr = document.createElement('div'); pr.style.cssText = 'background:var(--panel);color:var(--ink)'; document.body.appendChild(pr);
      const cs = getComputedStyle(pr), want = [cs.backgroundColor, cs.color]; pr.remove();
      const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number), lum = (c) => { const v = rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
      const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const obj = document.querySelector('#lArt .c7l .objectives'), p = document.querySelector('#lArt .c7l .lbody p'), m = document.querySelector('#lArt .c7lmeta');
      const ob = obj ? getComputedStyle(obj).backgroundColor : '', pc = p ? getComputedStyle(p).color : '';
      return { t, panel: ob === want[0], ink: pc === want[1], c1: +cr(pc, ob).toFixed(2), c2: m ? +cr(getComputedStyle(m).color, getComputedStyle(document.body).backgroundColor).toFixed(2) : 0 }; }, t);
    for (const vp of [{ width: 360, height: 760 }, { width: 320, height: 640 }]) {
      const W = vp.width, api = [];
      const { pg, ctx, errs } = await page(async (pg) => { pg.on('request', (q) => { if (/\/api\/lesson\//.test(q.url())) api.push(q.url()); }); await pg.addInitScript(() => { window.BIRJIS_C172 = { full: true }; }); }, vp);
      await pg.evaluate((F) => { C7_INLINE.lessons = F; }, FIX);
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(800);
      await pg.evaluate('document.querySelector(\'.lbk[data-book="c7e"]\').click()'); await pg.waitForTimeout(600);
      const a = await pg.evaluate(() => { const art = document.getElementById('lArt'), q = (s) => art.querySelector(s), L = LESSONS.c7e[0];
        const seq = ['.c7l .lbody', '.lquiz', '#lTut', '.lnotebox', '.c7lsrc .sources', '.c7ldisc', '.lnav'].map(q), inOrder = seq.every(Boolean) && seq.every((e, i) => !i || (seq[i - 1].compareDocumentPosition(e) & 4));
        return { st: c7State('lesson', 'E001'), at: [LRN.book, LRN.i], h3: (q('.lhd h3') || {}).textContent, star: !!q('.lhd [data-star="l:c7e:0"]'), meta: (q('.c7lmeta') || {}).textContent || '',
          badge: (q('.uiBadge.c7draft') || {}).textContent || '', obj: !!q('.c7l .objectives li'), blocks: art.querySelectorAll('.c7l .lbody > *').length, skip: !!q('.c7l[data-il-skip]'),
          v2quiz: !!q('.c7l .quiz, .c7l fieldset, .c7l input[type=radio]'), rev: art.querySelectorAll('.c7l .review li').length, nrev: (L._doc.needs_review || []).length, lq: art.querySelectorAll('.lquiz .lq').length, nq: L.quiz.length, why: L.quiz.every((x) => typeof x.why === 'string' && !/[<>]/.test(x.why) && x.why.length > 10),
          inOrder, disc: (q('.c7ldisc') || {}).textContent || '', src: art.querySelectorAll('.c7lsrc .sources li').length, nav: art.querySelectorAll('.lnav [data-nav]').length,
          sep: document.querySelectorAll('#lIdx .c7mh').length, mods: new Set(C7D.lessons.filter((r) => r[1] === 'engineer').map((r) => r[2])).size, pick: document.querySelectorAll('#c7Pick select option').length,
          pickShown: (() => { const s = document.querySelector('#c7Pick select'); return !!s && s.getBoundingClientRect().width > 0; })(), canvas: !!q('#lCv') }; });
      ok(a.st === 'inline' && a.at.join() === 'c7e,0', `${W}px review mode: the engineer book opens its first lesson inline ` + JSON.stringify([a.st, a.at]));
      ok(a.h3 === await pg.evaluate('C7D.lessons[0][3]'), `${W}px: the lesson header carries its title: ` + a.h3);
      ok(a.star, `${W}px: the star of the lesson (atlas-fav key l:c7e:0)`);
      ok(/الوحدة\s*E1/.test(a.meta) && /المستوى: (مبتدئ|متوسط|متقدم)/.test(a.meta) && /\d+\s*دقيقة/.test(a.meta), `${W}px: module, level and minutes under the title: ` + a.meta);
      ok(a.badge === 'مسودة قيد المراجعة', `${W}px: the draft badge: ` + a.badge);
      ok(a.obj && a.blocks >= 3 && a.skip && !a.v2quiz && a.canvas, `${W}px: render.mjs's objectives and body inside .c7l[data-il-skip], without its own quiz; the lesson's lab canvas above them ` + JSON.stringify([a.obj, a.blocks, a.skip, a.v2quiz, a.canvas]));
      ok(a.nrev > 0 && a.rev === a.nrev, `${W}px review copy: the «قيد التحقق» list of reviewer notes is there for the owner (${a.rev} of ${a.nrev}); the website never shows it to a student (regression)`);
      ok(a.lq === a.nq && a.nq >= 3 && a.why, `${W}px: the library quiz holds the lesson's ${a.nq} questions, each explanation plain text (${a.lq})`);
      ok(a.inOrder, `${W}px: body, quiz, tutor, note, sources, notice, navigation in that order`);
      ok(a.disc === 'للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة' && a.src >= 1 && a.nav === 2, `${W}px: the sources, the learning-only notice and the two navigation buttons ` + JSON.stringify([a.disc, a.src, a.nav]));
      // a unit that got lessons later is one unit in the index and in «next»/«previous», while each lesson keeps its place in the book (progress is saved by it)
      const od = await pg.evaluate(() => ['c7e', 'c7p'].map((b) => { const L = LESSONS[b], o = lesOrd(b), u = (i) => +L[i].mod.slice(1), t = b === 'c7e' ? 'engineer' : 'pilot';
        return [L.length, new Set(o).size, o.every((i, k) => !k || u(o[k - 1]) < u(i) || (u(o[k - 1]) === u(i) && o[k - 1] < i)), o.every((i, k) => lesNo(b, i) === k + 1 && lesStep(b, i, 1) === (k + 1 < o.length ? o[k + 1] : -1) && lesStep(b, i, -1) === (k ? o[k - 1] : -1)), L.map((l) => l.id).join() === C7D.lessons.filter((r) => r[1] === t).map((r) => r[0]).join()]; }));
      ok(od.every((x) => x[0] === x[1] && x[2] && x[3] && x[4]), `${W}px: lessons are read unit by unit and keep their saved places ` + JSON.stringify(od));
      ok(a.sep === a.mods && a.pick === a.mods && a.pickShown, `${W}px: one separator per module in the index (${a.sep}) and the phone module picker (${a.pick} of ${a.mods}, shown ${a.pickShown})`);
      // a fact that is not verified is never written out: its place reads «قيد التحقق»; a verified one shows its value
      await pg.evaluate('lrnOpen("c7e",22,false)'); await pg.waitForTimeout(400);
      const fx = await pg.evaluate(() => { const F = C7D.facts, out = { ver: 0, held: 0, bad: [] }; document.querySelectorAll('#lArt .fact[data-k]').forEach((e) => { const f = F[e.dataset.k], t = e.textContent.trim();
        if (f && f.status === 'verified') { out.ver++; if (t !== C7R.factText(f)) out.bad.push(e.dataset.k + '=' + t); } else { out.held++; if (t !== 'قيد التحقق') out.bad.push(e.dataset.k + '=' + t); } }); return out; });
      ok(fx.ver > 0 && !fx.bad.length, `${W}px E023: verified facts show their value, the rest «قيد التحقق» (${fx.ver} verified, ${fx.held} held) ${fx.bad.join(' ')}`);
      // a quiz choice keeps the spaces around a Latin run (render.mjs's <bdi>): the Cessna quiz buttons lay their text out inline, not as
      // flex items, which would drop them («منFAAعن»)
      await pg.evaluate('lrnOpen("c7e",1,false)'); await pg.waitForTimeout(300);
      const qc = await pg.evaluate(() => { const bs = [...document.querySelectorAll('#lArt .c7lq .lqo .btn')], wb = bs.filter((b) => / <bdi/.test(b.innerHTML));
        return { n: bs.length, flex: bs.filter((b) => /flex/.test(getComputedStyle(b).display)).length, wb: wb.length, glued: wb.filter((b) => [...b.querySelectorAll('bdi')].some((x) => / $/.test((x.previousSibling || {}).data || '') && !b.innerText.includes(' ' + x.textContent))).map((b) => b.innerText) }; });
      ok(qc.n > 0 && !qc.flex && qc.wb > 0 && !qc.glued.length, `${W}px E002: the quiz choices keep their spaces around Latin words (${qc.wb} with a <bdi>, ${qc.flex} flex) ${qc.glued.join(' | ')}`);
      // a quiz question that cites a fact still under review in its stem or a choice is left out (every choice would read «قيد التحقق»)
      // (the test itself holds the fact of one question, whatever the facts' state is today, and gives it back)
      const HK = FIX.lessons.P008.quiz.map((q) => (JSON.stringify([q.q_ar, q.choices_ar]).match(/\{\{fact:([a-z0-9_.]+)/) || [])[1]).find(Boolean), hold = (k, st) => pg.evaluate(([k, st]) => { const w = C7D.facts[k].status; for (const R of [C7D.facts, C7L_IN.facts]) if (R && R[k]) R[k].status = st; c7lFill(LESSONS.c7p[7], c7lInline('P008')); return w; }, [k, st]), was = await hold(HK, 'needs_review');
      await pg.evaluate('lrnOpen("c7p",7,false)'); await pg.waitForTimeout(300);
      const hq = await pg.evaluate((L) => { const F = C7D.facts, held = (t) => [...String(t).matchAll(/\{\{fact:([a-z0-9_.]+)\}\}/g)].some((m) => !F[m[1]] || F[m[1]].status !== 'verified');
        return { all: L.quiz.length, keep: L.quiz.filter((q) => ![q.q_ar, ...q.choices_ar].some(held)).length, shown: document.querySelectorAll('#lArt .lquiz .lq').length, nr: [...document.querySelectorAll('#lArt .lquiz .lq')].filter((e) => /قيد التحقق/.test(e.textContent)).length }; }, FIX.lessons.P008);
      ok(hq.all === 5 && hq.keep >= 1 && hq.keep < hq.all && hq.shown === hq.keep && !hq.nr, `${W}px P008: the quiz leaves out the questions built on facts under review (${hq.shown} of ${hq.all} shown, ${hq.nr} with «قيد التحقق»)`); await hold(HK, was);
      // the module picker opens the first lesson of the chosen module (back in the engineer's book, which P008 above left)
      await pg.evaluate('lrnOpen("c7e",1,false)'); await pg.waitForTimeout(300);
      const m3 = await pg.evaluate(() => { const s = document.querySelector('#c7Pick select'), o = s.options[2]; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); return +o.value; }); await pg.waitForTimeout(400);
      ok(await pg.evaluate('LRN.book+":"+LRN.i') === 'c7e:' + m3 && await pg.evaluate(`LESSONS.c7e[${m3}].mod`) === 'E3', `${W}px: the module picker opens module E3's first lesson (c7e:${m3})`);
      // the library quiz: a wrong answer is recorded for spaced review; all right marks the lesson done
      await pg.evaluate('lrnOpen("c7e",0,false)'); await pg.waitForTimeout(400);
      const ans = await pg.evaluate('LESSONS.c7e[0].quiz.map(q=>q.a)');
      await pg.click(`#lArt .lquiz [data-q="0"][data-o="${ans[0] === 0 ? 1 : 0}"]`); await pg.waitForTimeout(150);
      const s1 = await pg.evaluate(() => ({ srs: !!STUDY.srs['c7e:0:0'], ls: /"c7e:0:0"/.test(localStorage.getItem('atlas-srs') || ''), done: LDONE.has('c7e:0'), why: (document.getElementById('lqa0') || {}).textContent || '' }));
      ok(s1.srs && s1.ls && !s1.done && /^ليس تماماً\. /.test(s1.why), `${W}px: a wrong answer adds an atlas-srs entry (c7e:0:0) and shows the explanation ` + JSON.stringify(s1).slice(0, 200));
      for (let qi = 0; qi < ans.length; qi++) { await pg.click(`#lArt .lquiz [data-q="${qi}"][data-o="${ans[qi]}"]`); await pg.waitForTimeout(80); }
      const s2 = await pg.evaluate(() => ({ done: LDONE.has('c7e:0'), ls: JSON.parse(localStorage.getItem('atlas-lrn-done') || '[]').includes('c7e:0'), pill: (document.querySelector('#lIdx [data-li="0"]') || {}).className || '', due: srsDue().includes('c7e:0:0') }));
      ok(s2.done && s2.ls && /dn/.test(s2.pill) && s2.due, `${W}px: all right marks c7e:0 done (LDONE, atlas-lrn-done, ✓ in the index) and its question is due for review ` + JSON.stringify(s2));
      // the student's note on a Cessna lesson is kept under its lesson key, like a library lesson's
      await pg.evaluate(() => { const d = document.querySelector('#lArt .lnotebox'); if (d) d.open = true; }); await pg.waitForTimeout(100);
      const nt = await pg.evaluate(() => { const t = document.querySelector('#lArt .lnotebox textarea'); if (!t) return null; t.value = 'ملاحظة اختبار'; t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true })); return true; }); await pg.waitForTimeout(700);
      ok(nt && await pg.evaluate('(JSON.parse(localStorage.getItem("atlas-notes")||"{}")["l:c7e:0"]||"").includes("ملاحظة اختبار")'), `${W}px: the note box keeps the Cessna lesson's note in atlas-notes under l:c7e:0`);
      // no sideways scroll: the page and every box of the article stay inside the screen
      for (const id of [[0, 'E001'], [22, 'E023']]) { await pg.evaluate(`lrnOpen("c7e",${id[0]},false)`); await pg.waitForTimeout(300);
        const sc = await pg.evaluate(() => { const out = []; document.querySelectorAll('#lArt, #lArt *, #c7Pick, #c7Pick *, #lIdx').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > innerWidth + 1)) out.push((e.className || e.tagName) + ':' + Math.round(r.left) + '..' + Math.round(r.right)); });
          return { doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, w: innerWidth, out: out.slice(0, 5) }; });
        ok(sc.doc <= sc.w && sc.body <= sc.w && !sc.out.length, `${W}px ${id[1]}: no sideways scroll; the article, the picker and the index strip stay inside the screen ` + JSON.stringify(sc)); }
      await pg.evaluate('lrnOpen("c7e",0,false)'); await pg.waitForTimeout(300);
      for (const t of ['dark', 'light']) { const th = await theme(pg, t);
        ok(th.panel && th.ink && th.c1 >= 4.5 && th.c2 >= 4.5, `${W}px ${t}: the lesson's boxes and text use the app's colours, readable (${JSON.stringify(th)})`); }
      ok(!api.length, `${W}px review mode: no request to /api/lesson/ ` + api.join(' '));
      if (W === 360) {
        // wide screen: the index is a grid with the module separators; the picker is for phones only
        await pg.setViewportSize({ width: 1280, height: 800 }); await pg.waitForTimeout(300);
        const wd = await pg.evaluate(() => { const s = document.querySelector('#c7Pick .c7pk'), h = document.querySelector('#lIdx .c7mh:nth-of-type(2)'), g = document.getElementById('lIdx');
          return { pk: s ? getComputedStyle(s).display : '?', grid: getComputedStyle(g).display, full: h ? Math.abs(h.getBoundingClientRect().width - g.getBoundingClientRect().width) < 4 : false }; });
        ok(wd.pk === 'none' && wd.grid === 'grid' && wd.full, '1280px: the index grid with full-width module separators, no picker ' + JSON.stringify(wd));
        // the index is far taller than the screen there: a pill near its top brings its lesson (far below) into view, under the sticky tab bar
        await pg.evaluate(() => document.querySelector('#lIdx [data-li="2"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300);
        const rv0 = await pg.evaluate(() => Math.round(document.getElementById('lArt').getBoundingClientRect().top));
        await pg.click('#lIdx [data-li="2"]'); await pg.waitForTimeout(1500);
        const rv = await pg.evaluate(() => ({ at: LRN.i, top: Math.round(document.getElementById('lArt').getBoundingClientRect().top), tabs: Math.round(document.querySelector('.tabs').getBoundingClientRect().bottom), ih: innerHeight }));
        ok(rv0 > rv.ih && rv.at === 2 && rv.top >= rv.tabs - 1 && rv.top <= rv.ih * 0.6, `1280px: a click on pill 3 of the long index brings its lesson into view, below the tab bar (article top ${rv0} before) ` + JSON.stringify(rv));
        await pg.evaluate('lrnOpen("c7e",0,false)'); await pg.waitForTimeout(300);
        await pg.setViewportSize(vp); await pg.waitForTimeout(200);
        // E001 in Arabic as drawn before it has any English: the same bytes once its English is there (below)
        const ar0 = await pg.evaluate(() => { const f = document.querySelector('#lArt figure[data-motion]'); if (f && f._mo) { f._mo.pause(); f._mo.seek(0); } return [document.querySelector('#lArt .c7l').outerHTML, document.querySelector('#lArt .lquiz').outerHTML]; }); // the motion plays by itself: stopped at its first picture in both
        // English: titles in English, the module line in English, and one «Arabic only for now» line above the Arabic text
        await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(900);
        const en = await pg.evaluate(() => { const art = document.getElementById('lArt'); return { h3: (art.querySelector('.lhd h3') || {}).textContent || '', want: C7D.lessons[0][4], meta: (art.querySelector('.c7lmeta') || {}).textContent || '',
          ar: [...art.querySelectorAll('.c7lar')].map((e) => e.textContent), pill: (document.querySelector('#lIdx [data-li="1"]') || {}).textContent || '', want1: C7D.lessons[1][4],
          opt: (document.querySelector('#c7Pick option') || {}).textContent || '', badge: (art.querySelector('.c7draft') || {}).textContent || '', disc: (art.querySelector('.c7ldisc') || {}).textContent || '' }; });
        ok(en.h3 === en.want && en.pill.includes(en.want1), 'English: the lesson and the index show the English titles ' + JSON.stringify([en.h3, en.pill]));
        // the header's English sub-line (.len) repeats the English title: hidden in English, shown in Arabic (the useful English there)
        { const ln = () => pg.evaluate(() => { const l = document.querySelector('#lArt .lhd .len'); return [l && l.textContent, !!l && l.getClientRects().length > 0]; });
          const e = await ln(); await pg.evaluate('ilSetLang("ar")'); await pg.waitForTimeout(600); const a = await ln(); await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(600); const e2 = await ln();
          ok(e[0] === en.want && !e[1] && a[0] === en.want && a[1] && !e2[1], 'the lesson header: its English sub-line is hidden in English (it repeated the title), shown in Arabic ' + JSON.stringify([e, a, e2])); }
        // the review copy's «Being checked» list in English: the reviewers' claims stay Arabic, a fact under review in them reads «قيد التحقق»
        // (a run-up claim read «فحص المغناطيسين عند being checked»)
        { await pg.evaluate((d) => { C7L_IN.lessons.E071 = d; c7lFill(LESSONS.c7e[70], c7lInline('E071')); }, (() => { const d = require('./lib/c7fixture.cjs')(['E071']).lessons.E071, n = d.needs_review[0], t = 'فحص المغناطيسين عند {{fact:runup.mag_drop_max}}'; d.needs_review.push(typeof n === 'string' ? t : { ...n, claim_ar: t }); return d; })());   // its claims hold no fact any more: one is added here
          const RK = 'runup.mag_drop_max', hold71 = (st) => pg.evaluate(([k, st]) => { const w = C7D.facts[k].status; for (const R of [C7D.facts, C7L_IN.facts]) if (R && R[k]) R[k].status = st; c7lFill(LESSONS.c7e[70], c7lInline('E071')); return w; }, [RK, st]), w71 = await hold71('needs_review');   // held here by the test
          await pg.evaluate('lrnOpen("c7e",70,false)'); await pg.waitForTimeout(400);
          const rv = await pg.evaluate(() => ({ h: ((document.querySelector('#lArt .c7l .review h2') || {}).textContent || '').trim(), li: [...document.querySelectorAll('#lArt .c7l .review li')].map((x) => x.textContent) }));
          ok(/^Being checked/.test(rv.h) && rv.li.length && !rv.li.some((t) => /being checked/i.test(t)) && rv.li.some((t) => /قيد التحقق/.test(t)), 'English review copy, E071: the «Being checked» list keeps its Arabic claims whole, «قيد التحقق» inside them ' + JSON.stringify([rv.h, rv.li.slice(0, 1)])); await hold71(w71);
          await pg.evaluate('lrnOpen("c7e",0,false)'); await pg.waitForTimeout(300); }
        // every title in English, with an airliner on screen too (the airliner dictionary knows parts of some titles: «الحواجز والغطاء»)
        for (const bk of ['c7e', 'c7p']) { await pg.evaluate((bk) => lrnOpen(bk, 0, false), bk); await pg.waitForTimeout(300);
          const ar = await pg.evaluate(() => ({ ac: S.ac, n: document.querySelectorAll('#lIdx [data-li]').length, ar: [...document.querySelectorAll('#lIdx [data-li]')].filter((b) => /[\u0621-\u064A]/.test(b.textContent)).map((b) => b.textContent.slice(0, 50)) }));
          ok(ar.ac !== 'c172' && ar.n === (/P/i.test(bk) ? CNT.PIL : CNT.ENG) && !ar.ar.length, `English with the ${ar.ac} on screen: the ${bk} index shows all ${ar.n} titles in English ${JSON.stringify(ar.ar.slice(0, 4))}`); }
        await pg.evaluate('lrnOpen("c7e",0,false)'); await pg.waitForTimeout(300);
        ok(/^Module E1: Systems, documents and records \(ATA 00\/05\)/.test(en.meta) && /Level: (Beginner|Intermediate|Advanced)/.test(en.meta) && /\d+ min/.test(en.meta) && /^Module E1: /.test(en.opt), 'English: the module line (with its English title), level, minutes and picker ' + JSON.stringify([en.meta, en.opt]));
        // a pilot module (no ATA chapter) has its English title too, in the article and in the index separators
        await pg.evaluate('lrnOpen("c7p",0,false)'); await pg.waitForTimeout(400);
        const pm = await pg.evaluate(() => ({ meta: (document.querySelector('#lArt .c7lmeta') || {}).textContent || '', sep: (document.querySelector('#lIdx .c7mh') || {}).textContent || '' }));
        ok(/^Module P1: Pilot systems and documents/.test(pm.meta) && pm.sep === 'Module P1: Pilot systems and documents', 'English: the pilot module P1 is named in English ' + JSON.stringify(pm));
        await pg.evaluate('lrnOpen("c7e",0,false)'); await pg.waitForTimeout(300);
        ok(en.ar.length === 1 && en.ar[0] === 'This is available in Arabic only for now.', 'English, a lesson without its English yet: «This is available in Arabic only for now.» once ' + JSON.stringify(en.ar));
        ok(en.badge === 'Draft under review' && /^For education only/.test(en.disc), 'English: the draft badge and the notice in English ' + JSON.stringify([en.badge, en.disc]));
        // the lesson's own English (its *_en fields, CLAUDE.md; synthetic where the file has none yet: tests/lib/c7fixture.cjs enFill). E001 all
        // English; E002 none (Arabic, marked, with the note); E023 all but its summary and first text block (only those two in Arabic, the note)
        const { enFill, enStrip } = require('./lib/c7fixture.cjs');
        const E1 = enFill(FIX.lessons.E001), E2 = enStrip(FIX.lessons.E002), E23 = enFill(FIX.lessons.E023), t23 = E23.body.findIndex((b) => b.type === 'text');
        delete E23.summary_en; Object.keys(E23.body[t23]).filter((k) => k.endsWith('_en')).forEach((k) => delete E23.body[t23][k]);
        await pg.evaluate((o) => { for (const [id, b, i, d] of o) { C7L_IN.lessons[id] = d; c7lFill(LESSONS[b][i], c7lInline(id)); } }, [['E001', 'c7e', 0, E1], ['E002', 'c7e', 1, E2], ['E023', 'c7e', 22, E23]]);
        await pg.evaluate('lrnOpen("c7e",0,false)'); await pg.waitForTimeout(400);
        const e1 = await pg.evaluate((D) => { const art = document.getElementById('lArt'), c = art.querySelector('.c7l'), L = LESSONS.c7e[0], F = L._ctx.facts, R = L._R;
          const tx = (e) => (e ? e.textContent : '').replace(/\s+/g, ' ').trim(), en = (t) => { const d = document.createElement('div'); d.innerHTML = C7R.inline(t, F, true); return tx(d); };
          const held = (t) => [...String(t).matchAll(/\{\{fact:([a-z0-9_.]+)\}\}/g)].some((m) => !R[m[1]] || R[m[1]].status !== 'verified'), kept = D.quiz.filter((q) => ![q.q_ar, ...q.choices_ar].some(held));
          const cl = c.cloneNode(true); cl.querySelectorAll('.terms [lang=ar], .review').forEach((e) => e.remove());
          const qs = [...art.querySelectorAll('.lquiz .lq')];
          return { lang: c.getAttribute('lang'), skip: c.hasAttribute('data-il-skip'), dir: getComputedStyle(c).direction, note: art.querySelectorAll('.c7lar').length,
            ar: (cl.textContent + qs.map(tx).join(' ')).match(/\S*[\u0600-\u06FF]\S*/g) || [], marked: art.querySelectorAll('.c7l .lintro[lang], .c7l .lbody [lang=ar], .lq [lang]').length,
            intro: tx(art.querySelector('.lintro')) === en(D.summary_en), obj: [...c.querySelectorAll('.objectives li')].map(tx).join('|') === D.objectives_en.map(en).join('|'),
            h2: [...c.querySelectorAll('.lbody h2')].map(tx).join('|') === D.body.filter((b) => b.type === 'text' && b.heading).map((b) => en(b.heading_en)).join('|'),
            quiz: JSON.stringify(qs.map((e) => [tx(e.querySelector('p')), [...e.querySelectorAll('.lqo button')].map(tx)])) === JSON.stringify(kept.map((q) => [en(q.q_en), q.choices_en.map(en)])),
            a: L.quiz.map((q) => q.a), why: kept.map((q) => String(q.explain_en).replace(/\{\{fact:([a-z0-9_.]+)\}\}/g, (m, k) => C7R.factText(F[k]))), lwhy: L.quiz.map((q) => q.why), intro0: L.intro[0] || '' }; }, E1);
        ok(e1.lang === 'en' && e1.skip && e1.dir === 'ltr' && !e1.note && !e1.ar.length && !e1.marked, 'English E001 (its English given): the lesson reads in English, left to right, no Arabic word, no «Arabic only» line ' + JSON.stringify([e1.lang, e1.skip, e1.dir, e1.note, e1.ar.slice(0, 5), e1.marked]));
        ok(e1.intro && e1.obj && e1.h2 && e1.quiz, 'English E001: the summary, objectives, headings, quiz questions and choices are its English ' + JSON.stringify([e1.intro, e1.obj, e1.h2, e1.quiz]));
        ok(JSON.stringify(e1.a) === JSON.stringify(ans) && JSON.stringify(e1.lwhy) === JSON.stringify(e1.why) && !/[\u0600-\u06FF]/.test(e1.intro0), 'English E001: the right answers where the Arabic has them; the explanations, search and tutor text in English ' + JSON.stringify([e1.a, ans]));
        await pg.click(`#lArt .lquiz [data-q="0"][data-o="${ans[0] === 0 ? 1 : 0}"]`); await pg.waitForTimeout(150);
        const w0 = await pg.evaluate('document.getElementById("lqa0").textContent');
        await pg.click(`#lArt .lquiz [data-q="0"][data-o="${ans[0]}"]`); await pg.waitForTimeout(150);
        const r0 = await pg.evaluate('document.getElementById("lqa0").textContent');
        ok(w0 === 'Not quite. ' + e1.why[0] && r0 === 'Correct. ' + e1.why[0], 'English E001: the answer line reads «Not quite. » / «Correct. » and the English explanation ' + JSON.stringify([w0, r0]));
        // spaced review asks the same question in English and answers in English
        await pg.evaluate('setTab("review"); REV.q=["c7e:0:0"]; REV.i=0; REV.ok=0; REV.done=false; revLoad(); renderTab()'); await pg.waitForTimeout(300);
        const rv1 = await pg.evaluate(() => { const b = [...document.querySelectorAll('.rev [data-ro]')].find((x) => REV.perm[+x.dataset.ro] === REV.cur.q.a); const q = (document.querySelector('.rev .rq p') || {}).textContent || ''; if (b) b.click(); return [q, (document.getElementById('rqa') || {}).textContent || '']; });
        ok(rv1[0] && !/[\u0600-\u06FF]/.test(rv1[0] + rv1[1]) && rv1[1] === 'Correct. ' + e1.why[0], 'English spaced review: the Cessna question and its answer line in English ' + JSON.stringify(rv1));
        await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(400);
        await pg.evaluate('lrnOpen("c7e",1,false)'); await pg.waitForTimeout(400);
        const e2 = await pg.evaluate((n) => { const art = document.getElementById('lArt'), c = art.querySelector('.c7l');
          return { note: [...art.querySelectorAll('.c7lar')].map((e) => e.textContent), intro: !!c.querySelector('.lintro[lang=ar][dir=rtl]'), body: c.querySelectorAll('.lbody > div[lang=ar][dir=rtl]').length, n,
            obj: !!c.querySelector('.objectives ul[lang=ar][dir=rtl]'), lq: [...art.querySelectorAll('.lq')].filter((e) => e.querySelectorAll('p[data-il-skip][lang=ar][dir=rtl], .lqo[data-il-skip][lang=ar][dir=rtl]').length === 3).length, nq: art.querySelectorAll('.lq').length, introAr: /[\u0600-\u06FF]/.test((c.querySelector('.lintro') || {}).textContent || '') }; }, E2.body.length);
        ok(e2.note.length === 1 && e2.note[0] === 'This is available in Arabic only for now.' && e2.intro && e2.introAr && e2.body === e2.n && e2.obj && e2.lq === e2.nq && e2.nq > 0, 'English E002 (no English): every unit in Arabic, marked lang="ar" dir="rtl", and the note once ' + JSON.stringify(e2));
        await pg.evaluate('lrnOpen("c7e",22,false)'); await pg.waitForTimeout(400);
        const e23 = await pg.evaluate(() => { const art = document.getElementById('lArt'), c = art.querySelector('.c7l'), cl = c.cloneNode(true);
          cl.querySelectorAll('[lang=ar], .review').forEach((e) => e.remove());
          return { note: art.querySelectorAll('.c7lar').length, intro: !!c.querySelector('.lintro[lang=ar]'), body: c.querySelectorAll('.lbody > div[lang=ar]').length, lq: art.querySelectorAll('.lq [lang=ar]').length, obj: !c.querySelector('.objectives ul[lang]'),
            rest: (cl.textContent.match(/\S*[\u0600-\u06FF]\S*/g) || []).slice(0, 5) }; });
        ok(e23.note === 1 && e23.intro && e23.body === 1 && !e23.lq && e23.obj && !e23.rest.length, 'English E023 without its summary\'s and first text block\'s English: those two in Arabic (marked), the rest English, the note once ' + JSON.stringify(e23));
        await pg.evaluate('lrnOpen("c7e",0,false)'); await pg.waitForTimeout(300);
        await pg.evaluate('ilSetLang("ar")'); await pg.waitForTimeout(600);
        ok(/الوحدة/.test(await pg.evaluate('(document.querySelector("#lArt .c7lmeta")||{}).textContent||""')), 'back to Arabic: the module line in Arabic again');
        const ar1 = await pg.evaluate(() => { const f = document.querySelector('#lArt figure[data-motion]'); if (f && f._mo) { f._mo.pause(); f._mo.seek(0); } return [document.querySelector('#lArt .c7l').outerHTML, document.querySelector('#lArt .lquiz').outerHTML, document.querySelectorAll('#lArt .c7lar, #lArt [lang=en]').length]; });
        ok(ar1[0] === ar0[0] && ar1[1] === ar0[1] && !ar1[2], 'back to Arabic: E001 with its English fields draws byte for byte what it drew without them ' + [0, 1].map((j) => { if (ar1[j] === ar0[j]) return ''; let k = 0; while (ar1[j][k] === ar0[j][k]) k++; return `[${j}] at ${k}: «${ar0[j].slice(Math.max(0, k - 60), k + 100)}» now «${ar1[j].slice(Math.max(0, k - 60), k + 100)}»`; }).join(' ') + ' marks ' + ar1[2]);
      }
      errs.forEach((e) => ok(false, `lessons ${W}px: ` + e)); await ctx.close(); }
  }


  // 5. the lessons' labs (186k1-186k5, docs/C172-LABS.md), driven by hand in the review copy (BIRJIS_C172.full and the fixture, as in 4),
  // at a phone's width and a desktop's: canvas drawn, one slider per ctl, a slider / toggle / preset / action changes what the lab shows,
  // the play button pauses and resumes it, a lesson without its text or another tab stops it, nothing Arabic in English, no sideways
  // scroll. Then the frames that show no text show no lab: «قيد المراجعة» (the website, drafts unpublished), the lock (a published lesson
  // for a free account) and the Claude copy (file://dist/aircraft-atlas.html). tests/c172_labs_test.js opens all 200.
  { const IDS = ['E001', 'E031', 'E074', 'E076', 'E078', 'P011', 'P052', 'P095'], FIX = require('./lib/c7fixture.cjs')(IDS);
    // what is really drawn on the lesson canvas (the app's English layer wraps fillText after this and calls it with its English)
    const rec = () => { const P = CanvasRenderingContext2D.prototype, f = P.fillText, s = P.strokeText; window.__cvTx = [];
      const keep = (c, t) => { if (c && c.id === 'lCv') { if (window.__cvTx.length > 4000) window.__cvTx.length = 0; window.__cvTx.push(String(t)); } };
      P.fillText = function (t, x, y, w) { keep(this.canvas, t); return f.call(this, t, x, y, w); };
      P.strokeText = function (t, x, y, w) { keep(this.canvas, t); return s.call(this, t, x, y, w); }; };
    const seen = { ctl: 0, tog: 0, pre: 0, act: 0 };
    for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
      const W = vp.width, { pg, ctx, errs } = await page(async (pg) => { await pg.addInitScript(() => { window.BIRJIS_C172 = { full: true }; }); await pg.addInitScript(rec); }, vp);
      await pg.evaluate((F) => { C7_INLINE.lessons = F; }, FIX);
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(500);
      await pg.evaluate(() => { window.__ar = new Set(); const AR = /[ء-ي]/, ISO = /[⁦-⁩‎‏‪-‮]/g;
        window.__keep = (t) => { t = ilC(String(t == null ? '' : t).replace(/<[^>]*>/g, ' ').replace(ISO, '')); if (t && AR.test(t)) window.__ar.add(t); };
        window.__nodes = () => ['.lctl', '.presets', '#lRo', '.leq'].forEach((q) => { const e = document.querySelector('#lArt ' + q), w = e && document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let x;
          while (w && (x = w.nextNode())) { const t = ilC(x.data); if (t && AR.test(t)) window.__ar.add(t); } }); });
      for (const id of IDS) {
        await pg.evaluate((id) => c7OpenLesson(id), id); await pg.waitForTimeout(400);
        const r = await pg.evaluate(async (id) => {
          const l = lrnCur(), cv = document.getElementById('lCv'), art = document.getElementById('lArt'), st = LRN.st, out = { id, e: [], has: {} };
          const frames = (n) => new Promise((ok) => { const f = () => (--n > 0 ? requestAnimationFrame(f) : ok()); requestAnimationFrame(f); });
          const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
          if (!cv || LRN.cv !== cv || l.id !== id || c7State('lesson', id) !== 'inline') { out.e.push('no lab canvas in the inline lesson'); return out; }
          const bg = (() => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = lrnColors().panel; x.fillRect(0, 0, 1, 1); return Array.from(x.getImageData(0, 0, 1, 1).data.slice(0, 3)); })();
          const img = () => cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
          const inked = () => { const d = img(); let n = 0, t = 0; for (let i = 0; i < d.length; i += 64) { t++; if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 36) n++; } return n / t; };
          const hash = () => { const d = img(); let h = 0; for (let i = 0; i < d.length; i += 28) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) >>> 0; return h; };
          const shown = () => [...art.querySelectorAll('#lRo, .lctl')].map((e) => e.innerText).join('|');
          const state = () => JSON.stringify(st, (k, v) => (k === 't' ? undefined : v));
          const ctl = l.ctl || [], tog = l.tog || [], pre = l.pre || [];
          out.has = { ctl: ctl.length, tog: tog.length, pre: pre.length, act: l.act ? 1 : 0 };
          if (art.querySelectorAll('.lctl input[type=range]').length !== ctl.length) out.e.push('slider count is not the ctl count');
          if (inked() < 0.02) out.e.push('blank canvas');
          // play / pause: it opens playing; paused, time stands still; playing again, it moves
          const play = art.querySelector('#lPlay'); if (!LRN.play || !play) out.e.push('not playing at open');
          play.click(); await frames(2); const t0 = st.t; await wait(250);
          if (LRN.play || st.t !== t0) out.e.push(`paused, yet the time moved (${t0} -> ${st.t})`);
          // paused: a slider, a toggle, a preset and the action each change what the lab shows (the readouts, the label, the drawing or its state)
          const sl = art.querySelector('.lctl input[type=range]');
          if (sl) { const a = shown(), h = hash(), v = +sl.value; sl.value = String(v === +sl.min ? +sl.max : +sl.min); sl.dispatchEvent(new Event('input', { bubbles: true })); await frames(3);
            if (st[ctl[0].k] !== +sl.value) out.e.push('the slider did not set its key'); if (shown() === a && hash() === h) out.e.push('the slider changed nothing on the page or the canvas'); }
          const tb = art.querySelector('[data-tg]');
          if (tb) { const k = tb.dataset.tg, was = !!st[k], a = shown(), h = hash(); tb.click(); await frames(3);
            if (!!st[k] === was || tb.getAttribute('aria-pressed') !== String(!!st[k])) out.e.push('the toggle did not flip its key'); if (shown() === a && hash() === h) out.e.push('the toggle changed nothing'); }
          let preOk = !pre.length; for (const pb of art.querySelectorAll('[data-pre]')) { const a = shown() + state(), h = hash(); pb.click(); await frames(3); if (shown() + state() !== a || hash() !== h) preOk = true; }
          if (!preOk) out.e.push('no preset changed anything');
          const ab = art.querySelector('[data-act]');
          if (ab) { const a = shown() + state(), h = hash(); ab.click(); await frames(3); if (shown() + state() === a && hash() === h) out.e.push('the action changed nothing'); }
          art.querySelector('#lPlay').click(); await frames(2); const t1 = st.t; await wait(250);
          if (!LRN.play || !(st.t > t1)) out.e.push(`playing again, the time did not move (${t1} -> ${st.t})`);
          return out; }, id);
        Object.keys(seen).forEach((k) => { seen[k] += r.has[k] ? 1 : 0; });
        ok(!r.e.length, `${W}px ${id}: its lab draws, one slider per ctl, play/pause, and every kind of input it has changes what it shows ${JSON.stringify(r.has)} ${r.e.join('; ')}`);
        // Arabic: what this lab shows (canvas, controls, readouts), for the English check below
        await pg.evaluate(() => { window.__cvTx = []; }); await pg.waitForTimeout(120);
        await pg.evaluate(() => { const l = lrnCur(); window.__cvTx.forEach(window.__keep); (l.ro(LRN.st) || []).forEach((p) => p.forEach(window.__keep));
          (l.ctl || []).concat(l.tog || [], l.pre || [], l.act ? [l.act] : []).forEach((c) => window.__keep(c.ar)); window.__nodes(); });
        if (W === 390) { const sc = await pg.evaluate(() => { const out = []; document.querySelectorAll('#lArt, #lArt *').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > innerWidth + 1)) out.push((e.className || e.tagName) + ':' + Math.round(r.left) + '..' + Math.round(r.right)); });
            return { doc: document.documentElement.scrollWidth, w: innerWidth, cv: Math.round(document.getElementById('lCv').getBoundingClientRect().width), out: out.slice(0, 4) }; });
          ok(sc.doc <= sc.w && !sc.out.length && sc.cv > 300, `390px ${id}: no sideways scroll with the lab; the canvas fills the column ${JSON.stringify(sc)}`); }
      }
      // a lesson whose text this copy lacks (E002: a frame) and another tab both stop the lab: no more frames drawn
      await pg.evaluate(() => { c7OpenLesson('E001'); }); await pg.waitForTimeout(300);
      const stop = await pg.evaluate(async () => { const l = lrnCur(), d = l.draw, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); let n = 0; l.draw = function () { n++; return d.apply(this, arguments); };
        try { await wait(300); const drew = n; c7OpenLesson('E002'); await wait(50); const a = n; await wait(400); const frame = { drew, after: n - a, cv: LRN.cv, canvas: !!document.getElementById('lCv'), st: c7State('lesson', 'E002'), at: lrnCur().id };
          c7OpenLesson('E001'); await wait(300); const back = n; setTab('parts'); await wait(50); const b2 = n; await wait(400);
          return { frame, back: back > a, tab: n - b2, run: LRN.run, tcv: LRN.cv }; } finally { l.draw = d; } });
      ok(stop.frame.drew > 3 && stop.frame.after === 0 && stop.frame.cv === null && !stop.frame.canvas && stop.frame.at === 'E002' && stop.back && stop.tab === 0 && stop.run === false && stop.tcv === null,
        `${W}px: E002 without its text in this copy (a frame, no canvas) and the Parts tab both stop the lab (no frame drawn, LRN.cv null, LRN.run false on the tab) ` + JSON.stringify(stop));
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(400);
      // English: the same lessons, nothing Arabic drawn or left in the controls and readouts, nothing they show missing from the dictionary
      await pg.evaluate('ilSetLang("en",{save:false}); ilMissStart()'); await pg.waitForTimeout(600);
      for (const id of IDS) {
        await pg.evaluate((id) => { c7OpenLesson(id); window.__cvTx = []; }, id); await pg.waitForTimeout(350);
        const en = await pg.evaluate((id) => { const AR = /[ء-ي]/, ISO = /[⁦-⁩‎‏‪-‮]/g, art = document.getElementById('lArt'), cv = document.getElementById('lCv'), m = C7LAB_MAP[id];
          const drawn = [...new Set(window.__cvTx.map((t) => t.replace(ISO, '')).filter((t) => AR.test(t)))], dom = ['.lctl', '.presets', '#lRo', '.leq'].map((q) => (art.querySelector(q) || {}).innerText || '').join(' | ');
          return { n: window.__cvTx.length, drawn: drawn.slice(0, 4), dom: AR.test(dom) ? dom.replace(/\s+/g, ' ').slice(0, 160) : '', alt: cv ? cv.getAttribute('aria-label') === m.alt_en : false }; }, id);
        ok(en.n > 0 && !en.drawn.length && !en.dom && en.alt, `${W}px English ${id}: the lab draws in English (${en.n} texts), its controls and readouts too, its aria-label the English alt ${en.drawn.join(' | ')} ${en.dom}`);
      }
      const miss = await pg.evaluate('ilMissGet().filter((k)=>window.__ar.has(k))'), nAr = await pg.evaluate('window.__ar.size');
      ok(nAr > 40 && !miss.length, `${W}px English: none of the ${nAr} Arabic texts these labs show is missing from the dictionary ${miss.slice(0, 6).join(' | ')}`);
      await pg.evaluate('ilSetLang("ar",{save:false})');
      errs.forEach((e) => ok(false, `labs ${W}px: ` + e)); await ctx.close();
    }
    ok(Object.values(seen).every((v) => v > 0), 'the eight lessons cover every kind of input (slider, toggle, preset, action) ' + JSON.stringify(seen));
    // the website as published (drafts not published): «قيد المراجعة» in both books, no canvas; a library lesson is locked until
    // a code opens its section, and then has its lab
    { const { pg, ctx, errs } = await page();
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(500);
      const rv = await pg.evaluate(async () => { const o = {}; for (const b of ['c7e', 'c7p']) { lrnOpen(b, 0, false); await new Promise((ok) => setTimeout(ok, 200)); o[b] = { st: c7State('lesson', LESSONS[b][0].id), canvas: !!document.getElementById('lCv'), cv: LRN.cv, rev: /قيد المراجعة/.test(document.getElementById('lArt').textContent) }; }
        const itf = async () => { lrnOpen('itf', 0, false); await new Promise((ok) => setTimeout(ok, 300)); return { lock: !!document.querySelector('#lArt .acLock'), canvas: !!document.getElementById('lCv'), cv: !!LRN.cv }; };
        o.locked = await itf(); const was = ACCT.user, f0 = window.fetch; ACCT.user = { email: 't@example.com', ent: { 2: { live: true, forever: true, expires_at: '9999-12-31T00:00:00.000Z' } } };
        window.fetch = (u, x) => (String(u).startsWith('/api/legacy/lesson/') ? Promise.resolve(new Response(JSON.stringify({ lesson: { intro: ['نص'], quiz: [], eq: [], ref: '' }, en: {} }), { status: 200 })) : f0(u, x));
        try { o.itf = await itf(); } finally { window.fetch = f0; ACCT.user = was; } return o; });
      ok(['c7e', 'c7p'].every((b) => rv[b].st === 'review' && !rv[b].canvas && rv[b].cv === null && rv[b].rev) && rv.locked.lock && !rv.locked.canvas && !rv.itf.lock && rv.itf.canvas && rv.itf.cv, 'the website: the Cessna lessons read «قيد المراجعة» with no lab canvas; the library lesson itf:0 is locked, and has its lab once a code opened its section ' + JSON.stringify(rv));
      // search: a lesson this copy does not show is found by its title, id and module, never by its lab's description; a language switch
      // rebuilds the index (the description changes language)
      const sr = await pg.evaluate(() => { lrnSearch('محرك'); const c7 = LIDXC.filter((e) => LESSONS[e.b][e.i]._c7);
        const withAlt = c7.filter((e) => { const a = arNorm(LESSONS[e.b][e.i].alt || ''); return a.length > 12 && e.x.includes(a); }).map((e) => LESSONS[e.b][e.i].id);
        const byId = (lrnSearch('E001') || []).some((e) => LESSONS[e.b][e.i].id === 'E001');
        ilSetLang('en', { save: false }); const reset = LIDXC === null; ilSetLang('ar', { save: false });
        return { n: c7.length, alts: c7.filter((e) => (LESSONS[e.b][e.i].alt || '').length > 12).length, withAlt: withAlt.slice(0, 5), byId, reset }; });
      ok(sr.n === CNT.LESSONS && sr.alts >= 200 && !sr.withAlt.length && sr.byId && sr.reset, 'the website search: the Cessna lessons it does not show are indexed without their lab description, still found by id, and a language switch resets the index ' + JSON.stringify(sr));
      // the top search (dir=auto): empty, its Arabic placeholder reads rtl (src/app.html :dir(rtl)>input[dir=auto]:placeholder-shown); English mode ltr; Latin typed ltr
      const ph = await pg.evaluate(() => { const q = document.getElementById('q'), d = () => getComputedStyle(q).direction; const ar = d(); ilSetLang('en', { save: false }); const en = d(); ilSetLang('ar', { save: false });
        const back = d(); q.value = 'abc'; const typed = d(); q.value = ''; return { ar, en, back, typed, empty: d() }; });
      ok(ph.ar === 'rtl' && ph.en === 'ltr' && ph.back === 'rtl' && ph.typed === 'ltr' && ph.empty === 'rtl', 'the top search: empty reads rtl in Arabic and ltr in English, Latin typed ltr ' + JSON.stringify(ph));
      errs.forEach((e) => ok(false, 'website lessons: ' + e)); await ctx.close(); }
    // a lesson this deploy publishes, for a free account: the lock, no canvas, no request for its text
    { const api = []; const { pg, ctx, errs } = await page(async (pg) => {
        pg.on('request', (q) => { if (/\/api\/lesson\//.test(q.url())) api.push(q.url()); });
        await pg.route((u) => u.pathname === '/' || u.pathname === '/index.html', async (r) => { const res = await r.fetch(), body = (await res.text()).replace('<meta name="birjis-c7l" content="">', '<meta name="birjis-c7l" content="E002">');
          r.fulfill({ response: res, body }); }); });
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(500);
      const lk = await pg.evaluate(async () => { lrnOpen('c7e', 1, false); await new Promise((ok) => setTimeout(ok, 300)); return { id: lrnCur().id, st: c7State('lesson', 'E002'), locked: acLocked('lesson', 'c7e', 1), canvas: !!document.getElementById('lCv'), cv: LRN.cv }; });
      ok(lk.id === 'E002' && lk.st === 'fetch' && lk.locked && !lk.canvas && lk.cv === null && !api.length, 'the website, a published lesson (E002) for a free account: the lock, no lab canvas, no request ' + JSON.stringify([lk, api]));
      errs.forEach((e) => ok(false, 'locked lesson: ' + e)); await ctx.close(); }
    // the Claude copy: the titles only («على موقع بيرجس»), no canvas
    { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(), errs = [];
      pg.on('pageerror', (e) => errs.push('page error: ' + String(e.stack || e).slice(0, 300)));
      await pg.route(/^https?:/, (r) => r.abort());
      await pg.goto(require('url').pathToFileURL(ROOT + '/dist/aircraft-atlas.html').href, { waitUntil: 'load' });
      await pg.waitForFunction('typeof setTab==="function"&&typeof c7State==="function"', null, { timeout: 60000 }); await pg.waitForTimeout(800);
      const ab = await pg.evaluate(async () => { setTab('learn'); await new Promise((ok) => setTimeout(ok, 300)); lrnOpen('c7e', 0, false); await new Promise((ok) => setTimeout(ok, 300));
        return { st: c7State('lesson', 'E001'), canvas: !!document.getElementById('lCv'), cv: LRN.cv, id: lrnCur().id }; });
      ok(ab.st === 'absent' && ab.id === 'E001' && !ab.canvas && ab.cv === null, 'the Claude copy (dist/aircraft-atlas.html): a Cessna lesson is a frame with no lab canvas ' + JSON.stringify(ab));
      errs.forEach((e) => ok(false, 'Claude copy: ' + e)); await ctx.close(); }
  }

  // R031 on a phone-sized view: «تلقائي» starts at the medium level (pixel ratio up to 1.5, a 1024 shadow map), as the viewer always did,
  // even on a phone that reports 2 GB of memory; there the Cessna alone starts at low (pixel ratio up to 1, a 512 map)
  { const { pg, ctx, errs } = await page((pg) => pg.addInitScript(() => { try { Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 2, configurable: true }); } catch (e) {} }), { width: 390, height: 844 });
    const q = await pg.evaluate('GL.quality()'), ac0 = await pg.evaluate('S.ac');
    ok(await pg.evaluate('GLOK'), 'phone view: 3D on');
    ok(q.mode === 'auto' && q.auto === 'medium' && q.prMax <= 1.5 && (q.level !== 'medium' || q.map === 1024), 'R031: on a phone «تلقائي» starts at the medium level ' + JSON.stringify(q));
    await pg.evaluate('setAc("c172")'); await pg.waitForTimeout(1500); const qc = await pg.evaluate('GL.quality()');
    await pg.evaluate(`setAc(${JSON.stringify(ac0)})`); await pg.waitForTimeout(800); const qa = await pg.evaluate('GL.quality()');
    ok(ac0 !== 'c172' && qc.level === 'low' && qc.map === 512 && qc.prMax <= 1 && qa.level === 'medium' && qa.map === 1024,
      'R031: on a phone reporting 2 GB the Cessna starts at low, an airliner at medium as before ' + JSON.stringify({ ac0, qc, qa }));
    errs.forEach((e) => ok(false, 'phone quality: ' + e)); await ctx.close(); }

  // E1–E3 on a phone (390×844, a 358×338 view): the tour, cutaway and lab box sits low, above the dock, clear of «إخفاء المجسّم» and the
  // readout, and the model is drawn above it: the tour's lit parts land above the box. The full-screen view with a card: the box waits
  { const { pg, ctx, errs } = await page(null, { width: 390, height: 844 });
    const frames = (n) => pg.evaluate((n) => new Promise((ok) => { let i = 0; const f = () => (++i >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
    await pg.evaluate('setAc("c172"); setTab("parts")'); await pg.waitForTimeout(1500);
    const geo = () => pg.evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(), R = (e) => { if (!e || e.hidden || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return r.width ? [r.left - v.left, r.top - v.top, r.width, r.height] : null; };
      const ids = C7X.ts && C7X.ts.ids; const lit = ids && ids.length ? GL.project(ids) : null;
      return { h: v.height, box: R(document.getElementById('c7xBox')), hide: R(document.getElementById('uiHideView')), hud: R(document.getElementById('hud')), dock: R(document.querySelector('.view .dock')), lit: lit && [Math.round(lit.x), Math.round(lit.y)], dy: C7X_SH.dy }; });
    const ov = (a, b) => !!(a && b && a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]);
    for (const [tag, js] of [['tour', 'c7xTour("engine")'], ['walkaround tour', 'c7xTourEnd(); c7xTour("walkaround")'], ['cutaway', 'c7xTourEnd(); c7xCut(true)'], ['lab', 'c7xCut(false); c7xLab(true)']]) {
      await pg.evaluate(js); await frames(60); const g = await geo();
      ok(g.box && g.hide && g.hud && g.dock && !ov(g.box, g.hide) && !ov(g.box, g.hud) && g.box[1] + g.box[3] <= g.dock[1] && g.box[1] > g.h / 3 && g.dy > 0.2,
        `phone ${tag}: the box sits above the dock, clear of «إخفاء المجسّم» and the readout, the model moved up ` + JSON.stringify(g));
      if (tag.includes('tour')) ok(g.lit && g.lit[1] < g.box[1], `phone ${tag}: the lit parts are drawn above the box ` + JSON.stringify([g.lit, g.box && g.box[1]])); }
    ok(await pg.evaluate('getComputedStyle(document.querySelector("#c7xBox .c7xLab p")).display!=="none"'), 'phone lab: its note shows');
    await pg.evaluate('c7xLab(false); c7xTour("fuel")'); await frames(30);
    ok(await pg.evaluate('(()=>{ const b=document.querySelector("#c7xBox .c7xTh b"), s=document.querySelector("#c7xBox .c7xStep"); return getComputedStyle(b).position==="absolute"&&b.textContent.length>3&&/1\\/5/.test(s.textContent)&&s.getBoundingClientRect().width>0; })()'),
      'phone tour: the tour\'s name stays for screen readers only, its step number shows');
    await pg.evaluate('c7xTourEnd(); c7xCut(true); document.getElementById("bFull").click()'); await frames(40);
    const fs = await geo();
    await pg.evaluate('select("c7_front_spar")'); await frames(40); const fc = await geo();
    await pg.evaluate('clearSel()'); await frames(40); const fb = await geo();
    ok(fs.box && fs.dy > 0 && !fc.box && fc.dy === 0 && fb.box && fb.dy === fs.dy, 'phone full-screen cutaway: the box waits under a card and comes back with the model moved ' + JSON.stringify([fs.dy, fc.dy, fb.dy]));
    await pg.evaluate('c7xCut(false)'); await frames(30);
    ok(await pg.evaluate('C7X_SH.dy===0&&!document.getElementById("c7xBox").getBoundingClientRect().height'), 'phone: every mode off, the model is no longer moved');
    errs.forEach((e) => ok(false, 'phone box: ' + e)); await ctx.close(); }

  // Maysaloon's corner button sits on the end side of a line: bottom left in Arabic, bottom right in English on a phone or tablet (bottom
  // left it covered the first words of the English line under it: «Make» of a checklist step, «Node» in a lab's readout), its caption
  // with it; on a desktop it stays under the side rail, at the left, in both languages
  for (const [w, h] of [[390, 844], [800, 1000], [1280, 800]]) { const { pg, ctx, errs } = await page(null, { width: w, height: h });
    await pg.evaluate('setTab("learn")'); await pg.waitForFunction(() => { const e = document.getElementById('bobW'); return e && !e.hidden && e.offsetWidth > 0; }, null, { timeout: 15000 }).catch(() => {});
    const at = (lang) => pg.evaluate(async (lang) => { ilSetLang(lang, { save: false }); await new Promise((ok) => setTimeout(ok, 700)); bobHostShow(lang === 'en' ? 'Your question reached me.' : 'سؤالك وصلني.', 'cap', 0); await new Promise((ok) => setTimeout(ok, 400));
      const R = (id) => { const e = document.getElementById(id); if (!e || e.hidden || !e.offsetWidth) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(innerWidth - r.right)]; };
      const out = { lang, w: R('bobW'), cap: R('bobCap') }; bobHostShow('', ''); return out; }, lang);
    const en = await at('en'), ar = await at('ar'), side = (x, right) => !!x && (right ? x[1] <= 16 && x[0] > x[1] + 16 : x[0] <= 16 && x[1] > x[0] + 16);
    ok(side(en.w, w < 1000) && side(en.cap, w < 1000) && side(ar.w, false) && side(ar.cap, false), `${w}px: Maysaloon's button and caption at the ${w < 1000 ? 'bottom right in English, bottom left in Arabic' : 'left in both languages (the side rail)'} ${JSON.stringify([en, ar])}`);
    errs.forEach((e) => ok(false, `Maysaloon ${w}px: ` + e)); await ctx.close(); }

  await b.close(); srv.close();
  console.log(fails.length ? `C172 APP FAILED: ${fails.length} of ${n}` : `C172 APP OK: ${n} checks`); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
