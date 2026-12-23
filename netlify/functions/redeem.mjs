// POST /api/redeem {code}: a signed-in student activates a code the owner gave them. The check happens here only: the page holds no code
// and no list. Strict limits against guessing: every try counts before the code is looked at (commerce.mjs takeTry: 5 in 15 minutes and
// 20 a day per account, shared by every server instance; 20 WRONG codes in 15 minutes per address here, so a whole class on one Wi-Fi can
// activate its codes together, plus the platform's own limit), and every try is written to the owner's log (att/...). An activation code (the owner's panel, peppered hash) and a prepaid seed code
// (tools/codes/seed_codes.mjs) are tried alike, and a miss of either answers "invalid".
import { bindDeploy as C_bind, redeemCode, takeTry, logTry } from "../lib/commerce.mjs";
import { json, currentUser, sameOrigin, tooMany, overLimit, noteFailure } from "../lib/acct.mjs"; import { asciiDigits } from "../lib/seed.mjs";
export const config = { path: "/api/redeem", rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] } };
export default async (req, context) => {
  try {
    if (req.method !== "POST") return json(405, { error: "method" });
    if (!sameOrigin(req)) return json(403, { error: "origin" });
    C_bind(context); const u = await currentUser(req); if (!u) return json(401, { error: "signin" });
    const log = async (result, r) => { try { await logTry(u, result, r); } catch (e) { console.warn("redeem log:", String(e?.message || e).slice(0, 80)); } };   // a log that cannot be written never blocks a student
    const ip = req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for") || "";
    const slow = async (min) => { if (!tooMany("rdlog:" + u.id, 1, 15 * 60_000)) await log("slow_down"); return json(429, { error: "slow_down", retry_min: min }); };
    if (ip && overLimit("rdip:" + ip, 20, 15 * 60_000)) return slow(15);
    const t = await takeTry(u.id); if (!t.ok) return slow(t.retry_min);
    // the letters and digits of the first 200 characters (Arabic or Persian digits as 0-9), at most 40: a code typed on an Arabic
    // keyboard, or pasted after a label such as «كود التفعيل الخاص بك هو:», keeps all its characters before the cut and the 12 minimum
    const b = await req.json().catch(() => ({})); const code = asciiDigits(String(b?.code || "").slice(0, 200)).replace(/[^A-Za-z0-9]/g, "").slice(0, 40);
    const r = code.length < 12 ? { ok: false, reason: "invalid" } : await redeemCode(u, code);
    if (ip && r.reason === "invalid") noteFailure("rdip:" + ip, 15 * 60_000);
    await log(r.ok ? "ok" : r.reason, r);
    if (r.ok) { const { tag, ...out } = r; return json(200, out); }
    return json(r.reason === "not_configured" ? 503 : 400, { error: r.reason, ...(t.left < 3 ? { left: t.left } : {}) });
  } catch (e) { console.error("redeem", e?.message); return json(500, { error: "server" }); }
};
