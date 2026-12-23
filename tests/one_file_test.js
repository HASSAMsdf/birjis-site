// dist/one/birjis.html (tools/pages/review_book.mjs): the whole site in one file, opened straight from the disk on a phone and a desktop
// size, and inside a strict sandbox (no storage, no origin). The two boxes and the bar button open the cockpit and the game, their back
// buttons and the phone's own work, the 3D model and the lessons open, and nothing is asked from any host. It holds the paid text, so
// this test prints none of it. Not in check.sh: the file is built by hand.   usage: node tests/one_file_test.js phone|desk|sandbox [--shots DIR]
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const fs=require('fs'),http=require('http'),path=require('path'),F=path.join(__dirname,'../dist/one/birjis.html'),SI=process.argv.indexOf('--shots'),O=SI>0?path.resolve(process.argv[SI+1])+'/':'';
if(O)fs.mkdirSync(O,{recursive:true});
const mode=process.argv[2]||'phone';
(async()=>{const b=await pw.chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ph=mode!=='desk',c=await b.newContext({viewport:ph?{width:390,height:844}:{width:1280,height:800},isMobile:ph,hasTouch:ph}),p=await c.newPage(),e=[],net=[];let bad=0;
const ok=(v,m)=>{if(!v)bad++;console.log(mode,v?'ok':'FAIL',m)};
p.on('pageerror',x=>e.push('PE '+String(x.stack).slice(0,700).replace(/\s+/g,' ')));p.on('console',m=>m.type()==='error'&&!/focus-without-user/.test(m.text())&&e.push(m.text().slice(0,220)));p.on('request',q=>/^https?:/.test(q.url())&&!/127\.0\.0\.1/.test(q.url())&&net.push(q.url()));
let srv,top;
if(mode==='sandbox'){srv=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html; charset=utf-8'});r.end(q.url==='/'?'<!doctype html><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%}</style><iframe sandbox="allow-scripts allow-popups" src="/b"></iframe>':fs.readFileSync(F))});await new Promise(d=>srv.listen(0,'127.0.0.1',d));await p.goto(`http://127.0.0.1:${srv.address().port}/`);await p.waitForTimeout(500);top=p.frames().find(f=>f.url().endsWith('/b'));}
else{await p.goto('file://'+F);top=p.mainFrame();}
await top.waitForFunction(()=>typeof setTab==='function'&&document.querySelector('[data-game]'),null,{timeout:30000});await p.waitForTimeout(1500);if(O)await p.screenshot({path:O+mode+'-1home.png'});
ok(await top.evaluate(()=>document.querySelectorAll('.gmBox').length===2&&!!document.querySelector('#gmNav')&&!document.querySelector('#acGate')),'home: two boxes, bar button, no sign-in');ok(await top.evaluate(()=>new Set([...document.querySelectorAll('#uiNav .tg')].map(x=>Math.round(innerWidth>1000?x.getBoundingClientRect().left:x.getBoundingClientRect().top))).size===1&&document.querySelector('#gmNav').getBoundingClientRect().bottom<=innerHeight),'the bar: six buttons in one line');
const vis=await top.evaluate(()=>[...document.querySelectorAll('.gmGo')].map(x=>{const r=x.getBoundingClientRect();return Math.round(r.bottom)+'/'+innerHeight}).join(' '));console.log(mode,'big buttons bottom',vis);
const inner=async()=>{for(let i=0;i<300;i++){const f=p.frames().find(f=>f.parentFrame()===top);if(f){try{if(await f.evaluate(()=>document.readyState==='complete'))return f}catch{}}await p.waitForTimeout(100)}throw Error('no inner frame')};
const press=l=>ph?l.tap():l.click();
await press(top.locator('.gmBox').first());let f=await inner();await f.waitForFunction(()=>window.__flight&&window.__flight.ready,null,{timeout:60000});await p.waitForTimeout(1500);
ok(true,'box 1 opens the live cockpit');if(O)await p.screenshot({path:O+mode+'-2cockpit.png'});
await press(f.locator('[data-leave]'));await f.waitForSelector('.fl-start',{timeout:10000});await p.waitForTimeout(500);ok(await f.evaluate(()=>window.__flight.screen==='start'),'رجوع of the cockpit shows the game start');if(O)await p.screenshot({path:O+mode+'-3start.png'});
await press(f.locator('a[href="#missions"][data-nav]').first());await p.waitForTimeout(500);ok(await f.evaluate(()=>document.querySelectorAll('.fl-mis').length===13&&BJL.hash==='#missions'),'13 missions');
if(mode!=='sandbox'){await p.goBack();await p.waitForTimeout(700);ok(await top.evaluate(()=>!!document.querySelector('#bjOver'))&&await f.evaluate(()=>document.querySelector('.fl-start').dataset.sub==='start'),'phone back: one step inside the game');}
else{await f.evaluate(()=>BJH.back());await p.waitForTimeout(500);}
await press(f.locator('[data-fly]').last());if(ph){await p.waitForTimeout(1500);if(mode==='phone'){if(O)await p.screenshot({path:O+mode+'-3rot.png'});await p.setViewportSize({width:844,height:390});}}await f.waitForFunction(()=>window.__sim.state()&&window.__sim.state().t>0.3,null,{timeout:60000});ok(true,'free flight flies');await p.waitForTimeout(1200);if(O)await p.screenshot({path:O+mode+'-4flight.png'});
if(mode==='phone')await p.setViewportSize({width:390,height:844});await f.evaluate(()=>BJH.back());await f.waitForSelector('.fl-start');await p.waitForTimeout(400);await press(f.locator('.bjBack'));await p.waitForTimeout(700);
ok(await top.evaluate(()=>!document.querySelector('#bjOver')&&!document.querySelector('[data-bji]')&&S.tab==='home'),'رجوع لبيرجس closes it');
await top.evaluate(()=>{setAc('a380');setTab('fly')});ok(await top.evaluate(()=>S.ac==='c172'&&!!document.querySelector('[data-game]')),'the boxes are over «طيران», and a hidden aircraft never opens');
await press(top.locator('#gmNav'));f=await inner();await f.waitForFunction(()=>window.__flight&&window.__flight.paid);ok(true,'the bar button opens the game');
await f.evaluate(()=>document.querySelector('.fl-start a[href="index.html#c172-cockpit"]').click());await p.waitForTimeout(1200);ok(await top.evaluate(()=>!document.querySelector('#bjOver')&&S.ac==='c172'&&S.tab==='ckpt'),'«القمرة المسطّحة» goes to the app cockpit');
await top.evaluate(()=>setTab('home'));await top.evaluate(()=>document.querySelector('a[href="c172.html"]').click());f=await inner();await f.waitForSelector('#v3d canvas',{timeout:30000});ok(true,'the full 3D model opens');await p.waitForTimeout(1500);if(O)await p.screenshot({path:O+mode+'-5model.png'});
await f.evaluate(()=>document.querySelector('a[href="lessons.html"]').click());await p.waitForTimeout(600);f=await inner();await f.waitForSelector('.rv-list a');await f.evaluate(()=>document.querySelector('a[href="#E001"]').click());await p.waitForTimeout(400);ok(await f.evaluate(()=>!document.querySelector('[data-v="E001"]').hidden),'a lesson opens in the lessons page');
if(mode!=='sandbox'){await p.goBack();await p.waitForTimeout(500);ok(await f.evaluate(()=>!document.querySelector('[data-v="index"]').hidden),'back to the lessons list');await p.goBack();await p.waitForTimeout(500);ok(await top.evaluate(()=>!document.querySelector('#bjOver')),'back again: the app');}
ok(!net.length,'no request to any host '+net.slice(0,3));ok(!e.length,'no error '+[...new Set(e)].slice(0,4).join(' | '));
await b.close();srv&&srv.close();console.log(mode,bad?'BAD '+bad:'ALL OK');})().catch(x=>{console.log(mode,'FAIL',String(x).slice(0,500));process.exit(1)});
