#!/bin/bash
# The one command: build, validate the HTML, check the links, open every section in a browser (Arabic + English, 360 px + 1280 px),
# the page without 3D (three.js blocked, no WebGL: a plain message and a retry, every section still works), the accounts and the subscription (server with a fake ZainCash/Google/API, then the page), then Meyslon's AI: the server function against a fake API, and the three tiers in the page (Claude in the page -> the site's server -> offline).
# Needs: python3, node >= 22, `npm ci` (three.js for the tests, html-validate, the Anthropic SDK of the server function) and Playwright with its Chromium.
#
#   ./check.sh                  every step below, one after the other in the order of the list; the first step that fails stops the run
#   CHECK_JOBS=3 ./check.sh     the same steps, up to 3 test steps at once (about a third of the time on 4 cores)
#   CHECK_ONLY='walk|radio' …   only the steps whose command matches (a subset never says ALL CHECKS PASSED); CHECK_LIST=1 … prints the list
#
# With CHECK_JOBS=2 or more: the `first` steps (the generators' check, the build, the review copy) run first, alone and in this order,
# because every test reads what they write; then the `pool` steps, the longest first; then the `last` steps alone on the machine, because
# they measure speed (flight_perf_test: milliseconds per frame; flight_free_test: the flight in real time). Each step's output goes to its
# own file in CHECK_LOGS (default: a new folder in the temp folder); a failing step's output is printed as soon as it ends, the other
# steps go on, and the run ends with the list of what failed and exit code 1.
# The pool's steps share nothing: every server takes a free port, the pictures of a test are written and never read, content/c172/
# model-nodes.json is replaced in one move (check-3d), and only docs/cessna-3d-check.json is rewritten in the tree (as in the plain run).
# A new test is one more `step` line: step <first|pool|last> <about how many seconds> '<command>'. The seconds only order the pool.
set -e
cd "$(dirname "$0")"
{ [ -d node_modules/html-validate ] && [ -d node_modules/@anthropic-ai/sdk ]; } || npm ci

JOBS=${CHECK_JOBS:-1}; [[ $JOBS =~ ^[1-9][0-9]*$ ]] || { echo "CHECK_JOBS must be a whole number, 1 or more: $JOBS"; exit 2; }
SMOKE_ARGS=; [ $# -eq 0 ] || SMOKE_ARGS=$(printf ' %q' "$@")
ALL=0; PLAN=()                       # steps in the list; the steps this run takes: "when|seconds|command"
step() {                             # step <first|pool|last> <seconds> <command>: runs it here and now, or (CHECK_JOBS > 1) notes it for run_pool
  [[ $1 =~ ^(first|pool|last)$ && $2 =~ ^[0-9]+$ && -n $3 && $# -eq 3 ]] || { echo "check.sh: bad step line: $*"; exit 2; }
  ALL=$((ALL + 1)); [[ -z ${CHECK_ONLY:-} || $3 =~ $CHECK_ONLY ]] || return 0
  PLAN+=("$1|$2|$3"); [ -z "${CHECK_LIST:-}" ] || { printf '%-5s %5s s  %s\n' "$1" "$2" "$3"; return 0; }
  [ "$JOBS" -gt 1 ] || bash -c "$3"
}

step first    1 'node tools/legacy/lesson_class.mjs --check'   # every library lesson has a class, and the hide marks and the readable list are fresh (content/legacy/lesson-class.json)
step first    8 'node tools/legacy/c172_gen.mjs --check'   # the Cessna files of the legacy app (src/js/*.gen.js) are fresh: else run node tools/legacy/c172_gen.mjs
step first    2 './build.sh'
step first    4 'python3 tools/mksite.py'
step first    6 'node tools/pages/legacy_split.mjs'   # v2: the airliner library's paid text leaves the site page (build/paid/legacy.json)
step first    3 'node tools/pages/paid.mjs'   # v2: paid content bundled into the content function, never into dist/site
step first    1 'node tools/pages/c7_site.mjs'   # the Cessna lesson and part ids this deploy publishes, as two metas of the site page (the app never asks for another)
step first   10 'node tools/pages/build.mjs'   # v2: /c172, lessons, parts, cockpit, account, admin, legal pages, sitemap, manifest
step pool    60 'node tests/c172_gen_test.mjs'   # those files: classic ES2018 (and the page's script), no forbidden strings, run without three.js, the model on r128
step pool    60 'node tests/fly_phys_test.js'   # the flight physics headless (vm + three r128): A380/737/747 bit-identical to tests/fly_phys_snapshots.json and fly_phys_cover.json; the c172 data, its scenarios (tests/fly_phys_c172.json) and its calibration
step pool    20 "node scripts/validate-content.mjs --en-required ${VALIDATE_FLAGS:-}"   # all 302 Cessna files have their English: a missing *_en is an error; VALIDATE_FLAGS adds flags (--partial, --only=…, --warn)
step pool    10 'node scripts/check-secrets.mjs'
step pool    20 'npx html-validate dist/site/index.html dist/site/error.html dist/old-site/index.html && echo "HTML OK"'
step pool    10 'python3 tools/check_links.py'
step pool   400 "node tests/smoke.js$SMOKE_ARGS"
step pool    60 'node tests/no3d_test.js'
step pool    50 'node scripts/deploy-check.mjs'   # the quick check before a publish: the package is whole, and the home page, the base pages, a lesson, a part and the 3D open at 390 and 1280 px
step pool    40 'node tests/rescue_test.mjs'   # the friendly error page and its two buttons, the self-updating service worker, a dead host, no connection, an old visitor, a cut app page
step pool    45 'node tests/first_open_test.js'   # the full Claude copy's first screen as a phone with a real graphics card shows it: the opening scene, no text on another, the first card can be pressed
step pool    10 'node tests/ai_function_test.mjs'
step pool    10 'node tests/account_test.mjs'
step pool    15 'node tests/codes_test.mjs'   # activation codes (config/access.json: no payment, no free lesson): sign up, right / wrong / used / revoked / expired code, limits, races, the owner's panel, the tries log
step pool    60 'node tests/acct_page_test.js'
step pool   100 'node tests/codes_page_test.mjs'   # the codes from end to end in a browser with the real server functions: the owner makes one, a student signs up, wrong / right / used / revoked code, the tries limit, a batch
step pool    90 'node tests/c172_test.js'
step pool   120 'node tests/cockpit_old_test.js'   # the round dials, the simple flight and the displays on the model from inside the one cockpit, and the zoom
step pool   400 'node tests/cockpit_shell_test.js'   # the Cessna's one 3D cockpit inside the app: every way in ends in the one frame with the right route, kept while the sections change, back, theme, language, nothing over it, the old one only with ?flat=1, the place kept through the lock card, a code, the sign-in screen, and back to the lesson (dist/claude and dist/site, a stub in the frame)
step pool   170 'node tests/cockpit_unify_test.js phone'   # the one cockpit as a student meets it, in the published copy: every way in, both screens on from the first look, one scene for explore, fly and checklist, no button over another in the six states, a whole circuit flown inside the app
step pool   170 'node tests/cockpit_unify_test.js ipad'
step pool   170 'node tests/cockpit_unify_test.js desk'
step pool   800 'node tests/flight_overlay_test.js'   # the touch controls and the pilot's camera on four screens and at the eight sizes the page has inside the app, with real fingers: both displays readable, nothing over them, nor over another control; the 83 lesson hotspots
step pool   420 'I18N_ONLY=words,fly,lists,line,look,alone node tests/flight_i18n_test.js'   # the cockpit in English: no Arabic left on the page, back to the Arabic exactly, the look
step pool   200 'node tests/flight_embed_test.js'   # the cockpit's page inside the app's frame: the calls and messages of docs/cockpit-unify-contract.md
step pool   300 'node tests/c172_app_test.js'   # the Cessna as the fourth aircraft of the legacy app: 3D, cards, tabs, X-ray, 2D, switching without a new WebGL context
step first   10 'node tools/pages/review_book.mjs'   # the owner's private review copy (local only, never deployed): the labs test opens its app
step pool    40 'node tests/cessna_lessons_test.js'   # every library lesson rewritten for the Cessna (done in lesson-class.json): no airliner, no bad reading at any slider's end, no cut or crowded text in the drawing, English complete, its button shows Cessna parts
step pool     1 'node tools/legacy/lessons_en.mjs --check'   # every text of a rewritten library lesson has its English (content/legacy/lessons-en.d), and no pair is of a text that has gone
step pool    25 'node tests/hidden_lessons_test.js'   # the library lessons about other aircraft are hidden by a mark: none deleted or moved, in no list, count, search, quiz, plan or answer, the saved progress kept
step pool    75 'node tests/one_aircraft_test.js'   # the site shows the Cessna 172 alone and speaks to aviation students (src/js/000-visible.js): no airliner in any tab, page, search, counter, old link or old saved state
step pool     8 'node --test tests/motion_scenes.test.mjs'   # the lessons' motions (tools/SPEC.md) without a browser: the same place on the slider always gives the same picture, labels in both languages
step pool    25 'node tools/motion/boxes.cjs'   # the marks the motions draw over the 3D aircraft: where a part moves on the model, they move with it (and the guide's table of places)
step pool   100 'node tests/ui_faults_test.js'   # the faults of the owner's UI tour (docs/UI-FAULTS.md) stay fixed: site pages, app, flight page
step pool   120 'MOTION_PART=phone,desk node tests/motion_test.js'   # the same in a browser: six lessons, one of each kind, on a phone and a desktop: drag, play, steps, keys
step pool    90 'MOTION_PART=calm,copy,labels,view node tests/motion_test.js'   # reduced motion, the lessons copy, every name of every flat scene, the 3D view after a motion
step pool    90 'MOTION_PART=sweepa node tests/motion_test.js'   # every lesson with a motion opened once: the odd ones on a phone in Arabic,
step pool    90 'MOTION_PART=sweepb node tests/motion_test.js'   # the even ones on a desktop in English
step pool   110 'node tests/look_test.js app'   # the two ways of showing the chosen part (real look, amber in place): the app on a phone and a desktop
step pool    55 'node tests/look_test.js view && node tests/look_test.js parts'   # the same in the site's viewer, and every part of the catalogue drawn alone
step pool    40 'node tests/look_test.js sizes'   # its two buttons and its line on other screens: a small phone, phones on their side, a tablet
step pool   300 'node tests/c172_labs_test.js'   # the labs of the 200 Cessna lessons: the files, the contract, each lesson's lab drawn in Arabic and in English
step pool    90 'node tests/ai_test.js'
step pool   200 'node tests/fly_c172_d8_test.js'   # the Cessna's flight companions: missions («الثلاث» unchanged + «اهبط بالسيسنا»), texts, ATC, over-G, piston sound, ar and en
step pool   200 'node tests/fly_c172_d9_test.js'   # the Cessna's panel in the cockpit view (the "ga" family, never the airliner deck): KIAS tape from the verified facts, RPM, gallons, flap switch, ar and en, landscape and portrait; the seat view (D10: the second pass within the draw-call budget, the Cessna's window frame)
step pool   700 'node tests/regression.js'
step pool    60 'node tests/security_test.mjs'
step pool     5 'node tests/zaincash_v2_test.mjs'   # R086: the ZainCash v2 adapter against a fake gateway on 127.0.0.1 (no network, dummy credentials)
step pool   400 'node tests/v2_ui_test.js'
step pool    60 'node scripts/check-3d.mjs'
step pool   500 'node scripts/check-cessna-3d.mjs'   # the Cessna viewer part by part: the 100 cards (list and a click in the picture), paints, environments, explode, dispose, console
step pool   400 'node tests/sim/index.mjs'   # the live cockpit's pure modules in Node (params, systems, engine, nav, avionics, hits, ui, modes, the flight model, autopilot, loop), the files in parallel (ق112)
step pool  2400 'node tests/flight_cockpit_test.js'   # the live cockpit /c172/flight/: every control from its hit button or sheet, 44 px targets, draw calls per preset, 2017-2022, modes, memory after leaving
step pool   120 'node tests/flight_sim_hook_test.js'   # window.__sim on the live loop: every method, pause/step determinism, the air start level hands-off 30 s on the PFD, the chocks at run-up RPM, save and restore
step last   240 'node tests/flight_free_test.js'   # free flight: the start card behind the same check, the world through the windows, the overlay and the hit buttons, keyboard throttle and 3D lever, pause, cameras, settings, crash and «أعد» without a reload, «خروج», the phone's rotate message, a visitor's lock, no other host
step last    40 'I18N_ONLY=cost node tests/flight_i18n_test.js'   # what the English costs a frame
step last   275 'node tests/flight_perf_test.js'   # the flight frame budget, CPU x4 (SwiftShader: NOT GPU numbers): draw calls, triangles, one chunk a frame, no paints outside the seat, the adaptive pixel ratio, the ?perf=1 HUD; sim + displays JS reported against 6 ms (over today), under a regression ceiling
step pool   190 'node tests/flight_circuit_test.js'   # a whole left circuit flown by a pilot script through window.__sim on rwy 27: liftoff, pattern altitude +-100 ft, PAPI 2W2R on final, touchdown in the TDZ and on the centreline, no crash, stopped on the runway
step pool   285 'node tests/flight_full_test.js'   # the full flight in the page (Phase 6 core 2, mission 9): cold and dark, the walk-around on its cards, start, taxi, run-up, takeoff, circuit, landing, taxi back, shutdown, securing from the mission panel, debrief and logbook, through the real controls with no teleport, flown twice in fresh contexts with the same numbers (deterministic)
step pool   260 'node tests/flight_walk_test.js'   # the walk-around (Phase 6, M7): every point a 44 px marker in the stage and on top, its card from a real tap (placeholder paid words), the covers drawn on the model, removing the chocks, tie-downs and pitot cover frees the wheels and the pitot, 1280x800 mouse and 844x390 touch, no other host
step pool   120 'node tests/flight_drag_test.js'   # the hand on the 3D controls (cockpit-real): the wheel, throttle, mixture, flap lever, trim wheel, a pedal and a toe brake dragged by a real mouse (1280x800, «استكشف») and real fingers (844x390, «طيران»), read from sys.sw and from the drawn part; the springs, two fingers, a cancelled one, a knob turned up and round, a tap that still opens the card, the empty scene that still turns the head
step pool   150 'node tests/flight_radio_test.js'   # the radio calls (Phase 6, M8): the card beside the flight (placeholder paid templates), the real PTT held on the active COM: wrong frequency = no reply, the ground frequency = a reply heard through the radios, a tap = «short», the COM1 breaker out = «no_power», the tower closed = CTAF calls on its frequency, 1280x800 mouse and 844x390 touch, no other host
step pool  1600 'node tests/flight_controls_air_test.js'   # every operable control with real taps and drags while the aircraft flies on the live model (2017-2022 whole, 2023+ and the phone by cluster), the aircraft's own reaction, the lights at night; fails when docs/controls-air-check.json is stale
step pool   500 'node tests/flight_missions_fly_test.js'   # every mission (Phase 7, ق195) from its own start to its debrief in the page by the test pilot, no teleports: 12 good flights (S, 100, no aid) and 5 bad ones that lose exactly their criteria; every measured value found again from the flight model's own track; the logbook
step pool   285 'node tests/flight_mission_test.js'   # the mission screens (Phase 6 core): the start cards, the ladder's locks, the briefing (placeholder paid words, /api/cockpit/1 once), play with the top bar, «خذني إليه», the coach and the game checklist, the walk-around into the debrief (self-assessment, grade, «أعد» without a reload, «التالي»), the logbook, a crash, free flight logged at «خروج», the stack clear of the touch controls, 1280x800 mouse and 844x390 touch, a visitor's lock, no other host; core 2: every mission's briefing and start, m0's next defect, m1 started with the real controls (items tick themselves), m5a's debrief = the flight model's touchdown and a td_short landing, m6's engine failure at its height, the old app's keys and a corrupt log left byte-identical, the rotate message, no paid text for a visitor

declare -A CMD LOG T0; FAILED=(); DONE=0; TOP=$(date +%s)
start() {                            # start <command>: in its own process group; its output goes to its own file, its exit code to <file>.rc when it ends
  local n log; NR=$((NR + 1)); n=$(printf '%s' "$1" | grep -oE '[A-Za-z0-9_-]+\.(mjs|js|py|sh)|html-validate' | head -1); log="$LOGS/$(printf '%02d' $NR)-${n:-step}.log"; : >"$log.rc"
  setsid bash -c '( eval "$1" ) >"$2" 2>&1; echo $? >"$2.rc"' _ "$1" "$log" & CMD[$!]=$1; LOG[$!]=$log; T0[$!]=$(date +%s)
}
reap() {                             # waits for one running step to end (no exit code left behind = killed = failed) and says how it ended
  local pid= p rc s
  while [ -z "$pid" ]; do for p in "${!CMD[@]}"; do if [ -s "${LOG[$p]}.rc" ] || ! kill -0 "$p" 2>/dev/null; then pid=$p; break; fi; done; [ -n "$pid" ] || sleep 0.5; done
  rc=$(cat "${LOG[$pid]}.rc" 2>/dev/null) || true; rc=${rc:-137}; s=$(( $(date +%s) - T0[$pid] )); DONE=$((DONE + 1))
  if [ "$rc" = 0 ]; then echo "ok    $DONE/${#PLAN[@]}  $s s  ${CMD[$pid]}   | $(grep -v '^\s*$' "${LOG[$pid]}" | tail -1 | cut -c1-140)"
  else FAILED+=("${CMD[$pid]}   (exit $rc, ${LOG[$pid]})"); echo "FAIL  $DONE/${#PLAN[@]}  $s s  ${CMD[$pid]}   (exit $rc)"; echo "----- ${LOG[$pid]}"; cat "${LOG[$pid]}"; echo "----- end of ${LOG[$pid]}"; fi
  unset "CMD[$pid]" "LOG[$pid]" "T0[$pid]"; [ "$rc" = 0 ]
}
stop_all() { local p; for p in "${!CMD[@]}"; do kill -TERM -- "-$p" 2>/dev/null || true; done; }   # an interrupted run leaves no browser behind
run_pool() {                         # the parallel run of PLAN
  LOGS=${CHECK_LOGS:-$(mktemp -d "${TMPDIR:-/tmp}/birjis-check-XXXXXX")}; mkdir -p "$LOGS"; NR=0; trap stop_all EXIT; trap 'exit 130' INT TERM
  export BIRJIS_SIM_JOBS=${BIRJIS_SIM_JOBS:-1}                                                      # the Node suite is one step of the pool: one process, not one per core
  echo "check.sh: ${#PLAN[@]} steps, up to $JOBS at once; the output of each in $LOGS"
  local p when sec cmd
  for p in "${PLAN[@]}"; do IFS='|' read -r when sec cmd <<<"$p"; [ "$when" = first ] || continue; start "$cmd"; reap || { echo "CHECKS FAILED: a build step failed, no test was run"; exit 1; }; done
  while IFS='|' read -r when sec cmd; do [ -n "$cmd" ] || continue
    while [ ${#CMD[@]} -ge "$JOBS" ]; do reap || true; done; start "$cmd"
  done <<<"$(printf '%s\n' "${PLAN[@]}" | grep '^pool|' | sort -s -t'|' -k2,2nr)"
  while [ ${#CMD[@]} -gt 0 ]; do reap || true; done
  for p in "${PLAN[@]}"; do IFS='|' read -r when sec cmd <<<"$p"; [ "$when" = last ] || continue; start "$cmd"; reap || true; done
  echo "check.sh: $DONE steps in $(( ($(date +%s) - TOP) / 60 )) min, logs in $LOGS"
  [ ${#FAILED[@]} -eq 0 ] && [ "$DONE" -eq ${#PLAN[@]} ] || { echo "CHECKS FAILED: ${#FAILED[@]} of $DONE"; printf '  %s\n' "${FAILED[@]}"; exit 1; }
}
[ -z "${CHECK_LIST:-}" ] || exit 0
[ ${#PLAN[@]} -gt 0 ] || { echo "CHECK_ONLY=$CHECK_ONLY matches no step"; exit 2; }
[ "$JOBS" -eq 1 ] || run_pool
if [ ${#PLAN[@]} -eq "$ALL" ]; then echo "ALL CHECKS PASSED"; else echo "SUBSET PASSED: ${#PLAN[@]} of $ALL steps (CHECK_ONLY=$CHECK_ONLY), not the full check"; fi
