// Qi Card payment gateway (https://developers-gate.qi.iq/docs/getting-started/payment-gateway-intro). 3-D Secure card payments.
// From the brief and the docs' public pages: every request carries X-Terminal-Id; auth Basic (or signature); sandbox base
// https://uat-sandbox-3ds-api.qi.iq/api/v1; Create Payment returns paymentId + formUrl; signed webhooks to notificationUrl are the
// source of truth (header X-Signature: base64 RSA-SHA256 by the gateway's key); finishPaymentUrl is never trusted: Get Payment Status decides.
// Not verified from inside this environment (docs host blocked): body field names and the exact signed string — TODO-VERIFY.md §QiCard.
// Safety does not depend on them: a webhook only triggers a status query, and only a matching status grants.
import crypto from "node:crypto"; import { env } from "../acct.mjs";
export const name = "qicard";
const BASE = () => env("QICARD_BASE") || "https://uat-sandbox-3ds-api.qi.iq/api/v1";
// In production (and when the deploy context is unknown) only with QICARD_PUBLIC_KEY: without it webhooks are unauthenticated (security review M3).
export const enabled = (ctx = {}) => !!(env("QICARD_TERMINAL_ID") && env("QICARD_USERNAME") && env("QICARD_PASSWORD")) &&
  (!!env("QICARD_PUBLIC_KEY") || ["deploy-preview", "branch-deploy", "dev"].includes(ctx.deployContext));
const headers = () => ({ "content-type": "application/json", accept: "application/json", "X-Terminal-Id": env("QICARD_TERMINAL_ID"),
  authorization: "Basic " + Buffer.from(env("QICARD_USERNAME") + ":" + env("QICARD_PASSWORD")).toString("base64") });
async function call(method, path, body) {
  const r = await fetch(BASE() + path, { method, headers: headers(), body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error("qicard_" + r.status); return j;
}
export const FIELDS = {   // TODO-VERIFY against developers-gate.qi.iq
  create: (p, urls, lang) => ({ requestId: p.ref, amount: Number(p.amount), currency: "IQD", locale: lang === "en" ? "en_US" : "ar_IQ", finishPaymentUrl: urls.success, notificationUrl: urls.notify,
    customerInfo: { email: urls.email || undefined }, additionalInfo: { section: String(p.section_id) } }),
  paid: ["SUCCESS", "AUTHENTICATED_PAID", "PAID"], failed: ["FAILED", "DECLINED", "CANCELED", "CANCELLED", "EXPIRED", "AUTHENTICATION_FAILED"],
};
export async function createPayment({ payment, returnUrls, lang }) {
  const j = await call("POST", "/payment", FIELDS.create(payment, returnUrls, lang));
  if (!j.formUrl || !/^https:\/\//.test(j.formUrl)) throw new Error("qicard_no_form"); return { redirectUrl: j.formUrl, txn: j.paymentId };
}
// unsigned: the status query decides, and its paymentId is never bound to a payment (signed: false)
export async function verifyReturn(url) { return { ref: url.searchParams.get("ref") || "", txn: url.searchParams.get("paymentId") || "", signed: false }; }
// X-Signature check when the public key is configured (string format from a third-party SDK: paymentId|amount|currency|creationDate|status)
export function signedString(b) { const v = (x) => (x === null || x === undefined || x === "" ? "-" : String(x)); return [v(b.paymentId), b.amount == null ? "-" : Number(b.amount).toFixed(2), v(b.currency), v(b.creationDate), v(b.status)].join("|"); }
export async function verifyWebhook(req, raw) {
  const b = JSON.parse(raw), pub = env("QICARD_PUBLIC_KEY").replace(/\\n/g, "\n");
  if (pub) { const sig = req.headers.get("x-signature") || ""; const ok = crypto.verify("sha256", Buffer.from(signedString(b)), pub, Buffer.from(sig, "base64")); if (!ok) throw new Error("bad_signature"); }
  return { eventId: `${b.paymentId}:${b.status}`, ref: b.requestId, txn: b.paymentId, kind: "STATUS_CHANGED", signed: !!pub };
}
export async function getStatus(payment) {
  if (!payment.provider_txn_id) return { status: "pending" };
  const j = await call("GET", "/payment/" + encodeURIComponent(payment.provider_txn_id) + "/status"); const s = String(j.status || "").toUpperCase();
  return { status: FIELDS.paid.includes(s) ? "paid" : FIELDS.failed.includes(s) ? "failed" : "pending", amount: Number(j.amount), currency: String(j.currency || "IQD"), txn: payment.provider_txn_id, ref: j.requestId || undefined };
}
export async function refund(payment) { await call("POST", "/payment/" + encodeURIComponent(payment.provider_txn_id) + "/refund", { amount: Number(payment.amount) }); return { ok: true }; }
