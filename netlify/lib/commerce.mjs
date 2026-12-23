// Sections, entitlements, payments, webhook events, vouchers, the admin audit log and progress (v2).
// Storage: Netlify Blobs store "birjis-commerce" (strong consistency). Keys ("tables"):
//   ent/<uid>/<sec>          entitlement {user_id, section_id, starts_at, expires_at, status, source, last_payment_id, applied[], updated_at}
//   pay/<ref>                payment {ref, user_id, section_id, provider, amount, currency, status, provider_txn_id, granted, created_at, updated_at}
//   upay/<uid>/<ref>         index of a user's payments          pend/<ref>   index of pending payments (for reconciliation)
//   wh/<provider>/<eventId>  a processed webhook event (written onlyIfNew: a repeated event is a no-op)
//   used/<provider>/<txn>    a gateway transaction already used to settle a payment {ref} (onlyIfNew: one transaction pays one payment)
//   mig/<uid>                a monthly subscriber before v2 was given the migration sections in THIS store {at, paidUntil} (onlyIfNew)
//   vch/<sha256>             activation code {sections[], section_id, duration_days (null = for ever), note, created_by, created_at, expires_at (last day
//                            to use it, or null), batch, redeemed_by, redeemed_email, redeemed_at, until, done, revoked_at, revoked_by, revoked_reason}.
//                            The code's text is never stored: the key is its peppered hash
//   att/<iso>-<id>           one try to activate a code {at, user_id, email, result, code (first 8 hex of the hash), sections}; kept ATT_DAYS days
//   lim/<uid>                the tries of a user in the last day {t: [ms, ...]} (the limit that every server instance shares)
//   seed/<sha256>            a prepaid seed code of kind "sections" already redeemed {by: user id, at, batch, done} (onlyIfNew: one account
//                            per code; done: true once its grants and its audit entry are written)
//   audit/<iso>-<id>         admin action (owner claims: audit-owner/ in the accounts store)   prog/<uid>   progress
//   note/<uid>/<sec>-<days>  renewal reminder
// There are no transactions in Blobs: every state change that must happen once is a conditional write (onlyIfNew, or onlyIfMatch
// with the ETag that was read), retried on conflict. A payment is granted at most once (applied[] on the entitlement), so a
// webhook, the return page and the reconciliation job can all race safely.
// Tests replace the store with globalThis.__BIRJIS_TEST_COMMERCE (memStore() below).
import crypto from "node:crypto";
import { env, DAY, db as accountsDb, updateUser, keyOk, safeKey, listedKeys, getListed, paymentsOn } from "./acct.mjs";
import { seedNorm, seedHash, asciiDigits } from "./seed.mjs";
import { SEED_CODES } from "./seed-codes.mjs";
import PRICING from "../../config/pricing.json" with { type: "json" };
import SECTIONS from "../../content/sections.json" with { type: "json" };

let store = null, DEPLOY = "";
// Netlify Blobs site stores are shared by every deploy. A deploy preview (where the mock gateway works) must never write
// entitlements that production reads, so previews and branch deploys use their own store. Every handler calls bindDeploy(context) first.
export const deployContext = (context) => context?.deploy?.context || globalThis.Netlify?.context?.deploy?.context || process.env.CONTEXT || "";
export function bindDeploy(context) { const c = deployContext(context); if (c && !DEPLOY) DEPLOY = c; return c; }
export const storeName = () => (DEPLOY && DEPLOY !== "production" ? "birjis-commerce-preview" : "birjis-commerce");
export function memStore() {   // same interface as the Blobs wrapper, with ETags, refusing the same unsafe keys (acct.mjs safeKey); used by the tests
  const m = new Map(); let n = 0;
  return {
    m,
    async get(k) { const e = m.get(safeKey(k)); return e ? structuredClone(e.v) : null; },
    async getMeta(k) { const e = m.get(safeKey(k)); return e ? { data: structuredClone(e.v), etag: e.t } : null; },
    async set(k, v, cond = {}) {
      const e = m.get(safeKey(k));
      if (cond.onlyIfNew && e) return false;
      if (cond.onlyIfMatch && (!e || e.t !== cond.onlyIfMatch)) return false;
      m.set(k, { v: structuredClone(v), t: `"e${++n}"` }); return true;
    },
    async del(k) { m.delete(safeKey(k)); },
    async list(prefix) { return listedKeys([...m.keys()].filter((k) => k.startsWith(prefix)).sort(), prefix); },   // a key put straight into m is skipped too
  };
}
export async function cdb() {
  if (globalThis.__BIRJIS_TEST_COMMERCE) return globalThis.__BIRJIS_TEST_COMMERCE;
  if (store) return store;
  const { getStore } = await import("@netlify/blobs");
  const s = getStore({ name: storeName(), consistency: "strong" });
  store = {   // every key passes safeKey() first: no "..", "%2e", "\", "?", "#" or control character reaches the Blobs URL (acct.mjs); a listed key that would not pass is skipped (acct.mjs listedKeys)
    get: async (k) => s.get(safeKey(k), { type: "json" }),
    getMeta: async (k) => { const r = await s.getWithMetadata(safeKey(k), { type: "json" }); return r ? { data: r.data, etag: r.etag } : null; },
    set: async (k, v, cond = {}) => { const r = await s.setJSON(safeKey(k), v, cond.onlyIfNew ? { onlyIfNew: true } : cond.onlyIfMatch ? { onlyIfMatch: cond.onlyIfMatch } : {}); return r?.modified !== false; },
    del: async (k) => s.delete(safeKey(k)),
    list: async (prefix) => { const out = []; for await (const page of s.list({ prefix, paginate: true })) out.push(...page.blobs.map((b) => b.key)); return listedKeys(out, prefix); },
  };
  return store;
}

// ---- sections and prices (server only: the browser sends a section id, never an amount)
export const SECTION_IDS = SECTIONS.map((s) => s.id);
export const sectionById = (id) => SECTIONS.find((s) => s.id === Number(id)) || null;
export function priceOf(sec) {
  const p = PRICING.sections[String(sec)] || {};
  const envIqd = Number(env(`PRICE_IQD_${sec}`)) || 0;   // the owner may set prices in Netlify's settings instead of the file
  const enabledEnv = env("SALES_ENABLED"); const enabled = enabledEnv ? enabledEnv.split(/[\s,]+/).map(Number).includes(Number(sec)) : !!p.sales_enabled;
  const iqd = envIqd || (Number.isInteger(p.price_iqd) && p.price_iqd > 0 ? p.price_iqd : 0);
  return { usd: p.price_usd, iqd, sales_enabled: enabled && iqd > 0, duration_days: PRICING.duration_days || 365 };
}
// only the sections the site shows (content/sections.json "visible"). A hidden one keeps its id, codes and entitlements: SECTION_IDS has them all
export function publicSections() {
  const shown = SECTIONS.filter((s) => s.visible !== false).map(({ visible, ...s }) => s);
  if (!paymentsOn()) return shown.map(({ duration_days, ...s }) => s);   // codes only: no price, no sale, no yearly term leaves the server
  return shown.map((s) => { const p = priceOf(s.id); return { ...s, price_usd: p.usd, price_iqd: p.iqd || null, sales_enabled: p.sales_enabled, duration_days: p.duration_days }; });
}

// ---- entitlements
const entKey = (uid, sec) => `ent/${uid}/${sec}`;
// An entitlement keeps the list of what opened it, grants[]: {id, at, days} (days added after what is already there; null = for ever) or
// {id, at, until} (an exact end). Its end is worked out from that list, so revoking one code takes back that code's time and nothing else.
// While payments are off (config/access.json) only codes, prepaid seed codes and the admin's own grants count: a month or a section that
// was paid for, and the old monthly plan's migration, open nothing (the owner: "they need a code from now on"). Nothing is deleted.
export const FOREVER = "9999-12-31T00:00:00.000Z"; const FOREVER_MS = Date.parse(FOREVER);
export const isForever = (iso) => Date.parse(iso) >= FOREVER_MS;
const CODE_SOURCES = ["voucher", "seed", "admin"];
const paidGrant = (g) => /^(pay|mig):/.test(String(g?.id));
// A record written before grants[] existed says only its end and the ids applied to it, not the days each one gave. Every code id becomes an
// entry with that stored end, so the section stays open for a student who had a code (also when a month was paid after it) until the last
// of those codes is revoked; an admin's own grant (it has no id) and anything paid are entries of their own.
function grantsOf(e) {
  if (!e || e.status !== "active") return [];
  if (Array.isArray(e.grants)) return e.grants;
  const ids = e.applied || [], codes = ids.filter((x) => /^(vch|seed):/.test(String(x))), out = [...codes], paid = !CODE_SOURCES.includes(e.source);
  if (paid || ids.some((x) => paidGrant({ id: x }))) out.push("pay:old");
  if (e.source === "admin" || (!paid && !codes.length)) out.push("old");
  return out.map((id) => ({ id, at: e.starts_at, until: e.expires_at }));
}
function endOf(grants) {   // 0 = nothing that counts
  let t = 0;
  for (const g of grants) if (paymentsOn() || !paidGrant(g)) t = g.until ? Math.max(t, Date.parse(g.until) || 0) : g.days === null ? FOREVER_MS : Math.max(t, Date.parse(g.at) || 0) + (Number(g.days) || 0) * DAY;
  return Math.min(t, FOREVER_MS);
}
const untilOf = (e) => endOf(grantsOf(e));
export const endsAt = (e) => new Date(untilOf(e)).toISOString();
export const isLive = (e, now = Date.now()) => !!e && e.status === "active" && untilOf(e) > now;
export async function getEntitlement(uid, sec) { return (await cdb()).get(entKey(uid, sec)); }
export async function hasEntitlement(uid, sec, now = Date.now()) { return isLive(await getEntitlement(uid, sec), now); }
export async function entitlementsOf(uid) {
  const db = await cdb(); const out = {};
  for (const sec of SECTION_IDS) { const e = await db.get(entKey(uid, sec)), end = untilOf(e); if (!e || (!end && e.status === "active")) continue;   // paid for long ago: as if it were not there
    const iso = end ? new Date(end).toISOString() : e.expires_at; out[sec] = { status: e.status, expires_at: iso, forever: !!end && isForever(iso), source: e.source, live: isLive(e) }; }
  return out;
}
// grant or extend: expires_at = max(expires_at, now) + days; days = null opens the section for ever. `applyId` makes it idempotent (a payment or voucher is applied once).
// applied[] keeps the last 50 other ids, and EVERY seed-code id (seed:<h16>:<section>): a seed code redeemed on this account is never
// applied again, however many grants come after it, even when its redemption was cut short before its marker's done (security review:
// a seed code replayed once 50 later grants pushed its id out). That is one id more per seed code redeemed on the account.
const isSeedId = (x) => String(x).startsWith("seed:");
export async function grant(uid, sec, days, source, applyId, now = Date.now()) {
  if (!sectionById(sec)) throw new Error("unknown section");
  const db = await cdb(), k = entKey(uid, sec);
  for (let i = 0; i < 8; i++) {
    const cur = await db.getMeta(k), e = cur?.data;
    if (e && applyId && (e.applied || []).includes(applyId)) return { entitlement: e, already: true };
    const grants = [...grantsOf(e), { id: applyId || `${source}:${crypto.randomBytes(4).toString("hex")}`, at: new Date(now).toISOString(), days: days === null ? null : Number(days) }];
    const ids = [...(e?.applied || []), ...(applyId ? [applyId] : [])]; let others = ids.filter((x) => !isSeedId(x)).length;
    const next = { user_id: uid, section_id: Number(sec), starts_at: e?.status === "active" && e?.starts_at ? e.starts_at : new Date(now).toISOString(),
      expires_at: new Date(endOf(grants)).toISOString(), status: "active", source, grants, last_payment_id: applyId || e?.last_payment_id || null,
      applied: ids.filter((x) => isSeedId(x) || others-- <= 50), updated_at: new Date(now).toISOString() };
    if (await db.set(k, next, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true })) return { entitlement: next, already: false };
  }
  throw new Error("entitlement write conflict");
}
// set an exact end date (migration, admin shortening). Never extends past `until` for a shortening. The codes that opened the section keep their
// ids under the new date, so revoking one still closes what it opened; a migrated month is one entry more, after what is already there.
export async function setExpiry(uid, sec, untilMs, source, reason, now = Date.now()) {
  const db = await cdb(), k = entKey(uid, sec);
  for (let i = 0; i < 8; i++) {
    const cur = await db.getMeta(k), e = cur?.data;
    const src = e?.source && source === "admin" && (paymentsOn() || CODE_SOURCES.includes(e.source)) ? e.source : source;
    const was = grantsOf(e).filter((g) => paymentsOn() || !paidGrant(g)), end = { at: new Date(now).toISOString(), until: new Date(untilMs).toISOString() };
    const grants = src === "migration" ? [...was.filter((g) => g.id !== "mig:monthly"), { id: "mig:monthly", ...end }]
      : was.length ? was.map((g) => ({ id: g.id, ...end })) : [{ id: CODE_SOURCES.includes(src) ? "set:exact" : "pay:exact", ...end }];
    const next = { user_id: uid, section_id: Number(sec), starts_at: e?.starts_at || new Date(now).toISOString(), expires_at: new Date(untilMs).toISOString(),
      status: "active", source: src, grants, last_payment_id: e?.last_payment_id || null, applied: e?.applied || [],
      updated_at: new Date(now).toISOString(), note: reason || "" };
    if (await db.set(k, next, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true })) return next;
  }
  throw new Error("entitlement write conflict");
}
export async function revoke(uid, sec, reason, now = Date.now()) {
  const db = await cdb(), k = entKey(uid, sec);
  for (let i = 0; i < 8; i++) {
    const cur = await db.getMeta(k); if (!cur) return null;
    const next = { ...cur.data, status: "revoked", expires_at: new Date(Math.min(Date.parse(cur.data.expires_at) || now, now)).toISOString(), revoked_reason: String(reason || ""), grants: [], updated_at: new Date(now).toISOString() };
    if (await db.set(k, next, { onlyIfMatch: cur.etag })) return next;
  }
  throw new Error("entitlement write conflict");
}
// take back one grant (a revoked code): the end is worked out again from what is left; with nothing left the section closes at once
export async function dropGrant(uid, sec, id, reason, now = Date.now()) {
  const db = await cdb(), k = entKey(uid, sec);
  for (let i = 0; i < 8; i++) {
    const cur = await db.getMeta(k), e = cur?.data, all = grantsOf(e); if (!all.some((g) => g.id === id)) return e || null;
    const grants = all.filter((g) => g.id !== id), end = endOf(grants);
    const next = { ...e, grants, updated_at: new Date(now).toISOString(), ...(end ? { expires_at: new Date(end).toISOString() } : { status: "revoked", expires_at: new Date(now).toISOString(), revoked_reason: String(reason || "") }) };
    if (await db.set(k, next, { onlyIfMatch: cur.etag })) return next;
  }
  throw new Error("entitlement write conflict");
}
// existing subscribers of the monthly plan (user.paidUntil) keep access: the sections of pricing.migration_sections until their current end
// The "done" marker lives in this deploy's commerce store, not on the user record: the accounts store is shared by previews and
// production, so a flag there let one preview visit stop production from ever migrating that student (security review L2).
// An old user.migratedV2 is ignored for the same reason (only v2 code, i.e. previews, ever wrote it). Grants first (they are
// idempotent), the marker after, so a failure half-way is simply retried on the next visit.
export async function migrateLegacy(user, _unused, now = Date.now()) {
  if (!paymentsOn() || !user || !(user.paidUntil > now)) return false;
  const db = await cdb(), key = `mig/${user.id}`; if (await db.get(key)) return false;
  for (const sec of PRICING.migration_sections || [1]) {
    const e = await getEntitlement(user.id, sec);
    if (!e || !isLive(e, now) || Date.parse(e.expires_at) < user.paidUntil) await setExpiry(user.id, sec, user.paidUntil, "migration", "monthly subscriber before v2", now);
  }
  await db.set(key, { at: new Date(now).toISOString(), paidUntil: user.paidUntil }, { onlyIfNew: true }); return true;
}

// ---- payments
export const newRef = () => "BRJ-" + Date.now().toString(36).toUpperCase() + "-" + crypto.randomBytes(5).toString("hex").toUpperCase();
export async function createPaymentRecord({ user, sec, provider, amount, currency = "IQD", now = Date.now() }) {
  const db = await cdb(), ref = newRef();
  const p = { ref, user_id: user.id, section_id: Number(sec), provider, amount, currency, status: "pending", provider_txn_id: null, granted: false,
    created_at: new Date(now).toISOString(), updated_at: new Date(now).toISOString() };
  if (!(await db.set(`pay/${ref}`, p, { onlyIfNew: true }))) throw new Error("payment reference collision");
  await db.set(`upay/${user.id}/${ref}`, { at: p.created_at }); await db.set(`pend/${ref}`, { at: p.created_at, provider });
  return p;
}
export async function setPaymentTxn(ref, txn) {
  const db = await cdb();
  for (let i = 0; i < 8; i++) { const cur = await db.getMeta(`pay/${ref}`); if (!cur) return null;
    if (await db.set(`pay/${ref}`, { ...cur.data, provider_txn_id: String(txn), updated_at: new Date().toISOString() }, { onlyIfMatch: cur.etag })) return true; }
  return false;
}
// a ref from a request (?ref=, a return, a webhook, the admin) that could not be a key is simply no payment (no 500, no Blobs request)
export const getPayment = async (ref) => { const k = `pay/${ref}`; return keyOk(k) ? (await cdb()).get(k) : null; };
// The one place a payment becomes "paid" and the section is granted. `seen` is what the gateway confirmed (already verified by the adapter).
// Checks amount, currency, the reference (a real gateway must name this payment's ref: a missing ref is a mismatch) and the user,
// and records the gateway transaction once (used/<provider>/<txn>): any mismatch or a reused transaction fails the payment and grants nothing.
// opts.beforeGrant (a webhook's event marker, onlyIfNew) runs once the decision is final and before the payment is written and granted;
// when it returns false (the same event is being handled elsewhere) nothing is written here.
export async function settlePayment(ref, seen, now = Date.now(), opts = {}) {
  const db = await cdb(); let marked = false;
  for (let i = 0; i < 8; i++) {
    const cur = await db.getMeta(`pay/${ref}`); if (!cur) return { ok: false, reason: "unknown_payment" };
    const p = cur.data;
    if (p.status === "paid") { if (!p.granted) await finishGrant(p, now); return { ok: true, duplicate: true, payment: p }; }
    if (p.status === "refunded") return { ok: false, reason: "refunded" };
    let status = seen.status, why = "";
    if (status === "paid") {
      if (Number(seen.amount) !== Number(p.amount)) { status = "failed"; why = "amount_mismatch"; }
      else if (String(seen.currency || "IQD").toUpperCase() !== p.currency) { status = "failed"; why = "currency_mismatch"; }
      else if ((seen.ref || p.provider !== "mock") && seen.ref !== p.ref) { status = "failed"; why = "reference_mismatch"; }
      else if (seen.user_id && seen.user_id !== p.user_id) { status = "failed"; why = "user_mismatch"; }
      else {   // one gateway transaction settles one payment (M3): the first payment to record it owns it
        const txn = String(seen.txn || p.provider_txn_id || "").slice(0, 200);
        if (!txn) { status = "failed"; why = "txn_missing"; }
        else { const uk = `used/${p.provider}/${txn}`;
          if (!(await db.set(uk, { ref: p.ref, at: new Date(now).toISOString() }, { onlyIfNew: true })) && (await db.get(uk))?.ref !== p.ref) { status = "failed"; why = "txn_reused"; } }
      }
    }
    if (status !== "paid" && status !== "failed") return { ok: false, reason: "still_pending", payment: p };
    if (opts.beforeGrant && !marked) { if (!(await opts.beforeGrant())) return { ok: false, reason: "duplicate_event", payment: p }; marked = true; }
    const next = { ...p, status, provider_txn_id: seen.txn ? String(seen.txn) : p.provider_txn_id, failure: why || seen.failure || undefined, updated_at: new Date(now).toISOString() };
    if (!(await db.set(`pay/${ref}`, next, { onlyIfMatch: cur.etag }))) continue;   // someone else changed it: read again
    await db.del(`pend/${ref}`);
    if (status === "paid") { await finishGrant(next, now); return { ok: true, payment: next }; }
    return { ok: false, reason: why || "failed", payment: next };
  }
  return { ok: false, reason: "conflict" };
}
async function finishGrant(p, now) {
  const days = priceOf(p.section_id).duration_days;
  await grant(p.user_id, p.section_id, days, p.provider, `pay:${p.ref}`, now);
  const db = await cdb();
  for (let i = 0; i < 8; i++) { const cur = await db.getMeta(`pay/${p.ref}`); if (!cur || cur.data.granted) return;
    if (await db.set(`pay/${p.ref}`, { ...cur.data, granted: true }, { onlyIfMatch: cur.etag })) return; }
}
export async function refundPayment(ref, reason, now = Date.now()) {
  const db = await cdb();
  for (let i = 0; i < 8; i++) {
    const cur = await db.getMeta(`pay/${ref}`); if (!cur) return null; const p = cur.data;
    if (p.status === "refunded") return p;
    const next = { ...p, status: "refunded", refund_reason: String(reason || ""), updated_at: new Date(now).toISOString() };
    if (!(await db.set(`pay/${ref}`, next, { onlyIfMatch: cur.etag }))) continue;
    if (p.status === "paid") {   // take back the days this payment added
      const e = await getEntitlement(p.user_id, p.section_id);
      if (e && (e.applied || []).includes(`pay:${ref}`)) {
        const left = Date.parse(e.expires_at) - priceOf(p.section_id).duration_days * DAY;
        if (left <= now) await revoke(p.user_id, p.section_id, `refund ${ref}`, now); else await setExpiry(p.user_id, p.section_id, left, e.source, `refund ${ref}`, now);
      }
    }
    return next;
  }
  return null;
}
// upay/<uid>/<ref> names the payment pay/<ref>. A listed key passes keyOk as a whole, yet its ref may not: upay/<uid>/a /x, planted by the
// register before the e-mail check on an edge that decodes the path, gives the ref "a " (a trailing space), and safeKey() threw on pay/a ,
// so that account's page and the admin's view of it answered 500 for good. Such a ref is skipped, never read (security review).
export async function paymentsOf(uid) {
  const db = await cdb(); const refs = (await db.list(`upay/${uid}/`)).map((k) => k.split("/")[2]).filter((r) => keyOk(`pay/${r}`));
  const out = []; for (const r of refs.slice(-50)) { const p = await getListed(db, `pay/${r}`); if (p) out.push(publicPayment(p)); } return out.reverse();
}
export const publicPayment = (p) => ({ ref: p.ref, section_id: p.section_id, provider: p.provider, amount: p.amount, currency: p.currency, status: p.status, created_at: p.created_at });
// a webhook event is processed once: the first writer wins, a repeat returns false. It is written only once the payment's status is
// final (security review L3: a retry of an event that arrived while the payment was pending must still get through).
export const eventKey = (provider, eventId) => `wh/${provider}/${String(eventId).slice(0, 200)}`;
export async function eventSeen(provider, eventId) { return !!eventId && !!(await (await cdb()).get(eventKey(provider, eventId))); }
export async function firstTimeEvent(provider, eventId, body) {
  if (!eventId) return true;
  return (await cdb()).set(eventKey(provider, eventId), { at: new Date().toISOString(), body: String(body || "").slice(0, 4000) }, { onlyIfNew: true });
}

// ---- activation codes ("vouchers"): random readable codes, only their hash is stored (with a pepper from the environment). The owner makes
// them in /admin/, gives one to a student, and the first account that activates it owns it for good.
const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";   // no 0/O, 1/I/L
export function newCode() { let s = ""; for (let i = 0; i < 12; i++) s += ALPHA[crypto.randomInt(ALPHA.length)]; return `BRJS-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`; }
export const normCode = (c) => asciiDigits(c).toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^BRJS/, "");   // Arabic/Persian digits as 0-9
export function codeHash(code) {
  const pepper = env("VOUCHER_PEPPER"); if (pepper.length < 16) throw new Error("VOUCHER_PEPPER missing");
  return crypto.createHash("sha256").update(pepper + ":" + normCode(code)).digest("hex");
}
export const NOTE_MAX = 80, codeNote = (s) => String(s ?? "").replace(/[\s\u0000-\u001f\u007f]+/g, " ").trim().slice(0, NOTE_MAX);
const CODE_ID = 12, vchSections = (v) => (Array.isArray(v.sections) && v.sections.length ? v.sections : [v.section_id]);
// a list of things read a few at a time (a page of codes is hundreds of small reads)
async function eachOf(keys, fn, n = 25) { const out = []; for (let i = 0; i < keys.length; i += n) out.push(...(await Promise.all(keys.slice(i, i + n).map(fn)))); return out; }
// days: 1..3650, or null = for ever. expiresAt: the last moment an unused code can be activated (ISO), or null. note: the student's name
export async function makeVouchers({ admin, sec, sections, days, count, expiresAt, note, now = Date.now() }) {
  const secs = [...new Set((sections || [sec]).map(Number))].filter((x) => sectionById(x)); if (!secs.length) throw new Error("unknown section");
  count = Math.max(1, Math.min(500, count | 0)); days = days === null ? null : Math.max(1, Math.min(3650, days | 0)); if (expiresAt && !(Date.parse(expiresAt) > now)) throw new Error("bad date");
  const db = await cdb(), batch = "B" + now.toString(36).toUpperCase(), made = []; let err = null; codeHash("");   // no pepper: stop before the first write
  const one = async () => { const code = newCode(), h = codeHash(code);
    if (await db.set(`vch/${h}`, { sections: secs, section_id: secs[0], duration_days: days, note: codeNote(note), created_by: admin, created_at: new Date(now).toISOString(),
      expires_at: expiresAt ? new Date(expiresAt).toISOString() : null, batch, redeemed_by: null, redeemed_at: null }, { onlyIfNew: true })) made.push([code, h.slice(0, CODE_ID)]); };
  // 25 at a time. A code's text exists only in this answer, so a store that fails half-way still gives the owner the codes it did keep
  while (made.length < count && !err) for (const r of await Promise.allSettled(Array.from({ length: Math.min(25, count - made.length) }, one))) if (r.status === "rejected") err = r.reason;
  if (!made.length) throw err;
  return { batch, codes: made.map((x) => x[0]), ids: made.map((x) => x[1]), short: count - made.length };
}
// The first account that activates a code owns it. The code is claimed first (onlyIfMatch), then the sections open, then done: true is
// written; a request cut short in between is finished by a resend from the same account (the grants are idempotent). After the grants the
// record is read again: a code revoked at that very moment is taken back here, or by revokeVoucher, whichever comes second.
export async function redeemVoucher(user, code, now = Date.now()) {
  const db = await cdb(); let h; try { h = codeHash(code); } catch { return { ok: false, reason: "not_configured" }; }
  const k = `vch/${h}`, id = `vch:${h.slice(0, 16)}`, tag = h.slice(0, 8);
  for (let i = 0; i < 8; i++) {
    const cur = await db.getMeta(k); if (!cur) return { ok: false, reason: "invalid" };
    const v = cur.data, secs = vchSections(v), mine = v.redeemed_by === user.id, no = (reason) => ({ ok: false, reason, tag, sections: secs });
    if (v.revoked_at) { if (mine) for (const x of secs) await dropGrant(user.id, x, id, "code revoked", now); return no("revoked"); }   // mine: an activation cut short after its grant, then revoked
    if (v.redeemed_by && !mine) return no("used");
    if (mine && v.done !== false) return no("already_yours");   // done is absent on a code activated before it existed: that one is finished
    if (!mine) {
      if (v.expires_at && Date.parse(v.expires_at) < now) return no("expired");
      const own = await entitlementsOf(user.id); if (secs.every((x) => own[x]?.live && own[x].forever)) return no("already_open");   // nothing to add: the code stays unused
      if (!(await db.set(k, { ...v, redeemed_by: user.id, redeemed_email: user.email || "", redeemed_at: new Date(now).toISOString(), done: false }, { onlyIfMatch: cur.etag }))) continue;
    }
    const until = {}; for (const x of secs) until[x] = (await grant(user.id, x, v.duration_days ?? null, "voucher", id, now)).entitlement.expires_at;
    for (let j = 0; j < 8; j++) {
      const c2 = await db.getMeta(k); if (!c2) break;
      if (c2.data.revoked_at) { for (const x of secs) await dropGrant(user.id, x, id, "code revoked", now); return no("revoked"); }
      if (await db.set(k, { ...c2.data, done: true }, { onlyIfMatch: c2.etag })) break;
    }
    return { ok: true, kind: "code", tag, section_id: secs[0], sections: secs, expires_at: until, forever: secs.every((x) => isForever(until[x])) };
  }
  return { ok: false, reason: "conflict", tag };
}
const grantId = (k) => `vch:${k.slice(4, 20)}`;
// what an activated code gives now, read from the student's sections (never a date copied when it was activated: another code may have been
// revoked since, or the owner changed the end). null = none of its sections is open through it any more; else its own last moment (ms):
// where another code keeps a section open for ever, the end is the one of its other sections
async function codeEnd(k, v) {
  const ends = [];
  for (const x of vchSections(v)) { const g = grantsOf(await getEntitlement(v.redeemed_by, x)), i = g.findIndex((y) => y.id === grantId(k)); if (i >= 0) ends.push(endOf(g.slice(0, i + 1))); }
  const timed = ends.filter((t) => t < FOREVER_MS); return !ends.length ? null : v.duration_days != null && timed.length ? Math.max(...timed) : Math.max(...ends);
}
// status: unused | active | revoked (the code, or the owner closed what it opened) | expired (its last day passed before anyone used it, or the time it gave is over)
async function publicCode(k, v, now) {
  const end = v.redeemed_by && !v.revoked_at ? await codeEnd(k, v) : 0;
  const status = v.revoked_at ? "revoked" : v.redeemed_by ? (end === null ? (v.done === false ? "active" : "revoked") : end <= now ? "expired" : "active") : v.expires_at && Date.parse(v.expires_at) < now ? "expired" : "unused";
  return { id: k.slice(4, 4 + CODE_ID), status, note: v.note || "", sections: vchSections(v), days: v.duration_days ?? null, batch: v.batch || "",
    created_at: v.created_at, use_by: v.expires_at || null, student: v.redeemed_email || "", redeemed_at: v.redeemed_at || null, until: end && end < FOREVER_MS ? new Date(end).toISOString() : null, revoked_at: v.revoked_at || null };
}
export const CODES_MAX = 3000;
export async function listVouchers(now = Date.now()) {   // newest first
  const db = await cdb(), keys = await db.list("vch/"), out = await eachOf(keys.slice(0, CODES_MAX), async (k) => { const v = await getListed(db, k); if (!v) return null; await finishRevoke(k, v, now); return publicCode(k, v, now); });
  return { total: keys.length, codes: out.filter(Boolean).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)) || a.id.localeCompare(b.id)) };
}
export async function findVoucher(code, now = Date.now()) { const k = `vch/${codeHash(code)}`, v = await (await cdb()).get(k); return v ? publicCode(k, v, now) : null; }   // the row of a code the owner was sent
async function voucherKey(id) { if (!/^[0-9a-f]{12,64}$/.test(String(id))) return null; const k = await (await cdb()).list(`vch/${id}`); return k.length === 1 ? k[0] : null; }   // by the id of the panel
async function changeVoucher(id, fn) {
  const db = await cdb(), k = await voucherKey(id); if (!k) return null;
  for (let i = 0; i < 8; i++) { const cur = await db.getMeta(k); if (!cur) return null; const next = fn(cur.data); if (!next) return { k, v: cur.data, same: true }; if (await db.set(k, next, { onlyIfMatch: cur.etag })) return { k, v: next }; }
  throw new Error("voucher write conflict");
}
export async function noteVoucher(id, note, now = Date.now()) { const r = await changeVoucher(id, (v) => ({ ...v, note: codeNote(note) })); return r && publicCode(r.k, r.v, now); }
// revoke a code. Unused: nobody can activate it. Activated: what it opened closes too (dropGrant). open[] = the sections that stay open for
// that student because of something else (another code, or a grant of the admin's), so the panel can say so.
//
// revoked_at is written first and the sections close after it, so a store that fails in between leaves a revoked code whose section is still
// open. `closed` says the closing is finished: until then the panel's list, the daily job and a second revoke each finish it. An activation
// that was cut short (done: false) may still write its grant while it runs, so its revoke counts as finished only ten minutes after it began.
async function finishRevoke(k, v, now) {
  if (!v.revoked_at || v.closed || !v.redeemed_by) return;
  try { for (const x of vchSections(v)) await dropGrant(v.redeemed_by, x, grantId(k), "code revoked", now);
    if (v.done !== false || now - Date.parse(v.redeemed_at) > 10 * 60_000) await changeVoucher(k.slice(4), (c) => (c.closed ? null : { ...c, closed: true }));
  } catch (e) { console.warn("revoke not finished:", String(e?.message || e).slice(0, 80)); }   // the next look tries again
}
export async function finishRevokes(now = Date.now()) {   // the daily job
  const db = await cdb(); let n = 0; for (const k of await db.list("vch/")) { const v = await getListed(db, k); if (v?.revoked_at && !v.closed && v.redeemed_by) { await finishRevoke(k, v, now); n++; } } return n;
}
export async function revokeVoucher(id, admin, reason, now = Date.now()) {
  const r = await changeVoucher(id, (v) => (v.revoked_at ? null : { ...v, revoked_at: new Date(now).toISOString(), revoked_by: admin, revoked_reason: codeNote(reason) })); if (!r) return null;
  const open = [], uid = r.v.redeemed_by;
  if (uid) for (const x of vchSections(r.v)) { await dropGrant(uid, x, grantId(r.k), "code revoked", now); if (await hasEntitlement(uid, x, now)) open.push(x); }
  await finishRevoke(r.k, r.v, now);
  return { code: await publicCode(r.k, r.v, now), already: !!r.same, open };
}
// ---- the tries: a limit shared by every server instance (the counters in acct.mjs live in one instance's memory), and a log for the owner.
// takeTry() counts a try BEFORE the code is looked at, with a conditional write, so many requests at once cannot slip past it.
export const TRY = { window: 15 * 60_000, max: 5, day: 20 }, ATT_DAYS = 90;
export async function takeTry(uid, now = Date.now()) {
  const db = await cdb(), k = `lim/${uid}`;
  for (let i = 0; i < 12; i++) {
    const cur = await db.getMeta(k), t = (cur?.data?.t || []).filter((x) => now - x < DAY).sort((a, b) => a - b), near = t.filter((x) => now - x < TRY.window);
    const wait = t.length >= TRY.day ? t[t.length - TRY.day] + DAY - now : near.length >= TRY.max ? near[near.length - TRY.max] + TRY.window - now : 0;
    if (wait > 0) return { ok: false, retry_min: Math.max(1, Math.ceil(wait / 60_000)) };
    if (await db.set(k, { t: [...t, now] }, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true })) return { ok: true, left: Math.max(0, Math.min(TRY.max - near.length, TRY.day - t.length) - 1) };
  }
  return { ok: false, retry_min: 1 };
}
export async function logTry(user, result, r = {}, now = Date.now()) {   // never the code itself, nor an address of the student's device
  const at = new Date(now).toISOString();
  await (await cdb()).set(`att/${at}-${crypto.randomBytes(4).toString("hex")}`, { at, user_id: user.id, email: user.email || "", result, code: r.tag || "", sections: r.sections || [] });
}
export async function listTries(limit = 200) {
  const db = await cdb(), keys = (await db.list("att/")).slice(-limit).reverse();
  return (await eachOf(keys, (k) => getListed(db, k))).filter(Boolean).map((a) => ({ at: a.at, email: a.email, result: a.result, code: a.code, sections: a.sections }));
}
export async function pruneTries(now = Date.now()) {   // the daily job
  const db = await cdb(), old = (await db.list("att/")).filter((k) => Date.parse(k.slice(4, 28)) < now - ATT_DAYS * DAY).slice(0, 500); for (const k of old) await db.del(k); return old.length;
}

// ---- prepaid seed codes (netlify/lib/seed.mjs; hashes in seed-codes.mjs, made offline by tools/codes/seed_codes.mjs). They need no
// Netlify setting: no VOUCHER_PEPPER, no ADMIN_EMAILS. Returns null when the code is not a seed code (the caller answers "invalid").
//   kind "sections": one account per code. The marker seed/<h> is written onlyIfNew in THIS deploy's commerce store (bindDeploy), like
//     vouchers and entitlements, so a code tried on a preview still works once in production. The grants come after the marker and
//     are idempotent (applyId seed:<h16>:<section>).
//   kind "owner": once ever. The marker seed-owner/<h> is in the ACCOUNTS store, which previews and production share, and the
//     flag owner: true is written on the user record with updateUser (ETag, retried: security review M2). isAdmin() honours it.
// Both markers get done: true only after the grants (or the flag) AND the audit entry (security review: seed codes replayed, or
// completed unaudited). So a resend by the same account
//   - after a finished redemption (done) answers already_yours and grants nothing: no extra days, however many grants came since;
//   - after one cut short by an error or a timeout (no done; also every marker written before this flag existed) finishes it
//     (idempotent grants, then the audit) and answers ok, like the first time.
// The audit entry's key comes from the claim (the marker's time and 16 hex characters of the hash) and is written onlyIfNew, so a
// finished redemption is logged once, even when two resends finish it at the same moment. It is written before done (at least once).
// The owner claim is logged in the shared ACCOUNTS store (audit-owner/<time>-<h16>), not in this deploy's commerce store: a claim made
// on a deploy preview makes the account owner in production too, so production's admin log must show it (security review); detail.store
// names the commerce store of the deploy where it was made. auditList() merges these entries in. Nothing is written into production's
// commerce store from a preview.
// The audit log gets the first 16 hex characters of the hash, never the code.
export async function redeemSeed(user, code, now = Date.now(), list = SEED_CODES) {
  const n = seedNorm(code); if (!n) return null;
  const h = seedHash(n), e = list.find((x) => x && x.h === h); if (!e) return null;
  const h16 = h.slice(0, 16), at = new Date(now).toISOString(), mark = { by: user.id, at, batch: String(e.batch || "") };
  if (e.kind === "owner") {
    const adb = await accountsDb(), k = `seed-owner/${h}`, c = await seedClaim(adb, k, mark, user.id); if (c.reason) return { ok: false, reason: c.reason };
    await updateUser(user.id, (x) => { if (x.owner === true) return false; x.owner = true; });   // also sets a flag lost half-way
    await adb.set(`audit-owner/${c.marker.at || at}-${h16}`, { admin: user.email, action: "owner_claim", target: user.email,
      detail: { code: h16, batch: mark.batch, store: storeName() }, at: new Date().toISOString() }, { onlyIfNew: true });
    await seedDone(adb, k);
    return { ok: true, kind: "owner", owner: true };
  }
  if (e.kind !== "sections") return null;
  const secs = [...new Set((e.sections || []).map(Number))].filter((s) => sectionById(s)), days = Number(e.days);
  if (!secs.length || !Number.isInteger(days) || days < 1 || days > 3650) return null;   // a malformed entry opens nothing
  const db = await cdb(), k = `seed/${h}`, c = await seedClaim(db, k, mark, user.id); if (c.reason) return { ok: false, reason: c.reason };
  const expires_at = {};
  for (const s of secs) expires_at[s] = (await grant(user.id, s, days, "seed", `seed:${h16}:${s}`, now)).entitlement.expires_at;
  await audit(user.email, "seed_redeem", user.email, { code: h16, batch: mark.batch, sections: secs, days, expires_at }, `${c.marker.at || at}-${h16}`);
  await seedDone(db, k);
  return { ok: true, kind: "sections", sections: secs, days, expires_at };
}
// the code's marker: {marker} when this account may go on (it just claimed the code, or its own claim is not done yet), else {reason}
async function seedClaim(store, k, mark, uid) {
  if (await store.set(k, mark, { onlyIfNew: true })) return { marker: mark };
  const m = await store.get(k);
  if (m?.by !== uid) return { reason: "used" };
  return m.done === true ? { reason: "already_yours" } : { marker: m };
}
// done: true on the marker, onlyIfMatch the ETag that was read (db.set answers true or false), retried; stops once another request set it
async function seedDone(store, k) {
  for (let i = 0; i < 8; i++) {
    const cur = await store.getMeta(k); if (!cur?.data || cur.data.done === true) return;
    if (await store.set(k, { ...cur.data, done: true }, { onlyIfMatch: cur.etag })) return;
  }
}
// POST /api/redeem: a peppered voucher first (only when VOUCHER_PEPPER is set), then the seed codes. Both misses answer the same
// "invalid", so the answer never says which kind of code was tried. Without the pepper no activation code can be looked up: one written
// like ours (BRJS-…) answers "not_configured" instead.
export async function redeemCode(user, code, now = Date.now(), list = SEED_CODES) {
  let v = null;
  if (env("VOUCHER_PEPPER").length >= 16) { v = await redeemVoucher(user, code, now); if (v.reason !== "invalid") return v; }
  return (await redeemSeed(user, code, now, list)) || v || { ok: false, reason: /^BRJS/i.test(asciiDigits(code).replace(/[^A-Za-z0-9]/g, "")) ? "not_configured" : "invalid" };   // no pepper: an activation code may well be right, so never "wrong"
}

// ---- audit log and progress
// `once`: a key the caller fixes for an action that must be logged once (a seed code's redemption): written onlyIfNew, a repeat is a no-op
export async function audit(admin, action, target, detail = {}, once = "") {
  const at = new Date().toISOString();
  await (await cdb()).set(`audit/${once || `${at}-${crypto.randomBytes(4).toString("hex")}`}`, { admin, action, target, detail, at }, once ? { onlyIfNew: true } : {});
}
// the admin log, newest first: this deploy's audit/ entries and the owner claims of every deploy (audit-owner/ in the shared accounts store)
export async function auditList(limit = 200) {
  const db = await cdb(), adb = await accountsDb(), out = [];
  for (const k of (await db.list("audit/")).slice(-limit).reverse()) out.push(await getListed(db, k));   // an entry that cannot be read is skipped (acct.mjs getListed)
  for (const k of (await adb.list("audit-owner/")).slice(-limit).reverse()) out.push(await getListed(adb, k));
  return out.filter(Boolean).sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))).slice(0, limit);
}
const PROG_MAX = 60_000;
export async function getProgress(uid) { return (await (await cdb()).get(`prog/${uid}`)) || { lessons: {}, parts: [], badges: [], days: [] }; }
// merge (never lose what another device saved): lessons by latest time, sets by union
export async function mergeProgress(uid, inc) {
  const db = await cdb();
  for (let i = 0; i < 8; i++) {
    const cur = await db.getMeta(`prog/${uid}`); const p = cur?.data || { lessons: {}, parts: [], badges: [], days: [] };
    for (const [id, v] of Object.entries(inc.lessons || {})) { if (!/^[EP]\d{3}$|^L[\w-]{1,40}$/.test(id) || typeof v !== "object") continue;
      const o = p.lessons[id]; if (!o || (v.at || 0) > (o.at || 0)) p.lessons[id] = { done: !!v.done, score: Math.max(0, Math.min(100, Number(v.score) || 0)), at: Number(v.at) || Date.now() }; }
    const uni = (a, b, re) => [...new Set([...(a || []), ...((b || []).filter((x) => typeof x === "string" && re.test(x)))])];
    p.parts = uni(p.parts, inc.parts, /^[a-z0-9_]{1,60}$/); p.badges = uni(p.badges, inc.badges, /^[a-z0-9_-]{1,40}$/); p.days = uni(p.days, inc.days, /^\d{4}-\d{2}-\d{2}$/).slice(-400);
    if (JSON.stringify(p).length > PROG_MAX) return { ok: false, reason: "too_large" };
    if (await db.set(`prog/${uid}`, p, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true })) return { ok: true, progress: p };
  }
  return { ok: false, reason: "conflict" };
}
// reminders before a section closes (written by the daily job, read by the page): one for each section, only while its end is still the one the
// reminder was written for (another code may have opened it for longer since), with the days left today
export async function noticesOf(uid, now = Date.now()) {
  const db = await cdb(), out = new Map();
  for (const k of await db.list(`note/${uid}/`)) { const n = await getListed(db, k); if (!n || out.has(n.section_id)) continue;
    const e = await getEntitlement(uid, n.section_id); if (isLive(e, now) && endsAt(e) === n.expires_at) out.set(n.section_id, { ...n, days_left: Math.ceil((Date.parse(n.expires_at) - now) / DAY) }); }
  return [...out.values()];
}
