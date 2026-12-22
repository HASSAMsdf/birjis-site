// v2 sections and payments (no money is decided here without the gateway's own status query; see netlify/lib/commerce.mjs):
//   GET  /api/sections                    sections with prices (USD + IQD from the server) and the signed-in user's entitlements
//   GET  /api/account                     the account page: entitlements, payments, reminders, progress
//   GET  /api/payments/status?ref=        poll after paying (also settles a pending payment by asking the gateway)
//   GET  /api/payments/return/:provider   the gateway sends the buyer back here (signed token checked, then the status query decides)
//   POST /api/webhooks/:provider          gateway notifications (signature checked, repeated events ignored, then the status query decides)
//   GET|PUT /api/progress                 "my journey" synced for signed-in users (merged, never overwritten)
//   GET  /api/payments/mock/page, POST /api/payments/mock/complete   the mock gateway (PAYMENTS_MOCK=1, never in production)
import { bindDeploy as C_bind } from "../lib/commerce.mjs";
import { json, currentUser, sameOrigin, tooMany, isTester, keyOk, paymentsOn } from "../lib/acct.mjs";
import * as C from "../lib/commerce.mjs"; import { adapter, enabledProviders } from "../lib/payments/index.mjs"; import { sectionReady } from "../lib/ready.mjs";
export const config = { path: ["/api/sections", "/api/account", "/api/payments/*", "/api/webhooks/*", "/api/progress"], rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] } };
// ready:false = nothing published to sell yet in this deploy (R080): the page shows «قريباً» and checkout refuses it
const sectionsOut = () => C.publicSections().map((s) => ({ ...s, ready: sectionReady(s.id) }));
const ctxOf = (context) => ({ deployContext: context?.deploy?.context || process.env.CONTEXT || "" });
// the gateways offered to this visitor (the mock one, on previews only, to the admin and the MOCK_TESTERS only; checkout.mjs enforces it)
const providersFor = (u, ctx) => !paymentsOn() ? [] : enabledProviders(ctx).filter((p) => p !== "fib" && p !== "paytabs" && (p !== "mock" || isTester(u)));
export async function userOf(req) { const u = await currentUser(req); if (u) { try { await C.migrateLegacy(u); } catch {} } return u; }   /* marker in this store (L2) */
const html = (status, body) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export async function checkPayment(p, ctx, opts = {}) {   // ask the gateway, then settle (idempotent); opts.beforeGrant: see settlePayment
  if (p.status !== "pending") return { ok: p.status === "paid", payment: p };
  const a = adapter(p.provider); if (!a || !a.enabled(ctx)) return { ok: false, reason: "provider_off", payment: p };
  let seen; try { seen = await a.getStatus(p); } catch (e) { return { ok: false, reason: "gateway_error", payment: p }; }
  if (seen.status === "pending") return { ok: false, reason: "still_pending", payment: p };
  return C.settlePayment(p.ref, seen, Date.now(), opts);
}

export default async (req, context) => {
  C_bind(context);
  const url = new URL(req.url), path = url.pathname.replace(/\/+$/, ""), ctx = ctxOf(context);
  try {
    if (path === "/api/sections") {
      const u = await userOf(req);
      return json(200, { sections: sectionsOut(), providers: providersFor(u, ctx), ent: u ? await C.entitlementsOf(u.id) : null });
    }
    if (path === "/api/account") {
      const u = await userOf(req); if (!u) return json(401, { error: "signin" });
      return json(200, { email: u.email, name: u.name || "", sections: sectionsOut(), ent: await C.entitlementsOf(u.id), ...(paymentsOn() ? { payments: await C.paymentsOf(u.id) } : { codes_only: true }),
        notices: await C.noticesOf(u.id), progress: await C.getProgress(u.id), providers: providersFor(u, ctx) });
    }
    if (path === "/api/progress") {
      const u = await userOf(req); if (!u) return json(401, { error: "signin" });
      if (req.method === "GET") return json(200, await C.getProgress(u.id));
      if (req.method !== "PUT" || !sameOrigin(req)) return json(405, { error: "method" });
      if (tooMany("prog:" + u.id, 30, 60_000)) return json(429, { error: "slow_down" });
      const body = await req.json().catch(() => null); if (!body || typeof body !== "object") return json(400, { error: "bad_json" });
      const r = await C.mergeProgress(u.id, body); return json(r.ok ? 200 : 413, r.ok ? r.progress : { error: r.reason });
    }
    /* payments are switched off (config/access.json): no return page, webhook, status poll or mock gateway settles anything, so none can open a
       section. The code below stays as it is for the day the owner switches them on again */
    if (/^\/api\/(payments|webhooks)\//.test(path) && !paymentsOn()) return json(410, { error: "payments_off" });
    if (path === "/api/payments/status") {
      const u = await userOf(req); if (!u) return json(401, { error: "signin" });
      const p = await C.getPayment(url.searchParams.get("ref") || ""); if (!p || p.user_id !== u.id) return json(404, { error: "not_found" });
      const r = await checkPayment(p, ctx); const now = await C.getPayment(p.ref);
      return json(200, { ref: now.ref, status: now.status, section_id: now.section_id, ent: await C.entitlementsOf(u.id), reason: r.ok ? undefined : r.reason });
    }
    let m = path.match(/^\/api\/payments\/return\/([a-z]+)$/);
    if (m) {
      const a = adapter(m[1]); if (!a || !a.enabled(ctx)) return json(404, { error: "provider_off" });
      let got; try { got = await a.verifyReturn(url); } catch { return Response.redirect(new URL("/account?pay=invalid", url), 302); }
      const p = got.ref ? await C.getPayment(got.ref) : null; if (!p || p.provider !== m[1]) return Response.redirect(new URL("/account?pay=unknown", url), 302);
      if (got.txn && got.signed === true && !p.provider_txn_id) await C.setPaymentTxn(p.ref, got.txn);   /* never from an unsigned return (M3) */
      const r = await checkPayment(await C.getPayment(p.ref), ctx);
      return Response.redirect(new URL(`/account?ref=${encodeURIComponent(p.ref)}&pay=${r.ok ? "paid" : r.reason === "still_pending" ? "pending" : "failed"}`, url), 302);
    }
    m = path.match(/^\/api\/webhooks\/([a-z]+)$/);
    if (m) {
      if (req.method !== "POST") return json(405, { error: "method" });
      const a = adapter(m[1]); if (!a || !a.enabled(ctx)) return json(404, { error: "provider_off" });
      const raw = (await req.text()).slice(0, 64_000); let ev;
      /* the order of CLAUDE.md: verify -> load the payment -> gateway status + compare amount/currency/user -> event onlyIfNew -> grant (ETag) -> 200.
         The event is recorded only once the payment's status is final, so a retry of an event that came too early still gets through (L3). */
      try { ev = await a.verifyWebhook(req, raw); } catch { return json(401, { error: "bad_signature" }); }
      /* the event id and the transaction become keys (wh/..., txn/...), and an unsigned Qi webhook (preview, no key) chooses them: one that
         could not be a key (../, %2e, \, ?, #: acct.mjs keyOk) is refused before any Blobs request; a bad ref is no payment (getPayment) */
      if (ev.eventId && !keyOk(C.eventKey(m[1], ev.eventId))) return json(400, { error: "bad_event" });
      if (await C.eventSeen(m[1], ev.eventId)) return json(200, { ok: true, duplicate: true });
      let ref = ev.ref; if (!ref && ev.txn && keyOk(`txn/${m[1]}/${ev.txn}`)) ref = (await (await C.cdb()).get(`txn/${m[1]}/${ev.txn}`))?.ref;
      const p = ref ? await C.getPayment(ref) : null; if (!p || p.provider !== m[1]) return json(200, { ok: true, ignored: "unknown_payment" });
      if (ev.txn && ev.signed === true && !p.provider_txn_id) await C.setPaymentTxn(p.ref, ev.txn);   /* never from an unsigned webhook (M3) */
      let marked = null; const mark = async () => (marked ??= await C.firstTimeEvent(m[1], ev.eventId, raw));
      if (ev.kind === "REFUND_COMPLETED") { if (!(await mark())) return json(200, { ok: true, duplicate: true }); await C.refundPayment(p.ref, "gateway refund"); return json(200, { ok: true }); }
      const r = await checkPayment(await C.getPayment(p.ref), ctx, { beforeGrant: mark });
      if (r.reason === "duplicate_event") return json(200, { ok: true, duplicate: true });
      const after = await C.getPayment(p.ref); if (["paid", "failed", "refunded"].includes(after.status)) await mark();   /* final already before this event */
      return json(200, { ok: true, status: after.status });
    }
    if (path === "/api/payments/mock/page" || path === "/api/payments/mock/complete") {
      const a = adapter("mock"); if (!a.enabled(ctx)) return json(404, { error: "provider_off" });
      if (path.endsWith("/page")) {
        const ref = url.searchParams.get("ref") || "", sig = url.searchParams.get("sig") || "", p = await C.getPayment(ref); if (!p) return json(404, { error: "not_found" });
        const btn = (r, t, c) => `<button name="result" value="${r}" style="display:block;width:100%;margin:10px 0;padding:14px;border-radius:12px;border:0;font:inherit;font-size:17px;background:${c};color:#fff">${t}</button>`;
        return html(200, `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>بوابة دفع تجريبية</title>
<body style="font-family:system-ui,sans-serif;background:#0f1720;color:#e8eef5;max-width:420px;margin:40px auto;padding:16px"><h1 style="font-size:20px">بوابة دفع تجريبية (Mock)</h1>
<p>هذه ليست بوابة حقيقية ولا تُسحب أي أموال. المرجع: <bdi>${esc(ref)}</bdi>. المبلغ: <bdi>${esc(p.amount)} IQD</bdi></p>
<form method="post" action="/api/payments/mock/complete"><input type="hidden" name="ref" value="${esc(ref)}"><input type="hidden" name="sig" value="${esc(sig)}">
${btn("paid", "ادفع (نجاح)", "#1f8f5f")}${btn("fail", "ارفض الدفع (فشل)", "#a33")}${btn("tamper", "ادفع مبلغاً مختلفاً (تلاعب)", "#8a6d1f")}</form></body></html>`);
      }
      if (req.method !== "POST") return json(405, { error: "method" });
      const f = await req.formData(); const ref = String(f.get("ref") || ""), t = await a.complete(ref, String(f.get("sig") || ""), String(f.get("result") || ""));
      if (!t) return json(403, { error: "bad_signature" });
      return Response.redirect(new URL(a.returnLink(ref), url), 303);
    }
    return json(404, { error: "not_found" });
  } catch (e) { console.error("commerce", e?.message); return json(500, { error: "server" }); }
};
