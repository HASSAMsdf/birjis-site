#!/usr/bin/env node
// RTL checks + screenshots of the v2 pages. usage: node rtl-check.mjs <outdir>   (serves dist/site; Playwright from the environment)
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = process.cwd(), SITE = path.join(ROOT, "dist/site"), OUT = path.resolve(process.argv[2] || "docs/screenshots/after"); fs.mkdirSync(OUT, { recursive: true });
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(SITE, p); if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.writeHead(404); return r.end(fs.readFileSync(path.join(SITE, "404.html"))); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((o) => srv.listen(0, "127.0.0.1", o)); const base = `http://127.0.0.1:${srv.address().port}`;
const lesson = fs.readdirSync(path.join(SITE, "c172/lessons/engineer")).find((d) => /^E\d{3}$/.test(d));
const PAGES = [["home-app", "/"], ["c172", "/c172/"], ["lessons", "/c172/lessons/"], ...(lesson ? [["lesson", `/c172/lessons/engineer/${lesson}/`]] : []), ["part", "/c172/parts/aileron/"], ["cockpit", "/c172/cockpit/?flat=1"], ["b737", "/b737/"], ["a380-b747", "/a380-b747/"], ["zones", "/a380-b747/cockpit/"], ["account", "/account/"], ["admin", "/admin/"], ["credits", "/credits/"], ["404", "/nope/"]];
const css = fs.readdirSync(path.join(ROOT, "site/v2"), { recursive: true }).filter((f) => f.endsWith(".css")).map((f) => fs.readFileSync(path.join(ROOT, "site/v2", f), "utf8")).join("\n");
const phys = css.match(/(?:margin|padding)-(?:left|right)\s*:|text-align\s*:\s*(?:left|right)|(?<![-\w])(?:left|right)\s*:/g) || [];
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] }); const fails = [];
if (phys.length) fails.push(`physical left/right CSS in site/v2: ${phys.length} (${[...new Set(phys)].join(" ")})`);
for (const [w, h, dev] of [[390, 844, "mobile"], [1440, 900, "desktop"]]) for (const [name, url] of PAGES) {
  const pg = await b.newPage({ viewport: { width: w, height: h } }); const errs = []; pg.on("pageerror", (e) => errs.push(String(e)));
  await pg.route("**/api/auth/me", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { email: "owner@example.com", admin: true, ent: { 1: { live: true, expires_at: "2027-12-01T00:00:00Z" } } }, config: {} }) }));
  await pg.route("**/api/**", (r) => (r.request().url().includes("/api/auth/me") ? r.fallback() : r.fulfill({ status: 404, contentType: "application/json", body: "{}" })));
  await pg.goto(base + url); await pg.waitForTimeout(name === "c172" || name === "home-app" ? 3500 : 1200);
  const r = await pg.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir || getComputedStyle(document.body).direction, over: document.documentElement.scrollWidth > innerWidth + 1,
    inputs: [...document.querySelectorAll("textarea, input[type=search], input:not([type])")].filter((i) => !["auto", "ltr"].includes(i.getAttribute("dir"))).length,
    panel: document.querySelector(".ck-svgwrap") ? document.querySelector(".ck-svgwrap").getAttribute("dir") : "n/a" }));
  const tag = `${dev} ${name}`; if (name !== "home-app" && (r.lang !== "ar" || r.dir !== "rtl")) fails.push(`${tag}: html lang/dir ${r.lang}/${r.dir}`); if (r.over) fails.push(`${tag}: scrolls sideways`);
  if (r.inputs) fails.push(`${tag}: ${r.inputs} text input(s) without dir=auto`); if (r.panel !== "n/a" && r.panel !== "ltr") fails.push(`${tag}: cockpit panel is not dir=ltr`); errs.forEach((e) => fails.push(`${tag}: ${e.slice(0, 160)}`));
  await pg.screenshot({ path: `${OUT}/${dev}-${name}.png` }); await pg.close(); }
await b.close(); srv.close(); fails.forEach((f) => console.log("FAIL", f));
console.log(fails.length ? `RTL CHECK FAILED: ${fails.length}` : `RTL CHECK OK: ${PAGES.length * 2} screenshots in ${path.relative(ROOT, OUT)}`); process.exit(fails.length ? 1 : 0);
