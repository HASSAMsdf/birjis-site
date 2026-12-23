// Daily: renewal reminders 30, 7 and 1 day(s) before a section ends (in the site, and by e-mail when REMINDER_EMAIL_WEBHOOK is set),
// and reconciliation of payments still pending after RECONCILE_AFTER_MIN minutes (asks the gateway, then settles).
import { db, env, DAY, paymentsOn } from "../lib/acct.mjs"; import * as C from "../lib/commerce.mjs"; import { checkPayment } from "./commerce.mjs";
export const config = { schedule: "@daily" };
export async function run(now = Date.now(), ctx = {}) {
  const s = await C.cdb(), out = { reminders: 0, emailed: 0, reconciled: 0, failed: 0 };
  /* one entry that fails (a stored value the job cannot use, a Blobs error on one key) is counted, warned without its key, and skipped: it
     must not stop the entries after it, nor the reconciliation of pending payments, which runs after every reminder (security review) */
  const each = async (keys, fn) => { for (const k of keys) { try { await fn(k); } catch (e) { out.failed++; console.warn("daily job: one entry failed:", String(e?.message || e).slice(0, 80)); } } };
  await each(await s.list("ent/"), async (k) => {
    const e = await s.get(k); if (!C.isLive(e, now)) return;
    const ends = C.endsAt(e), left = Math.ceil((Date.parse(ends) - now) / DAY);
    for (const d of [30, 7, 1]) if (left === d) {
      const nk = `note/${e.user_id}/${e.section_id}-${d}-${ends.slice(0, 10)}`;
      if (await s.set(nk, { section_id: e.section_id, days_left: d, expires_at: ends, at: new Date(now).toISOString() }, { onlyIfNew: true })) {
        out.reminders++;
        const hook = env("REMINDER_EMAIL_WEBHOOK");
        if (hook) { const u = await (await db()).get("u/" + e.user_id); if (u?.email) { try { await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: u.email, section_id: e.section_id, days_left: d, expires_at: ends }) }); out.emailed++; } catch {} } }
      }
    }
  });
  const after = (Number(env("RECONCILE_AFTER_MIN")) || 30) * 60_000;
  try { out.pruned = await C.pruneTries(now); } catch (e) { out.failed++; console.warn("daily job: old tries:", String(e?.message || e).slice(0, 80)); }
  try { out.revokes = await C.finishRevokes(now); } catch (e) { out.failed++; console.warn("daily job: revoked codes:", String(e?.message || e).slice(0, 80)); }
  if (!paymentsOn()) return out;   // nothing asks a gateway while payments are off
  await each(await s.list("pend/"), async (k) => { const i = await s.get(k); if (!i || now - Date.parse(i.at) < after) return;
    const p = await C.getPayment(k.slice(5)); if (p && p.status === "pending") { await checkPayment(p, ctx); out.reconciled++; } else await s.del(k); });
  return out;
}
export default async () => { const r = await run(); console.log("reminders", JSON.stringify(r)); return new Response(JSON.stringify(r)); };
