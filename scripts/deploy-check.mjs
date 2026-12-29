#!/usr/bin/env node
// The quick check before (and after) every publish: does the site open?
//   node scripts/deploy-check.mjs --files          the package only, no browser, a few seconds. It is the last step of `npm run build`, so on
//                                                  Netlify a broken package stops the deploy and the site that is up stays up.
//   node scripts/deploy-check.mjs                  the same + a real browser on dist/site at 390 and 1280 px (npm run check:deploy)
//   node scripts/deploy-check.mjs --url <https…>   a real browser on a live address, right after a publish (npm run check:live = site_url)
// --shots <folder> also saves a picture of every opened page. Nothing is signed in, sent or paid.
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), A = process.argv.slice(2), arg = (n) => { const i = A.indexOf(n); return i < 0 ? "" : A[i + 1] || ""; };
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "site.config.json"), "utf8")), SITE = path.resolve(arg("--site") || path.join(ROOT, "dist/site"));
const LIVE = A.includes("--live") ? CFG.site_url : arg("--url"), SHOTS = arg("--shots"), fails = [], T0 = Date.now(); let n = 0;
const ok = (c, m) => { n++; if (!c) { fails.push(m); console.log("  ✗ " + m); } return !!c; };
const BASE = ["/", "/c172/", "/c172/lessons/", "/c172/parts/", "/c172/cockpit/", "/c172/flight/", "/account/", "/about/", "/contact/", "/credits/", "/privacy/", "/terms/"];

// ---------- the package
function files() {
  const at = (p) => path.join(SITE, p.endsWith("/") ? p + "index.html" : p), has = (p) => fs.existsSync(at(p)) && fs.statSync(at(p)).size > 0, rd = (p) => fs.readFileSync(at(p), "utf8");
  if (!ok(has("/"), "index.html is missing or empty")) return;
  // a section the site does not show (content/sections.json "visible": false) has no page, no line in the sitemap and no name in the head
  const HID = JSON.parse(fs.readFileSync(path.join(ROOT, "content/sections.json"), "utf8")).filter((s) => s.visible === false), RX = /A380|\b7[34]7\b|Boeing|Airbus|بوينغ|إيرباص/;
  for (const s of HID) { ok(!fs.existsSync(path.join(SITE, s.path)), `${s.path}/ is a hidden section and has a page`); ok(!rd("/sitemap.xml").includes(s.path + "/"), `${s.path}/ is hidden and is in the sitemap`); ok(rd("/_redirects").includes(s.path + "/*"), `${s.path}/ is hidden and its old links lead nowhere`); }
  if (HID.length) { ok(!RX.test(rd("/").split("</head>")[0].replace(/<style>[\s\S]*?<\/style>/g, "")), "the app's head names a hidden aircraft"); ok(!RX.test(rd("/manifest.webmanifest")), "the manifest names a hidden aircraft"); }
  for (const p of [...BASE, "/404.html", "/error.html", "/sw.js", "/_headers", "/_redirects", "/sitemap.xml", "/robots.txt", "/manifest.webmanifest", "/flight.webmanifest", "/logo.png"]) ok(has(p), `${p} is missing or empty`);
  if (fails.length) return;
  // the app's page: whole, every script compiles, and the line that says "I started" is the last one
  const home = rd("/"), inl = [...home.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  ok(home.trimEnd().endsWith("</html>") && home.length > 1e6, `the app's page looks cut (${home.length} characters)`);
  ok(inl.length >= 2, "the app's page has lost its scripts"); inl.forEach((s, i) => { try { new vm.Script(s); } catch (e) { ok(false, `script ${i + 1} of the app's page does not compile: ${e.message}`); } });
  ok(/window\.birjisUp=1;[^\n]*\n?$/.test(inl.at(-1).trimEnd()), "the app's script does not end with the birjisUp line (tools/mksite.py)");
  // the friendly error pages and the service worker
  for (const p of ["/404.html", "/error.html", "/sw.js"]) ok(["إعادة التحميل", "مسح النسخة المحفوظة"].every((t) => rd(p).includes(t)), `${p}: one of its two buttons is missing`);
  try { new vm.Script(rd("/sw.js")); } catch (e) { ok(false, "sw.js does not compile: " + e.message); }
  ok(!/caches\.open|cache\.put|\.addAll\(/.test(rd("/sw.js")), "sw.js must not keep pages: a kept page is an old page");
  ok(/\/sw\.js\n\s+Cache-Control: no-cache/.test(rd("/_headers")), "_headers: /sw.js must be no-cache");
  // every page of the sitemap exists; every file a page of the package names exists
  const URL0 = CFG.site_url.replace(/\/?$/, "/"), locs = [...rd("/sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  ok(locs.length > 5, "the sitemap is nearly empty"); for (const l of locs) ok(l.startsWith(URL0) && has("/" + l.slice(URL0.length)), "in the sitemap but not in the package: " + l);
  const pages = []; (function walk(d) { for (const e of fs.readdirSync(path.join(SITE, d), { withFileTypes: true })) e.isDirectory() ? walk(d + e.name + "/") : e.name.endsWith(".html") && pages.push(d + e.name); })("/");
  const seen = new Map(), miss = new Map(), old = redirects();
  const there = (r) => { if (!seen.has(r)) seen.set(r, has(r) || has(r + "/") || old.has(r)); return seen.get(r); };
  function redirects() { return new Set(rd("/_redirects").split("\n").filter((l) => l[0] === "/").map((l) => l.split(/\s+/)[0])); }
  for (const p of pages) { const t = rd(p), k = p === "/index.html" ? t.slice(0, t.indexOf("<script>", t.indexOf("three-r128.min.js"))) : t;   // the app's page: its markup, not its code
    if (!t.trimEnd().endsWith("</html>")) ok(false, `${p} looks cut`);
    for (const m of k.matchAll(/\s(?:href|src)="(\/[^"#?]*)/g)) { const r = m[1]; if (r.startsWith("//") || /^\/(api|\.netlify)\//.test(r)) continue; if (!there(r) && !miss.has(r)) miss.set(r, p); } }
  for (const [r, p] of miss) ok(false, `${p} names ${r}, which is not in the package`);
  n += seen.size;
  const L = pages.filter((p) => /^\/c172\/lessons\/(engineer|pilot)\/[^/]+\/index/.test(p)), P = pages.filter((p) => /^\/c172\/parts\/[^/]+\/index/.test(p));
  if (process.env.PUBLISH_DRAFTS === "true") ok(L.length > 0, "no lesson page in the package"); ok(P.length > 0, "no part page in the package");
  console.log(`package: ${pages.length} pages (${L.length} lessons, ${P.length} parts), ${seen.size} linked files`);
  return { lesson: L[0], part: P[0] };
}

// ---------- the browser
async function browser(first) {
  const req = createRequire(import.meta.url); let pw; for (const m of ["playwright", "/opt/node22/lib/node_modules/playwright"]) try { pw = req(m); break; } catch {}
  if (!pw) { ok(false, "Playwright is not installed here, so the pages were NOT opened"); return; }
  const local = !LIVE, srv = local ? await (await import("./site-server.mjs")).serve(SITE) : null, U = local ? srv.url : LIVE.replace(/\/$/, "");
  const ME = '{"user":null,"config":{}}', IN = '{"user":{"email":"t@example.com","name":"","paidUntil":0,"active":false,"admin":false,"google":false,"password":true},"config":{}}';
  const b = await pw.chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  async function open(w, p, { signed = false, wait, what, status = 200, view = false } = {}) {
    const mob = w < 1000, ctx = await b.newContext({ viewport: { width: w, height: mob ? 844 : 800 }, isMobile: mob, hasTouch: mob, deviceScaleFactor: SHOTS ? 2 : 1 }), pg = await ctx.newPage(), errs = [], tag = `${p} at ${w}`; let navs = 0;
    pg.on("pageerror", (e) => errs.push("error: " + String(e).slice(0, 160))); pg.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text().slice(0, 160) + " " + (m.location().url || "").slice(0, 90)); }); pg.on("request", (q) => { if (q.isNavigationRequest() && q.frame() === pg.mainFrame()) navs++; });   // pages asked for: a changed hash inside the app is not one
    if (local) { await pg.route("**/api/**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: '{"error":"signin"}' })); await pg.route("**/api/auth/me", (r) => r.fulfill({ status: 200, contentType: "application/json", body: signed ? IN : ME })); await pg.route("**/api/progress", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' })); }
    try {
      const r = await pg.goto(U + p, { waitUntil: "load", timeout: 60000 }); ok(r && r.status() === status, `${tag}: the answer is ${r && r.status()}, not ${status}`);
      if (wait && r && r.status() === status) await pg.waitForFunction(wait, null, { timeout: 45000 }).catch(() => ok(false, `${tag}: ${what} did not appear in 45 s`)); await pg.waitForTimeout(400);
      const s = await pg.evaluate(() => ({ text: document.body.innerText.trim().length, over: document.documentElement.scrollWidth - innerWidth, card: !!document.querySelector("body > div#bjRescue"), title: document.title }));
      ok(view || s.text > 80, `${tag}: the page is nearly empty («${s.title}»)`);   // the cockpit is a picture with three words over it: what it waits for is that picture
       ok(!s.card, `${tag}: the error card is showing`); ok(navs <= 2, `${tag}: ${navs} page changes on their own (an endless redirect?)`);
      const real = errs.filter((e) => !(status === 404 && /404/.test(e)) && !(/status of 40[12]/.test(e) && /\/api\/(lesson|part|legacy|cockpit)\//.test(e)));   // a locked text answers 401/402 to a visitor: that is the lock, not a fault
      ok(!real.length, `${tag}: ${real.slice(0, 3).join(" | ")}`);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, (p.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home") + (signed ? "-signed" : "") + `-${w}.png`) });
    } catch (e) { ok(false, `${tag}: ${String(e).split("\n")[0].slice(0, 200)}`); }
    await ctx.close();
  }
  if (!local) {   // is there a site at this address at all?
    const r = await fetch(U + "/", { redirect: "follow" }).catch((e) => ({ status: 0, text: async () => String(e.cause || e), headers: new Headers() })), t = (await r.text()).slice(0, 3000);
    if (!ok(r.status === 200 && /text\/html/.test(r.headers.get("content-type") || ""), `${U}/ answers ${r.status}: ${/site[- ]not[- ]found|^\s*Not Found/i.test(t) ? "the host has NO site at this address (deleted, renamed or not connected). Nothing in the code can fix that" : t.replace(/\s+/g, " ").slice(0, 160)}`)) { await b.close(); return; }
  }
  const jobs = [], G = CFG.login_first ? '!!document.querySelector("#acGate")' : 'typeof setTab==="function"', GL = 'typeof GLOK!=="undefined"&&GLOK&&window.birjisUp===1';
  let lesson = first?.lesson, part = first?.part;
  if (!local) { const c = await b.newContext(), pg = await c.newPage(); const find = async (p, re) => { const r = await pg.goto(U + p).catch(() => null); return r && r.ok() ? (await pg.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")))).find((h) => re.test(h)) : ""; };
    lesson = await find("/c172/lessons/", /^\/c172\/lessons\/(engineer|pilot)\/[^/]+\/$/); part = await find("/c172/parts/", /^\/c172\/parts\/[^/]+\/$/); await c.close(); ok(lesson, "the live lesson list links no lesson"); ok(part, "the live part list links no part"); }
  for (const w of [390, 1280]) {
    jobs.push([w, "/", { wait: G, what: CFG.login_first ? "the sign-in card" : "the app" }]);
    if (local) jobs.push([w, "/?ac=c172", { signed: true, wait: GL, what: "the app's 3D model" }]);
    jobs.push([w, "/c172/#viewer", { wait: "!!window.__v3d&&__v3d.nodes().length>0", what: "the Cessna's 3D model" }]);
    for (const p of [lesson, part]) if (p) jobs.push([w, p.replace(/index\.html$/, "")]);
    jobs.push([w, "/no-such-page/", { status: 404 }]);
  }
  // the two cockpit pages open inside the app (tools/pages/cockpit_head.mjs); ?solo=1 and ?flat=1 keep them pages of their own
  const CK = /cockpit|flight/, drawn = '(()=>{const f=document.querySelector("#ckLive.on iframe"),w=f&&f.contentWindow,F=w&&w.__flight,c=F&&F.renderer&&F.renderer.domElement;if(location.pathname!=="/"||!c)return false;const a=f.getBoundingClientRect(),b=c.getBoundingClientRect(),i=F.renderer.info.render;return a.width>innerWidth*.9&&b.width>a.width*.9&&b.height>a.height*.6&&i.frame>0&&i.triangles>1000})()',
    inApp = { signed: true, view: true, wait: drawn, what: "the cockpit, drawn inside the app," };
  for (const p of BASE.slice(1)) if (!CK.test(p)) jobs.push([390, p]); else if (local) jobs.push([390, p, inApp]);
  jobs.push([390, "/c172/flight/?solo=1", { wait: "document.body.innerText.length>80", what: "the flight page" }], [390, "/c172/cockpit/?flat=1"]);
  const heavy = jobs.filter((j) => j[2]?.wait), light = jobs.filter((j) => !j[2]?.wait), run = async (q) => { for (let j; (j = q.shift());) await open(...j); };
  await Promise.all([run(heavy), run(light)]);   // two pages at a time: the 3D ones one after the other
  await b.close(); srv?.close(); console.log(`browser: ${U}: ${2 + BASE.length} addresses opened, the main ones at 390 and 1280 px`);
}

const first = LIVE ? null : files();
if (!A.includes("--files") && (LIVE || first)) await browser(first);
if (fails.length) { console.error(`DEPLOY CHECK FAILED: ${fails.length} problem(s). Do not publish.`); process.exit(1); }
console.log(`deploy check OK (${n} checks, ${Math.round((Date.now() - T0) / 1000)} s)`);
