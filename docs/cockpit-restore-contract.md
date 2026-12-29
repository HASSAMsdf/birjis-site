# Contract: the restored cockpit (tabs, play mode, end card)

Work of the 13th prompt (2026-12-29). Reference commit `e083b84`. It adds to `docs/cockpit-unify-contract.md`; where the two differ, this one counts.
Facts it rests on: the inventory (`docs/COCKPIT-RESTORE-INVENTORY.md`). Decisions: `docs/flight-decisions.md` from ق264.

## 1. Words
- **View** (`S.view`, unchanged): `explore`, `check`, `fly`. `explore` and `check` hold the aircraft where it is; in `fly` it moves.
- **Tab** (`S.tab`, new), in this order: `cockpit` القمرة، `missions` المهمات، `full` رحلة كاملة، `free` طيران حر، `logbook` دفتر الطيار.
- **Play** (`S.play`, new): `view === "fly"`. The five tabs' bar is not on the screen then; the flight has the whole of it. Play starts only from «ابدأ الطيران» of a list (or an address that asks for a flight) and ends on the tab it was started from.
- One iframe, one canvas, one renderer, one aircraft. A tab never reloads the model and never moves a switch: `missions`, `full`, `free`, `logbook` are pages laid over the held scene (`loop.hold`).

## 2. Routes (app -> frame, `__ck.show(route)`)
`{ view, start, mission, hl, panel, screen }`; `screen`: `missions | full | free | logbook | brief` (`brief` needs `mission`), `scenarios` is read as `free`.
| Address in the app | Route |
|---|---|
| `#c172-cockpit[?hl=&panel=]` | `{view:"explore",hl,panel}` |
| `#c172-missions`, `#c172-full`, `#c172-free`, `#c172-logbook` | `{screen}` |
| `#c172-scenarios` (old) | `{screen:"free"}` |
| `#c172-mission-<id>` | `{screen:"brief",mission:id}`: the briefing, as `#mission-<id>` did in the reference |
| `#c172-play-<id>` (new) | `{view:"fly",mission:id}`: the mission starts |
| `#c172-fly[-<start>]` | `{view:"fly",start}` |
Old addresses of the flight page: `#cockpit` → cockpit, `#missions`, `#logbook` → the same tab, `#mission-<id>` → the briefing, `#play-<id>` → play, `#fly-<start>` → fly. The locks are those of `gate()` (explore and the pages' titles free; the four other modes, the missions, the flights and the logbook need section 1's code, exactly as before).

## 3. Messages
Frame → app (`post(ev, data)` of `nav.js`): `ready`, `view {view}`, `exit`, `go {to}`, `lost` as before, and
- `tab {tab, mission?}`: the student went to another tab (or a briefing: `mission`), or the answer to a route. The app marks its address, nothing is drawn again.
- `play {on:true, start?|mission?}` / `play {on:false, tab}`: play began or ended. Sent inside the tap that starts it, so that the app may ask for full screen.
- `full {on}`: the full-screen button inside was pressed.
App → frame (`window.__ck`): `show, hide, theme, lang, state` as before, and
- `safe({t,r,b,l})`: the page's safe-area insets in CSS px (the frame adds none of its own when it was told; the app then lays `#ckLive` edge to edge in play).
- `full(on)`: the browser's full screen is on or off (for the button's state).
`state()` gains `tab`, `play`, `turn` (the turn screen shows).

## 4. The app's side of play (lane E)
On `play {on:true}`: class `play` on `#ckLive` and `ckPlay` on `<html>` at any window size (the app's bars hidden, as today's short window does), then, each step caught alone: full screen of `#ckLive`, `screen.orientation.lock("landscape")`, a screen wake lock (asked again when the page is visible).
- Full screen is asked for by itself only on a touch screen whose browser has `screen.orientation.lock` (a phone or tablet with Android). A desktop has the button. iPhone has no full screen for an element; on iPad a swipe down leaves it, and pulling the wheel is a swipe down: on both the in-page mode is the whole of it, and the button is there where the browser has full screen.
- Leaving the browser's full screen never ends or pauses play. A refusal is silent.
- The browser's back leaves play first (one history entry of its own), then the cockpit.
On `play {on:false}` everything is put back, the same tab stays.

## 5. The play screen (lanes C1, C2, core)
Stage = the whole frame, `top: 0`. LTR geometry, never mirrored by the page's direction.
- **Turn screen**: touch screen and upright (`(orientation:portrait) and (pointer:coarse)`), only while a flight is played: «دوّر جهازك بالعرض», the flight paused, an exit; it goes on by itself when turned, only if the turn screen paused it. Never over the end card.
- **Zones** (`flyFrame(... play:true)`): bottom left the yoke pad, above it «ثبّت» and «الخليط»; bottom right the levers (throttle outermost, flaps, trim) with the brakes in the row under them; bottom centre the rudder in a row of its own under the displays. Every control ≥ 44 px, `EDGE` + safe area from the edges, none over the two displays nor the runway. `yokeSide:"right"` mirrors it.
- **Corners** (`playhud.js`), 44 px, half transparent: right corner exit, pause, hide; left corner camera, radio, map; a desktop also full screen. The hide button hides everything but itself (small, faint) and pause; the 3D cockpit's own controls go on working.
- **Objective**: one line, top centre, between the corners, no wider than 300 px in the seat view: the stage of the flight and what it waits for; under it, when the waited item is the student's own, its button «تم» / «أكّد», and «خذني إليه».
- **Read-outs** in the chase and tower views only: speed, altitude, heading, engine RPM, flaps; small, one row.
- **Pause card**: «كمّل»، the mission's list، «الجولة حول الطائرة»، the sound, the settings, the keys (desktop), full screen, «أعد من البداية»، «خروج».
- Settings: `yokeSide` (`left` default), `btnSize` (`small|normal|large`), `btnAlpha` (0.35–0.95, default 0.62), added to `birjis-flight-settings` v 1 (absent = default; the old `hand` stays in the file, unread by play).

## 6. The end of a flight (lane D, core)
`sim/landing.js` says when a free flight ended and how. Free: card «هبطت بأمان» only when `landing.safe`. A mission: «خلصت المهمة» (the debrief). Full flight: after its last stage. Crash or an unsafe landing: an honest card, «حاول مرة ثانية». The logbook's rules are not changed.

## 7. Files and who writes them
| Lane | Files |
|---|---|
| core | `site/v2/flight/main.js`, `modes.js`, `nav.js`, `flight.css` (the bar, the tabs, the panel, the pages), `build` wiring |
| C1 | `flyframe.js`, `controls.js`, `settings.js`, `place.js` and their Node tests |
| C2 | new `playhud.js`, `map_view.js`, their Node tests, their styles in new `play.css` |
| D | new `endcard.js`, `mission_view.js` (the debrief), their Node tests, styles in new `endcard.css` |
| E | `src/js/186t…`, `188…`, `146…`, `144…`, `154…`, `src/app.html`, `tools/pages/*`, `netlify/functions/ask.mjs`, `site/v2/viewer/main.js` (label only) |
| P1, P2 | the parts: `content/catalog`, `content/c172/parts`, `site/v2/viewer/parts`, docs |
A lane that needs a change in another lane's file writes it in its report instead. New Arabic words of `site/v2/flight/*.js` and `sim/*.js` get their English in a new file per lane, `site/v2/flight/i18n_<lane>.js`, exporting `WORDS` in the form of `i18n_words.js`; the core joins them.

## 9. Added after the lanes (2026-12-29)
- **Frame → app, three more messages** (`{bj:"ck", ev, …}`): `landed {sink}` after a landing on the runway (the app gives the level tasks and points of the old flight, `ck3Landed`); `flat {to}` opens what the 3D cockpit does not have in its place: `to:"classic"` the round dials' drawn panel, `to:"fly"` the simple flight of before, no `to` = this device cannot draw the 3D, the drawn panel for the whole visit; `part {id}` opens the part on the model of the aircraft.
- **`ck3Flat`** (186t): `""`, `"asked"` (until the student goes back or opens another section; the frame waits hidden, as it was left) or `"device"` (the frame is dropped). `ck3Avail()` is false while it is set, so the wrappers of 186t let the old tabs `ckpt` and `fly` draw themselves. `ck3OldBar()` puts the way back over them.
- **`rig.zoom(k)`, `rig.zoomed`** (camera.js): the held cockpit only, 1 to 4 times, back to 1 with every new view. The page gives it two fingers, the wheel and the two buttons `[data-near]`.
- Buttons of the page that show only inside the app (`EMBED`): `[data-classic]`, `[data-model]`, `[data-oldfly]`, `[data-flat]`.
- Tests: `tests/cockpit_old_test.js`, `tests/sim/views.test.mjs`, `tests/sim/tabs.test.mjs`.
