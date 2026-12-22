// Shared server code for accounts and subscriptions (used by netlify/functions/account.mjs and ask.mjs).
// Secrets live only in Netlify's environment variables: SESSION_SECRET (signs the login cookie), ZAINCASH_SECRET, ...
// Storage: Netlify Blobs store "birjis-accounts" (strong consistency). Keys:
//   u/<id>      the user {id,email,name,pw,g,sv,paidUntil,created,last,owner}   owner: true is written ONLY by redeemSeed (commerce.mjs)
//               for the one-time owner code; no route copies a request body into the record, each sets named fields
//   e/<email>   -> {id}          g/<googleSub> -> {id}          o/<orderId> -> a payment order
//   seed-owner/<sha256>  the owner code was redeemed {by: user id, at, batch, done} (onlyIfNew; this store is shared, so it is once ever;
//                        done: true once the flag and the audit entry are written: commerce.mjs redeemSeed)
//   audit-owner/<iso>-<h16>  the owner_claim entry of the admin log, here and not in a deploy's commerce store, so production's log
//                        shows a claim made on a preview (written once, onlyIfNew; commerce.mjs auditList merges it in)
// Every read-modify-write of u/<id> goes through updateUser(): read with its ETag, write onlyIfMatch, retry on conflict, so a
// concurrent change (a new password, "sign out everywhere", a month paid) is never overwritten by an older copy (security review M2).
// Tests replace the store with globalThis.__BIRJIS_TEST_STORE (commerce.mjs memStore(): the same methods, with ETags).
import crypto from "node:crypto";
import ACCESS from "../../config/access.json" with { type: "json" };

export const env = (k) => (globalThis.Netlify?.env?.get(k) ?? process.env[k] ?? "").trim();
export const DAY = 86_400_000;
/* the owner's decision (2026-12-22): access comes from an activation code; paying and subscribing are switched off (config/access.json).
   The payment code stays, and answers "payments_off" until this is true. While it is off, nothing that was ever paid opens anything:
   not the old monthly plan (isActive below), not its migration, not a section bought through a gateway (commerce.mjs isLive). */
export const paymentsOn = () => ACCESS.payments === true || env("PAYMENTS_ENABLED") === "true";
export const COOKIE = "birjis_s";
const YEAR_S = 365 * 24 * 3600;
export const SESSION_MAX_DAYS = 400;

/* Storage keys and path traversal (security review: path-traversal e-mail). @netlify/blobs 11.x builds the request URL as
   /<site>/<store>/<key> without encoding the key, and new URL() then resolves "." and ".." segments (also written %2e), reads "\" as "/",
   ends the path at "?" or "#" and drops tab, CR, LF and a trailing space. Such a key reads or writes ANOTHER key, or another store. Every
   store wrapper (db() here, cdb() and memStore() in commerce.mjs) refuses one before any request: safeKey() throws. A route that builds a
   key from request data checks keyOk() first and answers 400/401/404 instead. "/" stays allowed: keys are prefix/rest, and an older account's
   e-mail may contain one (only validEmail, for new accounts, refuses it). A list() prefix goes into the query string, encoded: not checked;
   the keys a list() returns are checked (listedKeys below). */
const UNSAFE_KEY = /(^|\/)\.{1,2}(\/|$)|[?#\\\x00-\x1f\x7f]|%(2e|2f|5c)| $/i;
export const keyOk = (k) => typeof k === "string" && k !== "" && !UNSAFE_KEY.test(k);
export function safeKey(k) {
  if (!keyOk(k)) throw new Error("unsafe storage key refused (a dot segment, ?, #, \\, %2e/%2f/%5c, a control character or a trailing space)");
  return k;
}
/* list() returns the keys a store holds, and an older deploy (production before this check, or an old deploy's permalink) could plant one
   that fails keyOk under a listed prefix (register with the e-mail x@y.zz/../../audit-owner/p%2e#.ab wrote audit-owner/p%2e). Every caller
   reads what it lists, and safeKey() would throw on that key and break the whole list for good: the admin log, /api/admin/users,
   /api/admin2/payments and the daily job. Every list wrapper (db() here, cdb() and memStore() in commerce.mjs) skips such keys and warns with
   their count only (no key in the log). */
export function listedKeys(keys, prefix = "") {
  const out = keys.filter(keyOk);
  if (out.length < keys.length) console.warn(`storage list ${String(prefix).split("/")[0]}/: skipped ${keys.length - out.length} unsafe key(s)`);
  return out;
}
/* A listed key can pass keyOk and still fail to read: an edge that percent-decodes the key path and refuses a malformed escape (Go's net/http
   answers 400 to "a%") makes the Blobs client throw on audit-owner/a%, which that same old register could plant. Every list reads its entries
   with getListed(): one that cannot be read counts as missing and is warned with its prefix only (never the key), as the daily job does. */
export const getListed = (s, k) => Promise.resolve().then(() => s.get(k))
  .catch(() => { console.warn(`storage list ${String(k).split("/")[0]}/: skipped 1 entry that could not be read`); return null; });

let store = null;
export async function db() {
  if (globalThis.__BIRJIS_TEST_STORE) return globalThis.__BIRJIS_TEST_STORE;
  if (store) return store;
  const { getStore } = await import("@netlify/blobs");
  const s = getStore({ name: "birjis-accounts", consistency: "strong" });
  store = {
    get: async (k) => s.get(safeKey(k), { type: "json" }),
    getMeta: async (k) => { const r = await s.getWithMetadata(safeKey(k), { type: "json" }); return r ? { data: r.data, etag: r.etag } : null; },
    set: async (k, v, cond = {}) => { const r = await s.setJSON(safeKey(k), v, cond.onlyIfNew ? { onlyIfNew: true } : cond.onlyIfMatch ? { onlyIfMatch: cond.onlyIfMatch } : {}); return r?.modified !== false; },
    del: async (k) => s.delete(safeKey(k)),
    list: async (prefix) => listedKeys((await s.list({ prefix })).blobs.map((b) => b.key), prefix),
  };
  return store;
}

export const json = (status, obj, headers = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

/* ---- passwords: scrypt with a random salt, compared in constant time ---- */
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(pw.normalize("NFKC"), salt, 64, SCRYPT);
  return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
}
export function checkPassword(pw, stored) {
  const m = /^scrypt\$([^$]+)\$([^$]+)$/.exec(stored || "");
  if (!m) return false;
  const key = crypto.scryptSync(String(pw).normalize("NFKC"), Buffer.from(m[1], "base64url"), 64, SCRYPT);
  const want = Buffer.from(m[2], "base64url");
  return want.length === key.length && crypto.timingSafeEqual(want, key);
}

/* ---- the login cookie: {u: user id, v: session version, t: issued at} + HMAC-SHA256, HttpOnly, one year (stays signed in) ---- */
const b64 = (s) => Buffer.from(s).toString("base64url");
function sig(data, secret) { return crypto.createHmac("sha256", secret).update(data).digest("base64url"); }
export function makeSession(user, secret = env("SESSION_SECRET")) {
  const data = b64(JSON.stringify({ u: user.id, v: user.sv || 0, t: Date.now() }));
  return `${data}.${sig(data, secret)}`;
}
export function readSession(token, secret = env("SESSION_SECRET")) {
  if (!token || !secret) return null;
  const [data, s] = token.split(".");
  if (!data || !s) return null;
  const want = sig(data, secret);
  if (want.length !== s.length || !crypto.timingSafeEqual(Buffer.from(want), Buffer.from(s))) return null;
  let p; try { p = JSON.parse(Buffer.from(data, "base64url").toString()); } catch { return null; }
  /* a token lives at most SESSION_MAX_DAYS after it was issued (the cookie says a year and /me renews it; a copied cookie that is not
     renewed dies on the server too: security review L5) */
  if (!p || typeof p.t !== "number" || !(Date.now() - p.t < SESSION_MAX_DAYS * DAY)) return null;
  return p;
}
export function cookieHeader(value, req) {
  const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
  return value
    ? `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${YEAR_S}${secure}`
    : `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}
export function cookieValue(req) {
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(req.headers.get("cookie") || "");
  return m ? m[1] : "";
}
/* the signed-in user of a request and the ETag of the record that was read, or null (a changed session version = signed out everywhere) */
export async function sessionUser(req) {
  const s = readSession(cookieValue(req));
  if (!s || !s.u || !keyOk("u/" + s.u)) return null;
  const cur = await (await db()).getMeta("u/" + s.u), u = cur?.data;
  if (!u || (u.sv || 0) !== s.v) return null;
  return { u, etag: cur.etag };
}
export async function currentUser(req) { return (await sessionUser(req))?.u || null; }
/* read-modify-write of one user: fn(u) changes the fresh copy in place (it may run more than once) and returns false to leave the
   record unchanged. The write is onlyIfMatch the ETag that was read, retried on conflict. Returns the saved user, or null. */
export async function updateUser(id, fn) {
  const store = await db();
  for (let i = 0; i < 8; i++) {
    const cur = await store.getMeta("u/" + id); if (!cur?.data) return null;
    const u = cur.data; if ((await fn(u)) === false) return null;
    if (await store.set("u/" + id, u, { onlyIfMatch: cur.etag })) return u;
  }
  throw new Error("user write conflict");
}
export const isActive = (u, now = Date.now()) => !!u && paymentsOn() && (u.paidUntil || 0) > now;
const listEnv = (k, lower = true) => (lower ? env(k).toLowerCase() : env(k)).split(/[\s,;]+/).filter(Boolean);
/* admin = the site owner (the account that redeemed the one-time owner code: u.owner, written only by the server), or an ADMIN_EMAILS
   address whose ownership is proven: the account is linked to Google (verifyGoogle checks email_verified), or its user id is listed
   in ADMIN_IDS. Registering with a password proves nothing about the e-mail (security review H2). */
export const isAdmin = (u) => !!u && (u.owner === true || (listEnv("ADMIN_EMAILS").includes(u.email) && (!!u.g || listEnv("ADMIN_IDS", false).includes(u.id))));
/* who may use the mock gateway and Meyslon on a deploy preview / branch deploy: the admin and the e-mails in MOCK_TESTERS */
export const isTester = (u) => !!u && (isAdmin(u) || listEnv("MOCK_TESTERS").includes(u.email));
export function publicUser(u) {
  if (!u) return null;
  return { email: u.email, name: u.name || "", paidUntil: paymentsOn() ? u.paidUntil || 0 : 0, active: isActive(u), admin: isAdmin(u), owner: u.owner === true, google: !!u.g, password: !!u.pw };
}
/* add whole months (30 days each) after the later of now and the current end (user = an id or a user object; returns the saved user) */
export async function grantMonths(user, months, why) {
  return updateUser(typeof user === "string" ? user : user.id, (u) => {
    const now = Date.now(), from = Math.max(now, u.paidUntil || 0);
    u.paidUntil = from + months * 30 * DAY;
    (u.log = u.log || []).push({ t: now, m: months, why: String(why || "").slice(0, 80) });
    if (u.log.length > 50) u.log = u.log.slice(-50);
  });
}
export const normEmail = (e) => String(e || "").trim().toLowerCase();
/* the form of an e-mail that the failed sign-in counters use (account.mjs login). If the Blobs edge percent-decodes a key path,
   student%40example.com and %73tudent@example.com reach the same e/ key as student@example.com, and each spelling had a counter of its own,
   so the cap per e-mail could be spread over many spellings (security review). Percent escapes are decoded again while that changes
   anything, at most 3 times (an escape that does not decode stays as it is), then the result is trimmed and lower-cased. Only the counters use
   it: the account is still looked up by the address as typed, so an older account with a literal % (100%real@example.com) still signs in.
   Only the first CANON_MAX characters are decoded: this runs before any rate limit, and on a field of megabytes of escapes that are not
   UTF-8 ("%ffa" again and again) each pass cost seconds of CPU per request (security review). No stored e-mail is over 254 characters,
   and an edge that decodes a key path once turns at most 3 typed characters (%XX) into one, so a spelling that reaches an account is at
   most 3 x 254 characters long: every such spelling still has the same canonical form as before. */
const CANON_MAX = 3 * 254;
const pctRun = (m) => { try { return decodeURIComponent(m); } catch { return m.replace(/%([0-7][0-9a-f])/gi, (_, h) => String.fromCharCode(parseInt(h, 16))); } };
export function loginCanon(email) {
  let s = String(email || ""); if (s.length > CANON_MAX) s = s.slice(0, CANON_MAX);
  for (let i = 0; i < 3; i++) { const d = s.replace(/(?:%[0-9a-f]{2})+/gi, pctRun); if (d === s) break; s = d; }
  return s.trim().toLowerCase();
}
/* a NEW address only (register, Google sign-up). It becomes a storage key (e/<email>), and @netlify/blobs puts a key into the URL path
   unencoded: "/", "\", "?", "#", "%" and control characters are refused, so an address can never leave e/ or its store ("../", "%2e%2e",
   "\..\", "?…", "#…": security review, path-traversal e-mail). Sign-in never re-checks this, so an older account keeps working. */
const EMAIL_PART = String.raw`[^\s@\/\\?#%\x00-\x1f\x7f]`;
const EMAIL_RE = new RegExp(`^${EMAIL_PART}{1,64}@${EMAIL_PART}{1,190}\\.${EMAIL_PART}{2,24}$`);
export const validEmail = (e) => typeof e === "string" && EMAIL_RE.test(e) && e.length <= 254;
export const newId = () => crypto.randomBytes(12).toString("base64url");

/* in-memory attempt counter per key (best effort, per warm instance) on top of Netlify's rate limit rule */
const hits = new Map();
export function tooMany(key, max, ms, now = Date.now()) {
  const a = (hits.get(key) || []).filter((t) => now - t < ms);
  if (a.length >= max) { hits.set(key, a); return true; }
  a.push(now); hits.set(key, a);
  if (hits.size > 10000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > ms) hits.delete(k);
  return false;
}
/* the same counter, split in two for failures only: check first, count only what failed (a right password costs nothing) */
export function overLimit(key, max, ms, now = Date.now()) { const a = (hits.get(key) || []).filter((t) => now - t < ms); hits.set(key, a); return a.length >= max; }
export function noteFailure(key, ms, now = Date.now()) { tooMany(key, Infinity, ms, now); }
/* requests that change something must come from the site itself */
export function sameOrigin(req) {
  const o = req.headers.get("origin");
  if (!o) return req.method === "GET";
  try { return new URL(o).host === new URL(req.url).host; } catch { return false; }
}
