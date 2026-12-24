#!/usr/bin/env node
// Pictures of the 3D model's parts, without a build: for each part id three pictures (in its place, its close-up in amber, taken out with its
// parent), its triangles, its box in millimetres, and what is wrong (no mesh, no explode, far from its parent, too heavy).
// usage: node tools/parts/look.cjs <id,id,…|new> --out <folder> [--place=wing|fuselage|tail|gear|cabin|panel|controls] [--dir=x,y,z] (where the camera stands from the part, model axes; +X nose, +Y up, +Z right)
// --place: build with the parts of that file only (another file that is half written then does no harm). env NODE_PATH=$(npm root -g) for Playwright. `new`: every part made in site/v2/viewer/parts/
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), esbuild = require('esbuild');
const ROOT = path.resolve(__dirname, '../..'), A = process.argv.slice(2), OUT = path.resolve(A[A.indexOf('--out') + 1] || '.'), ids = (A[0] || 'new'), dir = (A.find((a) => a.startsWith('--dir=')) || '').slice(6), place = (A.find((a) => a.startsWith('--place=')) || '').slice(8);
const CAT = Object.fromEntries(JSON.parse(fs.readFileSync(ROOT + '/content/catalog/parts.json', 'utf8')).parts.map((p) => [p.id, p]));
const page = `import * as THREE from "three"; import { buildC172, closeUp } from "./site/v2/viewer/model.js";
const M = buildC172(), P = M.parts, W = 420, H = 300, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H);
const S = new THREE.Scene(); S.background = new THREE.Color(0xdfe6ee); S.add(M.root, new THREE.HemisphereLight(0xffffff, 0x8a93a0, 1.9)); const sun = new THREE.DirectionalLight(0xffffff, 2.4); S.add(sun, sun.target);
for (const m of Object.values(M.materials)) if (m.metalness > 0.5) m.metalness = 0.35;
const amber = new THREE.MeshStandardMaterial({ color: 0xffa21f, roughness: 0.5 }), ghost = new THREE.MeshStandardMaterial({ color: 0xaab4c0, transparent: true, opacity: 0.22, depthWrite: false });
const cam = new THREE.PerspectiveCamera(32, W / H, 0.01, 60), size = (b) => b.getSize(new THREE.Vector3());
window.names = Object.keys(P).filter((k) => P[k].userData.detail !== undefined);
const twinOf = Object.fromEntries((M.twins || []).map(([g, t]) => [g.userData.part_id, t]));
window.shots = (id, dir) => { const g = P[id]; if (!g) return { id, err: "not in the model" }; M.root.updateMatrixWorld(true);
  const mine = []; g.traverse((o) => { if (o.isMesh && o.userData.part === id) mine.push(o); }); if (!mine.length) return { id, err: "no mesh of its own" };
  const all = new THREE.Box3(); mine.forEach((o) => all.expandByObject(o, true));
  let tris = 0; mine.concat(twinOf[id] ? twinOf[id].children : []).forEach((o) => (tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3));
  // one piece of the part, from the side the viewer looks at it (model.js closeUp); the first 100 parts: their whole box
  const F = g.userData.focus, v = new THREE.Vector3(), q0 = F && closeUp(g), c = F ? new THREE.Vector3(F[0], F[1], F[2]) : all.getCenter(new THREE.Vector3()), R = Math.max((F ? F[3] : size(all).length()) / 2, 0.02), d = dir ? new THREE.Vector3(...dir) : F ? new THREE.Vector3(...q0.pos).sub(new THREE.Vector3(...q0.target)) : new THREE.Vector3(0.55, 0.35, c.z < -0.02 ? -1 : 1); d.normalize();
  const shot = (k) => { cam.position.copy(c).addScaledVector(d, (R * k) / Math.sin((cam.fov * Math.PI) / 360)); cam.near = 0.005; cam.lookAt(c); cam.updateProjectionMatrix(); sun.position.copy(cam.position).add(new THREE.Vector3(0.6, 1.5, 0.4)); sun.target.position.copy(c); r.render(S, cam); return r.domElement.toDataURL("image/png"); };
  const vis = Object.values(P).map((q) => [q, q.visible]); for (const [q] of vis) if (q.userData.internal && q !== g) q.visible = !!q.userData.seen; for (let q = g; q; q = q.parent) q.visible = true;
  const place = shot(6), old = mine.map((o) => o.material); mine.forEach((o) => (o.material = amber)); const mark = shot(2.2);
  // taken out: the part moves out of a ghost of everything else
  const keep = []; M.root.traverse((o) => { if (o.isMesh && !mine.includes(o)) { keep.push([o, o.material]); o.material = ghost; } }); const e = new THREE.Vector3(...g.userData.explode).applyQuaternion(g.parent.getWorldQuaternion(new THREE.Quaternion()).invert()), p0 = g.position.clone(); g.position.add(e.multiplyScalar(0.5)); M.root.updateMatrixWorld(true); const out = shot(5);
  g.position.copy(p0); keep.forEach(([o, m]) => (o.material = m)); mine.forEach((o, i) => (o.material = old[i])); vis.forEach(([q, x]) => (q.visible = x)); M.root.updateMatrixWorld(true);
  // is it on its parent? the nearest distance from the part's points to the parent's own meshes' points and triangles' middles
  const par = g.parent && (function up(o) { return !o ? null : o.userData && o.userData.part_id ? o : up(o.parent); })(g.parent), pts = []; const q = new THREE.Vector3();
  if (par) par.traverse((o) => { if (!o.isMesh || mine.includes(o) || (twinOf[id] && twinOf[id].children.includes(o))) return; const a = o.geometry.attributes.position, ix = o.geometry.index; const n = ix ? ix.count : a.count; for (let i = 0; i < n; i += 3) { const T = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(a, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld)); pts.push(new THREE.Triangle(...T)); } });
  let near = Infinity; const pp = mine[0].geometry.attributes.position; for (let i = 0; i < pp.count; i += Math.max(1, Math.floor(pp.count / 40))) { v.fromBufferAttribute(pp, i).applyMatrix4(mine[0].matrixWorld); for (const T of pts) { T.closestPointToPoint(v, q); near = Math.min(near, q.distanceTo(v)); } }
  const full = size(all); return { id, tris, mm: [full.x, full.y, full.z].map((x) => Math.round(x * 1000)), near: pts.length ? Math.round(near * 1000) : null, parent: par && par.userData.part_id, explode: g.userData.explode, detail: g.userData.detail, internal: g.userData.internal, twin: !!twinOf[id], pics: [place, mark, out] }; };
window.ok = 1;`;
(async () => { fs.mkdirSync(OUT, { recursive: true });
  const js = (await esbuild.build({ stdin: { contents: page, resolveDir: ROOT, loader: 'js' }, absWorkingDir: ROOT, bundle: true, write: false, format: 'esm', alias: { three: path.join(ROOT, 'node_modules/three-v2') },
    plugins: place ? [{ name: 'place', setup(b) { b.onLoad({ filter: /viewer[\\/]parts[\\/]index\.js$/ }, () => ({ contents: `import { ${place} } from "./${place}.js"; export const DETAILS = [${place}];`, loader: 'js' })); } }] : [] })).outputFiles[0].text;
  const srv = http.createServer((q, s) => { const f = q.url === '/b.js'; s.writeHead(200, { 'Content-Type': f ? 'text/javascript' : 'text/html; charset=utf-8' }); s.end(f ? js : '<!doctype html><meta charset=utf8><script type=module src=/b.js></script>'); }); await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 1300, height: 900 } }), errs = []; pg.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 600))); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction('window.ok', null, { timeout: 30000 }).catch(() => {}); if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
  const want = ids === 'new' ? await pg.evaluate('names') : ids.split(','); let bad = 0; const rows = [];
  for (const id of want) { const x = await pg.evaluate(([i, d]) => shots(i, d), [id, dir ? dir.split(',').map(Number) : null]), c = CAT[id], w = [];
    if (x.err) { bad++; console.log(`FAIL ${id}: ${x.err}`); continue; }
    if (!x.explode.some(Boolean)) w.push('no explode'); if (x.tris > 1500) w.push('heavy'); if (x.near != null && x.near > 12) w.push(`${x.near} mm from its parent`); if (c && c.parent && c.parent !== x.parent) w.push(`mounted on ${x.parent}, the catalog says ${c.parent}`); if (!c) w.push('not in the catalog');
    if (w.length) bad++; console.log(`${w.length ? 'LOOK' : 'ok  '} ${id}: on ${x.parent}, ${x.tris} triangles, ${x.mm.join('×')} mm${x.twin ? ' (one side)' : ''}${x.detail ? '' : ', always drawn'}${w.length ? ' <- ' + w.join('; ') : ''}`); rows.push([id, c, x]); }
  for (let i = 0; i < rows.length; i += 5) { await pg.setContent(`<style>body{margin:0;font:15px sans-serif;background:#fff}div{display:grid;grid-template-columns:repeat(3,420px);gap:6px;padding:6px}b{grid-column:1/4}</style>${rows.slice(i, i + 5).map(([id, c, x]) => `<div><b>${id} — ${c ? c.name_en + ' — ' + c.name_ar : ''}</b>${x.pics.map((p) => `<img src="${p}">`).join('')}</div>`).join('')}`); await pg.screenshot({ path: `${OUT}/parts-${1 + i / 5}.png`, fullPage: true }); }
  console.log(`${bad ? bad + ' to look at' : 'all fine'}; pictures: ${OUT}/parts-*.png`); await b.close(); srv.close(); process.exit(0); })();
