// ZainCash payment gateway v2 (https://docs.zaincash.iq/). IQD only.
// Built from the brief (docs/BRIEF.md): OAuth2 client_credentials at POST /oauth2/token (scopes payment:read payment:write reverse:write),
// POST /api/v2/payment-gateway/transaction/init with a unique externalReferenceId -> redirectUrl,
// GET /api/v2/payment-gateway/transaction/inquiry/{transactionId}, POST /api/v2/payment-gateway/transaction/reverse,
// return to successUrl?token=JWT or failureUrl?token=JWT (HS256 with the API key), webhooks STATUS_CHANGED / REFUND_COMPLETED / REFUND_FAILED.
// The docs site is not reachable from the build environment: request/response FIELD NAMES below other than those are best guesses,
// gathered in FIELDS so one edit fixes them (TODO-VERIFY.md §ZainCash v2). Safety does not depend on them: nothing is granted
// unless the inquiry call reports a completed payment whose amount, currency and reference match the stored payment.
import crypto from "node:crypto"; import { env } from "../acct.mjs";
export const name = "zaincash";
const BASE = () => env("ZAINCASH_V2_BASE") || (env("ZAINCASH_V2_ENV") === "production" ? "https://pg-api.zaincash.iq" : "https://pg-api-uat.zaincash.iq");
export const enabled = () => !!(env("ZAINCASH_CLIENT_ID") && env("ZAINCASH_CLIENT_SECRET") && env("ZAINCASH_API_KEY"));
export const FIELDS = {   // TODO-VERIFY against docs.zaincash.iq
  init: (p, urls, lang) => ({ amount: p.amount, currency: "IQD", externalReferenceId: p.ref, orderId: p.ref, successUrl: urls.success, failureUrl: urls.failure, language: lang || "ar",
    serviceType: "Birjis section " + p.section_id }),
  redirect: (r) => r.redirectUrl || r.data?.redirectUrl, txnId: (r) => r.transactionId || r.id || r.data?.transactionId,
  status: (r) => String(r.status || r.data?.status || "").toUpperCase(), amount: (r) => Number(r.amount ?? r.data?.amount), ref: (r) => r.externalReferenceId || r.data?.externalReferenceId,
  paid: ["SUCCESS", "COMPLETED", "PAID"], failed: ["FAILED", "CANCELLED", "EXPIRED", "DECLINED", "REVERSED"],
};
let tok = null;
async function token(fetchImpl = fetch) {
  if (tok && tok.exp > Date.now() + 30_000) return tok.v;
  const body = new URLSearchParams({ grant_type: "client_credentials", client_id: env("ZAINCASH_CLIENT_ID"), client_secret: env("ZAINCASH_CLIENT_SECRET"), scope: "payment:read payment:write reverse:write" });
  const r = await fetchImpl(BASE() + "/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body });
  if (!r.ok) throw new Error("zaincash_token_" + r.status); const j = await r.json();
  tok = { v: j.access_token, exp: Date.now() + (Number(j.expires_in) || 300) * 1000 }; return tok.v;
}
async function call(method, path, body) {
  const r = await fetch(BASE() + path, { method, headers: { authorization: "Bearer " + (await token()), "content-type": "application/json", accept: "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`zaincash_${r.status}`); return j;
}
export async function createPayment({ payment, returnUrls, lang }) {
  const j = await call("POST", "/api/v2/payment-gateway/transaction/init", FIELDS.init(payment, returnUrls, lang));
  const redirectUrl = FIELDS.redirect(j); if (!redirectUrl || !/^https:\/\//.test(redirectUrl)) throw new Error("zaincash_no_redirect");
  return { redirectUrl, txn: FIELDS.txnId(j) || null };
}
// HS256 JWT check with the API key (constant-time), expiry respected
export function verifyJwt(t, secret = env("ZAINCASH_API_KEY")) {
  const [h, p, s] = String(t || "").split("."); if (!h || !p || !s || !secret) throw new Error("bad_token");
  const head = JSON.parse(Buffer.from(h, "base64url")); if (head.alg !== "HS256") throw new Error("bad_alg");
  const want = crypto.createHmac("sha256", secret).update(h + "." + p).digest(); const got = Buffer.from(s, "base64url");
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) throw new Error("bad_signature");
  const body = JSON.parse(Buffer.from(p, "base64url")); if (body.exp && body.exp * 1000 < Date.now()) throw new Error("expired"); return body;
}
export async function verifyReturn(url) {
  const c = verifyJwt(url.searchParams.get("token"));
  return { ref: c.externalReferenceId || c.orderId || c.data?.externalReferenceId, txn: c.transactionId || c.id || c.data?.transactionId, signed: true };
}
// webhook: signed like the return (JWT in the body or the Authorization header); either way it is only a signal and the inquiry decides
export async function verifyWebhook(req, raw) {
  let b = {}; try { b = JSON.parse(raw); } catch {}
  const t = b.token || (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""); const c = verifyJwt(t);
  const d = c.data || c; return { eventId: d.eventId || c.eventId || b.eventId, ref: d.externalReferenceId, txn: d.transactionId, kind: d.eventType || c.eventType || "STATUS_CHANGED", signed: true };
}
export async function getStatus(payment) {
  if (!payment.provider_txn_id) return { status: "pending" };
  const j = await call("GET", "/api/v2/payment-gateway/transaction/inquiry/" + encodeURIComponent(payment.provider_txn_id));
  const s = FIELDS.status(j);
  return { status: FIELDS.paid.includes(s) ? "paid" : FIELDS.failed.includes(s) ? "failed" : "pending", amount: FIELDS.amount(j), currency: "IQD", txn: payment.provider_txn_id, ref: FIELDS.ref(j) || undefined };
}
export async function refund(payment) { await call("POST", "/api/v2/payment-gateway/transaction/reverse", { transactionId: payment.provider_txn_id, reason: "refund" }); return { ok: true }; }
