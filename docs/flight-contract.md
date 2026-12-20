# Flight game and live cockpit: module contract (developer reference)

> Training values for the game and for learning; not operating data and not a substitute for the approved flight manual.
> Arabic design brief: `docs/flight-design.md`. Decisions with reasons: `docs/flight-decisions.md`. This file is the code contract
> between the modules, so that each one can be written and tested alone.

## Ground rules (from the owner, they win over any skill)
- Plain HTML/CSS/JS, ES modules, three.js 0.187 (`import * as THREE from "three"`, aliased by `tools/pages/build.mjs` to
  `node_modules/three-v2`), `WebGLRenderer` only. Addons from `three-v2/examples/jsm/...`. No React, Vite, TypeScript, WebGPU, TSL,
  physics engine, CDN, map tiles, keyed service. Everything new lives in the repository.
- Do not copy code, tables, sounds or models from FlightGear, JSBSim or microsoft/msfs-avionics-mirror. Displays are original drawings
  "in the style of G1000": no Garmin logo, no picture of a real unit.
- Every number about the aircraft lives in `data/c172s-training-values.json` (id, value, unit, condition, source, sourceUrl, verified).
  A number without a source is written there with `source: "قيمة لعبة"`, `sourceUrl: ""`, `verified: false`. UI-only constants
  (pixel sizes, colours, tween times) may stay in code.
- Arabic text only in HTML over the scene, never drawn into the 3D scene or a canvas texture. Instrument digits and letters are Latin,
  inside `dir="ltr"`. `letter-spacing: 0` for Arabic. Logical CSS properties only (`inset-inline-start`, `margin-inline-end`, ...).
- The five old cockpit modes (explore, where-is-it quiz, checklist, simple simulation, failures) keep working: ported, never deleted.
  The flat SVG cockpit (`site/v2/cockpit/embed.js`) is not changed.
- Paid texts (`content/c172/cockpit-modes.json`) never enter a bundle or a doc: the page fetches them from `GET /api/cockpit/1`.

## Files and owners
| File | What | Runs in |
|---|---|---|
| `sim/rng.js` | `createRng(seed)` → `{next() [0,1), int(n), pick(arr), seed}`: mulberry32-style, written here | Node + browser |
| `sim/params.js` | `makeParams(trainingValuesJson)` → `P` (see below) | Node + browser |
| `sim/systems.js` | electrical, fuel, magnetos and start, engine (via `sim/engine.js`), oil, vacuum, flaps motor, annunciations, the power of each avionics unit; with `opts.avionics` it drives `sim/avionics.js` (radios, audio panel, AFCS, display units), else its simple radios and autopilot mode logic | Node + browser |
| `sim/engine.js` | the piston engine and fixed-pitch propeller RPM model (start, run, mixture, magnetos, oil, CHT, EGT, fuel flow); Phase 4 adds thrust | Node + browser |
| `site/v2/flight/displays.js` | PFD, MFD (map + engine strip), GI 275, the three mechanical standby dials, compass, AoA: canvas 2D | browser |
| `site/v2/flight/layout.js` | panel units → cockpit metres, the static panel paint (canvas texture), camera presets | browser |
| `site/v2/flight/cockpit3d.js` | the three.js cockpit: panel faces, instanced controls, yokes, pedals, screens, highlight | browser |
| `site/v2/flight/lights.js` | `lightLevels(sw, out, {minV, dispAuto})`: how bright the cockpit's own lights are (panel, pedestal, standby instruments, chart light, displays) from their dimmers, switches and breaker feeds; pure | Node + browser |
| `site/v2/flight/camera.js` | camera presets, 0.5 s tween (instant under reduced motion), head look by drag around the eye | browser |
| `site/v2/flight/hits.js` | transparent HTML buttons over the scene, at least 44×44 CSS px, group targets for dense clusters | browser |
| `site/v2/flight/ui.js` | the element card, the bottom sheet (slider, ± buttons, positions, pad), toasts, click sound and vibration | browser |
| `site/v2/flight/modes.js` | the five old modes on the live cockpit | browser |
| `site/v2/flight/main.js` | the page: start screen, gating, screens, loop, test hook `window.__flight` | browser |
| `site/v2/flight/flight.css` | the page styles (tokens from `site/v2/base.css`) | browser |
| `tests/sim/*.test.mjs` | `node --test`, no libraries | Node |
| `tests/flight_*.js` | browser checks with the installed Playwright | Node + Chromium |

`sim/` never imports JSON, three.js or the DOM, and never calls `Math.random` or `Date.now`: callers pass the data and the time step.

## `sim/params.js`
`makeParams(json)` returns `P` with:
- `P.v(id)` → the value (throws on an unknown id: a typo fails loudly), `P.has(id)`, `P.entry(id)` → the whole row.
- `P.notice` → the notice sentence (shown on the start screen).
- Helpers used by several modules: `P.kcasFromKias(kias, flapsDeg, altStatic=false)` and `P.kiasFromKcas(kcas, flapsDeg, altStatic=false)`
  (piecewise linear through `asi.cal_flaps0/10/30` or `asi.alt_static_flaps*`, flaps interpolated between tables, clamped extrapolation
  at the ends), `P.tachGreen(altFt)` → `[lo, hi]` from `engine.tach_green`.

## `sim/systems.js`
```js
const sys = createSystems(P, { controls, variant: "2017-2022" | "2023+", seed, start: "cold" | "running" | "air",
  avionics, world, checklists });   // since step B2: data/avionics.json + data/world.json (+ optional checklists) = the avionics
sys.sw            // { [state_key]: position } for every row of data/cockpit-controls.json, from its `default`
sys.set(key, v)   // a toggle, rotary, knob or lever position. Applies interlocks and returns the accepted value:
                  //   elec.alt ON → elec.bat ON too; elec.bat OFF → elec.alt OFF too.
sys.press(key)    // a momentary key: its counter +1 (the systems act on the edge). For a spring position (eng.mags START,
                  // elec.stby TEST, elt.mode RESET) use sys.set(key, "START") then sys.release(key) → back to momentary_to.
sys.release(key)
sys.turn(key, clicks)   // an encoder (positions.encoder): its click count += clicks; the driven value changes (see `drives`).
sys.move(key, [dx, dy]) // the pan of a joystick (positions.stick), for the avionics (step B2); throws on any other control
sys.av            // the one createAvionics of sim/avionics.js (null without opts.avionics)
sys.step(dt, env) // dt seconds (the 1/120 s fixed step); env = { tas_ms, rho, oat_c, onGround, alt_ft, gearLoad, ... } (Phase 4 adds more)
sys.out           // read-only results, recomputed by step():
  elec: { mainV, essV, avn1V, avn2V, battA, stbyA, altA, loadA, battSoc, stbySoc, altOnline, stbyFeeding, testLamp }
  pwr:  { pfd, mfd, com1, com2, nav1, nav2, xpdr, audio, ap, adc, ahrs, dme, gps,   // each avionics unit (step B2, below)
          eng (the engine/airframe unit, both NAV 1 ENG breakers, ق35), radios (any of COM1/COM2/NAV1/NAV2), gi275, gi275Battery, flapsMotor, starter, fuelPump, lights:{beacon,land,taxi,nav,strobe}, pitotHeat }
  feed: { [load]: bool }   // each load of the named breakers (their `loads`): its bus live and its breaker IN (step B1)
  eis:  { valid, mainV, essV }   // what the engine strip reads (ق35): valid = pwr.eng (false: red X over every gauge, no numbers);
                                 // M volts through the WARN breaker, E volts through NAV 1 ENG on ESS (IM 7-49): 0 when pulled
  eng:  { running, cranking, rpm, ff_gph, oilP, oilT_f, cht_f, egt_f, mapFrac, power_hp, hobbs_h, primed, flooded, starved }
  fuel: { l_gal, r_gal, pressureOk }
  vac_inhg, flaps_deg, trim, alt_static
  cabin: { temp_c, target_c, heating }   // the cabin air (ق38): CABIN HT and CABIN AIR (IM 7-57), game values sys.cabin_*
  annun: [ "OIL PRESSURE", "LOW VOLTS", ... ]   // the names of P.v("annun.list"), in that order, only the active ones
  radio: { com_active, com_stby, nav_active, nav_stby, mic: "COM1"|"COM2", tx, com_vol, nav_vol }   // the knobs' (boxed) radio
  ap:    { on, fd, lmode: "ROL"|"HDG", vmode: "PIT"|"ALT"|"VS", hdg_bug_deg, alt_sel_ft, vs_fpm, alt_hold_ft, pitch_ref_deg,
           trim_cmd: -1|0|1 (manual electric trim running), cws (CWS held with the AP on) }
  nav:   { baro_inhg, sb_baro_inhg, gi275_baro_inhg, crs_deg,
           gi275: { unit: "IN"|"HPA", hpa, menu: null | { items, item }, batt_pct } }   // the GI 275 knob menu (ق36)
  av:    the whole av.out of sim/avionics.js (with opts.avionics only); radio/ap/nav/disp/lamps are then views of it (below)
  disp:  { reversion }       // PFD shows the engine strip when the MFD has no power or reversion is on (IM 7-9)
  lamps: { [controlId]: true }   // lit keys (COM1/COM2, AP, FD, HDG, ALT, VS); every pressed momentary key also lights 0.3 s
                                 // elt: the annunciator in the ELT rocker, while ON and the WARN breaker feeds elt_warn (IM 7-68)
                                 // (press feedback, while its unit has power)
  events: [ { t, kind, ... } ]   // one-shot happenings since the last read (start, stop, flap limit, breaker, ...): consumers drain it
sys.serialize() / sys.restore(obj)   // everything needed to resume, as plain JSON
sys.fail(name, on)   // failures: "vacuum", "alternator", "alt_field_trip", "mag_left_rough", "mag_right_rough", "engine",
                     // "pfd", "mfd", "stby_batt_flat", "pitot_blocked", "eng_pump", and for the avionics (AV_FAILURES):
                     // "com1_tune", "com2_tune", "afcs_pitch", "afcs_roll", "afcs_trim", "afcs_system", "afcs_pft"
```
Buses (decision 9, a game simplification): the battery and alternator feed the main buses; the essential bus (ESS) is fed by the
main bus, and by the standby battery when `elec.stby` is ARM and the main bus is below `elec.stby_handover`. Lights, pitot heat,
fuel pump, flaps motor and starter on the main bus. Since step B2 (decision ق33) every avionics unit follows its own breaker(s) of
IM 7-46 (see «Breakers» below): PFD, ADC/AHRS and NAV1/GPS on ESS or AVN 1, COM1 on ESS, the DME on AVN 1, the MFD, transponder,
NAV2, COM2, audio panel and autopilot on AVN 2 (decision 9 had the MFD, radios and audio on AVN 1). The 2023+ standby display has
its own battery. Every load in amperes and every model constant is a `sys.*` or `eng.*` row with
`source: "قيمة لعبة"`.

## Control positions (`data/cockpit-controls.json`)
Each row: `id`, `name_ar`, `name_en`, `type` (toggle, momentary, rotary, knob, lever, display), `positions`, `state_key`,
`default`, `art` (the 3D shape kind), `at` = `[cx, cy, w, h]` in the flat cockpit's panel units (1600×900), `camera` (preset),
`hotspot` (the `content/c172/cockpit.json` id whose name and description the card shows), optional `group`, `variant`,
`added`, `momentary_to`, `drives`, `counter`, `value`, `screen`, `bus`, `sheet`, `also_at`, `floor`, `unit`, `twin`, `loads`, `label`,
`labels`, `legacy`, `auto_at`, and the Phase 3b texts `fn_ar`, `fn_en`, `src`, `confirmed`, `confirm_why`, `note_ar`. Top level:
`notice`, `about`, `types`, `cameras`, `groups`, `cb_rows` (the breaker rows per bus, for the drawing), `controls`.
The file is written by `node tools/flight/mk_controls.mjs` (never by hand; `--check` exits 1 when it differs, a node test runs it)
from `tools/flight/map-verified.json` (the checked function texts, in our own words) and the training values. 173 rows since step
B1 (decision 31). No row is `simplified` any more (decision 23): the field is gone and a test refuses it.
- The texts against the sources (which stay outside the repository): `tests/sim/sources.test.mjs` refuses any 7-word run shared
  with the documents and a CRG citation whose page does not name the control's upper-case label. It runs only when given the
  documents' plain text (`BIRJIS_SRC_TEXTS=crg.txt,nav3.txt`, `BIRJIS_CRG_PAGES=<dir of pNNN.txt by PDF page>`); skipped otherwise.
- `legacy` = `{ oldValue: newValue }`: a saved state with an old position loads with the new one (`elt.mode` ARM → AUTO).
- `auto_at` = the position of a continuous knob that means "automatic" (`dim.displays` fully counter-clockwise = photocell, IM 7-55).
- Numbers inside the texts are `{{v:id}}` / `{{v:id[i]}}` tokens of `data/c172s-training-values.json`; the card shows the value and
  unit (digits in `<bdi>`).
- The generator refuses a `hotspot` that is not in `content/c172/cockpit.json` (the MFD softkeys have none of their own: they point
  at `mfd`) and a breaker that reaches the pedestal (`ck.pedestal_u`): the row runs x 75 to 768, 22 apart, 33 between buses.

### What the page does with the rows of step B1
- `ui.js` `factTxt(text, facts, values)`: `{{v:id}}` / `{{v:id[i]}}` → `<bdi class="fact" dir="ltr">value unit</bdi>` (Western digits,
  `Intl.NumberFormat("en-US")`), the unit left out when the text names it right after the token (an Arabic unit word such as «قدم»,
  or the unit itself) or when another token follows after «و» / "and" / "to" (a list: the unit once, after the last). No `values`,
  an unknown id or an array without its index → «؟», never the raw token. `createUI({ values: P })` (main.js passes P).
- Card words: ELT AUTO, the MET halves (NOSE UP / OFF / NOSE DN), the dimmer at its `auto_at` end («على أوله: الشاشات تضبط
  إضاءتها بنفسها» OFF); MFD softkeys read `out.avionics.softkeys.mfd` (else «مفتاح شاشة MFD n»); `mfd.*`, `ap.cws`,
  `ap.alt_sel_outer` and `radio.ptt_left` say «لا كهرباء» without their power.
- `cockpit3d.js`: art `met_half` = a small rocker (role `rocker`, tilted by its spring positions); the display dimmer at or below
  `auto_at` keeps the screens at full brightness (automatic). `layout.js`: each breaker's `label` under it in up to two lines, the
  bus name of `cb_rows` under the row; the MFD bezel keys carry their PFD twin's label; COM1 MIC / COM1 / COM2 MIC / COM2 / COPLT /
  PLAY, BC, CWS and the left PTT have their Latin labels.
- `main.js`: `ptt_left` and `cws` act while held (like PTT and A/P TRIM DISC); the breaker toast names the tripped breaker's label.
  A MET half alone does nothing (both must be held the same way): the wheels' sheet holds both; a two-finger or combined control is
  step B5.

## The view snapshot (main → displays)
`main.js` builds one plain object per frame from `sys.out` and the flight state; `displays.js` reads only this:
```js
view = { t, variant, power: { pfd, mfd, gi275, gi275Battery, adc, ahrs }, reversion,
  air: { ias_kt, tas_kt, gs_kt, alt_ft, vs_fpm, pitch_deg, roll_deg, hdg_deg, trk_deg, slip, turn_dps, aoa, oat_c },
  sb:  { ias_kt, alt_ft, pitch_deg, roll_deg, aiFlag },   // standby (mechanical: vacuum AI tumbles when aiFlag)
  nav, ap, radio, eng, fuel, elec, vac_inhg, annun, flaps_deg, trim,
  map: { x_m, z_m, hdg_deg, airport }, units: { altStep: 20 },
  av }   // since step B2: sys.out.av (the whole avionics out) for the displays of steps B3/B4
```
`view.radio` is `sys.out.radio` with `com_active`, `com_stby`, `nav_active`, `nav_stby` as `[radio 1, radio 2]` pairs (displays.js
`radioPairs`), so the PFD top bar shows COM1/COM2 and NAV1/NAV2, not twice the boxed radio.
`air.ias_kt` and `sb.ias_kt` are indicated airspeeds: `modes.js` `indicatedAirspeed(P, kcas, { flapsDeg, altStatic, pitotBlocked })`
(the calibration of the static source in use, `sys.out.alt_static`; 0 with `sys.out.fail.pitot_blocked`), one function for the explore
view and the simulation mode. On the ramp `env.alt_ft` is the pressure altitude of the home airport of `data/world.json` (its `elev_ft`,
with its `qnh_inhg` when the world gives one, else the standard setting `av.std_baro_inhg`) and `rho`/`oat_c` are ISA there, so the
altimeters set to that setting read the field elevation.
`createDisplays({ P, variant })` → `{ pfd, mfd, gi275, standby, tick(nowMs, view) → { pfd, mfd, gi275, standby } }` (each a canvas;
`tick` says which ones it redrew so the 3D textures upload only then). The PFD is redrawn at most 30 times a second, the MFD at most
10, never both in one call; static parts (bezel-free backgrounds, scales, labels) are drawn once to an offscreen canvas and copied.
An unpowered display is black. Airspeed tape colours from `arc.white/green/yellow/red_low` and the red line `spd.vne`.
`power.adc` / `power.ahrs` are `sys.out.pwr.adc/ahrs` (false only when both ADC AHRS breakers are out, ق25). Without the air data
computer the PFD (and the MFD in reversion) draws a red X over the airspeed, altitude and vertical speed indications and dashes
for TAS and OAT (IM 3-19); without the attitude/heading unit a red X over the attitude indicator and the HSI, whose heading box
shows dashes while the selected heading and course stay (IM 3-20). The vertical speed and OAT going with the ADC is ours (they
come from the same computer); the IM names only airspeed and altitude. Checked in `tests/flight_cockpit_test.js` (red pixels).

## Coordinates
- Cockpit frame (metres, three.js): +x to the pilot's right, +y up, +z towards the pilot (out of the panel). Panel point (u, v) in
  panel units: `x = (u - 800) * s`, `y = top - v * s`, `z = 0` on the upper face; `s = P.v("ck.scale")`. The lower band and the
  pedestal (fuel selector, trim, shutoff, parking brake) bend towards the floor; `layout.js` owns that mapping (`toCockpit(u, v)`).
- World frame (Phase 5): x east, y up, z south; heading clockwise from north. The aircraft stays near the origin and the world moves.

## Interaction
- Every operable element has a transparent HTML button over it, at least 44×44 CSS px, `aria-label` = its Arabic name. Where
  neighbours would overlap at the current camera, their group gets one target that opens the bottom sheet with a big button per
  element. Positions are recomputed only when the camera or the viewport changes.
- A tap on a toggle, rotary step or momentary key acts at once and shows the card (name and live state). Knobs, levers, the throttle
  and the mixture open the bottom sheet (big slider or − / + buttons); a vertical drag on a knob turns it. `touch-action: none` and
  `setPointerCapture` on the scene; a short click sound (Web Audio, generated) and `navigator.vibrate(10)` where available.
- The element under the finger is lit by its own `emissive` (a highlight copy of its mesh), never by a screen overlay.
- Drag on empty space turns the head around the eye point within limits. Presets: eye, panel, pfd, mfd (since B5), switches, pedestal, fuel, and the derived yoke view; a
  0.5 s tween, a cut under `prefers-reduced-motion`.
- The view bar (`.fl-presets`) is one row that scrolls sideways in portrait; in landscape its buttons wrap in the side column and
  the box scrolls up and down past 45% of the screen height (a phone on its side with presets split in parts: since step B1 the
  844×390 bar holds 15 buttons, and the last ones were below the screen).

### Touch and mouse, step B5 (this track: the cockpit UI; decisions ق50 to ق60)
- A long press (`LONG_MS`) on a momentary key's own hit button holds it until the finger lifts (the COM transfer key held for
  121.5, CLR held, UP/DN repeating); a short tap still presses and releases. PTT, the hand mic, AP/TRIM DISC and CWS go down at
  once. A press that becomes a drag (hits.js `onSlide`) drops a pending long press.
- Every knob with `positions.push` has a push button in its sheet (`.fl-push`, `data-push` = the push kind) that says what the push
  does (`pushInfo` in ui.js: SYNC, CRSR, PAN, the squelch / ident of the boxed radio, the tune box, the GI 275 menu) and its live
  state (`aria-pressed` where it toggles); it holds while pressed. A map joystick's sheet (`isStick`) has range − / + with the range
  in NM, its PAN push and a 2-D pad (`.fl-pad.fl-joy`) that sends `sys.move(id, [dx, dy])` while PAN is on (screen x right, y down,
  −2..2 by deflection every 120 ms; arrow keys one step); the hook `__flight.move(id, [dx, dy])` does the same.
- A card says «لا كهرباء» exactly when its own unit is off (`needsPower` in ui.js, ق50), naming the unit (`PFD`, `COM2`, `XPDR`...).
  The AFCS keys and CWS follow `sim/afcs.js` (`afcsPower`, ق55): `PFD MFD` with both displays off, `AHRS`, `ADC` for the vertical
  modes, `AUTO PILOT` for the AP key only.
- The status toast sits above an open sheet and lets taps through. It is placed from the sheet's layout height (`offsetHeight`), not
  from its sliding position, so it is above the sheet with motion on too (the sheet slides up for 0.24 s); a `ResizeObserver` moves
  it when the open sheet's height changes.
- No hit button is a sliver (ق58): planTargets folds a box whose part under no box above it holds no `CLEAR_MIN` (24 px) square into
  the box above that covers most of it (that box grows over its place; its elements become that box's own). So every button keeps
  a clear 24×24 square at least (its box stays 44×44 or more), and a tap at any element's centre still lands on a button that holds it.
- The card is never over the scene (ق57): `createUI({ cardRoot })` puts it in `.fl-dock`, a box over the mode panel's grid area
  (`grid-area: panel`, click-through while no card is open); the card fills that area and scrolls. The stage keeps its size when a
  card opens, and the next element is one tap away. While a card is open it covers the mode tabs (× or Escape closes it). In the
  checklist mode a tap on the current step's element opens no card (and closes an open one), so the step's tick line stays in view.
- Dense clusters (ق53): a sheet of `TILE_MIN` (4) elements or more, 3 of them keys or two-way switches without a spring position
  (`tileable` in ui.js), shows those as tiles in one section `.fl-tiles-sec` (`data-id="tiles"`): a grid `.fl-tiles` of buttons
  `.fl-tile[data-id=<element id>]` (legend `.fl-tile-l` in `<bdi>`, Arabic name `.fl-tile-n`, state `.fl-tile-s`; `aria-pressed` for
  ON/OFF and a selected mic key, `data-lit`, `data-off` = no power, `data-out` = breaker pulled). A tap presses a key (held while held)
  or flips a switch to its other position. Breakers sit under one `h3` per bus row (`cb_rows`), other tiles of a mixed sheet under
  «أزرار ومفاتيح». The other elements keep their sections.
- An ad hoc cluster (hits.js `near`) opens the controls of its `NEAR_CAP` (8) elements nearest the finger (`nearestFirst` in hits.js;
  a wheel among them brings its keys), nearest first, titled
  «العناصر تحت إصبعك»; a tap at an element's centre puts it first (two taps to any element). A bigger cluster's sheet says so in
  `.fl-sheet-note`. No chooser any more for these (`choices` / `.fl-pick` stay for the quiz mode).
- Every group sheet (a designated group's, an ad hoc cluster's, the wheel keys' sheet a tap on a MET half opens, the wheel's own
  sheet) has zoom buttons `[data-zoom="<i>"]` (`data-zoom-ids` = the elements it gives buttons to): each closes the sheet and frames
  its elements (`rig.focus(ids, { frame })`), where each gets a button. One zoom per frame (`zoomSets` in camera.js, ق56): the keys
  of each wheel framed on their own with that wheel shown (the wheel keeps its button under them when it is in the sheet), and
  every other element in one frame with the wheels hidden; one zoom sits in the sheet's head, several in a row `.fl-zooms` under
  it. An ad hoc cluster's zooms frame the whole cluster, not only the elements its sheet lists. While that "focus" view is on
  (`rig.focusIds`), the hit layer holds the buttons of those elements only; any view of the bar brings every button back.
- Views (ق54): the parts of a split view are named by their place in the whole (`partWords` in camera.js: left / middle / right, top /
  middle / bottom, numbered where two read the same). The MFD has its own preset `mfd` (the display, its bezel, its softkeys and the
  HDG / ALT SEL / AFCS column), like the PFD's.

## Test hook
`window.__flight` = `{ sys, controls, cockpit, rig, displays, renderer, press(id), set(id, v), turn(id, n), move(id, [dx, dy]), state(), camera(name),
mode(name), hits(), view(), env }` (`view()` = the snapshot handed to the displays this frame, `env` = a copy of the parked environment). Phase 4 adds `window.__sim` = `{ pause(), step(n), setState(s), seed(n) }`.

## Phase 3b: every control does its real job (owner addendum, decision 23)
The owner's addendum overrides everything above that mentions `simplified`: no control stays decorative, and every control works in
the parked cockpit **and in flight**. Function sources, cited in data as:
- `CRG pN`: Garmin *G1000 Integrated Flight Deck Cockpit Reference Guide for Cessna Nav III*, 190-00384-13 Rev. B (Oct 2013, system
  software 0563.31+), printed page N (PDF index = N + 18). The full Pilot's Guide (190-00498) is not reachable from this session.
- `IM s-p`: Cessna 172S NAV III Information Manual (Original Issue 2005, Rev 3 2006), section-page.
A function the sources do not state is implemented as the closest logical behaviour and marked `confirmed: false` with `confirm_why`;
those rows make the report's "controls that need confirmation" list.

### Equipment of our trainer (`data/avionics.json` → `equipment`)
Installed: PFD + MFD (identical bezels, IM 7-15/7-62), GMA 1347 audio panel, NAV1/COM1, NAV2/COM2, Mode S transponder with TIS
traffic, DME (our audio panel has a DME key), GFC 700 AFCS with its keys, GPS (WAAS), the MFD checklist (fed by `data/checklists.json`
in Phase 6), the standby instruments of each variant. Not installed: ADF, datalink weather (FIS/XM/Connext), Stormscope, SVT, TAWS-B,
charts, telephone, COM3. A softkey whose option is not installed is **blank**, exactly as on a unit without that option; pressing a
blank softkey does nothing (that is the real behaviour, not a simplification).
**Known gap (review of B1+B2):** `data/checklists.json` does not exist yet (Phase 6), so the GDU has no checklist groups and the
MFD CHKLIST softkey (`goto:CHKLIST`, `sim/avionics.js` `enabledFor`) is drawn disabled and pressing it does nothing. That is
*not* the real behaviour (the real MFD has its checklists); it ends when Phase 6 writes the file and `main.js` passes it as
`checklists`. Until then it stays listed here and in the step reports as "disabled: no checklist data" (`wiring.test.mjs` checks).

### New data files
- `data/avionics.json` (game data, sourced): `equipment`; `softkeys.pfd` and `softkeys.mfd` = menu levels, each with 12 entries
  `{label, action, needs?, src}` (blank = `""`) following the CRG softkey maps (CRG p141-152); `pages.mfd` = page groups and pages
  (CRG p29-30, p53-57, p104); `map.ranges_nm` (the range ladder: `confirmed:false` if not in the CRG); `menus` per context
  (PFD window, MFD page) with their items; `routes` = which `state_key` prefixes `sim/systems.js` forwards to the avionics.
- `data/world.json` (fictional, game data; decision 11): `magvar_deg` (0), airports `{ident, name_ar, name_en, elev_ft, pos:[x,z] m,
  runways:[{id, hdg, len_ft, wid_ft, thr:[x,z], ...}], freqs:[{type, mhz}]}`, navaids (VOR/DME, ILS/LOC with glideslope and marker
  beacons), intersections, procedures per airport (approaches with legs, final approach fix, missed approach; departures/arrivals
  only where they exist), terrain features used by the map's TOPO/TERRAIN and by the Phase 5 world. No real identifier, frequency,
  coordinate or procedure. Positions in metres in the world frame (x east, z south).

### `sim/nav.js` (pure)
Great-circle-free flat geometry over `world.json`: bearing/distance, VOR radial, TO/FROM and CDI deviation (dots), LOC and glideslope
deviation, marker beacon passage, DME distance/GS/time, GPS leg guidance (DTK, TRK, DIS, ETE, XTK, CDI scale ENR/TERM/APR, sequencing,
OBS mode, suspend), direct-to legs, the flight plan model (insert/remove/activate leg/invert), procedure loading (approach, vectors to
final, missed approach), nearest lists (airports, VOR, intersections, frequencies), VNAV path from designated altitudes.

### `sim/avionics.js` (pure)
```js
const av = createAvionics(P, { data: avionicsJson, world: worldJson, controls, variant, seed });
av.input(kind, stateKey, arg)  // kind "press" | "release" | "turn" (arg = clicks) | "set" (arg = value) | "move" (arg = [dx, dy], joystick pan)
av.step(dt, env, pwr)          // env: flight state below; pwr: { pfd, mfd, com1, com2, nav1, nav2, xpdr, audio, ap, adc, ahrs, dme, gps }
av.out                         // what the displays, the audio and the flight model read (below)
av.serialize() / av.restore(o) // plain JSON; deterministic like systems
```
`env` = `{ t, x_m, z_m, alt_ft, palt_ft, ias_kt, tas_kt, gs_kt, vs_fpm, hdg_deg, trk_deg, pitch_deg, roll_deg, onGround, oat_c,
wind_dir, wind_kt, g_load, traffic:[{x_m, z_m, alt_ft, trk_deg, gs_kt}] }` (parked: the aircraft at its ramp spot, zero speeds).
`av.out` = `{ pfd: { softkeys:[12 {label, on, enabled}], level, window:{kind, ...}, cursor, inset:{...}, hsi, brg1, brg2, wind, dmeWin,
altUnit, baroUnit, stdBaro, cdi, obs, minimums, timer, refs:{vr,vx,vy,glide: {kt, on}}, alerts:{list, ack, softkeyLabel}, markers },
mfd: { softkeys, page:{group, name}, map:{range_nm, pan, dcltr, topo, terrain, traffic, profile, orient}, engine:{page, cylSel, assist,
galRem, galUsed}, fpl, proc, nrst, dto, chklist, menu }, radio: { com1, com2, nav1, nav2, tune:{com, nav}, rx, tx }, audio: { mic,
monitor:{com1, com2, nav1, nav2, dme, mkr}, spkr, pa, iso, play, ident:{nav1, nav2, dme} }, xpdr: { mode, code, entry, ident_s, reply },
nav: { gps:{...}, nav1:{...}, nav2:{...}, dme:{...}, cdi:{source, dev_dots, toFrom, crs, gs_dots?} }, ap: { on, fd, lat:{active, armed},
vert:{active, armed}, hdg_bug, alt_sel, vs_ref, flc_ref, pitch_ref, cmd_pitch_deg, cmd_roll_deg, alert }, sounds: [one-shot events for
the Phase 5 audio: morse idents, marker tones, AP disconnect, minimums, timer, ELT on 121.5] }`.
`sim/systems.js` creates one `av`, forwards the inputs of `routes`, computes `pwr` per unit from its buses **and breakers**, and keeps
`sys.out.radio/ap/nav` as views of `av.out` (so `displays.js` keeps working). The AFCS servo law that moves the aircraft is Phase 4
(`sim/autopilot.js`): it reads `av.out.ap`.

What step B2 wired (decision ق33):
- Inputs: `set`, `press`/`release` (keys and knob pushes; a spring position's return is also sent as `set`), `turn` (encoders with
  their clicks; a continuous knob such as a volume as `set` with its new value) and `move` reach `av.input` whenever `av.route(key)`
  is not null. The systems' own handling of a routed key (the decision-9 radios, AP keys, HDG sync, CWS) runs only without the
  avionics. Not routed (`routes.not_forwarded`): breakers, ELT, the standby altimeters' baro knobs.
- A bezel's own display (decision ق37): an input given by the control id of a row whose `unit` is `pfd` or `mfd` (its knobs, keys,
  volume and joystick) is dropped while `pwr[unit]` is false (failed or unfed): the knob or key moves (its counter), nothing else
  happens, with or without the avionics. The twins of the other bezel keep working. The AFCS keys (`ap.key_*`, on the MFD bezel)
  keep `sim/afcs.js`'s rule: every key needs either display, every mode the AHRS, ALT / VS / FLC / VNV the ADC too, and only the AP
  key (engage) the AUTO PILOT breaker (decision ق55). A bare state key given instead of an id is not gated. `ui.js`
  `needsPower` follows the same rule, so a card says «لا كهرباء» exactly when the input does nothing.
- Stepping: `av.step(dt, env, pwr)` once per `sys.step` (after its fixed substeps), and with `dt = 0` before each input so the
  avionics have the power of that instant. `env` = the caller's env (`t, x_m, z_m, alt_ft, palt_ft, ias_kt, tas_kt, gs_kt, vs_fpm,
  hdg_deg, trk_deg, pitch_deg, roll_deg, onGround, oat_c, wind_dir, wind_kt, g_load, traffic`, and `ap_elev`, `ap_ail`, `ahrsValid`,
  `adcValid`, `interrogated`, `radioMessages`, `messages` when given), each absent value from the parked default: the first parking
  spot of the first airport of `data/world.json`, at its elevation, standing still (`ias_kt` from `tas_ms` and `rho` when absent).
  The systems add `annun`, `eng` (EIS) and `eltTransmitting` (ELT ON). `pwr` = the 13 units + `fail: { pfd, mfd }` + `backup`.
- Out: `sys.out.av = av.out`; `out.radio` = `av.out.radio` with `tx` as a boolean (and `tx_com`); `out.ap` = `av.out.ap` (which
  carries the Phase 3 names) plus `armed_l`, `armed_v`, `alt_ref_ft` for the PFD status box; `out.nav` = `{ baro_inhg, crs_deg,
  cdi_src, cdi_dots }` of the avionics with the standby baro settings of the systems; `out.disp.reversion` = `av.out.reversion`;
  `out.lamps` = the press flash and BACKUP of the systems merged with `av.out.lamps`. The avionics' events reach `out.events` with
  `av: true`, their sounds as `{ kind: "sound", sound }`, each once (at the step that holds it).
- Switch positions the avionics keep: while the audio panel has power its ON/OFF keys and MIC selection show what the panel
  keeps (`av.out.audio.sel`; a key moved without power moves freely and does nothing), and the COM/NAV volume knobs show the boxed
  radio's volume.
- The TX current follows `av.out.radio.tx`; the AP current `av.out.ap.on`. The TX current is drawn where the transmitting radio is
  fed (review of B1/B2): COM1 is part of the ESS load (so the standby battery gives it while it feeds ESS), COM2 of the main-bus
  load (AVN 2). Without the avionics the one radio is COM1.
- `serialize()` adds `o.av`; `restore()` of a state without it (saved before step B2, or by systems without avionics) makes new
  avionics with radio 1's pair of the old state, running when that state had a display powered.

### Knob pushes and the joystick
A control with `positions.push` takes `sys.press(stateKey)` as its push (encoders and continuous knobs alike). The RANGE joystick is a
knob encoder (turn = range) with a push (pan on/off) and a pan move `sys.move(stateKey, [dx, dy])` (from a 2-D pad in the sheet).

What a push leaves in `sim/systems.js` (the shape the avionics layer reads):
```js
import { PUSH } from "sim/systems.js";   // ".push"
sys.sw[stateKey + PUSH]   // integer, how many times the knob was pushed: 0 from the start for every control with positions.push,
                          // +1 on each sys.press(stateKey or control id); in serialize()/restore(); the knob's own sw[stateKey]
                          // (turn count or value) does not change
sys.held(stateKey)        // true from sys.press until sys.release(stateKey): a long push can be timed
sys.release(stateKey)     // ends the push (held cleared); nothing else
```
The systems act only on the pushes they own; every other push is counted for the avionics, which take it as
`av.input("press", stateKey)` (and `"release"`). With the avionics (step B2) the HDG push is the AFCS's (sync the bug to the
current heading, CRG p18): one owner per behaviour, so the systems' own HDG sync runs only without `opts.avionics`. A push counts with or without power, like a key's
counter: the unit that reads it decides. A knob has no lamp, so a push lights nothing. A press on a knob without `positions.push`
throws (it is not a key); on an encoder without a push it does nothing.

### Key feedback
Every momentary key (a counter key or a select key such as COM1/COM2 MIC) lights its own lamp in `sys.out.lamps` for 0.3 s after a
press, while its unit has power (`ap.` keys the autopilot, `audio.` audio panel, `pfd.`/`fms.` PFD, `mfd.` MFD, `radio.` any of
the four radios, `xpdr.` the transponder), whatever the key does. With the avionics their own lamps (audio panel, AFCS) are merged in.
When `press()` gets a state key that several counter keys share (not a control id), all of them light. Nothing depends on the
`simplified` field.

### Breakers
Real names and buses from the IM schematic (IM 7-45..7-47): ESS 6, AVN1 4 (the FIS breaker is not fitted), AVN2 6, ELECTRICAL BUS 1 6,
ELECTRICAL BUS 2 6, X-FEED 2 (ALT FIELD, WARN). Each row of `cb.*` names the load it feeds; PFD, ADC/AHRS and NAV1/ENG have two
feeds (ESS and AVN1) and work while either is live (IM 7-46, inferred from the drawing; `confirmed:false` where inferred).
State keys `cb.<bus>_<name>` (`cb.alt_field` kept), positions IN / OUT, default IN; a saved state without a key counts as IN.

What `sim/systems.js` does with them since step B1 (decision 31):
- `out.feed[load]` = its bus live (ESS, AVN 1, AVN 2; ELEC BUS 1, ELEC BUS 2 and X-FEED = the main bus) and its breaker IN; a
  dual-fed load is fed while either feed is.
- Follow their breaker: the AVN 1 / AVN 2 buses (and so everything on them), the PFD (`pwr.pfd` = `feed.pfd`), fuel pump,
  beacon, landing, taxi, nav and strobe lights, pitot heat, flaps motor, the outlet's current, ALT FIELD (alternator field),
  WARN (the starter cannot crank, the hour meter stops; since ق35 also below), STDBY BATT (the standby battery can neither feed nor
  charge ESS).
  A pulled breaker also removes its load's current from `elec.loadA`.
- Since step B5 (decision ق51) the AVIONICS buses draw the current of the units they feed, not a fixed bus load: each unit an
  AVN breaker feeds has its row `sys.load_unit_<load>_a` (game values; the sums are the old 3.0 + 5.0 = 8.0 A of the two bus rows,
  which are gone), counted while its bus switch is on, its bus breaker (AVN 1 / AVN 2 on ELEC BUS 1 / 2) IN and its own breaker IN.
  A unit on two AVN breakers (the GPS) counts once, on the first that feeds it (AVN 1's NAV1/ENG, else AVN 2's NAV2). The engaged
  autopilot (`sys.load_ap_a`) and COM2's transmitter (`sys.load_tx_a`) add on the bus that feeds them. `out.elec.avn1A` and
  `out.elec.avn2A` are those two currents (0 with no battery and no alternator); `elec.loadA` includes them. ESS keeps its fixed
  `sys.load_ess_a` (plus COM1's transmitter).
- Since step B2 (decision ق33) every avionics unit is the feed of its own breaker(s): `pwr.<unit>` = `out.feed[<unit>]` for
  pfd, mfd, com1, com2, nav1, nav2, xpdr, audio, ap, adc, ahrs, dme, gps (`pwr.pfd` and `pwr.mfd` also false while their failure
  is on). Dual feeds: PFD, ADC/AHRS and NAV1/GPS/ENG (ESS and AVN 1 rows); the GPS also from AVN 2 NAV 2 (its `loads`). MASTER
  BAT alone (AVN switches OFF): PFD, ADC/AHRS, NAV1, GPS and COM1 work on ESS. A unit without a breaker row would keep its
  bus: none of the 13 today. The other loads (stall warning, panel lights, ...) stay in `out.feed` for the displays.
- The cockpit's own lights read their feeds (decision ق34, `site/v2/flight/lights.js`, used by `cockpit3d.js`): the SW/CB PANELS and
  PEDESTAL dimmers light only with PANEL LTS fed (`panel_lts`; the pedestal on it is inferred), the STDBY IND dimmer (`dim.flood`)
  lights the standby gauges and the compass (IM 7-56) with STDBY IND LTS fed (`stby_ind_lts`, ESS: still lit on the standby battery),
  the chart light needs its rheostat, the NAV light switch ON and NAV LTS fed (`map_lts`). The overhead flood lights (`cabin_lts` of
  CABIN LTS/PWR) have their dimmers in the overhead console, which this cockpit does not have: they are not drawn, and that breaker's
  visible job is the cabin power outlet.
- Decision ق35 (review of B1/B2): every load has something the crew sees or hears (`tests/sim/breaker_loads.test.mjs` pulls the
  breakers of each load and needs a change; a load with no modelled consumer is named there with its reason: `stall_warn`, the
  horn is pneumatic, IM 7-62; `pfd_fans`; `cabin_lts`).
  - `eng` (both NAV 1 ENG): the engine/airframe unit. Without it `out.eis.valid` is false (the strip shows red X), the avionics
    get `env.eng = { valid:false, cranking, running }` (no fuel flow: the totalizer stops; no cylinder data, no LEAN, no red-RPM
    page jump; `engineView.valid` false), and the annunciations read from its sensors do not show: OIL PRESSURE, LOW VACUUM,
    LOW FUEL L/R. The engine itself runs on.
  - `ess_volts` (NAV 1 ENG on ESS) and `main_volts` (WARN): `out.eis.essV` / `mainV` read 0 when pulled; `out.elec` keeps the
    true bus volts.
  - `ap_warn` (WARN): the PITCH TRIM annunciation and the autopilot disconnect horn (the avionics' `ap_disconnect` sound is not
    passed on), Supplement 3 p.S3-6 and S3-11. `elt_warn` (WARN): the ELT lamp (`out.lamps.elt`).
  - `stby_batt_ctl` and `main_sense` (WARN): the standby battery controller. Without its power it does not charge the standby
    battery; without its main-bus sense it takes the main bus as lost and, ARM, connects the standby battery to ESS (STBY BAT,
    S amps negative). Inferred: `cb_xfeed_warn` is `confirmed:false`.
  - A load named by more than one breaker row (the PFD, ADC/AHRS and NAV1/GPS/engine twins on ESS and AVN 1; `gps` also on
    NAV 2: each GIA 63 holds a GPS receiver, IM 7-63) works while any of its rows is fed. That is inferred from the drawing, so
    every such row is `confirmed:false` with `confirm_why` (`CB_WHY` in `tools/flight/mk_controls.mjs`), and every row carrying
    `gps` names the GPS and cites IM p.7-63 (tested in `breaker_loads.test.mjs`).

### The GI 275 knob (2023+, decision ق36)
`nav.gi275_baro` (`gi275_knob`, `positions.push: "menu"`), owned by `sim/systems.js`, with the GI 275 powered (`pwr.gi275`):
turn = its baro setting (0.01 inHg, or `av.baro_step_hpa` hPa when its unit is HPA); push = opens its menu `GI275_MENU`
(BARO UNITS, BACK); with the menu open the knob scrolls it (wrapping) and a push picks (BARO UNITS switches IN/HPA) and closes it
(event `gi275_menu`). No power closes the menu and a push does nothing. `displays.js` draws the menu (Latin) with the internal
battery charge, and the baro box in the chosen unit. Not in our documents: `confirmed:false`.

### Manual electric trim (MET) and the wheel keys
- The two halves `ap.met_l` / `ap.met_r` (rotary NOSE DN / OFF / NOSE UP, spring back to OFF on release): `ctl.trim` moves at
  `sys.met_trim_rate` per second (+ = nose up) only while both halves are pushed the same way (CRG p117), with `pwr.ap` (AUTO
  PILOT breaker) and AP DISC / TRIM INT not held; one half alone or opposite halves do nothing. Using it disconnects the
  autopilot (`ap_disc` reason `met`). `out.ap.trim_cmd` shows it. The PTRM alert of a stuck half is the AFCS's (`sim/afcs.js`).
  With the avionics (step B2) the command is the AFCS's `out.ap.trim_cmd` (it also needs the preflight test passed, and the AFCS
  disconnects the AP: event `ap` with `why: "met"`); the systems move the trim wheel at that command.
- CWS (`ap.cws`): with the FD off a press turns it on (ROL/PIT, CRG p19); held with the AP on, `out.ap.cws` (the servos let go;
  Phase 4 reads it); on release the reference of the active vertical mode follows the aircraft. `confirmed:false`.
- `radio.ptt_left` transmits like `radio.ptt` (every held `radio.ptt*` key keys the transmitter).
- The page (step B5, decision ق52): a sheet that holds both halves starts with one combined control, `.fl-met` (`data-id="met"`),
  whose «nose down» / «nose up» buttons (`[data-met="NOSE DN"]`, `[data-met="NOSE UP"]`) set BOTH halves on press and release both
  on release; the halves keep their own sections. A tap on a half's own hit button opens its group's sheet (`wheel_left`): an
  element whose only resting position is one has no tap step. The wheel keys are drawn `YOKE_KEY_SCALE` (layout.js) times their
  real size; their place on the wheel is unchanged.
- `ap.key_bc`, `audio.play` and every `mfd.*` key or knob are counted for the avionics (B2) and light like their twins;
  the MFD's radio, BARO/CRS, HDG and ALT SEL knobs share the PFD's state keys. `ap.alt_sel_outer` steps by `afcs.alt_sel_outer_ft`.
- `restore()` fills a key a saved state does not have with its row's default and maps `legacy` positions (ELT ARM → AUTO).
