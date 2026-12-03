# Adversarial requirements review: Birjis v2 (`upgrade/birjis-v2`, 2026-12-03)

**Scope.** This is an independent review against `docs/BRIEF.md`, `docs/requirements.json` (116 requirements, 109 marked `passes: true`), `PLAN.md`, `progress.md`, `docs/OWNER-QUESTIONS.md` and `CLAUDE.md`. The reviewer did not build the code.
- **Reviewed at:** HEAD `6603008`. The working tree also had another agent's uncommitted changes to `tests/account_test.mjs` and `tests/security_test.mjs`.
- **What I changed:** only this file. Nothing was committed, pushed or deployed, and no external service was called.
- **Not re-reported:** the known false items (R014, R086, R087, R097, R114–R116), except where the docs misdescribe them (section B).
- **Overlap:** where a finding overlaps `docs/review/security-review.md`, that report is cited instead of repeated.

**للمالك (بالعراقي):**
- الشغل كبير ومعظمه صحيح.
- أخطر شي: القسم 1 (سيسنا) بالإنتاج ما بيه ولا درس ولا بطاقة قطعة، لأن كل الدروس مسودات. إذا فعّلت البيع هسه، الطالب يدفع 10$ وما ياخذ شي.
- الاشتراك الشهري القديم بعده شغّال، ويفتح الأقسام الثلاثة سوه.
- الصفحة الرئيسية `/` ما بيها تذييل ولا إخلاء عدم التبعية، وصفحة «تواصل» ما بيها ولا طريقة تواصل.
- دليل النشر `DEPLOY.md` قديم: يگلك اسحب المجلد، وهذا يطيّح الدخول والدفع.

**Commands run (outputs quoted where they are used as evidence):**

| Command | Result |
|---|---|
| `node scripts/validate-content.mjs` | `engineer=100 pilot=100 parts=100 errors=0` (62 warnings) |
| `npm run test:security` | `SECURITY OK: 72 checks`, with `paid content: {"lessons":0,"parts":0,"legacy":260,"drafts":false}` |
| `python3 tools/content/catalog_from_brief.py --check` | `catalogs match BRIEF.md` |
| `npm run check:secrets` | `OK: 892 files scanned` |
| `npm run check:links` | `LINKS OK` |
| `node tests/c172_test.js` | passed (run earlier in this review) |
| `node tests/v2_ui_test.js` | 30 checks passed (run earlier in this review) |
| `node scripts/check-3d.mjs` | passed (run earlier; its output file was restored afterwards) |
| `tests/regression.js` | 69 checks |
| `tests/smoke.js --quick` | `SMOKE OK: 76 section openings, 0 console errors, 1 warning(s)` |
| `tests/acct_page_test.js` | `ACCOUNT PAGE OK: 40 checks` |
| `tests/no3d_test.js` | `NO-3D OK: 11 checks` |

Greps were run on `dist/site` as built at 16:13.

---

## A. Requirements marked `passes: true` that are not met

| id | Why it does not pass | Evidence | Sev. | Concrete fix |
|---|---|---|---|---|
| **R080** (with R051 and OWNER-QUESTIONS §10) | **Section 1 delivers nothing in production.** All 200 lessons are `draft` and the parts are 95 draft plus 5 needs_review. Production therefore bundles 0 lessons and 0 part cards, publishes no lesson pages and no free lessons, and the part API returns 404 even to subscribers. The home card still advertises "200 درس … و100 قطعة". OWNER-QUESTIONS §10 says production shows titles **and summaries** with the badge «مسودة قيد المراجعة». In fact it shows titles only, with the chip «قيد المراجعة» and no link. OWNER-QUESTIONS §5 tells the owner to set IQD prices and then enable sales, with no warning. | Build: `paid content: {"lessons":0,"parts":0,…,"drafts":false}`. `dist/site/c172/lessons/index.html`: 200× `chip draft">قيد المراجعة`, 0 lesson links, and the E002 summary appears 0 times. `dist/site/sitemap.xml`: 0 lesson pages. `netlify/functions/content.mjs:36` returns 404 when a part is missing from the bundle. `src/js/186e-x_sections.js:6` has the card text. Brief:107 promises a free tier, «مجاناً … وأول درس من كل وحدة». | **High** | Correct OWNER-QUESTIONS §10 and §5. Refuse checkout for a section whose published lesson count is 0 (in `checkout.mjs`, or through `sales_enabled`). Publish the reviewed lessons, at least the 14 free ones, before selling. Make the card text match what production actually serves. |
| **R082** | **The legacy monthly plan acts as a bundle, which the brief forbids.** (a) Any user with `paidUntil > now` who is not yet `migratedV2` gets `migration_sections` [1,2,3]. That includes users whose month was bought or granted *after* v2 went live. (b) After migration, a legacy month still opens sections 2 and 3 together. (c) An admin2 revoke of section 2 or 3 does not take effect while `paidUntil > now`. | `content.mjs:18` opens sections 2 and 3 whenever `isActive(u)`. `netlify/lib/commerce.mjs:117` checks only `!migratedV2 && paidUntil>now`. New `paidUntil` values still come from four places: `account.mjs:120-145` (the legacy ZainCash start/return, which grants at `:145`), `account.mjs:161-163` (`/api/admin/grant`), the buttons at `src/js/186d-x_acct~plans.js:97,113`, and the old admin panel at `src/js/186c-x_acct.js:167`. Brief:216: «كل قسم صلاحية مستقلة … لا تضف باقات». See also security-review L2 and L4. | Med (High if the legacy `ZAINCASH_MERCHANT_ID/SECRET/MSISDN` + `PRICE_IQD` are set in production) | Migrate only `paidUntil` values written before a fixed `V2_CUTOVER` date. Return 410 from `/api/pay/zaincash/*` and `/api/admin/grant`, and hide both legacy buttons. Drop `content.mjs:18` once migration has run. |
| **R091** | **Not every admin action is audited.** The old admin API (list users, grant months, **reset password**, find) is still live, and nothing in it writes to `admin_audit_log`. | `account.mjs:150-166`. `grep -c audit netlify/functions/account.mjs` returns 0. The password reset is at `:164` and the month grant at `:161-163`. The old app's admin panel still calls these routes (`186c-x_acct.js:167`). | Med | Remove these routes (410), or route them through `admin2.mjs` with an audit entry for each one. |
| **R035, R107** | **The site's main page, `/`, has none of the footer items.** It has no about, contact, social, sources, privacy, terms or refund links and no non-affiliation disclaimer; only the prerendered v2 pages carry the footer. **The contact page has no contact method at all**, yet the refund and privacy pages send users to it. Neither gap is in OWNER-QUESTIONS. | `dist/site/index.html`: 0 matches for `غير تابع`, `/privacy`, `/terms`, `/refund` and `/credits`. Brief:12 lists «ولا تذييل (من نحن/تواصل/المصادر/الخصوصية)» as a defect of the live site, and brief:265 asks for the full footer. `/contact/` reads «إنستغرام: (يضيف المالك الرابط) تيليغرام: (…) تيك توك: (…)» (`tools/pages/build.mjs:226`). | Med | Inject the v2 footer (`build.mjs:83-88`: links, `NOT_AFFILIATED`, `NOTICE`) into the app page in `mksite.py`. Put a real e-mail or WhatsApp on `/contact/`, and add an OWNER-QUESTIONS item for the social links. |
| **R106** | **DEPLOY.md is stale and would break v2 if followed.** | §2 says to drag-and-drop `dist/site` (`DEPLOY.md:22`), but `netlify.toml:2` says such a deploy "carries no function": no sign-in, checkout, webhooks, paid content or Meyslon. §3 drags `dist/old-site` onto **birjis** (`:30`), which OWNER-QUESTIONS §9 says is Git-linked to `main`, so the next push replaces it. `:99`, `:106` and `:112-119` still describe the monthly plan, the old admin ("شهر أو 3 أشهر أو سنة") and «القفل حالياً داخل الصفحة». It never explains how to set `PRICE_IQD_1..3`, `SALES_ENABLED` or `VOUCHER_PEPPER`. | Med | Rewrite §1–§6 for v2: Git deploy (branch → PR → `main`), the full environment variable list, and the 301 step chosen according to the OWNER-QUESTIONS §9 decision. |
| **R033** | **The Lighthouse runs do not show what the requirement asks.** They were run locally, not on a deploy preview. The viewer score covers only the poster, because the 3D scene never started. The lesson measured (E001) is not generated in production, and the home run did not finish. | `docs/lighthouse/README.md:2` ("ليس deploy preview"), against brief:290 «Lighthouse (موبايل) على deploy preview». `viewer.json`: TBT 0 ms, and the only scripts were `site-data.js`, `common.js`, `viewer/main.js` and one chunk. `site/v2/viewer/main.js:16,21` keeps the poster on a coarse pointer at under 820 px, which is Lighthouse's mobile emulation. `home.json` has the runWarning "The page loaded too slowly to finish…" and TBT 161,241 ms. | Med | Re-run on a deploy preview. Measure the viewer with `#viewer` (which calls `start()`) so the 3D is included, and re-run the home page until it completes. |
| **R048** | **Glossary use is neither consistent nor introduced in English.** The requirement asks for glossary terms used consistently, with English (and ATA) at first mention. The validator only checks that `key_terms` ids resolve. | My scan, ignoring diacritics: of 2,283 key_terms, the glossary's Arabic form never appears in the body for **562** (in 177 lessons; plurals and synonyms are counted here). Of the 1,721 present, **251** (in 136 lessons) have neither the English name nor its abbreviation anywhere in the lesson. Example: E005 uses «الصيانة الوقائية» but never "Preventive maintenance". | Med | Add a validator rule: each key_term's `ar` appears in the body, and its `en` (or abbreviation) appears in the same block as the first occurrence. Then fix the 251. |
| **R113** | **The required screenshots are incomplete.** | `docs/screenshots/after/` has 26 files (13 views × 2). Missing from brief:289: the viewer exploded, X-ray and cutaway views, the classic cockpit (only one cockpit view exists), and the payment page. | Low | Add those views at both sizes and update `COMPARISON.md`. |
| **R057** | **The wings move up instead of outward** (brief:152 «الجناحان للخارج»). | `site/v2/viewer/model.js:111` has `part("wing", [], {…, explode: [0, 0.35, 0]})`. Both wing skins are children of this one group (`:108-112`), and `main.js:163` applies one offset per group. | Low | Split into `wing_l` and `wing_r` groups with `±z` explode offsets. |
| **R108** | **Two skills were never tried, and one deviates from the brief.** Brief:276 says «جرّب كل skill مرة على مهمة حقيقية وأظهر النتيجة». `optimize.sh` also drops the brief's `-tc` (KTX2) flag without documenting why. | No trial is recorded for `optimizing-3d-models` (there is no GLB or `assets/` in the repo) or for `deploying-preview`; `progress.md:45` only lists them. `.claude/skills/optimizing-3d-models/scripts/optimize.sh:6` is `-kn -km -ke -cc -si`, against brief:138 `-kn -km -ke -cc -tc -si 0.6`. | Low | Run `optimize.sh` on a sample GLB and record the output. Add `-tc` or document the reason it is left out. |
| **R105** | **`/`, the manifest's `start_url`, does not link the manifest**, and there is no service worker. | `dist/site/index.html` has 0 matches for `rel="manifest"`; the v2 pages do link `/manifest.webmanifest` (`start_url` "/", 4 icons). `grep serviceWorker` returns 0. | Low | Add `<link rel="manifest">` to the `src/app.html` head. |
| **R112, R103** | **The link checker covers only `/`.** The 118 v2 pages and the source URLs are never checked. PLAN.md promises unchecked links are marked «لم يُفحص», but no code does it. `check.sh`'s html-validate also skips the v2 pages. | `tools/check_links.py:13` reads only `dist/site/index.html`, and its output is "21 references, 9 external URLs". `PLAN.md:83`. A sample of v2 pages gives 25 html-validate errors (`no-inline-style`, `no-implicit-button-type`). My own crawl of the v2 pages found no broken internal link. | Low | Crawl `dist/site/**/*.html` in `check_links.py`, mark unreachable `sources.json` URLs «لم يُفحص», and run html-validate on the v2 pages. |
| **R011** | **The regression test does not prove old data loads.** It never checks that saved notes come back, and it never seeds the `birjis-*` or `bw-*` keys. | `tests/regression.js:71`: `indexedDB.open("birjis-notes")` always succeeds because it creates the database. It seeds only 5 `atlas-*` keys (`:28-29`). The app reads `bw-auto`, `bw-last`, `bw-seen`, `bw-skip-t`, `bw-welcome-done`, `birjis-acct`, `birjis-profile` and `birjis-stage`. | Low | Seed a note record plus `bw-*` and `birjis-*` keys, and assert that they appear. |
| **R079** | **`content/sections.json` has no price fields.** The requirement text and brief:214 put `price_usd`, `price_iqd` and `sales_enabled` there. | They live only in `config/pricing.json:7-19`. Brief:106 allows `pricing.json` for IQD, and `PLAN.md:45` documents the split. | Low | Amend R079's text to point at `pricing.json`, or mirror `price_usd` into `sections.json`. |
| **R031** | **Automatic quality has only two levels.** Brief:70 asks for automatic low/medium/high; medium is reachable only by hand. | `site/v2/viewer/main.js:31`: `auto` gives `PHONE ? "low" : "high"`. | Low | Step down or up automatically on measured frame time. |
| **R080** (cards) | **The home cards are missing the brief's preview and server price.** Brief:215 asks for «معاينة 3D أو صورة». | `186e-x_sections.js:6-14` has no image or preview, and the price is a constant in client code (`usd:10/15/20`) rather than the server's `pricing.json`. | Low | Add a poster image and read the prices from `/api/sections`. |

Count: **16 rows covering 17 distinct ids** (R080 has two rows). By severity: 1 High, 6 Medium, 9 Low.

## B. Known gaps that the docs misdescribe

1. **The v2 cockpit's paid modes are also exposed (part of R014).**
   - OWNER-QUESTIONS §13.3 and `CLAUDE.md:56` place the paid cockpit modes only "inside the app page".
   - The new `/c172/cockpit/` is also locked only in the browser: `site/v2/cockpit/main.js:22` sets `PAID` from `me.ent`, and `:192` locks on that.
   - The checklist text ships in public JS: 21 of 23 step strings from `STEPS_OF` (`:207`) are present, `\u`-escaped, in `dist/site/v2/<hash>/cockpit/main.js`.
   - Fix: add this to §13, or serve `STEPS` from `/api/…`.
2. **R097 points to a note that does not exist.**
   - `progress.md:85` says R097 is known, «انظر OWNER-QUESTIONS», but OWNER-QUESTIONS has no intro entry.
   - The owner's cancellation is recorded only in commit `b8350c6` ("The owner asked to cancel the intro").
   - Fix: add one line to OWNER-QUESTIONS.
3. **OWNER-QUESTIONS §4 overstates what dropping in GLB files would do.**
   - It says to drop GLBs into `assets/source-models/` and the `tools/3d/` pipeline runs on them.
   - But the viewer has no `GLTFLoader`, Meshopt or KTX2 code (grep `site/v2/viewer` returns 0), so an optimized GLB cannot be shown without new viewer code that maps nodes to part ids.
   - Fix: say so in §4.
4. **OWNER-QUESTIONS §10 is wrong about what production shows:** see row R080 in section A.

## C. Brief items missing or only partly covered

| Brief line (quoted) | Status | Evidence |
|---|---|---|
| 107: «مجاناً تصفح المجسم وأسماء القطع، **وأول درس من كل وحدة**، ووضع الاستكشاف في القمرة» | **Missing requirement.** No requirement covers the free first lesson of each unit, and production has 0 free lessons. | `requirements.json` has no entry for it; see row R080 in section A. |
| 69, 71, 139: «وخامات KTX2 بدقة 1k–2k» / «ومجسم «hero» خفيف أولاً ثم التفاصيل» / «أخرج نسختين: `*-hero.glb` … و`*-detail.glb`» | Missing | The viewer is procedural only, with no GLB loader and no hero/detail split. OWNER-QUESTIONS §4 explains why there are no models, but not the missing loader. |
| 153: «وأغطية مصمتة للأسطح المقطوعة بتقنية stencil (webgl_clipping_stencil)» | Partial | `grep -i stencil site/v2/viewer` returns 0. `main.js:3` says "cut faces tinted" (tinted, not capped). |
| 72: «وتأكد أنه يعمل داخل متصفحات التطبيقات» | No evidence | No test or record for Instagram, Telegram or Facebook in-app browsers. All tests use desktop Chromium. |
| 240: «(2) حمّل الدفعة pending … (3) قارن المبلغ … (4) أدخل الحدث في webhook_events» | Order differs | `netlify/functions/commerce.mjs:71` records the event (`firstTimeEvent`) **before** `:73` loads the payment and `:76` checks it. This also contradicts `CLAUDE.md:54`. See security-review L3. |
| 178: «body[] (كتل من الأنواع: … diagram …)» | Partial | 91 diagram blocks (30 ids) and 0 SVG files. Every one renders «مخطط قيد الإعداد» (`site/v2/render.mjs:33`). This is not in OWNER-QUESTIONS, TODO-VERIFY or progress. |
| 181: «كل درس فيه زر «اعرض على الطائرة» (show3d) على الأقل حيث ينطبق» | Partial | E005, E009 and P048 list related `parts` but have no `show3d` block. The other 12 lessons without one are airspace and weather topics, where it does not apply. |
| 342 (needs_review seed): «مطابقة سرعات وحدود IM 2004 لـPOH طائرات NXi الحالية» | Partial | The speed facts are `verified`, with the note «تحقق من POH لطائرات NXi» (`content/facts/c172s.json`, e.g. `speed.vne`). That note is never rendered; `render.mjs:19` badges only `needs_review`. Users see the IM 2004 values with no NXi caveat beyond the general disclaimer. |
| 254 vs 107: «مع مزامنة على الخادم للمسجّلين» vs «مدفوعاً … ومزامنة التقدّم» | Conflict not raised | `/api/progress` syncs for any signed-in user (`commerce.mjs:7,42`). The brief contradicts itself and OWNER-QUESTIONS does not record a decision. |
| 13: Meyslon serves Arabic learners on all sections | Stale prompt | `netlify/functions/ask.mjs:24` still says "a free educational website … about three aircraft (A380, 747-400, 737-800)". It does not mention the Cessna 172 or paid sections, yet «اسأل ميسلون عن هذا» is offered from Cessna lessons. |
| 265: «والمصادر والاعتمادات» | Partial | `/credits/` shows the internal note "prior_research: verify the link is live" to users 33 times (it comes from `content/sources.json` `notes`). |
| 24 (RTL rules) / smoke | Minor | `WARN en 360px: section "ckpt" scrolls sideways` (old app, English mode). |
| Build hygiene | Minor | `dist/site/c172/lessons/` still holds 159 lesson pages from a 12:15 drafts build; the 16:13 production build removes only `dist/site/v2` (`build.mjs:42`). They are 11 KB shells whose body comes from the API. Netlify builds from a clean checkout, but a drag-and-drop deploy as in DEPLOY.md §2 would publish them. |

## D. Requirements verified as genuinely passing (90)

- **R001, R003, R004, R005:** `git log`, `git diff --diff-filter=D` (no deleted features or lessons), the branch is pushed to `hassam`, and `main` is untouched.
- **R006, R007, R009:** `tests/smoke.js --quick` (76 openings, 0 console errors) and the e2e runs.
- **R008:** `docs/screenshots/before/`, mobile and desktop.
- **R010:** `tests/account_test.mjs` (42 checks).
- **R012:** `npm run check:secrets` OK; `.env` is in `.gitignore`; the values in `.env.example` are empty.
- **R013, R015–R023:** `npm run test:security` (`SECURITY OK: 72 checks`), plus reading the code: `checkout.mjs` accepts `section` only, and `checkout.mjs`/`redeem.mjs` carry `rateLimit` and `tooMany`.
- **R024–R029:**
  - Grep of `dist/site/**`: v2 pages have `lang="ar" dir="rtl"`, there is no physical left/right CSS in `site/v2`, and inputs have `dir=auto`.
  - `.dir-icon` is mirrored and the cockpit has `dir="ltr"`.
  - The OFL font files are self-hosted with `font-display: swap` and `unicode-range`.
  - `NF = Intl.NumberFormat("en-US")` in `common.js`.
- **R030, R053, R054:** `node scripts/check-3d.mjs`, three r187 `WebGLRenderer`, and all `mesh_node` entries resolve.
- **R032:** `viewer/main.js:17-22` (poster first; IntersectionObserver on desktop).
- **R034:** no logo files or brand marks found by grep in `dist/site` or `site/v2`.
- **R036–R047, R049, R050, R052, R110:**
  - `node scripts/validate-content.mjs` (100/100/100, 0 errors).
  - `catalog_from_brief.py --check`.
  - `render.mjs:41` DISCLAIMER.
  - The `NOTICE` and `NOT_AFFILIATED` text matches the brief (`build.mjs:15-16`).
  - 26 reports in `docs/factcheck/` cover all 200 lessons and 100 parts.
  - `REVIEW-QUEUE.md`.
- **R051:** `tools/pages/paid.mjs` and `build.mjs:146` (drafts hidden in production; badge shown on previews). The doc problem is covered under R080.
- **R055, R056, R058–R077:**
  - `node tests/v2_ui_test.js` (30 checks) and `node tests/c172_test.js`.
  - `content/c172/cockpit.json` has 83 hotspots covering every appendix D id.
  - RoomEnvironment, NeutralToneMapping and a contact shadow (`viewer/main.js:36,61,80`).
  - The legacy viewer features are present (airflow, hangar, livery, fullscreen).
  - `tools/3d/inspect.mjs`.
- **R078:** `content/zones.json`.
- **R081, R089:** `tests/acct_page_test.js` (40 checks).
- **R083–R085, R088, R090, R092–R096:**
  - `test:security`.
  - `netlify/lib/commerce.mjs`: expiry is `max(expires_at, now) + days`, with conditional writes.
  - `reminders.mjs` (daily; 30/7/1 days; reconcile).
  - The fib and paytabs adapters are off.
  - `ask.mjs` has a per-user limit and a gentle message when credit runs out.
  - `tests/regression.js` (69 checks; the library is served from `/api/legacy`).
- **R098, R099, R101, R102:** `v2_ui_test`, `tours.js` (P069, E074, E047, E091, E063), and the lesson buttons and states in `common.js`.
- **R100:** `common.js` badges (5, matching brief:254) plus `/api/progress` merge with a localStorage fallback. See the conflict noted in section C.
- **R104:** OG, Twitter and JSON-LD (Course/LearningResource) on lesson and part pages.
- **R109:** `CLAUDE.md` is 56 lines and includes the compacting line.

**Not verified by me:**
- **R002:** I have no copy of the original prompt to compare.
- **R111:** I did not run `npm run build` myself. The `dist/site` timestamps (16:13) and security-review.md ("npm run build (ok)") indicate it passed.
