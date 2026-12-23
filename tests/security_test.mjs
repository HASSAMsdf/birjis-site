// npm run test:security — sections, entitlements, payments, webhooks, vouchers, admin and paid-content protection (v2).
// In-memory stores, the mock gateway, fake ZainCash/Qi tokens made here. No network.
import crypto from "node:crypto"; import fs from "node:fs"; import zlib from "node:zlib"; import path from "node:path"; import { fileURLToPath } from "node:url";
import LEAK from "./lib/leak.cjs";   // the leak tripwires (PLAN 0.1), shared with review_book_test and c172_gen_test
import enProbes from "./lib/en_probes.cjs";   // the paid English of the Cessna content, every *_en kind, as probes (shared with review_book_test)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const C = await import("../netlify/lib/commerce.mjs");
const US = C.memStore(); globalThis.__BIRJIS_TEST_STORE = US;   // the accounts store, with ETags like Netlify Blobs (getWithMetadata + onlyIfMatch)
const cm = C.memStore(); globalThis.__BIRJIS_TEST_COMMERCE = cm;
const EN_SECRET = "Paid-English-of-a-lesson-" + crypto.randomBytes(4).toString("hex"), CK_EN_SECRET = "Paid-English-checklist-step-" + crypto.randomBytes(4).toString("hex"), PART_EN_SECRET = "Paid-English-part-card-" + crypto.randomBytes(4).toString("hex");
const SECRET_TEXT = "نص-سري-من-درس-مدفوع-" + crypto.randomBytes(4).toString("hex"), CK_SECRET = "خطوة-سرية-من-قائمة-الفحص-" + crypto.randomBytes(4).toString("hex"), SUB_SECRET = "تفاصيل-قطعة-فرعية-مدفوعة-" + crypto.randomBytes(4).toString("hex");
globalThis.__BIRJIS_TEST_PAID = { lessons: { E002: { id: "E002", status: "published", free: false, body: [{ type: "text", text: SECRET_TEXT, text_en: EN_SECRET }], key_terms: [], sources: [{ id: "PHAK", loc: "Ch 1" }, { id: "NOT_A_SOURCE" }, { id: "__proto__" }, { id: "PHAK", loc: "Ch 2" }] }, E001: { id: "E001", status: "published", free: true, body: [], key_terms: [], sources: [{ id: "AFH", loc: "" }] } },
  sources: { PHAK: { title: "FAA-H-8083-25C", url: "https://www.faa.gov/", license: "us-gov-public-domain" }, AFH: { title: "FAA-H-8083-3C", url: "https://www.faa.gov/", license: "us-gov-public-domain" }, IM: { title: "IM", url: "", license: "facts-only" } },
  parts: { wing: { id: "wing", description_ar: "x", description_en: PART_EN_SECRET } },
  cockpit_modes: { checklist: [{ panels: ["nxi", "classic"], hotspots: {}, phase_ar: "قبل التشغيل", step_ar: CK_SECRET, step_en: CK_EN_SECRET }], sim_intro_ar: "s", sim_realign_ar: "r", fail_intro_ar: "f", failures: {}, facts_used: [] }, legacy: { sections: [2, 3], hand: { "itf:3": { intro: ["نص مدفوع من المكتبة"], note: [], quiz: [], eq: [], ref: "" } }, en: { "itf:3": { AbCd1234: "Paid library English" } },
    parts: { pitot_probe: { sum: SUB_SECRET, comps: [["Probe head", "رأس المسبار"]], fast: [["boltnut", "مسامير"]], insp: ["فحص"], only: null }, jb_winglet: { sum: SUB_SECRET + "-747", comps: [], fast: [], insp: [], only: "b747" } },
    parts_en: { pitot_probe: { SbPt1234: "Paid sub-part English" } } }, facts: {}, glossary: {} };
let fails = 0, n = 0; const ok = (c, what) => { n++; if (!c) { fails++; console.log("FAIL", what); } else if (process.argv.includes("-v")) console.log("ok  ", what); };
const SITE = "https://birjis3.netlify.app";
process.env.PAYMENTS_ENABLED = "true";   // the site runs on codes only (config/access.json; tests/codes_test.mjs): this file keeps the switched-off payment code honest
process.env.SESSION_SECRET = crypto.randomBytes(32).toString("hex"); process.env.ADMIN_EMAILS = "owner@example.com"; process.env.PAYMENTS_MOCK = "1";
process.env.VOUCHER_PEPPER = crypto.randomBytes(16).toString("hex"); process.env.PRICE_IQD_1 = "15000"; process.env.PRICE_IQD_2 = "22000"; process.env.SALES_ENABLED = "1,2";
process.env.MOCK_TESTERS = "a@example.com, B@example.com;c@example.com"; process.env.ANTHROPIC_API_KEY = "test-key-not-real";   // no network: the AI checks below stop before the model call
const { default: account } = await import("../netlify/functions/account.mjs");
const fns = { commerce: (await import("../netlify/functions/commerce.mjs")).default, checkout: (await import("../netlify/functions/checkout.mjs")).default,
  redeem: (await import("../netlify/functions/redeem.mjs")).default, admin2: (await import("../netlify/functions/admin2.mjs")).default, content: (await import("../netlify/functions/content.mjs")).default };
const { run: daily } = await import("../netlify/functions/reminders.mjs"); const { default: ask } = await import("../netlify/functions/ask.mjs");
const mock = await import("../netlify/lib/payments/mock.mjs"); const zc = await import("../netlify/lib/payments/zaincash.mjs"); const qi = await import("../netlify/lib/payments/qicard.mjs");
const call = async (fn, p, body, o = {}) => {
  const h = { origin: o.origin ?? SITE, ...(o.headers || {}) }; if (o.cookie) h.cookie = o.cookie; let b;
  if (o.form) { b = new URLSearchParams(o.form); h["content-type"] = "application/x-www-form-urlencoded"; } else if (body !== undefined) { b = typeof body === "string" ? body : JSON.stringify(body); h["content-type"] = "application/json"; }
  const r = await fn(new Request(SITE + p, { method: o.method || (b === undefined ? "GET" : "POST"), headers: h, body: b, redirect: "manual" }), { ip: o.ip || "10.0.0.1", deploy: { context: o.ctx || "deploy-preview" } });
  const ct = r.headers.get("content-type") || ""; return { st: r.status, j: ct.includes("json") ? await r.json() : null, t: ct.includes("json") ? "" : await r.text(), loc: r.headers.get("location"), sc: r.headers.get("set-cookie"), cc: r.headers.get("cache-control") };
};
let regN = 0; const signup = async (email) => { const r = await call(account, "/api/auth/register", { email, password: "correct-horse-1", name: "" }, { ip: "10.0.1." + (++regN) }); return "birjis_s=" + /^birjis_s=([^;]*)/.exec(r.sc)[1]; };
const A = await signup("a@example.com"), B = await signup("b@example.com"), ADM = await signup("owner@example.com");
const uid = async (email) => (await US.get("e/" + email)).id;
// H2: an ADMIN_EMAILS address is admin only with a verified identity: linked to Google, or its user id in ADMIN_IDS
process.env.ADMIN_EMAILS = "owner@example.com, second-admin@example.com";
const SQ = await signup("second-admin@example.com"); await signup("victim@example.com");
{ const me = await call(account, "/api/auth/me", undefined, { cookie: SQ }); ok(me.j.user && me.j.user.admin === false, "H2: registering an unclaimed ADMIN_EMAILS address does not make an admin");
  const g = await call(fns.admin2, "/api/admin2/grant", { email: "second-admin@example.com", section: 1, days: 3650 }, { cookie: SQ }); ok(g.st === 403, "H2: ...and cannot grant itself a section");
  const rs = await call(account, "/api/admin/reset", { email: "victim@example.com" }, { cookie: SQ }); ok(rs.st === 403 && !rs.j.password, "H2: ...nor reset another user's password"); }
process.env.ADMIN_IDS = await uid("owner@example.com");   // the owner's account id, as DEPLOY.md tells the owner to set it
const ua = await uid("a@example.com");

// ---- paid content needs a session and a live entitlement for THAT section
let r = await call(fns.content, "/api/lesson/1/E002"); ok(r.st === 401, "lesson without sign-in -> 401");
r = await call(fns.content, "/api/part/1/wing"); ok(r.st === 401 && !JSON.stringify(r.j).includes(PART_EN_SECRET), "part card without sign-in -> 401 (no English of it either)");
r = await call(fns.content, "/api/lesson/1/E001"); ok(r.st === 200, "a lesson the bundle marks free (none now: config/access.json) opens without a section");
ok(JSON.stringify(r.j.sources) === JSON.stringify({ AFH: globalThis.__BIRJIS_TEST_PAID.sources.AFH }), "a lesson's answer carries the sources it cites, and no other (free lesson: AFH only)");
r = await call(fns.content, "/api/lesson/1/E002", undefined, { cookie: A }); ok(r.st === 402 && r.j.error === "subscribers_only", "signed in without the section -> 402");
ok(!("sources" in r.j) && !("lesson" in r.j) && !JSON.stringify(r.j).includes(EN_SECRET), "a 402 carries no lesson, no English of it and no sources");
ok(r.cc === "private, no-store", "paid responses are private, no-store");
await C.grant(ua, 1, 365, "admin", null);
r = await call(fns.content, "/api/lesson/1/E002", undefined, { cookie: A }); ok(r.st === 200 && JSON.stringify(r.j).includes(SECRET_TEXT), "section 1 entitlement opens a section-1 lesson");
ok(r.j.lesson.body[0].text_en === EN_SECRET, "...with its English (text_en): the app shows it in English mode");
ok(r.j.sources && Object.keys(r.j.sources).join() === "PHAK" && r.j.sources.PHAK.title === "FAA-H-8083-25C" && Object.getPrototypeOf(r.j.sources) === Object.prototype, `/api/lesson/1: sources holds only the lesson's own ids that exist (PHAK; not AFH or IM, not an unknown id, not __proto__) ${JSON.stringify(Object.keys(r.j.sources || {}))}`);
r = await call(fns.content, "/api/part/1/wing", undefined, { cookie: A }); ok(r.st === 200 && r.j.part.description_en === PART_EN_SECRET, "section 1 entitlement opens a detailed part card, its English (description_en) with it");
r = await call(fns.content, "/api/legacy/lesson/itf/3", undefined, { cookie: A }); ok(r.st === 200 && r.j.en?.AbCd1234 === "Paid library English", "section 1 opens the library's lessons too, with their English (the owner's decision, 2026-12-23)");
r = await call(fns.content, "/api/legacy/lesson/itf/3"); ok(r.st === 401, "airliner library without sign-in -> 401");
await C.setExpiry(ua, 1, Date.now() - 1000, "admin", "test expired"); r = await call(fns.content, "/api/legacy/lesson/itf/3", undefined, { cookie: A }); ok(r.st === 402 && r.j.sections.join() === "1,2,3" && !JSON.stringify(r.j).includes("Paid library English"), "...and an expired section 1 does not -> 402");
r = await call(fns.content, "/api/lesson/1/E002", undefined, { cookie: A }); ok(r.st === 402, "expired entitlement is refused");
await C.grant(ua, 1, 30, "admin", null); await C.revoke(ua, 1, "test");
r = await call(fns.content, "/api/lesson/1/E002", undefined, { cookie: A }); ok(r.st === 402, "revoked entitlement is refused");
r = await call(fns.content, "/api/lesson/1/E002", undefined, { cookie: ADM }); ok(r.st === 200, "admin can read paid content");
// a lesson or part id is looked up as the bundle's own key: an inherited name (hasOwnProperty, constructor, __proto__) is 404, never a
// 500 or an empty 200 (it was P.lessons[id] / P.parts[id] on plain objects)
{ let nf = 0; for (const k of ["lesson", "part"]) for (const x of ["hasOwnProperty", "constructor", "__proto__", "toString", "valueOf"]) {
    const y = await call(fns.content, `/api/${k}/1/${x}`, undefined, { cookie: ADM }); if (y.st === 404 && y.j.error === "not_found" && y.cc === "private, no-store") nf++; else console.log("inherited id", k, x, y.st, JSON.stringify(y.j).slice(0, 80)); }
  ok(nf === 10, "/api/lesson/1 and /api/part/1: an inherited name as the id (hasOwnProperty, constructor, __proto__, …) -> 404 (private, no-store)"); }
// the texts of the cockpit's subscriber modes (GET /api/cockpit/1, content/c172/cockpit-modes.json): section 1 or an admin, private, no free variant
{ const CK = "/api/cockpit/1", has = (x) => JSON.stringify(x.j || {}).includes(CK_SECRET) || JSON.stringify(x.j || {}).includes(CK_EN_SECRET), pv = (x) => x.cc === "private, no-store";
  let k = await call(fns.content, CK); ok(k.st === 401 && k.j.error === "signin" && !has(k) && pv(k), "cockpit mode texts without sign-in -> 401 (private, no-store)");
  k = await call(fns.content, CK, undefined, { cookie: B }); ok(k.st === 402 && k.j.error === "subscribers_only" && !has(k) && pv(k), "cockpit mode texts signed in without section 1 -> 402 (private, no-store)");
  const S2 = await signup("cockpit-s2@example.com"); await C.grant(await uid("cockpit-s2@example.com"), 2, 365, "admin", null);
  k = await call(fns.content, CK, undefined, { cookie: S2 }); ok(k.st === 402 && !has(k), "cockpit mode texts: section 2 alone does not open them -> 402");
  const S1 = await signup("cockpit-s1@example.com"), u1 = await uid("cockpit-s1@example.com"); await C.grant(u1, 1, 365, "admin", null);
  k = await call(fns.content, CK, undefined, { cookie: S1 }); ok(k.st === 200 && has(k) && Array.isArray(k.j.modes.checklist) && k.j.modes.checklist[0].step_en === CK_EN_SECRET && pv(k), "cockpit mode texts: section 1 -> 200 with the steps and their English (private, no-store)");
  await C.setExpiry(u1, 1, Date.now() - 1000, "admin", "test expired"); k = await call(fns.content, CK, undefined, { cookie: S1 }); ok(k.st === 402 && !has(k), "cockpit mode texts: an expired section 1 -> 402");
  k = await call(fns.content, CK, undefined, { cookie: ADM }); ok(k.st === 200 && has(k) && pv(k), "cockpit mode texts: an admin -> 200 (private, no-store)");
  k = await call(fns.content, "/api/cockpit/2", undefined, { cookie: ADM }); const k0 = await call(fns.content, "/api/cockpit/0");
  ok(k.st === 404 && !has(k) && k0.st === 404 && !has(k0), "cockpit mode texts: no other variant (/api/cockpit/2, /api/cockpit/0 -> 404)");
  k = await call(fns.content, CK, {}, { cookie: ADM }); ok(k.st === 405 && !has(k), "cockpit mode texts: POST -> 405"); }
// the detail of the airliners' sub-parts (GET /api/legacy/part/<aircraft>/<id>; tools/pages/legacy_split.mjs took it out of the site page): the
// section of the aircraft it is read on (737 → 2, A380 / 747 → 3) or an admin, on an aircraft the part shows on (its `only`), private and
// no-store; a 401 / 402 / 404 carries none of it
{ const U = "/api/legacy/part/", has = (x, t = SUB_SECRET) => JSON.stringify(x.j || {}).includes(t) || JSON.stringify(x.j || {}).includes("Paid sub-part English"), pv = (x) => x.cc === "private, no-store";
  let q = await call(fns.content, U + "b737/pitot_probe"); ok(q.st === 401 && q.j.error === "signin" && !has(q) && pv(q), "sub-part detail without sign-in -> 401 (private, no-store)");
  q = await call(fns.content, U + "b737/pitot_probe", undefined, { cookie: B }); ok(q.st === 402 && q.j.error === "subscribers_only" && q.j.section === 2 && !has(q) && pv(q), "sub-part detail signed in without a section -> 402 naming section 2 on the 737 (private, no-store)");
  const S1 = await signup("sub-s1@example.com"); await C.grant(await uid("sub-s1@example.com"), 1, 365, "admin", null);
  q = await call(fns.content, U + "b737/pitot_probe", undefined, { cookie: S1 }); ok(q.st === 402 && !has(q) && pv(q), "sub-part detail: section 1 alone does not open a 737 sub-part -> 402");
  const S2 = await signup("sub-s2@example.com"), u2 = await uid("sub-s2@example.com"); await C.grant(u2, 2, 365, "admin", null);
  q = await call(fns.content, U + "b737/pitot_probe", undefined, { cookie: S2 });
  ok(q.st === 200 && q.j.part.sum === SUB_SECRET && q.j.part.comps[0][1] === "رأس المسبار" && q.j.part.insp[0] === "فحص" && q.j.en.SbPt1234 === "Paid sub-part English" && !("only" in q.j.part) && pv(q), "sub-part detail: section 2 -> 200 on the 737, with its English (private, no-store)");
  q = await call(fns.content, U + "a380/pitot_probe", undefined, { cookie: S2 }); ok(q.st === 402 && q.j.section === 3 && !has(q) && pv(q), "sub-part detail: section 2 does not open it on the A380 -> 402 naming section 3");
  q = await call(fns.content, U + "b747/jb_winglet", undefined, { cookie: S2 }); ok(q.st === 402 && q.j.section === 3 && !has(q, SUB_SECRET + "-747"), "sub-part detail: section 2 does not open a 747 sub-part -> 402");
  const S3 = await signup("sub-s3@example.com"); await C.grant(await uid("sub-s3@example.com"), 3, 365, "admin", null);
  q = await call(fns.content, U + "a380/pitot_probe", undefined, { cookie: S3 }); ok(q.st === 200 && q.j.part.sum === SUB_SECRET && pv(q), "sub-part detail: section 3 -> 200 on the A380");
  q = await call(fns.content, U + "b747/jb_winglet", undefined, { cookie: S3 }); ok(q.st === 200 && q.j.part.sum === SUB_SECRET + "-747" && pv(q), "sub-part detail: section 3 -> 200 for a 747 sub-part on the 747");
  q = await call(fns.content, U + "b737/pitot_probe", undefined, { cookie: S3 }); ok(q.st === 402 && q.j.section === 2 && !has(q), "sub-part detail: section 3 does not open it on the 737 -> 402 naming section 2");
  q = await call(fns.content, U + "b737/jb_winglet", undefined, { cookie: ADM }); const q2 = await call(fns.content, U + "a380/jb_winglet", undefined, { cookie: S3 });
  ok(q.st === 404 && q2.st === 404 && !has(q, SUB_SECRET + "-747") && !has(q2, SUB_SECRET + "-747") && pv(q), "sub-part detail: a 747-only sub-part is not read on the 737 or the A380 (404), even by an admin");
  await C.setExpiry(u2, 2, Date.now() - 1000, "admin", "test expired"); q = await call(fns.content, U + "b737/pitot_probe", undefined, { cookie: S2 }); ok(q.st === 402 && !has(q), "sub-part detail: an expired section 2 -> 402");
  q = await call(fns.content, U + "b747/pitot_probe", undefined, { cookie: ADM }); ok(q.st === 200 && q.j.part.sum === SUB_SECRET && pv(q), "sub-part detail: an admin -> 200 (private, no-store)");
  let nf = 0; for (const x of ["b737/nope", "b737/__proto__", "b737/constructor", "b737/hasownproperty", "c172/pitot_probe", "B737/pitot_probe", "b737/pitot_probe/x", "b737/pitot-probe"]) { const y = await call(fns.content, U + x, undefined, { cookie: ADM }); if (y.st === 404 && !has(y) && pv(y)) nf++; else console.log("sub-part path", x, y.st); }
  ok(nf === 8, "sub-part detail: an unknown id, an inherited name (__proto__, constructor), the Cessna or a malformed path -> 404 (private, no-store)");
  q = await call(fns.content, U + "b737/pitot_probe", {}, { cookie: ADM }); ok(q.st === 405 && !has(q), "sub-part detail: POST -> 405"); }
// the page takes the answer's detail only in the shapes it draws (186f1 lqPut): text, [en, ar] / [fastener, note] pairs, a list of lines
{ const vm = await import("node:vm"), src = fs.readFileSync(path.join(ROOT, "src/js/186f1-x_legacy_paid~sub-parts.js"), "utf8"), fn = src.slice(src.indexOf("function lqPut("), src.indexOf("\n}\n", src.indexOf("function lqPut(")) + 3);
  const got = [], ctx = vm.createContext({ PARTS: { x: { sum: null, comps: [], fast: [], insp: [] } }, AIL: { docs: [1] }, lpEn: (m) => got.push(m) }); vm.runInContext(fn + "; this.lqPut = lqPut;", ctx);
  const bad = [{}, { part: { sum: 1, comps: [], fast: [], insp: [] } }, { part: { sum: "s", comps: [["a"]], fast: [], insp: [] } }, { part: { sum: "s", comps: [], fast: [["a", 2]], insp: [] } }, { part: { sum: "s", comps: [], fast: [], insp: [{}] } }, { part: { sum: "s", comps: "x", fast: [], insp: [] } }];
  const rej = bad.filter((j) => !ctx.lqPut("x", j)).length, okp = ctx.lqPut("x", { part: { sum: "S", comps: [["E", "ع"]], fast: [["rivet", "ن"]], insp: ["ف"] }, en: { AbCd1234: "E" } });
  ok(rej === bad.length && ctx.PARTS.x.sum === "S" && ctx.PARTS.x.comps[0][1] === "ع" && okp && got.length === 1 && ctx.AIL.docs === null, `186f1 lqPut: ${rej}/${bad.length} malformed answers refused; a good one fills the part, passes its English to lpEn and rebuilds Meyslon's index`); }

// ---- the browser cannot write entitlements: no route takes one, and progress ignores foreign fields
const before = (await cm.list("ent/")).length;
r = await call(fns.commerce, "/api/progress", { ent: { 1: "2099-01-01" }, section: 3, lessons: { E001: { done: true, at: Date.now() } } }, { cookie: B, method: "PUT" });
ok(r.st === 200 && (await cm.list("ent/")).length === before && !JSON.stringify(r.j).includes("2099"), "progress cannot carry an entitlement");
for (const p of ["/api/admin2/grant", "/api/admin2/vouchers"]) { r = await call(fns.admin2, p, { email: "b@example.com", section: 1, days: 999 }, { cookie: B }); ok(r.st === 403, `non-admin ${p} -> 403`); }
r = await call(fns.admin2, "/api/admin2/grant", { email: "b@example.com", section: 1, days: 1 }); ok(r.st === 401, "admin route without sign-in -> 401");
r = await call(fns.commerce, "/api/progress", { lessons: {} }, { cookie: B, method: "PUT", origin: "https://evil.example" }); ok(r.st === 405, "cross-site progress write refused");

// ---- checkout: the price comes from the server; sales switch
r = await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock", amount: 1, price: 1 }, { cookie: B });
ok(r.st === 200 && r.j.redirectUrl.startsWith("/api/payments/mock/page"), "checkout returns the gateway link");
const ref1 = r.j.ref; let pay = await C.getPayment(ref1); ok(pay.amount === 15000 && pay.currency === "IQD" && pay.status === "pending", "amount taken from the server, not the request");
r = await call(fns.checkout, "/api/checkout", { section: 3, provider: "mock" }, { cookie: B }); ok(r.st === 409 && r.j.error === "sales_disabled", "a section not on sale cannot be bought");
r = await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock" }); ok(r.st === 401, "checkout without sign-in -> 401");
r = await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock" }, { cookie: B, ctx: "production" }); ok(r.st === 400, "the mock gateway is off in production");
r = await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock" }, { cookie: B, origin: "https://evil.example" }); ok(r.st === 403, "cross-site checkout refused");
// R080: a section with nothing published in this deploy's paid bundle is not sold, and /api/sections says ready:false
{ const full = globalThis.__BIRJIS_TEST_PAID, R8 = await signup("r080@example.com");   // own user: checkout allows 6 tries per user in 10 minutes
  globalThis.__BIRJIS_TEST_PAID = { ...full, publish_drafts: false, parts: {}, lessons: { E001: { id: "E001", status: "published", free: true }, E003: { id: "E003", status: "draft", free: false } } };
  r = await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock" }, { cookie: R8 }); ok(r.st === 409 && r.j.error === "section_not_ready", "R080: no published Cessna lesson or part -> checkout 409 section_not_ready");
  r = await call(fns.commerce, "/api/sections", undefined, { cookie: R8 }); const rd = Object.fromEntries(r.j.sections.map((x) => [x.id, x.ready]));
  ok(r.st === 200 && rd[1] === false && Object.keys(rd).join() === "1", "R080: /api/sections reports section 1 ready:false, and lists no hidden section " + JSON.stringify(rd));
  r = await call(fns.commerce, "/api/account", undefined, { cookie: R8 }); ok(r.j.sections.find((x) => x.id === 1).ready === false, "R080: /api/account carries ready:false too");
  globalThis.__BIRJIS_TEST_PAID = { ...globalThis.__BIRJIS_TEST_PAID, publish_drafts: true };   // a preview bundle built with drafts shows them, so it may sell them
  r = await call(fns.commerce, "/api/sections"); ok(r.j.sections.find((x) => x.id === 1).ready === true, "R080: a drafts bundle (preview) counts its drafts");
  globalThis.__BIRJIS_TEST_PAID = { ...full, legacy: { sections: [2, 3], hand: {} } };
  r = await call(fns.checkout, "/api/checkout", { section: 2, provider: "mock" }, { cookie: R8 }); ok(r.st === 409 && r.j.error === "section_not_ready", "R080: an empty library bundle -> section 2 not sold");
  globalThis.__BIRJIS_TEST_PAID = full; }
{ const { summarize } = await import("../netlify/lib/paid_summary.mjs"), bp = path.join(ROOT, "build/paid");   // the built summary matches the built bundle
  ok(JSON.stringify(summarize(JSON.parse(fs.readFileSync(bp + "/content.json", "utf8")))) === fs.readFileSync(bp + "/ready.json", "utf8"), "R080: build/paid/ready.json = summary of build/paid/content.json (counts only)"); }
// the English siblings (*_en) travel with their Arabic into the function's bundle (tools/pages/paid.mjs): every lesson and part card the
// bundle serves is the content file whole (its English included), and the cockpit modes keep each *_en of cockpit-modes.json
{ const { cockpitModesPayload } = await import("../tools/pages/paid.mjs"), CJ = JSON.parse(fs.readFileSync(path.join(ROOT, "build/paid/content.json"), "utf8"));
  const enOf = (o, out = []) => { if (Array.isArray(o)) o.forEach((x) => enOf(x, out)); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (k.endsWith("_en") && k !== "title_en" && k !== "name_en") out.push(k + "=" + JSON.stringify(v)); else enOf(v, out); } return out; };
  const files = [...["engineer", "pilot"].flatMap((t) => fs.readdirSync(path.join(ROOT, "content/c172/lessons", t)).map((f) => ["lessons", `content/c172/lessons/${t}/${f}`])), ...fs.readdirSync(path.join(ROOT, "content/c172/parts")).map((f) => ["parts", `content/c172/parts/${f}`])];
  let served = 0, withEn = 0; const lost = [];
  for (const [k, f] of files) { const D = JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8")), B = CJ[k][D.id]; if (!B) continue; served++; const want = enOf(D); if (want.length) withEn++;
    if (JSON.stringify(enOf(B)) !== JSON.stringify(want)) lost.push(D.id); }
  const M = JSON.parse(fs.readFileSync(path.join(ROOT, "content/c172/cockpit-modes.json"), "utf8")), mEn = enOf(M), bEn = enOf(CJ.cockpit_modes || {});
  ok(!lost.length && JSON.stringify(bEn) === JSON.stringify(mEn), `build/paid/content.json: the ${served} lessons and part cards it serves keep their English exactly (${withEn} have some), and the cockpit modes their ${mEn.length} English texts ${lost.slice(0, 5).join(" ")}`);
  const syn = cockpitModesPayload({ checklist: [{ step_ar: "خ", step_en: "S" }], sim_intro_ar: "م", sim_intro_en: "Sim", sim_realign_ar: "ض", fail_intro_ar: "ع", fail_intro_en: "Fail", failures: { vac: { effect_ar: "ف", effect_en: "Vac" } }, facts_used: [] });
  ok(syn.sim_intro_en === "Sim" && syn.fail_intro_en === "Fail" && !("sim_realign_en" in syn) && syn.checklist[0].step_en === "S" && syn.failures.vac.effect_en === "Vac"
    && JSON.stringify(Object.keys(cockpitModesPayload({ checklist: [], sim_intro_ar: "a", sim_realign_ar: "b", fail_intro_ar: "c", failures: {} }))) === '["checklist","sim_intro_ar","sim_realign_ar","fail_intro_ar","failures","facts_used"]',
    "paid.mjs cockpitModesPayload: each mode text with its English when it has one (positive control), and the same keys as before without English"); }
// H1: on a preview the mock gateway is for the admin and the MOCK_TESTERS only (a free mock "payment" would open every paid lesson and Meyslon)
const E = await signup("e@example.com");
r = await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock" }, { cookie: E }); ok(r.st === 403 && r.j.error === "mock_testers_only", "preview: a visitor who is not a tester cannot pay with the mock gateway");
r = await call(fns.commerce, "/api/account", undefined, { cookie: E }); ok(r.st === 200 && !r.j.providers.includes("mock"), "preview: the mock gateway is not offered to a visitor who is not a tester");
r = await call(fns.commerce, "/api/account", undefined, { cookie: A }); ok(r.st === 200 && r.j.providers.includes("mock"), "preview: the mock gateway is offered to a tester");

// ---- mock payment: pay -> signed return -> status query -> one grant
const pageUrl = new URL(SITE + (await C.getPayment(ref1) && (await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock" }, { cookie: A })).j.redirectUrl));
const refA = pageUrl.searchParams.get("ref"), sigA = pageUrl.searchParams.get("sig");
r = await call(fns.commerce, pageUrl.pathname + pageUrl.search); ok(r.st === 200 && r.t.includes("بوابة دفع تجريبية"), "mock gateway page");
r = await call(fns.commerce, "/api/payments/mock/complete", undefined, { form: { ref: refA, sig: "forged", result: "paid" } }); ok(r.st === 403, "mock gateway refuses a forged page signature");
r = await call(fns.commerce, "/api/payments/mock/complete", undefined, { form: { ref: refA, sig: sigA, result: "paid" } }); ok(r.st === 303, "mock pay");
const ret = new URL(r.loc, SITE);
r = await call(fns.commerce, ret.pathname + "?ref=" + refA + "&token=forged"); ok(r.loc.includes("pay=invalid"), "forged return token refused");
r = await call(fns.commerce, ret.pathname + ret.search); ok(r.loc.includes("pay=paid"), "signed return -> paid");
let eA = await C.getEntitlement(ua, 1); const exp1 = Date.parse(eA.expires_at);
ok(Math.abs(exp1 - (Date.now() + 365 * 86400_000)) < 120_000 && eA.source === "mock", "payment grants 365 days");
r = await call(fns.commerce, ret.pathname + ret.search); eA = await C.getEntitlement(ua, 1); ok(Date.parse(eA.expires_at) === exp1, "repeated return does not grant twice");
r = await call(fns.commerce, "/api/payments/status?ref=" + refA, undefined, { cookie: A }); ok(r.j.status === "paid" && r.j.ent["1"].live, "status endpoint");
r = await call(fns.commerce, "/api/payments/status?ref=" + refA, undefined, { cookie: B }); ok(r.st === 404, "another user cannot read my payment");

// ---- webhooks: forged signature, duplicate event, amount mismatch
const wh = (b, sig) => call(fns.commerce, "/api/webhooks/mock", JSON.stringify(b), { headers: { "x-mock-signature": sig ?? mock.sign("wh:" + JSON.stringify(b)) } });
r = await wh({ eventId: "e1", ref: ref1 }, "forged"); ok(r.st === 401, "forged webhook -> 401");
await mock.complete(ref1, mock.sign("page:" + ref1), "paid");
r = await wh({ eventId: "e2", ref: ref1 }); const ub = await uid("b@example.com"); let eB = await C.getEntitlement(ub, 1);
ok(r.st === 200 && eB?.status === "active", "signed webhook + gateway status -> grant");
const expB = eB.expires_at; r = await wh({ eventId: "e2", ref: ref1 }); ok(r.j.duplicate === true, "repeated webhook event ignored");
r = await wh({ eventId: "e3", ref: ref1 }); eB = await C.getEntitlement(ub, 1); ok(eB.expires_at === expB, "new event for a paid payment changes nothing");
const t = await call(fns.checkout, "/api/checkout", { section: 2, provider: "mock" }, { cookie: B }); const refT = t.j.ref;
await mock.complete(refT, mock.sign("page:" + refT), "tamper"); r = await wh({ eventId: "e4", ref: refT });
ok((await C.getPayment(refT)).status === "failed" && (await C.getPayment(refT)).failure === "amount_mismatch" && !(await C.getEntitlement(ub, 2)), "different amount -> failed, nothing granted");
const f = await call(fns.checkout, "/api/checkout", { section: 2, provider: "mock" }, { cookie: B }); await mock.complete(f.j.ref, mock.sign("page:" + f.j.ref), "fail");
await wh({ eventId: "e5", ref: f.j.ref }); ok((await C.getPayment(f.j.ref)).status === "failed" && !(await C.getEntitlement(ub, 2)), "failed payment grants nothing");
ok((await C.settlePayment(ref1, { status: "paid", amount: 15000, currency: "IQD", ref: "BRJ-OTHER" })).duplicate, "settling a paid payment again is a no-op");
// L3 + the order in CLAUDE.md: verify -> load the payment -> gateway status and comparison -> event (onlyIfNew) -> grant (ETag) -> 200.
// An event that arrives while the payment is still pending is not consumed, so the gateway's retry still settles it.
const LP = await call(fns.checkout, "/api/checkout", { section: 2, provider: "mock" }, { cookie: A });
r = await wh({ eventId: "e-pend", ref: LP.j.ref }); ok(r.st === 200 && r.j.status === "pending" && !(await cm.get("wh/mock/e-pend")), "L3: an event for a still-pending payment is not marked processed");
await mock.complete(LP.j.ref, mock.sign("page:" + LP.j.ref), "paid");
{ const log = [], g0 = cm.get, s0 = cm.set; cm.get = async (k) => { log.push("get " + k.split("/")[0]); return g0(k); }; cm.set = async (k, v, c) => { log.push("set " + k.split("/")[0]); return s0(k, v, c); };
  r = await wh({ eventId: "e-pend", ref: LP.j.ref }); cm.get = g0; cm.set = s0;
  ok(r.st === 200 && !r.j.duplicate && (await C.getPayment(LP.j.ref)).status === "paid" && (await C.getEntitlement(ua, 2))?.applied?.includes("pay:" + LP.j.ref), "L3: the gateway's retry of that event settles the payment once it is paid");
  const iSt = log.indexOf("get mock"), iEv = log.indexOf("set wh"), iPay = log.indexOf("set pay"), iEnt = log.indexOf("set ent");
  ok(iSt >= 0 && iSt < iEv && iEv < iPay && iPay < iEnt, "webhook order: gateway status and comparison, then the event (onlyIfNew), then the grant: " + log.join(",")); }
r = await wh({ eventId: "e-pend", ref: LP.j.ref }); ok(r.j.duplicate === true, "L3: ...and after that the same event is a duplicate");

// ---- renewal keeps the days left: max(expires_at, now) + 365
const early = await C.grant(ub, 1, 365, "admin", "renew-test"); ok(Math.abs(Date.parse(early.entitlement.expires_at) - (Date.parse(expB) + 365 * 86400_000)) < 2000, "early renewal adds to the current end");
ok((await C.grant(ub, 1, 365, "admin", "renew-test")).already === true, "the same payment id is applied once");

// ---- refunds take the days back
const exB = Date.parse((await C.getEntitlement(ub, 1)).expires_at); await C.refundPayment(ref1, "test");
ok(Math.abs(Date.parse((await C.getEntitlement(ub, 1)).expires_at) - (exB - 365 * 86400_000)) < 2000, "refund removes the 365 days of that payment");

// ---- vouchers: once, hash only, guessing limited
r = await call(fns.admin2, "/api/admin2/vouchers", { section: 2, days: 365, count: 3 }, { cookie: ADM });
const codes = r.t.trim().split("\n").slice(1).map((l) => l.split(",")[0]); ok(r.st === 200 && codes.length === 3 && /^BRJS-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(codes[0]), "admin makes a CSV of codes");
const dump = JSON.stringify([...cm.m.entries()]); ok(!codes.some((c) => dump.includes(c) || dump.includes(C.normCode(c))), "codes are stored as hashes only");
r = await call(fns.redeem, "/api/redeem", { code: codes[0].toLowerCase() }, { cookie: A }); ok(r.st === 200 && r.j.section_id === 2, "code redeemed (case-insensitive)");
r = await call(fns.redeem, "/api/redeem", { code: codes[0] }, { cookie: B }); ok(r.st === 400 && r.j.error === "used", "a used code cannot be used again");
r = await call(fns.content, "/api/legacy/lesson/itf/3", undefined, { cookie: A }); ok(r.st === 200 && r.j.lesson.intro[0].includes("مدفوع") && r.j.en?.AbCd1234 === "Paid library English", "section 2 from a code opens the airliner library, with its English");
// I1: the legacy app merges only well-formed English entries of a paid lesson into its dictionary (an 8-character hash key, a value
// that cannot open an HTML tag), so a response cannot plant markup or overwrite __proto__; the maths lines with "<" are kept
{ const vm = await import("node:vm"), src = fs.readFileSync(path.join(ROOT, "src/js/186f-x_legacy_paid.js"), "utf8").split("\n").filter((l) => /^function lp(Clean|En)\(/.test(l)).join("\n");
  const ctx = vm.createContext({ IL: { d: { keep0001: "Old" }, cache: new Map([["x", 1]]) } }); vm.runInContext(src, ctx);
  const wire = '{"AbCd1234":"Good","_BSGU9ig":"stable if 0 < K < 20","keep0001":"<img src=x onerror=alert(1)>","Zz9-Zz9_":"a </b> close","__proto__":{"polluted":1},"toolongkey1":"x","short":"x","Ef_Gh-12":5}';
  vm.runInContext(`lpEn(JSON.parse(${JSON.stringify(wire)})); lpEn(null); lpEn("x");`, ctx);
  const d = vm.runInContext("IL.d", ctx), got = Object.keys(d).sort().join(","), lpd = Object.keys(vm.runInContext("IL.lpd", ctx)).sort().join(",");
  ok(got === "AbCd1234,_BSGU9ig,keep0001" && d.keep0001 === "Old" && d._BSGU9ig.includes("0 < K") && lpd === "AbCd1234,_BSGU9ig" && Object.getPrototypeOf(d) === Object.prototype && !("polluted" in d) && vm.runInContext("({}).polluted === undefined && IL.cache.size === 0", ctx),
    "I1: lpEn keeps hash keys with plain-text values only (no markup, no __proto__, no bad keys) " + got + " | " + lpd);
  const real = JSON.parse(fs.readFileSync(path.join(ROOT, "build/paid/legacy.json"), "utf8")).en || {}; let all = 0, kept = 0;
  for (const m of Object.values(real)) { all += Object.keys(m).length; kept += Object.keys(vm.runInContext(`lpClean(${JSON.stringify(m)})`, ctx)).length; }
  ok(all > 2000 && kept === all, `I1: no real library translation is dropped by the filter (${kept}/${all})`); }
const D = await signup("d@example.com"); await call(fns.redeem, "/api/redeem", { code: codes[1] }, { cookie: D });
r = await call(fns.content, "/api/lesson/1/E002", undefined, { cookie: D }); ok(r.st === 402, "section 2 does not open a section-1 lesson");
r = await call(fns.content, "/api/legacy/lesson/itf/3", undefined, { cookie: D }); ok(r.st === 200, "a section-2 code opens the shared airliner library");
// H1: outside production Meyslon answers the admin and the MOCK_TESTERS only (D owns section 2 but is not a tester); production is unchanged
r = await call(ask, "/api/ask", { prompt: "" }, { cookie: D }); ok(r.st === 403 && r.j.error === "testers_only", "preview: Meyslon refuses a buyer who is not a tester");
r = await call(ask, "/api/ask", { prompt: "" }, { cookie: A }); ok(r.st === 400 && r.j.error === "empty", "preview: Meyslon lets a tester through");
r = await call(ask, "/api/ask", { prompt: "" }, { cookie: D, ctx: "production" }); ok(r.st === 400 && r.j.error === "empty", "production: Meyslon answers a section owner as before");
r = await call(ask, "/api/ask", { prompt: "" }, { ctx: "branch-deploy" }); ok(r.st === 403, "branch deploy: Meyslon refuses a signed-out visitor");
let lastSt = 0; for (let i = 0; i < 6; i++) lastSt = (await call(fns.redeem, "/api/redeem", { code: "BRJS-AAAA-AAAA-AAA" + i }, { cookie: B })).st; ok(lastSt === 429, "guessing codes is rate limited");
r = await call(fns.admin2, "/api/admin2/audit", undefined, { cookie: ADM }); ok(r.j.audit.some((a) => a.action === "vouchers"), "admin actions are audited");

// ---- monthly subscribers before v2 keep their access (migration)
const mu = await US.get("u/" + ub); mu.paidUntil = Date.now() + 10 * 86400_000; delete mu.migratedV2; await US.set("u/" + ub, mu);
r = await call(account, "/api/auth/me", undefined, { cookie: B }); ok(r.j.user.ent?.["3"]?.live && r.j.user.ent["3"].source === "migration", "monthly subscriber gets the migration sections");
// L2: a visit on a preview migrates the subscriber in the preview store only; production still migrates them (no flag on the shared user record)
{ const LM = await signup("l2@example.com"), lid = await uid("l2@example.com"), pv = C.memStore();
  const u0 = await US.get("u/" + lid); u0.paidUntil = Date.now() + 20 * 86400_000; await US.set("u/" + lid, u0);
  globalThis.__BIRJIS_TEST_COMMERCE = pv; r = await call(account, "/api/auth/me", undefined, { cookie: LM, ctx: "deploy-preview" }); globalThis.__BIRJIS_TEST_COMMERCE = cm;
  ok(r.j.user.ent?.["3"]?.live && !!(await pv.get("mig/" + lid)) && !(await US.get("u/" + lid)).migratedV2, "L2: the preview visit migrates into the preview store, and the user record keeps no flag");
  r = await call(account, "/api/auth/me", undefined, { cookie: LM, ctx: "production" });
  ok(r.j.user.ent?.["3"]?.live && r.j.user.ent["3"].source === "migration" && !!(await cm.get("mig/" + lid)), "L2: production still migrates the subscriber after a preview visit");
  const e3 = (await cm.get(`ent/${lid}/3`)).updated_at; await call(account, "/api/auth/me", undefined, { cookie: LM, ctx: "production" });
  ok((await cm.get(`ent/${lid}/3`)).updated_at === e3, "L2: the migration runs once per store (marker mig/<uid>)"); }

// ---- M2: a password change that lands between /api/auth/me's read and its write is not undone (the stolen cookie and the old password die)
const RU = await signup("race@example.com"), ruid = await uid("race@example.com");
{ const u0 = await US.get("u/" + ruid); u0.paidUntil = Date.now() + 5 * 86400_000; u0.last = 0; await US.set("u/" + ruid, u0); }   // a monthly subscriber: /me has a migration to save
let raced = null; const realGet = cm.get;
cm.get = async (k) => { if (!raced && k.startsWith("ent/" + ruid + "/")) raced = await call(account, "/api/auth/password", { old: "correct-horse-1", password: "brand-new-pass-2" }, { cookie: RU }); return realGet(k); };
r = await call(account, "/api/auth/me", undefined, { cookie: RU }); cm.get = realGet;
ok(r.st === 200 && raced?.st === 200, "M2: the password changed while /me was between its read and its write");
r = await call(account, "/api/auth/me", undefined, { cookie: RU }); ok(r.j.user === null, "M2: the old (stolen) cookie no longer works");
r = await call(account, "/api/auth/login", { email: "race@example.com", password: "correct-horse-1" }, { ip: "10.0.2.1" }); ok(r.st === 401, "M2: the old password no longer works");
r = await call(account, "/api/auth/login", { email: "race@example.com", password: "brand-new-pass-2" }, { ip: "10.0.2.2" }); ok(r.st === 200, "M2: the new password works");

// ---- gateway signatures
process.env.ZAINCASH_API_KEY = "zc-test-key-" + crypto.randomBytes(8).toString("hex");
const jwt = (o, k) => { const h = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url"), p = Buffer.from(JSON.stringify(o)).toString("base64url"); return `${h}.${p}.${crypto.createHmac("sha256", k).update(h + "." + p).digest("base64url")}`; };
ok(zc.verifyJwt(jwt({ externalReferenceId: "R1" }, process.env.ZAINCASH_API_KEY)).externalReferenceId === "R1", "ZainCash: a JWT signed with the API key is accepted");
let threw = false; try { zc.verifyJwt(jwt({ externalReferenceId: "R1" }, "wrong")); } catch { threw = true; } ok(threw, "ZainCash: a JWT with another key is refused");
threw = false; try { zc.verifyJwt(jwt({ x: 1, exp: 1 }, process.env.ZAINCASH_API_KEY)); } catch { threw = true; } ok(threw, "ZainCash: an expired JWT is refused");
const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }); process.env.QICARD_PUBLIC_KEY = publicKey.export({ type: "spki", format: "pem" });
const qb = { paymentId: "P1", amount: 15000, currency: "IQD", creationDate: "2026-11-30T10:00:00Z", status: "SUCCESS", requestId: "R9" };
const qsig = crypto.sign("sha256", Buffer.from(qi.signedString(qb)), privateKey).toString("base64");
const qreq = (s) => new Request(SITE + "/api/webhooks/qicard", { method: "POST", headers: { "x-signature": s } });
ok((await qi.verifyWebhook(qreq(qsig), JSON.stringify(qb))).txn === "P1", "Qi: RSA-signed webhook accepted");
threw = false; try { await qi.verifyWebhook(qreq(qsig), JSON.stringify({ ...qb, amount: 1 })); } catch { threw = true; } ok(threw, "Qi: changed webhook body refused");

// ---- M3: Qi Card. One gateway transaction settles one payment; a transaction from an unsigned source is never bound to a payment.
// The Qi API is a stubbed fetch (no network): QI.create answers Create Payment, QI.status[<paymentId>] answers Get Payment Status.
const QI = { create: () => ({}), status: {} }; const fetch0 = globalThis.fetch;
globalThis.fetch = async (u, o = {}) => { const url = String(u); if (!url.startsWith("https://qi.test/")) throw new Error("no network in tests: " + url);
  const send = (j) => new Response(JSON.stringify(j), { status: 200, headers: { "content-type": "application/json" } });
  if (url.endsWith("/payment") && o.method === "POST") return send(QI.create(JSON.parse(o.body)));
  const m = url.match(/\/payment\/([^/]+)\/status$/); return send((m && QI.status[decodeURIComponent(m[1])]) || { status: "PENDING" }); };
const qiKey = process.env.QICARD_PUBLIC_KEY; delete process.env.QICARD_PUBLIC_KEY;
Object.assign(process.env, { QICARD_TERMINAL_ID: "term-test", QICARD_USERNAME: "user-test", QICARD_PASSWORD: "pass-test", QICARD_BASE: "https://qi.test/api/v1" });
const Q = await signup("qi@example.com"), qid = await uid("qi@example.com");
r = await call(fns.checkout, "/api/checkout", { section: 1, provider: "qicard" }, { cookie: Q, ctx: "production" }); ok(r.st === 400 && r.j.error === "provider", "M3: Qi Card is off in production without QICARD_PUBLIC_KEY (unsigned webhooks)");
QI.create = () => ({ formUrl: "https://qi.test/pay/1", id: "T-NONAME" });
r = await call(fns.checkout, "/api/checkout", { section: 1, provider: "qicard" }, { cookie: Q }); const noIdRef = (await C.paymentsOf(qid))[0]?.ref;
ok(r.st === 502 && r.j.error === "qicard_no_payment_id" && (await C.getPayment(noIdRef))?.status === "failed", "M3: checkout fails when Qi's reply has no payment id");
const qp = await C.createPaymentRecord({ user: { id: qid }, sec: 1, provider: "qicard", amount: 15000 });
r = await call(fns.commerce, `/api/payments/return/qicard?ref=${qp.ref}&paymentId=T-ATTACKER`); ok(!(await C.getPayment(qp.ref)).provider_txn_id, "M3: an unsigned return does not bind a transaction to a payment");
r = await call(fns.commerce, "/api/webhooks/qicard", JSON.stringify({ paymentId: "T-ATTACKER2", requestId: qp.ref, status: "SUCCESS", amount: 15000, currency: "IQD" }));
ok(r.st === 200 && !(await C.getPayment(qp.ref)).provider_txn_id, "M3: an unsigned webhook (preview, no key) does not bind a transaction either");
QI.create = (b) => ({ formUrl: "https://qi.test/pay/2", paymentId: "T-" + b.requestId });
r = await call(fns.checkout, "/api/checkout", { section: 1, provider: "qicard" }, { cookie: Q }); const q1 = r.j.ref;
ok(r.st === 200 && (await C.getPayment(q1)).provider_txn_id === "T-" + q1, "M3: checkout stores Qi's payment id");
QI.status["T-" + q1] = { status: "SUCCESS", amount: 15000, currency: "IQD" };   // the status reply does not name our reference
r = await call(fns.commerce, "/api/payments/status?ref=" + q1, undefined, { cookie: Q }); ok(r.j.status === "failed" && (await C.getPayment(q1)).failure === "reference_mismatch", "M3: a paid status without our reference is a mismatch, nothing granted");
r = await call(fns.checkout, "/api/checkout", { section: 1, provider: "qicard" }, { cookie: Q }); const q2 = r.j.ref;
QI.status["T-" + q2] = { status: "SUCCESS", amount: 15000, currency: "IQD", requestId: q2 };
r = await call(fns.commerce, "/api/payments/status?ref=" + q2, undefined, { cookie: Q }); ok(r.j.status === "paid" && r.j.ent["1"]?.live, "M3: a paid status naming our reference settles and grants");
const q3 = await C.createPaymentRecord({ user: { id: qid }, sec: 1, provider: "qicard", amount: 15000 });
r = await C.settlePayment(q3.ref, { status: "paid", amount: 15000, currency: "IQD", ref: q3.ref, txn: "T-" + q2 }); ok(!r.ok && r.reason === "txn_reused" && !(await C.getPayment(q3.ref)).granted, "M3: one gateway transaction cannot settle a second payment (txn_reused)");
ok((await C.settlePayment(q2, { status: "paid", amount: 15000, currency: "IQD", ref: q2, txn: "T-" + q2 })).ok, "M3: the same payment settling again with its own transaction is fine");
process.env.QICARD_PUBLIC_KEY = qiKey; globalThis.fetch = fetch0;
r = await call(fns.commerce, "/api/webhooks/qicard", JSON.stringify(qb), { ctx: "production" }); ok(r.st === 401, "M3: in production with the key, an unsigned Qi webhook is refused");

// ---- daily job: reminders once, reconciliation of old pending payments
const uc = await signup("c@example.com"); const ucid = await uid("c@example.com");
await C.setExpiry(ucid, 1, Date.now() + 7 * 86400_000 - 3600_000, "admin", "reminder test");
let d = await daily(); const d2 = await daily(); ok(d.reminders >= 1 && d2.reminders === 0 && (await C.noticesOf(ucid)).length === 1, "7-day reminder written once");
const pend = await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock" }, { cookie: uc }); await mock.complete(pend.j.ref, mock.sign("page:" + pend.j.ref), "paid");
const pi = await cm.get("pend/" + pend.j.ref); await cm.set("pend/" + pend.j.ref, { ...pi, at: new Date(Date.now() - 3600_000).toISOString() });
d = await daily(Date.now(), { deployContext: "deploy-preview" }); ok(d.reconciled >= 1 && (await C.getPayment(pend.j.ref)).status === "paid", "reconciliation settles an old pending payment");

// one entry the job cannot use is counted and skipped (security review: the ent/ loop ran first, so one bad entry also stopped the
// reconciliation): here an entitlement whose stored user id cannot be a key, and a pending entry whose payment read fails
{ await signup("daily-skip@example.com"); const udd = await uid("daily-skip@example.com"), g0 = cm.get, warns = [], warn0 = console.warn, soon = Date.now() + 7 * 86400_000 - 3600_000;
  await cm.set("ent/0-trap/1", { user_id: "x/../y", section_id: 1, status: "active", starts_at: new Date().toISOString(), expires_at: new Date(soon).toISOString() });
  await C.setExpiry(udd, 1, soon, "admin", "reminder test");
  await cm.set("pend/0-trap", { ref: "0-trap", at: new Date(Date.now() - 3600_000).toISOString() }); cm.get = async (k) => { if (k === "pay/0-trap") throw new Error("one read failed"); return g0(k); };
  const p2 = await call(fns.checkout, "/api/checkout", { section: 2, provider: "mock" }, { cookie: uc }); await mock.complete(p2.j.ref, mock.sign("page:" + p2.j.ref), "paid");
  const pi2 = await cm.get("pend/" + p2.j.ref); await cm.set("pend/" + p2.j.ref, { ...pi2, at: new Date(Date.now() - 3600_000).toISOString() });
  console.warn = (...a) => warns.push(a.join(" ")); let dj;
  try { dj = await daily(Date.now(), { deployContext: "deploy-preview" }); } catch (e) { dj = { threw: e.message }; } finally { console.warn = warn0; cm.get = g0; }
  await cm.del("ent/0-trap/1"); await cm.del("pend/0-trap");
  ok(!dj.threw && dj.failed === 2 && dj.reminders === 1 && (await C.noticesOf(udd)).length === 1 && dj.reconciled === 1 && (await C.getPayment(p2.j.ref)).status === "paid"
    && warns.length === 2 && !warns.some((w) => /0-trap|x\/\.\./.test(w)), "daily job: one entry that fails is counted and skipped; the other reminders and the reconciliation still run " + JSON.stringify(dj)); }

ok(C.storeName() === "birjis-commerce-preview", "deploy previews use their own commerce store (a mock payment cannot unlock production)");

// ---- prepaid seed codes and the one-time owner code (tools/codes/seed_codes.mjs -> netlify/lib/seed-codes.mjs -> POST /api/redeem).
// TEST codes only: the real generator writes them into a temporary module and CSV outside the repository, and this process pushes those
// entries into the imported SEED_CODES array. Production has no way to add codes (no variable, no global): only the committed module.
const SC = await import("../netlify/lib/seed-codes.mjs"), SD = await import("../netlify/lib/seed.mjs"); let seedPlain = [];
{ const { spawnSync } = await import("node:child_process"), os = await import("node:os"), { pathToFileURL } = await import("node:url");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "birjis-seed-")), mod = path.join(tmp, "seed-codes.mjs"), csv = path.join(tmp, "codes.csv");
  const gen = (out, batch = "test-batch", more = ["--count", "4", "--sections", "1,2,3", "--days", "365", "--owner", "1"], m = mod) =>
    spawnSync(process.execPath, [path.join(ROOT, "tools/codes/seed_codes.mjs"), ...more, "--batch", batch, "--module", m, "--out", out], { encoding: "utf8" });
  for (const inside of [path.join(ROOT, "dist", "codes-test.csv"), path.join(ROOT, "codes-test.csv"), path.join(ROOT, "..codes-test.csv")]) {
    const g = gen(inside); ok(g.status !== 0 && /refusing --out inside the repository/.test(g.stderr) && !fs.existsSync(inside) && !fs.existsSync(mod), "seed generator: refuses --out inside the repository: " + path.relative(ROOT, inside)); }
  // nor inside ANY other git working tree (a git worktree has a .git FILE, a second clone a .git folder), at any depth or through a symlink:
  // git add -A there would commit the plain codes, the owner code included. A plain folder next to them still works.
  { const g0 = fs.mkdtempSync(path.join(os.tmpdir(), "birjis-seed-git-")), wt = path.join(g0, "worktree"), cl = path.join(g0, "clone"), plain = path.join(g0, "plain");
    fs.mkdirSync(path.join(wt, "deep", "er"), { recursive: true }); fs.writeFileSync(path.join(wt, ".git"), "gitdir: /nonexistent/.git/worktrees/x\n");
    fs.mkdirSync(path.join(cl, ".git", "objects"), { recursive: true }); fs.mkdirSync(plain); fs.symlinkSync(wt, path.join(plain, "link"));
    for (const inside of [path.join(wt, "codes.csv"), path.join(wt, "deep", "er", "codes.csv"), path.join(cl, "codes.csv"), path.join(plain, "link", "codes.csv")]) {
      const g = gen(inside); ok(g.status !== 0 && /not inside any git working tree/.test(g.stderr) && !fs.existsSync(inside) && !fs.existsSync(mod),
        "seed generator: refuses --out inside another git checkout (.git file or folder): " + path.relative(g0, inside) + " " + g.stderr.trim()); }
    const pm = path.join(plain, "seed-codes.mjs"), g = gen(path.join(plain, "codes.csv"), "plain-batch", undefined, pm);
    ok(g.status === 0 && fs.existsSync(path.join(plain, "codes.csv")) && fs.existsSync(pm) && !fs.existsSync(mod), "seed generator: a plain temp folder next to them still works " + g.stderr.trim());
    fs.rmSync(g0, { recursive: true, force: true }); }
  // defence in depth: git ignores every CSV here, and npm run check:secrets flags a plain code copied into any other file
  // (a code made now, in a throwaway git repository; the documented placeholder BRJ-XXXXX-XXXXX-XXXXX-XXXXX stays allowed)
  { const ign = ["codes.csv", "tools/codes/Codes-2027.CSV"].map((p) => spawnSync("git", ["check-ignore", "-q", "--no-index", p], { cwd: ROOT }).status);
    ok(ign.every((s) => s === 0), "git ignores CSV files (the plain codes), any letter case " + ign.join(","));
    const g1 = fs.mkdtempSync(path.join(os.tmpdir(), "birjis-secrets-")), scan = () => spawnSync(process.execPath, [path.join(ROOT, "scripts/check-secrets.mjs")], { cwd: g1, encoding: "utf8" });
    let code; do code = SD.newSeedCode(); while (/check-secrets|example|test|fake|forged|dummy|correct-horse/i.test(code));
    spawnSync("git", ["init", "-q"], { cwd: g1 }); fs.writeFileSync(path.join(g1, "notes.md"), "my code: " + code + "\n"); const s1 = scan();
    fs.writeFileSync(path.join(g1, "notes.md"), "a code looks like BRJ-XXXXX-XXXXX-XXXXX-XXXXX\n"); const s2 = scan();
    // a word on the line (test, example, dummy...) does not exempt a code, only a test file's path does (security review nit)
    fs.writeFileSync(path.join(g1, "notes.md"), "my test code " + code + " (example, dummy)\n"); const s3 = scan();
    fs.rmSync(path.join(g1, "notes.md")); fs.mkdirSync(path.join(g1, "tests")); fs.writeFileSync(path.join(g1, "tests", "fixture.mjs"), code + "\n"); const s4 = scan();
    // only a test file's path exempts a code: a script (.js .mjs .ts .py .sh...) in a folder tests/ (or test/, __tests__/), or named like
    // x_test.mjs, x.test.js, x.spec.mjs. A path that merely contains the word (latest, contest, attestation, greatest, .example) is scanned,
    // and a code glued to other text (x_<code>, <code>x) is still a code (security review: the exemption was a substring match on the path,
    // and \b missed those two). Nor does a test-like name or folder exempt a file that is not a script: docs/codes-test.md,
    // docs/codes.spec.txt, notes/test/codes.md, test/fixture.txt (security review nit: the name exempted it, whatever the extension)
    const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(g1, f)), { recursive: true }); fs.writeFileSync(path.join(g1, f), t + "\n"); };
    const flag = { "docs/latest-codes.md": code, "contest/winners.txt": code, "owner/attestation.md": code, "owner/greatest-hits.txt": code,
      "owner/codes.example.md": code, ".env.example": "CODE=" + code, "docs/underscore.md": "x_" + code, "docs/suffix.md": code + "x", "docs/glued.md": "الرمز" + code + "abc",
      "docs/codes-test.md": code, "docs/codes.spec.txt": code, "notes/test/codes.md": code, "test/fixture.txt": code, "tests/fixture.json": code, "__tests__/codes.md": code,
      // names git prints C-quoted without -z: Arabic letters, an accent, a double quote (security review: they were skipped silently)
      "docs/أكواد-الطلاب.md": code, "ملاحظات/notes.md": code, "docs/codes é.md": code, 'docs/codes"q.md': code };
    const skip = { "tools/codes/x_test.mjs": code, "site/a.test.js": code, "src/b.spec.mjs": code, "test/fixture.py": code, "__tests__/c.ts": code, "notes/test/run.sh": code,
      "docs/ph.md": "x_BRJ-XXXXX-XXXXX-XXXXX-XXXXXx" };
    for (const [f, t] of Object.entries({ ...flag, ...skip })) put(f, t); const s5 = scan(); fs.rmSync(g1, { recursive: true, force: true });
    const got = [...s5.stdout.matchAll(/^SECRET\? (.+):1: plain prepaid code/gm)].map((m) => m[1]).sort();
    ok(s5.status === 1 && JSON.stringify(got) === JSON.stringify(Object.keys(flag).sort()) && !s5.stdout.includes(code),
      "check:secrets: only a test file's path exempts a code, and a code glued to other text is flagged: " + got.length + " of " + Object.keys(flag).length + " flagged, " + s5.stdout.trim().split("\n").pop());
    ok(s1.status === 1 && /notes\.md:1: plain prepaid code/.test(s1.stdout) && !s1.stdout.includes(code) && s2.status === 0,
      "check:secrets flags a plain prepaid code (without printing it), not the BRJ-XXXXX placeholder: " + s1.stdout.trim().split("\n").pop() + " | " + s2.stdout.trim());
    ok(s3.status === 1 && /notes\.md:1: plain prepaid code/.test(s3.stdout) && !s3.stdout.includes(code) && s4.status === 0,
      "check:secrets flags a code on a line that says test or example; a test script under tests/ is still skipped: " + s3.stdout.trim().split("\n").pop() + " | " + s4.stdout.trim()); }
  let g = gen(csv); const rows = fs.existsSync(csv) ? fs.readFileSync(csv, "utf8").trim().split("\n") : [], sc = rows.slice(1).map((l) => l.split(","));
  ok(g.status === 0 && rows[0] === "code,kind,sections,days,batch" && sc.length === 5 && sc.filter((c) => c[1] === "owner").length === 1 && sc.every((c) => /^BRJ(-[0-9A-HJKMNP-TV-Z]{5}){4}$/.test(c[0])), "seed generator: 4 section codes + 1 owner code (BRJ- + 20 Crockford characters) in the CSV " + g.stderr);
  seedPlain = sc.map((c) => c[0]); const msrc = fs.existsSync(mod) ? fs.readFileSync(mod, "utf8") : "";
  ok(!seedPlain.some((c) => g.stdout.includes(c) || g.stdout.includes(SD.seedNorm(c))) && (fs.statSync(csv).mode & 0o077) === 0, "seed generator: prints counts only, never a code; the CSV is readable by its owner only");
  ok(!seedPlain.some((c) => msrc.includes(c) || msrc.includes(SD.seedNorm(c))) && (msrc.match(/"h":"[0-9a-f]{64}"/g) || []).length === 5, "seed generator: the module holds 5 sha256 hashes and no code");
  g = gen(path.join(tmp, "again.csv"), "test-batch", ["--count", "1", "--sections", "1", "--days", "30"]);
  ok(g.status !== 0 && /already/.test(g.stderr) && !fs.existsSync(path.join(tmp, "again.csv")), "seed generator: a batch name already in the module is refused");
  SC.SEED_CODES.push(...(await import(pathToFileURL(mod).href)).SEED_CODES); fs.rmSync(tmp, { recursive: true, force: true });
  const [sec1, sec2, sec3] = sc.filter((c) => c[1] === "sections").map((c) => c[0]), own = sc.find((c) => c[1] === "owner")?.[0] || "", hOf = (c) => SD.seedHash(SD.seedNorm(c)), D365 = 365 * 86400_000;

  // kind "sections": all three sections for 365 days, one account, max(expires_at, now) + 365
  const S1 = await signup("seed1@example.com"), s1 = await uid("seed1@example.com"), S2 = await signup("seed2@example.com"), s2 = await uid("seed2@example.com");
  const pre = Date.parse((await C.grant(s1, 1, 30, "admin", null)).entitlement.expires_at), t0 = Date.now();   // S1 already owns section 1 for 30 more days
  r = await call(fns.redeem, "/api/redeem", { code: sec1 }, { cookie: S1 }); const e1 = await C.getEntitlement(s1, 1), e2 = await C.getEntitlement(s1, 2), e3 = await C.getEntitlement(s1, 3);
  ok(r.st === 200 && r.j.kind === "sections" && JSON.stringify(r.j.sections) === "[1,2,3]" && r.j.days === 365, "seed code: opens sections 1, 2 and 3 " + JSON.stringify(r.j));
  ok(e1 && Date.parse(e1.expires_at) === pre + D365 && [e2, e3].every((e) => e?.status === "active" && e.source === "seed" && Math.abs(Date.parse(e.expires_at) - (t0 + D365)) < 120_000)
    && r.j.expires_at?.["1"] === e1.expires_at && r.j.expires_at?.["3"] === e3?.expires_at, "seed code: 365 days per section, after the days already left (section 1: 30 + 365)");
  r = await call(fns.content, "/api/lesson/1/E002", undefined, { cookie: S1 }); const lib = await call(fns.content, "/api/legacy/lesson/itf/3", undefined, { cookie: S1 });
  ok(r.st === 200 && lib.st === 200, "seed code: the paid Cessna lesson and the airliner library open");
  r = await call(fns.redeem, "/api/redeem", { code: sec1 }, { cookie: S2 }); ok(r.st === 400 && r.j.error === "used" && !(await C.getEntitlement(s2, 1)) && !(await C.getEntitlement(s2, 2)), "seed code: another account -> used, nothing granted");
  r = await call(fns.redeem, "/api/redeem", { code: sec1.toLowerCase() }, { cookie: S1 });
  ok(r.st === 400 && r.j.error === "already_yours" && (await C.getEntitlement(s1, 1))?.expires_at === e1?.expires_at && (await C.getEntitlement(s1, 3))?.expires_at === e3?.expires_at, "seed code: the same account again -> already_yours, no extra days");
  ok(!!(await cm.get("seed/" + hOf(sec1))) && !(await US.list("seed/")).length, "seed code: its marker is in this deploy's commerce store, not in the shared accounts store");
  const sa = (await C.auditList(300)).find((a) => a.action === "seed_redeem" && a.target === "seed1@example.com");
  ok(sa?.detail?.code === hOf(sec1).slice(0, 16) && !JSON.stringify(await C.auditList(300)).includes(SD.seedNorm(sec1)), "seed code: the redemption is audited with 16 hex characters of the hash, never the code");
  r = await call(fns.redeem, "/api/redeem", { code: " " + sec2.replace(/-/g, " ").replace(/0/g, "O").replace(/1/g, "l").toLowerCase() + " " }, { cookie: S2 });
  ok(r.st === 200 && r.j.kind === "sections" && (await C.getEntitlement(s2, 2))?.status === "active", "seed code: any case, spaces for dashes, O for 0 and l for 1");
  // a wrong code is "invalid" and counts like any attempt: the 6th try in 15 minutes is refused, even with a right code
  const S3 = await signup("seed3@example.com"), miss = [];
  for (let i = 0; i < 5; i++) miss.push((await call(fns.redeem, "/api/redeem", { code: SD.newSeedCode() }, { cookie: S3 })).j?.error);
  r = await call(fns.redeem, "/api/redeem", { code: sec3 }, { cookie: S3 });
  ok(miss.every((x) => x === "invalid") && r.st === 429 && !(await cm.get("seed/" + hOf(sec3))), "seed code: a wrong code -> invalid and counted as an attempt (then 429) " + miss.join(","));
  // no Netlify setting needed: without VOUCHER_PEPPER a seed code works and a wrong code is still just "invalid"; vouchers are unchanged
  const pep = process.env.VOUCHER_PEPPER; delete process.env.VOUCHER_PEPPER; const S4 = await signup("seed4@example.com");
  let bad4 = SD.newSeedCode(); while (/^BRJS/.test(bad4.replace(/[^A-Z0-9]/g, ""))) bad4 = SD.newSeedCode();   // BRJ-S… reads as an activation code (BRJS-…): 503 by design, so one run in 32 failed here
  const m4 = await call(fns.redeem, "/api/redeem", { code: bad4 }, { cookie: S4 }), v4 = await call(fns.redeem, "/api/redeem", { code: codes[2] }, { cookie: S4 });
  r = await call(fns.redeem, "/api/redeem", { code: sec3 }, { cookie: S4 }); process.env.VOUCHER_PEPPER = pep;
  ok(m4.st === 400 && m4.j.error === "invalid" && v4.st === 503 && v4.j.error === "not_configured" && r.st === 200, "seed code: works with no VOUCHER_PEPPER; without it a wrong code is just invalid, and an activation code is never called wrong (503)");
  r = await call(fns.redeem, "/api/redeem", { code: codes[2] }, { cookie: S4 });
  ok(r.st === 200 && Object.keys(r.j).join(",") === "ok,kind,section_id,sections,expires_at,forever" && r.j.section_id === 2 && r.j.forever === false, "vouchers: the answer is ok, kind, section_id, sections, expires_at, forever, and nothing else " + JSON.stringify(r.j));
  // a preview has its own commerce store: a code used there still works once in production
  const prod = C.memStore(); globalThis.__BIRJIS_TEST_COMMERCE = prod; const S5 = await signup("seed5@example.com"), s5 = await uid("seed5@example.com"), S6 = await signup("seed6@example.com");
  r = await call(fns.redeem, "/api/redeem", { code: sec1 }, { cookie: S5, ctx: "production" }); const p6 = await call(fns.redeem, "/api/redeem", { code: sec1 }, { cookie: S6, ctx: "production" });
  globalThis.__BIRJIS_TEST_COMMERCE = cm;
  ok(r.st === 200 && (await prod.get(`ent/${s5}/3`))?.status === "active" && p6.st === 400 && p6.j.error === "used", "seed code: used on a preview, it works once in production's own store (and only once)");

  // kind "owner": the account that redeems it becomes the site owner (admin, full rights), once ever
  const O1 = await signup("boss@example.com"), o1 = await uid("boss@example.com"), O2 = await signup("boss2@example.com");
  const b0 = (await call(account, "/api/auth/me", undefined, { cookie: O1 })).j.user, a0 = await call(fns.admin2, "/api/admin2/audit", undefined, { cookie: O1 });
  ok(b0.admin === false && b0.owner === false && a0.st === 403, "owner code: before it, an ordinary account (admin false, owner false, /api/admin2 403)");
  const envA = [process.env.ADMIN_EMAILS, process.env.ADMIN_IDS]; delete process.env.ADMIN_EMAILS; delete process.env.ADMIN_IDS;   // as in production today
  r = await call(fns.redeem, "/api/redeem", { code: own }, { cookie: O1 }); ok(r.st === 200 && r.j.kind === "owner" && r.j.owner === true, "owner code: redeemed " + JSON.stringify(r.j));
  const me1 = (await call(account, "/api/auth/me", undefined, { cookie: O1 })).j.user, au1 = await call(fns.admin2, "/api/admin2/audit", undefined, { cookie: O1 });
  [process.env.ADMIN_EMAILS, process.env.ADMIN_IDS] = envA;
  ok(me1.admin === true && me1.owner === true, "owner code: /api/auth/me says admin true and owner true (no ADMIN_EMAILS, ADMIN_IDS or Google needed)");
  ok(au1.st === 200 && au1.j.audit.some((x) => x.action === "owner_claim" && x.target === "boss@example.com" && x.detail.code === hOf(own).slice(0, 16)), "owner code: /api/admin2/audit answers 200 and lists owner_claim");
  r = await call(fns.content, "/api/lesson/1/E002", undefined, { cookie: O1 }); const og = await call(fns.admin2, "/api/admin2/grant", { email: "seed4@example.com", section: 1, days: 10 }, { cookie: O1 });
  ok(r.st === 200 && og.st === 200, "owner code: the owner reads every paid lesson and grants sections");
  r = await call(fns.redeem, "/api/redeem", { code: own }, { cookie: O2 }); const me2 = (await call(account, "/api/auth/me", undefined, { cookie: O2 })).j.user;
  ok(r.st === 400 && r.j.error === "used" && me2.admin === false && me2.owner === false, "owner code: a second account -> used, and it stays ordinary");
  globalThis.__BIRJIS_TEST_COMMERCE = C.memStore(); r = await call(fns.redeem, "/api/redeem", { code: own }, { cookie: O2, ctx: "production" }); globalThis.__BIRJIS_TEST_COMMERCE = cm;
  ok(r.st === 400 && r.j.error === "used" && !!(await US.get("seed-owner/" + hOf(own))), "owner code: once ever: its marker is in the shared accounts store, so another deploy refuses it too");
  { const x = await US.get("u/" + o1); x.last = 0; await US.set("u/" + o1, x); }   // make /me write the record
  await call(account, "/api/auth/me", undefined, { cookie: O1 }); r = await call(account, "/api/auth/login", { email: "boss@example.com", password: "correct-horse-1" }, { ip: "10.0.3.1" });
  ok(r.j.user?.owner === true && (await US.get("u/" + o1)).owner === true && (await US.get("u/" + o1)).last > 0, "owner code: the flag survives the record writes of /me and sign-in");
  // a finished claim (marker done) is final: the same account again changes nothing. Here the flag was taken off by hand, and it stays off.
  const ownKey = "seed-owner/" + hOf(own), nOwnAudit = async () => (await C.auditList(1000)).filter((a) => a.action === "owner_claim" && a.target === "boss@example.com").length;
  { const x = await US.get("u/" + o1); delete x.owner; await US.set("u/" + o1, x); }
  const oa0 = await nOwnAudit(), ou0 = (await US.getMeta("u/" + o1)).etag;
  r = await call(fns.redeem, "/api/redeem", { code: own }, { cookie: O1 });
  ok(r.st === 400 && r.j.error === "already_yours" && (await US.get(ownKey))?.done === true && (await US.getMeta("u/" + o1)).etag === ou0 && (await nOwnAudit()) === oa0 && oa0 === 1,
    "owner code: after a finished claim (done) the same account again -> already_yours, the user record is not written, no new audit entry");
  // a marker without done (a claim cut short after it, or a marker the code before the done flag wrote): the same account finishes it
  { const m = await US.get(ownKey); delete m.done; await US.set(ownKey, m); }
  r = await call(fns.redeem, "/api/redeem", { code: own }, { cookie: O1 });
  ok(r.st === 200 && r.j.kind === "owner" && (await US.get("u/" + o1)).owner === true && (await US.get(ownKey))?.done === true && (await nOwnAudit()) === 1,
    "owner code: a marker without done -> the same account finishes the claim (200, owner true, done), still one owner_claim entry " + r.st);

  // no route copies a request into the user record: owner (or admin, paidUntil, sv, id, g) sent by the browser is ignored everywhere
  const evil = { owner: true, admin: true, paidUntil: 4e12, sv: 7, g: "x", id: "evil" };
  r = await call(account, "/api/auth/register", { email: "mallory@example.com", password: "correct-horse-1", name: "m", ...evil }, { ip: "10.0.4.1" });
  let M = "birjis_s=" + /^birjis_s=([^;]*)/.exec(r.sc)[1];
  await call(account, "/api/auth/login", { email: "mallory@example.com", password: "correct-horse-1", ...evil }, { ip: "10.0.4.2" });
  r = await call(account, "/api/auth/password", { old: "correct-horse-1", password: "correct-horse-2", ...evil }, { cookie: M }); M = "birjis_s=" + /^birjis_s=([^;]*)/.exec(r.sc)[1];
  await call(account, "/api/auth/logout", { ...evil }, { cookie: M });   // not "everywhere": this session stays valid
  await call(fns.commerce, "/api/progress", { lessons: {}, ...evil }, { cookie: M, method: "PUT" }); await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock", ...evil }, { cookie: M });
  await call(fns.redeem, "/api/redeem", { code: SD.newSeedCode(), ...evil }, { cookie: M }); await call(fns.admin2, "/api/admin2/grant", { email: "mallory@example.com", section: 1, days: 9, ...evil }, { cookie: M });
  await call(account, "/api/admin/grant", { email: "mallory@example.com", months: 1, ...evil }, { cookie: M });
  const mm = (await call(account, "/api/auth/me", undefined, { cookie: M })).j.user;
  ok(mm && mm.owner === false && mm.admin === false && mm.active === false, "privilege: owner:true in register, login, password, logout, progress, checkout, redeem and the admin routes changes nothing");
  { const { publicKey: gpub, privateKey: gpriv } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }), now = Math.floor(Date.now() / 1000);
    globalThis.__BIRJIS_TEST_GOOGLE_KEYS = [{ ...gpub.export({ format: "jwk" }), kid: "gk", alg: "RS256", use: "sig" }]; process.env.GOOGLE_CLIENT_ID = "cid.test";
    const tok = (p) => { const h = Buffer.from(JSON.stringify({ alg: "RS256", kid: "gk" })).toString("base64url"), b = Buffer.from(JSON.stringify(p)).toString("base64url"); return `${h}.${b}.${crypto.sign("RSA-SHA256", Buffer.from(h + "." + b), gpriv).toString("base64url")}`; };
    for (const [sub, email] of [["g-m1", "mallory@example.com"], ["g-m2", "mallory2@example.com"]]) {   // links the existing account, then creates a new one
      r = await call(account, "/api/auth/google", { credential: tok({ ...evil, iss: "https://accounts.google.com", aud: "cid.test", sub, email, email_verified: true, name: "m", exp: now + 600 }), ...evil }, { ip: "10.0.4.3" });
      ok(r.st === 200 && r.j.user.owner === false && r.j.user.admin === false, `privilege: Google sign-in (${email}) with owner/admin in the token and the body stays ordinary`); }
    delete process.env.GOOGLE_CLIENT_ID; delete globalThis.__BIRJIS_TEST_GOOGLE_KEYS; }
  const recs = []; for (const e of ["mallory@example.com", "mallory2@example.com"]) recs.push(await US.get("u/" + (await uid(e))));
  ok(recs.every((x) => x && !("owner" in x) && !("admin" in x) && !x.paidUntil && x.id !== "evil" && x.g !== "x"), "privilege: the stored user records carry no owner, admin or paidUntil from a request");

  // the committed module: sha256 hashes only (the generator's format), never a code
  const committed = fs.readFileSync(path.join(ROOT, "netlify/lib/seed-codes.mjs"), "utf8"), hs = committed.match(/\b[0-9a-f]{64}\b/g) || [], rest = committed.replace(/\b[0-9a-f]{64}\b/g, "");
  const cE = SC.SEED_CODES.slice(0, SC.SEED_CODES.length - 5);
  ok(!/BRJ[-\s]?[0-9A-Z]{5}/.test(rest) && !/[0-9A-HJKMNP-TV-Z]{20}/.test(rest) && cE.length === hs.length && cE.every((e) => /^[0-9a-f]{64}$/.test(e.h) && (e.kind === "owner" || (e.kind === "sections" && e.days > 0 && e.sections.length > 0))),
    `committed seed module (netlify/lib/seed-codes.mjs): ${cE.length} entries, sha256 hashes only, no plain code`); }

// ---- seed codes: a finished redemption is final, one cut short is finished by a resend, and each is logged once (security review: a code
// replayed for 365 more days once 50 later grants pushed its id out of applied[]; a redemption cut short and completed by a resend that
// answered 400 already_yours and was never logged, for sections and for the owner code). TEST codes pushed into SEED_CODES, taken out after.
{ const hOf = (c) => SD.seedHash(SD.seedNorm(c)), D365 = 365 * 86400_000, extra = [];
  const add = (kind, batch) => { const code = SD.newSeedCode(), h = hOf(code); extra.push(kind === "owner" ? { h, kind, batch } : { h, kind, sections: [1, 2, 3], days: 365, batch }); return code; };
  const cR = add("sections", "test-replay"), cT = add("sections", "test-cut"), cO = add("owner", "test-owner-cut"), cC = add("sections", "test-race"), cS = add("sections", "test-same"),
    cA = add("sections", "test-cut-late"), cP = add("owner", "test-owner-preview");
  const nAudit = async (action, email) => (await C.auditList(1000)).filter((a) => a.action === action && a.target === email).length;
  const ends = async (id) => { const o = []; for (const s of [1, 2, 3]) { const e = await C.getEntitlement(id, s); o.push(e && e.status === "active" ? Date.parse(e.expires_at) : 0); } return o; };
  // a store whose first write of one key throws (a Blobs error or a timeout half-way), otherwise the store itself
  const failOnce = (s, key) => { let armed = true; return { ...s, set: async (k, v, c) => { if (armed && (typeof key === "function" ? key(k) : k === key)) { armed = false; throw new Error("test: write failed half-way"); } return s.set(k, v, c); } }; };
  SC.SEED_CODES.push(...extra);
  try {
    // replay: redeemed, then 50 later grants on every section (vouchers, payments...), then the same code again: nothing more
    const RP = await signup("replay@example.com"), rp = await uid("replay@example.com");
    r = await call(fns.redeem, "/api/redeem", { code: cR }, { cookie: RP }); const rok = r.st === 200;
    for (let i = 0; i < 50; i++) for (const s of [1, 2, 3]) await C.grant(rp, s, 1, "voucher", `vch:replay-test-${i}`);
    const e50 = await ends(rp); r = await call(fns.redeem, "/api/redeem", { code: cR }, { cookie: RP }); const e51 = await ends(rp);
    ok(rok && r.st === 400 && r.j.error === "already_yours" && e51.every((x, i) => x === e50[i]) && (await nAudit("seed_redeem", "replay@example.com")) === 1,
      "seed code: after 50 later grants on each section the same account again -> already_yours, 0 extra days, no new audit entry " + JSON.stringify(e51.map((x, i) => (x - e50[i]) / 86400_000)));
    // cut short: the write of section 2 fails after the marker (500), the resend finishes it: 200, 365 days per section, logged once
    const CT = await signup("cut@example.com"), ct = await uid("cut@example.com"), t0 = Date.now();
    globalThis.__BIRJIS_TEST_COMMERCE = failOnce(cm, `ent/${ct}/2`); const r1 = await call(fns.redeem, "/api/redeem", { code: cT }, { cookie: CT }); globalThis.__BIRJIS_TEST_COMMERCE = cm;
    const half = await ends(ct), mk1 = await cm.get("seed/" + hOf(cT)); r = await call(fns.redeem, "/api/redeem", { code: cT }, { cookie: CT }); const full = await ends(ct);
    ok(r1.st === 500 && half[0] > 0 && half[1] === 0 && mk1?.by === ct && !mk1.done, "seed code: a redemption cut short after its marker (500): section 1 written, section 2 not, marker not done");
    ok(r.st === 200 && r.j.kind === "sections" && JSON.stringify(r.j.sections) === "[1,2,3]" && full.every((x) => Math.abs(x - (t0 + D365)) < 120_000) && (await cm.get("seed/" + hOf(cT)))?.done === true
      && (await nAudit("seed_redeem", "cut@example.com")) === 1, "seed code: the same account sends it again -> 200, 365 days per section (no double grant), done, exactly one seed_redeem entry " + r.st);
    r = await call(fns.redeem, "/api/redeem", { code: cT }, { cookie: CT });
    ok(r.st === 400 && r.j.error === "already_yours" && JSON.stringify(await ends(ct)) === JSON.stringify(full) && (await nAudit("seed_redeem", "cut@example.com")) === 1, "seed code: ...and once more -> already_yours, nothing changes");
    // the owner code cut short the same way: the user record write fails after the marker
    const CO = await signup("owner-cut@example.com"), co = await uid("owner-cut@example.com");
    globalThis.__BIRJIS_TEST_STORE = failOnce(US, "u/" + co); const o1 = await call(fns.redeem, "/api/redeem", { code: cO }, { cookie: CO }); globalThis.__BIRJIS_TEST_STORE = US;
    const oHalf = (await US.get("u/" + co)).owner; r = await call(fns.redeem, "/api/redeem", { code: cO }, { cookie: CO }); const meO = (await call(account, "/api/auth/me", undefined, { cookie: CO })).j.user;
    ok(o1.st === 500 && oHalf !== true && r.st === 200 && r.j.kind === "owner" && r.j.owner === true && meO.owner === true && meO.admin === true && (await US.get("seed-owner/" + hOf(cO)))?.done === true
      && (await nAudit("owner_claim", "owner-cut@example.com")) === 1, "owner code: a claim cut short after its marker (500) -> the same account again: 200, owner and admin, done, exactly one owner_claim entry " + o1.st + "/" + r.st);
    r = await call(fns.redeem, "/api/redeem", { code: cO }, { cookie: CO }); ok(r.st === 400 && r.j.error === "already_yours" && (await nAudit("owner_claim", "owner-cut@example.com")) === 1, "owner code: ...and once more -> already_yours");
    // cut short after every grant (the audit write fails, so no done), then 50 later grants on each section before the resend: applied[]
    // keeps every seed id, so the resend only finishes the redemption (200, logged once) and adds no day
    const CA = await signup("cut-late@example.com"), ca = await uid("cut-late@example.com"), hA = hOf(cA).slice(0, 16);
    globalThis.__BIRJIS_TEST_COMMERCE = failOnce(cm, (k) => k.startsWith("audit/") && k.endsWith("-" + hA)); const a1 = await call(fns.redeem, "/api/redeem", { code: cA }, { cookie: CA }); globalThis.__BIRJIS_TEST_COMMERCE = cm;
    const aGranted = await ends(ca), aMark = await cm.get("seed/" + hOf(cA));
    for (let i = 0; i < 60; i++) for (const s of [1, 2, 3]) await C.grant(ca, s, 1, "voucher", `vch:late-test-${i}`);
    const a60 = await ends(ca), ap = (await C.getEntitlement(ca, 2)).applied; r = await call(fns.redeem, "/api/redeem", { code: cA }, { cookie: CA }); const a61 = await ends(ca);
    ok(a1.st === 500 && aGranted.every((x) => x > 0) && aMark && !aMark.done && ap.includes(`seed:${hA}:2`) && ap.length === 51 && ap.filter((x) => !x.startsWith("seed:")).join() === Array.from({ length: 50 }, (_, i) => `vch:late-test-${i + 10}`).join(),
      "grant(): applied[] keeps the seed id and the last 50 other ids, after 60 later grants " + ap.length);
    ok(r.st === 200 && r.j.kind === "sections" && a61.every((x, i) => x === a60[i]) && (await cm.get("seed/" + hOf(cA)))?.done === true && (await nAudit("seed_redeem", "cut-late@example.com")) === 1,
      "seed code: cut short before done, 60 later grants, then the resend -> 200, 0 extra days, done, one audit entry " + r.st + " " + JSON.stringify(a61.map((x, i) => (x - a60[i]) / 86400_000)));
    // at the same moment (the in-memory stores yield between every read and write, like network round trips)
    const slow = (s) => { const y = () => new Promise((res) => setTimeout(res, Math.random() * 3)), w = {}; for (const f of ["get", "getMeta", "set", "del", "list"]) w[f] = async (...a) => { await y(); const v = await s[f](...a); await y(); return v; }; return w; };
    const racers = Array.from({ length: 20 }, (_, i) => ({ id: `race-${i}-${crypto.randomBytes(3).toString("hex")}`, email: `race${i}@example.com` }));
    globalThis.__BIRJIS_TEST_COMMERCE = slow(cm); const rs = await Promise.all(racers.map((u) => C.redeemCode(u, cC))); globalThis.__BIRJIS_TEST_COMMERCE = cm;
    const wi = rs.findIndex((x) => x.ok); let owners = 0; for (const u of racers) if (await cm.get(`ent/${u.id}/1`)) owners++;
    ok(rs.filter((x) => x.ok).length === 1 && rs.filter((x) => x.reason === "used").length === 19 && owners === 1 && !!(await cm.get(`ent/${racers[wi]?.id}/3`)) && (await nAudit("seed_redeem", racers[wi]?.email)) === 1,
      "seed code: 20 accounts send one code at the same moment -> one winner (ok), 19 used, one account with the sections, one audit entry");
    const one = { id: "same-" + crypto.randomBytes(3).toString("hex"), email: "same@example.com" }, t1 = Date.now();
    globalThis.__BIRJIS_TEST_COMMERCE = slow(cm); const rs2 = await Promise.all(Array.from({ length: 10 }, () => C.redeemCode(one, cS, t1))); globalThis.__BIRJIS_TEST_COMMERCE = cm;
    ok(rs2.some((x) => x.ok) && rs2.every((x) => x.ok || x.reason === "already_yours") && (await ends(one.id)).every((x) => x === t1 + D365) && (await nAudit("seed_redeem", "same@example.com")) === 1,
      "seed code: one account sends it 10 times at the same moment -> exactly 365 days per section and one audit entry " + JSON.stringify(rs2.map((x) => x.reason || "ok")));
    // the owner code redeemed on a deploy preview makes the account owner in production too (shared accounts store), so production's
    // admin log lists the claim, once; nothing is written into either commerce store (security review: the claim was logged on the preview only)
    const PV = await signup("preview-owner@example.com"), pvStore = C.memStore(), prodStore = C.memStore();
    globalThis.__BIRJIS_TEST_COMMERCE = pvStore; r = await call(fns.redeem, "/api/redeem", { code: cP }, { cookie: PV, ctx: "deploy-preview" });
    const inPreview = (await call(fns.admin2, "/api/admin2/audit", undefined, { cookie: PV, ctx: "deploy-preview" })).j?.audit || [];
    globalThis.__BIRJIS_TEST_COMMERCE = prodStore;
    const prodAudit = await call(fns.admin2, "/api/admin2/audit", undefined, { cookie: PV, ctx: "production" }), inProd = (prodAudit.j?.audit || []).filter((a) => a.target === "preview-owner@example.com");
    const asProd = (await C.auditList(1000)).filter((a) => a.action === "owner_claim" && a.target === "preview-owner@example.com"), written = [...(await pvStore.list("")), ...(await prodStore.list(""))].filter((k) => !/^(att|lim)\//.test(k));   // the try itself is counted and logged where it was made
    globalThis.__BIRJIS_TEST_COMMERCE = cm;
    ok(r.st === 200 && r.j.owner === true && prodAudit.st === 200 && inProd.length === 1 && inProd[0].action === "owner_claim" && inProd[0].detail?.code === hOf(cP).slice(0, 16)
      && inProd[0].detail?.store === "birjis-commerce-preview" && asProd.length === 1 && inPreview.filter((a) => a.target === "preview-owner@example.com").length === 1 && !written.length,
      "owner code redeemed on a deploy preview: production's /api/admin2/audit (and auditList) lists owner_claim exactly once, with detail.store = the preview's store; no commerce store written " + JSON.stringify({ st: r.st, prod: inProd.length, written }));
    const ao = await US.list("audit-owner/");
    ok(ao.length === 3 && new Set(ao.map((k) => k.slice(-16))).size === 3 && ao.some((k) => k.endsWith("-" + hOf(cO).slice(0, 16))) && !(await cm.list("audit/")).some((k) => /owner/.test(JSON.stringify(cm.m.get(k)?.v?.action))),
      "owner code: each of the 3 owner claims of this test is one audit-owner/ entry in the shared accounts store, none in a commerce store " + JSON.stringify(ao.map((k) => k.slice(-16))));
  } finally { SC.SEED_CODES.splice(SC.SEED_CODES.length - extra.length, extra.length); globalThis.__BIRJIS_TEST_COMMERCE = cm; globalThis.__BIRJIS_TEST_STORE = US; }
}

// ---- codes typed on an Arabic or Kurdish keyboard (security review: seedNorm and normCode deleted Arabic-Indic U+0660-0669 and Persian
// U+06F0-06F9 digits, and redeem.mjs cut the input to 40 characters before a pasted label came off, so a right code was "invalid" and
// used up the 5 attempts in 15 minutes). TEST seed codes pushed into SEED_CODES and taken out after; a voucher made here.
{ const hOf = (c) => SD.seedHash(SD.seedNorm(c)), extra = [], digits = (c) => (c.match(/[0-9]/g) || []).length;
  const AR = (c) => c.replace(/[0-9]/g, (d) => String.fromCharCode(0x660 + Number(d))), FA = (c) => c.replace(/[0-9]/g, (d) => String.fromCharCode(0x6F0 + Number(d)));
  // generated codes are ASCII, so their normal form (and so every stored hash) is the same as before the digit mapping
  let same = 0; for (let i = 0; i < 10000; i++) { const s = SD.newSeedCode(), v = C.newCode();
    if (SD.asciiDigits(s) === s && SD.seedNorm(s) === s.slice(4).replace(/-/g, "") && SD.asciiDigits(v) === v && C.normCode(v) === v.slice(5).replace(/-/g, "")) same++; }
  ok(same === 10000 && SD.asciiDigits("\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669 \u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9") === "0123456789 0123456789",
    "digits: asciiDigits maps Arabic-Indic and Persian digits to 0-9, and 10,000 generated seed codes and vouchers normalise as before (no stored hash changes) " + same);
  const add = () => { let code; do code = SD.newSeedCode(); while (digits(code) < 3); extra.push({ h: hOf(code), kind: "sections", sections: [1], days: 30, batch: "test-digits" }); return code; };
  const [cAr, cFa, cLo, cLb] = [add(), add(), add(), add()], label = "كود التفعيل الخاص بك هو: " + cLb;
  SC.SEED_CODES.push(...extra);
  try {
    const DG = await signup("digits@example.com"), dg = await uid("digits@example.com");
    for (const [code, real, what] of [[AR(cAr), cAr, "typed with Arabic-Indic digits"], [FA(cFa), cFa, "typed with Persian digits"], [cLo.replace(/-/g, "").toLowerCase(), cLo, "typed in lower case without dashes"], [label, cLb, `pasted after an Arabic label (${label.length} characters)`]]) {
      r = await call(fns.redeem, "/api/redeem", { code }, { cookie: DG });
      ok(r.st === 200 && r.j.kind === "sections" && JSON.stringify(r.j.sections) === "[1]" && (await cm.get("seed/" + hOf(real)))?.by === dg && (!/Arabic-Indic/.test(what) || /[\u0660-\u0669]/.test(code)) && (!/Persian/.test(what) || /[\u06F0-\u06F9]/.test(code)) && (!/label/.test(what) || label.length > 40),
        `digits: a seed code ${what} redeems -> 200 ${r.st} ${JSON.stringify(r.j)}`);
    }
    let vc; do vc = (await C.makeVouchers({ admin: "owner@example.com", sec: 3, days: 30, count: 1 })).codes[0]; while (digits(vc) < 2);
    const DV = await signup("digits-v@example.com"), dv = await uid("digits-v@example.com");
    r = await call(fns.redeem, "/api/redeem", { code: AR(vc) }, { cookie: DV });
    ok(r.st === 200 && r.j.section_id === 3 && (await C.getEntitlement(dv, 3))?.status === "active", `digits: a voucher typed with Arabic-Indic digits redeems -> 200 ${r.st} ${JSON.stringify(r.j)}`);
    const DJ = await signup("digits-junk@example.com"), junk = [];
    for (const code of ["\u061F".repeat(5000), "\u0661".repeat(5000), "x".repeat(5000)]) { const j = await call(fns.redeem, "/api/redeem", { code }, { cookie: DJ }); junk.push(j.st + ":" + j.j?.error); }
    ok(junk.every((x) => x === "400:invalid") && !(await C.getEntitlement(await uid("digits-junk@example.com"), 1)), "digits: 5,000 characters of junk (punctuation, Arabic digits, letters) -> 400 invalid " + junk.join(","));
  } finally { SC.SEED_CODES.splice(SC.SEED_CODES.length - extra.length, extra.length); }
}

// ---- path traversal through a Netlify Blobs key (security review: "path-traversal e-mail at /api/auth/register"). @netlify/blobs 11.x puts
// the key into the URL path unencoded, and new URL() resolves "..", "%2e%2e" and "\" and cuts "?…" and "#…": the e-mail
// x@y.zz/../../seed-owner/<hash>#.ab wrote the owner code's marker. memStore normalises nothing, so this drives the REAL Blobs client through
// the real store wrappers against a fake Blobs edge: a fetch stub that answers by the path the edge would receive (fetch never sends a
// #fragment) and records every request. The Blobs client keeps the fetch it found when the store was made, so the stub stays with it.
const noThrow = (p) => p.catch((e) => ({ st: 500, j: { error: String(e?.message) } }));   // account.mjs has no try/catch: a throw is Netlify's 500
// One edge for every such block: the store wrappers cache the Blobs store they made first, and with it this stub. It lists by prefix
// (GET without a key, ?prefix=). EDGE.on() switches the real wrappers in (no test store), EDGE.off() puts the in-memory stores back.
// EDGE.decode(true) models an edge that percent-decodes each path segment of the key (unknown for the real one: both are tested), keeping a
// malformed escape as it is; EDGE.decode("strict") answers 400 to one instead, as Go's net/http does for a bare "%" (security review).
const EDGE = (() => {
  const edge = new Map(), log = []; let en = 0, saved = null, dec = false;
  const keyOf = (raw) => (dec ? raw.split("/").map((x) => { try { return decodeURIComponent(x); } catch (e) { if (dec === "strict") throw e; return x; } }).join("/") : raw);
  const fetch = async (input, init = {}) => {
    const u = new URL(String(input)), m = String(init.method || "GET").toUpperCase(), h = new Headers(init.headers || {});
    const p = /^\/(?:region:[^/]+\/)?SITEID\/([^/]+)(?:\/(.*))?$/.exec(u.pathname); let id;
    log.push({ m, store: p?.[1], key: p?.[2] || "" });
    try { id = p ? `${p[1]}|${keyOf(p[2] || "")}` : "?"; } catch { return new Response("bad request", { status: 400 }); }
    const e = edge.get(id);
    if (m === "GET" && p?.[2]) return e ? new Response(e.v, { status: 200, headers: { etag: e.t, "content-type": "application/json" } }) : new Response("", { status: 404 });
    if (m === "PUT") {
      if ((h.get("if-none-match") === "*" && e) || (h.has("if-match") && e?.t !== h.get("if-match"))) return new Response("", { status: 412 });
      const t = `"e${++en}"`; edge.set(id, { v: String(init.body), t }); return new Response("", { status: 200, headers: { etag: t } }); }
    if (m === "DELETE") { edge.delete(id); return new Response(null, { status: 204 }); }
    const pre = `${p?.[1]}|${u.searchParams.get("prefix") || ""}`;
    return new Response(JSON.stringify({ blobs: [...edge.keys()].filter((k) => k.startsWith(pre)).sort().map((k) => ({ key: k.slice(k.indexOf("|") + 1), etag: edge.get(k).t })), directories: [] }),
      { status: 200, headers: { "content-type": "application/json" } });
  };
  return { edge, log, fetch, decode: (on) => { dec = on === "strict" ? "strict" : !!on; },
    plant: (store, key, v) => edge.set(`${store}|${key}`, { v: JSON.stringify(v), t: `"e${++en}"` }),   // straight into the edge, as an older deploy left it
    on() { saved = [globalThis.fetch, globalThis.__BIRJIS_TEST_STORE, globalThis.__BIRJIS_TEST_COMMERCE, process.env.NETLIFY_BLOBS_CONTEXT]; globalThis.fetch = fetch;
      process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ siteID: "SITEID", token: "test-token-not-real", edgeURL: "https://edge.invalid", uncachedEdgeURL: "https://uncached-edge.invalid" })).toString("base64");
      delete globalThis.__BIRJIS_TEST_STORE; delete globalThis.__BIRJIS_TEST_COMMERCE; },
    off() { [globalThis.fetch, globalThis.__BIRJIS_TEST_STORE, globalThis.__BIRJIS_TEST_COMMERCE] = saved; if (saved[3] === undefined) delete process.env.NETLIFY_BLOBS_CONTEXT; else process.env.NETLIFY_BLOBS_CONTEXT = saved[3]; } };
})();
{ const AC = await import("../netlify/lib/acct.mjs"), { edge, log } = EDGE;
  EDGE.on();
  try {
    const hex = () => crypto.randomBytes(32).toString("hex"), ip = ((i) => () => "10.0.9." + ++i)(0);
    const reg = (email) => noThrow(call(account, "/api/auth/register", { email, password: "correct-horse-1" }, { ip: ip() }));
    const login = (email) => noThrow(call(account, "/api/auth/login", { email, password: "correct-horse-1" }, { ip: ip() }));
    const attacks = [`x@y.zz/../../seed-owner/${hex()}#.ab`, `x@y.zz/%2e%2e/%2e%2e/seed-owner/${hex()}#.ab`, `x@y.zz\\..\\..\\seed-owner\\${hex()}#.ab`,
      `x@y.zz/../../../site:birjis-commerce/seed/${hex()}#.ab`, `x@y.zz/../../g/${hex()}?.ab`];
    for (const email of attacks) { const n0 = log.length; r = await reg(email);
      ok(r.st === 400 && r.j.error === "bad_email" && log.length === n0, "traversal: register with a path e-mail -> 400 bad_email, before any Blobs request: " + email.slice(0, 24) + " " + r.st); }
    // a new account by Google sign-in goes through the same check (its e-mail becomes e/<email> too)
    const { publicKey: gpub, privateKey: gpriv } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }), gnow = Math.floor(Date.now() / 1000);
    globalThis.__BIRJIS_TEST_GOOGLE_KEYS = [{ ...gpub.export({ format: "jwk" }), kid: "gt", alg: "RS256", use: "sig" }]; process.env.GOOGLE_CLIENT_ID = "cid.test";
    const gtok = (p) => { const h = Buffer.from(JSON.stringify({ alg: "RS256", kid: "gt" })).toString("base64url"), b = Buffer.from(JSON.stringify(p)).toString("base64url"); return `${h}.${b}.${crypto.sign("RSA-SHA256", Buffer.from(h + "." + b), gpriv).toString("base64url")}`; };
    const gEvil = `x@y.zz/../../seed-owner/${hex()}#.ab`;
    r = await noThrow(call(account, "/api/auth/google", { credential: gtok({ iss: "https://accounts.google.com", aud: "cid.test", sub: "g-trav-1", email: gEvil, email_verified: true, exp: gnow + 600 }) }, { ip: ip() }));
    const ng = log.length, gSub = await noThrow(call(account, "/api/auth/google", { credential: gtok({ iss: "https://accounts.google.com", aud: "cid.test", sub: `x/../../seed-owner/${hex()}`, email: "g-trav@example.com", email_verified: true, exp: gnow + 600 }) }, { ip: ip() }));
    delete process.env.GOOGLE_CLIENT_ID; delete globalThis.__BIRJIS_TEST_GOOGLE_KEYS;
    ok(r.st === 400 && r.j.error === "bad_email", "traversal: Google sign-up with a path e-mail -> 400 bad_email " + r.st);
    ok(gSub.st === 401 && gSub.j.error === "google_invalid" && log.length === ng, "traversal: a Google sub that could not be a key (g/<sub>) -> 401 google_invalid, before any Blobs request " + gSub.st);
    // defence in depth: both store wrappers refuse such a key before any request, whatever builds it (security review: the wrappers in acct.mjs
    // db() and commerce.mjs cdb()); a key with "/" or "%" alone, as an older e-mail may have, still goes through
    const bad = [`e/x@y.zz/../../seed-owner/${hex()}`, "e/x/%2e%2e/y", "e/x/%2E./y", "e/a\\b", "e/a?b", "e/a#b", "e/a%2fb", "e/a%5Cb", "e/a\tb", "e/a\nb", "e/a\u0000b", "e/.", "..", "e/a "];
    for (const [name, s] of [["accounts db()", await AC.db()], ["commerce cdb()", await C.cdb()]]) {
      let refused = 0; const n0 = log.length;
      for (const k of bad) for (const op of [() => s.get(k), () => s.getMeta(k), () => s.set(k, { x: 1 }), () => s.set(k, { x: 1 }, { onlyIfNew: true }), () => s.del(k)]) {
        try { await op(); } catch (e) { if (/unsafe storage key/.test(e.message)) refused++; } }
      ok(refused === bad.length * 5 && log.length === n0, `traversal: the ${name} wrapper refuses ../, %2e, \\, ?, #, %2f, %5c, control characters and a trailing space before any Blobs request (${refused}/${bad.length * 5}, requests ${log.length - n0})`);
      const good = ["e/a@example.com", "e/old/student@example.com", "e/100%real@example.com", "wh/qicard/P1:SUCCESS", "used/mock/MOCK-BRJ-ABC-123", "e/عربي@example.com"], n3 = log.length; let fine = 0;
      for (const k of good) { try { await s.get(k); fine++; } catch {} }
      ok(fine === good.length && log.length - n3 === good.length, `traversal: the ${name} wrapper still reads ordinary keys, with / or % in them (${fine}/${good.length})`); }
    // what still works: a normal registration (it writes u/<id> and e/<email> only), its sign-in, and the sign-in of an older account whose
    // e-mail the new rule would refuse (made before it, written here as the old code did)
    const n1 = log.length; r = await reg("traversal-ok@example.com"); const nid = (await (await AC.db()).get("e/traversal-ok@example.com"))?.id;
    const puts = log.slice(n1).filter((x) => x.m === "PUT").map((x) => x.key).sort();
    ok(r.st === 201 && !!nid && JSON.stringify(puts) === JSON.stringify(["e/traversal-ok@example.com", "u/" + nid].sort()), "traversal: a normal registration still works (PUT u/<id> and e/<email> only) " + JSON.stringify(puts));
    r = await login("traversal-ok@example.com"); ok(r.st === 200 && r.j.user?.email === "traversal-ok@example.com", "traversal: ...and its sign-in works");
    // sign-in has no validEmail: a spelling that resolves to e/traversal-ok@example.com signed in as that account and, being a new e-mail
    // each time, escaped the per-e-mail cap on wrong passwords (loginf:<email>). Now it is the normal wrong_login, with no Blobs request
    for (const alias of ["x/../traversal-ok@example.com", "x/%2e%2e/traversal-ok@example.com", "x\\..\\traversal-ok@example.com", "traversal-ok@example.com#x", "traversal-ok@example.com?x", "traversal-ok@exa\tmple.com",
      `x@y.zz/../../seed-owner/${hex()}#.ab`]) { const n0 = log.length; r = await login(alias);
      ok(r.st === 401 && r.j.error === "wrong_login" && log.length === n0, "traversal: sign-in with a path e-mail -> 401 wrong_login, before any Blobs request: " + JSON.stringify(alias).slice(0, 40) + " " + r.st); }
    for (const old of ["old/student@example.com", "100%real@example.com"]) { const s = await AC.db(), id = AC.newId();
      await s.set("u/" + id, { id, email: old, name: "", pw: AC.hashPassword("correct-horse-1"), sv: 0, paidUntil: 0, created: Date.now(), last: 0 }); await s.set("e/" + old, { id });
      r = await login(old); ok(r.st === 200 && r.j.user?.email === old, "traversal: an older account whose e-mail is now refused for new accounts still signs in: " + old + " " + r.st); }
    const outside = log.filter((x) => x.m === "PUT" && !(x.store === "site:birjis-accounts" && /^(u|e)\//.test(x.key)));
    ok(!outside.length && ![...edge.keys()].some((k) => /seed|\|g\//.test(k)), "traversal: no PUT reached a key outside u/ and e/ of the accounts store " + JSON.stringify(outside));
  } finally { EDGE.off(); }
}
// ...and every other route that builds a key from request data answers normally (no 500): memStore refuses the same keys as the wrappers
{ const T = `x/../../u/${ua}`;
  let threw = false; try { await C.memStore().get("e/" + T); } catch (e) { threw = /unsafe storage key/.test(e.message); } ok(threw, "traversal: memStore refuses the same keys as the Blobs wrappers");
  r = await noThrow(call(account, "/api/auth/login", { email: "x/../a@example.com", password: "correct-horse-1" }, { ip: "10.0.9.200" })); ok(r.st === 401 && r.j.error === "wrong_login", "traversal: sign-in with a path e-mail -> 401 wrong_login " + r.st);
  r = await noThrow(call(account, "/api/admin/find", { email: "x/../b@example.com" }, { cookie: ADM })); ok(r.st === 404 && r.j.error === "no_user", "traversal: /api/admin/find with a path e-mail -> 404 no_user " + r.st);
  r = await noThrow(call(fns.admin2, "/api/admin2/user?email=" + encodeURIComponent("x/../b@example.com"), undefined, { cookie: ADM })); ok(r.st === 404 && r.j.error === "no_user", "traversal: /api/admin2/user with a path e-mail -> 404 no_user " + r.st);
  r = await noThrow(call(fns.admin2, "/api/admin2/reconcile", { ref: T }, { cookie: ADM })); ok(r.st === 404, "traversal: /api/admin2/reconcile with a path ref -> 404 " + r.st);
  r = await noThrow(call(fns.commerce, "/api/payments/status?ref=" + encodeURIComponent(T), undefined, { cookie: A })); ok(r.st === 404, "traversal: /api/payments/status with a path ref -> 404 " + r.st);
  r = await noThrow(wh({ eventId: "x/../../../site:birjis-accounts/g/1", ref: refA })); ok(r.st === 400 && r.j.error === "bad_event" && !(await cm.list("wh/mock/x")).length, "traversal: a webhook whose event id could not be a key -> 400 bad_event, nothing written " + r.st);
  r = await noThrow(wh({ eventId: "e-trav", ref: T })); ok(r.st === 200 && r.j.ignored === "unknown_payment", "traversal: a webhook with a path ref -> unknown payment (200, ignored) " + r.st);
  const { makeSession } = await import("../netlify/lib/acct.mjs"), forged = "birjis_s=" + makeSession({ id: T, sv: 0 });   // signed: only the server can make one
  r = await noThrow(call(account, "/api/auth/me", undefined, { cookie: forged })); ok(r.st === 200 && r.j.user === null, "traversal: a session whose user id could not be a key is signed out (no 500) " + r.st);
  process.env.ZAINCASH_SECRET = "zc-legacy-test-" + crypto.randomBytes(8).toString("hex");
  r = await noThrow(call(account, "/api/pay/zaincash/return?token=" + jwt({ orderId: "x/../../u/" + ua, status: "success" }, process.env.ZAINCASH_SECRET), undefined)); delete process.env.ZAINCASH_SECRET;
  ok(r.st === 302 && r.loc === "/?paid=bad", "traversal: the legacy ZainCash return with a path order id -> /?paid=bad " + r.st); }

// ---- a key planted by an older deploy under a LISTED prefix (security review: safeKey() also threw on keys that list() returned, so one such key
// broke /api/admin2/audit, /api/admin/users, /api/admin2/payments?status=pending and the daily job for good). The register before the e-mail
// check (still on production main and on older deploy permalinks) plants them: x@y.zz/../../audit-owner/p%2e#.ab wrote audit-owner/p%2e (an
// edge that decodes the path gets p%252e and stores p%2e). Planted straight into the fake edge here, next to real data, and read through the
// REAL Blobs client and the real store wrappers: every route answers 200 with the real data, the daily job finishes, and no request is made
// for a planted key; the wrappers warn with a count, never the key.
{ const AC = await import("../netlify/lib/acct.mjs"), warns = [], warn0 = console.warn, bad = ["p%2e", "q%2E%2e", "a%2fb", "a%5Cb"];
  EDGE.on(); console.warn = (...a) => warns.push(a.join(" "));
  try {
    const s = await AC.db(), cs = await C.cdb(), ACC = "site:birjis-accounts", COM = "site:" + C.storeName(), now = Date.now(), at = new Date(now).toISOString();
    const oid = AC.newId(); await s.set("u/" + oid, { id: oid, email: "edge-owner@example.com", name: "", owner: true, sv: 0, paidUntil: 0, created: now, last: now });
    await s.set("e/edge-owner@example.com", { id: oid }); const O = "birjis_s=" + AC.makeSession({ id: oid, sv: 0 });
    await s.set(`audit-owner/${at}-0123456789abcdef`, { admin: "edge-owner@example.com", action: "owner_claim", target: "edge-owner@example.com", detail: {}, at });
    await C.audit("edge-owner@example.com", "edge_list_test", "x");
    const co = await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock" }, { cookie: O }), ref = co.j?.ref;
    await mock.complete(ref, mock.sign("page:" + ref), "paid"); const pi = await cs.get("pend/" + ref); await cs.set("pend/" + ref, { ...pi, at: new Date(now - 2 * 3600_000).toISOString() });
    await C.setExpiry(oid, 2, now + 7 * 86400_000 - 3600_000, "admin", "list test");
    for (const b of bad) { for (const k of ["audit-owner/", "u/", "e/"]) EDGE.plant(ACC, k + b, { id: "planted" });
      for (const k of ["audit/", "ent/", "pend/", "pay/", `upay/${oid}/`, `note/${oid}/`]) EDGE.plant(COM, k + b, { id: "planted" }); }
    const n0 = EDGE.log.length, isBad = (k) => bad.some((b) => String(k).endsWith(b));
    r = await noThrow(call(fns.admin2, "/api/admin2/payments?status=pending", undefined, { cookie: O }));
    ok(r.st === 200 && r.j.payments.some((p) => p.ref === ref), "planted list key: /api/admin2/payments?status=pending -> 200 with the real pending payment " + r.st);
    r = await noThrow(call(fns.admin2, "/api/admin2/audit", undefined, { cookie: O })); const acts = (r.j?.audit || []).map((a) => a.action);
    ok(r.st === 200 && acts.includes("owner_claim") && acts.includes("edge_list_test"), "planted list key: /api/admin2/audit -> 200 with the owner claim and this deploy's entry " + r.st + " " + JSON.stringify(acts).slice(0, 80));
    r = await noThrow(call(account, "/api/admin/users", undefined, { cookie: O }));
    ok(r.st === 200 && r.j.users.some((u) => u.email === "edge-owner@example.com") && r.j.total === [...EDGE.edge.keys()].filter((k) => k.startsWith(ACC + "|u/") && !isBad(k)).length,
      "planted list key: /api/admin/users -> 200 with every real user, counting none of the planted keys " + r.st + " " + JSON.stringify(r.j).slice(0, 60));
    r = await noThrow(call(fns.admin2, "/api/admin2/user?email=edge-owner@example.com", undefined, { cookie: O }));
    ok(r.st === 200 && r.j.payments.some((p) => p.ref === ref), "planted list key: /api/admin2/user -> 200 with its payments " + r.st);
    r = await noThrow(call(fns.commerce, "/api/account", undefined, { cookie: O })); ok(r.st === 200 && r.j.payments.length === 1, "planted list key: /api/account -> 200 " + r.st);
    let d = null; try { d = await daily(now, { deployContext: "deploy-preview" }); } catch (e) { d = { threw: e.message }; }
    ok(d && !d.threw && d.reconciled === 1 && d.reminders === 1 && (await C.getPayment(ref)).status === "paid" && (await C.noticesOf(oid)).length === 1,
      "planted list key: the daily job finishes, sends the reminder and settles the real pending payment " + JSON.stringify(d));
    const asked = EDGE.log.slice(n0).filter((x) => x.key && isBad(x.key));
    ok(!asked.length && warns.length > 0 && warns.every((w) => /skipped \d+ unsafe key/.test(w) && !bad.some((b) => w.includes(b))),
      "planted list key: never read, and the wrappers warn with a count and no key " + JSON.stringify(warns.slice(0, 2)) + " " + asked.length);
    let mm = C.memStore(); mm.m.set("audit/" + bad[0], { v: {}, t: "x" }); await mm.set("audit/ok", {});
    ok(JSON.stringify(await mm.list("audit/")) === JSON.stringify(["audit/ok"]), "planted list key: memStore lists the same way (a key put straight into it is skipped)");
  } finally { console.warn = warn0; EDGE.off(); }
}
// ...and a listed key that passes keyOk whole can still name a ref that does not (security review): paymentsOf() reads pay/<ref> for each
// upay/<uid>/<ref>. On an edge that decodes the path, the old register's .../upay/<id>/a%20/x planted upay/<id>/a /x, whose ref "a " ends in a
// space: safeKey() threw on pay/a , and that account's /api/account and the admin's /api/admin2/user for it answered 500 for good
{ const AC = await import("../netlify/lib/acct.mjs");
  EDGE.on(); EDGE.decode(true);
  try {
    const s = await AC.db(), now = Date.now(), oid = AC.newId(), email = "upay-ref@example.com", COM = "site:" + C.storeName();
    await s.set("u/" + oid, { id: oid, email, name: "", owner: true, sv: 0, paidUntil: 0, created: now, last: now }); await s.set("e/" + email, { id: oid });
    const O = "birjis_s=" + AC.makeSession({ id: oid, sv: 0 }), ref = (await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock" }, { cookie: O })).j?.ref;
    const junk = [`upay/${oid}/a /x`, `upay/${oid}/. /y`]; for (const k of junk) EDGE.plant(COM, k, { at: new Date(now).toISOString() });
    const keyed = (await (await C.cdb()).list(`upay/${oid}/`)).length;
    r = await noThrow(call(fns.commerce, "/api/account", undefined, { cookie: O }));
    ok(!!ref && keyed === 3 && r.st === 200 && r.j.payments.length === 1 && r.j.payments[0].ref === ref, "planted upay ref: /api/account -> 200 with the real payment only " + r.st + " " + keyed);
    r = await noThrow(call(fns.admin2, "/api/admin2/user?email=" + email, undefined, { cookie: O }));
    ok(r.st === 200 && r.j.payments.length === 1 && r.j.payments[0].ref === ref, "planted upay ref: /api/admin2/user -> 200 with the real payment only " + r.st);
  } finally { EDGE.decode(false); EDGE.off(); }
}
// ...and a listed key that passes keyOk can still fail to READ (security review): an edge that decodes the path and refuses a malformed escape
// (Go's net/http answers 400 to a bare "%") made the Blobs client throw on audit-owner/a%, u/a% or pay/a%, which the old register plants with
// .../audit-owner/a%25#.ab. /api/admin2/audit (audit-owner/ is in the shared accounts store: every deploy), /api/admin/users and
// /api/admin2/payments then answered 500 for good, and a planted upay/<id>/a% or note/<id>/a% did the same to that account's page. Each entry
// that cannot be read is skipped now (acct.mjs getListed), warned with its prefix only.
{ const AC = await import("../netlify/lib/acct.mjs"), warns = [], warn0 = console.warn, bad = ["a%", "a%zz", "b%e"];
  EDGE.on(); EDGE.decode("strict"); console.warn = (...a) => warns.push(a.join(" "));
  try {
    const s = await AC.db(), cs = await C.cdb(), ACC = "site:birjis-accounts", COM = "site:" + C.storeName(), now = Date.now(), at = new Date(now).toISOString();
    const oid = AC.newId(), email = "strict-owner@example.com"; await s.set("u/" + oid, { id: oid, email, name: "", owner: true, sv: 0, paidUntil: 0, created: now, last: now });
    await s.set("e/" + email, { id: oid }); const O = "birjis_s=" + AC.makeSession({ id: oid, sv: 0 });
    await s.set(`audit-owner/${at}-fedcba9876543210`, { admin: email, action: "owner_claim", target: email, detail: {}, at }); await C.audit(email, "strict_list_test", "x");
    const ref = (await call(fns.checkout, "/api/checkout", { section: 1, provider: "mock" }, { cookie: O })).j?.ref;
    await mock.complete(ref, mock.sign("page:" + ref), "paid"); const pi = await cs.get("pend/" + ref); await cs.set("pend/" + ref, { ...pi, at: new Date(now - 2 * 3600_000).toISOString() });
    await C.setExpiry(oid, 3, now + 7 * 86400_000 - 3600_000, "admin", "strict list test");
    for (const b of bad) { for (const k of ["audit-owner/", "u/"]) EDGE.plant(ACC, k + b, { id: "planted" });
      for (const k of ["audit/", "ent/", "pend/", "pay/", `upay/${oid}/`, `note/${oid}/`]) EDGE.plant(COM, k + b, { id: "planted" }); }
    ok(bad.every((b) => AC.keyOk("audit-owner/" + b)) && (await s.list("audit-owner/")).some((k) => k.endsWith("/a%")) && (await noThrow(s.get("u/a%"))).st === 500,
      "strict edge: the planted keys pass keyOk, are listed, and a read of one throws (the edge answers 400)");
    r = await noThrow(call(fns.admin2, "/api/admin2/audit", undefined, { cookie: O })); const acts = (r.j?.audit || []).map((a) => a.action);
    ok(r.st === 200 && acts.includes("owner_claim") && acts.includes("strict_list_test"), "strict edge: /api/admin2/audit -> 200 with the owner claim and this deploy's entry " + r.st);
    r = await noThrow(call(account, "/api/admin/users", undefined, { cookie: O }));
    ok(r.st === 200 && r.j.users.some((u) => u.email === email), "strict edge: /api/admin/users -> 200 with the real users " + r.st);
    for (const q of ["", "?status=pending"]) { r = await noThrow(call(fns.admin2, "/api/admin2/payments" + q, undefined, { cookie: O }));
      ok(r.st === 200 && r.j.payments.some((p) => p.ref === ref), "strict edge: /api/admin2/payments" + q + " -> 200 with the real payment " + r.st); }
    r = await noThrow(call(fns.admin2, "/api/admin2/user?email=" + email, undefined, { cookie: O }));
    ok(r.st === 200 && r.j.payments.length === 1 && r.j.payments[0].ref === ref, "strict edge: /api/admin2/user -> 200 with its one real payment " + r.st);
    let d = null; try { d = await daily(now, { deployContext: "deploy-preview" }); } catch (e) { d = { threw: e.message }; }
    ok(d && !d.threw && d.reconciled === 1 && d.reminders === 1 && d.failed >= 2 && (await C.getPayment(ref)).status === "paid",
      "strict edge: the daily job counts the planted entries as failed and still sends the reminder and settles the payment " + JSON.stringify(d));
    r = await noThrow(call(fns.commerce, "/api/account", undefined, { cookie: O }));
    ok(r.st === 200 && r.j.payments.length === 1 && r.j.notices.length === 1, "strict edge: /api/account -> 200 with its payment and its reminder " + r.st);
    ok(warns.some((w) => /could not be read/.test(w)) && !warns.some((w) => bad.some((b) => w.includes(b))), "strict edge: the skipped entries are warned without their keys " + JSON.stringify(warns.slice(0, 2)));
  } finally { console.warn = warn0; EDGE.decode(false); EDGE.off(); }
}

// ---- failed sign-ins are counted per account, whatever the spelling (security review: if the Blobs edge percent-decodes key paths,
// student%40example.com and %73tudent@example.com reach student@example.com's e/ key, and each spelling had its own loginf:<email> counter, so
// the cap of 100 per e-mail could be spread over many spellings). The counters key on acct.mjs loginCanon(); once the account is found, the
// failure is also counted per user id. The lookup still uses the address as typed: an older account with a literal % signs in.
{ const AC = await import("../netlify/lib/acct.mjs"), ip = ((i) => () => `10.7.${i >> 8 & 255}.${++i & 255}`)(0), pw = "correct-horse-1";
  const login = (email, password = pw) => noThrow(call(account, "/api/auth/login", { email, password }, { ip: ip() }));
  const make = async (s, emails) => { const id = AC.newId(); await s.set("u/" + id, { id, email: emails[0], name: "", pw: AC.hashPassword(pw), sv: 0, paidUntil: 0, created: Date.now(), last: 0 });
    for (const e of emails) await s.set("e/" + e, { id }); return id; };
  ok(["canon-a%40example.com", "%63anon-a@example.com", "%2563anon-a@example.com", " CANON-A%40Example.COM ", "canon%2Da@example.com"].every((e) => AC.loginCanon(e) === "canon-a@example.com")
    && AC.loginCanon("100%real@example.com") === "100%real@example.com", "sign-in counter: percent spellings of one e-mail share one canonical form, a literal % stays");
  // the canonical form runs before any rate limit: a field of megabytes of escapes that are not UTF-8 ("%ffa"...) cost seconds of CPU per
  // request, also once the address was held with 429 (security review). Only the first 3 x 254 characters are decoded now, which is the
  // longest spelling an edge that decodes once can turn into a stored e-mail: a 254-character e-mail written all in %XX keeps its form
  { const huge = "%ffa".repeat(1.5e6), t0 = Date.now(), hc = AC.loginCanon(huge), tc = Date.now() - t0;
    const e254 = "c".repeat(64) + "@" + "d".repeat(185) + ".com", all = [...e254].map((ch) => "%" + ch.charCodeAt(0).toString(16).padStart(2, "0")).join("");
    ok(hc.length <= 3 * 254 && tc < 500 && all.length === 762 && AC.loginCanon(all) === e254 && AC.loginCanon(all.toUpperCase()) === e254,
      "sign-in counter: the canonical form of a 6 MB field of bad escapes is cut (" + hc.length + " characters, " + tc + " ms); a 254-character e-mail all in %XX keeps its form");
    const big = JSON.stringify({ email: huge, password: "wrong-pass" }), ms = [], sts = [];
    for (let i = 0; i < 22; i++) { const t = Date.now(); sts.push((await noThrow(call(account, "/api/auth/login", big, { ip: "10.7.254.9" }))).st); ms.push(Date.now() - t); }
    ok(sts.slice(0, 8).every((x) => x === 401) && sts.slice(8).every((x) => x === 429) && Math.max(...ms) < 1000,
      "sign-in: 22 requests from one address with a 6 MB e-mail field of bad escapes: 8 x 401 then 429, each under 1 s (slowest " + Math.max(...ms) + " ms)"); }
  // 100 wrong passwords spread over 5 spellings (20 each, a new address each time): the real address with the right password is then held
  await make(US, ["canon-a@example.com"]); const sp = ["canon-a%40example.com", "%63anon-a@example.com", "%2563anon-a@example.com", "CANON-A%40EXAMPLE.COM", "canon%2Da@example.com"];
  let st = []; for (let i = 0; i < 100; i++) st.push((await login(sp[i % 5], "wrong-pass-" + i)).st);
  r = await login("canon-a@example.com");
  ok(st.every((x) => x === 401) && r.st === 429 && r.j.error === "rate_limited", "sign-in counter: 100 failures over 5 percent spellings reach the cap of the e-mail itself " + r.st);
  // two spellings whose canonical forms differ but that reach the same account (what any aliasing at the edge gives): counted per user id
  await make(US, ["peruid-a@example.com", "peruid-b@example.com"]); st = [];
  for (let i = 0; i < 100; i++) st.push((await login(i % 2 ? "peruid-b@example.com" : "peruid-a@example.com", "wrong-pass-" + i)).st);
  r = await login("peruid-a@example.com");
  ok(st.every((x) => x === 401) && r.st === 429, "sign-in counter: 100 failures over two spellings of one account (50 each) reach the cap per account " + r.st);
  // an older account whose e-mail has a literal % (made before the new e-mail rule) still signs in, also after a few wrong passwords
  for (const old of ["100%real-canon@example.com", "pct%25lit@example.com"]) { await make(US, [old]);
    const w = [await login(old, "wrong-pass"), await login(old, "wrong-pass")]; r = await login(old);
    ok(w.every((x) => x.st === 401) && r.st === 200 && r.j.user?.email === old, "sign-in counter: an older account with a literal % still signs in: " + old + " " + r.st); }
  // the real Blobs client on an edge that decodes key paths: %63anon-b@ signs in as canon-b@ (the alias itself is not new), and
  // 8 wrong passwords from one address over 4 spellings hold that address for the real spelling (the cap per address + e-mail)
  EDGE.on(); EDGE.decode(true);
  try { await make(await AC.db(), ["canon-b@example.com"]); const one = "10.7.255.1", fromOne = (email, password = pw) => noThrow(call(account, "/api/auth/login", { email, password }, { ip: one }));
    const a0 = await login("%63anon-b@example.com"); st = [];
    for (const e of ["canon-b%40example.com", "%63anon-b@example.com", "%2563anon-b@example.com", "canon%2Db@example.com"]) for (let i = 0; i < 2; i++) st.push((await fromOne(e, "wrong-pass-" + i)).st);
    r = await fromOne("canon-b@example.com");
    ok(a0.st === 200 && a0.j.user?.email === "canon-b@example.com" && st.every((x) => x === 401) && r.st === 429,
      "sign-in counter, decoding edge: a percent alias reaches the account, and 8 failures over 4 aliases from one address hold that address " + a0.st + " " + r.st);
  } finally { EDGE.decode(false); EDGE.off(); } }

// ---- XSS: content is plain text; the shared renderer escapes everything (and the validator refuses HTML in content)
const R = await import("../site/v2/render.mjs");
const evil = R.lessonBody({ objectives_ar: ["<img src=x onerror=alert(1)>"], body: [{ type: "text", text: "<script>alert(1)</script> نص" }, { type: "callout", tone: "warn", text: '"><svg onload=alert(1)>' }], quiz: [{ q_ar: "<b>q</b>", choices_ar: ["a", "b", "c", "<i>d</i>"], answer: 0, explain_ar: "x" }], key_terms: [], sources: [], needs_review: [] }, { facts: {} });
ok(!/<script|<img|<svg|<b>|<i>|<[^>]*\son\w+=/i.test(evil) && (evil.match(/&lt;/g) || []).length >= 6, "renderer escapes injected HTML (no script/img/svg/event handlers survive)");

// ---- L1: after sign-in the account page goes only to a path on this site (?next= comes from the link)
{ const next = (q) => new URLSearchParams(q).get("next"), go = (q) => (typeof R.safeNext === "function" ? R.safeNext(next(q), SITE) : "(none)");
  const bad = ["next=/%5Cevil.example/", "next=/%09/evil.example/", "next=//evil.example", "next=https://evil.example/", "next=javascript:alert(1)", "next=/%0A/evil.example", ""].map(go);
  ok(bad.every((x) => x === "/account/"), "L1: an off-site ?next= (backslash, tab, //, scheme) goes to /account/ " + JSON.stringify(bad));
  ok(go("next=" + encodeURIComponent("/c172/lessons/engineer/e002/?a=1#q")) === "/c172/lessons/engineer/e002/?a=1#q", "L1: a path on this site is kept"); }

// ---- B4: the Cessna 172 books (c7e/c7p, section 1) never enter the airliner library's files (sections 2 and 3, served by /api/legacy):
// tools/pages/legacy_extract.mjs and legacy_split.mjs skip them and fail on a c7 key
{ const { c7KeysIn } = await import("../tools/pages/legacy_c7.mjs"), LJ = JSON.parse(fs.readFileSync(path.join(ROOT, "content/legacy/lessons.json"), "utf8"));
  const pl = path.join(ROOT, "build/paid/legacy.json"), PJ = fs.existsSync(pl) ? JSON.parse(fs.readFileSync(pl, "utf8")) : null, bad = [...c7KeysIn(LJ), ...c7KeysIn(PJ)];
  ok(c7KeysIn({ titles: { c7e: {} }, hand: [{ b: "c7p" }, { b: "itf" }], books: ["c7x"] }).length === 3 && c7KeysIn({ hand: { "c7e:2": {} }, en: { "c7p:1": {} }, books: { b737: "" } }).length === 2,
    "B4 self-test: c7KeysIn finds Cessna books in both legacy file shapes");
  ok(LJ.hand.length >= 260 && Object.keys(LJ.titles).length >= 14 && !bad.length, `B4: content/legacy/lessons.json${PJ ? " and build/paid/legacy.json" : ""} hold no Cessna 172 book (${LJ.hand.length} library lessons) ${bad.join(" ")}`);
  // the same for the sub-parts: the airliners' detail only (sections 2 and 3), never a Cessna part (section 1, /api/part/1)
  const LP = JSON.parse(fs.readFileSync(path.join(ROOT, "content/legacy/parts.json"), "utf8")).parts || {}, c7p = [...Object.keys(LP), ...Object.keys(PJ?.parts || {})].filter((id) => /^c7_/.test(id) || LP[id]?.only === "c172" || PJ?.parts?.[id]?.only === "c172");
  ok(Object.keys(LP).length >= 190 && Object.values(LP).every((p) => p.parent && typeof p.sum === "string" && p.sum) && !c7p.length, `B4: content/legacy/parts.json${PJ ? " and build/paid/legacy.json" : ""} hold the airliners' sub-parts only (${Object.keys(LP).length}), no Cessna part ${c7p.join(" ")}`); }

// ---- paid content is not in the publish folder, nor in the Claude copies (PLAN 0.1: leak tripwires before any Cessna code enters the page)
// Each file is searched as tests/lib/leak.cjs expands it: its text, its \u escapes decoded, and every {z,n} raw-deflate payload opened
// (the page's ILDATA today). The tripwire: no BIRJIS_C172_REVIEW (the private review payload) and no paid field as an object key.
{ const st = { opened: 0, failed: 0 }, z = (t) => zlib.deflateRawSync(Buffer.from(t, "utf8")).toString("base64"), inner = '{"description_ar":"x"}', mid = `const Y={n:${inner.length},z:"${z(inner)}"}`;
  ok(LEAK.tripHits(`var X={z:"${z(mid)}",zn:${Buffer.byteLength(mid)}};`, st).length === 1 && st.opened === 2 && LEAK.tripHits("x={pilot_notes_ar:[]}").length === 1 && LEAK.tripHits("window.BIRJIS_C172_REVIEW={}").length === 1
    && !LEAK.tripHits("L.description_ar.map(f);x?.objectives_ar;const n=1,z=2").length && LEAK.expand("\\u0633\\u064a").includes("سي"),
    "leak tripwire self-test: a paid key inside a payload inside a payload is found, the review payload's name too; reading a field is not a hit; \\u escapes are decoded");
  // positive controls for the English siblings: each paid *_en key is a hit (as JSON, as JS, and inside a payload), reading one is not
  const enKeys = LEAK.PAID_FIELDS.filter((k) => k.endsWith("_en")), innerEn = '{"pilot_notes_en":["x"]}', st2 = { opened: 0, failed: 0 };
  ok(enKeys.length === 29 && enKeys.every((k) => LEAK.tripHits(`{"${k}":"x"}`).length === 1 && LEAK.tripHits(`x={${k}:1}`).length === 1)
    && LEAK.tripHits(`var Q={n:${Buffer.byteLength(innerEn)},z:"${z(innerEn)}"};`, st2).length === 1 && st2.opened === 1 && !LEAK.tripHits("L.description_en||L.description_ar;q.choices_en").length,
    `leak tripwire self-test: the ${enKeys.length} paid English keys (${enKeys.join(", ")}) are hits as keys, inside a payload too; reading them is not`); }
const site = path.join(ROOT, "dist/site");
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const lessonFiles = ["engineer", "pilot"].flatMap((t) => { const dd = path.join(ROOT, "content/c172/lessons", t); return fs.existsSync(dd) ? fs.readdirSync(dd).map((x) => path.join(dd, x)) : []; });
const free = (await import("../tools/pages/paid.mjs")).freeLessonIds();   // none now (config/access.json): every lesson's text is searched for
const lessonProbes = [];   // one sentence of every paid lesson's first text block
let lessonEnProbes = 0;   // and one sentence of its English (text_en), once the lesson has it
for (const lf of lessonFiles) { const L = JSON.parse(fs.readFileSync(lf)); if (free.has(L.id)) continue;
  const probe = (L.body.find((b) => b.type === "text")?.text || "").replace(/\{\{[^}]+\}\}/g, "").split(/[.\n؛]/).map((s) => s.trim()).filter((s) => s.length > 40)[0]; if (probe) lessonProbes.push([L.id, probe]);
  const pe = (L.body.find((b) => b.type === "text" && b.text_en)?.text_en || "").replace(/\{\{[^}]+\}\}/g, "").split(/[.\n;]/).map((s) => s.trim()).filter((s) => s.length > 40)[0]; if (pe) { lessonProbes.push([L.id + " (English)", pe]); lessonEnProbes++; } }
// part cards: function_ar is public, description/inspection/pilot notes are paid; a sentence that also appears in a free (public) lesson is
// public anyway, so it is no probe
const partDir = path.join(ROOT, "content/c172/parts"), partProbes = [];
const publicText = lessonFiles.filter((lf) => free.has(path.basename(lf, ".json"))).map((lf) => fs.readFileSync(lf, "utf8")).join("\n");
for (const pf of fs.existsSync(partDir) ? fs.readdirSync(partDir) : []) { const P = JSON.parse(fs.readFileSync(path.join(partDir, pf)));
  const cand = [P.description_ar || "", ...(P.inspection_ar || []), ...(P.pilot_notes_ar || [])].flatMap((t) => t.replace(/\{\{[^}]+\}\}/g, "").split(/[.\n؛:]/)).map((s) => s.trim()).filter((s) => s.length > 40 && !publicText.includes(s));
  for (const probe of cand.slice(0, 3)) partProbes.push([P.id, probe]);
  const candEn = [P.description_en || "", ...(P.inspection_en || []), ...(P.pilot_notes_en || [])].flatMap((t) => t.replace(/\{\{[^}]+\}\}/g, "").split(/[.\n;:]/)).map((s) => s.trim()).filter((s) => s.length > 40 && !publicText.includes(s));
  for (const probe of candEn.slice(0, 2)) partProbes.push([P.id + " (English)", probe]); }
// the flight game's lane B texts (cockpit-modes.json flight_walk: the walk-around's cards, Phase 6 M7; flight_radio: the radio calls'
// explanations, M8): every sentence of four words or more that the flight page's public code and data do not say is a probe, Arabic and English
const fwProbes = []; let fwWalk = 0, fwRadio = 0; { const f = path.join(ROOT, "content/c172/cockpit-modes.json");
  if (fs.existsSync(f)) { const M = JSON.parse(fs.readFileSync(f, "utf8")), words = (x) => x.split(/\s+/).length;
    const pubB = publicText + ["content/c172/cockpit.json", "data/cockpit-controls.json", "data/c172s-training-values.json", "sim/walkaround.js", "site/v2/flight/walkaround.js", "sim/radio_calls.js", "site/v2/flight/radio_view.js"].map((g) => fs.existsSync(path.join(ROOT, g)) ? fs.readFileSync(path.join(ROOT, g), "utf8") : "").join("\n");
    const cut = (t, ar) => String(t).split(ar ? /[.\n؛:،]/ : /[.\n;:,]/).map((x) => x.trim()).filter((x) => x.length > (ar ? 15 : 25) && words(x) >= 4 && !pubB.includes(x));
    const W = M.flight_walk;
    if (W) { const all = [W, ...Object.values(W.points || {}), ...Object.values(W.items || {})];
      for (const o of all) for (const [k, v] of Object.entries(o)) if (/^walk_.*_(ar|en)$/.test(k) && typeof v === "string") fwProbes.push(...cut(v, k.endsWith("_ar")));
      fwWalk = fwProbes.length; }
    const Rd = M.flight_radio;
    if (Rd) { const all = [Rd, ...Object.values(Rd.calls || {}), ...Object.values(Rd.replies || {})];
      for (const o of all) for (const [k, v] of Object.entries(o)) if (/^radio_.*_(ar|en)$/.test(k) && typeof v === "string") fwProbes.push(...cut(v.replace(/\{\w+\}/g, " "), k.endsWith("_ar")));
      fwRadio = fwProbes.length - fwWalk; } } }
ok(fwWalk >= 60, `flight walk-around card texts: ${fwWalk} probes from content/c172/cockpit-modes.json flight_walk`);
ok(fwRadio >= 80, `flight radio call texts: ${fwRadio} probes from content/c172/cockpit-modes.json flight_radio`);
// the cockpit's subscriber-mode texts (content/c172/cockpit-modes.json: checklist steps, simulation and failure explanations) left the public
// cockpit JS for GET /api/cockpit/1: every sentence of them is a probe, unless it is public anyway (a free lesson, the hotspot cards)
const ckProbes = []; let ckMfd = 0, ckFg = 0; { const f = path.join(ROOT, "content/c172/cockpit-modes.json"), pub = publicText + fs.readFileSync(path.join(ROOT, "content/c172/cockpit.json"), "utf8");
  if (fs.existsSync(f)) { const M = JSON.parse(fs.readFileSync(f, "utf8")), all = [...M.checklist.map((x) => x.step_ar), M.sim_intro_ar, M.sim_realign_ar, M.fail_intro_ar, ...Object.values(M.failures).map((x) => x.effect_ar)];
    for (const t of all) for (const probe of t.replace(/\{\{[^}]+\}\}/g, "").split(/[.\n؛:]/).map((x) => x.trim()).filter((x) => x.length > 15 && !pub.includes(x))) ckProbes.push(probe);
    // their English (step_en, sim_intro_en …), sentence by sentence, once it exists: paid like the Arabic
    const allEn = [...M.checklist.map((x) => x.step_en), M.sim_intro_en, M.sim_realign_en, M.fail_intro_en, ...Object.values(M.failures).map((x) => x.effect_en)].filter((t) => typeof t === "string");
    for (const t of allEn) for (const probe of t.replace(/\{\{[^}]+\}\}/g, "").split(/[.\n;:]/).map((x) => x.trim()).filter((x) => x.length > 25 && !pub.includes(x))) ckProbes.push(probe);
    // the MFD checklists (mfd_checklists, step B6-A): the notice, the list names and the item texts, Arabic and English. Short names such as
    // «منتقي خزانات الوقود» are the public controls' names too (data/cockpit-controls.json, in the flight page), so a piece that the public
    // data or code of the flight page already says is no probe; and a piece of three words or fewer (a list name, say) is a
    // common term that free lessons say too: a probe has four words or more
    const MC = M.mfd_checklists;
    if (MC) { const pubFlight = pub + ["data/cockpit-controls.json", "data/avionics.json", "data/c172s-training-values.json", "data/checklists.json"].map((f) => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n");
      const mcAr = [MC.chk_poh_ar, ...Object.values(MC.lists).map((x) => x.chk_list_ar), ...Object.values(MC.lines).flatMap((x) => [x.chk_line_ar, x.chk_act_ar])].filter((t) => typeof t === "string");
      const mcEn = [MC.chk_poh_en, ...Object.values(MC.lists).map((x) => x.chk_list_en), ...Object.values(MC.lines).flatMap((x) => [x.chk_line_en, x.chk_act_en])].filter((t) => typeof t === "string");
      const before = ckProbes.length;
      const words = (x) => x.split(/\s+/).length;
      for (const t of mcAr) for (const probe of t.replace(/\{\{[^}]+\}\}/g, "").split(/[.\n؛:،]/).map((x) => x.trim()).filter((x) => x.length > 15 && words(x) >= 4 && !pubFlight.includes(x))) ckProbes.push(probe);
      for (const t of mcEn) for (const probe of t.replace(/\{\{[^}]+\}\}/g, "").split(/[.\n;:,]/).map((x) => x.trim()).filter((x) => x.length > 25 && words(x) >= 4 && !pubFlight.includes(x))) ckProbes.push(probe);
      ckMfd = ckProbes.length - before; }
    // the flight game's texts (flight_game, Phase 6: sim/mission.js, sim/assist.js): the mission briefings and tips, the coach lines and
    // the debrief tips, Arabic and English, cut as the MFD checklists' (four words or more, not said by the flight page's public data)
    const FG = M.flight_game;
    if (FG) { const pubFg = pub + ["data/cockpit-controls.json", "data/checklists.json", "data/missions.json", "data/c172s-training-values.json"].map((f) => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n");
      const fgAll = [...Object.values(FG.missions || {}), ...Object.values(FG.coach || {}), ...Object.values(FG.debrief || {})];
      const fgAr = fgAll.flatMap((x) => [x.fg_brief_ar, x.fg_tip_ar, x.fg_line_ar]).filter((t) => typeof t === "string"), fgEn = fgAll.flatMap((x) => [x.fg_brief_en, x.fg_tip_en, x.fg_line_en]).filter((t) => typeof t === "string");
      const before = ckProbes.length, words = (x) => x.split(/\s+/).length;
      for (const t of fgAr) for (const probe of t.split(/[.\n؛:،]/).map((x) => x.trim()).filter((x) => x.length > 15 && words(x) >= 4 && !pubFg.includes(x))) ckProbes.push(probe);
      for (const t of fgEn) for (const probe of t.split(/[.\n;:,]/).map((x) => x.trim()).filter((x) => x.length > 25 && words(x) >= 4 && !pubFg.includes(x))) ckProbes.push(probe);
      ckFg = ckProbes.length - before; } } }
{ const enL = lessonFiles.filter((lf) => !free.has(path.basename(lf, ".json")) && /"text_en"/.test(fs.readFileSync(lf, "utf8"))).length;
  ok(lessonEnProbes === enL || lessonEnProbes >= enL - 2, `English probes: ${lessonEnProbes} paid lessons with English give a probe sentence (${enL} paid lessons have text_en; the probes run with the Arabic ones below)`); }
ok(ckProbes.length >= 25 && ckMfd >= 20 && ckFg >= 60, `cockpit mode texts: ${ckProbes.length} probes from content/c172/cockpit-modes.json (${ckMfd} of them from the MFD checklists, ${ckFg} from the flight game)`);
// the paid English of every kind, not one first sentence per lesson: each *_en text of the paid lessons (objectives, body texts, headings,
// lists, labels, captions, checks, quiz questions, choices and explanations), of the part cards' paid sections and of the cockpit modes, cut
// at its fact tokens and sentence ends (30+ characters, the public ones left out: tests/lib/en_probes.cjs), searched in every file at once
const EN_P = enProbes(), EN_T = EN_P.probes.map((p) => p[2]);
{ const want = ["objectives_en", "text_en", "heading_en", "items_en", "title_en", "caption_en", "label_en", "q_en", "a_en", "choices_en", "explain_en", "description_en", "location_en", "inspection_en", "pilot_notes_en", "step_en", "effect_en"];
  const pr = EN_T.find((t) => t.length > 60 && !/["\\]/.test(t)) || "", inner = JSON.stringify({ x: pr }), pl = `var Q={n:${Buffer.byteLength(inner)},z:"${zlib.deflateRawSync(Buffer.from(inner, "utf8")).toString("base64")}"};`;
  const hp = LEAK.probeHits(["a free page of the app", LEAK.expand(pl)], EN_T), miss = want.filter((k) => !EN_P.kinds.includes(k));
  ok(!miss.length && !EN_P.kinds.includes("summary_en") && EN_T.length > 10000 && hp.length >= 1 && hp.every(([, ti]) => ti === 1) && hp.some(([pi]) => EN_T[pi] === pr),
    `paid English probes: ${EN_T.length} sentences of ${EN_P.kinds.length} kinds (${EN_P.kinds.join(", ")}), every paid kind among them${miss.length ? " (MISSING " + miss.join(", ") + ")" : ""}; one planted inside a compressed payload is found, a free page is clean`); }
// the tripwire and the lesson, part and cockpit probes over a set of files; returns their expanded texts
const scan = (files, where, minPayloads) => { const st = { opened: 0, failed: 0 }, pages = files.map((f) => LEAK.expand(fs.readFileSync(f, "utf8"), st)), rel = (i) => path.relative(ROOT, files[i]);
  let trips = 0, leaks = 0, pleaks = 0;
  pages.forEach((txt, i) => { for (const h of LEAK.hitsIn(txt)) { trips++; console.log("LEAK tripwire", rel(i), h); } });
  for (const [id, probe] of lessonProbes) pages.forEach((txt, i) => { if (txt.includes(probe)) { leaks++; console.log("LEAK", id, "in", rel(i)); } });
  for (const [id, probe] of partProbes) pages.forEach((txt, i) => { if (txt.includes(probe)) { pleaks++; console.log("LEAK part", id, "in", rel(i)); } });
  let cleaks = 0; for (const probe of ckProbes) pages.forEach((txt, i) => { if (txt.includes(probe)) { cleaks++; console.log("LEAK cockpit mode text in", rel(i) + ":", probe.slice(0, 40)); } });
  ok(cleaks === 0, `no paid cockpit-mode text (checklist steps, simulation and failure explanations) in ${where} (${ckProbes.length} probes, ${files.length} files)`);
  let wleaks = 0; for (const probe of fwProbes) pages.forEach((txt, i) => { if (txt.includes(probe)) { wleaks++; console.log("LEAK flight walk/radio text in", rel(i) + ":", probe.slice(0, 40)); } });
  ok(wleaks === 0, `no paid flight walk-around or radio text in ${where} (${fwProbes.length} probes, ${files.length} files)`);
  const eh = LEAK.probeHits(pages, EN_T); eh.slice(0, 5).forEach(([pi, ti]) => console.log("LEAK paid English", EN_P.probes[pi][0], EN_P.probes[pi][1], "in", rel(ti) + ":", EN_T[pi].slice(0, 50)));
  ok(!eh.length, `no paid Cessna English in ${where} (${EN_T.length} sentences of every *_en kind, ${files.length} files)`);
  ok(!trips && !st.failed && st.opened >= minPayloads, `leak tripwire: no BIRJIS_C172_REVIEW and no paid field key in ${where} (${files.length} files, ${st.opened} compressed payloads opened${st.failed ? ", " + st.failed + " UNREADABLE" : ""})`);
  ok(pleaks === 0, `no paid part-card text in ${where} (${partProbes.length} probes)`);
  ok(leaks === 0, `no paid lesson text in ${where} (${lessonProbes.length} lessons probed, ${files.length} files)`);
  return pages; };
if (fs.existsSync(site)) {
  const files = walk(site).filter((f) => /\.(html|js|json|txt|xml|css|webmanifest)$/.test(f));
  const pages = scan(files, "dist/site", 1);   // 1: the page's ILDATA is opened
  const lp = fs.existsSync(path.join(ROOT, "build/paid/legacy.json")) ? JSON.parse(fs.readFileSync(path.join(ROOT, "build/paid/legacy.json"), "utf8")).probes || [] : [];
  const page = fs.readFileSync(path.join(site, "index.html"), "utf8"), pageX = pages[files.indexOf(path.join(site, "index.html"))]; let lleaks = 0; for (const pr of lp) if (pageX.includes(pr)) { lleaks++; console.log("LEAK legacy:", pr.slice(0, 40)); }
  ok(lp.length > 10 && lleaks === 0, `no paid airliner-library text in the site page (${lp.length} probes)`);
  // the airliners' sub-part detail (description, components, fasteners, inspection: legacy_split.mjs) is in no published file either; the
  // longest description is named, a distinctive sentence that the Claude copy still shows
  { const L2 = fs.existsSync(path.join(ROOT, "build/paid/legacy.json")) ? JSON.parse(fs.readFileSync(path.join(ROOT, "build/paid/legacy.json"), "utf8")) : {}, pp = L2.parts_probes || [];
    const top = Object.entries(L2.parts || {}).map(([id, p]) => [id, p.sum]).sort((a, c) => c[1].length - a[1].length)[0] || ["", ""];
    let sl = 0; for (const pr of [...pp, top[1]]) pages.forEach((txt, i) => { if (pr && txt.includes(pr)) { sl++; console.log("LEAK sub-part detail in", path.relative(ROOT, files[i]) + ":", pr.slice(0, 40)); } });
    ok(pp.length >= 190 && top[1].length > 100 && sl === 0, `no airliner sub-part detail in dist/site (${pp.length} probes; the longest description, ${top[0]}: «${top[1].slice(0, 40)}…»)`);
    const im = page.match(/const ILDATA=\{n:(\d+),z:"([A-Za-z0-9+\/=]+)"\}/), dict = im ? zlib.inflateRawSync(Buffer.from(im[2], "base64")).toString("utf8") : "";
    let el = 0; for (const pr of L2.parts_en_probes || []) if (dict.includes(JSON.stringify(pr).slice(1, -1)) || page.includes(pr)) { el++; console.log("LEAK sub-part English:", pr.slice(0, 40)); }
    ok(!!im && (L2.parts_en_probes || []).length >= 20 && el === 0, `no English of the airliner sub-part detail in the site page's dictionary (${(L2.parts_en_probes || []).length} probes, ${Object.keys(L2.parts_en || {}).length} sub-parts)`);
    const atlas = path.join(ROOT, "dist/aircraft-atlas.html");
    if (fs.existsSync(atlas)) ok(fs.readFileSync(atlas, "utf8").includes(top[1]), `the Claude copy (dist/aircraft-atlas.html) keeps the sub-part detail as before (${top[0]})`); }
  // the paid cockpit modes' texts (quiz from free names; checklist, simulation and failure texts from /api/cockpit/1): a distinctive sentence
  // of them is named, in the app page (its Cockpit tab, 186k) and in every published file
  { const ck = [...ckProbes].sort((a, c) => c.length - a.length)[0] || "";
    ok(ck.length > 30 && !pageX.includes(ck) && !pages.some((t) => t.includes(ck)), `the longest cockpit-mode sentence is in no dist/site file, the app page included («${ck.slice(0, 40)}…»)`); }
  // the English of those lessons left the page's compressed dictionary (const ILDATA) too: decode it and look for the moved sentences
  const LJ = fs.existsSync(path.join(ROOT, "build/paid/legacy.json")) ? JSON.parse(fs.readFileSync(path.join(ROOT, "build/paid/legacy.json"), "utf8")) : {};
  if (LJ.en_probes) { const im = page.match(/const ILDATA=\{n:(\d+),z:"([A-Za-z0-9+\/=]+)"\}/), dict = im ? zlib.inflateRawSync(Buffer.from(im[2], "base64")).toString("utf8") : "";
    let eleaks = 0; for (const pr of LJ.en_probes) if (dict.includes(JSON.stringify(pr).slice(1, -1)) || page.includes(pr)) { eleaks++; console.log("LEAK legacy English:", pr.slice(0, 40)); }
    ok(!!im && dict.length > 100000 && LJ.en_probes.length > 10 && eleaks === 0, `no English of the paid airliner library in the site page's dictionary (${LJ.en_probes.length} probes, ${Object.keys(LJ.en || {}).length} lessons)`);
    // every moved translation, of any length, under ANY key: an older dictionary key (the hash of an earlier wording of the Arabic) kept
    // copies of 156 of them until 2026-12-06. free_en lists a short value the split kept under a key the page still asks for (free text,
    // or a short paid piece whose Arabic also occurs in the page).
    const vals = new Set(im ? Object.values(JSON.parse(dict).d || {}) : []), free = new Set(LJ.free_en || []);
    const moved = [...new Set([...Object.values(LJ.en || {}), ...Object.values(LJ.parts_en || {})].flatMap((m) => Object.values(m)))];
    const stale = moved.filter((v) => vals.has(v) && !free.has(v)); stale.slice(0, 5).forEach((v) => console.log("LEAK moved English under another key:", v.slice(0, 50)));
    ok(vals.size > 5000 && moved.length > 2500 && stale.length === 0, `no moved English (${moved.length} lesson and sub-part translations) under any other key of the site page's dictionary (${free.size} kept as free text)`);
    // not only whole sentences: ANY value of 40+ characters left in the dictionary that is a piece of the paid English (a lesson's or a
    // sub-part's) fails, free_en or not. Until 2026-12-06 385 such pieces (cut around Latin runs, sentences, separators) stayed in the page.
    const paidCat = moved.join("\u0001"), pieces = (d) => Object.entries(d).filter(([, v]) => typeof v === "string" && v.length >= 40 && paidCat.includes(v));
    const pz = moved.find((v) => v.length > 90) || "", ctl = pieces({ AAAAAAAA: pz.slice(7, 60), BBBBBBBB: "A free sentence of the app that no paid lesson ever says, long enough." });
    ok(pz && ctl.length === 1 && ctl[0][0] === "AAAAAAAA", `positive control: a 53-character piece of a paid translation is found, a free sentence is not (${JSON.stringify(ctl.map((x) => x[0]))})`);
    const left = im ? pieces(JSON.parse(dict).d || {}) : [["", "no dictionary"]]; left.slice(0, 5).forEach(([k, v]) => console.log("LEAK piece of paid English:", k, v.slice(0, 60)));
    ok(left.length === 0, `no piece (40+ characters) of the paid airliner English, lessons or sub-parts, anywhere in the site page's dictionary (${vals.size} values checked against ${moved.length} paid translations)`);
    // and nothing was lost for subscribers: every entry the split took out of the dictionary (build/site-unsplit keeps the page before it)
    // comes back with a paid lesson or sub-part under the same key with the same English, or is an older copy that no text asks for.
    // "Asks for" is measured with the page's own translation layer (src/js/138 up to ilT, in a vm): every Arabic text of every paid lesson
    // and sub-part (whole, and the pieces between tags, as ilT / ilTextNode / ilMixed ask) is translated with the dictionary before the
    // split, recording each key it looks up; each of those keys must give the same English from the split page's dictionary plus that
    // lesson's or sub-part's served "en" (what lpEn gives a subscriber), and the translation must come out the same. Until 2026-12-06 the
    // split's step 2c deleted 16 such keys whose short English («Half», «Seal») was also moved under another key: 28 texts (quiz answers,
    // fastener notes, inspection points) lost their English, and the old key-level check excused them as "older copies".
    const un = path.join(ROOT, "build/site-unsplit/index.html"), um = fs.existsSync(un) ? fs.readFileSync(un, "utf8").match(/const ILDATA=\{n:(\d+),z:"([A-Za-z0-9+\/=]+)"\}/) : null;
    if (um && im) { const FULL = JSON.parse(zlib.inflateRawSync(Buffer.from(um[2], "base64")).toString("utf8")), full = FULL.d, NOW = JSON.parse(dict), now = NOW.d, served = {};
      for (const m of [...Object.values(LJ.en || {}), ...Object.values(LJ.parts_en || {})]) for (const [k, v] of Object.entries(m)) (served[k] = served[k] || new Set()).add(v);
      const vm = await import("node:vm"), I18 = fs.readFileSync(path.join(ROOT, "src/js/138-x_fly_gate~i18n.js"), "utf8"), own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
      const core = I18.slice(0, I18.indexOf("/* ilT: Arabic text")) + "\n;globalThis.__api={IL,ilTrans,ilC,ilCompile};";
      const layer = (d, pat) => { const ctx = vm.createContext({ console, localStorage: { getItem() { return null; }, setItem() {} } }); vm.runInContext(core, ctx); const A = ctx.__api; A.IL.d = d; A.ilCompile(pat || []); A.IL.lang = "en"; return A; };
      let asked = new Set(); const before = layer(new Proxy(full, { get: (t, k) => { if (typeof k === "string" && own(t, k)) asked.add(k); return t[k]; } }), FULL.p);
      const strs = (o, a = []) => { if (typeof o === "string") a.push(o); else if (Array.isArray(o)) o.forEach((x) => strs(x, a)); else if (o && typeof o === "object") Object.values(o).forEach((x) => strs(x, a)); return a; };
      const items = [...Object.entries(LJ.hand || {}).map(([k, h]) => ["lesson " + k, strs(h), (LJ.en || {})[k] || {}]),
        ...Object.entries(LJ.parts || {}).map(([id, P]) => ["sub-part " + id, [P.sum, ...P.comps.flat(), ...P.fast.map((x) => x[1]), ...P.insp], (LJ.parts_en || {})[id] || {}])];
      // texts of a paid lesson / sub-part whose translation for a subscriber differs from the one before the split, and keys it asks for that
      // the subscriber's dictionary gives differently (pageD: the split page's dictionary, or a control)
      const losses = (pageD) => { let texts = 0; const bad = [], badKeys = new Set(); let en = {}; const after = layer(new Proxy({}, { get: (t, k) => (own(en, k) ? en[k] : pageD[k]) }), NOW.p);
        for (const [label, arr, m] of items) { en = m; asked = new Set(); before.IL.cache.clear(); after.IL.cache.clear();
          for (const s0 of arr) if (typeof s0 === "string" && /[\u0600-\u06FF]/.test(s0)) for (const s of new Set([s0, ...s0.split(/<[^>]+>/)])) {
            const c = before.ilC(s, false); if (!c || !/[\u0600-\u06FF]/.test(c)) continue; texts++; const html = /<[a-zA-Z\/]/.test(c), a = before.ilTrans(c, html, 0), b = after.ilTrans(c, html, 0);
            if (a !== b) bad.push([label, c.slice(0, 30), a, b]); }
          for (const k of asked) if ((own(en, k) ? en[k] : pageD[k]) !== full[k]) badKeys.add(k); }
        return { texts, bad, badKeys }; };
      const R = losses(now); R.bad.slice(0, 5).forEach((x) => console.log("LOST English for a subscriber:", JSON.stringify(x))); [...R.badKeys].slice(0, 5).forEach((k) => console.log("LOST key:", k, String(full[k]).slice(0, 60)));
      // negative control: every key that is not served and holds English moved under another key leaves the page (what the split's step
      // 2c did, live keys aside, until 2026-12-06)
      const movedSet = new Set(moved), ctl = Object.fromEntries(Object.entries(now).filter(([k, v]) => served[k] || !movedSet.has(v))), RC = losses(ctl);
      ok(RC.bad.length > 0 && RC.badKeys.size > 0, `negative control: when every unserved key holding moved English leaves the page, the check sees it (${RC.bad.length} paid texts and ${RC.badKeys.size} keys lose their English)`);
      const gone = Object.keys(full).filter((k) => !(k in now)), old = gone.filter((k) => !served[k]), oddOld = old.filter((k) => !movedSet.has(full[k]));
      const wrong = Object.entries(served).filter(([k, s]) => [...s].some((v) => v !== full[k]));
      oddOld.slice(0, 5).forEach((k) => console.log("LOST English:", k, String(full[k]).slice(0, 60)));
      ok(R.texts > 5000 && !R.bad.length && !R.badKeys.size, `the split loses no English for a subscriber: the page's translation layer gives the same English as before the split for all ${R.texts} Arabic texts of the paid lessons and sub-parts, and every key they ask for gives the same English (${R.bad.length} texts and ${R.badKeys.size} keys differ)`);
      ok(gone.length > 2500 && !oddOld.length && !wrong.length && Object.keys(now).every((k) => now[k] === full[k]), `the ${gone.length} entries that left the dictionary come back with their lesson or sub-part (same key, same English), or are ${old.length} older copies of English that does and that no paid text asks for; nothing else changed (${oddOld.length} lost, ${wrong.length} served differently)`); } }
  // the seed codes live in the server functions only: no seed module, no hash of the list and no code in the published folder
  const seedHs = SC.SEED_CODES.map((e) => e.h); let sleaks = 0;
  for (const [i, txt] of pages.entries()) if (/birjis-seed-v1|SEED_CODES|seed-codes/.test(txt) || seedHs.some((h) => txt.includes(h)) || seedPlain.some((c) => txt.includes(c))) { sleaks++; console.log("LEAK seed", path.relative(ROOT, files[i])); }
  ok(seedHs.length >= 5 && seedPlain.length === 5 && sleaks === 0 && !walk(site).some((f) => /seed/i.test(path.basename(f))), `no seed code, seed hash or seed module in dist/site (${seedHs.length} hashes, ${files.length} files)`);
  // the lesson pages as production builds them (netlify.toml: PUBLISH_DRAFTS=true; a local build hides the drafts, so it makes no lesson
  // page): tools/pages/build.mjs again, into a temporary folder. A paid lesson's page names none of its objectives (objectives_ar is a paid
  // field: until 2026-12-06 its JSON-LD "teaches" listed them all); a free lesson's page keeps them in "teaches"
  { const { spawnSync } = await import("node:child_process"), os = await import("node:os"), tdir = fs.mkdtempSync(path.join(os.tmpdir(), "birjis-pages-")), out = path.join(tdir, "site");
    try { fs.mkdirSync(out); for (const f of ["index.html", "_headers"]) fs.copyFileSync(path.join(site, f), path.join(out, f));
      const r = spawnSync(process.execPath, [path.join(ROOT, "tools/pages/build.mjs")], { cwd: ROOT, encoding: "utf8", env: { ...process.env, PUBLISH_DRAFTS: "true", PAGES_OUT: out } });
      const LS = lessonFiles.map((lf) => JSON.parse(fs.readFileSync(lf, "utf8"))), pageOf = (id) => path.join(out, "c172/lessons", id[0] === "E" ? "engineer" : "pilot", id.toLowerCase(), "index.html");
      const forms = (t) => [t, JSON.stringify(t).slice(1, -1), t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")];
      const probes = LS.filter((L) => !free.has(L.id)).flatMap((L) => (L.objectives_ar || []).filter((o) => o.length >= 20 && !publicText.includes(o)).map((o) => [L.id, o]));
      const built = walk(out).filter((f) => /\.(html|js|json|txt|xml|css|webmanifest)$/.test(f)), texts = built.map((f) => fs.readFileSync(f, "utf8"));
      const paidPages = LS.filter((L) => !free.has(L.id) && fs.existsSync(pageOf(L.id))).length; let ol = 0;
      for (const [id, o] of probes) texts.forEach((t, i) => { if (forms(o).some((x) => t.includes(x))) { ol++; if (ol <= 5) console.log("LEAK objective of", id, "in", path.relative(out, built[i]) + ":", o.slice(0, 50)); } });
      const ld = (id) => { const m = fs.existsSync(pageOf(id)) ? fs.readFileSync(pageOf(id), "utf8").match(/<script type="application\/ld\+json">(.*?)<\/script>/s) : null; return m ? JSON.parse(m[1]) : null; };
      const freeLd = LS.filter((L) => free.has(L.id)).map((L) => [L, ld(L.id)]), paidLd = LS.filter((L) => !free.has(L.id)).map((L) => ld(L.id)).filter(Boolean);
      ok(r.status === 0 && /drafts shown/.test(r.stdout) && paidPages >= 150 && probes.length >= 500 && ol === 0, `no paid lesson page (PUBLISH_DRAFTS=true build: ${paidPages} paid lesson pages, ${built.length} files) holds any objective of a paid lesson (${probes.length} objectives)${r.status ? " BUILD FAILED: " + String(r.stderr).slice(-300) : ""}`);
      ok(paidLd.length === paidPages && paidLd.every((j) => j["@type"] === "LearningResource" && j.isAccessibleForFree === false && !("teaches" in j)) && freeLd.length === free.size && (free.size === 0 || free.size >= 10) && freeLd.every(([L, j]) => j && j.isAccessibleForFree === true && JSON.stringify(j.teaches) === JSON.stringify(L.objectives_ar)),
        `JSON-LD: "teaches" only on the free lessons (${freeLd.length} now), on none of the ${paidLd.length} paid ones`);
      // the same build: lesson pages at lowercase paths (Netlify answers /c172/lessons/engineer/E001/ with a 301 to .../e001/), and every
      // link, canonical, og:url and sitemap entry of a lesson uses the lowercase path of a page that exists
      const site0 = JSON.parse(fs.readFileSync(path.join(ROOT, "site.config.json"), "utf8")).site_url.replace(/\/?$/, "/"), lp = /\/c172\/lessons\/(?:engineer|pilot)\/([^/"'#?\s<]+)\//g;
      const dirs = ["engineer", "pilot"].flatMap((t) => fs.existsSync(path.join(out, "c172/lessons", t)) ? fs.readdirSync(path.join(out, "c172/lessons", t)).map((d) => t + "/" + d) : []);
      const refs = texts.flatMap((t, i) => [...t.matchAll(lp)].map((m) => [path.relative(out, built[i]), m[0], m[1]])), badRef = refs.filter(([, u, id]) => id !== id.toLowerCase() || !fs.existsSync(path.join(out, u, "index.html")));
      const heads = LS.map((L) => { const f = pageOf(L.id), t = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "", want = site0 + path.relative(out, path.dirname(f)) + "/";
        return [L.id, (t.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] === want && (t.match(/property="og:url" content="([^"]+)"/) || [])[1] === want && want === want.toLowerCase()]; }).filter(([, good]) => !good);
      const sm = fs.existsSync(path.join(out, "sitemap.xml")) ? [...fs.readFileSync(path.join(out, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]*\/c172\/lessons\/(?:engineer|pilot)\/[^<]+)<\/loc>/g)].map((m) => m[1]) : [];
      badRef.slice(0, 5).forEach((x) => console.log("BAD lesson link", x.join(" "))); heads.slice(0, 5).forEach((x) => console.log("BAD lesson canonical/og:url", x[0]));
      ok(dirs.length === LS.length && dirs.every((d) => d === d.toLowerCase()) && refs.length >= 600 && !badRef.length && !heads.length && sm.length === LS.length && sm.every((u) => u === u.toLowerCase()),
        `lesson URLs are lowercase: ${dirs.length} lesson folders, ${refs.length} links (none uppercase or broken), canonical and og:url of every lesson page, ${sm.length} sitemap entries`); }
    finally { fs.rmSync(tdir, { recursive: true, force: true }); } }
}
// the Claude copies: the plain one (build.sh) and the public link (dist/app, from tools/pages/review_book.mjs when it has run). They keep the
// airliner library by design, so only the Cessna probes and the tripwire apply. dist/review is the private review copy and is not searched.
{ const app = path.join(ROOT, "dist/app"), copies = [path.join(ROOT, "dist/aircraft-atlas.html"), ...(fs.existsSync(app) ? fs.readdirSync(app).filter((f) => f.endsWith(".html")).map((f) => path.join(app, f)) : [])].filter((f) => fs.existsSync(f));
  if (copies.length) scan(copies, "the Claude copies (dist/aircraft-atlas.html" + (copies.length > 1 ? ", dist/app" : "") + ")", 1); }
console.log(fails ? `SECURITY FAILED: ${fails} of ${n}` : `SECURITY OK: ${n} checks`); process.exit(fails ? 1 : 0);
