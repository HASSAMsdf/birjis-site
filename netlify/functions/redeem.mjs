// POST /api/redeem {code}: activation codes (sold for cash or by agents). Strict limits against guessing: every attempt counts, a
// voucher (admin-made, peppered hash) and a prepaid seed code (tools/codes/seed_codes.mjs) alike, and a miss of either answers "invalid".
import { bindDeploy as C_bind } from "../lib/commerce.mjs";
import { json, currentUser, sameOrigin, tooMany } from "../lib/acct.mjs"; import { redeemCode } from "../lib/commerce.mjs"; import { asciiDigits } from "../lib/seed.mjs";
export const config = { path: "/api/redeem", rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] } };
export default async (req, context) => {
  try {
    if (req.method !== "POST") return json(405, { error: "method" });
    if (!sameOrigin(req)) return json(403, { error: "origin" });
    C_bind(context); const u = await currentUser(req); if (!u) return json(401, { error: "signin" });
    const ip = req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for") || "";
    if (tooMany("rd:" + u.id, 5, 15 * 60_000) || (ip && tooMany("rdip:" + ip, 20, 15 * 60_000))) return json(429, { error: "slow_down" });
    // the letters and digits of the first 200 characters (Arabic or Persian digits as 0-9), at most 40: a code typed on an Arabic
    // keyboard, or pasted after a label such as «كود التفعيل الخاص بك هو:», keeps all its characters before the cut and the 12 minimum
    const b = await req.json().catch(() => ({})); const code = asciiDigits(String(b.code || "").slice(0, 200)).replace(/[^A-Za-z0-9]/g, "").slice(0, 40);
    if (code.length < 12) return json(400, { error: "invalid" });
    const r = await redeemCode(u, code); return json(r.ok ? 200 : r.reason === "not_configured" ? 503 : 400, r.ok ? r : { error: r.reason });
  } catch (e) { console.error("redeem", e?.message); return json(500, { error: "server" }); }
};
