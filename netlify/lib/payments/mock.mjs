// Mock gateway for deploy previews, branch deploys, `netlify dev` (with PAYMENTS_MOCK=1) and the tests. Never in production, and never
// when the deploy context is unknown. Previews write to their own commerce store (commerce.mjs bindDeploy), so a mock payment there
// cannot unlock anything on the real site.
// Its "bank" lives in the commerce store (mock/<ref>), its return links and webhooks are signed with an HMAC of SESSION_SECRET,
// and its page offers: pay, fail, pay a different amount (tampering) — so success, failure, repeats and tampering can all be shown.
import crypto from "node:crypto"; import { env } from "../acct.mjs"; import { cdb } from "../commerce.mjs";
export const name = "mock";
export const enabled = (ctx = {}) => ["deploy-preview", "branch-deploy"].includes(ctx.deployContext) || (ctx.deployContext === "dev" && env("PAYMENTS_MOCK") === "1");
const key = () => crypto.createHash("sha256").update("mock-gateway:" + env("SESSION_SECRET")).digest();
export const sign = (s) => crypto.createHmac("sha256", key()).update(s).digest("base64url");
const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
export async function createPayment({ payment, returnUrls }) {
  await (await cdb()).set(`mock/${payment.ref}`, { status: "pending", amount: payment.amount, currency: payment.currency, back: returnUrls.success });
  return { redirectUrl: `/api/payments/mock/page?ref=${encodeURIComponent(payment.ref)}&sig=${sign("page:" + payment.ref)}`, txn: "MOCK-" + payment.ref };
}
// the buyer's choice on the mock page (POST from the page itself, with the page's signature)
export async function complete(ref, sig, result) {
  if (!eq(sig, sign("page:" + ref))) return null;
  const db = await cdb(), t = await db.get(`mock/${ref}`); if (!t || t.status !== "pending") return t;
  const amount = result === "tamper" ? Number(t.amount) - 1000 : t.amount;
  const next = { ...t, status: result === "fail" ? "failed" : "paid", amount };
  await db.set(`mock/${ref}`, next); return next;
}
export const returnLink = (ref) => `/api/payments/return/mock?ref=${encodeURIComponent(ref)}&token=${sign("ret:" + ref)}`;
export async function verifyReturn(url) {
  const ref = url.searchParams.get("ref") || "", token = url.searchParams.get("token") || "";
  if (!ref || !eq(token, sign("ret:" + ref))) throw new Error("bad_signature");
  return { ref, txn: "MOCK-" + ref, signed: true };
}
export async function verifyWebhook(req, raw) {
  const sig = req.headers.get("x-mock-signature") || ""; if (!eq(sig, sign("wh:" + raw))) throw new Error("bad_signature");
  const b = JSON.parse(raw); return { eventId: b.eventId, ref: b.ref, txn: "MOCK-" + b.ref, kind: b.kind || "STATUS_CHANGED", signed: true };
}
export async function getStatus(payment) {
  const t = await (await cdb()).get(`mock/${payment.ref}`); if (!t) return { status: "pending" };
  return { status: t.status, amount: t.amount, currency: t.currency, txn: "MOCK-" + payment.ref, ref: payment.ref };
}
export async function refund(payment) { const db = await cdb(), t = await db.get(`mock/${payment.ref}`); if (t) await db.set(`mock/${payment.ref}`, { ...t, status: "refunded" }); return { ok: true }; }
