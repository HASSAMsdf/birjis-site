// Shared server code for accounts and subscriptions (used by netlify/functions/account.mjs and ask.mjs).
// Secrets live only in Netlify's environment variables: SESSION_SECRET (signs the login cookie), ZAINCASH_SECRET, ...
// Storage: Netlify Blobs store "birjis-accounts" (strong consistency). Keys:
//   u/<id>      the user {id,email,name,pw,g,sv,paidUntil,created,last}
//   e/<email>   -> {id}          g/<googleSub> -> {id}          o/<orderId> -> a payment order
// Tests replace the store with globalThis.__BIRJIS_TEST_STORE (an in-memory Map with the same four methods).
import crypto from "node:crypto";

export const env = (k) => (globalThis.Netlify?.env?.get(k) ?? process.env[k] ?? "").trim();
export const DAY = 86_400_000;
export const COOKIE = "birjis_s";
const YEAR_S = 365 * 24 * 3600;

let store = null;
export async function db() {
  if (globalThis.__BIRJIS_TEST_STORE) return globalThis.__BIRJIS_TEST_STORE;
  if (store) return store;
  const { getStore } = await import("@netlify/blobs");
  const s = getStore({ name: "birjis-accounts", consistency: "strong" });
  store = {
    get: (k) => s.get(k, { type: "json" }),
    set: (k, v) => s.setJSON(k, v),
    del: (k) => s.delete(k),
    list: async (prefix) => (await s.list({ prefix })).blobs.map((b) => b.key),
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
  try { return JSON.parse(Buffer.from(data, "base64url").toString()); } catch { return null; }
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
/* the signed-in user of a request, or null (a changed session version = signed out everywhere) */
export async function currentUser(req) {
  const s = readSession(cookieValue(req));
  if (!s || !s.u) return null;
  const u = await (await db()).get("u/" + s.u);
  if (!u || (u.sv || 0) !== s.v) return null;
  return u;
}
export const isActive = (u, now = Date.now()) => !!u && (u.paidUntil || 0) > now;
const listEnv = (k, lower = true) => (lower ? env(k).toLowerCase() : env(k)).split(/[\s,;]+/).filter(Boolean);
/* admin = an ADMIN_EMAILS address whose ownership is proven: the account is linked to Google (verifyGoogle checks email_verified),
   or its user id is listed in ADMIN_IDS. Registering with a password proves nothing about the e-mail (security review H2). */
export const isAdmin = (u) => !!u && listEnv("ADMIN_EMAILS").includes(u.email) && (!!u.g || listEnv("ADMIN_IDS", false).includes(u.id));
/* who may use the mock gateway and Meyslon on a deploy preview / branch deploy: the admin and the e-mails in MOCK_TESTERS */
export const isTester = (u) => !!u && (isAdmin(u) || listEnv("MOCK_TESTERS").includes(u.email));
export function publicUser(u) {
  if (!u) return null;
  return { email: u.email, name: u.name || "", paidUntil: u.paidUntil || 0, active: isActive(u), admin: isAdmin(u), google: !!u.g, password: !!u.pw };
}
/* add whole months (30 days each) after the later of now and the current end */
export async function grantMonths(u, months, why) {
  const now = Date.now(), from = Math.max(now, u.paidUntil || 0);
  u.paidUntil = from + months * 30 * DAY;
  (u.log = u.log || []).push({ t: now, m: months, why: String(why || "").slice(0, 80) });
  if (u.log.length > 50) u.log = u.log.slice(-50);
  await (await db()).set("u/" + u.id, u);
  return u;
}
export const normEmail = (e) => String(e || "").trim().toLowerCase();
export const validEmail = (e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/.test(e) && e.length <= 254;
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
/* requests that change something must come from the site itself */
export function sameOrigin(req) {
  const o = req.headers.get("origin");
  if (!o) return req.method === "GET";
  try { return new URL(o).host === new URL(req.url).host; } catch { return false; }
}
