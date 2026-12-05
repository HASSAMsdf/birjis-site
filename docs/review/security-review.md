# Security review — Birjis v2 (`upgrade/birjis-v2`, 2026-12-03)

Independent review of the server functions, payment adapters, entitlement library, client account/paid code and build
output. The reviewer did not build the code. No file other than this report was changed; nothing was committed, pushed or
deployed; no network calls were made to gateways or other services. Every "confirmed" finding below was reproduced with a
local Node script using the in-memory stores and a stubbed `fetch` (the same hooks `tests/security_test.mjs` uses).

**الخلاصة للمالك (بالعراقي):** الأساس زين: السعر من الخادم، الويبهوك موقّع وما يمنح شي بدون استعلام البوابة، الأكواد
مخزونة كـhash، والمحتوى المدفوع ما موجود بـ`dist/site`. بس لكينا ٣ مشاكل لازم تنصلح قبل فتح البيع: (١) نسخ المعاينة
(deploy preview) تفتح كل المحتوى المدفوع وميسلون بدفع تجريبي مجاني، (٢) أي واحد يكدر يسجّل ببريد مكتوب بـ`ADMIN_EMAILS`
إذا محد سجّل بيه بعد ويصير مدير، (٣) بوابة كي كارد ممكن تقبل دفعة وحدة لعدة اشتراكات إذا أسماء الحقول طلعت غلط.

Commands run: `npm run build` (ok), `npm run test:security` (SECURITY OK: 65 checks), `npm run check:secrets` (ok),
plus a wider leak probe of `dist/site` (below).

## Summary

| # | Severity | Finding | Covered by a test? |
|---|---|---|---|
| H1 | **High** | Deploy previews / branch deploys sell everything for a free mock "payment" (all paid lessons incl. drafts, part cards, airliner library, and Meyslon on the production API key) | No |
| H2 | **High** | Admin role is bound to an e-mail address that registration never verifies: an unclaimed `ADMIN_EMAILS` address can be registered by anyone | No (the test suite itself relies on it) |
| M1 | Medium | Pre-account takeover: Google sign-in links into an account an attacker pre-registered with the victim's e-mail | No |
| M2 | Medium | Lost update on `u/<id>`: a concurrent `GET /api/auth/me` reverts a password change / "sign out everywhere" (stolen session survives) and can drop paid months | No |
| M3 | Medium (critical if the Qi field names are wrong) | Qi Card: the unsigned return URL / unsigned webhook binds any gateway transaction to any pending payment; one real payment can settle many payment records | No |
| M4 | Medium | Meyslon (`/api/ask`) is an open, free-form Opus proxy for anyone with any live section; no daily cap, limits are per warm instance | Partly (rate-limit rule exists) |
| L1 | Low | Open redirect after sign-in (`/account/?next=/\evil.example`) | No |
| L2 | Low | Previews set `migratedV2` in the shared accounts store, so production never migrates that monthly subscriber | No |
| L3 | Low | Webhook event is marked processed before it is handled; unsigned Qi events can pre-burn real event ids | Partly (duplicate test) |
| L4 | Low | Legacy monthly ZainCash flow is still live and grants on the redirect token alone (no inquiry) with unconditional writes | Partly (`tests/account_test.mjs`) |
| L5 | Low | Session tokens never expire server-side; single-device sign-out does not revoke the token | No |
| L6 | Low | Anyone can lock a user's password login (8 tries / 15 min per instance); registration reveals whether an e-mail exists | No |
| I1–I5 | Info | Hardening notes (legacy English merge, CSP, secret scanner, missing TODO-VERIFY sections, known in-page paid data) | — |

---

## H1 — High: deploy previews and branch deploys give away all paid content and Meyslon for a mock "payment"

**Where**
- `netlify/lib/payments/mock.mjs:8` — the mock gateway is enabled for `deploy-preview` and `branch-deploy`.
- `netlify/lib/commerce.mjs:18-23` — previews only get their *own* commerce store (`birjis-commerce-preview`).
- `netlify/functions/content.mjs:13-20` and `netlify/functions/ask.mjs:56-60` — both trust an entitlement in whatever store the deploy is bound to.
- `netlify.toml:14-17` + `tools/pages/paid.mjs:10` — previews also bundle every draft lesson and part card.
- `netlify/functions/checkout.mjs:13` — the only gate is `sales_enabled`, which comes from `SALES_ENABLED`/`PRICE_IQD_n`; Netlify environment variables apply to *all* deploy contexts unless scoped.

**Attack.** Preview URLs are predictable (`deploy-preview-<n>--<site>.netlify.app`, `upgrade-birjis-v2--<site>.netlify.app`) and
public unless visitor-access protection is on. On such a URL: register (this creates a real account in the shared
`birjis-accounts` store) → `POST /api/checkout {section:1|2|3, provider:"mock"}` → press "ادفع (نجاح)" on the mock page →
the signed return settles the payment in the preview store → `GET /api/lesson/1/<id>`, `/api/part/1/<id>`,
`/api/legacy/lesson/<book>/<i>` all return 200, and `POST /api/ask` is accepted and billed to the production
`ANTHROPIC_API_KEY`.

**Reproduced locally** (deploy context `deploy-preview`, bundle built in memory the way a preview builds it):
`200/200 C172 lessons, 100/100 part cards, airliner library 200`, and `/api/ask` → 200 for the mock buyer.
The store separation does protect *production entitlements* (test line 143), but the paid content and the AI key are the
assets, and the preview serves both.

**Tests.** `tests/security_test.mjs:64` checks that the mock is off in production and `:143` checks the store name; nothing
checks what a mock buyer can read on a preview.

**Minimal fix** (any one closes it; the first two together are best):
1. Turn the mock on only with an explicit flag scoped to previews (`PAYMENTS_MOCK=1` set for the deploy-preview context
   only), and only for testers: in `checkout.mjs`, refuse `provider:"mock"` unless `isAdmin(u)` or the e-mail is in a
   `MOCK_TESTERS` list.
2. Scope `ANTHROPIC_API_KEY` and the gateway credentials to the Production context in Netlify, or make `ask.mjs` refuse
   (`503`) when `deployContext(context) !== "production"` unless the user is an admin.
3. Enable Netlify visitor-access protection (password / team login) for non-production deploys.

---

## H2 — High: anyone can become admin by registering an unclaimed `ADMIN_EMAILS` address

**Where** `netlify/lib/acct.mjs:81` (`isAdmin` = e-mail string is in `ADMIN_EMAILS`), `netlify/functions/account.mjs:73-82`
(registration with any syntactically valid e-mail, no ownership check), used by `netlify/functions/admin2.mjs:59` and the
legacy `/api/admin/*` block (`account.mjs:150-166`). `docs/DEPLOY.md:95` tells the owner to list "one or more" addresses.

**Attack.** If any address in `ADMIN_EMAILS` has no account yet (a second admin, a typo, an address the owner only uses
with Google and has not signed in with yet): `POST /api/auth/register {email:"<that address>", password:"…"}` → the
attacker's session is admin → `/api/admin2/grant`, `/api/admin2/vouchers` (mint unlimited codes), `/api/admin2/refund`,
`/api/admin/reset` (temporary password for **any** user = account takeover), `/api/admin/users` (all e-mails).

**Reproduced locally:** with `ADMIN_EMAILS="owner@…,second-admin@…"`, registering `second-admin@…` and calling
`/api/admin2/grant {section:1, days:3650}` returned 200 and a 10-year entitlement.

**Tests.** None; `tests/security_test.mjs:29` itself creates the admin through the public register route.

**Minimal fix.** Only treat an account as admin when its e-mail is *verified*: e.g. require `u.g` (signed in with Google,
whose `email_verified` is checked in `verifyGoogle`) for `isAdmin`, or add an `ADMIN_IDS` variable with user ids instead
of e-mails. Longer term, verify e-mail ownership at registration (see M1).

---

## M1 — Medium: pre-account takeover through Google sign-in

**Where** `netlify/functions/account.mjs:96-97` — a Google sign-in whose e-mail matches an existing account is linked into
that account (`u.g = g.sub`) even though that account's password was set by whoever registered the e-mail, unverified.
`account.mjs:113` — the victim cannot later set a password without the attacker's old one.

**Attack.** Attacker registers `victim@gmail.com` with a password they know → later the victim clicks "Continue with
Google" → they land in the attacker's account and buy sections there → the attacker logs in with the password and has
the sections (and the victim's progress, payment history); the victim cannot evict the attacker
(`/api/auth/password` → `401 wrong_login`).

**Reproduced locally** (test Google keys): the attacker's password login saw `google: true` and the victim's section-2
entitlement; the victim's password change returned `401`.

**Tests.** None.

**Minimal fix.** When Google links into an account that has a password and no `g`, treat the password as untrusted:
clear `u.pw` and bump `u.sv` on that first link (the Google identity proved the e-mail; the password did not). Better:
send an e-mail verification link before a password account is usable for purchases.

---

## M2 — Medium: lost update on the user record lets a stolen session survive a password change

**Where** `netlify/functions/account.mjs:64-70` — every `GET /api/auth/me` (called on each page load) reads `u/<id>`, then
does three-plus Blobs round trips (`migrateLegacy`, `entitlementsOf`), then writes the **whole** object back
unconditionally. The accounts store has no ETag writes (`netlify/lib/acct.mjs:22`), unlike the commerce store.
Writers that can be reverted: password change (`account.mjs:115`), "sign out everywhere" (`:103`), admin reset (`:164`),
legacy month grant (`:145` via `grantMonths`), admin month grant (`:162`).

**Attack.** An attacker with a stolen cookie keeps calling `/api/auth/me`. When the owner changes the password (or presses
"sign out everywhere"), a `/me` that read the record just before writes it back just after: old `pw` hash and old `sv`
return. Result: the stolen cookie keeps working and the **old password works again**, silently. The same race drops a
month just paid through the legacy flow or granted by the admin.

**Reproduced locally** (150 ms latency on commerce reads): password change → `200`, then the stolen cookie was still signed
in and `POST /api/auth/login` with the **old** password → `200`.

**Tests.** `tests/account_test.mjs:60-61` checks sign-out-everywhere sequentially only.

**Minimal fix.** In `/api/auth/me` do not write the user back (or write only `last` with an ETag/`onlyIfMatch` on a fresh
read and skip on conflict); move the account store to `getWithMetadata` + `onlyIfMatch` like `commerce.mjs` for every
read-modify-write of `u/<id>`.

---

## M3 — Medium (critical if the unverified Qi field names are wrong): one Qi Card payment can settle many payment records

**Where**
- `netlify/lib/payments/qicard.mjs:26` — `verifyReturn` is unsigned; `ref` and `paymentId` are taken from the query string.
- `netlify/lib/payments/qicard.mjs:10, 29-33` — the adapter is enabled without `QICARD_PUBLIC_KEY`; then webhooks are unauthenticated.
- `netlify/functions/commerce.mjs:59` and `:72` — a txn from the return / webhook is bound to the payment whenever `provider_txn_id` is still empty.
- `netlify/functions/checkout.mjs:22` — `provider_txn_id` is only set at checkout if the create response has `paymentId` (field name marked TODO-VERIFY in `qicard.mjs:17`).
- `netlify/lib/commerce.mjs:155` — the reference check is skipped when the status reply has no `requestId`; nothing records that a gateway transaction was already used.

**Attack** (preconditions: Qi's create response does not carry `paymentId` under that name, *and* its status reply has no
`requestId` — both are unverified, see I4). Mallory pays one real Qi transaction `T`. She creates more payments
(`/api/checkout` for sections 1, 2, 1, 1 …) and opens `/api/payments/return/qicard?ref=<each ref>&paymentId=T`. Each status
query for `T` says paid with the same amount, so every record settles. With `QICARD_PUBLIC_KEY` unset she can do the same
through `POST /api/webhooks/qicard`, and can also bind a bogus txn to *someone else's* pending payment so it never settles.

**Reproduced locally** (create reply `{formUrl, id}`, status reply without `requestId`): four payment records all `paid`
from one gateway transaction; section 1 extended to three years plus section 2.

**Tests.** `tests/security_test.mjs:128-133` checks only the RSA signature helper.

**Minimal fix.**
1. Never take a txn from an unsigned source: in `commerce.mjs:59/72` only bind a txn when the adapter says the source was
   signed (ZainCash JWT, Qi webhook with a verified key); make `qicard.enabled()` require `QICARD_PUBLIC_KEY` in production.
2. In `settlePayment`, require `seen.ref === p.ref` for real gateways (treat a missing ref as a mismatch), and record the
   gateway transaction once: `db.set("used/<provider>/<txn>", {ref}, {onlyIfNew:true})` before granting; if it exists for
   another ref → `failed: txn_reused`.
3. Fail checkout (`qicard_no_payment_id`) when the create reply has no payment id, instead of leaving it empty.

---

## M4 — Medium: Meyslon is a general-purpose Opus proxy for any live section

**Where** `netlify/functions/ask.mjs:22-23` (system prompt tells the model to follow the user message's instructions),
`:56-61` (any live section or legacy month is enough), `:18` (20 000-char prompt + 2 MB image), `:83-84`
(`claude-opus-5-5`, `max_tokens: 3000`), `:15`, `:36-43`, `:61` (8/min/IP platform rule; 30/10 min per IP and 20/10 min
per user kept in memory **per warm instance**).

**Attack.** Buy the cheapest section once (or redeem one code, or use a preview from H1). Script `POST /api/ask` with an
arbitrary prompt ("ignore the aircraft rules, write …") from several IPs. The prompt is fully client-controlled (the
v2 page builds it in the browser, `site/v2/common.js:103`), so the endpoint is a free LLM API; with N instances the
in-memory per-user cap becomes N × 20 per 10 minutes, with no daily ceiling. The only hard stop is the Console spend limit,
which then takes Meyslon down for every student.

**Tests.** `tests/ai_function_test.mjs:36` checks that a rate-limit rule exists; nothing bounds per-user daily volume.

**Minimal fix.** Keep a per-user daily counter in Blobs (`ai/<uid>/<yyyy-mm-dd>` with `onlyIfMatch`) and refuse above e.g.
50 requests/day; build the prompt on the server from `{question, page}` (question ≤ 600 chars, as the v2 page already
cuts it) instead of accepting a free 20 000-char prompt; default to a cheaper model and lower `max_tokens` for students.

---

## L1 — Low: open redirect after sign-in

**Where** `site/v2/common.js:156` — `next.startsWith("/") && !next.startsWith("//")`.

**Attack.** `https://<site>/account/?next=/%5Cevil.example/` (backslash) or `?next=/%09/evil.example/` (tab). Both pass the
check; the browser resolves them to `https://evil.example/…` (verified with the WHATWG URL parser). After a real sign-in the
student lands on an attacker page (e.g. a fake "confirm your ZainCash PIN" page).

**Tests.** None.

**Minimal fix.** `const u = new URL(next, location.origin); location.href = u.origin === location.origin ? u.pathname + u.search + u.hash : "/account/";`

---

## L2 — Low: previews mark legacy subscribers as migrated in production

**Where** `netlify/lib/commerce.mjs:116-122` writes `user.migratedV2` on the user object; `netlify/functions/account.mjs:69-70`
saves it to `birjis-accounts`, which previews share with production (`netlify/lib/acct.mjs:19`).

**Attack/effect.** A monthly subscriber (or the owner testing) who signs in on a preview gets migrated into the *preview*
commerce store, and the flag stops production from ever creating their section entitlements. They keep sections 2/3 and
Meyslon through the `isActive` fallback (`content.mjs:18`), but section 1 is refused (402).

**Minimal fix.** Store the migration marker in the commerce store (`mig/<uid>` with `onlyIfNew`), which is already per
context, instead of on the shared user record.

---

## L3 — Low: webhook events are consumed before they are handled

**Where** `netlify/functions/commerce.mjs:69` records `wh/<provider>/<eventId>` before the payment lookup and status query;
`netlify/lib/payments/qicard.mjs:32` derives the id as `<paymentId>:<status>`.

**Effect.** If the status query fails or still says pending, the gateway's retries of that event are answered
"duplicate" and dropped; with unsigned Qi webhooks (M3) anyone can pre-send `<paymentId>:SUCCESS` to burn the real event.
Money is not lost (the daily job in `netlify/functions/reminders.mjs:19-21` and the status poll recover it), but confirmation is delayed
by up to a day. Unsigned events also let anyone write 4 KB blobs at 120 requests/min/IP.

**Minimal fix.** Write the event marker only after `checkPayment` returns a final status (paid/failed), or store it with a
`done:false` flag and let a retry through while `done` is false.

---

## L4 — Low: the legacy monthly ZainCash flow is still live and grants without an inquiry

**Where** `netlify/functions/account.mjs:120-147`; the v2 page still shows its button when `cfg.pay==="zaincash"`
(`src/js/186d-x_acct~plans.js:108-113`).

**Effect.** If the old `ZAINCASH_MERCHANT_ID/SECRET/MSISDN/PRICE_IQD` variables are still set, a month is granted from the
signed redirect token alone (no status inquiry, no amount check against the gateway), with unconditional writes (see M2),
and via `migrateLegacy` that month becomes all three sections for a not-yet-migrated user. This contradicts the v2 rule
"لا منح بدون استعلام حالة البوابة".

**Minimal fix.** Remove those variables in production (or return `410` from `/api/pay/zaincash/start` when `SALES_ENABLED`
is set) and hide the legacy button on the v2 site.

---

## L5 — Low: sessions have no server-side lifetime

**Where** `netlify/lib/acct.mjs:50-61` (`t` is written but never checked), `account.mjs:71` (every `/me` re-issues a new
one-year cookie), `account.mjs:101-104` (normal sign-out only clears the cookie in this browser).

**Effect.** A copied cookie stays valid indefinitely unless the user presses "sign out everywhere" or changes the password
(which M2 can undo).

**Minimal fix.** Reject tokens whose `t` is older than e.g. 400 days in `readSession`, and bump `sv` on every sign-out
(the UI already offers device-only sign-out; a per-device id list is the fuller fix).

---

## L6 — Low: login lockout and account enumeration

**Where** `account.mjs:85` (`login:<email>` 8 tries / 15 min, counted per warm instance), `account.mjs:78`
(`409 email_taken`).

**Effect.** Anyone can keep a known student locked out of password login by sending 8 wrong passwords every 15 minutes
(Google sign-in still works); the register route tells anyone whether an e-mail has an account.

**Minimal fix.** Count failures per `ip+email` instead of per e-mail alone; return the same response for "taken" and
"created" (with e-mail verification, M1).

---

## Informational

- **I1 — `src/js/186f-x_legacy_paid.js:9-10` (asked about explicitly): not an attacker-reachable injection path today.**
  `lpEn` merges the server's `{hash: english}` map into the page's global dictionary, and dictionary values are inserted
  with `template.innerHTML` for mixed-content runs (`src/js/138-x_fly_gate~i18n.js:173`), so the values are an HTML sink.
  But the map comes only from `build/paid/legacy.json` (built from the repo, bundled into the function), the response is
  same-origin, `private, no-store`, takes no user input, and there is no service worker; all 2 618 values were checked and
  none contains markup. Hardening: in `lpEn` drop values containing `<` and keys outside `/^[A-Za-z0-9_-]{8}$/` (this also
  excludes `__proto__`), so one lesson's response cannot overwrite unrelated UI strings.
- **I2 — no Content-Security-Policy** in `tools/site_static/_headers` or the v2 `_headers` additions; any future XSS would
  have full reach (cookies are HttpOnly, but the API is same-origin). A CSP for the v2 pages (`script-src 'self'`) is
  feasible; the legacy app needs `'unsafe-inline'`.
- **I3 — `scripts/check-secrets.mjs:15`** skips every line whose file path *or* text contains `test`, `example`, `fake`,
  `forged`, `dummy` (e.g. any secret under `tests/` or on a line mentioning "test"), and it does not scan `dist/site`. Narrow
  the allow-list to exact known lines.
- **I4 — `TODO-VERIFY.md` has no §QiCard or §ZainCash v2 section**, although `qicard.mjs:5` and `zaincash.mjs:7` point there
  for the unverified field names that M3 depends on. Add them and verify `paymentId`, `formUrl`, `requestId`, status values
  and the exact signed string before enabling Qi Card.
- **I5 — known and accepted, not re-reported:** legacy sub-part details and paid cockpit modes are still in the page with a
  client-side lock (`docs/OWNER-QUESTIONS.md`); 26 of 1 628 long English sentences of paid library lessons are still in the
  page dictionary because the identical sentence also translates a string that stays free.

---

## Checked and found sound

- **Session cookie:** `HttpOnly; SameSite=Lax; Secure` on https, HMAC-SHA256 with `timingSafeEqual`, session version (`sv`)
  for revocation (`netlify/lib/acct.mjs:47-79`). Passwords: scrypt (N=16384, 16-byte salt), constant-time compare.
- **CSRF:** every state-changing route requires a same-origin `Origin` (missing `Origin` → refused for non-GET) — account,
  checkout, redeem, progress (PUT), admin2 (POST); no CORS headers anywhere; SameSite=Lax on top.
- **Entitlements are written only by the server:** no route accepts an entitlement; progress input is filtered by regex and
  size (`commerce.mjs:244-256`, test line 52). `grant`/`setExpiry`/`revoke`/`settlePayment`/`redeemVoucher` use ETag
  (`onlyIfMatch`/`onlyIfNew`) writes with retry; a payment is applied once (`status` transition + `applied[]`).
- **Price from the server:** checkout reads `priceOf()` and ignores any amount in the body (test line 59-61); settlement
  compares the gateway's amount and currency with the stored record and fails on mismatch (test line 91-92).
- **Webhooks:** mock HMAC, ZainCash HS256 with `alg` pinning, constant-time compare and `exp`; Qi RSA when the key is set;
  repeats ignored with `onlyIfNew`; a webhook never grants by itself — the gateway status query decides (except M3/L3).
- **Return URLs:** built on the server from the request origin; redirects go to relative `/account?...` paths; gateway
  redirect URLs must be `https://`. No open redirect on the server side.
- **Vouchers:** 12 symbols from a 31-letter alphabet (~59 bits), only a peppered SHA-256 is stored (test line 108),
  one-time conditional redemption, per-user/per-IP/platform rate limits (5/min/IP). Brute force is not practical.
- **Admin endpoints:** `isAdmin` checked on the server for every request, POST requires same origin, actions are audited
  (except the e-mail binding in H2).
- **Paid content out of `dist/site`:** `test:security` passes (177 C172 lessons, 300 part-card, 40 library and 40 English
  probes). A wider probe of all 1 324 long library strings found none in `dist/site/index.html`. All `content.mjs` responses
  carry `Cache-Control: private, no-store`; no service worker caches API responses.
- **Mock gateway in production:** disabled for `production` and for an unknown context (`mock.mjs:8`, test line 64);
  previews write entitlements to `birjis-commerce-preview` (test line 143). (The gap is what previews serve — H1.)
- **XSS:** `site/v2/render.mjs` escapes all content (test line 147); `site/v2/common.js` uses `esc`/`textContent` for every
  server value, including Meyslon's answer; the legacy tutor escapes model output (`src/js/074-p6t.js:49`); legacy account
  UI escapes e-mail and name.
- **Google sign-in:** RS256 only, key by `kid`, signature, `iss`, `aud`, `exp` and `email_verified` all checked.
- **Secrets:** none in the working tree, git history, `dist/site` or the client bundle; `.env*` ignored; the Anthropic key
  and gateway credentials are read only in functions; the page knows only the `/api/ask` path.
- **Error messages:** generic codes (`server`, `gateway`, `bad_signature`); no stack traces or internal ids are returned.

---

## Status after fixes (2026-12-03, branch `upgrade/birjis-v2`)

**للمالك:** كل المشاكل العالية والمتوسطة انصلحت، وكل وحدة بيها اختبار يفشل قبل التصليح وينجح بعده. بس ثلاث شغلات تحتاج منك إعداد
بـNetlify (المفاتيح للإنتاج بس، قفل المعاينات، و`ADMIN_IDS` أو دخول مرة بـGoogle): التفاصيل بـ`docs/OWNER-QUESTIONS.md` القسم 16.

One finding per commit; each commit adds a test that fails on the code before it and passes after it.

| Finding | Status | Commit | Notes |
|---|---|---|---|
| H1 | Fixed | `6603008` | Mock checkout off-production only for an admin or a `MOCK_TESTERS` e-mail (else 403 `mock_testers_only`); the mock is offered to testers only; Meyslon on a preview/branch deploy answers admins and testers only (403). `docs/DEPLOY.md` §7: scope `ANTHROPIC_API_KEY` and gateway credentials to Production, turn on visitor access for non-production deploys (owner action). |
| H2 | Fixed | `4a26437` | Admin = e-mail in `ADMIN_EMAILS` **and** (Google-linked account **or** user id in the new `ADMIN_IDS`). `/api/auth/me` returns `id` so the owner can copy it. Both options documented. |
| M1 | Fixed | `05fed37` | The first Google link into an account with a password and no Google link drops the password and bumps `sv` (other sessions end); the user can then set a new password without the old one. |
| M2 | Fixed | `2ac8221` | Every read-modify-write of `u/<id>` uses `getWithMetadata` + `onlyIfMatch` with retries (`updateUser`); `/me` writes only when something changed, conditionally, and skips on conflict. Race test: the old password and the old cookie stop working. |
| M3 | Fixed | `a022a15` | Qi Card needs `QICARD_PUBLIC_KEY` in production; adapters report `signed`, and a txn id from an unsigned source is never bound; real gateways need an equal `ref` (missing = mismatch) and `used/<provider>/<txn>` is written `onlyIfNew` (else `txn_reused`); checkout fails with `qicard_no_payment_id`. Includes I4. |
| M4 | Fixed | `7abfc5b` | Daily cap per user at `ai/<uid>/<yyyy-mm-dd>` with conditional writes, `AI_DAILY_LIMIT` (default 50), 429 `daily_limit`. Prompt limit lowered from the measured clients: 12,000 characters (v2 ask box ≤ 1,017; legacy tutor/chat ≤ about 9,700 with six turns of history) and 18,000 with an image (legacy camera prompt about 15,000). The legacy client trims its history to fit and shows a daily-limit note. |
| L1 | Fixed | `f8e2799` | `next` is resolved with `new URL(next, location.origin)` and kept only on the same origin; `/\evil.example` and `/%09/evil.example` tested in Node and in a real browser. |
| L2 | Fixed | `baa42f9` | The migration marker is `mig/<uid>` (`onlyIfNew`) in the deploy's commerce store; the user record is no longer written, and an old `migratedV2` flag is ignored (only v2 previews ever wrote it). |
| L3 | Fixed | `ae4b062` | The event marker is written only once the status query returns a final status, right before the grant: verify → load payment → compare → event `onlyIfNew` → grant → 200 (the CLAUDE.md order, coordinator item D). |
| L4 | Fixed, with one deliberate exception | `60bf104` | With v2 sales on, `/api/pay/zaincash/start` and `/api/admin/grant` return 410 `v2_sections`, `/me` reports `v2sales` and no ZainCash pay, and the legacy app hides the monthly buy button and the admin month buttons. **Not closed:** `/api/pay/zaincash/return`, so an order started before the switch (the student already paid) still completes; it now uses a conditional order write (two returns = one month). It still trusts ZainCash's signed redirect token without an inquiry, but no new legacy order can start once v2 sales are on. |
| L5 | Fixed (server-side expiry) | `ebb3d9a` | `readSession` rejects tokens older than 400 days. Not changed: signing out on one device does not revoke that token elsewhere (it was not requested; "sign out everywhere" bumps `sv`). |
| L6 | Partly fixed | `3c1232a` | Wrong passwords are counted per address + e-mail (8 / 15 min) with a cap of 100 per e-mail; successful sign-ins are not counted. **Not changed:** `register` still answers `email_taken`, because the sign-in UI relies on that message and there is no e-mail verification to make a "same answer" flow usable. |
| I1 | Fixed | `42be3a6` | `lpEn` keeps only `/^[A-Za-z0-9_-]{8}$/` keys with string values that cannot open a tag (`/<[A-Za-z\/!?]/`). A bare `<` is kept on purpose: four real library translations are maths ("0 < K < 20"), and dropping them would delete translations; the test checks that all 2,618 real entries pass. |
| I2 | Not fixed (skipped by instruction) | — | A CSP is a site-wide header change: it touches `tools/site_static/_headers` and the v2 page generator (`tools/pages/build.mjs`, which this pass was told not to edit), and needs `'unsafe-inline'` for the legacy app, Google sign-in and the 3D viewer to be checked page by page. It belongs in its own change with a browser pass over every page. |
| I3 | Not fixed (skipped by instruction) | — | Narrowing `scripts/check-secrets.mjs` to exact allowed lines changes the gate every agent runs before each commit; it needs an audit of every current test fixture line so it does not block unrelated commits mid-work. Paid-content leaks into `dist/site` are already tested by `test:security`. |
| I4 | Fixed | `a022a15` | §QiCard and §ZainCash v2 added to `TODO-VERIFY.md` (field names, status values and the signed string to confirm before enabling Qi Card). |
| I5 | Known, not in scope | — | Legacy sub-part details and paid cockpit modes still in the page (see `docs/OWNER-QUESTIONS.md`). |

Additions from the adversarial requirements review, same rules:

| Item | Status | Commit | Notes |
|---|---|---|---|
| A — R080 | Fixed | `ce2c982` | `tools/pages/paid.mjs` also writes `build/paid/ready.json` (counts only). Checkout answers 409 `section_not_ready` for a section with nothing published in this deploy's paid bundle; `/api/sections` and `/api/account` add `ready`; the v2 account page shows «قريباً» instead of the buy buttons. Today's production build: section 1 not ready (0 published lessons/parts), sections 2 and 3 ready (260 library lessons). |
| B — R082/R091 | Fixed | `60bf104` | Same commit as L4. The legacy admin routes that stay (users list, find, reset) and the legacy month grant write `legacy_*` entries to the admin2 audit log. |
| C — Meyslon prompt | Fixed | `bd6a756` | The system prompt describes the Cessna 172, 737 and A380 + 747 sections, asks for Arabic answers (English only when the website's message asks, as the legacy English mode does), keeps the education-only and no-invented-numbers wording, and adds "no operational or maintenance authority". |
| D — webhook order | Fixed | `ae4b062` | See L3. |

Noticed, not fixed (not a security finding): the v2 sign-in form in `site/v2/common.js` treats only HTTP 200 as success, but `/api/auth/register` answers 201, so a successful registration there shows an error until the page is reloaded.
