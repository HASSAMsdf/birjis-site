// Accounts and the subscription on the server (netlify/functions/account.mjs + ask.mjs), with an in-memory store,
// a fake ZainCash and a fake Anthropic API on localhost, and a Google ID token signed by a key made here. No network, no cost.
// usage: node tests/account_test.mjs
import http from "node:http";
process.env.PAYMENTS_ENABLED = "true";   // the site runs on codes only (config/access.json; tests/codes_test.mjs): this file keeps the switched-off payment code honest
import crypto from "node:crypto";
const { memStore } = await import("../netlify/lib/commerce.mjs");
const US = memStore(); globalThis.__BIRJIS_TEST_STORE = US;   // in memory, with ETags like Netlify Blobs (getWithMetadata + onlyIfMatch)
const CS = memStore(); globalThis.__BIRJIS_TEST_COMMERCE = CS;   // the commerce store (entitlements, Meyslon's daily counter)
let fails = 0, n = 0;
const ok = (c, what) => { n++; if (!c) { fails++; console.log("FAIL", what); } };
const SITE = "https://birjis3.netlify.app";

// fake ZainCash + fake Anthropic API
let zcLast = null;
const srv = http.createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
  const send = (st, o) => { res.writeHead(st, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/transaction/init") { zcLast = JSON.parse(b); return send(200, { id: "tx123" }); }
  if (req.url.startsWith("/v1/messages")) return send(200, { id: "m", type: "message", role: "assistant", model: "x", content: [{ type: "text", text: "جواب" }], stop_reason: "end_turn", stop_details: null, usage: { input_tokens: 1, output_tokens: 1 } });
  send(404, {}); }); });
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`;
process.env.ANTHROPIC_BASE_URL = base;

const { default: account, verifyGoogle, readHs256 } = await import("../netlify/functions/account.mjs");
const { default: ask } = await import("../netlify/functions/ask.mjs");
let jar = "";   // the browser's cookie
const call = async (fn, path, body, o = {}) => {
  const h = { "content-type": "application/json", origin: o.origin ?? SITE }; const c = o.cookie ?? jar; if (c) h.cookie = c;
  const r = await fn(new Request(SITE + path, { method: o.method || (body === undefined ? "GET" : "POST"), headers: h, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" }), { ip: o.ip || "10.1.1.1" });
  const sc = r.headers.get("set-cookie"); const j = r.headers.get("content-type")?.includes("json") ? await r.json() : null;
  return { st: r.status, j, sc, loc: r.headers.get("location") };
};
const keep = (r) => { if (r.sc) { const m = /^birjis_s=([^;]*)/.exec(r.sc); jar = m && m[1] ? "birjis_s=" + m[1] : ""; } return r; };

delete process.env.SESSION_SECRET;
let r = await call(account, "/api/auth/me"); ok(r.st === 503 && r.j.error === "not_configured", "no SESSION_SECRET -> not_configured");
process.env.SESSION_SECRET = crypto.randomBytes(32).toString("hex");
process.env.ADMIN_EMAILS = "owner@example.com";

r = await call(account, "/api/auth/me"); ok(r.st === 200 && r.j.user === null, "signed out: user null");
r = await call(account, "/api/auth/register", { email: "bad", password: "12345678" }); ok(r.st === 400 && r.j.error === "bad_email", "bad email");
r = await call(account, "/api/auth/register", { email: "s@example.com", password: "short" }); ok(r.st === 400 && r.j.error === "weak_password", "short password");
r = await call(account, "/api/auth/register", { email: "s@example.com", password: "12345678" }, { origin: "https://evil.example" }); ok(r.st === 403, "other site cannot register");
r = keep(await call(account, "/api/auth/register", { email: " S@Example.com ", password: "correct horse", name: "سارة" }));
ok(r.st === 201 && r.j.user.email === "s@example.com" && r.j.user.active === false, "register " + JSON.stringify(r.j));
ok(/HttpOnly/.test(r.sc) && /Secure/.test(r.sc) && /SameSite=Lax/.test(r.sc) && /Max-Age=31536000/.test(r.sc), "cookie: HttpOnly, Secure, a year " + r.sc);
const stored = [...US.m.entries()].find(([k]) => k.startsWith("u/"))[1].v;
ok(/^scrypt\$/.test(stored.pw) && !JSON.stringify(stored).includes("correct horse"), "password stored hashed only");
r = await call(account, "/api/auth/register", { email: "s@example.com", password: "another one" }); ok(r.st === 409, "email taken");
r = keep(await call(account, "/api/auth/me")); ok(r.j.user && r.j.user.email === "s@example.com" && /Max-Age=31536000/.test(r.sc), "me with the cookie, renewed for a year");
{ let writes = 0; const set0 = US.set; US.set = async (k, v, c) => { if (k.startsWith("u/")) writes++; return set0(k, v, c); };
  r = await call(account, "/api/auth/me"); US.set = set0; ok(r.j.user && writes === 0, "M2: /api/auth/me writes the user record only when something changed (" + writes + " writes)"); }
const tampered = jar.replace(/.$/, (c) => (c === "A" ? "B" : "A"));
r = await call(account, "/api/auth/me", undefined, { cookie: tampered }); ok(r.j.user === null, "tampered cookie refused");
// L5: a correctly signed session token older than 400 days is refused on the server (a copied cookie does not live for ever)
{ const su = await US.get("u/" + (await US.get("e/s@example.com")).id), tok = (t) => { const d = Buffer.from(JSON.stringify({ u: su.id, v: su.sv || 0, t })).toString("base64url");
    return "birjis_s=" + d + "." + crypto.createHmac("sha256", process.env.SESSION_SECRET).update(d).digest("base64url"); };
  r = await call(account, "/api/auth/me", undefined, { cookie: tok(Date.now() - 401 * 864e5) }); ok(r.j.user === null, "L5: a session token older than 400 days is refused");
  r = await call(account, "/api/auth/me", undefined, { cookie: tok(Date.now() - 399 * 864e5) }); ok(r.j.user?.email === "s@example.com", "L5: a 399-day-old token still works (and /me renews it)"); }

r = keep(await call(account, "/api/auth/logout", {})); ok(r.st === 200 && jar === "", "logout clears the cookie");
r = await call(account, "/api/auth/login", { email: "s@example.com", password: "wrong pass" }); ok(r.st === 401 && r.j.error === "wrong_login", "wrong password");
r = keep(await call(account, "/api/auth/login", { email: "S@example.com", password: "correct horse" })); ok(r.st === 200 && !!jar, "login");
const before = jar;
r = keep(await call(account, "/api/auth/logout", { everywhere: true }));
r = await call(account, "/api/auth/me", undefined, { cookie: before }); ok(r.j.user === null, "signed out everywhere: old cookie no longer works");
// L6: wrong passwords are counted per address + e-mail: guessing from one address stops, but nobody elsewhere can lock the student out
let st = 0; for (let i = 0; i < 9; i++) st = (await call(account, "/api/auth/login", { email: "s@example.com", password: "nope nope" }, { ip: "10.9.9.9" })).st;
ok(st === 429, "too many wrong passwords from one address for one email -> 429");
r = await call(account, "/api/auth/login", { email: "s@example.com", password: "correct horse" }, { ip: "10.9.9.9" }); ok(r.st === 429, "L6: that address stays blocked for this email, even with the right password");
{ const sts = []; for (let i = 0; i < 9; i++) sts.push((await call(account, "/api/auth/login", { email: "s@example.com", password: "nope nope" }, { ip: "10.9.8." + i })).st);
  ok(sts.every((x) => x === 401), "L6: wrong passwords spread over other addresses are refused one by one, not locked " + sts); }
r = await call(account, "/api/auth/login", { email: "s@example.com", password: "correct horse" }, { ip: "10.9.7.1" }); ok(r.st === 200, "L6: the student signs in from their own address while someone else fails on theirs");

// ask.mjs: Meyslon on the server answers subscribers only
process.env.ANTHROPIC_API_KEY = "test-key";
jar = ""; r = await call(ask, "/api/ask", { prompt: "سؤال" }); ok(r.st === 402 && r.j.error === "subscribers_only", "server AI: signed out -> 402");

// admin grants a month
r = keep(await call(account, "/api/auth/register", { email: "owner@example.com", password: "owner password" }));
ok(r.j.user.admin === false, "an ADMIN_EMAILS address registered with a password is not admin yet (e-mail not verified)");
r = await call(account, "/api/admin/users"); ok(r.st === 403, "...and the admin routes refuse it");
r = await call(account, "/api/auth/me"); ok(typeof r.j.user.id === "string" && r.j.user.id.length > 8, "the account page can show the user's own id (for ADMIN_IDS)");
process.env.ADMIN_IDS = "someone-else, " + r.j.user.id;
r = await call(account, "/api/auth/me"); ok(r.j.user.admin === true, "owner is admin once the account id is in ADMIN_IDS");
const owner = jar;
r = await call(account, "/api/admin/grant", { email: "s@example.com", months: 1 }); ok(r.st === 200 && r.j.user.active && Math.abs(r.j.user.paidUntil - Date.now() - 30 * 864e5) < 60e3, "admin adds 30 days");
r = await call(account, "/api/admin/grant", { email: "s@example.com", months: 1 }); ok(Math.abs(r.j.user.paidUntil - Date.now() - 60 * 864e5) < 60e3, "a second month adds on top");
r = await call(account, "/api/admin/grant", { email: "s@example.com", months: -1 }); ok(Math.abs(r.j.user.paidUntil - Date.now() - 30 * 864e5) < 60e3, "minus one month");
r = await call(account, "/api/admin/users"); ok(r.st === 200 && r.j.total === 2 && r.j.users[0].email === "s@example.com", "list of accounts");
r = await call(account, "/api/admin/reset", { email: "s@example.com" }); const tmp = r.j.password; ok(r.st === 200 && tmp && tmp.length >= 8, "temporary password");
jar = ""; r = keep(await call(account, "/api/auth/login", { email: "s@example.com", password: tmp }, { ip: "10.2.2.2" })); ok(r.st === 200 && r.j.user.active, "login with the temporary password, still subscribed");
r = await call(account, "/api/admin/grant", { email: "s@example.com", months: 1 }); ok(r.st === 403, "a student is not admin");
r = await call(ask, "/api/ask", { prompt: "سؤال" }); ok(r.st === 200 && r.j.text === "جواب", "server AI answers a subscriber " + JSON.stringify(r.j));
// M4: a daily cap per user, counted in the commerce store (ai/<uid>/<yyyy-mm-dd>), so it holds across function instances
process.env.AI_DAILY_LIMIT = "3"; const sts = [];
for (let i = 0; i < 3; i++) sts.push(await call(ask, "/api/ask", { prompt: "سؤال " + i }, { ip: "10.4.4." + i }));
const sid = (await US.get("e/s@example.com")).id, dayKey = `ai/${sid}/${new Date().toISOString().slice(0, 10)}`;
ok(sts[0].st === 200 && sts[1].st === 200 && sts[2].st === 429 && sts[2].j.error === "daily_limit", "M4: the 4th question of the day (limit 3) -> 429 daily_limit " + sts.map((x) => x.st));
ok((await CS.get(dayKey))?.n === 3, "M4: the day's counter is stored per user (" + dayKey.replace(sid, "<uid>") + ")");
delete process.env.AI_DAILY_LIMIT;
r = keep(await call(account, "/api/auth/password", { old: tmp, password: "new strong pw" })); ok(r.st === 200 && !!jar, "change password keeps this device signed in");

// Google sign-in with an ID token signed by our own key (stands in for Google's)
const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
globalThis.__BIRJIS_TEST_GOOGLE_KEYS = [{ ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" }];
process.env.GOOGLE_CLIENT_ID = "cid.apps.googleusercontent.com";
const gTok = (p) => { const h = Buffer.from(JSON.stringify({ alg: "RS256", kid: "k1", typ: "JWT" })).toString("base64url"), b = Buffer.from(JSON.stringify(p)).toString("base64url");
  return `${h}.${b}.${crypto.sign("RSA-SHA256", Buffer.from(h + "." + b), privateKey).toString("base64url")}`; };
const now = Math.floor(Date.now() / 1000), gp = { iss: "https://accounts.google.com", aud: process.env.GOOGLE_CLIENT_ID, sub: "g-777", email: "Ali@Gmail.com", email_verified: true, name: "علي", exp: now + 600, iat: now };
process.env.ADMIN_EMAILS = "owner@example.com, ali@gmail.com";
jar = ""; r = keep(await call(account, "/api/auth/google", { credential: gTok(gp) })); ok(r.st === 200 && r.j.user.email === "ali@gmail.com" && r.j.user.google, "Google sign-in creates the account");
ok(r.j.user.admin === true, "an ADMIN_EMAILS address proven by Google (email_verified) is admin without ADMIN_IDS");
r = await call(account, "/api/auth/google", { credential: gTok({ ...gp, aud: "someone-else" }) }); ok(r.st === 401, "Google token for another site refused");
r = await call(account, "/api/auth/google", { credential: gTok({ ...gp, exp: now - 10 }) }); ok(r.st === 401, "expired Google token refused");
r = await call(account, "/api/auth/google", { credential: gTok({ ...gp, email: "s@example.com", sub: "g-888" }) }); ok(r.st === 200 && r.j.user.email === "s@example.com" && r.j.user.active, "Google with an existing email signs into that account");
// M1: someone pre-registers a Gmail address with a password they know; the real owner later signs in with Google
jar = ""; r = keep(await call(account, "/api/auth/register", { email: "victim@gmail.com", password: "attacker pw 1" }, { ip: "10.5.5.5" })); const preReg = jar;
jar = ""; r = keep(await call(account, "/api/auth/google", { credential: gTok({ ...gp, sub: "g-999", email: "victim@gmail.com" }) })); const victim = jar;
ok(r.st === 200 && r.j.user.google && r.j.user.password === false, "M1: Google sign-in into a pre-registered address drops the unproven password");
r = await call(account, "/api/auth/me", undefined, { cookie: preReg }); ok(r.j.user === null, "M1: the pre-registered session is signed out");
r = await call(account, "/api/auth/login", { email: "victim@gmail.com", password: "attacker pw 1" }, { ip: "10.5.5.6" }); ok(r.st === 401, "M1: the pre-registered password no longer works");
r = keep(await call(account, "/api/auth/password", { password: "victim new pw" }, { cookie: victim })); ok(r.st === 200 && r.j.user.password === true, "M1: the owner sets a new password without an old one");
r = await call(account, "/api/auth/login", { email: "victim@gmail.com", password: "victim new pw" }, { ip: "10.5.5.7" }); ok(r.st === 200, "M1: ...and signs in with it");
r = keep(await call(account, "/api/auth/google", { credential: gTok({ ...gp, sub: "g-999", email: "victim@gmail.com" }) })); r = await call(account, "/api/auth/login", { email: "victim@gmail.com", password: "victim new pw" }, { ip: "10.5.5.8" });
ok(r.st === 200, "M1: a later Google sign-in keeps the password the owner set");

// ZainCash: start -> pay page -> signed redirect
jar = ""; r = keep(await call(account, "/api/auth/google", { credential: gTok({ ...gp, email: "s@example.com", sub: "g-888" }) }));   /* Google proved s@ (M1 dropped its password) */
r = await call(account, "/api/pay/zaincash/start", {}); ok(r.st === 503 && r.j.error === "pay_off", "payment off until configured");
Object.assign(process.env, { ZAINCASH_MERCHANT_ID: "m1", ZAINCASH_SECRET: "zc-secret", ZAINCASH_MSISDN: "9647800000000", PRICE_IQD: "1000", ZAINCASH_BASE: base });
r = await call(account, "/api/auth/me"); ok(r.j.config.pay === "zaincash" && r.j.config.priceIqd === 1000, "config tells the page that ZainCash is on");
r = await call(account, "/api/pay/zaincash/start", {}); ok(r.st === 200 && r.j.url === base + "/transaction/pay?id=tx123", "start returns the pay page " + JSON.stringify(r.j));
const sent = zcLast && readHs256(zcLast.token, "zc-secret");
ok(zcLast && zcLast.merchantId === "m1" && sent && sent.amount === 1000 && sent.msisdn === "9647800000000" && /\/api\/pay\/zaincash\/return$/.test(sent.redirectUrl) && sent.exp > sent.iat, "init token signed with the merchant secret " + JSON.stringify(sent));
const until0 = (await call(account, "/api/auth/me")).j.user.paidUntil;
const zTok = (p, secret = "zc-secret") => { const h = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url"), b = Buffer.from(JSON.stringify(p)).toString("base64url"); return `${h}.${b}.${crypto.createHmac("sha256", secret).update(h + "." + b).digest("base64url")}`; };
r = await call(account, "/api/pay/zaincash/return?token=" + zTok({ status: "success", orderid: sent.orderId, id: "tx123" }, "wrong-secret")); ok(r.st === 302 && r.loc === "/?paid=bad", "a forged redirect is refused");
r = await call(account, "/api/pay/zaincash/return?token=" + zTok({ status: "success", orderid: sent.orderId, id: "tx123" })); ok(r.st === 302 && r.loc === "/?paid=1", "paid redirect");
const until1 = (await call(account, "/api/auth/me")).j.user.paidUntil; ok(Math.abs(until1 - until0 - 30 * 864e5) < 60e3, "payment adds 30 days");
r = await call(account, "/api/pay/zaincash/return?token=" + zTok({ status: "success", orderid: sent.orderId, id: "tx123" })); const until2 = (await call(account, "/api/auth/me")).j.user.paidUntil;
ok(r.loc === "/?paid=1" && until2 === until1, "the same redirect twice adds the month once");
await call(account, "/api/pay/zaincash/start", {}); const s2 = readHs256(zcLast.token, "zc-secret");
r = await call(account, "/api/pay/zaincash/return?token=" + zTok({ status: "failed", orderId: s2.orderId, msg: "cancelled" })); ok(r.loc === "/?paid=0", "failed payment -> paid=0");
r = await call(account, "/api/auth/history"); ok(r.st === 200 && r.j.log.some((h) => h.how === "zaincash") && r.j.log.some((h) => h.how === "admin") && !JSON.stringify(r.j).includes("owner@"), "own history: ZainCash and admin months, no admin email " + JSON.stringify(r.j));
jar = ""; r = await call(account, "/api/auth/history"); ok(r.st === 401, "history needs sign-in");

// L4 + R082/R091: once v2 sections are on sale the legacy monthly plan is closed: no new monthly payment, no admin months (a month
// would become every section through the v2 migration); the legacy admin tools that stay write to the same audit log as admin2
jar = ""; r = keep(await call(account, "/api/auth/google", { credential: gTok({ ...gp, email: "s@example.com", sub: "g-888" }) }));
await call(account, "/api/pay/zaincash/start", {}); const s3 = readHs256(zcLast.token, "zc-secret"), until3 = (await call(account, "/api/auth/me")).j.user.paidUntil;   /* started before the switch */
Object.assign(process.env, { PRICE_IQD_1: "15000", SALES_ENABLED: "1" });
r = await call(account, "/api/pay/zaincash/start", {}); ok(r.st === 410 && r.j.error === "v2_sections", "L4: the legacy monthly ZainCash payment is closed when v2 sales are on " + r.st);
r = await call(account, "/api/auth/me"); ok(r.j.config.pay === "" && r.j.config.v2sales === true, "L4: the page is told not to show the monthly button " + JSON.stringify(r.j.config));
r = await call(account, "/api/admin/grant", { email: "s@example.com", months: 1 }, { cookie: owner }); ok(r.st === 410 && r.j.error === "v2_sections", "R082: legacy admin months are closed when v2 sales are on (sections are granted in /admin/)");
const audits = async () => (await Promise.all((await CS.list("audit/")).map((k) => CS.get(k)))).map((a) => a.action + ":" + a.target);
r = await call(account, "/api/admin/find", { email: "s@example.com" }, { cookie: owner }); ok(r.st === 200, "the legacy admin search still works");
r = await call(account, "/api/admin/reset", { email: "victim@gmail.com" }, { cookie: owner }); ok(r.st === 200 && r.j.password, "the legacy temporary password still works");
r = await call(account, "/api/admin/users", undefined, { cookie: owner }); const A9 = await audits();
ok(r.st === 200 && A9.includes("legacy_find:s@example.com") && A9.includes("legacy_reset:victim@gmail.com") && A9.some((a) => a.startsWith("legacy_users:")), "R091: legacy admin actions are in the admin audit log " + JSON.stringify(A9));
r = await call(account, "/api/pay/zaincash/return?token=" + zTok({ status: "success", orderid: s3.orderId, id: "tx124" })); ok(r.loc === "/?paid=1", "an order started before the switch is still honoured (the student paid)");
r = await call(account, "/api/pay/zaincash/return?token=" + zTok({ status: "success", orderid: s3.orderId, id: "tx124" })); const u3 = (await call(account, "/api/auth/me")).j.user.paidUntil;
ok(r.loc === "/?paid=1" && Math.abs(u3 - until3 - 30 * 864e5) < 60e3, "...and its month is added once");
delete process.env.SALES_ENABLED; delete process.env.PRICE_IQD_1;

srv.close();
console.log(fails ? `ACCOUNTS: ${fails} of ${n} checks failed` : `ACCOUNTS OK: ${n} checks`);
process.exit(fails ? 1 : 0);
