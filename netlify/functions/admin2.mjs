// /api/admin2/*: section grants, vouchers, payments and reconciliation. Admin = an email in ADMIN_EMAILS with a verified identity
// (linked to Google, or the user id in ADMIN_IDS: netlify/lib/acct.mjs isAdmin), checked on the server
// for every request; every change is written to the audit log (audit/...).
//   GET  /api/admin2/user?email=      entitlements + payments of a user
//   POST /api/admin2/grant  {email, section, days}            add days (expires_at = max(expires_at, now) + days)
//   POST /api/admin2/expiry {email, section, date, reason}    set an exact end date (shorten or lengthen)
//   POST /api/admin2/revoke {email, section, reason}
//   GET  /api/admin2/codes            every activation code with its status (unused / active / revoked / expired), never its text
//   POST /api/admin2/codes {sections|section, count, days (null = for ever), use_by, note}  -> the new codes, shown this once
//   POST /api/admin2/codes/note {id, note}      POST /api/admin2/codes/revoke {id, reason}   (closes what the code opened too)
//   POST /api/admin2/codes/find {code}  which row is this code? (a student sends it: hashed here, never stored or logged)
//   GET  /api/admin2/tries            the last tries to activate a code: when, who, the result
//   POST /api/admin2/vouchers {section, days, count, expires_at}  -> CSV of new codes (shown once)
//   GET  /api/admin2/payments[?status=pending]   POST /api/admin2/reconcile {ref}   POST /api/admin2/refund {ref, reason}
//   GET  /api/admin2/audit   this deploy's audit/ entries and every owner claim (audit-owner/ in the shared accounts store), newest first
import { bindDeploy as C_bind } from "../lib/commerce.mjs";
import { json, currentUser, isAdmin, sameOrigin, db, normEmail, keyOk, getListed, paymentsOn } from "../lib/acct.mjs";
import * as C from "../lib/commerce.mjs"; import { adapter } from "../lib/payments/index.mjs"; import { checkPayment } from "./commerce.mjs";
export const config = { path: "/api/admin2/*", rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] } };
// an e-mail that cannot be a storage key (../, %2e, \, ?, #: acct.mjs keyOk) is no user: 404, never a Blobs request for another key
const userByEmail = async (email) => { const s = await db(), k = "e/" + normEmail(email); const r = keyOk(k) && (await s.get(k)); return r ? s.get("u/" + r.id) : null; };
export default async (req, context) => {
  try {
    C_bind(context); const me = await currentUser(req); if (!me) return json(401, { error: "signin" }); if (!isAdmin(me)) return json(403, { error: "admin_only" });
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, ""), ctx = { deployContext: context?.deploy?.context || process.env.CONTEXT || "" };
    if (req.method === "GET") {
      if (path === "/api/admin2/user") { const u = await userByEmail(url.searchParams.get("email")); if (!u) return json(404, { error: "no_user" });
        return json(200, { email: u.email, ent: await C.entitlementsOf(u.id), payments: await C.paymentsOf(u.id) }); }
      if (path === "/api/admin2/payments") { const st = url.searchParams.get("status"); const s = await C.cdb();
        const keys = st === "pending" ? (await s.list("pend/")).map((k) => "pay/" + k.slice(5)) : (await s.list("pay/")).slice(-300);
        const out = []; for (const k of keys) { const p = await getListed(s, k); if (p && (!st || p.status === st)) out.push(p); } return json(200, { payments: out.reverse() }); }
      if (path === "/api/admin2/codes") return json(200, await C.listVouchers());
      if (path === "/api/admin2/tries") return json(200, { tries: await C.listTries(300) });
      if (path === "/api/admin2/audit") return json(200, { audit: await C.auditList(300) });
      return json(404, { error: "not_found" });
    }
    if (req.method !== "POST" || !sameOrigin(req)) return json(405, { error: "method" });
    const b = await req.json().catch(() => ({}));
    if (["/api/admin2/grant", "/api/admin2/expiry", "/api/admin2/revoke"].includes(path)) {
      const u = await userByEmail(b.email); if (!u) return json(404, { error: "no_user" }); const sec = C.sectionById(b.section); if (!sec) return json(400, { error: "section" });
      if (path.endsWith("/grant")) { const days = b.days === null ? null : Math.max(1, Math.min(3650, Number(b.days) | 0)); const g = await C.grant(u.id, sec.id, days, "admin", null);
        await C.audit(me.email, "grant", u.email, { section: sec.id, days, expires_at: g.entitlement.expires_at }); }
      else if (path.endsWith("/expiry")) { const t = Date.parse(b.date); if (!t) return json(400, { error: "date" }); const e = await C.setExpiry(u.id, sec.id, t, "admin", String(b.reason || "").slice(0, 200));
        await C.audit(me.email, "set_expiry", u.email, { section: sec.id, expires_at: e.expires_at, reason: b.reason || "" }); }
      else { await C.revoke(u.id, sec.id, String(b.reason || "").slice(0, 200)); await C.audit(me.email, "revoke", u.email, { section: sec.id, reason: b.reason || "" }); }
      return json(200, { email: u.email, ent: await C.entitlementsOf(u.id) });
    }
    if (path === "/api/admin2/codes") {
      const count = Number(b.count ?? 1), days = b.days == null ? null : Number(b.days), secs = (Array.isArray(b.sections) ? b.sections : [b.section]).map(Number);
      const useBy = b.use_by ? Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(b.use_by) ? b.use_by + "T23:59:59+03:00" : b.use_by) : null;   // the last day itself still works (Baghdad time)
      if (!Number.isInteger(count) || count < 1 || count > 500) return json(400, { error: "count" });
      if (days !== null && (!Number.isInteger(days) || days < 1 || days > 3650)) return json(400, { error: "days" });
      if (!secs.length || !secs.every((s) => C.sectionById(s))) return json(400, { error: "section" });
      if (b.use_by && !(useBy > Date.now())) return json(400, { error: "date" });
      let r; try { r = await C.makeVouchers({ admin: me.email, sections: secs, days, count, note: b.note, expiresAt: useBy ? new Date(useBy).toISOString() : null }); }
      catch (e) { if (e.message.includes("PEPPER")) return json(503, { error: "not_configured" }); throw e; }
      await C.audit(me.email, "codes_make", r.batch, { count: r.codes.length, asked: count, sections: secs, days, ids: r.ids.slice(0, 20) });
      return json(200, { batch: r.batch, sections: [...new Set(secs)], short: r.short, codes: r.codes.map((code, i) => ({ code, id: r.ids[i] })) });
    }
    if (path === "/api/admin2/codes/find") { let c; try { c = await C.findVoucher(String(b.code || "").slice(0, 200)); } catch (e) { if (e.message.includes("PEPPER")) return json(503, { error: "not_configured" }); throw e; }
      return c ? json(200, { code: c }) : json(404, { error: "no_code" }); }
    if (path === "/api/admin2/codes/note") { const c = await C.noteVoucher(b.id, b.note); if (!c) return json(404, { error: "no_code" }); await C.audit(me.email, "codes_note", c.id); return json(200, { code: c }); }
    if (path === "/api/admin2/codes/revoke") { const r = await C.revokeVoucher(b.id, me.email, b.reason); if (!r) return json(404, { error: "no_code" });
      if (!r.already) await C.audit(me.email, "codes_revoke", r.code.student || r.code.id, { code: r.code.id, still_open: r.open }); return json(200, r); }
    // payments are switched off (config/access.json): asking a gateway again could open a section, so these two wait for the switch too
    if (["/api/admin2/reconcile", "/api/admin2/refund"].includes(path) && !paymentsOn()) return json(410, { error: "payments_off" });
    if (path === "/api/admin2/vouchers") {
      let r; try { r = await C.makeVouchers({ admin: me.email, sec: b.section, days: b.days || 365, count: b.count || 1, expiresAt: b.expires_at || null }); }
      catch (e) { return json(e.message.includes("PEPPER") ? 503 : 400, { error: e.message.includes("PEPPER") ? "not_configured" : "bad_request" }); }
      await C.audit(me.email, "vouchers", `section ${b.section}`, { batch: r.batch, count: r.codes.length, days: b.days || 365 });
      const csv = "code,section,days,batch\n" + r.codes.map((c) => `${c},${b.section},${b.days || 365},${r.batch}`).join("\n") + "\n";
      return new Response(csv, { status: 200, headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="birjis-codes-${r.batch}.csv"`, "cache-control": "no-store" } });
    }
    if (path === "/api/admin2/reconcile") { const p = await C.getPayment(String(b.ref || "")); if (!p) return json(404, { error: "not_found" });
      const r = await checkPayment(p, ctx); await C.audit(me.email, "reconcile", p.ref, { result: r.ok ? "paid" : r.reason }); return json(200, { payment: await C.getPayment(p.ref) }); }
    if (path === "/api/admin2/refund") { const p = await C.getPayment(String(b.ref || "")); if (!p) return json(404, { error: "not_found" });
      const a = adapter(p.provider); if (p.status === "paid" && a?.enabled(ctx)) { try { await a.refund(p); } catch { return json(502, { error: "gateway" }); } }
      const r = await C.refundPayment(p.ref, String(b.reason || "admin")); await C.audit(me.email, "refund", p.ref, { reason: b.reason || "" }); return json(200, { payment: r }); }
    return json(404, { error: "not_found" });
  } catch (e) { console.error("admin2", e?.message); return json(500, { error: "server" }); }
};
