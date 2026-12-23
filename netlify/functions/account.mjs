// Accounts and the monthly subscription (prefix /api/auth, /api/pay, /api/admin).
// Needs in Netlify's environment variables: SESSION_SECRET (a long random string); optional ADMIN_EMAILS (comma list; an address is
// admin only when its account is linked to Google or its user id is in ADMIN_IDS — /api/auth/me shows the signed-in user's id),
// GOOGLE_CLIENT_ID (Google sign-in), and for ZainCash: ZAINCASH_MERCHANT_ID, ZAINCASH_SECRET, ZAINCASH_MSISDN,
// ZAINCASH_ENV ("test" or "production"), PRICE_IQD (the amount of one month in Iraqi dinars).
// Sign-in lasts a year on the device (HttpOnly cookie). A payment or an admin grant adds 30 days per month.
import crypto from "node:crypto";
import { migrateLegacy, entitlementsOf, bindDeploy, SECTION_IDS, priceOf, audit } from "../lib/commerce.mjs";
import { overLimit, noteFailure, env, paymentsOn, db, json, hashPassword, checkPassword, makeSession, cookieHeader, currentUser, sessionUser, updateUser, publicUser, isAdmin,
  grantMonths, normEmail, loginCanon, validEmail, newId, tooMany, sameOrigin, keyOk, getListed, DAY } from "../lib/acct.mjs";

export const config = {
  path: ["/api/auth/*", "/api/pay/*", "/api/admin/*"],
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

/* the student with the sections open now: every answer that signs somebody in says them too (security review: it did not, so a student whose
   code was already active met locked lessons until the page was opened again). Undefined when the store cannot be read: the page asks /me again */
const entOf = async (u) => { try { await migrateLegacy(u); return { ent: await entitlementsOf(u.id) }; } catch { return {}; } };   /* a monthly subscriber is migrated once (netlify/lib/commerce.mjs); writes only the commerce store (L2) */
const signedIn = async (u, req, status = 200) => json(status, { user: { ...publicUser(u), id: u.id, ...(await entOf(u)) } }, { "set-cookie": cookieHeader(makeSession(u), req) });
async function body(req) { try { const b = await req.json(); return b && typeof b === "object" ? b : {}; } catch { return {}; } }
async function saveNew(store, u) { await store.set("u/" + u.id, u); await store.set("e/" + u.email, { id: u.id }); if (u.g) await store.set("g/" + u.g, { id: u.id }); }

/* ---- Google: the ID token from Google Identity Services, checked against Google's published keys ---- */
let jwks = { at: 0, keys: [] };
async function googleKeys() {
  if (Date.now() - jwks.at < 3600_000 && jwks.keys.length) return jwks.keys;
  const r = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  if (!r.ok) throw new Error("google keys " + r.status);
  jwks = { at: Date.now(), keys: (await r.json()).keys || [] };
  return jwks.keys;
}
export async function verifyGoogle(idToken, clientId, keys) {
  const [h, p, s] = String(idToken || "").split(".");
  if (!h || !p || !s) return null;
  const head = JSON.parse(Buffer.from(h, "base64url").toString()), pay = JSON.parse(Buffer.from(p, "base64url").toString());
  if (head.alg !== "RS256") return null;
  const jwk = (keys || (await googleKeys())).find((k) => k.kid === head.kid);
  if (!jwk) return null;
  const ok = crypto.verify("RSA-SHA256", Buffer.from(h + "." + p), crypto.createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(s, "base64url"));
  if (!ok) return null;
  if (!["accounts.google.com", "https://accounts.google.com"].includes(pay.iss) || pay.aud !== clientId || !(pay.exp * 1000 > Date.now())) return null;
  if (!pay.email || pay.email_verified !== true && pay.email_verified !== "true") return null;
  return { sub: String(pay.sub), email: normEmail(pay.email), name: String(pay.name || "").slice(0, 80) };
}

/* ---- ZainCash (the published merchant flow: HS256 token signed with the merchant secret -> init -> pay page -> signed redirect) ---- */
const hs256 = (payload, secret) => { const h = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url"), p = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${h}.${p}.${crypto.createHmac("sha256", secret).update(h + "." + p).digest("base64url")}`; };
export function readHs256(token, secret) {
  const [h, p, s] = String(token || "").split(".");
  if (!h || !p || !s || !secret) return null;
  const want = crypto.createHmac("sha256", secret).update(h + "." + p).digest("base64url");
  if (want.length !== s.length || !crypto.timingSafeEqual(Buffer.from(want), Buffer.from(s))) return null;
  try { return JSON.parse(Buffer.from(p, "base64url").toString()); } catch { return null; }
}
const zcHost = () => env("ZAINCASH_BASE") || (env("ZAINCASH_ENV") === "production" ? "https://api.zaincash.iq" : "https://test.zaincash.iq");
const zcReady = () => paymentsOn() && !!(env("ZAINCASH_MERCHANT_ID") && env("ZAINCASH_SECRET") && env("ZAINCASH_MSISDN") && +env("PRICE_IQD") >= 250);
/* v2 sections on sale (SALES_ENABLED / config/pricing.json): the legacy monthly plan is then closed — no new monthly payment and no
   admin months, because a month would become every section through the v2 migration (security review L4, requirements R082/R091) */
const v2Sales = () => SECTION_IDS.some((s) => priceOf(s).sales_enabled);

export default async function account(req, context) {
  const url = new URL(req.url), path = url.pathname.replace(/\/+$/, ""), ip = context?.ip || "";
  bindDeploy(context);
  if (!env("SESSION_SECRET")) return json(503, { error: "not_configured" });
  if (req.method !== "GET" && !sameOrigin(req)) return json(403, { error: "origin" });
  const store = await db();

  if (path === "/api/auth/me") {
    const su = await sessionUser(req), u = su?.u;
    const cfg = { google: env("GOOGLE_CLIENT_ID"), pay: zcReady() && !v2Sales() ? "zaincash" : "", priceIqd: +env("PRICE_IQD") || 0, v2sales: v2Sales(), codes: !paymentsOn() };
    if (!u) return json(200, { user: null, config: cfg });
    let changed = false; const ent = await entOf(u);   /* v2: the sections this user owns (server-side entitlements) */
    if (Date.now() - (u.last || 0) > DAY) { u.last = Date.now(); changed = true; }   /* "last seen" to the day: most page loads write nothing */
    /* written only if nothing changed the record since it was read (M2: an older copy must never undo a password change or a sign-out
       everywhere); on a conflict the newer record wins and this small update is simply skipped */
    if (changed) { try { await store.set("u/" + u.id, u, { onlyIfMatch: su.etag }); } catch {} }
    return json(200, { user: { ...publicUser(u), id: u.id, ...ent }, config: cfg }, { "set-cookie": cookieHeader(makeSession(u), req) });   /* sliding: another year */
  }
  if (path === "/api/auth/register" && req.method === "POST") {
    if (tooMany("reg:" + ip, 40, 3600_000))   /* a whole class signs up on one Wi-Fi: every lesson needs an account now */
      return json(429, { error: "rate_limited" });
    const b = await body(req), email = normEmail(b.email), pw = String(b.password || "");
    if (!validEmail(email)) return json(400, { error: "bad_email" });
    if (pw.length < 8 || pw.length > 200) return json(400, { error: "weak_password" });
    if (await store.get("e/" + email)) return json(409, { error: "email_taken" });
    const u = { id: newId(), email, name: String(b.name || "").trim().slice(0, 80), pw: hashPassword(pw), sv: 0, paidUntil: 0, created: Date.now(), last: Date.now() };
    await saveNew(store, u);
    return signedIn(u, req, 201);
  }
  if (path === "/api/auth/login" && req.method === "POST") {
    const b = await body(req), email = normEmail(b.email), canon = loginCanon(email);
    /* wrong passwords are counted per address + e-mail (8 in 15 minutes), so someone elsewhere cannot lock a student out of
       password sign-in (security review L6); a much higher cap per e-mail still slows guessing spread over many addresses. The e-mail is
       counted in its canonical form (acct.mjs loginCanon): every percent spelling of one address shares its counters */
    const W = 15 * 60_000, fIpE = "loginf:" + ip + "|" + canon, fE = "loginf:" + canon;
    if (tooMany("login:" + ip, 20, W) || overLimit(fIpE, 8, W) || overLimit(fE, 100, W)) return json(429, { error: "rate_limited" });
    /* an e-mail that cannot be a storage key (../, %2e, \, ?, #, a control character) matches no account: the normal wrong_login, counted,
       with no Blobs request (it would resolve to another key: an alias of a real account, or a key outside e/) */
    const ek = "e/" + email, ref = keyOk(ek) && (await store.get(ek));
    /* and once an account is found, per account too (the same cap as per e-mail): any other spelling that reaches it counts here as well */
    const fU = ref?.id ? "loginfu:" + ref.id : "";
    if (fU && overLimit(fU, 100, W)) return json(429, { error: "rate_limited" });
    const cur = ref && (await store.getMeta("u/" + ref.id)), u = cur?.data;
    if (!u || !u.pw || !checkPassword(String(b.password || ""), u.pw)) { noteFailure(fIpE, W); noteFailure(fE, W); if (fU) noteFailure(fU, W); return json(401, { error: "wrong_login" }); }
    u.last = Date.now(); await store.set("u/" + u.id, u, { onlyIfMatch: cur.etag });   /* skipped if the record changed meanwhile (M2) */
    return signedIn(u, req);
  }
  if (path === "/api/auth/google" && req.method === "POST") {
    const cid = env("GOOGLE_CLIENT_ID"); if (!cid) return json(503, { error: "google_off" });
    if (tooMany("g:" + ip, 20, 15 * 60_000)) return json(429, { error: "rate_limited" });
    let g = null; try { g = await verifyGoogle((await body(req)).credential, cid, globalThis.__BIRJIS_TEST_GOOGLE_KEYS); } catch { return json(502, { error: "google_unreachable" }); }
    if (!g || !keyOk("g/" + g.sub)) return json(401, { error: "google_invalid" });   /* Google's sub is digits; anything else could not be a key */
    let ref = (await store.get("g/" + g.sub)) || (keyOk("e/" + g.email) ? await store.get("e/" + g.email) : null), u = ref && (await store.get("u/" + ref.id));
    /* first Google link into an account made with a password: Google proved the e-mail, the password did not (anyone could have
       registered this address first). Drop the password and sign out every session; the account's data stays (security review M1). */
    if (u) { let linked = false;
      u = await updateUser(u.id, (x) => { linked = false; if (!x.g) { x.g = g.sub; linked = true; if (x.pw) { delete x.pw; x.sv = (x.sv || 0) + 1; } }
        if (!x.name && g.name) x.name = g.name; x.last = Date.now(); });
      if (!u) return json(401, { error: "google_invalid" });
      if (linked) await store.set("g/" + g.sub, { id: u.id }); }
    else { if (!validEmail(g.email)) return json(400, { error: "bad_email" });   /* a new account's e-mail becomes the key e/<email>, as in register */
      u = { id: newId(), email: g.email, name: g.name, g: g.sub, sv: 0, paidUntil: 0, created: Date.now(), last: Date.now() }; await saveNew(store, u); }
    return signedIn(u, req);
  }
  if (path === "/api/auth/logout" && req.method === "POST") {
    const u = await currentUser(req);
    if (u && (await body(req)).everywhere) await updateUser(u.id, (x) => { x.sv = (x.sv || 0) + 1; });
    return json(200, { user: null }, { "set-cookie": cookieHeader("", req) });
  }
  if (path === "/api/auth/history") {
    const u = await currentUser(req); if (!u) return json(401, { error: "signed_out" });
    return json(200, { log: (u.log || []).slice(-24).map((h) => ({ t: h.t, m: h.m, how: /^zaincash/.test(h.why || "") ? "zaincash" : "admin" })) });
  }
  if (path === "/api/auth/password" && req.method === "POST") {
    const u = await currentUser(req); if (!u) return json(401, { error: "signed_out" });
    const b = await body(req), pw = String(b.password || "");
    if (u.pw && !checkPassword(String(b.old || ""), u.pw)) return json(401, { error: "wrong_login" });
    if (pw.length < 8 || pw.length > 200) return json(400, { error: "weak_password" });
    const hash = hashPassword(pw); let why = "";
    const saved = await updateUser(u.id, (x) => {   /* checked again on the fresh record: still this session, still the same old password */
      if ((x.sv || 0) !== (u.sv || 0)) { why = "signed_out"; return false; }
      if (x.pw && x.pw !== u.pw && !checkPassword(String(b.old || ""), x.pw)) { why = "wrong_login"; return false; }
      x.pw = hash; x.sv = (x.sv || 0) + 1; });
    if (!saved) return json(401, { error: why || "signed_out" });
    return signedIn(saved, req);
  }

  /* ---- paying for a month with ZainCash ---- */
  if (path === "/api/pay/zaincash/start" && req.method === "POST") {
    if (!paymentsOn()) return json(410, { error: "payments_off" });   /* access by activation codes: nothing starts a payment (config/access.json) */
    const u = await currentUser(req); if (!u) return json(401, { error: "signed_out" });
    if (v2Sales()) return json(410, { error: "v2_sections" });
    if (!zcReady()) return json(503, { error: "pay_off" });
    if (tooMany("pay:" + u.id, 6, 3600_000)) return json(429, { error: "rate_limited" });
    const orderId = "b" + Date.now().toString(36) + crypto.randomBytes(5).toString("hex"), amount = +env("PRICE_IQD"), now = Math.floor(Date.now() / 1000);
    const token = hs256({ amount, serviceType: "Birjis monthly subscription", msisdn: env("ZAINCASH_MSISDN"), orderId, redirectUrl: `${url.origin}/api/pay/zaincash/return`, iat: now, exp: now + 4 * 3600 }, env("ZAINCASH_SECRET"));
    let id = "";
    try {
      const r = await fetch(zcHost() + "/transaction/init", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, merchantId: env("ZAINCASH_MERCHANT_ID"), lang: (await body(req)).lang === "en" ? "en" : "ar" }) });
      id = String((await r.json().catch(() => ({}))).id || "");
    } catch { return json(502, { error: "pay_unreachable" }); }
    if (!id) return json(502, { error: "pay_refused" });
    await store.set("o/" + orderId, { u: u.id, amount, tx: id, created: Date.now(), status: "pending" });
    return json(200, { url: zcHost() + "/transaction/pay?id=" + encodeURIComponent(id) });
  }
  if (path === "/api/pay/zaincash/return" && req.method === "GET") {
    if (!paymentsOn()) return new Response(null, { status: 302, headers: { location: "/account/", "cache-control": "no-store" } });
    const back = (q) => new Response(null, { status: 302, headers: { location: "/?paid=" + q, "cache-control": "no-store" } });
    const p = readHs256(url.searchParams.get("token"), env("ZAINCASH_SECRET"));
    if (!p) return back("bad");
    /* an order started before v2 sales were switched on is still honoured (the student paid); new ones cannot start (above) */
    const orderId = String(p.orderId || p.orderid || ""), cur = orderId && keyOk("o/" + orderId) && (await store.getMeta("o/" + orderId)), o = cur?.data;
    if (!o) return back("bad");
    if (o.status === "paid") return back("1");   /* the same redirect opened twice: the month is added once */
    if (p.status !== "success") { o.status = "failed"; o.msg = String(p.msg || "").slice(0, 120); await store.set("o/" + orderId, o, { onlyIfMatch: cur.etag }); return back("0"); }
    const u = await store.get("u/" + o.u); if (!u) return back("bad");
    o.status = "paid"; o.paidAt = Date.now(); o.tx = String(p.id || o.tx);
    if (!(await store.set("o/" + orderId, o, { onlyIfMatch: cur.etag }))) return back((await store.get("o/" + orderId))?.status === "paid" ? "1" : "bad");   /* two returns at once: one month */
    await grantMonths(u.id, 1, "zaincash " + o.tx);
    return back("1");
  }

  /* ---- the owner's page: find a student, add months (cash, transfer, a gift), reset a password ---- */
  if (path.startsWith("/api/admin/")) {
    const me = await currentUser(req); if (!isAdmin(me)) return json(403, { error: "not_admin" });
    const b = req.method === "POST" ? await body(req) : {};
    const find = async (e) => { const k = "e/" + normEmail(e), ref = keyOk(k) && (await store.get(k)); return ref && (await store.get("u/" + ref.id)); };
    if (path === "/api/admin/users") {
      const keys = (await store.list("u/")).slice(0, 500), users = [];
      for (const k of keys) { const u = await getListed(store, k); if (u) users.push(publicUser(u)); }   /* one entry that cannot be read is skipped */
      users.sort((a, c) => c.paidUntil - a.paidUntil);
      await audit(me.email, "legacy_users", "all", { total: keys.length });   /* the legacy tools write to the admin2 audit log too (R091) */
      return json(200, { users: users.slice(0, 200), total: keys.length });
    }
    if (path === "/api/admin/grant" && !paymentsOn()) return json(410, { error: "payments_off" });   /* months open nothing now: codes, in /admin/ */
    if (path === "/api/admin/grant" && v2Sales()) return json(410, { error: "v2_sections" });   /* sections are granted in /admin/ (admin2) */
    const u = await find(b.email); if (!u) return json(404, { error: "no_user" });
    if (path === "/api/admin/grant") { const m = Math.round(+b.months); if (!(m >= -12 && m <= 24) || !m) return json(400, { error: "bad_months" });
      await audit(me.email, "legacy_grant", u.email, { months: m });
      if (m < 0) return json(200, { user: publicUser(await updateUser(u.id, (x) => { x.paidUntil = Math.max(0, (x.paidUntil || 0) + m * 30 * DAY); })) });
      return json(200, { user: publicUser(await grantMonths(u.id, m, "admin " + me.email)) }); }
    if (path === "/api/admin/reset") { const tmp = crypto.randomBytes(6).toString("base64url"), hash = hashPassword(tmp); await audit(me.email, "legacy_reset", u.email);
      return json(200, { user: { ...publicUser(await updateUser(u.id, (x) => { x.pw = hash; x.sv = (x.sv || 0) + 1; })), ...(await entOf(u)) }, password: tmp }); }
    if (path === "/api/admin/find") { await audit(me.email, "legacy_find", u.email); return json(200, { user: { ...publicUser(u), ...(await entOf(u)) }, log: (u.log || []).slice(-10) }); }
  }
  return json(404, { error: "not_found" });
}
