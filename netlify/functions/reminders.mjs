// Daily: renewal reminders 30, 7 and 1 day(s) before a section ends (in the site, and by e-mail when REMINDER_EMAIL_WEBHOOK is set),
// and reconciliation of payments still pending after RECONCILE_AFTER_MIN minutes (asks the gateway, then settles).
import { db, env, DAY } from "../lib/acct.mjs"; import * as C from "../lib/commerce.mjs"; import { checkPayment } from "./commerce.mjs";
export const config = { schedule: "@daily" };
export async function run(now = Date.now(), ctx = {}) {
  const s = await C.cdb(), out = { reminders: 0, emailed: 0, reconciled: 0 };
  for (const k of await s.list("ent/")) {
    const e = await s.get(k); if (!C.isLive(e, now)) continue;
    const left = Math.ceil((Date.parse(e.expires_at) - now) / DAY);
    for (const d of [30, 7, 1]) if (left === d) {
      const nk = `note/${e.user_id}/${e.section_id}-${d}-${e.expires_at.slice(0, 10)}`;
      if (await s.set(nk, { section_id: e.section_id, days_left: d, expires_at: e.expires_at, at: new Date(now).toISOString() }, { onlyIfNew: true })) {
        out.reminders++;
        const hook = env("REMINDER_EMAIL_WEBHOOK");
        if (hook) { const u = await (await db()).get("u/" + e.user_id); if (u?.email) { try { await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: u.email, section_id: e.section_id, days_left: d, expires_at: e.expires_at }) }); out.emailed++; } catch {} } }
      }
    }
  }
  const after = (Number(env("RECONCILE_AFTER_MIN")) || 30) * 60_000;
  for (const k of await s.list("pend/")) { const i = await s.get(k); if (!i || now - Date.parse(i.at) < after) continue;
    const p = await C.getPayment(k.slice(5)); if (p && p.status === "pending") { await checkPayment(p, ctx); out.reconciled++; } else await s.del(k); }
  return out;
}
export default async () => { const r = await run(); console.log("reminders", JSON.stringify(r)); return new Response(JSON.stringify(r)); };
