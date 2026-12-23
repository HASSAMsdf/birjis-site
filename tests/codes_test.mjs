// Activation codes instead of a subscription (the owner's decision, 2026-12-22): the real server functions on in-memory stores, with payments
// off and no free lesson, as config/access.json ships. Student: sign up, right / wrong / used / revoked / expired code, limits. Owner: make,
// find, name, revoke, the tries log. No network. `node tests/codes_test.mjs [-v]`
import crypto from "node:crypto"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
delete process.env.PAYMENTS_ENABLED;   // the shipped state
process.env.SESSION_SECRET = crypto.randomBytes(32).toString("hex"); process.env.ADMIN_EMAILS = "owner@example.com"; process.env.VOUCHER_PEPPER = crypto.randomBytes(16).toString("hex");
process.env.PAYMENTS_MOCK = "1"; process.env.MOCK_TESTERS = "stud1@example.com"; process.env.PRICE_IQD_1 = "15000"; process.env.SALES_ENABLED = "1,2,3"; process.env.ANTHROPIC_API_KEY = "test-key-not-real";   // a site that still has its old payment settings
const C = await import("../netlify/lib/commerce.mjs"), acct = await import("../netlify/lib/acct.mjs");
const US = C.memStore(), cm = C.memStore(); globalThis.__BIRJIS_TEST_STORE = US; globalThis.__BIRJIS_TEST_COMMERCE = cm;
const TEXT = "نص-درس-مقفول-" + crypto.randomBytes(4).toString("hex"), CARD = "بطاقة-مقفولة-" + crypto.randomBytes(4).toString("hex"), LIB = "نص-مكتبة-مقفول-" + crypto.randomBytes(4).toString("hex");
globalThis.__BIRJIS_TEST_PAID = { lessons: { E001: { id: "E001", status: "published", free: false, body: [{ type: "text", text: TEXT }], key_terms: [], sources: [] } }, parts: { wing: { id: "wing", description_ar: CARD } },
  cockpit_modes: { checklist: [{ step_ar: TEXT }], facts_used: [] }, legacy: { sections: [2, 3], hand: { "itf:0": { intro: [LIB] } }, data: {}, parts: {}, parts_en: {}, en: {} }, facts: {}, glossary: {}, sources: {} };
const load = async (n) => (await import(`../netlify/functions/${n}.mjs`)).default;
const F = { account: await load("account"), commerce: await load("commerce"), checkout: await load("checkout"), redeem: await load("redeem"), admin2: await load("admin2"), content: await load("content"), ask: await load("ask") };
const { run: daily } = await import("../netlify/functions/reminders.mjs");
let n = 0, fails = 0; const ok = (c, what, seen) => { n++; if (!c) { fails++; console.log("FAIL", what, seen === undefined ? "" : JSON.stringify(seen)); } else if (process.argv.includes("-v")) console.log("ok  ", what); };
const SITE = "https://example.org"; let ipN = 0;
const call = async (fn, p, body, o = {}) => {
  const h = { origin: o.origin ?? SITE, ...(body === undefined ? {} : { "content-type": "application/json" }), ...(o.cookie ? { cookie: o.cookie } : {}), "x-nf-client-connection-ip": o.ip || "10.2.0." + (++ipN % 250) };
  const r = await fn(new Request(SITE + p, { method: o.method || (body === undefined ? "GET" : "POST"), headers: h, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" }), { ip: h["x-nf-client-connection-ip"], deploy: { context: "production" } });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { st: r.status, j, t, cc: r.headers.get("cache-control"), sc: r.headers.get("set-cookie") };
};
const signup = async (email) => { const r = await call(F.account, "/api/auth/register", { email, password: "correct-horse-1", name: "" }); return "birjis_s=" + /^birjis_s=([^;]*)/.exec(r.sc)[1]; };
const uid = async (email) => (await US.get("e/" + email)).id;
const ADM = await signup("owner@example.com"); process.env.ADMIN_IDS = await uid("owner@example.com");
const make = async (b) => (await call(F.admin2, "/api/admin2/codes", b, { cookie: ADM }));
const code1 = async (b = {}) => (await make({ section: 1, count: 1, ...b })).j.codes[0];
const redeem = (code, cookie, o = {}) => call(F.redeem, "/api/redeem", { code }, { cookie, ...o });
const lesson = (cookie) => call(F.content, "/api/lesson/1/E001", undefined, { cookie });
const list = async () => (await call(F.admin2, "/api/admin2/codes", undefined, { cookie: ADM })).j.codes;
const row = async (id) => (await list()).find((c) => c.id === id);
const fresh = async (u) => { await cm.del("lim/" + u); };   // the next block starts with all its tries
const MIN = 60_000, DAY = 864e5;

// ---- the shipped state: no price, no payment, no free lesson
{ const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "config/access.json"), "utf8")); ok(cfg.payments === false && cfg.free_lessons === false, "config/access.json: payments off, no free lesson");
  const { freeLessonIds } = await import("../tools/pages/paid.mjs"); ok(freeLessonIds().size === 0, "the build marks no Cessna lesson free");
  let r = await call(F.commerce, "/api/sections"); ok(r.st === 200 && r.j.sections.map((s) => s.id).join() === "1" && !/visible/.test(r.t) && !/price|iqd|sales|duration/.test(r.t) && !r.j.providers.length, "/api/sections: the one section the site shows, no price, no sale, no payment provider", r.j);
  const S = await signup("off@example.com");
  for (const [f, p, b] of [["checkout", "/api/checkout", { section: 1, provider: "mock" }], ["commerce", "/api/webhooks/mock", { ref: "BRJ-X" }], ["commerce", "/api/payments/status?ref=x"], ["commerce", "/api/payments/return/mock?ref=x"], ["commerce", "/api/payments/mock/page?ref=x"], ["account", "/api/pay/zaincash/start", {}]]) {
    r = await call(F[f], p, b, { cookie: S }); ok(r.st === 410, `payments are off: ${p} -> 410`, [r.st, r.j]); }
  for (const p of ["reconcile", "refund"]) { r = await call(F.admin2, "/api/admin2/" + p, { ref: "BRJ-X" }, { cookie: ADM }); ok(r.st === 410, `payments are off: admin ${p} -> 410`, r.st); }
  r = await call(F.commerce, "/api/account", undefined, { cookie: S }); ok(r.st === 200 && !("payments" in r.j) && r.j.codes_only === true && !r.j.providers.length, "/api/account: no payment history, codes only", Object.keys(r.j)); }

// ---- the panel is the owner's only
const S1 = await signup("stud1@example.com"), S2 = await signup("stud2@example.com"), u1 = await uid("stud1@example.com"), u2 = await uid("stud2@example.com");
for (const [p, b] of [["codes"], ["tries"], ["codes", { section: 1, count: 1 }], ["codes/find", { code: "x" }], ["codes/note", { id: "a", note: "x" }], ["codes/revoke", { id: "a" }]]) {
  const a = await call(F.admin2, "/api/admin2/" + p, b), s = await call(F.admin2, "/api/admin2/" + p, b, { cookie: S1 }); ok(a.st === 401 && s.st === 403, `panel ${b ? "POST" : "GET"} ${p}: signed out 401, a student 403`, [a.st, s.st]); }
{ const r = await call(F.admin2, "/api/admin2/codes", { section: 1, count: 1 }, { cookie: ADM, origin: "https://evil.example" }); ok(r.st === 405 || r.st === 403, "panel: a request from another site is refused", r.st); }

// ---- make codes
let r = await make({ section: 1, count: 1, days: null, note: "  علي\u0000 حسن  " }); const A = r.j.codes[0];
ok(r.st === 200 && r.j.codes.length === 1 && /^BRJS-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(A.code) && /^[0-9a-f]{12}$/.test(A.id), "one code for ever, with the student's name", r.j);
let w = await row(A.id); ok(w.status === "unused" && w.note === "علي حسن" && w.days === null && w.sections.join() === "1" && !w.student, "the list: unused, its note, for ever, section 1", w);
r = await make({ sections: [1, 2, 3], count: 25, days: 30, use_by: new Date(Date.now() + 5 * DAY).toISOString().slice(0, 10) }); const BATCH = r.j.codes;
ok(r.st === 200 && new Set(BATCH.map((c) => c.code)).size === 25 && (await row(BATCH[24].id)).sections.join() === "1,2,3" && (await row(BATCH[24].id)).days === 30, "a batch of 25 different codes, all sections, 30 days");
for (const [b, e] of [[{ section: 1, count: 0 }, "count"], [{ section: 1, count: 501 }, "count"], [{ section: 1, count: 1.5 }, "count"], [{ section: 1, count: 1, days: 0 }, "days"], [{ section: 1, count: 1, days: 9999 }, "days"], [{ section: 9, count: 1 }, "section"], [{ sections: [], count: 1 }, "section"], [{ section: 1, count: 1, use_by: "2020-01-01" }, "date"], [{ section: 1, count: 1, use_by: "x" }, "date"]]) {
  r = await make(b); ok(r.st === 400 && r.j.error === e, `make: ${JSON.stringify(b)} -> 400 ${e}`, r.j); }
const allText = () => JSON.stringify([...cm.m.entries()]) + JSON.stringify([...US.m.entries()]);
ok(![A, ...BATCH].some((c) => allText().includes(c.code) || allText().includes(C.normCode(c.code))), "the stores hold no code text, only its hash");
r = await call(F.admin2, "/api/admin2/codes", undefined, { cookie: ADM }); ok(!/BRJS/.test(r.t) && r.j.total === 26, "the list never shows a code's text");

// ---- a student: signed out, wrong code, right code, then the content opens
r = await redeem(A.code); ok(r.st === 401 && (await row(A.id)).status === "unused", "signed out -> 401, and the code stays unused");
r = await redeem(A.code, S1, { origin: "https://evil.example" }); ok(r.st === 403, "a request from another site is refused", r.st);
r = await lesson(); ok(r.st === 401 && !r.t.includes(TEXT), "a lesson signed out -> 401, no text");
r = await lesson(S1); ok(r.st === 402 && !r.t.includes(TEXT) && r.cc === "private, no-store", "a lesson without the section -> 402, no text (even the first of its unit)");
r = await call(F.content, "/api/part/1/wing", undefined, { cookie: S1 }); ok(r.st === 402 && !r.t.includes(CARD), "a part card without the section -> 402, no text");
r = await call(F.content, "/api/cockpit/1", undefined, { cookie: S1 }); ok(r.st === 402 && !r.t.includes(TEXT), "the cockpit's texts without the section -> 402");
r = await call(F.content, "/api/legacy/lesson/itf/0", undefined, { cookie: S1 }); ok(r.st === 402 && !r.t.includes(LIB), "the first library lesson of a book without the section -> 402");
r = await call(F.ask, "/api/ask", { prompt: "x" }, { cookie: S1 }); ok(r.st === 402, "Meyslon's server without a section -> 402", r.st);
r = await redeem("BRJS-AAAA-BBBB-CCCC", S1); ok(r.st === 400 && r.j.error === "invalid" && !("left" in r.j), "a wrong code -> invalid", r.j);
r = await redeem("BRJS-12", S1); ok(r.st === 400 && r.j.error === "invalid", "a short code -> invalid");
r = await redeem("  " + A.code.toLowerCase().replace(/-/g, " ") + " ", S1);
ok(r.st === 200 && r.j.ok && r.j.forever === true && r.j.section_id === 1 && r.j.sections.join() === "1" && !("tag" in r.j), "the right code, typed in small letters with spaces -> open for ever", r.j);
r = await lesson(S1); ok(r.st === 200 && r.t.includes(TEXT) && r.cc === "private, no-store", "after the code: the lesson's text comes, private, no-store");
r = await call(F.content, "/api/part/1/wing", undefined, { cookie: S1 }); ok(r.st === 200 && r.t.includes(CARD), "...and the part card");
r = await call(F.content, "/api/legacy/lesson/itf/0", undefined, { cookie: S1 }); ok(r.st === 200 && r.t.includes(LIB) && r.cc === "private, no-store", "...and the library's lessons (the owner's decision, 2026-12-23)");
r = await call(F.account, "/api/auth/me", undefined, { cookie: S1 }); ok(r.j.user.ent["1"].live && r.j.user.ent["1"].forever && !r.j.user.ent["2"], "the account shows section 1 open for ever, and no other", r.j.user.ent);
w = await row(A.id); ok(w.status === "active" && w.student === "stud1@example.com" && w.redeemed_at && isFinite(Date.parse(w.redeemed_at)), "the list: active, by that student", w);
ok(await C.hasEntitlement(u1, 1, Date.now() + 300 * 365 * DAY), "for ever means for ever");
r = await redeem(A.code, S1); ok(r.st === 400 && r.j.error === "already_yours", "the same student again -> already_yours", r.j);
r = await redeem(A.code, S2); ok(r.st === 400 && r.j.error === "used" && (await lesson(S2)).st === 402, "another student with the same code -> used, and nothing opens", r.j);

// ---- revoked, before and after activation
await fresh(u1); await fresh(u2); let c = await code1({ note: "سارة" });
r = await call(F.admin2, "/api/admin2/codes/revoke", { id: c.id, reason: "ضاع" }, { cookie: ADM }); ok(r.st === 200 && r.j.code.status === "revoked" && !r.j.open.length, "revoke an unused code", r.j);
r = await redeem(c.code, S2); ok(r.st === 400 && r.j.error === "revoked" && (await lesson(S2)).st === 402, "a revoked code -> revoked, nothing opens", r.j);
c = await code1(); r = await redeem(c.code, S2); ok(r.st === 200 && (await lesson(S2)).st === 200, "student 2 activates a code");
r = await call(F.admin2, "/api/admin2/codes/revoke", { id: c.id }, { cookie: ADM }); ok(r.st === 200 && (await lesson(S2)).st === 402 && (await row(c.id)).status === "revoked", "revoking an active code closes the section at once");
r = await redeem(c.code, S2); ok(r.j.error === "revoked", "...and the student cannot activate it again", r.j);
r = await call(F.admin2, "/api/admin2/codes/revoke", { id: c.id }, { cookie: ADM }); ok(r.st === 200 && r.j.already === true, "revoking twice changes nothing");
{ await fresh(u2); const a = await code1({ days: 30 }), b = await code1({ days: 60 }); await redeem(a.code, S2); await redeem(b.code, S2);
  let e = (await C.entitlementsOf(u2))[1]; ok(e.live && !e.forever && Math.abs(Date.parse(e.expires_at) - (Date.now() + 90 * DAY)) < 5 * MIN, "two timed codes add up: 30 + 60 = 90 days", e);
  r = await call(F.admin2, "/api/admin2/codes/revoke", { id: a.id }, { cookie: ADM }); e = (await C.entitlementsOf(u2))[1]; ok(r.j.open.join() === "1" && e.live && Math.abs(Date.parse(e.expires_at) - (Date.now() + 60 * DAY)) < 5 * MIN, "revoking one leaves the other's 60 days, and the panel is told the section stays open", [r.j.open, e]);
  await call(F.admin2, "/api/admin2/codes/revoke", { id: b.id }, { cookie: ADM }); ok((await lesson(S2)).st === 402, "revoking the last one closes it"); }

// ---- expired: the last day to activate, and the end of a timed code
{ await fresh(u2); c = await code1({ use_by: new Date(Date.now() + DAY).toISOString().slice(0, 10) }); const k = [...cm.m.keys()].find((x) => x.startsWith("vch/" + c.id)), v = await cm.get(k);
  await cm.set(k, { ...v, expires_at: new Date(Date.now() - 1000).toISOString() }); r = await redeem(c.code, S2); ok(r.st === 400 && r.j.error === "expired" && (await row(c.id)).status === "expired" && (await lesson(S2)).st === 402, "after its last day a code -> expired", r.j);
  const t = await code1({ days: 30 }), later = Date.now() + 31 * DAY; await redeem(t.code, S2); ok((await lesson(S2)).st === 200 && !(await C.hasEntitlement(u2, 1, later)) && (await C.listVouchers(later)).codes.find((x) => x.id === t.id).status === "expired", "a 30-day code: open now, closed and shown as expired after 31 days");
  const f = await code1(); r = await redeem(f.code, S2); ok(r.j.forever === true, "a for-ever code after a timed one -> for ever", r.j);
  await fresh(u2); const x = await code1(); r = await redeem(x.code, S2); ok(r.st === 400 && r.j.error === "already_open" && (await row(x.id)).status === "unused", "a section already open for ever: the code is kept for another student", r.j); }

// ---- many at once: one code, two students; one student, two taps; revoke and activate at the same moment
{ const X = await signup("race1@example.com"), Y = await signup("race2@example.com"), ux = await uid("race1@example.com"), uy = await uid("race2@example.com"); let good = 0, open = 0;
  for (let i = 0; i < 20; i++) { await fresh(ux); await fresh(uy); c = await code1({ section: 2 }); const [a, b] = await Promise.all([redeem(c.code, X), redeem(c.code, Y)]);
    const won = [a, b].filter((q) => q.st === 200).length, lost = [a, b].filter((q) => q.j.error === "used").length; if (won === 1 && lost === 1) good++; await C.revoke(ux, 2, "t"); await C.revoke(uy, 2, "t"); await cm.del(`ent/${ux}/2`); await cm.del(`ent/${uy}/2`); }
  ok(good === 20, "one code, two students at the same moment: exactly one gets it (20 times)", good);
  await fresh(ux); c = await code1({ section: 2, days: 30 }); const two = await Promise.all([redeem(c.code, X), redeem(c.code, X)]); const e = (await C.entitlementsOf(ux))[2];
  ok(two.some((q) => q.st === 200) && Math.abs(Date.parse(e.expires_at) - (Date.now() + 30 * DAY)) < 5 * MIN, "two taps on the button: 30 days, not 60", [two.map((q) => q.st), e]);
  for (let i = 0; i < 30; i++) { await fresh(uy); await cm.del(`ent/${uy}/3`); c = await code1({ section: 3 }); await Promise.all([redeem(c.code, Y), call(F.admin2, "/api/admin2/codes/revoke", { id: c.id }, { cookie: ADM })]); if ((await C.hasEntitlement(uy, 3)) || (await row(c.id)).status !== "revoked") open++; }
  ok(open === 0, "revoked at the moment it is activated: the section never stays open (30 times)", open); }

// ---- a server that stops half-way: the student sends the code again and it finishes
{ const Z = await signup("half@example.com"), uz = await uid("half@example.com"); c = await code1({ sections: [1, 2] }); const set = cm.set; let left = 1;
  cm.set = async (k, ...a) => { if (k === `ent/${uz}/2` && left-- > 0) throw new Error("test: store down"); return set.call(cm, k, ...a); };
  const a = await redeem(c.code, Z); cm.set = set; const b = await redeem(c.code, Z), e = await C.entitlementsOf(uz);
  ok(a.st === 500 && b.st === 200 && e[1].live && e[2].live, "a code cut short after its first section is finished by a resend from the same student", [a.st, b.st, b.j]);
  const o = await redeem(c.code, S1); ok(o.j.error === "used", "...and by nobody else", o.j); }

// ---- guessing: 5 tries in 15 minutes, 20 a day, for the account wherever it comes from; even the right code waits
{ const G = await signup("guess@example.com"), ug = await uid("guess@example.com"); c = await code1(); const st = []; for (let i = 0; i < 7; i++) st.push(await redeem("BRJS-AAAA-AAAA-AAA" + "ABCDEFGH"[i], G));
  ok(st.map((x) => x.st).join() === "400,400,400,400,400,429,429" && st[2].j.left === 2 && st[4].j.left === 0 && st[5].j.error === "slow_down" && st[5].j.retry_min >= 14 && st[5].j.retry_min <= 15, "the 6th try in 15 minutes -> 429 with the minutes to wait, from any address", st.map((x) => x.j));
  r = await redeem(c.code, G); ok(r.st === 429 && (await row(c.id)).status === "unused", "the right code waits too, and stays unused");
  const T = await signup("burst@example.com"), ut = await uid("burst@example.com"), many = await Promise.all(Array.from({ length: 25 }, (_, i) => redeem("BRJS-BBBB-BBBB-BB" + "ABCDEFGHJKLMNPQRSTUVWXYZ2"[i] + "A", T)));
  ok(many.filter((x) => x.st === 400).length <= 5, "25 tries at the same moment: at most 5 are looked at", many.map((x) => x.st).join());
  let t = Date.now(), day = 0; await fresh(ut); for (let i = 0; i < 60; i++) { if ((await C.takeTry(ut, t)).ok) day++; t += 4 * MIN; } ok(day === 20, "one try every 4 minutes: 20 in the day", day);
  ok((await C.takeTry(ut, Date.now() + 26 * 60 * MIN)).ok, "the next day it opens again");
  const ip = "10.9.9.9", X = []; for (let i = 0; i < 6; i++) X.push(await signup(`ip${i}@example.com`)); let k = 0; for (const ck of X) for (let i = 0; i < 4; i++) if ((await redeem("BRJS-CCCC-CCCC-CCC" + "ABCD"[i], ck, { ip })).st === 400) k++;
  ok(k === 20, "one address with many accounts: 20 tries in 15 minutes", k); }

// ---- the log of the tries, the panel's search and note, the audit
{ r = await call(F.admin2, "/api/admin2/tries", undefined, { cookie: ADM }); const L = r.j.tries, res = new Set(L.map((x) => x.result));
  ok(["ok", "invalid", "used", "revoked", "expired", "already_yours", "already_open", "slow_down"].every((x) => res.has(x)) && L.every((x) => x.at && x.email) && L[0].at >= L[L.length - 1].at, "the log has every kind of result, who and when, newest first", [...res]);
  ok(L.find((x) => x.result === "ok" && x.email === "stud1@example.com").code === A.id.slice(0, 8), "a try names the code by the start of its id, as the list does");
  ok(!/BRJS/.test(r.t) && !/10\.\d+\.\d+\.\d+/.test(r.t) && !L.some((x) => x.result === "invalid" && x.code), "the log holds no code text and no address");
  r = await call(F.admin2, "/api/admin2/codes/find", { code: " " + A.code.toLowerCase() }, { cookie: ADM }); ok(r.st === 200 && r.j.code.id === A.id, "the owner pastes a code and finds its row"); r = await call(F.admin2, "/api/admin2/codes/find", { code: "BRJS-ZZZZ-ZZZZ-ZZZZ" }, { cookie: ADM }); ok(r.st === 404, "an unknown code is not found");
  r = await call(F.admin2, "/api/admin2/codes/note", { id: A.id, note: "علي حسن، شعبة ب".repeat(12) }, { cookie: ADM }); ok(r.st === 200 && r.j.code.note.length === C.NOTE_MAX && r.j.code.status === "active", "the note can be changed later (cut at its limit)", r.j.code);
  for (const id of ["", "zz", "../../x", A.id.slice(0, 6), null]) { r = await call(F.admin2, "/api/admin2/codes/revoke", { id }, { cookie: ADM }); ok(r.st === 404, `revoke with the id ${JSON.stringify(id)} -> 404`, r.st); }
  const au = (await call(F.admin2, "/api/admin2/audit", undefined, { cookie: ADM })); ok(["codes_make", "codes_revoke", "codes_note"].every((x) => au.j.audit.some((y) => y.action === x)) && !/BRJS/.test(au.t), "making, revoking and naming are in the admin log, without code text");
  await cm.set("att/2020-01-01T00:00:00.000Z-aaaaaaaa", { at: "2020-01-01T00:00:00.000Z", result: "invalid" }); const before = (await cm.list("att/")).length; await daily(); ok((await cm.list("att/")).length === before - 1, "the daily job forgets tries older than 90 days, and only those"); }

// ---- the subscribers of before need a code now (the owner's answer), and a code or a gift of the owner's still counts
{ const O = await signup("oldpaid@example.com"), uo = await uid("oldpaid@example.com"), iso = (d) => new Date(Date.now() + d * DAY).toISOString();
  await cm.set(`ent/${uo}/1`, { user_id: uo, section_id: 1, starts_at: iso(-10), expires_at: iso(300), status: "active", source: "zaincash", applied: ["pay:BRJ-1"], updated_at: iso(-10) });
  const rec = await US.get("u/" + uo); await US.set("u/" + uo, { ...rec, paidUntil: Date.now() + 200 * DAY });
  r = await lesson(O); ok(r.st === 402 && !r.t.includes(TEXT), "a yearly subscription bought before -> 402"); r = await call(F.content, "/api/legacy/lesson/itf/0", undefined, { cookie: O }); ok(r.st === 402, "a monthly subscription bought before -> 402 on the library too");
  r = await call(F.account, "/api/auth/me", undefined, { cookie: O }); ok(!r.j.user.active && !r.j.user.paidUntil && !Object.values(r.j.user.ent).some((e) => e.live), "...and the account says nothing is open", r.j.user);
  ok((await cm.get(`ent/${uo}/1`)).source === "zaincash" && (await US.get("u/" + uo)).paidUntil > Date.now(), "...but its record is kept, not deleted");
  c = await code1({ days: 30 }); await redeem(c.code, O); const e = (await C.entitlementsOf(uo))[1]; ok(e.live && Math.abs(Date.parse(e.expires_at) - (Date.now() + 30 * DAY)) < 5 * MIN, "a code for them counts from today, not after the old subscription", e);
  await call(F.admin2, "/api/admin2/codes/revoke", { id: c.id }, { cookie: ADM }); ok((await lesson(O)).st === 402, "...and revoking it does not bring the old subscription back");
  const V = await signup("oldcode@example.com"), uv = await uid("oldcode@example.com"); await cm.set(`ent/${uv}/1`, { user_id: uv, section_id: 1, starts_at: iso(-10), expires_at: iso(100), status: "active", source: "voucher", applied: ["vch:0123456789abcdef"], updated_at: iso(-10) });
  ok((await lesson(V)).st === 200, "a code activated before today still counts");
  r = await call(F.admin2, "/api/admin2/grant", { email: "stud2@example.com", section: 3, days: null }, { cookie: ADM }); ok(r.st === 200 && r.j.ent["3"].forever, "the owner can open a section without a code, for ever", r.j); }

// ---- the security review of the codes (2026-12-23), each finding held by a check
{ const login = async (email) => call(F.account, "/api/auth/login", { email, password: "correct-horse-1" }), near = (iso, d) => Math.abs(Date.parse(iso) - (Date.now() + d * DAY)) < 5 * MIN, revoke = (id) => call(F.admin2, "/api/admin2/codes/revoke", { id }, { cookie: ADM });
  const mk = async (email) => { const ck = await signup(email); return [ck, await uid(email)]; };
  // 1. every answer that signs a student in names the open sections
  { const e = "again@example.com", [ck] = await mk(e); c = await code1(); await redeem(c.code, ck); r = await login(e); ok(r.st === 200 && r.j.user.ent?.["1"]?.live && r.j.user.id, "signing in again answers with the open sections", r.j.user);
    r = await call(F.admin2, "/api/admin2/user?email=" + e, undefined, { cookie: ADM }); const q = await call(F.account, "/api/admin/find", { email: e }, { cookie: ADM }); ok(q.st === 200 && q.j.user.ent["1"].live, "...and the owner's search in the app shows them", q.j); }
  // 2. a revoke that is cut short: the panel says revoked, and the section closes at the next look, the daily job, or a second revoke
  for (const how of ["the panel's list", "the daily job", "a second revoke"]) { const [ck, id] = await mk(`cut${how.length}@example.com`); c = await code1(); await redeem(c.code, ck); const set = cm.set;
    cm.set = async (k, ...x) => { if (k === `ent/${id}/1`) throw new Error("test: store down"); return set.call(cm, k, ...x); }; const a = await revoke(c.id); cm.set = set;
    const open = (await lesson(ck)).st; if (how === "the panel's list") await list(); else if (how === "the daily job") await daily(); else await revoke(c.id);
    ok(a.st === 500 && open === 200 && (await lesson(ck)).st === 402 && (await row(c.id)).status === "revoked", `a revoke cut short is finished by ${how}`, [a.st, open]); }
  { // the other order: the activation dies after its grant, and the revoke came in between
    const [ck, id] = await mk("cutgrant@example.com"); c = await code1(); const set = cm.set, key = [...cm.m.keys()].find((x) => x.startsWith("vch/" + c.id)); let on = true;
    cm.set = async (k, ...x) => { if (on && k === `ent/${id}/1`) { on = false; await revoke(c.id); const w = await set.call(cm, k, ...x); cm.getMeta2 = cm.getMeta; cm.getMeta = async (q, ...y) => { if (q === key) throw new Error("test: store down"); return cm.getMeta2(q, ...y); }; return w; } return set.call(cm, k, ...x); };
    const a = await redeem(c.code, ck); cm.set = set; cm.getMeta = cm.getMeta2; delete cm.getMeta2; const open = (await lesson(ck)).st, b = await redeem(c.code, ck);
    ok(a.st === 500 && open === 200 && b.j.error === "revoked" && (await lesson(ck)).st === 402, "an activation cut short and revoked meanwhile closes when the student sends it again", [a.st, open, b.j]); }
  // 3. records from before this change
  { const iso = (d) => new Date(Date.now() + d * DAY).toISOString(), plant = (id, x) => cm.set(`ent/${id}/1`, { user_id: id, section_id: 1, starts_at: iso(-10), expires_at: iso(100), status: "active", updated_at: iso(-10), ...x });
    const [a, ia] = await mk("mixed1@example.com"); await plant(ia, { source: "migration", applied: ["seed:0123456789abcdef:1"] }); ok((await lesson(a)).st === 200, "a prepaid code, then a month paid after it: the code still counts");
    const [b, ib] = await mk("mixed2@example.com"); await plant(ib, { source: "voucher", applied: ["vch:aaaaaaaaaaaaaaaa", "vch:bbbbbbbbbbbbbbbb"] }); await C.dropGrant(ib, 1, "vch:aaaaaaaaaaaaaaaa", "t"); const mid = (await lesson(b)).st; await C.dropGrant(ib, 1, "vch:bbbbbbbbbbbbbbbb", "t");
    ok(mid === 200 && (await lesson(b)).st === 402, "two old codes on one section: it closes when both are revoked", mid); }
  // 4. revoking after the owner set an exact end
  { const e = "exact@example.com", [ck] = await mk(e); c = await code1(); await redeem(c.code, ck); await call(F.admin2, "/api/admin2/expiry", { email: e, section: 1, date: new Date(Date.now() + 200 * DAY).toISOString() }, { cookie: ADM });
    const w1 = await row(c.id), mid = (await lesson(ck)).st; r = await revoke(c.id); ok(mid === 200 && near(w1.until, 200) && !r.j.open.length && (await lesson(ck)).st === 402, "an exact end set by the owner: the list shows it, and revoking the code still closes the section", [mid, w1, r.j]); }
  // 5. the dates: one for each section in the answer, and the status in the list from what is open now
  { const e = "dates@example.com", [ck, id] = await mk(e); await redeem((await code1()).code, ck); c = await code1({ sections: [1, 2, 3], days: 30 }); r = await redeem(c.code, ck);
    ok(r.st === 200 && r.j.forever === false && C.isForever(r.j.expires_at[1]) && near(r.j.expires_at[2], 30) && near(r.j.expires_at[3], 30), "30 days for all sections, one of them open for ever already: each section with its own date", r.j);
    ok(near((await row(c.id)).until, 30) && (await C.listVouchers(Date.now() + 40 * DAY)).codes.find((x) => x.id === c.id).status === "expired", "...and on day 40 the list says the code is over");
    const [k2] = await mk("two@example.com"), a = await code1({ days: 30 }), b = await code1({ days: 60 }); await redeem(a.code, k2); await redeem(b.code, k2); const was = (await row(b.id)).until; await revoke(a.id); const now = await row(b.id);
    ok(near(was, 90) && near(now.until, 60) && now.status === "active" && (await C.listVouchers(Date.now() + 70 * DAY)).codes.find((x) => x.id === b.id).status === "expired", "the first of two codes revoked: the second one's end moves with it", [was, now]);
    await call(F.admin2, "/api/admin2/revoke", { email: "two@example.com", section: 1, reason: "t" }, { cookie: ADM }); ok((await row(b.id)).status === "revoked", "the owner closes the section by e-mail: its code is not shown as active");
    // 9. closing a section that was open for ever: it ended now, not in the year 9999
    r = await call(F.admin2, "/api/admin2/revoke", { email: e, section: 1, reason: "t" }, { cookie: ADM }); ok(!r.j.ent["1"].live && near(r.j.ent["1"].expires_at, 0) && !r.j.ent["1"].forever, "a for-ever section closed by e-mail: ended today", r.j.ent["1"]); }
  // 6. a batch when the store fails half-way: the codes that were kept are on the screen
  { const set = cm.set; let k = 0; cm.set = async (q, ...x) => { if (q.startsWith("vch/") && ++k === 60) throw new Error("test: store down"); return set.call(cm, q, ...x); }; const was = (await cm.list("vch/")).length;
    r = await make({ section: 1, count: 100 }); cm.set = set; const kept = (await cm.list("vch/")).length - was; ok(r.st === 200 && r.j.codes.length === kept && kept > 0 && kept < 100 && r.j.short === 100 - kept, "a batch cut short: every code that was kept is in the answer, with how many are missing", [r.st, kept, r.j.short]);
    cm.set = async () => { throw new Error("test: store down"); }; r = await make({ section: 1, count: 3 }); cm.set = set; ok(r.st === 500, "no code kept at all -> an error", r.st); r = await make({ section: 1, count: 500 }); ok(r.st === 200 && new Set(r.j.codes.map((x) => x.code)).size === 500 && r.j.short === 0, "500 codes at once"); }
  // 7. a whole class on one Wi-Fi: everybody signs up and activates; wrong codes from one address still stop at 20
  { const ip = "10.8.8.8", many = (await make({ section: 1, count: 30 })).j.codes; let good = 0; for (let i = 0; i < 30; i++) { const q = await call(F.account, "/api/auth/register", { email: `class${i}@example.com`, password: "correct-horse-1" }, { ip }); if (q.st !== 201) continue;
      if ((await redeem(many[i].code, "birjis_s=" + /^birjis_s=([^;]*)/.exec(q.sc)[1], { ip })).st === 200) good++; } ok(good === 30, "30 students on one address sign up and activate 30 codes", good); }
  // 8. the reminders: only while they are true, once for each section, with the days left today
  { const [ck, id] = await mk("remind@example.com"); c = await code1({ days: 30 }); await redeem(c.code, ck); await daily(Date.now() + MIN); await daily(Date.now() + 23 * DAY + MIN); const acc = async () => (await call(F.commerce, "/api/account", undefined, { cookie: ck })).j.notices; const a = await acc(), b = await C.noticesOf(id, Date.now() + 25 * DAY + MIN);
    ok(a.length === 1 && a[0].days_left === 30 && b.length === 1 && b[0].days_left === 5, "one reminder for a section, with the days left today", [a, b]);
    await redeem((await code1()).code, ck); ok((await acc()).length === 0, "...and none after a code opened it for ever"); }
}

// ---- the server without its secret says so, and nothing in the page's files holds a code or a price
{ const p = process.env.VOUCHER_PEPPER; process.env.VOUCHER_PEPPER = ""; r = await make({ section: 1, count: 1 }); const Q = await signup("nopepper@example.com"), q = await redeem("BRJS-AAAA-BBBB-CCCC", Q); process.env.VOUCHER_PEPPER = p;
  ok(r.st === 503 && r.j.error === "not_configured" && q.st === 503 && q.j.error === "not_configured", "without VOUCHER_PEPPER: no code is made, and a student's code is not called wrong", [r.st, q.st, q.j]);
  ok(acct.paymentsOn() === false, "payments are off here");
  const site = path.join(ROOT, "dist/site"); if (fs.existsSync(site)) { const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    const files = walk(site).filter((f) => /\.(html|js|css|json|webmanifest|xml|txt)$/.test(f)); let code = [], pay = [];
    for (const f of files) { const t = fs.readFileSync(f, "utf8"), rel = path.relative(site, f); for (const m of t.matchAll(/BRJS?-[A-Z0-9]{4,5}(?:-[A-Z0-9]{4,5}){2,3}/g)) if (!/^BRJS?(-X+)+$/.test(m[0])) code.push(rel);
      if (/\/account\/\?buy=|\/refund\/|\/api\/checkout|\/api\/pay\/|زين كاش|ZainCash|per year|"offers"|اشترك أو|للمشتركين|اشتراك سنوي/.test(t)) pay.push(rel + ": " + t.match(/.{0,30}(\/account\/\?buy=|\/refund\/|\/api\/checkout|\/api\/pay\/|زين كاش|ZainCash|per year|"offers"|اشترك أو|للمشتركين|اشتراك سنوي).{0,30}/s)[0]); }
    ok(!code.length, `no code in the site's ${files.length} files`, code); ok(!pay.length, "no price, payment or subscription left in the site's files", pay.slice(0, 8)); }
  else console.log("note: dist/site is not built, its files were not looked at"); }

console.log(fails ? `CODES FAILED: ${fails} of ${n}` : `codes OK (${n} checks)`); process.exit(fails ? 1 : 0);
