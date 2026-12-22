#!/bin/bash
# The one command: build, validate the HTML, check the links, open every section in a browser (Arabic + English, 360 px + 1280 px),
# the page without 3D (three.js blocked, no WebGL: a plain message and a retry, every section still works), the accounts and the subscription (server with a fake ZainCash/Google/API, then the page), then Meyslon's AI: the server function against a fake API, and the three tiers in the page (Claude in the page -> the site's server -> offline).
# Needs: python3, node >= 22, `npm ci` (three.js for the tests, html-validate, the Anthropic SDK of the server function) and Playwright with its Chromium.
set -e
cd "$(dirname "$0")"
{ [ -d node_modules/html-validate ] && [ -d node_modules/@anthropic-ai/sdk ]; } || npm ci
node tools/legacy/c172_gen.mjs --check   # the Cessna files of the legacy app (src/js/*.gen.js) are fresh: else run node tools/legacy/c172_gen.mjs
./build.sh
python3 tools/mksite.py
node tools/pages/legacy_split.mjs     # v2: the airliner library's paid text leaves the site page (build/paid/legacy.json)
node tools/pages/paid.mjs             # v2: paid content bundled into the content function, never into dist/site
node tools/pages/c7_site.mjs          # the Cessna lesson and part ids this deploy publishes, as two metas of the site page (the app never asks for another)
node tools/pages/build.mjs            # v2: /c172, lessons, parts, cockpit, account, admin, legal pages, sitemap, manifest
node tests/c172_gen_test.mjs          # those files: classic ES2018 (and the page's script), no forbidden strings, run without three.js, the model on r128
node tests/fly_phys_test.js           # the flight physics headless (vm + three r128): A380/737/747 bit-identical to tests/fly_phys_snapshots.json and fly_phys_cover.json; the c172 data, its scenarios (tests/fly_phys_c172.json) and its calibration
node scripts/validate-content.mjs --en-required ${VALIDATE_FLAGS:-}   # all 302 Cessna files have their English: a missing *_en is an error; VALIDATE_FLAGS adds flags (--partial, --only=…, --warn)
node scripts/check-secrets.mjs
npx html-validate dist/site/index.html dist/old-site/index.html && echo "HTML OK"
python3 tools/check_links.py
node tests/smoke.js "$@"
node tests/no3d_test.js
node tests/ai_function_test.mjs
node tests/account_test.mjs
node tests/acct_page_test.js
node tests/c172_test.js
node tests/c172_app_test.js         # the Cessna as the fourth aircraft of the legacy app: 3D, cards, tabs, X-ray, 2D, switching without a new WebGL context
node tools/pages/review_book.mjs    # the owner's private review copy (local only, never deployed): the labs test opens its app
node tests/c172_labs_test.js        # the labs of the 200 Cessna lessons: the files, the contract, each lesson's lab drawn in Arabic and in English
node tests/ai_test.js
node tests/fly_c172_d8_test.js      # the Cessna's flight companions: missions («الثلاث» unchanged + «اهبط بالسيسنا»), texts, ATC, over-G, piston sound, ar and en
node tests/fly_c172_d9_test.js      # the Cessna's panel in the cockpit view (the "ga" family, never the airliner deck): KIAS tape from the verified facts, RPM, gallons, flap switch, ar and en, landscape and portrait; the seat view (D10: the second pass within the draw-call budget, the Cessna's window frame)
node tests/regression.js
node tests/security_test.mjs
node tests/zaincash_v2_test.mjs     # R086: the ZainCash v2 adapter against a fake gateway on 127.0.0.1 (no network, dummy credentials)
node tests/v2_ui_test.js
node scripts/check-3d.mjs
node scripts/check-cessna-3d.mjs    # the Cessna viewer part by part: the 100 cards (list and a click in the picture), paints, environments, explode, dispose, console
node tests/sim/index.mjs              # the live cockpit's pure modules in Node (params, systems, engine, nav, avionics, hits, ui, modes, the flight model, autopilot, loop), the files in parallel (ق112)
node tests/flight_cockpit_test.js     # the live cockpit /c172/flight/: every control from its hit button or sheet, 44 px targets, draw calls per preset, 2017-2022, modes, memory after leaving
node tests/flight_sim_hook_test.js    # window.__sim on the live loop: every method, pause/step determinism, the air start level hands-off 30 s on the PFD, the chocks at run-up RPM, save and restore
node tests/flight_free_test.js        # free flight: the start card behind the same check, the world through the windows, the overlay and the hit buttons, keyboard throttle and 3D lever, pause, cameras, settings, crash and «أعد» without a reload, «خروج», the phone's rotate message, a visitor's lock, no other host
node tests/flight_perf_test.js        # the flight frame budget, CPU x4 (SwiftShader: NOT GPU numbers): draw calls, triangles, one chunk a frame, no paints outside the seat, the adaptive pixel ratio, the ?perf=1 HUD; sim + displays JS reported against 6 ms (over today), under a regression ceiling
node tests/flight_circuit_test.js     # a whole left circuit flown by a pilot script through window.__sim on rwy 27: liftoff, pattern altitude +-100 ft, PAPI 2W2R on final, touchdown in the TDZ and on the centreline, no crash, stopped on the runway
node tests/flight_full_test.js        # the full flight in the page (Phase 6 core 2, mission 9): cold and dark, the walk-around on its cards, start, taxi, run-up, takeoff, circuit, landing, taxi back, shutdown, securing from the mission panel, debrief and logbook, through the real controls with no teleport, flown twice in fresh contexts with the same numbers (deterministic)
node tests/flight_missions_fly_test.js # every mission (Phase 7, ق195) from its own start to its debrief in the page by the test pilot, no teleports: 12 good flights (S, 100, no aid) and 5 bad ones that lose exactly their criteria; every measured value found again from the flight model's own track; the logbook
node tests/flight_walk_test.js        # the walk-around (Phase 6, M7): every point a 44 px marker in the stage and on top, its card from a real tap (placeholder paid words), the covers drawn on the model, removing the chocks, tie-downs and pitot cover frees the wheels and the pitot, 1280x800 mouse and 844x390 touch, no other host
node tests/flight_radio_test.js       # the radio calls (Phase 6, M8): the card beside the flight (placeholder paid templates), the real PTT held on the active COM: wrong frequency = no reply, the ground frequency = a reply heard through the radios, a tap = «short», the COM1 breaker out = «no_power», the tower closed = CTAF calls on its frequency, 1280x800 mouse and 844x390 touch, no other host
node tests/flight_mission_test.js     # the mission screens (Phase 6 core): the start cards, the ladder's locks, the briefing (placeholder paid words, /api/cockpit/1 once), play with the top bar, «خذني إليه», the coach and the game checklist, the walk-around into the debrief (self-assessment, grade, «أعد» without a reload, «التالي»), the logbook, a crash, free flight logged at «خروج», the stack clear of the touch controls, 1280x800 mouse and 844x390 touch, a visitor's lock, no other host; core 2: every mission's briefing and start, m0's next defect, m1 started with the real controls (items tick themselves), m5a's debrief = the flight model's touchdown and a td_short landing, m6's engine failure at its height, the old app's keys and a corrupt log left byte-identical, the rotate message, no paid text for a visitor
echo "ALL CHECKS PASSED"
