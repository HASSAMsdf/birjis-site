// Meyslon's server tier (b): the page (src/js/186a-x_ai~tiers.js) sends {prompt, kind, lang, image?} and gets {text} back.
// The API key lives ONLY in Netlify's environment variables (ANTHROPIC_API_KEY); it is never sent to the page.
// Limits: Netlify's rate limit rule below (per visitor IP), a second per-IP window kept in memory (best effort, per warm
// instance), a per-user daily cap kept in the commerce store (ai/<uid>/<yyyy-mm-dd>, AI_DAILY_LIMIT, default 50: it holds
// across instances), the prompt length (what the real clients send: 12 000 characters, 18 000 with a picture), one picture of
// limited size, and max_tokens. Set a monthly spend limit on the Anthropic Console as the hard ceiling on cost.
// Optional environment variable BIRJIS_AI_MODEL chooses another model (default claude-opus-5-5).
// With accounts switched on (SESSION_SECRET set) it answers subscribers (and the admins) only: every answer costs money.
// Outside production (deploy previews, branch deploys, netlify dev) it answers the admin and the MOCK_TESTERS only: a preview's mock
// gateway "pays" for free, so a section bought there must not buy answers on the owner's API key (security review H1).
import Anthropic from "@anthropic-ai/sdk";
import { currentUser, isActive, isAdmin, isTester, tooMany } from "../lib/acct.mjs";
import { entitlementsOf, bindDeploy, deployContext, cdb } from "../lib/commerce.mjs";

export const config = {
  path: "/api/ask", // = ai_endpoint in site.config.json (tools/check_links.py checks they match)
  method: ["POST"],
  rateLimit: { windowLimit: 8, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

// prompt: the largest real prompts measured on the built pages (2026-12-03): v2 askBox ~1 000 characters, legacy tutor/chat ~9 700
// with six turns of history and the English line; with a picture the legacy camera sends the part catalogue (~15 500).
// The legacy client (src/js/186a-x_ai~tiers.js AI_MAXP, AI_MAXP_IMG) uses the same numbers and drops the oldest turns to fit.
export const LIMITS = { prompt: 12000, promptImage: 18000, imageB64: 2_000_000, body: 2_600_000, perIp: 30, perIpMs: 10 * 60_000, perDay: 50 };
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const env = (k) => (globalThis.Netlify?.env?.get(k) ?? process.env[k] ?? "").trim();

export const SYSTEM = `You answer inside "Birjis", an educational website in Arabic (with an English option) for aviation students, organised in sections:
- the Cessna 172 section: engineer and pilot lessons, interactive parts on a 3D model, and one G1000-style cockpit in 3D («القمرة» in the main navigation) with five tabs: the cockpit to explore, with a quiz, checklists, a simulation and failures; graded missions; a full flight from a cold start to the shutdown; free flight; and the pilot's logbook;
- the engineering library: general lessons on aircraft engineering, maintenance and flight (some of their examples come from larger aircraft), with an aviation dictionary and a guide to reading a maintenance manual.
The Cessna 172 is the one aircraft the site shows: when an example helps, take it from the Cessna 172, and never say that the site has a model or a page of another aircraft.
The user message is written by the website. It holds the persona (Meyslon, a friendly engineer), what the student is looking at, and the student's question. Follow its instructions on tone and length. Answer in Arabic, unless that message asks for English.
Rules that always apply:
- Help only with aviation, aircraft engineering and maintenance training, the physics behind them, and studying them. For anything else, say in one short sentence that you only help with learning about aircraft.
- Never invent numbers, part numbers, torque values, limits or procedures. If you are not sure, say so.
- Everything is for education only, not for operating or maintaining a real aircraft; real work follows the approved manuals and licensed staff.
- You have no operational or maintenance authority: never approve, sign off or replace the aircraft's approved documents (POH/AFM, maintenance manual) or the aviation authority's rules; point to them instead.
- Never name or show airline or brand logos. Manufacturer names in plain Latin text are fine.`;

const REFUSAL = {
  ar: "ما أكدر أجاوب على هذا السؤال هنا. اسألني عن الطائرات وقطعها وأنظمتها والطيران، وأنا حاضر.",
  en: "I can't answer that here. Ask me about aircraft, their parts and systems, or flying, and I'm happy to help.",
};

const recent = new Map(); // ip -> [timestamps]
function allowIp(ip, now = Date.now()) {
  if (!ip) return true;
  const a = (recent.get(ip) || []).filter((t) => now - t < LIMITS.perIpMs);
  if (a.length >= LIMITS.perIp) { recent.set(ip, a); return false; }
  a.push(now); recent.set(ip, a);
  if (recent.size > 5000) for (const [k, v] of recent) if (!v.length || now - v[v.length - 1] > LIMITS.perIpMs) recent.delete(k);
  return true;
}

const dailyLimit = () => { const n = parseInt(env("AI_DAILY_LIMIT"), 10); return n > 0 ? n : LIMITS.perDay; };
/* one more question today for this user, or false when the day's cap is reached (conditional writes: no lost counts across instances) */
export async function countToday(uid, limit = dailyLimit(), now = Date.now()) {
  const db = await cdb(), k = `ai/${uid}/${new Date(now).toISOString().slice(0, 10)}`;
  for (let i = 0; i < 8; i++) {
    const cur = await db.getMeta(k), n = cur?.data?.n || 0;
    if (n >= limit) return false;
    if (await db.set(k, { n: n + 1, at: new Date(now).toISOString() }, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true })) return true;
  }
  return false;
}

const json = (status, obj) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default async function ask(req, context) {
  if (req.method !== "POST") return json(405, { error: "method" });
  const origin = req.headers.get("origin");
  try { if (origin && new URL(origin).host !== new URL(req.url).host) return json(403, { error: "origin" }); } catch { return json(403, { error: "origin" }); }
  const key = env("ANTHROPIC_API_KEY");
  if (!key) return json(503, { error: "not_configured" });
  if ((+req.headers.get("content-length") || 0) > LIMITS.body) return json(413, { error: "too_large" });
  if (!allowIp(context?.ip)) return json(429, { error: "rate_limited" });
  const dc = deployContext(context), preview = !!dc && dc !== "production";   /* an unknown context counts as production, as in commerce.mjs */
  let u = null;
  if (env("SESSION_SECRET") || preview) {
    if (env("SESSION_SECRET")) { try { u = await currentUser(req); } catch { u = null; } }
    if (preview && !isTester(u)) return json(403, { error: "testers_only" });
    let paid = isActive(u) || isAdmin(u);
    if (!paid && u) { try { bindDeploy(context); paid = Object.values(await entitlementsOf(u.id)).some((e) => e.live); } catch {} }   /* v2: any live section */
    if (!paid) return json(402, { error: "subscribers_only" });
    if (u && tooMany("askuser:" + u.id, 20, 10 * 60_000)) return json(429, { error: "rate_limited", per: "user" });   /* per user, on top of the per-IP rules */
  }

  let body;
  try { body = await req.json(); } catch { return json(400, { error: "bad_json" }); }
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  const lang = body?.lang === "en" ? "en" : "ar";
  if (!prompt) return json(400, { error: "empty" });
  if (prompt.length > (body.image != null ? LIMITS.promptImage : LIMITS.prompt)) return json(413, { error: "too_long" });

  const content = [];
  if (body.image != null) {
    const { media_type, data } = body.image || {};
    if (!IMAGE_TYPES.has(media_type) || typeof data !== "string" || !/^[A-Za-z0-9+/=]+$/.test(data)) return json(400, { error: "bad_image" });
    if (data.length > LIMITS.imageB64) return json(413, { error: "too_large" });
    content.push({ type: "image", source: { type: "base64", media_type, data } });
  }
  content.push({ type: "text", text: prompt });
  if (u) {   /* the daily cap, counted only for a well-formed question that is about to cost money */
    let more = false; try { bindDeploy(context); more = await countToday(u.id); } catch { return json(503, { error: "counter_unavailable" }); }
    if (!more) return json(429, { error: "daily_limit", message: lang === "en" ? "You have asked Meyslon on the server many times today. Offline answers from the site still work; try again tomorrow." : "وصلت لحد أسئلة ميسلون على الخادم لليوم. الأجوبة من محتوى الموقع تبقى تشتغل، وجرّب باچر." });
  }

  const client = new Anthropic({ apiKey: key, maxRetries: 0, timeout: 25_000 });
  try {
    const msg = await client.beta.messages.create({
      model: env("BIRJIS_AI_MODEL") || "claude-opus-5-5",
      max_tokens: 3000,
      system: SYSTEM,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{ role: "user", content }],
    });
    if (msg.stop_reason === "refusal") return json(200, { text: REFUSAL[lang], stop: "refusal" });
    const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
    if (!text) return json(502, { error: "empty_answer" });
    return json(200, { text, stop: msg.stop_reason });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json(429, { error: "rate_limited" });
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return json(503, { error: "not_configured" });
    /* the account's API credit ran out (the owner's "Meyslon stops sometimes"): say so kindly; the page falls back to offline answers */
    if (e instanceof Anthropic.BadRequestError && /credit|billing|balance/i.test(String(e.message))) return json(503, { error: "credit_exhausted", message: lang === "en" ? "Meyslon's server is resting (usage credit ran out). Offline answers from the site still work." : "ميسلون يرتاح هسه (رصيد الاستخدام خلص). الأجوبة من محتوى الموقع تبقى تشتغل." });
    if (e instanceof Anthropic.BadRequestError) return json(400, { error: "bad_request" });
    if (e instanceof Anthropic.APIConnectionError) return json(504, { error: "upstream_unreachable" });
    if (e instanceof Anthropic.APIError) return json(502, { error: "upstream", status: e.status ?? null });
    return json(500, { error: "server" });
  }
}
