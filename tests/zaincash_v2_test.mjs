// node tests/zaincash_v2_test.mjs — the ZainCash v2 adapter (netlify/lib/payments/zaincash.mjs) against a fake gateway on 127.0.0.1 (R086).
// OAuth2 client_credentials (and its cache), init -> https redirectUrl only, inquiry -> paid / failed / pending, reverse, the signed return
// JWT (another key, an expired one and a non-HS256 header refused) and the signed webhook. No network and no real credentials: the client id/secret are dummies and the API key is random per run.
// The fake answers in the shape the adapter's FIELDS assume. FIELDS are still unverified against docs.zaincash.iq (TODO-VERIFY.md
// §ZainCash v2): this test proves the adapter's logic, not the gateway's field names. Safety never depends on them (test:security).
import http from "node:http"; import crypto from "node:crypto"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let n = 0, fails = 0; const ok = (c, m) => { n++; if (!c) fails++; console.log((c ? "ok   " : "FAIL ") + m); };
const seen = []; let status = "SUCCESS", redirectBase = "https://pay.example.invalid/p/";
const srv = http.createServer(async (q, r) => { let b = ""; for await (const c of q) b += c; seen.push({ m: q.method, u: q.url, auth: q.headers.authorization || "", ct: q.headers["content-type"] || "", b });
  const J = (o, s = 200) => { r.writeHead(s, { "content-type": "application/json" }); r.end(JSON.stringify(o)); };
  if (q.url === "/oauth2/token") { const p = new URLSearchParams(b); return p.get("client_id") === "cid" && p.get("client_secret") === "csec" ? J({ access_token: "T1", expires_in: 300 }) : J({ error: "invalid_client" }, 401); }
  if (q.headers.authorization !== "Bearer T1") return J({ error: "unauthorized" }, 401);
  if (q.url === "/api/v2/payment-gateway/transaction/init") { const j = JSON.parse(b); return J({ redirectUrl: redirectBase + j.externalReferenceId, transactionId: "TX-" + j.externalReferenceId }); }
  if (q.url.startsWith("/api/v2/payment-gateway/transaction/inquiry/")) return J({ status, amount: 15000, externalReferenceId: "REF1" });
  if (q.url === "/api/v2/payment-gateway/transaction/reverse") return J({ status: "REVERSED" });
  J({}, 404); });
await new Promise((o) => srv.listen(0, "127.0.0.1", o));
Object.assign(process.env, { ZAINCASH_V2_BASE: `http://127.0.0.1:${srv.address().port}`, ZAINCASH_CLIENT_ID: "cid", ZAINCASH_CLIENT_SECRET: "csec", ZAINCASH_API_KEY: crypto.randomBytes(16).toString("hex") });
const zc = await import(pathToFileURL(path.join(ROOT, "netlify/lib/payments/zaincash.mjs")).href);
const jwt = (body, key, alg = "HS256") => { const h = Buffer.from(JSON.stringify({ alg, typ: "JWT" })).toString("base64url"), p = Buffer.from(JSON.stringify(body)).toString("base64url");
  return `${h}.${p}.${crypto.createHmac("sha256", key).update(h + "." + p).digest("base64url")}`; };
try {
  ok(zc.enabled(), "enabled with client id, secret and API key");
  const pay = { ref: "REF1", amount: 15000, section_id: 2 };
  const c = await zc.createPayment({ payment: pay, returnUrls: { success: "https://site.invalid/ok", failure: "https://site.invalid/no" }, lang: "ar" });
  const tokReq = seen.find((s) => s.u === "/oauth2/token"), initReq = seen.find((s) => /init$/.test(s.u)); const ib = initReq ? JSON.parse(initReq.b) : {};
  ok(tokReq && /x-www-form-urlencoded/.test(tokReq.ct) && new URLSearchParams(tokReq.b).get("grant_type") === "client_credentials" && new URLSearchParams(tokReq.b).get("scope") === "payment:read payment:write reverse:write", "OAuth2: client_credentials with the three scopes, form-encoded");
  ok(initReq && initReq.auth === "Bearer T1" && ib.amount === 15000 && ib.currency === "IQD" && ib.externalReferenceId === "REF1" && ib.successUrl && ib.failureUrl, "init: Bearer token, amount, IQD, externalReferenceId, success and failure URLs");
  ok(c.redirectUrl === "https://pay.example.invalid/p/REF1" && c.txn === "TX-REF1", "init: redirectUrl and transaction id returned " + JSON.stringify(c));
  const p2 = { ...pay, provider_txn_id: c.txn };
  let s = await zc.getStatus(p2); ok(s.status === "paid" && s.amount === 15000 && s.currency === "IQD" && s.ref === "REF1", "inquiry SUCCESS -> paid with amount, currency and reference " + JSON.stringify(s));
  status = "DECLINED"; s = await zc.getStatus(p2); ok(s.status === "failed", "inquiry DECLINED -> failed");
  status = "PENDING"; s = await zc.getStatus(p2); ok(s.status === "pending", "inquiry PENDING -> pending");
  const before = seen.length; ok((await zc.getStatus({ ...pay })).status === "pending" && seen.length === before, "no transaction id yet -> pending, and no call to the gateway");
  ok(seen.filter((x) => x.u === "/oauth2/token").length === 1, "OAuth2 token cached across calls (one token request for " + seen.length + " requests)");
  const rv = await zc.refund(p2); const rq = seen.find((x) => /reverse$/.test(x.u)); ok(rv.ok && rq && JSON.parse(rq.b).transactionId === "TX-REF1", "reverse: transactionId sent");
  const ret = await zc.verifyReturn(new URL("https://site.invalid/ok?token=" + jwt({ externalReferenceId: "REF1", transactionId: "TX-REF1", exp: Math.floor(Date.now() / 1000) + 60 }, process.env.ZAINCASH_API_KEY)));
  ok(ret.ref === "REF1" && ret.txn === "TX-REF1" && ret.signed, "return: the signed JWT gives the reference and the transaction");
  let threw = false; try { await zc.verifyReturn(new URL("https://site.invalid/ok?token=" + jwt({ externalReferenceId: "REF1" }, "other-key"))); } catch { threw = true; } ok(threw, "return: a JWT signed with another key is refused");
  const refused = async (f) => { try { await f(); return false; } catch { return true; } };
  ok(await refused(() => zc.verifyReturn(new URL("https://site.invalid/ok?token=" + jwt({ externalReferenceId: "REF1", exp: Math.floor(Date.now() / 1000) - 60 }, process.env.ZAINCASH_API_KEY)))), "return: a correctly signed JWT that has expired is refused");
  ok(await refused(() => zc.verifyReturn(new URL("https://site.invalid/ok?token=" + jwt({ externalReferenceId: "REF1" }, process.env.ZAINCASH_API_KEY, "HS512")))) &&
     await refused(() => zc.verifyReturn(new URL("https://site.invalid/ok?token=" + jwt({ externalReferenceId: "REF1" }, process.env.ZAINCASH_API_KEY, "none")))), "return: a JWT whose header is not HS256 (HS512, none) is refused");
  for (const bad of ["http://pay.example.invalid/p/", "javascript:alert(1)//"]) { redirectBase = bad;
    let msg = ""; try { await zc.createPayment({ payment: { ...pay, ref: "REF2" }, returnUrls: { success: "https://site.invalid/ok", failure: "https://site.invalid/no" }, lang: "ar" }); } catch (e) { msg = String(e && e.message); }
    ok(msg === "zaincash_no_redirect", `init: a redirect that is not https (${bad.split(":")[0]}:) is refused (${msg || "accepted"})`); }
  redirectBase = "https://pay.example.invalid/p/";
  const wh = await zc.verifyWebhook(new Request("https://site.invalid/api/webhooks/zaincash", { method: "POST" }), JSON.stringify({ token: jwt({ data: { eventId: "E1", externalReferenceId: "REF1", transactionId: "TX-REF1", eventType: "STATUS_CHANGED" } }, process.env.ZAINCASH_API_KEY) }));
  ok(wh.eventId === "E1" && wh.ref === "REF1" && wh.kind === "STATUS_CHANGED" && wh.signed, "webhook: signed STATUS_CHANGED read " + JSON.stringify(wh));
  threw = false; try { await zc.verifyWebhook(new Request("https://site.invalid/x", { method: "POST" }), JSON.stringify({ token: jwt({ data: {} }, "other-key") })); } catch { threw = true; } ok(threw, "webhook: a forged signature is refused");
} catch (e) { ok(false, "threw: " + (e && e.stack || e)); }
srv.close();
console.log(fails ? `ZAINCASH V2 FAILED: ${fails} of ${n}` : `ZAINCASH V2 OK: ${n} checks`); process.exit(fails ? 1 : 0);
