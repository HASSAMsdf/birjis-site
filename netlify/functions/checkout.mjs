// POST /api/checkout {section, provider}: the browser sends a section id only; the price comes from config/pricing.json on the server.
import { bindDeploy as C_bind } from "../lib/commerce.mjs";
import { json, currentUser, sameOrigin, tooMany, isTester, paymentsOn } from "../lib/acct.mjs";
import * as C from "../lib/commerce.mjs"; import { adapter } from "../lib/payments/index.mjs"; import { sectionReady } from "../lib/ready.mjs";
export const config = { path: "/api/checkout", rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] } };
export default async (req, context) => {
  try {
    if (req.method !== "POST") return json(405, { error: "method" });
    if (!sameOrigin(req)) return json(403, { error: "origin" });
    if (!paymentsOn()) return json(410, { error: "payments_off" });   // the owner's decision: access by activation codes (config/access.json)
    C_bind(context); const u = await currentUser(req); if (!u) return json(401, { error: "signin" });
    if (tooMany("co:" + u.id, 6, 10 * 60_000)) return json(429, { error: "slow_down" });
    const b = await req.json().catch(() => ({})); const sec = C.sectionById(b.section); if (!sec) return json(400, { error: "section" });
    const price = C.priceOf(sec.id); if (!price.sales_enabled) return json(409, { error: "sales_disabled" });
    // nothing published for this section in this deploy's paid bundle yet (e.g. every Cessna lesson still a draft): do not take money (R080)
    if (!sectionReady(sec.id)) return json(409, { error: "section_not_ready" });
    const ctx = { deployContext: context?.deploy?.context || process.env.CONTEXT || "" };
    const prov = String(b.provider || ""), a = adapter(prov); if (!a || !a.enabled(ctx)) return json(400, { error: "provider" });
    // the mock gateway (previews only) "pays" for free: only the admin and the MOCK_TESTERS may use it, or a preview would give away every paid lesson
    if (prov === "mock" && !isTester(u)) return json(403, { error: "mock_testers_only" });
    const p = await C.createPaymentRecord({ user: u, sec: sec.id, provider: prov, amount: price.iqd, currency: "IQD" });
    const origin = new URL(req.url).origin;
    const urls = { success: `${origin}/api/payments/return/${prov}?ref=${encodeURIComponent(p.ref)}`, failure: `${origin}/api/payments/return/${prov}?ref=${encodeURIComponent(p.ref)}`,
      notify: `${origin}/api/webhooks/${prov}`, email: u.email };
    let r; try { r = await a.createPayment({ payment: p, user: u, section: sec, returnUrls: urls, lang: b.lang }); }
    catch (e) { await C.settlePayment(p.ref, { status: "failed", failure: "gateway_error" }); return json(502, { error: "gateway" }); }
    // Qi Card's return is unsigned, so its payment id must come from Create Payment itself (security review M3)
    if (prov === "qicard" && !r.txn) { await C.settlePayment(p.ref, { status: "failed", failure: "qicard_no_payment_id" }); return json(502, { error: "qicard_no_payment_id" }); }
    if (r.txn) { await C.setPaymentTxn(p.ref, r.txn); await (await C.cdb()).set(`txn/${prov}/${r.txn}`, { ref: p.ref }); }
    return json(200, { ref: p.ref, redirectUrl: r.redirectUrl });
  } catch (e) { console.error("checkout", e?.message); return json(500, { error: "server" }); }
};
