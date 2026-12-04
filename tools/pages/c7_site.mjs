#!/usr/bin/env node
// The Cessna 172 items THIS deploy publishes, for the app's content state (src/js/186j-x_c172_ac.js c7State): after paid.mjs, two
// metas go into the website's page (dist/site/index.html), just before </head>:
//   <meta name="birjis-c7l" content="E001,E009,…">   the lesson ids /api/lesson/1/<id> serves in this deploy
//   <meta name="birjis-c7p" content="propeller,…">   the part ids /api/part/1/<id> serves in this deploy
// They are read from build/paid/content.json, the very bundle the content function serves, so the page never asks for an id the
// function does not have (AMENDMENTS B6): production (drafts hidden) lists none and the app says «قيد المراجعة»; a deploy preview
// (PUBLISH_DRAFTS) lists them all. Ids only, never a title or any text. Idempotent (the old metas are replaced). The Claude copies are
// made from dist/aircraft-atlas.html and get no meta. usage: node tools/pages/c7_site.mjs   (after tools/pages/paid.mjs)
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), PAGE = path.join(ROOT, "dist/site/index.html"), PAID = path.join(ROOT, "build/paid/content.json");
const fail = (m) => { console.error("c7 site FAILED: " + m); process.exit(1); };
if (!fs.existsSync(PAGE)) fail("dist/site/index.html missing: run ./build.sh && python3 tools/mksite.py first");
if (!fs.existsSync(PAID)) fail("build/paid/content.json missing: run node tools/pages/paid.mjs first");
const P = JSON.parse(fs.readFileSync(PAID, "utf8")), ID = /^[A-Za-z0-9_]{1,80}$/;
const lessons = Object.keys(P.lessons || {}).sort(), parts = Object.keys(P.parts || {}).sort();
const bad = [...lessons, ...parts].filter((x) => !ID.test(x)); if (bad.length) fail(`ids that are not plain words: ${bad.slice(0, 5).join(" ")}`);
let html = fs.readFileSync(PAGE, "utf8"); const end = html.indexOf("</head>"); if (end < 0) fail("no </head> in dist/site/index.html");
const head = html.slice(0, end).replace(/<meta name="birjis-c7[lp]" content="[^"]*">\n/g, "");
if (!head.includes("<head>\n<meta name=\"birjis-legacy\" content=\"split\">")) fail("run tools/pages/legacy_split.mjs first (its marker must stay right after <head>)");
html = head + `<meta name="birjis-c7l" content="${lessons.join(",")}">\n<meta name="birjis-c7p" content="${parts.join(",")}">\n` + html.slice(end);
fs.writeFileSync(PAGE, html);
console.log(`c7 site: this deploy publishes ${lessons.length} Cessna lessons and ${parts.length} part cards (drafts ${P.publish_drafts ? "shown" : "hidden"})`);
